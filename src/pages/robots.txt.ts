export function GET() {
  const staging = import.meta.env.PUBLIC_ENV === 'staging';
  const body = staging
    ? 'User-agent: *\nDisallow: /\n'
    : 'User-agent: *\nDisallow: /go/\nDisallow: /internet/obec/\n\nSitemap: https://jakyinternet.cz/sitemap.xml\n';
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
