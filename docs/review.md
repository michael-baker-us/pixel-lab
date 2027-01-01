# Pixel Lab review

This is a historical snapshot of the performance work in `51466f2`. See [current testing instructions](development.md#verify) to measure the current build.

## Findings and fixes

- **Uneven walking.** Rounded 60 Hz timestamps could leave the traveler still for one frame and move two pixels on the next. The movement clock now allows a quarter-millisecond tolerance and carries the remainder forward. A regression test checks each step in Free walk, Four-way and Grid walk.
- **Redundant rendering.** Phaser was repainting offscreen enemies, unchanged props and a world-sized effects canvas. The renderer now skips hidden enemies, caches poses, batches water and grass, and limits effects to the camera. It only changes depth when a sprite moves between layers.
- **Stale textures.** Rebuilding a scene could leave sprites attached to canvases from the previous scene. A test now checks traveler animation and grass updates after a rebuild.
- **Repeated work.** Movement skips distant props before collision separation. Interaction prompts find the closest candidate in one pass. The HUD updates when its visible state changes.

## Verification

The original 68 tests covered 38.28% of source lines when run together under Istanbul. The expanded 107 tests cover all 2,576 lines, 1,935 branches, 279 functions and 3,029 statements across all 23 TypeScript files under `src/`. Coverage excludes tooling, dependencies, HTML and CSS. The separate smoke suite exercises the built page offline in desktop Chromium and mobile-sized WebKit.

A clean `npm ci` followed by `npm run verify` passed. Two shuffled test runs also passed. In 20 fixed-time canvas comparisons against `bd6e0e4`, 16 matched exactly. The other four differed by three pixels each at the same grass edge. Batching removes the fringe from drawing adjacent tufts individually.

## Frame timing

Run `npm run bench -- before.html dist/index.html` with two offline builds. Repeat in reverse order to reduce the influence of machine load. Each pass uses headless Chromium at 1440 × 900, warms each scene for 30 frames and samples 120 frames. The table averages both orders in milliseconds per animation frame.

| Scene | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| Center | 1.25 | 0.74 | 40.9% |
| Objects | 1.49 | 0.78 | 48.1% |
| Swimming | 1.61 | 0.99 | 38.7% |
| Monsters | 1.49 | 1.25 | 16.2% |
| Hitboxes | 1.56 | 1.02 | 34.3% |
| Overall | 1.48 | 0.96 | 35.5% |

Neither build recorded an interval over 25 ms across 1,200 frames per build. The measurements cover time in animation callbacks. Browser compositing, display latency and physical phone performance remain unmeasured. For a device check, hold a diagonal through the rock course, cut grass during a spin and swim past a ring while watching for uneven scrolling.
