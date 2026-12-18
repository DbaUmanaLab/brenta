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
import { addGroundHole, addGroundLayer } from './underpass.js';
import { prepareOvestStaz, ovestStazLot, OS_CUSTOM, OS_IDS } from './ovestaz.js';
import { prepareFoibe, foibeLot, FB_CUSTOM, FB_IDS } from './foibe.js';
import { prepareVelo, veloLot, VE_CUSTOM, VE_IDS } from './velo.js';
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
  KEBAB: 367674148, KEBAB_RETRO: 367671773,
  VILLA: 367669222, VILLA_IN: 367671517, CASA_VERDE: 367671048, PANIFICIO: 367675093,
  CASA_SUD: 367671515, CASA_SUD_ALA: 367675025, FRONTE_STAZ: 367675786,
  UFFICI: OS_IDS.UFFICI, ARANCIONE: OS_IDS.ARANCIONE, GIALLA_O: OS_IDS.GIALLA_O, CONDOMINIO: OS_IDS.CONDOMINIO, ANN_FOSSO: OS_IDS.ANN_FOSSO, ANN_ARANCIO: OS_IDS.ANN_ARANCIO,
  AZIENDA_N: FB_IDS.BANCA, CASA_OCRA: FB_IDS.OCRA, CAPANNONE_N: FB_IDS.CAPANNONE, CONDO_FOIBE: FB_IDS.CONDO_F, CONDO_DIETRO: FB_IDS.CONDO_N, PALAZZO_N: FB_IDS.PALAZZO_N, CAPANNONE_E: FB_IDS.CAPANNONE_E,
  ...VE_IDS, // via Risorgimento e via Angelo Velo fino alla fornace (velo.js)
};
// edifici della mappa che non esistono (foto 2025 e ortofoto: giardini e prato); prepareRomaOvest li toglie dalla mappa
export const RO_GHOSTS = [367670792, 367671847, 367672648];
// stradina in ghiaia fra il panificio e la casa verde: dal ciglio scende di 1,6 m lungo il fianco del panificio (il
// retro del panificio mostra il seminterrato) e risale verso le case dietro (foto r9, r10 2025-04)
const DRV = { u0: -32.0, u1: -27.35, v0: 22.8, v1: 48.0, d: 1.6 };
const drvY = (v) => -DRV.d * Math.max(0, Math.min(1, (v - DRV.v0) / 8.0, (DRV.v1 - v) / 6.0));
const LUo = (x, y) => { const dx = x + 395.5, dy = y + 136.8, c = Math.cos(0.287), s = Math.sin(0.287); return [dx * c + dy * s, -dx * s + dy * c]; };
// lato sud di via Roma fra il corpo basso a est e la stradina della stazione: la via corre in rilevato e case e giardini
// stanno 2 m più in basso (foto r12-r17 2025-04); resta a quota strada solo il terrazzino davanti al corpo principale
const ZPOLY = [[-109.5, 8.5], [-88.6, 8.5], [-88.6, 6.35], [-76.0, 6.35], [-76.0, 8.5], [-60.0, 8.5], [-60.0, -15.0], [-109.5, -15.0]], ZY = -2.0;
const inPolyUV = (u, v, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ui, vi] = P[i], [uj, vj] = P[j]; if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) c = !c; } return c; };
const zoneY = (x, y) => { const [u, v] = LUo(x, y); return inPolyUV(u, v, ZPOLY) ? ZY : 0; }; // quota del suolo (dati) nella zona ribassata
export function prepareRomaOvest(map) {
  prepareOvestStaz(); // a ovest della stazione: rampa e fosso fra uffici e casa arancione, cortile della casa gialla, rampa del condominio
  prepareFoibe(map); // di fronte: via Martiri delle Foibe in trincea, parcheggio ribassato del condominio, prato in pendenza (foibe.js)
  prepareVelo(map); // oltre: via Angelo Velo in rilevato, corsia laterale e lotti ribassati, cuneo ribassato (velo.js)
  { const P = (u, v) => [-395.5 + u * Math.cos(0.287) - v * Math.sin(0.287), -136.8 + u * Math.sin(0.287) + v * Math.cos(0.287)];
    addGroundHole(ZPOLY.map(([u, v]) => P(u, v)));
    addGroundLayer((x, z) => { const [u, v] = LUo(x, -z); return inPolyUV(u, v, ZPOLY) ? ZY : null; }); }
  { const P = (u, v) => [-395.5 + u * Math.cos(0.287) - v * Math.sin(0.287), -136.8 + u * Math.sin(0.287) + v * Math.cos(0.287)];
    addGroundHole([P(DRV.u0, DRV.v0), P(DRV.u1, DRV.v0), P(DRV.u1, DRV.v1), P(DRV.u0, DRV.v1)]);
    addGroundLayer((x, z) => { const [u, v] = LUo(x, -z); return u >= DRV.u0 && u <= DRV.u1 && v >= DRV.v0 && v <= DRV.v1 ? drvY(v) : null; }); }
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


// ================================================================ via Roma: palazzo del kebab (367674148 + il retro 367671773)
// Foto r5-r9 (2025-04). Palazzetto di tre piani a intonaco ocra scrostato, cornicione bianco a mensole sotto il padiglione
// in coppi, fascia marcapiano sopra il piano terra a bugnato e una più sottile sotto l'ultimo piano, lesene chiare agli
// spigoli. Il corpo ovest (due campate) sporge di 90 cm: in basso la vetrina dell'agenzia col telaio arancio. Il corpo est
// ha tre campate: il portone di legno con la lanterna sotto il poggiolo a colonnine, la vetrina del kebab coi montanti
// rosa e la tenda rossa, l'insegna gialla sopra la fascia e quella verde a bandiera sul palo. Sul fianco est la tenda rosa
// sbiadita, il condizionatore e la canna fumaria in acciaio che sale oltre la gronda; sul fianco ovest finestre, una
// finestra cieca e il condizionatore. Il pezzo dietro (367671773) è lo stesso palazzo, sotto lo stesso cornicione.
const FKB = frame([-395.5, -136.8], 0.287);
const KB = { W: FKB.R(0, 4.8, -3.7, 8.0), E: FKB.R(4.8, 11.6, -3.7, 7.1), G: 3.6, F1: 6.8, H: 9.8 };
function kebab(kit, bd, ctx) {
  const { W, E, G, F1, H } = KB, OC = '#dcb690', ST = '#e4dac4', BR = '#6a3e2a', rnd = mulberry(367674148);
  extrude(kit, W, 0, H, 'plaster', OC); extrude(kit, E, 0, H, 'plaster', OC);
  const R = roof(kit, FKB.R(0, 11.6, -3.7, 7.1), H, { eave: 0.75, pitch: 0.3, col: '#8e5a46', fascia: '#ece4d2', fasciaH: 0.3, soffit: '#efe9da', gutter: '#8a8e90' });
  { kit.base = FKB.M; kit.box('roof', '#8e5a46', -0.75, 5.55, H - 0.02, H + 0.1, -8.75, -7.1); kit.box('matte', '#ece4d2', -0.75, 5.55, H - 0.3, H + 0.02, -8.75, -8.7); I(kit); } // il corpo che sporge: la gronda gira il risalto
  chimney(kit, ...FKB.p(2.2, 2.6), H, R.top + 1.5, { col: '#d4ab80', cap: '#8a5a48', w: 0.75, d: 0.6, rot: FKB.ang });
  antenna(kit, ...FKB.p(8.0, 2.0), R.top - 0.3, 2.6);
  // finiture comuni a ogni facciata: zoccolo, bugnato del piano terra, fasce, lesene, fregio e mensole, macchie
  // op: aperture [x0, x1, y0, y1] che zoccolo, bugnato e macchie devono lasciare libere
  const OB = (x) => [x - 0.65, x + 0.65, 4.0, 6.35], OS = (x) => [x - 0.58, x + 0.58, 7.2, 8.65];
  const skin = (t, L, op = []) => {
    const strip = (mat, col, x0, x1, y0, y1, z0, z1) => { let segs = [[x0, x1]];
      for (const [a, b, c, d] of op) if (c < y1 && d > y0) segs = segs.flatMap(([p, q]) => (b <= p || a >= q) ? [[p, q]] : [[p, Math.max(p, a)], [Math.min(q, b), q]].filter(([u, v]) => v - u > 0.02));
      for (const [p, q] of segs) kit.box(mat, col, p, q, y0, y1, z0, z1); };
    strip('matte', '#b9b2a2', 0, L, 0, 0.4, 0, 0.05);
    strip('plaster', '#d3a676', 0, L, 0.4, G - 0.1, 0, 0.012);
    for (let y = 0.75; y < G - 0.2; y += 0.38) strip('matte', '#b48a62', 0, L, y, y + 0.03, 0, 0.016);
    band(kit, -0.02, L + 0.02, G - 0.1, 0.3, '#d9cdb5', 0.1); band(kit, -0.02, L + 0.02, F1, 0.16, '#d9cdb5', 0.07);
    for (const [a, b] of [[0, 0.45], [L - 0.45, L]]) kit.box('plaster', '#e5c7a0', a, b, G + 0.2, H - 0.6, 0, 0.03);
    kit.box('plaster', '#e6c9a2', 0, L, H - 0.62, H - 0.3, 0, 0.03); kit.box('matte', ST, -0.02, L + 0.02, H - 0.68, H - 0.6, 0, 0.1);
    for (let x = 0.3; x < L - 0.1; x += 0.55) kit.box('matte', '#efe8d8', x - 0.06, x + 0.06, H - 0.6, H - 0.36, 0, 0.6); // mensole
    for (let k = 0; k < L * 1.4; k++) { const x = rnd() * (L - 0.9), y = G + 0.3 + rnd() * (H - G - 1.5), w = 0.3 + rnd() * 1.2, h = 0.2 + rnd() * 0.9, c = rnd();
      if (op.some(([a, b, cc, d]) => x < b && x + w > a && y < d && y + h > cc)) continue;
      kit.box('plaster', c < 0.45 ? '#cfa47c' : c < 0.7 ? '#c4b6a2' : '#e2c19c', x, x + w, y, y + h, 0, 0.005 + rnd() * 0.006); } // intonaco scrostato
  };
  const wf = { frame: '#f2f0ea', sill: ST, surround: { col: ST, w: 0.13 }, shut: { type: 'none' }, mull: 1, glass: '#33404a' };
  const big = (x) => { win(kit, x, 4.3, 0.95, 1.75, wf); kit.box('matte', ST, x - 0.72, x + 0.72, 6.18, 6.3, 0, 0.12); kit.box('matte', ST, x - 0.62, x + 0.62, 6.1, 6.18, 0, 0.07); // finestra del primo piano col timpanetto
    for (const sx of [-0.4, 0.4]) kit.box('matte', ST, x + sx - 0.05, x + sx + 0.05, 4.1, 4.22, 0, 0.1); };
  const small = (x, sh, pots = true) => { win(kit, x, 7.35, 0.85, 1.1, { ...wf, shut: sh ?? { type: 'none' } });
    if (pots) { kit.box('matte', '#8a5a3a', x - 0.38, x + 0.38, 7.36, 7.52, 0.08, 0.28); hedgeBox(kit, x - 0.4, x + 0.4, 7.5, 7.75, 0.06, 0.32, 'photinia', { ends: [true, true] }); } };
  const blind = (x, y, w, h) => { kit.box('matte', ST, x - w / 2 - 0.13, x + w / 2 + 0.13, y - 0.05, y + h + 0.13, 0, 0.035); kit.box('plaster', '#d6a97c', x - w / 2, x + w / 2, y, y + h, 0, 0.04); };
  // porta di legno a specchiature messa sul filo del muro (le porte di casekit sono incassate in un vano che qui non c'è)
  const doorK = (x, w, h, col, sur = true) => { kit.box('matte', col, x - w / 2, x + w / 2, 0.02, h, 0.0, 0.035); kit.box('matte', shade(col, 0.7), x - 0.01, x + 0.01, 0.05, h - 0.05, 0.035, 0.045);
    for (const [a, b] of [[x - w / 2 + 0.08, x - 0.06], [x + 0.06, x + w / 2 - 0.08]]) for (const [y0, y1] of [[0.25, h * 0.45], [h * 0.5, h - 0.15]]) kit.box('matte', shade(col, 0.85), a, b, y0, y1, 0.035, 0.05); // specchiature
    kit.box('metal', '#c9a84a', x + 0.08, x + 0.12, 1.0, 1.12, 0.035, 0.08);
    if (sur) { kit.box('matte', ST, x - w / 2 - 0.14, x - w / 2, 0, h + 0.14, 0, 0.05); kit.box('matte', ST, x + w / 2, x + w / 2 + 0.14, 0, h + 0.14, 0, 0.05); kit.box('matte', ST, x - w / 2 - 0.14, x + w / 2 + 0.14, h, h + 0.14, 0, 0.05); }
    kit.box('matte', '#bdb6a6', x - w / 2 - 0.1, x + w / 2 + 0.1, 0, 0.04, 0, 0.3); };
  const shutW = { type: 'wood', col: BR }, shutC = { type: 'wood', col: BR, closed: true };
  // ---- corpo ovest, fronte: vetrina dell'agenzia
  fac(kit, W, 2, (t, L) => { skin(t, L, [[0.3, 4.3, 0, 3.1], OB(1.2), OB(3.5), OS(1.2), OS(3.5)]);
    kit.box('matte', '#c8864a', 0.3, 4.3, 0, 3.05, 0, 0.07); kit.box('dark', '#1d2226', 0.5, 4.1, 0.15, 2.85, 0.02, 0.07);
    kit.box('glass', '#3a4a56', 0.55, 4.05, 0.2, 2.8, 0.07, 0.08); for (const x of [0.55, 1.75, 4.05]) kit.box('matte', '#eeeeea', x - 0.05, x + 0.05, 0.2, 2.8, 0.07, 0.1);
    kit.box('matte', '#eeeeea', 0.55, 4.05, 2.35, 2.42, 0.07, 0.1); kit.box('matte', '#f2f2ee', 1.8, 4.0, 2.42, 2.78, 0.08, 0.1); // fascia del nome
    for (let k = 0; k < 9; k++) { const x = 0.7 + rnd() * 3.0, y = 0.3 + rnd() * 1.6; kit.box('matte', ['#2a5aa8', '#f0ece2', '#d84a3a', '#f2c230'][k % 4], x, x + 0.22 + rnd() * 0.2, y, y + 0.3 + rnd() * 0.15, 0.08, 0.09); } // volantini
    kit.box('matte', '#f2f2ee', 3.95, 4.25, 3.1, 3.4, 0, 0.18); // faretto
    for (const x of [1.2, 3.5]) big(x); small(1.2, shutW); small(3.5, shutC);
    pipe(kit, L - 0.15, 0, H - 0.4, '#8a8e90');
    ctx?.sign?.({ M: framesOf(W)[2].M }, 2.9, 2.6, 0.11, 2.1, 0.3, 'TELEFONIA  ENERGIA', { bg: '#f2f2ee', fg: '#1f4a8a', font: 'bold 54px Arial' }); });
  // ---- corpo est, fronte: portone e poggiolo (campata C), vetrina del kebab (A, B)
  const eF = framesOf(E)[2];
  // ascisse da est (a sinistra guardando la facciata): spigolo, porta a vetri e vetrina del kebab, portone sotto il poggiolo
  fac(kit, E, 2, (t, L) => { skin(t, L, [[1.0, 4.6, 0, 2.95], [5.1, 6.4, 0, 3.3], [5.15, 6.45, 3.9, 6.6], OB(1.5), OB(3.7), OS(1.5), OS(3.7), OS(5.8)]);
    doorK(5.75, 1.1, 2.6, '#6a4028', false); kit.box('glass', '#3a4650', 5.25, 6.25, 2.75, 3.15, 0, 0.03); kit.box('matte', ST, 5.13, 6.37, 3.15, 3.27, 0, 0.06); // portone con la lunetta
    kit.box('metal', '#2a2a28', 6.62, 6.66, 2.95, 3.0, 0, 0.35); kit.box('metal', '#2a2a28', 6.54, 6.74, 2.45, 2.95, 0.28, 0.44); kit.box('glass', '#fff1c8', 6.57, 6.71, 2.5, 2.88, 0.3, 0.42); // lanterna sulla mensola
    kit.box('dark', '#2a2a2a', 6.45, 6.7, 1.2, 1.55, 0, 0.06); kit.box('metal', '#b9bcbe', 6.47, 6.68, 1.62, 1.9, 0, 0.04); // cassetta e citofono
    for (const [a, b] of [[1.0, 1.18], [4.42, 4.6]]) kit.box('matte', '#c0508a', a, b, 0, 2.95, 0, 0.06); // montanti rosa
    kit.box('matte', '#c0508a', 1.0, 4.6, 2.8, 2.95, 0, 0.06);
    kit.box('dark', '#1d2226', 1.18, 4.42, 0.05, 2.8, -0.02, 0.0); kit.box('glass', '#3a4852', 1.2, 4.4, 0.1, 2.78, 0, 0.02);
    for (const x of [1.23, 2.1, 4.37]) kit.box('matte', '#efefec', x - 0.05, x + 0.05, 0.05, 2.8, 0, 0.05); kit.box('matte', '#efefec', 2.1, 4.42, 0.45, 0.55, 0, 0.05); kit.box('matte', '#efefec', 1.18, 4.42, 2.3, 2.38, 0, 0.05);
    kit.box('metal', '#c9cccf', 1.95, 2.0, 0.9, 1.6, 0.05, 0.1); kit.box('matte', '#d8c08a', 2.4, 4.2, 0.55, 0.9, 0.0, 0.01); // maniglione, bancone
    { const g = new THREE.BoxGeometry(4.3, 0.05, 1.35); g.rotateX(0.38); g.translate(3.15, 2.98, 0.66); kit.add('matte', g, '#b8262a'); // tenda rossa
      kit.box('matte', '#a81e24', 1.0, 5.3, 2.5, 2.76, 1.25, 1.3); for (const sx of [1.03, 5.27]) kit.box('metal', '#8a8e92', sx - 0.02, sx + 0.02, 2.7, 3.2, 0.02, 1.25); }
    kit.box('matte', '#e6dc3a', 0.5, 3.0, 3.85, 4.25, 0, 0.07); // insegna gialla sopra la fascia
    ctx?.sign?.({ M: eF.M }, 1.75, 4.05, 0.08, 2.4, 0.38, 'DÖNER KEBAP', { bg: '#e6dc3a', fg: '#c0262a', font: 'bold 64px Arial' });
    // poggiolo con le colonnine in pietra e la ringhiera nera sopra, sulle mensole
    { const x0 = 4.85, x1 = 6.75, y = 3.95, d = 0.8; kit.box('matte', ST, x0, x1, y - 0.18, y, 0, d);
      for (const x of [x0 + 0.2, x1 - 0.2]) { kit.box('matte', ST, x - 0.08, x + 0.08, y - 0.55, y - 0.18, 0, 0.55); kit.box('matte', ST, x - 0.08, x + 0.08, y - 0.36, y - 0.18, 0.55, 0.7); }
      kit.box('matte', ST, x0, x1, y, y + 0.08, d - 0.18, d - 0.02); kit.box('matte', ST, x0, x1, y + 0.62, y + 0.72, d - 0.2, d);
      for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.13) { kit.box('matte', '#f2eee4', x - 0.035, x + 0.035, y + 0.08, y + 0.62, d - 0.14, d - 0.06); kit.box('matte', '#f2eee4', x - 0.05, x + 0.05, y + 0.28, y + 0.4, d - 0.15, d - 0.05); }
      for (const x of [x0 + 0.04, x1 - 0.04]) for (let z = 0.1; z < d - 0.15; z += 0.13) kit.box('matte', '#f2eee4', x - 0.035, x + 0.035, y + 0.08, y + 0.62, z - 0.035, z + 0.035);
      for (const x of [x0 + 0.04, x1 - 0.04]) kit.box('matte', ST, x - 0.05, x + 0.05, y + 0.62, y + 0.72, 0, d);
      rail(kit, x0 + 0.05, x1 - 0.05, y + 0.72, d - 0.1, 0.3, '#2a2a28', 'spear', { postStep: 0.5, step: 0.11 });
      french(kit, 5.8, y, 1.0, 2.3, { ...wf, mull: 1 }); kit.box('matte', ST, 5.08, 6.52, y + 2.42, y + 2.54, 0, 0.12); }
    for (const x of [1.5, 3.7]) big(x); small(5.8); small(3.7, shutW); small(1.5);
    pipe(kit, 0.15, 0, H - 0.4, '#8a8e90'); });
  // ---- fianco est: tenda rosa sbiadita, condizionatore, canna fumaria in acciaio
  fac(kit, E, 1, (t, L) => { skin(t, L, [[6.9, 10.15, 0, 2.7], OB(6.9), OB(9.4), OS(6.9), OS(9.4), OS(2.2), [1.65, 2.75, 4.3, 5.95]]);
    kit.box('matte', '#c0508a', 6.9, 10.15, 0, 2.7, 0, 0.05); kit.box('glass', '#3a4852', 7.1, 9.95, 0.5, 2.5, 0.05, 0.06); kit.box('matte', '#efefec', 8.5, 8.6, 0.5, 2.5, 0.05, 0.08);
    { const g = new THREE.BoxGeometry(3.9, 0.05, 1.05); g.rotateX(0.42); g.translate(8.5, 2.92, 0.5); kit.add('matte', g, '#d6a0ac'); kit.box('matte', '#c98e9a', 6.55, 10.45, 2.5, 2.72, 0.96, 1.0); }
    ac(kit, 5.8, 0.35, { wall: false }); kit.box('metal', '#9a9ea2', 5.4, 6.2, 0.25, 0.35, 0.05, 0.38);
    for (const x of [6.9, 9.4]) { big(x); small(x, x > 9 ? shutW : undefined); } small(2.2, shutC, false); win(kit, 2.2, 4.4, 0.8, 1.4, { ...wf, shut: shutC });
    kit.box('metal', '#c9ccd0', 5.05, 5.25, 2.6, H - 0.75, 0.08, 0.28); kit.box('metal', '#c9ccd0', 5.05, 5.25, H - 0.95, H - 0.75, 0.08, 1.0); // canna fumaria che gira la gronda
    kit.box('metal', '#c9ccd0', 5.05, 5.25, H - 0.95, H + 1.2, 0.8, 1.0); kit.box('metal', '#b9bcc0', 4.95, 5.35, H + 1.2, H + 1.35, 0.7, 1.1);
    for (let y = 3.2; y < H - 1; y += 1.6) kit.box('metal', '#8a8e92', 5.0, 5.3, y, y + 0.06, 0, 0.3); });
  // ---- fianco ovest: finestre, una cieca, il condizionatore, la porta di servizio verso il cortile
  fac(kit, W, 3, (t, L) => { skin(t, L, [[0.3, 1.7, 0, 3.1], [5.05, 6.35, 0, 2.45], [8.2, 9.2, 1.0, 2.3], OB(1.3), OB(7.1), OS(1.3), OS(7.1), [3.0, 4.4, 4.2, 6.2], [3.05, 4.35, 7.25, 8.6]]); // ascisse dal fronte (a sinistra guardando il fianco)
    kit.box('matte', '#c8864a', 0.3, 1.7, 0, 3.05, 0, 0.07); kit.box('glass', '#3a4a56', 0.45, 1.55, 0.2, 2.8, 0.07, 0.08); // la vetrina gira lo spigolo
    doorK(5.7, 1.0, 2.3, BR); win(kit, 8.7, 1.2, 0.7, 0.9, { ...wf, grate: '#2a2a2a' });
    for (const x of [1.3, 7.1]) { big(x); small(x, x > 5 ? shutC : shutW, false); } blind(3.7, 4.3, 0.95, 1.75); blind(3.7, 7.35, 0.85, 1.1);
    ac(kit, 5.4, 5.0); pipe(kit, L - 0.15, 0, H - 0.4, '#8a8e90'); });
  // ---- retro (nessuna foto): finestre con gli scuri, la porta del cortile
  fac(kit, W, 0, (t, L) => { skin(t, L, [[0.7, 1.9, 4.3, 6.05], [2.9, 4.1, 4.3, 6.05], OS(1.3), OS(3.5), [1.85, 2.95, 0, 2.45]]); for (const x of [1.3, 3.5]) { win(kit, x, 4.4, 0.9, 1.5, { ...wf, shut: shutW }); small(x, shutC, false); } doorK(2.4, 1.0, 2.3, BR); });
  fac(kit, E, 0, (t, L) => { skin(t, L, [1.4, 3.4, 5.4].flatMap((x) => [[x - 0.6, x + 0.6, 4.3, 6.05], OS(x), [x - 0.55, x + 0.55, 1.0, 2.45]])); for (const x of [1.4, 3.4, 5.4]) { win(kit, x, 4.4, 0.9, 1.5, { ...wf, shut: shutW }); small(x, shutC, false); win(kit, x, 1.1, 0.8, 1.2, { ...wf, grate: '#2a2a2a' }); } });
  fac(kit, FKB.R(0, 4.8, 7.1, 8.0), 1, (t, L) => { skin(t, L); }); // fianchino del corpo che sporge
  // insegna verde a bandiera sul palo, davanti allo spigolo est
  { const [x, y] = FKB.p(10.8, 8.0); I(kit); kit.box('metal', '#6a6e72', x - 0.05, x + 0.05, 0, 3.9, -y - 0.05, -y + 0.05);
    kit.base = new THREE.Matrix4().makeRotationY(FKB.ang + Math.PI / 2).setPosition(x, 0, -y); kit.box('matte', '#1e8a3a', -0.45, 0.45, 2.95, 3.75, -0.06, 0.06); kit.box('matte', '#e6dc3a', -0.45, 0.45, 2.92, 2.97, -0.07, 0.07); I(kit);
    for (const sd of [1, -1]) ctx?.sign?.({ M: new THREE.Matrix4().makeRotationY(FKB.ang + Math.PI / 2 + (sd < 0 ? Math.PI : 0)).setPosition(x, 0, -y) }, 0, 3.35, 0.07, 0.86, 0.72, 'KURDISH\nKEBAP', { bg: '#1e8a3a', fg: '#f2d83a', font: 'bold italic 96px Arial' }); }
  done(bd, R.top + 1.5, H);
}
const kebabRetro = (kit, bd) => done(bd, KB.H, KB.H); // sotto lo stesso tetto del palazzo


