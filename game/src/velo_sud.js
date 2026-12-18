// Lato sud di via Angelo Velo e casette verso via Roma (gruppi B ed E; foto Street View 2025-04 l00-l06, v00-v09,
// w725/w740; ortofoto z19). Le foto servono solo da riferimento visivo: nessun nome, nessun marchio (l'insegna del
// capannone è generica).
//  - casa grigio-bianca sul ciglio di via Roma (367672631 + 367671348): torretta centrale a tre piani col poggiolo a
//    colonnine bianche, ali più basse, scuri verde salvia, tetto scuro; davanti l'acero rosso, la palma, il cipresso, il
//    muretto coi pilastrini e la rete, gli armadi dei contatori.
//  - capannone col tetto a shed (367673991): corpo uffici grigio sul fronte, tettoia coi pilastri rosso scuro, insegna
//    generica, piazzale coi bancali di mattoni; il cancello scorrevole scuro fra il pilastro bianco col globo e il pilastro
//    di mattoni.
//  - casetta (367675035): un piano, intonaco rosato, tetto a padiglione in coppi, basculante azzurra; l'albero di Giuda.
//  - lungo la corsia bassa: il muro di mattoni a fasce di ciottoli coi pilastri, il bambù e l'alloro dietro, il cancello
//    di ferro nero.
//  - blocco a schiera (367670334): casa gialla a tre piani (palme, cipresso, staccionata di legno), casa bianca col loggiato a
//    colonne e la ringhiera di ghisa, la porta ad arco, le vetrate del garage, la casa color crema con gli avvolgibili
//    rossi (prato, olivo, recinzione a sbarre grigie); davanti il cortile in ghiaia coi muretti bianchi.
//  - casa gialla col pino (367670078) e, dietro, la casa bianca a padiglione col banano (367672600), la casa crema
//    (367673289), gli annessi bassi e le tettoie (367673330, 367675534, 367670192, 367675841, 367670539), gli orti.
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { surface, sheet, I, geo, shade, framesOf, fromEnd, extrude, rail, balcony, roof, flatRoof, chimney, antenna, pipe, ac, obOf } from './casekit.js';
import { frame, fac, span, tube, done, wn_, fr_, sdoor, c01, lerp, ys, LANE, LW, gy } from './velokit.js';

export const VS_IDS = { VS_TORRETTA: 367672631, VS_TORRETTA_S: 367671348, VS_SHED: 367673991, VS_CASETTA: 367675035, VS_SCHIERA: 367670334, VS_GIALLA: 367670078,
  VS_BIANCA_D: 367672600, VS_CREMA_D: 367673289, VS_ANN1: 367673330, VS_ANN2: 367675534, VS_ANN3: 367670192, VS_ANN4: 367675841, VS_ANN5: 367670539 };

const cen = (P) => [P.reduce((a, q) => a + q[0], 0) / P.length, P.reduce((a, q) => a + q[1], 0) / P.length];
const polyOf = (bd) => bd.poly;
// facce di un poligono qualsiasi: fn(t, L, e) con t misurato dal primo vertice del lato
const faces = (kit, P, fn) => { framesOf(P).forEach((e, i) => { kit.base = e.M; fn(fromEnd(e, e.A), e.L, e, i); I(kit); }); };
const WOOD = (col, closed = false) => ({ frame: '#eeeae0', glass: '#2e363c', sill: '#d8d2c4', shut: { type: 'wood', col, closed }, mull: 1 });
const ROLL = (col, closed = 0.6) => ({ frame: '#eeeae0', glass: '#2e363c', sill: '#d8d2c4', shut: { type: 'roller', col, closed }, mull: 1 });

// ================================================================ casa grigio-bianca con la torretta (367672631 + 367671348)
const FT = frame([-729.5, -179.5], 0.121);   // u lungo il fronte sud verso est, v verso via Roma
function torretta(kit, bd) {
  const WL = '#e6e4dd', SG = '#8a9c8c', RF = '#5e4436', h0 = gy(-726, -175);
  const RS = FT.R(0, 8.3, 0, 4.9), RN = FT.R(0, 8.3, 4.9, 9.7), TW = FT.R(2.6, 6.1, 4.9, 9.7);
  extrude(kit, RS, h0 - 0.3, h0 + 5.9, 'plaster', WL); extrude(kit, RN, h0 - 0.3, h0 + 5.9, 'plaster', WL); extrude(kit, TW, h0 + 5.9, h0 + 8.4, 'plaster', WL);
  const ro = { eave: 0.55, pitch: 0.34, col: RF, fascia: '#4a3428', soffit: '#ecebe6', gutter: '#5a4a40' };
  roof(kit, FT.R(0, 8.3, 0, 9.7), h0 + 5.9, ro); const RT = roof(kit, TW, h0 + 8.4, { ...ro, eave: 0.45 });
  const band = (t, L, y) => kit.box('matte', '#f2f1ec', ...span(t, -0.05, L + 0.05), y, y + 0.14, 0, 0.06);
  // fronte nord su via Roma: torretta col poggiolo a colonnine e la portafinestra, finestre con gli scuri verde salvia
  fac(kit, RN, 2, (t, L) => { kit.box('matte', '#cfccc4', ...span(t, 0, L), h0 - 0.3, h0 + 0.45, 0, 0.04); band(t, L, h0 + 2.95);
    fr_(kit, t(4.35), h0 + 0.05, 1.0, 2.25, { frame: '#f2f0ea', glass: '#2e363c', shut: { type: 'none' }, mull: 1 }); wn_(kit, t(6.9), h0 + 0.9, 0.85, 1.3, WOOD(SG, true)); wn_(kit, t(1.3), h0 + 0.9, 0.85, 1.3, WOOD(SG, true));
    for (const m of [3.6, 5.1]) wn_(kit, t(m), h0 + 3.6, 0.8, 1.35, WOOD(SG)); wn_(kit, t(1.3), h0 + 3.6, 0.85, 1.3, WOOD(SG)); wn_(kit, t(6.9), h0 + 3.6, 0.85, 1.3, WOOD(SG, true));
    // poggiolo a colonnine bianche sulla torretta
    { const y = h0 + 3.1, d = 0.9, [x0, x1] = span(t, 2.75, 5.95); kit.box('matte', '#ecebe5', x0, x1, y - 0.18, y, 0, d);
      for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.16) { kit.box('matte', '#f4f3ee', x - 0.035, x + 0.035, y, y + 0.85, d - 0.12, d - 0.05); kit.box('matte', '#f4f3ee', x - 0.055, x + 0.055, y + 0.3, y + 0.55, d - 0.14, d - 0.03); }
      kit.box('matte', '#f4f3ee', x0, x1, y + 0.85, y + 0.97, d - 0.18, d); for (const x of [x0, x1 - 0.14]) kit.box('matte', '#f4f3ee', x, x + 0.14, y, y + 0.97, 0, d); }
    pipe(kit, t(0.12), h0, h0 + 5.7, '#8a8680'); });
  fac(kit, TW, 2, (t, L) => { band(t, L, h0 + 5.9); for (const m of [1.15, 2.35]) wn_(kit, t(m), h0 + 6.7, 0.55, 0.55, { frame: '#f2f0ea', glass: '#2e363c', sill: '#d8d2c4', shut: { type: 'none' }, mull: 0 }); });
  for (const k of [1, 3]) fac(kit, TW, k, (t, L) => { band(t, L, h0 + 5.9); wn_(kit, t(L / 2), h0 + 6.7, 0.55, 0.55, { frame: '#f2f0ea', glass: '#2e363c', sill: '#d8d2c4', shut: { type: 'none' }, mull: 0 }); });
  fac(kit, TW, 0, (t, L) => band(t, L, h0 + 5.9));
  for (const [r, ks] of [[RN, [1, 3]], [RS, [0, 1, 3]]]) for (const k of ks) fac(kit, r, k, (t, L) => { kit.box('matte', '#cfccc4', 0, L, h0 - 0.3, h0 + 0.45, 0, 0.04); band(t, L, h0 + 2.95);
    for (let m = 1.4; m < L - 0.6; m += 2.6) { wn_(kit, t(m), h0 + 0.9, 0.85, 1.3, WOOD(SG, (m * 3) % 2 > 1)); wn_(kit, t(m), h0 + 3.6, 0.85, 1.3, WOOD(SG, (m * 5) % 2 > 1)); }
    if (k === 0) sdoor(kit, t(L - 1.2), h0 + 0.02, 0.9, 2.2, '#7a8a7c', { panels: true, frame: '#6a7a6c' }); });
  { const [x, y] = FT.p(5.2, 6.8); chimney(kit, x, y, h0 + 8.4, RT.top + 1.0, { col: WL, style: 'hood', cap: '#5a5a58', w: 0.45, d: 0.45 }); antenna(kit, x - 1.4, y - 0.6, RT.top - 0.2, 2.6); }
  done(bd, RT.top + 0.6, h0 + 8.4);
}
function torrettaS(kit, bd) { done(bd, 6.6, 5.9); } // il corpo sud è costruito insieme alla torretta

