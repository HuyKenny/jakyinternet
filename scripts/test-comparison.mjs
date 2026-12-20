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
