import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Tariff } from '../lib/data';
import TariffCard, { BrandTile, cost24, kc, mbps, type P } from './TariffCard';

type Sort = 'now' | 'total' | 'speed' | 'value';
interface State { tech: string; min: number; max: number; tv: boolean; priced: boolean; prov: string[]; sort: Sort }

const TECHS = [
  ['', 'Vše'], ['optika', 'Optika'], ['kabel', 'Kabel'], ['dsl', 'DSL'], ['5g', '5G domů'], ['bezdrat', 'Bezdrát'],
];
const MINS = [0, 100, 250, 500, 1000];
const MAXS = [0, 300, 400, 500, 700];
const DEF: State = { tech: '', min: 0, max: 0, tv: false, priced: false, prov: [], sort: 'total' };

function readUrl(init: Partial<State>): State {
  const s = { ...DEF, ...init };
  if (typeof location === 'undefined') return s;
  const q = new URLSearchParams(location.search);
  if (q.has('tech')) s.tech = q.get('tech') || '';
  if (q.has('min')) s.min = Number(q.get('min')) || 0;
  if (q.has('max')) s.max = Number(q.get('max')) || 0;
  if (q.has('tv')) s.tv = q.get('tv') === '1';
  if (q.has('sort')) s.sort = (q.get('sort') as Sort) || 'total';
  if (q.has('p')) s.prov = (q.get('p') || '').split(',').filter(Boolean);
  return s;
}

function writeUrl(s: State, init: Partial<State>) {
  const q = new URLSearchParams();
  const base = { ...DEF, ...init };
  if (s.tech !== base.tech) q.set('tech', s.tech);
  if (s.min) q.set('min', String(s.min));
  if (s.max) q.set('max', String(s.max));
  if (s.tv !== base.tv) q.set('tv', s.tv ? '1' : '0');
  if (s.sort !== base.sort) q.set('sort', s.sort);
  if (s.prov.length) q.set('p', s.prov.join(','));
  const qs = q.toString();
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash);
}

function nowPrice(t: Tariff) { return t.promo ? t.promo.price : t.price; }

