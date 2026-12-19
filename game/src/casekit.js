// Pezzi parametrici per le case delle vie residenziali rilevate casa per casa (via Zanella, via Fogazzaro):
// aperture con le cornici, tapparelle, scuri a stecche, portoni, basculanti, balconi con le ringhiere di vari disegni,
// tetti a padiglione e a capanna con gronda, intradosso, travetti a vista e canali, comignoli, pluviali; recinzioni
// lungo una spezzata (ringhiere a lance, a doghe, a greca, rete plastificata, pannelli elettrosaldati, cordoli, pilastri,
// cancelli). Terne di facciata come in casaparco.js: x lungo il muro da sinistra a destra per chi guarda da fuori, z
// verso fuori, y su; il muro è a z = 0 e i pezzi stanno davanti.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot } from './landmarks.js';
import { hedgeBox } from './hedges.js';
import { asRoad } from './asphalt.js';

export const I = (kit) => { kit.base = new THREE.Matrix4(); };
export const geo = (kit, mat, g, c, x, y, z) => { g.translate(x, y, z); kit.add(mat, g, c); };
export const shade = (c, k = 0.86) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// lati di un poligono (dati) con la normale esterna dall'area con segno (robusto anche per le piante concave)
export const framesOf = (poly) => {
  const P = poly.map(W), n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
  return P.map((A, i) => {
    const B = P[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L;
    const N = ar > 0 ? [dz, -dx] : [-dz, dx];
    const F = facadeFrame(A, B, N), inv = F.M.clone().invert();
    const xOf = (px, py) => new THREE.Vector3(px, 0, -py).applyMatrix4(inv).x;
    return { ...F, L, N, i, xOf, A: poly[i], B: poly[(i + 1) % n] };
  });
};
// ascissa locale misurata in metri a partire da un estremo del lato (in dati)
export const fromEnd = (e, P0) => { const P1 = e.A[0] === P0[0] && e.A[1] === P0[1] ? e.B : e.A, x0 = e.xOf(...P0), x1 = e.xOf(...P1), s = Math.sign(x1 - x0); return (u) => x0 + s * u; };
export const extrude = (kit, polyData, h0, h1, mat, color) => {
  const shape = new THREE.Shape(polyData.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h1 - h0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, h0, 0);
  I(kit); kit.add(mat, g, color);
};

// ---------------------------------------------------------------- aperture (x = centro, y = quota del davanzale)
// o.frame telaio, o.glass, o.surround { col, w } cornice in rilievo, o.sill colore del davanzale, o.mull montanti,
// o.shut: { type: 'roller' | 'wood' | 'none', col, closed (0..1) }, o.grate inferriata, o.box cassonetto sporgente
export function win(kit, x, y, w, h, o = {}) {
  const F = o.frame ?? '#ecebe6', G = o.glass ?? '#2e3a44', S = o.shut ?? { type: 'roller', col: '#e6e2d8', closed: 0.4 };
  const sr = o.surround; const d = o.recess ?? 0.0;
  if (sr) { const sw = sr.w ?? 0.12; // cornice in rilievo tutt'intorno
    kit.box('matte', sr.col, x - w / 2 - sw, x - w / 2, y - 0.04, y + h + sw, 0, 0.035); kit.box('matte', sr.col, x + w / 2, x + w / 2 + sw, y - 0.04, y + h + sw, 0, 0.035);
    kit.box('matte', sr.col, x - w / 2 - sw, x + w / 2 + sw, y + h, y + h + sw, 0, 0.035); }
  kit.box('dark', '#1d2226', x - w / 2, x + w / 2, y, y + h, -0.02 - d, -0.01 - d); // fondo del vano
  kit.box('glass', G, x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.05, y + h - 0.05, -0.01 - d, 0.0 - d);
  for (const sx of [-1, 1]) kit.box('matte', F, x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06 * 0, y, y + h, -d, 0.04 - d);
  kit.box('matte', F, x - w / 2, x + w / 2, y, y + 0.06, -d, 0.04 - d); kit.box('matte', F, x - w / 2, x + w / 2, y + h - 0.06, y + h, -d, 0.04 - d);
  const mull = o.mull ?? 1; for (let k = 1; k <= mull; k++) { const xx = x - w / 2 + k * w / (mull + 1); kit.box('matte', F, xx - 0.035, xx + 0.035, y, y + h, -d, 0.03 - d); }
  if (o.transom) kit.box('matte', F, x - w / 2, x + w / 2, y + h - o.transom - 0.03, y + h - o.transom + 0.03, -d, 0.03 - d);
  if (o.sill !== null) kit.box('matte', o.sill ?? '#d9d6cf', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.07, y - 0.01, -0.02, 0.07);
  if (S.type === 'roller') { // avvolgibile abbassato in parte, con le guide e il terminale
    const y0 = y + h * (1 - (S.closed ?? 0.4)), c = S.col;
    if (y0 < y + h - 0.02) {
      kit.box('matte', c, x - w / 2 + 0.03, x + w / 2 - 0.03, y0, y + h, 0.01 - d, 0.035 - d);
      for (let yy = y0 + 0.055; yy < y + h; yy += 0.055) kit.box('matte', shade(c, 0.82), x - w / 2 + 0.03, x + w / 2 - 0.03, yy - 0.007, yy, 0.035 - d, 0.04 - d);
      kit.box('matte', shade(c, 0.9), x - w / 2 + 0.03, x + w / 2 - 0.03, y0 - 0.035, y0, 0.01 - d, 0.045 - d);
    }
    for (const sx of [-1, 1]) kit.box('metal', o.guide ?? '#a9adb0', x + sx * (w / 2 - 0.02) - 0.018, x + sx * (w / 2 - 0.02) + 0.018, y, y + h, 0.01 - d, 0.045 - d);
    if (o.box) kit.box('matte', o.box, x - w / 2 - 0.02, x + w / 2 + 0.02, y + h, y + h + 0.24, 0, 0.12);
  } else if (S.type === 'wood' && S.closed === true) { // scuri a stecche chiusi dentro il vano, con la battuta in mezzo
    kit.box('matte', S.col, x - w / 2 + 0.04, x + w / 2 - 0.04, y + 0.03, y + h - 0.03, 0.0, 0.045);
    for (let yy = y + 0.1; yy < y + h - 0.05; yy += 0.08) kit.box('matte', shade(S.col, 0.78), x - w / 2 + 0.08, x + w / 2 - 0.08, yy - 0.012, yy, 0.045, 0.055);
    kit.box('matte', shade(S.col, 0.7), x - 0.015, x + 0.015, y + 0.03, y + h - 0.03, 0.045, 0.06);
  } else if (S.type === 'wood') { // scuri a stecche aperti contro il muro
    for (const sx of [-1, 1]) {
      const xa = x + sx * (w / 2 + 0.02), xb = x + sx * (w / 2 + 0.02 + w / 2);
      const [l, r] = xa < xb ? [xa, xb] : [xb, xa];
      kit.box('matte', S.col, l, r, y, y + h, 0.02, 0.06);
      for (let yy = y + 0.1; yy < y + h - 0.05; yy += 0.08) kit.box('matte', shade(S.col, 0.78), l + 0.05, r - 0.05, yy - 0.012, yy, 0.06, 0.07);
      kit.box('metal', '#2a2a2a', sx > 0 ? r - 0.05 : l, sx > 0 ? r : l + 0.05, y + h / 2 - 0.02, y + h / 2 + 0.02, 0.06, 0.09); // ferma-scuro
    }
  }
  if (o.grate) {
    for (let xx = x - w / 2 + 0.11; xx < x + w / 2 - 0.05; xx += 0.12) kit.box('metal', o.grate, xx - 0.011, xx + 0.011, y, y + h, 0.06, 0.08);
    for (const yy of [y + 0.12, y + h / 2, y + h - 0.12]) kit.box('metal', o.grate, x - w / 2, x + w / 2, yy - 0.012, yy + 0.012, 0.055, 0.085);
  }
}
// portafinestra a una o due ante (y = quota del pavimento)
export function french(kit, x, y, w, h, o = {}) {
  win(kit, x, y, w, h, { ...o, sill: null, mull: o.mull ?? (w > 1.1 ? 1 : 0), transom: o.transom });
  kit.box('matte', o.sill ?? '#d9d6cf', x - w / 2 - 0.06, x + w / 2 + 0.06, y - 0.04, y + 0.02, -0.02, 0.12);
}
// porta piena o vetrata, con la maniglia e la cornice; o.glazed fascia vetrata, o.panels riquadri, o.canopy pensilina
export function door(kit, x, y, w, h, col, o = {}) {
  kit.box('dark', '#1c1c1c', x - w / 2, x + w / 2, y, y + h, -0.08, -0.06);
  kit.box('matte', col, x - w / 2 + 0.06, x + w / 2 - 0.06, y, y + h - 0.06, -0.06, -0.02);
  if (o.glazed) kit.box('glass', '#33414a', x - w / 2 + 0.2, x + w / 2 - 0.2, y + h * 0.35, y + h - 0.25, -0.025, -0.015);
  if (o.panels) for (const yy of [y + 0.2, y + h * 0.5]) kit.box('matte', shade(col, 0.88), x - w / 2 + 0.16, x + w / 2 - 0.16, yy, yy + h * 0.32, -0.02, -0.005);
  if (o.slats) for (let xx = x - w / 2 + 0.16; xx < x + w / 2 - 0.08; xx += 0.11) kit.box('matte', shade(col, 0.84), xx - 0.008, xx + 0.008, y + 0.05, y + h - 0.1, -0.02, -0.012);
  if (o.side) kit.box('glass', '#33414a', x + w / 2 - 0.02, x + w / 2 + o.side, y + 0.1, y + h - 0.1, -0.06, -0.05); // sopraluce laterale
  for (const sx of [-1, 1]) kit.box('matte', o.frame ?? col, x + sx * w / 2 - 0.06, x + sx * w / 2, y, y + h, -0.06, 0.0);
  kit.box('matte', o.frame ?? col, x - w / 2, x + w / 2, y + h - 0.06, y + h, -0.06, 0.0);
  kit.box('metal', o.handle ?? '#c9cccf', x + w / 2 - 0.2, x + w / 2 - 0.16, y + 0.95, y + (o.bar ? 1.75 : 1.08), -0.02, 0.05);
  kit.box('matte', o.step ?? '#cfcac0', x - w / 2 - 0.12, x + w / 2 + 0.12, Math.max(0, y - 0.16), y + 0.01, -0.02, 0.3); // soglia
  if (o.surround) { const sw = 0.12; kit.box('matte', o.surround, x - w / 2 - sw, x - w / 2, y, y + h + sw, 0, 0.035); kit.box('matte', o.surround, x + w / 2, x + w / 2 + sw, y, y + h + sw, 0, 0.035); kit.box('matte', o.surround, x - w / 2 - sw, x + w / 2 + sw, y + h, y + h + sw, 0, 0.035); }
  if (o.canopy) { const c = o.canopy; // pensilina in lamiera su mensole
    kit.box('metal', c.col, x - w / 2 - c.over, x + w / 2 + c.over, y + h + 0.3, y + h + 0.36, 0, c.depth);
    kit.box('metal', shade(c.col, 0.8), x - w / 2 - c.over, x + w / 2 + c.over, y + h + 0.22, y + h + 0.36, c.depth - 0.04, c.depth);
    for (const sx of [-1, 1]) { const xx = x + sx * (w / 2 + c.over - 0.08); kit.box('metal', c.col, xx - 0.02, xx + 0.02, y + h + 0.0, y + h + 0.3, 0.02, 0.06); }
  }
}
// basculante o sezionale (x0..x1, h)
export function garage(kit, x0, x1, h, col, o = {}) {
  kit.box('matte', col, x0, x1, 0.02, h, 0.0, 0.02); // pannello davanti al filo del muro (niente z-fighting con l'intonaco)
  if (o.ribs ?? true) for (let y = 0.25; y < h - 0.05; y += o.pitch ?? 0.11) kit.box('matte', shade(col, 0.85), x0 + 0.04, x1 - 0.04, y - 0.01, y + 0.01, 0.02, 0.032);
  if (o.vert) for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.12) kit.box('matte', shade(col, 0.82), x - 0.01, x + 0.01, 0.05, h - 0.05, 0.02, 0.032);
  if (o.windows) for (let k = 0; k < o.windows; k++) { const xx = x0 + (x1 - x0) * (k + 0.5) / o.windows; kit.box('glass', '#3a4650', xx - 0.22, xx + 0.22, h - 0.55, h - 0.3, 0.02, 0.035); }
  kit.box('matte', o.frame ?? shade(col, 0.75), x0 - 0.06, x0, 0, h + 0.06, -0.04, 0.03); kit.box('matte', o.frame ?? shade(col, 0.75), x1, x1 + 0.06, 0, h + 0.06, -0.04, 0.03);
  kit.box('matte', o.frame ?? shade(col, 0.75), x0 - 0.06, x1 + 0.06, h, h + 0.06, -0.04, 0.03);
  kit.box('metal', '#9a9ea2', (x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, 0.9, 0.94, 0.02, 0.06);
}
// ringhiera di balcone o di scala tra x0 e x1 al filo z; style 'bars' | 'hbars' | 'greca' | 'slats' | 'glass' | 'spear'
export function rail(kit, x0, x1, y, z, h, col, style = 'bars', o = {}) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  const L = x1 - x0, t = o.t ?? 0.012;
  kit.box('metal', col, x0, x1, y + h - 0.045, y + h, z - 0.025, z + 0.025);                     // corrimano
  if (style !== 'glass') kit.box('metal', col, x0, x1, y + 0.06, y + 0.09, z - 0.012, z + 0.012); // traverso basso
  const posts = Math.max(1, Math.round(L / (o.postStep ?? 1.4)));
  for (let k = 0; k <= posts; k++) { const x = x0 + L * k / posts; kit.box('metal', col, x - 0.022, x + 0.022, y, y + h, z - 0.022, z + 0.022); }
  if (style === 'bars' || style === 'spear') for (let x = x0 + 0.06; x < x1 - 0.03; x += o.step ?? 0.12) kit.box('metal', col, x - t, x + t, y + 0.06, y + h - 0.03, z - t, z + t);
  if (style === 'hbars') for (let yy = y + 0.12; yy < y + h - 0.08; yy += o.step ?? 0.13) kit.box('metal', col, x0, x1, yy - 0.012, yy + 0.012, z - 0.012, z + 0.012);
  if (style === 'slats') for (let x = x0 + 0.05; x < x1 - 0.03; x += o.step ?? 0.13) kit.box('metal', col, x - 0.04, x + 0.04, y + 0.06, y + h - 0.03, z - 0.008, z + 0.008);
  if (style === 'glass') { kit.box('glass', o.glass ?? '#b9c9cf', x0 + 0.03, x1 - 0.03, y + 0.04, y + h - 0.06, z - 0.008, z + 0.008); }
  if (style === 'greca') { // riquadri sfalsati di piatti saldati (disegno anni Sessanta)
    for (let x = x0, k = 0; x < x1 - 0.1; x += 0.5, k++) {
      const ya = y + 0.14 + (k % 2) * 0.18, yb = ya + 0.32, xb = Math.min(x1 - 0.03, x + 0.42);
      for (const yy of [ya, yb]) kit.box('metal', col, x + 0.04, xb, yy - 0.012, yy + 0.012, z - 0.01, z + 0.01);
      for (const xx of [x + 0.04, xb]) kit.box('metal', col, xx - 0.012, xx + 0.012, ya, yb, z - 0.01, z + 0.01);
      kit.box('metal', col, x + 0.04, x + 0.06, y + 0.09, ya, z - 0.01, z + 0.01);
    }
    kit.box('metal', col, x0, x1, y + h * 0.82 - 0.012, y + h * 0.82 + 0.012, z - 0.01, z + 0.01);
  }
}
// balcone a sbalzo: soletta x0..x1 alla quota y, profondità d, ringhiera sui tre lati
export function balcony(kit, x0, x1, y, d, o = {}) {
  const sl = o.slab ?? '#d6d2c8', rc = o.rail ?? '#3a3a38', st = o.style ?? 'bars', rh = o.h ?? 1.0;
  kit.box('matte', sl, x0, x1, y - 0.16, y, 0, d);
  kit.box('matte', shade(sl, 0.9), x0, x1, y - 0.18, y - 0.16, d - 0.05, d); // gocciolatoio
  if (o.parapet) { kit.box('plaster', o.parapet, x0, x1, y, y + rh, d - 0.12, d); for (const x of [x0, x1 - 0.12]) kit.box('plaster', o.parapet, x, x + 0.12, y, y + rh, 0, d); return; }
  rail(kit, x0 + 0.04, x1 - 0.04, y, d - 0.05, rh, rc, st, o);
  if (o.sides !== false) for (const x of [x0 + 0.05, x1 - 0.05]) {
    kit.box('metal', rc, x - 0.025, x + 0.025, y + rh - 0.045, y + rh, 0, d - 0.05);
    if (st === 'bars' || st === 'slats' || st === 'spear') for (let z = 0.1; z < d - 0.08; z += o.step ?? 0.12) kit.box('metal', rc, x - 0.012, x + 0.012, y + 0.06, y + rh - 0.03, z - 0.012, z + 0.012);
    if (st === 'hbars') for (let yy = y + 0.12; yy < y + rh - 0.08; yy += o.step ?? 0.13) kit.box('metal', rc, x - 0.012, x + 0.012, yy - 0.012, yy + 0.012, 0, d - 0.05);
    if (st === 'glass') kit.box('glass', '#b9c9cf', x - 0.008, x + 0.008, y + 0.04, y + rh - 0.06, 0.05, d - 0.08);
    if (st === 'greca') kit.box('metal', rc, x - 0.012, x + 0.012, y + rh * 0.82 - 0.012, y + rh * 0.82 + 0.012, 0, d - 0.05);
  }
  if (o.pots) for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.55) { // fioriere sulla ringhiera
    kit.box('matte', '#b5643c', x - 0.2, x + 0.2, y + rh - 0.24, y + rh - 0.04, d - 0.02, d + 0.16);
    hedgeBox(kit, x - 0.24, x + 0.24, y + rh - 0.06, y + rh + 0.22, d - 0.04, d + 0.2, Math.abs(Math.sin(x * 7.3)) > 0.8 ? 'barberry' : 'box', { ends: [true, true] });
  }
}
export const plinth = (kit, x0, x1, h, col, z = 0.04) => kit.box('matte', col, x0, x1, 0, h, 0, z);
export const band = (kit, x0, x1, y, h, col, z = 0.06) => kit.box('matte', col, x0, x1, y, y + h, 0, z);
export const pipe = (kit, x, y0, y1, col = '#6b4f3a', z = 0.1) => { kit.box('metal', col, x - 0.045, x + 0.045, y0, y1, z - 0.045, z + 0.045); kit.box('metal', col, x - 0.05, x + 0.05, y0, y0 + 0.25, z - 0.05, z + 0.2); };
export function lampW(kit, x, y, col = '#2e3133') { kit.box('metal', col, x - 0.09, x + 0.09, y, y + 0.22, 0, 0.12); kit.box('glass', '#fff3d0', x - 0.07, x + 0.07, y + 0.03, y + 0.18, 0.12, 0.14); }
export function ac(kit, x, y, o = {}) { // unità esterna del condizionatore
  kit.box('matte', o.col ?? '#e9e9e6', x - 0.42, x + 0.42, y, y + 0.58, 0.05, 0.35);
  const g = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#3a3d40', x - 0.1, y + 0.29, 0.355);
  if (o.wall !== false) for (const sx of [-1, 1]) kit.box('metal', '#9a9ea2', x + sx * 0.3 - 0.02, x + sx * 0.3 + 0.02, y - 0.04, y, 0, 0.38);
}

