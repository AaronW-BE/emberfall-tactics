# Emberfall Tactics — Last Light at Thornwall

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AaronW-BE/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/AaronW-BE/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics battle in a single offline HTML file, built for the
make.fun best-turn-based-tactics-game bounty.

Command four heroes — Ser Branna the knight, Tamsin the archer, Orin the mage and
Sister Wren the cleric — on an isometric dusk battlefield of thornwood, ashen hills,
ruins and the Mirrormere. Initiative turn order, blue movement tiles, red attack
ranges, terrain defense, hill-extended ranged reach, critical hits, healing, an AI
dusk host (ogre brute, goblin sneaks, dusk acolyte, ash warg) that focus-fires and
seeks cover, a battle log, and victory/defeat settlement. Keyboard and mouse,
synthesised-free canvas art, zero network requests.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# or just open game/index.html in a desktop browser
```

Click a hero, click a blue tile to move, click a red-ringed foe to strike.
Tab selects the active hero, Space ends the turn, Esc cancels.
