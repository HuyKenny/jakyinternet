#!/usr/bin/env python3
"""Build data/obce.json (+ cache/obce_geo.json with boundaries) from RUIAN ST_UKSG and Wikidata population.

Usage: python3 pipeline/ruian.py [--zip path/to/ST_UKSG.xml.zip]
"""
import argparse
import csv
import datetime as dt
import io
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from geo import jtsk_to_wgs84  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache"
UA = {"User-Agent": "jakyinternet-data/1.0 (+https://jakyinternet.cz)"}

NS = {
    "vf": "urn:cz:isvs:ruian:schemas:VymennyFormatTypy:v1",
    "obi": "urn:cz:isvs:ruian:schemas:ObecIntTypy:v1",
    "oki": "urn:cz:isvs:ruian:schemas:OkresIntTypy:v1",
    "vci": "urn:cz:isvs:ruian:schemas:VuscIntTypy:v1",
    "com": "urn:cz:isvs:ruian:schemas:CommonTypy:v1",
    "gml": "http://www.opengis.net/gml/3.2",
}


def slugify(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def latest_zip() -> Path:
    CACHE.mkdir(exist_ok=True)
    today = dt.date.today()
    for back in range(0, 3):
        d = today.replace(day=1)
        for _ in range(back):
            d = (d - dt.timedelta(days=1)).replace(day=1)
        last = d - dt.timedelta(days=1)
        name = f"{last:%Y%m%d}_ST_UKSG.xml.zip"
        p = CACHE / name
        if p.exists():
            return p
        url = f"https://vdp.cuzk.gov.cz/vymenny_format/soucasna/{name}"
        try:
            print("download", url, file=sys.stderr)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r:
                p.write_bytes(r.read())
            return p
        except Exception as e:  # noqa: BLE001
            print("  miss", e, file=sys.stderr)
    raise SystemExit("RUIAN ST_UKSG not found")


def parse_poslist(txt: str) -> list[tuple[float, float]]:
    v = [float(x) for x in txt.split()]
    return [(round(v[i], 1), round(v[i + 1], 1)) for i in range(0, len(v), 2)]


def population() -> dict[str, int]:
    q = """SELECT ?kod ?pop ?t WHERE { ?o wdt:P7606 ?kod ; p:P1082 ?st . ?st ps:P1082 ?pop .
           OPTIONAL { ?st pq:P585 ?t } }"""
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": q})
    req = urllib.request.Request(url, headers={**UA, "Accept": "text/csv"})
    with urllib.request.urlopen(req, timeout=180) as r:
        rows = csv.DictReader(io.StringIO(r.read().decode()))
        best: dict[str, tuple[str, int]] = {}
        for row in rows:
            t = row.get("t") or ""
            pop = int(float(row["pop"]))
            if row["kod"] not in best or t > best[row["kod"]][0]:
                best[row["kod"]] = (t, pop)
    return {k: v[1] for k, v in best.items()}


def preposition(pad6: str) -> str:
    """'v' / 've' before the locative."""
    w = pad6.lower()
    if re.match(r"^(v|f|w)", w) or re.match(r"^[szšžřcčjl][^aeiouyáéíóúůýě]", w) or w.startswith(("mn", "kř", "dř", "tř", "hř", "chř", "zl")):
        return "ve"
    return "v"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--zip")
    args = ap.parse_args()
    zp = Path(args.zip) if args.zip else latest_zip()

    kraje, okresy, obce = {}, {}, []
    with zipfile.ZipFile(zp) as z:
        with z.open(z.namelist()[0]) as f:
            for ev, el in ET.iterparse(f, events=("end",)):
                tag = el.tag.rsplit("}", 1)[-1]
                if tag == "Vusc" and el.tag.startswith("{" + NS["vf"]):
                    kraje[el.findtext("vci:Kod", namespaces=NS)] = el.findtext("vci:Nazev", namespaces=NS)
                    el.clear()
                elif tag == "Okres" and el.tag.startswith("{" + NS["vf"]):
                    okresy[el.findtext("oki:Kod", namespaces=NS)] = (
                        el.findtext("oki:Nazev", namespaces=NS),
                        el.findtext("oki:Vusc/vci:Kod", namespaces=NS),
                    )
                    el.clear()
                elif tag == "Obec" and el.tag.startswith("{" + NS["vf"]):
                    kod = el.findtext("obi:Kod", namespaces=NS)
                    pos = el.find("obi:Geometrie/obi:DefinicniBod//gml:pos", NS)
                    polys = []
                    for poly in el.iterfind("obi:Geometrie/obi:GeneralizovaneHranice3//gml:Polygon", NS):
                        ext = poly.find("gml:exterior//gml:posList", NS)
                        holes = [parse_poslist(h.text) for h in poly.iterfind("gml:interior//gml:posList", NS)]
                        if ext is not None:
                            polys.append({"ext": parse_poslist(ext.text), "holes": holes})
                    px, py = (float(v) for v in pos.text.split()) if pos is not None else (None, None)
                    obce.append({
                        "kod": kod,
                        "nazev": el.findtext("obi:Nazev", namespaces=NS),
                        "okres": el.findtext("obi:Okres/oki:Kod", namespaces=NS),
                        "pad2": el.findtext("obi:MluvnickeCharakteristiky/com:Pad2", namespaces=NS),
                        "pad6": el.findtext("obi:MluvnickeCharakteristiky/com:Pad6", namespaces=NS),
                        "pt": (px, py),
                        "polys": polys,
                    })
                    el.clear()
    print(f"obce {len(obce)} okresy {len(okresy)} kraje {len(kraje)}", file=sys.stderr)

    pop = population()
    names: dict[str, int] = {}
    for o in obce:
        names[slugify(o["nazev"])] = names.get(slugify(o["nazev"]), 0) + 1

    # among same-named municipalities the clearly biggest one (5x the next) keeps the plain slug
    groups: dict[str, list] = {}
    for o in obce:
        groups.setdefault(slugify(o["nazev"]), []).append(o)
    plain = {}
    for base, g in groups.items():
        if len(g) > 1:
            g2 = sorted(g, key=lambda x: -pop.get(x["kod"], 0))
            if pop.get(g2[0]["kod"], 0) >= 5 * max(1, pop.get(g2[1]["kod"], 0)):
                plain[base] = g2[0]["kod"]

    out, geo = [], []
    for o in obce:
        ok_name, vusc = okresy.get(o["okres"], ("", ""))
        kraj = kraje.get(vusc, "") or ("Hlavní město Praha" if o["kod"] == "554782" else "")
        ok_name = ok_name or ("Praha" if o["kod"] == "554782" else "")
        base = slugify(o["nazev"])
        slug = base if names[base] == 1 or plain.get(base) == o["kod"] else f"{base}-{slugify(ok_name)}"
        lat, lon = jtsk_to_wgs84(*o["pt"]) if o["pt"][0] is not None else (None, None)
        pad6 = (o["pad6"] or o["nazev"]).split(";")[0].strip()
        out.append({
            "kod": o["kod"], "nazev": o["nazev"], "slug": slug, "dup": names[base] > 1,
            "okres": ok_name, "kraj": kraj,
            "v": f"{preposition(pad6)} {pad6}",
            "pop": pop.get(o["kod"], 0),
            "lat": round(lat, 5) if lat else None, "lon": round(lon, 5) if lon else None,
            "x": round(o["pt"][0]) if o["pt"][0] is not None else None,
            "y": round(o["pt"][1]) if o["pt"][0] is not None else None,
        })
        geo.append({"kod": o["kod"], "polys": o["polys"]})

    # make slugs unique even within the same okres
    seen: dict[str, int] = {}
    for o in out:
        s = o["slug"]
        if s in seen:
            seen[s] += 1
            o["slug"] = f"{s}-{o['kod']}"
        else:
            seen[s] = 1

    out.sort(key=lambda o: (-o["pop"], o["nazev"]))
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data/obce.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    CACHE.mkdir(exist_ok=True)
    (CACHE / "obce_geo.json").write_text(json.dumps(geo, separators=(",", ":")))
    print("ok", len(out), "with pop", sum(1 for o in out if o["pop"]), file=sys.stderr)


if __name__ == "__main__":
    main()
