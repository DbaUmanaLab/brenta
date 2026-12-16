// Casa nel parco sul lato nord-ovest di via Marconi, dietro il muro in blocchi di pietra col lauro (rilievo Street View
// 2025, foto usate solo come riferimento visivo; nessun nome privato).
//  - corpo principale (OSM 367675847): due piani intonacati grigio antracite, anni '60. Il piano terra sul fronte verso la
//    strada è arretrato in un portico coi pilastri quadrati e le portefinestre; al primo piano finestre coi telai bianchi
//    e gli avvolgibili crema mezzi abbassati; tetto a padiglione bassissimo con la gronda sporgente e la fascia chiara.
//  - corpo est (OSM 367675684): piano terra in pietra a vista con le finestrelle a inferriata, primo piano grigio con la
//    porta bianca raggiunta dalla scala esterna in acciaio a giorno (pianerottolo su due ritti, ringhiera), la finestra
//    alta e stretta; due comignoli col cappello in cotto.
//  - lotto (casaParcoLot): rampa in asfalto con i muretti di testa del fosso, muretti d'ala in cemento col lauro,
//    cancello carraio a due ante e pedonale a sbarre grigie, pilastro bianco con la pensilina piana e la lampada,
//    paletto bianco col disco tondo, viale e piazzale in porfido con le cordonate, lampioncini in ghisa a lanterna,
//    prato, cedro azzurro, aceri rossi, la fotinia, le grandi latifoglie, l'abete e le palle di bosso.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { extrude } from './concessionaria.js';

export const PARCO_MAIN = 367675847, PARCO_EAST = 367675684;

const MAIN = [[677.0, 659.2], [673.4, 663.0], [686.3, 673.9], [692.9, 668.5], [689.2, 663.0], [690.8, 662.0], [681.6, 654.1]];
const EAST = [[698.1, 669.9], [691.6, 661.4], [689.2, 663.0], [692.9, 668.5], [685.3, 674.7], [688.3, 676.9]];
const PORT = 2.2; // profondità del portico sul fronte
const OUT5 = [0.651, -0.758]; // normale esterna del fronte (lato 5 del corpo principale)
const GF_MAIN = [MAIN[0], MAIN[1], MAIN[2], MAIN[3], [MAIN[5][0] - OUT5[0] * PORT, MAIN[5][1] - OUT5[1] * PORT], [MAIN[6][0] - OUT5[0] * PORT, MAIN[6][1] - OUT5[1] * PORT]];

const GREY = '#5c6064', GREY_GF = '#666a6d', FRAME = '#ecebe6', GLASS = '#2e3a44', SHUT = '#e6dcc2', SILL = '#d9d6cf', STEEL = '#6d7175';
const GF = 3.0, EAVE_M = 6.3, EAVE_E = 6.5;

