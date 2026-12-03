#!/bin/bash
# usage: realms-before-after.sh <game-id> <short>   (captures a true "before" by temporarily disabling the dispatch line)
id=$1; short=$2; f=src/components/maxhigh/SlotControlDeck.tsx
cp $f /tmp/scd.bak
sed -i "s#^\(  if (props.gameId === \"$id\".*\)#// \1#" $f
cp src/games/$id/GameView.tsx /tmp/gv.bak
git show HEAD:src/games/$id/GameView.tsx > src/games/$id/GameView.tsx
node scripts/qa/$short-mobile-ui.mjs before 2>&1 | tail -6
cp /tmp/scd.bak $f; cp /tmp/gv.bak src/games/$id/GameView.tsx
