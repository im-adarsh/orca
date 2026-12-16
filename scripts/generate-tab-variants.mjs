// Generates the Islands-referenced tab-style and mode variants of every shipped im theme.
//
// Grid: 3 tab styles (underline, filled, tinted) x 3 modes (dark, light, paper) for each of the
// 56 families in plugins/goland-style and plugins/herdr-style. The underline + native-mode cell
// is what those two plugins already ship, so it is skipped here and their ids never change.
// Orca allows 64 themes per plugin, so each grid cell becomes its own plugin under plugins/.
//
// Islands reference (docs/palette-sources.json, islands/ManyIslands*.theme.json):
//   EditorTabs.underlinedTabBackground is the accent mixed into the editor surface
//     (#233558 on #191A1C from accent #3871E1 ~= 31% dark; #E3EBFE on #FFFFFF ~= 14% light).
//   EditorTabs.underlinedBorderColor is the same accent at ~60% dark / ~42% light.
//   *.selectionBackground is the accent at ~47% dark / ~23% light.
//   MainToolbar/ToolWindow.Stripe use main-window-bg: a lifted neutral, which is the strip
//     the "tinted" style pulls toward the accent instead.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { mix, contrast, readable, foreground, surface, selected, translucent, retarget, tintUpTo, repairDiff } from './theme-color.mjs';
import { STYLES, MODES, NOTICES, LICENSE } from './variant-packages.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const ANSI = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite'];
const GIT = ['added', 'modified', 'deleted', 'renamed', 'untracked', 'copied', 'ignored'];
// Paper is a light mode: a warm, low-glare reading surface taken from the shipped im-paper theme.
const ANCHOR = { dark: { editor: '#1A1B1D', dark: true, keep: 1.4 }, light: { editor: '#FAFAFA', dark: false, keep: 1.4 }, paper: { editor: '#FAF6EE', dark: false, keep: 0.7 } };
// Islands' selected-tab fill and underline strength, by mode.
const FILL = { dark: 0.31, light: 0.14, paper: 0.14 };
const UNDERLINE_TINT = { dark: 0.6, light: 0.42, paper: 0.42 };
const STRIP_TINT = { dark: 0.12, light: 0.08, paper: 0.08 };
const SOURCES = [
  { plugin: 'plugins/goland-style', family: 'im Theme Collection' },
  { plugin: 'plugins/herdr-style', family: 'im Herdr-style Themes' }
];

/** Everything a variant needs from the theme it is derived from. */
function familiesFrom({ plugin }) {
  const manifest = read(plugin + '/orca-plugin.json');
  return manifest.contributes.themes.map(entry => {
    const app = read(plugin + '/' + entry.path);
    const terminalEntry = manifest.contributes.terminalThemes.find(t => t.id === entry.id + '-terminal');
    assert(terminalEntry, entry.id + ': shipped theme has no terminal pair');
    const terminal = read(plugin + '/' + terminalEntry.path).terminal;
    return { id: entry.id, title: entry.title, plugin, base: app.base, tokens: app.tokens, tokenColors: app.tokenColors, terminal };
  });
}

/** The same palette the family already ships, with only the tab strip restyled. */
function restyle(tokens, style, dark) {
  const t = { ...tokens };
  const editor = t['--editor-surface'], chrome = t['--background'], accent = t['--primary'], fg = t['--foreground'], muted = t['--muted-foreground'];
  const flat = chrome === editor;
  if (style === 'underline') {
    Object.assign(t, { '--tab-bar': chrome, '--tab-active': editor, '--tab-inactive': chrome, '--tab-active-indicator': accent });
  } else if (style === 'filled') {
    const fill = tintUpTo(editor, accent, [fg], FILL[dark ? 'dark' : 'light']);
    Object.assign(t, {
      '--tab-bar': chrome, '--tab-active': fill, '--tab-inactive': chrome,
      '--tab-active-indicator': readable(mix(editor, accent, UNDERLINE_TINT[dark ? 'dark' : 'light']), [fill], dark, 2)
    });
  } else {
    // Inactive tabs sit on the strip itself, so it must keep both tab label colors readable.
    const strip = tintUpTo(flat ? editor : chrome, accent, [fg, muted], STRIP_TINT[dark ? 'dark' : 'light']);
    Object.assign(t, { '--tab-bar': strip, '--tab-active': editor, '--tab-inactive': strip, '--tab-active-indicator': readable(accent, [editor], dark, 2) });
  }
  t['--tab-active-foreground'] = fg;
  t['--tab-inactive-foreground'] = muted;
  repairDiff(t, dark);
  return t;
}

