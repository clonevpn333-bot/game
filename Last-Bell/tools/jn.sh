# Pictures of every cave junction, three maps at once
S=${S:-/tmp/claude-0/s/198796413785/scratchpad}; cd "$(dirname "$0")/.."; node build.mjs --dev test/raceview.js $S/race.html >/dev/null
sh(){ timeout 100 node tools/shot.mjs $S/race.html $S/x_$1.png "[[\"\",\"load('$1')\"],$2]" 960 540 | grep -v "^c_\|^ .*tris\|houses" | cut -c1-700; }
sh harbor "[\"c_h1.png\",\"at(150,0,{path:3,head:1})\"],[\"c_h2.png\",\"at(net.paths[3].len-85,0,{path:3,head:1})\"],[\"c_h3.png\",\"at(net.paths[3].len-50,0,{path:3,head:1})\"]" &
sh quarry "[\"c_q1.png\",\"at(net.paths[3].len-110,0,{path:3,head:1})\"],[\"\",\"'P '+pick(.5,.8)+' '\"],[\"c_q2.png\",\"at(net.paths[3].len-60,0,{path:3,head:1})\"],[\"c_q3.png\",\"at(net.paths[3].len-25,0,{path:3,head:1})\"]" &
sh relay "[\"c_r1.png\",\"at(net.paths[3].len-90,0,{path:3,head:1})\"],[\"c_r2.png\",\"at(net.paths[3].len-60,0,{path:3,head:1})\"],[\"c_r3.png\",\"at(net.main.nearest(-440,120).s,0,{head:1})\"]" & wait; (cd $S; python3 /home/user/game/Last-Bell/tools/sheet.py sheet.png 3 720 c_{h,q,r}1.png c_{h,q,r}2.png c_{h,q,r}3.png)
