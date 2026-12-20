import { usePrices } from './usePrices';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Tariff } from '../lib/data';
import { BrandTile, kc, mbps, type P } from './TariffCard';
import Results from './Results';
import { DEF, TECHS, applyFilters, type Filters, type Sort } from './logic';

const MINS = [0, 50, 100, 250, 500, 1000];
const MAXS = [0, 300, 400, 500, 700];

export function readUrl(base: Filters): Filters {
  const s = { ...base };
  if (typeof location === 'undefined') return s;
  const q = new URLSearchParams(location.search);
  if (q.has('p')) s.prov = (q.get('p') || '').split(',').filter(Boolean);
  if (q.has('min')) s.min = Number(q.get('min')) || 0;
  if (q.has('max')) s.max = Number(q.get('max')) || 0;
  if (q.has('tech')) s.tech = (q.get('tech') || '').split(',').filter(Boolean);
  if (q.has('tv')) s.tv = q.get('tv') === '1';
  const sort = q.get('sort');
  if (sort && ['recommended', 'total', 'complete', 'now', 'speed', 'value'].includes(sort)) s.sort = sort as Sort;
  return s;
}

export function writeUrl(s: Filters, base: Filters, extra: Record<string, string> = {}) {
  const q = new URLSearchParams(location.search);
  ['p', 'min', 'max', 'tech', 'tv', 'sort'].forEach((k) => q.delete(k));
  Object.entries(extra).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
  if (s.prov.length) q.set('p', s.prov.join(','));
  if (s.min) q.set('min', String(s.min));
  if (s.max) q.set('max', String(s.max));
  if (s.tech.join() !== base.tech.join()) q.set('tech', s.tech.join(','));
  if (s.tv !== base.tv) q.set('tv', s.tv ? '1' : '0');
  if (s.sort !== base.sort) q.set('sort', s.sort);
  const qs = q.toString();
  history.replaceState(null, '', location.pathname + (qs ? `?${qs}` : '') + location.hash);
}

export default function Compare({ tariffs:initial, providers, from, init = {}, filters = true, syncUrl = true, limit = 0, summary = true }: {
  tariffs: Tariff[]; providers: Record<string, P>; from: string; init?: Partial<Filters>; filters?: boolean; syncUrl?: boolean; limit?: number; summary?: boolean;
}) {
  const tariffs=usePrices(initial);
  const base = { ...DEF, ...init };
  const [s, setS] = useState<Filters>(base);
  useEffect(() => { if (syncUrl) setS(readUrl(base)); }, []);
  useEffect(() => { if (syncUrl) writeUrl(s, base); }, [s]);

  const set = (patch: Partial<Filters>) => setS((o) => ({ ...o, ...patch }));
  const provIds = useMemo(() => [...new Set(tariffs.map((t) => t.provider))], [tariffs]);
  const techIds = useMemo(() => new Set(tariffs.map((t) => t.tech)), [tariffs]);
  const list = useMemo(() => applyFilters(tariffs, s), [tariffs, s]);
  const active = s.tech.length || s.min || s.max || s.tv || s.priced || s.prov.length;

  return (
    <div class="cmp">
      {filters && (
        <div class="cmp-filters panel">
          {provIds.length > 1 && (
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
          )}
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
          {techIds.size > 1 && (
            <div class="cmp-row">
              <span class="cmp-label">Typ internetu</span>
              <div class="seg" role="group" aria-label="Typ internetu">
                <button type="button" aria-pressed={!s.tech.length} onClick={() => set({ tech: [] })}>Vše</button>
                {TECHS.filter((x) => techIds.has(x.v as any)).map((x) => {
                  const on = s.tech.includes(x.v);
                  return <button type="button" aria-pressed={on} onClick={() => set({ tech: on ? s.tech.filter((v) => v !== x.v) : [...s.tech, x.v] })}>{x.label}</button>;
                })}
              </div>
            </div>
          )}
          <div class="cmp-row cmp-row-last">
            <label class="tog"><input type="checkbox" checked={s.tv} onChange={(e) => set({ tv: (e.target as HTMLInputElement).checked })} /> S televizí</label>
            <label class="tog"><input type="checkbox" checked={s.priced} onChange={(e) => set({ priced: (e.target as HTMLInputElement).checked })} /> Jen se zveřejněnou cenou</label>
            {active ? <button type="button" class="linkbtn" onClick={() => setS({ ...base, sort: s.sort })}>Zrušit filtry</button> : null}
          </div>
        </div>
      )}
      <Results list={list} providers={providers} from={from} sort={s.sort} onSort={(sort) => set({ sort })} limit={limit} summary={summary} />
    </div>
  );
}
