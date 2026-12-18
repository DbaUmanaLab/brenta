// Il cuneo fra via Risorgimento e via Angelo Velo (gruppo C; foto Street View 2025-04 r812-r902 h180, v03-v09 h322, ortofoto
// z19). Le foto servono solo da riferimento visivo: nessun nome, nessun numero civico, nessun marchio.
//  - prato ribassato di 1.4 m (velokit.js) coi giovani alberi in file e qualche bosso a palla, il boschetto fitto verso
//    ovest, gli alberi lungo la scarpata di via Angelo Velo; sul ciglio di via Risorgimento il vecchio muretto di pietra
//    col filo di ferro, la siepe di ligustro più a ovest, il cartello di STOP
//  - casa crema a tre piani (367671613): tetto a capanna in coppi scuri coi pannelli fotovoltaici sulla falda sud-est, la
//    fascia bianca al primo piano, gli scuri marroni, il comignolo alto, il garage basso a padiglione col portone grigio;
//    l'aia di ghiaia, la rete metallica
//  - annesso grigio (367672820): due piani a capanna con la lamiera chiara, la grata di mattoni, la tettoia di legno coi
//    pannelli solari, la recinzione a maglia
//  - case a ovest (367670535, 367675479, 367672993): la casa gialla coi due comignoli dietro la siepe e il pruno rosso, la
//    schiera color pesca con le tende da sole, i balconi e il vetrocemento della scala, il cortile in masselli col cancello
//    scorrevole fra i pilastri di mattoni e le cassette della posta; a sud la casa a L chiara coi balconi e i garage
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { surface, sheet, I, geo, shade, framesOf, fromEnd, extrude, roof, flatRoof, chimney, antenna, pipe, ac, balcony } from './casekit.js';
import { frame, fac, span, tube, done, wn_, fr_, sdoor, c01, lerp, ys, inPoly, MAIN, MW, RISE, veY, gy } from './velokit.js';

export const VC_IDS = { CASA_CREMA: 367671613, ANNESSO_GRIGIO: 367672820, SCHIERA_GIALLA: 367670535, CASA_L: 367675479, GARAGE_L: 367672993 };

// ---------------------------------------------------------------- aiuti
// lato del rettangolo R rivolto verso la direzione d (dati)
const kTo = (R, d) => { let best = 0, bv = -9; framesOf(R).forEach((e, k) => { const v = e.N[0] * d[0] - e.N[1] * d[1]; if (v > bv) { bv = v; best = k; } }); return best; };
const minY = (P) => Math.min(...P.map(([x, y]) => gy(x, y)));
const WOOD = (c) => ({ frame: '#efece4', glass: '#2e3a42', sill: '#d8d2c4', shut: { type: 'wood', col: '#6e4428', closed: c }, mull: 1 });
const ROLL = (c, col = '#e6e2d8') => ({ frame: '#f2f0ea', glass: '#2e3a42', sill: '#d8d2c4', shut: { type: 'roller', col, closed: c }, mull: 1 });
// tenda da sole a falda con la mantovana (beige a righe)
function awning(kit, x0, x1, y, d = 1.1, cols = ['#e8dcb8', '#c8b48a']) {
  const w = x1 - x0, n = Math.max(2, Math.round(w / 0.3));
  for (let k = 0; k < n; k++) { const a = x0 + w * k / n, b = x0 + w * (k + 1) / n, c = cols[k % 2];
    const g = new THREE.BoxGeometry(b - a, 0.025, d + 0.06); g.rotateX(0.45); g.translate((a + b) / 2, y - d * 0.22, d / 2); kit.add('matte', g, c);
    kit.box('matte', c, a, b, y - d * 0.43 - 0.2, y - d * 0.43, d - 0.03, d); }
  kit.box('metal', '#8a8a86', x0, x1, y - 0.04, y + 0.05, 0, 0.1);
}

