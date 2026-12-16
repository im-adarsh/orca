# Changelog

## 1.13.0 — 2026-12-16

- Give all 504 themes a colored active tab, distinct tab labels, a visible current workspace outline, selected row fills, stronger dividers, focus rings and popover borders. Theme IDs and terminal palettes stay unchanged.
- Update im Theme Collection to 2.7.0, im Herdr-style Themes to 1.1.0 and all nine variant packages to 1.1.0.
- Show the actual tab and workspace colors in im Theme Setup and use consistent rounded corners inside the panel.
- Check the selection and focus colors across all 56 families even when Orca is absent.

## 1.12.0 — 2026-12-16

- Add GoLand Islands–style variants for every theme: all 56 families (39 im themes and 17 herdr-style) in three tab styles (accent underline, accent-filled active tab, tinted tab bar) and three modes (Dark, Light, Paper), as nine content-only plugins **im Themes · <Style> <Mode>** (448 app and 448 terminal themes). Existing plugin and theme ids are unchanged. Derived modes are machine-derived from each family's palette.
- Fix diff colours on Orca 1.4.312: the renderer drops a theme's diff hue when any derived diff tint falls under 4.5:1, which silently cost every theme its diff colours. Both generators now repair them (im Theme Collection 2.6.0, im Herdr-style Themes 1.0.1). Found with REA.
- Variant packages carry every third-party notice (popular themes MIT, JetBrains and herdr Apache-2.0) under `MIT AND Apache-2.0`.

## 1.11.0 — 2026-12-16

- Add **im Mono File Icons** 1.0.0: 38 original single-colour, terminal-style glyphs on a 16×16 grid that take the file tree's text colour (Orca masks `currentColor` SVGs, confirmed with REA on Orca 1.4.312). 225 extensions, 89 file names, folders and open folders.
- im Theme Collection 2.5.3: the im Theme Setup panel has a **Fonts** section with JetBrains' defaults (Inter interface; JetBrains Mono 13/400, line height 1.2, ligatures off), copy buttons, and your current editor font beside them. REA on Orca 1.4.312 shows plugins cannot change font settings, so fonts stay a one-time manual choice.
- Add `docs/orca-proposals/theme-geometry-and-options.md`, filed upstream as stablyai/orca#71361 (themeable corner radius, focused-pane outline, theme options).

## 1.10.0 — 2026-12-05

- Add **im Herdr-style Themes** 1.0.0: 17 flat, single-surface app/terminal themes from herdr's built-in palettes (pinned at herdr `e8d7d97`), JetBrains-style accent tab underline, bundled JetBrains Mono, and a herdr setup checklist (`presets/herdr-setup.json`).

## 1.9.3 — 2026-12-05

- Rename the marketplace from "Adarsh Orca Marketplace" to "IM Orca Marketplace" (catalog, legacy index, README and the im Theme Setup panel; theme collection 2.5.2).

## 1.9.2 — 2026-12-05

- Remove the MRs Panel Prototype from the repository, the catalog and the legacy marketplace index. Already installed copies keep working until uninstalled; earlier releases stay pinned in the community catalog's history.

## 1.5.4 — 2026-10-30

- Redesign the MRs right-sidebar prototype with compact search/filter/view controls, collapsible repositories and sample request details.
- Preserve native GitHub query text and GitLab parameter syntax in session views; queries remain explicitly unexecuted in sample mode.
- Fix narrow popovers, keyboard focus, provider labels, Unicode handling and credential-parameter rejection. No host or desktop changes.

## 1.5.3 — 2026-10-30

- Publish MRs Panel Prototype as a right-sidebar tab with sample repository groups, filter chips and session-only named presets. Live fetching, durable presets and native review sessions remain unavailable.
- Add pinned IntelliJ JSP/JSPX icons to all four JetBrains icon variants (package 1.0.1).
- Support legacy and modern marketplace clients without Orca host or desktop changes.

## Catalog fix — 2026-10-30

- Remove the reserved official Excalidraw entry that caused newer Orca to reject the entire personal catalog at Add source.
- Check catalog publisher provenance with Orca’s runtime validator, alongside manifest compatibility.

## 1.5.2 — 2026-10-30

