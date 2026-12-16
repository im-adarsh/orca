// Checks every plugin that ships app themes against the contrast rules, limits and strict
// parser of the installed Orca. The rules, ring list, border list and derived-token table are
// read out of the installed renderer bundle itself, so this fails closed when Orca changes them.
//
// REA on the shipped 1.4.312 artifact located them (see docs/rea/islands-variants.json):
//   renderer/assets/use-reduce-visual-effects-DSFnzv0d.js  contrast rules + derived tokens
//   shared/plugins/artifacts/plugin-theme-artifact.js       the 79-token strict parser
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { PLUGIN_IDS, NOTICE_FILES, LICENSE } from './variant-packages.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
const app = process.argv[2] || '/Applications/Orca.app';
const out = path.join(app, 'Contents/Resources/app.asar.unpacked/out');
const MAX_THEMES_PER_PLUGIN = 64, MAX_THEME_BYTES = 16 * 1024;
const PLUGINS = ['plugins/goland-style', 'plugins/herdr-style', ...PLUGIN_IDS.map(id => 'plugins/' + id)];

const hosted = fs.existsSync(out);
if (!hosted) console.error('NOTE: no installed Orca at ' + app + '; checking states and limits without the host parser or renderer rules.');

/** The contrast contract, lifted verbatim out of the installed renderer. */
function hostContract() {
  const assets = path.join(out, 'renderer/assets');
  const file = fs.readdirSync(assets).find(n => /^(?:use-reduce-visual-effects|document-theme)-.*\.js$/.test(n));
  assert(file, 'Renderer layout changed; review the contrast-rule extraction');
  const source = fs.readFileSync(path.join(assets, file), 'utf8');
  const start = source.indexOf('var ht=4.5'), end = source.indexOf('var W={codecs:', start);
  assert(start >= 0 && end > start, 'Renderer contrast rules moved; review the extraction');
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end) + ';globalThis.contract={rules:vt,rings:yt,borders:bt,derived:St};', context, { timeout: 2000 });
  const contract = context.contract;
  assert(contract.rules.length > 30 && contract.rings.length === 3 && contract.borders.length >= 10, 'Extracted contrast contract looks wrong');
  return contract;
}

const { rules, rings, borders, derived } = hosted ? hostContract() : {};
const artifact = hosted ? require(path.join(out, 'shared/plugins/artifacts/plugin-theme-artifact.js')) : null;
const parsePluginAppThemeArtifact = artifact?.parsePluginAppThemeArtifact;
const parsePluginTerminalThemeArtifact = hosted ? require(path.join(out, 'shared/plugins/artifacts/plugin-terminal-theme-artifact.js')).parsePluginTerminalThemeArtifact : null;
const allowed = new Set(artifact?.PLUGIN_APP_THEME_TOKENS ?? []), required = new Set(artifact?.PLUGIN_APP_THEME_REQUIRED_TOKENS ?? []);

