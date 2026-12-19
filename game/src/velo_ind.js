// Via Angelo Velo fra il capannone coi murales e l'incrocio con via Venticinque Aprile: i capannoni sui due lati
// (foto Street View 2025-04 y00-y11 e viste ingrandite, ortofoto z19). Nessun nome, nessuna insegna vera.
// Quote: la carreggiata resta a quota 0 con la banchina erbosa; sotto stanno
//  - a nord-ovest il piazzale del capannone a murales blu (367670301), 1.3 m più basso, con la scarpata erbosa e la
//    staccionata di legno sul ciglio; il capannone ha il pavimento al piazzale, la palazzina degli uffici in testa a est
//    è a quota strada con la scaletta che scende; il passo carraio verso il cortile interno è a quota strada;
//  - a sud-est il capannone vecchio col tetto in coppi muschiati (u 11-89), 1.2 m più basso dietro la scarpata, e la
//    corte interna con l'edificio sud (la rampa con la ringhiera scende dalle palazzine bianche); il capannone coi
//    cerchi e il tetto in coppi, le palazzine bianche a fasce blu, il capannone basso a finestre a nastro e il corpo
//    dipinto in testa a est stanno a quota strada, col piazzale asfaltato e il guardrail arrugginito.
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addGroundHole, addGroundLayer } from './underpass.js';
import { sheet, surface, I, geo, shade, framesOf, fromEnd, extrude, roof, flatRoof, pipe, ac } from './casekit.js';
import { frame, span, tube, done, wn_, sdoor, lerp, ys, c01, inPoly } from './velokit.js';

export const VI_IDS = { VI_POLO: 367670301, VI_GRANDE: 367670552, VI_SUD: 367673020, VI_UFFICI: 367670560, VI_RETRO: 367675780, VI_CASETTA: 367671502 };

// ---------------------------------------------------------------- terne e quote
const FR = frame([-1136.5, -451.9], 0.67467);            // asse di via Angelo Velo dall'incrocio verso nord-est: u lungo, v > 0 a nord-ovest
const FP = frame([-1160.6, -393.6], 0.4223);             // capannone a murales blu: u lungo il retro, v < 0 verso la strada
const F5 = frame([-1158.4, -363.4], 0.4262);             // capannone grande dietro (367670552)
const LN = -1.3, LS = -1.2;                              // piazzale nord-ovest, corte e capannone vecchio a sud-est
const BLU = '#2f5fa8', BL2 = '#3a6db8';
const rp = (L) => L.map(([u, v]) => FR.p(u, v));
const T = (y) => new THREE.Matrix4().makeTranslation(0, y, 0);
const dSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = c01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const toR = (P) => FR.uv(P[0], P[1]);
// facciata k di un rettangolo a una quota di base
const facL = (kit, R, k, lv, fn) => { const e = framesOf(R)[k], M = T(lv).multiply(e.M); kit.base = M; fn(fromEnd(e, R[[0, 1, 3, 0][k]]), e.L, { ...e, M }); I(kit); };

// zona nord-ovest (piazzale ribassato davanti al capannone): in coordinate della via
const NW_W = [[3.65, 8.4], [-6.9, 44.0]];                 // ciglio verso via Venticinque Aprile
const NW_N = [[-6.9, 44.0], FR.uv(...FP.p(0.06, -16.69))];
const NW_E = [[96.5, 8.4], FR.uv(...FP.p(82.92, -18.95))]; // rampa dal passo carraio
const HN = [FR.p(3.65, 8.4), FR.p(96.5, 8.4), FP.p(82.92, -18.95), FP.p(44.4, -18.9), FP.p(44.39, -19.29), FP.p(15.66, -19.31), FP.p(15.73, -16.72), FP.p(0.06, -16.69), FR.p(-6.9, 44.0)];
const nDepth = (u, v) => LN * c01((v - 8.4) / 2.5) * c01(dSeg([u, v], ...NW_W) / 2.5) * c01(dSeg([u, v], ...NW_N) / 2.5) * c01(dSeg([u, v], ...NW_E) / 8);
// zona sud-est: scarpata davanti al capannone vecchio e corte interna con la rampa
// un solo contorno a U attorno al capannone vecchio (u 16-85): scarpata, passaggio sotto la testata del capannone coi
// cerchi (u 85-89), corte interna, rampa
const HS = rp([[8.4, -5.6], [89.0, -5.6], [89.0, -17.95], [128.2, -17.95], [128.3, -9.6], [138.1, -9.6], [138.1, -20.6], [140.5, -20.6], [140.4, -24.7], [139.5, -24.8], [139.4, -31.7],
  [139.4, -32.7], [84.9, -31.4], [84.6, -35.1], [55.4, -30.1], [56.1, -26.4], [22.7, -20.8], [20.8, -16.3], [85.0, -17.25], [85.0, -9.17], [11.4, -8.5]]);
const sDepth = (u, v) => {
  let k = 1;
  if (v > -9.7 && u < 89.5) k *= c01((-5.6 - v) / 2.9) * c01((89.0 - u) / 2.5) * c01(dSeg([u, v], [8.4, -5.6], [11.4, -8.5]) / 1.5); // scarpata
  if (u > 128.2) k *= c01((-9.6 - v) / 9.0);                                                     // rampa dalle palazzine
  return LS * k;
};
export function viY(x, y) {
  if (x > -955 || x < -1175 || y > -330 || y < -500) return null;
  if (inPoly(x, y, HN)) { const [u, v] = toR([x, y]); return nDepth(u, v); }
  if (inPoly(x, y, HS)) { const [u, v] = toR([x, y]); return sDepth(u, v); }
  return null;
}
export function prepareVeloInd() {
  addGroundHole(HN); addGroundHole(HS); // separate: le divide la carreggiata
  addGroundLayer((x, z) => viY(x, -z));
}

// ---------------------------------------------------------------- pittura dei murales (dischi, anelli, riquadri ritagliati sul muro)
function clipRect(P, x0, x1, y0, y1) {
  const cut = (Q, inside, inter) => { const R = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ia = inside(a), ib = inside(b); if (ia) R.push(a); if (ia !== ib) R.push(inter(a, b)); } return R; };
  const ix = (X) => (a, b) => [X, a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])], iy = (Y) => (a, b) => [a[0] + (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]), Y];
  let Q = cut(P, (p) => p[0] >= x0, ix(x0)); if (Q.length) Q = cut(Q, (p) => p[0] <= x1, ix(x1)); if (Q.length) Q = cut(Q, (p) => p[1] >= y0, iy(y0)); if (Q.length) Q = cut(Q, (p) => p[1] <= y1, iy(y1));
  return Q;
}
// shapes in metri sul muro (x da 0 a L, y dalla base): { c:[x,y], r } | { ring:[x,y], r, w, a0, a1 } | { rect:[x0,y0,x1,y1] }; col
function paint(kit, t, L, y0, y1, shapes, z = 0.02) {
  const xa = Math.min(t(0), t(L)), xb = Math.max(t(0), t(L));
  shapes.forEach((s, k) => {
    const zz = z + k * 0.003, polys = [];
    if (s.ring) { const [cx, cy] = s.ring, a0 = s.a0 ?? 0, a1 = s.a1 ?? Math.PI * 2, n = 36, r0 = s.r - s.w / 2, r1 = s.r + s.w / 2;
      for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n; polys.push([[cx + Math.cos(A) * r0, cy + Math.sin(A) * r0], [cx + Math.cos(A) * r1, cy + Math.sin(A) * r1], [cx + Math.cos(B) * r1, cy + Math.sin(B) * r1], [cx + Math.cos(B) * r0, cy + Math.sin(B) * r0]]); } }
    else if (s.rect) { const [a, b, c, d] = s.rect; polys.push([[a, b], [c, b], [c, d], [a, d]]); }
    else { const [cx, cy] = s.c, n = 40; polys.push(Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * s.r, cy + Math.sin(i / n * Math.PI * 2) * s.r])); }
    for (const P of polys) { const Q = clipRect(P.map(([x, y]) => [t(x), y]), xa, xb, y0, y1); if (Q.length < 3) continue;
      geo(kit, 'matte', new THREE.ShapeGeometry(new THREE.Shape(Q.map(([x, y]) => new THREE.Vector2(x, y)))), s.col, 0, 0, zz); }
  });
}
const G = '#bfdb84', Y = '#f1dc6e', P = '#efb4b0', RD = '#d9483f', YL = '#f0d24a';

