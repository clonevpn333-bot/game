#!/bin/bash
# tools/car.sh id "views"
S=/tmp/claude-0/s/198796413785/scratchpad; cd "$(dirname "$0")/.."; node build.mjs --dev test/carview.js $S/car.html >/dev/null; J="["; for v in $2; do J="$J[\"$1_$v.png\",\"shot(\\\"$1\\\",\\\"$v\\\")\"],"; done; J="${J%,}]"; node tools/shot.mjs $S/car.html $S/x.png "$J" ${3:-1280} ${4:-720} 2>&1 | grep -v Driver
