# one.sh SHOTS_JSON_FILE : race view only
S=${S:-/tmp/claude-0/s/198796413785/scratchpad}; cd "$(dirname "$0")/.."; node build.mjs --dev test/raceview.js $S/race.html >/dev/null || exit 1; timeout 110 node tools/shot.mjs $S/race.html $S/x.png "$(node $S/go.cjs)" 1280 720 | cut -c1-600; cd $S; python3 /home/user/game/Last-Bell/tools/sheet.py sheet.png 2 960 c0.png c1.png c4.png c5.png
