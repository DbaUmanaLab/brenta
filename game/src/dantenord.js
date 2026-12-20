// Via Dante dal passaggio a livello verso il capitello di via Barina, primo tratto (fino a via Kennedy).
// Rilievo: pianta OSM, ortofoto e Street View (aprile 2025, punti e00-e18 e n0-n2), solo come riferimento.
// Ogni casa è costruita a parte (numeri del piano su mappa):
//  - N1 negozio sfitto con le vetrine e i pilastrini di pietra a opus incerto, tetto a capanna con le travi di legno, scala
//    esterna con la tettoia; N3 capannone dietro; N2 casa gialla nel giardino coi cipressi e le palle di fotinia
//  - 1 casa rosa col portico e i balconi su pilastri, scala esterna a sud, muro di pannelli beige e fotinia
//  - 2 casa bianca col timpano sulla strada, scala esterna coi fiori, garage, pino potato a nuvole
//  - 3 casa bianca col tetto scuro e le tende grigie, fotinia sul muretto a greca, aceri rossi (angolo della laterale)
//  - 4-5 uffici e casa color pesca col portico e il piazzale di autobloccanti, cancello a raggiera
//  - 6 palazzina crema col bar (tettoia di coppi su mensole di legno, tavoli) e la scala esterna
//  - 8-9 casa lilla con la loggia, tenda grigia, siepe di ligustro e due tuie dorate
//  - 11 palazzina crema coi garage fra le lesene di mattoni e il balcone lungo a volute
//  - 13 casa bianca a due corpi con gli scuri verdi, le tende a righe, l'edera, i cancelli grigi
//  - 15 casa bianca col portico a colonne e il pannello bianco; 17 casa beige con l'olivo; 18 casa col timpano bruno e la
//    scala esterna; 19-20 casa gialla col balconcino; 24 casa rossa coi negozi di calzature; 25-26 casa beige e garage;
//    23 vecchio laboratorio grigio; 28 villetta bassa coi palmizi su via Kennedy; dietro: 7, 10, 12, 14, 16, 21, 22, 27
// Scritte generiche, nessun marchio.
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine, pipe, ac, surface, rail, balcony, garage, lampW } from './casekit.js';
import { hedgeBox } from './hedges.js';
import { frame, fac, span, wn_, fr_, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, rw, wd, plain, recollide, bins, dropAwning } from './dantesud.js';

export const DN = {
  N1: 367673205, N2: 367674438, N3: 367675255, H1: 367675978, H2: 367671137, H3: 367675574, H4: 367675008, H5: 367675063, H6: 367675844,
  H7: 367675946, H8: 367675453, H9: 367673403, H10: 367675120, H11: 367672721, H12: 367673296, H13: 367675603, H14: 367670345,
  H15: 367673748, H16: 367672088, H17: 367672133, H18: 367671533, H19: 367673300, H20: 367672833, H21: 367676052, H22: 367670886,
  H23: 367672490, H24: 367673180, H25: 367670073, H26: 367674089, H27: 367674830, H28: 367675598,
};
const HGT = { N1: 8.6, N2: 8.4, N3: 7.6, H1: 8.4, H2: 9.2, H3: 8.6, H4: 8.0, H5: 7.6, H6: 11.4, H7: 10.4, H8: 7.6, H9: 8.6, H10: 7.4, H11: 11.4, H12: 4.0,
  H13: 8.8, H14: 6.6, H15: 8.2, H16: 3.0, H17: 8.6, H18: 8.6, H19: 8.8, H20: 8.0, H21: 7.4, H22: 6.6, H23: 7.6, H24: 9.4, H25: 8.2, H26: 3.4, H27: 10.6, H28: 6.2 };
