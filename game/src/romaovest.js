// Via Roma ovest, da via Maglio alla stazione: gli edifici che erano rimasti generici, casa per casa, e i loro lotti.
// Rilievo Street View aprile 2025 (panoramiche r0-r107, settembre 2023 per r52-r65) e ortofoto z19; le foto servono solo
// da riferimento visivo, nessun nome privato, nessun numero civico, nessun marchio.
//  - via Pio X, lato est: casa vecchia grigia a capanna (367675316) e il garage dietro (367669501); casa bianca a tre
//    piani coi poggioli a volute (367670145); officina col portone scorrevole (367675293); casa crema con la canna
//    fumaria esterna e il laboratorio basso (367670259).
//  - via delle Robinie e via dei Ciliegi: villa grigia con la loggia di legno (367669919); bifamiliare bianca col
//    lucernario a nastro (367670150 + 367675681); villa in mattoni col portico a colonne (367670369); bungalow giallo
//    (367675976); casa nuova in costruzione (367676156 + 367676256); villa bianca tra gli ulivi (367676187) e il capanno
//    sotto gli alberi (367671567); cabina tecnica crema sopra la trincea (367670616) e la cabinetta (367671954).
//  - a nord di via Roma (SOLO ORTOFOTO, invisibili dalle strade): capannone a shed (367672561), corpi bassi (367672828,
//    367673173), casa a padiglione (367673291 + 367673661); annesso del panificio (367671052).
//  - a sud di via Roma: annesso della villetta beige (367674313); il vecchio capannone delle fornaci a campate con le
//    falde in coppi (367673168 + 367674074 + 367671888; foto lontane e ortofoto).
//  - NON ESISTONO (foto e ortofoto): 367670792, 367671847, 367672648. Al loro posto il giardino com'è (romaOvestLot).
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { surface, I, geo, shade, framesOf, fromEnd, extrude, win, french, door, garage, rail, balcony, plinth, band, pipe, lampW, ac,
  roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine } from './casekit.js';

// ---------------------------------------------------------------- terne locali delle piante (rilievo: piante rettilinee)
// p(u, v): punto dati; u lungo il lato lungo (angolo ang), v a sinistra. R(u0,u1,v0,v1): rettangolo in senso antiorario.
const frame = (O, ang) => {
  const c = Math.cos(ang), s = Math.sin(ang), p = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
  return { p, ang, M: new THREE.Matrix4().makeRotationY(ang).setPosition(O[0], 0, -O[1]), R: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] };
};
// facciata k di un rettangolo R: 0 = lato v0 (verso -v), 1 = lato u1 (+u), 2 = lato v1 (+v), 3 = lato u0 (-u);
// fn(t, L): t(m) = ascissa locale a m metri dallo spigolo di minima u (k 0, 2) o di minima v (k 1, 3)
const fac = (kit, R, k, fn) => { const e = framesOf(R)[k]; kit.base = e.M; fn(fromEnd(e, R[[0, 1, 3, 0][k]]), e.L); I(kit); };
const lenOf = (R, k) => Math.hypot(R[(k + 1) % 4][0] - R[k][0], R[(k + 1) % 4][1] - R[k][1]);
// finestre in fila su una facciata: xs in metri dallo spigolo, rows = [[quota davanzale, larghezza, altezza]]
const rowWin = (kit, R, k, xs, rows, o) => fac(kit, R, k, (t) => { for (const x of xs) for (const [y, w, h] of rows) win(kit, t(x), y, w, h, o); });
// pluviali agli spigoli di un rettangolo
const pipes = (kit, R, y1, col, ks = [0, 2]) => { for (const k of ks) fac(kit, R, k, (t, L) => { pipe(kit, 0.18, 0, y1, col); pipe(kit, L - 0.18, 0, y1, col); }); };
const flatCap = (kit, pts, y, color, mat = 'matte') => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I(kit); kit.add(mat, g, color); };
// pannelli fotovoltaici su una falda: in terna F, da u0 a u1, dalla gronda (v = vE, quota yE) verso il colmo (vR, yR)
// axis 'v': la falda sale lungo v (a0..a1 lungo u); axis 'u': sale lungo u (a0..a1 lungo v)
function pv(kit, F, a0, a1, eE, eR, yE, yR, axis = 'v', col = '#1f2a3a') {
  const d = eR - eE, len = Math.hypot(d, yR - yE), a = Math.atan2(yR - yE, Math.abs(d)) * Math.sign(d), ym = (yE + yR) / 2, em = (eE + eR) / 2;
  kit.base = F.M;
  for (let k = a0; k < a1 - 0.5; k += 1.05) { // moduli da 1 m con la cornice
    const w = Math.min(1.0, a1 - k);
    if (axis === 'v') { const g = new THREE.BoxGeometry(w, 0.05, len * 0.86); g.rotateX(a); geo(kit, 'glass', g, col, k + w / 2, ym + 0.1, -em); }
    else { const g = new THREE.BoxGeometry(len * 0.86, 0.05, w); g.rotateZ(a); geo(kit, 'glass', g, col, em, ym + 0.1, -(k + w / 2)); }
  }
  I(kit);
}
// lucernario a nastro sopra il tetto (le bifamiliari degli anni Settanta): muretto basso con le finestrelle scure e tettuccio
function clerestory(kit, F, u0, u1, v0, v1, y0, h, o) {
  const R = F.R(u0, u1, v0, v1);
  extrude(kit, R, y0, y0 + h, 'plaster', o.wall);
  for (const k of [0, 2]) fac(kit, R, k, (t, L) => { kit.box('dark', o.glass ?? '#3a2e26', 0.5, L - 0.5, y0 + h * 0.28, y0 + h - 0.18, 0, 0.02); for (let x = 0.5; x < L - 0.3; x += 1.1) kit.box('matte', o.frame ?? '#6a4a30', x - 0.05, x + 0.05, y0 + h * 0.28, y0 + h - 0.18, 0, 0.05); });
  return roof(kit, R, y0 + h, { eave: 0.55, pitch: 0.3, col: o.roof, fascia: o.fascia, wall: o.wall, gutter: o.gutter });
}
// canna fumaria in acciaio col cappello
function flue(kit, x, y, y0, h, col = '#5a4030') { I(kit); const g = new THREE.CylinderGeometry(0.09, 0.09, h - y0, 10); geo(kit, 'metal', g, col, x, (y0 + h) / 2, -y); const c = new THREE.ConeGeometry(0.2, 0.18, 10); geo(kit, 'metal', c, col, x, h + 0.1, -y); }
// colonna quadrata intonacata con base e capitello (portici)
function column(kit, x, y, rot, h, col = '#f2f0ea', w = 0.3) { kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y); kit.box('plaster', col, -w / 2, w / 2, 0, h, -w / 2, w / 2); kit.box('matte', shade(col, 0.92), -w / 2 - 0.05, w / 2 + 0.05, 0, 0.12, -w / 2 - 0.05, w / 2 + 0.05); kit.box('matte', shade(col, 0.92), -w / 2 - 0.05, w / 2 + 0.05, h - 0.12, h, -w / 2 - 0.05, w / 2 + 0.05); I(kit); }

export const RO_IDS = {
  GRIGIA: 367675316, GARAGE: 367669501, BIANCA3: 367670145, OFFICINA: 367675293, CREMA: 367670259,
  LOGGIA: 367669919, BIFA_N: 367670150, BIFA_S: 367675681, MATTONI: 367670369, GIALLA: 367675976, NUOVA: 367676156, NUOVA_E: 367676256,
  ULIVI: 367676187, CAPANNO: 367671567, CABINA: 367670616, CABINETTA: 367671954,
  SHED: 367672561, BASSO1: 367672828, BASSO2: 367673173, PADIGLIONE: 367673291, PADIGLIONE_E: 367673661, ANNESSO_PAN: 367671052,
  ANNESSO_BEIGE: 367674313, FORNACI: 367673168, FORNACI_B: 367674074, FORNACI_C: 367671888,
};
// edifici della mappa che non esistono (foto 2025 e ortofoto: giardini e prato); prepareRomaOvest li toglie dalla mappa
export const RO_GHOSTS = [367670792, 367671847, 367672648];
export function prepareRomaOvest(map) {
  const drop = new Set(RO_GHOSTS);
  for (let i = map.buildings.length - 1; i >= 0; i--) if (drop.has(map.buildings[i].id)) map.buildings.splice(i, 1);
}
const done = (bd, h, hc = h) => { bd.h = h; if (bd.collider) bd.collider.height = hc; };

