// Patronato parrocchiale (piazza del Sagrato 5) e tratto di strada stretto accanto al Duomo.
// Rilievo: foto dell'utente e Street View (aprile 2025). Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
//  - corpo arancio del patronato: portone ad arco in legno a spina con la porticina, scala esterna coi murales, porta alta, lapide
//  - casa rosa e grigia accanto, testata bianca verso la rotonda, casa alta a tre piani che sporge sulla strada
//  - fianco sud del Duomo: portale con lunetta, finestre ad arco con inferriate, oculi, meridiana, croce di legno
import * as THREE from 'three';
import { DETAILED, SPEC_H, W, palazzo, makeCtx, mulberry, facadeFrame } from './landmarks.js';
import { oldWall, gateTex, doorTex, slatDoorTex, slabTex, plaqueTex, sundialTex, plateTex, muralSide, muralFront, SIDE_W, SIDE_H, FRONT_W, FRONT_H } from './patronatotex.js';

const PAT = 367674554, PINK = 367675781, TALL = 367675854, GONE = [367671494, 367671748]; // i due corpi bassi di OSM fanno parte della stessa facciata
const FRONT = { A: [12.1, -19.0], B: [24.9, -17.1], N: [-0.147, -0.989] }; // normali in coordinate mondo
const PAT_POLY = [FRONT.A, FRONT.B, [26.1, -24.8], [13.2, -26.6]];
const H = 8.3, GATE_X = 8.2, GATE_R = 1.6; // x dal lato est della facciata
for (const id of [PAT, PINK, TALL]) DETAILED.add(id);
SPEC_H.set(PAT, H); SPEC_H.set(PINK, H); SPEC_H.set(TALL, 9.6);

// asse della strada fra chiesa e patronato: quello di OSM finiva dentro la casa sporgente
const AXIS = [[2, -16.1], [17, -13.0], [26.3, -10.2], [33, -9.6], [40.7, -9.9]], HW = 2.4;

/** prima di prepareStreets: unisce i corpi del patronato e raddrizza la strada (la lunghezza resta quella) */
export function preparePatronato(map) {
  const bd = map.buildings.find((b) => b.id === PAT);
  if (bd) { bd.poly = PAT_POLY.map((p) => [...p]); bd.h = H; bd.cx = 19.1; bd.cy = -21.9; }
  map.buildings = map.buildings.filter((b) => !GONE.includes(b.id));
  const i = map.roads.findIndex((r) => r.name === 'Piazza del Sagrato' && r.pts.some((p) => Math.hypot(p[0] - 23.1, p[1] + 13.3) < 0.4));
  if (i < 0) return;
  const r = map.roads[i], k = r.pts.findIndex((p) => p[0] > 2);
  map.roads.splice(i, 1, { ...r, pts: [...r.pts.slice(0, k), [...AXIS[0]]] }, { ...r, pts: AXIS.map((p) => [...p]), sagrato: true, noLamps: true });
}
/** dopo prepareStreets, che allarga via Chiesa: qui la carreggiata è stretta */
export function narrowSagrato(map) { for (const r of map.roads) if (r.sagrato) r.w = HW * 2; }

/** ingresso del patronato: davanti alla porticina del portone */
export function patronatoDoor() {
  const F = facadeFrame(W(FRONT.A), W(FRONT.B), FRONT.N), v = new THREE.Vector3(GATE_X + 0.6, 0, 1.15).applyMatrix4(F.M);
  return { pos: v, wall: v.clone(), normal: new THREE.Vector3(FRONT.N[0], 0, FRONT.N[1]) };
}

// ---------------------------------------------------------------- aperture nei muri
const rect = (x0, x1, y0, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.lineTo(x0, y0); return p; };
const arch = (x, r, y0, ys, n = 22) => { const p = new THREE.Path(); p.moveTo(x - r, y0); p.lineTo(x - r, ys); for (let i = 1; i <= n; i++) { const a = Math.PI * (1 - i / n); p.lineTo(x + Math.cos(a) * r, ys + Math.sin(a) * r); } p.lineTo(x + r, y0); p.lineTo(x - r, y0); return p; };
const oval = (x, y, rx, ry) => { const p = new THREE.Path(); p.absellipse(x, y, rx, ry, 0, Math.PI * 2, true); return p; };
const STONE = '#cfc5b4', IRON = '#3a2c26';