for (const [k, id] of Object.entries(DN)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- correzione della mappa (prima della costruzione delle vie)
// la stradina OSM che porta alle case dietro (7, 10) parte da via Dante attraverso il giardino della casa lilla: nell'ortofoto
// esce invece dalla laterale a est, a x 8, e scende lungo x 10-14
export function prepareDanteNord(map) {
  const r = map.roads.find((q) => q.name === 'Via Dante' && q.pts.length === 4 && Math.hypot(q.pts[0][0] + 22.9, q.pts[0][1] + 229.4) < 0.5 && Math.hypot(q.pts[1][0] - 10, q.pts[1][1] + 221.5) < 0.5);
  if (r) r.pts[0] = [8.0, -215.3]; else console.warn('[dante nord] stradina delle case dietro non trovata');
}

// ---------------------------------------------------------------- via Dante: asse, filo delle recinzioni
const DP = [[-38.5, -133.9], [-38.0, -137.7], [-23.9, -223.8], [-23.5, -225.9], [-22.9, -229.4], [-12.0, -284.7], [-1.9, -334.4], [6.3, -369.7], [13.6, -397.4]];
const seg = (y) => { for (let i = 0; i < DP.length - 1; i++) if (y <= DP[i][1] + 1e-6 && y >= DP[i + 1][1] - 1e-6) return i; return y > DP[0][1] ? 0 : DP.length - 2; };
const dirAt = (y) => { const i = seg(y), [a, b] = [DP[i], DP[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
// punto dell'asse alla quota y, spostato di off verso ovest (negativo: verso est)
const rd = (y, off = 0) => { const i = seg(y), [a, b] = [DP[i], DP[i + 1]], t = (y - a[1]) / (b[1] - a[1]), [ux, uy] = dirAt(y); return [a[0] + (b[0] - a[0]) * t + uy * off, a[1] + (b[1] - a[1]) * t - ux * off]; };
const rdRot = (y) => { const [ux, uy] = dirAt(y); return -Math.atan2(uy, ux); }; // rotazione dei pilastri allineati alla via
// tratto del filo da y0 a y1 (spezzato ai vertici dell'asse)
const run = (y0, y1, off) => { const P = [rd(y0, off)]; for (const v of DP) if ((v[1] < y0 && v[1] > y1) || (v[1] > y0 && v[1] < y1)) P.push(rd(v[1], off)); P.push(rd(y1, off)); return P; };
const FW = 5.15, FE = -5.15; // filo delle recinzioni a ovest e a est (mezza carreggiata 3.75 + marciapiede 1.4)

// ---------------------------------------------------------------- aiuti
// scala esterna addossata al muro (terna di facciata): sale da xa (a terra) a xb (in cima a yTop), larga w, col pianerottolo lungo pl
function wallStair(kit, xa, xb, yTop, w, col, railCol, o = {}) {
  const n = Math.max(3, Math.round(yTop / 0.18)), s = Math.sign(xb - xa), run = Math.abs(xb - xa), st = run / n;
  for (let i = 0; i < n; i++) { const x0 = xa + s * st * i, x1 = x0 + s * st, h = ((i + 1) * yTop) / n; kit.box('matte', col, Math.min(x0, x1), Math.max(x0, x1), o.open ? h - 0.16 : 0, h, 0, w); kit.box('matte', shade(col, 0.9), Math.min(x0, x1), Math.max(x0, x1), h - 0.02, h, w, w + 0.02); }
  const pl = o.pl ?? 1.2; kit.box('matte', col, Math.min(xb, xb + s * pl), Math.max(xb, xb + s * pl), o.open ? yTop - 0.2 : 0, yTop, 0, w);
  if (railCol) { // ringhiera: montanti e corrimano inclinato sul bordo libero
    const L = Math.hypot(run, yTop), a = Math.atan2(yTop, run) * s, g = new THREE.BoxGeometry(L, 0.045, 0.045); g.rotateZ(a); geo(kit, 'metal', g, railCol, (xa + xb) / 2, yTop / 2 + 0.95, w - 0.03);
    for (let i = 0; i <= n; i += 2) { const x = xa + s * st * i, h = (i * yTop) / n; kit.box('metal', railCol, x - 0.015, x + 0.015, h, h + 0.95, w - 0.05, w - 0.01); }
    for (let i = 0; i < n * 3; i++) { const x = xa + s * (st / 3) * (i + 0.5), h = ((i / 3 + 0.5) * yTop) / n; kit.box('metal', railCol, x - 0.008, x + 0.008, h, h + 0.92, w - 0.035, w - 0.025); }
    kit.box('metal', railCol, Math.min(xb, xb + s * pl), Math.max(xb, xb + s * pl), yTop + 0.92, yTop + 0.97, w - 0.05, w - 0.01);
    for (let x = Math.min(xb, xb + s * pl); x < Math.max(xb, xb + s * pl); x += 0.12) kit.box('metal', railCol, x - 0.008, x + 0.008, yTop, yTop + 0.94, w - 0.035, w - 0.025);
  }
}
// tettoia a una falda di coppi (terna di facciata) dal muro a quota y fino a d, con le mensole di legno
function pent(kit, x0, x1, y, d, col = '#a8563e', wood = '#6a4630', o = {}) {
  const drop = d * (o.pitch ?? 0.35), L = Math.hypot(d, drop), g = new THREE.BoxGeometry(x1 - x0 + 0.1, 0.07, L); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, col, (x0 + x1) / 2, y - drop / 2 + 0.05, d / 2);
  for (let x = x0 + 0.05; x < x1; x += 0.23) { const r = new THREE.CylinderGeometry(0.055, 0.055, L, 6, 1, false, 0, Math.PI); r.rotateX(Math.PI / 2 + Math.atan2(drop, d)); geo(kit, 'matte', r, shade(col, 0.92), x, y - drop / 2 + 0.09, d / 2); } // coppi
  kit.box('matte', wood, x0 - 0.05, x1 + 0.05, y - drop - 0.08, y - drop + 0.02, d - 0.12, d - 0.02); // trave di gronda
  if (o.posts !== false && !o.brackets) for (const x of o.posts ?? [x0 + 0.1, x1 - 0.1]) kit.box('matte', wood, x - 0.07, x + 0.07, 0, y - drop, d - 0.2, d - 0.06);
  if (o.brackets) for (const x of o.brackets) { kit.box('matte', wood, x - 0.06, x + 0.06, y - drop - 0.1, y - drop, 0, d - 0.05); const b = new THREE.BoxGeometry(0.1, 0.1, Math.hypot(d * 0.7, 0.8)); b.rotateX(-Math.atan2(0.8, d * 0.7)); geo(kit, 'matte', b, wood, x, y - drop - 0.45, d * 0.35); }
}
// tenda da sole a cappottina sopra una vetrina (terna di facciata)
// vetrina: telaio a listelli (non una lastra piena) e vetro sul filo, montante in mezzo
function shopWin(kit, p, q, y0, y1, fcol, gcol = '#3a464c', mid = true) {
  const f = 0.07; kit.box('glass', gcol, p, q, y0, y1, 0.015, 0.025);
  kit.box('metal', fcol, p - f, p, y0 - f, y1 + f, 0, 0.05); kit.box('metal', fcol, q, q + f, y0 - f, y1 + f, 0, 0.05);
  kit.box('metal', fcol, p, q, y0 - f, y0, 0, 0.05); kit.box('metal', fcol, p, q, y1, y1 + f, 0, 0.05);
  if (mid) kit.box('metal', fcol, (p + q) / 2 - 0.03, (p + q) / 2 + 0.03, y0, y1, 0.015, 0.045);
}
function hood(kit, x0, x1, y, d, col = '#f2f0ea', o = {}) { // tenda a cappottina: quarto di cerchio dal muro (quota y) alla mantovana (quota y - d, sporgenza d)
  const strips = []; if (o.stripe) for (let x = x0, k = 0; x < x1 - 0.01; x += 0.18, k++) strips.push([x, Math.min(x1, x + 0.18), k % 2 ? o.stripe : col]); else strips.push([x0, x1, col]);
  const N = 7; for (let i = 0; i < N; i++) { const ta = (i / N) * Math.PI / 2, tb = ((i + 1) / N) * Math.PI / 2, tm = (ta + tb) / 2, L = d * (tb - ta) * 1.04;
    for (const [a, b, c] of strips) { const g = new THREE.BoxGeometry(b - a, L, 0.015); g.rotateX(tm + Math.PI / 2); geo(kit, 'matte', g, c, (a + b) / 2, y - d + d * Math.cos(tm), d * Math.sin(tm)); } }
  for (const [a, b, c] of strips) kit.box('matte', c, a, b, y - d - 0.22, y - d + 0.02, d - 0.01, d + 0.008);
  for (const x of [x0, x1 - 0.015]) kit.box('metal', '#9a9c9e', x, x + 0.015, y - d, y, 0, d);
}
// tenda a braccio estensibile (tela inclinata)
function armAwning(kit, x0, x1, y, d, c1, c2) {
  const drop = d * 0.45, L = Math.hypot(d, drop);
  for (let x = x0, k = 0; x < x1 - 0.01; x += 0.25, k++) { const xb = Math.min(x1, x + 0.25), g = new THREE.BoxGeometry(xb - x, 0.02, L); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, c2 && k % 2 ? c2 : c1, (x + xb) / 2, y - drop / 2, d / 2); }
  kit.box('matte', c1, x0, x1, y - drop - 0.25, y - drop, d - 0.02, d); kit.box('metal', '#9a9c9e', x0, x1, y - 0.05, y + 0.08, 0, 0.14);
}
// ventilazione a mattoni forati sotto il colmo
function lattice(kit, x, y, w, h, col) { kit.box('dark', '#3a3632', x - w / 2, x + w / 2, y, y + h, -0.01, 0.005); for (let xx = x - w / 2 + 0.07; xx < x + w / 2; xx += 0.14) for (let yy = y + 0.04; yy < y + h; yy += 0.12) kit.box('matte', col, xx - 0.05, xx + 0.05, yy, yy + 0.08, 0, 0.03); }

// ======================================================================== costruzione
export function buildDanteNord({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(5531);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color) => { const m = makeCarModel(color); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = B.get(DN[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const hedgeAt = (A, Bq, h, d, kind, off = 0) => hedgeLine(kit, col, A, Bq, h, d, kind, off);
  // casa vista dalla strada: auto parcheggiata lungo il filo, rivolta come la via
  const carAt = (y, off, color, along = true) => { const [x, yy] = rd(y, off), [ux, uy] = dirAt(y), a = Math.atan2(ux, -uy); car(x, yy, along ? a : a + Math.PI / 2, color); };
  const tx = textures(canvasTex);
  const shopSign = (M, x, y, z, w, h, text, o2) => tp(M, x, y, z, w, h, tx.label(text, o2));

  // ==================================================== N1: negozio sfitto con le vetrine, pilastrini a opus incerto, tetto a capanna
  {
    const F = frame([-57.3, -162.4], 0.131), R = F.R(0, 12.2, 0, 15.4), WH = '#efede8', CR = '#ead9ae', H = 6.2;
    extrude(kit, R, 0, 3.3, 'plaster', WH); extrude(kit, R, 3.3, H, 'plaster', CR);
    roof(kit, R, H + 0.2 + 1.1 * 0.42, { ob: obF(F, 0, 12.2, 0, 15.4, true), gable: true, eave: 1.1, pitch: 0.42, col: '#9a5a44', fascia: '#8a5a38', soffit: '#b47a48', wall: '#b0503a', rafters: '#8a5a38' });
    const stone = (t, a, b) => { const [p, q] = span(t, a, b); tp(kit.base, (p + q) / 2, (3.45 + H) / 2, 0.02, q - p, H - 3.45, tx.opus, { rough: 1 }); kit.box('matte', '#d9cfbc', p - 0.02, q + 0.02, 3.4, 3.47, 0, 0.04); };
    const vetrina = (t, m, w) => { const [a, b] = span(t, m - w / 2, m + w / 2); kit.box('glass', '#3a464c', a, b, 0.25, 2.75, 0.005, 0.015); kit.box('metal', '#3a3d40', a - 0.08, a, 0.2, 2.8, -0.05, 0.03); kit.box('metal', '#3a3d40', b, b + 0.08, 0.2, 2.8, -0.05, 0.03); kit.box('metal', '#3a3d40', a, b, 2.72, 2.8, -0.05, 0.03); kit.box('metal', '#3a3d40', a, b, 0.2, 0.28, -0.05, 0.03); kit.box('metal', '#3a3d40', (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0.2, 2.8, -0.05, 0.02); kit.box('matte', '#d8d6d0', a - 0.1, b + 0.1, 0, 0.2, 0, 0.1); };
    fac(kit, R, 1, (t, L) => { // est sulla via: tre vetrine, fascia grigia, primo piano a pilastrini di pietra
      for (const m of [2.6, 7.4, 12.2]) vetrina(t, m, 2.5);
      kit.box('matte', '#8e9092', ...span(t, 0, L), 2.95, 3.3, 0, 0.12); // fascia grigia
      for (const [a, b] of [[0, 1.0], [4.4, 5.4], [9.2, 10.2], [L - 0.5, L]]) stone(t, a, b);
      for (const m of [2.6, 7.3]) { rw(kit, t(m), 4.0, 1.1, 1.35, '#3a3632', 0.7); kit.box('metal', '#3a3a38', ...span(t, m - 0.62, m + 0.62), 3.88, 3.92, 0, 0.32); kit.box('matte', '#8a5a3a', ...span(t, m - 0.55, m + 0.55), 3.92, 4.12, 0.12, 0.3); }
      { const [a, b] = span(t, 11.0, 14.3); kit.box('dark', '#2a2622', a, b, 3.75, 5.75, -0.02, 0.005); for (let y = 3.8; y < 5.7; y += 0.07) kit.box('matte', '#b08a5a', a + 0.04, b - 0.04, y, y + 0.05, 0.005, 0.02); kit.box('metal', '#3a3a38', a, b, 3.72, 3.78, 0, 0.3); for (let x = a; x < b; x += 0.12) kit.box('metal', '#3a3a38', x - 0.01, x + 0.01, 3.78, 4.6, 0.27, 0.29); kit.box('metal', '#3a3a38', a, b, 4.58, 4.62, 0.25, 0.31); }
    });
    fac(kit, R, 0, (t, L) => { vetrina(t, L - 2.0, 2.2); plain(kit, t(3.5), 1.0, 1.0, 1.3); rw(kit, t(3.5), 4.0, 1.0, 1.3, '#3a3632', 0.6); rw(kit, t(8.0), 4.0, 1.0, 1.3, '#3a3632', 0.6); kit.box('matte', '#8e9092', ...span(t, 0, L), 2.95, 3.3, 0, 0.12); });
    fac(kit, R, 3, (t) => { for (const m of [3.5, 11.0]) { plain(kit, t(m), 1.0, 1.0, 1.2); rw(kit, t(m), 4.0, 1.0, 1.3, '#3a3632', 0.5); } sdoor(kit, t(7.4), 0.02, 0.95, 2.2, '#6a6c6e', { frame: '#6a6c6e' }); });
    fac(kit, R, 2, (t, L) => { // nord verso i binari: scala esterna con la tettoia di coppi sul pianerottolo
      kit.box('matte', '#8e9092', ...span(t, 0, L), 2.95, 3.3, 0, 0.12);
      wallStair(kit, t(1.4), t(5.6), 3.3, 1.1, '#cfcac0', '#2e2e2c', { pl: 1.6 });
      sdoor(kit, t(7.0), 3.32, 1.0, 2.25, '#6a4630', { glazed: true, frame: '#efe9dc', step: null }); pent(kit, ...span(t, 5.5, 8.2), 6.0, 1.7, '#7a4a36', '#5a3a26');
      plain(kit, t(9.6), 1.0, 1.0, 1.2); rw(kit, t(9.8), 4.0, 0.9, 1.3, '#3a3632', 0.4); lampW(kit, t(6.2), 5.4);
    });
    done('N1', [R]);
    surface(o, [rd(-140.5, FW - 0.2), rd(-167.5, FW - 0.2), F.p(12.2, -2.0), F.p(14.0, -2.0), F.p(14.0, 17.5), F.p(12.2, 17.5)], 'whiteGravel', 0.05); // piazzale di ghiaia bianca
    surface(o, [F.p(-2, 15.4), F.p(12.2, 15.4), rd(-140.5, FW - 0.2), [-46.0, -138.6], [-62.0, -140.8], [-62.0, -147.0]], 'grass', 0.04); // giardino verso i binari
    fence(kit, col, [[-46.6, -139.0], [-62.0, -141.0]], 'chain', { kerb: { h: 0, w: 0 }, h: 1.7, col: '#2c4a38', mesh: '#2f5a44' }); // rete verde sui binari
    for (const [x, y, h] of [[-47.8, -142.5, 1.8], [-49.5, -144.5, 1.2], [-52.0, -143.2, 1.5], [-55.0, -142.0, 1.4], [-45.0, -146.0, 1.1]]) bush(x, y, h, 0.75, '#4e7a34');
    tree('broad', -58.5, -143.5, 6.5, 0.9, '#4f7a34'); bush(-46.2, -148.2, 2.0, 0.9, '#5a8a3a');
    carAt(-158.0, FW + 2.2, '#f2f2f0', false); carAt(-163.0, FW + 2.4, '#c8ccd0', false);
  }
  // N3: capannone lungo dietro al negozio (intonaco crema, tetto basso a capanna, finestroni)
  {
    const F = frame([-88.2, -167.2], 0.145), R = F.R(0, 31.2, 0, 13.0), H = 6.2, WALL = '#e4dcc8';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.5 * 0.25, { ob: obF(F, 0, 31.2, 0, 13.0), gable: true, eave: 0.5, pitch: 0.25, col: '#8a8a86', fascia: '#c8c2b4', wall: WALL });
    fac(kit, R, 0, (t, L) => { for (let m = 2.5; m < L - 1; m += 3.6) { plain(kit, t(m), 1.2, 2.2, 1.4, { frame: '#7a7e80' }); plain(kit, t(m), 4.0, 2.2, 1.2, { frame: '#7a7e80' }); } });
    fac(kit, R, 2, (t, L) => { for (let m = 2.5; m < L - 1; m += 3.6) plain(kit, t(m), 4.0, 2.2, 1.2, { frame: '#7a7e80' }); garage(kit, ...span(t, 12, 15.5), 3.4, '#8a8e90', { ribs: true }); });
    fac(kit, R, 1, (t, L) => { garage(kit, ...span(t, 4.5, 8.5), 3.6, '#7a7e80', { ribs: true }); plain(kit, t(2.0), 4.0, 1.4, 1.2); plain(kit, t(10.8), 4.0, 1.4, 1.2); });
    done('N3', [R]);
  }
  // N2: casa gialla nel giardino coi cipressi, le palle di fotinia e la staccionata bianca
  {
    const F = frame([-12.3, -168.2], 0.149), R = F.R(-0.3, 10.1, 0, 6.9), WALL = '#e2c26a', H = 6.0, RC = '#6a4630';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.7 * 0.36, { ob: obF(F, -0.3, 10.1, 0, 6.9), eave: 0.7, pitch: 0.36, col: '#9a5a44', fascia: '#efe6cc', soffit: '#f2ead4', gutter: '#8a7a6a', wall: WALL });
    fac(kit, R, 2, (t) => { for (const m of [1.6, 5.0, 8.4]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.4); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.5); } });
    fac(kit, R, 3, (t) => { rw(kit, t(3.4), 3.85, 0.9, 1.3, RC, 0.4); sdoor(kit, t(3.4), 0.02, 1.0, 2.25, '#6a4630', { panels: true, frame: '#efe6cc' }); });
    fac(kit, R, 0, (t) => { for (const m of [2.0, 7.6]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.6); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.6); } ac(kit, t(5.0), 0.5); });
    fac(kit, R, 1, (t) => { rw(kit, t(3.4), 3.85, 0.9, 1.3, RC, 0.8); });
    chimney(kit, ...F.p(6.5, 3.8), H + 0.6, H + 2.8, { col: WALL, style: 'cotto', cap: '#9a5a44' });
    done('N2', [R]);
    // giardino: prato fino ai binari, viottolo di ghiaia lungo la ferrovia, staccionata bianca su muretto, fotinie a palla, cipressi
    surface(o, [rd(-139.2, FE + 0.2), rd(-170.5, FE + 0.2), [-12.6, -171.0], [-2.0, -169.4], [4.0, -168.0], [4.0, -142.5], [-30.0, -141.0]], 'park', 0.04);
    surface(o, [rd(-137.0, FE + 0.2), rd(-140.9, FE + 0.2), [4.0, -142.6], [4.0, -138.6]], 'gravel', 0.05);
    fence(kit, col, run(-141.0, -170.0, FE), 'flatbars', { kerb: { h: 0.4, col: '#d6d2c8', w: 0.25 }, h: 0.8, col: '#f4f4f0', barW: 0.04, step: 0.16, postStep: 2.0 });
    for (let y = -142.6; y > -169.5; y -= 2.6) { const [x, yy] = rd(y, FE - 0.9); bush(x, yy, 1.5 + rnd() * 0.3, 0.75, '#a8382c', 0.48); }
    for (const [x, y, h] of [[-11.0, -150.5, 12.5], [-5.4, -152.0, 13.5], [-3.2, -150.4, 12.0], [0.6, -158.5, 11.0]]) tree('pine', x, y, h, 0.55, '#2f4a2a', 0.38);
    tree('aspen', -19.0, -152.0, 8.0, 0.8, '#6f9a48'); tree('broad', -24.0, -157.5, 6.0, 0.9, '#5a8a3c'); bush(-17.0, -163.0, 1.8, 0.9, '#4a7234'); bush(-8.5, -145.5, 1.6, 0.8, '#5a8a3a');
  }

  // ==================================================== 1: casa rosa col portico, i balconi su pilastri, la scala esterna a sud
  {
    const F = frame([-49.99, -186.15], 0.165), RM = F.R(0, 11.1, 2.4, 12.1), RA = F.R(0, 4.6, 0, 2.4), PK = '#e3c3b9', H = 6.2, RC = '#4a4644', IR = '#3a3a3a';
    extrude(kit, RM, 0, H, 'plaster', PK); extrude(kit, RA, 0, 3.1, 'plaster', PK);
    roof(kit, F.R(0, 12.6, 2.4, 12.1), H + 0.2 + 0.7 * 0.36, { ob: obF(F, 0, 12.6, 2.4, 12.1, true), gable: true, eave: 0.7, pitch: 0.36, col: '#7a5a4e', fascia: '#6a5a50', soffit: '#ece0d8', gutter: '#6a5a50', wall: PK });
    flatRoof(kit, RA, 3.1, { over: 0.15, th: 0.18, top: '#9a8a80', fascia: '#ece0d8' });
    fac(kit, RM, 1, (t, L) => { // est sulla via: negozio, balcone su pilastri, loggia
      kit.box('matte', '#cfb6ac', ...span(t, 0, L), 0, 0.35, 0, 0.03);
      { const [a, b] = span(t, 2.6, 5.0); kit.box('glass', '#4a545a', a, b, 0.3, 2.5, 0.005, 0.015); tp(kit.base, (a + b) / 2, 1.5, 0.02, b - a - 0.1, 1.9, tx.salon); for (const x of [a - 0.06, b]) kit.box('metal', '#e8e4dc', x, x + 0.06, 0.25, 2.55, 0, 0.04); kit.box('metal', '#e8e4dc', a, b, 2.45, 2.55, -0.05, 0.03); }
      sdoor(kit, t(6.4), 0.02, 1.0, 2.4, '#e8e4dc', { glazed: true, frame: '#e8e4dc' }); rw(kit, t(8.4), 0.95, 1.4, 1.35, RC, 0.95);
      balcony(kit, ...span(t, -0.2, L + 0.2), 3.0, 1.6, { rail: IR, style: 'bars', slab: '#ece2da' });
      for (const m of [0.15, 4.9, L - 0.15]) kit.box('plaster', PK, t(m) - 0.17, t(m) + 0.17, 0, H, 1.3, 1.62); // pilastri del portico fino alla gronda
      kit.box('plaster', PK, ...span(t, -0.2, L + 0.2), H - 0.3, H, 0.1, 1.62); // trave di gronda della loggia
      rw(kit, t(2.6), 3.85, 1.2, 1.4, RC, 0.95); fr_(kit, t(6.4), 3.02, 1.0, 2.3, { frame: '#e8e4dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.5 } }); rw(kit, t(8.9), 3.85, 1.0, 1.4, RC, 0.6);
      tp(kit.base, t(4.0), 1.5, 0.02, 1.0, 0.6, tx.label('ACCONCIATURE', { bg: '#f6f2ee', fg: '#5a3a4a', font: 'italic bold 40px Georgia' }));
    });
    fac(kit, RM, 0, (t, L) => { // sud: scala esterna di ferro verso il balcone del primo piano
      wallStair(kit, t(1.0), t(L - 2.2), 3.0, 1.0, '#c8c4bc', IR, { pl: 2.0, open: true });
      for (const m of [2.0, 6.2]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.4); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.8); }
    });
    fac(kit, RM, 2, (t) => { for (const m of [2.4, 6.0, 9.0]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.6); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); } plain(kit, t(5.2), 7.0, 0.7, 0.4, { mull: 0 }); });
    fac(kit, RM, 3, (t) => { for (const m of [3.0, 7.5]) rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.9); sdoor(kit, t(5.0), 0.02, 0.9, 2.2, '#5a5c5e', { frame: '#e8e4dc' }); });
    fac(kit, RA, 1, (t) => { plain(kit, t(1.2), 1.0, 0.8, 0.9, { grate: '#2a2a2a' }); });
    chimney(kit, ...F.p(3.0, 7.0), H + 0.8, H + 2.9, { col: PK, style: 'slab' }); antenna(kit, ...F.p(6.0, 6.0), H + 1.6);
    done('H1', [RM, RA]);
    // fronte: muro di pannelli beige, cancello grigio a nord col muro grigio, fotinia enorme a sud, cortile di autobloccanti
    surface(o, [rd(-170.6, FW), rd(-195.5, FW), F.p(11.1, -1.5), F.p(11.1, 12.6)], 'pavers', 0.05);
    const panelWall = (y0, y1) => { const P = run(y0, y1, FW);
      for (let k = 0; k < P.length - 1; k++) { const A = P[k], Bq = P[k + 1], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
        for (let x = 0; x < L - 0.05; x += 2.0) { const xb = Math.min(L, x + 2.0); kit.box('concrete', '#d9ccb4', x + 0.06, xb - 0.06, 0, 1.15, -0.05, 0.05); kit.box('concrete', '#cbbfa6', x - 0.07, x + 0.07, 0, 1.25, -0.08, 0.08); }
        kit.box('concrete', '#cbbfa6', L - 0.07, L + 0.07, 0, 1.25, -0.08, 0.08); I(kit); col.addPolygon(boxPolyRot((A[0] + Bq[0]) / 2, -(A[1] + Bq[1]) / 2, L / 2, 0.1, a), 1.2); } };
    panelWall(-174.6, -196.0);
    gate(kit, col, rd(-170.8, FW), rd(-174.4, FW), 'sliding', { h: 1.6, col: '#6e7276' });
    fence(kit, col, [rd(-170.6, FW), F.p(11.1, 12.3)], 'flatbars', { kerb: { h: 1.7, col: '#8e9092', w: 0.2 }, h: 0.01, col: '#8e9092' }); // muro grigio verso la casa
    hedgeAt(rd(-196.0, FW + 0.15), rd(-191.5, FW + 0.15), 4.2, 1.6, 'photinia'); // la fotinia enorme solo in fondo, sull'angolo col lotto 4
    bush(...rd(-178.5, FW + 1.0), 1.2, 0.6, '#4a7234');
  }

  // ==================================================== 2: casa bianca col timpano sulla via, scala esterna coi fiori, pino potato a nuvole
  {
    const F = frame([-20.90, -183.00], 0.189), R = F.R(0, 11.3, 0, 11.0), WALL = '#f1efea', H = 6.3, RC = '#6e2a34', WD = '#5a3a26';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, F.R(-0.9, 11.3, 0, 11.0), H + 0.2 + 0.95 * 0.45, { ob: obF(F, -0.9, 11.3, 0, 11.0), gable: true, eave: 0.95, pitch: 0.45, col: '#8a5a48', fascia: '#4a3a30', soffit: '#6a4a36', wall: WALL, rafters: '#4a3426' });
    fac(kit, R, 3, (t, L) => { // ovest sulla via (x da sud a nord): garage, porta, scala che sale verso nord al primo piano
      kit.box('matte', '#d8d4cc', ...span(t, 0, L), 0, 0.35, 0, 0.03);
      garage(kit, ...span(t, 0.6, 3.1), 2.35, '#7a5a5e', { vert: true, ribs: false, frame: '#efe9dc' });
      sdoor(kit, t(5.0), 0.02, 0.95, 2.2, WD, { panels: true, frame: '#efe9dc' });
      wallStair(kit, t(9.8), t(6.4), 3.1, 1.05, '#d8d4cc', '#5a3426', { pl: 1.4 });
      sdoor(kit, t(5.6), 3.12, 1.0, 2.25, WD, { panels: true, frame: '#efe9dc', step: null });
      for (const x of [t(4.95), t(5.6)]) { kit.box('matte', '#8a4a30', x - 0.25, x + 0.25, 3.12, 3.3, 0.6, 1.0); hedgeBox(kit, x - 0.25, x + 0.25, 3.3, 3.55, 0.6, 1.0, 'barberry', { ends: [true, true] }); }
      wd(kit, t(8.4), 3.85, 1.0, 1.3, RC, false, { shut: { type: 'roller', col: RC, closed: 0.5 } }); hood(kit, ...span(t, 7.8, 9.0), 5.25, 0.3, '#d8c8a0', { stripe: '#8a5a3a' });
      kit.box('matte', '#8a4a30', ...span(t, 7.85, 8.95), 3.75, 3.95, 0, 0.25); hedgeBox(kit, ...span(t, 7.85, 8.95), 3.95, 4.2, 0, 0.25, 'barberry', { ends: [true, true] });
      rw(kit, t(2.0), 3.85, 1.2, 1.3, RC, 0.95); plain(kit, t(5.6), 7.0, 0.6, 0.5, { mull: 0 }); pipe(kit, t(0.15), 0, H, '#6a5a50'); lampW(kit, t(4.3), 2.4);
    });
    fac(kit, R, 0, (t) => { for (const m of [2.5, 6.0, 9.2]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.5); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); } plain(kit, t(4.3), 1.2, 0.5, 0.6, { mull: 0 }); });
    fac(kit, R, 2, (t) => { for (const m of [2.2, 8.8]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.7); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.7); } });
    fac(kit, R, 1, (t) => { for (const m of [2.6, 8.0]) rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.5); sdoor(kit, t(5.5), 0.02, 0.9, 2.2, WD, { panels: true, frame: '#efe9dc' }); plain(kit, t(5.5), 7.0, 0.6, 0.5, { mull: 0 }); });
    chimney(kit, ...F.p(8.5, 8.0), H + 1.4, H + 3.2, { col: WALL, style: 'cotto', cap: '#8a5a48' });
    done('H2', [R]);
    surface(o, [rd(-170.0, FE + 0.2), rd(-186.4, FE + 0.2), F.p(-0.1, -3.4), F.p(-0.1, 11.0)], 'pavers', 0.05);
    fence(kit, col, run(-170.0, -175.8, FE), 'flatbars', { kerb: { h: 0.45, col: '#c8c2b6', w: 0.22 }, h: 0.85, col: '#5a3426', barW: 0.012, postStep: 1.6 });
    fence(kit, col, run(-180.2, -186.4, FE), 'flatbars', { kerb: { h: 0.45, col: '#c8c2b6', w: 0.22 }, h: 0.85, col: '#5a3426', barW: 0.012, postStep: 1.6 });
    for (const y of [-175.8, -180.2]) pier(kit, col, ...rd(y, FE), rdRot(y), { w: 0.18, h: 1.35, col: '#5a3426', mat: 'metal', cap: '#4a2c20' });
    gate(kit, col, rd(-175.9, FE), rd(-180.1, FE), 'bars', { h: 1.2, col: '#5a3426', leaves: 2 });
    hedgeAt(rd(-170.2, FE - 0.3), rd(-175.6, FE - 0.3), 1.6, 0.7, 'photinia');
    tree('stone', ...rd(-184.6, FE - 2.4), 8.5, 1.0, '#3a6a2e', 0.45); // pino potato a nuvole
    for (const [x, y] of [[-8.0, -170.0], [-7.2, -172.6]]) tree('pine', x, y, 12.0, 0.5, '#2f4a2a', 0.38);
    for (const [u, v, h] of [[-0.8, 2.0, 0.8], [-0.8, 10.0, 0.9], [-2.0, 6.6, 0.7]]) { const [x, y] = F.p(u, v); bush(x, y, h, 0.5, '#4a7a34'); }
    bins(kit, col, F.p(-1.2, -2.6), F.ang + Math.PI / 2, ['#2a5aa8', '#4a4e52', '#3a7a3a']);
  }

  // ==================================================== 3: casa bianca col tetto scuro, balconi con le tende grigie, fotinia sul muretto a greca
  {
    const F = frame([-16.83, -207.02], 0.195), R = F.R(0.7, 14.0, 0, 13.5), RW = F.R(0, 0.7, 6.0, 13.5), WALL = '#f0eeea', H = 6.2, RC = '#9a9c9a';
    extrude(kit, R, 0, H, 'plaster', WALL); extrude(kit, RW, 0, H, 'plaster', WALL);
    roof(kit, F.R(0, 14.0, 0, 13.5), H + 0.2 + 1.0 * 0.32, { ob: obF(F, 0, 14.0, 0, 13.5), eave: 1.0, pitch: 0.32, col: '#4e4c4a', fascia: '#3a3a38', fasciaH: 0.3, soffit: '#efede8', gutter: '#3a3a38', wall: WALL });
    const grey = (t, a, b, y) => armAwning(kit, ...span(t, a, b), y, 1.3, '#a8aaa8');
    fac(kit, RW, 3, (t, L) => { // ovest sulla via
      kit.box('matte', '#d6d4ce', ...span(t, 0, L), 0, 0.5, 0, 0.03);
      for (const m of [1.6, 5.4]) { rw(kit, t(m), 0.95, 1.1, 1.35, RC, 0.4); }
      balcony(kit, ...span(t, -0.1, L + 0.1), 3.0, 1.3, { rail: '#3a3a38', style: 'bars', slab: '#efede8' });
      for (const m of [1.6, 5.4]) fr_(kit, t(m), 3.02, 1.1, 2.25, { frame: '#efede8', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.4 } });
      grey(t, 0.2, 3.4, 5.6); grey(t, 3.8, 7.3, 5.6); pipe(kit, t(L - 0.12), 0, H, '#3a3a38');
    });
    fac(kit, R, 3, (t) => { rw(kit, t(2.4), 0.95, 1.0, 1.3, RC, 0.5); rw(kit, t(2.4), 3.85, 1.0, 1.3, RC, 0.5); });
    fac(kit, R, 0, (t, L) => { // sud verso la laterale: balcone lungo, tende grigie, garage
      kit.box('matte', '#d6d4ce', ...span(t, 0, L), 0, 0.5, 0, 0.03);
      balcony(kit, ...span(t, 0.2, 9.0), 3.0, 1.3, { rail: '#3a3a38', style: 'bars', slab: '#efede8', pots: true });
      for (const m of [2.2, 6.2]) { fr_(kit, t(m), 3.02, 1.2, 2.25, { frame: '#efede8', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.3 } }); rw(kit, t(m), 0.95, 1.1, 1.35, RC, 0.5); }
      grey(t, 0.5, 4.2, 5.6); grey(t, 4.6, 8.6, 5.6); garage(kit, ...span(t, 10.2, 12.8), 2.3, '#8a8c8a', { ribs: true, frame: '#efede8' });
      for (const m of [11.5]) rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.6); for (const m of [1.6, 4.4, 7.0, 9.8]) plain(kit, t(m), 0.12, 0.7, 0.3, { mull: 0, grate: '#2a2a2a' }); // finestrelle della taverna
    });
    fac(kit, R, 1, (t) => { for (const m of [2.5, 7.0, 11.0]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.6); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.6); } sdoor(kit, t(5.0), 0.02, 1.0, 2.3, '#5a5c5e', { glazed: true, frame: '#efede8' }); });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 6.0, 10.5]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.7); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.7); } });
    chimney(kit, ...F.p(4.5, 9.5), H + 1.2, H + 3.4, { col: WALL, style: 'slab' }); chimney(kit, ...F.p(10.0, 4.0), H + 1.2, H + 3.2, { col: WALL, style: 'slab' }); antenna(kit, ...F.p(8.0, 8.0), H + 2.2);
    done('H3', [R, RW]);
    surface(o, [rd(-186.6, FE + 0.2), rd(-213.6, FE + 0.2), F.p(17.0, -3.8), F.p(17.0, 14.8), F.p(-1.0, 14.6)], 'park', 0.04);
    surface(o, [F.p(9.6, -0.1), F.p(13.4, -0.1), F.p(13.4, -4.8), F.p(9.6, -4.8)], 'concrete', 0.05);
    const greca = (P) => { // muretto con le stecche bianche inclinate (////) e il corrimano piatto
      fence(kit, col, P, 'flatbars', { kerb: { h: 0.5, col: '#cfccc4', w: 0.25 }, h: 0.01, col: '#cfccc4' });
      for (let k = 0; k < P.length - 1; k++) { const A = P[k], Bq = P[k + 1], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]);
        for (let x = 0.1; x < L - 0.2; x += 0.16) { const g = new THREE.BoxGeometry(0.035, 0.78, 0.02); g.rotateZ(-0.72); geo(kit, 'metal', g, '#eeeeea', x + 0.25, 0.79, 0); }
        kit.box('metal', '#eeeeea', 0, L, 1.04, 1.08, -0.03, 0.03); kit.box('metal', '#eeeeea', 0, L, 0.52, 0.55, -0.02, 0.02); I(kit); } };
    greca(run(-186.6, -213.4, FE)); greca([rd(-213.4, FE), F.p(9.4, -4.9)]); greca([F.p(13.6, -4.9), F.p(17.0, -4.9)]);
    gate(kit, col, F.p(9.5, -4.9), F.p(13.5, -4.9), 'sliding', { h: 1.2, col: '#d8d8d4' });
    hedgeAt(rd(-187.0, FE - 0.35), rd(-213.0, FE - 0.35), 3.0, 1.2, 'photinia');
    hedgeAt(rd(-213.0, FE - 0.35), F.p(9.2, -5.2), 3.0, 1.2, 'photinia');
    tree('broad', ...F.p(-2.0, 9.5), 4.0, 0.7, '#8a2a2e', 0.4); tree('broad', ...F.p(-2.2, 2.0), 4.5, 0.75, '#8e2c30', 0.4); // aceri rossi giapponesi
    tree('broad', ...F.p(3.0, -2.2), 5.0, 0.8, '#cfd8b8', 0.75); // ciliegio in fiore
    bush(...F.p(15.5, 4.0), 1.4, 0.6, '#4a7234');
  }

  // ==================================================== 4-5: uffici e casa color pesca, portico, tetto basso a padiglione tutt'intorno
  {
    const F = frame([-52.13, -221.00], 0.168), PE = '#eba98a', TR = '#f2d8c6', RB = F.R(6.0, 15.5, 0, 12.7), RS = F.R(0, 6.0, 0, 1.6), RU = F.R(7.6, 14.2, 1.8, 11.0), H0 = 3.3, H1 = 6.2;
    extrude(kit, RB, 0, H0, 'plaster', PE); extrude(kit, RS, 0, 2.6, 'plaster', PE); extrude(kit, RU, H0, H1, 'plaster', PE);
    roof(kit, RB, H0 + 0.25 + 0.9 * 0.36, { ob: obF(F, 6.0, 15.5, 0, 12.7, true), eave: 0.9, pitch: 0.36, col: '#a8644a', fascia: '#5a4a40', fasciaH: 0.25, soffit: TR, gutter: '#5a4a40', wall: PE });
    roof(kit, RU, H1 + 0.2 + 0.9 * 0.34, { ob: obF(F, 7.6, 14.2, 1.8, 11.0, true), eave: 0.9, pitch: 0.34, col: '#a8644a', fascia: '#5a4a40', fasciaH: 0.25, soffit: TR, gutter: '#5a4a40', wall: PE });
    flatRoof(kit, RS, 2.6, { over: 0.1, th: 0.15, top: '#8a8682', fascia: TR });
    fac(kit, RB, 1, (t, L) => { // est sul piazzale: portico rientrato con i pilastri e le porte a vetri
      // il portico sporge sotto la gronda: pavimento, pilastri sul filo, travata chiara; in fondo il muro rosa con le porte a vetri
      kit.box('matte', '#d8d4cc', ...span(t, 0, L), 0, 0.14, 0, 1.15);
      for (const m of [2.8, 4.6, 8.4, 10.2]) { const [p, q] = span(t, m - 0.72, m + 0.72); kit.box('metal', '#3a3d40', p - 0.05, q + 0.05, 0.14, 2.55, 0, 0.04); kit.box('glass', '#46525a', p, q, 0.18, 2.5, 0.04, 0.05); kit.box('metal', '#3a3d40', (p + q) / 2 - 0.03, (p + q) / 2 + 0.03, 0.18, 2.5, 0.04, 0.06); }
      kit.box('matte', '#3a3d40', ...span(t, 5.4, 5.6), 1.4, 1.9, 0.02, 0.04);
      for (const m of [0.25, 6.3, 12.4]) kit.box('plaster', PE, t(m) - 0.25, t(m) + 0.25, 0.14, H0, 0.7, 1.1); // pilastri sul filo
      kit.box('plaster', TR, ...span(t, 0, L), 2.7, H0, 0.04, 1.12); kit.box('plaster', shade(TR, 0.92), ...span(t, 0, L), 2.68, 2.7, 0.04, 1.1); tp(kit.base, t(6.3), 2.0, 1.11, 0.35, 0.25, tx.label('STUDIO', { bg: '#f4f2ee', fg: '#3a4a6a', font: 'bold 30px Arial' }));
      lampW(kit, t(3.7), 2.3); lampW(kit, t(9.3), 2.3); kit.box('metal', '#ffffff', ...span(t, 11.2, 11.5), 1.5, 1.8, 0.04, 0.06); // targhetta del parcheggio
    });
    fac(kit, RU, 1, (t, L) => { for (const m of [1.6, 4.6, 7.6]) rw(kit, t(m), 3.85, 1.0, 1.3, '#efe0d0', 0.2); });
    fac(kit, RU, 0, (t) => { rw(kit, t(3.3), 3.85, 1.0, 1.3, '#efe0d0', 0.2); });
    fac(kit, RU, 2, (t) => { for (const m of [1.8, 4.8]) rw(kit, t(m), 3.85, 1.0, 1.3, '#efe0d0', 0.2); });
    fac(kit, RB, 0, (t) => { for (const m of [2.0, 5.5, 8.0]) rw(kit, t(m), 0.95, 1.1, 1.3, '#efe0d0', 0.2); });
    fac(kit, RB, 2, (t) => { for (const m of [2.0, 5.0]) rw(kit, t(m), 0.95, 1.1, 1.3, '#efe0d0', 0.2); sdoor(kit, t(7.8), 0.02, 1.0, 2.3, '#3a3d40', { glazed: true, frame: '#3a3d40' }); });
    chimney(kit, ...F.p(9.0, 9.5), H1 + 0.8, H1 + 2.6, { col: PE, style: 'cotto', cap: '#a8644a' });
    done('H4', [RB, RS]);
    // 5: casa pesca dietro, coi balconi, la terrazza e il giardino ribassato
    const G = frame([-57.77, -222.05], 0.183), R5 = G.R(0, 5.8, 1.5, 12.4), R5b = G.R(0, 11.8, 0, 1.6), R5c = G.R(5.8, 11.8, 1.5, 12.4);
    extrude(kit, R5, 0, 6.0, 'plaster', PE); extrude(kit, R5c, 0, 3.2, 'plaster', PE); extrude(kit, R5b, 0, 3.2, 'plaster', PE);
    roof(kit, R5, 6.0 + 0.2 + 0.8 * 0.36, { ob: obF(G, 0, 5.8, 1.5, 12.4, true), eave: 0.8, pitch: 0.36, col: '#a8644a', fascia: '#5a4a40', fasciaH: 0.25, soffit: TR, wall: PE });
    flatRoof(kit, G.R(5.8, 11.8, 0, 12.4), 3.2, { over: 0.15, th: 0.18, top: '#b06a50', fascia: TR, parapet: 0.02 });
    fac(kit, R5, 1, (t, L) => { for (const m of [2.5, 6.0, 9.0]) fr_(kit, t(m), 3.22, 1.0, 2.2, { frame: '#efe0d0', glass: '#2a3036', shut: { type: 'roller', col: '#efe0d0', closed: 0.3 } }); });
    fac(kit, G.R(5.8, 11.8, 0, 12.4), 2, (t, L) => { rail(kit, ...span(t, 0, L), 3.4, 0.05, 1.0, '#2e2e2c', 'bars'); });
    fac(kit, G.R(5.8, 11.8, 0, 12.4), 1, (t, L) => { rail(kit, ...span(t, 0, L), 3.4, 0.05, 1.0, '#2e2e2c', 'bars'); for (const m of [2.5, 6.0, 9.5]) rw(kit, t(m), 0.95, 1.1, 1.3, '#efe0d0', 0.3); });
    fac(kit, R5, 3, (t) => { for (const m of [3.0, 8.0]) { rw(kit, t(m), 0.95, 1.0, 1.3, '#efe0d0', 0.3); rw(kit, t(m), 3.85, 1.0, 1.3, '#efe0d0', 0.3); } });
    fac(kit, R5, 2, (t) => { balcony(kit, ...span(t, 0.5, 5.3), 3.0, 1.1, { rail: '#2e2e2c', style: 'bars', slab: TR }); fr_(kit, t(2.9), 3.02, 1.0, 2.2, { frame: '#efe0d0', glass: '#2a3036', shut: { type: 'roller', col: '#efe0d0', closed: 0.3 } }); sdoor(kit, t(2.9), 0.02, 1.0, 2.2, '#3a3d40', { glazed: true }); });
    done('H5', [R5, R5b, R5c]);
    // piazzale di autobloccanti aperto, muro di pannelli e fotinia a nord, rampa ribassata a sud col cancello a raggiera
    surface(o, [rd(-195.8, FW), rd(-226.4, FW), F.p(15.5, -1.5), F.p(15.5, 13.5)], 'pavers', 0.05);
    surface(o, [G.p(-1.0, 13.2), G.p(12.6, 13.2), G.p(12.6, 12.5), G.p(-1.0, 12.5)], 'grass', 0.04);
    surface(o, [G.p(-2.0, -0.2), F.p(15.5, -1.5), rd(-226.4, FW), [-48.6, -230.0], G.p(-2.0, -3.0)], 'concrete', 0.05);
    { const A = rd(-226.4, FW), Bq = rd(-229.6, FW); gate(kit, col, A, Bq, 'bars', { h: 1.3, col: '#55595c' }); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]); const L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
      for (let k = 0; k < 11; k++) { const a = (Math.PI * (k + 0.5)) / 11, g = new THREE.BoxGeometry(0.03, 1.0, 0.025); g.translate(0, 0.5, 0); g.rotateZ(a - Math.PI / 2); geo(kit, 'metal', g, '#3e4246', L / 2, 0.1, 0.02); } I(kit); }
    for (const y of [-226.3, -229.7]) pier(kit, col, ...rd(y, FW), rdRot(y), { w: 0.35, h: 1.5, col: '#d8d2c6', box: y > -227 });
    tree('broad', ...G.p(4.0, -2.0), 3.6, 0.7, '#8a2a2e', 0.4); bush(...G.p(8.0, -1.8), 1.0, 0.6, '#4a7234'); bush(...G.p(10.5, -1.6), 0.9, 0.6, '#c86a7a', 0.6);
    hedgeAt(rd(-196.0, FW + 0.15), [-44.0, -197.3], 4.0, 1.4, 'photinia');
    for (const [y, c] of [[-209.0, '#3a4a5a'], [-213.0, '#f2f2f0']]) carAt(y, FW + 4.2, c, false);
  }

  // ==================================================== 6: palazzina crema col bar al piano terra e la scala esterna a nord
  {
    const F = frame([-48.48, -244.81], 0.166), R = F.R(0, 17.7, 0, 12.4), RN = F.R(0, 7.9, 12.4, 14.8), CR = '#ecdcb8', RED = '#c4523c', H = 9.0, RC = '#7a2a30';
    extrude(kit, R, 0, H, 'plaster', CR); extrude(kit, RN, 0, 6.0, 'plaster', CR);
    roof(kit, F.R(0, 17.7, 0, 12.4), H + 0.2 + 1.0 * 0.36, { ob: obF(F, 0, 17.7, 0, 12.4), gable: true, eave: 1.0, pitch: 0.36, col: '#9a5a44', fascia: '#7a5236', soffit: '#a8784e', wall: CR, rafters: '#6a4630' });
    flatRoof(kit, RN, 6.0, { over: 0.15, th: 0.18, top: '#8a8682', fascia: '#efe6d2' });
    fac(kit, R, 1, (t, L) => { // est sulla via (12.4 m, da sud a nord): ingresso con la tettoietta, poi il bar fino all'angolo nord
      const B0 = 3.9; // inizio del bar
      kit.box('plaster', RED, ...span(t, B0, L), 0, 2.9, 0, 0.05); kit.box('matte', '#a8432e', ...span(t, 0, L), 0, 0.3, 0, 0.07);
      for (const x of [B0 + 0.15, 7.4, 9.0, L - 0.15]) kit.box('brick', '#ffffff', t(x) - 0.22, t(x) + 0.22, 0, 2.9, 0, 0.12); // pilastrini di mattoni
      for (const [m, w] of [[5.7, 2.7], [10.7, 2.4]]) { const [a, b] = span(t, m - w / 2, m + w / 2); kit.box('matte', '#efe9dc', a - 0.08, a, 0.55, 2.5, 0.05, 0.1); kit.box('matte', '#efe9dc', b, b + 0.08, 0.55, 2.5, 0.05, 0.1); kit.box('matte', '#efe9dc', a, b, 2.42, 2.5, 0.05, 0.1); kit.box('matte', '#efe9dc', a, b, 0.55, 0.63, 0.05, 0.12); kit.box('glass', '#3a464c', a, b, 0.63, 2.42, 0.05, 0.06); kit.box('matte', '#efe9dc', a, b, 1.72, 1.77, 0.06, 0.08); kit.box('matte', '#efe9dc', (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, 0.63, 2.42, 0.06, 0.08); }
      { const [a, b] = span(t, 7.65, 8.75); kit.box('dark', '#2a2420', a, b, 0, 2.5, 0.05, 0.06); sdoor(kit, t(8.2), 0.06, 0.95, 2.3, '#5a3424', { glazed: true, frame: '#5a3424', step: null }); kit.box('brick', '#ffffff', a - 0.1, b + 0.1, 2.5, 2.9, 0.05, 0.12); }
      tp(kit.base, t(5.0), 2.05, 0.065, 0.6, 0.18, tx.label('APERTO', { bg: '#1a1a1a', fg: '#ff4a3a', font: 'bold 60px Arial' }));
      pent(kit, ...span(t, B0 - 0.3, L), 3.25, 1.4, '#9a4a3a', '#5a3a26', { brackets: [t(B0), t(6.6), t(9.3), t(L - 0.2)] });
      shopSign(kit.base, t(8.2), 3.9, 0.04, 2.2, 0.45, 'BAR', { bg: '#7a2a20', fg: '#f2d48a', font: 'italic bold 70px Georgia' });
      sdoor(kit, t(1.6), 0.02, 1.1, 2.3, '#6a4630', { glazed: true, frame: '#efe9dc' });
      pent(kit, ...span(t, 0.5, 2.8), 2.95, 1.1, '#9a4a3a', '#5a3a26', { brackets: [t(0.7), t(2.6)] });
      ac(kit, t(3.1), 0.4);
      for (const y of [3.85, 6.8]) for (const m of [1.6, 4.6, 7.6, 10.6]) { if (y > 6 || m < 7) rw(kit, t(m), y, 1.0, 1.35, RC, 0.55 + 0.3 * Math.sin(m * 3 + y)); }
      for (const m of [7.6, 10.6]) { fr_(kit, t(m), 3.62, 1.0, 2.25, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.6 } }); balcony(kit, ...span(t, m - 0.75, m + 0.75), 3.6, 0.5, { rail: '#e8e8e4', style: 'bars', slab: '#efe9dc' }); }
      pipe(kit, t(0.12), 0, H, '#6a5a4a'); pipe(kit, t(L - 0.12), 0, H, '#6a5a4a');
    });
    fac(kit, RN, 1, (t, L) => { wallStair(kit, t(-0.2), t(L - 1.3), 3.2, 1.0, '#d8d0c0', '#2e2e2c', { pl: 1.2 }); sdoor(kit, t(L - 0.6), 3.22, 0.9, 2.2, '#6a4630', { panels: true, step: null }); });
    fac(kit, R, 3, (t) => { for (const y of [0.95, 3.85, 6.8]) for (const m of [2.0, 6.2, 10.4]) rw(kit, t(m), y, 1.0, 1.35, RC, 0.6); });
    fac(kit, R, 0, (t) => { for (const y of [0.95, 3.85, 6.8]) for (const m of [3.0, 9.0, 14.5]) rw(kit, t(m), y, 1.0, 1.35, RC, 0.5); });
    fac(kit, RN, 2, (t) => { for (const m of [2.0, 5.8]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.6); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); } });
    chimney(kit, ...F.p(4.0, 8.0), H + 1.2, H + 3.0, { col: CR, style: 'cotto', cap: '#9a5a44' }); chimney(kit, ...F.p(13.0, 4.0), H + 1.2, H + 3.0, { col: CR, style: 'cotto', cap: '#9a5a44' }); antenna(kit, ...F.p(9.0, 6.0), H + 2.4);
    done('H6', [R, RN]);
    surface(o, [rd(-230.0, FW), rd(-252.4, FW), F.p(17.7, -1.6), F.p(17.7, 15.0)], 'pavers', 0.05);
    // tavoli di legno davanti al bar
    for (const v of [9.8, 12.6]) { const [x, y] = F.p(19.4, v); kit.base = new THREE.Matrix4().makeRotationY(F.ang + Math.PI / 2).setPosition(x, 0, -y); kit.box('matte', '#8a6440', -0.9, 0.9, 0.72, 0.78, -0.4, 0.4); for (const z of [-0.65, 0.65]) kit.box('matte', '#8a6440', -0.9, 0.9, 0.42, 0.47, z - 0.15, z + 0.15); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.06, 0.95, 1.6); g.rotateX(0.55 * s); geo(kit, 'matte', g, '#6a4a30', s * 0.75, 0.4, 0); } I(kit); col.addPolygon(boxPolyRot(x, -y, 0.9, 0.9, F.ang + Math.PI / 2), 0.8); }
    fence(kit, col, run(-246.8, -252.4, FW), 'flatbars', { kerb: { h: 0.45, col: '#c8c2b6', w: 0.22 }, h: 0.9, col: '#2a2a2a', barW: 0.012, postStep: 1.8 });
    pier(kit, col, ...rd(-246.6, FW), rdRot(-246.6), { w: 0.4, h: 1.5, col: '#ffffff', mat: 'brick', cap: '#cfc8bc' });
    bins(kit, col, F.p(18.8, 1.0), F.ang + Math.PI / 2, ['#2a5aa8', '#4a4e52', '#3a7a3a']);
    for (const [y, c] of [[-236.5, '#c43a30'], [-239.5, '#b8bcc0'], [-242.5, '#c8ccd0'], [-245.6, '#2e4a8a']]) carAt(y, FW + 3.4, c, false);
    tree('broad', ...rd(-228.8, FW + 3.0), 4.0, 0.75, '#8a2a2e', 0.4); // acero rosso all'angolo
  }
  // 7: palazzina bianca dietro, sulla laterale
  {
    const F = frame([15.80, -233.90], 0.158), R = F.R(0, 13.4, 0, 16.0), WALL = '#efebe2', H = 8.8, RC = '#7a5a3c';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.9 * 0.3, { ob: obF(F, 0, 13.4, 0, 16.0, true), eave: 0.9, pitch: 0.3, col: '#9a5c44', fascia: '#efe9dc', soffit: '#f2ede2', gutter: '#8a7a6a', wall: WALL });
    for (const k of [0, 1, 2, 3]) fac(kit, R, k, (t, L) => { for (const y of [0.95, 3.85, 6.75]) for (let m = 2.0; m < L - 1; m += 3.4) rw(kit, t(m), y, 1.0, 1.35, RC, 0.4 + 0.4 * ((m * 7 + y) % 1)); if (k === 3 || k === 2) for (const y of [3.0, 5.9]) balcony(kit, ...span(t, 1.0, L - 1.0), y, 1.0, { rail: '#3a3a38', style: 'bars', slab: '#efe9dc' }); });
    done('H7', [R]);
  }

  // ==================================================== 8-9: casa lilla col timpano sulla via, loggia col balcone, tenda grigia, ligustro e due tuie dorate
  {
    const F = frame([-12.59, -242.25], 0.175), R = F.R(0, 8.3, 0, 12.1), G = frame([-4.40, -240.60], 0.178), R8 = G.R(0, 4.3, 0, 12.3), LI = '#dccdcb', H = 6.0, RC = '#a8a6a2';
    // la loggia (v 0.4-6.0, profonda 1.3) è un vuoto vero nel volume
    extrude(kit, F.R(1.3, 8.3, 0, 12.1), 0, H, 'plaster', LI); extrude(kit, F.R(0, 1.3, 0, 0.4), 0, H, 'plaster', LI); extrude(kit, F.R(0, 1.3, 6.0, 12.1), 0, H, 'plaster', LI); extrude(kit, F.R(0, 1.3, 0.4, 6.0), H - 0.4, H, 'plaster', LI);
    extrude(kit, R8, 0, 5.2, 'plaster', LI);
    roof(kit, F.R(-0.7, 8.3, 0, 12.1), H + 0.2 + 0.75 * 0.42, { ob: obF(F, -0.7, 8.3, 0, 12.1), gable: true, eave: 0.75, pitch: 0.42, col: '#8e5e4e', fascia: '#5a4a44', soffit: '#ece4e2', wall: LI });
    roof(kit, R8, 5.2 + 0.2 + 0.5 * 0.3, { ob: obF(G, 0, 4.3, 0, 12.3, true), eave: 0.5, pitch: 0.3, col: '#8e5e4e', fascia: '#5a4a44', wall: LI });
    fac(kit, R, 3, (t, L) => { // ovest sulla via (x da sud a nord): loggia a sud coi pilastri e il balcone nero, tenda grigia a nord
      kit.box('matte', '#bdb2b0', ...span(t, 0, L), 0, 0.4, 0, 0.03);
      const [a, b] = span(t, 0.4, 6.0); kit.box('plaster', shade(LI, 0.9), a, b, 0, H - 0.4, -1.3, -1.28); // fondo della loggia
      for (const m of [0.4, 6.0]) kit.box('plaster', LI, t(m) - 0.2, t(m) + 0.2, 0, H - 0.4, -0.05, 0.12);
      kit.box('plaster', LI, a, b, 2.85, 3.05, -1.3, 0.1); kit.box('plaster', LI, a, b, H - 0.7, H - 0.4, -1.3, 0.12);
      rail(kit, a, b, 3.05, 0.02, 1.0, '#2a2a2a', 'bars');
      sdoor(kit, t(2.0), 0.02, 0.95, 2.25, '#3a3d40', { glazed: true, frame: '#3a3d40', recess: -1.27 }); fr_(kit, t(2.3), 3.05, 1.0, 2.2, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.3 }, recess: -1.25 });
      rw(kit, t(4.7), 0.95, 1.1, 1.35, '#6a4630', 0.2, { recess: -1.25 }); rw(kit, t(4.6), 3.85, 0.9, 1.3, RC, 0.4, { recess: -1.25 });
      rw(kit, t(9.3), 0.95, 1.3, 1.35, RC, 0.1); armAwning(kit, ...span(t, 7.8, 10.9), 2.75, 1.4, '#dcdad6');
      rw(kit, t(9.3), 3.85, 1.0, 1.35, RC, 0.3); for (let k = 0; k < 3; k++) kit.box('dark', '#2a2622', t(4.0) - 0.06, t(4.0) + 0.06, 6.6 + k * 0.25, 6.75 + k * 0.25, -0.01, 0.005); // feritoie del sottotetto
    });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 6.0]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.4); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.4); } });
    fac(kit, R, 0, (t) => { for (const m of [2.5, 8.5]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.6); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.6); } ac(kit, t(5.5), 3.4); });
    fac(kit, R8, 2, (t) => { rw(kit, t(2.0), 0.95, 0.9, 1.25, RC, 0.5); rw(kit, t(2.0), 3.6, 0.9, 1.25, RC, 0.5); });
    fac(kit, R8, 1, (t) => { for (const m of [2.5, 7.0, 10.5]) rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.5); });
    chimney(kit, ...F.p(5.5, 9.0), H + 1.2, H + 3.0, { col: LI, style: 'slab' });
    done('H9', [R]); done('H8', [R8]);
    // ligustro potato su muretto, cancelletto grigio, due tuie dorate agli angoli, verde sulla laterale
    surface(o, [rd(-226.0, FE + 0.2), rd(-246.4, FE + 0.2), F.p(14.0, -4.0), F.p(14.0, 17.0)], 'park', 0.04);
    fence(kit, col, run(-226.1, -234.8, FE), 'flatbars', { kerb: { h: 0.35, col: '#cfcac0', w: 0.25 }, h: 0.01, col: '#cfcac0' });
    fence(kit, col, run(-236.0, -246.4, FE), 'flatbars', { kerb: { h: 0.35, col: '#cfcac0', w: 0.25 }, h: 0.01, col: '#cfcac0' });
    gate(kit, col, rd(-234.9, FE), rd(-235.9, FE), 'bars', { h: 1.1, col: '#8a8e90' });
    for (const y of [-234.8, -236.0]) pier(kit, col, ...rd(y, FE), rdRot(y), { w: 0.4, h: 1.3, col: '#e6e2da', box: y < -235 });
    hedgeAt(rd(-226.1, FE - 0.1), rd(-234.7, FE - 0.1), 1.25, 0.7, 'box'); hedgeAt(rd(-236.1, FE - 0.1), rd(-246.4, FE - 0.1), 1.25, 0.7, 'box');
    { const P = [rd(-226.0, FE), F.p(-0.4, 14.6), F.p(13.5, 15.3)]; fence(kit, col, P, 'flatbars', { kerb: { h: 0.35, col: '#cfcac0', w: 0.25 }, h: 0.01, col: '#cfcac0' }); hedgeAt(P[1], P[0], 1.25, 0.7, 'box', 0.15); hedgeAt(P[2], P[1], 1.25, 0.7, 'box', 0.15); }
    tree('pine', ...rd(-226.8, FE - 1.4), 6.5, 0.85, '#b8b23a', 0.62); tree('pine', ...rd(-245.4, FE - 1.4), 7.0, 0.85, '#b8b23a', 0.62); // tuie dorate
    bush(...F.p(-1.5, 5.0), 1.8, 0.9, '#4e7a34'); tree('broad', ...F.p(3.0, 14.0), 5.0, 0.7, '#e8e8e0', 0.8); bush(...F.p(8.0, 14.0), 1.4, 0.7, '#8a2a2e', 0.45);
  }
  // 10: casetta dietro la 13 (intonaco grigio, tetto a una falda)
  {
    const F = frame([6.50, -250.08], 0.165), R = F.R(0.2, 5.9, 0, 11.6), WALL = '#d6d2c8', H = 5.6;
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.15 + 0.5 * 0.3, { ob: obF(F, 0.2, 5.9, 0, 11.6, true), gable: true, eave: 0.5, pitch: 0.3, col: '#8a5a48', fascia: '#5a4a44', wall: WALL });
    for (const k of [1, 3]) fac(kit, R, k, (t) => { for (const m of [2.5, 6.0, 9.5]) { rw(kit, t(m), 0.95, 0.9, 1.2, '#6a6a66', 0.5); rw(kit, t(m), 3.6, 0.9, 1.2, '#6a6a66', 0.5); } });
    done('H10', [R]);
  }

  // ==================================================== 11: palazzina crema coi garage fra le lesene di mattoni, balcone lungo a volute, tende color mattone
  {
    const F = frame([-37.32, -268.60], 0.161), R = F.R(0, 11.9, 0, 11.8), CR = '#e9d7a8', H = 9.2, RC = '#7a2a30', IR = '#8a4a30';
    extrude(kit, R, 0, H, 'plaster', CR);
    roof(kit, R, H + 0.2 + 0.9 * 0.32, { ob: obF(F, 0, 11.9, 0, 11.8), eave: 0.9, pitch: 0.32, col: '#9a5c44', fascia: '#efe6cc', soffit: '#f2ead4', gutter: '#8a7a6a', wall: CR });
    const tende = (t, m, y, w) => armAwning(kit, ...span(t, m - w / 2 - 0.05, m + w / 2 + 0.05), y + 1.6, 0.75, '#b0503a');
    fac(kit, R, 1, (t, L) => { // est sulla via: due garage fra pilastri di mattoni, portoni di legno, balcone lungo
      for (const [a, b] of [[0.3, 1.0], [3.9, 4.5], [7.2, 7.8], [L - 0.7, L]]) kit.box('brick', '#ffffff', ...span(t, a, b), 0, 2.8, 0, 0.06);
      garage(kit, ...span(t, 1.0, 3.9), 2.55, '#b07a4a', { frame: null }); garage(kit, ...span(t, 7.8, L - 0.7), 2.55, '#b07a4a', { frame: null });
      sdoor(kit, t(5.0), 0.02, 0.95, 2.35, '#6a3a22', { panels: true, frame: '#e8dcbc' }); sdoor(kit, t(6.4), 0.02, 0.95, 2.35, '#b0683a', { glazed: true, frame: '#e8dcbc' });
      kit.box('matte', '#e0cc98', ...span(t, 0, L), 2.8, 3.0, 0, 0.15);
      balcony(kit, ...span(t, 0.1, L - 0.1), 3.0, 1.15, { rail: IR, style: 'bars', slab: '#e8dcbc' });
      for (const m of [2.2, 2.6, 3.0, 6.4, 6.8]) { kit.box('matte', '#b0583a', t(m) - 0.12, t(m) + 0.12, 4.02, 4.22, 1.0, 1.2); kit.box('leaf', '#4e8a34', t(m) - 0.15, t(m) + 0.15, 4.22, 4.45, 0.97, 1.23); }
      for (const m of [2.2, 5.6, 9.4]) { fr_(kit, t(m), 3.02, 1.0, 2.25, { frame: '#efe6cc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.5 } }); tende(t, m, 3.02 + 0.65, 1.0); }
      for (const m of [2.2, 5.6, 9.4]) { rw(kit, t(m), 6.75, 1.0, 1.35, RC, 0.4); tende(t, m, 6.75, 1.0); }
      pipe(kit, t(0.12), 0, H, '#7a6a5a');
    });
    for (const k of [0, 2]) fac(kit, R, k, (t, L) => { for (const y of [0.95, 3.85, 6.75]) for (const m of [2.2, 6.0, 9.6]) rw(kit, t(m), y, 0.9, 1.3, RC, 0.5); if (k === 0) balcony(kit, ...span(t, 4.6, 7.4), 3.0, 0.9, { rail: IR, style: 'greca', slab: '#e8dcbc' }); });
    fac(kit, R, 3, (t) => { for (const y of [3.85, 6.75]) for (const m of [3.0, 8.8]) rw(kit, t(m), y, 0.9, 1.3, RC, 0.6); sdoor(kit, t(5.9), 0.02, 1.0, 2.3, '#6a3a22', { panels: true }); });
    chimney(kit, ...F.p(3.0, 6.0), H + 1.0, H + 2.8, { col: CR, style: 'cotto', cap: '#9a5c44' }); antenna(kit, ...F.p(8.0, 6.0), H + 2.0);
    done('H11', [R]);
    surface(o, [rd(-252.6, FW), rd(-270.4, FW), F.p(11.9, -1.8), F.p(11.9, 13.6)], 'pavers', 0.05);
    fence(kit, col, run(-252.8, -258.2, FW), 'flatbars', { kerb: { h: 0.5, col: '#cfc6b4', w: 0.24 }, h: 0.95, col: IR, barW: 0.012, postStep: 1.6 });
    fence(kit, col, run(-265.2, -270.4, FW), 'flatbars', { kerb: { h: 0.5, col: '#cfc6b4', w: 0.24 }, h: 0.95, col: IR, barW: 0.012, postStep: 1.6 });
    for (const y of [-258.2, -265.2]) pier(kit, col, ...rd(y, FW), rdRot(y), { w: 0.3, h: 1.6, col: '#ffffff', mat: 'brick', cap: '#cfc6b4' });
    { const A = rd(-258.3, FW), Bq = rd(-265.1, FW); gate(kit, col, A, Bq, 'bars', { h: 1.35, col: IR, leaves: 2 }); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]); const L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
      for (let k = 0; k < 12; k++) { const x0 = (L * k) / 12, x1 = (L * (k + 1)) / 12, yy = (x) => 1.4 + 0.25 * Math.abs(Math.sin((Math.PI * 2 * x) / L)); const gg = new THREE.BoxGeometry(x1 - x0 + 0.02, 0.04, 0.03); gg.rotateZ(Math.atan2(yy(x1) - yy(x0), x1 - x0)); geo(kit, 'metal', gg, IR, (x0 + x1) / 2, (yy(x0) + yy(x1)) / 2, 0); } I(kit); }
    for (const [y, c] of [[-256.0, '#2e5ab0'], [-262.0, '#e8e8e6']]) carAt(y, FW + 2.8, c, false);
  }
  // 12: garage lunghi dietro la 11 (tetto piano, basculanti)
  {
    const F = frame([-44.49, -273.84], 0.193), R = F.R(0, 4.4, 0, 17.7), H = 2.8, WALL = '#dcd6ca';
    extrude(kit, R, 0, H, 'plaster', WALL); flatRoof(kit, R, H, { over: 0.25, th: 0.15, top: '#6a6a66', fascia: '#c8c2b4' });
    fac(kit, R, 1, (t, L) => { for (let m = 0.4; m < L - 2.5; m += 2.9) garage(kit, ...span(t, m, m + 2.4), 2.2, '#9a9e9e', { ribs: true, frame: '#e8e4dc' }); });
    done('H12', [R]);
  }

  // ==================================================== 13: casa bianca a due corpi, scuri verdi, tende a righe verdi, edera, cancelli grigi
  {
    const F = frame([-6.68, -270.69], 0.183), RS = F.R(0, 10.8, 0, 8.4), RN = F.R(0, 10.8, 8.4, 16.6), RA = F.R(10.8, 15.9, 0, 3.8), RB = F.R(10.8, 15.9, 13.0, 16.6), WALL = '#f0eeea', H = 6.0, GR = '#2f6048';
    for (const R of [RS, RN]) extrude(kit, R, 0, H, 'plaster', WALL); for (const R of [RA, RB]) extrude(kit, R, 0, 3.0, 'plaster', WALL);
    roof(kit, F.R(-0.8, 10.8, 0, 8.4), H + 0.2 + 0.8 * 0.4, { ob: obF(F, -0.8, 10.8, 0, 8.4), gable: true, eave: 0.8, pitch: 0.4, col: '#8a5a48', fascia: '#5a4a44', soffit: '#ece8e0', wall: WALL });
    roof(kit, F.R(-0.8, 10.8, 8.4, 16.6), H + 0.4 + 0.8 * 0.4, { ob: obF(F, -0.8, 10.8, 8.4, 16.6), gable: true, eave: 0.8, pitch: 0.4, col: '#8a5a48', fascia: '#5a4a44', soffit: '#ece8e0', wall: WALL });
    for (const R of [RA, RB]) flatRoof(kit, R, 3.0, { over: 0.1, th: 0.15, top: '#8a8682', fascia: '#e8e4dc' });
    const sh = (t, m, y, w = 0.95, h = 1.3) => rw(kit, t(m), y, w, h, GR, 0.3 + 0.5 * ((m * 7 + y) % 1)); // tapparelle verdi
    const ivyBox = (t, a, b, y, d) => { const [p, q] = span(t, a, b); kit.box('plaster', WALL, p, q, y - 0.2, y, 0, d); const M0 = kit.base; kit.base = M0.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)); hedgeBox(kit, p, q, 0, 0.95, d - 0.3, d + 0.05, 'ivy', { ends: [true, true] }); kit.base = M0; };
    fac(kit, RS, 3, (t, L) => { // ovest sulla via, corpo sud: vetrina con la tenda a righe, scala esterna verso sud con l'edera
      { const [a, b] = span(t, 3.4, 7.6); shopWin(kit, a, b, 0.3, 2.4, GR); hood(kit, a - 0.1, b + 0.1, 2.85, 0.55, '#f2f0ea', { stripe: GR }); }
      wallStair(kit, t(3.2), t(0.6), 3.0, 0.95, '#e6e2da', null, { pl: 0.9 }); hedgeBox(kit, ...span(t, 0.6, 3.2), 0.3, 2.8, 0.85, 1.05, 'ivy', { ends: [true, true] });
      sdoor(kit, t(1.0), 3.02, 0.95, 2.2, GR, { panels: true, frame: '#efede8', step: null }); ivyBox(t, -0.3, 2.2, 4.3, 0.9);
      sh(t, 5.5, 3.85); sh(t, 8.8, 3.85); lattice(kit, t(5.4), 6.4, 1.3, 0.5, '#e8e4dc'); pipe(kit, t(L - 0.1), 0, H, '#6a6a66');
    });
    fac(kit, RN, 3, (t, L) => { // corpo nord: vetrina, porta verde, balconcino con l'edera
      { const [a, b] = span(t, 0.8, 4.6); shopWin(kit, a, b, 0.3, 2.4, GR, '#3a464c', false); hood(kit, a - 0.1, b + 0.1, 2.85, 0.55, '#f2f0ea', { stripe: GR }); }
      sdoor(kit, t(6.0), 0.02, 0.95, 2.3, GR, { panels: true, frame: '#efede8' }); sh(t, 7.4, 0.95, 0.8, 1.2);
      ivyBox(t, 0.6, 3.8, 3.2, 0.9); sh(t, 2.2, 3.85); sh(t, 6.0, 3.85); lattice(kit, t(4.1), 6.6, 1.3, 0.5, '#e8e4dc');
    });
    for (const R of [RS, RN]) { fac(kit, R, 1, (t) => { sh(t, 2.0, 3.85, 0.9); sh(t, 6.0, 3.85, 0.9); }); }
    fac(kit, RS, 0, (t) => { sh(t, 3.0, 0.95); sh(t, 3.0, 3.85); sh(t, 7.5, 3.85); garage(kit, ...span(t, 6.4, 8.8), 2.3, '#8a8c8a', { ribs: true, frame: '#efede8' }); });
    fac(kit, RN, 2, (t) => { sh(t, 2.5, 0.95); sh(t, 2.5, 3.85); sh(t, 7.0, 3.85); });
    chimney(kit, ...F.p(5.0, 4.0), H + 1.4, H + 3.4, { col: WALL, style: 'cotto', cap: '#8a5a48' }); antenna(kit, ...F.p(5.0, 12.0), H + 2.0);
    done('H13', [RS, RN, RA, RB]);
    // fronte: muretti bianchi con i pannelli grigi a rombo, prati piccoli, cancello grigio carraio, tuia dorata all'angolo nord
    surface(o, [rd(-246.6, FE + 0.2), rd(-273.0, FE + 0.2), F.p(-0.2, -2.2), F.p(-0.2, 18.4)], 'park', 0.04);
    surface(o, [rd(-266.0, FE + 0.2), rd(-271.8, FE + 0.2), F.p(-0.1, 0.4), F.p(-0.1, 4.4)], 'pavers', 0.05);
    const wall = (y0, y1) => fence(kit, col, run(y0, y1, FE), 'flatbars', { kerb: { h: 0.6, col: '#f0eeea', w: 0.22 }, h: 0.6, col: '#6e7276', barW: 0.01, postStep: 1.4 });
    wall(-247.0, -252.6); wall(-253.8, -259.4); wall(-260.6, -265.8);
    for (const [y0, y1] of [[-252.6, -253.8], [-259.4, -260.6]]) { gate(kit, col, rd(y0, FE), rd(y1, FE), 'sliding', { h: 1.25, col: '#6e7276' }); }
    for (const y of [-247.0, -252.6, -253.8, -259.4, -260.6, -265.8, -272.0]) pier(kit, col, ...rd(y, FE), rdRot(y), { w: 0.32, h: 1.35, col: '#f0eeea', box: y === -252.6 });
    gate(kit, col, rd(-265.9, FE), rd(-271.9, FE), 'sliding', { h: 1.5, col: '#6e7276' });
    hedgeAt(F.p(-0.5, 18.2), rd(-246.8, FE), 1.2, 0.6, 'box'); tree('pine', ...rd(-247.8, FE - 1.6), 6.8, 1.0, '#b8b23a', 0.6);
    for (const [u, v] of [[-1.5, 6.0], [-1.5, 10.5], [-1.5, 14.0]]) bush(...F.p(u, v), 0.8, 0.5, '#5a8a3a');
    tree('broad', ...F.p(-2.5, 1.5), 5.5, 0.85, '#4e7a34');
  }
  // 14: casa bassa dietro la 15
  {
    const F = frame([-50.15, -286.51], 0.186), R = F.R(0, 8.5, 0, 11.4), R2 = F.R(8.5, 15.2, 1.4, 10.5), WALL = '#e8e0d0', H = 5.6;
    extrude(kit, R, 0, H, 'plaster', WALL); extrude(kit, R2, 0, 3.0, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.6 * 0.36, { ob: obF(F, 0, 8.5, 0, 11.4, true), eave: 0.6, pitch: 0.36, col: '#9a5c44', fascia: '#efe9dc', wall: WALL });
    flatRoof(kit, R2, 3.0, { over: 0.1, th: 0.15, top: '#8a8682', fascia: '#e8e4dc' });
    for (const k of [1, 3]) fac(kit, R, k, (t) => { for (const m of [2.2, 6.0, 9.4]) { rw(kit, t(m), 0.95, 0.9, 1.2, '#6a4a30', 0.5); rw(kit, t(m), 3.4, 0.9, 1.2, '#6a4a30', 0.5); } });
    fac(kit, R2, 1, (t) => { garage(kit, ...span(t, 1.0, 3.6), 2.3, '#8a8c8a', { ribs: true }); rw(kit, t(6.5), 0.95, 1.0, 1.2, '#6a4a30', 0.4); });
    done('H14', [R, R2]);
  }

  // ==================================================== 15: casa bianca col timpano sulla via, portico a due colonne con la tettoia di coppi, pannelli bianchi
  {
    const F = frame([-35.10, -284.50], 0.191), R = F.R(0, 11.6, 0, 11.4), WALL = '#f4f3ef', H = 6.0, RC = '#3e3a38';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, F.R(0, 12.4, 0, 11.4), H + 0.2 + 0.9 * 0.42, { ob: obF(F, 0, 12.4, 0, 11.4), gable: true, eave: 0.9, pitch: 0.42, col: '#8a5a48', fascia: '#4a4440', soffit: '#ece8e0', wall: WALL });
    fac(kit, R, 1, (t, L) => { // est sulla via: portico con due colonne tonde e la tettoia, balcone col parapetto pieno
      kit.box('matte', '#c8c6c0', ...span(t, 0, L), 0, 0.25, 0, 0.03);
      const [a, b] = span(t, 3.8, 9.4); kit.box('matte', '#dcd8d0', a, b, 0, 0.18, 0, 2.0);
      for (const m of [4.0, 9.2]) { const g = new THREE.CylinderGeometry(0.16, 0.18, 2.55, 14); geo(kit, 'plaster', g, WALL, t(m), 0.18 + 1.275, 1.8); kit.box('plaster', WALL, t(m) - 0.2, t(m) + 0.2, 2.73, 2.9, 1.6, 2.0); }
      kit.box('plaster', WALL, a - 0.2, b + 0.2, 2.73, 2.95, 0, 2.05); pent(kit, a - 0.3, b + 0.3, 3.35, 2.2, '#a8563e', '#efede8', { posts: false });
      for (let x = a + 0.4; x < b - 0.2; x += 0.9) { const g = new THREE.TorusGeometry(0.42, 0.06, 4, 10, Math.PI); g.rotateY(Math.PI / 2); } // (archetti: nella foto l'architrave è dritto)
      sdoor(kit, t(5.6), 0.02, 1.0, 2.3, '#3a3634', { glazed: true, frame: '#3a3634' }); rw(kit, t(7.9), 0.95, 1.1, 1.3, RC, 0.1);
      kit.box('plaster', WALL, a, b, 3.0, 4.0, 1.1, 1.25); kit.box('matte', '#e4e2dc', a, b, 3.95, 4.05, 0, 1.3); // parapetto pieno del balcone
      fr_(kit, t(5.6), 3.02, 1.0, 2.2, { frame: '#efede8', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.5 } }); rw(kit, t(8.4), 3.85, 1.0, 1.3, RC, 0.5);
      rw(kit, t(1.8), 0.95, 0.9, 1.3, RC, 0.5); rw(kit, t(1.8), 3.85, 0.9, 1.3, RC, 0.5); lampW(kit, t(4.7), 2.2); lampW(kit, t(6.6), 2.2);
    });
    fac(kit, R, 0, (t) => { for (const m of [2.5, 6.0, 9.4]) { rw(kit, t(m), 0.95, 0.9, 1.3, RC, 0.5); rw(kit, t(m), 3.85, 0.9, 1.3, RC, 0.5); } });
    fac(kit, R, 2, (t) => { for (const m of [2.5, 9.4]) { rw(kit, t(m), 0.95, 0.9, 1.3, RC, 0.6); rw(kit, t(m), 3.85, 0.9, 1.3, RC, 0.6); } });
    fac(kit, R, 3, (t) => { for (const m of [3.0, 8.4]) rw(kit, t(m), 3.85, 0.9, 1.3, RC, 0.6); });
    chimney(kit, ...F.p(6.0, 8.0), H + 1.4, H + 3.2, { col: WALL, style: 'slab' }); antenna(kit, ...F.p(7.0, 4.0), H + 2.4);
    done('H15', [R]);
    surface(o, [rd(-270.6, FW), rd(-286.6, FW), F.p(11.6, -1.6), F.p(11.6, 13.5)], 'park', 0.04);
    surface(o, [rd(-276.2, FW), rd(-280.0, FW), F.p(11.6, 4.0), F.p(11.6, 7.4)], 'pavers', 0.05);
    const panels = (P) => { for (let k = 0; k < P.length - 1; k++) { const A = P[k], Bq = P[k + 1], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('plaster', '#f0efea', 0, L, 0, 0.3, -0.12, 0.12); for (let y = 0.34; y < 1.3; y += 0.16) kit.box('metal', '#f6f6f4', 0, L, y, y + 0.13, -0.025, 0.025); for (let x = 0; x <= L + 0.01; x += 1.8) kit.box('metal', '#f6f6f4', Math.min(x, L) - 0.05, Math.min(x, L) + 0.05, 0.3, 1.38, -0.05, 0.05); I(kit); col.addPolygon(boxPolyRot((A[0] + Bq[0]) / 2, -(A[1] + Bq[1]) / 2, L / 2, 0.12, a), 1.3); } };
    panels(run(-270.6, -276.0, FW)); panels(run(-280.2, -286.6, FW));
    { const [A, Bq] = [rd(-276.1, FW), rd(-280.1, FW)]; gate(kit, col, A, Bq, 'sliding', { h: 1.3, col: '#f4f4f2' }); }
    for (const [u, v, h] of [[13.0, 1.5, 0.9], [13.0, 10.0, 1.0], [12.4, 11.0, 0.7]]) bush(...F.p(u, v), h, 0.5, '#5a8a3a');
  }
  // 16: ripostiglio in fondo al lotto della 13
  { const F = frame([11.30, -273.70], 0.177), R = F.R(0, 5.1, 0, 5.7); extrude(kit, R, 0, 2.5, 'plaster', '#d8d2c6'); roof(kit, R, 2.5 + 0.15 + 0.3 * 0.3, { ob: obF(F, 0, 5.1, 0, 5.7), gable: true, eave: 0.3, pitch: 0.3, col: '#9a5c44', fascia: '#6a5a50', wall: '#d8d2c6' }); fac(kit, R, 3, (t) => { garage(kit, ...span(t, 1.2, 3.8), 2.1, '#7a6a5a', { ribs: true }); }); done('H16', [R]); }

  // ==================================================== 17: casa beige col tetto a padiglione, olivo e albero da frutto, cancello grigio ad arco
  {
    const F = frame([-3.38, -288.98], 0.192), R = F.R(0, 10.9, 0, 11.1), WALL = '#e8dfc8', H = 6.0, RC = '#6a4630';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.85 * 0.34, { ob: obF(F, 0, 10.9, 0, 11.1, true), eave: 0.85, pitch: 0.34, col: '#9a5c44', fascia: '#efe9dc', soffit: '#f2ede2', gutter: '#8a7a6a', wall: WALL });
    fac(kit, R, 3, (t, L) => { kit.box('matte', '#cfc6b0', ...span(t, 0, L), 0, 0.4, 0, 0.03); for (const m of [1.8, 5.4, 9.2]) { rw(kit, t(m), 0.95, 1.1, 1.35, RC, 0.4 + (m > 5 ? 0.3 : 0)); rw(kit, t(m), 3.85, 1.1, 1.35, RC, 0.5); } balcony(kit, ...span(t, 4.4, 6.4), 3.0, 0.8, { rail: '#2e2e2c', style: 'bars', slab: '#efe9dc' }); fr_(kit, t(5.4), 3.02, 1.0, 2.2, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.5 } }); });
    fac(kit, R, 2, (t) => { sdoor(kit, t(5.0), 0.02, 1.0, 2.3, '#5a3a26', { panels: true, frame: '#efe9dc' }); for (const m of [2.0, 8.6]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.5); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.5); } ac(kit, t(6.5), 0.4); });
    fac(kit, R, 0, (t) => { for (const m of [2.0, 5.4, 8.6]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.6); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.6); } });
    fac(kit, R, 1, (t) => { for (const m of [3.0, 8.0]) rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.7); garage(kit, ...span(t, 4.0, 6.6), 2.3, '#7a5236', { ribs: true }); });
    chimney(kit, ...F.p(3.0, 4.0), H + 1.0, H + 3.0, { col: WALL, style: 'cotto', cap: '#9a5c44' }); chimney(kit, ...F.p(7.5, 8.0), H + 1.0, H + 2.8, { col: WALL, style: 'cotto', cap: '#9a5c44' }); antenna(kit, ...F.p(5.4, 6.0), H + 2.0);
    done('H17', [R]);
    surface(o, [rd(-273.6, FE + 0.2), rd(-291.6, FE + 0.2), F.p(-0.2, -2.2), F.p(-0.2, 14.0)], 'park', 0.04);
    surface(o, [rd(-275.0, FE + 0.2), rd(-279.6, FE + 0.2), F.p(-0.2, 8.6), F.p(-0.2, 13.0), F.p(12.0, 13.0), F.p(12.0, 8.6)], 'pavers', 0.05);
    const bars = (y0, y1) => fence(kit, col, run(y0, y1, FE), 'flatbars', { kerb: { h: 0.45, col: '#d2ccc0', w: 0.24 }, h: 0.95, col: '#2a2a2a', barW: 0.011, postStep: 1.8 });
    bars(-274.0, -274.9); bars(-279.8, -291.4);
    for (const y of [-274.9, -279.8]) pier(kit, col, ...rd(y, FE), rdRot(y), { w: 0.5, h: 1.45, col: '#e8e2d6', box: y < -279 });
    { const A = rd(-275.0, FE), Bq = rd(-279.7, FE); gate(kit, col, A, Bq, 'sliding', { h: 1.4, col: '#6e7276' }); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]); const L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]); const s2 = new THREE.Shape(); s2.moveTo(0, 0); s2.lineTo(L, 0); s2.quadraticCurveTo(L / 2, 0.7, 0, 0); geo(kit, 'metal', new THREE.ExtrudeGeometry(s2, { depth: 0.024, bevelEnabled: false }), '#6e7276', 0, 1.45, -0.012); I(kit); }
    tree('broad', ...rd(-285.5, FE - 3.0), 6.0, 0.9, '#5a8a3a', 0.5); tree('broad', ...rd(-289.6, FE - 2.8), 4.5, 1.15, '#8a9a76', 0.6); // gelso e olivo
    bush(...rd(-282.0, FE - 1.0), 1.0, 0.6, '#4a7234');
  }

  // ==================================================== 18: casa bianca col timpano bruno e le travi, terrazzo in loggia a sud con la scala esterna, garage bordeaux a nord, prato incolto
  {
    const F = frame([-34.40, -302.20], 0.203), R = F.R(0, 12.9, 0, 11.5), WALL = '#f1efea', BR = '#7a4a36', H = 5.9, RC = '#6e2a34', D = 2.2, VT = 6.8;
    // il terrazzo (lato est, v 0-6.8) è una loggia rientrata di 2.2 m sopra il basamento bruno; a nord il corpo pieno col garage
    extrude(kit, F.R(0, 12.9 - D, 0, 11.5), 0, H, 'plaster', WALL); extrude(kit, F.R(12.9 - D, 12.9, VT, 11.5), 0, H, 'plaster', WALL); extrude(kit, F.R(12.9 - D, 12.9, 0, VT), 0, 3.0, 'plaster', BR);
    roof(kit, F.R(0, 13.9, 0, 11.5), H + 0.2 + 1.0 * 0.4, { ob: obF(F, 0, 13.9, 0, 11.5), gable: true, eave: 1.0, pitch: 0.4, col: '#8a5a48', fascia: '#4a3a30', soffit: '#6a4a36', wall: BR, rafters: '#4a3426' });
    fac(kit, R, 1, (t, L) => { // est sulla via (x da sud a nord)
      kit.box('plaster', BR, ...span(t, 0, L), H - 0.05, H + 0.5, -0.02, 0.02); kit.box('matte', '#c8c2b8', ...span(t, VT, L), 0, 0.35, 0, 0.03);
      kit.box('matte', '#e8e4dc', ...span(t, 0, VT), 2.95, 3.08, -D, 0.1); // pavimento del terrazzo
      rail(kit, ...span(t, 0.1, VT - 0.1), 3.08, 0.02, 1.0, '#6a3a2a', 'bars');
      for (const m of [0.15, 3.4, VT - 0.15]) kit.box('matte', '#8a5a3a', t(m) - 0.13, t(m) + 0.13, 3.08, H, -0.28, 0); // pilastri bruni
      kit.box('matte', BR, ...span(t, 0, VT), H - 0.35, H, -D, 0); // trave sopra la loggia
      for (const m of [1.6, 5.0]) fr_(kit, t(m), 3.1, 1.2, 2.3, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'none' }, recess: -D + 0.02 });
      sdoor(kit, t(3.3), 3.1, 0.9, 2.2, '#6a4630', { glazed: true, step: null, recess: -D + 0.02 });
      armAwning(kit, ...span(t, 0.6, 2.7), H - 0.45, 1.5, '#e8e2d0'); armAwning(kit, ...span(t, 3.9, 6.1), H - 0.45, 1.5, '#e8e2d0');
      wallStair(kit, t(0.2), t(VT - 0.6), 3.0, 1.0, '#d8d2c8', '#6a3a2a', { pl: 1.0 }); // la scala scende verso sud davanti al basamento
      sdoor(kit, t(VT - 1.0), 0.02, 0.85, 2.1, '#5a3a26', { panels: true, step: null }); rw(kit, t(1.0), 1.0, 0.8, 0.9, RC, 0.6);
      garage(kit, ...span(t, 8.0, 10.6), 2.35, '#7a2a34', { ribs: true, frame: '#efe9dc' });
      plain(kit, t(9.3), 3.6, 1.5, 1.35, { mull: 2, frame: '#efe9dc' }); kit.box('dark', '#2a2622', t(9.3) - 0.17, t(9.3) + 0.17, H + 0.75, H + 1.09, 0.02, 0.04); // oblò del timpano
      for (const [m, c] of [[0.6, '#f2efe8'], [1.1, '#f2efe8']]) kit.box('matte', c, t(m) - 0.15, t(m) + 0.15, 3.1, 3.6, 0.15, 0.45); // statuine bianche sulla scala
    });
    fac(kit, R, 0, (t) => { for (const m of [2.0, 5.0, 8.0, 11.0]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.4); rw(kit, t(m), 3.85, 1.1, 1.35, RC, 0.1, { mull: 2 }); } });
    fac(kit, R, 2, (t) => { for (const m of [2.5, 10.0]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.7); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.7); } sdoor(kit, t(6.0), 0.02, 0.95, 2.2, '#6a4630', { panels: true }); });
    fac(kit, R, 3, (t) => { kit.box('plaster', BR, ...span(t, 0, 11.5), H - 0.05, H + 0.5, 0, 0.02); for (const m of [3.0, 8.5]) rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); });
    chimney(kit, ...F.p(7.0, 3.5), H + 1.6, H + 3.6, { col: WALL, style: 'cotto', cap: '#8a5a48' }); antenna(kit, ...F.p(4.0, 6.0), H + 2.4);
    done('H18', [R]);
    surface(o, [rd(-286.8, FW), rd(-304.6, FW), F.p(12.9, -1.6), F.p(12.9, 13.0)], 'meadow', 0.04); // prato incolto
    surface(o, [rd(-290.6, FW), rd(-294.6, FW), F.p(12.9, 7.9), F.p(12.9, 10.8)], 'concrete', 0.05); // rampa del garage
    surface(o, [rd(-301.4, FW), rd(-302.8, FW), F.p(14.0, -0.6), F.p(14.0, 0.8)], 'concrete', 0.05); // vialetto della scala
    const bars = (y0, y1) => fence(kit, col, run(y0, y1, FW), 'flatbars', { kerb: { h: 0.4, col: '#bdb7aa', w: 0.22 }, h: 1.0, col: '#6a3a2a', barW: 0.012, postStep: 2.0 });
    bars(-287.0, -290.5); bars(-294.7, -301.3); bars(-302.9, -304.6);
    gate(kit, col, rd(-290.6, FW), rd(-294.6, FW), 'bars', { h: 1.3, col: '#6a3a2a', leaves: 2 }); gate(kit, col, rd(-301.4, FW), rd(-302.8, FW), 'bars', { h: 1.2, col: '#6a3a2a' });
    for (const y of [-290.5, -294.7, -301.3, -302.9]) pier(kit, col, ...rd(y, FW), rdRot(y), { w: 0.3, h: 1.45, col: '#d8d2c6' });
    tree('palm', ...rd(-299.0, FW + 3.0), 2.8, 0.6, '#5a7a3a'); tree('palm', ...rd(-298.0, FW + 4.2), 2.2, 0.5, '#5a7a3a'); bush(...rd(-296.0, FW + 1.4), 1.3, 0.8, '#6a8a3a'); bush(...F.p(14.4, 1.8), 1.1, 0.7, '#c06a2a', 0.5);
  }

  // ==================================================== 19-20: casa gialla col timpano, balconcino in ferro battuto, portoncino di legno, siepi potate
  {
    const F = frame([-1.50, -303.32], 0.188), R = F.R(0, 8.1, 0, 10.7), G = frame([6.40, -301.60], 0.184), R2 = G.R(0, 5.0, 0, 10.4), YE = '#e2b03a', H = 6.0, RC = '#7a4a34';
    extrude(kit, R, 0, H, 'plaster', YE); extrude(kit, R2, 0, 5.4, 'plaster', YE);
    roof(kit, F.R(-0.8, 8.1, 0, 10.7), H + 0.2 + 0.8 * 0.45, { ob: obF(F, -0.8, 8.1, 0, 10.7), gable: true, eave: 0.8, pitch: 0.45, col: '#8a5a48', fascia: '#f2ead0', soffit: '#f2ead0', wall: YE });
    roof(kit, R2, 5.4 + 0.2 + 0.5 * 0.3, { ob: obF(G, 0, 5.0, 0, 10.4), eave: 0.5, pitch: 0.3, col: '#8a5a48', fascia: '#f2ead0', wall: YE });
    const tr = (t, m, y, w = 1.0, h = 1.35) => { rw(kit, t(m), y, w, h, RC, 0.35, { surround: { col: '#f4ecd8', w: 0.1 } }); };
    fac(kit, R, 3, (t, L) => { // ovest sulla via: portoncino con la cornice, balconcino, quattro finestre bordate
      kit.box('matte', '#c99a3a', ...span(t, 0, L), 0, 0.35, 0, 0.03);
      sdoor(kit, t(5.35), 0.02, 1.1, 2.35, '#7a4a28', { glazed: true, frame: '#7a4a28' }); kit.box('matte', '#d8cdb8', ...span(t, 4.65, 6.05), 0, 2.55, 0, 0.06); kit.box('dark', '#3a2a20', ...span(t, 4.8, 5.9), 0.02, 2.4, 0.04, 0.07);
      for (let y = 0.6; y < 2.2; y += 0.5) kit.box('metal', '#2a2a2a', ...span(t, 4.95, 5.75), y, y + 0.03, 0.08, 0.1); // inferriata a disegno
      tr(t, 2.0, 0.95); tr(t, 8.7, 0.95); tr(t, 2.0, 3.85); tr(t, 8.7, 3.85);
      fr_(kit, t(5.35), 3.05, 1.0, 2.3, { frame: '#f4ecd8', glass: '#2a3036', shut: { type: 'none' }, surround: { col: '#f4ecd8', w: 0.1 } });
      kit.box('matte', '#e8dcc8', ...span(t, 4.3, 6.4), 2.9, 3.05, 0, 0.7); rail(kit, ...span(t, 4.3, 6.4), 3.05, 0.66, 0.95, '#1e1e1e', 'bars'); kit.box('metal', '#1e1e1e', ...span(t, 4.3, 4.34), 3.05, 4.0, 0, 0.7); kit.box('metal', '#1e1e1e', ...span(t, 6.36, 6.4), 3.05, 4.0, 0, 0.7);
      kit.box('matte', '#c99a3a', ...span(t, 4.3, 6.4), 2.75, 2.9, 0, 0.7);
      plain(kit, t(5.35), 6.6, 0.25, 0.5, { mull: 0 }); plain(kit, t(5.75), 6.6, 0.25, 0.5, { mull: 0 }); lampW(kit, t(4.3), 2.4);
    });
    fac(kit, R, 2, (t) => { for (const m of [2.2, 6.0]) { tr(t, m, 0.95, 0.8, 1.2); tr(t, m, 3.85, 0.8, 1.2); } });
    fac(kit, R, 0, (t) => { for (const m of [2.2, 6.0]) { tr(t, m, 0.95, 0.8, 1.2); tr(t, m, 3.85, 0.8, 1.2); } pipe(kit, t(0.1), 0, H, '#8a7a6a'); });
    fac(kit, R2, 1, (t) => { for (const m of [2.5, 7.5]) { tr(t, m, 0.95, 0.9, 1.2); tr(t, m, 3.6, 0.9, 1.2); } });
    fac(kit, R2, 2, (t) => { sdoor(kit, t(2.4), 0.02, 0.9, 2.2, '#7a4a28', { panels: true }); });
    chimney(kit, ...F.p(4.0, 8.0), H + 1.6, H + 3.4, { col: YE, style: 'cotto', cap: '#8a5a48' });
    done('H19', [R]); done('H20', [R2]);
    surface(o, [rd(-291.8, FE + 0.2), rd(-304.4, FE + 0.2), F.p(-0.2, -1.2), F.p(-0.2, 11.8)], 'park', 0.04);
    surface(o, [rd(-297.0, FE + 0.2), rd(-298.6, FE + 0.2), F.p(-0.2, 4.8), F.p(-0.2, 6.0)], 'pavers', 0.05);
    const bars = (y0, y1) => fence(kit, col, run(y0, y1, FE), 'flatbars', { kerb: { h: 0.55, col: '#d6d0c4', w: 0.24 }, h: 0.85, col: '#1e1e1e', barW: 0.009, step: 0.1, postStep: 99 });
    bars(-292.0, -296.8); bars(-298.8, -304.2);
    for (const y of [-292.0, -296.8, -298.8, -304.2]) pier(kit, col, ...rd(y, FE), rdRot(y), { w: 0.42, h: 1.55, col: '#ffffff', mat: 'brick', cap: '#d6d0c4', box: y === -296.8 });
    gate(kit, col, rd(-296.9, FE), rd(-298.7, FE), 'bars', { h: 1.3, col: '#1e1e1e' });
    for (const [y, h] of [[-293.6, 3.6], [-301.4, 3.2]]) bush(...rd(y, FE - 1.3), h, 0.75, '#3f6a30', 0.45); // siepi potate a cono davanti alla facciata
    for (const y of [-302.8]) bush(...rd(y, FE - 0.7), 0.7, 0.6, '#6a8a6a', 0.6); // agave
  }
  // 21: lungo capannone dietro (laboratorio), 22: annesso
  {
    const F = frame([29.71, -321.12], 0.164), R1 = F.R(0, 14.2, 0, 11.7), R2 = F.R(2.8, 14.2, 11.7, 30.3), R3 = F.R(0, 14.2, 30.3, 42.2), WALL = '#ddd8cc', H = 6.0;
    for (const R of [R1, R2, R3]) extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, F.R(0, 14.2, 0, 42.2), H + 0.2 + 0.6 * 0.22, { ob: obF(F, 0, 14.2, 0, 42.2, true), gable: true, eave: 0.6, pitch: 0.22, col: '#7a7c7c', fascia: '#bdb7aa', wall: WALL });
    for (const [R, k] of [[R1, 3], [R2, 3], [R3, 3], [R1, 0], [R3, 2]]) fac(kit, R, k, (t, L) => { for (let m = 1.8; m < L - 1; m += 3.2) { plain(kit, t(m), 1.2, 1.8, 1.3, { frame: '#7a7e80' }); plain(kit, t(m), 4.0, 1.8, 1.1, { frame: '#7a7e80' }); } });
    done('H21', [R1, R2, R3]);
    const G = frame([16.70, -313.10], 0.157), RG = G.R(0, 4.2, 0, 9.6); extrude(kit, RG, 0, 5.2, 'plaster', '#e8dcc4'); roof(kit, RG, 5.2 + 0.2 + 0.4 * 0.3, { ob: obF(G, 0, 4.2, 0, 9.6, true), eave: 0.4, pitch: 0.3, col: '#9a5c44', fascia: '#efe9dc', wall: '#e8dcc4' });
    fac(kit, RG, 3, (t) => { rw(kit, t(2.5), 3.4, 0.8, 1.1, '#6a4630', 0.5); rw(kit, t(7.0), 3.4, 0.8, 1.1, '#6a4630', 0.5); }); done('H22', [RG]);
  }
  // 23: vecchio laboratorio di cemento grigio macchiato, tetto piano, file di finestroni
  {
    const F = frame([-49.91, -334.01], 0.162), R = F.R(0, 16.2, 0, 19.8), H = 7.4;
    extrude(kit, R, 0, H, 'concrete', '#b8b4aa'); flatRoof(kit, R, H, { over: 0.15, th: 0.25, top: '#6a6a66', fascia: '#a8a49a', parapet: 0.25 });
    for (const k of [0, 1, 2, 3]) fac(kit, R, k, (t, L) => { tp(kit.base, t(L / 2), H / 2, 0.012, L - 0.2, H - 0.2, tx.stain('#b8b4aa'), { rough: 1 }); for (let m = 1.6; m < L - 1; m += 2.8) { plain(kit, t(m), 1.2, 1.7, 1.4, { frame: '#5a5e62', mull: 2, glass: '#3a444a' }); plain(kit, t(m), 4.6, 1.7, 1.4, { frame: '#5a5e62', mull: 2, glass: '#3a444a' }); } if (k === 1) garage(kit, ...span(t, 7.0, 10.6), 3.2, '#8a8e90', { ribs: true }); });
    done('H23', [R]);
  }

  // ==================================================== 24: casa rossa coi negozi di calzature (tende bianche a cappottina, gradini), balconi neri, passo carraio
  {
    const F = frame([2.78, -322.36], 0.150), RN = F.R(0, 15.1, 8.0, 16.7), RS = F.R(0, 12.0, 0, 8.0), RE = '#cf5a44', H = 6.2, RC = '#efede8';
    extrude(kit, RN, 0, H, 'plaster', RE); extrude(kit, RS, 0, H, 'plaster', RE);
    roof(kit, F.R(-0.6, 15.1, 8.0, 16.7), H + 0.2 + 0.8 * 0.42, { ob: obF(F, -0.6, 15.1, 8.0, 16.7), gable: true, eave: 0.8, pitch: 0.42, col: '#8a5a48', fascia: '#f2efe8', soffit: '#f2efe8', wall: RE });
    roof(kit, F.R(-0.6, 12.0, 0, 8.0), H + 0.2 + 0.8 * 0.42, { ob: obF(F, -0.6, 12.0, 0, 8.0), gable: true, eave: 0.8, pitch: 0.42, col: '#8a5a48', fascia: '#f2efe8', soffit: '#f2efe8', wall: RE });
    const shop = (t, a, b, text) => { const [p, q] = span(t, a, b); shopWin(kit, p, q, 0.65, 2.55, '#e8e6e0'); tp(kit.base, (p + q) / 2, 1.5, 0.03, q - p - 0.1, 1.6, tx.shoes); hood(kit, p - 0.1, q + 0.1, 3.05, 0.75, '#f2f0ea'); tp(kit.base, (p + q) / 2, 2.19, 0.765, q - p - 0.3, 0.2, tx.label(text, { bg: '#f2f0ea', fg: '#2a2a2a', font: 'bold 44px Arial' })); };
    fac(kit, RN, 3, (t, L) => { // ovest sulla via, corpo nord: due vetrine sui gradini
      for (let k = 0; k < 3; k++) kit.box('matte', '#d6d2c8', ...span(t, 0, L), 0, 0.6 - k * 0.2, 0, 0.5 + k * 0.4);
      sdoor(kit, t(1.5), 0.62, 1.0, 2.3, '#3a3d40', { glazed: true, frame: '#3a3d40', step: null }); rw(kit, t(2.9), 1.0, 0.9, 1.3, RC, 0.85); shop(t, 3.9, 8.0, 'PELLETTERIA');
      balcony(kit, ...span(t, 0.2, 4.2), 3.1, 0.8, { rail: '#1e1e1e', style: 'bars', slab: '#efe9dc' }); balcony(kit, ...span(t, 5.2, 8.5), 3.1, 0.8, { rail: '#1e1e1e', style: 'bars', slab: '#efe9dc' });
      for (const m of [1.4, 3.2]) fr_(kit, t(m), 3.12, 1.0, 2.2, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.85 } }); rw(kit, t(6.8), 3.85, 1.2, 1.35, RC, 0.85);
    });
    fac(kit, RS, 3, (t, L) => { // corpo sud: terza vetrina, passo carraio col cancello, balcone
      for (let k = 0; k < 3; k++) kit.box('matte', '#d6d2c8', ...span(t, 3.3, L), 0, 0.6 - k * 0.2, 0, 0.5 + k * 0.4);
      shop(t, 3.8, 7.6, 'CALZATURE');
      const [a, b] = span(t, 0.3, 3.1); kit.box('dark', '#2a2622', a, b, 0, 2.6, -0.02, 0.005); kit.box('plaster', shade(RE, 0.85), a, b, 0, 2.6, -2.5, -2.48); gate(kit, col, F.p(-0.1, 0.4), F.p(-0.1, 3.0), 'bars', { h: 1.5, col: '#1e1e1e', leaves: 2, solid: true });
      balcony(kit, ...span(t, 0.2, 7.8), 3.1, 1.0, { rail: '#1e1e1e', style: 'bars', slab: '#efe9dc' });
      for (const m of [1.6, 4.0, 6.4]) fr_(kit, t(m), 3.12, 1.0, 2.2, { frame: '#efe9dc', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.9 } });
    });
    for (const [R, k] of [[RN, 2], [RS, 0], [RN, 1], [RS, 1]]) fac(kit, R, k, (t, L) => { for (let m = 2.0; m < L - 1; m += 3.6) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.8); rw(kit, t(m), 3.85, 1.0, 1.3, RC, 0.8); } });
    chimney(kit, ...F.p(7.0, 12.0), H + 1.6, H + 3.4, { col: RE, style: 'cotto', cap: '#8a5a48' }); antenna(kit, ...F.p(6.0, 4.0), H + 2.2);
    done('H24', [RN, RS]);
    // fronte aperto lastricato davanti ai negozi; a sud il giardino col muretto a opus incerto, la ringhiera nera, la palma e il grande albero
    surface(o, [rd(-304.6, FE + 0.2), rd(-317.8, FE + 0.2), F.p(-0.2, 0), F.p(-0.2, 17.6)], 'pavers', 0.05);
    surface(o, [rd(-317.8, FE + 0.2), rd(-334.0, FE + 0.2), [14.0, -337.0], [14.0, -323.0], F.p(-0.2, 0)], 'park', 0.04);
    { const P = run(-318.0, -333.8, FE); for (let k = 0; k < P.length - 1; k++) { const A = P[k], Bq = P[k + 1], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', '#cfc8bc', 0, L, 0, 0.55, -0.15, 0.15); tp(kit.base, L / 2, 0.28, 0.155, L, 0.55, tx.opus, { rough: 1 }); tp(new THREE.Matrix4().copy(kit.base).multiply(new THREE.Matrix4().makeRotationY(Math.PI)), -L / 2, 0.28, 0.155, L, 0.55, tx.opus, { rough: 1 }); I(kit); }
      fence(kit, col, P, 'flatbars', { kerb: { h: 0.55, col: '#cfc8bc', w: 0.3 }, h: 0.95, col: '#1e1e1e', barW: 0.009, postStep: 1.8 }); }
    tree('palm', ...rd(-321.5, FE - 2.2), 3.4, 0.7, '#5a7a3a'); tree('magnolia', ...rd(-327.0, FE - 4.0), 8.5, 1.2, '#3a5e2c', 0.45); bush(...rd(-331.0, FE - 1.4), 1.8, 0.9, '#c86a5a', 0.55);
  }

  // ==================================================== 25-26: casa beige a due piani, balconi coi panni, tendina sulla porta, giardino incolto; garage col tetto a capanna
  {
    const F = frame([-33.50, -333.30], 0.164), RF = F.R(4.5, 19.8, 12.3, 22.3), RB = F.R(0, 4.5, 0, 22.1), BE = '#e6dac2', H = 6.4, RC = '#8a4a34';
    extrude(kit, RF, 0, H, 'plaster', BE); extrude(kit, RB, 0, 3.4, 'plaster', BE);
    roof(kit, F.R(0, 19.8, 12.3, 22.3), H + 0.2 + 0.7 * 0.34, { ob: obF(F, 0, 19.8, 12.3, 22.3), eave: 0.7, pitch: 0.34, col: '#9a5c44', fascia: '#efe6d2', soffit: '#f2ead8', gutter: '#8a7a6a', wall: BE });
    flatRoof(kit, F.R(0, 4.5, 0, 12.3), 3.4, { over: 0.15, th: 0.18, top: '#8a8682', fascia: '#e8dcc4' });
    fac(kit, RF, 1, (t, L) => { // est sulla via: porta con la tendina, balconi coi panni stesi
      kit.box('matte', '#c8bca4', ...span(t, 0, L), 0, 0.4, 0, 0.03); tp(kit.base, t(L / 2), 3.2, 0.012, L - 0.3, 6.0, tx.stain(BE), { rough: 1 });
      sdoor(kit, t(4.0), 0.12, 1.0, 2.3, '#8a5a30', { panels: true, frame: '#e8dcc4' }); hood(kit, ...span(t, 3.3, 4.7), 2.9, 0.45, '#efece4');
      rw(kit, t(1.7), 0.95, 1.0, 1.3, RC, 0.95); rw(kit, t(7.6), 0.95, 1.0, 1.3, RC, 0.9);
      for (const [a, b] of [[0.6, 2.8], [6.4, 9.0]]) { balcony(kit, ...span(t, a, b), 3.0, 0.9, { rail: '#5a3426', style: 'bars', slab: '#d8ccb4' }); fr_(kit, t((a + b) / 2), 3.02, 0.95, 2.2, { frame: '#e8dcc4', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.6 } });
        for (let x = a + 0.2; x < b - 0.2; x += 0.35) kit.box('matte', ['#3a4a8a', '#c43a3a', '#2a2a2a', '#e8e8e8'][Math.floor(x * 7) % 4], ...span(t, x, x + 0.28), 3.55, 3.95, 0.86, 0.88); }
      rw(kit, t(4.0), 3.85, 0.8, 1.25, RC, 0.5);
    });
    fac(kit, RF, 0, (t) => { for (const m of [2.0, 6.0, 10.0, 13.5]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.6); rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); } });
    fac(kit, RF, 2, (t) => { for (const m of [3.0, 8.0, 12.5]) rw(kit, t(m), 3.85, 0.9, 1.25, RC, 0.6); });
    fac(kit, RB, 1, (t) => { for (const m of [3.0, 7.0]) rw(kit, t(m), 0.95, 0.9, 1.2, RC, 0.8); });
    chimney(kit, ...F.p(12.0, 17.0), H + 1.0, H + 3.0, { col: BE, style: 'slab' });
    done('H25', [RF, RB]);
    const G = frame([-25.36, -332.41], 0.150), RG = G.R(0, 5.3, 0, 3.6);
    extrude(kit, RG, 0, 2.5, 'plaster', '#e0d6c2'); roof(kit, RG, 2.5 + 0.15 + 0.3 * 0.35, { ob: obF(G, 0, 5.3, 0, 3.6), gable: true, eave: 0.3, pitch: 0.35, col: '#9a5c44', fascia: '#6a5a50', wall: '#e0d6c2' });
    fac(kit, RG, 1, (t) => { garage(kit, ...span(t, 0.4, 3.2), 2.1, '#8a5a30', { ribs: true }); }); done('H26', [RG]);
    surface(o, [rd(-304.8, FW), rd(-332.4, FW), F.p(19.8, 0.5), F.p(19.8, 24.0)], 'meadow', 0.04);
    surface(o, [rd(-327.0, FW), rd(-332.4, FW), G.p(5.3, 0), G.p(5.3, 3.6), F.p(19.8, 6.0)], 'concrete', 0.05);
    fence(kit, col, run(-305.0, -325.6, FW), 'flatbars', { kerb: { h: 0.35, col: '#bdb7aa', w: 0.22 }, h: 1.05, col: '#5a3426', barW: 0.011, postStep: 2.0 });
    gate(kit, col, rd(-325.7, FW), rd(-327.0, FW), 'bars', { h: 1.3, col: '#5a3426' });
    tree('palm', ...rd(-318.5, FW + 3.2), 3.0, 0.6, '#5a7a3a'); bush(...rd(-311.0, FW + 2.2), 1.3, 0.7, '#4a7234'); bush(...rd(-308.0, FW + 1.0), 1.0, 0.6, '#5a8a3a');
    tree('broad', ...rd(-329.8, FW + 1.6), 4.2, 0.6, '#6a9a4a', 0.6); // olivo giovane sul passo carraio
  }
  // 27: palazzina bianca dietro (lato est, verso via della Pace)
  {
    const F = frame([36.47, -347.79], 0.139), R = F.R(1.1, 11.5, 0, 16.7), WALL = '#efebe2', H = 9.0, RC = '#b0503a';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.9 * 0.3, { ob: obF(F, 1.1, 11.5, 0, 16.7, true), eave: 0.9, pitch: 0.3, col: '#9a5c44', fascia: '#efe9dc', soffit: '#f2ede2', wall: WALL });
    for (const k of [0, 1, 2, 3]) fac(kit, R, k, (t, L) => { for (const y of [0.95, 3.85, 6.75]) for (let m = 1.8; m < L - 1; m += 3.3) rw(kit, t(m), y, 1.0, 1.35, RC, 0.5); if (k === 3) for (const y of [3.0, 5.9]) balcony(kit, ...span(t, 1.0, L - 1.0), y, 1.1, { rail: '#3a3a38', style: 'bars', slab: '#efe9dc' }); });
    done('H27', [R]);
  }

  // ==================================================== 28: villetta bassa col tetto a padiglione, prato coi palmizi e gli arbusti fioriti, ringhiera nera (angolo di via Kennedy)
  {
    const F = frame([-28.25, -368.01], 0.193), R = F.R(0, 17.3, 0, 14.6), RN = F.R(7.9, 12.9, 14.6, 16.8), WALL = '#ebe0c4', H = 3.4, RC = '#5a4a3a';
    extrude(kit, R, 0, H, 'plaster', WALL); extrude(kit, RN, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 1.0 * 0.4, { ob: obF(F, 0, 17.3, 0, 14.6), eave: 1.0, pitch: 0.4, col: '#9a5440', fascia: '#5a4a40', fasciaH: 0.25, soffit: '#f2ead4', gutter: '#5a4a40', wall: WALL });
    fac(kit, R, 1, (t, L) => { kit.box('matte', '#cfc4a8', ...span(t, 0, L), 0, 0.45, 0, 0.04); for (const m of [2.2, 5.6, 9.6, 12.6]) rw(kit, t(m), 1.0, 1.2, 1.4, RC, 0.3); sdoor(kit, t(7.6), 0.3, 1.0, 2.2, '#5a3a26', { glazed: true }); kit.box('matte', '#d8d0bc', ...span(t, 6.8, 8.4), 0, 0.3, 0, 1.0); });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 5.0, 14.8]) rw(kit, t(m), 1.0, 1.1, 1.3, RC, 0.4); });
    fac(kit, R, 0, (t) => { for (const m of [2.0, 6.0, 10.0, 14.0]) rw(kit, t(m), 1.0, 1.1, 1.3, RC, 0.5); });
    fac(kit, R, 3, (t) => { for (const m of [3.0, 7.5, 11.5]) rw(kit, t(m), 1.0, 1.1, 1.3, RC, 0.5); });
    chimney(kit, ...F.p(10.0, 9.0), H + 1.6, H + 3.4, { col: WALL, style: 'cotto', cap: '#9a5440' }); antenna(kit, ...F.p(6.0, 8.0), H + 2.4);
    done('H28', [R, RN]);
    // prato grande fino a via Kennedy, ringhiera nera su muretto, cancello e passo carraio a nord, palmizi, alberello fiorito, oleandri
    surface(o, [rd(-339.8, FW), rd(-370.0, FW), F.p(-2.0, -2.0), [-30.0, -342.6], [-12.0, -339.4]], 'park', 0.04);
    surface(o, [F.p(17.3, 16.8), F.p(17.3, 14.6), rd(-353.0, FW), rd(-349.6, FW), F.p(14.0, 20.4)], 'concrete', 0.05);
    fence(kit, col, run(-340.0, -349.4, FW), 'flatbars', { kerb: { h: 0.5, col: '#d2ccc0', w: 0.24 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.0 });
    fence(kit, col, run(-353.2, -370.0, FW), 'flatbars', { kerb: { h: 0.5, col: '#d2ccc0', w: 0.24 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.0 });
    fence(kit, col, [rd(-340.0, FW), [-12.8, -339.4], [-31.0, -342.6]], 'flatbars', { kerb: { h: 0.5, col: '#d2ccc0', w: 0.24 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.0 });
    gate(kit, col, rd(-349.5, FW), rd(-353.1, FW), 'bars', { h: 1.3, col: '#1e1e1e', leaves: 2 });
    for (const y of [-349.4, -353.2]) pier(kit, col, ...rd(y, FW), rdRot(y), { w: 0.4, h: 1.6, col: '#e8e2d6', box: y > -350 });
    for (const [x, y, h] of [[-22.5, -344.0, 3.6], [-24.0, -346.0, 3.0]]) tree('palm', x, y, h, 0.7, '#5a7a3a');
    tree('broad', -14.5, -345.5, 4.5, 0.75, '#d8a8b8', 0.7); bush(-17.0, -343.0, 2.0, 1.2, '#4e7a34'); bush(-9.0, -356.0, 2.4, 1.1, '#5a8a3a'); bush(-10.0, -362.0, 2.2, 1.0, '#3f6a30');
    hedgeAt(rd(-370.0, FW + 0.2), rd(-356.0, FW + 0.2), 3.4, 1.3, 'laurel'); // lauro alto dietro la ringhiera, a sud
    bush(-27.0, -342.6, 1.6, 0.9, '#c86a5a', 0.6); bush(-20.0, -342.4, 1.4, 0.8, '#e2c8d0', 0.65);
  }
  I(kit);
}

// ---------------------------------------------------------------- texture (scritte generiche)
function textures(canvasTex) {
  const r = mulberry(5532);
  const opus = canvasTex(256, 256, (g, w, h) => { // pietra a opus incerto: lastre irregolari grigie e beige, fughe chiare
    g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) { const cx = r() * w, cy = r() * h, n = 5 + Math.floor(r() * 3), rad = 12 + r() * 16, c = 120 + r() * 70;
      g.fillStyle = `rgb(${c + r() * 20},${c - 6 + r() * 14},${c - 18 + r() * 10})`; g.beginPath();
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.5, rr = rad * (0.6 + r() * 0.5); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath(); g.fill(); }
  });
  const salon = canvasTex(256, 192, (g, w, h) => { const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#6a6e72'); bg.addColorStop(1, '#34383c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const [x, hue] of [[30, 20], [140, 340]]) { g.fillStyle = '#f2eee8'; g.fillRect(x, 30, 86, 130); g.fillStyle = `hsl(${hue},35%,70%)`; g.fillRect(x + 4, 34, 78, 122); g.fillStyle = '#3a2618'; g.beginPath(); g.ellipse(x + 43, 80, 26, 32, 0, 0, 7); g.fill(); g.fillStyle = '#e6c2a6'; g.beginPath(); g.ellipse(x + 43, 90, 17, 24, 0, 0, 7); g.fill(); } });
  const shoes = canvasTex(256, 128, (g, w, h) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#5a6064'); bg.addColorStop(1, '#2e3236'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8d4cc'; for (const y of [48, 96]) g.fillRect(8, y, w - 16, 4);
    for (const y of [48, 96]) for (let x = 16; x < w - 20; x += 30) { g.fillStyle = ['#5a3a26', '#1e1e1e', '#8a2a2a', '#c8b89a'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x + 10, y - 7, 11, 6, 0, 0, 7); g.fill(); g.fillRect(x, y - 16, 8, 10); } });
  const labels = new Map(), label = (text, o = {}) => { const k = text + JSON.stringify(o); if (!labels.has(k)) labels.set(k, canvasTex(512, 96, (g, w, h) => { g.fillStyle = o.bg ?? '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = o.fg ?? '#222'; g.font = o.font ?? 'bold 48px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); })); return labels.get(k); };
  const stains = new Map(), stain = (base) => { if (!stains.has(base)) stains.set(base, canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) { g.fillStyle = `rgba(${70 + r() * 40},${66 + r() * 30},${58 + r() * 20},${0.05 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(50,48,44,0.14)'; for (let x = 0; x < w; x += 3 + r() * 9) g.fillRect(x, 0, 1 + r(), h * (0.1 + r() * 0.4)); })); return stains.get(base); };
  return { opus, salon, shoes, label, stain };
}
