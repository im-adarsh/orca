# The state contract

Every theme in this repository ships the same feature set in its own colours. If one theme
gives the selected tab a colour, all 504 do. This file is the requirement; `scripts/theme-color.mjs`
is the one engine that paints it, and `scripts/verify-state-contract.mjs` is the gate that proves it
on the installed Orca.

Numeric ranges come from `/tmp/orca-orch/research/reference-systems/design-rules.md`, measured from
ten shipped reference themes (GoLand Islands Dark/Light/Darcula/High Contrast and six VS Code
themes), adapted to what Orca 1.4.313 can actually paint. Every claim about Orca is cited in
[evidence-index.md](evidence-index.md).

---

## 0. What Orca 1.4.313 can and cannot paint

Three findings shape the whole contract, all re-verified on the installed build.

**The active tab is a fill and nothing else.** The tab pill is
`rounded-md border border-transparent bg-pill-active-bg` — a 1 px border hardcoded to
`transparent`, recoloured only under `forced-colors`. `--tab-active-indicator` appears in exactly
two files, both of them the accepted-token list: it has no `var()` consumer, no contrast rule and
no entry in the fallback table. So the Islands pill's two channels (fill at 1.43:1 **plus** a 1 px
outline at 2.11:1 against the strip) collapse to one, and the fill has to carry the whole signal.
That is why every tab style here sits above Islands' own fill ratio.

**Hover and selected are one token per region.** In the right sidebar and the file explorer both
states resolve to `--sidebar-accent`, and in the worktree rail both resolve to
`--worktree-sidebar-accent`; only the alpha differs, and the component picks the alpha, not the
theme. There is no second token. The one state Orca does separate is the *current* workspace row,
which has its own `--worktree-sidebar-active` fill and `--worktree-sidebar-active-border` stroke.
So the contract separates **regions** from each other and **current** from **hover/selected**, and
records hover-versus-selected as unreachable.

**Two of the three "dead" tokens really are dead; the third is not.**
`--sidebar-primary` and `--sidebar-primary-foreground` are declared in `:root`, are in the token
allow-list, and *are* contrast-checked — but have zero `var()` consumers. They are removed from
every theme, because a check that can drop a token and paints nothing is pure downside.
`--git-decoration-untracked`, which the research listed as dead, is **alive** in 1.4.313: it is read
by the tab status-ink map. It stays.

---

## 1. Layers

Seven planes. Islands inverts the usual IDE stack: in dark mode the window chrome is the *lighter*
layer and each content island is a darker well; in light mode the window is grey around white
wells. Orca draws almost no lines between regions, so the surface step *is* the divider.

| plane | token | dark | light / paper |
|---|---|---|---|
| editor well | `--editor-surface` | the family's own value, never moved | the family's own value, never moved |
| window frame | `--background` | one step lighter than the editor | one step darker than the editor |
| tab strip | `--tab-bar` | one step above the frame | one step below the frame |
| file explorer | `--sidebar` | one step above the frame, +3% accent | one step below the frame, +3% accent |
| workspace rail | `--worktree-sidebar` | one step above the frame, +6% accent | one step below the frame, +6% accent |
| shell card | `--card` | one step above the frame | one step below the frame |
| overlay | `--popover` | one step above the card | back on the white well, like Islands Light |

**One step is 1.22:1**, a small margin over the 1.2:1 at which Orca's nine measured layer pairs
start to read. **No plane is more than 2.05:1 off the editor.** Islands' own guideline is ~1.7:1
for a three-layer stack; Orca measures nine layer pairs (`editor↔frame`, `sidebar↔frame`,
`sidebar↔editor`, `worktree↔frame`, `card↔frame`, `popover↔card`, `popover↔frame`,
`tab-bar↔frame`, `tab-bar↔editor`) and the frame is the hub of all of them, which forces a fourth
plane. 2.05:1 in dark mode is roughly `#191A1C` → `#36383C`: visible as planes, still one mode.

