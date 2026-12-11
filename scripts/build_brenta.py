"""Alveo del Brenta tra il ponte della SS53 e il fondo del paese: quote, superfici, acqua, alberi.

Uso:   python scripts/build_brenta.py <ortofoto.jpg> x0 y0 x1 y1
       (ortofoto di riferimento del corridoio, in coordinate di gioco: NON viene copiata nel progetto,
        serve solo a riconoscere ghiaia, acqua e vegetazione; i canali sono guidati da tracciati a mano)
Input: game/public/map/fontaniva.json
Output: game/public/map/brenta.json  (contorno, acqua, aree ritagliate, strade da adagiare, alberi)
        game/public/map/brenta.bin   (griglia 2 m: quota in cm int16, poi classe uint8)

Quote (m, la pianura del paese è 0): il paese sta su un terrazzo; l'alveo è inciso di ~8 m.
 - golena boscata (terrazzo basso, pioppi e salici)  ~ -4.6
 - barre di ghiaia: da ~ -6.4 (vicino alla golena) a ~ -7.9 (al bordo dell'acqua)
 - pelo dell'acqua -8.2 (la ghiaia resta sempre sopra l'acqua: 0.3 m al bordo, poi sale)
 - scarpate: dal ciglio (0) alla golena con pendenza ~1:2
"""
from __future__ import annotations

import json
import math
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image
from shapely.geometry import LineString, Point, Polygon, box, mapping
from shapely.ops import unary_union

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAP = ROOT / "game" / "public" / "map" / "fontaniva.json"
OUT_JSON = ROOT / "game" / "public" / "map" / "brenta.json"
OUT_BIN = ROOT / "game" / "public" / "map" / "brenta.bin"

CELL = 2.0
PLAIN, GOLENA, WATER = 0.0, -4.6, -8.2

# --- contorno dell'alveo (ciglio della scarpata), tracciato sull'ortofoto e sui sentieri OSM che lo seguono
VALLEY = [
    # sponda nord (sinistra idrografica a monte del ponte), da ovest: carrareccia nel bosco
    (-2345, 150), (-2255, 170), (-2222, 128), (-2198, 111), (-2168, 85), (-2142, 70), (-2088, 44),
    (-2064, 25), (-2048, 12), (-2026, 0), (-2004, -20), (-1960, -30), (-1900, -38), (-1840, -40),
    (-1780, -38), (-1735, -40), (-1705, -58),
    # spalla est del ponte, poi il parco golenale fino al terrazzo del paese
    (-1680, -85), (-1655, -112), (-1610, -132), (-1550, -150), (-1480, -172), (-1430, -200), (-1405, -240),
    (-1400, -300), (-1402, -380), (-1400, -460), (-1395, -540), (-1385, -605), (-1375, -640), (-1356, -672),
    # oltre la ferrovia: sentiero tra il piazzale industriale e il bosco ripariale
    (-1360, -720), (-1318, -732), (-1228, -803), (-1206, -826), (-1135, -880), (-1013, -1000), (-990, -1030),
    (-925, -1045), (-875, -1115), (-842, -1155), (-778, -1278), (-770, -1320),
    # bordo sud della mappa
    (-1437, -1320),
    # sponda ovest: ciclabile della golena, al piede della scarpata
    (-1428, -1119), (-1435, -1046), (-1510, -883), (-1612, -808), (-1628, -786), (-1662, -738),
    (-1696, -706), (-1740, -678), (-1795, -632), (-1910, -522), (-1992, -418),
    # spalla ovest del ponte, poi lungo l'impianto di inerti fino al bordo ovest
    (-2015, -405), (-2060, -390), (-2104, -376), (-2140, -352), (-2200, -322), (-2250, -293), (-2283, -275),
    (-2313, -258), (-2345, -252),
]

