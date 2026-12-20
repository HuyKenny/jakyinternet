import {useEffect,useState} from 'preact/hooks';
import type { Tariff } from '../lib/data';
import { payments24, switchingCost, byCompleteCost, fullCost24, monthly24 } from '../lib/costs';
import { missingFees } from '../lib/advice';
import { kc, mbps, type P } from './TariffCard';
import { loadObec, providersAt, tariffsAt, type Loc } from './logic';
import PlaceSearch,{type Place} from './PlaceSearch';
import {nearby,takeCell,type Near} from './geo';
import {usePrices} from './usePrices';

export default function Savings({initial,providers,regional,compare=false}:{initial:Tariff[];providers:Record<string,P>;regional:Record<string,string[]>;compare?:boolean}) {
  const tariffs=usePrices(initial);
  const [fields,setFields]=useState({monthly:'699',down:'100',up:'0',extra:'0',months:'0',after:'',provider:''});
  const [location,setLocation]=useState<{town:Loc;networks?:Near[]}>();
  const [error,setError]=useState('');
  const [selected,select]=useState('');
  const [all,show]=useState(false);
  const [onlyMeasured,restrict]=useState(false);
  const [includeTv,tv]=useState(false);
  const put=(key:keyof typeof fields,value:string)=>setFields({...fields,[key]:value});
  async function pick(p:Pick<Place,'kod'|'x'|'y'>) {
    const town=await loadObec(p.kod);
    if(!town) throw Error();
    const n=p.x!=null&&p.y!=null?await nearby(p.x,p.y):undefined;
    setLocation({town,networks:n?.p});restrict(!!n?.n);setError('');
  }
  useEffect(()=>{
    const qs=new URLSearchParams(window.location.search);
    const kod=qs.get('obec');
    if(kod && /^\d{6}$/.test(kod)) pick({kod,...takeCell(kod)}).catch(()=>setError('Obec se nepodařilo načíst. Vyberte ji znovu.'));
    const t=qs.get('tarif');
    if(t && compare) select(t);
  },[]);
  const names=Object.values(providers).filter(p=>p.internet);
  const town=location?.town;
  const local=location?.networks?.map(n=>n.key) ?? town?.p.map(n=>n[0]) ?? [];
  const pool=town?tariffsAt(tariffs,town,providersAt(town,names.map(p=>p.id),regional)):tariffs;
  const filtered=pool.filter(t=>t.provider!==fields.provider && (!includeTv || t.tv?.included)
    && (!onlyMeasured || local.includes(t.provider)) && (t.down??0)>=+fields.down && (t.up??0)>=+fields.up).sort(byCompleteCost);
  const known=filtered.filter(t=>fullCost24(t)!=null);
  const missing=filtered.filter(t=>fullCost24(t)==null);
  const chosen=(compare && known.find(t=>t.id===selected)) || known[0];
  const valid=(v:string,max=1000000)=>v!=='' && +v>=0 && +v<=max && Math.abs(+v*100-Math.round(+v*100))<1e-6;
  const months=+fields.months;
  const ok=valid(fields.monthly) && valid(fields.extra) && valid(fields.up,100000) && valid(fields.down,100000) && +fields.down>=1
    && valid(fields.months,24) && Number.isInteger(months) && (!months || months===24 || valid(fields.after));
  const current=ok?payments24(months?+fields.after:+fields.monthly,{months,price:+fields.monthly})!:0;
  const cost=(t:Tariff)=>switchingCost(t,+fields.extra)!;
  const diff=(t:Tariff)=>Math.round((current-cost(t))*100)/100;
  const amount=(t:Tariff)=>diff(t)===0?'Stejná cena':(diff(t)>0?'Úspora ':'Navíc ')+kc(Math.abs(diff(t)));
  const input=(key:keyof typeof fields, label:string,max=1000000)=><label>{label}
    <input type="number" name={key} min={key==='down'?1:0} max={max} inputMode={key==='months'?'numeric':'decimal'} step={key==='months'?1:.01}
      value={fields[key]} onInput={e=>put(key,e.currentTarget.value)}/></label>;
  return <>
    <div class="tool-duo">
      <div>
        <h2>Váš současný internet</h2>
        <p class="muted small">Ukázkové hodnoty nahraďte údaji z vyúčtování. Zadejte cenu včetně zařízení a všech pravidelných poplatků.</p>
        <div class="tool-inputs">
          {input('monthly','Platíte měsíčně (Kč)')}
          {input('down','Stahování (Mb/s)',100000)}
          {input('up','Min. odesílání (Mb/s)',100000)}
          {input('extra','Náklady na přechod (Kč)')}
          <label>Současný operátor<select value={fields.provider} onChange={e=>put('provider',e.currentTarget.value)}>
            <option value="">Porovnat všechny</option>{names.map(p=><option value={p.id}>{p.name}</option>)}
          </select></label>
          {input('months','Zbývá měsíců akce (0 až 24)',24)}
          {months>0 && months<24 && input('after','Po akci měsíčně (Kč)')}
        </div>
        <label><input type="checkbox" checked={includeTv} onChange={e=>tv(e.currentTarget.checked)}/> Pouze tarify s televizí v ceně</label>
        <div class="tool-search-row">
          <PlaceSearch mode="auto" tabs={false} inputId="savings-place" placeholder="Nepovinné" cta="Zúžit výběr" onPick={pick}/>
          {town && <button class="linkbtn" onClick={()=>{setLocation(undefined);restrict(false)}}>Zrušit lokalitu</button>}
        </div>
        {error && <p role="alert">{error}</p>}
        {town && <label><input type="checkbox" checked={onlyMeasured} onChange={e=>restrict(e.currentTarget.checked)}/> Jen naměřené sítě {location?.networks?'v okolí adresy':town.v}</label>}
      </div>
      <section class="tool-output" aria-live="polite">
        <h2>{compare?'Srovnání na dva roky':'Možná úspora za 24 měsíců'}</h2>
        {!ok?<p>Zkontrolujte ceny a rychlost. Délka akce musí být celé číslo od 0 do 24.</p>:!chosen?<p>Žádný tarif s úplnou cenou nevyhovuje. Zkuste upravit rychlost nebo filtry.</p>:<>
          {compare && <label>Porovnat s nabídkou<select value={chosen.id} onChange={e=>select(e.currentTarget.value)}>{known.map(t=><option value={t.id}>{providers[t.provider].name} · {t.name}</option>)}</select></label>}
          <p style={{marginTop:14}}><b>{providers[chosen.provider].name} · {chosen.name}</b></p>
          <strong>{amount(chosen)}</strong>
          <p>{kc(Math.round(Math.abs(diff(chosen))/24*100)/100)} za měsíc {diff(chosen)>0?'méně':diff(chosen)<0?'navíc':'rozdílu'}</p>
          <dl>
            <div><dt>Současné platby</dt><dd>{kc(current)}</dd></div>
            <div><dt>Nový tarif včetně zařízení a instalace</dt><dd>{kc(fullCost24(chosen)!)}</dd></div>
            <div><dt>Přechod</dt><dd>{kc(+fields.extra)}</dd></div>
            <div><dt>Nově celkem</dt><dd>{kc(cost(chosen))}</dd></div>
            <div><dt>Stahování nyní a nově</dt><dd>{mbps(+fields.down)} → {mbps(chosen.down!)}</dd></div>
            {compare && <div><dt>Průměr měsíčně nyní a nově</dt><dd>{kc(Math.round(current*100/24)/100)} → {kc(Math.round(cost(chosen)*100/24)/100)}</dd></div>}
            {compare && <div><dt>Závazek u nové nabídky</dt><dd>{chosen.commitment?chosen.commitment+' měsíců':'Bez závazku'}</dd></div>}
            <div><dt>Odesílání u nové nabídky</dt><dd>{chosen.up?mbps(chosen.up):'Ověřte'}</dd></div>
          </dl>
          <a class="btn btn-primary" href={'/go/'+chosen.provider+'/?t='+chosen.id+'&f='+(compare?'muj-tarif':'uspora')} rel="sponsored nofollow noopener" data-rec={providers[chosen.provider].aff?'p':undefined} target="_blank">Ověřit dostupnost →</a>
          <p><a href={'/kalkulacka-ceny-internetu/?tarif='+chosen.id}>Rozpis ceny a podmínky</a></p>
          <small>{providers[chosen.provider].aff?'Partnerský odkaz. ':''}Jde o modelovou cenu při splnění podmínek akce. Dostupnost potvrdí poskytovatel.</small>
        </>}
      </section>
    </div>
    {ok && <><h2>Alternativy {town?town.v:'v celé ČR'}</h2>
    <p>Požadovanou rychlost splňuje {known.length} tarifů s úplnou cenou. Zvoleného současného operátora vynecháváme. Pokud zadáte minimální odesílání, vynecháme i tarify s neznámou rychlostí odesílání.</p>
    {!!known.length && <div class="table-wrap"><table class="table">
      <thead><tr><th>Poskytovatel a tarif</th><th>Stahování</th><th>Průměr za měsíc¹</th><th>Rozdíl za 24 měsíců</th><th>{compare?'Váš výběr':'Dostupnost'}</th></tr></thead>
      <tbody>{known.slice(0,all?undefined:6).map(t=><tr>
        <td><a href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>{providers[t.provider].name} · {t.name}</a>{local.includes(t.provider)&&<div class="small">Naměřená síť</div>}</td>
        <td>{mbps(t.down!)}</td><td>{kc(monthly24(t)!)}</td><td class={diff(t)>=0?'outcome':'over'}>{amount(t)}</td>
        <td>{compare?<button class="linkbtn" aria-pressed={chosen===t} onClick={()=>{select(t.id);document.querySelector('.tool-output')?.scrollIntoView({block:'center'})}}>{chosen===t?'Vybráno':'Porovnat'}</button>:<a href={'/go/'+t.provider+'/?t='+t.id+'&f=uspora-tabulka'} rel="sponsored nofollow noopener" target="_blank">Ověřit</a>}</td>
      </tr>)}</tbody>
    </table></div>}
    {known.length>6 && <button class="linkbtn" onClick={()=>show(!all)}>{all?'Zobrazit méně':'Zobrazit všechny výsledky'}</button>}
    <p class="muted small">¹ Průměr obsahuje cenu tarifu, modemu a instalace. Jednorázový náklad na přechod přičítáme při výpočtu rozdílu. Výsledek platí při nezměněných cenách po skončení akcí.</p>
    {!!missing.length && <details><summary>Chybí část ceny ({missing.length})</summary>{missing.map(t=><p><a href={'/kalkulacka-ceny-internetu/?tarif='+t.id}>{providers[t.provider].name} · {t.name}</a> · chybí {missingFees(t)}</p>)}</details>}
    </>}
  </>;
}
