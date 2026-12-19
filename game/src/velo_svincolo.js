// Lo svincolo di via Angelo Velo verso la statale: il quartiere sul ripiano a est (1,25 m sotto via Velo e le rampe, vedi
// velo_ponte.js) e il recinto dell'acquedotto con la torre piezometrica (foto Street View 2025-04 svC/svC2, vista del
// 2023-09 dalla rampa; ortofoto z19 ovS/ovN/ovT). Nessun nome vero: cartelli generici, solo nomi di località.
//  A  casa gialla con le tende a righe verdi (367676038): corpo nord a due piani e sottotetto col timpano verso la stradina,
//     terrazzo e verandina sotto il telo bianco; corpo sud rialzato col portico a tre archi rosso-bruno, padiglione e
//     abbaino con la tenda; siepe di fotinie, cancello grigio a volute col sole, muretto crema col coppo in cotto
//  B  casa bianca a due piani (367673979): balcone lungo, metà ringhiera e metà parapetto in mattoni, scuri verdi, cinque
//     comignoli; muretto, recinzione grigia e arco del cancelletto su via Primo Maggio; palma e acero rosso a ovest
//  C  rimessa bassa fra A e B (367674600)
//  D  cabina dell'acquedotto (367672759): cemento grigio, griglie di aerazione, solaio sporgente con i funghi di
//     ventilazione, due comignoli, porte grigie, tubo del gas giallo
//  I  capannone basso dell'acquedotto (367671610) con il nastro di finestre alte e il torrino
//  T  torre piezometrica: dodici lame su un fusto con la canna scura, tratto chiuso a fasce di finestrelle, piattello
//  E  casa bianca col seminterrato (367671335): rampa al garage, portico d'ingresso a nord con la scala in cotto e l'olivo
//  F  villa a un piano col portico a colonne (367670098), grande olivo, massi, fico d'India, aceri rossi, siepi a nuvola;
//  G  autorimessa sul retro (367670279); H casa nascosta dalla vegetazione (367674259)
//  K  casa bianca con le lesene in mattoni e l'oculo (testata su via Martiri della Libertà), portico a due pilastri a
//     ovest col poggiolo; l'ala bassa col garage è l'edificio OSM 367674511 (la casa vera non c'è in OSM)
//  J  tettoie in lamiera ondulata (367675611); L casa bianca a tre piani con gli avvolgibili verdi (367674878)
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { groundY } from './underpass.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine, pipe, ac, surface, rail, framesOf, fromEnd, garage } from './casekit.js';
import { hedgeBox } from './hedges.js';
import { frame, fac, span, tube, done, wn_, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { VP, vpGround } from './velo_ponte.js';

export const SV_IDS = { SV_A: 367676038, SV_B: 367673979, SV_C: 367674600, SV_D: 367672759, SV_I: 367671610, SV_E: 367671335, SV_F: 367670098, SV_G: 367670279, SV_H: 367674259, SV_K: 367674511, SV_J: 367675611, SV_L: 367674878 };

// quota del lotto (il ripiano) e kit sollevato a quella quota: gli aiuti di casekit lavorano a quota 0
const gAt = (x, y) => vpGround(x, y) ?? groundY(x, -y) ?? 0;
function lifted(kit, dy) {
  if (Math.abs(dy) < 1e-3) return kit;
  const k = Object.create(kit), T = new THREE.Matrix4().makeTranslation(0, dy, 0);
  k.base = new THREE.Matrix4();
  k.add = function (mat, g, c, local) { const b = this.base; this.base = T.clone().multiply(b); kit.add.call(this, mat, g, c, local); this.base = b; };
  return k;
}
// lato del poligono (dati) rivolto verso la direzione dati (dx, dy), e facciata con x misurata dal suo primo vertice
const faceDir = (poly, dx, dy) => framesOf(poly).reduce((b, e) => (e.N[0] * dx - e.N[1] * dy > b.N[0] * dx - b.N[1] * dy ? e : b));
const face = (kit, e, fn) => { kit.base = e.M; fn(fromEnd(e, e.A), e.L, e); I(kit); };
// rettangolo orientato per i tetti, col colmo lungo (ux, uy) in dati
const obM = (cx, cy, L, W, ux, uy) => ({ cx, cz: -cy, L, W, ux, uz: -uy, M: new THREE.Matrix4().makeRotationY(Math.atan2(uy, ux)).setPosition(cx, 0, -cy) });
const cen = (P) => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
const at = (F, u, v, a = 0) => { const [x, y] = F.p(u, v); return new THREE.Matrix4().makeRotationY(F.ang + a).setPosition(x, 0, -y); };

// tenda da sole a righe (verde e crema) al filo z = 0 del muro: dal bordo alto y sporge di d scendendo di drop, mantovana smerlata
function awning(kit, x0, x1, y, d, drop, c1 = '#2f6e3e', c2 = '#efe9d0') {
  const n = Math.max(2, Math.round((x1 - x0) / 0.2)), w = (x1 - x0) / n, ang = Math.atan2(drop, d), L = Math.hypot(d, drop);
  for (let k = 0; k < n; k++) { const xc = x0 + (k + 0.5) * w, c = k % 2 ? c2 : c1;
    const g = new THREE.BoxGeometry(w, 0.02, L); g.rotateX(ang); geo(kit, 'matte', g, c, xc, y - drop / 2, d / 2 + 0.02);
    kit.box('matte', c, xc - w / 2, xc + w / 2, y - drop - 0.24, y - drop, d + 0.01, d + 0.025);
    const s = new THREE.CylinderGeometry(w / 2, w / 2, 0.015, 8, 1, false, 0, Math.PI); s.rotateX(Math.PI / 2); s.rotateZ(Math.PI); geo(kit, 'matte', s, c, xc, y - drop - 0.24, d + 0.018); }
  for (const x of [x0 + 0.05, x1 - 0.05]) tube(kit, [x, y - 0.05, 0.02], [x, y - drop, d], 0.015, '#8a8e90');
  kit.box('metal', '#8a8e90', x0, x1, y - 0.08, y, 0, 0.08);
}
// parete con gli archi (portico), nel piano locale x-y, spessa th verso z
function arcade(kit, x0, x1, y0, h, n, aw, spring, col, th, z0 = 0) {
  const sh = new THREE.Shape(); sh.moveTo(x0, y0 + h); sh.lineTo(x0, y0);
  const P = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const cx = x0 + (i + 0.5) * P; sh.lineTo(cx - aw / 2, y0); sh.lineTo(cx - aw / 2, spring); sh.absarc(cx, spring, aw / 2, Math.PI, 0, true); sh.lineTo(cx + aw / 2, y0); }
  sh.lineTo(x1, y0); sh.lineTo(x1, y0 + h); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, z0); kit.add('plaster', g, col);
}
// griglia di aerazione (cabine dell'acquedotto)
function louvre(kit, x, y, w, h, col = '#9a9c98') {
  kit.box('dark', '#2a2c2c', x - w / 2, x + w / 2, y, y + h, -0.02, 0.0);
  for (let yy = y + 0.06; yy < y + h - 0.02; yy += 0.09) kit.box('metal', col, x - w / 2, x + w / 2, yy, yy + 0.04, 0.0, 0.05);
  kit.box('metal', shade(col, 0.85), x - w / 2 - 0.04, x + w / 2 + 0.04, y - 0.04, y + h + 0.04, 0, 0.025);
}
// avvolgibile e finestra standard
const rw = (kit, x, y, w, h, col, closed = 0.5, o = {}) => wn_(kit, x, y, w, h, { frame: o.frame ?? '#f2f0ea', glass: '#2a3036', sill: o.sill ?? '#e2ded4', shut: { type: 'roller', col, closed }, guide: '#c8c4ba', mull: 1, ...o });
const wd = (kit, x, y, w, h, col, closed = false, o = {}) => wn_(kit, x, y, w, h, { frame: o.frame ?? '#f2f0ea', glass: '#2a3036', sill: o.sill ?? '#e2ded4', shut: { type: 'wood', col, closed }, mull: 1, ...o });

