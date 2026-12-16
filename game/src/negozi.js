// Palazzine dei negozi sul lato sud-est di via Marconi, fra via Pascoli e via Carducci, di fronte al supermercato
// (rilievo Street View 2018-2025, foto usate solo come riferimento visivo; insegne e nomi generici).
//  A (OSM 367671666 + 367674487 + 367671067): lo showroom a cuneo verso via Marconi (D7) col canopy grigio chiaro, la
//    fascia bordeaux, le vetrine con dentro i bagni d'esposizione, la terrazza con le fioriere e il pergolato; dietro la
//    palazzina di due piani (D10) col tetto a padiglione in coppi chiari, gli abbaini e i comignoli, i portoni grigi e
//    l'ingresso di caminetti e stufe su via Pascoli; a sud il corpo basso (D5) col pergolato di vite e il fotovoltaico.
//  B (OSM 367675970): palazzina rosa con la fascia bianca a sbalzo sopra i negozi, la gradinata in granito scuro con
//    i corrimano in acciaio, il negozio di tende e tessuti; l'ala bassa bianca a est.
//  G (OSM 367675019): corpo basso bianco con le vetrine fra le due palazzine (dietro B).
//  C (OSM 367671510): deposito basso col portone, il furgone davanti.
//  piazzale e ciclabile (negoziLot): aiuola con le lagerstroemie e i lampioni, pista in asfalto con le righe bianche e
//    il simbolo della bici, attraversamenti rossi su via Pascoli e via Carducci, isola in autobloccanti a spina di pesce
//    all'arrivo delle strisce col palo a sbraccio e il cartello luminoso, archetti rossi e bianchi sul cordolo, piazzale
//    asfaltato coi posti auto, marciapiede in masselli davanti allo showroom, totem del negozio.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot, mulberry } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { insegna } from './insegne.js';
import { decal, extrude, pane, flushGlass } from './concessionaria.js';

export const A_FRONT_ID = 367671666, A_MAIN_ID = 367674487, A_SOUTH_ID = 367671067, B_ID = 367675970, G_ID = 367675019, C_ID = 367671510;

const D7 = [[544, 439.1], [526, 436.8], [526.2, 438.4], [542.1, 451.1]];
const D10 = [[546, 423.4], [528, 421.2], [526, 436.8], [544, 439.1]];
const D5 = [[546.4, 408.8], [530.2, 407.3], [528.8, 421.3], [545, 423.3]];
const B_MAIN = [[545.1, 455.0], [556.3, 459.2], [560.5, 448.4], [549.3, 443.9]];
const B_WING = [[557.9, 455.1], [560.5, 456.1], [562.8, 449.9], [560.7, 449.2], [561.0, 448.5], [560.5, 448.4]];
const G_P = [[565.6, 437.2], [553.6, 432.4], [548.6, 443.6], [561.0, 448.5]];
const C_P = [[566.2, 471.3], [567.4, 459.2], [561.1, 458.4], [559.7, 470.9]];

const WHITE = '#f1f0eb', BAND = '#dcdad4', TILE_ROOF = '#b27c5a', FASCIA = '#4a3f38', BROWN = '#6e4a32', CANOPY = '#d9dbdb';
const B_PINK = '#ead8cf', B_ROOF = '#5c4e46', GRANITE = '#3a3d40', STEEL = '#c6cacd';

// lati di una pianta in dati, con normale esterna e terna di facciata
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
const bush = (kit, r, x, y, z, s = 0.4, cols = ['#4f6e3a', '#5d7d40', '#456334']) => { for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(s * (0.6 + r() * 0.5), 1); geo(kit, 'leaf', g, cols[i % cols.length], x + (r() - 0.5) * s * 1.4, y + r() * s * 0.8, z + (r() - 0.5) * s * 1.4); } };

// ---------------------------------------------------------------- pezzi di facciata (terna corrente)
function rollWin(kit, x, y, w, h, down, opts = {}) { // finestra con l'avvolgibile in legno e il cassonetto (davanti al muro)
  const b = kit.base; kit.base = b.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.12)); rollWin0(kit, x, y, w, h, down, opts); kit.base = b;
}
function rollWin0(kit, x, y, w, h, down, { col = BROWN, door = false, box = true } = {}) {
  kit.box('glass', '#2a343c', x - w / 2, x + w / 2, y, y + h, -0.12, -0.1);
  for (const sx of [-1, 1]) kit.box('matte', '#e6e4de', x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06, y, y + h, -0.12, 0.02); // spallette
  if (!door) kit.box('matte', '#d8d4cc', x - w / 2 - 0.1, x + w / 2 + 0.1, y - 0.07, y, -0.12, 0.1); // davanzale in pietra
  else kit.box('matte', '#d8d4cc', x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.04, y, -0.12, 0.06);
  kit.box('matte', '#ecebe6', x - 0.025, x + 0.025, y, y + h * (1 - down), -0.11, -0.08);           // montante delle ante
  kit.box('slats', col, x - w / 2, x + w / 2, y + h * (1 - down), y + h, -0.1, -0.07);
  kit.box('matte', col, x - w / 2, x + w / 2, y + h * (1 - down) - 0.04, y + h * (1 - down), -0.1, -0.06);
  if (box) kit.box('matte', col, x - w / 2 - 0.08, x + w / 2 + 0.08, y + h, y + h + 0.24, -0.06, 0.05); // cassonetto sporgente
}
function greyWin(kit, x, y, w, h, down) { // finestra della palazzina rosa: telaio grigio, avvolgibile grigio, davanzale (davanti al muro)
  const b = kit.base; kit.base = b.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.1)); greyWin0(kit, x, y, w, h, down); kit.base = b;
}
function greyWin0(kit, x, y, w, h, down) {
  kit.box('glass', '#2a343c', x - w / 2, x + w / 2, y, y + h, -0.1, -0.08);
  for (const sx of [-1, 1]) kit.box('matte', '#8f959b', x + sx * w / 2 - 0.05, x + sx * w / 2, y, y + h, -0.1, -0.03);
  kit.box('matte', '#8f959b', x - w / 2, x + w / 2, y + h - 0.05, y + h, -0.1, -0.03); kit.box('matte', '#8f959b', x - 0.025, x + 0.025, y, y + h * (1 - down), -0.08, -0.05);
  kit.box('slats', '#9aa0a5', x - w / 2, x + w / 2, y + h * (1 - down), y + h, -0.08, -0.06);
  kit.box('matte', '#e8e6e2', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.06, y, -0.1, 0.08);
}
function shutterDoor(kit, x0, x1, h) { // serranda grigia avvolgibile col cassonetto
  kit.box('metal', '#a9adb0', x0, x1, 0.02, h, 0, 0.05);
  for (let y = 0.12; y < h; y += 0.1) kit.box('metal', '#8f9396', x0, x1, y, y + 0.015, 0.05, 0.058);
  kit.box('matte', '#9da1a4', x0 - 0.05, x1 + 0.05, h, h + 0.32, 0, 0.12);
  for (const x of [x0, x1]) kit.box('metal', '#7d8185', x - 0.04, x + 0.04, 0, h, 0, 0.08);
}
function darkDoor(kit, x, w, h, col = '#2b2f33') { // porta in alluminio scuro col vetro
  kit.box('matte', col, x - w / 2, x + w / 2, 0.02, h, 0, 0.06); kit.box('glass', '#2a3640', x - w / 2 + 0.1, x + w / 2 - 0.1, 0.15, h - 0.1, 0.06, 0.07);
  kit.box('metal', '#c4c8cc', x + w / 2 - 0.22, x + w / 2 - 0.18, 0.95, 1.3, 0.07, 0.12);
}
function downpipe(kit, x, h) { kit.box('metal', '#8c7a6a', x - 0.05, x + 0.05, 0, h, 0.02, 0.12); kit.box('metal', '#8c7a6a', x - 0.08, x + 0.08, 0, 0.3, 0.02, 0.28); }
function eave(kit, L, y, d = 1.0) { // sottogronda chiaro e frontalino scuro
  kit.box('matte', '#e8e6e0', -d, L + d, y - 0.06, y, 0, d); kit.box('matte', FASCIA, -d, L + d, y - 0.2, y + 0.06, d - 0.06, d + 0.03);
}

