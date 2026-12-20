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
