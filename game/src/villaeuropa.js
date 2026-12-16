// Villa d'angolo fra via Marconi e Quartiere Europa (OSM 367670357), accanto al supermercato (rilievo Street View 2023,
// foto usate solo come riferimento visivo; nomi generici).
//  Casa anni '80 a gradoni: tre corpi bianchi di due piani con i tetti in lamiera grigio scuro quasi piatti a quote
//  diverse, gronde profonde con la fascia scura e il sottogronda chiaro; vetrate a tutta altezza coi montanti bianchi
//  sull'angolo verso l'incrocio e sul corpo a denti di sega a est, finestre a nastro coi telai antracite, avvolgibili
//  antracite, il balcone con la ringhiera scura, la colonna tonda grigia che regge lo sporto verso via Marconi, il
//  camino alto bianco col cappello scuro.
//  Lotto (villaEuropaLot, catena di Quartiere Europa): muro antracite col coronamento più chiaro e i pilastri, cancello
//  scorrevole e cancelletto a doghe chiare diagonali a spina, civico "1", cassetta delle lettere, citofono, armadio dei
//  contatori; dietro, siepe di lauro e fotinia, l'acero giapponese rosso davanti alle vetrate, il carpino colonnare
//  sull'angolo con la siepe che gira da via Marconi, il viale in masselli e il SUV scuro parcheggiato fuori.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, boxPolyRot, mulberry } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { hedgeBox } from './hedges.js';
import { addTree, leafTint } from './trees.js';
import { insegna } from './insegne.js';
import { extrude } from './concessionaria.js';

export const VILLA_ID = 367670357;

// pianta OSM divisa in tre corpi: sud (vetrata d'angolo, tetto medio), nord (il più alto, col camino), est (denti di sega, il più basso)
const SOUTH = [[470.95, 455], [471.9, 446.2], [475.3, 443.9], [478.6, 444.7], [485.5, 450.8], [485.7, 453.5], [485.45, 455]];
const NORTH = [[470.95, 455], [485.45, 455], [484.0, 463.8], [483.3, 468.2], [480.3, 470.7], [469.4, 469.3]];
const EAST = [[484.0, 463.8], [487.1, 461.9], [486.1, 460.1], [487.6, 459.1], [486.3, 457.5], [487.7, 456.6], [485.7, 453.5]];
const CHIMNEY = [481.2, 458.5];

const WHITE = '#efeeea', GREYW = '#dcdcd8', PLINTH = '#8e9296', FRAME = '#3a3e42', MULL = '#ebeae5', GLASS = '#33404a';
const ROOF = '#45494d', FASCIA = '#2f3337', SOFFIT = '#d6d6d2', PIPE = '#3b3f43';
const PITCH = 0.09, EAVE = 1.25;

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

// ---------------------------------------------------------------- pezzi di facciata (terna corrente, muro a z = 0)
function win(kit, x, y, w, h, { down = 0, door = false, sill = true } = {}) { // finestra col telaio antracite e l'avvolgibile
  kit.box('glass', GLASS, x - w / 2, x + w / 2, y, y + h, 0, 0.03);
  for (const sx of [-1, 1]) kit.box('matte', FRAME, x + sx * w / 2 - 0.06, x + sx * w / 2 + 0.06, y, y + h, 0, 0.08);
  kit.box('matte', FRAME, x - w / 2, x + w / 2, y + h - 0.06, y + h, 0, 0.08); kit.box('matte', FRAME, x - w / 2, x + w / 2, y, y + 0.06, 0, 0.08);
  if (w > 0.9) kit.box('matte', FRAME, x - 0.03, x + 0.03, y, y + h * (1 - down), 0.02, 0.07);
  if (down > 0) { kit.box('slats', '#4a4e53', x - w / 2 + 0.06, x + w / 2 - 0.06, y + h * (1 - down), y + h - 0.06, 0.04, 0.07); kit.box('matte', FRAME, x - w / 2 + 0.06, x + w / 2 - 0.06, y + h * (1 - down) - 0.04, y + h * (1 - down), 0.04, 0.08); }
  if (sill && !door) kit.box('matte', '#c9c9c4', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.05, y, 0, 0.14);
  if (door) kit.box('matte', '#b8b8b2', x - w / 2 - 0.05, x + w / 2 + 0.05, 0, 0.05, 0, 0.3);
}
function grid(kit, x0, x1, y0, y1, nx, rows) { // vetrata a tutta altezza coi montanti bianchi, fascia del solaio, traversi
  kit.box('glass', GLASS, x0, x1, y0, y1, 0, 0.03);
  for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, t = i === 0 || i === nx ? 0.09 : 0.05; kit.box('matte', MULL, x - t, x + t, y0, y1, 0, 0.1); }
  for (const y of [y0, y1, ...rows]) kit.box('matte', MULL, x0, x1, y - 0.05, y + 0.05, 0, 0.1);
  kit.box('matte', MULL, x0, x1, 2.85, 3.25, 0, 0.11); // solaio rivestito
}
function pipe(kit, x, h) { // pluviale scuro dalla gronda a terra
  const g = new THREE.CylinderGeometry(0.055, 0.055, h, 8); geo(kit, 'metal', g, PIPE, x, h / 2, 0.14);
  for (let y = 0.8; y < h; y += 1.6) kit.box('metal', PIPE, x - 0.07, x + 0.07, y, y + 0.04, 0, 0.16);
  kit.box('metal', PIPE, x - 0.07, x + 0.07, 0, 0.3, 0.06, 0.24);
}
function plinth(kit, L) { kit.box('matte', PLINTH, 0, L, 0, 0.32, 0, 0.03); }
function wallLamp(kit, x, y) { kit.box('metal', '#2e3236', x - 0.08, x + 0.08, y - 0.14, y + 0.14, 0, 0.1); kit.box('glass', '#f3f0dc', x - 0.05, x + 0.05, y - 0.1, y + 0.1, 0.1, 0.12); }