// ================================================================ via Roma nord, dalla villa al panificio (foto r6-r12 2025-04)
// tubo fra due punti nella terna corrente (facciate): corrimano, maniglioni
const tube = (kit, A, B, r = 0.024, col = '#2a2a28') => { const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo(kit, 'metal', g, col, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); };
// x0..x1 in metri dallo spigolo della facciata (t) → ascisse locali ordinate
const span = (t, a, b) => { const p = t(a), q = t(b); return p < q ? [p, q] : [q, p]; };

// ---------------------------------------------------------------- panificio (367675093)
// Casa bianca di due piani, padiglione basso in coppi con la gronda sottile. Davanti: la vetrina col telaio bruno-rosso, la
// porta a vetri col telaio bronzo e la specchiatura laterale, i tre gradini in cotto, il corrimano obliquo sul muro e il
// maniglione curvo, la tenda bianca avvolgibile col fianchetto a ventaglio e la scritta, la finestra con la tapparella color
// legno scolorita, le bocchette della cantina, il condizionatore, la fioriera di cemento sul marciapiede rialzato. Di sopra
// tre finestre con le tapparelle verdi chiuse. Sul fianco ovest la canna fumaria quadrata in muratura oltre il tetto; sul
// fianco est, dove la stradina scende, il seminterrato con la finestra e la porta.
function panificio(kit, bd, ctx) {
  const R0 = FKB.R(-43.5, -32.0, 31.75, 37.05), H = 7.0, WH = '#f3f2ee', GR = '#5aa486', WD = '#b4743f', TC = '#b5563b';
  extrude(kit, R0, -1.7, H, 'plaster', WH);
  const R = roof(kit, R0, H, { eave: 0.55, pitch: 0.3, col: '#8a5a48', fascia: '#efede6', fasciaH: 0.16, soffit: '#f2f0ea', gutter: '#a4a8aa' });
  const wg = { frame: '#f4f4f0', sill: '#e6e4de', shut: { type: 'roller', col: GR, closed: 1 }, mull: 0, guide: '#d8dad8' };
  const ww = (x, y, w, h) => { win(kit, x, y, w, h, { ...wg, shut: { type: 'roller', col: WD, closed: 1 } }); // tapparella color legno scolorita, colature più chiare
    for (let k = 0; k < 8; k++) { const xx = x - w / 2 + 0.06 + ((k * 0.37) % 1) * (w - 0.15); kit.box('matte', shade(WD, 1.08 + (k % 3) * 0.06), xx, xx + 0.025 + (k % 2) * 0.03, y + 0.05, y + h * (0.35 + (k % 4) * 0.15), 0.045, 0.05); } };
  const eF = framesOf(R0)[0];
  fac(kit, R0, 0, (t, L) => {
    const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('matte', '#cdcac2', 0, L, -1.7, 0.32, 0, 0.025); B('matte', '#e4e2da', 0, L, 0.32, 0.85, 0, 0.012); // zoccolo e risalita
    for (const m of [0.9, 2.1, 3.3, 7.7, 9.1, 10.4]) B('dark', '#1c1c1c', m - 0.2, m + 0.2, 0.17, 0.3, 0, 0.03); // bocchette della cantina
    B('matte', '#bdb8ac', -0.7, L + 0.8, 0, 0.15, 0, 1.8); B('matte', '#aaa598', -0.7, L + 0.8, 0, 0.16, 1.72, 1.82); // marciapiede rialzato col cordolo
    // vetrina
    B('matte', '#5a2c24', 0.25, 2.45, 0.55, 1.95, 0, 0.06); B('glass', '#2a2624', 0.35, 2.35, 0.65, 1.85, 0.04, 0.065);
    B('matte', '#5a2c24', 0.35, 2.35, 1.0, 1.05, 0.06, 0.075); B('matte', '#8a3a2a', 0.45, 2.25, 1.4, 1.5, 0.066, 0.07); B('matte', '#c49a5a', 0.55, 1.4, 1.08, 1.4, 0.066, 0.07); // banco e scaffale dietro il vetro
    // porta a vetri col telaio bronzo e la specchiatura a destra
    B('metal', '#6e5e4a', 5.2, 6.85, 0.6, 2.75, 0, 0.06); B('glass', '#2e363a', 5.3, 6.3, 0.66, 2.66, 0.03, 0.065); B('glass', '#2e363a', 6.4, 6.77, 0.66, 2.66, 0.03, 0.065);
    B('metal', '#6e5e4a', 6.3, 6.4, 0.6, 2.75, 0.06, 0.07); B('metal', '#6e5e4a', 5.3, 6.3, 1.5, 1.56, 0.06, 0.07); B('metal', '#c9c4b8', 6.1, 6.14, 1.0, 1.7, 0.07, 0.1);
    // gradini in cotto, zerbino
    for (const [a, b, y, d] of [[4.55, 7.3, 0.15, 1.45], [4.75, 7.1, 0.3, 1.05], [4.95, 6.9, 0.45, 0.62]]) { B('matte', TC, a, b, y, y + 0.15, 0, d); B('matte', shade(TC, 0.82), a, b, y + 0.12, y + 0.15, d - 0.04, d); }
    B('matte', '#2a2a2a', 5.05, 6.75, 0.152, 0.162, 1.5, 2.05);
    // corrimano obliquo sul muro a sinistra della porta, maniglione curvo a destra
    { const z = 0.08; tube(kit, [t(3.7), 0.95, z], [t(4.9), 1.55, z], 0.024, '#3a3a38'); for (const [m, y] of [[3.8, 1.0], [4.8, 1.5]]) B('metal', '#3a3a38', m - 0.02, m + 0.02, y - 0.02, y + 0.02, 0, z); }
    { const P = [[7.05, 2.2, 0.04], [7.18, 1.75, 0.18], [7.24, 1.2, 0.34], [7.2, 0.62, 0.45]]; for (let i = 1; i < P.length; i++) tube(kit, [t(P[i - 1][0]), P[i - 1][1], P[i - 1][2]], [t(P[i][0]), P[i][1], P[i][2]], 0.022, '#3a3a38'); }
    ww(t(9.35), 2.1, 1.4, 1.3);
    // tenda avvolgibile: cassonetto, telo inclinato, mantovana con la scritta, fianchetto a ventaglio verso est
    { const [a, b] = span(t, -0.05, 7.7), W = b - a, g = new THREE.BoxGeometry(W, 0.03, 1.08); g.rotateX(0.245); g.translate((a + b) / 2, 2.86, 0.54); kit.add('matte', g, '#efe9da');
      kit.box('metal', '#dcdad4', a, b, 2.96, 3.12, 0, 0.17); kit.box('matte', '#f2ecde', a, b, 2.46, 2.74, 1.03, 1.06); kit.box('metal', '#b8bab8', a, b, 2.72, 2.76, 1.0, 1.08);
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, -0.95); sh.absarc(0, 0, 0.95, -Math.PI / 2, 0, false); sh.lineTo(0, 0);
      const f = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false, curveSegments: 10 }); f.rotateY(-Math.PI / 2); f.translate(t(7.7) + 0.01, 2.98, 0.02); kit.add('matte', f, '#ece6d6');
      for (let k = 0; k < 5; k++) { const an = -Math.PI / 2 + (k + 0.5) * Math.PI / 10; kit.box('matte', '#d8d2c2', t(7.7) - 0.005, t(7.7) + 0.025, 2.98 + Math.sin(an) * 0.9 - 0.01, 2.98 + Math.sin(an) * 0.9 + 0.01, 0.02 + Math.cos(an) * 0.88 - 0.01, 0.02 + Math.cos(an) * 0.88 + 0.01); } }
    ac(kit, t(0.75), 3.35);
    ctx?.sign?.({ M: eF.M }, t(2.4), 2.6, 1.07, 2.4, 0.22, 'PANIFICIO', { bg: '#f2ecde', fg: '#3a3430', font: 'bold 64px Arial' }); // solo la parola, senza il nome del titolare
    for (const [m, w] of [[1.6, 2.1], [5.75, 1.35], [9.35, 1.35]]) win(kit, t(m), 4.9, w, 1.45, wg);
    pipe(kit, t(0.12), 0.15, H - 0.15, '#a4a8aa'); pipe(kit, t(L - 0.12), 0.15, H - 0.15, '#a4a8aa');
    B('matte', '#cbc7bb', 3.0, 3.65, 0.15, 0.6, 0.7, 1.35); B('matte', '#5a4a3a', 3.06, 3.59, 0.6, 0.62, 0.76, 1.29); // fioriera di cemento
    for (let k = 0; k < 10; k++) { const m = 0.4 + k * 1.1; B('matte', '#e2e0d8', m, m + 0.05, 4.1, 4.5 + (k % 3) * 0.2, 0, 0.012); } // colature sotto i davanzali del piano
  });
  // fianco ovest: canna fumaria quadrata, una finestra al piano, la griglia della cantina
  fac(kit, R0, 3, (t, L) => {
    const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('matte', '#cdcac2', 0, L, -1.7, 0.32, 0, 0.025);
    B('plaster', '#eceae4', 2.1, 3.1, -1.7, R.top + 1.3, 0, 0.62); B('matte', '#d4d2cc', 2.0, 3.2, R.top + 1.3, R.top + 1.42, -0.05, 0.72); B('dark', '#2a2a2a', 2.3, 2.9, R.top + 1.18, R.top + 1.3, 0.1, 0.52);
    win(kit, t(4.2), 4.9, 0.9, 1.3, wg); win(kit, t(4.2), 1.3, 0.6, 0.6, { ...wg, shut: { type: 'none' }, grate: '#e8e8e4' });
    pipe(kit, t(L - 0.12), -1.6, H - 0.15, '#a4a8aa');
  });
  // fianco est: finestra verde e due finte finestre di sopra; tapparella legno e scuretti al piano terra; il seminterrato
  fac(kit, R0, 1, (t, L) => {
    const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    win(kit, t(1.2), 4.9, 1.2, 1.45, wg);
    for (const m of [3.1, 4.4]) { B('matte', '#e0ded6', m - 0.42, m + 0.42, 4.85, 6.4, 0, 0.02); B('plaster', '#eeede8', m - 0.36, m + 0.36, 4.91, 6.34, 0, 0.025); }
    ww(t(1.2), 2.1, 1.2, 1.3); win(kit, t(3.4), 1.7, 0.6, 1.1, { ...wg, shut: { type: 'wood', col: '#7a4e32', closed: true } });
    ww(t(3.4), -1.2, 0.9, 0.85); B('matte', '#dadad6', 4.2, 5.05, -1.6, 0.35, 0, 0.04); B('metal', '#9a9c9a', 4.9, 4.95, -0.7, -0.55, 0.04, 0.08);
    B('matte', '#c4c0b6', 0, L, -1.7, -1.2, 0, 0.025); pipe(kit, t(L - 0.12), -1.6, H - 0.15, '#a4a8aa');
  });
  fac(kit, R0, 2, (t, L) => { for (const m of [2.5, 8.5]) win(kit, t(m), 4.9, 1.2, 1.4, wg); win(kit, t(6.0), 1.4, 1.0, 1.1, wg); });
  chimney(kit, ...FKB.p(-35.0, 35.4), H, R.top + 0.8, { col: WH, cap: '#9a9a94', w: 0.5, d: 0.45, rot: FKB.ang });
  done(bd, R.top + 1.4, H);
}


