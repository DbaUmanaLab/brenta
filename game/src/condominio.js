// Condominio bianco di via Marconi, oltre la strada laterale a est della concessionaria (rilievo Street View 2023-2025,
// immagini usate solo come riferimento visivo).
//  - edificio (OSM 1421123465): tre piani, 15,3 × 41,6 m, intonaco bianco, tetto piano con la scossalina grigio scuro.
//    Testata sud: logge coi parapetti pieni bianchi che girano sull'angolo sud-ovest e il solaio di copertura a cornice,
//    la tenda da sole bianca sul terrazzo del piano terra; a est muro pieno con le finestre strette. Fronte est: quattro
//    gruppi di balconi coi parapetti in pannelli bronzo e il corpo rivestito marrone in fondo a nord col balcone vetrato.
//    I fronti ovest e nord non sono nelle foto: balconi a parapetto bianco come la testata, ingresso verso la strada.
//  - lotto: recinzione a doghe bianche su muretto con la siepe di lauro, cancelletto pedonale coi pilastri, le cassette
//    della posta e il citofono; giardinetti privati a est divisi da pannelli bianchi coi cancelletti in rete; rampa
//    dell'autorimessa scavata nel terreno fra muri in cemento; cortile in autobloccanti col cancello scorrevole in fondo
//    alla strada di servizio; casetta col tetto verde; rimessa in blocchi di cemento col tetto in coppi (OSM 367675438).
//  - fuori: parcheggio asfaltato a sud con gli stalli e il posto disabili, l'aiuola d'angolo, i lampioni, il palo della
//    linea elettrica; la rete elettrosaldata bianca lungo via Marconi è lo stile di recinzione 'ccWeldMesh' (viachiesa.js).
// Terna del condominio: a verso est lungo la testata sud, b verso nord lungo il fronte est, origine nell'angolo sud-ovest.
import * as THREE from 'three';
import { W, edgesOf, facadeFrame, boxPolyRot } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addGroundHole, addGroundLayer } from './underpass.js';
import { hedgeBox } from './hedges.js';
import { ctex, decal, win, glassDoor, sectional, wallLamp } from './concessionaria.js';

export const CONDO_ID = 1421123465, BLOCK_SHED_ID = 367675438;
const CONDO_P = [[582.1, 546.8], [577.7, 588.2], [592.9, 589.8], [597.3, 548.4]];
const SHED_P = [[606.6, 586.9], [606.6, 584.5], [608.3, 584.8], [608.6, 579.0], [602.4, 577.5], [600.9, 577.6], [600.9, 586.7]];

// terna (a, b): e = est lungo la testata, u = nord lungo il fronte est
const A0 = CONDO_P[0], NB = Math.hypot(CONDO_P[1][0] - A0[0], CONDO_P[1][1] - A0[1]);
const U = [(CONDO_P[1][0] - A0[0]) / NB, (CONDO_P[1][1] - A0[1]) / NB], E = [U[1], -U[0]];
const WD = Math.hypot(CONDO_P[3][0] - A0[0], CONDO_P[3][1] - A0[1]), DP = NB;
const CP = (a, b) => [A0[0] + a * E[0] + b * U[0], A0[1] + a * E[1] + b * U[1]];
const toAB = (x, y) => { const dx = x - A0[0], dy = y - A0[1]; return [dx * E[0] + dy * E[1], dx * U[0] + dy * U[1]]; };
const MC = new THREE.Matrix4().makeRotationY(Math.atan2(E[1], E[0])).setPosition(A0[0], 0, -A0[1]); // locale (a, y, -b)
// via Marconi (rotta di marconiEst): asse e lato nord-ovest
const MT = [(652.7 - 342) / 418.24, (577 - 297) / 418.24];
const mAt = (s, off) => [342 + MT[0] * s - MT[1] * off, 297 + MT[1] * s + MT[0] * off];

const WHITE = '#f1f1ee', BRONZE = '#8a6a56', BROWN = '#6c4e3e', WIN_BROWN = '#4f3d33', SHUT = '#eeeeec', CAP = '#50555a';
const FL = [0.15, 3.15, 6.15], ROOF = 9.15, PAR = 9.65;

// rampa dell'autorimessa (a, b) e profondità del fondo
const RA0 = 19.2, RA1 = 22.6, RB0 = -2.9, RB1 = 19.5, RBL = 1.5, RD = -2.9;
const rampY = (b) => (b <= RBL ? RD : RD * (1 - (b - RBL) / (RB1 - RBL)));

export function condoPrepare() {
  addGroundHole([CP(RA0, RB0), CP(RA1, RB0), CP(RA1, RB1), CP(RA0, RB1)]);
  addGroundLayer((x, z) => {
    const [a, b] = toAB(x, -z);
    return a > RA0 && a < RA1 && b > RB0 && b < RB1 ? rampY(b) : null;
  });
}

// ---------------------------------------------------------------- utilità
const bx = (kit, mat, col, a0, a1, y0, y1, b0, b1) => kit.box(mat, col, a0, a1, y0, y1, -b1, -b0); // box nella terna (a, b)
const geoAt = (kit, mat, g, col, a, y, b) => { g.translate(a, y, -b); kit.add(mat, g, col); };
const framesOf = (poly) => edgesOf(poly.map(W)).map((e) => ({ ...e, ...facadeFrame(e.A, e.B, e.N), L: e.len }));
const best = (F, f) => F.reduce((p, e) => (f(e) > f(p) ? e : p));
function flatPoly(kit, pts, y, mat, color, tile = 0) { // poligono orizzontale in dati
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
  if (tile) { const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getY(i) / tile); }
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0); kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
const rect = (a0, a1, b0, b1) => [CP(a0, b0), CP(a1, b0), CP(a1, b1), CP(a0, b1)];
// terna di un tratto rettilineo da P a Q (dati): x lungo il tratto
function segFrame(P, Q) {
  const dx = Q[0] - P[0], dz = -(Q[1] - P[1]), L = Math.hypot(dx, dz), th = Math.atan2(-dz, dx);
  return { M: new THREE.Matrix4().makeRotationY(th).setPosition(P[0], 0, -P[1]), L, th };
}
function collide(col, P, Q, h = 1.5, hw = 0.15) {
  if (!col) return; const { L, th } = segFrame(P, Q);
  col.addPolygon(boxPolyRot((P[0] + Q[0]) / 2, -(P[1] + Q[1]) / 2, L / 2, hw, th), h);
}

