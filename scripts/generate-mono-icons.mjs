// Draws the im Mono File Icons artwork and themes. Every glyph is stroked with `currentColor`
// only, which is what Orca 1.4.312 requires to mask an icon with the tree's own text colour
// instead of pasting it as a static image (Evidence ev_bdee851d3ebb13aea01e1cb5b2245631321a4de921f990b9b5e6647c2fbf8d7e).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = path.join(root, 'plugins/im-mono-icons');

// 16x16 grid. Keep every feature >= 2 units apart: the tree draws these at 12-16 CSS px.
const glyphs = {
  file: ['M9.3 1.9H5.2a1.4 1.4 0 0 0-1.4 1.4v9.4a1.4 1.4 0 0 0 1.4 1.4h5.6a1.4 1.4 0 0 0 1.4-1.4V4.6z', 'M9.3 1.9v2.7h2.9'],
  folder: ['M1.9 12.6V3.6a1.2 1.2 0 0 1 1.2-1.2h2.7l1.5 1.9h5.6a1.2 1.2 0 0 1 1.2 1.2v7.1a1.2 1.2 0 0 1-1.2 1.2H3.1a1.2 1.2 0 0 1-1.2-1.2z'],
  'folder-open': ['M1.9 12.4V3.6a1.2 1.2 0 0 1 1.2-1.2h2.7l1.5 1.9h5.6a1.2 1.2 0 0 1 1.2 1.2v1.2', 'M2.2 13.6l1.6-5.3a1.2 1.2 0 0 1 1.15-.85h8.9a.9.9 0 0 1 .86 1.16l-1.45 4.8a1.2 1.2 0 0 1-1.15.85H3.1a.9.9 0 0 1-.9-.81z'],
  code: ['m5.4 5.2-3 2.8 3 2.8', 'm10.6 5.2 3 2.8-3 2.8', 'm9.2 3.6-2.4 8.8'],
  braces: ['M6.6 2.4h-.7a1.5 1.5 0 0 0-1.5 1.5v2A1.5 1.5 0 0 1 2.9 8a1.5 1.5 0 0 1 1.5 1.5v2.6a1.5 1.5 0 0 0 1.5 1.5h.7', 'M9.4 2.4h.7a1.5 1.5 0 0 1 1.5 1.5v2A1.5 1.5 0 0 0 13.1 8a1.5 1.5 0 0 0-1.5 1.5v2.6a1.5 1.5 0 0 1-1.5 1.5h-.7'],
  brackets: ['M6.4 2.4H4.1v11.2h2.3', 'M9.6 2.4h2.3v11.2H9.6'],
  markup: ['m6.2 4.2-3.8 3.8 3.8 3.8', 'm9.8 4.2 3.8 3.8-3.8 3.8'],
  terminal: ['m3.4 4.8 2.9 3.2-2.9 3.2', 'M8.2 11.4h4.4'],
  brush: ['M8 2.2 3.4 8.6a4.6 4.6 0 1 0 9.2 0z', 'M3.1 10.4h9.8'],
  sliders: ['M2.4 5.2h11.2', 'M2.4 10.8h11.2', 'M6.2 3.6v3.2', 'M10.2 9.2v3.2'],
  list: ['M6.6 4.2h7', 'M6.6 8h7', 'M6.6 11.8h7', 'M3 4.2h.02', 'M3 8h.02', 'M3 11.8h.02'],
  text: ['M3 3.4h10', 'M3 6.6h10', 'M3 9.8h7.4', 'M3 13h4.6'],
  archive: ['M2.2 2.8h11.6v3.4H2.2z', 'M3.4 6.2h9.2v6.2a1.2 1.2 0 0 1-1.2 1.2H4.6a1.2 1.2 0 0 1-1.2-1.2z', 'M6.6 9.2h2.8'],
  image: ['M2.6 3.2h10.8a.8.8 0 0 1 .8.8v8a.8.8 0 0 1-.8.8H2.6a.8.8 0 0 1-.8-.8V4a.8.8 0 0 1 .8-.8z', 'M5.6 6.8h.02', 'm2.2 11.4 3-3 2.6 2.6', 'm8.4 11.8 2.4-2.4 3 2.8'],
  video: ['M2.6 3.4h8a.8.8 0 0 1 .8.8v7.6a.8.8 0 0 1-.8.8h-8a.8.8 0 0 1-.8-.8V4.2a.8.8 0 0 1 .8-.8z', 'm11.4 9.4 2.8 1.9V4.7l-2.8 1.9z'],
  audio: ['M3 6.6v2.8', 'M6 4v8', 'M9 5.6v4.8', 'M12 7.2v1.6'],
  binary: ['M3 3.4h3.2v4.2H3z', 'M9.8 8.4h3.2v4.2H9.8z', 'M9.8 3.4h3.2', 'M11.4 3.4v4.2', 'M3 12.6h3.2', 'M4.6 8.4v4.2'],
  data: ['M8 2.4c3 0 5.2.8 5.2 1.8S11 6 8 6 2.8 5.2 2.8 4.2 5 2.4 8 2.4z', 'M2.8 4.2V8c0 1 2.2 1.8 5.2 1.8s5.2-.8 5.2-1.8V4.2', 'M2.8 8v3.8c0 1 2.2 1.8 5.2 1.8s5.2-.8 5.2-1.8V8'],
  table: ['M2.4 3.4h11.2v9.2H2.4z', 'M2.4 6.6h11.2', 'M2.4 9.8h11.2', 'M6.4 6.6v6'],
  chart: ['M2.4 13.4h11.2', 'M4.4 13.4V8.6', 'M8 13.4V4.2', 'M11.6 13.4v-3'],
  font: ['m3.4 13 4.2-10.2L11.8 13', 'M5.2 9.4h5.6'],
  diff: ['M2.4 4.6h5.6', 'M5.2 1.8v5.6', 'M8 11.4h5.6'],
  link: ['M6.6 9.4a2.8 2.8 0 0 0 4 0l2-2a2.83 2.83 0 0 0-4-4l-1.2 1.2', 'M9.4 6.6a2.8 2.8 0 0 0-4 0l-2 2a2.83 2.83 0 0 0 4 4l1.2-1.2'],
  lock: ['M3.6 7.2h8.8v6.4H3.6z', 'M5.6 7.2V5a2.4 2.4 0 0 1 4.8 0v2.2'],
  key: ['M9.8 2.6a3.6 3.6 0 1 1-3.1 5.4l-4.5 4.5v2h2v-2h2v-2h1.5', 'M11 5.4h.02'],
  shield: ['M8 1.8 13.2 4v4.2c0 3.2-2.2 5.4-5.2 6.2-3-.8-5.2-3-5.2-6.2V4z'],
  gear: ['M8 5.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z', 'M8 1.6v2', 'M8 12.4v2', 'M1.6 8h2', 'M12.4 8h2', 'm3.5 3.5 1.4 1.4', 'm11.1 11.1 1.4 1.4', 'm12.5 3.5-1.4 1.4', 'm4.9 11.1-1.4 1.4'],
  package: ['M8 1.8 13.6 5v6L8 14.2 2.4 11V5z', 'M2.4 5 8 8.2 13.6 5', 'M8 8.2v6'],
  branch: ['M2.6 4.4a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0', 'M9.8 4.4a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0', 'M2.6 12.6a1.8 1.8 0 1 0 3.6 0 1.8 1.8 0 1 0-3.6 0', 'M4.4 6.2v4.6', 'M11.6 6.2v1.2a2.4 2.4 0 0 1-2.4 2.4H6.8'],
  container: ['M2.2 7.4h11.6v3a2.4 2.4 0 0 1-2.4 2.4H4.6a2.4 2.4 0 0 1-2.4-2.4z', 'M5 7.4V4.6', 'M8 7.4V4.6', 'M11 7.4V4.6'],
  wrench: ['M10.2 2.4a3.6 3.6 0 0 0-3.1 5.4l-4.6 4.6 1.4 1.4 4.6-4.6a3.6 3.6 0 0 0 4.9-4.3l-2.2 2.2-2-2z'],
  bolt: ['M9.4 1.8 3.6 9.2h4L6.6 14.2l5.8-7.4h-4z'],
  book: ['M2.4 3.2h3.8A1.8 1.8 0 0 1 8 5v8.2a1.4 1.4 0 0 0-1.4-1.4H2.4z', 'M13.6 3.2H9.8A1.8 1.8 0 0 0 8 5v8.2a1.4 1.4 0 0 1 1.4-1.4h4.2z'],
  globe: ['M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z', 'M2.2 8h11.6', 'M8 2c1.6 1.8 2.4 3.8 2.4 6S9.6 12.2 8 14c-1.6-1.8-2.4-3.8-2.4-6S6.4 3.8 8 2z'],
  sparkle: ['M8 1.8c.6 3.2 2.4 5 5.6 5.6-3.2.6-5 2.4-5.6 5.6-.6-3.2-2.4-5-5.6-5.6 3.2-.6 5-2.4 5.6-5.6z', 'M13 11.6c.25 1 .75 1.5 1.75 1.75-1 .25-1.5.75-1.75 1.75-.25-1-.75-1.5-1.75-1.75 1-.25 1.5-.75 1.75-1.75z'],
  disc: ['M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z', 'M8 6.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z'],
  cloud: ['M4.6 12.6a3.4 3.4 0 0 1-.4-6.78A4.4 4.4 0 0 1 12.4 6.4a2.9 2.9 0 0 1 .2 6.2z'],
  pen: ['m11.2 1.9 2.9 2.9-8.6 8.6-3.6.7.7-3.6z', 'm9.4 3.7 2.9 2.9']
};

