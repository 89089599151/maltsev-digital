import { cpSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const read = file => readFileSync(join('web', file), 'utf8');
const page = read('index.html');
const files = new Set(['index.html', 'sitemap.xml', '404.html', 'assets/OFL.txt', 'assets/cover.jpg']);
for (const match of (page + read('style.css')).matchAll(/assets\/[\w.-]+|(?:main|price)\.js|style\.css/g)) files.add(match[0]);
for (const route of ['about', 'contacts', 'faq', 'portfolio', 'portfolio/maltsev-digital', 'privacy', 'services']) {
  files.add(route + '/index.html');
}
for (const file of files) assert(statSync(join('web', file)).size > 0, file);
for (const [, id] of page.matchAll(/href="#([^"]+)"/g)) assert(page.includes('id="' + id + '"'), id);
if (!process.argv.includes('--check')) {
  rmSync('dist', { recursive: true, force: true });
  cpSync('web', 'dist', { recursive: true });
}