// ================================================================ via Pio X, lato est
// ---------------------------------------------------------------- casa vecchia grigia a capanna (367675316)
// Tre piani intonacati grigi, scrostati e rappezzati, timpano sulla strada; a est il corpo più basso a due piani con le
// gelosie in mattoni a nido d'ape; scuri verdi a stecche, comignolo grosso sul fianco, porta in legno, fili e lampade.
const F24 = frame([-580.1, -39.0], 0.3909);
function grigia(kit, bd) {
  const W = '#c4c1b9', H1 = 9.2, H2 = 6.6, GREEN = '#2f5a44';
  const A = F24.R(0, 10.8, 0, 8.4), B = F24.R(10.8, 17.8, 0, 9.15);
  extrude(kit, A, 0, H1, 'plaster', W); extrude(kit, B, 0, H2, 'plaster', shade(W, 0.97));
  const ra = roof(kit, A, H1 + 0.05, { gable: true, eave: 0.5, pitch: 0.42, col: '#9a6248', fascia: '#5a4a3e', wall: W, gutter: '#6a6a66' });
  roof(kit, B, H2 + 0.05, { gable: true, eave: 0.45, pitch: 0.42, col: '#a06a4c', fascia: '#5a4a3e', wall: shade(W, 0.97), gutter: '#6a6a66' });
  // comignolo grosso addossato al fianco sud, dal terreno sopra il tetto
  { const [x, y] = F24.p(6.4, -0.35); kit.base = new THREE.Matrix4().makeRotationY(F24.ang).setPosition(x, 0, -y); kit.box('plaster', shade(W, 0.94), -0.55, 0.55, 0, ra.top + 0.4, -0.35, 0.35); I(kit);
    chimney(kit, x, y, ra.top + 0.3, ra.top + 1.3, { col: shade(W, 0.94), w: 1.1, d: 0.7, style: 'slab', rot: F24.ang }); }
  { const [x, y] = F24.p(14.5, 4.6); chimney(kit, x, y, H2, H2 + 2.2, { col: W, w: 0.5, d: 0.5, cap: '#8a5a40' }); }
  const sh = { type: 'wood', col: GREEN }, fr = '#e8e4da';
  // timpano sulla strada: finestre a scuri, una porta murata al piano terra, rappezzi d'intonaco
  fac(kit, A, 3, (t, L) => {
    plinth(kit, 0, L, 0.5, '#a9a59c');
    for (const [x, y, w, h] of [[2.6, 3.9, 0.9, 1.3], [5.8, 3.9, 0.9, 1.3], [2.6, 6.8, 0.8, 1.1], [5.8, 6.8, 0.8, 1.1]]) win(kit, t(x), y, w, h, { frame: fr, shut: sh, mull: 1 });
    win(kit, t(4.2), 1.0, 0.9, 1.3, { frame: fr, shut: sh, mull: 1 });
    for (const [x0, x1, y0, y1] of [[0.6, 2.0, 5.1, 6.1], [6.4, 7.6, 2.2, 3.1], [3.2, 4.8, 8.2, 8.9]]) kit.box('plaster', '#d8d5ce', t(x0), t(x1), y0, y1, 0, 0.012); // rappezzi
    kit.box('dark', '#3a3a38', t(0.2), t(8.2), 2.95, 2.98, 0, 0.03); // filo della luce in facciata
  });
  fac(kit, A, 0, (t, L) => { plinth(kit, 0, L, 0.5, '#a9a59c'); for (const x of [2.2, 4.4]) for (const y of [1.0, 3.9, 6.8]) win(kit, t(x), y, 0.85, y > 6 ? 1.0 : 1.3, { frame: fr, shut: sh, mull: 1 }); });
  fac(kit, A, 2, (t, L) => { plinth(kit, 0, L, 0.5, '#a9a59c'); door(kit, t(2.0), 0.05, 1.0, 2.25, '#6a4a30', { panels: true, frame: '#5a3e28' }); lampW(kit, t(3.0), 2.4);
    for (const x of [4.6, 7.8]) { win(kit, t(x), 1.0, 0.85, 1.3, { frame: fr, shut: sh, mull: 1 }); win(kit, t(x), 3.9, 0.85, 1.3, { frame: fr, shut: sh, mull: 1 }); win(kit, t(x), 6.8, 0.8, 1.0, { frame: fr, shut: sh, mull: 1 }); } });
  // corpo basso: gelosie in mattoni (riquadri traforati) e la porta del ripostiglio
  const brickGrille = (t, x, y) => { kit.box('brick', '#a8583a', t(x) - 0.6, t(x) + 0.6, y, y + 1.2, 0, 0.04); for (let yy = y + 0.1; yy < y + 1.1; yy += 0.2) for (let xx = -0.48 + ((yy * 10) % 2 > 1 ? 0.1 : 0); xx < 0.5; xx += 0.24) kit.box('dark', '#2a1c16', t(x) + xx - 0.05, t(x) + xx + 0.05, yy, yy + 0.08, 0.035, 0.045); };
  fac(kit, B, 2, (t, L) => { plinth(kit, 0, L, 0.45, '#a9a59c'); brickGrille(t, 2.0, 3.8); brickGrille(t, 4.4, 3.8); door(kit, t(3.2), 0.05, 0.9, 2.1, '#5a5048', { slats: true }); win(kit, t(5.7), 1.0, 0.8, 1.1, { frame: fr, shut: sh, mull: 1 }); });
  fac(kit, B, 0, (t, L) => { plinth(kit, 0, L, 0.45, '#a9a59c'); for (const x of [1.8, 4.9]) { win(kit, t(x), 1.0, 0.8, 1.2, { frame: fr, shut: sh, mull: 1 }); win(kit, t(x), 3.8, 0.8, 1.2, { frame: fr, shut: sh, mull: 1 }); } });
  fac(kit, B, 1, (t, L) => { win(kit, t(4.6), 3.8, 0.8, 1.1, { frame: fr, shut: sh, mull: 1 }); door(kit, t(2.2), 0.05, 0.9, 2.1, '#6a4a30', { panels: true }); });
  pipes(kit, A, H1, '#7a7a74'); pipes(kit, B, H2, '#7a7a74', [2]);
  done(bd, ra.top + 1.2, H1);
}
// ---------------------------------------------------------------- garage dietro la casa grigia (367669501)
// Corpo basso intonacato grigio con la basculante grigia verso il cortile e la falda in lamiera.
const F01 = frame([-572.78, -19.05], -1.2971);
function garageGrigio(kit, bd) {
  const R = F01.R(0.2, 6.4, 0.1, 5.3), H = 2.7;
  extrude(kit, R, 0, H, 'plaster', '#bdb9b0');
  kit.base = F01.M; { const g = new THREE.BoxGeometry(6.8, 0.06, 5.9); g.rotateX(-0.1); geo(kit, 'metal', g, '#8a8c88', 3.3, H + 0.3, -2.7); } I(kit);
  fac(kit, R, 2, (t, L) => { garage(kit, 1.0, 3.6, 2.2, '#a8aaa6', { vert: false }); door(kit, 4.9, 0.05, 0.85, 2.1, '#6a5a48', { panels: true }); });
  fac(kit, R, 1, (t, L) => win(kit, L / 2, 1.3, 0.8, 0.6, { frame: '#e0ddd5', shut: { type: 'none' }, mull: 0, grate: '#3a3a38' }));
  done(bd, H + 0.6);
}
// ---------------------------------------------------------------- casa bianca a tre piani coi poggioli a volute (367670145)
// Intonaco bianco e grigio chiaro, tetto a padiglione basso con lo sporto largo e la fascia scura; sul fronte sud verso
// la strada il portico su pilastrini bianchi che regge il poggiolo del primo piano, e sopra il secondo poggiolo, tutti
// con la ringhiera a volute; tapparelle verdi, portefinestre in legno, vasi sui poggioli. Dietro il corpo a due piani.
const F03 = frame([-570.93, -65.38], 0.3459);
function bianca3(kit, bd) {
  const WH = '#ecebe6', GR = '#cfcdc6', GREEN = '#2e8a6a', FL = 2.95, H = 3 * FL + 0.2, H2 = 6.3;
  const S = F03.R(1.4, 11.9, 0, 6.3), N = F03.R(0, 11.9, 6.2, 11.75), E = F03.R(11.9, 19.4, 4.1, 11.8);
  extrude(kit, S, 0, H, 'plaster', WH); extrude(kit, N, 0, H, 'plaster', GR); extrude(kit, E, 0, H2, 'plaster', GR);
  const R = roof(kit, F03.R(0, 11.9, 0, 11.75), H + 0.05, { eave: 0.95, pitch: 0.3, col: '#8a5a44', fascia: '#4a3a30', wall: WH, soffit: '#e6e4de', gutter: '#6a6a66' });
  roof(kit, E, H2 + 0.05, { eave: 0.55, pitch: 0.35, col: '#a8573c', fascia: '#5a4a3e', wall: GR, gutter: '#6a6a66' });
  { const [x, y] = F03.p(7.5, 3.0); chimney(kit, x, y, H, R.top + 0.9, { col: WH, w: 0.55, d: 0.45, style: 'slab', rot: F03.ang }); antenna(kit, ...F03.p(5.0, 7.0), R.top - 0.3, 2.4); }
  const rl = { type: 'roller', col: GREEN, closed: 0.45 }, wo = { frame: '#f4f2ec', sill: '#d8d6cf', shut: rl, mull: 1 };
  const volute = (t, x0, x1, y, z) => { rail(kit, t(x0), t(x1), y, z, 1.0, '#2a2a2a', 'bars', { step: 0.5, postStep: 2.0 }); // ringhiera a volute: sbarre rade e anelli
    for (let x = x0 + 0.25; x < x1 - 0.2; x += 0.5) { const g = new THREE.TorusGeometry(0.17, 0.012, 5, 16); geo(kit, 'metal', g, '#2a2a2a', t(x), y + 0.55, z); } };
  // fronte sud (sulla via): portico su pilastrini, due poggioli
  fac(kit, S, 3, (t, L) => {
    plinth(kit, 0, L, 0.35, GR);
    door(kit, t(3.4), 0.05, 1.0, 2.3, '#7a4a2e', { panels: true, frame: '#6a3e24' }); win(kit, t(5.3), 0.95, 1.2, 1.35, wo);
    for (const x of [0.25, 2.4, 4.4, 6.2]) { kit.box('plaster', '#f6f6f2', t(x) - 0.11, t(x) + 0.11, 0, FL, 1.5, 1.72); }
    balcony(kit, t(0), t(6.3), FL + 0.05, 1.75, { slab: '#e6e4de', rail: '#2a2a2a', style: 'bars', step: 0.5 }); volute(t, 0.1, 6.2, FL + 0.05, 1.7);
    french(kit, t(2.0), FL + 0.05, 1.0, 2.3, { frame: '#7a4a2e', shut: { type: 'none' }, mull: 1, glass: '#3a2a20' }); win(kit, t(4.6), FL + 0.95, 1.2, 1.35, wo);
    balcony(kit, t(0), t(6.3), 2 * FL + 0.05, 1.75, { slab: '#e6e4de', rail: '#2a2a2a', style: 'bars', step: 0.5 }); volute(t, 0.1, 6.2, 2 * FL + 0.05, 1.7);
    win(kit, t(2.0), 2 * FL + 0.95, 1.1, 1.3, wo); win(kit, t(4.6), 2 * FL + 0.95, 1.1, 1.3, wo);
    for (const x of [0.6, 1.8, 3.2, 5.6]) { kit.box('matte', '#b5643c', t(x) - 0.18, t(x) + 0.18, FL + 0.05, FL + 0.38, 1.45, 1.65); hedgeBox(kit, t(x) - 0.25, t(x) + 0.25, FL + 0.3, FL + 0.85, 1.4, 1.7, x === 3.2 ? 'barberry' : 'box', { ends: [true, true] }); } // vasi
  });
  // fronte nord-ovest: piano rientrato senza poggioli, finestre con le tapparelle verdi
  fac(kit, N, 3, (t, L) => { plinth(kit, 0, L, 0.35, '#b9b6ae'); for (const x of [1.6, 3.9]) for (const y of [0.95, FL + 0.95, 2 * FL + 0.95]) win(kit, t(x), y, 1.1, 1.35, wo); });
  fac(kit, N, 2, (t, L) => { plinth(kit, 0, L, 0.35, '#b9b6ae'); for (const x of [2.0, 5.2, 8.8]) for (const y of [0.95, FL + 0.95, 2 * FL + 0.95]) win(kit, t(x), y, 1.0, 1.3, wo);
    balcony(kit, t(4.0), t(9.8), FL + 0.05, 1.2, { slab: '#e6e4de', rail: '#2a2a2a', style: 'bars', step: 0.5 }); volute(t, 4.1, 9.7, FL + 0.05, 1.15); ac(kit, t(10.8), 4.8); });
  fac(kit, S, 0, (t, L) => { for (const x of [2.5, 6.0, 8.8]) for (const y of [0.95, FL + 0.95, 2 * FL + 0.95]) win(kit, t(x), y, 0.9, 1.3, wo); });
  fac(kit, E, 2, (t, L) => { for (const x of [2.0, 5.4]) for (const y of [0.95, 3.9]) win(kit, t(x), y, 0.9, 1.25, wo); });
  fac(kit, E, 1, (t, L) => { win(kit, t(3.6), 0.95, 0.9, 1.25, wo); win(kit, t(3.6), 3.9, 0.9, 1.25, wo); });
  pipes(kit, S, H, '#8a8a84', [3]); pipes(kit, N, H, '#8a8a84', [2]);
  done(bd, R.top + 1.0, H);
}
// ---------------------------------------------------------------- officina tra le due case (367675293)
// Capannone basso intonacato grigio con la copertura a shed in lastre ondulate grigie; sulla strada il grande portone
// scorrevole in lamiera grigia a doghe verticali e la finestra a nastro alta coi telai in ferro.
const F23 = frame([-564.39, -59.25], -1.0818);
function officina(kit, bd) {
  const R = F23.R(0.5, 18.0, 0, 11.3), H = 4.4, WAL = '#b7b4ac';
  extrude(kit, R, 0, H, 'plaster', WAL);
  kit.base = F23.M; // shed: denti lungo u, lastre ondulate grigie e vetri verso nord
  for (let u = 0.5; u < 17.9; u += 2.5) {
    const g = new THREE.BoxGeometry(2.6, 0.06, 11.9); g.rotateZ(-0.38); geo(kit, 'metal', g, '#9a9c98', u + 1.25, H + 0.5, -5.65);
    kit.box('glass', '#5a6670', u + 2.35, u + 2.42, H, H + 0.95, -11.4, 0.1);
  }
  kit.box('matte', shade(WAL, 0.9), 0.5, 18.0, H - 0.25, H, -0.05, 0.1); I(kit);
  fac(kit, R, 0, (t, L) => {
    plinth(kit, 0, L, 0.3, '#9e9b94');
    const x0 = t(4.2), x1 = t(10.2); kit.box('metal', '#9a9ea2', Math.min(x0, x1), Math.max(x0, x1), 0, 3.6, 0, 0.06); // portone scorrevole
    for (let x = Math.min(x0, x1) + 0.15; x < Math.max(x0, x1); x += 0.3) kit.box('metal', '#868a8e', x - 0.03, x + 0.03, 0.05, 3.55, 0.06, 0.08);
    kit.box('metal', '#5a5e62', Math.min(x0, x1) - 3.0, Math.max(x0, x1) + 0.2, 3.62, 3.72, 0, 0.14); // binario
    for (const x of [12.2, 14.8]) win(kit, t(x), 2.5, 2.2, 1.0, { frame: '#5a5e62', sill: '#a9a69e', shut: { type: 'none' }, mull: 3, glass: '#4a5660' });
    door(kit, t(16.4), 0.05, 0.9, 2.1, '#8a8e92', { glazed: false });
  });
  fac(kit, R, 2, (t, L) => { for (let x = 2; x < L - 1; x += 3.2) win(kit, x, 2.4, 2.2, 1.0, { frame: '#5a5e62', shut: { type: 'none' }, mull: 3, glass: '#4a5660' }); });
  done(bd, H + 1.0);
}
// ---------------------------------------------------------------- casa crema col laboratorio basso (367670259)
// Due piani intonacati crema, tetto a padiglione in coppi con la gronda verde; scuri verdi a stecche, cornici bianche,
// la canna fumaria marrone che sale esterna lungo il fronte fino sopra il tetto. Accanto, verso nord, il laboratorio
// basso col tetto piano, le finestre a nastro coi telai in ferro e le due pergole a T in cemento davanti.
const F05 = frame([-562.09, -88.05], 0.3246);
function crema(kit, bd) {
  const CR = '#e9dfbf', GREEN = '#2e6a44', FL = 2.9, H = 2 * FL + 0.3, HL = 3.6;
  const M = F05.R(0, 13.1, 1.1, 10.6), L1 = F05.R(9.7, 21.6, 6.1, 11.7);
  extrude(kit, M, 0, H, 'plaster', CR); extrude(kit, L1, 0, HL, 'plaster', '#e2dcc6');
  const R = roof(kit, M, H + 0.05, { eave: 0.6, pitch: 0.36, col: '#a8573c', fascia: '#3e5a44', wall: CR, gutter: '#3e5a44', soffit: '#e4dcc0' });
  flatRoof(kit, L1, HL, { fascia: '#d8d2bc', over: 0.25, th: 0.2, top: '#8a8680', parapet: 0.1 });
  for (let u = 10.5; u < 21.3; u += 1.1) { kit.base = F05.M; kit.box('metal', '#a9aaa6', u, u + 0.9, HL + 0.32, HL + 0.36, -11.6, -6.2); } I(kit); // lastre sul tetto
  const wo = { frame: '#f4f2ec', sill: '#f4f2ec', shut: { type: 'wood', col: GREEN }, mull: 1, surround: { col: '#f6f4ee', w: 0.1 } };
  fac(kit, M, 3, (t, L) => { // fronte sulla strada
    plinth(kit, 0, L, 0.4, '#d2c8a8');
    // foto r101: le finestre stanno nella metà nord, la canna fumaria fra le due colonne; in basso a nord la portafinestra
    // con gli scuri chiusi, accanto la finestra con le tendine di pizzo
    french(kit, t(8.0), 0.15, 0.95, 2.25, { ...wo, shut: { type: 'wood', col: GREEN, closed: true } }); win(kit, t(5.1), 0.95, 0.9, 1.35, { ...wo, shut: { type: 'none' } });
    const wc = { ...wo, shut: { type: 'wood', col: GREEN, closed: true } }; // di sopra gli scuri sono chiusi
    win(kit, t(8.0), FL + 0.85, 0.9, 1.3, wc); win(kit, t(5.1), FL + 0.85, 0.9, 1.3, wc);
    const x = t(6.6); kit.box('metal', '#5a3a28', x - 0.1, x + 0.1, 2.0, H + 0.4, 0.12, 0.32); kit.box('metal', '#5a3a28', x - 0.12, x + 0.12, 1.8, 2.05, 0.08, 0.36); // canna fumaria esterna
  });
  { const [x, y] = F05.p(6.6, 0.7); flue(kit, x, y, H, R.top + 1.2, '#5a3a28'); }
  fac(kit, M, 0, (t, L) => { plinth(kit, 0, L, 0.4, '#d2c8a8'); for (const x of [2.4, 6.4, 10.4]) { win(kit, t(x), 0.95, 0.85, 1.3, wo); win(kit, t(x), FL + 0.85, 0.85, 1.3, wo); } door(kit, t(8.4), 0.05, 1.0, 2.3, '#6a4a30', { panels: true, canopy: { col: '#8a8a84', over: 0.3, depth: 0.8 } }); });
  fac(kit, M, 1, (t, L) => { for (const x of [2.4, 6.2]) { win(kit, t(x), 0.95, 0.85, 1.3, wo); win(kit, t(x), FL + 0.85, 0.85, 1.3, wo); } });
  fac(kit, M, 2, (t, L) => { win(kit, t(3.0), FL + 0.85, 0.8, 1.2, wo); });
  fac(kit, L1, 3, (t, L) => win(kit, L / 2, 1.6, 1.8, 0.9, { frame: '#4a4e52', shut: { type: 'none' }, mull: 2, glass: '#4a5660' }));
  fac(kit, L1, 2, (t, L) => { plinth(kit, 0, L, 0.3, '#cfc8b0'); for (let x = 1.3; x < L - 1; x += 2.4) win(kit, x, 1.6, 2.0, 1.0, { frame: '#4a4e52', shut: { type: 'none' }, mull: 3, glass: '#4a5660' }); door(kit, L - 1.0, 0.05, 1.0, 2.3, '#7a7e82', {}); });
  pipes(kit, M, H, '#3e5a44', [3]);
  done(bd, R.top + 1.3, H);
}

