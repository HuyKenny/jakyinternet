import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Tariff } from '../lib/data';
import { pragueDay, priceAt } from '../lib/costs';

export function useDay(initial='') {
  const [day,setDay]=useState(initial);
  useEffect(()=>{
    const refresh=()=>setDay(pragueDay());
    refresh();
    const id=setInterval(refresh,60000);
    window.addEventListener('pageshow',refresh);
    return ()=>{clearInterval(id);window.removeEventListener('pageshow',refresh)};
  },[]);
  return day;
}

export function usePrices(initial:Tariff[]) {
  const day=useDay();
  return useMemo(()=>day ? initial.map(t=>priceAt(t,day)):initial,[day,initial]);
}
