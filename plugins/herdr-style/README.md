# im Herdr-style Themes

Seventeen flat themes in the style of [herdr](https://github.com/ogulcancelik/herdr): the sidebar, inactive tabs, panes and editor share one surface, thin dividers separate them, and the accent marks the active tab, focus rings and links. Not affiliated with herdr.

Choose the same **im-herdr-…** name for the app theme and the terminal theme. Requires Orca 1.4.253+.

## Finish the herdr look

Orca keeps these as your settings, so set them once:

- **App theme and terminal theme:** the same im-herdr-… name (for example im-herdr-catppuccin)
- **IDE font:** JetBrains Mono (im-adarsh.herdr-style) (herdr is all monospace)
- **Editor and terminal font:** JetBrains Mono (im-adarsh.herdr-style), 13 px, line height 1.2
- **Inactive Pane Opacity:** 80% (Orca has no focused-pane outline; dimming the others marks the focused pane)
- **Active Pane Opacity and Background Opacity:** 100%
- **Window Blur:** Off
- **Left Sidebar Appearance:** Default (Match terminal and Tinted ignore the theme's current-row color)
- **Terminal Color Overrides:** Cleared in both light and dark modes
- **Cursor:** Block, blink on
- **Editor minimap:** Off

Orca's corner radius and pane borders are fixed by Orca and cannot be changed by a theme.

## Sources

Palettes: herdr `src/app/state.rs` at commit `e8d7d9705a7a2c89cef4dd42079379f05685af87` (Apache-2.0, `licenses/herdr-Apache-2.0.txt`). herdr defines no code colors; the code colors map its named hues (mauve keywords, green strings, peach numbers, blue functions). Colors under Orca's contrast floors are lightened or darkened until Orca keeps them. JetBrains Mono: SIL OFL 1.1. Theme mapping: MIT.
