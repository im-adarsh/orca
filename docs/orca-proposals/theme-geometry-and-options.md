# Proposal: theme geometry and theme options

Three additions to Orca's plugin theme contract, so a plugin theme can match the look of the
editors people come from — GoLand's *Islands* layout and [herdr](https://herdr.app)'s flat,
accent-outlined panes — without shipping one near-duplicate theme per visual variation.

- **(a)** a themeable corner radius: `--radius`, the token every other radius in Orca already
  derives from.
- **(b)** a themeable focused-pane outline: `--pane-focus-outline`, plus a pane rim that stays on
  while a pane holds focus.
- **(c)** theme options: user-selectable, per-theme variants declared in `orca-plugin.json`, so a
  "square tabs / rounded tabs" choice costs one theme slot instead of doubling the pack.

Each is additive: an existing theme that sets none of this keeps painting exactly as it does on
1.4.312.

## Evidence

Verified against shipped **Orca 1.4.312** (`CFBundleShortVersionString`), in
`/Applications/Orca.app/Contents/Resources/app.asar.unpacked/out`. Static analysis of the shipped
artifact only — nothing here observed Orca executing.

REA Evidence (`rea` 7.x, `analyze_javascript_application`, `authority: shipped-artifact`,
`confidence: derived`):

| Evidence ID | Subject | SHA-256 of subject |
| --- | --- | --- |
| `ev_19de14c20ae993d65eb0ad4621600a9fbb93c9260891d918dab9264cf525029a` | `out/renderer` (parent), source `assets/use-reduce-visual-effects-DSFnzv0d.js` | `a801a311d33504917f5cbcb0c5f6e826b4f08bacf4d31d360e96eab028775015` |
| `ev_6b60879e361d1091eb9f203e3100efa29ada4a564c4ad7a6e8676ea9ea0ace80` | summary view of the above | — |
| `ev_a282e1b40721d89e7b8a9f5930ffe1de5f6e5250bb8e940b3d06b3a29998fccf` | `out/shared` (parent), sources `plugins/artifacts/plugin-theme-artifact{,-tokens}.js`, `plugins/contributions/plugin-{content-pack-contributions,contribution-points,settings-contribution}.js` | `5054d76653f36b3bf3290e1740c014301f4bb9e8672642d1775a84a0537b1797` |
| `ev_5f36886f143cff304130d39efe610af3ab02841eee979aa129b19e0fe4e22df4` | summary view of the above | — |
| `ev_e40c753fa538ad8b527ed1099f6c8c937b7fb21953ce632a0d83e48b1a1fdbb2` | `javascript-fact-groups` view of the `out/shared` parent | — |

Both parents report `coverage.status: partial`: analysis was scoped to the listed sources, so
nothing below should be read as *absence of a feature anywhere in Orca* — only as the content of
these files. The renderer parent additionally reports `max_semantic_nodes_per_file` (20000) and
`semantic_precision.alias_selections` (512) reached on the minified bundle.

File-and-offset locations below are byte offsets inside those REA-hashed artifacts. The
stylesheet is not JavaScript and so is outside the JS analyzer's graph; its facts were read
directly from the hashed file:

- `renderer/assets/client-qyx73D4P.css` — SHA-256 `048f97b0ce9daba14f9b6ce723f69c384dc8eac64a0ddbcbfbb6fc9a50fab658`, 879 905 bytes.
- `renderer/assets/use-reduce-visual-effects-DSFnzv0d.js` — SHA-256 `9538e5e87c09d35a7cb9e3924d4635ac18cef6650856afe0724438b062d4dbb8`, 94 183 bytes.
- `shared/plugins/artifacts/plugin-theme-artifact-tokens.js` — SHA-256 `5ba1a3a10a35579d86ccf95d1944b211e267377cfd09cb8164e567e38ed668de`.

### `--radius` is one root token the whole geometry derives from