In light and paper the overlay goes back onto the white well rather than further down the grey
ramp. Islands Light measures island↔popup at 1.00:1 for the same reason — a popover darker than the
frame reads as a hole — and `--floating-border` plus Orca's shadow carry the edge. It still clears
1.2:1 against both `--card` and `--background`, because those went the other way.

**Flat families are exempt from this section and only this section.** The seventeen herdr families
put the sidebar, panes, tab strip and editor on one surface by design. `applyLayers(..., {flat:true})`
keeps that, the gate exempts their nine layer roles by name (153 themes), and every selection,
border, focus, text and status role below applies to them unchanged.

## 2. Active tab — the Islands pill

Fill only (§0). Accent-hued, prominent in **every** mode, and the three styles stay visibly apart:

| style (id kept) | display name | strip | active pill vs strip |
|---|---|---|---|
| `underline` | **Pill** | the plain plane | **1.45:1** |
| `filled` | **Filled** | the plain plane | **1.92:1** |
| `tinted` | **Tinted Bar** | 30% accent at the plane's own luminance | **1.45:1** |

The ids `underline`, `filled` and `tinted` are frozen so nobody loses the theme they picked; only
the display names and descriptions changed. "Underline" has not drawn an underline since Orca
deprecated `--tab-active-indicator`, which is why that cell is now the Islands pill.

The Tinted bar style mixes the accent into the strip and then puts the plane's own luminance back
on, so `layer.tab-bar-vs-frame` and `layer.tab-bar-vs-editor` still hold at 1.22:1.

The fill is relaxed toward a 1.24:1 floor when the mode's ink cannot take more — a dark theme whose
editor surface is already bright, or a light theme near white, runs out of room before the ceiling.
Orca checks `--tab-active-foreground` on the pill at 4.5:1, so a louder fill than the text can
carry would simply be deleted.

## 3. Inactive tab

`.bg-pill-bg` paints the resting inactive pill from `--tab-inactive`, and `.bg-pill-hover-bg`
washes 5% of `--foreground` into the same token for hover. Left unset it falls back to `--tab-bar`
in both bases, which is why the resting pill and its hover were invisible in all 504 themes.

**`--tab-inactive` is recessed from the strip by 1.24:1**, away from the accent, so the pill reads
as a chip without competing with the accent-filled active one. **The active and resting pills stay
1.24:1 apart** from each other; on a near-black flat surface, where there is nothing darker to
recess into, the active fill is pushed up instead until the gap holds.

## 4. Selected rows

Islands rule 4: a selected row fill sits at 1.3–1.8:1 against its region, in the accent hue. Orca
never paints `--sidebar-accent` at full strength on a row — the explorer composites it at 70%
(resting) and 80% (hovered) in dark mode, and washes 8–10% foreground into it in light mode — so
the token has to sit above the ratio the row itself must reach.

| role | token | target | floor |
|---|---|---|---|
| menu / global selection, over `--popover` | `--accent` | 1.42:1 | 1.24:1 |
| file explorer row, over `--sidebar` | `--sidebar-accent` | 1.40:1 | 1.24:1 |
| workspace row, over `--worktree-sidebar` | `--worktree-sidebar-accent` | 1.40:1 | 1.22:1 |
| the painted explorer row, after Orca's composite | — | — | **1.20:1** |
| text on any selection | `*-accent-foreground` | ≥ 4.6:1 | 4.5:1 (host floor) |

Each region tints **its own** base, so the sidebar's selection and the global one are never the
same colour; where they would still land together, `--accent` is pushed until it clears both
`--sidebar-accent` and `--background` by 1.24:1.

Islands rule 7 says text on a selected row keeps ≥6:1 and the selected foreground equals the normal
one. Orca's floor is 4.5:1 and `--accent-foreground` is a separate token, so the engine keeps the
family's foreground and only lifts it when the composite row needs it.

## 5. Current workspace row

