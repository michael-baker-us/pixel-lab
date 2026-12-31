# Repository Guidelines

## Project Structure

Willowbrook is a Phaser 4 and TypeScript practice field. `index.html` and `src/style.css` define the interface. `src/main.ts` handles input and the game loop. `src/scene.ts` renders the field and controls the camera.

- Define stations, obstacles, and collision cells in `src/world.ts`. Each tile spans 16 source pixels. Use `at(column, row)` to convert tile coordinates to pixels.
- Keep movement in `src/movement.ts` and combat in `src/adventure.ts`. Share sword timing and angles through `src/sword.ts` so animation and hit detection stay aligned.
- Draw pixel art in `src/art/` and generate effects in `src/sounds.ts`. Store documentation screenshots and GIFs in `docs/`.

## Build, Test, and Development Commands

Use Node.js 22.13 or newer. Run `npm ci` and `npx playwright install chromium webkit`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite for local development. |
| `npm run typecheck` | Check strict TypeScript without emitting files. |
| `npm test` | Run Vitest in Node and headless Chromium. |
| `npm run build` | Type-check and bundle the offline game into `dist/index.html`. |
| `npm run smoke` | Test the latest build offline in desktop Chromium and mobile-sized WebKit. |
| `npm run coverage` | Enforce coverage and write `test-results/coverage/index.html`. |
| `npm run verify` | Build, check coverage and run offline smoke tests. |
| `npm run bench` | Measure five scenes in the latest build. |
| `npm run preview` | Serve the production build locally. |

## Coding Style and Naming

Use two-space indentation, single quotes, and no trailing semicolons. Use lowercase filenames, camelCase for functions and variables, and PascalCase for types and classes. Include `.ts` in relative imports and mark type-only imports with `type`. No configured formatter or linter.

## Testing Guidelines

Name Node suites `test/*.test.ts` and browser suites `test/*.browser.test.ts`. Vitest also runs `test/world.test.ts` in Chromium. Describe observable behavior and keep tests independent of execution order.

Cover movement changes in Free walk, Four-way, and Grid walk. Run `npm run verify` before submitting changes. Each `src/**/*.ts` file must reach 100% statement, branch, function and line coverage. Inspect desktop and mobile screenshots in `test-results/` for interface or rendering changes.

## Commits and Pull Requests

Use short, imperative commit subjects. Recent features use `feat:`, while refactors also use plain subjects. Describe the behavior change, list checks run, link relevant issues, and include screenshots or a GIF for visual changes.
