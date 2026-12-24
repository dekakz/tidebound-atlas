# TIDEBOUND ATLAS — every bell you ring floods one valley and drains another, so the road home is never the road out: 1,440 km², 36 named landmarks, 240 route beacons, 96 shrine tasks, 18 settlements

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/dekakz/tidebound-atlas/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/dekakz/tidebound-atlas/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An open-world courier game built around **one mechanic**: ringing a tide-bell
swaps the water between the paired Westmere and Eastmere valleys. The flooded
valley's causeway drowns and its lakebed road closes; the drained valley's
lakebed, sunken arch and causeway emerge as the fastest road in the world.
Route choice is the game — plan the road home before you ring.

## The world (all real in code)

- **1,440 km²** — a 120 × 75 tile atlas, each tile 0.4 km × 0.4 km (48 km × 30 km), crossable on foot and by sail-cart vehicle
- **36 named landmarks** — bell spires, lighthouses, Mount Vesper, the Drowned Arch, falls, ruins, giant trees, windmills
- **240 route beacons** spaced along the road network; pass one to light it
- **96 shrine task posts**; deliver 6 cargos before the light fails (7:00)
- **18 named settlements** with houses, fields, wandering locals and goats
- Thousands of procedurally placed trees, rocks and field plots (seeded RNG, `?seed=` rebuilds the world)
- Full atlas map (**M**) that matches the world tile for tile, with live flood state and your route
- Scored end screen: deliveries, landmarks, beacons, bells rung, distance, grade

## Controls

- **WASD / arrows / click** — walk or drive; **Shift** — sprint
- **E** — ring a tide-bell, board / leave the sail-cart, talk to locals
- **M** — full map; **R** — restart; **Enter / click** — start

Feet can wade flooded shores; the sail-cart is far faster on roads and
drained lakebeds but cannot enter floodwater.

## Run

No build step, no network, no external assets — plain canvas 2D + WebAudio synth.

```sh
node serve.ts 8324        # then open http://localhost:8324/
# or just open game/index.html in a browser
```

Screenshot scenes: `?shot=cover|map|vehicle|end&seed=1`.

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

## Structure

`game/src/` — one job per file: `worldgen-landmarks-settlements.js`,
`tide-bell-flood-system.js`, `route-beacons-and-shrine-tasks.js`,
`player-and-sailcart-vehicle.js`, `render-horizon-and-terrain.js`,
`render-character-vehicle-and-npcs.js`, `hud-minimap-and-task-banner.js`,
`full-map-screen.js`, `audio-synth-bells-and-wind.js`,
`input-keyboard-and-mouse.js`, `main-loop-and-screens.js`.

MIT licensed (see LICENSE).
