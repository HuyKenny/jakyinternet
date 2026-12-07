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
  router: string;
  install: string;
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
}

export interface CovProvider { id?: string; name?: string; n: number; down: number; up: number }
export interface Cov { n: number; down: number; p: CovProvider[] }

export const providers = providersJson as Provider[];
export const tariffs = tariffsJson as Tariff[];
export const obce = obceJson as Obec[];
export const coverage = coverageJson as { meta: { source: string; months: string[]; tests: number; generated: string }; obce: Record<string, Cov> };
const regional = regionalJson as Record<string, string[]>;

export const providerById = Object.fromEntries(providers.map((p) => [p.id, p])) as Record<string, Provider>;

export const TECH: Record<Tech, { label: string; short: string; slug: string; desc: string }> = {
  optika: { label: 'Optika', short: 'Optika', slug: 'opticky-internet', desc: 'Optický kabel až do bytu. Nejrychlejší a nejstabilnější, upload často stejný jako download.' },
  kabel: { label: 'Kabelový internet', short: 'Kabel', slug: 'kabelovy-internet', desc: 'Koaxiální rozvod kabelové televize v domě. Rychlý download, slabší upload.' },
  dsl: { label: 'DSL (telefonní linka)', short: 'DSL', slug: 'dsl-internet', desc: 'Přes měděnou telefonní linku sítě CETIN. Dostupné skoro všude, rychlost závisí na vzdálenosti od ústředny.' },
  '5g': { label: '5G internet domů', short: '5G', slug: '5g-internet-domu', desc: 'Modem se SIM kartou, který zapojíte do zásuvky. Bez technika a vrtání, rychlost kolísá podle signálu.' },
  bezdrat: { label: 'Bezdrátový internet', short: 'Bezdrát', slug: 'bezdratovy-internet', desc: 'Pevná anténa na střeše míří na vysílač poskytovatele. Typické řešení pro vesnice a rodinné domy.' },
  iptv: { label: 'Internetová televize', short: 'TV', slug: 'internetova-televize', desc: 'Televize přes internet v aplikaci nebo set-top boxu.' },
};

export const NATIONAL = ['o2', 'tmobile', 'vodafone'];
export const VERIFIED = tariffs.reduce((m, t) => (t.verified > m ? t.verified : m), '');

/** Monthly fees for the first 24 months (tariff only, without modem). */
export function cost24(t: Tariff): number | null {
  if (t.price == null) return null;
  const m = t.promo ? Math.min(t.promo.months, 24) : 0;
  return (t.promo ? t.promo.price * m : 0) + t.price * (24 - m);
}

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
    if (p.id === 'nejpripojeni') continue;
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

export function goUrl(providerId: string, from: string): string {
  return `/go/${providerId}/?f=${encodeURIComponent(from)}`;
}

import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Provider props for Preact islands (logo if public/logos/<id>.svg|png exists). */
export function clientProviders(): Record<string, Pick<Provider, 'id' | 'name' | 'color' | 'ink' | 'aff' | 'check'> & { logo?: string }> {
  const out: Record<string, any> = {};
  for (const p of providers) {
    let logo: string | undefined;
    for (const ext of ['svg', 'png', 'webp']) {
      const f = join(process.cwd(), 'public', 'logos', `${p.id}.${ext}`);
      if (existsSync(f)) { logo = `/logos/${p.id}.${ext}`; break; }
    }
    out[p.id] = { id: p.id, name: p.name, color: p.color, ink: p.ink, aff: p.aff, check: p.check, logo };
  }
  return out;
}
