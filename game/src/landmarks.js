// Ricostruzione dettagliata della piazza di Fontaniva (Duomo, campanile, rotonda della fontana
// e palazzi attorno) sulle impronte reali di OpenStreetMap, a partire da foto di riferimento.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Collision } from './collision.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';
import { Mesh as BMesh } from '@babylonjs/core';
import { E, pbr, Hook, geometryFrom, hex3 } from './engine.js';

// ID OSM degli edifici ricostruiti (la geometria generica viene saltata)
const DUOMO = 367670513, CAMPANILE = 367671944;
const SPECS = {
  // Palazzo bianco con scuri verdi e stendardi, sulla rotonda della fontana (foto 3)
  367675201: { h: 10.8, floors: 3, ground: 'windows', wall: '#eeebe3', trim: '#dcd6ca', shutter: '#2e4a36', roof: 'hip', roofCol: '#9a5b40', balcony: true, banners: true, door: '#2e4a36', winW: 1.05, winH: 1.75, spacing: 2.9 },
  367670682: { h: 10.4, floors: 3, ground: 'windows', wall: '#ece7dc', trim: '#dcd6ca', shutter: '#2e4a36', roof: 'hip', roofCol: '#9a5b40', winW: 1.0, winH: 1.6, spacing: 2.7 },
  // Edificio d'angolo con gli alimentari: crema, scuri rosso scuro, tetto a capanna (foto 2, 5)
  367675796: { h: 10.2, floors: 3, ground: 'shops', wall: '#e5dbc0', trim: '#d6cbb0', shutter: '#6e2621', roof: 'gable', roofCol: '#8f5a46', closed: 0.45, winW: 1.0, winH: 1.55, spacing: 3.0, plinth: '#9f9682' },
  367670314: { h: 9.6, floors: 3, ground: 'shops', wall: '#e2d6b8', trim: '#d4c8aa', shutter: '#6e2621', roof: 'gable', roofCol: '#8b5845', closed: 0.5, winW: 0.95, winH: 1.5, spacing: 3.1, plinth: '#9f9682' },
  // (367676015 e 367673184, il palazzo rosa col portico della banca, sono nel complesso in civici.js)
  // Condominio moderno a cinque piani con nastri di finestre e mansarda (foto 3, 4, 6, 9)
  // (367673671, il Teatro Palladio, è in civici.js)
  // Corpo basso davanti al condominio: bar con vetrate e terrazza (foto 4, 6)
  367671711: { terrace: true, h: 4.4, wall: '#e3e2dc', frame: '#4a4f55' },
  367671777: { terrace: true, h: 4.4, wall: '#e3e2dc', frame: '#4a4f55' },
  // Cartoleria con portico, piano alto arancio, scuri verdi (foto 8)
  // (367671103, la tabaccheria-cartoleria col portico, è in civici.js)
  367670030: { h: 9.8, floors: 3, ground: 'windows', wall: '#d9dacb', top: '#e3a467', trim: '#cfcab8', shutter: '#3e5c40', roof: 'hip', roofCol: '#94583f', winW: 1.0, winH: 1.5, spacing: 3.0 },
  // Casa gialla di via Monte Grappa con balconi (foto 7)
  367675309: { h: 9.6, floors: 3, ground: 'windows', wall: '#ddb04c', trim: '#cfa548', shutter: '#5c3f27', roof: 'hip', roofCol: '#8f5340', balconies: true, winW: 1.1, winH: 1.6, spacing: 3.2 },
};
export const DETAILED = new Set([DUOMO, CAMPANILE, ...Object.keys(SPECS).map(Number)]);

const FOUNTAIN = [-59.2, -12.4]; // centro della rotonda (dati: x est, y nord)

// ---------------------------------------------------------------- texture
function tex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function makeTex() {
  const plaster = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.random() * 0.06; g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(90,80,60,.05)'; g.fillRect(Math.random() * w, Math.random() * h * 0.4, 3, 60 + Math.random() * 120); }
  });
  const brick = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#8e8070'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 * 16; x < w; x += 32) {
      const c = 120 + Math.random() * 50;
      g.fillStyle = `rgb(${c + 40},${c * 0.62},${c * 0.45})`; g.fillRect(x + 1, y + 1, 30, 10);
    }
  }, [2, 3]);
  const slats = tex(64, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); }
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
  });
  const pebble = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const c = 150 + Math.random() * 90, r = 3 + Math.random() * 7;
      g.fillStyle = `rgb(${c},${c * 0.95},${c * 0.88})`;
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, r * 1.3, r, Math.random() * 3, 0, 7); g.fill();
    }
  }, [1, 1]);
  return { plaster, brick, slats, pebble };
}

// ---------------------------------------------------------------- kit di modellazione
export const TILE = { plaster: 3, brick: 1.6, pebble: 1.2 };

export class Kit {
  constructor() { this.parts = new Map(); this.base = new THREE.Matrix4(); }

  add(mat, geom, color, local) {
    let g = geom.index ? geom.toNonIndexed() : geom;
    if (local) g.applyMatrix4(local);
    g.applyMatrix4(this.base);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }

  // box allineato agli assi locali: x (lungo facciata), y (su), z (verso l'esterno)
  box(mat, color, x0, x1, y0, y1, z0, z1) {
    const sx = Math.abs(x1 - x0) || 0.01, sy = Math.abs(y1 - y0) || 0.01, sz = Math.abs(z1 - z0) || 0.01;
    const g = new THREE.BoxGeometry(sx, sy, sz);
    const tile = TILE[mat];
    if (tile) { // UV in metri: la texture si ripete invece di stirarsi
      const uv = g.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
      for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
        const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
      }
    }
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.add(mat, g, color);
  }

  // forma 2D (nel piano xy) estrusa lungo z
  prism(mat, color, pts, z0, z1) {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false });
    g.translate(0, 0, z0);
    this.add(mat, g, color);
  }

  // semidisco (arco pieno) nel piano xy, spessore lungo z
  halfDisk(mat, color, cx, cy, r, z0, z1, seg = 16) {
    const g = new THREE.CylinderGeometry(r, r, z1 - z0, seg, 1, false, Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2);
    g.translate(cx, cy, (z0 + z1) / 2);
    this.add(mat, g, color);
  }

  disk(mat, color, cx, cy, r, z0, z1, seg = 20) {
    const g = new THREE.CylinderGeometry(r, r, z1 - z0, seg);
    g.rotateX(Math.PI / 2);
    g.translate(cx, cy, (z0 + z1) / 2);
    this.add(mat, g, color);
  }

  // arco (toro) nel piano xy
  arc(mat, color, cx, cy, r, tube, z, angle = Math.PI, seg = 4, rad = 20) {
    const g = new THREE.TorusGeometry(r, tube, seg, rad, angle);
    g.translate(cx, cy, z);
    this.add(mat, g, color);
  }

  build(scene, mats) {
    for (const [key, list] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(list), mats[key]);
      m.castShadow = true; m.receiveShadow = true;
      E.bridge.bake(m, scene); // statico: convertito una volta e congelato
    }
  }
}

// Sistema di riferimento di una facciata: origine all'estremo sinistro (visto da fuori),
// x verso destra lungo il muro, z verso l'esterno.
export function facadeFrame(A, B, N) {
  const theta = Math.atan2(N[0], N[1]);
  const Ux = Math.cos(theta), Uz = -Math.sin(theta);
  const dot = (B[0] - A[0]) * Ux + (B[1] - A[1]) * Uz;
  const O = dot >= 0 ? A : B;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const M = new THREE.Matrix4().makeRotationY(theta).setPosition(O[0], 0, O[1]);
  return { M, len, O, U: [Ux, Uz], N };
}

export const W = (p) => [p[0], -p[1]]; // dati (x, nord) → mondo (x, z)

export function edgesOf(poly) {
  // poly in mondo; restituisce lati con normale esterna
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const A = poly[i], B = poly[(i + 1) % poly.length];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (len < 0.3) continue;
    const dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
    let N = [dz, -dx];
    const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
    if (Collision.pointInPoly(mx + N[0] * 0.2, mz + N[1] * 0.2, poly)) N = [-N[0], -N[1]];
    out.push({ A, B, N, len, mid: [mx, mz] });
  }
  return out;
}

// rettangolo orientato di area minima (in mondo)
export function obb(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const A = pts[i], B = pts[(i + 1) % pts.length];
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.5) continue;
    const ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of pts) {
      const a = p[0] * ux + p[1] * uz, b = -p[0] * uz + p[1] * ux;
      a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
    }
    const area = (a1 - a0) * (b1 - b0);
    if (!best || area < best.area) best = { area, ux, uz, a0, a1, b0, b1 };
  }
  let { ux, uz, a0, a1, b0, b1 } = best;
  let L = a1 - a0, Wd = b1 - b0;
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
  const cx = ca * ux - cb * uz, cz = ca * uz + cb * ux;
  if (Wd > L) { [L, Wd] = [Wd, L]; [ux, uz] = [-uz, ux]; }
  const theta = Math.atan2(-uz, ux); // rotY che porta x locale su (ux, uz)
  return { cx, cz, L, W: Wd, M: new THREE.Matrix4().makeRotationY(theta).setPosition(cx, 0, cz) };
}