// ---------------------------------------------------------------- dettagli comuni
function diamond(kit, x, y, w, h, col = '#3a3a3a', st = 0.3, z = 0.07) { // inferriata a rombi
  const x0 = x - w / 2;
  for (let c = -h; c < w; c += st) for (const sg of [1, -1]) { const sa = Math.max(0, -c), sb = Math.min(h, w - c); if (sb - sa < 0.02) continue;
    const A = sg > 0 ? [x0 + c + sa, y + sa] : [x0 + c + sa, y + h - sa], B = sg > 0 ? [x0 + c + sb, y + sb] : [x0 + c + sb, y + h - sb]; tube(kit, [A[0], A[1], z], [B[0], B[1], z], 0.012, col); }
  for (const xx of [x0, x0 + w]) kit.box('metal', col, xx - 0.02, xx + 0.02, y, y + h, z - 0.02, z + 0.02);
  for (const yy of [y, y + h]) kit.box('metal', col, x0, x0 + w, yy - 0.02, yy + 0.02, z - 0.02, z + 0.02);
}
const brownWin = (closed = true) => ({ frame: '#8a5a32', glass: '#2a2e32', sill: '#e8e8e2', shut: { type: 'wood', col: '#9a5a2c', closed }, mull: 1 });
function steelWin(kit, x, y, w, h, cols = 6, rows = 3, seed = 1) { // finestrone in ferro a riquadri, qualche vetro opaco
  kit.box('dark', '#22262a', x - w / 2, x + w / 2, y, y + h, -0.03, -0.01);
  let a = seed * 7919; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x0 = x - w / 2 + i * w / cols, y0 = y + j * h / rows; kit.box('glass', r() < 0.22 ? '#e2e2dc' : '#7d8a90', x0 + 0.04, x0 + w / cols - 0.04, y0 + 0.04, y0 + h / rows - 0.04, -0.015, -0.005); }
  for (let i = 0; i <= cols; i++) { const xx = x - w / 2 + i * w / cols; kit.box('metal', '#5a5e62', xx - 0.03, xx + 0.03, y, y + h, -0.01, 0.03); }
  for (let j = 0; j <= rows; j++) { const yy = y + j * h / rows; kit.box('metal', '#5a5e62', x - w / 2, x + w / 2, yy - 0.03, yy + 0.03, -0.01, 0.03); }
  kit.box('matte', '#d8d8d2', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.1, y - 0.02, -0.02, 0.1);
}
function ventRow(kit, t, a, b, y = 0.12) { // finestrelle a bocca di lupo con le grate, sotto il pavimento rialzato
  for (let m = a; m < b - 0.5; m += 1.15) { const [x0, x1] = span(t, m, m + 0.7); kit.box('dark', '#202326', x0, x1, y, y + 0.42, -0.02, 0.0); for (let x = x0 + 0.07; x < x1; x += 0.1) kit.box('metal', '#4a4e50', x - 0.01, x + 0.01, y, y + 0.42, 0.0, 0.025); }
}
function sawRoof(kit, M, u0, u1, v0, v1, H, o = {}) { // tetto a shed: falde in lamiera chiara e vetrate verticali, campate lungo u
  kit.base = M; const pz = o.pz ?? 6.0, rise = o.rise ?? 1.0, V = v1 - v0, sl = Math.atan2(rise, pz - 0.3);
  for (let u = u0; u < u1 - 0.5; u += pz) { const len = Math.min(pz, u1 - u);
    const g = new THREE.BoxGeometry(Math.hypot(len - 0.3, rise), 0.12, V + 0.2); g.rotateZ(sl); geo(kit, 'metal', g, o.col ?? '#d8dad6', u + (len - 0.3) / 2, H + rise / 2, -(v0 + V / 2));
    kit.box('glass', o.glass ?? '#dfe6e6', u + len - 0.32, u + len - 0.26, H, H + rise, -v1, -v0); }
  kit.box('metal', o.col ?? '#d8dad6', u0, u1, H - 0.15, H, -v1, -v0);
  I(kit);
}

