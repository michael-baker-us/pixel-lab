# Contributing to Pixel Lab

Start with the [play guide](docs/guide.md) and [development guide](docs/development.md). Follow the [code of conduct](CODE_OF_CONDUCT.md). Use [private reporting instructions](SECURITY.md) for sensitive issues.

## Make one experiment reproducible

1. Use Node.js 22.x, version 22.13 or later. Run `npm ci`, then `npx playwright install chromium webkit`.
2. Run `npm run dev`. Open **Areas** with **M**, choose the drill and press **R** before each comparison. Record the movement mode, input sequence and any Lab settings.
3. Keep the change focused. Add a regression test near the behavior it covers. Use the [repository guidelines](AGENTS.md) for style and file placement.
4. Run `npm run verify`. Inspect the relevant desktop and mobile screenshots under `test-results/`. For build or licensing changes also check the [release package](docs/releasing.md).

## Submit the change

Use a short imperative commit subject. Examples from this repository include “Rename the prototype to Pixel Lab” and “feat: add lake area with fishing and sailing mechanics”.

Describe the player-visible result, link related issues when applicable and list checks run. Include a screenshot or GIF for visual changes. Remove sensitive information from recordings, logs and paths. Update the guide for changed controls and the unreleased changelog for noteworthy changes.

Contribute only material you can share under the applicable terms. For new code, art, fonts or sound from other sources, document provenance, permissions and required notices. Follow the [dependency review](docs/releasing.md#dependency-review) when changing packages.
