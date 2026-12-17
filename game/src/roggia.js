// La roggia di via Maglio col suo ponticello, il parcheggio di fronte a via degli Alpini e il cortile della casa gialla e grigia.
// Rilievo: foto dell'utente e Street View 2023-2025. La roggia è scavata davvero nel terreno (addGroundHole): sponde, acqua
// 1,5 m sotto il piano strada, ponte carrabile e passerella. Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
import * as THREE from 'three';
import { DETAILED, TILE, Kit, W, palazzo, makeCtx, makeMats, mulberry, railing, boxPolyRot, edgesOf, facadeFrame, obb, hipRoof, flatCap } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { addGroundHole, addGroundLayer } from './underpass.js';
import { makeWater } from './water.js';
import { asRoad } from './asphalt.js';

const HOUSE = 367675184, PORTICO = 367673137, SHED = 367672868, VILLA = 367669222, VILLA_IN = 367671517, PASSAGE = 367672064;
TILE.conc = 2.2; TILE.oldbrick = 1.6; // uv in metri anche per il cemento di questo modulo
const GARAGES = [[367673551, 3.7], [367673615, 2.7], [367673194, 3.1]];
for (const id of [HOUSE, PORTICO, SHED, PASSAGE, ...GARAGES.map((g) => g[0])]) DETAILED.add(id); // la villa (VILLA, VILLA_IN) è in romaovest.js

// ---------------------------------------------------------------- asse della roggia, da nord verso sud (a destra = ovest, il parcheggio)
const AXIS = [[-430.6, 139], [-424.6, 63.6], [-422.9, 32.2], [-419.9, 25], [-370, -38.6], [-363.7, -46.5], [-345.4, -71.4], [-338.2, -85.7], [-333.2, -95.4], [-332.4, -97.4]];
const CUM = [0];
for (let i = 1; i < AXIS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(AXIS[i][0] - AXIS[i - 1][0], AXIS[i][1] - AXIS[i - 1][1]));
const LEN = CUM[CUM.length - 1];
const raw = (s) => {
  s = Math.max(0, Math.min(LEN, s));
  let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++;
  const t = (s - CUM[i - 1]) / (CUM[i] - CUM[i - 1]);
  return [AXIS[i - 1][0] + (AXIS[i][0] - AXIS[i - 1][0]) * t, AXIS[i - 1][1] + (AXIS[i][1] - AXIS[i - 1][1]) * t];
};
/** punto a distanza o dall'asse (o > 0 = ovest); direzione smussata su ±2 m così le sponde girano senza spigoli */
const at = (s, o = 0) => {
  const a = raw(s - 2), b = raw(s + 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, p = raw(s);
  return { x: p[0] + ty * o, y: p[1] - tx * o, tx, ty, rot: Math.atan2(ty, tx) };
};
const S_TIP = CUM[2] + 2, S_O = CUM[4], S_BR = S_O + 2.4, S_FOOT = CUM[6] - 4.2, S_HOUSE = CUM[6] + 1;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HW = (s) => 2.6 - 0.35 * smooth(S_FOOT - 6, S_HOUSE, s);
const bankE = (s) => 1.7 * (1 - smooth(S_BR - 8, S_BR - 5, s)) + 1.9 * smooth(S_BR + 5, S_BR + 8, s) * (1 - smooth(S_FOOT - 5, S_FOOT - 2, s)); // scarpata erbosa sopra il muretto
const bankW = (s) => 1.5 * (1 - smooth(S_TIP - 4, S_TIP, s));
// ---------------------------------------------------------------- davanti su via Roma (foto Street View 2025-04 r2-r5)
// Terna locale: u lungo via Roma verso est, v verso nord; il bordo nord della carreggiata è a v 18.3.
// Il cortile della casa grande è a quota strada; il prato della casetta (PORTICO) sta 90 cm più in basso, sostenuto
// verso il cortile da un muro di cemento con la ringhiera; all'imbocco dalla strada un pozzetto in cemento col tombino.
const RO = [-395.5, -136.8], RC = Math.cos(0.287), RS = Math.sin(0.287);
const LP = (u, v) => [RO[0] + u * RC - v * RS, RO[1] + u * RS + v * RC];
const LU = (x, y) => { const dx = x - RO[0], dy = y - RO[1]; return [dx * RC + dy * RS, -dx * RS + dy * RC]; };
const LAWN = { u0: 33.5, u1: 48.75, v0: 18.4, v1: 43.5, d: 0.9 }, TROUGH = { u0: 47.75, u1: 48.65, v0: 18.4, v1: 22.6, y: -1.6 };
const lawnY = (u, v) => -LAWN.d * Math.max(0, Math.min(1, (v - LAWN.v0) / 2.4, (u - LAWN.u0) / 2.0, (LAWN.v1 - v) / 1.8));
const inR = (u, v, R) => u >= R.u0 && u <= R.u1 && v >= R.v0 && v <= R.v1;
const WATER = -1.55, BED = -2.2;
// aiuola ribassata davanti al corpo crema della casa grande, fra il cortile (u 59.7), il ciglio della strada col guardrail
// (v 19.95), la facciata e la sponda ovest della roggia, che qui scende allo stesso livello (foto r2 2025-04)
const S2 = CUM[7] - 0.3, BEDY = -1.2, BU0 = 59.7, BV0 = 19.95;
const frontV = (u) => 31.92 + (u - 49.04) * 0.1532; // filo della facciata su via Roma
const BEDE = []; for (let s = LEN; s >= S2; s -= 0.5) { const p = at(s, HW(s)); BEDE.push(LU(p.x, p.y)); } // sponda, da sud a nord
const bedEdgeU = (v) => { for (let i = 1; i < BEDE.length; i++) { const [ua, va] = BEDE[i - 1], [ub, vb] = BEDE[i]; if ((v - va) * (v - vb) <= 0 && va !== vb) return ua + (ub - ua) * (v - va) / (vb - va); } return BEDE[BEDE.length - 1][0]; };
const inBed = (u, v) => u >= BU0 && v >= BV0 && v <= frontV(u) && u <= bedEdgeU(v);
const BEDPOLY = () => { const e = BEDE.filter(([u, v]) => v > BV0 && v < frontV(u)), vN = frontV(bedEdgeU(frontV(66.5)));
  return [LP(BU0, BV0), LP(bedEdgeU(BV0), BV0), ...e.map(([u, v]) => LP(u, v)), LP(bedEdgeU(vN), vN), LP(BU0, frontV(BU0))]; };

const near = (p, x, y, r = 1) => Math.hypot(p[0] - x, p[1] - y) < r;


export function prepareRoggia(map) {
  const L = [], R = [];
  let bed = false; const vN = frontV(bedEdgeU(frontV(66.5)));
  for (let s = 0; s < LEN + 0.5; s += 1) {
    const q = Math.min(s, LEN), a = at(q, HW(q) + bankW(q)), b = at(q, -HW(q) - bankE(q)), va = LU(a.x, a.y)[1]; R.push([b.x, b.y]);
    if (va < vN && va >= BV0) { // sul lato ovest il buco comprende anche l'aiuola ribassata davanti alla casa (un solo contorno)
      if (!bed) { bed = true; L.push(LP(bedEdgeU(vN), vN), LP(BU0, frontV(BU0)), LP(BU0, BV0), LP(bedEdgeU(BV0), BV0)); }
      continue;
    }
    L.push([a.x, a.y]);
  }
  addGroundHole([...L, ...R.reverse()]);
  addGroundHole([LP(LAWN.u0, LAWN.v0), LP(LAWN.u1, LAWN.v0), LP(LAWN.u1, LAWN.v1), LP(LAWN.u0, LAWN.v1)]); // prato ribassato della casetta
  addGroundLayer((x, z) => { const [u, v] = LU(x, -z); if (inR(u, v, LAWN)) return inR(u, v, TROUGH) ? TROUGH.y : lawnY(u, v); return inBed(u, v) ? BEDY : null; });
  // i corsi d'acqua OSM di questo tratto restano solo sulla mappa di gioco (deep: niente nastro piatto, vedi world.js)
  const out = [];
  for (const w of map.waterways) {
    const i = w.pts.findIndex((p) => near(p, -430.9, 140.5));
    if (i > 0) { out.push({ ...w, pts: w.pts.slice(0, i + 1) }, { ...w, pts: w.pts.slice(i), deep: true }); continue; }
    if (near(w.pts[0], -332.4, -95.7)) { out.push({ ...w, pts: [w.pts[0], [-331, -101]], deep: true }, { ...w, pts: [[-331, -101], ...w.pts.slice(1)] }); continue; }
    const mine = w.pts.every((p) => p[0] > -372 && p[0] < -330 && p[1] < -37 && p[1] > -97);
    out.push(mine ? { ...w, deep: true } : w);
  }
  map.waterways = out;
  const bd = map.buildings.find((b) => b.id === 367672561); if (bd) bd.h = Math.min(bd.h, 4); // capannone basso, dalla strada resta nascosto dalla siepe
  for (const r of map.roads) {
    if (r.t !== 'service') continue;
    if (r.pts.length > 4 && near(r.pts[0], -377.7, -44.6)) r.w = 5.6;                     // corsie del parcheggio
    else if (near(r.pts[0], -377.7, -44.6) && near(r.pts[r.pts.length - 1], -350.2, -32.8)) r.w = 6.4; // accesso e ponte
  }
}

// ---------------------------------------------------------------- texture
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, mulberry(w * 31 + h * 7 + draw.length));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const speck = (g, w, h, r, n, cols, a = 0.2, sz = 2) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * r(); g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(r() * w, r() * h, 1 + r() * sz, 1 + r() * sz); } g.globalAlpha = 1; };
const gridTex = () => tex(256, 256, (g, w, h, r) => { // grigliato di cemento "erborato": quadrotti da 20 cm con la fuga d'erba (256 px = 1,6 m)
  g.fillStyle = '#5c6142'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 1800, ['#3c4428', '#7d8456', '#6b5c44'], 0.6);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const x = i * 32 + (j % 2 ? 16 : 0), y = j * 32, v = 168 + r() * 34;
    g.fillStyle = `rgb(${v},${v - 3},${v - 12})`;
    for (const dx of [0, -w]) { g.beginPath(); g.moveTo(x + dx + 8, y + 2); g.lineTo(x + dx + 25, y + 2); g.lineTo(x + dx + 30, y + 8); g.lineTo(x + dx + 30, y + 24); g.lineTo(x + dx + 25, y + 30); g.lineTo(x + dx + 8, y + 30); g.lineTo(x + dx + 3, y + 24); g.lineTo(x + dx + 3, y + 8); g.fill(); }
  }
  speck(g, w, h, r, 2500, ['#000', '#fff', '#7a7060'], 0.18);
});
const stoneTex = () => tex(512, 256, (g, w, h, r) => { // grandi conci di pietra su due corsi (512 px = 5 m, 256 px = 2,2 m)
  g.fillStyle = '#4a463e'; g.fillRect(0, 0, w, h);
  for (const [y0, y1] of [[0, 118], [118, 256]]) {
    let x = -r() * 60; const x00 = x;
    while (x < w + x00) {
      let bw = 80 + r() * 70; if (w + x00 - x - bw < 60) bw = w + x00 - x;
      const v = 190 + r() * 45;
      for (const dx of [0, w]) {
        g.fillStyle = `rgb(${v},${v - 4},${v - 14})`; g.beginPath();
        g.moveTo(x + dx + 5, y0 + 6); g.lineTo(x + dx + bw * 0.5, y0 + 3); g.lineTo(x + dx + bw - 5, y0 + 6); g.lineTo(x + dx + bw - 3, (y0 + y1) / 2); g.lineTo(x + dx + bw - 6, y1 - 5); g.lineTo(x + dx + 6, y1 - 3); g.lineTo(x + dx + 2, (y0 + y1) / 2); g.fill();
      }
      x += bw;
    }
  }
  speck(g, w, h, r, 9000, ['#2a2822', '#f4f0e4', '#6a6452', '#4c5638'], 0.4, 4);
  for (let i = 0; i < 40; i++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,40,30,.25)'); gr.addColorStop(1, 'rgba(40,40,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 12, h); }
});
const concTex = () => tex(256, 256, (g, w, h, r) => { // calcestruzzo vecchio con colature e licheni (256 px = 2,2 m)
  g.fillStyle = '#d8d5cb'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 6000, ['#6a665a', '#fff', '#8a8672', '#4a4a40'], 0.3, 3);
  for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(60,58,46,${0.06 + r() * 0.12})`); gr.addColorStop(0.4 + r() * 0.6, 'rgba(60,58,46,0)'); g.fillStyle = gr; g.fillRect(r() * w, 0, 4 + r() * 40, h); }
});
const yardTex = () => tex(512, 512, (g, w, h, r) => { // battuto di cemento consumato, con ghiaino e macchie (512 px = 5 m)
  g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, R = 20 + r() * 80, c = r() < 0.5 ? '70,66,54' : '250,246,236'; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); gr.addColorStop(0, `rgba(${c},.12)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - R, y + dy - R, 2 * R, 2 * R); } }
  speck(g, w, h, r, 16000, ['#5a564a', '#fff', '#8a8476', '#3c3a32'], 0.35, 2);
  g.strokeStyle = 'rgba(50,46,38,.35)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - 0.3) * 26; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
});
const brickTex = () => tex(256, 256, (g, w, h, r) => { // mattoni vecchi slavati, malta chiara (256 px = 1,6 m)
  g.fillStyle = '#b9ad9a'; g.fillRect(0, 0, w, h);
  const C = ['#a8735a', '#b5826a', '#9a6650', '#bf927a', '#8e6252', '#b08a74', '#a47c68'];
  for (let j = 0; j < 20; j++) for (let i = 0; i < 6; i++) { const x = i * 42.67 + (j % 2 ? 21 : 0), y = j * 12.8; g.fillStyle = C[Math.floor(r() * C.length)]; for (const dx of [0, -w]) g.fillRect(x + dx + 1, y + 1, 40, 10.6); }
  speck(g, w, h, r, 6000, ['#4a3a30', '#e0d6c4', '#6a6a58'], 0.4, 3);
  for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, R = 10 + r() * 34, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, r() < 0.5 ? 'rgba(205,196,180,.5)' : 'rgba(60,52,44,.3)'); gr.addColorStop(1, 'rgba(120,110,96,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
});
const blockTex = () => tex(256, 256, (g, w, h, r) => { // blocchi di cemento 40×20 (256 px = 1,6 m)
  g.fillStyle = '#8d8a82'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = 176 + r() * 40, x = i * 64 + (j % 2 ? 32 : 0); g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x + 1, j * 32 + 1, 61, 29); g.fillRect(x - w + 1, j * 32 + 1, 61, 29); }
  speck(g, w, h, r, 5000, ['#3c3a34', '#fff', '#5a5648'], 0.3, 3);
  for (let i = 0; i < 6; i++) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,38,32,.12)'); gr.addColorStop(1, 'rgba(40,38,32,0)'); g.fillStyle = gr; g.fillRect(r() * w, 0, 6 + r() * 26, h); }
});

