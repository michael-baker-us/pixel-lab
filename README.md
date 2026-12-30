# Willowbrook

A top-down woodland adventure in one small village. Explore the sun gate, three cottages, gardens and river crossings. Five villagers and four sprout-eared creatures go about their routines while nine wild wisps guard the paths. The gate is sealed and buildings are exteriors. The prototype has no inventory or save system.

![A traveler at the Willowbrook crossroads](docs/willowbrook.png)

[Watch the sword in action](docs/sword.gif) · [See the four-tone palette](docs/four-tones.png)

## Play

Open `dist/index.html` directly in a browser after building. It includes the artwork, font, renderer and their license notices, and works offline.

Press Space at the crossroads to slash the wisp directly below the traveler. Move down to pick up the amber, then turn east to cut grass. Tap to slash and return to your shield. Hold until the sword flashes gold and release for a spin attack. Free walk lets you aim diagonally. You can move during a swing without changing its direction.

Purple wisps take one hit. Red wisps take two. Face an incoming wisp with your sword put away to automatically block and repel it. Hits from the side or behind, or while your guard is down, cost one heart and grant brief protection. Collecting every third piece of amber restores one heart, up to three. Losing all hearts restarts the field and resets your count. Grass grows back after ten seconds. Wisps return after twelve seconds once you have moved away.

Villagers and pets are safe from attacks. Try walking up to the sprout-eared creature by the owl statue, then pause beside the florist at the bridge. Villagers turn toward you, wave and wait until you walk away to continue their routines. Face a villager during a greeting to wave back. Greetings never change your facing direction.

| Control | Action |
| --- | --- |
| WASD, arrow keys or touch D-pad | Walk and aim. Free walk supports eight directions. |
| Space, J, X or the touch sword button | Tap to slash. Hold for a golden flash, then release to spin. |
| V or Settings → Movement | Cycle through Free walk, Grid walk and Four-way. |
| Settings → Palette | Choose Pocket color or Four tones |
| B or Shift | Hold while moving to run at double speed |
| Drag on the scene | Steer from the initial touch point. Pull farther to run. |
| M or the map button | Check your position |
| Esc or the menu button | Adjust zoom, running and control tips or restart at the crossroads |
| Esc or B | Close an open panel |

## Comparing movement

Hold Left and add Up at the crossroads. Release Up while continuing to hold Left. Press V to repeat with the next controller. Add a mode to the URL to start directly in that mode.

| Mode | Left and Up together | Release Up |
| --- | --- | --- |
| Grid walk · `?mode=grid` | Finish the tile and turn north if Up is still held | Turn west at the next tile edge |
| Free walk (default) · `?mode=free` | Move northwest at the same speed as walking straight | Turn west on the next tick |
| Four-way · `?mode=four` | Turn north on the next tick | Turn west on the next tick |

Switching to Grid walk snaps the traveler to the nearest open cell. The other modes preserve the current pixel position. In Grid walk, a quick tap can queue one step if all keys are released. Holding a direction takes priority over a released tap.

## GitHub research

The prototype follows the [Phaser Vite TypeScript template](https://github.com/phaserjs/template-vite-ts) in the existing Vite project. [Grid Engine](https://github.com/Annoraaq/grid-engine) runs tile movement through its headless API and Phaser tilemap adapter. Phaser Arcade Physics drives both pixel modes. The ROM projects informed the timing and controls. All village sprites are original.

| Reference | Takeaway for Willowbrook |
| --- | --- |
| [pret/pokefirered player movement](https://github.com/pret/pokefirered/blob/master/src/field_player_avatar.c) and [step tables](https://github.com/pret/pokefirered/blob/master/src/event_object_movement.c) | The on-foot controller distinguishes turning from rest and changing course mid-walk. Its movement tables informed the 16-tick walk and eight-tick run. This trial removes the stationary turn delay. |
| [pret/pokecrystal movement tables](https://github.com/pret/pokecrystal/blob/master/engine/overworld/map_objects.asm) and [Island Walker](https://github.com/Rangi42/island-walker/blob/main/README.md) | Crystal groups steps by distance and duration. Island Walker adds a 60 fps overworld and B-button running. Willowbrook uses a fixed 60 Hz simulation with one-pixel walking increments and double speed on B. |
| [GB Studio top-down engine](https://github.com/chrismaltby/gbvm/blob/main/src/states/topdown.c) | Evaluate the next direction at the grid boundary. Willowbrook keeps the most recent direction for the next step. |
| [Adventure Reforged](https://github.com/shin-gamedev/gbs-plugins) | Try free diagonal movement with solid residents. Free walk normalizes diagonal speed and uses Arcade collision separation so the traveler can slide along fences. |
| [Game Boy Pan Docs](https://github.com/gbdev/pandocs/blob/master/src/Tile_Data.md) | Hardware tiles are 8×8 pixels with four color indices. Willowbrook pairs 16-pixel movement cells with small pixel stamps, flat swatches and an optional four-tone green palette. |

## Develop

Use Node.js 22.13 or newer. Run `npm ci` to install the locked dependencies and `npm run dev` to start Vite. Run `npm run build` for type checking and the single-file build.

- `src/adventure.ts` controls attacks, shield blocks, pickups and respawns. `src/sword.ts` shares the blade angles and timing between drawing and hit detection. `src/art/adventure.ts` draws the traveler, wisps, sword, grass and particles. `src/sounds.ts` generates short action effects locally after the first sword input.
- `src/movement.ts` runs the three movement modes at 60 ticks per second. Four-way reads the newest held direction every tick. Four-way and Free walk check a small rectangle around the boots against scenery and residents. Grid walk checks a whole tile before stepping.
- `src/world.ts` defines roads, landmarks, and collision cells. Each tile spans 16 source pixels. Road points use tile coordinates. Bridge, cottage and garden positions use source pixels. The crossroads are at (0, 0). Positive Y points south. Prop positions mark their feet.
- `src/art/` contains original sprite drawings, ground decoration and path layout. Seeded variation keeps the scenery stable across reloads. The ground renderer and route tests both read the road definitions in `world.ts`.
- `src/residents.ts` defines each routine as a sequence of offsets from home, wait times and facing directions. It also handles greetings, eye movements and animation timing. A moving resident reserves its start and destination until the step completes.
- `src/scene.ts` caches textures and sorts sprites by their feet. It builds the map from the same static scenery and uses a Phaser camera to follow the traveler.
- `src/main.ts` handles keyboard and pointer input, movement timing and the map and settings panels.

### Rendering choices

Phaser uses the Canvas renderer in pixel-art mode. Each character has a small canvas texture that changes with its pose. The camera scrolls in whole source pixels. The canvas scales by an integer number of display pixels and crops its outer edges to fit the screen. The collision layer stays hidden beneath the original scene art.

### Verify

Install test browsers once with `npx playwright install chromium webkit`. Run `npm test` for resident behavior and browser-based Phaser movement, collision and reachability checks. After `npm run build`, run `npm run smoke` to open the file offline in desktop Chromium and mobile-sized WebKit. Screenshots go under `test-results/`. Set `CHROME_CHANNEL=chrome` to use installed Chrome explicitly.