// ---------------------------------------------------------------- tetti
export function hipRoof(kit, mat, color, ob, h, { eave = 0.7, pitch = 0.42, gable = false, gableMat, gableColor } = {}) {
  kit.base = ob.M;
  const L = ob.L / 2 + eave, Wh = ob.W / 2 + eave;
  const rh = Wh * pitch;
  const r = gable ? L : Math.max(0, L - Wh);
  const P = (x, y, z) => [x, y, z];
  const tris = [];
  const e = h - eave * pitch;
  // falde lunghe
  tris.push([P(-L, e, Wh), P(L, e, Wh), P(r, e + rh, 0)], [P(-L, e, Wh), P(r, e + rh, 0), P(-r, e + rh, 0)]);
  tris.push([P(L, e, -Wh), P(-L, e, -Wh), P(-r, e + rh, 0)], [P(L, e, -Wh), P(-r, e + rh, 0), P(r, e + rh, 0)]);
  const ends = [[P(L, e, Wh), P(L, e, -Wh), P(r, e + rh, 0)], [P(-L, e, -Wh), P(-L, e, Wh), P(-r, e + rh, 0)]];
  const mk = (list, uvf) => {
    const pos = [], uv = [];
    for (const t of list) for (const v of t) { pos.push(...v); uv.push(...uvf(v)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  kit.add(mat, mk(tris, (v) => [v[0] * 0.5, v[2] * 0.55]), color);
  if (gable) {
    // timpani: triangoli di muro sui lati corti, senza sporto
    const gl = ob.L / 2, gw = ob.W / 2, gh = gw * pitch;
    const gt = [[P(gl, h, gw), P(gl, h, -gw), P(gl, h + gh, 0)], [P(-gl, h, -gw), P(-gl, h, gw), P(-gl, h + gh, 0)]];
    kit.add(gableMat, mk(gt, (v) => [v[2] / 3, v[1] / 3]), gableColor);
  } else {
    kit.add(mat, mk(ends, (v) => [v[2] * 0.5, v[0] * 0.55]), color);
  }
  // gronda (canale) lungo i lati lunghi
  kit.box('dark', '#5a4a40', -L, L, e - 0.12, e, Wh, Wh + 0.12);
  kit.box('dark', '#5a4a40', -L, L, e - 0.12, e, -Wh - 0.12, -Wh);
}

export function mansardRoof(kit, color, ob, h, frameCol, mat = 'metal') {
  kit.base = ob.M;
  const L = ob.L / 2 + 0.2, Wh = ob.W / 2 + 0.2, inset = 1.3, mh = 2.6;
  const a = [[-L, Wh], [L, Wh], [L, -Wh], [-L, -Wh]];
  const b = [[-L + inset, Wh - inset], [L - inset, Wh - inset], [L - inset, -Wh + inset], [-L + inset, -Wh + inset]];
  const pos = [], uv = [];
  for (let i = 0; i < 4; i++) {
    const a0 = a[i], a1 = a[(i + 1) % 4], b0 = b[i], b1 = b[(i + 1) % 4];
    const q = [[a0[0], h, a0[1]], [a1[0], h, a1[1]], [b1[0], h + mh, b1[1]], [a0[0], h, a0[1]], [b1[0], h + mh, b1[1]], [b0[0], h + mh, b0[1]]];
    for (const v of q) { pos.push(...v); uv.push((v[0] + v[2]) * 0.5, v[1] * 0.6); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  kit.add(mat, g, color);
  kit.box('metal', '#b0b3b5', -L + inset, L - inset, h + mh - 0.05, h + mh + 0.15, -Wh + inset, Wh - inset);
  // abbaini trapezoidali sui lati lunghi
  for (let x = -L + 2.5; x < L - 2; x += 4.2) {
    for (const s of [1, -1]) {
      const z0 = s * (Wh - inset * 0.55);
      kit.base = ob.M;
      kit.box('metal', '#d8dadb', x - 0.8, x + 0.8, h + 0.7, h + 2.3, z0 - 0.5, z0 + 0.5);
      kit.box('glass', '#26313a', x - 0.6, x + 0.6, h + 0.85, h + 2.05, s > 0 ? z0 + 0.5 : z0 - 0.52, s > 0 ? z0 + 0.52 : z0 - 0.5);
      kit.box('matte', frameCol, x - 0.85, x + 0.85, h + 2.3, h + 2.45, z0 - 0.6, z0 + 0.6);
    }
  }
}

// ---------------------------------------------------------------- elementi di facciata
export function windowAt(kit, s, x, y, rand, opts = {}) {
  const w = opts.w ?? s.winW ?? 1.0, h = opts.h ?? s.winH ?? 1.5;
  const trim = s.trim || '#ddd', frame = s.frame || '#e9e6dc';
  const tw = s.surround ?? 0.14; // larghezza della cornice
  const lattice = opts.upper && s.lattice && rand() < s.lattice;
  if (lattice) kit.box('brick', '#d88a68', x - w / 2, x + w / 2, y, y + h, 0.0, 0.05); // gelosia in cotto
  else {
    kit.box('glass', '#1b2127', x - w / 2, x + w / 2, y, y + h, 0.0, 0.04);
    // telaio e croce
    kit.box('matte', frame, x - 0.03, x + 0.03, y, y + h, 0.04, 0.07);
    kit.box('matte', frame, x - w / 2, x + w / 2, y + h * 0.62, y + h * 0.62 + 0.05, 0.04, 0.07);
  }
  // cornice in pietra
  kit.box('matte', trim, x - w / 2 - tw, x - w / 2, y - 0.05, y + h + 0.12, 0, 0.07);
  kit.box('matte', trim, x + w / 2, x + w / 2 + tw, y - 0.05, y + h + 0.12, 0, 0.07);
  kit.box('matte', trim, x - w / 2 - tw, x + w / 2 + tw, y + h, y + h + 0.16, 0, 0.09);
  kit.box('matte', trim, x - w / 2 - tw - 0.06, x + w / 2 + tw + 0.06, y - 0.12, y, 0, 0.16); // davanzale
  if (opts.grate || (s.grates && opts.ground)) { // inferriata
    for (let k = -w / 2 + 0.12; k < w / 2; k += 0.14) kit.box('dark', '#2b2b2b', x + k - 0.015, x + k + 0.015, y, y + h, 0.1, 0.13);
    kit.box('dark', '#2b2b2b', x - w / 2, x + w / 2, y + h * 0.5, y + h * 0.5 + 0.03, 0.1, 0.13);
  }
  if (lattice) return;
  if (s.shutter && opts.shutters !== false) {
    if (s.shutterType === 'roller') {
      // tapparella abbassata in parte
      const f = rand() < 0.25 ? 1 : rand() < 0.5 ? 0.15 + rand() * 0.3 : 0.5 + rand() * 0.45;
      kit.box('slats', s.shutter, x - w / 2, x + w / 2, y + h * (1 - f), y + h, 0.035, 0.06);
    } else if (rand() < (s.closed || 0.15)) {
      kit.box('slats', s.shutter, x - w / 2, x, y, y + h, 0.07, 0.11);
      kit.box('slats', s.shutter, x, x + w / 2, y, y + h, 0.07, 0.11);
    } else {
      kit.box('slats', s.shutter, x - w - 0.16, x - w / 2 - 0.16, y, y + h, 0.03, 0.07);
      kit.box('slats', s.shutter, x + w / 2 + 0.16, x + w + 0.16, y, y + h, 0.03, 0.07);
    }
  }
}

// arco a tutto sesto come prisma (pennacchi pieni sopra l'apertura)
export function archBay(kit, mat, color, x0, x1, ySpring, yTop, z0, z1) {
  const r = (x1 - x0) / 2, cx = (x0 + x1) / 2;
  const pts = [[x0, yTop], [x0, ySpring]];
  for (let i = 1; i < 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push([cx + Math.cos(a) * r, ySpring + Math.sin(a) * r]); }
  pts.push([x1, ySpring], [x1, yTop]);
  kit.prism(mat, color, pts, z0, z1);
}

export function garageDoor(kit, color, x0, x1, h = 2.4) {
  kit.box('slats', color, x0, x1, 0, h, 0.0, 0.05);
  kit.box('matte', '#d9d6cf', x0 - 0.12, x0, 0, h + 0.12, 0, 0.08);
  kit.box('matte', '#d9d6cf', x1, x1 + 0.12, 0, h + 0.12, 0, 0.08);
  kit.box('matte', '#d9d6cf', x0 - 0.12, x1 + 0.12, h, h + 0.14, 0, 0.08);
}

export function railing(kit, x0, x1, y, z, h = 1.0, step = 0.13, col = '#2e2e2c') {
  for (let k = x0 + 0.05; k <= x1 - 0.04; k += step) kit.box('dark', col, k - 0.012, k + 0.012, y, y + h, z - 0.012, z + 0.012);
  kit.box('dark', col, x0, x1, y + h - 0.04, y + h + 0.02, z - 0.03, z + 0.03);
  kit.box('dark', col, x0, x1, y + 0.08, y + 0.11, z - 0.02, z + 0.02);
}

export function shopFront(kit, s, x0, x1, h, rand, withSign) {
  const fr = s.frame || '#3f4448';
  kit.box('glass', '#20272d', x0 + 0.15, x1 - 0.15, 0.25, h - 0.6, 0.0, 0.05);
  kit.box('matte', fr, x0 + 0.1, x1 - 0.1, h - 0.65, h - 0.55, 0.0, 0.09);
  kit.box('matte', fr, x0 + 0.1, x0 + 0.2, 0.2, h - 0.55, 0.0, 0.09);
  kit.box('matte', fr, x1 - 0.2, x1 - 0.1, 0.2, h - 0.55, 0.0, 0.09);
  kit.box('matte', fr, (x0 + x1) / 2 - 0.04, (x0 + x1) / 2 + 0.04, 0.2, h - 0.6, 0.0, 0.08);
  kit.box('matte', '#8d877a', x0, x1, 0, 0.25, 0, 0.1);
  if (withSign) {
    // insegna generica, senza nomi
    const cols = ['#2f5d8a', '#8a2f2f', '#2f6a45', '#c9b45a', '#3d3d3d', '#a65d2a'];
    kit.box('matte', cols[Math.floor(rand() * cols.length)], x0 + 0.4, x1 - 0.4, h - 0.5, h - 0.1, 0.0, 0.12);
    if (rand() < 0.5) { // tenda da sole
      const g = new THREE.BoxGeometry(x1 - x0 - 0.4, 0.06, 1.3);
      g.rotateX(0.35); g.translate((x0 + x1) / 2, h - 0.85, 0.65);
      kit.add('matte', g, ['#7a2e2a', '#e9e2d0', '#4c5a3c'][Math.floor(rand() * 3)]);
    }
  }
}

export function statue(kit, x, y, z, s = 1) {
  const st = '#e9e5db';
  const add = (g) => { g.scale(s, s, s); g.translate(x, y, z); kit.add('matte', g, st); };
  add(new THREE.BoxGeometry(0.8, 0.7, 0.8).translate(0, 0.35, 0));
  add(new THREE.CylinderGeometry(0.2, 0.33, 1.35, 10).translate(0, 1.37, 0));
  add(new THREE.SphereGeometry(0.15, 10, 8).translate(0, 2.17, 0));
  add(new THREE.CylinderGeometry(0.07, 0.06, 0.75, 6).rotateZ(0.9).translate(0.32, 1.75, 0.05));
  add(new THREE.CylinderGeometry(0.07, 0.06, 0.65, 6).rotateZ(-0.25).translate(-0.27, 1.45, 0.05));
}

// ---------------------------------------------------------------- palazzo generico da specifica
export function palazzo(kit, ctx, bd, s) {
  const poly = bd.poly.map(W);
  const rand = mulberry(bd.id);
  const edges = edgesOf(poly);
  const groundH = s.groundH ?? (s.ground === 'shops' || s.ground === 'portico' || s.ground === 'showroom' ? 3.8 : s.floors === 1 ? s.h : 3.0);
  const floorH = s.floorH ?? (s.floors > 1 ? (s.h - groundH - 0.6) / (s.floors - 1) : 3);
  const spacing = s.spacing ?? 3.0;
  // lato "principale" (verso la strada più vicina) per porta e balcone
  let mainEdge = null, mainScore = Infinity;
  for (const e of edges) {
    e.blind = ctx.isBlind(e, bd);
    e.road = ctx.roadDist(e.mid[0] + e.N[0] * 3, e.mid[1] + e.N[1] * 3);
    const score = s.mainDir ? -(e.N[0] * s.mainDir[0] - e.N[1] * s.mainDir[1]) : e.road - e.len * 0.15; // mainDir in dati (x est, y nord)
    if (!e.blind && e.len > 4 && score < mainScore) { mainScore = score; mainEdge = e; }
  }
  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    const L = F.len;
    const isMain = e === mainEdge;
    const portico = s.ground === 'portico' && !e.blind && (e.road < 9 || isMain) && L > 4;
    const wallY0 = portico ? groundH : 0;
    // muro
    kit.box('plaster', s.wall, 0, L, wallY0, s.h, -0.3, 0);
    if (s.top) kit.box('plaster', s.top, 0, L, groundH + floorH * (s.floors - 2) + 0.3, s.h, -0.29, 0.01);
    if (s.rustic && !portico) {
      // zoccolo bugnato
      kit.box('plaster', s.rustic, 0, L, 0, groundH, -0.29, 0.06);
      for (let y = 0.45; y < groundH - 0.2; y += 0.45) kit.box('dark', '#8d8c88', 0, L, y - 0.025, y + 0.025, 0.06, 0.065);
    } else if (s.plinth && !portico) kit.box('matte', s.plinth, 0, L, 0, 0.6, 0, 0.05);
    // cornicione sotto la gronda
    kit.box('matte', s.trim || s.wall, -0.05, L + 0.05, s.h - 0.35, s.h, 0, 0.25);
    // fascia marcapiano
    if (!s.ribbon && !s.noBand) kit.box('matte', s.trim || s.wall, 0, L, groundH - 0.05, groundH + 0.12, 0, 0.08);
    if (s.pebbleBase) kit.box('pebble', '#ffffff', 0, L, 0, s.pebbleBase, -0.29, 0.06);
    if (s.blank) { if (s.decorate && e === mainEdge) { kit.base = F.M; s.decorate(kit, { L, F, groundH, floorH, n: 1, m0: L / 2, spacing, rand, ctx, e }); } continue; }
    if (e.blind || L < 2.2) continue;

    if (s.ribbon) { ribbonFacade(kit, s, L, groundH, floorH, rand, e.road < 12); continue; }

    // pluviali agli spigoli
    if (s.downpipes !== false && L > 5) for (const px of [0.25, L - 0.25]) kit.box('dark', '#6b5a4c', px - 0.05, px + 0.05, 0, s.h - 0.3, 0.05, 0.15);

    // piani superiori
    const n = Math.max(1, Math.floor((L - 1.0) / spacing));
    const m0 = (L - (n - 1) * spacing) / 2;
    for (let f = 1; f < s.floors; f++) {
      const y = groundH + (f - 1) * floorH + 0.95;
      for (let i = 0; i < n; i++) {
        if (s.skip && rand() < s.skip) continue;
        windowAt(kit, s, m0 + i * spacing, y, rand, { upper: true });
      }
    }
    // condizionatori
    if (s.ac && rand() < s.ac && s.floors > 1) {
      const ax = m0 + (n > 1 ? spacing / 2 : 1.2), ay = groundH + floorH * 0.5;
      kit.box('matte', '#e6e6e2', ax - 0.4, ax + 0.4, ay, ay + 0.55, 0, 0.3);
      kit.box('dark', '#555', ax - 0.15, ax + 0.15, ay + 0.12, ay + 0.42, 0.3, 0.31);
    }
    // balcone lungo su tutta la facciata
    if (s.longBalcony && isMain) {
      for (const f of s.longBalcony) {
        const by = groundH + (f - 1) * floorH + 0.1;
        kit.box('matte', s.trim || '#ddd', -0.2, L + 0.2, by - 0.18, by, 0, s.balconyDepth ?? 1.2);
        railing(kit, -0.15, L + 0.15, by, (s.balconyDepth ?? 1.2) - 0.06, 1.0, s.railStep ?? 0.13, s.railCol);
        for (const sx of [-0.15, L + 0.15]) for (let k = 0.1; k < (s.balconyDepth ?? 1.2); k += 0.15) kit.box('dark', s.railCol || '#2e2e2c', sx - 0.012, sx + 0.012, by, by + 1.0, k - 0.012, k + 0.012);
      }
    }
    // balcone centrale sul lato principale (primo piano)
    if ((s.balcony && isMain) || (s.balconies && e.len > 6 && e.road < 15)) {
      const list = s.balcony ? [m0 + Math.floor(n / 2) * spacing] : Array.from({ length: n }, (_, i) => m0 + i * spacing).filter((_, i) => i % 2 === 0);
      for (const bx of list) {
        for (let f = 1; f < (s.balcony ? 2 : s.floors); f++) {
          const by = groundH + (f - 1) * floorH + 0.25;
          kit.box('matte', s.trim, bx - 1.1, bx + 1.1, by, by + 0.15, 0, 0.9);
          for (let k = -1.0; k <= 1.01; k += 0.18) kit.box('dark', '#3a3a38', bx + k - 0.02, bx + k + 0.02, by + 0.15, by + 1.1, 0.84, 0.88);
          kit.box('dark', '#3a3a38', bx - 1.05, bx + 1.05, by + 1.05, by + 1.12, 0.8, 0.92);
          if (s.balconies) kit.box('matte', '#c94f6d', bx - 0.9, bx + 0.9, by + 0.9, by + 1.15, 0.92, 1.05); // fiori
        }
      }
    }
    // stendardi (rosso e bianco) appesi al primo piano
    if (s.banners && isMain) {
      for (const k of [n - 3, n - 2]) {
        if (k < 0) continue;
        const bx = m0 + k * spacing;
        const by = groundH + floorH * 1 + 0.2;
        kit.box('matte', '#b3262a', bx - 0.35, bx + 0.35, by - 1.8, by, 0.1, 0.13);
        kit.box('matte', '#f2efe8', bx - 0.12, bx + 0.12, by - 1.8, by, 0.13, 0.14);
        kit.box('dark', '#333', bx - 0.45, bx + 0.45, by - 0.04, by + 0.04, 0.1, 0.16);
      }
    }
    if (s.floors === 1 && !portico) { /* solo piano terra: gestito sotto */ }
    // piano terra
    if (portico) {
      // muro arretrato con vetrine, soffitto e pilastri
      const depth = s.porticoDepth ?? 2.6;
      kit.box('plaster', s.wall, 0, L, 0, groundH, -depth - 0.3, -depth);
      const np = Math.max(1, Math.round(L / (s.bay ?? 3.6)));
      const step = L / np;
      for (let i = 0; i < np; i++) {
        kit.base = new THREE.Matrix4().multiplyMatrices(F.M, new THREE.Matrix4().makeTranslation(0, 0, -depth));
        if (s.porticoPlain) {
          const cx = (i + 0.5) * step;
          if (i === Math.floor(np / 2)) { kit.box('matte', s.door || '#5a3a24', cx - 0.6, cx + 0.6, 0, 2.4, 0, 0.06); kit.box('matte', s.trim, cx - 0.75, cx + 0.75, 2.4, 2.55, 0, 0.1); }
          else windowAt(kit, s, cx, 0.95, rand, { h: 1.4, ground: true });
        } else shopFront(kit, s, i * step + 0.3, (i + 1) * step - 0.3, groundH - 0.4, rand, !s.noShopSigns);
      }
      kit.base = F.M;
      kit.box('plaster', s.trim || s.wall, 0, L, groundH - 0.45, groundH, -depth, 0);
      for (let i = 0; i <= np; i++) {
        const px = Math.min(L - 0.35, Math.max(0.35, i * step));
        kit.box('plaster', s.wall, px - 0.35, px + 0.35, 0, groundH - 0.45, -0.7, 0);
        if (!s.arches) kit.box('matte', s.trim || s.wall, px - 0.42, px + 0.42, groundH - 0.75, groundH - 0.45, -0.77, 0.07);
      }
      if (s.arches) {
        for (let i = 0; i < np; i++) {
          const x0 = Math.max(0.7, i * step + 0.35), x1 = Math.min(L - 0.7, (i + 1) * step - 0.35);
          const r = (x1 - x0) / 2;
          archBay(kit, 'plaster', s.wall, x0, x1, groundH - 0.45 - r - 0.15, groundH - 0.44, -0.7, 0);
        }
      }
    } else if (s.ground === 'shops' && (e.road < 14 || isMain)) {
      const nb = Math.max(1, Math.floor(L / 4.2));
      const step = L / nb;
      for (let i = 0; i < nb; i++) shopFront(kit, s, i * step + 0.25, (i + 1) * step - 0.25, groundH - 0.1, rand, !s.noShopSigns);
    } else if (s.ground === 'showroom' && isMain) {
      const nb = Math.max(1, Math.floor(L / 3.2));
      const step = L / nb;
      for (let i = 0; i < nb; i++) shopFront(kit, s, i * step + 0.15, (i + 1) * step - 0.15, groundH - 0.2, rand, false);
    } else if (s.ground === 'garage' && (isMain || e.road < 10)) {
      const ng = Math.max(1, Math.min(s.garages ?? 9, Math.floor((L - 1.6) / 3.1)));
      const used = ng * 3.1;
      let x = (L - used - 1.4) / 2;
      for (let i = 0; i < ng; i++) { garageDoor(kit, s.garage || '#3f6b52', x + 0.25, x + 2.85); x += 3.1; }
      if (L - used > 2.2) { // portoncino
        kit.box('matte', s.door || '#5a3a24', x + 0.3, x + 1.3, 0, 2.3, 0, 0.06);
        kit.box('matte', s.trim, x + 0.18, x + 1.42, 2.3, 2.45, 0, 0.1);
      }
    } else {
      const door = isMain ? m0 + Math.floor(n / 2) * spacing : null;
      for (let i = 0; i < n; i++) {
        const x = m0 + i * spacing;
        if (door !== null && Math.abs(x - door) < 0.1) {
          kit.box('matte', s.door || '#5a3a24', x - 0.75, x + 0.75, 0, 2.5, 0, 0.06);
          if (s.archDoor) archBay(kit, 'matte', s.trim, x - 0.95, x + 0.95, 2.5, 3.6, 0, 0.12);
          else kit.box('matte', s.trim, x - 0.95, x + 0.95, 2.5, 2.75, 0, 0.12);
          kit.box('matte', s.trim, x - 0.95, x - 0.75, 0, 2.5, 0, 0.1);
          kit.box('matte', s.trim, x + 0.75, x + 0.95, 0, 2.5, 0, 0.1);
        } else if (s.floors > 1 || s.h > 3.5) windowAt(kit, s, x, 0.95, rand, { h: Math.min(s.winH ?? 1.5, groundH - 1.4), ground: true });
      }
    }
    if (s.decorate && isMain) { kit.base = F.M; s.decorate(kit, { L, F, groundH, floorH, n, m0, spacing, rand, ctx, e }); }
  }
  // tetto
  const yRoof = s.h;
  if (s.roof === 'mansard') mansardRoof(kit, s.roofCol, obb(poly), yRoof, s.frame);
  else if (s.roof === 'flat') { kit.base = new THREE.Matrix4(); flatCap(kit, 'matte', '#b8b2a8', poly, yRoof + 0.02); }
  else {
    const parts = s.roofParts ? s.roofParts.map((q) => q.map(W)) : [poly];
    for (const part of parts) {
      const ob = obb(part);
      hipRoof(kit, 'roof', s.roofCol, ob, yRoof, { pitch: s.pitch ?? 0.45, eave: s.eave ?? 0.7, gable: s.roof === 'gable', gableMat: 'plaster', gableColor: s.wall });
      // comignoli
      const nc = s.chimneys ?? (ob.L > 7 ? 1 + Math.floor(rand() * 2) : 0);
      for (let i = 0; i < nc; i++) {
        kit.base = ob.M;
        const cx = (rand() - 0.5) * ob.L * 0.6, cz = (rand() - 0.5) * ob.W * 0.3;
        const ch = yRoof + ob.W / 2 * (s.pitch ?? 0.45) + 0.4;
        kit.box('plaster', s.wall, cx - 0.3, cx + 0.3, yRoof, ch + 0.6, cz - 0.3, cz + 0.3);
        kit.box('roof', s.roofCol, cx - 0.42, cx + 0.42, ch + 0.6, ch + 0.75, cz - 0.42, cz + 0.42);
      }
    }
  }
  kit.base = new THREE.Matrix4();
  // copertura piana di sicurezza sotto il tetto (chiude i buchi su piante irregolari)
  flatCap(kit, 'dark', '#4a3f38', poly, yRoof - 0.05);
  return { mainEdge };
}

function ribbonFacade(kit, s, L, groundH, floorH, rand, street) {
  const fr = s.frame || '#5b6570';
  // piano terra: vetrine con pilastri grigio-azzurri e pensilina
  const nb = Math.max(1, Math.floor(L / 4.5));
  const step = L / nb;
  for (let i = 0; i < nb; i++) shopFront(kit, s, i * step + 0.3, (i + 1) * step - 0.3, groundH - 0.2, rand, street);
  for (let i = 0; i <= nb; i++) kit.box('matte', s.band, i * step - 0.25, i * step + 0.25, 0, groundH, 0, 0.18);
  if (street) kit.box('matte', '#d6d6d2', -0.2, L + 0.2, groundH - 0.05, groundH + 0.2, 0, 2.2);
  // piani: parapetto chiaro con fascia azzurra + nastro di finestre
  for (let f = 0; f < s.floors - 1; f++) {
    const y = groundH + f * floorH;
    kit.box('matte', '#ecebe6', -0.05, L + 0.05, y, y + 0.95, 0, 0.12);
    kit.box('matte', s.band, -0.05, L + 0.05, y + 0.35, y + 0.6, 0.12, 0.15);
    kit.box('glass', '#2a3540', 0, L, y + 0.95, y + floorH - 0.15, -0.05, 0.0);
    for (let x = 0; x <= L; x += 1.45) kit.box('matte', fr, x - 0.04, x + 0.04, y + 0.95, y + floorH - 0.15, 0, 0.05);
    // tende interne chiare in alcune finestre
    for (let x = 0.05; x < L - 1.4; x += 1.45) {
      if (rand() < 0.35) kit.box('matte', ['#e8e2d0', '#d9d2c0', '#c9b9a0'][Math.floor(rand() * 3)], x + 0.06, x + 1.36, y + 1.0, y + floorH - 0.2, -0.04, -0.01);
    }
    kit.box('matte', '#f1f0ec', -0.05, L + 0.05, y + floorH - 0.15, y + floorH, 0, 0.18);
  }
}

export function flatCap(kit, mat, color, polyW, y) {
  const shape = new THREE.Shape(polyW.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  kit.add(mat, g, color);
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- portico e corpo basso
function arcade(kit, ctx, bd, s) {
  const poly = bd.poly.map(W);
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    kit.box('plaster', s.wall, 0, F.len, s.h - 0.6, s.h, -0.3, 0);
    if (e.len > 6 && !ctx.isBlind(e, bd)) {
      const np = Math.max(1, Math.round(F.len / 3.6));
      for (let i = 0; i <= np; i++) {
        const px = Math.min(F.len - 0.35, Math.max(0.35, (i * F.len) / np));
        kit.box('plaster', s.wall, px - 0.35, px + 0.35, 0, s.h - 0.6, -0.7, 0);
      }
    }
  }
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'dark', '#6b5a50', poly, s.h);
  flatCap(kit, 'plaster', '#e7e2d8', poly, s.h - 0.62);
}

function terrace(kit, ctx, bd, s) {
  const poly = bd.poly.map(W);
  const rand = mulberry(bd.id);
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    const L = F.len;
    if (ctx.isBlind(e, bd)) { kit.box('plaster', s.wall, 0, L, 0, s.h, -0.3, 0); continue; }
    // vetrata del bar
    const nb = Math.max(1, Math.floor(L / 3));
    for (let i = 0; i < nb; i++) shopFront(kit, s, (i * L) / nb + 0.1, ((i + 1) * L) / nb - 0.1, s.h - 0.6, rand, false);
    kit.box('matte', '#efeeea', -0.1, L + 0.1, s.h - 0.7, s.h, -0.2, 0.15);
    // parapetto in vetro e ringhiera della terrazza
    kit.box('glass', '#6d7f8c', 0, L, s.h, s.h + 1.05, -0.05, 0.0);
    kit.box('dark', '#4a4f55', -0.05, L + 0.05, s.h + 1.0, s.h + 1.08, -0.08, 0.04);
    for (let x = 0; x <= L; x += 1.6) kit.box('dark', '#4a4f55', x - 0.03, x + 0.03, s.h, s.h + 1.05, -0.06, 0.0);
  }
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'matte', '#bdb7ad', poly, s.h + 0.01);
  flatCap(kit, 'plaster', '#e7e5e0', poly, s.h - 0.7);
}

// ---------------------------------------------------------------- Duomo
function duomo(kit, ctx, bd) {
  const poly = bd.poly.map(W);
  const edges = edgesOf(poly);
  // facciata: il lato lungo rivolto verso la rotonda
  const toPiazza = [FOUNTAIN[0] - 18, -(FOUNTAIN[1]) - (-5)];
  const tl = Math.hypot(...toPiazza);
  let fe = null, best = -Infinity;
  for (const e of edges) {
    if (e.len < 15) continue;
    const d = (e.N[0] * toPiazza[0] + e.N[1] * toPiazza[1]) / tl;
    if (d > best) { best = d; fe = e; }
  }
  const STONE = '#efebe2', TRIM = '#e2ddd0', SHADE = '#d9d3c5';
  const H = 13.5;
  // fianchi: muri con lesene e finestroni ad arco
  const OCHRE = '#dcb07a', OTRIM = '#eee6d6', OSHADE = '#c9bba2';
  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    const north = e !== fe && e.N[1] < -0.2; // fianchi verso via Marconi: intonaco ocra
    kit.box('plaster', north ? OCHRE : STONE, 0, F.len, 0, H, -0.4, 0);
    kit.box('matte', north ? OTRIM : TRIM, -0.05, F.len + 0.05, H - 0.8, H, 0, 0.35);
    kit.box('matte', north ? OSHADE : SHADE, 0, F.len, 0, 0.8, 0, 0.12);
    if (north && e.N[1] < -0.7) { duomoNorth(kit, F, H, e.len > 15 ? 'nave' : 'annex', { OCHRE, OTRIM, OSHADE }); continue; }
    if (e === fe || e.len < 5 || ctx.isBlind(e, bd)) continue;
    const n = Math.floor(e.len / 5.5);
    for (let i = 0; i <= n; i++) kit.box('matte', TRIM, (i * e.len) / Math.max(1, n) - 0.4, (i * e.len) / Math.max(1, n) + 0.4, 0.8, H - 0.8, 0, 0.2);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * e.len) / n;
      kit.box('glass', '#232a30', x - 0.75, x + 0.75, 6.5, 10.2, 0, 0.04);
      kit.halfDisk('glass', '#232a30', x, 10.2, 0.75, 0, 0.04);
      kit.arc('matte', TRIM, x, 10.2, 0.88, 0.13, 0.06);
    }
  }
  // porta laterale sul fianco sud, con gradini (foto di via Chiesa)
  let se = null;
  for (const e of edges) if (e !== fe && e.len > 15 && e.N[1] > 0.7 && (!se || e.len > se.len)) se = e;
  if (se) {
    const F = facadeFrame(se.A, se.B, se.N);
    kit.base = F.M;
    const x = F.len * 0.38;
    kit.box('matte', TRIM, x - 1.5, x + 1.5, 0.8, 5.6, 0, 0.3);
    kit.box('matte', '#6a4a2c', x - 0.9, x + 0.9, 0.8, 4.4, 0.3, 0.34);
    kit.prism('matte', TRIM, [[x - 1.8, 5.6], [x + 1.8, 5.6], [x, 6.6]], 0, 0.4);
    for (let i = 0; i < 4; i++) kit.box('matte', '#cfc9bc', x - 1.6 - (3 - i) * 0.1, x + 1.6 + (3 - i) * 0.1, i * 0.2, i * 0.2 + 0.2, 0, 1.2 - i * 0.3);
  }
  kit.base = new THREE.Matrix4();
  // tetto a capanna sulla navata (asse perpendicolare alla facciata)
  const Ff = facadeFrame(fe.A, fe.B, fe.N);
  const depth = 34, Wf = Ff.len;
  const navM = Ff.M.clone().multiply(new THREE.Matrix4().makeTranslation(Wf / 2, 0, -depth / 2 - 0.4)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  hipRoof(kit, 'roof', '#7e6a5c', { M: navM, L: depth, W: Wf - 1 }, H, { eave: 0.4, pitch: 0.42, gable: true, gableMat: 'plaster', gableColor: STONE });
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'dark', '#5d5650', poly, H - 0.05);
  duomoDome(kit, 27.5, 8.5, H);

  // ---- facciata neoclassica a due ordini
  kit.base = Ff.M;
  const L = Wf, c = L / 2, cw = 4.5; // semilarghezza del corpo centrale
  // ordine inferiore
  kit.box('plaster', STONE, -0.3, L + 0.3, 0, H, 0, 0.45);
  kit.box('plaster', STONE, c - cw, c + cw, 0, H, 0.45, 0.75);
  kit.box('matte', SHADE, -0.5, L + 0.5, 0, 1.0, 0, 0.75);
  kit.box('matte', SHADE, c - cw - 0.2, c + cw + 0.2, 0, 1.0, 0.75, 1.0);
  const pil = (x, z0, y1 = 12.0) => {
    kit.box('matte', TRIM, x - 0.45, x + 0.45, 1.0, y1, z0, z0 + 0.32);
    kit.box('matte', TRIM, x - 0.6, x + 0.6, y1, y1 + 0.55, z0, z0 + 0.45); // capitello
    kit.box('matte', SHADE, x - 0.6, x + 0.6, 1.0, 1.5, z0, z0 + 0.45); // base
  };
  for (const x of [0.2, c - cw - 1.2, L - c + cw + 1.2, L - 0.2]) pil(x, 0.45);
  for (const x of [c - cw + 0.5, c + cw - 0.5]) pil(x, 0.75);
  // trabeazione e cornicione
  kit.box('matte', TRIM, -0.5, L + 0.5, 12.5, 13.2, 0, 1.05);
  kit.box('matte', TRIM, -0.7, L + 0.7, 13.2, 13.7, 0, 1.35);
  kit.box('matte', TRIM, c - cw - 0.3, c + cw + 0.3, 12.5, 13.7, 1.0, 1.6);
  // portale centrale con timpano e croce
  kit.box('matte', SHADE, c - 1.75, c + 1.75, 1.0, 6.2, 0.75, 1.05);
  kit.box('matte', '#4a3324', c - 1.25, c + 1.25, 1.0, 5.6, 1.05, 1.1);
  kit.box('matte', '#f4f1ea', c - 1.25, c + 1.25, 5.0, 5.6, 1.1, 1.12); // pannello chiaro sopra la porta
  kit.prism('matte', TRIM, [[c - 2.1, 6.2], [c + 2.1, 6.2], [c, 7.5]], 0.75, 1.3);
  kit.box('matte', TRIM, c - 0.06, c + 0.06, 7.4, 8.6, 1.0, 1.15);
  kit.box('matte', TRIM, c - 0.35, c + 0.35, 8.1, 8.22, 1.0, 1.15);
  // portali laterali con frontone curvo, oculi ottagonali sopra
  for (const x of [(c - cw - 1.2) / 2 + 0.1, L - (c - cw - 1.2) / 2 - 0.1]) {
    kit.box('matte', SHADE, x - 1.15, x + 1.15, 1.0, 5.0, 0.45, 0.7);
    kit.box('matte', '#4e3626', x - 0.8, x + 0.8, 1.0, 4.6, 0.7, 0.74);
    kit.halfDisk('matte', TRIM, x, 5.0, 1.3, 0.45, 0.95);
    kit.box('matte', '#f4f1ea', x - 0.7, x + 0.7, 4.1, 4.5, 0.74, 0.76);
    kit.arc('matte', TRIM, x, 8.8, 0.8, 0.2, 0.6, Math.PI * 2, 4, 8);
    kit.disk('glass', '#1d2226', x, 8.8, 0.75, 0.45, 0.55, 8);
    for (const k of [-0.4, 0, 0.4]) kit.box('dark', '#3a3a3a', x + k - 0.03, x + k + 0.03, 8.1, 9.5, 0.55, 0.6);
  }
  // ordine superiore: attico centrale con lesene, lapide e frontone curvo con lunetta
  kit.box('plaster', STONE, c - cw, c + cw, H, 19.4, 0.2, 0.85);
  for (const x of [c - cw + 0.4, c - 1.9, c + 1.9, c + cw - 0.4]) {
    kit.box('matte', TRIM, x - 0.38, x + 0.38, H, 18.7, 0.85, 1.1);
    kit.box('matte', TRIM, x - 0.5, x + 0.5, 18.7, 19.1, 0.85, 1.2);
  }
  kit.box('matte', TRIM, c - cw - 0.4, c + cw + 0.4, 19.1, 19.7, 0.1, 1.35);
  kit.box('matte', '#e4d6ac', c - 1.1, c + 1.1, 15.2, 16.9, 0.85, 1.0);
  kit.box('matte', '#cdbd8f', c - 1.2, c + 1.2, 15.1, 15.2, 0.85, 1.02);
  for (const ly of [15.6, 16.0, 16.4]) kit.box('dark', '#7a6a4a', c - 0.7, c + 0.7, ly, ly + 0.07, 1.0, 1.02);
  kit.halfDisk('plaster', STONE, c, 19.7, cw - 0.1, 0.2, 0.8, 24);
  kit.arc('matte', TRIM, c, 19.7, cw, 0.32, 0.9, Math.PI, 6, 24);
  kit.halfDisk('matte', '#f6f3ec', c, 19.9, 2.3, 0.8, 0.95, 20);
  for (let i = 1; i < 10; i++) { // raggi della lunetta a ventaglio
    const a = (i / 10) * Math.PI;
    const g = new THREE.BoxGeometry(2.2, 0.06, 0.06);
    g.translate(1.1, 0, 0); g.rotateZ(a); g.translate(c, 19.9, 0.98);
    kit.add('matte', g, SHADE);
  }
  kit.arc('matte', TRIM, c, 19.9, 2.35, 0.12, 0.98, Math.PI, 4, 20);
  // ali laterali: attico basso e volute verso il corpo centrale
  for (const [x0, x1, sgn] of [[-0.4, c - cw, 1], [c + cw, L + 0.4, -1]]) {
    kit.box('plaster', STONE, x0, x1, H, 15.0, 0, 0.9);
    kit.box('matte', TRIM, x0 - 0.1, x1 + 0.1, 15.0, 15.3, 0, 1.0);
    const xi = sgn > 0 ? x1 : x0;
    kit.prism('plaster', STONE, sgn > 0 ? [[xi - 2.6, 15.3], [xi, 15.3], [xi, 18.4]] : [[xi + 2.6, 15.3], [xi, 15.3], [xi, 18.4]], 0.25, 0.75);
  }
  // statue: angoli, sopra il cornicione superiore e in cima al frontone
  statue(kit, 0.2, 15.3, 0.5, 1.0);
  statue(kit, L - 0.2, 15.3, 0.5, 1.0);
  statue(kit, c - cw + 0.1, 19.7, 0.6, 0.95);
  statue(kit, c + cw - 0.1, 19.7, 0.6, 0.95);
  statue(kit, c, 19.7 + cw + 0.2, 0.5, 1.05);
  kit.base = new THREE.Matrix4();

  // porta del Duomo per la trama: davanti al portale centrale
  const cx = Ff.O[0] + Ff.U[0] * c, cz = Ff.O[1] + Ff.U[1] * c;
  return {
    door: { pos: new THREE.Vector3(cx + fe.N[0] * 2.4, 0, cz + fe.N[1] * 2.4), wall: new THREE.Vector3(cx, 0, cz), normal: new THREE.Vector3(fe.N[0], 0, fe.N[1]) },
  };
}

