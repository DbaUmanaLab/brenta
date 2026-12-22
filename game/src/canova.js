// Via Canova casa per casa (rilievo Street View 2025-04 e ortofoto; foto usate solo come riferimento visivo, nessun nome
// privato). Ogni casa sul fronte della via ha il suo costruttore; casekit.js dà i pezzi minuti. Il lotto (canovaLot)
// disegna recinzioni, cancelli, cortili, siepi, alberi, pali e lampioni lungo la via. Da sud (innesto, y 80) a nord (via Marconi):
// lato ovest (sd -1):
//  - casa bianca a lesene grigie (367675643): un piano rialzato sullo zoccolo grigio, tetto a capanna asimmetrico col
//    colmo verso nord e lo sporto profondo, finestre a nastro, veranda a sud, recinzione di transenne in cemento;
//  - tettoia in coppi sui pilastri e ulivo potato, casa crema (367674095) con la scala esterna lungo la facciata, il
//    poggiolo lungo, la tenda a righe e il basculante rosso;
//  - corpo basso a tetto piano e tettoia in legno lamellare, villetta nuova beige (367675140) col tetto in lamiera scura
//    sui travetti a vista, la portafinestra ad arco e il poggiolino bombato nel timpano;
//  - orto e prato col telo ombreggiante, casa beige con la veranda (367675046): parapetti in mattoni a disegni a rombi,
//    pilastri rosati, portico al piano terra con le piante grasse;
//  - prato con l'ulivo grande e la tettoia del garage; il blocco arancione d'angolo (marconi.js) col suo fianco su via
//    Canova: portone a libro bianco con le finestrelle arrotondate, grate a rombi, porta verde, ringhiera a lance su muretto bianco.
// lato est (sd 1):
//  - capannoncino rosa dei garage con la pensilina (367675343), casa rosa (367674760) con la scala addossata sotto la
//    tettoia in legno e il poggiolo col cannicciato;
//  - villetta gialla bassa (367674120) col posto auto coperto, casa bianca (367675540) con la torre delle feritoie e la
//    scala a sbalzo in pietra;
//  - casa bianca e ocra (367671598) con la scala in ferro rosso, la loggia, le tende smerlate e l'oblò;
//  - tettoia del posto auto in pietra (367674056), casa crema con la loggia ad archi (367675778);
//  - casa nuova a cubo bianca e grigia (non in OSM: CV_NEW) coi due portoni sezionali e i cancelli con la rosa dei venti;
//  - villa d'angolo con via Marconi (367673852) col portico, il poggiolo in ferro bianco e la siepe di fotinia; il garage
//    in coppi dietro (367670768).
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { surface, isSurface, I, geo, shade, framesOf, fromEnd, extrude, win, french, door, garage, rail, balcony, plinth, band, pipe, lampW, ac,
  roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine } from './casekit.js';

export const CV = {
  LES: 367675643, CRE: 367674095, BUN: 367675140, VER: 367675046, BLOCK: 367672773,
  GAR: 367675343, ROSA: 367674760, GIA: 367674120, TORRE: 367675540, OCRA: 367671598, TET: 367674056, ARCHI: 367675778,
  NEW: 9101002, VILLA: 367673852, VGAR: 367670768,
};
// casa nuova a cubo (manca in OSM; pianta dall'ortofoto, allineata alla via)
const NEW_P = [[284.0, 182.0], [296.7, 184.0], [294.4, 198.6], [281.7, 196.6]];
// garage rosa: OSM tiene dentro anche il vialetto; la pianta vera è la metà est
const GAR_P = [[300.6, 72.2], [314.3, 74.1], [312.7, 86.0], [299.0, 84.1]];

export function prepareCanova(map) {
  if (!map.buildings.some((b) => b.id === CV.NEW)) map.buildings.push({ id: CV.NEW, k: 'house', h: 7.4, poly: NEW_P.map((p) => [...p]), holes: [] });
  for (const b of map.buildings) if (b.id === CV.GAR) b.poly = GAR_P.map((p) => [...p]);
}

// ---------------------------------------------------------------- utilità di facciata
const bx = (kit, mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, Math.min(a, b), Math.max(a, b), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
// lato del poligono la cui normale esterna guarda verso (dx, dy) in dati
const faceOf = (poly, dx, dy) => { let best = null, bd = -9; for (const e of framesOf(poly)) { const d = e.N[0] * dx - e.N[1] * dy, sc = d > 0.8 ? 10 + e.L : d; if (sc > bd) { bd = sc; best = e; } } return best; }; // il lato più lungo fra quelli rivolti di là
// terna del lato, u(d) misura d metri dall'estremo sud (lati est/ovest) o ovest (lati nord/sud)
function side(kit, e, fn) {
  const ew = Math.abs(e.N[0]) > Math.abs(e.N[1]), P0 = ew ? (e.A[1] < e.B[1] ? e.A : e.B) : (e.A[0] < e.B[0] ? e.A : e.B);
  const u = fromEnd(e, P0); kit.base = e.M; fn(u, e.L, e); I(kit);
}
const F = (poly, dx, dy) => faceOf(poly, dx, dy);
// lastra inclinata tra (u0, y0) e (u1, y1) nella terna corrente, spessore th, da z0 a z1
function slope(kit, mat, col, u0, y0, u1, y1, z0, z1, th = 0.12) {
  const L = Math.hypot(u1 - u0, y1 - y0), g = new THREE.BoxGeometry(L, th, Math.abs(z1 - z0));
  g.rotateZ(Math.atan2(y1 - y0, u1 - u0)); g.translate((u0 + u1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); kit.add(mat, g, col);
}
// poligono piano (x, y) nella terna corrente estruso da z0 a z1
function prism(kit, mat, col, pts, z0, z1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: Math.abs(z1 - z0), bevelEnabled: false });
  g.translate(0, 0, Math.min(z0, z1)); kit.add(mat, g, col);
}
// tenda da sole a falda inclinata con la mantovana (righe opzionali)
function awning(kit, x0, x1, y, d, col, o = {}) {
  const drop = o.drop ?? 0.5, n = o.stripes ? Math.max(2, Math.round((x1 - x0) / 0.25)) : 1;
  for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n;
    const g = new THREE.BoxGeometry(b - a, 0.03, Math.hypot(d, drop)); g.rotateX(Math.atan2(drop, d)); g.translate((a + b) / 2, y - drop / 2, d / 2); kit.add('matte', g, o.stripes && k % 2 ? o.stripes : col); }
  const mv = o.valance ?? 0.22;
  for (let x = x0; x < x1 - 0.01; x += 0.25) { const c = o.stripes && Math.round((x - x0) / 0.25) % 2 ? o.stripes : col; kit.box('matte', c, x, Math.min(x1, x + 0.25), y - drop - mv, y - drop, d - 0.01, d + 0.01); }
  if (o.scallop) for (let x = x0 + 0.12; x < x1; x += 0.25) { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); geo(kit, 'matte', g, col, x, y - drop - mv, d); }
  kit.box('metal', '#9a9ea2', x0, x1, y - 0.06, y + 0.04, 0, 0.12); // cassonetto
}
// scala dritta lungo il muro da (uA, 0) a (uB, yTop), larga w, a filo z0..z0+w; o.open: gradini a sbalzo senza fianco pieno
function stair(kit, uA, uB, yTop, z0, w, o = {}) {
  const n = Math.max(3, Math.round(yTop / 0.17)), s = (uB - uA) / n, c = o.col ?? '#d8d2c4';
  for (let k = 0; k < n; k++) {
    const a = uA + s * k, b = a + s, y1 = (k + 1) * yTop / n;
    if (o.open) { bx(kit, 'matte', c, a - s * 0.15, b, y1 - 0.06, y1, z0, z0 + w); bx(kit, 'matte', shade(c, 0.8), a, b, y1 - 0.16, y1 - 0.06, z0 + 0.05, z0 + w - 0.15); }
    else { bx(kit, 'matte', c, a, b, Math.max(0, y1 - 0.2), y1, z0, z0 + w); bx(kit, 'plaster', o.wall ?? shade(c, 0.92), a, b, 0, Math.max(0, y1 - 0.2), z0, z0 + w); }
  }
  if (o.rail) { // ringhiera inclinata sul lato libero: montanti a ogni gradino e corrimano
    const z = z0 + w - 0.04;
    for (let k = 0; k <= n; k += o.railStep ?? 1) { const u = uA + s * k, y = k * yTop / n; bx(kit, 'metal', o.rail, u - 0.015, u + 0.015, y, y + 0.95, z - 0.015, z + 0.015); }
    slope(kit, 'metal', o.rail, uA, 0.95, uB, yTop + 0.95, z - 0.025, z + 0.025, 0.045);
    slope(kit, 'metal', o.rail, uA, 0.12, uB, yTop + 0.12, z - 0.012, z + 0.012, 0.03);
  }
}
export { bx, side, F, slope, prism, stair }; // anche per chiesavilla.js
// grata a rombi davanti a una finestra (x centro, y davanzale)
function diamondGrate(kit, x, y, w, h, col) {
  for (const xx of [x - w / 2, x + w / 2]) kit.box('metal', col, xx - 0.02, xx + 0.02, y, y + h, 0.04, 0.07);
  for (const yy of [y, y + h]) kit.box('metal', col, x - w / 2, x + w / 2, yy - 0.02, yy + 0.02, 0.04, 0.07);
  const L = Math.hypot(w / 2, h / 2);
  for (const sg of [-1, 1]) for (const yc of [y + h / 4, y + 3 * h / 4]) { const g = new THREE.BoxGeometry(L * 1.0, 0.025, 0.02); g.rotateZ(sg * Math.atan2(h / 2, w)); geo(kit, 'metal', g, col, x, yc, 0.055); }
  kit.box('metal', col, x - 0.012, x + 0.012, y, y + h, 0.045, 0.065);
}

