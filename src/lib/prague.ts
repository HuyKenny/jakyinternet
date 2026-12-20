import { existsSync,readFileSync } from 'node:fs';
import raw from '../../data/prague.json';
import { providerById, slugify } from './data';

type Sample = [string,number,number];
const tiles=new Map<string,Record<string,Sample[]>>();
function lookup(cell:string):Sample[] {
  const tile=cell.split('_').map(c=>Math.floor(+c/20)).join('_');
  if(!tiles.has(tile)){
    const path='public/data/grid/'+tile+'.json';
    tiles.set(tile,existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{});
  }
  return tiles.get(tile)![cell] ?? [];
}
export const districts=raw.map(({name,cells})=>{
  const rows=cells.flatMap(lookup);
  const nets=Array.from(new Set(rows.map(r=>r[0]))).map(key=>{
    const tests=rows.filter(r=>r[0]===key).sort((a,b)=>a[2]-b[2]);
    const n=tests.reduce((s,t)=>s+t[1],0);
    let sum=0;
    const down=tests.find(t=>(sum+=t[1])>=n/2)![2];
    return {key,name:providerById[key]?.name ?? key.replace(/^isp:/,''),n,down};
  }).sort((a,b)=>b.n-a.n);
  const n=nets.reduce((s,t)=>s+t.n,0);
  return {name,slug:slugify(name),cells:cells.length,nets,n,indexed:n>=50 && nets.length>=2};
}).sort((a,b)=>a.name.localeCompare(b.name,'cs',{numeric:true}));
