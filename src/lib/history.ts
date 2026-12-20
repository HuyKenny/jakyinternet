import { execFileSync } from 'node:child_process';
import { internetTariffs, type Tariff } from './data';
type Point = Pick<Tariff,'price'|'verified'|'source'> & {promo?:Tariff['promo']};
const records=new Map<string,Map<string,Point>>();
const prefix='https://www.o2.cz/osobni/podpora/ceniky-a-dokumenty/cenik-zakladnich-sluzeb/';
for(const [id,old,updated] of [
  ['o2-opticky-250',399,449],['o2-opticky-500',499,549],['o2-opticky-1000',599,599],['o2-opticky-2000',899,899],
  ['o2-kabelovy-100',299,349],['o2-kabelovy-300',399,449]
] as const) {
  records.set(id,new Map([
    ['2025-08-01',{verified:'2025-08-01',price:old,source:prefix+'platnost-od-1.-8.-2025/Cenik_zakladnich_sluzeb_01_08_2025.pdf#page=50'}],
    ['2026-10-19',{verified:'2026-10-19',price:updated,source:prefix+'platnost-od-19.-10.-2026/Cenik_zakladnich_sluzeb_19_10_2026.pdf#page=54'}]
  ]));
}
function add(rows:Tariff[]){
  for(const t of rows){
    if(t.tech==='iptv'||t.price==null) continue;
    if(!records.has(t.id)) records.set(t.id,new Map());
    records.get(t.id)!.set(t.verified,{verified:t.verified,price:t.price,source:t.source,promo:t.promo});
  }
}
// Production checkout has full Git history. A source archive still has the published price lists.
const git=(...args:string[])=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
try {
  const versions=git('log','--first-parent','--reverse','--format=%H','--','data/tariffs.json');
  for(const hash of versions.split('\n').filter(Boolean))
    add(JSON.parse(git('show',hash+':data/tariffs.json')));
} catch { console.warn('Price history limited to available price lists.'); }
add(internetTariffs);
export const history=internetTariffs.flatMap(t=>{
  const points=[...records.get(t.id)?.values() ?? []].sort((a,b)=>a.verified.localeCompare(b.verified));
  return points.length ? [{t,points}] : [];
}).sort((a,b)=>b.points.length-a.points.length);
