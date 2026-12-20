import { districts } from '../lib/prague';
import { getCollection } from 'astro:content';
import { obceIndexed, obce, providers, TECH, VERIFIED, coverage, krajSlug, hasKrajHub } from '../lib/data';

// lastmod only where we know when the content really changed:
// tariff pages = last price check, town and region pages = last coverage data, articles = their date, static pages none.
export async function GET() {
  const posts = (await getCollection('poradna')).filter((p) => p.id !== 'opticky-internet-vs-5g');
  const reviews = await getCollection('recenze');
  const dataDate = coverage.meta.generated;
  const kraje = [...new Set(obce.map((o) => o.kraj))].filter(hasKrajHub);
  const urls: [string, string | null][] = [
    ...['/', '/srovnani/', '/nejlevnejsi-internet/', '/nejlepsi-internet-na-doma/', '/dostupnost-internetu/', '/srovnani-poskytovatelu/',
      '/opticky-internet-nebo-5g/', '/internet-na-chatu/', '/internet-a-televize/', '/5g-modem-na-sim/', '/cetin-internet/'].map((u) => [u, VERIFIED] as [string, string]),
    ...(['optika', 'kabel', 'dsl', '5g', 'bezdrat'] as const).map((k) => [`/${TECH[k].slug}/`, VERIFIED] as [string, string]),
    ...providers.map((p) => [`/poskytovatele/${p.id}/`, VERIFIED] as [string, string]),
    ...['/mereni-rychlosti-internetu/', '/internet/'].map((u) => [u, dataDate] as [string, string]),
    ...kraje.map((k) => [`/internet/kraj/${krajSlug(k)}/`, dataDate] as [string, string]),
    ...obceIndexed.map((o) => [`/internet/${o.slug}/`, dataDate] as [string, string]),
    ...posts.map((p) => [`/poradna/${p.id}/`, (p.data.updated ?? p.data.date).toISOString().slice(0, 10)] as [string, string]),
    ...reviews.map((r) => [`/recenze/${r.data.provider}/`, (r.data.updated ?? r.data.date).toISOString().slice(0, 10)] as [string, string]),
    ...districts.filter(d=>d.indexed).map(d=>['/internet/praha/'+d.slug+'/', dataDate] as [string,string]),
    ...['/nastroje/','/kalkulacka-uspory-internetu/','/porovnani-tarifu-internetu/','/akce-internet/','/mapa-rychlosti-internetu/','/zebricek-poskytovatelu/','/test-internetu-pro-hry/','/kalkulacka-pokryti-wifi/','/vypoved-internetu/',
      '/kalkulacka-rychlosti-internetu/','/kalkulacka-ceny-internetu/','/vodafone-vs-o2-vs-t-mobile/','/internet/praha/mestske-casti/','/historie-cen-internetu/','/regionalni-poskytovatele/','/zkusenosti-s-poskytovateli/','/mapa-vypadku-internetu/'].map(u=>[u,null] as [string,null]),
    ...['/wifi-test/', '/ping-test/', '/vypadek-internetu/', '/vypadek-internetu/o2/', '/vypadek-internetu/vodafone/', '/vypadek-internetu/t-mobile/', '/vypadek-internetu/poda/',
      '/poradna/', '/recenze/', '/jak-srovnavame/', '/kontakt/', '/o-nas/', '/nejrychlejsi-internet-v-obcich/', '/ochrana-osobnich-udaju/'].map((u) => [u, null] as [string, null]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(([u, d]) => `<url><loc>https://jakyinternet.cz${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml' } });
}
