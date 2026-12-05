# Marketplace packages

The current GoLand theme collection includes twelve matched app/terminal palettes, GoLand Setup and navigation shortcuts. It has no worker and requests no host capabilities.

Developer Commands and Agent Profiles have been removed from the source and generated modern package. Their panel files, generator, shared panel bridge/styles, presets, launcher and dedicated tests are deleted. Historical release records describe earlier versions; they do not describe the current source. Release v1.5.0 updates the published indexes; refresh the source and update the theme package to remove the old panels from an existing installation.

## Package layout

- `legacy-orca-plugin.json` is the theme collection's source manifest (format 1). It is not at the root, so Orca's community directory reads `orca-catalog.json`. `orca-marketplace.json` keeps 1.4.244 users on the immutable `v1.8.1` tag.
- `plugins/goland-style/` is generated from the same theme/setup source for the newer manifest field names and icon identifiers. Do not edit generated files directly.
- `plugins/jetbrains-icons/` is a separate data-only package, with four icon variants.
- `orca-catalog.json` pins the committed release packages. Historical release hashes remain unchanged.

im Studio File Icons (JetBrains-style) require Orca 1.4.245+. Excalidraw belongs to Orca’s official catalog; listing its reserved identity in a personal catalog causes Orca to reject the source. The installed host checked was 1.4.244; see [compatibility observations](developer-compatibility.json). Existing developer-kit JSON evidence records historical tests of the removed panels and is retained for provenance.

## Validation and packaging

```sh
npm ci
npm test
npm run verify:orca -- /Applications/Orca.app
npm run test:browser
npm run package:marketplace
```

Before publishing a changed package, bump its version, commit the package files, generate the catalog with `node scripts/build-catalog.cjs <full-package-commit>`, validate it, and commit the catalog separately. Set the intended release ref in the publishing process before creating the release. Local source changes do not alter installed or published immutable versions.

## MRs prototype release

The marketplace publishes a clearly labeled sample-only MRs right-sidebar panel. `plugins/mrs-panel` is the stock-compatible source; `plugins/mrs-panel-modern` is generated for the modern catalog. Its live provider and review-session limitations are described in [the package README](../plugins/mrs-panel/README.md). The legacy catalog installs the package-root tag `mrs-panel-v0.1.0`.
