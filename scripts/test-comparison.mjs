// Run with Node 24, after the static build: node --test scripts/test-comparison.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cost24, fullCost24, modem24, payments24 } from '../src/lib/costs.ts';
import { goToTown, takeCell } from '../src/islands/geo.ts';

test('introductory prices, installation and missing costs', () => {
  const t = {price:599, promo:{price:299,months:12},modemMonthly:75,modemPromo:{price:1,months:12},installFee:0};
  assert.equal(cost24(t),10776);
  assert.equal(modem24(t),912);
  assert.equal(fullCost24(t),11688);
  assert.equal(fullCost24({...t,installFee:500}),12188);
  assert.equal(fullCost24({...t,installFee:undefined}),null);
  assert.equal(fullCost24({...t,modemMonthly:undefined}),null);
  assert.equal(fullCost24({...t,modemMonthly:0,modemPromo:null}),10776);
  assert.equal(payments24(null,{price:299,months:24}),7176);
  assert.equal(payments24(null,{price:299,months:12}),null);
});

test('changing municipality drops stale provider and address, preserving filters',()=>{
  let destination;
  global.location = {origin:'https://jakyinternet.cz',pathname:'/internet/praha/',search:'?p=o2&sort=total&min=100&obec=554782',assign:url=>{destination=new URL(url)}};
  const store=new Map();
  global.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  goToTown({kod:'582786',hasPage:true,slug:'brno',x:-598142,y:-1161111,address:'Example'},true);
  assert.equal(destination.pathname,'/internet/brno/');
  assert.equal(destination.search,'?min=100&sort=total');
  assert.equal(destination.hash,'#najit');
  assert.deepEqual(takeCell('582786'),{x:-599000,y:-1162000});
  assert.equal(takeCell('582786'),undefined);
  goToTown({kod:'568210',hasPage:false,slug:'hat'});
  assert.equal(destination.pathname,'/internet/obec/');
  assert.equal(destination.search,'?kod=568210');
  goToTown(null);
  assert.equal(destination.pathname,'/srovnani/');
});

test('homepage, city and country agree on the national statistic',()=>{
  const read=path=>readFileSync(new URL('../dist/'+path+'index.html',import.meta.url),'utf8');
  const home=read('');
  assert.equal((home.match(/for="home-place"/g) ?? []).length,1);
  const median=home.match(/ČR <b>(\d+ Mb\/s)<\/b>/)?.[1];
  assert.ok(median);
  assert.ok(read('internet/brno/').includes('vážený medián obcí '+median));
  assert.ok(read('nejrychlejsi-internet-v-obcich/').includes('<b>'+median+'</b>'));
  assert.ok(home.includes('href="/nejlevnejsi-internet/"'));
  for(const id of ['vodafone','poda','nejpripojeni','uvt']) assert.ok(home.includes('data-go="'+id+'"'));
  const districts=JSON.parse(readFileSync(new URL('../data/prague.json',import.meta.url)));
  assert.equal(districts.length,57);
  const cells=districts.flatMap(d=>d.cells);
  assert.equal(new Set(cells).size,cells.length);
});

