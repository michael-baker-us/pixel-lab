# Pixel Lab

**Pixel Lab is a sandbox for testing and tuning top-down 2D game mechanics.** Explore 17 connected pixel-art areas where you can adjust the timing of a sword swing, gallop on horseback, glide from cliffs or race a sailboat around an island.

**[Play Pixel Lab](https://michael-baker-us.github.io/pixel-lab/)** · [Play guide](docs/guide.md) · [Development](docs/development.md)

<a href="https://michael-baker-us.github.io/pixel-lab/"><img src="docs/tour.gif" width="754" alt="Play Pixel Lab. The tour groups 17 areas by stamina, movement on foot, exploration, swordplay and combat. It ends with a Last Stand duel against the Ember Wisp."></a>

<a href="docs/overworld.png"><img src="docs/overworld-preview.png" width="754" alt="Open the full overworld map. The preview shows the northern riding track, central practice areas and southern glider field and lake side by side."></a>

## Try it

Move with **WASD**, the **arrow keys** or the touch D-pad. Step into the grass, hold **Space** or the sword button until the blade flashes gold, then release to spin.

Open **Lab** (**L**) and turn on **Hitboxes** to see exactly where the sword reaches. Press **R** to reset the area, or open **Areas** (**M**) to try another drill. Tap **?** or press **H** for its controls.

## Run locally

Use Node.js 22.13+ on the 22.x line and npm.

```sh
npm ci
npm run dev
```

For [offline play](docs/offline.md), run `npm run build` and open `dist/index.html` in your browser.

[Area shortcuts](docs/guide.md#practice-areas) · [Movement modes](docs/guide.md#comparing-movement) · [Source layout](docs/development.md#source-layout) · [Testing](docs/development.md#verify)

## Project

[Contributing](CONTRIBUTING.md) · [Security and privacy](SECURITY.md) · [Packaging](docs/releasing.md) · [Changelog](CHANGELOG.md)

Pixel Lab is [MIT licensed](LICENSE). Bundled code and Jersey 10 retain their [own licenses](THIRD_PARTY_NOTICES.md).
