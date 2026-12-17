// Via Fogazzaro, tratto ovest (da via Verdi ai capannoni), casa per casa. Rilievo Street View aprile 2025 (panoramiche
// f24-f42) e ortofoto; foto usate solo come riferimento visivo, nessun nome privato. Ogni casa ha il suo costruttore;
// casekit.js dà solo i pezzi minuti. fogazzaroLot disegna recinzioni, cancelli, giardini, alberi e il vigneto.
// Lato sud (sd -1 sulla catena che corre verso ovest), da est a ovest:
//  - siepe d'edera incolta davanti al vigneto (stile di zona), cancello zincato del cortile a x 431-435;
//  - casa bianca col portico ad archi e la terrazza (367671349) e l'annesso bianco dietro (367673976);
//  - bungalow beige col portico d'angolo (367674713) sul prato rialzato con la ringhiera a tubi;
//  - (case GRATA e BOX di via Verdi: verdi2/verdi3).
// Lato nord (sd 1):
//  - casa arancione dei garage verdi (367672671), casa crema a due piani e sottotetto (367673143);
//  - casa verde col portale vetrato e la scala esterna (367670186);
//  - a ovest di via Zanella il lungo muro di cemento con i licheni e il giardino boscoso dietro.
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { addRaised } from './underpass.js';
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
import { surface, isSurface, vineRow, I, geo, shade, framesOf, fromEnd, extrude, obOf, win, french, door, garage, rail, balcony, plinth, band, pipe, lampW, ac,
  roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine } from './casekit.js';

const side = (kit, e, P0, fn) => { kit.base = e.M; fn(fromEnd(e, P0 ?? e.A), e.L); I(kit); };
// rettangolo del tetto girato di 90°: colmo lungo il lato corto (timpano verso la strada)
const turn = (ob) => { const ux = -ob.uz, uz = ob.ux; return { ...ob, L: ob.W, W: ob.L, ux, uz, M: new THREE.Matrix4().makeRotationY(Math.atan2(-uz, ux)).setPosition(ob.cx, 0, ob.cz) }; };
const flatCap = (kit, ptsData, y, color, mat = 'matte') => { const g = new THREE.ShapeGeometry(new THREE.Shape(ptsData.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I(kit); kit.add(mat, g, color); };
// falda di coppi a sbalzo (tettoia a "gonna") nella terna di facciata, da x0 a x1, attacco a quota y, sporgenza d
function skirt(kit, x0, x1, y, d, o = {}) {
  const p = o.pitch ?? 0.4, len = d / Math.cos(Math.atan(p)), g = new THREE.BoxGeometry(x1 - x0, 0.07, len); g.rotateX(Math.atan(p));
  geo(kit, 'roof', g, o.col ?? '#b0603e', (x0 + x1) / 2, y - d * p / 2 + 0.04, d / 2);
  kit.box('matte', o.fascia ?? '#5a3a2a', x0, x1, y - d * p - 0.14, y - d * p + 0.02, d - 0.04, d + 0.01);
  if (o.gutter !== false) { const c = new THREE.CylinderGeometry(0.06, 0.06, x1 - x0, 8, 1, true); c.rotateZ(Math.PI / 2); geo(kit, 'metal', c, o.gutter ?? '#6a4a36', (x0 + x1) / 2, y - d * p - 0.06, d + 0.07); }
}
// muro del portico con n archi ribassati tra x0 e x1 (pilastri e spicchi sopra gli archi)
function arcade(kit, x0, x1, n, o = {}) {
  const Ht = o.h ?? 3.05, pw = o.pier ?? 0.42, sp = o.spring ?? 2.25, rise = o.rise ?? 0.45, d = o.depth ?? 0.4, c = o.col ?? '#f2f0ea';
  const span = (x1 - x0 - (n + 1) * pw) / n;
  for (let k = 0; k <= n; k++) { const a = x0 + k * (span + pw); kit.box('plaster', c, a, a + pw, 0, Ht, -d, 0); kit.box('matte', shade(c, 0.93), a - 0.02, a + pw + 0.02, 0, 0.12, -d - 0.02, 0.02); }
  for (let k = 0; k < n; k++) {
    const a = x0 + pw + k * (span + pw), b = a + span, cx = (a + b) / 2, R = (span * span / 4 + rise * rise) / (2 * rise), cy = sp + rise - R;
    const t0 = Math.atan2(sp - cy, a - cx), t1 = Math.atan2(sp - cy, b - cx), pts = [[a, Ht], [a, sp]];
    for (let i = 1; i < 12; i++) { const t = t0 + (t1 - t0) * i / 12; pts.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]); }
    pts.push([b, sp], [b, Ht]);
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d); kit.add('plaster', g, c);
  }
}
// pietra a spacco irregolare su un riquadro di facciata
function stones(kit, x0, x1, y0, y1, seed, cols) {
  const r = mulberry(seed);
  for (let y = y0; y < y1 - 0.05; y += 0.16) for (let x = x0; x < x1 - 0.05;) { const w = 0.14 + r() * 0.26, xt = Math.min(x1, x + w); kit.box('matte', cols[Math.floor(r() * cols.length)], x + 0.012, xt - 0.012, y + 0.012, Math.min(y1, y + 0.155), 0, 0.025 + r() * 0.02); x = xt; }
}
// canna fumaria in acciaio o nera con il cappello
function flue(kit, x, y, y0, h, col = '#2a2a2a') { I(kit); const g = new THREE.CylinderGeometry(0.08, 0.08, h - y0, 10); geo(kit, 'metal', g, col, x, (y0 + h) / 2, -y); const c = new THREE.ConeGeometry(0.18, 0.16, 10); geo(kit, 'metal', c, col, x, h + 0.1, -y); }
function dish(kit, x, y, y0) { I(kit); kit.box('metal', '#9a9ea2', x - 0.03 + 0, x + 0.03, y0, y0 + 0.9, -y - 0.03, -y + 0.03); const g = new THREE.CylinderGeometry(0.32, 0.32, 0.05, 16); g.rotateX(Math.PI / 2 - 0.5); geo(kit, 'metal', g, '#e8e8e4', x, y0 + 1.0, -y + 0.1); }