The one place Orca separates "picked" from "the one you are in". Islands rule 5 makes that
difference a saturation shift at the same hue, with luminance moving only 1.0–1.3:1 — but Orca
measures it in luminance, so the contract spends luminance:

- `--worktree-sidebar-active` ≥ **1.2:1** against `--worktree-sidebar`, targeting 1.90:1
- and ≥ **1.24:1** against `--worktree-sidebar-accent`, so current never reads as hover
- `--worktree-sidebar-active-border` ≥ **1.1:1** against the active **fill**, not against the rail

That last line is the gap that hit all 504 themes: the border was painted at the same value as the
fill it sits on. `[data-worktree-card-active=primary]` really does set
`border-color: var(--worktree-sidebar-active-border, …)` over
`background: var(--worktree-sidebar-active, …)`, so the pair is reachable — it just has to differ.

The engine finds the two fills together rather than one after the other: the stronger one is pushed
as far as the ink allows before the weaker one gives any ground.

## 6. Hover

Islands rule 6: one alpha wash for every hover in the product, 1.05–1.3:1 over whatever is beneath.
Orca already works that way and does not expose it:

- **tabs** — hover is `color-mix(--foreground var(--pill-hover-mix), var(--tab-inactive))` with
  `--pill-hover-mix: 5%`. The contract reaches it indirectly: because `--tab-inactive` is now
  recessed from the strip, the resting pill and its hover are both visible. The engine checks that
  `--tab-active-foreground` stays at 4.5:1 on the hovered pill, because hovering an inactive tab
  promotes its label to the active colour.
- **rows** — `--sidebar-accent` / `--worktree-sidebar-accent` at a component-chosen alpha.
  **Unreachable as a separate colour**; see §11.

## 7. Focus ring

Islands rule 16-17: 3.0–6.0:1 on every surface the ring can land on, and the ring, the filled button
and the selected stripe button are literally the same accent. Orca has three rings and checks each
against *its own* surface at 2:1, not WCAG's 3:1.

- `--ring` ≥ **3:1** on `--background`, `--editor-surface`, `--card`, `--popover`, `--sidebar`,
  `--worktree-sidebar`, `--tab-active`, `--tab-bar` and `--tab-inactive`
- `--sidebar-ring` ≥ **3:1** on `--sidebar` and on `--sidebar-accent`
- `--worktree-sidebar-ring` ≥ **3:1** on `--worktree-sidebar` and on `--worktree-sidebar-accent`

Measured at the gate's ring threshold of 2:1, every surface, so there is a full point of headroom
over the host's own floor. The tab pill is included because `focus-visible:ring-1 ring-ring` is on
the pill itself.

## 8. Borders and dividers

Islands rule 13: structural 1 px lines at 1.15–1.4:1 against their surface, interactive borders one
notch higher at 1.45–2.15:1, overlay borders 1.2–1.65:1 with a shadow helping. Orca's only hard rule
is an alpha floor of 0.05 on all ten border tokens, so the contract supplies the rest, one notch
above Islands because Orca draws fewer lines overall and they do more work:

| token | ≥ against |
|---|---|
| `--border` | 1.55:1 on frame, editor, card, popover |
| `--input` | 1.85:1 on the same four |
| `--floating-border` | 2.00:1 on the same four |
| `--menu-separator` | 1.55:1 on `--popover` |
| `--split-divider` | 1.75:1 on frame, editor, sidebar, rail |
| `--split-divider-hover` | 3.00:1 on the same four, and 1.5:1 on `--split-divider` |
| `--sidebar-border` | 1.55:1 on `--sidebar`, `--editor-surface`, `--background` |
| `--worktree-sidebar-border` | 1.55:1 on `--worktree-sidebar`, `--editor-surface`, `--background` |
| `--worktree-sidebar-section-divider` | 1.55:1 on `--worktree-sidebar` |
| `--worktree-sidebar-active-border` | 1.1:1 on `--worktree-sidebar-active` (§5) |

