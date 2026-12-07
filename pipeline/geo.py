"""WGS84 <-> S-JTSK (EPSG:5514) and point-in-polygon helpers, stdlib only."""
from math import atan, cos, exp, log, pi, sin, sqrt


def wgs84_to_5514(lat: float, lon: float, h: float = 245.0) -> tuple[float, float]:
    """Return (x, y) in EPSG:5514 (negative Krovak, East-North) for WGS84 lat/lon in degrees."""
    B, L = lat * pi / 180, lon * pi / 180
    a, f1 = 6378137.0, 298.257223563
    e2 = 1 - (1 - 1 / f1) ** 2
    rho = a / sqrt(1 - e2 * sin(B) ** 2)
    x1 = (rho + h) * cos(B) * cos(L)
    y1 = (rho + h) * cos(B) * sin(L)
    z1 = ((1 - e2) * rho + h) * sin(B)
    # Helmert WGS84 -> S-JTSK (Bessel)
    dx, dy, dz = -570.69, -85.69, -462.84
    sec = pi / 180 / 3600
    wx, wy, wz = 4.99821 * sec, 1.58676 * sec, 5.2611 * sec
    m = -3.543e-6
    x2 = dx + (1 + m) * (x1 + wz * y1 - wy * z1)
    y2 = dy + (1 + m) * (-wz * x1 + y1 + wx * z1)
    z2 = dz + (1 + m) * (wy * x1 - wx * y1 + z1)
    # geocentric -> geodetic on Bessel
    a, f1 = 6377397.15508, 299.152812853
    ab = f1 / (f1 - 1)
    e2 = 1 - (1 - 1 / f1) ** 2
    p = sqrt(x2 * x2 + y2 * y2)
    th = atan(z2 * ab / p)
    st, ct = sin(th), cos(th)
    B = atan((z2 + e2 * ab * a * st ** 3) / (p - e2 * a * ct ** 3))
    L = 2 * atan(y2 / (p + x2))
    # Bessel -> Krovak
    e = 0.081696831215303
    n = 0.97992470462083
    rho0 = 12310230.12797036
    sinUQ, cosUQ = 0.863499969506341, 0.504348889819882
    sinVQ, cosVQ = 0.420215144586493, 0.907424504992097
    alfa, k = 1.000597498371542, 1.0068500186153804
    ro = sin(B)
    t = (1 - e * ro) / (1 + e * ro)
    t = (1 + ro) ** 2 / (1 - ro ** 2) * exp(e * log(t))
    t = k * exp(alfa * log(t))
    sinU = (t - 1) / (t + 1)
    cosU = sqrt(1 - sinU ** 2)
    V = alfa * L
    sinV, cosV = sin(V), cos(V)
    cosDV = cosVQ * cosV + sinVQ * sinV
    sinDV = sinVQ * cosV - cosVQ * sinV
    sinS = sinUQ * sinU + cosUQ * cosU * cosDV
    cosS = sqrt(1 - sinS ** 2)
    sinD = sinDV * cosU / cosS
    cosD = sqrt(1 - sinD ** 2)
    eps = n * atan(sinD / cosD)
    ro = rho0 * exp(-n * log((1 + sinS) / cosS))
    Y, X = ro * sin(eps), ro * cos(eps)
    return -Y, -X


def jtsk_to_wgs84(x: float, y: float) -> tuple[float, float]:
    """Inverse by Newton iteration on wgs84_to_5514 (accurate to cm, plenty for centroids)."""
    lat, lon = 49.8, 15.5
    for _ in range(20):
        fx, fy = wgs84_to_5514(lat, lon)
        dx, dy = x - fx, y - fy
        if abs(dx) < 0.01 and abs(dy) < 0.01:
            break
        d = 1e-5
        ax, ay = wgs84_to_5514(lat + d, lon)
        bx, by = wgs84_to_5514(lat, lon + d)
        j11, j12 = (ax - fx) / d, (bx - fx) / d
        j21, j22 = (ay - fy) / d, (by - fy) / d
        det = j11 * j22 - j12 * j21
        lat += (j22 * dx - j12 * dy) / det
        lon += (-j21 * dx + j11 * dy) / det
    return lat, lon


def point_in_ring(x: float, y: float, ring: list[tuple[float, float]]) -> bool:
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_polys(x: float, y: float, polys: list[dict]) -> bool:
    """polys: [{'ext': ring, 'holes': [ring...]}]"""
    for p in polys:
        if point_in_ring(x, y, p["ext"]) and not any(point_in_ring(x, y, h) for h in p["holes"]):
            return True
    return False