// ================================================================ via delle Robinie e via dei Ciliegi
// ---------------------------------------------------------------- villa grigia con la loggia di legno (367669919)
// Due piani intonacati grigio chiaro, tetto a padiglione basso coi travetti di legno a vista; il lungo poggiolo con la
// ringhiera nera a sbarre sul fronte verso via delle Robinie; nell'angolo verso via dei Ciliegi la loggia a tutta
// altezza con i pilastri bianchi quadrati e il tetto di legno. A sud l'ala a un piano rosata col tetto in coppi e i pannelli.
const F02 = frame([-498.7, -279.3], -1.0673);
function loggia(kit, bd) {
  const GRY = '#dcdad4', PINK = '#e6cfc2', FL = 3.0, H = 2 * FL + 0.3, HW = 3.3;
  const N = F02.R(0, 6.75, 0, 15.45), C = F02.R(6.75, 11.3, 0, 11.5), S1 = F02.R(11.3, 16.7, 0, 13.5), S2 = F02.R(16.7, 21.35, 0, 6.85);
  extrude(kit, N, 0, H, 'plaster', GRY); extrude(kit, C, 0, H, 'plaster', GRY); extrude(kit, S1, 0, HW, 'plaster', PINK); extrude(kit, S2, 0, HW, 'plaster', PINK);
  const ro = { eave: 1.0, pitch: 0.3, col: '#7a5444', fascia: '#5a3e2a', wall: GRY, rafters: '#7a5a3e', gutter: '#8a8e92' };
  const R = roof(kit, F02.R(0, 11.3, 0, 15.45), H + 0.05, ro); // copre anche la loggia
  const rs = roof(kit, F02.R(11.3, 16.7, 0, 13.5), HW + 0.05, { ...ro, col: '#b0603e', wall: PINK, pitch: 0.33 });
  roof(kit, S2, HW + 0.05, { ...ro, col: '#b0603e', wall: PINK, pitch: 0.33 });
  pv(kit, F02, 1.0, 12.5, 17.5, 14.2, HW - 0.25, rs.top - 0.25, 'u'); // pannelli sulla falda verso sud-est
  { const [x, y] = F02.p(4.0, 5.0); chimney(kit, x, y, H, R.top + 0.9, { col: '#5a5450', w: 0.45, d: 0.45, style: 'hood', cap: '#4a4440' }); }
  { const [x, y] = F02.p(14.0, 3.0); flue(kit, x, y, HW, rs.top + 1.0, '#2a2a2a'); }
  // loggia: pilastri bianchi nell'angolo aperto e il solaio del primo piano col parapetto nero
  for (const [u, v] of [[11.15, 15.3], [6.95, 15.3], [11.15, 11.7]]) { const [x, y] = F02.p(u, v); column(kit, x, y, F02.ang, H + 0.1, '#f2f2ee', 0.42); }
  kit.base = F02.M;
  kit.box('matte', '#e6e4de', 6.75, 11.3, FL - 0.2, FL + 0.05, -15.45, -11.5);
  rail(kit, 6.9, 11.15, FL + 0.05, -15.3, 1.0, '#222426', 'bars');
  for (let u = 7.0; u < 11.2; u += 0.6) kit.box('matte', '#7a5a3e', u - 0.06, u + 0.06, H - 0.1, H + 0.12, -15.5, -11.5); // travi della loggia
  { const g = new THREE.BoxGeometry(0.03, 1.0, 3.6); g.rotateY(0); geo(kit, 'metal', g, '#222426', 11.15, FL + 0.55, -13.5); }
  I(kit);
  const wo = { frame: '#3a3a3a', sill: '#c9c6be', shut: { type: 'roller', col: '#8a8a86', closed: 0.15 }, mull: 1 };
  // fronte nord verso via delle Robinie: poggiolo lungo con la ringhiera nera
  fac(kit, N, 3, (t, L) => {
    plinth(kit, 0, L, 0.3, '#b5b2aa'); balcony(kit, t(0.2), t(15.3), FL + 0.05, 1.4, { slab: '#d6d2c8', rail: '#222426', style: 'bars' });
    for (const x of [2.4, 7.0]) french(kit, t(x), FL + 0.05, 1.0, 2.3, { frame: '#3a3a3a', shut: { type: 'none' }, mull: 1 });
    win(kit, t(11.8), FL + 0.95, 1.2, 1.3, wo); for (const x of [2.4, 7.0, 11.8]) win(kit, t(x), 0.9, 1.4, 1.4, wo);
  });
  fac(kit, N, 2, (t, L) => { french(kit, t(2.2), 0.05, 1.6, 2.4, { frame: '#3a3a3a', shut: { type: 'none' }, mull: 1 }); french(kit, t(4.8), FL + 0.05, 1.2, 2.3, { frame: '#3a3a3a', shut: { type: 'none' }, mull: 1 }); });
  fac(kit, C, 2, (t, L) => { door(kit, t(2.2), 0.05, 1.1, 2.4, '#4a4a48', { glazed: true, side: 0.4 }); win(kit, t(2.2), FL + 0.95, 1.0, 1.3, wo); });
  fac(kit, N, 0, (t, L) => { win(kit, t(3.4), 0.9, 1.0, 1.3, wo); win(kit, t(3.4), FL + 0.95, 1.0, 1.3, wo); });
  fac(kit, C, 0, (t, L) => { win(kit, t(2.2), FL + 0.95, 1.0, 1.3, wo); kit.box('glass', '#3a4650', t(1.0), t(3.4), 0.9, 1.4, 0, 0.02); }); // finestra a nastro bassa
  const wp = { frame: '#f4f2ec', sill: '#d6cfc6', shut: { type: 'roller', col: '#c9b9a8', closed: 0.3 }, mull: 1 };
  fac(kit, S1, 2, (t, L) => { french(kit, t(2.6), 0.05, 1.4, 2.3, wp); });
  fac(kit, S2, 1, (t, L) => { win(kit, t(2.0), 0.9, 1.0, 1.3, wp); win(kit, t(5.0), 0.9, 1.0, 1.3, wp); });
  fac(kit, S2, 0, (t, L) => { win(kit, t(2.3), 0.9, 1.0, 1.3, wp); });
  fac(kit, S1, 0, (t, L) => { win(kit, t(2.6), 0.9, 1.0, 1.3, wp); });
  pipes(kit, N, H, '#8a8e92', [3]);
  done(bd, R.top + 1.0, H);
}
// ---------------------------------------------------------------- bifamiliare bianca col lucernario a nastro (367670150, 367675681)
// Due alloggi gemelli intonacati bianchi su un piano rialzato, tetto a padiglione in tegole grigio-marroni con la fascia
// rossiccia, e sopra il lucernario a nastro col tettuccio; tapparelle marroni, porte di legno, comignoli bianchi coi
// cappelli; davanti la rampa del garage interrato con la ringhiera marrone, i gradini e il prato.
const F04 = frame([-436.01, -288.11], 0.508), F25 = frame([-444.8, -281.4], -1.0508);
const BI = { WH: '#f2f1ec', ROOF: '#7e6a5c', FASC: '#8a3a2a', BRN: '#5a3a26', FL: 0.9 };
function bifaUnit(kit, F, main, wing, front, frontStart) {
  const { WH, ROOF, FASC, BRN, FL } = BI, H = FL + 3.0;
  extrude(kit, main, 0, H, 'plaster', WH); if (wing) extrude(kit, wing, 0, H - 0.3, 'plaster', WH);
  const R = roof(kit, main, H + 0.05, { eave: 0.85, pitch: 0.36, col: ROOF, fascia: FASC, wall: WH, gutter: '#7a3a2a' });
  if (wing) roof(kit, wing, H - 0.25, { eave: 0.8, pitch: 0.36, col: ROOF, fascia: FASC, wall: WH, gutter: '#7a3a2a' });
  const wo = { frame: '#6a4a30', sill: '#d8d6cf', shut: { type: 'roller', col: '#7a5236', closed: 0.3 }, mull: 1 };
  return { R, H, wo };
}
function bifaN(kit, bd) {
  const F = F04, M = F.R(6.05, 17.15, 3.75, 14.7), W = F.R(0, 7.1, 0, 5.75);
  const { R, H, wo } = bifaUnit(kit, F, M, W);
  const ob = clerestory(kit, F, 8.6, 14.6, 6.6, 11.8, R.top - 1.1, 1.5, { wall: BI.WH, roof: BI.ROOF, fascia: BI.FASC, gutter: '#7a3a2a' });
  for (const [u, v] of [[9.0, 13.5], [16.0, 5.0]]) { const [x, y] = F.p(u, v); chimney(kit, x, y, H, ob.top + 0.4, { col: '#f4f4f0', cap: '#b5603e', w: 0.5, d: 0.5 }); }
  antenna(kit, ...F.p(12.0, 9.0), ob.top - 0.2, 2.4);
  fac(kit, M, 3, (t, L) => { // fronte ovest sul prato (la parte libera: il resto è addossato all'alloggio sud)
    plinth(kit, 0, L, BI.FL, '#d9d6cf');
    door(kit, t(7.6), BI.FL, 1.0, 2.3, '#7a5236', { glazed: true, frame: '#6a4a30' }); win(kit, t(9.8), BI.FL + 0.9, 1.1, 1.3, { ...wo, shut: { ...wo.shut, closed: 1 } });
    for (let k = 0; k < 4; k++) kit.box('matte', '#cfcac0', t(6.9), t(8.3), k * 0.22, k * 0.22 + 0.22, 0, 1.5 - k * 0.32); // gradini
    rail(kit, t(6.9), t(6.9) + 0.01, BI.FL, 1.0, 0.9, BI.BRN, 'bars'); lampW(kit, t(8.6), BI.FL + 2.0, '#2a2a2a');
  });
  fac(kit, M, 2, (t, L) => { for (const x of [2.0, 5.2, 8.6]) win(kit, t(x), BI.FL + 0.9, 1.1, 1.3, wo); });
  fac(kit, M, 1, (t, L) => { for (const x of [2.5, 6.5]) win(kit, t(x), BI.FL + 0.9, 1.1, 1.3, wo); french(kit, t(9.5), BI.FL, 1.4, 2.3, wo); });
  pipes(kit, M, BI.FL + 3.0, '#7a3a2a', [3, 1]);
  done(bd, ob.top + 0.6, BI.FL + 3.0);
}
function bifaS(kit, bd) {
  const F = F25, M = F.R(10.2, 14.3, 0, 11.45), W = F.R(0, 10.2, 0, 4.4), Wn = F.R(0.05, 4.5, 4.4, 10.45);
  const { R, H, wo } = bifaUnit(kit, F, F.R(0, 14.3, 0, 4.4), null);
  extrude(kit, M, 0, H, 'plaster', BI.WH); extrude(kit, Wn, 0, H, 'plaster', BI.WH);
  const r2 = roof(kit, M, H + 0.05, { eave: 0.85, pitch: 0.36, col: BI.ROOF, fascia: BI.FASC, wall: BI.WH, gutter: '#7a3a2a' });
  roof(kit, Wn, H + 0.05, { eave: 0.85, pitch: 0.36, col: BI.ROOF, fascia: BI.FASC, wall: BI.WH, gutter: '#7a3a2a' });
  const ob = clerestory(kit, F, 1.0, 8.5, 0.8, 3.6, R.top - 0.9, 1.4, { wall: BI.WH, roof: BI.ROOF, fascia: BI.FASC, gutter: '#7a3a2a' });
  { const [x, y] = F.p(12.2, 6.0); chimney(kit, x, y, H, r2.top + 0.6, { col: '#f4f4f0', cap: '#b5603e', w: 0.5, d: 0.5 }); }
  fac(kit, W, 0, (t, L) => { // fronte verso via dei Ciliegi
    plinth(kit, 0, L, BI.FL, '#d9d6cf');
    win(kit, t(2.4), BI.FL + 0.9, 1.1, 1.3, wo); door(kit, t(5.2), BI.FL, 1.0, 2.3, '#6a4a30', { panels: true }); win(kit, t(7.8), BI.FL + 0.9, 1.1, 1.3, wo);
    garage(kit, t(8.3), t(10.15), 1.25, '#7a5236', { vert: true, ribs: false }); // basculante del garage interrato: se ne vede la parte alta
    for (let k = 0; k < 4; k++) kit.box('matte', '#cfcac0', t(4.5), t(5.9), k * 0.22, k * 0.22 + 0.22, 0, 1.5 - k * 0.32);
    kit.box('matte', '#ece8e0', t(3.6), t(6.6), BI.FL - 0.05, BI.FL + 0.02, 0, 2.2); // pianerottolo con l'ombrellone giallo (foto r93)
    const g = new THREE.ConeGeometry(0.22, 1.9, 8); geo(kit, 'matte', g, '#e8c43a', t(6.2), BI.FL + 1.1, 1.6);
  });
  fac(kit, M, 1, (t, L) => { for (const x of [2.5, 6.5, 9.5]) win(kit, t(x), BI.FL + 0.9, 1.1, 1.3, wo); });
  fac(kit, M, 2, (t, L) => { win(kit, t(2.0), BI.FL + 0.9, 1.0, 1.3, wo); });
  fac(kit, Wn, 3, (t, L) => { win(kit, t(3.0), BI.FL + 0.9, 1.0, 1.3, wo); });
  done(bd, ob.top + 0.6, H);
}
// ---------------------------------------------------------------- villa in mattoni col portico a colonne (367670369)
// Un piano rialzato in mattoni a vista, tetto a padiglione basso in coppi con la fascia marrone e sopra il lucernario a
// nastro col suo tettuccio; portico d'angolo verso via dei Ciliegi con le colonne bianche, finestre bianche con le
// tapparelle chiare, comignoli in mattoni coi cappelli.
const F06 = frame([-456.7, -265.74], 0.4939);
function mattoni(kit, bd) {
  const BR = '#b3704e', FL = 0.45, H = FL + 3.0, WH = '#f2f0ea';
  const parts = [F06.R(0.05, 28.45, 1.6, 9.25), F06.R(5.5, 27.7, 0, 1.6), F06.R(0.05, 3.8, 9.25, 11.4), F06.R(22.4, 28.45, 9.25, 10.8), F06.R(3.8, 13.35, 9.25, 12.85)];
  for (const P of parts) extrude(kit, P, 0, H, 'brick', BR);
  const ro = { eave: 1.0, pitch: 0.3, col: '#a8573c', fascia: '#5a3a26', wall: BR, soffit: '#e8e2d6', gutter: '#5a3a26', fasciaH: 0.26 };
  const R = roof(kit, F06.R(0, 28.5, 0, 9.3), H + 0.05, ro);
  roof(kit, F06.R(0, 13.4, 8.0, 12.9), H + 0.05, ro); roof(kit, F06.R(22.4, 28.5, 7.5, 10.8), H + 0.05, ro);
  const ob = clerestory(kit, F06, 8.0, 21.0, 2.8, 6.6, R.top - 0.9, 1.3, { wall: BR, roof: '#a8573c', fascia: '#5a3a26', gutter: '#5a3a26', frame: '#f4f2ec', glass: '#2a3036' });
  for (const [u, v, top] of [[6.0, 6.0, 0.5], [20.0, 7.6, 0.5], [2.6, 4.8, -0.6]]) { const [x, y] = F06.p(u, v); chimney(kit, x, y, H, ob.top + top, { col: BR, cap: '#8a4a32', w: 0.6, d: 0.5, rot: F06.ang }); }
  // portico d'angolo: colonne bianche sullo spigolo libero
  for (const [u, v] of [[0.3, 0.25], [5.3, 0.25]]) { const [x, y] = F06.p(u, v); column(kit, x, y, F06.ang, H, WH, 0.34); }
  flatCap(kit, F06.R(0.05, 5.5, 0, 1.6), FL, '#cdc6b8');
  const wo = { frame: '#f4f2ec', sill: '#e8e4da', shut: { type: 'roller', col: '#d8ccb4', closed: 0.25 }, mull: 1, surround: { col: '#ece6d8', w: 0.08 } };
  fac(kit, parts[0], 3, (t, L) => { plinth(kit, 0, L, FL, '#d8d2c4'); win(kit, t(4.6), FL + 0.9, 1.3, 1.35, wo); }); // testata verso via dei Ciliegi
  fac(kit, parts[1], 0, (t, L) => { plinth(kit, 0, L, FL, '#d8d2c4'); for (const x of [2.5, 6.5, 10.5, 14.5, 18.5]) win(kit, t(x), FL + 0.9, 1.2, 1.35, wo); });
  fac(kit, parts[0], 0, (t, L) => { french(kit, t(2.4), FL, 1.4, 2.3, { ...wo, mull: 1 }); door(kit, t(4.4), FL, 1.0, 2.3, '#6a4a30', { panels: true }); });
  fac(kit, parts[4], 2, (t, L) => { plinth(kit, 0, L, FL, '#d8d2c4'); for (const x of [1.8, 5.0, 8.0]) win(kit, t(x), FL + 0.9, 1.1, 1.3, wo); });
  fac(kit, parts[3], 2, (t, L) => { win(kit, t(2.0), FL + 0.9, 1.0, 1.3, wo); win(kit, t(4.4), FL + 0.9, 1.0, 1.3, wo); });
  fac(kit, parts[3], 1, (t, L) => { garage(kit, t(1.4), t(4.4), 2.3, '#e8e4da', { windows: 3 }); win(kit, t(6.0), FL + 0.9, 0.9, 1.2, wo); });
  fac(kit, parts[2], 3, (t, L) => { win(kit, t(1.0), FL + 0.9, 0.9, 1.3, wo); });
  done(bd, ob.top + 0.7, H);
}
// ---------------------------------------------------------------- bungalow giallo (367675976)
// Un piano intonacato giallo con gli spigoli e le cornici bianchi, tetto a padiglione in tegole marrone scuro; davanti
// verso via delle Robinie il portico con le colonne bianche; scuri verdi a stecche; due comignoli bianchi coi cappelli.
const F26 = frame([-521.7, -293.1], -1.0601);
function gialla(kit, bd) {
  const Y = '#e6c43c', WH = '#f4f2ec', FL = 0.3, H = FL + 2.9;
  const A = F26.R(0, 23.35, 0.7, 15.9), B = F26.R(0, 5.65, 0, 0.7);
  extrude(kit, F26.R(0, 23.35, 0.7, 8.8), 0, H, 'plaster', Y); extrude(kit, F26.R(1.45, 23.35, 8.8, 15.9), 0, H, 'plaster', Y); extrude(kit, B, 0, H, 'plaster', Y);
  const R = roof(kit, A, H + 0.05, { eave: 0.75, pitch: 0.34, col: '#5a4a42', fascia: '#4a3a32', wall: Y, soffit: '#f0ece0', gutter: '#4a3a32' });
  for (const [u, v] of [[3.5, 3.0], [12.0, 11.0]]) { const [x, y] = F26.p(u, v); chimney(kit, x, y, H, R.top + 0.8, { col: WH, cap: '#8a5a40', w: 0.6, d: 0.5, rot: F26.ang }); }
  antenna(kit, ...F26.p(6.0, 6.0), R.top - 0.2, 2.6);
  for (const v of [9.2, 12.5, 15.6]) { const [x, y] = F26.p(0.2, v); column(kit, x, y, F26.ang, H, WH, 0.32); } // portico
  flatCap(kit, F26.R(0, 1.45, 8.8, 15.9), FL, '#b8463a'); // pavimento in cotto rosso
  const wo = { frame: '#f4f2ec', sill: WH, shut: { type: 'wood', col: '#2e4a36' }, mull: 1, surround: { col: WH, w: 0.1 } };
  const corners = (t, L) => { kit.box('plaster', WH, 0, 0.3, 0, H, 0, 0.03); kit.box('plaster', WH, L - 0.3, L, 0, H, 0, 0.03); plinth(kit, 0, L, FL + 0.1, '#d8d2c4'); };
  fac(kit, F26.R(0, 23.35, 0.7, 8.8), 3, (t, L) => { corners(t, L); win(kit, t(2.2), FL + 0.85, 1.1, 1.3, wo); win(kit, t(5.6), FL + 0.85, 1.1, 1.3, wo); });
  fac(kit, F26.R(1.45, 23.35, 8.8, 15.9), 3, (t, L) => { corners(t, L); french(kit, t(1.8), FL, 1.3, 2.3, { ...wo, shut: { type: 'none' } }); door(kit, t(4.0), FL, 1.0, 2.3, '#5a3a26', { panels: true }); french(kit, t(6.0), FL, 1.3, 2.3, { ...wo, shut: { type: 'none' } }); lampW(kit, t(3.0), 2.4); });
  fac(kit, A, 2, (t, L) => { corners(t, L); for (const x of [3.0, 8.0, 13.0, 18.5]) win(kit, t(x), FL + 0.85, 1.0, 1.3, wo); });
  fac(kit, A, 0, (t, L) => { corners(t, L); for (const x of [3.0, 9.0, 15.0, 20.0]) win(kit, t(x), FL + 0.85, 1.0, 1.3, wo); });
  fac(kit, A, 1, (t, L) => { corners(t, L); win(kit, t(4.0), FL + 0.85, 1.0, 1.3, wo); door(kit, t(9.0), FL, 0.9, 2.2, '#5a3a26', { panels: true }); win(kit, t(12.5), FL + 0.85, 1.0, 1.3, wo); });
  done(bd, R.top + 1.0, H);
}
// ---------------------------------------------------------------- casa nuova in costruzione (367676156, 367676256)
// Un piano e il sottotetto, intonaco bianco appena dato, tetto a capanna in lamiera grigio antracite col colmo
// parallelo alla via e i pannelli sulla falda sud; a est l'ala bassa col tetto quasi piano; davanti la terrazza
// rialzata sul basamento di cemento con la staccionata di legno chiaro, ancora senza pavimento.
const F27 = frame([-516.41, -256.12], 0.522), F29 = frame([-508.11, -255.31], 0.5191);
function nuova(kit, bd) {
  const WH = '#eeedea', H = 3.4, R0 = '#3a3d42';
  const M = F27.R(0, 17.6, 1.2, 12.8);
  extrude(kit, F27.R(0, 17.6, 0.6, 1.2), 0, 0.6, 'matte', '#b9b6ae'); // basamento
  extrude(kit, M, 0, H, 'plaster', WH);
  const R = roof(kit, M, H + 0.05, { gable: true, eave: 0.45, pitch: 0.42, col: R0, fascia: '#2a2c30', wall: WH, gutter: '#5a5e62', ridge: false });
  pv(kit, F27, 1.5, 16.0, 0.8, 6.6, H - 0.1, R.top - 0.3, 'v');
  const wo = { frame: '#2a2c30', sill: '#d8d6d0', shut: { type: 'none' }, mull: 1, glass: '#2a3238' };
  fac(kit, M, 3, (t, L) => { win(kit, t(5.8), H + 0.6, 0.7, 1.0, wo); win(kit, t(3.0), 0.9, 1.2, 1.4, wo); win(kit, t(8.6), 0.9, 1.2, 1.4, wo); });
  fac(kit, M, 0, (t, L) => { for (const x of [3.0, 7.5, 12.0]) french(kit, t(x), 0.05, 1.8, 2.4, { ...wo, sill: '#bdb9b0' }); kit.box('dark', '#1c1e20', t(14.5), t(16.6), 0.05, 2.5, -0.02, 0.01); }); // vano ancora aperto
  fac(kit, M, 2, (t, L) => { for (const x of [3.0, 7.0, 11.5, 15.0]) win(kit, t(x), 1.0, 1.0, 1.2, wo); });
  { const g = new THREE.CylinderGeometry(0.05, 0.05, H, 8); const [x, y] = F27.p(17.4, 1.4); geo(kit, 'metal', g, '#d8d8d4', x, H / 2, -y); } I(kit);
  done(bd, R.top + 0.5, H);
}
function nuovaEst(kit, bd) {
  const WH = '#eeedea', H = 3.1;
  const M = F29.R(11.1, 14.45, 3.5, 12.5);
  extrude(kit, M, 0, H, 'plaster', WH);
  flatRoof(kit, M, H, { fascia: '#2a2c30', over: 0.4, th: 0.18, top: '#3a3d42', parapet: 0.02 });
  extrude(kit, F29.R(0.0, 14.45, 0.0, 3.5), 0, 0.6, 'matte', '#bdb9b0'); // terrazza rialzata ancora grezza
  flatCap(kit, F29.R(0.1, 14.35, 0.1, 3.4), 0.61, '#a9a69e');
  kit.base = F29.M; // staccionata di legno chiaro a due correnti sul bordo della terrazza
  for (let u = 0.2; u < 14.4; u += 1.6) kit.box('matte', '#c9a878', u - 0.05, u + 0.05, 0.6, 1.6, -0.15, -0.05);
  for (const y of [1.05, 1.5]) kit.box('matte', '#d4b484', 0.15, 14.4, y - 0.06, y + 0.06, -0.12, -0.02);
  for (let v = 0.3; v < 3.5; v += 1.6) kit.box('matte', '#c9a878', 14.3, 14.4, 0.6, 1.6, -v - 0.05, -v + 0.05);
  for (let k = 0; k < 4; k++) kit.box('matte', '#c4c0b6', 5.2, 6.8, k * 0.15, k * 0.15 + 0.15, 0.6 - k * 0.3, 0.9 - k * 0.3); // gradini grezzi
  I(kit);
  fac(kit, M, 0, (t, L) => french(kit, L / 2, 0.6, 1.6, 2.2, { frame: '#2a2c30', shut: { type: 'none' }, mull: 1, glass: '#2a3238' }));
  fac(kit, M, 1, (t, L) => { for (const x of [2.5, 6.5]) win(kit, t(x), 1.0, 1.0, 1.2, { frame: '#2a2c30', shut: { type: 'none' }, mull: 1, glass: '#2a3238' }); });
  done(bd, H + 0.4);
}
// ---------------------------------------------------------------- villa bianca tra gli ulivi (367676187)
// Un piano intonacato bianco con il tetto a padiglione in tegole grigio-marroni, due comignoli grandi bianchi; sul
// fronte verso via delle Robinie il portico di legno sui pali con lo sporto a capanna, porte di legno scuro.
const F28 = frame([-481.42, -215.64], -1.2743);
function ulivi(kit, bd) {
  const WH = '#f2f1ec', FL = 0.3, H = FL + 3.0;
  const A = F28.R(0.05, 15.15, 0, 12.75), B = F28.R(8.9, 15.2, 12.75, 14.0);
  extrude(kit, A, 0, H, 'plaster', WH); extrude(kit, B, 0, H, 'plaster', WH);
  const R = roof(kit, F28.R(0, 15.2, 0, 14.0), H + 0.05, { eave: 0.8, pitch: 0.42, col: '#5e5650', fascia: '#4a3a2e', wall: WH, rafters: '#7a5a3e', gutter: '#6a5040' });
  for (const [u, v] of [[6.0, 4.5], [7.2, 4.5]]) { const [x, y] = F28.p(u, v); chimney(kit, x, y, H, R.top + 1.1, { col: WH, w: 0.8, d: 0.8, style: 'slab', cap: '#d8d4ca', rot: F28.ang }); }
  // portico di legno davanti al fronte sud: pali, travi e la falda in tegole
  kit.base = F28.M;
  for (const v of [0.3, 3.4, 6.6]) kit.box('matte', '#8a6a48', 17.3, 17.5, 0, H, -v - 0.1, -v + 0.1);
  kit.box('matte', '#7a5a3e', 15.1, 17.6, H - 0.05, H + 0.2, -6.8, -0.1);
  { const g = new THREE.BoxGeometry(2.9, 0.08, 7.2); g.rotateZ(-0.22); geo(kit, 'roof', g, '#5e5650', 16.4, H + 0.45, -3.45); }
  kit.box('matte', '#c9c2b4', 15.15, 17.7, 0, FL, -7.0, 0); // pavimento del portico
  I(kit);
  const wo = { frame: '#5a3a26', sill: '#e2ddd2', shut: { type: 'roller', col: '#e6e2d8', closed: 0.2 }, mull: 1 };
  fac(kit, A, 1, (t, L) => { plinth(kit, 0, L, FL, '#d8d4ca'); french(kit, t(1.8), FL, 1.4, 2.3, wo); door(kit, t(4.8), FL, 1.2, 2.3, '#5a3a26', { panels: true }); french(kit, t(8.0), FL, 1.4, 2.3, wo); win(kit, t(11.0), FL + 0.9, 1.2, 1.3, wo); });
  fac(kit, A, 3, (t, L) => { for (const x of [3.0, 7.0, 10.5]) win(kit, t(x), FL + 0.9, 1.1, 1.3, wo); });
  fac(kit, A, 0, (t, L) => { for (const x of [3.5, 8.0, 12.0]) win(kit, t(x), FL + 0.9, 1.1, 1.3, wo); });
  fac(kit, A, 2, (t, L) => { win(kit, t(3.0), FL + 0.9, 1.0, 1.3, wo); door(kit, t(6.0), FL, 0.9, 2.2, '#5a3a26', { panels: true }); });
  done(bd, R.top + 1.2, H);
}
// ---------------------------------------------------------------- capanno sotto gli alberi (367671567)
// Non si vede dalle strade (alberi fitti, ortofoto): capanno basso di blocchi grigi con la falda in lamiera verde.
function capanno(kit, bd) {
  const P = bd.poly, H = 2.4;
  extrude(kit, P, 0, H, 'matte', '#a8a49a');
  const ob = framesOf(P); kit.base = new THREE.Matrix4();
  let cx = 0, cy = 0; for (const p of P) { cx += p[0]; cy += p[1]; } cx /= P.length; cy /= P.length;
  const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(cx + (x - cx) * 1.06, cy + (y - cy) * 1.06)))); g.rotateX(-Math.PI / 2); g.translate(0, H + 0.15, 0); kit.add('metal', g, '#4a6a4a');
  side(kit, ob[0], (t, L) => door(kit, L / 2, 0.02, 1.2, 2.0, '#6a6a62', { slats: true }));
  done(bd, H + 0.3);
}
function side(kit, e, fn) { kit.base = e.M; fn((x) => x, e.L); I(kit); }
// ---------------------------------------------------------------- cabina tecnica crema sopra la trincea (367670616)
// Un piano lungo, intonaco crema a riquadri più chiari e più scuri, tetto a capanna in coppi rossi col colmo lungo il
// lato lungo, griglie di aerazione marroni e porte di ferro, il camino alto in cemento sul timpano nord.
const F07 = frame([-423.6, -245.7], -1.1477);
function cabina(kit, bd) {
  const CR = '#e2d6b4', H = 3.6;
  const R0 = F07.R(0, 16.6, 0, 13.0);
  extrude(kit, R0, 0, H, 'plaster', CR);
  const R = roof(kit, R0, H + 0.05, { gable: true, eave: 0.4, pitch: 0.36, col: '#b0583c', fascia: '#e6dcc0', wall: CR, gutter: '#9a9a94' });
  { const [x, y] = F07.p(9.5, 8.0); chimney(kit, x, y, H, R.top + 2.4, { col: '#8a7a6a', w: 0.55, d: 0.55, style: 'slab', cap: '#7a6a5a', rot: F07.ang }); }
  const panels = (t, L) => { for (let x = 0.2, k = 0; x < L - 0.5; x += 2.4, k++) kit.box('plaster', k % 2 ? '#d6c9a4' : '#ece4c8', x, Math.min(L - 0.2, x + 2.2), 0.3, H - 0.3, 0, 0.015); plinth(kit, 0, L, 0.3, '#b9b29c'); };
  const grille = (x, y, w, h) => { kit.box('matte', '#5a3a2a', x - w / 2, x + w / 2, y, y + h, 0, 0.04); for (let yy = y + 0.08; yy < y + h; yy += 0.1) kit.box('dark', '#3a2618', x - w / 2 + 0.05, x + w / 2 - 0.05, yy, yy + 0.03, 0.04, 0.05); };
  fac(kit, R0, 2, (t, L) => { panels(t, L); for (const [x, w] of [[1.8, 0.8], [3.4, 0.8], [6.2, 1.8], [9.6, 0.6], [12.4, 0.8]]) grille(x, 0.4, w, x === 6.2 ? 0.6 : 2.2); ac(kit, 8.4, 0.3, { wall: false }); });
  fac(kit, R0, 0, (t, L) => { panels(t, L); for (const x of [2.0, 5.0, 11.0, 14.2]) grille(x, 0.4, 0.8, 2.2); grille(8.0, 1.6, 1.6, 0.6); });
  fac(kit, R0, 3, (t, L) => { panels(t, L); grille(3.0, 0.4, 0.9, 2.2); grille(8.5, 1.8, 0.9, 0.9); });
  fac(kit, R0, 1, (t, L) => { panels(t, L); grille(4.0, 0.4, 1.2, 2.3); grille(9.0, 0.4, 1.2, 2.3); });
  done(bd, R.top + 2.4, H);
}
function cabinetta(kit, bd) { // cabinetta bianca col tetto piano accanto alla cabina (ortofoto)
  const P = bd.poly, H = 2.5; extrude(kit, P, 0, H, 'plaster', '#ece8dc');
  flatRoof(kit, P, H, { fascia: '#e2ddd0', over: 0.15, th: 0.15, top: '#d8d6d0' });
  const E = framesOf(P); side(kit, E[0], (t, L) => door(kit, L / 2, 0.02, 1.0, 2.1, '#5a3a2a', { slats: true }));
  done(bd, H + 0.3);
}

