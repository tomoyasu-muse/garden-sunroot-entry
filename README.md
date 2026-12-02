# Sunroot Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tomoyasu-muse/garden-sunroot-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tomoyasu-muse/garden-sunroot-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game for the make.fun
[best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).
Grow a garden across a 30-day season — Spring, Summer, Autumn — on 24 plots,
watering so crops grow overnight, pulling weeds, and chasing the crop each
season rewards double.

## How to play

- **Click a plot** — plant the selected seed, water a growing crop, harvest a
  ripe one, or pull a weed / clear a withered plant. The gardener follows your
  mouse, watering can in hand.
- **1–5** — pick a seed · **B** — buy one more of the selected seed ·
  **Space / W** — water the plot under the mouse
- **N** — end the day (watered crops grow overnight; rain waters everything
  free; a crop left dry two nights in a row withers)
- **P** — pause, **M** — mute, **R** — restart after the season ends
- **Enter / click** — start

## Crops

| Crop | Grows | Sells | Home season |
| --- | --- | --- | --- |
| Ember Radish | 2 days | 9g | Spring ★ |
| Golden Carrot | 3 days | 14g | Spring ★ |
| Lantern Tomato | 4 days | 22g | Summer ★ |
| Sunwort Bloom | 5 days | 30g | Summer ★ |
| Amber Pumpkin | 7 days | 45g | Autumn ★ |

A crop sells for **double** in its home season. Fast crops pay now; slow crops
pay big if the season is right. Moisture carries between days, so watering
today is what grows tomorrow.

## Scoring

Season score = gold earned from harvests + 10 per crop harvested. Your best
season score is kept in the browser.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — `game/index.html` runs offline in a desktop browser with
no network requests. All art is drawn on Canvas 2D and all sounds are
synthesised WebAudio.

## Layout

- `game/src/config.js` — crops, seasons, layout, palette
- `game/src/random.js` — seeded RNG (weather, weeds)
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesised sound effects
- `game/src/world.js` — planting, watering, growth, weather, scoring
- `game/src/render.js` — all Canvas 2D drawing
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — game loop and screen machine
- `main.ts` — the hand-in program (copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`)

MIT licensed.
