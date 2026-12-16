// Shared color math for the tab-style/mode variant generator and its verifier.
// Same formulas as generate-popular-themes.mjs and generate-herdr-themes.mjs so a
// family's variants stay consistent with the theme they are derived from.
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const hex = v => '#' + v.map(n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('').toUpperCase();
export function mix(a, b, amount) { const x = rgb(a), y = rgb(b); return hex(x.map((n, i) => n + (y[i] - n) * amount)); }
export function luminance(h) {
  return rgb(h).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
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
/** Translucent so find matches show through; Orca also checks 4.5:1 text at half opacity. */
export function translucent(color, editor, fg) {
  for (let alpha = 153; alpha >= 51; alpha -= 13) {
    if ([1, 0.5].every(f => contrast(fg, mix(editor, color, f * alpha / 255)) >= 4.6)) return color + alpha.toString(16).padStart(2, '0').toUpperCase();
  }
  return null;
}
/**
 * Move a color onto another mode's anchor while keeping the hue it leans toward.
 * The deviation from its own grey is what makes a theme's surface recognisable.
 */
export function retarget(color, anchor, keep) {
  const [r, g, b] = rgb(color), grey = (r + g + b) / 3, [ar, ag, ab] = rgb(anchor);
  return hex([ar + (r - grey) * keep, ag + (g - grey) * keep, ab + (b - grey) * keep]);
}
// Keep the accent hue but control the contrast of the painted fill, not the
// mixing percentage. A fixed alpha looks very different on Paper and Dark.
export function applyStates(t, dark, style = 'underline') {
  const primary = t['--primary'], fg = t['--foreground'];
  const frame = t['--background'], rail = t['--worktree-sidebar'], files = t['--sidebar'];
  const editor = t['--editor-surface'];
  const ink = (color, surfaces, minimum) => readable(color, surfaces, dark, minimum);
  function tint(base, target) {
    for (let i = 1; i <= 100; i++) {
      const candidate = mix(base, primary, i / 100);
      if (contrast(candidate, base) >= target) return candidate;
    }
    throw Error('Insufficient accent contrast on ' + base);
  }

  // A quiet frame, a raised popover and a stronger edge for floating UI.
  const popover = ink(t['--popover'], [frame], 1.12);
  t['--popover'] = popover;
  t['--popover-foreground'] = ink(fg, [popover]);
  const line = (base, surfaces, minimum = 1.55) => ink(mix(base, fg, 0.16), surfaces, minimum);
  const layers = [frame, editor, t['--card'], popover];
  t['--border'] = line(frame, layers);
  t['--input'] = line(frame, layers, 1.85);
  t['--floating-border'] = line(popover, layers, 2);
  t['--menu-separator'] = line(popover, [popover]);
  t['--split-divider'] = line(frame, [frame, editor, files, rail], 1.75);
  t['--split-divider-hover'] = ink(primary, [frame, editor, files, rail], 3);

  for (const [prefix, base] of [['--', frame], ['--sidebar-', files], ['--worktree-sidebar-', rail]]) {
    const selected = tint(base, 1.45);
    t[prefix + 'accent'] = selected;
    t[prefix + 'accent-foreground'] = ink(fg, [selected]);
    if (prefix !== '--') {
      t[prefix + 'border'] = line(base, [base, editor, frame]);
      t[prefix + 'ring'] = ink(primary, [base, selected], 3);
    }
  }
  // Explorer uses generic accent, diluted over the sidebar in dark mode.
  // Light mode adds foreground on top, strongest on a hovered selection.
  const explorer = dark ? tint(files, 1.38) : t['--accent'];
  if (dark && contrast(explorer, frame) > contrast(t['--accent'], frame)) t['--accent'] = explorer;
  const accent = t['--accent'];
  const selectedRow = dark ? mix(files, accent, 0.8) : mix(accent, fg, 0.10);
  t['--accent-foreground'] = ink(fg, [accent, selectedRow], 4.56);
  const current = tint(rail, 1.65);
  t['--worktree-sidebar-active'] = current;
  t['--worktree-sidebar-foreground'] = ink(fg, [rail, current]);
  t['--worktree-sidebar-active-border'] = ink(primary, [rail, current], 3);
  t['--worktree-sidebar-section-divider'] = t['--worktree-sidebar-border'];

  const strip = style === 'tinted' ? tint(frame, 1.12) : frame;
  const active = tint(strip, style === 'filled' ? 1.68 : 1.30);
  t['--tab-bar'] = t['--tab-inactive'] = strip;
  t['--tab-active'] = active;
  t['--ring'] = ink(primary, [...layers, files, rail, active, strip], 3);
  const unfocused = mix(strip, active, dark ? 0.30 : 0.35);
  const hover = mix(strip, fg, dark ? 0.06 : 0.05);
  const labelBase = ink(fg, [strip, active, hover]);
  let activeText;
  // Orca fades active labels in unfocused panes to 82% opacity.
  for (let i = 0; i <= 255; i++) {
    const label = mix(labelBase, dark ? '#FFFFFF' : '#000000', i / 255);
    if (contrast(mix(unfocused, label, 0.82), unfocused) >= 4.60) {
      activeText = label;
      break;
    }
  }
  // Some palettes supply a muted foreground brighter than the active label.
  // Keep its hue while reducing emphasis, with headroom above the host floor.
  if (!activeText) throw Error('Cannot keep unfocused tab text readable on ' + unfocused);
  t['--tab-active-foreground'] = activeText;
  const muted = ink(t['--muted-foreground'], [strip], 4.55);
  for (let i = 0; i <= 255; i++) {
    const label = mix(muted, strip, i / 255);
    if (contrast(label, strip) < 4.5) throw Error('Cannot separate tab labels on ' + strip);
    if (contrast(activeText, strip) >= 1.25 * contrast(label, strip)) {
      t['--tab-inactive-foreground'] = label;
      break;
    }
  }
  t['--tab-active-indicator'] = ink(primary, [active, strip], 3);
}

// Orca derives the diff row tint from --diff-<side> at these alphas, the emphasis tint at these,
// and the chat diff text at 30% foreground into the hue, then requires 4.5:1 for each pair.
// It drops --diff-<side> itself when a derived tint fails, so the hue has to satisfy all three.
const DIFF_TINT = {
  added: { background: { dark: 16, light: 13 }, emphasis: { dark: 20, light: 15 } },
  removed: { background: { dark: 18, light: 11 }, emphasis: { dark: 20, light: 15 } }
};
/**
 * Replace --diff-added / --diff-removed with the nearest hue Orca keeps, dropping the token when
 * no hue works so Orca derives the diff colors from the theme's git decorations instead.
 * Also removes the explicit row tints: Orca derives better ones than a theme can pin.
 */
export function repairDiff(tokens, dark) {
  const mode = dark ? 'dark' : 'light';
  const canvas = dark ? mix(tokens['--background'], tokens['--foreground'], 0.05) : tokens['--background'];
  const editor = tokens['--editor-surface'], fg = tokens['--foreground'];
  for (const side of ['added', 'removed']) {
    for (const kind of ['background', 'emphasis', 'gutter']) delete tokens[`--diff-${side}-${kind}`];
    if (!tokens['--diff-' + side]) continue;
    const tints = DIFF_TINT[side];
    let fixed = null;
    for (let i = 0; i <= 255 && !fixed; i++) {
      const hue = mix(tokens['--diff-' + side], dark ? '#FFFFFF' : '#000000', i / 255);
      const rows = ['background', 'emphasis'].every(kind => contrast(mix(editor, hue, tints[kind][mode] / 100), fg) >= 4.6);
      if (rows && contrast(mix(canvas, hue, tints.background[mode] / 100), mix(hue, fg, 0.3)) >= 4.6) fixed = hue;
    }
    if (fixed) tokens['--diff-' + side] = fixed; else delete tokens['--diff-' + side];
  }
}
