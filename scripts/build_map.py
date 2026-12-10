"""Converte i dati OSM grezzi di Fontaniva in una mappa di gioco compatta.

Uso:   python scripts/build_map.py
Input: data/osm_raw/fontaniva.osm.json   (da scripts/fetch_osm.py)
Output: game/public/map/fontaniva.json

Coordinate di output: metri, origine sul Duomo, x = est, y = nord.
I nomi delle attività commerciali reali NON vengono esportati: i luoghi
narrativi (Bar Centrale, Tabaccheria, casa di Marco, ...) sono finzione e
vengono assegnati a edifici generici.

Dati © OpenStreetMap contributors, ODbL 1.0.
"""
from __future__ import annotations

import hashlib
import json
import math
import pathlib

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "osm_raw" / "fontaniva.osm.json"
DST = ROOT / "game" / "public" / "map" / "fontaniva.json"

DUOMO_NODE = 13479234516  # "Duomo di Santa Maria e Beato Bertrando"
BBOX = (45.6250, 11.7260, 45.6470, 11.7682)  # S W N E

ROAD_WIDTH = {
    "trunk": 9, "trunk_link": 6, "primary": 8, "secondary": 7.5, "secondary_link": 5,
    "tertiary": 6.5, "tertiary_link": 5, "unclassified": 5, "residential": 5.5,
    "living_street": 4.5, "pedestrian": 6, "service": 3.5, "track": 3, "path": 1.6,
    "footway": 1.8, "cycleway": 2.2, "steps": 2,
}
AREA_KIND = {
    ("landuse", "forest"): "forest", ("natural", "wood"): "forest", ("natural", "scrub"): "scrub",
    ("landuse", "farmland"): "farmland", ("landuse", "farmyard"): "farmyard",
    ("landuse", "meadow"): "grass", ("landuse", "grass"): "grass", ("natural", "grassland"): "grass",
    ("landuse", "industrial"): "industrial", ("landuse", "commercial"): "commercial",
    ("landuse", "quarry"): "quarry", ("landuse", "cemetery"): "cemetery",
    ("landuse", "residential"): "residential", ("leisure", "park"): "park",
    ("leisure", "pitch"): "pitch", ("leisure", "playground"): "park",
    ("leisure", "sports_centre"): "pitch", ("amenity", "parking"): "parking",
    ("natural", "sand"): "gravel", ("natural", "shingle"): "gravel", ("natural", "wetland"): "scrub",
}
# Edifici: altezza base (m) per tipo; variazione deterministica per id
BUILDING_H = {
    "church": 16, "shed": 3, "garage": 2.8, "industrial": 8, "greenhouse": 3.5,
    "wayside_shrine": 2.6, "transformer_tower": 7, "apartments": 12, "school": 9,
    "civic": 10, "public": 9, "commercial": 7, "retail": 6, "house": 7.5, "yes": 7.0,
}


def rnd(seed: int, salt: str = "") -> float:
    h = hashlib.md5(f"{seed}{salt}".encode()).digest()
    return int.from_bytes(h[:4], "little") / 2**32


