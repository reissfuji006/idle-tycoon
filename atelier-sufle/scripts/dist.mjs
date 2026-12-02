// Assembles _site/, the only folder that is published: the pages and the assets visitors need,
// with JavaScript and CSS minified, and a public copy of the content without private settings.
// Nothing else (README, scripts, security rules, package files, source content) is published.
//
// Usage: npm run dist   (after npm run build)
import { rmSync, mkdirSync, cpSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(SITE, '_site');
const PUBLIC = ['index.html', 'de', 'zh-hant', 'zh-hans', 'impressum.html', 'datenschutz.html',
  'favicon.png', 'apple-touch-icon.png', 'robots.txt', 'sitemap.xml', 'assets'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const p of PUBLIC) cpSync(join(SITE, p), join(OUT, p), { recursive: true });

// Minify the site's own scripts and styles (vendor bundles are already minified).
const walk = dir => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
let saved = 0;
for (const file of walk(join(OUT, 'assets'))) {
  const ext = extname(file);
  if (!['.mjs', '.js', '.css'].includes(ext) || file.includes('/vendor/')) continue;
  const src = readFileSync(file, 'utf8');
  const { code } = await transform(src, {
    loader: ext === '.css' ? 'css' : 'js', minify: true, legalComments: 'none',
    ...(ext === '.css' ? {} : { format: 'esm', target: 'es2020' })
  });
  writeFileSync(file, code);
  saved += src.length - code.length;
}

// Public content (the admin mode's starting point): without the contact email or who published.
const content = JSON.parse(readFileSync(join(SITE, 'content/site.json'), 'utf8'));
delete content.settings.email;
if (content.meta) delete content.meta.by;
mkdirSync(join(OUT, 'content'));
writeFileSync(join(OUT, 'content/site.json'), JSON.stringify(content));

console.log(`_site/ ready (${walk(OUT).length} files, ${Math.round(saved / 1024)} KB removed by minification)`);
