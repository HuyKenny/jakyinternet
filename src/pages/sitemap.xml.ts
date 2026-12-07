import { getCollection } from 'astro:content';
import { obcePages, providers, TECH, VERIFIED } from '../lib/data';

export async function GET() {
  const posts = await getCollection('poradna');
  const urls: [string, string][] = [
    ...['/', '/srovnani/', '/nejlevnejsi-internet/', '/nejlepsi-internet-na-doma/', '/dostupnost-internetu/', '/srovnani-poskytovatelu/',
      '/opticky-internet-nebo-5g/', '/internet-na-chatu/', '/mereni-rychlosti-internetu/', '/internet-a-televize/', '/internet/',
      '/poradna/', '/jak-srovnavame/', '/kontakt/'].map((u) => [u, VERIFIED] as [string, string]),
    ...(['optika', 'kabel', 'dsl', '5g', 'bezdrat'] as const).map((k) => [`/${TECH[k].slug}/`, VERIFIED] as [string, string]),
    ...providers.map((p) => [`/poskytovatele/${p.id}/`, VERIFIED] as [string, string]),
    ...posts.filter((p) => p.id !== 'opticky-internet-vs-5g').map((p) => [`/poradna/${p.id}/`, p.data.date.toISOString().slice(0, 10)] as [string, string]),
    ...obcePages.map((o) => [`/internet/${o.slug}/`, VERIFIED] as [string, string]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(([u, d]) => `<url><loc>https://jakyinternet.cz${u}</loc><lastmod>${d}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml' } });
}