// ---------------------------------------------------------------- casa verde chiaro (367671048)
// Due piani intonacati verde menta, tetto a capanna in coppi col colmo lungo la via e i pannelli sulla falda sud; tapparelle
// verde scuro, il poggiolo con la ringhiera bianca sull'angolo sud-ovest. Dalla strada si vede poco: il giardino è incolto.
function casaVerde(kit, bd) {
  const R0 = FKB.R(-7.95, 4.02, 33.3, 40.15), H = 6.0, MN = '#cfe3cf', SH = '#2e5a3e';
  extrude(kit, R0, 0, H, 'plaster', MN);
  const ro = { gable: true, eave: 0.6, pitch: 0.42, col: '#7a4e3e', fascia: '#e8eee8', wall: MN, gutter: '#9aa09c', soffit: '#eef2ee' };
  const R = roof(kit, R0, H, ro);
  { const yAt = (v) => R.e + (v - (33.3 - 0.6)) * 0.42; pv(kit, FKB, -6.6, 2.8, 33.6, 36.3, yAt(33.6), yAt(36.3), 'v', '#1e2836'); }
  const wv = { frame: '#f2f4f0', sill: '#e8ece6', shut: { type: 'roller', col: SH, closed: 0.35 }, mull: 1 };
  fac(kit, R0, 0, (t, L) => { plinth(kit, 0, L, 0.35, '#b9c4b6');
    for (const m of [3.2, 6.6, 10.0]) win(kit, t(m), 0.95, 1.1, 1.35, wv); door(kit, t(8.4), 0.02, 1.0, 2.25, '#5a4030', {}); kit.box('matte', '#d8ddd6', ...span(t, 7.7, 9.1), 2.4, 2.5, 0, 0.9);
    for (const m of [3.2, 6.6, 10.0]) win(kit, t(m), 3.85, 1.1, 1.3, wv);
    french(kit, t(1.4), 3.0, 0.95, 2.2, wv); balcony(kit, ...span(t, 0.3, 2.6), 3.0, 0.9, { slab: '#e2e6e0', rail: '#f2f2ee', style: 'bars', h: 1.0 });
    pipe(kit, t(0.12), 0, H - 0.2, '#9aa09c'); pipe(kit, t(L - 0.12), 0, H - 0.2, '#9aa09c'); });
  fac(kit, R0, 3, (t, L) => { plinth(kit, 0, L, 0.35, '#b9c4b6'); for (const m of [1.7, 5.0]) { win(kit, t(m), 0.95, 1.0, 1.3, wv); win(kit, t(m), 3.85, 1.0, 1.3, wv); } win(kit, t(3.4), 6.3, 0.5, 0.5, { ...wv, shut: { type: 'none' } }); });
  fac(kit, R0, 1, (t, L) => { plinth(kit, 0, L, 0.35, '#b9c4b6'); for (const m of [1.7, 5.0]) win(kit, t(m), 3.85, 1.0, 1.3, wv); door(kit, t(3.4), 0.02, 0.9, 2.2, '#5a4030', {}); });
  fac(kit, R0, 2, (t, L) => { plinth(kit, 0, L, 0.35, '#b9c4b6'); for (const m of [2.0, 5.5, 9.5]) { win(kit, t(m), 0.95, 1.0, 1.25, wv); win(kit, t(m), 3.85, 1.0, 1.25, wv); } });
  chimney(kit, ...FKB.p(-1.5, 37.5), H, R.top + 0.7, { col: MN, cap: '#7a4e3e', w: 0.5, d: 0.5, rot: FKB.ang });
  done(bd, R.top + 0.8, H);
}

// ---------------------------------------------------------------- villa anni Sessanta (367669222; 367671517 sotto lo stesso tetto)
// Intonaco rosso mattone, tetto a padiglione quasi piano con la gronda larga e la fascia chiara; al piano la parte ovest
// rivestita di doghe di legno scure con le finestre a nastro e le tende a righe, a est il lungo poggiolo con la ringhiera
// bianca; la scala esterna in cemento sale al poggiolo accanto al grigliato bianco a rombi; tapparelle marroni.
function villa(kit, bd) {
  const R0 = FKB.R(11.0, 29.04, 34.75, 50.4), G = 3.0, H = 6.2, RU = '#b06a4c', BR = '#6a4a36';
  extrude(kit, R0, 0, H, 'plaster', RU);
  const R = roof(kit, R0, H, { eave: 1.25, pitch: 0.17, col: '#7e5646', fascia: '#e9e9e3', fasciaH: 0.16, soffit: '#f0efea', gutter: '#a8acae' });
  const wr = { frame: '#f4f4f0', sill: '#e4e2dc', shut: { type: 'roller', col: BR, closed: 0.45 }, mull: 1 };
  const stripes = (a, b, y, d) => { const n = Math.max(4, Math.round((b - a) / 0.25)); for (let k = 0; k < n; k++) { const g = new THREE.BoxGeometry((b - a) / n, 0.025, d); g.rotateX(0.45); g.translate(a + (k + 0.5) * (b - a) / n, y - d * 0.21, d / 2); kit.add('matte', g, k % 2 ? '#f2eee6' : '#b8402e'); } kit.box('matte', '#b8402e', a, b, y - d * 0.43 - 0.18, y - d * 0.43, d - 0.02, d); };
  fac(kit, R0, 0, (t, L) => {
    const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    plinth(kit, 0, L, 0.4, '#8a5a44');
    for (const [m, w] of [[2.5, 1.6], [6.5, 1.6], [10.4, 1.2], [16.9, 1.0]]) win(kit, t(m), 0.95, w, 1.4, wr);
    B('matte', '#5a3a26', 12.4, 13.5, 0.02, 2.3, 0, 0.04); B('matte', '#e4e2dc', 12.3, 13.6, 2.3, 2.4, 0, 0.06); // porta sotto il poggiolo
    B('matte', '#6e4128', 0.3, 9.4, G + 0.3, H - 0.2, 0, 0.04); for (let m = 0.4; m < 9.4; m += 0.13) B('matte', '#5a3420', m, m + 0.018, G + 0.3, H - 0.2, 0.04, 0.05); // doghe di legno
    for (const [m, w] of [[2.6, 2.4], [6.8, 2.4]]) { win(kit, t(m), G + 0.9, w, 1.5, { ...wr, frame: '#e8e4dc', shut: { type: 'roller', col: '#c8beb0', closed: 0.25 } }); stripes(...span(t, m - w / 2 - 0.1, m + w / 2 + 0.1), G + 2.65, 0.75); }
    for (const m of [11.0, 13.6]) french(kit, t(m), G, 1.0, 2.3, wr); win(kit, t(16.4), G + 0.9, 1.1, 1.4, wr);
    balcony(kit, ...span(t, 9.6, 15.2), G, 1.35, { slab: '#d8d6d0', rail: '#f2f2ee', style: 'bars', h: 1.0, step: 0.11 });
    // scala esterna: sale verso ovest fino al poggiolo, il cosciale in cemento e la ringhiera nera
    { const n = 15, rise = G / n, run = 0.188, mEnd = 15.2, d0 = 0.25, d1 = 1.3;
      for (let k = 0; k < n; k++) { const m0 = mEnd + (n - 1 - k) * run; B('matte', '#c4c0b6', m0, m0 + run + 0.02, 0, (k + 1) * rise, d0, d1); }
      const A = [t(mEnd + n * run), 0.95, d1 - 0.02], Bp = [t(mEnd), G + 0.95, d1 - 0.02]; tube(kit, A, Bp, 0.022, '#262626');
      for (let k = 0; k <= n; k += 3) { const m = mEnd + (n - k) * run; tube(kit, [t(m), k * rise, d1 - 0.02], [t(m), k * rise + 0.95, d1 - 0.02], 0.014, '#262626'); } }
    // grigliato bianco a rombi accanto alla scala, alto fin quasi alla gronda
    { const [a, b] = span(t, 15.3, 15.9), s2 = (b - a) / 2, z = 1.36; B('matte', '#f2f2ee', 15.25, 15.31, 0, 5.6, z - 0.03, z + 0.03); B('matte', '#f2f2ee', 15.89, 15.95, 0, 5.6, z - 0.03, z + 0.03);
      for (let y = 0.2; y < 5.4; y += s2) for (let k = 0; k < 2; k++) { const cx = a + s2 / 2 + k * s2, cy = y + s2 / 2; for (const sg of [-1, 1]) for (const sv of [-1, 1]) { const g = new THREE.BoxGeometry(s2 * 0.72, 0.022, 0.022); g.rotateZ(sg * sv * Math.PI / 4); geo(kit, 'matte', g, '#f4f4f0', cx + sg * s2 / 4, cy + sv * s2 / 4, z); } } }
    pipe(kit, t(0.12), 0, H - 0.2, '#a8acae'); pipe(kit, t(L - 0.12), 0, H - 0.2, '#a8acae');
  });
  for (const k of [1, 2, 3]) fac(kit, R0, k, (t, L) => { plinth(kit, 0, L, 0.4, '#8a5a44'); for (let m = 2.2; m < L - 1.5; m += 4.0) { win(kit, t(m), 0.95, 1.2, 1.4, wr); win(kit, t(m), G + 0.9, 1.2, 1.4, wr); } });
  chimney(kit, ...FKB.p(21.5, 43.5), H, R.top + 1.0, { col: RU, cap: '#8a8a84', w: 0.55, d: 0.5, rot: FKB.ang }); antenna(kit, ...FKB.p(16.5, 42.0), R.top - 0.1, 3.0);
  done(bd, R.top + 1.0, H);
}
const villaSotto = (kit, bd) => done(bd, 6.4, 6.2);


// ---------------------------------------------------------------- casa a est della stazione (367671515 + 367675025)
// Via Roma qui è in rilevato: la casa ha un piano seminterrato che si vede intero sui fianchi e sul retro (2 m sotto la
// strada). Corpo principale di tre piani e sottotetto, intonaco beige grigiastro macchiato, gronda larga scura: a ovest il
// negozio con la serranda a griglia e la tenda a lamelle d'alluminio, il portone di legno a due ante e la porta, sopra il
// poggiolo con le colonnine in pietra scura dentro la cornice bianca, la fila di finestrelle quadre del sottotetto. A est
// l'ala bassa col tetto a padiglione in coppi: un piano sopra la strada (la portafinestra col poggiolino bianco a volute)
// e il seminterrato nella bocca di lupo; dietro, il corpo basso del retro. Il cartello verticale "FOTO" sul palo.
function casaSud(kit, bd, ctx) {
  const M0 = FKB.R(-88.5, -76.0, -2.4, 6.35), H = 11.0, BE = '#c9c0a2', ST = '#e8e4d8', DK = '#3a3836';
  extrude(kit, M0, ZY, H, 'plaster', BE);
  const R = roof(kit, M0, H, { eave: 0.75, pitch: 0.28, col: '#7a5444', fascia: DK, fasciaH: 0.45, soffit: '#4a4644', gutter: '#5a5a58' });
  const wb = { frame: '#6a4a30', sill: ST, shut: { type: 'none' }, mull: 1, surround: { col: ST, w: 0.1 }, glass: '#2c3236' };
  const dirt = (L, op) => { for (let k = 0; k < L * 2.2; k++) { const x = ((k * 0.618) % 1) * (L - 0.6), y = 0.8 + ((k * 0.377) % 1) * (H - 2.2), w = 0.12 + (k % 4) * 0.12, h = 0.6 + (k % 5) * 0.4;
      if (op.some(([a, b, c, d]) => x < b && x + w > a && y < d && y + h > c)) continue; kit.box('plaster', k % 3 ? '#b8ae90' : '#a89e84', x, x + w, y, y + h, 0, 0.006); } }; // colature grigie
  fac(kit, M0, 2, (t, L) => { // fronte su via Roma
    const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    const op = [[0.4, 3.8, 0, 3.0], [4.2, 8.4, 0, 3.0], [8.9, 12.0, 0.9, 2.2], [0.8, 3.1, 3.7, 5.4], [4.0, 8.6, 3.2, 6.3], [8.9, 11.9, 3.7, 5.4], [0.8, 3.1, 6.7, 8.4], [4.6, 8.0, 6.7, 8.4], [8.9, 11.9, 6.7, 8.4], [0.6, 12.0, 9.5, 10.4]];
    dirt(L, op.map(([a, b, c, d]) => [...span(t, a, b), c, d]));
    B('matte', '#8e8a80', 0, L, 0, 0.45, 0, 0.04); B('matte', ST, -0.05, L + 0.05, 3.05, 3.3, 0, 0.12); for (let m = 0.3; m < L; m += 0.7) B('matte', '#9a9688', m, m + 0.25, 3.05, 3.12, 0.12, 0.125); // fascia con le macchie
    // negozio: serranda a griglia, tenda a lamelle
    B('dark', '#24282a', 0.5, 3.7, 0.45, 2.75, 0, 0.03); for (let m = 0.6; m < 3.7; m += 0.16) B('metal', '#7a8086', m, m + 0.02, 0.45, 2.75, 0.03, 0.05); for (let y = 0.6; y < 2.75; y += 0.32) B('metal', '#7a8086', 0.5, 3.7, y, y + 0.02, 0.03, 0.05);
    for (let k = 0; k < 7; k++) { const z0 = 0.15 + k * 0.19, y = 2.95 - k * 0.09; B('metal', k % 2 ? '#cfd2d2' : '#b8bcbe', 0.35, 3.85, y, y + 0.05, z0, z0 + 0.2); } B('metal', '#9a9ea0', 0.35, 3.85, 1.65 + 0.85, 2.95, 1.45, 1.5);
    // portone a due ante e porta di legno, campanelli e cassette
    for (const [a, b] of [[4.6, 5.9], [7.0, 7.95]]) { B('matte', ST, a - 0.12, b + 0.12, 0.45, 2.95, 0, 0.05); B('matte', '#b5773f', a, b, 0.45, 2.78, 0.0, 0.05); for (const yy of [0.75, 1.75]) B('matte', '#9a6232', a + 0.1, b - 0.1, yy, yy + 0.75, 0.05, 0.065); B('matte', '#7a4a28', (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, 0.5, 2.7, 0.05, 0.07); }
    B('metal', '#c8c8c4', 4.3, 4.5, 1.2, 1.5, 0, 0.04); B('metal', '#c8c8c4', 8.15, 8.35, 1.2, 1.5, 0, 0.04); B('matte', '#d8d4c8', 6.15, 6.6, 1.0, 1.35, 0, 0.06);
    for (const m of [9.7, 11.1]) win(kit, t(m), 1.0, 0.95, 1.3, { ...wb, surround: { col: ST, w: 0.1 } });
    // gradini e pedana davanti alle porte
    for (const [y, d] of [[0.0, 1.05], [0.15, 0.75], [0.3, 0.45]]) B('matte', '#a8a49a', 4.2, 8.4, 0.05 + y, 0.2 + y, 0, d);
    // poggiolo con le colonnine di pietra scura dentro la cornice bianca della campata
    B('matte', ST, 4.0, 4.2, 3.3, 6.3, 0, 0.1); B('matte', ST, 8.4, 8.6, 3.3, 6.3, 0, 0.1); B('matte', ST, 4.0, 8.6, 6.1, 6.3, 0, 0.1);
    { const [x0, x1] = span(t, 4.1, 8.5), y = 3.35, d = 0.95; kit.box('matte', '#55524c', x0, x1, y - 0.18, y, 0, d); kit.box('matte', DK, x0, x1, y + 0.82, y + 0.92, d - 0.2, d);
      for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.16) { kit.box('matte', '#4a4844', x - 0.03, x + 0.03, y, y + 0.82, d - 0.14, d - 0.06); kit.box('matte', '#4a4844', x - 0.055, x + 0.055, y + 0.25, y + 0.55, d - 0.16, d - 0.04); }
      for (const xx of [x0 + 0.05, x1 - 0.05]) for (let z = 0.15; z < d - 0.15; z += 0.16) kit.box('matte', '#4a4844', xx - 0.03, xx + 0.03, y, y + 0.82, z - 0.03, z + 0.03);
      for (const xx of [x0 + 0.4, x1 - 0.4]) kit.box('matte', '#55524c', xx - 0.1, xx + 0.1, y - 0.5, y - 0.18, 0, 0.6); }
    for (const m of [5.25, 7.45]) french(kit, t(m), 3.35, 1.0, 2.35, wb);
    for (const m of [1.35, 2.55, 9.7, 11.1]) win(kit, t(m), 3.9, 0.85, 1.4, wb);
    for (const m of [1.35, 2.55, 5.25, 7.45, 9.7, 11.1]) win(kit, t(m), 6.9, 0.85, 1.4, wb);
    for (const m of [1.35, 2.55, 5.25, 7.45, 9.7, 11.1]) { win(kit, t(m), 9.7, 0.6, 0.45, { ...wb, mull: 0 }); B('matte', '#5a5652', m + 0.55, m + 0.75, 9.85, 9.95, 0, 0.02); } // finestrelle del sottotetto
    pipe(kit, t(0.12), 0, H - 0.3, '#4a4a48'); pipe(kit, t(L - 0.12), 0, H - 0.3, '#4a4a48');
  });
  for (const k of [0, 3]) fac(kit, M0, k, (t, L) => { // retro e fianco ovest: il seminterrato intero sul giardino
    kit.box('matte', '#8e8a80', 0, L, ZY, ZY + 0.5, 0, 0.04); kit.box('matte', '#b4ac90', 0, L, ZY + 0.5, 0.2, 0, 0.012);
    for (let m = 1.6; m < L - 1.0; m += 3.2) { win(kit, t(m), ZY + 0.9, 0.9, 1.1, { ...wb, grate: '#3a3a38' }); for (const y of [1.0, 3.9, 6.9]) win(kit, t(m), y, 0.85, 1.35, wb); win(kit, t(m), 9.7, 0.6, 0.45, { ...wb, mull: 0 }); }
    if (k === 0) door(kit, t(L / 2), ZY + 0.02, 0.95, 2.1, '#6a4a30', {});
    dirt(L, []); });
  // ---- ala bassa a est: un piano sopra la strada e il seminterrato nella bocca di lupo
  const A0 = FKB.R(-76.0, -68.2, -4.3, 6.65), HA = 3.7;
  extrude(kit, A0, ZY, HA, 'plaster', BE);
  roof(kit, A0, HA, { eave: 0.7, pitch: 0.36, col: '#8a5a46', fascia: DK, fasciaH: 0.3, soffit: '#4a4644', gutter: '#5a5a58' });
  const wl = { ...wb, grate: '#4a4e52' };
  fac(kit, A0, 2, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('matte', '#8e8a80', 0, L, ZY, ZY + 0.4, 0, 0.04); B('matte', ST, -0.05, L + 0.05, 0.35, 0.55, 0, 0.1);
    win(kit, t(1.5), ZY + 0.6, 1.0, 1.4, wl); door(kit, t(4.2), ZY + 0.02, 1.0, 2.1, '#6a4a30', { panels: true }); win(kit, t(6.4), ZY + 0.6, 0.9, 1.2, wl);
    { const [a, b] = span(t, 3.4, 5.0), g = new THREE.BoxGeometry(b - a, 0.03, 0.7); g.rotateX(0.35); g.translate((a + b) / 2, 0.15, 0.35); kit.add('matte', g, '#7a4a32'); } // tendina marrone sul seminterrato
    french(kit, t(2.4), 0.6, 1.05, 2.3, wb); { const [a, b] = span(t, 1.7, 3.1); kit.box('matte', ST, a, b, 0.45, 0.6, 0, 0.45);
      for (let x = a + 0.1; x < b; x += 0.2) { const g = new THREE.TorusGeometry(0.08, 0.012, 5, 10); geo(kit, 'metal', g, '#f2f2ee', x + 0.05, 0.85, 0.44); } kit.box('metal', '#f2f2ee', a, b, 1.08, 1.12, 0.42, 0.46); kit.box('metal', '#f2f2ee', a, b, 0.6, 0.64, 0.42, 0.46); }
    for (const m of [5.0, 6.4]) win(kit, t(m), 1.4, 0.85, 1.3, wb);
    pipe(kit, t(L - 0.12), ZY, HA - 0.2, '#4a4a48'); });
  for (const k of [0, 1]) fac(kit, A0, k, (t, L) => { kit.box('matte', '#8e8a80', 0, L, ZY, ZY + 0.4, 0, 0.04);
    for (let m = 1.6; m < L - 1.0; m += 2.6) { win(kit, t(m), ZY + 0.7, 0.9, 1.2, wl); win(kit, t(m), 1.3, 0.85, 1.3, wb); }
    if (k === 1) { kit.box('matte', '#8a8e90', ...span(t, 4.0, 6.4), ZY + 0.02, ZY + 2.3, 0, 0.05); for (let y = ZY + 0.2; y < ZY + 2.3; y += 0.16) kit.box('matte', '#7a7e80', ...span(t, 4.0, 6.4), y, y + 0.02, 0.05, 0.06); } }); // basculante del garage
  // corpo basso del retro, un piano dal giardino col tetto piano
  const B0 = FKB.R(-88.35, -76.0, -4.65, -2.4); extrude(kit, B0, ZY, 0.9, 'plaster', BE); flatRoof(kit, B0, 0.9, { fascia: '#bdb6a0', over: 0.2, th: 0.18, top: '#7a7670' });
  // cartello verticale del fotografo sul palo, all'angolo fra i due corpi
  { const [x, y] = FKB.p(-76.6, 9.2); I(kit); kit.box('metal', '#8a8e92', x - 0.04, x + 0.04, 0, 4.2, -y - 0.04, -y + 0.04);
    const Mx = new THREE.Matrix4().makeRotationY(FKB.ang).setPosition(x, 0, -y); kit.base = Mx; kit.box('matte', '#f2f2ee', -0.3, 0.3, 2.4, 4.1, 0.05, 0.1); kit.box('matte', '#3a5a8a', -0.3, 0.3, 3.75, 4.1, 0.1, 0.105); I(kit);
    ctx?.sign?.({ M: Mx }, 0, 3.4, 0.11, 0.55, 0.5, 'FOTO', { bg: '#f2f2ee', fg: '#2a3a5a', font: 'bold 80px Arial' }); }
  done(bd, R.top + 0.5, H);
}
const casaSudAla = (kit, bd) => done(bd, 3.7 + 1.5, 3.7);