def main() -> None:
    raw = json.loads(SRC.read_text(encoding="utf-8"))
    els = raw["elements"]
    nodes = {e["id"]: e for e in els if e["type"] == "node"}
    ways = {e["id"]: e for e in els if e["type"] == "way"}

    o = nodes[DUOMO_NODE]
    lat0, lon0 = o["lat"], o["lon"]
    kx = 111_320 * math.cos(math.radians(lat0))
    ky = 110_574

    def proj(lat: float, lon: float) -> tuple[float, float]:
        return ((lon - lon0) * kx, (lat - lat0) * ky)

    s, w, n, e = BBOX
    x0, y0 = proj(s, w)
    x1, y1 = proj(n, e)
    clip = box(x0, y0, x1, y1)

    def way_coords(way: dict) -> list[tuple[float, float]]:
        return [proj(nodes[i]["lat"], nodes[i]["lon"]) for i in way.get("nodes", []) if i in nodes]

    def r(v: float) -> float:
        return round(v, 1)

    def ring(coords) -> list[list[float]]:
        c = list(coords)
        if len(c) > 1 and c[0] == c[-1]:
            c = c[:-1]
        return [[r(x), r(y)] for x, y in c]

    def polys_out(geom) -> list[dict]:
        out = []
        if geom.is_empty:
            return out
        geoms = getattr(geom, "geoms", [geom])
        for g in geoms:
            if g.geom_type != "Polygon" or g.area < 1:
                continue
            g = g.simplify(0.3)
            out.append({"poly": ring(g.exterior.coords), "holes": [ring(h.coords) for h in g.interiors if Polygon(h).area > 4]})
        return out

    def lines_out(geom) -> list[list[list[float]]]:
        if geom.is_empty:
            return []
        geoms = getattr(geom, "geoms", [geom])
        return [[[r(x), r(y)] for x, y in g.coords] for g in geoms if g.geom_type == "LineString" and len(g.coords) > 1]

    def relation_polygon(rel: dict):
        outers, inners = [], []
        for m in rel["members"]:
            if m["type"] != "way" or m["ref"] not in ways:
                continue
            c = way_coords(ways[m["ref"]])
            if len(c) < 2:
                continue
            (inners if m["role"] == "inner" else outers).append(LineString(c))
        if not outers:
            return None
        outer = unary_union(list(polygonize(linemerge(outers))))
        if inners:
            hole = unary_union(list(polygonize(linemerge(inners))))
            outer = outer.difference(hole)
        return outer.buffer(0)

    roads, buildings, water, waterways, areas, rail, pois = [], [], [], [], [], [], []

    for el in els:
        t = el.get("tags", {})
        if not t:
            continue
        geom = None
        if el["type"] == "way":
            c = way_coords(el)
            if len(c) < 2:
                continue
            closed = el["nodes"][0] == el["nodes"][-1] and len(c) >= 4
            if closed:
                geom = Polygon(c).buffer(0)
            line = LineString(c)
        elif el["type"] == "relation" and t.get("type") == "multipolygon":
            geom = relation_polygon(el)
            line = None
            if geom is None:
                continue
        else:
            continue

        hw = t.get("highway")
        if hw in ROAD_WIDTH and line is not None and t.get("area") != "yes":
            for pts in lines_out(line.intersection(clip)):
                roads.append({"t": hw, "w": ROAD_WIDTH[hw], "pts": pts, "name": t.get("name", ""),
                              "bridge": t.get("bridge") == "yes",
                              **({"layer": int(t.get("layer", "0"))} if t.get("layer", "0").lstrip("-").isdigit() and int(t.get("layer", "0")) < 0 else {}),
                              **({"tunnel": True} if t.get("tunnel") == "yes" else {})})
            continue
        if hw == "pedestrian" and geom is not None:
            for p in polys_out(geom.intersection(clip)):
                areas.append({"k": "plaza", **p})
            continue

        if "building" in t and geom is not None:
            bt = t["building"]
            base = BUILDING_H.get(bt, 7.0)
            lv = t.get("building:levels")
            if lv and lv.replace(".", "").isdigit():
                h = float(lv) * 3.0 + 1
            elif "height" in t:
                try:
                    h = float(t["height"].split()[0])
                except ValueError:
                    h = base
            else:
                v = rnd(el["id"])
                if bt == "yes":
                    a = geom.area
                    if a < 30:
                        h = 2.6 + v * 1.0          # annessi/garage
                    elif a > 900:
                        h = 7 + v * 3              # capannoni
                    else:
                        h = 6 + v * 4.5            # case 2-3 piani
                else:
                    h = base * (0.9 + v * 0.25)
            for p in polys_out(geom.intersection(clip)):
                buildings.append({"id": el["id"], "k": bt, "h": round(h, 1), **p})
            continue

        if (t.get("natural") == "water" or t.get("waterway") == "riverbank" or t.get("landuse") == "reservoir") and geom is not None:
            kind = "river" if t.get("water") == "river" or t.get("name") == "Fiume Brenta" else "pond"
            for p in polys_out(geom.intersection(clip)):
                water.append({"k": kind, **p})
            continue

        ww = t.get("waterway")
        if ww in ("river", "canal", "stream", "ditch", "drain") and line is not None:
            width = {"river": 30, "canal": 3.5, "stream": 2, "ditch": 1.2, "drain": 1.2}[ww]
            for pts in lines_out(line.intersection(clip)):
                waterways.append({"t": ww, "w": width, "pts": pts, "name": t.get("name", "")})
            continue

        if t.get("railway") == "rail" and line is not None:
            rail.extend(lines_out(line.intersection(clip)))
            continue

        if geom is not None:
            for (k, v), kind in AREA_KIND.items():
                if t.get(k) == v:
                    for p in polys_out(geom.intersection(clip)):
                        areas.append({"k": kind, **p})
                    break

    # POI generici (niente nomi di attività reali)
    for el in els:
        if el["type"] != "node":
            continue
        t = el.get("tags", {})
        x, y = proj(el["lat"], el["lon"])
        if not clip.contains(Point(x, y)):
            continue
        k = None
        name = ""
        if t.get("historic") == "wayside_shrine":
            k, name = "capitello", t.get("name", "Capitello")
        elif t.get("historic") == "memorial":
            k, name = "memoriale", t.get("name", "")
        elif t.get("amenity") in ("cafe", "bar", "restaurant", "fast_food"):
            k = "locale"
        elif "shop" in t:
            k = "negozio"
        elif t.get("amenity") == "fountain":
            k = "fontana"
        elif t.get("natural") == "tree":
            k = "albero"
        if k:
            pois.append({"k": k, "x": r(x), "y": r(y), "name": name})

    # ---------- Toponimi: località (frazioni) e aree pubbliche con nome ----------
    localities, named = [], []
    for el in els:
        t = el.get("tags", {})
        name = t.get("name")
        if not name:
            continue
        if el["type"] == "node" and t.get("place") in ("village", "town", "suburb", "hamlet", "locality", "neighbourhood", "quarter", "isolated_dwelling"):
            x, y = proj(el["lat"], el["lon"])
            localities.append({"name": name, "k": t["place"], "x": r(x), "y": r(y)})
            continue
        if el["type"] == "node" or "highway" in t or "shop" in t or (t.get("waterway") and t.get("waterway") != "riverbank"):
            continue
        if t.get("building") in ("commercial", "retail", "industrial") or t.get("landuse") == "retail":
            continue  # niente nomi di attività commerciali reali
        if not any(k in t for k in ("landuse", "leisure", "amenity", "historic", "tourism", "natural", "building")):
            continue
        if el["type"] == "way":
            c = way_coords(el)
            if len(c) < 4 or el["nodes"][0] != el["nodes"][-1]:
                continue
            geom = Polygon(c).buffer(0)
        else:
            geom = relation_polygon(el)
            if geom is None:
                continue
        nice = name[0].upper() + name[1:]
        if nice.isupper():
            nice = nice.title()
        for p in polys_out(geom.intersection(clip)):
            named.append({"name": nice, "area": round(Polygon(p["poly"]).area), **p})
    named.sort(key=lambda a: a["area"])  # i più piccoli vincono sui più grandi

    # ---------- Luoghi narrativi ----------
    bgeo = [(b, Polygon(b["poly"])) for b in buildings]

    def building_at(x: float, y: float, kinds=None, max_d=60.0, exclude=()):
        pt = Point(x, y)
        best = None
        for b, g in bgeo:
            if kinds and b["k"] not in kinds:
                continue
            if b["id"] in exclude:
                continue
            d = g.distance(pt)
            if d <= max_d and (best is None or d < best[0]):
                best = (d, b, g)
        return best

    places = {}

    def add_place(key, label, b, g, **extra):
        c = g.representative_point()
        places[key] = {"label": label, "x": r(c.x), "y": r(c.y), "building": b["id"] if b else None, **extra}
        if b:
            b["place"] = key

    d = building_at(0, 0, kinds={"church"}, max_d=40)
    add_place("duomo", "Duomo di Santa Maria e Beato Bertrando", d[1], d[2])
    duomo_poly = d[2]
    used = {d[1]["id"]}

    # Municipio (reale, istituzione pubblica)
    for b, g in bgeo:
        if b["k"] == "civic":
            add_place("municipio", "Municipio", b, g)
            used.add(b["id"])
            break

    # Piazza: punto sul sagrato, davanti al Duomo (lato strada più vicino)
    piazza_pt = None
    best = None
    for rd in roads:
        if rd["name"] == "Piazza del Sagrato":
            ls = LineString(rd["pts"])
            dd = ls.distance(duomo_poly.centroid)
            if best is None or dd < best:
                best = dd
                piazza_pt = ls.interpolate(ls.project(duomo_poly.centroid))
    if piazza_pt is None:
        piazza_pt = Point(duomo_poly.centroid.x + 30, duomo_poly.centroid.y)
    places["piazza"] = {"label": "Piazza del Sagrato", "x": r(piazza_pt.x), "y": r(piazza_pt.y), "building": None}

    # Bar Centrale e Tabaccheria: edifici "yes" medi affacciati sulla piazza (finzione)
    def near_plaza(exclude, salt):
        cands = []
        for b, g in bgeo:
            if b["k"] != "yes" or b["id"] in exclude or not (80 < g.area < 600):
                continue
            dd = g.distance(piazza_pt)
            if 8 < dd < 70:
                cands.append((dd + rnd(b["id"], salt) * 15, b, g))
        cands.sort(key=lambda c: c[0])
        return cands[0]

    c = near_plaza(used, "bar")
    add_place("bar", "Bar Centrale", c[1], c[2])
    used.add(c[1]["id"])
    c = near_plaza(used, "tabacchi")
    add_place("tabaccheria", "Tabaccheria", c[1], c[2])
    used.add(c[1]["id"])

    # Casa di Marco: casa abitabile più vicina al Brenta, entro 1.2 km dal Duomo
    river = unary_union([Polygon(wt["poly"]) for wt in water if wt["k"] == "river"]).buffer(0)
    best = None
    for b, g in bgeo:
        if b["k"] not in ("yes", "house") or not (90 < g.area < 350):
            continue
        cen = g.centroid
        if math.hypot(cen.x, cen.y) > 1200:
            continue
        dd = g.distance(river)
        if best is None or dd < best[0]:
            best = (dd, b, g)
    # (nel gioco la casa è poi spostata sulla casa gialla di via Chiesa, way 367671379: vedi world.js)
    for b, g in bgeo:
        if b["id"] == 367671379:
            best = (0, b, g)
    add_place("casa", "Casa di famiglia", best[1], best[2])

    # Cimitero
    for a in areas:
        if a["k"] == "cemetery":
            g = Polygon(a["poly"])
            p = g.representative_point()
            places["cimitero"] = {"label": "Cimitero", "x": r(p.x), "y": r(p.y), "building": None}
            break

    # Zona industriale (area industrial più grande) e cave (quarry / reservoir)
    ind = max((a for a in areas if a["k"] == "industrial"), key=lambda a: Polygon(a["poly"]).area, default=None)
    if ind:
        p = Polygon(ind["poly"]).representative_point()
        places["industriale"] = {"label": "Zona industriale", "x": r(p.x), "y": r(p.y), "building": None}
    q = max((a for a in areas if a["k"] == "quarry"), key=lambda a: Polygon(a["poly"]).area, default=None)
    if q:
        p = Polygon(q["poly"]).representative_point()
        places["cave"] = {"label": "Cave allagate", "x": r(p.x), "y": r(p.y), "building": None}

    # Greto: punto sulla riva del Brenta più vicino al paese
    from shapely.ops import nearest_points
    p_river, _ = nearest_points(river, Point(0, 0))
    places["greto"] = {"label": "Greto del Brenta", "x": r(p_river.x), "y": r(p_river.y), "building": None}

    # Capitello al Beato Bertrando
    for p in pois:
        if p["k"] == "capitello" and "Bertrando" in p["name"]:
            places["capitello_bertrando"] = {"label": p["name"], "x": p["x"], "y": p["y"], "building": None}

    # Blocco stradale verso Cittadella: Via Fratta (SP24dir) al bordo nord
    best = None
    for rd in roads:
        if rd["name"] == "Via Fratta":
            for pt in rd["pts"]:
                if best is None or pt[1] > best[1]:
                    best = pt
    if best:
        places["blocco_nord"] = {"label": "Strada per Cittadella", "x": best[0], "y": round(best[1] - 25, 1), "building": None}

    out = {
        "attribution": "Map data © OpenStreetMap contributors, ODbL 1.0",
        "origin": {"lat": lat0, "lon": lon0},
        "bounds": {"minX": r(x0), "minY": r(y0), "maxX": r(x1), "maxY": r(y1)},
        "roads": roads, "buildings": buildings, "water": water, "waterways": waterways,
        "areas": areas, "rail": rail, "pois": pois, "places": places,
        "localities": localities, "named": named,
    }
    DST.parent.mkdir(parents=True, exist_ok=True)
    DST.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Scritto {DST} ({DST.stat().st_size/1e6:.2f} MB)")
    print(f"strade {len(roads)}  edifici {len(buildings)}  acque {len(water)}  corsi {len(waterways)}  aree {len(areas)}  poi {len(pois)}")
    print("località:", ", ".join(l["name"] for l in localities))
    print("aree con nome:", ", ".join(sorted({a["name"] for a in named})))
    print(f"bounds x {x0:.0f}..{x1:.0f}  y {y0:.0f}..{y1:.0f}")
    for k, v in places.items():
        print(f"  {k:20s} {v['label']:40s} ({v['x']:7.1f}, {v['y']:7.1f})")


if __name__ == "__main__":
    main()