/** Rebuild a family in another mode from its own accent, hues and surface tint. */
function remode(source, mode) {
  const { editor: anchor, dark, keep } = ANCHOR[mode];
  const srcTokens = source.tokens;
  const flat = srcTokens['--background'] === srcTokens['--editor-surface'];
  const editor = retarget(srcTokens['--editor-surface'], anchor, keep);
  const accentSource = srcTokens['--primary'];
  const sidebar = flat ? editor : surface(editor, accentSource, dark, 0.075);
  const rail = flat ? editor : surface(editor, accentSource, dark, 0.055);
  const chrome = flat ? editor : surface(editor, accentSource, dark, 0.035);
  const card = flat ? editor : surface(editor, accentSource, dark, dark ? 0.065 : 0.025);
  const popover = flat ? editor : surface(editor, accentSource, dark, dark ? 0.09 : 0.015);
  const baseSurfaces = [chrome, rail, sidebar, editor, card, popover];
  const primary = readable(accentSource, baseSurfaces, dark, 3);
  const selection = selected(sidebar, primary), railSelection = selected(rail, primary);
  const secondary = flat ? surface(editor, primary, dark, dark ? 0.065 : 0.025) : mix(card, primary, dark ? 0.03 : 0.025);
  const surfaces = [...baseSurfaces, secondary, selection, railSelection];
  const fg = readable(srcTokens['--foreground'], surfaces, dark);
  const muted = readable(srcTokens['--muted-foreground'], surfaces, dark);
  const line = mix(sidebar, fg, dark ? 0.23 : 0.2);
  const railLine = mix(rail, fg, dark ? 0.23 : 0.2);
  const t = {
    '--background': chrome, '--editor-surface': editor, '--foreground': fg, '--card': card, '--card-foreground': fg,
    '--popover': popover, '--popover-foreground': fg, '--primary': primary, '--primary-foreground': foreground(primary),
    '--secondary': secondary, '--secondary-foreground': fg, '--muted': secondary, '--muted-foreground': muted,
    '--accent': selection, '--accent-foreground': fg, '--border': line, '--input': line, '--ring': primary
  };
  for (const n of [1, 2, 3, 4, 5]) {
    const source5 = srcTokens['--chart-' + n];
    t['--chart-' + n] = n === 1 ? primary : readable(source5, [editor], dark, 3);
  }
  t['--sidebar'] = sidebar; t['--sidebar-foreground'] = fg; t['--sidebar-accent'] = selection;
  t['--sidebar-accent-foreground'] = fg; t['--sidebar-border'] = line; t['--sidebar-ring'] = primary;
  t['--sidebar-primary'] = primary; t['--sidebar-primary-foreground'] = foreground(primary);
  t['--worktree-sidebar'] = rail; t['--worktree-sidebar-foreground'] = fg; t['--worktree-sidebar-accent'] = railSelection;
  t['--worktree-sidebar-accent-foreground'] = fg; t['--worktree-sidebar-border'] = railLine; t['--worktree-sidebar-ring'] = primary;
  t['--worktree-sidebar-active'] = railSelection; t['--worktree-sidebar-active-border'] = railSelection;
  t['--split-divider'] = line; t['--split-divider-hover'] = primary;
  t['--text-link'] = readable(srcTokens['--text-link'], [editor], dark);
  for (const key of ['--floating-border', '--menu-separator']) if (key in srcTokens) t[key] = line;
  if ('--worktree-sidebar-section-divider' in srcTokens) t['--worktree-sidebar-section-divider'] = railLine;
  const sel = translucent(mix(editor, primary, 0.5), editor, fg);
  if (sel) t['--editor-selection'] = sel;
  for (const s of GIT) t['--git-decoration-' + s] = readable(srcTokens['--git-decoration-' + s], [sidebar], dark, 3);
  // A family can omit a diff hue when none survives Orca's derived row tints; restyle() repairs ours.
  for (const side of ['added', 'removed']) {
    const hue = srcTokens['--diff-' + side];
    if (hue) t['--diff-' + side] = readable(hue, [editor], dark, 3);
  }
  // Placeholder tabs; restyle() replaces them.
  Object.assign(t, { '--tab-bar': chrome, '--tab-active': editor, '--tab-active-foreground': fg, '--tab-active-indicator': primary, '--tab-inactive': chrome, '--tab-inactive-foreground': muted });
  const tokenColors = source.tokenColors.map(rule => ({
    scope: rule.scope,
    settings: { foreground: readable(rule.settings.foreground, [editor], dark, 3), ...(rule.settings.fontStyle ? { fontStyle: rule.settings.fontStyle } : {}) }
  }));
  const terminal = { background: editor, foreground: fg, cursor: primary, cursorAccent: foreground(primary), selectionBackground: selection, selectionForeground: fg };
  for (const name of ANSI) if (!['black', 'white', 'brightWhite'].includes(name)) terminal[name] = readable(source.terminal[name], [editor], dark);
  // ANSI black is the terminal's darkest cell and white its lightest, so they follow the mode, not contrast.
  terminal.black = mix(editor, fg, dark ? 0.18 : 0.82);
  terminal.white = mix(editor, fg, dark ? 0.78 : 0.22);
  terminal.brightWhite = dark ? mix(fg, '#FFFFFF', 0.4) : mix(editor, '#FFFFFF', 0.6);
  return { base: dark ? 'dark' : 'light', tokens: t, tokenColors, terminal };
}

