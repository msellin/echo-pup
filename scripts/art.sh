#!/bin/bash
# Render the share pictures and portal covers from art/poster.html with headless Chrome.
# CHROME=/path/to/chrome scripts/art.sh [out-dir]
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="${1:-art}"
while read -r name w h v; do
  P=$(mktemp -d)
  "$CHROME" --headless=new --user-data-dir="$P" --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=3000 --window-size="$w,$((h + 200))" --screenshot="$P/s.png" "file://$PWD/art/poster.html?w=$w&h=$h&v=$v" >/dev/null 2>&1 || true
  sips -c "$h" "$w" --cropOffset 0 0 "$P/s.png" --out "$OUT/$name.png" >/dev/null
done <<LIST
og 1200 630 share
share-square 1080 1080 share
cover-1920x1080 1920 1080 title
cover-800x1200 800 1200 title
cover-800x800 800 800 title
poki-tile-800 800 800 plain
LIST