// ---------------------------------------------------------------- costruzione
export function buildRoggia(scene, world, T) {
  const col = world.collision, map = world.map, B = new Map(map.buildings.map((b) => [b.id, b]));
  const kit = new Kit(), r = mulberry(4471), I = () => { kit.base = new THREE.Matrix4(); };
  const tone = (t) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1, 1); return c; };
  const std = (o, off = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, ...o, ...(off ? { polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off * 2 } : {}) });
  const mats = { ...(world.landmarkMats || makeMats(T)),
    grid: std({ map: gridTex() }, 4), stone: std({ map: stoneTex() }), conc: std({ map: concTex() }), block: std({ map: blockTex() }), oldbrick: std({ map: brickTex() }),
    tar: asRoad(std({}, 2), 'tar'), gravel: std({ map: tone(T.gravel) }, 3), yard: std({ map: yardTex() }, 2), soil: std({ map: tone(T.ground) }), paint: asRoad(std({ roughness: 0.8 }, 6), 'paint') };
  const M4 = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y);

  // superficie piana su un poligono in dati; uv in metri / m
  const flat = (mat, color, pts, y, m = 2) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) mat === 'paint' ? uv.setXY(i, 0.5, 0.5) : uv.setXY(i, uv.getX(i) / m, uv.getY(i) / m);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I(); kit.add(mat, g, color);
  };
  // prato vero (ci cresce l'erba)
  const lawn = (pts, y, color = '#48583a') => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, map: T.ground, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    m.receiveShadow = true; scene.add(m); world.grassSources?.push({ mesh: m, kind: 'park' });
  };
  // telo fra due bordi campionati lungo la roggia: A(s), B(s) → [x, y, quota]; ref = normale desiderata (mondo)
  const sheet = (mat, color, s0, s1, A, Bf, ref, uvs, step = 1) => {
    const pos = [], uv = [], n = Math.max(1, Math.round((s1 - s0) / step));
    const v = (p) => [p[0], p[2], -p[1]];
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, P = [v(A(a)), v(A(b)), v(Bf(b)), v(Bf(a))], U = [uvs(a, 0), uvs(b, 0), uvs(b, 1), uvs(a, 1)], N = ref(a);
      const e1 = P[1].map((c, k) => c - P[0][k]), e2 = P[2].map((c, k) => c - P[0][k]);
      const d = (e1[1] * e2[2] - e1[2] * e2[1]) * N[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * N[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * N[2];
      for (const k of d >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); uv.push(...U[k]); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); I(); kit.add(mat, g, color);
  };
  const lineCol = (x0, y0, x1, y1, t = 0.15, h = 1.1) => col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2, t, Math.atan2(y1 - y0, x1 - x0)), h);
  const trunk = (x, y, R = 0.3) => col.addPolygon(boxPolyRot(x, -y, R, R, 0), 4);
  const tree = (sp, x, y, H, w, c, l = 0.66) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, l) }); trunk(x, y); };
  const shrub = (x, y, H, w, c, l = 0.66, h = 0) => addTree('bush', x, -y, H, { w, tint: leafTint(c, l), y: h });

  // ======================================================== sponde e acqua
  const topW = (s) => 0.06 - 1.0 * bankW(s) / 1.5 - (0.06 - BEDY - 0.25) * smooth(S2 - 0.6, S2, s), topE = (s) => 0.06 - 0.75 * Math.min(1, bankE(s) / 1.7);
  const uvw = (top) => (s, k) => [s / 5, k ? Math.abs(top(s) - BED) / 2.2 : 0];
  const face = (mat, color, s0, s1, sd) => { const top = sd > 0 ? topW : topE; sheet(mat, color, s0, s1, (s) => { const p = at(s, sd * HW(s)); return [p.x, p.y, BED]; }, (s) => { const p = at(s, sd * HW(s)); return [p.x, p.y, top(s)]; }, (s) => { const p = at(s); return [-p.ty * sd, 0, -p.tx * sd]; }, uvw(top)); };
  face('conc', '#a8a496', 0, S_BR, 1); face('stone', '#9a9486', S_BR, S_FOOT - 1, 1); face('conc', '#a29c8e', S_FOOT - 1, LEN, 1);
  face('conc', '#b8b09c', 0, S_BR, -1); face('stone', '#e4ded0', S_BR, S_FOOT - 1, -1); face('conc', '#a29c8e', S_FOOT - 1, S_HOUSE + 15, -1); face('oldbrick', '#e2b49c', S_HOUSE + 15, LEN, -1);
  // scarpate di terra ed erba sopra i muretti
  const slope = (s0, s1, sd, color) => { const bk = sd > 0 ? bankW : bankE, top = sd > 0 ? topW : topE; sheet('soil', color, s0, s1, (s) => { const p = at(s, sd * HW(s)); return [p.x, p.y, top(s)]; }, (s) => { const p = at(s, sd * (HW(s) + bk(s))); return [p.x, p.y, 0.02]; }, () => [0, 1, 0], (s, k) => [s / 5, k * 0.4]); };
  slope(0, S_BR, -1, '#5a5f3c'); slope(S_BR, S_FOOT, -1, '#6a5a42'); slope(0, S_TIP, 1, '#56603a');
  // testate: muro col fornice scuro dove la roggia torna sotto terra
  for (const [s, f] of [[0, 0], [LEN, Math.PI]]) {
    const p = at(s); kit.base = M4(p.x, p.y, p.rot + Math.PI / 2 + f);
    const w = HW(s) + 2; kit.box('conc', '#a8a496', -w, w, BED, 0.5, -0.35, 0); kit.halfDisk('matte', '#0c0e0d', 0, -1.6, 1.5, 0, 0.02); kit.box('matte', '#0c0e0d', -1.5, 1.5, BED, -1.6, 0, 0.02); I();
  }
  // acqua: superficie propria (quella delle altre rogge è a filo del terreno)
  {
    const pos = [], uv = [], poly = [], pl = [], pts = [];
    for (let i = 0, n = Math.ceil(LEN / 2); i <= n; i++) {
      const s = LEN * i / n, a = at(s, HW(s)), b = at(s, -HW(s)); pl.push([a, b]); poly.push([a.x, -a.y]); pts.push(a.x, -a.y);
      if (i) { const [c, d] = pl[i - 1]; for (const q of [c, b, a, c, d, b]) { pos.push(q.x, WATER, -q.y); uv.push(q.x / 8, q.y / 8); } }
    }
    for (const [, b] of [...pl].reverse()) poly.push([b.x, -b.y]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const P = g.attributes.position, V = g.attributes.uv; for (let i = 0; i < P.count; i += 3) for (const [A, k] of [[P, 3], [V, 2]]) for (let c = 0; c < k; c++) { const t = A.array[(i + 1) * k + c]; A.array[(i + 1) * k + c] = A.array[(i + 2) * k + c]; A.array[(i + 2) * k + c] = t; } g.computeVertexNormals(); }
    const far = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#46564a', roughness: 0.1, metalness: 0.5 })); scene.add(far);
    const g2 = g.clone(), q = g2.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0);
    // la quota sta nella posizione della mesh: il piano di riflesso di WaterMaterial parte da lì
    const wm = (world.waterRoggia = makeWater(g2)), mt = wm.material; wm.unfreezeWorldMatrix(); wm.position.y = WATER + 0.02; wm.computeWorldMatrix(true); wm.freezeWorldMatrix();
    mt.waterColor.set(0.13, 0.17, 0.11); mt.colorBlendFactor = 0.4; mt.waterColor2.set(0.12, 0.16, 0.11); mt.colorBlendFactor2 = 0.18; mt.bumpHeight = 0.05; mt.windForce = 1.2; mt.backFaceCulling = false;
    world.waters.push([wm, pts, 75]);
    // ci si specchiano case, muri, ringhiere e auto vicine (chiamata da main.js quando le mesh statiche sono pronte)
    world.reflectRoggia = (list) => { for (const m of list) { const b = m.getBoundingInfo().boundingBox; if (b.maximumWorld.y < 0.3 || b.maximumWorld.x < -432 || b.minimumWorld.x > -328 || b.maximumWorld.z < -42 || b.minimumWorld.z > 100) continue; mt.addToRenderList(m); } };
    poly.y = WATER; poly.holes = []; poly.quiet = true; world.riverPolys.push(poly);
  }

  // ======================================================== ponte carrabile
  const BU = [0.911, 0.411], BP = [-368.5, -40.5], brot = Math.atan2(BU[1], BU[0]);
  const bAt = (a, n) => [BP[0] + BU[0] * a + BU[1] * n, BP[1] + BU[1] * a - BU[0] * n]; // a lungo la strada (verso est), n verso sud
  kit.base = M4(...BP, brot);
  kit.box('conc', '#a8a498', -4.4, 4.4, -0.5, 0.085, -3.95, 3.95);
  for (const z of [-3.95, 3.95]) kit.box('conc', '#b4b0a4', -4.4, 4.4, -0.62, 0.16, z - 0.12, z + 0.12);
  const rust = ['#7d6355', '#947a6a', '#6e584c'];
  for (const z of [-3.72, 3.72]) {
    for (const x of [-3.55, 3.55]) { kit.box('conc', '#c4c0b4', x - 0.28, x + 0.28, 0, 1.12, z - 0.28, z + 0.28); kit.box('conc', '#b0ac9e', x - 0.3, x + 0.3, 1.12, 1.17, z - 0.3, z + 0.3); }
    const o = Math.sign(z); // verso l'acqua
    for (const x of [-2.9, -1.0, 1.0, 2.9]) kit.box('metal', rust[0], x - 0.05, x + 0.05, 0.1, 1.0, z - 0.04, z + 0.04);
    kit.box('metal', rust[1], -3.3, 3.3, 0.98, 1.06, z - 0.07, z + 0.07); kit.box('metal', rust[2], -3.3, 3.3, 0.9, 0.98, z + o * 0.03, z + o * 0.06);
    for (const y of [0.22, 0.58]) { // due guardrail a onda arrugginiti
      kit.box('metal', rust[1], -3.3, 3.3, y, y + 0.09, z - o * 0.09 - 0.02, z - o * 0.09 + 0.02); kit.box('metal', rust[0], -3.3, 3.3, y + 0.09, y + 0.16, z - o * 0.05 - 0.02, z - o * 0.05 + 0.02); kit.box('metal', rust[1], -3.3, 3.3, y + 0.16, y + 0.25, z - o * 0.09 - 0.02, z - o * 0.09 + 0.02);
    }
    const a = bAt(-3.8, z), b = bAt(3.8, z); lineCol(...a, ...b, 0.25, 1.1);
  }
  I();

  // ======================================================== ringhiere ad archetti (tubo zincato) su muretto
  const galv = '#98a3ab';
  const hoop = (L) => { // archetto lungo L: montanti, corrente alto con gli angoli tondi, corrente di mezzo
    const h = 0.92, R = 0.16, a = L / 2 - 0.05;
    for (const s of [-1, 1]) {
      const p = new THREE.CylinderGeometry(0.03, 0.03, h - R, 6); p.translate(s * a, (h - R) / 2, 0); kit.add('metal', p, galv);
      const t = new THREE.TorusGeometry(R, 0.03, 5, 5, Math.PI / 2); if (s < 0) t.rotateZ(Math.PI / 2); t.translate(s * (a - R), h - R, 0); kit.add('metal', t, galv);
    }
    for (const [y, w] of [[h, a - R], [h * 0.48, a]]) { const b = new THREE.CylinderGeometry(0.03, 0.03, w * 2, 6); b.rotateZ(Math.PI / 2); b.translate(0, y, 0); kit.add('metal', b, galv); }
  };
  const hoopWall = (P, Q, { wall = 0.4, t = 0.2, color = '#b2ad9e', step = 2.3, rail = true, collide = true } = {}) => { // da P a Q (dati)
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.max(1, Math.round(L / step)), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]);
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, x = P[0] + (Q[0] - P[0]) * k, y = P[1] + (Q[1] - P[1]) * k, l = L / n;
      kit.base = M4(x, y, rot);
      if (wall) { kit.box('conc', color, -l / 2 - 0.01, l / 2 + 0.01, -0.05, wall, -t, t); }
      if (rail) { kit.base = M4(x, y, rot, wall); hoop(l - 0.08); }
    }
    I(); if (collide) lineCol(...P, ...Q, 0.22, 1.3);
  };
  // lungo la roggia, lato parcheggio
  const alongW = (s0, s1, off, fn, step = 9) => { const n = Math.ceil((s1 - s0) / step); for (let i = 0; i < n; i++) { const a = at(s0 + (s1 - s0) * i / n, HW(S_BR) + off), b = at(s0 + (s1 - s0) * (i + 1) / n, HW(S_BR) + off); fn([a.x, a.y], [b.x, b.y]); } };
  alongW(S_TIP, S_BR - 4.6, 0.22, (a, b) => hoopWall(a, b));
  { const a = at(S_BR - 4.6, 2.82), b = bAt(-3.55, -3.72); hoopWall([a.x, a.y], b, { rail: false }); }

  // ======================================================== parcheggio
  const O = [-370, -38.6], d = [-0.6174, 0.7867], n = [-0.7867, -0.6174];                 // terna lungo la roggia: a verso nord, o verso ovest
  const cp = (a, o) => [O[0] + d[0] * a + n[0] * o, O[1] + d[1] * a + n[1] * o];
  const WA = [-404.3, -57.7], dw = [-0.352, 0.936], nw = [-0.936, -0.352];               // corsia ovest: t verso nord, o verso la siepe
  const wp = (t, o) => [WA[0] + dw[0] * t + nw[0] * o, WA[1] + dw[1] * t + nw[1] * o];
  const SU = [-0.897, -0.442], SN = [0.442, -0.897], SO = [-377.7, -44.6];               // strada d'ingresso: lungo, verso sud
  const sp = (t, o) => [SO[0] + SU[0] * t + SN[0] * o, SO[1] + SU[1] * t + SN[1] * o];
  const isect = (p, u, q, v) => { const D = u[0] * v[1] - u[1] * v[0], t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / D; return [p[0] + u[0] * t, p[1] + u[1] * t]; };
  const tip = at(S_TIP, HW(S_TIP) + 0.4), brW = bAt(-4.2, -3.3);
  flat('tar', '#4a4a4c', [brW, [at(S_BR - 4.6, 3).x, at(S_BR - 4.6, 3).y], cp(40, 3), [at(CUM[3], 3).x, at(CUM[3], 3).y], [tip.x, tip.y], [-440.2, 27.5], wp(86, 8.4), wp(49, 8.4), wp(40, 3.6), wp(-5, 3.6), sp(33, 3.2), sp(0, 3.2), bAt(-4.2, 3.3)], 0.08, 8);

  const CE = 13.1, SEc = isect(cp(0, CE), d, sp(0, -3), SU), SWc = isect(wp(0, -2.9), dw, sp(0, -3), SU), TIPc = isect(cp(0, CE), d, wp(0, -2.9), dw);
  const Le = Math.hypot(TIPc[0] - SEc[0], TIPc[1] - SEc[1]), Lw = Math.hypot(TIPc[0] - SWc[0], TIPc[1] - SWc[1]);
  const e = (x, i) => [SEc[0] + d[0] * x + n[0] * i, SEc[1] + d[1] * x + n[1] * i], w = (x, i) => [SWc[0] + dw[0] * x - nw[0] * i, SWc[1] + dw[1] * x - nw[1] * i];
  const E0 = 9, E1 = Le - 37, W0 = 6, W1 = Lw - 19;
  const isle = [e(2.6, 0), e(E0, 0), e(E0, 5), e(E1, 5), e(E1, 0), e(Le - 5, 0), e(Le - 3.6, 0.35), w(Lw - 3.6, 0.35), w(Lw - 5, 0), w(W1, 0), w(W1, 5), w(W0, 5), w(W0, 0), w(2, 0),
    [SWc[0] - SU[0] * 2, SWc[1] - SU[1] * 2], [SEc[0] + SU[0] * 2.4, SEc[1] + SU[1] * 2.4]];
  lawn(isle, 0.115);
  const curb = (P, Q, color = '#bcb8ac') => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); kit.base = M4((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, Math.atan2(Q[1] - P[1], Q[0] - P[0])); kit.box('conc', color, -L / 2 - 0.06, L / 2 + 0.06, 0, 0.2, -0.08, 0.08); I(); };
  isle.forEach((p, i) => curb(p, isle[(i + 1) % isle.length]));
  // stalli in grigliato, divisi da file di mattoni rossi; row(origine lungo x, dentro) → punto
  const cars = [];
  const stalls = (f, x0, x1, face2, pick) => {
    const N = Math.floor((x1 - x0) / 2.42), st = (x1 - x0) / N, depth = 4.95, red = '#a8604c';
    flat('grid', '#dedad0', [f(x0, 0), f(x1, 0), f(x1, depth), f(x0, depth)], 0.095, 1.6);
    const bar = (P, Q, hw) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); kit.base = M4((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, Math.atan2(Q[1] - P[1], Q[0] - P[0])); for (let k = -L / 2; k < L / 2 - 0.05; k += 0.26) kit.box('matte', r() < 0.5 ? red : '#b87060', k + 0.01, Math.min(L / 2, k + 0.25), 0.07, 0.108, -hw, hw); I(); };
    for (let i = 0; i <= N; i++) bar(f(x0 + st * i, 0), f(x0 + st * i, depth), 0.06);
    bar(f(x0, 0.06), f(x1, 0.06), 0.11);
    for (let i = 0; i < N; i++) if (pick(i, N)) cars.push([f(x0 + st * (i + 0.5), 2.55), face2, i]);
  };
  const A1 = 80; // stalli sul canale: entrano di muso verso la ringhiera
  stalls((x, k) => cp(x, 8.05 - k), 3.2, A1, [-n[0], -n[1]], (i) => i !== 13 && (i < 12 ? r() < 0.85 : r() < 0.4));
  stalls((x, k) => e(x, k), E0, E1, n, () => r() < 0.75);
  stalls((x, k) => w(x, k), W0, W1, [-nw[0], -nw[1]], (i, N) => i < N * 0.5 && r() < 0.45);
  stalls((x, k) => wp(x, 3.1 + k), 49.5, 84, nw, () => r() < 0.25);
  const paintC = ['#e9eae8', '#eceeee', '#2a2d31', '#9aa0a6', '#3b4148', '#8f9499', '#e4e5e2', '#22304a', '#6c7379', '#a32622'];
  cars.forEach(([p, f, i], k) => {
    const c = k === 0 ? '#9c1f1c' : k === 1 ? '#b01c20' : paintC[Math.floor(r() * paintC.length)], m = makeCarModel(c, k < 2 ? 'compact' : ['hatchback', 'compact', 'sedan', 'wagon', 'suv', 'hatchback', 'minivan', 'compact'][Math.floor(r() * 8)]), back = r() < 0.2 ? Math.PI : 0;
    const rot = Math.atan2(f[0], -f[1]) + back + (r() - 0.5) * 0.05; m.position.set(p[0], 0.09, -p[1]); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(p[0], -p[1], 0.95, 2.1, rot), 1.4); void i;
  });
  { // furgone frigo bianco parcheggiato sul canale (stallo 13), senza scritte
    const p = cp(3.2 + 2.4 * 13.5, 6.0), rot = Math.atan2(-n[0], n[1]); kit.base = M4(p[0], p[1], rot, 0.09);
    kit.box('matte', '#f0f1ef', -1.05, 1.05, 0.95, 3.25, -3.1, 1.0); kit.box('matte', '#c9ccca', -1.07, 1.07, 0.85, 0.97, -3.12, 1.02); kit.box('matte', '#d9dcda', -0.7, 0.7, 2.55, 3.15, 1.0, 1.45); kit.box('dark', '#2a2c2e', -0.6, 0.6, 2.7, 3.0, 1.45, 1.47);
    kit.prism('matte', '#eef0ee', [[-0.98, 0.45], [0.98, 0.45], [0.98, 1.4], [0.88, 2.3], [-0.88, 2.3], [-0.98, 1.4]], 1.15, 2.75); kit.box('glass', '#1c242a', -0.84, 0.84, 1.4, 2.1, 2.75, 2.78); kit.box('glass', '#1c242a', -1.0, 1.0, 1.4, 2.05, 1.5, 2.4);
    kit.box('dark', '#2a2c2e', -0.95, 0.95, 0.4, 0.75, 2.7, 2.85); kit.box('dark', '#222', -0.5, 0.5, 0.5, 0.9, -3.0, 2.6);
    for (const x of [-0.7, 0.7]) kit.box('matte', '#f6f0d8', x - 0.16, x + 0.16, 0.85, 1.05, 2.74, 2.79);
    for (const z of [-2.1, 1.9]) for (const x of [-0.9, 0.9]) { const g = new THREE.CylinderGeometry(0.4, 0.4, 0.26, 16); g.rotateZ(Math.PI / 2); g.translate(x, 0.4, z); kit.add('dark', g, '#17181a'); const h = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10); h.rotateZ(Math.PI / 2); h.translate(x, 0.4, z); kit.add('metal', h, '#b9bcbe'); }
    I(); col.addPolygon(boxPolyRot(p[0], -p[1], 1.1, 3.1, rot), 3.2);
  }
  // segnaletica a terra: zebratura all'ingresso, freccia di senso unico, linea di mezzo sul ponte
  for (let k = 0; k < 6; k++) { const a = 4 + k * 1.9, l = 2.3 - k * 0.22, c = [SEc[0] + SU[0] * a + SN[0] * 0.3, SEc[1] + SU[1] * a + SN[1] * 0.3], u = [0.55 * SU[0] + 0.83 * SN[0], 0.55 * SU[1] + 0.83 * SN[1]], v = [-u[1] * 0.28, u[0] * 0.28]; flat('paint', '#d4d4ce', [[c[0] + v[0], c[1] + v[1]], [c[0] + u[0] * l + v[0], c[1] + u[1] * l + v[1]], [c[0] + u[0] * l - v[0], c[1] + u[1] * l - v[1]], [c[0] - v[0], c[1] - v[1]]], 0.1); }
  for (const a of [30, 62]) { flat('paint', '#d4d4ce', [cp(a, 10.45), cp(a, 10.65), cp(a + 2.2, 10.65), cp(a + 2.2, 10.95), cp(a + 4, 10.55), cp(a + 2.2, 10.15), cp(a + 2.2, 10.45)].reverse(), 0.1); }
  for (let a = -2; a < 14; a += 4.5) { const p = bAt(a, -0.06), q = bAt(a + 3, -0.06), u = bAt(a + 3, 0.06), v = bAt(a, 0.06); flat('paint', '#d4d4ce', [p, q, u, v], 0.1); }
  // tombini
  for (const [x, y] of [cp(1.2, 6.5), cp(26, 8.6), wp(80, 1), cp(70, 9)]) { kit.base = M4(x, y, 0.9); kit.box('dark', '#6a4e40', -0.4, 0.4, 0.08, 0.112, -0.3, 0.3); } I();

  // cabina elettrica in cemento con le griglie
  const mid = (x, k) => { const p = w(x, 5 + 0.1), q = e(Math.min(Le, x * Le / Lw), 5); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  const green = '#8e9aa0';
  { const p = mid(13, 0.4), rot = Math.atan2(dw[1], dw[0]); kit.base = M4(...p, rot);
    kit.box('conc', '#d6d3ca', -2.1, 2.1, 0, 2.75, -1.35, 1.35); kit.box('conc', '#b4b0a6', -2.25, 2.25, 2.75, 2.92, -1.5, 1.5);
    for (const z of [-1.36, 1.36]) for (const x of [-1.2, 1.2]) for (const y of [0.45, 2.05]) { kit.box('metal', green, x - 0.5, x + 0.5, y, y + 0.4, z - 0.02, z + 0.02); for (let q = 0; q < 4; q++) kit.box('dark', '#4c565c', x - 0.46, x + 0.46, y + 0.05 + q * 0.09, y + 0.08 + q * 0.09, z - 0.03, z + 0.03); }
    kit.box('metal', green, 2.09, 2.13, 0.05, 2.15, -0.5, 0.5); kit.box('matte', '#e8c020', 2.13, 2.14, 1.4, 1.65, -0.14, 0.14);
    I(); col.addPolygon(boxPolyRot(p[0], -p[1], 2.1, 1.35, rot), 2.9); }
  // lampioni a due bracci (palo zincato, armature a disco piatto)
  world.extraLamps = [];
  const lamp2 = (x, y, rot) => {
    kit.base = M4(x, y, rot);
    const p = new THREE.CylinderGeometry(0.06, 0.1, 8.4, 8); p.translate(0, 4.2, 0); kit.add('metal', p, '#8d979e');
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6); g.rotateZ(Math.PI / 2 + s * 0.16); g.translate(s * 0.72, 8.46, 0); kit.add('metal', g, '#8d979e'); const h = new THREE.SphereGeometry(0.3, 10, 6); h.scale(1.25, 0.35, 0.75); h.translate(s * 1.6, 8.6, 0); kit.add('metal', h, '#6d767c'); kit.box('glass', '#eef0e6', s * 1.6 - 0.2, s * 1.6 + 0.2, 8.49, 8.52, -0.13, 0.13); }
    I(); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 8); world.extraLamps.push({ x, y, ang: 0, bulb: new THREE.Vector3(x, 8.3, -y) });
  };
  lamp2(...w(3.2, 1.2), 0.5); lamp2(...mid(W1 * 0.62, 0.5), 0.5); lamp2(...e(Le - 24, 0.9), 0.5); lamp2(...e(Le - 6.5, 1), 0.5);
  { const p = bAt(-5.6, -4.1); lamp2(...p, brot); }
  // cestini verdi col coperchio, cassonetto giallo
  for (const [x, y] of [e(4.5, 0.8), e(Le - 8.5, 0.6), w(W0 - 1.2, 0.8)]) { kit.base = M4(x, y, 0.4); const g = new THREE.CylinderGeometry(0.2, 0.17, 0.5, 12); g.translate(0, 0.75, 0); kit.add('matte', g, '#1f4a3a'); const l = new THREE.CylinderGeometry(0.23, 0.23, 0.06, 12); l.translate(0, 1.12, 0); kit.add('matte', l, '#b9b4a0'); kit.box('metal', '#3a4a44', -0.03, 0.03, 0, 1.12, -0.23, -0.17); I(); }
  { const p = sp(32.4, 2.2); kit.base = M4(...p, 0.45); kit.box('matte', '#e0a020', -0.55, 0.55, 0.15, 1.05, -0.4, 0.4); kit.box('matte', '#c88a18', -0.6, 0.6, 1.05, 1.18, -0.45, 0.45); I(); col.addPolygon(boxPolyRot(p[0], -p[1], 0.6, 0.45, 0.45), 1.2); }
  // cartelli
  const sign = (x, y, fx, fy, kind) => { // rivolto verso (fx, fy)
    kit.base = M4(x, y, 0); const q = new THREE.CylinderGeometry(0.03, 0.03, 2.9, 6); q.translate(0, 1.45, 0); kit.add('metal', q, '#9aa0a5');
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(fx, -fy)).setPosition(x, 0, -y);
    if (kind === 'no') { kit.disk('matte', '#c8202a', 0, 2.55, 0.32, 0.03, 0.05); kit.box('matte', '#f4f4f0', -0.22, 0.22, 2.49, 2.61, 0.05, 0.06); }
    else if (kind === 'P') { kit.box('matte', '#1f5aa8', -0.3, 0.3, 2.25, 2.85, 0.03, 0.05); kit.box('matte', '#f4f4f0', -0.11, -0.03, 2.35, 2.76, 0.05, 0.06); kit.arc('matte', '#f4f4f0', -0.02, 2.65, 0.08, 0.035, 0.055, Math.PI * 2, 4, 12); }
    else if (kind === 'way') { kit.box('matte', '#1f5aa8', -0.42, 0.42, 2.42, 2.68, 0.03, 0.05); kit.box('matte', '#f4f4f0', -0.28, 0.16, 2.52, 2.58, 0.05, 0.06); kit.prism('matte', '#f4f4f0', [[0.14, 2.47], [0.32, 2.55], [0.14, 2.63]], 0.05, 0.06); }
    else { kit.box('matte', '#f2f2ee', -0.2, 0.2, 2.15, 2.75, 0.03, 0.045); kit.disk('matte', '#c8202a', 0, 2.55, 0.15, 0.045, 0.05); kit.disk('matte', '#1f5aa8', 0, 2.55, 0.115, 0.05, 0.055); }
    I();
  };
  sign(...e(3.4, 1.2), -SU[0], -SU[1], 'way'); sign(...w(2.6, 2.4), -SU[0], -SU[1], 'no'); sign(...bAt(-4.9, -4.0), BU[0], BU[1], 'P'); sign(...w(W0 - 0.4, 3.5), -dw[0], -dw[1], 'stop');
  // alberi delle aiuole: aceri rossi attorno alla cabina, frassini giovani verso nord
  const maroon = '#6a2c34';
  for (const [x, k, H] of [[8.5, 0.3, 6.5], [18, 0.25, 7], [20, 0.75, 7.5], [27, 0.5, 6.5], [34, 0.5, 6]]) tree('broad', ...mid(x, k), H, 0.95, maroon, 0.42);
  tree('broad', ...e(Le - 31, 2.6), 5, 0.8, '#4f7a38'); tree('broad', ...e(Le - 20, 1.8), 5.5, 0.9, '#4a7434'); tree('broad', ...e(Le - 11, 1.5), 5.2, 0.9, '#456c30');

  // siepe incolta con la ringhiera lungo il lato ovest e nord
  const hedgeRun = (P, Q, kind, H, D, off) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), k = Math.ceil(L / 3), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]);
    for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; kit.base = M4(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, rot); const l = L / k / 2 + 0.05, h = H * (0.86 + r() * 0.3); hedgeBox(kit, -l, l, 0, h, off, off + D, i % 4 === 2 ? 'ivy' : kind, { ends: [true, true] }); } I(); };
  const west = [wp(-4, 3.9), wp(40, 3.9), wp(49, 8.8), wp(86.5, 8.8), [-440.4, 28.6], [-427.6, 33.8]];
  for (let i = 1; i < west.length; i++) { const P = west[i], Q = west[i - 1]; hoopWall(P, Q, { wall: 0.16, t: 0.12 }); hedgeRun(P, Q, 'wild', 4.9, 1.7, 0.35); }
  for (let t = 0; t < 88; t += 5.5) { const o = (t < 44 ? 5.8 : 10.8) + r() * 1.5, p = wp(t + r() * 2, o); if (r() < 0.55) addTree('broad', p[0], -p[1], 5.5 + r() * 3.5, { w: 1.2, tint: leafTint(['#4f7a34', '#6a8a3a', '#3f6a30'][Math.floor(r() * 3)], 0.64) }); else shrub(p[0], p[1], 4 + r() * 1.5, 1.2, '#5f8a3a'); }
  for (const [x, y, H] of [[-437, 33, 9], [-432, 37, 8]]) tree('broad', x, y, H, 1.2, '#7a8a5a');
  // palo della linea elettrica in fondo al parcheggio
  { const p = [-425.6, 33.2]; kit.base = M4(...p, 0.6); const g = new THREE.CylinderGeometry(0.11, 0.2, 9.5, 8); g.translate(0, 4.75, 0); kit.add('metal', g, '#93a09a'); kit.box('metal', '#8a9690', -0.8, 0.8, 8.9, 9.0, -0.05, 0.05); for (const x of [-0.7, 0, 0.7]) kit.box('matte', '#5a3a30', x - 0.05, x + 0.05, 9.0, 9.2, -0.05, 0.05); I(); trunk(...p, 0.2); }

  // ======================================================== sponda est lungo il parcheggio: rovi, arbusti coi colori d'autunno, pioppo
  const east = (s, o) => { const p = at(s, -(HW(s) + o)); return [p.x, p.y]; };
  for (let s = 2; s < S_BR - 6; s += 1.9) {
    if (s < S_TIP && r() < 0.4) continue;
    const c = r(), p = east(s, 0.9 + r() * 1.2); shrub(...p, 1.3 + r() * 1.3, 1.25, c < 0.12 ? '#b0402a' : c < 0.26 ? '#c08a30' : c < 0.6 ? '#7f9440' : '#567f36', 0.66, -0.35);
  }
  for (let s = S_TIP; s < S_BR - 7; s += 3) { const a = at(s + 1.5, -(HW(s) + 3.1)); kit.base = M4(a.x, a.y, a.rot); hedgeBox(kit, -1.55, 1.55, 0, 2.2 + r() * 1.6, -0.8, 0.8, r() < 0.3 ? 'photinia' : 'wild', { ends: [true, true] }); } I();
  for (const [a, o, sp2, H, w2, c] of [[8, 4.5, 'broad', 12, 1.25, '#3f6a2e'], [14, 5.4, 'broad', 9, 1.1, '#5a8a3a'], [27, 5, 'broad', 8, 1.0, '#8a9a70'], [40, 4.6, 'bush', 5, 1.2, '#6a8a3a'], [52, 5, 'broad', 8.5, 1.05, '#7f9470'], [64, 4.4, 'broad', 7, 1.1, '#4f7a34'], [76, 4.8, 'broad', 16, 0.75, '#6f9440'], [81, 5.6, 'broad', 13, 0.8, '#7f9c50']]) tree(sp2, ...east(S_BR - a, o), H, w2, c);
  for (let s = 6; s < S_TIP - 4; s += 5) { const p = at(s + r() * 3, HW(s) + 1.1 + r()); shrub(p.x, p.y, 1.2 + r() * 1.3, 1.2, r() < 0.3 ? '#8a9440' : '#567f36', 0.66, -0.2); }
  // barriere invisibili lungo il ciglio dove c'è solo vegetazione
  const guard = (s0, s1, sd, o) => { for (let s = s0; s < s1 - 0.1; s += 6) { const q = Math.min(s1, s + 6), a = at(s, sd * (HW(s) + o(s))), b = at(q, sd * (HW(q) + o(q))); lineCol(a.x, a.y, b.x, b.y); } };
  guard(0, S_TIP, 1, (s) => bankW(s) + 0.1); guard(0, S_BR - 3.8, -1, (s) => bankE(s) + 0.1);

  // ======================================================== tratto del cortile: muro di conci, staccionata, filare sulla sponda est
  { // coronamento dei conci
    for (let s = S_BR + 4.2; s < S_FOOT - 1.6; s += 1.15) { const p = at(s + 0.55, HW(s) + 0.2); kit.base = M4(p.x, p.y, p.rot + (r() - 0.5) * 0.06); const c = 150 + r() * 35; kit.box('conc', `rgb(${c | 0},${(c - 6) | 0},${(c - 20) | 0})`, -0.55, 0.55, -0.12, 0.1 + r() * 0.07, -0.26, 0.28); }
    for (let s = S_BR + 5; s < S_FOOT - 2; s += 0.8) { const p = at(s, -HW(s) - 0.05 - r() * 0.15); kit.base = M4(p.x, p.y, r() * 3, topE(s)); const g = new THREE.IcosahedronGeometry(0.12 + r() * 0.14, 1); g.scale(1.4, 0.7, 1); kit.add('conc', g, ['#a8a292', '#8e8878', '#b4ad9c'][Math.floor(r() * 3)]); } I();
  }
  const woodFence = (s0, s1, sd, o, color, round) => {
    const N = Math.round((s1 - s0) / 2);
    for (let i = 0; i < N; i++) {
      const s = s0 + (s1 - s0) * (i + 0.5) / N, p = at(s, sd * (HW(s) + o)), l = (s1 - s0) / N / 2 + 0.06; kit.base = M4(p.x, p.y, p.rot);
      const ys = round ? [0.55, 1.02] : [0.28, 0.62, 1.0];
      for (const y of ys) { if (round) { const g = new THREE.CylinderGeometry(0.06, 0.06, l * 2, 8); g.rotateZ(Math.PI / 2); g.translate(0, y, 0); kit.add('matte', g, color); } else kit.box('matte', color, -l, l, y, y + (y > 0.9 ? 0.09 : 0.1), y > 0.9 ? -0.06 : -0.03, y > 0.9 ? 0.06 : 0.02); }
      kit.box('matte', round ? '#7a6a4c' : '#5f5238', -l - 0.05, -l + 0.05, 0, 1.02, -0.05, 0.05);
      if (!round) for (let k = -l; k < l; k += 0.16) kit.box('matte', '#a8aca2', k - 0.002, k + 0.002, 0.05, 0.98, -0.045, -0.04);
    }
    I(); guard(s0, s1, sd, () => o);
  };
  woodFence(S_BR + 4.6, S_FOOT - 1.6, 1, 0.75, '#75684a', false); woodFence(S_BR + 4.8, S_FOOT - 1.6, -1, 2.3, '#8a7a58', true);
  // vialetto chiaro lungo la sponda est
  { const P = [], Q = []; for (let s = S_BR + 4; s <= S_FOOT + 1; s += 3) { P.push(east(s, 6.2)); Q.push(east(s, 8.2)); } flat('gravel', '#9a9486', [...P, ...Q.reverse()], 0.05, 4); }
  for (const [s, o, sp2, H, w2, c, l] of [[6.5, 1.1, 'broad', 11, 1.2, '#4a7030', 0.62], [12, 3.6, 'broad', 12, 1.15, '#4f7f34', 0.66], [17.5, 4.2, 'fir', 12, 0.95, '#5a4a38', 0.5], [23, 3.4, 'broad', 9, 1.2, '#558a38', 0.66]]) tree(sp2, ...east(S_BR + s, o), H, w2, c, l);
  { const p = east(S_BR + 6.5, 1.1); kit.base = M4(...p, 0.4); hedgeBox(kit, -0.38, 0.38, 0, 5.2, -0.38, 0.38, 'ivy', { ends: [true, true] }); I(); } // edera sul tronco
  for (let s = S_BR + 8; s < S_FOOT - 3; s += 3.4) shrub(...east(s, 1.2 + r() * 0.6), 0.5 + r() * 0.5, 1.3, '#5f7f3a', 0.66, -0.25);

  // passerella in cemento con la ringhiera, dal cortile al vialetto del mulino
  { const p = at(S_FOOT), rot = p.rot + Math.PI / 2; kit.base = M4(p.x, p.y, rot);
    kit.box('conc', '#b8b4a8', -3.4, 3.4, -0.42, 0.07, -1.35, 1.35); for (const x of [-2.1, 2.1]) kit.box('conc', '#8e8a7e', x - 0.5, x + 0.5, BED, -0.42, -1.2, 1.2);
    for (const z of [-1.25, 1.25]) railing(kit, -3.2, 3.2, 0.07, z, 1.0, 0.13, '#8d9296'); I();
    for (const z of [-1.25, 1.25]) { const a = at(S_FOOT + z, 3.2), b = at(S_FOOT + z, -3.2); lineCol(a.x, a.y, b.x, b.y, 0.1); }
    // ringhiere di raccordo fra la passerella e i muri degli edifici
    for (const sd of [1, -1]) { const a = at(S_FOOT + 1.3, sd * 2.75), b = at(S_HOUSE + 2, sd * 2.6), L = Math.hypot(b.x - a.x, b.y - a.y); kit.base = M4((a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(b.y - a.y, b.x - a.x)); railing(kit, -L / 2, L / 2, 0, 0, 1.0, 0.13, '#8d9296'); I(); lineCol(a.x, a.y, b.x, b.y, 0.1); } }
  // verso via Roma: muretto di mattoni a est, parapetto di cemento a ovest, guardrail arrugginito sulla strada
  { const S2 = S_HOUSE + 15.2; for (const [sd, mat, c, h, y0] of [[-1, 'oldbrick', '#e2b49c', 0.95, -0.1], [1, 'conc', '#aaa698', BEDY + 0.3, BEDY - 0.1]]) { const a = at(S2, sd * (HW(S2) + 0.18)), b = at(LEN, sd * (HW(LEN) + 0.18)), L = Math.hypot(b.x - a.x, b.y - a.y); kit.base = M4((a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(b.y - a.y, b.x - a.x)); kit.box(mat, c, -L / 2, L / 2, y0, h, -0.16, 0.16); kit.box('conc', '#9a968a', -L / 2, L / 2, h, h + 0.08, -0.2, 0.2); I(); if (sd < 0) lineCol(a.x, a.y, b.x, b.y, 0.2); } // a ovest il cordolo basso sul fondo dell'aiuola (foto r2)
    const p = at(LEN + 0.0), rr = p.rot + Math.PI / 2; kit.base = M4(p.x + p.tx * 0.2, p.y + p.ty * 0.2, rr); for (const x of [-4, -2, 0, 2, 4]) kit.box('metal', '#6a4a38', x - 0.05, x + 0.05, 0, 0.8, -0.05, 0.05); kit.box('metal', '#a89a88', -4.4, 4.4, 0.5, 0.78, 0.05, 0.09); kit.box('metal', '#7a5a44', -4.4, 4.4, 0.61, 0.67, 0.09, 0.12); I(); const a = at(LEN, 4.4), b = at(LEN, -4.4); lineCol(a.x, a.y, b.x, b.y, 0.2); }

  // ======================================================== cortile
  const yw = (s) => { const p = at(s, HW(s) + 0.42); return [p.x, p.y]; };
  const wallY = [bAt(-3.9, 3.9), [-375.9, -48.7], [-392.6, -56.9]];
  flat('yard', '#b6b1a5', [wallY[0], wallY[1], wallY[2], [-390.5, -61.9], [-380.6, -74.6], [-373.3, -71.3], [-369.1, -80.8], [-366.7, -84.7], [-361.9, -83.3], [-345.8, -75.8], yw(S_FOOT + 1), yw(S_FOOT - 8), yw(S_BR + 16), yw(S_BR + 5)], 0.04, 5);
  flat('gravel', '#a39d90', [[-369.3, -80.6], [-366.7, -84.6], [-361.9, -83.1], [-346, -75.6], yw(S_FOOT + 1.2), yw(S_FOOT - 10), [-371.6, -67.2], [-373.2, -71.2]], 0.055, 4);
  lawn([[-381.4, -51.6], [-392.2, -57], [-390.3, -62.3], [-380.6, -74.4], [-373.6, -71.2], [-375.8, -64]], 0.06);
  hoopWall(wallY[0], wallY[1], { wall: 0.55 }); hoopWall(wallY[1], wallY[2], { wall: 0.55 });
  // cunetta erbosa col cordolo fra la strada e il muretto
  { const s0 = sp(0.5, 3.15), s1 = sp(33.5, 3.15); lawn([bAt(-4.4, 3.35), [-375.8, -48.3], [-392.4, -56.4], sp(33.5, 4.3), s1, s0], 0.1); curb(bAt(-4.4, 3.3), s0); curb(s0, s1); }
  // vasi lungo la staccionata
  for (let s = S_BR + 9, i = 0; s < S_FOOT - 2; s += 3.1, i++) { const p = at(s, HW(s) + 1.35); kit.base = M4(p.x, p.y); const g = new THREE.CylinderGeometry(0.2, 0.15, 0.32, 12); g.translate(0, 0.2, 0); kit.add('matte', g, i % 3 === 1 ? '#3a3a38' : i % 3 ? '#a8603e' : '#e6e4de'); I(); shrub(p.x, p.y, 0.9 + r() * 0.5, 0.8, i % 2 ? '#5f8a3a' : '#7a9a4a', 0.66, 0.3); }
  // fico sull'angolo del ponte, i due alberelli davanti al muretto, il caco, la palma nel giardino roccioso, la siepe a cilindro
  addTree('bush', -372.6, 48.6, 3.9, { w: 1.0, tint: leafTint('#4f7f3c', 0.62) }); trunk(-372.6, -48.6);
  tree('broad', -380.0, -53.2, 2.9, 1.0, '#8a9a44'); tree('broad', -384.2, -55.2, 3.0, 1.1, '#5f8a3a'); tree('broad', -389.6, -58.8, 6.2, 1.1, '#3f6a2e', 0.6);
  addTree('palm', -384.6, 64.2, 4.2, { tint: leafTint('#5d7d35', 0.66) }); trunk(-384.6, -64.2);
  { kit.base = M4(-383.0, -57.2, 0.5); hedgeBox(kit, -0.45, 0.45, 0, 2.3, -0.45, 0.45, 'box', { ends: [true, true] }); I(); col.addPolygon(boxPolyRot(-383, 57.2, 0.55, 0.55, 0.5), 1.8); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = -383.8 + Math.cos(a) * 2.1, y = -61.6 + Math.sin(a) * 1.4; kit.base = M4(x, y, r() * 3); const g = new THREE.IcosahedronGeometry(0.22 + r() * 0.16, 0); g.scale(1.2, 0.8, 1); kit.add('matte', g, ['#a8a49a', '#8e8a80', '#c2beb2'][i % 3]); } I();
  flat('matte', '#3c4c50', Array.from({ length: 14 }, (_, i) => [-383.8 + Math.cos(i / 14 * 6.283) * 1.5, -61.6 + Math.sin(i / 14 * 6.283) * 0.9]), 0.11);
  shrub(-385.4, -60.8, 1.1, 1.2, '#8a3a34'); shrub(-382.2, -60.6, 1.0, 1.2, '#7a8a3a'); shrub(-380.4, -65.6, 1.2, 1.3, '#9aaa48'); shrub(-379, -68.6, 1.3, 1.3, '#6a8a3a');
  // damigiane verdi vicino alla tettoia
  for (const [x, y, c] of [[-371.2, -70.4, '#3f8f7c'], [-370.6, -71.2, '#4f8a4a'], [-370.0, -72.0, '#c8ccc6'], [-369.4, -72.9, '#3a6a4c']]) { kit.base = M4(x, y); const b = new THREE.SphereGeometry(0.22, 12, 10); b.translate(0, 0.28, 0); kit.add('glass', b, c); const k = new THREE.CylinderGeometry(0.05, 0.08, 0.16, 8); k.translate(0, 0.54, 0); kit.add('glass', k, c); } I();

  // ======================================================== davanti su via Roma: prato ribassato, muro col pozzetto, cortile in ghiaia
  {
    const LM = (u, v, rot = 0, h = 0) => { const [x, y] = LP(u, v); return M4(x, y, 0.287 + rot, h); }; // x lungo via Roma, z verso sud
    // prato in pendenza: griglia che segue lawnY (ci cresce l'erba, che legge la quota da groundY)
    { const nu = 32, nv = 50, g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { const a = P.getX(i) + 0.5, b = P.getY(i) + 0.5, u = LAWN.u0 + a * (LAWN.u1 - LAWN.u0), v = LAWN.v0 + b * (LAWN.v1 - LAWN.v0), [x, y] = LP(u, v);
        P.setXYZ(i, x, (inR(u, v, TROUGH) ? -0.95 : lawnY(u, v)) + 0.03, -y); uv.setXY(i, x / 8, y / 8); }
      { const ix = g.index.array, keep = []; // via i triangoli sul pozzetto: lì c'è il fondo di cemento, non il prato
        for (let i = 0; i < ix.length; i += 3) { let cu = 0, cv = 0; for (let k = 0; k < 3; k++) { const [uu, vv] = LU(P.getX(ix[i + k]), -P.getZ(ix[i + k])); cu += uu / 3; cv += vv / 3; } if (!inR(cu, cv, TROUGH)) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
        g.setIndex(keep); }
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4c5c3a', map: T.ground, roughness: 1, side: THREE.DoubleSide }));
      m.receiveShadow = true; scene.add(m); world.grassSources?.push({ mesh: m, kind: 'park', flat: true }); } // scavato: nella maschera dell'erba va schiacciato (grass.js)
    // muro di contenimento del cortile, col cordolo sopra, e la ringhiera nera a due correnti (foto r3, r4)
    { kit.base = LM(LAWN.u1 + 0.12, LAWN.v0); kit.box('conc', '#aca898', -0.12, 0.12, -1.65, 0.12, -(32.2 - LAWN.v0), 0); kit.box('conc', '#bdb9ad', -0.16, 0.16, 0.12, 0.2, -(32.2 - LAWN.v0), 0);
      const Lr = 31.6 - LAWN.v0 - 0.2;
      for (let z = 0.2; z <= Lr + 0.01; z += 1.6) kit.box('metal', '#26282a', -0.025, 0.025, 0.2, 1.15, -z - 0.025, -z + 0.025);
      for (const y of [0.62, 1.12]) kit.box('metal', '#26282a', -0.022, 0.022, y, y + 0.04, -Lr - 0.2, -0.2);
      I(); const [x0, y0] = LP(LAWN.u1 + 0.12, LAWN.v0), [x1, y1] = LP(LAWN.u1 + 0.12, 32.2); lineCol(x0, y0, x1, y1, 0.15, 1.2); }
    // pozzetto in cemento all'imbocco, col tombino scuro sotto la strada
    { kit.base = LM(TROUGH.u0, TROUGH.v0); const W = TROUGH.u1 - TROUGH.u0, Lt = TROUGH.v1 - TROUGH.v0;
      kit.box('conc', '#9a968a', 0, W, TROUGH.y - 0.15, TROUGH.y, -Lt, 0); kit.box('conc', '#aca898', -0.18, 0, TROUGH.y, -0.15, -Lt, 0); kit.box('conc', '#aca898', -0.18, W, TROUGH.y, -0.15, -Lt - 0.18, -Lt);
      kit.box('conc', '#aca898', -0.18, W, TROUGH.y, 0.05, -0.02, 0.2); kit.halfDisk('matte', '#0c0e0d', W / 2, TROUGH.y, 0.38, -0.025, -0.02);
      for (let k = 0; k < 6; k++) kit.box('matte', ['#3e5a2c', '#5a7a3a', '#6a5a3e'][k % 3], 0.05 + r() * 0.6, 0.25 + r() * 0.6, TROUGH.y, TROUGH.y + 0.04, -0.3 - k * 0.65, -0.1 - k * 0.65); I(); }
    // aiuola sul cortile lungo la ringhiera: arbusti verdi chiari e foglie lunghe; l'arbusto potato a colonna davanti alla porta
    for (let v = 19.4; v < 30.8; v += 0.9 + r() * 0.8) shrub(...LP(49.4 + (r() - 0.5) * 0.25, v), v < 24 ? 0.9 + r() * 0.4 : 0.55 + r() * 0.4, 0.75, r() < 0.7 ? '#6a9a3a' : '#4e7a32', 0.7);
    for (const v of [19.2, 24.4]) shrub(...LP(49.3, v), 0.7, 0.5, '#5a8a4a', 0.6);
    { kit.base = LM(50.35, 31.1); hedgeBox(kit, -0.3, 0.3, 0, 1.6, -0.3, 0.3, 'box', { ends: [true, true] }); I(); }
    // cortile in ghiaia bianca fino ai garage, con la fioriera davanti al secondo
    flat('gravel', '#d4cfc2', [LP(48.95, 18.35), LP(BU0 - 0.12, 18.35), LP(BU0 - 0.12, frontV(BU0 - 0.12)), LP(49.05, 31.9)], 0.05, 4);
    // aiuola ribassata: ghiaia sul fondo, muro verso il cortile con la ringhiera nera, muro sotto il ciglio col guardrail
    flat('gravel', '#c4bfb2', BEDPOLY(), BEDY + 0.03, 4);
    flat('conc', '#b4b0a4', [LP(BU0 - 0.12, 18.35), LP(bedEdgeU(BV0) + 0.3, 18.35), LP(bedEdgeU(BV0) + 0.3, BV0), LP(BU0 - 0.12, BV0)], 0.045, 3); // ciglio sotto il guardrail
    { const vN = frontV(BU0); kit.base = LM(BU0 - 0.12, BV0 - 0.12); kit.box('conc', '#aca898', -0.12, 0.12, BEDY - 0.05, 0.12, -(vN - BV0 + 0.12), 0); kit.box('conc', '#bdb9ad', -0.16, 0.16, 0.12, 0.2, -(vN - BV0 + 0.12), 0);
      for (let z = 0.3; z <= vN - BV0 - 0.2; z += 1.6) kit.box('metal', '#26282a', -0.025, 0.025, 0.2, 1.15, -z - 0.025, -z + 0.025);
      for (const y of [0.62, 1.12]) kit.box('metal', '#26282a', -0.022, 0.022, y, y + 0.04, -(vN - BV0 - 0.1), -0.3); I();
      const [x0, y0] = LP(BU0 - 0.12, BV0), [x1, y1] = LP(BU0 - 0.12, vN); lineCol(x0, y0, x1, y1, 0.15, 1.2);
      kit.base = LM(BU0, BV0 - 0.1); kit.box('conc', '#aca898', 0, bedEdgeU(BV0) - BU0, BEDY - 0.05, 0.04, -0.1, 0.1); I(); }
    for (const [u, v, h, c] of [[61.2, 23.0, 1.3, '#4e7a32'], [62.8, 27.5, 1.1, '#5a8a3a'], [61.0, 30.8, 0.9, '#6a8a3a']]) shrub(...LP(u, v), h, 1.1, c, 0.62, BEDY);
    { const [x, y] = LP(63.6, 24.6); addTree('broad', x, -y, 2.6, { w: 0.8, tint: leafTint('#7d8f6a', 0.66), y: BEDY }); } // olivo
    { const P = B.get(HOUSE).poly, g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b))), { depth: 1.35, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, BEDY - 0.15, 0); I(); kit.add('plaster', g, '#cfc7b0'); } // zoccolo fino all'aiuola
    { kit.base = LM(58.4, 33.4); kit.box('conc', '#c8c4b8', -0.35, 0.35, 0.05, 0.38, -0.22, 0.22); I(); shrub(...LP(58.4, 33.4), 0.45, 0.8, '#6a8a3a', 0.6, 0.38); }
    // scaletta in cemento dal ciglio della strada giù nel prato, accanto alla fine della siepe
    { kit.base = LM(33.6, LAWN.v0); for (let k = 0; k < 5; k++) kit.box('conc', '#b6b2a6', 0, 1.1, -0.9 + 0.18 * (4 - k) - 0.18, -0.9 + 0.18 * (5 - k), -(k + 1) * 0.42, -k * 0.42);
      kit.box('conc', '#a8a496', -0.15, 0, -0.95, 0.15, -2.2, 0); I(); }
    // siepe di lauro sul cordolo lungo la strada, davanti al giardino della villa, e la magnolia grande (foto r4, r5)
    // tratti di siepe fra i varchi della villa: il cancello scorrevole (u 13.2-16.8) e il pilastro col citofono stanno in
    // romaovest.js, come il cancelletto (u 25.4-26.4) col pilastrino delle cassette
    for (const [u0, u1] of [[9.4, 13.0], [17.3, 24.9], [26.8, 33.4]]) { kit.base = LM(u0, 18.7); kit.box('conc', '#b9b5aa', 0, u1 - u0, 0, 0.22, -0.55, 0); hedgeBox(kit, 0, u1 - u0, 0.2, 1.6, -0.5, -0.02, 'laurel', { ends: [true, true] }); I();
      const [x0, y0] = LP(u0, 18.45), [x1, y1] = LP(u1, 18.45); lineCol(x0, y0, x1, y1, 0.3, 1.5); }
    // abete rosso sul prato davanti alla casetta (sta in basso con il prato), damigiane e bidoni blu
    { const [x, y] = LP(41.2, 27.2); addTree('fir', x, -y, 14, { w: 0.95, tint: leafTint('#2e4a28', 0.6), y: lawnY(41.2, 27.2) }); trunk(x, y, 0.4); }
    for (const [u, v] of [[39.6, 33.2], [40.3, 33.9], [39.2, 34.6]]) { kit.base = LM(u, v, 0, lawnY(u, v)); const g = new THREE.CylinderGeometry(0.28, 0.28, 0.85, 12); g.translate(0, 0.42, 0); kit.add('matte', g, '#2a5aa8'); I(); }
  }
  // ======================================================== edifici
  const setH = (bd, h) => { bd.h = h; if (bd.collider) bd.collider.height = h; };
  const ctx = makeCtx(world, 600);
  house(kit, B.get(HOUSE), r); setH(B.get(HOUSE), 14);
  portico(kit, B.get(PORTICO)); setH(B.get(PORTICO), 6.3);
  brickShed(kit, B.get(SHED), r); setH(B.get(SHED), 5.2);
  for (const [id, h] of GARAGES) { // garage e muri in blocchi di cemento a filo della strada d'ingresso
    const bd = B.get(id), poly = bd.poly.map(W);
    for (const ed of edgesOf(poly)) { const F = facadeFrame(ed.A, ed.B, ed.N); kit.base = F.M; blockWall(kit, F.len, h); }
    I(); flatCap(kit, 'matte', '#7a766c', poly, h); setH(bd, h);
  }
  { // passaggio coperto fra la casa e il mulino, a cavallo della roggia
    const bd = B.get(PASSAGE), ob = obb(bd.poly.map(W)); kit.base = ob.M; const L = ob.L / 2, D = ob.W / 2;
    kit.box('conc', '#b0aa9c', -L, L, 0.0, 0.28, -D, D); for (const z of [-D, D]) { railing(kit, -L, L, 0.28, z, 0.95, 0.4, '#a09888'); kit.box('conc', '#b8b2a4', -L, L, 0.85, 0.97, z - 0.04, z + 0.04); for (const x of [-L * 0.5, L * 0.5]) kit.box('matte', '#6a5a48', x - 0.07, x + 0.07, 0.28, 2.9, z - 0.07, z + 0.07); }
    const g = new THREE.BoxGeometry(L * 2, 0.08, D * 2 + 0.9); g.rotateX(0.14); g.translate(0, 3.0, 0); kit.add('roof', g, '#8a6a58'); I(); setH(bd, 3.3);
  }

  I(); kit.build(scene, mats);
}