const framesOf = (poly) => {
  const P = poly.map(W), n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
  return P.map((A, i) => {
    const B = P[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
    const N = ar > 0 ? [dz, -dx] : [-dz, dx];
    const F = facadeFrame(A, B, N), inv = F.M.clone().invert();
    const xOf = (px, py) => new THREE.Vector3(px, 0, -py).applyMatrix4(inv).x;
    return { ...F, L, N, i, xOf, A: poly[i], B: poly[(i + 1) % n] };
  });
};
// ascissa locale misurata in metri da un estremo del lato (in dati)
const fromEnd = (e, P0) => { const P1 = e.A[0] === P0[0] && e.A[1] === P0[1] ? e.B : e.A, x0 = e.xOf(...P0), x1 = e.xOf(...P1), s = Math.sign(x1 - x0); return (u) => x0 + s * u; };
const I = (kit) => { kit.base = new THREE.Matrix4(); };
const geo = (kit, mat, g, c, x, y, z) => { g.translate(x, y, z); kit.add(mat, g, c); };

// ---------------------------------------------------------------- pezzi di facciata (muro a z = 0, tutto davanti)
function win(kit, x, y, w, h, { shut = 0.45, grate = false, mull = 1 } = {}) {
  kit.box('glass', GLASS, x - w / 2, x + w / 2, y, y + h, 0, 0.02);
  for (const sx of [-1, 1]) kit.box('matte', FRAME, x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06, y, y + h, 0, 0.07);
  kit.box('matte', FRAME, x - w / 2, x + w / 2, y - 0.02, y + 0.05, 0, 0.07);
  for (let k = 1; k <= mull; k++) { const xx = x - w / 2 + k * w / (mull + 1); kit.box('matte', FRAME, xx - 0.035, xx + 0.035, y, y + h, 0.01, 0.06); }
  kit.box('matte', SILL, x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.07, y - 0.02, 0, 0.16); // davanzale in pietra
  if (shut > 0) { // avvolgibile crema abbassato a metà, col cassonetto e le guide
    const y0 = y + h * (1 - shut);
    kit.box('matte', SHUT, x - w / 2 + 0.04, x + w / 2 - 0.04, y0, y + h, 0.03, 0.06);
    for (let yy = y0 + 0.05; yy < y + h; yy += 0.05) kit.box('matte', '#cfc4aa', x - w / 2 + 0.04, x + w / 2 - 0.04, yy - 0.006, yy, 0.06, 0.065);
    kit.box('matte', '#d7cdb2', x - w / 2 + 0.04, x + w / 2 - 0.04, y0 - 0.04, y0, 0.03, 0.075); // terminale
  }
  for (const sx of [-1, 1]) kit.box('metal', '#a9adb0', x + sx * (w / 2 - 0.02) - 0.02, x + sx * (w / 2 - 0.02) + 0.02, y, y + h, 0.06, 0.09);
  kit.box('matte', FRAME, x - w / 2 - 0.02, x + w / 2 + 0.02, y + h, y + h + 0.22, 0, 0.1); // cassonetto
  if (grate) for (let xx = x - w / 2 + 0.1; xx < x + w / 2 - 0.05; xx += 0.12) kit.box('metal', '#2e3133', xx - 0.012, xx + 0.012, y, y + h, 0.09, 0.115);
  if (grate) for (const yy of [y + 0.1, y + h - 0.1]) kit.box('metal', '#2e3133', x - w / 2, x + w / 2, yy - 0.012, yy + 0.012, 0.09, 0.115);
}
function frenchDoor(kit, x, w, h = 2.35) { // portafinestra a due ante col traverso
  kit.box('glass', GLASS, x - w / 2, x + w / 2, 0.05, h, 0, 0.02);
  for (const xx of [x - w / 2, x, x + w / 2]) kit.box('matte', FRAME, xx - 0.05, xx + 0.05, 0.05, h, 0, 0.07);
  for (const yy of [0.05, 0.95, h - 0.05]) kit.box('matte', FRAME, x - w / 2, x + w / 2, yy - 0.04, yy + 0.04, 0, 0.07);
  kit.box('matte', SILL, x - w / 2 - 0.08, x + w / 2 + 0.08, 0, 0.05, 0, 0.18);
  kit.box('matte', FRAME, x - w / 2 - 0.02, x + w / 2 + 0.02, h, h + 0.22, 0, 0.1);
}
const shade = (c) => '#' + new THREE.Color(c).multiplyScalar(0.86).getHexString();
function door(kit, x, y, w, h, col) { // porta piena a doghe con la maniglia
  kit.box('matte', col, x - w / 2, x + w / 2, y, y + h, 0, 0.05);
  for (let xx = x - w / 2 + 0.12; xx < x + w / 2; xx += 0.12) kit.box('matte', shade(col), xx - 0.008, xx + 0.008, y + 0.05, y + h - 0.05, 0.05, 0.056);
  for (const sx of [-1, 1]) kit.box('matte', FRAME, x + sx * w / 2 - 0.05, x + sx * w / 2 + 0.05, y, y + h + 0.05, 0, 0.08);
  kit.box('matte', FRAME, x - w / 2 - 0.05, x + w / 2 + 0.05, y + h, y + h + 0.06, 0, 0.08);
  kit.box('metal', '#b9bcbe', x + w / 2 - 0.16, x + w / 2 - 0.08, y + 1.0, y + 1.04, 0.05, 0.11);
}
// pietra a vista ad opera incerta: blocchi di tinte calde sul fondo di malta (la parete estrusa)
function stones(kit, r, x0, x1, y0, y1) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  const C = ['#9b8064', '#86705a', '#a88f74', '#7a6552', '#b09a80', '#8f7a66', '#a1876a'];
  for (let y = y0, row = 0; y < y1 - 0.08; row++) {
    const h = 0.18 + r() * 0.16, yt = Math.min(y1, y + h);
    for (let x = x0 + (row % 2) * 0.2 * r(); x < x1 - 0.06;) {
      const w = 0.3 + r() * 0.45, xt = Math.min(x1, x + w);
      kit.box('matte', C[Math.floor(r() * C.length)], x + 0.025, xt - 0.025, y + 0.025, yt - 0.025, 0, 0.03 + r() * 0.025);
      x = xt;
    }
    y = yt;
  }
}
const plinth = (kit, L, h = 0.3, col = '#4a4d50') => kit.box('matte', col, -0.02, L + 0.02, 0, h, 0, 0.05);
const course = (kit, L, y, col = '#bfc1c0') => kit.box('matte', col, -0.02, L + 0.02, y - 0.06, y + 0.06, 0, 0.07);
// tetto a padiglione bassissimo con la fascia chiara e l'intradosso della gronda
function lowRoof(kit, poly, h, eave = 0.75, pitch = 0.12) {
  const ob = obb(poly.map(W));
  hipRoof(kit, 'roof', '#4c4f52', ob, h, { eave, pitch });
  kit.base = ob.M; const e = h - eave * pitch, X = ob.L / 2 + eave, Z = ob.W / 2 + eave;
  kit.box('matte', '#c9cbcb', -X, X, e - 0.24, e + 0.02, Z - 0.07, Z); kit.box('matte', '#c9cbcb', -X, X, e - 0.24, e + 0.02, -Z, -Z + 0.07);
  kit.box('matte', '#c9cbcb', X - 0.07, X, e - 0.24, e + 0.02, -Z, Z); kit.box('matte', '#c9cbcb', -X, -X + 0.07, e - 0.24, e + 0.02, -Z, Z);
  kit.box('matte', '#d8d8d3', -X, X, e - 0.26, e - 0.22, -Z, Z); // intradosso
  I(kit);
  return e + Math.min(ob.W / 2 + eave, ob.L / 2 + eave) * pitch;
}
function chimney(kit, x, y, h) { // canna intonacata, testa in mattoni, cappello in cotto a due falde
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  kit.box('plaster', GREY, -0.38, 0.38, 5.6, h - 0.55, -0.32, 0.32);
  kit.box('brick', '#9a5a3c', -0.4, 0.4, h - 0.55, h - 0.1, -0.34, 0.34);
  kit.box('matte', '#cfcfca', -0.46, 0.46, h - 0.1, h - 0.04, -0.4, 0.4);
  for (const sx of [-1, 1]) kit.box('brick', '#a4583e', sx > 0 ? 0 : -0.48, sx > 0 ? 0.48 : 0, h + 0.18, h + 0.24, -0.42, 0.42);
  for (const sx of [-1, 1]) kit.box('brick', '#9a5a3c', sx * 0.3 - 0.06, sx * 0.3 + 0.06, h - 0.04, h + 0.18, -0.3, 0.3);
  I(kit);
}

