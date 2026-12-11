// Collisioni 2D sugli edifici (il paese è in pianura: basta il piano XZ).
// Sul fiume ci sono due livelli (impalcato del ponte e greto sotto): un poligono può avere una fascia di quote yr = [y0, y1]
// e allora blocca solo chi sta a una quota dentro la fascia.
// Coordinate di gioco: x = est, z = -nord (convenzione Three.js).

const CELL = 16;

export class Collision {
  constructor() {
    this.cells = new Map();
    this.polys = [];
  }

  key(cx, cz) { return cx * 73856093 ^ cz * 19349663; }

  addPolygon(pts, height, data = null, yr = null) {
    // pts: [[x,z],...] anello non chiuso; yr: fascia di quote in cui il poligono blocca (null = sempre)
    const id = this.polys.length;
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const poly = { id, pts, height, data, yr, minX, minZ, maxX, maxZ };
    this.polys.push(poly);
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const edge = { ax: a[0], az: a[1], bx: b[0], bz: b[1], poly };
      const x0 = Math.floor(Math.min(a[0], b[0]) / CELL), x1 = Math.floor(Math.max(a[0], b[0]) / CELL);
      const z0 = Math.floor(Math.min(a[1], b[1]) / CELL), z1 = Math.floor(Math.max(a[1], b[1]) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = this.key(cx, cz);
        let c = this.cells.get(k);
        if (!c) { c = { edges: [], polys: new Set() }; this.cells.set(k, c); }
        c.edges.push(edge);
        c.polys.add(poly);
      }
    }
    return poly;
  }

  _gather(minX, minZ, maxX, maxZ) {
    const edges = new Set(), polys = new Set();
    const x0 = Math.floor(minX / CELL), x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL), z1 = Math.floor(maxZ / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const c = this.cells.get(this.key(cx, cz));
      if (!c) continue;
      for (const e of c.edges) edges.add(e);
      for (const p of c.polys) polys.add(p);
    }
    return { edges, polys };
  }

  static pointInPoly(x, z, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }

  static outside(p, y) { return p.yr && y != null && (y < p.yr[0] || y > p.yr[1]); }

  polyAt(x, z, y = null) {
    const { polys } = this._gather(x, z, x, z);
    for (const p of polys) {
      if (Collision.outside(p, y)) continue;
      if (x < p.minX || x > p.maxX || z < p.minZ || z > p.maxZ) continue;
      if (Collision.pointInPoly(x, z, p.pts)) return p;
    }
    return null;
  }

  // Sposta un cerchio (pos.x, pos.z, r) fuori dagli edifici. Modifica pos.
  resolve(pos, r) {
    for (let iter = 0; iter < 3; iter++) {
      const { edges } = this._gather(pos.x - r, pos.z - r, pos.x + r, pos.z + r);
      let moved = false;
      for (const e of edges) {
        if (Collision.outside(e.poly, pos.y)) continue;
        const dx = e.bx - e.ax, dz = e.bz - e.az;
        const len2 = dx * dx + dz * dz || 1e-9;
        let t = ((pos.x - e.ax) * dx + (pos.z - e.az) * dz) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = e.ax + dx * t, cz = e.az + dz * t;
        let ox = pos.x - cx, oz = pos.z - cz;
        const d2 = ox * ox + oz * oz;
        if (d2 < r * r) {
          let d = Math.sqrt(d2);
          if (d < 1e-6) { ox = -dz; oz = dx; d = Math.hypot(ox, oz); }
          const inside = Collision.pointInPoly(pos.x, pos.z, e.poly.pts);
          const push = inside ? -(r + d) : r - d;
          pos.x += (ox / d) * push;
          pos.z += (oz / d) * push;
          moved = true;
        }
      }
      // Se finiti dentro (tunneling), espelli verso il bordo più vicino
      const p = this.polyAt(pos.x, pos.z, pos.y ?? null);
      if (p) {
        let best = null;
        const n = p.pts.length;
        for (let i = 0; i < n; i++) {
          const a = p.pts[i], b = p.pts[(i + 1) % n];
          const dx = b[0] - a[0], dz = b[1] - a[1];
          const len2 = dx * dx + dz * dz || 1e-9;
          let t = ((pos.x - a[0]) * dx + (pos.z - a[1]) * dz) / len2;
          t = Math.max(0, Math.min(1, t));
          const cx = a[0] + dx * t, cz = a[1] + dz * t;
          const d = Math.hypot(pos.x - cx, pos.z - cz);
          if (!best || d < best.d) best = { d, cx, cz };
        }
        const ox = best.cx - pos.x, oz = best.cz - pos.z;
        const d = Math.hypot(ox, oz) || 1;
        pos.x = best.cx + (ox / d) * (r + 0.05);
        pos.z = best.cz + (oz / d) * (r + 0.05);
        moved = true;
      }
      if (!moved) break;
    }
  }

  // Primo punto di intersezione del segmento A→B con un edificio più alto di minH.
  // Restituisce t in [0,1] (1 = nessun ostacolo).
  raycast(ax, az, bx, bz, minH = 0) {
    const { edges } = this._gather(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
    let best = 1;
    const rx = bx - ax, rz = bz - az;
    for (const e of edges) {
      if (e.poly.height < minH) continue;
      const sx = e.bx - e.ax, sz = e.bz - e.az;
      const den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) continue;
      const qx = e.ax - ax, qz = e.az - az;
      const t = (qx * sz - qz * sx) / den;
      const u = (qx * rz - qz * rx) / den;
      if (t >= 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    return best;
  }

  lineOfSight(ax, az, bx, bz) {
    return this.raycast(ax, az, bx, bz, 1.8) >= 0.999;
  }
}
