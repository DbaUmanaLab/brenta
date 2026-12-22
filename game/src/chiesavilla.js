// Via Chiesa, lato nord, di fronte alla casa di Marco (rilievo Street View 2025-04; foto usate solo come riferimento visivo,
// nessun nome privato). Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
//  - villa moderna grigio chiaro (OSM la spezza in 367671252, 367675182 e 367675682: qui è un corpo unico): portico in coppi
//    su colonne bianche, poggiolo lungo in tubolare bianco, scala esterna a est con i due pilastri alti fino alla gronda,
//    terzo piano arretrato col tetto scuro, pannelli solari, antenna e parabola;
//  - davanti: muro a gabbioni curvo sull'angolo del vialetto in ghiaia, cancelletto e cancello carraio grigi, prato con le
//    lagerstroemie, il glicine sul gabbione lungo il vialetto, il vialetto in lastre fino al portone;
//  - palazzina rosso mattone a L (367669973) nel mezzo dell'isolato fra via Chiesa e via Canova: tre piani, tapparelle bianche,
//    condizionatori, tetto a padiglione in coppi bruni (si vede da via Chiesa sopra la villa e da via Canova dietro le case).
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { surface, I, geo, framesOf, fromEnd, extrude, win, french, door, balcony, plinth, pipe, lampW, ac, roof, antenna, hedgeLine, gate } from './casekit.js';
import { bx, side, F, stair } from './canova.js';

export const CHV = { V_O: 367671252, V_E: 367675182, V_N: 367675682, ROSSA: 367669973 };

// ---------------------------------------------------------------- villa moderna
// pianta unica dei tre pezzi OSM: rettangolo allineato al fronte su via Chiesa (u verso est, v verso nord)
const AU = [0.986, 0.166], AV = [-0.166, 0.986], SW = [270.9, 41.9];
const Pt = (u, v) => [SW[0] + AU[0] * u + AV[0] * v, SW[1] + AU[1] * u + AV[1] * v];
const VL = 10.85, VD = 13.6;
const U = [Pt(0, 0), Pt(VL, 0), Pt(VL, VD), Pt(0, VD)];
const VG = '#dedcd6', VW = '#f3f2ee', TILE = '#b4613f', ROLL = '#e9e8e3';
const winV = (kit, x, y, w, h, closed = 0.3) => win(kit, x, y, w, h, { frame: VW, sill: '#e6e4de', shut: { type: 'roller', col: ROLL, closed }, mull: w > 0.9 ? 1 : 0 });

