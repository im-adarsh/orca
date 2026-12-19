// The symmetry gate: every role in docs/design/state-contract.md must classify as prominent
// in every shipped app theme, in every family, mode, tab style and package. Plus the Monaco
// cliff check, so no theme can silently revert the editor to stock vs/vs-dark.
//
// Usage: node scripts/verify-state-contract.mjs [/Applications/Orca.app] [--report]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  DEFAULT_APP, hostContract, hostArtifact, measure, monacoCliff, metricOf,
  ROLES, UNREACHABLE, FLAT_EXEMPT_ROLES, probe, ratio
} from './state-contract.mjs';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const report = args.includes('--report');
const app = args.find(a => !a.startsWith('--')) ?? DEFAULT_APP;
const EXPECTED_THEMES = 504, EXPECTED_FAMILIES = 56;

const artifact = hostArtifact(app);
const contract = { ...hostContract(app), required: new Set(artifact.PLUGIN_APP_THEME_REQUIRED_TOKENS) };
const allowed = new Set(artifact.PLUGIN_APP_THEME_TOKENS);

const plugins = fs.readdirSync(path.join(root, 'plugins'))
  .filter(p => fs.existsSync(path.join(root, 'plugins', p, 'orca-plugin.json')))
  .filter(p => (JSON.parse(fs.readFileSync(path.join(root, 'plugins', p, 'orca-plugin.json'), 'utf8')).contributes.themes ?? []).length > 0)
  .sort();

/** Flat families keep one chrome surface by design; only their layer roles are exempt. */
// --tab-bar is excluded on purpose: the Tinted bar style colours the strip without moving it
// off the single flat plane, so a tinted flat theme is still a flat theme.
const isFlat = tokens => ['--card', '--popover', '--sidebar', '--worktree-sidebar']
  .every(k => (tokens[k] ?? tokens['--background']).toLowerCase() === tokens['--background'].toLowerCase())
  && tokens['--background'].toLowerCase() === tokens['--editor-surface'].toLowerCase();

const themes = [];
let failures = 0;
const fail = message => { console.error('FAIL ' + message); failures++; };

for (const plugin of plugins) {
  const dir = path.join(root, 'plugins', plugin);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'orca-plugin.json'), 'utf8'));
  const variant = /^im-themes-([a-z]+)-([a-z]+)$/.exec(plugin);
  for (const entry of manifest.contributes.themes) {
    const raw = fs.readFileSync(path.join(dir, entry.path), 'utf8');
    const parsed = artifact.parsePluginAppThemeArtifact(raw);
    if (!parsed) { fail(`${entry.id}: Orca ${artifact.version} rejected the theme`); continue; }
    const source = JSON.parse(raw);
    const unknown = Object.keys(source.tokens).filter(k => !allowed.has(k));
    if (unknown.length) fail(`${entry.id}: tokens unknown to Orca ${artifact.version}: ${unknown.join(', ')}`);
    // Dead tokens must be gone from every theme.
    for (const dead of ['--tab-active-indicator', '--sidebar-primary', '--sidebar-primary-foreground']) {
      if (dead in source.tokens) fail(`${entry.id}: ${dead} paints nothing in Orca ${artifact.version}; remove it`);
    }
    const strictLost = Object.keys(source.tokens).filter(k => !(k in parsed.tokens));
    if (strictLost.length) fail(`${entry.id}: strict parse dropped ${strictLost.join(', ')}`);
    if ((parsed.tokenColors ?? []).length !== source.tokenColors.length) fail(`${entry.id}: strict parse dropped tokenColors rules`);
    // The Monaco cliff: a tripped editor silently loses every editor and diff colour.
    const cliff = monacoCliff(source.tokens, source.base);
    if (cliff.length) fail(`${entry.id}: editor theme would revert to stock — ${cliff.join('; ')}`);
    const { roles, dropped } = measure(contract, parsed, source.tokens);
    if (dropped.length) fail(`${entry.id}: Orca's contrast rules would drop ${dropped.join(', ')}`);
    const family = entry.id.replace(/^im-/, '').replace(/-(underline|filled|tinted)-(dark|light|paper)$/, '');
    themes.push({
      id: entry.id, plugin, family, flat: isFlat(source.tokens),
      style: variant?.[1] ?? (plugin === 'herdr-style' ? 'herdr' : 'goland'),
      mode: variant?.[2] ?? 'source', roles
    });
  }
}