export function attrezzi(o) {
  const { kit, cyl } = o, q = {};
  // parete con le aperture ritagliate (mazzette vere): uv in frazioni della parete oppure in metri
  q.wall = (mat, color, x0, x1, y0, y1, holes, { uv = [3, 3], depth = 0.34, z = 0 } = {}) => {
    const s = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => new THREE.Vector2(a, b))); s.holes = holes;
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 18 }), t = g.attributes.uv; g.translate(0, 0, z - depth);
    for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / uv[0], t.getY(i) / uv[1]);
    kit.add(mat, g, color);
  };
  q.face = (mat, path, x0, y0, w, h, z, color = '#ffffff') => { const g = new THREE.ShapeGeometry(new THREE.Shape(path.getPoints(24))), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, (t.getX(i) - x0) / w, (t.getY(i) - y0) / h); g.translate(0, 0, z); kit.add(mat, g, color); };
  q.pic = (mat, x, y, z, w, h, ry = 0) => { const g = new THREE.PlaneGeometry(w, h); if (ry) g.rotateY(ry); g.translate(x, y, z); kit.add(mat, g, '#ffffff'); };
  q.rod = (mat, c, a, b, R, n = 6) => { const D = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = D.length(), g = new THREE.CylinderGeometry(R, R, l, n); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize())); g.translate(...a); kit.add(mat, g, c); };
  q.local = (F, pts) => pts.map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(F.M); return [v.x, v.z]; });
  q.grate = (x, y0, y1, w, z = 0.1, nx = 6, step = 0.2) => { // inferriata a maglia
    for (let i = 0; i <= nx; i++) { const p = x - w / 2 + w * i / nx; kit.box('dark', IRON, p - 0.009, p + 0.009, y0 - 0.03, y1 + 0.03, z - 0.009, z + 0.009); }
    const n = Math.round((y1 - y0) / step), e = z > 0 ? 0.06 : 0; for (let j = 0; j <= n; j++) { const y = y0 + (y1 - y0) * j / n; kit.box('dark', IRON, x - w / 2 - e, x + w / 2 + e, y - 0.011, y + 0.011, z - 0.013, z + 0.013); }
    if (z > 0) for (const s of [-1, 1]) for (const y of [y0 + 0.15, y1 - 0.15]) kit.box('dark', IRON, x + s * (w / 2 + 0.04) - 0.01, x + s * (w / 2 + 0.04) + 0.01, y - 0.01, y + 0.01, 0, z);
  };
  q.sash = (x, y0, y1, w, c = '#7a4526', z = -0.24) => { // finestra a due ante coi traversini
    kit.box('glass', '#1d242b', x - w / 2, x + w / 2, y0, y1, z - 0.03, z); for (const [a, b] of [[-w / 2, -w / 2 + 0.07], [w / 2 - 0.07, w / 2], [-0.05, 0.05]]) kit.box('matte', c, x + a, x + b, y0, y1, z, z + 0.05);
    for (const y of [y0, y0 + (y1 - y0) / 3 - 0.03, y0 + (y1 - y0) * 2 / 3 - 0.03, y1 - 0.07]) kit.box('matte', c, x - w / 2, x + w / 2, y, y + 0.06, z, z + 0.045);
  };
  q.shutters = (x, y0, y1, w, c = '#8a4630', z = -0.1) => { // scuri di legno chiusi, coi bandelloni
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [x - w / 2, x - 0.012] : [x + 0.012, x + w / 2]; kit.box('matte', c, a, b, y0, y1, z - 0.04, z);
      for (let k = 1; k < 4; k++) { const p = a + (b - a) * k / 4; kit.box('dark', '#4a2418', p - 0.005, p + 0.005, y0, y1, z, z + 0.003); }
      for (const y of [y0 + 0.22, y1 - 0.3]) kit.box('dark', '#2a1c16', s < 0 ? a : b - 0.36, s < 0 ? a + 0.36 : b, y, y + 0.05, z, z + 0.012);
    }
  };
  q.sill = (x, w, y, c = STONE, d = 0.16) => { kit.box('conc', c, x - w / 2 - 0.14, x + w / 2 + 0.14, y - 0.17, y, -0.2, d); kit.box('conc', c, x - w / 2 - 0.09, x + w / 2 + 0.09, y - 0.23, y - 0.17, 0, d * 0.55); };
  q.pipe = (x, y0, y1, c = '#4a3a32', z = 0.09) => { cyl('metal', c, x, z, 0.055, 0.055, y0, y1, 8); for (let y = y0 + 0.8; y < y1; y += 1.9) kit.box('metal', c, x - 0.075, x + 0.075, y, y + 0.05, 0, z + 0.07); if (y0 < 0.1) cyl('metal', '#6d6a66', x, z, 0.07, 0.07, 0, 1.5, 8); };
  q.cornice = (x0, x1, c = '#ead9bd') => { // cornicione a fasce e grondaia
    [[6.98, 7.1, 0.09], [7.14, 7.46, 0.05], [7.46, 7.56, 0.15], [7.6, 7.9, 0.2], [7.9, 7.98, 0.34], [7.98, 8.06, 0.44], [8.06, 8.1, 0.5]].forEach(([a, b, d], i) => kit.box('plaster', i % 2 ? c : '#dcc6a2', x0, x1, a, b, -0.02, d));
    const g = new THREE.CylinderGeometry(0.09, 0.09, x1 - x0, 8); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, 8.06, 0.68); kit.add('metal', g, '#4a3a32');
  };
  q.rail = (a, b, st, c = IRON, hs = [0.5, 0.98]) => { // ringhiera fra due punti, montanti verticali ogni st metri
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / st)), top = hs[hs.length - 1];
    for (const h of hs) q.rod('dark', c, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], h === top ? 0.024 : 0.014);
    for (let i = 0; i <= m; i++) { const p = a.map((v, k) => v + (b[k] - v) * i / m); q.rod('dark', c, p, [p[0], p[1] + top, p[2]], 0.012, 5); }
  };
  return q;
}

// ---------------------------------------------------------------- costruzione
export function buildPatronato(o) {
  const { world, mats } = o, B = new Map(world.map.buildings.map((b) => [b.id, b])), ctx = makeCtx(world, 400), q = attrezzi(o);
  const std = (map, x = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, ...x }), flat = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 };
  const L = Math.hypot(FRONT.B[0] - FRONT.A[0], FRONT.B[1] - FRONT.A[1]);
  Object.assign(mats, {
    p_old: std(oldWall(L)), p_gate: std(gateTex(), { roughness: 0.7 }), p_door: std(doorTex([138, 90, 58], 5), { roughness: 0.75 }), p_door2: std(doorTex([118, 50, 30], 9), { roughness: 0.6 }), p_slat: std(slatDoorTex(), { roughness: 0.75 }),
    p_side: std(muralSide()), p_front: std(muralFront()), p_slab: std(slabTex([128, 112, 100], 31), flat), p_slabN: std(slabTex([182, 160, 138], 32), flat),
    p_lap1: std(plaqueTex(640, 420, 8, 2)), p_lap2: std(plaqueTex(512, 340, 6, 7)), p_lap3: std(plaqueTex(640, 110, 2, 3, false)), p_sun: std(sundialTex()), p_plate: std(plateTex(), { roughness: 0.4, metalness: 0.3 }),
  });
  const isFront = (A, Z, N) => (e) => e.N[0] * N[0] + e.N[1] * N[1] > 0.97 && Math.hypot(e.mid[0] - (A[0] + Z[0]) / 2, e.mid[1] + (A[1] + Z[1]) / 2) < 1.5;
  const roof = { h: H, floors: 2, groundH: 3.6, roof: 'hip', roofCol: '#7d5a4a', pitch: 0.34, eave: 0.62, spacing: 3.4, shutter: '#8a4630', closed: 0.6 };
  const top = (bd, h) => { if (bd.collider) bd.collider.height = h; };

  if (B.has(PAT)) { const bd = B.get(PAT); palazzo(o.kit, ctx, bd, { ...roof, wall: '#e6cba4', trim: '#ead9bd', chimneys: 1, skipEdge: isFront(FRONT.A, FRONT.B, FRONT.N) }); patronato(o, q); top(bd, H + 2); }
  if (B.has(PINK)) { const bd = B.get(PINK), A = [12.1, -19.0], Z = [-18.3, -23.5], N = [-0.146, -0.989]; palazzo(o.kit, ctx, bd, { ...roof, wall: '#eeccb8', trim: '#f2ede3', chimneys: 2, skipEdge: isFront(A, Z, N), wallOf: (e) => (e.mid[0] < -15 ? '#efede8' : undefined) }); pinkHouse(o, q, facadeFrame(W(Z), W(A), N)); top(bd, H + 2); }
  if (B.has(TALL)) { const bd = B.get(TALL), west = (e) => e.N[0] < -0.9 && e.len > 5, north = (e) => e.N[1] < -0.9 && e.mid[1] > 12 && e.mid[1] < 15; palazzo(o.kit, ctx, bd, { ...roof, h: 9.6, floors: 3, groundH: 3.1, eave: 0.5, wall: '#ece4da', trim: '#e2d8ca', shutter: '#5a3626', closed: 1, chimneys: 1, skipEdge: (e) => west(e) || north(e) }); tallHouse(o, q); top(bd, 11.6); }
  duomoSouth(o, q);
  street(o);
}

