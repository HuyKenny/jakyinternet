import type { Provider, Tariff } from '../lib/data';

export type P = Pick<Provider, 'id' | 'name' | 'color' | 'ink' | 'aff' | 'check'> & { logo?: string };

const TECH_SHORT: Record<string, string> = { optika: 'Optika', kabel: 'Kabel', dsl: 'DSL', '5g': '5G domů', bezdrat: 'Bezdrát', iptv: 'TV' };

export const kc = (n: number) => n.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
export const mbps = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('cs-CZ')} Gb/s` : `${n} Mb/s`);

export function cost24(t: Tariff): number | null {
  if (t.price == null) return null;
  const m = t.promo ? Math.min(t.promo.months, 24) : 0;
  return (t.promo ? t.promo.price * m : 0) + t.price * (24 - m);
}

function czDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${m}. ${y}`;
}

/** log scale 10 Mb/s .. 2.5 Gb/s -> 6..100 % */
function speedPct(v: number) {
  const p = (Math.log10(v) - 1) / (Math.log10(2500) - 1);
  return Math.max(6, Math.min(100, Math.round(p * 100)));
}

export function BrandTile({ p, size = '' }: { p: P; size?: string }) {
  return (
    <span class={`brand ${size}${p.logo ? ' brand-logo' : ''}`} style={{ '--c': p.color, '--i': p.ink } as any} title={p.name}>
      {p.logo ? <img src={p.logo} alt={p.name} width={56} height={56} loading="lazy" decoding="async" /> : p.name}
    </span>
  );
}

export default function TariffCard({ t, p, from, compare, onCompare, featured }: {
  t: Tariff; p: P; from: string; compare?: boolean; onCompare?: (id: string) => void; featured?: string;
}) {
  const total = cost24(t);
  const go = `/go/${p.id}/?t=${t.id}&f=${encodeURIComponent(from)}`;
  return (
    <article class="ticket" style={{ '--c': p.color } as any} data-tariff={t.id}>
      <div class="ticket-bar" aria-hidden="true" />
      <div class="ticket-body">
        <div class="ticket-head">
          <BrandTile p={p} />
          <div style={{ minWidth: 0 }}>
            <h3 class="ticket-name">{t.name}</h3>
            <div class="ticket-meta">
              {featured && <span class="chip chip-signal">{featured}</span>}
              <span class="chip">{TECH_SHORT[t.tech]}</span>
              {t.commitment === 0 ? <span class="chip chip-good">Bez závazku</span> : <span class="chip chip-plain">Závazek {t.commitment} měs.</span>}
              {t.tv && <span class="chip chip-plain">TV {t.tv.channels}+ kanálů</span>}
            </div>
          </div>
        </div>
        <div>
          {t.down ? (
            <>
              <div class="speed">{mbps(t.down)}<small>stahování</small></div>
              <div class="small muted" style={{ marginTop: 4 }}>{t.up ? `odesílání ${mbps(t.up)}` : 'odesílání neuvádí'}</div>
              <div class="speedbar" aria-hidden="true"><span style={{ width: `${speedPct(t.down)}%` }} /></div>
            </>
          ) : (
            <div class="small muted">{t.tv ? `${t.tv.channels} kanálů` : '—'}</div>
          )}
        </div>
        <div>
          {t.price == null && !t.promo ? (
            <>
              <div class="price" style={{ fontSize: '1.15rem' }}>Cena podle adresy</div>
              <div class="price-after">Poskytovatel ji ukáže po zadání adresy.</div>
            </>
          ) : (
            <>
              <div class="price">{kc(t.promo ? t.promo.price : t.price!)}<small> /měs.</small></div>
              {t.promo && (
                <div class="price-after">
                  {t.promo.months} měs., pak <b>{t.price != null ? kc(t.price) : 'běžná cena dle adresy'}</b>
                </div>
              )}
              {total != null && <div class="price-total">za 2 roky {kc(total)}</div>}
            </>
          )}
        </div>
        <div class="ticket-actions">
          <a class="btn btn-primary btn-sm" href={go} rel="sponsored nofollow noopener" target="_blank" data-go={p.id}>
            {t.price == null ? 'Ověřit adresu' : 'K nabídce'} →
          </a>
          {onCompare && (
            <label class="btn btn-sm btn-ghost" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={compare} onChange={() => onCompare(t.id)} style={{ accentColor: 'var(--petrol)' }} /> Porovnat
            </label>
          )}
        </div>
      </div>
      <div class="ticket-foot">
        <span><b>Modem:</b> {t.router}</span>
        <span><b>Instalace:</b> {t.install}</span>
        {t.tv && <span><b>Televize:</b> {t.tv.name}{t.tv.included ? ' v ceně' : ''}</span>}
        {t.note && <span>{t.note}</span>}
        <span class="muted">
          Ceník ověřen {czDate(t.verified)} · <a href={t.source} rel="nofollow noopener" target="_blank">zdroj</a>
        </span>
      </div>
    </article>
  );
}
