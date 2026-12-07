// Renders public/og.png (1200x630) and the PNG icons from the brand SVG with headless Chromium,
// so the logo is identical everywhere. Run once after a brand change; output is committed.
// Needs: CHROMIUM (default /usr/bin/chromium) and puppeteer-core (dev dependency).
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const font = (f) => `url(data:font/woff2;base64,${readFileSync(root + 'node_modules/@fontsource-variable/figtree/files/' + f).toString('base64')})`;
const css = `@font-face{font-family:F;src:${font('figtree-latin-wght-normal.woff2')};font-weight:300 900}
@font-face{font-family:F;src:${font('figtree-latin-ext-wght-normal.woff2')};font-weight:300 900;unicode-range:U+0100-024F}
*{margin:0;box-sizing:border-box}body{font-family:F;color:#0d1b2a}`;
const fav = readFileSync(root + 'public/favicon.svg', 'utf8');
const mark = (hook = '#1f5eff', ink = '#0d1b2a') => `<svg viewBox="0 0 32 32"><path d="M9.5 11.5a6.5 6.5 0 1 1 9.6 5.7c-2.1 1.2-3.1 2.4-3.1 4.6v.7" fill="none" stroke="${hook}" stroke-width="4" stroke-linecap="round"/><path d="M13.6 10.6a2.6 2.6 0 0 1 4.8 0" fill="none" stroke="${hook}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="27.3" r="2.9" fill="#ffd25e" stroke="${ink}" stroke-width="1.6"/></svg>`;
const og = `<style>${css}
.c{width:1200px;height:630px;background:#f4f6f9;padding:40px}
.k{position:relative;height:100%;background:#fff;border:2px solid #e4e7ec;border-radius:36px;padding:54px 60px;overflow:hidden}
.l{display:flex;align-items:center;gap:10px;font-size:44px;font-weight:800;letter-spacing:-.045em}.l svg{width:64px;height:64px;margin-left:-8px}.l span{font-weight:550}
h1{margin-top:58px;font-size:80px;line-height:1.02;letter-spacing:-.045em;font-weight:800;max-width:720px}h1 em{font-style:normal;color:#1f5eff}
p{margin-top:30px;font-size:29px;color:#475467;line-height:1.45}
.big{position:absolute;right:40px;bottom:28px;width:340px;height:340px}
.tag{position:absolute;right:70px;top:64px;background:#ffd25e;border:3px solid #0d1b2a;border-radius:999px;padding:10px 22px;font-size:26px;font-weight:800;transform:rotate(6deg);box-shadow:4px 4px 0 #0d1b2a}
</style><div class="c"><div class="k">
<div class="l">${mark()}<div><span>jaký</span>internet</div></div>
<h1>Najděte svůj internet <em>podle adresy</em></h1>
<p>Ceny i po skončení akce · naměřené rychlosti ČTÚ<br>Bez zadávání e-mailu a telefonu</p>
<div class="big"><svg viewBox="0 0 32 32"><path d="M9.5 11.5a6.5 6.5 0 1 1 9.6 5.7c-2.1 1.2-3.1 2.4-3.1 4.6v.7" fill="none" stroke="#dbe5ff" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="27.3" r="2.9" fill="#ffd25e" stroke="#0d1b2a" stroke-width="1"/></svg></div>
<div class="tag">bez telefonátu</div>
</div></div>`;
const b = await puppeteer.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
const p = await b.newPage();
const shot = async (html, w, h, out) => {
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  writeFileSync(root + 'public/' + out, await p.screenshot({ type: 'png', clip: { x: 0, y: 0, width: w, height: h } }));
};
await shot(og, 1200, 630, 'og.png');
// apple-touch: full-bleed square (iOS rounds the corners itself)
const icon = (s, rounded) => `<style>*{margin:0}body{width:${s}px;height:${s}px;background:${rounded ? 'transparent' : '#1f5eff'}}svg{width:${s}px;height:${s}px;display:block}</style>${rounded ? fav : fav.replace('rx="8"', 'rx="0"')}`;
await shot(icon(180, false), 180, 180, 'apple-touch-icon.png');
await p.setViewport({ width: 512, height: 512 });
for (const s of [192, 512]) {
  await p.setContent(icon(s, true));
  writeFileSync(root + `public/icon-${s}.png`, await p.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: s, height: s } }));
}
await b.close();
console.log('og.png, apple-touch-icon.png, icon-192.png, icon-512.png');