// ================================================================ a nord di via Roma (SOLO ORTOFOTO)
// capannone lungo con la copertura a shed in lastre grigie e i lucernari chiari (ortofoto: 9 denti, 6 lucernari)
const F14 = frame([-454.12, -29.35], -1.2805);
function shed(kit, bd) {
  const R0 = F14.R(0, 24.1, 0, 14.8), H = 4.8;
  extrude(kit, R0, 0, H, 'plaster', '#c9c6bd');
  kit.base = F14.M;
  for (let u = 0, k = 0; u < 24; u += 2.68, k++) {
    const g = new THREE.BoxGeometry(2.8, 0.06, 15.3); g.rotateZ(-0.36); geo(kit, 'metal', g, '#8e908c', u + 1.34, H + 0.48, -7.4);
    kit.box('glass', '#6a7680', u + 2.62, u + 2.68, H, H + 0.95, -14.8, 0);
    if (k % 3 !== 1) kit.box('glass', '#e8ece8', u + 0.6, u + 1.6, H + 0.62, H + 0.68, -(3 + (k * 4.3) % 9), -(1.6 + (k * 4.3) % 9)); // lucernari
  }
  I(kit);
  for (const k of [0, 2]) fac(kit, R0, k, (t, L) => { plinth(kit, 0, L, 0.4, '#a9a69e'); for (let x = 2; x < L - 1; x += 3.4) win(kit, x, 2.6, 2.4, 1.2, { frame: '#5a5e62', shut: { type: 'none' }, mull: 3, glass: '#4a5660' }); });
  fac(kit, R0, 1, (t, L) => { kit.box('metal', '#8a8e92', L / 2 - 2.2, L / 2 + 2.2, 0, 3.8, 0, 0.06); for (let x = L / 2 - 2.1; x < L / 2 + 2.2; x += 0.3) kit.box('metal', '#7a7e82', x - 0.02, x + 0.02, 0.05, 3.75, 0.06, 0.08); });
  done(bd, H + 1.0);
}
// corpi bassi scuri tra il capannone e la casa (ortofoto: falde scure, una con la striscia chiara del lucernario)
function basso(col, H, skylight) {
  return (kit, bd) => {
    const P = bd.poly; extrude(kit, P, 0, H, 'plaster', '#d6d0c2');
    const r = roof(kit, P, H + 0.05, { eave: 0.35, pitch: 0.25, col, fascia: '#4a4038', wall: '#d6d0c2', gutter: '#6a6a66' });
    if (skylight) { const ob = r.ob; kit.base = ob.M; kit.box('glass', '#d8dcd8', -ob.L / 2 + 0.6, ob.L / 2 - 0.6, r.e + 0.2, r.e + 0.25, ob.W / 2 - 1.6, ob.W / 2 - 0.4); I(kit); }
    const E = framesOf(P); for (const e of E) if (e.L > 4) side(kit, e, (t, L) => { for (let x = 1.6; x < L - 1; x += 3.2) win(kit, x, 1.0, 1.0, 1.2, { frame: '#e8e4da', shut: { type: 'roller', col: '#d8d2c4', closed: 0.4 }, mull: 1 }); });
    done(bd, r.top + 0.2, H);
  };
}
// casa a padiglione in coppi rosati (le due metà della mappa sono un tetto solo)
function padiglione(kit, bd) {
  const P = bd.poly, H = 6.0, W0 = '#ece4d6';
  extrude(kit, P, 0, H, 'plaster', W0);
  const r = roof(kit, P, H + 0.05, { eave: 0.7, pitch: 0.36, col: '#b8826a', fascia: '#5a4a3e', wall: W0, gutter: '#6a5a4a' });
  for (const e of framesOf(P)) if (e.L > 4) side(kit, e, (t, L) => { plinth(kit, 0, L, 0.4, '#cfc6b4'); for (let x = 1.8; x < L - 1; x += 3.0) for (const y of [0.95, 3.85]) win(kit, x, y, 1.0, 1.3, { frame: '#f4f2ec', shut: { type: 'roller', col: '#d4c8b0', closed: 0.35 }, mull: 1 }); });
  if (bd.id === RO_IDS.PADIGLIONE) { const [x, y] = [-432.0, -85.0]; chimney(kit, x, y, H, r.top + 0.8, { col: W0, w: 0.5, d: 0.5 }); }
  done(bd, r.top + 0.5, H);
}
// annesso del panificio sul retro (non visibile: muri della trincea; ortofoto)
function annessoPan(kit, bd) {
  const P = bd.poly, H = 2.8; extrude(kit, P, 0, H, 'plaster', '#f0efea');
  flatRoof(kit, P, H, { fascia: '#e6e4de', over: 0.2, th: 0.15, top: '#7a766e', parapet: 0.15 });
  const E = framesOf(P); side(kit, E.reduce((a, b) => (b.L > a.L ? b : a)), (t, L) => { door(kit, 1.4, 0.02, 0.9, 2.1, '#8a8e92', {}); win(kit, L - 1.6, 1.2, 1.0, 0.8, { frame: '#e6e4de', shut: { type: 'none' }, grate: '#3a3a38' }); });
  done(bd, H + 0.4);
}