// tetto in lamiera quasi piatto con lo sporto profondo: fascia scura, sottogronda chiaro, canale
function lowRoof(kit, poly, eaveH, eave = EAVE) {
  const ob = obb(poly.map(W)), h = eaveH + eave * PITCH;
  hipRoof(kit, 'metal', ROOF, ob, h, { eave, pitch: PITCH });
  kit.base = ob.M;
  const L = ob.L / 2 + eave, Wh = ob.W / 2 + eave, e = eaveH;
  kit.box('matte', SOFFIT, -L + 0.05, L - 0.05, e - 0.34, e - 0.3, -Wh + 0.05, Wh - 0.05);
  kit.box('matte', FASCIA, -L - 0.03, L + 0.03, e - 0.36, e + 0.05, Wh - 0.04, Wh + 0.03);
  kit.box('matte', FASCIA, -L - 0.03, L + 0.03, e - 0.36, e + 0.05, -Wh - 0.03, -Wh + 0.04);
  kit.box('matte', FASCIA, L - 0.04, L + 0.03, e - 0.36, e + 0.05, -Wh, Wh);
  kit.box('matte', FASCIA, -L - 0.03, -L + 0.04, e - 0.36, e + 0.05, -Wh, Wh);
  I(kit);
  return { ob, L, Wh, e };
}

