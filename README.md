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
