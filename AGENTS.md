# AGENTS.md

Pac-Man clone in vanilla JS + HTML + CSS. Comments, UI copy and README are in Spanish — keep new ones in Spanish.

## Run / verify

- No `package.json`, no build step, no tests, no lint. Open `src/index.html` directly in a browser (or serve `src/` statically) and play to verify changes.
- Do not invent npm scripts or add a bundler/framework unless the task explicitly asks for it.

## Architecture

- **Classic scripts, not ES modules.** `src/index.html` loads `js/maze.js → js/game.js → js/render.js → js/main.js` in that order; files share state through `window.*` globals (`MAZE`, `createGame`, `update`, `draw`, `DIRS`, …). A new file needs a `<script>` tag in dependency order; no `import`/`export`.
- `src/js/maze.js` — maze data only. `MAZE_STR` is 31 rows of exactly 28 chars; `MAZE` is parsed once and must stay pristine. Tile codes: `0` empty, `1` wall, `2` dot, `3` pen door. Also exports `TUNNEL_ROW` (14), `PACMAN_START`, `GHOST_STARTS`.
- `src/js/game.js` — state and rules. `createGame()` deep-copies `MAZE` into `game.grid`; eaten dots mutate the copy, never `MAZE`.
- `src/js/render.js` — canvas drawing, reads `game.grid` so eaten dots disappear. `TILE = 20`, so the 28×31 maze maps exactly onto the fixed 560×620 canvas.
- `src/js/main.js` — rAF loop, keyboard, overlay/start/restart screens.

## Gotchas

- Actors move in **cell units** (fractional positions), not pixels. `aligned()` gates turning, dot-eating and ghost decisions to cell centers; speeds are tuned to line up (`PACMAN_SPEED = 0.125` = 1/8, `GHOST_SPEED = 0.1` = 1/10 cell/frame). Changing speeds can silently break turning/collision.
- Keep every maze row exactly 28 chars and vertically symmetric (mirror between cols 13 and 14). The tunnel is row 14; wrapping only happens on `TUNNEL_ROW`.
- `isWall()` blocks Pac-Man on wall (`1`) and pen door (`3`), but ghosts only on wall (`1`).

## Spec-driven workflow

- This repo is for learning spec-driven development. Features go through the `spec` / `spec-impl` skills in `.agents/skills/` (pinned by `skills-lock.json`), not straight to code.
- Specs live in `specs/NN-slug.md` (folder created on first spec). `spec-impl` only runs on specs whose state means "Approved", creates branch `spec-NN-slug`, and optionally reads `specs/.spec-config.yml` (`AutoCreateBranch`, `AutoCommitSteps`).
