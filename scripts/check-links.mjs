// Checks that every internal link in dist/ points to a built page or asset. Run after `npm run build`.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = 'dist';
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); });
walk(dist);
const html = files.filter((f) => f.endsWith('.html'));
const resolves = (href) => {
  const path = decodeURI(href.split('#')[0].split('?')[0]);
  if (path === '/' ) return existsSync(join(dist, 'index.html'));
  return existsSync(join(dist, path)) || existsSync(join(dist, path + '.html')) || existsSync(join(dist, path, 'index.html'));
};
let bad = 0, count = 0;
for (const f of html) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    count++;
    if (m[1].startsWith('/api/')) continue;
    if (!resolves(m[1])) { bad++; console.log(`BROKEN ${m[1]} in ${f}`); }
  }
}
console.log(`${html.length} pages, ${count} internal links checked, ${bad} broken`);
process.exit(bad ? 1 : 0);