function villa(kit, bd) {
  const H = 6.1, G1 = 3.0;
  extrude(kit, U, 0, H, 'plaster', VG);
  const R = roof(kit, U, H + 0.05, { eave: 0.8, pitch: 0.24, col: '#5f5b57', fascia: '#4c4743', wall: VG, rafters: '#7a5a3c', rafterStep: 0.6, gutter: '#e2e2de' });
  // terzo piano arretrato sopra la metà est, col suo tetto scuro a padiglione
  const T = [Pt(4.6, 2.6), Pt(10.2, 2.6), Pt(10.2, 10.6), Pt(4.6, 10.6)], HT = 8.75;
  extrude(kit, T, H - 0.6, HT, 'plaster', '#e3e1db');
  const RT = roof(kit, T, HT + 0.05, { eave: 0.6, pitch: 0.2, col: '#4e4d4c', fascia: '#3e3d3c', wall: '#e3e1db', soffit: '#e8e6e0', gutter: '#e2e2de' });
  side(kit, F(T, 0, -1), (u) => { for (const d of [1.5, 4.1]) winV(kit, u(d), H + 0.85, 1.1, 1.3, 0.35); });
  side(kit, F(T, -1, 0), (u) => { winV(kit, u(4.0), H + 0.95, 0.8, 1.2, 0.5); });
  side(kit, F(T, 1, 0), (u) => { winV(kit, u(4.0), H + 0.95, 0.8, 1.2, 0.5); });
  side(kit, F(T, 0, 1), (u) => { winV(kit, u(2.8), H + 0.95, 1.0, 1.2, 0.6); });
  { const [x, y] = Pt(5.4, 6.0); antenna(kit, x, y, RT.top - 0.4, 2.2); const g = new THREE.CircleGeometry(0.32, 16); g.rotateY(-0.5); g.rotateX(-0.25); geo(kit, 'matte', g, '#eeeeec', x + 0.1, RT.top + 0.9, -y - 0.2); }

  side(kit, F(U, 0, -1), (u, L) => { // fronte sud sul giardino
    const x0 = Math.min(u(0), u(L)), x1 = Math.max(u(0), u(L)), X = (a, b) => [Math.min(u(a), u(b)), Math.max(u(a), u(b))];
    plinth(kit, x0, x1, 0.3, '#e4e2dc');
    // pannelli solari sulla falda sud, a ovest del terzo piano
    { const p = 0.24, e = R.e, z0 = -0.2, z1 = -2.4, Lz = Math.hypot(z0 - z1, (z0 - z1) * p), [a, b] = X(1.4, 4.3);
      const g = new THREE.BoxGeometry(b - a, 0.05, Lz); g.rotateX(Math.atan(p)); geo(kit, 'dark', g, '#1f2731', (a + b) / 2, e + (0.8 - (z0 + z1) / 2) * p + 0.09, (z0 + z1) / 2);
      for (let k = 1; k < 4; k++) { const xx = a + (b - a) * k / 4, g2 = new THREE.BoxGeometry(0.03, 0.06, Lz); g2.rotateX(Math.atan(p)); geo(kit, 'metal', g2, '#b9bcbf', xx, e + (0.8 - (z0 + z1) / 2) * p + 0.1, (z0 + z1) / 2); } }
    // piano terra: portone in legno a due ante, portafinestre, lampade
    door(kit, u(3.6), 0.3, 1.35, 2.3, '#6a4128', { panels: true, frame: '#5a3520', step: '#e0ddd6' });
    french(kit, u(1.5), 0.3, 1.2, 2.2, { frame: VW, shut: { type: 'roller', col: ROLL, closed: 0.2 }, mull: 1 });
    winV(kit, u(5.4), 1.1, 1.0, 1.3, 0.25);
    french(kit, u(8.4), 0.3, 1.2, 2.2, { frame: VW, shut: { type: 'roller', col: ROLL, closed: 0.1 }, mull: 1 });
    for (const d of [2.7, 4.5]) lampW(kit, u(d), 2.15, '#e8e8e4');
    // portico: falda in coppi davanti al poggiolo, retta da colonne bianche tonde
    { const [a, b] = X(-0.25, 6.75), zA = 1.15, zB = 2.0, yA = 2.86, yB = 2.62, g = new THREE.BoxGeometry(b - a, 0.08, Math.hypot(zB - zA, yA - yB));
      g.rotateX(Math.atan2(yA - yB, zB - zA)); geo(kit, 'roof', g, TILE, (a + b) / 2, (yA + yB) / 2 + 0.04, (zA + zB) / 2);
      kit.box('matte', VW, a, b, yB - 0.2, yB, zB - 0.06, zB); // frontalino bianco
      for (const d of [-0.05, 3.15, 6.45]) { const c = new THREE.CylinderGeometry(0.12, 0.13, yB - 0.2, 14); geo(kit, 'plaster', c, VW, u(d), (yB - 0.2) / 2, zB - 0.3); }
      kit.box('matte', '#d9d6cf', a, b, 0, 0.3, 0, zB); } // pavimento del portico
    // primo piano: poggiolo lungo in tubolare bianco, portafinestre
    { const [a, b] = X(0.2, 7.3); balcony(kit, a, b, G1, 1.2, { style: 'hbars', rail: '#f4f4f2', slab: '#efeeea', step: 0.12, h: 1.0 }); }
    for (const d of [1.9, 4.6]) french(kit, u(d), G1, 1.4, 2.3, { frame: VW, shut: { type: 'roller', col: ROLL, closed: 0.15 }, mull: 1 });
    french(kit, u(7.6), G1, 0.9, 2.3, { frame: VW, shut: { type: 'roller', col: ROLL, closed: 0.1 }, mull: 0 });
    winV(kit, u(9.8), G1 + 0.9, 1.0, 1.3, 0.3);
    // scala esterna dal giardino (est) al pianerottolo del poggiolo, ringhiera bianca
    stair(kit, u(L - 0.1), u(7.4), G1, 0.0, 1.05, { col: '#ece9e2', wall: VW, rail: '#f4f4f2' });
    // pilastri bianchi alti fino alla gronda, coi pluviali, e la trave che li lega al muro
    for (const d of [6.75, 9.55]) { bx(kit, 'plaster', VW, u(d) - 0.14, u(d) + 0.14, 0, H - 0.1, 1.25, 1.53); pipe(kit, u(d) + 0.24, 0, H - 0.2, '#e4e4e0', 1.39); bx(kit, 'plaster', VW, u(d) - 0.1, u(d) + 0.1, H - 0.45, H - 0.2, 0, 1.3); }
    { const [a, b] = X(6.6, 9.7); kit.box('plaster', VW, a, b, H - 0.45, H - 0.15, 1.2, 1.56); }
    pipe(kit, u(0.15), 0, R.e, '#e4e4e0');
  });
  side(kit, F(U, -1, 0), (u, L) => { // ovest sul vialetto: muro grigio quasi cieco
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.3, '#e4e2dc');
    kit.box('plaster', VW, Math.min(u(0.0), u(0.55)), Math.max(u(0.0), u(0.55)), 0.3, H, 0, 0.05); // spigolo bianco sul fronte
    winV(kit, u(3.4), 1.1, 0.8, 1.2, 0.4); winV(kit, u(9.6), 1.1, 0.8, 1.2, 0.5);
    winV(kit, u(2.6), G1 + 0.9, 1.0, 1.3, 0.3); winV(kit, u(7.4), G1 + 0.9, 1.0, 1.3, 0.6); winV(kit, u(11.6), G1 + 1.2, 0.6, 0.8, 0.2);
    pipe(kit, u(L - 0.2), 0, R.e, '#e4e4e0');
  });
  side(kit, F(U, 1, 0), (u, L) => { for (const d of [3.0, 7.0, 11.0]) { winV(kit, u(d), 1.1, 1.0, 1.3, 0.4); winV(kit, u(d), G1 + 0.9, 1.0, 1.3, 0.4); } void L; });
  side(kit, F(U, 0, 1), (u, L) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.3, '#e4e2dc');
    for (const d of [2.2, 5.4, 8.6]) { winV(kit, u(d), 1.1, 1.0, 1.3, 0.5); winV(kit, u(d), G1 + 0.9, 1.0, 1.3, 0.5); }
    door(kit, u(4.0), 0.05, 0.9, 2.2, '#7a7e80', {});
  });
  bd.h = HT + 1.2; if (bd.collider) bd.collider.height = H;
}
// gli altri due pezzi OSM sono dentro la pianta unica: niente geometria, ma restano solidi
function villaPart(kit, bd) { bd.h = 6.5; if (bd.collider) bd.collider.height = 6.1; }

