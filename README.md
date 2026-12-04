# Lantern Drift — Chart the Ninth Wake

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/shania00123/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/shania00123/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
Bounty: https://make.fun/c/best-space-exploration-game-20261204-1200

An original offline space exploration game for desktop browsers. Pilot the survey ship *Lantern*, plot fuel-and-time routes between planets and sites, scan what answers, land a rover to gather samples, and bring six discoveries home to Hearth Station before the Wake Storm closes the chart.

## Play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

- **W / ↑** thrust, **A/D / ←/→** turn, **S / ↓** brake, **Shift** boost. Hold the mouse to thrust toward the cursor; click a planet or site to plot its route.
- **Space** scan, **E** land / dock / recover, **P** pause, **Enter** start or restart.
- On a surface, drive the rover with W/A/S/D, collect the glowing sample nodes, then return to the lander and press **E**.
- Docked at Hearth Station, press **1/2/3** to spend Data on a larger tank, a longer scanner, or hull plating.

Fuel and sols make every route a decision: drifting is free, boosting is not, and discoveries change the next move — a safe current cheapens far routes, a heat shield opens the rift, and the Pale Archive reveals the Far Lantern.

## Files

- `game/index.html` — page shell
- `game/src/config.js` — sizes, palette, and tuning
- `game/src/random.js` — seeded random source
- `game/src/world.js` — star chart, sites, routes, scans, discoveries, surfaces
- `game/src/ship.js` — ship drift, rover driving, docking and landing
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — generated sound effects
- `game/src/render.js` — star map, surfaces, HUD, chart, and discovery log drawing
- `game/src/shots.js` — screenshot scenes staged through the real rules
- `game/src/main.js` — boot, fixed-step loop, screens
- `main.ts` — copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun dossier library copy, unchanged
- `screenshots/` — browser renders of the game; the first by name is the cover
- `LICENSE` — MIT license

## Originality

Ship, planets, sites, names, art drawn in code, and sounds generated in code are original to this entry. No network request is made; every file the game loads is under `game/`.
