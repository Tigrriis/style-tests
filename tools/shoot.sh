#!/usr/bin/env bash
# =============================================================================
# shoot.sh — render every screen in every style to PNG for side-by-side review.
#
# Output: shots/<style>__<screen>__<mode>.png
#
# Uses headless Chromium directly, so there is nothing to npm install. Set
# CHROME=/path/to/binary if it is not found automatically.
#
#   ./tools/shoot.sh                  # all styles, all screens, both modes
#   ./tools/shoot.sh terminal         # one style
#   ./tools/shoot.sh terminal soft    # a subset
# =============================================================================
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="${PORT:-8973}"
WIDTH="${WIDTH:-1440}"
# Chromium's CLI screenshot captures the viewport, not the full page, so this
# is set tall enough for the longest screen (the component reference).
HEIGHT="${HEIGHT:-4200}"
OUT="shots"

# --- locate a Chromium ------------------------------------------------------
if [[ -z "${CHROME:-}" ]]; then
  for candidate in \
    /opt/pw-browsers/chromium \
    "$(command -v chromium || true)" \
    "$(command -v chromium-browser || true)" \
    "$(command -v google-chrome || true)" \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  do
    if [[ -n "$candidate" && -x "$candidate" ]]; then CHROME="$candidate"; break; fi
  done
fi
if [[ -z "${CHROME:-}" ]]; then
  echo "No Chromium found. Set CHROME=/path/to/chrome and re-run." >&2
  exit 1
fi

# --- styles to shoot --------------------------------------------------------
if [[ $# -gt 0 ]]; then
  STYLES=("$@")
else
  # Read ids straight out of the manifest so new packs are picked up for free.
  mapfile -t STYLES < <(grep -o '"id": *"[^"]*"' styles/styles.json | sed 's/.*"id": *"\([^"]*\)".*/\1/')
fi

# Override to re-shoot a single screen, e.g. SCREENS="map" ./tools/shoot.sh
read -ra SCREENS <<< "${SCREENS:-components calculator map auth}"
read -ra MODES   <<< "${MODES:-light dark}"

# --- serve ------------------------------------------------------------------
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT

# Wait for the server rather than guessing at a sleep duration.
for _ in $(seq 1 50); do
  if curl -fsS "http://127.0.0.1:$PORT/index.html" >/dev/null 2>&1; then break; fi
  sleep 0.1
done

mkdir -p "$OUT"

for style in "${STYLES[@]}"; do
  for screen in "${SCREENS[@]}"; do
    for mode in "${MODES[@]}"; do
      out="$OUT/${style}__${screen}__${mode}.png"
      url="http://127.0.0.1:$PORT/screens/${screen}.html?style=${style}&mode=${mode}&bar=0"
      "$CHROME" \
        --headless --disable-gpu --no-sandbox --hide-scrollbars \
        --virtual-time-budget=3000 \
        --window-size="${WIDTH},${HEIGHT}" \
        --screenshot="$out" "$url" >/dev/null 2>&1
      echo "  $out"
    done
  done
done

echo
echo "Wrote $(ls -1 "$OUT" | wc -l | tr -d ' ') images to $OUT/"