`client-qyx73D4P.css`:

| Offset | Declaration |
| --- | --- |
| 697478 | `--radius:.625rem` |
| 9998 | `--radius-xs:.125rem` |
| 10018 | `--radius-sm:calc(var(--radius) * .6)` |
| 10055 | `--radius-md:calc(var(--radius) * .8)` |
| 10092 | `--radius-xl:calc(var(--radius) * 1.4)` |

`--radius` is declared once, in the same `:root` block as `--app-font-family` and
`--shell-card-radius:var(--radius-md)` (offset ≈ 697 400). `var(--radius)` is referenced 72 times
in that stylesheet, `var(--radius-md)` 7, `var(--radius-xl)` 4, `var(--radius-xs)` 1 — and `-sm`,
`-md` and `-xl` are themselves `calc()` of `--radius`. So **one** themeable length changes the
corner radius of cards, panes, tabs, inputs, popovers and the shell card together, consistently,
with no new per-component tokens.

### `--radius` is not a public theme token

```
$ node -e 'const a=require("<out>/shared/plugins/artifacts/plugin-theme-artifact.js");
           console.log(a.PLUGIN_APP_THEME_TOKENS.length, a.PLUGIN_APP_THEME_TOKENS.includes("--radius"))'
79 false
```

`PLUGIN_APP_THEME_TOKENS` holds 79 entries on 1.4.312 (unchanged from 1.4.290), re-exported by
`plugin-theme-artifact.js` from `plugin-theme-artifact-tokens.js`. The only geometry-adjacent
entries are colors: `--border`, `--floating-border`, `--sidebar-border`,
`--worktree-sidebar-border`, `--worktree-sidebar-active-border`, `--chat-inline-code-border`.
Required tokens are `['--background', '--foreground']`.

Two separate things block a radius today, and both have to move:

1. **The allowlist.** `pluginThemeTokensSchema` refines each key with
   `THEME_TOKEN_SET.has(token)` / `'is not a public theme token'`
   (`shared/plugins/artifacts/plugin-theme-artifact.js:47`). In tolerant mode
   `pickKnownArtifactKeys` silently drops unknown keys first, which is also what makes a new token
   forward-compatible: a theme that sets it still loads on an older Orca.
2. **The value policy.** Every value goes through `isThemeColorValue`
   (`plugin-theme-artifact.js:29`), whose own comment is *"values land in CSS custom properties, so
   only color syntax is accepted"*. A length fails all three branches (hex, color function, bare
   name) and reports `'must be a color value'`. `docs/reference/plugin-themes.md` states the same
   contract for authors: "lengths, `calc()`, `var()`, `url()` … are refused."

### How the renderer applies tokens

`use-reduce-visual-effects-DSFnzv0d.js` (offsets in the minified file; the 1.4.290 analysis called
the writer `lr`):

- **≈ 85 180 — `oo(element, tokens)`, the writer.** Removes any property it wrote last time and is
  not in the new record, then `element.style.setProperty(name, value)` for each entry, remembers
  the key list in a `WeakMap`, and toggles the `data-plugin-app-theme` attribute when the record is
  non-empty. Values are written verbatim as **inline CSS custom properties on the document root** —
  the writer never inspects the value, so it would carry a length today if the schema let one
  through.
- **≈ 85 390 — `uo({id, tokens, base}, options)`, the applier.** Reads Orca's own computed values
  (`so()` — `getComputedStyle(document.documentElement)` over the same token list), runs the
  contrast pass (`Zt(tokens, base, builtIns, probe)`), and writes the survivors plus derived
  values: `--app-canvas`, `--tab-active-base`, the `--popover` fan-out (`lo`, over
  `--floating-surface`, `--dialog-surface`, `--panel-surface`) and four computed percentages.
