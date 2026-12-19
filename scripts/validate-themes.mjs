import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'legacy-orca-plugin.json'), 'utf8'));
// Orca 1.4.244 document-theme renderer validates every one of these pairs.
export const textPairs = [
  ['background', 'foreground'], ['background', 'muted-foreground'],
  ['editor-surface', 'foreground'], ['editor-surface', 'muted-foreground'],
  ['card', 'card-foreground'], ['popover', 'popover-foreground'],
  ['primary', 'primary-foreground'], ['secondary', 'secondary-foreground'],
  ['muted', 'muted-foreground'], ['accent', 'accent-foreground'],
  ['sidebar', 'sidebar-foreground'], ['sidebar-accent', 'sidebar-accent-foreground'],
  ['host-badge', 'host-badge-foreground'],
  ['worktree-sidebar', 'worktree-sidebar-foreground'],
  ['worktree-sidebar-accent', 'worktree-sidebar-accent-foreground'],
  ['worktree-sidebar-active', 'worktree-sidebar-foreground'],
  ['tab-active', 'tab-active-foreground'], ['tab-inactive', 'tab-inactive-foreground'],
  ['tab-inactive', 'tab-active-foreground'], ['editor-surface', 'text-link']
];
// Orca 1.4.313 has exactly three rings; --tab-active-indicator is deprecated and has no consumer.
const rings = [['ring', 'background'], ['sidebar-ring', 'sidebar'], ['worktree-sidebar-ring', 'worktree-sidebar']];
// Tokens added for the JetBrains look (Orca plugin-theme-contrast-rules.ts); diff backgrounds only where a JetBrains scheme defines them.
const gitStatuses = ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored'];
export const jetbrainsTokens = ['floating-border', 'menu-separator', 'worktree-sidebar-section-divider', 'worktree-sidebar-active', 'worktree-sidebar-active-border', 'tab-bar', 'tab-active',
  'tab-active-foreground', 'tab-inactive', 'tab-inactive-foreground', 'split-divider',
  'split-divider-hover', 'text-link', 'host-badge', 'host-badge-foreground', ...gitStatuses.map(s => `git-decoration-${s}`)].map(k => `--${k}`);
// Orca derives diff colors from the git decorations when a theme omits the hue, which is what
// happens where no hue survives the row and chat tints Orca derives from it (see repairDiff).
const optionalTokens = ['--diff-added', '--diff-removed', '--diff-added-background', '--diff-removed-background', '--editor-selection'];
export const tokens = ['background', 'editor-surface', 'foreground', 'card', 'card-foreground',
  'popover', 'popover-foreground', 'primary', 'primary-foreground', 'secondary',
  'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground',
  'border', 'input', 'ring', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5',
  'sidebar', 'sidebar-foreground', 'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring',
  'worktree-sidebar', 'worktree-sidebar-foreground', 'worktree-sidebar-accent',
  'worktree-sidebar-accent-foreground', 'worktree-sidebar-border', 'worktree-sidebar-ring'].map(k => `--${k}`);
