# jakyinternet.cz

Static comparison of Czech home internet tariffs by municipality. Astro (static) + Preact islands, hosted on Cloudflare Pages (direct upload from GitHub Actions, no Functions = free).

- `data/providers.json`, `data/tariffs.json` – providers and tariffs (prices from official price lists, `verified` date + `source` URL per tariff)
- `data/obce.json` – all municipalities from RÚIAN (ČÚZK), population from Wikidata – `pipeline/ruian.py`
- `data/coverage.json` – per municipality: which networks people measured from (ČTÚ NetTest open data, CC BY 4.0) – `pipeline/coverage.py`
- `data/asn.json` – ASN → provider / local ISP name; VPN/CDN/corporate ASNs ignored

## Commands

```
npm run build                 # validate data + astro build + seo lint
python3 pipeline/ruian.py     # refresh municipalities (downloads ~100 MB)
python3 pipeline/coverage.py  # refresh coverage (downloads 12 monthly NetTest zips)
python3 scripts/check-prices.py   # verify every price against its source, writes cache/price-report.md
```

## Workflows

- `build.yml` – push to main → build + deploy. Manual run: `quick` (just build + deploy, ~1–2 min), `target` production/staging (staging = Pages preview branch, robots disallow).
- `data.yml` – monthly (2nd day, night): municipalities, coverage, price check → commit → deploy. Prices that no longer match their source open a GitHub issue; they are never changed automatically.

No contact forms by design – users never give their e-mail or phone here.

## How the comparison works
- **Finder** (`src/islands/Finder.tsx`) is the main flow on the home page, `/srovnani/`, `/dostupnost-internetu/` and every municipality page:
  1. place (address or municipality)
  2. provider
  3. speed
  4. type of connection
  5. price

  State lives in the URL (`?obec=&p=&min=&tech=&tv=&max=&sort=`). Filtering and sorting are in `src/islands/logic.ts`, and the cards, compare tray and modal are in `Results.tsx`.
- **Address lookup** (`src/islands/geo.ts`): the browser calls the ČÚZK RÚIAN geocoder (`ags.cuzk.gov.cz`, free, CORS). The municipality is the name after the post code; among municipalities with that name, the one whose RÚIAN point is nearest wins.
- **Measurements near an address:** `pipeline/coverage.py` writes `public/data/grid/<tx>_<ty>.json`. These are 1 km cells (S-JTSK), and a tile is 20×20 cells. A cell is published only with ≥3 tests, and a provider in it only with ≥2. The client adds up the 3×3 cells around the address.
- **Redirects** are in `public/_redirects`. `scripts/seo-lint.mjs` fails the build on a missing redirect target or on an internal link to a redirected or missing page.
