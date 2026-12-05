// Pins herdr's built-in palettes into presets/herdr-palettes.json; the herdr generator reads only that file.
// Usage: node scripts/extract-herdr-palettes.mjs <herdr src/app/state.rs> <herdr commit sha>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const [file,commit]=process.argv.slice(2);
assert(file&&/^[0-9a-f]{40}$/.test(commit||''),'Usage: extract-herdr-palettes.mjs <state.rs> <40-char commit>');
const source=fs.readFileSync(file,'utf8');
const hex=(r,g,b)=>'#'+[r,g,b].map(n=>(+n).toString(16).padStart(2,'0')).join('').toUpperCase();
const palettes=[];
// Each built-in is `/// Title — note.\n pub fn name() -> Self { Self { field: Color::Rgb(r, g, b), ... } }`.
for(const [,doc,fn,body] of source.matchAll(/((?:\s*\/\/\/[^\n]*\n)*)\s*pub fn ([a-z_]+)\(\) -> Self \{\s*Self \{([\s\S]*?)\n\s*\}\s*\n\s*\}/g)){
 if(fn==='terminal'||fn.startsWith('test_'))continue; // `terminal` follows the host terminal; it has no fixed colors.
 const colors={};
 for(const [,k,r,g,b] of body.matchAll(/(\w+): Color::Rgb\((\d+), (\d+), (\d+)\)/g))colors[k]=hex(r,g,b);
 if(!colors.accent)continue;
 palettes.push({id:fn.replaceAll('_','-'),title:doc.match(/\/\/\/\s*([^—\n]+)/)?.[1].trim()||fn,colors});
}
const required=['accent','panel_bg','active_row_bg','selection_bg','surface0','surface1','surface_dim','overlay0','overlay1','text','subtext0','mauve','green','yellow','red','blue','teal','peach'];
for(const p of palettes)for(const k of required)assert(p.colors[k],p.id+': missing '+k);
assert.equal(palettes.length,17,'herdr ships 17 named palettes plus the host-derived terminal palette');
fs.writeFileSync(path.join(root,'presets/herdr-palettes.json'),JSON.stringify({schemaVersion:1,
 source:{repository:'https://github.com/ogulcancelik/herdr',commit,path:'src/app/state.rs',sha256:crypto.createHash('sha256').update(source).digest('hex'),license:'Apache-2.0'},
 palettes},null,1)+'\n');
console.log('Pinned '+palettes.length+' herdr palettes from '+commit.slice(0,7));
