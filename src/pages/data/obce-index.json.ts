import { obce, obcePages } from '../../lib/data';
const has = new Set(obcePages.map((o) => o.kod));
// [nazev, okres, slug, hasPage, kod, x/100, y/100 (S-JTSK, for address -> municipality)]
export function GET() {
  const rows = obce.map((o) => [o.nazev, o.okres, o.slug, has.has(o.kod) ? 1 : 0, o.kod, o.x != null ? Math.round(o.x / 100) : 0, o.y != null ? Math.round(o.y / 100) : 0]);
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json' } });
}