/** One grid cell: every family that needs this tab style in this mode. */
function cell(families, style, mode) {
  const dark = mode === 'dark';
  return families.flatMap(source => {
    const native = source.base === mode;
    if (native && style === 'underline') return []; // already shipped, ids untouched
    const built = native
      ? { base: source.base, tokens: source.tokens, tokenColors: source.tokenColors, terminal: source.terminal }
      : remode(source, mode);
    const tokens = restyle(built.tokens, style, dark);
    const id = `${source.id}-${style}-${mode}`;
    return [{
      id, title: `${source.title}-${style}-${mode}`, derived: !native,
      app: { base: built.base, tokens, tokenColors: built.tokenColors },
      terminal: { schemaVersion: 1, mode: built.base, terminal: built.terminal }
    }];
  });
}

/** The family-to-notice table of the root THIRD_PARTY_THEMES.md, so the two cannot drift apart. */
function popularThemeTable() {
  const rows = fs.readFileSync(path.join(root, 'THIRD_PARTY_THEMES.md'), 'utf8')
    .split('\n').filter(line => /^\| .* \| https:\/\/github\.com\/.* \| licenses\/popular-themes\/.*\.txt \|$/.test(line));
  assert(rows.length >= 18, 'Could not read the acknowledgement table out of THIRD_PARTY_THEMES.md');
  return ['| Family | Source project | Retained notice |', '|---|---|---|', ...rows].join('\n');
}
const THIRD_PARTY = (name, count) => `# Third-party palette acknowledgements

**${name}** contains ${count} app and terminal themes derived from the palettes of two other packages in this
repository, **im Theme Collection** and **im Herdr-style Themes**. Only the tab treatment and the mode
differ; the colours still come from the sources below. Original themes remain the work of their authors.
These adaptations are independent and are not endorsed by the original projects. No original application
branding, proprietary theme, or syntax-highlighting engine is included.

Every notice this package depends on is included here, so the package is self-contained however it is
installed. The adaptation itself is MIT (\`LICENSE\`); the package as a whole is \`MIT AND Apache-2.0\`.

## Popular themes (MIT)

Workbench and terminal colours adapted from \`@shikijs/themes@4.5.0\`, redistributed under the included MIT
license in \`licenses/Shiki-Themes-MIT.txt\`. Original project notices are retained under
\`licenses/popular-themes/\`, including the Apache-2.0 Material Theme license.

${popularThemeTable()}

## JetBrains editor schemes (Apache-2.0)

The thirteen original palettes take their code colours from JetBrains' editor schemes in
[JetBrains/intellij-community](https://github.com/JetBrains/intellij-community) (Islands Dark, Dark, Light,
Darcula, Default and High contrast), licensed Apache-2.0. The tab treatment follows the same repository's
Islands UI themes (\`platform/platform-resources/src/themes/islands\`). The exact sources and their SHA-256
values are pinned in \`docs/palette-sources.json\`.

## herdr (Apache-2.0)

Seventeen of the families derive from the built-in palettes of [herdr](https://github.com/ogulcancelik/herdr),
licensed Apache-2.0; the notice is retained in \`licenses/herdr-Apache-2.0.txt\`. These themes are not
affiliated with herdr and are not endorsed by it.

## No bundled fonts

This package ships colours only. Install **im Theme Collection** or **im Herdr-style Themes** for the bundled
JetBrains Mono and Inter faces and their SIL Open Font License notices.
`;

