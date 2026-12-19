# IM Orca Marketplace

Choose from 56 theme families in Dark, Light and Paper, each with three tab styles and a matching terminal palette. The marketplace also includes JetBrains-style, Material and monochrome file icons.

![Islands Dark setup preview](previews/islands-dark.png)

[Islands Light preview](previews/islands-light.png) · [Compare the 39 core palettes](previews/themes.png)

## Install on any laptop

Requires **Orca 1.4.244 or newer**; the JetBrains chrome, code colors and bundled fonts in collection **2.5.0** need **Orca 1.4.253 or newer** (older hosts keep 2.4.1). In **Settings → Plugins → Marketplace sources**, enter:

- **Git URL:** `https://github.com/im-adarsh/orca.git`
- **Git ref:** `main`

Add the source, install **im Theme Collection**, review it, and enable it. The catalog pins the plugin to immutable release `v1.13.0`. The same packages are also listed in Orca's **community** catalog (labelled *Community · unreviewed*): search for them in Orca's plugin browser, or see [orca.dev/plugins/im-adarsh/orca](https://orca.dev/plugins/im-adarsh/orca). Public downloads use HTTPS, so a GitHub SSH key is unnecessary. This is a personal marketplace published by `im-adarsh`.

Already added the source? Refresh it before updating. The development Git remote remains SSH. Direct installation also works with **Install plugin → Git URL**: `https://github.com/im-adarsh/orca.git#v1.8.1`. For **Local folder**, supply an absolute filesystem path to this checkout, not a Git URL.

If Install says “Could not prepare this plugin for review,” follow [the installation troubleshooting guide](docs/install-troubleshooting.md).

## Marketplace packages

The current source removes **Developer Commands** and **Agent Profiles**, including their launcher, presets, panel sources, and dedicated tooling. The theme collection now contributes only **im Theme Setup** and requests no workspace or terminal permissions. Refresh your marketplace source and update the theme package to remove them from an older installation.

The newer catalog includes **im Studio File Icons** (JetBrains-style, four variants), gated to **Orca 1.4.245+**. Install **Excalidraw** from Orca’s official catalog; personal catalogs cannot list official plugin identities. The current validation uses installed Orca 1.4.245, which supports file-icon themes; previous release evidence used 1.4.244. See [developer setup, compatibility, and verification](docs/developer-kit.md).

## herdr-style themes

**im Herdr-style Themes** (Orca 1.4.253+) brings [herdr](https://github.com/ogulcancelik/herdr)'s look to Orca. It has 17 themes from herdr's built-in palettes: Catppuccin Mocha/Latte, Tokyo Night/Day, Dracula, Nord, Gruvbox dark/light, One Dark/Light, Solarized dark/light, Kanagawa/Lotus, Rosé Pine/Dawn and Vesper. The sidebar, inactive tabs, panes and editor share one surface, with thin dividers and the accent on the active tab and focus rings. It bundles JetBrains Mono, is content-only (no approval prompt), and is not affiliated with herdr.

Pick the same `im-herdr-…` name for app and terminal, then apply [the herdr setup checklist](presets/herdr-setup.json): JetBrains Mono for the IDE font too, Inactive Pane Opacity 80% (Orca has no focused-pane outline), Window Blur off, Default sidebar. Themes can color dividers. Orca controls the pane shape and corner radius. Details: [plugins/herdr-style](plugins/herdr-style/README.md).

## What every theme guarantees

All 504 themes ship **the same feature set in their own colours**. If one theme gives the selected
tab a colour, all of them do. One shared role engine (`scripts/theme-color.mjs`) derives every state
from each family's own palette, and `npm test` fails if any of 95 roles is not prominent in any
theme, in any family, mode, tab style or package.

| | what you get, in the theme's own hues |
|---|---|
| **Layers** | seven planes — editor well, window frame, tab strip, file explorer, workspace rail, shell card, overlay — each a 1.22:1 step from the next, and none more than 2.05:1 off the editor. Dark mode puts the chrome *above* the content well, light and paper put grey chrome around a white one, the way GoLand's Islands does. |
| **Active tab** | an accent-filled pill, 1.45:1 against the strip (1.92:1 in Filled), in every mode. Orca 1.4.313 hardcodes the pill's border to transparent and ignores `--tab-active-indicator`, so the fill carries the whole signal. |
| **Inactive tab** | a recessed chip, 1.24:1 from the strip, so the resting pill and its 5% hover wash are both visible. Previously the resting pill was invisible in all 504 themes. |
| **Selected rows** | accent-hued in every sidebar and list, and each region tints its own surface, so the menu selection and the file-explorer row are never the same colour. The row Orca actually paints — composited at 70–80% — still clears 1.2:1. |
| **Current workspace** | its own fill, 1.9:1 off the rail and 1.24:1 away from hover, with a border that is visible **against that fill** rather than painted at the same value. |
| **Focus rings** | all three rings at 3:1 on every surface they can land on, including the tab pill — a full point above Orca's own 2:1 floor. |
| **Borders** | every divider set explicitly, 1.55:1 structural, 1.85:1 on inputs, 2:1 on floating edges. No theme inherits Orca's default edge any more. |
| **Text** | foreground and muted at 4.5:1 on all seven planes, with headroom for the selection fills to come, plus readable labels on hovered and unfocused tabs. |
| **Status hues** | all 21 git pairs at least ΔE 13 apart — `added` and `copied` were identical in all 504 themes before — and added-versus-removed diff rows distinguishable by **hue**, judged on CIE ΔE rather than on contrast alone. |

The flat **herdr** families keep their single surface by design: only their nine layer roles are
exempt, and their selection, borders, focus, text and status all meet the contract. Hover and
selected cannot be separated in the sidebars — Orca reads one token for both states at an alpha the
component picks — and rounded corners are fixed by Orca; both are listed with their evidence in
[docs/design/state-contract.md](docs/design/state-contract.md) and
[docs/design/evidence-index.md](docs/design/evidence-index.md). Rounded corners depend on upstream
[stablyai/orca#71361](https://github.com/stablyai/orca/issues/71361).

## Tab style and mode

Every family in **im Theme Collection** and **im Herdr-style Themes** is also available with a
different tab treatment and in a different mode, referenced from GoLand's latest Islands UI. Those
variants ship as extra plugins because Orca allows at most 64 themes per plugin — the two original
packages, their plugin ids and all their theme ids are untouched, so an existing selection keeps
working.

Orca 1.4.313 ignores `--tab-active-indicator` and hardcodes the tab pill's border to transparent,
so there is no underline left to draw. The style **id** is still `underline`, so nobody loses the
theme they picked, but the display name is now **Pill** and that cell is the Islands pill. See
[docs/design/evidence-index.md](docs/design/evidence-index.md) for where that was read in the
shipped build.

| Style (id) | Active tab | Tab strip |
|---|---|---|
| **Pill** (`underline`) | accent fill at 1.45:1, the Islands pill | the plain plane |
| **Filled** (`filled`) | the loudest accent fill, 1.92:1 | the plain plane |
| **Tinted Bar** (`tinted`) | accent fill at 1.45:1 | 30% accent, at the plane's own luminance so the strip keeps its layer |

**Modes:** `dark`, `light` and `paper` — a warm, low-glare light reading surface in the spirit of `im-paper`.

**How to pick one.** Install the plugin for the combination you want, then choose the theme named `<family>-<style>-<mode>`:

| | Dark | Light | Paper |
|---|---|---|---|
| **Pill** | im Themes · Pill Dark | im Themes · Pill Light | im Themes · Pill Paper |
| **Filled** | im Themes · Filled Dark | im Themes · Filled Light | im Themes · Filled Paper |
| **Tinted Bar** | im Themes · Tinted Bar Dark | im Themes · Tinted Bar Light | im Themes · Tinted Bar Paper |

For example `im-tokyo-night-filled-paper` is Tokyo Night's palette on a warm paper surface with the
loudest accent fill on the active tab, and lives in **im Themes · Filled Paper**. Pick the same name
for the app theme and the terminal theme. The `underline` style in the family's own mode is what the
two original packages already ship, so those cells are absent from the variant plugins (Pill Dark
holds the 23 families that ship light, Pill Light the 33 that ship dark).

Where a family has no theme in the mode you picked, the variant is **derived**: the surfaces are rebuilt from that family's own accent and surface tint, and its hues, code colors and ANSI colors are re-lifted to Orca's contrast floors for the new editor surface. The name still carries the mode; `docs/tab-variant-adaptations.json` records which themes are derived and how the Islands keys map onto Orca tokens.

## Pick a family

| Family | Dark | Light | Character |
|---|---|---|---|
| Islands | im-islands-dark | im-islands-light | Deep neutral shades with blue selections |
| New UI | im-studio-dark | im-studio-light | GoLand's modern charcoal editor and cool light counterpart |
| Classic | im-classic-dark | im-classic-light | Traditional Darcula charcoal or white surfaces with classic blue accents |
| Accessibility | im-high-contrast | — | Deliberate black surfaces, white text, cyan focus |
| Matte alternatives | im-graphite; im-slate | im-matte; im-paper | Amber charcoal, blue-gray, stone/sage, and ivory |
| Warm / neutral | im-ember | im-daylight | Copper on warm charcoal; blue on cool light shades |

Each palette uses related sidebar, editor and raised-panel shades, with one clear accent for selection and focus. Editor and terminal backgrounds match exactly. The redundant Islands Darcula choice is consolidated into `im-classic-dark`; all other existing contribution IDs remain stable. `im-ember` adds warm charcoal with copper selections, and `im-daylight` adds neutral light shades with blue selections.

[Historical 1.3.1 im-islands-dark Settings screenshot](previews/islands-dark-settings.png) · [Historical 1.3.1 im-islands-light Settings screenshot](previews/islands-light-settings.png)

Each pair defines all **37 public app tokens** and **22 terminal colors**. Editor and terminal backgrounds match exactly. Normal dark families remain dark throughout; light families remain light throughout.

## Finish the setup

Open the plugin's **im Theme Setup** panel for previews and the portable checklist.

1. Select an app theme in Appearance and the **same name** for its terminal theme. Enable separate light/dark terminal themes and use the slot matching the theme's mode.
2. Set Background Opacity, Active Pane Opacity, and Inactive Pane Opacity to **100%**. Set Window Blur to **Off** and Left Sidebar Appearance to **Default**.
3. Clear terminal Color Overrides in both modes. Blank fields inherit the palette; an empty picker can display black without overriding the theme.
4. The collection bundles **Inter** and **JetBrains Mono**; nothing to install. Select **Inter (im-adarsh.jetbrains-themes)** for the IDE and **JetBrains Mono (im-adarsh.jetbrains-themes)** for editor and terminal.
5. Optionally enable Chat → Match terminal interface.

After updating, reselect the app and terminal themes to refresh saved colors. Start a fresh terminal if old TUI scrollback retains explicit background colors. See [the setup guide](docs/goland-setup.md) and [settings reference](presets/goland-style.json). The reference is a checklist; Orca cannot import it as global settings.

## What matches JetBrains

The palettes adapt official JetBrains editor/console colors from [Islands](https://github.com/JetBrains/intellij-community/tree/master/platform/platform-resources/src/themes/islands), [New UI](https://github.com/JetBrains/intellij-community/tree/master/platform/platform-resources/src/themes/expUI), [Darcula](https://github.com/JetBrains/intellij-community/blob/master/platform/platform-resources/src/themes/darcula.theme.json), and [im-classic-light](https://github.com/JetBrains/intellij-community/blob/master/platform/platform-resources/src/themes/intellijlaf.theme.json). [Source identities and hashes](docs/palette-sources.json) record the inspected definitions. App surfaces use related shades for depth, adapted to the Orca theme contract. Some text and accent colors are adapted to Orca's enforced contrast thresholds. Code colors come from the matching JetBrains editor scheme (Islands Dark, New UI Dark/Light, Darcula, IntelliJ Light, High contrast); ANSI colors are terminal adaptations.

**What 2.5.0 adds (Orca 1.4.253+):** active tabs have their own fill, the current workspace row uses the IDE selection fill, editor selection, links, diff tints and file-status colors follow JetBrains, and code uses JetBrains syntax colors. With **Match terminal** or **Tinted** left sidebar, Orca ignores the theme's current-row color.

**These are still palette adaptations.** Orca's public theme API cannot install Islands rounded pane geometry, Classic toolbars, global toolbar icon replacement, or GoLand `.icls` editor schemes, and only colors code through Monaco's tokenizer. Its security dialogs deliberately use built-in colors. Bundled fonts and host preferences must be selected once in Settings. The [UI compatibility notes](docs/ui-compatibility.md) explain the scope of each family.

## Fonts

The collection bundles Inter and JetBrains Mono, so Orca's font pickers list them as **Inter (im-adarsh.jetbrains-themes)** and **JetBrains Mono (im-adarsh.jetbrains-themes)** with nothing to install. **Selecting them is manual.** Orca keeps fonts as user settings and exposes no plugin API that writes them — `contributes.fonts` only offers a family to the pickers, and it applies once picked. Set these once, in Settings:

| Orca setting | Value |
|---|---|
| Appearance → IDE Font | Inter (im-adarsh.jetbrains-themes) |
| Editor → Font Family | JetBrains Mono (im-adarsh.jetbrains-themes) |
| Editor → Font Size / Weight / Line Height | 13 / 400 / 1.2 |
| Editor → Font Ligatures | Off |
| Terminal → Font | JetBrains Mono (im-adarsh.jetbrains-themes) |
| Terminal → Font Size / Weight / Bold / Line Height | 13 / 400 / 700 / 1.2 |
| Terminal → Font Ligatures | Off |

The **im Theme Setup** panel lists the same rows with copy buttons and, on Orca 1.4.257 or newer, shows the editor font Orca is actually using beside each one so a mismatch is visible. Orca reports no interface or terminal typography to plugins, so those rows are checked by eye. Values live in [`presets/goland-style.json`](presets/goland-style.json); see [the setup guide](docs/goland-setup.md).

## Navigation

| Shortcut | Action |
|---|---|
| `Mod+Alt+1` | Toggle Project / Explorer |
| `Mod+Alt+9` | Toggle Version Control |
| `Mod+Alt+Shift+F` | Toggle Find in Project |

`Mod` is Command on macOS and Control on Windows/Linux. These helpers are not a full GoLand keymap; remap in Settings → Shortcuts. The theme plugin has no worker process and requests no host capabilities. im Theme Setup runs in Orca's sandboxed frame.

## Verify

With Node.js 22 or newer:

```sh
npm test
npm run verify:orca -- /Applications/Orca.app
npm ci
npm run test:browser
npm run verify:icons
```

The dependency-free validator checks contrast, complete pairs, modes, family base anchors and layered surfaces with readable text, and portable release URLs. Host verification executes the installed Orca color filter and validates its schemas. Browser tests check every palette, the actual host CSP wrapper, responsive widths, and initial theme matching. See [verification details and limits](docs/verification.md).

The repository contains the installable manifests, `themes/`, `setup/`, the `presets/` checklist, source/verification notes in `docs/`, validators in `scripts/`, and palette previews in `previews/`.

## im appearance update (local 1.6.0)

All current app, terminal and file-icon choices use `im-` names. The [duplicate audit](docs/im-duplicate-audit.json) records the consolidated Darcula choice and ten byte-identical icon files removed with all mappings retained. Generated modern bundles remain necessary for the separate host contract.

[im Material File Icons](plugins/im-material-icons/README.md) supplies shared, pinned MIT artwork with distinct dark/light mappings. It requires Orca 1.4.245+. The installed 1.4.245 host supports file-icon contributions. Global toolbar icons are outside that API. These packages are published in release `v1.8.1`.

[im Mono File Icons](plugins/im-mono-icons/README.md) is an original single-colour, terminal-style set: every glyph is stroked with `currentColor` alone, so Orca masks it with the file tree's own text colour instead of pasting a fixed-colour image. It ships `im-mono-dark` and `im-mono-light`, which differ only in stroke weight.

For local installation, choose **Settings → Plugins → Install plugin → Local folder**, then supply the absolute path to `plugins/goland-style`, `plugins/im-material-icons`, `plugins/im-mono-icons`, or `plugins/jetbrains-icons`. Install each desired package once. Review and enable it in Orca, then select matching app/terminal names and the appropriate file-icon variant. If an old saved selection was Islands Darcula, select `im-classic-dark`. The current local theme identity matches the existing collection, so it updates that package. Do not install both the root legacy collection and its generated modern bundle as separate collections.

## Global IDE palettes (1.7.0)

The collection now contains **39 matched app/terminal pairs**. The 26 additions cover Dracula, One, Catppuccin, Tokyo Night, Nord, GitHub, Gruvbox, Solarized, Rosé Pine, Night Owl, Ayu, Monokai, Kanagawa, Material Palenight, SynthWave ’84 and Default Plus. All names retain the `im-` prefix. See the [complete family list, installation notes and evidence](docs/popular-themes.md).

REA inspected the pinned shipped theme modules; Superdesign proposed the palette directions. All palettes now have stronger structural shades and hue-tinted selection fills that do not rely on a preview-only stripe. The preview supports grouped search. Source editor backgrounds and mode identities remain intact; text and information-bearing terminal colors are adapted for readability. Since 2.5.0 they also carry each source theme's own code colors; native pane geometry is not installed.

Use `npm run generate:themes` to rebuild offline. The generated modern collection is version **2.7.0**; the legacy manifest is **1.13.0**, and the legacy `orca-marketplace.json` listing stays on `v1.8.1` for Orca 1.4.244. Package and original-author notices are included in [THIRD_PARTY_THEMES.md](THIRD_PARTY_THEMES.md) and `licenses/`. The catalog pins release `v1.13.0`. The collection's source manifest is `legacy-orca-plugin.json`, not a root `orca-plugin.json`, so Orca's community directory lists the packages from `orca-catalog.json`. Code is MIT ([LICENSE](LICENSE)); third-party palettes, icons and fonts keep their own licences.

The 1.8.1 / modern 2.4.1 correction restores subdued surfaces and stronger theme-colored selection fills. [Selected-item previews](previews/selected-items.png) show the paired native host patch: active tabs, tools and worktrees follow each theme’s accent. Those native styles and the zero-tint sidebar fix require an updated Orca host; a theme ZIP cannot install them. See [the review and exact REA capture](docs/popular-themes.md#selected-items-correction-181--241).

The 1.9.0 / modern 2.5.0 update adopts Orca's newer theme tokens and font contributions: JetBrains tab underline and editor-joined active tab, workspace current-row fill, translucent editor selection, links, VCS file-status and diff colors, `tokenColors` from the pinned JetBrains schemes (popular themes keep their own source colors), and bundled Inter and JetBrains Mono. Sources and hashes: [syntax sources](presets/syntax-sources.json), [font sources](docs/font-sources.json).