// ================================================================ a sud di via Roma
// annesso basso della villetta beige: stesse fasce marroncine, tetto piano con la gronda scura sottile
function annessoBeige(kit, bd) {
  const P = bd.poly, H = 2.9; extrude(kit, P, 0, H, 'plaster', '#d9c4a6');
  flatRoof(kit, P, H, { fascia: '#4a3a30', over: 0.3, th: 0.12, top: '#7a7068', fasciaH: 0.08 });
  for (const e of framesOf(P)) if (e.L > 1.5) side(kit, e, (t, L) => { band(kit, 0, L, 0.35, 0.18, '#b89a74', 0.02); band(kit, 0, L, 0.9, 0.18, '#b89a74', 0.02); });
  const E = framesOf(P), e = E.reduce((a, b) => (b.L > a.L ? b : a)); side(kit, e, (t, L) => win(kit, L / 2, 1.0, 0.9, 1.1, { frame: '#6a4a30', shut: { type: 'roller', col: '#4a3428', closed: 0.6 }, mull: 1 }));
  done(bd, H + 0.3);
}
// ---------------------------------------------------------------- vecchio capannone delle fornaci a campate (367673168)
// Tre campate parallele nord-sud con le falde in coppi e i timpani a nord e a sud, lucernari bianchi sulle falde; muri
// bianchi con lo zoccolo alto in mattoni, finestroni industriali coi telai in ferro e i portoni scorrevoli. Da via
// dell'Unità si vede solo da lontano (r71, r72, r78): il resto viene dall'ortofoto, che mostra l'intero tetto.
const FK = frame([-337.5, -224.5], 0.1815), K_W = 37.0, K_D = 41.5, K_N = 3;
export const FORNACI_POLY = FK.R(0, K_W, 0, K_D);
function fornaci(kit, bd) {
  const H = 5.6, WH = '#ece8de', bw = K_W / K_N;
  extrude(kit, FORNACI_POLY, 0, H, 'plaster', WH);
  let top = 0;
  for (let i = 0; i < K_N; i++) {
    const R = FK.R(i * bw, (i + 1) * bw, 0, K_D);
    const r = roof(kit, R, H + 0.05, { gable: true, eave: 0.25, pitch: 0.42, col: i === 1 ? '#a8603e' : '#b0683e', fascia: '#7a5a46', wall: WH, gutter: '#7a7a74' });
    top = Math.max(top, r.top);
    kit.base = FK.M; // lucernari sulle due falde
    for (let v = 4; v < K_D - 3; v += 8.5) for (const sd of [-1, 1]) {
      const uc = i * bw + bw / 2 + sd * bw * 0.27, a = Math.atan(0.42) * -sd, g = new THREE.BoxGeometry(1.4, 0.12, 1.1); g.rotateZ(a);
      geo(kit, 'glass', g, '#eef0ec', uc, H + 0.05 + (bw / 2 - Math.abs(uc - i * bw - bw / 2)) * 0.42 + 0.08, -v - ((i + v) % 3));
    }
    I(kit);
  }
  const brick = (t, L) => { kit.box('brick', '#a65a3c', 0, L, 0, 1.4, 0, 0.03); kit.box('matte', '#d8d2c4', 0, L, 1.4, 1.48, 0, 0.06); };
  const big = (x, y, w, h) => win(kit, x, y, w, h, { frame: '#3e4246', sill: '#d8d2c4', shut: { type: 'none' }, mull: Math.round(w / 0.6), transom: h / 2, glass: '#4e5a62' });
  fac(kit, FORNACI_POLY, 0, (t, L) => { brick(t, L); // fronte sud: un portone per campata e i finestroni
    for (let i = 0; i < K_N; i++) { const c = i * bw + bw / 2; kit.box('metal', '#7a7e82', c - 1.8, c + 1.8, 0, 4.0, 0, 0.08); for (let x = c - 1.7; x < c + 1.8; x += 0.3) kit.box('metal', '#6a6e72', x - 0.02, x + 0.02, 0.05, 3.95, 0.08, 0.1); big(c - 4.1, 2.0, 2.2, 2.6); big(c + 4.1, 2.0, 2.2, 2.6); } });
  fac(kit, FORNACI_POLY, 2, (t, L) => { brick(t, L); for (let i = 0; i < K_N; i++) { const c = i * bw + bw / 2; big(c, 2.0, 3.4, 2.6); } });
  for (const k of [1, 3]) fac(kit, FORNACI_POLY, k, (t, L) => { brick(t, L); for (let x = 3; x < L - 2; x += 5.2) big(x, 2.2, 2.6, 2.4); });
  pipes(kit, FORNACI_POLY, H, '#7a7a74', [0, 2]);
  done(bd, top + 0.3, H);
}
// le altre due porzioni della mappa stanno sotto lo stesso tetto
const sotto = (kit, bd) => done(bd, 7.8, 5.6);

