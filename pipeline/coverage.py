#!/usr/bin/env python3
"""Aggregate CTU NetTest open data (fixed-line tests) into data/coverage.json.

For each municipality: which networks (ASN -> provider) people actually measured from in the
last 12 months, how many tests and the median download/upload. Source: CTU NetTest open data
(CC BY 4.0), https://nettest.ctu.gov.cz/cs/Opendata

Usage: python3 pipeline/coverage.py [--months 12]
Needs cache/obce_geo.json from pipeline/ruian.py.
"""
import argparse
import csv
import datetime as dt
import io
import json
import statistics
import sys
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from asn_names import display_name, ripe_holder  # noqa: E402
from geo import point_in_polys, wgs84_to_5514  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "cache"
UA = {"User-Agent": "jakyinternet-data/1.0 (+https://jakyinternet.cz)"}
FIXED = {"LAN", "WLAN", "Ethernet"}
CELL = 2000.0  # grid cell (m) for the polygon index
GRID = 1000     # public measurement grid (m): address lookups aggregate the 3x3 cells around a point
TILE = 20       # grid cells per tile side -> public/data/grid/<tx>_<ty>.json
MIN_TESTS_PROVIDER = 3


def months(n: int) -> list[str]:
    d = dt.date.today().replace(day=1)
    out = []
    for _ in range(n):
        d = (d - dt.timedelta(days=1)).replace(day=1)
        out.append(f"{d:%Y-%m}")
    return out


def fetch_month(ym: str) -> Path | None:
    CACHE.mkdir(exist_ok=True)
    p = CACHE / f"nettest-{ym}.zip"
    if p.exists() and p.stat().st_size > 1000:
        return p
    y, m = ym.split("-")
    url = f"https://nettest.ctu.gov.cz/RMBTStatisticServer/export/nettest-opendata-{y}-{m}.zip"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r:
            p.write_bytes(r.read())
        print("downloaded", ym, p.stat().st_size, file=sys.stderr)
        return p
    except Exception as e:  # noqa: BLE001
        print("miss", ym, e, file=sys.stderr)
        return None


