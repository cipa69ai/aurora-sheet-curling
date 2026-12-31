# AURORA SHEET — Championship Curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling game in the browser: top-down pebbled sheet, painted house,
granite stones that slide, curl, collide and take each other out — with sweeping
that visibly straightens the line and carries the stone farther.

## The game

- **Real curling structure** — 8 stones per side, alternating delivery, hammer
  (last-stone advantage), blank ends keep the hammer, extra end if tied.
- **Real rules** — hog-line violations removed, free-guard zone protects early
  guards, only the closest team scores, one point per counting stone.
- **Physics** — friction on pebble, rotation curl that grows as the stone slows,
  elastic granite collisions with spin transfer, hit-and-rolls, freezes, raises.
- **Sweeping** — hold SPACE or wiggle the mouse while your stone runs: warmer ice,
  less friction, less curl, brush trail and two sweepers working the brooms.
- **Skip AI that simulates** — the opponent evaluates draws, guards, take-outs,
  freezes and raises by simulating each on the same physics, then executes with
  skill-scaled error. No cheating, just better reading of the house.
- **Championship ladder** — 12 named skips from Pippa Frost to The Aurora Skip,
  across 6 arenas (Aurora Dome, Glacier Hall, Midnight Rink, Ember Arena, Polar
  Station, Velvet Sheet Club), each with its own ice speed and curl.
- **Modes** — Championship (8 ends), Quick Match (4 difficulties, 4–10 ends),
  Draw Challenge (12 gold-ring practice targets), hot-seat Two Players.
- **Presentation** — aurora sky, crowd banks, full ends scoreboard, live house
  reading, commentary, synthesised WebAudio (rumble, clacks, broom swish, chimes).

## Controls

| Input | Action |
|---|---|
| Mouse move | Aim the broom (dotted path previews curl + rest point) |
| Hold mouse / SPACE, release | Charge weight, deliver the stone |
| Q / E | In-turn / out-turn (curl direction) |
| 1–5 | Shot call: Draw, Guard, Freeze, Take-out, Raise |
| SPACE hold / mouse wiggle | Sweep while the stone slides |
| F / P / H / M | Fast-forward, pause, help, mute |

Weight guide: guard ≈45%, draw to the button ≈53%, take-out ≈77%.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
npx serve game   # or any static server
```

No network requests, no external assets — all art and sound are generated in code.

## Layout

- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — kit helper, unchanged
- `game/index.html` — page shell
- `game/src/data.js` — arenas, 12 skips, difficulties, shot calls, practice targets
- `game/src/physics.js` — friction, curl, collisions, sweeping, scoring
- `game/src/ai.js` — simulation-driven skip AI
- `game/src/render.js` — sheet, house, stones, brush trail, scoreboard, meters
- `game/src/audio.js` — WebAudio synthesis
- `game/src/main.js` — modes, turns, rules, input, commentary
- `screenshots/` — real renders of the game (cover first)

MIT licensed. Original game, names, art and sound.
