// Post-build check: every indexable page has title, description, canonical and exactly one h1.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist/', import.meta.url).pathname;
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : f.endsWith('.html') && files.push(p); } })(dist);
const errs = [];
const titles = new Map();
for (const f of files) {
  const h = readFileSync(f, 'utf8');
  if (/name="robots" content="noindex/.test(h) || f.includes('/go/')) continue;
  const rel = f.slice(dist.length - 1);
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (!title) errs.push(`${rel}: missing title`);
  else if (titles.has(title)) errs.push(`${rel}: duplicate title with ${titles.get(title)}`);
  else titles.set(title, rel);
  if (!desc || desc.length < 50) errs.push(`${rel}: description missing/short`);
  if (!/<link rel="canonical"/.test(h)) errs.push(`${rel}: missing canonical`);
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) errs.push(`${rel}: ${h1}x h1`);
}
console.log(`seo-lint: ${files.length} html files`);
if (errs.length) { console.error(errs.slice(0, 40).join('\n')); console.error(`${errs.length} problems`); process.exit(1); }
console.log('seo-lint ok');