// ---------------------------------------------------------------- tetti
// rettangolo orientato di un gruppo di punti dati; ob.M porta x lungo il lato lungo
export const obOf = (ptsData) => obb(ptsData.map(W));
// tetto a padiglione o a capanna con la fascia di gronda, l'intradosso, i travetti a vista e i canali colorati
export function roof(kit, ptsData, h, o = {}) {
  const ob = o.ob ?? obOf(ptsData), eave = o.eave ?? 0.7, pitch = o.pitch ?? 0.35, gable = !!o.gable;
  hipRoof(kit, 'roof', o.col ?? '#a35a3e', ob, h, { eave, pitch, gable, gableMat: 'plaster', gableColor: o.wall ?? '#e8e4da' });
  kit.base = ob.M; const e = h - eave * pitch, X = ob.L / 2 + eave, Z = ob.W / 2 + eave, fc = o.fascia ?? '#5a4636', fh = o.fasciaH ?? 0.2;
  const sides = gable ? [Z] : [Z, X];
  // fascia di gronda
  kit.box('matte', fc, -X, X, e - fh, e + 0.02, Z - 0.05, Z + 0.01); kit.box('matte', fc, -X, X, e - fh, e + 0.02, -Z - 0.01, -Z + 0.05);
  if (!gable) { kit.box('matte', fc, X - 0.05, X + 0.01, e - fh, e + 0.02, -Z, Z); kit.box('matte', fc, -X - 0.01, -X + 0.05, e - fh, e + 0.02, -Z, Z); }
  else { // sporti di testa inclinati sul timpano
    const rh = Z * pitch;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const len = Math.hypot(Z, rh), g = new THREE.BoxGeometry(0.06, fh + 0.06, len); g.rotateX(sz * Math.atan2(rh, Z)); geo(kit, 'matte', g, fc, sx * X, e + rh / 2 - fh / 2 + 0.03, sz * Z / 2);
    }
  }
  const sc = o.soffit ?? shade(o.wall ?? '#e8e4da', 0.92);
  if (!o.rafters) kit.box('matte', sc, -X + 0.05, X - 0.05, e - fh - 0.005, e - fh + 0.01, -Z + 0.05, Z - 0.05); // intradosso piatto
  else { // travetti in legno a vista sotto lo sporto e tavolato
    const rc = o.rafters, inX = ob.L / 2, inZ = ob.W / 2;
    for (const sz of [-1, 1]) {
      kit.box('matte', shade(rc, 1.08), -X, X, e - 0.03, e + 0.0, sz > 0 ? inZ : -Z, sz > 0 ? Z : -inZ); // tavolato
      for (let x = -X + 0.3; x < X - 0.2; x += o.rafterStep ?? 0.6) kit.box('matte', rc, x - 0.05, x + 0.05, e - 0.14, e - 0.03, sz > 0 ? inZ - 0.2 : -Z + 0.02, sz > 0 ? Z - 0.02 : -inZ + 0.2);
    }
    if (!gable) for (const sx of [-1, 1]) { kit.box('matte', shade(rc, 1.08), sx > 0 ? inX : -X, sx > 0 ? X : -inX, e - 0.03, e, -inZ, inZ); for (let z = -inZ + 0.3; z < inZ - 0.2; z += o.rafterStep ?? 0.6) kit.box('matte', rc, sx > 0 ? inX - 0.2 : -X + 0.02, sx > 0 ? X - 0.02 : -inX + 0.2, e - 0.14, e - 0.03, z - 0.05, z + 0.05); }
  }
  // canali di gronda tondi
  const gc = o.gutter ?? '#6b4f3a';
  for (const sz of [-1, 1]) { const g = new THREE.CylinderGeometry(0.07, 0.07, 2 * X, 8, 1, true); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, gc, 0, e - 0.06, sz * (Z + 0.07)); }
  if (!gable && o.gutterEnds !== false) for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(0.07, 0.07, 2 * Z, 8, 1, true); g.rotateX(Math.PI / 2); geo(kit, 'metal', g, gc, sx * (X + 0.07), e - 0.06, 0); }
  // colmo in coppi
  const rh = Math.min(ob.W / 2 + eave, gable ? 99 : ob.L / 2 + eave) * pitch, rl = gable ? X : Math.max(0, X - Z);
  if (o.ridge !== false && rl > 0.05) { const g = new THREE.CylinderGeometry(0.11, 0.11, 2 * rl, 8, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); geo(kit, 'roof', g, shade(o.col ?? '#a35a3e', 0.92), 0, e + rh - 0.02, 0); }
  I(kit);
  return { e, top: e + rh, ob };
}
// solaio piano con la fascia (cornicione) e la guaina
export function flatRoof(kit, ptsData, h, o = {}) {
  const P = ptsData.map(W), shape = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: o.th ?? 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, h, 0); I(kit); kit.add('matte', g, o.top ?? '#77736c');
  const over = o.over ?? 0.35, fc = o.fascia ?? '#e9e8e2';
  for (const e of framesOf(ptsData)) { kit.base = e.M; kit.box('matte', fc, -over, e.L + over, h - (o.fasciaH ?? 0.1), h + (o.th ?? 0.3) + (o.parapet ?? 0.05), 0, over); kit.box('matte', o.soffit ?? fc, -over, e.L + over, h - (o.fasciaH ?? 0.1) - 0.01, h - (o.fasciaH ?? 0.1), 0, over); }
  I(kit);
}
// comignolo: canna intonacata, testa e cappello (style 'cotto' a due falde in coppi, 'slab' lastra su pilastrini, 'hood' cappa in lamiera)
export function chimney(kit, x, y, y0, h, o = {}) {
  const w = o.w ?? 0.6, d = o.d ?? 0.5, c = o.col ?? '#e8e4da';
  kit.base = new THREE.Matrix4().makeRotationY(o.rot ?? 0).setPosition(x, 0, -y);
  kit.box('plaster', c, -w / 2, w / 2, y0, h - 0.4, -d / 2, d / 2);
  kit.box('matte', o.band ?? shade(c, 0.9), -w / 2 - 0.04, w / 2 + 0.04, h - 0.45, h - 0.38, -d / 2 - 0.04, d / 2 + 0.04);
  const st = o.style ?? 'cotto';
  if (st === 'cotto') {
    for (const sx of [-1, 1]) kit.box('plaster', c, sx * w / 2 - (sx > 0 ? 0.12 : 0), sx * w / 2 + (sx < 0 ? 0.12 : 0), h - 0.38, h, -d / 2, d / 2);
    kit.box('plaster', c, -w / 2, w / 2, h - 0.38, h, -0.06, 0.06);
    for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(w + 0.2, 0.05, d / 2 + 0.16); g.rotateX(sz * 0.42); geo(kit, 'roof', g, o.cap ?? '#a35a3e', 0, h + 0.1, sz * (d / 4 + 0.04)); }
  } else if (st === 'slab') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('plaster', c, sx * w / 2 - 0.08 * (sx > 0 ? 1 : 0), sx * w / 2 + 0.08 * (sx < 0 ? 1 : 0), h - 0.38, h, sz * d / 2 - 0.08 * (sz > 0 ? 1 : 0), sz * d / 2 + 0.08 * (sz < 0 ? 1 : 0));
    kit.box('matte', o.cap ?? '#cfcac0', -w / 2 - 0.1, w / 2 + 0.1, h, h + 0.07, -d / 2 - 0.1, d / 2 + 0.1);
  } else if (st === 'hood') {
    kit.box('plaster', c, -w / 2, w / 2, h - 0.38, h, -d / 2, d / 2);
    const g = new THREE.ConeGeometry(Math.max(w, d) * 0.72, 0.32, 4); g.rotateY(Math.PI / 4); geo(kit, 'metal', g, o.cap ?? '#7d7f80', 0, h + 0.3, 0);
    for (const sx of [-1, 1]) kit.box('metal', '#7d7f80', sx * w * 0.3 - 0.015, sx * w * 0.3 + 0.015, h, h + 0.18, -0.015, 0.015);
  }
  I(kit);
}
// antenna TV sul tetto
export function antenna(kit, x, y, y0, h = 2.2) {
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  kit.box('metal', '#9a9ea2', -0.02, 0.02, y0, y0 + h, -0.02, 0.02);
  for (const [yy, l] of [[y0 + h - 0.1, 0.9], [y0 + h - 0.5, 0.7]]) { kit.box('metal', '#9a9ea2', -l / 2, l / 2, yy - 0.01, yy + 0.01, -0.01, 0.01); for (let x = -l / 2 + 0.05; x <= l / 2; x += 0.12) kit.box('metal', '#9a9ea2', x - 0.006, x + 0.006, yy - 0.01, yy + 0.01, -0.18, 0.18); }
  I(kit);
}