def build_index(geo: list[dict]):
    idx = defaultdict(list)
    boxes = {}
    for o in geo:
        xs = [p[0] for poly in o["polys"] for p in poly["ext"]]
        ys = [p[1] for poly in o["polys"] for p in poly["ext"]]
        if not xs:
            continue
        bb = (min(xs), min(ys), max(xs), max(ys))
        boxes[o["kod"]] = (bb, o["polys"])
        for gx in range(int(bb[0] // CELL), int(bb[2] // CELL) + 1):
            for gy in range(int(bb[1] // CELL), int(bb[3] // CELL) + 1):
                idx[(gx, gy)].append(o["kod"])
    return idx, boxes


def locate(x, y, idx, boxes):
    for kod in idx.get((int(x // CELL), int(y // CELL)), ()):
        bb, polys = boxes[kod]
        if bb[0] <= x <= bb[2] and bb[1] <= y <= bb[3] and point_in_polys(x, y, polys):
            return kod
    return None


def write_grid(grid) -> None:
    """Tiles of 1 km cells: {"cx_cy": [[provider id or "isp:Name", n, median down Mb/s], ...]}.
    Only cells with >= 3 tests and providers with >= 2 tests (no single measurements are published)."""
    out_dir = ROOT / "public/data/grid"
    if out_dir.exists():
        for f in out_dir.glob("*.json"):
            f.unlink()
    out_dir.mkdir(parents=True, exist_ok=True)
    tiles: dict[tuple[int, int], dict[str, list]] = defaultdict(dict)
    for (cx, cy), keys in grid.items():
        if sum(len(v) for v in keys.values()) < 3:
            continue
        rows = [[k, len(v), round(statistics.median(v) / 1000)] for k, v in keys.items() if len(v) >= 2]
        if not rows:
            continue
        rows.sort(key=lambda r: -r[1])
        tiles[(cx // TILE, cy // TILE)][f"{cx}_{cy}"] = rows
    for (tx, ty), cells in tiles.items():
        (out_dir / f"{tx}_{ty}.json").write_text(json.dumps(cells, ensure_ascii=False, separators=(",", ":")))
    print(f"grid tiles {len(tiles)} cells {sum(len(c) for c in tiles.values())}", file=sys.stderr)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--months", type=int, default=12)
    args = ap.parse_args()

    asn_map = json.loads((ROOT / "data/asn.json").read_text())
    providers = asn_map["providers"]        # asn -> provider id (our profiles)
    ignore = set(asn_map["ignore"])          # VPN / CDN / foreign
    names = asn_map["names"]                 # asn -> display name for local ISPs

    geo = json.loads((CACHE / "obce_geo.json").read_text())
    idx, boxes = build_index(geo)

    # (obec, key) -> list of (down, up)
    samples: dict[tuple[str, str], list[tuple[int, int]]] = defaultdict(list)
    grid: dict[tuple[int, int], dict[str, list[int]]] = defaultdict(lambda: defaultdict(list))
    unknown_asn: dict[str, int] = defaultdict(int)
    used_months = []
    total = located = 0
    for ym in months(args.months):
        zp = fetch_month(ym)
        if not zp:
            continue
        used_months.append(ym)
        with zipfile.ZipFile(zp) as z:
            name = next(n for n in z.namelist() if n.endswith(".csv"))
            with z.open(name) as f:
                for row in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8")):
                    if row["cat_technology"] not in FIXED or not row["lat"] or not row["asn"]:
                        continue
                    if row.get("implausible") == "true":
                        continue
                    try:
                        acc = float(row["loc_accuracy"] or 0)
                        lat, lon = float(row["lat"]), float(row["long"])
                        down, up = int(row["download_kbit"] or 0), int(row["upload_kbit"] or 0)
                    except ValueError:
                        continue
                    if acc > 1500 or down <= 0 or not (48.5 < lat < 51.1 and 12.0 < lon < 18.9):
                        continue
                    a = row["asn"]
                    if a in ignore:
                        continue
                    total += 1
                    x, y = wgs84_to_5514(lat, lon)
                    kod = locate(x, y, idx, boxes)
                    if not kod:
                        continue
                    located += 1
                    key = providers.get(a) or (f"isp:{names[a]}" if a in names else None)
                    if not key:
                        unknown_asn[a] += 1
                        key = "jiny"
                    samples[(kod, key)].append((down, up))
                    if key != "jiny":
                        grid[(int(x // GRID), int(y // GRID))][key].append(down)

    per_obec: dict[str, dict] = defaultdict(lambda: {"n": 0, "p": [], "_d": []})
    for (kod, key), vals in samples.items():
        o = per_obec[kod]
        o["n"] += len(vals)
        o["_d"].extend(v[0] for v in vals)
        if key == "jiny" or len(vals) < MIN_TESTS_PROVIDER:
            continue
        o["p"].append({
            "id": None if key.startswith("isp:") else key,
            "name": key[4:] if key.startswith("isp:") else None,
            "n": len(vals),
            "down": round(statistics.median(v[0] for v in vals) / 1000),
            "up": round(statistics.median(v[1] for v in vals) / 1000),
        })
    out = {}
    for kod, o in per_obec.items():
        if o["n"] < MIN_TESTS_PROVIDER:
            continue
        o["p"].sort(key=lambda p: -p["n"])
        out[kod] = {
            "n": o["n"],
            "down": round(statistics.median(o["_d"]) / 1000),
            "p": [{k: v for k, v in p.items() if v is not None} for p in o["p"]],
        }
    meta = {
        "source": "ČTÚ NetTest – otevřená data (CC BY 4.0)",
        "months": sorted(used_months),
        "tests": located,
        "generated": dt.date.today().isoformat(),
    }
    (ROOT / "data/coverage.json").write_text(json.dumps({"meta": meta, "obce": out}, ensure_ascii=False, separators=(",", ":")))
    write_grid(grid)
    top_unknown = sorted(unknown_asn.items(), key=lambda kv: -kv[1])[:30]
    added = 0
    for a, c in unknown_asn.items():
        if c >= 20 and a not in names:
            try:
                names[a] = display_name(ripe_holder(a))
                added += 1
            except Exception as e:  # noqa: BLE001
                print("ripe miss", a, e, file=sys.stderr)
    if added:
        (ROOT / "data/asn.json").write_text(json.dumps(asn_map, ensure_ascii=False, indent=1))
        print(f"added {added} ISP names to data/asn.json - rerun for full attribution", file=sys.stderr)
    print(f"tests {total} located {located} obce {len(out)}; unknown ASN top: {top_unknown}", file=sys.stderr)


if __name__ == "__main__":
    main()
