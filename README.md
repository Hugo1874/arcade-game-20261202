[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Hugo1874/arcade-game-20261202/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Hugo1874/arcade-game-20261202/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Bloomguard — Reef of the Last Light

Entry for the make.fun bounty **"Make the best arcade game"**
(`best-arcade-game-20261201-2000`).

You are the last lantern-wisp of a drowned reef, and the Heartbloom still
burns on the ocean floor. The void comes in waves to put it out. Hold the
light.

## What it is

A complete, original arcade game that plays offline in a desktop browser
from its own static files — no network requests, no libraries, all art
drawn and all sound synthesised by its own code.

- **One screen, the full arcade furniture** — score across the top, lives
  as lantern wisps in the corner, the wave number, and a game over panel
  that shows the final score, best, kills and grazes.
- **Five kinds of void-spawn** — weaving Drifters, lunging Darters,
  Splitters that burst into Minis, spiked Bulwarks, and every fifth wave a
  Leviathan that fills the top of the reef and sheds rings of petals.
- **Risk pays** — kills feed a combo multiplier up to ×8, and so do
  *grazes*: letting danger pass within a whisker of your hull. Getting hit
  resets the combo to ×1. Sparks and rare hearts drop from the fallen.
- **Dash with i-frames** — SHIFT or right-click bursts through danger on a
  short cooldown; restarts are instant (Enter).

## Controls

- **WASD / arrow keys** — swim
- **Mouse** — aim; **hold left button** (or Space) — fire
- **SHIFT / right-click** — dash
- **M** — mute · **Enter** — start / restart

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json` with
  the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game: `index.html`, `style.css`, and one module
  per job under `src/` (`config` tuning, `random` seeded RNG, `input`,
  `audio` synth, `state` game state and run lifecycle, `enemies` spawn
  and movement, `bullets` projectiles, `world` simulation, `render`,
  `shots` screenshot scenes, `main` wiring).
- `screenshots/` — four real renders of the game (title, wave 4 fight,
  the wave 5 Leviathan, game over), staged by `game/src/shots.js` and
  captured in headless Chrome.
- `serve.ts` — a tiny local static server for play-testing
  (`node serve.ts`, then open http://localhost:8080).

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Runs are deterministic: two runs write byte-identical output.

Licensed under the MIT License (see `LICENSE`).
