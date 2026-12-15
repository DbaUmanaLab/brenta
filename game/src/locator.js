// Toponimi: via che si sta percorrendo, località e luogo notevole più vicino.
import { Collision } from './collision.js';

const GENERIC = {
  track: 'Strada sterrata', path: 'Sentiero', footway: 'Sentiero', steps: 'Scalinata',
  cycleway: 'Pista ciclabile', service: 'Strada di servizio', pedestrian: 'Zona pedonale',
};
const AREA_NAME = {
  forest: 'Bosco golenale', wood: 'Parco della villa', scrub: 'Boscaglia', farmland: 'Campi', wheat: 'Campo di grano', whiteGravel: 'Piazzale', farmyard: 'Aia', grass: 'Prato',
  industrial: 'Zona industriale', quarry: 'Cava', cemetery: 'Cimitero', park: 'Parco', pitch: 'Campo sportivo',
  parking: 'Parcheggio', plaza: 'Sagrato', gravel: 'Greto',
};

export class Locator {
  constructor(world) {
    this.world = world;
    const map = world.map;
    // segmenti stradali in coordinate di gioco (x, z = -nord)
    this.segs = [];
    for (const r of map.roads) {
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i];
        this.segs.push({ ax: a[0], az: -a[1], bx: b[0], bz: -b[1], name: r.name, t: r.t });
      }
    }
    const toZ = (poly) => poly.map(([x, y]) => [x, -y]);
    this.named = (map.named || []).map((a) => ({ name: a.name, poly: toZ(a.poly) }));
    this.areas = map.areas.filter((a) => AREA_NAME[a.k]).map((a) => ({ k: a.k, poly: toZ(a.poly) }));
    this.localities = (map.localities || []).map((l) => ({ name: l.name, x: l.x, z: -l.y }));
    this.t = 0;
    this.street = ''; this.place = '';
  }

  update(dt, pos) {
    this.t -= dt;
    if (this.t > 0) return null;
    this.t = 0.3;
    const x = pos.x, z = pos.z;

    // --- via
    let nearAny = null, dAny = 7, nearNamed = null, dNamed = 18;
    for (const s of this.segs) {
      if (Math.min(s.ax, s.bx) - 20 > x || Math.max(s.ax, s.bx) + 20 < x || Math.min(s.az, s.bz) - 20 > z || Math.max(s.az, s.bz) + 20 < z) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz || 1;
      let u = ((x - s.ax) * dx + (z - s.az) * dz) / l2; u = Math.max(0, Math.min(1, u));
      const d = Math.hypot(x - s.ax - dx * u, z - s.az - dz * u);
      if (d < dAny) { dAny = d; nearAny = s; }
      if (s.name && d < dNamed) { dNamed = d; nearNamed = s; }
    }
    let street;
    if (nearAny && nearAny.name) street = nearAny.name;
    else if (nearNamed) street = nearNamed.name;
    else if (nearAny) street = GENERIC[nearAny.t] || 'Strada senza nome';
    else {
      const inRiver = this.world.isWater(x, z);
      const inBed = this.world.brenta && this.world.brenta.height(x, -z) < -1; // in fondo alla valle del fiume
      const area = this.areas.find((a) => Collision.pointInPoly(x, z, a.poly));
      street = inRiver ? 'Fiume Brenta' : inBed ? (this.world.brenta.height(x, -z) < this.world.brenta.water + 2 ? 'Greto del Brenta' : 'Golena del Brenta') : area ? AREA_NAME[area.k] : 'Fuori strada';
    }

    // --- località (frazione più vicina) e luogo notevole
    let loc = '', dl = Infinity;
    for (const l of this.localities) { const d = Math.hypot(l.x - x, l.z - z); if (d < dl) { dl = d; loc = l.name; } }
    let spot = '';
    const named = this.named.find((a) => Collision.pointInPoly(x, z, a.poly)); // ordinati dal più piccolo
    if (named) spot = named.name;
    else {
      let best = 40;
      for (const p of Object.values(this.world.places)) {
        const d = Math.hypot(p.pos.x - x, p.pos.z - z);
        if (d < best) { best = d; spot = p.label; }
      }
    }
    if (spot === street) spot = '';
    const place = [loc, spot].filter(Boolean).join(' · ');

    const changed = street !== this.street || place !== this.place;
    this.street = street; this.place = place;
    return changed ? { street, place } : null;
  }
}