// ================================================================ A. casa gialla con le tende a righe
const YA = '#ecd692', YAd = '#dcc27a', PR = '#b5574a';
const FA = frame([-1358.6, 1.9], 0);            // u verso est, v verso nord
function casaA(kit0, bd) {
  const g = gAt(-1352, 3), kit = lifted(kit0, g);
  // corpo nord: due piani e sottotetto, timpani a est e ovest
  const RN = FA.R(0, 12.4, 0.1, 8.9), H1 = 6.3;
  extrude(kit, RN, -0.3, H1, 'plaster', YA);
  const rn = roof(kit, RN, H1, { eave: 0.75, pitch: 0.5, gable: true, col: '#5e5048', fascia: '#3e3a36', soffit: '#efe6c8', gutter: '#7a6a5a', wall: YA });
  // corpo sud rialzato (0,7 m) col portico ad archi e il padiglione
  const RS = FA.R(3.0, 12.4, -8.3, 0.1), HS = 4.4;
  extrude(kit, FA.R(3.0, 12.4, -5.9, 0.1), -0.3, HS, 'plaster', YA);
  const rs = roof(kit, RS, HS, { eave: 0.8, pitch: 0.42, col: '#5e5048', fascia: '#3e3a36', soffit: '#efe6c8', gutter: '#7a6a5a', wall: YA });
  const plinth = (t, L) => kit.box('matte', '#cdbf9a', ...span(t, -0.02, L + 0.02), -0.3, 0.7, 0, 0.05);
  // ovest (timpano sulla stradina): verandina col telo bianco al piano terra, terrazzo con due tende, due finestrelle con le tende in alto
  fac(kit, RN, 3, (t, L) => { plinth(t, L);
    for (const m of [2.4, 6.4]) { sdoor(kit, t(m), 0.7, 1.2, 2.3, '#6a4a30', { glazed: true, frame: '#f2f0ea' }); }
    kit.box('matte', '#efefe8', ...span(t, 0.3, L - 0.3), 3.15, 3.35, 0, 1.6); kit.box('matte', '#efefe8', ...span(t, 0.3, L - 0.3), 3.35, 4.2, 1.5, 1.62); // terrazzo con parapetto pieno
    for (const m of [2.4, 6.4]) { sdoor(kit, t(m), 3.35, 1.0, 2.2, '#6a4a30', { glazed: true, frame: '#f2f0ea', step: null }); const [a, b] = span(t, m - 0.75, m + 0.75); awning(kit, a, b, 5.75, 0.9, 1.0); }
    for (const m of [3.2, 5.6]) { wd(kit, t(m), 6.8, 0.7, 0.9, '#5a7a4a', false); const [a, b] = span(t, m - 0.5, m + 0.5); awning(kit, a, b, 7.9, 0.55, 0.6); }
    // telo bianco della verandina su montanti grigi
    { const [a, b] = span(t, 0.2, L - 0.2), g2 = new THREE.BoxGeometry(b - a, 0.03, 2.8); g2.rotateX(0.16); geo(kit, 'matte', g2, '#f4f2ea', (a + b) / 2, 2.75, 1.4);
      for (const x of [a + 0.1, b - 0.1]) kit.box('metal', '#8a8e90', x - 0.04, x + 0.04, 0.7, 2.6, 2.7, 2.78);
      kit.box('matte', '#f4f2ea', a, b, 2.25, 2.55, 2.78, 2.8); }
  });
  // nord (sulla siepe verso C): finestre con le tende
  fac(kit, RN, 2, (t, L) => { plinth(t, L);
    for (const m of [1.6, 4.4, 8.0, 10.8]) { rw(kit, t(m), 1.6, 1.0, 1.4, '#e6e0cc', 0.4); rw(kit, t(m), 4.3, 1.0, 1.4, '#e6e0cc', 0.6); }
    sdoor(kit, t(6.2), 0.7, 1.0, 2.2, '#6a4a30', { panels: true, frame: '#f2f0ea' }); ac(kit, t(9.4), 3.6);
    pipe(kit, t(0.15), 0, H1 - 0.2, '#7a6a5a'); pipe(kit, t(L - 0.15), 0, H1 - 0.2, '#7a6a5a'); });
  fac(kit, RN, 1, (t, L) => { plinth(t, L); for (const m of [2.0, 6.8]) { rw(kit, t(m), 1.6, 1.0, 1.4, '#e6e0cc', 0.5); rw(kit, t(m), 4.3, 1.0, 1.4, '#e6e0cc', 0.5); const [a, b] = span(t, m - 0.65, m + 0.65); awning(kit, a, b, 5.85, 0.8, 0.8); } wd(kit, t(4.4), 6.8, 0.7, 0.9, '#5a7a4a'); });
  // sopra il corpo sud: le finestre del primo piano verso sud
  fac(kit, RN, 0, (t) => { for (const m of [4.6, 8.4, 11.0]) { rw(kit, t(m), 4.6, 1.0, 1.3, '#e6e0cc', 0.6); const [a, b] = span(t, m - 0.65, m + 0.65); awning(kit, a, b, 6.05, 0.7, 0.7); } });
  // portico a tre archi sul fronte sud (rientrato di 2,4 m), pareti interne rosso-bruno, colonne gialle, scala in cotto
  { const R0 = FA.R(3.0, 12.4, -8.3, -5.9);
    fac(kit, R0, 0, (t, L) => { arcade(kit, t(0), t(L), 0.7, HS - 0.7, 3, 2.3, 2.85, YA, 0.45, -0.02); kit.box('matte', '#cdbf9a', ...span(t, 0, L), -0.3, 0.7, -0.02, 0.45);
      for (let i = 0; i < 3; i++) { const m = (i + 0.5) * L / 3, [a, b] = span(t, m - 1.25, m + 1.25); awning(kit, a, b, 3.75, 0.75, 0.85); }
      { const [a, b] = span(t, L - 2.6, L - 0.5); for (let k = 0; k < 4; k++) kit.box('matte', '#b8644a', a, b, -0.3, 0.7 - k * 0.17, 0.45 + k * 0.3, 0.75 + k * 0.3); } }); // gradini
    fac(kit, FA.R(3.0, 12.4, -5.9, 0.1), 0, (t, L) => { kit.box('plaster', PR, ...span(t, 0.05, L - 0.05), 0.7, HS - 0.3, 0, 0.02);
      sdoor(kit, t(2.4), 0.7, 1.2, 2.3, '#2e2a26', { glazed: true, frame: '#f2f0ea', step: null, z: 0.02 }); wd(kit, t(5.2), 1.5, 1.0, 1.4, '#2e2a26', false, { surround: { col: '#f2ead4' } }); sdoor(kit, t(7.9), 0.7, 1.1, 2.3, '#2e2a26', { glazed: true, frame: '#f2f0ea', step: null, z: 0.02 }); });
    kit.base = FA.M; kit.box('matte', '#c88a6a', 3.0, 12.4, 0.6, 0.7, -8.3, -5.9); I(kit); // pavimento in cotto
    for (const k of [1, 3]) fac(kit, FA.R(3.0, 12.4, -5.9, 0.1), k, (t, L) => { plinth(t, L); rw(kit, t(L / 2), 1.6, 1.0, 1.3, '#e6e0cc', 0.4); }); }
  // abbaino sul padiglione sud con la tenda
  { const [x, y] = FA.p(8.2, -6.6); kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    kit.box('plaster', YA, -1.1, 1.1, HS - 0.2, HS + 1.5, -0.8, 0.8); I(kit);
    roof(kit, FA.R(7.1, 9.3, -7.4, -5.8), HS + 1.5, { eave: 0.3, pitch: 0.55, col: '#5e5048', fascia: '#3e3a36', wall: YA });
    kit.base = at(FA, 8.2, -7.4, 0); wd(kit, 0, HS + 0.2, 1.1, 1.0, '#5a7a4a'); awning(kit, -0.75, 0.75, HS + 1.4, 0.6, 0.55); I(kit); }
  for (const [u, v, h] of [[1.2, 4.5, rn.top + 0.8], [8.4, 2.4, rn.top + 0.6], [10.5, -2.0, rs.top + 0.9]]) { const [x, y] = FA.p(u, v); chimney(kit, x, y, h - 2.5, h, { col: YA, style: 'cotto', cap: '#6a5a50', w: 0.55, d: 0.5 }); }
  { const [x, y] = FA.p(5.2, 4.4); antenna(kit, x, y, rn.top - 0.3, 2.0); kit.base = new THREE.Matrix4().setPosition(x + 1.6, rn.top - 0.6, -y); const d = new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16); d.rotateX(Math.PI / 2.4); geo(kit, 'metal', d, '#e8e8e4', 0, 0.4, 0.3); I(kit); } // parabola
  done(bd, rn.top + 1 + g, H1 + g);
}

// ================================================================ B. casa bianca col balcone lungo
const WB = '#efece2';
const FB = frame([-1360.1, 19.5], 0);
function casaB(kit0, bd) {
  const g = gAt(-1352, 26), kit = lifted(kit0, g), R = FB.R(0, 17.0, 0, 14.1), H = 6.2;
  extrude(kit, R, -0.3, H, 'plaster', WB);
  const r = roof(kit, R, H, { eave: 1.0, pitch: 0.36, col: '#6a564a', fascia: '#efece2', soffit: '#f2f0ea', gutter: '#8a8680', wall: WB });
  const base = (t, L) => { kit.box('matte', '#c8c4ba', ...span(t, -0.02, L + 0.02), -0.3, 0.35, 0, 0.05); kit.box('matte', '#e2ded4', ...span(t, -0.02, L + 0.02), 2.95, 3.1, 0, 0.06); };
  // nord su via Primo Maggio: balcone lungo al primo piano, metà ringhiera e metà parapetto in mattoni (b1_Bn, b2_Bne)
  fac(kit, R, 2, (t0, L) => { const t = (m) => t0(L - m); base(t, L);
    rw(kit, t(1.6), 0.9, 1.0, 1.4, '#2f6a4a', 0.55); sdoor(kit, t(4.3), 0.05, 1.0, 2.25, '#2f5a46', { glazed: true, frame: '#f2f0ea' }); rw(kit, t(6.6), 0.9, 1.0, 1.4, '#2f6a4a', 0.4); sdoor(kit, t(9.6), 0.05, 1.3, 2.3, '#2f5a46', { glazed: true, frame: '#f2f0ea' }); rw(kit, t(13.2), 0.9, 1.0, 1.4, '#e6e2d8', 0.6); rw(kit, t(15.4), 0.9, 1.0, 1.4, '#e6e2d8', 0.6);
    for (const m of [1.6, 4.3, 6.6]) rw(kit, t(m), 3.15, 1.0, 2.2, '#2f6a4a', 0.35, { sill: null });
    for (const m of [9.8, 12.6, 15.2]) rw(kit, t(m), 3.15, 1.2, 2.2, '#e6e2d8', 0.7, { sill: null });
    const [a, b] = span(t, 0.2, L - 0.2); kit.box('matte', '#e2ded4', a, b, 3.0, 3.15, 0, 1.15);
    const [m0, m1] = span(t, 0.2, 8.2), [n0, n1] = span(t, 8.2, L - 0.2);
    rail(kit, m0, m1, 3.15, 1.1, 1.0, '#3a3e40', 'bars');
    kit.box('brick', '#a8553e', n0, n1, 3.15, 4.15, 0.98, 1.15); kit.box('matte', '#d8d2c4', n0 - 0.03, n1 + 0.03, 4.15, 4.22, 0.95, 1.18);
    kit.box('plaster', WB, ...span(t, 8.05, 8.45), 0, H, 0, 0.12); // lesena fra i due appartamenti
    ac(kit, t(11.2), 5.1); pipe(kit, t(0.15), 0, H - 0.2, '#8a8680'); pipe(kit, t(L - 0.15), 0, H - 0.2, '#8a8680'); });
  fac(kit, R, 3, (t, L) => { base(t, L); for (const m of [3.0, 7.0, 11.0]) { rw(kit, t(m), 0.9, 1.0, 1.4, '#e6e2d8', 0.4, { grate: m === 7.0 ? '#3a3e40' : undefined }); rw(kit, t(m), 3.85, 1.0, 1.4, '#e6e2d8', 0.5); }
    kit.box('brick', '#a8553e', ...span(t, 9.6, 12.4), 3.1, 4.05, 0, 1.0); kit.box('matte', '#e2ded4', ...span(t, 9.6, 12.4), 3.0, 3.1, 0, 1.0); }); // balconcino d'angolo in mattoni (b3_Bw)
  fac(kit, R, 0, (t, L) => { base(t, L); for (const m of [2.0, 5.2, 9.0, 12.4, 15.2]) { rw(kit, t(m), 0.9, 1.0, 1.4, '#e6e2d8', 0.5); rw(kit, t(m), 3.85, 1.0, 1.4, '#e6e2d8', 0.6); } sdoor(kit, t(7.1), 0.05, 0.95, 2.2, '#5a4a3a', { panels: true }); });
  fac(kit, R, 1, (t, L) => { base(t, L); for (const m of [3.0, 7.0, 11.0]) { rw(kit, t(m), 0.9, 1.0, 1.4, '#2f6a4a', 0.5); rw(kit, t(m), 3.85, 1.0, 1.4, '#2f6a4a', 0.5); } });
  for (const u of [3.2, 5.6, 7.8, 10.4, 13.6]) { const [x, y] = FB.p(u, 9.0 + (u % 2) * 0.6); chimney(kit, x, y, r.top - 2.0, r.top + 1.0 + (u % 3) * 0.2, { col: '#e8e4da', style: u > 9 ? 'cotto' : 'hood', cap: '#6a564a', w: 0.5, d: 0.45 }); }
  { const [x, y] = FB.p(12.0, 7.0); antenna(kit, x, y, r.top - 0.5, 2.6); const [x2, y2] = FB.p(1.5, 10.5); antenna(kit, x2, y2, r.top - 1.2, 2.2); }
  done(bd, r.top + 1.2 + g, H + g);
}
// C. rimessa bassa col tetto piano e la basculante verso la stradina
function rimessaC(kit0, bd) {
  const g = gAt(-1357, 17), kit = lifted(kit0, g), H = 2.7;
  extrude(kit, bd.poly, -0.3, H, 'plaster', '#ebe7dc'); flatRoof(kit, bd.poly, H, { fascia: '#e2ded4', over: 0.15, th: 0.15, top: '#6e6a64' });
  face(kit, faceDir(bd.poly, -1, 0), (t, L) => { kit.box('matte', '#d2cec4', ...span(t, -0.02, L + 0.02), -0.3, 0.3, 0, 0.04); const [a, b] = span(t, 0.25, L - 0.25); garage(kit, a, b, 2.2, '#8a8e90', { windows: 0 }); });
  for (const [dx, dy] of [[0, 1], [1, 0]]) face(kit, faceDir(bd.poly, dx, dy), (t, L) => { kit.box('matte', '#d2cec4', ...span(t, -0.02, L + 0.02), -0.3, 0.3, 0, 0.04); wn_(kit, t(L / 2), 1.5, 0.8, 0.6, { shut: { type: 'none' }, grate: '#3a3e40', sill: '#d8d4ca' }); });
  done(bd, H + 0.3 + g, H + g);
}