`--floating-border`, `--menu-separator` and `--worktree-sidebar-section-divider` were set by only
153 of 504 themes; every theme sets all three now, so no theme inherits Orca's default edge.

## 9. Text tiers

Islands rule 18 ships four tiers. Orca checks 4.5:1 on every surface/text pair it knows about and
deletes **both halves** when one fails, so the contract cannot copy Islands' deliberately-dim
3.0–3.8:1 secondary tier.

- `--foreground` ≥ **4.5:1** on all seven planes, *and* on the strongest fill the engine can paint
  on any of them (1.95:1 off the plane). That headroom is what lets a light theme carry a selection
  at all: a foreground only just readable on its planes cannot also sit on a selected row.
- `--muted-foreground` ≥ **4.5:1** on all seven planes
- `--card-foreground`, `--popover-foreground`, `--sidebar-foreground`,
  `--worktree-sidebar-foreground` ≥ 4.5:1 on their own surface, and the worktree foreground also on
  the current-row fill
- `--tab-active-foreground` ≥ 4.5:1 on `--tab-active`, on `--tab-inactive` (hover promotes it) and
  on the hovered and unfocused-group composites Orca builds at 5%, 30/35% and 82% opacity
- `--tab-inactive-foreground` ≥ 4.5:1 on both the strip and the resting pill, dimmed toward the
  strip until the active label reads 1.25:1 brighter, stopping at the floor
- `--host-badge` / `--host-badge-foreground` are now set explicitly; Orca's derivation failed 4.5:1
  on fifteen light flat palettes

## 10. Status hues

WCAG contrast cannot see a hue difference, so everything a user tells apart *by colour* is judged on
**CIE76 ΔE**, not only on luminance. ΔE 2.3 is one just-noticeable difference; 5 is the floor for
"not the same colour"; **12 is the floor for "a different colour", and the contract's requirement.**

