# Third-party IDE palette acknowledgements

The im collection adapts workbench and terminal colors from `@shikijs/themes@4.5.0`, redistributed under the included MIT license. Original themes remain the work of their authors. These adaptations are independent and are not endorsed by the original projects. Source backgrounds are preserved; structural shades, selections and text are adapted for Orca. No original application branding, proprietary theme, or syntax-highlighting engine is included.

The package MIT license is in `licenses/Shiki-Themes-MIT.txt`. Additional original project notices are retained under `licenses/popular-themes/`, including the Apache-2.0 Material Theme license. Source module hashes and REA Evidence identity are recorded in `docs/popular-theme-sources.json` (in the installable modern package: `provenance/themes.json`). The recorded raw upstream license URLs establish attribution; the exact color data is pinned by the npm tarball integrity and module SHA-256 values.

| Family | Source project | Retained notice |
|---|---|---|
| Dracula | https://github.com/dracula/visual-studio-code | licenses/popular-themes/dracula--visual-studio-code.txt |
| One Dark Pro | https://github.com/Binaryify/OneDark-Pro | licenses/popular-themes/Binaryify--OneDark-Pro.txt |
| One Light | https://github.com/akamud/vscode-theme-onelight | licenses/popular-themes/akamud--vscode-theme-onelight.txt |
| Catppuccin | https://github.com/catppuccin/vscode | licenses/popular-themes/catppuccin--vscode.txt |
| Tokyo Night | https://github.com/enkia/tokyo-night-vscode-theme | licenses/popular-themes/enkia--tokyo-night-vscode-theme.txt |
| Nord | https://github.com/nordtheme/visual-studio-code | licenses/popular-themes/nordtheme--visual-studio-code.txt |
| GitHub | https://github.com/primer/github-vscode-theme | licenses/popular-themes/primer--github-vscode-theme.txt |
| Gruvbox | https://github.com/jdinhify/vscode-theme-gruvbox | licenses/popular-themes/jdinhify--vscode-theme-gruvbox.txt |
| Solarized | https://github.com/microsoft/vscode | licenses/popular-themes/microsoft--vscode.txt |
| Rosé Pine | https://github.com/rose-pine/vscode | licenses/popular-themes/rose-pine--vscode.txt |
| Night Owl | https://github.com/sdras/night-owl-vscode-theme | licenses/popular-themes/sdras--night-owl-vscode-theme.txt |
| Ayu | https://github.com/ayu-theme/vscode-ayu | licenses/popular-themes/ayu-theme--vscode-ayu.txt |
| Monokai | https://github.com/microsoft/vscode | licenses/popular-themes/microsoft--vscode.txt |
| Kanagawa | https://github.com/metapho-re/kanagawa-vscode-theme | licenses/popular-themes/metapho-re--kanagawa-vscode-theme.txt |
| Material Palenight | https://github.com/antfu/vsc-material-theme | licenses/popular-themes/antfu--vsc-material-theme.txt |
| SynthWave 84 | https://github.com/robb0wen/synthwave-vscode | licenses/popular-themes/robb0wen--synthwave-vscode.txt |
| Dark Plus | https://github.com/microsoft/vscode | licenses/popular-themes/microsoft--vscode.txt |
| Light Plus | https://github.com/microsoft/vscode | licenses/popular-themes/microsoft--vscode.txt |

## Bundled fonts

The modern package bundles **JetBrains Mono** (variable, from `JetBrains/JetBrainsMono` commit `02bb50b`) and **Inter** (variable, from `rsms/inter` v4.1) as WOFF2. Both are under the SIL Open Font License 1.1; see `licenses/JetBrainsMono-OFL.txt` and `licenses/Inter-OFL.txt`. File hashes are in `provenance/fonts.json`.

## Code colors

The 13 original palettes take their code colors from JetBrains' Apache-2.0 editor schemes in `JetBrains/intellij-community` (Islands Dark, Dark, Light, Darcula, Default and High contrast). The 26 popular palettes take theirs from each theme's own `tokenColors` in `@shikijs/themes` 4.5.0. Colors below 3:1 on the editor are lightened or darkened until Orca keeps them. The pinned values are in `presets/syntax-sources.json`.