export const RO_CUSTOM = {
  [RO_IDS.GRIGIA]: grigia, [RO_IDS.GARAGE]: garageGrigio, [RO_IDS.BIANCA3]: bianca3, [RO_IDS.OFFICINA]: officina, [RO_IDS.CREMA]: crema,
  [RO_IDS.LOGGIA]: loggia, [RO_IDS.BIFA_N]: bifaN, [RO_IDS.BIFA_S]: bifaS, [RO_IDS.MATTONI]: mattoni, [RO_IDS.GIALLA]: gialla,
  [RO_IDS.NUOVA]: nuova, [RO_IDS.NUOVA_E]: nuovaEst, [RO_IDS.ULIVI]: ulivi, [RO_IDS.CAPANNO]: capanno, [RO_IDS.CABINA]: cabina, [RO_IDS.CABINETTA]: cabinetta,
  [RO_IDS.SHED]: shed, [RO_IDS.BASSO1]: basso('#4a3e36', 3.0, false), [RO_IDS.BASSO2]: basso('#3e3a36', 2.9, true),
  [RO_IDS.PADIGLIONE]: padiglione, [RO_IDS.PADIGLIONE_E]: padiglione, [RO_IDS.ANNESSO_PAN]: annessoPan,
  [RO_IDS.ANNESSO_BEIGE]: annessoBeige, [RO_IDS.FORNACI]: fornaci, [RO_IDS.FORNACI_B]: sotto, [RO_IDS.FORNACI_C]: sotto,
};
export const RO_CLAIM = Object.values(RO_IDS);

// ================================================================ lotti
// Strade (dati OSM) lungo cui corrono le recinzioni. off > 0 = a sinistra del verso dei punti.
const ROB = [[-597.4, -321.9], [-579.2, -312.5], [-560.2, -300], [-531, -284.6], [-510.2, -273.2], [-480.1, -256], [-458.3, -244.8]]; // verso est: sinistra = nord
const CIL = [[-480.1, -256], [-420.1, -365.8]];   // verso sud-est: sinistra = est
const PIO = [[-545.2, -144.9], [-596.3, -10.5]];  // verso nord: destra = est (off < 0)
const LANE = [[-535.1, -232.4], [-529.5, -241], [-524.2, -249.7], [-516.7, -262.5], [-510.2, -273.2]]; // stradina verso sud: sinistra = est
function offLine(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.push([pts[i][0] - (b[1] - a[1]) / L * d, pts[i][1] + (b[0] - a[0]) / L * d]);
  }
  return out;
}
// tratto di una spezzata tra due valori della coordinata k (0 = x, 1 = y), ricampionato ogni ~1 m
function clipK(pts, k, lo, hi) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])));
    for (let j = 0; j <= n; j++) { const q = [A[0] + (B[0] - A[0]) * j / n, A[1] + (B[1] - A[1]) * j / n]; if (q[k] >= lo && q[k] <= hi && !(out.length && Math.hypot(q[0] - out[out.length - 1][0], q[1] - out[out.length - 1][1]) < 0.05)) out.push(q); }
  }
  // estremi esatti
  return out;
}
const along = (road, d, k, lo, hi) => clipK(offLine(road, d), k, lo, hi);
const at = (road, d, k, v) => { const p = along(road, d, k, v - 0.6, v + 0.6); return p[Math.floor(p.length / 2)] ?? offLine(road, d)[0]; };
const angOf = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);

