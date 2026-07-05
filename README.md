# Maze Crawler

A top-down maze crawler built with [Phaser 4](https://phaser.io/) and TypeScript, ported from a Godot prototype. Find the portal each level while dodging spikes, falling rocks, cursed chests, and the zombies guarding the exit.

Beyond sending the prompt to Claude, no human was involved in the development of this game. This was requested; we delivered.

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys / WASD | Virtual joystick (left half of screen) |
| Jump over hazards | Space | JUMP button |
| Open chest / smash spike / throw rock | Enter / E | ACT button |

- Falling rocks hurt if they land on you, but can be picked up once they settle. Thrown rocks kill zombies and smash through walls.
- Chests can contain apples, teleports, curses, max-health upgrades, math challenges... or explosives.
- Reaching the portal heals you and advances to a harder level.

## Development

```bash
npm install
npm run dev        # dev server on http://localhost:8080
npm run build      # production build into dist/
npm run typecheck  # tsc --noEmit
npm test           # vitest unit tests
npm run test:e2e   # Playwright end-to-end tests (needs `npx playwright install chromium`)
```

Append `?seed=123` to the URL for a reproducible run (this also enables the test-only warp hook used by the e2e suite).

## Architecture

- `src/game/core/` — pure game logic (maze generation, collision, line of sight, loot, player status). No Phaser imports, fully unit-tested in `tests/`.
- `src/game/systems/` — entity systems (zombies, rocks, chests, spikes, tiles) driven by the maze scene through the `MazeContext` interface.
- `src/game/scenes/` — Phaser scenes; `MazeScene` runs the world, `HudScene` renders the screen-space overlay (health, compass, math panel, touch controls).
- `src/game/input/` — unified keyboard + touch input.
- `e2e/` — Playwright smoke tests covering desktop and mobile emulation.

## Deployment

Pushing to `main` runs typecheck + unit tests and deploys to GitHub Pages via `.github/workflows/deploy.yml`. Enable it once in the repo settings: **Settings → Pages → Source → GitHub Actions**.
