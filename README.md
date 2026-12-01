[![make.fun competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/ansyahh/emberfall-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/ansyahh/emberfall-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberfall — Survive the Long Night

A 2D canvas survival game built for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

Gather wood, stone and berries by day. Build a campfire before dark — wolves hunt at night. Eat to stay alive. See how many days you last.

## How to play

- **WASD / arrow keys** — move
- **Click / Space** — gather from a tree, rock or berry bush; fight a wolf
- **1** — build a campfire (5 wood + 3 stone): light, warmth and a ring wolves will not cross
- **2** — light a torch (2 wood): 75 seconds of carried light
- **3** — eat berries (hunger +18)
- **4** — eat meat (hunger +30, dropped by wolves you drive off)
- **R** — play again after the night takes you

Health slowly recovers while you are well fed, and drains when hunger hits zero. At night the world goes dark except for your torch and campfires; wolves stalk in from the dark, but firelight pushes them back. Each dawn you survive starts a new day — with more wolves the next night.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No build step, no network requests: every file the game loads lives under `game/`, and all art and sound are drawn and synthesized in code.

```sh
node serve.ts   # serves game/ on http://localhost:8080 (development only)
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — game loop, day/night clock, states, screenshot scenes
- `game/src/config.js` — tuning and palette
- `game/src/world.js` — world generation, gathering nodes, regrowth
- `game/src/player.js` — movement, hunger, health, the swing
- `game/src/wolves.js` — the night's threat
- `game/src/craft.js` — inventory and recipes
- `game/src/render.js` — all drawing: world, lighting, HUD, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/random.js` — seeded random and small math helpers

## License

MIT — see [LICENSE](LICENSE).