// fianco nord del Duomo su via Marconi (foto): lesene, finestre ad arco con cornice in pietra,
// portale laterale, oculi ovali in alto e abbaini sul tetto; il corpo basso verso est ha cinque finestre ad arco
function duomoNorth(kit, F, H, part, { OCHRE, OTRIM, OSHADE }) {
  const L = F.len;
  const archWin = (x, y0, y1, w, frame = true) => {
    kit.box('glass', '#1f262c', x - w / 2, x + w / 2, y0, y1, 0, 0.04);
    kit.halfDisk('glass', '#1f262c', x, y1, w / 2, 0, 0.04, 14);
    for (let k = -w / 2 + 0.2; k < w / 2; k += 0.2) kit.box('dark', '#2a2a2a', x + k - 0.012, x + k + 0.012, y0, y1 + w / 2 - 0.05, 0.05, 0.08);
    if (!frame) return;
    kit.box('matte', OTRIM, x - w / 2 - 0.18, x - w / 2, y0 - 0.1, y1, 0, 0.12);
    kit.box('matte', OTRIM, x + w / 2, x + w / 2 + 0.18, y0 - 0.1, y1, 0, 0.12);
    kit.arc('matte', OTRIM, x, y1, w / 2 + 0.09, 0.1, 0.06, Math.PI, 4, 16);
    kit.box('matte', OTRIM, x - w / 2 - 0.3, x + w / 2 + 0.3, y0 - 0.22, y0 - 0.08, 0, 0.18);
  };
  const oculus = (x, y, rx = 0.95, ry = 0.7) => {
    const g = new THREE.TorusGeometry(1, 0.16, 5, 22); g.scale(rx, ry, 1); g.translate(x, y, 0.06); kit.add('matte', g, OTRIM);
    const d = new THREE.CylinderGeometry(1, 1, 0.05, 22); d.rotateX(Math.PI / 2); d.scale(rx * 0.95, ry * 0.95, 1); d.translate(x, y, 0.02); kit.add('glass', d, '#3c464e');
  };
  if (part === 'nave') {
    const usable = L - 6.6; // il campanile copre l'estremità ovest
    const xs = [usable * 0.17, usable * 0.5, usable * 0.83];
    for (const x of [0.35, usable * 0.335, usable * 0.665, usable]) kit.box('plaster', OCHRE, x - 0.4, x + 0.4, 0.8, H - 0.8, 0, 0.18);
    // fascia marcapiano e zoccolo grigio
    kit.box('matte', OTRIM, 0, usable + 0.4, 7.0, 7.25, 0, 0.16);
    archWin(xs[0], 1.6, 4.6, 1.3); archWin(xs[2], 1.6, 4.6, 1.3);
    // portale laterale con cornice in pietra ad arco
    const x = xs[1];
    kit.box('matte', '#5a3f2a', x - 1.0, x + 1.0, 0.8, 4.3, 0.02, 0.06);
    for (let k = -0.9; k <= 0.9; k += 0.3) kit.box('dark', '#4a3322', x + k - 0.02, x + k + 0.02, 0.8, 4.3, 0.06, 0.08);
    kit.halfDisk('plaster', OCHRE, x, 4.3, 1.0, 0, 0.05, 16);
    kit.box('matte', '#ece6d8', x - 1.35, x - 1.0, 0.8, 4.3, 0, 0.22);
    kit.box('matte', '#ece6d8', x + 1.0, x + 1.35, 0.8, 4.3, 0, 0.22);
    kit.arc('matte', '#ece6d8', x, 4.3, 1.18, 0.18, 0.1, Math.PI, 5, 18);
    kit.box('matte', '#d8d1c2', x - 1.5, x + 1.5, 0.8, 0.95, 0, 0.6); // soglia
    for (const xo of xs) oculus(xo, 10.0);
    // abbaini in legno sul tetto
    for (const xo of [usable * 0.33, usable * 0.72]) {
      kit.box('matte', '#7a5a3c', xo - 0.7, xo + 0.7, H, H + 1.1, -1.2, 0.2);
      kit.box('dark', '#3a2a1e', xo - 0.5, xo + 0.5, H + 0.15, H + 0.95, 0.2, 0.24);
      const g = new THREE.BufferGeometry(); // tettuccio a capanna
      g.setAttribute('position', new THREE.Float32BufferAttribute([xo - 0.85, H + 1.1, 0.35, xo + 0.85, H + 1.1, 0.35, xo, H + 1.7, 0.35, xo - 0.85, H + 1.1, -1.3, xo, H + 1.7, -1.3, xo + 0.85, H + 1.1, -1.3], 3));
      g.setIndex([0, 1, 2, 0, 2, 4, 0, 4, 3, 1, 5, 4, 1, 4, 2]); g.computeVertexNormals();
      kit.add('roof', g, '#8a5a44');
    }
  } else {
    // corpo basso: cinque finestre ad arco (una, tre accostate, una) e tettoia in coppi
    const h1 = 6.4;
    for (const x of [0.25, L - 0.25]) kit.box('plaster', OCHRE, x - 0.35, x + 0.35, 0.8, h1, 0, 0.16);
    const xs = [L * 0.14, L * 0.38, L * 0.5, L * 0.62, L * 0.86];
    xs.forEach((x, i) => archWin(x, 1.5, 4.3, 1.0, i === 0 || i === 4));
    // trifora: colonnine e cornice comune
    kit.box('matte', OTRIM, xs[1] - 0.75, xs[3] + 0.75, 1.28, 1.42, 0, 0.18);
    for (const x of [xs[1] - 0.6, (xs[1] + xs[2]) / 2, (xs[2] + xs[3]) / 2, xs[3] + 0.6]) {
      const c = new THREE.CylinderGeometry(0.1, 0.12, 2.9, 8); c.translate(x, 2.85, 0.12); kit.add('matte', c, OTRIM);
      kit.box('matte', OTRIM, x - 0.16, x + 0.16, 4.3, 4.45, 0, 0.2);
    }
    for (const x of [xs[1], xs[2], xs[3]]) kit.arc('matte', OTRIM, x, 4.3, 0.6, 0.09, 0.08, Math.PI, 4, 14);
    kit.box('matte', OTRIM, -0.1, L + 0.1, h1 - 0.3, h1, 0, 0.3);
    const g = new THREE.BoxGeometry(L + 0.6, 0.12, 1.6); g.rotateX(0.5); g.translate(L / 2, h1 + 0.4, 0.55); kit.add('roof', g, '#a35f42');
    oculus(L * 0.5, 10.4, 0.8, 0.6);
  }
}

