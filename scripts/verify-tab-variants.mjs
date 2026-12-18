// Checks every plugin that ships app themes against the contrast rules, limits and strict
// parser of the installed Orca. The rules, ring list, border list and derived-token table are
// read out of the installed renderer bundle itself, so this fails closed when Orca changes them.
//
// The host contract, the colour maths and Orca's token filter all come from
// scripts/state-contract.mjs, which reads them out of the installed renderer and fails closed
// only when Orca's own rules change. Evidence: docs/design/evidence-index.md.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { PLUGIN_IDS, NOTICE_FILES, LICENSE } from './variant-packages.mjs';
import { hostContract, hostArtifact, paintedTheme, probe, ratio, relative as luminanceOf, blend, DEFAULT_APP }
  from './state-contract.mjs';
import { TAB_STYLES as TABS, TAB_INACTIVE_SEPARATION, STATE_CEILING } from './theme-color.mjs';

const root = path.resolve(import.meta.dirname, '..');
const app = process.argv[2] || DEFAULT_APP;
const out = path.join(app, 'Contents/Resources/app.asar.unpacked/out');
const MAX_THEMES_PER_PLUGIN = 64, MAX_THEME_BYTES = 16 * 1024;
const PLUGINS = ['plugins/goland-style', 'plugins/herdr-style', ...PLUGIN_IDS.map(id => 'plugins/' + id)];

const hosted = fs.existsSync(out);
if (!hosted) console.error('NOTE: no installed Orca at ' + app + '; checking states and limits without the host parser or renderer rules.');

const contract = hosted ? { ...hostContract(app), required: new Set(hostArtifact(app).PLUGIN_APP_THEME_REQUIRED_TOKENS) } : null;
const artifact = hosted ? hostArtifact(app) : null;
const parsePluginAppThemeArtifact = artifact?.parsePluginAppThemeArtifact;
const parsePluginTerminalThemeArtifact = artifact?.parsePluginTerminalThemeArtifact;
const allowed = new Set(artifact?.PLUGIN_APP_THEME_TOKENS ?? []);