const ansi = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite'];
export function rgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
export function luminance(hex) {
  return rgb(hex).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) {
  const [l, h] = [luminance(a), luminance(b)].sort((a, b) => a - b);
  return (h + 0.05) / (l + 0.05);
}
export function load(relative) {
  const absolute = path.resolve(root, relative);
  if (!absolute.startsWith(root)) throw new Error(`Path escapes the plugin: ${relative}`);
  return JSON.parse(fs.readFileSync(absolute, 'utf8'));
}
let failures = 0;
function check(ok, message) { if (!ok) { console.error(`FAIL ${message}`); failures++; } }
check(manifest.publisher === 'im-adarsh' && manifest.id === 'jetbrains-themes', 'Plugin identity must remain stable');
const apps = manifest.contributes.themes;
const terminals = manifest.contributes.terminalThemes;
check(apps.length === terminals.length && apps.length >= 6, 'Every app theme needs a terminal pair');
// Preserve editor identities while outer chrome uses a related structural shade.
const anchors = {
  'jetbrains-dark': ['dark', '#1E1F22', '#1E1F22'],
  'jetbrains-light': ['light', '#FFFFFF', '#FFFFFF'],
  'classic-dark': ['dark', '#2B2B2B', '#2B2B2B'],
  'classic-light': ['light', '#FFFFFF', '#FFFFFF'],
  'islands-dark': ['dark', '#191A1C', '#191A1C'],
  'islands-light': ['light', '#FFFFFF', '#FFFFFF'],
  'high-contrast': ['dark', '#000000', '#000000']
};
for (const [id, [base, background, editor]] of Object.entries(anchors)) {
  const entry = apps.find(e => e.id === id);
  check(!!entry, `${id}: required JetBrains family variant`);
  if (entry) {
    const app = load(entry.path);
    check(app.base === base && app.tokens['--editor-surface'] === editor,
      `${id}: preserve family editor surface and mode`);
  }
}
check(new Set([...apps, ...terminals].map(v => v.id)).size === apps.length + terminals.length, 'Theme IDs must be unique');
for (const entry of apps) {
  const app = load(entry.path), t = app.tokens;
  const partner = terminals.find(v => v.id === `${entry.id}-terminal`);
  check(!!partner, `${entry.label}: matching terminal registration`);
  if (!partner) continue;
  const terminal = load(partner.path);
  check(app.base === terminal.mode && entry.label === partner.label, `${entry.label}: matching labels and modes`);
  const expected = [...tokens, ...jetbrainsTokens];
  check(expected.every(k => k in t) && Object.keys(t).every(k => expected.includes(k) || optionalTokens.includes(k)),
    `${entry.label}: the 37 base tokens plus the JetBrains chrome tokens`);
  for (const [k, v] of Object.entries(t)) check(k === '--editor-selection' ? /^#[0-9a-f]{8}$/i.test(v) : /^#[0-9a-f]{6}$/i.test(v),
    `${entry.label}: ${k} must be ${k === '--editor-selection' ? 'translucent' : 'opaque'} hex`);
  const sel = t['--editor-selection'];
  const alpha = sel ? parseInt(sel.slice(7), 16) / 255 : 0;
  check(!sel || alpha < 1, `${entry.label}: editor selection must stay translucent for find matches`);
  for (const f of sel ? [1, 0.5] : []) {
    const painted = '#' + rgb(t['--editor-surface']).map((v, i) => Math.round(v + (rgb(sel)[i] - v) * alpha * f).toString(16).padStart(2, '0')).join('');
    check(contrast(painted, t['--foreground']) >= 4.5, `${entry.label}: selected text readable at ${f * 100}% selection opacity`);
  }
  for (const s of gitStatuses) check(contrast(t[`--git-decoration-${s}`], t['--sidebar']) >= 3, `${entry.label}: ${s} file status visible on the explorer`);
  for (const k of ['--diff-added-background', '--diff-removed-background']) if (k in t) check(contrast(t[k], t['--foreground']) >= 4.5, `${entry.label}: text readable on ${k}`);
  check(Array.isArray(app.tokenColors) && app.tokenColors.length > 0, `${entry.label}: JetBrains-style code colors`);
  for (const rule of app.tokenColors ?? []) {
    check(typeof rule.scope === 'string' && Object.keys(rule.settings).every(k => ['foreground', 'fontStyle'].includes(k)), `${entry.label}: tokenColors shape`);
    check(contrast(rule.settings.foreground, t['--editor-surface']) >= 3, `${entry.label}: ${rule.scope} kept by Orca (3:1 on the editor)`);
  }
  check(fs.statSync(path.join(root, entry.path)).size <= 16 * 1024, `${entry.label}: theme file within Orca's 16 KiB limit`);
  for (const [bg, fg] of textPairs) {
    const ratio = contrast(t[`--${bg}`], t[`--${fg}`]);
    check(ratio >= 4.5, `${entry.label}: ${bg}/${fg} ${ratio.toFixed(2)} < 4.5 (Orca would drop tokens)`);
  }
  for (const [ring, bg] of rings) check(contrast(t[`--${ring}`], t[`--${bg}`]) >= 2, `${entry.label}: ${ring} visibility`);
  const surfaces = ['background', 'editor-surface', 'card', 'popover', 'sidebar', 'worktree-sidebar'];
  for (const key of surfaces) {
    const value = t[`--${key}`];
    check(contrast(value, t['--foreground']) >= 4.5, `${entry.label}: ${key} text contrast`);
    check(contrast(value, t['--muted-foreground']) >= 4.5, `${entry.label}: ${key} muted text contrast`);
    // docs/design/state-contract.md: one 1.22:1 step per plane, and at most three steps, so
    // the planes read as planes without the window drifting off the mode. Islands' own
    // guideline is ~1.7:1 for three layers; Orca measures nine layer pairs at 1.2:1 each,
    // which needs a fourth plane, hence 2.05.
    const spread = contrast(value, t['--editor-surface']);
    check(spread <= 2.05, `${entry.label}: ${key} is ${spread.toFixed(2)}:1 off the editor, past the contract's 2.05:1 stack`);
  }
  const sorted = surfaces.map(k => t[`--${k}`]).sort((a, b) => luminance(a) - luminance(b));
  check(new Set(sorted).size >= 2, `${entry.label}: needs layered surfaces`);
  check(contrast(sorted[0], sorted.at(-1)) <= 2.6, `${entry.label}: excessive difference between app surfaces`);
  const c = terminal.terminal;
  check(c.background === t['--editor-surface'], `${entry.label}: terminal and editor must share a surface`);
  check(contrast(c.background, c.foreground) >= 4.5, `${entry.label}: terminal text contrast`);
  check(contrast(c.cursor, c.cursorAccent) >= 4.5, `${entry.label}: block cursor text contrast`);
  check(contrast(c.selectionBackground, c.selectionForeground) >= 4.5, `${entry.label}: terminal selection contrast`);
  for (const key of ['background', 'foreground', 'cursor', 'cursorAccent', 'selectionBackground', 'selectionForeground', ...ansi]) {
    check(/^#[0-9a-f]{6}$/i.test(c[key]), `${entry.label}: missing or invalid terminal ${key}`);
  }
  console.log(`Checked ${entry.label}`);
}
const marketplace = load('orca-marketplace.json');
check(marketplace.owner === manifest.publisher, 'Marketplace publisher must match plugin');
const themeListing = marketplace.plugins.find(entry => entry.id === `${manifest.publisher}.${manifest.id}`);
check(Boolean(themeListing), 'Marketplace must point to this collection');
const publishedVersion = themeListing?.source.ref?.match(/^v(\d+)\.(\d+)\.(\d+)$/);
check(!!publishedVersion, 'Marketplace release ref must be versioned');
if (publishedVersion) {
  const current = manifest.version.split('.').map(Number);
  const published = publishedVersion.slice(1).map(Number);
  const difference = current.map((v,i) => v-published[i]).find(v => v !== 0) ?? 0;
  check(difference >= 0, 'Local package must not be older than its published listing');
}
check(themeListing?.source.url === 'https://github.com/im-adarsh/orca.git', 'Public plugin download must work without SSH credentials');
const panel = fs.readFileSync(path.join(root, 'setup/index.html'), 'utf8');
const embedded = panel.match(/<script id="palettes" type="application\/json">([\s\S]*?)<\/script>/);
check(!!embedded, 'Panel needs embedded palette data');
if (embedded) {
  const palettes = JSON.parse(embedded[1]);
  check(palettes.length === apps.length, 'Preview needs all theme choices');
  for (const entry of apps) {
    const preview = palettes.find(p => p.id === entry.id);
    check(!!preview && JSON.stringify(preview.tokens) === JSON.stringify(load(entry.path).tokens), `${entry.label}: preview must use actual app colors`);
    const partner = terminals.find(v => v.id === `${entry.id}-terminal`);
    check(!!preview && JSON.stringify(preview.terminal) === JSON.stringify(load(partner.path).terminal), `${entry.label}: preview must use actual terminal colors`);
  }
}
check(!panel.includes('__PALETTES__') && !panel.includes('__PRESET__'), 'No unresolved setup placeholders');
check(!/<script[^>]+src=/i.test(panel), 'Setup panel must not load remote scripts');
const profile = load('presets/goland-style.json');
check(profile.terminal.backgroundOpacity === 1 && profile.terminal.activePaneOpacity === 1 && profile.terminal.inactivePaneOpacity === 1, 'Preset must prevent translucent and dimmed panes');
check(profile.terminal.separateLightTheme === true && profile.appearance.leftSidebarAppearance === 'Default', 'Preset must prevent mixed terminal modes and sidebar tint');

// Fonts are user settings no plugin API can write, so the panel, README and setup guide must
// quote exactly what the preset holds; a drifting value is a setup instruction that misleads.
const FONT_PLUGIN_FAMILY = /^(Inter|JetBrains Mono) \(im-adarsh\.jetbrains-themes\)$/;
check(FONT_PLUGIN_FAMILY.test(profile.appearance.ideFont), 'IDE font must name a bundled family exactly, with no prose');
check(FONT_PLUGIN_FAMILY.test(profile.editor.fontFamily) && FONT_PLUGIN_FAMILY.test(profile.terminal.fontFamily), 'Editor and terminal fonts must name a bundled family exactly');
check(profile.editor.ligatures === false && profile.terminal.ligatures === false, 'JetBrains ships ligatures off');
const fontValues = [
  profile.appearance.ideFont,
  profile.editor.fontFamily,
  String(profile.editor.fontSize),
  String(profile.editor.lineHeight),
  String(profile.terminal.fontSize),
  String(profile.terminal.lineHeight)
];
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const guide = fs.readFileSync(path.join(root, 'docs/goland-setup.md'), 'utf8');
for (const value of fontValues) {
  check(readme.includes(value), `README must quote the font value ${value}`);
  check(guide.includes(value), `Setup guide must quote the font value ${value}`);
}
// The panel renders its rows from the embedded preset, so the embedded copy must be the real one.
const presetScript = panel.match(/<script id="preset-data" type="application\/json">([\s\S]*?)<\/script>/);
check(!!presetScript, 'Panel needs embedded preset data');
if (presetScript) {
  const embeddedProfile = JSON.parse(presetScript[1]);
  check(JSON.stringify(embeddedProfile.appearance) === JSON.stringify(profile.appearance)
    && JSON.stringify(embeddedProfile.editor) === JSON.stringify(profile.editor)
    && JSON.stringify(embeddedProfile.terminal) === JSON.stringify(profile.terminal),
    'Panel font rows must come from the current preset');
}
check(panel.includes("host.has('editor.readTypography')"), 'Panel must guard the typography read for older hosts');
check(!/host\.call\(['"](?:settings|appearance)\./.test(panel), 'Panel must not pretend to write host settings');

// Exercise the panel's one piece of real logic: Orca reports line height in pixels (0 while it
// leaves the spacing automatic) and a weight keyword, so the Now column has to convert both.
const observedSource = panel.match(/function observedFont\(key,typography\)\{[\s\S]*?\n\}/);
check(!!observedSource, 'Panel must define observedFont');
if (observedSource) {
  const observedFont = new Function(`${observedSource[0]}\nreturn observedFont`)();
  const typography = {fontFamily: 'JetBrains Mono (im-adarsh.jetbrains-themes)', fontSize: 13, fontWeight: 'normal', lineHeight: 15.6, fontLigatures: false};
  check(observedFont('fontFamily', typography) === typography.fontFamily, 'observedFont reports the family as Orca gives it');
  check(observedFont('fontWeight', typography) === '400', 'observedFont reads the normal keyword as 400');
  check(observedFont('fontWeight', {...typography, fontWeight: '500'}) === '500', 'observedFont passes a numeric weight through');
  check(observedFont('lineHeight', typography) === '1.2', 'observedFont turns a pixel line height into a ratio');
  check(observedFont('lineHeight', {...typography, lineHeight: 0}) === 'auto', 'observedFont reports automatic line spacing as auto');
  check(observedFont('fontLigatures', typography) === 'Off', 'observedFont reports ligatures as On or Off');
  check(observedFont('terminalFontSize', typography) === null, 'observedFont reports a value Orca never gives a plugin as unknown');
}

if (failures) { console.error(`${failures} validation failures`); process.exitCode = 1; }
else console.log(`${apps.length} theme pairs passed every renderer contrast and surface consistency check.`);