// ---------------------------------------------------------------- A: showroom a cuneo (D7)
function aFront(kit, bd, ctx) {
  const sc = ctx.scene, G = [], r = mulberry(7101), E = framesOf(D7), H = 3.0, CH = 3.95;
  extrude(kit, D7, 0, 0.12, 'matte', '#c9b8a2');                    // pavimento in gres effetto legno
  extrude(kit, D7, H, CH, 'matte', '#eceae5');                      // solaio: sotto è il controsoffitto, sopra la terrazza
  extrude(kit, D7, CH, CH + 0.04, 'pavers', '#b9a596');             // piastrelle della terrazza
  { const e = E[0]; kit.base = e.M; kit.box('plaster', '#efeee9', 0, e.L, 0, H, -0.25, 0); } // parete di fondo (muro della palazzina)
  for (const e of E) {
    if (e.i === 0) continue; // il lato verso la palazzina
    kit.base = e.M; const L = e.L;
    // canopy grigio chiaro che gira su tutti i lati, coi faretti sotto
    kit.box('matte', CANOPY, -0.3, L + 0.3, H, CH, -0.05, 1.1); kit.box('matte', '#c4c7c8', -0.3, L + 0.3, H - 0.02, H, 0, 1.1);
    for (let x = 0.8; x < L - 0.4; x += 1.7) kit.box('led', '#fff6dc', x - 0.07, x + 0.07, H - 0.03, H - 0.02, 0.5, 0.64);
    // parapetto bianco della terrazza con la copertina
    kit.box('plaster', WHITE, -0.3, L + 0.3, CH, CH + 0.6, -0.25, -0.05); kit.box('matte', '#c9c7c2', -0.33, L + 0.33, CH + 0.6, CH + 0.66, -0.28, -0.02);
    // vetrine a tutta altezza: telai scuri sottili, traverso alto, zoccolo
    const x0 = e.i === 1 ? 0.15 : 0.35, x1 = L - (e.i === 1 ? 0.15 : 0.35);
    pane(G, e.M, x0, x1, 0.15, H - 0.05, -0.05);
    kit.box('matte', '#3a3f45', x0, x1, 0, 0.15, -0.08, 0.02); kit.box('matte', '#3a3f45', x0, x1, H - 0.08, H, -0.08, 0.02); kit.box('matte', '#3a3f45', x0, x1, 2.45, 2.5, -0.07, -0.03);
    const n = Math.max(1, Math.round((x1 - x0) / 1.7)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('matte', '#3a3f45', x - 0.035, x + 0.035, 0, H, -0.08, -0.02); }
    for (const x of e.i === 2 ? [0.18, 6.9, 13.55, L - 0.18] : e.i === 3 ? [0.18, L - 0.18] : []) kit.box('matte', '#c9cbcc', x - 0.18, x + 0.18, 0, H, -0.1, 0.12); // pilastri grigio chiaro
    if (e.i === 2) { // fronte su via Marconi
      const xd = 10.15;
      kit.box('dark', '#1c2024', xd - 0.95, xd + 0.95, 0.12, 2.45, -0.09, -0.07);       // porta a due ante
      for (const x of [xd - 0.95, xd, xd + 0.95]) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, 0.12, 2.45, -0.07, -0.02);
      for (const sx of [-1, 1]) kit.box('metal', '#c4c8cc', xd + sx * 0.12 - 0.015, xd + sx * 0.12 + 0.015, 0.8, 1.7, -0.02, 0.03);
      decal(sc, e.M, xd, 3.47, 1.115, 10.4, 0.9, insegna('ng_fascia_a'));
      decal(sc, e.M, 3.3, 1.55, -0.02, 0.8, 1.12, insegna('ng_poster_bagno')); decal(sc, e.M, 16.6, 1.55, -0.02, 0.8, 1.12, insegna('ng_poster_stufe'));
      for (const x of [5.1, 15.2]) kit.box('matte', '#f2f0ea', x - 0.25, x + 0.25, 2.6, 2.8, -0.04, -0.03); // orari adesivi
      // fioriere sulla terrazza con gli arbusti
      for (let x = 1.0; x < L - 0.8; x += 1.35) { kit.box('matte', '#6a6e72', x - 0.5, x + 0.5, CH + 0.04, CH + 0.5, -0.9, -0.35); bush(kit, r, x, CH + 0.75, -0.62, 0.32 + r() * 0.12); }
    }
    if (e.i === 3) { // testata est verso la palazzina rosa: ingresso, fascia piccola, fioriere in pietra
      kit.box('dark', '#1c2024', 7.1, 8.7, 0.12, 2.45, -0.09, -0.07);
      for (const x of [7.1, 7.9, 8.7]) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, 0.12, 2.45, -0.07, -0.02);
      decal(sc, e.M, 8.3, 3.47, 1.115, 5.2, 0.9, insegna('ng_fascia_a_est'));
      for (const [a, b] of [[0.5, 3.0], [3.4, 5.9]]) { // fioriere rivestite in pietra a spacco con la ghiaia bianca
        kit.box('pebble', '#5f6266', a, b, 0, 0.62, 0.35, 1.25); kit.box('matte', '#d9d8d2', a + 0.06, b - 0.06, 0.62, 0.66, 0.41, 1.19);
        bush(kit, r, (a + b) / 2, 0.85, 0.8, 0.3, ['#5a7a3a', '#6b8a44']); }
    }
  }
  // dentro: i bagni d'esposizione lungo la parete di fondo, la stufa, il banco, i campionari di piastrelle, i binari dei faretti
  { const F = E[2]; kit.base = F.M; const Y = 0.12;
    const bay = (x, z, wall, mirror) => { // nicchia d'esposizione: parete rivestita, mobile sospeso, lavabo, specchio, sanitari
      kit.box('matte', wall, x - 1.5, x + 1.5, Y, 2.75, z - 0.12, z); kit.box('matte', '#f4f4f2', x - 1.55, x - 1.45, Y, 2.75, z, z + 1.5); kit.box('matte', '#f4f4f2', x + 1.45, x + 1.55, Y, 2.75, z, z + 1.5);
      kit.box('matte', '#7a5a40', x - 0.85, x + 0.35, 0.45, 0.95, z, z + 0.5); kit.box('matte', '#fbfbf9', x - 0.85, x + 0.35, 0.95, 1.0, z, z + 0.52);
      kit.box('matte', '#ffffff', x - 0.5, x, 1.0, 1.12, z + 0.08, z + 0.42); kit.box('metal', '#c9ccce', x - 0.27, x - 0.23, 1.0, 1.28, z + 0.04, z + 0.12);
      if (mirror === 'round') { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28); g.rotateX(Math.PI / 2); geo(kit, 'led', g, '#f6f1e2', x - 0.25, 1.75, z + 0.02); const m = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 28); m.rotateX(Math.PI / 2); geo(kit, 'metal', m, '#d8e2e6', x - 0.25, 1.75, z + 0.03); }
      else { kit.box('led', '#f6f1e2', x - 0.9, x + 0.4, 1.3, 2.15, z, z + 0.02); kit.box('metal', '#d8e2e6', x - 0.85, x + 0.35, 1.35, 2.1, z + 0.02, z + 0.04); }
      kit.box('matte', '#ffffff', x + 0.65, x + 1.0, Y, 0.52, z, z + 0.55); kit.box('matte', '#ffffff', x + 0.62, x + 1.03, 0.52, 0.85, z, z + 0.12); // vaso sospeso
      kit.box('matte', '#ffffff', x + 1.1, x + 1.4, Y, 0.45, z, z + 0.5);                                                             // bidet
      kit.box('matte', '#b9a07a', x - 1.4, x - 1.0, Y, 0.35, z + 0.2, z + 0.6);                                                       // cesto
    };
    bay(6.8, -8.9, '#9a9c9e', 'round'); bay(10.4, -6.7, '#6e7a44', 'rect'); bay(14.0, -4.5, '#d9cbb4', 'rect');
    pane(G, F.M, 12.6, 13.8, Y, 2.2, -4.0); kit.box('metal', '#c9ccce', 13.75, 13.8, Y, 2.2, -4.5, -3.95); // box doccia
    // stufa a pellet in esposizione e il banco con il computer
    kit.box('dark', '#232527', 3.9, 4.6, Y, 1.15, -4.4, -3.8); kit.box('matte', '#f08a28', 4.05, 4.45, 0.45, 0.8, -3.81, -3.79); kit.box('metal', '#8a8e92', 4.18, 4.32, 1.15, 2.95, -4.18, -4.04);
    kit.box('matte', '#e9e6df', 2.2, 4.0, Y, 1.05, -2.5, -1.8); kit.box('dark', '#26292c', 2.9, 3.4, 1.05, 1.4, -2.3, -2.26);
    for (let k = 0; k < 7; k++) { const x = 15.8 + k * 0.55, c = ['#d9d2c4', '#8f8a84', '#c8b89a', '#5f5a55', '#e8e4dc', '#a88a6a', '#7a8088'][k]; kit.box('matte', c, x, x + 0.48, 0.3, 1.9, -1.0 + k * 0.02, -0.96 + k * 0.02); } // campionari
    kit.box('dark', '#3a3d40', 15.7, 19.7, Y, 0.3, -1.1, -0.85);
    for (const z of [-1.5, -4.5]) { const xa = 0.6 * -z + 0.6, xb = 18.5 + z * 0.9; kit.box('dark', '#2a2c2e', xa, xb, 2.95, 2.98, z - 0.03, z + 0.03); for (let x = xa + 0.5; x < xb - 0.3; x += 1.6) kit.box('dark', '#2a2c2e', x - 0.05, x + 0.05, 2.75, 2.95, z - 0.05, z + 0.05); }
  }
  // terrazza: pergolato in ferro scuro nella parte profonda, tavolo e sedie, vasi, condizionatori
  { const F = E[2]; kit.base = F.M; const y0 = CH + 0.04, P = '#3a3632';
    for (const x of [4.2, 7.0, 9.8]) for (const z of [-1.3, -5.6]) kit.box('metal', P, x - 0.05, x + 0.05, y0, y0 + 2.45, z - 0.05, z + 0.05);
    for (const z of [-1.3, -5.6]) kit.box('metal', P, 4.0, 10.0, y0 + 2.35, y0 + 2.5, z - 0.06, z + 0.06);
    for (let x = 4.2; x <= 9.9; x += 0.45) kit.box('metal', P, x - 0.03, x + 0.03, y0 + 2.5, y0 + 2.58, -5.8, -1.1);
    for (let i = 0; i < 18; i++) bush(kit, r, 4.2 + r() * 5.6, y0 + 2.55, -1.2 - r() * 4.5, 0.25, ['#5a7a34', '#6e8e40']); // vite americana sul pergolato
    kit.box('matte', '#f2f2ee', 6.0, 7.6, y0 + 0.72, y0 + 0.76, -4.0, -3.0); kit.box('metal', '#9aa0a5', 6.75, 6.85, y0, y0 + 0.72, -3.55, -3.45);
    for (const [x, z] of [[5.6, -3.5], [8.0, -3.5], [6.8, -2.6]]) { kit.box('matte', '#ecebe6', x - 0.22, x + 0.22, y0 + 0.42, y0 + 0.46, z - 0.22, z + 0.22); kit.box('matte', '#ecebe6', x - 0.22, x + 0.22, y0 + 0.46, y0 + 0.9, z - 0.22, z - 0.18); }
    for (const [x, z] of [[11.5, -3.6], [13.0, -2.6], [2.8, -2.2]]) { kit.box('matte', '#b56a42', x - 0.25, x + 0.25, y0, y0 + 0.45, z - 0.25, z + 0.25); bush(kit, r, x, y0 + 0.75, z, 0.35); }
    for (const x of [15.5, 16.6]) kit.box('matte', '#e9eaeb', x - 0.42, x + 0.42, y0, y0 + 0.62, -2.1, -1.8);
  }
  I(kit); flushGlass(sc, G);
  bd.h = CH + 0.7; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- A: palazzina col tetto a padiglione (D10)