- **≈ 85 850 / 85 960 — persistence.** `po`/`fo`/`mo` cache the applied record under
  `orca.pluginAppTheme.lastApplied` in `localStorage`, re-filtering on read through
  `ro = new Set(It)` — the token allowlist again. A token added to the allowlist is therefore
  honoured by the first-paint cache too, with no extra work.

The mechanism is already value-agnostic. What gates a radius is policy, not plumbing.

### `.pane-manager-root` forces every pane border transparent

`client-qyx73D4P.css`:

```
673677  .pane-manager-root{width:100%!important;height:100%!important}
673739  .pane-manager-root *,.pane-manager-root :before,.pane-manager-root :after{
          border-color:#0000;outline:none}
```

A descendant selector over *everything* inside the pane manager, setting `border-color` to
transparent and `outline` to none. No theme token can defeat it: `--border` and friends only
supply a color, and this rule overrides the color. That is why herdr's defining feature — a
persistent accent outline on the focused pane — cannot be expressed as an Orca theme at all, and
why Islands' visibly separated panes come out flat.

### The pane focus rim already exists, as a flash

`client-qyx73D4P.css`, offsets 677263–677790, `.pane-focus-rim-flash:before`:

```css
.pane-focus-rim-flash:before{
  content:"";z-index:30;pointer-events:none;
  border:1.5px solid var(--terminal-pane-locate);
  position:absolute;inset:1px}
.pane-focus-rim-flash:before{
  box-shadow:0 0 0 2px var(--terminal-pane-locate), 0 0 18px var(--terminal-pane-locate);
  border-radius:2px}
```

with `@supports (color:color-mix(...))` variants at 677484 and 677778 softening both to 68% / 34% /
36% mixes. The same token drives the workspace reveal highlight
(`.scroll-to-current-workspace-reveal-highlight:before`, 823821–824339).
`--terminal-pane-locate` is defined twice — `var(--color-blue-600)` at 699680 (light) and
`var(--color-blue-400)` at 706350 (dark) — and is **not** in `PLUGIN_APP_THEME_TOKENS`
(`PLUGIN_APP_THEME_TOKENS.filter(t => /terminal/.test(t))` → `[]`).

So Orca already draws exactly the rim herdr draws, at exactly the place it belongs, escaping the
`.pane-manager-root` clamp by painting a `:before` overlay rather than a border. It is transient,
hardcoded blue, and `border-radius:2px` regardless of `--radius`.

### How themes are registered, and what the 64 cap costs

- `shared/plugins/contributions/plugin-content-pack-contributions.js:15,16,17`:
  `PLUGIN_THEME_LIMIT = 64`, `PLUGIN_TERMINAL_THEME_LIMIT = 64`, `PLUGIN_ICON_THEME_LIMIT = 32`.
- `plugin-contribution-points.js:84,86` wires those into
  `contributionList(pluginThemeContributionSchema, PLUGIN_THEME_LIMIT, 'App color themes.', NEXT)`;
  `themes` is in the contribution-point list at line 26 and declared
  `{ execution: 'data', catalogType: 'app-theme', bindsContent: false }` at line 113.
- `pluginThemeContributionSchema` (`plugin-content-pack-contributions.js:86`) is a `strictObject`
  of exactly `{ id, title, path }` — `path` documented as "JSON theme file, at most 16 KiB".
- Each file is parsed by `parsePluginAppThemeArtifact`; installed themes become
  `pluginThemeRegistrationSchema` records `{ base, tokens, tokenColors, background, id, revision,
  pluginKey, pluginName, label }`, with `id` a `plugin:<string>` template literal and `revision`
  the content-change marker the first-paint cache compares.

What that costs us concretely: `plugins/goland-style` contributes **39** app themes and 39 terminal
themes; `plugins/herdr-style` contributes **17** of each. Offering even a two-way tab-style choice
by duplication puts goland-style at 78 themes — over the cap — and roughly doubles the 468 KiB of
theme JSON, while making the picker twice as long for a choice that is one token wide.