// corpo arancio: portone, finestre, scala coi murales
function patronato({ kit, col, I, cyl, dot, manhole }, { wall, face, pic, rod, local, grate, sash, sill, pipe, cornice, rail }) {
  const F = facadeFrame(W(FRONT.A), W(FRONT.B), FRONT.N), L = F.len; kit.base = F.M;
  const UP = [[1.95, 0.95, 5.0, 6.8], [5.95, 0.92, 5.0, 6.8], [10.75, 0.98, 5.0, 6.8]], YS = 1.8, DX = 4.4, yL = 3.45;
  wall('p_old', '#ffffff', 0, L, 0, H, [...UP.map(([x, w, a, b]) => rect(x - w / 2, x + w / 2, a, b)), rect(0.65, 1.3, 2.25, 2.95), rect(5.6, 6.1, 2.05, 2.85), rect(DX - 0.55, DX + 0.55, yL, 5.75), arch(GATE_X, GATE_R, 0.02, YS, 28)], { uv: [L, H] });
  cornice(0, L);
  for (const [x, w, a, b] of UP) { sash(x, a, b, w); sill(x, w, a); kit.box('conc', STONE, x - w / 2 - 0.1, x + w / 2 + 0.1, b, b + 0.13, -0.05, 0.05); grate(x, a + 0.05, b, w); }
  sash(0.975, 2.25, 2.95, 0.65); grate(0.975, 2.28, 2.92, 0.62, -0.02, 5, 0.16); sash(5.85, 2.05, 2.85, 0.5); grate(5.85, 2.08, 2.82, 0.47, -0.02, 4, 0.16);
  kit.box('matte', '#eeeae0', 5.9, 6.14, 2.0, 2.3, 0, 0.02); for (let k = 0; k < 4; k++) kit.box('dark', '#333333', 5.93, 6.1, 2.07 + k * 0.05, 2.085 + k * 0.05, 0.02, 0.022); // avviso

  // portone: due ante a spina, porticina con maniglia e cerniere, soglia di pietra, mazzetta
  face('p_gate', arch(GATE_X, GATE_R + 0.02, 0.03, YS, 28), GATE_X - 1.6, 0, 3.2, 3.4, -0.3);
  kit.box('conc', '#a79c8c', GATE_X - GATE_R, GATE_X + GATE_R, 0, 0.14, -0.34, 0.1); kit.box('dark', '#1c0d06', GATE_X - 0.02, GATE_X + 0.02, 0.14, YS + GATE_R - 0.05, -0.3, -0.285);
  { const x = GATE_X + 0.97; kit.box('metal', '#8c7a58', x - 0.05, x + 0.05, 1.02, 1.24, -0.3, -0.275); rod('metal', '#b09a68', [x, 1.14, -0.28], [x, 1.14, -0.21], 0.015); rod('metal', '#b09a68', [x, 1.14, -0.215], [x - 0.13, 1.14, -0.215], 0.014); for (const y of [0.5, 1.75]) kit.box('dark', '#2a2420', GATE_X + 0.19, GATE_X + 0.25, y, y + 0.16, -0.3, -0.27); }
  { const g = new THREE.TorusGeometry(GATE_R + 0.015, 0.035, 5, 30, Math.PI); g.translate(GATE_X, YS, 0); kit.add('plaster', g, '#d7b98f'); }
  // accanto al portone: lampeggiante, civico, citofono, cartellino e targa; in alto la lapide
  kit.box('matte', '#d8d4c8', 10.02, 10.2, 2.72, 2.8, 0, 0.08); kit.box('matte', '#e08a1a', 10.04, 10.18, 2.8, 2.98, 0.01, 0.1); kit.box('matte', '#ece8de', 10.06, 10.28, 2.28, 2.44, 0, 0.02); kit.box('dark', '#333333', 10.14, 10.18, 2.31, 2.41, 0.02, 0.023); kit.box('metal', '#9a9488', 10.05, 10.17, 1.28, 1.48, 0, 0.03); kit.box('matte', '#2f5fa0', 10.02, 10.34, 1.02, 1.14, 0, 0.012);
  kit.box('metal', '#6a4f22', 9.96, 10.5, 1.6, 1.98, 0, 0.018); pic('p_plate', 10.23, 1.79, 0.021, 0.5, 0.345);
  kit.box('conc', '#c9bfac', 7.53, 8.87, 5.12, 6.02, 0, 0.025); pic('p_lap1', 8.2, 5.57, 0.03, 1.28, 0.84);
  // porta alta sul pianerottolo, cornice di pietra e iscrizione
  pic('p_door', DX, (yL + 5.75) / 2, -0.2, 1.1, 2.3); for (const s of [-1, 1]) kit.box('conc', '#e4dccb', DX + s * 0.66 - 0.11, DX + s * 0.66 + 0.11, yL, 5.86, -0.12, 0.07); kit.box('conc', '#e4dccb', DX - 0.8, DX + 0.8, 5.75, 5.97, -0.12, 0.09);
  kit.box('conc', '#ddd3bf', DX - 0.68, DX + 0.68, 6.22, 6.46, 0, 0.03); pic('p_lap3', DX, 6.34, 0.034, 1.3, 0.2); kit.box('conc', STONE, DX - 0.6, DX + 0.6, yL, yL + 0.1, -0.3, 0.16);

  // scala esterna: muro dipinto, pianerottolo, gradini di pietra, ringhiera di ferro
  const D = FRONT_W, X0 = 0.9, X1 = 3.75, X2 = 5.2, yB = 0.82, n = 12, dx = (X1 - X0) / n, dy = (yL - yB) / n;
  const side = [[X0, 0], [X2, 0], [X2, yL - 0.1], [X1, yL - 0.1], [X0, yB - 0.12]];
  kit.prism('plaster', '#e0943a', side, 0, D - 0.005); face('p_side', new THREE.Path(side.map(([a, b]) => new THREE.Vector2(a, b))), X0, 0, SIDE_W, SIDE_H, D);
  pic('p_front', X2 + 0.004, FRONT_H / 2 - 0.05, D / 2, D, FRONT_H - 0.1, Math.PI / 2);
  kit.box('conc', '#ece6da', X1 - 0.02, X2 + 0.03, yL - 0.13, yL - 0.07, 0, D + 0.03); kit.box('conc', '#7d7466', X1 - 0.08, X2 + 0.07, yL - 0.07, yL + 0.02, 0, D + 0.07);
  for (let i = 0; i < n; i++) { const x = X0 + i * dx, y = yB + (i + 1) * dy; kit.box('conc', '#d8d0c0', x, x + dx + 0.01, y - dy - 0.1, y - 0.05, 0.02, D + 0.015); kit.box('conc', '#847a6c', x - 0.05, x + dx + 0.02, y - 0.055, y, 0.02, D + 0.05); }
  rod('matte', '#efeae0', [X0, yB - 0.13, D + 0.01], [X1, yL - 0.12, D + 0.01], 0.028); // filetto bianco sotto i gradini
  kit.box('conc', '#8a8172', 0, X0 + 0.02, 0, yB, 0, D + 0.05); // pianerottolo basso e gradini verso la strada, col muschio
  for (let k = 0; k < 4; k++) { const h = yB - (k + 1) * yB / 5, z = D + 0.05 + k * 0.28; kit.box('conc', k % 2 ? '#7f786a' : '#8b8374', -0.02, X0 + 0.06 + k * 0.03, 0, h, z, z + 0.3); kit.box('conc', '#6f7358', 0, 0.3, h, h + 0.006, z, z + 0.27); }
  rail([X0 + 0.05, yB + 0.1, D], [X1, yL, D], 0.44); rail([X1, yL, D], [X2, yL, D], 0.15); rail([X2, yL, D], [X2, yL, 0.05], 0.15); rail([X0 + 0.02, 0.2, D + 1.1], [X0 + 0.05, yB + 0.1, D], 0.4);
  pipe(X2 + 0.16, 0, 7.6);
  // cestino nero
  cyl('metal', '#2c2f33', 6.15, 0.5, 0.2, 0.2, 0.12, 0.92, 14); cyl('metal', '#25282b', 6.15, 0.5, 0.23, 0.23, 0.92, 1.06, 14); kit.box('matte', '#e6e6e0', 6.08, 6.22, 0.45, 0.72, 0.695, 0.705);
  I(); col.addPolygon(local(F, [[0, 0], [X2, 0], [X2, D], [0, D]]), 3.4); col.addPolygon(local(F, [[0, D], [X0 + 0.1, D], [X0 + 0.1, D + 1.1], [0, D + 1.1]]), 0.9);
  const at = (x, z) => { const [a, b] = local(F, [[x, z]])[0]; return [a, -b]; }; dot(...at(6.15, 0.5), 0.22, 1); manhole(...at(6.9, 1.7), 0.15, 0.3);
}