function aMain(kit, bd, ctx) {
  const sc = ctx.scene, r = mulberry(7102), E = framesOf(D10), GH = 3.95, H = 7.2, PITCH = 0.3, EV = 1.0, RY = H + 0.1;
  const roofY = (d) => RY + (EV + d) * PITCH; // quota della falda a d metri dentro il muro
  for (const e of E) {
    kit.base = e.M; const L = e.L, y0 = e.i === 2 ? GH : e.i === 0 ? 3.8 : 0; // a nord lo showroom, a sud il corpo basso
    kit.box('plaster', WHITE, 0, L, y0, H, -0.25, 0);
    if (y0 === 0) kit.box('matte', '#b9b7b1', -0.02, L + 0.02, 0, 0.3, 0, 0.03);
    kit.box('matte', BAND, -0.02, L + 0.02, GH - 0.1, GH + 0.08, 0, 0.12);           // marcapiano
    eave(kit, L, H, EV);
    downpipe(kit, 0.15, H); downpipe(kit, L - 0.15, H);
  }
  { const e = E[1]; kit.base = e.M; const L = e.L; // ovest su via Pascoli (x da nord)
    kit.box('glass', '#34404a', 0.25, 2.9, 0.15, 3.0, 0, 0.04); for (const x of [0.25, 1.55, 2.9]) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, 0, 3.0, 0, 0.07); // vetrina d'angolo
    kit.box('matte', CANOPY, -0.05, 3.1, 3.0, GH - 0.1, 0, 0.6);
    shutterDoor(kit, 3.3, 5.7, 2.9); shutterDoor(kit, 5.9, 8.3, 2.9);
    darkDoor(kit, 9.2, 1.1, 2.3, '#5a3a26'); kit.box('matte', '#d8d4cc', 8.5, 9.9, 0, 0.12, 0, 0.6);              // portoncino con la soglia
    kit.box('matte', '#6a4030', 8.3, 10.1, 2.62, 2.76, 0, 1.05); kit.box('matte', '#5a3626', 8.3, 10.1, 2.5, 2.62, 0.95, 1.05); // pensilina piana in legno
    kit.box('matte', '#3a3f45', 10.5, 13.6, 0.1, 2.75, 0, 0.05); kit.box('glass', '#34404a', 10.6, 13.5, 0.2, 2.65, 0.05, 0.06);
    for (const x of [11.6, 12.5]) kit.box('matte', '#3a3f45', x - 0.03, x + 0.03, 0.1, 2.75, 0.05, 0.08);
    kit.box('matte', '#f6f6f3', 10.2, 14.6, 2.85, 3.45, 0, 0.1); decal(sc, e.M, 12.4, 3.15, 0.105, 4.3, 0.5, insegna('ng_caminetti'));
    shutterDoor(kit, 13.9, L - 0.35, 2.9);
    for (const [x, d] of [[1.7, 0.45], [4.6, 0.8], [7.5, 0.3], [10.4, 0.6], [13.3, 1.0]]) rollWin(kit, x, GH + 0.85, 1.2, 1.45, d);
    for (const x of [6.0, 10.5]) { kit.box('matte', '#8a6a4a', x - 0.3, x + 0.3, 0, 0.55, 0.3, 0.9); bush(kit, r, x, 0.9, 0.6, 0.35); }   // vasi
    kit.box('matte', '#f2f2ee', 8.75, 8.95, 1.1, 1.5, 0.06, 0.1);                       // campanelli
  }
  { const e = E[2]; kit.base = e.M; // nord: sopra la terrazza, portefinestre
    for (const [x, d] of [[2.4, 0.35], [5.6, 1.0], [8.8, 0.5], [12.0, 0.2], [15.4, 0.7]]) rollWin(kit, x, GH + 0.12, 1.0, 2.3, d, { door: true });
    for (const x of [4.0, 10.4]) { kit.box('matte', '#ecedee', x - 0.4, x + 0.4, GH + 2.55, GH + 2.75, 0, 0.2); } // lampade
  }
  { const e = E[0]; kit.base = e.M; for (const [x, d] of [[2.4, 0.6], [6.4, 0.2], [10.4, 1.0], [14.4, 0.4]]) rollWin(kit, x, 4.75, 1.2, 1.4, d); } // sud
  { const e = E[3]; kit.base = e.M; for (const [x, d] of [[3.5, 0.5], [8, 1.0], [12.5, 0.3]]) rollWin(kit, x, 4.75, 1.2, 1.4, d); }           // est, verso il capannone
  I(kit);
  hipRoof(kit, 'roof', TILE_ROOF, obb(D10.map(W)), RY, { eave: EV, pitch: PITCH });
  // abbaini e comignoli
  const dormer = (F, x) => { kit.base = F.M; const z0 = -0.7, z1 = -2.6;
    kit.box('plaster', WHITE, x - 0.6, x + 0.6, roofY(0.7) - 0.25, roofY(0.7) + 0.95, z1, z0);
    kit.box('glass', '#2a343c', x - 0.38, x + 0.38, roofY(0.7) + 0.12, roofY(0.7) + 0.72, z0, z0 + 0.02); kit.box('matte', '#e6e4de', x - 0.03, x + 0.03, roofY(0.7) + 0.12, roofY(0.7) + 0.72, z0 + 0.02, z0 + 0.04);
    kit.box('slats', BROWN, x - 0.38, x + 0.38, roofY(0.7) + 0.5, roofY(0.7) + 0.72, z0 + 0.02, z0 + 0.05);
    kit.box('matte', FASCIA, x - 0.72, x + 0.72, roofY(0.7) + 0.95, roofY(0.7) + 1.05, z1 - 0.1, z0 + 0.15); };
  for (const x of [4.2, 9.0, 13.8]) dormer(E[2], x);
  for (const x of [5.0, 10.8]) dormer(E[1], x);
  kit.base = E[2].M;
  for (const [x, d] of [[3.0, 3.6], [7.6, 5.6], [12.4, 3.2], [15.6, 5.2], [10.0, 7.0]]) {
    const top = roofY(d) + 1.15; kit.box('plaster', '#ecebe6', x - 0.3, x + 0.3, roofY(d) - 0.4, top, -d - 0.3, -d + 0.3);
    kit.box('matte', FASCIA, x - 0.4, x + 0.4, top, top + 0.07, -d - 0.4, -d + 0.4); kit.box('matte', '#ecebe6', x - 0.12, x + 0.12, top + 0.07, top + 0.3, -d - 0.12, -d + 0.12);
    kit.box('matte', FASCIA, x - 0.24, x + 0.24, top + 0.3, top + 0.36, -d - 0.24, -d + 0.24);
  }
  kit.box('metal', '#9aa0a5', 8.98, 9.02, roofY(7.5), roofY(7.5) + 2.2, -7.52, -7.48); for (const y of [1.4, 1.8, 2.1]) kit.box('metal', '#9aa0a5', 8.5, 9.5, roofY(7.5) + y, roofY(7.5) + y + 0.03, -7.51, -7.49); // antenna
  I(kit);
  bd.h = roofY(7.8) + 0.5; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- A: corpo basso a sud (D5) col pergolato di vite e il fotovoltaico
