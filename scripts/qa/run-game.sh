#!/bin/bash
# usage: run-game.sh <game-id> : generate presentation, capture true before, then after + functional checks
id=$1; short=${id%%-*}
node scripts/qa/gen-realms-skin.mjs $id || exit 1
npx prettier --write src/games/$id/*.css src/games/$id/*.tsx scripts/qa/$short-mobile-ui.mjs >/dev/null
scripts/qa/realms-before-after.sh $id $short >/dev/null 2>&1
node scripts/qa/$short-mobile-ui.mjs after 2>&1 | grep -E "passed|failed|AssertionError|Error:|out of bounds|small target|overlap" | sort | uniq -c