function duomoDome(kit, x, y, H) {
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  const drum = new THREE.CylinderGeometry(3.6, 3.6, 7.5, 24); drum.translate(0, H + 3.75, 0); kit.add('plaster', drum, '#dcb07a');
  const cor = new THREE.CylinderGeometry(3.95, 3.95, 0.4, 24); cor.translate(0, H + 7.6, 0); kit.add('matte', cor, '#eee6d6');
  for (let i = 0; i < 8; i++) { // finestrelle del tamburo
    const a = (i / 8) * Math.PI * 2;
    const w = new THREE.BoxGeometry(0.7, 1.4, 0.2); w.translate(0, H + 5.6, 3.55); w.rotateY(a); kit.add('glass', w, '#20272d');
  }
  const dome = new THREE.SphereGeometry(3.85, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 1.15, 1); dome.translate(0, H + 7.8, 0); kit.add('lead', dome, '#7f776c');
  for (let i = 0; i < 8; i++) { // costoloni
    const r = new THREE.TorusGeometry(3.87, 0.07, 4, 12, Math.PI / 2); r.scale(1, 1.15, 1); r.rotateY((i / 8) * Math.PI * 2); r.translate(0, H + 7.8, 0); kit.add('matte', r, '#ddd5c4');
  }
  const lan = new THREE.CylinderGeometry(0.75, 0.85, 1.8, 12); lan.translate(0, H + 12.6, 0); kit.add('plaster', lan, '#e9e1cf');
  const cap = new THREE.ConeGeometry(0.95, 1.0, 12); cap.translate(0, H + 14.0, 0); kit.add('lead', cap, '#7f776c');
  kit.base = new THREE.Matrix4();
  statue(kit, x, H + 14.4, -y, 0.8);
}