// ================================================================ D, I, T. acquedotto
const CG = '#b6b8b2', CGl = '#c8cac4';
const FD = frame([-1420.3, 124.4], 0);
function cabinaD(kit0, bd) {
  const g = gAt(-1413.5, 128), kit = lifted(kit0, g), R = FD.R(0, 13.7, 0, 7.4), H = 4.3;
  extrude(kit, R, -0.3, H, 'concrete', CG);
  flatRoof(kit, R, H, { fascia: CGl, over: 0.45, th: 0.22, top: '#8e908a', fasciaH: 0.05, parapet: 0.0 });
  const band = (t, L) => { kit.box('concrete', '#a8aaa4', ...span(t, -0.02, L + 0.02), -0.3, 0.4, 0, 0.04); for (let x = 1.4; x < L - 0.6; x += 2.1) louvre(kit, t(x), 2.55, 1.1, 0.75); };
  fac(kit, R, 0, (t, L) => { band(t, L);
    sdoor(kit, t(8.4), 0.0, 1.9, 2.45, '#8e9496', { frame: '#7a8084', step: null }); kit.box('metal', '#7a8084', ...span(t, 8.38, 8.42), 0.0, 2.45, 0.03, 0.05);
    sdoor(kit, t(3.4), 0.0, 1.0, 2.2, '#8e9496', { frame: '#7a8084', step: null });
    // tubo del gas giallo: sale dal suolo e corre sotto il solaio
    kit.box('metal', '#e8c020', ...span(t, 6.3, 6.42), 0.1, H - 0.35, 0.12, 0.24); kit.box('metal', '#e8c020', ...span(t, 6.3, 11.6), H - 0.47, H - 0.35, 0.12, 0.24); kit.box('metal', '#e8c020', ...span(t, 6.0, 6.7), 0.9, 1.3, 0.1, 0.3);
    kit.box('matte', '#c8302a', ...span(t, 10.4, 10.9), 1.1, 1.65, 0, 0.18); kit.box('matte', '#f2d21e', ...span(t, 9.4, 9.8), 1.6, 1.95, 0, 0.02); // cassetta antincendio e cartello di pericolo
    kit.box('dark', '#1a1a1a', ...span(t, 9.55, 9.65), 1.7, 1.85, 0.02, 0.025); });
  for (const k of [1, 2, 3]) fac(kit, R, k, (t, L) => band(t, L));
  // funghi di ventilazione lungo i bordi del solaio e due comignoli
  for (let u = 0.6; u < 13.4; u += 1.1) for (const v of [0.3, 7.1]) { const [x, y] = FD.p(u, v), c = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8); c.translate(x, H + 0.37, -y); kit.add('metal', c, '#9a9c98'); const m = new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); m.translate(x, H + 0.52, -y); kit.add('metal', m, '#a8aaa6'); }
  for (const u of [6.0, 7.1]) { const [x, y] = FD.p(u, 4.6), c = new THREE.CylinderGeometry(0.28, 0.3, 1.8, 14); c.translate(x, H + 1.1, -y); kit.add('concrete', c, '#c2b8a8'); const cap = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14); cap.translate(x, H + 2.06, -y); kit.add('matte', cap, '#8a5a44'); }
  done(bd, H + 2.2 + g, H + g);
}
function capannoneI(kit0, bd) {
  const P = bd.poly, A = P[0], B = P[3], ang = Math.atan2(B[1] - A[1], B[0] - A[0]), F = frame(A, ang), Lu = Math.hypot(B[0] - A[0], B[1] - A[1]), Lv = Math.hypot(P[1][0] - A[0], P[1][1] - A[1]);
  const vs = F.uv(...P[1])[1] > 0 ? 1 : -1, R = vs > 0 ? F.R(0, Lu, 0, Lv) : F.R(0, Lu, -Lv, 0);
  const [cx, cy] = cen(P), g = gAt(cx, cy), kit = lifted(kit0, g), H = 3.8;
  extrude(kit, R, -0.3, H, 'concrete', CG); flatRoof(kit, R, H, { fascia: CGl, over: 0.6, th: 0.22, top: '#8e908a', fasciaH: 0.05, parapet: 0 });
  for (let k = 0; k < 4; k++) fac(kit, R, k, (t, L) => { kit.box('concrete', '#a8aaa4', ...span(t, -0.02, L + 0.02), -0.3, 0.4, 0, 0.04);
    const n = Math.floor((L - 1.0) / 1.25); for (let i = 0; i < n; i++) { const x = t(0.9 + i * 1.25 + 0.5); wn_(kit, x, 2.45, 1.0, 0.8, { frame: '#d8dad6', glass: '#3a464c', shut: { type: 'none' }, sill: '#c8cac4', mull: 1 }); }
    if (k === 0) { sdoor(kit, t(2.2), 0, 1.8, 2.3, '#8e9496', { frame: '#7a8084', step: null }); louvre(kit, t(5.0), 0.8, 1.0, 0.8); } });
  // torrino in testata
  { const Rt = vs > 0 ? F.R(Lu - 3.2, Lu - 0.4, 0.4, 3.2) : F.R(Lu - 3.2, Lu - 0.4, -3.2, -0.4); extrude(kit, Rt, H, H + 2.8, 'concrete', CGl); flatRoof(kit, Rt, H + 2.8, { fascia: CGl, over: 0.3, th: 0.18, top: '#8e908a', parapet: 0 });
    fac(kit, Rt, 0, (t, L) => louvre(kit, t(L / 2), H + 1.0, 1.4, 1.0)); fac(kit, Rt, 2, (t, L) => louvre(kit, t(L / 2), H + 1.0, 1.4, 1.0)); }
  done(bd, H + 3.0 + g, H + g);
}
export function torre(o) {
  const { kit: kit0, col } = o, x = -1451, y = 187, g = groundY(x, -y), kit = lifted(kit0, g), Rr = 4.3, NC = 12, C = '#c4cec8', Cd = '#b2bcb6';
  const ring = (h, th = 0.42) => { for (let k = 0; k < NC; k++) { const a0 = (k / NC) * Math.PI * 2, a1 = ((k + 1) / NC) * Math.PI * 2; tube(kit, [x + Rr * Math.cos(a0), h, -(y + Rr * Math.sin(a0))], [x + Rr * Math.cos(a1), h, -(y + Rr * Math.sin(a1))], th / 2, C); } };
  kit.add('brick', new THREE.CylinderGeometry(Rr + 0.7, Rr + 0.8, 0.5, 32).translate(x, 0.25, -y), '#a04a3a'); // zoccolo rosso
  kit.add('concrete', new THREE.CylinderGeometry(Rr + 0.45, Rr + 0.45, 0.35, 32).translate(x, 0.6, -y), Cd);
  // dodici lame dal suolo al piattello
  for (let k = 0; k < NC; k++) { const a = (k / NC) * Math.PI * 2, px = x + (Rr - 0.35) * Math.cos(a), py = y + (Rr - 0.35) * Math.sin(a);
    kit.base = new THREE.Matrix4().makeRotationY(-a).setPosition(px, 0, -py); kit.box('concrete', C, -0.4, 0.4, 0.6, 36.2, -0.17, 0.17); I(kit);
    col.addPolygon(boxPolyRot(px, -py, 0.4, 0.2, -a), 36); }
  for (const h of [4.6, 8.9, 13.2, 17.2, 31.2, 34.0, 36.0]) ring(h);
  // canna centrale scura (condotte e scala)
  kit.add('dark', new THREE.CylinderGeometry(1.3, 1.3, 36, 16).translate(x, 18, -y), '#3e4648'); col.addPolygon(boxPolyRot(x, -y, 1.3, 1.3, 0), 36);
  // tratto chiuso con le fasce di finestrelle in alto e in basso
  kit.add('concrete', new THREE.CylinderGeometry(Rr, Rr, 13.2, 36, 1, true).translate(x, 17.4 + 6.6, -y), Cd);
  kit.add('concrete', new THREE.CylinderGeometry(Rr - 0.05, Rr - 0.05, 13.2, 36, 1, true).translate(x, 17.4 + 6.6, -y), Cd);
  for (const h of [18.2, 29.4]) { kit.add('dark', new THREE.CylinderGeometry(Rr + 0.02, Rr + 0.02, 0.7, 36, 1, true).translate(x, h, -y), '#2e3436');
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; kit.base = new THREE.Matrix4().makeRotationY(-a).setPosition(x + (Rr + 0.04) * Math.cos(a), 0, -(y + (Rr + 0.04) * Math.sin(a))); kit.box('concrete', C, -0.09, 0.09, h - 0.36, h + 0.36, -0.03, 0.03); I(kit); } }
  // piattello: sottocoppa a tronco di cono, bordo col fregio, copertura bassa, lanterna
  kit.add('concrete', new THREE.CylinderGeometry(8.7, Rr + 0.2, 2.6, 48).translate(x, 36.2 + 1.3, -y), '#c9d2cc');
  kit.add('concrete', new THREE.CylinderGeometry(8.85, 8.85, 1.1, 48).translate(x, 38.8 + 0.55, -y), '#d4dcd6');
  for (let k = 0; k < 64; k++) { const a = (k / 64) * Math.PI * 2; kit.base = new THREE.Matrix4().makeRotationY(-a + Math.PI / 4).setPosition(x + 8.88 * Math.cos(a), 39.35, -(y + 8.88 * Math.sin(a))); kit.box('metal', '#6e8a9a', -0.22, 0.22, -0.22, 0.22, -0.03, 0.03); I(kit); }
  kit.add('concrete', new THREE.CylinderGeometry(3.2, 8.85, 0.9, 48).translate(x, 39.9 + 0.45, -y), '#cdd6d0');
  kit.add('concrete', new THREE.CylinderGeometry(1.2, 1.2, 1.1, 16).translate(x, 40.8 + 0.55, -y), '#d4dcd6');
  kit.add('metal', new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6).translate(x, 43.2, -y), '#7a7e82');
}