// ================================================================ lato sud
// ---------------------------------------------------------------- casa bianca col portico ad archi (367671349)
// Due piani intonacati bianchi, tetto a capanna in coppi col timpano sulla strada e i travetti a vista; davanti il
// portico a quattro archi ribassati (pavimento scuro, barbecue in mattoni, finestre con l'inferriata) coperto dalla
// terrazza col parapetto pieno e la gonna di coppi; sul fronte est il balcone in ferro lavorato e la pietra a spacco.
const A1_BODY = [[426.69, 228.33], [428.0, 219.7], [415.1, 217.7], [413.79, 226.43]];
const A1_PORT = [[413.79, 226.43], [426.69, 228.33], [426.3, 230.9], [413.4, 229.0]];
export const F_IDS = { ARCHI: 367671349, ANNESSO: 367673976, BEIGE: 367674713, VERDE: 367670186, CREMA: 367673143, ARANCIO: 367672671 };
function archi(kit, bd) {
  const F = 3.05, H = 6.25, WH = '#f1efe8', TR = '#e2ddd2', BRN = '#6a4a30', IRON = '#34363a';
  extrude(kit, A1_BODY, 0, H, 'plaster', WH);
  const R = roof(kit, A1_BODY, H + 0.05, { ob: turn(obOf(A1_BODY)), gable: true, eave: 0.85, pitch: 0.42, col: '#a8573c', fascia: '#5a3a2a', wall: WH, rafters: '#6a4a36', gutter: '#6a4a36' });
  chimney(kit, 421.6, 224.4, H, R.top + 1.0, { col: WH, cap: '#9a5a40', w: 1.0, d: 0.7 });
  chimney(kit, 425.2, 226.2, H, R.top - 0.4, { col: '#c0603e', cap: '#9a5a40', w: 0.4, d: 0.4 });
  antenna(kit, 420.6, 222.0, R.top - 0.3, 2.4);
  const wr = (x, y, w, h, closed, o = {}) => win(kit, x, y, w, h, { frame: '#f4f2ec', sill: TR, shut: { type: 'roller', col: '#e9e6de', closed }, mull: 1, ...o });
  const EB = framesOf(A1_BODY), EP = framesOf(A1_PORT);
  // fronte sotto il portico e primo piano dietro la terrazza
  side(kit, EB[3], A1_BODY[3], (u, L) => {
    win(kit, u(2.0), 0.95, 1.3, 1.4, { frame: '#f4f2ec', sill: TR, shut: { type: 'none' }, mull: 1, grate: '#3a3a3a' });
    door(kit, u(6.3), 0.12, 1.0, 2.3, '#f4f4f2', { glazed: true, frame: '#e6e4de' });
    win(kit, u(11.2), 0.95, 1.1, 1.4, { frame: '#f4f2ec', sill: TR, shut: { type: 'none' }, mull: 1, grate: '#3a3a3a' });
    { const x = u(8.9); kit.box('brick', '#a8583a', x - 0.75, x + 0.75, 0, 1.0, 0, 0.6); kit.box('matte', '#d8d2c4', x - 0.8, x + 0.8, 0.95, 1.02, 0, 0.65); kit.box('dark', '#2a2420', x - 0.45, x + 0.45, 1.02, 1.6, 0.05, 0.06); kit.box('plaster', '#e8e4da', x - 0.7, x + 0.7, 1.6, F, 0, 0.55); } // barbecue
    lampW(kit, u(4.4), 2.4, '#3a3a38');
    wr(u(2.0), F + 1.15, 1.1, 1.3, 0.1); wr(u(10.8), F + 1.15, 1.0, 1.3, 0.3);
    wr(u(6.5), F + 1.2, 0.85, 1.25, 0.05);
    kit.base = kit.base.clone().multiply(new THREE.Matrix4().makeTranslation(u(6.5), F + 2.6, 0)); // tettuccio in lamiera sulla finestra centrale
    { const g = new THREE.BoxGeometry(1.3, 0.04, 0.6); g.rotateX(0.35); geo(kit, 'metal', g, '#4a4c4e', 0, 0, 0.3); for (const sx of [-0.55, 0.55]) kit.box('metal', '#4a4c4e', sx - 0.015, sx + 0.015, -0.25, 0.0, 0.02, 0.5); }
    kit.base = EB[3].M; kit.box('dark', '#5a5650', u(6.5) - 0.15, u(6.5) + 0.15, R.e + 1.35, R.e + 1.62, 0, 0.03); // presa d'aria nel timpano
  });
  // portico: archi sui tre lati, pavimento scuro, solaio della terrazza, gonna di coppi, parapetto pieno
  flatCap(kit, A1_PORT, 0.13, '#5f5d5a');
  extrude(kit, A1_PORT.map((p) => p), F, F + 0.22, 'plaster', WH);
  side(kit, EP[2], null, (u, L) => { arcade(kit, 0, L, 4, { h: F, col: WH }); skirt(kit, -0.45, L + 0.45, F + 0.12, 0.55, { col: '#a8573c' }); kit.box('plaster', WH, 0, L, F + 0.22, F + 1.12, -0.2, 0); kit.box('matte', TR, -0.02, L + 0.02, F + 1.12, F + 1.18, -0.24, 0.03); });
  side(kit, EP[1], null, (u, L) => { arcade(kit, 0, L, 1, { h: F, col: WH, rise: 0.5 }); skirt(kit, -0.45, L + 0.45, F + 0.12, 0.55, { col: '#a8573c' }); kit.box('plaster', WH, 0, L, F + 0.22, F + 1.12, -0.2, 0); kit.box('matte', TR, -0.02, L + 0.02, F + 1.12, F + 1.18, -0.24, 0.03); });
  side(kit, EP[3], null, (u, L) => { arcade(kit, 0, L, 1, { h: F, col: WH, rise: 0.5 }); skirt(kit, -0.45, L + 0.45, F + 0.12, 0.55, { col: '#a8573c' }); kit.box('plaster', WH, 0, L, F + 0.22, F + 1.12, -0.2, 0); kit.box('matte', TR, -0.02, L + 0.02, F + 1.12, F + 1.18, -0.24, 0.03); });
  // fronte est: finestre con l'inferriata, condizionatori, pietra a spacco all'angolo, balcone in ferro lavorato
  side(kit, EB[0], A1_BODY[0], (u, L) => {
    plinth(kit, 0, L, 0.2, '#cfcac0');
    const xs = Math.min(u(0), u(2.4)), xe = Math.max(u(0), u(2.4)); stones(kit, xs, xe, 0.0, 1.45, 1349, ['#cdbf9e', '#bfae8a', '#d9ccae', '#b5a383']);
    win(kit, u(1.3), 0.95, 0.9, 1.4, { frame: '#f4f2ec', sill: TR, shut: { type: 'none' }, mull: 0, grate: '#3a3a3a' });
    win(kit, u(3.7), 0.95, 1.0, 1.4, { frame: '#f4f2ec', sill: TR, shut: { type: 'none' }, mull: 1, grate: '#3a3a3a' });
    ac(kit, u(4.9), 1.9); ac(kit, u(5.8), 1.9);
    win(kit, u(6.6), 0.95, 1.0, 1.4, { frame: '#f4f2ec', sill: TR, shut: { type: 'none' }, mull: 1, grate: '#3a3a3a' });
    door(kit, u(8.0), 0.12, 0.9, 2.2, BRN, { panels: true });
    french(kit, u(1.6), F, 1.0, 2.25, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e9e6de', closed: 0.1 } });
    wr(u(3.9), F + 0.95, 1.0, 1.3, 0.4); wr(u(5.8), F + 0.95, 1.0, 1.3, 0.5); wr(u(7.6), F + 0.95, 0.9, 1.3, 0.6);
    const ba = Math.min(u(0.0), u(6.4)), bb = Math.max(u(0.0), u(6.4));
    balcony(kit, ba, bb, F + 0.2, 1.15, { slab: '#ebe8e0', rail: IRON, style: 'greca', h: 1.05 });
    ac(kit, u(6.9), F + 1.9);
    pipe(kit, u(0.3), 0, R.e, '#6a4a36'); pipe(kit, u(L - 0.2), 0, R.e, '#6a4a36');
  });
  side(kit, EB[1], null, (u, L) => { plinth(kit, 0, L, 0.2, '#cfcac0'); for (const x of [2.5, 6.5, 10.5]) { wr(x, 0.95, 1.0, 1.3, 0.5); wr(x, F + 0.95, 1.0, 1.3, 0.5); } });
  side(kit, EB[2], null, (u, L) => { plinth(kit, 0, L, 0.2, '#cfcac0'); for (const x of [2.3, 6.2]) { wr(x, 0.95, 1.0, 1.3, 0.4); wr(x, F + 0.95, 1.0, 1.3, 0.4); } pipe(kit, L - 0.2, 0, R.e, '#6a4a36'); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- annesso bianco a tetto piano dietro la casa ad archi (367673976)
const A2 = [[426.7, 211.0], [426.9, 209.5], [431.7, 210.2], [432.3, 206.7], [423.2, 205.3], [422.4, 210.3]];
function annesso(kit, bd) {
  const H = 3.0; extrude(kit, A2, 0, H, 'plaster', '#eeede8');
  flatRoof(kit, A2, H, { fascia: '#f2f1ec', over: 0.12, th: 0.15, parapet: 0.25, top: '#7a766e' });
  const E = framesOf(A2);
  side(kit, E[5], null, (u, L) => { plinth(kit, 0, L, 0.2, '#cfcac0'); door(kit, 1.2, 0.1, 0.9, 2.2, '#7a5a3e', { panels: true }); win(kit, 3.2, 1.1, 0.9, 1.1, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e6e2d8', closed: 0.5 } }); });
  side(kit, E[1], null, (u, L) => { garage(kit, 0.8, Math.min(L - 0.6, 3.3), 2.2, '#c9c6c0', { pitch: 0.12 }); });
  bd.h = H + 0.4; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- bungalow beige col portico d'angolo (367674713)
// Un piano su un basamento di 60 cm (il prato è rialzato), intonaco giallo paglia, grandi vetrate coi telai in legno
// scuro, tetto a padiglione basso in coppi con lo sporto profondo e la fascia marrone; portico all'angolo nord-est
// con i pilastri quadrati, quello d'angolo coperto d'edera; comignolo in cotto, due canne nere, parabola.
const BB = [[386.6, 219.9], [391.2, 226.6], [394.8, 227.2], [400.1, 223.1], [402.3, 211.1], [388.5, 208.7]];
const BB_W = [[387.2, 219.6], [391.6, 225.7], [393.2, 226.0], [393.9, 224.2], [398.4, 220.7], [400.4, 220.3], [402.3, 211.1], [388.5, 208.7]]; // pareti sotto la gronda (OSM segue il tetto)
const BB_P = [[393.2, 226.0], [394.8, 226.3], [399.7, 222.6], [400.4, 220.3], [398.4, 220.7], [393.9, 224.2]];
function bungalowBeige(kit, bd) {
  const FL = 0.6, H = FL + 2.95, WALL = '#e3d8a8', FR = '#4a3224';
  extrude(kit, BB_W, 0, FL, 'plaster', '#cfc6a2'); extrude(kit, BB_W, FL, H, 'plaster', WALL);
  extrude(kit, BB_P, 0, FL, 'plaster', '#cfc6a2'); flatCap(kit, BB_P, FL + 0.015, '#b9a98a');
  const R = roof(kit, BB, H + 0.05, { eave: 1.1, pitch: 0.33, col: '#9a5038', fascia: '#4a3020', wall: WALL, soffit: '#d9cfa8', gutter: '#5a4030', fasciaH: 0.28 });
  chimney(kit, 391.4, 219.2, H, R.top + 0.7, { col: '#b5603e', cap: '#8a4a32', w: 0.45, d: 0.45 });
  flue(kit, 394.4, 218.4, H, R.top + 0.9); flue(kit, 397.0, 217.6, H, R.top + 0.5);
  dish(kit, 395.6, 219.6, R.top - 0.5); antenna(kit, 393.0, 217.0, R.top - 0.3, 2.6);
  for (const [x, y] of [[394.6, 226.15], [399.55, 222.65]]) { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(-4.1, 5.3)).setPosition(x, 0, -y); kit.box('plaster', WALL, -0.19, 0.19, FL, H, -0.19, 0.19); I(kit); }
  { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(-4.1, 5.3)).setPosition(399.55, 0, -222.65); hedgeBox(kit, -0.45, 0.45, 0, H + 0.2, -0.45, 0.45, 'ivy'); I(kit); } // pilastro d'angolo sotto l'edera
  const big = (x, y, w, h) => win(kit, x, y, w, h, { frame: FR, sill: '#cfc6a2', shut: { type: 'none' }, mull: Math.max(1, Math.round(w / 0.8) - 1), glass: '#26302e' });
  const E = framesOf(BB_W);
  side(kit, E[3], BB_W[3], (u, L) => { // parete di fondo del portico: portafinestra e vetrata
    french(kit, u(1.7), FL, 2.0, 2.3, { frame: FR, shut: { type: 'none' }, mull: 2, glass: '#26302e' });
    big(u(4.6), FL + 0.5, 2.2, 1.8); lampW(kit, u(3.2), FL + 2.3, '#3a3a38');
  });
  side(kit, E[0], BB_W[0], (u, L) => { plinth(kit, 0, L, FL, '#cfc6a2'); big(u(2.4), FL + 0.85, 1.6, 1.4); big(u(5.6), FL + 0.85, 1.8, 1.4); });
  side(kit, E[1], null, (u, L) => { big(L / 2, FL + 0.85, 1.0, 1.4); });
  side(kit, E[5], null, (u, L) => { plinth(kit, 0, L, FL, '#cfc6a2'); for (const x of [2.0, 5.4, 8.4]) big(x, FL + 0.85, 1.3, 1.3); });
  side(kit, E[6], null, (u, L) => { plinth(kit, 0, L, FL, '#cfc6a2'); for (const x of [2.5, 7.0, 11.0]) big(x, FL + 0.85, 1.2, 1.3); });
  side(kit, E[7], null, (u, L) => { plinth(kit, 0, L, FL, '#cfc6a2'); big(3.5, FL + 0.85, 1.2, 1.3); door(kit, 7.6, FL, 0.9, 2.2, FR, { panels: true }); });
  bd.h = R.top + 1.0; if (bd.collider) bd.collider.height = H;
}

// ================================================================ lato nord
// ---------------------------------------------------------------- casa verde col portale vetrato (367670186)
// Intonaco verde salvia, tetto a padiglione basso coi pannelli solari. Sulla strada il corpo avanzato inquadrato da due
// lesene verde scuro a tutta altezza: portafinestra in basso, vetrata col balconcino nero e sopraluce in alto. A est,
// arretrata, la parete con la finestra a rombo in vetrocemento, il riquadro di vetrocemento a terra e la scala
// esterna in muratura che sale al pianerottolo del primo piano; finestre bianche con le tapparelle e i balconcini neri.
const G_MAIN = [[450.2, 271.5], [454.3, 272.3], [454.1, 273.4], [464.5, 275.2], [465.7, 268.3], [463.8, 268.0], [464.6, 263.5], [457.2, 262.3], [451.97, 261.4]];
const G_PORT = [[452.7, 257.2], [458.2, 258.2], [457.2, 262.3], [451.97, 261.4]];
const SAGE = '#86a58a', SAGE_D = '#6f9478';
function verde(kit, bd) {
  const F = 3.0, H = 6.2;
  extrude(kit, G_MAIN, 0, H, 'plaster', SAGE); extrude(kit, G_PORT, 0, H, 'plaster', SAGE);
  const R = roof(kit, G_MAIN, H + 0.05, { eave: 0.7, pitch: 0.3, col: '#7a5a48', fascia: '#e9ecdf', wall: SAGE, gutter: '#e6e6e2' });
  const RP = roof(kit, G_PORT, H + 0.15, { eave: 0.6, pitch: 0.3, col: '#7a5a48', fascia: '#e9ecdf', wall: SAGE, gutter: '#e6e6e2' });
  { const ob = R.ob; if (Math.abs(ob.ux) > Math.abs(ob.uz)) { kit.base = ob.M; const sz = ob.ux > 0 ? 1 : -1, pitch = 0.3, y0 = H + 0.05 + 0.1; // pannelli sulla falda sud
    for (let x = -ob.L / 2 + 1.2; x < ob.L / 2 - 2.0; x += 1.05) { const z0 = sz * 0.6, z1 = sz * (ob.W / 2 - 0.4), zc = (z0 + z1) / 2, g = new THREE.BoxGeometry(1.0, 0.04, Math.abs(z1 - z0)); g.rotateX(sz * Math.atan(pitch)); geo(kit, 'glass', g, '#1e2a3a', x + 0.5, y0 + (ob.W / 2 - Math.abs(zc)) * pitch, zc); }
    I(kit); } }
  antenna(kit, 458.0, 269.0, R.top - 0.3, 2.4);
  const wr = (x, y, w, h, closed, o = {}) => win(kit, x, y, w, h, { frame: '#f4f4f0', sill: '#e9ecdf', shut: { type: 'roller', col: '#efefea', closed }, mull: 1, ...o });
  const EP = framesOf(G_PORT), E = framesOf(G_MAIN);
  side(kit, EP[0], G_PORT[0], (u, L) => { // portale sulla strada
    for (const x of [0.25, L - 0.25]) kit.box('plaster', SAGE_D, u(x) - 0.28, u(x) + 0.28, 0, H + 0.1, 0, 0.18);
    kit.box('plaster', SAGE_D, Math.min(u(0), u(L)), Math.max(u(0), u(L)), H - 0.35, H + 0.1, 0, 0.18);
    kit.box('matte', '#e9ecdf', Math.min(u(0.55), u(L - 0.55)), Math.max(u(0.55), u(L - 0.55)), F - 0.1, F + 0.05, 0, 0.1);
    french(kit, u(L / 2), 0.1, 2.7, 2.35, { frame: '#f4f4f0', shut: { type: 'none' }, mull: 2, transom: 0.0 });
    french(kit, u(L / 2), F + 0.05, 2.7, 2.2, { frame: '#f4f4f0', shut: { type: 'none' }, mull: 2 });
    win(kit, u(L / 2), F + 2.35, 2.7, 0.55, { frame: '#f4f4f0', shut: { type: 'none' }, mull: 2, sill: null });
    balcony(kit, Math.min(u(0.6), u(L - 0.6)), Math.max(u(0.6), u(L - 0.6)), F + 0.05, 0.45, { slab: '#e9ecdf', rail: '#26282a', style: 'bars', step: 0.12, h: 1.0 });
  });
  side(kit, EP[1], G_PORT[2], (u, L) => { door(kit, u(0.7), F + 0.02, 0.9, 2.2, '#f4f4f0', { glazed: true }); }); // porta sul pianerottolo
  side(kit, E[6], G_MAIN[7], (u, L) => { // parete sud arretrata: scala esterna in muratura verso il pianerottolo
    plinth(kit, 0, L, 0.15, '#7a8f7c');
    const n = 10, rise = F / n, run = 0.3, uTop = 1.4, W1 = 1.0;
    kit.box('matte', '#ecebe5', Math.min(u(0), u(uTop)), Math.max(u(0), u(uTop)), F - 0.25, F, 0.02, W1 + 0.2); // pianerottolo a soletta
    { const x0 = Math.min(u(0.3), u(1.5)), x1 = Math.max(u(0.3), u(1.5)); kit.box('matte', '#f4f4f0', x0, x1, 0.5, 2.0, 0, 0.03); for (let x = x0 + 0.05; x < x1 - 0.1; x += 0.2) for (let y = 0.55; y < 1.95; y += 0.2) kit.box('glass', '#cfe0e4', x, x + 0.16, y, y + 0.16, 0.03, 0.045); } // riquadro in vetrocemento
    { const x = u(1.0), y = F + 1.35, M0 = kit.base; kit.base = M0.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 4))); // finestra a rombo in vetrocemento
      kit.box('matte', '#f4f4f0', -0.6, 0.6, -0.6, 0.6, 0, 0.03); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) kit.box('glass', '#cfe0e4', i * 0.22 - 0.09, i * 0.22 + 0.09, j * 0.22 - 0.09, j * 0.22 + 0.09, 0.03, 0.045);
      kit.base = M0; }
    for (let k = 0; k < n; k++) { const ua = uTop + k * run, y = F - k * rise; kit.box('matte', '#ecebe5', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), 0, y, 0.02, W1); kit.box('matte', '#c9c4b8', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), y - 0.03, y, 0.02, W1 + 0.02); }
    const pts = [[uTop, F], [uTop + n * run, 0.0]].map(([uu, y]) => [u(uu), y]); // corrimano inclinato
    { const dx = pts[1][0] - pts[0][0], dy = pts[1][1] - pts[0][1], len = Math.hypot(dx, dy), g = new THREE.BoxGeometry(len, 0.045, 0.045); g.rotateZ(Math.atan2(dy, dx)); geo(kit, 'metal', g, '#26282a', (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2 + 1.0, W1 - 0.05);
      for (let k = 0; k <= n; k += 2) { const ua = uTop + k * run, y = F - k * rise; kit.box('metal', '#26282a', u(ua) - 0.015, u(ua) + 0.015, y, y + 1.0, W1 - 0.07, W1 - 0.04); } }
    rail(kit, Math.min(u(0), u(uTop)), Math.max(u(0), u(uTop)), F, W1 + 0.15, 1.0, '#26282a', 'bars', { step: 0.12 });
    wr(u(5.6), 0.95, 1.2, 1.35, 0.4, { grate: '#f4f4f0' }); wr(u(5.0), F + 0.95, 1.2, 1.35, 0.3);
    balcony(kit, Math.min(u(4.3), u(5.7)), Math.max(u(4.3), u(5.7)), F, 0.3, { slab: '#e9ecdf', rail: '#26282a', style: 'bars', step: 0.12, h: 0.9, sides: false });
  });
  side(kit, E[5], null, (u, L) => { plinth(kit, 0, L, 0.15, '#7a8f7c'); wr(L / 2, 0.95, 1.1, 1.3, 0.4); wr(L / 2, F + 0.95, 1.1, 1.3, 0.4); });
  side(kit, E[3], null, (u, L) => { plinth(kit, 0, L, 0.15, '#7a8f7c'); for (const x of [2.5, 6.4]) { wr(x, 0.95, 1.1, 1.3, 0.5); wr(x, F + 0.95, 1.1, 1.3, 0.5); } });
  side(kit, E[2], null, (u, L) => { plinth(kit, 0, L, 0.15, '#7a8f7c'); for (const x of [2.4, 6.0, 9.0]) { wr(x, 0.95, 1.1, 1.3, 0.5); wr(x, F + 0.95, 1.1, 1.3, 0.5); } });
  side(kit, E[8], null, (u, L) => { plinth(kit, 0, L, 0.15, '#7a8f7c'); for (const x of [3.0, 7.5, 11.5]) { wr(x, 0.95, 1.1, 1.3, 0.5); wr(x, F + 0.95, 1.1, 1.3, 0.5); } door(kit, 5.4, 0.1, 0.95, 2.25, '#f4f4f0', { glazed: true }); });
  bd.h = Math.max(R.top, RP.top) + 0.8; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- casa crema a due piani col sottotetto (367673143)
// Piano terra giallo paglia sotto la gonna di coppi, piani alti crema; finestre con le tapparelle verdi, finestrelle
// orizzontali del sottotetto sotto la gronda, travetti chiari a vista, fascia scura; balcone verde sul fianco ovest
// raggiunto dalla scala esterna.
const CR = [[480.4, 267.8], [490.6, 269.9], [492.9, 258.5], [482.8, 256.4]];
function crema(kit, bd) {
  const G = 3.0, F2 = 5.9, H = 7.2, LO = '#efdca8', UP = '#f1ead6', GRN = '#3e6a46';
  extrude(kit, CR, 0, G, 'plaster', LO); extrude(kit, CR, G, H, 'plaster', UP);
  const R = roof(kit, CR, H + 0.05, { eave: 0.9, pitch: 0.38, col: '#5e5650', fascia: '#3f4a44', wall: UP, rafters: '#e8e2d2', gutter: '#9a6a44' });
  chimney(kit, 486.0, 264.5, H, R.top + 1.0, { col: UP, cap: '#6a6460', w: 0.55, d: 0.5 }); antenna(kit, 487.5, 262.5, R.top - 0.3, 2.2);
  const wg = (x, y, w, h, closed, o = {}) => win(kit, x, y, w, h, { frame: '#f4f0e4', sill: '#e8dfc6', shut: { type: 'roller', col: GRN, closed }, mull: 1, ...o });
  const att = (x) => win(kit, x, F2 + 0.35, 0.95, 0.42, { frame: '#f4f0e4', sill: '#e8dfc6', shut: { type: 'none' }, mull: 0 });
  const E = framesOf(CR);
  side(kit, E[2], CR[3], (u, L) => { // fronte sud verso la strada
    skirt(kit, 0, L, G + 0.15, 0.85, { col: '#b5603e', fascia: '#3f4a44', gutter: '#9a6a44' });
    win(kit, u(2.0), 0.95, 1.1, 1.3, { frame: GRN, sill: '#e8dfc6', shut: { type: 'none' }, mull: 1 }); door(kit, u(6.2), 0.1, 0.95, 2.3, GRN, { panels: true });
    wg(u(3.4), G + 0.9, 1.15, 1.35, 0.45); wg(u(7.4), G + 0.9, 1.15, 1.35, 0.4); att(u(3.4)); att(u(7.4));
    ac(kit, u(0.9), G + 1.7); kit.box('plaster', LO, Math.min(u(5.1), u(5.5)), Math.max(u(5.1), u(5.5)), G, H, 0, 0.05); // lesena gialla
    pipe(kit, u(8.9), 0, R.e, '#9a6a44');
  });
  side(kit, E[3], CR[3], (u, L) => { // fianco ovest: balcone verde in alto a nord e scala esterna
    skirt(kit, 0, 3.2, G + 0.15, 0.85, { col: '#b5603e', fascia: '#3f4a44', gutter: '#9a6a44' });
    wg(u(1.6), 0.95, 1.0, 1.3, 0.5); wg(u(2.0), G + 0.9, 1.0, 1.3, 0.5); att(u(2.0)); att(u(9.3));
    french(kit, u(9.3), G + 0.05, 0.9, 2.2, { frame: '#f4f0e4', shut: { type: 'roller', col: GRN, closed: 0.3 } });
    const ba = Math.min(u(7.6), u(11.2)), bb = Math.max(u(7.6), u(11.2));
    balcony(kit, ba, bb, G + 0.05, 1.2, { slab: '#e8dfc6', rail: GRN, style: 'bars', step: 0.12 });
    const n = 10, rise = G / n, run = 0.4; // scala esterna lungo il fianco: sale da sud verso il balcone
    for (let k = 0; k < n; k++) { const ua = 7.6 - (n - k) * run, y = (k + 1) * rise; kit.box('matte', '#efeee8', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), y - 0.12, y, 0.1, 1.05); }
    { const a = u(7.6 - n * run), b = u(7.6), len = Math.hypot(b - a, G), g = new THREE.BoxGeometry(len, 0.045, 0.045); g.rotateZ(Math.atan2(G, b - a)); geo(kit, 'metal', g, GRN, (a + b) / 2, G / 2 + 1.0, 1.0);
      for (let k = 0; k <= n; k += 2) { const x = u(7.6 - (n - k) * run); kit.box('metal', GRN, x - 0.02, x + 0.02, k * rise, k * rise + 1.0, 0.98, 1.02); } }
    kit.box('matte', '#e8dfc6', Math.min(u(7.6 - n * run), u(7.6)), Math.max(u(7.6 - n * run), u(7.6)), 0, 0.15, 0.1, 1.05);
  });
  side(kit, E[0], null, (u, L) => { for (const x of [2.5, 7.5]) { wg(x, 0.95, 1.1, 1.3, 0.6); wg(x, G + 0.9, 1.1, 1.3, 0.5); att(x); } });
  side(kit, E[1], null, (u, L) => { wg(L - 2.2, G + 0.9, 1.0, 1.3, 0.5); att(L - 2.2); ac(kit, L - 4.0, G + 1.6); });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}
// ---------------------------------------------------------------- casa arancione dei garage verdi (367672671)
// Tutta a un piano (dalla foto f28 dietro i garage c'è solo cielo): davanti il corpo intonacato arancio coi due basculanti
// verdi, la finestra col telaio verde, i pilastri e il tetto in coppi; a nord la terrazza piana con la ringhiera bianca,
// raggiunta dalla scala esterna bianca sul lato est.
const OR_LO = [[492.4, 260.9], [501.7, 262.8], [500.77, 267.26], [491.52, 265.4]];
const OR_UP = [[491.52, 265.4], [500.77, 267.26], [499.8, 271.9], [490.6, 269.9]]; // corpo nord a un piano con la terrazza
function arancio(kit, bd) {
  const G = 3.0, GT = 3.2, ORA = '#c76b52', CRM = '#ecdcb4', GRN = '#3e5a48';
  extrude(kit, OR_LO, 0, G, 'plaster', ORA); extrude(kit, OR_UP, 0, GT, 'plaster', ORA);
  const RL = roof(kit, OR_LO, G + 0.05, { eave: 0.55, pitch: 0.4, col: '#b5603e', fascia: '#4a5650', wall: ORA, gutter: '#5a6660' });
  flatRoof(kit, OR_UP, GT, { fascia: '#e9dcc0', over: 0.1, th: 0.15, parapet: 0.1, top: '#a88a78' });
  const EL = framesOf(OR_LO), EU = framesOf(OR_UP);
  for (const e of [EU[1], EU[2], EU[3]]) { kit.base = e.M; rail(kit, 0.05, e.L - 0.05, GT + 0.25, -0.05, 1.0, '#f2f2ee', 'bars', { step: 0.12 }); I(kit); } // ringhiera bianca della terrazza
  side(kit, EL[0], OR_LO[0], (u, L) => {
    kit.box('plaster', CRM, Math.min(u(0), u(2.2)), Math.max(u(0), u(2.2)), 0, G, 0, 0.02);
    win(kit, u(1.2), 0.95, 0.85, 1.2, { frame: GRN, sill: '#e6dcc4', shut: { type: 'none' }, mull: 0, surround: { col: '#f2ead6', w: 0.08 } });
    for (const x of [2.2, 4.75, 8.9]) kit.box('plaster', shade(ORA, 0.95), u(x) - 0.22, u(x) + 0.22, 0, G, 0, 0.12); // pilastri
    garage(kit, Math.min(u(2.5), u(4.5)), Math.max(u(2.5), u(4.5)), 2.3, GRN, { ribs: false, vert: true, frame: '#e9e2cc' });
    garage(kit, Math.min(u(5.1), u(8.6)), Math.max(u(5.1), u(8.6)), 2.35, GRN, { ribs: false, vert: true, frame: '#e9e2cc' });
    lampW(kit, u(4.75), 2.35, '#3a3a38'); lampW(kit, u(1.2), 2.35, '#3a3a38');
  });
  side(kit, EU[1], OR_UP[1], (u, L) => { door(kit, u(2.6), 0.1, 0.9, 2.2, '#7a5a3e', { panels: true }); win(kit, u(1.0), 1.1, 0.8, 1.1, { frame: '#f4f0e4', shut: { type: 'wood', col: GRN } }); });
  side(kit, EU[2], null, (u, L) => { for (const x of [2.4, 6.8]) win(kit, x, 1.0, 1.0, 1.2, { frame: '#f4f0e4', shut: { type: 'wood', col: GRN } }); });
  side(kit, EL[1], OR_LO[1], (u, L) => { // scala esterna bianca lungo il lato est, sale verso nord alla terrazza
    const n = 11, rise = GT / n, run = 0.38;
    for (let k = 0; k < n; k++) { const ua = 0.3 + k * run, y = (k + 1) * rise; kit.box('matte', '#efeee8', Math.min(u(ua), u(ua + run)), Math.max(u(ua), u(ua + run)), 0, y, 0.0, 1.0); }
    const a = u(0.3), b = u(0.3 + n * run), len = Math.hypot(b - a, GT), g = new THREE.BoxGeometry(len, 0.045, 0.045); g.rotateZ(Math.atan2(GT, b - a)); geo(kit, 'metal', g, '#f2f2ee', (a + b) / 2, GT / 2 + 1.0, 1.0);
    for (let k = 0; k <= n; k += 2) { const x = u(0.3 + k * run); kit.box('metal', '#f2f2ee', x - 0.02, x + 0.02, k * rise, k * rise + 1.0, 0.98, 1.02); }
  });
  bd.h = RL.top + 0.6; if (bd.collider) bd.collider.height = GT;
}

export const FOGAZZARO_CUSTOM = {
  [F_IDS.ARCHI]: archi, [F_IDS.ANNESSO]: annesso, [F_IDS.BEIGE]: bungalowBeige,
  [F_IDS.VERDE]: verde, [F_IDS.CREMA]: crema, [F_IDS.ARANCIO]: arancio,
};

// ================================================================ lotti lungo la via
// H: streetHelpers della catena fogazzaro. Sul tratto ovest la via corre verso ovest: sd -1 = sud, sd 1 = nord.
// Le quote x individuano i tratti come nelle foto.
export function fogazzaroLot(o, H) {
  const { kit, col, scene, W2 } = o, { at } = H, r = mulberry(7311);
  const sOf = (x) => { let lo = 150, hi = o.chain.len; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (at(m, 0, 0).x > x) lo = m; else hi = m; } return (lo + hi) / 2; };
  const FO = W2 + 0.4;
  const P = (x, sd, off = FO) => { const q = at(sOf(x), sd, off); return [q.x, q.y]; };
  const run = (x0, x1, sd, off = FO) => { const out = [], s0 = sOf(x0), s1 = sOf(x1), n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 2)); for (let k = 0; k <= n; k++) { const q = at(s0 + (s1 - s0) * k / n, sd, off); out.push([q.x, q.y]); } return out; };
  const rotAt = (x) => { const q = at(sOf(x), 0, 0).q; return Math.atan2(q.ty, q.tx); };
  const ground = (pts, color, y = 0.06) => { if (isSurface(color)) return surface(o, pts, color, y); // prato, terra, ghiaia: texture del gioco
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const tree = (sp, x, y, Hh, w, c, light = 0.62, rr = 0.25) => { addTree(sp, x, -y, Hh, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  // muro di cemento: tratti pieni con i pilastrini, sezioni basse con la grata, intonaco sporco di licheni
  const wall = (x0, x1, sd, h, o2 = {}) => {
    const pts = run(x0, x1, sd);
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) continue;
      const a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#c9c2a4', 0, L, 0, h, -0.11, 0.11); kit.box('matte', '#bdb594', 0, L, h, h + 0.05, -0.14, 0.14);
      for (let x = 0.3; x < L - 0.2; x += 0.9 + r() * 0.8) kit.box('matte', ['#b8ae7a', '#d2c79a', '#a8a488', '#c6b56e'][Math.floor(r() * 4)], x, Math.min(L, x + 0.4 + r() * 0.9), 0.1 + r() * 0.3, h - r() * 0.4, -0.115, 0.115); // macchie di licheni
      I(kit); const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2; col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.14, a), h);
    }
    if (o2.posts) for (let x = x0; x > x1; x -= o2.posts) pier(kit, col, ...P(x, sd), rotAt(x), { w: 0.3, h: h + 0.12, col: '#c4bc9c', mat: 'matte', cap: '#b5ad8e' });
  };
  // ringhiera a due tubi zincati su muretto in cemento
  const tubes = (x0, x1, sd, kh = 0.45) => {
    const pts = run(x0, x1, sd);
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) continue;
      const a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#c4c0b2', 0, L, 0, kh, -0.12, 0.12);
      for (const y of [kh + 0.45, kh + 0.95]) { const g = new THREE.CylinderGeometry(0.03, 0.03, L, 8); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, '#b9bcbe', L / 2, y, 0); }
      kit.box('metal', '#b9bcbe', -0.025, 0.025, kh, kh + 0.98, -0.025, 0.025);
      I(kit); const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2; col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.12, a), kh + 1.0);
    }
  };

  // ------------------------------------------------ lato sud, a ovest di via Zanella
  // cortile del vigneto: pilastri in cemento e cancello zincato a due ante
  for (const x of [435.6, 430.4]) pier(kit, col, ...P(x, -1), rotAt(x), { w: 0.4, h: 1.75, col: '#c9c6bd', mat: 'matte' });
  gate(kit, col, P(435.3, -1), P(430.7, -1), 'bars', { h: 1.5, col: '#b4b8ba', leaves: 2, y: 0.05 });
  ground([P(435.3, -1, FO + 0.1), P(430.7, -1, FO + 0.1), [430.6, 213], [436.0, 213.5]], '#c9c6bc'); // cortile in cemento
  { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(0.8, 6.5)).setPosition(431.0, 0, -199.5); // tettoia del camper in fondo al cortile
    for (const [x, z] of [[0, 0], [6.5, 0], [0, -4.0], [6.5, -4.0]]) kit.box('metal', '#8a8e92', x - 0.06, x + 0.06, 0, 3.4, z - 0.06, z + 0.06);
    kit.box('metal', '#d8dadc', -0.4, 6.9, 3.4, 3.55, -4.4, 0.4); I(kit); }
  // casa ad archi: ringhiera scura a sbarre sul muretto, siepe di fotinia e rose che la scavalca, cancelletto zincato
  fence(kit, col, run(430.2, 421.2, -1), 'flatbars', { h: 1.0, col: '#3a3430', kerb: { h: 0.4, col: '#c4c0b6' }, postStep: 2.2, step: 0.12 });
  fence(kit, col, run(420.8, 415.0, -1), 'flatbars', { h: 0.95, col: '#f2f2ee', kerb: { h: 0.35, col: '#c4c0b6' }, postStep: 1.8, step: 0.13 }); // steccato bianco
  for (const x of [421.0, 414.85, 413.4]) pier(kit, col, ...P(x, -1), rotAt(x), { w: 0.36, h: 1.55, col: '#d8d4ca', box: x === 414.85 });
  gate(kit, col, P(414.65, -1), P(413.6, -1), 'spear', { h: 1.35, col: '#b4b8ba', y: 0.05 });
  hedgeLine(kit, col, P(430.0, -1, FO + 0.2), P(421.3, -1, FO + 0.2), 1.45, 0.7, 'photinia'); hedgeLine(kit, col, P(420.6, -1, FO + 0.2), P(415.1, -1, FO + 0.2), 1.3, 0.7, 'photinia');
  for (const [y, c] of [[226.5, '#7a2a3a'], [224.6, '#a8a030'], [222.5, '#4f7a34'], [220.6, '#7a2a3a']]) bush(428.7, y, 0.9, 0.7, c); // cespugli lungo il fianco est
  fence(kit, col, [[436.3, 237.6], [436.6, 205.0]], 'chain', { h: 1.3, kerb: { h: 0.1, col: '#bdb8ae' }, col: '#b9bcbe', mesh: '#9a9ea2' }); // rete verso il vigneto
  ground([P(430.2, -1, FO + 0.9), P(413.4, -1, FO + 0.9), [413.4, 229.0], [426.3, 230.9]], '#5f5d5a'); // pavimento scuro davanti al portico
  ground([[426.3, 230.9], P(430.2, -1, FO + 0.9), [430.4, 213.5], [428.0, 219.7]], '#a9a69c'); // vialetto lungo il fianco est
  tree('palm', 429.5, 225.5, 5.5, 0.9, '#4f7a34');
  tree('broad', 411.0, 230.0, 4.6, 0.75, '#8a2a2a', 0.5, 0.2);     // acero rosso
  for (const [x, y] of [[407.5, 228.2], [404.6, 224.6], [409.2, 223.0]]) tree('broad', x, y, 4.2, 0.85, '#7d8a64', 0.6, 0.2); // ulivi
  for (const [x, y] of [[421.5, 231.3], [418.5, 231.0], [424.4, 231.6]]) bush(x, y, 0.8, 0.5, '#4f7a34'); // vasi e cespugli sotto il portico
  // bungalow beige: muretto e due tubi zincati, prato rialzato, siepe di lauro, cancello scorrevole grigio a feritoie
  tubes(412.6, 388.4, -1);
  hedgeLine(kit, col, P(412.4, -1, FO + 0.35), P(397.0, -1, FO + 0.35), 1.5, 0.9, 'laurel');
  { const pts = [P(412.6, -1, FO + 0.15), P(388.4, -1, FO + 0.15), [386.6, 219.9], [391.2, 226.6], [394.8, 227.2], [400.1, 223.1], [402.3, 211.1], [412.0, 213.0]];
    extrude(kit, pts, 0, 0.55, 'matte', '#6e6250'); ground(pts, 'park', 0.56); // prato rialzato: terra sui fianchi, erba vera sopra
    const zs = pts.map((q) => -q[1]), xs = pts.map((q) => q[0]);
    addRaised({ box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], h: (x, z) => (inPoly(x, -z, pts) ? 0.56 : null) }); } // ci si cammina sopra (e l'erba ci nasce)
  for (const x of [388.2, 384.6]) pier(kit, col, ...P(x, -1), rotAt(x), { w: 0.4, h: 1.6, col: '#c9c6bd', mat: 'matte', box: x < 385 });
  { const A = P(388.0, -1), B = P(385.0, -1); gate(kit, col, A, B, 'sliding', { h: 1.45, col: '#5a5d60', y: 0.05 }); const a = Math.atan2(B[1] - A[1], B[0] - A[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); for (let x = 0.3; x < L - 0.2; x += 0.22) kit.box('dark', '#2a2c2e', x - 0.03, x + 0.03, 0.4, 1.2, -0.014, 0.014); I(kit); } // feritoie
  ground([P(388.0, -1, FO + 0.2), P(385.0, -1, FO + 0.2), [385.8, 214.0], [388.0, 214.5]], '#a9a69c');
  tree('broad', 385.6, 225.6, 4.2, 0.75, '#8a2a2a', 0.5, 0.2); // acero rosso davanti al bungalow
  { kit.base = new THREE.Matrix4().makeTranslation(...[389.4, 0, -229.0]); kit.box('metal', '#3a3a38', -0.03, 0.03, 0, 1.0, -0.03, 0.03); const g = new THREE.ConeGeometry(0.3, 0.18, 14); geo(kit, 'matte', g, '#f0ede4', 0, 1.08, 0); I(kit); } // lampioncino a fungo nel prato

  // ------------------------------------------------ lato nord, a ovest di via Zanella
  // davanti all'ala gialla: ringhiera a piatti ruggine sul cordolo, tettoia in lamiera ondulata e pannelli di legno
  fence(kit, col, run(433.6, 426.2, 1), 'flatbars', { h: 1.0, col: '#7a4a38', kerb: { h: 0.25, col: '#bdb8ae' }, postStep: 2.1 });
  { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(6.5, 39.1)).setPosition(426.0, 0, -242.0);
    for (const [x, z] of [[0, 0], [4.0, 0]]) kit.box('matte', '#6a4a34', x - 0.07, x + 0.07, 0, 2.1, z - 0.07, z + 0.07);
    for (let x = -0.1; x < 4.1; x += 0.15) kit.box('matte', ['#a86a44', '#9a5e3c', '#b5764e'][Math.floor(r() * 3)], x, x + 0.14, 0, 1.8, 0.0, 0.03); // pannelli di legno
    { const g = new THREE.BoxGeometry(4.6, 0.04, 2.4); g.rotateX(-0.15); geo(kit, 'metal', g, '#8a4a30', 2.0, 2.2, -1.1); } I(kit); }
  // muro lungo di cemento con i pilastrini, il cancelletto bianco e le sezioni basse a grata
  wall(426.0, 422.0, 1, 1.35); gate(kit, col, P(421.9, 1), P(420.9, 1), 'bars', { h: 1.2, col: '#efefea', y: 0.05 });
  wall(420.8, 410.6, 1, 1.35);
  { wall(410.6, 408.4, 1, 0.65); const A = P(410.6, 1), B = P(408.4, 1); gate(kit, col, A, B, 'bars', { h: 0.7, col: '#3a3a38', y: 0.66 }); } // grata nel muro
  wall(408.4, 401.2, 1, 1.35);
  wall(401.2, 399.8, 1, 0.5); gate(kit, col, P(401.1, 1), P(399.9, 1), 'bars', { h: 1.0, col: '#efefea', y: 0.5 });
  wall(399.8, 356.2, 1, 1.4, { posts: 3.2 });
  // giardino boscoso dietro il muro: cedro deodara, glicine sull'albero, palma, canne di bambù, latifoglie e abeti
  ground([P(426.0, 1, FO + 0.3), P(356.5, 1, FO + 0.3), [357.5, 262.0], [388.2, 266.5], [395.3, 267.9], [417.5, 270.1], [419.6, 244.7]], 'woods');
  tree('deodar', 401.5, 239.2, 15, 1.2, '#4a7a3a', 0.55, 0.4);
  tree('broad', 421.3, 242.0, 9, 1.0, '#7a6a9a', 0.6, 0.3); tree('palm', 423.8, 242.4, 4.5, 0.8, '#4f7a34');
  for (const [x, y] of [[395.0, 236.8], [393.6, 237.6], [396.2, 237.9]]) tree('aspen', x, y, 9, 0.5, '#8aa04a', 0.6, 0.12); // bambù
  for (const [x, y, h] of [[414.0, 240.5, 11], [408.0, 244.0, 13], [389.0, 239.5, 12], [382.5, 241.0, 14], [374.0, 238.5, 12], [366.0, 240.0, 11], [360.5, 236.5, 9], [377.0, 248.0, 13], [398.5, 252.0, 12]]) tree('broad', x, y, h, 1.1, ['#3f6a2c', '#4f7a34', '#5a8a3a'][Math.floor(r() * 3)], 0.55, 0.3);
  for (const [x, y] of [[386.0, 237.4], [370.5, 246.0], [404.5, 247.5]]) tree('fir', x, y, 13, 0.8, '#2f5a2e', 0.5, 0.3);
  for (const [x, y, h] of [[414.0, 251.0, 12], [411.0, 256.5, 14], [403.5, 258.5, 13], [392.5, 249.5, 15], [384.0, 255.0, 14], [371.0, 256.0, 13], [362.5, 249.5, 12], [365.5, 260.5, 11], [379.5, 263.5, 12], [356.5, 242.0, 10], [415.5, 262.5, 11], [396.5, 243.5, 12]])
    tree('broad', x, y, h, 1.35, ['#2f5a24', '#3f6a2c', '#355e28'][Math.floor(r() * 3)], 0.5, 0.3); // chioma fitta del giardino (ortofoto)
  for (let x = 424; x > 358; x -= 2.4 + r() * 1.5) bush(...P(x, 1, FO + 0.9), 1.6 + r() * 1.2, 1.0, ['#4f7a34', '#5a8a3a', '#6a9a40'][Math.floor(r() * 3)]); // sottobosco oltre il muro

  // ------------------------------------------------ lato nord, a est di via Zanella
  // bungalow d'angolo: rete grigia sul cordolo, cancello scorrevole del passo carraio
  fence(kit, col, run(439.6, 446.4, 1), 'chain', { h: 1.2, kerb: { h: 0.25, col: '#c4c0b6' }, col: '#6a6e72', mesh: '#8a8e92' });
  { const A = P(446.6, 1), B = P(449.2, 1); gate(kit, col, A, B, 'sliding', { h: 1.3, col: '#7a7e82', y: 0.05 }); }
  ground([P(446.6, 1, FO + 0.1), P(449.2, 1, FO + 0.1), [448.0, 258.5], [446.4, 258.2]], '#b5b0a5');
  tree('broad', 441.0, 249.5, 4.5, 0.7, '#6a7a4a', 0.6, 0.15); // alberello spoglio nel prato
  // casa verde: muretto in pietra, pilastri crema col cappello, ringhiera nera lavorata, cancello carraio e pedonale
  { const xs = [449.4, 452.6, 455.6, 457.0, 460.0, 463.0, 466.0, 469.0, 472.5];
    for (const x of xs) pier(kit, col, ...P(x, 1), rotAt(x), { w: 0.4, h: 1.4, col: '#efe6cc', cap: '#c9c0aa', box: x === 457.0 });
    gate(kit, col, P(449.6, 1), P(452.4, 1), 'bars', { h: 1.2, col: '#26282a', leaves: 2, greca: true, y: 0.06 });
    gate(kit, col, P(455.8, 1), P(456.8, 1), 'bars', { h: 1.2, col: '#26282a', greca: true, y: 0.06 });
    fence(kit, col, run(452.8, 455.4, 1), 'greca', { h: 0.95, col: '#26282a', kerb: { h: 0.45, col: '#cfc6b0' } });
    fence(kit, col, run(457.2, 472.3, 1), 'greca', { h: 0.95, col: '#26282a', kerb: { h: 0.45, col: '#cfc6b0' } }); }
  ground([P(449.6, 1, FO + 0.2), P(452.4, 1, FO + 0.2), [451.97, 261.4], [452.7, 257.2], [448.6, 256.6]], 'whiteGravel'); // ghiaia del passo carraio
  for (let x = 458; x < 472; x += 0.9) bush(...P(x, 1, FO + 0.45), 0.9 + r() * 0.3, 0.55, ['#8a6ab0', '#7a5aa0', '#5a8a3a'][Math.floor(r() * 3)], 0.6); // glicine e lavanda sulla ringhiera
  tree('broad', 467.0, 256.0, 6.2, 1.5, '#8a9670', 0.6, 0.3); // olivo grande
  for (const [x, y] of [[459.5, 255.0], [461.8, 260.4]]) bush(x, y, 1.3, 0.9, '#4f7a34');
  // casa crema: siepe alta di ligustro davanti alla rete verde
  hedgeLine(kit, col, P(478.6, 1, FO), P(489.6, 1, FO), 1.7, 0.9, 'laurel');
  tree('broad', 486.4, 255.2, 4.6, 0.8, '#7aa04a', 0.62, 0.2);  // acero giapponese verde
  // casa arancione: ringhiera verde a sbarre sul cordolo, cancello scorrevole, cortile in porfido, fotinie
  fence(kit, col, run(489.8, 492.6, 1), 'flatbars', { h: 1.0, col: '#3e6a46', kerb: { h: 0.25, col: '#c4c0b6' }, postStep: 1.8 });
  gate(kit, col, P(492.8, 1), P(497.6, 1), 'bars', { h: 1.1, col: '#3e6a46', y: 0.05 });
  fence(kit, col, run(497.8, 502.2, 1), 'flatbars', { h: 1.0, col: '#3e6a46', kerb: { h: 0.25, col: '#c4c0b6' }, postStep: 1.8 });
  ground([P(489.8, 1, FO + 0.1), P(502.2, 1, FO + 0.1), [501.7, 262.8], [492.4, 260.9], [482.8, 256.4]], '#8a7a6e'); // porfido
  for (const [x, y] of [[502.8, 255.0], [503.2, 258.0], [502.6, 261.2]]) bush(x, y, 1.6, 1.0, '#8a3a2a', 0.5); // fotinie lungo la stradina
  ground([P(502.4, 1, FO), P(507.6, 1, FO), [507.0, 275.0], [502.0, 274.0]], '#bdb9ae'); // stradina in cemento verso nord

  // ------------------------------------------------ lato sud, a est di via Zanella: vigneto dietro la siepe d'edera
  { const r0 = mulberry(4410);
    for (let x = 441.0; x < 532; x += 2.8) { const y1 = 234.6 + (x - 437.5) * 0.16, y0 = 203;
      vineRow(kit, col, [x, y0], [x, y1], r0, { top: 1.65 }); }
    ground([[438.5, 235.0], [532.0, 250.0], [532.0, 202.0], [438.5, 202.0]], 'grass'); } // filari inerbiti

  // ------------------------------------------------ tratto est (da x 536 al fondo cieco): SOLO ORTOFOTO, nessuna foto Street View
  // davanti al capannone: muretto prefabbricato basso e le trincee dei silos col cumulo sotto il telo bianco (foto f24 h170)
  { const pts = run(543.0, 519.6, -1);
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', '#bdbab2', 0, L, 0, 1.05, -0.1, 0.1); for (let x = 0; x < L; x += 2.4) kit.box('matte', '#a9a69e', x - 0.02, x + 0.02, 0, 1.05, -0.11, 0.11); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.05); } }
  ground([P(543.0, -1, FO + 0.2), P(519.6, -1, FO + 0.2), [519.0, 222.0], [546.0, 226.0]], '#b5b0a5'); // piazzale in cemento
  for (const x of [523.5, 531.5, 539.5]) { // muri delle trincee: bassi verso la strada, alti in fondo
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-248, 0], [-248, 1.2], [-228, 2.6], [-228, 0]].map(([z, y]) => new THREE.Vector2(z, y))), { depth: 0.3, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); g.translate(x + 0.15, 0, 0); I(kit); kit.add('matte', g, '#c4c0b6'); col.addPolygon(boxPolyRot(x, -238, 0.15, 10, 0), 2.6); }
  { const g = new THREE.CylinderGeometry(3.2, 3.2, 17, 16, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); g.scale(1, 0.7, 1); geo(kit, 'matte', g, '#e9e9e4', 535.5, 0, -236.0); // cumulo sotto il telo bianco
    for (let z = -243.5; z < -228; z += 1.7) kit.box('dark', '#2a2a2a', 535.1, 535.9, 2.15, 2.35, z - 0.3, z + 0.3); I(kit); col.addPolygon(boxPolyRot(535.5, -236.0, 3.0, 8.5, 0), 2.2); } // copertoni sul telo
  // tratto nord-sud: vigneti a filari paralleli alla strada su entrambi i lati, carrareccia bianca, alberi, casotto, telo blu
  const xr = (y) => 681.0 - (y - 181.4) * 0.166;            // asse della strada sul tratto nord-sud
  const xl = (y) => 709.0 - (y - 190.0) * 0.176;            // carrareccia parallela a est
  ground([[xl(188) - 2, 188], [xl(298) - 2, 298], [xl(298) + 2, 298], [xl(188) + 2, 188]], 'whiteGravel', 0.05); // carrareccia bianca
  const rv = mulberry(9311);
  const vine = (xm, y0, y1) => { const len = y1 - y0; if (len < 4) return; // filare parallelo alla strada (inclinato come lei)
    const th = Math.atan(0.166), ym = (y0 + y1) / 2, sx = Math.sin(th) * len / 2, cy = Math.cos(th) * len / 2;
    vineRow(kit, col, [xm + sx, ym - cy], [xm - sx, ym + cy], rv); };
  for (let xm = 604; xm < 652; xm += 2.8) vine(xm, 162, Math.min(266, 277.7 + (xm - 623.9) * 0.32 - 8)); // a ovest della strada
  for (let xm = 674.5; xm < 694; xm += 2.8) vine(xm, 226, 288);                                           // tra la strada e la carrareccia
  for (let xm = 704.5; xm < 723; xm += 2.8) vine(xm, 186, 298);                                           // oltre la carrareccia
  ground([[598, 160], [598, 262], [652, 272], [660, 160]], 'grass', 0.035);
  ground([[xr(226) + 4, 226], [xr(288) + 4, 288], [xl(288) - 2.5, 288], [xl(226) - 2.5, 226]], 'grass', 0.04);
  ground([[xl(200) - 2.5, 200], [xl(225) - 2.5, 225], [xr(225) + 4, 225], [xr(200) + 4, 200]], 'park', 0.04); // prato chiaro
  tree('broad', 683.5, 212.0, 13, 1.3, '#3f6a2c', 0.55, 0.4);
  for (const [x, y, h] of [[664.0, 207.5, 9], [667.0, 211.5, 8], [662.5, 202.0, 7], [669.5, 196.5, 6]]) tree('broad', x, y, h, 0.9, '#4f7a34', 0.58, 0.25);
  { kit.base = new THREE.Matrix4().makeRotationY(Math.atan(0.166)).setPosition(666.6, 0, -200.0); kit.box('plaster', '#e6e4dc', -1.5, 1.5, 0, 2.3, -1.2, 1.2); kit.box('metal', '#8a8e92', -1.7, 1.7, 2.3, 2.4, -1.4, 1.4); I(kit); col.addPolygon(boxPolyRot(666.6, -200.0, 1.5, 1.2, 0), 2.3); } // casotto
  { const g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(3.2, 1.6, 4.5); geo(kit, 'matte', g, '#2a3a6a', 707.5, 0, -175.0); I(kit); col.addPolygon(boxPolyRot(707.5, -175.0, 3.0, 4.2, 0), 1.6); } // cumulo sotto il telo blu
  // piazzale in ghiaia davanti ai capannoni, aperto sulla via, con la banchina d'erba sul bordo
  { const A = run(517.5, 618.0, 1, FO - 0.3), B = run(517.5, 618.0, 1, FO + 8.0).reverse(); ground([...A, ...B], 'gravel', 0.05);
    const C = run(517.5, 618.0, 1, FO - 0.3), D = run(517.5, 618.0, 1, FO + 1.0).reverse(); ground([...C, ...D], 'grass', 0.055); }
  // a nord della curva: giardino con gli alberi alti
  for (const [x, y, h] of [[633.0, 301.5, 13], [640.5, 297.5, 15], [648.0, 300.5, 14], [655.0, 296.5, 12], [644.0, 304.5, 11]]) tree('broad', x, y, h, 1.2, ['#3f6a2c', '#4f7a34'][Math.floor(r() * 2)], 0.55, 0.35);
}