import {monthly24,priceAt,switchingCost,localChoice,byCompleteCost,currentPromo,pragueDay} from '../src/lib/costs.ts';
import {ranked,wifiPlan,quality,tradeoffs,missingFees} from '../src/lib/advice.ts';
import {cellSummary} from '../src/islands/geo.ts';
const catalog=JSON.parse(readFileSync(new URL('../data/tariffs.json',import.meta.url)));
test('monthly rate includes both introductory periods and prorates installation',()=>{
  const t={price:599,promo:{price:299,months:12},modemMonthly:75,modemPromo:{price:1,months:12},installFee:500};
  assert.equal(monthly24(t),507.83);
  assert.equal(monthly24({...t,installFee:undefined}),null);
  const old=payments24(799,{price:499,months:6});
  assert.equal(old-switchingCost(t,500),4688);
  assert.equal(switchingCost({...t,modemMonthly:undefined},0),null);
});
test('local choice requires measured network and complete costs, regardless of commission',()=>{
  const offer={provider:'local',price:400,installFee:0,modemMonthly:0};
  const others=[{...offer,provider:'notHere',price:99},{...offer,provider:'partner',price:350,modemMonthly:80},{...offer,provider:'partner',price:250,installFee:null}];
  const matches=[...others,offer];
  assert.deepEqual(localChoice(matches,['local','partner']),{best:offer,count:2,providers:2});
  assert.equal(localChoice(matches,[]).best,undefined);
  assert.equal(localChoice([others[2]],['partner']).best,undefined);
  assert.equal(matches.sort(byCompleteCost).at(-1),others[2]);
});
test('offer expiry follows Prague calendar and stale undated promotions leave the deals page',()=>{
  const t={promo:{price:299,months:12},modemPromo:{price:1,months:12},price:599,modemMonthly:75,installFee:0,promoUntil:'2026-12-31',modemUntil:'2026-12-31',verified:'2026-12-20'};
  assert.equal(pragueDay(new Date('2026-12-31T23:00:00Z')),'2027-01-01');
  assert.equal(monthly24(priceAt(t,'2026-12-31')),487);
  assert.equal(monthly24(priceAt(t,'2027-01-01')),674);
  assert.ok(currentPromo(t,'2026-12-31'));
  assert.ok(!currentPromo(t,'2027-01-01'));
  assert.ok(!currentPromo({...t,promoUntil:undefined},'2027-01-19'));
  assert.equal(priceAt({...t,promoUntil:undefined},'2027-01-19').promo,null);
});
test('every tariff has a reason for and against, missing data stays explicit',()=>{
  for(const t of catalog){
    const {benefits,limits}=tradeoffs(t);
    assert.ok(benefits.length && limits.length,t.id);
    if(t.tech!=='iptv') assert.equal(!!missingFees(t),monthly24(t)==null,t.id);
  }
});
test('map weights by samples, ranking ignores small samples, and tools handle thresholds',()=>{
  const networks=[{key:'a',n:10,down:80,up:60},{key:'b',n:20,down:180,up:30},{key:'c',n:3,down:700,up:550}];
  assert.deepEqual(cellSummary({networks},''),{n:33,down:180});
  assert.deepEqual(cellSummary({networks},'a'),{n:10,down:80});
  assert.deepEqual(cellSummary({networks},'missing'),{n:0,down:undefined});
  assert.deepEqual(ranked(networks).map(x=>x.key),['b','a']);
  assert.equal(ranked(networks,'up')[0].key,'a');
  assert.equal(quality({latency:35,jitter:5,download:25e6})[1][1],'Dostatečná rychlost a odezva');
  assert.equal(quality({download:14e6})[2][1],'Full HD');
  assert.equal(quality({latency:20})[0][1],'Chybí měření');
  assert.equal(wifiPlan(120,2,1,false).total,2);
  assert.equal(wifiPlan(120,2,1,true).total,4);
});
test('all eight tools are listed and indexed, letter form has no tag manager or data submission fields',()=>{
  const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
  for(const slug of ['akce-internet','kalkulacka-uspory-internetu','porovnani-tarifu-internetu','vypoved-internetu','zebricek-poskytovatelu','mapa-rychlosti-internetu','test-internetu-pro-hry','kalkulacka-pokryti-wifi']){
    assert.ok(read('nastroje/index.html').includes('href="/'+slug+'/"'));
    assert.ok(read('sitemap.xml').includes('/'+slug+'/</loc>'));
    assert.equal((read(slug+'/index.html').match(/<h1\b/g)||[]).length,1);
  }
  assert.doesNotMatch(read('vypoved-internetu/index.html'),/googletagmanager|<input[^>]* name=/i);
});
