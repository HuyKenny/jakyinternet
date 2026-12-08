import { obce, coverage } from '../../lib/data';
// Open data: median measured download speed per municipality (CTU NetTest, CC BY 4.0)
export function GET() {
  const rows = obce.filter((o) => coverage.obce[o.kod]).map((o) => {
    const c = coverage.obce[o.kod];
    return [o.nazev, o.okres, o.kraj, o.pop, c.n, c.down].map((v) => (typeof v === 'string' && /[",;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',');
  });
  const csv = ['obec,okres,kraj,obyvatele,pocet_mereni,median_stahovani_mbps', ...rows].join('\n') + '\n';
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8' } });
}
