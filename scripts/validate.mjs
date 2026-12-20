// Validates data/*.json before build. Fails the build on broken data.
import { readFileSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const providers = read('providers.json');
const tariffs = read('tariffs.json');
const obce = read('obce.json');
const cov = read('coverage.json');
const errs = [];
const TECH = new Set(['optika', 'kabel', 'dsl', '5g', 'bezdrat', 'iptv']);
const pids = new Set(providers.map((p) => p.id));
const ids = new Set();
for (const p of providers) {
  for (const k of ['id', 'name', 'color', 'web', 'check']) if (!p[k]) errs.push(`provider ${p.id}: missing ${k}`);
  if (p.aff && !/^[0-9a-f]{8}$/.test(p.aff)) errs.push(`provider ${p.id}: bad a_bid`);
  if (p.affUrl && !/^https:\/\/(tracking\.affiliateport\.eu|www\.(kqzyfj|jdoqocy|tkqlhce|anrdoezrs|dpbolvw)\.com)\//.test(p.affUrl)) errs.push(`provider ${p.id}: affUrl must be an AffiliatePort or CJ tracking link`);
}
for (const t of tariffs) {
  if (ids.has(t.id)) errs.push(`duplicate tariff ${t.id}`);
  ids.add(t.id);
  if (!pids.has(t.provider)) errs.push(`${t.id}: unknown provider ${t.provider}`);
  if (!TECH.has(t.tech)) errs.push(`${t.id}: bad tech ${t.tech}`);
  if (t.price != null && (t.price < 1 || t.price > 5000)) errs.push(`${t.id}: price out of range`);
  for (const value of [t.installFee, t.modemMonthly, t.modemPromo?.price]) {
    if (value != null && (!Number.isFinite(value) || value < 0)) errs.push(`${t.id}: invalid equipment or installation cost`);
  }
  if (t.modemPromo && (!Number.isInteger(t.modemPromo.months) || t.modemPromo.months < 1 || t.modemPromo.months > 24 || t.modemPromo.price == null)) errs.push(`${t.id}: invalid modem promotion`);
  if (t.feeSource && !t.feeSource.startsWith('https://')) errs.push(`${t.id}: invalid fee source`);
  if (t.promo && (t.promo.months < 1 || t.promo.months > 24)) errs.push(`${t.id}: promo months`);
  if (!/^https:\/\//.test(t.source)) errs.push(`${t.id}: source must be https`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.verified)) errs.push(`${t.id}: verified date`);
  const age = (Date.now() - Date.parse(t.verified)) / 864e5;
  if (age > 62) errs.push(`${t.id}: price older than 62 days (${t.verified}) - run monthly price check`);
}
if (obce.length < 6000) errs.push(`obce.json has only ${obce.length} rows`);
const slugs = new Set();
for (const o of obce) { if (slugs.has(o.slug)) errs.push(`duplicate obec slug ${o.slug}`); slugs.add(o.slug); }
if (Object.keys(cov.obce).length < 3000) errs.push('coverage.json looks incomplete');
import { readdirSync } from 'node:fs';
const reviewDir = new URL('../src/content/recenze/', import.meta.url);
const reviewed = new Set(readdirSync(reviewDir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(new URL(f, reviewDir), 'utf8').match(/^provider:\s*"?([a-z0-9-]+)/m)?.[1]));
for (const p of providers) if ((p.aff || p.affUrl) && !reviewed.has(p.id)) errs.push(`partner ${p.id}: missing review in src/content/recenze`);
if (errs.length) { console.error('Data validation failed:\n- ' + errs.join('\n- ')); process.exit(1); }
console.log(`data ok: ${providers.length} providers, ${tariffs.length} tariffs, ${obce.length} obce, ${Object.keys(cov.obce).length} with coverage`);