// ---------------------------------------------------------------- di fronte alla stazione (367675786): casa, locale, capannone
// Foto Street View 2025-04 (r16-r19) e ortofoto. Terna allineata agli assi (u verso est, v verso nord): fronti a sud su via Roma.
// A ovest la casa crema di due piani: al piano terra, sul fondo grigio malva, il negozio coi pannelli di siepe finta e
// l'oblò, l'ingresso rientrato con la cassetta gialla, la grande vetrina a tre luci; il poggiolo lungo tutta la facciata
// con la ringhiera a riquadri di grigliato chiaro nel telaio ruggine; tapparelle bordeaux nelle cornici ocra, la loggia
// gialla con la portafinestra di legno e la lanterna; sotto la gronda scura la fila di finestrelle con le grate.
// A est il locale di legno a un piano: tavole scure, portico su pali con le saette, porte a battenti in stile saloon,
// finestre a quadrotti, sopra il grande frontone dipinto (il cowboy a cavallo, il cactus), l'insegna di legno appesa e i
// fari. Dietro, il capannone col tetto grigio e i lucernari; dietro la casa il corpo basso col tetto piano.
const FS = frame([-542.5, -140.4], 0);
function fronteStazione(kit, bd, ctx) {
  const CR = '#f1e9d4', OC = '#d8b46a', BX = '#7a2e22', MV = '#6a6064', DK = '#4a5248';
  // ---- casa
  const RH = FS.R(0, 13.0, 0, 10.2), H = 7.4;
  extrude(kit, RH, 0, H, 'plaster', CR);
  const R = roof(kit, RH, H, { eave: 0.65, pitch: 0.3, col: '#8a5a48', fascia: DK, fasciaH: 0.28, soffit: '#e8e2d0', gutter: '#6a6e6a' });
  const wb = { frame: '#f4f2ec', sill: OC, shut: { type: 'roller', col: BX, closed: 1 }, mull: 1, surround: { col: OC, w: 0.12 } };
  const at2 = { frame: OC, sill: OC, shut: { type: 'none' }, mull: 1, surround: { col: OC, w: 0.1 }, grate: '#3a3a38', glass: '#2a3034' };
  fac(kit, RH, 0, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('plaster', MV, 0, L, 0, 3.05, 0, 0.02); B('matte', '#4e4a4c', 0, L, 0, 0.25, 0, 0.04); // piano terra grigio malva
    // negozio a sinistra: pannelli bianchi, siepe finta verticale, oblò, due manifesti
    B('matte', '#f2f2ee', 0.15, 4.45, 0.25, 2.85, 0.02, 0.05);
    for (const [a, b] of [[0.15, 0.5], [1.9, 2.75], [4.1, 4.45]]) { B('matte', '#2e5a2a', a, b, 0.6, 2.85, 0.05, 0.08); for (let y = 0.7; y < 2.8; y += 0.11) for (let x = a + 0.03; x < b - 0.02; x += 0.09) B('matte', (x * 7 + y * 3) % 1 > 0.5 ? '#3a6a32' : '#244a22', x, x + 0.05, y, y + 0.05, 0.08, 0.095); }
    for (const [a, b] of [[0.6, 1.8], [2.85, 4.0]]) { B('glass', '#2a3034', a, b, 0.65, 2.55, 0.05, 0.06); B('matte', '#d8d4cc', a + 0.1, b - 0.1, 0.8, 2.4, 0.06, 0.065); B('matte', '#8a8a86', a + 0.3, b - 0.3, 1.0, 2.2, 0.065, 0.068); } // manifesti con le foto
    { const g = new THREE.TorusGeometry(0.36, 0.05, 6, 20); geo(kit, 'matte', g, '#f4f4f0', t(2.32), 1.75, 0.09); const c = new THREE.CircleGeometry(0.33, 20); geo(kit, 'glass', c, '#2a3034', t(2.32), 1.75, 0.085);
      for (const a of [-0.2, 0, 0.2]) { B('matte', '#f4f4f0', 2.32 + a - 0.012, 2.32 + a + 0.012, 1.45, 2.05, 0.085, 0.095); B('matte', '#f4f4f0', 2.02, 2.62, 1.75 + a - 0.012, 1.75 + a + 0.012, 0.085, 0.095); } } // oblò a grata
    // ingresso rientrato con la porta bianca a vetri e la cassetta delle lettere gialla
    B('matte', '#f2f2ee', 4.6, 6.75, 0.25, 2.85, 0.02, 0.04); B('dark', '#1c2024', 5.25, 6.15, 0.25, 2.5, 0.04, 0.05); // ingresso bianco
    B('matte', '#f4f4f0', 5.2, 6.2, 0.25, 2.55, 0.05, 0.08); B('glass', '#2e383e', 5.32, 6.08, 0.7, 2.4, 0.08, 0.09); B('matte', '#2a2a2a', 5.0, 6.4, 0.25, 0.3, 0.04, 1.0);
    B('matte', '#e8c020', 4.72, 5.0, 1.25, 1.6, 0.04, 0.16); B('matte', '#2a2a2a', 6.4, 6.62, 1.2, 1.5, 0.04, 0.07);
    // grande vetrina a tre luci
    B('matte', '#f4f4f0', 6.95, 12.0, 0.25, 2.85, 0.0, 0.07); B('glass', '#34444a', 7.1, 11.85, 0.35, 2.6, 0.04, 0.075);
    for (const x of [8.7, 10.3]) B('matte', '#f4f4f0', x - 0.05, x + 0.05, 0.35, 2.6, 0.04, 0.085); B('matte', '#f4f4f0', 7.1, 11.85, 2.1, 2.16, 0.04, 0.085);
    B('matte', '#cfe0cc', 7.3, 8.5, 0.6, 1.1, 0.075, 0.08); B('matte', '#e4e0d4', 10.5, 11.6, 0.8, 2.0, 0.075, 0.08); // espositori e manifesto
    ac(kit, t(12.5), 2.0);
    // poggiolo lungo tutta la facciata: soletta, telaio ruggine con i riquadri di grigliato chiaro
    { const y = 3.05, d = 0.95, [x0, x1] = span(t, -0.05, L + 0.05); kit.box('matte', '#ddd6c4', x0, x1, y - 0.2, y, 0, d); kit.box('matte', '#c4bca8', x0, x1, y - 0.24, y - 0.2, d - 0.06, d);
      const n = 9, RU = '#8a4a2a'; for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('metal', RU, x - 0.025, x + 0.025, y, y + 1.0, d - 0.06, d - 0.01); }
      for (const yy of [y + 0.08, y + 0.97]) kit.box('metal', RU, x0, x1, yy - 0.025, yy + 0.025, d - 0.06, d - 0.01);
      for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n + 0.05, b = x0 + (x1 - x0) * (k + 1) / n - 0.05; kit.box('matte', '#e8dccc', a, b, y + 0.12, y + 0.93, d - 0.04, d - 0.035);
        for (let x = a + 0.08; x < b; x += 0.16) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.015, 1.0, 0.01); g.rotateZ(sg * 0.7); geo(kit, 'matte', g, '#c8b8a4', x, y + 0.52, d - 0.03); } } // grigliato
      for (const x of [x0, x1]) for (let z = 0.1; z < d - 0.1; z += 0.3) kit.box('metal', RU, x - 0.02, x + 0.02, y, y + 1.0, z - 0.02, z + 0.02); }
    for (const m of [1.1, 3.6, 8.0, 11.5]) win(kit, t(m), 3.7, 1.05, 1.55, wb);
    B('plaster', '#e8cc6e', 5.25, 6.95, 3.05, 5.55, 0.0, 0.02); B('matte', '#c8a850', 5.25, 6.95, 5.45, 5.55, 0.02, 0.06); B('matte', '#6a4428', 5.55, 6.65, 3.05, 5.3, 0.02, 0.05); for (let y = 3.4; y < 5.2; y += 0.42) B('glass', '#2e383e', 5.68, 6.52, y, y + 0.3, 0.05, 0.06); // loggia gialla, portafinestra di legno
    { const [x] = span(t, 6.1, 6.1); kit.box('metal', '#3a3a38', x - 0.01, x + 0.01, 5.05, 5.5, 0.3, 0.32); kit.box('metal', '#3a3a38', x - 0.01, x + 0.01, 5.48, 5.5, 0.02, 0.32); kit.box('glass', '#e8d8a0', x - 0.1, x + 0.1, 4.8, 5.05, 0.21, 0.41); } // lanterna
    for (const m of [1.35, 3.7, 5.8, 8.0, 11.3]) win(kit, t(m), 6.2, 0.85, 0.45, { ...at2, mull: 0 }); // finestrelle del sottotetto
    pipe(kit, t(0.12), 0, H - 0.3, '#6a6e6a'); });
  fac(kit, RH, 3, (t, L) => { kit.box('matte', '#4e4a4c', 0, L, 0, 0.3, 0, 0.04); // fianco ovest su via Pio X
    for (const m of [2.0, 6.0]) { win(kit, t(m), 3.7, 0.95, 1.45, wb); win(kit, t(m), 6.2, 0.85, 0.45, { ...at2, mull: 0 }); } win(kit, t(8.4), 3.7, 0.95, 1.45, wb);
    door(kit, t(4.2), 0.02, 0.95, 2.2, '#f2f2ee', { panels: true }); kit.box('matte', '#f4f4f0', ...span(t, 3.4, 5.0), 2.4, 2.5, 0, 0.8); // porta laterale con la pensilina bianca
    ac(kit, t(6.0), 2.4); pipe(kit, t(L - 0.12), 0, H - 0.3, '#6a6e6a'); });
  fac(kit, RH, 1, (t, L) => { for (const m of [3.0, 7.0]) win(kit, t(m), 3.7, 0.95, 1.45, wb); });
  fac(kit, RH, 2, (t, L) => { for (const m of [2.0, 5.5, 9.5]) { win(kit, t(m), 3.7, 0.95, 1.45, wb); win(kit, t(m), 1.0, 0.95, 1.3, wb); } });
  chimney(kit, ...FS.p(3.0, 6.5), H, R.top + 0.8, { col: CR, cap: '#7a7a74', w: 0.55, d: 0.5 }); antenna(kit, ...FS.p(9.0, 5.0), R.top - 0.2, 2.8);
  // corpo basso dietro la casa
  { const RB = FS.R(0, 7.6, 10.2, 15.9); extrude(kit, RB, 0, 3.0, 'plaster', '#e8e0ca'); flatRoof(kit, RB, 3.0, { fascia: '#d8d0bc', over: 0.2, th: 0.2, top: '#7a7670' });
    fac(kit, RB, 3, (t, L) => { win(kit, t(2.5), 1.0, 1.0, 1.2, wb); }); }
  // ---- locale di legno
  const RS = FS.R(13.0, 27.2, 0.5, 11.5), HS = 3.3, WO = '#5a3a24', WL = '#8a5a3a';
  extrude(kit, RS, 0, HS, 'matte', WO); flatRoof(kit, RS, HS, { fascia: '#4a3020', over: 0.15, th: 0.2, top: '#6a6660' });
  fac(kit, RS, 0, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    for (let m = 0.05; m < L; m += 0.2) B('matte', shade(WO, 0.85 + 0.3 * ((m * 3.7) % 1)), m, m + 0.17, 0.0, HS, 0.0, 0.03); // tavole verticali
    for (let y = 0.1; y < 1.0; y += 0.18) B('matte', shade(WL, 0.9 + 0.2 * ((y * 5.3) % 1)), 0, L, y, y + 0.15, 0.03, 0.06); // zoccolatura a tavole orizzontali
    for (const [a, b] of [[0.8, 3.6], [4.2, 5.6], [8.7, 10.1], [10.7, 13.4]]) { B('matte', '#3a2416', a, b, 1.1, 2.5, 0.03, 0.08); B('glass', '#2a2e30', a + 0.08, b - 0.08, 1.18, 2.42, 0.06, 0.085);
      for (let x = a + 0.08; x < b - 0.1; x += 0.45) B('matte', '#3a2416', x + 0.4, x + 0.45, 1.18, 2.42, 0.08, 0.095); B('matte', '#3a2416', a + 0.08, b - 0.08, 1.78, 1.83, 0.08, 0.095); } // finestre a quadrotti
    { const c = 7.1; B('dark', '#141010', c - 0.95, c + 0.95, 0.0, 2.6, 0.03, 0.05); // porte a battenti stile saloon
      for (const sg of [-1, 1]) { const a = c + sg * 0.05, b = c + sg * 0.88; B('matte', '#c8885a', a, b, 0.55, 1.75, 0.06, 0.1); for (let x = Math.min(a, b) + 0.08; x < Math.max(a, b) - 0.05; x += 0.14) B('matte', '#b07448', x, x + 0.03, 0.6, 1.7, 0.1, 0.11);
        const g = new THREE.TorusGeometry(0.42, 0.05, 5, 10, Math.PI / 2); g.rotateZ(sg < 0 ? Math.PI / 2 : 0); geo(kit, 'matte', g, '#c8885a', t(c + sg * 0.47), 1.6, 0.08); } }
    // portico: pali con le saette, trave, falda di tavole
    for (let m = 0.4; m <= L - 0.3; m += (L - 0.7) / 5) { B('matte', '#4a3020', m - 0.09, m + 0.09, 0, 2.75, 1.65, 1.83); for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.09, 0.9, 0.09); g.rotateZ(sg * 0.75); geo(kit, 'matte', g, '#4a3020', t(m) + sg * 0.3, 2.45, 1.74); } }
    B('matte', '#4a3020', -0.1, L + 0.1, 2.7, 2.92, 1.6, 1.88);
    { const [a, b] = span(t, -0.1, L + 0.1), g = new THREE.BoxGeometry(b - a, 0.06, 1.95); g.rotateX(-0.12); g.translate((a + b) / 2, 3.04, 0.95); kit.add('matte', g, '#6a4a30'); }
    // frontone dipinto sopra il portico: fondo chiaro scrostato, il cowboy a cavallo, il cactus; l'insegna di legno appesa; i fari
    B('matte', '#d8dad6', -0.1, L + 0.1, HS, HS + 2.85, -0.05, 0.08); B('matte', '#c4c6c2', -0.1, L + 0.1, HS, HS + 0.2, 0.08, 0.1);
    for (let k = 0; k < 14; k++) { const x = 0.4 + ((k * 0.618) % 1) * (L - 1.5), y = HS + 0.3 + ((k * 0.37) % 1) * 2.0; B('matte', '#c8cac6', x, x + 0.4 + (k % 3) * 0.3, y, y + 0.2 + (k % 2) * 0.3, 0.08, 0.085); }
    { const hx = L - 2.6, hy = HS + 0.4, sh = '#5a5c5a'; B('matte', sh, hx - 0.7, hx + 0.6, hy + 0.45, hy + 0.95, 0.085, 0.09); B('matte', sh, hx + 0.5, hx + 0.85, hy + 0.85, hy + 1.2, 0.085, 0.09); for (const x of [-0.55, -0.35, 0.3, 0.5]) B('matte', sh, hx + x - 0.05, hx + x + 0.05, hy, hy + 0.5, 0.085, 0.09);
      B('matte', sh, hx - 0.2, hx + 0.12, hy + 0.95, hy + 1.6, 0.085, 0.09); B('matte', sh, hx - 0.3, hx + 0.22, hy + 1.6, hy + 1.68, 0.085, 0.09); B('matte', sh, hx - 0.16, hx + 0.08, hy + 1.68, hy + 1.95, 0.085, 0.09); } // cowboy a cavallo
    { const cx = 2.0, cy = HS + 0.3, cc = '#7a8a78'; B('matte', cc, cx - 0.12, cx + 0.12, cy, cy + 1.5, 0.085, 0.09); B('matte', cc, cx - 0.5, cx - 0.38, cy + 0.6, cy + 1.2, 0.085, 0.09); B('matte', cc, cx - 0.5, cx - 0.12, cy + 0.6, cy + 0.7, 0.085, 0.09); B('matte', cc, cx + 0.38, cx + 0.5, cy + 0.8, cy + 1.35, 0.085, 0.09); B('matte', cc, cx + 0.12, cx + 0.5, cy + 0.8, cy + 0.9, 0.085, 0.09); } // cactus
    for (let x = 4.0; x < L - 4; x += 0.7) B('matte', '#c0b8a8', x, x + 0.5, HS + 0.25, HS + 0.32 + ((x * 3.1) % 1) * 0.4, 0.085, 0.09); // collinette del deserto sbiadite
    { const px = 1.2; B('matte', '#4a3020', px - 0.06, px + 0.06, HS, HS + 2.2, 0.3, 0.42); B('matte', '#4a3020', px - 0.06, px + 1.6, HS + 2.15, HS + 2.25, 0.3, 0.42);
      B('matte', '#6a4428', px + 0.15, px + 1.5, HS + 1.35, HS + 1.95, 0.32, 0.4); B('matte', '#c8a060', px + 0.3, px + 1.35, HS + 1.55, HS + 1.75, 0.4, 0.41); for (const x of [px + 0.3, px + 1.35]) B('metal', '#2a2a28', x - 0.01, x + 0.01, HS + 1.95, HS + 2.15, 0.35, 0.37); } // insegna di legno appesa
    for (const m of [1.0, L - 1.0]) { B('metal', '#3a3a38', m - 0.03, m + 0.03, HS + 2.85, HS + 3.3, -0.05, 0.05); B('metal', '#d8d8d4', m - 0.2, m + 0.2, HS + 3.2, HS + 3.45, 0.0, 0.3); } // fari
  });
  for (const k of [1, 2]) fac(kit, RS, k, (t, L) => { for (let m = 0.05; m < L; m += 0.2) kit.box('matte', shade(WO, 0.85 + 0.3 * ((m * 3.7) % 1)), m, m + 0.17, 0.0, HS, 0.0, 0.03); });
  // telaio alto dell'insegna sull'angolo fra casa e locale
  { const [x, y] = FS.p(13.25, -0.6); I(kit); for (const dx of [-0.55, 0.55]) kit.box('metal', '#e2e2de', x + dx - 0.05, x + dx + 0.05, 0, 6.6, -y - 0.05, -y + 0.05);
    for (const yy of [3.6, 4.6, 5.6, 6.55]) kit.box('metal', '#e2e2de', x - 0.6, x + 0.6, yy - 0.04, yy + 0.04, -y - 0.04, -y + 0.04); for (let xx = -0.45; xx <= 0.46; xx += 0.15) kit.box('metal', '#7a3a2a', x + xx - 0.012, x + xx + 0.012, 3.6, 4.6, -y - 0.02, -y + 0.02); }
  // ---- capannone dietro: lamiera grigia, tetto a due falde con le strisce dei lucernari
  { const RC = FS.R(7.6, 27.0, 11.5, 27.4), HC = 5.2; extrude(kit, RC, 0, HC, 'metal', '#a8aaa8');
    for (const k of [0, 1, 2, 3]) fac(kit, RC, k, (t, L) => { for (let m = 0.2; m < L; m += 0.25) kit.box('metal', '#9a9c9a', m, m + 0.05, 0.2, HC - 0.1, 0, 0.03); });
    const R2 = roof(kit, RC, HC, { gable: true, eave: 0.3, pitch: 0.18, col: '#8e9290', fascia: '#7a7e7c', wall: '#a8aaa8', gutter: '#8a8e8c' });
    kit.base = FS.M; const vm = (11.5 + 27.4) / 2, yAt = (d) => R2.e + (7.95 + 0.3 - d) * 0.18; for (let u = 9.2; u < 26.0; u += 2.6) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(1.2, 0.04, 1.8); g.rotateX(-sg * Math.atan(0.18)); geo(kit, 'glass', g, '#c8d0d4', u, yAt(4.0) + 0.06, -(vm + sg * 4.0)); } I(kit); } // lucernari sulle due falde
  done(bd, R.top + 0.8, H);
}

