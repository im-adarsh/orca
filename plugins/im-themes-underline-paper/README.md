# im Themes · Underline Paper

56 app themes with matching terminal themes: every family in **im Theme Collection** and **im Herdr-style Themes**, in paper mode with a subtle active tab fill (Orca 1.4.312 ignores the legacy underline).

Pick the same **…-underline-paper** name for the app theme and the terminal theme. Requires Orca 1.4.253+.

56 of these are **derived**: the source family does not ship paper mode, so the surfaces were rebuilt from the family's own accent and surface tint. Their names carry `-paper` like the rest; see `docs/tab-variant-adaptations.json` for which.

Tab treatment follows GoLand's Islands UI (`platform/platform-resources/src/themes/islands`, pinned in `docs/palette-sources.json`). Colors below Orca's contrast floors are lightened or darkened until Orca keeps them.

The adaptation is MIT; the package is `MIT AND Apache-2.0` because the palettes derive from JetBrains' Apache-2.0 editor schemes and herdr's Apache-2.0 palettes. Every notice is included: see [THIRD_PARTY_THEMES.md](THIRD_PARTY_THEMES.md) and `licenses/`.
