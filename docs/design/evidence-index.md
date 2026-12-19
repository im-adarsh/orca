# Evidence index

Every claim [state-contract.md](state-contract.md) makes about Orca, with where it was read.

**Target.** Orca **1.4.313**, installed at `/Applications/Orca.app`. Analysis root
`Contents/Resources/app.asar.unpacked/out`, SHA-256
`309886073f377d734c3106b44e7b2426ea643911c9d9b3bb6b5a887c6bc6b6b9`.
Renderer assets this build: `use-reduce-visual-effects-DTL6rb58.js` (92,482 bytes),
`client-BWtDy9hb.css`, `App-NTif5knz.js`, `drop-indicator-Bf7UzcR2.js`,
`RightSidebar-DvarUxor.js`.

Asset filenames are hashed per build. `scripts/state-contract.mjs` finds them by pattern and then
checks the *contract* it extracted — the exact ten border tokens and three ring pairs — so a
renamed bundle keeps working and a real change to Orca's rules fails the build. The byte offsets
below are for this build only.

## REA

`reverse-engineer-anything`, `rea` 7.x over MCP.

| Evidence ID | what |
|---|---|
| `ev_e0aa04751027df5aa4c6a997bf1af21b1f9bda4f4e4b0032b2a4c2da8ae2af76` | `analyze_javascript_application` over `renderer/assets/use-reduce-visual-effects-DTL6rb58.js`, `shared/plugins/artifacts/plugin-theme-artifact-tokens.js` and `shared/plugins/artifacts/plugin-theme-artifact.js`; 3 sources parsed, 28,417 AST nodes, 176 findings. Authority shipped-artifact, confidence derived. |
| `ev_09a2ad4da34771991e7a1031a3afe6f8ecde83d7b9aee2447f51a0f48e81a88d` | the summary view of that analysis. |
| `ev_a8dd7329e7f500acadd62ed0166d59c771f87ac2630b99a88f8c3b88d962c84e` | mutation evidence for the unknown below. |
| `unk_5014563766239ebea0d0d7116f45ab0496f9c8b8b41837cc36bccb216eadd7d6` | open unknown: can a theme separate row hover from row selection by any token? Static CSS says no — one token per region at component-chosen alphas. Recommended probe: read the computed `background-color` of a hovered versus selected explorer row in a running renderer. |

REA parses the bundle as inert text and never executes it; its own limitations note that static
imports and relationships do not prove runtime execution. Everything below is therefore a
*shipped-artifact* observation, not an observation of Orca running.

## The 79-token contract and the filter

| claim | where |
|---|---|
| 56 contrast rules, 3 rings, 10 border tokens, and the renderer fallback table | `use-reduce-visual-effects-DTL6rb58.js` bytes **53,430–59,053**, evaluated in a vm by `scripts/state-contract.mjs` |
| the ten border tokens, in order | same file, byte **58,979** |
| the accepted-token list | same file, byte **61,495** onward; `shared/plugins/artifacts/plugin-theme-artifact-tokens.js` |
| `--sidebar-primary` / `--sidebar-primary-foreground` are contrast-checked | same file, byte **56,373** (`K('--sidebar-primary','--sidebar-primary-foreground')`) |
| …and paint nothing: declared in `:root` only | `client-BWtDy9hb.css` bytes **593,968** (light) and **599,711** (dark); zero `var(--sidebar-primary)` occurrences anywhere in `renderer/assets` |
| `--git-decoration-untracked` **is** consumed (tab status-ink map) | `use-reduce-visual-effects-DTL6rb58.js` byte **80,399** |

## `--tab-active-indicator` is ignored

Three independent checks, all on this build:

1. The token appears in exactly two files — `use-reduce-visual-effects-DTL6rb58.js` (byte
   **61,959**, inside the accepted-token list) and `plugin-theme-artifact-tokens.js`. Nowhere else
   in `out`.
2. `grep -ro 'var(--tab-active-indicator'` over `renderer/assets` returns **0** matches: no CSS
   consumer.
3. In the extracted contract, no rule mentions it and `derived('--tab-active-indicator', mode)`
   returns `undefined` for both `dark` and `light`: no contrast rule, no fallback.

## How tabs are painted