export default function Compare({ tariffs, providers, from, init = {}, filters = true, syncUrl = true, limit = 0 }: {
  tariffs: Tariff[]; providers: Record<string, P>; from: string; init?: Partial<State>; filters?: boolean; syncUrl?: boolean; limit?: number;
}) {
  const [s, setS] = useState<State>({ ...DEF, ...init });
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => { if (syncUrl) setS(readUrl(init)); }, []);
  useEffect(() => { if (syncUrl) writeUrl(s, init); }, [s]);

  const provIds = useMemo(() => [...new Set(tariffs.map((t) => t.provider))], [tariffs]);

  const list = useMemo(() => {
    let l = tariffs.filter((t) =>
      (!s.tech || t.tech === s.tech) &&
      (!s.min || (t.down ?? 0) >= s.min) &&
      (!s.max || ((nowPrice(t) ?? Infinity) <= s.max && (t.price ?? Infinity) <= s.max + 300)) &&
      (!s.tv || !!t.tv) &&
      (!s.priced || t.price != null) &&
      (!s.prov.length || s.prov.includes(t.provider)));
    const inf = (v: number | null) => (v == null ? Infinity : v);
    const cmp: Record<Sort, (a: Tariff, b: Tariff) => number> = {
      now: (a, b) => inf(nowPrice(a)) - inf(nowPrice(b)) || (b.down ?? 0) - (a.down ?? 0),
      total: (a, b) => inf(cost24(a)) - inf(cost24(b)) || (b.down ?? 0) - (a.down ?? 0),
      speed: (a, b) => (b.down ?? 0) - (a.down ?? 0) || inf(cost24(a)) - inf(cost24(b)),
      value: (a, b) => inf(cost24(a)) / (a.down || 1) - inf(cost24(b)) / (b.down || 1),
    };
    return l.sort(cmp[s.sort]);
  }, [tariffs, s]);

  const cheapest = useMemo(() => {
    const priced = list.filter((t) => cost24(t) != null);
    return priced.length ? priced.reduce((a, b) => (cost24(a)! <= cost24(b)! ? a : b)).id : '';
  }, [list]);
  const fastestValue = useMemo(() => {
    const priced = list.filter((t) => cost24(t) != null && (t.down ?? 0) >= 500);
    return priced.length ? priced.reduce((a, b) => (cost24(a)! / a.down! <= cost24(b)! / b.down! ? a : b)).id : '';
  }, [list]);

  const set = (patch: Partial<State>) => setS((o) => ({ ...o, ...patch }));
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? [...p.slice(1), id] : [...p, id]));
  const shown = limit && !showAll ? list.slice(0, limit) : list;
  const pickedT = picked.map((id) => tariffs.find((t) => t.id === id)!).filter(Boolean);

  return (
    <div class="cmp">
      {filters && (
        <div class="cmp-filters panel">
          <div class="cmp-row">
            <span class="cmp-label">Technologie</span>
            <div class="seg" role="group" aria-label="Technologie">
              {TECHS.map(([v, l]) => (
                <button type="button" aria-pressed={s.tech === v} onClick={() => set({ tech: v })}>{l}</button>
              ))}
            </div>
          </div>
          <div class="cmp-row">
            <span class="cmp-label">Rychlost aspoň</span>
            <div class="seg" role="group" aria-label="Minimální rychlost">
              {MINS.map((v) => <button type="button" aria-pressed={s.min === v} onClick={() => set({ min: v })}>{v ? mbps(v) : 'Jakákoli'}</button>)}
            </div>
          </div>
          <div class="cmp-row">
            <span class="cmp-label">Měsíčně do</span>
            <div class="seg" role="group" aria-label="Maximální cena">
              {MAXS.map((v) => <button type="button" aria-pressed={s.max === v} onClick={() => set({ max: v })}>{v ? kc(v) : 'Bez limitu'}</button>)}
            </div>
          </div>
          <div class="cmp-row">
            <span class="cmp-label">Poskytovatel</span>
            <div class="provs">
              {provIds.map((id) => {
                const p = providers[id];
                const on = s.prov.includes(id);
                return (
                  <button type="button" class="prov" aria-pressed={on} onClick={() => set({ prov: on ? s.prov.filter((x) => x !== id) : [...s.prov, id] })}>
                    <BrandTile p={p} size="brand-sm" /> {p.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div class="cmp-row cmp-row-last">
            <label class="tog"><input type="checkbox" checked={s.tv} onChange={(e) => set({ tv: (e.target as HTMLInputElement).checked })} /> Jen s televizí</label>
            <label class="tog"><input type="checkbox" checked={s.priced} onChange={(e) => set({ priced: (e.target as HTMLInputElement).checked })} /> Jen se zveřejněnou cenou</label>
            <label class="sort">Řadit:
              <select value={s.sort} onChange={(e) => set({ sort: (e.target as HTMLSelectElement).value as Sort })}>
                <option value="total">nejlevnější za 2 roky</option>
                <option value="now">nejnižší cena teď</option>
                <option value="speed">nejrychlejší</option>
                <option value="value">cena za megabit</option>
              </select>
            </label>
            {(s.tech || s.min || s.max || s.tv || s.priced || s.prov.length) ? (
              <button type="button" class="linkbtn" onClick={() => setS({ ...DEF, ...init, sort: s.sort })}>Zrušit filtry</button>
            ) : null}
          </div>
        </div>
      )}

      <p class="cmp-count" aria-live="polite">
        <b>{list.length}</b> {list.length === 1 ? 'tarif' : list.length >= 2 && list.length <= 4 ? 'tarify' : 'tarifů'}
        {s.sort === 'total' && ' · řazeno podle toho, kolik zaplatíte za první 2 roky včetně konce akce'}
      </p>

      <div class="cmp-list">
        {shown.map((t) => (
          <TariffCard t={t} p={providers[t.provider]} from={from} compare={picked.includes(t.id)} onCompare={togglePick}
            featured={t.id === cheapest ? 'Nejlevnější za 2 roky' : t.id === fastestValue ? 'Nejvíc rychlosti za korunu' : undefined} />
        ))}
        {!list.length && (
          <div class="card">
            <p><b>Takové kombinaci teď nic neodpovídá.</b> Zkuste povolit vyšší cenu, nebo jinou technologii.</p>
          </div>
        )}
      </div>
      {limit > 0 && list.length > limit && !showAll && (
        <p style={{ textAlign: 'center', marginTop: 18 }}>
          <button type="button" class="btn" onClick={() => setShowAll(true)}>Ukázat všech {list.length} tarifů</button>
        </p>
      )}

      {picked.length > 0 && (
        <div class="tray panel" role="region" aria-label="Porovnání">
          <div class="tray-items">
            {pickedT.map((t) => (
              <span class="tray-item"><BrandTile p={providers[t.provider]} size="brand-sm" /> {t.name}
                <button type="button" aria-label={`Odebrat ${t.name}`} onClick={() => togglePick(t.id)}>×</button></span>
            ))}
            {picked.length < 2 && <span class="muted small">vyberte ještě aspoň jeden tarif</span>}
          </div>
          <button type="button" class="btn btn-petrol btn-sm" disabled={picked.length < 2} onClick={() => setOpen(true)}>Porovnat vedle sebe</button>
        </div>
      )}

      {open && (
        <div class="modal" role="dialog" aria-modal="true" aria-label="Porovnání tarifů" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div class="modal-box panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h2 style={{ margin: 0 }}>Porovnání vedle sebe</h2>
              <button type="button" class="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Zavřít</button>
            </div>
            <div class="table-wrap" style={{ marginTop: 16 }}>
              <table class="table cmp-table">
                <thead>
                  <tr><th></th>{pickedT.map((t) => <th><BrandTile p={providers[t.provider]} size="brand-sm" /><div style={{ marginTop: 6, color: 'var(--ink)', textTransform: 'none', letterSpacing: 0, fontSize: '0.92rem' }}>{t.name}</div></th>)}</tr>
                </thead>
                <tbody>
                  <Row label="Stahování" vals={pickedT.map((t) => t.down)} fmt={(v) => (v ? mbps(v) : '—')} best="max" />
                  <Row label="Odesílání" vals={pickedT.map((t) => t.up)} fmt={(v) => (v ? mbps(v) : 'neuvádí')} best="max" />
                  <Row label="Cena teď" vals={pickedT.map(nowPrice)} fmt={(v) => (v != null ? kc(v) : 'dle adresy')} best="min" />
                  <Row label="Běžná cena" vals={pickedT.map((t) => t.price)} fmt={(v) => (v != null ? kc(v) : 'dle adresy')} best="min" />
                  <Row label="Za 2 roky" vals={pickedT.map(cost24)} fmt={(v) => (v != null ? kc(v) : '—')} best="min" />
                  <tr><th>Akce</th>{pickedT.map((t) => <td>{t.promo ? `${t.promo.months} měsíců za ${kc(t.promo.price)}` : 'bez akce'}</td>)}</tr>
                  <tr><th>Závazek</th>{pickedT.map((t) => <td>{t.commitment ? `${t.commitment} měsíců` : 'bez závazku'}</td>)}</tr>
                  <tr><th>Televize</th>{pickedT.map((t) => <td>{t.tv ? `${t.tv.name} (${t.tv.channels}+ kanálů)` : '—'}</td>)}</tr>
                  <tr><th>Modem</th>{pickedT.map((t) => <td>{t.router}</td>)}</tr>
                  <tr><th>Instalace</th>{pickedT.map((t) => <td>{t.install}</td>)}</tr>
                  <tr><th></th>{pickedT.map((t) => <td><a class="btn btn-primary btn-sm" href={`/go/${t.provider}/?t=${t.id}&f=${encodeURIComponent(from + '-porovnani')}`} rel="sponsored nofollow noopener" target="_blank">K nabídce →</a></td>)}</tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, vals, fmt, best }: { label: string; vals: (number | null)[]; fmt: (v: number | null) => string; best: 'min' | 'max' }) {
  const nums = vals.filter((v): v is number => v != null);
  const b = nums.length > 1 ? (best === 'min' ? Math.min(...nums) : Math.max(...nums)) : null;
  return (
    <tr>
      <th>{label}</th>
      {vals.map((v) => <td class={v != null && v === b ? 'best' : ''}>{fmt(v)}</td>)}
    </tr>
  );
}
