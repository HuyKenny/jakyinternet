import {useState} from 'preact/hooks';
import {wifiPlan} from '../lib/advice';

export default function WifiPlan(){
  const [area,size]=useState('80'),[floors,levels]=useState(1),[walls,wall]=useState(1),[edge,place]=useState(false);
  const {capacity,total,perFloor}=wifiPlan(Number(area),floors,walls,edge);
  const ok=+area>=10 && +area<=500 && Number.isInteger(+area) && +area/floors>=10;
  return <div class="tool-duo">
    <div>
      <h2>Rozložení domácnosti</h2>
      <div class="tool-inputs">
        <label>Celková plocha v m²<input type="number" inputMode="numeric" min="10" max="500" value={area} onInput={e=>size(e.currentTarget.value)}/></label>
        <label>Počet podlaží<select value={floors} onChange={e=>levels(+e.currentTarget.value)}>{[1,2,3,4].map(n=><option>{n}</option>)}</select></label>
        <label>Převládající příčky<select value={walls} onChange={e=>wall(+e.currentTarget.value)}><option value="0">Lehké nebo otevřený prostor</option><option value="1">Cihlové</option><option value="2">Železobetonové nebo silné zdi</option></select></label>
        <label>Umístění routeru<select value={edge?'edge':'center'} onChange={e=>place(e.currentTarget.value==='edge')}><option value="center">Přibližně uprostřed</option><option value="edge">Na kraji nebo v rohu</option></select></label>
      </div>
      <p>Plochu všech podlaží sečtěte. Počítáme se stejně velkými podlažími. Terasu, sklep a zahradu ověřte měřením zvlášť.</p>
    </div>
    <div class="tool-output" aria-live="polite">
      <h2>Orientační návrh</h2>
      {!ok?<p>Zadejte celou plochu od 10 do 500 m², alespoň 10 m² na podlaží.</p>:<>
        <strong>{total} {total===1?'přístupový bod':total<5?'přístupové body':'přístupových bodů'}</strong>
        <p>Včetně hlavního routeru. Na každé podlaží počítáme {perFloor} {perFloor===1?'bod':perFloor<5?'body':'bodů'}.</p>
        <div class="wifi-diagram" aria-hidden="true">{Array.from({length:floors},(_,i)=><div><span>{floors-i}. podlaží</span>{Array.from({length:perFloor},(_,j)=><i class={i===floors-1&&j===0?'router':''}/>)}</div>)}</div>
        <p>V tomto modelu připadá na jeden bod až {capacity} m². {edge?'Nejdřív zkuste router přesunout více do středu. ':''}
          {total>1?'Přídavné body propojte pokud možno kabelem. U bezdrátového propojení umístěte další bod tam, kde je ještě dobrý signál.':'Začněte s jedním routerem a ověřte nejvzdálenější pokoj.'}</p>
        <a class="btn btn-primary" href="/wifi-test/">Změřit rychlost Wi-Fi</a>
      </>}
    </div>
  </div>;
}