// ---------------------------------------------------------------- palazzina rossa a L
const RR = '#a9533f';
function rossa(kit, bd) {
  const P = bd.poly, H = 8.9, r = mulberry(5150);
  extrude(kit, P, 0, H, 'plaster', RR);
  const EW = [[255.9, 66.0], [265.5, 66.7], [261.3, 92.2], [254.6, 91.2]], WW = [[245.0, 74.3], [255.3, 76.0], [254.9, 89.7], [242.8, 87.8]];
  const ro = { eave: 0.7, pitch: 0.3, col: '#8c6452', fascia: '#5e4434', wall: RR, soffit: '#ebe5da', gutter: '#e6e6e2' };
  const R = roof(kit, EW, H + 0.05, ro); roof(kit, WW, H + 0.05, ro);
  for (const e of framesOf(P)) {
    if (e.L < 2.4) continue;
    kit.base = e.M; const u = fromEnd(e, e.A), n = Math.max(1, Math.floor(e.L / 3.0));
    plinth(kit, Math.min(u(0), u(e.L)), Math.max(u(0), u(e.L)), 0.45, '#8c8884');
    kit.box('matte', '#c9c4ba', Math.min(u(0), u(e.L)), Math.max(u(0), u(e.L)), 2.75, 2.85, 0, 0.05); // marcapiano chiaro
    for (let k = 0; k < n; k++) {
      const d = e.L * (k + 0.5) / n;
      if (k === Math.floor(n / 2) && e.L > 20) door(kit, u(d), 0.1, 1.0, 2.2, '#5a3a28', { glazed: true });
      else win(kit, u(d), 1.0, 1.0, 1.35, { frame: '#f2f0ea', sill: '#efece6', shut: { type: 'roller', col: '#eceae4', closed: 0.15 + 0.5 * r() } });
      for (const y of [3.85, 6.7]) win(kit, u(d), y, 1.0, 1.35, { frame: '#f2f0ea', sill: '#efece6', shut: { type: 'roller', col: '#eceae4', closed: 0.1 + 0.6 * r() } });
      if (r() < 0.35 && e.L > 6) ac(kit, u(d) + (u(1) > u(0) ? 1.0 : -1.0), 4.3 + (r() < 0.5 ? 2.85 : 0));
    }
    pipe(kit, u(0.25), 0, R.e, '#e6e6e2'); I(kit);
  }
  bd.h = R.top + 0.4; if (bd.collider) bd.collider.height = H;
}