// ================================================================ casa crema a tre piani (367671613)
// pianta OSM ruotata di 37°: u verso nord-est lungo il fianco, v verso sud-est; timpani a nord-est e a sud-ovest
const F_CR = frame([-853.5, -174.5], 0.6493);
function casaCrema(kit, bd) {
  const CR = '#e6dcc2', BAND = '#f2eee4', BR = '#6e4428', G0 = minY(bd.poly) - 0.05, H = G0 + 8.4;
  const R = F_CR.R(0, 10.9, -9.63, 0), GR = F_CR.R(0.0, 4.8, 0, 4.4);
  extrude(kit, R, G0 - 0.3, H, 'plaster', CR);
  const RR = roof(kit, R, H, { gable: true, eave: 0.55, pitch: 0.42, col: '#6a4a3e', fascia: '#5a3c2c', wall: CR, soffit: '#d8ccb0', gutter: '#7a6a5a' });
  extrude(kit, GR, G0 - 0.2, G0 + 2.7, 'plaster', '#d8d8d2');
  roof(kit, GR, G0 + 2.7, { eave: 0.4, pitch: 0.36, col: '#6a4a3e', fascia: '#5a3c2c', soffit: '#d8ccb0', gutter: '#7a6a5a' });
  const kNE = kTo(R, [0.797, 0.605]), kSW = kTo(R, [-0.797, -0.605]), kNW = kTo(R, [-0.605, 0.797]), kSE = kTo(R, [0.605, -0.797]);
  const base = (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), G0 - 0.3, G0 + 0.35, 0, 0.04); kit.box('matte', BAND, ...span(t, -0.02, L + 0.02), G0 + 2.95, G0 + 3.2, 0, 0.05); };
  // timpano nord-est (verso la strada): finestre in colonna, i condizionatori a terra
  fac(kit, R, kNE, (t, L) => { base(t, L); wn_(kit, t(2.0), G0 + 0.9, 0.9, 1.3, WOOD(0)); wn_(kit, t(4.0), G0 + 0.9, 0.7, 1.0, WOOD(0));
    wn_(kit, t(2.4), G0 + 3.9, 0.9, 1.35, WOOD(0)); wn_(kit, t(2.4), G0 + 6.6, 0.8, 1.2, WOOD(0)); wn_(kit, t(L / 2), H + 1.0, 0.5, 0.5, { ...WOOD(0), shut: { type: 'none' }, mull: 0 });
    ac(kit, t(5.6), G0 + 0.05); ac(kit, t(6.6), G0 + 0.05); kit.box('matte', '#f0f0ec', ...span(t, 8.2, 8.7), G0 + 1.0, G0 + 1.6, 0, 0.12); });
  fac(kit, R, kSW, (t, L) => { base(t, L); for (const m of [2.6, 6.8]) { wn_(kit, t(m), G0 + 0.9, 1.0, 1.3, WOOD(1)); wn_(kit, t(m), G0 + 3.9, 1.0, 1.35, WOOD(0)); } wn_(kit, t(4.7), G0 + 6.6, 0.9, 1.2, WOOD(0)); });
  // fianco nord-ovest: il garage davanti al tratto nord-est, finestre ai piani
  fac(kit, R, kNW, (t, L) => { base(t, L); for (const m of [6.6, 9.2]) { wn_(kit, t(m), G0 + 0.9, 1.0, 1.3, WOOD(0)); } for (const m of [1.8, 4.4, 7.6, 9.4]) wn_(kit, t(m), G0 + 3.9, 0.95, 1.35, WOOD(m > 7 ? 1 : 0)); for (const m of [3.0, 7.8]) wn_(kit, t(m), G0 + 6.5, 0.95, 1.3, WOOD(0)); pipe(kit, t(0.12), G0, H - 0.2, '#7a6a5a'); });
  // fianco sud-est sul giardino: porta finestra, le finestre, il portoncino col pianerottolo
  fac(kit, R, kSE, (t, L) => { base(t, L); sdoor(kit, t(5.2), G0 + 0.02, 1.0, 2.25, '#6e4a30', { panels: true, frame: '#5a3a24', step: '#d8d2c4' });
    for (const m of [2.2, 8.2]) wn_(kit, t(m), G0 + 0.9, 1.0, 1.3, WOOD(0)); for (const m of [2.2, 5.2, 8.2]) { wn_(kit, t(m), G0 + 3.9, 1.0, 1.35, WOOD(0)); wn_(kit, t(m), G0 + 6.5, 0.95, 1.3, WOOD(0)); }
    { const [a, b] = span(t, 4.2, 6.2); kit.box('matte', '#d8d4ca', a, b, G0 - 0.05, G0 + 0.05, 0, 1.6); }
    pipe(kit, t(L - 0.12), G0, H - 0.2, '#7a6a5a'); });
  // garage: portone sezionale grigio verso nord-ovest, porticina laterale
  fac(kit, GR, kTo(GR, [-0.605, 0.797]), (t, L) => { kit.box('matte', '#8e8e8a', ...span(t, 0.7, 3.9), G0 + 0.02, G0 + 2.25, 0, 0.04); for (let y = G0 + 0.3; y < G0 + 2.2; y += 0.5) kit.box('matte', '#7e7e7a', ...span(t, 0.75, 3.85), y, y + 0.02, 0.04, 0.05); });
  fac(kit, GR, kTo(GR, [0.797, 0.605]), (t, L) => { sdoor(kit, t(L / 2), G0 + 0.02, 0.85, 2.1, '#d4d4d0', { step: null }); wn_(kit, t(L / 2 + 1.5), G0 + 1.2, 0.5, 0.6, { ...ROLL(0), shut: { type: 'none' }, mull: 0 }); });
  // fotovoltaico sulla falda sud-est, comignolo alto verso sud-ovest, antenna
  { kit.base = F_CR.M; const pr = 0.42, dz = 9.63 / 2 + 0.55, zc = 9.63 / 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const g = new THREE.BoxGeometry(1.0, 0.04, 1.65); g.rotateX(Math.atan(pr)); const zz = zc + 0.7 + r * 1.55, yy = H + (dz - (zz - zc)) * pr - 0.05 + 0.08; geo(kit, 'glass', g, '#1e2a3a', 2.0 + c * 1.12, yy, zz); }
    I(kit); }
  { const [x, y] = F_CR.p(2.4, -4.8); chimney(kit, x, y, H, RR.top + 1.2, { col: CR, style: 'cotto', cap: '#6a4a3e', w: 0.55, d: 0.55 }); }
  { const [x, y] = F_CR.p(8.0, -4.8); antenna(kit, x, y, RR.top - 0.3, 2.4); }
  done(bd, RR.top + 1.2, H);
}

