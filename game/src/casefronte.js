// Le due case sul lato sud-est di via Marconi oltre via Carducci, di fronte al condominio bianco (rilievo Street View
// 2023-2025, foto usate solo come riferimento visivo; nomi generici).
//  A (OSM 367670180, s 316-345): villa lunga anni '60-'70 a tetto piano, la soletta di copertura sporgente bianca con la
//    scossalina bruna, il primo piano intonacato crema a sbalzo sul portico con i pilotis bianchi, la lunga balconata con la
//    ringhiera scura, le finestre a nastro con gli avvolgibili in legno arancio-bruni, il piano terra in mattoni scuri, le
//    due ali basse a terrazza, i comignoli in mattoni e la casetta sul tetto.
//  B (OSM 367670668 + la striscia 367675953, s 370-392): casa in mattoni a vista col tetto a padiglione in coppi, la fascia
//    intonacata bianca sul retro col camino alto bianco esterno, gli scuri verdi, la finestra ad arco con l'inferriata
//    bianca, il balcone sul fianco.
//  Lotti (caseFronteLot, catena marconiEst lato sud-est): A ha la siepe alta di lauro a due ordini sul muretto lungo la
//    ciclabile, il quadro elettrico e il palo della linea, il cancello scorrevole e il cancelletto a sbarre brune, il viale
//    curvo, il faggio rosso, le lagerstroemie, il tasso tondo; B ha i pilastri in cemento chiaro col cappello, il cancello
//    e il cancelletto a sbarre rosso ruggine, la cassetta e il citofono, la ringhiera bassa, l'idrante rosso, la magnolia
//    grande, le palme, i pini a nuvola, la statua sul vialetto.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot, mulberry } from './landmarks.js';
import { hedgeBox } from './hedges.js';
import { addTree, leafTint } from './trees.js';
import { insegna } from './insegne.js';
import { extrude } from './concessionaria.js';

export const A_ID = 367670180, B_ID = 367670668, B2_ID = 367675953;

// ---- casa A: corpo principale (quadrilatero OSM senza le ali), piano terra arretrato sotto la balconata, ali basse
const A_MAIN = [[604.0, 494.5], [625.1, 497.7], [627.9, 478.8], [606.9, 475.6]];
const A_GF = [[604.27, 492.72], [625.37, 495.92], [627.9, 478.8], [606.9, 475.6]];   // fronte nord arretrato di 1,8 m
const A_WW = [[605.6, 483.5], [601.6, 482.9], [601.0, 486.8], [605.1, 487.4]];
const A_WE = [[626.3, 490.3], [630.0, 490.8], [630.6, 487.0], [626.7, 486.4]];
// ---- casa B: corpo in mattoni e fascia bianca sul retro (sud)
const B_P = [[659.7, 522.3], [641.8, 520.1], [640.7, 528.1], [658.6, 530.5]];
const B_S = [[641.6, 517.0], [660.7, 519.4], [659.7, 522.3], [641.8, 520.1]];
const B_ALL = [[660.7, 519.4], [641.6, 517.0], [640.7, 528.1], [658.6, 530.5]];

const CREAM = '#e9e3d3', A_BRICK = '#7a5646', SHUT_A = '#b2693a', WHITE = '#f1efe9', FLASH = '#5e5044';
const B_BRICK = '#b8754c', B_ROOF = '#8a5844', GREEN = '#3e6a4c', RUST = '#8a3b27';

const framesOf = (poly) => {
  const P = poly.map(W), n = P.length; let cx = 0, cz = 0; for (const p of P) { cx += p[0] / n; cz += p[1] / n; }
  return P.map((A, i) => {
    const B = P[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
    let N = [dz, -dx]; if (((A[0] + B[0]) / 2 - cx) * N[0] + ((A[1] + B[1]) / 2 - cz) * N[1] < 0) N = [-N[0], -N[1]];
    return { ...facadeFrame(A, B, N), L, N, i };
  });
};
const I = (kit) => { kit.base = new THREE.Matrix4(); };
const geo = (kit, mat, g, col, x, y, z) => { g.translate(x, y, z); kit.add(mat, g, col); };
const bulge = (poly, d) => { // quadrilatero allargato di d (poligono convesso in dati)
  const n = poly.length, c = poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
  return poly.map(([x, y]) => { const dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy); return [x + dx / l * d * 1.41, y + dy / l * d * 1.41]; });
};