// The glyph each mapping uses. One source of truth: assets and both theme files come from here.
const extensions = {
  text: 'txt log text nfo dat doc docx odt rtf pdf',
  book: 'md markdown mdx rst rest tex adoc',
  code: 'js jsx mjs cjs ts tsx mts cts java class cs csx c h cc cpp cxx c++ hpp hh hxx go py pyi pyw rb rake rs kt kts dart lua r ex exs erl hrl hs lhs clj cljs cljc scala sc sml ml mli fs fsx fsi php phtml svelte vue swift pl pm nim zig v sol groovy gvy astro',
  braces: 'json jsonc json5 geojson ipynb-json edn graphql gql proto map',
  markup: 'html htm xhtml xml xaml plist jsp jspx dtd xsd wsdl',
  brush: 'css scss sass less styl',
  terminal: 'sh bash zsh fish command ps1 bat cmd',
  sliders: 'toml properties ini cfg conf env cnf config settings gradle',
  list: 'yaml yml',
  archive: 'zip gz bz2 xz tar tgz 7z rar jar war ear zst',
  image: 'png jpg jpeg gif webp bmp ico icns avif tif tiff heic svg',
  video: 'mp4 mov mkv webm avi m4v',
  audio: 'mp3 wav flac m4a ogg opus aac',
  binary: 'bin so dylib dll exe wasm o a lib',
  data: 'db sqlite sqlite3 sql ddl',
  table: 'csv tsv xls xlsx ods',
  chart: 'ipynb ppt pptx odp',
  font: 'ttf otf woff woff2 eot',
  diff: 'patch diff',
  link: 'http rest-http url',
  lock: 'lock',
  container: 'dockerfile',
  brackets: 'regex regexp',
  disc: 'iso dmg img vmdk',
  cloud: 'tf tfvars tfstate hcl',
  pen: 'psd ai sketch fig xd eps',
  shield: 'pem crt cer key pub gpg asc p12 pfx'
};

