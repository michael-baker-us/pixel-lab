# Repository Guidelines

## Project Structure

Willowbrook uses Phaser 4 and TypeScript. `src/main.ts` runs the game loop.

- Define stations, terrain and collision cells in `src/world/map.ts`. Use `at(column, row)` to convert 16-pixel tiles to world coordinates. Keep drills in `src/world/`.
- Put player movement in `src/movement/` and combat in `src/combat/`. Share sword timing and angles through `src/combat/sword.ts`.
- Draw pixel art in `src/art/`. Keep Phaser textures, camera and sprite updates in `src/render/`. Generate effects in `src/audio/sounds.ts`.
- Edit markup in `index.html`, controls and panels in `src/ui/`, and styles in `src/styles/`. Register new stylesheets in `src/styles/index.css`.
- Store documentation screenshots and GIFs in `docs/`.

## Build, Test, and Development Commands

Use Node.js 22.13 or newer. Run `npm ci` and `npx playwright install chromium webkit`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite locally. |
| `npm run typecheck` | Check strict TypeScript. |
| `npm test` | Run both Vitest projects. |
| `npm run build` | Type-check and bundle the offline game into `dist/index.html`. |
| `npm run smoke` | Check offline desktop Chromium and mobile WebKit. |
| `npm run coverage` | Enforce coverage and write `test-results/coverage/index.html`. |
| `npm run verify` | Build, check coverage and run offline smoke tests. |
| `npm run bench` | Benchmark five scenes. |
| `npm run preview` | Serve the production build locally. |

## Coding Style and Naming

Use two spaces, single quotes and no trailing semicolons. Use lowercase filenames, camelCase for functions and variables, and PascalCase for types and classes. Include `.ts` in relative imports and mark type-only imports with `type`. No configured formatter or linter.

## Testing Guidelines

Name suites `*.test.ts`. Vitest runs `test/unit/` in Node and `test/browser/` in Chromium. Use `test/support/game.ts` for interface tests and `test/support/walker.ts` for movement tests. Filter suites with `npm test -- riding`. Keep tests independent of execution order.

Cover movement changes in Free walk, Four-way, and Grid walk. Run `npm run verify` before submitting changes. Each `src/**/*.ts` file must reach 100% statement, branch, function and line coverage. Inspect desktop and mobile screenshots in `test-results/` for interface or rendering changes.

## Commits and Pull Requests

Use short, imperative commit subjects. Use `feat:` for features or plain subjects for refactors. Describe the behavior change, list checks run, link relevant issues, and include screenshots or a GIF for visual changes.