// casa rosa con lo zoccolo a bugne grigio e, oltre il pluviale, la testata bianca
function pinkHouse({ kit, I }, { wall, face, rod, grate, sash, shutters, sill, pipe, cornice }, F) {
  const L = F.len, XW = 18, gx = [1.05, 5.0, 6.9, 9.5, 11.4, 14.2, 17.2], wx = [20, 22.9, 26.4, 29.2], PX = 15.75, g0 = 1.3, g1 = 2.85, u0 = 4.9, u1 = 6.6; kit.base = F.M;
  wall('plaster', '#c9c2b6', 0, XW, 0, 3.55, [...gx.map((x) => rect(x - 0.42, x + 0.42, g0, g1)), arch(PX, 0.62, 0.02, 2.35)]);
  wall('plaster', '#f0cdb9', 0, XW, 3.55, H, gx.map((x) => rect(x - 0.5, x + 0.5, u0, u1)));
  for (let y = 0.42; y < 3.4; y += 0.43) { // giunti orizzontali, interrotti dalle aperture
    const cut = [...(y > g0 - 0.25 && y < g1 + 0.25 ? gx.map((x) => [x - 0.62, x + 0.62]) : []), [PX - 0.95, PX + 0.95], [XW, XW]].sort((a, b) => a[0] - b[0]); let x = 0;
    for (const [a, b] of cut) { if (a > x) kit.box('dark', '#8b8880', x, a, y - 0.012, y + 0.012, 0, 0.004); x = Math.max(x, b); }
  }
  kit.box('conc', '#8f8b82', 0, PX - 1, 0, 0.34, 0, 0.03); kit.box('conc', '#8f8b82', PX + 1, XW, 0, 0.34, 0, 0.03); kit.box('plaster', '#f1ece2', 0, XW, 3.5, 3.62, 0, 0.07); kit.box('plaster', '#f6f2ea', 0, XW, 3.62, 3.74, 0, 0.04); cornice(0, XW, '#f3e6d6');
  for (const x of gx) {
    for (const [a, b, c, d] of [[-0.62, -0.42, g0 - 0.2, g1 + 0.2], [0.42, 0.62, g0 - 0.2, g1 + 0.2], [-0.42, 0.42, g1, g1 + 0.2], [-0.42, 0.42, g0 - 0.2, g0]]) kit.box('plaster', '#f3f0e8', x + a, x + b, c, d, -0.02, 0.045);
    sash(x, g0, g1, 0.84, '#6a3c22'); kit.box('matte', '#cfc59c', x - 0.34, x + 0.34, g0 + 0.07, g1 - 0.07, -0.24, -0.235); grate(x, g0 + 0.03, g1 - 0.03, 0.8, -0.06, 5, 0.26);
    for (const [a, b, c, d] of [[-0.64, -0.5, u0, u1 + 0.14], [0.5, 0.64, u0, u1 + 0.14], [-0.5, 0.5, u1, u1 + 0.14]]) kit.box('conc', '#d8cfc0', x + a, x + b, c, d, -0.02, 0.04);
    sill(x, 1.0, u0, '#cdc3b3', 0.1); shutters(x, u0, u1, 1.0);
  }
  // portoncino ad arco con le bugne, la rosta e la chiave di volta
  face('p_door2', rect(PX - 0.62, PX + 0.62, 0.02, 2.35), PX - 0.62, 0, 1.24, 2.35, -0.22); face('glass', arch(PX, 0.62, 2.34, 2.35, 16), 0, 0, 1, 1, -0.2, '#20272d'); kit.box('matte', '#4a2416', PX - 0.62, PX + 0.62, 2.28, 2.4, -0.22, -0.15);
  for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8; rod('dark', IRON, [PX, 2.4, -0.17], [PX + Math.cos(a) * 0.58, 2.36 + Math.sin(a) * 0.58, -0.17], 0.01, 4); }
  for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) kit.box('conc', k % 2 ? '#a7a297' : '#b4afa4', PX + s * 0.75 - 0.14, PX + s * 0.75 + 0.14, k * 0.47 + 0.01, k * 0.47 + 0.46, -0.1, 0.07); kit.box('conc', '#beb9ad', PX + s * 0.76 - 0.19, PX + s * 0.76 + 0.19, 2.35, 2.47, -0.1, 0.11); }
  kit.arc('conc', '#b4afa4', PX, 2.45, 0.75, 0.13, 0, Math.PI, 6, 18); kit.box('conc', '#c2bdb1', PX - 0.12, PX + 0.12, 3.02, 3.4, -0.02, 0.13); kit.box('conc', '#a9a498', PX - 1, PX + 1, 0, 0.13, -0.1, 0.4); kit.box('metal', '#2d3033', XW - 0.5, XW - 0.12, 0.95, 1.3, 0, 0.14);
  for (const x of [3.1, 10.4]) pipe(x, 3.75, 7.6); pipe(XW, 0, 7.6, '#3a3230');
  // testata bianca: inferriate, scuri, oculi ovali nel sottotetto
  wall('plaster', '#f0eeea', XW, L, 0, H, [...wx.flatMap((x) => [rect(x - 0.42, x + 0.42, 1.25, 2.75), rect(x - 0.42, x + 0.42, 4.1, 5.5), oval(x, 6.75, 0.5, 0.27)]), rect(24.1, 25.2, 0.02, 2.4)]);
  kit.box('conc', '#d9d5cc', XW, 24.0, 0, 0.5, 0, 0.04); kit.box('conc', '#d9d5cc', 25.3, L, 0, 0.5, 0, 0.04); kit.box('plaster', '#e2ded6', XW, L + 0.05, 7.75, H, 0, 0.3); const P = '#d6bfae';
  for (const x of wx) {
    for (const [a, b] of [[1.25, 2.75], [4.1, 5.5]]) { for (const s of [-1, 1]) kit.box('conc', P, x + s * 0.49 - 0.07, x + s * 0.49 + 0.07, a - 0.1, b + 0.12, -0.02, 0.035); kit.box('conc', P, x - 0.42, x + 0.42, b, b + 0.12, -0.02, 0.035); sill(x, 0.84, a, P, 0.09); }
    sash(x, 1.25, 2.75, 0.84); grate(x, 1.28, 2.72, 0.8, -0.04, 5, 0.26); shutters(x, 4.1, 5.5, 0.84);
    const g = new THREE.TorusGeometry(1, 0.1, 5, 24); g.scale(0.52, 0.29, 0.5); g.translate(x, 6.75, 0.01); kit.add('conc', g, P); kit.box('glass', '#20272d', x - 0.5, x + 0.5, 6.48, 7.02, -0.3, -0.25);
  }
  face('p_door2', rect(24.1, 25.2, 0.02, 2.4), 24.1, 0, 1.1, 2.4, -0.2); for (const s of [24.02, 25.28]) kit.box('conc', P, s - 0.08, s + 0.08, 0, 2.5, -0.02, 0.05); kit.box('conc', P, 23.94, 25.36, 2.4, 2.55, -0.02, 0.06); I();
}