// ================================================================ nord-ovest: capannone a murales blu (367670301)
const PH = 8.0;                                          // gronda sopra il piazzale
function polo(kit, bd, ctx) {
  const RS = FP.R(0, 75.6, -16.7, 0), RF = FP.R(44.4, 68.0, -18.9, -16.7), RA = FP.R(15.7, 44.4, -19.3, -16.7), RO = FP.R(68.0, 82.9, -18.95, -7.05);
  extrude(kit, RS, LN - 0.1, LN + PH, 'plaster', '#5d8ec9'); extrude(kit, RF, LN - 0.1, LN + PH, 'plaster', '#5d8ec9');
  extrude(kit, RA, LN - 0.1, LN + 3.4, 'plaster', '#f2f0ea'); extrude(kit, RO, LN - 0.1, 4.0, 'plaster', '#f0f0ec');
  const fascia = (t, L) => { kit.box('metal', BLU, ...span(t, -0.25, L + 0.25), PH - 1.1, PH + 0.18, -0.02, 0.38); for (let m = 0.15; m < L; m += 0.32) kit.box('metal', BL2, ...span(t, m - 0.05, m + 0.05), PH - 1.1, PH + 0.18, 0.38, 0.42);
    kit.box('matte', '#f2f2ee', ...span(t, -0.25, L + 0.25), PH - 1.2, PH - 1.1, -0.02, 0.3); };
  // fronte principale: parte ovest dipinta (fino all'avancorpo), poi la fascia alta sopra l'avancorpo e le campate dietro la tettoia
  facL(kit, RS, 0, LN, (t, L) => { fascia(t, L);
    paint(kit, t, L, 0, PH - 1.2, [{ rect: [0, 0, 15.7, PH - 1.2], col: '#eef0ee' }, { rect: [0, 0, 6.2, 3.2], col: P }, { rect: [6.2, 0, 11.0, 3.2], col: '#f2d978' }, { c: [2.0, 5.6], r: 1.9, col: P }, { ring: [8.4, 3.4], r: 3.3, w: 0.5, a0: 0, a1: Math.PI, col: Y }, { c: [12.8, 5.9], r: 1.2, col: G },
      { rect: [15.7, 3.4, 44.4, PH - 1.2], col: '#eef0ee' }, { ring: [24.5, 3.6], r: 2.8, w: 0.45, a0: 0.1, a1: Math.PI - 0.1, col: Y }, { rect: [31.0, 3.4, 35.5, PH - 1.4], col: P }, { c: [40.0, 6.0], r: 1.0, col: P }, { c: [19.0, 6.1], r: 0.9, col: G }, { rect: [68, 0, 75.6, PH - 1.2], col: '#5d8ec9' }]);
    for (const m of [2.0, 8.4, 12.6]) wn_(kit, t(m), 1.1, 1.4, 1.0, { frame: '#e8e8e4', glass: '#2a3036', sill: '#dcdcd6', shut: { type: 'none' }, mull: 1 });
    { const [a, b] = span(t, 1.0, 43.6); kit.box('glass', '#5a6a74', a, b, 4.3, 5.3, 0.06, 0.07); for (let x = a; x <= b + 0.01; x += (b - a) / 36) kit.box('matte', '#eef0ee', x - 0.05, x + 0.05, 4.3, 5.3, 0.07, 0.1); for (const y of [4.25, 5.3]) kit.box('matte', '#eef0ee', a, b, y, y + 0.06, 0.07, 0.11); } // finestre a nastro alte
    sdoor(kit, t(5.6), 0.02, 1.2, 2.3, '#6a7a8a', { glazed: true, frame: '#4a5a6a' });
    for (const m of [15.4, 44.6]) pipe(kit, t(m), 0, PH - 1.1, BLU); });
  // campate dietro la tettoia: muro blu coi grandi dischi rossi e gialli, sopra la fascia a riquadri rosa
  facL(kit, RF, 0, LN, (t, L) => { fascia(t, L);
    paint(kit, t, L, 0, PH - 1.2, [{ c: [2.6, 1.3], r: 1.4, col: YL }, { c: [6.8, 1.7], r: 1.8, col: RD }, { c: [11.2, 0.5], r: 0.9, col: YL }, { c: [14.4, 1.6], r: 1.9, col: RD }, { c: [21.0, 1.5], r: 1.7, col: RD },
      { rect: [0.8, 4.6, 5.6, 6.6], col: '#eba0a6' }, { rect: [8.4, 4.6, 13.2, 6.6], col: '#e07a72' }, { rect: [16.0, 4.6, 20.8, 6.6], col: '#eba0a6' }, { c: [22.6, 5.6], r: 0.8, col: P }]);
    for (const m of [5.9, 11.8, 17.7]) kit.box('matte', '#4e7cb4', ...span(t, m - 0.06, m + 0.06), 0, PH - 1.2, 0, 0.04);
    for (const m of [3.0, 9.0, 15.0, 21.0]) { const [a, b] = span(t, m - 1.4, m + 1.4); kit.box('dark', '#2a3a4a', a, b, 0.0, 2.6, -0.02, 0.0); kit.box('metal', '#6a7e94', a, b, 0.0, 2.6, 0.0, 0.03); } }); // portoni sezionali
  for (const k of [1, 3]) facL(kit, RF, k, LN, (t, L) => fascia(t, L));
  // testata ovest verso via Venticinque Aprile e retro
  facL(kit, RS, 3, LN, (t, L) => { fascia(t, L); paint(kit, t, L, 0, PH - 1.2, [{ rect: [0, 0, L, PH - 1.2], col: '#a9c8e4' }, { c: [L * 0.35, 3.2], r: 2.4, col: P }, { c: [L * 0.78, 1.2], r: 1.6, col: Y }]);
    wn_(kit, t(L * 0.6), 3.4, 1.4, 1.1, { frame: '#e8e8e4', glass: '#2a3036', shut: { type: 'none' }, mull: 1 }); sdoor(kit, t(L * 0.2), 0.02, 1.1, 2.2, '#6a7a8a', {}); });
  facL(kit, RS, 2, LN, (t, L) => { fascia(t, L); kit.box('matte', '#aeb8c2', ...span(t, 0, L), 1.3, PH - 1.2, 0, 0.03); // sul cortile a quota strada: pannelli grigi, portoni
    for (let m = 6; m < L - 5; m += 12) { const [a, b] = span(t, m, m + 4.6); kit.box('metal', '#7f8a96', a, b, 1.3, 5.6, 0.03, 0.08); for (let y = 1.6; y < 5.5; y += 0.3) kit.box('metal', '#6e7884', a + 0.05, b - 0.05, y, y + 0.03, 0.08, 0.09); }
    for (let m = 2; m < L - 3; m += 6) { const [a, b] = span(t, m, m + 3.2); kit.box('dark', '#26292c', a, b, 5.9, 6.6, 0.0, 0.03); } });
  facL(kit, RS, 1, LN, (t, L) => fascia(t, L));
  // tetto: lamiera grigia a coste trasversali, lucernari
  kit.base = T(LN).multiply(FP.M);
  kit.box('metal', '#9c9e9a', 0, 75.6, PH - 0.35, PH - 0.2, 0, 16.7); kit.box('metal', '#9c9e9a', 44.4, 68.0, PH - 0.35, PH - 0.2, 16.6, 18.9);
  for (let u = 1.2; u < 75; u += 2.4) kit.box('metal', '#b4b6b2', u - 0.1, u + 0.1, PH - 0.2, PH + 0.0, 0.3, u > 44.4 && u < 68 ? 18.6 : 16.4);
  for (let u = 6; u < 72; u += 9.6) for (const z of [4.5, 12.0]) kit.box('glass', '#e2e8ea', u, u + 1.3, PH - 0.2, PH + 0.12, z, z + 3.0);
  I(kit);
  // avancorpo a due piani: blocchi pastello, finestre a nastro, cornice blu
  facL(kit, RA, 0, LN, (t, L) => { paint(kit, t, L, 0, 3.4, [{ rect: [0, 0, 8.3, 3.4], col: '#efb4b9' }, { rect: [17.3, 0, L, 3.4], col: '#f2d978' }, { c: [22.0, 0.2], r: 1.3, col: '#f6f2e4' }]);
    for (const m of [2.2, 4.6, 6.8, 9.8, 15.2, 19.6, 23.4, 26.2]) wn_(kit, t(m), 1.2, 1.3, 1.0, { frame: '#e8e8e4', glass: '#2a3036', sill: '#dcdcd6', shut: { type: 'none' }, mull: 1 });
    sdoor(kit, t(12.8), 0.02, 1.4, 2.3, '#6a7a8a', { glazed: true, frame: '#4a5a6a' }); { const [a, b] = span(t, 11.6, 14.0); kit.box('metal', '#e8e8e4', a, b, 2.55, 2.65, 0, 1.0); }
    ac(kit, t(5.0), 2.4); });
  for (const k of [1, 3]) facL(kit, RA, k, LN, (t, L) => { paint(kit, t, L, 0, 3.4, [{ rect: [0, 0, L, 3.4], col: k === 1 ? '#f2d978' : '#efb4b9' }]); });
  flatRoof(kit, RA, LN + 3.4, { fascia: BLU, over: 0.15, th: 0.2, top: '#8a8a86', fasciaH: 0.25 });
  // palazzina degli uffici in testa a est (a quota strada): bianca, cornice blu, finestre con l'inferriata, zoccolo che scende al piazzale
  for (const k of [0, 1]) facL(kit, RO, k, 0, (t, L) => { kit.box('matte', '#b8b6ae', ...span(t, 0, L), LN - 0.1, 0.3, 0, 0.04); kit.box('matte', BLU, ...span(t, 0, L), 0.3, 0.45, 0, 0.05);
    for (let m = 1.6; m < L - 1.0; m += (k ? 2.8 : 3.1)) { if (!k && Math.abs(m - 7.8) < 1.2) continue; wn_(kit, t(m), 1.0, 1.2, 1.3, { frame: '#e8e8e4', glass: '#2a3036', sill: '#e0e0da', shut: { type: 'none' }, mull: 1, grate: '#3a3c3e' }); }
    if (!k) { sdoor(kit, t(7.8), 0.02, 1.0, 2.2, '#7a7e82', { glazed: true, frame: '#5a5e62' }); kit.box('metal', BLU, ...span(t, 7.0, 8.6), 2.5, 2.6, 0, 0.9); } });
  facL(kit, RO, 2, 0, (t, L) => { kit.box('matte', BLU, ...span(t, 0, L), 0.3, 0.45, 0, 0.05); });
  flatRoof(kit, RO, 4.0, { fascia: BLU, over: 0.2, th: 0.25, top: '#7a7a76', fasciaH: 0.35 });
  // insegna bianca in alto al centro del fronte, senza scritte leggibili
  facL(kit, RS, 0, LN, (t) => { const [a, b] = span(t, 33.5, 39.5); kit.box('matte', '#f4f4f0', a, b, PH + 0.2, PH + 1.1, 0.1, 0.16); for (const x of [a + 0.3, b - 0.3]) kit.box('metal', '#8a8e90', x - 0.03, x + 0.03, PH - 0.2, PH + 0.2, 0.1, 0.14);
    for (let k = 0; k < 3; k++) kit.box('matte', '#7a8a9a', a + 0.6, b - 0.6 - k * 0.9, PH + 0.75 - k * 0.2, PH + 0.83 - k * 0.2, 0.16, 0.17); });
  done(bd, LN + PH + 1.2, LN + PH);
}

// ================================================================ capannone grande dietro (367670552): bianco, gronda blu, finestre a nastro, shed
function grande(kit, bd) {
  const H = 7.6, parts = [F5.R(0, 95.5, 0, 22.6), F5.R(95.5, 179.2, -1.97, 22.6), F5.R(12.3, 30.9, 22.6, 46.1), F5.R(30.8, 82.4, 22.6, 39.7), F5.R(179.2, 204.0, 3.0, 23.5)];
  for (const R of parts) extrude(kit, R, -0.1, H, 'plaster', '#eceeec');
  for (const R of parts) for (const k of [0, 1, 2, 3]) facL(kit, R, k, 0, (t, L) => { if (L < 1) return;
    kit.box('metal', BLU, ...span(t, -0.2, L + 0.2), H - 0.9, H + 0.2, -0.02, 0.3); kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.4, 0, 0.04);
    if (L > 8) { const [a, b] = span(t, 1.0, L - 1.0); kit.box('dark', '#2a3034', a, b, 3.1, 4.5, -0.02, 0); for (let x = a; x <= b; x += 1.25) kit.box('metal', '#8a9096', x - 0.03, x + 0.03, 3.1, 4.5, 0, 0.04); kit.box('metal', '#8a9096', a, b, 3.75, 3.8, 0, 0.04); }
    for (let m = 14; m < L - 6; m += 31) { const [a, b] = span(t, m, m + 4.8); kit.box('metal', '#9aa4ae', a, b, 0, 4.4, 0.0, 0.06); } });
  for (const [u0, u1, v0, v1] of [[0, 95.5, 0, 22.6], [95.5, 179.2, -1.97, 22.6], [12.3, 30.9, 22.6, 46.1], [30.8, 82.4, 22.6, 39.7], [179.2, 204.0, 3.0, 23.5]]) sawRoof(kit, F5.M, u0, u1, v0, v1, H - 0.5, { pz: 6.0, rise: 1.0 });
  done(bd, H + 1.0, H);
}

// ================================================================ sud-est: il complesso lungo (367673020)
// capannone vecchio (u 16-89) col cuneo in testa, capannone coi cerchi (u 89-128.3), capannone a nastro (u 164-189),
// corpo dipinto in testa (u 189-208), edificio sud sulla corte, corpo a shed dietro le palazzine
const RV = FR.R(16.0, 85.0, -17.25, -8.6), RV_W = rp([[11.4, -8.5], [16.0, -8.55], [16.0, -16.37], [20.8, -16.3]]);
const RM = FR.R(89.0, 128.3, -17.95, -9.5), RW = FR.R(164.0, 189.0, -21.9, -13.9);
const RMB = rp([[189.0, -9.5], [207.8, -9.8], [189.8, -38.0], [188.4, -31.8], [188.9, -22.0]]);
const RREAR = rp([[148.5, -31.8], [188.4, -31.8], [189.8, -38.0], [178.1, -56.8], [149.1, -52.9], [148.4, -47.7]]);
const RSB = rp([[20.9, -31.2], [22.7, -20.8], [56.1, -26.4], [55.4, -30.1], [84.6, -35.1], [84.9, -31.4], [139.4, -32.7], [139.4, -31.8], [148.5, -31.8], [148.5, -38.8], [141.7, -38.7], [141.7, -39.9], [115.4, -39.5], [115.2, -43.5],
  [86.8, -38.4], [86.1, -42.1], [54.4, -36.6], [53.8, -39.2], [35.1, -35.9], [35.5, -33.4]]);