- Remove custom Orca host patches, app build/testing tools, and the host-dependent MRs package and catalog listing. This repository publishes marketplace packages only.
- Keep Developer Commands and Agent Profiles removed, and retain the manifest compatibility fix.

## 1.5.1 — 2026-10-30

- Fix the portable root theme package: declare manifest format 1 for its legacy field names so both Orca 1.4.244 and the newer parser can load it.
- Keep the generated modern package explicitly at format 2, with its existing immutable version and hash.
- Add a regression check against both host parsers and update the legacy marketplace ref to the compatibility hotfix.

## 1.5.0 — 2026-10-30

- Add the separate MRs plugin for GitHub/GitLab/self-hosted GitLab, with repository groups, saved filters, encrypted account tokens and a native local-review handoff.
- Use a GitLab-style token filter bar with named saved filters and no redundant personal-queue tabs.
- Include a reproducible, hash-checked host patch for one MRs navigation entry below Tasks/Automations and an authenticated own-worker bridge.

- Native MRs is experimental and requires the custom host build; full-host regression verification is not green. Provider fixtures, the 884-test plugin suite and hidden native smoke test pass.

- Remove Developer Commands and Agent Profiles from both source and generated packages, including their launcher, presets, panel generator and dedicated tests.
- Remove workspace metadata and terminal text permissions from the GoLand theme collection.
- Keep GoLand Setup, palettes, navigation shortcuts, file icons and the pinned Excalidraw entry.

## 1.4.0

- Add Developer Commands and Agent Profiles panels with explicit terminal selection and paste without submission.
- Add Implementer, Reviewer, and Debugger instruction presets plus a shell-free Orca CLI launcher.
- Add a separate four-variant JetBrains file icon package using licensed upstream assets and documented original fallbacks.
- Prepare the newer catalog with immutable package hashes and the official Excalidraw editor; icon/editor installation requires the not-yet-stable Orca 1.4.245 API.
- Preserve the twelve consistent palettes and legacy marketplace compatibility.

## 1.3.1

- Unify major app, settings, popover, sidebar, editor and terminal surfaces for every palette using its existing editor/terminal base. Islands Dark now uses the preferred inner-panel #191A1C throughout.
- Retain contrast on controls, active selections, focus rings and semantic colors.
- Enforce exact surface equality for every registered theme and verify rendered surfaces rather than permitting a range of mismatched fills.
- Document the host sidebar tint and inactive-pane opacity overrides that can change the result.

## 1.3.0

- Add distinct Islands Dark/Light/Darcula, Classic Dark/Light, and High Contrast palettes with matched terminals.
- Restore modern New UI Dark surface values and give New UI themes explicit labels while preserving installed IDs.
- Use HTTPS for public marketplace plugin downloads, removing the requirement for a GitHub SSH key on every laptop.
- Expand the setup panel, source provenance, responsive previews, and renderer checks to twelve pairs.
- Document installation diagnosis and distinguish palette support from host layout/icon limitations.


## 1.2.0

- Add a pinned Orca marketplace index and GoLand Setup panel with six interactive palette previews.
- Fix rejected color pairs that caused Dark/Light palettes to fall back to built-in colors.
- Adapt JetBrains Dark toward Darcula charcoal and blue accents; brighten Graphite and Slate editor surfaces.
- Add all 15 renderer text-contrast checks, focus-ring checks, mode/surface consistency, and installed-host validation.
- Add a reusable laptop settings reference and three portable navigation shortcuts.
- Document 100% opacity, Default sidebar appearance, light/dark terminal pairing, and clearing old overrides.
- Keep the existing plugin and theme IDs stable.

## 1.1.0

- Add four independent app and terminal palette pairs: Matte, Graphite, Paper, and Slate.
- Preserve the original JetBrains Dark and JetBrains Light palette files.
- Rename the display name to Orca Theme Collection while keeping the plugin identity and existing theme IDs stable.
- Add a comparison preview sheet and Git installation instructions.
- Check ten foreground/background text pairs in each new app palette against a 4.5:1 minimum contrast target.

## 1.0.0

- Add JetBrains Dark and JetBrains Light app and terminal palettes.
- Document GoLand font setup with Inter and JetBrains Mono.