| claim | where |
|---|---|
| the pill is `rounded-md border border-transparent bg-pill-active-bg` — a 1 px border hardcoded `transparent`, recoloured only under `forced-colors` | `drop-indicator-Bf7UzcR2.js` bytes **300–1,800** (the tab class table) |
| `.bg-pill-active-bg { background-color: var(--tab-active) }` | `client-BWtDy9hb.css` byte **144,337** |
| `.bg-pill-bg { background-color: var(--tab-inactive, transparent) }` — the **resting** pill | `client-BWtDy9hb.css` byte **144,390** |
| `.bg-pill-hover-bg { background-color: color-mix(in srgb, var(--foreground) var(--pill-hover-mix), var(--tab-inactive, transparent)) }` | `client-BWtDy9hb.css` byte **144,450** |
| `--pill-hover-mix: 5%`, `--tab-contrast-mix: 14%`, `--pill-active-unfocused-mix: 35%`, `--strip-bg-unfocused-group: color-mix(black 4%, var(--tab-active-base))`, `--strip-border: color-mix(--foreground 8%, transparent)`, `--tab-strip-divider: var(--worktree-sidebar-border)` | `client-BWtDy9hb.css` bytes **595,628–596,270** |
| `--tab-inactive` falls back to `--tab-bar` in **both** bases; `--tab-bar` falls back to `--card`; tab contrast is judged `over: --tab-bar` | the extracted fallback table and the three tab rules |
| hovering an inactive tab promotes its label to `--tab-active-foreground` | `drop-indicator-Bf7UzcR2.js` tab class table (`hover:text-tab-active-foreground`); the rule `{surface:--tab-inactive, text:--tab-active-foreground, min:4.5, over:--tab-bar}` |
| the pill's focus ring is `--ring` | same class table (`focus-visible:ring-1 focus-visible:ring-ring`) |
| `--tab-active`'s own fallback is `mixForeground 6%` (dark) / `4%` (light) into `--tab-bar` | the extracted fallback table |

## Hover versus selected

| claim | where |
|---|---|
| the file explorer and right sidebar read one token for both states | `client-BWtDy9hb.css`: `.bg-sidebar-accent` byte **147,351**, `.hover\:bg-sidebar-accent:hover` byte **324,808**, `.data-\[active\=true\]\:bg-sidebar-accent` byte **367,602** — all `var(--sidebar-accent)`, differing only by an alpha the component picks (`/15 /25 /35 /45 /50 /55 /60 /70 /75`) |
| the worktree rail does the same with `--worktree-sidebar-accent` | 24 `bg-worktree-sidebar-accent` and 12 `hover:bg-worktree-sidebar-accent` class forms across `renderer/assets` |
| the **current** workspace row is separable: `border-color: var(--worktree-sidebar-active-border, …)` over `background: var(--worktree-sidebar-active, …)` | `client-BWtDy9hb.css` bytes **658,723**, **659,162**, **660,318**, **660,856** (`[data-worktree-card-active=primary]`) |
| Left Sidebar "Tinted" sets `--worktree-sidebar-active` and `--worktree-sidebar-active-border` to `initial` | `App-NTif5knz.js` byte **767,235** |

## The diff derivation

From the extracted fallback table and rules:

- `--diff-added-background` = `--diff-added` at **16%** (dark) / **13%** (light);
  `--diff-removed-background` = `--diff-removed` at **18%** / **11%**; both emphasis tints at
  **20%** / **15%**.
- `--chat-canvas` = `--foreground` mixed **5%** into `--background` (dark), `--background` (light).
- `--chat-diff-added` / `--chat-diff-removed` = `--foreground` mixed **30%** into the hue.
- Eight rules govern them. Each row tint is checked at 4.5:1 against `--foreground` over
  `--editor-surface` **and** against the chat diff text over `--chat-canvas`; because the theme does
  not set `--diff-*-background` itself, `surfaceSource` adds `--diff-added` / `--diff-removed` to
  the dropped list, so failing either check deletes the hue as well.
- `--diff-*-gutter` is not contrast-checked at all.

## The Monaco cliff

The five hardcoded reference syntax colours and the three bail conditions are reproduced in
`scripts/state-contract.mjs` (`MONACO_REFERENCE`, `monacoCliff`) from
`/tmp/orca-orch/research/surface-map/findings.md` §3, which cites REA Evidence
`ev_704e19b19b…` in `surface-map/evidence-theme-artifact.json`. `npm test` checks all seven
conditions on all 504 themes; none trips.

## Radius

`/tmp/orca-orch/research/surface-map/radius.json` and §6 of that findings file: seven routes
checked, 168 of 310 unique radius declarations hardcoded, 19 distinct Tailwind pixel radii,
`.pane-card { border-radius: 0 }`. Filed upstream as
[stablyai/orca#71361](https://github.com/stablyai/orca/issues/71361).

## Prior research this builds on

- `/tmp/orca-orch/research/audit/` — `audit-symmetry.mjs`, `report.mjs`, `gaps.md`, `findings.md`.
  The role catalogue and thresholds in `scripts/state-contract.mjs` are ported from it.
  **Its headline counts are stale:** that tree predates PR #15 (1.13.0), which already made the
  active tab fill prominent in all 504 themes. The before/after table in the pull request uses a
  fresh measurement of `origin/main` instead.
- `/tmp/orca-orch/research/reference-systems/` — `design-rules.md`, `reference-roles.json`; every
  numeric range in the contract traces to a rule number there.
- `/tmp/orca-orch/research/surface-map/` — `surface-map.json`, `unreachable.json`, `radius.json`.
- `docs/rea/islands-variants.json`, `docs/rea/theme-states.md` — the earlier passes that located
  the artifact parser and the contrast rules.
