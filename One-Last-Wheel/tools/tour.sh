#!/bin/bash
# tour.sh PAGE OUT [w h] : one picture of every part of the level
P=$1; O=$2; W=${3:-640}; H=${4:-360}; PRE=${5:-0}
V=('look([-10,2,24],[-6,2.4,70])' 'look([-20,2.5,19.5],[-28,2,13],62)' 'look([9.5,2.2,60],[2,3,96])' 'look([22,3,103],[-8,6,150],62)' 'look([-10,3.4,163],[-34,5,157],64)' 'look([-29,11.5,177],[-25,10,210],60)' 'look([14,3,146],[0,6,100],70)' 'look([30,-12,227],[30.6,-20,206],70)' 'look([70,-26,209],[90,-14,212],70)' 'look([84,-10,222],[84,20,208],80)' 'look([78,24,205],[96,29,212],60)' 'look([84,40,210],[83,-20,214],80)')
T=(); for i in "${!V[@]}"; do T+=("[\"tour_$i.png\",\"${V[$i]//\"/\\\"}\"]"); done
run(){ local L="[\"\",\"$PRE\"]"; for i in "$@"; do L="$L,${T[$i]}"; done; timeout 115 node tools/shot.mjs $P $O/x.png "[$L]" $W $H; }
run 0 3 6 9 & run 1 4 7 10 & run 2 5 8 11 & wait; cd $O; python3 /home/user/game/One-Last-Wheel/tools/sheet.py sheet.png 3 $W tour_{0,1,2,3,4,5,6,7,8,9,10,11}.png
