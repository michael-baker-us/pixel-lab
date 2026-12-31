# Pixel Lab

An experimental playground for developing and testing top-down 2D pixel-art game mechanics.

[Play Pixel Lab on GitHub Pages](https://michael-baker-us.github.io/pixel-lab/)

Fifteen connected outdoor areas for testing movement, combat, items and interactions. Open `dist/index.html` in a browser after building. The prototype works offline.

![The traveler between a sand arena and cuttable grass](docs/pixel-lab.png)

[Watch a practice run](docs/practice.gif) · [Climbing and swimming](docs/outdoors.gif) · [Glider practice](docs/gliding.png) · [Last Stand](docs/laststand.png) · [Riding](docs/riding.png) · [See the map](docs/grounds.png) · [See the four-tone palette](docs/four-tones.png)

## Quick tests

Walk to a practice area or open **Areas** with **M**. The panel opens on the right and pauses play. Select a marker or a destination to start a drill. Press M again or Esc to resume.

Each area shows its keyboard or touch controls for six seconds when you arrive. Press **H** or tap **?** to toggle the instructions. To leave them on, enable **Keep area controls visible** in Settings.

| Key | Area | Try this |
| --- | --- | --- |
| 1 | Monsters, west | Tap Space to hit the nearest purple wisp, then walk left to collect amber. Reset and walk straight toward it with your sword put away to test your shield. |
| 2 | Grass, east | Tap Space to cut several tufts. Walk into the patch and hold Space until the gold flash. Release to spin. Grass regrows in five seconds. |
| 3 | Movement, across the bridge | Weave between rocks, run along a wall or try a tight corner. Press V and repeat with a different movement mode. |
| 4 | Dummies | Slash the straw dummy. Hold and release for a spin, then compare the hit and damage counters. |
| 5 | Shield range | Stay facing east to reflect the first shot. Step closer for crossfire or press C to roll through a bolt. |
| 6 | Interactions | Press E to talk to Mira. Try the sign, open the chest, then flip the switch to open the north gate. |
| 7 | Objects | A gold arrow marks the selected object. Press E to push a wooden crate onto a plate or lift a clay pot. Aim and press E again to throw. |
| 8 | Terrain | Walk east through water, mud, ice and reeds. Release movement on ice to test sliding. |
| 9 | Traversal | Press E to jump north over the ledge. Walk back via either staircase. |
| T | Items | Press E to shoot the middle target. Use Q to cycle between bow, bomb and boomerang. |
| F | Climbing | Climb the ladder or take the vines on the right. Hold Up and add Left approaching the bend. Hold Shift or B for a faster climb. The gold berry at the bend restores one-third of the stamina wheel once per climb, up to a full wheel. It returns when you reach the top or bottom, including after a fall. |
| G | Swimming | Swim through all three gold rings. Each ring restores one-third of the stamina wheel once per swim, shows a check mark and disappears. Hold Shift or B to swim faster. |
| P | Gliding | Walk or run off any edge of the cliff. Press E or tap Open during the fall. Steer with the movement keys or D-pad. |
| N | Last Stand | Press E or tap Fight to challenge the Ember Wisp. Win in the field or face a final duel when your hearts run out. |
| K | Riding | Press E or tap Mount beside the horse. Follow the track and collect five gold horseshoes in any order. Tap Shift or B to gallop. |
| 0 | Center | Return to the compass for a safe start. On touch screens, open the map and choose Center. |

**[Riding](docs/riding.png).** Walk north from the west side of Interactions to reach the paddock. The oval surrounds a 30-tile grass straight with white marks every ten tiles. Start at either end to test three chained gallops.

Each tap of Shift or B spends one of three gold spurs. Tap again when the strip flashes green to extend the gallop. Trot or stop to recover one spur every 0.7 seconds. In Free walk, release the directions during a gallop to follow the oval. Steer with the movement keys or D-pad to take over. Press C or tap Brake to end a burst early. Press E or tap Dismount to leave the horse where you stop. Walk back to it to remount. The south gate is for walkers. Press R to reset the horse and all five pickups.

**[Ember Wisp fight](docs/ember.png).** Start with three hearts in the court north of Terrain. Sidestep the rush lane, keep moving during the hunt and get out of the flare circle. Press C to roll. Attack when stars appear over the wisp. A slash deals 1 HP and a charged spin deals 2. The wisp has 10 HP and speeds up at half health. Defeat it here to win outright.

**[Last Stand](docs/laststand.png).** Lose your last heart and the field freezes. The wisp keeps its exact remaining HP. You have one bar left. Win within five turns to get back up with one heart. A single hit or running out of turns ends your attempt. Retry starts a new field fight.

**[Strike power](docs/power.png).** A six-sided die sets your Strike damage for the entire duel. A roll of 1–2 gives 1 damage, 3–5 gives 2, and 6 gives 3. Press **1** to keep the result or **2** to reroll once. The second roll is final, even if it’s lower. Neither choice spends a turn.

**When can I Strike twice?** A **Free hit** means the Wisp skips its attack this turn. You act first again next turn. Look for **2 Strikes to win** when both hits together will finish it. For example, with 2 power and a Dodge bonus, you can deal 4 now and 2 next turn. At 7 HP the Wisp survives both hits, so take the free hit and Parry next turn.

**[Dodge](docs/dodge.png).** The first wave waits for you. Move with **← →** or **A/D**, or tap an island. Reach **SAFE** before the fireballs land. The safe island changes after every wave. Get caught once and the duel ends. Clear all three waves to avoid the attack. If **Next** shows **Free hit**, your next Strike also gains 2 damage.

Choose a move by number, arrows and Enter, or tap. Take as long as you need to plan.

| Move | When to use it |
| --- | --- |
| 1 Strike | Hit first for your rolled damage. Finish the wisp or take a free hit to avoid retaliation. |
| 2 Dodge | Jump between islands to evade three waves. Use once per duel, before the final turn. |
| 3 Parry | The marker bounces until you tap or press Space. Land in gold on either pass to reflect 2 damage, or hit the bright center for 3. A miss is fatal. |

**Gold feathers.** You can walk underneath a hovering feather without collecting it. Fly through a feather with the sail open to restore one-third of the stamina wheel, up to full. Each edge has a feather, with one more beyond the blue updraft. A check mark confirms the pickup. Each feather returns on landing, even after a hard fall. Folding and reopening the sail keeps spent feathers hidden.

**Glider practice.** Leave the summit in any direction. Coast straight from the north, south or west edge to settle on the outer ring. Open later to aim for a bullseye. For the east course, open the sail about 0.4 seconds after leaving the edge to coast toward the center bullseye. Watch your shadow to aim. Press E again to fold or reopen the sail. Steer northeast and fold low for the near ring, or head southeast through the blue updraft and turn east for the far ring. Lift adds height while the sail continues to drain stamina. An empty wheel closes the sail. Hard landings cost half a heart. Press E after landing to return to the summit, take the stone stairs on the south face, or press R to reset the drill.

The [stamina wheel](docs/stamina.gif) appears on vines, in the pond and in flight. When climbing or swimming, moving drains it, and holding Shift or B costs more per stroke or step. Hold still to conserve stamina. The wheel turns red at one quarter and refills on land. Ladders cost no stamina.

If the wheel empties, you drop from the vines or return to the shore where you entered the pond. You flinch and lose half a heart on landing. All three rings reappear and the counter resets as soon as you reach shore, whether you swim out or get rescued. Wait for the wheel to refill before climbing vines or swimming again.

To reach the new drills on foot, head south through the rock course. Turn left for the cliff, right for the pond or continue south to the glider field. Climbing and swimming start automatically. The sword and roll are disabled until you reach solid ground.

**R** or **Reset** restarts the current area. Shortcuts and resets refresh the selected drill, restore hearts, clear amber and keep your settings. Return to the center with 0 to reset the whole field. Walking between areas preserves the current run.

Purple wisps take one hit and red ones take two. They return after eight seconds once you move away. A slash makes a wisp flash and skid. A charged spin sends it farther. Collect amber where the wisp disappears. Face a wisp with your sword put away to block and repel it.

[Watch knockback in slow motion](docs/knockback.gif). To test it yourself, press **5** and face left to take a bolt from behind. An unblocked hit costs one heart and interrupts your swing. You skid for 16 frames, then regain control while still protected. The protection lasts 80 frames from impact. Adjust **Knockback** in the Lab to change the distance for both you and the wisps. Each third piece of amber restores one heart, up to three. Losing all hearts restarts the current drill outside Last Stand.

## Practice lab

Open **Lab** or press **L**. Change walk speed, sword timing, knockback and reach while playing. Toggle invincibility or quarter-speed playback for timing tests. Hitboxes show solid tiles and objects in red, the traveler’s feet in cyan and the sword’s reach and sweep in yellow. Close the panel to keep playing with the current settings.

Choose one to eight enemies, then select **Spawn & enter arena**. Mixed groups use ordinary and armored wisps. Swift wisps pursue from farther away. The arena keeps the chosen group for retries.

## Controls

| Control | Action |
| --- | --- |
| WASD, arrow keys or touch D-pad | Walk and aim. Free walk supports eight directions. |
| Space, J, X or the touch sword button | Tap to slash. Hold for a golden flash, then release to spin. |
| V or Settings → Movement | Cycle through Free walk, Grid walk and Four-way. |
| Settings → Palette | Choose Pocket color or Four tones |
| B or Shift | Hold to run on foot. Tap to gallop on horseback |
| Drag on the scene | Steer from the initial touch point. Pull farther to run or spend a spur. |
| C or Roll / Brake | Dodge on foot or end a gallop early |
| E or the action button | Push, lift, throw, interact, jump, mount, dismount or use an item |
| Q or Next item | Switch equipment at the item range |
| H or ? | Toggle instructions for the current area |
| M or Areas | Check your position or jump to a drill |
| L or Lab | Toggle developer controls |
| Esc or the menu button | Adjust zoom, running and control tips or return to the center |
| Esc or B | Close an open panel |

## Comparing movement

Hold Left and add Up at the center. Release Up while continuing to hold Left. Press V to repeat with the next controller. Add a mode to the URL to start directly in that mode.

| Mode | Left and Up together | Release Up |
| --- | --- | --- |
| Grid walk · `?mode=grid` | Finish the tile and turn north if Up is still held | Turn west at the next tile edge |
| Free walk (default) · `?mode=free` | Move northwest at the same speed as walking straight | Turn west on the next tick |
| Four-way · `?mode=four` | Turn north on the next tick | Turn west on the next tick |

Switching to Grid walk snaps the traveler to the nearest open cell. The other modes preserve the current pixel position. In Grid walk, a quick tap can queue one step if all keys are released. Holding a direction takes priority over a released tap.

## GitHub research

The prototype follows the [Phaser Vite TypeScript template](https://github.com/phaserjs/template-vite-ts) in the existing Vite project. [Grid Engine](https://github.com/Annoraaq/grid-engine) runs tile movement through its headless API and Phaser tilemap adapter. Phaser Arcade Physics drives both pixel modes. The ROM projects informed the timing and controls. All sprites are original.

| Reference | Takeaway for Pixel Lab |
| --- | --- |
| [pret/pokefirered player movement](https://github.com/pret/pokefirered/blob/master/src/field_player_avatar.c) and [step tables](https://github.com/pret/pokefirered/blob/master/src/event_object_movement.c) | The on-foot controller distinguishes turning from rest and changing course mid-walk. Its movement tables informed the 16-tick walk and eight-tick run. This trial removes the stationary turn delay. |
| [pret/pokecrystal movement tables](https://github.com/pret/pokecrystal/blob/master/engine/overworld/map_objects.asm) and [Island Walker](https://github.com/Rangi42/island-walker/blob/main/README.md) | Crystal groups steps by distance and duration. Island Walker adds a 60 fps overworld and B-button running. Pixel Lab uses a fixed 60 Hz simulation with one-pixel walking increments and double speed on B. |
| [GB Studio top-down engine](https://github.com/chrismaltby/gbvm/blob/main/src/states/topdown.c) | Evaluate the next direction at the grid boundary. Pixel Lab keeps the most recent direction for the next step. |
| [Adventure Reforged](https://github.com/shin-gamedev/gbs-plugins) | Try free diagonal movement around solid obstacles. Free walk normalizes diagonal speed and uses Arcade collision separation so the traveler can slide along fences. |
| [Game Boy Pan Docs](https://github.com/gbdev/pandocs/blob/master/src/Tile_Data.md) | Hardware tiles are 8×8 pixels with four color indices. Pixel Lab pairs 16-pixel movement cells with small pixel stamps, flat swatches and an optional four-tone green palette. |

## Develop

Use Node.js 22.13 or newer. Run `npm ci` to install the locked dependencies and `npm run dev` to start Vite. Run `npm run build` for type checking and the single-file build.

### GitHub Pages

Push to `main` to publish the game. [Deploy GitHub Pages](.github/workflows/pages.yml) installs locked dependencies, runs `npm run build` and publishes only `dist/`. The relative Vite base keeps the same build playable at `/pixel-lab/` and offline. To redeploy, open **Actions → Deploy GitHub Pages → Run workflow** and choose `main`. The repository uses **Settings → Pages → GitHub Actions**.

### Where to make changes

`src/main.ts` starts Phaser, connects the game systems and advances the simulation. Follow a key press from `src/ui/controls.ts` through `src/movement/walker.ts` to `src/render/traveler.ts`.

| Directory | Responsibilities |
| --- | --- |
| `src/world/` | Stations, terrain and collision cells in `map.ts`, props and projectiles in `props.ts` and `practice.ts`, and character poses in `residents.ts`. |
| `src/movement/` | Input priority in `steering.ts`, Grid Engine and Arcade Physics in `collision.ts`, and separate modules for actions, climbing, gliding, riding and stamina. |
| `src/combat/` | Attacks, shields, enemies, pickups, respawns and Last Stand. The renderer and hit detection share blade timing through `sword.ts`. |
| `src/ui/` | Keyboard and touch controls, area menu, settings, HUD, control tips, Lab and duel interface. |
| `src/styles/` | Component styles and responsive rules. Import stylesheets through `index.css` in cascade order. |
| `src/render/` | Phaser scene, texture caching, camera, map atlas and traveler rendering. |
| `src/art/` | Pixel drawing tools and palette, with subdirectories for `areas/`, `scenery/` and `traveler/`. |
| `src/audio/` | Local sound effects enabled by the first player gesture. |

Each tile spans 16 source pixels. The compass sits at (0, 0), with positive Y pointing south. Put shared positions in `src/world/map.ts` so drawing and collision checks use the same coordinates.

### Rendering choices

Phaser uses the Canvas renderer in pixel-art mode. Characters and props reuse textures while their poses stay the same. Water is batched by body of water and grass by row to preserve depth. Particles and hitboxes use a camera-sized canvas. The camera scrolls in whole source pixels. The canvas scales by an integer number of display pixels and crops its outer edges to fit the screen. The collision layer stays hidden beneath the original scene art.

### Verify

Install test browsers once with `npx playwright install chromium webkit`. Set `CHROME_CHANNEL=chrome` to use installed Chrome explicitly.

- `npm test` runs `test/unit/` in Node and `test/browser/` in headless Chromium. The browser suites share Phaser fixtures in `test/support/`.
- `npm test -- test/browser/movement/riding.test.ts` runs a single suite. Use `npm test -- riding` to check both the movement and interface suites for riding.
- `npm run coverage` enforces 100% statements, branches, functions and lines per TypeScript file under `src/`. Open `test-results/coverage/index.html` for details.
- `npm run verify` builds, checks coverage and runs `npm run smoke` offline in desktop Chromium and mobile-sized WebKit. Inspect screenshots in `test-results/`.
- `npm run bench` measures frame callbacks in the latest build. Compare two builds with `npm run bench -- path/to/before.html dist/index.html`. See the [review and benchmark results](docs/review.md).