// ---------------------------------------------------------------- recinzioni lungo una spezzata (dati); il lato "fuori" è a destra di P0→P1
// segs: punti dati; style: 'spear' | 'flatbars' | 'greca' | 'chain' | 'mesh3d' | 'kerb' ; o.kerb { h, col, w }, o.h, o.col, o.barW
export function fence(kit, col, pts, style, o = {}) {
  const kh = o.kerb?.h ?? 0.25, kc = o.kerb?.col ?? '#c4c0b6', H = o.h ?? 1.1, c = o.col ?? '#3a2e26', kw = o.kerb?.w ?? 0.22;
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) continue;
    const a = Math.atan2(B[1] - A[1], B[0] - A[0]);
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); // x lungo il tratto
    if (kh > 0) { kit.box('matte', kc, 0, L, 0, kh, -kw / 2, kw / 2); kit.box('matte', shade(kc, 0.92), 0, L, kh, kh + 0.03, -kw / 2 - 0.02, kw / 2 + 0.02); }
    const y = kh + (kh > 0 ? 0.03 : 0);
    if (style === 'spear' || style === 'flatbars') {
      const step = o.step ?? (style === 'spear' ? 0.12 : 0.11), pl = o.postStep ?? 2.0;
      for (let x = 0.06; x < L - 0.03; x += step) {
        if (style === 'spear') { kit.box('metal', c, x - 0.011, x + 0.011, y, y + H, -0.011, 0.011); const g = new THREE.ConeGeometry(0.03, 0.1, 4); geo(kit, 'metal', g, c, x, y + H + 0.05, 0); }
        else { const bw = o.barW ?? 0.035; kit.box('metal', c, x - bw, x + bw, y, y + H, -Math.min(0.007, bw), Math.min(0.007, bw)); } // piatti (o.barW: bacchette sottili)
      }
      for (const yy of [y + 0.1, y + H - (style === 'spear' ? 0.12 : 0.04)]) kit.box('metal', c, 0, L, yy - 0.02, yy + 0.02, -0.018, 0.018);
      for (let x = 0; x <= L + 0.01; x += pl) kit.box('metal', c, Math.min(x, L) - 0.03, Math.min(x, L) + 0.03, y, y + H + 0.04, -0.03, 0.03);
    } else if (style === 'greca') {
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      rail(kit, 0, L, y, 0, H, c, 'greca', { postStep: o.postStep ?? 2.2 });
    } else if (style === 'chain') { // rete plastificata verde a maglie romboidali su paletti a T
      const g = new THREE.PlaneGeometry(L, H); g.translate(L / 2, y + H / 2, 0); kit.add('glass', g, o.mesh ?? '#3d5a3a'); // reso come velo scuro
      for (let x = 0; x <= L + 0.01; x += o.postStep ?? 2.5) kit.box('metal', c, Math.min(x, L) - 0.025, Math.min(x, L) + 0.025, 0, y + H + 0.05, -0.025, 0.025);
      for (const yy of [y + 0.05, y + H / 2, y + H]) kit.box('metal', c, 0, L, yy - 0.006, yy + 0.006, -0.006, 0.006);
      for (let x = 0.15; x < L; x += 0.15) kit.box('metal', o.mesh ?? '#3d5a3a', x - 0.004, x + 0.004, y, y + H, -0.004, 0.004);
    } else if (style === 'mesh3d') { // pannelli elettrosaldati con le pieghe, montanti piatti
      const pw = 2.5;
      for (let x = 0; x < L - 0.02; x += pw) {
        const xb = Math.min(L, x + pw);
        for (let xx = x + 0.1; xx < xb - 0.02; xx += 0.2) kit.box('metal', c, xx - 0.0045, xx + 0.0045, y + 0.02, y + H, -0.005, 0.005);
        for (const yy of [y + 0.03, y + 0.05 + H * 0.33, y + 0.05 + H * 0.66, y + H - 0.01]) kit.box('metal', c, x, xb, yy - 0.004, yy + 0.004, -0.004, 0.004);
        for (const yy of [y + 0.25, y + H * 0.62]) kit.box('metal', c, x, xb, yy - 0.04, yy + 0.04, 0.02, 0.028); // piega a V
        kit.box('metal', c, x - 0.03, x + 0.03, 0, y + H + 0.05, -0.04, 0.04);
      }
      kit.box('metal', c, L - 0.03, L + 0.03, 0, y + H + 0.05, -0.04, 0.04);
    }
    I(kit);
    const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2;
    if (o.solid !== false) col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.12, a), y + H);
  }
}
// pilastro quadrato intonacato o in cemento con il cappello
export function pier(kit, col, x, y, rot, o = {}) {
  const w = o.w ?? 0.4, h = o.h ?? 1.4, c = o.col ?? '#d8d4ca';
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  kit.box(o.mat ?? 'plaster', c, -w / 2, w / 2, 0, h, -w / 2, w / 2);
  kit.box('matte', o.cap ?? shade(c, 0.9), -w / 2 - 0.04, w / 2 + 0.04, h, h + 0.06, -w / 2 - 0.04, w / 2 + 0.04);
  if (o.box) { kit.box('dark', '#2a2c2e', -0.17, 0.17, 1.0, 1.3, -w / 2 - 0.03, -w / 2); kit.box('metal', '#8a8f93', -0.12, 0.12, 1.26, 1.28, -w / 2 - 0.05, -w / 2 - 0.03); }
  if (o.bell) kit.box('metal', '#9aa0a5', -0.06, 0.06, 1.35, 1.5, -w / 2 - 0.03, -w / 2);
  I(kit); col.addPolygon(boxPolyRot(x, -y, w / 2, w / 2, rot), h);
}
// cancello tra due punti (dati): 'bars' a sbarre, 'sliding' scorrevole a pannelli pieni, 'mesh' elettrosaldato
export function gate(kit, col, A, B, style, o = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]), H = o.h ?? 1.3, c = o.col ?? '#3a2e26', y = o.y ?? 0.05;
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  kit.box('metal', c, 0.02, L - 0.02, y, y + 0.05, -0.025, 0.025); kit.box('metal', c, 0.02, L - 0.02, y + H - 0.05, y + H, -0.025, 0.025);
  for (const x of [0.04, L - 0.04]) kit.box('metal', c, x - 0.03, x + 0.03, y, y + H, -0.03, 0.03);
  if (o.leaves === 2) kit.box('metal', c, L / 2 - 0.03, L / 2 + 0.03, y, y + H, -0.03, 0.03);
  if (style === 'bars' || style === 'spear') for (let x = 0.12; x < L - 0.08; x += 0.12) { kit.box('metal', c, x - 0.011, x + 0.011, y, y + H, -0.011, 0.011); if (style === 'spear') { const g = new THREE.ConeGeometry(0.03, 0.1, 4); geo(kit, 'metal', g, c, x, y + H + 0.05, 0); } }
  if (style === 'sliding') { kit.box('metal', c, 0.04, L - 0.04, y + 0.05, y + H - 0.05, -0.012, 0.012); for (let x = 0.6; x < L - 0.3; x += 1.0) kit.box('metal', shade(c, 0.8), x - 0.015, x + 0.015, y + 0.05, y + H - 0.05, 0.012, 0.02); kit.box('metal', '#7a7e82', -0.2, L + 0.2, 0, 0.04, -0.04, 0.04); }
  if (style === 'mesh') { for (let x = 0.1; x < L - 0.05; x += 0.2) kit.box('metal', c, x - 0.005, x + 0.005, y, y + H, -0.005, 0.005); for (let yy = y + 0.05; yy < y + H; yy += 0.2) kit.box('metal', c, 0, L, yy - 0.004, yy + 0.004, -0.004, 0.004); }
  if (o.greca) rail(kit, 0.04, L - 0.04, y, 0, H, c, 'greca', { postStep: 99 });
  kit.box('metal', '#9a9ea2', L / 2 - 0.05, L / 2 + 0.05, y + H * 0.55, y + H * 0.6, -0.05, 0.05); // serratura
  if (o.flasher) { kit.box('metal', '#2e3133', L + 0.05, L + 0.25, 0, 1.55, -0.1, 0.1); const g = new THREE.CylinderGeometry(0.07, 0.08, 0.16, 12); geo(kit, 'glass', g, '#ff9a1a', L + 0.15, 1.65, 0); } // colonnina con il lampeggiante
  I(kit);
  if (o.solid !== false) { const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2; col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.1, a), y + H); }
}
// siepe tra due punti dati (dalla linea verso sinistra di A→B per una profondità d)
export function hedgeLine(kit, col, A, B, h, d, kind = 'laurel', off = 0) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  hedgeBox(kit, 0, L, 0, h, -off, -off - d, kind); I(kit); // z locale = -sinistra
  const nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L, cx = (A[0] + B[0]) / 2 + nx * (off + d / 2), cy = (A[1] + B[1]) / 2 + ny * (off + d / 2);
  col.addPolygon(boxPolyRot(cx, -cy, L / 2, d / 2, a), Math.min(h, 2));
}

