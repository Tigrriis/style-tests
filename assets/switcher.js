/* ============================================================================
   STYLE SWITCHER — assets/switcher.js

   Loaded synchronously in <head> so it can rewrite the two style-pack <link>
   hrefs before first paint (no flash of the wrong style).

   Page contract — every screen must provide:
     <html data-root="../">                      path back to the repo root
     <link rel="stylesheet" id="pack-theme"      href="...styles/<id>/theme.css">
     <link rel="stylesheet" id="pack-components" href="...styles/<id>/components.css">

   Query params:
     ?style=<id>   force a pack        ?mode=light|dark   force light/dark
     ?bar=0        hide the harness bar (used by tools/shoot.sh)
   ============================================================================ */

(function () {
  "use strict";

  var STORE_STYLE = "styletests:style";
  var STORE_MODE = "styletests:mode";
  var FALLBACK_STYLE = "arete-hud";

  /* The screens in the harness. Structure of the harness, not style data, so
     it lives here rather than in styles.json. */
  var SCREENS = [
    { file: "index.html", name: "Gallery", root: true },
    { file: "screens/components.html", name: "Components" },
    { file: "screens/calculator.html", name: "Calculator" },
    { file: "screens/map.html", name: "Map" },
    { file: "screens/auth.html", name: "Sign-in" }
  ];

  var root = document.documentElement.getAttribute("data-root") || "";
  var params = new URLSearchParams(location.search);

  function stored(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  var currentStyle = params.get("style") || stored(STORE_STYLE) || FALLBACK_STYLE;
  var currentMode = params.get("mode") || stored(STORE_MODE) || "light";
  var showBar = params.get("bar") !== "0";

  /* --- Apply immediately, before paint ----------------------------------- */

  function applyStyle(id) {
    currentStyle = id;
    var theme = document.getElementById("pack-theme");
    var components = document.getElementById("pack-components");
    if (theme) theme.href = root + "styles/" + id + "/theme.css";
    if (components) components.href = root + "styles/" + id + "/components.css";
    document.documentElement.setAttribute("data-style", id);
    store(STORE_STYLE, id);
    syncUrl();
    refreshBar();
  }

  function applyMode(mode) {
    currentMode = mode;
    document.documentElement.setAttribute("data-theme", mode);
    store(STORE_MODE, mode);
    syncUrl();
    refreshBar();
  }

  function syncUrl() {
    var next = new URLSearchParams(location.search);
    next.set("style", currentStyle);
    next.set("mode", currentMode);
    history.replaceState(null, "", location.pathname + "?" + next.toString());
  }

  applyStyle(currentStyle);
  applyMode(currentMode);

  /* --- Bar ---------------------------------------------------------------- */

  var packs = [];
  var barEl = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function swatch(colors) {
    var wrap = el("span", "h-swatch");
    (colors || []).forEach(function (c) {
      var band = document.createElement("i");
      band.style.background = c;
      wrap.appendChild(band);
    });
    return wrap;
  }

  function currentScreen() {
    var path = location.pathname;
    var match = SCREENS.filter(function (s) {
      return path.endsWith(s.file) || (s.root && /\/(index\.html)?$/.test(path));
    });
    return match.length ? match[match.length - 1] : null;
  }

  /* Keep the active screen when switching pages so comparisons stay in place. */
  function screenHref(screen) {
    return root + screen.file + "?style=" + currentStyle + "&mode=" + currentMode;
  }

  function buildBar() {
    var bar = el("div", "h-bar");

    var styleGroup = el("div", "h-bar__group");
    styleGroup.appendChild(el("span", "h-bar__label", "Style"));
    packs.forEach(function (pack, i) {
      var chip = el("button", "h-chip");
      chip.type = "button";
      chip.dataset.style = pack.id;
      chip.appendChild(swatch(pack.swatch));
      chip.appendChild(el("span", null, pack.name));
      chip.appendChild(el("span", "h-chip__key", String(i + 1)));
      chip.title = pack.tagline + " — " + pack.description;
      chip.addEventListener("click", function () { applyStyle(pack.id); });
      styleGroup.appendChild(chip);
    });
    bar.appendChild(styleGroup);

    var screenGroup = el("div", "h-bar__group");
    screenGroup.appendChild(el("span", "h-bar__label", "Screen"));
    var active = currentScreen();
    SCREENS.forEach(function (screen) {
      var link = el("a", "h-chip", screen.name);
      link.dataset.screen = screen.file;
      if (active && active.file === screen.file) link.classList.add("is-active");
      screenGroup.appendChild(link);
    });
    bar.appendChild(screenGroup);

    var right = el("div", "h-bar__group h-bar__spacer");
    var modeBtn = el("button", "h-chip");
    modeBtn.type = "button";
    modeBtn.id = "h-mode";
    modeBtn.addEventListener("click", function () {
      applyMode(currentMode === "dark" ? "light" : "dark");
    });
    right.appendChild(modeBtn);
    right.appendChild(el("span", "h-bar__note", "1-9 style · D dark · ←/→ cycle"));
    bar.appendChild(right);

    return bar;
  }

  function refreshBar() {
    if (!barEl) return;
    barEl.querySelectorAll("[data-style]").forEach(function (chip) {
      chip.classList.toggle("is-active", chip.dataset.style === currentStyle);
    });
    /* Screen links carry the current selection across navigation. */
    barEl.querySelectorAll("[data-screen]").forEach(function (link) {
      var screen = SCREENS.filter(function (s) { return s.file === link.dataset.screen; })[0];
      if (screen) link.href = screenHref(screen);
    });
    var modeBtn = barEl.querySelector("#h-mode");
    if (modeBtn) modeBtn.textContent = currentMode === "dark" ? "◐ Dark" : "◑ Light";
  }

  function showError(message) {
    var box = el("div", "h-bar__error");
    box.innerHTML = message;
    document.body.insertBefore(box, document.body.firstChild);
  }

  function bindKeys() {
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;

      var index = packs.map(function (p) { return p.id; }).indexOf(currentStyle);

      if (e.key >= "1" && e.key <= "9") {
        var pick = packs[Number(e.key) - 1];
        if (pick) applyStyle(pick.id);
      } else if (e.key === "d" || e.key === "D") {
        applyMode(currentMode === "dark" ? "light" : "dark");
      } else if (e.key === "ArrowRight" && packs.length) {
        applyStyle(packs[(index + 1 + packs.length) % packs.length].id);
      } else if (e.key === "ArrowLeft" && packs.length) {
        applyStyle(packs[(index - 1 + packs.length) % packs.length].id);
      }
    });
  }

  function init() {
    fetch(root + "styles/styles.json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (manifest) {
        packs = manifest.styles || [];
        window.STYLE_PACKS = packs;
        document.dispatchEvent(new CustomEvent("stylepacks", { detail: packs }));

        /* An unknown ?style= should not leave the page unstyled. */
        var known = packs.some(function (p) { return p.id === currentStyle; });
        if (!known && packs.length) applyStyle(manifest.default || packs[0].id);

        if (showBar) {
          barEl = buildBar();
          document.body.insertBefore(barEl, document.body.firstChild);
          refreshBar();
          bindKeys();
        }
      })
      .catch(function (err) {
        showError(
          "<strong>Could not load styles/styles.json (" + err.message + ").</strong><br>" +
          "Open this repo over HTTP rather than from the filesystem: " +
          "<code>python3 -m http.server 8000</code>, then visit " +
          "<code>http://localhost:8000</code>."
        );
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.StyleHarness = {
    apply: applyStyle,
    mode: applyMode,
    get current() { return { style: currentStyle, mode: currentMode }; }
  };
})();
