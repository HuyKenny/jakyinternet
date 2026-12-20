import type { Tariff } from '../lib/data';
import { cost24, byCompleteCost } from '../lib/costs';

export type Sort = 'recommended' | 'total' | 'complete' | 'now' | 'speed' | 'value';
export interface Filters { prov: string[]; min: number; max: number; tech: string[]; tv: boolean; priced: boolean; sort: Sort }
export const DEF: Filters = { prov: [], min: 0, max: 0, tech: [], tv: false, priced: false, sort: 'recommended' };

// NejPřipojení resells DSL on the CETIN network, available almost everywhere
export const NATIONAL = ['o2', 'tmobile', 'vodafone', 'nejpripojeni'];

export const SPEEDS: { v: number; label: string; hint: string }[] = [
  { v: 0, label: 'Je mi to jedno', hint: 'ukážu všechny rychlosti' },
  { v: 50, label: 'aspoň 50 Mb/s', hint: 'běžné používání a video' },
  { v: 100, label: 'aspoň 100 Mb/s', hint: '1–2 lidé, filmy, e-maily, videohovory' },
  { v: 250, label: 'aspoň 250 Mb/s', hint: 'rodina, home office, víc obrazovek' },
  { v: 500, label: 'aspoň 500 Mb/s', hint: 'víc lidí najednou, 4K, hraní' },
  { v: 1000, label: '1 Gb/s a víc', hint: 'velké soubory, zálohy, náročná domácnost' },
];

export const TECHS: { v: string; label: string; hint: string }[] = [
  { v: 'optika', label: 'Optika', hint: 'nejrychlejší, kabel do bytu' },
  { v: 'kabel', label: 'Kabel', hint: 'rozvod kabelové TV v domě' },
  { v: 'dsl', label: 'DSL', hint: 'po telefonní lince' },
  { v: '5g', label: '5G domů', hint: 'modem do zásuvky, bez technika' },
  { v: 'bezdrat', label: 'Bezdrát', hint: 'anténa na střeše, vesnice' },
];

export const nowPrice = (t: Tariff) => (t.promo ? t.promo.price : t.price);

export function applyFilters(ts: Tariff[], s: Filters, skip?: keyof Filters): Tariff[] {
  return ts.filter((t) =>
    (skip === 'prov' || !s.prov.length || s.prov.includes(t.provider)) &&
    (skip === 'min' || !s.min || (t.down ?? 0) >= s.min) &&
    (skip === 'max' || !s.max || (nowPrice(t) ?? Infinity) <= s.max) &&
    (skip === 'tech' || !s.tech.length || s.tech.includes(t.tech)) &&
    (skip === 'tv' || !s.tv || !!t.tv?.included) &&
    (!s.priced || t.price != null));
}

export function sortTariffs(ts: Tariff[], sort: Sort): Tariff[] {
  const inf = (v: number | null) => (v == null ? Infinity : v);
  const cmp: Record<Exclude<Sort, 'recommended'>, (a: Tariff, b: Tariff) => number> = {
    complete: byCompleteCost,
    now: (a, b) => inf(nowPrice(a)) - inf(nowPrice(b)) || (b.down ?? 0) - (a.down ?? 0),
    total: (a, b) => inf(cost24(a)) - inf(cost24(b)) || (b.down ?? 0) - (a.down ?? 0),
    speed: (a, b) => (b.down ?? 0) - (a.down ?? 0) || inf(cost24(a)) - inf(cost24(b)),
    value: (a, b) => inf(cost24(a)) / (a.down || 1) - inf(cost24(b)) / (b.down || 1),
  };
  return [...ts].sort(cmp[sort === 'recommended' ? 'total' : sort]);
}

/** Stable partition: affiliate partners first, the given order kept inside both groups. */
export function partnersFirst<T>(xs: T[], isPartner: (x: T) => boolean): T[] {
  return [...xs.filter(isPartner), ...xs.filter((x) => !isPartner(x))];
}

/** One matching offer per commercial partner in editorial display order (internet partners, then TV-only partners). */
const partnerOrder = ['poda', 'vodafone', 'nejpripojeni', 'uvt', 'oneplay', 'telly', 'lepsitv', 'skyshowtime'];
export function topPerPartner(sorted: Tariff[], providers: Record<string, { aff: string | null }>): Tariff[] {
  // Lists are homogeneous (internet or TV); a mixed list (provider profile) shows internet offers only.
  const pool = sorted.some((t) => t.tech !== 'iptv') ? sorted.filter((t) => t.tech !== 'iptv') : sorted;
  return partnerOrder.flatMap((id) => {
    const offer = providers[id]?.aff && pool.find((t) => t.provider === id);
    return offer ? [offer] : [];
  });
}

/** Location known to the client: from /data/obec.json or server props. p = [id, name, n, down, up]. */
export interface Loc { kod: string; okres?: string; nazev: string; v: string; slug?: string; hasPage?: boolean; pop: number; n: number; down: number; p: [string, string, number, number, number][]; x?: number; y?: number; addr?: string }

export type Why = 'mereni' | 'pokryti' | 'celostatni';

/** Same rules as providersIn() in lib/data.ts, evaluated in the browser. */
export function providersAt(loc: Loc, providerIds: string[], regional: Record<string, string[]>): { id: string; why: Why; n?: number; down?: number }[] {
  const out: { id: string; why: Why; n?: number; down?: number }[] = [];
  for (const id of providerIds) {
    const m = loc.p.find((x) => x[0] === id);
    if (m) out.push({ id, why: 'mereni', n: m[2], down: m[3] });
    else if ((regional[id] || []).includes(loc.nazev)) out.push({ id, why: 'pokryti' });
    else if (NATIONAL.includes(id)) out.push({ id, why: 'celostatni' });
  }
  return out.sort((a, b) => (b.n ?? 0) - (a.n ?? 0));
}

/** Same rules as tariffsIn(): wired tech of national operators only where measured and the town has 3000+ people. */
export function tariffsAt(ts: Tariff[], loc: Loc, avail: { id: string; why: Why }[]): Tariff[] {
  const ids = new Set(avail.map((a) => a.id));
  const measured = new Set(avail.filter((a) => a.why !== 'celostatni').map((a) => a.id));
  return ts.filter((t) => {
    if (t.tech === 'iptv' || !ids.has(t.provider)) return false;
    if (NATIONAL.includes(t.provider) && (t.tech === 'optika' || t.tech === 'kabel')) return measured.has(t.provider) && loc.pop >= 3000;
    return true;
  });
}

let obecCache: Promise<any> | null = null;
export function loadObec(kod: string): Promise<Loc | null> {
  obecCache ??= fetch('/data/obec.json').then((r) => r.json());
  return obecCache.then((d) => {
    const o = d.obce[kod];
    if (!o) return null;
    const [nazev, okres, , v, pop, n, down, p] = o;
    return { kod, nazev, v, pop, n, down, p, okres } as Loc;
  });
}

export const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
