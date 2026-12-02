# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/websitedesignidn-dot/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/websitedesignidn-dot/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Comet Courier — an original arcade game: pilot a courier drone through a debris field, collect glowing parcels and deliver them to the moving dock across escalating waves. Serve the game locally and open http://localhost:8000 in a desktop browser; three lives per run, and a full hold of 3 parcels pays a +100 bonus.

## Run it

```sh
cd game && python3 -m http.server 8000
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=6znvc008&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

## How to play

- **WASD / arrow keys** to fly, or **click** anywhere to fly there
- **P** pauses, **M** mutes, **R** restarts after game over
- HUD: score top-center, lives top-left, wave top-right, cargo bottom-left
- `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