function blockWall(kit, L, h) { // blocchi di cemento, uv in metri
  const g = new THREE.BoxGeometry(L, h, 0.2), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 1.6, uv.getY(i) * h / 1.6);
  g.translate(L / 2, h / 2, -0.1); kit.add('block', g, '#a39f95'); kit.box('conc', '#8d897e', -0.05, L + 0.05, h, h + 0.1, -0.3, 0.06);
}
function win(kit, x, y, w, h, o = {}) { // x, y = centro; telaio chiaro, eventuale tapparella o inferriata
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, f = o.frame || '#e8e6de';
  kit.box('glass', o.glass || '#1b2127', x0, x1, y0, y1, 0, 0.03);
  if (o.shut) kit.box('slats', o.shut, x0, x1, y0 + h * (o.open || 0), y1, 0.03, 0.055);
  else { kit.box('matte', f, x - 0.03, x + 0.03, y0, y1, 0.03, 0.06); for (const [a, b] of [[x0, x0 + 0.06], [x1 - 0.06, x1]]) kit.box('matte', f, a, b, y0, y1, 0.03, 0.06); }
  if (o.sill !== false) kit.box('matte', o.trim || '#d4d0c4', x0 - 0.08, x1 + 0.08, y0 - 0.08, y0, 0, 0.12);
  if (o.grate) { for (let k = x0 + 0.1; k < x1; k += 0.13) kit.box('dark', '#3a3a38', k - 0.01, k + 0.01, y0, y1, 0.08, 0.1); for (const yy of [0.33, 0.66]) kit.box('dark', '#3a3a38', x0, x1, y0 + h * yy, y0 + h * yy + 0.02, 0.08, 0.1); }
}
// Casa a quattro piani in fondo al cortile. Vista dal cortile: a sinistra (verso la roggia) il corpo grigio scrostato, a destra
// quello giallo col vano scale in vetrocemento; la fascia bassa è ridipinta di bianco (foto recente).
function house(kit, bd, r) {
  const P = bd.poly.map(W), F = facadeFrame(P[4], P[3], [-0.4226, -0.9063]), L = F.len, D = 10, X = 6.5, H1 = 11.9, H2 = 12.5, WH = 6.0;
  const N = F.M, S = N.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(L, 0, -D)), E = N.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(0, 0, -D)), O = N.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(L, 0, 0));
  const grey = '#a8a69c', yellow = '#e0cf98', white = '#eeeeea', cream = '#e2d8bf';
  kit.base = N;
  kit.box('plaster', grey, 0, X, -2.5, H1, -D, 0); kit.box('plaster', yellow, X, L, 0, H2, -D, 0);
  kit.box('plaster', white, -0.015, X, 0, WH, -0.4, 0.015); kit.box('plaster', white, X, L + 0.015, 0, WH, -0.4, 0.02);
  // macchie e colature del corpo grigio
  for (let i = 0; i < 46; i++) { const x = r() * (X - 0.9), y = WH + r() * (H1 - WH - 1.2), w = 0.15 + r() * 0.8; kit.box('plaster', r() < 0.6 ? '#9a988e' : '#b2afa4', x, x + w * 0.6, y, y + 0.4 + r() * 1.5, 0, 0.006 + r() * 0.004); }
  for (const x of [1.65, 4.6]) { // corpo grigio: due assi di finestre
    win(kit, x, 9.7, 0.85, 1.45, { trim: '#9a978c', frame: '#8a8478', shut: x > 3 ? '#8a8a84' : null, open: 0.55 }); win(kit, x, 6.95, 0.85, 1.45, { trim: '#9a978c', frame: '#8a8478', shut: x > 3 ? '#a8663c' : null });
    win(kit, x, 3.95, 0.95, 1.45, { frame: '#c8a860' });
  }
  win(kit, 1.65, 1.3, 1.0, 1.7, { frame: '#f0f0ea' }); kit.box('slats', '#4a3832', 3.7, 5.6, 0, 2.15, 0.015, 0.06); kit.box('matte', '#6a5a50', 4.62, 4.68, 0, 2.15, 0.06, 0.07);
  const sh = '#bfc6d0';
  for (const [i, y] of [4.1, 7.35, 10.55].entries()) {
    win(kit, 8.2, y, 1.25, 1.55, { shut: sh, open: 0.06 }); win(kit, 13.2, y, 1.25, 1.55, { shut: i === 0 ? null : sh, open: i === 2 ? 0.4 : 0.1, grate: i === 0 });
    for (const x of [10.35, 11.35]) win(kit, x, y + 0.35, 0.72, 0.78, { frame: '#b8bcc0' });
  }
  kit.box('dark', '#17181a', 7.1, 8.35, 0, 2.0, 0.02, 0.035); kit.box('slats', '#8a7c76', 8.35, 9.6, 0, 2.0, 0.02, 0.07); kit.box('matte', '#d0ccc0', 7.0, 9.7, 2.0, 2.1, 0.02, 0.06);
  win(kit, 11.4, 1.25, 0.9, 0.65, { grate: true }); win(kit, 16.1, 1.2, 1.0, 1.0, { grate: true });
  kit.box('matte', '#8f9088', X - 0.05, X + 0.05, 0, H1, 0.02, 0.1); kit.box('metal', '#b8b4a8', 9.85, 9.93, 0, H2, 0.02, 0.1); // pluviale
  // vano scale: due fasce di vetrocemento col telaio crema
  for (const [a, b] of [[14.75, 15.85], [16.1, 17.2]]) {
    kit.box('matte', '#8f9484', a, b, 4.95, 12.1, 0.0, 0.03); kit.box('matte', '#d8c88e', a - 0.1, a, 4.85, 12.2, 0, 0.09); kit.box('matte', '#d8c88e', b, b + 0.1, 4.85, 12.2, 0, 0.09);
    for (let y = 4.95; y <= 12.1; y += 0.286) kit.box('matte', '#d0c69c', a, b, y, y + 0.035, 0.03, 0.06); for (let x = a; x <= b + 0.01; x += 0.22) kit.box('matte', '#d0c69c', x - 0.016, x + 0.016, 4.95, 12.1, 0.03, 0.06);
  }
  // ingresso rialzato: terrazzino con la ringhiera, pensilina di tegole, scala esterna, porta e finestra
  kit.box('conc', '#c4c0b4', 14.4, 17.7, 2.15, 2.35, 0, 1.2); railing(kit, 14.4, 17.7, 2.35, 1.15, 0.95, 0.13, '#2a2a28'); kit.base = N.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(17.65, 0, 0)); railing(kit, 0, 1.15, 2.35, 0, 0.95, 0.13, '#2a2a28'); kit.base = N;
  { const g = new THREE.BoxGeometry(3.7, 0.08, 1.35); g.rotateX(0.22); g.translate(16.0, 4.72, 0.62); kit.add('roof', g, '#7a5a4a'); }
  kit.box('matte', '#6a4a34', 14.9, 15.8, 2.35, 4.4, 0.02, 0.06); win(kit, 16.8, 3.55, 1.1, 1.1, { grate: true });
  for (let i = 0; i < 12; i++) kit.box('conc', '#cfcabd', 11.4 + i * 0.25, 11.4 + (i + 1) * 0.25, Math.max(0, i * 0.19 - 0.2), (i + 1) * 0.195, 0.1, 1.15);
  for (let i = 0; i <= 12; i += 1) kit.box('dark', '#2a2a28', 11.4 + i * 0.25 - 0.012, 11.4 + i * 0.25 + 0.012, i * 0.195, i * 0.195 + 0.95, 1.1, 1.13);
  { const g = new THREE.BoxGeometry(3.85, 0.05, 0.05); g.rotateZ(Math.atan2(2.35, 3)); g.translate(12.9, 2.12, 1.115); kit.add('dark', g, '#2a2a28'); }
  kit.box('matte', '#3a3c3e', 13.6, 14.4, 5.35, 5.6, 0.02, 0.2); // apparecchio sotto la fascia gialla
  hedgeBox(kit, 10.0, 13.4, 0, 1.15, 1.5, 2.5, 'box', { ends: [true, true] });
  // fianco sulla roggia
  kit.base = E; for (const x of [2.2, 5.2, 8]) for (const y of [3.9, 6.9, 9.7]) if ((x * 10 + y | 0) % 3) win(kit, x, y, 0.85, 1.4, { trim: '#9a978c', frame: '#8a8478' });
  for (let i = 0; i < 30; i++) { const x = r() * (D - 1), y = r() * (H1 - 1.4); kit.box('plaster', r() < 0.6 ? '#9a988e' : '#b2afa4', x, x + 0.3 + r() * 0.9, y, y + 0.3 + r() * 1.1, 0, 0.007); }
  // fianco ovest
  kit.base = O; for (const y of [7.35, 10.55]) for (const x of [2.5, 7]) win(kit, x, y, 1.1, 1.4, { shut: sh });
  // prospetto su via Roma: a sinistra il corpo bianco coi balconi e le tapparelle arancio, a destra il corpo crema con le finestre scure
  kit.base = S; const XS = L - X;
  kit.box('plaster', '#efece4', 0, XS, 0, H2 - 0.05, 0, 0.015); kit.box('plaster', cream, XS, L, 0, H1 - 0.05, 0, 0.015);
  // intonaco vissuto (foto r2-r4 2025-04): chiazze grigie e ingiallite, colature sotto i davanzali, fascia bassa scura
  // e risalita d'umidità; sul corpo crema le scrostature e lo sporco sotto la gronda
  const smear = (x0, x1, y0, y1, cols, n) => { for (let i = 0; i < n; i++) { const w = 0.25 + r() * 1.3, h = 0.2 + r() * 1.1, x = x0 + r() * (x1 - x0 - w), y = y0 + r() * (y1 - y0 - h); kit.box('plaster', cols[Math.floor(r() * cols.length)], x, x + w, y, y + h, 0.016, 0.019 + r() * 0.004); } };
  smear(0.1, XS - 0.1, 2.6, H2 - 0.4, ['#e8e5dc', '#e3dfd5', '#ebe6d6', '#dedad0'], 20); smear(XS + 0.1, L - 0.1, 2.4, H1 - 0.4, ['#dcd1b6', '#d3c8ad', '#c9bea6', '#e6dcc4'], 22);
  kit.box('plaster', '#cdc8bb', 0, XS, 2.45, 2.75, 0.016, 0.02); kit.box('plaster', '#c4baa2', XS, L, 0, 0.9, 0.016, 0.022); // fascia sopra i garage, zoccolo del corpo crema
  for (let x = XS + 0.2; x < L - 0.3; x += 0.35 + r() * 0.5) kit.box('plaster', r() < 0.5 ? '#b8ae96' : '#c9bea4', x, x + 0.2 + r() * 0.4, 0.9, 0.9 + 0.2 + r() * 0.6, 0.016, 0.024); // risalita d'umidità
  for (const y of [4.3, 7.4, 10.5]) for (const x of [1.6, 5.2, 9.2]) { const h = 0.6 + r() * 1.1; kit.box('plaster', '#dcd8cd', x - 0.45, x - 0.3, y - 0.85 - h, y - 0.85, 0.016, 0.021); kit.box('plaster', '#e2ded3', x + 0.2, x + 0.38, y - 0.85 - h * 0.6, y - 0.85, 0.016, 0.021); } // colature
  for (const x of [XS + 1.7, XS + 4.7]) for (const y of [3.9, 6.9, 9.7]) { const h = 0.5 + r() * 1.0; kit.box('plaster', '#bfb39a', x - 0.5, x - 0.3, y - 0.75 - h, y - 0.75, 0.016, 0.022); kit.box('plaster', '#c8bca2', x + 0.25, x + 0.45, y - 0.75 - h * 0.7, y - 0.75, 0.016, 0.022); }
  kit.box('plaster', '#c9bfa6', XS, L, H1 - 0.75, H1 - 0.05, 0.016, 0.02); kit.box('plaster', '#d8d4c8', 0, XS, H2 - 0.7, H2 - 0.05, 0.016, 0.02); // sporco sotto la gronda
  for (let i = 0; i < 3; i++) { const a = 0.8 + i * 3.5; kit.box('slats', '#b4b0a6', a, a + 2.7, 0, 2.4, 0.015, 0.06); }
  for (const y of [4.3, 7.4, 10.5]) { for (const x of [1.6, 5.2, 9.2]) win(kit, x, y, 1.2, x === 5.2 ? 2.1 : 1.5, { shut: '#d08058', open: x === 5.2 ? 0.25 : 0.1 }); if (y < 10) { kit.box('conc', '#c8c4ba', 3.6, 7.2, y - 1.2, y - 1.05, 0, 1.15); railing(kit, 3.6, 7.2, y - 1.05, 1.1, 0.95, 0.13, '#4a4a46'); } }
  for (const x of [XS + 1.7, XS + 4.7]) { for (const y of [3.9, 6.9, 9.7]) win(kit, x, y, 1.25, 1.35, { frame: '#5a544c', trim: '#cfc4a8' }); win(kit, x, 1.5, 1.2, 1.0, { frame: '#d4d8d4', glass: '#8a948e' }); }
  // tetti a padiglione, più alto quello giallo; comignoli
  const at = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(N); return [v.x, v.z]; };
  for (const [a, b, h] of [[0, X + 0.4, H1], [X, L, H2]]) hipRoof(kit, 'roof', '#80705f', obb([at(a, 0), at(b, 0), at(b, -D), at(a, -D)]), h, { eave: 0.45, pitch: 0.32 });
  kit.base = N;
  for (const [x, z, h, c] of [[4.4, -2.2, 13.9, '#4a4844'], [13.6, -3, 14.6, '#b0a48c'], [9, -6, 14.6, '#b0a48c']]) { kit.box('plaster', c, x - 0.25, x + 0.25, 11.5, h, z - 0.25, z + 0.25); kit.box('matte', '#8a7c6c', x - 0.34, x + 0.34, h, h + 0.12, z - 0.34, z + 0.34); }
  kit.box('metal', '#8a8f94', 10.2, 10.24, 13, 15.4, -4.02, -3.98); for (let i = 0; i < 4; i++) kit.box('metal', '#8a8f94', 9.8, 10.65, 14.7 + i * 0.2, 14.72 + i * 0.2, -4.01, -3.99);
  kit.base = new THREE.Matrix4();
}
// Casetta della rimessa: verso il cortile (nord) il fronte alto chiuso dal telo di plastica grigio; il tetto in coppi a una
// falda scende verso via Roma, dove la casetta sta sul prato ribassato (foto r3, r4 2025-04): muri a intonaco ocra
// slavato, gronda bassa sul lato strada, il comignolo intonacato verso sud-ovest.
function portico(kit, bd) {
  const P = bd.poly.map(W), F = facadeFrame(P[0], P[1], [-0.4307, -0.9025]), L = F.len, D = 9.6, H = 5.9, HS = 3.6, YB = -0.9;
  const OCH = '#d9c39c', OCH2 = '#cdb68e', roofY = (z) => H + 0.1 + (H - HS) * (z / D); // z da 0 (fronte nord) a -D (lato strada)
  kit.base = F.M;
  kit.box('plaster', '#cdc8ba', 0, 0.35, 0, H, -0.35, 0); kit.box('plaster', '#cdc8ba', L - 0.35, L, 0, H, -0.35, 0); kit.box('plaster', '#cdc8ba', 0, L, H - 0.7, H, -0.35, 0);
  for (let x = 0.4, i = 0; x < L - 0.4; x += 0.2, i++) kit.box('matte', i % 2 ? '#a9adae' : '#bfc3c3', x, Math.min(L - 0.36, x + 0.205), 0.04, H - 0.7, -0.14 - (i % 2) * 0.06, -0.1 - (i % 2) * 0.06);
  kit.box('plaster', OCH, 0, L, YB, HS, -D, -D + 0.3); // muro sul lato strada, dal prato fino alla gronda
  for (let i = 0; i < 18; i++) { const x = 0.3 + (i * 0.37) % (L - 0.9), y = YB + 0.3 + ((i * 0.53) % 1) * (HS - YB - 0.8); kit.box('plaster', i % 3 ? OCH2 : '#b8a68a', x, x + 0.25 + (i % 4) * 0.2, y, y + 0.3 + (i % 3) * 0.3, -D - 0.006, -D); } // macchie
  kit.box('matte', '#7a7468', 0, L, YB, YB + 0.35, -D - 0.04, -D + 0.3); // zoccolo umido
  kit.box('metal', '#5a5a56', L - 0.5, L - 0.42, YB, HS - 0.1, -D - 0.08, -D); // pluviale
  for (const x of [0, L - 0.3]) { // fianchi trapezi, dal prato al tetto in pendenza
    const sh = new THREE.Shape([[0, YB], [-D, YB], [-D, HS], [0, H]].map(([p, q]) => new THREE.Vector2(p, q)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x + 0.3, 0, 0); kit.add('plaster', g, OCH);
  }
  kit.box('plaster', '#cdc8ba', 0, L, YB, 0, -0.35, 0); // sotto il fronte, dove il prato scende
  for (const [x, sd] of [[-0.006, -1], [L + 0.006, 1]]) for (let i = 0; i < 14; i++) { // macchie e scrostature sui fianchi
    const z = -0.4 - ((i * 0.61) % 1) * (D - 1.4), w = 0.3 + (i % 4) * 0.25, ytop = HS + (H - HS) * (-(z - w) / D) - 0.3, y = YB + 0.3 + ((i * 0.37) % 1) * Math.max(0.2, ytop - YB - 1.2);
    kit.box('plaster', i % 3 ? OCH2 : '#b8a68a', x - 0.004, x + 0.004, y, Math.min(ytop, y + 0.35 + (i % 3) * 0.35), z - w, z); }
  for (const x of [-0.04, L - 0.26]) kit.box('matte', '#7a7468', x, x + 0.3, YB, YB + 0.35, -D, -0.35); // zoccolo umido sui fianchi
  { const a = Math.atan2(H - HS, D), len = Math.hypot(D + 0.9, (H - HS) * (D + 0.9) / D), g = new THREE.BoxGeometry(L + 0.6, 0.12, len); g.rotateX(-a); g.translate(L / 2, (roofY(0.45) + roofY(-D - 0.45)) / 2 + 0.06, -D / 2); kit.add('roof', g, '#8e5a46');
    kit.box('metal', '#7a6a5a', -0.3, L + 0.3, roofY(-D - 0.45) - 0.12, roofY(-D - 0.45), -D - 0.6, -D - 0.45); } // canale di gronda
  { const zc = -6.6, yr = roofY(zc); kit.box('plaster', '#d8c4a0', 0.5, 1.15, yr - 0.4, yr + 1.3, zc - 0.32, zc + 0.32); kit.box('matte', '#8e7e68', 0.42, 1.23, yr + 1.3, yr + 1.42, zc - 0.4, zc + 0.4); kit.box('roof', '#9a5c46', 0.46, 1.19, yr + 1.42, yr + 1.6, zc - 0.36, zc + 0.36); }
  kit.base = new THREE.Matrix4();
}
function brickShed(kit, bd, r) { // vecchia tettoia: pilastri di mattoni, capriate, lamiera arrugginita; verso nord i muri diroccati
  const P = bd.poly.map(W), F = facadeFrame(P[3], P[0], [0.9146, -0.4044]), L = F.len, D = 7.7, H = 3.5, R = 1.5; // facciata lunga sul cortile; x verso destra = nord
  const br = '#f0c4ac', wood = '#5a4434'; kit.base = F.M;
  const pil = (x, z, h = H) => { kit.box('oldbrick', br, x - 0.28, x + 0.28, 0, h, z - 0.28, z + 0.28); kit.box('plaster', '#c4bca8', x - 0.3, x + 0.3, h - 0.5, h - 0.1, z - 0.3, z + 0.3); };
  for (const x of [0.28, L / 2, L - 0.28]) { pil(x, -0.28); pil(x, -D + 0.28); } pil(L - 0.28, -D / 2, H + R - 0.3); pil(0.28, -D / 2, H + R - 0.3);
  kit.box('oldbrick', '#e6b8a0', 0, L, 0, H, -D, -D + 0.3); kit.box('oldbrick', '#e6b8a0', 0, 0.3, 0, H, -D, 0); kit.box('oldbrick', '#d8a890', L / 2 - 0.12, L / 2 + 0.12, 0, H, -D, -3.2);
  kit.box('matte', '#6b655a', 0, L, 0, 0.05, -D, 0);
  kit.box('oldbrick', '#e6b8a0', L / 2 + 0.3, L - 0.5, 0, 1.6, -0.45, -0.15); kit.box('plaster', '#cfc8b8', L / 2 + 0.3, L - 0.5, 0.5, 1.5, -0.14, -0.12); // muretto della campata destra
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(2.2, 0.14, 0.14); g.rotateZ(s * 0.75); g.translate(L * 0.75 + s * 0.95, H - 0.85, -0.3); kit.add('matte', g, wood); } kit.box('matte', wood, L * 0.75 - 0.08, L * 0.75 + 0.08, 1.6, H, -0.38, -0.22);
  kit.box('matte', wood, -0.2, L + 0.2, H, H + 0.18, -0.4, -0.2); kit.box('matte', wood, -0.2, L + 0.2, H, H + 0.18, -D + 0.2, -D + 0.4); kit.box('matte', wood, -0.2, L + 0.2, H + R - 0.2, H + R, -D / 2 - 0.1, -D / 2 + 0.1);
  for (const x of [0.2, L / 2, L - 0.2]) { kit.box('matte', wood, x - 0.08, x + 0.08, H, H + 0.16, -D, 0); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.14, 0.16, Math.hypot(D / 2, R)); g.rotateX(s * Math.atan2(R, D / 2)); g.translate(x, H + R / 2 + 0.05, -D / 2 + s * D / 4); kit.add('matte', g, wood); } }
  for (const s of [-1, 1]) for (let x = -0.5, i = 0; x < L + 0.4; x += 0.45, i++) { const g = new THREE.BoxGeometry(0.47, 0.04, Math.hypot(D / 2 + 0.6, R * 1.16)); g.rotateX(s * Math.atan2(R, D / 2)); g.translate(x + 0.22, H + R / 2 + 0.2 - 0.12 + (i % 2) * 0.025, -D / 2 + s * (D / 4 + 0.3)); kit.add('metal', g, ['#8a5f4a', '#9a7460', '#7a6a60', '#a08472'][Math.floor(r() * 4)]); }
  // auto d'epoca coperta nella campata sinistra, attrezzi
  kit.box('matte', '#b9bcbc', 1.2, 4.2, 0.15, 0.75, -4.6, -2.9); kit.box('matte', '#c8cbca', 1.9, 3.5, 0.75, 1.25, -4.5, -3.0);
  // testata nord: muro basso intonacato e rudere che prosegue nel giardino
  kit.base = F.M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(L, 0, 0));
  kit.box('oldbrick', '#e6b8a0', 0.5, D - 0.4, 0, 1.5, -0.3, 0); kit.box('plaster', '#c9c3b4', 0.6, D * 0.6, 0.1, 1.35, 0, 0.02);
  for (let x = 0.4; x < D + 1.8; x += 0.42) { const h = 1.05 + 0.9 * Math.abs(Math.sin(x * 0.9)) + r() * 0.3; kit.box('oldbrick', ['#e2b49c', '#cfa088', '#f4d0ba'][Math.floor(r() * 3)], x, x + 0.43, 0, h, 2.5, 2.85); if (r() < 0.4) kit.box('plaster', '#c8c0b0', x, x + 0.43, 0.1, h * 0.7, 2.85, 2.87); if (r() < 0.25) { const g = new THREE.IcosahedronGeometry(0.22, 0); g.translate(x, h, 2.7); kit.add('leaf', g, '#5f7f3a'); } }
  for (let z = 0.2; z < 2.6; z += 0.42) kit.box('oldbrick', '#e0b098', D + 1.5, D + 1.83, 0, 1.9 - z * 0.3 + r() * 0.2, z, z + 0.43);
  kit.base = new THREE.Matrix4();
}
