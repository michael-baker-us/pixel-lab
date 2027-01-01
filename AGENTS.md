# Repository Guidelines

## Project structure

Pixel Lab is a Phaser 4 and TypeScript browser sandbox. `src/main.ts` connects the simulation, renderer and UI.

- Define stations, terrain and collision cells in `src/world/map.ts`. Use `at(column, row)` for 16-pixel tile coordinates. Preserve station IDs and shortcuts when rearranging `src/ui/menu.ts`.
- Keep movement in `src/movement/` and combat in `src/combat/`. Rendering and hit detection share `src/combat/sword.ts`.
- Draw sprites in `src/art/`, manage Phaser textures and the camera in `src/render/`, and synthesize effects in `src/audio/`.
- Edit markup in `index.html`, controls in `src/ui/` and styles in `src/styles/`. Store guides and screenshots in `docs/`.

## Development and checks

Use Node 22.13+ on the 22.x line. Run `npm ci` and `npx playwright install chromium webkit`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite. |
| `npm run typecheck` | Check strict TypeScript. |
| `npm test` | Run both Vitest projects. |
| `npm run build` | Validate notices and build portable HTML. |
| `npm run verify` | Build, enforce coverage and smoke-test offline. |
| `npm run package` | Verify and check a local release archive. |

## Style and testing

Use two spaces, single quotes, no trailing semicolons, lowercase filenames, camelCase values and PascalCase types. Use explicit `.ts` imports and type-only imports. No linter or formatter is configured.

Name tests `*.test.ts`. Vitest runs `test/unit/` in Node and `test/browser/` in Chromium. Reuse `test/support/` fixtures. Filter with `npm test -- riding`. Exercise Free walk, Grid walk and Four-way for movement changes.

Run `npm run verify` before submitting. Every source TypeScript file must reach 100% line, statement, branch and function coverage. Inspect desktop and mobile screenshots in `test-results/` for visual changes.

## Security and distribution

Keep gameplay offline and credentials out of browser code. Follow [SECURITY.md](SECURITY.md). Review licenses and run `npm run notices` after dependency changes. Follow [release instructions](docs/releasing.md) for packaging.

## Commits and pull requests

Use short imperative subjects, optionally prefixed with `feat:` for features. Describe the behavior change, link related issues, list checks and attach screenshots or a GIF for visual changes.
