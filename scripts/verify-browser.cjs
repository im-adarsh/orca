const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const chrome=process.env.CHROME_PATH || (fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined);
 const browser=await chromium.launch({executablePath:chrome,headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:1100},deviceScaleFactor:1});
 fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+root+'/setup/index.html');
 const ids=await page.locator('#palette option').evaluateAll(options=>options.map(o=>({id:o.value,name:o.textContent})));
 const assets=path.join(process.env.ORCA_APP_PATH || '/Applications/Orca.app','Contents/Resources/app.asar.unpacked/out/renderer/assets');
 const {hostFilterSource,panelShell}=require('./host-contract.cjs');
 await page.addScriptTag({content:hostFilterSource(assets)});
 const cards=[];
 const {themes}=require('../legacy-orca-plugin.json').contributes;
 const palettes=await page.locator('#palettes').evaluate(el=>JSON.parse(el.textContent));
 assert.deepEqual(ids.map(p=>p.id).sort(),themes.map(p=>p.id).sort());
 function verifyPreview(el,{tokens,base,id}){
  const doc=el.ownerDocument;
  const swatch=doc.createElement('span');
  doc.body.append(swatch);
  function check(selector,property,key){
   const style=getComputedStyle(doc.querySelector(selector));
   if(!tokens[key])throw Error(id+' missing '+key);
   swatch.style.color=tokens[key];
   const expected=getComputedStyle(swatch).color;
   if(style[property]!==expected)throw Error([id,selector,property,style[property],key,expected].join(' '));
  }
  check('.tabbar','backgroundColor','--tab-bar');
  for(const [selector,key] of [['.tab:not(.inactive)','--tab-active'],['.tab.inactive','--tab-inactive']]){
   check(selector,'backgroundColor',key);
   check(selector,'color',key+'-foreground');
  }
  check('.worktree:not(.inactive)','backgroundColor','--worktree-sidebar-active');
  check('.worktree:not(.inactive)','borderTopColor','--worktree-sidebar-active-border');
  if(!parseFloat(getComputedStyle(doc.querySelector('.worktree:not(.inactive)')).borderTopWidth))throw Error(id+' missing worktree border');
  check('.editor','backgroundColor','--editor-surface');
  check('.terminal','backgroundColor','--editor-surface');
  swatch.remove();
  const surfaces=['body','.titlebar','.projects','.files','.editor','.terminal','.footer','.card'].map(selector=>getComputedStyle(doc.querySelector(selector)).backgroundColor);
  if(new Set(surfaces).size<5 || doc.documentElement.dataset.theme!==id || getComputedStyle(doc.documentElement).colorScheme!==base || doc.documentElement.scrollWidth>innerWidth)throw Error('Preview mismatch or overflow: '+id);
 }
 for(const {id,name} of ids){
  const p=palettes.find(p=>p.id===id);
  const theme=JSON.parse(fs.readFileSync(path.join(root,themes.find(t=>t.id===id).path),'utf8'));
  assert.deepEqual(p.tokens,theme.tokens,id);
  assert.equal(p.base,theme.base,id);
  await page.selectOption('#palette',id);
  const filtered=await page.evaluate(({tokens,base})=>window.hostFilter(tokens,base,{},window.hostProbe),p);
  assert.deepEqual(filtered,theme.tokens,id+' host filter');
  await page.locator('.workspace').evaluate(verifyPreview,p);
  const png=await page.locator('.workspace').screenshot();
  if(['islands-dark','islands-light'].includes(id))fs.writeFileSync(path.join(root,'artifacts',id+'.png'),png);
  cards.push({name,png:png.toString('base64')});
  console.log(name+': browser retained all '+Object.keys(filtered).length+' tokens; preview matched theme');
 }
 await page.selectOption('#palette','im-daylight');
 await page.locator('#palette-search').fill('catppuccin');
 if(await page.locator('#palette option').count()!==3)throw Error('Search must show two Catppuccin matches and preserve the current theme');
 if(await page.locator('#palette').inputValue()!=='im-daylight')throw Error('Searching must not change the current theme');
 await page.selectOption('#palette','im-catppuccin-latte');
 if(await page.locator('#palette optgroup[label="Current palette"]').count()!==0)throw Error('Choosing a search match must remove the old current group');
 if(await page.locator('#pairing-mode').textContent()!=='light'||await page.locator('#pairing-name').textContent()!=='im-catppuccin-latte')throw Error('Pairing guidance must follow the selected palette and its mode');
 await page.locator('#palette-search').fill('no-matching-palette');
 if(await page.locator('#palette-results').textContent()!=='0 of '+ids.length+' palettes')throw Error('No-match search feedback is incorrect');
 if(await page.locator('#palette').inputValue()!=='im-catppuccin-latte')throw Error('No-match search lost the current palette');
 await page.locator('#palette-search').fill('');
 if(await page.locator('#palette option').count()!==ids.length)throw Error('Clearing search must restore every theme');
 await page.setViewportSize({width:1280,height:1100});
 await page.selectOption('#palette','jetbrains-dark');
 await page.evaluate(()=>document.fonts.ready);
 const fullHeight=await page.evaluate(()=>document.documentElement.scrollHeight);
 await page.setViewportSize({width:1280,height:fullHeight});
 await page.screenshot({path:path.join(root,'artifacts/setup-desktop.png')});
 // Exercise the same CSP and opaque-origin frame wrapper used by installed plugins.
 const wrap=panelShell(path.resolve(assets,'../..'));
 const setup=fs.readFileSync(path.join(root,'setup/index.html'),'utf8');
 const shell=await browser.newPage({viewport:{width:420,height:1000}});
 shell.on('pageerror',e=>errors.push(e.message));
 await shell.setContent('<iframe id="host-panel" sandbox="allow-scripts" style="width:100%;height:940px;border:0"></iframe>');
 const frame=shell.frameLocator('#host-panel');
 for(const p of palettes){
  const html=wrap(setup,p.base,p.tokens);
  assert(html.includes('--orca-background:'+p.tokens['--background']));
  await shell.locator('#host-panel').evaluate((el,html)=>new Promise(resolve=>{
   el.onload=()=>resolve();
   el.srcdoc=html;
  }),html);
  assert.equal(await frame.locator('#palette').inputValue(),p.id,'Setup panel did not inherit '+p.id);
 }
 for(const p of palettes){
  await frame.locator('#palette').selectOption(p.id);
  await frame.locator('.workspace').evaluate(verifyPreview,p);
 }
 await frame.locator('#palette').selectOption('jetbrains-dark');
 await shell.screenshot({path:path.join(root,'artifacts/setup-sandbox.png')});
 console.log('Installed Orca CSP and sandbox wrapper: all theme choices work without overflow.');
 for(const width of [360,768]){await page.setViewportSize({width,height:1000});const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow)throw Error('Horizontal overflow at '+width);}
 if(errors.length)throw Error(errors.join('\n'));
 const sheet=await browser.newPage({viewport:{width:1440,height:1360},deviceScaleFactor:1});
 const html='<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:36px;background:#e8eaed;color:#25282f;font:15px Inter,Arial,sans-serif}h1{margin:0 0 10px;font-size:28px}p{margin:0 0 24px;color:#555c67}main{display:grid;grid-template-columns:1fr 1fr;gap:26px}h2{font-size:19px;margin:0 0 10px}img{width:100%;display:block;border-radius:7px}footer{margin-top:24px;color:#555c67;font-size:12px}</style></head><body><h1>im Theme Collection</h1><p>'+ids.length+' matched app and terminal palettes · Verified with installed Orca theme filter</p><main>'+cards.map(c=>'<article><h2>'+c.name+'</h2><img src="data:image/png;base64,'+c.png+'"></article>').join('')+'</main><footer>Rendered setup-panel previews. Orca controls the actual app layout; fonts and opacity are selected in its settings.</footer></body></html>';
 await sheet.setContent(html);await sheet.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
 await sheet.locator('body').screenshot({path:path.join(root,'artifacts/themes.png')});
 console.log('Setup panel verified at desktop, tablet, and narrow widths; no browser script errors.');
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
