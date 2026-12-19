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
 ['accent','accent-foreground'],['sidebar','sidebar-foreground'],['sidebar-accent','sidebar-accent-foreground'],['host-badge','host-badge-foreground'],
 ['worktree-sidebar','worktree-sidebar-foreground'],['worktree-sidebar-accent','worktree-sidebar-accent-foreground'],['worktree-sidebar-active','worktree-sidebar-foreground'],
 ['tab-active','tab-active-foreground'],['tab-inactive','tab-inactive-foreground'],['tab-inactive','tab-active-foreground'],['editor-surface','text-link']];
// Orca 1.4.313 has three rings; --tab-active-indicator is deprecated and paints nothing.
const rings=[['ring','background'],['sidebar-ring','sidebar'],['worktree-sidebar-ring','worktree-sidebar']];
for(const entry of m.contributes.themes){
 const {tokens:t,tokenColors}=read(entry.path),k=s=>t['--'+s];
 for(const [bg,fg] of text)assert(contrast(k(bg),k(fg))>=4.5,`${entry.id}: ${fg} on ${bg}`);
 for(const [r,bg] of rings)assert(contrast(k(r),k(bg))>=2,`${entry.id}: ${r} on ${bg}`);
 for(const s of ['added','modified','deleted','renamed','untracked','copied','ignored'])assert(contrast(k('git-decoration-'+s),k('sidebar'))>=3,`${entry.id}: git ${s}`);
 for(const r of tokenColors)assert(contrast(r.settings.foreground,k('editor-surface'))>=3,`${entry.id}: ${r.scope}`);
 const sel=k('editor-selection'),a=sel?parseInt(sel.slice(7),16)/255:0;
 for(const f of sel?[1,.5]:[]){const p='#'+rgb(k('editor-surface')).map((v,i)=>Math.round(v+(rgb(sel)[i]-v)*a*f).toString(16).padStart(2,'0')).join('');assert(contrast(p,k('foreground'))>=4.5,`${entry.id}: selection at ${f}`);}
 // herdr's look: one surface for frame, sidebars, panes and editor. The tab pills sit on it:
 // the active pill is an accent fill and the resting pill is recessed, both by the contract.
 assert.equal(new Set(['background','editor-surface','card','popover','sidebar','worktree-sidebar','tab-bar'].map(k)).size,1,`${entry.id}: flat surface`);
 assert(contrast(k('tab-active'),k('tab-bar'))>=1.2,`${entry.id}: active tab pill`);
 assert(contrast(k('tab-inactive'),k('tab-bar'))>=1.2,`${entry.id}: resting tab pill`);
 assert(contrast(k('worktree-sidebar-active'),k('worktree-sidebar'))>=1.2,`${entry.id}: current row visible`);
 assert(contrast(k('worktree-sidebar-active'),k('worktree-sidebar-accent'))>=1.2,`${entry.id}: current row apart from hover`);
 assert(!('--tab-active-indicator' in t)&&!('--sidebar-primary' in t),`${entry.id}: dead tokens removed`);
 const term=read(entry.path.replace('.json','-terminal.json')).terminal;
 assert.equal(term.background,k('editor-surface'),`${entry.id}: terminal shares the surface`);
 assert(contrast(term.foreground,term.background)>=4.5&&contrast(term.cursor,term.cursorAccent)>=4.5,`${entry.id}: terminal text and cursor`);
 assert(fs.statSync(path.join(dir,entry.path)).size<=16*1024,`${entry.id}: 16 KiB limit`);
}
console.log('PASS: 17 herdr-style themes meet Orca contrast rules with a flat shared surface');
