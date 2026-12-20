import { usePrices } from './usePrices';
import { useState, useEffect } from 'preact/hooks';
import type { Tariff } from '../lib/data';
import { payments24 } from '../lib/costs';
import { kc } from './TariffCard';

function values(t?:Tariff) {
  return {
    price:String(t ? t.price ?? '' : 499), intro:String(t ? t.promo?.price ?? '' : 299), months:String(t ? t.promo?.months ?? 0 : 12),
    modem:String(t ? t.modemMonthly ?? '' : 75), modemIntro:String(t?.modemPromo?.price ?? ''), modemMonths:String(t?.modemPromo?.months ?? 0),
    install:String(t ? t.installFee ?? '' : 0), other:'0'
  };
}
type Key = keyof ReturnType<typeof values>;
const labels:Record<Key,string> = {
  price:'Běžná cena za měsíc', intro:'Akční cena za měsíc', months:'Délka akce v měsících',
  modem:'Modem za měsíc', modemIntro:'Modem v akci za měsíc', modemMonths:'Délka akce na modem',
  install:'Instalace a aktivace', other:'Další jednorázové náklady'
};
export default function Bill({tariffs:initial, names}:{tariffs:Tariff[]; names:Record<string,string>}) {
  const tariffs=usePrices(initial);
  const [id, setId] = useState('');
  const [v,setV] = useState(values());
  const current = tariffs.find(t=>t.id===id);
  function choose(key:string) {
    const t=tariffs.find(x=>x.id===key);
    setId(t?.id ?? '');
    setV(values(t));
  }
  useEffect(()=>choose(new URLSearchParams(location.search).get('tarif')||''),[tariffs]);
  function value(k:Key) {
    const n=Number(v[k]);
    return v[k]!=='' && Number.isFinite(n) && n>=0 && n<=1000000 && Math.abs(Math.round(n*100)-n*100)<0.00001 ? n : null;
  }
  function line(regular:Key, intro:Key, length:Key) {
    const months=value(length), price=value(intro);
    if(months==null || !Number.isInteger(months) || months>24 || (months>0 && price==null)) return null;
    return payments24(value(regular), {months,price:price??0});
  }
  const plan=line('price','intro','months'), modem=line('modem','modemIntro','modemMonths');
  const install=value('install'), other=value('other');
  const total=plan==null || modem==null || install==null || other==null ? null : plan+modem+install+other;
  const field=(k:Key)=>{
    const duration=k==='months' || k==='modemMonths';
    return <label>{labels[k]}{duration?' (0 až 24)':' (Kč)'}
      <input name={k} type="number" inputMode={duration?'numeric':'decimal'} min={0} step={duration?1:.01} max={duration?24:1000000}
        value={v[k]} placeholder={k==='intro'||k==='modemIntro'?'Bez akce':'Doplňte cenu'} onInput={e=>setV({...v,[k]:e.currentTarget.value})}/>
    </label>;
  };
  return <div class="tool-duo">
    <div>
      <label>Vyberte tarif nebo zadejte svou nabídku
        <select value={id} onChange={e=>choose(e.currentTarget.value)}>
          <option value="">Vlastní nabídka (ukázkové hodnoty)</option>
          {tariffs.map(t=><option value={t.id}>{names[t.provider]} · {t.name}</option>)}
        </select>
      </label>
      <div class="tool-inputs">{field('price')}{field('modem')}{field('months')}{field('modemMonths')}{field('intro')}{field('modemIntro')}{field('install')}{field('other')}</div>
      <p class="small muted">Částky můžete přepsat. Pokud máte vlastní zařízení nebo instalaci zdarma, zadejte 0. Při nulové délce akce se akční cena nepoužije.</p>
      {current && <p class="small">{current.router || 'Cena zařízení není známá'}. {current.install || 'Cenu instalace ověřte'}. {current.note} <a href={current.source}>Zdroj ceny</a>{current.feeSource && <> · <a href={current.feeSource}>Cena modemu</a></>}</p>}
      <button type="button" class="linkbtn" onClick={()=>choose(id)}>Obnovit výchozí hodnoty</button>
    </div>
    <div class="tool-output" aria-live="polite">
      <h2>Za prvních 24 měsíců</h2>
      <strong>{total==null?'Doplňte údaje':kc(Math.round(total*100)/100)}</strong>
      {total!=null ? <p>V průměru {kc(Math.round(total/24*100)/100)} za měsíc.</p> : <p>U chybějících položek zkontrolujte cenu i délku akce. Měsíce zadávejte v celých číslech.</p>}
      <dl>{([['Tarif',plan],['Modem',modem],['Instalace',install],['Další náklady',other]] as const).map(([label,n])=><div><dt>{label}</dt><dd>{n==null?'Doplnit':kc(n)}</dd></div>)}</dl>
      {current ? <a class="btn btn-primary" href={'/go/'+current.provider+'/?t='+current.id+'&f=kalkulacka'} rel="sponsored nofollow noopener" target="_blank">Ověřit u poskytovatele</a> : <a class="btn btn-primary" href="/srovnani/?sort=total">Porovnat tarify</a>}
    </div>
  </div>;
}
