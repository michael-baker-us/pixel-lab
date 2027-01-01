# Security and privacy

## Reporting a vulnerability

If GitHub shows **Report a vulnerability** under the repository’s [Security tab](https://github.com/michael-baker-us/pixel-lab/security), use that private form. Include the affected revision or build, browser, impact and a minimal reproduction using synthetic data.

If the private form is unavailable, open a [public issue](https://github.com/michael-baker-us/pixel-lab/issues/new) asking for a private reporting channel. Share only that request. Wait for a private channel before sending details. Never post credentials, private URLs, identifying screenshots or exploit details publicly.

## What the game accesses

Pixel Lab processes keyboard and pointer input locally. A player gesture enables synthesized Web Audio. The game uses the URL’s `mode` parameter to choose a movement controller. It has no account system, telemetry, saved progress or application cookies. Settings and play state live in memory until reload.

The offline HTML includes the game, artwork, scripts and font. It works with networking disabled. The [hosted demo](https://michael-baker-us.github.io/pixel-lab/) uses GitHub Pages, which receives browser requests under [GitHub’s privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Development and browser installation also contact package or browser distribution services. Do not put secrets in client code, URLs, build variables or screenshots.

## Dependency review

Run `npm audit` alongside the [notice review](docs/releasing.md#dependency-review). The lockfile does not describe every library inside prebuilt JavaScript.

Grid Engine 2.55.1 contains Lodash 4.17.21 through tiled-property-flattener. This differs from the separately installed Lodash 4.18.1. See the [template advisory](https://github.com/advisories/GHSA-r5fr-rjxr-66jc) and [property-path advisory](https://github.com/advisories/GHSA-xxjr-mmjv-4gpg). Pixel Lab builds the tilemap internally and has no player-supplied map or template import. Review any change to that boundary. Track an upstream rebuild and check the bundled version again before distribution.