// ---------------------------------------------------------------- campanile
function campanile(kit, bd, scene) {
  const poly = bd.poly.map(W);
  const ob = obb(poly);
  kit.base = ob.M;
  const S = Math.min(ob.L, ob.W) / 2; // ~3.05
  const WHITE = '#efebe2', TRIM = '#e2ddd0';
  const ring = (y0, y1, half, mat = 'matte', col = TRIM) => kit.box(mat, col, -half, half, y0, y1, -half, half);
  // basamento in mattoni a scarpa
  ring(0, 0.5, S + 0.45, 'matte', '#b9b2a4');
  const bg = new THREE.CylinderGeometry((S + 0.1) * Math.SQRT2, (S + 0.35) * Math.SQRT2, 9.5, 4, 1);
  bg.rotateY(Math.PI / 4); bg.translate(0, 5.25, 0);
  kit.add('brick', bg, '#ffffff');
  ring(10.0, 10.6, S + 0.3);
  // fusto bianco con lesene angolari, specchiature e feritoie
  ring(10.6, 35, S, 'plaster', WHITE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('matte', TRIM, sx * S - 0.55, sx * S + 0.55, 10.6, 35, sz * S - 0.55, sz * S + 0.55);
  for (const y of [18.4, 26.4]) ring(y, y + 0.45, S + 0.18);
  const faces = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const baseM = ob.M.clone();
  for (const a of faces) {
    kit.base = baseM.clone().multiply(new THREE.Matrix4().makeRotationY(a));
    // specchiature (riquadri incassati) e feritoie
    for (const [y0, y1] of [[11.4, 17.8], [19.2, 25.8], [27.2, 29.6]]) {
      for (const x of [-1.3, 1.3]) {
        kit.box('matte', '#e4dfd3', x - 0.75, x + 0.75, y0, y1, S, S + 0.03);
        kit.box('glass', '#22272b', x - 0.12, x + 0.12, (y0 + y1) / 2 - 0.5, (y0 + y1) / 2 + 0.5, S + 0.03, S + 0.05);
      }
    }
    // orologio
    kit.box('matte', TRIM, -1.75, 1.75, 30.0, 34.4, S, S + 0.12);
    kit.disk('matte', '#e7d8a6', 0, 32.2, 1.45, S + 0.12, S + 0.22, 28);
    kit.arc('matte', '#b49a5c', 0, 32.2, 1.45, 0.07, S + 0.22, Math.PI * 2, 4, 28);
    for (let h = 0; h < 12; h++) {
      const g = new THREE.BoxGeometry(0.05, 0.22, 0.03); g.translate(0, 1.2, 0); g.rotateZ((h / 12) * Math.PI * 2); g.translate(0, 32.2, S + 0.24);
      kit.add('dark', g, '#3b3020');
    }
    const hand = (len, ang, wdt) => { const g = new THREE.BoxGeometry(wdt, len, 0.03); g.translate(0, len / 2, 0); g.rotateZ(ang); g.translate(0, 32.2, S + 0.27); kit.add('dark', g, '#2a2218'); };
    hand(0.8, -Math.PI / 2, 0.09); // ore: le tre
    hand(1.15, 0, 0.06);           // minuti
    // cella campanaria: due fornici ad arco per lato
    for (const x of [-1.2, 1.2]) {
      kit.box('glass', '#121416', x - 0.8, x + 0.8, 36.4, 40.2, S + 0.01, S + 0.04);
      kit.halfDisk('glass', '#121416', x, 40.2, 0.8, S + 0.01, S + 0.04);
      kit.arc('matte', TRIM, x, 40.2, 0.9, 0.12, S + 0.06);
      kit.box('matte', '#3c3a36', x - 0.35, x + 0.35, 36.4, 36.8, S + 0.05, S + 0.3); // parapetto
    }
    kit.box('matte', TRIM, -0.3, 0.3, 35.8, 40.6, S, S + 0.18);
  }
  kit.base = baseM;
  ring(35, 35.8, S + 0.35);
  ring(35.8, 42.0, S, 'plaster', WHITE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('matte', TRIM, sx * S - 0.6, sx * S + 0.6, 35.8, 42.0, sz * S - 0.6, sz * S + 0.6);
  ring(42.0, 42.8, S + 0.45);
  // attico con vasi agli angoli
  ring(42.8, 43.8, S - 0.1, 'plaster', WHITE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = new THREE.SphereGeometry(0.28, 8, 6); g.translate(sx * (S - 0.2), 44.1, sz * (S - 0.2)); kit.add('matte', g, TRIM);
  }
  // tamburo ottagonale, cupola in piombo, lanterna e croce
  const drum = new THREE.CylinderGeometry(2.3, 2.4, 3.0, 8); drum.translate(0, 45.3, 0); kit.add('plaster', drum, WHITE);
  for (let i = 0; i < 8; i++) {
    const g = new THREE.BoxGeometry(0.5, 1.1, 0.1); g.translate(0, 45.3, 2.28); g.rotateY((i / 8) * Math.PI * 2 + Math.PI / 8);
    kit.add('glass', g, '#1a1d20');
  }
  const cor = new THREE.CylinderGeometry(2.7, 2.6, 0.35, 8); cor.translate(0, 46.95, 0); kit.add('matte', cor, TRIM);
  const dome = new THREE.SphereGeometry(2.45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 1.25, 1); dome.translate(0, 47.1, 0);
  kit.add('lead', dome, '#ffffff');
  const lan = new THREE.CylinderGeometry(0.45, 0.5, 1.2, 8); lan.translate(0, 50.6, 0); kit.add('lead', lan, '#ffffff');
  const cap = new THREE.ConeGeometry(0.6, 0.7, 8); cap.translate(0, 51.5, 0); kit.add('lead', cap, '#ffffff');
  const ball = new THREE.SphereGeometry(0.2, 8, 6); ball.translate(0, 52.0, 0); kit.add('dark', ball, '#6a5a3a');
  kit.box('dark', '#3a3630', -0.05, 0.05, 52.0, 54.0, -0.05, 0.05);
  kit.box('dark', '#3a3630', -0.45, 0.45, 53.2, 53.3, -0.05, 0.05);
  kit.base = new THREE.Matrix4();
  return new THREE.Vector3(ob.cx, 38, ob.cz); // posizione delle campane
}

// ---------------------------------------------------------------- rotonda della fontana
function fountain(scene, world, kit, T, mats) {
  const cx = FOUNTAIN[0], cz = -FOUNTAIN[1];
  kit.base = new THREE.Matrix4().makeTranslation(cx, 0, cz);
  const R = 7.9;
  const curb = new THREE.CylinderGeometry(R, R, 0.2, 40); curb.translate(0, 0.1, 0); kit.add('matte', curb, '#bdb7ad');
  // pavimentazione dell'isola in porfido
  const top = new THREE.Mesh(new THREE.CircleGeometry(R - 0.25, 40), mats.porfido);
  top.rotation.x = -Math.PI / 2; top.position.set(cx, 0.21, cz); top.receiveShadow = true;
  E.bridge.bake(top, scene);
  // aiuole: arbusti verdi, lavanda, ghiaia scura
  const rand = mulberry(77);
  const bed = (x, z, rx, rz, col) => { const g = new THREE.CylinderGeometry(1, 1, 0.12, 24); g.scale(rx, 1, rz); g.translate(x, 0.27, z); kit.add('matte', g, col); };
  bed(-2.5, 3.2, 3.6, 2.2, '#2f3b25'); bed(3.4, 2.4, 2.6, 2.4, '#2a2a28'); bed(-1, -3.5, 3.8, 2.0, '#334127'); bed(3.8, -2.8, 2.4, 2.0, '#2f3b25');
  for (let i = 0; i < 55; i++) {
    const a = rand() * Math.PI * 2, r = 3.6 + rand() * 3.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const s = 0.22 + rand() * 0.3;
    const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.75, 1); g.translate(x, 0.3 + s * 0.5, z);
    kit.add('matte', g, rand() < 0.3 ? '#8d7bb6' : rand() < 0.5 ? '#6f8f3a' : '#4d6b2e');
  }
  // vasca rettangolare con bordo in pietra
  const bw = 3.6, bl = 1.7, bh = 0.6;
  kit.box('matte', '#cfc9bd', -bw - 0.3, bw + 0.3, 0.2, bh, -bl - 0.3, -bl);
  kit.box('matte', '#cfc9bd', -bw - 0.3, bw + 0.3, 0.2, bh, bl, bl + 0.3);
  kit.box('matte', '#cfc9bd', -bw - 0.3, -bw, 0.2, bh, -bl, bl);
  kit.box('matte', '#cfc9bd', bw, bw + 0.3, 0.2, bh, -bl, bl);
  kit.base = new THREE.Matrix4();
  // zampilli: [x, altezza, fase]
  const JETS = [[-2.6, 2.2, 0], [-1.3, 3.0, 0.9], [0, 3.8, 1.8], [1.3, 3.0, 2.7], [2.6, 2.2, 3.6]];
  const waterY = bh - 0.08;
  world.fountainFx = fountainParticles(scene, JETS.map(([x, h, ph]) => [cx + x, cz, h, ph]), waterY);
  // superficie dell'acqua con i cerchi concentrici dove ricadono le gocce
  const water = new THREE.Mesh(new THREE.PlaneGeometry(bw * 2, bl * 2), rippleWater(JETS.map(([x]) => [cx + x, cz]), world.fountainFx.uT));
  water.rotation.x = -Math.PI / 2; water.position.set(cx, waterY, cz);
  E.bridge.bake(water, scene); // le increspature sono nello shader (uT)
  // l'aiuola della rotonda è recintata dal cordolo: si gira attorno
  const ring = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([cx + Math.cos(a) * (R - 0.4), cz + Math.sin(a) * (R - 0.4)]); }
  world.collision.addPolygon(ring, 0.6);
}

