# im Themes · Pill Paper

56 app themes with matching terminal themes: every family in **im Theme Collection** and **im Herdr-style Themes**, in paper mode with an accent-filled active tab pill on a plain strip.

Pick the same **…-underline-paper** name for the app theme and the terminal theme. Requires Orca 1.4.253+.

56 of these are **derived**: the source family does not ship paper mode, so the surfaces were rebuilt from the family's own accent and surface tint. Their names carry `-paper` like the rest; see `docs/tab-variant-adaptations.json` for which.

Every theme here meets the same state contract — the same feature set in each family's own colours.
See [docs/design/state-contract.md](https://github.com/im-adarsh/orca/blob/main/docs/design/state-contract.md).

The style id is still `underline` so your selection survives the rename: Orca 1.4.313 ignores
`--tab-active-indicator` and the tab pill's border is hardcoded transparent, so there is no
underline to draw and that cell is now the Islands pill. Tab treatment follows GoLand's Islands UI
(`platform/platform-resources/src/themes/islands`, pinned in `docs/palette-sources.json`).
Colors below Orca's contrast floors are lightened or darkened until Orca keeps them. Rounded
corners are fixed by Orca and depend on [stablyai/orca#71361](https://github.com/stablyai/orca/issues/71361).

The adaptation is MIT; the package is `MIT AND Apache-2.0` because the palettes derive from JetBrains' Apache-2.0 editor schemes and herdr's Apache-2.0 palettes. Every notice is included: see [THIRD_PARTY_THEMES.md](THIRD_PARTY_THEMES.md) and `licenses/`.