// ---------------------------------------------------------------- fondi con le texture del gioco
// Come le aree di world.js: stessa texture e tinta. Prato, erba alta e bosco crescono l'erba vera (world.grassSources,
// vedi grass.js); terra e ghiaia hanno la texture dei campi e dei piazzali. Fuori dal gioco (render offline) solo il colore.
const SURF = {
  grass: ['#506535', 'ground', 'grass'], park: ['#4b6a36', 'ground', 'park'], meadow: ['#5a6234', 'ground', 'scrub'],
  woods: ['#3c4a2a', 'ground', 'wood'], soil: ['#6a5c44', 'field', null], dirt: ['#7a6a52', 'ground', null],
  gravel: ['#958d7a', 'gravel', null], whiteGravel: ['#d9d3c4', 'gravel', null], concrete: ['#b8b4aa', 'gravel', null], pavers: ['#9a6a58', 'gravel', null], asphalt: ['#6c6a64', 'gravel', null], porfido: ['#6e6660', 'gravel', null],
  ivy: ['#2f4a24', 'ground', null],
  terrain: ['#4a5135', 'ground', 'base'], // il terreno di base del gioco (world.js): stesso colore, stessa scala della texture, stessa erba
};
export const isSurface = (k) => !!SURF[k];
export function surface(o, pts, kind, y = 0.06) {
  const [color, tk, grassKind] = SURF[kind];
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 8, pos.getZ(i) / 8); // UV in metri/8 come flatGeom
  const map = o.world?.textures?.[tk] || null;
  const mt = new THREE.MeshStandardMaterial({ color, map, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 });
  const m = new THREE.Mesh(g, kind === 'asphalt' ? asRoad(mt, 'tar') : mt); // l'asfalto ha la stessa superficie delle strade
  m.receiveShadow = true; o.scene.add(m);
  if (grassKind) o.world?.grassSources?.push({ mesh: m, kind: grassKind, flat: y < -0.1 }); // prati ribassati: nella maschera dell'erba vanno schiacciati (grass.js)
  else if (y < -0.1) o.world?.grassSources?.push({ mesh: m, kind: 'none', flat: true, block: true }); // pavimentazione ribassata: toglie l'erba del prato di base sotto
  return m;
}
// superficie a quote variabili (scarpate, rampe, strade in trincea): righe di punti [x, y, quota] in dati, tutte con lo
// stesso numero di punti; lift la solleva sul suolo. L'erba la prende dalla maschera schiacciata e la quota da groundY.
export function sheet(o, rows, kind, lift = 0.03, color = null) {
  const [c0, tk, grassKind] = SURF[kind], n = rows[0].length, P = [], U = [], ix = [];
  const b = kind === 'terrain' ? o.world?.map?.bounds : null, tW = b ? b.maxX - b.minX + 1600 : 0, tH = b ? b.maxY - b.minY + 1600 : 0, tcx = b ? (b.minX + b.maxX) / 2 : 0, tcy = b ? (b.minY + b.maxY) / 2 : 0;
  for (const r of rows) for (const [x, y, h] of r) { P.push(x, h + lift, -y); if (b) U.push((x - tcx) / tW + 0.5, (y - tcy) / tH + 0.5); else U.push(x / 8, -y / 8); } // terreno: UV come groundGeometry (la texture è ripetuta W/10 volte)
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i);
  if (up < 0) { for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); }
  const mt = new THREE.MeshStandardMaterial({ color: color ?? c0, map: o.world?.textures?.[tk] || null, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 });
  const m = new THREE.Mesh(g, kind === 'asphalt' ? asRoad(mt, 'tar') : mt);
  m.receiveShadow = true; o.scene.add(m);
  if (grassKind) o.world?.grassSources?.push({ mesh: m, kind: grassKind, flat: true });
  else if (rows.some((r) => r.some(([, , h]) => h < -0.1))) o.world?.grassSources?.push({ mesh: m, kind: 'none', flat: true, block: true }); // strade e cortili ribassati: niente erba sopra
  return m;
}

