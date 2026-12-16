// Builds plugins/im-mono-icons/preview.html. Each sample is drawn the way Orca draws a
// monochrome plugin icon: a span masked by the SVG and filled with the surrounding text colour.
// The masks are inlined because a browser refuses to load a file:// mask into a file:// page;
// Orca itself masks from a same-origin blob URL, so it reads the bundled assets directly.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = path.join(root, 'plugins/im-mono-icons');

const samples = ['main.go', 'index.ts', 'app.tsx', 'server.py', 'lib.rs', 'Main.java', 'App.swift', 'index.html',
  'style.css', 'package.json', 'tsconfig.json', 'Cargo.toml', 'go.mod', 'yarn.lock', 'Dockerfile', 'Makefile',
  'config.yaml', 'schema.sql', 'data.csv', 'notes.md', 'README.md', 'AGENTS.md', 'LICENSE', '.gitignore', '.env',
  'deploy.sh', 'logo.png', 'demo.mp4', 'theme.ttf', 'patch.diff', 'archive.tar.gz', 'main.tf', 'ui.psd', 'ubuntu.iso', 'track.mp3', 'app.wasm',
  'api.http', 'schema.graphql', 'cert.pem', 'Jenkinsfile', 'report.pdf', 'unknown.xyz'];

const used = new Set();
const cell = (variant, label, glyph) => {
  used.add(`${variant}/${glyph}`);
  return `<div class="item"><span class="icon g-${variant}-${glyph}"></span><span>${label}</span></div>`;
};

const maskRules = () => [...used].map((key) => {
  const data = fs.readFileSync(path.join(pkg, `assets/${key}.svg`)).toString('base64');
  const url = `url("data:image/svg+xml;base64,${data}")`;
  return `.g-${key.replace('/', '-')}{-webkit-mask-image:${url};mask-image:${url}}`;
}).join('');

const resolve = (theme, name) => {
  const lower = name.toLowerCase();
  const byName = theme.fileNames[lower];
  if (byName) return byName;
  const parts = lower.split('.');
  for (let i = 1; i < parts.length; i += 1) {
    const hit = theme.fileExtensions[parts.slice(i).join('.')];
    if (hit) return hit;
  }
  return theme.icons.file;
};

const section = (variant, id) => {
  const theme = JSON.parse(fs.readFileSync(path.join(pkg, `themes/${variant}.json`)));
  const glyph = (ref) => path.basename(ref, '.svg');
  const rows = [
    ...samples.map((name) => cell(variant, name, glyph(resolve(theme, name)))),
    cell(variant, 'folder', glyph(theme.icons.folder)),
    cell(variant, 'folder (open)', glyph(theme.icons['folder-open']))
  ];
  return `<section class="${variant}"><h2>${id}</h2><div class="grid">${rows.join('')}</div></section>`;
};

const sections = section('dark', 'im-mono-dark') + section('light', 'im-mono-light');

const html = '<!doctype html><html lang="en"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>im Mono File Icons</title><style>' +
  '*{box-sizing:border-box}body{margin:0;padding:32px;background:#101010;color:#eae8e6;font:14px/1.5 system-ui,sans-serif}' +
  'main{max-width:1200px;margin:auto}h1{font-size:28px;margin:0 0 8px}p{color:#8b9099;margin:0 0 24px}' +
  'section{padding:24px;border:1px solid #2b2f35;border-radius:12px;margin:20px 0}h2{font-size:18px;margin:0 0 20px}' +
  '.dark{background:#15181b;color:#c6ccd4}.light{background:#f7f8fa;color:#4a5058;border-color:#d7dbe0}' +
  '.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:16px}' +
  '.item{display:flex;align-items:center;gap:10px;min-width:0}.item span:last-child{overflow-wrap:anywhere}' +
  '.icon{display:inline-block;flex-shrink:0;width:18px;height:18px;background-color:currentColor;' +
  '-webkit-mask:center/contain no-repeat;mask:center/contain no-repeat}' +
  '@media(max-width:500px){body{padding:16px}section{padding:16px}.grid{grid-template-columns:1fr 1fr;gap:14px}' +
  '.item{font-size:12px;gap:7px}}' + maskRules() + '</style><main><h1>im Mono File Icons</h1>' +
  '<p>Original single-colour artwork on a 16&times;16 grid &middot; masked with the file tree&rsquo;s own text colour</p>' +
  sections + '</main></html>\n';

fs.writeFileSync(path.join(pkg, 'preview.html'), html);
console.log('Generated plugins/im-mono-icons/preview.html');
