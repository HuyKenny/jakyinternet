import { useState } from 'preact/hooks';

const needs = [
  ['Prohlížení webu a e-mail',5,1],
  ['Video ve Full HD',8,1],
  ['Film nebo sport ve 4K',25,1],
  ['Videohovor v HD',5,5],
  ['Online hra bez stahování',5,2],
  ['Nahrávání dat do cloudu',2,20]
] as const;
export default function Needs() {
  const [counts,set]=useState(['1','0','1','1','0','0']);
  const ok=counts.every(n=>n!=='' && Number.isInteger(+n) && +n>=0 && +n<=50) && counts.some(n=>+n>0);
  const sum=(i:1|2)=>Math.ceil(needs.reduce((s,n,j)=>s+Number(counts[j])*n[i],0)*1.3);
  const down=sum(1), up=sum(2);
  const tier=[20,50,100,250,500,1000,2000].find(x=>x>=down) ?? down;
  return <div class="tool-duo"><div>
    <h2>Co u vás běží současně?</h2>
    <div class="tool-inputs">{needs.map(([name,d,u],i)=><label>{name}
      <input type="number" min="0" max="50" value={counts[i]} inputMode="numeric" onInput={e=>set(counts.map((v,j)=>i===j?e.currentTarget.value:v))}/>
      <small class="muted">{d} Mb/s dolů, {u} Mb/s nahoru</small>
    </label>)}</div>
    <button class="linkbtn" onClick={()=>set(needs.map(()=>'0'))}>Vynulovat počty</button>
  </div>
  <div class="tool-output" aria-live="polite">
    {ok?<><h2>Orientační minimum</h2>
      <strong>{down} Mb/s</strong><p>pro stahování</p>
      <strong>{up} Mb/s</strong><p>pro odesílání</p>
      <p>Hledejte tarif alespoň {tier} Mb/s. U poskytovatele zkontrolujte i odesílání, zvlášť pokud nahráváte velké soubory.</p>
      {tier<=2000?<a class="btn btn-primary" href={'/srovnani/?min='+tier+'&sort=total'}>Tarify od {tier} Mb/s →</a>:<p>Tato zátěž překračuje běžné domácí tarify. Zvažte individuální nabídku.</p>}</>:<p>Zadejte 0 až 50 zařízení u každé činnosti a alespoň jedno celkem.</p>}
  </div></div>;
}
