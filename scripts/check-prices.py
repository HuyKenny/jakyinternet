#!/usr/bin/env python3
"""Monthly price check: for every tariff, download its source page (HTML via plain fetch, PDF via pdftotext)
and verify that the current regular price and promo price still appear in the source.

- price found  -> 'verified' date moves to today
- price missing -> listed in cache/price-report.md (the workflow opens a GitHub issue with it)
Prices are never changed automatically: a person (or Claude) updates data/tariffs.json from the report.
Pages that render prices with JavaScript are fetched with headless Chromium when available (CHROMIUM env).
"""
import datetime as dt
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
cache: dict[str, str] = {}


def resolve(url: str) -> str:
    """O2 publishes a new PDF price list every month; follow the index page to the current one."""
    if "o2.cz/osobni/ceniky-a-dokumenty" in url:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "ignore")
        m = re.search(r'href="([^"]*Cenik_zakladnich_sluzeb_[^"]*\.pdf)', html)
        if m:
            return urllib.parse.urljoin(url, m.group(1).split("?")[0])
    return url


def text_of(url: str) -> str:
    url = resolve(url)
    if url in cache:
        return cache[url]
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "cs-CZ,cs;q=0.9"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
        ctype = r.headers.get("content-type", "")
    if url.endswith(".pdf") or "pdf" in ctype:
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(data)
            f.flush()
            t = subprocess.run(["pdftotext", "-layout", f.name, "-"], capture_output=True, text=True).stdout
    else:
        t = data.decode("utf-8", "ignore")
        chrome = os.environ.get("CHROMIUM")
        if chrome and len(re.findall(r"\d{3}\s?Kč", t)) < 2:
            t = subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=8000", "--dump-dom", url],
                               capture_output=True, text=True, timeout=120).stdout
        t = re.sub(r"<script.*?</script>|<style.*?</style>", " ", t, flags=re.S)
        t = re.sub(r"<[^>]+>", " ", t)
    t = re.sub(r"&nbsp;| | ", " ", t)
    cache[url] = t
    return t


def has_price(t: str, n: int) -> bool:
    s = f"{n:,}".replace(",", "[ .]?") if n >= 1000 else str(n)
    return re.search(rf"(?<![\d,]){s}(?:[,.]\-|,00|,–|\s*Kč|\s*,-)", t) is not None or re.search(rf"(?<!\d){s}(?!\d)", t) is not None and n >= 100


def main() -> None:
    path = ROOT / "data/tariffs.json"
    tariffs = json.loads(path.read_text())
    today = dt.date.today().isoformat()
    problems, ok = [], 0
    for t in tariffs:
        promo = (t.get("promo") or {}).get("price")
        want = [v for v in (t.get("price"), None if t.get("promoText") else promo) if v and v > 1]
        if not want:
            continue  # price only by address - nothing to verify
        try:
            txt = text_of(t["source"])
        except Exception as e:  # noqa: BLE001
            problems.append(f"- **{t['id']}** – zdroj nejde stáhnout ({e}): {t['source']}")
            continue
        missing = [str(v) for v in want if not has_price(txt, v)]
        if t.get("promoText") and re.sub(r"\s+", " ", t["promoText"]) not in re.sub(r"\s+", " ", txt):
            missing.append(f"akce „{t['promoText']}“")
        if missing:
            problems.append(f"- **{t['id']}** ({t['name']}): na zdroji chybí {', '.join(missing)} – {t['source']}")
        else:
            t["verified"] = today
            ok += 1
    path.write_text(json.dumps(tariffs, ensure_ascii=False, indent=1) + "\n")
    (ROOT / "cache").mkdir(exist_ok=True)
    report = f"# Kontrola cen {today}\n\nPotvrzeno: {ok} tarifů. K ruční kontrole: {len(problems)}.\n\n" + "\n".join(problems) + "\n"
    (ROOT / "cache/price-report.md").write_text(report)
    print(report)
    if problems:
        Path(os.environ.get("GITHUB_OUTPUT", "/dev/null")).open("a").write("problems=1\n")


if __name__ == "__main__":
    sys.exit(main())
