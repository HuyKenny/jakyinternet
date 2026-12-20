import { useMemo, useState } from 'preact/hooks';
import { fullCost24, monthly24, modem24, localChoice, byCompleteCost } from '../lib/costs';
import { Partners } from './Partners';
import type { Loc } from './logic';
import type { Near } from './geo';
import type { Tariff } from '../lib/data';
import TariffCard, { BrandTile, cost24, kc, mbps, type P } from './TariffCard';
import { nowPrice, plural, topPerPartner, sortTariffs, type Sort } from './logic';

export default function Results({ town, near, list, providers, from, sort, onSort, limit = 0, summary = true, empty }: {
  town?: Loc|null; near?: Near[]; list: Tariff[]; providers: Record<string, P>; from: string; sort: Sort; onSort?: (s: Sort) => void; limit?: number; summary?: boolean; empty?: preact.ComponentChildren;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [rows, setRows] = useState(false);

  const byRule = useMemo(() => sortTariffs(list, sort), [list, sort]);
  const top = useMemo(() => sort === 'recommended' ? topPerPartner([...byRule].sort(byCompleteCost), providers) : [], [sort, byRule, providers]);
  const recommended = sort === 'recommended';
  const {best, count, providers:compared} = localChoice(list,near?.map(x=>x.key) ?? []);
  const winner = recommended ? best : undefined;
  const local = recommended && near ? near.flatMap(x => list.filter(t=>t.provider===x.key).sort(byCompleteCost).slice(0,1)) : [];
  const sorted = [...new Set([...(winner?[winner]:[]), ...local, ...top, ...byRule])];
  const rec = winner?.id || (!near && top[0] && cost24(top[0]) != null ? top[0].id : '');
  const priced = sorted.filter((t) => cost24(t) != null);
  const cheapest = priced.length ? priced.reduce((a, b) => (cost24(a)! <= cost24(b)! ? a : b)).id : '';
  const fast = priced.filter((t) => (t.down ?? 0) >= 500);
  const fastestValue = fast.length ? fast.reduce((a, b) => (cost24(a)! / a.down! <= cost24(b)! / b.down! ? a : b)).id : '';
  const provCount = new Set(sorted.map((t) => t.provider)).size;
  const minNow = Math.min(...sorted.map((t) => nowPrice(t) ?? Infinity));

  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? [...p.slice(1), id] : [...p, id]));
  const shown = limit && !showAll ? sorted.slice(0, limit) : sorted;
  const pickedT = picked.map((id) => list.find((t) => t.id === id)!).filter(Boolean);

  return (
    <div class="results">
      {summary && (
        <div class="cmp-summary">
          <p aria-live="polite">
            {sorted.length ? (
              <>Našli jsme <b>{sorted.length} {plural(sorted.length, 'tarif', 'tarify', 'tarifů')}</b> od <b>{provCount} {plural(provCount, 'poskytovatele', 'poskytovatelů', 'poskytovatelů')}</b>
                {Number.isFinite(minNow) && <>, samotný tarif od <b>{kc(minNow)}</b> měsíčně</>}.</>
            ) : <>Takové kombinaci teď nic neodpovídá.</>}
          </p>
          <div class="row">
            {onSort && (
              <label class="sort">Řadit
                <select value={sort} onChange={(e) => onSort((e.target as HTMLSelectElement).value as Sort)}>
                  <option value="recommended">doporučené nabídky</option>
                  {list.some(t=>t.tech!=='iptv') && <option value="complete">průměr se zařízením a instalací</option>}
                  <option value="total">cena tarifu za 2 roky</option>
                  <option value="now">nejnižší cena teď</option>
                  <option value="speed">nejrychlejší</option>
                  <option value="value">cena za megabit</option>
                </select>
              </label>
            )}
            <div class="view-tog" role="group" aria-label="Zobrazení">
              <button type="button" aria-pressed={!rows} onClick={() => setRows(false)}>Karty</button>
              <button type="button" aria-pressed={rows} onClick={() => setRows(true)}>Seznam</button>
            </div>
          </div>
        </div>
      )}

      {winner && <section class="local-choice" aria-live="polite">
        <div><span class="choice-label">{count===1?'Jediný tarif s úplnou cenou':compared>1?'Nejvýhodnější podle celkové ceny':'Nejnižší doložená cena v okolí'}</span>
          <h3>{winner.name.startsWith(providers[winner.provider].name+' ')?winner.name:providers[winner.provider].name+' · '+winner.name}</h3>
          <p>Do výběru jsme zahrnuli {count} {plural(count,'tarif','tarify','tarifů')} s úplnou cenou od {compared} {compared===1?'sítě':'sítí'} v okolí adresy. Dostupnost v domě potvrdí operátor.</p>
          <a href="/jak-srovnavame/#naklady">Jak nabídku vybíráme</a>
        </div>
        <div><b>{kc(monthly24(winner)!)} / měs.</b><p>{kc(fullCost24(winner)!)} za 24 měsíců včetně zařízení a instalace</p>
          <a class="btn btn-primary" href={'/go/'+winner.provider+'/?t='+winner.id+'&f='+encodeURIComponent(from+'-mistni-vyber')} data-rec={providers[winner.provider].aff?'1':undefined} target="_blank" rel="sponsored nofollow noopener">Ověřit dostupnost</a>
          {providers[winner.provider].aff && <small>Partnerská nabídka</small>}
        </div>
      </section>}
      {town && recommended && top.length>0 && <details class="city-partners" open={!!near}>
        <summary>Partnerské nabídky {town.v} ({top.length})</summary>
        <p>Pořadí vychází z měření v okolí adresy a v obci. Průměr zahrnuje zařízení a instalaci za 24 měsíců. Za objednávku můžeme získat provizi.</p>
        <Partners town={town} near={near} tariffs={list} providers={providers} from={from+'-partneri'}/>
      </details>}
      {recommended && near?.length && !winner ? <p class="note">U naměřených sítí s tímto výběrem neznáme úplnou cenu za dva roky. Nejvýhodnější tarif proto neurčujeme.</p> : null}
      {sort==='complete' && <p class="small muted">Tarify s neúplnými poplatky uvádíme až za nabídkami s úplnou cenou.</p>}
      {local.length>0 ? <p class="small muted">Z každé místně naměřené sítě vybíráme nejprve jeden tarif. Následují ostatní nabídky včetně <a href="/jak-srovnavame/#provize">partnerských tarifů</a>.</p> : top.length>0 && <p class="small muted">Nejprve jeden odpovídající tarif od každého partnera. <a href="/jak-srovnavame/#provize">Jak nabídky vybíráme</a></p>}
      <div class={`cmp-list${rows ? ' as-rows' : ''}`}>
        {shown.map((t) => (
          <TariffCard key={t.id} t={t} p={providers[t.provider]} from={from} compare={picked.includes(t.id)} onCompare={togglePick}
            partner={!!providers[t.provider]?.aff} rec={t.id === rec}
            featured={t.id === winner?.id ? 'Nejnižší doložený průměr' : near?.some(x => x.key === t.provider) ? 'Síť naměřená v okolí' : t.id === rec ? 'Doporučujeme' : t.id === cheapest ? 'Nejlevnější samotný tarif' : t.id === fastestValue ? 'Nejvíc rychlosti za korunu' : undefined} />
        ))}
      </div>
      {!sorted.length && (empty ?? <div class="note">Zkuste povolit vyšší cenu, nižší rychlost nebo jiný typ připojení.</div>)}
      {limit > 0 && sorted.length > limit && !showAll && (
        <p class="center" style={{ marginTop: 24 }}>
          <button type="button" class="btn" onClick={() => setShowAll(true)}>Ukázat všech {sorted.length} tarifů</button>
        </p>
      )}

      {pickedT.length > 0 && (
        <div class="tray" role="region" aria-label="Porovnání">
          <div class="tray-items">
            {pickedT.map((t) => (
              <span class="tray-item"><BrandTile p={providers[t.provider]} size="brand-sm" /> {t.name}
                <button type="button" aria-label={`Odebrat ${t.name}`} onClick={() => togglePick(t.id)}>×</button></span>
            ))}
            {pickedT.length < 2 && <span class="muted small">vyberte ještě aspoň jeden tarif</span>}
          </div>
          <button type="button" class="btn btn-primary btn-sm" disabled={pickedT.length < 2} onClick={() => setOpen(true)}>Porovnat vedle sebe</button>
        </div>
      )}

      {open && pickedT.length >= 2 && (
        <div class="modal" role="dialog" aria-modal="true" aria-label="Porovnání tarifů" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div class="modal-box panel">
            <div class="row" style={{ justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Porovnání vedle sebe</h2>
              <button type="button" class="btn btn-sm" onClick={() => setOpen(false)}>Zavřít</button>
            </div>
            <div class="table-wrap" style={{ marginTop: 16 }}>
              <table class="table">
                <thead>
                  <tr><th></th>{pickedT.map((t) => <th><BrandTile p={providers[t.provider]} size="brand-sm" /><div style={{ marginTop: 6, color: 'var(--ink)', textTransform: 'none', letterSpacing: 0, fontSize: '0.92rem' }}>{t.name}</div></th>)}</tr>
                </thead>
                <tbody>
                  <Row label="Stahování" vals={pickedT.map((t) => t.down)} fmt={(v) => (v ? mbps(v) : '—')} best="max" />
                  <Row label="Odesílání" vals={pickedT.map((t) => t.up)} fmt={(v) => (v ? mbps(v) : 'neuvádí')} best="max" />
                  <Row label="Cena teď" vals={pickedT.map(nowPrice)} fmt={(v) => (v != null ? kc(v) : 'dle adresy')} best="min" />
                  <Row label="Běžná cena" vals={pickedT.map((t) => t.price)} fmt={(v) => (v != null ? kc(v) : 'dle adresy')} best="min" />
                  <Row label="Samotný tarif za 2 roky" vals={pickedT.map(cost24)} fmt={(v) => (v != null ? kc(v) : '—')} best="min" />
                  {pickedT.some(t => t.tech !== 'iptv') && <>
                    <tr><th>Modem za 24 měsíců</th>{pickedT.map(t => <td>{modem24(t)==null ? 'neznámá cena' : kc(modem24(t)!)}</td>)}</tr>
                    <tr><th>Instalace</th>{pickedT.map(t => <td>{t.installFee == null ? t.install || 'neznámá cena' : kc(t.installFee) + ' (' + t.install + ')'}</td>)}</tr>
                    <Row label="Průměr měsíčně včetně zařízení a instalace" vals={pickedT.map(monthly24)} fmt={v=>v==null?'chybí údaje':kc(v)} best="min" />
                    <tr><th>Celkem s modemem a instalací</th>{pickedT.map(t => <td><b>{fullCost24(t)==null ? 'Chybí údaje' : kc(fullCost24(t)!)}</b><br/><a href={'/kalkulacka-ceny-internetu/?tarif=' + t.id}>Upravit poplatky</a></td>)}</tr>
                  </>}
                  <tr><th>Akce</th>{pickedT.map((t) => <td>{t.promo ? `${t.promo.months} měsíců za ${kc(t.promo.price)}` : 'bez akce'}</td>)}</tr>
                  <tr><th>Závazek</th>{pickedT.map((t) => <td>{t.commitment ? `${t.commitment} měsíců` : 'bez závazku'}</td>)}</tr>
                  <tr><th>Televize</th>{pickedT.map((t) => <td>{t.tv ? `${t.tv.name} (${t.tv.channels}+ kanálů)` : '—'}</td>)}</tr>
                  <tr><th>Modem</th>{pickedT.map((t) => <td>{t.router || 'neuvedeno'}</td>)}</tr>

                  <tr><th></th>{pickedT.map((t) => <td><a class="btn btn-primary btn-sm" href={`/go/${t.provider}/?t=${t.id}&f=${encodeURIComponent(from + '-porovnani')}`} rel="sponsored nofollow noopener" target="_blank">Ověřit dostupnost</a></td>)}</tr>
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