function aSouth(kit, bd, ctx) {
  const sc = ctx.scene, r = mulberry(7103), E = framesOf(D5), H = 3.8;
  extrude(kit, D5, H - 0.25, H - 0.05, 'matte', '#bdb9b1');
  for (const e of E) {
    if (e.i === 2) continue; // contro la palazzina
    kit.base = e.M; const L = e.L;
    kit.box('plaster', WHITE, 0, L, 0, H, -0.25, 0); kit.box('matte', '#b9b7b1', -0.02, L + 0.02, 0, 0.3, 0, 0.03);
    kit.box('matte', '#d9d8d3', -0.08, L + 0.08, H - 0.05, H + 0.12, -0.3, 0.1);       // copertina
    kit.box('matte', '#c9c7c2', -0.06, L + 0.06, H - 0.35, H - 0.3, 0, 0.04);          // filo sotto la copertina
  }
  { const e = E[1]; kit.base = e.M; const L = e.L; // ovest su via Pascoli (x da nord)
    downpipe(kit, 0.4, H);
    kit.box('metal', '#b9bdbf', 1.0, 1.9, 0, 1.6, 0, 0.35); kit.box('metal', '#a4a8ab', 1.45, 1.47, 0.1, 1.5, 0.35, 0.36); kit.box('dark', '#2a2c2e', 1.3, 1.36, 0.8, 0.95, 0.35, 0.38); // armadio elettrico
    kit.box('matte', '#2a5aa8', 2.2, 2.45, 1.7, 1.95, 0.01, 0.02); kit.box('matte', '#c62828', 4.6, 4.85, 1.7, 1.95, 0.01, 0.02); // targhette
    // traliccio in tondino sulla facciata e pergolato sopra la copertina, con la vite
    for (let x = 2.8; x < 11.2; x += 1.4) kit.box('metal', '#6f7377', x - 0.012, x + 0.012, 0.4, H + 1.9, 0.08, 0.1);
    for (const y of [1.2, 2.2, 3.2]) kit.box('metal', '#6f7377', 2.7, 11.1, y - 0.012, y + 0.012, 0.08, 0.1);
    for (let x = 2.8; x < 11.2; x += 1.4) kit.box('metal', '#6f7377', x - 0.02, x + 0.02, H, H + 1.9, -2.2, -2.15);
    for (const z of [0.09, -2.17]) kit.box('metal', '#6f7377', 2.7, 11.1, H + 1.85, H + 1.9, z - 0.02, z + 0.02);
    for (let x = 2.8; x < 11.2; x += 0.7) kit.box('metal', '#6f7377', x - 0.012, x + 0.012, H + 1.86, H + 1.88, -2.2, 0.1);
    for (const x of [4.0, 7.6, 9.9]) { kit.box('matte', '#6a4a30', x - 0.05, x + 0.05, 0, H + 1.6, 0.12, 0.2); for (let k = 0; k < 6; k++) bush(kit, r, x + (r() - 0.5) * 1.2, 0.9 + k * 0.55, 0.3, 0.2, ['#5e8a3a', '#7a9a44']); } // tralci
    for (let i = 0; i < 34; i++) bush(kit, r, 2.8 + r() * 8.3, H + 1.7 + r() * 0.4, -2.1 + r() * 2.2, 0.32, ['#5e8a3a', '#6e9a44', '#4e7a34']);       // chioma sul pergolato
    for (let i = 0; i < 8; i++) bush(kit, r, 2.8 + r() * 8.3, H + 0.9 + r() * 0.8, 0.2, 0.25, ['#5e8a3a', '#6e9a44']);                                 // tralci che ricadono
    kit.box('matte', '#8a6a4a', 2.6, 11.3, 0, 0.4, 0.1, 0.55); for (let x = 3; x < 11.2; x += 0.9) bush(kit, r, x, 0.6, 0.32, 0.25);              // fioriera lunga
    kit.box('matte', '#3a3f45', 11.8, 13.8, 0.05, 2.75, 0, 0.05); kit.box('glass', '#34404a', 11.9, 13.7, 0.15, 2.65, 0.05, 0.06); kit.box('matte', '#3a3f45', 12.75, 12.85, 0.05, 2.75, 0.05, 0.08); // porta-vetrina
    kit.box('matte', '#4a3a2c', 11.0, 11.6, 0.05, 1.9, 0.05, 0.35); kit.box('matte', '#efe8d8', 11.08, 11.52, 0.4, 1.8, 0.35, 0.36);         // bacheca
  }
  { const e = E[0]; kit.base = e.M; const L = e.L; // sud: vetrine dell'esposizione di porte e finestre
    kit.box('glass', '#34404a', 1.0, L - 3.0, 0.2, 2.9, 0, 0.04); for (let x = 1.0; x <= L - 2.9; x += (L - 4) / 5) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, 0.15, 2.95, 0, 0.07);
    kit.box('matte', '#f4f4f2', 0.8, L - 2.8, 3.0, 3.5, 0, 0.12); decal(sc, e.M, (L - 2) / 2, 3.25, 0.125, 6.0, 0.62, insegna('ng_esposizione'));
    darkDoor(kit, L - 1.6, 1.0, 2.3);
  }
  { const e = E[3]; kit.base = e.M; shutterDoor(kit, 4.5, 8.5, 3.0); }
  { const e = E[0]; kit.base = e.M; // pannelli fotovoltaici sul tetto, verso sud
    for (const z of [-3.0, -6.0, -9.0]) for (let x = 1.6; x < e.L - 2; x += 1.75) {
      const g = new THREE.BoxGeometry(1.65, 0.04, 1.0); g.rotateX(-0.3); geo(kit, 'glass', g, '#1e2a44', x + 0.82, H + 0.45, z);
      kit.box('metal', '#9aa0a5', x + 0.1, x + 0.16, H - 0.05, H + 0.45, z - 0.45, z - 0.4); }
  }
  I(kit);
  bd.h = H + 2; if (bd.collider) bd.collider.height = H + 0.2;
}