// ---------------------------------------------------------------- corpo principale
function mainBuild(kit, bd) {
  const r = mulberry(5847);
  extrude(kit, GF_MAIN, 0, GF, 'plaster', GREY_GF);
  extrude(kit, MAIN, GF, EAVE_M, 'plaster', GREY);
  const top = lowRoof(kit, MAIN, EAVE_M + 0.25);
  chimney(kit, 687.8, 667.6, 8.3);
  // primo piano
  for (const e of framesOf(MAIN)) {
    kit.base = e.M; const L = e.L;
    if (e.i === 2 || e.i === 3 || e.i === 4) continue; // lati in comune col corpo est
    course(kit, L, GF + 0.05);
    if (e.i === 5) { // fronte sulla strada: due finestre, pilastri del portico, intradosso
      const u = fromEnd(e, MAIN[6]);
      for (const x of [3.1, 8.9]) win(kit, u(x), 4.05, 1.45, 1.35);
      for (const x of [0.22, 4.15, 8.0, L - 0.22]) kit.box('plaster', GREY, u(x) - 0.18, u(x) + 0.18, 0, GF, -0.4, -0.04);
      kit.box('matte', '#d5d5d0', 0, L, GF - 0.05, GF, -PORT, 0);
      kit.box('matte', '#b7b1a5', 0, L, 0, 0.12, -PORT, 0); // pavimento del portico in lastre
      for (let x = 0.6; x < L; x += 0.6) kit.box('matte', '#9d978b', x - 0.01, x + 0.01, 0.12, 0.125, -PORT, 0);
      // lampade a plafone sotto il portico
      for (const x of [2.1, 6.0, 10.0]) { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 14); geo(kit, 'glass', g, '#fffbe8', u(x), GF - 0.08, -PORT / 2); }
    }
    if (e.i === 6 || e.i === 0) { const x = L / 2; win(kit, x, 4.05, 1.2, 1.3); }
    if (e.i === 1) { for (const x of [2.3, 6.3, 10.6, 14.6]) win(kit, x, 4.05, 1.3, 1.3, { shut: 0.3 }); kit.box('metal', '#8a8f93', L - 0.35, L - 0.27, 0, EAVE_M, 0.05, 0.13); } // pluviale
  }
  // piano terra arretrato e retro
  for (const e of framesOf(GF_MAIN)) {
    kit.base = e.M; const L = e.L;
    if (e.i === 2 || e.i === 3) continue;
    plinth(kit, L);
    if (e.i === 4) { const u = fromEnd(e, GF_MAIN[5]); frenchDoor(kit, u(3.1), 1.6); frenchDoor(kit, u(8.9), 1.6); win(kit, u(6.0), 0.95, 1.1, 1.35, { shut: 0 }); }
    if (e.i === 5 || e.i === 0) win(kit, L / 2, 0.95, 1.1, 1.3, { shut: 0.6 });
    if (e.i === 1) { for (const x of [2.3, 10.6, 14.6]) win(kit, x, 0.95, 1.3, 1.3, { shut: 0.6, grate: true }); door(kit, 6.3, 0.15, 0.95, 2.2, '#6b5642'); kit.box('matte', '#b9b6ae', 5.5, 7.1, 0, 0.15, 0, 0.6); }
  }
  I(kit); void r;
  bd.h = top + 1.6; if (bd.collider) bd.collider.height = EAVE_M;
}

