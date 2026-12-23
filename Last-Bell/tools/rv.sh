#!/bin/bash
# tools/rv.sh route w cols name=expr ...  -> contact sheet
S=/tmp/claude-0/s/198796413785/scratchpad; cd "$(dirname "$0")/.."; R=$1; W=$2; K=$3; shift 3; node build.mjs --dev test/raceview.js $S/race.html >/dev/null || exit 1
rm -f $S/v?.png; L="[[\"\",\"load('$R')\"]"; F=""; n=0; for e in "$@"; do n=$((n+1)); L="$L,[\"v$n.png\",\"$e\"]"; F="$F v$n.png"; done; node tools/shot.mjs $S/race.html $S/x.png "$L]" $W $((W*9/16)) 2>&1 | cut -c1-600; python3 tools/sheet.py sheet.png $K $W $F