// ================================================================ lato ovest
const LES_W = '#efeee8', LES_G = '#7e8382', LES_F = '#a08758';
function lesene(kit, bd) { // casa bianca a lesene grigie (367675643)
  const P = bd.poly, H = 3.55;
  extrude(kit, P, 0, H, 'plaster', LES_W);
  const e = F(P, 1, 0); // fronte sulla via (est)
  const L = e.L, RU = 10.6, hS = (u) => 3.38 + (u + 1.0) * 0.196, hN = (u) => 5.62 - (u - RU) * 0.25, hr = (u) => (u < RU ? hS(u) : hN(u));
  side(kit, e, (u) => {
    const s = Math.sign(u(1) - u(0));
    // timpano asimmetrico: muro fino sotto le falde, per tutta la profondità della casa
    prism(kit, 'plaster', LES_W, [[u(0), H - 0.02], [u(RU), hr(RU) - 0.18], [u(L), hr(L) - 0.18], [u(L), H - 0.02]], -10.4, 0.0);
    // falde: sud lunga, nord corta; sporti profondi con l'intradosso in legno scuro
    const fs = (a, b, ya, yb) => { slope(kit, 'roof', '#8a6a58', u(a), ya + 0.12, u(b), yb + 0.12, 1.05, -11.4, 0.1); slope(kit, 'matte', '#6f5d4c', u(a), ya, u(b), yb, 1.0, -11.3, 0.04); };
    fs(-1.0, RU, hS(-1.0), hS(RU)); fs(RU, L + 0.9, hN(RU), hN(L + 0.9));
    { const g = new THREE.CylinderGeometry(0.07, 0.07, 12.5, 8, 1, true); g.rotateX(Math.PI / 2); geo(kit, 'metal', g, '#5a4a3e', u(-1.05), hS(-1.0) - 0.05, -5.2); } // canale sud
    // zoccolo grigio, lesene fino alla falda
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.9, LES_G, 0.05);
    for (const d of [0.25, 2.95, 5.45, 9.85, L - 0.25]) bx(kit, 'plaster', LES_G, u(d - 0.25), u(d + 0.25), 0.9, hr(d) - 0.2, 0, 0.07);
    // finestre a nastro con le tapparelle color legno: due, due, tre ante
    const wf = (d0, d1, n) => { const w = (d1 - d0) / n; for (let k = 0; k < n; k++) win(kit, u(d0 + w * (k + 0.5)), 1.25, w - 0.06, 1.65, { frame: LES_F, sill: '#d6d2c8', shut: { type: 'roller', col: '#9c7f5c', closed: 0.28 + 0.1 * (k % 2) }, mull: 1, guide: LES_F }); };
    wf(0.75, 2.5, 2); wf(3.45, 5.0, 2); wf(6.2, 9.4, 3);
    // grigliato in legno marrone sull'angolo della veranda
    for (let y = 1.0; y < 2.9; y += 0.18) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.9, 0.025, 0.02); g.rotateZ(sg * 0.6); geo(kit, 'matte', g, '#5a3a28', u(-0.5), y, 0.05); }
    bx(kit, 'matte', '#4a3024', u(-0.97), u(-0.03), 0.9, 2.95, 0.03, 0.05); void s;
  });
  // veranda sul lato sud: tetto a una falda su pilastri bianchi, parapetto, vetrate in fondo
  const es = F(P, 0, -1);
  side(kit, es, (u, Ls) => {
    const d = 2.5, x0 = Math.min(u(-0.6), u(Ls + 0.3)), x1 = Math.max(u(-0.6), u(Ls + 0.3));
    { const g = new THREE.BoxGeometry(x1 - x0, 0.08, Math.hypot(d + 0.4, 0.35)); g.rotateX(Math.atan2(0.35, d + 0.4)); g.translate((x0 + x1) / 2, 2.62, (d + 0.4) / 2); kit.add('roof', g, '#9a5a42'); }
    kit.box('matte', '#4a3e34', x0, x1, 2.25, 2.45, d + 0.35, d + 0.42);
    for (let x = x0 + 0.15; x < x1; x += 2.3) kit.box('plaster', '#f2f1ec', x - 0.14, x + 0.14, 0, 2.3, d - 0.14, d + 0.14);
    kit.box('plaster', '#eeede8', x0, x1, 0, 0.75, d - 0.08, d + 0.08); plinth(kit, x0, x1, 0.35, LES_G, d + 0.1);
    kit.box('glass', '#5c6a70', x0 + 0.2, x0 + 2.1, 0.8, 2.2, d - 0.02, d + 0.02); // vetrata della veranda (in fondo, verso ovest)
    for (const x of [1.2, 3.4, 5.6, 7.8]) win(kit, Math.min(u(x), x1 - 0.6), 1.0, 0.9, 1.3, { frame: LES_F, shut: { type: 'roller', col: '#9c7f5c', closed: 0.4 }, guide: LES_F });
    kit.box('matte', '#d4cfc4', x0, x1, 0, 0.18, 0, d); // pavimento rialzato
  });
  // gradini in pietra all'angolo sud-est
  side(kit, e, (u) => { for (let k = 0; k < 3; k++) bx(kit, 'matte', '#d2ccc0', u(-1.6), u(-0.1), 0, 0.18 * (k + 1), 0.25 + k * 0.32, 1.3 - 0.0 * k); });
  bd.h = 6.2; if (bd.collider) bd.collider.height = H;
}

const CRM = '#ecdcb6', CRM_T = '#f4ead2';
function crema(kit, bd) { // casa crema con la scala esterna lungo la facciata (367674095)
  const P = bd.poly, H = 6.1, G1 = 3.05;
  extrude(kit, P, 0, H, 'plaster', CRM);
  const R = roof(kit, P, H + 0.05, { eave: 0.85, pitch: 0.3, col: '#6e6862', fascia: '#5a4a40', wall: CRM, soffit: '#f3efe6', gutter: '#5a4a40' });
  chimney(kit, 274.5, 106.4, H - 1, R.top + 1.0, { col: '#f1ede4', cap: '#cfc9be', style: 'slab', w: 0.55, d: 0.55 });
  antenna(kit, 276.0, 101.0, R.top - 0.3, 2.0);
  const e = F(P, 1, 0), L = e.L;
  side(kit, e, (u) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.25, '#d9ccae');
    // piano terra: portoncino marrone e lampada, basculante rosso a doghe verticali verso nord
    door(kit, u(4.95), 0.12, 1.0, 2.25, '#5a3424', { panels: true, surround: CRM_T });
    lampW(kit, u(6.0), 1.9, '#3a3330');
    garage(kit, Math.min(u(7.2), u(9.4)), Math.max(u(7.2), u(9.4)), 2.3, '#8e2c22', { ribs: false, vert: true, frame: '#7a2820' });
    // poggiolo lungo a sbarre grigie da metà facciata a nord, con la porta e la finestra
    balcony(kit, Math.min(u(3.6), u(L)), Math.max(u(3.6), u(L)), G1, 1.15, { rail: '#5c6064', style: 'bars', step: 0.13, slab: '#e4dccb', sides: true });
    french(kit, u(5.2), G1, 1.0, 2.25, { frame: '#5a3424', shut: { type: 'none' }, mull: 0 });
    kit.box('matte', '#5a3424', u(5.2) - 0.45, u(5.2) + 0.45, G1, G1 + 2.2, -0.005, 0.03);
    win(kit, u(8.6), G1 + 0.2, 0.75, 1.75, { frame: '#f2ede4', shut: { type: 'roller', col: '#8a3a2a', closed: 0.15 }, mull: 1 });
    // scala dritta addossata dal marciapiede a sud fino al pianerottolo; pianerottolo coperto dalla tenda a righe
    stair(kit, u(-0.2), u(3.4), G1, 0.0, 1.0, { col: '#e8e0d0', wall: CRM, rail: '#5c6064' });
    kit.box('matte', '#e4dccb', Math.min(u(0.0), u(3.7)), Math.max(u(0.0), u(3.7)), G1 - 0.16, G1, 0, 1.15);
    win(kit, u(1.6), G1 + 0.9, 1.2, 1.2, { frame: '#5a3424', shut: { type: 'roller', col: '#8a3a2a', closed: 0.1 }, mull: 1 });
    awning(kit, Math.min(u(0.2), u(3.5)), Math.max(u(0.2), u(3.5)), G1 + 2.55, 1.3, '#efe4cc', { stripes: '#7a2a22', drop: 0.35 });
    lampW(kit, u(3.0), G1 + 2.1, '#3a3330');
    // pilastro d'angolo del portico sotto il poggiolo, verso sud
    kit.box('plaster', CRM_T, Math.min(u(-0.25), u(0.15)), Math.max(u(-0.25), u(0.15)), 0, G1, 1.0, 1.15);
    pipe(kit, u(L - 0.15), 0, R.e, '#5a4a40');
  });
  side(kit, F(P, 0, 1), (u, L2) => { // nord: finestre, porta di servizio, poggiolino
    plinth(kit, Math.min(u(0), u(L2)), Math.max(u(0), u(L2)), 0.25, '#d9ccae');
    for (const d of [2.0, 5.6]) { win(kit, u(d), 0.95, 1.1, 1.35, { frame: '#f2ede4', shut: { type: 'roller', col: '#8a3a2a', closed: 0.3 } }); win(kit, u(d), G1 + 0.9, 1.1, 1.35, { frame: '#f2ede4', shut: { type: 'roller', col: '#8a3a2a', closed: 0.2 } }); }
    door(kit, u(8.4), 0.12, 0.9, 2.2, '#6a4430', { glazed: true });
    balcony(kit, Math.min(u(8.8), u(L2 - 0.1)), Math.max(u(8.8), u(L2 - 0.1)), G1, 0.9, { rail: '#5c6064' });
  });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}

const BUN = '#ddd3bd', LARCH = '#b98a58';
function bungalow(kit, bd) { // villetta nuova beige (367675140): tetto in lamiera scura sui travetti, timpano a sud
  const P = bd.poly, H = 3.45;
  extrude(kit, P, 0, H, 'plaster', BUN);
  const EW = [[274.8, 119.5], [280.5, 120.5], [278.8, 129.9], [273.1, 128.9]]; // ala est, colmo nord-sud
  const WW = [[269.7, 117.2], [275.0, 118.1], [273.1, 128.9], [267.9, 128.0]];  // ala ovest, più bassa
  roof(kit, WW, H, { gable: true, eave: 0.55, pitch: 0.3, col: '#55585a', fascia: '#4a4c4e', wall: BUN, rafters: LARCH, rafterStep: 0.7, gutter: '#5a4232' });
  const R = roof(kit, EW, H, { gable: true, eave: 0.75, pitch: 0.36, col: '#55585a', fascia: '#4a4c4e', wall: BUN, rafters: LARCH, rafterStep: 0.75, gutter: '#5a4232' });
  side(kit, F(P, 1, 0), (u, L) => { // est sulla via: tapparella bianca grande e finestrella, testate dei travetti
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.2, '#c9bfa8');
    // da sud: finestrella, tapparella grande, lampada a scatola; il pluviale all'angolo nord
    win(kit, u(1.6), 1.45, 0.62, 0.62, { frame: '#f4f2ec', sill: '#efece4', shut: { type: 'none' }, mull: 0 });
    win(kit, u(4.9), 0.9, 1.25, 1.35, { frame: '#f4f2ec', sill: '#efece4', shut: { type: 'roller', col: '#e6e4de', closed: 1 }, surround: { col: '#e6dfcf', w: 0.1 } });
    kit.box('matte', '#9a6a4a', u(6.9) - 0.09, u(6.9) + 0.09, 2.2, 2.38, 0, 0.05); // lampada a scatola
    pipe(kit, u(L - 0.3), 0, R.e, '#5a4232');
  });
  side(kit, F(EW, 0, -1), (u, L) => { // timpano a sud: porta, portafinestra ad arco col poggiolino bombato bianco
    door(kit, u(L / 2), 0.1, 1.0, 2.25, '#6a6c6e', { glazed: true, surround: '#e8e2d4' });
    const xc = u(L / 2), y0 = 3.55;
    french(kit, xc, y0, 0.8, 1.6, { frame: '#f4f2ec', shut: { type: 'none' }, mull: 0 });
    { const g = new THREE.CircleGeometry(0.4, 16, 0, Math.PI); geo(kit, 'glass', g, '#2e3a44', xc, y0 + 1.6, 0.01); const r = new THREE.TorusGeometry(0.44, 0.05, 6, 16, Math.PI); geo(kit, 'matte', r, '#efe9dc', xc, y0 + 1.6, 0.02); }
    { const g = new THREE.CylinderGeometry(0.62, 0.62, 0.95, 16, 1, true, -Math.PI / 2, Math.PI); g.scale(1, 1, 0.55); geo(kit, 'metal', g, '#f1f1ee', xc, y0 + 0.5, 0); for (let a = -1.4; a <= 1.4; a += 0.2) kit.box('metal', '#f1f1ee', xc + Math.sin(a) * 0.62 - 0.01, xc + Math.sin(a) * 0.62 + 0.01, y0, y0 + 0.98, Math.cos(a) * 0.34 - 0.01, Math.cos(a) * 0.34 + 0.01); }
    kit.box('matte', '#e8e4da', xc - 0.65, xc + 0.65, y0 - 0.1, y0, 0, 0.38);
    win(kit, u(0.9), 2.0, 0.5, 0.5, { frame: '#f4f2ec', shut: { type: 'none' }, mull: 0 });
  });
  bd.h = R.top + 0.5; if (bd.collider) bd.collider.height = H;
}

