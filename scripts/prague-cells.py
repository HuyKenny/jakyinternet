"""Generate the static NetTest grid lookup for Prague from RÚIAN district polygons."""
import json
import math
import sys
import urllib.request
from pathlib import Path

source = "https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/8/query?where=obec%3D554782&outFields=kod%2Cnazev&outSR=5514&f=json"
data = json.load(open(sys.argv[1]) if len(sys.argv) > 1 else urllib.request.urlopen(source, timeout=60))
assert data['spatialReference']['latestWkid'] == 5514 and len(data['features']) == 57

def contains(rings, x, y):
    inside = False
    for ring in rings:
        for (x1,y1),(x2,y2) in zip(ring, ring[1:]):
            if (y1>y) != (y2>y) and x < (x2-x1)*(y-y1)/(y2-y1)+x1:
                inside = not inside
    return inside

def span(coords):
    return range(math.floor(min(coords)/1000),math.floor(max(coords)/1000)+1)

rows = []
used = set()
for f in data['features']:
    rings = f['geometry']['rings']
    xs,ys = zip(*(point for ring in rings for point in ring))
    cells = [f'{x}_{y}' for x in span(xs) for y in span(ys)
             if contains(rings,x*1000+500,y*1000+500)]
    assert used.isdisjoint(cells)
    used.update(cells)
    rows.append({'name':f['attributes']['nazev'],'code':f['attributes']['kod'],'cells':cells})
rows.sort(key=lambda r:r['code'])
Path('data/prague.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
print(len(rows),len(used),[row['name'] for row in rows if not row['cells']])