// ================================================================ E. casa bianca col seminterrato e la rampa al garage
const FE = frame([-1393.3, 83.2], 0);
function casaE(kit0, bd) {
  const g = gAt(-1386, 90), kit = lifted(kit0, g), W = '#f0eee6', RB = '#5e4a3e';
  const RW = FE.R(0, 8.6, 0, 12.9), RE = FE.R(8.6, 14.6, 0, 12.9), H1 = 4.2, H2 = 6.9; // ovest: piano rialzato; est: due piani
  extrude(kit, RW, -0.3, H1, 'plaster', W); extrude(kit, RE, -0.3, H2, 'plaster', W);
  const r1 = roof(kit, RW, H1, { ob: obM(-1389.0, 89.65, 8.6, 12.9, 1, 0), gable: true, eave: 0.9, pitch: 0.42, col: '#4e4844', fascia: '#3a3634', soffit: '#f2f0ea', gutter: '#4a4644', wall: W });
  const r2 = roof(kit, RE, H2, { eave: 0.9, pitch: 0.42, col: '#4e4844', fascia: '#3a3634', soffit: '#f2f0ea', gutter: '#4a4644', wall: W });
  const base = (t, L) => { kit.box('matte', '#d8d4ca', ...span(t, -0.02, L + 0.02), -0.3, 1.15, 0, 0.04); kit.box('matte', '#c8c4ba', ...span(t, -0.02, L + 0.02), 1.15, 1.25, 0, 0.07); };
  // nord su via Cavalieri d'Italia: portico rientrato con la porta di legno, scala in cotto (e2_En)
  fac(kit, RW, 2, (t, L) => { base(t, L); rw(kit, t(1.6), 2.1, 1.1, 1.4, '#7a5a40', 0.55);
    kit.box('dark', '#3a2a20', ...span(t, 3.2, 6.2), 1.25, 3.9, 0.005, 0.02); sdoor(kit, t(4.7), 1.25, 1.2, 2.3, '#6a4428', { panels: true, frame: '#5a3a22', z: 0.02, step: null });
    for (const m of [3.2, 6.2]) kit.box('plaster', W, ...span(t, m - 0.18, m + 0.18), 1.25, 3.9, 0, 0.3);
    for (let k = 0; k < 6; k++) kit.box('matte', '#b8644a', ...span(t, 3.6, 5.8), 0.1 + k * 0.19, 0.3 + k * 0.19, 0.3 + (5 - k) * 0.33, 0.62 + (5 - k) * 0.33); // scala
    rw(kit, t(7.6), 2.1, 0.9, 1.4, '#7a5a40', 0.5); wn_(kit, t(1.6), 0.3, 0.9, 0.5, { shut: { type: 'none' }, grate: '#3a3e40', sill: '#c8c4ba' }); });
  fac(kit, RE, 2, (t, L) => { base(t, L); rw(kit, t(2.0), 2.1, 1.1, 1.4, '#7a5a40', 0.6); rw(kit, t(2.0), 4.7, 1.1, 1.4, '#7a5a40', 0.7); rw(kit, t(4.6), 4.7, 0.8, 1.2, '#7a5a40', 0.5); });
  // ovest (timpano basso sulla stradina) con la tettoia di lamiera
  fac(kit, RW, 3, (t, L) => { base(t, L); rw(kit, t(4.2), 2.1, 1.1, 1.4, '#7a5a40', 0.5); rw(kit, t(L / 2), 4.7, 0.8, 1.0, '#7a5a40', 0.4); wn_(kit, t(6.5), 0.3, 1.0, 0.6, { shut: { type: 'none' }, grate: '#3a3e40', sill: '#c8c4ba' });
    { const [a, b] = span(t, 0.4, 9.5), g2 = new THREE.BoxGeometry(b - a, 0.04, 3.0); g2.rotateX(0.1); geo(kit, 'metal', g2, '#a8aca8', (a + b) / 2, 2.3, 1.5); for (const x of [a + 0.1, (a + b) / 2, b - 0.1]) kit.box('metal', '#6a6e70', x - 0.04, x + 0.04, 0, 2.2, 2.9, 2.98); } });
  // sud: il garage del seminterrato in fondo alla rampa (e1_Esw)
  fac(kit, RW, 0, (t, L) => { base(t, L); rw(kit, t(2.2), 2.1, 1.1, 1.4, '#7a5a40', 0.5); rw(kit, t(6.0), 2.1, 1.1, 1.4, '#7a5a40', 0.5); kit.box('metal', '#3a3e40', ...span(t, 4.0, 6.6), -0.3, 1.05, 0.045, 0.07); });
  fac(kit, RE, 0, (t, L) => { base(t, L); rw(kit, t(1.6), 2.1, 1.0, 1.4, '#7a5a40', 0.4); rw(kit, t(1.6), 4.7, 1.0, 1.4, '#7a5a40', 0.6); rw(kit, t(4.3), 4.7, 1.0, 1.4, '#7a5a40', 0.6); });
  fac(kit, RE, 1, (t, L) => { base(t, L); for (const m of [3.0, 9.6]) { rw(kit, t(m), 2.1, 1.0, 1.4, '#7a5a40', 0.5); rw(kit, t(m), 4.7, 1.0, 1.4, '#7a5a40', 0.5); } });
  { const [x, y] = FE.p(11.6, 6.0); chimney(kit, x, y, r2.top - 1.5, r2.top + 1.2, { col: '#e8e4da', style: 'hood', cap: '#5a5a58', w: 0.5, d: 0.5 }); antenna(kit, x - 1.5, y + 1, r2.top - 0.4, 2.4); }
  void r1; done(bd, r2.top + 1 + g, H2 + g);
}
// ================================================================ F. villa col portico e l'olivo; G. autorimessa; H. casa nella vegetazione
const FF = frame([-1368.4, 84.6], 0);
function villaF(kit0, bd) {
  const g = gAt(-1360, 92), kit = lifted(kit0, g), W = '#f2efe6', H = 4.0, RB = '#4e4642';
  extrude(kit, bd.poly, -0.3, H, 'plaster', W);
  const RM = FF.R(0, 15.9, 0, 14.9), r = roof(kit, RM, H, { eave: 1.1, pitch: 0.4, col: RB, fascia: '#3e3834', soffit: '#f2efe6', gutter: '#4a4442', wall: W, rafters: '#6a4a34' });
  // timpano trasversale sull'ala est (f1_Fn)
  roof(kit, FF.R(11.2, 15.9, 6.0, 15.6), H + 0.4, { eave: 0.6, pitch: 0.75, gable: true, col: RB, fascia: '#3e3834', wall: W });
  const base = (t, L) => kit.box('matte', '#d4cfc4', ...span(t, -0.02, L + 0.02), -0.3, 0.75, 0, 0.05);
  // nord: portico a colonne bianche fra le due ali, finestre con gli avvolgibili bruni
  fac(kit, FF.R(0, 15.9, 0, 14.9), 2, (t, L) => { base(t, L);
    for (const m of [1.6, 3.8]) rw(kit, t(m), 1.45, 1.0, 1.4, '#6a5444', 0.4);
    sdoor(kit, t(6.8), 0.75, 1.6, 2.3, '#3a2e28', { glazed: true, frame: '#e8e4da', step: null }); rw(kit, t(9.2), 1.45, 1.2, 1.4, '#6a5444', 0.2);
    for (const m of [5.0, 7.7, 10.4]) { kit.box('plaster', '#f6f4ee', ...span(t, m - 0.16, m + 0.16), 0.75, H, 1.6, 1.92); kit.box('matte', '#dcd8ce', ...span(t, m - 0.22, m + 0.22), H - 0.18, H, 1.54, 1.98); }
    kit.box('matte', '#c88a6a', ...span(t, 4.6, 10.8), 0.62, 0.75, 0, 2.1); kit.box('plaster', W, ...span(t, 4.6, 10.8), H - 0.35, H, 0, 2.0);
    for (let k = 0; k < 4; k++) kit.box('matte', '#b8644a', ...span(t, 6.0, 7.6), 0.0, 0.62 - k * 0.15, 2.1 + k * 0.32, 2.42 + k * 0.32); // scala
    rw(kit, t(13.6), 1.45, 1.2, 1.3, '#6a5444', 0.5); lamp(t(6.0)); lamp(t(7.6)); });
  function lamp(x) { kit.box('dark', '#2a2a2a', x - 0.08, x + 0.08, 2.4, 2.75, 0, 0.12); kit.box('glass', '#f2ead0', x - 0.06, x + 0.06, 2.45, 2.7, 0.12, 0.14); }
  for (const k of [0, 1, 3]) fac(kit, FF.R(0, 15.9, 0, 14.9), k, (t, L) => { base(t, L); for (let m = 2.0; m < L - 1; m += 3.4) rw(kit, t(m), 1.45, 1.0, 1.3, '#6a5444', 0.5); });
  for (const [u, v] of [[8.6, 8.4], [9.4, 8.4]]) { const [x, y] = FF.p(u, v); chimney(kit, x, y, r.top - 1.6, r.top + 2.2, { col: '#d8c8a8', style: 'slab', cap: '#9a5a40', w: 0.55, d: 0.55 }); }
  { const [x, y] = FF.p(4.0, 9.0); antenna(kit, x, y, r.top - 0.5, 2.2); }
  done(bd, r.top + 1 + g, H + g);
}
function garageG(kit0, bd) {
  const g = gAt(-1370, 84), kit = lifted(kit0, g), H = 2.8;
  extrude(kit, bd.poly, -0.3, H, 'plaster', '#f2f0ea'); flatRoof(kit, bd.poly, H, { fascia: '#e6e2d8', over: 0.2, th: 0.15, top: '#7a7670' });
  face(kit, faceDir(bd.poly, 0, -1), (t, L) => { kit.box('matte', '#d8d4ca', ...span(t, -0.02, L + 0.02), -0.3, 0.3, 0, 0.04); const [a, b] = span(t, 0.55, L - 0.55); garage(kit, a, b, 2.3, '#e8e6e0', { windows: 3 }); lampW_(kit, t(0.3), 2.4); });
  done(bd, H + 0.3 + g, H + g);
}
const lampW_ = (kit, x, y) => { kit.box('dark', '#2a2a2a', x - 0.08, x + 0.08, y, y + 0.28, 0, 0.12); kit.box('glass', '#f2ead0', x - 0.06, x + 0.06, y + 0.04, y + 0.24, 0.12, 0.14); };
function casaH(kit0, bd) {
  const g = gAt(-1369, 130), kit = lifted(kit0, g), H = 5.8, W = '#ebe4d2';
  extrude(kit, bd.poly, -0.3, H, 'plaster', W);
  const r = roof(kit, bd.poly, H, { eave: 0.7, pitch: 0.4, col: '#7a5444', fascia: '#e8e2d2', wall: W });
  for (const e of framesOf(bd.poly)) face(kit, e, (t, L) => { kit.box('matte', '#cfc8b6', ...span(t, 0, L), -0.3, 0.5, 0, 0.04); for (let m = 1.8; m < L - 1; m += 3.2) { rw(kit, t(m), 0.9, 1.0, 1.3, '#8a6a4a', 0.6); rw(kit, t(m), 3.6, 1.0, 1.3, '#8a6a4a', 0.6); } });
  done(bd, r.top + 0.6 + g, H + g);
}