export const CHIESA_VILLA_CUSTOM = { [CHV.V_O]: villa, [CHV.V_E]: villaPart, [CHV.V_N]: villaPart, [CHV.ROSSA]: rossa };

// ---------------------------------------------------------------- lotto davanti alla villa
// asse di via Chiesa (come chiesaest.js) e punto sul filo nord a d metri dall'asse
const AX = [[261, 20.5], [271, 22.4], [281, 24.1], [292, 25.8]];
const FL = (x, d = 3.75) => { let i = 0; while (i < AX.length - 2 && x > AX[i + 1][0]) i++; const A = AX[i], B = AX[i + 1], t = (x - A[0]) / (B[0] - A[0]), y = A[1] + (B[1] - A[1]) * t, L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L; return [x + nx * d, y + ny * d]; };

export function chiesaVillaLot(o) {
  const { kit, col } = o;
  const seg = (A, B, fn) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); fn(L); I(kit); return { L, a }; };
  // gabbione: ciottoli chiari nella rete zincata, coperchio in rete
  const gab = (A, B, h = 1.1, w = 0.22) => { const { L, a } = seg(A, B, (L) => {
    kit.box('pebble', '#ffffff', 0, L, 0, h, -w, w);
    for (const zz of [-w - 0.01, w + 0.01]) { for (let yy = 0.02; yy < h; yy += 0.36) kit.box('metal', '#9a9ea2', 0, L, yy, yy + 0.012, zz - 0.006, zz + 0.006); for (let x = 0; x < L; x += 0.255) kit.box('metal', '#9a9ea2', x, x + 0.012, 0, h, zz - 0.006, zz + 0.006); }
    kit.box('metal', '#a8acb0', 0, L, h, h + 0.012, -w - 0.01, w + 0.01); });
    col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, w, a), h); };
  const chain = (pts, h) => { for (let i = 0; i < pts.length - 1; i++) gab(pts[i], pts[i + 1], h); };
  // curva del gabbione sull'angolo del vialetto (Bézier fra il lato del vialetto e il filo della via)
  const C0 = [271.95, 29.2], CC = [272.15, 26.55], C1 = FL(274.6), arc = [];
  for (let k = 0; k <= 6; k++) { const t = k / 6, s = 1 - t; arc.push([s * s * C0[0] + 2 * s * t * CC[0] + t * t * C1[0], s * s * C0[1] + 2 * s * t * CC[1] + t * t * C1[1]]); }
  chain([[271.2, 41.3], [271.6, 35.2], C0], 1.0); chain(arc, 1.1);
  // cancelletto grigio, pilastro a gabbione con la cassetta e il citofono, gabbioni, cancello carraio, pilastro
  gate(kit, col, FL(274.65), FL(275.75), 'sliding', { h: 1.1, col: '#8e908f' });
  gab(FL(275.8), FL(276.45), 1.35, 0.26);
  seg(FL(275.8, 3.48), FL(276.45, 3.48), (L) => { kit.box('metal', '#5c6064', 0.12, L - 0.12, 0.75, 1.2, -0.05, 0.0); kit.box('matte', '#d8d8d4', 0.2, L - 0.2, 0.9, 1.0, -0.06, -0.05); kit.box('metal', '#b9bcbf', L / 2 - 0.08, L / 2 + 0.08, 1.24, 1.32, -0.03, 0.0); });
  gab(FL(276.45), FL(281.0), 1.1);
  gate(kit, col, FL(281.05), FL(283.5), 'sliding', { h: 1.25, col: '#8e908f' });
  gab(FL(283.55), FL(284.15), 1.35, 0.26);
  // suoli: vialetto in ghiaia chiara lungo il fianco ovest, prato, lastre fino al portone, pavimento davanti al carraio
  surface(o, [FL(268.9, 3.45), FL(271.9, 3.45), [271.75, 29.3], [270.95, 41.4], [269.35, 52.6], [268.6, 56.7], [264.6, 56.1], [264.85, 48.6], [266.25, 38.7], [267.6, 30.2]], 'whiteGravel', 0.065);
  surface(o, [[272.4, 29.2], [273.4, 27.0], FL(284.0, 4.0), Pt(VL + 0.2, -0.1), Pt(0, -0.1), [271.45, 41.2]], 'grass', 0.06);
  { const A = FL(275.2, 4.0), B = Pt(3.6, -2.0), L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L * 0.6, ny = (B[0] - A[0]) / L * 0.6;
    surface(o, [[A[0] - nx, A[1] - ny], [A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny]], 'concrete', 0.07); }
  surface(o, [FL(281.1, 4.0), FL(283.5, 4.0), Pt(VL + 1.0, -2.0), Pt(VL - 1.3, -2.0)], 'concrete', 0.07);
  // piante: lagerstroemie lungo i gabbioni, l'albero a foglia chiara in mezzo al prato, lavande, glicine sul gabbione
  const tree = (sp, x, y, h, w, c, light = 0.62, rr = 0.2) => { addTree(sp, x, -y, h, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  for (const [x, y] of [[273.4, 29.9], [276.9, 29.4], [279.9, 29.9], [272.7, 35.5]]) tree('broad', x, y, 2.8, 0.5, '#a8b45e', 0.74, 0.1);
  tree('broad', 277.6, 34.2, 4.0, 1.2, '#b4cc62', 0.82, 0.18);
  for (const [x, y] of [[274.0, 38.5], [275.3, 38.6], [276.4, 40.6], [279.0, 41.6], [280.4, 41.9], [272.3, 40.6]]) bush(x, y, 0.55, 0.6, '#7d7e98', 0.6);
  for (const [x, y] of [[281.6, 31.5], [282.5, 36.0], [281.9, 39.5]]) bush(x, y, 1.1, 0.9, '#5d7a3c', 0.5);
  hedgeLine(kit, col, [271.25, 38.2], [271.15, 41.3], 2.0, 0.35, 'wisteria');
  kit.base = new THREE.Matrix4(); for (const [u, c] of [[2.75, '#b5643c'], [4.45, '#b5643c'], [8.0, '#9a5a3c']]) { const [x, y] = Pt(u, -0.6); kit.box('matte', c, x - 0.22, x + 0.22, 0.3, 0.68, -y - 0.22, -y + 0.22); hedgeBox(kit, x - 0.25, x + 0.25, 0.66, 1.05, -y - 0.25, -y + 0.25, 'box', { ends: [true, true] }); }
  I(kit);
}
