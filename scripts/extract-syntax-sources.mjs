// Pins editor colors from upstream sources into presets/syntax-sources.json; the generator reads only that file.
// Usage: node scripts/extract-syntax-sources.mjs <intellij-scheme-dir> <@shikijs/themes 4.5.0 dist dir>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const [jbDir,shikiDir]=process.argv.slice(2);
assert(jbDir&&shikiDir,'Usage: extract-syntax-sources.mjs <intellij-scheme-dir> <shiki-dist-dir>');
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hex=v=>v==null?null:'#'+v.replace(/^#/,'').padStart(6,'0').toUpperCase();
const FONT=['','bold','italic','bold italic'];

// Scopes Orca maps Monaco tokens onto (src/renderer/src/lib/editor/appearance/plugin-monaco-token-rules.ts).
export const SCOPES={
 comment:'DEFAULT_LINE_COMMENT','comment.block.documentation':'DEFAULT_DOC_COMMENT',
 string:'DEFAULT_STRING','constant.character.escape':'DEFAULT_VALID_STRING_ESCAPE',
 'constant.numeric':'DEFAULT_NUMBER',constant:'DEFAULT_CONSTANT','constant.language':'DEFAULT_KEYWORD',
 keyword:'DEFAULT_KEYWORD','keyword.control':'DEFAULT_KEYWORD',storage:'DEFAULT_KEYWORD','storage.type':'DEFAULT_KEYWORD',
 'keyword.operator':'DEFAULT_OPERATION_SIGN','entity.name.function':'DEFAULT_FUNCTION_DECLARATION',
 'support.function':'DEFAULT_FUNCTION_CALL','entity.name.type':'DEFAULT_CLASS_REFERENCE','support.type':'DEFAULT_CLASS_REFERENCE',
 variable:'DEFAULT_IDENTIFIER','support.variable':'DEFAULT_PREDEFINED_SYMBOL',
 'support.type.property-name':'DEFAULT_INSTANCE_FIELD','entity.name.tag':'DEFAULT_TAG',
 'entity.other.attribute-name':'DEFAULT_ATTRIBUTE','meta.decorator':'DEFAULT_METADATA'
};

function parseSchemes(xml){
 return [...xml.matchAll(/<scheme name="([^"]+)"([^>]*)>([\s\S]*?)<\/scheme>/g)].map(([,name,tag,body])=>{
  const parent=tag.match(/parent_scheme="([^"]+)"/)?.[1];
  const colors={},attrs={};
  for(const [,k,v] of (body.match(/<colors>([\s\S]*?)<\/colors>/)?.[1]??'').matchAll(/<option name="([^"]+)" value="([0-9a-fA-F]*)"/g))colors[k]=v;
  // Nested value options are self-closing, so the first </option> closes the attribute.
  for(const [,k,base,,inner] of (body.match(/<attributes>([\s\S]*?)<\/attributes>/)?.[1]??'').matchAll(/<option name="([A-Z0-9_.]+)"(?:\s+baseAttributes="([^"]+)")?\s*(\/>|>([\s\S]*?)<\/option>)/g)){
   const value={};for(const [,f,v] of (inner??'').matchAll(/<option name="([A-Z_]+)" value="([0-9a-fA-F]*)"/g))value[f]=v;
   attrs[k]=base&&!Object.keys(value).length?{base}:value;
  }
  return {name,parent,colors,attrs};
 });
}
const files=['DefaultColorSchemesManager.xml','IslandSchemeDark.xml','expUI_darkScheme.xml','expUI_lightScheme.xml','highContrastScheme.xml'];
const schemes={};
for(const f of files)for(const s of parseSchemes(fs.readFileSync(path.join(jbDir,f),'utf8')))schemes[s.name]=s;
function color(s,k){for(let c=schemes[s];c;c=schemes[c.parent])if(k in c.colors)return hex(c.colors[k]);return null;}
function attr(s,k,depth=0){
 assert(depth<10,'baseAttributes cycle at '+k);
 for(let c=schemes[s];c;c=schemes[c.parent])if(k in c.attrs){const a=c.attrs[k];return a.base?attr(s,a.base,depth+1):a;}
 return {};
}
const jetbrains={};
for(const name of ['Default','Darcula','Light','Dark','Islands Dark','High contrast']){
 assert(schemes[name],'missing scheme '+name);
 const syntax={};
 for(const [scope,key] of Object.entries(SCOPES)){const a=attr(name,key);syntax[scope]=a.FOREGROUND?{foreground:hex(a.FOREGROUND),...(+a.FONT_TYPE?{fontStyle:FONT[+a.FONT_TYPE]}:{})}:null;}
 const fs_=k=>color(name,'FILESTATUS_'+k);
 jetbrains[name]={
  selection:color(name,'SELECTION_BACKGROUND'),
  fileStatus:{added:fs_('ADDED'),modified:fs_('MODIFIED'),deleted:fs_('DELETED'),renamed:fs_('RENAMED'),untracked:fs_('UNKNOWN'),copied:fs_('COPIED'),ignored:fs_('IDEA_FILESTATUS_IGNORED')},
  diff:{added:hex(attr(name,'DIFF_INSERTED').ERROR_STRIPE_COLOR),addedBackground:hex(attr(name,'DIFF_INSERTED').BACKGROUND),
   removed:hex(attr(name,'DIFF_DELETED').ERROR_STRIPE_COLOR),removedBackground:hex(attr(name,'DIFF_DELETED').BACKGROUND)},
  syntax
 };
}

