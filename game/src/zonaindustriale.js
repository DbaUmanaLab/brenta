// Zona artigianale sul lato nord-ovest di via Marconi, di fronte al centro commerciale (rilievo Street View 2025, foto
// usate solo come riferimento visivo; insegne e nomi generici).
//  2 casa-ufficio (OSM 367672001): due piani intonacati bianchi un po' sporchi, tetto a padiglione in coppi, primo piano a
//    sbalzo sul fronte sud retto da quattro pilastrini rossi, vetrina e porta in alluminio sotto, nastro vetrato verdino
//    a sbalzo sul fianco est, pluviali bruni, condizionatore, comignolo.
//  3 capannone delle coperture (OSM 367672725): lamiera grigio scuro a doghe orizzontali, palazzina bianca in testa con
//    l'insegna, finestre a nastro, portoni sezionali.
//  4 capannone grande (OSM 367671370): pannelli grigi, fascia chiara in alto, portoni verso il piazzale, lucernari.
//  5-6 capannone lungo (OSM 367676237): pannelli bianchi a coste verticali coi giunti; testata sud a uffici su tre
//    livelli col nastro di finestre arretrato sotto il cornicione a sbalzo e il logo verde; in fondo il fai-da-te col
//    cassone nero e beige dell'insegna, i fari a sbraccio, la fascia rossa verticale, il blocco in facciata continua
//    vetrata, la palazzina con la scala in acciaio; lucernari e macchine sul tetto.
//  7 baracca in lamiera (OSM 367671770).
//  Lotti (industriaLot): muro grigio delle coperture col cancello rientrante e lo striscione, cartello verde su due pali,
//    piazzale con i bancali di coppi, le lamiere e le cataste di bancali, il muletto e il furgone; recinzioni in rete
//    zincata a pannelli sul cordolo, cancelletto con la cassetta, cancello scorrevole; piazzale del recupero rifiuti col
//    camion telonato, i fusti blu sui bancali, le cisterne in gabbia, il cassone scarrabile verde; cortile della ditta con
//    l'idrante e il cancello aperto; parcheggio del fai-da-te con gli stalli, i lampioni, le auto, i gazebo, i vasi, le
//    piante, i sacchi di terriccio, gli arredi da giardino e il ricovero dei carrelli.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot, mulberry } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { insegna } from './insegne.js';
import { extrude, decal } from './concessionaria.js';

export const CASA_ID = 367672001, ECO_ID = 367672725, BIG_ID = 367671370, LONG_ID = 367676237, SHACK_ID = 367671770, BRICO_ID = 367670510;

const P_CASA = [[769.0, 704.5], [754.5, 703.3], [752.9, 717.2], [767.1, 718.8]];
const P_ECO = [[753.0, 765.9], [755.8, 744.8], [748.3, 743.9], [745.5, 764.9]];
const P_BIG = [[728.2, 815.3], [736.1, 756.5], [700.5, 751.7], [692.6, 810.6]];
const P_LONG = [[757.9, 839.9], [757.1, 847.1], [779.5, 849.9], [792.5, 745.5], [766.2, 741.8], [752.9, 838.9]];
const P_SHACK = [[741.6, 827.0], [737.7, 826.4], [737.0, 834.1], [740.7, 834.8]];
// corpo a U che abbraccia la punta nord del capannone lungo: il fronte sud (13→0) è il fai-da-te sul parcheggio
const P_BRICO = [[784.4, 810.6], [779.5, 849.9], [757.1, 847.1], [757.9, 839.9], [738.2, 835.9], [736.0, 848.0], [806.4, 861.1], [808.0, 849.2],
  [854.9, 855.1], [859.7, 820.1], [830.1, 816.4], [829.0, 826.6], [811.8, 824.3], [813.4, 814.0]];
const P_GLB = [[813.4, 814.0], [821.6, 815.0], [820.5, 825.4], [811.8, 824.3]]; // blocco in facciata continua nella rientranza

const DIRTY = '#e2ded4', RIB = '#f0f0eb', PANEL = '#e4e4df', JOINT = '#a9a9a4', FRAME = '#3a3e42', GLASS = '#2c3843';
const STEEL = '#8f969a', GREY_SHED = '#5d6267', RED = '#c8282a';

// ---------------------------------------------------------------- utilità
const framesOf = (poly) => {
  const P = poly.map(W), n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
  return P.map((A, i) => { // normale esterna dal verso del poligono: vale anche per i corpi a U o col dente
    const B = P[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
    const N = ar > 0 ? [dz, -dx] : [-dz, dx];
    const F = facadeFrame(A, B, N), inv = F.M.clone().invert();
    const xOf = (px, py) => new THREE.Vector3(px, 0, -py).applyMatrix4(inv).x; // ascissa locale di un punto in dati
    return { ...F, L, N, i, xOf, A: poly[i], B: poly[(i + 1) % n] };
  });
};
// ascissa locale lungo un lato, misurata in metri da uno dei suoi estremi (in dati)
const fromEnd = (e, P0) => { const P1 = e.A[0] === P0[0] && e.A[1] === P0[1] ? e.B : e.A, x0 = e.xOf(...P0), x1 = e.xOf(...P1), s = Math.sign(x1 - x0); return (u) => x0 + s * u; };
const I = (kit) => { kit.base = new THREE.Matrix4(); };
const geo = (kit, mat, g, col, x, y, z) => { g.translate(x, y, z); kit.add(mat, g, col); };
const bulge = (poly, d) => { const n = poly.length, c = poly.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); return poly.map(([x, y]) => { const dx = x - c[0], dy = y - c[1], l = Math.hypot(dx, dy); return [x + dx / l * d * 1.41, y + dy / l * d * 1.41]; }); };
const lerpP = (A, B, u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];

// ---------------------------------------------------------------- pezzi di facciata (muro a z = 0, tutto davanti)
function win(kit, x, y, w, h, { col = FRAME, sill = '#cfcbc2', mull = 0, grate = false } = {}) {
  kit.box('glass', GLASS, x - w / 2, x + w / 2, y, y + h, 0, 0.03);
  for (const sx of [-1, 1]) kit.box('matte', col, x + sx * w / 2 - 0.05, x + sx * w / 2 + 0.05, y, y + h, 0, 0.08);
  kit.box('matte', col, x - w / 2, x + w / 2, y + h - 0.05, y + h, 0, 0.08); kit.box('matte', col, x - w / 2, x + w / 2, y, y + 0.05, 0, 0.08);
  for (let k = 1; k <= mull; k++) { const xx = x - w / 2 + k * w / (mull + 1); kit.box('matte', col, xx - 0.025, xx + 0.025, y, y + h, 0.02, 0.07); }
  if (sill) kit.box('matte', sill, x - w / 2 - 0.06, x + w / 2 + 0.06, y - 0.05, y, 0, 0.14);
  if (grate) for (let xx = x - w / 2 + 0.12; xx < x + w / 2; xx += 0.13) kit.box('metal', '#4a4e52', xx - 0.012, xx + 0.012, y, y + h, 0.09, 0.11);
}
function ribbon(kit, x0, x1, y, h, n, col = FRAME) { // nastro di finestre continuo coi montanti
  kit.box('glass', GLASS, x0, x1, y, y + h, 0, 0.03);
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('matte', col, x - 0.04, x + 0.04, y, y + h, 0, 0.08); }
  for (const yy of [y, y + h - 0.05]) kit.box('matte', col, x0, x1, yy, yy + 0.05, 0, 0.08);
}
function sectional(kit, x, w, h, col = '#9ea3a7') { // portone sezionale coi pannelli orizzontali e la fila di oblò
  kit.box('metal', col, x - w / 2, x + w / 2, 0.02, h, 0, 0.06);
  for (let y = 0.55; y < h; y += 0.55) kit.box('metal', '#8a8f93', x - w / 2, x + w / 2, y - 0.02, y, 0.06, 0.07);
  for (let k = 0; k < Math.floor(w / 0.9); k++) { const xx = x - w / 2 + 0.45 + k * 0.9; kit.box('glass', '#3a4650', xx - 0.3, xx + 0.3, h * 0.62, h * 0.62 + 0.3, 0.06, 0.075); }
  kit.box('matte', '#6a6e72', x - w / 2 - 0.12, x + w / 2 + 0.12, h, h + 0.15, 0, 0.12); for (const sx of [-1, 1]) kit.box('matte', '#6a6e72', x + sx * (w / 2 + 0.06) - 0.06, x + sx * (w / 2 + 0.06) + 0.06, 0, h, 0, 0.12);
  kit.box('matte', '#e2b81c', x - w / 2, x + w / 2, 0, 0.04, 0.12, 1.2); // soglia gialla
}
function pdoor(kit, x, w = 1.0, h = 2.15, col = '#7d8388') { // porta di servizio in lamiera col maniglione
  kit.box('metal', col, x - w / 2, x + w / 2, 0.02, h, 0, 0.06); kit.box('metal', '#c9cdd0', x - w / 2 + 0.12, x + w / 2 - 0.12, 1.0, 1.05, 0.06, 0.12);
  kit.box('matte', '#55595d', x - w / 2 - 0.06, x + w / 2 + 0.06, h, h + 0.08, 0, 0.1);
  kit.box('glass', '#e8ffe8', x - 0.2, x + 0.2, h + 0.15, h + 0.32, 0, 0.06); // luce d'uscita
}
function acUnit(kit, x, y) { kit.box('matte', '#e9e9e6', x - 0.42, x + 0.42, y, y + 0.6, 0.1, 0.42); const g = new THREE.CircleGeometry(0.2, 14); geo(kit, 'dark', g, '#3a3c3e', x - 0.08, y + 0.3, 0.425); kit.box('metal', '#8a8f93', x - 0.4, x + 0.4, y - 0.04, y, 0, 0.42); }
function pipe(kit, x, h, col = '#7a5a46') { const g = new THREE.CylinderGeometry(0.05, 0.05, h, 8); geo(kit, 'metal', g, col, x, h / 2, 0.12); kit.box('metal', col, x - 0.06, x + 0.06, 0, 0.25, 0.05, 0.2); }
function stains(kit, r, x0, x1, y0, y1, col = '#b9b5aa') { for (let i = 0; i < (x1 - x0) / 1.4; i++) { const x = x0 + r() * (x1 - x0), w = 0.15 + r() * 0.4, h = 0.6 + r() * (y1 - y0) * 0.5; kit.box('matte', col, x, x + w, y1 - h, y1, 0, 0.012); } }
// parete in pannelli prefabbricati bianchi a coste verticali coi giunti
function ribWall(kit, x0, x1, y0, y1, step = 0.6, joint = 2.4) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  kit.box('matte', '#a8a7a2', x0, x1, 0, 0.3, 0, 0.09);
  for (let x = x0 + step / 2; x < x1; x += step) kit.box('matte', RIB, x - 0.09, x + 0.09, Math.max(0.3, y0), y1, 0, 0.07);
  for (let x = x0 + joint; x < x1 - 0.2; x += joint) kit.box('matte', JOINT, x - 0.015, x + 0.015, 0.3, y1, 0, 0.075);
}
// parete in lamiera a doghe orizzontali
function sheetWall(kit, x0, x1, y0, y1, col = GREY_SHED) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  for (let y = y0 + 0.2; y < y1; y += 0.25) kit.box('metal', col, x0, x1, y - 0.04, y, 0, 0.05);
  for (let x = x0 + 5; x < x1 - 1; x += 5) kit.box('metal', '#4a4e52', x - 0.03, x + 0.03, y0, y1, 0, 0.06);
  kit.box('metal', '#3e4246', x0, x1, y1 - 0.25, y1, 0, 0.08);
}
function coping(kit, L, H, col = '#c4c7c9') { kit.box('metal', col, -0.05, L + 0.05, H - 0.05, H + 0.12, -0.05, 0.12); }

