// The shape of the tab-style/mode variant packages, shared by the generator and the verifier.
// Kept apart from generate-tab-variants.mjs so importing it cannot run the generator.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
export const STYLES = ['underline', 'filled', 'tinted'];
export const MODES = ['dark', 'light', 'paper'];
export const PLUGIN_IDS = STYLES.flatMap(style => MODES.map(mode => `im-themes-${style}-${mode}`));
// Every variant package carries the notices of all three colour sources, so it is self-contained
// for licensing however it is installed: the popular themes (MIT, via @shikijs/themes), JetBrains'
// intellij-community editor schemes (Apache-2.0) and herdr's palettes (Apache-2.0).
export const NOTICES = ['Shiki-Themes-MIT.txt', 'herdr-Apache-2.0.txt',
  ...fs.readdirSync(path.join(root, 'licenses/popular-themes')).sort().map(name => 'popular-themes/' + name)];
export const NOTICE_FILES = ['LICENSE', 'THIRD_PARTY_THEMES.md', ...NOTICES.map(n => 'licenses/' + n)];
export const LICENSE = 'MIT AND Apache-2.0';