// ---------------------------------------------------------------- texture
const numberTex = () => ctex('co:num', 128, 128, (g, w, h) => {
  g.fillStyle = '#2a5a9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f2'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#f4f4f2'; g.font = 'bold 72px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('12', w / 2, h / 2 + 4);
});
const mailTex = () => ctex('co:mail', 256, 256, (g, w, h) => {
  g.fillStyle = '#4a4f55'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const x = 10 + c * 82, y = 10 + r * 60; g.fillStyle = '#5c6268'; g.fillRect(x, y, 74, 52);
    g.fillStyle = '#202326'; g.fillRect(x + 10, y + 8, 54, 6); g.fillStyle = '#e8e8e4'; g.fillRect(x + 20, y + 26, 34, 12);
  }
});
const intercomTex = () => ctex('co:intercom', 96, 256, (g, w, h) => {
  g.fillStyle = '#b9bdc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1e20'; g.fillRect(18, 14, 60, 44);
  for (let i = 0; i < 8; i++) { g.fillStyle = '#e9ebec'; g.fillRect(14, 72 + i * 20, 52, 14); g.fillStyle = '#6a6e72'; g.beginPath(); g.arc(76, 79 + i * 20, 6, 0, 7); g.fill(); }
});
const wheelTex = (bg) => ctex('co:wheel' + bg, 128, 128, (g, w, h) => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = '#f4f4f2'; g.strokeStyle = '#f4f4f2'; g.lineWidth = 9;
  g.beginPath(); g.arc(64, 28, 10, 0, 7); g.fill();
  g.beginPath(); g.moveTo(60, 42); g.lineTo(60, 78); g.lineTo(88, 78); g.lineTo(98, 104); g.stroke();
  g.beginPath(); g.arc(58, 84, 26, 0.6, 3.9); g.stroke();
});

// ---------------------------------------------------------------- recinzioni e cancelli (terna di un tratto: x lungo, z di traverso)
const WALL_C = '#cfccc4', BOARD = '#f2f2f0', POST = '#e4e4e2';
function boardFence(kit, x0, x1, { wall = 0.42, n = 4, y = 0 } = {}) { // muretto e doghe bianche in alluminio
  kit.box('matte', WALL_C, x0, x1, y, y + wall, -0.12, 0.12);
  kit.box('matte', '#bdbab2', x0, x1, y + wall - 0.03, y + wall, -0.13, 0.13);
  for (let k = 0; k < n; k++) { const yy = y + wall + 0.05 + k * 0.25; kit.box('matte', BOARD, x0, x1, yy, yy + 0.21, -0.022, 0.022); }
  const top = y + wall + 0.05 + n * 0.25;
  kit.box('matte', POST, x0, x1, top - 0.01, top + 0.02, -0.03, 0.03);
  const m = Math.max(1, Math.round((x1 - x0) / 2.2));
  for (let i = 0; i <= m; i++) { const x = x0 + (x1 - x0) * i / m; kit.box('matte', POST, x - 0.04, x + 0.04, y + wall, top + 0.03, -0.04, 0.04); }
  return top;
}
function meshLeaf(kit, x0, x1, y0, y1, z = 0, col = '#f0f0ee') { // anta in rete elettrosaldata bianca
  for (const x of [x0, x1 - 0.04]) kit.box('metal', col, x, x + 0.04, y0, y1, z - 0.02, z + 0.02);
  for (const y of [y0, y1 - 0.04]) kit.box('metal', col, x0, x1, y, y + 0.04, z - 0.02, z + 0.02);
  for (let x = x0 + 0.1; x < x1 - 0.06; x += 0.1) kit.box('metal', col, x - 0.004, x + 0.004, y0, y1, z - 0.004, z + 0.004);
  for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.2) kit.box('metal', col, x0, x1, y - 0.004, y + 0.004, z - 0.006, z + 0.006);
  kit.box('metal', '#9a9ea2', x1 - 0.16, x1 - 0.04, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, z - 0.05, z + 0.05); // maniglia
}
// tratto di recinzione perimetrale in dati da P a Q; gaps = [[t0, t1]] in metri lungo il tratto
function perimeter(kit, col, P, Q, gaps = []) {
  const { M, L } = segFrame(P, Q); kit.base = M;
  let t = 0;
  for (const [g0, g1] of [...gaps, [L, L]]) { if (g0 - t > 0.05) boardFence(kit, t, g0); t = g1; }
  kit.base = new THREE.Matrix4();
  const dx = (Q[0] - P[0]) / L, dy = (Q[1] - P[1]) / L; t = 0;
  for (const [g0, g1] of [...gaps, [L, L]]) { if (g0 - t > 0.05) collide(col, [P[0] + dx * t, P[1] + dy * t], [P[0] + dx * g0, P[1] + dy * g0]); t = g1; }
  return M;
}