/* ---------------------------------------------------------------- the gate */
const exempt = (theme, role) => Boolean(UNREACHABLE[role]) || (theme.flat && FLAT_EXEMPT_ROLES.includes(role));
const offenders = {};
for (const { role, kind } of ROLES) {
  const bad = themes.filter(t => t.roles[role].class !== 'prominent' && !exempt(t, role));
  if (bad.length) {
    offenders[role] = bad;
    const sample = bad.slice(0, 4).map(t => `${t.id}=${metricOf(kind, t.roles[role]) ?? t.roles[role].class}`).join(', ');
    fail(`${role}: not prominent in ${bad.length}/${themes.length} themes (${sample})`);
  }
}
// An exemption must stay an exemption we chose, not one we drifted into.
for (const role of Object.keys(UNREACHABLE)) {
  assert(ROLES.some(r => r.role === role), `UNREACHABLE names ${role}, which is not a role`);
}
const flatCount = themes.filter(t => t.flat).length;
if (themes.length !== EXPECTED_THEMES) fail(`measured ${themes.length} app themes, expected ${EXPECTED_THEMES}`);
const families = new Set(themes.map(t => t.family));
if (families.size !== EXPECTED_FAMILIES) fail(`found ${families.size} families, expected ${EXPECTED_FAMILIES}`);
// Symmetry proper: the same family must land in the same class in every one of its variants.
for (const { role } of ROLES) {
  if (UNREACHABLE[role]) continue;
  for (const family of families) {
    const members = themes.filter(t => t.family === family);
    const classes = new Set(members.map(m => m.roles[role].class));
    if (classes.size > 1) fail(`${role}: family ${family} disagrees across its variants (${[...classes].sort().join('/')})`);
  }
}
// The measurement must agree with the host on the pairs the host itself guarantees.
for (const [role, min] of [['text.fg-on-frame', 4.5], ['text.fg-on-editor', 4.5], ['text.fg-on-sidebar', 4.5], ['text.tab-active-fg', 4.5]]) {
  const bad = themes.filter(t => t.roles[role].ratio !== null && t.roles[role].ratio < min - 0.01);
  if (bad.length) fail(`self-check: ${role} below ${min} in ${bad.slice(0, 3).map(t => t.id).join(', ')} — the host guarantees this pair, so the measurement is wrong`);
}
assert(ratio(probe('#000000'), probe('#FFFFFF')) > 20.99, 'self-check: contrast math');

if (report) {
  const rows = ROLES.map(({ role, kind }) => {
    const counts = themes.reduce((a, t) => { a[t.roles[role].class] = (a[t.roles[role].class] ?? 0) + 1; return a; }, {});
    const values = themes.map(t => metricOf(kind, t.roles[role])).filter(v => v !== null).sort((a, b) => a - b);
    return { role, kind, ...counts, min: values[0] ?? null, median: values[Math.floor(values.length / 2)] ?? null, max: values.at(-1) ?? null };
  });
  fs.writeFileSync(path.join(root, 'docs/design/symmetry-report.json'),
    JSON.stringify({ host: artifact.version, asset: contract.asset, themes: themes.length, flat: flatCount, roles: rows }, null, 1) + '\n');
  console.log('wrote docs/design/symmetry-report.json');
  for (const r of rows) if ((r.prominent ?? 0) < themes.length) console.log(` ${r.role}: ${JSON.stringify(r)}`);
}

if (failures) { console.error(`${failures} failures`); process.exit(1); }
console.log(`PASS: all ${ROLES.length} contract roles are prominent in every one of ${themes.length} app themes across ${plugins.length} plugins on Orca ${artifact.version}`
  + ` (${flatCount} flat themes exempt from the ${FLAT_EXEMPT_ROLES.length} layer roles; ${Object.keys(UNREACHABLE).length} roles unreachable by any theme).`);