// ================================================================ capannone col tetto a shed (367673991)
const FS = frame([-747.9, -188.4], -1.2232);  // u lungo il fianco ovest verso sud-est, v verso est (fronte uffici a nord-ovest)
function shed(kit, bd, ctx) {
  const GR = '#bdbcb6', RD = '#7a2a26', h0 = gy(-735, -200);
  const L = Math.hypot(-738.4 + 747.9, -214.4 + 188.4), W = Math.hypot(-731.3 + 747.9, -182.5 + 188.4);
  const BODY = FS.R(4.5, L, 0, W), OFF = FS.R(0, 4.5, 0, W);
  extrude(kit, BODY, h0 - 0.2, h0 + 5.2, 'plaster', '#c8c6bf'); extrude(kit, OFF, h0 - 0.2, h0 + 6.2, 'plaster', GR);
  flatRoof(kit, OFF, h0 + 6.2, { fascia: '#a9a8a2', over: 0.25, th: 0.2, top: '#6e6c66' });
  // tetto a shed: falde in lamiera giallo ocra, vetrate verso nord
  kit.base = FS.M; const tz = (v) => -v;
  for (let u = 4.5; u < L - 0.2; u += 3.0) { const len = Math.min(3.0, L - u), g = new THREE.BoxGeometry(Math.hypot(len - 0.2, 1.3), 0.1, W + 0.4), a = -Math.atan2(1.3, len - 0.2);
    g.rotateZ(a); geo(kit, 'metal', g, '#c9a85a', u + (len - 0.2) / 2, h0 + 5.2 + 0.65, tz(W / 2)); kit.box('glass', '#7a8a90', u - 0.03, u + 0.03, h0 + 5.2, h0 + 6.5, tz(W) - 0.2, 0.2);
    for (const v of [-0.1, W + 0.1]) kit.box('matte', '#b4b2ac', u - 0.1, u + 0.1, h0 + 5.0, h0 + 6.55, tz(v) - 0.1, tz(v) + 0.1); }
  I(kit);
  // fronte uffici sulla corsia (faccia ovest del rettangolo FS, k=3 corrisponde a u=0)
  fac(kit, OFF, 3, (t, Lf, e) => { kit.box('matte', '#a8a6a0', 0, Lf, h0 - 0.2, h0 + 0.5, 0, 0.04);
    for (const m of [2.0, 5.0, 8.0]) wn_(kit, t(m), h0 + 3.6, 1.6, 1.2, { frame: '#3a3c3e', glass: '#5a6a72', shut: { type: 'none' }, mull: 2, sill: '#b4b2ac' });
    sdoor(kit, t(11.2), h0 + 0.02, 1.2, 2.3, '#4a4c4e', { glazed: true });
    ctx?.sign?.({ M: e.M }, t(13.0), h0 + 4.9, 0.08, 2.6, 0.9, 'LATERIZI', { bg: '#f4f2ee', fg: '#8a2a20', font: 'bold 70px Georgia' }); });
  // tettoia davanti al fianco ovest, coi pilastri rosso scuro
  fac(kit, BODY, 3, (t, Lb) => { const d = 3.2, y = h0 + 3.0; kit.box('matte', '#3e3a36', ...span(t, 0, Lb - 0.5), y, y + 0.12, 0, d); kit.box('matte', RD, ...span(t, 0, Lb - 0.5), y - 0.3, y, d - 0.15, d);
    for (let m = 0.3; m < Lb - 0.5; m += 4.2) kit.box('metal', RD, ...span(t, m - 0.12, m + 0.12), h0, y, d - 0.24, d); kit.box('matte', '#d8d6ce', ...span(t, 0, Lb), h0 - 0.2, h0 + 0.4, 0, 0.04);
    for (let m = 2.0; m < Lb - 2; m += 6.0) sdoor(kit, t(m), h0 + 0.02, 3.2, 2.8, '#8a8c8a', { step: null }); });
  for (const k of [0, 1, 2]) fac(kit, BODY, k, (t, Lb) => { kit.box('matte', '#a8a6a0', 0, Lb, h0 - 0.2, h0 + 0.5, 0, 0.04); for (let m = 2.5; m < Lb - 1; m += 4.5) wn_(kit, t(m), h0 + 3.2, 2.0, 1.0, { frame: '#3a3c3e', glass: '#6a7a82', shut: { type: 'none' }, mull: 2, sill: null }); });
  done(bd, h0 + 6.6, h0 + 6.2);
}