const VER = '#d8c9a6', PINK = '#b98a72', BRK = '#c99a78';
function veranda(kit, bd) { // casa beige con la veranda (367675046)
  const P = bd.poly, H = 6.2, G1 = 3.0;
  extrude(kit, P, 0, H, 'plaster', VER);
  const R = roof(kit, P, H + 0.05, { eave: 0.9, pitch: 0.28, col: '#6e655c', fascia: '#4a3e34', wall: VER, soffit: '#efe6d2', gutter: '#5a4a3e' });
  chimney(kit, 269.0, 141.0, H - 1, R.top + 1.1, { col: '#d8c9a6', cap: '#8a6a58' });
  const e = F(P, 1, 0), L = e.L, V0 = 4.0; // la veranda da 4 m a nord
  side(kit, e, (u) => {
    // tratto sud pieno: finestre bianche con le tapparelle, sopra e sotto
    for (const d of [1.0, 2.8]) { win(kit, u(d), 0.95, 0.95, 1.35, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e8e4da', closed: 0.3 } }); win(kit, u(d), G1 + 0.9, 0.95, 1.35, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e8e4da', closed: 0.3 } }); }
    // portico al piano terra rientrato di 1,6 m: fondo scuro, finestra, portoncino, pilastri rosati, muretto in mattoni con le piante
    const x0 = Math.min(u(V0), u(L)), x1 = Math.max(u(V0), u(L)), D = 1.6;
    kit.box('dark', '#5a5248', x0, x1, 0.2, G1 - 0.25, -0.02, 0.0);
    kit.box('plaster', '#cdbd98', x0, x1, 0.2, G1 - 0.25, 0.0, 0.01);
    win(kit, u(V0 + 3.2), 0.95, 1.5, 1.3, { frame: '#f2efe8', shut: { type: 'roller', col: '#e8e4da', closed: 0.15 }, mull: 2 });
    door(kit, u(V0 + 6.0), 0.2, 0.9, 2.2, '#4a3a30', { glazed: true, frame: '#3a2e26' });
    win(kit, u(V0 + 8.4), 0.95, 1.2, 1.3, { frame: '#f2efe8', shut: { type: 'roller', col: '#e8e4da', closed: 0.2 } });
    kit.box('matte', '#c9c0ae', x0, x1, 0, 0.2, 0, D); // pavimento
    kit.box('matte', PINK, x0, x1, G1 - 0.3, G1 + 0.05, 0, D); // trave del solaio
    for (const d of [V0 + 0.2, V0 + 4.6, V0 + 9.0, L - 0.2]) bx(kit, 'plaster', PINK, u(d - 0.17), u(d + 0.17), 0, G1, D - 0.34, D);
    kit.box('matte', BRK, x0, x1, 0, 0.75, D - 0.26, D); kit.box('matte', '#ddd6c8', x0, x1, 0.75, 0.8, D - 0.3, D + 0.03); // muretto con la copertina
    // tenda a righe sul portico (lato sud)
    awning(kit, x0 + 0.2, x0 + 3.4, G1 - 0.35, 0.9, '#f2efe6', { stripes: '#3a3a38', drop: 0.25, valance: 0.15 });
    // veranda chiusa al primo piano: parapetto in mattoni con le fasce a rombi in rilievo, nastro di vetrate, pilastri
    kit.box('matte', BRK, x0, x1, G1 + 0.05, G1 + 1.05, D - 0.25, D);
    for (let x = x0 + 0.6; x < x1 - 1.0; x += 3.2) for (const [dx, w] of [[0, 2.0], [0.25, 1.5], [0.5, 1.0], [0.75, 0.5]]) {
      kit.box('matte', shade(BRK, 0.9), x + dx, x + dx + w, G1 + 0.55 - dx * 0.25, G1 + 0.62 - dx * 0.25, D, D + 0.03);
      kit.box('matte', shade(BRK, 0.9), x + dx, x + dx + w, G1 + 0.45 + dx * 0.25, G1 + 0.52 + dx * 0.25, D, D + 0.03); }
    kit.box('matte', PINK, x0, x1, G1 + 1.05, G1 + 1.12, D - 0.3, D + 0.04);
    for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.95) { kit.box('glass', '#3e4a50', x, x + 0.9, G1 + 1.12, H - 0.55, D - 0.2, D - 0.18); kit.box('matte', '#c9b48a', x - 0.03, x + 0.03, G1 + 1.12, H - 0.55, D - 0.22, D - 0.16); }
    kit.box('matte', PINK, x0, x1, H - 0.55, H - 0.1, D - 0.3, D + 0.04); // architrave
    kit.box('plaster', VER, x0, x1, G1 + 0.05, H - 0.1, 0, D - 0.3); // (fondo della veranda)
    kit.box('matte', '#bfb2a0', x0, x1, H - 0.1, H, 0, D);
    // piante grasse e vasi sul muretto
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.42) { const c = ['#b5643c', '#e8e2d6', '#a0583a'][Math.round(x * 3) % 3]; kit.box('matte', c, x - 0.1, x + 0.1, 0.8, 0.96, D - 0.2, D - 0.05); hedgeBox(kit, x - 0.1, x + 0.1, 0.94, 1.15 + (Math.abs(Math.sin(x * 5)) * 0.25), D - 0.2, D - 0.05, 'box', { ends: [true, true] }); }
  });
  side(kit, F(P, 0, -1), (u, L2) => { for (const d of [2.0, 5.5, 8.6]) { win(kit, u(d), 0.95, 1.0, 1.3, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e8e4da', closed: 0.4 } }); win(kit, u(d), G1 + 0.9, 1.0, 1.3, { frame: '#f4f2ec', shut: { type: 'roller', col: '#e8e4da', closed: 0.4 } }); } void L2; });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}

// ================================================================ lato est
const PNK = '#e6c3b6';
function garRosa(kit, bd) { // capannoncino rosa dei garage con la pensilina in lamiera (367675343, metà est del lotto)
  const P = bd.poly, H = 3.3;
  extrude(kit, P, 0, H, 'plaster', PNK);
  flatRoof(kit, P, H, { fascia: '#e6ded4', over: 0.1, th: 0.15, top: '#7a7670' });
  side(kit, F(P, -1, 0), (u, L) => { // ovest sul vialetto: due portoni in lamiera scura, pensilina su mensole
    garage(kit, Math.min(u(2.2), u(5.0)), Math.max(u(2.2), u(5.0)), 2.55, '#4a4e50', { ribs: false, vert: true, frame: '#3a3d40' });
    garage(kit, Math.min(u(6.2), u(9.0)), Math.max(u(6.2), u(9.0)), 2.3, '#8a8e90', { pitch: 0.18, frame: '#6a6e70' });
    kit.box('metal', '#9a9ea0', Math.min(u(0.5), u(L - 0.3)), Math.max(u(0.5), u(L - 0.3)), H - 0.05, H + 0.08, 0, 2.6);
    kit.box('metal', '#6a6e70', Math.min(u(0.5), u(L - 0.3)), Math.max(u(0.5), u(L - 0.3)), H - 0.25, H - 0.05, 2.5, 2.6);
    for (const d of [0.7, 5.6, 10.6]) { kit.box('metal', '#5a5e60', u(d) - 0.04, u(d) + 0.04, H - 0.9, H - 0.05, 0, 0.08); const g = new THREE.BoxGeometry(0.06, 0.06, 2.2); g.rotateX(-0.35); geo(kit, 'metal', g, '#5a5e60', u(d), H - 0.45, 1.1); }
    pipe(kit, u(0.3), 0, H, '#7a5a48');
  });
  bd.h = H + 0.3; if (bd.collider) bd.collider.height = H;
}
function rosa(kit, bd) { // casa rosa (367674760): scala addossata sotto la tettoia in legno, poggiolo col cannicciato
  const P = bd.poly, H = 6.3, G1 = 3.0;
  extrude(kit, P, 0, H, 'plaster', PNK);
  const R = roof(kit, P, H + 0.05, { eave: 0.7, pitch: 0.3, col: '#7a5a48', fascia: '#4a3628', wall: PNK, soffit: '#efe2da', gutter: '#4a3628' });
  chimney(kit, 300.0, 86.2, H - 1, R.top + 0.9, { col: '#ecdcd2', cap: '#8a5a44' });
  side(kit, F(P, -1, 0), (u, L) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.22, '#c8b0a6');
    // a sud: portafinestra vecchia a due ante sotto il poggiolo, con i civici
    french(kit, u(1.7), 0.12, 1.25, 2.4, { frame: '#d8d0c0', glass: '#5a5e58', shut: { type: 'none' }, mull: 1 });
    for (let x = -0.45; x <= 0.46; x += 0.15) kit.box('metal', '#3a3a36', u(1.7) + x - 0.008, u(1.7) + x + 0.008, 1.0, 2.35, 0.02, 0.035);
    kit.box('matte', '#f1f0ec', u(3.6) - 0.12, u(3.6) + 0.12, 1.9, 2.15, 0, 0.02);
    kit.box('glass', '#f0e8d0', u(3.6) - 0.15, u(3.6) + 0.15, 1.45, 1.75, 0, 0.05);
    // finestra grande a due ante e porta vecchia verso nord
    win(kit, u(4.0), 1.0, 1.2, 1.25, { frame: '#e8e6e0', shut: { type: 'none' }, mull: 1 });
    // poggiolo a sud: soletta, ringhiera coperta dal telo verde a foglie, cannicciato appeso sotto la tettoia
    const x0 = Math.min(u(0.3), u(4.8)), x1 = Math.max(u(0.3), u(4.8)), D = 1.35;
    kit.box('matte', '#e2d6cc', x0, x1, G1 - 0.18, G1, 0, D);
    kit.box('matte', '#3e5a34', x0, x1, G1, G1 + 1.0, D - 0.06, D - 0.02); kit.box('metal', '#3a3a36', x0, x1, G1 + 0.98, G1 + 1.03, D - 0.08, D);
    kit.box('matte', '#3e5a34', x0 - 0.0, x0 + 0.04, G1, G1 + 1.0, 0, D);
    kit.box('matte', '#8f7a58', x0 + 0.1, x1 - 0.1, G1 + 1.6, H - 0.25, D - 0.12, D - 0.08); // cannicciato
    for (let x = x0 + 0.15; x < x1 - 0.1; x += 0.05) kit.box('matte', '#6f5c40', x, x + 0.012, G1 + 1.6, H - 0.25, D - 0.08, D - 0.075);
    kit.box('matte', '#c83a3a', x1 - 1.4, x1 - 0.3, G1 + 0.2, G1 + 1.4, D + 0.02, D + 0.04); kit.box('matte', '#f0ece4', x1 - 1.38, x1 - 0.32, G1 + 0.3, G1 + 1.3, D + 0.045, D + 0.05); // tovaglia a quadri stesa
    french(kit, u(2.6), G1, 1.1, 2.2, { frame: '#e8e6e0', shut: { type: 'none' }, mull: 1 });
    ac(kit, u(4.2), G1 + 2.2);
    // scala addossata: sale da nord (u 11.5) al poggiolo (u 4.8), ringhiera nera a sbarre
    stair(kit, u(11.9), u(4.8), G1, 0.0, 1.0, { col: '#ccc6ba', wall: PNK, rail: '#2e2e2c' });
    // tettoia in legno sopra scala e poggiolo: falda unica lungo il muro, travetti e mensole
    const tA = 0.0, tB = 11.0, yA = H - 0.4, yB = H - 1.9;
    slope(kit, 'roof', '#7a4e38', u(tA), yA + 0.1, u(tB), yB + 0.1, 0, 1.7, 0.08);
    for (let d = tA + 0.3; d < tB; d += 0.75) { const y = yA + (yB - yA) * (d - tA) / (tB - tA); kit.box('matte', '#8a5a3a', u(d) - 0.05, u(d) + 0.05, y - 0.12, y, 0, 1.7); const g = new THREE.BoxGeometry(0.08, 0.08, 1.2); g.rotateX(Math.PI / 4); geo(kit, 'matte', g, '#8a5a3a', u(d), y - 0.5, 0.4); }
    slope(kit, 'matte', '#6a4430', u(tA), yA - 0.08, u(tB), yB - 0.08, 1.62, 1.72, 0.16);
  });
  bd.h = R.top + 1; if (bd.collider) bd.collider.height = H;
}
const YEL = '#e8c94e';
function gialla(kit, bd) { // villetta gialla bassa (367674120)
  const P = bd.poly, H = 2.85;
  extrude(kit, P, 0, H, 'plaster', YEL);
  const R = roof(kit, P, H + 0.05, { eave: 0.6, pitch: 0.32, col: '#b5643e', fascia: '#e9e2d2', wall: YEL, soffit: '#f2ecde', gutter: '#6a4a38' });
  chimney(kit, 303.5, 112.0, H - 0.5, R.top + 1.0, { col: '#c9c4bb', style: 'hood', cap: '#7d7f80' });
  side(kit, framesOf(P)[1], (u, L) => { // ovest sul giardino in ghiaia: tre finestre con le tapparelle verdi
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.25, '#d8d2c4');
    for (const d of [1.4, 3.7, 5.9]) win(kit, u(d), 0.95, 0.9, 1.25, { frame: '#f2f0ea', sill: '#efece4', shut: { type: 'roller', col: '#3e6a4a', closed: 0.3 }, surround: { col: '#f2ecd8', w: 0.1 } });
    kit.box('matte', '#f4f4f0', u(6.8) - 0.15, u(6.8) + 0.15, 1.1, 1.4, 0, 0.05);
    ac(kit, u(0.7), 1.4);
    pipe(kit, u(L - 0.2), 0, R.e, '#6a4a38');
  });
  bd.h = R.top + 1; if (bd.collider) bd.collider.height = H;
}
const TWH = '#efeeea';
function torre(kit, bd) { // casa bianca (367675540): torre delle feritoie, scala a sbalzo in pietra col parapetto ramato
  const P = bd.poly, H = 6.3, G1 = 3.0;
  extrude(kit, P, 0, H, 'plaster', TWH);
  const R = roof(kit, P, H + 0.05, { eave: 0.6, pitch: 0.3, col: '#7a6a5e', fascia: '#4a3a30', wall: TWH, soffit: '#f2efe8', gutter: '#5a4232' });
  // torre a capanna più alta nella metà sud, con le tre feritoie sotto il colmo
  const T = [[293.7, 116.1], [294.6, 109.8], [299.6, 110.6], [298.7, 116.9]];
  extrude(kit, T, H, H + 1.8, 'plaster', TWH);
  const RT = roof(kit, T, H + 1.85, { gable: true, eave: 0.45, pitch: 0.42, col: '#7a6a5e', fascia: '#4a3a30', wall: TWH, gutter: '#5a4232' });
  side(kit, F(T, -1, 0), (u) => { for (const d of [2.3, 3.0, 3.7]) win(kit, u(d), H + 0.3, 0.22, 1.2, { frame: '#3a3a3a', glass: '#1e2428', shut: { type: 'none' }, mull: 0, sill: null }); ac(kit, u(4.6), H - 1.2); });
  side(kit, framesOf(P)[0], (u, L) => { // fronte nord-ovest arretrato: garage marrone, finestra con la tenda
    garage(kit, Math.min(u(0.6), u(2.9)), Math.max(u(0.6), u(2.9)), 2.25, '#6a4a32', { ribs: false, vert: false, frame: '#4a3424' });
    win(kit, u(4.6), G1 + 0.85, 1.6, 1.35, { frame: '#b09a6a', shut: { type: 'roller', col: '#c8703e', closed: 0.45 }, mull: 2 });
    awning(kit, u(4.6) - 0.95, u(4.6) + 0.95, G1 + 2.55, 0.7, '#e8e4d8', { drop: 0.4, scallop: true, valance: 0.12 });
    win(kit, u(1.6), G1 + 0.85, 1.0, 1.35, { frame: '#b09a6a', shut: { type: 'roller', col: '#c8703e', closed: 0.5 } });
    awning(kit, u(1.6) - 0.6, u(1.6) + 0.6, G1 + 2.55, 0.7, '#e8e4d8', { drop: 0.4, scallop: true, valance: 0.12 });
    pipe(kit, u(L - 0.15), 0, R.e, '#5a4232'); void L;
  });
  side(kit, F(T, -1, 0), (u, L) => { // sotto la torre: portone marrone, finestra con la grata e i fiori, scala a sbalzo
    door(kit, u(2.0), 0.1, 1.6, 2.3, '#5a3a28', { slats: true });
    win(kit, u(4.2), 0.9, 0.9, 1.1, { frame: '#f2f0ea', shut: { type: 'none' }, grate: '#2a2a28' });
    for (let k = 0; k < 4; k++) hedgeBox(kit, u(3.9) + k * 0.2 - 0.1, u(3.9) + k * 0.2 + 0.1, 0.85, 1.05, 0.05, 0.25, k % 2 ? 'barberry' : 'box', { ends: [true, true] });
    // scala in pietra a sbalzo dal muro, sale da sud a nord al poggiolo della porta
    stair(kit, u(0.2), u(3.8), G1, 0.0, 0.9, { col: '#d0ccc4', open: true, rail: '#b0643a', railStep: 2 });
    balcony(kit, Math.min(u(3.8), u(L - 0.1)), Math.max(u(3.8), u(L - 0.1)), G1, 1.0, { rail: '#9a4a2a', style: 'bars', step: 0.1, slab: '#d6d0c4' });
    door(kit, u(4.8), G1, 0.85, 2.15, '#7a3a20', { panels: true });
    // pergolina in ferro con la tenda sopra la porta
    for (const dx of [-0.6, 0.6]) kit.box('metal', '#b0643a', u(4.8) + dx - 0.02, u(4.8) + dx + 0.02, G1 + 2.3, G1 + 2.35, 0, 1.0);
    kit.box('metal', '#b0643a', u(4.8) - 0.6, u(4.8) + 0.6, G1 + 2.3, G1 + 2.35, 0.95, 1.0);
    for (let k = 0; k < 6; k++) kit.box('matte', '#c8703e', u(4.8) - 0.55, u(4.8) + 0.55, G1 + 2.36, G1 + 2.38, 0.08 + k * 0.15, 0.13 + k * 0.15);
    // legna accatastata sotto la scala
    for (let k = 0; k < 3; k++) kit.box('matte', ['#8a6a48', '#7a5a3a', '#9a7a56'][k], Math.min(u(0.6), u(2.4)), Math.max(u(0.6), u(2.4)), k * 0.3, k * 0.3 + 0.3, 0.1, 0.55);
  });
  bd.h = RT.top + 1; if (bd.collider) bd.collider.height = H; void R;
}
const OCH = '#d9a654', OWH = '#f1f0ec', RRAIL = '#8a3a24';
function ocra(kit, bd) { // casa bianca e ocra (367671598)
  const P = bd.poly, H = 6.2, G1 = 3.0;
  extrude(kit, P, 0, G1, 'plaster', OCH); extrude(kit, P, G1, H, 'plaster', OWH);
  const R = roof(kit, P, H + 0.05, { eave: 1.05, pitch: 0.3, col: '#6a5e56', fascia: '#4a3a30', wall: OWH, rafters: '#ecebe6', rafterStep: 0.65, gutter: '#6a6e72' });
  chimney(kit, 291.0, 140.5, H - 1, R.top + 1.0, { col: '#f0efe9', cap: '#b9b4aa', style: 'slab' });
  side(kit, F(P, -1, 0), (u, L) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.3, '#b98a40');
    // piano terra ocra: due finestre con le grate
    for (const d of [3.0, 8.4]) win(kit, u(d), 0.95, 1.1, 0.85, { frame: '#e8e2d2', shut: { type: 'none' }, grate: '#3a3a36', mull: 1 });
    // loggia d'ingresso al primo piano a sud: timpano sporgente su due pilastri con l'oblò, soletta con la ringhiera rossa
    const x0 = Math.min(u(0.6), u(5.6)), x1 = Math.max(u(0.6), u(5.6)), D = 1.2, xc = u(3.1);
    kit.box('matte', '#e6e2d8', x0, x1, G1 - 0.18, G1, 0, D + 0.25); kit.box('matte', '#cfcac0', x0, x1, G1 - 0.2, G1 - 0.18, D + 0.2, D + 0.25);
    for (const x of [x0 + 0.15, x1 - 0.15, xc]) kit.box('plaster', OWH, x - 0.15, x + 0.15, G1, H - 0.2, D - 0.15, D + 0.15);
    kit.box('plaster', OWH, x0, x1, H - 0.4, H + 0.05, 0, D + 0.2);
    prism(kit, 'plaster', OCH, [[x0 - 0.1, H + 0.05], [x1 + 0.1, H + 0.05], [xc, H + 1.0]], D - 0.05, D + 0.2); // timpano ocra
    { const g = new THREE.CylinderGeometry(0.26, 0.26, 0.06, 18); g.rotateX(Math.PI / 2); geo(kit, 'glass', g, '#2e3a44', xc, H + 0.45, D + 0.22); const r = new THREE.TorusGeometry(0.28, 0.04, 6, 18); geo(kit, 'matte', r, '#efeae0', xc, H + 0.45, D + 0.24); }
    slope(kit, 'roof', '#6a5e56', x0 - 0.35, H + 0.05, xc, H + 1.1, -0.2, D + 0.6, 0.1); slope(kit, 'roof', '#6a5e56', xc, H + 1.1, x1 + 0.35, H + 0.05, -0.2, D + 0.6, 0.1);
    rail(kit, x0 + 0.05, x1 - 0.05, G1, D + 0.2, 1.0, RRAIL, 'bars', { step: 0.13 });
    win(kit, u(1.9), G1 + 0.8, 1.0, 1.4, { frame: '#e8e2d2', shut: { type: 'roller', col: '#b9b4a8', closed: 0.55 } });
    awning(kit, u(1.9) - 0.7, u(1.9) + 0.7, G1 + 2.55, 0.8, '#ece8de', { drop: 0.5, scallop: true, valance: 0.15 });
    door(kit, u(4.3), G1, 0.95, 2.2, '#7a4428', { panels: true });
    awning(kit, u(4.3) - 0.6, u(4.3) + 0.6, G1 + 2.55, 0.8, '#ece8de', { drop: 0.5, scallop: true, valance: 0.15 });
    // scala in graniglia con la ringhiera rossa: sale da nord al ballatoio
    stair(kit, u(9.8), u(5.6), G1, 0.05, 1.0, { col: '#c9c4b8', open: false, wall: OCH, rail: RRAIL });
    // primo piano bianco a nord: due finestre grandi con le tapparelle chiare scrostate
    for (const d of [7.6, 9.8]) win(kit, u(d), G1 + 0.8, 1.1, 1.4, { frame: '#f2f0ea', shut: { type: 'roller', col: '#d8d4cc', closed: 0.9 } });
    pipe(kit, u(L - 0.15), 0, R.e, '#6a6e72'); pipe(kit, u(6.3), 0, R.e, '#6a6e72');
  });
  side(kit, F(P, 0, 1), (u, L2) => { for (const d of [2.4, 6.4]) { win(kit, u(d), 0.95, 1.0, 0.85, { frame: '#e8e2d2', shut: { type: 'none' }, grate: '#3a3a36' }); win(kit, u(d), G1 + 0.8, 1.1, 1.4, { frame: '#f2f0ea', shut: { type: 'roller', col: '#d8d4cc', closed: 0.7 } }); awning(kit, u(d) - 0.7, u(d) + 0.7, G1 + 2.55, 0.7, '#ece8de', { drop: 0.45, scallop: true, valance: 0.12 }); } void L2; });
  side(kit, F(P, 0, -1), (u, L2) => { door(kit, u(3.0), 0.1, 1.0, 2.2, '#6a4a32', {}); garage(kit, Math.min(u(5.0), u(7.4)), Math.max(u(5.0), u(7.4)), 2.2, '#6a4a32', { ribs: false, frame: '#4a3424' }); for (const d of [3.0, 6.2, 9.2]) { win(kit, u(d), G1 + 0.8, 1.0, 1.4, { frame: '#f2f0ea', shut: { type: 'roller', col: '#d8d4cc', closed: 0.6 } }); awning(kit, u(d) - 0.65, u(d) + 0.65, G1 + 2.55, 0.7, '#ece8de', { drop: 0.45, scallop: true, valance: 0.12 }); } ac(kit, u(1.0), 1.2); void L2; });
  bd.h = R.top + 1.2; if (bd.collider) bd.collider.height = H;
}
const STONE = '#b8ab92';
function stoneWall(kit, x0, x1, y0, y1, z, r) { // muro rivestito in pietra a spacco: conci chiari e scuri
  kit.box('matte', STONE, x0, x1, y0, y1, z, z + 0.04);
  for (let y = y0 + 0.05; y < y1 - 0.1; y += 0.24) for (let x = x0 + ((y * 7) % 0.3); x < x1 - 0.2; x += 0.35 + r() * 0.3) kit.box('matte', ['#a89a80', '#c9bea8', '#9a8c74', '#d2c8b2'][Math.floor(r() * 4)], x, Math.min(x1, x + 0.25 + r() * 0.3), y, y + 0.18, z + 0.04, z + 0.07);
}
function tettoia(kit, bd) { // posto auto coperto e portico in pietra (367674056)
  const P = bd.poly, H = 2.6, r = mulberry(3311);
  const R = roof(kit, P, H, { eave: 0.4, pitch: 0.3, col: '#b5603e', fascia: '#efeae0', wall: '#f2efe8', soffit: '#efeae0', gutter: '#6a4a38' });
  side(kit, F(P, 0, 1), (u, L) => { stoneWall(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0, H, -0.02, r); }); // muro di fondo verso la casa
  for (const [x, y] of [[284.3, 158.0], [284.0, 161.5], [284.1, 165.2], [288.4, 165.8], [295.6, 159.0]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('plaster', '#f2efe8', -0.16, 0.16, 0, H, -0.16, 0.16); I(kit); }
  surfaceLater.push([P, 'concrete']);
  bd.h = R.top + 0.3; if (bd.collider) { bd.collider.height = 0.01; }
}
const ACR = '#e4d4a6', APK = '#e6bc9c';
function archi(kit, bd) { // casa crema con la loggia ad archi (367675778)
  const P = bd.poly, H = 6.0, G1 = 2.9, r = mulberry(3312);
  extrude(kit, P, 0, H, 'plaster', ACR);
  const R = roof(kit, P, H + 0.05, { eave: 0.7, pitch: 0.3, col: '#8a5a44', fascia: '#e9e2d2', wall: ACR, soffit: '#f2ead8', gutter: '#6a4a38' });
  chimney(kit, 296.0, 170.6, H - 1, R.top + 1.1, { col: '#ddd0b0', style: 'hood', cap: '#6a6a6a' });
  side(kit, F(P, -1, 0), (u, L) => {
    stoneWall(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0, G1 - 0.15, 0, r); // piano terra in pietra
    kit.box('matte', '#ded6c4', Math.min(u(0), u(L)), Math.max(u(0), u(L)), G1 - 0.2, G1 - 0.05, 0, 0.12);
    door(kit, u(5.2), 0.1, 0.9, 2.1, '#5a3a28', {}); win(kit, u(7.6), 0.8, 0.9, 1.0, { frame: '#e6e0d0', shut: { type: 'none' }, grate: '#2a2a28' });
    // loggia a due archi a nord col fondo rientrato e le tapparelle grigie abbassate
    const a0 = 4.6, aw = 1.75;
    for (let k = 0; k < 2; k++) { const xc = u(a0 + aw * (k + 0.5));
      kit.box('dark', '#4a4a48', xc - aw / 2 + 0.15, xc + aw / 2 - 0.15, G1, G1 + 1.8, -0.3, -0.28);
      kit.box('matte', '#8a8c8a', xc - aw / 2 + 0.15, xc + aw / 2 - 0.15, G1 + 0.2, G1 + 1.9, -0.27, -0.25);
      for (let y = G1 + 0.25; y < G1 + 1.9; y += 0.06) kit.box('matte', '#6e706e', xc - aw / 2 + 0.15, xc + aw / 2 - 0.15, y, y + 0.01, -0.25, -0.24);
      const g = new THREE.TorusGeometry(aw / 2 - 0.08, 0.09, 6, 16, Math.PI); geo(kit, 'matte', g, '#f2ead6', xc, G1 + 1.8, 0.03);
      const c = new THREE.CircleGeometry(aw / 2 - 0.15, 16, 0, Math.PI); geo(kit, 'matte', c, '#8a8c8a', xc, G1 + 1.8, -0.25); }
    for (const d of [a0, a0 + aw, a0 + 2 * aw]) bx(kit, 'plaster', '#f2ead6', u(d) - 0.12, u(d) + 0.12, G1, G1 + 1.8, 0, 0.12);
    kit.box('plaster', '#f2ead6', Math.min(u(a0), u(a0 + 2 * aw)) - 0.12, Math.max(u(a0), u(a0 + 2 * aw)) + 0.12, G1, G1 + 0.9, 0.0, 0.18); // parapetto pieno
    // il timpano rosato sopra, sotto lo sporto
    kit.box('plaster', APK, Math.min(u(0), u(L)), Math.max(u(0), u(L)), H - 1.0, H, 0, 0.02);
    // a sud: finestra con le persiane rosse e il poggiolo in cemento, sopra la tenda a cupola grande
    win(kit, u(2.0), G1 + 0.8, 0.9, 1.3, { frame: '#f0ece0', shut: { type: 'roller', col: '#b5453a', closed: 0.6 } });
    kit.box('matte', '#ddd6c4', Math.min(u(0.6), u(3.6)), Math.max(u(0.6), u(3.6)), G1 - 0.05, G1 + 0.95, 0.9, 1.05);
    kit.box('matte', '#ddd6c4', Math.min(u(0.6), u(3.6)), Math.max(u(0.6), u(3.6)), G1 - 0.15, G1, 0, 1.05);
    { const g = new THREE.CylinderGeometry(1.05, 1.05, 2.0, 16, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.75, 1); geo(kit, 'matte', g, '#ece6d6', u(a0 + aw), H - 0.4, 0); }
    // scala a sbalzo in pietra dal giardino alla loggia (da sud a nord, sotto gli archi)
    stair(kit, u(1.0), u(4.5), G1, 0.05, 0.9, { col: '#c6b89c', open: true, rail: null });
  });
  bd.h = R.top + 1.1; if (bd.collider) bd.collider.height = H;
}
const NW = '#e7e5df', NG = '#8a8d8e';
function nuova(kit, bd) { // casa nuova a cubo: piano terra coi due sezionali, solaio sporgente grigio, terrazzo a sud col vetro
  const P = bd.poly, H = 6.4;
  extrude(kit, P, 0, H, 'plaster', NW);
  flatRoof(kit, P, H, { fascia: NG, over: 0.75, th: 0.35, fasciaH: 0.45, top: '#8a8a86', soffit: '#9a9d9e', parapet: 0.1 });
  side(kit, F(P, -1, 0), (u, L) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.12, '#b9b6b0');
    // fascia grigia verticale del vano scala a sud
    kit.box('plaster', '#c9c8c4', Math.min(u(0), u(1.4)), Math.max(u(0), u(1.4)), 0, H, 0, 0.12);
    garage(kit, Math.min(u(2.1), u(5.4)), Math.max(u(2.1), u(5.4)), 2.45, '#f3f3f0', { pitch: 0.3, frame: '#dcdad4' });
    garage(kit, Math.min(u(6.6), u(9.9)), Math.max(u(6.6), u(9.9)), 2.45, '#f3f3f0', { pitch: 0.3, frame: '#dcdad4' });
    for (const d of [3.0, 9.2]) kit.box('matte', '#f6f6f2', u(d) - 0.12, u(d) + 0.12, 2.85, 2.93, 0, 0.06); // lampade a filo
    win(kit, u(4.5), 4.0, 0.62, 0.95, { frame: '#f4f4f2', sill: '#e2e0da', shut: { type: 'none' }, mull: 0 });
    win(kit, u(11.6), 4.0, 0.62, 0.95, { frame: '#f4f4f2', sill: '#e2e0da', shut: { type: 'none' }, mull: 0 });
    win(kit, u(13.2), 1.3, 0.55, 0.85, { frame: '#f4f4f2', sill: '#e2e0da', shut: { type: 'none' }, mull: 0 });
  });
  side(kit, F(P, 0, -1), (u, L) => { // sud: terrazzo al primo piano col parapetto in vetro, portafinestre
    balcony(kit, Math.min(u(0.5), u(7.5)), Math.max(u(0.5), u(7.5)), 3.2, 1.4, { style: 'glass', rail: '#8a8d8e', slab: '#d8d6d0' });
    for (const d of [2.0, 5.0]) french(kit, u(d), 3.2, 1.3, 2.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#c9c8c4', closed: 0.1 }, mull: 1 });
    for (const d of [2.4, 6.4, 10.4]) win(kit, u(d), 1.0, 1.2, 1.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#c9c8c4', closed: 0.3 }, mull: 1 });
    win(kit, u(10.5), 4.0, 1.0, 1.3, { frame: '#5a5e62', shut: { type: 'roller', col: '#c9c8c4', closed: 0.3 } }); void L;
  });
  side(kit, F(P, 0, 1), (u) => { for (const d of [2.5, 6.0, 9.5]) win(kit, u(d), 4.0, 0.6, 0.9, { frame: '#f4f4f2', shut: { type: 'none' }, mull: 0 }); });
  bd.h = H + 0.6; if (bd.collider) bd.collider.height = H;
}
const VIL = '#ece7da';
function villa(kit, bd) { // villa d'angolo con via Marconi (367673852): portico al piano terra, poggiolo in ferro bianco
  const P = bd.poly, H = 6.3, G1 = 3.05;
  extrude(kit, P, 0, H, 'plaster', VIL);
  const R = roof(kit, P, H + 0.05, { eave: 0.9, pitch: 0.28, col: '#5e5650', fascia: '#3e3630', wall: VIL, soffit: '#f2efe8', gutter: '#4a4038' });
  for (const [x, y] of [[284.0, 216.5], [285.6, 211.6]]) chimney(kit, x, y, H - 1, R.top + 0.9, { col: '#e6e0d2', style: 'hood', cap: '#6a6a6a' });
  antenna(kit, 283.0, 214.0, R.top - 0.3, 2.4);
  side(kit, F(P, -1, 0), (u, L) => {
    plinth(kit, Math.min(u(0), u(L)), Math.max(u(0), u(L)), 0.3, '#d6d0c2');
    // portico rientrato a nord-ovest: fondo, pilastro, salotto da giardino
    const x0 = Math.min(u(4.5), u(L)), x1 = Math.max(u(4.5), u(L));
    kit.box('dark', '#5e5a52', x0, x1, 0.15, G1 - 0.2, -0.02, 0.0);
    french(kit, u(7.0), 0.15, 1.4, 2.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.2 }, mull: 1 });
    win(kit, u(9.6), 0.95, 1.1, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.3 } });
    kit.box('matte', '#d8d2c4', x0, x1, 0, 0.15, -0.02, 1.0);
    kit.box('plaster', VIL, x0, x1, G1 - 0.25, G1, -0.02, 1.0);
    for (const d of [4.6, L - 0.2]) bx(kit, 'plaster', VIL, u(d) - 0.2, u(d) + 0.2, 0, G1, 0.6, 1.0);
    for (const [d, c] of [[6.0, '#7a6a5a'], [8.0, '#e8e4dc']]) { kit.box('matte', c, u(d) - 0.4, u(d) + 0.4, 0.15, 0.85, -0.9, -0.1); }
    // a sud: porta e finestre; primo piano: poggiolo lungo in ferro bianco lavorato
    door(kit, u(2.6), 0.15, 1.0, 2.25, '#6a4a32', { panels: true });
    win(kit, u(1.0), 0.95, 0.8, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.3 } });
    balcony(kit, Math.min(u(0.6), u(7.8)), Math.max(u(0.6), u(7.8)), G1, 1.1, { style: 'greca', rail: '#f0efea', slab: '#e2ddd0' });
    for (const d of [1.6, 4.0, 6.6]) french(kit, u(d), G1, 1.1, 2.2, { frame: '#e8e4da', shut: { type: 'roller', col: '#e8e2cc', closed: 0.45 }, mull: 1 });
    for (const d of [9.4]) win(kit, u(d), G1 + 0.85, 1.1, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e8e2cc', closed: 0.5 } });
    lampW(kit, u(3.2), 2.5, '#3a3a38'); pipe(kit, u(0.2), 0, R.e, '#4a4038');
  });
  side(kit, F(P, 0, -1), (u, L) => { for (const d of [2.0, 5.0, 8.2]) { win(kit, u(d), 0.95, 1.0, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.4 } }); win(kit, u(d), G1 + 0.85, 1.0, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.4 } }); } void L; });
  side(kit, F(P, 0, 1), (u, L) => { for (const d of [2.5, 6.2]) { win(kit, u(d), 0.95, 1.0, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.3 } }); win(kit, u(d), G1 + 0.85, 1.0, 1.3, { frame: '#e8e4da', shut: { type: 'roller', col: '#e2dccc', closed: 0.3 } }); } balcony(kit, Math.min(u(7.6), u(L - 0.5)), Math.max(u(7.6), u(L - 0.5)), G1, 1.0, { style: 'greca', rail: '#f0efea' }); });
  bd.h = R.top + 1; if (bd.collider) bd.collider.height = H;
}
function villaGar(kit, bd) { // garage della villa (367670768): basso, intonaco bianco, tetto in coppi, basculante marrone
  const P = bd.poly, H = 2.7;
  extrude(kit, P, 0, H, 'plaster', '#efece4');
  const R = roof(kit, P, H + 0.05, { eave: 0.5, pitch: 0.3, col: '#a85a3e', fascia: '#e9e4d8', wall: '#efece4', gutter: '#6a4a38' });
  side(kit, F(P, -1, 0), (u, L) => { garage(kit, Math.min(u(1.8), u(4.4)), Math.max(u(1.8), u(4.4)), 2.2, '#8a3a26', { ribs: false, vert: true, frame: '#6a2a1c' }); win(kit, u(6.3), 1.1, 0.7, 0.8, { frame: '#e8e4da', shut: { type: 'none' }, grate: '#2a2a28' }); void L; });
  bd.h = R.top + 0.3; if (bd.collider) bd.collider.height = H;
}
function noop(kit, bd) { bd.h = 0.1; if (bd.collider) bd.collider.height = 0.01; } // il volume è già nel blocco dei negozi (marconi.js)