// ================================================================ annesso grigio (367672820)
const ANN = [[-827.7, -171.8], [-832.4, -175.5], [-837.1, -169.6], [-832.3, -165.9]];
const F_AN = frame([-832.4, -175.5], Math.atan2(5.9, -4.7)); // u verso nord-ovest lungo il lato lungo, v verso nord-est
function annessoGrigio(kit, bd) {
  const GR = '#d6d4ce', G0 = minY(ANN) - 0.05, H = G0 + 5.6;
  const R = F_AN.R(0, 7.54, 0, 6.0);
  extrude(kit, R, G0 - 0.3, H, 'plaster', GR);
  const RR = roof(kit, R, H, { gable: true, eave: 0.35, pitch: 0.45, col: '#b8bcbc', fascia: '#8a8e90', wall: GR, gutter: '#8a8e90' });
  const kN = kTo(R, [-0.62, 0.78]), kE = kTo(R, [0.78, 0.62]), kS = kTo(R, [0.62, -0.78]), kW = kTo(R, [-0.78, -0.62]);
  const stain = (t, L) => { for (let k = 0; k < 6; k++) { const x = (k * 1.37) % (L - 0.6); kit.box('matte', k % 2 ? '#b4b2ac' : '#d4d2cc', ...span(t, x, x + 0.4 + (k % 3) * 0.3), G0, G0 + 0.6 + (k % 4) * 0.5, 0, 0.01); } };
  // timpano verso la strada: la grata di mattoni in alto, la porta di servizio, la finestrella
  fac(kit, R, kN, (t, L) => { stain(t, L); const [a, b] = span(t, L / 2 - 0.5, L / 2 + 0.5); kit.box('matte', '#a8583a', a, b, H + 0.2, H + 1.2, 0, 0.04); for (let y = H + 0.28; y < H + 1.15; y += 0.2) for (let x = a + 0.1; x < b - 0.05; x += 0.22) kit.box('dark', '#2a1e18', x, x + 0.1, y, y + 0.1, 0.04, 0.05);
    sdoor(kit, t(L - 1.3), G0 + 0.02, 0.9, 2.0, '#6a6e70', { step: null }); wn_(kit, t(1.6), G0 + 3.2, 0.7, 0.8, { ...WOOD(0), shut: { type: 'none' }, mull: 0, frame: '#8a8e90' }); });
  fac(kit, R, kS, (t, L) => { stain(t, L); kit.box('matte', '#d8c8b8', ...span(t, 0, L), G0 - 0.3, G0 + 0.8, 0, 0.03); for (const m of [1.7, 4.3]) wn_(kit, t(m), G0 + 3.2, 0.8, 0.9, { ...WOOD(0), mull: 1 });
    kit.box('dark', '#2a2622', ...span(t, 0.8, 3.4), G0, G0 + 2.3, 0, 0.02); kit.box('matte', '#b8b4aa', ...span(t, 0.7, 3.5), G0 + 2.3, G0 + 2.45, 0, 0.08); sdoor(kit, t(4.6), G0 + 0.02, 0.85, 2.05, '#7a6a5a', { step: null }); });
  fac(kit, R, kW, (t, L) => { stain(t, L); for (const m of [2.0, 5.4]) wn_(kit, t(m), G0 + 1.2, 0.8, 0.9, { ...WOOD(1), mull: 0 }); wn_(kit, t(3.7), G0 + 3.4, 0.7, 0.8, { ...WOOD(1), mull: 0 }); pipe(kit, t(0.15), G0, H - 0.1, '#8a8e90'); });
  // tettoia di legno addossata sul lato verso la strada, coi pannelli solari sul tetto
  fac(kit, R, kE, (t, L) => { stain(t, L); sdoor(kit, t(L - 1.1), G0 + 0.02, 0.9, 2.0, '#6a6e70', { step: null }); });
  { const e = framesOf(R)[kE]; kit.base = e.M; const L = e.L, d = 3.0, hb = G0 + 2.6, hf = G0 + 2.0;
    kit.box('matte', '#6a4a2e', 0.1, L * 0.62, G0, hb, 0.05, d); for (let x = 0.15; x < L * 0.62; x += 0.16) kit.box('matte', '#5a3c24', x, x + 0.02, G0 + 0.05, hb - 0.05, d, d + 0.01); // assi
    const g = new THREE.BoxGeometry(L * 0.62 + 0.3, 0.06, d + 0.4); g.rotateX(-Math.atan2(hf - hb, d)); g.translate(L * 0.31, (hb + hf) / 2 + 0.05, d / 2); kit.add('matte', g, '#4a3a2c');
    for (let c = 0; c < 3; c++) { const p = new THREE.BoxGeometry(1.0, 0.04, 1.6); p.rotateX(-Math.atan2(hf - hb, d)); p.translate(0.6 + c * 1.1, (hb + hf) / 2 + 0.12, d / 2); kit.add('glass', p, '#1e2a3a'); }
    I(kit); }
  done(bd, RR.top + 0.1, H);
}

