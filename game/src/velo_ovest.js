// Via Angelo Velo a ovest della fornace, fino al capannone coi murales (foto Street View 2025-04 x00-x09, ortofoto z19).
// Nessun nome, nessuna insegna.
//  - capannone coi murales (367670326): lungo quasi 200 m sul lato nord, pannelli di cemento azzurrini dipinti a grandi
//    cerchi pastello (rosa, giallo, bianco, verde) e anelli, qualche graffito in basso; la gronda in lamiera blu, il tetto a
//    shed coi lucernari bianchi, lo zoccolo sporco e l'erba alta davanti.
//  - lato sud, sulla corsia laterale (a quota strada, la carreggiata un poco più su oltre la striscia d'erba):
//    1 (367673694) la casa doppia ocra a due piani, la parte ovest più bassa con la pensilina verde sulla porta, gli scuri
//      marroni; il muretto con la ringhiera nera a volute, l'olivo, il bosso a palla, l'acero rosso, le rose; dietro la
//      tettoia (367675202) e i ripostigli (367672286, 367671664).
//    2-3 (367673411, 367675851) la casa ocra lunga a tre piani coi due comignoli e il corpo basso a capanna in coppi sulla
//      testata est; il prato con la piscinetta, la ringhiera a riquadri sul muretto, il cancello; dietro la casetta bassa
//      in coppi (367673299) e i ripostigli (367673162, 367672553).
//    4 (367675126) la casa bianca a tre piani con gli avvolgibili salmone, i balconi zincati, la scala esterna al primo
//      piano, il corpo grigio a ovest; il cancello scorrevole grigio, la colonnina delle cassette, l'olivo.
//    5 (367673517) la casa a capanna col timpano rosso cupo, il fregio dipinto, i balconi a tutta facciata con la
//      ringhiera scura, le porte rosse, il porticato al piano terra; la rampa in discesa con la ringhiera, la palma, il
//      ciliegio fiorito, l'acero rosso; dietro l'annesso lungo (367674298) e la casa a padiglione (367671894).
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { sheet, surface, I, geo, shade, framesOf, extrude, roof, flatRoof, chimney, antenna, pipe, ac, balcony, rail, obOf } from './casekit.js';
import { frame, fac, span, tube, done, wn_, fr_, sdoor, lerp, ys } from './velokit.js';

export const VO_IDS = { VO_MURALES: 367670326, VO_CASA1: 367673694, VO_CASA1_TETTOIA: 367675202, VO_CASA1_RIP: 367672286, VO_CASA1_RIP2: 367671664, VO_CASA2: 367673411, VO_CASA3: 367675851,
  VO_CASA3_DIETRO: 367673299, VO_RIP3: 367673162, VO_RIP3B: 367672553, VO_CASA4: 367675126, VO_CASA5: 367673517, VO_ANN5: 367674298, VO_CASA_DIETRO5: 367671894 };