// VS Code theme rules: the longest plain selector that is the scope or its parent wins.
const provenance=JSON.parse(fs.readFileSync(path.join(root,'docs/popular-theme-sources.json'),'utf8'));
const popular={};
for(const t of provenance.themes){
 const file=path.join(shikiDir,path.basename(t.module));
 assert.equal(sha(file),t.moduleSha256,t.id+': module bytes differ from pinned provenance');
 const literal=fs.readFileSync(file,'utf8').match(/JSON\.parse\(("(?:[^"\\]|\\.)*")\)/);
 assert(literal,t.id+': unexpected module shape');
 const theme=JSON.parse(JSON.parse(literal[1]));
 const rules=(theme.tokenColors??theme.settings??[]).flatMap(r=>[r.scope??[]].flat().flatMap(s=>String(s).split(',')).map(s=>s.trim()).filter(s=>s&&!s.includes(' ')).map(s=>({s,settings:r.settings??{}})));
 const syntax={};
 for(const scope of Object.keys(SCOPES)){
  let best=null;
  for(const r of rules)if((scope===r.s||scope.startsWith(r.s+'.'))&&r.settings.foreground&&(!best||r.s.length>=best.s.length))best=r;
  const style=best?.settings.fontStyle?.split(/\s+/).filter(w=>['italic','bold','underline','strikethrough'].includes(w)).join(' ');
  syntax[scope]=best?{foreground:best.settings.foreground.toUpperCase(),...(style?{fontStyle:style}:{})}:null;
 }
 popular[t.id]={syntax};
}
fs.writeFileSync(path.join(root,'presets/syntax-sources.json'),JSON.stringify({
 schemaVersion:1,
 jetbrains:{repository:'https://github.com/JetBrains/intellij-community',paths:{
  'DefaultColorSchemesManager.xml':'platform/platform-resources/src/DefaultColorSchemesManager.xml',
  'IslandSchemeDark.xml':'platform/platform-resources/src/themes/islands/IslandSchemeDark.xml',
  'expUI_darkScheme.xml':'platform/platform-resources/src/themes/expUI/expUI_darkScheme.xml',
  'expUI_lightScheme.xml':'platform/platform-resources/src/themes/expUI/expUI_lightScheme.xml',
  'highContrastScheme.xml':'platform/platform-resources/src/themes/islands/highContrastScheme.xml'},
  sha256:Object.fromEntries(files.map(f=>[f,sha(path.join(jbDir,f))])),schemes:jetbrains},
 popular:{package:provenance.package.name+'@'+provenance.package.version,themes:popular}
},null,1)+'\n');
console.log('Pinned '+Object.keys(jetbrains).length+' JetBrains schemes and '+Object.keys(popular).length+' popular theme syntax sets.');
