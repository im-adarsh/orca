// The state contract: what every theme must paint, and how it is measured.
//
// This is the measuring half of docs/design/state-contract.md. The painting half lives in
// theme-color.mjs (applyLayers / applyStates), which every generator calls, so a role can
// only be satisfied one way across all 504 themes.
//
// Method, lifted from the installed Orca so it cannot drift from what Orca paints:
//   * the 79-token strict parser:  shared/plugins/artifacts/plugin-theme-artifact.js
//   * contrast rules, ring list, border list and the CSS fallback table ("derived"):
//     renderer/assets/use-reduce-visual-effects-*.js, sliced out and evaluated in a vm.
// Extraction tries the known minifier layouts in turn and then checks the *contract* it got
// (the exact ring pairs and border list), so a renamed bundle keeps working and a real
// change to Orca's rules still fails closed.
//
// Evidence: docs/design/evidence-index.md.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const DEFAULT_APP = '/Applications/Orca.app';
const outOf = app => path.join(app, 'Contents/Resources/app.asar.unpacked/out');

/* ---------------------------------------------------------------- host contract */
// [startMark, endMark, rules, rings, borders, derived]; newest layout first.
const PROFILES = [
  ['var G=(e,t,n)=>({light:{tint:e,percent:t},dark:{tint:e,percent:n}}),jn={', ',J={codecs:', 'In', 'Ln', 'Rn', 'Mn'],
  ['var ht=4.5', 'var W={codecs:', 'vt', 'yt', 'bt', 'St']
];
// Orca's ten border tokens and three rings. These are the contract, not the bundle layout:
// if the extraction yields anything else, Orca really did change and we must stop.
export const BORDER_TOKENS = ['--border', '--floating-border', '--menu-separator', '--input',
  '--sidebar-border', '--worktree-sidebar-border', '--worktree-sidebar-section-divider',
  '--worktree-sidebar-active-border', '--split-divider', '--split-divider-hover'];
export const RING_PAIRS = [['--ring', '--background'], ['--sidebar-ring', '--sidebar'],
  ['--worktree-sidebar-ring', '--worktree-sidebar']];

export function hostContract(app = DEFAULT_APP) {
  const out = outOf(app);
  const assets = path.join(out, 'renderer/assets');
  const file = fs.readdirSync(assets).find(n => /^(?:use-reduce-visual-effects|document-theme)-.*\.js$/.test(n));
  assert(file, 'Renderer layout changed; review the contrast-rule extraction');
  const source = fs.readFileSync(path.join(assets, file), 'utf8');
  const tried = [];
  for (const [startMark, endMark, rules, rings, borders, derived] of PROFILES) {
    const start = source.indexOf(startMark);
    const end = start < 0 ? -1 : source.indexOf(endMark, start);
    if (start < 0 || end <= start) { tried.push(startMark.slice(0, 24)); continue; }
    const ctx = vm.createContext({});
    try {
      vm.runInContext(source.slice(start, end) +
        `;globalThis.contract={rules:${rules},rings:${rings},borders:${borders},derived:${derived}};`,
        ctx, { timeout: 2000 });
    } catch { tried.push(startMark.slice(0, 24) + ' (threw)'); continue; }
    const c = ctx.contract;
    // Fail closed on a real contract change, not on a minifier rename.
    assert(c.rules.length > 30, `Extracted only ${c.rules.length} contrast rules; review the extraction`);
    // The vm realm has its own Array prototype, so compare values, not shapes.
    assert.equal([...c.borders].join(' '), BORDER_TOKENS.join(' '), 'Orca changed its border-token list; review the state contract');
    assert.equal([...c.rings].map(p => [...p].join(':')).join(' '), RING_PAIRS.map(p => p.join(':')).join(' '), 'Orca changed its focus-ring list; review the state contract');
    assert.equal(typeof c.derived, 'function', 'Fallback table is not a function; review the extraction');
    return { ...c, asset: file, out };
  }
  throw new Error('Renderer contrast rules moved; review the extraction (tried: ' + tried.join(' | ') + ')');
}

export function hostArtifact(app = DEFAULT_APP) {
  const out = outOf(app);
  const artifact = require(path.join(out, 'shared/plugins/artifacts/plugin-theme-artifact.js'));
  const terminal = require(path.join(out, 'shared/plugins/artifacts/plugin-terminal-theme-artifact.js'));
  return {
    ...artifact,
    parsePluginTerminalThemeArtifact: terminal.parsePluginTerminalThemeArtifact,
    version: JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8')).version
  };
}

