// Via Zanella, casa per casa (rilievo Street View 2023-08 e 2025-04, ortofoto; foto usate solo come riferimento visivo,
// nessun nome privato). Ogni casa ha il suo costruttore con le sue aperture, i suoi colori e i suoi dettagli; casekit.js
// dà solo i pezzi minuti (una finestra, una ringhiera, un comignolo). Il lotto (zanellaLot) disegna recinzioni, cancelli,
// cortili, siepi e alberi lungo la via. Lato ovest (sd -1) da sud a nord:
//  - casa gialla (367673732 a due piani + 367674787 ala bassa col portico sui pilastri gialli e il pavimento in cotto);
//  - casa grigio-bianca a tre piani (367671488) col balcone a fioriere e la ringhiera "a greca", i garage verdi, la
//    piscina fuori terra e la casa bassa bianca a tetto piano sul retro (367676115);
//  - villetta grigio chiaro su pilotis (367672950) con la scala esterna in muratura e la striscia di pietra.
// Lato est (sd 1):
//  - bungalow bianco d'angolo con via Fogazzaro (367676060, 367674907, 367672662) col tetto a capanna sui travetti;
//  - villa crema rialzata (367674023) col portico a pilastro, la terrazza con la ringhiera a tubi e la scala;
//  - casa salmone sul retro (367672711), casa bianca lunga dietro il giardino incolto (367672960);
//  - casa beige d'angolo con via Marconi (367672686 + 367673856) col balcone lungo a sbarre.
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { surface, isSurface, I, geo, shade, framesOf, fromEnd, extrude, win, french, door, garage, rail, balcony, plinth, band, pipe, lampW, ac,
  roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine, obOf } from './casekit.js';

// ---------------------------------------------------------------- asse della via
// L'asse OSM corre 2-3 m troppo a est (le case del lato est finivano sull'asfalto): qui segue le posizioni delle
// panoramiche Street View 2023 (l'auto percorre il centro della strada), che tornano con le distanze di recinzioni e
// muri nelle foto. Estremi fermi sugli incroci con via Fogazzaro e via Marconi.
export const ZANELLA_AXIS = [[437.5, 239.7], [434.6, 246.0], [433.5, 250.4], [431.6, 261.4], [429.7, 271.6], [428.0, 281.3], [425.8, 293.5],
  [424.0, 303.2], [421.9, 315.5], [420.1, 326.3], [418.4, 336.2], [416.6, 346.5], [415.0, 353.2], [413.2, 360.7]];
export function prepareZanella(map) {
  const r = map.roads.find((q) => q.name === 'Via G. Zanella' && Math.hypot(q.pts[0][0] - 437.5, q.pts[0][1] - 239.7) < 1.5);
  if (r) r.pts = ZANELLA_AXIS.map((p) => [...p]);
}

// ---------------------------------------------------------------- piante (OSM)
const YM = [[425.4, 271.3], [427.0, 259.5], [419.2, 258.4], [417.5, 270.1]];                      // casa gialla, due piani
const YW = [[419.2, 258.4], [424.1, 259.1], [426.2, 245.9], [419.6, 244.7], [417.2, 258.2]];      // casa gialla, ala bassa
const GR = [[411.8, 302.6], [420.2, 304.0], [422.0, 293.4], [413.6, 291.9]];                      // casa grigio-bianca
const WB = [[398.5, 286.6], [399.3, 281.3], [401.7, 281.7], [403.5, 269.0], [395.3, 267.9], [394.0, 277.0], [388.2, 276.3], [386.9, 284.9]]; // casa bianca bassa sul retro
const PL = [[408.7, 321.0], [406.9, 331.6], [415.8, 333.1], [417.5, 322.4]];                      // villetta su pilotis
export const Z_IDS = { YM: 367673732, YW: 367674787, GR: 367671488, WB: 367676115, PL: 367672950 };

// lato i del poligono con la sua terna; d misurato in metri dal vertice P0 (default: l'estremo A)
const side = (kit, e, P0, fn) => { kit.base = e.M; fn(fromEnd(e, P0 ?? e.A), e.L); I(kit); };

