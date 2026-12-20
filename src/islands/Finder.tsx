import { usePrices } from './usePrices';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Tariff } from '../lib/data';
import { BrandTile, kc, mbps, type P } from './TariffCard';
import Results from './Results';
import PlaceSearch, { type Place } from './PlaceSearch';
import { goToTown, takeCell, saveCell, nearby, type Near } from './geo';
import { readUrl, writeUrl } from './Compare';
import { DEF, SPEEDS, TECHS, applyFilters, loadObec, partnersFirst, nowPrice, plural, providersAt, tariffsAt, type Filters, type Loc, type Why } from './logic';

const STEPS = ['Kde', 'Poskytovatel', 'Rychlost', 'Typ internetu', 'Cena'];
const PRICE_MAX = 1000;

export default function Finder({ tariffs:initial, townPage = false, providers, regional, from, preset, limit = 9, title = true }: {
  tariffs: Tariff[]; townPage?: boolean; providers: Record<string, P>; regional: Record<string, string[]>; from: string; preset?: Loc; limit?: number; title?: boolean;
}) {
  const tariffs=usePrices(initial);
  const [place, setPlace] = useState<Loc | null>(preset ?? null);
  const grid=useRef<{x:number;y:number}|undefined>(undefined);
  const [near, setNear] = useState<{ n: number; p: Near[] } | null>(null);
  const [f, setF] = useState<Filters>(DEF);
  const [step, setStep] = useState(preset ? -1 : 0);
  const [expanded,expand]=useState(false);
  const [ready, setReady] = useState(false);
  const requestId = useRef(0);

  // restore from URL (shareable): ?obec=&p=&min=&tech=&tv=&max=&sort=
  useEffect(() => {
    const s = readUrl(DEF);
    setF(s);
    const qs = new URLSearchParams(location.search);
    const kod = preset?.kod || (townPage ? qs.get('kod') : qs.get('obec') || qs.get('kod'));
    const cell = kod && takeCell(kod);
    if (cell) {
      grid.current=cell;
      const id = requestId.current;
      nearby(cell.x, cell.y).then(info => { if (id === requestId.current) setNear(info); }).catch(() => {});
    }
    if (kod && !preset) {
      const id = requestId.current;
      loadObec(kod).then((l) => {
        if (l && requestId.current === id) { setPlace(l); setStep(-1); }
      }).catch(() => {}).finally(() => setReady(true));
    } else {
      if (s.prov.length || s.min || s.tech.length || s.max) setStep(-1);
      setReady(true);
    }
  }, []);
  useEffect(() => { if (ready) writeUrl(f, DEF, preset ? {obec:'', kod:''} : townPage ? {obec:''} : { kod:'', obec: place?.kod || '' }); }, [f, place, ready]);

  const providerIds = useMemo(() => Object.keys(providers).filter((id) => providers[id].internet !== false), [providers]);
  const avail = useMemo(() => (place ? providersAt(place, providerIds, regional) : null), [place]);
  const pool = useMemo(() => (place && avail ? tariffsAt(tariffs, place, avail) : tariffs.filter((t) => t.tech !== 'iptv')), [place, avail, tariffs]);
  const list = useMemo(() => applyFilters(pool, f), [pool, f]);
  const set = (patch: Partial<Filters>) => setF((o) => ({ ...o, ...patch }));
  const count = (patch: Partial<Filters>) => applyFilters(pool, { ...f, ...patch }).length;

  async function chooseArea(p: Place | null) {
    const id = ++requestId.current;
    if ((preset || townPage) && (!p || p.kod !== place?.kod)) {
      goToTown(p, true);
      return;
    }
    const loc = p && (p.kod === place?.kod ? place : await loadObec(p.kod));
    if (p && !loc) throw new Error('Municipality unavailable');
    if (id !== requestId.current) return;
    setPlace(loc && p ? { ...loc, slug: p.slug, hasPage: p.hasPage, x: p.x, y: p.y, addr: p.address } : null);
    grid.current=undefined;
    setNear(null);expand(false);
    setF((o) => ({ ...o, prov: [] }));
    setStep(-1);
    if (p?.x != null && p.y != null) {
      grid.current={x:p.x,y:p.y};
      nearby(p.x, p.y).then((info) => { if (id === requestId.current) setNear(info); }).catch(() => {});
    }
  }

  const nearOf = (key: string) => near?.p.find((x) => x.key === key);
  const provOrder: { id: string; why?: Why; n?: number; down?: number }[] = partnersFirst(avail ?? providerIds.map((id) => ({ id })).sort((a, b) => pool.filter((t) => t.provider === b.id).length - pool.filter((t) => t.provider === a.id).length), (x) => !!providers[x.id]?.aff);
  const locals = place ? place.p.filter((x) => !x[0]).slice(0, 8) : [];
  const nearLocals = near ? near.p.filter((x) => x.key.startsWith('isp:')).slice(0, 6) : [];

  const summary = [
    place ? place.addr || place.nazev : 'celá ČR',
    f.prov.length ? f.prov.map((id) => providers[id]?.name).join(', ') : 'všichni',
    f.min ? mbps(f.min) + '+' : 'jakákoli',
    f.tech.length || f.tv ? [...f.tech.map((t) => TECHS.find((x) => x.v === t)?.label), f.tv ? 'TV' : ''].filter(Boolean).join(', ') : 'jakýkoli',
    f.max ? `do ${kc(f.max)}` : 'bez limitu',
  ];

  return (
    <div class="finder-wrap">
      <div class="finder panel" id="najit">
        {step !== 0 && <div class="finder-steps" role="group" aria-label="Upravit oblast a filtry">
          {STEPS.map((s, i) => (
            <button type="button" aria-pressed={i === step} onClick={() => setStep(i === step ? -1 : i)}>
              {s} <em>· {summary[i]}</em>
            </button>
          ))}
        </div>}

        {step >= 0 && <div class="finder-body">
          {step === 0 && (
            <>
              {title && <h3>Kde internet potřebujete?</h3>}
              <p>Zadejte adresu nebo obec. Ukážeme tarify pro danou oblast. Adresu neukládáme.</p>
              <PlaceSearch inputId="finder-search" onPick={chooseArea} cta="Zobrazit nabídky" />
              <p class="small" style={{ marginTop: 14 }}><button type="button" class="linkbtn" onClick={() => chooseArea(null).catch(() => { location.href = '/srovnani/'; })}>Přeskočit a srovnat tarify v celé ČR →</button></p>
            </>
          )}

          {step === 1 && (
            <>
              <h3>{place ? `Kdo funguje ${place.v}?` : 'Máte oblíbeného poskytovatele?'}</h3>
              <p>{place
                ? <>{place.addr ? <>Adresa <b>{place.addr}</b>. </> : null}Vyberte jednoho nebo víc poskytovatelů, nebo pokračujte se všemi. {place.hasPage && place.slug && <a href={`/internet/${place.slug}/`}>Celý přehled obce →</a>}</>
                : 'Vyberte jednoho nebo víc, nebo pokračujte se všemi. Bez zadané obce ukazujeme všechny tarify, dostupnost ověříte u poskytovatele.'}</p>
              <div class="pgrid">
                <button type="button" class="ptile" aria-pressed={!f.prov.length} onClick={() => set({ prov: [] })}>
                  <span class="brand" style={{ '--c': 'var(--blue-2)', '--i': 'var(--blue)' } as any}>Vše</span>
                  <b>Nevím, ukaž všechny</b>
                  <small>{pool.length} {plural(pool.length, 'tarif', 'tarify', 'tarifů')}</small>
                </button>
                {provOrder.map((a) => {
                  const p = providers[a.id];
                  if (!p) return null;
                  const ts = pool.filter((t) => t.provider === a.id);
                  const on = f.prov.includes(a.id);
                  const nn = nearOf(a.id);
                  const prices = ts.map(nowPrice).filter((v): v is number => v != null);
                  if (!ts.length) return (
                    <a class="ptile" href={`/poskytovatele/${a.id}/`}>
                      <BrandTile p={p} /><b>{p.name}</b>
                      <small>{a.n ? `${a.n} měření v obci · ` : ''}Profil poskytovatele →</small>
                    </a>
                  );
                  return (
                    <button type="button" class="ptile" aria-pressed={on} disabled={!ts.length} onClick={() => set({ prov: on ? f.prov.filter((x) => x !== a.id) : [...f.prov, a.id] })}>
                      <BrandTile p={p} />
                      <b>{p.name}</b>
                      <small>
                        {ts.length} {plural(ts.length, 'tarif', 'tarify', 'tarifů')}{prices.length ? ` · od ${kc(Math.min(...prices))}` : ''}
                        <br />
                        {nn ? `v okolí ${nn.n}× · ${mbps(nn.down)}` : a.why === 'mereni' ? `v obci ${a.n}× · ${mbps(a.down!)}` : a.why === 'pokryti' ? 'obec v pokrytí' : a.why === 'celostatni' ? 'DSL, 5G, bezdrát' : ''}
                      </small>
                    </button>
                  );
                })}
              </div>
              {(nearLocals.length > 0 || locals.length > 0) && (
                <p class="small muted" style={{ marginTop: 14 }}>
                  <b style={{ color: 'var(--ink)' }}>Místní sítě, které tu lidé používají:</b>{' '}
                  {(nearLocals.length ? nearLocals.map((x) => `${x.key.slice(4)} (${mbps(x.down)})`) : locals.map((x) => `${x[1]} (${mbps(x[3])})`)).join(' · ')}.
                  {' '}Ceník mají na svém webu, případně vám je prověří <a href={`/go/nejpripojeni/?f=${encodeURIComponent(from + '-mistni')}`} rel="sponsored nofollow noopener" target="_blank">NejPřipojení.cz</a>.
                </p>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h3>Jak rychlý internet potřebujete?</h3>
              <p>Rychlost stahování. Nevíte? Na běžnou rodinu stačí 250 Mb/s. <a href="/poradna/jakou-rychlost-internetu-potrebuji/">Jak vybrat rychlost</a></p>
              <div class="opts">
                {SPEEDS.map((s) => {
                  const c = count({ min: s.v });
                  return (
                    <button type="button" class="opt" aria-pressed={f.min === s.v} disabled={!c} onClick={() => { set({ min: s.v }); setStep(-1); }}>
                      <b>{s.label}</b><small>{s.hint}</small><small>{c} {plural(c, 'tarif', 'tarify', 'tarifů')}</small>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h3>Jaký typ připojení?</h3>
              <p>Můžete vybrat víc možností. Šedé volby u vás nebo s vaším výběrem nejsou. <a href="/opticky-internet-nebo-5g/">Optika, nebo 5G?</a></p>
              <div class="opts">
                <button type="button" class="opt" aria-pressed={!f.tech.length && !f.tv} onClick={() => set({ tech: [], tv: false })}>
                  <b>Je mi to jedno</b><small>ukážu všechny typy</small>
                </button>
                {TECHS.map((x) => {
                  const on = f.tech.includes(x.v);
                  const c = count({ tech: [x.v] });
                  return (
                    <button type="button" class="opt" aria-pressed={on} disabled={!c && !on} onClick={() => set({ tech: on ? f.tech.filter((v) => v !== x.v) : [...f.tech, x.v] })}>
                      <b>{x.label}</b><small>{x.hint}</small><small>{c} {plural(c, 'tarif', 'tarify', 'tarifů')}</small>
                    </button>
                  );
                })}
                <button type="button" class="opt" aria-pressed={f.tv} disabled={!count({ tv: true })} onClick={() => set({ tv: !f.tv })}>
                  <b>S televizí</b><small>balíček, kde je TV v ceně</small><small>{count({ tv: true })} tarifů</small>
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h3>Kolik chcete měsíčně platit?</h3>
              <p>Počítáme s akční cenou na začátku. Kolik zaplatíte za 2 roky včetně konce akce, uvidíte u každého tarifu.</p>
              <div class="range">
                <div class="range-val">{f.max ? `do ${kc(f.max)}` : 'Bez limitu'}</div>
                <input type="range" min={200} max={PRICE_MAX} step={50} value={f.max || PRICE_MAX} aria-label="Maximální měsíční cena"
                  onInput={(e) => { const v = Number((e.target as HTMLInputElement).value); set({ max: v >= PRICE_MAX ? 0 : v }); }} />
                <div class="row small muted" style={{ justifyContent: 'space-between' }}><span>200 Kč</span><span>bez limitu</span></div>
              </div>
            </>
          )}
        </div>}
        {step > 0 && <div class="finder-nav">
          <button type="button" class="btn btn-primary" onClick={() => setStep(-1)}>Zobrazit {list.length} {plural(list.length, 'tarif', 'tarify', 'tarifů')}</button>
        </div>}
        {step === -1 && <p class="finder-location" aria-live="polite">
          {place ? <>Nabídky {place.v}. Dostupnost v domě ověří poskytovatel.</> : 'Nabídky pro celou ČR'}

        </p>}
      </div>

      <div>
        {near && <section class="local-networks" aria-live="polite">
          <h3>Sítě naměřené v okolí adresy</h3>
          {near.n ? <>
            <p>ČTÚ NetTest eviduje {near.n.toLocaleString('cs-CZ')} měření v devíti sousedících čtvercích po 1 km². Rychlost je vážený medián stahování. Dostupnost v konkrétním domě ověřte u poskytovatele.</p>
            <div class="network-grid">{near.p.slice(0,expanded?undefined:4).map(x => {
              const name = x.key.startsWith('isp:') ? x.key.slice(4) : providers[x.key]?.name || x.key;
              const active = f.prov.includes(x.key);
              const label = <><b>{name}</b><span>{mbps(x.down)} · {x.n} měření</span></>;
              return pool.some(t => t.provider === x.key)
                ? <button type="button" aria-pressed={active} onClick={() => set({prov:active ? [] : [x.key]})}>{label}<small>{active ? 'Zrušit filtr' : 'Vybrat síť'}</small></button>
                : <div>{label}<small>Bez tarifu ve srovnání</small></div>;
            })}</div>
            {near.p.length>4 && <button class="linkbtn" style={{marginTop:10}} aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Méně sítí':'Zobrazit všechny sítě ('+near.p.length+')'}</button>}
          </> : <p>Pro tento čtverec a jeho okolí nemáme dost měření. Níže jsou nabídky pro celou obec.</p>}
        </section>}
        {place && <div class="location-links">
          <a href={'/zebricek-poskytovatelu/?obec='+place.kod}>Žebříček sítí v obci</a>
          <a onClick={()=>saveCell({kod:place.kod,...grid.current})} href={'/mapa-rychlosti-internetu/?obec='+place.kod}>Mapa rychlostí</a>
          <a onClick={()=>saveCell({kod:place.kod,...grid.current})} href={'/porovnani-tarifu-internetu/?obec='+place.kod}>Porovnat s mým tarifem</a>
        </div>}
        <Results town={place} near={near?.p} list={list} providers={providers} from={from + (place ? `-${place.kod}` : '')} sort={f.sort} onSort={(sort) => set({ sort })} limit={limit}
          empty={<div class="note">S tímhle výběrem nic nemáme. <button type="button" class="linkbtn" onClick={() => setF({ ...DEF, sort: f.sort })}>Zrušit výběr</button> a zkusit to znovu.</div>} />
      </div>
    </div>
  );
}
