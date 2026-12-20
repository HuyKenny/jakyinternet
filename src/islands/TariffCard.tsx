import type { Provider, Tariff } from '../lib/data';

export type P = Pick<Provider, 'id' | 'name' | 'color' | 'ink' | 'aff' | 'check'> & { logo?: string; internet?: boolean };

export const TECH_SHORT: Record<string, string> = { optika: 'Optika', kabel: 'Kabel', dsl: 'DSL', '5g': '5G domů', bezdrat: 'Bezdrát', iptv: 'Televize' };

export const kc = (n: number) => n.toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč';
export const mbps = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('cs-CZ')} Gb/s` : `${n} Mb/s`);

import { tradeoffs, missingFees } from '../lib/advice';
import { cost24, fullCost24, monthly24 } from '../lib/costs';
export { cost24 } from '../lib/costs';

function czDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
}

/** log scale 10 Mb/s .. 2.5 Gb/s -> 6..100 % */
function speedPct(v: number) {
  const p = (Math.log10(v) - 1) / (Math.log10(2500) - 1);
  return Math.max(6, Math.min(100, Math.round(p * 100)));
}

function speedParts(n: number): [string, string] {
  return n >= 1000 ? [(n / 1000).toLocaleString('cs-CZ'), 'Gb/s'] : [String(n), 'Mb/s'];
}

export function BrandTile({ p, size = '' }: { p: P; size?: string }) {
  return (
    <span class={`brand ${size}${p.logo ? ' brand-logo' : ''}`} style={{ '--c': p.color, '--i': p.ink } as any} title={p.name}>
      {p.logo ? <img src={p.logo} alt={p.name} width={56} height={56} loading="lazy" decoding="async" /> : p.name}
    </span>
  );
}

export default function TariffCard({ t, p, from, compare, onCompare, featured, partner, rec }: {
  t: Tariff; p: P; from: string; compare?: boolean; onCompare?: (id: string) => void; featured?: string; partner?: boolean; rec?: boolean;
}) {
  const total = cost24(t);
  const combined = fullCost24(t);
  const {benefits, limits} = tradeoffs(t);
  const go = `/go/${p.id}/?t=${t.id}&f=${encodeURIComponent(from)}`;
  const [sv, su] = t.down ? speedParts(t.down) : ['', ''];
  const facts: string[] = [];
  facts.push(t.commitment === 0 ? 'Bez závazku' : `Závazek ${t.commitment} měsíců`);
  if (t.router) facts.push(/^(modem|router)/i.test(t.router) ? t.router[0].toUpperCase() + t.router.slice(1) : `Modem: ${t.router}`);
  if (t.tv) facts.push(`${t.tv.name}${t.tv.included ? ' v ceně' : ''} (${t.tv.channels}+ kanálů)`);
  else if (t.install) facts.push(/^instalace/i.test(t.install) ? t.install[0].toUpperCase() + t.install.slice(1) : `Instalace: ${t.install}`);
  return (
    <article class={`tcard${featured ? ' is-best' : ''}${rec ? ' is-rec' : ''}${partner ? ' is-partner' : ''}${compare ? ' is-picked' : ''}`} data-tariff={t.id}>
      {featured && <span class="badge">{featured}</span>}
      <div class="tcard-head">
        <BrandTile p={p} />
        <div style={{ minWidth: 0 }}>
          <h3>{t.name}</h3>
          <div class="small">{p.name} · {TECH_SHORT[t.tech]}</div>
        </div>
      </div>
      {partner && <p class="tcard-rec">Partnerský tarif · <a href="/jak-srovnavame/#provize">{rec ? 'proč doporučujeme' : 'co to znamená'}</a></p>}
      {t.down ? (
        <>
          <div class="tcard-speed">
            <strong>{sv}<small>{su}</small></strong>
            <span>↓ stahování{t.up ? ` · ↑ ${mbps(t.up)}` : ''}</span>
          </div>
          <div class="speedbar" aria-hidden="true"><span style={{ width: `${speedPct(t.down)}%` }} /></div>
        </>
      ) : t.tv ? (
        <div class="tcard-speed"><strong>{t.tv.channels}<small>kanálů</small></strong></div>
      ) : null}
      <div class="tcard-price">
        {combined!=null && t.tech!=='iptv' ? <>
          <div class="price">{kc(monthly24(t)!)}<small> / měs. v průměru</small></div>
          <div class="after">Za 24 měsíců s modemem a instalací <b>{kc(combined)}</b></div>
          <div class="after">Samotný tarif {t.promo?kc(t.promo.price)+' na '+t.promo.months+' měs., pak ':''}{t.price==null?'dle adresy':kc(t.price)+' měsíčně'}</div>
          <a class="offer-average" href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>Rozpis ceny za 2 roky →</a>
        </> : t.price == null && !t.promo ? (
          <>
            <div class="ask">Cena podle adresy</div>
            <div class="after">Poskytovatel ji ukáže po zadání adresy.</div>
          </>
        ) : (
          <>
            <div class="price">{kc(t.promo ? t.promo.price : t.price!)}<small> / měs.{t.tech!=='iptv'?' za tarif':''}</small></div>
            {t.promo && <div class="after">prvních {t.promo.months} měs., pak <b>{t.price != null ? kc(t.price) : 'cena dle adresy'}</b></div>}
            {total != null && <span class="total">Samotný tarif za 2 roky {kc(total)}</span>}
          </>
        )}
        {t.tech!=='iptv' && combined==null && <div class="after">Pro průměr chybí {missingFees(t)}.
          <br/><a href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>Doplnit poplatky →</a></div>}
      </div>
      <ul class="checks">{facts.map((f) => <li>{f}</li>)}</ul>
      {t.note && <p class="small muted" style={{ padding: '10px 22px 0', margin: 0 }}>{t.note}</p>}
      <details class="pros-cons">
        <summary>Výhody a nevýhody</summary>
        <b>Výhody</b>
        {benefits.map(x=><p>{x}</p>)}
        <b>Na co si dát pozor</b>
        {limits.map(x=><p>{x}</p>)}
      </details>
      <div class="tcard-cta">
        <a class="btn btn-primary btn-block" href={go} rel="sponsored nofollow noopener" target="_blank" data-go={p.id} data-rec={rec ? '1' : partner ? 'p' : undefined}>
          {t.price == null ? 'Ověřit cenu' : t.tech === 'iptv' ? 'Vyzkoušet televizi' : 'Ověřit dostupnost'} · {p.name}
        </a>
        {onCompare && (
          <label class="tcard-pick">
            <input type="checkbox" checked={compare} onChange={() => onCompare(t.id)} /> Porovnat
          </label>
        )}
      </div>
      <div class="tcard-foot">
        <span>Ceník ověřen {czDate(t.verified)}</span>
        <a href={`/go/${p.id}/?t=${t.id}&f=${encodeURIComponent(from + "-zdroj")}&s=1`} rel="sponsored nofollow noopener" target="_blank" data-go={p.id} data-rec={rec ? '1' : partner ? 'p' : undefined}>zdroj</a>
      </div>
    </article>
  );
}
