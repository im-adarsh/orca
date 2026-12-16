const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// Orca 1.4.312, see docs/rea/islands-variants.json. Fail closed on bundle changes.
function section(source, start, end) {
  const i = source.indexOf(start), j = source.indexOf(end, i);
  assert(i >= 0 && j > i, 'Review Orca extraction at ' + start);
  return source.slice(i, j);
}
function hostFilterSource(assets) {
  const source = fs.readFileSync(path.join(assets, 'use-reduce-visual-effects-DSFnzv0d.js'), 'utf8');
  const client = fs.readFileSync(path.join(assets, 'client-GTBRo19I.js'), 'utf8');
  // Include the client's color validator, canvas probe, contrast, compositing and mix.
  const colors = section(client, 'var MZt=256,', 'function nQt(');
  const rules = section(source, 'var ht=4.5', 'var W={codecs:');
  const required = section(source, 'Lt=[`--background`', ',Rt=');
  const filter = section(source, 'function qt(', 'var Qt=`--worktree-host-pill');
  return `(() => {
    ${colors}
    const A=DM, d=$Zt, L=eQt, w=tQt;
    ${rules}
    const ${required};
    ${filter}
    globalThis.hostFilter=Zt;
    globalThis.hostProbe=XZt;
  })();`;
}

// The unpacked shared tree no longer ships the panel shell. Read its packed main
// chunk directly, without launching Electron or loading any main-process modules.
function panelShell(out) {
  const fd = fs.openSync(path.resolve(out, '../../app.asar'), 'r');
  let source;
  try {
    const read = (offset, size) => {
      const buffer = Buffer.alloc(size);
      assert.equal(fs.readSync(fd, buffer, 0, size, offset), size);
      return buffer;
    };
    const header = read(0, 16);
    const archive = JSON.parse(read(16, header.readUInt32LE(12)));
    const chunk = archive.files.out.files.main.files.chunks.files['main-lazy-plugins-CGQR24_2.js'];
    source = read(8 + header.readUInt32LE(4) + Number(chunk.offset), chunk.size).toString();
  } finally {
    fs.closeSync(fd);
  }
  const assets = path.join(out, 'renderer/assets');
  const app = fs.readFileSync(path.join(assets, 'App-BM7J26Zq.js'), 'utf8');
  const frame = fs.readFileSync(path.join(assets, 'use-plugin-frame-entry-DZryGd0d.js'), 'utf8');
  assert(frame.includes('sandbox:`allow-scripts`') && frame.includes('wO as ge') && app.includes('YRe as wO'));
  const tokens = section(app, 'YRe=[`--background`', ',XRe=');
  const inject = section(frame, 'var kn=`/*__ORCA_PANEL_TOKENS__*/', 'function Y()');
  const policy = section(source, "ue=`default-src 'none'", ';function me(');
  const shell = section(source, 'function he(e,t=`panel`)', 'var ge=`default-src');
  // Run the shipped CSP, shell and token injector. Omit the privileged RPC bridge.
  return vm.runInNewContext(`const ${policy},${tokens},ge=YRe;
    function me(){return ''}
    ${shell}
    (html,base,values)=>{
      const document={documentElement:{classList:{contains:key=>key===base}}};
      const getComputedStyle=()=>({getPropertyValue:key=>values[key]??''});
      ${inject}
      return jn(he(html));
    }`, {}, {timeout:1000});
}
function hostModule(api,modern,legacy) {
  return require(path.join(api,fs.existsSync(path.join(api,modern+'.js'))?modern:legacy));
}
module.exports = {hostFilterSource,hostModule,panelShell};