// ---------------------------------------------------------------- balconi (terna di facciata: x lungo, z fuori)
function balcony(kit, x0, x1, y, d, kind) {
  kit.box('matte', '#e6e6e2', x0, x1, y - 0.22, y, 0, d);                         // soletta
  if (kind === 'bronze') {
    kit.box('matte', BRONZE, x0, x1, y - 0.28, y + 1.05, d - 0.05, d);
    for (const x of [x0, x1 - 0.05]) kit.box('matte', BRONZE, x, x + 0.05, y - 0.28, y + 1.05, 0, d);
    const n = Math.max(2, Math.round((x1 - x0) / 1.25));
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; kit.box('matte', '#6f5444', x - 0.008, x + 0.008, y - 0.28, y + 1.05, d, d + 0.004); }
    kit.box('matte', '#7a5d4b', x0, x1, y + 1.05, y + 1.08, d - 0.07, d + 0.01);
  } else if (kind === 'white') {
    kit.box('plaster', WHITE, x0, x1, y - 0.3, y + 1.05, d - 0.16, d);
    for (const x of [x0, x1 - 0.16]) kit.box('plaster', WHITE, x, x + 0.16, y - 0.3, y + 1.05, 0, d);
    kit.box('matte', '#e2e2de', x0 - 0.01, x1 + 0.01, y + 1.05, y + 1.09, d - 0.18, d + 0.01);
  } else { // vetro satinato su montanti bianchi
    kit.box('glass', '#c9d3d6', x0 + 0.05, x1 - 0.05, y + 0.08, y + 1.0, d - 0.05, d - 0.03);
    kit.box('matte', WHITE, x0, x1, y - 0.3, y + 0.08, d - 0.06, d);
    kit.box('metal', '#e8e8e6', x0, x1, y + 1.0, y + 1.05, d - 0.07, d - 0.01);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.6))) kit.box('metal', '#e8e8e6', x - 0.025, x + 0.025, y, y + 1.05, d - 0.07, d - 0.01);
  }
  kit.box('metal', '#d8d8d6', x1 - 0.35, x1 - 0.3, y - 0.25, y - 0.2, d, d + 0.1);    // doccione
}
let RR = 77; const rr = () => ((RR = (RR * 16807) % 2147483647) / 2147483647);
const fwin = (kit, x, f, o = {}) => win(kit, x, FL[f] + 0.95, o.w ?? 1.1, o.h ?? 1.4, { roll: o.roll ?? 0.15 + rr() * 0.6, frame: o.frame ?? '#f6f6f4', shutter: SHUT, ...o });
const fdoor = (kit, x, f, o = {}) => win(kit, x, FL[f], o.w ?? 1.4, 2.35, { door: true, roll: o.roll ?? 0.2 + rr() * 0.6, frame: o.frame ?? '#f6f6f4', shutter: SHUT, ...o });
function pot(kit, x, y, z, s = 1) {
  const g = new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.35 * s, 8); g.translate(x, y + 0.175 * s, z); kit.add('matte', g, '#8a5a40');
  const l = new THREE.IcosahedronGeometry(0.28 * s, 0); l.translate(x, y + 0.5 * s, z); kit.add('leaf', l, '#4f7f3a');
}