// ---------------------------------------------------------------- arredo urbano
function cedar(kit, x, z) { // ez-tree (trees.js)
  addTree('fir', x, z, 17, { tint: leafTint('#4d6b3c', 0.6), w: 1.15 });
}

function smallTree(kit, x, z) {
  addTree('broad', x, z, 4.6, { tint: leafTint('#5f8a3a'), w: 0.8 });
}

function bench(kit, x, z, rot) {
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
  kit.box('matte', '#7a5a3c', -0.9, 0.9, 0.42, 0.5, -0.22, 0.22);
  kit.box('dark', '#3a3a3a', -0.8, -0.72, 0, 0.42, -0.2, 0.2);
  kit.box('dark', '#3a3a3a', 0.72, 0.8, 0, 0.42, -0.2, 0.2);
  kit.base = new THREE.Matrix4();
}

// ---------------------------------------------------------------- entry point
// altezze delle facciate ricostruite (piazza, via Chiesa...) per i muri ciechi
export const SPEC_H = new Map(Object.entries(SPECS).map(([k, v]) => [Number(k), v.h]));

export function makeMats(T) {
  const LT = makeTex();
  const mats = {
    plaster: new THREE.MeshStandardMaterial({ map: LT.plaster, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }),
    matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.65 }),
    slats: new THREE.MeshStandardMaterial({ map: LT.slats, vertexColors: true, roughness: 0.8 }),
    roof: new THREE.MeshStandardMaterial({ map: T.roof, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide }),
    lead: new THREE.MeshStandardMaterial({ color: '#8d9497', roughness: 0.45, metalness: 0.7, vertexColors: true }),
    brick: new THREE.MeshStandardMaterial({ map: LT.brick, vertexColors: true, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
    porfido: new THREE.MeshStandardMaterial({ map: T.porfido.clone(), roughness: 0.95 }),
    pebble: new THREE.MeshStandardMaterial({ map: LT.pebble, vertexColors: true, roughness: 1 }),
  };
  mats.porfido.map.repeat.set(2.5, 2.5);
  mats.porfido.map.needsUpdate = true;
  return mats;
}