// ---------------------------------------------------------------- B: palazzina rosa
function bBuild(kit, bd, ctx) {
  const sc = ctx.scene, G = [], r = mulberry(7201), E = framesOf(B_MAIN), GH = 3.85, H = 6.7, FL = 0.45;
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    if (e.i === 0) { // fronte: muro solo attorno alle vetrine, dentro i negozi
      for (const [a, b] of [[0, 0.45], [3.7, 4.2], [7.8, 8.3], [L - 0.45, L]]) kit.box('plaster', WHITE, a, b, 0, GH, -0.25, 0);
      kit.box('plaster', WHITE, 0, L, 3.2, GH, -0.25, 0); kit.box('plaster', WHITE, 0, L, 0, FL, -0.25, 0);
      kit.box('plaster', '#f2efe9', 0.3, L - 0.3, FL, 3.3, -4.3, -4.1); kit.box('matte', '#f4f3ef', 0.3, L - 0.3, 3.2, 3.35, -4.3, -0.2);
      for (const x of [3.95, 8.05]) kit.box('plaster', '#f2efe9', x - 0.1, x + 0.1, FL, 3.3, -4.3, -0.25);
      for (const x of [1.5, 6.0, 10.4]) kit.box('led', '#fff6dc', x - 0.5, x + 0.5, 3.18, 3.2, -2.4, -2.2);
    } else kit.box('plaster', WHITE, 0, L, 0, GH, -0.25, 0);
    kit.box('plaster', B_PINK, 0, L, GH, H, -0.25, 0);
    kit.box('matte', '#c9c6be', -0.02, L + 0.02, 0, 0.35, 0, 0.03);
    eave(kit, L, H, 0.8);
  }
  // fronte (x da est): gradinata, quattro lesene, tre vetrine, fascia a sbalzo con l'angolo tondo, la ringhierina al centro
  { const e = E[0]; kit.base = e.M; const L = e.L;
    for (let k = 0; k < 3; k++) kit.box('matte', GRANITE, 0.1, L - 0.1, 0, FL - k * 0.15, 0, 1.3 - k * 0.4);                 // gradini
    for (let k = 0; k < 3; k++) kit.box('matte', '#4a4e52', 0.1, L - 0.1, FL - k * 0.15 - 0.02, FL - k * 0.15, 1.3 - k * 0.4 - 0.03, 1.3 - k * 0.4);
    for (const x of [0.45, L - 0.45]) { kit.box('metal', STEEL, x - 0.025, x + 0.025, 0.05, 1.05, 1.15, 1.2); kit.box('metal', STEEL, x - 0.025, x + 0.025, FL, FL + 0.95, 0.1, 0.15); // corrimano
      const g = new THREE.BoxGeometry(0.05, 0.05, 1.15); g.rotateX(Math.atan2(FL - 0.1, 1.1)); geo(kit, 'metal', g, STEEL, x, 1.0 + FL * 0.5, 0.65); }
    for (const x of [0.2, 3.95, 8.05, L - 0.2]) kit.box('plaster', '#f6f5f2', x - 0.2, x + 0.2, FL, GH, 0, 0.14);          // lesene
    const shop = (x0, x1) => { pane(G, e.M, x0, x1, FL + 0.15, 3.2, -0.08); kit.box('matte', '#3a3f45', x0, x1, FL, FL + 0.15, -0.1, -0.04); kit.box('matte', '#3a3f45', x0, x1, 3.15, 3.25, -0.1, -0.04); kit.box('matte', '#3a3f45', (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, FL, 3.2, -0.1, -0.05); };
    shop(0.45, 3.7); shop(8.3, L - 0.45);
    // ingresso del negozio di tende: porta a due ante fra due fiancate, fascia viola
    pane(G, e.M, 4.2, 7.8, FL + 0.1, 2.75, -0.08);
    for (const x of [4.2, 5.35, 6.0, 6.65, 7.8]) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, FL, 2.8, -0.1, -0.03);
    kit.box('matte', '#3a3f45', 4.2, 7.8, 2.75, 2.82, -0.1, -0.03);
    kit.box('matte', '#5a2252', 4.15, 7.85, 2.82, 3.3, -0.05, 0.08); decal(sc, e.M, 6.0, 3.06, 0.085, 3.6, 0.41, insegna('ng_casastile'));
    decal(sc, e.M, 10.0, 1.75, -0.07, 2.4, 1.2, insegna('ng_vetro_sconti'));
    // dentro: tendaggi, rotoli di tessuto, manichino, mensole
    kit.box('matte', '#efe9e2', 0.3, L - 0.3, FL - 0.02, FL + 0.02, -4.2, -0.2);
    for (let k = 0; k < 6; k++) { const x = 0.8 + k * 0.45; kit.box('matte', ['#c9a0b8', '#e8ddc8', '#8a6a9a', '#d8c0a0', '#a8b8c8', '#f2ece0'][k], x, x + 0.4, FL + 0.6, 2.9, -2.2, -2.15); }
    for (let k = 0; k < 8; k++) { const g = new THREE.CylinderGeometry(0.1, 0.1, 1.3, 10); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, ['#7a3270', '#d8c8b0', '#4a6a8a', '#c87a5a'][k % 4], 9.8, FL + 0.3 + (k % 4) * 0.22, -1.5 - Math.floor(k / 4) * 0.25); }
    kit.box('matte', '#efe8e0', 5.85, 6.15, FL, FL + 1.7, -2.0, -1.8); const g = new THREE.SphereGeometry(0.12, 10, 8); geo(kit, 'matte', g, '#efe8e0', 6.0, FL + 1.85, -1.9); // manichino
    // fascia a sbalzo: parapetto pieno bianco del balcone lungo, angolo tondo verso est, ringhierina al centro
    kit.box('plaster', '#f4f3ef', 0, L + 0.2, GH - 0.05, GH + 0.85, 0, 1.0); kit.box('matte', '#e2e0da', 0, L + 0.2, GH - 0.1, GH - 0.05, 0, 1.0);
    { const c = new THREE.CylinderGeometry(1.0, 1.0, 0.9, 24, 1, false, Math.PI * 1.5, Math.PI / 2); geo(kit, 'plaster', c, '#f4f3ef', 0, GH + 0.4, 0); }
    for (let x = 5.0; x <= 7.0; x += 0.11) kit.box('dark', '#2a2c2e', x - 0.012, x + 0.012, GH + 0.85, GH + 1.7, 0.85, 0.88);
    kit.box('dark', '#2a2c2e', 4.95, 7.05, GH + 1.66, GH + 1.72, 0.82, 0.92);
    for (const x of [5.0, 7.0]) for (const s of [0.3, 0.6]) { const g = new THREE.TorusGeometry(0.1, 0.012, 4, 10); geo(kit, 'dark', g, '#2a2c2e', x + (x < 6 ? s : -s), GH + 1.25, 0.86); } // riccioli
    for (let x = 1.0; x < L - 0.5; x += 1.9) { kit.box('matte', '#b56a42', x - 0.2, x + 0.2, GH + 0.85, GH + 1.15, 0.35, 0.75); bush(kit, r, x, GH + 1.35, 0.55, 0.22, ['#5a7a3a', '#d84a6a', '#6a8a44']); } // vasi di gerani
    for (const [x, w, d] of [[1.4, 0.8, 0.4], [4.4, 1.1, 0.0], [7.6, 1.1, 1.0], [10.4, 1.1, 0.5]]) greyWin(kit, x, GH + 1.1, w, 1.4, d);
    // scivolo a est della gradinata col muretto in pietra a spacco e il corrimano
    { const g = new THREE.BoxGeometry(3.8, 0.08, 1.15); g.rotateZ(Math.atan2(FL, 3.8)); geo(kit, 'matte', g, '#8f9296', -2.05, FL * 0.5, 0.75); }
    kit.box('pebble', '#5f6266', -4.0, -0.1, 0, 0.75, 1.35, 1.6); kit.box('matte', '#c9c6be', -4.05, -0.05, 0.75, 0.8, 1.32, 1.63);
    for (const x of [-3.9, -2.0, -0.2]) { const y0 = FL * (x + 3.95) / 3.8; kit.box('metal', STEEL, x - 0.025, x + 0.025, y0, y0 + 1.0, 0.2, 0.25); }
    { const g = new THREE.BoxGeometry(3.8, 0.05, 0.05); g.rotateZ(Math.atan2(FL, 3.8)); geo(kit, 'metal', g, STEEL, -2.05, 1.0 + FL * 0.5, 0.225); }
    // condizionatore e campanelli
    kit.box('matte', '#e9eaeb', 2.8, 3.5, GH + 1.6, GH + 2.15, 0, 0.25);
    kit.box('metal', '#c6cacd', 7.95, 8.15, 1.25, 1.65, 0.14, 0.17);
  }
  { const e = E[3]; kit.base = e.M; const L = e.L; // ovest (x dal retro verso il fronte)
    greyWin(kit, 8.5, 1.1, 1.2, 1.3, 1.0); darkDoor(kit, 5.2, 1.0, 2.3); kit.box('matte', GRANITE, 4.5, 5.9, 0, 0.3, 0, 0.6);
    for (const [x, d] of [[5.2, 0.4], [9.0, 0.0]]) greyWin(kit, x, GH + 1.1, 1.2, 1.4, d);
    // balconcino d'angolo verso il fronte con la ringhiera scura
    kit.box('plaster', '#f4f3ef', 0, 2.8, GH - 0.05, GH + 0.15, 0, 1.1);
    for (let x = 0.05; x < 2.8; x += 0.11) kit.box('dark', '#2a2c2e', x - 0.012, x + 0.012, GH + 0.15, GH + 1.1, 1.02, 1.05);
    for (let z = 0.05; z < 1.05; z += 0.11) kit.box('dark', '#2a2c2e', 2.77, 2.8, GH + 0.15, GH + 1.1, z - 0.012, z + 0.012);
    kit.box('dark', '#2a2c2e', 0, 2.8, GH + 1.06, GH + 1.12, 0, 1.1);
    greyWin(kit, 1.4, GH + 0.12, 0.9, 2.2, 0.3);
    downpipe(kit, L - 0.2, H);
  }
  { const e = E[2]; kit.base = e.M; for (const [x, d] of [[2.5, 0.6], [6.0, 1.0], [9.5, 0.3]]) greyWin(kit, x, GH + 1.1, 1.2, 1.4, d); } // retro
  { const e = E[1]; kit.base = e.M; for (const [x, d] of [[2.4, 0.2], [6.0, 0.7], [9.4, 0.5]]) greyWin(kit, x, GH + 1.1, 1.2, 1.4, d); downpipe(kit, e.L - 0.2, H); } // est
  I(kit);
  hipRoof(kit, 'roof', B_ROOF, obb(B_MAIN.map(W)), H + 0.1, { eave: 0.8, pitch: 0.32 });
  { const e = E[0]; kit.base = e.M; const y = H + 0.1 + (0.8 + 2.5) * 0.32; // comignolo e antenna
    kit.box('plaster', '#e4dcd4', 10.2, 10.8, y - 0.5, y + 1.2, -2.8, -2.2); kit.box('matte', '#4a4442', 10.1, 10.9, y + 1.2, y + 1.3, -2.9, -2.1);
    kit.box('metal', '#9aa0a5', 4.98, 5.02, y + 0.6, y + 2.6, -4.52, -4.48); for (const yy of [1.8, 2.2, 2.5]) kit.box('metal', '#9aa0a5', 4.5, 5.5, y + yy, y + yy + 0.03, -4.51, -4.49); }
  // ala bassa a est: bianca, tetto piano; verso il fronte la finestrella, la porta di servizio, lo scivolo col parapetto in pietra
  { const F = framesOf(B_WING); extrude(kit, B_WING, 3.35, 3.55, 'matte', '#c9c6be');
    for (const e of F) { if (e.L < 1 || e.i === 5) continue; kit.base = e.M; const L = e.L; // il lato 5 è contro la palazzina
      kit.box('plaster', WHITE, 0, L, 0, 3.55, -0.25, 0); kit.box('matte', '#d9d8d3', -0.08, L + 0.08, 3.5, 3.65, -0.3, 0.1); kit.box('matte', '#c9c6be', -0.02, L + 0.02, 0, 0.3, 0, 0.03); }
    { const e = F[0]; kit.base = e.M; greyWin(kit, 0.7, 1.3, 0.6, 0.9, 0.0); darkDoor(kit, 1.9, 0.9, 2.2, '#4a4e52'); kit.box('matte', GRANITE, 1.35, 2.45, 0, 0.15, 0, 0.5); }
    { const e = F[1]; kit.base = e.M; greyWin(kit, 2.0, 1.1, 1.2, 1.2, 0.5); darkDoor(kit, 4.6, 1.0, 2.25); kit.box('matte', '#e9eaeb', 5.6, 6.3, 0.2, 0.85, 0, 0.3); }
  }
  I(kit); flushGlass(sc, G);
  bd.h = H + 2.4; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- G: corpo basso bianco con le vetrine, dietro la palazzina rosa
