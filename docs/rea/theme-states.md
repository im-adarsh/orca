# Orca 1.4.312 theme states

**Use a visible active fill for every variant.** Two findings from the review of [islands-variants.json](islands-variants.json) matter here. Orca accepts `--tab-active-indicator` for compatibility and ignores it. Explorer file rows use `--accent`, even when a theme supplies `--sidebar-accent`.

## Shipped behavior vs [applyStates](../../scripts/theme-color.mjs#L50)

Static observations below use the modern color-mix rules. Percentages and paired colors are **dark / light**. Generator ratios are minimum targets against the named base before host blending.

| Surface | Renderer behavior | Generator implications |
| --- | --- | --- |
| Tab | `drop-indicator-Bf7UzcR2.js` uses rounded-md pills, transparent borders, `--tab-active` or `--tab-inactive` and corresponding label colors. Inactive hover mixes 6% / 5% foreground into inactive and switches to active text. Keyboard focus adds a 1px `--ring`. Forced colors use Highlight outlines. | Strip and inactive match the frame except tinted raises strip contrast to 1.12. Filled targets 1.68 against strip, underline and tinted 1.30. The 3:1 indicator calculation paints nothing. A theme cannot add a top line or selected stroke. |
| Unfocused split | Active fill contributes 30% / 35% over the unfocused strip. Active text defaults to 82% opacity. Strip separators use `#FFFFFF29` / `--worktree-sidebar-border`. | The verifier tests both the faded label and the unfocused fill together. No independent plugin hover or unfocused tab token. |
| Explorer | `FileExplorer-0dP-_wrd.js` sets `data-file-explorer-row` and `data-selected`. Plain hover uses accent and foreground. Selected uses accent-foreground and a 1px inset border in `--border`. Dark selection uses 70% accent over the backing surface, 80% on hover. Light mixes 8% foreground into accent, 10% on hover. | Generic accent targets at least 1.45 against the frame and increases where dark Explorer blending requires it. The separate sidebar accent target cannot guarantee Explorer selection contrast. In dark mode plain hover can be stronger than selection. |
| Worktrees | `App-BM7J26Zq.js` marks primary and secondary cards. Primary uses worktree active fill and border. Secondary uses local sidebar accent at 34% / 45% and sidebar ring border at 28% / 25%. Card hover uses 40% sidebar accent / 4% sidebar foreground. Some controls use a 1px worktree ring. The sidebar appearance override can reset both active tokens to initial. | Rail accent targets 1.45, current 1.65 and active border 3 against rail and current. Check scoped sidebar variables, secondary cards and tinted appearance separately. |
| Edges and focus | Panel drag handle hover mixes divider-hover into card at 100% / 85% with a 14% / 6% band. Other components use partial rings, e.g. Explorer input at 40%. | Border and menu separator target 1.55, split 1.75, input 1.85, floating 2, rings and split hover 3. These are token checks. Blended strokes can fall below them. |

**Geometry stays with Orca.** In `client-qyx73D4P.css`, radius defaults to .625rem. Small Explorer rows, medium tabs and large controls use 0.6, 0.8 and 1 times that value respectively (6, 8 and 10px at a 16px root). The plugin allowlist exposes no radius, padding, border width or hover mix controls. `--tab-bar` also feeds canvas and header fallbacks, so tinted variants can affect more than tabs.

## Reference colors

[GoLand’s Islands overview](https://www.jetbrains.com/go/whatsnew/2025-3/) describes the reference design.

| Role | GoLand Islands Dark / Light | VS Code Dark / Light Modern |
| --- | --- | --- |
| Strip or inactive → selected | #191A1C → #233558 (1.43:1) / #FFFFFF → #E3EBFE (1.19:1) | #181818 → #1F1F1F (1.08:1) / #F8F8F8 → #FFFFFF (1.06:1) |
| Selected edge | #2E4D89 / #A7C5FF around the fill | #0078D4 / #005FB8 on top |
| Tab hover | #FFFFFF17 / #00000012 overlays | #1F1F1F / #FFFFFF |
| Row selection and hover | Wildcard selection #2A4371 / #D0DFFE, tree hover #FFFFFF10 / #00000008 | Dark values unspecified in the supplied theme chain. Light selection #E8E8E8 and hover #F2F2F2 |
| Focus and separator | Component focus #3D6185 / #97C3F3, under-tabs #26282C / #E9EAEE | Focus #0078D4 / #005FB8, tab and sidebar border #2B2B2B / #E5E5E5 |

Islands paints a rounded fill and outline using MainToolbar.Button.arc (fallback 12 scaled units), with separate unfocused fill #26282C / #E9EAEE. The Island.arc value of 20 belongs to containers. VS Code relies on its top edge to distinguish selection from hover. Copying its low fill contrast alone would lose that cue in Orca.

**Recommendations.** Describe underline as a subtle fill in previews and retain its identifier for compatibility. Keep the stronger filled option. Test actual hover, selected, unfocused and focus composites on each backing surface for 4.5:1 text and 3:1 focus contrast. Check dark Explorer selection against hover and preserve its inset edge. Exact Islands outlines, VS Code top edges and geometry changes require host support.

## Evidence and limits

- Installed Info.plist and `/Applications/Orca.app/Contents/Resources/app.asar.unpacked/out` match the prior 1.4.312 tree SHA-256 `9901c86984a5ce084313c9a11d4f5509d966099541365416a0285c36fd9e1a66`. Prior REA `ev_83a5fe1cb7a472beca3d3486c9dfc55035bf074455b6bb6f12185b6163959c74` covers validation and token registration. The renderer and parser analysis `ev_18fa71789d8e1de2ee11dae3f852b1f79921d95c725eae21eeed9fe8e2078453` confirmed the same artifact identity.
- Focused REA `ev_699ce996f2d3aaf97d6af049d9b35fda584a3e032332825d3d362740a7a5efb1` covers drop-indicator, RightSidebar-BrqaBpwj.js and plugin-theme-artifact.js. Direct reads supplement it with the named renderer/assets files and `shared/plugins/artifacts/plugin-theme-artifact-tokens.js` lines 52–58 (explicit deprecation). No indicator consumer found in renderer JS or CSS.
- Reference colors come from [JetBrains Islands](../palette-sources.json), using src/islands/ManyIslands{Dark,Light}.theme.json and expUI/base parents, src/code/IslandsTabPainter.kt and JBUI.java. Used REA record `ev_92868f20341f5a172a7e81197df557d1d708d7cf3bf57db2ced6866a71689555` to locate installed extensions/theme-defaults/themes/{dark,light}_modern.json and their plus/vs includes. Read colors directly because the record flags integrity contradictions. Ratios use theme-color.mjs contrast.
- REA renderer `ev_a2cdafb14092cd1de0caef9c5c1b73e010d997399b607a8c03e4e097389b47e2` and ASAR `ev_23ffbedc0ffe0aa8a91a738ba6e4b5d2d2e1f21e05b376fa0225b4e2e0c16d2c` informed the offline filter and sandbox checks. Browser coverage includes the 39 setup previews without the privileged bridge. Native UI analysis is static. Runtime cascade, user overrides, backing surfaces, OS defaults and final pixel contrast remain unverified.
