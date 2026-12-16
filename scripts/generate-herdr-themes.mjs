// Generates plugins/herdr-style from presets/herdr-palettes.json: herdr's flat, single-surface look as Orca themes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {repairDiff} from './theme-color.mjs';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'plugins/herdr-style');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const hex=v=>'#'+v.map(n=>Math.round(Math.max(0,Math.min(255,n))).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((n,i)=>n+(y[i]-n)*t));};
const lum=h=>rgb(h).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
// Nudge toward white (dark) or black (light) only as far as Orca's contrast floor needs.
function readable(color,surfaces,dark,min=4.5){
 for(let i=0;i<=255;i++){const c=mix(color,dark?'#FFFFFF':'#000000',i/255);if(surfaces.every(s=>contrast(c,s)>=min))return c;}
 throw Error('Cannot make '+color+' readable');
}
function translucent(color,surface,fg){
 for(let alpha=153;alpha>=51;alpha-=13)if([1,.5].every(f=>contrast(fg,mix(surface,color,f*alpha/255))>=4.6))return color+alpha.toString(16).padStart(2,'0').toUpperCase();
 return null;
}
const ansi=['black','red','green','yellow','blue','magenta','cyan','white','brightBlack','brightRed','brightGreen','brightYellow','brightBlue','brightMagenta','brightCyan','brightWhite'];
const {source,palettes}=read('presets/herdr-palettes.json');
const themes=[],terminals=[];
const files=new Map();
for(const {id,title,colors:c} of palettes){
 // herdr paints the sidebar, panes and tab bar on one surface; its panel color is each theme's base background.
 const T=c.panel_bg,dark=lum(T)<.4;
 // herdr's terminal_for_host rule: when the row color barely shows, blend the background toward the text until it does.
 const row=[c.active_row_bg,c.selection_bg].find(x=>contrast(x,T)>=1.15)??[...Array(18)].map((_,i)=>mix(T,c.text,.1+i*.05)).find(x=>contrast(x,T)>=1.3);
 const fills=[T,c.selection_bg,c.surface0,row];
 const fg=readable(c.text,fills,dark),muted=readable(c.subtext0,fills,dark);
 const accent=readable(c.accent,[T],dark,3);
 const onAccent=contrast(T,accent)>=4.5?T:(contrast('#000000',accent)>=contrast('#FFFFFF',accent)?'#000000':'#FFFFFF');
 const line=c.surface1===T?c.surface0:c.surface1;
 const t={'--background':T,'--editor-surface':T,'--foreground':fg,'--card':T,'--card-foreground':fg,'--popover':T,'--popover-foreground':fg,
  '--primary':accent,'--primary-foreground':onAccent,'--secondary':c.surface0,'--secondary-foreground':fg,'--muted':c.surface0,'--muted-foreground':muted,
  '--accent':c.selection_bg,'--accent-foreground':fg,'--border':line,'--input':line,'--floating-border':line,'--menu-separator':line,'--ring':accent,
  '--chart-1':accent,'--chart-2':c.green,'--chart-3':c.yellow,'--chart-4':c.mauve,'--chart-5':c.teal,
  '--sidebar':T,'--sidebar-foreground':fg,'--sidebar-primary':accent,'--sidebar-primary-foreground':onAccent,'--sidebar-accent':c.selection_bg,
  '--sidebar-accent-foreground':fg,'--sidebar-border':line,'--sidebar-ring':accent,
  '--worktree-sidebar':T,'--worktree-sidebar-foreground':fg,'--worktree-sidebar-accent':c.selection_bg,'--worktree-sidebar-accent-foreground':fg,
  '--worktree-sidebar-border':line,'--worktree-sidebar-section-divider':line,'--worktree-sidebar-ring':accent,
  '--worktree-sidebar-active':row,'--worktree-sidebar-active-border':row,
  '--tab-bar':T,'--tab-active':T,'--tab-active-foreground':fg,'--tab-active-indicator':accent,'--tab-inactive':T,'--tab-inactive-foreground':muted,
  '--split-divider':line,'--split-divider-hover':accent,'--text-link':readable(c.blue,[T],dark),
  '--diff-added':c.green,'--diff-removed':c.red};
 const sel=translucent(c.selection_bg,T,fg);if(sel)t['--editor-selection']=sel;
 // Orca 1.4.312 drops --diff-<side> when the row tint it derives from it fails its contrast rules.
 repairDiff(t,dark);
 const status={added:c.green,modified:c.yellow,deleted:c.red,renamed:c.blue,untracked:c.teal,copied:c.green,ignored:c.overlay0};
 for(const [k,v] of Object.entries(status))t['--git-decoration-'+k]=readable(v,[T],dark,3);
 // herdr has no syntax colors; this maps its named hues the way its source themes color code.
 const code={comment:c.overlay0,'comment.block.documentation':c.overlay1,string:c.green,'constant.character.escape':c.peach,'constant.numeric':c.peach,
  constant:c.peach,'constant.language':c.peach,keyword:c.mauve,'keyword.control':c.mauve,storage:c.mauve,'storage.type':c.mauve,'keyword.operator':c.teal,
  'entity.name.function':c.blue,'support.function':c.blue,'entity.name.type':c.yellow,'support.type':c.yellow,variable:c.text,'support.variable':c.red,
  'support.type.property-name':c.teal,'entity.name.tag':c.mauve,'entity.other.attribute-name':c.yellow,'meta.decorator':c.peach};
 const tokenColors=Object.entries(code).map(([scope,v])=>({scope,settings:{foreground:readable(v,[T],dark,3),...(scope.startsWith('comment')?{fontStyle:'italic'}:{})}}));
 const terminal={background:T,foreground:fg,cursor:accent,cursorAccent:onAccent,selectionBackground:c.selection_bg,selectionForeground:fg};
 const hues={black:c.surface1,red:c.red,green:c.green,yellow:c.yellow,blue:c.blue,magenta:c.mauve,cyan:c.teal,white:c.subtext0};
 for(const name of ansi){
  const base=name==='brightBlack'?c.overlay0:name==='brightWhite'?c.text:hues[name.replace(/^bright/,'').replace(/^./,x=>x.toLowerCase())];
  terminal[name]=['black','white','brightWhite'].includes(name)?base:readable(base,[T],dark);
 }
 const slug='herdr-'+id;
 files.set('themes/'+slug+'.json',{base:dark?'dark':'light',tokens:t,tokenColors});
 files.set('themes/'+slug+'-terminal.json',{schemaVersion:1,mode:dark?'dark':'light',terminal});
 themes.push({id:slug,path:'themes/'+slug+'.json',title:'im-'+slug});
 terminals.push({id:slug+'-terminal',path:'themes/'+slug+'-terminal.json',title:'im-'+slug});
 void title;
}
assert.equal(themes.length,17);
const manifest={manifestVersion:2,id:'herdr-style',name:'im Herdr-style Themes',version:'1.0.1',execution:'data',
 description:'17 flat, single-surface app and terminal themes from herdr\'s built-in palettes, with an accent tab underline and bundled JetBrains Mono. Not affiliated with herdr.',
 license:'MIT AND Apache-2.0',repository:'https://github.com/im-adarsh/orca',engines:{orca:'>=1.4.253'},
 contributes:{themes,terminalThemes:terminals,
  fonts:[{family:'JetBrains Mono',faces:[{path:'fonts/JetBrainsMono-Variable.woff2',weight:'100 800'},{path:'fonts/JetBrainsMono-Italic-Variable.woff2',weight:'100 800',style:'italic'}]}]},
 capabilities:[]};
