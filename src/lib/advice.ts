import type { Tariff } from './data';
import { fullCost24 } from './costs.ts';

export function tradeoffs(t:Tariff) {
  const benefits:string[]=[], limits:string[]=[];
  if (t.up && t.down && t.up===t.down) benefits.push('Stejná rychlost odesílání i stahování.');
  else if (t.up && t.down && t.up*4<t.down) limits.push('Odesílání je výrazně pomalejší než stahování.');
  if (t.tech==='optika') benefits.push('Optická přípojka se hodí pro souběžné používání více zařízení.');
  if (t.tech==='5g') benefits.push('Připojení bez pevné přípojky.');
  if (t.installFee===0) benefits.push(t.install?.includes('online')?'Při online objednávce instalace zdarma.':'Instalace zdarma podle nabídky.');
  if (t.modemMonthly===0) benefits.push('Za zapůjčené zařízení neplatíte měsíční poplatek.');
  if (t.tv?.included) benefits.push(t.tv.name+' je v ceně.');
  if (t.commitment===0) benefits.push('Smlouva bez závazku.');
  else if(t.commitment>0) limits.push('Závazek na '+t.commitment+' měsíců.');
  if (t.promo && t.price && t.price>t.promo.price) limits.push('Po akci zaplatíte za tarif o '+(t.price-t.promo.price)+' Kč měsíčně víc.');
  if (t.modemPromo && t.modemMonthly) limits.push('Po akci se cena modemu zvedne na '+t.modemMonthly+' Kč měsíčně.');
  if (t.tech==='dsl') limits.push('Rychlost závisí na délce a kvalitě vedení.');
  if (t.tech==='bezdrat'||t.tech==='5g') limits.push('Rychlost ovlivňuje kvalita signálu a vytížení sítě.');
  if (t.tech==='kabel') limits.push('V domě musí být vhodný kabelový rozvod.');
  if (t.tech==='optika') limits.push('Vyžaduje optickou přípojku v domě.');
  if (t.tech!=='iptv' && fullCost24(t)==null) limits.unshift('Pro úplný součet chybí '+missingFees(t)+'.');
  if (t.tech==='iptv') {
    if(t.tv?.channels) benefits.push('Výběr z více kanálů v jednom balíčku.');
    limits.push('Při sledování přes internet potřebujete stabilní připojení.');
  }
  return {benefits:benefits.slice(0,2), limits:limits.slice(0,2)};
}

export function missingFees(t:Tariff) {
  return [t.price==null?'běžná cena':'', t.modemMonthly==null?'cena zařízení':'', t.installFee==null?'cena instalace':''].filter(Boolean).join(', ');
}

export type Network={name:string; id:string; n:number; down:number; up:number};
export function ranked(rows:Network[], order:'down'|'up'|'n'='down') {
  return rows.filter(x=>x.n>=10 && (order==='n'||x[order]>0)).sort((a,b)=>b[order]-a[order] || b.n-a.n || a.name.localeCompare(b.name,'cs'));
}

export function quality(m:{download?:number;upload?:number;latency?:number;jitter?:number}) {
  const {latency:ping,jitter}=m;
  const down=m.download==null?null:m.download/1e6;
  const up=m.upload==null?null:m.upload/1e6;
  const unknown='Chybí měření';
  return [
    ['Online hry',ping==null||jitter==null?unknown:ping<=40 && jitter<=10?'Dobré podmínky':ping<=80 && jitter<=20?'Možné zpoždění':'Vysoká odezva nebo kolísání'],
    ['Cloudové hraní ve Full HD',down==null||ping==null?unknown:down>=25 && ping<80?'Dostatečná rychlost a odezva':'Málo rychlosti nebo vysoká odezva'],
    ['Sledování videa',down==null?unknown:down>=15?'Až 4K':down>=5?'Full HD':down>=3?'HD':'Zkuste nižší rozlišení'],
    ['Vlastní živé vysílání',up==null?unknown:up>=10?'Rezerva pro stream 6 Mb/s':up>=6?'Malá rezerva pro 6 Mb/s':'Snižte datový tok pod 6 Mb/s']
  ];
}

export function wifiPlan(area:number,floors:number,walls:number,edge:boolean) {
  // A planning scenario, not a radio survey. Always round up by floor.
  const capacity=Math.floor(([85,60,38][walls] ?? 60)*(edge ? .75 : 1));
  const perFloor=Math.max(1,Math.ceil(area/floors/capacity));
  return {capacity,perFloor,total:perFloor*floors};
}