# --- canali: asse e larghezza (m), tracciati sull'ortofoto; l'acqua vera si ricava attorno a questi assi
CHANNELS = [
    # ramo principale (a monte corre a nord, nel bosco; passa sotto il ponte a ~(-1745,-250))
    [(-2350, 103, 12), (-2290, 92, 12), (-2250, 75, 13), (-2200, 55, 13), (-2160, 40, 13), (-2120, 22, 13),
     (-2080, 3, 13), (-2040, -22, 13), (-2005, -48, 13), (-1970, -65, 13), (-1935, -82, 13), (-1900, -100, 13),
     (-1870, -128, 13), (-1840, -150, 13), (-1805, -165, 13), (-1780, -178, 13), (-1762, -205, 13),
     (-1750, -235, 13), (-1742, -270, 13), (-1740, -305, 13), (-1745, -335, 13), (-1762, -362, 13),
     (-1782, -395, 13), (-1795, -430, 14), (-1793, -462, 14), (-1778, -495, 15), (-1755, -530, 16),
     (-1730, -565, 18), (-1700, -600, 20), (-1665, -635, 22), (-1625, -665, 22), (-1585, -695, 22),
     (-1545, -722, 22), (-1505, -745, 24), (-1470, -765, 24), (-1435, -785, 24), (-1398, -806, 26),
     (-1355, -828, 26), (-1310, -848, 27), (-1270, -866, 27), (-1230, -886, 27), (-1190, -908, 28),
     (-1150, -930, 28), (-1110, -954, 28), (-1072, -980, 29), (-1040, -1008, 30), (-1012, -1040, 30),
     (-988, -1075, 30), (-960, -1115, 30), (-925, -1158, 30), (-890, -1200, 30), (-860, -1245, 30),
     (-835, -1330, 30)],
    # ramo sud a monte del ponte: corre lungo l'impianto di inerti e si perde nella ghiaia oltre il ponte
    [(-2350, -248, 11), (-2280, -258, 12), (-2220, -266, 12), (-2160, -275, 12), (-2110, -280, 12),
     (-2070, -290, 11), (-2035, -320, 11), (-2005, -355, 10), (-1980, -390, 10), (-1955, -420, 9),
     (-1930, -445, 7), (-1905, -468, 5)],
]

# ponti: dove l'ortofoto è inaffidabile (impalcato e la sua ombra verso nord-ovest)
ROAD_BRIDGE = [(-2004.0, -432.3), (-1987.8, -413.2), (-1949.1, -367.5), (-1920.1, -332.5), (-1771.2, -152.8), (-1683.2, -46.5)]
RAIL_BRIDGE = [(-1621.0, -822.0), (-1340.3, -667.7)]


