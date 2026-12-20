import {useEffect,useState} from 'preact/hooks';
import {ranked} from '../lib/advice';
import PlaceSearch from './PlaceSearch';
import {type Loc,loadObec} from './logic';
import {mbps} from './TariffCard';

export default function CityRanking({initial,names}:{initial:Loc;names:Record<string,string>}) {
  const [town,set]=useState(initial);
  const [order,sort]=useState<'up'|'down'|'n'>('down');
  const [error,message]=useState('');
  async function pick({kod}:{kod:string}) {
    try{
      const data=await loadObec(kod);
      if(!data) throw Error();
      set(data);message('');
      history.replaceState(null,'','?obec='+kod);
    }catch{message('Údaje pro tuto obec se nepodařilo načíst. Vyberte jinou obec.')}
  }
  useEffect(()=>{
    const kod=new URLSearchParams(location.search).get('obec');
    if(kod && /^\d{6}$/.test(kod)) pick({kod});
  },[]);
  const networks=town.p.map(([id,name,n,down,up])=>({name:names[id]||name,id,n,down,up}));
  const results=ranked(networks,order);
  const small=networks.filter(x=>x.n<10);
  return <>
    <div class="tool-search-row">
      <PlaceSearch mode="obec" tabs={false} inputId="rank-city" cta="Zobrazit žebříček" onPick={pick}/>
      <label>Řazení<select value={order} onChange={e=>sort(e.currentTarget.value as typeof order)}>
        <option value="down">Nejrychlejší stahování</option><option value="up">Nejrychlejší odesílání</option><option value="n">Nejvíc měření</option>
      </select></label>
    </div>
    {error && <p role="alert">{error}</p>}
    <div aria-live="polite">
      <h2>{town.nazev}{town.okres?' · okres '+town.okres:''}</h2>
      <p>Celkem {town.n.toLocaleString('cs-CZ')} měření{town.n?', medián stahování '+mbps(town.down):''}. Do pořadí počítáme sítě s alespoň 10 testy a dostupným údajem pro vybranou metriku.</p>
      {results.length>=2 && <p class="note">{order==='n'?'Nejvíce měření':order==='down'?'Nejvyšší medián stahování':'Nejvyšší medián odesílání'} má <b>{results[0].name}</b> ({order==='n'?results[0].n+' testů':mbps(results[0][order])}).</p>}
      {results.length<2 && <p class="note">Pro porovnání dvou různých sítí v této obci není dost dat.</p>}
      {!!results.length && <div class="table-wrap"><table class="table">
        <thead><tr><th>Pořadí</th><th>Síť</th><th>Stahování</th><th>Odesílání</th><th>Měření</th></tr></thead>
        <tbody>{results.map((r,i)=><tr><td>{results.length>1?i+1+'.':'Bez pořadí'}</td>
          <th>{r.id && names[r.id]?<a href={'/poskytovatele/'+r.id+'/'}>{r.name}</a>:r.name}</th>
          <td class={order==='down'?'best':''}>{r.down?mbps(r.down):'Chybí'}</td><td class={order==='up'?'best':''}>{r.up?mbps(r.up):'Chybí'}</td><td class={order==='n'?'best':''}>{r.n.toLocaleString('cs-CZ')}</td>
        </tr>)}</tbody>
      </table></div>}
      {!!small.length && <details><summary>Méně než 10 měření ({small.length})</summary><p>{small.map(x=>x.name+' ('+x.n+')').join(', ')}</p></details>}
    </div>
    <div class="tool-links">
      <a href={'/srovnani/?obec='+town.kod+'#najit'}>Srovnat tarify {town.v}</a>
      <a href={'/mapa-rychlosti-internetu/?obec='+town.kod}>Mapa rychlostí v obci</a>
      <a href="/regionalni-poskytovatele/">Regionální poskytovatelé</a>
    </div>
  </>;
}
