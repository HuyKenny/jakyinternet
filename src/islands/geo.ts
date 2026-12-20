// Address lookup (ČÚZK RÚIAN geocoder, free, CORS) and the public 1 km measurement grid.

const AGS = 'https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/Vyhledavaci_sluzba_nad_daty_RUIAN/MapServer/exts/GeocodeSOE';

export type Row = [string, string, string, number, string, number, number]; // nazev, okres, slug, hasPage, kod, x/100, y/100

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

let idx: Promise<Row[]> | null = null;
export function loadIndex(): Promise<Row[]> {
  idx ??= fetch('/data/obce-index.json').then((r) => r.json());
  return idx;
}

export interface Suggestion { text: string; magicKey: string; type: string }

export async function suggest(text: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const ask = async (t: string) => {
    const r = await fetch(`${AGS}/suggest?text=${encodeURIComponent(t)}&maxSuggestions=8&f=json`, { signal });
    if (!r.ok) throw new Error('suggest ' + r.status);
    return ((await r.json()).suggestions || []) as Suggestion[];
  };
  let out = await ask(text);
  // house number not found (typo, non-existent number): fall back to the street
  if (!out.length && /\d/.test(text)) out = await ask(text.replace(/[\d/]+[a-z]?\b/gi, ' ').replace(/[\s,]+/g, ' ').trim());
  return out.filter((s: Suggestion) => s.type === 'AdresniMisto' || s.type === 'Ulice' || s.type === 'Obec' || s.type === 'CastObce');
}

export async function locateAddress(s: Suggestion): Promise<{ x: number; y: number; address: string } | null> {
  const u = `${AGS}/findAddressCandidates?SingleLine=${encodeURIComponent(s.text)}&magicKey=${encodeURIComponent(s.magicKey)}&outSR=5514&f=json`;
  const r = await fetch(u);
  if (!r.ok) return null;
  const c = (await r.json()).candidates?.[0];
  return c ? { x: c.location.x, y: c.location.y, address: c.address } : null;
}

/** Municipality of an address: the name after the post code ("…, 28002 Kolín"), nearest of same-named ones; else nearest overall. */
export async function obecForAddress(address: string, x: number, y: number): Promise<Row | null> {
  const rows = await loadIndex();
  const tail = address.split(',').pop()!.trim().replace(/^\d{3}\s?\d{2}\s+/, '');
  let name = norm(tail);
  if (/^praha( \d+)?$/.test(name)) name = 'praha';
  const d = (r: Row) => (r[5] * 100 - x) ** 2 + (r[6] * 100 - y) ** 2;
  const same = rows.filter((r) => norm(r[0]) === name && r[5]);
  const pool = same.length ? same : rows.filter((r) => r[5]);
  return pool.reduce<Row | null>((best, r) => (!best || d(r) < d(best) ? r : best), null);
}

const GRID = 1000, TILE = 20;
const tiles: Record<string, Promise<Record<string, [string, number, number][]>>> = {};
function tile(tx: number, ty: number) {
  const k = `${tx}_${ty}`;
  tiles[k] ??= fetch(`/data/grid/${k}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return tiles[k];
}

export interface Near { key: string; n: number; down: number }

/** Measurements within the 3×3 km square around a point, per provider (weighted median of cell medians). */
export async function nearby(x: number, y: number): Promise<{ n: number; p: Near[] }> {
  const cx = Math.floor(x / GRID), cy = Math.floor(y / GRID);
  const acc: Record<string, [number, number][]> = {};
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const gx = cx + dx, gy = cy + dy;
      const t = await tile(Math.floor(gx / TILE), Math.floor(gy / TILE));
      for (const [key, n, down] of t[`${gx}_${gy}`] || []) (acc[key] ??= []).push([down, n]);
    }
  }
  const p = Object.entries(acc).map(([key, xs]) => {
    const s = xs.sort((a, b) => a[0] - b[0]);
    const tot = s.reduce((t, v) => t + v[1], 0);
    let run = 0, med = 0;
    for (const [v, w] of s) { run += w; if (run >= tot / 2) { med = v; break; } }
    return { key, n: tot, down: med };
  }).sort((a, b) => b.n - a.n);
  return { n: p.reduce((t, v) => t + v.n, 0), p };
}

// Pass only a coarse NetTest cell to the destination tab, never an address or exact coordinates.
const cellKey = 'ji-nettest-cell';
export function goToTown(p: {kod:string; slug:string; hasPage:boolean; x?:number; y?:number} | null, keepFilters = false, min=0) {
  const url = new URL(!p ? '/srovnani/' : p.hasPage ? '/internet/' + p.slug + '/' : '/internet/obec/?kod=' + p.kod, location.origin);
  if (keepFilters) {
    const current = new URLSearchParams(location.search);
    for (const name of ['min','max','tech','sort','tv']) {
      const value = current.get(name);
      if (value) url.searchParams.set(name, value);
    }
  }
  saveCell(p);
  if (min>0) url.searchParams.set('min',String(min));
  if (p?.x != null || min>0) url.hash = 'najit';
  if (location.pathname === url.pathname && location.search === url.search) {
    history.replaceState(null, '', url.href);
    location.reload();
  } else location.assign(url.href);
}

export function takeCell(kod: string) {
  try {
    const raw = sessionStorage.getItem(cellKey);
    if (!raw) return;
    sessionStorage.removeItem(cellKey);
    const [id, x, y, when] = JSON.parse(raw);
    if (id === kod && Date.now() - when < 60000 && Number.isInteger(x) && Number.isInteger(y))
      return {x:x*GRID,y:y*GRID};
  } catch { /* optional handoff */ }
}

export type Cell = { x:number; y:number; networks:Near[] };
export async function gridCells(x:number,y:number,radius:number):Promise<Cell[]> {
  const size=2*radius+1;
  return Promise.all(Array.from({length:size*size},async(_,i)=>{
    const gx=x-radius+i%size, gy=y+radius-Math.floor(i/size);
    const data=await tile(Math.floor(gx/TILE),Math.floor(gy/TILE));
    const networks=(data[gx+'_'+gy]||[]).map(([key,n,down])=>({key,n,down})).sort((a,b)=>b.n-a.n);
    return {x:gx,y:gy,networks};
  }));
}

export function cellSummary(cell:Cell, key:string) {
  const nets=cell.networks.filter(n=>!key||key===n.key).sort((a,b)=>a.down-b.down);
  const n=nets.reduce((total,x)=>total+x.n,0);
  let count=0;
  const down=nets.find(x=>(count+=x.n)>=n/2)?.down;
  return {down,n};
}

export function saveCell(p:{kod:string;x?:number;y?:number}|null){
  try {
    sessionStorage.removeItem(cellKey);
    if (p?.x != null && p?.y != null) {
      sessionStorage.setItem(cellKey, JSON.stringify([p.kod, Math.floor(p.x / GRID), Math.floor(p.y / GRID), Date.now()]));
    }
  } catch { /* municipality results still work with storage blocked */ }
}
