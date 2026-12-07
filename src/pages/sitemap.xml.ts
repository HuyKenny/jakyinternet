import { getCollection } from 'astro:content';
import { obcePages, providers, TECH, VERIFIED } from '../lib/data';

export async function GET() {
  const posts = await getCollection('poradna');
  const urls: [string, string][] = [
    ['/', VERIFIED], ['/srovnani/', VERIFIED], ['/internet/', VERIFIED], ['/poskytovatele/', VERIFIED],
    ['/internet-s-televizi/', VERIFIED], ['/test-rychlosti/', VERIFIED], ['/poradna/', VERIFIED], ['/jak-srovnavame/', VERIFIED], ['/kontakt/', VERIFIED],
    ...(['optika', 'kabel', 'dsl', '5g', 'bezdrat'] as const).map((k) => [`/${TECH[k].slug}/`, VERIFIED] as [string, string]),
    ...providers.map((p) => [`/poskytovatele/${p.id}/`, VERIFIED] as [string, string]),
    ...posts.map((p) => [`/poradna/${p.id}/`, p.data.date.toISOString().slice(0, 10)] as [string, string]),
    ...obcePages.map((o) => [`/internet/${o.slug}/`, VERIFIED] as [string, string]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(([u, d]) => `<url><loc>https://jakyinternet.cz${u}</loc><lastmod>${d}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml' } });
}