export function romaOvestLot(o) {
  const { kit, col, scene } = o, r = mulberry(6620);
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const ground = (pts, kind, y = 0.05) => surface(o, pts, kind, y);
  // muretto di cemento lungo una spezzata, con lo sporco e la copertina
  const wall = (pts, h, c = '#bdb9ae', t = 0.22, o2 = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) continue;
      kit.base = new THREE.Matrix4().makeRotationY(angOf(A, B)).setPosition(A[0], 0, -A[1]);
      kit.box('matte', c, 0, L, 0, h, -t / 2, t / 2); kit.box('matte', o2.cap ?? shade(c, 0.93), -0.01, L + 0.01, h, h + 0.04, -t / 2 - 0.02, t / 2 + 0.02);
      if (o2.dirty !== false) for (let x = 0.2; x < L - 0.2; x += 0.8 + r() * 0.9) kit.box('matte', ['#a9a496', '#9e9a8e', '#b2ad9c'][Math.floor(r() * 3)], x, Math.min(L, x + 0.3 + r() * 0.6), 0, h * (0.4 + r() * 0.5), -t / 2 - 0.004, t / 2 + 0.004);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, t / 2 + 0.02, angOf(A, B)), h);
    }
  };
  // siepe centrata sulla spezzata (sopra un muretto alto y0)
  const hedge = (pts, h, d, kind, y0 = 0) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) continue;
      kit.base = new THREE.Matrix4().makeRotationY(angOf(A, B)).setPosition(A[0], 0, -A[1]);
      hedgeBox(kit, -0.02, L + 0.02, y0, y0 + h, -d / 2, d / 2, kind, { ends: [i === 0, i === pts.length - 2] }); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, d / 2, angOf(A, B)), Math.min(2, y0 + h));
    }
  };
  // rete plastificata verde (anche a maglie quadre) sopra un muretto, sui paletti a T
  const mesh = (pts, h, y0, c = '#3d5a3a') => fence(kit, col, pts, 'chain', { h, kerb: { h: y0, col: '#bdb9ae' }, col: c, mesh: c, solid: false });
  const globe = (x, y, h = 1.0) => { I(kit); kit.box('metal', '#2e3133', x - 0.03, x + 0.03, 0, h, -y - 0.03, -y + 0.03); const g = new THREE.SphereGeometry(0.17, 12, 8); geo(kit, 'glass', g, '#f4f2ea', x, h + 0.14, -y); };
  const mailbox = (x, y, rot, c = '#f2f0ea') => { kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y); kit.box('plaster', c, -0.35, 0.35, 0, 1.45, -0.2, 0.2); kit.box('metal', '#8a8e92', -0.2, 0.2, 0.9, 1.25, 0.2, 0.24); kit.box('dark', '#2a2c2e', -0.15, 0.15, 0.5, 0.75, 0.2, 0.23); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.2, rot), 1.45); };
  const box = (x, y, rot, l, w, h, c, mat = 'metal') => { kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y); kit.box(mat, c, -l / 2, l / 2, 0, h, -w / 2, w / 2); I(kit); col.addPolygon(boxPolyRot(x, -y, l / 2, w / 2, rot), h); return (fn) => { kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y); fn(); I(kit); }; };
  const pio = (d, lo, hi) => along(PIO, d, 1, lo, hi), pioAt = (d, y) => at(PIO, d, 1, y), aP = angOf(PIO[0], PIO[1]);

  // ------------------------------------------------ via Pio X, lato est (da sud a nord); recinzioni a 4,3 m dall'asse
  // casa crema: muretto, pilastrini in cemento, ringhiera a disegno grigia, cancelletto verde tra due pilastri bianchi
  { const E = -4.3;
    fence(kit, col, pio(E, -95.0, -86.5), 'greca', { h: 0.95, col: '#8a8e92', kerb: { h: 0.4, col: '#bdb9ae' } });
    hedge(pio(E - 0.6, -100.0, -86.0), 1.6, 0.9, 'photinia'); // fotinie e lauri misti verso sud (foto r99, r100)
    for (const y of [-86.0, -84.4]) pier(kit, col, ...pioAt(E, y), aP, { w: 0.42, h: 1.6, col: '#eeece4', cap: '#d8d4ca' });
    gate(kit, col, pioAt(E, -86.0 + 0.25), pioAt(E, -84.4 - 0.25), 'bars', { h: 1.35, col: '#2e5a44', y: 0.05 });
    // foto r100/r101: davanti alla casa rete metallica sul cordolo fra paletti in cemento; davanti al laboratorio la
    // ringhiera grigia col fregio bruno in alto, separata da un pilastrino in cemento più grosso
    fence(kit, col, pio(E, -84.2, -78.4), 'chain', { h: 1.0, col: '#7c8480', mesh: '#8a908c', kerb: { h: 0.3, col: '#bdb9ae' }, solid: false });
    for (const y of [-82.2, -80.2]) pier(kit, col, ...pioAt(E, y), aP, { w: 0.16, h: 1.3, col: '#bdb9ae', mat: 'matte', box: true });
    pier(kit, col, ...pioAt(E, -78.2), aP, { w: 0.3, h: 1.5, col: '#b8b2a2', mat: 'matte', box: true });
    fence(kit, col, pio(E, -78.0, -70.5), 'greca', { h: 1.05, col: '#7a6a5c', kerb: { h: 0.4, col: '#bdb9ae' } });
    for (let y = -75.6; y < -70.5; y += 2.4) pier(kit, col, ...pioAt(E, y), aP, { w: 0.26, h: 1.45, col: '#bdb9ae', mat: 'matte' });
    bush(...pioAt(E - 0.6, -83.0), 1.1, 1.0, '#5a8a36', 0.62); bush(...pioAt(E - 0.6, -79.2), 1.3, 1.1, '#4e7a32', 0.6); // cespugli dietro la rete
    ground([pioAt(E - 0.2, -86), pioAt(E - 0.2, -70.5), F05.p(-0.2, 10.6), F05.p(-0.2, 1.1)], 'gravel', 0.05);
    tree('broad', ...F05.p(1.5, -4.5), 7.5, 1.2, '#7a1e2a', 0.42, 0.3); // acero rosso grande nel giardino a sud
    tree('broad', ...pioAt(E - 0.42, -81.3), 3.2, 0.45, '#6a8a44', 0.6, 0.12); // alberello potato a candelabro davanti alla casa (foto r100)
    // pergole a T in cemento davanti al laboratorio, con la macchina sotto
    for (const [u, v] of [[1.2, 13.6], [5.4, 13.6]]) { const [x, y] = F05.p(u, v); kit.base = new THREE.Matrix4().makeRotationY(F05.ang + Math.PI / 2).setPosition(x, 0, -y);
      kit.box('matte', '#bdb9ae', -0.18, 0.18, 0, 2.6, -0.18, 0.18); kit.box('matte', '#bdb9ae', -1.6, 1.6, 2.6, 2.95, -0.25, 0.25); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 2.6); }
  }
  // officina: piazzale in cemento aperto e il cancello scorrevole lungo a sbarre grigie
  { const E = -4.3;
    gate(kit, col, pioAt(E, -70.2), pioAt(E, -62.4), 'bars', { h: 1.4, col: '#9a9ea2', y: 0.05 });
    for (const y of [-70.4, -62.2]) pier(kit, col, ...pioAt(E, y), aP, { w: 0.3, h: 1.6, col: '#bdb9ae', mat: 'matte' });
    ground([pioAt(E - 0.2, -70.2), pioAt(E - 0.2, -62.4), F23.p(3.8, 0.6), F23.p(16.0, 0.0)], 'concrete', 0.05);
  }
  // casa bianca: muro di cemento alto col cancelletto, poi la ringhiera a volute sul muretto coi pilastri in cemento grezzo
  { const E = -4.3;
    for (const y of [-62.0, -57.0, -55.4, -50.0]) pier(kit, col, ...pioAt(E, y), aP, { w: 0.42, h: y === -57.0 || y === -55.4 ? 1.75 : 1.5, col: '#b5b1a6', mat: 'matte', box: y === -55.4 });
    fence(kit, col, pio(E, -61.8, -57.2), 'greca', { h: 1.0, col: '#8a8e92', kerb: { h: 0.35, col: '#bdb9ae' } });
    gate(kit, col, pioAt(E, -57.0 + 0.22), pioAt(E, -55.4 - 0.22), 'bars', { h: 1.3, col: '#8a8e92', y: 0.05, greca: true });
    wall(pio(E, -55.2, -52.6), 1.75, '#b5b1a6'); // il muro alto accanto al cancelletto (foto r103)
    fence(kit, col, pio(E, -52.4, -45.0), 'greca', { h: 1.0, col: '#8a8e92', kerb: { h: 0.35, col: '#bdb9ae' } });
    ground([pioAt(E - 0.2, -61.8), pioAt(E - 0.2, -45.0), F03.p(0, 10.8), F03.p(1.4, 0)], 'gravel', 0.05);
    for (const y of [-60.5, -59.2, -53.6, -48.2]) bush(...pioAt(E - 0.7, y), 0.9 + r() * 0.4, 0.55, ['#5a8a3a', '#7a2a3a', '#4f7a34'][Math.floor(r() * 3)]); // vasi e arbusti
    tree('palm', ...pioAt(E - 1.2, -61.0), 1.6, 0.6, '#5a7a3a'); // yucca nel vaso
  }
  // casa grigia: fotinia rossa sul muretto, pilastri bianchi, cancello carraio in alluminio a due ante col fregio, globo,
  // la magnolia potata a palla nel cortile di ghiaia e il cartello dei 30
  { const E = -4.3;
    wall(pio(E, -41.0, -27.2), 0.5, '#c4c0b6');
    hedge(pio(E - 0.3, -40.8, -27.4), 1.35, 0.8, 'photinia', 0.5);
    for (const y of [-41.2, -27.0, -23.0]) pier(kit, col, ...pioAt(E, y), aP, { w: 0.42, h: 1.7, col: '#f0eee6', cap: '#dcd8ce', box: y === -27.0 });
    gate(kit, col, pioAt(E, -26.75), pioAt(E, -23.25), 'bars', { h: 1.45, col: '#b4b8ba', leaves: 2, y: 0.05, greca: true });
    globe(...pioAt(E, -27.0), 1.82);
    ground([pioAt(E - 0.2, -27.0), pioAt(E - 0.2, -20.0), [-566.5, -16.5], F24.p(17.8, 9.2), F24.p(0, 8.4)], 'whiteGravel', 0.05);
    tree('broad', ...F24.p(3.5, 13.0), 6.2, 1.1, '#2f5a24', 0.48, 0.3); // magnolia a palla
    o.pole?.(...pioAt(E + 0.6, -22.5), 0.36, -0.94, ['limit30'], 2.0);
    for (const v of [1.5, 4.5, 7.2]) bush(...F24.p(-0.9, v), 1.4, 0.7, '#7a6a9a', 0.62); // glicine e arbusti lungo il fianco
  }
  // ------------------------------------------------ via delle Robinie, lato sud: bungalow giallo
  { const N = -4.0, rob = (lo, hi) => along(ROB, N, 0, lo, hi), robAt = (x) => at(ROB, N, 0, x);
    wall(rob(-526.0, -512.6), 0.6, '#bdb9ae'); hedge(offLine(rob(-525.8, -512.8), -0.5), 0.6, 0.6, 'box', 0.0);
    wall(rob(-509.0, -497.0), 0.6, '#bdb9ae'); hedge(offLine(rob(-508.8, -497.2), -0.5), 0.65, 0.6, 'box', 0.0);
    { const [x, y] = robAt(-511.6); mailbox(x, y, angOf(ROB[3], ROB[4]) + Math.PI, '#f2f0ea'); // pilastro ondulato della posta
      kit.base = new THREE.Matrix4().makeRotationY(angOf(ROB[3], ROB[4])).setPosition(x, 0, -y); for (let k = -2; k <= 2; k++) kit.box('plaster', '#f2f0ea', k * 0.25 - 0.13, k * 0.25 + 0.13, 0, 1.15 + 0.2 * Math.cos(k * 1.3), -0.18, 0.18); I(kit); }
    gate(kit, col, robAt(-512.4), robAt(-509.2), 'bars', { h: 0.9, col: '#8a3a2a', y: 0.05 }); // cancelletto rosso del passo carraio
    ground([robAt(-512.4), robAt(-509.2), F26.p(0, 2.2), F26.p(0, -1.0)], 'gravel', 0.05);
    ground([...offLine(rob(-526, -497), -0.4), F26.p(0, 15.9), F26.p(23.4, 15.9), F26.p(23.4, -3.0), F26.p(0, -3.0)], 'park', 0.04);
    { const [x0, y0] = robAt(-505.5), [x1, y1] = F26.p(0, 12.0); const a = angOf([x0, y0], [x1, y1]), L = Math.hypot(x1 - x0, y1 - y0); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x0, 0, -y0); kit.box('matte', '#b8463a', 0, L, 0.05, 0.09, -0.5, 0.5); I(kit); } // vialetto in cotto
    tree('broad', ...F26.p(-1.5, 3.5), 2.2, 0.7, '#7a1e2a', 0.42, 0.15); // acero rosso basso
    for (const [u, v, c] of [[-2.6, 11.5, '#7a9a4a'], [-2.2, 14.5, '#c48aa0'], [-1.4, 18.0, '#8aa04a'], [-3.0, 7.0, '#9ab04a']]) tree('broad', ...F26.p(u, v), 3.4, 0.55, c, 0.62, 0.12); // alberi da frutto
    bush(...F26.p(-2.0, 9.8), 1.1, 0.8, '#a84a6a', 0.55);
  }
  // ------------------------------------------------ via delle Robinie, lato sud: villa grigia (siepe di lauro sul muro, rete)
  { const N = -4.0, robAt = (x) => at(ROB, N, 0, x);
    const north = along(ROB, N, 0, -496.0, -480.6), east = along(CIL, -3.7, 1, -300, -262.0).reverse();
    wall(north, 0.55, '#b5b1a6'); mesh(north, 1.1, 0.55, '#4a5a4a'); hedge(offLine(north, -0.25), 1.4, 0.95, 'laurel', 0.55); // la siepe sta sul muretto e nasconde la rete (foto r90)
    wall(east, 0.55, '#b5b1a6'); mesh(east, 1.1, 0.55, '#4a5a4a'); hedge(offLine(east, 0.25), 1.4, 0.95, 'laurel', 0.55);
    { const A = robAt(-497.6), B = robAt(-496.1); gate(kit, col, A, B, 'mesh', { h: 1.5, col: '#9aa0a4', y: 0.05, greca: true }); pier(kit, col, ...robAt(-497.9), angOf(ROB[4], ROB[5]), { w: 0.45, h: 1.7, col: '#bdb9ae', mat: 'matte', box: true }); }
    wall([robAt(-500.5), robAt(-498.1)], 1.7, '#bdb9ae'); // spalletta in cemento accanto al cancello (foto r90)
    ground([F02.p(0, 0), F02.p(0, 15.5), F02.p(-3.6, 15.5), F02.p(-3.6, 0)], 'park', 0.04);
    ground([F02.p(0, 15.5), F02.p(21.4, 15.5), F02.p(21.4, 19.0), F02.p(0, 19.0)], 'park', 0.04);
    for (const [u, v] of [[-2.0, 3.0], [8.0, 17.6], [14.5, 17.2]]) tree('broad', ...F02.p(u, v), 3.6, 0.75, '#7d8a64', 0.6, 0.2); // ulivi
    for (const [u, v] of [[-2.2, 8.0], [-2.4, 12.6], [3.0, 17.6]]) tree('broad', ...F02.p(u, v), 3.0, 0.4, '#a8a050', 0.6, 0.1); // alberelli potati a candelabro
    tree('broad', ...F02.p(-2.0, 10.2), 2.6, 0.6, '#7a1e2a', 0.42, 0.15); // acero rosso
    tree('broad', ...F02.p(19.0, 10.0), 5.0, 0.9, '#6a8a44', 0.6, 0.25);
  }
  // ------------------------------------------------ via dei Ciliegi, lato est: bifamiliare (rete verde sul muretto, prato, rampa)
  { const C = 3.7, cil = (lo, hi) => along(CIL, C, 1, lo, hi).reverse(), cilAt = (y) => at(CIL, C, 1, y), aC = angOf(CIL[0], CIL[1]);
    const run1 = cil(-290.6, -268.5), run2 = cil(-300.0, -293.4);
    wall(run1, 0.35, '#c4c0b6'); mesh(run1, 1.0, 0.35, '#3d5a3a'); wall(run2, 0.35, '#c4c0b6'); mesh(run2, 1.0, 0.35, '#3d5a3a');
    hedge(offLine(cil(-268.0, -262.5), -0.6), 1.6, 0.9, 'laurel');
    // viale in autobloccanti rossicci dalla via fino alla rampa del garage interrato (muretti e ringhiera marrone)
    ground([cilAt(-290.8), cilAt(-293.2), F25.p(10.8, -7.5), F25.p(7.7, -7.5)], 'pavers', 0.05);
    const r0 = F25.p(9.25, -7.5), r1 = F25.p(9.25, -0.05), a = angOf(r0, r1), L = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(r0[0], 0, -r0[1]);
    { const g = new THREE.BoxGeometry(L, 0.06, 3.0); g.rotateZ(-0.1); geo(kit, 'matte', g, '#6e625a', L / 2, 0.05, 0); } // la discesa (la quota del gioco resta piana)
    for (const z of [-1.6, 1.6]) { kit.box('matte', '#c4c0b6', 0, L, 0, 0.45, z - 0.1, z + 0.1); rail(kit, 0.2, L - 0.2, 0.45, z, 0.9, '#5a3a26', 'hbars', { step: 0.3 }); }
    I(kit);
    for (const z of [-1.6, 1.6]) { const cx = (r0[0] + r1[0]) / 2 - Math.sin(a) * z, cy = (r0[1] + r1[1]) / 2 + Math.cos(a) * z; col.addPolygon(boxPolyRot(cx, -cy, L / 2, 0.12, a), 1.3); }
    for (let k = 0; k < 7; k++) bush(...F25.p(7.3, -6.6 + k * 0.9), 0.3, 0.28, ['#b5643c', '#c9b04a', '#4f7a34'][k % 3], 0.55); // vasi lungo la rampa (foto r91)
    ground([cilAt(-268.5), cilAt(-292.5), F25.p(0, -1.0), F04.p(6.0, 14.7), F04.p(6.0, 17.0)], 'park', 0.04);
    for (const [x, y] of [F04.p(3.0, 15.8), F25.p(3.0, -3.0)]) tree('broad', x, y, 4.0, 0.8, '#8a1e2a', 0.45, 0.15); // aceri rossi
    tree('broad', ...F25.p(5.6, -2.0), 3.2, 0.6, '#6a9a40', 0.62, 0.12);
    globe(...F25.p(12.0, -3.0), 0.9); globe(...F04.p(4.0, 15.6), 0.9);
    for (const [u, v] of [[8.0, 16.0], [12.0, 16.0]]) bush(...F04.p(u, v), 0.7, 0.5, '#5a8a3a');
    for (let k = 0; k < 6; k++) bush(...F25.p(4.6 + k * 0.6, -0.6), 0.35, 0.3, ['#b5643c', '#4f7a34'][k % 2], 0.55); // vasi davanti alla casa
  }
  // ------------------------------------------------ villa in mattoni: siepe di lauro sul muretto bianco curvo nell'angolo
  { // lato est di via dei Ciliegi fino all'angolo (C), raccordo curvo di 3 m, poi lato sud del fondo di via delle Robinie
    const Cn = [-474.88, -257.82], A3 = [-473.46, -260.45], B3 = [-472.2, -256.45];
    const run = [...along(CIL, 3.7, 1, -275.0, A3[1]).reverse()];
    for (let k = 0; k <= 8; k++) { const t = k / 8, m = (a, b, c) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; run.push([m(A3[0], Cn[0], B3[0]), m(A3[1], Cn[1], B3[1])]); }
    for (let x = -471.0; x <= -447.0; x += 2) run.push([x, -259.56 + (x + 478.27) / 0.89 * 0.457]); // prosegue oltre il fondo della via
    wall(run, 0.5, '#efeee8', 0.24, { dirty: false }); hedge(offLine(run, -0.1), 1.4, 0.95, 'laurel', 0.5);
    { const [x0, y0] = run[2]; mailbox(x0 + 0.5, y0 - 0.2, angOf(CIL[0], CIL[1]) + Math.PI / 2); }
    ground([...run, F06.p(28.4, 13.0), F06.p(28.4, 0), F06.p(0, -3.5)], 'park', 0.04);
    for (const [u, v, h] of [[-2.2, 2.5, 4.2], [-2.6, 7.6, 3.6]]) tree('broad', ...F06.p(u, v), h, 0.85, '#9a2a24', 0.5, 0.15); // aceri rossi davanti
    tree('broad', ...F06.p(14.0, -3.0), 4.0, 0.7, '#a8b040', 0.62, 0.15);
    // cartelli all'angolo: strada senza uscita e obbligo di passare a destra (foto r86, r87)
    o.pole?.(-461.6, -250.2, -0.45, 0.89, ['deadEnd', 'keepRight'], 2.0);
    o.pole?.(-474.6, -259.2, 0.48, -0.88, ['stop'], 1.8);
  }
  // ------------------------------------------------ via delle Robinie, lato nord: villa tra gli ulivi
  { const N = 4.0, rob = (lo, hi) => along(ROB, N, 0, lo, hi), robAt = (x) => at(ROB, N, 0, x), aR = angOf(ROB[4], ROB[5]);
    const w1 = rob(-492.5, -480.6), w2 = rob(-479.2, -463.0);
    wall(w1, 0.55, '#c4c0b6'); fence(kit, col, w1, 'spear', { h: 0.75, col: '#2a2a2a', kerb: { h: 0.55, col: '#c4c0b6' }, step: 0.14 });
    wall(w2, 0.55, '#c4c0b6'); fence(kit, col, w2, 'spear', { h: 0.75, col: '#2a2a2a', kerb: { h: 0.55, col: '#c4c0b6' }, step: 0.14 });
    for (const x of [-480.6, -479.2, -483.4, -486.6]) pier(kit, col, ...robAt(x), aR, { w: 0.4, h: 1.45, col: '#c4c0b6', mat: 'matte', box: x === -479.2 });
    gate(kit, col, robAt(-486.4), robAt(-483.6), 'spear', { h: 1.25, col: '#2a2a2a', leaves: 2, y: 0.05 });
    ground([...rob(-492.5, -463.0), F28.p(15.2, 14.0), F28.p(0, 14.0), F28.p(0, -6.0), [-492.0, -232.0]], 'park', 0.04);
    for (const [u, v, h] of [[18.6, 2.0, 5.8], [17.6, 9.6, 5.2], [20.6, 12.5, 4.6], [13.0, -4.0, 5.0]]) tree('broad', ...F28.p(u, v), h, 1.25, '#7d8a64', 0.62, 0.3); // ulivi
    tree('broad', ...F28.p(16.0, -4.5), 9.0, 1.3, '#2f5a24', 0.48, 0.35); // magnolia grande
    tree('fir', ...F28.p(4.0, -5.0), 13, 0.8, '#2f4a2a', 0.5, 0.3);
    tree('broad', ...F28.p(17.0, 15.8), 4.5, 0.8, '#9ac04a', 0.66, 0.2); // acero verde chiaro
    globe(...robAt(-480.0), 1.55);
    ground([F28.p(15.2, 0), F28.p(15.2, 7.0), F28.p(17.8, 7.0), robAt(-484.0), robAt(-486.0)], 'gravel', 0.045);
  }
  // capanno sotto gli alberi a nord della villa: bosco fitto (ortofoto)
  for (const [x, y, h] of [[-484.0, -206.0, 11], [-477.0, -203.0, 10], [-489.5, -214.5, 9], [-470.5, -207.0, 12]]) tree('broad', x, y, h, 1.2, '#3f6a2c', 0.5, 0.3);
  // ------------------------------------------------ via delle Robinie, lato nord: casa nuova in costruzione
  { const N = 4.0, rob = (lo, hi) => along(ROB, N, 0, lo, hi), robAt = (x) => at(ROB, N, 0, x), aR = angOf(ROB[3], ROB[4]);
    // a ovest della stradina il piazzale vuoto: muretto con la ringhiera bassa a piatti (foto r83)
    const w0 = rob(-528.4, -514.8); wall(w0, 0.6, '#bdb9ae'); fence(kit, col, w0, 'flatbars', { h: 0.55, col: '#8a948a', kerb: { h: 0.6, col: '#bdb9ae' }, postStep: 2.4, step: 0.5 });
    // la casa nuova: pilastro con la cassetta, cancello a sbarre con l'anta aperta, muretto con la ringhiera bassa a volute
    // foto r84/r86: il passo carraio sta subito a est della stradina; il pilastro con la cassetta è quello est, l'anta
    // aperta gira verso il cortile, e da lì in poi corre il muretto con la ringhiera bassa a volute davanti al giardino
    const w2 = rob(-510.2, -498.0); wall(w2, 0.6, '#bdb9ae'); fence(kit, col, w2, 'greca', { h: 0.45, col: '#b4b8ba', kerb: { h: 0.6, col: '#bdb9ae' } });
    for (const x of [-513.4, -510.4]) pier(kit, col, ...robAt(x), aR, { w: 0.4, h: 1.3, col: '#c4c0b6', mat: 'matte', box: x > -511 });
    { const A = robAt(-510.6), B = robAt(-513.2), a = angOf(A, B); gate(kit, col, A, [A[0] + Math.cos(a - 1.25) * 2.6, A[1] + Math.sin(a - 1.25) * 2.6], 'bars', { h: 1.3, col: '#b4b8ba', y: 0.05 }); } // anta aperta verso il cortile
    ground([...rob(-513.4, -498.0), F29.p(14.5, 0), F27.p(6.0, 1.2), F27.p(2.0, -2.0)], 'dirt', 0.045); // cantiere: terra battuta e ghiaino
    ground([F27.p(0, 12.8), F27.p(17.7, 12.8), F27.p(17.7, 18.0), F27.p(0, 18.0)], 'meadow', 0.04);
    for (const [u, v, h] of [[9.5, -3.0, 13], [15.0, -2.5, 15]]) tree('fir', ...F29.p(u, v), h, 0.85, '#2f4a2a', 0.5, 0.35); // abeti davanti all'ala est (foto r84, r85)
    tree('broad', ...F29.p(9.1, -9.0), 6.5, 0.9, '#4e8a32', 0.62, 0.2); // l'albero fronzuto dietro il muretto (foto r85)
    tree('broad', ...F27.p(-2.5, 14.0), 8, 1.2, '#3f6a2c', 0.5, 0.3);
    for (const [u, v] of [[8.0, -2.0], [13.5, -2.6]]) bush(...F27.p(u, v), 2.4, 1.3, '#8a7a4a', 0.55); // arbusti spogli
    // due container grigi del cantiere, il furgone bianco, il mucchio di macerie e i bancali
    for (const u of [12.6, 14.0]) { const [x, y] = F29.p(u, -8.6); box(x, y, F27.ang + Math.PI / 2, 1.3, 1.2, 2.2, '#9aa4ae')(() => { for (let z = -0.55; z < 0.6; z += 0.16) kit.box('metal', '#8a949e', -0.66, -0.64, 0.05, 2.15, z - 0.02, z + 0.02); }); }
    { const [x, y] = F27.p(2.8, -6.5); box(x, y, F27.ang + Math.PI / 2, 4.2, 1.7, 1.9, '#eeeeea')(() => { kit.box('glass', '#2a323a', 1.2, 2.1, 1.0, 1.7, -0.86, 0.86); for (const xx of [-1.4, 1.4]) for (const zz of [-0.86, 0.86]) kit.disk?.('dark', '#1e1e1e', xx, 0.32, 0.32, zz - 0.1, zz + 0.1, 12); }); }
    { const [x, y] = F29.p(6.0, -1.8), g = new THREE.ConeGeometry(1.0, 0.7, 9); geo(kit, 'matte', g, '#9a8a74', x, 0.35, -y); I(kit); }
    { const [x, y] = F29.p(2.0, -1.2); box(x, y, F29.ang, 1.2, 0.8, 0.5, '#b08a5a', 'matte'); }
  }
  // stradina a ovest della casa nuova: muretti ai lati e lo stop in fondo
  { const e = offLine(LANE, 1.3), w = offLine(LANE, -1.3);
    wall(clipK(e, 1, -262.0, -240.0), 0.5, '#bdb9ae'); wall(clipK(w, 1, -268.0, -246.0), 0.5, '#bdb9ae');
    o.pole?.(-515.0, -268.0, -0.52, 0.86, ['stop'], 1.8); }
  // ------------------------------------------------ cabina sopra la trincea: cortile in ghiaia, specchio rosso tondo
  ground([F07.p(-2.0, -2.5), F07.p(19.0, -2.5), F07.p(19.0, 15.0), F07.p(-2.0, 15.0)], 'gravel', 0.04);
  { const [x, y] = F07.p(-1.2, 14.2); I(kit); kit.box('metal', '#7a7e82', x - 0.04, x + 0.04, 0, 2.2, -y - 0.04, -y + 0.04); const g = new THREE.CylinderGeometry(0.35, 0.35, 0.04, 18); g.rotateX(Math.PI / 2); g.rotateY(F07.ang); geo(kit, 'matte', g, '#d8282a', x, 2.25, -y); }
  fence(kit, col, [F07.p(-2.2, -2.6), F07.p(19.2, -2.6)], 'mesh3d', { h: 2.0, col: '#8a9096', kerb: { h: 0.15, col: '#bdb9ae' } });
  fence(kit, col, [F07.p(-2.2, 15.2), F07.p(-2.2, -2.6)], 'mesh3d', { h: 2.0, col: '#8a9096', kerb: { h: 0.15, col: '#bdb9ae' } });
  tree('broad', ...F07.p(8.0, -6.0), 10, 1.3, '#4a7a34', 0.55, 0.35);

  // ------------------------------------------------ a nord di via Roma (ortofoto): cortile, carrareccia, alberi
  ground([F14.p(24.1, -1.0), F14.p(32.0, 1.0), F14.p(30.0, 15.0), F14.p(24.1, 14.8)], 'whiteGravel', 0.04);
  { const tr = [[-442.0, -94.0], [-444.0, -86.0], [-443.0, -78.0], [-440.0, -71.0], [-437.0, -66.0]];
    ground([...offLine(tr, 1.2), ...offLine(tr, -1.2).reverse()], 'dirt', 0.045); } // carrareccia curva
  ground([[-460, -54], [-440, -60], [-445, -100], [-470, -95]], 'meadow', 0.035);
  for (const [x, y, h, c] of [[-426.0, -55.0, 9, '#8aa040'], [-436.0, -57.5, 11, '#3f6a2c'], [-417.0, -62.0, 10, '#3f6a2c'], [-418.0, -92.0, 9, '#4f7a34'], [-438.0, -97.0, 8, '#4f7a34'], [-453.0, -60.0, 8, '#3f6a2c']]) tree('broad', x, y, h, 1.2, c, 0.55, 0.3);

  // ------------------------------------------------ a sud di via Roma, dove la mappa ha case che non ci sono
  // prato dietro la siepe di fotinie (la siepe è della via): acero arancione, cipresso, prato fino alla ferrovia
  ground([[-441.0, -141.5], [-411.0, -132.5], [-409.0, -149.5], [-439.0, -158.5]], 'park', 0.04);
  tree('broad', -434.5, -151.0, 5.5, 1.0, '#c0622a', 0.55, 0.3);
  tree('pine', -437.5, -144.5, 7.5, 0.4, '#2f4a2a', 0.5, 0.2);
  for (const [x, y] of [[-428.0, -152.5], [-418.0, -150.0]]) bush(x, y, 1.6, 1.0, '#4f7a34');
  // accanto alla rampa ovest del sottopasso: il cespuglione e la siepe di leyland lungo la discesa
  tree('broad', -451.5, -145.5, 4.8, 1.6, '#4f7a34', 0.55, 0.6);
  hedge([[-451.0, -149.5], [-447.0, -158.5]], 2.6, 1.0, 'leyland');
  bush(-452.6, -141.6, 1.5, 1.2, '#8a2a2a', 0.5); // fotinia
  // giardino incolto tra via Roma e la ferrovia, verso la stazione: rete a maglie quadre sul muretto, arbusti, alberi,
  // la cabina elettrica bianca bassa e il vaso rosso
  { const g = [[-481.5, -151.6], [-505.6, -156.4], [-506.0, -167.5], [-506.5, -182.5], [-481.5, -172.5]];
    ground(g, 'meadow', 0.04);
    mesh([[-482.0, -153.4], [-505.2, -158.4]], 1.2, 0.3, '#2f5a3a');
    for (let k = 0; k < 16; k++) { const u = r(), v = r(), x = -483 - u * 22, y = -156 - v * 15 - u * 6; bush(x, y, 1.2 + r() * 1.6, 0.9 + r() * 0.6, ['#4f7a34', '#5a8a3a', '#7a2a2a', '#6a9a40'][Math.floor(r() * 4)]); }
    for (const [x, y, h] of [[-484.5, -166.0, 8], [-490.0, -171.0, 10], [-500.0, -177.0, 9], [-486.0, -160.0, 6]]) tree('broad', x, y, h, 1.0, '#4f7a34', 0.55, 0.3);
    tree('aspen', -497.0, -163.0, 7, 0.5, '#8aa04a', 0.6, 0.15);
    for (const [x, y] of [[-486.0, -155.5], [-493.0, -157.5]]) bush(x, y, 1.4, 0.9, '#b03a2a', 0.5); // fotinie rosse
    { const R = frame([-504.6, -163.2], angOf([-470, -148.6], [-505.4, -157.0])); kit.base = R.M; kit.box('plaster', '#eeede8', -1.2, 1.2, 0, 2.2, -1.0, 1.0); kit.box('matte', '#d8d6d0', -1.35, 1.35, 2.2, 2.32, -1.15, 1.15); kit.box('metal', '#8a8e92', -0.5, 0.5, 0.05, 2.0, 1.0, 1.04); I(kit); col.addPolygon(boxPolyRot(-504.6, 163.2, 1.2, 1.0, 0), 2.2); }
    { const g2 = new THREE.CylinderGeometry(0.42, 0.3, 0.7, 14); geo(kit, 'matte', g2, '#c8302a', -497.5, 0.35, 156.2); I(kit); bush(-497.5, -156.2, 0.6, 0.5, '#5a8a3a'); } // vaso rosso
  }
  // fornaci: piazzale in cemento davanti alle campate (ortofoto) e i due alberi sul lato est
  col.addPolygon(FORNACI_POLY.map(([x, y]) => [x, -y]), 5.6); // l'intero capannone (la mappa ne ha solo tre pezzi)
  ground([FK.p(-1.0, -6.0), FK.p(K_W + 1.0, -6.0), FK.p(K_W + 1.0, -0.2), FK.p(-1.0, -0.2)], 'gravel', 0.04);
  for (const [u, v] of [[K_W + 4.0, 10.0], [K_W + 5.0, 26.0]]) tree('broad', ...FK.p(u, v), 11, 1.2, '#3f6a2c', 0.52, 0.3);
}
