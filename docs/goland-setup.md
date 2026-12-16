# GoLand-style setup on each laptop

## Install the collection

Add marketplace source `https://github.com/im-adarsh/orca.git` with Git ref `main`, then install **GoLand Style for Orca**. The published release is pinned to tag `v1.7.0`, with the im names below. Existing installations keep the same plugin identity; refresh the marketplace and update the plugin.

## Use matching app and terminal modes

Orca selects app and terminal themes independently. Changing the app theme alone does not switch the saved terminal palette.

- Dark slot: im-islands-dark, im-studio-dark, im-classic-dark, im-high-contrast, im-graphite, im-slate, or im-ember.
- Light slot: im-islands-light, im-studio-light, im-classic-light, im-matte, im-paper, or im-daylight.

Enable separate light/dark terminal themes. Select the same theme name for the app and for the active terminal slot. After an update, reselect the terminal theme to refresh its saved colors.

## Keep related surface shades

Every theme matches editor and terminal surfaces, adds related sidebar and raised-panel shades, and uses a main accent for selection and focus. Host sidebar tint or pane opacity can still alter the rendered result.

## Remove blending and old overrides

Set these in Orca's Appearance and Terminal settings:

| Setting | Value |
|---|---|
| Left Sidebar Appearance | Default |
| Background Opacity | 100% |
| Active Pane Opacity | 100% |
| Inactive Pane Opacity | 100% |
| Window Blur | Off |
| Color Overrides | Clear values in both light and dark modes |

A blank override field inherits the selected theme. Native color input swatches can appear black when the field is empty; do not fill every field with black.

## Fonts and spacing

JetBrains documents Inter as its interface font and JetBrains Mono as its editor font: [official typography guide](https://plugins.jetbrains.com/docs/intellij/typography.html).

Collection 2.5.0 (Orca 1.4.253+) bundles [Inter](https://github.com/rsms/inter) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) as variable WOFF2 fonts, so there is nothing to install. Orca lists them with the plugin id, for example **JetBrains Mono (im-adarsh.jetbrains-themes)**. On older Orca, install both through their official packages instead.

These are JetBrains' own defaults, mapped onto Orca's settings. **No plugin API can write them.** A plugin may ship font files and name values; only you can select them, in Settings. The setup panel lists the same rows with copy buttons, and reports the editor font Orca is actually using.

| Orca setting | Value |
|---|---|
| Appearance → IDE Font | Inter (im-adarsh.jetbrains-themes) |
| Editor → Font Family | JetBrains Mono (im-adarsh.jetbrains-themes) |
| Editor → Font Size | 13 |
| Editor → Font Weight | 400 |
| Editor → Line Height | 1.2 |
| Editor → Font Ligatures | Off |
| Terminal → Font | JetBrains Mono (im-adarsh.jetbrains-themes) |
| Terminal → Font Size | 13 |
| Terminal → Font Weight / Bold | 400 / 700 |
| Terminal → Line Height | 1.2 |
| Terminal → Font Ligatures | Off |
| Cursor / Cursor Blink | Bar / On |
| Cursor Opacity | 100% |
| Editor Minimap / Word Wrap | Off / On |

CSS pixel sizes do not guarantee identical physical sizing to GoLand's desktop settings; raise the size if 13 reads small on your display. `presets/goland-style.json` holds the same values, and the setup panel and this table are checked against it by `npm test`.

Removing the plugin resets any font setting that named its families back to Orca's defaults (`appFontFamily` to Orca's default, `terminalFontFamily` to the platform default, `editorFontFamily` to empty, which follows the terminal font). Nothing else is left behind.

## Chat and navigation

For structured Chat UI, enable Match terminal interface, use Wide width and 100% contrast. Terminal-based agent chat already uses its terminal surface, although the agent can choose its own text colors.

The plugin supplies Mod+Alt+1 for Project, Mod+Alt+9 for Version Control, and Mod+Alt+Shift+F for Find in Project. Mod means Command on macOS and Control on Windows/Linux. Review conflicts and remap under Settings → Shortcuts.

## What travels with the marketplace

The theme files, navigation commands/shortcuts, and setup panel install together. Inter and JetBrains Mono travel with the plugin on Orca 1.4.253+. Host preferences remain separate. `presets/goland-style.json` is a reusable reference checklist; it is not accepted by Orca as a global-settings import.

Orca's built-in security styling remains on plugin installation and consent dialogs. Code colors follow JetBrains schemes through `tokenColors`; the theme API does not expose global padding, global toolbar icons, or GoLand `.icls` imports. Separate file-icon packages use its supported 1.4.245 API; see [developer setup](developer-kit.md).

## Expanded collection (1.7.0)

The collection now includes 39 matched pairs. Use the setup panel’s grouped search to find a family or mode, then select matching names in Orca. See [the complete popular-theme list](popular-themes.md). App and terminal colors are adapted; native pane geometry and editor syntax schemes remain outside this contribution.