export function makeCtx(world, radius = 800) {
  const map = world.map, col = world.collision;
  // segmenti stradali (mondo) per capire quali lati danno sulla strada
  const segs = [];
  for (const r of map.roads) {
    if (['path', 'footway', 'track', 'steps'].includes(r.t)) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      if (Math.abs(a[0]) > radius || Math.abs(a[1]) > radius) continue;
      segs.push([a[0], -a[1], b[0], -b[1]]);
    }
  }
  return {
    world, segs,
    roadDist(x, z) {
      let best = Infinity;
      for (const [ax, az, bx, bz] of segs) {
        if (Math.min(ax, bx) - best > x || Math.max(ax, bx) + best < x) continue;
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        let u = ((x - ax) * dx + (z - az) * dz) / l2; u = Math.max(0, Math.min(1, u));
        best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
      }
      return best;
    },
    // lato in aderenza a un altro edificio (muro cieco)
    // (un vicino molto più basso non conta: i piani sopra restano finestrati)
    isBlind(e, bd) {
      const myH = SPEC_H.get(bd.id) ?? bd.h;
      for (const d of [0.6, 1.5]) {
        const p = col.polyAt(e.mid[0] + e.N[0] * d, e.mid[1] + e.N[1] * d);
        if (p && p.data && p.data.id !== bd.id) {
          const h = SPEC_H.get(p.data.id) ?? p.data.h ?? 99;
          if (h >= myH * 0.6) return true;
        }
      }
      return false;
    },
  };
}