## Design

Proposed against upstream `main` in `stablyai/orca` (`ace14ff71a5`). Note a layout skew: shipped
1.4.312 has already split the token list into
`src/shared/plugins/artifacts/plugin-theme-artifact-tokens.ts`, which upstream `main` does not yet
have — on `main` the list is still inline in `plugin-theme-artifact.ts:23`. Both land in the same
place logically.

### (a) `--radius`

**Token.** Add `'--radius'` to `PLUGIN_APP_THEME_TOKENS`. Nothing else changes in the stylesheet:
`--radius-sm/-md/-xl` already `calc()` off it, so the override reaches every component at once.
`--radius-xs` (`.125rem`) stays fixed — it is a hairline, not a shape.

**Value policy.** `isThemeColorValue` cannot be loosened — the comment above it is the contract,
and a token that paints must stay a color. Add a parallel branch instead, keyed by token:

```ts
// Why a second value kind: --radius is a length, not a paint. Keeping the color policy intact
// and naming the exceptions means a typo'd color can never arrive as a length, or the reverse.
const LENGTH_TOKENS = new Set(['--radius'])
const THEME_LENGTH = /^(?:0|(?:\d{1,2}(?:\.\d{1,3})?)(?:px|rem))$/
```

so `isAllowedThemeTokenValue` becomes: a `LENGTH_TOKENS` member must match `THEME_LENGTH`; every
other token keeps `isThemeColorValue` exactly as today. `calc()`, `var()`, `em`, `%`, `vh` and
negative values stay refused — `%` and `vh` would make a corner track the window, and `em` would
make it track whatever font the component inherits.

**Bounds.** Clamp to `0 … 24px` (`0 … 1.5rem`) in the schema, not only in CSS. 0 is the flat,
square look herdr and Islands' square mode want; 24px is past Orca's own `.625rem` (10px) by enough
for a soft look and short of the point where `--radius-xl` (× 1.4 ≈ 34px) starts clipping tab
labels. A value outside the range is a `'must be between 0 and 24px'` validation error, matching
how `pluginSettingValueIssue` reports `minimum`/`maximum` today.

**Fallback.** `DERIVED_TOKENS` is a color-derivation map (`readonly string[] | {mixForeground}`),
so `--radius` does not belong in it. An omitted `--radius` simply is not written, and the
stylesheet's own `.625rem` stands — which is already how an omitted token behaves. No entry in
`plugin-theme-css-fallbacks.ts` either: that file is explicitly "what main.css paints for a token
the theme omits … Never painted; the contrast check and the token reference read it", and neither
consumer has anything to do with a length.

**Contrast and validation.** `--radius` takes part in no `ContrastRule`, no `RINGS` pair and no
`BORDERS` alpha floor: there is no readability claim to make about a corner. It must, though, be
excluded from the three color-shaped passes rather than silently skipped, so that `CONTRAST_RULES`
keeps the invariant that every token it names is a color. Concretely: `plugin-theme-tokens.ts`
partitions the record into color tokens and length tokens, runs the contrast pass on the first and
passes the second through untouched. The renderer writer (`oo`) needs no change at all.

**Scope.** `plugin-theme-artifact.ts` (token list, the length branch, bounds),
`plugin-theme-tokens.ts` (partition before the contrast pass),
`plugin-theme-token-reference-doc.ts` and `docs/reference/plugin-theme-tokens.md` (document it as a
length with no fallback), plus the author-facing paragraph in `docs/reference/plugin-themes.md` that
currently says lengths are refused. No change to `main.css`, to the writer, to the first-paint
cache, or to any contrast rule.

### (b) `--pane-focus-outline`

**Token.** Add `'--pane-focus-outline'` (a color) to `PLUGIN_APP_THEME_TOKENS`.