// ================================================================ schiera gialla e pesca (367670535)
const F_S1 = frame([-892.9, -168.7], Math.atan2(1.7, 8.9));          // corpo est (giallo): u verso est, v verso nord
const F_S2 = frame([-879.8, -189.1], Math.atan2(-9.7, -23.3));       // corpo lungo (pesca): u verso ovest-sud-ovest, v < 0 verso il cortile
function schiera(kit, bd) {
  const YE = '#e9c24c', PE = '#eaa97c', OR = '#d9824e', H = 6.3;
  const B1 = F_S1.R(0, 9.06, -13.6, 0), B2 = F_S2.R(0, 25.2, -8.8, 0);
  extrude(kit, B1, -0.3, H, 'plaster', YE); extrude(kit, B2, -0.3, H, 'plaster', PE);
  const ro = { eave: 0.6, pitch: 0.38, col: '#8a5a48', fascia: '#5a3c2c', soffit: '#e8dcc8', gutter: '#7a5a48' };
  const R1 = roof(kit, B1, H, { ...ro, gable: true, wall: YE }); roof(kit, B2, H, ro);
  // corpo giallo: timpano sulla strada senza finestre (come in foto), fianchi con le finestre e le tapparelle
  fac(kit, B1, kTo(B1, [0.19, 0.98]), (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); });
  fac(kit, B1, kTo(B1, [0.98, -0.19]), (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); // la facciata sul prato: due alloggi con le tende e il balconcino, la tettoia lunga al piano terra
    for (const m of [2.2, 5.0, 9.0, 11.6]) wn_(kit, t(m), 0.9, 1.0, 1.3, ROLL(0.4)); sdoor(kit, t(7.0), 0.02, 0.95, 2.2, '#6a4a30', { panels: true });
    for (const m of [3.6, 10.2]) { fr_(kit, t(m), 3.1, 1.2, 2.2, { ...ROLL(0.3), mull: 1 }); const [a, b] = span(t, m - 1.0, m + 1.0); awning(kit, a, b, 5.6, 1.2); }
    { const [a, b] = span(t, 9.0, 11.4); kit.box('matte', '#ece8de', a, b, 2.95, 3.1, 0, 0.9); for (let x = a + 0.06; x < b; x += 0.12) kit.box('metal', '#e8e8e2', x - 0.012, x + 0.012, 3.1, 4.05, 0.82, 0.86); kit.box('metal', '#e8e8e2', a, b, 4.02, 4.07, 0.8, 0.88); ac(kit, (a + b) / 2, 3.15); }
    { const [a, b] = span(t, 1.0, 12.4); const g = new THREE.BoxGeometry(b - a, 0.04, 2.2); g.rotateX(0.18); g.translate((a + b) / 2, 2.45, 1.1); kit.add('matte', g, '#e8dcb8'); kit.box('metal', '#8a8a86', a, b, 2.5, 2.58, 0, 0.08); for (const x of [a + 0.1, b - 0.1]) kit.box('metal', '#8a8a86', x - 0.03, x + 0.03, 0, 2.3, 2.1, 2.16); } });
  fac(kit, B1, kTo(B1, [-0.98, 0.19]), (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); for (const m of [3.0, 7.5, 11.0]) { wn_(kit, t(m), 0.9, 1.0, 1.3, ROLL(0.5)); wn_(kit, t(m), 3.8, 1.0, 1.3, ROLL(0.3)); }
    const [a, b] = span(t, 9.5, 12.5); kit.box('matte', '#ece8de', a, b, 3.0, 3.15, 0, 1.1); for (let x = a + 0.06; x < b; x += 0.12) kit.box('metal', '#e8e8e2', x - 0.012, x + 0.012, 3.15, 4.15, 1.0, 1.04); kit.box('metal', '#e8e8e2', a, b, 4.12, 4.17, 0.98, 1.06);
    fr_(kit, t(11.0), 3.15, 1.0, 2.2, { ...ROLL(0.3), mull: 1 }); awning(kit, ...span(t, 9.3, 12.7), 5.8, 1.3); });
  // corpo lungo color pesca: sul cortile tre alloggi con le tende, i balconi, il vetrocemento della scala, le porte
  const unit = (t, m, e) => { wn_(kit, t(m - 1.4), 0.9, 1.0, 1.3, ROLL(0.35)); sdoor(kit, t(m + 0.4), 0.02, 0.95, 2.2, '#5a3a28', { panels: true, frame: '#4a2e20', step: '#d8d2c4' });
    const [a, b] = span(t, m - 2.1, m + 0.6); kit.box('matte', '#ece8de', a, b, 3.0, 3.15, 0, 1.0); for (let x = a + 0.06; x < b; x += 0.12) kit.box('metal', '#e8e8e2', x - 0.012, x + 0.012, 3.15, 4.12, 0.92, 0.96); kit.box('metal', '#e8e8e2', a, b, 4.1, 4.15, 0.9, 0.98);
    fr_(kit, t(m - 0.75), 3.15, 1.0, 2.2, { ...ROLL(0.4), mull: 1 }); awning(kit, a - 0.1, b + 0.1, 5.75, 1.25); wn_(kit, t(m + 1.9), 3.9, 0.9, 1.2, ROLL(0.5)); };
  fac(kit, B2, kTo(B2, [-0.384, 0.923]), (t, L, e) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); kit.box('matte', OR, ...span(t, -0.02, L + 0.02), 2.95, 3.05, 0, 0.04);
    for (const m of [4.0, 12.6, 21.4]) unit(t, m, e);
    { const [a, b] = span(t, 8.0, 9.0); kit.box('glass', '#c8d6d4', a, b, 0.6, 5.6, 0, 0.03); for (let y = 0.6; y < 5.6; y += 0.25) kit.box('matte', '#b4b8b6', a, b, y - 0.01, y + 0.01, 0.03, 0.04); kit.box('matte', '#b4b8b6', (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, 0.6, 5.6, 0.03, 0.04); }
    { const [a, b] = span(t, 16.8, 17.8); kit.box('glass', '#c8d6d4', a, b, 0.6, 5.6, 0, 0.03); for (let y = 0.6; y < 5.6; y += 0.25) kit.box('matte', '#b4b8b6', a, b, y - 0.01, y + 0.01, 0.03, 0.04); }
    for (const m of [0.15, L - 0.15]) pipe(kit, t(m), 0, H - 0.1, '#7a5a48'); });
  // verso il boschetto: tende sulle finestre del primo piano (le strisce bianche dell'ortofoto)
  fac(kit, B2, kTo(B2, [0.384, -0.923]), (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04);
    for (let m = 2.2; m < L - 1; m += 3.4) { wn_(kit, t(m), 0.9, 1.0, 1.3, ROLL(0.5)); fr_(kit, t(m), 3.1, 1.0, 2.2, { ...ROLL(0.4), mull: 1 }); const [a, b] = span(t, m - 0.8, m + 0.8); awning(kit, a, b, 5.5, 0.9); kit.box('metal', '#e8e8e2', a, b, 4.05, 4.1, 0.25, 0.3); } });
  fac(kit, B2, kTo(B2, [-0.923, -0.384]), (t, L) => { for (const m of [2.5, 6.0]) { wn_(kit, t(m), 0.9, 0.9, 1.2, ROLL(0.5)); wn_(kit, t(m), 3.8, 0.9, 1.2, ROLL(0.5)); } });
  for (const [F, u, v, c] of [[F_S1, 4.53, -2.2, YE], [F_S1, 4.53, -4.6, YE], [F_S2, 6.0, -4.4, PE], [F_S2, 14.5, -4.4, PE], [F_S2, 22.0, -4.4, PE]]) { const [x, y] = F.p(u, v); chimney(kit, x, y, H, R1.top + 1.2, { col: c, style: 'slab', cap: '#8a8680', w: 0.55, d: 0.55 }); }
  for (const [F, u, v] of [[F_S1, 4.5, -3.0], [F_S2, 10.0, -4.0], [F_S2, 19.0, -4.4]]) { const [x, y] = F.p(u, v); antenna(kit, x, y, R1.top - 0.4, 2.2); }
  done(bd, R1.top + 1.1, H);
}