// ---------------------------------------------------------------- edificio
function condo(kit, bd, ctx) {
  const sc = ctx.scene, col = ctx.world?.collision;
  RR = 77;
  kit.base = MC;
  bx(kit, 'plaster', WHITE, 0, WD, 0, PAR, 0, DP);
  bx(kit, 'matte', '#c4c3bd', -0.02, WD + 0.02, 0, 0.3, -0.02, DP + 0.02);           // zoccolo
  for (const [a0, a1, b0, b1] of [[-0.06, WD + 0.06, -0.06, 0.3], [-0.06, WD + 0.06, DP - 0.3, DP + 0.06], [-0.06, 0.3, -0.06, DP + 0.06], [WD - 0.3, WD + 0.06, -0.06, DP + 0.06]])
    bx(kit, 'matte', CAP, a0, a1, PAR, PAR + 0.07, b0, b1);                           // scossalina
  bx(kit, 'matte', '#7d7f80', 0.3, WD - 0.3, PAR - 0.02, PAR + 0.01, 0.3, DP - 0.3);  // guaina
  for (const [a, b] of [[3, 8], [12, 15], [4, 24], [11, 30], [7, 37]]) geoAt(kit, 'metal', new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8), '#b7bbbe', a, PAR + 0.35, b); // sfiati
  bx(kit, 'metal', '#9ea2a5', 7.5, 7.56, PAR, PAR + 2.6, 20, 20.06);                  // antenna
  for (const y of [PAR + 2.0, PAR + 2.4]) bx(kit, 'metal', '#9ea2a5', 7.0, 8.1, y, y + 0.03, 20, 20.03);

  const F = framesOf(CONDO_P);
  const S = best(F, (e) => e.N[1]), Ef = best(F, (e) => e.N[0]), Nf = best(F, (e) => -e.N[1]), Wf = best(F, (e) => -e.N[0]);
  const pipe = (x, z = 0.03) => kit.box('matte', '#ececea', x - 0.05, x + 0.05, 0.2, PAR - 0.2, z, z + 0.1);

  // --- testata sud (x = a): logge a sinistra, muro con le finestre strette a destra
  kit.base = S.M;
  for (const f of [0, 1, 2]) for (const x of [2.3, 6.6]) fdoor(kit, x, f, { w: 1.7, frame: WIN_BROWN, roll: 0.35 + rr() * 0.3 });
  for (const f of [0, 1, 2]) fwin(kit, 12.4, f, { w: 0.6, h: 1.25, roll: 0.15 });
  pipe(9.9);
  // tenda da sole sul terrazzo del piano terra
  { const g = new THREE.BoxGeometry(9.4, 0.03, 2.5); g.rotateX(0.16); g.translate(4.5, 2.55, 1.25); kit.add('matte', g, '#f4f3ee');
    kit.box('matte', '#f4f3ee', -0.2, 9.2, 2.1, 2.36, 2.47, 2.5);
    kit.box('metal', '#d0d2d4', -0.2, 9.2, 2.78, 2.9, 0.0, 0.18);
    for (const x of [0.4, 8.6]) { const a = new THREE.BoxGeometry(0.04, 0.04, 2.5); a.rotateX(0.16); a.translate(x, 2.5, 1.25); kit.add('metal', a, '#c8cacc'); } }
  // --- logge sud e sud-ovest: solette a L coi parapetti bianchi pieni, il solaio di copertura a cornice
  kit.base = MC;
  for (const y of [FL[1], FL[2]]) {
    bx(kit, 'matte', '#e6e6e2', -1.6, 9.6, y - 0.22, y, -1.6, 0); bx(kit, 'matte', '#e6e6e2', -1.6, 0, y - 0.22, y, 0, 5.2);
    bx(kit, 'plaster', WHITE, -1.6, 9.6, y - 0.3, y + 1.05, -1.6, -1.44);
    bx(kit, 'plaster', WHITE, -1.6, -1.44, y - 0.3, y + 1.05, -1.6, 5.2);
    bx(kit, 'plaster', WHITE, 9.44, 9.6, y - 0.3, y + 1.05, -1.6, 0);
    bx(kit, 'plaster', WHITE, -1.6, 0, y - 0.3, y + 1.05, 5.04, 5.2);
    bx(kit, 'matte', '#e2e2de', -1.62, 9.62, y + 1.05, y + 1.09, -1.62, -1.42);
    bx(kit, 'matte', '#e2e2de', -1.62, -1.42, y + 1.05, y + 1.09, -1.62, 5.22);
    pot(kit, 8.6, y, 1.0); pot(kit, -0.8, y, -4.2, 0.8);
  }
  bx(kit, 'plaster', WHITE, -1.6, 9.6, ROOF - 0.05, PAR, -1.6, 0);                    // cornice della copertura
  bx(kit, 'plaster', WHITE, -1.6, 0, ROOF - 0.05, PAR, 0, 5.2);
  bx(kit, 'matte', CAP, -1.66, 9.66, PAR, PAR + 0.07, -1.66, -1.3); bx(kit, 'matte', CAP, -1.66, -1.3, PAR, PAR + 0.07, -1.66, 5.26);
  bx(kit, 'plaster', WHITE, 9.44, 9.6, FL[1] + 1.05, ROOF, -1.6, 0);                  // lama verticale che chiude le logge
  bx(kit, 'plaster', WHITE, -1.6, 0, FL[1] + 1.05, ROOF, 5.04, 5.2);

  // --- fronte est (x = b): quattro gruppi di balconi bronzo, il corpo marrone a nord
  kit.base = Ef.M;
  const G = [[1.2, 8.4], [10.8, 16.0], [18.6, 23.8], [26.4, 31.6]];
  for (const [x0, x1] of G) {
    for (const f of [1, 2]) { balcony(kit, x0, x1, FL[f], 1.5, 'bronze'); if (rr() < 0.6) pot(kit, x1 - 0.6, FL[f], 0.5, 0.9); }
    for (const f of [0, 1, 2]) { fdoor(kit, x0 + 1.4, f); fdoor(kit, x1 - 1.4, f, { w: 1.2 }); }
    kit.box('matte', '#e9e9e7', x0 + 2.6, x0 + 3.4, FL[1] + 0.02, FL[1] + 0.6, 0.15, 0.45);   // condizionatori
  }
  for (const x of [9.6, 17.3, 25.1]) for (const f of [0, 1, 2]) fwin(kit, x, f, { w: 0.7, h: 1.3 });
  kit.box('matte', BROWN, 32.6, DP + 0.02, FL[1] - 0.3, ROOF, 0, 0.1);                   // corpo rivestito
  for (let x = 33.5; x < DP; x += 1.2) kit.box('matte', '#5c4234', x - 0.006, x + 0.006, FL[1] - 0.3, ROOF, 0.1, 0.104);
  for (const f of [1, 2]) for (const x of [35, 39.3]) win(kit, x, FL[f] + 0.95, 1.2, 1.4, { roll: 0.3, frame: '#f6f6f4', shutter: SHUT });
  balcony(kit, 32.6, DP, FL[1], 1.6, 'glass');
  for (const x of [35, 39.3]) fdoor(kit, x, 0, { w: 1.6 });
  pipe(0.25); pipe(32.35);
  // --- fronte nord (x = WD - a)
  kit.base = Nf.M;
  kit.box('matte', BROWN, -0.02, 3.2, FL[1] - 0.3, ROOF, 0, 0.1);
  for (const f of [0, 1, 2]) { fwin(kit, 6.0, f); fwin(kit, 10.6, f); if (f === 0) fwin(kit, 1.6, f, { w: 0.7 }); }
  pipe(13.8);
  // --- fronte ovest (x = DP - b): ingresso al centro, balconi bianchi, vano scala
  kit.base = Wf.M;
  const xb = (b) => DP - b;
  for (const [b0, b1] of [[8, 14], [27, 33]]) for (const f of [1, 2]) balcony(kit, xb(b1), xb(b0), FL[f], 1.4, 'white');
  for (const [b0, b1] of [[8, 14], [27, 33]]) for (const f of [0, 1, 2]) { fdoor(kit, xb(b0 + 1.5), f); fdoor(kit, xb(b1 - 1.5), f, { w: 1.2 }); }
  for (const b of [17.2, 24.4, 37.5]) for (const f of [0, 1, 2]) fwin(kit, xb(b), f);
  glassDoor(kit, xb(20.8), 1.8, 2.45, { y: 0.15, frame: WIN_BROWN });
  kit.box('matte', '#c9c8c2', xb(20.8) - 1.4, xb(20.8) + 1.4, 0, 0.15, 0, 1.4);          // pianerottolo
  kit.box('plaster', WHITE, xb(20.8) - 1.6, xb(20.8) + 1.6, 2.75, 2.95, 0, 1.5);        // pensilina
  wallLamp(kit, xb(20.8), 2.72);
  decal(sc, Wf.M, xb(20.8) + 1.25, 2.0, 0.02, 0.3, 0.3, numberTex());
  for (const y of [4.55, 7.55]) win(kit, xb(20.8), y, 0.8, 1.2, { roll: 0, frame: WIN_BROWN, sill: false }); // vano scala
  pipe(xb(0.3) - 0.2); pipe(xb(41.2) + 0.1);

  // --- lotto
  site(kit, sc, col);
  kit.base = new THREE.Matrix4();
  bd.h = PAR + 0.1; if (bd.collider) bd.collider.height = bd.h;
}

