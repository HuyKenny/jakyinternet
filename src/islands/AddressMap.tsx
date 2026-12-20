import { useState,useEffect,useRef } from 'preact/hooks';
import { gridCells,cellSummary,loadIndex,takeCell,goToTown,type Cell } from './geo';
import PlaceSearch,{type Place} from './PlaceSearch';
import { mbps } from './TariffCard';

type Area={place:Place;x:number;y:number;label:string};
const fallback:Area={place:{kod:'554782',nazev:'Praha',okres:'Praha',hasPage:true,slug:'praha'},x:-744,y:-1044,label:'Praha · ukázka'};
const bands=['#965026','#137861','#0054c9','#5136ad'];
const band=(n:number)=>n<30?0:n<100?1:n<250?2:3;
const base='https://ags.cuzk.gov.cz/arcgis1/services/ZTM/ZTM10/MapServer/WMSServer';
export default function AddressMap({names}:{names:Record<string,string>}) {
  const [area,setArea]=useState(fallback);
  const [radius,zoom]=useState(2);
  const [index,setIndex]=useState(12);
  const [cells,setCells]=useState<Cell[]>([]);
  const [key,filter]=useState('');
  const [mapError,setError]=useState(false);
  const [msg,message]=useState('');
  const [overlay,toggle]=useState(true);
  const request=useRef(0);
  async function pick(place:Place, rough=false) {
    const id=++request.current;
    const row=(await loadIndex()).find(x=>x[4]===place.kod);
    const x=place.x??(row?.[5]||0)*100, y=place.y??(row?.[6]||0)*100;
    if(id!==request.current)return;
    if(!x||!y) {message('Souřadnice obce chybí. Zkuste zadat ulici.');return}
    message('');
    setArea({place,x:Math.floor(x/1000),y:Math.floor(y/1000),label:rough?place.nazev+' · okolí vybraného místa':place.address||place.nazev+' · střed obce'});
  }
  useEffect(()=>{
    const code=new URLSearchParams(location.search).get('obec');
    if(!code||!/^\d{6}$/.test(code))return;
    const cell=takeCell(code);
    loadIndex().then(rows=>{
      const r=rows.find(x=>x[4]===code);
      if(r && !request.current)return pick({kod:code,nazev:r[0],okres:r[1],hasPage:!!r[3],slug:r[2],...cell},!!cell);
    }).catch(()=>message('Obec se nepodařilo načíst.'));
  },[]);
  useEffect(()=>{
    let cancelled=false;
    setError(false);setCells([]);filter('');setIndex(2*radius*(radius+1));
    gridCells(area.x,area.y,radius).then(data=>{if(!cancelled)setCells(data)});
    return ()=>{cancelled=true};
  },[area,radius]);
  const size=radius*2+1;
  const box=[area.x-radius,area.y-radius,area.x+radius+1,area.y+radius+1].map(n=>n*1000).join(',');
  const map=base+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=0&STYLES=&SRS=EPSG:5514&BBOX='+box+'&WIDTH=800&HEIGHT=800&FORMAT=image/jpeg';
  const name=(key:string)=>names[key]||key.replace(/^isp:/,'');
  const networks=[...new Set(cells.flatMap(c=>c.networks.map(n=>n.key)))].sort((a,b)=>name(a).localeCompare(name(b),'cs'));
  const selected=cells[index];
  const rows=selected?.networks.filter(n=>!key||n.key===key)??[];
  const center=2*radius*(radius+1);
  return <>
    <div class="tool-search-row">
      <PlaceSearch inputId="map-place" mode="auto" tabs={false} onPick={p=>pick(p)} placeholder="Ulice a číslo domu, obec" cta="Zobrazit mapu"/>
      <label>Síť v oblasti<select value={key} onChange={e=>filter(e.currentTarget.value)}><option value="">Všechny sítě</option>{networks.map(n=><option value={n}>{name(n)}</option>)}</select></label>
    </div>
    {msg && <p role="alert">{msg}</p>}
    <div class="tool-duo">
      <div>
        <div class="tool-buttons">{[1,2,3].map(r=><button type="button" class={'btn btn-sm'+(r===radius?' btn-primary':'')} aria-pressed={r===radius} onClick={()=>zoom(r)}>{r*2+1} × {r*2+1} km</button>)}
          <label><input type="checkbox" checked={overlay} onChange={e=>toggle(e.currentTarget.checked)}/> Rychlosti</label>
        </div>
        <div class="speed-grid" style={{gridTemplateColumns:'repeat('+size+',1fr)'}} aria-label="Mapa stahování v Mb/s">
          <img key={map} alt="Topografická mapa okolí" aria-hidden="true" width="800" height="800" src={map} referrerPolicy="no-referrer" onError={()=>setError(true)} hidden={mapError}/>
          {cells.map((c,i)=>{
            const {down,n}=cellSummary(c,key);
            const title=(i===center?'Hledané místo. ':'')+'Řádek '+(1+Math.floor(i/size))+', sloupec '+(1+i%size)+'. '+(down!=null?down+' Mb/s, '+n+' měření':'Bez údajů');
            return <button key={c.x+'_'+c.y} type="button" aria-label={title} aria-pressed={index===i} title={title}
              class={i===center?'origin':''} onClick={()=>setIndex(i)}
              style={{background:overlay&&down!=null?bands[band(down)]+'46':'transparent'}}>
                {overlay && down!=null && <span style={{background:bands[band(down)]}}>{down}</span>}
            </button>;
          })}
        </div>
        {mapError && <p class="small">Podklad ČÚZK není dostupný. Číselná mřížka zůstává funkční.</p>}
        <div class="legend-bar">{['pod 30','30 až 99','100 až 249','250 a více'].map((l,i)=><span><i style={{background:bands[i]}}/>{l}</span>)} Mb/s</div>
        <p class="small muted">Sever je nahoře. Žlutý bod označuje pole hledaného místa. Bez čísla nejsou pro výběr k dispozici data. Mapový podklad © <a href="https://geoportal.cuzk.gov.cz/">ČÚZK, ZTM 10</a>.</p>
      </div>
      <div class="tool-output" aria-live="polite">
        <p><b>{area.label}</b></p>
        <h2>{index===center?'Hledané pole':'Vybrané pole'} · 1 km²</h2>
        {!selected?<p>Načítáme měření…</p>:rows.length?<><strong>{mbps(cellSummary(selected,key).down!)}</strong><p>Vážený medián · {cellSummary(selected,key).n} měření</p>
          <dl>{rows.map(n=><div><dt>{name(n.key)} <small>{n.n} měření</small></dt><dd>{mbps(n.down)}</dd></div>)}</dl></>:<p>V tomto poli nemáme pro výběr dost měření. Vyberte sousední pole nebo jinou síť.</p>}
        {index!==center && <p><button class="linkbtn" onClick={()=>setIndex(center)}>Zpět na hledané pole</button></p>}
        <button class="btn btn-primary" onClick={()=>goToTown(area.place)}>Tarify pro hledané místo →</button>
        <p style={{marginTop:10}}><a href={'/zebricek-poskytovatelu/?obec='+area.place.kod}>Žebříček sítí v obci</a></p>
      </div>
    </div>
  </>;
}