// ================================================================ K. casa con le lesene in mattoni; J. tettoie; L. casa bianca a tre piani
const FK = frame([-1357.6, -38.9], 0);
const RKM = FK.R(0, 12.0, 0, 13.9);              // corpo principale (u verso est, v verso nord fino alla testata su via Martiri)
function casaK(kit0, bd) {
  const g = gAt(-1352, -32), kit = lifted(kit0, g), W = '#f0eee8', BR = '#b0603e', H = 6.4;
  extrude(kit, RKM, -0.3, H, 'plaster', W);
  const r = roof(kit, FK.R(-2.3, 12.0, 0, 13.9), H, { eave: 0.6, pitch: 0.5, gable: true, ob: obM(-1357.6 + 4.85, -38.9 + 6.95, 13.9, 14.3, 0, 1), col: '#9a5038', fascia: '#5a4030', soffit: '#6a4a34', gutter: '#8a6a52', wall: W, rafters: '#6a4a34' });
  // lesene d'angolo in mattoni
  for (const [u, v] of [[0, 0], [12.0, 0], [0, 13.9], [12.0, 13.9]]) { kit.base = at(FK, u, v); kit.box('brick', BR, -0.32, 0.32, -0.3, H, -0.32, 0.32); I(kit); }
  // testata nord su via Martiri della Libertà: oculo nel timpano, due finestre per piano con gli scuri di legno (a2_Kn)
  fac(kit, RKM, 2, (t, L) => { kit.box('matte', '#d4d0c6', ...span(t, 0, L), -0.3, 0.4, 0, 0.04);
    for (const m of [3.6, 8.4]) { wd(kit, t(m), 0.95, 1.0, 1.45, '#7a4a2e', false); wd(kit, t(m), 3.95, 1.0, 1.45, '#7a4a2e', true); }
    { const c = new THREE.TorusGeometry(0.42, 0.08, 8, 24); geo(kit, 'matte', c, '#e6e2d8', t(L / 2), 7.6, 0.03); const gl = new THREE.CircleGeometry(0.38, 20); geo(kit, 'glass', gl, '#2a3036', t(L / 2), 7.6, 0.01); }
    for (const m of [2.0, 5.0, 8.0, 11.0]) kit.box('metal', '#2a2a2a', ...span(t, m - 0.4, m + 0.4), -0.29, -0.27, 0.05, 0.6); }); // grate di bocca di lupo sul marciapiede
  // ovest: portico a due pilastri in mattoni fino alla gronda, poggiolo al primo piano (k2_Knw)
  fac(kit, RKM, 3, (t, L) => { kit.box('matte', '#d4d0c6', ...span(t, 0, L), -0.3, 0.4, 0, 0.04);
    sdoor(kit, t(5.4), 0.05, 1.0, 2.3, '#6a3e24', { panels: true, frame: '#5a3a22' }); wd(kit, t(2.4), 0.95, 1.0, 1.45, '#7a4a2e', false); wd(kit, t(11.6), 0.95, 1.0, 1.45, '#7a4a2e', false); wd(kit, t(8.4), 0.95, 1.0, 1.45, '#7a4a2e', false);
    for (const m of [2.4, 11.6]) wd(kit, t(m), 3.95, 1.0, 1.45, '#7a4a2e', true);
    sdoor(kit, t(6.2), 3.3, 1.0, 2.25, '#6a3e24', { glazed: true, frame: '#5a3a22', step: null }); sdoor(kit, t(8.4), 3.3, 1.0, 2.25, '#6a3e24', { glazed: true, frame: '#5a3a22', step: null });
    kit.box('matte', '#e2ded4', ...span(t, 4.6, 9.8), 3.12, 3.3, 0, 1.3); rail(kit, ...span(t, 4.7, 9.7), 3.3, 1.25, 1.0, '#2a2c2e', 'bars');
    for (const m of [4.2, 10.2]) { kit.box('brick', BR, ...span(t, m - 0.35, m + 0.35), -0.3, H + 0.1, 1.95, 2.65); } // pilastri del portico
    kit.box('matte', '#c8beb0', ...span(t, 3.6, 10.8), 0.0, 0.1, 0, 2.7); lampW(t(4.9), 2.5); });
  function lampW(x, y) { kit.box('dark', '#2a2a2a', x - 0.09, x + 0.09, y, y + 0.3, 0, 0.14); kit.box('glass', '#f2ead0', x - 0.07, x + 0.07, y + 0.04, y + 0.26, 0.14, 0.16); }
  fac(kit, RKM, 1, (t, L) => { kit.box('matte', '#d4d0c6', ...span(t, 0, L), -0.3, 0.4, 0, 0.04); for (const m of [3.0, 7.2, 11.4]) { wd(kit, t(m), 0.95, 1.0, 1.45, '#7a4a2e', m === 7.2); wd(kit, t(m), 3.95, 1.0, 1.45, '#7a4a2e', true); } });
  { const [x, y] = FK.p(3.0, 12.4); chimney(kit, x, y, r.top - 1.6, r.top + 0.9, { col: '#e8e4da', style: 'cotto', cap: '#9a5038', w: 0.55, d: 0.5 }); const [x2, y2] = FK.p(9.6, 3.0); antenna(kit, x2, y2, r.top - 0.6, 2.4); }
  // ala bassa a sud col garage (OSM 367674511)
  { const P = bd.poly, H2 = 3.0; extrude(kit, P, -0.3, H2, 'plaster', W); const r2 = roof(kit, P, H2, { eave: 0.5, pitch: 0.4, col: '#a85a40', fascia: '#5a4030', wall: W });
    fac(kit, [[-1358.3, -45.2], [-1348.2, -45.0], [-1348.2, -38.9], [-1358.4, -38.9]], 3, (t, L) => { kit.box('matte', '#d8d6d0', ...span(t, 2.0, 5.0), 0.02, 2.3, 0, 0.03); for (let yy = 0.3; yy < 2.25; yy += 0.12) kit.box('matte', '#c4c2bc', ...span(t, 2.05, 4.95), yy - 0.01, yy + 0.01, 0.03, 0.04); });
    void r2; }
  done(bd, r.top + 1 + g, H + g);
}
function tettoieJ(kit0, bd) {
  const [cx, cy] = cen(bd.poly), g = gAt(cx, cy), kit = lifted(kit0, g), H = 2.5;
  // muro di fondo, pilastrini di ferro sul davanti, lamiera ondulata inclinata
  const xs = bd.poly.map((p) => p[0]), ys = bd.poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  kit.box('plaster', '#d8d2c4', x0, x1, -0.3, H, -(y0 + 0.25), -y0);
  for (let x = x0 + 0.1; x <= x1; x += 2.9) kit.box('metal', '#5a5c5c', x - 0.05, x + 0.05, -0.3, H + 0.2, -(y1 - 0.1), -(y1 - 0.2));
  for (let x = x0; x < x1 - 0.01; x += 0.19) { const g2 = new THREE.BoxGeometry(0.1, 0.03, y1 - y0 + 0.6); g2.rotateX(-0.08); geo(kit, 'metal', g2, (Math.round(x * 5) % 2) ? '#8a8478' : '#9a9488', x + 0.05, H + 0.18 + ((Math.round(x / 0.19) % 2) ? 0.02 : 0), -(y0 + y1) / 2); }
  done(bd, H + 0.6 + g, H + g);
}
const FL = frame([-1334.9, -67.9], 0);
function casaL(kit0, bd) {
  const g = gAt(-1329, -58), kit = lifted(kit0, g), W = '#f4f4f0', GR = '#7ac49a', H = 9.0, R = [[-1335.1, -67.9], [-1323.4, -67.7], [-1323.7, -49.2], [-1335.3, -49.4]];
  extrude(kit, R, -0.3, H, 'plaster', W);
  const r = roof(kit, R, H, { eave: 0.55, pitch: 0.36, gable: true, col: '#7a4a3a', fascia: '#e8e8e2', soffit: '#f4f4f0', gutter: '#9a9a96', wall: W });
  const base = (t, L) => kit.box('matte', '#c8c8c2', ...span(t, -0.02, L + 0.02), -0.3, 0.45, 0, 0.05);
  // sud: timpano, porta d'ingresso vetrata, poggiolo al secondo piano, avvolgibili verdi (l1_Ls)
  fac(kit, R, 0, (t, L) => { base(t, L);
    sdoor(kit, t(4.2), 0.05, 1.1, 2.35, '#2a2e30', { glazed: true, frame: '#3a3e40' }); rw(kit, t(1.8), 0.9, 1.0, 1.4, GR, 0.8); rw(kit, t(7.4), 0.9, 1.1, 1.4, '#ececE6', 0.1); rw(kit, t(9.8), 0.9, 1.0, 1.4, '#ececE6', 0.1);
    for (const m of [1.8, 9.8]) rw(kit, t(m), 3.9, 1.1, 1.45, GR, 0.9);
    sdoor(kit, t(5.8), 3.55, 1.0, 2.2, '#2a2e30', { glazed: true, frame: '#3a3e40', step: null });
    kit.box('matte', '#e8e8e2', ...span(t, 4.6, 7.0), 3.4, 3.55, 0, 1.0); rail(kit, ...span(t, 4.65, 6.95), 3.55, 0.95, 1.0, '#2a2c2e', 'bars');
    for (const m of [2.2, 5.8, 9.4]) wn_(kit, t(m), 6.9, 1.0, 1.2, { frame: '#f2f0ea', glass: '#2a3036', sill: '#e2ded4', shut: { type: 'none' }, mull: 1 });
    kit.box('matte', '#d8d8d2', ...span(t, 3.4, 5.0), 2.5, 2.6, 0, 0.9); });
  for (const k of [1, 2, 3]) fac(kit, R, k, (t, L) => { base(t, L); for (let m = 2.2; m < L - 1; m += 3.6) for (const y of [0.9, 3.9, 6.9]) rw(kit, t(m), y, 1.0, 1.4, GR, 0.6); });
  { const [x, y] = FL.p(4.0, 12.0); chimney(kit, x, y, r.top - 1.5, r.top + 0.8, { col: '#ececE6', style: 'slab', cap: '#9a9a96', w: 0.5, d: 0.5 }); }
  done(bd, r.top + 1 + g, H + g);
}

export const SV_CUSTOM = {
  [SV_IDS.SV_A]: casaA, [SV_IDS.SV_B]: casaB, [SV_IDS.SV_C]: rimessaC, [SV_IDS.SV_D]: cabinaD, [SV_IDS.SV_I]: capannoneI,
  [SV_IDS.SV_E]: casaE, [SV_IDS.SV_F]: villaF, [SV_IDS.SV_G]: garageG, [SV_IDS.SV_H]: casaH,
  [SV_IDS.SV_K]: casaK, [SV_IDS.SV_J]: tettoieJ, [SV_IDS.SV_L]: casaL,
};