// ---------------------------------------------------------------- corpo est con la scala esterna
function eastBuild(kit, bd) {
  const r = mulberry(5684);
  extrude(kit, EAST, 0, GF, 'matte', '#b8ae9c');               // fondo di malta del piano in pietra
  extrude(kit, EAST, GF, EAVE_E, 'plaster', GREY);
  const top = lowRoof(kit, EAST, EAVE_E + 0.25);
  chimney(kit, 693.6, 671.4, 8.6);
  for (const e of framesOf(EAST)) {
    if (e.i === 2 || e.i === 3) continue;
    kit.base = e.M; const L = e.L;
    stones(kit, r, 0, L, 0.3, GF - 0.04); plinth(kit, L, 0.3, '#6d6253'); course(kit, L, GF + 0.04);
    if (e.i === 0) { // fronte sud-est: finestrelle a inferriata, porta bianca in alto con la scala, finestra alta
      const u = fromEnd(e, EAST[1]);
      for (const x of [4.4, 6.6, 8.8]) win(kit, u(x), 1.25, 0.8, 0.8, { shut: 0, grate: true, mull: 0 });
      door(kit, u(1.25), GF + 0.05, 0.95, 2.2, '#f0efe9');
      win(kit, u(3.2), 3.6, 0.6, 1.9, { shut: 0, mull: 0 });
      for (const x of [6.4, 9.0]) win(kit, u(x), 4.1, 1.3, 1.3);
      kit.box('matte', '#4f5356', Math.min(u(0.35), u(2.2)), Math.max(u(0.35), u(2.2)), 5.38, 5.46, 0, 1.0); // pensilina sulla porta
      stair(kit, u, Math.sign(u(1) - u(0)));
    }
    if (e.i === 5) { for (const x of [2.5, 6.0, 9.5]) win(kit, x, 4.1, 1.3, 1.3); for (const x of [3.0, 8.0]) win(kit, x, 1.2, 0.8, 0.8, { shut: 0, grate: true, mull: 0 }); }
    if (e.i === 1 || e.i === 4) win(kit, L / 2, 4.1, 0.9, 1.2, { mull: 0 });
  }
  I(kit);
  bd.h = top + 2.2; if (bd.collider) bd.collider.height = EAVE_E;
}
// scala esterna in acciaio grigio a giorno: pianerottolo davanti alla porta, rampa che scende verso destra
function stair(kit, u, sg) {
  const X = (a, b) => [Math.min(u(a), u(b)), Math.max(u(a), u(b))];
  const n = 15, rise = GF / n, run = 0.29, x0 = 2.3, z0 = 0.15, z1 = 1.3;
  { const [a, b] = X(0.15, x0); kit.box('metal', STEEL, a, b, GF - 0.1, GF, z0, z1 + 0.02); kit.box('metal', '#5a5e62', a, b, GF - 0.22, GF - 0.1, z1 - 0.06, z1 + 0.02); }
  for (const x of [0.3, x0 - 0.1]) { const [a, b] = X(x - 0.06, x + 0.06); kit.box('metal', STEEL, a, b, 0, GF - 0.1, z1 - 0.1, z1 + 0.02); }
  for (let k = 1; k < n; k++) { const [a, b] = X(x0 + (k - 1) * run, x0 + k * run + 0.03); const y = GF - k * rise; kit.box('metal', '#7d8185', a, b, y - 0.05, y, z0 + 0.03, z1 - 0.03); }
  // cosciali inclinati
  const len = Math.hypot((n - 1) * run, GF), ang = Math.atan2(GF, (n - 1) * run);
  for (const z of [z0, z1]) { const g = new THREE.BoxGeometry(len, 0.22, 0.05); g.rotateZ(sg > 0 ? -ang : ang); geo(kit, 'metal', g, STEEL, u(x0 + (n - 1) * run / 2), GF / 2 - 0.12, z); }
  // ringhiera esterna: ritti, corrimano inclinato e corrimano del pianerottolo
  for (let k = 0; k <= n - 1; k += 2) { const x = u(x0 + k * run + 0.12), y = GF - k * rise; kit.box('metal', '#3e4245', x - 0.02, x + 0.02, y, y + 0.95, z1 + 0.02, z1 + 0.06); }
  { const g = new THREE.BoxGeometry(len, 0.05, 0.05); g.rotateZ(sg > 0 ? -ang : ang); geo(kit, 'metal', g, '#3e4245', u(x0 + (n - 1) * run / 2), GF / 2 + 0.95, z1 + 0.04); }
  { const [a, b] = X(0.15, x0); kit.box('metal', '#3e4245', a, b, GF + 0.93, GF + 0.98, z1 - 0.02, z1 + 0.05); for (let x = 0.2; x < x0; x += 0.12) { const xx = u(x); kit.box('metal', '#3e4245', xx - 0.012, xx + 0.012, GF, GF + 0.95, z1, z1 + 0.03); } }
}