function sud(kit, bd) {
  // ---- capannone vecchio: muro grigio macchiato con le lesene, tetto in coppi muschiati a padiglione
  const VH = 3.9, VW = '#bdbab2';
  extrude(kit, RV, LS - 0.1, LS + VH, 'plaster', VW); extrude(kit, RV_W, LS - 0.1, LS + 3.2, 'plaster', VW);
  roof(kit, RV, LS + VH, { eave: 0.45, pitch: 0.42, col: '#5f574b', fascia: '#7a756c', soffit: '#8a857c', gutter: '#6a6a66', wall: VW });
  flatRoof(kit, RV_W, LS + 3.2, { fascia: '#8a857c', over: 0.3, th: 0.15, top: '#5f5a50' });
  facL(kit, RV, 2, LS, (t, L) => { // sulla strada
    kit.box('matte', '#8f8d86', ...span(t, 0, L), -0.1, 1.0, 0, 0.03);
    for (let m = 0; m <= L + 0.01; m += 6.5) { kit.box('plaster', '#aeaba3', ...span(t, m - 0.22, m + 0.22), -0.1, VH - 0.15, 0, 0.12); kit.box('matte', '#6f6c66', ...span(t, m - 0.08, m + 0.08), VH - 1.9, VH - 0.2, 0.12, 0.125); }
    for (const [a, b] of [[7.5, 18.5], [33.0, 36.5], [52.0, 57.5]]) { const [x0, x1] = span(t, a, b); kit.box('plaster', '#a5a39c', x0, x1, 0.4, 2.6, 0.0, 0.035); kit.box('matte', '#7e7b74', x0, x1, 2.6, 2.68, 0.0, 0.05); } // vani murati
    for (let m = 2.2; m < L; m += 6.5) { const [x0, x1] = span(t, m, m + 0.35 + (m * 7 % 3) * 0.15); kit.box('matte', '#7c7a74', x0, x1, VH - 2.6, VH - 0.25, 0.0, 0.032); } // colature scure
    kit.box('matte', '#6e6b64', ...span(t, 0, L), VH - 0.32, VH - 0.15, 0, 0.05); });
  facL(kit, RV, 0, LS, (t, L) => { kit.box('matte', '#8f8d86', ...span(t, 0, L), -0.1, 0.8, 0, 0.03); // sulla corte: portoni e finestrelle
    for (let m = 5; m < L - 4; m += 13) { const [a, b] = span(t, m, m + 3.4); kit.box('matte', '#6a5a48', a, b, 0, 3.0, 0, 0.05); for (let x = a + 0.15; x < b; x += 0.2) kit.box('matte', '#5a4a3a', x - 0.02, x + 0.02, 0, 3.0, 0.05, 0.06); }
    for (let m = 11; m < L - 2; m += 13) wn_(kit, t(m), 2.0, 1.2, 0.8, { frame: '#6a6a66', glass: '#2a2e30', shut: { type: 'none' }, mull: 2, grate: '#4a4a48' }); });
  for (const k of [1, 3]) facL(kit, RV, k, LS, (t, L) => { kit.box('matte', '#8f8d86', ...span(t, 0, L), -0.1, 1.0, 0, 0.03); if (k === 1) sdoor(kit, t(L / 2), 0.02, 1.0, 2.2, '#6a5a48', { panels: true }); }); // testate
  for (const k of [0, 1, 2, 3]) { const e = framesOf(RV_W)[k]; if (e.L < 3) continue; facL(kit, RV_W, k, LS, (t, L) => kit.box('matte', '#8f8d86', ...span(t, 0, L), -0.1, 1.0, 0, 0.03)); }
  // ---- capannone coi cerchi (quota strada): muro bianco-azzurro dipinto, finestrelle alte, tetto a capanna in coppi
  const MH = 4.7, MW = '#dde7ee';
  extrude(kit, RM, LS - 0.1, MH, 'plaster', MW);
  roof(kit, RM, MH, { gable: true, eave: 0.5, pitch: 0.36, col: '#7a5e4c', fascia: '#5a4a3e', gutter: '#7a7a76', wall: '#a9c8e4', soffit: '#c8d4dc' });
  facL(kit, RM, 2, 0, (t, L) => {
    paint(kit, t, L, 0.35, MH, [{ c: [3.0, 1.2], r: 2.3, col: G }, { c: [7.0, 0.6], r: 2.1, col: Y }, { c: [8.6, 3.5], r: 1.4, col: P }, { c: [12.5, 1.0], r: 1.9, col: G }, { c: [17.6, 4.3], r: 2.5, col: Y }, { c: [21.0, 0.4], r: 1.6, col: P },
      { c: [24.6, 3.0], r: 1.7, col: G }, { c: [28.0, 0.9], r: 2.0, col: Y }, { c: [31.6, 3.8], r: 1.3, col: P }, { c: [35.6, 1.4], r: 2.2, col: G }, { c: [38.9, 4.0], r: 1.6, col: Y }]);
    kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.35, 0, 0.04);
    for (const m of [5.8, 8.7, 16.3, 23.1, 30.4, 34.6]) { const [a, b] = span(t, m - 0.6, m + 0.6); kit.box('dark', '#23272a', a, b, 3.35, 3.85, -0.02, 0.0); kit.box('matte', '#e8e8e4', a - 0.05, b + 0.05, 3.3, 3.9, 0.0, 0.02); kit.box('glass', '#6a7a82', a + 0.05, b - 0.05, 3.38, 3.82, -0.01, 0.0); kit.box('metal', '#e8e8e4', (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 3.35, 3.85, 0.0, 0.03); }
    for (const m of [0.15, 19.6, L - 0.15]) pipe(kit, t(m), 0, MH - 0.1, '#4a78b8');
    { const [a, b] = span(t, 13.6, 15.4); kit.box('dark', '#2a2c2e', a, b, 0, 2.3, -0.02, 0); kit.box('matte', '#7a8288', a + 0.03, b - 0.03, 0, 2.25, -0.015, 0.01); } // porta di servizio
    for (let m = 3; m < L; m += 7.3) { const [a, b] = span(t, m, m + 0.9 + (m % 2)); kit.box('matte', '#3a3a44', a, b, 0.55 + (m % 3) * 0.1, 0.62 + (m % 3) * 0.1, 0.02, 0.03); } }); // scarabocchi
  facL(kit, RM, 3, LS, (t, L) => { // testata ovest sopra il capannone vecchio: azzurra col grande disco giallo e la scala esterna
    kit.box('matte', '#a9c8e4', ...span(t, 0, L), 0, MH - LS, 0, 0.012);
    paint(kit, t, L, 0, MH - LS, [{ c: [L * 0.55, 3.9], r: 2.5, col: Y }, { c: [0.4, 3.0], r: 1.6, col: P }], 0.02);
    wn_(kit, t(L * 0.55), 3.7, 0.7, 0.9, { frame: '#e8e8e4', glass: '#2a3036', shut: { type: 'none' }, mull: 0 });
    for (let k = 0; k < 12; k++) { const m = L - 0.6 - k * 0.3, h = 0.2 * (k + 1); const [a, b] = span(t, m - 0.3, m); kit.box('plaster', '#eceeec', a, b, 0, h, 0.0, 1.0); }
    { const [a, b] = span(t, L - 4.2, L - 0.6); kit.box('plaster', '#eceeec', a, b, 2.4, 3.3, 0.9, 1.0); }
    sdoor(kit, t(L - 5.0), 2.42, 0.9, 2.0, '#6a7a8a', { step: null }); { const [a, b] = span(t, L - 5.6, L - 4.2); kit.box('plaster', '#eceeec', a, b, 2.2, 2.42, 0, 1.0); }
    { const [a, b] = span(t, 0.8, 1.6); kit.box('dark', '#1a1c1e', a, b, 0.3, 0.9, -0.02, 0); } });
  facL(kit, RM, 0, LS, (t, L) => { kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 1.5, 0, 0.04); for (let m = 4; m < L - 2; m += 6) wn_(kit, t(m), 2.6, 1.2, 0.8, { frame: '#6a6a66', glass: '#2a2e30', shut: { type: 'none' }, mull: 1 }); });
  // ---- capannone a finestre a nastro (quota strada): tre finestroni in ferro, cerchi e arco, bocche di lupo
  const WH = 4.4;
  extrude(kit, RW, -0.1, WH, 'plaster', '#eef0ee'); flatRoof(kit, RW, WH, { fascia: '#e4e6e4', over: 0.12, th: 0.2, top: '#e2e2de', parapet: 0.25 });
  facL(kit, RW, 2, 0, (t, L) => {
    paint(kit, t, L, 0.7, WH, [{ ring: [4.6, -0.4], r: 3.4, w: 0.45, a0: 0, a1: Math.PI, col: Y }, { c: [4.6, 1.6], r: 1.5, col: G }, { c: [0.6, 3.4], r: 0.9, col: P }, { c: [16.1, 3.9], r: 0.45, col: P }, { c: [24.6, 2.8], r: 1.5, col: P }]);
    kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.7, 0, 0.04); ventRow(kit, t, 0.6, L);
    for (const [m, s] of [[9.4, 1], [15.6, 2], [21.6, 3]]) steelWin(kit, t(m), 1.45, 5.0, 2.0, 6, 3, s);
    pipe(kit, t(L - 0.2), 0, WH, '#9a9a96'); });
  // ---- corpo dipinto in testa (quota strada)
  const BH = 5.2;
  extrude(kit, RMB, -0.1, BH, 'plaster', '#c9dcec'); flatRoof(kit, RMB, BH, { fascia: '#dfe6ec', over: 0.12, th: 0.2, top: '#d8dcdc', parapet: 0.2 });
  facL(kit, RMB, 0, 0, (t, L) => {
    paint(kit, t, L, 0.7, BH, [{ c: [1.0, 1.4], r: 1.5, col: Y }, { ring: [6.6, 0.4], r: 3.6, w: 0.5, a0: 0, a1: Math.PI, col: '#efd36a' }, { c: [6.6, 1.6], r: 1.6, col: G }, { c: [10.8, 3.7], r: 0.5, col: P }, { c: [13.6, 3.2], r: 1.1, col: G }, { c: [16.6, 2.4], r: 1.9, col: P }]);
    kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.7, 0, 0.04); ventRow(kit, t, 0.4, L - 0.3); });
  facL(kit, RMB, 1, 0, (t, L) => { kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.7, 0, 0.04); paint(kit, t, L, 0.7, BH, [{ c: [3.0, 2.4], r: 1.8, col: P }, { c: [9.5, 1.2], r: 2.2, col: G }, { c: [16.0, 3.2], r: 1.6, col: Y }, { c: [24.0, 1.8], r: 2.0, col: P }]); });
  // ---- corpo a shed dietro le palazzine (quota strada)
  extrude(kit, RREAR, LS - 0.1, 5.4, 'plaster', '#d8d8d2'); sawRoof(kit, FR.M, 149.5, 178.0, -52.5, -32.2, 5.4, { pz: 5.5, rise: 1.0, col: '#c8cac6' });
  // ---- edificio sud sulla corte: un piano e mezzo, tetto piano bianco, a est il porticato ad archi sotto le finestre con gli scuri
  extrude(kit, RSB, LS - 0.1, LS + 5.6, 'plaster', '#e6e4de'); flatRoof(kit, RSB, LS + 5.6, { fascia: '#d8d6d0', over: 0.2, th: 0.2, top: '#e8e8e4' });
  for (const e of framesOf(RSB)) { if (e.L < 6) continue; kit.base = T(LS).multiply(e.M); kit.box('matte', '#a8a49a', -0.02, e.L + 0.02, -0.1, 0.6, 0, 0.04);
    const mid = toR([(e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2]);
    if (Math.abs(mid[0] - 112) < 30 && mid[1] > -33.5) { for (let k = 0; k < 3; k++) { const x = e.L - 4 - k * 3.4; kit.box('dark', '#2a2622', x - 1.3, x + 1.3, 0, 2.4, -0.02, 0); const g = new THREE.CylinderGeometry(1.3, 1.3, 0.05, 16, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); geo(kit, 'dark', g, '#2a2622', x, 2.4, -0.01); }
      for (let x = e.L - 4; x > 3; x -= 3.4) wn_(kit, x, 3.5, 1.0, 1.2, brownWin(true)); }
    else for (let x = 3; x < e.L - 2; x += 7) { kit.box('matte', '#7a6a58', x, x + 2.8, 0, 3.0, 0, 0.05); wn_(kit, x + 4.6, 3.4, 1.2, 1.0, { frame: '#6a6a66', glass: '#2a2e30', shut: { type: 'none' }, mull: 1 }); }
    I(kit); }
  done(bd, LS + 6.5, 4.7);
}

