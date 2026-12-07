import { obce, obcePages } from '../../lib/data';
const has = new Set(obcePages.map((o) => o.kod));
export function GET() {
  const rows = obce.map((o) => [o.nazev, o.okres, o.slug, has.has(o.kod) ? 1 : 0, o.kod]);
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json' } });
}