// casa alta che sporge sulla strada: tre piani di finestrine con gli scuri di legno
function tallHouse({ kit, I }, { wall, shutters, sill, pipe }) {
  const C = [24.4, -13.9], h = 9.6;
  for (const [Q, N, xs] of [[[25.6, -21.6], [-0.988, 0.154], [1.35]], [[28.2, -13.2], [-0.181, -0.983], [1.0, 2.9]]]) {
    const F = facadeFrame(W(C), W(Q), N), L = F.len, V = xs.flatMap((x) => [[x, 1.05, 1.85], [x, 3.55, 4.95], [x, 6.6, 8.0]]); kit.base = F.M;
    wall('plaster', '#ece3d8', 0, L, 0, h, V.map(([x, a, b]) => rect(x - 0.42, x + 0.42, a, b)));
    for (const [x, a, b] of V) { shutters(x, a, b, 0.84, '#54301f', -0.14); sill(x, 0.84, a, '#cbb7a4', 0.1); }
    for (const [a, b, d] of [[3.0, 3.1, 0.07], [5.45, 5.55, 0.08], [5.75, 5.82, 0.05], [8.75, 8.9, 0.07], [9.2, 9.6, 0.22]]) kit.box('plaster', '#e6dccd', -0.02, L + 0.02, a, b, 0, d);
    for (let x = 0.2; x < L - 0.2; x += 0.5) kit.box('plaster', '#d8cab6', x, x + 0.18, 9.02, 9.2, 0, 0.16); // dentelli
    pipe(N[0] < -0.9 ? 0.2 : L - 0.15, 0, 9.1);
  }
  I();
}