// ================================================================ palazzine bianche a fasce blu (367670560)
// a quota strada: corpo est a due piani (u 150.5-164), corpo a tre piani (u 138-145.6) col balcone, torretta delle scale a gradoni
// (u 145.6-150.5) che sporge sul piazzale, corpo basso dietro
function uffici(kit, bd) {
  const WT = '#f2f2ee', RE = FR.R(150.5, 164.1, -21.7, -11.6), RT = FR.R(138.1, 145.6, -24.8, -10.8), RB = FR.R(145.6, 150.5, -24.8, -9.1), RK = FR.R(139.4, 152.5, -31.9, -24.8);
  const fl = 3.2;
  extrude(kit, RE, LS - 0.1, 7.0, 'plaster', WT); extrude(kit, RT, LS - 0.1, 9.6, 'plaster', WT); extrude(kit, RB, LS - 0.1, 10.0, 'plaster', WT); extrude(kit, RK, LS - 0.1, 6.6, 'plaster', WT);
  const blueRoof = (R, h, over = 0.35) => flatRoof(kit, R, h, { fascia: BLU, over, th: 0.22, top: '#8a8a86', fasciaH: 0.38 });
  blueRoof(RE, 7.0); blueRoof(RT, 9.6); blueRoof(RK, 6.6, 0.2);
  { // torretta a gradoni: tre risalti con la cornice blu
    blueRoof(RB, 10.0, 0.3); const R2 = FR.R(146.2, 149.9, -24.0, -9.9), R3 = FR.R(146.8, 149.3, -23.2, -10.7);
    extrude(kit, R2, 10.0, 10.9, 'plaster', WT); blueRoof(R2, 10.9, 0.22); extrude(kit, R3, 10.9, 11.6, 'plaster', WT); blueRoof(R3, 11.6, 0.18); }
  const stripes = (t, L, ys2) => { for (const y of ys2) { kit.box('matte', BLU, ...span(t, -0.02, L + 0.02), y, y + 0.09, 0, 0.04); kit.box('matte', BLU, ...span(t, -0.02, L + 0.02), y + 0.2, y + 0.29, 0, 0.04); } };
  const base = (t, L) => { kit.box('matte', BLU, ...span(t, -0.02, L + 0.02), LS - 0.1, 0.35, 0, 0.05); };
  // corpo est: porta al centro con la pensilina, finestre con le inferriate a rombi al piano terra
  facL(kit, RE, 2, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2]);
    sdoor(kit, t(L / 2), 0.02, 1.2, 2.3, '#8a5a32', { panels: true, frame: '#6a4228' }); { const [a, b] = span(t, L / 2 - 1.0, L / 2 + 1.0); kit.box('matte', '#e8e8e4', a, b, 2.55, 2.65, 0, 0.8); }
    for (const m of [2.2, L - 2.2]) { wn_(kit, t(m), 0.9, 1.3, 1.4, brownWin(true)); diamond(kit, t(m), 0.9, 1.4, 1.4); }
    for (const m of [2.2, L / 2, L - 2.2]) wn_(kit, t(m), fl + 0.9, 1.2, 1.4, brownWin(true));
    { const [a, b] = span(t, L / 2 + 1.0, L / 2 + 1.4); kit.box('matte', '#2a5aa8', a, b, 1.2, 1.6, 0, 0.03); } });
  for (const k of [1, 0]) facL(kit, RE, k, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2]); for (let m = 2; m < L - 1; m += 3.4) { wn_(kit, t(m), 0.9, 1.1, 1.3, brownWin(true)); wn_(kit, t(m), fl + 0.9, 1.1, 1.3, brownWin(true)); } });
  // corpo a tre piani: due porte in legno, inferriate, balcone al primo piano con la ringhiera tubolare
  facL(kit, RT, 2, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2, 2 * fl - 0.2]);
    sdoor(kit, t(2.4), 0.02, 1.0, 2.3, '#8a5a32', { panels: true, frame: '#6a4228' }); sdoor(kit, t(5.9), 0.02, 1.0, 2.3, '#8a5a32', { panels: true, frame: '#6a4228' });
    wn_(kit, t(4.15), 0.9, 1.4, 1.4, brownWin(true)); diamond(kit, t(4.15), 0.9, 1.5, 1.4);
    wn_(kit, t(5.6), fl + 0.9, 1.1, 1.3, brownWin(true)); diamond(kit, t(5.6), fl + 0.9, 1.2, 1.3); fr_door(kit, t, 1.8, fl);
    { const [a, b] = span(t, 0.2, 3.4); kit.box('matte', '#e8e8e4', a, b, fl, fl + 0.14, 0, 1.2); for (let x = a + 0.05; x <= b; x += 0.8) kit.box('metal', '#c8ccce', x - 0.02, x + 0.02, fl + 0.14, fl + 1.1, 1.12, 1.16); for (const y of [fl + 0.6, fl + 1.1]) kit.box('metal', '#c8ccce', a, b, y - 0.02, y + 0.02, 1.12, 1.16); }
    for (const m of [2.0, 5.4]) wn_(kit, t(m), 2 * fl + 0.9, 1.1, 1.3, brownWin(true)); ac(kit, t(6.6), fl + 0.4); });
  for (const k of [1, 3]) facL(kit, RT, k, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2, 2 * fl - 0.2]); for (let m = 2.2; m < L - 1; m += 3.6) for (const y of [0.9, fl + 0.9, 2 * fl + 0.9]) wn_(kit, t(m), y, 1.0, 1.3, brownWin(y > 1)); });
  facL(kit, RB, 2, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2, 2 * fl - 0.2, 3 * fl - 0.3]); wn_(kit, t(L / 2), 0.9, 1.3, 1.4, brownWin(true)); diamond(kit, t(L / 2), 0.9, 1.4, 1.4);
    for (const y of [fl + 0.9, 2 * fl + 0.9]) wn_(kit, t(L / 2), y, 1.4, 1.4, brownWin(true)); });
  for (const k of [1, 3]) facL(kit, RB, k, 0, (t, L) => { if (L < 3) return; base(t, L); stripes(t, L, [fl - 0.2, 2 * fl - 0.2, 3 * fl - 0.3]); });
  for (const k of [0, 1, 3]) facL(kit, RK, k, 0, (t, L) => { base(t, L); stripes(t, L, [fl - 0.2]); for (let m = 2; m < L - 1; m += 3.3) wn_(kit, t(m), fl + 0.9, 1.0, 1.2, brownWin(true)); });
  facL(kit, RT, 3, LS, (t, L) => kit.box('matte', BLU, ...span(t, 0, L), -0.1, 1.55, 0, 0.05)); // zoccolo verso la rampa
  done(bd, 11.8, 9.6);
}
function fr_door(kit, t, m, fl) { // portafinestra sul balcone
  sdoor(kit, t(m), fl + 0.15, 0.9, 2.2, '#8a5a32', { glazed: true, frame: '#6a4228', step: null });
}