// ================================================================ casa a L chiara (367675479) e garage (367672993)
const F_L1 = frame([-880.1, -200.1], Math.atan2(-9.3, -21.6));       // ala nord-est lungo la diagonale: u verso ovest, v > 0 verso sud
const F_L2 = frame([-899.1, -226.9], Math.atan2(1.9, 14.3));         // ala ovest: u verso est, v verso nord
function casaL(kit, bd) {
  const CW = '#e9c9bb', TR = '#c87850', H = 6.4;
  extrude(kit, bd.poly, -0.3, H, 'plaster', CW);
  const A = F_L1.R(0, 14.5, 0, 8.0), B = F_L2.R(0, 14.4, 0, 17.6);
  const ro = { eave: 0.65, pitch: 0.36, col: '#8a5a48', fascia: '#5a3c2c', soffit: '#ecdcc8', gutter: '#7a5a48' };
  const RB = roof(kit, B, H, ro); roof(kit, A, H, ro);
  for (const e of framesOf(bd.poly)) { if (e.L < 4) continue; kit.base = e.M; const L = e.L, t = fromEnd(e, e.A);
    kit.box('matte', '#c8c4ba', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); kit.box('matte', TR, ...span(t, -0.02, L + 0.02), 2.95, 3.08, 0, 0.04);
    const n = Math.max(1, Math.round(L / 3.6));
    for (let k = 0; k < n; k++) { const m = (k + 0.5) * L / n; wn_(kit, t(m), 0.9, 1.0, 1.3, ROLL(0.45, '#b8865a'));
      if (L > 12 && k % 2 === 1) { fr_(kit, t(m), 3.1, 1.0, 2.2, { ...ROLL(0.3, '#b8865a'), mull: 1 }); kit.box('matte', '#ece8de', t(m) - 1.1, t(m) + 1.1, 2.95, 3.1, 0, 0.95); for (let x = t(m) - 1.05; x < t(m) + 1.1; x += 0.12) kit.box('metal', '#4a3a30', x - 0.01, x + 0.01, 3.1, 4.1, 0.88, 0.9); kit.box('metal', '#4a3a30', t(m) - 1.1, t(m) + 1.1, 4.08, 4.13, 0.85, 0.92); }
      else wn_(kit, t(m), 3.8, 1.0, 1.3, ROLL(0.45, '#b8865a')); }
    I(kit); }
  for (const [F, u, v] of [[F_L2, 4.0, 8.0], [F_L2, 10.0, 12.0], [F_L1, 7.0, 4.0]]) { const [x, y] = F.p(u, v); chimney(kit, x, y, H, RB.top + 0.9, { col: CW, style: 'cotto', cap: '#8a5a48', w: 0.5, d: 0.5 }); }
  done(bd, RB.top + 0.9, H);
}
function garageL(kit, bd) { // fila di garage bassi col tetto piano, portoni basculanti verso sud
  const H = 2.9; extrude(kit, bd.poly, -0.2, H, 'plaster', '#e4d8c8'); flatRoof(kit, bd.poly, H, { fascia: '#d8ccb8', over: 0.25, th: 0.15, top: '#6e6a64' });
  const e = framesOf(bd.poly).reduce((a, b) => (b.L > a.L && b.N[1] > 0 ? b : a)); kit.base = e.M; const L = e.L, t = fromEnd(e, e.A);
  for (let k = 0; k < 3; k++) { const m = t((k + 0.5) * L / 3); kit.box('matte', '#d8d6d0', m - 1.15, m + 1.15, 0.02, 2.2, 0, 0.04); for (let y = 0.25; y < 2.15; y += 0.13) kit.box('matte', '#c4c2bc', m - 1.1, m + 1.1, y, y + 0.015, 0.04, 0.05); }
  I(kit); done(bd, H + 0.3, H);
}

export const VC_CUSTOM = { [VC_IDS.CASA_CREMA]: casaCrema, [VC_IDS.ANNESSO_GRIGIO]: annessoGrigio, [VC_IDS.SCHIERA_GIALLA]: schiera, [VC_IDS.CASA_L]: casaL, [VC_IDS.GARAGE_L]: garageL };