export function buildLandmarks(scene, world, T) {
  const map = world.map;
  const mats = makeMats(T);
  world.landmarkMats = mats;
  const kit = new Kit();
  const col = world.collision;
  const B = new Map(map.buildings.map((b) => [b.id, b]));
  const ctx = makeCtx(world, 400);

  for (const [id, s] of Object.entries(SPECS)) {
    const bd = B.get(Number(id));
    if (!bd) continue;
    if (s.arcade) arcade(kit, ctx, bd, s);
    else if (s.terrace) terrace(kit, ctx, bd, s);
    else palazzo(kit, ctx, bd, s);
    bd.h = s.h + (s.roof === 'mansard' ? 2.6 : 2);
    if (bd.collider) bd.collider.height = bd.h;
  }
  const dm = B.get(DUOMO);
  if (dm) {
    const { door } = duomo(kit, ctx, dm);
    if (world.places.duomo) world.places.duomo.door = door;
    dm.h = 22; if (dm.collider) dm.collider.height = 22;
  }
  const cp = B.get(CAMPANILE);
  if (cp) {
    world.bells = campanile(kit, cp, scene);
    cp.h = 54; if (cp.collider) cp.collider.height = 54;
  }

  fountain(scene, world, kit, T, mats);

  // cedro del Libano accanto al palazzo bianco (foto 3)
  const CED = [-36, -15];
  cedar(kit, CED[0], CED[1]);
  col.addPolygon([[CED[0] - 0.6, CED[1] - 0.6], [CED[0] + 0.6, CED[1] - 0.6], [CED[0] + 0.6, CED[1] + 0.6], [CED[0] - 0.6, CED[1] + 0.6]], 9);

  // alberelli, panchine e dissuasori sulle piazze pavimentate
  const rand = mulberry(2024);
  const plazas = map.areas.filter((a) => (a.k === 'plaza' || a.k === 'parking') && Math.hypot(a.poly[0][0], a.poly[0][1]) < 250);
  const bollards = [];
  for (const a of plazas) {
    const poly = a.poly.map(W);
    for (const e of edgesOf(poly)) {
      for (let d = 0.8; d < e.len - 0.5; d += 1.7) {
        const t = d / e.len;
        const x = e.A[0] + (e.B[0] - e.A[0]) * t - e.N[0] * 0.5, z = e.A[1] + (e.B[1] - e.A[1]) * t - e.N[1] * 0.5;
        if (ctx.roadDist(x, z) > 7 || ctx.roadDist(x, z) < 3.2 || col.polyAt(x, z)) continue;
        bollards.push([x, z]);
      }
    }
  }
  const bG = new THREE.CylinderGeometry(0.07, 0.08, 0.95, 8); bG.translate(0, 0.475, 0);
  const bM = new THREE.InstancedMesh(bG, new THREE.MeshStandardMaterial({ color: '#3d3f42', roughness: 0.5, metalness: 0.5 }), bollards.length);
  bollards.forEach(([x, z], i) => bM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
  bM.castShadow = true; E.bridge.bake(bM, scene);

  // alberelli davanti al condominio (foto 6) e panchine
  const trees = [[-112, 5.5], [-104, 4.2], [-96, 3.0], [-118, -4], [-126, -8]];
  for (const [x, y] of trees) {
    const z = -y;
    if (col.polyAt(x, z) || ctx.roadDist(x, z) < 2.5) continue;
    smallTree(kit, x, z, rand);
    col.addPolygon([[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]], 3);
  }
  bench(kit, -108, 1.5 * -1 + 3, 0.15);
  bench(kit, -100, 0.2 * -1 + 3, 0.15);

  // auto parcheggiate nel parcheggio della piazza e davanti al sagrato
  const carColors = ['#c9c9c9', '#1f2a3a', '#7d8085', '#a3271f', '#e8e8e4', '#2c2c2c', '#3c5a7a', '#8a8f6a'];
  let ci = 0;
  const parkAlong = (poly, max) => {
    const edges = edgesOf(poly).sort((a, b) => b.len - a.len);
    const e = edges[0];
    let placed = 0;
    for (let d = 2; d < e.len - 2 && placed < max; d += 2.7) {
      const t = d / e.len;
      const x = e.A[0] + (e.B[0] - e.A[0]) * t - e.N[0] * 3.2, z = e.A[1] + (e.B[1] - e.A[1]) * t - e.N[1] * 3.2;
      if (!Collision.pointInPoly(x, z, poly) || col.polyAt(x, z) || ctx.roadDist(x, z) < 4.2 || rand() < 0.25) continue;
      const car = makeCarModel(carColors[ci++ % carColors.length]);
      const rot = Math.atan2(e.N[0], e.N[1]) + Math.PI + (rand() - 0.5) * 0.08;
      car.position.set(x, 0, z); car.rotation.y = rot;
      addStaticCar(car);
      col.addPolygon(boxPolyRot(x, z, 0.95, 2.15, rot), 1.4);
      placed++;
    }
  };
  for (const a of plazas) {
    const poly = a.poly.map(W);
    const area = Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
    if (a.k === 'parking' && area > 300) parkAlong(poly, 10);

  }

  kit.build(scene, mats);
}

export function boxPolyRot(x, z, hx, hz, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
}

export function animateLandmarks(world, t) {
  if (world.fountainFx) world.fountainFx.uT.value = t;
}

// ---------------------------------------------------------------- acqua della fontana: particelle sulla GPU
// Ogni goccia è un quadratino orientato verso la camera; la sua posizione è calcolata nel vertex shader dalla
// traiettoria balistica esatta (p = p0 + v·t − ½·g·t²) a partire dal tempo e da numeri casuali fissi per particella:
// nessuno stato sulla CPU, migliaia di gocce a costo trascurabile. Il materiale è un MeshStandardMaterial esteso,
// quindi le gocce sono illuminate dal sole e dai lampioni, prendono la nebbia e di notte si scuriscono.
// Tre famiglie: getto (gocce che salgono e ricadono), schizzi (dove il getto colpisce l'acqua), nebbiolina (in cima).
function fountainParticles(scene, jets, waterY) {
  const uT = { value: 0 };
  const quad = new THREE.PlaneGeometry(1, 1);
  const geo = geometryFrom(quad);
  const mk = (mode, perJet, color, opacity, rough) => {
    const n = perJet * jets.length, aJet = new Float32Array(n * 4), aSeed = new Float32Array(n * 4), M = new Float32Array(n * 16);
    let k = 0, s = 1234 + mode * 99;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (const [x, z, h, ph] of jets) for (let i = 0; i < perJet; i++, k++) {
      aJet.set([x, z, h, ph], k * 4);
      aSeed.set([rnd(), rnd(), rnd(), rnd()], k * 4);
      M[k * 16] = M[k * 16 + 5] = M[k * 16 + 10] = M[k * 16 + 15] = 1; // la posizione la calcola lo shader
    }
    const m = pbr('fountainFx' + mode, { roughness: rough, color: new THREE.Color(color) });
    m.emissiveColor = hex3('#262e32');
    m.alpha = opacity;
    m.transparencyMode = 2; // ALPHABLEND
    m.disableDepthWrite = true;
    new Hook(m, 'fountain' + mode, {
      uniforms: { uT },
      attributes: ['aJet', 'aSeed'],
      vertex: {
        CUSTOM_VERTEX_DEFINITIONS: 'attribute vec4 aJet; attribute vec4 aSeed; varying vec2 vQ; varying float vA;',
        CUSTOM_VERTEX_UPDATE_POSITION: `
          vec3 fxCenter; float fxSize;
          {
          const float G = 9.81, WY = ${waterY.toFixed(3)};
          float H = aJet.z * (0.88 + 0.10 * sin(uT * 2.1 + aJet.w) + 0.03 * sin(uT * 7.3 + aJet.w));
          float Hb = aJet.z, vb = sqrt(2.0 * G * Hb);
          vec3 o = vec3(aJet.x, WY - 0.05, aJet.y);
          float ang = aSeed.x * 6.2831853;
          vA = 1.0;
          #if ${mode} == 0
            // getto: velocità verticale per arrivare all'altezza H, piccola dispersione orizzontale
            float Tb = 2.0 * vb / G;
            float age = fract(uT / Tb + aSeed.w) * Tb;
            float vy = sqrt(2.0 * G * H) * (0.955 + 0.06 * aSeed.z);
            float vh = 0.05 + 0.42 * aSeed.y * aSeed.y;
            fxCenter = o + vec3(cos(ang) * vh * age, vy * age - 0.5 * G * age * age, sin(ang) * vh * age);
            float up = clamp(age / (vy / G), 0.0, 2.0);
            fxSize = mix(0.035, 0.085, smoothstep(0.5, 1.3, up)) * (0.7 + 0.6 * aSeed.z);
            vA = step(WY - 0.02, fxCenter.y) * (0.55 + 0.45 * aSeed.y);
          #elif ${mode} == 1
            // schizzi: piccoli rimbalzi sull'acqua nell'anello dove ricade il getto
            float T = 0.32 + 0.2 * aSeed.z;
            float cyc = uT / T + aSeed.w * 17.0;
            float age = fract(cyc) * T;
            float rr = (0.08 + 0.5 * sqrt(fract(aSeed.y + floor(cyc) * 0.618))) * sqrt(Hb / 3.8) * 1.4;
            float a2 = ang + floor(cyc) * 2.399;
            float vy = 1.0 + 1.6 * aSeed.z;
            o.y = WY;
            fxCenter = o + vec3(cos(a2) * (rr + 0.35 * age), vy * age - 0.5 * G * age * age, sin(a2) * (rr + 0.35 * age));
            fxSize = 0.03 + 0.03 * aSeed.x;
            vA = step(WY - 0.01, fxCenter.y) * 0.7;
          #else
            // nebbiolina: velo che si apre in cima al getto e scende lentamente
            float T = 2.4 + 1.2 * aSeed.z;
            float age = fract(uT / T + aSeed.w) * T;
            float r0 = 0.15 + 0.35 * aSeed.y;
            fxCenter = o + vec3(cos(ang) * (r0 + 0.25 * age), H * (0.82 + 0.12 * aSeed.x) - 0.45 * age * age, sin(ang) * (r0 + 0.25 * age));
            fxSize = 0.35 + 0.45 * aSeed.y + 0.3 * age;
            vA = smoothstep(0.0, 0.4, age) * (1.0 - smoothstep(T * 0.5, T, age)) * step(WY, fxCenter.y);
          #endif
          }
          {
            vec3 camR = vec3(view[0][0], view[1][0], view[2][0]);
            vec3 camU = vec3(view[0][1], view[1][1], view[2][1]);
            vec3 toCam = normalize(vEyePosition.xyz - fxCenter);
            #ifdef NORMAL
              normalUpdated = normalize(toCam * 0.35 + vec3(0.0, 1.0, 0.0)); // gocce traslucide: prendono soprattutto la luce del cielo
            #endif
            #if ${mode} == 0
              positionUpdated = fxCenter + (camR * position.x + camU * position.y * 1.6) * fxSize; // in moto si allungano
            #else
              positionUpdated = fxCenter + (camR * position.x + camU * position.y) * fxSize;
            #endif
            vQ = position.xy;
          }`,
      },
      fragment: {
        CUSTOM_FRAGMENT_DEFINITIONS: 'varying vec2 vQ; varying float vA;',
        CUSTOM_FRAGMENT_UPDATE_ALPHA: `
          float rq = length(vQ) * 2.0;
          if (rq > 1.0 || vA < 0.01) discard;
          alpha *= vA * ${mode === 2 ? '(1.0 - rq) * (1.0 - rq)' : 'smoothstep(1.0, 0.45, rq)'};`,
      },
    });
    const mesh = new BMesh('fountainFx' + mode, E.scene);
    geo.copy('fountainGeo' + mode).applyToMesh(mesh); // geometria propria per i buffer delle thin instance
    mesh.material = m;
    mesh.thinInstanceSetBuffer('matrix', M, 16, true);
    mesh.thinInstanceSetBuffer('aJet', aJet, 4, true);
    mesh.thinInstanceSetBuffer('aSeed', aSeed, 4, true);
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.alphaIndex = 2 + mode;
    mesh.isPickable = false;
    mesh.layerMask = E.MAIN_LAYER;
    return mesh;
  };
  const meshes = [mk(0, 900, '#e8f2f6', 0.75, 0.12), mk(1, 220, '#eef6f8', 0.8, 0.2), mk(2, 40, '#f2f6f7', 0.16, 0.6)];
  return { uT, meshes };
}

// acqua della vasca: increspature ad anelli che partono dai punti in cui ricadono i getti.
// Restituisce un materiale three "segnaposto" che il ponte sostituisce col materiale Babylon.
function rippleWater(points, uT) {
  const m = pbr('fountainRipple', { roughness: 0.06, metallic: 0.55, color: new THREE.Color('#4f7684') });
  const pts = points.map(([x, z]) => `vec2(${x.toFixed(2)}, ${z.toFixed(2)})`).join(', ');
  new Hook(m, 'ripple', {
    uniforms: { uT },
    fragment: {
      CUSTOM_FRAGMENT_DEFINITIONS: `const vec2 RP[${points.length}] = vec2[](${pts});`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        {
          vec2 grad = vec2(0.0);
          for (int i = 0; i < ${points.length}; i++) {
            vec2 d = vPositionW.xz - RP[i]; float r = length(d) + 1e-4;
            float w = sin(r * 22.0 - uT * 7.0 + float(i) * 1.7) * exp(-r * 1.6);
            grad += d / r * w * 0.35;
          }
          grad += vec2(sin(vPositionW.x * 9.0 + uT * 1.3), cos(vPositionW.z * 11.0 - uT * 1.1)) * 0.03; // brezza
          normalW = normalize(normalW + vec3(grad.x, 0.0, grad.y));
        }`,
    },
  });
  const ph = new THREE.MeshStandardMaterial();
  ph.userData.bjs = m;
  return ph;
}
