import { pragueDay, priceAt } from './costs';
import providersJson from '../../data/providers.json';
import tariffsJson from '../../data/tariffs.json';
import obceJson from '../../data/obce.json';
import coverageJson from '../../data/coverage.json';
import regionalJson from '../../data/regional.json';

export type Tech = 'optika' | 'kabel' | 'dsl' | '5g' | 'bezdrat' | 'iptv';

export interface Provider {
  id: string;
  name: string;
  color: string;
  ink: string;
  web: string;
  check: string;
  pricelist: string;
  aff: string | null;
  /** Full tracking URL for networks other than eHub (AffiliatePort, CJ). */
  affUrl?: string;
  blurb: string;
  techs: Tech[];
}

export interface Tariff {
  id: string;
  provider: string;
  name: string;
  tech: Tech;
  down: number | null;
  up: number | null;
  price: number | null;
  promo: { price: number; months: number } | null;
  commitment: number;
  promoUntil?: string;
  modemUntil?: string;
  modemMonthly?: number;
  modemPromo?: { price: number; months: number };
  installFee?: number;
  feeSource?: string;
  router: string | null;
  install: string | null;
  tv: { name: string; channels: number; included: boolean } | null;
  note: string;
  source: string;
  verified: string;
}

export interface Obec {
  kod: string;
  nazev: string;
  slug: string;
  dup?: boolean;
  okres: string;
  kraj: string;
  v: string;
  pop: number;
  lat: number | null;
  lon: number | null;
  x?: number | null;
  y?: number | null;
}

export interface CovProvider { id?: string; name?: string; n: number; down: number; up: number }
export interface Cov { n: number; down: number; p: CovProvider[] }

export const providers = providersJson as Provider[];
const buildDay=pragueDay();
export const tariffs = (tariffsJson as Tariff[]).map(t=>priceAt(t,buildDay));
// Prefer the customary Czech locative where the registry supplies a variant.
const locative: Record<string, string> = { Brno: 'v Brně', Chomutov: 'v Chomutově', Cheb: 'v Chebu' };
export const obce = (obceJson as Obec[]).map((o) => ({
  ...o, v: locative[o.nazev] ?? o.v.replace(/^ve Ch([aeiouyáéíóúůýě])/i, 'v Ch$1').replace(/\/[^\s/]+/g, ''),
}));
export const coverage = coverageJson as { meta: { source: string; months: string[]; tests: number; generated: string }; obce: Record<string, Cov> };
const regional = regionalJson as Record<string, string[]>;

/** Providers that sell internet access (TV-only services like Oneplay are excluded). */
export const internetProviders = providers.filter((p) => p.techs.some((t) => t !== 'iptv'));
export const providerById = Object.fromEntries(providers.map((p) => [p.id, p])) as Record<string, Provider>;

export const TECH: Record<Tech, { label: string; short: string; slug: string; desc: string }> = {
  optika: { label: 'Optika', short: 'Optika', slug: 'opticky-internet', desc: 'Optický kabel až do bytu. Nejrychlejší a nejstabilnější, upload často stejný jako download.' },
  kabel: { label: 'Kabelový internet', short: 'Kabel', slug: 'kabelovy-internet', desc: 'Koaxiální rozvod kabelové televize v domě. Rychlý download, slabší upload.' },
  dsl: { label: 'DSL (telefonní linka)', short: 'DSL', slug: 'dsl-internet', desc: 'Přes měděnou telefonní linku sítě CETIN. Dostupné skoro všude, rychlost závisí na vzdálenosti od ústředny.' },
  '5g': { label: '5G internet domů', short: '5G', slug: '5g-internet-domu', desc: 'Modem se SIM kartou, který zapojíte do zásuvky. Bez technika a vrtání, rychlost kolísá podle signálu.' },
  bezdrat: { label: 'Bezdrátový internet', short: 'Bezdrát', slug: 'bezdratovy-internet', desc: 'Pevná anténa na střeše míří na vysílač poskytovatele. Typické řešení pro vesnice a rodinné domy.' },
  iptv: { label: 'Internetová televize', short: 'TV', slug: 'internetova-televize', desc: 'Televize přes internet v aplikaci nebo set-top boxu.' },
};

