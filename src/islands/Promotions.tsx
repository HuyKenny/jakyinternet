import {useState} from 'preact/hooks';
import type {Tariff} from '../lib/data';
import {currentPromo,monthly24,byCompleteCost,priceAt} from '../lib/costs';
import {useDay} from './usePrices';
import {kc,TECH_SHORT,type P} from './TariffCard';

const date=(s:string)=>s.split('-').reverse().map(Number).join('. ');

export default function Promotions({initial,providers,day}:{initial:Tariff[]; providers:Record<string,P>; day:string}){
  const today=useDay(day);
  const [provider,choose]=useState('');
  const [tech,filter]=useState('');
  const active=initial.filter(t=>currentPromo(t,today)).map(t=>priceAt(t,today));
  const rows=active.filter(t=>(!provider||provider===t.provider)&&(!tech||tech===t.tech)).sort(byCompleteCost);
  return <>
    <div class="tool-inputs">
      <label>Poskytovatel<select value={provider} onChange={e=>choose(e.currentTarget.value)}>
        <option value="">Všichni poskytovatelé</option>
        {[...new Set(active.map(t=>t.provider))].map(id=><option value={id}>{providers[id].name}</option>)}
      </select></label>
      <label>Technologie<select value={tech} onChange={e=>filter(e.currentTarget.value)}>
        <option value="">Všechny technologie</option>
        {[...new Set(active.map(t=>t.tech))].map(id=><option value={id}>{TECH_SHORT[id]}</option>)}
      </select></label>
    </div>
    <p aria-live="polite">Počet akcí k {date(today)} <b>{rows.length}</b>. Nejprve ukazujeme nejnižší průměr s modemem a instalací. <a href="/jak-srovnavame/#provize">Jak fungují partnerské odkazy</a></p>
    {!rows.length && <p class="note">Pro tento výběr nemáme doloženou žádnou akci. <a href="/srovnani/">Prohlédnout všechny tarify</a></p>}
    <div class="promotions">
      {rows.map(t=>{
        const promo=t.promo!, p=providers[t.provider], average=monthly24(t);
        const discount=t.price!=null?(t.price-promo.price)*promo.months:null;
        return <article key={t.id} class="promo-item" data-tariff={t.id}>
          <div><h3>{p.name} · {t.name.startsWith(p.name+' ')?t.name.slice(p.name.length+1):t.name}</h3>
            <small>{TECH_SHORT[t.tech]} · {t.promoUntil?'Objednat do '+date(t.promoUntil):'Konec akce neuveden'}</small>
            <small>Ověřeno {date(t.verified)} · <a href={t.source} target="_blank" rel="noopener noreferrer">Zdroj ceny</a></small>
          </div>
          <div><b>{kc(promo.price)} / měs.</b> na {promo.months} měsíců
            <small>Poté {t.price!=null?kc(t.price)+' měsíčně':'cena podle adresy'}</small>
            {discount!=null && discount>0 && <small>Sleva za službu celkem {kc(discount)}</small>}
          </div>
          <div><a href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>{average==null?'Doplnit poplatky':'Průměr '+kc(average)+'/měs.'}</a>
            <small>{average==null?'Neznáme úplné náklady':'Za 24 měsíců včetně zařízení a instalace'}</small>
          </div>
          <div>
            <a class="btn btn-primary" target="_blank" rel={p.aff?'sponsored nofollow noopener':'noopener'} data-go={p.id} data-rec={p.aff?'p':undefined} href={'/go/'+p.id+'/?t='+t.id+'&f=akce'}>Ověřit nabídku</a>
            {p.aff && <small>Partnerská nabídka</small>}
          </div>
          <details><summary>Podmínky nabídky</summary>
            <p>{t.note} {p.id==='o2'?'Akce pro novou službu, ne pro změnu tarifu ani převod účastnictví. U zákazníků s hlasovým mobilním tarifem platí podmínka slevy O2 Spolu. ':''}
            {t.router && 'Zařízení: '+t.router+'. '}{t.install && 'Instalace: '+t.install+'. '}{t.commitment?'Závazek na '+t.commitment+' měsíců.':'Bez závazku.'}</p>
          </details>
        </article>;
      })}
    </div>
  </>;
}