// ---------------------------------------------------------------- pezzi di facciata (muro a z = 0, tutto davanti)
function rollWin(kit, x, y, w, h, down, { col = SHUT_A, frame = WHITE, door = false } = {}) { // avvolgibile in legno
  kit.box('glass', '#2b3640', x - w / 2, x + w / 2, y, y + h, 0, 0.03);
  for (const sx of [-1, 1]) kit.box('matte', frame, x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06, y, y + h, 0, 0.09);
  kit.box('matte', frame, x - w / 2, x + w / 2, y + h - 0.07, y + h, 0, 0.09);
  if (w > 1.2) for (let k = 1; k < Math.round(w / 0.9); k++) { const xx = x - w / 2 + k * w / Math.round(w / 0.9); kit.box('matte', frame, xx - 0.03, xx + 0.03, y, y + h * (1 - down), 0.02, 0.07); }
  if (down > 0) { kit.box('slats', col, x - w / 2 + 0.06, x + w / 2 - 0.06, y + h * (1 - down), y + h - 0.07, 0.04, 0.07); kit.box('matte', col, x - w / 2 + 0.06, x + w / 2 - 0.06, y + h * (1 - down) - 0.04, y + h * (1 - down), 0.04, 0.08); }
  if (!door) kit.box('matte', '#d6d2c8', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.06, y, 0, 0.16);
}
function greenWin(kit, x, y, w, h, { open = 1, sill = true } = {}) { // finestra col telaio bianco e gli scuri verdi a lamelle
  kit.box('glass', '#2b3640', x - w / 2, x + w / 2, y, y + h, 0, 0.03);
  for (const sx of [-1, 1]) kit.box('matte', WHITE, x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06, y, y + h, 0, 0.08);
  kit.box('matte', WHITE, x - w / 2, x + w / 2, y + h - 0.06, y + h, 0, 0.08); kit.box('matte', WHITE, x - 0.03, x + 0.03, y, y + h, 0.02, 0.06);
  kit.box('matte', WHITE, x - 0.03 - w / 2, x + w / 2 + 0.03, y + h * 0.62, y + h * 0.62 + 0.05, 0.02, 0.06);
  if (open) for (const sx of [-1, 1]) { const a = x + sx * (w / 2 + 0.03), b = a + sx * w / 2; kit.box('slats', GREEN, Math.min(a, b), Math.max(a, b), y, y + h, 0.02, 0.06); }
  else kit.box('slats', GREEN, x - w / 2 + 0.04, x + w / 2 - 0.04, y + 0.02, y + h - 0.04, 0.06, 0.1);
  if (sill) kit.box('matte', '#e4e0d6', x - w / 2 - 0.12, x + w / 2 + 0.12, y - 0.08, y, 0, 0.16);
  kit.box('matte', '#e4e0d6', x - w / 2 - 0.08, x + w / 2 + 0.08, y + h, y + h + 0.12, 0, 0.05); // architrave in pietra
}
function archWin(kit, x, y, w, h) { // finestra ad arco ribassato con l'inferriata bianca a bacchette e il ricciolo
  const r = w / 2, yc = y + h - r;
  kit.box('glass', '#2b3640', x - r, x + r, y, yc, 0, 0.03);
  { const g = new THREE.CircleGeometry(r, 18, 0, Math.PI); geo(kit, 'glass', g, '#2b3640', x, yc, 0.031); }
  { const g = new THREE.TorusGeometry(r + 0.05, 0.07, 4, 18, Math.PI); geo(kit, 'matte', g, '#e4e0d6', x, yc, 0.06); }
  for (const sx of [-1, 1]) kit.box('matte', '#e4e0d6', x + sx * r - 0.07 + sx * 0.05, x + sx * r + 0.07 + sx * 0.05, y, yc, 0, 0.12);
  kit.box('matte', '#e4e0d6', x - r - 0.15, x + r + 0.15, y - 0.08, y, 0, 0.18);
  for (let k = -3; k <= 3; k++) { const xx = x + k * r / 3.6, top = yc + Math.sqrt(Math.max(0, r * r - (xx - x) ** 2)) - 0.04; kit.box('metal', '#efefea', xx - 0.015, xx + 0.015, y + 0.03, top, 0.14, 0.17); }
  for (const yy of [y + 0.35, y + h * 0.55]) kit.box('metal', '#efefea', x - r + 0.03, x + r - 0.03, yy, yy + 0.03, 0.14, 0.17);
  for (let k = 0; k < 2; k++) { const g = new THREE.TorusGeometry(0.16, 0.014, 4, 12); geo(kit, 'metal', g, '#efefea', x + (k ? 0.2 : -0.2), y + h * 0.55 + 0.2, 0.155); }
}
function railing(kit, x0, x1, y, h, z, col, step = 0.12) { // ringhiera a bacchette col corrimano
  kit.box('metal', col, x0, x1, y + h - 0.05, y + h, z - 0.03, z + 0.03); kit.box('metal', col, x0, x1, y + 0.08, y + 0.11, z - 0.02, z + 0.02);
  for (let x = x0 + 0.04; x < x1; x += step) kit.box('metal', col, x - 0.011, x + 0.011, y, y + h, z - 0.011, z + 0.011);
}
function sideRail(kit, x, y, h, z0, z1, col) { // fianco della ringhiera, perpendicolare al muro
  kit.box('metal', col, x - 0.03, x + 0.03, y + h - 0.05, y + h, z0, z1);
  for (let z = z0 + 0.06; z < z1; z += 0.12) kit.box('metal', col, x - 0.011, x + 0.011, y, y + h, z - 0.011, z + 0.011);
}
function pipe(kit, x, h, col = '#7a5a46') { const g = new THREE.CylinderGeometry(0.05, 0.05, h, 8); geo(kit, 'metal', g, col, x, h / 2, 0.13); kit.box('metal', col, x - 0.06, x + 0.06, 0, 0.25, 0.06, 0.22); }