// NejPřipojení resells DSL on the CETIN network, available almost everywhere
export const NATIONAL = ['o2', 'tmobile', 'vodafone', 'nejpripojeni'];
export const VERIFIED = tariffs.reduce((m, t) => (t.verified > m ? t.verified : m), '');

export { cost24 } from './costs';

export function monthlyNow(t: Tariff): number | null {
  return t.promo ? t.promo.price : t.price;
}

export const kc = (n: number) => n.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
export const mbps = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('cs-CZ')} Gb/s` : `${n} Mb/s`);

export function czDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
}

const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
export function monthName(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Which of our providers make sense in a municipality. */
export function providersIn(o: Obec): { id: string; measured?: CovProvider; why: 'mereni' | 'pokryti' | 'celostatni' }[] {
  const cov = coverage.obce[o.kod];
  const out: { id: string; measured?: CovProvider; why: 'mereni' | 'pokryti' | 'celostatni' }[] = [];
  for (const p of providers) {
    const m = cov?.p.find((x) => x.id === p.id);
    if (m) out.push({ id: p.id, measured: m, why: 'mereni' });
    else if ((regional[p.id] || []).includes(o.nazev)) out.push({ id: p.id, why: 'pokryti' });
    else if (NATIONAL.includes(p.id)) out.push({ id: p.id, why: 'celostatni' });
  }
  return out.sort((a, b) => (b.measured?.n ?? 0) - (a.measured?.n ?? 0));
}

/** Tariffs plausible in the municipality: national DSL/5G/wireless everywhere, wired tech only where the provider was measured. */
export function tariffsIn(o: Obec): Tariff[] {
  const ps = providersIn(o);
  const ids = new Set(ps.map((p) => p.id));
  const measured = new Set(ps.filter((p) => p.why !== 'celostatni').map((p) => p.id));
  return tariffs.filter((t) => {
    if (t.tech === 'iptv' || !ids.has(t.provider)) return false;
    if (NATIONAL.includes(t.provider) && (t.tech === 'optika' || t.tech === 'kabel')) return measured.has(t.provider) && o.pop >= 3000;
    return true;
  });
}

export function localIsps(o: Obec): CovProvider[] {
  return (coverage.obce[o.kod]?.p || []).filter((p) => p.name);
}

/** Municipalities that get their own page (enough people and data to say something useful). */
export const obcePages = obce.filter((o) => o.pop >= 1000 && (coverage.obce[o.kod]?.n ?? 0) >= 10);

/** Pages worth indexing: enough measurements and more than one network, otherwise the page is mostly template. */
export function isIndexed(o: Obec): boolean {
  const c = coverage.obce[o.kod];
  return !!c && c.n >= 50 && c.p.length >= 2;
}
export const obceIndexed = obcePages.filter(isIndexed);

export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Regions with a hub page (Prague is a single municipality, it has no hub). */
export const hasKrajHub = (k: string) => obcePages.filter((o) => o.kraj === k).length >= 3;
export const krajSlug = (k: string) => slugify(k.replace(/^Hlavní město /, ''));

/** Weighted median of town medians for a group of municipalities. */
export function groupMedian(list: Obec[]): { n: number; down: number } {
  const xs = list.map((o) => coverage.obce[o.kod]).filter(Boolean).map((c) => [c.down, c.n] as [number, number]).sort((a, b) => a[0] - b[0]);
  const tot = xs.reduce((t, x) => t + x[1], 0);
  let run = 0;
  for (const [v, w] of xs) { run += w; if (run >= tot / 2) return { n: tot, down: v }; }
  return { n: 0, down: 0 };
}

/** The k geographically nearest municipalities with a page (S-JTSK coordinates), falling back to the district. */
export function nearestPages(o: Obec, k = 8): Obec[] {
  if (o.x == null || o.y == null) return obcePages.filter((x) => x.okres === o.okres && x.kod !== o.kod).slice(0, k);
  return obcePages
    .filter((x) => x.kod !== o.kod && x.x != null && x.y != null)
    .map((x) => [x, (x.x! - o.x!) ** 2 + (x.y! - o.y!) ** 2] as [Obec, number])
    .sort((a, b) => a[1] - b[1])
    .slice(0, k)
    .map(([x]) => x);
}

/** Trim a meta description to ~155 characters at a word boundary. */
export function clip(s: string, max = 155): string {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s–-]+$/, '') + '…';
}

export function goUrl(providerId: string, from: string): string {
  return `/go/${providerId}/?f=${encodeURIComponent(from)}`;
}

import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Affiliate partner on any network (eHub a_bid or a full tracking URL). */
export const isPartner = (p: { aff?: string | null; affUrl?: string }) => !!(p.aff || p.affUrl);

/** Provider props for Preact islands (logo if public/logos/<id>.svg|png exists). */
export function clientProviders(): Record<string, Pick<Provider, 'id' | 'name' | 'color' | 'ink' | 'aff' | 'check'> & { internet: boolean; logo?: string }> {
  const out: Record<string, any> = {};
  for (const p of providers) {
    let logo: string | undefined;
    for (const ext of ['svg', 'png', 'webp']) {
      const f = join(process.cwd(), 'public', 'logos', `${p.id}.${ext}`);
      if (existsSync(f)) { logo = `/logos/${p.id}.${ext}`; break; }
    }
    out[p.id] = { id: p.id, name: p.name, color: p.color, ink: p.ink, aff: p.aff || (p.affUrl ? p.id : null), check: p.check, internet: p.techs.some((t) => t !== 'iptv'), logo };
  }
  return out;
}

export { regional };

/** Weighted national stats per provider from municipality medians (no new data, just aggregation). */
export function nationalStats(): Record<string, { n: number; down: number; up: number; obce: number }> {
  const acc: Record<string, { w: [number, number][]; u: [number, number][]; obce: number }> = {};
  for (const c of Object.values(coverage.obce)) {
    for (const p of c.p) {
      if (!p.id) continue;
      const a = (acc[p.id] ??= { w: [], u: [], obce: 0 });
      a.w.push([p.down, p.n]); a.u.push([p.up, p.n]); a.obce++;
    }
  }
  const wmed = (xs: [number, number][]) => {
    const s = [...xs].sort((a, b) => a[0] - b[0]);
    const half = s.reduce((t, x) => t + x[1], 0) / 2;
    let run = 0;
    for (const [v, w] of s) { run += w; if (run >= half) return v; }
    return 0;
  };
  return Object.fromEntries(Object.entries(acc).map(([id, a]) => [id, { n: a.w.reduce((t, x) => t + x[1], 0), down: wmed(a.w), up: wmed(a.u), obce: a.obce }]));
}

/** Median download per kraj (weighted by tests). */
export function krajStats(): { kraj: string; n: number; down: number }[] {
  const byKod = Object.fromEntries(obce.map((o) => [o.kod, o]));
  const acc: Record<string, [number, number][]> = {};
  for (const [kod, c] of Object.entries(coverage.obce)) {
    const k = byKod[kod]?.kraj;
    if (k) (acc[k] ??= []).push([c.down, c.n]);
  }
  return Object.entries(acc).map(([kraj, xs]) => {
    const s = xs.sort((a, b) => a[0] - b[0]);
    const tot = s.reduce((t, x) => t + x[1], 0);
    let run = 0, med = 0;
    for (const [v, w] of s) { run += w; if (run >= tot / 2) { med = v; break; } }
    return { kraj, n: tot, down: med };
  }).sort((a, b) => b.down - a.down);
}

const strip = (s: string) => s.replace(/<[^>]+>/g, '');
export function faqLd(items: [string, string][]) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) };
}
export function crumbsLd(items: { name: string; url?: string }[]) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.url ? { item: `https://jakyinternet.cz${c.url}` } : {}) })) };
}
export const internetTariffs = tariffs.filter((t) => t.tech !== 'iptv');
/** "Provider Tariff" without doubling the brand when the tariff name already starts with it. */
export function tariffLabel(t: Tariff): string {
  const n = providerById[t.provider]?.name || '';
  return t.name.toLowerCase().startsWith(n.toLowerCase()) ? t.name : `${n} ${t.name}`;
}
