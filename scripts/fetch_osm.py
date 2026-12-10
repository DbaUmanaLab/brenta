"""Scarica i dati OpenStreetMap di Fontaniva tramite Overpass API.

Uso:  python scripts/fetch_osm.py
Output: data/osm_raw/fontaniva.osm.json

Dati © OpenStreetMap contributors, licenza ODbL 1.0 (https://osm.org/copyright).
"""
import json
import pathlib
import time
import urllib.parse
import urllib.request

# Riquadro: centro di Fontaniva + zona industriale + greto del Brenta (S, W, N, E)
BBOX = (45.6250, 11.7260, 45.6470, 11.7682)

QUERY = f"""
[out:json][timeout:180][bbox:{BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]}];
(
  way["highway"]; way["building"]; way["waterway"]; way["natural"];
  way["landuse"]; way["leisure"]; way["amenity"]; way["railway"]; way["man_made"];
  relation["natural"="water"]; relation["landuse"]; relation["building"];
  relation["waterway"="riverbank"]; relation["natural"="wood"];
  node["amenity"]; node["shop"]; node["historic"]; node["place"];
  node["tourism"]; node["man_made"];
);
out body;
>;
out skel qt;
"""

ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "osm_raw" / "fontaniva.osm.json"


def fetch() -> bytes:
    body = urllib.parse.urlencode({"data": QUERY}).encode()
    delay = 5
    for attempt in range(4):
        for url in ENDPOINTS:
            try:
                req = urllib.request.Request(url, data=body, headers={"User-Agent": "osm-game-prototype/0.1"})
                with urllib.request.urlopen(req, timeout=200) as r:
                    data = r.read()
                json.loads(data)  # valida
                print(f"OK da {url} ({len(data)/1e6:.1f} MB)")
                return data
            except Exception as e:  # noqa: BLE001
                print(f"[{attempt}] {url}: {e}")
        time.sleep(delay)
        delay *= 2
    raise SystemExit("Overpass non disponibile, riprova più tardi.")


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(fetch())
    print("Salvato in", OUT)