// ---------------------------------------------------------------- casa A
function aBuild(kit, bd) {
  const GH = 3.0, H = 5.9;
  extrude(kit, A_GF, 0, GH, 'brick', A_BRICK);
  extrude(kit, A_MAIN, GH - 0.05, GH + 0.2, 'matte', WHITE);           // solaio: soffitto del portico e fascia bianca
  extrude(kit, A_MAIN, GH + 0.2, H, 'plaster', CREAM);
  extrude(kit, A_WW, 0, GH, 'brick', A_BRICK); extrude(kit, A_WE, 0, GH, 'brick', A_BRICK);
  for (const W_ of [A_WW, A_WE]) extrude(kit, bulge(W_, 0.12), GH, GH + 0.18, 'matte', WHITE);
  // copertura: soletta bianca sporgente con la scossalina bruna
  { const ob = obb(A_MAIN.map(W)), L = ob.L / 2 + 0.95, Wd = ob.W / 2 + 0.95; kit.base = ob.M;
    kit.box('matte', WHITE, -L, L, H, H + 0.26, -Wd, Wd); kit.box('matte', FLASH, -L - 0.02, L + 0.02, H + 0.26, H + 0.32, -Wd - 0.02, Wd + 0.02);
    kit.box('roof', '#6e6a64', -L + 0.3, L - 0.3, H + 0.26, H + 0.3, -Wd + 0.3, Wd - 0.3); I(kit); }

  // piano terra (fronte arretrato): ingresso in legno, porte finestre, finestre con gli avvolgibili
  for (const e of framesOf(A_GF)) {
    kit.base = e.M; const L = e.L;
    kit.box('matte', '#5e4a3e', 0, L, 0, 0.3, 0, 0.03);
    if (e.i === 0) {
      kit.box('matte', '#6a4430', 9.6, 11.0, 0.02, 2.4, 0, 0.08); for (let k = 0; k < 6; k++) kit.box('matte', '#5a3826', 9.7, 10.9, 0.2 + k * 0.36, 0.24 + k * 0.36, 0.08, 0.1); kit.box('metal', '#c9c6bf', 10.75, 10.8, 1.0, 1.4, 0.08, 0.14); // portoncino
      for (const [x, w] of [[2.6, 2.4], [6.2, 2.0], [13.6, 2.6], [17.8, 2.4]]) rollWin(kit, x, 0.05, w, 2.35, 0.35, { door: true });
      kit.box('matte', '#d6d2c8', 9.3, 11.3, 0, 0.12, 0, 0.9); // gradino in pietra
    }
    if (e.i === 1) for (const x of [2.5, 5.0, 14.0, 16.2]) rollWin(kit, x, 0.95, 1.3, 1.4, 0.5); // fra 7,6 e 12 m c'è l'ala est
    if (e.i === 2) for (const x of [3.5, 9, 15, 18.5]) rollWin(kit, x, 0.95, 1.2, 1.4, 0.4);
    if (e.i === 3) for (const x of [2.5, 12.5, 15.5]) rollWin(kit, x, 0.95, 1.2, 1.4, 0.3); // fra 5,3 e 9,8 m c'è l'ala ovest
  }
  for (const P of [A_WW, A_WE]) for (const e of framesOf(P)) { // ali basse: finestre e parapetto sulla terrazza (il lato 3 è contro la casa)
    if (e.i === 3) continue; kit.base = e.M; if (e.L > 3) rollWin(kit, e.L / 2, 0.95, 1.2, 1.4, 0.5);
    railing(kit, 0.05, e.L - 0.05, GH + 0.18, 0.95, 0.05, '#2f2a26');
  }
  // primo piano: finestre a nastro, la balconata lunga sul fronte nord coi pilotis bianchi sotto
  for (const e of framesOf(A_MAIN)) {
    kit.base = e.M; const L = e.L, y = GH + 0.25;
    if (e.i === 0) {
      for (const [x, w, d] of [[2.4, 2.8, 0.45], [6.1, 2.4, 0.3], [9.9, 2.0, 0.1], [13.8, 2.8, 0.5], [17.9, 2.6, 0.35]]) rollWin(kit, x, y, w, 2.2, d, { door: true });
      kit.box('matte', WHITE, -0.3, L + 0.3, GH - 0.05, GH + 0.2, 0, 1.3);                       // soletta della balconata
      railing(kit, -0.25, L + 0.25, GH + 0.2, 1.0, 1.22, '#2f2a26');
      for (const x of [-0.25, L + 0.25]) sideRail(kit, x, GH + 0.2, 1.0, 0, 1.22, '#2f2a26');
      for (const x of [0.3, L * 0.34, L * 0.66, L - 0.3]) kit.box('matte', WHITE, x - 0.17, x + 0.17, 0, GH - 0.05, -0.36, -0.02); // pilotis del portico, sotto il filo del primo piano
      pipe(kit, 0.12, H);
    } else for (const x of e.i === 2 ? [2.4, 6.8, 11.5, 16.2] : [2.6, 7.2, 12.4, 16.8]) rollWin(kit, x, GH + 0.95, e.i === 2 ? 2.2 : 1.6, 1.4, 0.4 + (x % 3) * 0.1);
  }
  I(kit);
  // comignoli in mattoni, casetta sul tetto, antenna
  const chim = (x, y, w, d, h) => { kit.box('brick', '#8a5a44', x - w / 2, x + w / 2, H, h, -y - d / 2, -y + d / 2); kit.box('matte', '#c9c5bb', x - w / 2 - 0.1, x + w / 2 + 0.1, h, h + 0.1, -y - d / 2 - 0.1, -y + d / 2 + 0.1); kit.box('brick', '#8a5a44', x - w / 2 + 0.1, x + w / 2 - 0.1, h + 0.1, h + 0.4, -y - d / 2 + 0.1, -y + d / 2 - 0.1); kit.box('matte', '#c9c5bb', x - w / 2, x + w / 2, h + 0.4, h + 0.48, -y - d / 2, -y + d / 2); };
  chim(614.5, 487.5, 1.5, 0.8, 8.0); chim(609.2, 480.6, 0.7, 0.7, 7.4);
  { const x = 620.6, y = 483.0; kit.box('plaster', CREAM, x - 1.3, x + 1.3, H + 0.3, H + 2.4, -y - 1.0, -y + 1.0); kit.box('matte', WHITE, x - 1.55, x + 1.55, H + 2.4, H + 2.55, -y - 1.25, -y + 1.25);
    kit.box('matte', '#6a4430', x - 0.4, x + 0.4, H + 0.3, H + 2.2, -y + 1.0, -y + 1.05); chim(x + 0.9, y - 0.4, 0.6, 0.6, H + 3.4); }
  { const g = new THREE.CylinderGeometry(0.03, 0.03, 3, 6); geo(kit, 'metal', g, '#9aa0a5', 611.5, H + 1.8, -490); for (const yy of [H + 2.6, H + 3.0]) kit.box('metal', '#9aa0a5', 610.8, 612.2, yy, yy + 0.03, -490.02, -489.98); }
  bd.h = 8.5; if (bd.collider) bd.collider.height = H + 0.3;
}

