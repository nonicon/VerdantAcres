# Verdant Acres

[![Verdant Acres](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/nonicon/VerdantAcres/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/nonicon/VerdantAcres/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete original 2D gardening game that runs offline in a desktop browser
from plain static files — no build step, no network requests, all sound
synthesised live with the Web Audio API.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

- **1 Hoe** — till a wild bed into plantable soil.
- **2 Seeds** — plant the selected crop in a tilled bed.
- **3 Watering Can** — water a bed; wet soil grows crops.
- **4 Harvest** — pick ripe crops into the basket.
- **5–0** — choose a crop: Lettuce, Carrot, Tomato, Strawberry, Corn, Pumpkin.
- **N** — end the day: crops grow, the weather changes, the season turns.
- **B** — sell everything in the basket for coins.
- **P** — pause, **M** — mute.

## The garden

Twenty beds in a 5×4 garden, four seasons of seven days each, and weather
that matters: sunny days dry the soil, cloudy days are gentle, and rain
waters every bed for free. Each of the six crops ripens on its own schedule
and pays its own price — lettuce is quick and cheap, pumpkins take six days
but pay 32 coins — and each crop has a favourite season: tomatoes love
summer, carrots endure winter, pumpkins peak in autumn. Earn 40 coins in a
season to meet the season goal and collect a 25-coin bonus.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — layout, tools, crops, seasons, weather.
- `game/src/state.js` — the game state and its seeded random generator.
- `game/src/sim.js` — the rules: tilling, planting, watering, harvesting,
  selling and the day cycle.
- `game/src/render.js` — everything painted on the canvas.
- `game/src/input.js` — keyboard and mouse.
- `game/src/audio.js` — synthesised sound effects and music (Web Audio).
- `game/src/shots.js` — the deterministic screenshot scenes behind `?shot=`.
- `game/src/main.js` — boot and the game loop.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `screenshots/` — four screenshots rendered from the game's own code.

## Screenshots

The screenshots are deterministic renders of the game itself, staged with
`?shot=cover|planting|harvest|autumn&seed=7`:

1. `1-cover.jpg` — summer, the watering can pouring over beds at several
   growth stages.
2. `2-planting.jpg` — spring sowing, seeds in hand.
3. `3-harvest.jpg` — ripe crops and a full harvest basket.
4. `4-autumn.jpg` — the pumpkin season under an autumn sky.