// ================================================================ casetta rosata (367675035)
function casetta(kit, bd) {
  const P = polyOf(bd), [cx, cy] = cen(P), h0 = gy(cx, cy), H = h0 + 3.3, PK = '#d9a89a';
  extrude(kit, P, h0 - 0.3, H, 'plaster', PK);
  const R = roof(kit, P, H, { eave: 0.5, pitch: 0.36, col: '#a85a3e', fascia: '#6a4a36', soffit: '#e8d8cc', gutter: '#7a5a46' });
  faces(kit, P, (t, L, e, i) => { kit.box('matte', '#b8a49a', ...span(t, 0, L), h0 - 0.3, h0 + 0.4, 0, 0.04); if (L < 3) return;
    if (i === 1) { const [a, b] = span(t, L / 2 - 1.3, L / 2 + 1.3); kit.box('matte', '#4a7ab0', a, b, h0 + 0.02, h0 + 2.2, 0, 0.04); for (let y = h0 + 0.2; y < h0 + 2.1; y += 0.12) kit.box('matte', '#3e6a9a', a + 0.04, b - 0.04, y, y + 0.02, 0.04, 0.05); return; } // basculante azzurra
    for (let m = 1.2; m < L - 0.6; m += 2.4) wn_(kit, t(m), h0 + 0.9, 0.9, 1.2, ROLL('#a8a49a', 0.4)); });
  chimney(kit, cx + 1.0, cy - 0.5, H, R.top + 0.6, { col: PK, style: 'cotto', cap: '#a85a3e', w: 0.45, d: 0.4 });
  done(bd, R.top + 0.4, H);
}

// ================================================================ blocco a schiera sulla corsia (367670334)
// da est: casa gialla a tre piani (u 0-8.4), casa bianca col loggiato (8.4-18.5), tratto grigio con la porta ad arco
// (18.5-24.4), casa color crema con gli avvolgibili rossi (24.4-34.2). u lungo il fronte nord verso ovest.
const FB = frame([-801.2, -231.7], Math.atan2(-240.9 + 231.7, -834.9 + 801.2));
function schiera(kit, bd) {
  const P = polyOf(bd), h0 = gy(-815, -240), YE = '#e6cf8e', WH = '#ece9e1', CR = '#e7d6aa', BR = '#6a4428', RR = '#9a2a26';
  const U1 = FB.R(0, 8.4, 0, 10.6), U2 = FB.R(8.4, 18.5, 0.6, 10.0), U2b = FB.R(18.5, 24.4, 0.9, 9.6), U3 = FB.R(24.4, 34.2, 0.4, 9.4);
  extrude(kit, U1, h0 - 0.3, h0 + 9.2, 'plaster', YE); extrude(kit, U2, h0 - 0.3, h0 + 6.4, 'plaster', WH); extrude(kit, U2b, h0 - 0.3, h0 + 6.4, 'plaster', '#dcd8cc'); extrude(kit, U3, h0 - 0.3, h0 + 8.4, 'plaster', CR);
  const RO = (col) => ({ eave: 0.6, pitch: 0.33, col, fascia: '#5a4030', soffit: '#ebe5d8', gutter: '#6a5040' });
  const r1 = roof(kit, U1, h0 + 9.2, RO('#9c5a42')); roof(kit, FB.R(8.4, 24.4, 0.6, 10.0), h0 + 6.4, { ...RO('#a6624a'), gable: true, wall: WH }); const r3 = roof(kit, U3, h0 + 8.4, { ...RO('#8a5a46'), pitch: 0.2 });
  const plinth = (t, L, c = '#b8b2a4') => kit.box('matte', c, 0, L, h0 - 0.3, h0 + 0.45, 0, 0.04);
  // casa gialla: tre file di finestre con gli avvolgibili marroni, inferriate al piano terra
  fac(kit, U1, 0, (t, L) => { plinth(t, L); for (const m of [2.0, 6.0]) { wn_(kit, t(m), h0 + 1.0, 1.0, 1.35, { ...ROLL(BR, 0.85), grate: '#2a2a28' }); wn_(kit, t(m), h0 + 3.9, 1.0, 1.4, ROLL(BR, 0.95)); wn_(kit, t(m), h0 + 6.8, 0.9, 1.2, ROLL(BR, 0.4)); }
    pipe(kit, t(0.15), h0, h0 + 9.0, '#8a7a6a'); });
  // casa bianca col loggiato: vetrate del garage, poggiolo continuo con la ringhiera di ghisa, colonne, finestra ad arco
  fac(kit, U2, 0, (t, L) => { plinth(t, L, '#d0ccc2');
    { const [a, b] = span(t, 0.6, 3.6); kit.box('dark', '#202326', a, b, h0, h0 + 2.5, 0, 0.03); kit.box('glass', '#5a6a72', a + 0.08, b - 0.08, h0 + 0.05, h0 + 2.45, 0.03, 0.04);
      for (const x of [a, (a + b) / 2, b]) kit.box('matte', '#1e2022', x - 0.05, x + 0.05, h0, h0 + 2.5, 0.03, 0.07); for (const y of [h0 + 1.25, h0 + 2.45]) kit.box('matte', '#1e2022', a, b, y, y + 0.06, 0.03, 0.07); }
    sdoor(kit, t(7.4), h0 + 0.02, 0.9, 2.2, '#8a6a4a', { panels: true });
    { const y = h0 + 2.95, d = 1.2, [x0, x1] = span(t, 0.2, L - 0.2); kit.box('matte', '#e4e1d8', x0, x1, y - 0.2, y, 0, d);
      for (let x = x0 + 0.1; x < x1; x += 0.36) { kit.box('metal', '#2a2a2a', x - 0.012, x + 0.012, y, y + 0.95, d - 0.06, d - 0.03); const g = new THREE.TorusGeometry(0.12, 0.012, 4, 10); geo(kit, 'metal', g, '#2a2a2a', x + 0.18, y + 0.5, d - 0.045); }
      kit.box('metal', '#2a2a2a', x0, x1, y + 0.92, y + 0.97, d - 0.08, d - 0.01); kit.box('metal', '#2a2a2a', x0, x1, y + 0.05, y + 0.09, d - 0.06, d - 0.03);
      for (const m of [0.3, 3.9, 7.6, L - 0.3]) kit.box('plaster', WH, ...span(t, m - 0.16, m + 0.16), y, h0 + 6.2, d - 0.32, d); // colonne del loggiato
      kit.box('plaster', WH, x0, x1, h0 + 5.7, h0 + 6.35, 0, d); }
    fr_(kit, t(1.8), h0 + 3.0, 1.0, 2.2, { ...WOOD(BR), mull: 1 }); fr_(kit, t(5.6), h0 + 3.0, 1.0, 2.2, { ...WOOD(BR, true), mull: 1 });
    { const x = t(8.5), [a, b] = span(t, 7.9, 9.1); wn_(kit, x, h0 + 3.6, 1.2, 1.3, WOOD(BR)); const g = new THREE.CylinderGeometry(0.6, 0.6, 0.06, 16, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, '#8a5a3a', x, h0 + 4.9, 0.03); void a; void b; }
    for (const [m, c] of [[3.2, '#c84a3a'], [6.3, '#3a6a2a']]) kit.box('matte', c, ...span(t, m - 0.25, m + 0.25), h0 + 4.3, h0 + 4.8, 0.02, 0.06); }); // decorazioni appese
  fac(kit, U2b, 0, (t, L) => { plinth(t, L, '#c8c4ba'); const x = t(2.0); kit.box('matte', '#6a4428', ...span(t, 1.4, 2.6), h0 + 0.02, h0 + 2.0, 0, 0.04); const g = new THREE.CylinderGeometry(0.6, 0.6, 0.06, 16, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, '#6a4428', x, h0 + 2.0, 0.03); // porta ad arco
    wn_(kit, t(4.2), h0 + 1.0, 0.9, 1.2, WOOD(BR, true)); for (const m of [2.0, 4.2]) wn_(kit, t(m), h0 + 3.6, 0.9, 1.3, WOOD(BR)); });
  // casa color crema: avvolgibili rossi, il tetto basso col cornicione scuro
  fac(kit, U3, 0, (t, L) => { plinth(t, L); for (const m of [1.6, 5.2, 8.4]) { wn_(kit, t(m), h0 + 1.0, 0.95, 1.35, ROLL(RR, 0.7)); wn_(kit, t(m), h0 + 3.9, 0.95, 1.4, ROLL(RR, (m * 3) % 2 > 1 ? 0.95 : 0.5)); wn_(kit, t(m), h0 + 6.6, 0.8, 0.9, ROLL(RR, 0.9)); }
    sdoor(kit, t(3.4), h0 + 0.02, 0.9, 2.2, '#7a5a3a', { glazed: true }); ac(kit, t(6.8), h0 + 2.3); });
  // fianchi e retro (verso gli orti)
  for (const [r, k] of [[U1, 3], [U1, 2], [U2, 2], [U2b, 2], [U3, 2], [U3, 1]]) fac(kit, r, k, (t, L) => { plinth(t, L); for (let m = 1.4; m < L - 0.6; m += 2.8) { wn_(kit, t(m), h0 + 1.0, 0.9, 1.2, ROLL(r === U3 ? RR : BR, 0.8)); wn_(kit, t(m), h0 + 3.8, 0.9, 1.3, ROLL(r === U3 ? RR : BR, 0.9)); } });
  for (const [u, v, H, top] of [[5.0, 5.0, h0 + 9.2, r1.top + 0.9], [13.5, 6.0, h0 + 6.4, h0 + 8.9], [29.0, 5.0, h0 + 8.4, r3.top + 0.9]]) { const [x, y] = FB.p(u, v); chimney(kit, x, y, H, top, { col: '#c8a88a', style: 'cotto', cap: '#9c5a42', w: 0.55, d: 0.5 }); }
  { const [x, y] = FB.p(3.0, 4.0); antenna(kit, x, y, r1.top - 0.3, 2.4); }
  void P; done(bd, r1.top + 0.6, h0 + 9.2);
}