// ---------------------------------------------------------------- l'edificio
export function villaEuropaBuild(kit, bd) {
  const r = mulberry(5150);
  const ES = 6.1, EN = 6.9, EE = 5.6;                // quote della fascia di gronda dei tre corpi
  extrude(kit, SOUTH, 0, ES - 0.3, 'plaster', WHITE);
  extrude(kit, NORTH, 0, EN - 0.3, 'plaster', WHITE);
  extrude(kit, EAST, 0, EE - 0.3, 'plaster', GREYW);
  const FL = 3.1, UP = 3.9;                            // piano primo e davanzale del primo piano

  // corpo sud: lato ovest, angolo sud con la colonna, fronte su via Marconi, vetrata d'angolo verso l'incrocio
  for (const e of framesOf(SOUTH)) {
    if (e.i === 6 || e.i === 5) continue; kit.base = e.M; const L = e.L; plinth(kit, L); // il lato 5 sta sotto il corpo est
    if (e.i === 0) { win(kit, L * 0.3, 0.95, 1.3, 1.35, { down: 0.35 }); win(kit, L * 0.72, 0.05, 1.6, 2.3, { door: true, down: 0.1 }); win(kit, L * 0.3, UP, 1.3, 1.3, { down: 0.5 }); win(kit, L * 0.72, UP, 1.6, 1.3, { down: 0.2 }); }
    if (e.i === 1) { win(kit, L * 0.5, 0.4, 0.5, 2.0); win(kit, L * 0.5, UP, 0.5, 1.6); pipe(kit, 0.25, ES - 0.3); }
    if (e.i === 2) { kit.box('plaster', WHITE, L * 0.35, L * 0.65, 0, ES - 0.3, 0, 0.32); win(kit, L * 0.18, 0.4, 0.45, 2.0); } // lesena bianca, feritoia
    if (e.i === 3) { // fronte su via Marconi: lesena, portafinestre scorrevoli, finestra a nastro, vetrata d'angolo a destra
      kit.box('plaster', WHITE, 2.2, 2.75, 0, ES - 0.3, 0, 0.3);
      win(kit, 4.2, 0.05, 2.2, 2.3, { door: true }); win(kit, 4.6, UP, 3.0, 1.1, { sill: false });
      grid(kit, L - 2.6, L, 0.05, ES - 0.45, 3, [2.3, 4.9]);
      wallLamp(kit, 1.2, 2.3);
      kit.box('pavers', '#cfcbc2', -0.5, L + 0.5, 0, 0.06, 0, 2.6);                 // terrazzino in lastre
      for (const x of [0.9, 1.9]) { const g = new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12); geo(kit, 'matte', g, '#8a8580', x, 0.31, 1.7); for (let k = 0; k < 3; k++) { const b = new THREE.IcosahedronGeometry(0.22 + r() * 0.08, 1); geo(kit, 'leaf', b, ['#4f7a38', '#5e8a42'][k % 2], x + (r() - 0.5) * 0.25, 0.75 + r() * 0.2, 1.7 + (r() - 0.5) * 0.25); } }
    }
    if (e.i === 4) grid(kit, 0, L, 0.05, ES - 0.45, Math.max(1, Math.round(L / 1.0)), [2.3, 4.9]);
  }
  // colonna tonda grigia sotto lo sporto all'angolo sud (vista da via Marconi)
  { const [x, y] = [475.0, 442.9], g = new THREE.CylinderGeometry(0.16, 0.16, ES - 0.34, 14); geo(kit, 'matte', g, '#8a8f94', x, (ES - 0.34) / 2, -y);
    kit.box('matte', '#8a8f94', x - 0.24, x + 0.24, 0, 0.1, -y - 0.24, -y + 0.24); }

  // corpo nord: balcone a est, finestre coi telai antracite, ingresso a nord, finestre a ovest
  for (const e of framesOf(NORTH)) {
    if (e.i === 0 || e.i === 1) continue; kit.base = e.M; const L = e.L; plinth(kit, L);
    if (e.i === 2) { // lato est: portafinestre, balcone con la ringhiera scura a bacchette
      win(kit, L * 0.5, 0.05, 1.5, 2.3, { door: true }); win(kit, L * 0.5, FL, 1.5, 2.2, { door: true, down: 0.6 });
      kit.box('matte', WHITE, 0.2, L - 0.2, FL - 0.22, FL, 0, 1.3); kit.box('matte', FASCIA, 0.2, L - 0.2, FL - 0.22, FL - 0.12, 1.3, 1.34);
      { const a = 0.2, b = L - 0.2; kit.box('metal', '#2a2d30', a, b, FL + 0.95, FL + 1.0, 1.22, 1.3); for (let x = a + 0.06; x < b; x += 0.13) kit.box('metal', '#2a2d30', x - 0.012, x + 0.012, FL, FL + 0.95, 1.24, 1.27); }
      for (const x of [0.2, L - 0.24]) kit.box('metal', '#2a2d30', x, x + 0.04, FL, FL + 1.0, 0.02, 1.3);
      pipe(kit, L - 0.2, EN - 0.3); wallLamp(kit, 0.5, 2.3);
    }
    if (e.i === 3) { win(kit, L * 0.5, 0.95, 1.0, 1.35, { down: 0.3 }); win(kit, L * 0.5, UP, 1.0, 1.3, { down: 0.85 }); }
    if (e.i === 4) { // nord: ingresso di servizio con la pensilina, finestre a nastro
      win(kit, 2.0, 0.05, 1.0, 2.3, { door: true }); kit.box('matte', FASCIA, 1.2, 2.8, 2.55, 2.65, 0, 1.0); kit.box('matte', SOFFIT, 1.25, 2.75, 2.5, 2.55, 0.02, 0.97);
      win(kit, 5.0, 1.0, 2.4, 1.1, { down: 0.4 }); win(kit, 8.6, 1.0, 1.2, 1.3, { down: 0.6 });
      win(kit, 3.0, UP, 2.4, 1.1); win(kit, 7.6, UP, 2.8, 1.1, { down: 0.3 }); pipe(kit, 0.25, EN - 0.3); pipe(kit, L - 0.25, EN - 0.3);
    }
    if (e.i === 5) { for (const [x, d] of [[2.5, 0.4], [6.8, 0.2], [11.2, 0.6]]) { win(kit, x, 0.95, 1.2, 1.35, { down: d }); win(kit, x, UP, 1.2, 1.3, { down: d + 0.2 }); } }
  }
  // corpo est a denti di sega: vetrate strette fra le lesene sui lati est, finestre sui lati nord
  for (const e of framesOf(EAST)) {
    if (e.i === 6) continue; kit.base = e.M; const L = e.L; plinth(kit, L);
    if (e.i === 0) { win(kit, L * 0.5, 0.95, 1.1, 1.35, { down: 0.2 }); win(kit, L * 0.5, UP - 0.3, 1.1, 1.3, { down: 0.7 }); }
    if (e.i === 1 || e.i === 3) grid(kit, 0.25, L - 0.25, 0.05, EE - 0.5, 2, [2.3]);
    if (e.i === 5) { grid(kit, 0.2, L - 0.2, 0.05, EE - 0.5, 3, [2.3]); pipe(kit, L - 0.12, EE - 0.3); }
    if (e.i === 2 || e.i === 4) kit.box('plaster', WHITE, 0, L, 0, EE - 0.3, 0, 0.06);
  }
  I(kit);

  // tetti a gradoni (il nord sopra, poi il sud, poi il corpo est più basso)
  lowRoof(kit, NORTH, EN, 1.3);
  lowRoof(kit, SOUTH, ES, 1.35);
  lowRoof(kit, EAST, EE, 1.0);
  // camino alto bianco col cappello scuro e lo sfiato
  { const [x, y] = CHIMNEY, z = -y, top = 9.4;
    kit.box('plaster', WHITE, x - 0.42, x + 0.42, EN - 0.4, top, z - 0.42, z + 0.42);
    kit.box('matte', FASCIA, x - 0.55, x + 0.55, top, top + 0.1, z - 0.55, z + 0.55);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box('matte', FASCIA, x + sx * 0.4 - 0.05, x + sx * 0.4 + 0.05, top + 0.1, top + 0.4, z + sz * 0.4 - 0.05, z + sz * 0.4 + 0.05);
    kit.box('matte', FASCIA, x - 0.55, x + 0.55, top + 0.4, top + 0.48, z - 0.55, z + 0.55);
    const g = new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8); geo(kit, 'metal', g, '#9aa0a5', x + 0.2, top + 0.7, z); }
  // sfiati e lucernario piatto sul corpo nord
  kit.box('metal', '#8d9297', 476.0, 476.25, EN + 0.3, EN + 0.8, -463.2, -462.95);
  kit.box('glass', '#5f7380', 473.5, 474.7, EN + 0.45, EN + 0.55, -466.0, -464.8);
  bd.h = 9.9; if (bd.collider) bd.collider.height = EN + 0.6;
}