const fileNames = {
  branch: '.gitignore .gitattributes .gitmodules .gitkeep',
  gear: '.editorconfig .npmrc .nvmrc .yarnrc .yarnrc.yml .prettierrc .prettierrc.json .eslintrc .eslintrc.json .eslintrc.js eslint.config.js eslint.config.mjs biome.json components.json angular.json config.json config.yaml config.yml tsconfig.json jsconfig.json',
  key: '.env .env.local .env.example .env.production',
  package: 'package.json composer.json deno.json deno.jsonc go.mod go.sum go.work go.work.sum cargo.toml pyproject.toml requirements.txt pipfile gemfile pubspec.yaml build.gradle settings.gradle pom.xml manifest.mf',
  lock: 'package-lock.json cargo.lock poetry.lock pipfile.lock gemfile.lock pubspec.lock bun.lock yarn.lock pnpm-lock.yaml',
  container: 'dockerfile containerfile docker-compose.yml docker-compose.yaml compose.yml compose.yaml',
  wrench: 'makefile gnumakefile cmakelists.txt justfile rakefile gradlew gradlew.bat',
  bolt: 'jenkinsfile procfile',
  book: 'readme readme.md readme.rst changelog.md contributing.md',
  sparkle: 'agents.md claude.md',
  shield: 'license license.txt license.md notice notice.txt copying .htaccess .htpasswd',
  globe: 'robots.txt',
  image: 'favicon.ico',
  markup: 'workspace.xml modules.xml'
};

