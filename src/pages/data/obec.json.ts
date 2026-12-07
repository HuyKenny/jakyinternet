import { obce, coverage } from '../../lib/data';
// Compact data for municipalities without their own page (client-side view).
export function GET() {
  const out: Record<string, unknown> = {};
  for (const o of obce) {
    const c = coverage.obce[o.kod];
    out[o.kod] = [o.nazev, o.okres, o.kraj, o.v, o.pop, c ? c.n : 0, c ? c.down : 0, c ? c.p.map((p) => [p.id || '', p.name || '', p.n, p.down, p.up]) : []];
  }
  return new Response(JSON.stringify({ months: coverage.meta.months, obce: out }), { headers: { 'content-type': 'application/json' } });
}