// ---------------------------------------------------------------- 2. casa-ufficio col tetto rosso
function casaBuild(kit, bd) {
  const r = mulberry(1701), GH = 3.1, H = 6.2, OV = 1.5;
  const E0 = framesOf(P_CASA)[0], inN = [-E0.N[0], E0.N[1]];            // normale verso l'interno, in dati
  const GF = [[769.0 + inN[0] * OV, 704.5 + inN[1] * OV], [754.5 + inN[0] * OV, 703.3 + inN[1] * OV], P_CASA[2], P_CASA[3]];
  extrude(kit, GF, 0, GH, 'plaster', DIRTY);
  extrude(kit, P_CASA, GH, GH + 0.25, 'matte', '#ecebe6');                  // solaio: soffitto del portico
  extrude(kit, P_CASA, GH + 0.25, H, 'plaster', DIRTY);
  hipRoof(kit, 'roof', '#a4583e', obb(P_CASA.map(W)), H + 0.05, { eave: 0.85, pitch: 0.4 });
  { const ob = obb(P_CASA.map(W)), L = ob.L / 2 + 0.85, Wd = ob.W / 2 + 0.85; kit.base = ob.M; kit.box('matte', '#ecebe6', -L + 0.05, L - 0.05, H - 0.32, H - 0.28, -Wd + 0.05, Wd - 0.05); I(kit); }
  for (const e of framesOf(GF)) { // piano terra
    kit.base = e.M; const L = e.L; kit.box('matte', '#9a968c', 0, L, 0, 0.35, 0, 0.03); stains(kit, r, 0, L, 0, GH);
    if (e.i === 0) { // sotto il portico: vetrina e porta in alluminio, finestra, muro cieco
      const u = fromEnd(e, GF[1]);
      win(kit, u(2.0), 0.9, 1.2, 1.3); win(kit, u(6.3), 0.05, 2.6, 2.45, { col: '#b8bcbf', sill: null, mull: 2 }); win(kit, u(9.6), 0.05, 1.0, 2.3, { col: '#b8bcbf', sill: null });
      win(kit, u(12.4), 0.9, 1.4, 1.3); acUnit(kit, u(11), 2.3);
    }
    if (e.i === 1) { win(kit, e.L * 0.3, 0.9, 1.0, 1.3, { grate: true }); win(kit, e.L * 0.7, 0.9, 1.0, 1.3, { grate: true }); }
    if (e.i === 2) { pdoor(kit, e.L * 0.4, 0.9, 2.2, '#6a5040'); win(kit, e.L * 0.75, 1.2, 0.8, 1.0, { grate: true }); }
    if (e.i === 3) { const u = fromEnd(e, GF[0]); win(kit, u(2.8), 0.9, 1.2, 1.3); pdoor(kit, u(7.0), 1.0, 2.2, '#4a3a30'); win(kit, u(10.6), 0.9, 1.2, 1.3); pipe(kit, u(0.3), H); }
  }
  for (const e of framesOf(P_CASA)) { // primo piano
    kit.base = e.M; const L = e.L, y = GH + 0.95; stains(kit, r, 0, L, GH, H);
    if (e.i === 0) { const u = fromEnd(e, P_CASA[1]);
      for (const x of [2.2, 4.7, 11.6]) win(kit, u(x), y, 1.2, 1.3, { col: '#b8bcbf' });
      for (const x of [0.25, 4.9, 9.6, L - 0.25]) kit.box('metal', '#8a3a2a', u(x) - 0.07, u(x) + 0.07, 0, GH, -0.32, -0.18); // pilastrini rossi sotto il filo del piano a sbalzo
      pipe(kit, u(L - 0.15), H); }
    if (e.i === 1) for (const x of [0.3, 0.7]) win(kit, L * x, y, 1.1, 1.3, { col: '#b8bcbf' });
    if (e.i === 2) for (const x of [0.25, 0.55, 0.8]) win(kit, L * x, y, 1.0, 1.2, { col: '#b8bcbf' });
    if (e.i === 3) { // nastro vetrato verdino a sbalzo sul fianco est
      const u = fromEnd(e, P_CASA[0]), a = u(1.6), b = u(12.6), x0 = Math.min(a, b), x1 = Math.max(a, b);
      kit.box('plaster', '#ecebe6', x0 - 0.1, x1 + 0.1, GH + 0.25, GH + 0.65, 0, 0.7); kit.box('plaster', '#ecebe6', x0 - 0.1, x1 + 0.1, H - 0.35, H - 0.05, 0, 0.7);
      for (const sx of [x0 - 0.1, x1]) kit.box('plaster', '#ecebe6', sx, sx + 0.1, GH + 0.25, H - 0.05, 0, 0.7);
      kit.box('glass', '#5f7f72', x0, x1, GH + 0.65, H - 0.35, 0.6, 0.65);
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 9) kit.box('matte', '#c9cdcf', x - 0.03, x + 0.03, GH + 0.65, H - 0.35, 0.6, 0.7);
      kit.box('matte', '#c9cdcf', x0, x1, GH + 1.6, GH + 1.65, 0.6, 0.7);
      acUnit(kit, u(13.4), GH + 0.6);
    }
  }
  I(kit);
  { const [x, y] = [763.5, 714.0]; kit.box('brick', '#8a5a44', x - 0.3, x + 0.3, H, H + 2.2, -y - 0.3, -y + 0.3); kit.box('matte', '#c9c5bb', x - 0.38, x + 0.38, H + 2.2, H + 2.28, -y - 0.38, -y + 0.38); }
  { const g = new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6); geo(kit, 'metal', g, '#9aa0a5', 758, H + 2.4, -712); kit.box('metal', '#9aa0a5', 757.3, 758.7, H + 3.2, H + 3.23, -712.02, -711.98); }
  bd.h = H + 2.3; if (bd.collider) bd.collider.height = H + 0.5;
}

