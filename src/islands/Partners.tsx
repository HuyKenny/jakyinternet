import { usePrices } from './usePrices';
import { useState } from 'preact/hooks';
import { type Tariff } from '../lib/data';
import { byCompleteCost, monthly24 } from '../lib/costs';
import { type P, kc, mbps } from './TariffCard';
import { type Near, nearby, goToTown } from './geo';
import PlaceSearch, { type Place } from './PlaceSearch';
import { nowPrice, loadObec, providersAt, tariffsAt, topPerPartner, type Loc } from './logic';

type Props={tariffs:Tariff[]; providers:Record<string,P>; town?:Loc|null; near?:Near[]; from:string};
export function Partners({tariffs,providers,town,near,from}:Props) {
  const local=(id:string)=>near?.find(x=>x.key===id);
  const city=(id:string)=>town?.p.find(x=>x[0]===id);
  const order=(id:string)=>local(id)?2:city(id)?1:0;
  const samples=(id:string)=>local(id)?.n ?? city(id)?.[2] ?? 0;
  const deals=topPerPartner([...tariffs].sort(byCompleteCost),providers)
    .sort((a,b)=>order(b.provider)-order(a.provider)||samples(b.provider)-samples(a.provider));
  if(!deals.length) return from==='home'?<p class="note">Pro tento výběr nemá žádný z partnerů odpovídající tarif. Zkuste i ostatní poskytovatele.</p>:null;
  return <div class={'partner-deals'+(from==='home'?'':' compact-deals')}>
    {deals.map(t=>{
      const p=providers[t.provider], price=nowPrice(t), average=monthly24(t);
      const measured=local(p.id), inTown=city(p.id);
      return <article key={t.id} data-tariff={t.id}>
        <div class="offer-id">
          <h3>{p.logo && <img src={p.logo} width={36} height={36} alt={p.name} aria-hidden="true" />}{p.name}</h3>
          <p>{t.name}</p>
          {town && <small class={measured?'evidence near':'evidence'}>{measured?'V okolí · '+measured.n+' měření':inTown?'V obci · '+inTown[2]+' měření':'Bez místního měření'}</small>}
        </div>
        <div class="offer-cost">
          {average!=null?<><b>{kc(average)}<small> / měs.</small></b><p>Průměr včetně poplatků</p></>
            :price==null?<b class="ask-price">Cena dle adresy</b>:<b>{kc(price)}<small> / měs.</small></b>}
          <p>{t.promo?'Tarif '+kc(t.promo.price)+' na '+t.promo.months+' měs., pak '+(t.price==null?'dle adresy':kc(t.price)):price==null?'Ověřte cenu u operátora':average!=null?'Tarif '+kc(price)+(t.modemMonthly?', modem '+kc(t.modemMonthly):''):'Cena samotného tarifu'}</p>
          <a class="offer-average" href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>{average==null?'Doplnit cenu a poplatky':'Rozpis ceny za 2 roky'}</a>
        </div>
        <a class="btn" href={'/go/'+p.id+'/?t='+t.id+'&f='+encodeURIComponent(from)} data-go={p.id} data-rec="p" target="_blank" rel="sponsored nofollow noopener" aria-label={'Ověřit nabídku '+p.name}>{price==null?'Zjistit cenu':'Ověřit dostupnost'} <span aria-hidden="true">→</span></a>
      </article>;
    })}
  </div>;
}

const profiles=[['Všechny',0],['Běžné používání',50],['Práce a video',100],['Rodina a 4K',250],['Více hráčů',500]] as const;
export default function HomeSelection({tariffs:initial,providers,regional}:Omit<Props,'from'>&{regional:Record<string,string[]>}) {
  const tariffs=usePrices(initial);
  const [min,setMin]=useState(0);
  const [search,setSearch]=useState(false);
  const [area,setArea]=useState<{town:Loc;place:Place;near?:Near[]}>();
  async function changePlace(p:Place) {
    const town=await loadObec(p.kod);
    if(!town) throw Error();
    const around=p.x!=null && p.y!=null?await nearby(p.x,p.y):undefined;
    setArea({town,place:p,near:around?.p});
    setSearch(false);
  }
  const pool=area?tariffsAt(tariffs,area.town,providersAt(area.town,Object.keys(providers),regional)):tariffs;
  const choice=pool.filter(t=>!min || (t.down??0)>=min);
  const url='/srovnani/'+(min?'?min='+min:'');
  return <>
    <section class="home-intro" id="najit">
      <div class="wrap"><div class="home-search">
        <h1>Jaký internet<br/>u vás doma?</h1>
        <p>Porovnejte nabídky internetu ve svém okolí.</p>
        <PlaceSearch inputId="home-place" mode="auto" tabs={false} placeholder="Ulice a číslo domu, obec" onPick={p=>goToTown(p,false,min)}/>
        <a href="/srovnani/">Prohlédnout všechny tarify <span aria-hidden="true">→</span></a>
      </div></div>
      <img src="/img/internet-doma.webp" width={1480} height={987} alt="Wi-Fi router na okně s výhledem na Prahu" fetchpriority="high" />
    </section>
    <section class="wrap home-block" id="nabidky">
      <div class="home-title"><h2>Doporučené nabídky</h2>
        {area?<button class="linkbtn" onClick={()=>goToTown(area.place,false,min)}>Tarify {area.town.v} →</button>:<a href={url}>{min?'Tarify od '+mbps(min):'Všechny tarify'} →</a>}
      </div>
      <div class="profile-bar">
        <div class="profile-tabs" role="group" aria-label="Jak používáte internet doma?">{profiles.map(([label,value])=>
          <button type="button" aria-pressed={value===min} onClick={()=>setMin(value)}>{label}</button>)}</div>
        <button type="button" class="location-pick" aria-expanded={search} onClick={()=>setSearch(!search)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21S5 14 5 9a7 7 0 1 1 14 0c0 5-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>
          {area?area.town.nazev+' · změnit':'Vybrat lokalitu'}</button>
      </div>
      {search && <div class="location-form"><p>Pro nabídky v obci stačí její název. Po zadání adresy navíc zohledníme měření v okolí.</p><PlaceSearch mode="auto" inputId="deals-place" cta="Upravit nabídky" placeholder="Adresa nebo obec" tabs={false} onPick={changePlace}/></div>}
      {(area||min>0) && <p class="selection-info" aria-live="polite">
        {min>0?'Výběr od '+mbps(min)+'. ':''}
        {min>0 && <><a href="/kalkulacka-rychlosti-internetu/">Spočítat potřebnou rychlost</a> · </>}
        {area && <>Nabídky {area.town.v}. {area.near?.length?'Nejprve sítě naměřené v okolí adresy. ':'Řadíme podle měření v obci. '}Dostupnost v domě potvrdí poskytovatel. </>}
        <button class="linkbtn" onClick={()=>{setArea(undefined);setMin(0);setSearch(false)}}>Zrušit výběr</button>
      </p>}
      <Partners tariffs={choice} providers={providers} town={area?.town} near={area?.near} from="home"/>
      <p class="home-note">Průměr za 24 měsíců zahrnuje uvedené zařízení a instalaci. Za objednávku u partnera můžeme získat provizi. <a href="/jak-srovnavame/#provize">Jak vybíráme tarify</a></p>
      <div class="home-quick"><a href="/kalkulacka-uspory-internetu/">Kolik můžu ušetřit? →</a><a href="/mapa-rychlosti-internetu/">Mapa rychlostí →</a><a href="/akce-internet/">Akce operátorů →</a></div>
    </section>
  </>;
}
