# Style Tests

A harness for trying design systems against the screens we actually build, before
committing one to a real app.

Every style is a drop-in pair of files — `theme.css` and `components.css` — that expose the
same class contract. Swapping one for another in **as3500design**, **lostpetsmap** or any
app that follows the contract is a two-file copy, with no template changes.

---

## Running it

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

It has to be served over HTTP, not opened as a `file://` path — the switcher fetches
`styles/styles.json`, which browsers block on the filesystem.

On any screen:

| Key | Action |
| --- | --- |
| `1`–`9` | Jump to a style |
| `←` / `→` | Cycle styles |
| `D` | Toggle light / dark |

Your selection follows you between screens and survives a reload. You can also drive it
from the URL: `?style=terminal&mode=dark`. Add `&bar=0` to hide the harness bar for
screenshots.

---

## What's here

### Styles

| Style | Character | Best for |
| --- | --- | --- |
| **Arete HUD** | Technical instrument. Angular, high-contrast, hairline borders, uppercase labels, mono numerics. | Engineering tools where numbers are the product. **This is what ships today** — copied verbatim from both apps, so it is the baseline everything else is judged against. |
| **Drafting Table** | Drawing office. Warm paper stock, blueprint blue, ruled schedules, dashed emphasis, square corners. | Reports, printable calculation sheets, long-form technical reading. |
| **Soft Product** | Modern consumer SaaS. Rounded, roomy, sentence case, layered soft shadows, calm indigo. | Public-facing apps like lostpetsmap, where first-time users matter more than density. |
| **Terminal** | Phosphor console. Monospace throughout, square, no shadows, tight spacing. Light mode is a paper printout; dark mode is amber on black. | Dense operator screens, admin and moderation queues, night field use. |

### Screens

Four screens, identical markup across every style. That is the whole trick: if a style
needs the HTML changed, it is not a drop-in replacement.

- **Components** — every class in the contract, in one place. The page a new style has to
  pass before it goes near an app.
- **Calculator** — stands in for as3500design: dense input form, segment schedule, live
  design checks. Tests numeric legibility, table density and pass/fail signalling.
- **Map** — stands in for lostpetsmap: filter rail, map canvas, result cards. Tests a
  consumer-facing browse-and-scan layout.
- **Sign-in** — the shared auth card plus an error state. The screen most sensitive to a
  style's tone of voice.

---

## The contract

A style pack is two files. Between them they must define everything below — the screens
use nothing else, and neither should your app.

**`theme.css`** — tokens, reset and primitives:

- *Ink ramp*: `--ink-900` … `--ink-200`
- *Surfaces*: `--paper`, `--panel`, `--panel-2`, `--panel-3`
- *Hairlines*: `--line`, `--line-strong`, `--line-onink`
- *Console* (stays dark in both modes): `--console-bg`, `--console-fg`, `--console-line`
- *Accent*: `--accent`, `--accent-ink`, `--accent-hi`, `--accent-soft`
- *Signal*: `--blue`, `--ok`, `--warn`, `--danger` and their `-soft` fills
- *Type*: `--font-ui`, `--font-mono`, `--fs-0` … `--fs-7`, `--tracking-cap`, `--tracking-wide`
- *Space*: `--sp-1` … `--sp-8`
- *Geometry*: `--radius`, `--radius-lg`, `--chamfer`, `--bracket-len`, `--bracket-w`
- *Elevation*: `--shadow-1`, `--shadow-2`, `--shadow-pop`
- *Motion*: `--dur`, `--ease`
- *Primitives*: `.kicker`, `.hud-title` (+ `__meta`), `.rule` (+ `--strong`), `.hud-frame`
  (+ `--accent`), `.clip-notch`, `.clip-notch-tr`, `.hazard` (+ `--thin`), `.dotgrid`
  (+ `--accent`), `.legend` (+ `__key`, `__glyph`), `.mono`, `.num`, `.stack`, `.row`,
  `.muted`, `.caps`, and a `:focus-visible` ring

**`components.css`** — components:

- `.btn` (+ `--primary`, `--ghost`, `--danger`, `--sm`, `--notch`), `.btn-icon`
- `.tabs`, `.tab` (+ `.is-active`)
- `.panel` (+ `__head`, `__title`, `__body`, `__foot`, `--ink`)
- `.readout` (+ `__label`, `__dots`, `__value` with `--accent` / `--ok` / `--warn` / `--fail`)
- `.stat` (+ `__value`, `__unit`, `__label`)
- `.field` (+ label, `.field-label`, `.field-hint`), `.input`, `.select`, `.textarea`,
  `.hud`, `.check`
- `.toolbar` (+ `__group`, `__label`, `__sep`)
- `.data-table`
- `.tag` (+ `--ok`, `--warn`, `--danger`, `--accent`)
- `.progress` (+ `__fill`)
- `.modal-overlay`, `.modal` (+ `__head`, `__title`, `__body`, `__close`)
- `.app-header` (+ `__brand`, `__logo`, `__sub`)

Two rules worth stating plainly:

1. **A pack may reinterpret a class, but must not drop it.** `.hud-frame` is corner
   brackets in Arete HUD, a dashed outline in Drafting Table and a tinted wash in Soft
   Product. All three define it. A pack that leaves it undefined breaks any app using it.
2. **`--console-*` surfaces stay dark in both light and dark mode.** They are for header
   bars and instrument panels that should read as hardware regardless of the theme.

### What is *not* part of a style pack

- `assets/screens.css` — layout only (grids, widths, gaps), shared by every pack and
  expressed entirely in tokens. If a rule in there starts setting colour, border or type,
  it belongs in a pack instead.
- `assets/harness.css` and `assets/switcher.js` — the harness itself. Deliberately built
  on its own `--h-*` variables so the switcher stays readable even while you are auditing
  a half-finished pack that has broken its own buttons. Never copy these into an app.

---

## Adding a style

1. `cp -r styles/arete-hud styles/my-style` — starting from the baseline guarantees you
   inherit the full contract.
2. Rework the tokens first, components second. Most of a style's character lives in the
   token block; if you find yourself rewriting every component rule, the tokens are
   probably wrong.
3. Add an entry to `styles/styles.json`:

   ```json
   {
     "id": "my-style",
     "name": "My Style",
     "tagline": "Short character note",
     "description": "A sentence or two on what it is going for.",
     "baseline": false,
     "swatch": ["#111111", "#3366ff", "#ffffff"],
     "best_for": "The kind of screen it suits."
   }
   ```

   `id` must match the folder name. Nothing else needs editing — the switcher and the
   gallery both read the manifest.
4. Open the **Components** screen and walk it in both light and dark. That page exists to
   catch what a pretty landing screen hides: disabled inputs, error hints, the dark
   console panel, table hover, `--fail` readouts.

---

## Screenshots

```bash
./tools/shoot.sh                     # every style × screen × mode
./tools/shoot.sh terminal soft       # just these two styles
SCREENS="map" ./tools/shoot.sh       # just one screen, all styles
```

Writes `shots/<style>__<screen>__<mode>.png`. Uses headless Chromium directly — nothing to
install. Set `CHROME=/path/to/binary` if it can't find one, `WIDTH` / `HEIGHT` to change the
viewport, or `SCREENS` / `MODES` to narrow the matrix. `shots/` is gitignored.

Chromium's CLI screenshot captures the viewport rather than the full page, so `HEIGHT`
defaults to 4200 to fit the longest screen. Shorter screens get whitespace below; drop
`HEIGHT` for a tighter crop.

Side-by-side PNGs are the fastest way to make the call: on screen you compare a style
against your memory of the last one, which flatters whichever you saw most recently.

---

## Notes from the first pass

Things the harness turned up immediately, worth weighing before picking a winner:

- **Uppercase labels mangle Greek engineering symbols.** Arete HUD, Drafting Table and
  Terminal all apply `text-transform: uppercase` to table headers and field labels, which
  turns `σh` into `ΣH`, `εb` into `EB` and `ν` into `Ν`. On the calculator screen that is
  not a cosmetic issue — those are different quantities. If we keep an uppercase style,
  symbol-bearing headers need either a lowercase exemption class or hand-cased text. Soft
  Product avoids the problem by not uppercasing at all.
- **Density varies more than colour does.** Terminal fits the whole calculator screen in
  roughly two-thirds the height of Soft Product, purely through the space scale. Worth
  deciding how much scrolling is acceptable on the engineering screens before judging
  anything on looks.
- **`.panel` and `.dotgrid` can't share an element.** `.panel` sets `background` as a
  shorthand, which wipes the grid image. The map screen nests them instead — the same
  applies in the real apps.
- **The contract has a hole at `.app-header` + `.btn--ghost`.** Arete HUD gives ghost
  buttons dark text, and the header is a dark console bar, so header nav buttons come out
  near-invisible from the shared CSS alone. lostpetsmap already papers over this in
  per-app CSS (`petmap/style.css:13`, `.app-nav .nav-link { color: var(--console-fg) }`).
  Drafting Table and Terminal each define header-button rules in the pack instead, which
  is where it belongs — worth closing in the shared contract whichever style wins.

## Adopting a style into an app

Both apps already load the contract from the same place, and both currently ship
**Arete HUD** — the files under `styles/arete-hud/` are byte-identical copies of what is in
each repo today. So adoption is:

```bash
cp styles/<chosen>/theme.css      ../as3500design/static/shared/theme.css
cp styles/<chosen>/components.css ../as3500design/static/shared/components.css
```

and the same for `lostpetsmap`. No template changes.

The catch is per-app CSS. Each app also has its own files that were written against the
Arete HUD look:

- `as3500design/static/{pavement,pressure,combined,soilmap,flexpipe}/style.css` and
  `shared/auth.css`
- `lostpetsmap/static/petmap/style.css`

Those will need a pass afterwards. Any rule in them built on a token comes across for
free; anything with a hard-coded colour, radius or uppercase transform will still look
like the old style and is what you will spend the time on. Worth grepping for hex codes
there before committing to a switch.