// ---------------------------------------------------------------- 3. capannone grigio delle coperture con la palazzina bianca
function ecoBuild(kit, bd, ctx) {
  const H = 7.8, OFF = 6.5; // la testata bianca verso sud è lunga 6,5 m
  const S = framesOf(P_ECO);  // 0 est (lungo), 1 sud (testata), 2 ovest (lungo), 3 nord
  const sE = P_ECO[1], sW = P_ECO[2], dE = [(P_ECO[0][0] - sE[0]) / 21.3, (P_ECO[0][1] - sE[1]) / 21.3], dW = [(P_ECO[3][0] - sW[0]) / 21.2, (P_ECO[3][1] - sW[1]) / 21.2];
  const head = [sE, sW, [sW[0] + dW[0] * OFF, sW[1] + dW[1] * OFF], [sE[0] + dE[0] * OFF, sE[1] + dE[1] * OFF]];
  const body = [head[3], head[2], P_ECO[3], P_ECO[0]];
  extrude(kit, head, 0, H + 0.3, 'plaster', '#f0f0ec'); extrude(kit, body, 0, H, 'matte', '#55595e');
  for (const e of S) {
    kit.base = e.M; const L = e.L;
    if (e.i === 0 || e.i === 2) { // fianchi: testata bianca con le finestre, poi lamiera con il nastro di finestre e i portoni
      const u = fromEnd(e, e.i === 0 ? sE : sW), a = u(OFF), b = u(L);
      sheetWall(kit, a, b, 0, H); ribbon(kit, Math.min(u(8), u(19)), Math.max(u(8), u(19)), 3.6, 0.9, 10);
      if (e.i === 2) { sectional(kit, u(10.5), 4.2, 4.4); sectional(kit, u(16.5), 4.2, 4.4); } else pdoor(kit, u(13));
      for (const x of [1.6, 3.6, 5.2]) { win(kit, u(x), 1.0, 1.0, 1.2); win(kit, u(x), 4.4, 1.0, 1.2); }
      coping(kit, L, H);
    }
    if (e.i === 1) { // testata: insegna, porta vetrata, finestre su due piani
      for (const x of [1.2, 6.3]) win(kit, L - x, 4.4, 1.1, 1.2);
      win(kit, L * 0.5, 0.05, 1.6, 2.4, { col: '#b8bcbf', sill: null, mull: 1 }); win(kit, 1.2, 1.0, 1.0, 1.2); win(kit, L - 1.2, 1.0, 1.0, 1.2);
      kit.box('matte', '#c9c9c4', L * 0.5 - 1.2, L * 0.5 + 1.2, 2.6, 2.72, 0, 1.0);
      coping(kit, L, H + 0.3); I(kit);
      decal(ctx.scene, e.M, L * 0.5, 6.35, 0.03, 6.4, 1.6, insegna('zi_coperture_bianca'));
    }
    if (e.i === 3) { sheetWall(kit, 0, L, 0, H); sectional(kit, L * 0.5, 4.0, 4.4); coping(kit, L, H); }
  }
  I(kit);
  { const ob = obb(body.map(W)); kit.base = ob.M; for (let x = -ob.L / 2 + 2; x < ob.L / 2 - 1; x += 4) kit.box('glass', '#c8d4da', x - 0.6, x + 0.6, H, H + 0.25, -ob.W / 4, ob.W / 4); I(kit); }
  bd.h = H + 0.4; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- 4. capannone grande in pannelli grigi
function bigBuild(kit, bd) {
  const H = 8.6;
  extrude(kit, P_BIG, 0, H, 'matte', '#7d8186');
  for (const e of framesOf(P_BIG)) { // 0 est, 1 sud (verso il piazzale), 2 ovest, 3 nord
    kit.base = e.M; const L = e.L;
    sheetWall(kit, 0, L, 0.4, H - 1.3, '#71767b'); kit.box('metal', '#d4d6d6', 0, L, H - 1.3, H, 0, 0.06); kit.box('matte', '#8f8d86', 0, L, 0, 0.4, 0, 0.06);
    if (e.i === 1) { for (const x of [5, 13, 21]) sectional(kit, x, 4.5, 5.0); pdoor(kit, 26.5); ribbon(kit, 28, L - 1.5, 3.2, 1.0, 4); }
    if (e.i === 0) { sectional(kit, L * 0.3, 4.5, 5.0); pdoor(kit, L * 0.5); ribbon(kit, L * 0.6, L - 3, 5.6, 0.9, 12); }
    if (e.i === 2 || e.i === 3) { ribbon(kit, 3, L - 3, 5.6, 0.9, Math.round(L / 2.6)); pdoor(kit, L * 0.5); }
    coping(kit, L, H, '#b9bcbe');
  }
  I(kit);
  { const ob = obb(P_BIG.map(W)); kit.base = ob.M;
    for (let x = -ob.L / 2 + 4; x < ob.L / 2 - 3; x += 6) for (const z of [-ob.W / 4, ob.W / 4]) { kit.box('glass', '#c8d4da', x - 0.9, x + 0.9, H, H + 0.35, z - 4, z + 4); kit.box('metal', '#9aa0a5', x - 1, x + 1, H, H + 0.1, z - 4.1, z + 4.1); }
    kit.box('metal', '#a9adb0', -2, 0, H, H + 1.1, -1, 1); I(kit); }
  bd.h = H + 1.1; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- 5-6. capannone lungo: testata uffici a sud, fai-da-te a nord
function longBuild(kit, bd, ctx) {
  const sc = ctx.scene, r = mulberry(1777), H = 8.2, HO = 9.3, OD = 12;   // capannone, uffici, profondità della testata
  const SE = P_LONG[3], SW = P_LONG[4], NE = P_LONG[2], NW = P_LONG[5];
  const dE = [(NE[0] - SE[0]) / 105.2, (NE[1] - SE[1]) / 105.2], dW = [(NW[0] - SW[0]) / 98.0, (NW[1] - SW[1]) / 98.0];
  const OFFI = [SE, SW, [SW[0] + dW[0] * OD, SW[1] + dW[1] * OD], [SE[0] + dE[0] * OD, SE[1] + dE[1] * OD]];
  extrude(kit, P_LONG, 0, H, 'matte', PANEL);
  extrude(kit, OFFI, 0, HO, 'plaster', '#f1f1ed');
  // cappello degli uffici: soletta bianca sporgente sui tre lati liberi
  { const ob = obb(OFFI.map(W)); kit.base = ob.M; kit.box('matte', '#f4f4f0', -ob.L / 2 - 1.0, ob.L / 2 + 1.0, HO, HO + 0.5, -ob.W / 2 - 1.0, ob.W / 2 + 1.0); kit.box('metal', '#c9cdd0', -ob.L / 2 - 1.02, ob.L / 2 + 1.02, HO + 0.5, HO + 0.56, -ob.W / 2 - 1.02, ob.W / 2 + 1.02); I(kit); }
  // annesso a due piani con la scala esterna, contro l'attacco del fai-da-te (oltre u 65,6 il fianco è in comune col negozio)
  const ann = (u0, u1, depth) => { const a = lerpP(SE, NE, u0 / 105.2), b = lerpP(SE, NE, u1 / 105.2), n = [0.9923, 0.1236]; return [a, b, [b[0] + n[0] * depth, b[1] + n[1] * depth], [a[0] + n[0] * depth, a[1] + n[1] * depth]]; };
  const ANN = ann(57, 65.5, 3.6);
  extrude(kit, ANN, 0, 6.6, 'plaster', '#f1f1ed');
  const E = framesOf(P_LONG); // 0 ovest (dente), 1 nord, 2 est (sul parcheggio), 3 sud (testata), 4 ovest, 5 dente
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    if (e.i === 2) { // fianco est
      const u = fromEnd(e, SE);
      for (const [x, y] of [[1.6, 1.0], [4.2, 1.0], [6.8, 1.0], [9.4, 1.0], [1.6, 4.3], [4.2, 4.3], [6.8, 4.3], [9.4, 4.3]]) win(kit, u(x), y, 1.2, 1.3);
      ribbon(kit, Math.min(u(0.6), u(11.4)), Math.max(u(0.6), u(11.4)), 7.0, 1.7, 8); // nastro alto arretrato (sotto il cornicione)
      ribWall(kit, u(OD), u(57), 0, H); ribWall(kit, u(57), u(65.6), 6.6, H);
      for (let x = OD + 4; x < 55; x += 7.2) win(kit, u(x), 5.6, 1.2, 1.0, { sill: null });
      sectional(kit, u(30), 4.4, 4.6); sectional(kit, u(50), 4.4, 4.6); pdoor(kit, u(41)); pdoor(kit, u(55.2));
      coping(kit, L, H);
    }
    if (e.i === 3) { // testata sud degli uffici: portone, finestre su due piani, nastro alto, logo
      const u = fromEnd(e, SW);
      for (const x of [2, 4.5, 7, 18.5, 21, 23.5]) { win(kit, u(x), 0.9, 1.2, 1.4); win(kit, u(x), 5.0, 1.2, 1.2); }
      sectional(kit, u(13.2), 4.6, 4.6); pdoor(kit, u(9.6), 1.0, 2.2, '#b8bcbf');
      ribbon(kit, Math.min(u(0.6), u(L - 0.6)), Math.max(u(0.6), u(L - 0.6)), 7.0, 1.7, 14);
      kit.box('matte', '#dcdcd8', 0, L, 6.6, 6.75, 0, 0.1); kit.box('matte', '#dcdcd8', 0, L, 3.6, 3.7, 0, 0.06);
      pipe(kit, u(0.2), HO, '#c9cdd0'); pipe(kit, u(L - 0.2), HO, '#c9cdd0');
      I(kit); decal(sc, e.M, u(13.2), 5.6, 0.04, 4.8, 1.5, insegna('zi_arredi')); kit.base = e.M;
    }
    if (e.i === 4) { // fianco ovest verso i capannoni grigi: coste, finestre alte, la baia di carico
      const u = fromEnd(e, SW);
      for (const x of [1.6, 4.2, 6.8, 9.4]) { win(kit, u(x), 1.0, 1.2, 1.3); win(kit, u(x), 4.3, 1.2, 1.3); }
      ribbon(kit, Math.min(u(0.6), u(11.4)), Math.max(u(0.6), u(11.4)), 7.0, 1.7, 8);
      ribWall(kit, u(OD), u(L), 0, H);
      for (let x = OD + 4; x < L - 2; x += 7.2) win(kit, u(x), 5.6, 1.2, 1.0, { sill: null });
      for (const x of [36, 58]) { sectional(kit, u(x), 3.2, 3.6); kit.box('matte', '#8f8d86', u(x) - 2, u(x) + 2, 0, 1.1, 0, 2.4); kit.box('dark', '#2a2a2a', u(x) - 1.6, u(x) + 1.6, 1.1, 1.15, 0, 0.35); } // baie di carico
      pdoor(kit, u(47)); pdoor(kit, u(80)); coping(kit, L, H);
    }
    if (e.i === 1 || e.i === 0 || e.i === 5) { ribWall(kit, 0, L, 0, H); if (e.i === 1) { for (const x of [3, 7, 11, 15, 19]) win(kit, x, 5.6, 1.2, 1.0, { sill: null }); pdoor(kit, L * 0.5); } coping(kit, L, H); }
  }
  // annesso: finestre su due piani e scala in acciaio bianca fino al ballatoio
  for (const e of framesOf(ANN)) { if (e.i === 0) continue; kit.base = e.M; const L = e.L;
    if (e.i === 2) { for (const x of [1.5, 3.5, 5.5, 7.2]) win(kit, x, 1.0, 1.1, 1.3); for (const x of [1.5, 2.9, 7.2]) win(kit, x, 4.0, 1.1, 1.3);
      for (let k = 0; k < 16; k++) kit.box('metal', '#e9e9e6', 0.6 + k * 0.22, 0.85 + k * 0.22, 0.2 + k * 0.2, 0.25 + k * 0.2, 0.3, 1.3); // gradini
      kit.box('metal', '#e9e9e6', 4.0, 6.0, 3.3, 3.4, 0.2, 1.4); for (const x of [4.0, 6.0]) kit.box('metal', '#e9e9e6', x - 0.04, x + 0.04, 0, 3.3, 1.3, 1.4);
      for (const x of [0.5, 6.0]) kit.box('metal', '#e9e9e6', x, x + 0.04, 3.4, 4.4, 0.2, 1.4); kit.box('metal', '#e9e9e6', 0.6, 6.0, 4.35, 4.4, 1.35, 1.4); kit.box('metal', '#b8bcbf', 4.5, 5.5, 3.4, 5.6, 0, 0.06); kit.box('metal', '#c9cdd0', 4.6, 5.0, 4.4, 4.45, 0.06, 0.12); }
    else win(kit, L * 0.5, 4.0, 1.0, 1.3);
    coping(kit, L, 6.6); }
  I(kit);
  // tetto: lucernari a file, macchine e torrini di ventilazione
  { const ob = obb(P_LONG.map(W)); kit.base = ob.M; const along = ob.L > ob.W;
    for (let t = -45; t <= 40; t += 7) for (const w of [-6, 6]) { const [x0, x1, z0, z1] = along ? [t - 1.5, t + 1.5, w - 0.7, w + 0.7] : [w - 0.7, w + 0.7, t - 1.5, t + 1.5]; kit.box('glass', '#c8d4da', x0, x1, H, H + 0.35, z0, z1); kit.box('metal', '#a9adb0', x0 - 0.08, x1 + 0.08, H, H + 0.12, z0 - 0.08, z1 + 0.08); }
    for (const t of [-30, 5, 28]) { const [x, z] = along ? [t, 0] : [0, t]; kit.box('metal', '#b8bcbf', x - 1.2, x + 1.2, H, H + 1.3, z - 0.8, z + 0.8); const g = new THREE.CylinderGeometry(0.35, 0.35, 0.8, 10); geo(kit, 'metal', g, '#9aa0a5', x + (along ? 3 : 0), H + 0.4, z + (along ? 0 : 3)); }
    I(kit); }
  bd.h = 11.2; if (bd.collider) bd.collider.height = H;
  void r;
}

// ---------------------------------------------------------------- 7. baracca in lamiera
function shackBuild(kit, bd) {
  extrude(kit, P_SHACK, 0, 2.6, 'metal', '#8f969a');
  for (const e of framesOf(P_SHACK)) { kit.base = e.M; for (let x = 0.08; x < e.L; x += 0.16) kit.box('metal', '#7f868a', x - 0.03, x + 0.03, 0, 2.6, 0, 0.04); if (e.i === 0) pdoor(kit, e.L / 2, 0.9, 2.0, '#6a7074'); }
  I(kit); { const ob = obb(P_SHACK.map(W)); kit.base = ob.M; kit.box('metal', '#6a7074', -ob.L / 2 - 0.25, ob.L / 2 + 0.25, 2.6, 2.75, -ob.W / 2 - 0.25, ob.W / 2 + 0.25); I(kit); }
  bd.h = 2.8; if (bd.collider) bd.collider.height = 2.8;
}

// ---------------------------------------------------------------- 6. il fai-da-te (OSM 367670510)
// Fronte sud sul parcheggio: intonaco bianco, ingresso automatico al centro sotto la pensilina, vetrine, fila di finestre
// azzurre al primo piano, cassone nero dell'insegna sul coronamento coi fari a sbraccio, fascia rossa verticale sull'angolo
// e il blocco in facciata continua vetrata nella rientranza; a est un secondo fronte a pannelli con portone e nastro;
// gli altri lati a coste come il capannone lungo, coi lati in comune con lui lasciati ciechi.
function bricoFront(kit, sc, e, lo, hi, H) {
  kit.box('plaster', '#f1f1ed', lo, hi, 0, H, 0, 0.12);
  kit.box('matte', '#dcdcd8', lo, hi, 3.35, 3.45, 0.12, 0.2); // marcapiano
  const n = Math.round((hi - lo) / 3.4);
  for (let k = 0; k < n; k++) win(kit, lo + 1.6 + k * (hi - lo - 3.2) / (n - 1), 3.9, 1.2, 1.2, { col: '#2f5d8a' });
  const xm = (lo + hi) / 2;
  kit.box('glass', GLASS, xm - 2.2, xm + 2.2, 0.02, 2.7, 0.12, 0.16); // ingresso automatico
  for (const x of [xm - 2.2, xm - 1.1, xm, xm + 1.1, xm + 2.2]) kit.box('metal', '#c9cdd0', x - 0.04, x + 0.04, 0, 2.7, 0.12, 0.2);
  kit.box('metal', '#c9cdd0', xm - 2.3, xm + 2.3, 2.7, 2.9, 0.12, 0.22); kit.box('dark', '#2a2c2e', xm - 1.4, xm + 1.4, 2.55, 2.68, 0.2, 0.26); // cassonetto delle ante
  for (const [x0, x1] of [[lo + 0.8, xm - 3.0], [xm + 3.0, hi - 0.8]]) { // vetrine
    kit.box('glass', GLASS, x0, x1, 0.4, 2.7, 0.12, 0.15); kit.box('matte', '#b9b6ae', x0, x1, 0, 0.4, 0.12, 0.2);
    const m = Math.max(2, Math.round((x1 - x0) / 1.6)); for (let k = 0; k <= m; k++) { const x = x0 + (x1 - x0) * k / m; kit.box('metal', '#c9cdd0', x - 0.04, x + 0.04, 0.4, 2.7, 0.12, 0.19); }
    kit.box('metal', '#c9cdd0', x0, x1, 2.68, 2.74, 0.12, 0.19); }
  kit.box('matte', '#d9d9d4', lo, hi, 3.0, 3.18, 0.12, 2.2); kit.box('metal', '#8f969a', lo, hi, 3.18, 3.26, 2.1, 2.2); // pensilina
  for (let x = lo + 0.3; x <= hi - 0.29; x += (hi - lo - 0.6) / Math.round((hi - lo) / 4.5)) kit.box('metal', '#8f969a', x - 0.06, x + 0.06, 0, 3.0, 2.0, 2.12);
  const s0 = Math.max(lo + 0.4, xm - 9.5), s1 = Math.min(hi - 0.4, xm + 9.5);
  kit.box('matte', '#1c1c1e', s0, s1, H - 1.65, H + 0.75, 0.12, 0.45); // cassone dell'insegna sul coronamento
  for (let k = 0; k < 7; k++) { const x = s0 + 0.8 + k * (s1 - s0 - 1.6) / 6; // fari a sbraccio
    kit.box('metal', '#2a2c2e', x - 0.03, x + 0.03, H + 0.8, H + 0.85, 0.3, 1.2); kit.box('metal', '#2a2c2e', x - 0.12, x + 0.12, H + 0.75, H + 0.95, 1.1, 1.35); kit.box('glass', '#fffbe8', x - 0.1, x + 0.1, H + 0.73, H + 0.75, 1.12, 1.33); }
  I(kit); decal(sc, e.M, xm, H - 0.45, 0.47, Math.min(s1 - s0 - 0.6, 15.0), 2.34, insegna('zi_brico')); decal(sc, e.M, xm, 3.6, 0.21, 2.2, 0.55, insegna('zi_ingresso')); kit.base = e.M;
}
function bricoBuild(kit, bd, ctx) {
  const sc = ctx.scene, H = 8.2;
  extrude(kit, P_BRICO, 0, H, 'matte', PANEL);
  extrude(kit, P_GLB, 0, 10.6, 'glass', '#4f6878');
  for (const e of framesOf(P_BRICO)) {
    if (e.i <= 2 || e.i === 12) continue; // lati in comune col capannone lungo e col blocco vetrato
    kit.base = e.M; const L = e.L;
    if (e.i === 13) { // il fronte del negozio, misurato dall'angolo col capannone lungo
      const u = fromEnd(e, P_BRICO[0]), lo = Math.min(u(0.3), u(27.4)), hi = Math.max(u(0.3), u(27.4));
      bricoFront(kit, sc, e, lo, hi, H);
      const w0 = Math.min(u(27.4), u(L)), w1 = Math.max(u(27.4), u(L)); kit.box('matte', RED, w0, w1, 0, 10.2, 0.0, 0.55); // fascia rossa d'angolo
      pipe(kit, u(0.25), H, '#c9cdd0');
    } else if (e.i === 9) { // secondo fronte a est: pannelli, nastro alto, portone e porta di servizio
      ribWall(kit, 0, L, 0, H); ribbon(kit, 2, L - 2, 5.4, 1.1, 10); sectional(kit, L * 0.3, 4.4, 4.6); pdoor(kit, L * 0.55); for (const x of [L * 0.7, L * 0.82]) win(kit, x, 1.1, 1.2, 1.3);
      acUnit(kit, L * 0.9, 0.3);
    } else if (e.i === 11) { // fondo della rientranza, oltre il blocco vetrato: portone di carico
      const u = fromEnd(e, P_BRICO[11]); ribWall(kit, Math.min(u(0), u(8.6)), Math.max(u(0), u(8.6)), 0, H); sectional(kit, u(4.2), 3.6, 4.2); pdoor(kit, u(7.6));
    } else {
      ribWall(kit, 0, L, 0, H);
      if (L > 20) { for (let x = 4; x < L - 3; x += 7.2) win(kit, x, 5.6, 1.2, 1.0, { sill: null }); sectional(kit, L * 0.4, 4.4, 4.6); pdoor(kit, L * 0.62); }
      else if (L > 8) pdoor(kit, L * 0.5);
    }
    coping(kit, L, H);
  }
  // blocco vetrato: griglia di montanti chiari, coronamento con la scritta rossa sul fronte
  for (const e of framesOf(P_GLB)) { if (e.i >= 2) continue; kit.base = e.M; const L = e.L;
    for (let x = 0; x <= L + 0.01; x += L / Math.max(2, Math.round(L / 1.25))) kit.box('metal', '#d6dadc', x - 0.05, x + 0.05, 0, 10.6, 0, 0.12);
    for (let y = 0.05; y < 10.6; y += 1.75) kit.box('metal', '#d6dadc', 0, L, y - 0.05, y + 0.05, 0, 0.12);
    kit.box('metal', '#e9ebec', 0, L, 10.6, 11.2, -0.05, 0.15);
    if (e.i === 0) { kit.box('glass', GLASS, L * 0.5 - 1.1, L * 0.5 + 1.1, 0.02, 2.5, 0.12, 0.16); I(kit); decal(sc, e.M, L / 2, 10.9, 0.17, Math.min(L - 0.4, 7.5), 1.3, insegna('zi_outlet')); kit.base = e.M; } }
  I(kit);
  // tetto: lucernari e macchine
  { const ob = obb(P_BRICO.map(W)); kit.base = ob.M;
    for (let t = -40; t <= 40; t += 9) for (const w of [-10, 0, 10]) { kit.box('glass', '#c8d4da', t - 1.4, t + 1.4, H, H + 0.35, w - 0.7, w + 0.7); kit.box('metal', '#a9adb0', t - 1.48, t + 1.48, H, H + 0.12, w - 0.78, w + 0.78); }
    for (const t of [-18, 12]) kit.box('metal', '#b8bcbf', t - 1.3, t + 1.3, H, H + 1.4, 4, 5.8);
    I(kit); }
  bd.h = 11.2; if (bd.collider) bd.collider.height = H;
}

export const IND_CUSTOM = { [CASA_ID]: casaBuild, [ECO_ID]: ecoBuild, [BIG_ID]: bigBuild, [LONG_ID]: longBuild, [SHACK_ID]: shackBuild, [BRICO_ID]: bricoBuild };

// ---------------------------------------------------------------- arredi dei piazzali
export function industriaLot(o, H) {
  const { kit, col, scene, planeMesh } = o;
  const { at } = H;
  const r = mulberry(4417), F = 5.85;                                       // faccia delle recinzioni su via Marconi
  const P = (s, off) => { const p = at(s, -1, off); return [p.x, p.y]; };    // punto lato nord-ovest, in dati
  // terna fra due punti in dati: x da A a B, z dalla parte opposta a "ref" (la strada); oggetti centrati in z
  const frameAB = (A, B, ref) => {
    let [a, b] = [A, B]; const th0 = Math.atan2(b[1] - a[1], b[0] - a[0]), zw = [Math.sin(th0), -Math.cos(th0)], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (ref && zw[0] * (ref[0] - mid[0]) + zw[1] * (ref[1] - mid[1]) > 0) [a, b] = [B, A];
    const th = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { M: new THREE.Matrix4().makeRotationY(th).setPosition(a[0], 0, -a[1]), L, rot: th, mid, a, b, xOf: (p) => Math.hypot(p[0] - a[0], p[1] - a[1]) };
  };
  const road = (s) => P(s, 0);
  const fr = (s0, s1, off = F) => frameAB(P(s0, off), P(s1, off), road((s0 + s1) / 2));
  const solidF = (Fm, h, z0 = -0.15, z1 = 0.15) => { const c = [Fm.mid[0] + Math.sin(Fm.rot) * (z0 + z1) / 2, Fm.mid[1] - Math.cos(Fm.rot) * (z0 + z1) / 2]; col.addPolygon(boxPolyRot(c[0], -c[1], Fm.L / 2, Math.max(0.1, (z1 - z0) / 2), Fm.rot), h); };
  const solidAt = (x, y, hx, hz, rot, h) => col.addPolygon(boxPolyRot(x, -y, hx, hz, rot), h);
  const deco = (M, x, y, z, w, h, tex, ry = 0) => { const m = planeMesh(w, h, tex, true); m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(ry)); scene.add(m); };
  const ground = (pts, color, y) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; scene.add(m); };
  const lines = []; const seg = (A, B, w = 0.1) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L * w / 2, ny = (B[0] - A[0]) / L * w / 2; lines.push(A[0] - nx, 0.1, -(A[1] - ny), A[0] + nx, 0.1, -(A[1] + ny), B[0] + nx, 0.1, -(B[1] + ny), A[0] - nx, 0.1, -(A[1] - ny), B[0] + nx, 0.1, -(B[1] + ny), B[0] - nx, 0.1, -(B[1] - ny)); };
  const placeM = (x, y, rot) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  const RR = Math.atan2(at(150, -1, 0).q.ty, at(150, -1, 0).q.tx);          // direzione di via Marconi (dati)

  // ---- recinzioni: muro, muretto, rete zincata a pannelli sul cordolo, cancelli
  const concrete = (Fm, h, c = '#9c9a92') => { kit.base = Fm.M; kit.box('matte', c, 0, Fm.L, 0, h, -0.12, 0.12); kit.box('matte', '#b2afa6', -0.02, Fm.L + 0.02, h, h + 0.06, -0.15, 0.15); stainsW(Fm.L, h); I(kit); solidF(Fm, h + 0.1); };
  const stainsW = (L, h) => { for (let i = 0; i < L / 1.1; i++) { const x = r() * L, w = 0.1 + r() * 0.5, d = 0.3 + r() * h * 0.7; for (const z of [-0.125, 0.125]) kit.box('matte', ['#86847d', '#7a786f', '#8f8c82'][i % 3], x, Math.min(L, x + w), h - d, h, z - 0.004, z + 0.004); } };
  const mesh = (Fm, h = 1.55, curb = 0.45) => { // pannelli in rete elettrosaldata zincata con le pieghe e i paletti
    kit.base = Fm.M; const L = Fm.L;
    if (curb) { kit.box('matte', '#a9a69d', 0, L, 0, curb, -0.13, 0.13); kit.box('matte', '#bebbb2', -0.02, L + 0.02, curb, curb + 0.04, -0.15, 0.15); }
    const y0 = curb + 0.04, y1 = curb + h;
    for (let x = 0; x <= L + 0.01; x += 2.5) kit.box('metal', '#6f777c', x - 0.03, x + 0.03, 0, y1 + 0.05, -0.03, 0.03);
    for (let x = 0.1; x < L; x += 0.2) kit.box('metal', STEEL, x - 0.008, x + 0.008, y0, y1, -0.008, 0.008);
    for (const y of [y0 + 0.02, y0 + 0.4, y0 + 0.43, (y0 + y1) / 2 + 0.2, y1 - 0.02]) kit.box('metal', STEEL, 0, L, y - 0.01, y + 0.01, -0.01, 0.01);
    I(kit); solidF(Fm, y1, -0.13, 0.13);
  };
  const meshGate = (Fm, h = 1.6, y0 = 0.05, c = '#8a9095') => { kit.base = Fm.M; const L = Fm.L;
    for (const y of [y0, y0 + h - 0.05]) kit.box('metal', c, 0, L, y, y + 0.05, -0.03, 0.03); for (const x of [0.03, L - 0.03]) kit.box('metal', c, x - 0.03, x + 0.03, y0, y0 + h, -0.03, 0.03);
    for (let x = 0.15; x < L - 0.1; x += 0.2) kit.box('metal', STEEL, x - 0.008, x + 0.008, y0, y0 + h, -0.008, 0.008); for (let y = y0 + 0.2; y < y0 + h; y += 0.2) kit.box('metal', STEEL, 0, L, y - 0.008, y + 0.008, -0.008, 0.008);
    I(kit); solidF(Fm, y0 + h, -0.05, 0.05); };

  // ---- 1. coperture: muro grigio alto, ali svasate, cancello rientrante con lo striscione, muretto, cartello verde
  concrete(fr(126, 139.6), 1.95);
  const ga = P(141.0, 12.2), gb = P(145.6, 12.2);
  concrete(frameAB(P(139.6, F), ga, road(140)), 1.95); concrete(frameAB(P(147.2, F), gb, road(146)), 1.6);
  { const Fm = fr(126, 139.6); deco(Fm.M, Fm.xOf(P(137.6, F)), 1.25, -0.135, 0.9, 0.68, insegna('zi_coperture_targa'), Math.PI); } // targa sul lato strada
  { const Fg = frameAB(ga, gb, road(143)); kit.base = Fg.M; const L = Fg.L; // cancello scorrevole antracite a lamiera stirata
    kit.box('metal', '#2e3236', 0, L, 0.06, 2.05, -0.04, 0.04); for (const x of [0.05, L / 2, L - 0.05]) kit.box('metal', '#24272a', x - 0.05, x + 0.05, 0.06, 2.1, -0.06, 0.06);
    kit.box('metal', '#6a6e72', -0.2, L + 4.6, 0, 0.04, -0.02, 0.02); for (const x of [L * 0.25, L * 0.75]) { const g = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10); g.rotateX(Math.PI / 2); geo(kit, 'metal', g, '#444', x, 0.1, 0); }
    I(kit); const roadSide = -1; deco(Fg.M, L / 2, 1.2, roadSide * 0.05, L - 0.3, (L - 0.3) / 4, insegna('zi_coperture'), Math.PI); solidF(Fg, 2.1, -0.06, 0.06); }
  ground([P(139.6, 0.5 + 2.75), P(147.2, 3.25), ...[gb, ga]], '#b5b2aa', 0.06);                       // passo carraio in cemento
  concrete(fr(147.2, 157), 1.05, '#a8a69e');
  { const p = P(151.5, 4.6), M = placeM(p[0], p[1], RR); kit.base = M; // cartello verde su due pali
    for (const x of [-0.75, 0.75]) kit.box('metal', '#8f969a', x - 0.05, x + 0.05, 0, 4.2, -0.05, 0.05);
    kit.box('matte', '#1f7a3e', -0.85, 0.85, 1.0, 4.9, -0.06, 0.06); I(kit);
    for (const sz of [-1, 1]) deco(M, 0, 2.95, sz * 0.065, 1.65, 3.8, insegna('zi_freccia'), sz < 0 ? Math.PI : 0); solidAt(p[0], p[1], 0.9, 0.15, RR, 4.9); }
  { const p = P(153.5, 4.3), g = new THREE.CylinderGeometry(0.11, 0.17, 9, 8); geo(kit, 'matte', g, '#b9b6ae', p[0], 4.5, -p[1]); solidAt(p[0], p[1], 0.2, 0.2, 0, 9); } // palo della linea
  // piazzale delle coperture: cemento, bancali di coppi incellofanati, pacchi di lamiere, cataste di bancali, muletto, furgone
  const P_YARD = [P(126, 6.3), P(157, 6.3), P(157, 45), [758, 742], [756.5, 744.5], [736.1, 756.5], [700.5, 751.7], P(126, 62)];
  ground(P_YARD, '#a9a59c', 0.05);
  const pallet = (M, x, z, rot = 0) => { const b = M.clone().multiply(new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z)); kit.base = b; for (const zz of [-0.35, 0, 0.35]) kit.box('matte', '#a07a4e', -0.6, 0.6, 0, 0.1, zz - 0.05, zz + 0.05); for (const xx of [-0.55, -0.05, 0.45]) kit.box('matte', '#b08a5a', xx, xx + 0.1, 0.1, 0.14, -0.4, 0.4); kit.base = M; };
  const tiles = (M, x, z, c) => { pallet(M, x, z); kit.base = M; kit.box('roof', c, x - 0.58, x + 0.58, 0.14, 1.05, z - 0.4, z + 0.4); for (let y = 0.3; y < 1.0; y += 0.22) kit.box('matte', '#e8e8e4', x - 0.59, x + 0.59, y, y + 0.03, z - 0.41, z + 0.41); kit.box('glass', '#e9ecee', x - 0.6, x + 0.6, 1.05, 1.09, z - 0.42, z + 0.42); };
  { const c = P(140, 24), M = placeM(c[0], c[1], RR + Math.PI / 2); kit.base = M;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) tiles(M, -4 + i * 1.4, j * 1.1, ['#b5583a', '#9a4a32', '#6a6e72'][(i + j) % 3]);
    for (let j = 0; j < 4; j++) { const z = 6 + j * 1.5; for (const x of [-3, 0, 3]) kit.box('matte', '#8a6a4a', x - 0.06, x + 0.06, 0, 0.12, -z - 0.6, -z + 0.6); kit.box('metal', j % 2 ? '#6a4a3a' : '#8f969a', -4.2, 4.2, 0.12, 0.62, -z - 0.55, -z + 0.55); for (let y = 0.2; y < 0.6; y += 0.1) kit.box('metal', '#5a5e62', -4.21, 4.21, y, y + 0.01, -z - 0.56, -z + 0.56); }
    for (let k = 0; k < 4; k++) for (let h = 0; h < 8 + (k % 2) * 4; h++) { kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(5.5 + k * 1.4, h * 0.145, -12)); pallet(kit.base, 0, 0); }
    I(kit); solidAt(c[0], c[1], 6, 6, RR, 1.2); }
  { const c = P(150.5, 21), M = placeM(c[0], c[1], RR + 0.4); kit.base = M; // muletto arancio
    kit.box('matte', '#e07a1c', -0.9, 0.9, 0.3, 1.3, -0.55, 0.55); kit.box('dark', '#2a2a2a', -1.0, -0.6, 0.3, 1.5, -0.5, 0.5);
    for (const x of [-0.1, 0.9]) for (const z of [-0.45, 0.45]) kit.box('metal', '#3a3a3a', x - 0.04, x + 0.04, 1.3, 2.2, z - 0.04, z + 0.04); kit.box('metal', '#3a3a3a', -0.15, 0.95, 2.15, 2.22, -0.5, 0.5);
    for (const z of [-0.3, 0.3]) kit.box('metal', '#3a3a3a', 1.0, 1.08, 0.05, 2.4, z - 0.05, z + 0.05); for (const z of [-0.3, 0.3]) kit.box('metal', '#555', 1.08, 2.2, 0.05, 0.1, z - 0.06, z + 0.06);
    for (const [x, rr] of [[-0.55, 0.3], [0.6, 0.33]]) for (const z of [-0.6, 0.6]) { const g = new THREE.CylinderGeometry(rr, rr, 0.22, 12); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#1e1e1e', x, rr, z); }
    I(kit); solidAt(c[0], c[1], 1.2, 0.8, RR + 0.4, 2.2); }
  { const p = P(151, 33), m = makeCarModel('#f2f2ef', 'minivan'), a = Math.atan2(at(151, -1, 0).q.tx, -at(151, -1, 0).q.ty) + Math.PI / 2; m.position.set(p[0], 0.06, -p[1]); m.rotation.y = a; addStaticCar(m); solidAt(p[0], p[1], 1.0, 2.5, a, 2); }
  // alberi grandi nell'angolo delle coperture (cedro, pioppo, quercia)
  for (const [s, off, sp, h, c] of [[128.5, 13, 'atlas', 15, '#2f4a2c'], [134.5, 10.5, 'aspen', 17, '#5e8a3a'], [130.5, 22, 'broad', 13, '#4a7a34']]) { const p = P(s, off); addTree(sp, p[0], -p[1], h, { w: 1.0, tint: leafTint(c, 0.6) }); solidAt(p[0], p[1], 0.4, 0.4, 0, 3); }

  // ---- 2. cortile della casa-ufficio: rete sul cordolo, cancelletto con la cassetta, prato spelacchiato, auto
  mesh(fr(157, 168.4)); meshGate(fr(168.5, 169.7), 1.55, 0.05, '#7d8388'); mesh(fr(169.8, 179));
  { const Fm = fr(169.8, 179); kit.base = Fm.M; const x = Fm.xOf(P(170.3, F)); kit.box('matte', '#3a3e42', x - 0.2, x + 0.2, 1.0, 1.4, -0.32, -0.14); kit.box('matte', '#c9c9c4', x - 0.22, x + 0.22, 1.4, 1.43, -0.33, -0.13); I(kit); } // cassetta delle lettere
  { const Fp = frameAB(P(157, F), P(157, 40), P(150, 20)); concrete(Fp, 1.8, '#a3a097'); }   // muro fra coperture e casa-ufficio
  ground([P(157.2, 6.1), P(179, 6.1), P(179, 40), P(157.2, 40)], '#7a7872', 0.05);
  ground([P(158.5, 7), P(165, 7), P(165, 15), P(158.5, 15)], '#6a7a44', 0.065);
  { const p = P(175, 10.5), m = makeCarModel('#9aa0a6', 'sedan'), a = Math.atan2(at(175, -1, 0).q.tx, -at(175, -1, 0).q.ty); m.position.set(p[0], 0.06, -p[1]); m.rotation.y = a; addStaticCar(m); solidAt(p[0], p[1], 0.95, 2.2, a, 1.4); }
  { const p = P(178.2, 7.0), M = placeM(p[0], p[1], RR); kit.base = M; kit.box('matte', '#d9dad6', -0.4, 0.4, 0, 1.4, -0.25, 0.25); kit.box('dark', '#7a7c7a', -0.01, 0.01, 0.1, 1.3, -0.26, -0.25); I(kit); solidAt(p[0], p[1], 0.4, 0.3, RR, 1.4); } // armadietto bianco
  { const p = P(160, 34); addTree('fir', p[0], -p[1], 9, { w: 0.8, tint: leafTint('#2f5030', 0.6) }); solidAt(p[0], p[1], 0.3, 0.3, 0, 3); }

  // ---- recupero rifiuti: piazzale, cancello scorrevole in rete, camion telonato, fusti blu, cisterne, cassone verde
  mesh(fr(179, 186)); meshGate(fr(186.1, 191.9), 1.75, 0.05); mesh(fr(192, 199.5));
  { const Fm = fr(186.1, 191.9); kit.base = Fm.M; kit.box('metal', '#6a6e72', -6, Fm.L + 0.2, 0, 0.04, 0.2, 0.25); I(kit); }
  { const Fp = frameAB(P(179, F), P(179, 38), P(170, 20)); mesh(Fp, 1.55, 0.3); }
  { const Fp = frameAB(P(199.5, F), P(199.5, 30), P(190, 20)); mesh(Fp, 1.55, 0.3); }
  ground([P(179.1, 6.1), P(199.4, 6.1), P(199.4, 42), P(179.1, 42)], '#6f6e6a', 0.05);
  { const c = P(189.6, 24), M = placeM(c[0], c[1], RR + 0.08); kit.base = M; // camion: motrice bianca e telone grigio
    kit.box('matte', '#f2f2f0', 4.6, 6.9, 0.9, 3.6, -1.25, 1.25); kit.box('glass', '#2a3640', 6.9, 6.95, 2.1, 3.2, -1.1, 1.1); kit.box('matte', '#2a2a2c', 6.9, 7.0, 0.9, 1.6, -1.2, 1.2);
    for (const z of [-1.27, 1.27]) kit.box('glass', '#2a3640', 5.8, 6.85, 2.2, 3.1, z - 0.01, z + 0.01); kit.box('matte', '#e9e9e6', 4.8, 6.6, 3.6, 3.95, -1.2, 1.2);
    kit.box('matte', '#c8282a', 4.6, 6.9, 1.3, 1.45, -1.26, 1.26); kit.box('matte', '#2f7ac8', 4.6, 6.9, 1.15, 1.3, -1.26, 1.26);
    kit.box('dark', '#2a2a2a', -6.4, 6.6, 0.55, 0.95, -0.9, 0.9);
    kit.box('matte', '#9a9ea2', -6.6, 4.4, 1.15, 3.95, -1.27, 1.27); for (let x = -6.4; x < 4.3; x += 0.5) for (const z of [-1.28, 1.28]) kit.box('matte', '#878b8f', x - 0.03, x + 0.03, 1.15, 3.95, z - 0.01, z + 0.01);
    kit.box('matte', '#c9ccd0', -6.62, 4.42, 3.95, 4.0, -1.28, 1.28);
    for (const x of [-5.2, -3.9, 1.6, 5.6]) for (const z of [-1.0, 1.0]) { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#1c1c1c', x, 0.5, z); }
    I(kit); solidAt(c[0] + Math.cos(RR + 0.08) * 0.1, c[1] + Math.sin(RR + 0.08) * 0.1, 6.8, 1.3, RR + 0.08, 4); }
  { const c = P(192.5, 9.5), M = placeM(c[0], c[1], RR); kit.base = M; // fusti blu sui bancali, cisterne in gabbia
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = -3 + i * 1.3, z = j * 1.0; pallet(M, x, z); kit.base = M;
      for (const [dx, dz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) for (let lv = 0; lv < (i % 3 === 1 ? 2 : 1); lv++) { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.88, 12); geo(kit, 'matte', g, '#1f4fb0', x + dx, 0.58 + lv * 0.9, z + dz); for (const y of [0.35, 0.8]) { const b = new THREE.TorusGeometry(0.29, 0.015, 4, 12); b.rotateX(Math.PI / 2); geo(kit, 'matte', b, '#1a4090', x + dx, y + lv * 0.9, z + dz); } } }
    for (let i = 0; i < 3; i++) { const x = 4.2 + i * 1.25; kit.box('glass', '#eef0ea', x - 0.5, x + 0.5, 0.15, 1.25, -2.2, -1.2); kit.box('matte', '#3a3e42', x - 0.55, x + 0.55, 0, 0.15, -2.25, -1.15);
      for (let k = 0; k <= 4; k++) { const xx = x - 0.52 + k * 0.26; kit.box('metal', STEEL, xx - 0.012, xx + 0.012, 0.15, 1.3, -2.23, -2.2); } for (const y of [0.55, 0.95, 1.3]) kit.box('metal', STEEL, x - 0.52, x + 0.52, y - 0.012, y + 0.012, -2.23, -1.17); }
    I(kit); solidAt(c[0], c[1], 4.5, 1.5, RR, 1.8); }
  { const c = P(196.5, 15.5), M = placeM(c[0], c[1], RR + Math.PI / 2); kit.base = M; // cassone scarrabile verde
    kit.box('metal', '#1f5a3a', -3.1, 3.1, 0.2, 1.9, -1.2, 1.2); for (let x = -2.8; x < 3; x += 0.7) for (const z of [-1.22, 1.22]) kit.box('metal', '#1a4e32', x - 0.05, x + 0.05, 0.2, 1.9, z - 0.02, z + 0.02);
    kit.box('metal', '#174a30', -3.15, 3.15, 1.9, 2.0, -1.25, 1.25); kit.box('dark', '#2a2a2a', -3.0, 3.0, 0.05, 0.2, -0.9, 0.9); I(kit);
    for (const sz of [-1, 1]) deco(M, 0, 1.1, sz * 1.245, 4.6, 1.0, insegna('zi_recuperi'), sz > 0 ? 0 : Math.PI); solidAt(c[0], c[1], 1.3, 3.2, RR + Math.PI / 2, 2); }

  // ---- cortile della ditta e parcheggio del fai-da-te
  mesh(fr(199.5, 200.6));
  { const Fm = fr(195.0, 200.4, F + 0.45); meshGate(Fm, 1.75, 0.05); }                  // cancello aperto, scorso dietro la rete
  ground([P(200.6, 5.4), P(206.2, 5.4), P(206.2, 3.4), P(200.6, 3.4)], '#7a7872', 0.07);
  mesh(fr(206.2, 210.5));
  const C0 = P(210.6, F), C1 = [812.4, 731.6], C2 = [816.6, 746.5];
  mesh(frameAB(C0, C1, [820, 718])); mesh(frameAB(C1, C2, [826, 735]));
  { const p = P(208.4, F + 0.6), g = new THREE.CylinderGeometry(0.13, 0.15, 0.75, 12); geo(kit, 'metal', g, '#c22a22', p[0], 0.375, -p[1]); const c = new THREE.SphereGeometry(0.15, 10, 6, 0, 6.29, 0, 1.6); geo(kit, 'metal', c, '#c22a22', p[0], 0.75, -p[1]); solidAt(p[0], p[1], 0.2, 0.2, 0, 1); } // idrante
  { const Fb = frameAB(C1, C2, [826, 735]); deco(Fb.M, Fb.L * 0.5, 1.25, -0.03, 3.4, 0.85, insegna('zi_brico_banner'), Math.PI); deco(Fb.M, Fb.L * 0.5, 1.25, 0.03, 3.4, 0.85, insegna('zi_brico_banner'), 0); }
  const PARK = [P(199.6, 6.1), C0, C1, C2, [817.0, 772], [812.8, 798], [821.6, 815.0], [813.4, 814.0], [784.4, 810.6], [792.5, 745.5], [766.2, 741.8], P(199.6, 42)];
  ground(PARK, '#6c6b67', 0.05);
  ground([[756.5, 744.5], [766.2, 741.8], [752.9, 838.9], [742, 845], [728.2, 815.3], [736.1, 756.5]], '#74736e', 0.045); // cortile fra i capannoni
  // stalli a spina lungo il fianco est del capannone lungo e lungo il bordo verso la rotatoria
  const SE = [792.5, 745.5], NE = [779.5, 849.9], dE = [(NE[0] - SE[0]) / 105.2, (NE[1] - SE[1]) / 105.2], nE = [0.9923, 0.1236];
  const along = (u, d) => [SE[0] + dE[0] * u + nE[0] * d, SE[1] + dE[1] * u + nE[1] * d];
  // fronte sud del fai-da-te: u verso est dall'angolo col capannone lungo, d verso il parcheggio
  const B0 = [784.4, 810.6], dF = [(813.4 - 784.4) / 29.2, (814.0 - 810.6) / 29.2], nF = [dF[1], -dF[0]], rF = Math.atan2(dF[1], dF[0]);
  const front = (u, d) => [B0[0] + dF[0] * u + nF[0] * d, B0[1] + dF[1] * u + nF[1] * d];
  for (let u = 14; u <= 54; u += 2.5) seg(along(u, 4.5), along(u, 9.5));
  for (let u = 14; u <= 59; u += 2.5) seg(along(u, 17), along(u, 22));
  seg(along(14, 9.5), along(54, 9.5)); seg(along(14, 17), along(59, 17));
  for (let u = 10.8; u <= 17.0; u += 1.0) seg(front(u, 3.4), front(u, 7.6), 0.5); // zebratura davanti all'ingresso
  { const cols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#1c1c1e', '#9aa0a6', '#2f55a0', '#d8d8d4'], rot = Math.atan2(nE[1], nE[0]);
    let k = 0; for (const [u, d] of [[16.2, 7], [21.2, 7], [36.2, 7], [38.7, 7], [46.2, 7], [51.2, 7], [18.7, 19.5], [26.2, 19.5], [36.2, 19.5], [43.7, 19.5], [53.7, 19.5], [58.2, 19.5]]) {
      const p = along(u, d), m = makeCarModel(cols[k % cols.length]), a = Math.atan2(nE[0], -nE[1]) + (k % 3 === 0 ? Math.PI : 0); k++;
      m.position.set(p[0], 0.06, -p[1]); m.rotation.y = a; addStaticCar(m); solidAt(p[0], p[1], 0.95, 2.2, a, 1.4); } void rot; }
  // lampioni del parcheggio (pali alti col corpo LED)
  for (const p of [along(20, 13.2), along(45, 13.2), front(23.5, 13.5), front(3, 13), along(-4, 6)]) {
    const g = new THREE.CylinderGeometry(0.07, 0.1, 9, 8); geo(kit, 'metal', g, '#8d9297', p[0], 4.5, -p[1]); const M = placeM(p[0], p[1], Math.atan2(dE[1], dE[0])); kit.base = M;
    for (const sx of [-1, 1]) { kit.box('metal', '#8d9297', 0, sx * 1.2, 8.8, 8.86, -0.03, 0.03); kit.box('metal', '#5a5e62', sx * 1.2 - 0.4, sx * 1.2 + 0.4, 8.75, 8.9, -0.16, 0.16); kit.box('glass', '#fffbe8', sx * 1.2 - 0.36, sx * 1.2 + 0.36, 8.73, 8.75, -0.13, 0.13); }
    kit.box('matte', '#a9a69d', -0.3, 0.3, 0, 0.5, -0.3, 0.3); I(kit); solidAt(p[0], p[1], 0.3, 0.3, 0, 9); }
  // davanti al fai-da-te: gazebo, bancali di vasi, tavoli delle piante, sacchi di terriccio, arredi, carrelli
  const gazebo = (u, d, s = 4) => { const p = front(u, d), M = placeM(p[0], p[1], rF); kit.base = M; const h = s / 2;
    for (const x of [-h, h]) for (const z of [-h, h]) kit.box('metal', '#e9e9e6', x - 0.04, x + 0.04, 0, 2.4, z - 0.04, z + 0.04);
    kit.box('matte', '#f4f4f0', -h - 0.05, h + 0.05, 2.25, 2.5, -h - 0.05, h + 0.05);
    { const g = new THREE.ConeGeometry(h * 1.42, 1.1, 4, 1, true); g.rotateY(Math.PI / 4); geo(kit, 'matte', g, '#f6f6f2', 0, 3.05, 0); }
    I(kit); for (const x of [-h, h]) for (const z of [-h, h]) { const q = [p[0] + dF[0] * x + nF[0] * z, p[1] + dF[1] * x + nF[1] * z]; solidAt(q[0], q[1], 0.08, 0.08, 0, 2.5); } };
  gazebo(3.0, 5.2); gazebo(7.6, 5.2); gazebo(22.6, 5.6, 3);
  const pots = (u, d) => { const p = front(u, d), M = placeM(p[0], p[1], rF); pallet(M, 0, 0); kit.base = M;
    for (const [dx, dz] of [[-0.35, -0.2], [0.05, -0.2], [0.42, -0.2], [-0.35, 0.22], [0.05, 0.22], [0.42, 0.22]]) { const rr = 0.13 + r() * 0.07, g = new THREE.CylinderGeometry(rr, rr * 0.72, rr * 1.6, 12); geo(kit, 'matte', g, ['#c06a40', '#b45a36', '#d4824e', '#6a6e72'][(dx * 10 + dz * 7 | 0) & 3], dx, 0.14 + rr * 0.8, dz); }
    I(kit); solidAt(p[0], p[1], 0.65, 0.45, rF, 0.6); };
  for (const [u, d] of [[0.9, 2.2], [2.3, 2.2], [0.9, 3.2], [18.9, 2.6], [18.9, 3.6], [9.0, 8.6], [5.6, 8.6]]) pots(u, d);
  const plants = (u, d) => { const p = front(u, d), M = placeM(p[0], p[1], rF); kit.base = M; // tavolo delle piante fiorite
    kit.box('metal', '#9aa0a5', -1.2, 1.2, 0.75, 0.8, -0.5, 0.5); for (const x of [-1.15, 1.15]) for (const z of [-0.45, 0.45]) kit.box('metal', '#9aa0a5', x - 0.02, x + 0.02, 0, 0.75, z - 0.02, z + 0.02);
    for (let i = 0; i < 14; i++) { const x = -1.05 + (i % 7) * 0.35, z = i < 7 ? -0.22 : 0.22, g = new THREE.IcosahedronGeometry(0.14 + r() * 0.05, 1); geo(kit, 'leaf', g, ['#3f7a34', '#d8482a', '#f0c030', '#e070a0', '#ffffff', '#5e8a3a'][i % 6], x, 1.0, z); const pt = new THREE.CylinderGeometry(0.08, 0.06, 0.14, 8); geo(kit, 'matte', pt, '#3a3a3a', x, 0.87, z); }
    I(kit); solidAt(p[0], p[1], 1.2, 0.5, rF, 1); };
  for (const [u, d] of [[3.0, 5.2], [7.6, 5.2], [22.6, 5.6]]) plants(u, d);
  { const p = front(20.4, 2.4), M = placeM(p[0], p[1], rF); pallet(M, 0, 0); kit.base = M; // sacchi di terriccio
    for (let lv = 0; lv < 6; lv++) for (const z of [-0.2, 0.2]) kit.box('matte', lv % 2 ? '#3a6a2e' : '#6a4a2e', -0.55, 0.55, 0.14 + lv * 0.13, 0.26 + lv * 0.13, z - 0.19, z + 0.19); I(kit); solidAt(p[0], p[1], 0.6, 0.4, 0, 1); }
  for (const [u, d] of [[5.0, 1.4], [6.4, 1.4], [5.7, 2.4]]) { const p = front(u, d), M = placeM(p[0], p[1], r() * 3); kit.base = M; // sedie e tavolino da giardino bianchi
    kit.box('matte', '#f2f2ee', -0.23, 0.23, 0.42, 0.46, -0.23, 0.23); kit.box('matte', '#f2f2ee', -0.23, 0.23, 0.46, 0.9, 0.2, 0.24); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) kit.box('matte', '#f2f2ee', x - 0.02, x + 0.02, 0, 0.42, z - 0.02, z + 0.02); I(kit); }
  { const p = front(25.4, 10.2), M = placeM(p[0], p[1], rF); kit.base = M; // ricovero dei carrelli
    for (const x of [-1.8, 1.8]) for (const z of [-0.7, 0.7]) kit.box('metal', '#8f969a', x - 0.04, x + 0.04, 0, 2.2, z - 0.04, z + 0.04); kit.box('glass', '#c8d4da', -1.9, 1.9, 2.2, 2.26, -0.85, 0.85);
    for (let k = 0; k < 6; k++) { const x = -1.4 + k * 0.5; kit.box('metal', '#a9adb0', x - 0.3, x + 0.3, 0.45, 0.95, -0.45, 0.45); for (const z of [-0.4, 0.4]) kit.box('metal', '#6a6e72', x - 0.25, x - 0.2, 0, 0.45, z - 0.02, z + 0.02); kit.box('matte', RED, x - 0.32, x + 0.32, 0.95, 1.0, 0.4, 0.48); }
    I(kit); solidAt(p[0], p[1], 1.9, 0.8, rF, 2.2); }
  // siepe bassa e due betulle lungo il bordo del parcheggio verso la strada di servizio
  { const Fb = frameAB([816.9, 760], [813.6, 790], [830, 775]); kit.base = Fb.M; for (let x = 0.2; x < Fb.L - 0.2;) { const l = 1.4 + r() * 1.2, x1 = Math.min(Fb.L - 0.2, x + l); hedgeBox(kit, x, x1, 0.1, 0.9 + r() * 0.2, -0.5, 0.5, 'box'); x = x1; } I(kit); solidF(Fb, 1); }
  for (const p of [[815.8, 766], [814.2, 784]]) { addTree('aspen', p[0], -p[1], 8, { w: 0.7, tint: leafTint('#6e9a46', 0.66) }); solidAt(p[0], p[1], 0.25, 0.25, 0, 3); }

  // righe bianche
  if (lines.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 }))); }
  I(kit);
}
