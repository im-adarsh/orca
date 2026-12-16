import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './validate-themes.mjs';
if (process.exitCode) process.exit(process.exitCode);
const require = createRequire(import.meta.url);
const {hostModule,hostFilterSource}=require('./host-contract.cjs');
const root = fileURLToPath(new URL('../', import.meta.url));
const app = process.argv[2] || process.env.ORCA_APP_PATH || '/Applications/Orca.app';
const out = path.join(app, 'Contents/Resources/app.asar.unpacked/out');
const api = path.join(out, 'shared/plugins');
const { parsePluginManifest } = hostModule(api,'manifest/plugin-manifest','plugin-manifest');
const { parsePluginAppThemeArtifact } = hostModule(api,'artifacts/plugin-theme-artifact','plugin-theme-artifact');
const { parsePluginTerminalThemeArtifact } = hostModule(api,'artifacts/plugin-terminal-theme-artifact','plugin-terminal-theme-artifact');
const { pluginMarketplaceSchema } = hostModule(api,'catalog/plugin-marketplace','plugin-marketplace');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'legacy-orca-plugin.json'), 'utf8'));
const parsed = parsePluginManifest(manifest);
if (!parsed.ok) throw new Error(parsed.error);
pluginMarketplaceSchema.parse(JSON.parse(fs.readFileSync(path.join(root, 'orca-marketplace.json'), 'utf8')));
const {KEYBINDING_DEFINITIONS} = require(path.join(out, 'shared/keybindings/definitions.js'));
const {keybindingConflictIdentities} = require(path.join(out, 'shared/keybindings/matching-key.js'));
for (const platform of ['darwin','linux','win32']) {
  for (const binding of manifest.contributes.keybindings ?? []) {
    const ours = keybindingConflictIdentities(binding.command, binding.key, platform);
    for (const def of KEYBINDING_DEFINITIONS) {
      for (const key of def.defaultBindings[platform] ?? []) {
        if (keybindingConflictIdentities(def.id, key, platform).some(id => ours.includes(id))) {
          throw new Error(`${binding.key} conflicts with ${def.id} on ${platform}`);
        }
      }
    }
  }
}
console.log('Navigation defaults have no host shortcut conflicts on macOS, Linux, or Windows.');
const assets = path.join(out, 'renderer/assets');
const context = vm.createContext({});
vm.runInContext(hostFilterSource(assets), context, {timeout:1000});
function probe(value) {
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return null;
  let h=value.slice(1); if(h.length===3) h=h.split('').map(x=>x+x).join(''); if(h.length===6) h+='ff';
  return [0,2,4,6].map((i,j)=>parseInt(h.slice(i,i+2),16)/(j===3?255:1));
}
// These offline checks supply explicit theme values only, without a live document's defaults.
const invalid = {'--background':'#000', '--foreground':'#000'};
assert.equal(Object.keys(context.hostFilter(invalid,'dark',{},probe)).length,0,'Host must reject zero contrast');
for (const entry of manifest.contributes.themes) {
  const raw=fs.readFileSync(path.join(root,entry.path),'utf8');
  const theme=parsePluginAppThemeArtifact(raw);
  assert(theme, entry.label);
  assert.deepEqual(theme.tokens, JSON.parse(raw).tokens, entry.label);
  const result=context.hostFilter(theme.tokens,theme.base,{},probe);
  const dropped=Object.keys(theme.tokens).filter(k=>!(k in result));
  if(dropped.length) throw new Error(`${entry.label}: host rejected ${dropped.join(', ')}`);
  console.log(`${entry.label}: installed Orca retained all ${Object.keys(result).length} tokens`);
}
for(const entry of manifest.contributes.terminalThemes) assert(parsePluginTerminalThemeArtifact(fs.readFileSync(path.join(root,entry.path),'utf8')),entry.label);
console.log(`Installed Orca accepted marketplace, plugin manifest, ${manifest.contributes.themes.length} theme pairs, commands, and panel registration.`);