// ---------------------------------------------------------------- texture dei murales (disegnate su tela, una per pannello)
const MUR = { bg: ['#bcd6ee', '#c6dcef', '#b2cfe9'], c: ['#eba3a0', '#f3e38a', '#f6f4ee', '#c6df98', '#f2b8a8', '#f0d46a'] };
const TEX = new Map();
function muralTex(seed) {
  if (TEX.has(seed)) return TEX.get(seed);
  let a = seed * 9301 + 49297; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 288; const g = cv.getContext('2d');
  if (g && g.fillRect) {
    const grd = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 288) : null; if (grd) { grd.addColorStop(0, MUR.bg[seed % 3]); grd.addColorStop(1, '#d4e4f2'); g.fillStyle = grd; } else g.fillStyle = MUR.bg[seed % 3];
    g.fillRect(0, 0, 256, 288);
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const R = 40 + r() * 110, x = r() * 256, y = 288 - R * (0.3 + r() * 1.3); g.fillStyle = MUR.c[Math.floor(r() * MUR.c.length)]; g.globalAlpha = 0.92; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill(); }
    if (r() < 0.55) { g.globalAlpha = 0.95; g.strokeStyle = r() < 0.5 ? '#f6f4ee' : '#f3e38a'; g.lineWidth = 12 + r() * 14; g.beginPath(); g.arc(r() * 256, 288 + r() * 60, 80 + r() * 90, Math.PI, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1; for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,90,90,${0.04 + r() * 0.06})`; g.fillRect(r() * 256, 250 + r() * 38, 2 + r() * 30, 1 + r() * 3); } // sporco in basso
    if (r() < 0.3) { g.strokeStyle = r() < 0.5 ? '#2a2a3a' : '#c83a3a'; g.lineWidth = 3; g.beginPath(); let x = 30 + r() * 150, y = 240 + r() * 25; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += 6 + r() * 10; y += (r() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); } // firma
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(seed, t); return t;
}

// ================================================================ capannone coi murales (367670326)
const FC = frame([-1058.1, -370.1], 0.661);
const VO_V0 = -2.8;                                      // le pano x/y di questo tratto stanno ~5 m a nord-ovest: la distanza vera è dall'ortofoto              // u lungo il fronte sulla strada verso nord-est, v verso nord-ovest
function murales(kit, bd, ctx) {
  const U = 197.6, V = 12.3, V0 = VO_V0, H = 7.0, R = FC.R(0, U, V0, V0 + V), BL = '#2f62a8'; // il fronte sta 2.8 m più vicino alla strada del contorno OSM (ortofoto: 12 m dall'asse in testa ovest)
  extrude(kit, R, -0.1, H, 'plaster', '#c4d8ea');
  const panel = 6.1;
  // fronte sulla strada e testata nord-est: pannelli dipinti fra i giunti, zoccolo sporco, pluviali blu, gronda blu
  for (const k of [0, 1]) fac(kit, R, k, (t, L, e) => { const n = Math.max(1, Math.round(L / panel)), w = L / n;
    for (let i = 0; i < n; i++) { const x0 = t(i * w), x1 = t((i + 1) * w), xm = (x0 + x1) / 2;
      ctx?.plane?.({ M: e.M }, xm, 0.45 + (H - 0.9) / 2, 0.02, Math.abs(x1 - x0) - 0.06, H - 0.9, muralTex(1 + ((i * 7 + k * 13 + (i % 5) * 3) % 23)));
      kit.box('matte', '#8aa6c4', Math.min(x0, x1) - 0.04, Math.min(x0, x1) + 0.04, 0, H - 0.4, 0, 0.05); }
    kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.45, 0, 0.05);
    for (let m = 3; m < L; m += 12.2) kit.box('metal', BL, ...span(t, m - 0.06, m + 0.06), 0, H - 0.5, 0.05, 0.16);
    kit.box('metal', BL, ...span(t, -0.2, L + 0.2), H - 0.6, H + 0.2, -0.1, 0.4); kit.box('metal', shade(BL, 0.8), ...span(t, -0.2, L + 0.2), H - 0.65, H - 0.6, 0.3, 0.4); });
  // retro sul cortile e testata sud-ovest: pannelli grigio-azzurri, finestre a nastro, portoni
  for (const k of [2, 3]) fac(kit, R, k, (t, L) => { kit.box('matte', '#9a9e9e', ...span(t, 0, L), -0.1, 0.45, 0, 0.05);
    for (let m = 0; m <= L; m += panel) kit.box('matte', '#a8bcd0', ...span(t, m - 0.05, m + 0.05), 0, H - 0.4, 0, 0.05);
    for (let m = 2; m < L - 4; m += panel * 2) { const [a, b] = span(t, m, m + 4.2); kit.box('dark', '#26292c', a, b, H - 2.4, H - 1.2, 0, 0.02); for (let x = a; x <= b + 0.01; x += (b - a) / 6) kit.box('metal', '#4a4e50', x - 0.02, x + 0.02, H - 2.4, H - 1.2, 0.02, 0.05); kit.box('glass', '#7a8a90', a + 0.03, b - 0.03, H - 2.35, H - 1.25, 0.015, 0.025); }
    for (let m = 20; m < L - 6; m += 48) { const [a, b] = span(t, m, m + 4.5); kit.box('matte', '#7f8a96', a, b, 0, 4.2, 0, 0.06); for (let y = 0.3; y < 4.1; y += 0.3) kit.box('matte', '#6e7884', a + 0.05, b - 0.05, y, y + 0.03, 0.06, 0.07); }
    kit.box('metal', BL, ...span(t, -0.2, L + 0.2), H - 0.6, H + 0.2, -0.1, 0.4); });
  // tetto a shed: falde in lamiera chiara, lucernari verticali bianchi, travi sporgenti sulla gronda blu
  kit.base = FC.M; const pz = 6.1, rise = 1.1, sl = Math.atan2(rise, pz - 0.3), Hr = H - 0.55; // gli shed restano quasi nascosti dietro la gronda (foto x03-x06)
  for (let u = 0; u < U - 0.5; u += pz) { const len = Math.min(pz, U - u);
    const g = new THREE.BoxGeometry(Math.hypot(len - 0.3, rise), 0.12, V + 0.3); g.rotateZ(sl); geo(kit, 'metal', g, '#d8dad6', u + (len - 0.3) / 2, Hr + rise / 2, -V0 - V / 2);
    kit.box('glass', '#e8ecea', u + len - 0.32, u + len - 0.26, Hr, Hr + rise, -V0 - V, -V0); for (let z = 0; z < V; z += 1.5) kit.box('metal', '#9aa0a2', u + len - 0.34, u + len - 0.24, Hr, Hr + rise, -V0 - z - 0.04, -V0 - z + 0.04);
    for (const zz of [-V0 + 0.25, -V0 - V - 0.25]) kit.box('metal', '#e8eae6', u + len - 0.5, u + len - 0.2, Hr + 0.1, Hr + rise - 0.1, zz - 0.12, zz + 0.12); }
  I(kit);
  done(bd, H + rise + 0.2, H);
}

// ================================================================ casa 1 (367673694): casa doppia ocra a due piani
const F1 = frame([-890.6, -283.8], 0.1817);
const OC = '#d4a25a', OC2 = '#cf9c52', BRS = '#6a4228';
const wood = (closed) => ({ frame: '#efe6d2', glass: '#2e3438', sill: '#dcd2bc', shut: { type: 'wood', col: BRS, closed }, mull: 1 });
function casa1(kit, bd) {
  const RW = F1.R(0, 6.8, -9.55, 0), RE = F1.R(6.8, 14.33, -9.55, 0);
  extrude(kit, RW, -0.1, 5.5, 'plaster', OC2); extrude(kit, RE, -0.1, 6.2, 'plaster', OC);
  const ro = { gable: true, eave: 0.55, pitch: 0.4, col: '#8e5a44', fascia: '#5a3a28', soffit: '#c8a06a', gutter: '#6a4a36', rafters: '#6a4a30' };
  roof(kit, RW, 5.5, { ...ro, wall: OC2 }); const R = roof(kit, RE, 6.2, { ...ro, wall: OC });
  const plinth = (t, L) => kit.box('matte', '#b8a888', ...span(t, 0, L), -0.1, 0.55, 0, 0.04);
  fac(kit, RW, 2, (t, L) => { plinth(t, L); sdoor(kit, t(1.6), 0.02, 1.0, 2.25, '#6a4428', { panels: true, frame: BRS }); wn_(kit, t(4.6), 0.95, 1.0, 1.3, wood(false));
    for (const m of [1.6, 4.6]) wn_(kit, t(m), 3.2, 1.0, 1.25, wood(m > 3));
    { const [a, b] = span(t, 0.8, 2.4); kit.box('metal', '#3e6a4a', a, b, 2.45, 2.5, 0, 0.9); kit.box('metal', '#2e5a3a', a, b, 2.4, 2.45, 0.85, 0.9); for (const x of [a + 0.05, b - 0.05]) kit.box('metal', '#3a3a38', x - 0.02, x + 0.02, 0, 2.45, 0.86, 0.9); } }); // pensilina verde sui paletti
  fac(kit, RE, 2, (t, L) => { plinth(t, L); for (const m of [1.6, 4.0, 6.3]) { wn_(kit, t(m), 0.95, 1.0, 1.3, wood(m === 4.0)); wn_(kit, t(m), 3.55, 1.0, 1.3, wood(m === 6.3)); } sdoor(kit, t(4.0), 0.02, 0.95, 2.2, '#5a3a28', { glazed: true, frame: BRS }); pipe(kit, t(L - 0.12), 0, 6.0, '#6a4a36'); });
  for (const [r, k] of [[RW, 3], [RE, 1]]) fac(kit, r, k, (t, L) => { plinth(t, L); wn_(kit, t(L / 2), 3.4, 0.8, 1.1, wood(true)); wn_(kit, t(L * 0.3), 0.95, 0.8, 1.1, wood(false)); });
  for (const r of [RW, RE]) fac(kit, r, 0, (t, L) => { plinth(t, L); for (let m = 1.5; m < L - 1; m += 2.6) { wn_(kit, t(m), 1.0, 0.9, 1.2, wood(m > 3)); wn_(kit, t(m), 3.5, 0.9, 1.2, wood(true)); } });
  for (const [u, v, h] of [[4.0, -4.8, 5.5], [11.0, -4.8, 6.2]]) { const [x, y] = F1.p(u, v); chimney(kit, x, y, h, h + 2.3, { col: OC, style: 'cotto', cap: '#8e5a44', w: 0.5, d: 0.45 }); }
  { const [x, y] = F1.p(10.0, -6.0); antenna(kit, x, y, R.top - 0.2, 2.2); }
  done(bd, R.top + 0.9, 6.2);
}
function capanno(col = '#b8b2a6', roofC = '#8a8c88', H = 2.6, tiles = false) { // tettoie e ripostigli dietro le case
  return (kit, bd) => { extrude(kit, bd.poly, -0.1, H, tiles ? 'plaster' : 'matte', col); const ob = obOf(bd.poly); kit.base = ob.M;
    const g = new THREE.BoxGeometry(ob.L + 0.5, 0.06, ob.W + 0.5); g.rotateX(0.1); geo(kit, tiles ? 'roof' : 'metal', g, roofC, 0, H + 0.25, 0); I(kit);
    for (const f of framesOf(bd.poly)) { if (f.L < 3) continue; kit.base = f.M; kit.box('matte', shade(col, 0.75), f.L * 0.25, f.L * 0.25 + 1.0, 0, 2.0, 0, 0.04); I(kit); break; }
    done(bd, H + 0.4, H); };
}

// ================================================================ case 2-3 (367673411, 367675851): ocra lunga a tre piani e corpo basso a capanna
const F3 = frame([-921.2, -303.3], 0.4007);
function casa3(kit, bd) {
  const RM = F3.R(0, 12.8, -10.75, 0), RX = F3.R(12.8, 17.0, -12.3, -4.4), H = 8.8;
  extrude(kit, RM, -0.1, H, 'plaster', '#d8a65c'); extrude(kit, RX, -0.1, 5.8, 'plaster', '#d2a058');
  const R = roof(kit, RM, H, { eave: 0.6, pitch: 0.36, col: '#8e5a44', fascia: '#5a3a28', soffit: '#c8a06a', gutter: '#6a4a36' });
  roof(kit, RX, 5.8, { eave: 0.5, pitch: 0.36, col: '#8e5a44', fascia: '#5a3a28', soffit: '#c8a06a', gutter: '#6a4a36' });
  const plinth = (t, L) => kit.box('matte', '#b8a888', ...span(t, 0, L), -0.1, 0.6, 0, 0.04);
  fac(kit, RM, 2, (t, L) => { plinth(t, L); for (const m of [1.6, 4.6, 7.8, 10.9]) { wn_(kit, t(m), 1.0, 0.95, 1.3, wood(m === 7.8)); wn_(kit, t(m), 3.9, 0.95, 1.35, wood(m > 7)); wn_(kit, t(m), 6.75, 0.95, 1.25, wood(true)); }
    sdoor(kit, t(6.2), 0.02, 0.95, 2.25, '#5a3a28', { panels: true, frame: BRS }); pipe(kit, t(0.15), 0, H - 0.3, '#6a4a36'); });
  for (const k of [0, 1, 3]) fac(kit, RM, k, (t, L) => { plinth(t, L); for (let m = 1.8; m < L - 1; m += 3.0) { wn_(kit, t(m), 1.0, 0.9, 1.2, wood(true)); wn_(kit, t(m), 3.9, 0.9, 1.25, wood(m > 5)); wn_(kit, t(m), 6.75, 0.9, 1.2, wood(true)); } });
  for (const k of [0, 1, 2]) fac(kit, RX, k, (t, L) => { plinth(t, L); if (L > 3) { wn_(kit, t(L / 2), 1.0, 0.9, 1.2, wood(false)); wn_(kit, t(L / 2), 3.7, 0.9, 1.2, wood(true)); } });
  for (const u of [3.0, 9.8]) { const [x, y] = F3.p(u, -5.4); chimney(kit, x, y, H, R.top + 0.9, { col: '#d8a65c', style: 'cotto', cap: '#8e5a44', w: 0.55, d: 0.45 }); }
  { const [x, y] = F3.p(6.0, -6.5); antenna(kit, x, y, R.top - 0.2, 2.4); }
  done(bd, R.top + 0.9, H);
}
function casa2(kit, bd) { // corpo basso a capanna in coppi sulla testata est della casa lunga, col portoncino e la finestrella
  const R = F3.R(13.0, 16.8, -4.4, 2.3); extrude(kit, R, -0.1, 3.4, 'plaster', '#d6a45c');
  const RR = roof(kit, R, 3.4, { gable: true, eave: 0.45, pitch: 0.5, col: '#94604a', fascia: '#5a3a28', wall: '#d6a45c', gutter: '#6a4a36', rafters: '#6a4a30' });
  fac(kit, R, 2, (t, L) => { kit.box('matte', '#b8a888', ...span(t, 0, L), -0.1, 0.5, 0, 0.04); sdoor(kit, t(L / 2), 0.02, 0.95, 2.2, '#7a5034', { glazed: true, frame: BRS }); kit.box('matte', '#e8dcc4', ...span(t, L / 2 - 0.25, L / 2 + 0.25), 2.55, 2.85, 0, 0.04); });
  fac(kit, R, 1, (t, L) => { wn_(kit, t(L / 2), 1.0, 0.8, 1.0, wood(false)); });
  done(bd, RR.top + 0.2, 3.4);
}
function casaBassa(kit, bd) { // casetta bassa in coppi dietro la casa lunga
  extrude(kit, bd.poly, -0.1, 3.2, 'plaster', '#e2d8c4'); const R = roof(kit, bd.poly, 3.2, { eave: 0.5, pitch: 0.4, col: '#8e5a44', fascia: '#5a3a28', gutter: '#6a4a36' });
  for (const f of framesOf(bd.poly)) { if (f.L < 5) continue; kit.base = f.M; wn_(kit, f.L * 0.3, 1.0, 0.9, 1.1, wood(false)); sdoor(kit, f.L * 0.7, 0.02, 0.9, 2.1, '#6a4428', { panels: true }); I(kit); }
  done(bd, R.top + 0.2, 3.2);
}

// ================================================================ casa 4 (367675126): bianca a tre piani, avvolgibili salmone, scala esterna, corpo grigio
const F4 = frame([-941.7, -315.3], 0.3805);
function casa4(kit, bd) {
  const RM = F4.R(0, 11.6, -12.7, 0), RA = F4.R(-4.2, 0, -12.65, -1.8), H = 8.6, WH = '#eeece6', SAL = '#e4a08a';
  extrude(kit, RM, -0.1, H, 'plaster', WH); extrude(kit, RA, -0.1, 6.0, 'plaster', '#9ea09c'); flatRoof(kit, RA, 6.0, { fascia: '#8a8c88', over: 0.2, th: 0.15, top: '#6a6862' });
  const R = roof(kit, RM, H, { eave: 0.7, pitch: 0.34, col: '#8a5a44', fascia: '#e8e4da', soffit: '#ece6da', gutter: '#7a7a76' });
  const wr = (c) => ({ frame: '#f2f0ea', glass: '#2e3640', sill: '#d8d4cc', shut: { type: 'roller', col: SAL, closed: c }, mull: 1, box: '#ece8e0' });
  const plinth = (t, L) => kit.box('matte', '#c8c2b6', ...span(t, 0, L), -0.1, 0.7, 0, 0.05);
  fac(kit, RM, 2, (t, L, e) => { plinth(t, L);
    wn_(kit, t(1.7), 1.1, 1.1, 1.35, wr(0.5)); wn_(kit, t(9.9), 1.1, 1.1, 1.35, wr(0.9)); sdoor(kit, t(5.8), 0.02, 1.2, 2.3, '#8a5a3a', { glazed: true, frame: '#5a3a28' });
    for (const y of [3.3, 6.0]) { wn_(kit, t(1.7), y + 0.9, 1.1, 1.3, wr(0.4 + y * 0.05)); wn_(kit, t(9.9), y + 0.9, 1.1, 1.3, wr(0.8)); fr_(kit, t(5.0), y + 0.02, 1.0, 2.3, { frame: '#f2f0ea', glass: '#2e3640', shut: { type: 'roller', col: SAL, closed: 0.3 }, mull: 1 });
      const [a, b] = span(t, 3.5, 8.3); balcony(kit, a, b, y + 0.05, 1.1, { slab: '#dcd8d0', rail: '#b4b8bc', style: 'hbars', step: 0.16 }); }
    // scala esterna zincata dal cortile al primo piano, lungo il fronte
    const sx = (m) => t(m); for (let k = 0; k < 16; k++) { const m = 8.9 - k * 0.27, h = 0.2 * (k + 1); const [a, b] = span(t, m - 0.27, m); kit.box('metal', '#9aa0a4', a, b, h - 0.04, h, 1.2, 2.2); }
    for (const z of [1.2, 2.2]) tube(kit, [sx(8.9), 0, z], [sx(4.6), 3.2, z], 0.03, '#9aa0a4'); tube(kit, [sx(8.9), 1.0, 2.25], [sx(4.6), 4.2, 2.25], 0.022, '#a8acb0');
    for (let k = 0; k <= 4; k++) { const m = 8.9 - k * 1.07, h = 3.2 * (8.9 - m) / 4.3; tube(kit, [sx(m), h, 2.25], [sx(m), h + 1.0, 2.25], 0.018, '#a8acb0'); }
    ac(kit, t(8.0), 6.9); pipe(kit, t(0.15), 0, H - 0.3, '#9a9a96'); pipe(kit, t(L - 0.15), 0, H - 0.3, '#9a9a96'); });
  for (const k of [0, 1, 3]) fac(kit, RM, k, (t, L) => { plinth(t, L); for (let m = 2.0; m < L - 1; m += 3.6) { wn_(kit, t(m), 1.1, 1.0, 1.3, wr(0.7)); wn_(kit, t(m), 4.2, 1.0, 1.3, wr(0.6)); wn_(kit, t(m), 6.9, 1.0, 1.3, wr(0.9)); } });
  for (const k of [0, 1, 2, 3]) fac(kit, RA, k, (t, L) => { if (L < 3) return; for (let m = 1.5; m < L - 1; m += 3.2) { wn_(kit, t(m), 1.1, 0.9, 1.2, { frame: '#5a5e60', glass: '#22282c', shut: { type: 'none' }, mull: 1, sill: '#8a8c88' }); wn_(kit, t(m), 3.9, 0.9, 1.2, { frame: '#5a5e60', glass: '#22282c', shut: { type: 'none' }, mull: 1, sill: '#8a8c88' }); } });
  { const [x, y] = F4.p(5.0, -6.0); chimney(kit, x, y, H, R.top + 0.9, { col: WH, style: 'slab', cap: '#8a8680', w: 0.55, d: 0.5 }); }
  done(bd, R.top + 0.9, H);
}

// ================================================================ casa 5 (367673517): capanna col timpano rosso, fregio, balconi, porticato
const F5 = frame([-964.3, -329.7], 0.1625);
function casa5(kit, bd) {
  const R = F5.R(0, 14.2, -15.4, 0), WH = '#efece6', RD = '#a8434e', G1 = 3.0, F2 = 6.0, E = 8.6;
  extrude(kit, R, -0.1, E, 'plaster', WH);
  // timpano e ultimo piano rosso cupo sul fronte (capanna col colmo perpendicolare alla strada, sporti larghi in legno)
  const ob = obOf(R); const RR = roof(kit, R, E, { gable: true, eave: 1.1, pitch: 0.42, col: '#6a4a3a', fascia: '#4a3022', wall: RD, gutter: '#5a4a3e', rafters: '#5a3a26', rafterStep: 0.7, ob: { ...ob, ...(ob.L < ob.W ? {} : {}) } });
  const frieze = (t, a, b, y) => { const [x0, x1] = span(t, a, b); kit.box('matte', '#f2e8dc', x0, x1, y, y + 0.42, 0, 0.03); for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.42) { kit.box('matte', RD, x, x + 0.18, y + 0.08, y + 0.34, 0.03, 0.035); kit.box('matte', '#4a6a3a', x + 0.2, x + 0.3, y + 0.14, y + 0.28, 0.03, 0.035); } };
  const wr = (c) => ({ frame: '#f2f0ea', glass: '#2a3238', sill: '#d8d4cc', shut: { type: 'roller', col: '#8a3a42', closed: c }, mull: 1 });
  for (const k of [2, 0]) fac(kit, R, k, (t, L) => {
    kit.box('plaster', RD, ...span(t, -0.02, L + 0.02), F2 + 0.45, E, 0, 0.03); frieze(t, 0, L, F2 + 0.02);
    for (const m of [2.2, 5.6, 8.6, 12.0]) wn_(kit, t(m), F2 + 0.75, 0.9, 1.05, wr(0.5));
    for (const y of [G1]) { fr_(kit, t(6.3), y + 0.02, 1.0, 2.3, { frame: RD, glass: '#4a2a30', shut: { type: 'none' }, mull: 0 }); fr_(kit, t(7.9), y + 0.02, 1.0, 2.3, { frame: RD, glass: '#4a2a30', shut: { type: 'none' }, mull: 0 }); wn_(kit, t(2.4), y + 0.9, 1.4, 1.35, wr(0.4)); wn_(kit, t(11.8), y + 0.9, 1.4, 1.35, wr(0.6));
      const [a, b] = span(t, 0.3, L - 0.3); balcony(kit, a, b, y + 0.05, 1.3, { slab: '#e0dcd4', rail: '#3a3a3c', style: 'bars', step: 0.13 }); }
    // piano terra: il porticato coi pilastri rossi a sinistra, la porta rossa, le finestre
    const [pa, pb] = span(t, 0.4, 6.0); kit.box('dark', '#2a2426', pa, pb, 0.0, G1 - 0.35, 0, 0.03); for (const m of [0.6, 3.2, 5.8]) kit.box('plaster', RD, ...span(t, m - 0.2, m + 0.2), 0, G1, 0, 0.3);
    sdoor(kit, t(8.0), 0.02, 1.0, 2.3, RD, { panels: true, frame: '#6a2a30' }); wn_(kit, t(11.4), 1.0, 1.3, 1.3, wr(0.7));
    kit.box('matte', '#c8c2b6', ...span(t, 6.0, L), -0.1, 0.5, 0, 0.05); });
  for (const k of [1, 3]) fac(kit, R, k, (t, L) => { kit.box('matte', '#c8c2b6', ...span(t, 0, L), -0.1, 0.5, 0, 0.05); kit.box('matte', RD, ...span(t, 0, L), F2 + 0.45, E, 0, 0.03); frieze(t, 0, L, F2 + 0.02);
    for (let m = 2.0; m < L - 1; m += 3.4) { wn_(kit, t(m), 1.0, 1.0, 1.3, wr(0.6)); wn_(kit, t(m), G1 + 0.9, 1.0, 1.3, wr(0.4)); wn_(kit, t(m), F2 + 0.75, 0.8, 1.0, wr(0.5)); } ac(kit, t(L * 0.4), G1 + 0.6); });
  { const [x, y] = F5.p(4.0, -9.0); chimney(kit, x, y, E, RR.top + 0.6, { col: WH, style: 'hood', cap: '#6a6a66', w: 0.5, d: 0.45 }); }
  done(bd, RR.top + 0.6, E);
}
function casaPadiglione(kit, bd) { // casa a padiglione dietro (367671894): due piani crema, tapparelle marroni
  extrude(kit, bd.poly, -0.1, 6.2, 'plaster', '#e8dcc2'); const R = roof(kit, bd.poly, 6.2, { eave: 0.7, pitch: 0.34, col: '#8a5a44', fascia: '#5a3a28', gutter: '#6a4a36' });
  for (const f of framesOf(bd.poly)) { kit.base = f.M; kit.box('matte', '#c8b89a', -0.02, f.L + 0.02, -0.1, 0.5, 0, 0.04); for (let m = 2; m < f.L - 1; m += 3.2) { wn_(kit, m, 1.0, 1.0, 1.3, { frame: '#efe6d2', glass: '#2e3438', sill: '#dcd2bc', shut: { type: 'roller', col: '#6a4a30', closed: 0.6 }, mull: 1 }); wn_(kit, m, 3.7, 1.0, 1.3, { frame: '#efe6d2', glass: '#2e3438', sill: '#dcd2bc', shut: { type: 'roller', col: '#6a4a30', closed: 0.8 }, mull: 1 }); } I(kit); }
  done(bd, R.top + 0.3, 6.2);
}

export const VO_CUSTOM = { [VO_IDS.VO_MURALES]: murales, [VO_IDS.VO_CASA1]: casa1, [VO_IDS.VO_CASA1_TETTOIA]: capanno('#c4baa8', '#7a7c78', 2.5), [VO_IDS.VO_CASA1_RIP]: capanno('#b8ae9c', '#8e5a44', 2.4, true),
  [VO_IDS.VO_CASA1_RIP2]: capanno('#b0aa9e', '#7a7c78', 2.3), [VO_IDS.VO_CASA2]: casa2, [VO_IDS.VO_CASA3]: casa3, [VO_IDS.VO_CASA3_DIETRO]: casaBassa, [VO_IDS.VO_RIP3]: capanno('#c8c2b6', '#7a7c78', 2.3),
  [VO_IDS.VO_RIP3B]: capanno('#bab4a8', '#8e5a44', 2.3, true), [VO_IDS.VO_CASA4]: casa4, [VO_IDS.VO_CASA5]: casa5, [VO_IDS.VO_ANN5]: capanno('#e8e2d6', '#8e5a44', 2.6, true), [VO_IDS.VO_CASA_DIETRO5]: casaPadiglione };

// ================================================================ lotti: la corsia laterale, i giardini, le recinzioni, i cancelli, la vegetazione
export const LANE_W = [[-871.0, -255.0], [-945.0, -311.0], [-967.0, -316.0]];   // tratto ovest della corsia laterale (OSM), a quota strada
export function veloOvestLot(o) {
  const { kit, col, ctx } = o;
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const ground = (pts, kind, y = 0.065) => surface(o, pts, kind, y);
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  // corsia laterale (il tratto a ovest del ricongiungimento, tolto dalla mappa in velo.js) e striscia d'erba verso la carreggiata
  { const rows = []; for (let i = 0; i < LANE_W.length - 1; i++) { const A = LANE_W[i], B = LANE_W[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 2)), tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L;
      for (let k = (i ? 1 : 0); k <= n; k++) { const x = A[0] + (B[0] - A[0]) * k / n, y = A[1] + (B[1] - A[1]) * k / n; rows.push([-1, 0, 1].map((f) => [x - ty * 2.5 * f, y + tx * 2.5 * f, 0])); } }
    sheet(o, rows, 'asphalt', 0.088); }
  // recinzione: muretto e ringhiera lungo una spezzata [x, y], stile 'volute' (nera a riccioli), 'riquadri', 'sbarre' (zincata), 'ruggine'
  const fenceRun = (pts, style, h = 1.0, wall = 0.55, wc = '#d8d2c4') => { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); if (L < 0.2) continue;
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('plaster', wc, 0, L, 0, wall, -0.14, 0.14); kit.box('matte', shade(wc, 0.9), -0.02, L + 0.02, wall, wall + 0.06, -0.17, 0.17);
      const c = style === 'sbarre' ? '#a8acae' : style === 'ruggine' ? '#7a4a32' : '#1e1e1e', y0 = wall + 0.06;
      kit.box('metal', c, 0, L, y0 + h - 0.04, y0 + h, -0.025, 0.025); kit.box('metal', c, 0, L, y0 + 0.08, y0 + 0.12, -0.015, 0.015);
      for (let x = 0.08; x < L; x += style === 'riquadri' ? 0.5 : 0.13) kit.box('metal', c, x - 0.012, x + 0.012, y0, y0 + h, -0.012, 0.012);
      if (style === 'volute') for (let x = 0.3; x < L - 0.2; x += 0.6) { const g = new THREE.TorusGeometry(0.13, 0.012, 4, 14); geo(kit, 'metal', g, c, x, y0 + h - 0.28, 0); const g2 = new THREE.TorusGeometry(0.09, 0.012, 4, 12); geo(kit, 'metal', g2, c, x, y0 + 0.32, 0); }
      if (style === 'riquadri') for (let x = 0.08; x < L - 0.4; x += 0.5) for (const yy of [0.35, 0.7]) kit.box('metal', c, x, x + 0.5, y0 + yy - 0.012, y0 + yy + 0.012, -0.012, 0.012);
      for (let x = 0; x <= L; x += 2.6) kit.box('plaster', wc, x - 0.17, x + 0.17, 0, wall + h + 0.15, -0.17, 0.17);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.15, a), wall + h + 0.1); } };
  const gateAt = (A, B, style, h = 1.5, slide = false) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), c = style === 'grigio' ? '#7a7e80' : '#1e1e1e';
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
    for (const x of [-0.2, L + 0.2]) { kit.box('plaster', '#d8d2c4', x - 0.2, x + 0.2, 0, h + 0.35, -0.2, 0.2); kit.box('matte', '#b8b2a6', x - 0.24, x + 0.24, h + 0.35, h + 0.45, -0.24, 0.24); }
    if (slide) { kit.box('metal', c, 0, L, 0.08, h, -0.03, 0.03); for (let x = 0.1; x < L; x += 0.15) kit.box('metal', shade(c, 0.85), x - 0.015, x + 0.015, 0.1, h - 0.05, 0.03, 0.045); kit.box('metal', '#5a5c5c', -0.2, L + 2.0, 0, 0.05, -0.05, 0.05); }
    else { for (let x = 0.06; x < L; x += 0.12) { const top = h - 0.1 + Math.sin(Math.PI * x / L) * 0.35; kit.box('metal', c, x - 0.012, x + 0.012, 0.08, top, -0.012, 0.012); }
      for (const yy of [0.12, h * 0.55]) kit.box('metal', c, 0, L, yy - 0.02, yy + 0.02, -0.018, 0.018); for (let x = L * 0.25; x < L; x += L * 0.5) { const g = new THREE.TorusGeometry(0.16, 0.014, 4, 14); geo(kit, 'metal', g, c, x, h * 0.78, 0); } kit.box('metal', c, L / 2 - 0.02, L / 2 + 0.02, 0.08, h + 0.25, -0.02, 0.02); }
    I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2 + 0.4, 0.2, a), h + 0.4); };
  const mailbox = (x, y, r) => { kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, -y); kit.box('plaster', '#e0dad0', -0.35, 0.35, 0, 1.4, -0.25, 0.25); kit.box('metal', '#6a5a3a', -0.22, 0.22, 0.9, 1.2, 0.25, 0.3); kit.box('matte', '#b8b4aa', -0.3, 0.3, 0.2, 0.75, 0.25, 0.27); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.3, r), 1.4); };
  const pl = (F, pts) => pts.map(([u, v]) => F.p(u, v));
  // ---- casa 1: cortile in ghiaia, muretto con la ringhiera a volute, cancello pedonale e carraio, giardino fitto
  { ground(pl(F1, [[-1.0, 0.0], [15.5, 0.0], [15.5, 11.3], [-1.0, 11.3]]), 'grass', 0.06); ground(pl(F1, [[8.5, 0.2], [12.0, 0.2], [12.0, 11.2], [8.5, 11.2]]), 'gravel', 0.07);
    fenceRun(pl(F1, [[-1.0, 11.5], [8.3, 11.5]]), 'volute', 0.9); fenceRun(pl(F1, [[12.2, 11.5], [15.5, 11.5]]), 'volute', 0.9);
    gateAt(...pl(F1, [[8.5, 11.5], [12.0, 11.5]]), 'nero', 1.4); mailbox(...F1.p(12.8, 11.9), 0.1817);
    for (const [u, v, h, w, c] of [[1.2, 2.5, 1.2, 1.0, '#3e6a2e'], [3.2, 3.6, 0.9, 0.8, '#4a7a34'], [6.0, 3.0, 1.4, 1.1, '#3e6a2e'], [13.8, 2.5, 1.1, 0.9, '#4a7a34']]) { const [x, y] = F1.p(u, v); bush(x, y, h, w, c); }
    { const [x, y] = F1.p(4.6, 2.6); tree('broad', x, y, 4.2, 0.9, '#8a9a6a', 0.62, 0.2); } { const [x, y] = F1.p(14.6, 4.2); addTree('bush', x, -y, 2.2, { w: 1.0, tint: leafTint('#8a2a24', 0.5) }); }
    { const [x, y] = F1.p(-2.5, 1.0); addTree('palm', x, -y, 4.2, { tint: leafTint('#5d7d35', 0.66) }); } { const [x, y] = F1.p(-3.5, 3.5); addTree('bush', x, -y, 2.6, { w: 1.2, tint: leafTint('#5a8a30', 0.6) }); }
    I(kit); for (let u = 0.2; u < 8; u += 0.4) { const [x, y] = F1.p(u, 11.0); kit.box('matte', (u * 7) % 3 < 1 ? '#c8304a' : '#e86a8a', x - 0.08, x + 0.08, 0.06, 0.32, -y - 0.08, -y + 0.08); } } // rose lungo il muretto
  // ---- case 2-3: prato, piscinetta, ringhiera a riquadri sul muretto, cancello, siepe di lauro
  { ground(pl(F3, [[-1.5, 0.0], [17.5, 0.0], [17.5, 8.8], [-1.5, 8.8]]), 'grass', 0.06); ground(pl(F3, [[5.6, 0.2], [7.2, 0.2], [7.2, 8.7], [5.6, 8.7]]), 'concrete', 0.07);
    fenceRun(pl(F3, [[-1.5, 9.0], [5.4, 9.0]]), 'riquadri', 0.95); fenceRun(pl(F3, [[7.4, 9.0], [17.5, 9.0]]), 'riquadri', 0.95); gateAt(...pl(F3, [[5.5, 9.0], [7.3, 9.0]]), 'nero', 1.3);
    { const [x, y] = F3.p(10.5, 3.2); I(kit); const g = new THREE.CylinderGeometry(1.2, 1.2, 0.45, 18); geo(kit, 'matte', g, '#3a7ac4', x, 0.25, -y); const g2 = new THREE.TorusGeometry(1.2, 0.08, 6, 18); g2.rotateX(Math.PI / 2); geo(kit, 'matte', g2, '#e8eef2', x, 0.48, -y); } // piscinetta
    for (const [u, v, h] of [[0.5, 4.0, 1.6], [2.5, 4.5, 1.2], [15.5, 3.5, 1.4]]) { const [x, y] = F3.p(u, v); bush(x, y, h, 1.1, '#3e6a2e'); }
    { const [x, y] = F3.p(-3.0, -4.0); tree('broad', x, y, 7.5, 0.9, '#5a8a36', 0.6, 0.25); } { const [x, y] = F3.p(18.5, -15.0); tree('broad', x, y, 8.5, 1.0, '#4e7e30', 0.6, 0.25); } }
  // ---- casa 4: cortile in autobloccanti, cancello scorrevole grigio, cassette, olivo, siepe
  { ground(pl(F4, [[-4.5, 0.0], [12.5, 0.0], [12.5, 5.8], [-4.5, 5.8]]), 'pavers', 0.065);
    fenceRun(pl(F4, [[-4.5, 6.0], [3.6, 6.0]]), 'sbarre', 1.0, 0.5, '#e2ded6'); fenceRun(pl(F4, [[8.6, 6.0], [12.5, 6.0]]), 'sbarre', 1.0, 0.5, '#e2ded6');
    gateAt(...pl(F4, [[3.8, 6.0], [8.4, 6.0]]), 'grigio', 1.5, true); mailbox(...F4.p(9.2, 6.4), 0.3805);
    { const [x, y] = F4.p(1.5, 3.5); tree('broad', x, y, 4.0, 0.9, '#7a8a5a', 0.62, 0.2); } { const [x, y] = F4.p(11.2, 3.0); bush(x, y, 1.5, 1.0, '#3e6a2e'); } { const [x, y] = F4.p(-3.0, 3.0); bush(x, y, 1.2, 0.9, '#4a7a34'); } }
  // ---- casa 5: rampa in discesa al porticato con la ringhiera, giardino con la palma, il ciliegio fiorito, l'acero rosso, recinzione arrugginita
  { ground(pl(F5, [[-1.0, 0.0], [15.2, 0.0], [15.2, 9.8], [-1.0, 9.8]]), 'grass', 0.06); ground(pl(F5, [[0.4, 0.2], [6.0, 0.2], [6.0, 9.6], [0.4, 9.6]]), 'concrete', 0.07);
    fenceRun(pl(F5, [[6.2, 10.0], [15.2, 10.0]]), 'ruggine', 0.9, 0.45, '#c8c2b6'); gateAt(...pl(F5, [[0.4, 10.0], [6.0, 10.0]]), 'nero', 1.3, true);
    { kit.base = F5.M; for (const v of [0.2, 9.6]) { tube(kit, [0.4, 1.0, -v], [6.0, 1.0, -v], 0.025, '#3a3a3c'); for (let u = 0.4; u <= 6.0; u += 1.4) tube(kit, [u, 0, -v], [u, 1.0, -v], 0.02, '#3a3a3c'); } I(kit); }
    { const [x, y] = F5.p(8.0, 3.2); addTree('palm', x, -y, 6.5, { tint: leafTint('#5d7d35', 0.66) }); col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 3); }
    { const [x, y] = F5.p(11.5, 4.0); tree('broad', x, y, 4.5, 1.0, '#e8a8c0', 0.8, 0.2); } { const [x, y] = F5.p(13.8, 2.0); addTree('bush', x, -y, 2.6, { w: 1.1, tint: leafTint('#7a1e24', 0.45) }); }
    for (const [u, v] of [[7.0, 5.8], [9.5, 6.0], [14.5, 6.0]]) { const [x, y] = F5.p(u, v); bush(x, y, 0.8, 0.7, '#4a7a34'); } }
  // ---- capannone: erba alta davanti, pali, qualche cespuglio
  { const p = (u, v) => FC.p(u, v + VO_V0); ground([p(0, 0), p(197.6, 0), p(197.6, -2.8), p(0, -2.8)], 'meadow', 0.06); ground([p(0, 0), p(197.6, 0), p(197.6, -0.9), p(0, -0.9)], 'concrete', 0.07);
    for (let u = 8; u < 196; u += 34) { const [x, y] = p(u, -1.8); I(kit); const g = new THREE.CylinderGeometry(0.1, 0.14, 8.5, 8); geo(kit, 'matte', g, '#9a968e', x, 4.25, -y); col.addPolygon(boxPolyRot(x, -y, 0.16, 0.16, 0), 3); }
    for (let u = 4; u < 196; u += 11) { const [x, y] = p(u + ((u * 7) % 5), -0.6); bush(x, y, 0.7 + ((u * 3) % 4) * 0.15, 0.8, '#6a8a3a', 0.6); } }
}