/* ---------------------------------------------------------------- colour math */
export const probe = value => {
  if (typeof value !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return null;
  let h = value.slice(1);
  if (h.length <= 4) h = h.split('').map(c => c + c).join('');
  if (h.length === 6) h += 'ff';
  return [0, 2, 4, 6].map((i, j) => parseInt(h.slice(i, i + 2), 16) / (j === 3 ? 255 : 1));
};
export const blend = (top, bottom, percent) => [0, 1, 2, 3].map(i => bottom[i] + (top[i] - bottom[i]) * percent / 100);
export const over = (top, bottom) => {
  const a = top[3] + bottom[3] * (1 - top[3]);
  return a === 0 ? [0, 0, 0, 0] : [0, 1, 2].map(i => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat(a);
};
const channel = v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export const relative = c => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
export const ratio = (a, b) => { const x = relative(a), y = relative(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// CIE76 dE on sRGB -> Lab (D65). Luminance contrast cannot see a hue difference, so the
// status pairs that differ by hue (added vs removed, added vs copied) are judged on dE too.
const toLab = c => {
  const [r, g, b] = [0, 1, 2].map(i => channel(c[i]));
  const [x, y, z] = [r * 0.4124 + g * 0.3576 + b * 0.1805, r * 0.2126 + g * 0.7152 + b * 0.0722, r * 0.0193 + g * 0.1192 + b * 0.9505];
  const f = (v, w) => { const t = v / w; return t > 216 / 24389 ? Math.cbrt(t) : (841 / 108) * t + 4 / 29; };
  const [fx, fy, fz] = [f(x, 0.95047), f(y, 1), f(z, 1.08883)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
export const deltaE = (a, b) => { const p = toLab(a), q = toLab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
export const hexOf = c => c ? '#' + c.slice(0, 3).map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()
  + (c[3] < 1 ? Math.round(c[3] * 255).toString(16).padStart(2, '0').toUpperCase() : '') : null;

/* ---------------------------------------------------------------- Orca's token filter */
/** The live token map after Orca's contrast filter, plus a resolver over the fallback table. */
export function paintedTheme(contract, tokens, mode) {
  const { rules, rings, borders, derived, required } = contract;
  const live = new Map();
  for (const [key, value] of Object.entries(tokens)) {
    const parsed = probe(value);
    if (parsed && !(borders.includes(key) && parsed[3] < 0.05)) live.set(key, parsed);
  }
  const make = () => {
    const seen = new Set();
    const resolve = key => {
      const explicit = live.get(key);
      if (explicit) return explicit;
      if (seen.has(key)) return null;            // the table is acyclic, but be safe
      seen.add(key);
      try {
        const spec = derived(key, mode);
        if (!spec) return null;
        if (Array.isArray(spec)) return spec.map(resolve).find(Boolean) ?? null;
        if ('tint' in spec) {
          const tint = resolve(spec.tint);
          if (!tint) return null;
          if (!spec.into) return [tint[0], tint[1], tint[2], tint[3] * spec.percent / 100];
          const into = resolve(spec.into);
          return into ? blend(tint, into, spec.percent) : null;
        }
        const fg = resolve('--foreground'), into = resolve(spec.into ?? '--background');
        return fg && into ? blend(fg, into, spec.mixForeground) : null;
      } finally { seen.delete(key); }
    };
    return resolve;
  };
  const stackWith = resolve => spec => (typeof spec === 'string' ? [spec] : spec ?? []).reduceRight((acc, key) => {
    const value = resolve(key);
    return value && acc?.[3] === 1 ? over(value, acc) : value;
  }, null);
  const drop = (...keys) => keys.map(k => live.delete(k)).some(Boolean);
  const supplied = key => tokens[key] !== undefined && !probe(tokens[key]);
  for (let again = true; again;) {
    again = false;
    const resolve = make(), stack = stackWith(resolve);
    for (const rule of rules) {
      const dropped = rule.surfaceSource && tokens[rule.surface] === undefined ? [...rule.dropped, rule.surfaceSource] : rule.dropped;
      if (!dropped.some(k => live.has(k))) continue;
      const text = resolve(rule.text), base = resolve(rule.surface), under = stack(rule.over);
      const painted = base && under?.[3] === 1 ? over(base, under) : base;
      const min = rule.noWorseThanOver && under?.[3] === 1 && text?.[3] === 1 ? Math.min(rule.min, ratio(under, text)) : rule.min;
      if (!painted || !text) {
        if (required.has(rule.surface) && required.has(rule.text) && [rule.surface, rule.text].some(supplied)) again = drop(...dropped) || again;
      } else if (painted[3] < 1 || text[3] < 1 || ratio(painted, text) < min) again = drop(...dropped) || again;
    }
    for (const [ring, bg] of rings) {
      const value = live.get(ring);
      if (!value) continue;
      const base = resolve(bg);
      if (base && ratio(over(value, base), base) < 2) again = drop(ring) || again;
    }
  }
  return { live, resolve: make(), stack: stackWith(make()) };
}

/* ---------------------------------------------------------------- role catalogue */
// A role is what a pixel pair has to do on screen. `under` is the surface stack a translucent
// value is painted over, topmost first; the ratio is measured against under[0] unless
// `against` names something else.
export const GIT = ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored'];
const CATALOGUE = [
  // --- layers: does this surface read as its own plane? ---
  ['layer.editor-vs-frame', 'separation', '--editor-surface', ['--background']],
  ['layer.sidebar-vs-frame', 'separation', '--sidebar', ['--background']],
  ['layer.sidebar-vs-editor', 'separation', '--sidebar', ['--editor-surface']],
  ['layer.worktree-sidebar-vs-frame', 'separation', '--worktree-sidebar', ['--background']],
  ['layer.card-vs-frame', 'separation', '--card', ['--background']],
  ['layer.popover-vs-card', 'separation', '--popover', ['--card']],
  ['layer.popover-vs-frame', 'separation', '--popover', ['--background']],
  ['layer.tab-bar-vs-frame', 'separation', '--tab-bar', ['--background']],
  ['layer.tab-bar-vs-editor', 'separation', '--tab-bar', ['--editor-surface']],
  // --- selection ---
  ['sel.tab-active-vs-tab-bar', 'selection', '--tab-active', ['--tab-bar']],
  ['sel.tab-inactive-vs-tab-bar', 'selection', '--tab-inactive', ['--tab-bar']],
  ['sel.tab-inactive-vs-tab-active', 'selection', '--tab-inactive', ['--tab-bar'], ['--tab-active', '--tab-bar']],
  ['sel.accent-vs-popover', 'selection', '--accent', ['--popover']],
  ['sel.accent-vs-frame', 'selection', '--accent', ['--background']],
  ['sel.sidebar-accent-vs-sidebar', 'selection', '--sidebar-accent', ['--sidebar']],
  ['sel.worktree-accent-vs-worktree', 'selection', '--worktree-sidebar-accent', ['--worktree-sidebar']],
  ['sel.worktree-active-vs-worktree', 'selection', '--worktree-sidebar-active', ['--worktree-sidebar']],
  ['sel.worktree-active-vs-accent', 'selection', '--worktree-sidebar-active', ['--worktree-sidebar'], ['--worktree-sidebar-accent', '--worktree-sidebar']],
  ['sel.sidebar-accent-vs-accent', 'selection', '--sidebar-accent', ['--sidebar'], ['--accent', '--popover']],
  ['sel.editor-selection-vs-editor', 'selection', '--editor-selection', ['--editor-surface']],
  // --- focus rings ---
  ['focus.ring-vs-frame', 'ring', '--ring', ['--background']],
  ['focus.ring-vs-card', 'ring', '--ring', ['--card']],
  ['focus.ring-vs-editor', 'ring', '--ring', ['--editor-surface']],
  ['focus.ring-vs-popover', 'ring', '--ring', ['--popover']],
  ['focus.ring-vs-tab-active', 'ring', '--ring', ['--tab-active', '--tab-bar']],
  ['focus.sidebar-ring-vs-sidebar', 'ring', '--sidebar-ring', ['--sidebar']],
  ['focus.worktree-ring-vs-worktree', 'ring', '--worktree-sidebar-ring', ['--worktree-sidebar']],
  // --- borders and dividers ---
  ['border.border-vs-frame', 'border', '--border', ['--background']],
  ['border.border-vs-card', 'border', '--border', ['--card']],
  ['border.input-vs-frame', 'border', '--input', ['--background']],
  ['border.floating-vs-popover', 'border', '--floating-border', ['--popover']],
  ['border.menu-separator-vs-popover', 'border', '--menu-separator', ['--popover']],
  ['border.split-divider-vs-frame', 'border', '--split-divider', ['--background']],
  ['border.split-divider-hover-vs-divider', 'border', '--split-divider-hover', ['--background'], ['--split-divider', '--background']],
  ['border.sidebar-border-vs-sidebar', 'border', '--sidebar-border', ['--sidebar']],
  ['border.worktree-border-vs-worktree', 'border', '--worktree-sidebar-border', ['--worktree-sidebar']],
  ['border.worktree-section-divider', 'border', '--worktree-sidebar-section-divider', ['--worktree-sidebar']],
  ['border.worktree-active-border', 'border', '--worktree-sidebar-active-border', ['--worktree-sidebar-active', '--worktree-sidebar']],
  // --- text tiers ---
  ['text.fg-on-frame', 'text', '--foreground', ['--background']],
  ['text.muted-on-frame', 'text', '--muted-foreground', ['--background']],
  ['text.fg-on-editor', 'text', '--foreground', ['--editor-surface']],
  ['text.muted-on-editor', 'text', '--muted-foreground', ['--editor-surface']],
  ['text.fg-on-card', 'text', '--card-foreground', ['--card']],
  ['text.muted-on-card', 'text', '--muted-foreground', ['--card']],
  ['text.fg-on-popover', 'text', '--popover-foreground', ['--popover']],
  ['text.muted-on-popover', 'text', '--muted-foreground', ['--popover']],
  ['text.fg-on-sidebar', 'text', '--sidebar-foreground', ['--sidebar']],
  ['text.muted-on-sidebar', 'text', '--muted-foreground', ['--sidebar']],
  ['text.fg-on-worktree', 'text', '--worktree-sidebar-foreground', ['--worktree-sidebar']],
  ['text.fg-on-worktree-active', 'text', '--worktree-sidebar-foreground', ['--worktree-sidebar-active', '--worktree-sidebar']],
  ['text.tab-active-fg', 'text', '--tab-active-foreground', ['--tab-active', '--tab-bar']],
  ['text.tab-inactive-fg', 'text', '--tab-inactive-foreground', ['--tab-inactive', '--tab-bar']],
  ['text.accent-fg-on-accent', 'text', '--accent-foreground', ['--accent', '--popover']],
  ['text.sidebar-accent-fg', 'text', '--sidebar-accent-foreground', ['--sidebar-accent', '--sidebar']],
  ['text.worktree-accent-fg', 'text', '--worktree-sidebar-accent-foreground', ['--worktree-sidebar-accent', '--worktree-sidebar']],
  ['text.fg-on-editor-selection', 'text', '--foreground', ['--editor-selection', '--editor-surface']],
  ['text.primary-fg', 'text', '--primary-foreground', ['--primary']],
  ['text.secondary-fg', 'text', '--secondary-foreground', ['--secondary']],
  ['text.host-badge-fg', 'text', '--host-badge-foreground', ['--host-badge', '--worktree-sidebar']],
  // --- status ---
  ['status.link-on-editor', 'status', '--text-link', ['--editor-surface']],
  ['status.link-vs-foreground', 'hue', '--text-link', ['--editor-surface'], ['--foreground']],
  ...GIT.map(s => [`status.git-${s}`, 'status', `--git-decoration-${s}`, ['--sidebar']]),
  ['status.diff-added-row', 'status', '--diff-added-background', ['--editor-surface']],
  ['status.diff-removed-row', 'status', '--diff-removed-background', ['--editor-surface']],
  ['status.diff-added-vs-removed', 'hue', '--diff-added-background', ['--editor-surface'], ['--diff-removed-background', '--editor-surface']],
  ['status.diff-added-gutter', 'status', '--diff-added-gutter', ['--editor-surface']],
  ['status.diff-removed-gutter', 'status', '--diff-removed-gutter', ['--editor-surface']],
  ['status.diff-added-emphasis', 'status', '--diff-added-emphasis', ['--diff-added-background', '--editor-surface']]
];
// Every git decoration against every other: the family only works if the seven stay apart.
for (let i = 0; i < GIT.length; i++) for (let j = i + 1; j < GIT.length; j++) {
  CATALOGUE.push([`hue.git-${GIT[i]}-vs-${GIT[j]}`, 'hue', `--git-decoration-${GIT[i]}`, ['--sidebar'], [`--git-decoration-${GIT[j]}`, '--sidebar']]);
}
export const ROLES = CATALOGUE.map(([role, kind, token, under, against]) => ({ role, kind, token, under, against: against ?? under }));

// Where the visible/invisible line sits for each kind of role, and where "prominent" starts.
export const THRESHOLDS = {
  separation: { absent: 1.03, weak: 1.2 },
  selection: { absent: 1.03, weak: 1.2 },
  ring: { absent: 1.1, weak: 2.0 },
  border: { absent: 1.02, weak: 1.1 },
  text: { absent: 3.0, weak: 4.5 },
  status: { absent: 1.2, weak: 3.0 },
  // dE, not a ratio: 2.3 is one just-noticeable difference, 10 reads as a different colour.
  hue: { absent: 5, weak: 12 }
};
export const classify = (kind, r) => {
  const t = THRESHOLDS[kind];
  return r < t.absent ? 'absent' : r < t.weak ? 'weak' : 'prominent';
};

// Roles Orca cannot paint, whatever a theme does. Listed here so the gate never passes them
// silently; docs/design/state-contract.md explains each one.
export const UNREACHABLE = {
  'status.diff-added-gutter': 'Orca derives the gutter tint at a fixed 26/30% of --diff-added and contrast-checks nothing; the derived tint cannot reach 3:1 on any editor surface.',
  'status.diff-removed-gutter': 'Same fixed 22/32% derivation for --diff-removed.',
  'status.diff-added-row': 'The row tint is a fixed 13/16% wash of --diff-added over the editor; 3:1 is unreachable without failing the 4.5:1 text rule Orca applies to the same tint.',
  'status.diff-removed-row': 'Same, at 11/18%.',
  'status.diff-added-emphasis': 'The emphasis tint is 15/20% over the row tint, so it is always a smaller step than the row itself.'
};
// Layer separation is the one place a family's identity may override the contract: the herdr
// families are flat by design (sidebar, panes, tab strip and editor share one surface) and the
// task keeps them that way. Their selection, border, focus, text and status roles are NOT exempt.
export const FLAT_EXEMPT_ROLES = ROLES.filter(r => r.kind === 'separation').map(r => r.role);

/* ---------------------------------------------------------------- the Monaco cliff */
// The editor bridge returns null and reverts the whole editor to stock vs/vs-dark when the
// editor surface is translucent, fails 4.5:1 with --foreground, or lands under 3:1 against any
// of these five hardcoded reference syntax colours.
export const MONACO_REFERENCE = {
  light: ['#008000', '#a31515', '#0000ff', '#008080', '#098658'],
  dark: ['#608b4e', '#ce9178', '#569cd6', '#3dc9b0', '#b5cea8']
};
/** Returns the reasons the editor theme would revert to stock, or [] when it survives. */
export function monacoCliff(tokens, base) {
  const reasons = [];
  const editor = probe(tokens['--editor-surface'] ?? tokens['--background']);
  const fg = probe(tokens['--foreground']);
  if (!editor) return ['--editor-surface and --background are both unpaintable'];
  if (editor[3] < 1) reasons.push('editor surface is translucent');
  if (!fg) reasons.push('--foreground is unpaintable');
  else if (ratio(editor, fg) < 4.5) reasons.push(`--foreground on the editor surface is ${ratio(editor, fg).toFixed(2)}:1, under 4.5:1`);
  for (const reference of MONACO_REFERENCE[base]) {
    const r = ratio(editor, probe(reference));
    if (r < 3) reasons.push(`reference syntax colour ${reference} is ${r.toFixed(2)}:1 on the editor surface, under 3:1`);
  }
  return reasons;
}

/* ---------------------------------------------------------------- measure */
/**
 * `tokens` is what Orca's parser hands the renderer (it fills --floating-border and
 * --menu-separator itself). `source` is what the theme file declares, so "set" means the
 * theme chose the colour rather than inheriting Orca's.
 */
export function measure(contract, theme, source) {
  const { live, resolve, stack } = paintedTheme(contract, theme.tokens, theme.base);
  const roles = {};
  for (const { role, kind, token, under, against } of ROLES) {
    const common = {
      set: source[token] !== undefined,
      hostFilled: source[token] === undefined && theme.tokens[token] !== undefined,
      dropped: theme.tokens[token] !== undefined && !live.has(token)
    };
    const value = resolve(token);
    const bed = stack(under);
    const againstPainted = against === under ? bed : stack(against);
    if (!value || !againstPainted) { roles[role] = { ratio: null, class: 'unpainted', ...common }; continue; }
    const painted = bed?.[3] === 1 ? over(value, bed) : value;
    // A still-translucent value over nothing opaque cannot be measured honestly.
    if (painted[3] < 1 || againstPainted[3] < 1) { roles[role] = { ratio: null, class: 'translucent', ...common }; continue; }
    const r = ratio(painted, againstPainted), e = deltaE(painted, againstPainted);
    roles[role] = {
      ratio: Math.round(r * 1000) / 1000,
      deltaE: Math.round(e * 10) / 10,
      class: classify(kind, kind === 'hue' ? e : r),
      ...common,
      color: hexOf(painted)
    };
  }
  return { roles, live, dropped: Object.keys(source).filter(k => !live.has(k) && probe(source[k])) };
}
export const metricOf = (kind, v) => (kind === 'hue' ? v.deltaE : v.ratio) ?? null;
