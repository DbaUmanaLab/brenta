// Sottopassi ferroviari (strade OSM con layer -1 / tunnel che passano sotto la ferrovia).
// Il mondo è piatto (y = 0): qui si scava una trincea vera. Il terreno ha un buco, la carreggiata scende in rampa
// fino a passare sotto il ponte dei binari, muri di contenimento e parapetti chiudono i lati.
// world.groundY(x, z) dà la quota del suolo, che giocatore, auto e nemici seguono.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { E } from './engine.js';

// left/right: distanza dei muri dall'asse della carreggiata (right = lato della ciclopedonale)
const DEFS = [
  { name: 'Via Vittorio Veneto', from: [662.5, -185.6], to: [652.2, -44.0], depth: 4.5, road: 3.0, left: 3.4, right: 6.3, path: [3.5, 6.1], maxHeight: '3.1 m' },
];
const UP = [];

function makeChain(pts) {
  const segs = []; let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, l, s: len, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }); len += l;
  }
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    const g = segs.find((q) => s <= q.s + q.l) || segs[segs.length - 1], t = s - g.s;
    return { x: g.a[0] + g.tx * t, y: g.a[1] + g.ty * t, tx: g.tx, ty: g.ty, rx: g.ty, ry: -g.tx }; // r = destra
  };
  const project = (x, y) => {
    let best = null;
    for (const g of segs) {
      const t = Math.max(0, Math.min(g.l, (x - g.a[0]) * g.tx + (y - g.a[1]) * g.ty));
      const px = g.a[0] + g.tx * t, py = g.a[1] + g.ty * t, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { d, s: g.s + t, off: (x - px) * g.ty - (y - py) * g.tx };
    }
    return best;
  };
  return { pts, len, at, project };
}

// ---------------------------------------------------------------- preparazione (prima del terreno)
export function prepareUnderpasses(map) {
  const near = (p, q, r = 1.5) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
  for (const d of DEFS) {
    const parts = map.roads.filter((r) => r.name === d.name && (r.layer < 0 || r.tunnel));
    let pts = [d.from]; const used = new Set();
    for (;;) {
      const last = pts[pts.length - 1];
      const r = parts.find((o) => !used.has(o) && (near(o.pts[0], last) || near(o.pts[o.pts.length - 1], last)));
      if (!r) break;
      used.add(r);
      const q = near(r.pts[0], last) ? r.pts : [...r.pts].reverse();
      pts = pts.concat(q.slice(1));
      if (near(pts[pts.length - 1], d.to)) break;
    }
    if (pts.length < 3) continue;
    const chain = makeChain(pts);
    // incroci con i binari: fondo piatto sotto il ponte, rampe fino ai capi
    const cross = [];
    for (const line of map.rail) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      for (let s = 0; s < chain.len; s += 0.5) {
        const q = chain.at(s), q2 = chain.at(s + 0.5);
        const den = (q2.x - q.x) * (b[1] - a[1]) - (q2.y - q.y) * (b[0] - a[0]);
        if (Math.abs(den) < 1e-9) continue;
        const t = ((a[0] - q.x) * (b[1] - a[1]) - (a[1] - q.y) * (b[0] - a[0])) / den;
        const u = ((a[0] - q.x) * (q2.y - q.y) - (a[1] - q.y) * (q2.x - q.x)) / den;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) cross.push({ s: s + t * 0.5, a, b });
      }
    }
    if (!cross.length) continue;
    const s0 = Math.min(...cross.map((c) => c.s)) - 6, s1 = Math.max(...cross.map((c) => c.s)) + 6;
    const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const depth = (s) => (s < s0 ? -d.depth * sm(s / s0) : s > s1 ? -d.depth * sm((chain.len - s) / (chain.len - s1)) : -d.depth);
    // poligono della trincea (per il buco nel terreno e per groundY)
    const L = [], R = [];
    for (let s = 0; s <= chain.len + 0.01; s += 1) { const q = chain.at(s); L.push([q.x - q.rx * d.left, q.y - q.ry * d.left]); R.push([q.x + q.rx * d.right, q.y + q.ry * d.right]); }
    const poly = [...L, ...R.reverse()];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // le strade OSM dentro la trincea non si disegnano piatte (le rifà buildUnderpasses)
    for (const r of map.roads) {
      if (used.has(r) || r.pts.every(([x, y]) => { const p = chain.project(x, y); return p.d < d.right + 1.5 && p.s > -1 && p.s < chain.len + 1; })) r.sunk = true;
    }
    UP.push({ d, chain, depth, cross, s0, s1, poly, box: [x0, y0, x1, y1] });
  }
}