// ---------------------------------------------------------------- casa gialla, corpo a due piani (367673732)
const YEL = '#e0bf3a', YEL_LO = '#cdb236', SURR = '#f3efe4', WOOD = '#5a3a26', RBROWN = '#4a3426';
function gialla2(kit, bd) {
  const H = 6.2, G1 = 3.75;
  extrude(kit, YM, 0, H, 'plaster', YEL);
  const R = roof(kit, YM, H + 0.05, { eave: 0.55, pitch: 0.3, col: '#7a4c38', fascia: '#4a3628', wall: YEL, gutter: '#5a4030' });
  for (const [x, y] of [[420.2, 262.4], [422.3, 262.0], [424.4, 262.5]]) chimney(kit, x, y, H, R.top + 0.9, { col: YEL, cap: '#9a5a40', w: 0.5, d: 0.45 });
  antenna(kit, 421.0, 266.5, R.top - 0.2, 2.4);
  const E = framesOf(YM);
  const w = (u, y, ww, hh, closed, o = {}) => win(kit, u, y, ww, hh, { frame: WOOD, surround: { col: SURR, w: 0.14 }, sill: SURR, shut: { type: 'roller', col: RBROWN, closed }, mull: 1, ...o });
  // fronte sulla strada (est): da sud finestra grande, portoncino a vetri con la pensilina scura, finestra stretta, finestra grande
  side(kit, E[0], YM[1], (u, L) => {
    plinth(kit, 0, L, 0.32, '#b9b6ad'); band(kit, 0, L, 0.32, 0.7, YEL_LO, 0.012);
    w(u(1.9), 0.95, 1.25, 1.4, 1.0); w(u(6.5), 0.95, 0.75, 1.3, 0.2, { mull: 0 }); w(u(9.9), 0.95, 1.25, 1.4, 0.15);
    door(kit, u(4.7), 0.12, 1.05, 2.3, WOOD, { glazed: true, surround: SURR, canopy: { col: '#3a3330', over: 0.4, depth: 1.0 } });
    for (let yy = 1.05; yy < 2.2; yy += 0.14) kit.box('metal', '#3a2a20', u(4.7) - 0.36, u(4.7) + 0.36, yy, yy + 0.015, 0.0, 0.01); // inferriata del vetro
    w(u(1.9), G1, 1.25, 1.4, 1.0); w(u(4.6), G1, 0.75, 1.3, 0.3, { mull: 0 }); w(u(6.5), G1, 0.75, 1.3, 0.2, { mull: 0 }); w(u(9.9), G1, 1.25, 1.4, 0.2);
    pipe(kit, u(0.18), 0, R.e, '#5a4030'); pipe(kit, u(L - 0.18), 0, R.e, '#5a4030');
    kit.box('matte', '#d8d4ca', u(4.7) - 0.25, u(4.7) + 0.05, 1.55, 1.75, 0, 0.03); // targhetta senza nome
  });
  side(kit, E[3], null, (u, L) => { plinth(kit, 0, L, 0.32, '#b9b6ad'); band(kit, 0, L, 0.32, 0.9, YEL_LO, 0.012); pipe(kit, 0.25, 0, R.e, '#5a4030'); pipe(kit, 2.9, 0, R.e, '#5a4030'); });
  side(kit, E[2], null, (u, L) => { plinth(kit, 0, L, 0.32, '#b9b6ad'); for (const x of [2.8, 8.4]) { w(x, 0.95, 1.1, 1.3, 0.6); w(x, G1, 1.1, 1.3, 0.5); } kit.box('metal', '#6a6a66', 5.4, 5.5, 1.2, 1.5, 0, 0.18); });
  side(kit, E[1], null, (u, L) => { for (const x of [2.0, 5.9]) w(x, G1, 1.1, 1.3, 0.7); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- casa gialla, ala bassa col portico (367674787)
function gialla1(kit, bd) {
  const H = 3.05, PD = 3.4, P0 = 0, P1 = 9.5; // portico sul fronte est: da 0 a 9,5 m dall'angolo nord, profondo 3,4 m
  extrude(kit, YW, 0, H, 'plaster', YEL);
  const R = roof(kit, YW, H + 0.05, { eave: 0.6, pitch: 0.42, col: '#b0603e', fascia: '#4a3628', wall: YEL, gutter: '#5a4030' });
  chimney(kit, 421.0, 247.6, 2.0, 6.1, { col: YEL, cap: '#a35a3e', w: 0.7, d: 0.6 });
  chimney(kit, 422.6, 254.2, 2.0, 5.5, { col: YEL, cap: '#a35a3e', w: 0.5, d: 0.45 });
  const E = framesOf(YW);
  const w = (x, y, ww, hh, closed) => win(kit, x, y, ww, hh, { frame: WOOD, surround: { col: SURR, w: 0.12 }, sill: SURR, shut: { type: 'roller', col: RBROWN, closed }, mull: 1 });
  side(kit, E[1], null, (u, L) => { // fronte est sotto il portico
    plinth(kit, 0, L, 0.25, '#b9b6ad');
    door(kit, u(1.6), 0.12, 0.9, 2.2, '#4a3020', { panels: true, surround: SURR });
    w(u(3.8), 1.0, 0.9, 1.15, 0.0);
    garage(kit, Math.min(u(5.9), u(8.3)), Math.max(u(5.9), u(8.3)), 2.3, '#6a4630', { ribs: false, vert: true, frame: SURR });
    w(u(11.4), 0.95, 1.0, 1.25, 1.0);                           // stanza chiusa a sud del portico
    lampW(kit, u(2.4), 2.25); lampW(kit, u(7.1), 2.5);
    // portico: pavimento in cotto, pilastri gialli, tettoia in coppi a una falda con la fascia scura
    const xa = Math.min(u(P0), u(P1)), xb = Math.max(u(P0), u(P1));
    kit.box('matte', '#b5603e', xa, xb, 0, 0.12, 0, PD + 0.1);
    for (let x = xa + 0.33; x < xb; x += 0.33) kit.box('matte', '#9a4e32', x - 0.006, x + 0.006, 0.12, 0.123, 0, PD + 0.1);
    for (let z = 0.33; z < PD; z += 0.33) kit.box('matte', '#9a4e32', xa, xb, 0.12, 0.123, z - 0.006, z + 0.006);
    kit.box('matte', '#9a4e32', xa, xb, 0, 0.14, PD + 0.05, PD + 0.12);
    for (const d of [0.35, 4.75, 9.2]) kit.box('plaster', YEL, u(d) - 0.17, u(d) + 0.17, 0.12, 2.62, PD - 0.3, PD + 0.04);
    const yTop = H - 0.02, yFront = 2.62, drop = yTop - yFront, len = Math.hypot(PD + 0.45, drop), ang = Math.atan2(drop, PD + 0.45);
    { const g = new THREE.BoxGeometry(xb - xa + 0.5, 0.08, len); g.rotateX(ang); geo(kit, 'roof', g, '#b0603e', (xa + xb) / 2, (yTop + yFront) / 2 + 0.12, (PD + 0.45) / 2); }
    kit.box('matte', '#4a3628', xa - 0.25, xb + 0.25, yFront - 0.08, yFront + 0.14, PD + 0.4, PD + 0.47);  // fascia
    kit.box('matte', '#e7dfc4', xa, xb, yFront, yFront + 0.04, 0, PD + 0.4);                            // intradosso
    kit.box('matte', '#4a3628', xa - 0.04, xa, yFront - 0.08, yTop, 0, PD + 0.45);                     // testata sud
    for (let d = 1.2; d < P1; d += 1.6) kit.box('matte', '#6a4a34', u(d) - 0.05, u(d) + 0.05, yFront - 0.12, yFront, 0, PD + 0.3); // travetti
    { const g = new THREE.CylinderGeometry(0.06, 0.06, xb - xa + 0.5, 8, 1, true); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, '#5a4030', (xa + xb) / 2, yFront - 0.05, PD + 0.52); }
    // panchine bianche a doghe contro il muro
    for (const d of [2.5, 4.15, 0.9]) { const x = u(d);
      for (const z of [0.45, 0.6, 0.75]) kit.box('matte', '#f2f2ee', x - 0.6, x + 0.6, 0.52, 0.56, z - 0.06, z + 0.06);
      for (const y of [0.7, 0.85]) kit.box('matte', '#f2f2ee', x - 0.6, x + 0.6, y, y + 0.08, 0.32, 0.35);
      for (const sx of [-1, 1]) kit.box('matte', '#e6e6e2', x + sx * 0.55 - 0.03, x + sx * 0.55 + 0.03, 0.12, 0.95, 0.3, 0.82); }
  });
  side(kit, E[2], null, (u, L) => { plinth(kit, 0, L, 0.25, '#b9b6ad'); w(4.4, 0.95, 1.0, 1.2, 0.9); ac(kit, 2.2, 1.9); pipe(kit, L - 0.2, 0, R.e, '#5a4030'); });
  side(kit, E[3], null, (u, L) => { plinth(kit, 0, L, 0.25, '#b9b6ad'); w(3.5, 0.95, 1.0, 1.2, 0.5); w(9.0, 0.95, 1.0, 1.2, 0.5); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- casa grigio-bianca a tre piani (367671488)
// Piano terra e primo piano: la metà nord del fronte strada rientra di 1,25 m (portoncino e finestre nel vano), il
// balcone a fioriere corre a filo facciata davanti alla rientranza ed è chiuso a nord dall'aletta triangolare; il
// secondo piano torna pieno sul filo e copre la rientranza. Metà sud del fronte: muro pieno con le finestre in legno.
const GW = '#e2dfd5', GW_DIRT = '#cfccc2', BRW = '#6b4a2e', RUST = '#6a3a26';
const GR_IN = [[411.8, 302.6], [418.97, 303.79], [420.03, 297.56], [421.26, 297.77], [422.0, 293.4], [413.6, 291.9]];
function grigia(kit, bd) {
  const H = 8.5, F1 = 2.95, F2 = 5.75, RD = 1.25;
  extrude(kit, GR_IN, 0, F2, 'plaster', GW);
  extrude(kit, GR, F2, H, 'plaster', GW);
  const R = roof(kit, GR, H + 0.05, { eave: 0.6, pitch: 0.28, col: '#8a5a44', fascia: '#3e3026', wall: GW, gutter: '#5a4030' });
  chimney(kit, 412.9, 301.6, H, R.top + 1.1, { col: GW, style: 'slab', w: 0.55, d: 0.5 });
  antenna(kit, 416.5, 299.0, R.top - 0.3);
  const EO = framesOf(GR), EI = framesOf(GR_IN);
  const wbr = (x, y, ww, hh, o = {}) => win(kit, x, y, ww, hh, { frame: BRW, sill: '#cfcac0', shut: { type: 'none' }, mull: 2, ...o });
  const wro = (x, y, ww, hh, closed) => win(kit, x, y, ww, hh, { frame: '#e8e6e0', sill: '#cfcac0', shut: { type: 'roller', col: '#7a3e2a', closed }, mull: 1 });
  const dirt = (u, n, x0, step, hTop) => { for (let k = 0; k < n; k++) kit.box('matte', GW_DIRT, u(x0 + k * step), u(x0 + k * step) + 0.5, 0.4, hTop + (k % 3) * 0.5, 0, 0.006); };
  // muro arretrato: portoncino, finestra con la tapparella; al primo piano portafinestra sul balcone e finestra
  side(kit, EI[1], GR_IN[2], (u, L) => {
    plinth(kit, 0, L, 0.4, '#a9a69e');
    door(kit, u(0.85), 0.15, 0.95, 2.3, '#5a3a24', { panels: true });
    wro(u(4.15), 0.95, 1.2, 1.4, 0.85);
    french(kit, u(1.05), F1, 0.95, 2.25, { frame: '#e8e6e0', shut: { type: 'roller', col: '#7a3e2a', closed: 0.7 } });
    wro(u(4.15), F1 + 0.95, 1.2, 1.35, 0.75);
    lampW(kit, u(1.75), 2.3, '#3a3a38');
  });
  side(kit, EI[2], null, (u, L) => { plinth(kit, 0, L, 0.4, '#a9a69e'); });
  // parte piena a sud: finestre a tre ante in legno, colature
  side(kit, EI[3], GR_IN[4], (u, L) => {
    plinth(kit, 0, L, 0.4, '#a9a69e'); dirt(u, 4, 0.4, 1.1, 1.6);
    wbr(u(2.2), 0.95, 1.25, 1.4); wbr(u(2.2), F1 + 0.95, 1.25, 1.4);
    pipe(kit, u(0.2), 0, R.e, '#5a4030');
  });
  // fronte est sul filo originale: secondo piano, balcone davanti alla rientranza, aletta, intradosso
  side(kit, EO[1], GR[2], (u, L) => {
    wbr(u(2.2), F2 + 0.95, 1.0, 1.0, { mull: 1 });
    for (const x of [6.0, 8.9]) win(kit, u(x), F2 + 1.3, 0.8, 0.65, { frame: '#e8e6e0', sill: '#cfcac0', shut: { type: 'none' }, mull: 0, grate: '#cfcac0' }); // finestrelle a griglia
    const xa = Math.min(u(4.45), u(L)), xb = Math.max(u(4.45), u(L));
    kit.box('matte', '#cfcac0', xa, xb, 0, 0.15, -RD, 0.02);                       // pavimento della rientranza
    kit.box('matte', '#d8a58c', xa, xb, F1 - 0.18, F1, -RD, 0.06);                 // soletta rosata
    kit.box('matte', '#b9a07e', xa, xb, F1 - 0.2, F1 - 0.18, -RD, 0.06);
    kit.box('matte', '#d9d6cc', xa, xb, F2 - 0.03, F2, -RD, 0);                    // intradosso sotto il secondo piano
    rail(kit, xa + 0.03, xb - 0.03, F1, -0.06, 1.0, RUST, 'bars', { step: 0.13 });
    for (let x = xa + 0.35; x < xb - 0.3; x += 0.55) { // fioriere appese alla ringhiera
      kit.box('matte', '#b5643c', x - 0.2, x + 0.2, F1 + 0.76, F1 + 0.96, -0.04, 0.14);
      hedgeBox(kit, x - 0.24, x + 0.24, F1 + 0.94, F1 + 1.22, -0.06, 0.18, Math.abs(Math.sin(x * 7.3)) > 0.75 ? 'barberry' : 'box', { ends: [true, true] }); // gerani e verde nelle fioriere
    }
    const xl = u(L) > u(0) ? u(L) - 0.16 : u(L); // aletta triangolare all'estremo nord
    { const s = new THREE.Shape([[-RD, F1], [-RD, F2], [0, F2]].map(([z, y]) => new THREE.Vector2(z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(xl + 0.16, 0, 0); kit.add('plaster', g, GW); }
  });
  side(kit, EI[0], null, (u, L) => { plinth(kit, 0, L, 0.4, '#a9a69e'); for (let k = 0; k < 5; k++) kit.box('matte', GW_DIRT, 0.6 + k * 1.3, 0.6 + k * 1.3 + 0.6, 0.4, 3.0 + (k % 2), 0, 0.006); pipe(kit, 4.1, 0, R.e, '#5a4030'); });
  side(kit, EO[0], null, (u, L) => { wbr(1.4, F2 + 0.95, 0.7, 0.9, { mull: 0 }); });
  side(kit, EO[2], null, (u, L) => { plinth(kit, 0, L, 0.4, '#a9a69e'); for (const y of [0.95, F1 + 0.95]) { wro(2.2, y, 1.1, 1.35, 0.5); wro(6.2, y, 1.1, 1.35, 0.4); } wbr(4.2, F2 + 0.95, 0.9, 1.0, { mull: 1 }); });
  side(kit, EO[3], null, (u, L) => { plinth(kit, 0, L, 0.4, '#a9a69e'); for (const y of [0.95, F1 + 0.95, F2 + 0.95]) { wbr(2.6, y, 1.1, 1.3); wbr(7.9, y, 1.1, 1.3); } door(kit, 5.3, 0.15, 0.9, 2.2, '#5a3a24', { glazed: true }); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- casa bassa bianca a tetto piano sul retro (367676115)
function biancaRetro(kit, bd) {
  const H = 4.4, HT = 3.1; // corpo principale e terrazzino del corpo est
  const MAIN = [[401.7, 281.7], [403.5, 269.0], [395.3, 267.9], [394.0, 277.0], [388.2, 276.3], [386.9, 284.9], [398.5, 286.6], [399.3, 281.3]];
  extrude(kit, MAIN, 0, HT, 'plaster', '#ecebe6');
  extrude(kit, [[401.7, 281.7], [403.5, 269.0], [395.3, 267.9], [394.0, 277.0], [388.2, 276.3], [386.9, 284.9], [396.0, 286.2], [397.0, 281.0]], HT, H, 'plaster', '#ecebe6');
  flatRoof(kit, [[401.7, 281.7], [403.5, 269.0], [395.3, 267.9], [394.0, 277.0], [388.2, 276.3], [386.9, 284.9], [396.0, 286.2], [397.0, 281.0]], H, { fascia: '#efeee9', over: 0.3, th: 0.25, top: '#6f6b64' });
  flatCap(kit, [[399.3, 281.3], [397.0, 281.0], [396.0, 286.2], [398.5, 286.6]], HT + 0.02, '#8a5a44');
  const E = framesOf(WB);
  for (const e of E) { kit.base = e.M; kit.box('matte', '#a8583a', -0.02, e.L + 0.02, 0, 0.55, 0, 0.05); I(kit); } // zoccolo color mattone
  side(kit, E[2], null, (u, L) => { for (const x of [2.5, 6.2, 10.0]) win(kit, x, 1.15, 1.2, 1.35, { frame: '#efeee9', shut: { type: 'roller', col: '#e9e6de', closed: 0.7 }, mull: 1 }); door(kit, 8.2, 0.1, 0.9, 2.25, '#7a5a3a'); });
  side(kit, E[0], null, (u, L) => { rail(kit, 0.1, L - 0.1, HT, 0.05, 1.0, '#26282a', 'bars', { step: 0.1 }); win(kit, L / 2, 1.1, 1.1, 1.3, { frame: '#efeee9', shut: { type: 'roller', col: '#e9e6de', closed: 0.5 } }); });
  side(kit, E[7], WB[0], (u, L) => { rail(kit, Math.min(u(0.05), u(2.5)), Math.max(u(0.05), u(2.5)), HT, 0.05, 1.0, '#26282a', 'bars', { step: 0.1 }); for (const x of [4.6, 8.6]) win(kit, u(x), 1.1, 1.1, 1.3, { frame: '#efeee9', shut: { type: 'roller', col: '#e9e6de', closed: 0.5 } }); });
  bd.h = H + 0.4; if (bd.collider) bd.collider.height = H;
}
function flatCap(kit, ptsData, y, color) { const s = new THREE.Shape(ptsData.map(([x, yy]) => new THREE.Vector2(x, yy))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I(kit); kit.add('matte', g, color); }

// ---------------------------------------------------------------- villetta su pilotis (367672950)
// Piano terra chiuso solo nella parte sud (garage, finestre a nastro, condizionatore); a nord il primo piano sporge sul
// prato retto da due pilastri tondi. Il primo piano sporge anche di mezzo metro sul fronte strada. Scala esterna in
// muratura lungo il lato nord con il parapetto pieno, portoncino grigio scuro in cima, striscia verticale di pietra a
// spacco accanto, loggia a ovest con la ringhiera a tubi orizzontali. Tetto piano con la fascia sottile.
const PG = '#cbcbc6', PG2 = '#d3d3ce', ANT = '#45484b';
function pilotis(kit, bd) {
  const GH = 2.85, H = 6.15, OPEN = 5.0; // dal lato nord, 5 m di piano terra aperto
  const E = framesOf(PL);
  // poligono del piano terra chiuso: sud della pianta, con il fronte est arretrato di 0,5 m
  const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  const tW = (10.8 - OPEN) / 10.8, nW = lerp(PL[0], PL[1], tW), nE0 = lerp(PL[3], PL[2], tW);
  const inE = (p) => [p[0] - 0.49, p[1] - 0.08]; // 0,5 m verso ovest (normale del fronte est)
  const GF = [PL[0], nW, inE(nE0), inE(PL[3])];
  extrude(kit, GF, 0, GH, 'plaster', PG);
  extrude(kit, PL, GH, H, 'plaster', PG2);
  kit.base = new THREE.Matrix4(); flatRoof(kit, PL, H, { fascia: '#efefec', over: 0.35, th: 0.3, parapet: 0.1, top: '#6d6c68', soffit: '#e4e4e0' });
  // intradosso del primo piano sopra la parte aperta e sopra lo sbalzo est
  flatCap(kit, [nW, PL[1], PL[2], nE0], GH - 0.01, '#d2d2ce');
  flatCap(kit, [inE(PL[3]), PL[3], nE0, inE(nE0)], GH - 0.01, '#d2d2ce');
  // pilastri tondi
  for (const t of [0.12, 0.62]) { const p = lerp(lerp(PL[1], PL[2], t), lerp(nW, nE0, t), 0.28); const g = new THREE.CylinderGeometry(0.17, 0.17, GH, 16); geo(kit, 'plaster', g, '#e9e9e6', p[0], GH / 2, -p[1]); }
  // pavimento in lastre sotto la parte aperta
  flatCap(kit, [nW, PL[1], PL[2], nE0], 0.07, '#c9c6bd');
  // ---- facciate del piano terra chiuso
  const GFE = framesOf(GF);
  side(kit, GFE[3], GF[3], (u, L) => { // lato sud del piano terra
    plinth(kit, 0, L, 0.15, '#bdbdb8');
    win(kit, u(2.0), 1.85, 1.3, 0.45, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 1, sill: '#f4f4f2' });
    garage(kit, Math.min(u(4.3), u(6.6)), Math.max(u(4.3), u(6.6)), 2.2, '#f2f2f0', { pitch: 0.5 });
    kit.box('metal', '#d6d6d2', u(7.6) - 0.15, u(7.6) + 0.15, 1.9, 2.1, 0, 0.04); // presa d'aria
    lampW(kit, u(3.4), 2.3, '#3a3d40');
  });
  side(kit, GFE[2], GF[3], (u, L) => { // fronte est del piano terra (sotto lo sbalzo)
    plinth(kit, 0, L, 0.15, '#bdbdb8');
    garage(kit, Math.min(u(0.5), u(2.9)), Math.max(u(0.5), u(2.9)), 2.25, '#f2f2f0', { ribs: false, frame: '#e2e2de' }); // porta piana bianca
    for (const y of [1.0, 1.75]) win(kit, u(4.1), y, 1.15, 0.38, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 0, sill: '#f4f4f2', surround: { col: '#cfcfca', w: 0.08 } });
    ac(kit, u(4.1), 0.15, { col: '#f0f0ee', wall: false });
    kit.box('matte', '#efefec', u(3.2) - 0.25, u(3.2) + 0.25, 2.35, 2.6, 0, 0.14); kit.box('glass', '#ff7a1a', u(3.2) + 0.1, u(3.2) + 0.2, 2.4, 2.55, 0.14, 0.16); // sirena
    lampW(kit, u(1.7), 2.4, '#3a3d40');
  });
  side(kit, GFE[1], null, (u, L) => { win(kit, L * 0.35, 0.1, 2.2, 2.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#f2f2f0', closed: 0.2 }, mull: 1, sill: null }); door(kit, L * 0.78, 0.08, 0.9, 2.2, ANT); });
  side(kit, GFE[0], null, (u, L) => { win(kit, L / 2, 1.0, 1.1, 1.2, { frame: '#f4f4f2', shut: { type: 'roller', col: '#f2f2f0', closed: 0.3 } }); });
  // ---- primo piano
  const wr = (x, y, ww, hh, closed) => win(kit, x, y, ww, hh, { frame: '#f4f4f2', sill: '#f4f4f2', shut: { type: 'roller', col: '#f2f2f0', closed }, mull: 1, surround: { col: '#cfcfca', w: 0.06 } });
  side(kit, E[2], PL[3], (u, L) => { // fronte est (strada): due finestre con le tapparelle bianche
    wr(u(2.3), GH + 0.95, 1.3, 1.4, 0.35); wr(u(7.0), GH + 0.95, 1.2, 1.35, 0.1);
    pipe(kit, u(L - 0.15), 0, H, ANT);
  });
  side(kit, E[1], PL[2], (u, L) => { // fronte nord: portoncino in cima alla scala, striscia di pietra, finestre, loggia a ovest
    door(kit, u(1.25), GH + 0.02, 0.95, 2.25, '#5a5e62', { panels: false, bar: true, handle: '#c9cccf' });
    lampW(kit, u(1.95), GH + 2.2, '#3a3d40');
    const r = mulberry(2950), x0 = Math.min(u(2.25), u(2.75)), x1 = Math.max(u(2.25), u(2.75)); // pietra a spacco grigio-beige
    for (let y = GH + 0.25; y < H - 0.3; y += 0.14) for (let x = x0; x < x1 - 0.05;) { const w = 0.1 + r() * 0.18, xt = Math.min(x1, x + w); kit.box('matte', ['#a89e90', '#bdb4a6', '#968c80', '#cfc6b8', '#8a8478'][Math.floor(r() * 5)], x + 0.012, xt - 0.012, y + 0.012, y + 0.13, 0, 0.03 + r() * 0.02); x = xt; }
    wr(u(3.7), GH + 0.95, 1.1, 1.3, 0.2);
    const la = Math.min(u(6.0), u(L - 0.1)), lb = Math.max(u(6.0), u(L - 0.1));
    kit.box('dark', '#8e8e8a', la, lb, GH + 0.05, H - 0.4, -1.0, -0.98);
    kit.box('matte', PG2, la, lb, H - 0.42, H, -1.0, 0.01); kit.box('plaster', '#d2d2ce', la, lb, GH, GH + 0.05, -1.0, 0);
    french(kit, (la + lb) / 2, GH + 0.05, 1.5, 2.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#f2f2f0', closed: 0.5 } });
    rail(kit, la + 0.05, lb - 0.05, GH + 0.05, -0.05, 1.0, '#8a8e92', 'hbars');
    // scala in muratura: sale da ovest (u 5,3) verso est fino al pianerottolo davanti alla porta, parapetto pieno inclinato
    const n = 15, rise = GH / n, run = 0.27, uTop = 2.05, uBot = uTop + n * run, W1 = 1.1, sg = Math.sign(u(1) - u(0));
    for (let k = 0; k < n; k++) { const ua = uTop + k * run, y = GH - k * rise; kit.box('matte', '#ecebe7', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), 0, y, 0.05, W1); kit.box('matte', '#d9d8d3', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), y - 0.02, y, 0.05, W1 + 0.02); }
    kit.box('matte', '#ecebe7', Math.min(u(0.3), u(uTop)), Math.max(u(0.3), u(uTop)), 0, GH, 0.05, W1); // pianerottolo pieno
    const pts = [[uTop, GH], [uBot, 0], [uBot + 0.25, 0], [uBot + 0.25, 1.0], [uTop, GH + 1.0], [0.3, GH + 1.0], [0.3, GH]].map(([uu, y]) => [u(uu), y]);
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); g.translate(0, 0, W1); kit.add('plaster', g, '#f4f4f2'); void sg;
  });
  side(kit, E[3], PL[0], (u, L) => { // fronte sud: loggia all'angolo sud-ovest con la ringhiera a tubi, due finestre, pluviale
    const xa = Math.min(u(0.05), u(2.7)), xb = Math.max(u(0.05), u(2.7));
    kit.box('dark', '#8e8e8a', xa, xb, GH + 0.05, H - 0.4, -1.0, -0.98);
    kit.box('matte', PG2, xa, xb, H - 0.42, H, -1.0, 0.01); kit.box('plaster', '#c2c2bd', xa, xb, GH, GH + 0.05, -1.0, 0);
    french(kit, (xa + xb) / 2, GH + 0.05, 1.5, 2.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#f2f2f0', closed: 0.4 } });
    rail(kit, xa + 0.05, xb - 0.05, GH + 0.05, -0.05, 1.0, '#8a8e92', 'hbars');
    wr(u(4.9), GH + 0.95, 1.2, 1.35, 0.3); wr(u(7.5), GH + 0.95, 1.0, 1.35, 0.6); pipe(kit, u(3.9), 0, H, ANT);
  });
  side(kit, E[0], null, (u, L) => { wr(2.8, GH + 0.95, 1.1, 1.3, 0.5); wr(7.6, GH + 0.95, 1.1, 1.3, 0.5); });
  bd.h = H + 0.6; if (bd.collider) bd.collider.height = H;
}


// ================================================================ lato est
const BW = [[442.9, 268.4], [440.1, 268.1], [441.6, 256.1], [438.0, 255.7], [437.1, 262.6], [435.9, 262.5], [434.7, 272.5], [442.1, 273.4]]; // bungalow d'angolo
const B2 = [[443.6, 262.8], [445.4, 263.0], [446.1, 257.2], [441.5, 256.6], [440.1, 268.1], [442.9, 268.4]];                                // ala est del bungalow
const BG = [[451.3, 265.7], [452.4, 259.3], [448.0, 258.5], [446.4, 264.9]];                                                              // rimessa
const VC = [[431.2, 298.9], [429.5, 298.7], [428.7, 305.3], [437.0, 306.7], [438.9, 293.5], [432.4, 292.6]];                              // villa crema
const VC_C = [430.26, 292.3];                                                                                                             // spigolo del portico (pilastro)
const SA = [[450.5, 290.9], [448.5, 301.2], [459.2, 303.3], [461.2, 292.9]];                                                              // casa salmone
const LW = [[453.2, 335.4], [457.1, 312.0], [444.4, 309.9], [440.5, 333.3]];                                                              // casa bianca lunga
const BS = [[431.7, 339.3], [433.2, 329.6], [427.2, 328.6], [425.7, 338.3]];                                                              // casa beige, corpo sud
const BN = [[430.0, 349.6], [431.7, 339.3], [422.6, 337.8], [420.9, 348.1]];                                                              // casa beige, corpo nord
Object.assign(Z_IDS, { BW: 367676060, B2: 367674907, BG: 367672662, VC: 367674023, SA: 367672711, LW: 367672960, BS: 367672686, BN: 367673856 });

// ---------------------------------------------------------------- bungalow bianco d'angolo (367676060)
// Un piano intonacato bianco: corpo sud stretto col tetto a capanna (colmo nord-sud, timpano su via Fogazzaro), corpo
// nord col tetto a capanna di traverso (colmo est-ovest) e i travetti in legno scuro a vista sotto lo sporto, volume
// d'ingresso squadrato e più alto a filo strada (tetto piano col bordo), portoncino grigio nella rientranza.
const BWH = '#f1f0ec', RAFT = '#4a3a2e';
function bungalow(kit, bd) {
  const H = 3.0;
  extrude(kit, BW, 0, H, 'plaster', BWH);
  const BOX = [[437.1, 262.6], [435.9, 262.5], [435.5, 265.8], [437.6, 266.1]]; // volume d'ingresso più alto a filo strada
  extrude(kit, BOX, 0, 4.3, 'plaster', BWH);
  flatRoof(kit, BOX, 4.3, { fascia: '#f6f6f3', over: 0.06, th: 0.12, parapet: 0.0, fasciaH: 0.04, top: '#8a8884' });
  const RS = roof(kit, [[437.9, 255.7], [441.6, 256.1], [440.4, 266.4], [436.8, 266.0]], H + 0.05, { gable: true, eave: 0.75, pitch: 0.45, col: '#6a625a', fascia: '#3a2e26', wall: BWH, rafters: RAFT, gutter: '#4a4a48' });
  // corpo nord: tetto a una falda che scende verso nord, travi che sporgono a ovest, travetti sotto la gronda nord
  { const S0 = [435.5, 265.8], S1 = [442.6, 266.6], a = Math.atan2(S1[1] - S0[1], S1[0] - S0[0]), L = Math.hypot(S1[0] - S0[0], S1[1] - S0[1]);
    const D = 6.75, hi = 4.15, lo = H, ov = 0.8, sv = 0.45, sw = 1.25, sl = (hi - lo) / D, yAt = (z) => hi + sl * z; // z<0 verso nord
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(S0[0], 0, -S0[1]);
    for (const x of [0, L]) { // timpani triangolari alle due testate
      const s = new THREE.Shape([[0, H], [0, hi], [-D, lo]].map(([z, y]) => new THREE.Vector2(z, y)));
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x === 0 ? 0.2 : x, 0, 0); kit.add('plaster', g, BWH); }
    const z0 = -D - ov, z1 = 0.25, zc = (z0 + z1) / 2, len = Math.hypot(z1 - z0, sl * (z1 - z0));
    { const g = new THREE.BoxGeometry(L + sv + sw, 0.12, len); g.rotateX(-Math.atan(sl)); geo(kit, 'roof', g, '#6a625a', (L + sv - sw) / 2, yAt(zc) + 0.08, zc); }
    const ye = yAt(z0);
    kit.box('matte', '#3a2e26', -sw, L + sv, ye - 0.2, ye + 0.05, z0 - 0.05, z0);          // fascia nord
    for (const x of [-sw, L + sv]) { const g = new THREE.BoxGeometry(0.06, 0.24, len); g.rotateX(-Math.atan(sl)); geo(kit, 'matte', g, '#3a2e26', x, yAt(zc) - 0.02, zc); } // tavole di testata
    for (let z = -0.6; z >= -6.6; z -= 1.0) kit.box('matte', RAFT, -sw - 0.12, 0.3, yAt(z) - 0.2, yAt(z) - 0.06, z - 0.06, z + 0.06); // travi sporgenti a ovest
    for (let x = 0.3; x < L - 0.1; x += 0.6) kit.box('matte', RAFT, x - 0.05, x + 0.05, yAt(z0 + 0.1) - 0.16, yAt(z0 + 0.1) - 0.04, z0 + 0.05, -D + 0.1); // travetti sotto la gronda
    kit.box('matte', shade(RAFT, 1.08), 0, L, ye - 0.03, ye, z0, -D); { const g = new THREE.BoxGeometry(sw, 0.03, len); g.rotateX(-Math.atan(sl)); geo(kit, 'matte', g, shade(RAFT, 1.08), -sw / 2, yAt(zc) - 0.05, zc); } // tavolato sotto lo sporto ovest
    { const g = new THREE.CylinderGeometry(0.07, 0.07, L + sv + sw, 8, 1, true); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, '#4a4a48', (L + sv - sw) / 2, ye - 0.08, z0 - 0.08); }
    I(kit); }
  const RN = { top: 4.2 };
  const E = framesOf(BW);
  const wr = (x, y, w, h, closed) => win(kit, x, y, w, h, { frame: '#f4f4f2', sill: '#e2ded4', shut: { type: 'roller', col: '#d9d9d4', closed }, mull: 1, guide: '#cfcfca' });
  side(kit, E[3], BW[3], (u, L) => { // fronte ovest del corpo sud: finestra e portoncino grigio nella rientranza
    plinth(kit, 0, L, 0.18, '#d4d0c6'); wr(u(2.1), 0.95, 1.2, 1.35, 0.55);
    door(kit, u(5.2), 0.1, 1.0, 2.35, '#8a8c8e', { bar: true, side: 0.32, step: '#bfb8aa' });
    lampW(kit, u(6.0), 2.5, '#d8d8d4');
  });
  side(kit, E[5], BW[4], (u, L) => { // fronte ovest del volume alto e del corpo nord
    plinth(kit, 0, L, 0.18, '#d4d0c6'); wr(u(1.7), 0.95, 1.35, 1.4, 0.7); win(kit, u(6.2), 1.25, 0.6, 0.8, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 0 });
    kit.box('dark', '#606264', u(0.9) - 0.06, u(0.9) + 0.06, 3.4, 3.52, 0, 0.05); // sirena tonda dell'allarme
  });
  side(kit, E[6], BW[6], (u, L) => { plinth(kit, 0, L, 0.18, '#d4d0c6'); wr(u(2.4), 0.95, 1.2, 1.35, 0.5); win(kit, u(5.4), 1.25, 0.6, 0.8, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 0 }); pipe(kit, u(0.2), 0, H, '#4a4a48'); });
  side(kit, E[2], null, (u, L) => { plinth(kit, 0, L, 0.18, '#d4d0c6'); wr(L / 2, 0.95, 1.1, 1.3, 0.3); pipe(kit, 0.15, 0, H, '#4a4a48'); });
  side(kit, E[7], null, (u, L) => { wr(L / 2, 0.95, 1.0, 1.2, 0.5); });
  bd.h = Math.max(RS.top, RN.top) + 0.5; if (bd.collider) bd.collider.height = H;
}
function bungalowEst(kit, bd) { // ala est: stesso bianco, tetto a padiglione basso
  const H = 2.9; extrude(kit, B2, 0, H, 'plaster', BWH);
  const R = roof(kit, [[441.5, 256.6], [446.1, 257.2], [444.9, 268.6], [440.1, 268.1]], H + 0.05, { eave: 0.6, pitch: 0.35, col: '#6a625a', fascia: '#3a2e26', wall: BWH, gutter: '#4a4a48' });
  const E = framesOf(B2);
  side(kit, E[2], null, (u, L) => { plinth(kit, 0, L, 0.18, '#d4d0c6'); win(kit, L / 2, 0.95, 1.2, 1.3, { frame: '#f4f4f2', shut: { type: 'roller', col: '#d9d9d4', closed: 0.4 } }); });
  side(kit, E[1], null, (u, L) => { plinth(kit, 0, L, 0.18, '#d4d0c6'); french(kit, L / 2, 0.1, 1.3, 2.25, { frame: '#f4f4f2', shut: { type: 'roller', col: '#d9d9d4', closed: 0.3 } }); });
  side(kit, E[5], null, (u, L) => { plinth(kit, 0, L, 0.18, '#d4d0c6'); win(kit, L / 2, 0.95, 1.0, 1.2, { frame: '#f4f4f2', shut: { type: 'roller', col: '#d9d9d4', closed: 0.5 } }); });
  bd.h = R.top + 0.3; if (bd.collider) bd.collider.height = H;
}
function rimessa(kit, bd) { // garage della casa verde (foto f32): basculante bianco sotto la gonna di coppi, sopra la terrazza
  // col parapetto verde e il tetto a una falda in legno a vista che sale verso la casa
  const H = 2.9, SG = '#86a58a'; extrude(kit, BG, 0, H, 'plaster', SG);
  flatRoof(kit, BG, H, { fascia: '#e9ecdf', over: 0.1, th: 0.15, parapet: 0.0, top: '#b9a58e' });
  const E = framesOf(BG);
  side(kit, E[1], null, (u, L) => {
    garage(kit, 0.45, L - 0.45, 2.2, '#efefea', { windows: 4 });
    { const p = 0.4, d = 0.6, len = d / Math.cos(Math.atan(p)), g = new THREE.BoxGeometry(L + 0.3, 0.07, len); g.rotateX(Math.atan(p)); geo(kit, 'roof', g, '#b5603e', L / 2, H - d * p / 2 - 0.05, d / 2); kit.box('matte', '#e9ecdf', -0.15, L + 0.15, H - d * p - 0.2, H - d * p - 0.05, d - 0.04, d); }
    lampW(kit, L - 0.25, 2.3, '#3a3a38');
  });
  for (const i of [1, 2, 3]) { const e = E[i]; kit.base = e.M; kit.box('plaster', SG, 0, e.L, H + 0.15, H + 1.1, -0.18, 0); kit.box('matte', '#e9ecdf', -0.02, e.L + 0.02, H + 1.1, H + 1.16, -0.2, 0.02); I(kit); } // parapetto
  { const e = E[0], Wd = 4.6, hi = 5.6, lo = 4.5, z0 = 0.3, z1 = -(Wd + 0.5), sl = (hi - lo) / Wd, yAt = (z) => hi + sl * z; // falda in legno: alta verso la casa (est), bassa a ovest
    kit.base = e.M; const zc = (z0 + z1) / 2, len = Math.hypot(z0 - z1, sl * (z0 - z1));
    { const g = new THREE.BoxGeometry(e.L + 0.6, 0.1, len); g.rotateX(-Math.atan(sl)); geo(kit, 'roof', g, '#6a5a50', e.L / 2, yAt(zc) + 0.05, zc); }
    { const g = new THREE.BoxGeometry(e.L + 0.5, 0.03, len - 0.1); g.rotateX(-Math.atan(sl)); geo(kit, 'matte', g, '#8a5a34', e.L / 2, yAt(zc) - 0.03, zc); } // tavolato
    for (let x = -0.2; x < e.L + 0.3; x += 0.55) { const g = new THREE.BoxGeometry(0.08, 0.14, len); g.rotateX(-Math.atan(sl)); geo(kit, 'matte', g, '#6a4228', x, yAt(zc) - 0.12, zc); } // travetti
    for (const x of [-0.1, e.L + 0.1]) kit.box('matte', '#6a4228', x - 0.08, x + 0.08, H, yAt(z1 + 0.4), z1 + 0.3, z1 + 0.46); // pilastrini sul lato basso
    I(kit); }
  bd.h = 5.8; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- villa crema rialzata (367674023)
// Piano rialzato di 90 cm su uno zoccolo, intonaco crema graffiato; portico all'angolo sud-ovest sotto la falda con il
// pilastro quadrato, il portoncino bianco e la grande vetrata con la tenda a rullo; terrazza a sud con la ringhiera a
// tubi orizzontali in acciaio; scaletta dalla strada; tetto a padiglione in tegole scure con la gronda in rame.
const CR = '#ebe2c6', CR_LO = '#ddd2b2', CR_PIL = '#e6dcc0', STEEL = '#b9bec2';
function villaCrema(kit, bd) {
  const RF = 0.9, H = RF + 3.0;
  extrude(kit, VC, 0, RF, 'plaster', CR_LO);
  extrude(kit, VC, RF, H, 'plaster', CR);
  const ROOF = [VC_C, [428.7, 305.3], [437.0, 306.7], [438.9, 293.5]];
  const R = roof(kit, ROOF, H + 0.05, { eave: 0.75, pitch: 0.3, col: '#5e5048', fascia: '#3e3026', wall: CR, soffit: '#efe8d2', gutter: '#9a6a44' });
  chimney(kit, 434.8, 301.5, H, R.top + 1.0, { col: '#f2eee4', style: 'hood', cap: '#6a6c6e', w: 0.55, d: 0.55 });
  antenna(kit, 433.2, 303.8, R.top - 0.2, 2.6);
  // piattaforma rialzata: portico all'angolo, terrazza a sud e ballatoio lungo la strada, su muri bianchi con le prese d'aria tonde
  const PLAT = [[429.3, 286.7], [437.2, 287.8], [438.9, 293.5], [432.4, 292.6], [431.2, 298.9], [429.5, 298.7], [429.45, 298.2], [428.0, 298.2], [428.25, 296.0]];
  extrude(kit, PLAT, 0, RF, 'plaster', '#f0ede4'); flatCap(kit, PLAT, RF + 0.015, '#d9d4c8');
  for (const e of framesOf(PLAT)) { if (e.L < 3) continue; kit.base = e.M; for (let x = 1.2; x < e.L - 0.8; x += 2.4) { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.03, 14); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#3a3c3e', x, 0.45, 0.01); } I(kit); }
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(0.9, 6.5)).setPosition(VC_C[0], 0, -VC_C[1]); // pilastro quadrato del portico
  kit.box('plaster', CR_PIL, -0.22, 0.22, RF, H + 0.1, -0.22, 0.22); kit.box('matte', '#d9d0b4', -0.25, 0.25, RF, RF + 0.12, -0.25, 0.25); I(kit);
  // scala parallela alla strada: sei gradini che salgono verso sud fino al ballatoio, cancelletto bianco in fondo
  const YF = 300.0, RUN = 0.3, SX0 = 427.95, SX1 = 429.3;
  for (let k = 0; k < 6; k++) { const ya = YF - k * RUN, yb = ya - RUN; extrude(kit, [[SX0, yb], [SX1, yb], [SX1, ya], [SX0, ya]], 0, RF * (k + 1) / 6, 'matte', '#e8e2d2'); }
  gate(kit, null, [SX0, YF + 0.15], [SX1, YF + 0.15], 'bars', { col: '#f2f2ee', h: 1.0, solid: false });
  pier(kit, { addPolygon() {} }, SX0 - 0.2, YF + 0.3, 0, { w: 0.25, h: 1.25, col: '#f2f2ee', box: true });
  // ringhiere a tubi orizzontali in acciaio
  const steel = (A, B, y = RF) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); rail(kit, 0, L, y, 0, 1.0, STEEL, 'hbars', { step: 0.14, postStep: 1.2 }); I(kit); };
  steel([428.02, 298.15], [429.3, 286.75]); steel([429.3, 286.75], [437.2, 287.85]);
  I(kit); for (const x of [SX0 + 0.04, SX1 - 0.03]) { // corrimano inclinato della scala
    const len = Math.hypot(6 * RUN, RF), g = new THREE.BoxGeometry(0.05, 0.05, len); g.rotateX(-Math.atan2(RF, 6 * RUN)); geo(kit, 'metal', g, STEEL, x, 1.0 + RF / 2, -(YF - 3 * RUN));
    kit.box('metal', STEEL, x - 0.022, x + 0.022, 0, 1.0, -YF - 0.02, -YF + 0.02); }
  const E = framesOf(VC);
  const wr = (x, y, w, h, closed) => win(kit, x, y, w, h, { frame: '#f4f2ec', sill: '#e6dfcc', shut: { type: 'roller', col: '#eeebe2', closed }, mull: 1, guide: '#d6d2c6' });
  for (const e of E) { kit.base = e.M; kit.box('matte', '#cfc8b4', -0.02, e.L + 0.02, 0, 0.18, 0, 0.04); kit.box('matte', '#f2eee2', -0.02, e.L + 0.02, RF - 0.05, RF + 0.04, 0, 0.06); I(kit); } // zoccolo e fascia del piano
  side(kit, E[1], VC[1], (u, L) => { wr(u(3.3), RF + 0.9, 1.2, 1.35, 0.85); kit.box('matte', '#e9e9e6', u(2.2) - 0.06, u(2.2) + 0.06, RF + 2.45, RF + 2.6, 0, 0.18); kit.box('dark', '#2a2a2a', u(2.2) - 0.03, u(2.2) + 0.03, RF + 2.46, RF + 2.52, 0.18, 0.2); lampW(kit, u(1.0), RF + 2.3, '#d8d4ca'); win(kit, u(5.6), 0.25, 0.7, 0.35, { frame: '#f4f2ec', shut: { type: 'none' }, mull: 0, grate: '#6a6c6e' }); });
  side(kit, E[5], VC[5], (u, L) => { // parete del portico: vetrata con la tenda a rullo e portoncino bianco
    french(kit, u(2.4), RF, 2.1, 2.5, { frame: '#f4f2ec', shut: { type: 'roller', col: '#d8d6d0', closed: 0.95 }, mull: 1 });
    door(kit, u(5.0), RF, 1.1, 2.45, '#f4f4f2', { bar: true, side: 0.3, frame: '#e8e6e0', step: '#d9d4c8' });
    lampW(kit, u(5.9), RF + 2.3, '#d8d4ca');
  });
  side(kit, E[4], VC[4], (u, L) => { for (const x of [1.6, 4.4]) french(kit, u(x), RF, 1.5, 2.45, { frame: '#f4f2ec', shut: { type: 'roller', col: '#eeebe2', closed: 0.15 } }); });
  side(kit, E[2], null, (u, L) => { wr(2.3, RF + 0.9, 1.2, 1.35, 0.4); wr(6.2, RF + 0.9, 1.2, 1.35, 0.4); pipe(kit, 0.2, 0, R.e, '#9a6a44'); });
  side(kit, E[3], null, (u, L) => { for (const x of [2.4, 6.6, 10.8]) wr(x, RF + 0.9, 1.2, 1.35, 0.3); pipe(kit, L - 0.2, 0, R.e, '#9a6a44'); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- casa salmone sul retro (367672711)
function salmone(kit, bd) {
  const F = 2.95, H = 6.1, SAL = '#e3957f';
  extrude(kit, SA, 0, H, 'plaster', SAL);
  const R = roof(kit, SA, H + 0.05, { eave: 0.7, pitch: 0.38, col: '#ad5e40', fascia: '#efe6da', wall: SAL, soffit: '#f2ebe0', gutter: '#8a8c8c' });
  chimney(kit, 452.6, 297.2, H, R.top + 1.0, { col: '#f2ede4', cap: '#ad5e40', w: 0.55, d: 0.5 });
  const E = framesOf(SA);
  const wp = (x, y, w, h) => win(kit, x, y, w, h, { frame: '#f4f2ec', sill: '#efe6da', shut: { type: 'wood', col: '#6a4a30' }, mull: 1, surround: { col: '#f0dccd', w: 0.12 } });
  for (const e of E) { kit.base = e.M; band(kit, -0.02, e.L + 0.02, F, 0.18, '#f0dccd'); kit.box('matte', '#c9a796', -0.02, e.L + 0.02, 0, 0.35, 0, 0.04); I(kit); }
  side(kit, E[0], SA[0], (u, L) => { wp(u(2.6), F + 0.95, 1.1, 1.35); wp(u(7.6), F + 0.95, 1.1, 1.35); wp(u(2.6), 0.95, 1.1, 1.35); door(kit, u(5.6), 0.12, 1.0, 2.3, '#6a4a30', { glazed: true, surround: '#f0dccd' }); wp(u(8.4), 0.95, 1.1, 1.35); pipe(kit, u(0.2), 0, R.e, '#8a8c8c'); });
  for (const i of [1, 2, 3]) side(kit, E[i], null, (u, L) => { for (const x of [L * 0.27, L * 0.73]) { wp(x, 0.95, 1.1, 1.35); wp(x, F + 0.95, 1.1, 1.35); } });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- casa bianca lunga dietro il giardino incolto (367672960)
function biancaLunga(kit, bd) {
  const F = 2.9, H = 6.0, WH = '#eeede8';
  extrude(kit, LW, 0, H, 'plaster', WH);
  const R = roof(kit, LW, H + 0.05, { eave: 0.65, pitch: 0.26, col: '#6e665e', fascia: '#3a3632', wall: WH, gutter: '#e6e6e2' });
  chimney(kit, 447.6, 321.8, H, R.top + 1.2, { col: WH, style: 'slab', w: 0.9, d: 0.6 });
  chimney(kit, 449.9, 330.6, H, R.top + 0.7, { col: WH, style: 'slab', w: 0.5, d: 0.45 });
  // pannelli fotovoltaici sulla falda ovest, metà nord
  { const ob = R.ob; kit.base = ob.M; const z0 = -ob.W / 2 + 0.6, z1 = -0.5, pitch = 0.26, y0 = H + 0.05 + 0.12;
    for (let x = 0.5; x < ob.L / 2 - 0.8; x += 1.05) { const g = new THREE.BoxGeometry(1.0, 0.04, z1 - z0); g.rotateX(-Math.atan(pitch)); geo(kit, 'glass', g, '#1e2a3a', x + 0.5, y0 + (ob.W / 2 + (z0 + z1) / 2) * pitch, (z0 + z1) / 2); }
    I(kit); }
  const E = framesOf(LW);
  const wr = (x, y, w, h, closed) => win(kit, x, y, w, h, { frame: '#f4f4f2', sill: '#dcd8ce', shut: { type: 'roller', col: '#eeeeea', closed }, mull: 1, guide: '#cfcfca' });
  side(kit, E[2], LW[2], (u, L) => { // fronte ovest verso la via: due appartamenti
    plinth(kit, 0, L, 0.3, '#bdbab2');
    for (const [x, c] of [[2.4, 0.5], [6.3, 0.2], [13.4, 0.6], [17.2, 0.3], [21.3, 0.4]]) { wr(u(x), 0.95, 1.2, 1.35, c); wr(u(x), F + 0.95, 1.2, 1.35, c + 0.1); }
    door(kit, u(9.8), 0.12, 1.0, 2.3, '#7a5a3e', { panels: true }); win(kit, u(9.8), F + 1.2, 0.6, 1.0, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 0 });
    ac(kit, u(14.8), F + 0.6); ac(kit, u(4.3), 0.25, { wall: false }); pipe(kit, u(0.2), 0, R.e, '#e6e6e2'); pipe(kit, u(L - 0.2), 0, R.e, '#e6e6e2'); pipe(kit, u(11.8), 0, R.e, '#e6e6e2');
  });
  for (const i of [0, 1, 3]) side(kit, E[i], null, (u, L) => { plinth(kit, 0, L, 0.3, '#bdbab2'); for (let x = 2.2; x < L - 1.5; x += 4.2) { wr(x, 0.95, 1.2, 1.35, 0.4); wr(x, F + 0.95, 1.2, 1.35, 0.4); } });
  bd.h = R.top + 1.5; if (bd.collider) bd.collider.height = H;
}

// ---------------------------------------------------------------- casa beige d'angolo con via Marconi (367672686 + 367673856)
const BE = '#e2d6b8', BE_TR = '#efe6d2', BROLL = '#6a4a30', BRAIL = '#e4ddcc';
function beigeSud(kit, bd) {
  const F = 3.0, H = 6.0;
  extrude(kit, BS, 0, H, 'plaster', BE);
  const R = roof(kit, BS, H + 0.05, { eave: 0.7, pitch: 0.4, col: '#a05c44', fascia: '#4a3628', wall: BE, gutter: '#6a4a36' });
  const E = framesOf(BS);
  const wr = (x, y, w, h, closed, o = {}) => win(kit, x, y, w, h, { frame: '#efe9dc', sill: '#efe6d2', shut: { type: 'roller', col: BROLL, closed }, mull: 1, ...o });
  side(kit, E[2], BS[2], (u, L) => { // fronte ovest: due finestre con l'inferriata chiara, due portefinestre sul balcone lungo
    plinth(kit, 0, L, 0.35, '#cfc5ae');
    for (const x of [2.2, 6.6]) { wr(u(x), 0.95, 1.1, 1.3, 0.6, { grate: '#e4ddcc' }); french(kit, u(x), F, 0.9, 2.2, { frame: '#efe9dc', shut: { type: 'roller', col: BROLL, closed: 0.4 } }); }
    const xa = Math.min(u(0.6), u(L - 0.4)), xb = Math.max(u(0.6), u(L - 0.4));
    balcony(kit, xa, xb, F, 1.3, { slab: '#d2c8b0', rail: BRAIL, style: 'bars', step: 0.16, h: 1.0 });
    kit.box('matte', '#8a6a52', xa, xb, F - 0.16, F - 0.13, 1.2, 1.32); // ruggine sotto il bordo
    pipe(kit, u(0.15), 0, R.e, '#6a4a36');
  });
  side(kit, E[1], null, (u, L) => { plinth(kit, 0, L, 0.35, '#cfc5ae'); wr(L / 2, 0.95, 1.1, 1.3, 0.4); wr(L / 2, F + 0.9, 1.1, 1.3, 0.4); });
  side(kit, E[0], null, (u, L) => { plinth(kit, 0, L, 0.35, '#cfc5ae'); for (const x of [2.5, 7.3]) { wr(x, 0.95, 1.1, 1.3, 0.5); wr(x, F + 0.9, 1.1, 1.3, 0.5); } });
  bd.h = R.top + 0.4; if (bd.collider) bd.collider.height = H;
}
function beigeNord(kit, bd) {
  const F = 3.0, H = 6.3;
  extrude(kit, BN, 0, H, 'plaster', BE);
  const R = roof(kit, BN, H + 0.05, { eave: 0.75, pitch: 0.4, col: '#a05c44', fascia: '#4a3628', wall: BE, gutter: '#6a4a36' });
  chimney(kit, 427.2, 344.9, H, R.top + 1.3, { col: '#efe9dc', cap: '#a05c44', w: 0.55, d: 0.5 });
  chimney(kit, 424.4, 341.6, H, R.top + 0.9, { col: '#efe9dc', cap: '#a05c44', w: 0.5, d: 0.45 });
  antenna(kit, 426.0, 343.2, R.top - 0.2, 2.5);
  const E = framesOf(BN);
  const wr = (x, y, w, h, closed, o = {}) => win(kit, x, y, w, h, { frame: '#efe9dc', sill: '#efe6d2', shut: { type: 'roller', col: BROLL, closed }, mull: 1, ...o });
  side(kit, E[2], BN[2], (u, L) => { // fronte ovest: garage, finestra, ingresso nel portichetto; sopra il balcone lungo a sbarre chiare
    const pa = Math.min(u(6.2), u(9.7)), pb = Math.max(u(6.2), u(9.7)), pm = (pa + pb) / 2;
    plinth(kit, Math.min(u(0), u(6.2)), Math.max(u(0), u(6.2)), 0.35, '#cfc5ae'); plinth(kit, Math.min(u(9.7), u(L)), Math.max(u(9.7), u(L)), 0.35, '#cfc5ae');
    garage(kit, Math.min(u(0.7), u(3.3)), Math.max(u(0.7), u(3.3)), 2.25, '#5a3e2a', { pitch: 0.06 });
    wr(u(4.9), 0.95, 1.1, 1.3, 0.6, { grate: '#e4ddcc' });
    kit.box('dark', '#8a7f68', pa, pb, 0, 2.6, -1.0, -0.98); kit.box('plaster', BE, pa, pb, 2.6, F, -1.0, 0.0); kit.box('matte', '#cfc8b4', pa, pb, 0, 0.14, -1.0, 0.25);
    kit.box('plaster', BE, pa, pa + 0.02, 0, 2.6, -1.0, 0); kit.box('plaster', BE, pb - 0.02, pb, 0, 2.6, -1.0, 0); // spallette
    kit.base = kit.base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.98));
    door(kit, pm, 0.14, 1.0, 2.3, '#7a5236', { glazed: true }); kit.box('matte', '#d9d6cf', pm + 0.8, pm + 1.0, 1.5, 1.68, 0, 0.02); // targhetta senza nome
    kit.base = kit.base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.98));
    kit.box('glass', '#fff3d0', pm - 0.12, pm + 0.12, 2.55, 2.6, -0.6, -0.4); // plafoniera
    french(kit, u(2.0), F, 0.9, 2.2, { frame: '#efe9dc', shut: { type: 'roller', col: BROLL, closed: 0.45 } });
    wr(u(4.9), F + 0.9, 1.6, 1.3, 0.4, { grate: '#e4ddcc' });
    french(kit, u(7.6), F, 0.9, 2.2, { frame: '#efe9dc', shut: { type: 'roller', col: BROLL, closed: 0.5 } });
    win(kit, u(9.7), F + 1.2, 0.6, 0.9, { frame: '#efe9dc', sill: '#efe6d2', shut: { type: 'none' }, mull: 0 });
    const xa = Math.min(u(0), u(L)), xb = Math.max(u(0), u(L));
    balcony(kit, xa, xb, F, 1.3, { slab: '#d2c8b0', rail: BRAIL, style: 'bars', step: 0.16, h: 1.0 });
    kit.box('matte', '#8a6a52', xa, xb, F - 0.16, F - 0.13, 1.2, 1.32);
    pipe(kit, u(L - 0.15), 0, R.e, '#6a4a36');
  });
  side(kit, E[3], null, (u, L) => { plinth(kit, 0, L, 0.35, '#cfc5ae'); for (const x of [2.3, 6.9]) { wr(x, 0.95, 1.2, 1.3, 0.5); wr(x, F + 0.9, 1.2, 1.3, 0.4); } });
  side(kit, E[0], null, (u, L) => { plinth(kit, 0, L, 0.35, '#cfc5ae'); for (const x of [2.5, 7.8]) { wr(x, 0.95, 1.1, 1.3, 0.5); wr(x, F + 0.9, 1.1, 1.3, 0.5); } });
  side(kit, E[1], BN[2], (u, L) => { plinth(kit, Math.min(u(0), u(3.2)), Math.max(u(0), u(3.2)), 0.35, '#cfc5ae'); balcony(kit, Math.min(u(0.0), u(3.0)), Math.max(u(0.0), u(3.0)), F, 1.2, { slab: '#d2c8b0', rail: BRAIL, style: 'bars', step: 0.16 }); });
  bd.h = R.top + 1.4; if (bd.collider) bd.collider.height = H;
}

export const ZANELLA_CUSTOM = {
  [Z_IDS.YM]: gialla2, [Z_IDS.YW]: gialla1, [Z_IDS.GR]: grigia, [Z_IDS.WB]: biancaRetro, [Z_IDS.PL]: pilotis,
  [Z_IDS.BW]: bungalow, [Z_IDS.B2]: bungalowEst, [Z_IDS.BG]: rimessa, [Z_IDS.VC]: villaCrema, [Z_IDS.SA]: salmone,
  [Z_IDS.LW]: biancaLunga, [Z_IDS.BS]: beigeSud, [Z_IDS.BN]: beigeNord,
};

// ================================================================ lotti lungo la via (recinzioni, cancelli, cortili, alberi)
// H: streetHelpers della catena zanella (sd -1 = ovest). Le quote y (nord) individuano i tratti come nelle foto.
export function zanellaLot(o, H) {
  const { kit, col, scene, W2 } = o, { at } = H, r = mulberry(6786);
  const sOf = (y) => { let lo = 0, hi = o.chain.len; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (at(m, 0, 0).y < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  const FO = W2 + 0.42; // filo delle recinzioni, subito oltre il bordo dell'asfalto
  const P = (y, sd, off = FO) => { const q = at(sOf(y), sd, off); return [q.x, q.y]; };
  const run = (y0, y1, sd, off = FO) => { const out = [], s0 = sOf(y0), s1 = sOf(y1), n = Math.max(1, Math.ceil((s1 - s0) / 2)); for (let k = 0; k <= n; k++) { const q = at(s0 + (s1 - s0) * k / n, sd, off); out.push([q.x, q.y]); } return out; };
  const rotAt = (y) => { const q = at(sOf(y), 0, 0).q; return Math.atan2(q.ty, q.tx); };
  const ground = (pts, color, y = 0.06) => { if (isSurface(color)) return surface(o, pts, color, y); // prato, terra, ghiaia: texture del gioco
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const tree = (sp, x, y, Hh, w, c, light = 0.62, rr = 0.25) => { addTree(sp, x, -y, Hh, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });

  // ------------------------------------------------ lato ovest
  // casa gialla: ringhiera a piatti marrone ruggine davanti al portico, poi ringhiera a lance marrone scuro col cancelletto
  fence(kit, col, run(243.8, 259.4, -1), 'flatbars', { h: 1.0, col: '#7a4a38', kerb: { h: 0.2, col: '#bdb8ae' }, postStep: 2.1 });
  fence(kit, col, run(259.6, 263.65, -1), 'spear', { h: 1.15, col: '#3e2a20', kerb: { h: 0.25, col: '#bdb8ae' } });
  gate(kit, col, P(263.7, -1), P(264.8, -1), 'spear', { h: 1.15, col: '#3e2a20', y: 0.06 });
  fence(kit, col, run(264.85, 275.4, -1), 'spear', { h: 1.15, col: '#3e2a20', kerb: { h: 0.25, col: '#bdb8ae' } });
  { const A = P(275.5, -1), B = [402.0, 274.2]; fence(kit, col, [A, B], 'chain', { h: 1.2, kerb: { h: 0.12, col: '#bdb8ae' }, col: '#2e4a30' }); hedgeLine(kit, col, [B[0], B[1] - 0.15], [A[0] - 1.0, A[1] - 0.15], 1.9, 0.8, 'laurel'); }
  // cortile in ciottoli bianchi davanti al corpo a due piani e sotto il portico, vialetto dal cancelletto
  { const f0 = P(259.5, -1, FO), f1 = P(271.3, -1, FO); ground([[427.0, 259.5], f0, f1, [425.4, 271.3]], '#d6d2c8'); }
  { const f0 = P(249.6, -1, FO), f1 = P(259.5, -1, FO); ground([[428.9, 249.7], f0, f1, [427.5, 259.3]], '#cfc9bc'); }
  for (let y = 250.4; y < 258.8; y += 0.9) bush(...P(y, -1, FO + 0.6), 0.5 + r() * 0.3, 0.6, ['#5a8a3a', '#7a3a4a', '#6a9a40'][Math.floor(r() * 3)]); // aiuola dietro la ringhiera
  for (let y = 260.2; y < 271; y += 1.1) bush(...P(y, -1, FO + 0.5), 0.4 + r() * 0.3, 0.5, '#5a8a3a');
  // giardino dietro: palma nana, albero col glicine, i grandi alberi scuri
  tree('palm', 416.6, 242.8, 4.6, 0.9, '#5d7d35', 0.6);
  tree('broad', 413.8, 246.6, 10.5, 1.15, '#7a6a9a', 0.62, 0.35);   // grande albero avvolto dal glicine in fiore
  tree('deodar', 402.0, 258.0, 17, 1.2, '#3a5a3a', 0.5, 0.45);
  tree('broad', 405.5, 246.0, 13, 1.2, '#355a2e', 0.5, 0.4);
  tree('broad', 409.0, 268.5, 11, 1.0, '#4f7a34', 0.6, 0.35);

  // casa grigio-bianca: rete verde sul lotto della piscina, cancello carraio, ringhiera a greca su cordolo coi pilastrini in cemento
  fence(kit, col, run(275.7, 289.1, -1), 'chain', { h: 1.2, kerb: { h: 0.15, col: '#bdb8ae' }, col: '#2e4a30' });
  for (const y of [289.15, 292.65]) pier(kit, col, ...P(y, -1), rotAt(y), { w: 0.32, h: 1.35, col: '#c9c4ba', mat: 'matte' });
  gate(kit, col, P(289.4, -1), P(292.4, -1), 'bars', { h: 1.1, col: RUST, leaves: 2, greca: true, y: 0.08 });
  fence(kit, col, run(292.85, 302.45, -1), 'greca', { h: 0.8, col: RUST, kerb: { h: 0.4, col: '#c4c0b6', w: 0.26 }, postStep: 2.4 });
  for (let y = 295.2; y < 302; y += 2.4) pier(kit, col, ...P(y, -1), rotAt(y), { w: 0.3, h: 1.2, col: '#c9c4ba', mat: 'matte' });
  pier(kit, col, ...P(302.6, -1), rotAt(302.6), { w: 0.38, h: 1.45, col: '#e3a49a' });   // pilastro rosa del cancelletto
  gate(kit, col, P(302.85, -1), P(303.85, -1), 'bars', { h: 1.0, col: RUST, greca: true, y: 0.1 });
  pier(kit, col, ...P(304.1, -1), rotAt(304.1), { w: 0.38, h: 1.45, col: '#e3a49a', box: true, bell: true });
  fence(kit, col, run(304.35, 306.8, -1), 'greca', { h: 0.8, col: RUST, kerb: { h: 0.4, col: '#c4c0b6', w: 0.26 } });
  { const A = P(306.9, -1), B = [404.0, 305.0]; fence(kit, col, [A, B], 'chain', { h: 1.2, kerb: { h: 0.12, col: '#bdb8ae' }, col: '#2e4a30' }); }
  { const f0 = P(292.8, -1, FO), f1 = P(306.8, -1, FO); ground([[422.0, 293.4], f0, f1, [419.8, 306.5], [420.2, 304.0]], '#e2ded4'); } // ciottoli bianchi
  { const f0 = P(289.2, -1, FO), f1 = P(292.6, -1, FO); ground([f0, f1, [413.6, 291.9], [410.0, 291.2], [410.4, 287.6]], 'whiteGravel'); ground([[410.4, 287.6], [410.0, 291.2], [404.2, 290.3], [404.9, 282.5], [411.2, 283.4]], 'whiteGravel'); } // ghiaia del vialetto ai garage
  bush(421.0, 292.0, 1.6, 0.8, '#6a8a3a'); for (const [x, y] of [[420.9, 294.4], [421.3, 297.6], [420.5, 301.0]]) bush(x, y, 0.7, 0.6, '#5a8a3a'); // rosa e arbusti bassi
  // garage bianchi a tetto piano con le basculanti verdi e il pergolato col glicine
  { const GAR = [[404.9, 282.5], [411.2, 283.4], [410.4, 289.4], [404.1, 288.5]];
    extrude(kit, GAR, 0, 2.6, 'plaster', '#e9e7e0'); flatRoof(kit, GAR, 2.6, { fascia: '#efeee9', over: 0.12, th: 0.12, top: '#7a7670' });
    const E = framesOf(GAR);
    side(kit, E[1], GAR[1], (u, L) => { // fronte est sul cortile
      for (let k = 0; k < 12; k++) kit.box('matte', '#c9c6bc', u(0.3 + k * 0.5), u(0.3 + k * 0.5) + 0.25, 0.1, 0.6 + r() * 1.2, 0, 0.006); // muro macchiato
      garage(kit, Math.min(u(0.5), u(2.6)), Math.max(u(0.5), u(2.6)), 2.1, '#a9bca2', { pitch: 0.5, frame: '#8f9a8a' });
      garage(kit, Math.min(u(3.0), u(5.1)), Math.max(u(3.0), u(5.1)), 2.1, '#a9bca2', { pitch: 0.5, frame: '#8f9a8a' });
      door(kit, u(5.6), 0.05, 0.75, 2.05, '#b9cab0', { glazed: true });
    });
    for (const e of [E[0], E[2], E[3]]) { kit.base = e.M; plinth(kit, 0, e.L, 0.25, '#b9b6ad'); I(kit); }
    // pergolato sul lato nord, col glicine
    const pn = [[410.4, 289.4], [404.1, 288.5]];
    for (const [x, y] of [[410.2, 291.6], [404.0, 290.7]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('metal', '#5a5e60', -0.05, 0.05, 0, 2.5, -0.05, 0.05); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.08, 0.08, 0), 2.5); }
    for (const t of [0, 0.25, 0.5, 0.75, 1]) { const x = pn[0][0] + (pn[1][0] - pn[0][0]) * t, y = pn[0][1] + (pn[1][1] - pn[0][1]) * t; kit.base = new THREE.Matrix4().makeRotationY(-Math.atan2(2.2, 0.3)).setPosition(x, 0, -y); kit.box('metal', '#5a5e60', -0.03, 0.03, 2.45, 2.52, 0, 2.2); I(kit); }
    { const A = pn[0], B = pn[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(B[1] - A[1], B[0] - A[0])).setPosition(A[0], 0, -A[1]); // rampicante steso sulla pergola (verso nord, fino ai pali), a chiazze
      for (let x = 0; x < L - 0.3; x += 1.1 + r() * 0.6) hedgeBox(kit, x, Math.min(L, x + 0.9 + r() * 1.2), 2.5, 2.5 + 0.22 + r() * 0.12, 0.1 + r() * 0.5, 1.5 + r() * 0.7, 'wild', { ends: [true, true] });
      hedgeBox(kit, -0.3, 0.12, 0, 1.2 + (2.55 - 1.2) / 0.55, 2.0, 2.42, 'ivy', { ends: [true, true], dens: 0.8 }); I(kit); } // e il fusto lungo il palo
  }
  // piscina fuori terra blu, altalena a cavalletto con l'amaca, prato
  { const g = new THREE.CylinderGeometry(1.85, 1.85, 0.85, 28, 1, true); geo(kit, 'matte', g, '#2f78bc', 407.8, 0.45, -278.6);
    const w = new THREE.CircleGeometry(1.8, 28); w.rotateX(-Math.PI / 2); geo(kit, 'glass', w, '#5fb0d8', 407.8, 0.78, -278.6);
    const rim = new THREE.TorusGeometry(1.85, 0.05, 6, 28); rim.rotateX(Math.PI / 2); geo(kit, 'matte', rim, '#e9e9e6', 407.8, 0.88, -278.6);
    ground([[405.4, 276.2], [410.2, 276.2], [410.2, 281.0], [405.4, 281.0]], '#e9e6de', 0.055); col.addPolygon(boxPolyRot(407.8, -278.6, 1.8, 1.8, 0), 0.9);
    const SW = [414.4, 281.0], a = 0.35; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(SW[0], 0, -SW[1]);
    for (const x of [-1.5, 1.5]) for (const z of [-0.7, 0.7]) { const len = Math.hypot(0.7, 2.25), g2 = new THREE.CylinderGeometry(0.035, 0.035, len, 8); g2.rotateX(Math.sign(z) * Math.atan2(0.7, 2.25)); geo(kit, 'metal', g2, '#9a9ea2', x, 1.12, z / 2); }
    { const g2 = new THREE.CylinderGeometry(0.04, 0.04, 3.1, 8); g2.rotateZ(Math.PI / 2); geo(kit, 'metal', g2, '#9a9ea2', 0, 2.25, 0); }
    for (const x of [-0.5, 0.5]) kit.box('metal', '#8a8e92', x - 0.006, x + 0.006, 1.2, 2.25, -0.006, 0.006);
    kit.box('matte', '#5a7a5a', -0.55, 0.55, 0.85, 1.25, -0.25, 0.25); kit.box('matte', '#c9c2a8', -0.5, 0.5, 1.2, 1.25, -0.3, 0.3); // amaca
    I(kit); col.addPolygon(boxPolyRot(SW[0], -SW[1], 1.6, 0.8, a), 2.3); }
  hedgeLine(kit, col, [404.4, 274.6], [403.9, 281.9], 2.0, 0.9, 'laurel'); // siepe tra la piscina e la casa bassa sul retro
  tree('broad', 401.0, 289.8, 13, 1.2, '#4f7a30', 0.58, 0.4);   // grande quercia dietro i garage (foto z04)
  tree('pine', 393.6, 293.0, 13, 0.75, '#2f5a2e', 0.5); tree('pine', 396.2, 293.6, 12, 0.72, '#2f5a2e', 0.5); // cipressi
  tree('magnolia', 389.5, 296.5, 10, 1.15, '#2f5a2a', 0.5, 0.3);

  // villetta su pilotis: pannelli elettrosaldati antracite su cordolo, scorrevole col lampeggiante, pedonale con la cassetta
  fence(kit, col, run(307.2, 314.55, -1), 'mesh3d', { h: 1.25, col: ANT, kerb: { h: 0.3, col: '#c9c6bd', w: 0.24 } });
  pier(kit, col, ...P(314.6, -1), rotAt(314.6), { w: 0.2, h: 1.6, col: ANT, mat: 'metal', cap: ANT });
  gate(kit, col, P(314.75, -1), P(319.55, -1), 'sliding', { h: 1.5, col: '#3a3d40', flasher: true, y: 0.05 });
  fence(kit, col, run(319.9, 337.2, -1), 'mesh3d', { h: 1.25, col: ANT, kerb: { h: 0.3, col: '#c9c6bd', w: 0.24 } });
  gate(kit, col, P(337.3, -1), P(338.35, -1), 'mesh', { h: 1.25, col: ANT, y: 0.05 });
  pier(kit, col, ...P(338.55, -1), rotAt(338.55), { w: 0.32, h: 1.55, col: '#4a4d50', mat: 'metal', cap: '#3a3d40', box: true, bell: true });
  fence(kit, col, run(338.75, 347.6, -1), 'mesh3d', { h: 1.25, col: ANT, kerb: { h: 0.3, col: '#c9c6bd', w: 0.24 } }); // fino alla ciclabile di via Marconi
  { const f0 = P(307.2, -1, FO - 0.2), f1 = P(320.0, -1, FO - 0.2); ground([f0, f1, [417.0, 322.4], [408.7, 321.0], [405.0, 320.4], [404.4, 306.0]], 'gravel'); } // cortile in ghiaia
  for (let k = 0; k < 7; k++) { const t = k / 6, x = 417.9 + (412.0 - 417.9) * t, y = 338.0 + (334.8 - 338.0) * t; kit.base = new THREE.Matrix4().makeRotationY(0.5).setPosition(x, 0, -y); kit.box('matte', '#cdcac2', -0.3, 0.3, 0.04, 0.09, -0.3, 0.3); I(kit); } // lastre nel prato
  for (const [x, c] of [[408.6, '#e07a1a'], [409.3, '#8a8e92'], [410.0, '#2a5aa0']]) { kit.base = new THREE.Matrix4().makeRotationY(0.16).setPosition(x, 0, -320.3); kit.box('matte', c, -0.3, 0.3, 0, 1.05, -0.35, 0.35); kit.box('matte', shade(c, 0.8), -0.32, 0.32, 1.05, 1.1, -0.38, 0.38); I(kit); } // bidoni della differenziata
  hedgeLine(kit, col, [404.2, 307.0], [403.6, 349.0], 2.3, 1.0, 'laurel');
  tree('deodar', 398.0, 316.5, 18, 1.3, '#2f4a2e', 0.48, 0.5);  // cedro scuro a ovest del cortile
  tree('broad', 401.5, 327.0, 12, 1.1, '#3f6a2c', 0.55, 0.35);

  // ------------------------------------------------ lato est
  // bungalow d'angolo: ringhiera a lance scura sul cordolo di cemento, cancelletto, lastre in pietra fino al portoncino
  fence(kit, col, run(242.8, 259.75, 1), 'spear', { h: 1.0, col: '#2c2c2a', kerb: { h: 0.35, col: '#c9c6bd', w: 0.25 }, postStep: 2.2 });
  gate(kit, col, P(259.8, 1), P(260.8, 1), 'spear', { h: 1.0, col: '#2c2c2a', y: 0.36 });
  fence(kit, col, run(260.85, 272.3, 1), 'spear', { h: 1.0, col: '#2c2c2a', kerb: { h: 0.35, col: '#c9c6bd', w: 0.25 }, postStep: 2.2 });
  { const p = P(261.2, 1, FO + 0.35); kit.base = new THREE.Matrix4().makeRotationY(rotAt(261)).setPosition(p[0], 0, -p[1]); kit.box('metal', '#8a8e92', -0.2, 0.2, 0.9, 1.25, -0.12, 0.12); kit.box('metal', '#5a5e62', -0.03, 0.03, 0, 0.9, -0.03, 0.03); I(kit); } // cassetta delle lettere su paletto
  for (let k = 0; k < 9; k++) { const t = k / 8, x = P(260.3, 1, FO + 0.4)[0] + (437.3 - P(260.3, 1, FO + 0.4)[0]) * t, y = 260.3 + (r() - 0.5) * 0.35; kit.base = new THREE.Matrix4().makeRotationY(r() * 3).setPosition(x, 0, -y); kit.box('matte', ['#b9b0a0', '#a89e8e', '#c4bca8'][k % 3], -0.28, 0.28, 0.04, 0.08, -0.22, 0.22); I(kit); }
  { const p = P(251.2, 1, FO + 3.2); tree('broad', p[0], p[1], 4.2, 0.75, '#7a9a4a', 0.66, 0.15); } // albicocco dal tronco storto
  tree('broad', 443.6, 249.6, 5.2, 0.7, '#5a2430', 0.42, 0.15);    // pruno a foglia rossa
  bush(435.3, 268.6, 0.9, 0.6, '#5a7a50'); bush(436.0, 266.1, 0.6, 0.5, '#6a8a5a');
  // villa crema: rete verde bassa con gli oleandri, la magnolia, ingresso carraio aperto in porfido
  fence(kit, col, run(272.6, 280.4, 1), 'chain', { h: 1.0, kerb: { h: 0.2, col: '#c9c6bd' }, col: '#2e4a30' });
  { const A = P(272.5, 1), B = [446.0, 274.6]; fence(kit, col, [A, B], 'chain', { h: 1.2, kerb: { h: 0.1, col: '#c9c6bd' }, col: '#2e4a30' }); }
  for (const [y, h] of [[273.6, 2.8], [275.9, 3.1], [278.4, 2.7]]) { const p = P(y, 1, FO + 1.0); tree('bush', p[0], p[1], h, 1.0, '#4f7a3a', 0.5, 0.2); for (let k = 0; k < 7; k++) { kit.base = new THREE.Matrix4().makeTranslation(p[0] + (r() - 0.5) * 1.6, 0, -(p[1] + (r() - 0.5) * 1.6)); kit.box('matte', '#d8304a', -0.08, 0.08, 1.2 + r() * 1.4, 1.36 + r() * 1.4, -0.08, 0.08); I(kit); } } // oleandri in fiore
  { const p = P(276.8, 1, FO + 1.9); tree('magnolia', p[0], p[1], 9, 1.15, '#2f5a2a', 0.5, 0.3); }
  for (const y of [280.55, 285.75]) pier(kit, col, ...P(y, 1), rotAt(y), { w: 0.38, h: 1.2, col: '#f0ede4' });
  { const f0 = P(280.7, 1, FO - 0.3), f1 = P(285.6, 1, FO - 0.3); ground([f0, f1, [431.0, 286.7], [446.5, 288.6], [447.2, 283.0], [432.0, 281.5]], '#857a70'); }
  for (let k = 0; k < 40; k++) { const x = 432 + r() * 14, y = 281.8 + r() * 5.6 + (x - 432) * 0.11; kit.base = new THREE.Matrix4().makeRotationY(0.12).setPosition(x, 0, -y); kit.box('matte', ['#6f645c', '#857769', '#7c6d66', '#93877a'][k % 4], -0.2, 0.2, 0.06, 0.075, -0.2, 0.2); I(kit); } // cubetti
  for (const [x, y] of [[439.6, 287.6], [441.0, 288.0]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.32, 0.24, 0.5, 12); geo(kit, 'matte', g, '#b5643c', 0, 0.25, 0); I(kit); bush(x, y, 1.6, 0.55, '#4f7a34'); } // limoni in vaso
  tree('pine', 436.4, 288.4, 10, 0.55, '#2f5a2e', 0.5); tree('broad', 438.6, 283.2, 7, 1.0, '#3f6a30', 0.55, 0.25);
  tree('pine', 429.9, 307.9, 7, 1.05, '#3a6a34', 0.55, 0.3);       // ginepro alto all'angolo nord-ovest
  { const A = P(306.9, 1), B = [445.0, 309.3]; fence(kit, col, [A, B], 'chain', { h: 1.2, kerb: { h: 0.1, col: '#c9c6bd' }, col: '#2e4a30' }); }
  // giardino incolto della casa bianca lunga: rete coi paletti di cemento, prato alto coi paletti da vigna, cipresso con l'edera
  fence(kit, col, run(307.0, 321.0, 1), 'chain', { h: 1.1, kerb: { h: 0.0 }, col: '#8a8a84', mesh: '#5a6a5a', postStep: 2.4 });
  ground([P(309.5, 1, FO + 0.3), P(330, 1, FO + 0.3), [440.5, 333.3], [444.4, 309.9]], 'meadow', 0.05); // prato alto incolto
  for (let x = 431.5; x < 438.5; x += 1.6) for (let y = 311.0; y < 326; y += 2.1) { if (r() < 0.25) continue; kit.base = new THREE.Matrix4().makeTranslation(x + r() * 0.3, 0, -(y + r() * 0.3)); kit.box('matte', '#8a7050', -0.025, 0.025, 0, 1.1 + r() * 0.3, -0.025, 0.025); I(kit); }
  tree('pine', 437.4, 318.4, 7.5, 0.9, '#2f4a26', 0.45, 0.3);
  for (const [x, y, h] of [[432.6, 312.6, 2.6], [436.2, 322.6, 3.2], [432.4, 327.6, 2.4], [438.2, 312.0, 4.2], [439.0, 328.2, 3.6]]) bush(x, y, h, 1.2, '#5a873a', 0.55);
  tree('broad', 436.8, 311.4, 7, 1.0, '#6a8a3a', 0.6, 0.25);

  // lampioni sul lato ovest (foto 2023)
  for (const y of [278.5, 306.0, 340.5]) H.lamp(sOf(y), -1, W2 + 0.1); // sul bordo dell'asfalto, davanti alle recinzioni
}
