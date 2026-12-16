// Node-only checks for plugins/im-mono-icons: mapping completeness against im-material-icons, safe
// asset paths, no duplicate SVG bytes and single-colour (`currentColor`) artwork, which is what lets
// Orca mask the glyph with the tree's text colour instead of pasting it as a static image. The
// checks that parse the package with the installed app's own code are skipped, not failed, when no
// Orca is installed. Pixel rendering is covered by scripts/verify-im-icons.cjs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {hostModule} = require('./host-contract.cjs');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'plugins/im-mono-icons');
const app = process.env.ORCA_APP_PATH || process.env.ORCA_APP || '/Applications/Orca.app';
const api = path.join(app, 'Contents/Resources/app.asar.unpacked/out/shared/plugins');
const host = fs.existsSync(api)
  ? {...hostModule(api, 'manifest/plugin-manifest', 'plugin-manifest'),
     ...hostModule(api, 'artifacts/plugin-icon-theme-artifact', 'plugin-icon-theme-artifact')}
  : null;
if (!host) console.log(`skipped: installed Orca not found at ${app}; checking the package on its own`);

// Mirrors the host's own ref walk so the local checks still see every mapping without it.
const iconRefs = (theme) => [theme.icons, theme.fileNames, theme.fileExtensions, theme.folderNames,
  theme.folderNamesExpanded].flatMap((map) => Object.values(map || {}));

const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'orca-plugin.json')));
if (host) {
  const parsedManifest = host.parsePluginManifest(manifest);
  assert(parsedManifest.ok, JSON.stringify(parsedManifest));
}
assert.equal(manifest.license, 'MIT');
assert.equal(manifest.execution, 'data');

const material = JSON.parse(fs.readFileSync(path.join(root, 'plugins/im-material-icons/themes/dark.json')));
const provenance = JSON.parse(fs.readFileSync(path.join(dir, 'provenance.json')));
assert.equal(provenance.version, manifest.version);

const SAFE_REF = /^assets\/(?:dark|light)\/[a-z0-9-]+\.svg$/;
const seenBytes = new Map();
let checkedSvgs = 0;

for (const entry of manifest.contributes.iconThemes) {
  const label = entry.id;
  const text = fs.readFileSync(path.join(dir, entry.path), 'utf8');
  // `strict` rejects unknown keys, so it is the stronger of the host's two parse modes.
  const theme = host ? host.parsePluginIconThemeArtifact(text, 'strict') : JSON.parse(text);

  for (const slot of ['file', 'folder', 'folder-open']) assert(theme.icons[slot], `${label}: missing slot ${slot}`);
  for (const key of Object.keys(material.fileExtensions)) assert(theme.fileExtensions[key], `${label}: extension ${key}`);
  for (const key of Object.keys(material.fileNames)) assert(theme.fileNames[key], `${label}: file name ${key}`);
  assert(Object.keys(theme.fileExtensions).length >= 70, `${label}: too few extensions`);

  const distinct = new Set(iconRefs(theme));
  if (host) assert(distinct.size <= host.PLUGIN_ICON_THEME_MAX_SVGS,
    `${label}: over the ${host.PLUGIN_ICON_THEME_MAX_SVGS} SVG limit`);
  for (const ref of distinct) {
    assert(SAFE_REF.test(ref), `${label}: unsafe asset path ${ref}`);
    const file = path.join(dir, ref);
    assert(fs.existsSync(file), `${label}: missing asset ${ref}`);
    const bytes = fs.readFileSync(file);
    const svg = bytes.toString();
    if (host) assert(host.isPlausiblePluginIconSvg(svg), `${ref}: rejected by the host SVG gate`);
    assert(svg.includes('viewBox="0 0 16 16"'), `${ref}: not on the 16x16 grid`);
    // Only `currentColor` may appear, or the renderer draws the icon as a fixed-colour image.
    const colours = new Set([...svg.matchAll(/(?:fill|stroke|stop-color|color)="([^"]*)"/g)].map((m) => m[1]));
    colours.delete('none');
    assert.deepEqual([...colours], ['currentColor'], `${ref}: not single-colour (${[...colours]})`);
    const first = seenBytes.get(crypto.createHash('sha256').update(bytes).digest('hex'));
    assert(first === undefined || first === ref, `${ref}: duplicate SVG bytes, same as ${first}`);
    seenBytes.set(crypto.createHash('sha256').update(bytes).digest('hex'), ref);
    const record = provenance.assets.find((item) => item.localPath === ref);
    assert(record, `${ref}: missing from provenance.json`);
    assert.equal(record.sha256, crypto.createHash('sha256').update(bytes).digest('hex'), `${ref}: provenance hash`);
    checkedSvgs += 1;
  }
}

assert.equal(checkedSvgs, provenance.assets.length, 'every provenance asset must be reachable from a theme');
console.log(`PASS: im-mono-icons ${host ? 'parses strictly on the installed host' : 'checked without an installed host'}; ` +
  `${checkedSvgs} single-colour 16x16 SVGs, no duplicate bytes, safe paths, ` +
  'and every im-material-icons extension and file name is mapped.');