// ---- casetta azzurra a capanna in fondo alla rampa (367671502): garage sotto, balcone sopra
function casetta(kit, bd) {
  const R = FR.R(128.3, 135.0, -17.4, -9.6), H = 5.8, AZ = '#b6d6da';
  extrude(kit, R, LS - 0.1, LS + H, 'plaster', AZ);
  const r = roof(kit, R, LS + H, { gable: true, eave: 0.45, pitch: 0.45, col: '#6e6a66', fascia: '#f2f2ee', gutter: '#9a9a96', wall: AZ, soffit: '#eef0ee' });
  facL(kit, R, 1, LS, (t, L) => { kit.box('matte', '#9aa8aa', ...span(t, 0, L), -0.1, 0.5, 0, 0.04);
    const [a, b] = span(t, L * 0.25, L * 0.25 + 2.4); kit.box('matte', '#7a6a58', a, b, 0, 2.3, 0, 0.05); for (let y = 0.25; y < 2.3; y += 0.25) kit.box('matte', '#6a5a48', a, b, y, y + 0.03, 0.05, 0.06);
    wn_(kit, t(L * 0.72), 0.9, 1.0, 1.2, { frame: '#f2f2ee', glass: '#2a3036', shut: { type: 'none' }, mull: 1, grate: '#3a3c3e' });
    sdoor(kit, t(L * 0.4), 2.95, 0.9, 2.2, '#f2f2ee', { glazed: true, frame: '#e2e2de', step: null }); wn_(kit, t(L * 0.75), 3.7, 0.9, 1.1, { frame: '#f2f2ee', glass: '#2a3036', shut: { type: 'roller', col: '#e8e8e2', closed: 0.5 }, mull: 1 });
    { const [x0, x1] = span(t, 0.3, L - 0.3); kit.box('matte', '#eef0ee', x0, x1, 2.8, 2.95, 0, 1.1); for (let x = x0 + 0.06; x <= x1; x += 0.11) kit.box('metal', '#dcdcd8', x - 0.012, x + 0.012, 2.95, 3.95, 1.05, 1.08); kit.box('metal', '#dcdcd8', x0, x1, 3.92, 3.97, 1.0, 1.1); } });
  facL(kit, R, 2, LS, (t, L) => { kit.box('matte', '#9aa8aa', ...span(t, 0, L), -0.1, 0.5, 0, 0.04); wn_(kit, t(L / 2), 3.7, 0.9, 1.1, { frame: '#f2f2ee', glass: '#2a3036', shut: { type: 'roller', col: '#e8e8e2', closed: 0.3 }, mull: 1 }); });
  done(bd, r.top + 0.2, LS + H);
}
// ---- corpo a shed dietro la corte (367675780)
function retro(kit, bd) {
  extrude(kit, bd.poly, LS - 0.1, LS + 5.0, 'plaster', '#dcdad4');
  sawRoof(kit, FR.M, 115.6, 148.2, -43.3, -39.8, LS + 5.0, { pz: 4.6, rise: 0.9, col: '#c4c6c2' });
  for (const e of framesOf(bd.poly)) { if (e.L < 5) continue; kit.base = T(LS).multiply(e.M); kit.box('matte', '#a8a49a', -0.02, e.L + 0.02, -0.1, 0.6, 0, 0.04); for (let x = 2; x < e.L - 2; x += 4.5) wn_(kit, x, 2.4, 2.4, 1.2, { frame: '#6a6a66', glass: '#2a2e30', shut: { type: 'none' }, mull: 3 }); I(kit); }
  done(bd, LS + 5.6, LS + 5.0);
}

export const VI_CUSTOM = { [VI_IDS.VI_POLO]: polo, [VI_IDS.VI_GRANDE]: grande, [VI_IDS.VI_SUD]: sud, [VI_IDS.VI_UFFICI]: uffici, [VI_IDS.VI_CASETTA]: casetta, [VI_IDS.VI_RETRO]: retro };