- **git statuses** — all 21 pairs of the seven decorations ≥ **ΔE 13**, and each ≥ 3:1 on
  `--sidebar` (Orca's own status floor). The engine keeps the family's own hue where it can and
  otherwise pulls each status toward its anchor — additions green, deletions red, modifications
  blue, renames violet, untracked orange, copies teal, ignored grey — adding chroma only as far as
  the separation needs. `added = copied` in all 504 themes before; apart in all 504 now.
- **diff rows** — `--diff-added-background` vs `--diff-removed-background` ≥ **ΔE 13**. These are
  not surfaces a theme can set: Orca derives them from `--diff-added` / `--diff-removed` at a fixed
  13/16% and 11/18%, and *drops the hue itself* when a derived tint fails. An 11–18% wash only
  shifts a surface when the hue carries chroma and enough lightness distance from the editor, so
  each side is searched over hue, saturation and lightness, ordered by how far it strays from the
  family's own colour, and the first pair whose *painted rows* clear ΔE 13 wins.

  Some editor surfaces cannot carry a red wash at all: Orca checks the same hue a second time as
  chat diff text (30% foreground into it) over the chat canvas, and no red clears 4.5:1 there on a
  dark olive or a near-black canvas. For those, the hue walks the wheel and takes the nearest
  survivor to its anchor. **Four families are affected and the change is forced, not chosen:**
  `im-nord`, `im-kanagawa-lotus` (dark variants), `high-contrast` (paper variants) and `slate`.
- **links** — `--text-link` ≥ 4.5:1 on the editor *and* ≥ **ΔE 13** from `--foreground`, so a link
  never reads as body text. A monochrome palette with no hue to lean on borrows the status-blue
  anchor.
- **editor selection** — `--editor-selection` stays translucent so find matches show through, and
  its composite over the editor clears **1.24:1** while `--foreground` holds 4.6:1 at both full and
  half alpha (Orca halves it for unfocused editors).

## 11. Unreachable

Honest list. The gate names each one so it can never pass silently.

| what | why |
|---|---|
| **hover ≠ selected**, in the file explorer, the right sidebar and the worktree rail | Both states read the same token (`--sidebar-accent`, `--worktree-sidebar-accent`) and differ only by a component-chosen alpha. No second token exists. The *current* row is separable and §5 separates it. |
| **an outline on the active tab** | The pill's border is hardcoded `transparent`; `--tab-active-indicator` has no consumer. Islands' second channel does not exist here, so §2 spends it all on the fill. |
| **`status.diff-added-row` / `diff-removed-row`** reaching 3:1 | The row is a fixed 13–18% wash of a hue over the editor, and Orca requires 4.5:1 text on the same wash. The two cannot both hold. The contract requires the hue *separation* instead (§10). |
| **`status.diff-added-emphasis`** reaching 3:1 | Derived at 15/20% over the row tint, so it is always a smaller step than the row. |
| **`status.diff-added-gutter` / `diff-removed-gutter`** reaching 3:1 | Fixed 22–32% derivations, not contrast-checked by Orca and not reachable by any hue. |
| **corner radius** | All 79 theme tokens are colours; a length value is rejected as "must be a color value". Seven routes checked, all closed. Upstream: [stablyai/orca#71361](https://github.com/stablyai/orca/issues/71361). |
| **the sidebar in "Tinted" mode, and chat in "Match terminal"** | Both overwrite theme tokens at runtime — Tinted sets `--worktree-sidebar-active` and `--worktree-sidebar-active-border` to `initial`, discarding §5 entirely. A user setting beats a theme. |
| **status, Tailwind palette, terminal and security-prompt colours** | Fixed hex in the shipped build. |

## 12. The Monaco cliff

Not a role, a trapdoor. The editor bridge returns null and reverts the **whole** editor to stock
`vs` / `vs-dark` — losing the background, foreground, cursor, line numbers, current-line highlight,
selection, widget surfaces and every diff colour at once, silently — when the editor surface is
translucent, fails 4.5:1 with `--foreground`, or lands under 3:1 against any of five hardcoded
reference syntax colours (light `#008000 #a31515 #0000ff #008080 #098658`, dark
`#608b4e #ce9178 #569cd6 #3dc9b0 #b5cea8`).

`npm test` checks all seven conditions on every theme. A mid-blue or mid-green editor surface is
the realistic way to trip it, and the layer ladder deliberately never moves `--editor-surface`.

---

## Measuring it

`npm test` runs `scripts/verify-state-contract.mjs`, which for each of the 504 themes parses the
file with Orca's own strict parser, runs Orca's own contrast filter and fallback table, resolves
every role token through the fallbacks, flattens translucency over the surface it is painted on, and
classifies the pair. A role is **prominent**, **weak** or **absent** by kind:

| kind | absent below | weak below | prominent at or above |
|---|---|---|---|
| layer separation | 1.03:1 | 1.2:1 | 1.2:1 |
| selection | 1.03:1 | 1.2:1 | 1.2:1 |
| focus ring | 1.1:1 | 2.0:1 | 2.0:1 |
| border | 1.02:1 | 1.1:1 | 1.1:1 |
| text | 3.0:1 | 4.5:1 | 4.5:1 |
| status | 1.2:1 | 3.0:1 | 3.0:1 |
| hue (ΔE) | 5 | 12 | 12 |

The gate fails if any of the 95 roles is not prominent in any of the 504 themes, if a family lands
in different classes across its nine variants, if a dead token reappears, if Orca's filter would drop
a token, or if a theme trips the Monaco cliff. `docs/design/symmetry-report.json` is the per-role
tally.

**One residual, stated plainly.** Family symmetry is exact for the 90 roles the gate measures. The
five unreachable diff-tint roles still vary across a family's variants — `status.diff-added-row` in
43 families, `status.diff-added-emphasis` in 19, `status.diff-removed-row` in 16 — because Orca's
fixed 11-32% wash lands either side of the 1.2:1 absent line depending on the editor surface, and a
theme has no token to move it with. The hue separation the contract *does* require
(`status.diff-added-vs-removed`, §10) is symmetric in all 504.