function site(kit, sc, col) {
  // superfici: giardini, vialetti, cortile, parcheggio
  flatPoly(kit, rect(0, WD, -3.2, 0), 0.06, 'matte', '#5f8a3e');
  flatPoly(kit, rect(-0.3, 9.3, -2.4, 0), 0.075, 'pavers', '#c7c3ba', 1.6);
  flatPoly(kit, rect(-5.2, 0, -3.2, DP + 2.3), 0.06, 'matte', '#5f8a3e');
  flatPoly(kit, rect(-5.4, 0, 19.7, 21.9), 0.075, 'pavers', '#c9c6bf', 1.6);            // vialetto d'ingresso
  flatPoly(kit, rect(WD, 17.9, -0.0, 33.5), 0.06, 'matte', '#5f8a3e');
  flatPoly(kit, rect(WD, WD + 1.2, 0, 33.5), 0.075, 'pavers', '#cfccc4', 1.6);           // terrazzini dei giardini
  flatPoly(kit, rect(17.9, RA0 - 0.2, -2.4, RB1), 0.075, 'pavers', '#c9c6bf', 1.6);    // camminamento lungo la rampa
  flatPoly(kit, [...rect(17.9, 22.72, RB1, 33.5).slice(0, 2), CP(22.72, DP + 2.3), CP(0, DP + 2.3), CP(0, DP), CP(WD, DP), CP(WD, 33.5), CP(17.9, 33.5)], 0.075, 'pavers', '#c3c1bb', 1.8);
  flatPoly(kit, rect(WD, 17.9, -3.2, 0), 0.06, 'matte', '#5f8a3e');

  // recinzione perimetrale a doghe bianche: sud, ovest (col cancelletto), est sopra il muro della rampa (col cancello), nord
  const SW = CP(-5.3, -3.3), SE = CP(22.72, -3.3), NE = CP(22.72, DP + 2.4), NW = CP(-6.0, DP + 2.4);
  perimeter(kit, col, SW, SE);
  const lw = Math.hypot(NW[0] - SW[0], NW[1] - SW[1]), tG = (b) => (b + 3.3) / (DP + 5.7) * lw;
  const Mw = perimeter(kit, col, NW, SW, [[lw - tG(21.65), lw - tG(18.6)]]);
  perimeter(kit, col, SE, NE, [[22.3, 26.9]]);
  perimeter(kit, col, NE, NW);
  // siepe di lauro dietro le doghe a sud e a ovest
  kit.base = MC;
  hedgeBox(kit, -4.9, 15.0, 0, 1.95, 3.2, 2.5, 'laurel', { ends: [1, 1] });
  kit.base = MC.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
  hedgeBox(kit, -2.9, 18.3, 0, 1.95, -4.9, -4.2, 'laurel', { ends: [1, 1] });             // (x = b, z = a)
  hedgeBox(kit, 22.0, DP + 2.0, 0, 1.95, -5.3, -4.6, 'laurel', { ends: [1, 1] });

  // cancelletto pedonale: pilastri, anta a doghe, cassette della posta e citofono verso la strada
  {
    const fr = segFrame(NW, SW), M = fr.M, x0 = lw - tG(21.65), x1 = lw - tG(18.6); kit.base = M;
    // la strada è a ovest = +z in questa terna (va da nord a sud). Pilastro, anta, pilastro, muretto delle cassette
    const p1 = x0, l0 = x0 + 0.3, l1 = x0 + 1.4, p2 = x0 + 1.4, mb = x0 + 1.7;
    for (const x of [p1, p2]) { kit.box('plaster', '#e8e8e4', x, x + 0.3, 0, 1.78, -0.2, 0.2); kit.box('matte', '#d4d4d0', x - 0.02, x + 0.32, 1.78, 1.84, -0.22, 0.22); }
    kit.box('plaster', '#e8e8e4', mb, x1, 0, 1.6, -0.2, 0.2); kit.box('matte', '#d4d4d0', mb - 0.02, x1 + 0.02, 1.6, 1.66, -0.22, 0.22);
    kit.box('metal', BOARD, l0 + 0.02, l1 - 0.02, 0.06, 1.62, -0.025, 0.025);
    for (let y = 0.3; y < 1.6; y += 0.25) kit.box('matte', '#d8d8d6', l0 + 0.02, l1 - 0.02, y, y + 0.012, -0.03, 0.03);
    kit.box('metal', '#9a9ea2', l1 - 0.2, l1 - 0.06, 0.95, 0.99, 0.02, 0.08);                 // maniglia
    decal(sc, M, (mb + x1) / 2, 0.95, 0.205, Math.min(1.15, x1 - mb - 0.1), 1.1, mailTex());
    decal(sc, M, p1 + 0.15, 1.2, 0.205, 0.16, 0.44, intercomTex());
    decal(sc, M, p2 + 0.15, 1.45, 0.205, 0.2, 0.2, numberTex());
    for (const x of [p1 + 0.15, p2 + 0.15]) { kit.box('dark', '#2c2f32', x - 0.1, x + 0.1, 1.84, 1.98, -0.1, 0.1); kit.box('matte', '#fff6d8', x - 0.08, x + 0.08, 1.98, 2.0, -0.08, 0.08); }
  }

  // giardinetti a est: divisori a doghe, recinzione sul camminamento coi cancelletti in rete
  kit.base = MC;
  for (const b of [9.6, 17.6, 25.6, 33.5]) { kit.base = MC; bx(kit, 'matte', WALL_C, WD + 0.05, 17.9, 0, 0.2, b - 0.1, b + 0.1); const fr = segFrame(CP(WD + 0.05, b), CP(17.9, b)); kit.base = fr.M; boardFence(kit, 0, fr.L, { wall: 0.2, n: 4 }); collide(col, CP(WD, b), CP(17.9, b)); }
  {
    const fr = segFrame(CP(17.9, -2.4), CP(17.9, 33.5)); kit.base = fr.M; // x = b + 2.4
    const gates = [5.2, 14.0, 22.0, 29.6].map((b) => b + 2.4);
    let t = 0; for (const g of [...gates, fr.L + 0.55]) { boardFence(kit, t, g - 0.55, { wall: 0.2, n: 4 }); t = g + 0.55; }
    gates.forEach((g, i) => { meshLeaf(kit, g - 0.5, g + 0.5, 0.06, 1.25); for (const x of [g - 0.55, g + 0.5]) kit.box('metal', '#e8e8e6', x, x + 0.05, 0, 1.3, -0.03, 0.03); });
    collide(col, CP(17.9, -2.4), CP(17.9, 33.5));
  }
  // vita nei giardini: ombrellone, tavolino, vasi, siepi basse, la casetta col tetto verde
  kit.base = MC;
  { geoAt(kit, 'metal', new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), '#d8d8d6', 16.9, 1.2, 30.8);
    geoAt(kit, 'matte', new THREE.ConeGeometry(1.3, 0.45, 10), '#f4f3ee', 16.9, 2.45, 30.8);
    bx(kit, 'matte', '#e8e8e6', 16.3, 17.3, 0.72, 0.76, 31.6, 32.4); }
  for (const [a, b] of [[16.2, 3.2], [16.4, 12.1], [16.1, 20.3], [16.3, 27.1]]) pot(kit, a, 0.07, -b, 1.2), pot(kit, a + 0.2, 0.07, -b - 1.1, 0.8);
  for (const b0 of [0.3, 9.9, 17.9, 25.9]) hedgeBox(kit, 17.15, 17.8, 0, 0.9, -b0 - 5.5, -b0 - 0.4, 'box', { ends: [1, 1] });
  hedgeBox(kit, -4.6, -0.4, 0, 1.0, -41.4, -40.6, 'box'); // vasca di bosso a nord-ovest
  {
    const a0 = 15.5, a1 = 17.8, b0 = -3.0, b1 = -0.4;
    bx(kit, 'matte', '#f0f0ee', a0, a1, 0, 2.3, b0, b1);
    for (let a = a0 + 0.25; a < a1; a += 0.25) bx(kit, 'matte', '#dcdcda', a - 0.006, a + 0.006, 0.05, 2.25, b0 - 0.005, b1 + 0.005);
    bx(kit, 'matte', '#4f7f4a', a0 - 0.15, a1 + 0.15, 2.3, 2.38, b0 - 0.15, b1 + 0.15);            // lamiera verde
    bx(kit, 'metal', '#d8d8d6', a0 - 0.15, a1 + 0.15, 2.22, 2.32, b1 + 0.15, b1 + 0.25);
    bx(kit, 'dark', '#2a2d30', a0 + 0.8, a0 + 1.4, 1.2, 1.7, b0 - 0.02, b0);                        // finestrella con l'inferriata
    for (let a = a0 + 0.9; a < a0 + 1.4; a += 0.12) bx(kit, 'metal', '#e8e8e6', a - 0.01, a + 0.01, 1.2, 1.7, b0 - 0.04, b0 - 0.02);
    bx(kit, 'matte', '#e8e8e6', a0 + 0.75, a0 + 1.45, 1.15, 1.75, b0 - 0.03, b0 - 0.01);
    if (col) { const c = CP((a0 + a1) / 2, (b0 + b1) / 2); col.addPolygon(boxPolyRot(c[0], -c[1], 1.15, 1.3, Math.atan2(E[1], E[0])), 2.4); }
  }
  for (const [a, b] of [[15.9, -1.0], [-4.3, 12], [-4.3, 28]]) bx(kit, 'matte', '#e9e9e7', a, a + 0.8, 0.06, 0.66, b, b + 0.3); // unità esterne

  // rampa dell'autorimessa: muri in cemento, fondo in pendenza con le righe antiscivolo, portone in fondo
  kit.base = MC;
  const top = 0.35;
  bx(kit, 'matte', '#bcb8af', RA0 - 0.2, RA0, RD - 0.25, top, RB0, RB1);
  bx(kit, 'matte', '#bcb8af', RA1, RA1 + 0.25, RD - 0.25, top, RB0 - 0.2, RB1);
  bx(kit, 'matte', '#bcb8af', RA0 - 0.2, RA1 + 0.25, RD - 0.25, top, RB0 - 0.2, RB0);
  for (let b = RB0 + 2.4; b < RB1; b += 2.4) for (const [a0, a1] of [[RA0 - 0.006, RA0], [RA1, RA1 + 0.006]]) bx(kit, 'dark', '#a7a399', a0, a1, RD, top, b - 0.006, b + 0.006); // giunti dei getti
  bx(kit, 'matte', '#a9a69e', RA0, RA1, RD - 0.2, RD + 0.02, RB0, RBL);                 // fondo piano
  {
    const len = Math.hypot(RB1 - RBL, -RD), ang = Math.atan2(-RD, RB1 - RBL);
    const M = MC.clone().multiply(new THREE.Matrix4().makeTranslation((RA0 + RA1) / 2, RD / 2, -(RBL + RB1) / 2)).multiply(new THREE.Matrix4().makeRotationX(ang));
    kit.base = M; kit.box('matte', '#b4b0a7', -(RA1 - RA0) / 2, (RA1 - RA0) / 2, -0.22, 0.02, -len / 2, len / 2);
    for (let z = -len / 2 + 0.3; z < len / 2 - 0.1; z += 0.35) kit.box('dark', '#8f8c85', -(RA1 - RA0) / 2 + 0.15, (RA1 - RA0) / 2 - 0.15, 0.02, 0.03, z - 0.03, z + 0.03);
  }
  { // portone sezionale grigio sul muro ovest del fondo, verso la rampa
    const M = MC.clone().multiply(new THREE.Matrix4().makeTranslation(RA0, RD + 0.02, -(-2.6))).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); // x verso nord, z verso la rampa
    kit.base = M; sectional(kit, 0, 3.4, 2.3); wallLamp(kit, 1.7, 2.55);
  }
  kit.base = MC; // canaletta col grigliato in fondo alla rampa e cordolo in cima
  bx(kit, 'dark', '#3a3c3e', RA0, RA1, RD + 0.02, RD + 0.04, RBL - 0.2, RBL);
  bx(kit, 'dark', '#3a3c3e', RA0, RA1, 0.06, 0.09, RB1 - 0.25, RB1);
  { const fr = segFrame(CP(RA0 - 0.1, -2.4), CP(RA0 - 0.1, RB1)); kit.base = fr.M; boardFence(kit, 0, fr.L, { wall: 0.0, y: top, n: 4 }); collide(col, CP(RA0 - 0.1, RB0), CP(RA0 - 0.1, RB1)); }
  meshLeafAt(kit, CP(17.9, RB1 + 0.2), CP(RA0 - 0.2, RB1 + 0.2)); // cancelletto del camminamento dal cortile
  collide(col, CP(RA1 + 0.12, RB0), CP(RA1 + 0.12, RB1), 1.6);
  collide(col, CP(RA0, RB0 - 0.1), CP(RA1, RB0 - 0.1), 1.6);

  // cancello scorrevole a doghe in fondo alla strada di servizio (chiuso), motore, lampeggiante, passo carrabile
  {
    const P0 = CP(22.72, -3.3 + 22.3), P1 = CP(22.72, -3.3 + 26.9), fr = segFrame(P0, P1); kit.base = fr.M;
    for (const x of [0, fr.L]) kit.box('matte', POST, x - 0.1, x + 0.1, 0, 1.75, -0.1, 0.1);
    kit.box('dark', '#4a4e52', 0, fr.L, 0, 0.03, -0.05, 0.05);                            // binario
    const z = -0.18; // lato del cortile: in questa terna +z guarda a est, verso la strada di servizio
    kit.box('matte', BOARD, 0.05, fr.L + 2.2, 0.08, 0.16, z - 0.04, z + 0.04);
    for (let k = 0; k < 5; k++) { const y = 0.2 + k * 0.27; kit.box('matte', BOARD, 0.05, fr.L + 2.2, y, y + 0.23, z - 0.022, z + 0.022); }
    kit.box('matte', POST, 0.05, fr.L + 2.2, 1.55, 1.6, z - 0.03, z + 0.03);
    for (const x of [0.05, fr.L + 2.15]) kit.box('matte', POST, x, x + 0.05, 0.08, 1.6, z - 0.03, z + 0.03);
    kit.box('matte', '#c9c6bf', fr.L + 0.3, fr.L + 0.9, 0, 0.1, z - 0.7, z - 0.25); kit.box('matte', '#3e4246', fr.L + 0.35, fr.L + 0.85, 0.1, 0.45, z - 0.62, z - 0.3);
    const lamp = new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10); lamp.translate(fr.L, 1.83, 0); kit.add('matte', lamp, '#f29a2a');
    for (const x of [0.25, fr.L - 0.25]) kit.box('matte', '#dcdcdc', x - 0.05, x + 0.05, 0, 0.55, 0.25, 0.35); // fotocellule
    decal(sc, fr.M, fr.L + 0.55, 1.0, 0.03, 0.34, 0.5, passoTexLocal());
    collide(col, P0, P1, 1.6);
  }

  // cortile: auto in sosta coi musi verso il corpo marrone
  const th = Math.atan2(E[1], E[0]);
  [[34.9, '#1f2328', 'sedan'], [37.5, '#b0202c', 'hatchback'], [42.7, '#2a2e33', 'compact']].forEach(([b, c, t]) => {
    const p = CP(17.6, b), rot = Math.atan2(-E[0], E[1]) + (rr() - 0.5) * 0.05, m = makeCarModel(c, t); // muso verso ovest
    m.position.set(p[0], 0.075, -p[1]); m.rotation.y = rot; addStaticCar(m); if (col) col.addPolygon(boxPolyRot(p[0], -p[1], 0.95, 2.1, rot), 1.4);
  });

  // ---- parcheggio a sud: asfalto, stalli bianchi, posto disabili, aiuola d'angolo
  const lot = [mAt(332.2, 5.7), mAt(357.2, 5.7), CP(16.6, -3.45), CP(-5.25, -3.45), [578.0, 535.2], [583.9, 524.6]];
  flatPoly(kit, lot, 0.07, 'matte', '#4e4f51');
  kit.base = MC;
  const stalls = [-4.6, -1.4, 1.1, 3.6, 6.1, 8.6, 11.1, 13.6, 16.1];
  for (const a of stalls) bx(kit, 'matte', '#e8e6df', a - 0.06, a + 0.06, 0.075, 0.085, -8.3, -3.6);
  bx(kit, 'matte', '#e8e6df', -4.6, 16.1, 0.075, 0.085, -3.75, -3.6);
  bx(kit, 'matte', '#2a5fb0', -4.5, -1.5, 0.074, 0.08, -8.2, -3.7);                     // posto disabili blu col bordo giallo
  for (const [a0, a1, b0, b1] of [[-4.6, -4.48, -8.3, -3.6], [-1.52, -1.4, -8.3, -3.6], [-4.6, -1.4, -8.3, -8.18]]) bx(kit, 'matte', '#f2c21a', a0, a1, 0.08, 0.088, b0, b1);
  { const M = MC.clone().multiply(new THREE.Matrix4().makeTranslation(-3.0, 0.09, 6.0)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); decal(sc, M, 0, 0, 0, 1.4, 1.4, wheelTex(null)); }
  { // cartello del posto disabili sul palo davanti alla recinzione
    const p = CP(-3.0, -3.65); kit.base = new THREE.Matrix4().makeRotationY(th).setPosition(p[0], 0, -p[1]);
    kit.box('metal', '#9aa0a6', -0.03, 0.03, 0, 2.3, -0.03, 0.03); kit.box('matte', '#1d4f9a', -0.3, 0.3, 1.7, 2.3, 0.03, 0.035);
    decal(sc, kit.base, 0, 2.0, 0.04, 0.5, 0.5, wheelTex('#1d4f9a'), 0);
    if (col) col.addPolygon(boxPolyRot(p[0], -p[1], 0.08, 0.08, 0), 2.3);
  }
  [[9.85, '#f4f4f2', 'minivan', 0.04], [2.35, '#8f969c', 'hatchback', -0.05]].forEach(([a, c, t, d]) => {
    const p = CP(a, -5.95), rot = Math.atan2(-U[0], U[1]) + Math.PI + d, m = makeCarModel(c, t);
    m.position.set(p[0], 0.07, -p[1]); m.rotation.y = rot; addStaticCar(m); if (col) col.addPolygon(boxPolyRot(p[0], -p[1], 0.95, 2.1, rot), 1.4);
  });
  { // aiuola d'angolo fra il parcheggio e la strada laterale
    const bed = [mAt(332.6, 6.0), mAt(336.8, 6.0), [582.6, 528.4]];
    flatPoly(kit, bed, 0.1, 'matte', '#5a7f38');
    kit.base = new THREE.Matrix4();
    for (const [u, v] of [[0.3, 0.3], [0.55, 0.2], [0.35, 0.5], [0.2, 0.15]]) {
      const x = bed[0][0] + (bed[1][0] - bed[0][0]) * u + (bed[2][0] - bed[0][0]) * v, y = bed[0][1] + (bed[1][1] - bed[0][1]) * u + (bed[2][1] - bed[0][1]) * v;
      const g = new THREE.IcosahedronGeometry(0.35 + rr() * 0.15, 0); g.scale(1, 0.75, 1); g.translate(x, 0.35, -y); kit.add('leaf', g, ['#5d8a3c', '#7a9a48', '#4f7a34'][Math.floor(rr() * 3)]);
    }
    for (const [x0, y0, x1, y1] of [[...bed[0], ...bed[1]], [...bed[1], ...bed[2]], [...bed[2], ...bed[0]]]) { const fr = segFrame([x0, y0], [x1, y1]); kit.base = fr.M; kit.box('matte', '#c9c6be', 0, fr.L, 0, 0.14, -0.06, 0.06); }
  }
  // quadri dei contatori nelle recinzioni
  for (const [a, b, rot] of [[13.2, -3.62, 0], [-5.55, 3.0, Math.PI / 2]]) {
    const p = CP(a, b); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(E[1], E[0]) + rot).setPosition(p[0], 0, -p[1]);
    kit.box('matte', '#a9aba7', -0.45, 0.45, 0, 1.3, -0.18, 0.18); kit.box('matte', '#9a9c98', -0.47, 0.47, 1.3, 1.35, -0.2, 0.2);
    kit.box('dark', '#5a5d60', -0.3, 0.3, 0.9, 1.0, 0.18, 0.19);
  }
  // lampioni sottili a LED e il palo della linea elettrica su via Marconi
  for (const [x, y] of [CP(-5.0, -4.6), CP(-6.05, 14), CP(17.2, -4.2)]) {
    kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    const g = new THREE.CylinderGeometry(0.05, 0.08, 8.0, 8); g.translate(0, 4, 0); kit.add('metal', g, '#a6abb0');
    kit.box('metal', '#8f949a', -0.04, 0.04, 7.9, 7.96, -0.04, 0.6);
    kit.box('dark', '#4a4e52', -0.17, 0.17, 7.86, 7.98, 0.45, 1.05); kit.box('matte', '#fff6dc', -0.14, 0.14, 7.855, 7.86, 0.5, 1.0);
    if (col) col.addPolygon(boxPolyRot(x, -y, 0.12, 0.12, 0), 8);
  }
  { const [x, y] = mAt(352.5, 4.6); kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    const g = new THREE.CylinderGeometry(0.11, 0.18, 9.2, 8); g.translate(0, 4.6, 0); kit.add('matte', g, '#b9b6ae');
    kit.box('metal', '#6a6e72', -0.6, 0.6, 8.7, 8.76, -0.04, 0.04);
    for (const x2 of [-0.5, 0.5]) { const i = new THREE.CylinderGeometry(0.04, 0.05, 0.14, 6); i.translate(x2, 8.85, 0); kit.add('matte', i, '#e8e2d4'); }
    if (col) col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9); }
  // prato incolto fra via Marconi e la recinzione est: ciuffi d'erba alta e qualche cespuglio
  kit.base = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) {
    const s = 358 + rr() * 30, off = 7 + rr() * 9, [x, y] = mAt(s, off), [a, b] = toAB(x, y);
    if (a < 23.4 || (a < 34 && b > 19)) continue;
    const g = new THREE.IcosahedronGeometry(0.3 + rr() * 0.35, 0); g.scale(1, 1.4, 1); g.translate(x, 0.3, -y); kit.add('leaf', g, ['#8a9a4a', '#7d8f44', '#9aa858', '#6f8a3e'][i % 4]);
  }
}
function meshLeafAt(kit, P, Q) { const fr = segFrame(P, Q); kit.base = fr.M; meshLeaf(kit, 0.05, fr.L - 0.05, 0.06, 1.3); for (const x of [0, fr.L - 0.05]) kit.box('metal', '#e8e8e6', x, x + 0.05, 0, 1.35, -0.03, 0.03); }
const passoTexLocal = () => ctex('cd:passo', 256, 384, (g, w, h) => { // stessa chiave del cartello della concessionaria
  g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#c8202c'; g.beginPath(); g.arc(w / 2, 120, 86, 0, 7); g.fill();
  g.fillStyle = '#1d4f9a'; g.beginPath(); g.arc(w / 2, 120, 66, 0, 7); g.fill();
  g.strokeStyle = '#c8202c'; g.lineWidth = 18; g.beginPath(); g.moveTo(w / 2 - 47, 73); g.lineTo(w / 2 + 47, 167); g.stroke();
  g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 34px Arial'; g.fillText('PASSO', w / 2, 260); g.fillText('CARRABILE', w / 2, 298);
  g.font = '22px Arial'; g.fillText('aut. n. 137', w / 2, 344);
});