// ---------------------------------------------------------------- recinzione e giardino su Quartiere Europa
const WALLC = '#4d5156', CAPC = '#666a6f', GATEF = '#3e4246', SLAT = '#a6aaae';

// doghe diagonali dentro il rettangolo (x0,y0)-(x1,y1), inclinate di ±ang (spina di pesce fra pannelli adiacenti)
function slats(kit, x0, x1, y0, y1, dir, z0, z1, gap = 0.2, t = 0.07) {
  const a = 0.95, dx = Math.cos(a) * dir, dy = Math.sin(a);
  const span = (y1 - y0) / Math.tan(a) + (x1 - x0);
  for (let c = -span; c < span; c += gap) {
    // retta per (px,y0) con direzione (dx,dy): ritaglio sul rettangolo
    const px = (dir > 0 ? x0 : x1) + c * (dir > 0 ? 1 : -1);
    let t0 = -1e9, t1 = 1e9;
    const clip = (p, d, lo, hi) => { if (Math.abs(d) < 1e-9) return p >= lo && p <= hi; let u0 = (lo - p) / d, u1 = (hi - p) / d; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); return true; };
    if (!clip(px, dx, x0, x1) || !clip(y0, dy, y0, y1) || t1 - t0 < 0.12) continue;
    const len = t1 - t0, cx = px + dx * (t0 + t1) / 2, cy = y0 + dy * (t0 + t1) / 2;
    const g = new THREE.BoxGeometry(len, t, z1 - z0); g.rotateZ(Math.atan2(dy, dx)); g.translate(cx, cy, (z0 + z1) / 2); kit.add('matte', g, SLAT);
  }
}
function gatePanel(kit, x0, x1, h, nPanels, z0 = 0.06, z1 = 0.12) { // cancello: telaio antracite e pannelli a doghe alternate
  const f = 0.06;
  kit.box('metal', GATEF, x0, x1, 0.06, 0.06 + f, z0, z1); kit.box('metal', GATEF, x0, x1, h - f, h, z0, z1);
  const w = (x1 - x0) / nPanels;
  for (let i = 0; i <= nPanels; i++) { const x = x0 + i * w; kit.box('metal', GATEF, x - f / 2, x + f / 2, 0.06, h, z0, z1); }
  for (let i = 0; i < nPanels; i++) slats(kit, x0 + i * w + f / 2, x0 + (i + 1) * w - f / 2, 0.06 + f, h - f, i % 2 ? 1 : -1, z0 + 0.01, z1 - 0.01);
}