// ================================================================ casa gialla col pino (367670078)
function gialla(kit, bd) {
  const P = polyOf(bd), h0 = gy(-846, -252), YE = '#e2cf86', BR = '#6a4428';
  const RN = [[-850.7, -244.7], [-842.3, -251.4], [-844.3, -243.2]], A = [[-850.7, -244.7], [-844.3, -243.2], [-842.3, -251.4], [-849.4, -253.0]], B = [[-849.4, -253.0], [-841.5, -251.1], [-839.2, -260.9], [-847.1, -262.8]];
  void RN; extrude(kit, A, h0 - 0.3, h0 + 6.2, 'plaster', YE); extrude(kit, B, h0 - 0.3, h0 + 6.0, 'plaster', YE);
  const ro = { eave: 0.65, pitch: 0.32, col: '#9a5c44', fascia: '#5a4030', soffit: '#ece2c8', gutter: '#7a6a5a' };
  const RA = roof(kit, A, h0 + 6.2, ro); roof(kit, B, h0 + 6.0, ro);
  for (const Q of [A, B]) faces(kit, Q, (t, L, e, i) => { kit.box('matte', '#b8ae96', 0, L, h0 - 0.3, h0 + 0.4, 0, 0.04); if (L < 4) return;
    for (let m = 1.5; m < L - 0.8; m += 2.7) { wn_(kit, t(m), h0 + 1.0, 1.0, 1.3, WOOD(BR, (m + i) % 3 < 1)); wn_(kit, t(m), h0 + 3.7, 1.0, 1.35, WOOD(BR, (m * 2 + i) % 3 < 1)); }
    if (Q === A && i === 3) { sdoor(kit, t(L - 1.3), h0 + 0.02, 0.95, 2.25, '#7a5a3a', { glazed: true }); const [a, b] = span(t, L - 2.1, L - 0.5), g = new THREE.BoxGeometry(b - a, 0.03, 0.9); g.rotateX(0.18); g.translate((a + b) / 2, h0 + 2.55, 0.45); kit.add('glass', g, '#c8d2d6'); kit.box('metal', '#9a9ea2', a, b, h0 + 2.4, h0 + 2.46, 0.0, 0.08); } // pensilina in policarbonato
    pipe(kit, t(0.12), h0, h0 + 6.0, '#8a7a6a'); });
  chimney(kit, -847.0, -248.0, h0 + 6.2, RA.top + 0.8, { col: YE, style: 'cotto', cap: '#9a5c44', w: 0.5, d: 0.45 });
  void P; done(bd, RA.top + 0.5, h0 + 6.2);
}

