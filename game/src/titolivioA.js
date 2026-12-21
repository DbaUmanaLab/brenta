// Via Tito Livio, lotto 1 parte A: il bivio col ramo residenziale e il primo tratto del ramo (rilievo Street View aprile
// 2025, punti a02-a05, b01-b07). Ogni casa è scritta a sé.
//  Isolato del bivio (tra via Tito Livio e il ramo):
//  - T19 cubo bianco a due piani macchiato e scrostato, terrazza sul tetto col cornicione marrone e la ringhiera a rombi
//        con gli anelli, canna fumaria alta di cemento e comignolo; sulla via la basculante rossa a doghe, la finestrella
//        con l'inferriata e la finestra con l'avvolgibile marrone; a sud la porta col tettuccio; cortile d'angolo col
//        muretto e il ferro battuto a riccioli arrugginito, il cancelletto, l'armadietto dei contatori
//  - T20 casa grigia a tre piani col timpano sulla via, avvolgibili marroni, palma coperta d'edera nel giardinetto
//  - T22 casa grigia a tre piani col balconcino in ferro, coda sud bianca col tetto di coppi; T23 tettoia in blocchi
//        col tetto di lamiera arrugginita
//  - T25 casa gialla a due piani: portoncino marrone con la pensilina a vetri, finestra con l'inferriata, rappezzo
//        d'intonaco nuovo, balconi a parapetto pieno, finestra a tre ante; acero rosso, siepe, cancelletto grigio
//  - muro di cemento macchiato col glicine fiorito che strabocca; cancello scorrevole grigio sul cortile in porfido;
//        casa a schiera col portico ad archi arancione (non in mappa); tettoia di legno coi saettoni ad arco
//  - recinzione in cemento lavorato a riccioli marrone sul muretto, giardino col ciliegio, recinto in rete verde (T28)
//  Lato sud del ramo:
//  - T21 casa nuova bianca, avvolgibili grigi in alluminio, sporto bianco a cassonetto, tetto grigio scuro; prato
//        d'angolo con la recinzione nera sul muretto, fioriere curve di cemento, piazzale in ghiaino lavato
//  - T24 corpo bianco; T26 blocco grigio basso col giardino pensile (gerani), la fascia marrone e le finestrelle
//  - T27 casa bianca con la fascia arancione, lesena arancione, finestra con la grata a rombi, scala esterna bianca sul
//        muretto rivestito in pietra, porta col capitello votivo, portichetto con la lastra di pietra; auto nera
//  - o126 casa bianca con lo zoccolo in pietra, o167 casa color pesca alta, o1171 annesso, stradina in ghiaia con la
//        serra a tunnel e i bancali
// Scritte generiche, nessun marchio, nessun nome.
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { I, geo, shade, extrude, roof, chimney, antenna, pipe, surface, rail, hedgeLine, framesOf, fromEnd } from './casekit.js';
import { frame, chain, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, recollide } from './dantesud.js';
import { opn, mailbox, lantern } from './barinacentro.js';
import { oldWallTex } from './barinamargine.js';

export const TA = {
  T19: 367672895, T20: 367673579, T21: 367675772, T22: 367675753, T23: 367671497, T24: 367672794, T25: 367675579, T26: 367673601, T27: 367674230, T28: 367673835,
  o126: 367670126, o167: 367670167, o1171: 367671171, o5075: 367675075, o1785: 367671785, o5346: 367675346,
};
const HGT = { T19: 7.0, T20: 9.6, T21: 8.4, T22: 10.2, T23: 3.1, T24: 6.6, T25: 8.4, T26: 3.6, T27: 8.2, T28: 1.5, o126: 7.6, o167: 11.0, o1171: 3.6, o5075: 8.4, o1785: 3.0, o5346: 9.2 };
for (const [k, id] of Object.entries(TA)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- strade (assi OSM): a = via Tito Livio, b = ramo
const road = (P) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { C: chain(P), S }; };
export const RA = road([[-36.4, -574.6], [-23.4, -569.3], [-3.0, -544.3], [11.6, -534.1], [23.9, -529.8]]); // sinistra = nord-ovest
export const RB = road([[-23.4, -569.3], [-18.5, -573.5], [3.2, -579.0], [15.8, -584.8], [30.9, -594.9], [52.0, -614.3], [57.3, -619.2], [68.1, -627.2], [80.6, -635.6], [91.9, -636.8]]); // sinistra = nord
export const onR = (R, s, l) => { const q = R.C.at(s); return [q.x + q.nx * l, q.y + q.ny * l]; };
export const sOf = (R, x, y) => R.C.proj(x, y).s;
// la carreggiata vera di via Tito Livio fra il bivio e la curva corre ~1.2 m più a nord-ovest dell'asse OSM (l'asfalto largo
// 6.5 m coprirebbe lo spigolo di T19 e i muretti): si spostano il nodo del bivio e quello della curva, solo per l'asfalto.
// Le costruzioni qui sotto restano agganciate agli assi OSM originali (RA, RB).
export function prepareTitoLivioA(map) {
  const sh = [-0.775 * 1.2, 0.632 * 1.2], near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 0.3; let n = 0;
  for (const r of map.roads) { if (r.name !== 'Via Tito Livio') continue;
    for (const p of r.pts) if (near(p, -23.4, -569.3) || (r.t === 'tertiary' && near(p, -3.0, -544.3))) { p[0] += sh[0]; p[1] += sh[1]; n++; }
    // ramo residenziale: fra il muro del glicine (2.9 m a nord dell'asse) e lo spigolo di T21 (1.8 m a sud) passano 4.7 m,
    // la carreggiata vera è di ~4.6 m: asse spostato di 0.55 m verso nord nei due nodi del tratto e larghezza 4.6
    if (r.t === 'residential' && r.pts.some((p) => near(p, 3.2, -579.0))) { r.w = 4.6;
      for (const p of r.pts) { if (near(p, -18.5, -573.5) || near(p, 3.2, -579.0)) { p[0] += 0.246 * 0.55; p[1] += 0.969 * 0.55; n++; } } } }
  if (n < 5) console.warn('[tito livio] nodi del bivio non trovati', n);
}
export const segM = (A, B) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); return { a, L: Math.hypot(B[0] - A[0], B[1] - A[1]), M: new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]) }; };

// ---------------------------------------------------------------- colori
const RUST = '#5e3524', IRON = '#2c2a28', GRYI = '#3c3e3c', BRN = '#6a4630', ROLB = '#8a5a3a', ROLG = '#a6a9ab';

