#!/bin/sh
# Runs all browser tests. Needs Node.js, Python 3 and ffmpeg.
#   npm install && npx playwright install chromium && npm test
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$(mktemp -d); export WORK
trap '[ -z "${KEEP:-}" ] || cp "$WORK"/run/*.png "$WORK"/run/*.pdf "$KEEP" 2>/dev/null || true; rm -rf "$WORK"' EXIT
export NODE_PATH="$ROOT/node_modules${NODE_PATH:+:$NODE_PATH}"
# the player as a web app, and a fresh delivery folder without songs
mkdir -p "$WORK/app" "$WORK/pk/show-player/music" "$WORK/run/q"
cp "$ROOT/show-player.html" "$WORK/app/index.html"
cp "$ROOT/obs-overlay.html" "$ROOT/obs-mics.html" "$ROOT/play.html" "$ROOT"/server/*.js "$ROOT"/server/*.png "$ROOT"/server/*.webmanifest "$WORK/app/"
cp -r "$ROOT/examples" "$ROOT/server" "$ROOT/show-player.html" "$ROOT/obs-overlay.html" "$ROOT/obs-mics.html" "$ROOT/play.html" "$WORK/pk/show-player/"
export NODE_OPTIONS="--require $ROOT/tests/setup.js"
cd "$WORK/run"
for i in 1 2 3 4; do ffmpeg -loglevel error -f lavfi -i "sine=${i}00:duration=3$i" "q/s$i.mp3"; done
ffmpeg -loglevel error -f lavfi -i "sine=900:duration=2" q/ding.mp3
cp -r q fx
bad=0
for t in "$ROOT"/tests/${1:-*}.test.js; do
  echo "== $(basename "$t" .test.js)"
  node "$t" || bad=1
done
exit $bad