export function underpassHoles() { return UP.map((u) => u.poly); }

// altri scavi nel terreno (la valle del Brenta, brenta.js): buchi nel prato di base e strati di quota
// layer(x, z, yRef) → quota o null; yRef = quota attuale di chi chiede (serve sotto i ponti, dove i livelli sono due)
const HOLES = [], LAYERS = [];
export function addGroundHole(poly) { HOLES.push(poly); }
export function addGroundLayer(fn) { LAYERS.push(fn); }

// superfici rialzate calpestabili (marciapiedi della stazione): { box: [x0, z0, x1, z1] in mondo, h(x, z) → quota o null }
const RAISED = [];
export function addRaised(r) { RAISED.push(r); }

// quota del suolo (coordinate three: x, z = -y)
export function groundY(x, z, yRef = null) {
  for (const L of LAYERS) { const h = L(x, z, yRef); if (h != null) return h; }
  for (const r of RAISED) {
    const [x0, z0, x1, z1] = r.box;
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const h = r.h(x, z);
    if (h != null) return h;
  }
  const y = -z;
  for (const u of UP) {
    const [x0, y0, x1, y1] = u.box;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = u.chain.project(x, y);
    if (p.off < -u.d.left || p.off > u.d.right || p.s <= 0 || p.s >= u.chain.len) continue;
    return u.depth(p.s) + (p.off > u.d.path[0] ? 0.15 : 0);
  }
  return 0;
}

// terreno col buco: stessa mappatura UV del PlaneGeometry W×H centrato in (cx, cy)
export function groundGeometry(W, H, cx, cy) {
  if (!UP.length && !HOLES.length) return new THREE.PlaneGeometry(W, H);
  const sh = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const poly of [...UP.map((u) => u.poly), ...HOLES]) {
    let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] - poly[i][0]) * (poly[j][1] + poly[i][1]);
    const pts = poly.map(([x, y]) => new THREE.Vector2(x - cx, y - cy));
    sh.holes.push(new THREE.Path(a > 0 ? pts.reverse() : pts)); // i buchi girano in senso orario
  }
  const g = new THREE.ShapeGeometry(sh);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  return g;
}