// ---------------------------------------------------------------- texture
const OW = {
  t19: { base: '#dedbd2', under: '#b6b2a6', brick: 0.08, flakes: 2, mould: 0.38, tide: 0.6, damp: 0.4 },
  t20: { base: '#bab7ae', under: '#9e9b93', brick: 0.04, flakes: 3, mould: 0.75, damp: 0.45 },
  t22: { base: '#bebbb2', under: '#a29f96', brick: 0.04, flakes: 2, mould: 0.7, damp: 0.4 },
  t22w: { base: '#e8dfc8', under: '#d0c6ae', brick: 0, flakes: 0, mould: 0.28, damp: 0.25 },
  t25: { base: '#dccb8e', under: '#c6b47c', brick: 0, flakes: 0, mould: 0.3, damp: 0.25 },
  t26: { base: '#aaa79d', under: '#908d85', brick: 0.04, flakes: 3, mould: 1.1, damp: 0.6 },
  cw: { base: '#aeaba1', under: '#95928a', brick: 0, flakes: 2, mould: 1.3, damp: 0.6 },
  rhO: { base: '#cf8a6e', under: '#b4705a', brick: 0.05, flakes: 3, mould: 0.55, damp: 0.4 },
  rhW: { base: '#e6d4a4', under: '#ccba8c', brick: 0.03, flakes: 2, mould: 0.5, damp: 0.3 },
  t27O: { base: '#c98a5e', under: '#b0744c', brick: 0, flakes: 0, mould: 0.35, damp: 0.35 },
  t27W: { base: '#ece6d6', under: '#d4d0c4', brick: 0, flakes: 0, mould: 0.22, damp: 0.2 },
  o5075: { base: '#b4b1a8', under: '#9c9990', brick: 0.03, flakes: 3, mould: 0.9, damp: 0.45 },
  o167: { base: '#e2a882', under: '#c99070', brick: 0.02, flakes: 2, mould: 0.45, damp: 0.35 },
};
export function tlTextures(canvasTex) {
  const r = mulberry(7717);
  const specks = (g, w, h, n, a = 0.08, s = 3) => { for (let k = 0; k < n; k++) { const q = r() * a; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${q})` : `rgba(255,255,255,${q})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };
  // cemento lavorato a riccioli (marrone, vuoti scuri sul giardino)
  const curls = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#323628'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a7060'; g.lineWidth = 8;
    for (let x = 0; x <= w; x += 64) { for (const y of [h * 0.3, h * 0.7]) { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.arc(x + 32, h / 2, 17, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#8a7060'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7); specks(g, w, h, 900, 0.12, 3);
  });
  // rivestimento in pietra a lastre (calcare chiaro, qualche lastra rosata o bruna)
  const stone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9c968a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = -(row % 2) * 30; x < w; x += 60) {
      const q = r(), c = q < 0.1 ? '#c8a088' : q < 0.18 ? '#a88870' : q < 0.5 ? '#ddd6c6' : q < 0.8 ? '#d2cab8' : '#c6beac';
      g.fillStyle = c; g.fillRect(x + 2, y + 2, 56, 28); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 2, y + 2, 56, 3); }
    specks(g, w, h, 2500, 0.1, 2);
  });
  // blocchi di cemento grigio (muri di cinta e tettoie)
  const blocks = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#6e6a62'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = -(row % 2) * 32; x < w; x += 64) { const v = 132 + r() * 22; g.fillStyle = `rgb(${v | 0},${(v - 4) | 0},${(v - 10) | 0})`; g.fillRect(x + 2, y + 2, 60, 28); }
    specks(g, w, h, 1800, 0.14, 2);
    for (let k = 0; k < 10; k++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,40,34,0.3)'); gr.addColorStop(1, 'rgba(40,40,34,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + r() * 8, h); }
  });
  // lamiera ondulata arrugginita
  const rustSheet = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a2a29c'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) { const x = (r() * w / 8 | 0) * 8, y0 = r() * h * 0.6, l = 30 + r() * 140, gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, 'rgba(150,76,40,0.75)'); gr.addColorStop(1, 'rgba(150,76,40,0)'); g.fillStyle = gr; g.fillRect(x, y0, 4 + r() * 10, l); }
    for (let k = 0; k < 60; k++) { const x = r() * w, y = r() * h, rad = 8 + r() * 30, gr = g.createRadialGradient(x, y, 1, x, y, rad), c = r() < 0.55 ? '160,84,44' : r() < 0.5 ? '120,110,100' : '190,190,184'; gr.addColorStop(0, `rgba(${c},0.5)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(30,20,14,0.28)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,220,190,0.1)'; g.fillRect(x + 4, 0, 2, h); }
  });
  // nicchia votiva (immagine sacra generica sotto il vetro)
  const votive = canvasTex(96, 128, (g, w, h) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a5a9a'; g.beginPath(); g.arc(w / 2, 46, 34, Math.PI, 0); g.lineTo(w / 2 + 34, h - 10); g.lineTo(w / 2 - 34, h - 10); g.fill();
    g.fillStyle = '#f2efe8'; g.beginPath(); g.arc(w / 2, 50, 10, 0, 7); g.fill(); g.fillStyle = '#e8e4f0'; g.beginPath(); g.moveTo(w / 2 - 12, 60); g.lineTo(w / 2 + 12, 60); g.lineTo(w / 2 + 18, h - 16); g.lineTo(w / 2 - 18, h - 16); g.fill(); g.fillStyle = '#4a78c8'; g.fillRect(w / 2 - 14, 74, 28, 6); });
  // cartello di precedenza (triangolo rovesciato)
  const yieldS = canvasTex(128, 112, (g, w, h) => { g.fillStyle = '#5a5c5e'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8262a'; g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, 4); g.lineTo(w / 2, h - 4); g.fill(); g.fillStyle = '#f6f6f2'; g.beginPath(); g.moveTo(26, 18); g.lineTo(w - 26, 18); g.lineTo(w / 2, h - 30); g.fill(); });
  return { curls, stone, blocks, rustSheet, votive, yieldS };
}

// ---------------------------------------------------------------- ferri (terna locale già impostata in kit.base)
// ringhiera a rombi con gli anelli nei nodi (terrazze anni Sessanta)
export function ringRail(kit, x0, x1, y, h, z, c = IRON) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  kit.box('metal', c, x0, x1, y + h - 0.04, y + h, z - 0.02, z + 0.02); kit.box('metal', c, x0, x1, y, y + 0.035, z - 0.015, z + 0.015);
  const n = Math.max(1, Math.round((x1 - x0) / 0.36)), st = (x1 - x0) / n, hh = h - 0.075, d = Math.hypot(st, hh), ang = Math.atan2(hh, st);
  for (let k = 0; k < n; k++) { const xm = x0 + (k + 0.5) * st;
    for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(d, 0.014, 0.014); g.rotateZ(sg * ang); geo(kit, 'metal', g, c, xm, y + 0.035 + hh / 2, z); }
    const t = new THREE.TorusGeometry(0.065, 0.008, 4, 12); geo(kit, 'metal', t, c, xm, y + 0.035 + hh / 2, z); }
  for (let x = x0; x <= x1 + 0.01; x += 1.2) kit.box('metal', c, Math.min(x, x1) - 0.02, Math.min(x, x1) + 0.02, y, y + h, z - 0.02, z + 0.02);
}
// ferro battuto a riccioli (cortile del bivio), lungo x da 0 a L sopra il muretto
export function curlIron(kit, L, y0, h, c = RUST) {
  for (const yy of [y0 + 0.03, y0 + h]) kit.box('metal', c, 0, L, yy - 0.018, yy + 0.018, -0.015, 0.015);
  for (let x = 0; x <= L + 0.01; x += 2.0) kit.box('metal', c, Math.min(x, L) - 0.03, Math.min(x, L) + 0.03, y0, y0 + h + 0.06, -0.03, 0.03);
  for (let x = 0.15, k = 0; x < L - 0.12; x += 0.3, k++) { kit.box('metal', c, x - 0.008, x + 0.008, y0, y0 + h, -0.008, 0.008);
    for (const [yy, rot] of [[y0 + h * 0.3, k % 2 ? 0 : Math.PI], [y0 + h * 0.7, k % 2 ? Math.PI : 0]]) { const t = new THREE.TorusGeometry(0.1, 0.008, 3, 10, Math.PI * 1.5); t.rotateZ(rot); geo(kit, 'metal', t, c, x + 0.15, yy, 0); } }
}
// ferro a ovali allungati (recinzioni sulla via)
export function ovalIron(kit, L, y0, h, c = GRYI) {
  for (const yy of [y0 + 0.03, y0 + h]) kit.box('metal', c, 0, L, yy - 0.016, yy + 0.016, -0.012, 0.012);
  for (let x = 0; x <= L + 0.01; x += 2.0) kit.box('metal', c, Math.min(x, L) - 0.025, Math.min(x, L) + 0.025, y0, y0 + h + 0.04, -0.025, 0.025);
  for (let x = 0.2; x < L - 0.15; x += 0.36) { const t = new THREE.TorusGeometry(0.17, 0.008, 3, 16); t.scale(1, (h - 0.12) / 0.36, 1); geo(kit, 'metal', t, c, x, y0 + h / 2 + 0.015, 0); }
}
// tetto o lastra inclinata in terna locale: x da x0 a x1, dal bordo alto (zH, yH) al bordo basso (zL, yL)
export function slope(kit, mat, c, x0, x1, zH, yH, zL, yL, th = 0.04) {
  const len = Math.hypot(zL - zH, yH - yL), g = new THREE.BoxGeometry(x1 - x0, th, len); g.rotateX(Math.atan2(yH - yL, zL - zH)); geo(kit, mat, g, c, (x0 + x1) / 2, (yH + yL) / 2, (zH + zL) / 2);
}
// arcata: pilastri e archi a tutto sesto pieni fino a yTop (prisma nel piano della facciata, da z0 a z1)
export function arcade(kit, mat, c, xs, ySpring, yTop, z0, z1) {
  for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], cx = (a + b) / 2, R = (b - a) / 2, pts = [[a, yTop], [a, ySpring]];
    for (let k = 1; k < 16; k++) { const t = Math.PI - (k / 16) * Math.PI; pts.push([cx + Math.cos(t) * R, ySpring + Math.sin(t) * R]); }
    pts.push([b, ySpring], [b, yTop]); kit.prism(mat, c, pts, z0, z1); }
}

// ======================================================================== costruzione
export function buildTitoLivioA({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(7741);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tx = tlTextures(canvasTex);
  let owSeed = 901; const ow = (key, Lf, H, hs) => oldWallTex(canvasTex, Lf, H, hs.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]), OW[key], owSeed++);
  const T = (x, y, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = Bm.get(TA[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const segCol = (A, B, hw, h) => { const { a, L } = segM(A, B); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, hw, a), h); };
  // lato i del poligono P: kit.base sulla facciata (z fuori), t(u) in metri da P[i]
  const face = (P, i, fn) => { const e = framesOf(P)[i]; kit.base = e.M; fn(fromEnd(e, P[i]), e.L, e); I(kit); };
  // tratto dritto tra due punti dati: x lungo A→B, z a destra
  const seg = (A, B, fn) => { const s = segM(A, B); kit.base = s.M; fn({ ...s, A, B }); I(kit); };
  // tratti lungo una strada da s0 a s1 alla distanza l (l > 0 a sinistra), sempre con la strada a destra (z verso la strada)
  const runR = (R, s0, s1, l, fn) => { const ks = [s0, ...R.S.filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1];
    for (let i = 0; i < ks.length - 1; i++) { let A = onR(R, ks[i] + 0.001, l), B = onR(R, ks[i + 1] - 0.001, l); if (l < 0) [A, B] = [B, A]; seg(A, B, (q) => fn({ ...q, i })); } };
  // collisore di un tratto lungo la strada, spezzato sui nodi come runR (una corda sola taglierebbe la curva)
  const colR = (R, s0, s1, l, hw, h) => { const ks = [s0, ...R.S.filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1];
    for (let i = 0; i < ks.length - 1; i++) segCol(onR(R, ks[i] + 0.001, l), onR(R, ks[i + 1] - 0.001, l), hw, h); };
  // rivestimento a texture sulla griglia della facciata coi vani lasciati scoperti (ogni pezzo prende la sua parte di texture)
  const cladG = (M, x0, x1, y0, y1, map, holes, z = 0.012, tw = 4, th = 3) => {
    const H = holes.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]).filter((h) => h[1] > x0 && h[0] < x1 && h[3] > y0 && h[2] < y1);
    const xs = [...new Set([x0, x1, ...H.flatMap((h) => [h[0], h[1]]).map((v) => Math.min(x1, Math.max(x0, v)))])].sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...H.flatMap((h) => [h[2], h[3]]).map((v) => Math.min(y1, Math.max(y0, v)))])].sort((a, b) => a - b);
    const cell = (xa, xb, ya, yb) => { const w = xb - xa, h = yb - ya; if (w < 0.01 || h < 0.01) return;
      const u0 = (xa - x0) / tw, u1 = (xb - x0) / tw, v0 = ya / th, v1 = yb / th;
      const m = tp(M, xa + w / 2, ya + h / 2, z, w, h, map); const uv = m?.geometry?.attributes?.uv; if (uv) { uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true; } };
    for (let j = 0; j < ys.length - 1; j++) { const ya = ys[j], yb = ys[j + 1], ym = (ya + yb) / 2; if (yb - ya < 0.01) continue; let run = null;
      const flush = (xe) => { if (run !== null && xe - run > 0.01) cell(run, xe, ya, yb); run = null; };
      for (let i = 0; i < xs.length - 1; i++) { const xm = (xs[i] + xs[i + 1]) / 2, inH = H.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3]); if (inH) flush(xs[i]); else if (run === null) run = xs[i]; }
      flush(x1); }
  };
  // muro vecchio: una texture per facciata (colature dalla gronda e dai davanzali, umidità alla base)
  const oldWall = (Lf, H, hs, key, y0 = 0, y1 = H) => cladG(kit.base, 0, Lf, y0, y1, ow(key, Lf, H, hs), hs, 0.012, Lf, H);
  // finestrella con l'inferriata e il vano buio
  const grateWin = (Op, x, y, w, h, o2 = {}) => { Op.hole(x, y, w, h);
    kit.box('dark', '#141210', x - w / 2, x + w / 2, y, y + h, 0.001, 0.005); for (const [a, b] of [[y, y + 0.05], [y + h - 0.05, y + h]]) kit.box('matte', o2.frame ?? '#7a7266', x - w / 2, x + w / 2, a, b, 0, 0.05);
    for (const sx of [-1, 1]) kit.box('matte', o2.frame ?? '#7a7266', x + sx * w / 2 - 0.03, x + sx * w / 2 + 0.03, y, y + h, 0, 0.05);
    kit.box('glass', '#2e3840', x - w / 2 + 0.06, x + w / 2 - 0.06, y + 0.06, y + h - 0.06, 0.005, 0.01);
    for (let xx = x - w / 2 + 0.1; xx < x + w / 2 - 0.05; xx += 0.11) kit.box('metal', o2.bar ?? IRON, xx - 0.011, xx + 0.011, y, y + h, 0.05, 0.072);
    for (const yy of [y + 0.12, y + h - 0.12]) kit.box('metal', o2.bar ?? IRON, x - w / 2, x + w / 2, yy - 0.011, yy + 0.011, 0.045, 0.065);
    if (o2.sill !== false) kit.box('matte', '#a8a296', x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.06, y, -0.02, 0.06); };
  // grata a rombi davanti a una finestra con l'avvolgibile
  const diamondGrate = (x, y, w, h, c = IRON) => { const z = 0.1, n = Math.max(2, Math.round(w / 0.26));
    for (const [a, b] of [[y - 0.02, y + 0.02], [y + h - 0.02, y + h + 0.02], [y + h * 0.42 - 0.012, y + h * 0.42 + 0.012]]) kit.box('metal', c, x - w / 2 - 0.05, x + w / 2 + 0.05, a, b, z - 0.015, z + 0.015);
    for (const sx of [-1, 1]) kit.box('metal', c, x + sx * (w / 2 + 0.03) - 0.02, x + sx * (w / 2 + 0.03) + 0.02, y, y + h, z - 0.015, z + 0.015);
    const st = (w + 0.06) / n, d = Math.hypot(st, h), an = Math.atan2(h, st);
    for (let k = 0; k < n; k++) for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(d * (h / (h)) , 0.016, 0.014); g.scale(1, 1, 1); g.rotateZ(sg * an); const gx = x - w / 2 - 0.03 + (k + 0.5) * st; geo(kit, 'metal', g, c, gx, y + h / 2, z); } };
  // avvolgibile marrone o grigio (finestra moderna nel vano: telaio, vetro, guide)
  const roll = (Op, x, y, w, h, c, cl, o2 = {}) => Op.rw(x, y, w, h, c, cl, { frame: o2.frame ?? '#f0eee8', sill: o2.sill ?? '#d8d4ca', ...o2 });
  // tendina a vetro (case vecchie)
  const conPole = (x, y, h = 9.0) => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.1, 0.16, h, 8); g.translate(0, h / 2, 0); kit.add('matte', g, '#b8b6ae');
    kit.box('metal', '#5a5c5e', -0.6, 0.6, h - 0.45, h - 0.38, -0.04, 0.04); for (const sx of [-0.5, 0, 0.5]) { const c = new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8); geo(kit, 'matte', c, '#e8e6e0', sx, h - 0.3, 0); }
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.16, 0.16, 0), 3); };
  const slimLamp = (x, y, armA = 0) => { kit.base = T(x, y, armA); const g = new THREE.CylinderGeometry(0.05, 0.08, 7.4, 8); g.translate(0, 3.7, 0); kit.add('metal', g, '#9aa0a4');
    kit.box('metal', '#9aa0a4', -0.03, 0.03, 7.25, 7.32, 0, 1.3); kit.box('metal', '#8a8e92', -0.16, 0.16, 7.16, 7.3, 0.9, 1.5); kit.box('glass', '#f4f0dc', -0.13, 0.13, 7.12, 7.16, 0.95, 1.45);
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.09, 0.09, 0), 7); };
  const pot = (x, y, r0 = 0.22, h = 0.35, c = '#b0603c', plant = '#4f7a34', kind = 'box') => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(r0, r0 * 0.78, h, 10); g.translate(0, h / 2, 0); kit.add('matte', g, c);
    if (kind === 'agave') for (let k = 0; k < 9; k++) { const a = k * 0.7, b = new THREE.BoxGeometry(0.06, 0.7, 0.02); b.translate(0, 0.35, 0); b.rotateZ(0.55); b.rotateY(a); geo(kit, 'leaf', b, '#7a9a8a', 0, h - 0.05, 0); }
    else hedgeBox(kit, -r0 * 1.1, r0 * 1.1, h - 0.05, h + r0 * 1.6, -r0 * 1.1, r0 * 1.1, kind, { ends: [true, true] });
    I(kit); };
  // glicine: massa di foglie sopra il muro, che ricade verso la strada (z+), coi grappoli lilla
  const wisteria = (L, y0, y1, zIn, zOut) => { hedgeBox(kit, 0, L, y0, y1, zIn, zOut, 'wisteria', { ends: [true, true] });
    hedgeBox(kit, 0.2, L - 0.2, y0 - 0.9, y0 + 0.2, zOut - 0.25, zOut + 0.05, 'wisteria', { dens: 0.6 });
    for (let x = 0.1; x < L - 0.08; x += 0.07 + rnd() * 0.12) { const hh = 0.18 + rnd() * 0.24, yy = y0 - 0.5 + rnd() * (y1 - y0 + 0.2), z = zOut - 0.1 + rnd() * 0.18, c = ['#c4b2e0', '#d4c8ea', '#b09ccc', '#cabce4'][rnd() * 4 | 0];
      kit.box('leaf', c, x - 0.03, x + 0.03, yy - hh, yy - hh * 0.5, z, z + 0.05); kit.box('leaf', c, x - 0.045, x + 0.045, yy - hh * 0.5, yy, z - 0.005, z + 0.06); } }; // grappolo pendente, più largo in alto

  // ==================================================== T19: cubo bianco con la terrazza sul tetto
  {
    const P = [[-14.4, -561.8], [-10.6, -557.1], [-9.2, -565.9], [-13.8, -566.6]], H = 5.75, FA = '#5c4a3e';
    extrude(kit, P, 0, H, 'plaster', '#d6d3c9'); extrude(kit, P, H, H + 0.2, 'matte', '#6c6862');
    for (let i = 0; i < 4; i++) face(P, i, (t, Lf) => {
      kit.box('matte', FA, -0.2, Lf + 0.2, H - 0.3, H + 0.2, 0, 0.2); kit.box('matte', shade(FA, 0.75), -0.2, Lf + 0.2, H - 0.32, H - 0.29, 0, 0.18); // cornicione marrone
      kit.box('plaster', '#cbc8be', 0, Lf, H + 0.2, H + 0.42, -0.16, 0.0); kit.box('matte', '#b6b2a8', -0.02, Lf + 0.02, H + 0.42, H + 0.46, -0.18, 0.02); // muretto
      ringRail(kit, 0.08, Lf - 0.08, H + 0.46, 0.78, -0.08);
      if (i === 1) return;
      const hs = [], Op = opn(kit, hs);
      if (i === 0) { // su via Tito Livio: finestrella con l'inferriata, basculante rossa a doghe, finestra con l'avvolgibile
        grateWin(Op, t(2.05), 1.2, 0.62, 0.55);
        { const x = t(4.5); Op.hole(x, 0, 2.2, 2.15); kit.box('matte', '#8e3b34', x - 1.1, x + 1.1, 0, 2.15, 0.001, 0.03); for (let y = 0.12; y < 2.1; y += 0.11) kit.box('matte', '#76302a', x - 1.06, x + 1.06, y - 0.012, y + 0.012, 0.03, 0.038);
          for (const sx of [-1, 1]) kit.box('matte', '#9a958a', x + sx * 1.13 - 0.04, x + sx * 1.13 + 0.04, 0, 2.2, 0, 0.05); kit.box('matte', '#9a958a', x - 1.17, x + 1.17, 2.15, 2.22, 0, 0.05); kit.box('metal', '#9a9ea2', x - 0.1, x + 0.1, 0.95, 1.0, 0.03, 0.06); }
        roll(Op, t(3.85), 3.25, 0.9, 1.3, ROLB, 0.32, { frame: '#e8e4da' });
        kit.box('metal', '#8a8e90', t(0.35) - 0.02, t(0.35) + 0.02, 0.3, H - 0.3, 0.02, 0.05); // filo esterno
      } else if (i === 2) { // a sud sul cortile: porta col tettuccio, finestra, finestra di sopra
        const xd = t(1.25); Op.hole(xd, 0.05, 0.9, 2.1); sdoor(kit, xd, 0.05, 0.9, 2.1, '#6a4a34', { panels: true, frame: '#e8e4da' });
        kit.box('matte', '#5c4c40', xd - 0.75, xd + 0.75, 2.38, 2.44, 0, 0.75); slope(kit, 'matte', '#7a6658', xd - 0.75, xd + 0.75, 0.02, 2.62, 0.78, 2.4, 0.03);
        roll(Op, t(3.2), 1.0, 0.8, 1.2, ROLB, 0.4); roll(Op, t(1.6), 3.4, 0.9, 1.25, ROLB, 0.25);
        kit.box('matte', '#a24a36', t(3.95) - 0.3, t(3.95) + 0.3, 0, 0.95, 0.0, 0.32); kit.box('metal', '#8a8a86', t(3.95) - 0.26, t(3.95) + 0.26, 0.1, 0.85, 0.32, 0.34); // armadietto dei contatori in muratura
      } else if (i === 3) { kit.box('metal', '#8a8c8c', t(0.2) - 0.04, t(0.2) + 0.04, 0, H - 0.3, 0.02, 0.1); } // verso il bivio: muro cieco, solo il pluviale
      oldWall(Lf, H - 0.3, hs, 't19');
      if (i === 0) { tp(kit.base, t(3.0), 0.5, 0.016, 1.4, 0.9, ow('t19', 1.4, 0.9, [])); } // rappezzo scrostato vicino al portone
    });
    // canna fumaria alta di cemento e comignolo col cappello, sedia e stendino sulla terrazza
    kit.base = T(-13.0, -565.6, 0.18); kit.box('plaster', '#bcb8ae', -0.3, 0.3, H, 9.0, -0.24, 0.24); kit.box('matte', '#8a867e', -0.34, 0.34, 9.0, 9.1, -0.28, 0.28); kit.box('dark', '#2a2a28', -0.2, 0.2, 8.6, 8.95, 0.24, 0.245); I(kit);
    chimney(kit, -12.0, -565.3, H, 7.7, { w: 0.42, d: 0.42, col: '#cfcac0', style: 'slab', rot: 0.18 });
    kit.base = T(-11.9, -561.0, 0.5); kit.box('matte', '#c8302a', -0.3, 0.3, H + 0.6, H + 0.66, -0.9, 0.5); kit.box('matte', '#c8302a', -0.3, 0.3, H + 0.66, H + 1.25, -0.95, -0.85); kit.box('metal', '#e8e8e4', -0.6, 0.6, H + 0.2, H + 1.2, 1.0, 1.02); I(kit);
    antenna(kit, -10.9, -558.0, H + 0.2, 2.4);
    done('T19', [P]);
  }

  // ==================================================== T20: casa grigia a tre piani col timpano sulla via
  {
    const P = [[-3.4, -555.9], [-1.9, -564.8], [-9.2, -565.9], [-10.6, -557.1]], H = 7.7, F = frame([-10.6, -557.1], 0.1651);
    extrude(kit, P, 0, H, 'plaster', '#b8b5ac');
    roof(kit, P, H + 0.5 * 0.42, { ob: obF(F, 0, 7.3, -9.0, 0, true), gable: true, eave: 0.5, pitch: 0.42, col: '#6e5a50', fascia: '#5a3e34', fasciaH: 0.22, soffit: '#cfcbc2', gutter: '#6a4a3a', wall: '#b8b5ac' });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); // nord, sulla via (t da T19)
      roll(Op, t(4.6), 0.9, 1.0, 1.3, ROLB, 0.28); roll(Op, t(4.6), 3.7, 1.0, 1.35, ROLB, 0.35); Op.plain(t(4.3), 6.55, 0.55, 0.7, { frame: '#e8e4da' });
      pipe(kit, t(6.5), 0, H, '#7a7c7c', 0.08); kit.box('metal', '#9a9c9c', t(5.7) - 0.02, t(5.7) + 0.02, 0.4, 3.2, 0.02, 0.05);
      oldWall(Lf, H, hs, 't20'); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud sul cortile (t da est)
      const xd = t(1.7); Op.hole(xd, 0.05, 0.9, 2.15); sdoor(kit, xd, 0.05, 0.9, 2.15, '#5a3e2c', { glazed: true, frame: '#e8e4da' }); kit.box('matte', '#6a5040', xd - 0.7, xd + 0.7, 2.4, 2.46, 0, 0.7);
      roll(Op, t(4.6), 0.95, 1.0, 1.25, ROLB, 0.4); for (const u of [1.7, 4.6]) { roll(Op, t(u), 3.7, 1.0, 1.3, ROLB, 0.3); roll(Op, t(u), 6.2, 0.9, 1.1, ROLB, 0.45); }
      pipe(kit, t(6.9), 0, H, '#7a7c7c', 0.08); oldWall(Lf, H, hs, 't20'); });
    face(P, 2, (t, Lf) => { const hs = []; oldWall(Lf, H, hs, 't20', 5.9, H); }); // ovest sopra la terrazza di T19
    chimney(kit, -6.2, -563.4, H, 10.3, { w: 0.5, d: 0.5, col: '#bdb9b0', style: 'cotto', cap: '#8a5040' });
    kit.base = T(-8.6, -559.0); const g = new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8); g.translate(0, H + 1.6, 0); kit.add('metal', g, '#8a8c8e'); I(kit);
    // palma coperta d'edera e cespugli nel giardinetto
    tree('palm', -5.9, -554.3, 6.8, 0.8, '#5a7a3a'); kit.base = T(-5.9, -554.3); hedgeBox(kit, -0.38, 0.38, 0, 4.9, -0.38, 0.38, 'ivy', { ends: [true, true] }); hedgeBox(kit, -0.5, 0.5, 0, 1.2, -0.5, 0.5, 'ivy', { ends: [true, true] }); I(kit);
    bush(-7.6, -555.4, 1.0, 0.8, '#4f7a34'); bush(-4.2, -553.6, 0.9, 0.7, '#5a8a3a'); pot(-8.8, -556.2, 0.2, 0.3, '#b0603c', '#5a7a3a', 'agave');
    done('T20', [P]);
  }

  // ==================================================== T22: grigia a tre piani col balconcino; coda sud bianca coi coppi
  {
    const PN = [[-2.7, -560.3], [1.4, -559.3], [2.3, -563.9], [3.7, -563.7], [3.85, -566.5], [-1.9, -566.5]], HN = 8.3;
    const PS = [[-1.9, -566.5], [3.85, -566.5], [4.1, -571.2], [-1.2, -571.9]], HS = 6.0;
    extrude(kit, PN, 0, HN, 'plaster', '#bcb9b0'); extrude(kit, PS, 0, HS, 'plaster', '#e4e1d8');
    const F = frame([-2.7, -566.5], 0);
    roof(kit, PN, HN + 0.45 * 0.42, { ob: obF(F, -0.1, 6.6, 0, 7.2, true), gable: true, eave: 0.45, pitch: 0.42, col: '#6e5a50', fascia: '#5a3e34', fasciaH: 0.22, gutter: '#6a4a3a', wall: '#bcb9b0' });
    roof(kit, PS, HS + 0.45 * 0.42, { eave: 0.45, pitch: 0.42, col: '#a8553c', fascia: '#8a6a56', fasciaH: 0.18, soffit: '#e0dcd2', gutter: '#7a5a46', wall: '#e4e1d8' });
    face(PN, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // nord, verso la via oltre il giardinetto
      const xd = t(2.5); Op.hole(xd, 0.05, 1.0, 2.2); sdoor(kit, xd, 0.05, 1.0, 2.2, '#5a3e2c', { glazed: true, frame: '#e8e4da' }); roll(Op, t(0.9), 0.95, 0.7, 1.1, ROLB, 0.3);
      kit.base = kit.base; roll(Op, t(2.5), 2.95, 1.0, 2.15, ROLB, 0.15, { sill: null }); Op.plain(t(2.5), 6.0, 0.8, 1.1, { frame: '#e8e4da' });
      { const [a, b] = [t(1.4), t(3.6)].sort((p, q) => p - q); kit.box('matte', '#c8c4ba', a, b, 2.78, 2.95, 0, 0.85); kit.box('metal', IRON, a, b, 3.85, 3.9, 0.8, 0.86); kit.box('metal', IRON, a, b, 3.0, 3.03, 0.8, 0.84);
        for (let x = a + 0.08; x < b - 0.03; x += 0.12) kit.box('metal', IRON, x - 0.01, x + 0.01, 2.95, 3.88, 0.82, 0.84); for (const x of [a + 0.03, b - 0.03]) { kit.box('metal', IRON, x - 0.02, x + 0.02, 2.95, 3.9, 0.0, 0.86); kit.box('metal', IRON, x - 0.015, x + 0.015, 3.85, 3.9, 0, 0.84); }
        for (let x = a + 0.3; x < b - 0.2; x += 0.5) { const tr = new THREE.TorusGeometry(0.1, 0.01, 3, 10); geo(kit, 'metal', tr, IRON, x, 3.42, 0.83); } }
      pipe(kit, t(Lf - 0.2), 0, HN, '#7a7c7c', 0.08); oldWall(Lf, HN, hs, 't22'); });
    face(PN, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(2.3), 3.7, 0.9, 1.2, ROLB, 0.4); roll(Op, t(2.3), 6.3, 0.8, 1.0, ROLB, 0.4); oldWall(Lf, HN, hs, 't22'); });
    face(PN, 5, (t, Lf) => { const hs = []; oldWall(Lf, HN, hs, 't22'); });
    face(PS, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(1.6), 0.95, 0.9, 1.2, ROLB, 0.4); roll(Op, t(1.6), 3.5, 0.9, 1.25, ROLB, 0.3); roll(Op, t(4.0), 3.5, 0.9, 1.25, ROLB, 0.5);
      oldWall(Lf, HS, hs, 't22w'); });
    face(PS, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(2.4), 3.5, 0.9, 1.2, ROLB, 0.35); roll(Op, t(1.2), 0.95, 0.8, 1.2, ROLB, 0.5); oldWall(Lf, HS, hs, 't22w'); });
    face(PS, 2, (t, Lf) => { const hs = []; oldWall(Lf, HS, hs, 't22w', 2.9, HS); });
    chimney(kit, 1.2, -565.0, HN, 10.6, { w: 0.5, d: 0.45, col: '#bcb9b0', style: 'cotto', cap: '#8a5040' });
    // muretto col ferro a ovali lungo via Tito Livio dall'angolo di T19 al cancello e dal cancello a T25
    { const sA = sOf(RA, -5.6, -552.2), s0 = sOf(RA, -10.6, -557.1) + 0.05, s1 = sOf(RA, -4.5, -549.5) - 0.15;
      for (const [a, b] of [[s0, sA - 0.25], [sA + 1.5, s1]]) { runR(RA, a, b, -2.35, ({ L }) => { kit.box('matte', '#c2beb4', 0, L, 0, 0.4, -0.12, 0.12); kit.box('matte', '#b2aea4', -0.02, L + 0.02, 0.4, 0.44, -0.14, 0.14); ovalIron(kit, L, 0.44, 0.9); });
        colR(RA, a, b, -2.35, 0.14, 1.35); }
      surface(o, [onR(RA, s0, -2.5), onR(RA, s1, -2.5), [-4.5, -549.5], [-2.0, -559.1], [-3.4, -555.9], [-10.6, -557.1]], 'grass', 0.066);
      const A = onR(RA, sA - 0.25, -2.35), B = onR(RA, sA + 1.5, -2.35); surface(o, [A, B, [-2.4, -558.8], [-3.0, -558.9]], 'concrete', 0.07); }
    // cancello sulla via: due pilastri di pietra e il cancelletto nero, cassetta delle lettere
    { const sA = sOf(RA, -5.6, -552.2); const A = onR(RA, sA, -2.35), B = onR(RA, sA + 1.25, -2.35), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      for (const p of [A, B]) { kit.base = T(p[0], p[1], a); kit.box('matte', '#b6ae9e', -0.22, 0.22, 0, 1.55, -0.22, 0.22); kit.box('matte', '#c8c0b0', -0.26, 0.26, 1.55, 1.63, -0.26, 0.26); for (let y = 0.25; y < 1.5; y += 0.25) kit.box('matte', '#a49c8c', -0.225, 0.225, y - 0.012, y, -0.225, 0.225); I(kit); col.addPolygon(boxPolyRot(p[0], -p[1], 0.24, 0.24, a), 1.6); }
      const s = segM(A, B); kit.base = s.M; for (let x = 0.3; x < s.L - 0.25; x += 0.11) kit.box('metal', IRON, x - 0.01, x + 0.01, 0.06, 1.3, -0.01, 0.01); for (const y of [0.08, 1.26]) kit.box('metal', IRON, 0.22, s.L - 0.22, y, y + 0.04, -0.015, 0.015); mailbox(kit, s.L + 0.2, 1.0); I(kit); }
    done('T22', [PN, PS]);
  }

  // ==================================================== T23: tettoia in blocchi col tetto di lamiera arrugginita
  {
    const P = [[4.0, -575.2], [-0.3, -574.1], [0.1, -571.7], [4.1, -571.2]], F = frame([-0.3, -574.1], -0.2487);
    extrude(kit, P, 0, 2.35, 'matte', '#8e8a82');
    face(P, 0, (t, Lf) => { tp(kit.base, Lf / 2, 1.175, 0.012, Lf, 2.35, tx.blocks); });
    face(P, 3, (t, Lf) => { tp(kit.base, Lf / 2, 1.175, 0.012, Lf, 2.35, tx.blocks); });
    kit.base = F.M; slope(kit, 'matte', '#9c9c96', -0.15, 4.6, -3.9, 3.0, 0.35, 2.32, 0.03);
    for (let u = -0.1; u < 4.6; u += 0.075) slope(kit, 'matte', u % 0.15 < 0.075 ? '#8a8a84' : (u * 13) % 1 < 0.3 ? '#9a6a4a' : '#aaaaa4', u, u + 0.03, -3.9, 3.025, 0.35, 2.345, 0.02);
    kit.box('matte', '#6a3e2a', -0.15, 4.62, 2.2, 2.36, 0.3, 0.44); slope(kit, 'matte', '#6a3e2a', 4.56, 4.66, -3.9, 3.1, 0.38, 2.4, 0.12); // scossalina marrone
    kit.box('matte', '#9a5a40', 4.1, 4.55, 0, 2.55, -0.1, 0.32); for (let y = 0.075; y < 2.55; y += 0.075) kit.box('matte', '#7c4632', 4.095, 4.555, y - 0.01, y, -0.105, 0.325); // pilastro di mattoni
    I(kit);
    { const al = Math.atan2(0.68, 4.25), Ms = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(2.225, 2.66 + 0.04, -1.775)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + al)); tp(Ms, 0, 0, 0.0, 4.75, Math.hypot(4.25, 0.68), tx.rustSheet); }
    done('T23', [P]);
  }

  // ==================================================== T25: casa gialla a due piani sulla via
  {
    const P = [[-2.0, -559.1], [-4.5, -549.5], [0.0, -547.8], [-0.4, -546.4], [5.6, -544.3], [8.8, -553.4], [2.1, -556.2], [2.7, -557.7]], H = 6.0, F = frame([-4.5, -549.5], 0.3613), YL = '#dccb8e';
    extrude(kit, P, 0, H, 'plaster', YL);
    roof(kit, P, H + 0.55 * 0.42, { ob: obF(F, -1.1, 11.3, -9.9, 1.3), gable: true, eave: 0.55, pitch: 0.42, col: '#5a4a42', fascia: '#3e342e', fasciaH: 0.24, soffit: '#d6cfb8', gutter: '#4a3a30', wall: YL });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // blocco sud sulla via (t da sud-ovest)
      grateWin(Op, t(2.3), 0.85, 1.25, 1.35, { frame: '#e8e4da', bar: '#4a4440' }); roll(Op, t(2.3), 3.55, 1.1, 1.35, ROLB, 0.42);
      kit.box('plaster', '#ece4c8', t(3.4) - 0.55, t(3.4) + 0.5, 1.45, 2.55, 0.013, 0.016); // rappezzo d'intonaco nuovo
      kit.box('matte', '#9a9890', t(4.45) - 0.2, t(4.45) + 0.2, 0.3, 0.9, 0, 0.18); pipe(kit, t(Lf - 0.08), 0, H, '#5a4a3e', 0.08);
      oldWall(Lf, H, hs, 't25'); });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); // blocco nord (t da ovest): finestra, portoncino, balcone
      roll(Op, t(0.9), 0.95, 0.85, 1.25, ROLB, 0.3);
      const xd = t(2.55); Op.hole(xd, 0.1, 1.0, 2.2); sdoor(kit, xd, 0.1, 1.0, 2.2, '#7a4a2a', { panels: true, frame: '#d8d0b8' });
      { const [a, b] = [xd - 0.85, xd + 0.85]; for (const x of [a + 0.1, b - 0.1]) { const g = new THREE.BoxGeometry(0.04, 0.04, 0.9); g.rotateX(0.5); geo(kit, 'metal', g, '#3a3634', x, 2.35, 0.4); }
        kit.box('metal', '#3a3634', a, b, 2.55, 2.6, 0, 0.95); kit.box('glass', '#a8b8be', a + 0.03, b - 0.03, 2.6, 2.62, 0.02, 0.92); }
      roll(Op, t(4.6), 0.95, 1.0, 1.25, ROLB, 0.35);
      Op.plain(t(1.0), 3.98, 1.45, 1.25, { frame: '#f0eee8', mull: 2 });
      roll(Op, t(3.4), 3.05, 0.9, 2.15, ROLB, 0.1, { sill: null }); roll(Op, t(5.4), 3.55, 0.8, 1.25, ROLB, 0.4);
      for (const [u0, u1] of [[0.1, 1.95], [2.7, 4.1]]) { const [a, b] = [t(u0), t(u1)].sort((p, q) => p - q); kit.box('matte', '#d4cfc4', a, b, 2.82, 3.02, 0, 1.0); kit.box('plaster', YL, a, b, 3.02, 3.95, 0.86, 1.0); for (const x of [a, b - 0.14]) kit.box('plaster', YL, x, x + 0.14, 3.02, 3.95, 0, 1.0); kit.box('matte', '#c8c2b4', a - 0.02, b + 0.02, 3.95, 4.0, -0.02, 1.04); } // due balconcini a parapetto pieno
      pipe(kit, t(2.0), 0, H, '#5a4a3e', 0.08); kit.box('matte', '#ece8de', t(4.0) - 0.08, t(4.0) + 0.08, 1.3, 1.5, 0, 0.05);
      oldWall(Lf, H, hs, 't25'); });
    face(P, 2, (t, Lf) => { const hs = []; oldWall(Lf, H, hs, 't25'); });
    face(P, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(3.0), 0.95, 0.9, 1.2, ROLB, 0.4); roll(Op, t(3.0), 3.55, 0.9, 1.2, ROLB, 0.5); roll(Op, t(6.5), 3.55, 0.9, 1.2, ROLB, 0.3); oldWall(Lf, H, hs, 't25'); });
    face(P, 5, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(2.0), 3.55, 0.9, 1.2, ROLB, 0.4); roll(Op, t(5.2), 0.95, 0.9, 1.2, ROLB, 0.4); oldWall(Lf, H, hs, 't25'); });
    chimney(kit, 0.2, -552.8, H, 9.3, { w: 0.5, d: 0.5, col: '#d4c48a', style: 'cotto', cap: '#8a5040' }); chimney(kit, 6.0, -549.6, H, 9.0, { w: 0.5, d: 0.5, col: '#d4c48a', style: 'cotto', cap: '#8a5040' });
    antenna(kit, 3.0, -550.8, 8.2, 2.2);
    // davanti: piazzale di cemento sul blocco sud, aiuola con la siepe bassa e l'acero rosso, muretto col ferro grigio e il cancelletto
    const sW = sOf(RA, -4.5, -549.5), sN = sOf(RA, 5.6, -544.3);
    surface(o, [onR(RA, sW - 0.3, -3.25), onR(RA, sW + 5.2, -3.25), [-0.1, -548.0], [-4.5, -549.5]], 'concrete', 0.07);
    runR(RA, sW + 5.3, sN + 0.2, -3.05, ({ L }) => { kit.box('matte', '#c4c0b6', 0, L, 0, 0.42, -0.12, 0.12); kit.box('matte', '#b4b0a6', 0, L, 0.42, 0.46, -0.14, 0.14);
      const g0 = L - 2.3, g1 = L - 1.2; kit.base = kit.base.clone();
      for (let x = 0.06; x < L - 0.03; x += 0.12) if (x < g0 - 0.05 || x > g1 + 0.05) kit.box('metal', '#5e6264', x - 0.01, x + 0.01, 0.46, 1.32, -0.01, 0.01);
      for (const y of [0.52, 1.28]) { kit.box('metal', '#5e6264', 0, g0, y, y + 0.03, -0.012, 0.012); kit.box('metal', '#5e6264', g1, L, y, y + 0.03, -0.012, 0.012); }
      for (let x = g0 + 0.08; x < g1 - 0.05; x += 0.1) kit.box('metal', '#6a6e70', x - 0.012, x + 0.012, 0.0, 1.35, -0.012, 0.012); kit.box('metal', '#6a6e70', g0, g1, 0.05, 0.09, -0.02, 0.02); kit.box('metal', '#6a6e70', g0, g1, 1.3, 1.35, -0.02, 0.02);
      hedgeBox(kit, 0.1, g0 - 0.6, 0.4, 1.15, -0.2, -0.95, 'box'); });
    { const A = onR(RA, sW + 5.3, -3.05), B = onR(RA, sN + 0.2, -3.05); segCol(A, B, 0.14, 1.3); }
    tree('broad', ...onR(RA, sW + 7.4, -4.3), 3.2, 0.55, '#a8302a', 0.5); bush(...onR(RA, sW + 8.4, -4.6), 0.9, 0.7, '#4f7a34');
    done('T25', [P]);
  }

  // ==================================================== casa a schiera col portico ad archi sul cortile (non in mappa)
  {
    const P = [[3.95, -557.6], [9.2, -557.0], [9.6, -566.2], [3.85, -566.5]], PG = [[3.95, -557.6], [9.2, -557.0], [9.52, -564.6], [3.88, -564.9]], H = 5.8;
    extrude(kit, PG, 0, 2.75, 'plaster', '#cf8a6e'); extrude(kit, P, 2.75, H, 'plaster', '#e6d4a4');
    const F = frame([3.85, -566.5], 0.0522);
    roof(kit, P, H + 0.5 * 0.45, { ob: obF(F, 0, 5.76, 0, 9.0), gable: true, eave: 0.5, pitch: 0.45, col: '#b0583e', fascia: '#8a5a44', fasciaH: 0.18, soffit: '#e0d6b8', gutter: '#7a4a36', wall: '#e6d4a4' });
    face(P, 2, (t, Lf) => { const hs = [[0, Lf, 0, 2.75]], Op = opn(kit, hs);
      const xs = [0, 0.42, Lf / 2 - 0.21, Lf / 2 + 0.21, Lf - 0.42, Lf]; for (let k = 0; k < xs.length; k += 2) kit.box('plaster', '#cf8a6e', xs[k], xs[k + 1], 0, 2.75, -1.6, 0.0);
      arcade(kit, 'plaster', '#cf8a6e', [0.42, Lf / 2 - 0.21], 1.6, 2.75, -0.3, 0.0); arcade(kit, 'plaster', '#cf8a6e', [Lf / 2 + 0.21, Lf - 0.42], 1.6, 2.75, -0.3, 0.0);
      kit.box('matte', '#d8cfb0', 0, Lf, 2.7, 2.8, 0, 0.06); // marcapiano
      roll(Op, t(1.5), 3.5, 0.9, 1.25, ROLB, 0.3, { frame: '#e8e0c8' }); roll(Op, t(4.2), 3.5, 0.9, 1.25, ROLB, 0.45, { frame: '#e8e0c8' });
      oldWall(Lf, H, hs, 'rhW', 2.8, H);
      // sotto il portico: porta, finestra, vasi e panca
      kit.box('dark', '#1d2226', t(1.4) - 0.45, t(1.4) + 0.45, 0, 2.15, -1.6, -1.595); sdoor(kit, t(1.4), 0.05, 0.9, 2.1, '#6a4630', { glazed: true, z: -1.6 });
      kit.box('dark', '#1d2226', t(4.3) - 0.5, t(4.3) + 0.5, 0.9, 2.1, -1.6, -1.597); kit.box('glass', '#2e3a44', t(4.3) - 0.45, t(4.3) + 0.45, 0.95, 2.05, -1.597, -1.59);
      kit.box('matte', '#8a6a4a', t(3.1) - 0.6, t(3.1) + 0.6, 0.42, 0.47, -1.5, -1.15); for (const sx of [-0.5, 0.5]) kit.box('matte', '#6a4a30', t(3.1) + sx - 0.04, t(3.1) + sx + 0.04, 0, 0.42, -1.45, -1.2);
    });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(4.0), 3.5, 0.8, 1.15, ROLB, 0.4); oldWall(Lf, H, hs, 'rhW', 2.75, H); oldWall(Lf, 2.75, [], 'rhO'); });
    for (const [x, y] of [[4.6, -566.1], [5.4, -566.15], [8.7, -566.0]]) pot(x, y, 0.2, 0.32, '#a85a38', '#4f7a34', rnd() < 0.5 ? 'box' : 'barberry');
    chimney(kit, 5.0, -560.5, H, 8.2, { w: 0.45, d: 0.45, col: '#e4dac0', style: 'cotto', cap: '#8a5040' });
    col.addPolygon(W_(PG), H);
  }

  // ==================================================== cortile in porfido e tettoia di legno coi saettoni ad arco
  {
    surface(o, [[4.0, -566.5], [9.6, -566.2], [14.7, -566.3], [14.7, -578.6], [8.2, -578.9], [4.3, -578.1], [4.2, -575.3]], 'porfido', 0.068);
    const F = frame([9.2, -577.4], 0), L = 5.5, D = 10.6, W = '#7a5a3e';
    kit.base = F.M;
    for (const u of [0.25, 2.75, 5.25]) { kit.box('matte', W, u - 0.09, u + 0.09, 0, 2.45, -0.09, 0.09); kit.box('matte', '#9a9690', u - 0.12, u + 0.12, 0, 0.08, -0.12, 0.12); }
    for (const u of [0.25, 5.25]) kit.box('matte', W, u - 0.09, u + 0.09, 0, 2.95, -D + 0.12, -D + 0.3);
    kit.box('matte', W, -0.1, L + 0.1, 2.45, 2.7, -0.1, 0.1); for (const u of [0.25, 2.75, 5.25]) kit.box('matte', W, u - 0.06, u + 0.06, 2.6, 2.75, -D + 0.2, 0.15);
    // saettoni ad arco dal palo alla trave
    for (const u of [0.25, 2.75, 5.25]) for (const sg of u > 0.3 && u < 5 ? [-1, 1] : [u < 1 ? 1 : -1]) { const t = new THREE.TorusGeometry(1.05, 0.055, 4, 10, Math.PI / 2); if (sg > 0) t.rotateZ(Math.PI / 2); geo(kit, 'matte', t, '#8a6848', u + sg * 1.05, 1.4, 0.0); }
    slope(kit, 'matte', '#a8463a', -0.25, L + 0.25, -D, 3.05, 0.35, 2.72, 0.04);
    for (let u = -0.2; u < L + 0.2; u += 0.16) slope(kit, 'matte', '#963e34', u, u + 0.05, -D, 3.085, 0.35, 2.755, 0.03);
    kit.box('matte', '#ecebe6', -0.25, L + 0.25, 2.42, 2.72, 0.33, 0.37); // tavola bianca di gronda
    // dentro: secchi, sacco, scatole
    for (const [u, v, c] of [[1.0, -0.8, '#e8e8e4'], [1.3, -0.9, '#dfe6ee'], [4.4, -1.0, '#f0f0ec']]) { const g = new THREE.CylinderGeometry(0.15, 0.13, 0.36, 10); g.translate(0, 0.18, 0); geo(kit, 'matte', g, c, u, 0, v); }
    kit.box('matte', '#d8d4ca', 0.5, 1.0, 0, 0.6, -D + 0.4, -D + 0.9);
    I(kit);
    for (const u of [0.25, 2.75, 5.25]) col.addPolygon(boxPolyRot(...[F.p(u, 0)].map(([x, y]) => [x, -y])[0], 0.12, 0.12, 0), 2.5);
    car(12.0, -571.0, 0.05, '#b8bcc0', 'sedan');
  }

  // ==================================================== lato nord del ramo: cortile del bivio, muro col glicine, cancello, blocchi, riccioli
  {
    const ON = 2.9;
    // ferro a riccioli arrugginito sul muretto: lungo via Tito Livio dall'angolo di T19 al bivio, poi sul ramo
    const P1 = onR(RA, sOf(RA, -14.4, -561.8) - 0.1, -2.3), P2 = onR(RA, 18.6, -2.3), P3 = onR(RB, 5.2, ON), P4 = onR(RB, sOf(RB, -6.6, -574.0), ON);
    const kerb = (L, h = 0.48, c = '#c2beb4') => { kit.box('matte', c, 0, L, 0, h, -0.13, 0.13); kit.box('matte', shade(c, 0.9), -0.02, L + 0.02, h, h + 0.05, -0.15, 0.15); };
    for (const [A, B] of [[P1, P2], [P2, P3], [P3, P4]]) { seg(A, B, ({ L }) => { kerb(L); curlIron(kit, L, 0.53, 0.95); }); segCol(A, B, 0.15, 1.5); }
    // cancelletto a riccioli e pilastrino di mattoni sull'angolo
    { const s = segM(P2, P3); kit.base = s.M; const x0 = s.L / 2 - 0.55; kit.box('matte', '#d0ccc2', 0, s.L, 0, 0.06, -0.2, 0.2);
      for (const x of [x0 - 0.2, x0 + 1.3]) { kit.box('matte', '#9a5a44', x - 0.2, x + 0.2, 0, 1.6, -0.2, 0.2); for (let y = 0.08; y < 1.6; y += 0.08) kit.box('matte', '#7e4a38', x - 0.205, x + 0.205, y - 0.008, y, -0.205, 0.205); kit.box('matte', '#b8b0a2', x - 0.24, x + 0.24, 1.6, 1.66, -0.24, 0.24); }
      I(kit); }
    // il cortile dietro: lastre di cemento, vasi, alberello
    surface(o, [P1, P2, P3, P4, [-1.4, -573.0], [-1.2, -571.9], [-1.9, -566.5], [-9.2, -565.9], [-13.8, -566.6]], 'concrete', 0.07);
    for (const [x, y, k] of [[-12.2, -567.6, 'box'], [-11.4, -567.7, 'barberry'], [-8.4, -567.0, 'box'], [-7.6, -567.1, 'agave'], [-15.8, -563.7, 'box'], [-15.2, -563.0, 'agave']]) pot(x, y, 0.2, 0.32, rnd() < 0.5 ? '#b0603c' : '#8a8a86', '#4f7a34', k);
    tree('broad', -16.4, -566.9, 3.6, 0.45, '#7a9a4a', 0.6);
    // tra il ferro e il muro col glicine: muretto con la siepe
    const sG0 = sOf(RB, -6.6, -574.0), sW1 = sOf(RB, 4.4, -576.3);
    runR(RB, sG0, sG0 + 3.2, ON, ({ L }) => { kerb(L, 0.55); hedgeBox(kit, 0, L, 0.5, 1.6, -0.15, -0.95, 'box'); }); colR(RB, sG0, sG0 + 3.2, ON, 0.15, 1.5);
    // muro di cemento macchiato alto 1.75 col glicine che strabocca (vite americana rossa all'inizio)
    const cwall = (L) => { kit.box('plaster', '#aeaba1', 0, L, 0, 1.75, -0.2, 0.0); kit.box('matte', '#9a978e', -0.02, L + 0.02, 1.75, 1.82, -0.22, 0.02); cladG(kit.base, 0, L, 0, 1.75, ow('cw', L, 1.75, []), [], 0.012, L, 1.75); };
    const sWe = sOf(RB, 1.6, -577.2); // il glicine finisce a metà della tettoia T23 (foto b03, b04)
    runR(RB, sG0 + 3.2, sWe, ON, ({ L, i }) => { cwall(L); wisteria(L, 1.8, 4.1, -2.6, 0.3); if (i === 0) hedgeBox(kit, 0, 1.4, 0.4, 2.4, 0.0, 0.25, 'barberry', { ends: [true, true] }); });
    runR(RB, sWe, sW1, ON, ({ L }) => { cwall(L); hedgeBox(kit, 0, 0.6, 1.4, 2.6, -0.4, 0.2, 'wisteria', { ends: [true, true] }); });
    colR(RB, sG0 + 3.2, sW1, ON, 0.2, 1.8);
    // cancello scorrevole grigio a sbarre bianche sul cortile in porfido
    const sG1 = sOf(RB, 8.3, -578.2);
    runR(RB, sW1, sG1, ON, ({ L }) => { for (const x of [0.12, L - 0.12]) kit.box('matte', '#b4b0a6', x - 0.15, x + 0.15, 0, 1.75, -0.15, 0.15);
      kit.box('metal', '#6a6e70', 0.3, L - 0.3, 0.05, 0.12, -0.03, 0.03); kit.box('metal', '#6a6e70', 0.3, L - 0.3, 1.42, 1.5, -0.03, 0.03); for (let x = 0.4; x < L - 0.35; x += 0.12) kit.box('metal', '#e8e8e4', x - 0.012, x + 0.012, 0.12, 1.42, -0.012, 0.012);
      kit.box('metal', '#5a5c5e', 0.3, L - 0.3, 0.0, 0.04, -0.05, 0.05); });
    colR(RB, sW1, sG1, ON, 0.12, 1.5);
    // muro di blocchi grigi davanti alla tettoia
    const sL0 = sOf(RB, 13.3, -579.6);
    runR(RB, sG1, sL0, ON, ({ L }) => { kit.box('matte', '#8e8a82', 0, L, 0, 1.8, -0.2, 0.0); tp(kit.base, L / 2, 0.9, 0.012, L, 1.8, tx.blocks); kit.box('matte', '#a8a49a', -0.02, L + 0.02, 1.8, 1.86, -0.22, 0.02); });
    colR(RB, sG1, sL0, ON, 0.2, 1.8);
    // recinzione in cemento lavorato a riccioli marrone sul muretto, coi vasi delle agavi
    const sL1 = sOf(RB, 27.0, -589.5);
    runR(RB, sL0, sL1, ON, ({ L }) => { kerb(L, 0.4, '#b8b4aa'); const n = Math.max(1, Math.round(L / 2.2)), st = L / n;
      for (let k = 0; k <= n; k++) kit.box('matte', '#7a6252', k * st - 0.09, k * st + 0.09, 0.4, 1.12, -0.09, 0.09);
      for (let k = 0; k < n; k++) { const a = k * st + 0.09, b = (k + 1) * st - 0.09; kit.box('matte', '#3a3c30', a, b, 0.45, 1.06, -0.03, -0.01); tp(kit.base, (a + b) / 2, 0.755, 0.012, b - a, 0.62, tx.curls); kit.box('matte', '#7a6252', a, b, 1.06, 1.12, -0.05, 0.05); } });
    colR(RB, sL0, sL1, ON, 0.14, 1.15);
    for (const s of [sL0 + 1.8, sL0 + 4.6, sL0 + 6.2]) pot(...onR(RB, s, ON + 0.5), 0.24, 0.36, '#b5643c', '#5a7a3a', 'agave');
  }

  // ==================================================== giardino col ciliegio, recinto in rete (T28), casa grigia o5075, casetta o1785, o5346
  {
    surface(o, [[14.7, -566.3], [20.8, -569.5], [28.3, -571.2], [29.5, -581.0], [27.2, -588.0], [14.7, -580.5]], 'grass', 0.066);
    tree('broad', 21.5, -582.4, 7.0, 1.05, '#7aa040', 0.62); bush(17.2, -579.2, 1.3, 1.0, '#5a8a3a'); bush(25.6, -585.0, 1.1, 0.9, '#4f7a34');
    // T28: recinto in rete verde su paletti bianchi
    { const P = [[28.5, -572.1], [21.4, -572.8], [20.8, -569.5], [27.9, -568.7]];
      for (let i = 0; i < 4; i++) face(P, i, (t, Lf) => { for (let u = 0; u <= Lf + 0.01; u += Lf / Math.max(1, Math.round(Lf / 2))) kit.box('metal', '#e8e8e4', u - 0.03, u + 0.03, 0, 1.45, 0.0, 0.06);
        kit.box('metal', '#e8e8e4', 0, Lf, 1.41, 1.47, 0, 0.06); kit.box('glass', '#3e5e3a', 0.02, Lf - 0.02, 0.02, 1.4, 0.02, 0.025); });
      done('T28', [P]);
      for (const [x, y] of [[23.0, -570.8], [25.8, -570.6]]) bush(x, y, 0.8, 0.8, '#6a9a44'); }
    // o5075: casa grigia a due piani col timpano verso la strada, canna d'acciaio e tubo nero
    { const P = [[22.2, -557.4], [26.3, -557.0], [27.9, -568.7], [20.8, -569.5], [18.3, -558.0]], H = 5.7, F = frame([20.8, -569.5], 0.112);
      extrude(kit, P, 0, H, 'plaster', '#b4b1a8');
      roof(kit, P, H + 0.45 * 0.45, { ob: obF(F, -0.3, 7.15, 0, 12.0, true), gable: true, eave: 0.45, pitch: 0.45, col: '#5e5a56', fascia: '#4a4440', fasciaH: 0.2, gutter: '#5a5654', wall: '#b4b1a8' });
      face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(5.6), 0.95, 0.9, 1.2, ROLB, 0.5); roll(Op, t(5.6), 3.6, 0.9, 1.2, ROLB, 0.4);
        kit.box('metal', '#9a9ea2', t(1.6) - 0.06, t(1.6) + 0.06, 3.2, 8.6, 0.05, 0.17); kit.box('metal', '#2a2a28', t(3.7) - 0.08, t(3.7) + 0.08, 0, 8.0, 0.05, 0.21);
        oldWall(Lf, H, hs, 'o5075'); });
      face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [2.5, 6.5, 9.5]) { roll(Op, t(u), 0.95, 0.9, 1.2, ROLB, 0.4); roll(Op, t(u), 3.6, 0.9, 1.2, ROLB, 0.35); } oldWall(Lf, H, hs, 'o5075'); });
      face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [3.0, 7.5]) roll(Op, t(u), 3.6, 0.9, 1.2, ROLB, 0.4); oldWall(Lf, H, hs, 'o5075'); });
      chimney(kit, 25.6, -566.2, H, 9.2, { w: 0.5, d: 0.5, col: '#c8c4ba', style: 'cotto', cap: '#9a5a44' }); antenna(kit, 23.5, -563.5, 8.0, 2.4);
      done('o5075', [P]); }
    // o1785: rimessa bassa grigia
    { const P = [[18.3, -558.0], [17.4, -554.8], [21.4, -553.8], [22.2, -557.4]]; extrude(kit, P, 0, 2.7, 'plaster', '#a8a59c'); extrude(kit, P, 2.7, 2.85, 'matte', '#6a6660');
      face(P, 3, (t, Lf) => { kit.box('metal', '#7a7e80', t(Lf / 2) - 1.1, t(Lf / 2) + 1.1, 0, 2.1, 0.0, 0.03); for (let y = 0.15; y < 2.1; y += 0.15) kit.box('metal', '#6a6e70', t(Lf / 2) - 1.08, t(Lf / 2) + 1.08, y - 0.01, y + 0.01, 0.03, 0.04); });
      done('o1785', [P]); }
    // o5346: casa grigia a tre piani col corpo bianco a ovest (finestre alte coi telai marroni, terrazza)
    { const P = [[40.2, -569.7], [32.0, -570.7], [31.0, -557.7], [39.2, -556.4], [41.5, -569.4]], PW = [[32.0, -570.7], [28.3, -571.2], [26.5, -558.4], [31.0, -557.7]], H = 7.6, F = frame([28.3, -571.2], 0.1254);
      extrude(kit, P, 0, H, 'plaster', '#b0ada4');
      roof(kit, P, H + 0.5 * 0.42, { ob: obF(F, 3.6, 13.4, 0, 13.6, true), gable: true, eave: 0.5, pitch: 0.42, col: '#5e5a56', fascia: '#4a4440', gutter: '#5a5654', wall: '#b0ada4' });
      extrude(kit, PW, 0, 6.0, 'plaster', '#ecebe6'); flatTop(kit, PW, 6.0);
      face(PW, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [0.8, 1.9, 2.9]) Op.plain(t(u), 3.3, 0.55, 1.7, { frame: '#6a4630', mull: 0 });
        roll(Op, t(1.9), 0.95, 0.9, 1.2, ROLB, 0.3); kit.box('matte', '#d8d6d0', 0, Lf, 2.95, 3.1, 0, 0.7); rail(kit, 0.05, Lf - 0.05, 3.1, 0.66, 0.95, '#e8e8e4', 'bars'); });
      face(P, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [2.6, 5.9]) { roll(Op, t(u), 0.95, 0.9, 1.2, ROLB, 0.4); roll(Op, t(u), 3.5, 0.9, 1.2, ROLB, 0.3); roll(Op, t(u), 5.9, 0.8, 1.0, ROLB, 0.5); } oldWall(Lf, H, hs, 'o5075'); });
      chimney(kit, 35.5, -560.0, H, 10.6, { w: 0.5, d: 0.5, col: '#c8c4ba', style: 'cotto', cap: '#9a5a44' });
      done('o5346', [P, PW]); }
  }
  // solaio piano con la scossalina (corpi bianchi)
  function flatTop(k, P, h) { extrude(k, P, h, h + 0.12, 'matte', '#8a8680'); for (let i = 0; i < P.length; i++) face(P, i, (t, Lf) => { k.box('matte', '#ecebe6', -0.05, Lf + 0.05, h - 0.1, h + 0.3, 0, 0.06); }); }
  void flatTop;

  // ==================================================== lato sud: prato d'angolo, T21 casa nuova bianca, T24
  {
    // prato d'angolo con la recinzione nera sul muretto, fioriere curve di cemento, lastre del vialetto
    const sA0 = 3.0, sA1 = 10.2, sB0 = 7.8, sB1 = sOf(RB, -9.9, -578.1) - 0.3, OS = -3.35;
    const Q1 = onR(RA, sA0, OS), Q2 = onR(RA, sA1, OS), Q3 = onR(RB, sB0, -2.8), Q4 = onR(RB, sB1, -2.8);
    surface(o, [Q1, Q2, Q3, Q4, [-12.1, -588.5], [-16.5, -592.0], [-26.0, -592.5], [-33.2, -580.4]], 'park', 0.066);
    for (const [A, B] of [[Q1, Q2], [Q2, Q3], [Q3, Q4]]) { seg(B, A, ({ L }) => { kit.box('matte', '#c8c4ba', 0, L, 0, 0.32, -0.12, 0.12);
        for (let x = 0.06; x < L - 0.03; x += 0.12) kit.box('metal', IRON, x - 0.01, x + 0.01, 0.32, 1.25, -0.01, 0.01); for (const y of [0.4, 1.2]) kit.box('metal', IRON, 0, L, y, y + 0.035, -0.015, 0.015);
        for (let x = 0; x <= L; x += 2.0) kit.box('metal', IRON, x - 0.025, x + 0.025, 0.32, 1.3, -0.025, 0.025); }); segCol(A, B, 0.12, 1.3); }
    // fioriere curve e muretti bianchi davanti alla casa
    { const cx = -13.6, cy = -581.8; kit.base = T(cx, cy); for (let k = 0; k < 8; k++) { const a0 = Math.PI * 0.5 + k * Math.PI / 16, x = Math.cos(a0) * 1.6, z = -Math.sin(a0) * 1.6; kit.base = T(cx + x, cy - z, a0 + Math.PI / 2); kit.box('plaster', '#dcd9d0', -0.2, 0.2, 0, 0.75, -0.08, 0.08); I(kit); }
      kit.base = T(-13.2, -584.5, 1.55); kit.box('plaster', '#dcd9d0', -2.2, 2.2, 0, 1.05, -0.1, 0.1); I(kit); }
    surface(o, [[-12.4, -579.0], [-9.9, -578.1], [-12.1, -588.5], [-13.0, -588.4]], 'whiteGravel', 0.07);
    for (let k = 0; k < 6; k++) { const [x, y] = [-15.5 + k * 0.4, -584.0 - k * 0.9]; kit.base = T(x, y, 0.3); kit.box('matte', '#c8c2b4', -0.3, 0.3, 0.06, 0.1, -0.2, 0.2); I(kit); }
    conPole(...onR(RB, 6.2, -3.5), 9.0);
    { const [x, y] = onR(RB, 3.4, -3.3); kit.base = T(x, y, 0.86); kit.box('metal', '#8a8e92', -0.03, 0.03, 0, 2.3, -0.03, 0.03); I(kit); tp(T(x, y, 0.86), 0, 2.0, 0.035, 0.7, 0.62, tx.yieldS); }
    // T21: casa nuova bianca a due piani
    const P = [[2.1, -580.6], [0.1, -590.3], [-5.4, -589.2], [-5.5, -589.9], [-12.1, -588.5], [-9.9, -578.1]], H = 6.2, F = frame([-9.9, -578.1], -0.2053), WH = '#f1f0ec';
    extrude(kit, P, 0, H, 'plaster', WH);
    roof(kit, P, H + 0.7 * 0.36, { ob: obF(F, 0, 12.28, -10.6, 0), eave: 0.7, pitch: 0.36, col: '#4e5052', fascia: '#f2f2ee', fasciaH: 0.38, soffit: '#f0f0ec', gutter: '#a0a4a6', wall: WH });
    const gw = (Op, x, y, w = 0.9, h = 1.2, cl = 1.0) => roll(Op, x, y, w, h, ROLG, cl, { frame: '#f4f4f2', sill: '#e8e6e0', guide: '#b0b4b6' });
    face(P, 5, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [1.9, 5.1, 8.5, 11.1]) gw(Op, t(u), 0.95, u > 11 ? 0.6 : 0.9, u > 11 ? 0.9 : 1.2, u === 5.1 ? 0.95 : 1.0); for (const u of [1.9, 5.1, 8.5, 10.9]) gw(Op, t(u), 3.75, u > 10 ? 0.6 : 0.9, u > 10 ? 0.9 : 1.2, 0.98); pipe(kit, t(0.1), 0, H, '#a0a4a6', 0.06); pipe(kit, t(Lf - 0.1), 0, H, '#a0a4a6', 0.06); });
    face(P, 4, (t, Lf) => { const hs = [], Op = opn(kit, hs); gw(Op, t(3.4), 3.75); gw(Op, t(7.2), 3.75); gw(Op, t(5.3), 0.95); kit.box('matte', '#d8d6d0', t(8.6) - 0.4, t(8.6) + 0.4, 0.4, 1.0, 0, 0.2); });
    face(P, 0, (t, Lf) => { const [a, b] = [t(0.45), t(2.75)].sort((p, q) => p - q); kit.box('plaster', '#f4f3ef', a, b, 0.25, H - 0.05, 0, 0.14); // riquadro sporgente della testata
      kit.box('matte', '#e4e4e0', t(0.3) - 0.2, t(0.3) + 0.2, 1.2, 1.7, 0, 0.12); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); gw(Op, t(2.5), 0.95, 0.9, 1.2, 0.6); gw(Op, t(2.5), 3.75, 0.9, 1.2, 0.5); });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [2.0, 4.6]) { gw(Op, t(u), 0.95, 0.9, 1.2, 0.5); gw(Op, t(u), 3.75, 0.9, 1.2, 0.5); } });
    done('T21', [P]);
    // T24: corpo bianco col cassonetto bianco
    { const P2 = [[2.7, -589.2], [0.4, -588.7], [1.5, -583.4], [3.0, -583.6]]; extrude(kit, P2, 0, 6.3, 'plaster', WH); flatTop(kit, P2, 6.3);
      face(P2, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); gw(Op, t(Lf / 2), 3.75, 0.7, 1.1); gw(Op, t(Lf / 2), 0.95, 0.7, 1.1); });
      done('T24', [P2]); }
  }

  // ==================================================== T26: blocco grigio basso col giardino pensile
  {
    const P = [[9.0, -588.8], [2.7, -589.2], [3.0, -583.6], [9.3, -584.7]], H = 2.75;
    extrude(kit, P, 0, H, 'plaster', '#aaa79d'); extrude(kit, P, H, H + 0.12, 'matte', '#6a6660');
    for (let i = 0; i < 4; i++) face(P, i, (t, Lf) => {
      kit.box('matte', '#5e4636', -0.08, Lf + 0.08, H - 0.2, H, 0, 0.1); // fascia marrone
      kit.box('plaster', '#a4a197', 0, Lf, H, H + 0.72, -0.2, 0.12); kit.box('matte', '#bcb8ae', -0.04, Lf + 0.04, H + 0.72, H + 0.82, -0.24, 0.17); // parapetto del giardino, sporgente
      { const n = Math.max(1, Math.round(Lf / 1.6)); for (let k = 0; k <= n; k++) { const u = Math.min(Lf - 0.1, Math.max(0.1, k * Lf / n)); kit.box('plaster', '#a09d93', u - 0.1, u + 0.1, H, H + 0.72, 0.12, 0.17); } } // riquadri
      if (i === 1) return;
      const hs = [], Op = opn(kit, hs);
      if (i === 2) { grateWin(Op, t(4.9), 0.85, 0.55, 0.5); kit.box('dark', '#1a1a18', t(2.5) - 0.22, t(2.5) + 0.22, 0.95, 1.55, 0.001, 0.005); Op.hole(t(2.5), 0.95, 0.44, 0.6); }
      if (i === 3) { grateWin(Op, t(1.5), 0.9, 0.55, 0.5); kit.box('dark', '#1a1a18', t(3.0) - 0.2, t(3.0) + 0.2, 0.8, 1.9, 0.001, 0.005); Op.hole(t(3.0), 0.8, 0.4, 1.1); }
      oldWall(Lf, H - 0.2, hs, 't26'); cladG(kit.base, 0, Lf, H, H + 0.72, ow('cw', Lf, 0.72, []), [], 0.132, Lf, H + 0.72);
    });
    // fioriere coi gerani rossi e piante sul parapetto
    face(P, 2, (t, Lf) => { for (let u = 0.4; u < Lf - 0.3; u += 0.9) { kit.box('matte', '#b5643c', t(u) - 0.32, t(u) + 0.32, H + 0.8, H + 1.0, -0.2, 0.06); hedgeBox(kit, t(u) - 0.34, t(u) + 0.34, H + 0.95, H + 1.3, -0.22, 0.08, 'barberry', { ends: [true, true] });
      for (let k = 0; k < 4; k++) kit.box('leaf', '#d8302a', t(u) - 0.25 + k * 0.15, t(u) - 0.18 + k * 0.15, H + 1.2, H + 1.33, -0.05, 0.1); } });
    face(P, 3, (t, Lf) => { for (let u = 0.5; u < Lf - 0.3; u += 1.1) { kit.box('matte', '#b5643c', t(u) - 0.3, t(u) + 0.3, H + 0.8, H + 1.0, -0.2, 0.06); hedgeBox(kit, t(u) - 0.32, t(u) + 0.32, H + 0.95, H + 1.35, -0.22, 0.08, 'box', { ends: [true, true] }); kit.box('leaf', '#d8302a', t(u) - 0.1, t(u) + 0.1, H + 1.25, H + 1.4, -0.05, 0.1); } });
    bush(6.0, -586.8, 1.1, 1.2, '#5a8a3a'); bush(4.6, -587.6, 1.4, 0.8, '#6a9a44');
    { const F = frame([9.3, -584.7], 0); kit.base = F.M; hedgeBox(kit, 0.0, 0.5, 0, 2.2, -0.2, 0.3, 'vine', { ends: [true, true] }); I(kit); }
    done('T26', [P]);
    // verde incolto lungo il ciglio, palo e lampione
    surface(o, [onR(RB, sOf(RB, 2.0, -581.0), -2.75), onR(RB, sOf(RB, 15.5, -585.3), -2.75), [15.5, -588.3], [13.4, -588.6], [9.0, -588.8], [9.3, -584.7], [3.0, -583.6], [1.5, -583.4]], 'gravel', 0.064);
    conPole(...onR(RB, sOf(RB, 9.9, -585.6), -3.15), 9.2); slimLamp(...onR(RB, sOf(RB, 11.2, -586.0), -3.2), 2.71);
    for (let s = sOf(RB, 3.5, -581.5); s < sOf(RB, 14.5, -585.5); s += 0.8 + rnd()) { const [x, y] = onR(RB, s, -3.2 - rnd() * 1.2); kit.base = T(x, y); hedgeBox(kit, -0.25, 0.25, 0, 0.2 + rnd() * 0.35, -0.25, 0.25, 'wild', { ends: [true, true] }); I(kit); }
  }

  // ==================================================== T27: casa bianca con la fascia arancione, scala esterna, porta col capitello
  {
    const P = [[3.3, -589.1], [13.4, -588.6], [14.1, -601.3], [4.0, -601.9]], H = 6.4, OR = '#c98a5e';
    extrude(kit, P, 0, H, 'plaster', '#ece8de');
    roof(kit, P, H + 0.6 * 0.4, { eave: 0.6, pitch: 0.4, col: '#8a5a48', fascia: '#5a4434', fasciaH: 0.22, soffit: '#e4e0d4', gutter: '#6a4a3a', wall: '#ece8de' });
    face(P, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // nord: la parte scoperta a est di T26
      { const x = t(8.0); roll(Op, x, 0.6, 1.1, 1.4, ROLB, 0.85, { frame: '#e8e4da' }); diamondGrate(x, 0.6, 1.1, 1.4); }
      roll(Op, t(8.0), 3.5, 1.0, 1.3, '#ecebe6', 0.3); kit.box('matte', '#b5643c', t(8.0) - 0.45, t(8.0) + 0.45, 3.5, 3.68, 0.06, 0.26); hedgeBox(kit, t(8.0) - 0.48, t(8.0) + 0.48, 3.62, 3.9, 0.04, 0.28, 'barberry', { ends: [true, true] });
      roll(Op, t(6.6), 3.5, 0.6, 0.9, '#ecebe6', 0.5);
      const [p0, p1] = [t(Lf - 0.5), t(Lf)].sort((a, b) => a - b); kit.box('plaster', OR, p0, p1, 0, H, 0, 0.08); // lesena arancione
      pipe(kit, t(Lf - 0.62), 0, H, '#5a4434', 0.08); kit.box('matte', '#8e8a82', t(5.95) - 0.35, t(5.95) + 0.35, 0, 0.55, 0, 0.3);
      cladG(kit.base, 0, Lf, 0, 2.45, ow('t27O', Lf, 2.45, hs), hs, 0.012, Lf, 2.45); cladG(kit.base, 0, Lf, 2.45, H, ow('t27W', Lf, H, hs), hs, 0.012, Lf, H);
      kit.box('matte', '#d8d2c4', 0, Lf, 2.42, 2.5, 0, 0.04); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // est sulla stradina (t da nord): scala, balcone, porta col capitello votivo
      const sx = (a, b) => [t(a), t(b)].sort((p, q) => p - q);
      { const [p0, p1] = sx(0, 0.45); kit.box('plaster', OR, p0, p1, 0, H, 0, 0.08); }
      // scala esterna dalla stradina fino al pianerottolo (gradini bianchi, muretto rivestito in pietra, ringhiera bianca)
      const u0 = 1.2, u1 = 8.4, Y = 2.75, n = 15;
      for (let k = 0; k < n; k++) { const ua = u0 + (u1 - u0) * k / n, ub = u0 + (u1 - u0) * (k + 1) / n, y = Y * (k + 1) / n, [a, b] = sx(ua, ub); kit.box('matte', '#ddd2ba', a, b, y - 0.04, y, 0, 1.1); kit.box('matte', '#cfc4ac', a, b, 0, y - 0.04, 0.05, 1.05); }
      { const [a, b] = sx(u0, u1); for (let k = 0; k < 10; k++) { const ua = u0 + (u1 - u0) * k / 10, ub = u0 + (u1 - u0) * (k + 1) / 10, y = Y * (k + 1) / 10, [c, d] = sx(ua, ub); tp(kit.base, (c + d) / 2, y / 2, 1.115, d - c, y, tx.stone); }
        void a; void b; }
      for (let k = 0; k <= 6; k++) { const u = u0 + (u1 - u0) * k / 6, y = Y * k / 6; kit.box('metal', '#b4b8bc', t(u) - 0.02, t(u) + 0.02, y, y + 1.0, 1.04, 1.08); }
      { const L = Math.hypot(u1 - u0, Y), g = new THREE.BoxGeometry(L, 0.04, 0.04), sg = t(u1) > t(u0) ? 1 : -1; g.rotateZ(sg * Math.atan2(Y, u1 - u0)); geo(kit, 'metal', g, '#b4b8bc', (t(u0) + t(u1)) / 2, Y / 2 + 1.0, 1.06);
        for (const dy of [0.35, 0.68]) { const g2 = g.clone(); g2.translate(0, -1.0 + dy, 0); geo(kit, 'metal', g2, '#b4b8bc', 0, 0, 0); } }
      // pianerottolo e balcone fino all'angolo sud
      { const [a, b] = sx(u1 - 0.2, Lf); kit.box('matte', '#e2dfd8', a, b, Y - 0.18, Y, 0, 1.3); rail(kit, a + 0.04, b - 0.04, Y, 1.25, 1.0, '#b4b8bc', 'bars'); }
      const xd = t(10.0); Op.hole(xd, Y, 0.9, 2.15); sdoor(kit, xd, Y, 0.9, 2.15, '#6a4026', { panels: true, frame: '#ece8de', step: null });
      { kit.box('matte', '#e2ddd0', xd - 0.24, xd + 0.24, Y + 2.45, Y + 3.0, 0, 0.06); tp(kit.base, xd, Y + 2.72, 0.065, 0.34, 0.46, tx.votive); } // capitello votivo
      lantern(kit, t(10.75), Y + 2.15);
      { const x = t(11.9); Op.hole(x, Y, 1.45, 2.2); sdoor(kit, x, Y, 1.45, 2.2, '#6a4026', { glazed: true, frame: '#5a3620', step: null }); } // portafinestra di legno sul terrazzo roll(Op, t(4.8), 3.7, 0.9, 1.25, '#ecebe6', 0.3);
      kit.box('matte', '#5a4434', t(3.0) - 0.04, t(3.0) + 0.04, 0, H, 0.05, 0.11);
      cladG(kit.base, 0, Lf, 0, H, ow('t27W', Lf, H, hs), hs, 0.012, Lf, H); // la fascia arancione resta sul fronte nord
      // portichetto in pietra con la lastra davanti alla parte sud
      // blocco dei contatori rivestito in pietra, con la lastra ad arco ribassato e il lampioncino
      { const [a, b] = sx(10.6, 12.2), Z0 = 1.3, Z1 = 2.3, Yt = 1.85; kit.box('matte', '#d8d0c0', a, b, 0, Yt, Z0, Z1); tp(kit.base, (a + b) / 2, Yt / 2, Z1 + 0.005, b - a, Yt, tx.stone);
        const pts = [[a - 0.12, Yt], [b + 0.12, Yt]]; for (let k = 0; k <= 12; k++) { const q = Math.PI * k / 12; pts.push([(a + b) / 2 + Math.cos(q) * ((b - a) / 2 + 0.12), Yt + 0.14 + Math.sin(q) * 0.3]); }
        kit.prism('matte', '#8e8c86', pts, Z0 - 0.12, Z1 + 0.12);
        kit.box('metal', '#a8aaa8', (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 0.55, 1.05, Z1, Z1 + 0.04); kit.box('matte', '#d8d6d0', (a + b) / 2 - 0.12, (a + b) / 2 + 0.12, 1.3, 1.42, Z1, Z1 + 0.03); kit.box('metal', '#2a2a28', (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, Yt - 0.32, Yt - 0.02, Z1, Z1 + 0.14); kit.box('glass', '#f4e8c0', (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, Yt - 0.28, Yt - 0.06, Z1 + 0.02, Z1 + 0.15); } // lampioncino
    });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(4.0), 3.5, 0.9, 1.2, '#ecebe6', 0.4); cladG(kit.base, 0, Lf, 0, 2.45, ow('t27O', Lf, 2.45, hs), hs, 0.012, Lf, 2.45); cladG(kit.base, 0, Lf, 2.45, H, ow('t27W', Lf, H, hs), hs, 0.012, Lf, H); });
    for (const [x, y, h] of [[6.0, -592.4, 9.0], [11.2, -596.5, 8.8], [7.5, -598.8, 8.7]]) chimney(kit, x, y, H, h, { w: 0.5, d: 0.45, col: '#e8e2d4', style: 'cotto', cap: '#a8553c' });
    car(11.4, -586.2, Math.PI * 0.95, '#1e1e20', 'hatchback');
    { const [x, y] = [14.6, -589.6]; kit.base = T(x, y, 0.06); kit.box('matte', '#8a8a86', -0.3, 0.3, 0, 0.6, -0.3, 0.3); tp(T(x, y, 0.06), 0, 0.3, 0.305, 0.5, 0.5, tx.stone); I(kit); } // basamento della cassetta
    hedgeLine(kit, col, [14.4, -590.5], [14.9, -594.5], 1.0, 0.5, 'wild', 0);
    done('T27', [P]);
  }

  // ==================================================== o126, o167, o1171, la stradina in ghiaia con la serra
  {
    surface(o, [[14.1, -588.6], [20.4, -590.2], [20.6, -609.0], [15.6, -609.2], [14.7, -622.9], [11.0, -626.0], [8.9, -626.4], [8.2, -611.0], [9.8, -607.9], [9.0, -601.6], [14.1, -601.3]], 'gravel', 0.065);
    // o126: casa bianca col piano terra rivestito in pietra
    { const P = [[7.9, -608.2], [7.5, -606.1], [3.3, -606.6], [2.8, -603.2], [3.4, -601.9], [9.0, -601.6], [9.8, -607.9]], H = 5.9;
      extrude(kit, P, 0, H, 'plaster', '#ebe7dc');
      roof(kit, P, H + 0.5 * 0.4, { eave: 0.5, pitch: 0.4, col: '#8a5a48', fascia: '#5a4434', gutter: '#6a4a3a', wall: '#ebe7dc' });
      face(P, 5, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(2.0), 0.9, 1.0, 1.2, '#ecebe6', 0.5); roll(Op, t(2.0), 3.6, 1.0, 1.25, '#ecebe6', 0.4); roll(Op, t(4.8), 3.6, 0.9, 1.25, '#ecebe6', 0.6);
        cladG(kit.base, 0, Lf, 0, 2.5, tx.stone, hs, 0.012, 2.0, 2.0); kit.box('matte', '#d8d2c4', 0, Lf, 2.5, 2.58, 0, 0.06); });
      face(P, 6, (t, Lf) => { const hs = [], Op = opn(kit, hs); roll(Op, t(1.0), 3.6, 0.8, 1.1, '#ecebe6', 0.5); cladG(kit.base, 0, Lf, 0, 2.5, tx.stone, hs, 0.012, 2.0, 2.0); });
      chimney(kit, 6.0, -604.5, H, 8.4, { w: 0.45, d: 0.45, col: '#e8e2d4', style: 'cotto', cap: '#a8553c' });
      done('o126', [P]); }
    // o167: casa color pesca a tre piani dietro
    { const P = [[-6.6, -612.7], [-1.0, -611.9], [-2.1, -604.1], [2.8, -603.4], [3.3, -606.6], [7.5, -606.1], [8.1, -610.5], [3.8, -611.1], [4.7, -617.2], [-5.8, -618.7]], H = 9.0;
      extrude(kit, P, 0, H, 'plaster', '#e2a882');
      roof(kit, P, H + 0.55 * 0.38, { eave: 0.55, pitch: 0.38, col: '#8a5a48', fascia: '#6a4a3a', gutter: '#6a4a3a', wall: '#e2a882' });
      for (const i of [5, 7]) face(P, i, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (let u = 1.3; u < Lf - 0.8; u += 2.6) for (const y of [0.95, 3.85, 6.65]) roll(Op, t(u), y, 0.95, 1.25, '#ecebe6', 0.3 + ((u * 7 + y) % 0.5));
        oldWall(Lf, H, hs, 'o167'); });
      face(P, 8, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [2.0, 5.2, 8.4]) for (const y of [3.85, 6.65]) roll(Op, t(u), y, 0.95, 1.25, '#ecebe6', 0.4); oldWall(Lf, H, hs, 'o167'); });
      chimney(kit, 0.0, -612.0, H, 11.4, { w: 0.5, d: 0.5, col: '#dca07c', style: 'cotto', cap: '#9a5a44' });
      done('o167', [P]); }
    // o1171: annesso arancione basso col tetto di coppi
    { const P = [[4.1, -621.4], [4.8, -626.1], [1.4, -626.6], [0.7, -621.9]], H = 2.7;
      extrude(kit, P, 0, H, 'plaster', '#d89a62'); roof(kit, P, H + 0.35 * 0.4, { eave: 0.35, pitch: 0.4, col: '#a8553c', fascia: '#6a4a3a', gutter: '#6a4a3a', wall: '#d89a62' });
      face(P, 0, (t, Lf) => { sdoor(kit, t(2.4), 0.05, 0.9, 2.05, '#7a5a3a', { panels: true }); });
      done('o1171', [P]); }
    // in fondo: serra a tunnel, bancali, rete
    { kit.base = T(12.4, -620.5, Math.PI / 2); for (let x = -3; x <= 3.01; x += 1.0) { const tr = new THREE.TorusGeometry(1.45, 0.025, 4, 14, Math.PI); tr.rotateY(Math.PI / 2); geo(kit, 'metal', tr, '#c8ccd0', x, 0, 0); }
      { const g = new THREE.CylinderGeometry(1.43, 1.43, 6.0, 14, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); geo(kit, 'glass', g, '#dfe6e6', 0, 0, 0); } I(kit);
      for (let k = 0; k < 7; k++) { kit.base = T(10.0, -615.5, 0.1); kit.box('matte', k % 2 ? '#a88a60' : '#b89a6a', -0.6, 0.6, k * 0.15, k * 0.15 + 0.12, -0.4, 0.4); I(kit); }
      col.addPolygon(boxPolyRot(10.0, 615.5, 0.6, 0.4, 0.1), 1.0); col.addPolygon(boxPolyRot(12.4, 620.5, 3.0, 1.45, Math.PI / 2), 1.5);
      bush(13.0, -611.5, 1.6, 1.1, '#5a8a3a'); bush(16.4, -606.0, 1.3, 1.0, '#6a9a44'); tree('broad', 14.0, -605.0, 5.4, 0.8, '#6a9a3a', 0.6); }
  }
}