// ---------------------------------------------------------------- rimessa in blocchi di cemento col tetto in coppi
function blockShed(kit, bd, ctx) {
  const H = 2.5, rise = 0.7, ys = SHED_P.map((p) => p[1]), xs = SHED_P.map((p) => p[0]);
  const Y0 = Math.min(...ys), Y1 = Math.max(...ys), hAt = (y) => H + rise * (y - Y0) / (Y1 - Y0); // falda che sale verso nord
  kit.base = new THREE.Matrix4();
  const shape = new THREE.Shape(SHED_P.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0.5 ? hAt(-p.getZ(i)) : 0);
  g.computeVertexNormals(); kit.add('matte', g, '#b4b1a9');
  for (const e of framesOf(SHED_P)) { // corsi dei blocchi (fino alla gronda bassa; i giunti verticali non si leggono da via Marconi)
    kit.base = e.M;
    for (let y = 0.2; y < H; y += 0.2) kit.box('matte', '#a19e96', 0, e.L, y - 0.008, y + 0.008, 0, 0.006);
  }
  // tetto in coppi a una falda, sporgente 35 cm
  const x0 = Math.min(...xs) - 0.35, x1 = Math.max(...xs) + 0.35, ang = Math.atan2(rise, Y1 - Y0), len = (Y1 - Y0 + 0.7) / Math.cos(ang);
  kit.base = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, H + rise / 2, -(Y0 + Y1) / 2).multiply(new THREE.Matrix4().makeRotationX(ang));
  kit.box('roof', '#b5633f', -(x1 - x0) / 2, (x1 - x0) / 2, 0.02, 0.14, -len / 2, len / 2);
  kit.box('matte', '#9a5232', -(x1 - x0) / 2, (x1 - x0) / 2, -0.04, 0.02, -len / 2, len / 2);
  kit.box('metal', '#8a8e92', -(x1 - x0) / 2, (x1 - x0) / 2, -0.1, 0.02, len / 2 - 0.1, len / 2 + 0.05); // grondaia a sud
  kit.base = new THREE.Matrix4();
  bd.h = H + rise + 0.2; if (bd.collider) bd.collider.height = bd.h;
}

export const CONDO_CUSTOM = { [CONDO_ID]: condo, [BLOCK_SHED_ID]: blockShed };