// ---------------------------------------------------------------- costruzione
function maxHeightTex(text) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8201e'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 66);
  g.beginPath(); for (const yy of [30, 100]) { g.moveTo(52, yy); g.lineTo(76, yy); g.lineTo(64, yy + (yy < 64 ? 10 : -10)); g.closePath(); } g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildUnderpasses(scene, world, T) {
  world.groundY = groundY;
  if (!UP.length) return;
  const col = world.collision;
  const concrete = new THREE.MeshStandardMaterial({ color: '#a8a49b', map: T.stone, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2e3034', roughness: 0.6, metalness: 0.4 });
  const asphalt = new THREE.MeshStandardMaterial({ color: '#55565a', map: T.asphalt, roughness: 0.9 });
  const pathMat = new THREE.MeshStandardMaterial({ color: '#8c8a84', map: T.asphalt, roughness: 0.95 });
  const white = new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.7 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#fff0c8', emissiveIntensity: 1.2 });
  for (const u of UP) {
    const { d, chain, depth } = u;
    const conc = [], drk = [], asp = [], pth = [], wht = [], lmp = [];
    const STEP = 1;
    const samples = []; for (let s = 0; s <= chain.len + 0.001; s += STEP) samples.push(Math.min(s, chain.len));
    // fascia orizzontale tra due scostamenti, alla quota yFn(s)
    const strip = (o0, o1, yFn, out, uvScale = 1 / 8) => {
      const pos = [], uv = [], idx = [];
      samples.forEach((s, i) => {
        const q = chain.at(s), y = yFn(s);
        pos.push(q.x + q.rx * o0, y, -(q.y + q.ry * o0), q.x + q.rx * o1, y, -(q.y + q.ry * o1));
        uv.push(0, s * uvScale, (o1 - o0) * uvScale, s * uvScale);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      out.push(g.toNonIndexed());
    };
    // parete verticale allo scostamento o, da yB(s) a yT(s); faceRight: normale verso destra
    const wall = (o, yB, yT, faceRight, out) => {
      const pos = [], uv = [], idx = [];
      samples.forEach((s, i) => {
        const q = chain.at(s), x = q.x + q.rx * o, z = -(q.y + q.ry * o);
        pos.push(x, yB(s), z, x, Math.max(yB(s) + 0.001, yT(s)), z);
        uv.push(s / 4, yB(s) / 4, s / 4, yT(s) / 4);
        if (i) { const k = i * 2; if (faceRight) idx.push(k - 2, k, k - 1, k - 1, k, k + 1); else idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      out.push(g.toNonIndexed());
    };
    const dep = depth, top = () => 0.02, path = (s) => dep(s) + 0.15;
    // fondo: carreggiata, cunette, ciclopedonale rialzata
    strip(-d.road, d.road, (s) => dep(s) + 0.03, asp);
    strip(-d.left, -d.road, (s) => dep(s) + 0.01, conc);
    strip(d.road, d.path[0], (s) => dep(s) + 0.01, conc);
    strip(d.path[0], d.right, path, pth);
    // segnaletica: linee di bordo e mezzeria tratteggiata
    for (const o of [-d.road + 0.25, d.road - 0.25]) strip(o - 0.06, o + 0.06, (s) => dep(s) + 0.045, wht);
    // muri di contenimento (interni) e cordolo/muretto tra carreggiata e ciclabile
    wall(-d.left, dep, top, true, conc);
    wall(d.right, path, top, false, conc);
    wall(d.path[0] - 0.2, dep, (s) => dep(s) + 0.9, false, conc);
    wall(d.path[0], path, (s) => dep(s) + 0.9, true, conc);
    strip(d.path[0] - 0.2, d.path[0], (s) => dep(s) + 0.9, conc);
    // copertine dei muri e parapetti in ferro (dove la trincea è profonda)
    for (const [o0, o1] of [[-d.left - 0.35, -d.left], [d.right, d.right + 0.35]]) {
      strip(o0, o1, () => 0.35, conc);
      wall(o0, () => 0, () => 0.35, false, conc); wall(o1, () => 0, () => 0.35, true, conc);
    }
    for (let s = 1; s < chain.len - 1; s += 2) {
      if (dep(s) > -0.6) continue;
      for (const o of [-d.left - 0.17, d.right + 0.17]) {
        const q = chain.at(s), x = q.x + q.rx * o, z = -(q.y + q.ry * o);
        const post = new THREE.BoxGeometry(0.06, 1.0, 0.06); post.translate(x, 0.85, z); drk.push(post);
        const q2 = chain.at(s + 2), x2 = q2.x + q2.rx * o, z2 = -(q2.y + q2.ry * o), l = Math.hypot(x2 - x, z2 - z);
        for (const yy of [0.75, 1.32]) { const r = new THREE.BoxGeometry(0.05, 0.05, l); r.rotateY(Math.atan2(x2 - x, z2 - z)); r.translate((x + x2) / 2, yy, (z + z2) / 2); drk.push(r); }
      }
    }
    // collisioni: parapetti lungo i bordi dove la trincea è profonda più di 40 cm
    for (let s = 0; s < chain.len; s += 2) {
      if (dep(s) > -0.4 && dep(Math.min(chain.len, s + 2)) > -0.4) continue;
      for (const [o0, o1] of [[-d.left - 0.35, -d.left], [d.right, d.right + 0.35]]) {
        const a = chain.at(s), b = chain.at(Math.min(chain.len, s + 2));
        const P = (q, o) => [q.x + q.rx * o, -(q.y + q.ry * o)];
        col.addPolygon([P(a, o0), P(b, o0), P(b, o1), P(a, o1)], 1.35);
      }
    }
    // ponte ferroviario: impalcato in cemento lungo i binari, sopra il fondo piatto
    {
      const c = u.cross, sA = Math.min(...c.map((o) => o.s)) - 2.6, sB = Math.max(...c.map((o) => o.s)) + 2.6;
      const qa = chain.at(sA), qb = chain.at(sB);
      const [a, b] = [c[0].a, c[0].b], rl = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = (b[0] - a[0]) / rl, ry = (b[1] - a[1]) / rl; // direzione dei binari
      const halfSpan = Math.max(d.left, d.right) + 1.6;
      const mid = chain.at((sA + sB) / 2);
      // quadrilatero dell'impalcato: lungo i binari per ±halfSpan, attraverso da sA a sB
      const corner = (q, k) => [q.x + rx * k, q.y + ry * k];
      const quad = [corner(qa, -halfSpan), corner(qa, halfSpan), corner(qb, halfSpan), corner(qb, -halfSpan)];
      const shape = new THREE.Shape(quad.map(([x, y]) => new THREE.Vector2(x, y)));
      const deck = new THREE.ExtrudeGeometry(shape, { depth: 1.35, bevelEnabled: false }); deck.rotateX(-Math.PI / 2); deck.translate(0, -1.27, 0);
      conc.push(deck.toNonIndexed());
      // cordoli e parapetti del ponte sui due lati
      for (const q of [qa, qb]) {
        const x0 = q.x - rx * halfSpan, y0 = q.y - ry * halfSpan, x1 = q.x + rx * halfSpan, y1 = q.y + ry * halfSpan, l = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(x1 - x0, -(y1 - y0));
        const curb = new THREE.BoxGeometry(0.35, 0.5, l); curb.rotateY(ang); curb.translate((x0 + x1) / 2, 0.3, -(y0 + y1) / 2); conc.push(curb.toNonIndexed());
        const rail = new THREE.BoxGeometry(0.06, 0.06, l); rail.rotateY(ang); rail.translate((x0 + x1) / 2, 1.5, -(y0 + y1) / 2); drk.push(rail);
        for (let k = 0; k <= l; k += 1.6) { const p = new THREE.BoxGeometry(0.06, 1.0, 0.06); p.translate(x0 + (x1 - x0) * k / l, 1.0, -(y0 + (y1 - y0) * k / l)); drk.push(p); }
      }
      // plafoniere sotto l'impalcato
      for (const k of [-0.25, 0.25]) { const q = chain.at((sA + sB) / 2 + k * (sB - sA)); const g = new THREE.BoxGeometry(0.5, 0.08, 1.2); g.rotateY(Math.atan2(q.tx, -q.ty)); g.translate(q.x, -1.32, -q.y); lmp.push(g); }
      void mid;
    }
    // cartelli di altezza massima agli imbocchi
    if (d.maxHeight) {
      const tex = maxHeightTex(d.maxHeight), signMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true, alphaTest: 0.3 });
      for (const [s, dir] of [[2, 1], [chain.len - 2, -1]]) {
        const q = chain.at(s), o = -(d.left + 0.9), x = q.x + q.rx * o, y = q.y + q.ry * o;
        const pole = new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6); pole.translate(x, 1.3, -y); drk.push(pole);
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.33, 24), signMat);
        m.position.set(x, 2.35, -y); m.rotation.y = Math.atan2(-q.tx * dir, q.ty * dir); // guarda chi entra
        m.updateMatrix(); E.bridge.bake(m, scene);
      }
    }
    const add = (list, mat) => {
      if (!list.length) return;
      const g = mergeGeometries(list.map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); if (!y.attributes.uv) y.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(y.attributes.position.count * 2), 2)); if (!y.attributes.normal) y.computeVertexNormals(); return y; }));
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; E.bridge.bake(m, scene);
    };
    add(conc, concrete); add(drk, dark); add(asp, asphalt); add(pth, pathMat); add(wht, white); add(lmp, lampMat);
  }
}