// ================================================================ case e annessi dietro
function biancaD(kit, bd) { // casa bianca a padiglione col banano e la palma (367672600)
  const P = polyOf(bd), [cx, cy] = cen(P), h0 = gy(cx, cy), BR = '#5a3a26';
  extrude(kit, P, h0 - 0.3, h0 + 6.2, 'plaster', '#eceae2'); const R = roof(kit, P, h0 + 6.2, { eave: 0.7, pitch: 0.33, col: '#9a5a44', fascia: '#5a4030', soffit: '#eceae2', gutter: '#7a6a5a' });
  faces(kit, P, (t, L, e, i) => { kit.box('matte', '#c8c4ba', 0, L, h0 - 0.3, h0 + 0.4, 0, 0.04); for (let m = 1.6; m < L - 0.8; m += 3.0) { wn_(kit, t(m), h0 + 1.0, 0.95, 1.3, WOOD(BR, (m + i) % 2 < 0.7)); wn_(kit, t(m), h0 + 3.7, 0.95, 1.35, WOOD(BR)); } if (i === 3) sdoor(kit, t(L / 2), h0 + 0.02, 1.0, 2.25, '#6a4a30', { panels: true }); });
  chimney(kit, cx - 2, cy + 1, h0 + 6.2, R.top + 0.8, { col: '#eceae2', style: 'cotto', cap: '#9a5a44' }); done(bd, R.top + 0.5, h0 + 6.2);
}
function cremaD(kit, bd) { // casa color crema a due piani (367673289)
  const P = polyOf(bd), [cx, cy] = cen(P), h0 = gy(cx, cy);
  extrude(kit, P, h0 - 0.3, h0 + 6.0, 'plaster', '#e6d8b0'); const R = roof(kit, P, h0 + 6.0, { eave: 0.5, pitch: 0.3, col: '#9a5c44', fascia: '#5a4030', soffit: '#e6dcc0', gutter: '#7a6a5a' });
  faces(kit, P, (t, L) => { kit.box('matte', '#c0b496', 0, L, h0 - 0.3, h0 + 0.4, 0, 0.04); for (let m = 1.4; m < L - 0.7; m += 2.8) { wn_(kit, t(m), h0 + 1.0, 0.9, 1.25, ROLL('#8a3a2a', 0.7)); wn_(kit, t(m), h0 + 3.7, 0.9, 1.3, ROLL('#8a3a2a', 0.9)); } });
  chimney(kit, cx, cy, h0 + 6.0, R.top + 0.7, { col: '#e6d8b0', style: 'slab', cap: '#8a8680' }); done(bd, R.top + 0.4, h0 + 6.0);
}
// annessi bassi: tettoie e ripostigli (intonaco, blocchi grigi, lamiera ondulata, coppi)
const annesso = (wall, rcol, H, opt = {}) => (kit, bd) => {
  const P = polyOf(bd), [cx, cy] = cen(P), h0 = gy(cx, cy);
  extrude(kit, P, h0 - 0.2, h0 + H, opt.mat ?? 'plaster', wall);
  if (opt.flat) flatRoof(kit, P, h0 + H, { fascia: shade(wall, 0.85), over: 0.15, th: 0.12, top: rcol });
  else { const R = roof(kit, P, h0 + H, { eave: 0.35, pitch: opt.pitch ?? 0.25, col: rcol, fascia: shade(rcol, 0.7), soffit: wall, gutter: '#7a7a76', gable: opt.gable }); void R; }
  faces(kit, P, (t, L, e, i) => { if (L < 2.5) return; if (i === (opt.door ?? 0)) { const [a, b] = span(t, L / 2 - 1.1, L / 2 + 1.1); kit.box('matte', opt.doorCol ?? '#6a5a4a', a, b, h0 + 0.02, h0 + 2.0, 0, 0.04); for (let x = a + 0.12; x < b; x += 0.12) kit.box('matte', shade(opt.doorCol ?? '#6a5a4a', 0.8), x - 0.01, x + 0.01, h0 + 0.05, h0 + 1.95, 0.04, 0.05); }
    else if (L > 4 && opt.windows !== false) wn_(kit, t(L / 2), h0 + 1.1, 0.8, 0.7, { frame: '#8a8680', glass: '#2a2e30', shut: { type: 'none' }, mull: 1, sill: null }); });
  done(bd, h0 + H + 1.0, h0 + H);
};

export const VS_CUSTOM = {
  [VS_IDS.VS_TORRETTA]: torretta, [VS_IDS.VS_TORRETTA_S]: torrettaS, [VS_IDS.VS_SHED]: shed, [VS_IDS.VS_CASETTA]: casetta, [VS_IDS.VS_SCHIERA]: schiera, [VS_IDS.VS_GIALLA]: gialla,
  [VS_IDS.VS_BIANCA_D]: biancaD, [VS_IDS.VS_CREMA_D]: cremaD,
  [VS_IDS.VS_ANN1]: annesso('#c8c2b4', '#9a5a44', 2.6, { door: 3, doorCol: '#5a6a5a' }),             // ripostiglio in coppi accanto alla casa crema
  [VS_IDS.VS_ANN2]: annesso('#a9a69c', '#8a8c8a', 2.8, { mat: 'matte', pitch: 0.12, doorCol: '#7a7a72' }), // tettoia in blocchi e lamiera
  [VS_IDS.VS_ANN3]: annesso('#d4ccba', '#7a7c7a', 2.7, { flat: true, door: 1, doorCol: '#8a6a4a' }),     // garage e legnaia a tetto piano
  [VS_IDS.VS_ANN4]: annesso('#e0d6b6', '#9a5c44', 2.5, { door: 2, doorCol: '#6a4a30' }),               // ripostiglio della casa gialla
  [VS_IDS.VS_ANN5]: annesso('#bdb8ac', '#6e706c', 2.7, { mat: 'matte', pitch: 0.1, flat: false, doorCol: '#4a5a4a' }), // fila di garage e tettoie verso gli orti
};

