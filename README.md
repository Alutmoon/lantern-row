# Lantern Row — Night Market Tycoon

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/Alutmoon/lantern-row/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/Alutmoon/lantern-row/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Lantern Row** is a complete, original tycoon game built for make.fun's
“Make the best tycoon game” bounty ($100 in USDC, 50 places paid).
You have fourteen nights to turn an empty square into the town's favourite
night market — and reach **$2,500 net worth** by the end of Day 14.

## How to play

Serve it locally and open http://localhost:8080 in a desktop browser:

```sh
node serve.ts
```

Or just open `game/index.html` — the game is plain static files, no build
step, no network requests.

- **Build:** click an empty plot, then a stall card — or press **1–6**.
  Six stall types, from the $60 Noodle Cart to the $350 Music Stage, which
  draws 45% more visitors to the square.
- **Serve:** customers walk in from the gate, queue, pay and leave happy.
  A hired hand ($25/day) halves serving time. Upgrade a stall once for
  bigger tickets and faster service.
- **Money:** rent ($15/day, free on Day 1) plus wages and upkeep are taken every morning.
  Tips, a happy crowd and lantern light raise your fame, and fame brings
  more visitors.
- **Win:** reach $2,500 net worth (cash + stall value) by the end of Day 14.
  Fall below $0 and the market is bankrupt.
- **Events:** festival nights flood the square, rain thins it out, and a food
  critic sometimes visits — serve them fast for a $25 tip.
- **Keys:** **Space** starts, **P** pauses, **F** cycles day speed (1x/2x/3x),
  **Esc** deselects.

## What's inside

- `game/` — the playable game: `index.html`, `style.css`, and ES modules
  under `src/` (config, seeded RNG, simulation, canvas renderer, DOM UI,
  synthesized WebAudio sounds, input, screenshot scenes). No libraries,
  no assets fetched from anywhere.
- `screenshots/` — four real renders of the game's own code at 1280×720:
  title, a busy market, the customer queues, and the end-of-day profit screen.
- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to the output and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — copied from the bounty kit, unchanged.

## Screenshots

The scenes are staged by `game/src/shots.js` through `?shot=title|play|customers|profit&seed=7`:
each one plays the real rules forward from a fresh market with a fixed seed,
so every frame is what a real game looks like.

## Originality

Lantern Row is an original game: its own idea, art, sounds and names. It
copies no commercial game. The night-market setting, the stall types, the
fame and event systems and all the code were written for this entry.

## License

MIT — see [LICENSE](LICENSE).