// ---------------------------------------------------------------- fianco sud del Duomo (duomo() in landmarks.js salta questi lati)
function duomoSouth({ kit, col, I }, { wall, face, pic, rod, local, pipe, rail }) {
  const HD = 13.5, PEACH = '#efc59b', LOW = '#f4d2ad', ST = '#eee9df', ST2 = '#e2dccf', PIPE = '#6b6460';
  const F = facadeFrame(W([0.6, -12.8]), W([28.6, -5.8]), [0.2425, 0.97]), L = F.len; kit.base = F.M; // x da ovest a est
  const WIN = [3.0, 15.4, 26.0], OC = [3.0, 9.1, 15.4, 21.2, 26.0], PX = 21.2, yo = 9.9, y0 = 2.75, ys = 6.1, wr = 0.5;
  wall('plaster', PEACH, 0, L, 0, HD, [...WIN.map((x) => arch(x, wr, y0, ys)), ...OC.map((x) => oval(x, yo, 0.72, 0.78)), rect(PX - 0.82, PX + 0.82, 0.8, 4.35)], { depth: 0.42 });
  for (const [a, b] of [[0, PX - 1.2], [PX + 1.2, L]]) { // fascia bassa più chiara; zoccolo di ghiaietto e lastre di marmo bianco e rosa
    kit.box('plaster', LOW, a, b, 1.15, 2.45, 0, 0.012); kit.box('pebble', '#d8c8ac', a, b, 0, 0.82, 0, 0.1);
    const r = mulberry(Math.round(a * 7) + 3); for (let x = a; x < b - 0.05;) { const l = Math.min(b - x, 0.8 + r() * 0.5); kit.box('conc', r() < 0.28 ? '#dba995' : r() < 0.5 ? '#f0e6da' : '#e6dccd', x + 0.006, x + l - 0.006, 0.82, 1.16, 0, 0.13); x += l; }
  }
  kit.box('matte', ST, -0.05, L + 0.05, HD - 0.5, HD, 0, 0.38); kit.box('matte', ST2, -0.05, L + 0.05, HD - 0.8, HD - 0.5, 0, 0.2);
  for (const x of WIN) { // finestra ad arco: pilastrini con capitello, archivolto, davanzale, vetro piombato, inferriata
    kit.box('glass', '#2a3137', x - wr, x + wr, y0, ys + wr, -0.34, -0.3); for (let k = -2; k <= 2; k++) kit.box('dark', '#4a4a48', x + k * 0.19 - 0.006, x + k * 0.19 + 0.006, y0, ys + wr * 0.8, -0.3, -0.29); for (let y = y0 + 0.2; y < ys + 0.3; y += 0.28) kit.box('dark', '#4a4a48', x - wr, x + wr, y, y + 0.01, -0.3, -0.29);
    for (const s of [-1, 1]) {
      const c = x + s * 0.64; for (const [w, a, b, d] of [[0.13, y0 + 0.3, ys - 0.28, 0.13], [0.17, y0, y0 + 0.3, 0.18], [0.15, ys - 0.28, ys - 0.06, 0.16], [0.19, ys - 0.06, ys + 0.03, 0.2]]) kit.box('matte', ST, c - w, c + w, a, b, -0.05, d);
      for (const p of [-0.12, 0, 0.12]) { const g = new THREE.SphereGeometry(0.06, 6, 5); g.translate(c + p, ys - 0.16, 0.16); kit.add('matte', g, ST); } // foglie del capitello
    }
    kit.arc('matte', ST, x, ys + 0.03, 0.62, 0.11, 0.06, Math.PI, 6, 20); kit.arc('matte', ST2, x, ys + 0.03, 0.76, 0.045, 0.1, Math.PI, 5, 20);
    kit.box('matte', ST, x - 0.95, x + 0.95, y0 - 0.13, y0, -0.3, 0.26); kit.box('matte', '#dcd5c8', x - 0.86, x + 0.86, y0 - 0.24, y0 - 0.13, 0, 0.16);
    for (let k = -3; k <= 3; k++) { const p = x + k * 0.14; kit.box('dark', '#3d342e', p - 0.011, p + 0.011, y0, ys + Math.sqrt(0.25 - (k * 0.14) ** 2) - 0.04, -0.08, -0.058); }
    for (const y of [y0 + 0.08, y0 + 0.42, (y0 + ys) / 2 - 0.16, (y0 + ys) / 2 + 0.16, ys - 0.3, ys]) kit.box('dark', '#3d342e', x - wr, x + wr, y - 0.014, y + 0.014, -0.085, -0.05);
    for (const y of [y0 + 0.25, (y0 + ys) / 2, ys - 0.15]) for (let k = -3; k < 3; k++) { const g = new THREE.TorusGeometry(0.06, 0.01, 4, 10); g.translate(x + (k + 0.5) * 0.14, y, -0.07); kit.add('dark', g, '#3d342e'); }
  }
  for (const x of OC) { // oculi con cornice modanata
    const g = new THREE.TorusGeometry(0.82, 0.12, 6, 30); g.scale(1, 1.07, 0.9); g.translate(x, yo, 0.02); kit.add('matte', g, ST); const d = new THREE.CircleGeometry(0.76, 26); d.scale(1, 1.06, 1); d.translate(x, yo, -0.3); kit.add('glass', d, '#4a555e');
    kit.box('dark', '#5a5a58', x - 0.012, x + 0.012, yo - 0.8, yo + 0.8, -0.29, -0.27); for (const y of [-0.35, 0.1, 0.5]) kit.box('dark', '#5a5a58', x - 0.74, x + 0.74, yo + y, yo + y + 0.02, -0.29, -0.27);
  }
  for (const x of [1.35, 12.3, 17.4]) pipe(x, 0, HD - 0.8, PIPE, 0.16);

  // portale: stipiti modanati, architrave, lunetta cieca; un'anta a listelli chiusa, l'altra aperta sulla bussola di legno chiaro
  for (const s of [-1, 1]) { kit.box('matte', ST, PX + s * 1.0 - 0.18, PX + s * 1.0 + 0.18, 0.8, 4.35, -0.3, 0.12); kit.box('matte', ST2, PX + s * 1.12 - 0.06, PX + s * 1.12 + 0.06, 0.8, 4.35, 0, 0.18); kit.box('matte', ST, PX + s * 1.02 - 0.22, PX + s * 1.02 + 0.22, 0.8, 1.2, 0, 0.2); }
  kit.box('matte', ST, PX - 1.22, PX + 1.22, 4.35, 4.62, -0.3, 0.14); kit.box('matte', ST2, PX - 1.34, PX + 1.34, 4.62, 4.78, 0, 0.28);
  kit.arc('matte', ST, PX, 4.78, 1.08, 0.12, 0.05, Math.PI, 6, 26); kit.arc('matte', ST2, PX, 4.78, 1.24, 0.06, 0.1, Math.PI, 5, 26); kit.box('matte', ST, PX - 0.14, PX + 0.14, 5.78, 6.16, 0, 0.2);
  pic('p_slat', PX + 0.41, 2.575, -0.14, 0.82, 3.55); kit.box('matte', '#b0652e', PX - 0.82, PX, 0.8, 4.35, -0.4, -0.36);
  for (const [a, b] of [[0.95, 2.2], [2.35, 3.1], [3.25, 4.2]]) { kit.box('matte', '#8f4c20', PX - 0.7, PX - 0.12, a, b, -0.36, -0.345); kit.box('matte', '#bd7238', PX - 0.64, PX - 0.18, a + 0.06, b - 0.06, -0.345, -0.335); }
  { const g = new THREE.PlaneGeometry(0.4, 3.55); g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI * 0.42).setPosition(PX - 0.74, 2.575, -0.2)); kit.add('p_slat', g, '#d8c8c0'); } kit.box('metal', '#5a5048', PX + 0.06, PX + 0.11, 1.75, 2.05, -0.14, -0.1);
  for (let k = 0; k < 4; k++) kit.box('conc', k % 2 ? '#e6dfd2' : '#ddd5c6', PX - 1.35 - (3 - k) * 0.3, PX + 1.35 + (3 - k) * 0.3, k * 0.2, (k + 1) * 0.2, k === 3 ? -0.42 : 0, 0.45 + (3 - k) * 0.33);
  for (const s of [-1, 1]) { const a = [PX + s * 1.5, 1.95, 0.14], b = [PX + s * 2.6, 1.5, 0.14]; rod('metal', '#6f7478', a, b, 0.026, 8); for (const p of [a, b]) { rod('metal', '#6f7478', [p[0], p[1], 0], p, 0.02); kit.disk('metal', '#5f6468', p[0], p[1], 0.07, 0.01, 0.03, 12); } } // corrimano
  kit.box('conc', ST2, 23.0, 24.9, 7.0, 8.2, 0, 0.05); pic('p_lap1', 23.95, 7.6, 0.055, 1.7, 1.0);

  // meridiana con lo gnomone, piccola lapide e la croce di legno coi segni della Passione (lancia e canna con la spugna)
  const CX = 6.6; kit.box('matte', '#dfe4e8', CX - 0.75, CX + 0.75, 7.0, 8.6, 0, 0.03); pic('p_sun', CX, 7.8, 0.035, 1.46, 1.56); rod('dark', '#2c2826', [CX, 8.25, 0.03], [CX, 7.95, 0.42], 0.012);
  kit.box('conc', '#e4ddcd', CX - 0.42, CX + 0.42, 6.0, 6.55, 0, 0.035); pic('p_lap2', CX, 6.275, 0.04, 0.8, 0.52);
  const W1 = '#5b4635', W2 = '#6b5341', z = 0.14, t = 0.1, r = mulberry(77); // montante 4,6 m, traversa 1,75 m
  kit.box('matte', W1, CX - t, CX + t, 0.95, 5.45, z - 0.08, z + 0.08); kit.prism('matte', W1, [[CX - t, 5.45], [CX + t, 5.45], [CX + 0.04, 5.55], [CX - 0.04, 5.55]], z - 0.08, z + 0.08); kit.box('matte', W2, CX - 0.88, CX + 0.88, 4.2, 4.42, z, z + 0.13);
  for (let k = 0; k < 16; k++) { const x = CX - t + 0.02 + r() * (2 * t - 0.04), y = 1.1 + r() * 3; kit.box('dark', r() < 0.5 ? '#3a2b20' : '#7b634e', x - 0.003, x + 0.003, y, Math.min(5.4, y + 0.5 + r()), z + 0.08, z + 0.082); } // venature
  for (let k = 0; k < 9; k++) { const y = 4.22 + r() * 0.18, x = CX - 0.85 + r() * 1.1; kit.box('dark', '#46352a', x, x + 0.5, y, y + 0.005, z + 0.13, z + 0.132); }
  for (const [x, y] of [[-0.05, 4.27], [0.05, 4.36], [-0.78, 4.31], [0.78, 4.31]]) kit.disk('dark', '#26201c', CX + x, y, 0.016, z + 0.13, z + 0.145, 8); // chiodi
  kit.box('metal', '#77706a', CX - t - 0.012, CX + t + 0.012, 1.1, 1.18, z - 0.09, z + 0.09); kit.box('metal', '#77706a', CX - t - 0.05, CX + t + 0.05, 0.9, 0.97, 0, z + 0.09); // staffe
  { const g = new THREE.BoxGeometry(0.2, 0.3, 0.015); g.rotateZ(0.12); g.translate(CX + 0.01, 5.05, z + 0.11); kit.add('matte', g, '#d9d0b8'); for (let k = 0; k < 3; k++) kit.box('dark', '#5a4a38', CX - 0.06, CX + 0.07, 4.98 + k * 0.07, 4.99 + k * 0.07, z + 0.118, z + 0.121); } // cartiglio
  rod('matte', '#75604c', [CX + 0.2, 2.0, z + 0.16], [CX - 0.66, 4.72, z + 0.2], 0.026, 7); { const g = new THREE.SphereGeometry(0.07, 8, 6); g.translate(CX - 0.67, 4.77, z + 0.2); kit.add('matte', g, '#8a7a5c'); }
  rod('matte', '#6d5a48', [CX - 0.22, 2.2, z + 0.2], [CX + 0.62, 4.85, z + 0.23], 0.024, 7); { const g = new THREE.ConeGeometry(0.045, 0.3, 4); g.rotateZ(-0.307); g.translate(CX + 0.67, 5.01, z + 0.23); kit.add('metal', g, '#4c4a48'); }
  for (const [x, y] of [[-0.5, 4.3], [0.45, 4.3], [0.02, 2.8]]) kit.box('metal', '#5a5450', CX + x - 0.05, CX + x + 0.05, y - 0.015, y + 0.015, z + 0.1, z + 0.26);
  I(); col.addPolygon(local(F, [[CX - 0.2, 0], [CX + 0.2, 0], [CX + 0.2, 0.3], [CX - 0.2, 0.3]]), 5);

  { // risvolto del corpo basso: porticina di legno in cima ai gradini, con la ringhiera verso la strada
    const f = facadeFrame(W([28.6, -5.8]), W([29.1, -7.7]), [-0.967, 0.254]), l = f.len, c = l / 2 + 0.1, R = '#6d3f34', x = l - 0.05; kit.base = f.M;
    wall('plaster', PEACH, 0, l, 0, HD, [rect(c - 0.5, c + 0.5, 1.2, 3.35)]); face('p_door', rect(c - 0.5, c + 0.5, 1.2, 3.35), c - 0.5, 1.2, 1, 2.15, -0.16); for (const s of [-1, 1]) kit.box('matte', ST, c + s * 0.58 - 0.08, c + s * 0.58 + 0.08, 1.2, 3.45, -0.02, 0.06); kit.box('matte', ST, c - 0.66, c + 0.66, 3.35, 3.5, -0.02, 0.07); kit.box('matte', ST2, 0, l, HD - 0.8, HD, 0, 0.2);
    kit.box('conc', '#b9b1a2', 0.05, l, 0, 1.2, 0, 1.1); for (let k = 0; k < 5; k++) kit.box('conc', k % 2 ? '#d4ccbc' : '#c9c1b1', 0.05, l, 0, 1.0 - k * 0.2, 1.1 + k * 0.3, 1.1 + (k + 1) * 0.3);
    rail([x, 1.2, 0.05], [x, 1.2, 1.1], 0.15, R, [0.12, 0.95]); rail([x, 1.2, 1.1], [x, 0.2, 2.6], 0.15, R, [0.12, 0.95]); I(); col.addPolygon(local(f, [[0.05, 0], [l - 0.3, 0], [l - 0.3, 2.2], [0.05, 2.2]]), 1.2);
  }
  { // corpo basso lungo la strada: intonaco chiaro, finestre piccole su più piani, zoccolo di ghiaietto
    const f = facadeFrame(W([29.1, -7.7]), W([40.1, -4.9]), [0.247, 0.969]), l = f.len, V = [[1.6, 3.2, 5.0], [4.2, 2.4, 3.8], [6.8, 2.4, 3.8], [9.6, 2.4, 3.8], [1.6, 8.4, 9.9], [4.2, 8.4, 9.9], [6.8, 8.4, 9.9], [9.6, 8.4, 9.9], [1.6, 6.0, 6.9], [6.8, 5.6, 6.9], [9.6, 5.6, 6.9]]; kit.base = f.M;
    wall('plaster', '#f1e2cb', 0, l, 0, HD, V.map(([x, a, b]) => rect(x - 0.4, x + 0.4, a, b)));
    for (const [x, a, b] of V) { kit.box('glass', '#2a3238', x - 0.4, x + 0.4, a, b, -0.3, -0.26); kit.box('matte', '#5d4a3c', x - 0.025, x + 0.025, a, b, -0.26, -0.22); kit.box('matte', '#5d4a3c', x - 0.4, x + 0.4, (a + b) / 2, (a + b) / 2 + 0.04, -0.26, -0.22); for (const s of [-1, 1]) kit.box('matte', ST, x + s * 0.45 - 0.06, x + s * 0.45 + 0.06, a, b + 0.1, -0.02, 0.03); kit.box('matte', ST, x - 0.39, x + 0.39, b, b + 0.1, -0.02, 0.03); kit.box('matte', ST, x - 0.55, x + 0.55, a - 0.09, a, -0.1, 0.1); }
    kit.box('pebble', '#cdbfa8', 0, l, 0, 1.0, 0, 0.07); kit.box('matte', ST, -0.05, l + 0.05, HD - 0.5, HD, 0, 0.3); pipe(0.2, 0, HD - 0.6, PIPE, 0.14); I();
  }
}