// ================================================================ lotti
export function veloIndLot(o) {
  const { kit, col, ctx } = o;
  const tree = (sp, x, y, H, w, c, light = 0.6, h = viY(x, y) ?? 0) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: h }); col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), h + 3, null, [h - 0.3, h + 3]); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: viY(x, y) ?? 0 });
  let ci = 0; const CC = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#a8302a', '#5a5a5a', '#d8d8d4', '#7a8088', '#2f55a0', '#e6e6e0'];
  const car = (x, y, a, h = viY(x, y) ?? 0) => { const m = makeCarModel(CC[ci++ % CC.length]); m.position.set(x, h, -y); m.rotation.y = a; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, a), h + 1.4, null, [h - 0.3, h + 1.4]); };
  const segBox = (A, B, y0, y1, d0, d1, mat, c) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box(mat, c, 0, L, y0, y1, d0, d1); I(kit); return { L, a }; };

  // ---------------------------------------------------------------- nord-ovest: scarpata, piazzale asfaltato, staccionata, tettoia, auto
  { const uW = (v) => 3.65 + (v - 8.4) * (-10.55 / 35.6), uE = (v) => Math.min(96.5 + (v - 8.4) * (-3.3 / 13.2), 13.4 + (44.5 - v) * 3.485 + 0.8);
    const row = (v, a, b, n = 64) => Array.from({ length: n + 1 }, (_, k) => { const u = lerp(a, b, k / n), [x, y] = FR.p(u, v); return [x, y, nDepth(u, v)]; });
    sheet(o, ys(8.4, 45.0, 1.0).map((v) => row(v, uW(v) - 0.6, uE(v))), 'terrain', 0.01);
    sheet(o, ys(10.9, 41.5, 1.0).map((v) => row(v, uW(v) + 2.7, uE(v))), 'asphalt', 0.05); }
  // stalli dipinti davanti all'avancorpo e sotto la tettoia
  kit.base = T(LN + 0.065).multiply(FP.M);
  for (let u = 16.5; u < 44; u += 2.6) kit.box('matte', '#d8d8d2', u - 0.06, u + 0.06, 0, 0.01, 19.8, 24.6);
  for (let u = 44.8; u < 68; u += 2.6) kit.box('matte', '#d8d8d2', u - 0.06, u + 0.06, 0, 0.01, 19.2, 24.6);
  kit.box('matte', '#d8d8d2', 16.5, 67.6, 0, 0.01, 24.5, 24.62); I(kit);
  // tettoia sulle campate: pilastri in ferro, copertura in lamiera chiara inclinata, trave di bordo bianca
  { kit.base = T(LN).multiply(FP.M); const z0 = 18.9, z1 = 25.1, h0 = 3.45, h1 = 3.05, sl = Math.atan2(h0 - h1, z1 - z0);
    for (const u of [44.7, 50.5, 56.3, 62.1, 67.7]) { kit.box('metal', '#8a8e90', u - 0.09, u + 0.09, 0, h1, z1 - 0.3, z1 - 0.12); kit.box('matte', '#b8b4aa', u - 0.16, u + 0.16, -0.05, 0.12, z1 - 0.38, z1 - 0.04); }
    const g = new THREE.BoxGeometry(23.6, 0.08, Math.hypot(z1 - z0, h0 - h1)); g.rotateX(sl); geo(kit, 'metal', g, '#c8ccc8', 56.2, (h0 + h1) / 2 + 0.04, (z0 + z1) / 2);
    for (let u = 44.6; u < 67.9; u += 0.25) kit.box('metal', '#b4b8b4', u - 0.02, u + 0.02, h1 + 0.08, h1 + 0.12, z1 - 0.25, z1 - 0.05);
    kit.box('matte', '#eef0ee', 44.4, 68.0, h1 - 0.3, h1 + 0.1, z1 - 0.12, z1); for (let u = 47.6; u < 67; u += 5.8) kit.box('metal', '#8a8e90', u - 0.05, u + 0.05, h1 - 0.15, h0 - 0.1, z0, z1);
    I(kit); col.addPolygon(boxPolyRot(...[FP.p(56.2, -24.95)].map(([x, y]) => [x, -y])[0], 11.8, 0.15, FP.ang), LN + 3.0, null, [LN - 0.3, LN + 3.0]); }
  // auto: sotto la tettoia, davanti all'avancorpo, davanti agli uffici
  {
    // l'auto guarda verso il muro: direzione dati (-v del capannone) = (sin a, -cos a); rotazione y = atan2(dx, -dy)
    const ry = FP.ang;
    for (const u of [46.1, 51.3, 53.9, 59.1, 64.3, 66.9]) { const [x, y] = FP.p(u, -21.8); car(x, y, ry, LN); }
    for (const u of [18.4, 23.6, 31.4, 39.2]) { const [x, y] = FP.p(u, -22.0); car(x, y, ry, LN); }
    for (const [u, v] of [[30, -33], [58, -30]]) { const [x, y] = FP.p(u, v); car(x, y, ry + Math.PI / 2, LN); } }
  // scaletta dagli uffici al piazzale, con la ringhiera
  { kit.base = FP.M; const zf = 18.95; for (let k = 0; k < 8; k++) { const h = -k * (Math.abs(LN) / 8), z = zf + 0.4 + k * 0.3; kit.box('matte', '#c8c4ba', 73.0, 74.4, LN, h, z, z + 0.3); }
    for (const u of [73.0, 74.4]) { tube(kit, [u, 0.95, zf + 0.4], [u, LN + 0.95, zf + 2.8], 0.025, '#c8ccce'); for (let k = 0; k <= 3; k++) { const z = zf + 0.4 + k * 0.8, h = -k * 0.8 * Math.abs(LN) / 2.4; tube(kit, [u, h, z], [u, h + 0.95, z], 0.02, '#c8ccce'); } }
    kit.box('matte', '#c8c4ba', 72.6, 74.8, LN - 0.05, 0.0, zf, zf + 0.4); I(kit); }
  // staccionata di legno grigia sul ciglio della scarpata (verso la via e verso via Venticinque Aprile)
  const picket = (A, B, y0 = 0) => { const { L } = segBox(A, B, y0 + 0.32, y0 + 0.4, -0.04, 0.0, 'matte', '#9e9a90'); const a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
    kit.box('matte', '#9e9a90', 0, L, y0 + 0.95, y0 + 1.03, -0.04, 0.0);
    for (let x = 0.05; x < L; x += 0.16) { const h = 1.22 + ((x * 13) % 0.06); kit.box('matte', (x * 7) % 1 < 0.5 ? '#b0aca2' : '#a39f95', x - 0.04, x + 0.04, y0 + 0.05, y0 + h, 0.0, 0.022); kit.box('matte', '#b0aca2', x - 0.022, x + 0.022, y0 + h, y0 + h + 0.07, 0.0, 0.022); }
    for (let x = 0; x <= L; x += 2.4) kit.box('matte', '#7e7a70', x - 0.05, x + 0.05, y0 - 0.2, y0 + 1.15, -0.12, -0.04);
    I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.08, a), 1.3); };
  picket(FR.p(4.2, 8.6), FR.p(90.0, 8.6), -0.05); picket(FR.p(3.9, 9.0), FR.p(-6.4, 43.4), -0.05);
  // pannelli azzurri dipinti sul ciglio nord-ovest
  { const A = FR.p(-6.5, 44.6), B = FP.p(-0.2, -16.3), { L, a } = segBox(A, B, -0.1, 2.0, -0.06, 0.0, 'matte', '#6a9ad0'); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
    for (let x = 0; x <= L; x += 2.5) kit.box('metal', '#4a6a90', x - 0.05, x + 0.05, -0.1, 2.05, -0.1, 0.02);
    paint(kit, (u) => u, L, 0, 2.0, [{ c: [3, 0.6], r: 1.0, col: P }, { c: [8.5, 1.4], r: 0.9, col: Y }, { c: [14, 0.3], r: 1.2, col: G }], 0.005); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), 2.0); }
  // passo carraio a quota strada verso il cortile interno, armadi tecnici con la targa, cancello scorrevole, faro
  surface(o, rp([[96.5, 4.6], [106.8, 4.6], [106.9, 16.5], [107.1, 27.6], [112.4, 29.3], [188.2, 29.1], [211.4, 36.8], [130.3, 57.4], [130.8, 59.3], [38.2, 82.8]]).concat([FP.p(0, 0), FP.p(75.64, 0), FP.p(75.67, -7.03), FP.p(82.87, -7.09), FP.p(82.92, -18.95)]), 'concrete', 0.06);
  { const C = FR.p(98.2, 16.0), a = FR.ang + Math.PI / 2; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(C[0], 0, -C[1]); // armadi grigi lungo il lato ovest del passo
    for (let k = 0; k < 5; k++) { const x = -4.6 + k * 1.84; kit.box('metal', '#7e868c', x, x + 1.8, 0, 2.4, -0.6, 0.6); kit.box('metal', '#6a7278', x + 0.88, x + 0.92, 0.1, 2.3, 0.6, 0.62); for (let y = 0.5; y < 2.3; y += 0.6) kit.box('metal', '#8e969c', x + 0.1, x + 1.7, y, y + 0.03, 0.6, 0.62); kit.box('matte', '#e8d84a', x + 0.3, x + 0.55, 1.6, 1.85, 0.6, 0.63); }
    kit.box('metal', '#5e666c', -4.7, 4.6, 2.4, 2.5, -0.68, 0.68); kit.box('metal', '#8a9096', -2.0, -1.9, 2.5, 3.1, -0.05, 0.05); kit.box('metal', '#8a9096', 1.9, 2.0, 2.5, 3.1, -0.05, 0.05);
    kit.box('matte', '#2a4a7a', 3.2, 4.4, 0.4, 2.0, 0.62, 0.66); kit.box('matte', '#e8eef2', 3.3, 4.3, 0.5, 1.9, 0.66, 0.67); // tabella della zona (mappa stilizzata)
    I(kit); { const S = FR.p(98.2, 10.6), M = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(S[0], 0, -S[1]); kit.base = M; for (const x of [-1.7, 1.7]) kit.box('metal', '#8a9096', x - 0.04, x + 0.04, 0, 2.9, -0.04, 0.04); kit.box('matte', '#f4f4f0', -1.9, 1.9, 2.3, 2.9, 0.04, 0.08); I(kit);
      ctx?.sign?.({ M }, 0, 2.6, 0.09, 3.6, 0.5, 'POLO INDUSTRIALE', { bg: '#f4f4f0', fg: '#2a3a5a', font: 'bold 64px Arial', h: 80 }); col.addPolygon(boxPolyRot(S[0], -S[1], 0.1, 0.1, 0), 2.9); }
    col.addPolygon(boxPolyRot(C[0], -C[1], 4.7, 0.7, a), 2.5); }
  { const A = FR.p(99.4, 22.5), B = FR.p(106.6, 22.5), { L } = segBox(A, B, 0.08, 1.25, -0.03, 0.03, 'metal', '#8a8e92'); const a = FR.ang; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); // cancello scorrevole basso
    for (let x = 0.1; x < L; x += 0.12) kit.box('metal', '#9a9ea2', x - 0.012, x + 0.012, 0.1, 1.2, -0.02, 0.02); kit.box('metal', '#6a6e72', -0.3, 0.0, 0, 1.6, -0.15, 0.15); kit.box('metal', '#6a6e72', L, L + 0.3, 0, 1.6, -0.15, 0.15); kit.box('metal', '#5a5c5c', -3.0, L, 0, 0.04, -0.05, 0.05);
    I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.3); }
  { const [x, y] = FR.p(97.6, 12.8); I(kit); const g = new THREE.CylinderGeometry(0.09, 0.16, 11.5, 8); geo(kit, 'metal', g, '#9aa0a4', x, 5.75, -y); for (const s of [-1, 1]) { kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y); kit.box('metal', '#5a5e62', s * 0.5 - 0.35, s * 0.5 + 0.35, 11.3, 11.55, -0.3, 0.1); kit.box('glass', '#f4f2e8', s * 0.5 - 0.3, s * 0.5 + 0.3, 11.28, 11.3, -0.25, 0.05); I(kit); } col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 4); }
  // tettoia scura sul fianco ovest del capannone coi murales (u 106.9-112.4)
  { const R = rp([[106.9, 16.5], [112.4, 16.4], [112.4, 27.5], [107.1, 27.6]]); for (const [u, v] of [[107.2, 16.8], [107.3, 27.2]]) { const [x, y] = FR.p(u, v); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('metal', '#3a3e42', -0.12, 0.12, 0, 4.1, -0.12, 0.12); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 4); }
    flatRoof(kit, R, 4.1, { fascia: '#2e3236', over: 0.4, th: 0.3, top: '#3a3e42', fasciaH: 0.5 }); }
  // erbacce lungo la staccionata
  for (let u = 6; u < 88; u += 3.1) { const [x, y] = FR.p(u + ((u * 7) % 2), 9.2 + ((u * 3) % 1)); bush(x, y, 0.5 + ((u * 5) % 3) * 0.15, 0.7, '#6a8a3a', 0.6); }
  { const [x, y] = FR.p(-3.0, 22.0); tree('broad', x, y, 7.5, 1.0, '#4e7e30', 0.6, 0); }

  // ---------------------------------------------------------------- sud-est: scarpata, corte, rampa, piazzale delle palazzine, guardrail, pali
  { const rows = ys(8.4, 89.0, 1.0).map((u) => { const a = -5.6, b = u < 11.4 ? -5.6 - (u - 8.4) * 0.97 - 0.3 : u <= 85.01 ? -8.5 - (u - 11.4) * 0.0094 - 0.5 : -18.3;
      return Array.from({ length: 9 }, (_, k) => { const v = lerp(a, b, k / 8), [x, y] = FR.p(u, v); return [x, y, sDepth(u, v)]; }); });
    sheet(o, rows, 'terrain', 0.01); }
  { const vN = (u) => (u < 89 ? -16.3 - (u - 20.8) * 0.0149 + 0.4 : u < 128.25 ? -17.55 : -9.6);
    const K = [[20.8, -17.0], [22.7, -21.6], [56.1, -27.2], [56.2, -31.0], [84.6, -36.0], [84.7, -32.2], [140.0, -33.5]];
    const vS = (u) => { for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
    const rows = ys(20.8, 140.0, 1.0).map((u) => Array.from({ length: 17 }, (_, k) => { const v = lerp(vN(u), vS(u), k / 16), [x, y] = FR.p(u, v); return [x, y, sDepth(u, v)]; }));
    sheet(o, rows, 'terrain', 0.01);
    sheet(o, ys(40.0, 140.0, 1.0).map((u) => Array.from({ length: 13 }, (_, k) => { const v = lerp(vN(u) - 0.5, vS(u) + 0.6, k / 12), [x, y] = FR.p(u, v); return [x, y, sDepth(u, v)]; })), 'asphalt', 0.05); }
  // rampa in cemento con la ringhiera tubolare lungo il corpo a tre piani
  { kit.base = FR.M; const u0 = 135.6, u1 = 138.0; for (let k = 0; k < 10; k++) { const v = -9.8 - k * 1.0, h = sDepth(137, v - 0.5); kit.box('matte', '#c8c4ba', u0, u1, LS - 0.1, h + 0.06, -v, -v + 1.0); }
    for (const u of [u0, u1 - 0.05]) { for (let k = 0; k < 10; k++) { const v = -9.8 - k * 1.0, h = sDepth(137, v); tube(kit, [u, h + 1.0, -v], [u, sDepth(137, v - 1) + 1.0, -(v - 1)], 0.024, '#d8dcde'); tube(kit, [u, h, -v], [u, h + 1.0, -v], 0.02, '#d8dcde'); } }
    I(kit); }
  // piazzale asfaltato delle palazzine e del capannone a nastro, cemento davanti al capannone coi cerchi
  surface(o, rp([[128.3, -4.6], [208.0, -4.6], [207.8, -9.8], [189.1, -9.45], [189.0, -14.2], [164.0, -13.85], [164.1, -11.7], [150.5, -11.55], [150.5, -9.15], [145.6, -9.15], [145.6, -10.9], [138.1, -10.8], [138.1, -9.6], [128.3, -9.6]]), 'asphalt', 0.06);
  surface(o, rp([[89.0, -5.4], [128.3, -5.4], [128.3, -9.5], [89.0, -9.5]]), 'concrete', 0.065);
  // guardrail arrugginito davanti al capannone coi cerchi
  { const A = FR.p(89.5, -5.2), B = FR.p(127.5, -5.2), { L, a } = segBox(A, B, 0.45, 0.76, -0.02, 0.05, 'metal', '#7a5236'); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
    kit.box('metal', '#6a4a30', 0, L, 0.55, 0.66, 0.05, 0.09); for (let x = 0; x <= L; x += 2.0) kit.box('metal', '#5a3e28', x - 0.06, x + 0.06, 0, 0.72, -0.12, 0.0); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), 0.8); }
  // pali della linea sul ciglio sud-est, con i fili; edera sul palo davanti al capannone vecchio
  { const P2 = [[18, -4.9], [56, -4.9], [92, -4.9], [124, -4.9]].map(([u, v]) => FR.p(u, v));
    for (const [x, y] of P2) { I(kit); const g = new THREE.CylinderGeometry(0.11, 0.17, 9.0, 8); geo(kit, 'matte', g, '#a8a49c', x, 4.5, -y); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y); kit.box('metal', '#6a6a66', -0.6, 0.6, 8.6, 8.7, -0.05, 0.05); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 4); }
    for (let i = 1; i < P2.length; i++) for (const s of [-0.55, 0.55]) { const [ax, ay] = P2[i - 1], [bx, by] = P2[i], nx = -Math.sin(FR.ang) * s, ny = Math.cos(FR.ang) * s; let prev = [ax + nx, 8.7, -(ay + ny)];
      for (let k = 1; k <= 4; k++) { const f = k / 4, sag = Math.sin(Math.PI * f) * 0.5, p = [ax + (bx - ax) * f + nx, 8.7 - sag, -(ay + (by - ay) * f + ny)]; tube(kit, prev, p, 0.008, '#2a2a2a'); prev = p; } }
    { const [x, y] = P2[1]; I(kit); for (let h = 0.2; h < 6; h += 0.35) { const g = new THREE.SphereGeometry(0.26 + ((h * 7) % 1) * 0.12, 6, 4); geo(kit, 'leaf', g, '#3e5e2a', x + Math.sin(h * 3) * 0.12, h, -y + Math.cos(h * 3) * 0.12); } } }
  // erbacce, rovi e arbusti al piede del capannone vecchio, alberi del boschetto a sud, siepe all'incrocio
  for (let u = 14; u < 88; u += 2.7) { const [x, y] = FR.p(u + ((u * 7) % 1.3), -8.0 + ((u * 3) % 0.4)); bush(x, y, 0.7 + ((u * 5) % 4) * 0.3, 0.7, (u * 3) % 2 < 1 ? '#5a7a32' : '#6a8a3a', 0.58); }
  for (const [u, v, H] of [[30, -48, 12], [46, -46, 10], [62, -50, 13], [78, -52, 11], [96, -52, 12], [112, -55, 10], [24, -40, 9]]) { const [x, y] = FR.p(u, v); tree('broad', x, y, H, 1.05, '#3e6a2a', 0.55, 0); }
  { const [x, y] = FR.p(4.0, -22.0); tree('broad', x, y, 9.5, 1.1, '#4e7e30', 0.6, 0); }
  // cassoni, bancali e un furgone nella corte
  { for (const [u, v] of [[62, -24], [70, -26], [100, -22], [104, -23.5]]) { const [x, y] = FR.p(u, v), h = sDepth(u, v); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, h, -y); kit.box('matte', '#a8865a', -0.6, 0.6, 0, 0.14, -0.5, 0.5); kit.box('matte', '#a8865a', -0.6, 0.6, 0.28, 0.42, -0.5, 0.5); kit.box('matte', '#8a6a48', -0.55, 0.55, 0.14, 0.28, -0.45, 0.45); I(kit); }
    const [x, y] = FR.p(85, -24.5); car(x, y, Math.atan2(Math.cos(FR.ang), -Math.sin(FR.ang)), LS); }
}
