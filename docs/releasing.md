# Packaging and releases

[README](../README.md) · [Development](development.md) · [Changelog](../CHANGELOG.md) · [Notices](../THIRD_PARTY_NOTICES.md)

## Dependency review

1. Review changes to `package.json` and `package-lock.json`. Run `npm ci`, `npm ls --all` and `npm audit`. Check the installed manifests and upstream license, NOTICE and bundled library credits. Inspect prebuilt bundles as well as package metadata. See the [Grid Engine caveat](../SECURITY.md#dependency-review).
2. Compare new versions against the exact npm tarballs and source revisions. Review fonts and other assets separately. Update [supplemental sources](../scripts/attributions.md) and the reviewed versions in [the generator](../scripts/notices.ts) for packages with bundled code, missing licenses or special terms. Check optional binaries against the matching parent’s license before relying on shared text.
3. Run `npm run notices`, review the generated diff and run `npm run notices:check`. Include the regenerated file with the dependency change. The check runs offline after installation. It compares the lockfile, installed manifests and notice texts. It cannot discover unmarked third-party code or decide license compatibility.

The generator includes production transitives and the full development inventory, including platform packages. Tooling notices cover the dependencies used to build and test Pixel Lab. CI actions, Node, npm, system tools and Playwright browser installations are external prerequisites. They are not part of the downloadable game.

## Build a local archive

Use the [development setup](development.md#run-locally) and install [test browsers](development.md#verify). Packaging also needs `tar` on PATH. Run from the repository root.

```sh
npm run package
```

This runs `npm run verify` and creates `releases/pixel-lab-<version>.tar.gz` using the version in `package.json`. It checks the member list, compares every archived file to its source and verifies the embedded notices. Unpack into an empty directory and open `index.html` with networking disabled.

| Archive member | Purpose |
| --- | --- |
| `index.html` | Standalone game with the project license and runtime notices in a closing HTML comment |
| `LICENSE` | Pixel Lab MIT terms |
| `THIRD_PARTY_NOTICES.md` | Full dependency credits and license texts |
| `README.md` | [Offline instructions](offline.md) |

Keep all four files together when distributing the archive. The browser can also run the HTML alone. Preserve its license comment. The package manifest sets `private: true` to prevent npm publication. `npm pack --dry-run` builds and previews a separate npm file list for inspection.

## Version and deployment

For a planned release, select the version, update the package and lockfile together and review [Unreleased](../CHANGELOG.md#unreleased). Record the actual version and date only when released. Packaging does not create a tag, push commits or publish anything.

The [Pages workflow](../.github/workflows/pages.yml) runs the package checks on pull requests and pushes to `main`. Only a push or manual workflow run on `main` can upload and deploy `dist/`. The archive stays local to the build. GitHub Pages and GitHub Releases are separate distribution channels.