export const RO_CUSTOM = {
  [RO_IDS.GRIGIA]: grigia, [RO_IDS.GARAGE]: garageGrigio, [RO_IDS.BIANCA3]: bianca3, [RO_IDS.OFFICINA]: officina, [RO_IDS.CREMA]: crema,
  [RO_IDS.LOGGIA]: loggia, [RO_IDS.BIFA_N]: bifaN, [RO_IDS.BIFA_S]: bifaS, [RO_IDS.MATTONI]: mattoni, [RO_IDS.GIALLA]: gialla,
  [RO_IDS.NUOVA]: nuova, [RO_IDS.NUOVA_E]: nuovaEst, [RO_IDS.ULIVI]: ulivi, [RO_IDS.CAPANNO]: capanno, [RO_IDS.CABINA]: cabina, [RO_IDS.CABINETTA]: cabinetta,
  [RO_IDS.SHED]: shed, [RO_IDS.BASSO1]: basso('#4a3e36', 3.0, false), [RO_IDS.BASSO2]: basso('#3e3a36', 2.9, true),
  [RO_IDS.PADIGLIONE]: padiglione, [RO_IDS.PADIGLIONE_E]: padiglione, [RO_IDS.ANNESSO_PAN]: annessoPan,
  [RO_IDS.ANNESSO_BEIGE]: annessoBeige, [RO_IDS.FORNACI]: fornaci, [RO_IDS.FORNACI_B]: sotto, [RO_IDS.FORNACI_C]: sotto,
  [RO_IDS.KEBAB]: kebab, [RO_IDS.KEBAB_RETRO]: kebabRetro,
  [RO_IDS.PANIFICIO]: panificio, [RO_IDS.CASA_VERDE]: casaVerde, [RO_IDS.VILLA]: villa, [RO_IDS.VILLA_IN]: villaSotto,
  [RO_IDS.CASA_SUD]: casaSud, [RO_IDS.CASA_SUD_ALA]: casaSudAla, [RO_IDS.FRONTE_STAZ]: fronteStazione,
  ...OS_CUSTOM, // a ovest della stazione (ovestaz.js)
  ...FB_CUSTOM, // di fronte, attorno a via Martiri delle Foibe (foibe.js)
  ...VE_CUSTOM, // via Risorgimento e via Angelo Velo fino alla fornace (velo.js)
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
  ovestStazLot(o); // a ovest della stazione (ovestaz.js)
  foibeLot(o); // lato nord fra l'azienda a lame e il condominio grande, via Martiri delle Foibe in trincea (foibe.js)
  veloLot(o); // via Risorgimento e via Angelo Velo fino alla fornace (velo.js)
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: zoneY(x, y) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: zoneY(x, y) });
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
  // ---- lato sud fra il corpo basso e la stradina della stazione: tutto 2 m sotto via Roma (foto r12-r17 2025-04).
  // Muri di sostegno in cemento con l'edera, la ringhiera zincata a tubi sul ciglio del marciapiede, il prato incolto
  // del giardino a ovest con arbusti, alberi e fotinie, le scale che scendono dal terrazzino e dal fianco della casa
  { const P = FKB.p, a = FKB.ang, at = (u, v, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(a + rot).setPosition(P(u, v)[0], h, -P(u, v)[1]);
    const GZ = '#a8aeb2';
    const wallZ = (u0, v0, u1, v1, ivy = true) => { const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0); kit.box('matte', '#b2ada2', 0, L, ZY - 0.05, 0.08, -0.13, 0.13);
      for (let x = 0.3; x < L - 0.4; x += 0.9 + ((x * 3.7) % 1) * 1.2) kit.box('matte', '#9a958a', x, x + 0.08 + ((x * 5.3) % 1) * 0.12, ZY + 0.2, -0.1, -0.135, 0.135); // colature
      if (ivy) for (let x = 0.2; x < L - 0.6; x += 2.2 + ((x * 1.7) % 1) * 2.0) { const w = 1.0 + ((x * 2.3) % 1) * 1.8; hedgeBox(kit, x, Math.min(L, x + w), ZY + 0.05, ZY + 1.2 + ((x * 4.1) % 1) * 0.8, 0.13, 0.4, 'ivy', { ends: [true, true] }); hedgeBox(kit, x, Math.min(L, x + w), ZY + 0.05, ZY + 1.2 + ((x * 4.1) % 1) * 0.8, -0.4, -0.13, 'ivy', { ends: [true, true] }); }
      I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.15, an), 1.1); };
    const pipeRail = (u0, v0, u1, v1, y = 0.08, h = 1.05) => { const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0); const n = Math.max(1, Math.round(L / 1.8));
      for (let k = 0; k <= n; k++) { const x = L * k / n; kit.box('metal', GZ, x - 0.025, x + 0.025, y, y + h, -0.025, 0.025); }
      for (const yy of [y + h * 0.5, y + h]) { const g = new THREE.CylinderGeometry(0.024, 0.024, L, 8); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, GZ, L / 2, yy, 0); }
      I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.08, an), y + h); };
    // muri sul ciglio (con la ringhiera), ai lati e sul fondo verso la ferrovia
    wallZ(-109.5, 8.63, -88.6, 8.63); pipeRail(-109.3, 8.63, -89.7, 8.63); wallZ(-76.0, 8.63, -60.0, 8.63); pipeRail(-75.9, 8.63, -60.2, 8.63);
    wallZ(-88.73, 8.6, -88.73, 6.35, false); wallZ(-75.87, 8.6, -75.87, 6.35, false);
    wallZ(-109.63, -15.0, -109.63, 8.6); wallZ(-59.87, -15.0, -59.87, 8.6); wallZ(-109.5, -15.13, -60.0, -15.13);
    ground([P(-109.5, 8.75), P(-60.0, 8.75), P(-60.0, 9.55), P(-109.5, 9.55)], 'concrete', 0.05); // ciglio fra il muro e il marciapiede
    ground([P(-109.4, -14.9), P(-60.1, -14.9), P(-60.1, 8.4), P(-75.9, 8.4), P(-75.9, 6.3), P(-88.7, 6.3), P(-88.7, 8.4), P(-109.4, 8.4)], 'meadow', ZY + 0.04);
    ground([P(-76.0, 6.7), P(-68.2, 6.7), P(-68.2, 8.45), P(-76.0, 8.45)], 'concrete', ZY + 0.06); // bocca di lupo davanti all'ala
    ground([P(-68.2, -4.3), P(-60.1, -4.3), P(-60.1, 8.45), P(-68.2, 8.45)], 'concrete', ZY + 0.055); // cortile basso a est dell'ala
    // terrazzino in porfido davanti al corpo principale, i tre vasi di cotto coi bossi a palla
    ground([P(-88.6, 6.35), P(-76.0, 6.35), P(-76.0, 9.55), P(-88.6, 9.55)], 'porfido', 0.055);
    for (const u of [-84.0, -82.3, -80.5]) { kit.base = at(u, 8.6); kit.box('matte', '#b8603e', -0.36, 0.36, 0.05, 0.45, -0.26, 0.26); kit.box('matte', '#a8553a', -0.4, 0.4, 0.4, 0.48, -0.3, 0.3); I(kit);
      const [x, y] = P(u, 8.6); addTree('bush', x, -y, 1.05, { w: 0.75, tint: leafTint('#4e7a30', 0.62), y: 0.42 }); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.3, a), 1.2); }
    // scala dal terrazzino giù nella bocca di lupo dell'ala, col corrimano nero
    { kit.base = at(-76.0, 7.05); const n = 12, run = 0.24, rise = -ZY / n; for (let k = 0; k < n; k++) kit.box('matte', '#b8b4aa', k * run, (k + 1) * run, ZY, -k * rise + 0.02, -1.0, 0);
      tube(kit, [0, 0.95, -1.0], [n * run, ZY + 0.95, -1.0], 0.022, '#262626'); for (let k = 0; k <= n; k += 4) tube(kit, [k * run, -k * rise, -1.0], [k * run, -k * rise + 0.95, -1.0], 0.016, '#262626'); I(kit); }
    // scala sul fianco ovest della casa, col cancelletto in cima
    { kit.base = at(-89.6, 8.45, -Math.PI / 2); const n = 12, run = 0.26, rise = -ZY / n; for (let k = 0; k < n; k++) kit.box('matte', '#b8b4aa', k * run, (k + 1) * run, ZY, -k * rise + 0.02, -0.45, 0.45);
      tube(kit, [0, 1.0, 0.5], [n * run, ZY + 1.0, 0.5], 0.022, GZ); for (let k = 0; k <= n; k += 4) tube(kit, [k * run, -k * rise, 0.5], [k * run, -k * rise + 1.0, 0.5], 0.02, GZ); I(kit);
      gate(kit, col, P(-90.05, 8.55), P(-89.15, 8.55), 'bars', { h: 1.0, col: '#7a7e80', y: 0.08 }); }
    // giardino: arbusti, alberi, l'acero rosso, l'edera sugli alberi, le fotinie, il vaso rosso sul ciglio, la cabina bianca
    for (let k = 0; k < 18; k++) { const u = -107 + r() * 16.5, v = -13 + r() * 20.5; bush(...P(u, v), 1.2 + r() * 1.8, 0.7 + r() * 0.4, ['#4f7a34', '#5a8a3a', '#7a2a2a', '#6a9a40', '#3e6a2e'][Math.floor(r() * 5)]); }
    for (const [u, v, h, sp, c] of [[-92.0, -8.0, 9, 'broad', '#4f7a34'], [-100.0, -11.0, 10, 'broad', '#3f6a2c'], [-106.0, -6.0, 7, 'pine', '#2a4a24'], [-97.5, 1.0, 5.5, 'broad', '#c0602a'], [-104.0, 3.5, 8, 'pine', '#24401e'], [-64.0, -10.0, 9, 'broad', '#4a7a34'], [-66.0, -1.0, 6, 'broad', '#5a8a3a']]) tree(sp, ...P(u, v), h, sp === 'pine' ? 0.45 : 1.0, c, 0.56, 0.3);
    for (const [u, v] of [[-95.0, 6.6], [-101.5, 6.2]]) bush(...P(u, v), 1.6, 0.8, '#b03a2a', 0.5); // fotinie rosse sotto la ringhiera
    { const g2 = new THREE.CylinderGeometry(0.42, 0.3, 0.7, 14); geo(kit, 'matte', g2, '#c8302a', -497.5, 0.35, 156.2); I(kit); bush(-497.5, -156.2, 0.6, 0.5, '#5a8a3a'); } // vaso rosso sul ciglio
    { const R = frame([-504.6, -163.2], angOf([-470, -148.6], [-505.4, -157.0])); kit.base = R.M; kit.box('plaster', '#eeede8', -1.2, 1.2, 0, 2.2, -1.0, 1.0); kit.box('matte', '#d8d6d0', -1.35, 1.35, 2.2, 2.32, -1.15, 1.15); kit.box('metal', '#5a3a2a', -0.45, 0.45, 0.05, 2.0, 1.0, 1.04); I(kit); col.addPolygon(boxPolyRot(-504.6, 163.2, 1.2, 1.0, angOf([-470, -148.6], [-505.4, -157.0])), 2.3); } // cabina elettrica bianca con la porta marrone (resta a quota strada)
  }
  // ---- intorno alla stazione (foto r17-r20 2025-04): il palo coperto d'edera dietro la cabina, la siepe e gli alberelli fra la
  // stradina e il fabbricato, l'albero grande a ovest del piazzale, la steccata di legno sul fondo, i pioppi oltre i binari
  { const P = FKB.p, a = FKB.ang;
    { const [x, y] = P(-114.6, 4.0); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', '#5a4636', -0.12, 0.12, 0, 6.8, -0.12, 0.12); hedgeBox(kit, -0.45, 0.45, 0.2, 6.6, -0.45, 0.45, 'ivy', { ends: [true, true] }); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.45, 0.45, 0), 3); }
    { const [x, y] = P(-121.0, 0.4); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); hedgeBox(kit, -12.0, 0, 0, 1.3, -0.45, 0.45, 'laurel', { ends: [true, true] }); I(kit); const [x1, y1] = P(-133.0, 0.4); col.addPolygon(boxPolyRot((x + x1) / 2, -(y + y1) / 2, 6.0, 0.45, a), 1.3); }
    for (const [u, v, h, c] of [[-124.5, -4.5, 6.5, '#4a7a34'], [-129.5, -6.5, 5.5, '#3e6a2c'], [-117.5, -2.0, 4.5, '#5a8a3a']]) tree('broad', ...P(u, v), h, 1.0, c, 0.58, 0.25);
    for (const [u, v, h, c] of [[-118.5, 1.5, 1.5, '#b03a2a'], [-120.0, -6.5, 1.8, '#4f7a34'], [-132.0, -12.0, 1.6, '#5a8a3a']]) bush(...P(u, v), h, 0.9, c, 0.56);
    tree('broad', ...P(-168.0, -17.5), 14, 1.5, '#3f6a2c', 0.55, 0.4); // albero grande a ovest del piazzale
    { const [x0, y0] = P(-156.0, -16.6), [x1, y1] = P(-196.0, -16.6), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0); kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0);
      for (let x = 0.05; x < L; x += 0.14) kit.box('matte', shade('#6e4a30', 0.9 + 0.2 * ((x * 7.3) % 1)), x - 0.05, x + 0.05, 0.05, 1.3, -0.012, 0.012); for (const y of [0.3, 1.0]) kit.box('matte', '#5a3c26', 0, L, y - 0.04, y + 0.04, -0.04, -0.012);
      for (let x = 0; x <= L; x += 2.5) kit.box('matte', '#4a3220', x - 0.05, x + 0.05, 0, 1.35, -0.08, -0.012); I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.06, an), 1.3); } // steccata sul fondo del piazzale
    for (let k = 0; k < 7; k++) tree('aspen', ...P(-162 - k * 5.2, -46.5 - (k % 2) * 1.5), 17 + (k % 3), 0.45, '#3e6a2c', 0.55, 0.3); // pioppi oltre i binari
  }
  // ---- vecchio passaggio a livello di via dell'Unità d'Italia: sopra la galleria del sottopasso la strada è chiusa prima dei
  // binari da una recinzione di stecche in cemento su muretto, coi pilastrini, e una siepe scura dietro (foto dell'utente)
  { const A = [-389.5, -255.9], B = [-506.5, -22.2], L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L;
    const CP = (sv, o) => [A[0] + tx * sv + ty * o, A[1] + ty * sv - tx * o]; // o > 0 a destra (est)
    const palisade = (sv, o0, o1, back) => { // back: lato della siepe (+1 verso nord, -1 verso sud)
      const [x0, y0] = CP(sv, o0), [x1, y1] = CP(sv, o1), Lf = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0), C = '#a9a69e';
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0);
      kit.box('matte', '#a4a198', 0, Lf, 0, 0.45, -0.13, 0.13); kit.box('matte', '#b4b1a8', -0.02, Lf + 0.02, 0.45, 0.5, -0.15, 0.15);
      for (let x = 0.03; x < Lf - 0.05; x += 0.2 + ((x * 3.3) % 1) * 0.01) kit.box('matte', '#8e8b84', x, x + 0.06 + ((x * 7.1) % 1) * 0.1, 0.05, 0.42, -0.135, -0.13); // colature sul muretto
      const n = Math.max(1, Math.round(Lf / 1.9));
      for (let k = 0; k <= n; k++) { const x = Lf * k / n; kit.box('matte', C, x - 0.08, x + 0.08, 0.45, 1.75, -0.08, 0.08); kit.box('matte', shade(C, 0.92), x - 0.1, x + 0.1, 1.75, 1.82, -0.1, 0.1); }
      const pk = Lf / n; for (let x = 0.15; x < Lf - 0.1; x += 0.14) { if (Math.abs(x - Math.round(x / pk) * pk) < 0.13) continue; kit.box('matte', C, x - 0.035, x + 0.035, 0.5, 1.58, -0.025, 0.025);
        const g = new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, C, x, 1.58, 0); } // stecche con la testa tonda
      for (const y of [0.72, 1.38]) kit.box('matte', shade(C, 0.95), 0, Lf, y - 0.04, y + 0.04, -0.06, -0.025);
      hedgeBox(kit, -0.3, Lf + 0.3, 0, 2.7, back * 0.25, back * 1.3, 'leyland', { ends: [true, true] }); I(kit);
      col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, Lf / 2 + 0.3, 0.2, an), 1.8, null, [-0.5, 30]); }; // blocca solo in superficie: sotto, in galleria, si passa
    palisade(105.5, -5.6, 7.6, 1); palisade(93.0, -5.6, 7.6, -1); } // la siepe sta sempre dalla parte dei binari
  // ---- di fronte alla stazione (foto r16-r19 2025-04, ortofoto): piazzale in autobloccanti rossi, staccionata di tronchi, cartelli,
  // bidoni sull'angolo di via Pio X; il giardino alberato fino alla casetta del latte; le baracche nel bosco dietro
  { const RP = [[-467.0, -142.9], [-507.7, -152.2], [-525.6, -154.7], [-544.4, -155.8]]; // asse di via Roma
    const edge = (x, off = 3.75) => { const i = Math.max(1, Math.min(RP.length - 1, RP.findIndex((p) => p[0] < x) === -1 ? RP.length - 1 : Math.max(1, RP.findIndex((p) => p[0] < x)))); // ciglio nord (prolungato oltre i capi)
      const [a, b] = [RP[i - 1], RP[i]], t = (x - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * t, L = Math.hypot(b[0] - a[0], b[1] - a[1]); return y + off * L / Math.abs(b[0] - a[0]); };
    const E = (x, d = 0) => [x, edge(x) + d], ang = (x0, x1) => Math.atan2(edge(x1) - edge(x0), x1 - x0);
    // piazzale rosso davanti a casa e locale, fino all'angolo di via Pio X
    ground([E(-542.0), E(-515.2), [-515.2, -139.85], [-542.0, -140.45]], 'pavers', 0.05); // a ovest si ferma su via Pio X
    { kit.base = new THREE.Matrix4().makeRotationY(ang(-542, -515.2)).setPosition(-542.0, 0, -edge(-542.0)); const L = Math.hypot(26.8, edge(-515.2) - edge(-542)); kit.box('matte', '#a8a49a', 0, L, 0, 0.12, -0.15, 0.0); I(kit); } // cordolo
    // staccionata di tronchi davanti al locale (col varco a ovest) e lungo il giardino, coi correnti in parte caduti
    const logs = (x0, x1, d, broken = false) => { const [ax, ay] = E(x0, d), [bx, by] = E(x1, d), L = Math.hypot(bx - ax, by - ay), an = Math.atan2(by - ay, bx - ax);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(ax, 0, -ay); const n = Math.max(1, Math.round(L / 2.3));
      for (let k = 0; k <= n; k++) { const x = L * k / n, g = new THREE.CylinderGeometry(0.08, 0.09, 1.05, 7); geo(kit, 'matte', g, '#5e4a36', x, 0.52, 0); }
      for (let k = 0; k < n; k++) for (const y of [0.45, 0.9]) { if (broken && (k * 3 + y * 10) % 4 === 1) continue; const g = new THREE.CylinderGeometry(0.055, 0.055, L / n, 6); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, '#6a5440', L * (k + 0.5) / n, y, 0.06); }
      I(kit); col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.1, an), 1.0); };
    logs(-524.6, -515.3, 0.35); logs(-515.3, -500.0, 0.4, true);
    { kit.base = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-515.3, 0, -(edge(-515.3) + 0.35)); const L = -139.9 - edge(-515.3) - 0.35; for (let x = 0; x <= L + 0.01; x += L / 3) { const g = new THREE.CylinderGeometry(0.08, 0.09, 1.05, 7); geo(kit, 'matte', g, '#5e4a36', x, 0.52, 0); } // x locale = verso nord, dal ciglio al locale
      for (const y of [0.45, 0.9]) { const g = new THREE.CylinderGeometry(0.055, 0.055, L, 6); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, '#6a5440', L / 2, y, 0.06); } I(kit);
      col.addPolygon(boxPolyRot(-515.3, -(edge(-515.3) + 0.35 + L / 2), 0.1, L / 2, 0), 1.0); } // ritorno verso il locale
    // cartelli: attraversamento pedonale davanti al locale, divieto sull'angolo di via Pio X; i bidoni e la fioriera
    { const [x, y] = E(-521.0, 0.45); I(kit); kit.box('metal', '#9a9ea2', x - 0.04, x + 0.04, 0, 2.9, -y - 0.04, -y + 0.04); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', '#1d5bb5', -0.3, 0.3, 2.3, 2.9, 0.04, 0.07); { const tr = new THREE.ShapeGeometry(new THREE.Shape([[-0.24, 2.36], [0.24, 2.36], [0, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)))); tr.translate(0, 0, 0.072); kit.add('matte', tr, '#f4f4f0'); }
      kit.box('matte', '#1a1a1a', -0.03, 0.03, 2.42, 2.6, 0.074, 0.078); kit.box('matte', '#1a1a1a', -0.035, 0.035, 2.62, 2.68, 0.074, 0.078); for (let k = 0; k < 4; k++) kit.box('matte', '#1a1a1a', -0.2 + k * 0.1, -0.15 + k * 0.1, 2.37, 2.4, 0.074, 0.078); /* pedone sulle strisce */ I(kit); col.addPolygon(boxPolyRot(x, -y, 0.08, 0.08, 0), 3); }
    { const [x, y] = E(-541.5, 1.0); I(kit); kit.box('metal', '#9a9ea2', x - 0.04, x + 0.04, 0, 2.6, -y - 0.04, -y + 0.04); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); const g = new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20); g.rotateX(Math.PI / 2); g.translate(0, 2.25, 0.06); kit.add('matte', g, '#c8201e'); const g2 = new THREE.CylinderGeometry(0.24, 0.24, 0.035, 20); g2.rotateX(Math.PI / 2); g2.translate(0, 2.25, 0.07); kit.add('matte', g2, '#f4f4f0'); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.08, 0.08, 0), 3); }
    for (const [x, y, c, h] of [[-541.4, -143.6, '#5a5e60', 1.05], [-541.4, -144.5, '#e8c020', 0.9]]) { kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', c, -0.3, 0.3, 0.0, h, -0.3, 0.3); kit.box('matte', shade(c, 0.85), -0.33, 0.33, h, h + 0.06, -0.33, 0.33); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.33, 0.33, 0), 1.1); }
    { kit.base = new THREE.Matrix4().setPosition(-541.2, 0, 141.2); kit.box('matte', '#c8c4b8', -0.5, 0.5, 0.05, 0.5, -0.3, 0.3); I(kit); bush(-541.2, -141.2, 0.7, 0.8, '#5a8a3a', 0.6); col.addPolygon(boxPolyRot(-541.2, 141.2, 0.5, 0.3, 0), 0.6); }
    // giardino alberato: guardrail curvo col palo giallo della fermata, muretto con la rete verde e le fotinie, prato, macchia, pioppi
    ground([E(-515.0, 0.6), E(-466.6, 0.6), [-467.4, -136.0], [-484.4, -100.0], [-515.0, -100.0]], 'meadow', 0.04); // a est si ferma sulla stradina che sale a nord
    { const x0 = -500.0, x1 = -489.0, [ax, ay] = E(x0, 0.45), [bx, by] = E(x1, 0.45), L = Math.hypot(bx - ax, by - ay), an = Math.atan2(by - ay, bx - ax);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(ax, 0, -ay); for (let x = 0; x <= L; x += 2.0) kit.box('metal', '#9a9ea0', x - 0.05, x + 0.05, 0, 0.75, 0.0, 0.1);
      for (const y of [0.42, 0.62]) { kit.box('metal', '#b8bcbe', 0, L, y - 0.08, y + 0.08, -0.06, -0.01); kit.box('metal', '#9a9ea0', 0, L, y - 0.02, y + 0.02, -0.08, -0.06); }
      for (const [x, sg] of [[0, -1], [L, 1]]) { const g = new THREE.CylinderGeometry(0.35, 0.35, 0.32, 10, 1, true, sg > 0 ? 0 : Math.PI, Math.PI / 2); g.translate(x, 0.52, 0.3); kit.add('metal', g, '#b8bcbe'); } I(kit); // terminali curvi
      col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.1, an), 0.8); }
    { const [x, y] = E(-497.2, 0.9); I(kit); kit.box('metal', '#9a9ea2', x - 0.03, x + 0.03, 0, 2.4, -y - 0.03, -y + 0.03); kit.box('matte', '#f0c020', x - 0.12, x + 0.12, 1.9, 2.35, -y + 0.03, -y + 0.06); }
    { const [ax, ay] = E(-488.6, 0.8), [bx, by] = E(-466.8, 0.8), L = Math.hypot(bx - ax, by - ay), an = Math.atan2(by - ay, bx - ax);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(ax, 0, -ay); kit.box('matte', '#b4b0a6', 0, L, 0, 0.55, -0.12, 0.12); for (let x = 0.4; x < L; x += 1.3 + ((x * 3.3) % 1)) kit.box('matte', '#9a968c', x, x + 0.1, 0.1, 0.5, 0.12, 0.125);
      for (let x = 0; x <= L + 0.01; x += 2.5) kit.box('metal', '#7a7e7a', Math.min(x, L) - 0.025, Math.min(x, L) + 0.025, 0.55, 1.6, -0.03, 0.03);
      const g = new THREE.PlaneGeometry(L, 1.0); g.translate(L / 2, 1.05, 0.0); kit.add('glass', g, '#1e3a28'); // rete verde ombreggiante
      hedgeBox(kit, 0.2, L - 0.2, 0.55, 2.0, -1.0, -0.2, 'photinia', { ends: [true, true] }); /* le punte rosse spuntano sopra la rete */ I(kit); col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.5, an), 1.6); }
    for (const [x, y, h, w, c] of [[-513.0, -146.5, 3.2, 0.9, '#4f7a34'], [-510.5, -144.5, 4.0, 0.9, '#5a8a3a'], [-507.5, -146.0, 2.8, 0.8, '#6a9a40'], [-504.0, -144.8, 3.6, 0.9, '#4a7a30'], [-501.0, -146.2, 2.5, 0.8, '#5a8a3a'], [-497.5, -144.2, 3.0, 0.8, '#4f7a34'], [-494.0, -143.6, 2.6, 0.8, '#6a9a40'], [-491.0, -142.4, 3.2, 0.9, '#4a7a30']]) bush(x, y, h, w, c, 0.58);
    for (const [x, y, h, sp, c] of [[-509.0, -138.0, 10, 'broad', '#3e6a2c'], [-503.5, -132.0, 12, 'broad', '#355e28'], [-511.5, -126.0, 11, 'broad', '#3f6a2c'], [-498.0, -139.0, 9, 'aspen', '#6a9a40'], [-493.0, -136.0, 8, 'broad', '#5a8a3a'],
      [-486.9, -130.0, 6.5, 'broad', '#9a2a24'], [-482.0, -120.0, 12, 'pine', '#2a4a24'], [-483.0, -112.0, 13, 'pine', '#24401e'], [-488.0, -106.0, 12, 'pine', '#2a4a24'], [-492.0, -112.0, 10, 'broad', '#3e6a2c'], [-500.0, -104.0, 11, 'broad', '#355e28']]) tree(sp, x, y, h, sp === 'pine' ? 0.45 : sp === 'aspen' ? 0.55 : 1.1, c, 0.56, 0.3);
    for (const [x, y] of [[-468.6, -112.0], [-471.2, -106.0], [-474.0, -100.8]]) tree('aspen', x, y, 17 + ((x * 7) % 2), 0.42, '#3e6a2c', 0.55, 0.3); // la fila di pioppi lungo il ciglio della trincea
    { const P1 = [-498.75, -90.0], P2 = [-485.0, -127.5], dx = P2[0] - P1[0], dy = P2[1] - P1[1], L = Math.hypot(dx, dy), nx = -dy / L * 2.0, ny = dx / L * 2.0;
      ground([[P1[0] - nx, P1[1] - ny], [P1[0] + nx, P1[1] + ny], [P2[0] + nx, P2[1] + ny], [P2[0] - nx, P2[1] - ny]], 'dirt', 0.05); } // striscia di terra battuta
    // insegna alta su due pali nel giardino, dietro la staccionata
    { const [x, y] = E(-506.0, 4.0); I(kit); for (const dx of [-0.9, 0.9]) kit.box('matte', '#3a2e24', x + dx - 0.1, x + dx + 0.1, 0, 7.2, -y - 0.1, -y + 0.1); kit.box('matte', '#1e3a2a', x - 1.1, x + 1.1, 5.2, 7.0, -y - 0.12, -y - 0.04); kit.box('matte', '#c8a050', x - 0.9, x + 0.9, 5.7, 6.4, -y - 0.04, -y - 0.03); col.addPolygon(boxPolyRot(x, -y, 1.0, 0.12, 0), 3); }
    // baracche nel bosco dietro (solo dall'ortofoto): una col tetto bianco piano, una col tetto a capanna marrone
    { const sh = (x, y, w, d, h, c, gableRoof) => { kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', c, -w / 2, w / 2, 0, h, -d / 2, d / 2); kit.box('matte', '#3a2a20', -0.4, 0.4, 0, 1.9, d / 2, d / 2 + 0.03);
        if (gableRoof) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(w + 0.4, 0.05, d / 2 + 0.3); g.rotateX(sg * 0.5); g.translate(0, h + 0.38, sg * (d / 4 + 0.08)); kit.add('roof', g, '#7a4a32'); }
        else kit.box('matte', '#e8e8e4', -w / 2 - 0.2, w / 2 + 0.2, h, h + 0.12, -d / 2 - 0.2, d / 2 + 0.2);
        I(kit); col.addPolygon(boxPolyRot(x, -y, w / 2, d / 2, 0), h); };
      sh(-537.5, -90.0, 4.0, 3.0, 2.5, '#c8c0ae', false); sh(-527.5, -82.0, 5.0, 4.0, 2.6, '#8a6a4a', true);
      for (const [x, y, h] of [[-531.0, -95.0, 10], [-522.0, -90.0, 12], [-541.0, -84.0, 9], [-518.0, -98.0, 11]]) tree('broad', x, y, h, 1.1, '#3e6a2c', 0.55, 0.3); }
  }
  // fornaci: piazzale in cemento davanti alle campate (ortofoto) e i due alberi sul lato est
  col.addPolygon(FORNACI_POLY.map(([x, y]) => [x, -y]), 5.6); // l'intero capannone (la mappa ne ha solo tre pezzi)
  ground([FK.p(-1.0, -6.0), FK.p(K_W + 1.0, -6.0), FK.p(K_W + 1.0, -0.2), FK.p(-1.0, -0.2)], 'gravel', 0.04);
  for (const [u, v] of [[K_W + 4.0, 10.0], [K_W + 5.0, 26.0]]) tree('broad', ...FK.p(u, v), 11, 1.2, '#3f6a2c', 0.52, 0.3);
  // ------------------------------------------------ via Roma: palazzo del kebab (foto r5-r9)
  { const P = FKB.p, a = FKB.ang;
    // marciapiede davanti al palazzo e cortile in cemento a ovest, dietro il cancello arancione a due ante (foto r7)
    ground([P(4.8, 7.12), P(11.65, 7.12), P(11.65, 9.8), P(4.8, 9.8)], 'concrete', 0.035); ground([P(-5.0, 8.02), P(4.8, 8.02), P(4.8, 9.8), P(-5.0, 9.8)], 'concrete', 0.035);
    ground([P(-4.9, -3.7), P(-0.05, -3.7), P(-0.05, 8.02), P(-4.9, 8.02)], 'concrete', 0.04);
    gate(kit, col, P(-0.1, 6.0), P(-4.6, 6.0), 'bars', { h: 1.25, col: '#c0662a', y: 0.06, leaves: 2 }); // arretrato di due metri sul fronte (foto r7)
    pier(kit, col, ...P(-4.85, 6.0), a, { w: 0.4, h: 1.5, col: '#bdb9ae', mat: 'matte', box: false });
    // il tavolo da pic-nic davanti alla vetrina del kebab
    { const [x, y] = P(8.4, 8.9), c = '#4a3a2e'; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
      kit.box('matte', c, -0.9, 0.9, 0.72, 0.77, -0.38, 0.38); for (const sz of [-1, 1]) kit.box('matte', c, -0.9, 0.9, 0.42, 0.46, sz * 0.62 - 0.13, sz * 0.62 + 0.13);
      for (const sx of [-0.7, 0.7]) { for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(0.06, 0.82, 0.07); g.rotateX(sz * 0.62); geo(kit, 'matte', g, c, sx, 0.37, sz * 0.31); } kit.box('matte', c, sx - 0.03, sx + 0.03, 0.36, 0.42, -0.78, 0.78); }
      I(kit); col.addPolygon(boxPolyRot(x, -y, 0.9, 0.78, a), 0.8); }
    { const [x, y] = P(10.8, 8.0); col.addPolygon(boxPolyRot(x, -y, 0.07, 0.07, 0), 3); } // palo dell'insegna a bandiera
  }
  // ------------------------------------------------ via Roma a est del kebab: lotto in ghiaia, villetta beige, casa in mattoni (foto r2-r6)
  // u lungo via Roma verso est, v verso la strada; il marciapiede del gioco finisce a v 9.6, i muretti stanno lì dietro
  { const P = FKB.p, a = FKB.ang, YF = 8.95;
    const lath = (u0, v0, u1, v1, h = 1.6, c = '#6a4a32') => { // steccato di listelli di legno marroni sul retro
      const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0);
      for (let x = 0.05; x < L - 0.03; x += 0.12) kit.box('matte', shade(c, 0.9 + 0.2 * ((x * 7.3) % 1)), x - 0.045, x + 0.045, 0.05, h - 0.06 * ((x * 3.1) % 1), -0.012, 0.012);
      for (const y of [0.3, h - 0.3]) kit.box('matte', shade(c, 0.8), 0, L, y - 0.04, y + 0.04, -0.04, -0.012);
      for (let x = 0; x <= L + 0.01; x += 2.4) kit.box('matte', shade(c, 0.7), Math.min(x, L) - 0.04, Math.min(x, L) + 0.04, 0, h, -0.08, -0.012);
      I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.06, an), h); };
    lath(11.7, -9.2, 43.2, -9.2); // dal kebab alla casa in mattoni (foto r4, r5, r6)
    ground([P(11.65, YF), P(43.3, YF), P(43.3, 9.75), P(11.65, 9.75)], 'whiteGravel', 0.05); // striscia di ghiaia fra il marciapiede e i muretti
    for (const [u, v, h] of [[13.5, -13.5, 7.5], [34.0, -13.0, 6.5]]) tree('broad', ...P(u, v), h, 1.0, '#3f6a2c', 0.55, 0.3); // i due alberi subito dietro lo steccato (foto r5, r6)
    for (let u = 13; u < 42; u += 3.1) bush(...P(u, -10.0), 1.6, 1.3, '#4e7a32', 0.55);
    // 1. lotto in ghiaia bianca accanto al kebab: muretto bianco e pannelli elettrosaldati sulla strada coi cartelloni di
    // cantiere (senza marchi), rete zincata lungo il fianco del kebab, poi la rete arancione e la striscia di terra smossa
    ground([P(11.65, -9.1), P(24.4, -9.1), P(24.4, YF - 0.1), P(11.65, YF - 0.1)], 'whiteGravel', 0.04);
    ground([P(13.5, -8.6), P(15.4, -8.6), P(14.4, 2.6), P(13.1, 2.6)], 'dirt', 0.045);
    fence(kit, col, [P(11.7, YF), P(24.4, YF)], 'mesh3d', { h: 1.0, col: '#b4b8b8', kerb: { h: 0.55, col: '#e6e4de', w: 0.3 } });
    for (const [u, w, c] of [[22.6, 1.9, '#2a5aa8'], [20.6, 1.25, '#f2f2ee'], [19.0, 1.2, '#24302c'], [17.5, 0.9, '#f2f2ee']]) { // cartelloni appesi alla rete
      const [x, y] = P(u, YF + 0.06); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
      kit.box('matte', c, -w / 2, w / 2, 0.68, 1.42, 0, 0.02); kit.box('matte', c === '#2a5aa8' ? '#f2f2ee' : '#c43a2a', -w / 2 + 0.08, -w / 2 + 0.3, 1.18, 1.34, 0.02, 0.025); I(kit); }
    fence(kit, col, [P(12.9, YF - 0.15), P(12.9, 2.6)], 'mesh3d', { h: 1.2, col: '#a9adb0', kerb: { h: 0 } });
    { const [x0, y0] = P(12.9, 2.6), [x1, y1] = P(14.3, -8.6), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0), OR = '#e2702a';
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0);
      for (let x = 0; x <= L + 0.01; x += 1.85) kit.box('metal', '#6a6e72', Math.min(x, L) - 0.02, Math.min(x, L) + 0.02, 0, 1.15, -0.02, 0.02);
      for (let yy = 0.08; yy < 1.05; yy += 0.12) kit.box('matte', OR, 0, L, yy, yy + 0.03, -0.006, 0.006);
      for (let x = 0.06; x < L; x += 0.12) kit.box('matte', OR, x - 0.012, x + 0.012, 0.06, 1.05, -0.006, 0.006);
      I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.05, an), 1.1); }
    // 2. villetta beige nuova: passo carraio a ovest in un recesso fra due muri intonacati beige col cancello scorrevole in
    // fondo e il lampeggiante giallo; davanti il cordolo con la rete elettrosaldata color sabbia; tutto in ghiaia bianca
    const BE = '#d9b48c';
    ground([P(24.4, -9.1), P(43.0, -9.1), P(43.0, YF - 0.1), P(24.4, YF - 0.1)], 'whiteGravel', 0.04);
    wall([P(24.55, YF), P(24.55, 6.9)], 1.35, BE, 0.26, { dirty: false, cap: '#cfa97f' }); wall([P(28.55, YF), P(28.55, 6.9)], 1.35, BE, 0.26, { dirty: false, cap: '#cfa97f' });
    wall([P(24.3, YF), P(24.7, YF)], 1.35, BE, 0.3, { dirty: false, cap: '#cfa97f' });
    { const A = P(24.7, 6.9), B = P(28.4, 6.9); gate(kit, col, A, B, 'sliding', { h: 1.3, col: '#cdb898', y: 0.04 }); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, 1.85, 0.08, a), 1.3); }
    { const [x, y] = P(28.55, YF - 0.1); I(kit); kit.box('matte', '#e6b818', x - 0.08, x + 0.08, 1.37, 1.55, -y - 0.08, -y + 0.08); kit.box('glass', '#f2c830', x - 0.06, x + 0.06, 1.55, 1.62, -y - 0.06, -y + 0.06); } // lampeggiante
    { const [x, y] = P(28.4, 8.4); kit.base = new THREE.Matrix4().makeRotationY(a - Math.PI / 2).setPosition(x, 0, -y); kit.box('metal', '#9aa0a4', -0.22, 0.22, 0.95, 1.25, 0, 0.04); kit.box('dark', '#2a2e30', -0.06, 0.06, 1.0, 1.18, 0.04, 0.05); I(kit); } // citofono e cassette
    fence(kit, col, [P(28.7, YF), P(43.0, YF)], 'mesh3d', { h: 1.0, col: '#c8b48a', kerb: { h: 0.45, col: '#d6d4cc', w: 0.26 } });
    fence(kit, col, [P(43.0, YF - 0.2), P(43.0, -9.0)], 'mesh3d', { h: 1.0, col: '#c8b48a', kerb: { h: 0.3, col: '#d6d4cc' } });
    // 3. casa in mattoni: muretto in cemento con la ringhiera nera a bacchette fra pilastri in cemento col cappello, il pilastro
    // grosso col contatore, il cancelletto davanti alla porta ad arco, il cancello scorrevole nero del passo carraio a ovest;
    // dentro il prato, le palme nane e l'agave
    const CM = '#cfcdc6', BK = '#262626', pz = (u, w = 0.42, h = 1.45) => pier(kit, col, ...P(u, YF), a, { w, h, col: CM, mat: 'matte', box: true });
    for (const u of [43.4, 47.4, 57.2, 58.9, 61.7, 64.0]) pz(u); pz(51.6, 0.75, 1.5);
    { const [x, y] = P(51.6, YF + 0.38); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); kit.box('metal', '#9a9ea0', -0.25, 0.25, 0.25, 0.85, 0, 0.02); kit.box('dark', '#3a3e40', 0.15, 0.2, 0.5, 0.6, 0.02, 0.04); I(kit); } // sportello del contatore
    for (const [u0, u1] of [[47.65, 51.2], [52.0, 56.95], [59.15, 61.45], [61.95, 63.75]]) fence(kit, col, [P(u0, YF), P(u1, YF)], 'flatbars', { h: 0.95, col: BK, kerb: { h: 0.45, col: CM, w: 0.26 }, barW: 0.008, step: 0.11, postStep: 99 });
    gate(kit, col, P(43.65, YF), P(47.15, YF), 'bars', { h: 1.35, col: BK, y: 0.04 }); { const A = P(43.65, YF), B = P(47.15, YF); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, 1.75, 0.08, a), 1.35); }
    gate(kit, col, P(57.45, YF), P(58.65, YF), 'bars', { h: 1.2, col: BK, y: 0.05 });
    ground([P(43.6, -8.0), P(47.2, -8.0), P(47.2, YF - 0.1), P(43.6, YF - 0.1)], 'concrete', 0.045);
    ground([P(47.3, -6.0), P(50.5, -6.0), P(50.5, 3.5), P(63.8, 3.5), P(63.8, YF - 0.1), P(47.3, YF - 0.1)], 'park', 0.05);
    ground([P(57.5, 3.45), P(58.6, 3.45), P(58.6, YF - 0.1), P(57.5, YF - 0.1)], 'concrete', 0.06);
    for (const [u, v, h] of [[47.9, 6.3, 5.2], [48.9, 4.6, 3.9], [49.5, 6.9, 3.1], [48.3, 0.8, 4.4]]) tree('palm', ...P(u, v), h, 0.8, '#4e7a34', 0.6, 0.15); // palme nane
    bush(...P(52.5, 8.6), 0.8, 0.7, '#7a9a8a', 0.6); bush(...P(55.0, 8.7), 0.6, 0.6, '#5a8a3a', 0.6); // agave e cespuglietto
  }
  // ------------------------------------------------ via Roma nord: villa, casa verde chiaro, stradina, panificio (foto r6-r12)
  { const P = FKB.p, a = FKB.ang, R0 = (u, v) => P(u, v);
    const at = (u, v, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(a + rot).setPosition(P(u, v)[0], h, -P(u, v)[1]); // x lungo via Roma, z verso sud
    const lath = (u0, v0, u1, v1, h = 1.5, c = '#6a4a32') => { const [x0, y0] = P(u0, v0), [x1, y1] = P(u1, v1), L = Math.hypot(x1 - x0, y1 - y0), an = Math.atan2(y1 - y0, x1 - x0);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(x0, 0, -y0);
      for (let x = 0.05; x < L - 0.03; x += 0.12) kit.box('matte', shade(c, 0.9 + 0.2 * ((x * 7.3) % 1)), x - 0.045, x + 0.045, 0.05, h - 0.06 * ((x * 3.1) % 1), -0.012, 0.012);
      for (const y of [0.3, h - 0.3]) kit.box('matte', shade(c, 0.8), 0, L, y - 0.04, y + 0.04, -0.04, -0.012); I(kit); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.06, an), h); };
    const delin = (u, v) => { kit.base = at(u, v); kit.box('matte', '#f2f2ee', -0.06, 0.06, 0, 1.0, -0.06, 0.06); kit.box('matte', '#1a1a1a', -0.062, 0.062, 0.72, 0.86, -0.062, 0.062); kit.box('glass', '#e8a030', -0.03, 0.03, 0.75, 0.83, 0.062, 0.066); I(kit); };
    // ---- villa: cancello scorrevole a sbarre grigio col pilastro del citofono, cancelletto col pilastrino delle cassette
    gate(kit, col, P(13.2, 18.75), P(16.8, 18.75), 'bars', { h: 1.4, col: '#5e6266', y: 0.05 }); { const A = P(13.2, 18.75), B = P(16.8, 18.75); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, 1.8, 0.08, a), 1.4); }
    pier(kit, col, ...P(13.05, 18.75), a, { w: 0.3, h: 1.5, col: '#8e8e88', mat: 'matte', box: true });
    { pier(kit, col, ...P(17.05, 18.75), a, { w: 0.5, h: 1.55, col: '#b4b0a6', mat: 'matte', box: true }); kit.base = at(17.05, 18.75); kit.box('metal', '#9a9a96', -0.15, 0.15, 1.05, 1.35, 0.25, 0.28); kit.box('dark', '#2a2a2a', -0.12, 0.12, 0.7, 0.92, 0.25, 0.27); kit.box('matte', '#e8e4da', -0.08, 0.08, 1.38, 1.46, 0.25, 0.27); I(kit); }
    { pier(kit, col, ...P(25.15, 18.75), a, { w: 0.5, h: 1.0, col: '#b4b0a6', mat: 'matte', box: true }); kit.base = at(25.15, 18.75); kit.box('matte', '#3a3a3a', -0.22, -0.02, 0.55, 0.85, 0.25, 0.32); kit.box('matte', '#8a7a5a', 0.02, 0.22, 0.55, 0.85, 0.25, 0.32); I(kit); }
    gate(kit, col, P(25.42, 18.75), P(26.4, 18.75), 'bars', { h: 1.2, col: '#6a6e70', y: 0.05 }); pier(kit, col, ...P(26.6, 18.75), a, { w: 0.3, h: 1.3, col: '#b4b0a6', mat: 'matte', box: true });
    ground([R0(9.4, 19.3), R0(33.3, 19.3), R0(33.3, 34.7), R0(9.4, 34.7)], 'park', 0.04);
    ground([R0(13.2, 18.9), R0(16.8, 18.9), R0(16.8, 34.7), R0(13.2, 34.7)], 'concrete', 0.06); // viale dell'auto
    ground([R0(25.45, 18.9), R0(26.4, 18.9), R0(26.4, 33.4), R0(28.6, 33.4), R0(28.6, 34.7), R0(25.45, 34.7)], 'concrete', 0.065); // vialetto fino alla scala
    tree('broad', ...P(24.0, 26.0), 11.5, 1.75, '#2a4a22', 0.5, 0.45); // magnolia grande
    tree('broad', ...P(18.6, 25.6), 5.2, 1.05, '#8a9a80', 0.72, 0.22); // olivo
    tree('broad', ...P(9.9, 25.4), 6.5, 1.0, '#3e6a2c', 0.58, 0.25); // alberello tondo verso la casa verde
    tree('fir', ...P(30.6, 30.4), 14, 0.62, '#22401e', 0.5, 0.3); // araucaria
    for (const [u, v, h, w, c] of [[27.7, 21.4, 2.2, 1.0, '#9a3a2c'], [24.1, 21.5, 1.6, 0.8, '#3a5a34'], [22.0, 33.4, 1.2, 1.2, '#4e7a32'], [19.5, 33.6, 1.0, 1.0, '#5a8a3a'], [11.5, 22.0, 1.8, 1.1, '#4a7a30']]) bush(...P(u, v), h, w, c, 0.6);
    // ---- casa verde chiaro: recinzione a colonnine di cemento su cordolo, pilastrini in cemento, due cancelletti fra pilastri in mattoni
    { const BAL = '#a9a59a';
      const bal = (u0, u1, v) => { kit.base = at(u0, v); const L = u1 - u0; kit.box('matte', '#a39f94', 0, L, 0, 0.22, -0.12, 0.12); kit.box('matte', BAL, 0, L, 0.22, 0.3, -0.07, 0.07); kit.box('matte', BAL, 0, L, 0.92, 1.0, -0.08, 0.08);
        for (let x = 0; x <= L + 0.01; x += L / Math.max(1, Math.round(L / 2.0))) kit.box('matte', '#a5a196', Math.min(x, L) - 0.09, Math.min(x, L) + 0.09, 0, 1.05, -0.09, 0.09);
        for (let x = 0.15; x < L - 0.1; x += 0.19) { kit.box('matte', BAL, x - 0.025, x + 0.025, 0.3, 0.92, -0.025, 0.025); kit.box('matte', BAL, x - 0.045, x + 0.045, 0.52, 0.7, -0.045, 0.045); kit.box('matte', BAL, x - 0.035, x + 0.035, 0.78, 0.86, -0.035, 0.035); }
        I(kit); const [x0, y0] = P(u0, v), [x1, y1] = P(u1, v); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, L / 2, 0.12, a), 1.0); };
      const brick = (u, v) => { kit.base = at(u, v); kit.box('brick', '#a85a3e', -0.17, 0.17, 0, 1.15, -0.17, 0.17); kit.box('matte', '#b8b2a6', -0.2, 0.2, 1.15, 1.22, -0.2, 0.2); I(kit); col.addPolygon(boxPolyRot(...((q) => [q[0], -q[1]])(P(u, v)), 0.18, 0.18, a), 1.2); };
      bal(-8.0, -2.75, 19.5); bal(-0.95, 7.55, 19.5);
      for (const u of [-2.6, -1.1, 7.7, 9.15]) brick(u, 19.5);
      gate(kit, col, P(-2.42, 19.5), P(-1.28, 19.5), 'bars', { h: 1.0, col: '#7a7e7c', y: 0.06 }); gate(kit, col, P(7.88, 19.5), P(8.97, 19.5), 'bars', { h: 1.0, col: '#7a7e7c', y: 0.06 });
      for (const [u0, u1] of [[-7.8, -4.6], [3.3, 5.9]]) { kit.base = at(u0, 19.5); hedgeBox(kit, 0, u1 - u0, 0.15, 1.25, -0.25, 0.22, 'ivy', { ends: [true, true] }); I(kit); } } // edera che si mangia la recinzione
    ground([R0(-8.0, 19.75), R0(9.3, 19.75), R0(9.3, 33.3), R0(-8.0, 33.3)], 'meadow', 0.045);
    // giardino incolto: grandi arbusti (lauro, ligustro, viburno), il glicine viola, un albero dietro, edera alla base
    for (const [u, v, h, w, c] of [[-6.8, 21.9, 3.6, 0.75, '#3e6a2e'], [-4.6, 22.6, 4.4, 0.7, '#4a7a34'], [-2.2, 21.9, 3.2, 0.7, '#557f38'], [0.4, 22.6, 4.6, 0.72, '#3f6a2c'],
      [2.8, 22.0, 3.8, 0.72, '#4e7a32'], [5.2, 22.8, 4.2, 0.7, '#3a6428'], [7.6, 22.0, 2.8, 0.75, '#5a8a3a'], [-5.5, 26.0, 3.0, 0.8, '#4a7030'], [4.0, 26.5, 3.4, 0.8, '#43702c'], [8.2, 27.5, 2.6, 0.8, '#5a8640']]) bush(...P(u, v), h, w, c, 0.58);
    for (const [u, v, y] of [[-3.6, 21.9, 2.9], [-1.8, 22.6, 3.4], [1.2, 21.7, 3.0]]) { const [x, yy] = P(u, v); addTree('bush', x, -yy, 1.1, { w: 0.9, tint: leafTint('#7a5ab4', 0.7), y }); } // grappoli del glicine
    tree('broad', ...P(1.8, 28.5), 7.2, 1.1, '#4a7a34', 0.6, 0.25);
    // ---- prato a ovest della casa: cordolo di sassi con la reticella bassa verso la stradina vecchia, alberi da frutto
    ground([R0(-27.35, 23.15), R0(-8.0, 23.15), R0(-8.0, 41.2), R0(-27.35, 41.2)], 'park', 0.05);
    ground([R0(-27.35, 19.7), R0(-8.0, 19.75), R0(-8.0, 22.95), R0(-27.35, 22.95)], 'asphalt', 0.045); // stradina vecchia d'asfalto lungo la banchina
    { kit.base = at(-27.2, 23.05); for (let x = 0, k = 0; x < 19.2; x += 0.32, k++) kit.box('matte', ['#9a968a', '#b0aa9c', '#8a867c', '#a8a294'][k % 4], x, x + 0.3, 0, 0.2 + (k % 3) * 0.04, -0.17, 0.17); I(kit);
      fence(kit, col, [P(-27.0, 23.05), P(-8.1, 23.05)], 'chain', { h: 0.55, col: '#6a6e6a', mesh: '#5a6a58', kerb: { h: 0.22, col: '#a09a8e', w: 0.05 }, postStep: 2.4, solid: true }); }
    lath(-27.2, 41.3, -8.0, 41.3);
    for (const [u, v, h, w, c] of [[-14.2, 33.0, 6.6, 1.35, '#6a9a3a'], [-19.6, 36.6, 5.8, 1.25, '#5f8f38'], [-23.4, 30.6, 5.2, 1.15, '#76a040'], [-11.0, 25.6, 4.2, 0.55, '#7aa848']]) tree('broad', ...P(u, v), h, w, c, 0.64, 0.2);
    for (const [u, v, h, w, c] of [[-9.4, 31.4, 2.8, 0.9, '#3e6a2c'], [-9.2, 38.0, 2.2, 0.9, '#4a7a34'], [-12.5, 40.2, 1.8, 0.9, '#557f38'], [-17.0, 40.3, 1.6, 0.9, '#4a7030']]) bush(...P(u, v), h, w, c, 0.58);
    // ---- stradina in ghiaia: canaletta di scolo sul ciglio, poi scende lungo il panificio fra due muri di sostegno
    ground([R0(-32.0, 18.35), R0(-27.35, 18.35), R0(-27.35, DRV.v0), R0(-32.0, DRV.v0)], 'gravel', 0.05);
    { kit.base = at(-32.0, 19.6); kit.box('matte', '#8a867c', 0, 4.65, 0.0, 0.06, -0.2, 0.2); for (let x = 0.1; x < 4.6; x += 0.12) kit.box('dark', '#2a2a28', x, x + 0.05, 0.055, 0.07, -0.15, 0.15); I(kit); } // griglia
    { const nu = 6, nv = 40, g = new THREE.PlaneGeometry(1, 1, nu, nv), Pp = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < Pp.count; i++) { const uu = DRV.u0 + (Pp.getX(i) + 0.5) * (DRV.u1 - DRV.u0), vv = DRV.v0 + (Pp.getY(i) + 0.5) * (DRV.v1 - DRV.v0), [x, y] = P(uu, vv); Pp.setXYZ(i, x, drvY(vv) + 0.04, -y); uv.setXY(i, x / 6, y / 6); }
      g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#b8b09c', map: o.world?.textures?.gravel || null, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = true; o.scene?.add(m); }
    { const wall = (u, v0, v1) => { kit.base = at(u, v0); kit.box('matte', '#aaa69a', -0.12, 0.12, -1.75, 0.15, -(v1 - v0), 0); I(kit); const [x0, y0] = P(u, v0), [x1, y1] = P(u, v1); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, 0.14, (v1 - v0) / 2, a), 1.2); };
      wall(DRV.u1 + 0.12, DRV.v0, DRV.v1); wall(DRV.u0 - 0.12, DRV.v0, 31.75); wall(DRV.u0 - 0.12, 37.05, DRV.v1);
      fence(kit, col, [P(-27.23, 21.4), P(-27.23, 26.2)], 'flatbars', { h: 0.9, col: '#8a8e8c', kerb: { h: 0.18, col: '#aaa69a' }, barW: 0.008, step: 0.11, postStep: 1.6 }); // ringhierina grigia sul muretto all'imbocco
      fence(kit, col, [P(-32.1, 19.0), P(-32.1, 31.65)], 'flatbars', { h: 1.0, col: '#3a3d40', kerb: { h: 0.2, col: '#b4b0a6' }, barW: 0.01, step: 0.12, postStep: 2.0 }); // recinzione antracite del piazzale
      fence(kit, col, [P(-32.1, 29.6), P(-32.1, 31.65)], 'mesh3d', { h: 1.05, col: '#b4b8b8', kerb: { h: 0 } }); } // pannello zincato sul fondo, sopra il seminterrato
    // ---- piazzale del panificio: asfalto con le toppe, tombino, rete con il telo ombreggiante verde a ovest, corrimano arrugginito
    ground([R0(-46.2, 18.35), R0(-32.2, 18.35), R0(-32.2, 31.72), R0(-46.2, 31.72)], 'asphalt', 0.045);
    { kit.base = at(-45.6, 19.0); kit.box('matte', '#4e4c48', 0, 2.2, 0.046, 0.052, -1.1, 0); kit.box('matte', '#4e4c48', 0, 0.9, 0.046, 0.052, -2.0, -1.1); I(kit);
      kit.base = at(-37.0, 24.5); kit.box('dark', '#2c2c2a', -0.3, 0.3, 0.046, 0.06, -0.3, 0.3); I(kit); }
    fence(kit, col, [P(-46.3, 18.9), P(-46.3, 31.5)], 'chain', { h: 1.6, col: '#5a5e5a', mesh: '#1e3a28', kerb: { h: 0.12, col: '#bdb9ae' }, postStep: 2.5 });
    { kit.base = at(-44.1, 31.2); for (const z of [0, -1.2]) kit.box('metal', '#8a4a2a', -0.025, 0.025, 0, 1.0, z - 0.025, z + 0.025); kit.box('metal', '#8a4a2a', -0.025, 0.025, 0.95, 1.0, -1.2, 0); I(kit); }
    // ---- casetta di legno del distributore automatico del latte, sul ciglio ovest della trincea di via dell'Unità d'Italia
    // (foto r11, r12 2025-04): assi marroni, montanti e scossaline verdi, tetto a capanna in lamiera aggraffata col
    // frontone verso est; sul fronte il distributore del latte (sportello, display) e quello delle bottiglie (anta a vetri)
    { const KU = -58.0, KV = 21.2, WO = '#7a4a2a', GN = '#2f6a44', K = () => at(KU, KV, Math.PI / 2); // x lungo +v, z verso est (fronte)
      kit.base = K(); const X = 1.05, Z = 0.8, HW = 2.35, HR = 2.95;
      kit.box('matte', '#b4b0a6', -X - 0.25, X + 0.25, 0, 0.12, -Z - 0.2, Z + 0.55); // basamento con lo scalino davanti
      kit.box('matte', WO, -X, X, 0.12, HW, -Z, Z); for (let y = 0.3; y < HW; y += 0.15) for (const [x0, x1, z0, z1] of [[-X - 0.005, X + 0.005, -Z - 0.005, -Z], [-X - 0.005, -X, -Z, Z], [X, X + 0.005, -Z, Z]]) kit.box('matte', '#5a3420', x0, x1, y, y + 0.018, z0, z1);
      for (const x of [-X, X]) for (const z of [-Z, Z]) kit.box('matte', GN, x - 0.06, x + 0.06, 0.12, HW, z - 0.06, z + 0.06); // montanti verdi
      for (const z of [-Z, Z]) { const sh = new THREE.Shape([[-X - 0.12, HW], [X + 0.12, HW], [0, HR]].map(([p, q]) => new THREE.Vector2(p, q))); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); g.translate(0, 0, z - 0.025); kit.add('matte', g, WO); }
      { const sl = Math.atan2(HR - HW, X + 0.3), len = Math.hypot(X + 0.3, HR - HW) + 0.05; for (const sd of [-1, 1]) { const g = new THREE.BoxGeometry(len, 0.04, 2 * Z + 0.7); g.rotateZ(sd * -sl); geo(kit, 'metal', g, '#6e5a4a', sd * (X + 0.3) / 2, (HW + HR) / 2 + 0.05, 0.12);
          for (let z = -Z - 0.3; z <= Z + 0.6; z += 0.32) { const r = new THREE.BoxGeometry(len, 0.035, 0.025); r.rotateZ(sd * -sl); geo(kit, 'metal', r, '#5a4838', sd * (X + 0.3) / 2, (HW + HR) / 2 + 0.08, z); } // aggraffature
          const f = new THREE.BoxGeometry(len, 0.1, 0.04); f.rotateZ(sd * -sl); geo(kit, 'matte', f, GN, sd * (X + 0.3) / 2, (HW + HR) / 2 + 0.0, Z + 0.47); } } // scossalina verde sul frontone
      kit.box('matte', GN, -X - 0.12, X + 0.12, HW - 0.12, HW, Z - 0.02, Z + 0.47); // trave di gronda verde sul fronte
      // fronte: i due distributori incassati sotto la pensilina
      kit.box('matte', '#e8eae8', -0.98, -0.02, 0.14, 2.15, Z, Z + 0.07); kit.box('matte', '#8c9296', 0.02, 0.98, 0.14, 2.15, Z, Z + 0.07);
      kit.box('dark', '#1c2226', -0.75, -0.3, 1.45, 1.7, Z + 0.07, Z + 0.08); kit.box('glass', '#5a9ac8', -0.72, -0.33, 1.48, 1.67, Z + 0.08, Z + 0.085); // display
      kit.box('dark', '#202020', -0.78, -0.22, 0.75, 1.25, Z + 0.02, Z + 0.071); kit.box('metal', '#b8bcbe', -0.8, -0.2, 0.73, 0.76, Z + 0.06, Z + 0.12); // vano della bottiglia
      for (const [y, c] of [[1.85, '#2a6ab0'], [1.35, '#c43a2a']]) kit.box('matte', c, -0.15, -0.07, y, y + 0.08, Z + 0.07, Z + 0.08); // pulsanti
      kit.box('glass', '#3a4650', 0.1, 0.9, 0.5, 1.95, Z + 0.07, Z + 0.08); for (let y = 0.75; y < 1.9; y += 0.3) kit.box('matte', '#d8dcd8', 0.12, 0.88, y, y + 0.02, Z + 0.075, Z + 0.085); // anta a vetri con i ripiani
      kit.box('metal', '#c8ccce', 0.84, 0.87, 1.0, 1.4, Z + 0.08, Z + 0.11);
      kit.box('matte', GN, -0.98, 0.98, 2.0, 2.22, Z + 0.07, Z + 0.09); kit.box('matte', '#f2f2ee', -0.6, 0.6, 2.06, 2.16, Z + 0.09, Z + 0.095); // fascia verde in alto
      kit.box('matte', '#3a3a38', 0.3, 0.7, 0.14, 0.4, Z + 0.07, Z + 0.09); // ritiro del resto
      I(kit); col.addPolygon(boxPolyRot(...((q) => [q[0], -q[1]])(P(KU, KV)), Z + 0.2, X + 0.2, a + Math.PI / 2), 3);
      // guardrail zincato a doppia onda verso via Roma, la fotinia rossa e il filare di pioppi cipressini alle spalle
      kit.base = at(-63.2, 18.7); const GL = 6.1; for (let x = 0; x <= GL + 0.01; x += 1.6) kit.box('metal', '#a8acae', x - 0.05, x + 0.05, 0, 0.8, -0.06, 0.06);
      for (const y of [0.42, 0.62]) { kit.box('metal', '#b8bcbe', 0, GL, y - 0.08, y + 0.08, 0.06, 0.1); kit.box('metal', '#9a9ea0', 0, GL, y - 0.02, y + 0.02, 0.1, 0.12); } I(kit);
      { const [x0, y0] = P(-63.2, 18.7), [x1, y1] = P(-63.2 + GL, 18.7); col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, GL / 2, 0.1, a), 0.8); }
      bush(...P(-59.6, 22.4), 1.6, 0.9, '#9a3a2c', 0.6);
      for (const [u, v, h] of [[-60.6, 26.5, 17], [-61.3, 29.0, 18.5], [-62.0, 31.5, 17.5], [-62.6, 34.0, 19], [-63.2, 36.5, 18]]) tree('aspen', ...P(u, v), h, 0.42, '#3e6a2c', 0.55, 0.3);
      tree('broad', ...P(-60.2, 39.5), 9, 1.2, '#4a7a34', 0.6, 0.3); }
    // ---- banchina erbosa: paletti segnavia, pietre di passo verso la stradina
    for (const [u, v] of [[-26.4, 18.75], [-6.5, 18.8], [11.6, 18.8]]) delin(u, v);
    for (const [u, v] of [[-23.6, 18.9], [-22.8, 19.4], [-22.0, 18.9]]) { kit.base = at(u, v); kit.box('matte', '#b8b4aa', -0.25, 0.25, 0.0, 0.05, -0.25, 0.25); I(kit); }
  }
}
