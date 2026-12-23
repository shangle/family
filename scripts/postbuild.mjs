// After build: SPA fallback for GitHub Pages + privacy audit of dist/
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist');
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const bad = [/\[REDACTED/i, /Resides in/i, /\bLiving\.\s/, /\b[\w.+-]+@[\w-]+\.\w{2,}\b/, /\(\d{3}\)\s?\d{3}-\d{4}/, /\bValedictorian\b/i];
let fail = 0;
for (const f of walk(dist).filter((f) => /\.(js|json|html|css)$/.test(f))) {
  const t = fs.readFileSync(f, 'utf8');
  for (const re of bad) if (re.test(t)) { console.error('PRIVACY FAIL', re, path.relative(dist, f)); fail++; }
}
// every living record in the bundle must carry only the minimal field set
const data = JSON.parse(fs.readFileSync('src/generated/data.json', 'utf8'));
const ok = new Set(['id', 'sex', 'living', 'famc', 'fams', 'surname', 'name']);
for (const p of Object.values(data.persons)) if (p.living) {
  const extra = Object.keys(p).filter((k) => !ok.has(k));
  if (extra.length || (!data.meta.showLiving && !/^Living /.test(p.name))) { console.error('PRIVACY FAIL living record', p.id, extra); fail++; }
}
if (fail) process.exit(1);
console.log('postbuild: 404.html written; privacy audit passed (' + data.meta.livingWithheld + ' living records minimized).');
