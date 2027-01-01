# Pixel Lab development

[README](../README.md) · [Play guide](guide.md) · [Source layout](#source-layout) · [Testing](#verify) · [Deployment](#github-pages) · [Research](#movement-references)

## Run locally

Use Node.js 22.13 or later in the 22.x line to match CI. From the repository root, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Run `npm run typecheck` to check TypeScript or `npm run build` to type-check and bundle the game. Open `dist/index.html` directly for offline play.

## Configuration

The game needs no account, API key or environment file. Vite prints the local address. Append `?mode=grid`, `?mode=four` or `?mode=free` to select the starting controller. Unrecognized values use Free walk. See [movement modes](guide.md#comparing-movement).

Change the palette, zoom and controls in Settings. The Lab adjusts timing, speed, knockback and enemy spawns during play. Reload to clear the session. Run `npm run preview` after building to serve the production files locally.

## Source layout

`src/main.ts` starts Phaser, connects the game systems and advances the simulation. Follow a key press from `src/ui/controls.ts` through `src/movement/walker.ts` to `src/render/traveler.ts`.

| Directory | Responsibilities |
| --- | --- |
| `src/world/` | Stations, terrain and collision cells in `map.ts`, fishing in `fishing.ts`, props and projectiles in `props.ts` and `practice.ts`, and character poses in `residents.ts`. |
| `src/movement/` | Input priority in `steering.ts`, Grid Engine and Arcade Physics in `collision.ts`, and separate modules for actions, climbing, gliding, riding, sailing and stamina. |
| `src/combat/` | Attacks, shields, enemies, pickups, respawns and Last Stand. The renderer and hit detection share blade timing through `sword.ts`. |
| `src/ui/` | Keyboard and touch controls, area menu, settings, HUD, control tips, Lab and duel interface. |
| `src/styles/` | Component styles and responsive rules. Import stylesheets through `index.css` in cascade order. |
| `src/render/` | Phaser scene, texture caching, camera, map atlas and traveler rendering. |
| `src/art/` | Pixel drawing tools and palette, with subdirectories for `areas/`, `scenery/` and `traveler/`. |
| `src/audio/` | Local sound effects enabled by the first player gesture. |

Each tile spans 16 source pixels. The compass sits at (0, 0), with positive Y pointing south. Put shared positions in `src/world/map.ts` so drawing and collision checks use the same coordinates.

## Simulation and rendering

The update loop in `src/main.ts` caps elapsed time at 50 ms. Opening a menu pauses the field. Last Stand advances the duel separately. The walker converts elapsed time to 60 Hz ticks. Grid Engine handles tile steps, while both pixel modes use Arcade Physics. The collision layer and the artwork share the same world coordinates.

Phaser uses the Canvas renderer in pixel-art mode. Characters and props reuse textures while their poses stay the same. Water is batched by body of water and grass by row to preserve depth. Particles and hitboxes use a camera-sized canvas. The camera scrolls in whole source pixels. The canvas scales by an integer number of display pixels and crops its outer edges to fit the screen. The collision layer stays hidden beneath the original scene art.

## Verify

Install test browsers once with `npx playwright install chromium webkit`. Set `CHROME_CHANNEL=chrome` to use installed Chrome explicitly.

- `npm test` runs `test/unit/` in Node and `test/browser/` in headless Chromium. The browser suites share Phaser fixtures in `test/support/`.
- `npm test -- test/browser/movement/riding.test.ts` runs a single suite. Use `npm test -- riding` to check both the movement and interface suites for riding.
- `npm run coverage` enforces 100% statements, branches, functions and lines per TypeScript file under `src/`. Open `test-results/coverage/index.html` for details.
- `npm run verify` builds, checks coverage and runs `npm run smoke` offline in desktop Chromium and mobile-sized WebKit. Inspect screenshots in `test-results/`.
- `npm run bench` measures frame callbacks in the latest build. Compare two builds with `npm run bench -- path/to/before.html dist/index.html`. See the [review and benchmark results](review.md).

## Troubleshooting

- **Missing browser executable** — rerun `npx playwright install chromium webkit` after Playwright updates. On supported Linux hosts, `npx playwright install --with-deps chromium webkit` also installs system libraries. The Chrome channel override affects Chromium checks only.
- **Blank offline view** — open the built `dist/index.html`. The root HTML expects Vite to resolve source imports.
- **Stale notices** — run `npm ci` first. For intentional dependency changes follow the [notice review](releasing.md#dependency-review).
- **Intermittent input failures** — capture the browser, area and exact input order. Reproduce with the controlled clock in `scripts/smoke/replay.ts` before adjusting timing assertions.

## GitHub Pages

The relative Vite base keeps the same build playable at `/pixel-lab/` and offline. The repository uses **Settings → Pages → GitHub Actions**. See [packaging and deployment](releasing.md) for the distribution files, checks and manual workflow.

## Movement references

The Vite setup follows the [Phaser Vite TypeScript template](https://github.com/phaserjs/template-vite-ts). [Grid Engine](https://github.com/Annoraaq/grid-engine) runs tile movement through its headless API and Phaser tilemap adapter. Phaser Arcade Physics drives both pixel modes. The ROM projects informed the timing and controls. All sprites are original.

| Reference | Takeaway for Pixel Lab |
| --- | --- |
| [pret/pokefirered player movement](https://github.com/pret/pokefirered/blob/master/src/field_player_avatar.c) and [step tables](https://github.com/pret/pokefirered/blob/master/src/event_object_movement.c) | The on-foot controller distinguishes turning from rest and changing course mid-walk. Its movement tables informed the 16-tick walk and eight-tick run. Pixel Lab skips the stationary turn delay. |
| [pret/pokecrystal movement tables](https://github.com/pret/pokecrystal/blob/master/engine/overworld/map_objects.asm) and [Island Walker](https://github.com/Rangi42/island-walker/blob/main/README.md) | Crystal groups steps by distance and duration. Island Walker adds a 60 fps overworld and B-button running. Pixel Lab uses a fixed 60 Hz simulation with one-pixel walking increments and double speed on B. |
| [GB Studio top-down engine](https://github.com/chrismaltby/gbvm/blob/main/src/states/topdown.c) | Evaluate the next direction at the grid boundary. Pixel Lab keeps the most recent direction for the next step. |
| [Adventure Reforged](https://github.com/shin-gamedev/gbs-plugins) | Try free diagonal movement around solid obstacles. Free walk normalizes diagonal speed and uses Arcade collision separation so the traveler can slide along fences. |
| [Game Boy Pan Docs](https://github.com/gbdev/pandocs/blob/master/src/Tile_Data.md) | Hardware tiles are 8×8 pixels with four color indices. Pixel Lab pairs 16-pixel movement cells with small pixel stamps, flat swatches and an optional four-tone green palette. |