**Behaviour.** Promote the existing `.pane-focus-rim-flash` overlay from a flash to a state. Keep
the flash exactly as it is — it is a different signal ("here is the pane you asked for") and keeps
`--terminal-pane-locate`. Add a `.pane.is-focused:before` rim, painted the same way and for the
same reason: an absolutely positioned `:before` at `inset:1px`, `z-index:30`,
`pointer-events:none`, so it is unaffected by `.pane-manager-root *{border-color:#0000}`. That
clamp exists so that nothing leaks a stray 1px line into a pane's internals; a deliberate overlay
on the pane element honours its intent rather than fighting it, and it is the mechanism Orca
already chose for the flash.

Differences from the flash, which should be visibly calmer because it is permanent rather than a
200 ms event: no `0 0 18px` glow, and `border-radius: var(--radius-md)` instead of the flash's
hardcoded `2px`, so a square theme gets a square rim and a rounded theme a rounded one. This is
also where (a) and (b) compose: Islands' look is the rounded radius *and* the separated pane, and
herdr's is the flat radius *and* the accent rim.

**Fallback.** `DERIVED_TOKENS['--pane-focus-outline'] = ['--ring']` — the focus color Orca already
derives from `--primary`, so a theme that sets nothing gets a rim in its own accent, and the
feature needs no new palette entry from any existing theme. Not in
`plugin-theme-css-fallbacks.ts`: `main.css` would paint `var(--ring)` directly.

**Validation.** One `RINGS` entry:

```ts
['--pane-focus-outline', '--background']
```

