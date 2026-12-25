#!/bin/sh
# every building, a few at a time
cd "$(dirname "$0")/.." && for n in ${@:-cottage townhouse bighouse shop diner cabin lodge barn warehouse greenhouse tower works barracks watchtower}; do echo $n; done | xargs -P 4 -I{} sh -c 'node forge/houses.mjs {} 2>&1 | tail -3'