export function villaEuropaLot(o, H) {
  const { kit, col, scene, planeMesh } = o;
  const { at } = H;
  const r = mulberry(5170);
  const OFF = 3.7, T = 0.26, WH = 1.15, PH = 1.42; // faccia del muro, spessore, altezza muro e pilastri
  // terna fra due ascisse: origine sull'estremo nord, x verso sud, z verso il giardino (ovest)
  const frame = (s0, s1, off = OFF) => {
    const A = at(s1, -1, off), B = at(s0, -1, off), ux = B.x - A.x, uy = B.y - A.y, L = Math.hypot(ux, uy);
    const th = Math.atan2(uy, ux), M = new THREE.Matrix4().makeRotationY(th).setPosition(A.x, 0, -A.y);
    const zw = [Math.sin(th), Math.cos(th)], away = [A.x - A.q.x, -(A.y - A.q.y)];
    if (zw[0] * away[0] + zw[1] * away[1] < 0) throw new Error('villaEuropaLot: terna rovesciata');
    return { M, L, rot: th, mid: [(A.x + B.x) / 2, (A.y + B.y) / 2] };
  };
  const solid = (s0, s1, h, off0 = OFF, off1 = OFF + T) => { const F = frame(s0, s1, (off0 + off1) / 2); col.addPolygon(boxPolyRot(F.mid[0], -F.mid[1], F.L / 2, (off1 - off0) / 2, F.rot), h); };
  const deco = (M, x, y, z, w, h, tex) => { const m = planeMesh(w, h, tex, true); m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); scene.add(m); };

  // muro antracite a tratti (s lungo Quartiere Europa da via Marconi), pilastri, cancelli
  const wall = (s0, s1, h = WH) => { const F = frame(s0, s1); kit.base = F.M; kit.box('matte', WALLC, 0, F.L, 0, h, 0, T); kit.box('matte', CAPC, -0.02, F.L + 0.02, h, h + 0.05, -0.03, T + 0.03); kit.box('matte', '#3f4247', 0, F.L, 0, 0.12, -0.01, T + 0.01); I(kit); solid(s0, s1, h + 0.1); };
  const pier = (s, w = 0.42) => { const F = frame(s - w / 2, s + w / 2); kit.base = F.M; kit.box('matte', WALLC, 0, F.L, 0, PH, -0.06, T + 0.06); kit.box('matte', CAPC, -0.03, F.L + 0.03, PH, PH + 0.06, -0.09, T + 0.09); I(kit); solid(s - w / 2, s + w / 2, PH + 0.1, OFF - 0.06, OFF + T + 0.06); return F; };
  // angolo: muretto grigio di via Marconi che gira e siepe tonda
  { const F = frame(5.0, 7.2); kit.base = F.M; kit.box('matte', '#8f9194', 0, F.L, 0, 0.85, 0, T); kit.box('matte', '#9c9ea0', -0.02, F.L, 0.85, 0.9, -0.02, T + 0.02); I(kit); solid(5.0, 7.2, 1.2);
    kit.base = F.M; for (let x = 0; x < F.L;) { const l = 1.6 + r() * 1.2, x1 = Math.min(F.L, x + l); hedgeBox(kit, x, x1, 0.5, 2.6 + r() * 0.7, T + 0.05, T + 1.7 + r() * 0.5, 'laurel'); x = x1; } I(kit); }
  wall(7.2, 9.6); pier(9.75);
  // cancello scorrevole carraio (s 9.95-13.45) con la guida a terra e la battuta
  { const F = frame(9.95, 13.45); kit.base = F.M; gatePanel(kit, 0.02, F.L - 0.02, 1.3, 4); kit.box('metal', '#6a6e72', -0.2, F.L + 3.6, 0, 0.04, 0.07, 0.11);
    kit.box('matte', '#3a3d40', 0.0, F.L, -0.01, 0.015, -0.6, 0.0); I(kit); solid(9.95, 13.45, 1.3, OFF + 0.05, OFF + 0.13); }
  const P1 = pier(13.65, 0.5);
  // tratto col civico e la cassetta delle lettere
  { wall(13.9, 15.1, WH + 0.12); const F = frame(13.9, 15.1); kit.base = F.M;
    kit.box('matte', '#c4c8cb', 0.35, 0.8, 0.85, 1.22, -0.12, 0.0); kit.box('dark', '#1d1f22', 0.42, 0.73, 1.1, 1.13, -0.13, -0.12); kit.box('matte', '#b4b8bb', 0.33, 0.82, 1.22, 1.25, -0.15, 0.0); // cassetta
    I(kit); deco(F.M, 0.95, 0.62, -0.012, 0.24, 0.36, insegna('ve_civico')); }
  void P1;
  // cancelletto pedonale (s 15.3-16.35)
  { const F = frame(15.3, 16.35); kit.base = F.M; gatePanel(kit, 0.02, F.L - 0.02, 1.3, 1); kit.box('metal', '#b8bcbf', F.L - 0.16, F.L - 0.1, 0.95, 1.0, 0.0, 0.06); I(kit); solid(15.3, 16.35, 1.3, OFF + 0.05, OFF + 0.13); }
  pier(15.15, 0.3);
  { const F = pier(16.55, 0.4); deco(F.M, F.L / 2, 1.08, -0.07, 0.11, 0.3, insegna('co_citofono')); kit.base = F.M; kit.box('metal', '#9aa0a5', F.L / 2 - 0.07, F.L / 2 + 0.07, 1.25, 1.33, -0.09, -0.06); I(kit); } // citofono con la telecamera
  wall(16.75, 25.6);
  // armadio dei contatori incassato nel muro
  { const F = frame(21.6, 22.4); kit.base = F.M; kit.box('matte', '#c9cccf', 0, F.L, 0.15, 1.05, -0.05, 0.0); kit.box('dark', '#5a5e62', F.L / 2 - 0.01, F.L / 2 + 0.01, 0.2, 1.0, -0.06, -0.05); kit.box('metal', '#8d9297', F.L - 0.12, F.L - 0.08, 0.55, 0.65, -0.08, -0.05); I(kit); }
  for (const s of [20.0, 25.75]) pier(s, s > 25 ? 0.3 : 0.4);
  // lampioncini sui pilastri del cancello
  for (const s of [9.75, 13.65]) { const F = frame(s - 0.2, s + 0.2); kit.base = F.M; const g = new THREE.SphereGeometry(0.13, 12, 8); geo(kit, 'glass', g, '#f2efe2', F.L / 2, PH + 0.2, T / 2); kit.box('metal', '#2e3236', F.L / 2 - 0.06, F.L / 2 + 0.06, PH + 0.06, PH + 0.1, T / 2 - 0.06, T / 2 + 0.06); I(kit); }

  // fascia in cemento fra la strada e il muro con le caditoie
  { const F = frame(4.6, 25.8, 2.75); kit.base = F.M; kit.box('matte', '#8c8a86', 0, F.L, 0, 0.05, 0, OFF - 2.75);
    for (const x of [6, 14.5]) { kit.box('dark', '#2a2c2e', x, x + 0.5, 0.05, 0.06, 0.25, 0.75); for (let k = 0; k < 5; k++) kit.box('metal', '#55585b', x + 0.05 + k * 0.1, x + 0.08 + k * 0.1, 0.06, 0.065, 0.28, 0.72); } I(kit); }

  // dietro il muro: viale in masselli fino alla casa, vialetto in lastre, siepe di lauro e fotinia
  { const F = frame(9.95, 13.45); kit.base = F.M; kit.box('pavers', '#a9a6a0', 0, F.L, 0, 0.06, T, T + 9.5); kit.box('matte', '#8f8c87', -0.12, 0, 0, 0.1, T, T + 9.5); kit.box('matte', '#8f8c87', F.L, F.L + 0.12, 0, 0.1, T, T + 9.5); I(kit); }
  { const F = frame(15.3, 16.35); kit.base = F.M; for (let z = T + 0.2; z < T + 10.5; z += 0.75) kit.box('matte', '#cfcac0', 0.05, F.L - 0.05, 0, 0.05, z, z + 0.55); I(kit); }
  const hedge = (s0, s1, kind, h0, h1) => { const F = frame(s0, s1); kit.base = F.M; for (let x = 0.1; x < F.L - 0.1;) { const l = 1.4 + r() * 1.4, x1 = Math.min(F.L - 0.1, x + l); hedgeBox(kit, x, x1, 0.3, h0 + r() * (h1 - h0), T + 0.1, T + 1.2 + r() * 0.4, kind); x = x1; } I(kit); solid(s0, s1, 2.0, OFF + T + 0.1, OFF + T + 1.4); };
  hedge(7.3, 9.5, 'laurel', 2.1, 2.6); hedge(16.9, 19.6, 'photinia', 1.8, 2.3); hedge(20.3, 25.5, 'laurel', 2.2, 2.8);

  // acero giapponese rosso davanti alle vetrate: più fusti, chioma a palchi orizzontali
  { const p = at(9.2, -1, 9.2), x = p.x, z = -p.y;
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.3, g = new THREE.CylinderGeometry(0.04, 0.08, 2.4, 6); g.rotateZ(0.32 * Math.cos(a)); g.rotateX(0.32 * Math.sin(a)); geo(kit, 'dark', g, '#4a3a32', x + Math.cos(a) * 0.35, 1.15, z + Math.sin(a) * 0.35); }
    for (let i = 0; i < 70; i++) { const a = r() * 6.28, lv = i % 3, d = (0.6 + r() * 1.7) * (1 - lv * 0.18), g = new THREE.IcosahedronGeometry(0.32 + r() * 0.28, 1); g.scale(1, 0.55, 1);
      geo(kit, 'leaf', g, ['#a8432a', '#c25a34', '#8c3424', '#b8703a', '#7a5a30'][i % 5], x + Math.cos(a) * d, 1.5 + lv * 0.75 + r() * 0.4, z + Math.sin(a) * d); }
    col.addPolygon(boxPolyRot(x, z, 0.3, 0.3, 0), 2); }
  // fotinia e arbusti tondi sul prato
  for (const [s, off, c] of [[19, 7.2, '#7a3a2c'], [22.5, 7.0, '#4f7a38'], [7.5, 10.0, '#46703a']]) { const p = at(s, -1, off); for (let k = 0; k < 6; k++) { const g = new THREE.IcosahedronGeometry(0.45 + r() * 0.25, 1); geo(kit, 'leaf', g, k % 2 ? c : '#4a6e36', p.x + (r() - 0.5) * 1.1, 0.5 + r() * 0.8, -p.y + (r() - 0.5) * 1.1); } }
  // carpino colonnare sull'angolo, sopra la siepe che gira da via Marconi
  { const p = at(5.6, -1, 7.8); addTree('magnolia', p.x, -p.y, 10.5, { w: 0.55, tint: leafTint('#3f6a2e', 0.6) }); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, 0.3, 0), 3); }
  // prato del giardino (dal muro alla casa)
  { const pts = [at(5.0, -1, OFF + T), at(25.6, -1, OFF + T), at(25.6, -1, 17), at(5.0, -1, 17)].map((p) => new THREE.Vector2(p.x, p.y));
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5f7d3c', roughness: 0.97, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; scene.add(m); }

  // SUV scuro parcheggiato lungo il muro, fuori dal cancello
  { const p = at(19.6, -1, 2.1), m = makeCarModel('#2e3338', 'suv'), a = Math.atan2(p.q.tx, -p.q.ty); m.position.set(p.x, 0, -p.y); m.rotation.y = a; addStaticCar(m); col.addPolygon(boxPolyRot(p.x, -p.y, 1.0, 2.35, a), 1.6); }
  I(kit);
}