export const PARCO_CUSTOM = { [PARCO_MAIN]: mainBuild, [PARCO_EAST]: eastBuild };

// ---------------------------------------------------------------- lotto: cancello, viale, giardino
export function casaParcoLot(o, H) {
  const { kit, col, scene } = o, { at } = H, r = mulberry(7733);
  const P = (s, off) => { const p = at(s, -1, off); return [p.x, p.y]; };
  const M = (s, off) => { const p = at(s, -1, off); return new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y); }; // x lungo la via, z verso la strada
  const RR = (() => { const q = at(70, -1, 0).q; return Math.atan2(q.ty, q.tx); })();
  const solid = (s, off, hx, hz, h) => { const [x, y] = P(s, off); col.addPolygon(boxPolyRot(x, -y, hx, hz, RR), h); };
  const ground = (pts, color, y) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const FW = 5.85, GL = 9.6;                     // faccia del muro sulla via, filo del cancello arretrato
  const G0 = 70.0, G1 = 76.0, VG = [70.2, 74.3], PG = [74.85, 75.85], PIER = 74.57;

  // prato del parco davanti e intorno alla casa
  ground([P(48, 6.6), P(112, 6.6), P(112, 58), P(48, 58)], '#5d8a3a', 0.052);
  // rampa in asfalto sul fosso, muretti di testa in cemento
  ground([P(G0 - 0.4, 3.25), P(G1 + 0.4, 3.25), P(G1, GL), P(G0, GL)], '#5b5955', 0.065);
  for (const s of [G0 - 0.25, G1 + 0.25]) { kit.base = M(s, 4.4); kit.box('matte', '#b3afa6', -0.17, 0.17, -0.1, 0.38, -0.9, 0.9); kit.box('matte', '#9f9b92', -0.2, 0.2, 0.38, 0.44, -0.95, 0.95); }
  // muretti d'ala in cemento dal muro al cancello, col lauro sopra
  for (const s of [G0 - 0.2, G1 + 0.2]) {
    kit.base = M(s, (FW + GL) / 2); const hl = (GL - FW) / 2;
    kit.box('matte', '#bdb9b0', -0.16, 0.16, 0, 0.55, -hl, hl); kit.box('matte', '#a9a59c', -0.19, 0.19, 0.55, 0.6, -hl - 0.03, hl + 0.03);
    const sgn = s < 72 ? -1 : 1; hedgeBox(kit, sgn > 0 ? 0.2 : -1.2, sgn > 0 ? 1.2 : -0.2, 0.6, 2.1 + r() * 0.2, -hl, hl, 'laurel');
    I(kit); solid(s + sgn * 0.5, (FW + GL) / 2, 0.7, hl, 2.1);
  }
  // cancelli a sbarre grigie: carraio a due ante e pedonale
  const leaf = (s0, s1) => {
    kit.base = M((s0 + s1) / 2, GL); const h = (s1 - s0) / 2;
    for (const y of [0.12, 0.78, 1.42]) kit.box('metal', '#6e7377', -h, h, y, y + 0.06, -0.03, 0.03);
    for (let x = -h + 0.06; x <= h - 0.05; x += 0.12) kit.box('metal', '#6e7377', x - 0.012, x + 0.012, 0.12, 1.5, -0.012, 0.012);
    for (const x of [-h, h]) kit.box('metal', '#5f6468', x - 0.04, x + 0.04, 0.08, 1.52, -0.04, 0.04);
    kit.box('metal', '#4a4e52', -h, h, 0.02, 0.06, -0.02, 0.02); I(kit);
  };
  leaf(VG[0], (VG[0] + VG[1]) / 2); leaf((VG[0] + VG[1]) / 2, VG[1]); leaf(PG[0], PG[1]);
  { kit.base = M((VG[0] + VG[1]) / 2, GL); kit.box('metal', '#3a3d40', -0.05, 0.05, 0.5, 0.62, -0.05, 0.08); I(kit); } // serratura centrale
  for (const s of [VG[0] - 0.08, PG[1] + 0.1]) { kit.base = M(s, GL); kit.box('metal', '#5f6468', -0.07, 0.07, 0, 1.65, -0.07, 0.07); I(kit); }
  solid((VG[0] + PG[1]) / 2, GL, (PG[1] - VG[0]) / 2 + 0.1, 0.06, 1.6);
  // pilastro bianco fra carraio e pedonale con la pensilina piana, la lampada, la cassetta e la targhetta
  { kit.base = M(PIER, GL);
    kit.box('plaster', '#efefea', -0.24, 0.24, 0, 2.2, -0.24, 0.24);
    kit.box('matte', '#3f4346', -0.5, 1.55, 2.2, 2.27, -0.75, 0.55); kit.box('matte', '#e9e9e4', -0.52, 1.57, 2.27, 2.31, -0.77, 0.57); // pensilina
    kit.box('glass', '#ffd34a', 0.45, 0.65, 2.14, 2.2, -0.12, 0.08);       // lampada gialla sotto la pensilina
    kit.box('dark', '#2a2c2e', -0.18, 0.18, 1.15, 1.45, 0.24, 0.26); kit.box('metal', '#8a8f93', -0.12, 0.12, 1.4, 1.42, 0.26, 0.28); // cassetta delle lettere
    kit.box('matte', '#dcdcd6', -0.09, 0.09, 1.62, 1.8, 0.24, 0.255); kit.box('dark', '#3a3a3a', -0.05, 0.05, 1.66, 1.76, 0.255, 0.258); // targhetta del civico
    kit.box('metal', '#9aa0a5', -0.07, 0.07, 1.0, 1.1, 0.24, 0.27); // citofono
    I(kit); solid(PIER, GL, 0.26, 0.26, 2.3); }
  // paletto bianco col disco tondo all'estremo ovest del carraio
  { kit.base = M(G0 - 0.15, GL + 0.6);
    kit.box('plaster', '#efefea', -0.15, 0.15, 0, 1.9, -0.15, 0.15);
    const d = new THREE.CylinderGeometry(0.85, 0.85, 0.07, 24); geo(kit, 'matte', d, '#4a4e51', 0, 2.32, 0);
    const rim = new THREE.CylinderGeometry(0.87, 0.87, 0.03, 24); geo(kit, 'matte', rim, '#e6e6e1', 0, 2.37, 0);
    kit.box('metal', '#9aa0a5', -0.035, 0.035, 1.9, 2.29, -0.035, 0.035);
    I(kit); solid(G0 - 0.15, GL + 0.6, 0.16, 0.16, 2.4); }

  // viale e piazzale in porfido, cordonate in pietra chiara
  const D0 = 70.4, D1 = 74.2;
  const court = [P(D0, 30.6), P(93.5, 30.6), P(93.5, 36.7), [691.6, 661.4], [690.8, 662.0], [681.6, 654.1], P(D0, 36.2)];
  ground([P(D0, GL), P(D1, GL), P(D1, 30.6), P(D0, 30.6)], '#776b62', 0.06);
  ground(court, '#776b62', 0.06);
  const porphyry = ['#6f645c', '#857769', '#7c6d66', '#8d7f70', '#66605a', '#7a6a5c', '#93877a'];
  for (let off = GL + 0.15; off < 30.5; off += 0.42) for (let s = D0 + 0.12; s < D1 - 0.12; s += 0.42) { // cubetti a file sfalsate
    const ss = s + ((Math.round((off - GL) / 0.42) % 2) * 0.21); if (ss > D1 - 0.3) continue;
    kit.base = M(ss + 0.18, off); kit.box('matte', porphyry[Math.floor(r() * porphyry.length)], -0.18, 0.18, 0.06, 0.075 + r() * 0.012, -0.18, 0.18);
  }
  for (let off = 30.85; off < 38.4; off += 0.42) for (let s = D0 + 0.12; s < 93.2; s += 0.42) {
    const [x, y] = P(s + 0.18, off); if (!inside([x, y], court)) continue;
    kit.base = M(s + 0.18, off); kit.box('matte', porphyry[Math.floor(r() * porphyry.length)], -0.18, 0.18, 0.06, 0.075 + r() * 0.012, -0.18, 0.18);
  }
  for (const s of [D0 - 0.08, D1 + 0.08]) { kit.base = M(s, (GL + 30.6) / 2); kit.box('matte', '#cfcac0', -0.08, 0.08, 0.04, 0.14, -(30.6 - GL) / 2, (30.6 - GL) / 2); }
  { kit.base = M((D1 + 93.5) / 2, 30.52); kit.box('matte', '#cfcac0', -(93.5 - D1) / 2, (93.5 - D1) / 2, 0.04, 0.14, -0.08, 0.08); }
  I(kit);
  // lampioncini in ghisa a lanterna ai lati del viale
  const lantern = (s, off) => {
    kit.base = M(s, off);
    { const g = new THREE.CylinderGeometry(0.16, 0.2, 0.4, 8); geo(kit, 'metal', g, '#555a5e', 0, 0.2, 0); }
    { const g = new THREE.CylinderGeometry(0.045, 0.07, 2.1, 10); geo(kit, 'metal', g, '#555a5e', 0, 1.45, 0); }
    for (const y of [0.55, 1.2, 2.45]) { const g = new THREE.TorusGeometry(0.075, 0.018, 5, 12); g.rotateX(Math.PI / 2); geo(kit, 'metal', g, '#555a5e', 0, y, 0); }
    kit.box('metal', '#3e4245', -0.12, 0.12, 2.5, 2.55, -0.12, 0.12);
    kit.box('glass', '#fff3cf', -0.1, 0.1, 2.55, 2.95, -0.1, 0.1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('metal', '#3e4245', sx * 0.12 - 0.015, sx * 0.12 + 0.015, 2.55, 2.95, sz * 0.12 - 0.015, sz * 0.12 + 0.015);
    { const g = new THREE.ConeGeometry(0.2, 0.22, 4); g.rotateY(Math.PI / 4); geo(kit, 'metal', g, '#3e4245', 0, 3.06, 0); }
    { const g = new THREE.SphereGeometry(0.035, 8, 6); geo(kit, 'metal', g, '#3e4245', 0, 3.2, 0); }
    I(kit); solid(s, off, 0.15, 0.15, 3);
  };
  lantern(D0 - 0.55, 11.4); lantern(D1 + 0.55, 11.4); lantern(D0 - 0.6, 30.0); lantern(D1 + 3.2, 30.0);

  // alberi e arbusti del giardino
  const tree = (sp, s, off, H, w, tint, trunk = 0.3) => { const [x, y] = P(s, off); addTree(sp, x, -y, H, { w, tint }); col.addPolygon(boxPolyRot(x, -y, trunk, trunk, 0), 3); };
  tree('atlas', 88.6, 28.4, 17, 1.25, leafTint('#5e7f88', 0.82), 0.45);      // cedro azzurro davanti alla scala
  tree('broad', 63.5, 19.5, 4.6, 0.55, leafTint('#8a2a2a', 0.62));          // acero giapponese rosso
  tree('broad', 81.5, 12.8, 3.2, 0.45, leafTint('#7a2430', 0.6));           // acero rosso dietro il pilastro
  tree('broad', 78.2, 27.2, 4.4, 0.6, leafTint('#c0663a', 0.7));            // fotinia rosso-arancio davanti al corpo principale
  tree('broad', 57.5, 22.5, 15, 1.1, leafTint('#5f9a3e', 0.72), 0.4);       // grandi latifoglie del parco
  tree('broad', 52.0, 37.0, 14, 1.0, leafTint('#6aa446', 0.72), 0.4);
  tree('broad', 98.5, 24.0, 12.5, 0.95, leafTint('#6aa446', 0.7), 0.35);
  tree('broad', 104.0, 44.0, 13.5, 1.0, leafTint('#5a8f3a', 0.7), 0.35);
  tree('fir', 60.0, 51.0, 12, 0.8, leafTint('#3e6a3a', 0.7));
  tree('aspen', 66.5, 44.5, 11, 0.6, leafTint('#7aa452', 0.7));
  for (const [s, off] of [[93.6, 35.3], [94.9, 35.6], [67.8, 30.4], [76.6, 31.0]]) { kit.base = M(s, off); const g = new THREE.IcosahedronGeometry(0.42 + r() * 0.12, 1); geo(kit, 'leaf', g, '#3f6a2e', 0, 0.45, 0); I(kit); } // palle di bosso
  I(kit);
}

function inside(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
