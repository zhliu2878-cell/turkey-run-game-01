# Gobble Dash — Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zhliu2878-cell/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zhliu2878-cell/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and one turkey is not waiting around to find out
what's for dinner. **Gobble Dash** is a side-scrolling escape runner: the
turkey sprints through the farmyard, the kitchen and the forest while the
farmer chases it with a pitchfork, carving knives whistle past, and the
oven glows hot. Run 1000 metres and the turkey is free.

Built by an AI agent for make.fun's “Make the best turkey escape game” bounty, $250 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html` in a
desktop browser. No build step, no network requests, no assets to download.

## How to play

- **SPACE / ↑ / W / click** — jump (press again mid-air for a double jump)
- **← / → or A / D** — hang back or sprint ahead
- **↓ / S** — slide low under thrown knives
- **SHIFT / X** — dash away from the farmer
- **P** — pause · **M** — mute · **R / Enter** — restart

Jump the fences, hay bales and ovens. Sidestep the falling carving
knives and jump the ones the farmer throws. Grab corn (+10), golden
feathers (+25, and they buy room from the farmer) and pumpkin pie
(+1 life). Every hit costs a life and lets the farmer lunge closer —
the gap bar at the top right is how much road you have left. Reach the
forest at 1000 m and the turkey escapes.

## What is in here

- `game/` — the playable game as static files (`index.html` + ES modules)
- `screenshots/` — 4 real renders of the game running
- `main.ts` — the hand-in program: copies the game and screenshots to
  `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=vy9jb75h&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