fs.rmSync(out,{recursive:true,force:true});
for(const [rel,v] of [['orca-plugin.json',manifest],...files]){const f=path.join(out,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n');}
fs.mkdirSync(path.join(out,'fonts'));fs.mkdirSync(path.join(out,'licenses'));
for(const f of ['JetBrainsMono-Variable.woff2','JetBrainsMono-Italic-Variable.woff2'])fs.copyFileSync(path.join(root,'fonts',f),path.join(out,'fonts',f));
for(const f of ['herdr-Apache-2.0.txt','JetBrainsMono-OFL.txt'])fs.copyFileSync(path.join(root,'licenses',f),path.join(out,'licenses',f));
fs.copyFileSync(path.join(root,'LICENSE'),path.join(out,'LICENSE'));
const setup=read('presets/herdr-setup.json');
fs.writeFileSync(path.join(out,'README.md'),`# im Herdr-style Themes

Seventeen flat themes in the style of [herdr](${source.repository}): the sidebar, tabs, panes and editor share one surface, thin dividers separate them, and the accent marks the active tab, focus rings and links. Not affiliated with herdr.

Choose the same **im-herdr-…** name for the app theme and the terminal theme. Requires Orca 1.4.253+.

## Finish the herdr look

Orca keeps these as your settings, so set them once:

${setup.checklist.map(s=>`- **${s.setting}:** ${s.value}${s.why?` (${s.why})`:''}`).join('\n')}

Orca's corner radius and pane borders are fixed by Orca and cannot be changed by a theme.

## Sources

Palettes: herdr \`${source.path}\` at commit \`${source.commit}\` (Apache-2.0, \`licenses/herdr-Apache-2.0.txt\`). herdr defines no code colors; the code colors map its named hues (mauve keywords, green strings, peach numbers, blue functions). Colors under Orca's contrast floors are lightened or darkened until Orca keeps them. JetBrains Mono: SIL OFL 1.1. Theme mapping: MIT.
`);
console.log('Generated '+themes.length+' herdr-style theme pairs in plugins/herdr-style.');
