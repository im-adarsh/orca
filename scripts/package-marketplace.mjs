import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=path.join(root,'plugins/goland-style');
// This directory is generated exclusively by this script.
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(root,'legacy-orca-plugin.json'),'utf8'));
manifest.manifestVersion=2;
// 1.4.253 is the first release that loads plugin fonts.
manifest.engines.orca='>=1.4.253';
// Reserve a higher version so an upgraded host can migrate from the legacy build.
manifest.version='2.5.2';
manifest.license='MIT';
// Bundled so each laptop gets the JetBrains fonts without a manual install; Orca namespaces them by plugin id.
manifest.contributes.fonts=[
 {family:'JetBrains Mono',faces:[{path:'fonts/JetBrainsMono-Variable.woff2',weight:'100 800'},{path:'fonts/JetBrainsMono-Italic-Variable.woff2',weight:'100 800',style:'italic'}]},
 {family:'Inter',faces:[{path:'fonts/InterVariable.woff2',weight:'100 900'},{path:'fonts/InterVariable-Italic.woff2',weight:'100 900',style:'italic'}]}
];
for(const panel of manifest.contributes.panels)panel.icon='layers';
for(const command of manifest.contributes.commands)delete command.context;
for(const family of ['themes','terminalThemes'])for(const t of manifest.contributes[family]){t.title=t.label;delete t.label}
fs.writeFileSync(path.join(out,'orca-plugin.json'),JSON.stringify(manifest,null,2)+'\n');
for(const entry of [...manifest.contributes.themes,...manifest.contributes.terminalThemes,...manifest.contributes.panels]){const relative=entry.path||entry.entry;const dst=path.join(out,relative);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(path.join(root,relative),dst);if(relative==='setup/index.html')fs.writeFileSync(dst,fs.readFileSync(dst,'utf8').replace('Marketplace · '+JSON.parse(fs.readFileSync(path.join(root,'legacy-orca-plugin.json'),'utf8')).version,'Marketplace · '+manifest.version))}
fs.cpSync(path.join(root,'fonts'),path.join(out,'fonts'),{recursive:true});
// herdr's licence belongs to plugins/herdr-style only.
fs.cpSync(path.join(root,'licenses'),path.join(out,'licenses'),{recursive:true,filter:src=>!src.endsWith('herdr-Apache-2.0.txt')});
fs.copyFileSync(path.join(root,'THIRD_PARTY_THEMES.md'),path.join(out,'THIRD_PARTY_THEMES.md'));
fs.mkdirSync(path.join(out,'provenance'),{recursive:true});
fs.copyFileSync(path.join(root,'docs/popular-theme-sources.json'),path.join(out,'provenance/themes.json'));
fs.copyFileSync(path.join(root,'docs/font-sources.json'),path.join(out,'provenance/fonts.json'));
console.log('Packaged modern catalog collection under plugins/goland-style; legacy-orca-plugin.json stays the format-1 source.');