// ---------------------------------------------------------------- casa B
function bBuild(kit, bd) {
  const H = 6.3, FL = 3.05;
  extrude(kit, B_P, 0, H, 'brick', B_BRICK);
  extrude(kit, B_S, 0, H, 'plaster', '#efece4');
  extrude(kit, bulge(B_ALL, 0.02), 0, 0.4, 'matte', '#9c968c');           // zoccolo in pietra
  { const ob = obb(B_ALL.map(W)); hipRoof(kit, 'roof', B_ROOF, ob, H + 0.05, { eave: 0.75, pitch: 0.36 });
    kit.base = ob.M; const L = ob.L / 2 + 0.75, Wd = ob.W / 2 + 0.75; kit.box('matte', '#efece4', -L + 0.05, L - 0.05, H - 0.22, H - 0.18, -Wd + 0.05, Wd - 0.05); I(kit); }
  const BE = framesOf(B_P);
  // B_P: 0 sud (interno, coperto dalla fascia), 1 ovest (fianco verso il condominio), 2 nord (fronte verso la strada), 3 est
  for (const e of BE) {
    if (e.i === 0) continue; kit.base = e.M; const L = e.L;
    if (e.i === 2) { // fronte nord: finestra ad arco, portoncino sotto la pensilina, finestre con gli scuri, cornice di gronda
      // x da est (sinistra per chi guarda da nord) a ovest
      for (const x of [3.0, 6.2, 15.6]) greenWin(kit, x, 1.0, 1.1, 1.45);
      archWin(kit, 9.2, 0.75, 1.6, 2.1);
      kit.box('matte', '#5a3826', 12.2, 13.4, 0.4, 2.65, 0, 0.08); kit.box('glass', '#2b3640', 12.4, 13.2, 1.7, 2.5, 0.08, 0.09); kit.box('matte', '#e4e0d6', 12.0, 13.6, 0.35, 0.42, 0, 0.6);
      kit.box('roof', B_ROOF, 11.7, 13.9, 2.85, 2.95, 0, 0.95); kit.box('matte', '#e4e0d6', 11.7, 13.9, 2.75, 2.85, 0, 0.95);
      for (const x of [3.0, 6.2, 9.2, 12.8, 15.6]) greenWin(kit, x, FL + 0.9, 1.1, 1.4, { open: x === 6.2 ? 0 : 1 });
    }
    if (e.i === 1) { // fianco ovest: balcone al primo piano con la ringhiera, finestra sotto
      greenWin(kit, L * 0.3, 1.0, 1.0, 1.4); greenWin(kit, L * 0.62, FL + 0.6, 1.1, 2.2, { sill: false });
      kit.box('matte', '#e4e0d6', L * 0.62 - 1.2, L * 0.62 + 1.2, FL + 0.45, FL + 0.6, 0, 1.0);
      railing(kit, L * 0.62 - 1.15, L * 0.62 + 1.15, FL + 0.6, 0.95, 0.95, '#2e2e2c');
      for (const x of [L * 0.62 - 1.15, L * 0.62 + 1.15]) sideRail(kit, x, FL + 0.6, 0.95, 0, 0.95, '#2e2e2c');
    }
    if (e.i === 3) { greenWin(kit, L * 0.5, 1.0, 1.0, 1.4); greenWin(kit, L * 0.5, FL + 0.9, 1.0, 1.4); }
    kit.box('matte', '#e4e0d6', 0, L, FL - 0.05, FL + 0.08, 0, 0.05);   // marcapiano in pietra
  }
  for (const e of framesOf(B_S)) { // fascia bianca sul retro: finestre con gli scuri, porta sul giardino
    if (e.i !== 0 && e.L < 1.5) continue; if (e.i === 2) continue; kit.base = e.M; const L = e.L;
    if (e.i === 0) { for (const x of [3, 7.5, 12, 16.5]) greenWin(kit, x, FL + 0.9, 1.0, 1.4); greenWin(kit, 5.2, 0.05, 1.0, 2.3, { sill: false }); greenWin(kit, 12, 1.0, 1.0, 1.4); pipe(kit, 0.2, H); pipe(kit, L - 0.2, H); }
    else if (e.i === 1) greenWin(kit, L * 0.5, FL + 0.9, 0.8, 1.2); // a ovest (lato 3) c'è il camino
  }
  I(kit);
  // camino esterno alto bianco sul fianco ovest della fascia, con la feritoia e il cappello in coppi
  { const x0 = 640.75, x1 = 641.72, y0 = 517.7, y1 = 518.7, top = 9.6;
    kit.box('plaster', '#f2f0ea', x0, x1, 0, top, -y1, -y0);
    kit.box('dark', '#2a2a2a', x0 - 0.01, x0, top - 1.0, top - 0.6, -y1 + 0.35, -y0 - 0.35);
    kit.box('roof', B_ROOF, x0 - 0.15, x1 + 0.15, top, top + 0.12, -y1 - 0.15, -y0 + 0.15); kit.box('plaster', '#f2f0ea', x0 + 0.15, x1 - 0.15, top + 0.12, top + 0.42, -y1 + 0.15, -y0 - 0.15); kit.box('roof', B_ROOF, x0 - 0.1, x1 + 0.1, top + 0.42, top + 0.52, -y1 - 0.1, -y0 + 0.1); }
  { const g = new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6); geo(kit, 'metal', g, '#9aa0a5', 652, H + 2.4, -524.5); for (const yy of [H + 3.1, H + 3.5]) kit.box('metal', '#9aa0a5', 651.4, 652.6, yy, yy + 0.03, -524.52, -524.48); }
  bd.h = 9.6; if (bd.collider) bd.collider.height = H + 1.2;
}
function b2Build(kit, bd) { bd.h = 6.3; if (bd.collider) bd.collider.height = 6.3; } // la fascia bianca è costruita con B