const probe = value => {
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return null;
  let h = value.slice(1);
  if (h.length <= 4) h = h.split('').map(c => c + c).join('');
  if (h.length === 6) h += 'ff';
  return [0, 2, 4, 6].map((i, j) => parseInt(h.slice(i, i + 2), 16) / (j === 3 ? 255 : 1));
};
const blend = (top, bottom, percent) => [0, 1, 2, 3].map(i => bottom[i] + (top[i] - bottom[i]) * percent / 100);
const over = (top, bottom) => {
  const a = top[3] + bottom[3] * (1 - top[3]);
  return a === 0 ? [0, 0, 0, 0] : [0, 1, 2].map(i => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a).concat(a);
};
const channel = v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const relative = c => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const ratio = (a, b) => { const x = relative(a), y = relative(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** Port of the renderer's token filter: which tokens Orca would keep from this theme. */
function kept(tokens, mode) {
  const live = new Map();
  for (const [key, value] of Object.entries(tokens)) {
    const parsed = probe(value);
    if (parsed && !(borders.includes(key) && parsed[3] < 0.05)) live.set(key, parsed);
  }
  const resolve = key => {
    const explicit = live.get(key);
    if (explicit) return explicit;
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
  };
  const stack = (spec) => (typeof spec === 'string' ? [spec] : spec ?? []).reduceRight((acc, key) => {
    const value = resolve(key);
    return value && acc?.[3] === 1 ? over(value, acc) : value;
  }, null);
  const drop = (...keys) => keys.map(k => live.delete(k)).some(Boolean);
  const supplied = key => tokens[key] !== undefined && !probe(tokens[key]);
  for (let again = true; again;) {
    again = false;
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
  return new Set(live.keys());
}

/** The committed variants must be exactly what the generator produces, every time. */
function treeDigest(dirs) {
  const hash = crypto.createHash('sha256');
  for (const dir of dirs.sort()) {
    const walk = folder => {
      for (const item of fs.readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const file = path.join(folder, item.name);
        if (item.isDirectory()) walk(file); else hash.update(path.relative(root, file)).update(fs.readFileSync(file));
      }
    };
    walk(path.join(root, dir));
  }
  return hash.digest('hex');
}
const variantDirs = PLUGINS.filter(p => p.includes('im-themes-'));
const committed = treeDigest(variantDirs);
execFileSync(process.execPath, [path.join(import.meta.dirname, 'generate-tab-variants.mjs')], { stdio: 'pipe' });
assert.equal(treeDigest(variantDirs), committed, 'Regenerating the variants changed them: commit generated output, never hand edits');

let failures = 0, checked = 0;
const fail = (ok, message) => { if (!ok) { console.error('FAIL ' + message); failures++; } };
// Verify the shipped result of applyStates independently of theme-color.mjs and
// the installed app. The renderer checks the three label pairs documented in
// docs/rea/islands-variants.json, but has no floor for the indicator or fills.
const families = new Set();
const cells = new Set();
function checkStates(id, { base, tokens }, style) {
  const color = key => {
    const value = probe(tokens['--' + key]);
    assert(value?.[3] === 1, `${id}: expected opaque --${key}`);
    return value;
  };
  function contrast(key, minimum, ...surfaces) {
    for (const surface of surfaces) {
      const actual = ratio(color(key), color(surface));
      fail(actual >= minimum, `${id}: --${key} on --${surface} is ${actual.toFixed(4)}, expected >= ${minimum}`);
    }
  }
  // Allow channel rounding while requiring fills to follow the family's accent.
  function tint(key, surface, minimum, ceiling) {
    contrast(key, minimum, surface);
    const fill = color(key), from = color(surface), to = color('primary');
    fail(ratio(fill, from) < ceiling, `${id}: --${key} too strong for ${style}`);
    fail(fill.every((v, i) => v >= Math.min(from[i], to[i]) && v <= Math.max(from[i], to[i])),
      `${id}: --${key} outside --${surface} to --primary range`);
  }

  const frame = 'background', editor = 'editor-surface', files = 'sidebar', rail = 'worktree-sidebar';
  const layers = [frame, editor, 'card', 'popover'];
  const panes = [frame, editor, files, rail];
  fail((relative(color('foreground')) > relative(color(frame))) === (base === 'dark'), `${id}: wrong foreground polarity`);
  contrast('popover', 1.12, frame);
  contrast('popover-foreground', 4.5, 'popover');
  contrast('border', 1.55, ...layers);
  contrast('input', 1.85, ...layers);
  contrast('floating-border', 2, ...layers);
  contrast('menu-separator', 1.55, 'popover');
  contrast('split-divider', 1.75, ...panes);
  contrast('split-divider-hover', 3, ...panes);
  contrast('split-divider-hover', 1.5, 'split-divider');
  contrast('ring', 3, ...layers, files, rail);

  for (const region of [frame, files, rail]) {
    const prefix = region === frame ? '' : region + '-';
    if (region === frame && base === 'dark') contrast('accent', 1.45, frame);
    else tint(prefix + 'accent', region, 1.45, 1.65);
    contrast(prefix + 'accent-foreground', 4.5, prefix + 'accent');
    contrast(prefix + 'foreground', 4.5, region);
    if (region !== frame) {
      contrast(prefix + 'border', 1.55, region, editor, frame);
      contrast(prefix + 'ring', 3, region, prefix + 'accent');
    }
  }
  tint('worktree-sidebar-active', rail, 1.65, 2);
  contrast('worktree-sidebar-foreground', 4.5, 'worktree-sidebar-active');
  contrast('worktree-sidebar-active-border', 3, rail, 'worktree-sidebar-active');
  contrast('worktree-sidebar-section-divider', 1.55, rail);

  if (style === 'tinted') tint('tab-bar', frame, 1.12, 1.30);
  else assert.deepEqual(color('tab-bar'), color(frame), `${id}: unexpected strip tint`);
  assert.deepEqual(color('tab-inactive'), color('tab-bar'), `${id}: inactive fill must match strip`);
  if (style === 'filled') tint('tab-active', 'tab-bar', 1.68, 2);
  else tint('tab-active', 'tab-bar', 1.30, 1.68);
  contrast('tab-inactive-foreground', 4.5, 'tab-inactive');
  contrast('tab-active-foreground', 4.5, 'tab-active', 'tab-inactive');
  contrast('tab-active-foreground', 1.25, 'tab-inactive-foreground');
  contrast('tab-active-indicator', 3, 'tab-active', 'tab-bar');
  // Orca 1.4.312 uses composites, including for unfocused split tabs.
  const dark = base === 'dark', strip = color('tab-bar'), active = color('tab-active');
  const unfocused = blend(active, strip, dark ? 30 : 35);
  const hover = blend(color('foreground'), strip, dark ? 6 : 5);
  const text = color('tab-active-foreground');
  fail(ratio(text, hover) >= 4.5, id + ': hovered tab label');
  fail(ratio(blend(text, unfocused, 82), unfocused) >= 4.5, id + ': unfocused tab label');
  contrast('ring', 3, 'tab-active', 'tab-bar');
  for (const hovered of [false, true]) {
    const row = dark ? blend(color('accent'), color(files), hovered ? 80 : 70)
      : blend(color('foreground'), color('accent'), hovered ? 10 : 8);
    fail(ratio(color('accent-foreground'), row) >= 4.5, id + ': selected Explorer text');
    fail(ratio(row, color(files)) >= 1.20, id + ': selected Explorer fill');
  }
}

for (const relative of PLUGINS) {
  const dir = path.join(root, relative);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'orca-plugin.json'), 'utf8'));
  const themes = manifest.contributes.themes, terminals = manifest.contributes.terminalThemes;
  fail(themes.length <= MAX_THEMES_PER_PLUGIN, `${relative}: ${themes.length} app themes exceeds Orca's ${MAX_THEMES_PER_PLUGIN} per plugin`);
  fail(terminals.length <= MAX_THEMES_PER_PLUGIN, `${relative}: ${terminals.length} terminal themes exceeds Orca's ${MAX_THEMES_PER_PLUGIN} per plugin`);
  fail(themes.length === terminals.length, `${relative}: every app theme needs a terminal theme`);
  fail(new Set(themes.map(t => t.id)).size === themes.length, `${relative}: duplicate theme ids`);
  if (relative.includes('im-themes-')) {
    // A variant package must be self-contained for licensing, whichever of the nine you install.
    fail(manifest.license === LICENSE, `${relative}: license must cover the Apache-2.0 sources it derives from`);
    for (const notice of NOTICE_FILES) {
      const copy = path.join(dir, notice);
      if (!fs.existsSync(copy)) { fail(false, `${relative}: missing ${notice}`); continue; }
      const original = path.join(root, notice === 'THIRD_PARTY_THEMES.md' ? 'THIRD_PARTY_THEMES.md' : notice);
      // The acknowledgement file is written for the package; the notices themselves must be verbatim.
      if (notice === 'THIRD_PARTY_THEMES.md') {
        const text = fs.readFileSync(copy, 'utf8');
        for (const source of ['herdr', 'intellij-community', '@shikijs/themes']) {
          fail(text.includes(source), `${relative}: THIRD_PARTY_THEMES.md must name ${source}`);
        }
      } else {
        fail(fs.readFileSync(copy).equals(fs.readFileSync(original)), `${relative}: ${notice} is not a byte-identical copy of the root notice`);
      }
    }
  }
  for (const entry of themes) {
    fail(/^im-/.test(entry.title), `${entry.id}: title must carry the im- prefix`);
    const file = path.join(dir, entry.path);
    fail(fs.statSync(file).size <= MAX_THEME_BYTES, `${entry.id}: over Orca's 16 KiB theme file limit`);
    const raw = fs.readFileSync(file, 'utf8');
    const source = JSON.parse(raw);
    // Native underline cells live in the two original packages.
    const variant = relative.match(/^plugins\/im-themes-(underline|filled|tinted)-(dark|light|paper)$/);
    const style = variant?.[1] ?? 'underline', mode = variant?.[2] ?? source.base;
    const suffix = `-${style}-${mode}`;
    if (variant) {
      fail(entry.id.endsWith(suffix), `${entry.id}: expected ${suffix} suffix`);
      fail(source.base === (mode === 'dark' ? 'dark' : 'light'), `${entry.id}: wrong base for ${mode}`);
      cells.add(entry.id);
    } else {
      families.add(entry.id);
      cells.add(entry.id + suffix);
    }
    checkStates(entry.id, source, style);
    fail(['dark', 'light'].includes(source.base) && Array.isArray(source.tokenColors) && source.tokenColors.length > 0, `${entry.id}: theme shape`);
    const partner = terminals.find(t => t.id === entry.id + '-terminal');
    fail(!!partner, `${entry.id}: missing terminal pair`);
    const terminalRaw = partner && fs.readFileSync(path.join(dir, partner.path), 'utf8');
    if (hosted) {
      const theme = parsePluginAppThemeArtifact(raw);
      fail(!!theme, `${entry.id}: installed Orca's strict parser rejected the theme`);
      if (!theme) continue;
      const missing = Object.keys(source.tokens).filter(k => !(k in theme.tokens));
      fail(missing.length === 0, `${entry.id}: strict parse dropped ${missing.join(', ')}`);
      fail(Object.keys(source.tokens).every(k => allowed.has(k)), `${entry.id}: unknown token for this Orca`);
      fail((theme.tokenColors ?? []).length === source.tokenColors.length, `${entry.id}: strict parse dropped tokenColors rules`);
      const lost = Object.keys(theme.tokens).filter(k => !kept(theme.tokens, theme.base).has(k));
      fail(lost.length === 0, `${entry.id}: Orca's contrast rules would drop ${lost.join(', ')}`);
      for (const rule of theme.tokenColors ?? []) {
        fail(ratio(probe(rule.settings.foreground), probe(theme.tokens['--editor-surface'])) >= 3, `${entry.id}: code color ${rule.scope} under 3:1 on the editor`);
      }
      if (partner) {
        const terminal = parsePluginTerminalThemeArtifact(terminalRaw);
        fail(!!terminal, `${entry.id}: installed Orca rejected the terminal theme`);
        fail(terminal?.mode === theme.base, `${entry.id}: terminal mode must match the app theme`);
        fail(terminal?.terminal.background.toLowerCase() === theme.tokens['--editor-surface'].toLowerCase(), `${entry.id}: terminal must share the editor surface`);
        for (const [a, b] of [['background', 'foreground'], ['cursor', 'cursorAccent'], ['selectionBackground', 'selectionForeground']]) {
          fail(ratio(probe(terminal.terminal[a]), probe(terminal.terminal[b])) >= 4.5, `${entry.id}: terminal ${b} on ${a}`);
        }
      }
    } else if (partner) {
      const terminal = JSON.parse(terminalRaw);
      fail(terminal.mode === source.base && terminal.terminal.background === source.tokens['--editor-surface'], `${entry.id}: terminal pair must match mode and editor surface`);
    }
    checked++;
  }
  console.log(`${relative}: ${themes.length} themes`);
}
fail(families.size === 56 && cells.size === 504 && checked === cells.size, 'Expected 56 families with nine unique states each');
for (const family of families) for (const style of ['underline', 'filled', 'tinted']) for (const mode of ['dark', 'light', 'paper']) {
  const cell = `${family}-${style}-${mode}`;
  fail(cells.has(cell), `Missing ${cell}`);
}
if (failures) { console.error(`${failures} failures`); process.exit(1); }
console.log(hosted
  ? `PASS: installed Orca ${JSON.parse(fs.readFileSync(path.join(out, 'package.json'), 'utf8')).version ?? ''} keeps every token and tokenColors rule of all ${checked} app themes across ${PLUGINS.length} plugins.`
  : `PASS: ${checked} app themes across ${PLUGINS.length} plugins are within Orca's limits; install Orca to check its parse and contrast rules.`);