/** Which tokens Orca would keep from this theme, through its own filter. */
const kept = (tokens, mode) => new Set(paintedTheme(contract, tokens, mode).live.keys());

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
// Verify the shipped result of the role engine independently of theme-color.mjs and of the
// installed app. Orca 1.4.313 checks the three tab label pairs and the three rings; it has no
// floor at all for the fills, which is why the contract supplies one.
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
  /** A fill in the family's own accent, separated from its region but never louder than the contract allows. */
  function tint(key, surface, minimum, ceiling = STATE_CEILING + 0.05) {
    contrast(key, minimum, surface);
    fail(ratio(color(key), color(surface)) <= ceiling, `${id}: --${key} too strong for ${style}`);
  }

  const frame = 'background', editor = 'editor-surface', files = 'sidebar', rail = 'worktree-sidebar';
  const layers = [frame, editor, 'card', 'popover'];
  const panes = [frame, editor, files, rail];
  const flat = ['card', 'popover', files, rail].every(k => tokens['--' + k] === tokens['--' + frame])
    && tokens['--' + frame] === tokens['--' + editor];
  fail((luminanceOf(color('foreground')) > luminanceOf(color(frame))) === (base === 'dark'), `${id}: wrong foreground polarity`);
  // Layers. A flat family declares one plane and keeps it; everything else steps.
  if (flat) {
    fail(['card', 'popover', files, rail, 'tab-bar'].every(k => ratio(color(k), color(frame)) < 1.03),
      `${id}: a flat family must keep one plane`);
  } else {
    for (const [a, b] of [[editor, frame], [files, frame], [files, editor], [rail, frame], ['card', frame],
      ['popover', 'card'], ['popover', frame], ['tab-bar', frame], ['tab-bar', editor]]) {
      const step = ratio(color(a), color(b));
      fail(step >= 1.2, `${id}: layer --${a} on --${b} is ${step.toFixed(3)}, expected >= 1.2`);
    }
    for (const key of layers.concat(files, rail, 'tab-bar')) {
      const spread = ratio(color(key), color(editor));
      fail(spread <= 2.05, `${id}: --${key} is ${spread.toFixed(2)}:1 off the editor, past the contract's stack`);
    }
  }
  contrast('popover-foreground', 4.5, 'popover');
  contrast('card-foreground', 4.5, 'card');
  contrast('border', 1.55, ...layers);
  contrast('input', 1.85, ...layers);
  contrast('floating-border', 2, ...layers);
  contrast('menu-separator', 1.55, 'popover');
  contrast('split-divider', 1.75, ...panes);
  contrast('split-divider-hover', 3, ...panes);
  contrast('split-divider-hover', 1.5, 'split-divider');
  contrast('ring', 3, ...layers, files, rail);
  contrast('host-badge-foreground', 4.5, 'host-badge');

  for (const region of [frame, files, rail]) {
    const prefix = region === frame ? '' : region + '-';
    // The global accent is measured over the popover, the region accents over their own region.
    tint(prefix + 'accent', region === frame ? 'popover' : region, 1.2);
    contrast(prefix + 'accent-foreground', 4.5, prefix + 'accent');
    contrast(prefix + 'foreground', 4.5, region);
    if (region !== frame) {
      contrast(prefix + 'border', 1.55, region, editor, frame);
      contrast(prefix + 'ring', 3, region, prefix + 'accent');
    }
  }
  fail(ratio(color('accent'), color('sidebar-accent')) >= 1.2, `${id}: menu selection must differ from row selection`);
  fail(ratio(color('accent'), color(frame)) >= 1.2, `${id}: menu selection must differ from the frame`);
  tint('worktree-sidebar-active', rail, 1.2);
  fail(ratio(color('worktree-sidebar-active'), color('worktree-sidebar-accent')) >= 1.2,
    `${id}: the current workspace row must differ from hover`);
  contrast('worktree-sidebar-foreground', 4.5, 'worktree-sidebar-active');
  contrast('worktree-sidebar-active-border', 1.1, 'worktree-sidebar-active');
  contrast('worktree-sidebar-section-divider', 1.55, rail);

  // Tabs: a fill-only pill. --tab-active-indicator is gone, so --tab-active carries it all.
  fail(!('--tab-active-indicator' in tokens), `${id}: --tab-active-indicator paints nothing on 1.4.313`);
  fail(!('--sidebar-primary' in tokens) && !('--sidebar-primary-foreground' in tokens), `${id}: --sidebar-primary paints nothing`);
  // The Tinted bar style colours the strip without moving it off its plane, so a layered family
  // keeps its 1.2:1 step and a flat family keeps its single plane.
  if (style === 'tinted') fail(ratio(color('tab-bar'), color(frame)) >= (flat ? 0 : 1.2), `${id}: the tinted strip must keep its plane`);
  tint('tab-active', 'tab-bar', TABS[style].active - 0.25);
  tint('tab-inactive', 'tab-bar', TAB_INACTIVE_SEPARATION - 0.04);
  fail(ratio(color('tab-active'), color('tab-inactive')) >= TAB_INACTIVE_SEPARATION - 0.04,
    `${id}: the active pill must differ from the resting pill`);
  contrast('tab-inactive-foreground', 4.5, 'tab-inactive', 'tab-bar');
  contrast('tab-active-foreground', 4.5, 'tab-active', 'tab-inactive');
  // Orca 1.4.313 composites the hovered pill, the unfocused-group pill and the selected row.
  const dark = base === 'dark', strip = color('tab-bar'), active = color('tab-active');
  const unfocused = blend(active, blend(probe('#000000'), strip, 4), dark ? 30 : 35);
  const hover = blend(color('foreground'), color('tab-inactive'), 5);
  const text = color('tab-active-foreground');
  fail(ratio(text, hover) >= 4.5, id + ': hovered tab label');
  fail(ratio(blend(text, unfocused, 82), unfocused) >= 4.5, id + ': unfocused tab label');
  contrast('ring', 3, 'tab-active', 'tab-bar');
  for (const hovered of [false, true]) {
    const row = dark ? blend(color('sidebar-accent'), color(files), hovered ? 80 : 70)
      : blend(color('foreground'), color('sidebar-accent'), hovered ? 10 : 8);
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