export const CASEF_CUSTOM = { [A_ID]: aBuild, [B_ID]: bBuild, [B2_ID]: b2Build };

// ---------------------------------------------------------------- lotti lungo la ciclabile
// asse della ciclabile (OSM) e faccia delle recinzioni subito oltre il suo bordo
const CYC = (s) => (s < 357.2 ? 7.9 + (s - 292.8) / 64.4 * 1.7 : 9.6 + (s - 357.2) / 66.1 * 0.7);
const FACE = (s) => CYC(s) + 1.4;

export function caseFronteLot(o, H) {
  const { kit, col, scene, planeMesh } = o;
  const { at } = H;
  const r = mulberry(3313);
  // terna fra due ascisse sulla faccia della recinzione: x lungo la via (verso nord-est), z verso il lotto (sud-est)
  const frame = (s0, s1, dz = 0) => {
    const A = at(s0, 1, FACE(s0) + dz), B = at(s1, 1, FACE(s1) + dz), ux = B.x - A.x, uy = B.y - A.y, L = Math.hypot(ux, uy), th = Math.atan2(uy, ux);
    const zw = [Math.sin(th), Math.cos(th)], away = [A.x - A.q.x, -(A.y - A.q.y)];
    if (zw[0] * away[0] + zw[1] * away[1] < 0) throw new Error('caseFronteLot: terna rovesciata');
    return { M: new THREE.Matrix4().makeRotationY(th).setPosition(A.x, 0, -A.y), L, rot: th, mid: [(A.x + B.x) / 2, (A.y + B.y) / 2] };
  };
  const solid = (s0, s1, h, z0 = 0, z1 = 0.3) => { const F = frame(s0, s1, (z0 + z1) / 2); col.addPolygon(boxPolyRot(F.mid[0], -F.mid[1], F.L / 2, Math.max(0.1, (z1 - z0) / 2), F.rot), h); };
  const deco = (M, x, y, z, w, h, tex) => { const m = planeMesh(w, h, tex, true); m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); scene.add(m); };
  const ground = (pts, color, y) => { // poligono a terra in dati
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; scene.add(m);
  };
  const ribbon = (pts, w, color, y) => { // striscia a terra lungo una spezzata [s, off]
    const P = pts.map(([s, of]) => { const p = at(s, 1, of); return [p.x, p.y]; }), Lf = [], Rt = [];
    P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); Lf.push([p[0] - dy / l * w / 2, p[1] + dx / l * w / 2]); Rt.push([p[0] + dy / l * w / 2, p[1] - dx / l * w / 2]); });
    ground([...Lf, ...Rt.reverse()], color, y);
  };
  const bez = (p0, p1, p2, n = 10) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [0, 1].map((j) => (1 - t) ** 2 * p0[j] + 2 * (1 - t) * t * p1[j] + t * t * p2[j]); });
  const lawn = (s0, s1, z1) => { const pts = []; for (let s = s0; s <= s1 + 0.01; s += 4) { const p = at(Math.min(s, s1), 1, FACE(s) + 0.35); pts.push([p.x, p.y]); } for (let s = s1; s >= s0 - 0.01; s -= 4) { const p = at(Math.max(s, s0), 1, z1); pts.push([p.x, p.y]); } ground(pts, '#5f7e3c', 0.03); };
  // muretto in cemento con la copertina chiara
  const curb = (s0, s1, h = 0.42, c = '#a9a59c') => { const F = frame(s0, s1); kit.base = F.M; kit.box('matte', c, 0, F.L, 0, h, 0, 0.28); kit.box('matte', '#c9c5bb', -0.02, F.L + 0.02, h, h + 0.05, -0.03, 0.31); I(kit); solid(s0, s1, h + 0.1); };
  // siepe di lauro su due ordini (davanti più bassa, dietro più alta), come nelle foto
  const hedge2 = (s0, s1, h1 = 1.55, h2 = 2.2, kind = 'laurel') => {
    const F = frame(s0, s1); kit.base = F.M;
    for (let x = 0.1; x < F.L - 0.1;) { const l = 1.5 + r() * 1.6, x1 = Math.min(F.L - 0.1, x + l); hedgeBox(kit, x, x1, 0.45, h1 + r() * 0.3, 0.3, 1.25 + r() * 0.2, kind); x = x1; }
    if (h2) for (let x = 0.3; x < F.L - 0.3;) { const l = 1.8 + r() * 1.8, x1 = Math.min(F.L - 0.3, x + l); hedgeBox(kit, x, x1, 0.6, h2 + r() * 0.4, 1.4, 2.5 + r() * 0.3, kind); x = x1; }
    I(kit); solid(s0, s1, 2.0, 0.3, h2 ? 2.6 : 1.4);
  };
  const bars = (s0, s1, h, c, { y0 = 0.06, step = 0.12, dz = 0.14, spear = false } = {}) => { // cancello/ringhiera a sbarre
    const F = frame(s0, s1); kit.base = F.M;
    kit.box('metal', c, 0, F.L, y0, y0 + 0.06, dz - 0.03, dz + 0.03); kit.box('metal', c, 0, F.L, h - 0.06, h, dz - 0.03, dz + 0.03); kit.box('metal', c, 0, F.L, y0 + (h - y0) * 0.78, y0 + (h - y0) * 0.78 + 0.04, dz - 0.025, dz + 0.025);
    for (let x = 0.05; x < F.L - 0.02; x += step) { kit.box('metal', c, x - 0.012, x + 0.012, y0, h + (spear ? 0.08 : 0), dz - 0.012, dz + 0.012); if (spear) { const g = new THREE.ConeGeometry(0.03, 0.09, 4); geo(kit, 'metal', g, c, x, h + 0.12, dz); } }
    for (const x of [0.03, F.L - 0.03]) kit.box('metal', c, x - 0.03, x + 0.03, y0, h, dz - 0.03, dz + 0.03);
    I(kit); solid(s0, s1, h, dz - 0.05, dz + 0.05);
    return F;
  };
  const pier = (s, w, h, c, cap = 'flat') => { // pilastro in muratura col cappello
    const F = frame(s - w / 2, s + w / 2); kit.base = F.M;
    kit.box('matte', c, 0, F.L, 0, h, -0.05, w - 0.05);
    if (cap === 'flat') kit.box('matte', '#d9d5cb', -0.06, F.L + 0.06, h, h + 0.08, -0.11, w + 0.01);
    else { kit.box('matte', '#d9d5cb', -0.06, F.L + 0.06, h, h + 0.07, -0.11, w + 0.01); const g = new THREE.ConeGeometry(Math.SQRT1_2 * (w + 0.1), 0.25, 4); g.rotateY(Math.PI / 4); geo(kit, 'matte', g, '#d9d5cb', F.L / 2, h + 0.2, w / 2 - 0.05); }
    I(kit); solid(s - w / 2, s + w / 2, h + 0.2, -0.05, w - 0.05); return F;
  };
  const cloudPine = (s, off, h, sp) => { // pino a nuvola: tronco storto e cuscini scuri appiattiti
    const p = at(s, 1, off), x = p.x, z = -p.y;
    { const g = new THREE.CylinderGeometry(0.1, 0.18, h * 0.7, 7); g.rotateZ(0.2); geo(kit, 'dark', g, '#4a3a2e', x, h * 0.35, z); }
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r() * sp, g = new THREE.IcosahedronGeometry(0.55 + r() * 0.45, 1); g.scale(1.4, 0.55, 1.4); geo(kit, 'leaf', g, ['#2f4a2a', '#3a5530', '#263f24'][i % 3], x + Math.cos(a) * d, h * (0.35 + r() * 0.65), z + Math.sin(a) * d); }
    col.addPolygon(boxPolyRot(x, z, 0.3, 0.3, 0), 2);
  };
  const ball = (s, off, rad, c) => { const p = at(s, 1, off); const g = new THREE.IcosahedronGeometry(rad, 2); g.scale(1, 1.15, 1); geo(kit, 'leaf', g, c, p.x, rad * 1.1, -p.y); for (let k = 0; k < 5; k++) { const b = new THREE.IcosahedronGeometry(rad * 0.45, 1); geo(kit, 'leaf', b, k % 2 ? '#2e4a2a' : '#3b5a33', p.x + (r() - 0.5) * rad * 1.4, rad * (0.6 + r()), -p.y + (r() - 0.5) * rad * 1.4); } col.addPolygon(boxPolyRot(p.x, -p.y, rad * 0.8, rad * 0.8, 0), 2); };
  const crape = (s, off, h) => { const p = at(s, 1, off); addTree('broad', p.x, -p.y, h, { w: 0.6, tint: leafTint('#5e8a3a', 0.6) }); for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 0.2 + r() * 1.1, g = new THREE.IcosahedronGeometry(0.07 + r() * 0.07, 0); geo(kit, 'leaf', g, ['#e070a0', '#d85a8e', '#f08ab4'][i % 3], p.x + Math.cos(a) * d, h * 0.6 + r() * h * 0.4, -p.y + Math.sin(a) * d); } col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 3); };

  // ================= lotto A (s 312-363)
  lawn(312.5, 362.5, 60);
  curb(312, 345.2); hedge2(312.2, 328.4); hedge2(329.9, 345.0);
  // quadro elettrico grigio in vetroresina e cassetta beige accanto, nella siepe
  { const F = frame(328.4, 329.9); kit.base = F.M;
    kit.box('matte', '#d9dad6', 0.05, 0.85, 0.42, 1.95, -0.05, 0.4); kit.box('matte', '#c9cac6', 0.03, 0.87, 1.95, 2.02, -0.07, 0.42);
    kit.box('dark', '#7a7c7a', 0.44, 0.46, 0.5, 1.9, -0.06, -0.05); kit.box('glass', '#3a4248', 0.15, 0.38, 1.45, 1.7, -0.07, -0.05); kit.box('metal', '#9aa0a5', 0.75, 0.8, 1.1, 1.25, -0.08, -0.05);
    kit.box('matte', '#d4c8b0', 0.9, 1.45, 0.42, 1.35, 0.0, 0.35); kit.box('matte', '#c4b8a0', 0.88, 1.47, 1.35, 1.4, -0.02, 0.37);
    I(kit); solid(328.4, 329.9, 2.0, -0.05, 0.4); }
  // palo della linea in cemento con la mensola e gli isolatori
  { const p = at(330.4, 1, FACE(330.4) - 0.45), g = new THREE.CylinderGeometry(0.1, 0.17, 9.5, 8); geo(kit, 'matte', g, '#b9b6ae', p.x, 4.75, -p.y);
    const q = p.q, M = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(p.x, 0, -p.y); kit.base = M;
    kit.box('metal', '#6a6e72', -0.08, 0.08, 8.6, 8.7, -0.7, 0.7); for (const z of [-0.6, 0, 0.6]) { const c = new THREE.CylinderGeometry(0.04, 0.05, 0.22, 6); geo(kit, 'glass', c, '#9ab0a0', 0, 8.85, z); }
    kit.box('metal', '#6a6e72', -0.03, 0.03, 0.5, 2.6, -0.17, -0.12); I(kit); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 9); }
  // cancello scorrevole e cancelletto a sbarre brune, pilastrini in mattoni, tratto di ringhiera
  const A_BAR = '#4a3428';
  pier(345.4, 0.4, 1.55, '#cfcabf'); bars(345.65, 350.55, 1.45, A_BAR, { spear: true });
  { const F = frame(345.6, 355); kit.base = F.M; kit.box('metal', '#6a6e72', 0, 9.4, 0, 0.04, 0.12, 0.16); I(kit); } // guida a terra
  pier(350.75, 0.36, 1.55, '#cfcabf'); bars(350.95, 352.0, 1.45, A_BAR, { spear: true }); pier(352.2, 0.36, 1.55, '#cfcabf');
  curb(352.4, 356.2, 0.35); bars(352.45, 356.15, 1.25, A_BAR, { y0: 0.4 }); hedge2(352.5, 356.1, 1.3, 0);
  curb(356.2, 363.5); hedge2(356.4, 363.3);
  // viale curvo in cemento chiaro dal cancello alla casa, vialetto pedonale in lastre
  ribbon(bez([348.1, FACE(348.1) + 0.1], [348.4, 25], [340.5, 36.8], 14), 3.6, '#c6c2b8', 0.05);   // fino al portico (fronte a off 37,6)
  ribbon(bez([351.5, FACE(351.5) + 0.1], [351.0, 23], [335.5, 35.2], 12), 1.1, '#d8d2c4', 0.055); // al portoncino (s 335,2)
  // alberi del giardino: faggio rosso, alberello giallo-verde, lagerstroemie dentro la siepe, tasso tondo, abete
  { const p = at(337.5, 1, 16.5); addTree('broad', p.x, -p.y, 9.5, { w: 1.0, tint: leafTint('#6a2a30', 0.5) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, 0.3, 0), 3); }
  { const p = at(333.2, 1, 15.2); addTree('aspen', p.x, -p.y, 6.5, { w: 0.7, tint: leafTint('#8aa840', 0.7) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 3); }
  crape(340.5, 13.6, 4.6); crape(344.0, 14.2, 5.2); crape(324.5, 14.0, 4.2);
  ball(346.5, 19.5, 1.2, '#2f4a2c'); ball(342.0, 21.0, 0.8, '#3b5a33');
  { const p = at(316.0, 1, 15.5); addTree('fir', p.x, -p.y, 9, { w: 0.8, tint: leafTint('#2f5030', 0.6) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, 0.3, 0), 3); }

  // ================= lotto B (s 363.5-398)
  lawn(363.8, 398, 52);
  curb(363.5, 381.0); hedge2(363.7, 380.8, 1.5, 1.9);
  // ringhiera bassa rosso ruggine sul cordolo, col pino a nuvola dietro e l'idrante davanti
  curb(381.0, 387.4, 0.32); bars(381.05, 387.35, 1.2, RUST, { y0: 0.37, step: 0.13 });
  { const p = at(384.2, 1, FACE(384.2) - 0.45), x = p.x, z = -p.y; const g = new THREE.CylinderGeometry(0.13, 0.15, 0.75, 12); geo(kit, 'metal', g, '#c22a22', x, 0.375, z);
    const c = new THREE.SphereGeometry(0.15, 10, 6, 0, 6.29, 0, 1.6); geo(kit, 'metal', c, '#c22a22', x, 0.75, z); for (const a of [0, Math.PI]) { const b = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 8); b.rotateZ(Math.PI / 2); b.rotateY(a + Math.atan2(p.q.ty, p.q.tx)); geo(kit, 'metal', b, '#b8b8b2', x, 0.55, z); }
    col.addPolygon(boxPolyRot(x, z, 0.2, 0.2, 0), 1); }
  // gruppo d'ingresso: pilastri in cemento chiaro, cancello scorrevole, blocco con la cassetta e il citofono, cancelletto
  const PC = '#d2cec4';
  pier(387.65, 0.5, 1.7, PC); bars(387.95, 391.75, 1.45, RUST, { spear: true });
  { const F = pier(392.45, 1.0, 1.75, PC); kit.base = F.M;
    kit.box('matte', '#ecebe6', 0.25, 0.75, 0.75, 1.05, -0.12, -0.05); kit.box('dark', '#202224', 0.32, 0.68, 0.95, 0.98, -0.13, -0.12); // cassetta delle lettere
    kit.box('matte', '#ecebe6', 0.18, 0.82, 1.25, 1.4, -0.08, -0.05);                                                                     // targhetta (senza nome)
    I(kit); deco(F.M, 0.5, 1.55, -0.06, 0.09, 0.24, insegna('co_citofono'));
    kit.base = F.M; const g = new THREE.SphereGeometry(0.1, 10, 6, 0, 6.29, 0, 1.6); geo(kit, 'glass', g, '#f0a020', 0.5, 1.83, 0.45); I(kit); } // lampeggiante arancio
  bars(393.0, 394.15, 1.45, RUST, { spear: true }); pier(394.4, 0.5, 1.7, PC);
  curb(394.65, 398.0); hedge2(394.8, 397.9, 1.5, 1.9);
  { const F = frame(387.9, 395); kit.base = F.M; kit.box('metal', '#6a6e72', 0, 7.0, 0, 0.04, 0.12, 0.16); I(kit); }
  // viale carraio in cemento con le fughe d'erba, vialetto in lastre fino alla porta, la statua sul vialetto
  ribbon([[389.85, FACE(389.85) + 0.1], [389.4, 18], [388.6, 26], [387.8, 32.8]], 3.4, '#cbc6bb', 0.05);
  for (const off of [14, 17, 20, 23]) ribbon([[388.3, off], [391.4, off]], 0.12, '#6f8a46', 0.058);
  ribbon([[393.6, FACE(393.6) + 0.1], [393.0, 16], [391.6, 27.5], [386.0, 30.6], [381.0, 30.6]], 1.2, '#ddd6c6', 0.056); // al portoncino (s 381)
  { const p = at(386.2, 1, 17.4), x = p.x, z = -p.y; kit.box('matte', '#e8e4da', x - 0.28, x + 0.28, 0, 0.9, z - 0.28, z + 0.28); kit.box('matte', '#efece4', x - 0.36, x + 0.36, 0.9, 1.0, z - 0.36, z + 0.36);
    const g = new THREE.LatheGeometry([[0.05, 0], [0.18, 0.05], [0.12, 0.2], [0.28, 0.45], [0.3, 0.6], [0.24, 0.7]].map(([a, b]) => new THREE.Vector2(a, b)), 14); geo(kit, 'matte', g, '#f2efe8', x, 1.0, z);
    col.addPolygon(boxPolyRot(x, z, 0.4, 0.4, 0), 1.7); }
  // magnolia grande, palme, pini a nuvola, il cedro piangente, aiuola davanti
  { const p = at(381.5, 1, 20.5); addTree('magnolia', p.x, -p.y, 12, { w: 1.0, tint: leafTint('#2e5a2c', 0.55) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.4, 0.4, 0), 3); }
  for (const [s, off, h] of [[394.6, 22.5, 6.2], [396.2, 24.6, 5.4], [392.8, 25.2, 4.8]]) { const p = at(s, 1, off); addTree('palm', p.x, -p.y, h, { w: 0.7, tint: leafTint('#5a8a3a', 0.66) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 3); }
  cloudPine(384.6, 13.2, 3.4, 2.2); cloudPine(378.5, 14.8, 3.0, 1.8);
  { const p = at(396.8, 1, 16.8); addTree('deodar', p.x, -p.y, 7.5, { w: 0.9, tint: leafTint('#7a9a50', 0.66) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, 0.3, 0), 3); }
  ball(372.0, 16.0, 0.9, '#3b5a33'); ball(369.0, 21.0, 0.7, '#46683a');
  // lagerstroemie nell'aiuola fra strada e ciclabile oltre il lotto A (come davanti ai negozi)
  for (const s of [358, 366.5, 375, 390.5, 399]) crape(s, 3.25 + 1.25, 3.6 + r() * 0.6);
  I(kit);
}