const invert = (table) => Object.fromEntries(
  Object.entries(table).flatMap(([glyph, keys]) => keys.split(' ').map((key) => [key, glyph]))
);

// Light-on-dark strokes read heavier than dark-on-light ones, so each variant gets its own weight.
const variants = [
  {id: 'im-mono-dark', dir: 'dark', width: '1.3', theme: 'themes/dark.json'},
  {id: 'im-mono-light', dir: 'light', width: '1.55', theme: 'themes/light.json'}
];

const render = (paths, width) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor"' +
  ` stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">` +
  paths.map((d) => `<path d="${d}"/>`).join('') + '</svg>\n';

const assets = [];
fs.rmSync(path.join(pkg, 'assets'), {recursive: true, force: true});
for (const variant of variants) {
  fs.mkdirSync(path.join(pkg, 'assets', variant.dir), {recursive: true});
  for (const [name, paths] of Object.entries(glyphs)) {
    const localPath = `assets/${variant.dir}/${name}.svg`;
    const svg = render(paths, variant.width);
    fs.writeFileSync(path.join(pkg, localPath), svg);
    assets.push({localPath, glyph: name, variant: variant.id,
      sha256: crypto.createHash('sha256').update(svg).digest('hex'), bytes: Buffer.byteLength(svg), modified: false});
  }
  const ref = (glyph) => `assets/${variant.dir}/${glyph}.svg`;
  const map = (table) => Object.fromEntries(Object.entries(invert(table)).map(([key, glyph]) => [key, ref(glyph)]));
  fs.mkdirSync(path.join(pkg, 'themes'), {recursive: true});
  fs.writeFileSync(path.join(pkg, variant.theme), JSON.stringify({
    schemaVersion: 1,
    icons: {file: ref('file'), folder: ref('folder'), 'folder-open': ref('folder-open')},
    fileNames: map(fileNames),
    fileExtensions: map(extensions),
    folderNames: {},
    folderNamesExpanded: {}
  }, null, 2) + '\n');
}

fs.writeFileSync(path.join(pkg, 'provenance.json'), JSON.stringify({
  schemaVersion: 1,
  package: 'im-mono-icons',
  version: JSON.parse(fs.readFileSync(path.join(pkg, 'orca-plugin.json'))).version,
  origin: 'original artwork drawn by scripts/generate-mono-icons.mjs; no upstream icon set, brand logo or app icon is included',
  license: 'MIT',
  assets
}, null, 2) + '\n');

console.log(`Generated ${assets.length} SVGs and ${variants.length} icon themes for im-mono-icons.`);