def main() -> None:
    sat_path = sys.argv[1]
    sx0, sy0, sx1, sy1 = map(float, sys.argv[2:6])
    m = json.loads(MAP.read_text(encoding="utf-8"))
    valley = Polygon(VALLEY).buffer(0)

    # ---------------------------------------------------------------- griglia
    gx0, gy0, gx1, gy1 = (math.floor(v / CELL) * CELL for v in valley.bounds)
    gx1 += CELL; gy1 += CELL
    nx, ny = int((gx1 - gx0) / CELL) + 1, int((gy1 - gy0) / CELL) + 1
    # riga 0 = nord (y massimo), come un'immagine
    def to_px(x, y):
        return (x - gx0) / CELL, (gy1 - y) / CELL

    def rast(geom, shape=(ny, nx)):
        out = np.zeros(shape, np.uint8)
        gs = [geom] if geom.geom_type == "Polygon" else list(getattr(geom, "geoms", []))
        for g in gs:
            if g.is_empty or g.geom_type != "Polygon":
                continue
            cv2.fillPoly(out, [np.round(np.array([to_px(x, y) for x, y in g.exterior.coords]) * 8).astype(np.int32)], 1, shift=3)
            for h in g.interiors:
                cv2.fillPoly(out, [np.round(np.array([to_px(x, y) for x, y in h.coords]) * 8).astype(np.int32)], 0, shift=3)
        return out

    inV = rast(valley).astype(bool)

    # ---------------------------------------------------------------- ortofoto → caratteristiche sulla griglia
    sat = np.asarray(Image.open(sat_path).convert("RGB"))
    sh, sw = sat.shape[:2]
    psx, psy = (sx1 - sx0) / sw, (sy1 - sy0) / sh
    lum = sat.astype(np.float32).mean(2)
    mu = cv2.blur(lum, (9, 9)); sq = cv2.blur(lum * lum, (9, 9))
    rough = np.sqrt(np.maximum(sq - mu * mu, 0))
    hsv = cv2.cvtColor(cv2.GaussianBlur(sat, (7, 7), 0), cv2.COLOR_RGB2HSV).astype(np.float32)
    # campionamento: per ogni cella, il pixel dell'ortofoto al centro
    cxs = gx0 + (np.arange(nx) + 0.0) * CELL
    cys = gy1 - (np.arange(ny) + 0.0) * CELL
    PX = np.clip(((cxs - sx0) / psx).astype(int), 0, sw - 1)
    PY = np.clip(((sy1 - cys) / psy).astype(int), 0, sh - 1)
    H = hsv[..., 0][PY][:, PX]; S = hsv[..., 1][PY][:, PX]; V = hsv[..., 2][PY][:, PX]
    R = rough[PY][:, PX]
    covered = ((cxs >= sx0) & (cxs <= sx1))[None, :] & ((cys >= sy0) & (cys <= sy1))[:, None]

    # zona dei ponti (impalcato + ombra): lì le classi si propagano dai dintorni
    def band(line, left, right):  # left = verso nord-ovest
        ls = LineString(line)
        return unary_union([ls.buffer(right, single_sided=True), ls.buffer(-left, single_sided=True)])
    unreliable = rast(unary_union([band(ROAD_BRIDGE, 34, 16), band(RAIL_BRIDGE, 22, 8)])).astype(bool)

    # ---------------------------------------------------------------- acqua: crescita attorno agli assi dei canali
    water = np.zeros((ny, nx), bool)
    near = np.zeros((ny, nx), bool)
    for ch in CHANNELS:
        core = unary_union([LineString([(a[0], a[1]), (b[0], b[1])]).buffer(0.32 * (a[2] + b[2]) / 2, cap_style=1) for a, b in zip(ch, ch[1:])])
        reach = unary_union([LineString([(a[0], a[1]), (b[0], b[1])]).buffer(0.5 * (a[2] + b[2]) / 2 + 9, cap_style=1) for a, b in zip(ch, ch[1:])])
        water |= rast(core).astype(bool)
        near |= rast(reach).astype(bool)
    look = (H >= 46) & (H <= 100) & (R < 14) & (V > 48) & (V < 195) & (S > 22) & covered & ~unreliable
    grown = water.copy()
    for _ in range(14):  # crescita limitata alla fascia del canale
        dil = cv2.dilate(grown.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        grown = grown | (dil & look & near)
    water = grown & inV
    k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
    water = cv2.morphologyEx(cv2.morphologyEx(water.astype(np.uint8), cv2.MORPH_CLOSE, k(3)), cv2.MORPH_OPEN, k(3)).astype(bool)
    # niente isolette d'acqua sparse: solo ciò che è collegato a un asse
    n, lab = cv2.connectedComponents(water.astype(np.uint8), 8)
    keep = set(np.unique(lab[water & cv2.erode(near.astype(np.uint8), k(9)).astype(bool)])) - {0}
    water = np.isin(lab, list(keep))

    # ---------------------------------------------------------------- ghiaia, vegetazione
    gravel = (((V > 148) & (S < 52)) | ((V > 100) & (S < 40) & (H < 50))) & covered
    gravel = cv2.morphologyEx(cv2.morphologyEx(gravel.astype(np.uint8), cv2.MORPH_OPEN, k(2)), cv2.MORPH_CLOSE, k(3)).astype(bool)
    gravel &= inV & ~water
    # letto attivo = ghiaia + acqua + le macchie di vegetazione bassa che stanno in mezzo
    bed = cv2.morphologyEx((gravel | water).astype(np.uint8), cv2.MORPH_CLOSE, k(9)).astype(bool) & inV
    n, lab, st, _ = cv2.connectedComponentsWithStats(bed.astype(np.uint8), 8)
    small = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] * CELL * CELL < 300]
    bed &= ~np.isin(lab, small)
    bed |= water
    low = (R < 16) & covered

    cls = np.zeros((ny, nx), np.uint8)
    cls[inV] = 5                               # bosco golenale
    cls[inV & low & ~bed] = 6                  # prato / radura in golena
    cls[bed] = 4                               # arbusti e saliceti sulle barre
    cls[bed & gravel] = 2                      # ghiaia
    cls[water] = 1                             # acqua
    # sotto i ponti e nelle loro ombre: classe del vicino affidabile più prossimo (tranne l'acqua, già dagli assi)
    fix = unreliable & inV & ~water
    if fix.any():
        from scipy.ndimage import distance_transform_edt
        _, (iy, ix) = distance_transform_edt(fix | ~inV, return_indices=True)
        fy, fx = np.nonzero(fix)
        c = cls[iy[fy, fx], ix[fy, fx]]
        cls[fy, fx] = np.where(c == 1, 2, c)  # niente acqua finta nelle ombre
        # voto di maggioranza su ~16 m: niente strisce dritte lasciate dal vicino più prossimo
        votes = np.stack([cv2.GaussianBlur((cls == c).astype(np.float32), (0, 0), 4.0) for c in (2, 4, 5, 6)])
        best = np.array([2, 4, 5, 6], np.uint8)[votes.argmax(0)]
        cls[fix] = best[fix]
    cls[~inV] = 0

    # ---------------------------------------------------------------- quote
    def dist(mask):  # distanza (m) dal più vicino pixel di mask (0 dentro mask)
        return cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5) * CELL

    d_out = cv2.distanceTransform(inV.astype(np.uint8), cv2.DIST_L2, 5) * CELL     # dal ciglio, verso l'interno
    d_wat = dist(water)
    d_in = cv2.distanceTransform(water.astype(np.uint8), cv2.DIST_L2, 5) * CELL    # dentro l'acqua, dalla riva
    bedm = (cls == 1) | (cls == 2) | (cls == 4)
    d_bed = dist(bedm)

    rng = np.random.default_rng(7)
    def noise(scale_m, amp):
        g = rng.standard_normal((ny // max(1, int(scale_m / CELL)) + 3, nx // max(1, int(scale_m / CELL)) + 3)).astype(np.float32)
        return cv2.resize(g, (nx, ny), interpolation=cv2.INTER_CUBIC) * amp
    n_big, n_mid = noise(60, 0.35), noise(14, 0.18)
    # ghiaia: la luminosità racconta l'umidità (più scura = più bassa, più vicina alla falda)
    vnorm = np.clip((V - 150) / 60, -1, 1)

    bar = WATER + 0.3 + np.minimum(1.8, 0.04 * d_wat) + 0.12 * vnorm + n_mid
    bar += np.where(cls == 4, 0.35, 0.0)                         # le barre vegetate sono più alte
    gol = GOLENA + n_big + 0.5 * n_mid
    # passaggio golena → letto attivo: sponda di ~6 m
    t = np.clip(d_bed / 6.0, 0, 1); t = t * t * (3 - 2 * t)
    # quota del letto al bordo: la stessa formula valutata col d_wat del punto (approssimazione buona entro 6 m)
    edge = np.minimum(bar, GOLENA - 0.2)
    h = np.where(bedm, np.minimum(bar, GOLENA - 0.3), edge + (gol - edge) * t)
    # acqua: fondo sotto il pelo
    h = np.where(water, WATER - 0.35 - np.minimum(1.4, 0.12 * d_in), h)
    # scarpata esterna: dal ciglio (0) in giù con pendenza 1:2
    h = np.maximum(h, PLAIN - 0.5 * d_out)
    h[~inV] = PLAIN
    # sfumatura ampia: le sponde d'erosione in diagonale sulla griglia non diventano scalinate
    h = cv2.GaussianBlur(h.astype(np.float32), (7, 7), 1.5)
    h = np.where(water, np.minimum(h, WATER - 0.2), h)
    h = np.where(~water & inV, np.maximum(h, WATER + 0.12), h)  # la ghiaia non scende mai sotto il pelo dell'acqua
    h[~inV] = PLAIN

    # ---------------------------------------------------------------- vettoriali: acqua, aree ritagliate, strade
    def polys_from(mask, simplify=0.8):
        cs, hier = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        out = []
        if hier is None:
            return out
        hier = hier[0]
        for i, c in enumerate(cs):
            if hier[i][3] != -1 or len(c) < 4:
                continue
            ext = [(gx0 + p[0][0] * CELL, gy1 - p[0][1] * CELL) for p in c]
            holes = []
            j = hier[i][2]
            while j != -1:
                if len(cs[j]) >= 4:
                    holes.append([(gx0 + p[0][0] * CELL, gy1 - p[0][1] * CELL) for p in cs[j]])
                j = hier[j][0]
            g = Polygon(ext, holes).buffer(CELL * 0.5).simplify(simplify)
            for q in ([g] if g.geom_type == "Polygon" else list(g.geoms)):
                if q.area > 20:
                    out.append({"poly": [[round(x, 1), round(y, 1)] for x, y in q.exterior.coords[:-1]],
                                "holes": [[[round(x, 1), round(y, 1)] for x, y in hh.coords[:-1]] for hh in q.interiors if Polygon(hh).area > 12]})
        return out

    water_polys = polys_from(water)

    areas = {}
    for i, a in enumerate(m["areas"]):
        p = Polygon(a["poly"], a.get("holes") or []).buffer(0)
        if not p.intersects(valley):
            continue
        d = p.difference(valley)
        parts = [d] if d.geom_type == "Polygon" else [g for g in getattr(d, "geoms", []) if g.geom_type == "Polygon"]
        areas[i] = [{"poly": [[round(x, 1), round(y, 1)] for x, y in g.exterior.coords[:-1]],
                     "holes": [[[round(x, 1), round(y, 1)] for x, y in h.coords[:-1]] for h in g.interiors]}
                    for g in parts if g.area > 4]

    sunk = []
    for i, r in enumerate(m["roads"]):
        if r.get("bridge") or r.get("tunnel"):
            continue
        ls = LineString(r["pts"]) if len(r["pts"]) > 1 else None
        if ls is None or not ls.intersects(valley):
            continue
        sunk.append(i)

    # edifici dentro l'alveo (capanni del parco): appoggiati alla quota più bassa sotto la pianta
    lower = {}
    for b in m["buildings"]:
        bp = Polygon(b["poly"])
        if not bp.intersects(valley):
            continue
        hs = [float(h[min(ny - 1, max(0, int(round((gy1 - y) / CELL)))), min(nx - 1, max(0, int(round((x - gx0) / CELL))))])
              for x, y in b["poly"]]
        lower[b["id"]] = round(min(hs) - 0.1, 2)
    if lower:
        print("edifici abbassati", lower)

    # ---------------------------------------------------------------- alberi (golena e barre)
    rng = np.random.default_rng(11)
    trees = []
    def place(mask, per_m2, kinds):
        ys, xs = np.nonzero(mask)
        nwant = int(len(ys) * CELL * CELL * per_m2)
        if not nwant:
            return
        pick = rng.choice(len(ys), size=min(nwant, len(ys)), replace=False)
        for j in pick:
            x = gx0 + (xs[j] + rng.random() - 0.5) * CELL; y = gy1 - (ys[j] + rng.random() - 0.5) * CELL
            r = rng.random(); acc = 0
            for sp, prob, h0, h1, w in kinds:
                acc += prob
                if r <= acc:
                    trees.append([sp, round(x, 1), round(y, 1), round(float(h[ys[j], xs[j]]), 2), round(h0 + rng.random() * (h1 - h0), 1), w])
                    break
    away = d_wat > 3
    clear_br = ~rast(unary_union([LineString(ROAD_BRIDGE).buffer(15), LineString(RAIL_BRIDGE).buffer(9)])).astype(bool)
    place((cls == 5) & away & clear_br & (d_out > 3), 1 / 55, [("aspen", 0.45, 16, 25, 1.0), ("broad", 0.4, 9, 15, 1.15), ("dead", 0.03, 8, 14, 1.0), ("bush", 0.12, 2, 4, 1.4)])
    place((cls == 6) & away & clear_br, 1 / 700, [("broad", 0.6, 8, 13, 1.2), ("aspen", 0.4, 14, 20, 1.0)])
    place((cls == 4) & away & clear_br, 1 / 70, [("bush", 0.55, 1.5, 3.5, 1.5), ("broad", 0.38, 4, 8, 1.1), ("dead", 0.07, 4, 7, 0.9)])
    place((cls == 2) & (d_wat > 6) & clear_br, 1 / 3000, [("broad", 0.6, 3, 6, 1.0), ("dead", 0.4, 3, 6, 0.8)])

    # altare di pietra della storia: sulla barra di ghiaia più vicina al luogo "greto", a pochi passi dall'acqua
    gp = m["places"]["greto"]
    cand = np.argwhere((cls == 2) & (d_wat > 7) & (d_wat < 16) & (d_out > 25))
    cxy = np.stack([gx0 + cand[:, 1] * CELL, gy1 - cand[:, 0] * CELL], 1)
    j = int(np.argmin(np.hypot(cxy[:, 0] - gp["x"], cxy[:, 1] - gp["y"])))
    altar = [round(float(cxy[j, 0]), 1), round(float(cxy[j, 1]), 1), round(float(h[cand[j, 0], cand[j, 1]]), 2)]
    print("altare", altar)

    # ---------------------------------------------------------------- uscita
    OUT_BIN.write_bytes(np.round(h * 100).astype("<i2").tobytes() + cls.astype(np.uint8).tobytes())
    OUT_JSON.write_text(json.dumps({
        "origin": [gx0, gy1], "cell": CELL, "nx": nx, "ny": ny,
        "plain": PLAIN, "golena": GOLENA, "water": WATER,
        "valley": [[round(x, 1), round(y, 1)] for x, y in VALLEY],
        "waterPolys": water_polys, "areas": areas, "sunk": sunk, "trees": trees, "lower": lower, "altar": altar,
        "roadBridge": ROAD_BRIDGE, "railBridge": RAIL_BRIDGE,
        "channels": CHANNELS,
    }, separators=(",", ":")), encoding="utf-8")
    print("griglia", nx, ny, "acqua m2", int(water.sum() * CELL * CELL), "ghiaia m2", int((cls == 2).sum() * CELL * CELL),
          "poligoni acqua", len(water_polys), "aree ritagliate", len(areas), "strade adagiate", len(sunk), "alberi", len(trees))
    # anteprima per il controllo (non fa parte del gioco)
    if len(sys.argv) > 6:
        col = np.array([[60, 60, 60], [40, 110, 200], [230, 225, 205], [0, 0, 0], [120, 160, 70], [30, 80, 30], [150, 190, 90]], np.uint8)
        Image.fromarray(col[cls]).save(sys.argv[6])
        hv = np.clip((h - WATER) / (PLAIN - WATER) * 255, 0, 255).astype(np.uint8)
        Image.fromarray(cv2.applyColorMap(hv, cv2.COLORMAP_TURBO)[..., ::-1]).save(sys.argv[6].replace(".png", "_h.png"))


if __name__ == "__main__":
    main()
