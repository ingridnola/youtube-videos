#!/bin/sh
# One command: voice (if missing) → events → picture → mix → master → subtitles.
#   LIB=/path/to/lemo-opuscar sh build.sh      (WORKERS=3 by default; LEMO_ANGLE=swiftshader on machines without a GPU)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; WORKERS=${WORKERS:-3}
cd "$LIB"
[ -f "$HERE/out/voice/s2.wav" ] || "$PY" core/tts/tts.py "$HERE/voice/lines.json" "$HERE/out/voice"
node core/render/events.mjs "$HERE"
node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --size 1080x1920 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/hungry-before-period.mp4" 24 0
"$PY" "$HERE/make_srt.py"
echo "done: $HERE/hungry-before-period.mp4"