judged at the existing `MIN_RING_CONTRAST = 2` — the comment there ("Orca's own light ring is
2.6:1; the goal is a ring that never vanishes") is exactly the guarantee this needs, and `--ring`
against `--background` is already checked the same way. No `ContrastRule` (nothing reads text on
it) and no `BORDERS` entry: `MIN_BORDER_ALPHA` is a floor for *always-on* hairlines, while a
focus rim that a theme makes near-invisible has already failed the 2:1 ring check. A failing rim is
dropped and falls back to `--ring`, which is how every ring behaves today.

**Opting out.** A theme that wants no rim does not need a token value for it: this is a
`themeOptions` case (c), `paneOutline: on | off`, not a `transparent` escape hatch. Adding
`--pane-focus-outline` to `TRANSPARENT_TOKENS` would let a theme hide a focus indicator, which is
the same class of thing the contrast rules exist to prevent.

**Scope.** `plugin-theme-artifact.ts` (token), `plugin-theme-contrast-rules.ts` (one `RINGS` row),
`main.css` (`.pane.is-focused:before`), the pane manager's focused-pane class, and the two token
docs. One new rule, one new class.

### (c) `themeOptions`

**Problem.** `themes` is declared `execution: 'data'`. A theme plugin ships no code, so it cannot
use `contributes.settings` — those are read by plugin code via `settings.get(key)` under the
`settings:own` capability. Variants therefore have to be declarative and resolved by the host.

**Shape.** Reuse the vocabulary `pluginSettingContributionSchema` already established — `key`,
`title`, `description`, `enum`, `enumLabels`, `default` — rather than inventing a second one, and
scope it to a theme by extending `pluginThemeContributionSchema` with an optional `options` array:

```jsonc
{
  "id": "herdr-dusk",
  "title": "herdr Dusk",
  "path": "themes/herdr-dusk.json",
  "options": [
    {
      "key": "tabs",
      "title": "Tab style",
      "default": "square",
      "enum": ["square", "rounded"],
      "enumLabels": ["Square", "Rounded"],
      "tokens": {
        "square":  { "--radius": "0" },
        "rounded": { "--radius": "0.625rem" }
      }
    }
  ]
}
```

Each option is a named, enumerated choice; `tokens` maps each `enum` value to a **token patch**
over the base theme file. A theme with no `options` behaves exactly as today.

**Resolution.** The host merges the selected patches over the parsed artifact's `tokens`, in
declaration order, and then runs the existing pipeline unchanged: `completePluginAppThemeTokens`,
the contrast pass, `oo`. A patch is validated with the same token allowlist and value policy as a
theme file — the patch records are simply another `pluginThemeTokensSchema`, so no new validation
surface appears. `revision` (already the "changes whenever the theme's content does" marker the
first-paint cache compares) must fold in the selected option values, so switching an option
invalidates the cached paint exactly as editing the theme would.

**Bounds**, matching the limits already in these files: at most 4 options per theme; `enum` reuses
`PLUGIN_SETTING_ENUM_LIMIT`-style bounding but capped much lower at 8 values; `key` reuses the
setting-key regex `^[A-Za-z][A-Za-z0-9_.-]{0,63}$`; `enumLabels` keeps the existing
`'needs one label per enum value'` refinement; each patch is bounded by the same 16 KiB that
bounds a theme file, and the options block counts inside it. `default` must be one of `enum`.

**Storage and UI.** Selections belong next to the theme choice (`pluginAppThemeLight` /
`pluginAppThemeDark` in `plugin-theme-settings.ts`), keyed by `plugin:<id>` + option `key`, so the
two bases can differ. In the theme picker, a theme with options shows them under its row — one
picker per option, rendered from `title`/`enumLabels` the way Settings already renders a plugin
setting's `enum`.

**Why this over the alternatives.** Multiplying theme files is the status quo and does not fit:
39 × 2 = 78 > 64 for goland-style alone. A separate `variants` contribution point would double the
catalog surface (`catalogType`, marketplace listing, picker) for what is a token patch. Letting
themes ship code to compute variants would turn a data contribution into an executable one, which
is precisely the boundary `execution: 'data'` draws.

**Scope.** `plugin-content-pack-contributions.ts` (`options` on the theme contribution),
`plugin-theme-artifact.ts` (patch merge + option-aware `revision`),
`plugin-theme-settings.ts` (persist selections), the theme picker, and
`docs/reference/plugin-themes.md`. No change to the contrast pass, the writer, or the 64/16 KiB
limits.

## Compatibility

- **Older Orca.** All three are additive. A theme that sets `--radius` or `--pane-focus-outline`
  loads unchanged on 1.4.312 and earlier: `pickKnownArtifactKeys` drops unknown token keys before
  the schema sees them, which `docs/reference/plugin-themes.md` already promises ("Orca itself
  skips them, so a theme that sets a token added in a newer release still loads on older ones").
  `pluginThemeContributionSchema` is a `strictObject`, so an `options` key **is** refused by an
  older Orca — a plugin that uses (c) needs a manifest-format or `since` gate, the way
  `PLUGIN_MANIFEST_V2_SINCE` and `PLUGIN_PANEL_BRIDGE_SINCE` already gate fields.
- **Older themes on newer Orca.** Unaffected. Omitted `--radius` leaves `.625rem`; omitted
  `--pane-focus-outline` derives from `--ring`; absent `options` is the current behaviour.
- **Accessibility.** The rim is checked at the same 2:1 that guards every other ring, and cannot
  be set to `transparent`. `--radius` makes no contrast claim; clamping it at 24px keeps labels
  from being clipped by `--radius-xl`.

## Open questions for Orca

1. Is a non-color token acceptable in `tokens` at all, or would Orca rather keep `tokens`
   color-only and take geometry in a sibling block (`"geometry": { "--radius": "0" }`)? The second
   keeps `isThemeColorValue` as the single value policy for `tokens` at the cost of a new artifact
   key.
2. Should the focus rim be unconditional once the token exists, or default off until a theme opts
   in via (c)? A permanent rim on every pane is a visible change to Orca's own default look.
3. Does `themeOptions` want to patch `tokenColors` and `background` too, or `tokens` only? Only
   `tokens` is needed for tab style and pane outline; the rest is scope we are not asking for.
