// The shared role engine. Every generator — generate-popular-themes.mjs,
// generate-herdr-themes.mjs and generate-tab-variants.mjs — derives the same roles from its
// own palette by calling applyLayers, applyStates and applyStatus in that order, so a role is
// satisfied one way across all 504 themes.
//
// The requirement for each role, with its numeric range and its evidence, is
// docs/design/state-contract.md. scripts/state-contract.mjs measures the result.
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const hex = v => '#' + v.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('').toUpperCase();
export function mix(a, b, amount) { const x = rgb(a), y = rgb(b); return hex(x.map((n, i) => n + (y[i] - n) * amount)); }
export function luminance(h) {
  return rgb(h).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/* ---------------------------------------------------------------- perceptual distance */
// CIE76 dE on sRGB -> Lab (D65). WCAG contrast cannot see a hue difference, so every role that
// is "two colours a user must tell apart" (git statuses, diff rows, links) is judged on dE.
const linear = v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function lab(h) {
  const [r, g, b] = rgb(h).map(linear);
  const [x, y, z] = [r * 0.4124 + g * 0.3576 + b * 0.1805, r * 0.2126 + g * 0.7152 + b * 0.0722, r * 0.0193 + g * 0.1192 + b * 0.9505];
  const f = (v, w) => { const t = v / w; return t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29; };
  const [fx, fy, fz] = [f(x, 0.95047), f(y, 1), f(z, 1.08883)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export function deltaE(a, b) { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }

/* ---------------------------------------------------------------- hue helpers */
export function toHsl(h) {
  const [r, g, b] = rgb(h).map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const hue = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, s, l];
}
export function fromHsl([h, s, l]) {
  const hue = ((h % 360) + 360) % 360;
  if (s === 0) return hex([l * 255, l * 255, l * 255]);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => {
    let v = ((t % 1) + 1) % 1;
    if (v < 1 / 6) return p + (q - p) * 6 * v;
    if (v < 1 / 2) return q;
    if (v < 2 / 3) return p + (q - p) * (2 / 3 - v) * 6;
    return p;
  };
  return hex([f(hue / 360 + 1 / 3), f(hue / 360), f(hue / 360 - 1 / 3)].map(v => v * 255));
}
/** Keep the colour's hue and lightness, push its chroma up so a low-alpha tint still reads. */
export function saturate(color, amount) {
  const [h, s, l] = toHsl(color);
  return fromHsl([h, Math.min(1, s + (1 - s) * amount), l]);
}
export function rotate(color, degrees) { const [h, s, l] = toHsl(color); return fromHsl([h + degrees, s, l]); }
/** Same colour, put back on `target`'s luminance, so a hue tint cannot move a layer. */
export function atLuminance(color, target) {
  const towards = luminance(color) > target ? '#000000' : '#FFFFFF';
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (luminance(mix(color, towards, mid)) > target === (towards === '#FFFFFF')) high = mid; else low = mid;
  }
  return mix(color, towards, (low + high) / 2);
}

/* ---------------------------------------------------------------- basics */
/** Nudge toward white (dark mode) or black (light mode) until every surface clears `minimum`. */
export function readable(color, surfaces, dark, minimum = 4.5) {
  for (let i = 0; i <= 255; i++) {
    const candidate = mix(color, dark ? '#FFFFFF' : '#000000', i / 255);
    if (surfaces.every(bg => contrast(candidate, bg) >= minimum)) return candidate;
  }
  throw Error('Cannot make ' + color + ' readable against ' + surfaces.join(','));
}
export function foreground(background) { return contrast(background, '#FFFFFF') >= contrast(background, '#000000') ? '#FFFFFF' : '#000000'; }
/** A structural shade of the editor surface, kept inside the mode's readable range. */
export function surface(editor, accent, dark, lift, tint = 0) {
  let color = mix(mix(editor, dark ? '#FFFFFF' : '#000000', lift), accent, tint);
  while (dark ? luminance(color) >= 0.16 : luminance(color) <= 0.45) color = mix(color, dark ? '#000000' : '#FFFFFF', 0.04);
  return color;
}
/** A selected row that separates from its region without losing its text. */
export function selected(base, accent) {
  for (let amount = 0.4; amount <= 0.8; amount += 0.01) {
    const value = mix(base, accent, amount);
    if (contrast(value, base) >= 1.28) return value;
  }
  throw Error('Cannot separate selected state from its region');
}
/**
 * Move a color onto another mode's anchor while keeping the hue it leans toward.
 * The deviation from its own grey is what makes a theme's surface recognisable.
 */
export function retarget(color, anchor, keep) {
  const [r, g, b] = rgb(color), grey = (r + g + b) / 3, [ar, ag, ab] = rgb(anchor);
  return hex([ar + (r - grey) * keep, ag + (g - grey) * keep, ab + (b - grey) * keep]);
}

/* ---------------------------------------------------------------- layers */
// Islands rule 1-2: three to four planes, one step each, chrome lighter than the content well
// in dark mode and grey around a white well in light mode. Orca measures nine layer pairs at
// 1.2:1, so STEP carries a small margin over that floor; the whole stack stays under 1.85:1.
export const LAYER_STEP = 1.22;
/** The colour one step away from `base`, toward the chrome side of this mode. */
function step(base, dark, times = 1, tint = null, tintAmount = 0) {
  let value = base;
  for (let n = 0; n < times; n++) {
    const target = dark ? '#FFFFFF' : '#000000';
    let next = value;
    for (let i = 1; i <= 255; i++) {
      next = mix(value, target, i / 255);
      if (contrast(next, value) >= LAYER_STEP) break;
    }
    value = next;
  }
  return tint ? mix(value, tint, tintAmount) : value;
}
/**
 * Paint the seven chrome planes from the family's own editor surface, which never moves: the
 * editor background is the family's identity. Flat families (herdr) declare one plane and keep
 * it; the contract exempts their layer roles only, never their selection or borders.
 */
export function applyLayers(t, dark, { flat = false } = {}) {
  const editor = t['--editor-surface'];
  const accent = t['--primary'];
  if (flat) {
    for (const key of ['--background', '--card', '--popover', '--sidebar', '--worktree-sidebar', '--tab-bar']) t[key] = editor;
    return;
  }
  // One step from the editor is the window frame; the panes that sit on the frame are one more.
  const frame = step(editor, dark, 1, accent, 0.02);
  const pane = step(frame, dark, 1);
  t['--background'] = frame;
  t['--sidebar'] = mix(pane, accent, 0.03);
  t['--worktree-sidebar'] = mix(pane, accent, 0.06);
  t['--tab-bar'] = pane;
  t['--card'] = mix(pane, accent, 0.015);
  // Dark mode stacks the overlay above the panes; light mode brings it back to the white well,
  // the way Islands Light does, because a popover darker than the frame reads as a hole.
  t['--popover'] = dark ? step(t['--card'], true, 1) : mix(editor, accent, 0.01);
}

/** Every plane a theme paints, in the order the contract lists them. */
export const LAYER_TOKENS = ['--background', '--editor-surface', '--card', '--popover', '--sidebar', '--worktree-sidebar', '--tab-bar'];

/**
 * Lift the two text tiers and the accent onto the planes applyLayers just chose. The layers
 * move, so the ink that has to survive on all of them has to move with them.
 */
export const STATE_CEILING = 1.95;   // the strongest fill applyStates will ever paint
export function applyText(t, dark) {
  const planes = LAYER_TOKENS.map(k => t[k]);
  // Give the ink headroom for the selection fills applyStates is about to paint: a theme whose
  // foreground is only just readable on its planes cannot also carry a selection. A fill can
  // separate in either direction, so the ink only has to survive the direction that exists —
  // which, next to black in a dark theme or next to white in a light one, is the far side.
  const shadeTo = (plane, towards) => {
    for (let i = 1; i <= 255; i++) {
      const shade = mix(plane, towards, i / 255);
      if (contrast(shade, plane) >= STATE_CEILING) return shade;
    }
    return null;
  };
  const extremes = [];
  for (const plane of planes) {
    const near = shadeTo(plane, dark ? '#000000' : '#FFFFFF');
    const far = shadeTo(plane, dark ? '#FFFFFF' : '#000000');
    if (near ?? far) extremes.push(near ?? far);
  }
  t['--foreground'] = readable(t['--foreground'], [...planes, ...extremes], dark);
  t['--muted-foreground'] = readable(t['--muted-foreground'], planes, dark);
  t['--primary'] = readable(t['--primary'], planes, dark, 3);
  t['--primary-foreground'] = foreground(t['--primary']);
  t['--secondary-foreground'] = readable(t['--foreground'], [t['--secondary']], dark);
  return t;
}

/* ---------------------------------------------------------------- tabs */
// 1.4.313 paints the active tab as a fill only: the pill is
// `rounded-md border border-transparent bg-pill-active-bg`, and --tab-active-indicator has no
// consumer at all. So the whole Islands two-channel signal (fill 1.43:1 + outline 2.11:1) has
// to land in the fill, which is why every style sits above Islands' own fill ratio.
export const TAB_STYLES = {
  underline: { label: 'Pill', strip: 0, active: 1.45 },      // id kept; the Islands pill
  filled: { label: 'Filled', strip: 0, active: 1.92 },       // the loudest fill
  tinted: { label: 'Tinted bar', strip: 0.3, active: 1.45 }  // 30% accent in the strip itself
};
export const TAB_INACTIVE_SEPARATION = 1.24;

/* ---------------------------------------------------------------- states */
/**
 * Selection, hover, borders, rings and text, in the family's own hues.
 * Call after applyLayers; `style` is one of TAB_STYLES.
 */
export function applyStates(t, dark, style = 'underline') {
  const spec = TAB_STYLES[style];
  if (!spec) throw Error('Unknown tab style ' + style);
  const primary = t['--primary'], fg = t['--foreground'];
  const frame = t['--background'], rail = t['--worktree-sidebar'], files = t['--sidebar'];
  const editor = t['--editor-surface'], card = t['--card'], popover = t['--popover'];
  const ink = (color, surfaces, minimum) => readable(color, surfaces, dark, minimum);
  /**
   * The accent mixed into `base` until the painted fill reaches `target` contrast on it, while
   * `--foreground` still clears 4.6:1 on the fill. A dark theme whose editor surface is
   * already bright cannot take a brighter selection, so the accent is pulled toward the far
   * end of the ramp and the fill separates downward instead — same hue, opposite direction.
   */
  function tint(base, target, floor = 1.24, hue = primary, ink = fg) {
    for (let want = target; want >= floor - 1e-9; want -= 0.03) {
      const found = fill(base, want, hue, ink);
      if (found) return found;
    }
    throw Error('Cannot tint a ' + floor + ':1 state onto ' + base);
  }
  /** The weakest fill of `hue` on `base` that reaches `want`, or null if the ink cannot take it. */
  function fill(base, want, hue = primary, ink = fg) {
    const shades = [hue];
    for (const pull of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
      shades.push(mix(hue, dark ? '#000000' : '#FFFFFF', pull), mix(hue, dark ? '#FFFFFF' : '#000000', pull));
    }
    for (const shade of shades) {
      for (let i = 1; i <= 100; i++) {
        const candidate = mix(base, shade, i / 100);
        if (contrast(candidate, base) < want) continue;
        if (contrast(ink, candidate) >= 4.6) return candidate;
        break;                       // this shade tops out past what the ink can take
      }
    }
    return null;
  }
  /**
   * Two states on the same region that must stay `gap` apart: hover/selected versus current.
   * Islands rule 5 keeps them at one hue and separates them by how much of it there is, so the
   * stronger one is pushed as far as the ink allows before the weaker one is given up.
   */
  function pairApart(base, weakTarget, strongTarget, gap) {
    for (let weak = weakTarget; weak >= 1.22 - 1e-9; weak -= 0.02) {
      const low = fill(base, weak);
      if (!low) continue;
      for (let strong = strongTarget; strong > weak + 0.01; strong -= 0.03) {
        const high = fill(base, strong);
        if (high && contrast(high, low) >= gap) return [low, high];
      }
    }
    throw Error('Cannot separate a current row from hover on ' + base);
  }
  /** A shade of `base` away from the accent, for recessed states. */
  function recess(base, target) {
    for (const away of [dark ? '#000000' : '#FFFFFF', dark ? '#FFFFFF' : '#000000']) {
      for (let i = 1; i <= 255; i++) {
        const candidate = mix(base, away, i / 255);
        if (contrast(candidate, base) >= target) return candidate;
      }
    }
    throw Error('Cannot recess a state off ' + base);
  }

  t['--card-foreground'] = ink(fg, [card]);
  t['--popover-foreground'] = ink(fg, [popover]);
  const layers = [frame, editor, card, popover];
  const line = (base, surfaces, minimum = 1.55) => ink(mix(base, fg, 0.16), surfaces, minimum);
  t['--border'] = line(frame, layers);
  t['--input'] = line(frame, layers, 1.85);
  t['--floating-border'] = line(popover, layers, 2);
  t['--menu-separator'] = line(popover, [popover]);
  t['--split-divider'] = line(frame, [frame, editor, files, rail], 1.75);
  t['--split-divider-hover'] = ink(primary, [frame, editor, files, rail], 3);

  // Row selection: each region tints its own base, so the sidebar's selection and the global
  // one are never the same colour. Orca gives hover and selected one token per region, so the
  // separation we *can* make is between regions, and between selected and current.
  // Orca never paints --sidebar-accent at full strength on a row: the Explorer composites it
  // at 70% (resting) and 80% (hovered) in dark mode, and washes the foreground into it at 8/10%
  // in light mode. So the token has to sit above the ratio the row itself must reach.
  const strength = { '--': 1.42, '--sidebar-': 1.40, '--worktree-sidebar-': 1.40 };
  const base = { '--': popover, '--sidebar-': files, '--worktree-sidebar-': rail };
  const [railAccent, current] = pairApart(rail, strength['--worktree-sidebar-'], 1.90, 1.24);
  for (const prefix of ['--', '--sidebar-', '--worktree-sidebar-']) {
    const selectionFill = prefix === '--worktree-sidebar-' ? railAccent : tint(base[prefix], strength[prefix]);
    t[prefix + 'accent'] = selectionFill;
    t[prefix + 'accent-foreground'] = ink(fg, [selectionFill]);
    if (prefix !== '--') {
      t[prefix + 'border'] = line(base[prefix], [base[prefix], editor, frame]);
      t[prefix + 'ring'] = ink(primary, [base[prefix], selectionFill], 3);
    }
  }
  // The global accent lands on menus over the popover, and on rows over the frame, and must
  // not read as either the frame itself or the sidebar's own selection.
  const accentApart = c => contrast(c, t['--sidebar-accent']) >= 1.24 && contrast(c, frame) >= 1.24;
  if (!accentApart(t['--accent'])) {
    const options = [];
    for (let want = 1.2; want <= STATE_CEILING; want += 0.04) {
      const option = fill(popover, want);
      if (option) options.push(option);
    }
    // Still nothing? Walk the accent itself away from the frame, keeping the ink readable.
    for (let k = 1; k <= 100; k++) {
      for (const towards of ['#000000', '#FFFFFF']) {
        const option = mix(t['--accent'], towards, k / 100);
        if (contrast(option, popover) >= 1.2 && contrast(fg, option) >= 4.6) options.push(option);
      }
    }
    const chosen = options.find(accentApart);
    if (!chosen) throw Error('Cannot separate the global accent from the frame on ' + frame);
    t['--accent'] = chosen;
    t['--accent-foreground'] = ink(fg, [chosen]);
  }
  // The global accent also lands inside a selected Explorer row, which Orca composites from
  // --sidebar-accent and --sidebar at its own alphas.
  const accentRow = dark ? mix(files, t['--sidebar-accent'], 0.8) : mix(t['--sidebar-accent'], fg, 0.10);
  t['--accent-foreground'] = ink(t['--accent-foreground'], [t['--accent'], accentRow], 4.56);
  // The current workspace row: Islands rule 5, same hue as hover, more of it, plus the one
  // border Orca really does paint on a selected row.
  t['--worktree-sidebar-active'] = current;
  t['--worktree-sidebar-foreground'] = ink(fg, [rail, current]);
  t['--worktree-sidebar-active-border'] = ink(primary, [rail, current], 3);
  t['--worktree-sidebar-section-divider'] = t['--worktree-sidebar-border'];
  // The host badge is never derived well on a light flat palette; paint it.
  const badge = tint(rail, 1.35, 1.1);
  t['--host-badge'] = badge;
  t['--host-badge-foreground'] = ink(fg, [badge]);

  // Tabs. The strip is a layer: the tinted style pulls it toward the accent but it keeps its
  // plane, so layer.tab-bar-vs-frame and layer.tab-bar-vs-editor still hold.
  // The tinted style colours the strip without moving it off its plane: the accent goes in,
  // then the plane's own luminance goes back on, so the two tab-bar layer roles still hold.
  const strip = spec.strip
    ? atLuminance(mix(t['--tab-bar'], primary, spec.strip), luminance(t['--tab-bar']))
    : t['--tab-bar'];
  const active = tint(strip, spec.active);
  // The resting inactive pill is --tab-inactive (`.bg-pill-bg`), recessed away from the accent
  // so the accent-filled active pill still owns the strip; its hover is a 5% foreground wash.
  let inactive = recess(strip, TAB_INACTIVE_SEPARATION);
  // On a near-black flat surface there is nothing darker to recess into, so the resting pill
  // lands on the same side as the accent fill. Push them apart before the strip is committed.
  let activeFill = active;
  for (let want = spec.active; want <= STATE_CEILING && contrast(activeFill, inactive) < TAB_INACTIVE_SEPARATION; want += 0.05) {
    const stronger = fill(strip, want);
    if (stronger) activeFill = stronger;
  }
  for (let want = TAB_INACTIVE_SEPARATION; want <= 1.9 && contrast(activeFill, inactive) < TAB_INACTIVE_SEPARATION; want += 0.05) {
    inactive = recess(strip, want);
  }
  t['--tab-bar'] = strip;
  t['--tab-active'] = activeFill;
  t['--tab-inactive'] = inactive;
  t['--ring'] = ink(primary, [...layers, files, rail, activeFill, strip, inactive], 3);
  const unfocused = mix(mix(strip, '#000000', 0.04), activeFill, dark ? 0.30 : 0.35);
  const hover = mix(inactive, fg, 0.05);
  const labelBase = ink(fg, [strip, activeFill, inactive, hover]);
  let activeText;
  // Orca fades active labels in unfocused panes to 82% opacity.
  for (let i = 0; i <= 255; i++) {
    const label = mix(labelBase, dark ? '#FFFFFF' : '#000000', i / 255);
    if (contrast(mix(unfocused, label, 0.82), unfocused) >= 4.60) { activeText = label; break; }
  }
  if (!activeText) throw Error('Cannot keep unfocused tab text readable on ' + unfocused);
  t['--tab-active-foreground'] = activeText;
  // Some palettes supply a muted foreground brighter than the active label. Keep its hue while
  // dimming it toward the strip until the active label reads as the emphasised one, stopping
  // at the host's 4.5:1 floor on both the strip and the resting pill.
  const muted = ink(t['--muted-foreground'], [strip, inactive], 4.55);
  let dim = muted;
  for (let i = 1; i <= 255; i++) {
    const label = mix(muted, strip, i / 255);
    if (Math.min(contrast(label, strip), contrast(label, inactive)) < 4.52) break;
    dim = label;
    if (contrast(activeText, label) >= 1.25) break;
  }
  t['--tab-inactive-foreground'] = dim;
  delete t['--tab-active-indicator'];
  // 1.4.313 paints nothing from these; they are still contrast-checked, so leaving them in
  // only risks a cascade that drops a token we need.
  delete t['--sidebar-primary'];
  delete t['--sidebar-primary-foreground'];
}

/* ---------------------------------------------------------------- status hues */
// Orca derives the diff row tint from --diff-<side> at these alphas, the emphasis tint at
// these, and the chat diff text at 30% foreground into the hue, then requires 4.5:1 for each
// pair. It drops --diff-<side> itself when a derived tint fails, so the hue must satisfy all
// three at once.
const DIFF_TINT = {
  added: { background: { dark: 16, light: 13 }, emphasis: { dark: 20, light: 15 } },
  removed: { background: { dark: 18, light: 11 }, emphasis: { dark: 20, light: 15 } }
};
export const HUE_SEPARATION = 13;   // CIE76 dE; the contract's floor is 12
// Where each git status sits when the family's own hue is too close to its neighbour's. Taken
// from the status families both reference systems use: additions green, deletions red,
// modifications blue, renames violet, untracked orange, copies teal, ignored grey.
const GIT_ANCHOR = {
  added: 135, modified: 215, deleted: 5, renamed: 280, untracked: 30, copied: 175, ignored: 60
};
export const GIT_STATUSES = Object.keys(GIT_ANCHOR);

/**
 * Pull the seven git decorations apart until every pair clears HUE_SEPARATION, keeping each
 * one as close to the family's own hue as the separation allows. Orca also requires 3:1 on
 * --sidebar, so every candidate is lifted through `readable` before it is measured.
 */
export function separateGitHues(t, dark) {
  const sidebar = t['--sidebar'];
  const lift = color => readable(color, [sidebar], dark, 3);
  const placed = [];
  for (const status of GIT_STATUSES) {
    const own = t['--git-decoration-' + status];
    if (!own) continue;
    const clear = c => placed.every(p => deltaE(c, p) >= HUE_SEPARATION);
    // The family's own hue first; then pull it toward this status' anchor; then add chroma.
    const anchor = fromHsl([GIT_ANCHOR[status], ...toHsl(own).slice(1)]);
    let best = null;
    for (const boost of [0, 0.3, 0.6]) {
      for (let pull = 0; pull <= 100 && !best; pull += 5) {
        const candidate = lift(saturate(mix(own, anchor, pull / 100), boost));
        if (clear(candidate)) best = candidate;
      }
      if (best) break;
    }
    // Last resort: walk the whole wheel at a high chroma.
    for (let turn = 5; turn < 360 && !best; turn += 5) {
      const candidate = lift(saturate(rotate(anchor, turn), 0.6));
      if (clear(candidate)) best = candidate;
    }
    if (!best) throw Error('Cannot separate git status ' + status + ' from the others');
    t['--git-decoration-' + status] = best;
    placed.push(best);
  }
}

/**
 * Replace --diff-added / --diff-removed with the nearest hues whose *derived row tints* Orca
 * both keeps and a reader can tell apart by hue, and remove the explicit row tints: Orca
 * derives better ones than a theme can pin.
 */
export function separateDiffHues(t, dark) {
  const mode = dark ? 'dark' : 'light';
  const canvas = dark ? mix(t['--background'], t['--foreground'], 0.05) : t['--background'];
  const editor = t['--editor-surface'], fg = t['--foreground'];
  for (const side of ['added', 'removed']) {
    for (const kind of ['background', 'emphasis', 'gutter']) delete t[`--diff-${side}-${kind}`];
  }
  const row = (hue, side) => mix(editor, hue, DIFF_TINT[side].background[mode] / 100);
  const keeps = (hue, side) => {
    const tints = DIFF_TINT[side];
    const rows = ['background', 'emphasis'].every(kind => contrast(mix(editor, hue, tints[kind][mode] / 100), fg) >= 4.6);
    return rows && contrast(mix(canvas, hue, tints.background[mode] / 100), mix(hue, fg, 0.3)) >= 4.6;
  };
  const seeds = {
    added: t['--diff-added'] ?? t['--git-decoration-added'],
    removed: t['--diff-removed'] ?? t['--git-decoration-deleted']
  };
  if (!seeds.added || !seeds.removed) { delete t['--diff-added']; delete t['--diff-removed']; return; }
  // An 11-18% wash only shifts a surface when the hue carries chroma and sits far enough from
  // the editor in lightness, and Orca additionally checks the wash against the chat diff text
  // it derives from the same hue (30% foreground into it) over the chat canvas. So each side
  // is searched over hue, saturation and lightness, ordered by how far it strays from the
  // family's own colour, and the first pair whose painted rows clear the eye's floor wins.
  const shapes = (seed, degrees) => {
    const [seedHue, seedSat, seedLight] = toHsl(seed);
    const turn = ((degrees - seedHue + 540) % 360) - 180;   // shortest way to the anchor
    const out = [];
    for (const pull of [0, 0.25, 0.5, 0.75, 1]) {
      for (const sat of [seedSat, 0.4, 0.55, 0.7, 0.85, 1]) {
        for (let light = 0.2; light <= 0.901; light += 0.07) {
          out.push({
            candidate: fromHsl([seedHue + turn * pull, Math.max(seedSat, sat), light]),
            stray: pull + Math.abs(sat - seedSat) + Math.abs(light - seedLight)
          });
        }
      }
    }
    // Last resort, recorded as a forced change: some editor surfaces cannot carry a red wash
    // at all, because Orca checks the same hue again as chat diff text over the chat canvas.
    // Then the hue walks the wheel, taking the nearest one to its anchor that survives.
    for (let turn = 0; turn < 360; turn += 15) {
      for (const sat of [0.5, 0.75, 1]) {
        for (let light = 0.2; light <= 0.851; light += 0.1) {
          out.push({ candidate: fromHsl([degrees + turn, sat, light]), stray: 200 + Math.min(turn, 360 - turn) / 360 });
        }
      }
    }
    return out.sort((a, b) => a.stray - b.stray).map(x => x.candidate);
  };
  const viable = {
    added: shapes(seeds.added, GIT_ANCHOR.added).filter(c => keeps(c, 'added')),
    removed: shapes(seeds.removed, GIT_ANCHOR.deleted).filter(c => keeps(c, 'removed'))
  };
  for (const added of viable.added) {
    const addedRow = row(added, 'added');
    for (const removed of viable.removed) {
      if (deltaE(addedRow, row(removed, 'removed')) < HUE_SEPARATION) continue;
      t['--diff-added'] = added;
      t['--diff-removed'] = removed;
      return;
    }
  }
  // No hue pair survives both Orca's text rules and the reader's eye on this editor surface.
  delete t['--diff-added'];
  delete t['--diff-removed'];
}

/** Links must not read as body text: Orca forwards --text-link to Monaco and to chat. */
export function separateLink(t, dark) {
  const editor = t['--editor-surface'], fg = t['--foreground'];
  let link = readable(t['--text-link'] ?? t['--primary'], [editor], dark, 4.5);
  for (let boost = 0; boost <= 1 && deltaE(link, fg) < HUE_SEPARATION; boost += 0.05) {
    link = readable(saturate(t['--text-link'] ?? t['--primary'], boost), [editor], dark, 4.5);
  }
  if (deltaE(link, fg) < HUE_SEPARATION) {
    // A monochrome palette has no hue to lean on; borrow the status-blue anchor.
    const [, s, l] = toHsl(link);
    link = readable(fromHsl([GIT_ANCHOR.modified, Math.max(0.55, s), l]), [editor], dark, 4.5);
  }
  t['--text-link'] = link;
}

/** Editor selection: translucent so find matches show through, but still a visible fill. */
export function translucent(color, editor, fg) {
  for (let alpha = 204; alpha >= 51; alpha -= 8) {
    const painted = mix(editor, color, alpha / 255);
    if (contrast(painted, editor) < 1.24) continue;
    if ([1, 0.5].every(f => contrast(fg, mix(editor, color, f * alpha / 255)) >= 4.6)) {
      return color + alpha.toString(16).padStart(2, '0').toUpperCase();
    }
  }
  return null;
}

/** All three status repairs in the order their inputs settle. */
export function applyStatus(t, dark) {
  separateGitHues(t, dark);
  separateDiffHues(t, dark);
  separateLink(t, dark);
  const sel = translucent(mix(t['--editor-surface'], t['--primary'], 0.6), t['--editor-surface'], t['--foreground']);
  if (sel) t['--editor-selection'] = sel; else delete t['--editor-selection'];
}

/** Kept for callers that only repair the diff hues. */
export const repairDiff = separateDiffHues;
