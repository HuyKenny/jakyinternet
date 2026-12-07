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
// every redirect target must exist, every internal link must not point at a redirected or missing page
const redirects = new Map();
try {
  for (const l of readFileSync(join(dist, '_redirects'), 'utf8').split('\n')) {
    const [from, to] = l.trim().split(/\s+/);
    if (from && to) redirects.set(from, to);
  }
} catch {}
const exists = (u) => { try { return statSync(join(dist, u, u.endsWith('/') ? 'index.html' : '')).isFile(); } catch { return false; } };
for (const to of new Set(redirects.values())) if (!exists(to)) errs.push(`_redirects target missing: ${to}`);
const bad = new Map();
for (const f of files) {
  if (f.includes('/go/')) continue;
  for (const m of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)"/g)) {
    const u = m[1];
    if (u.startsWith('/go/') || u.startsWith('/data/') || /\.[a-z0-9]+$/i.test(u)) continue;
    if (redirects.has(u) || !exists(u)) bad.set(u, f.slice(dist.length - 1));
  }
}
for (const [u, f] of bad) errs.push(`broken/redirected internal link ${u} (e.g. in ${f})`);
console.log(`seo-lint: ${files.length} html files`);
if (errs.length) { console.error(errs.slice(0, 40).join('\n')); console.error(`${errs.length} problems`); process.exit(1); }
console.log('seo-lint ok');
