import type { Tariff } from './data';

export type Rate = {price: number; months: number};
export function payments24(monthly: number | null, intro?: Rate | null) {
  const count = intro ? Math.min(24, Math.max(0, intro.months)) : 0;
  if (monthly == null && count < 24) return null;
  return (intro?.price ?? 0) * count + (monthly ?? 0) * (24 - count);
}
export const cost24 = (t: Tariff) => payments24(t.price, t.promo);
export const modem24 = (t: Tariff) => payments24(t.modemMonthly ?? null, t.modemPromo);
export function fullCost24(t: Tariff) {
  const tariff = cost24(t), modem = modem24(t);
  return tariff == null || modem == null || t.installFee == null ? null : tariff + modem + t.installFee;
}

export function monthly24(t: Tariff) {
  const full = fullCost24(t);
  return full == null ? null : Math.round(full * 100 / 24) / 100;
}

/** A missing fee never competes with a confirmed zero fee. */
export function byCompleteCost(a:Tariff,b:Tariff) {
  return (fullCost24(a) ?? Infinity) - (fullCost24(b) ?? Infinity)
    || (cost24(a) ?? Infinity) - (cost24(b) ?? Infinity)
    || (b.down ?? 0) - (a.down ?? 0);
}

export function localChoice(list:Tariff[], keys:string[]) {
  const measured=new Set(keys);
  const known=list.filter(t=>measured.has(t.provider) && fullCost24(t)!=null).sort(byCompleteCost);
  return {best:known[0], count:known.length, providers:new Set(known.map(t=>t.provider)).size};
}

export function switchingCost(t:Tariff, transition:number) {
  const full=fullCost24(t);
  return full==null?null:Math.round((full+transition)*100)/100;
}
export function pragueDay(date=new Date()) {
  return date.toLocaleDateString('sv-SE',{timeZone:'Europe/Prague'});
}
export function priceAt(t:Tariff, day:string):Tariff {
  const tooOld=t.tech!=='iptv' && !t.promoUntil && Date.parse(day)-Date.parse(t.verified)>=30*86400000;
  const expired=!!t.promo && (tooOld || (!!t.promoUntil && day>t.promoUntil));
  const modemExpired=!!t.modemPromo && !!t.modemUntil && day>t.modemUntil;
  if(!expired && !modemExpired) return t;
  return {...t,...(expired ? {promo:null,note:'Slevu již nemáme potvrzenou. Ověřte aktuální nabídku.'} : {}),
    ...(modemExpired?{modemPromo:undefined,router:t.modemMonthly!=null?'Modem za '+t.modemMonthly+' Kč/měs.':'Cenu zařízení ověřte u operátora'}:{})};
}

// An open-ended campaign needs a recent price check before we promote it.
export function currentPromo(t:Tariff, day:string) {
  if(!t.promo || t.tech==='iptv' || !t.verified || day<t.verified) return false;
  return t.promoUntil ? day<=t.promoUntil : Date.parse(day)-Date.parse(t.verified)<30*86400000;
}