const families = SOURCES.flatMap(familiesFrom);
assert.equal(families.length, 56, 'Expected 39 collection themes plus 17 herdr themes');
const version = '1.0.0';
const packages = [];
for (const style of STYLES) for (const mode of MODES) {
  const themes = cell(families, style, mode);
  assert(themes.length > 0 && themes.length <= 64, `${style}/${mode}: ${themes.length} themes exceeds Orca's 64 per plugin`);
  const id = `im-themes-${style}-${mode}`;
  const name = `im Themes · ${style[0].toUpperCase() + style.slice(1)} ${mode[0].toUpperCase() + mode.slice(1)}`;
  const out = path.join(root, 'plugins', id);
  const derivedCount = themes.filter(t => t.derived).length;
  const manifest = {
    manifestVersion: 2, id, name, version, execution: 'data',
    description: `${themes.length} ${mode} app and terminal themes with ${style === 'underline' ? 'an accent underline under the active tab' : style === 'filled' ? 'an accent-filled active tab' : 'an accent-tinted tab strip'}, derived from the im Theme Collection and im Herdr-style palettes. GoLand Islands referenced.`,
    license: LICENSE, repository: 'https://github.com/im-adarsh/orca', engines: { orca: '>=1.4.253' },
    contributes: {
      themes: themes.map(t => ({ id: t.id, path: `themes/${t.id}.json`, title: t.title })),
      terminalThemes: themes.map(t => ({ id: `${t.id}-terminal`, path: `themes/${t.id}-terminal.json`, title: t.title }))
    },
    capabilities: []
  };
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'themes'), { recursive: true });
  fs.writeFileSync(path.join(out, 'orca-plugin.json'), JSON.stringify(manifest, null, 2) + '\n');
  for (const theme of themes) {
    fs.writeFileSync(path.join(out, 'themes', theme.id + '.json'), JSON.stringify(theme.app, null, 2) + '\n');
    fs.writeFileSync(path.join(out, 'themes', theme.id + '-terminal.json'), JSON.stringify(theme.terminal, null, 2) + '\n');
  }
  fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, 'LICENSE'));
  for (const notice of NOTICES) {
    const destination = path.join(out, 'licenses', notice);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, 'licenses', notice), destination);
  }
  fs.writeFileSync(path.join(out, 'THIRD_PARTY_THEMES.md'), THIRD_PARTY(name, themes.length));
  fs.writeFileSync(path.join(out, 'README.md'), `# ${name}

${themes.length} app themes with matching terminal themes: every family in **im Theme Collection** and **im Herdr-style Themes**, in ${mode} mode with ${style === 'underline' ? 'the default accent underline under the active tab' : style === 'filled' ? 'an accent-tinted fill on the active tab' : 'the tab strip tinted toward the theme accent'}.

Pick the same **…-${style}-${mode}** name for the app theme and the terminal theme. Requires Orca 1.4.253+.

${derivedCount} of these are **derived**: the source family does not ship ${mode} mode, so the surfaces were rebuilt from the family's own accent and surface tint. Their names carry \`-${mode}\` like the rest; see \`docs/tab-variant-adaptations.json\` for which.

Tab treatment follows GoLand's Islands UI (\`platform/platform-resources/src/themes/islands\`, pinned in \`docs/palette-sources.json\`). Colors below Orca's contrast floors are lightened or darkened until Orca keeps them.

The adaptation is MIT; the package is \`MIT AND Apache-2.0\` because the palettes derive from JetBrains' Apache-2.0 editor schemes and herdr's Apache-2.0 palettes. Every notice is included: see [THIRD_PARTY_THEMES.md](THIRD_PARTY_THEMES.md) and \`licenses/\`.
`);
  packages.push({ id, name, path: 'plugins/' + id, style, mode, themes: themes.length, derived: derivedCount });
}
fs.writeFileSync(path.join(root, 'docs/tab-variant-adaptations.json'), JSON.stringify({
  schemaVersion: 1,
  notes: 'Tab styles and modes derived from the shipped im palettes. Underline + the family\'s native mode is what plugins/goland-style and plugins/herdr-style already ship, so those cells are absent here and no shipped id changed. Derived modes rebuild surfaces from the family accent and its surface tint; hues, code colors and ANSI colors are re-lifted to Orca\'s floors for the new editor surface.',
  islands: {
    reference: 'docs/palette-sources.json islands/ManyIslandsDark.theme.json, islands/ManyIslandsLight.theme.json',
    activeTabFill: FILL, activeTabUnderline: UNDERLINE_TINT, tabStripTint: STRIP_TINT,
    mapping: {
      'EditorTabs.background': '--tab-bar',
      'EditorTabs.underlinedTabBackground': '--tab-active (filled style)',
      'EditorTabs.underlinedBorderColor': '--tab-active-indicator (filled style)',
      'EditorTabs.inactiveUnderlinedTabBackground': 'not themeable in Orca; inactive tabs follow --tab-inactive',
      'MainToolbar.background / ToolWindow.Stripe.background': '--tab-bar (tinted style) and --worktree-sidebar',
      '*.selectionBackground': '--accent, --sidebar-accent, --worktree-sidebar-accent',
      '*.selectionInactiveBackground': '--secondary'
    }
  },
  packages
}, null, 2) + '\n');
console.log(`Generated ${packages.reduce((n, p) => n + p.themes, 0)} variant theme pairs across ${packages.length} plugins.`);