// ================================================================ lotti
export function veloSudLot(o) {
  const { kit, col, ctx } = o;
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { const h0 = gy(x, y); addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: h0 }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), h0 + 3, null, [h0 - 0.5, h0 + 3]); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: gy(x, y) });
  const flat = (P, kind, lift = 0.04) => { const [cx, cy] = cen(P); surface(o, P, kind, gy(cx, cy) + lift); };
  // bordo sud della corsia: punto a distanza off dall'asse
  const LS = (s, off = LW + 0.7) => { const q = LANE.at(s); return [q.x + q.nx * off, q.y + q.ny * off]; };
  // muro di mattoni a fasce di ciottoli con la copertina in mattoni e i pilastri; la base segue la quota del suolo
  const brickWall = (s0, s1, H = 1.45, off = LW + 0.7) => { for (let s = s0; s < s1 - 0.05; s += 1.0) { const A = LS(s, off), B = LS(Math.min(s1, s + 1.0), off), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), h0 = Math.min(gy(...A), gy(...B));
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], h0, -A[1]);
      kit.box('matte', '#a65c44', 0, L + 0.01, -0.3, H, -0.14, 0.14); kit.box('matte', '#9a5240', -0.02, L + 0.03, H, H + 0.12, -0.19, 0.19);
      for (const yy of [0.35, 0.8, 1.15]) for (let x = 0.05; x < L - 0.1; x += 0.22) kit.box('matte', ['#cfc8bc', '#b8b2a6', '#d8d2c4'][Math.floor(x * 9 + yy * 5) % 3], x, x + 0.17, yy, yy + 0.07, -0.15, 0.15); // fasce di ciottoli
      if (Math.round(s) % 6 === 0) { kit.box('matte', '#a65c44', -0.24, 0.24, -0.3, H + 0.25, -0.24, 0.24); kit.box('matte', '#8e4a38', -0.28, 0.28, H + 0.25, H + 0.35, -0.28, 0.28); }
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.2, a), h0 + H + 0.1, null, [h0 - 0.5, h0 + H + 0.1]); } };
  const pillar = (P, H, c, globe = false) => { const h0 = gy(...P); kit.base = new THREE.Matrix4().setPosition(P[0], h0, -P[1]); kit.box('matte', c, -0.28, 0.28, -0.3, H, -0.28, 0.28); kit.box('matte', shade(c, 0.88), -0.32, 0.32, H, H + 0.1, -0.32, 0.32);
    if (globe) { const g = new THREE.SphereGeometry(0.2, 12, 8); geo(kit, 'glass', g, '#f4f2ea', 0, H + 0.32, 0); } I(kit); col.addPolygon(boxPolyRot(P[0], -P[1], 0.3, 0.3, 0), h0 + H + 0.1, null, [h0 - 0.5, h0 + H + 0.1]); };

  // ---------------------------------------------------------------- casa con la torretta su via Roma
  { const h0 = gy(-726, -165);
    flat([FT.p(-2.5, 9.7), FT.p(11.0, 9.7), [-718.2, -159.2], [-733.5, -159.9]], 'gravel', 0.03); flat([FT.p(-2.5, 9.7), FT.p(11.0, 9.7), [-718.6, -163.2], [-733.2, -163.9]], 'grass', 0.035);
    flat([FT.p(-2.5, -3.0), FT.p(11.0, -3.0), FT.p(11.0, 9.7), FT.p(-2.5, 9.7)], 'grass', 0.025);
    // muretto coi pilastrini bianchi e la rete verde sul ciglio, il cancelletto grigio, il passo carraio
    { const A = [-733.5, -163.4], B = [-718.0, -162.7], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], h0, -A[1]);
      kit.box('matte', '#d8d4ca', 0, L, -0.3, 0.55, -0.12, 0.12); for (let x = 0; x <= L; x += 2.2) kit.box('matte', '#ecebe6', x - 0.15, x + 0.15, -0.3, 1.1, -0.15, 0.15);
      for (let x = 0.15; x < L - 0.1; x += 2.2) { for (let k = 0; k < 12; k++) kit.box('metal', '#3e5a3e', x + k * 0.17, x + k * 0.17 + 0.01, 0.55, 1.4, -0.01, 0.01); kit.box('metal', '#3e5a3e', x, x + 2.0, 1.36, 1.4, -0.015, 0.015); }
      kit.box('metal', '#6a6e70', 3.0, 4.2, 0.05, 1.2, -0.03, 0.03); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.15, a), h0 + 1.4); }
    kit.base = new THREE.Matrix4().setPosition(-720.5, h0, 162.4); kit.box('matte', '#8a8e90', -0.6, 0.6, 0, 1.4, -0.25, 0.25); kit.box('matte', '#7a7e80', 0.7, 1.5, 0, 1.2, -0.25, 0.25); I(kit); col.addPolygon(boxPolyRot(-720.0, 162.4, 1.1, 0.3, 0), h0 + 1.4); // armadi dei contatori
    tree('broad', -729.6, -166.2, 3.6, 1.05, '#7a2a2a', 0.42, 0.2);                       // acero rosso davanti all'ala ovest
    tree('fir', -717.6, -164.5, 9.0, 0.9, '#2f4a2a', 0.5, 0.35); addTree('palm', -719.8, 167.5, 4.2, { tint: leafTint('#5d7d35', 0.66), y: h0 });
    for (const [x, y, h] of [[-731.5, -168.0, 1.2], [-729.0, -162.0, 0.9], [-721.5, -162.5, 1.1]]) bush(x, y, h, 0.9, '#4a7a30'); }

  // ---------------------------------------------------------------- capannone a shed: piazzale coi bancali di mattoni, cancello
  { const h0 = gy(-740, -190), FY = (u, v) => FS.p(u, v);
    flat([FY(-1.0, -9.0), FY(32.0, -9.0), FY(32.0, 0), FY(-1.0, 0)], 'concrete', 0.05);
    flat([LS(12.0, 3.4), LS(17.0, 3.4), FY(0, -2), FY(-1.0, -9.0)], 'concrete', 0.05);
    I(kit); for (let k = 0; k < 10; k++) { const [x, y] = FY(6 + (k % 5) * 4.4, -4.5 - Math.floor(k / 5) * 2.4), hh = 1.0 + (k % 3) * 0.2;   // bancali di mattoni incellofanati
      kit.box('matte', '#a8875a', x - 0.6, x + 0.6, h0, h0 + 0.14, -y - 0.5, -y + 0.5); kit.box('matte', k % 2 ? '#b0583e' : '#a4503a', x - 0.55, x + 0.55, h0 + 0.14, h0 + hh, -y - 0.45, -y + 0.45); kit.box('glass', '#d8dcd8', x - 0.57, x + 0.57, h0 + hh - 0.02, h0 + hh + 0.02, -y - 0.47, -y + 0.47);
      col.addPolygon(boxPolyRot(x, -y, 0.6, 0.5, 0), h0 + hh); }
    // cancello scorrevole scuro fra il pilastro bianco col globo e il pilastro di mattoni
    { const A = LS(12.2, 3.4), B = LS(17.2, 3.4), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); pillar(A, 1.6, '#e6e4de', true); pillar(B, 1.7, '#a65c44');
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], h0, -A[1]); kit.box('metal', '#3a3c40', 0.35, L - 0.35, 0.05, 1.75, -0.04, 0.04); for (let x = 0.6; x < L - 0.4; x += 0.9) kit.box('metal', '#2a2c30', x - 0.03, x + 0.03, 0.05, 1.75, 0.04, 0.06);
      kit.box('metal', '#8a8e90', 0.35, L - 0.35, 0.0, 0.05, -0.05, 0.05); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), h0 + 1.8); }
    // cartello e citofono sul pilastro bianco, bambù dietro il muro
    for (let s = 17.8; s < 25; s += 0.9) addTree('bush', LS(s, 4.4)[0], -LS(s, 4.4)[1], 3.6 + ((s * 7) % 1), { w: 0.45, tint: leafTint('#6a9a3a', 0.62), y: gy(...LS(s, 4.4)) }); }

  // ---------------------------------------------------------------- muro di mattoni lungo la corsia (x > -786): bambù, albero di Giuda, cancello nero
  brickWall(17.4, 31.0); brickWall(33.4, 56.0);
  { const A = LS(31.0), B = LS(33.4), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), h0 = gy(...A); pillar(A, 1.85, '#a65c44'); pillar(B, 1.85, '#a65c44');
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], h0, -A[1]); for (let x = 0.35; x < L - 0.3; x += 0.11) { const top = 1.55 + 0.2 * Math.sin(Math.PI * (x - 0.3) / (L - 0.6)); kit.box('metal', '#1e1e1e', x - 0.01, x + 0.01, 0.05, top, -0.01, 0.01); }
    for (const y of [0.15, 1.0]) kit.box('metal', '#1e1e1e', 0.3, L - 0.3, y - 0.02, y + 0.02, -0.02, 0.02); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), h0 + 1.8); }
  { const [x, y] = LS(29.5, 5.2); tree('broad', x, y, 7.5, 1.25, '#9a5a8a', 0.6, 0.25); }    // albero di Giuda in fiore
  for (let s = 34.5; s < 43; s += 2.4) { const P = LS(s, 4.6); bush(P[0], P[1], 1.0 + ((s * 7) % 1) * 0.6, 1.0, (s * 3) % 2 < 1 ? '#5a8a3a' : '#7a9a4a'); } // aiuole basse del giardino
  for (let s = 43; s < 56; s += 0.8) { const P = LS(s, 4.3); addTree('bush', P[0], -P[1], 4.2 + ((s * 5) % 1), { w: 0.42, tint: leafTint('#6a9a3a', 0.6), y: gy(...P) }); } // bambù fitto dietro il muro
  // giardino della casetta: prato, cortile, siepi, orto
  { const h0 = gy(-763, -190); flat([LS(22, 3.6), LS(33, 3.6), [-769.5, -193.5], [-760.5, -197.0], [-755.5, -186.0]], 'grass', 0.03);
    for (const [x, y, h, w, c] of [[-758.0, -191.0, 1.6, 1.1, '#3e6a2e'], [-766.5, -184.5, 1.3, 1.0, '#5a8a3a'], [-770.5, -189.0, 2.2, 1.4, '#4a7a30'], [-756.5, -181.0, 1.0, 0.9, '#6a9a3a']]) bush(x, y, h, w, c);
    tree('broad', -771.5, -194.5, 6.5, 1.0, '#5a8a3a', 0.6); void h0; }

  // ---------------------------------------------------------------- davanti al blocco a schiera (corsia s 86-125; la corsia è obliqua)
  { const FP = (u, v) => FB.p(u, -v), h0 = gy(-815, -238); // v: distanza davanti al fronte (verso la corsia)
    // giardino della casa gialla: staccionata di legno, palme, cipresso, rose
    flat([LS(76.0, 3.2), LS(100.0, 3.2), FP(8.4, 0.2), FP(-1.0, 0.2)], 'grass', 0.03);
    // cortile in ghiaia davanti alla casa bianca
    flat([LS(100.0, 3.2), LS(114.9, 3.2), FP(24.4, 0.2), FP(8.4, 0.2)], 'gravel', 0.035);
    // prato della casa crema con l'olivo
    flat([LS(114.9, 3.2), LS(124.2, 3.2), FP(34.6, 0.2), FP(24.4, 0.2)], 'grass', 0.03);
    // staccionata di legno a doghe sul cordolo fra giardino e ghiaia, poi lungo la corsia
    const fenceW = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), hA = gy(...A); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], hA, -A[1]);
      kit.box('matte', '#c8c4ba', 0, L, -0.1, 0.25, -0.1, 0.1); for (let x = 0.05; x < L - 0.05; x += 0.14) kit.box('matte', '#7a5a3e', x, x + 0.1, 0.25, 1.15, -0.02, 0.02); for (const y of [0.4, 1.0]) kit.box('matte', '#6a4a30', 0, L, y, y + 0.06, -0.05, -0.02);
      for (let x = 0; x <= L; x += 2.0) kit.box('matte', '#5e4430', x - 0.05, x + 0.05, 0.25, 1.25, -0.05, 0.05); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), hA + 1.2, null, [hA - 0.5, hA + 1.2]); };
    fenceW(LS(100.0, 3.2), FP(8.4, 0.5)); fenceW(LS(76.0, 3.2), LS(100.0, 3.2));
    // muretti bianchi coi pilastrini all'imbocco del cortile, la cassetta della posta e i contatori
    const lowWall = (A, B, H = 0.6, c = '#e8e6e0') => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), hA = gy(...A); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], hA, -A[1]);
      kit.box('matte', c, 0, L, -0.2, H, -0.15, 0.15); kit.box('matte', shade(c, 0.92), -0.02, L + 0.02, H, H + 0.06, -0.18, 0.18); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.16, a), hA + H, null, [hA - 0.5, hA + H]); };
    lowWall(LS(113.4, 3.2), LS(114.9, 3.2)); pillar(LS(114.9, 3.2), 1.3, '#ecebe6'); pillar(LS(100.3, 3.2), 1.3, '#ecebe6');
    { const P = LS(114.2, 3.0), hP = gy(...P); kit.base = new THREE.Matrix4().makeRotationY(ang(LS(113.6, 3), LS(114.6, 3))).setPosition(P[0], hP, -P[1]); kit.box('matte', '#e8e6e0', -0.45, 0.45, 0, 1.35, -0.2, 0.2); kit.box('metal', '#9a9ea2', -0.25, 0.25, 0.7, 1.15, 0.2, 0.24); I(kit); }
    // recinzione a sbarre grigie sul muretto davanti alla casa crema
    { const A = LS(114.9, 3.2), B = LS(124.2, 3.2), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), hA = gy(...A); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], hA, -A[1]);
      kit.box('matte', '#dedbd2', 0, L, -0.2, 0.45, -0.13, 0.13); for (let x = 0.08; x < L; x += 0.12) kit.box('metal', '#8a8e92', x - 0.012, x + 0.012, 0.45, 1.45, -0.012, 0.012); for (const y of [0.55, 1.38]) kit.box('metal', '#8a8e92', 0, L, y - 0.02, y + 0.02, -0.02, 0.02);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.14, a), hA + 1.45, null, [hA - 0.5, hA + 1.45]); }
    fenceW(LS(114.9, 3.4), FP(24.4, 0.5));
    // vegetazione: palme nane, cipresso dell'Arizona, rose, iris lungo la staccionata, l'olivo, il palo della luce
    for (const [u, v] of [[1.5, 7.0], [4.0, 9.5], [2.5, 12.5]]) { const [x, y] = FP(u, v); addTree('palm', x, -y, 3.4, { tint: leafTint('#5d7d35', 0.66), y: gy(x, y) }); }
    { const [x, y] = FP(6.5, 4.5); tree('pine', x, y, 5.5, 0.55, '#2e5a2a', 0.5, 0.25); } { const [x, y] = FP(5.2, 13.0); tree('fir', x, y, 2.6, 0.7, '#3e6a2e', 0.5, 0.25); }
    for (let k = 0; k < 9; k++) { const [x, y] = FP(7.6, 1.5 + k * 1.6); bush(x, y, 0.6 + (k % 3) * 0.2, 0.6, k % 2 ? '#8a3a4a' : '#4a7a30'); }
    { const [x, y] = FP(29.0, 7.5); tree('broad', x, y, 5.0, 1.3, '#7a8a6a', 0.62, 0.3); }   // olivo
    { const [x, y] = FP(25.5, 4.0); tree('broad', x, y, 4.5, 0.8, '#5a8a3a', 0.6, 0.2); bush(...FP(31.5, 2.0), 1.4, 1.0, '#3e6a2e'); bush(...FP(26.5, 11.0), 1.0, 0.9, '#7a9a4a'); }
    { const P = LS(121.0, 3.6), hP = gy(...P); I(kit); const g = new THREE.CylinderGeometry(0.12, 0.17, 9.0, 8); geo(kit, 'matte', g, '#a4a09a', P[0], hP + 4.5, -P[1]); col.addPolygon(boxPolyRot(P[0], -P[1], 0.18, 0.18, 0), hP + 3, null, [hP - 0.5, hP + 3]); }
    for (const [u, v, r] of [[14.0, 5.0, 0.2]]) { const [x, y] = FP(u, v), m = makeCarModel('#3a4a5a'); m.position.set(x, h0, -y); m.rotation.y = r; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, r), h0 + 1.4, null, [h0 - 0.3, h0 + 1.4]); } }

  // ---------------------------------------------------------------- casa gialla col pino e le case dietro
  { flat([LS(124.2, 3.2), LS(148.0, 3.2), [-851.0, -244.5], [-835.0, -246.0]], 'grass', 0.03);
    // recinzione di rete verde sui paletti lungo la corsia, il cancello grigio del vialetto
    const net = (s0, s1) => { for (let s = s0; s < s1 - 0.05; s += 2.0) { const A = LS(s, 3.2), B = LS(Math.min(s1, s + 2.0), 3.2), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), hA = gy(...A);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], hA, -A[1]); kit.box('metal', '#3e5a3e', -0.025, 0.025, 0, 1.5, -0.025, 0.025); for (let y = 0.15; y < 1.45; y += 0.15) kit.box('metal', '#4e6a4e', 0, L, y - 0.006, y + 0.006, -0.006, 0.006);
      for (let x = 0.15; x < L; x += 0.15) kit.box('metal', '#4e6a4e', x - 0.006, x + 0.006, 0.1, 1.45, -0.006, 0.006); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.06, a), hA + 1.5, null, [hA - 0.5, hA + 1.5]); } };
    net(101.8, 118.0); net(121.0, 160.0);
    { const A = LS(150.0, 3.2), B = LS(153.0, 3.2), a = ang(A, B), L = Math.hypot(B[0] - A[0], B[1] - A[1]), hA = gy(...A); pillar(A, 1.4, '#d8d4ca'); pillar(B, 1.4, '#d8d4ca');
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], hA, -A[1]); kit.box('metal', '#8a8e92', 0.35, L - 0.35, 0.1, 1.45, -0.03, 0.03); for (let x = 0.45; x < L - 0.4; x += 0.12) kit.box('metal', '#7a7e82', x - 0.01, x + 0.01, 0.1, 1.45, 0.03, 0.04); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.08, a), hA + 1.5, null, [hA - 0.5, hA + 1.5]); }
    tree('pine', -840.0, -244.0, 13.5, 0.9, '#2e4a2a', 0.5, 0.4);                              // il pino davanti alla casa gialla
    for (const [x, y] of [[-837.5, -246.5], [-852.5, -246.0]]) addTree('palm', x, -y, 2.6, { tint: leafTint('#5d7d35', 0.66), y: gy(x, y) });
    for (const [x, y, h, w, c] of [[-836.0, -241.5, 2.2, 1.6, '#3e6a2e'], [-853.5, -241.0, 1.8, 1.4, '#4a7a30'], [-842.0, -240.0, 1.2, 1.2, '#5a8a3a'], [-833.5, -243.5, 1.0, 0.9, '#8a3a4a']]) bush(x, y, h, w, c);
    for (let k = 0; k < 6; k++) { const P = LS(127 + k * 2.4, 4.4); bush(P[0], P[1], 1.6 + (k % 2) * 0.6, 1.2, '#3a6a2a'); }
    // casa bianca col banano e la palma, il vialetto in ghiaia, il cancello
    flat([[-855.0, -262.0], [-871.0, -262.0], [-872.0, -268.0], [-856.0, -268.5]], 'gravel', 0.035);
    for (const [x, y] of [[-858.0, -266.0], [-854.5, -284.0]]) addTree('palm', x, -y, 4.6, { tint: leafTint('#5d7d35', 0.66), y: gy(x, y) });
    for (const [x, y] of [[-871.5, -270.0], [-872.0, -273.0], [-871.2, -276.0]]) addTree('bush', x, -y, 3.2, { w: 0.5, tint: leafTint('#6a9a3a', 0.7), y: gy(x, y) }); // banani
    for (const [x, y, h] of [[-866.0, -264.0, 2.6], [-861.0, -262.5, 1.8], [-875.0, -266.0, 2.2]]) bush(x, y, h, 1.3, '#4a7a30');
    tree('broad', -868.0, -288.0, 9.0, 1.0, '#4e7e36', 0.6); tree('broad', -856.0, -293.0, 10.0, 1.1, '#5a8a3a', 0.6);
    // orti dietro il blocco: aiuole a file, pali dei pomodori, il ripostiglio
    for (const [x0, y0] of [[-806.0, -250.0], [-816.0, -252.5], [-831.0, -255.0]]) { const h = gy(x0, y0); I(kit); for (let k = 0; k < 5; k++) { kit.box('matte', '#6a5a44', x0 - 3.5, x0 + 3.5, h, h + 0.12, -y0 + k * 1.1, -y0 + k * 1.1 + 0.6); for (let x = x0 - 3.2; x < x0 + 3.3; x += 0.45) kit.box('matte', k % 2 ? '#5a8a3a' : '#6a9a4a', x - 0.12, x + 0.12, h + 0.12, h + 0.35 + ((x * 3) % 0.2), -y0 + k * 1.1 + 0.15, -y0 + k * 1.1 + 0.45); }
      for (let x = x0 - 3.0; x < x0 + 3.2; x += 0.8) kit.box('matte', '#8a7050', x - 0.02, x + 0.02, h, h + 1.6, -y0 - 0.3, -y0 - 0.26); }
    for (const [x, y, H, w, c] of [[-808.0, -262.0, 7.5, 1.0, '#5a8a3a'], [-833.0, -264.0, 6.0, 0.9, '#6a9a3a'], [-800.0, -276.0, 9.0, 1.1, '#4e7e36'], [-790.0, -294.0, 11.0, 1.2, '#4a7a34'], [-812.0, -290.0, 10.0, 1.1, '#4e7e36'], [-830.0, -292.0, 8.5, 1.0, '#5a8a3a'], [-846.0, -295.0, 9.5, 1.1, '#4a7a34']]) tree('broad', x, y, H, w, c, 0.6);
    for (const [x, y, h] of [[-803.0, -258.0, 1.4], [-822.0, -276.0, 1.6], [-842.0, -268.0, 1.2], [-858.0, -277.5, 1.5], [-806.0, -284.0, 2.0]]) bush(x, y, h, 1.2, '#4a7a30'); }
}
