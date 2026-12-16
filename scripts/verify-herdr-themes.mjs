// Checks plugins/herdr-style against Orca's contrast rules (plugin-theme-contrast-rules.ts) and herdr's flat layout.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>rgb(h).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const dir=path.resolve(import.meta.dirname,'../plugins/herdr-style');
const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'));
const m=read('orca-plugin.json');
assert.equal(m.contributes.themes.length,17);
assert.equal(m.contributes.terminalThemes.length,17);
const text=[['background','foreground'],['background','muted-foreground'],['editor-surface','foreground'],['card','card-foreground'],
 ['popover','popover-foreground'],['primary','primary-foreground'],['secondary','secondary-foreground'],['muted','muted-foreground'],
 ['accent','accent-foreground'],['sidebar','sidebar-foreground'],['sidebar-primary','sidebar-primary-foreground'],['sidebar-accent','sidebar-accent-foreground'],
 ['worktree-sidebar','worktree-sidebar-foreground'],['worktree-sidebar-accent','worktree-sidebar-accent-foreground'],['worktree-sidebar-active','worktree-sidebar-foreground'],
 ['tab-active','tab-active-foreground'],['tab-inactive','tab-inactive-foreground'],['tab-inactive','tab-active-foreground'],['editor-surface','text-link']];
const rings=[['ring','background'],['sidebar-ring','sidebar'],['worktree-sidebar-ring','worktree-sidebar'],['tab-active-indicator','tab-active'],['tab-active-indicator','sidebar']];
for(const entry of m.contributes.themes){
 const {tokens:t,tokenColors}=read(entry.path),k=s=>t['--'+s];
 for(const [bg,fg] of text)assert(contrast(k(bg),k(fg))>=4.5,`${entry.id}: ${fg} on ${bg}`);
 for(const [r,bg] of rings)assert(contrast(k(r),k(bg))>=2,`${entry.id}: ${r} on ${bg}`);
 for(const s of ['added','modified','deleted','renamed','untracked','copied','ignored'])assert(contrast(k('git-decoration-'+s),k('sidebar'))>=3,`${entry.id}: git ${s}`);
 for(const r of tokenColors)assert(contrast(r.settings.foreground,k('editor-surface'))>=3,`${entry.id}: ${r.scope}`);
 const sel=k('editor-selection'),a=parseInt(sel.slice(7),16)/255;
 for(const f of [1,.5]){const p='#'+rgb(k('editor-surface')).map((v,i)=>Math.round(v+(rgb(sel)[i]-v)*a*f).toString(16).padStart(2,'0')).join('');assert(contrast(p,k('foreground'))>=4.5,`${entry.id}: selection at ${f}`);}
 // herdr's look: one surface for frame, sidebars, tabs and editor.
 assert.equal(new Set(['background','editor-surface','sidebar','worktree-sidebar','tab-bar','tab-inactive'].map(k)).size,1,`${entry.id}: flat surface`);
 assert(contrast(k('worktree-sidebar-active'),k('worktree-sidebar'))>=1.15,`${entry.id}: current row visible`);
 const term=read(entry.path.replace('.json','-terminal.json')).terminal;
 assert.equal(term.background,k('editor-surface'),`${entry.id}: terminal shares the surface`);
 assert(contrast(term.foreground,term.background)>=4.5&&contrast(term.cursor,term.cursorAccent)>=4.5,`${entry.id}: terminal text and cursor`);
 assert(fs.statSync(path.join(dir,entry.path)).size<=16*1024,`${entry.id}: 16 KiB limit`);
}
console.log('PASS: 17 herdr-style themes meet Orca contrast rules with a flat shared surface');