const surfaceLater = [];
export const CANOVA_CUSTOM = {
  [CV.LES]: lesene, [CV.CRE]: crema, [CV.BUN]: bungalow, [CV.VER]: veranda, [CV.BLOCK]: noop,
  [CV.GAR]: garRosa, [CV.ROSA]: rosa, [CV.GIA]: gialla, [CV.TORRE]: torre, [CV.OCRA]: ocra, [CV.TET]: tettoia, [CV.ARCHI]: archi,
  [CV.NEW]: nuova, [CV.VILLA]: villa, [CV.VGAR]: villaGar,
};

// ================================================================ lotti lungo la via
// H: streetHelpers della catena canova (sd -1 = ovest, +1 = est). Le quote y (nord) individuano i tratti come nelle foto.
export function canovaLot(o, H) {
  const { kit, col, scene, W2 } = o, { at } = H, r = mulberry(7404);
  const sOf = (y) => { let lo = 0, hi = o.chain.len; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (at(m, 0, 0).y < y) lo = m; else hi = m; } return (lo + hi) / 2; };
  const FO = W2 + 0.35;
  const P = (y, sd, off = FO) => { const q = at(sOf(y), sd, off); return [q.x, q.y]; };
  const run = (y0, y1, sd, off = FO) => { const out = [], s0 = sOf(y0), s1 = sOf(y1), n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 2)); for (let k = 0; k <= n; k++) { const q = at(s0 + (s1 - s0) * k / n, sd, off); out.push([q.x, q.y]); } return out; };
  const rotAt = (y) => { const q = at(sOf(y), 0, 0).q; return Math.atan2(q.ty, q.tx); };
  const ground = (pts, kind, y = 0.06) => { if (isSurface(kind)) return surface(o, pts, kind, y);
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: kind, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m); };
  const strip = (y0, y1, sd, o0, o1, kind, yy = 0.06) => ground([P(y0, sd, o0), P(y1, sd, o0), P(y1, sd, o1), P(y0, sd, o1)], kind, yy);
  const tree = (sp, x, y, Hh, w, c, light = 0.62, rr = 0.25) => { addTree(sp, x, -y, Hh, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const maple = (x, y, h, w = 1.4) => tree('magnolia', x, y, h, w, '#7a1a26', 0.42, 0.2);
  const olive = (x, y, h, w = 1.2) => tree('pollard', x, y, h, w, '#8a9a78', 0.6, 0.3);
  const loc = (y, sd, off) => { const p = P(y, sd, off); kit.base = new THREE.Matrix4().makeRotationY(rotAt(y) + (sd < 0 ? Math.PI : 0)).setPosition(p[0], 0, -p[1]); }; // x lungo la via, z verso fuori
  // cancello scorrevole in lamiera antracite: o.star rosa dei venti chiara, o.dots puntini a raggiera, o.band fascia orizzontale
  const slide = (y0, y1, sd, o2 = {}) => {
    const A = P(y0, sd), B = P(y1, sd), Lg = Math.hypot(B[0] - A[0], B[1] - A[1]), h = o2.h ?? 1.45, c = o2.col ?? '#3c3f42';
    gate(kit, col, sd > 0 ? A : B, sd > 0 ? B : A, 'sliding', { h, col: c, flasher: o2.flasher, y: 0.04 });
    loc((y0 + y1) / 2, sd, FO); const hw = Lg / 2;
    if (o2.star) for (const xc of o2.star.map((t) => -hw + Lg * t)) for (const zz of [-0.02, 0.02]) {
      const sh = new THREE.Shape(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, rr = k % 2 ? 0.1 : (k % 4 ? 0.26 : 0.42); const x = Math.sin(a) * rr, y = Math.cos(a) * rr; if (k) sh.lineTo(x, y); else sh.moveTo(x, y); }
      const g = new THREE.ShapeGeometry(sh); if (zz < 0) g.rotateY(Math.PI); geo(kit, 'matte', g, '#e9e7e0', xc, h * 0.55, zz); }
    if (o2.dots) for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI, rr = 0.3 + (k % 5) * 0.18; const x = Math.cos(a) * rr * 1.6, y = 0.1 + Math.sin(a) * rr; if (Math.abs(x) < hw - 0.1 && y < h - 0.1) for (const zz of [-0.016, 0.016]) kit.box('matte', '#b9bcbe', x - 0.02, x + 0.02, y, y + 0.04, zz - 0.002, zz + 0.002); }
    if (o2.band) kit.box('metal', '#8a8e90', -hw + 0.1, hw - 0.1, h * 0.55, h * 0.62, -0.02, 0.02);
    I(kit);
  };
  const piers = (ys, sd, o2) => { for (const y of ys) pier(kit, col, ...P(y, sd), rotAt(y), o2); };
  // transenna in cemento a cerchi (casa a lesene)
  const lattice = (y0, y1, sd) => {
    const pts = run(y0, y1, sd); kit.base = new THREE.Matrix4();
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#9a9c98', 0, L, 0, 0.35, -0.1, 0.1); kit.box('matte', '#8e908c', 0, L, 1.0, 1.08, -0.08, 0.08);
      for (let x = 0.25; x < L - 0.15; x += 0.42) { const g = new THREE.TorusGeometry(0.15, 0.035, 5, 12); geo(kit, 'matte', g, '#a4a6a2', x, 0.68, 0); kit.box('matte', '#a4a6a2', x + 0.18, x + 0.24, 0.35, 1.0, -0.03, 0.03); }
      kit.box('matte', '#8e908c', -0.12, 0.12, 0, 1.15, -0.12, 0.12); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.1); }
  };
  // recinzione "a picchetti" in ferro color ruggine (lato est)
  const picket = (y0, y1, sd, h = 1.15) => { const pts = run(y0, y1, sd);
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#c4c0b6', 0, L, 0, 0.2, -0.11, 0.11);
      for (let x = 0.05; x < L - 0.02; x += 0.14) { kit.box('metal', '#8a4a2c', x - 0.035, x + 0.035, 0.2, 0.2 + h, -0.008, 0.008); const g = new THREE.ConeGeometry(0.05, 0.08, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.2); geo(kit, 'metal', g, '#8a4a2c', x, 0.24 + h, 0); }
      for (const yy of [0.35, h - 0.05]) kit.box('metal', '#7a3e24', 0, L, yy, yy + 0.04, -0.02, 0.02);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.3); } };
  // staccionata in cemento effetto legno: doghe orizzontali chiare tra i montanti
  const planks = (pts, h = 1.5) => { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      for (let x = 0; x < L - 0.05; x += 2.0) { const xb = Math.min(L, x + 2.0); kit.box('matte', '#c9c2b2', x - 0.08, x + 0.08, 0, h + 0.1, -0.08, 0.08); for (let y = 0.1; y < h - 0.1; y += 0.2) kit.box('matte', ['#d6cfbf', '#cbc4b3', '#ddd6c6'][Math.round(y * 5) % 3], x + 0.08, xb - 0.08, y, y + 0.17, -0.03, 0.03); }
      kit.box('matte', '#c9c2b2', L - 0.08, L + 0.08, 0, h + 0.1, -0.08, 0.08);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), h); } };
  const pole = (x, y, h = 9) => { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.1, 0.17, h, 8); g.translate(0, h / 2, 0); kit.add('matte', g, '#b9b6ae'); kit.box('metal', '#7a7e80', -0.5, 0.5, h - 0.5, h - 0.42, -0.04, 0.04); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.18, 0.18, 0), h); };

  for (const [pts, kind] of surfaceLater.splice(0)) ground(pts, kind, 0.05);

  // ------------------------------------------------ lato ovest
  // vialetto d'asfalto a sud della casa a lesene, verso i garage in fondo
  strip(66, 73.2, -1, W2, 14, 'asphalt', 0.04);
  // casa a lesene: ghiaia e fioriere davanti, transenne di cemento sul cordolo
  lattice(73.4, 88.0, -1);
  strip(73.6, 87.8, -1, FO + 0.15, 4.2, 'whiteGravel', 0.05);
  for (const [y, w] of [[78, 0.9], [83, 0.8]]) { loc(y, -1, FO + 1.2); kit.box('matte', '#c9c4b8', -w / 2, w / 2, 0, 0.32, -0.2, 0.2); hedgeBox(kit, -w / 2 + 0.05, w / 2 - 0.05, 0.3, 0.55, -0.15, 0.15, 'box', { ends: [true, true] }); I(kit); }
  bush(...P(75.0, -1, FO + 0.8), 1.3, 0.5, '#8a9a6a'); bush(...P(86.6, -1, FO + 0.7), 1.0, 0.6, '#9ab0a0'); // eucalipto
  // casa crema: muretto con pilastri crema e ringhiera a lance nera, scorrevole antracite sul passo carraio della tettoia
  fence(kit, col, run(88.2, 92.0, -1), 'spear', { h: 0.85, col: '#2c2c2a', kerb: { h: 0.45, col: '#ece2c8', w: 0.26 }, postStep: 2.2 });
  slide(92.2, 96.4, -1, { flasher: true, col: '#55595c' });
  fence(kit, col, run(96.6, 107.6, -1), 'spear', { h: 0.85, col: '#2c2c2a', kerb: { h: 0.45, col: '#ece2c8', w: 0.26 }, postStep: 2.2 });
  piers([88.2, 90.2, 92.1, 96.5, 98.7, 100.9, 103.1, 105.3, 107.6], -1, { w: 0.34, h: 1.35, col: '#ece2c8', cap: '#f6f2e8' });
  strip(88.3, 107.6, -1, FO + 0.2, 4.6, 'grass', 0.05);
  strip(92.2, 96.4, -1, FO + 0.1, 10.5, 'pavers', 0.065); // vialetto alla tettoia
  ground([[276.0, 88.2], [283.4, 89.3], [282.4, 96.6], [275.0, 95.4]], 'pavers', 0.065);
  { const TT = [[276.0, 88.2], [283.4, 89.3], [282.4, 95.6], [275.0, 94.5]]; // tettoia in coppi sui quattro pilastri crema
    roof(kit, TT, 2.55, { eave: 0.35, pitch: 0.3, col: '#b0603e', fascia: '#f0e6cc', wall: CRM, soffit: '#efe4cc', gutter: '#6a4a38' });
    for (const [x, y] of TT) { kit.base = new THREE.Matrix4().makeTranslation(x + (x < 280 ? 0.3 : -0.3), 0, -(y + (y < 92 ? 0.3 : -0.3))); kit.box('plaster', CRM, -0.18, 0.18, 0, 2.55, -0.18, 0.18); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 2.5); } }
  olive(...P(93.4, -1, FO + 2.6), 4.6, 1.15);
  ground([P(96.5, -1, FO + 3.0), P(104, -1, FO + 3.0), [280.6, 104], [281.9, 96.5]], 'pavers', 0.065); // lastre davanti al portoncino
  for (const y of [97.4, 103.6]) { loc(y, -1, FO + 3.3); const g = new THREE.CylinderGeometry(0.25, 0.2, 0.42, 12); geo(kit, 'matte', g, '#b5643c', 0, 0.21, 0); I(kit); bush(...P(y, -1, FO + 3.3), 1.25, 0.55, '#4f7a34'); } // limoni in vaso
  // corpo basso a tetto piano e tettoia in lamellare della villetta nuova
  { const CB = [[270.4, 106.6], [275.6, 107.5], [274.7, 114.4], [269.4, 113.5]];
    extrude(kit, CB, 0, 2.7, 'plaster', BUN); flatRoof(kit, CB, 2.7, { fascia: '#4a4c4e', over: 0.25, th: 0.15, fasciaH: 0.2, top: '#5a5c5e' });
    const e = framesOf(CB).reduce((a, b) => (b.N[0] > a.N[0] ? b : a)); kit.base = e.M; for (const x of [1.6, 4.6]) win(kit, x, 1.5, 0.6, 0.6, { frame: '#f4f2ec', shut: { type: 'none' }, mull: 0 }); I(kit);
    col.addPolygon(CB.map(([x, y]) => [x, -y]), 2.7); }
  { const C0 = [275.6, 107.6], C1 = [282.8, 108.8], C2 = [281.1, 119.2], C3 = [274.0, 118.0]; // tettoia: travi in lamellare su quattro pilastri, copertura scura
    const TT = [C0, C1, C2, C3]; extrude(kit, TT, 2.75, 2.9, 'matte', '#55585a');
    for (const e of framesOf(TT)) { kit.base = e.M; kit.box('matte', LARCH, -0.1, e.L + 0.1, 2.5, 2.92, 0, 0.14); I(kit); }
    for (let t = 0.1; t < 1; t += 0.12) { const a = [C0[0] + (C3[0] - C0[0]) * t, C0[1] + (C3[1] - C0[1]) * t], b = [C1[0] + (C2[0] - C1[0]) * t, C1[1] + (C2[1] - C1[1]) * t], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(a[0], 0, -a[1]); kit.box('matte', LARCH, 0, L, 2.55, 2.75, -0.06, 0.06); I(kit); }
    for (const [x, y] of [[282.4, 109.2], [280.8, 118.7]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('matte', LARCH, -0.1, 0.1, 0, 2.6, -0.1, 0.1); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.12, 0.12, 0), 2.6); } }
  // villetta nuova: cordolo con pannelli elettrosaldati antracite, scorrevole a fascia col lampeggiante, prato e masselli
  fence(kit, col, run(107.8, 112.2, -1), 'mesh3d', { h: 1.0, col: '#45484b', kerb: { h: 0.45, col: '#c9c6bd', w: 0.24 } });
  piers([112.3, 117.5], -1, { w: 0.4, h: 1.5, col: '#cfccc4', cap: '#e8e6e0' });
  slide(112.5, 117.3, -1, { band: true, flasher: true });
  fence(kit, col, run(117.7, 137.0, -1), 'mesh3d', { h: 1.0, col: '#45484b', kerb: { h: 0.45, col: '#c9c6bd', w: 0.24 } });
  pier(kit, col, ...P(120.4, -1), rotAt(120.4), { w: 0.42, h: 1.3, col: '#cfccc4', cap: '#e8e6e0', box: true, bell: true });
  strip(107.8, 112.2, -1, FO + 0.2, 6.0, 'grass', 0.05); strip(112.4, 117.4, -1, FO + 0.1, 9.0, 'pavers', 0.065);
  strip(117.6, 130.0, -1, FO + 0.2, 4.4, 'grass', 0.05); strip(117.6, 130.0, -1, FO + 0.25, FO + 0.7, 'whiteGravel', 0.055);
  // orto e prato del lotto a nord, telo verde sulla rete, capanno in fondo
  strip(130.2, 137.2, -1, FO + 0.2, 11.0, 'grass', 0.05); strip(131.0, 136.5, -1, 5.0, 10.5, 'soil', 0.055);
  for (let y = 131.4; y < 136.4; y += 0.7) for (let k = 0; k < 6; k++) bush(...P(y, -1, 5.4 + k * 0.85), 0.25 + r() * 0.2, 0.5, ['#6a9a40', '#7aa448', '#5a8a3a'][k % 3], 0.6);
  { const A = P(130.0, -1, FO), B = P(130.0, -1, 14); hedgeLine(kit, col, A, B, 1.7, 0.08, 'ivy'); kit.base = new THREE.Matrix4(); } // telo ombreggiante sul confine
  bush(...P(132.2, -1, FO + 1.4), 1.8, 0.6, '#4f7a34'); // bosso a palla su fusto
  { const p = P(134.0, -1, 13.5); kit.base = new THREE.Matrix4().makeRotationY(rotAt(134)).setPosition(p[0], 0, -p[1]); kit.box('matte', '#8a6a48', -1.4, 1.4, 0, 2.1, -1.2, 1.2); kit.box('metal', '#7a5a46', -1.6, 1.6, 2.1, 2.2, -1.4, 1.4); I(kit); col.addPolygon(boxPolyRot(p[0], -p[1], 1.4, 1.2, rotAt(134)), 2.2); }
  // casa con la veranda: cordolo rosa, pannelli grigi, scorrevole a raggiera col cartello del cane
  fence(kit, col, run(137.2, 153.4, -1), 'mesh3d', { h: 1.0, col: '#7e8285', kerb: { h: 0.5, col: '#d9a898', w: 0.24 } });
  piers([153.5, 157.4], -1, { w: 0.42, h: 1.55, col: '#d9a898', cap: '#e8e0d6', box: true });
  slide(153.7, 157.2, -1, { dots: true });
  { loc(157.8, -1, FO); kit.box('matte', '#f2f0ea', -0.2, 0.2, 0.95, 1.25, -0.25, -0.24); kit.box('matte', '#2a2a2a', -0.14, 0.14, 1.0, 1.2, -0.252, -0.25); I(kit); } // cartello del cane
  strip(137.4, 153.3, -1, FO + 0.2, 1.6, 'pavers', 0.06);
  for (let y = 138.5; y < 152.5; y += 0.6) { const c = ['#b5643c', '#e8e2d6', '#3a5a8a', '#a0583a'][Math.floor(r() * 4)]; loc(y, -1, FO + 0.5); kit.box('matte', c, -0.14, 0.14, 0.5, 0.75, -0.14, 0.14); I(kit); if (r() < 0.6) bush(...P(y, -1, FO + 0.5), 0.35 + r() * 0.3, 0.5, '#6a8a4a', 0.6); } // vasi sul cordolo
  // prato dell'ulivo grande, siepe bassa, rete; vialetto in porfido al garage del blocco arancione
  strip(157.4, 168.0, -1, FO + 0.2, 13.0, 'grass', 0.05);
  fence(kit, col, run(157.7, 168.4, -1), 'mesh3d', { h: 1.0, col: '#45484b', kerb: { h: 0.45, col: '#c9c6bd', w: 0.24 } });
  hedgeLine(kit, col, P(158.0, -1, FO + 0.15), P(166.8, -1, FO + 0.15), 1.25, 0.7, 'laurel');
  olive(...P(161.0, -1, 6.5), 5.8, 1.4);
  piers([168.5, 172.3], -1, { w: 0.42, h: 1.55, col: '#d9a898', cap: '#e8e0d6' });
  slide(168.7, 172.1, -1, { dots: true, flasher: true });
  strip(168.6, 172.2, -1, FO, 6.5, 'porfido', 0.065);
  ground([P(166.6, -1, 6.3), P(172.2, -1, 6.3), [262.8, 171.8], [263.6, 165.6]], 'porfido', 0.065);
  { const GT = [[264.2, 165.2], [271.6, 166.4], [270.8, 171.6], [263.4, 170.4]]; // tettoia del garage: solaio su pilastrini, portone grigio
    extrude(kit, GT, 2.55, 2.75, 'plaster', '#d9cfb8'); flatRoof(kit, GT, 2.75, { fascia: '#bdb6a6', over: 0.1, th: 0.1, top: '#7a7670' });
    kit.base = new THREE.Matrix4().makeTranslation(270.9, 0, -166.7); kit.box('metal', '#5a5e60', -0.05, 0.05, 0, 2.55, -0.05, 0.05); I(kit);
    const e = framesOf(GT).reduce((a, b) => (b.N[0] > a.N[0] ? b : a)); kit.base = e.M; garage(kit, 0.4, e.L - 0.4, 2.3, '#6e7275', { pitch: 0.4, frame: '#55595c' }); I(kit);
    col.addPolygon(GT.map(([x, y]) => [x, -y]), 2.7); }
  // blocco arancione (marconi.js) sul lato di via Canova: ringhiera a lance su muretto bianco, pilastri in mattoni,
  // portone a libro bianco con le finestrelle arrotondate nel corpo basso, grate a rombi, porta verde
  fence(kit, col, run(172.6, 195.0, -1, FO - 0.05), 'spear', { h: 0.9, col: '#2e3236', kerb: { h: 0.35, col: '#f0eee8', w: 0.26 }, step: 0.13, postStep: 2.6 });
  for (const y of [172.5, 183.0, 195.2]) pier(kit, col, ...P(y, -1, FO - 0.05), rotAt(y), { w: 0.44, h: 1.35, col: '#a3553d', cap: '#f1efe8', mat: 'brick' });
  { loc(183.0, -1, FO + 0.25); kit.box('metal', '#2e3236', -0.18, 0.18, 0.6, 1.0, -0.03, 0.03); I(kit); } // cassetta delle lettere nel pilastro
  { const OC = [[273.1, 172.3], [271.4, 184.0]], RBc = [[271.4, 184.0], [268.8, 192.3]];
    const wall = (A, B, fn) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); fn(L); I(kit); };
    // terna: x da A (sud) verso B (nord), z verso la via
    wall(OC[0], OC[1], () => {
      kit.box('brick', '#a3553d', 0, 1.6, 0, 6.3, 0, 0.06); // pilastrata in mattoni sull'angolo sud-est
      door(kit, 0.85, 0.05, 0.85, 2.3, '#2a2d2e', { frame: '#1c1e20' }); for (let x = 0.45; x < 1.25; x += 0.1) kit.box('metal', '#1c1e20', x, x + 0.015, 0.1, 2.3, 0.0, 0.02);
      { const g = new THREE.CylinderGeometry(0.75, 0.75, 1.3, 10, 1, true, -0.9, 1.8); g.rotateZ(Math.PI / 2); g.scale(1, 0.4, 1); geo(kit, 'glass', g, '#d8dce0', 0.85, 2.7, 0.1); } // pensilina ad arco
      kit.box('matte', '#e8e4da', 0.15, 1.55, 3.1, 3.2, 0, 0.42); kit.box('metal', '#1c1e20', 0.15, 1.55, 4.08, 4.14, 0.3, 0.42);
      for (let k = 0; k < 10; k++) { const a = -1.4 + k * 0.31; kit.box('metal', '#1c1e20', 0.18 + k * 0.14, 0.2 + k * 0.14, 3.2, 4.1, 0.28 + Math.cos(a) * 0.12, 0.3 + Math.cos(a) * 0.12); } // poggiolo bombato in ferro battuto
      door(kit, 4.2, 0.05, 0.85, 2.15, '#2c4a36', { panels: true, frame: '#26402e' }); // porta verde
      kit.box('matte', '#d8d6d0', 2.35, 2.65, 1.2, 1.55, 0, 0.03); // contatore
      win(kit, 7.6, 0.9, 1.0, 1.25, { frame: '#efe6d6', shut: { type: 'none' }, mull: 0 }); diamondGrate(kit, 7.6, 0.9, 1.0, 1.25, '#7a8a96');
      win(kit, 10.2, 0.9, 1.2, 1.5, { frame: '#efe6d6', shut: { type: 'none' }, mull: 1 }); diamondGrate(kit, 10.2, 0.9, 1.2, 1.5, '#7a8a96');
      awning(kit, 9.55, 10.85, 2.65, 0.5, '#e9e6de', { drop: 0.3, valance: 0.1 });
      win(kit, 11.35, 1.2, 0.5, 1.2, { frame: '#efe6d6', shut: { type: 'none' }, mull: 0 }); diamondGrate(kit, 11.35, 1.2, 0.5, 1.2, '#7a8a96');
      for (const x of [3.0, 6.4, 9.6]) win(kit, x, 4.0, 0.8, 1.3, { frame: '#f4efe4', shut: { type: 'wood', col: '#2c4a36' }, mull: 1 });
    });
    wall(RBc[0], RBc[1], (L) => {
      kit.box('matte', '#8a8c8a', 0, L, 3.3, 3.45, 0, 0.28); // copertina grigia del corpo basso
      const x0 = 0.5, x1 = 4.3; kit.box('matte', '#f2f0ea', x0 - 0.15, x1 + 0.15, 0, 3.0, 0, 0.06);
      for (let k = 0; k < 3; k++) { const a = x0 + (x1 - x0) * k / 3, b = a + (x1 - x0) / 3; kit.box('matte', '#e2e2de', a + 0.02, b - 0.02, 0.05, 2.85, 0.06, 0.1); kit.box('dark', '#1c1e20', b - 0.03, b + 0.03, 0.05, 2.85, 0.06, 0.11);
        // oblò a rettangolo arrotondato con la cornice nera
        for (const [w, h, r, c, m, z] of [[0.62, 0.82, 0.16, '#1c1e20', 'dark', 0.105], [0.52, 0.72, 0.12, '#2a3036', 'glass', 0.112]]) {
          const s = new THREE.Shape(), X = w / 2, Y = h / 2; s.moveTo(-X + r, -Y); s.lineTo(X - r, -Y); s.quadraticCurveTo(X, -Y, X, -Y + r); s.lineTo(X, Y - r); s.quadraticCurveTo(X, Y, X - r, Y); s.lineTo(-X + r, Y); s.quadraticCurveTo(-X, Y, -X, Y - r); s.lineTo(-X, -Y + r); s.quadraticCurveTo(-X, -Y, -X + r, -Y);
          geo(kit, m, new THREE.ShapeGeometry(s, 4), c, (a + b) / 2, 2.05, z); } }
      door(kit, x1 - 1.0, 0.05, 0.85, 2.0, '#e8e8e4', { frame: '#cfcfca' }); // porta pedonale nel portone
      for (let k = 0; k < 4; k++) kit.box('matte', LARCH, 0.5 + k * 2.2, 0.65 + k * 2.2, 3.45, 5.4, -1.5, -1.35); // pergola sul terrazzo
      kit.box('matte', LARCH, 0.3, L - 0.3, 5.3, 5.45, -1.6, -1.3);
    });
  }

  // ------------------------------------------------ lato est
  // vialetto e garage rosa: asfalto fino in fondo, rete grigia a sud della casa rosa
  strip(72.6, 83.2, 1, W2, 9.5, 'asphalt', 0.04);
  fence(kit, col, run(83.6, 96.3, 1), 'mesh3d', { h: 1.0, col: '#7e8285', kerb: { h: 0.3, col: '#c9c6bd', w: 0.24 } });
  { loc(88.4, 1, FO - 0.15); kit.box('metal', '#9a9ea2', -0.3, 0.3, 0.75, 1.15, -0.12, 0.05); kit.box('metal', '#e8e8e4', -0.22, 0.22, 0.95, 1.12, -0.13, -0.12); I(kit); } // cassette delle lettere
  pier(kit, col, ...P(88.0, 1), rotAt(88.0), { w: 0.25, h: 1.4, col: '#c9c6bd', cap: '#d8d6d0', box: true, bell: true });
  strip(83.6, 96.3, 1, FO + 0.2, 3.0, 'whiteGravel', 0.05);
  // villetta gialla: ghiaia bianca, aceri rossi e il cespuglio giallo, scorrevole antracite sul posto auto
  fence(kit, col, run(96.5, 99.0, 1), 'mesh3d', { h: 1.0, col: '#45484b', kerb: { h: 0.4, col: '#c9c6bd', w: 0.24 } });
  piers([99.1, 103.0], 1, { w: 0.42, h: 1.5, col: '#d8d6d0', cap: '#e8e6e0', box: true });
  slide(99.3, 102.8, 1, { flasher: true });
  fence(kit, col, run(103.2, 109.6, 1), 'mesh3d', { h: 1.0, col: '#45484b', kerb: { h: 0.4, col: '#c9c6bd', w: 0.24 } });
  strip(96.6, 109.6, 1, FO + 0.2, 6.5, 'whiteGravel', 0.05); strip(99.2, 103.0, 1, FO + 0.1, 16.0, 'pavers', 0.065);
  { const CP = [[295.3, 98.6], [307.4, 100.4], [306.9, 103.5], [294.8, 101.8]]; roof(kit, CP, 2.6, { eave: 0.3, pitch: 0.3, col: '#b5643e', fascia: '#e9e2d2', wall: YEL, soffit: '#efe8d8', gutter: '#6a4a38' });
    for (const [x, y] of [[295.6, 99.2], [295.2, 101.3]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('plaster', YEL, -0.16, 0.16, 0, 2.6, -0.16, 0.16); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.18, 0.18, 0), 2.6); } }
  maple(...P(105.0, 1, FO + 2.8), 2.2, 0.9); bush(...P(98.0, 1, FO + 1.6), 1.4, 0.8, '#b8c84a', 0.7);
  for (const y of [100.5, 104.5]) { loc(y, 1, FO + 2.6); kit.box('metal', '#8a4a2c', -0.5, 0.5, 0, 0.18, -0.5, 0.5); I(kit); } // vasche in corten
  // casa bianca della torre e casa bianca-ocra: recinzione a picchetti color ruggine; passo carraio tra le due
  picket(109.8, 124.6, 1);
  strip(109.8, 124.6, 1, FO + 0.2, 3.6, 'pavers', 0.06);
  gate(kit, col, P(124.9, 1), P(131.8, 1), 'bars', { h: 1.15, col: '#8a4a2c', leaves: 2, y: 0.05 });
  piers([124.8, 131.9], 1, { w: 0.3, h: 1.4, col: '#c9c6bd', cap: '#d8d6d0' });
  strip(124.9, 131.8, 1, FO + 0.1, 16, 'concrete', 0.065);
  hedgeLine(kit, col, P(124.0, 1, 12.5), P(124.0, 1, FO + 0.6), 2.0, 0.6, 'laurel');
  picket(132.0, 156.8, 1);
  strip(132.0, 147.0, 1, FO + 0.2, 1.2, 'pavers', 0.06);
  strip(145.0, 156.8, 1, FO + 0.2, 10.0, 'grass', 0.05);
  maple(...P(150.8, 1, 4.8), 6.0, 1.5); bush(...P(153.0, 1, 7.0), 2.4, 0.8, '#3e6a2e'); bush(...P(147.5, 1, 3.4), 1.1, 0.7, '#7aa04a', 0.66);
  for (const y of [148.0, 154.5]) pole(...P(y, 1, FO + 0.5), 9.5);
  // posto auto in pietra: ringhiera a doghe verde scuro, cancello antracite; palma e altalena nel giardino
  fence(kit, col, run(157.0, 166.0, 1), 'flatbars', { h: 1.2, col: '#2f3a34', kerb: { h: 0.25, col: '#c9c6bd' }, barW: 0.03, postStep: 2.0 });
  piers([160.2, 163.6], 1, { w: 0.35, h: 1.5, col: '#c9c6bd', cap: '#d8d6d0', box: true });
  gate(kit, col, P(160.4, 1), P(163.4, 1), 'bars', { h: 1.3, col: '#3c3f42', y: 0.05 });
  strip(157.0, 166.0, 1, FO + 0.1, 10.0, 'gravel', 0.06);
  tree('palm', ...P(152.0, 1, 12.0), 6.5, 0.9, '#5d7d35', 0.6);
  // casa coi due archi: pilastri in pietra con la rete verde e il telo, l'acero rosso grande, scale e scorrevole
  fence(kit, col, run(166.3, 174.2, 1), 'chain', { h: 1.2, kerb: { h: 0.25, col: '#c9c6bd' }, col: '#2e4a30', mesh: '#2e4a30' });
  piers([166.3, 170.0, 174.2], 1, { w: 0.42, h: 1.45, col: '#cfc6b2', cap: '#e8e2d4' });
  strip(166.3, 174.2, 1, FO + 0.2, 5.0, 'meadow', 0.05);
  maple(...P(168.4, 1, 3.6), 6.2, 1.5);
  // staccionata effetto legno lungo la via e sul confine con la casa nuova
  planks(run(174.4, 178.6, 1)); planks([P(178.6, 1, FO), P(178.6, 1, 13.0)]);
  // casa nuova: due scorrevoli in lamiera con la rosa dei venti, pilastrini in cemento, cortile in autobloccanti grigi
  piers([178.8, 184.6, 190.3, 196.4], 1, { w: 0.42, h: 1.55, col: '#d6d3cb', cap: '#ecebe6', box: true });
  slide(179.0, 184.4, 1, { star: [0.3, 0.7], h: 1.5, col: '#2e3134', flasher: true });
  slide(184.8, 190.1, 1, { star: [0.3, 0.7], h: 1.5, col: '#2e3134' });
  fence(kit, col, run(190.5, 196.2, 1), 'flatbars', { h: 1.25, col: '#2e3134', kerb: { h: 0.3, col: '#d6d3cb' }, barW: 0.2, postStep: 2.0 });
  strip(178.8, 196.5, 1, FO + 0.1, 8.0, '#8a8c8c', 0.065);
  { const p = P(193.5, 1, 6.0); kit.base = new THREE.Matrix4().makeRotationY(rotAt(193.5)).setPosition(p[0], 0, -p[1]); kit.box('matte', '#f2f1ec', -1.0, 1.0, 0, 2.0, -0.8, 0.8); slope(kit, 'matte', '#f2f1ec', -1.1, 2.0, 0, 2.35, -0.9, 0.9, 0.06); slope(kit, 'matte', '#f2f1ec', 0, 2.35, 1.1, 2.0, -0.9, 0.9, 0.06); kit.box('matte', '#e6e4de', -0.5, 0.5, 0.05, 1.9, -0.82, -0.8); I(kit); col.addPolygon(boxPolyRot(p[0], -p[1], 1.0, 0.8, rotAt(193.5)), 2.2); } // casetta degli attrezzi
  tree('broad', ...P(195.5, 1, 9.0), 4.8, 1.25, '#7d8a64', 0.6, 0.3); // ulivo
  // villa d'angolo: scorrevole a sbarre zincato, ghiaino, prato; siepe di fotinia fino all'angolo
  fence(kit, col, run(197.0, 203.5, 1), 'flatbars', { h: 1.25, col: '#a9adb0', kerb: { h: 0.3, col: '#c9c6bd' }, barW: 0.015, postStep: 2.0 });
  piers([203.7, 208.6], 1, { w: 0.3, h: 1.5, col: '#cfc9bd', cap: '#e2ddd2' });
  gate(kit, col, P(203.9, 1), P(208.4, 1), 'bars', { h: 1.3, col: '#a9adb0', y: 0.05 });
  strip(203.8, 208.5, 1, FO + 0.1, 14.0, 'whiteGravel', 0.065);
  strip(197.0, 203.6, 1, FO + 0.2, 12.0, 'grass', 0.05); strip(208.6, 222.0, 1, FO + 0.2, 4.0, 'grass', 0.05);
  hedgeLine(kit, col, P(196.8, 1, FO + 0.1), P(203.4, 1, FO + 0.1), 1.7, 0.9, 'laurel');
  fence(kit, col, run(208.8, 224.5, 1), 'flatbars', { h: 1.1, col: '#a9adb0', kerb: { h: 0.25, col: '#c9c6bd' }, barW: 0.015, postStep: 2.0 });
  hedgeLine(kit, col, P(208.8, 1, FO + 0.15), P(224.0, 1, FO + 0.15), 2.1, 1.1, 'photinia');
  tree('pollard', ...P(207.0, 1, 3.2), 8.5, 1.1, '#6a7a3a', 0.6, 0.3); // platano capitozzato
  bush(...P(214.0, 1, 4.2), 1.6, 0.7, '#c8607a', 0.7); // oleandro rosa

  // pali della luce e lampioni (foto 2025)
  pole(...P(90.0, -1, FO + 0.6), 9);
  pole(...P(131.0, -1, FO + 0.6), 9.5);
  for (const [y, sd] of [[112, -1], [128, 1], [168, 1], [204, 1]]) H.lamp(sOf(y), sd, W2 + 0.15);
  I(kit);
}
