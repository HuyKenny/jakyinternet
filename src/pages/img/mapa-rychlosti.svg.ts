import { obce, coverage } from '../../lib/data';
import { BUCKETS } from '../../lib/map';

// Dot map of Czechia: one dot per municipality, colour = median download measured there (ČTÚ NetTest).
// Dots appear in 10 west→east bands (CSS animation inside the SVG, runs when the lazy <img> loads).
const W = 800, LON0 = 12.09, LAT0 = 51.06, K = W / ((18.86 - LON0) * Math.cos((49.8 * Math.PI) / 180));
const H = Math.round((LAT0 - 48.55) * K);
const BANDS = 10;

export function GET() {
  const bands: string[][] = Array.from({ length: BANDS }, () => []);
  const rows = obce
    .filter((o) => o.lat != null && o.lon != null)
    .map((o) => ({ o, c: coverage.obce[o.kod] }))
    .sort((a, b) => (a.c ? a.c.down : -1) - (b.c ? b.c.down : -1)); // fastest drawn last (on top)
  for (const { o, c } of rows) {
    const x = (o.lon! - LON0) * Math.cos((49.8 * Math.PI) / 180) * K;
    const y = (LAT0 - o.lat!) * K;
    const band = Math.min(BANDS - 1, Math.max(0, Math.floor((x / W) * BANDS)));
    const b = c ? BUCKETS.findIndex((k) => c.down < k.max) : -1;
    bands[band].push(c ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c.n >= 20000 ? 11 : c.n >= 4000 ? 7 : c.n >= 200 ? 4.2 : c.n >= 30 ? 3.2 : 2.5}" class="b${b}"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.5" class="n"/>`);
  }
  const css = [
    ...BUCKETS.map((k, i) => `.b${i}{fill:${k.color}}`),
    '.n{fill:#e4e7ec}',
    '.b4{stroke:#0d1b2a;stroke-width:.8}',
    '@media (prefers-reduced-motion:no-preference){g{animation:in .7s cubic-bezier(.3,1.3,.5,1) both}',
    ...Array.from({ length: BANDS }, (_, i) => `g:nth-of-type(${i + 1}){animation-delay:${(i * 0.09).toFixed(2)}s}`),
    '}@keyframes in{from{opacity:0;transform:translateY(10px)}}',
  ].join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 ${W + 12} ${H + 12}" role="img" aria-label="Mapa naměřených rychlostí internetu podle obcí"><style>${css}</style>${bands.map((b) => `<g>${b.join('')}</g>`).join('')}</svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml' } });
}