// ---------------------------------------------------------------- marciapiedi in lastre, cordoli, palo della luce, cartelli
function street({ poly, curb, sign, lampTall, manhole }) {
  const pts = [], A = [[-18, -19.5], ...AXIS]; // asse campionato fra il sagrato e la casa rossa
  for (let i = 1; i < A.length; i++) { const n = Math.round(Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]) / 1.5); for (let k = 0; k < n; k++) pts.push([A[i - 1][0] + (A[i][0] - A[i - 1][0]) * k / n, A[i - 1][1] + (A[i][1] - A[i - 1][1]) * k / n]); } pts.push(A[A.length - 1]);
  const edge = (s, x0, x1) => pts.map((p, i) => { // s 1 = sud; la strada si stringe dopo il sagrato
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = 3.05 + (HW + 0.02 - 3.05) * Math.min(1, Math.max(0, (p[0] - 0.5) / 4));
    return [p[0] + s * (b[1] - a[1]) / l * w, p[1] - s * (b[0] - a[0]) / l * w];
  }).filter((p) => p[0] >= x0 && p[0] <= x1);
  const S = edge(1, -17, 36), N = edge(-1, 1.5, 38.5);
  poly('p_slab', '#ffffff', [...S, [36, -12.0], [28.2, -13.3], [24.45, -14.0], [24.9, -17.15], [12.1, -19.05], [-17, -23.35]], 0.135, 4);
  poly('p_slabN', '#ffffff', [...N, [39.6, -5.1], [29.2, -7.75], [28.55, -5.85], [0.8, -12.8], [-0.5, -13.4]], 0.135, 4);
  for (const E of [S, N]) for (let i = 1; i < E.length; i++) curb(E[i - 1], E[i], '#a9a397', 0.15);
  lampTall(21.2, -14.35, -0.25, 0.97, 7.6, '#6c7175'); sign(22.0, -14.1, -0.97, -0.25, ['cross']); sign(15.6, -10.4, 0.97, 0.25, ['cross']);
  manhole(14, -12.9, 0.2, 0.36); manhole(19.4, -12.6, 0.28, 0.3);
}