// ================================================================ lotto
export function veloCuneoLot(o) {
  const { kit, col, ctx } = o;
  let seed = 7319; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.2) => { const h0 = gy(x, y); addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: h0 }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), h0 + 3, null, [h0 - 0.5, h0 + 3]); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: gy(x, y) });
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  const wallSeg = (A, B, h, th, c, blk = true) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); if (L < 0.05) return; const h0 = Math.min(gy(...A), gy(...B));
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', c, 0, L, h0 - 0.4, Math.max(gy(...A), gy(...B)) + h, -th / 2, th / 2); I(kit);
    if (blk) col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, th / 2 + 0.03, a), h0 + h + 1, null, [h0 - 0.5, h0 + h + 1]); };
  const insideBuild = (x, y) => [[-856, -186, -836, -163], [-838.5, -177, -825.5, -163.5], [-906, -229, -871, -166]].some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  const nEdge = (x) => { // ciglio nord della carreggiata di via Angelo Velo alla data x (verso il cuneo)
    let best = null; for (let s = 40; s < 200; s += 1) { const q = MAIN.at(s), px = q.x - q.nx * (MW + 0.3), py = q.y - q.ny * (MW + 0.3); if (!best || Math.abs(px - x) < Math.abs(best[0] - x)) best = [px, py]; } return best[1]; };

  // ---------------------------------------------------------------- ciglio di via Risorgimento: muretto di pietra col filo, rete, siepe
  { for (let x = -790; x > -836; x -= 2.0) { const A = [x, RISE - 0.15], B = [x - 2.0, RISE - 0.15]; kit.base = new THREE.Matrix4().makeTranslation(0, 0, 0);
      kit.box('matte', (x | 0) % 4 ? '#7e7c74' : '#8a877e', B[0], A[0], -0.5, 0.55 + Math.sin(x) * 0.05, -A[1] - 0.2, -A[1] + 0.2); kit.box('matte', '#6e6c66', B[0], A[0], 0.55 + Math.sin(x) * 0.05, 0.62, -A[1] - 0.22, -A[1] + 0.22);
      kit.box('matte', '#5a6a3a', B[0] + 0.3, B[0] + 0.8, 0.2, 0.45, -A[1] + 0.2, -A[1] + 0.22); I(kit); }                 // muschio
    col.addPolygon(boxPolyRot(-813, -(RISE - 0.15), 23, 0.22, 0), 0.7);
    // filo di ferro su paletti dietro il muretto
    I(kit); for (let x = -791; x > -836; x -= 2.5) { const h0 = gy(x, RISE - 0.6); kit.box('metal', '#5a5e5a', x - 0.025, x + 0.025, h0, 0.85 + 0.25, -(RISE - 0.6) - 0.025, -(RISE - 0.6) + 0.025); }
    for (const yy of [0.8, 0.95, 1.1]) tube(kit, [-791, yy, -(RISE - 0.6)], [-836, yy, -(RISE - 0.6)], 0.006, '#7a7e7a');
    // davanti alla casa crema: cordolo e rete metallica verde fino alla siepe
    for (let x = -836; x > -852; x -= 2.5) { kit.box('matte', '#b8b4aa', x - 2.5, x, -0.4, 0.15, -(RISE - 0.15) - 0.1, -(RISE - 0.15) + 0.1); kit.box('metal', '#8a8e8a', x - 0.02, x + 0.02, 0.15, 1.15, -(RISE - 0.15) - 0.02, -(RISE - 0.15) + 0.02); }
    for (let x = -836; x > -852; x -= 0.15) kit.box('metal', '#a4a8a6', x - 0.003, x + 0.003, 0.18, 1.1, -(RISE - 0.15) - 0.003, -(RISE - 0.15) + 0.003);
    for (const yy of [0.2, 0.65, 1.1]) kit.box('metal', '#8a8e8a', -852, -836, yy - 0.006, yy + 0.006, -(RISE - 0.15) - 0.006, -(RISE - 0.15) + 0.006);
    col.addPolygon(boxPolyRot(-844, -(RISE - 0.15), 8, 0.15, 0), 1.5);
    // siepe di ligustro sul cordolo fino alle case a ovest, coi pali della luce
    for (let x = -852; x > -890.5; x -= 1.0) { const h0 = gy(x, RISE - 0.7); kit.box('matte', '#a8a49a', x - 1.0, x, Math.min(0, h0) - 0.3, 0.25, -(RISE - 0.1) - 0.1, -(RISE - 0.1) + 0.1); hedgeBox(kit, x - 1.0, x, Math.max(h0, 0) + 0.1, 1.45, -(RISE - 0.5) - 0.55, -(RISE - 0.5) + 0.55, 'box', { ends: [x === -852, x - 1 <= -891] }); }
    col.addPolygon(boxPolyRot(-871.5, -(RISE - 0.5), 19.5, 0.6, 0), 1.5);
    for (const x of [-885.0, -847.5, -812.0]) { const g = new THREE.CylinderGeometry(0.11, 0.15, 9.0, 8); geo(kit, 'matte', g, '#a8a49c', x, 4.5, -(RISE - 0.1)); col.addPolygon(boxPolyRot(x, -(RISE - 0.1), 0.18, 0.18, 0), 3); }
    o.pole?.(-796.2, RISE - 0.6, 0, 1, ['stop'], 2.0); }

  // ---------------------------------------------------------------- prato ribassato: giovani alberi in file, bossi a palla, scarpata alberata
  { // giovani alberi in file nella parte est, vicino alla strada (r812): frassini e aceri sottili
    for (let x = -797; x > -821; x -= 3.7) for (let y = -163.0; y > -194; y -= 3.9) { const px = x + (rnd() - 0.5) * 0.6, py = y + (rnd() - 0.5) * 0.6;
      if (py < nEdge(px) + 2.0 || insideBuild(px, py) || rnd() < 0.1) continue;
      tree('broad', px, py, 6.0 + rnd() * 2.8, 0.4 + rnd() * 0.1, rnd() < 0.5 ? '#8fb84e' : '#7aa848', 0.7, 0.12); }
    // prato aperto davanti alla casa crema (v05): bossi a palla, ciuffi d'erba ornamentale, qualche alberello isolato
    for (const [x, y, h] of [[-826.5, -186.5, 1.0], [-832.0, -191.0, 0.9], [-823.0, -195.5, 0.8], [-830.5, -182.0, 0.7]]) bush(x, y, h, 0.95, '#3e6a2e', 0.5);
    I(kit); for (const [x, y] of [[-822.0, -188.0], [-828.0, -197.0], [-834.0, -194.5], [-825.5, -191.5]]) { const h0 = gy(x, y); for (let k = 0; k < 7; k++) { const a = k * 0.9; const g = new THREE.BoxGeometry(0.03, 0.55, 0.03); g.rotateZ(0.3 * Math.cos(a)); g.rotateX(0.3 * Math.sin(a)); geo(kit, 'leaf', g, '#7a9a4a', x + Math.cos(a) * 0.12, h0 + 0.27, -y + Math.sin(a) * 0.12); } }
    for (const [x, y] of [[-836.0, -199.0], [-819.0, -184.0]]) tree('broad', x, y, 5.5, 0.4, '#8fb84e', 0.7, 0.12);
    // prato a ovest della casa crema (r866): file di alberelli fino alla siepe
    for (let x = -856; x > -878; x -= 3.4) for (let y = -162.5; y > -176; y -= 3.6) { const px = x + (rnd() - 0.5) * 0.5, py = y + (rnd() - 0.5) * 0.5; if (insideBuild(px, py)) continue; tree('broad', px, py, 6.5 + rnd() * 2.5, 0.42, '#86b24c', 0.7, 0.12); }
    // alberi lungo la scarpata della carreggiata (radi dove il prato è aperto)
    for (let x = -796; x > -870; x -= 6.5 + rnd() * 2) { const y = nEdge(x) + 1.8 + rnd() * 1.5; if (insideBuild(x, y) || (x < -818 && x > -840)) continue; tree(rnd() < 0.3 ? 'aspen' : 'broad', x, y, 8 + rnd() * 4, 0.6 + rnd() * 0.2, '#5a8a3a', 0.6, 0.25); if (rnd() < 0.6) bush(x + 1.5, y + 0.5, 1.2 + rnd(), 1.1, '#4a7a30'); } }

  // ---------------------------------------------------------------- piantagione fitta di alberi giovani a sud-ovest della casa crema (v06, ortofoto)
  { const inW = (x, y) => x < -838 && x > -879 && y < -177 && y > nEdge(x) + 1.5 && !insideBuild(x, y) && !(x < -870.5 && y > -229.5);
    for (let x = -840; x > -879; x -= 3.2) for (let y = -178; y > -236; y -= 3.4) { const px = x + (rnd() - 0.5) * 0.8, py = y + (rnd() - 0.5) * 0.8; if (!inW(px, py) || rnd() < 0.08) continue;
      const r = rnd(); if (r < 0.12) tree('aspen', px, py, 12 + rnd() * 4, 0.55, '#6f9f47', 0.62, 0.2); else tree('broad', px, py, 7.5 + rnd() * 3.5, 0.45 + rnd() * 0.15, r < 0.6 ? '#86b24c' : '#76a444', 0.68, 0.14);
      if (rnd() < 0.15) bush(px + 1.2, py - 1.0, 0.8 + rnd() * 0.6, 0.9, '#5a8a3a'); } }

  // ---------------------------------------------------------------- casa crema: aia di ghiaia, discesa dalla strada, giardino
  { const h = (x, y) => gy(x, y) + 0.03;
    sheet(o, ys(-185, -160.5, 1.0).map((y) => [-856, -849, -842, -836].map((x) => [x, y, h(x, y)])).filter(() => true), 'gravel', 0.02, '#b4ac98');
    for (const [x, y, hh] of [[-855.0, -184.0, 1.4], [-836.8, -184.5, 1.1]]) bush(x, y, hh, 1.0, '#4a7a34');
    tree('broad', -857.5, -170.0, 7.5, 0.7, '#5a8a3a', 0.6, 0.2);
    // l'annesso: recinto a maglia sciolta, il compressore verde, i bidoni
    I(kit); const fz = (x, y) => [x, gy(x, y), -y];
    for (const [A, B] of [[[-826.0, -165.0], [-826.0, -176.5]], [[-826.0, -176.5], [-833.0, -177.5]]]) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 2.2);
      for (let k = 0; k <= n; k++) { const x = A[0] + (B[0] - A[0]) * k / n, y = A[1] + (B[1] - A[1]) * k / n, p = fz(x, y); tube(kit, p, [p[0], p[1] + 1.4, p[2]], 0.025, '#6a6e6a'); }
      for (const hh of [0.1, 0.75, 1.4]) tube(kit, [A[0], gy(...A) + hh, -A[1]], [B[0], gy(...B) + hh, -B[1]], 0.008, '#8a8e8a');
      kit.base = new THREE.Matrix4().makeRotationY(ang(A, B)).setPosition(A[0], gy(...A), -A[1]); for (let x = 0.1; x < L; x += 0.1) kit.box('metal', '#8a8e8a', x, x + 0.006, 0.1, 1.38, -0.004, 0.004); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.06, ang(A, B)), gy(...A) + 1.4, null, [gy(...A) - 0.5, gy(...A) + 1.5]); }
    { const x = -828.4, y = -168.2, h0 = gy(x, y); kit.box('matte', '#3e5a3e', x - 0.35, x + 0.35, h0, h0 + 0.75, -y - 0.35, -y + 0.35); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.35, 0), h0 + 0.8, null, [h0 - 0.3, h0 + 0.8]); }
    for (const [x, c] of [[-842.5, '#3a5a8a'], [-843.3, '#c8a02a'], [-844.1, '#5a5a5a']]) { const y = -163.0, h0 = gy(x, y); kit.box('matte', c, x - 0.3, x + 0.3, h0, h0 + 1.0, -y - 0.35, -y + 0.35); } }

  // ---------------------------------------------------------------- case a ovest: cortile in masselli, cancello fra i pilastri, cassette, siepe
  { // cortile in masselli grigi, aiuola col pruno rosso davanti alla casa gialla
    sheet(o, ys(-190.0, -166.3, 1.0).map((y) => [[-909.5, y, 0], [-901.0, y, 0], [-893.4, y, 0]]), 'pavers', 0.065, '#8e8a84');
    surface(o, [[-910.0, -158.6], [-893.4, -158.6], [-893.4, -159.5], [-902.15, -165.7], [-910.0, -165.7]], 'asphalt', 0.07); // slargo d'asfalto davanti al cancello
    surface(o, [[-891.8, -159.8], [-872.0, -159.8], [-872.0, -166.5], [-884.2, -166.9], [-891.8, -168.3]], 'grass', 0.06);
    I(kit);
    // fronte del cortile arretrato di 7 m sulla strada (r902): recinzione a pannelli zincati sul muretto, il muro di mattoni
    // con le sei cassette della posta, i pilastri coi cappelli di pietra e la sfera, il cancello scorrevole ad arco
    const ZF = 166.0, panel = (x0, x1) => { kit.box('matte', '#b8b4aa', x0, x1, -0.1, 0.5, ZF - 0.2, ZF + 0.2); for (let x = x0; x < x1; x += 0.1) kit.box('metal', '#a8acae', x, x + 0.01, 0.5, 1.5, ZF - 0.01, ZF + 0.01);
      for (const yy of [0.55, 1.45]) kit.box('metal', '#a8acae', x0, x1, yy - 0.02, yy + 0.02, ZF - 0.03, ZF + 0.03); for (let x = x0; x <= x1 + 0.01; x += 2.4) kit.box('metal', '#8a8e90', x - 0.03, x + 0.03, 0.5, 1.6, ZF - 0.05, ZF + 0.05);
      col.addPolygon(boxPolyRot((x0 + x1) / 2, ZF, (x1 - x0) / 2, 0.2, 0), 1.6); };
    panel(-909.5, -907.1);
    for (const x of [-902.4, -906.8]) { kit.box('brick', '#a85a3c', x - 0.25, x + 0.25, 0, 1.9, ZF - 0.25, ZF + 0.25); kit.box('matte', '#e2ddd2', x - 0.3, x + 0.3, 1.9, 2.0, ZF - 0.3, ZF + 0.3); const g = new THREE.SphereGeometry(0.2, 10, 6); geo(kit, 'matte', g, '#e2ddd2', x, 2.15, ZF); col.addPolygon(boxPolyRot(x, ZF, 0.3, 0.3, 0), 2); }
    { const a = -906.55, b = -902.65; kit.box('metal', '#4a4e52', a, b, 0.08, 0.16, ZF - 0.05, ZF + 0.05); for (let x = a + 0.06; x < b; x += 0.11) { const top = 1.45 + 0.25 * Math.sin(Math.PI * (x - a) / (b - a)); kit.box('metal', '#4a4e52', x - 0.015, x + 0.015, 0.1, top, ZF - 0.02, ZF + 0.02); }
      for (let k = 0; k < 8; k++) { const x0 = a + (b - a) * k / 8, x1 = a + (b - a) * (k + 1) / 8; tube(kit, [x0, 1.45 + 0.25 * Math.sin(Math.PI * k / 8), ZF], [x1, 1.45 + 0.25 * Math.sin(Math.PI * (k + 1) / 8), ZF], 0.03, '#4a4e52'); }
      kit.box('metal', '#4a4e52', a, b, 0.8, 0.85, ZF - 0.04, ZF + 0.04); kit.box('metal', '#3a3c3e', -910.5, -906.8, 0.0, 0.05, ZF - 0.05, ZF + 0.05); col.addPolygon(boxPolyRot(-904.6, ZF, 2.0, 0.12, 0), 1.9); }
    { const ZM = 159.3; kit.box('brick', '#a85a3c', -893.4, -890.6, -0.2, 1.25, ZM - 0.2, ZM + 0.2); kit.box('matte', '#e2ddd2', -893.45, -890.55, 1.25, 1.32, ZM - 0.25, ZM + 0.25); col.addPolygon(boxPolyRot(-892.0, ZM, 1.45, 0.25, 0), 1.3);
      for (let k = 0; k < 6; k++) { const x = -893.2 + k * 0.42; kit.box('metal', '#e8e8e4', x, x + 0.34, 0.62, 0.92, ZM - 0.27, ZM - 0.2); kit.box('dark', '#2a2a2a', x + 0.06, x + 0.28, 0.84, 0.86, ZM - 0.29, ZM - 0.27); }
      kit.box('matte', '#e8c020', -894.2, -893.6, 0, 1.0, ZM - 0.35, ZM + 0.25); kit.box('matte', '#3a2e26', -890.4, -889.9, 0, 0.5, ZM - 0.4, ZM); }      // bidone giallo e cassetta
    { const A = [-893.4, -159.5], B = [-902.15, -166.0], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#b8b4aa', 0, L, -0.1, 0.5, -0.2, 0.2); for (let x = 0; x < L; x += 0.1) kit.box('metal', '#a8acae', x, x + 0.01, 0.5, 1.5, -0.01, 0.01); for (const yy of [0.55, 1.45]) kit.box('metal', '#a8acae', 0, L, yy - 0.02, yy + 0.02, -0.03, 0.03); for (let x = 0; x <= L; x += 2.4) kit.box('metal', '#8a8e90', x - 0.03, x + 0.03, 0.5, 1.6, -0.05, 0.05);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.2, a), 1.6); }
    // cassetta dei contatori e pruno rosso davanti alla casa gialla (r884)
    kit.box('matte', '#9aa0a4', -895.7, -894.5, 0, 1.3, 159.1, 159.5); col.addPolygon(boxPolyRot(-895.1, 159.3, 0.6, 0.2, 0), 1.3);
    tree('broad', -883.5, -163.8, 6.5, 0.9, '#7a2a3a', 0.45, 0.2);
    bush(-889.5, -164.0, 1.6, 1.1, '#4a7a30'); bush(-878.0, -164.5, 1.4, 1.0, '#5a8a3a');
    // palma e piante del cortile (r902)
    addTree('palm', -904.3, -171.0, 4.2, { tint: leafTint('#5d7d35', 0.66), y: 0.1 }); col.addPolygon(boxPolyRot(-904.3, 171.0, 0.3, 0.3, 0), 3);
    for (const [x, y] of [[-905.0, -178.5], [-905.0, -183.0], [-899.5, -188.0]]) bush(x, y, 1.2, 1.0, '#4a7a34');
    // auto nel cortile
    for (const [x, y, r] of [[-897.0, -171.5, 0], [-902.0, -178.0, Math.PI / 2]]) { const m = makeCarModel(['#e8e8e4', '#7a8088'][r ? 1 : 0]); m.position.set(x, 0, -y); m.rotation.y = r; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, r), 1.4); }
    // cortile sud della casa a L: masselli e posti auto verso via Angelo Velo
    sheet(o, ys(-246, -228.5, 1.0).map((y) => [[-906.0, y, gy(-906, y)], [-895.0, y, gy(-895, y)], [-884.0, y, gy(-884, y)]]), 'pavers', 0.06, '#8e8a84');
    sheet(o, ys(-250.5, -246, 0.5).map((y) => [[-893.0, y, gy(-893, y)], [-887.0, y, gy(-887, y)]]), 'pavers', 0.06, '#8e8a84'); // accesso dalla strada
    { const h0 = gy(-895.5, -248.0); kit.box('matte', '#ecebe6', -897.5, -893.4, h0 - 0.2, h0 + 1.3, 247.0, 249.2); for (let k = 0; k < 4; k++) kit.box('matte', '#c8c4ba', -893.4, -892.4, h0 + k * 0.18, h0 + (k + 1) * 0.18, 249.2 - k * 0.3, 249.2); col.addPolygon(boxPolyRot(-895.45, 248.1, 2.05, 1.1, 0), h0 + 1.3, null, [h0 - 0.5, h0 + 1.3]); } // muretto bianco con la scaletta
    for (const [x, y, r] of [[-900.5, -236.0, 0], [-894.0, -236.5, 0], [-889.0, -235.0, Math.PI]]) { const h0 = gy(x, y), m = makeCarModel(['#d8d8d4', '#2b3a52', '#8a2a24'][Math.abs(x | 0) % 3]); m.position.set(x, h0, -y); m.rotation.y = r; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, r), h0 + 1.4, null, [h0 - 0.3, h0 + 1.4]); }
    // recinzione verde fra la schiera e il boschetto (r866), giardinetti coi cespugli
    I(kit); for (let y = -168.0; y > -199; y -= 2.2) { const x = -879.0 + (y + 168) * -0.19; kit.box('metal', '#3a4a3a', x - 0.03, x + 0.03, 0, 1.4, -y - 0.03, -y + 0.03); }
    { const A = [-879.0, -168.0], B = [-873.1, -199.0], L = Math.hypot(B[0] - A[0], B[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(ang(A, B)).setPosition(A[0], 0, -A[1]); kit.box('matte', '#2e4a34', 0, L, 0.05, 1.35, -0.01, 0.01); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.06, ang(A, B)), 1.4); }
    for (const [x, y, h, c] of [[-881.0, -172.0, 1.8, '#4a7a30'], [-881.5, -180.0, 2.2, '#3e6e2a'], [-878.0, -193.0, 1.6, '#5a8a3a'], [-875.5, -204.0, 1.8, '#4a7a30']]) bush(x, y, h, 1.3, c);
    tree('broad', -873.5, -207.5, 8.0, 0.8, '#5a8a3a', 0.6, 0.25); tree('fir', -887.0, -199.0, 9.5, 0.8, '#2e5a2a', 0.5, 0.25); }
}