// ================================================================ lotti: giardini, recinzioni, recinto dell'acquedotto, cuspide, vegetazione
const TEXC = new Map();
function textTex(key, w, h, draw) {
  if (TEXC.has(key)) return TEXC.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEXC.set(key, t); return t;
}
export function svincoloLot(o) {
  const { kit: kit0, col, scene } = o, map = o.world?.map, rnd = (() => { let s = 7741; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const G = (x, y) => groundY(x, -y);
  const kAt = (x, y) => lifted(kit0, G(x, y));
  const tree = (sp, x, y, H, w, c, light = 0.6, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid) col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const surf = (P, kind, lift = 0.05) => { const [cx, cy] = cen(P); return surface(o, P, kind, G(cx, cy) + lift); };
  const hedge = (A, B, h, d, kind) => hedgeLine(kAt(...A), col, A, B, h, d, kind);
  const fenceL = (pts, style, opt) => fence(kAt(...pts[0]), col, pts, style, opt);
  const roads = (map?.roads || []);
  const dSeg = (x, y, P) => { let b = 1e9, bp = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], dx = c[0] - a[0], dy = c[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), px = a[0] + dx * u, py = a[1] + dy * u, d = Math.hypot(x - px, y - py); if (d < b) { b = d; bp = [px, py]; } } return [b, bp]; };
  // la stradina del quartiere (residenziale senza nome, da via Cavalieri d'Italia a via Martiri della Libertà): le recinzioni di A e B la seguono
  const near = (r, x, y, d) => r.pts.some((q) => Math.hypot(q[0] - x, q[1] - y) < d);
  const R118 = roads.filter((r) => r.t === 'residential' && !r.name && (near(r, -1362.8, -14.9, 2) || near(r, -1410.3, 99.1, 2)) && near(r, -1379.5, 22.5, 3)).map((r) => r.pts);
  const P118 = R118.length ? R118 : [[[-1410.3, 99.1], [-1398.3, 68.6], [-1386.9, 41.1], [-1376.8, 15.7], [-1368.9, -3.2], [-1362.8, -14.9]]];
  const x118 = (y) => { let best = null; for (const r of P118) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (best == null || x < best) best = x; } } return best; };
  const fx = (y) => (x118(y) ?? -1371) + 3.3; // filo delle recinzioni a est della stradina
  const along = (y0, y1, st = 2) => { const P = []; for (let y = y0; y < y1 - 1e-6; y += st) P.push([fx(y), y]); P.push([fx(y1), y1]); return P; };

  // ---------------------------------------------------------------- A: fotinie lungo la stradina, cancello grigio a volute, muretto crema su via Martiri
  { // siepe di fotinie dietro la rete (a1_Apat, p2_A): rossa in cima, verde sotto
    // il cancello sta fra due tratti di siepe (a1_Apat verso nord, a1_Aw verso est)
    for (const [y0, y1] of [[-10.5, 3.4], [7.4, 14.0]]) fenceL(along(y0, y1, 2.5), 'mesh3d', { h: 1.2, kerb: { h: 0.25, col: '#c8c4ba' }, col: '#8a9094' });
    for (let y = -9.8; y < 13.6; y += 1.0) if (y < 3.0 || y > 7.8) bush(fx(y) + 0.75, y, 2.3 + rnd() * 0.4, 1.0, rnd() < 0.7 ? '#b8423a' : '#6a8a3a', 0.6);
    // cancello scorrevole grigio coi riccioli e il sole (a1_Aw)
    { const A = [fx(3.4), 3.4], B = [fx(7.4), 7.4], k = kAt(...A); gate(k, col, A, B, 'sliding', { h: 1.5, col: '#7e8488' });
      const a = Math.atan2(B[1] - A[1], B[0] - A[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]); k.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      for (const s of [-1, 1]) { for (let r = 0; r < 8; r++) { const an = r * Math.PI / 8; k.box('metal', '#a8aeb2', L / 2 - 0.2 * Math.cos(an), L / 2 + 0.2 * Math.cos(an), 0.55 - 0.2 * Math.sin(an), 0.55 + 0.2 * Math.sin(an), s * 0.02, s * 0.03); }
        const c = new THREE.TorusGeometry(0.12, 0.012, 4, 12, Math.PI * 1.5); geo(k, 'metal', c, '#a8aeb2', L * 0.3, 1.3, s * 0.03); geo(k, 'metal', c.clone(), '#a8aeb2', L * 0.7, 1.3, s * 0.03); }
      I(k); pier(kAt(...A), col, A[0], A[1], a, { w: 0.4, h: 1.6, col: '#d8d0b8' }); pier(kAt(...B), col, B[0], B[1], a, { w: 0.4, h: 1.6, col: '#d8d0b8', box: true }); }
    // pergola sul cortile lastricato a ovest (ortofoto) e il cortile
    surf([[fx(3.4) + 0.2, 3.4], [-1360.0, 3.4], [-1360.0, 13.6], [fx(13.6) + 1.2, 13.6]], 'pavers');
    { const k = kAt(-1367, 12), x0 = fx(10.2) + 1.2, x1 = x0 + 7.4; for (const [x, y] of [[x0, 10.2], [x1, 10.2], [x0, 13.4], [x1, 13.4]]) k.box('metal', '#5a5450', x - 0.06, x + 0.06, 0, 2.5, -y - 0.06, -y + 0.06);
      k.box('matte', '#efece4', x0 - 0.3, x1 + 0.3, 2.5, 2.62, -13.7, -9.9); col.addPolygon(boxPolyRot(x0, -10.2, 0.08, 0.08, 0), 2.5); col.addPolygon(boxPolyRot(x1, -10.2, 0.08, 0.08, 0), 2.5); }
    // muretto crema col coppo in cotto e cancelletto nero su via Martiri; giardino in pendio, olivi a pompon, aiuole di sassi bianchi
    { const P = [[-1366.4, -11.8], [-1346.0, -11.8]]; const k = kAt(-1356, -11.8); k.box('plaster', '#efe8d6', -1366.4, -1346.0, -0.2, 0.75, 11.6, 12.0); k.box('matte', '#b8644a', -1366.5, -1345.9, 0.75, 0.85, 11.5, 12.1); I(k); col.addPolygon(boxPolyRot(-1356.2, 11.8, 10.2, 0.2, 0), 0.9); void P;
      gate(kAt(-1346, -11.8), col, [-1346.0, -11.8], [-1342.6, -11.8], 'bars', { h: 1.2, col: '#2a2826', y: 0.0 });
      surf([[-1342.6, -11.6], [-1339.0, -11.6], [-1339.0, 12.0], [-1342.6, 12.0]], 'whiteGravel', 0.06); // vialetto in ghiaia chiara sul lato est (a3_Ase)
      fenceL([[-1342.8, -11.6], [-1342.8, 11.5]], 'kerb', { kerb: { h: 0.55, col: '#f2efe6', w: 0.2 }, solid: false }); }
    surf([[-1365.8, -11.5], [-1346.2, -11.5], [-1346.2, -7.0], [-1365.8, -7.0]], 'grass', 0.07);
    for (const [x, y, h] of [[-1363.5, -8.6, 2.4], [-1349.2, -9.4, 1.9]]) { tree('broad', x, y, h + 1.2, 0.7, '#5a7a4a', 0.55); bush(x, y, h * 0.55, 0.7, '#4e6e3e'); } // olivi a pompon
    for (const [x, y] of [[-1360.5, -9.8], [-1357.8, -8.2], [-1352.6, -9.6], [-1347.8, -8.0]]) bush(x, y, 0.8 + rnd() * 0.4, 0.8, ['#8a2a36', '#3e6a32', '#5a8a3a', '#a83a3a'][(rnd() * 4) | 0], 0.5);
    surf([[-1358.0, -10.6], [-1352.0, -10.6], [-1352.0, -9.0], [-1358.0, -9.0]], 'whiteGravel', 0.08);
  }
  // ---------------------------------------------------------------- B, C: muretto e recinzione grigia su via Primo Maggio, arco del cancelletto; palma e acero rosso; telo verde sulla stradina
  { const k = kAt(-1352, 35.0); k.box('concrete', '#a8a49c', -1366.0, -1342.0, -0.2, 0.85, -35.2, -34.8); I(k); col.addPolygon(boxPolyRot(-1354, -35.0, 12, 0.2, 0), 1.8); // su via Primo Maggio (y 38)
    fenceL([[-1366.0, 35.0], [-1362.4, 35.0]], 'flatbars', { kerb: { h: 0.85, col: '#a8a49c', w: 0.25 }, h: 0.95, col: '#8a9094', solid: false });
    fenceL([[-1360.6, 35.0], [-1342.0, 35.0]], 'flatbars', { kerb: { h: 0.85, col: '#a8a49c', w: 0.25 }, h: 0.95, col: '#8a9094', solid: false });
    { const ka = kAt(-1361.5, 35.0); ka.base = new THREE.Matrix4().setPosition(-1361.5, 0, -35.0); for (const s of [-1, 1]) ka.box('plaster', '#d8d4ca', s * 0.75 - 0.2, s * 0.75 + 0.2, -0.2, 2.1, -0.25, 0.25);
      const ar = new THREE.TorusGeometry(0.78, 0.16, 6, 14, Math.PI); ar.scale(1, 0.55, 1); geo(ka, 'plaster', ar, '#d8d4ca', 0, 2.05, 0); I(ka);
      gate(kAt(-1362.2, 35.0), col, [-1362.3, 35.0], [-1360.7, 35.0], 'bars', { h: 1.7, col: '#8a9094' }); }
    for (const x of [-1349.0, -1347.6]) { const kb = kAt(x, 34.8); kb.box('matte', '#9a9890', x - 0.55, x + 0.55, 0.1, 1.4, -35.15, -34.65); kb.box('metal', '#5a6e8a', x - 0.4, x + 0.4, 0.3, 1.2, -35.17, -35.15); I(kb); } // armadi dei contatori
    tree('palm', -1366.5, 24.5, 7.5, 0.9, '#5a7a3a', 0.55); tree('broad', -1363.0, 21.0, 4.2, 0.7, '#7a2a34', 0.45); // palma e acero rosso (b3_Bw)
    const net = along(14.4, 35.0, 3);
    fenceL(net, 'chain', { h: 1.7, kerb: { h: 0.15, col: '#b8b4aa' }, mesh: '#1e4a30', col: '#6a6e70' }); // telo verde ombreggiante (p4_B)
    hedge([fx(14.0) + 0.3, 14.0], [-1352.0, 14.0], 2.3, 1.0, 'laurel'); // lauro fra A e B (b3_Cw)
    surf([[fx(16.0) + 0.3, 16.0], [-1361.0, 16.0], [-1361.0, 35.0], [fx(35.0) + 0.3, 35.0]], 'grass', 0.07);
    surf([[-1342.8, 20.0], [-1339.0, 20.0], [-1339.0, 34.8], [-1342.8, 34.8]], 'concrete', 0.06); }
  // ---------------------------------------------------------------- E: recinzione nera su via Cavalieri, olivo, fioriera, ghiaia; rampa al garage e cancello curvo verso la stradina
  { fenceL([[-1394.5, 106.4], [-1386.6, 106.4]], 'flatbars', { kerb: { h: 0.4, col: '#c8c4ba' }, h: 1.0, col: '#2a2c2e', barW: 0.012 });
    fenceL([[-1384.6, 106.4], [-1378.0, 106.4]], 'flatbars', { kerb: { h: 0.4, col: '#c8c4ba' }, h: 1.0, col: '#2a2c2e', barW: 0.012 });
    gate(kAt(-1386.6, 106.4), col, [-1386.6, 106.4], [-1384.6, 106.4], 'bars', { h: 1.2, col: '#2a2c2e' });
    surf([[-1386.4, 96.4], [-1384.8, 96.4], [-1384.8, 106.2], [-1386.4, 106.2]], 'pavers', 0.08);
    tree('broad', -1381.6, 101.0, 6.2, 0.95, '#6a7a5a', 0.6); // olivo (e2_En)
    { const k = kAt(-1380, 100); k.box('concrete', '#a8a49c', -1379.6, -1378.0, 0, 0.9, -104.2, -101.2); I(k); bush(-1378.8, 102.7, 0.9, 0.6, '#7a2a34'); }
    surf([[-1378.6, 97.0], [-1373.6, 97.0], [-1373.6, 106.2], [-1378.6, 106.2]], 'gravel', 0.06);
    surf([[-1394.0, 77.0], [-1386.0, 77.0], [-1386.0, 83.0], [-1394.0, 83.0]], 'concrete', 0.05); // rampa (resa piana) davanti al garage
    { const k = kAt(-1396.4, 78); gate(k, col, [-1397.6, 76.0], [-1397.0, 82.4], 'sliding', { h: 1.4, col: '#4a4e52' }); k.box('concrete', '#c8c4ba', -1398.4, -1397.0, -0.2, 1.6, -76.0, -75.0); I(k); }
    for (const [x, y] of [[-1401.0, 99.5]]) tree('broad', x, y, 6 + rnd() * 2, 0.8, '#5a7a3a', 0.55); }
  // ---------------------------------------------------------------- F, G: cancellata nera a volute, pilastri in mattoni coi lumi, olivo grande, massi, fico d'India, aceri rossi, siepi a nuvola
  { const k = kAt(-1360, 106.6);
    fenceL([[-1368.6, 106.6], [-1363.8, 106.6]], 'spear', { kerb: { h: 0.35, col: '#c8c4ba' }, h: 1.0, col: '#1e2022' });
    fenceL([[-1360.0, 106.6], [-1352.4, 106.6]], 'spear', { kerb: { h: 0.35, col: '#c8c4ba' }, h: 1.0, col: '#1e2022' });
    for (const x of [-1363.8, -1360.0, -1374.2, -1369.4]) { pier(kAt(x, 106.6), col, x, 106.6, 0, { w: 0.45, h: 1.5, col: '#b0603e', mat: 'brick', cap: '#d8d0c0' }); k.box('glass', '#f2e8c0', x - 0.12, x + 0.12, 1.6, 1.85, -106.72, -106.48); }
    gate(k, col, [-1363.8, 106.6], [-1360.0, 106.6], 'spear', { h: 1.4, col: '#1e2022', leaves: 2 });
    gate(k, col, [-1374.0, 106.6], [-1369.6, 106.6], 'spear', { h: 1.5, col: '#1e2022', leaves: 2 }); // carraio sul vialetto del garage
    surf([[-1374.0, 86.0], [-1369.4, 86.0], [-1369.4, 106.4], [-1374.0, 106.4]], 'pavers', 0.07);
    surf([[-1368.4, 99.8], [-1352.4, 99.8], [-1352.4, 106.4], [-1368.4, 106.4]], 'grass', 0.07);
    tree('broad', -1364.4, 103.2, 6.4, 1.05, '#7a8a6a', 0.62); // olivo secolare
    for (const [x, y, s] of [[-1366.0, 102.2, 0.9], [-1364.0, 101.6, 1.1], [-1362.6, 102.6, 0.8]]) { const r = new THREE.DodecahedronGeometry(s, 0); r.scale(1.2, 0.7, 1); geo(k, 'concrete', r, '#c8c4bc', x, 0.3, -y); }
    I(k);
    tree('broad', -1357.0, 103.8, 3.4, 0.7, '#8a2a3a', 0.45); bush(-1355.0, 101.6, 1.4, 0.9, '#a03040', 0.5); // aceri rossi
    for (const [x, y] of [[-1360.4, 104.6], [-1358.2, 102.0]]) { tree('bush', x, y, 1.5, 0.6, '#3e6a32', 0.5, false); } // fico d'India e siepi a nuvola
    for (let i = 0; i < 4; i++) bush(-1366.8 + i * 0.5, 100.6 + (i % 2) * 0.6, 0.6 + i * 0.25, 0.6, '#3e6a32', 0.5); }
  // H: siepe alta di lauro e fotinie e alberi (h1_Hs)
  { for (let x = -1374; x < -1352; x += 1.4) bush(x + rnd() * 0.5, 116.2 + rnd() * 1.2, 3.2 + rnd() * 1.2, 1.4, rnd() < 0.25 ? '#8a3a30' : '#3e6e32', 0.5);
    for (const [x, y, h] of [[-1376, 124, 11], [-1362, 128, 9], [-1360, 120, 12], [-1376, 134, 10]]) tree('broad', x, y, h, 0.9, '#5a8a3a', 0.6); }
  // ---------------------------------------------------------------- K, J, L: cortile in masselli, pilastrini in mattoni, cancellata; fotinie verso via Velo
  { // via Martiri della Libertà passa a y -16.5: la testata di K sta quasi sul marciapiede, il cortile lastricato a ovest ha la cancellata
    surf([[-1366.0, -38.9], [-1357.6, -38.9], [-1357.6, -21.2], [-1366.0, -21.2]], 'pavers', 0.06);
    for (const x of [-1366.3, -1363.0, -1359.4]) pier(kAt(x, -21.2), col, x, -21.2, 0, { w: 0.5, h: 1.2, col: '#b0603e', mat: 'brick', cap: '#e2ded4' });
    gate(kAt(-1363.0, -21.2), col, [-1362.75, -21.2], [-1359.65, -21.2], 'sliding', { h: 1.15, col: '#2a2c2e' });
    fenceL([[-1359.15, -21.2], [-1357.6, -21.2]], 'flatbars', { kerb: { h: 0.45, col: '#d8d4ca' }, h: 0.8, col: '#2a2c2e', barW: 0.012 });
    fenceL([[-1366.3, -21.4], [-1366.3, -38.9]], 'flatbars', { kerb: { h: 0.45, col: '#d8d4ca' }, h: 0.85, col: '#2a2c2e', barW: 0.012 });
    col.addPolygon(boxPolyRot(-1351.6, 31.95, 6.0, 6.95, 0), 6.4); // corpo principale di K (non è in OSM)
    tree('broad', -1364.6, -23.0, 3.2, 0.55, '#6a7a5a', 0.6); // olivo giovane nel cortile (k2_Knw)
    { const m = makeCarModel('#9aa0a4'); const g0 = G(-1362.6, -28.5); m.position.set(-1362.6, g0 + 0.06, 28.5); m.rotation.y = Math.PI; addStaticCar(m); col.addPolygon(boxPolyRot(-1362.6, 28.5, 0.95, 2.1, Math.PI), 1.4); }
    for (let y = -60; y < -22; y += 1.8) bush(-1368.4 + rnd() * 0.6, y, 2.0 + rnd() * 0.6, 1.0, rnd() < 0.55 ? '#b8423a' : '#5a8a3a', 0.6); // fotinie lungo la scarpata (k1_Kw)
    for (const [x, y] of [[-1364, -52], [-1360, -58], [-1364, -62]]) tree('pollard', x, y, 5.5, 0.6, '#6a8a4a', 0.6); // gelsi capitozzati (k1_Jw)
    surf([[-1341.0, -70.0], [-1336.0, -70.0], [-1336.0, -48.0], [-1341.0, -48.0]], 'concrete', 0.06);
    fenceL([[-1342.0, -71.2], [-1322.0, -71.2]], 'flatbars', { kerb: { h: 0.4, col: '#d8d8d2' }, h: 1.1, col: '#2a2c2e', barW: 0.012 });
    gate(kAt(-1342, -71.2), col, [-1346.4, -71.2], [-1342.0, -71.2], 'sliding', { h: 1.4, col: '#3a3e40' });
    tree('broad', -1338.6, -66.0, 3.6, 0.6, '#5a7a4a', 0.6); tree('broad', -1326.0, -70.0, 3.0, 0.6, '#5a7a4a', 0.6);
    { const m = makeCarModel('#5a5e62'); const g0 = G(-1338.4, -60); m.position.set(-1338.4, g0 + 0.06, 60); m.rotation.y = Math.PI; addStaticCar(m); col.addPolygon(boxPolyRot(-1338.4, 60, 0.95, 2.1, Math.PI), 1.4); } }

  // ---------------------------------------------------------------- recinto dell'acquedotto: pannelli grigi, cancelli a lamiera coi cartelli, catino di ghiaia coi muri
  { // recinzione a pannelli: dal cancello sulla stradina lungo la via di servizio fino al cancello pieno, poi attorno al prato della torre
    const S = [[-1410.0, 113.4], [-1440.0, 113.0], [-1448.0, 116.5], [-1454.0, 122.0], [-1457.0, 129.0], [-1458.6, 136.0], [-1459.4, 147.0]];
    const N = [[-1461.4, 151.6], [-1470.0, 172.0], [-1468.0, 203.0], [-1432.0, 203.0], [-1402.0, 172.0], [-1400.0, 140.0], [-1404.0, 113.4]];
    fenceL(S, 'mesh3d', { h: 1.9, kerb: { h: 0.2, col: '#a8a8a2' }, col: '#8e969a' }); fenceL(N, 'mesh3d', { h: 1.9, kerb: { h: 0.2, col: '#a8a8a2' }, col: '#8e969a' });
    gate(kAt(-1407, 113.4), col, [-1404.0, 113.4], [-1410.0, 113.4], 'mesh', { h: 1.9, col: '#8e969a', leaves: 2 }); // cancello a due ante sulla stradina (p9_T)
    { const A = [-1459.4, 147.0], B = [-1461.4, 151.6], k = kAt(...A); gate(k, col, A, B, 'sliding', { h: 2.0, col: '#8e969a' }); // cancello pieno coi cartelli (t2_Tbase)
      const tex = textTex('acq', 256, 128, (c, w, h) => { c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8c020'; c.beginPath(); c.moveTo(200, 18); c.lineTo(244, 104); c.lineTo(156, 104); c.fill(); c.fillStyle = '#111'; c.font = 'bold 60px Arial'; c.textAlign = 'center'; c.fillText('!', 200, 96); c.font = 'bold 22px Arial'; c.textAlign = 'left'; c.fillText('ACQUEDOTTO', 12, 50); c.fillText('VIETATO', 12, 80); c.fillText("L'INGRESSO", 12, 106); });
      const ex = B[0] - A[0], ey = B[1] - A[1], L = Math.hypot(ex, ey), fx = ey / L, fy = -ex / L; // normale verso la via di servizio (fuori)
      const m = o.planeMesh?.(0.9, 0.45, tex); if (m) { const gy = G(...A); m.matrix.makeRotationY(Math.atan2(fx, -fy)).setPosition(A[0] + ex / 2 + fx * 0.05, gy + 1.45, -(A[1] + ey / 2 + fy * 0.05)); scene.add(m); } }
    // catino di ghiaia ribassato (ortofoto, p10_D) coi muri di cemento sul fondo
    surf([[-1446.0, 119.5], [-1428.0, 119.5], [-1428.0, 143.0], [-1456.0, 143.0], [-1455.0, 128.0], [-1451.0, 122.0]], 'gravel', 0.05);
    { const k = kAt(-1442, 143.5); k.box('concrete', '#a6a8a2', -1456.0, -1428.0, -0.3, 1.1, -143.8, -143.2); k.box('concrete', '#a6a8a2', -1428.6, -1428.0, -0.3, 1.1, -143.8, -119.5); I(k);
      col.addPolygon(boxPolyRot(-1442.0, -143.5, 14.0, 0.3, 0), 1.1); col.addPolygon(boxPolyRot(-1428.3, -131.6, 0.3, 12.1, 0), 1.1);
      for (const [x, y, a] of [[-1440, 136, 0.3], [-1447, 125, 1.2]]) { const t = new THREE.CylinderGeometry(0.55, 0.55, 2.4, 14); t.rotateZ(Math.PI / 2); t.rotateY(a); const kt = kAt(x, y); geo(kt, 'concrete', t, '#9a9a94', x, 0.55, -y); col.addPolygon(boxPolyRot(x, -y, 1.2, 0.55, a), 1.1); } } // tubi di cemento abbandonati (t2_Bas)
    // gruppo elettrogeno bianco e armadi grigi verso il capannone (t1_Iw)
    { const k = kAt(-1478, 214); k.base = new THREE.Matrix4().makeRotationY(0.45).setPosition(-1476.5, 0, -212.0); k.box('matte', '#eeeee8', -3.0, 3.0, 0, 2.5, -1.2, 1.2); for (let x = -2.6; x < 2.7; x += 0.4) k.box('metal', '#c8c8c2', x - 0.04, x + 0.04, 0.3, 2.2, 1.2, 1.23); I(k);
      for (const [x, y] of [[-1440.5, 196.0], [-1436.0, 198.0], [-1426.0, 180.0]]) { const k2 = kAt(x, y); k2.box('matte', '#a8aca8', x - 0.9, x + 0.9, 0, 1.8, -y - 0.6, -y + 0.6); k2.box('matte', '#9a9e9a', x - 0.95, x + 0.95, 1.8, 1.9, -y - 0.65, -y + 0.65); I(k2); col.addPolygon(boxPolyRot(x, -y, 0.9, 0.6, 0), 1.9); } }
    // lampione a fungo sulla stradina (d2_Dse, d2_Ts)
    for (const [x, y] of [[-1404.0, 116.0]]) { const k = kAt(x, y), c = new THREE.CylinderGeometry(0.08, 0.12, 7.0, 10); c.translate(x, 3.5, -y); k.add('metal', c, '#8a9096'); const hd = new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); hd.scale(1, 0.55, 1); hd.translate(x, 7.0, -y); k.add('metal', hd, '#6a7076'); const gl = new THREE.CylinderGeometry(0.36, 0.3, 0.12, 14); gl.translate(x, 6.98, -y); k.add('glass', gl, '#f2ead0'); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3); }
    // prato rasato del recinto, ciliegi in fiore, giovani alberi, fascia d'alberi fra il catino e il prato della torre (ortofoto)
    for (const [x, y, h] of [[-1458.0, 145.0, 5.0], [-1452.0, 150.0, 4.2], [-1446.0, 152.0, 6.0], [-1428.0, 151.0, 5.5], [-1420.0, 149.0, 7.0], [-1412.0, 152.0, 8.0], [-1405.0, 150.0, 9.0]]) tree('broad', x + rnd(), y + rnd(), h, 0.8, ['#8aa86a', '#e8ecd8', '#6a8a4a'][(rnd() * 3) | 0], 0.6);
    for (const [x, y] of [[-1440.0, 147.5], [-1430.0, 146.5], [-1452.0, 152.0]]) tree('broad', x, y, 4.0, 0.7, '#eef0e4', 0.7); // ciliegi a fiori bianchi
    for (let y = 160; y < 204; y += 7) tree('aspen', -1404 + rnd() * 3, y, 14 + rnd() * 4, 0.55, '#7a9a4a', 0.6); // pioppi sul lato est
    for (let x = -1446; x < -1412; x += 3.2) bush(x + rnd(), 115.6 + rnd() * 0.6, 1.6 + rnd() * 1.0, 1.0, '#5a7a3a', 0.55);
  }

  // ---------------------------------------------------------------- cuspide fra via Velo e la rampa verso la statale: zebratura, passaggio consentito,
  // delineatore giallo, targa della statale, preavviso a pannelli, frecce di curva (vista 2023-09 dalla rampa)
  { const ch = VP.chain;
    const near = (r, p) => r.pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5);
    const others = roads.filter((r) => r.t === 'trunk_link' && !r.sunk && (near(r, [-1390.8, -9.5]) || near(r, [-1379.9, -36.5])) && !r.pts.some((q) => q[0] < -1600));
    const dU = (x, y) => { let b = [1e9, null]; for (const r of others) { const d = dSeg(x, y, r.pts); if (d[0] < b[0]) b = d; } return b; };
    if (ch && others.length) {
      let s0 = 0, bd = 1e9; for (let s = 0; s < ch.len; s += 0.5) { const q = ch.at(s), d = Math.hypot(q.x + 1379.9, q.y + 36.5); if (d < bd) { bd = d; s0 = s; } }
      let sA = null, sN = null;
      for (let s = s0; s < s0 + 90; s += 0.5) { const q = ch.at(s), [d] = dU(q.x, q.y); if (sA == null && d > 7.0) sA = s; if (sA != null && d > 13.0) { sN = s; break; } }
      if (sA != null && sN != null) {
        const P = (s) => { const q = ch.at(s), [d, bp] = dU(q.x, q.y), ux = (bp[0] - q.x) / d, uy = (bp[1] - q.y) / d; return { q, d, ux, uy, E1: [q.x + ux * 3.5, q.y + uy * 3.5], E2: [bp[0] - ux * 3.2, bp[1] - uy * 3.2] }; };
        const k = kit0, paint = (A, B, w) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) return; const gy = G((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); k.base = new THREE.Matrix4().makeRotationY(Math.atan2(B[1] - A[1], B[0] - A[0])).setPosition(A[0], gy, -A[1]); k.box('paint', '#ecebe4', 0, L, 0.1, 0.112, -w / 2, w / 2); I(k); };
        // il triangolo parte dalla punta (dove le due corsie si separano) e si allarga fino al naso
        const tip = P(sA - 6); let prev = { E1: tip.E1, E2: tip.E1 };
        for (let s = sA - 5; s <= sN + 0.01; s += 1.0) { const p = P(s), w = Math.min(1, (s - sA + 6) / 6); const E2 = [p.E1[0] + (p.E2[0] - p.E1[0]) * w, p.E1[1] + (p.E2[1] - p.E1[1]) * w]; paint(prev.E1, p.E1, 0.15); paint(prev.E2, E2, 0.15); prev = { E1: p.E1, E2 }; }
        for (let s = sA - 2; s < sN - 1.5; s += 2.5) { const a = P(s), b = P(Math.min(sN, s + 2.2)); paint(a.E1, b.E2, 0.45); } // strisce oblique
        const n = P(sN + 2.5), nx = (n.E1[0] + n.E2[0]) / 2, ny = (n.E1[1] + n.E2[1]) / 2, gy = G(nx, ny);
        const rot = Math.atan2(-n.q.tx, n.q.ty); // cartelli rivolti a chi arriva (verso -t)
        // delineatore giallo e disco blu del passaggio consentito sui due lati
        { const kk = kAt(nx, ny); kk.base = new THREE.Matrix4().makeRotationY(rot).setPosition(nx, 0, -ny); kk.box('matte', '#f2c21e', -0.22, 0.22, 0, 0.8, -0.12, 0.12); kk.box('dark', '#1a1a1a', -0.23, 0.23, 0.52, 0.6, -0.13, 0.13); for (const sx of [-1, 1]) kk.box('glass', '#f4f4f0', sx * 0.08 - 0.05, sx * 0.08 + 0.05, 0.66, 0.74, 0.12, 0.13); I(kk); col.addPolygon(boxPolyRot(nx, -ny, 0.22, 0.12, rot), 0.8);
          const px = nx + n.q.tx * 1.2, py = ny + n.q.ty * 1.2, c = new THREE.CylinderGeometry(0.04, 0.04, 2.6, 10); c.translate(px, gy + 1.3, -py); kit0.add('metal', c, '#9aa0a5');
          const tex = textTex('keepBoth', 128, 128, (c2) => { c2.fillStyle = '#f4f4f0'; c2.beginPath(); c2.arc(64, 64, 63, 0, 7); c2.fill(); c2.fillStyle = '#1d5bb5'; c2.beginPath(); c2.arc(64, 64, 58, 0, 7); c2.fill(); c2.strokeStyle = '#fff'; c2.lineWidth = 9; c2.lineCap = 'round';
            for (const sx of [-1, 1]) { c2.beginPath(); c2.moveTo(64, 30); c2.lineTo(64, 52); c2.lineTo(64 + sx * 30, 88); c2.stroke(); c2.fillStyle = '#fff'; c2.beginPath(); const tx = 64 + sx * 36, ty = 96; c2.moveTo(tx, ty); c2.lineTo(tx - sx * 20, ty - 4); c2.lineTo(tx - sx * 4, ty - 22); c2.fill(); } });
          const m = o.planeMesh?.(0.6, 0.6, tex); if (m) { m.matrix.makeRotationY(rot).setPosition(px - n.q.tx * 0.05, gy + 2.3, -(py - n.q.ty * 0.05)); scene.add(m); }
          col.addPolygon(boxPolyRot(px, -py, 0.1, 0.1, 0), 2.6); }
        // targa della statale (testo generico) e preavviso a pannelli su due pali: verde in cima, poi i blu con le frecce
        const board = (s, w, h, y0, tex, key, side = 0) => { const q = P(s), cx = side ? q.E2[0] + q.ux * (3.2 + side) : (q.E1[0] + q.E2[0]) / 2, cy = side ? q.E2[1] + q.uy * (3.2 + side) : (q.E1[1] + q.E2[1]) / 2, g2 = G(cx, cy), r = Math.atan2(-q.q.tx, q.q.ty), lx = q.q.ty, ly = -q.q.tx;
          for (const sd of [-w * 0.32, w * 0.32]) { const c = new THREE.CylinderGeometry(0.05, 0.05, y0 + h, 10); c.translate(cx + lx * sd, g2 + (y0 + h) / 2, -(cy + ly * sd)); kit0.add('metal', c, '#9aa0a5'); }
          kit0.base = new THREE.Matrix4().makeRotationY(r).setPosition(cx, g2, -cy); kit0.box('metal', '#8a8f94', -w / 2 - 0.02, w / 2 + 0.02, y0 - 0.02, y0 + h + 0.02, 0.03, 0.06); I(kit0);
          const m = o.planeMesh?.(w, h, tex); if (m) { m.matrix.makeRotationY(r).setPosition(cx - q.q.tx * 0.07, g2 + y0 + h / 2, -(cy - q.q.ty * 0.07)); scene.add(m); }
          col.addPolygon(boxPolyRot(cx, -cy, w * 0.4, 0.15, r), y0 + h); void key; };
        board(sA - 4, 1.2, 0.75, 1.6, textTex('ss53', 256, 160, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d5bb5'; c.fillRect(6, 50, w - 12, h - 56); c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('STRADA STATALE', w / 2, 36); c.fillStyle = '#f4f4f0'; c.font = 'bold 60px Arial'; c.fillText('S.S. 53', w / 2, 128); }), 'ss53', 1.6); // sul ciglio destro della rampa (s1_S)
        const rows = [['#2a8a3a', 'AUTOSTRADA', ''], ['#1d5bb5', 'CARMIGNANO', '\u2191'], ['#1d5bb5', 'VICENZA', '\u2191'], ['#1d5bb5', 'CITTADELLA', '\u2197'], ['#1d5bb5', 'BASSANO', '\u2197'], ['#1d5bb5', 'TREVISO', '\u2197']];
        board(sN + 15, 2.0, 2.7, 1.7, textTex('preavviso', 300, 396, (c, w) => { rows.forEach(([bg, t, ar], i) => { const y0 = i * 66; c.fillStyle = bg; c.fillRect(0, y0, w, 64); c.strokeStyle = '#f4f4f0'; c.lineWidth = 3; c.strokeRect(4, y0 + 4, w - 8, 56); c.fillStyle = '#f4f4f0'; c.font = 'bold 30px Arial'; c.textAlign = 'left'; c.fillText(t, 16, y0 + 44); c.textAlign = 'right'; c.font = 'bold 38px Arial'; c.fillText(ar, w - 14, y0 + 46); }); }));
        // frecce di curva sul ciglio esterno della via verso il ponte (curva a sinistra: ciglio destro)
        for (let s = sN + 22; s < sN + 70; s += 9) { const q = ch.at(s), [x, y] = ch.pt(s, 1, 4.9); if (dU(x, y)[0] > 4.5) o.pole?.(x, y, -q.tx, -q.ty, ['chevron'], 1.0, { y0: G(x, y), force: true }); }
      } } }

  // ---------------------------------------------------------------- V2: fascia fra la rampa, via Velo e la stradina del quartiere: scarpata con latifoglie,
  // lauri e fotinie, prato in basso; un lauro grande e una palma davanti alla casa gialla (vista dalla rampa, s2_V2)
  { const clearOf = (x, y, m) => roads.every((r) => !r.pts.length || dSeg(x, y, r.pts)[0] > (r.w ?? 6) / 2 + m);
    const placed = [];
    for (let y = -12; y < 96; y += 3.4) { const xr = x118(y); if (xr == null) continue;
      for (let x = xr - 6; x > xr - 40; x -= 3.2) { if (!clearOf(x, y, 0.3)) break; // fino alla prima carreggiata (via Velo o la rampa): oltre c'è il prato del cappio
        const xx = x + (rnd() - 0.5) * 1.6, yy = y + (rnd() - 0.5) * 1.6; if (!clearOf(xx, yy, 2.6)) continue; if (Math.abs(G(xx, yy)) > 2.5) continue;
        if (placed.some(([a, b]) => Math.hypot(a - xx, b - yy) < 3.0)) continue; placed.push([xx, yy]);
        const k = rnd(); if (k < 0.42) tree('broad', xx, yy, 7 + rnd() * 5, 0.8, ['#5a8a3a', '#6a9a4a', '#4e7a34'][(rnd() * 3) | 0], 0.58); else if (k < 0.55) tree('aspen', xx, yy, 9 + rnd() * 4, 0.55, '#6a9a4a', 0.6); else bush(xx, yy, 2.2 + rnd() * 1.8, 1.3 + rnd() * 0.6, rnd() < 0.3 ? '#8a3a30' : '#2f5a26', 0.5); } }
    // prato basso lungo la stradina (fra la scarpata e il ciglio)
    for (let y = -10; y < 94; y += 3.4) { const xr = x118(y); if (xr != null && rnd() < 0.5) bush(xr - 3.6 - rnd(), y, 0.6 + rnd() * 0.5, 0.8, '#4e6e36', 0.55); }
    if (clearOf(-1380.6, -6.0, 1.5)) bush(-1380.6, -6.0, 3.6, 2.2, '#2f5a26', 0.5);
    if (clearOf(-1378.2, 2.0, 1.5)) tree('palm', -1378.2, 2.0, 6.2, 0.85, '#5a7a3a', 0.55); }
}