// ---------------------------------------------------------------- filare di vite (guyot / cordone speronato)
// Da A a B (dati): ceppi storti ogni ~1 m, cordone sul primo filo, pali ogni 6 m, tre fili, la chioma di foglie come le siepi
// (ciuffi di foglie su un nucleo scuro, interrotta qua e là, più bassa e rada dove la vite è giovane).
export function vineRow(kit, col, A, B, rnd, o = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 2) return;
  const a = Math.atan2(B[1] - A[1], B[0] - A[0]), M = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  const top = o.top ?? 1.75, cord = o.cord ?? 0.85, post = o.post ?? '#8a7a62';
  kit.base = M;
  for (let x = 0; x <= L + 0.01; x += 6) { const xx = Math.min(x, L - 0.05); kit.box('matte', post, xx - 0.04, xx + 0.04, 0, top + 0.1, -0.04, 0.04); }
  for (const yy of [cord, cord + 0.4, top - 0.05]) kit.box('metal', '#9a9ea2', 0, L, yy, yy + 0.008, -0.004, 0.004);
  for (let x = 0.5 + rnd() * 0.3; x < L - 0.3; x += 0.95 + rnd() * 0.2) { // ceppo storto e cordone
    const lean = (rnd() - 0.5) * 0.12, g = new THREE.CylinderGeometry(0.03, 0.05, cord, 5, 2, true);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / cord + 0.5; p.setX(i, p.getX(i) + Math.sin(t * 3 + x) * 0.03 + lean * t); }
    g.translate(0, cord / 2, 0); g.translate(x, 0, 0); kit.add('matte', g, '#4a3a2c');
    const c = new THREE.CylinderGeometry(0.022, 0.03, 0.95, 5, 1, true); c.rotateZ(Math.PI / 2); c.translate(x + 0.45 + lean, cord + 0.02, 0); kit.add('matte', c, '#54422f');
  }
  let x = 0.2;
  while (x < L - 0.3) { // chioma a tratti
    const len = Math.min(L - 0.2 - x, 2.5 + rnd() * 4), h1 = top + (rnd() - 0.5) * 0.2, w = 0.22 + rnd() * 0.08, young = rnd() < 0.08;
    hedgeBox(kit, x, x + len, cord + 0.05, 1.2 + (young ? h1 - 0.45 - 1.2 : h1 - 1.2) / 0.55, -w, w, 'vine', { ends: [true, true], dens: young ? 0.5 : 1 });
    x += len + (rnd() < 0.35 ? 0.15 + rnd() * 0.5 : 0.02);
  }
  kit.base = new THREE.Matrix4();
  if (col) { const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2; col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.3, a), 1.6); }
}