function gBuild(kit, bd, ctx) {
  const sc = ctx.scene, E = framesOf(G_P), H = 4.4;
  extrude(kit, G_P, H - 0.25, H - 0.05, 'matte', '#bdb9b1');
  for (const e of E) {
    if (e.i === 2) continue; kit.base = e.M; const L = e.L;
    kit.box('plaster', WHITE, 0, L, 0, H, -0.25, 0); kit.box('matte', '#b9b7b1', -0.02, L + 0.02, 0, 0.3, 0, 0.03);
    kit.box('matte', '#f4f4f2', -0.1, L + 0.1, H - 0.9, H + 0.1, 0, 0.35); kit.box('matte', '#5a6068', -0.1, L + 0.1, H - 0.9, H - 0.82, 0.35, 0.37); // fascia col filo grigio
  }
  { const e = E[1]; kit.base = e.M; const L = e.L; // ovest: vetrine verso lo spazio fra le palazzine
    kit.box('glass', '#34404a', 0.6, L - 0.6, 0.25, 3.3, 0, 0.04);
    for (let x = 0.6; x <= L - 0.55; x += (L - 1.2) / 5) kit.box('matte', '#3a3f45', x - 0.04, x + 0.04, 0.2, 3.35, 0, 0.07);
    kit.box('matte', '#3a3f45', 0.6, L - 0.6, 2.6, 2.65, 0.04, 0.07);
    darkDoor(kit, L / 2, 1.6, 2.6); decal(sc, e.M, L / 2, H - 0.45, 0.375, 6.0, 0.62, insegna('ng_esposizione'));
    for (const x of [1.2, L - 1.2]) { kit.box('matte', '#6a6e72', x - 0.3, x + 0.3, 0, 0.6, 0.3, 0.9); bush(kit, mulberry(9), x, 0.95, 0.6, 0.35); }
  }
  { const e = E[3]; kit.base = e.M; shutterDoor(kit, 3.5, 7.5, 3.2); }
  I(kit); bd.h = H + 0.2; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- C: deposito basso col portone
function cBuild(kit, bd, ctx) {
  const E = framesOf(C_P), H = 2.9;
  extrude(kit, C_P, H - 0.2, H, 'matte', '#a9a7a2');
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    kit.box('plaster', '#ecebe6', 0, L, 0, H, -0.2, 0); kit.box('matte', '#c4c2bc', -0.05, L + 0.05, H - 0.05, H + 0.1, -0.25, 0.08);
    kit.box('matte', '#b9b7b1', -0.02, L + 0.02, 0, 0.25, 0, 0.03);
  }
  { const e = E[3]; kit.base = e.M; const L = e.L; // nord, verso il piazzale: portone sezionale bianco
    kit.box('metal', '#e9eaea', 1.0, L - 1.0, 0.02, 2.5, 0, 0.05); for (let y = 0.5; y < 2.5; y += 0.5) kit.box('dark', '#b4b6b6', 1.0, L - 1.0, y - 0.01, y + 0.01, 0.05, 0.06);
    kit.box('matte', '#8a8e92', 0.9, L - 0.9, 2.5, 2.6, 0, 0.08); kit.box('matte', '#ecedee', L / 2 - 0.15, L / 2 + 0.15, 2.65, 2.8, 0, 0.18); }
  { const e = E[2]; kit.base = e.M; greyWin(kit, 6.3, 1.2, 1.0, 0.8, 0.0); downpipe(kit, 0.2, H); }
  I(kit); bd.h = H + 0.1; if (bd.collider) bd.collider.height = bd.h;
}

export const NEGOZI_CUSTOM = { [A_FRONT_ID]: aFront, [A_MAIN_ID]: aMain, [A_SOUTH_ID]: aSouth, [B_ID]: bBuild, [G_ID]: gBuild, [C_ID]: cBuild };

// ---------------------------------------------------------------- piazzale, ciclabile, archetti, attraversamenti (via Marconi, lato sud-est)
// terna B0: x = s lungo via Marconi, z = distanza dall'asse verso sud-est
export function negoziLot(o, { local, at, facing, flat, stall }) {
  const { kit, col, scene, planeMesh, pole, W2 } = o, r = mulberry(7301);
  const B0 = local(0, 1, 0), CO = 8.0, P0 = CO - 1.45, P1 = CO + 1.3; // asse e bordi della ciclabile
  const RR = Math.atan2(at(0, 1, 0).q.ty, at(0, 1, 0).q.tx);
  const S0 = 230, S1 = 289.5;
  // aiuola fra strada e ciclabile, cordoli
  flat(S0, S1, 1, W2 + 0.15, P0, '#5f7a3a', 0.06);
  kit.base = B0;
  kit.box('matte', '#c9c6bf', S0, S1, 0, 0.13, W2, W2 + 0.15); kit.box('matte', '#c9c6bf', S0, S1, 0, 0.11, P0 - 0.12, P0);
  for (let s = S0 + 0.5; s < S1; s += 0.9) { const g = new THREE.ConeGeometry(0.09, 0.22 + r() * 0.15, 4); geo(kit, 'leaf', g, ['#6f8a46', '#7d9850'][(s * 3 | 0) % 2], s + r() * 0.5, 0.15, W2 + 0.5 + r() * (P0 - W2 - 1)); } // ciuffi d'erba alta
  // pista: asfalto più chiaro, righe bianche continue ai bordi, simbolo della bici
  flat(222, 296.5, 1, P0, P1, '#6e6c67', 0.075);
  flat(222, 296.5, 1, P0 + 0.08, P0 + 0.2, '#e9e8e2', 0.08); flat(222, 296.5, 1, P1 - 0.2, P1 - 0.08, '#e9e8e2', 0.08);
  for (const s of [241, 266]) { const m = planeMesh(1.0, 1.5, insegna('ng_bici'), true); m.matrix.copy(B0).multiply(new THREE.Matrix4().makeTranslation(s, 0.09, CO)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)); scene.add(m); }
  // attraversamenti ciclabili rossi con i quadrotti bianchi su via Pascoli e via Carducci
  for (const [a, b] of [[222.4, 229.6], [289.8, 296.4]]) {
    flat(a, b, 1, P0, P1, '#a8453a', 0.085);
    for (let s = a + 0.25; s < b - 0.2; s += 1.0) for (const z of [P0 + 0.25, P1 - 0.25]) kit.box('matte', '#ecebe5', s - 0.25, s + 0.25, 0.086, 0.09, z - 0.25, z + 0.25);
  }
  // isola in autobloccanti rossi a spina di pesce all'arrivo delle strisce pedonali, coi paletti
  const ZS = 235;
  kit.box('herring', '#a8584a', ZS - 1.8, ZS + 1.8, 0.0, 0.1, W2 + 0.15, P0 - 0.12);
  for (const s of [ZS - 1.6, ZS + 1.6]) { kit.box('dark', '#2a2c2e', s - 0.06, s + 0.06, 0, 0.95, W2 + 0.45, W2 + 0.57); kit.box('matte', '#f2f2ee', s - 0.065, s + 0.065, 0.75, 0.82, W2 + 0.44, W2 + 0.58); }
  // archetti parapedonali rossi con la banda bianca, sul cordolo fra pista e piazzale
  kit.box('matte', '#c9c6bf', 231, 288.5, 0, 0.14, P1, P1 + 0.22);
  for (let s = 232; s < 288; s += 2.05) {
    if (Math.abs(s - ZS) < 1.6) continue;
    kit.base = B0.clone().multiply(new THREE.Matrix4().makeTranslation(s, 0, P1 + 0.11));
    for (const x of [-0.72, 0.72]) kit.box('metal', '#c8202a', x - 0.03, x + 0.03, 0.14, 0.98, -0.03, 0.03);
    kit.box('metal', '#c8202a', -0.75, 0.75, 0.95, 1.01, -0.03, 0.03); kit.box('metal', '#c8202a', -0.72, 0.72, 0.5, 0.54, -0.025, 0.025);
    kit.box('matte', '#f4f4f0', -0.2, 0.2, 0.58, 0.88, -0.035, 0.035);                    // piastrina rifrangente
  }
  kit.base = B0;
  // piazzale asfaltato davanti ai negozi e marciapiede in masselli davanti allo showroom
  flat(222, 296.5, 1, P1 + 0.22, 19.4, '#6a6763', 0.065);
  flat(250, 272, 1, 19.4, 24.0, '#6a6763', 0.064);
  { const Mf = framesOf(D7)[2]; kit.base = Mf.M; // terna del fronte dello showroom
    kit.box('pavers', '#a89a8e', -0.4, Mf.L + 0.2, 0, 0.14, 0, 1.8); kit.box('matte', '#c9c6bf', -0.4, Mf.L + 0.2, 0, 0.15, 1.8, 1.95);
    for (const x of [2.0, 18.4]) { kit.box('matte', '#6a6e72', x - 0.4, x + 0.4, 0.14, 0.6, 0.6, 1.2); bush(kit, r, x, 0.95, 0.9, 0.35); }
    kit.box('dark', '#26292c', 12.6, 13.2, 0.14, 1.15, 0.9, 1.25); kit.box('matte', '#f2f0ea', 12.62, 13.18, 0.25, 1.05, 1.25, 1.26); // cavalletto
    I(kit); }
  kit.base = B0;
  for (let s = 232.5; s <= 250.5; s += 2.5) stall(s, 1, 12.0, 5.2);
  for (let s = 255; s <= 267.5; s += 2.5) stall(s, 1, 13.0, 5.4);
  const park = (s, off, c, t, rot = 0) => { const p = at(s, 1, off), m = makeCarModel(c, t), a = Math.atan2(p.q.rx, -p.q.ry) + rot; m.position.set(p.x, 0.065, -p.y); m.rotation.y = a; addStaticCar(m); col.addPolygon(boxPolyRot(p.x, -p.y, 0.95, 2.2, a), 1.4); };
  park(236.2, 14.6, '#3a3f46', 'hatchback'); park(243.8, 14.6, '#c9ccd0', 'sedan', Math.PI); park(248.8, 14.6, '#8a2a24', 'compact');
  park(261.2, 15.7, '#c3c6c9', 'hatchback', -0.12); park(266.2, 15.7, '#2b3a52', 'suv', -0.12);
  { const p = at(279, 1, 14.2), m = makeCarModel('#f4f4f2', 'minivan'), a = Math.atan2(p.q.tx, -p.q.ty); m.position.set(p.x, 0.065, -p.y); m.rotation.y = a; m.scale.set(1.08, 1.25, 1.35); addStaticCar(m); col.addPolygon(boxPolyRot(p.x, -p.y, 1.1, 2.9, a), 2.2); } // furgone davanti al deposito
  // palo a sbraccio col cartello luminoso dell'attraversamento, su tutti e due i lati
  for (const sd of [1, -1]) {
    const p = at(ZS + sd * 1.2, sd, W2 + 1.0); kit.base = new THREE.Matrix4().makeRotationY(RR + (sd < 0 ? Math.PI : 0)).setPosition(p.x, 0, -p.y); // z verso fuori dalla strada
    { const g = new THREE.CylinderGeometry(0.08, 0.12, 6.6, 10); g.translate(0, 3.3, 0); kit.add('metal', g, '#6d737a'); }
    kit.box('metal', '#6d737a', -0.05, 0.05, 6.35, 6.45, -3.4, 0);                                         // braccio sopra la carreggiata
    kit.box('dark', '#26292c', -0.48, 0.48, 5.3, 6.26, -3.25, -3.1); kit.box('metal', '#6d737a', -0.03, 0.03, 6.26, 6.35, -3.2, -3.15);
    kit.box('metal', '#7d838a', -0.25, 0.25, 6.45, 6.55, -2.4, -1.7); kit.box('led', '#fff6dc', -0.2, 0.2, 6.44, 6.45, -2.35, -1.75); // lampada sulle strisce
    for (const f of [-1, 1]) { const m = planeMesh(0.9, 0.9, insegna('ng_attraversamento')); m.matrix.copy(kit.base).multiply(new THREE.Matrix4().makeTranslation(0, 5.78, -3.175 + f * 0.08)).multiply(new THREE.Matrix4().makeRotationY(f > 0 ? 0 : Math.PI)); scene.add(m); }
    kit.box('matte', '#d8d8d4', -0.13, 0.13, 2.4, 2.7, 0.08, 0.12);                                          // pulsante
    col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 6.6);
  }
  kit.base = B0;
  // totem del negozio sull'angolo con via Pascoli
  { const p = at(229.6, 1, 16.6); kit.base = new THREE.Matrix4().makeRotationY(RR).setPosition(p.x, 0, -p.y);
    for (const x of [-0.42, 0.42]) kit.box('metal', '#8a8e92', x - 0.05, x + 0.05, 0, 3.4, -0.05, 0.05);
    kit.box('matte', '#6e241a', -0.4, 0.4, 0.9, 3.3, -0.08, 0.08);
    for (const f of [-1, 1]) { const m = planeMesh(0.76, 2.28, insegna('ng_totem')); m.matrix.copy(kit.base).multiply(new THREE.Matrix4().makeTranslation(0, 2.1, f * 0.085)).multiply(new THREE.Matrix4().makeRotationY(f < 0 ? Math.PI : 0)); scene.add(m); }
    col.addPolygon(boxPolyRot(p.x, -p.y, 0.5, 0.15, RR), 3.4); }
  // cartelli tondi blu della pista ciclopedonale all'inizio e alla fine degli archetti
  pole(...facing(231.2, 1, P1 + 0.35, false), ['cycle'], 2.1); pole(...facing(288.4, 1, P1 + 0.35, true), ['cycle'], 2.1);
  I(kit);
}
