// Via Dante dal Sagrato al passaggio a livello: le case dietro i negozi (corte interna) e quelle verso la ferrovia.
// Rilievo: pianta OSM, ortofoto e Street View (aprile 2025, v1-v10 su via Dante, s1-s3 sul Sagrato), solo come riferimento.
//  - U4: varco fra la casa d'angolo e la casa bianca del Sagrato: pilastri di mattoni vecchi col cappello di pietra e il
//    cancello in ferro battuto ad arco; dietro, la stradina di cemento verso la corte
//  - corte interna: ala posteriore della schiera coi garage bordeaux (A), barchessa a L (C), casa col tetto bruno e la terrazza
//    (D), casa alta col timpano (E), palazzina a tre piani (B), rimesse di lamiera (F); prati, alberi, ghiaia, tettoia coi posti auto
//  - lato ovest: villa liberty salmone (H) con l'avancorpo a torre, la bifora, il balcone a colonnine su colonna, le cornici di
//    pietra e il cornicione a mensole; muretto con la ringhiera nera e i pilastri bianchi, ghiaia bianca, rose, siepe di lauro,
//    tasso; dietro la dependance (U1); stradello di ghiaia col cancello scorrevole grigio e la rete verde; garage bianco col
//    tetto piano (U2, I) dietro la staccionata di legno; casa beige con la loggia ad arco in fondo allo stradello (U3)
//  - lato est: palazzina rossa e gialla a tre piani con le tende a righe (G) sul piazzale di ghiaia, recinzione di cemento
//    traforata lungo i binari, cartelli (scritte generiche, nomi di luogo)
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, pier, gate, hedgeLine, pipe, ac, surface, rail, balcony, garage, lampW } from './casekit.js';
import { hedgeBox } from './hedges.js';
import { frame, fac, span, wn_, fr_, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const DS = { A: 367675080, B: 367675045, C: 367669944, D: 367673003, E: 367673302, F: 367669914, G: 367674973, H: 367674564, I: 367672137, U3: 367672583 };
const HGT = { A: 7.9, B: 11.3, C: 8.0, D: 9.0, E: 10.6, F: 3.0, G: 10.8, H: 12.4, I: 3.4, U3: 8.4 };
for (const [k, id] of Object.entries(DS)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- aiuti
const V2 = (a, b) => new THREE.Vector2(a, b);
// rettangolo orientato di un tetto nella terna F (u0..u1, v0..v1); alongV: colmo lungo v
export const obF = (F, u0, u1, v0, v1, alongV = false) => {
  const [cx, cy] = F.p((u0 + u1) / 2, (v0 + v1) / 2), a = F.ang + (alongV ? Math.PI / 2 : 0);
  return { cx, cz: -cy, L: alongV ? v1 - v0 : u1 - u0, W: alongV ? u1 - u0 : v1 - v0, ux: Math.cos(a), uz: -Math.sin(a), M: new THREE.Matrix4().makeRotationY(a).setPosition(cx, 0, -cy) };
};
export const W_ = (pts) => pts.map(([x, y]) => [x, -y]);
// punto di via Dante (tratto -48.7,-68.8 → -38.5,-133.9) alla quota y, spostato di off verso ovest (negativo: verso est)
const RD0 = [-48.7, -68.8], RDU = [0.1548, -0.988], RDW = [-0.988, -0.1548];
const rd = (y, off) => { const t = (RD0[1] - y) / -RDU[1]; return [RD0[0] + RDU[0] * t + RDW[0] * off, RD0[1] + RDU[1] * t + RDW[1] * off]; };
const FW = 5.15; // filo delle recinzioni (mezza carreggiata 3.75 + marciapiede)

export const rw = (kit, x, y, w, h, col, closed = 0.5, o = {}) => wn_(kit, x, y, w, h, { frame: '#f2f0ea', glass: '#2a3036', sill: '#e2ded4', shut: { type: 'roller', col, closed }, guide: '#c8c4ba', mull: 1, ...o });
export const wd = (kit, x, y, w, h, col, closed = false, o = {}) => wn_(kit, x, y, w, h, { frame: '#f2f0ea', glass: '#2a3036', sill: '#e2ded4', shut: { type: 'wood', col, closed }, mull: 1, ...o });
export const plain = (kit, x, y, w, h, o = {}) => wn_(kit, x, y, w, h, { frame: '#e8e6e0', glass: '#2a3036', sill: '#dedad2', shut: { type: 'none' }, mull: 1, ...o });

// cornicione a mensole sotto la gronda (terna di facciata: x lungo il muro, z fuori)
export function corbels(kit, x0, x1, y, d, col = '#efeae0', step = 0.5) {
  kit.box('matte', col, x0, x1, y - 0.42, y - 0.22, 0, 0.1); kit.box('matte', shade(col, 0.95), x0, x1, y - 0.22, y - 0.16, 0, 0.14);
  for (let x = x0 + 0.25; x < x1 - 0.15; x += step) { kit.box('matte', col, x - 0.06, x + 0.06, y - 0.2, y, 0, d - 0.1); kit.box('matte', shade(col, 0.9), x - 0.07, x + 0.07, y - 0.24, y - 0.2, 0, 0.25); }
  for (let x = x0 + 0.06; x < x1; x += 0.16) kit.box('matte', col, x - 0.04, x + 0.04, y - 0.5, y - 0.42, 0, 0.06); // dentelli
}
// colonnina di balaustra
const BAL = [[0, 0], [0.07, 0], [0.07, 0.05], [0.04, 0.09], [0.05, 0.2], [0.075, 0.34], [0.06, 0.48], [0.035, 0.56], [0.045, 0.62], [0.065, 0.64], [0.065, 0.68], [0, 0.68]].map(([a, b]) => V2(a, b));
export function balustrade(kit, A, B, y, S) { // balaustra da A a B ([x, z] nella terna), a quota y
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(-(B[1] - A[1]), B[0] - A[0]), base = kit.base;
  kit.base = base.clone().multiply(new THREE.Matrix4().makeTranslation(A[0], 0, A[1])).multiply(new THREE.Matrix4().makeRotationY(a));
  kit.box('matte', S, -0.06, L + 0.06, y, y + 0.1, -0.12, 0.12);
  for (let x = 0.14; x < L - 0.08; x += 0.19) geo(kit, 'matte', new THREE.LatheGeometry(BAL, 7), S, x, y + 0.1, 0);
  kit.box('matte', S, -0.08, L + 0.08, y + 0.78, y + 0.9, -0.15, 0.15);
  kit.base = base;
}
// mezzo anello (archivolto) centrato in (x, y), raggio interno r, spessore t
export function archRing(kit, x, y, r, t, col, z = 0, d = 0.08) {
  const s = new THREE.Shape(); s.absarc(0, 0, r + t, 0, Math.PI, false); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r + t, 0);
  geo(kit, 'matte', new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 16 }), col, x, y, z);
}
const halfDisc = (kit, mat, col, x, y, r, z) => geo(kit, mat, new THREE.CircleGeometry(r, 18, 0, Math.PI), col, x, y, z);
export function satDish(kit, x, y) { kit.box('metal', '#8a8e90', x - 0.02, x + 0.02, y - 0.3, y, 0, 0.35); const g = new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, 0.7); g.rotateX(Math.PI / 2); g.scale(1, 1, 0.5); geo(kit, 'matte', g, '#d8d8d4', x, y, 0.55); kit.box('metal', '#6a6e70', x - 0.015, x + 0.015, y - 0.02, y + 0.02, 0.3, 0.75); }
// cassonetti dei rifiuti
export function bins(kit, col, P, a, cols) {
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(P[0], 0, -P[1]);
  cols.forEach((c, k) => { const x = k * 0.68; kit.box('matte', c, x - 0.29, x + 0.29, 0.08, 1.0, -0.36, 0.36); kit.box('matte', shade(c, 0.8), x - 0.31, x + 0.31, 1.0, 1.07, -0.4, 0.38); kit.box('matte', '#d8d6d0', x - 0.29, x + 0.29, 0.3, 0.42, 0.36, 0.37);
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10); g.rotateZ(Math.PI / 2); geo(kit, 'dark', g, '#1e1e1e', x + s * 0.25, 0.08, -0.3); } });
  I(kit); const L = cols.length * 0.68;
  col.addPolygon(boxPolyRot(P[0] + Math.cos(a) * (L / 2 - 0.34), -(P[1] + Math.sin(a) * (L / 2 - 0.34)), L / 2, 0.38, a), 1.1);
}
// staccionata di legno a punta (doghe verticali, due traversi, paletti); fuori a destra di A→B
export function palisade(kit, col, A, B, o = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]), H = o.h ?? 1.25, c = o.col ?? '#8c7c66';
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  for (const yy of [0.3, H - 0.32]) kit.box('matte', shade(c, 0.82), 0, L, yy - 0.05, yy + 0.05, -0.08, -0.03);
  for (let x = 0; x <= L + 0.01; x += 2.0) kit.box('matte', shade(c, 0.68), Math.min(x, L) - 0.05, Math.min(x, L) + 0.05, 0, H + 0.08, -0.13, -0.03);
  for (let x = 0.07; x < L - 0.04; x += 0.135) {
    const cc = (Math.sin(x * 13.1) > 0.6) ? shade(c, 0.88) : c; kit.box('matte', cc, x - 0.045, x + 0.045, 0.04, H - 0.07, -0.025, -0.005);
    const g = new THREE.ConeGeometry(0.064, 0.13, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.3); geo(kit, 'matte', g, cc, x, H - 0.005, -0.015);
  }
  if (o.boards) for (let x = 0.2; x < L - 0.6; x += 1.2) { kit.box('matte', '#f2f2ee', x, x + 1.0, 0.84, 1.1, -0.15, -0.135); for (let k = 0; k < 5; k++) { const p = x + 0.05 + k * 0.2; const g = new THREE.BoxGeometry(0.08, 0.32, 0.004); g.rotateZ(0.6); geo(kit, 'matte', g, '#c8262a', p, 0.97, -0.153); } }
  I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.08, a), H);
}
// recinzione di cemento prefabbricato: pilastrini e pannelli traforati ad archetti con le volute
function cementFence(kit, col, A, B) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]), H = 1.15, c = '#a9a69e';
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  kit.box('concrete', shade(c, 0.9), -0.1, L + 0.1, 0, 0.25, -0.1, 0.1);
  for (let x = 0; x < L - 0.1; x += 2.0) {
    const x1 = Math.min(L, x + 2.0); kit.box('concrete', c, x - 0.08, x + 0.08, 0, H + 0.22, -0.08, 0.08); kit.box('concrete', shade(c, 0.94), x - 0.11, x + 0.11, H + 0.22, H + 0.3, -0.11, 0.11);
    const sh = new THREE.Shape([V2(x + 0.08, 0.25), V2(x1 - 0.08, 0.25), V2(x1 - 0.08, H), V2(x + 0.08, H)]), n = 4, w = (x1 - x - 0.16) / n;
    for (let k = 0; k < n; k++) { const cx = x + 0.08 + w * (k + 0.5), r = w * 0.34, p = new THREE.Path(); p.moveTo(cx - r, 0.4); p.lineTo(cx + r, 0.4); p.lineTo(cx + r, H - 0.18 - r); p.absarc(cx, H - 0.18 - r, r, 0, Math.PI, false); p.lineTo(cx - r, 0.4); sh.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.035); kit.add('concrete', g, c);
    for (let k = 1; k < n; k++) { const cx = x + 0.08 + w * k; const t = new THREE.TorusGeometry(0.1, 0.022, 5, 12); geo(kit, 'concrete', t, c, cx, H - 0.25, 0); }
  }
  kit.box('concrete', c, L - 0.08, L + 0.08, 0, H + 0.22, -0.08, 0.08);
  I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), H);
}
// tetto a una falda di lamiera (u0→u1 sale da y0 a y1) nella terna F
export function shedRoof(kit, F, u0, u1, v0, v1, y0, y1, c = '#5a5c5e') {
  kit.base = F.M; const du = u1 - u0 + 0.5, L = Math.hypot(du, y1 - y0), g = new THREE.BoxGeometry(L, 0.05, v1 - v0 + 0.4);
  g.rotateZ(Math.atan2(y1 - y0, u1 - u0)); geo(kit, 'slats', g, c, (u0 + u1) / 2, (y0 + y1) / 2 + 0.03, -(v0 + v1) / 2); I(kit);
}
// tenda a righe a caduta coi bracci (terna di facciata), dall'alto y0 al basso y1 sporgendo fino a d
export function dropAwning(kit, x0, x1, y0, y1, d, c1 = '#efe6d6', c2 = '#a85a42') {
  const L = Math.hypot(d, y0 - y1), a = Math.atan2(d, y0 - y1);
  for (let x = x0, k = 0; x < x1 - 0.01; x += 0.17, k++) { const xb = Math.min(x1, x + 0.17), g = new THREE.BoxGeometry(xb - x, L, 0.015); g.translate(0, -L / 2, 0); g.rotateX(-a); geo(kit, 'matte', g, k % 2 ? c2 : c1, (x + xb) / 2, y0, 0.12); }
  kit.box('matte', c1, x0, x1, y1 - 0.25, y1 + 0.02, d + 0.1, d + 0.125); for (let x = x0; x < x1; x += 0.34) kit.box('matte', c2, x, x + 0.17, y1 - 0.25, y1 + 0.02, d + 0.125, d + 0.13);
  kit.box('metal', '#9a9c9e', x0, x1, y1 - 0.03, y1 + 0.02, d + 0.08, d + 0.13); kit.box('metal', '#9a9c9e', x0 - 0.05, x1 + 0.05, y0 - 0.05, y0 + 0.08, 0, 0.16);
  for (const x of [x0 + 0.05, x1 - 0.05]) { const g = new THREE.BoxGeometry(0.03, L, 0.03); g.translate(0, -L / 2, 0); g.rotateX(-a); geo(kit, 'metal', g, '#9a9c9e', x, y0, 0.12); }
}
// collisione: tolgo il poligono della pianta e metto i miei
export function recollide(col, bd, polys, h) {
  const c = bd?.collider; if (!c) { for (const p of polys) col.addPolygon(p, h); return; }
  for (const cell of col.cells.values()) { cell.edges = cell.edges.filter((e) => e.poly !== c); cell.polys.delete(c); }
  c.pts = []; c.minX = c.minZ = Infinity; c.maxX = c.maxZ = -Infinity;
  for (const p of polys) col.addPolygon(p, h, bd);
}

// ---------------------------------------------------------------- texture (scritte generiche)
function textures(canvasTex) {
  const r = mulberry(4471);
  const shop = canvasTex(512, 256, (g, w, h) => { // vetrina del parrucchiere: vetro scuro, due manifesti coi volti, scritta adesiva
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#5a6066'); bg.addColorStop(1, '#2c3134'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const [x, hue] of [[70, 28], [290, 350]]) {
      g.fillStyle = '#f4efe8'; g.fillRect(x, 40, 150, 190); g.fillStyle = `hsl(${hue},45%,72%)`; g.fillRect(x + 6, 46, 138, 178);
      g.fillStyle = '#3a2618'; g.beginPath(); g.ellipse(x + 75, 110, 46, 56, 0, 0, 7); g.fill(); // capelli
      g.fillStyle = '#e8c4a8'; g.beginPath(); g.ellipse(x + 75, 124, 30, 40, 0, 0, 7); g.fill(); // volto
      g.fillStyle = '#3a2618'; g.fillRect(x + 50, 84, 50, 18); g.fillStyle = '#7a2a2a'; g.fillRect(x + 66, 148, 18, 5);
      g.fillStyle = '#ffffff'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText('NUOVA COLLEZIONE', x + 75, 214);
    }
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.font = '22px Georgia'; g.textAlign = 'center'; g.fillText('acconciature', w / 2, 30);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(0, h); g.lineTo(150, 0); g.lineTo(210, 0); g.lineTo(60, h); g.fill();
  });
  const fascia = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3a4a'; g.font = 'italic bold 34px Georgia'; g.textAlign = 'center'; g.fillText('Acconciature', w / 2, 44); });
  const glassD = canvasTex(128, 256, (g, w, h) => { const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#606a70'); bg.addColorStop(1, '#2a3034'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(14, 0, 22, h); g.fillStyle = '#f2f0ea'; g.fillRect(40, 110, 48, 30); });
  const vet = canvasTex(512, 128, (g, w, h) => { // cartello bianco a freccia dell'ambulatorio
    g.fillStyle = '#fbfbf8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w - 60, 0); g.lineTo(w, h / 2); g.lineTo(w - 60, h); g.lineTo(0, h); g.fill();
    g.strokeStyle = '#1e1e1e'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1e1e1e'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('AMBULATORIO', w / 2 - 30, 52); g.fillText('VETERINARIO', w / 2 - 30, 100);
  });
  const park = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#1f4fa0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.font = 'bold 92px Arial'; g.textAlign = 'center'; g.fillText('P', w / 2, 98); });
  const dir = canvasTex(512, 384, (g, w, h) => { // preavviso della rotonda: città ai rami (nomi di luogo)
    g.fillStyle = '#1f4fa0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, 210, 46, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(w / 2, 360); g.lineTo(w / 2, 256); g.stroke(); g.beginPath(); g.moveTo(w / 2, 164); g.lineTo(w / 2, 100); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 46, 210); g.lineTo(120, 210); g.stroke();
    for (const [x, y, a] of [[w / 2, 86, 0], [106, 210, -Math.PI / 2]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-26, 16); g.lineTo(0, -20); g.lineTo(26, 16); g.fill(); g.restore(); }
    g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('CITTADELLA', w / 2, 42); g.font = 'bold 22px Arial'; g.fillText('BASSANO  -  TREVISO', w / 2, 70);
    g.fillStyle = '#fff'; g.fillRect(24, 250, 150, 44); g.fillStyle = '#1f4fa0'; g.font = 'bold 28px Arial'; g.fillText('VICENZA', 99, 283);
  });
  const sign = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c0262a'; g.lineWidth = 8; g.beginPath(); g.arc(34, 48, 26, 0, 7); g.stroke(); g.fillStyle = '#222'; g.font = 'bold 13px Arial'; g.textAlign = 'left'; g.fillText('PROPRIETÀ', 66, 40); g.fillText('PRIVATA', 66, 58); });
  const stains = new Map(), stain = (base) => { // intonaco vecchio a chiazze e colature sul colore del muro
    if (!stains.has(base)) stains.set(base, canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${90 + r() * 40},${70 + r() * 30},${50 + r() * 20},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(60,50,40,0.12)'; for (let x = 0; x < w; x += 3 + r() * 9) g.fillRect(x, 0, 1, h * (0.1 + r() * 0.3));
    }));
    return stains.get(base);
  };
  return { shop, fascia, glassD, vet, park, dir, sign, stain };
}

// ======================================================================== costruzione
export function buildDanteSud({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const tx = textures(canvasTex), rnd = mulberry(4472), o = { world, scene };
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tree = (sp, x, y, H, w, c, light = 0.58, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color) => { const m = makeCarModel(color); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const signAt = (x, y, fx, fy, yc, w, h, map, post = true) => { // cartello su palo rivolto verso (fx, fy)
    const a = Math.atan2(fx, -fy), M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
    tp(M, 0, yc, 0.03, w, h, map); kit.base = M; kit.box('metal', '#b8bcc0', -w / 2, w / 2, yc - h / 2, yc + h / 2, -0.01, 0.025);
    if (post) kit.box('metal', '#9aa0a4', -0.035, 0.035, 0, yc + h / 2, -0.06, 0.0); I(kit);
  };

  // ======================================================== U4: varco coi pilastri di mattoni e il cancello di ferro battuto
  {
    const A = [-22.95, -22.55], Bp = [-18.55, -23.35], L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), a = Math.atan2(Bp[1] - A[1], Bp[0] - A[0]);
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); // x da ovest a est lungo il fronte, z verso la corte (sud)
    const IRON = '#47352b', PW = 0.78, GH = 2.55, PH = 3.35;
    for (const x0 of [0, L - PW]) { // pilastri di mattoni vecchi, cappello di pietra con il ciuffo d'erba
      kit.box('oldbrick', '#9a6c58', x0, x0 + PW, 0, PH, -PW / 2, PW / 2);
      kit.box('plaster', '#a39d92', x0 - 0.015, x0 + PW + 0.015, 1.05, PH, -PW / 2 - 0.015, PW / 2 + 0.015); // intonaco grigio dilavato
      for (const [sx, y0, y1, a0, a1] of [[1, 1.05, 1.5, 0.1, 0.5], [-1, 1.05, 1.35, 0.3, 0.7], [1, 2.3, 2.6, 0.45, 0.7]]) kit.box('oldbrick', '#8e624e', x0 + a0, x0 + a1, y0, y1, sx * (PW / 2 + 0.015) - 0.004, sx * (PW / 2 + 0.015) + 0.004); // mattoni a vista
      kit.box('plaster', '#7c766c', x0 - 0.02, x0 + PW + 0.02, PH - 0.35, PH, -PW / 2 - 0.02, PW / 2 + 0.02); // colature sotto il cappello
      kit.box('matte', '#b9b2a4', x0 - 0.08, x0 + PW + 0.08, PH, PH + 0.12, -PW / 2 - 0.08, PW / 2 + 0.08);
      const g = new THREE.ConeGeometry(0.5, 0.3, 4); g.rotateY(Math.PI / 4); geo(kit, 'matte', g, '#a9a293', x0 + PW / 2, PH + 0.27, 0);
      kit.box('plaster', '#8f877a', x0 - 0.02, x0 + PW + 0.02, 0, 0.5, -PW / 2 - 0.02, PW / 2 + 0.02); // zoccolo intonacato scrostato
    }
    const g0 = PW, g1 = L - PW, mid = (g0 + g1) / 2, half = (g1 - g0) / 2, top = (x) => GH + 0.85 * (1 - ((x - mid) / half) ** 2);
    kit.box('metal', IRON, g0, g1, 0.05, 0.95, -0.01, 0.01); // lamiera bassa
    for (let x = g0 + 0.07; x < g1 - 0.03; x += 0.12) { const yt = top(x); kit.box('metal', IRON, x - 0.012, x + 0.012, 0.05, yt, -0.01, 0.01); const c = new THREE.ConeGeometry(0.035, 0.14, 4); geo(kit, 'metal', c, IRON, x, yt + 0.07, 0); }
    for (const y of [0.95, 1.6, GH - 0.05]) kit.box('metal', IRON, g0, g1, y - 0.025, y + 0.025, -0.02, 0.02);
    for (let k = 0; k < 14; k++) { const x0 = g0 + ((g1 - g0) * k) / 14, x1 = g0 + ((g1 - g0) * (k + 1)) / 14, y0 = top(x0) - 0.05, y1 = top(x1) - 0.05, gg = new THREE.BoxGeometry(x1 - x0 + 0.02, 0.05, 0.04); gg.rotateZ(Math.atan2(y1 - y0, x1 - x0)); geo(kit, 'metal', gg, IRON, (x0 + x1) / 2, (y0 + y1) / 2, 0); }
    for (let x = g0 + 0.3; x < g1 - 0.2; x += 0.55) { const t = new THREE.TorusGeometry(0.16, 0.013, 4, 14); geo(kit, 'metal', t, IRON, x, 1.95, 0); const s = new THREE.TorusGeometry(0.08, 0.011, 4, 12); geo(kit, 'metal', s, IRON, x + 0.14, 1.28, 0); } // riccioli
    kit.box('metal', IRON, mid - 0.025, mid + 0.025, 0.05, top(mid), -0.02, 0.02);
    tp(kit.base, mid + 0.55, 1.35, -0.03, 0.32, 0.24, tx.sign, { rotY: Math.PI });
    I(kit);
    col.addPolygon(boxPolyRot((A[0] + Bp[0]) / 2, -(A[1] + Bp[1]) / 2, L / 2, 0.42, a), 3.4);
    surface(o, [[-22.4, -23.0], [-18.6, -23.6], [-17.6, -33.6], [-22.3, -33.6]], 'concrete', 0.05); // stradina verso la corte
    bush(-22.6, -23.0, 0.6, 0.35, '#6a8a3a'); // erba sul cappello
  }

  // ======================================================== corte interna: A (ala posteriore della schiera coi garage bordeaux)
  const CREAM = '#ede3cf', MAR = '#7a2730';
  {
    const F = frame([-43.60, -51.53], 0.155), RA = F.R(0, 4.75, 0, 11.7), H = 6.3;
    extrude(kit, RA, 0, H, 'plaster', CREAM);
    roof(kit, F.R(0, 4.75, 2.4, 11.7), H + 0.2 + 0.5 * 0.4, { ob: obF(F, -0.2, 4.75, 2.4, 11.7, true), eave: 0.5, pitch: 0.4, col: '#94604a', fascia: '#6e6a64', soffit: '#e6dcc8', gutter: '#6e6a64', wall: CREAM });
    flatRoof(kit, F.R(0, 4.75, 0, 2.4), H, { over: 0.1, th: 0.15, top: '#b0705a', fascia: '#e9e2d2', parapet: 0.02 }); // terrazzino in cotto
    fac(kit, RA, 0, (t) => { rail(kit, ...span(t, 0.1, 4.65), H + 0.15, 0.05, 1.0, '#5a2226', 'bars'); });
    fac(kit, RA, 1, (t, L) => {
      kit.box('matte', '#cfc2a8', ...span(t, 0, L), 0, 0.32, 0, 0.03);
      rw(kit, t(2.0), 0.95, 0.95, 1.3, MAR, 0.9); sdoor(kit, t(5.8), 0.02, 0.95, 2.25, '#5a3828', { panels: true, frame: '#efe9dc' }); rw(kit, t(9.4), 0.95, 0.95, 1.3, MAR, 0.6);
      for (const m of [2.0, 5.8, 9.4]) rw(kit, t(m), 3.95, 0.95, 1.35, MAR, m === 5.8 ? 0.4 : 0.95);
      kit.box('matte', '#ece5d4', ...span(t, 2.0, 2.8), 0, 0.3, 0, 0.02); pipe(kit, t(0.15), 0, H, '#7c5a3e'); pipe(kit, t(L - 0.15), 0, H, '#7c5a3e');
      lampW(kit, t(6.6), 2.4); ac(kit, t(7.6), 4.3);
    });
    fac(kit, RA, 0, (t) => { rw(kit, t(2.4), 0.95, 0.9, 1.3, MAR, 0.8); fr_(kit, t(2.4), 3.35, 0.9, 2.3, { frame: '#f0eee8', glass: '#2a3036', shut: { type: 'roller', col: MAR, closed: 0.85 } }); });
    fac(kit, RA, 2, (t) => { rw(kit, t(2.4), 3.95, 0.9, 1.3, MAR, 0.95); });
    const bd = B.get(DS.A); if (bd) { bd.h = HGT.A; if (bd.collider) bd.collider.height = HGT.A; }
  }

  // ======================================================== C: barchessa a L, intonaco ocra vecchio con i mattoni a vista, scuri verdi
  {
    const F = frame([-28.58, -62.09], 0.105), R1 = F.R(0, 5.6, 0, 17.4), R2 = F.R(1.4, 4.7, 17.4, 27.9), OCH = '#d9c294', H1 = 5.9, H2 = 5.4, GR = '#3e5a40';
    extrude(kit, R1, 0, H1, 'plaster', OCH); extrude(kit, R2, 0, H2, 'plaster', '#e2d0a8');
    roof(kit, R1, H1 + 0.15 + 0.55 * 0.48, { ob: obF(F, 0, 5.6, 0, 17.4, true), gable: true, eave: 0.55, pitch: 0.48, col: '#a35f40', fascia: '#5a4636', wall: OCH, rafters: '#5a4030' });
    roof(kit, R2, H2 + 0.15 + 0.5 * 0.5, { ob: obF(F, 1.4, 4.7, 17.4, 27.9, true), gable: true, eave: 0.5, pitch: 0.5, col: '#b46a4a', fascia: '#5a4636', wall: '#e2d0a8', rafters: '#5a4030' });
    const bricks = (t, list) => { for (const [a, b, y0, y1] of list) kit.box('oldbrick', '#a46a52', ...span(t, a, b), y0, y1, 0, 0.012); };
    const barn = (x, w, h) => { const [a, b] = [x - w / 2, x + w / 2]; kit.box('dark', '#1c1a18', a, b, 0, h, 0, 0.01); for (let p = a + 0.02; p < b - 0.05; p += 0.16) kit.box('matte', (Math.round(p * 7) % 3) ? '#6a4a32' : '#5e422c', p, p + 0.15, 0.02, h - 0.04, 0.01, 0.05);
      for (const y of [0.4, h - 0.5]) kit.box('matte', '#55392a', a + 0.05, b - 0.05, y, y + 0.12, 0.05, 0.07); kit.box('matte', '#c9b88e', a - 0.18, b + 0.18, h, h + 0.22, 0, 0.06); kit.box('metal', '#2a2a2a', x - 0.02, x + 0.02, 0.9, 1.3, 0.07, 0.1); };
    fac(kit, R1, 1, (t, L) => { // est sulla corte
      kit.box('matte', '#b9a67e', ...span(t, 0, L), 0, 0.5, 0, 0.03);
      { const [a, b] = span(t, 1.3, 3.7); barn((a + b) / 2, b - a, 2.7); } plain(kit, t(5.6), 1.0, 0.8, 1.1, { grate: '#2a2a2a', frame: '#6a4a32' });
      sdoor(kit, t(8.3), 0.02, 1.0, 2.3, '#5a3e2a', { panels: true, frame: '#c9b88e' }); { const [a, b] = span(t, 10.8, 13.2); barn((a + b) / 2, b - a, 2.7); } plain(kit, t(15.6), 1.0, 0.8, 1.1, { grate: '#2a2a2a', frame: '#6a4a32' });
      for (const m of [2.5, 5.6, 8.6, 12.0, 15.6]) wd(kit, t(m), 3.6, 0.85, 1.25, GR, m === 8.6);
      bricks(t, [[0.2, 1.1, 0.5, 1.6], [6.6, 7.6, 2.9, 3.4], [14.2, 15.0, 0.5, 1.2], [16.6, 17.3, 4.4, 5.3]]); tp(kit.base, t(9.5), 3.0, 0.015, 5.0, 2.6, tx.stain(OCH), { rough: 1 });
      pipe(kit, t(0.12), 0, H1, '#7c5a3e'); pipe(kit, t(L - 0.12), 0, H1, '#7c5a3e'); lampW(kit, t(7.4), 2.5);
    });
    fac(kit, R1, 3, (t, L) => { kit.box('matte', '#b9a67e', ...span(t, 0, L), 0, 0.5, 0, 0.03); for (const m of [3.5, 9.0, 14.5]) { plain(kit, t(m), 1.0, 0.7, 1.0, { grate: '#2a2a2a', frame: '#6a4a32' }); wd(kit, t(m), 3.6, 0.8, 1.2, GR, true); } bricks(t, [[5.5, 6.5, 0.5, 2.0], [11.2, 12.4, 3.2, 3.9]]); });
    fac(kit, R1, 0, (t) => { wd(kit, t(2.8), 1.0, 0.85, 1.2, GR, true); wd(kit, t(2.8), 3.6, 0.85, 1.2, GR); kit.box('dark', '#2a2622', ...span(t, 2.55, 3.05), 6.3, 6.6, 0, 0.02); bricks(t, [[0.3, 1.2, 0.5, 1.5]]); });
    fac(kit, R2, 1, (t, L) => { kit.box('matte', '#c9b892', ...span(t, 0, L), 0, 0.4, 0, 0.03); for (const m of [1.6, 6.4, 9.2]) { rw(kit, t(m), 1.0, 0.9, 1.2, '#6a4a30', 0.4); rw(kit, t(m), 3.4, 0.9, 1.2, '#6a4a30', 0.6); } sdoor(kit, t(4.0), 0.02, 0.95, 2.2, '#6a4a30', { glazed: true, frame: '#efe9dc', step: '#cfc9bb' }); lampW(kit, t(4.7), 2.4); });
    fac(kit, R2, 2, (t) => { rw(kit, t(1.6), 1.0, 0.8, 1.2, '#6a4a30', 0.8); rw(kit, t(1.6), 3.4, 0.8, 1.2, '#6a4a30', 0.8); });
    fac(kit, R2, 3, (t) => { for (const m of [3.0, 7.6]) { rw(kit, t(m), 1.0, 0.8, 1.1, '#6a4a30', 0.9); rw(kit, t(m), 3.4, 0.8, 1.1, '#6a4a30', 0.9); } });
    const bd = B.get(DS.C); if (bd) { bd.h = HGT.C; if (bd.collider) bd.collider.height = HGT.C; }
  }

  // ======================================================== D: tetto di coppi bruni a padiglione e corpo basso a sud con la terrazza in cotto
  {
    const F = frame([-24.40, -55.10], 0.105), RD = F.R(0, 9.1, 3.8, 11.3), RS = F.R(0, 9.1, 0, 3.8), WALL = '#e7d9b4', H = 7.2, HS = 3.2, RC = '#8a8a86';
    extrude(kit, RD, 0, H, 'plaster', WALL); extrude(kit, RS, 0, HS, 'plaster', WALL);
    roof(kit, RD, H + 0.2 + 0.7 * 0.38, { ob: obF(F, 0, 9.1, 3.8, 11.3), eave: 0.7, pitch: 0.38, col: '#6e4a3c', fascia: '#5a4a40', soffit: '#ece4d2', gutter: '#7a6a5a', wall: WALL });
    flatRoof(kit, RS, HS, { over: 0.15, th: 0.18, top: '#b9735c', fascia: '#efe8d8', parapet: 0.02 });
    fac(kit, RS, 0, (t, L) => { rail(kit, ...span(t, 0.1, L - 0.1), HS + 0.2, 0.1, 1.0, '#3a3a38', 'bars'); for (const m of [1.8, 4.6]) rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.5); sdoor(kit, t(7.4), 0.02, 0.95, 2.2, '#7a5236', { glazed: true, frame: '#efe9dc' }); kit.box('matte', '#d8cba4', ...span(t, 0, L), 0, 0.35, 0, 0.03); });
    fac(kit, RS, 1, (t) => { rail(kit, ...span(t, 0.1, 3.7), HS + 0.2, 0.1, 1.0, '#3a3a38', 'bars'); rw(kit, t(1.9), 0.95, 0.9, 1.3, RC, 0.6); });
    fac(kit, RS, 3, (t) => { rail(kit, ...span(t, 0.1, 3.7), HS + 0.2, 0.1, 1.0, '#3a3a38', 'bars'); });
    fac(kit, RD, 0, (t) => { for (const m of [2.2, 6.8]) fr_(kit, t(m), HS + 0.18, 1.1, 2.25, { frame: '#f0eee8', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.3 } }); ac(kit, t(4.5), HS + 0.4); });
    fac(kit, RD, 2, (t, L) => { // nord sulla corte: ingresso con la pensilina, finestre
      kit.box('matte', '#d8cba4', ...span(t, 0, L), 0, 0.35, 0, 0.03);
      sdoor(kit, t(4.55), 0.02, 1.1, 2.3, '#6a4630', { panels: true, frame: '#efe9dc' }); kit.box('matte', '#efece4', ...span(t, 3.6, 5.5), 2.55, 2.68, 0, 0.9);
      for (const m of [1.6, 7.5]) rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.4); for (const m of [1.6, 4.55, 7.5]) rw(kit, t(m), 4.0, 1.0, 1.35, RC, 0.5);
      for (const m of [2.4, 6.7]) plain(kit, t(m), 6.2, 0.6, 0.5, { mull: 0 }); lampW(kit, t(5.7), 2.2); pipe(kit, t(0.12), 0, H, '#7a6a5a');
    });
    fac(kit, RD, 1, (t) => { for (const m of [2.0, 5.5]) { rw(kit, t(m), 0.95, 0.9, 1.3, RC, 0.6); rw(kit, t(m), 4.0, 0.9, 1.3, RC, 0.6); } });
    fac(kit, RD, 3, (t) => { for (const m of [2.2, 5.6]) rw(kit, t(m), 4.0, 0.8, 1.2, RC, 0.9); });
    chimney(kit, ...F.p(6.6, 8.6), H, H + 2.6, { col: WALL, style: 'slab' }); antenna(kit, ...F.p(3.0, 9.0), H + 1.4);
    // vasi e tavolino sulla terrazza
    for (const u of [0.6, 8.5]) { const [x, y] = F.p(u, 0.6); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', '#b5643c', -0.25, 0.25, HS + 0.18, HS + 0.6, -0.25, 0.25); hedgeBox(kit, -0.3, 0.3, HS + 0.55, HS + 1.1, -0.3, 0.3, 'box', { ends: [true, true] }); I(kit); }
    { const [x, y] = F.p(4.5, 1.9); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', '#f2f2ee', -0.45, 0.45, HS + 0.88, HS + 0.92, -0.45, 0.45); kit.box('metal', '#9a9a96', -0.03, 0.03, HS + 0.18, HS + 0.88, -0.03, 0.03); I(kit); }
    const bd = B.get(DS.D); if (bd) { bd.h = HGT.D; if (bd.collider) bd.collider.height = HGT.D; }
  }

  // ======================================================== E: casa alta a tre piani col tetto a capanna (timpano verso la corte)
  {
    const F = frame([-15.50, -53.80], 0.105), RE = F.R(0, 6.5, 0, 11.1), WALL = '#efebe2', H = 8.6, RC = '#7a5236';
    extrude(kit, RE, 0, H, 'plaster', WALL);
    roof(kit, RE, H + 0.2 + 0.6 * 0.5, { ob: obF(F, 0, 6.5, 0, 11.1, true), gable: true, eave: 0.6, pitch: 0.5, col: '#a5583c', fascia: '#efe9dc', soffit: '#efe9dc', gutter: '#8a7a6a', wall: WALL });
    const floors = [0.95, 3.85, 6.7];
    fac(kit, RE, 2, (t, L) => { kit.box('matte', '#d9d4c8', ...span(t, 0, L), 0, 0.4, 0, 0.03);
      sdoor(kit, t(3.25), 0.02, 1.0, 2.3, '#6a4630', { glazed: true, frame: '#e8e4da' }); kit.box('matte', '#efece4', ...span(t, 2.5, 4.0), 2.5, 2.62, 0, 0.8);
      for (const y of floors) for (const m of [1.6, 4.9]) if (!(y < 1 && m > 4)) rw(kit, t(m), y, 0.9, 1.3, RC, 0.45); rw(kit, t(4.9), 0.95, 0.9, 1.3, RC, 0.45);
      plain(kit, t(3.25), 9.15, 0.5, 0.5, { mull: 0 }); lampW(kit, t(2.3), 2.3); });
    fac(kit, RE, 1, (t, L) => { kit.box('matte', '#d9d4c8', ...span(t, 0, L), 0, 0.4, 0, 0.03); for (const y of floors) for (const m of [1.8, 5.5, 9.3]) rw(kit, t(m), y, 0.95, 1.35, RC, 0.5);
      balcony(kit, ...span(t, 4.4, 6.6), 3.8, 1.0, { rail: '#2e2e2c', style: 'bars', pots: true }); pipe(kit, t(L - 0.12), 0, H, '#8a7a6a'); });
    fac(kit, RE, 3, (t) => { for (const y of floors.slice(1)) for (const m of [2.2, 8.6]) rw(kit, t(m), y, 0.8, 1.2, RC, 0.8); });
    fac(kit, RE, 0, (t) => { for (const y of floors) for (const m of [1.8, 4.7]) rw(kit, t(m), y, 0.9, 1.3, RC, 0.6); });
    chimney(kit, ...F.p(3.25, 2.0), H, H + 3.0, { col: WALL, style: 'cotto', cap: '#a5583c' });
    const bd = B.get(DS.E); if (bd) { bd.h = HGT.E; if (bd.collider) bd.collider.height = HGT.E; }
  }

  // ======================================================== B: palazzina gialla a tre piani coi balconi sul prato a sud
  {
    const F = frame([-28.00, -70.91], 0.066), RB = F.R(0, 13.8, 0, 9.05), RN = F.R(5.5, 13.1, 9.05, 14.2), WALL = '#e9d6a2', H = 9.0, RC = '#7a5236';
    extrude(kit, RB, 0, H, 'plaster', WALL); extrude(kit, RN, 0, H, 'plaster', WALL);
    roof(kit, RB, H + 0.2 + 0.85 * 0.34, { ob: obF(F, 0, 13.8, 0, 9.05), eave: 0.85, pitch: 0.34, col: '#9c5a42', fascia: '#efe9dc', soffit: '#f2ede2', gutter: '#8a7a6a', wall: WALL });
    roof(kit, RN, H + 0.2 + 0.85 * 0.34, { ob: obF(F, 5.5, 13.1, 9.05, 14.2), eave: 0.85, pitch: 0.34, col: '#6a4a3e', fascia: '#efe9dc', soffit: '#f2ede2', gutter: '#8a7a6a', wall: WALL });
    const floors = [0.95, 3.95, 6.95];
    fac(kit, RB, 0, (t, L) => { kit.box('matte', '#d6c48e', ...span(t, 0, L), 0, 0.45, 0, 0.03);
      for (const y of floors) for (const m of [1.8, 12.0]) rw(kit, t(m), y, 1.0, 1.35, RC, 0.4);
      for (const y of [3.0, 6.0]) { for (const m of [5.2, 8.4]) fr_(kit, t(m), y + 0.02, 1.2, 2.3, { frame: '#f2f0ea', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.35 } }); balcony(kit, ...span(t, 4.1, 9.5), y, 1.25, { rail: '#3a3a38', style: 'bars', pots: y < 4 }); }
      sdoor(kit, t(6.8), 0.02, 1.2, 2.4, '#6a4630', { glazed: true, frame: '#efe9dc' }); rw(kit, t(4.6), 0.95, 0.9, 1.3, RC, 0.4); rw(kit, t(9.0), 0.95, 0.9, 1.3, RC, 0.4);
      ac(kit, t(10.6), 4.2); pipe(kit, t(0.12), 0, H, '#8a7a6a'); pipe(kit, t(L - 0.12), 0, H, '#8a7a6a'); });
    fac(kit, RB, 1, (t, L) => { kit.box('matte', '#d6c48e', ...span(t, 0, L), 0, 0.45, 0, 0.03); garage(kit, ...span(t, 1.0, 3.6), 2.3, '#7a5236', { frame: '#efe9dc' }); for (const y of floors) rw(kit, t(6.6), y, 1.0, 1.35, RC, 0.5); for (const y of floors.slice(1)) rw(kit, t(2.3), y, 1.0, 1.35, RC, 0.5); });
    fac(kit, RB, 3, (t) => { for (const y of floors) for (const m of [2.2, 6.8]) rw(kit, t(m), y, 0.9, 1.3, RC, 0.7); });
    fac(kit, RB, 2, (t) => { for (const y of floors) for (const m of [1.5, 4.0]) rw(kit, t(m), y, 0.8, 1.25, RC, 0.6); });
    fac(kit, RN, 1, (t) => { for (const y of floors) rw(kit, t(2.6), y, 0.9, 1.3, RC, 0.5); });
    fac(kit, RN, 2, (t) => { sdoor(kit, t(3.8), 0.02, 1.1, 2.35, '#6a4630', { glazed: true, frame: '#efe9dc' }); kit.box('matte', '#efece4', ...span(t, 3.0, 4.6), 2.6, 2.72, 0, 0.9); for (const y of floors) rw(kit, t(1.6), y, 0.9, 1.3, RC, 0.5); for (const y of floors.slice(1)) rw(kit, t(3.8), y, 0.7, 1.2, RC, 0.5); for (const y of floors) rw(kit, t(6.0), y, 0.9, 1.3, RC, 0.5); lampW(kit, t(4.8), 2.4); });
    fac(kit, RN, 3, (t) => { for (const y of floors) rw(kit, t(2.6), y, 0.8, 1.25, RC, 0.8); });
    chimney(kit, ...F.p(4.0, 6.2), H + 0.5, H + 3.2, { col: WALL, style: 'cotto', cap: '#9c5a42' }); chimney(kit, ...F.p(11.0, 3.0), H + 0.5, H + 3.0, { col: WALL, style: 'cotto', cap: '#9c5a42' }); antenna(kit, ...F.p(7.5, 5.0), H + 1.8);
    const bd = B.get(DS.B); if (bd) { bd.h = HGT.B; if (bd.collider) bd.collider.height = HGT.B; }
  }

  // ======================================================== F: rimesse di blocchi con la lamiera, dietro la schiera
  {
    const F = frame([-37.47, -65.29], 0.12), R1 = F.R(0.3, 4.9, 0, 6.1), R2 = F.R(0.3, 2.1, 6.1, 10.6), C = '#a9a59c';
    extrude(kit, R1, 0, 2.5, 'concrete', C); extrude(kit, R2, 0, 2.3, 'concrete', C);
    shedRoof(kit, F, 0.3, 4.9, 0, 6.1, 2.4, 2.75); shedRoof(kit, F, 0.3, 2.1, 6.1, 10.6, 2.2, 2.4, '#6a6c6e');
    fac(kit, R1, 1, (t) => { for (const [a, b] of [[0.4, 2.8], [3.3, 5.7]]) { const [p, q] = span(t, a, b); kit.box('matte', '#6a5038', p, q, 0.02, 2.15, 0, 0.04); for (let x = p + 0.15; x < q - 0.05; x += 0.18) kit.box('matte', '#58402c', x - 0.01, x + 0.01, 0.05, 2.1, 0.04, 0.05); kit.box('metal', '#2a2a2a', (p + q) / 2 - 0.02, (p + q) / 2 + 0.02, 0.9, 1.3, 0.05, 0.08); } });
    fac(kit, R2, 1, (t) => { sdoor(kit, t(2.2), 0.02, 0.9, 2.0, '#5e6a5a', { frame: '#7a7a76', step: null }); plain(kit, t(3.6), 1.2, 0.6, 0.6, { mull: 0, frame: '#7a7a76' }); });
    { const bd = B.get(DS.F); if (bd) { bd.h = HGT.F; if (bd.collider) bd.collider.height = HGT.F; } }
    car(-31.9, -61.0, 0.12, '#e8e8e6'); // auto bianca accanto alle rimesse (ortofoto)
    // attrezzi appoggiati: scala e bidone
    { const [x, y] = F.p(5.25, 3.0); kit.base = new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y); kit.box('matte', '#3a6a9a', -0.3, 0.3, 0, 0.9, -0.3, 0.3); I(kit); }
  }

  // ======================================================== corte: fondi, alberi, tettoia dei posti auto
  {
    surface(o, [[-25.3, -33.8], [-17.6, -33.6], [-6.0, -33.4], [-5.2, -43.0], [-10.2, -42.1], [-16.5, -42.9], [-25.3, -43.9]], 'park', 0.04);
    surface(o, [[-22.3, -33.6], [-18.4, -33.6], [-18.6, -43.1], [-22.2, -43.5]], 'concrete', 0.055); // vialetto fino alla porta di D
    surface(o, [[-40.6, -35.3], [-30.0, -34.4], [-30.2, -44.8], [-29.3, -53.4], [-37.0, -54.3], [-38.8, -50.7], [-40.7, -39.4]], 'park', 0.04); // giardino fra A e C
    surface(o, [[-38.4, -54.6], [-29.2, -53.6], [-28.9, -62.0], [-32.4, -65.6], [-37.6, -66.0], [-38.6, -61.8]], 'gravel', 0.05);
    surface(o, [[-6.0, -33.4], [2.0, -34.3], [2.0, -53.6], [-9.2, -53.1], [-10.2, -42.1], [-5.2, -43.0]], 'park', 0.04); // prato a est
    surface(o, [[-9.2, -53.1], [2.0, -53.6], [2.0, -75.6], [-14.2, -70.2], [-15.9, -55.8]], 'gravel', 0.05); // piazzale dietro E e B
    surface(o, [[-28.2, -71.4], [-14.2, -70.4], [2.0, -75.8], [2.0, -78.5], [-28.4, -76.0]], 'grass', 0.04); // prato a sud di B
    // tettoia leggera coi posti auto (copertura bianca in policarbonato)
    { const F = frame([-14.2, -72.0], 0.066); kit.base = F.M;
      for (const u of [0.2, 3.6]) for (const v of [0.4, 5.4, 10.4, 15.4]) kit.box('metal', '#8a8e90', u - 0.05, u + 0.05, 0, 2.35, -v - 0.05, -v + 0.05);
      kit.box('metal', '#8a8e90', 0.1, 3.7, 2.3, 2.42, -15.5, -0.3); kit.box('glass', '#eef0ee', -0.1, 3.9, 2.42, 2.46, -15.8, -0.1); I(kit);
      for (const [v, c] of [[3.0, '#f0f0ee'], [8.0, '#d8dadc'], [13.0, '#f2f2f0']]) { const [x, y] = F.p(1.9, v); car(x, y, F.ang, c); }
      for (const u of [0.2, 3.6]) for (const v of [0.4, 5.4, 10.4, 15.4]) { const [x, y] = F.p(u, v); col.addPolygon(boxPolyRot(x, -y, 0.08, 0.08, 0), 2.4); }
    }
    // alberi: tiglio e noce davanti a D/E, ciliegio e arbusti nel giardino fra A e C, betulla e acero nel prato a est
    tree('broad', -20.6, -38.6, 10.5, 1.15, '#4f7a34'); tree('broad', -12.6, -38.8, 9.0, 1.0, '#557f38'); tree('broad', -7.4, -40.2, 7.5, 0.9, '#4c7432');
    tree('broad', -35.2, -40.5, 7.0, 0.95, '#5a8a3c'); tree('broad', -32.6, -48.6, 4.8, 0.75, '#6a9442'); tree('aspen', -0.6, -45.5, 9.5, 0.8, '#6f9a48'); tree('broad', 0.2, -62.5, 7.0, 0.9, '#5a843a');
    for (const [x, y, h] of [[-38.9, -42.0, 1.3], [-38.6, -46.0, 1.1], [-31.0, -36.0, 1.5], [-30.6, -42.0, 1.2], [-24.6, -40.0, 1.0], [-6.5, -35.0, 1.4], [1.5, -36.0, 1.6], [1.4, -50.0, 1.3]]) bush(x, y, h, 0.6, '#45682e');
    hedgeLine(kit, col, [-28.0, -76.0], [1.8, -78.2], 1.6, 0.7, 'leyland'); // siepe al confine sud
  }

  // ======================================================== H: villa liberty salmone (avancorpo a torre, bifora, balcone a colonnine)
  const FH = frame([-65.42, -105.82], 0.139); // pianta OSM spostata di 2 m verso la strada (ortofoto, foto v6-v8)
  {
    const SAL = '#e4886c', ST = '#ebe6db', GRY = '#c6c1b6', SH = '#5b3b28', H1 = 9.0, HT = 10.8;
    const RM = FH.R(0, 10.2, 0, 11.9), RT = FH.R(6.5, 13.2, 0, 5.6);
    extrude(kit, RM, 0, H1, 'plaster', SAL); extrude(kit, RT, 0, HT, 'plaster', SAL);
    roof(kit, RM, H1 + 0.2 + 0.85 * 0.36, { ob: obF(FH, 0, 10.2, 0, 11.9, true), eave: 0.85, pitch: 0.36, col: '#8e5440', fascia: '#ece6da', soffit: '#f4efe4', gutter: '#6a5040', wall: SAL });
    roof(kit, RT, HT + 0.2 + 1.0 * 0.3, { ob: obF(FH, 6.5, 13.2, 0, 5.6), eave: 1.0, pitch: 0.3, col: '#8e5440', fascia: '#ece6da', soffit: '#f4efe4', gutter: '#6a5040', wall: SAL });
    // finestre della villa: cornice di pietra con le orecchie, scuri bruni chiusi, cimasa piana o a timpano
    const hWin = (x, y, w, h, hood = 'flat', open = false) => {
      wd(kit, x, y, w, h, SH, !open, { frame: '#e8e2d6', sill: ST, surround: { col: ST, w: 0.14 } });
      for (const sx of [-1, 1]) kit.box('matte', ST, x + sx * (w / 2 + 0.07) - 0.13, x + sx * (w / 2 + 0.07) + 0.13, y + h - 0.04, y + h + 0.16, 0, 0.05);
      if (hood === 'flat') { kit.box('matte', ST, x - w / 2 - 0.28, x + w / 2 + 0.28, y + h + 0.14, y + h + 0.26, 0, 0.16); kit.box('matte', shade(ST, 0.94), x - w / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.26, y + h + 0.32, 0, 0.11); }
      if (hood === 'ped') { kit.box('matte', ST, x - w / 2 - 0.3, x + w / 2 + 0.3, y + h + 0.14, y + h + 0.25, 0, 0.16); const s = new THREE.Shape([V2(-w / 2 - 0.3, 0), V2(w / 2 + 0.3, 0), V2(0.18, 0.3), V2(-0.18, 0.3)]); geo(kit, 'matte', new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), ST, x, y + h + 0.25, 0); }
      if (hood === 'arch') archRing(kit, x, y + h + 0.05, w / 2 + 0.1, 0.12, ST, 0, 0.1);
      if (y > 3) kit.box('matte', shade(SAL, 0.93), x - w / 2, x + w / 2, y - 0.75, y - 0.14, 0, 0.025); // specchiatura sotto il davanzale
    };
    const attic = (x, y, w = 0.85, h = 0.48) => { plain(kit, x, y, w, h, { mull: 0, glass: '#22272b', frame: '#d8d2c6', sill: ST, surround: { col: ST, w: 0.12 }, grate: '#2a2a2a' }); for (const sx of [-1, 1]) kit.box('matte', ST, x + sx * (w / 2 + 0.24) - 0.1, x + sx * (w / 2 + 0.24) + 0.1, y + 0.06, y + h - 0.06, 0, 0.04); kit.box('matte', ST, x - 0.12, x + 0.12, y + h + 0.12, y + h + 0.3, 0, 0.06); };
    const cellar = (x) => { kit.box('dark', '#1c1a18', x - 0.4, x + 0.4, 0.3, 0.72, 0, 0.012); for (let p = x - 0.34; p < x + 0.38; p += 0.11) kit.box('metal', '#2a2a2a', p - 0.012, p + 0.012, 0.3, 0.72, 0.012, 0.04); kit.box('matte', ST, x - 0.5, x + 0.5, 0.72, 0.8, 0, 0.06); };
    const base = (t, a, b, top) => { kit.box('matte', GRY, ...span(t, a, b), 0, 1.0, 0, 0.06); for (let y = 0.25; y < 1.0; y += 0.25) kit.box('matte', '#a9a499', ...span(t, a, b), y - 0.015, y, 0.06, 0.065); // zoccolo bugnato
      kit.box('matte', ST, ...span(t, a, b), 4.45, 4.72, 0, 0.12); kit.box('matte', ST, ...span(t, a, b), 1.0, 1.08, 0, 0.08); if (top) corbels(kit, ...span(t, a, b), top, 0.8); };
    const lesena = (t, a, b, y1) => { const [p, q] = span(t, a, b); kit.box('matte', ST, p, q, 1.0, y1, 0, 0.07); for (let y = 1.35; y < y1 - 0.2; y += 0.4) kit.box('matte', '#d6d0c3', p, q, y - 0.025, y, 0.07, 0.075); kit.box('matte', ST, p - 0.06, q + 0.06, 4.2, 4.45, 0, 0.13); const g = new THREE.CylinderGeometry(0.07, 0.07, q - p, 8); g.rotateZ(Math.PI / 2); geo(kit, 'matte', g, ST, (p + q) / 2, 4.32, 0.15); };
    // --- avancorpo: est (bifora, due finestre ad arco, finestrella decorata)
    fac(kit, RT, 1, (t, L) => {
      base(t, 0, L, HT); kit.box('matte', ST, ...span(t, 0, L), 8.0, 8.22, 0, 0.11);
      lesena(t, 0, 0.55, HT - 0.4); lesena(t, L - 0.55, L, HT - 0.4);
      cellar(t(L / 2));
      { const x = t(L / 2), R = 0.5, w = 2 * R, y = 1.3, hs = 2.0; // bifora
        for (const sx of [-1, 1]) { const cx = x + sx * (R + 0.17); kit.box('dark', '#1d2226', cx - R, cx + R, y, y + hs, 0, 0.01); kit.box('matte', SH, cx - R + 0.03, cx + R - 0.03, y + 0.02, y + hs, 0.01, 0.05); for (let yy = y + 0.12; yy < y + hs; yy += 0.09) kit.box('matte', '#4a2f20', cx - R + 0.06, cx + R - 0.06, yy - 0.012, yy, 0.05, 0.06);
          kit.box('matte', '#3a2618', cx - 0.015, cx + 0.015, y + 0.02, y + hs + R - 0.06, 0.05, 0.065); halfDisc(kit, 'matte', SH, cx, y + hs, R - 0.03, 0.03); archRing(kit, cx, y + hs, R, 0.16, ST, 0, 0.09); kit.box('matte', ST, cx - 0.07, cx + 0.07, y + hs + R + 0.02, y + hs + R + 0.32, 0, 0.12);
          for (const bx of [0.24, 0.48, 0.72]) kit.box('matte', shade(SAL, 0.93), cx - R + 0.05, cx + R - 0.05, bx + 0.42, bx + 0.62, 0, 0.02); } // specchiature sotto
        for (const px of [x - w - 0.34, x, x + w + 0.34]) { kit.box('matte', ST, px - 0.12, px + 0.12, y, y + hs - 0.2, 0, 0.12); kit.box('matte', ST, px - 0.2, px + 0.2, y + hs - 0.22, y + hs, 0, 0.16); const v = new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8); v.rotateZ(Math.PI / 2); geo(kit, 'matte', v, ST, px, y + hs - 0.14, 0.18); }
        kit.box('matte', ST, x - w - 0.55, x + w + 0.55, y - 0.12, y, 0, 0.15); }
      for (const m of [L / 2 - 1.0, L / 2 + 1.0]) hWin(t(m), 5.2, 0.9, 2.05, 'arch');
      attic(t(L / 2), 8.85, 0.95, 0.6);
    });
    // avancorpo: sud (finestre), nord (sopra il balcone), ovest sopra il tetto
    fac(kit, RT, 0, (t, L) => { base(t, 0, L, HT); kit.box('matte', ST, ...span(t, 0, L), 8.0, 8.22, 0, 0.11); lesena(t, L - 0.55, L, HT - 0.4);
      for (const m of [1.6, 5.1]) { hWin(t(m), 1.45, 0.95, 2.25, 'flat'); cellar(t(m)); hWin(t(m), 5.2, 0.9, 2.05, 'ped'); } attic(t(3.35), 8.85, 0.95, 0.6); });
    fac(kit, RT, 2, (t, L) => { kit.box('matte', ST, ...span(t, 0, L), 8.0, 8.22, 0, 0.11); corbels(kit, ...span(t, 0, L), HT, 0.95); lesena(t, L - 0.55, L, HT - 0.4); kit.box('matte', GRY, ...span(t, 3.7, L), 0, 1.0, 0, 0.06); });
    fac(kit, RT, 3, (t, L) => { corbels(kit, ...span(t, 0, L), HT, 0.95); });
    // corpo principale: est (portico, balcone, ingresso), nord, ovest, sud
    fac(kit, RM, 1, (t, L) => {
      kit.box('matte', GRY, ...span(t, 5.6, L), 0, 1.0, 0, 0.06); kit.box('matte', ST, ...span(t, 5.6, L), 4.45, 4.72, 0, 0.12); corbels(kit, ...span(t, 5.6, L), H1, 0.85); lesena(t, L - 0.55, L, H1 - 0.4);
      sdoor(kit, t(6.7), 1.0, 1.3, 2.55, '#4a2f20', { glazed: true, frame: '#3a2618', step: null }); kit.box('matte', ST, ...span(t, 5.9, 7.5), 3.55, 3.75, 0, 0.12); // portone
      hWin(t(10.35), 1.45, 0.95, 2.25, 'ped'); cellar(t(10.35));
      fr_(kit, t(7.25), 4.75, 1.1, 2.3, { frame: '#e8e2d6', glass: '#2a3036', shut: { type: 'wood', col: SH, closed: true }, surround: { col: ST, w: 0.14 } }); kit.box('matte', ST, ...span(t, 6.4, 8.1), 7.2, 7.32, 0, 0.16);
      { const s = new THREE.Shape([V2(-0.85, 0), V2(0.85, 0), V2(0.2, 0.32), V2(-0.2, 0.32)]); geo(kit, 'matte', new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), ST, t(7.25), 7.32, 0); }
      hWin(t(10.35), 5.2, 0.95, 2.05, 'ped'); attic(t(7.25), 7.75); attic(t(10.35), 7.75);
      // portico: pianerottolo, gradini, colonna su piedistallo, balcone a colonnine
      const [p0, p1] = span(t, 5.6, 8.9);
      kit.box('matte', '#d8d3c8', p0, p1, 0, 1.0, 0, 1.95);
      for (let k = 0; k < 4; k++) kit.box('matte', '#d8d3c8', ...span(t, 5.9, 8.3), 0, 0.8 - k * 0.2, 1.95 + k * 0.32, 2.27 + k * 0.32);
      const cx = t(8.55); kit.box('matte', ST, cx - 0.3, cx + 0.3, 0, 1.45, 1.4, 2.0); kit.box('matte', ST, cx - 0.34, cx + 0.34, 1.45, 1.55, 1.36, 2.04);
      { const g = new THREE.CylinderGeometry(0.15, 0.18, 2.75, 14); geo(kit, 'matte', g, ST, cx, 1.55 + 1.375, 1.7); kit.box('matte', ST, cx - 0.25, cx + 0.25, 4.3, 4.47, 1.45, 1.95); }
      kit.box('matte', ST, p0, p1, 4.47, 4.7, 0, 2.05); kit.box('matte', shade(ST, 0.93), p0, p1, 4.4, 4.47, 1.9, 2.05);
      balustrade(kit, [p0 + 0.1, 1.92], [p1 - 0.1, 1.92], 4.7, ST); balustrade(kit, [t(8.8), 0.1], [t(8.8), 1.85], 4.7, ST);
      for (const x of [p0 + 0.05, p1 - 0.2]) kit.box('matte', ST, x, x + 0.15, 4.7, 5.6, 1.75, 2.05);
      for (const x of [t(6.0), t(8.6)]) balustrade(kit, [x, 1.95], [x, 3.2], 0.0, ST); // parapetti della scala
      lampW(kit, t(5.85), 3.2);
    });
    fac(kit, RM, 2, (t, L) => { base(t, 0, L, H1); lesena(t, 0, 0.55, H1 - 0.4); lesena(t, L - 0.55, L, H1 - 0.4);
      for (const m of [1.45, 3.75, 6.45, 8.75]) { hWin(t(m), 1.45, 0.92, 2.25, 'flat'); cellar(t(m)); }
      for (const m of [1.25, 3.2, 5.1, 7.0, 8.95]) { hWin(t(m), 5.2, 0.88, 2.05, 'flat'); attic(t(m), 7.75); }
      pipe(kit, t(0.7), 0, H1 - 0.3, '#6a5040'); });
    fac(kit, RM, 3, (t, L) => { base(t, 0, L, H1); lesena(t, 0, 0.55, H1 - 0.4); lesena(t, L - 0.55, L, H1 - 0.4);
      for (const m of [2.0, 4.6, 7.3, 9.9]) { if (m !== 4.6) hWin(t(m), 1.45, 0.92, 2.25, 'flat'); hWin(t(m), 5.2, 0.88, 2.05, 'flat'); attic(t(m), 7.75); }
      sdoor(kit, t(4.6), 1.0, 1.0, 2.3, '#4a2f20', { panels: true, frame: ST, step: null }); for (let k = 0; k < 5; k++) kit.box('matte', '#d0cbc0', ...span(t, 4.0, 5.2), 0, 1.0 - k * 0.2, k * 0.3, 0.3 + k * 0.3);
      ac(kit, t(8.6), 0.5); });
    fac(kit, RM, 0, (t, L) => { base(t, 0, 6.5, H1); lesena(t, 0, 0.55, H1 - 0.4); for (const m of [1.8, 4.6]) { hWin(t(m), 1.45, 0.92, 2.25, 'flat'); cellar(t(m)); hWin(t(m), 5.2, 0.88, 2.05, 'flat'); attic(t(m), 7.75); } });
    chimney(kit, ...FH.p(2.4, 9.8), H1 + 0.8, H1 + 3.4, { col: SAL, style: 'cotto', cap: '#8e5440', w: 0.7, d: 0.55 });
    chimney(kit, ...FH.p(3.6, 2.6), H1 + 1.0, H1 + 3.6, { col: SAL, style: 'cotto', cap: '#8e5440', w: 0.7, d: 0.55 });
    const P = [[0, 0], [13.2, 0], [13.2, 5.6], [10.2, 5.6], [10.2, 11.9], [0, 11.9]].map(([u, v]) => FH.p(u, v));
    const bd = B.get(DS.H); recollide(col, bd, [W_(P)], HGT.H); if (bd) bd.h = HGT.H;
    { const q = [[10.2, 5.6], [12.2, 5.6], [12.2, 8.9], [10.2, 8.9]].map(([u, v]) => FH.p(u, v)); col.addPolygon(W_(q), 1.0); } // portico rialzato
  }

  // ======================================================== H: giardino, recinzioni, cancelli, siepe, alberi
  {
    const NE = rd(-89.4, FW), SEc = rd(-110.2, FW);
    // fondi: prato del lotto, ghiaia bianca davanti, vialetti
    surface(o, [NE, rd(-112.2, FW), [-86.0, -112.2], [-86.0, -93.0], FH.p(0, 13.4)], 'park', 0.04);
    surface(o, [rd(-89.6, FW - 0.1), rd(-109.9, FW - 0.1), FH.p(13.3, -1.2), FH.p(13.25, 5.6), FH.p(10.2, 5.6), FH.p(10.2, 13.1)], 'whiteGravel', 0.055);
    surface(o, [FH.p(13.3, -0.6), FH.p(13.3, -2.4), FH.p(-2.0, -2.4), FH.p(-2.0, -0.6)], 'whiteGravel', 0.055); // vialetto sul fianco sud
    // recinzione su strada: muretto, ringhiera nera a bacchette, pilastri bianchi; cancelletto a nord, cancello a due ante a sud
    const fy = [-89.4, -91.6, -92.8, -98.8, -104.3, -106.9, -110.2];
    const wallRun = (y0, y1) => fence(kit, col, [rd(y0, FW), rd(y1, FW)], 'flatbars', { kerb: { h: 0.55, col: '#d9d5cb', w: 0.3 }, h: 1.05, col: '#1e1e1e', barW: 0.011, postStep: 2.2 });
    wallRun(-89.6, -91.4); wallRun(-93.0, -98.6); wallRun(-99.0, -104.1); wallRun(-107.1, -110.0);
    const ang = Math.atan2(RDU[1], RDU[0]);
    for (const y of fy) pier(kit, col, ...rd(y, FW), -ang, { w: 0.45, h: 1.75, col: '#eceae4', cap: '#dedbd2', box: y === -91.6 });
    gate(kit, col, rd(-91.8, FW), rd(-92.6, FW), 'bars', { h: 1.45, col: '#1e1e1e', y: 0.06 });
    { const A = rd(-104.5, FW), Bq = rd(-106.7, FW); gate(kit, col, A, Bq, 'bars', { h: 1.55, col: '#1e1e1e', leaves: 2, y: 0.06 });
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]); const L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
      for (let x = 0.25; x < L - 0.2; x += 0.42) { const tt = new THREE.TorusGeometry(0.14, 0.012, 4, 14); geo(kit, 'metal', tt, '#1e1e1e', x, 1.25, 0); const s = new THREE.TorusGeometry(0.07, 0.011, 4, 12); geo(kit, 'metal', s, '#1e1e1e', x + 0.2, 0.75, 0); }
      for (let k = 0; k < 10; k++) { const x0 = (L * k) / 10, x1 = (L * (k + 1)) / 10, yy = (x) => 1.62 + 0.22 * Math.sin((Math.PI * x) / L); const gg = new THREE.BoxGeometry(x1 - x0 + 0.02, 0.04, 0.03); gg.rotateZ(Math.atan2(yy(x1) - yy(x0), x1 - x0)); geo(kit, 'metal', gg, '#1e1e1e', (x0 + x1) / 2, (yy(x0) + yy(x1)) / 2, 0); } I(kit); }
    // confine nord sul passo carraio: muretto con la ringhiera e la siepe di lauro alta
    const NW = FH.p(-4.0, 13.4);
    fence(kit, col, [NW, NE], 'flatbars', { kerb: { h: 0.45, col: '#d2cec4', w: 0.25 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.2 });
    hedgeLine(kit, col, NE, NW, 3.6, 1.1, 'laurel', 0.2);
    // passo carraio a nord: cemento, cassonetti, cancello scorrevole a rete verde
    surface(o, [rd(-83.7, FW), rd(-89.2, FW), [-63.2, -90.3], [-63.2, -81.2], [-55.2, -80.3], [-53.6, -82.6]], 'concrete', 0.05);
    gate(kit, col, [-61.8, -85.6], [-61.8, -90.2], 'mesh', { h: 1.8, col: '#2f6a45' });
    gate(kit, col, [-61.8, -81.3], [-61.8, -85.4], 'mesh', { h: 1.8, col: '#2f6a45' }); // pannello fisso
    for (const y of [-81.2, -85.4, -90.3]) pier(kit, col, -61.8, y, 0, { w: 0.12, h: 1.9, col: '#2f6a45', mat: 'metal', cap: '#2f6a45' });
    bins(kit, col, rd(-88.3, FW + 0.7), Math.atan2(RDW[1], RDW[0]), ['#2a5aa8', '#4a4e52', '#3a7a3a', '#6a4a30', '#4a4e52']);
    // stradello sud: varco col cancello scorrevole grigio aperto, staccionata di legno, rete verde sul confine della villa
    palisade(kit, col, rd(-110.4, FW), rd(-117.9, FW));
    { const A = rd(-118.0, FW - 0.45), Bq = rd(-113.1, FW - 0.45); gate(kit, col, A, Bq, 'sliding', { h: 1.5, col: '#6e7276', y: 0.05 }); // anta aperta dietro la staccionata
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])).setPosition(A[0], 0, -A[1]); for (let k = 0; k < 9; k++) { const a = (Math.PI * (k + 0.5)) / 9, g = new THREE.BoxGeometry(0.035, 1.05, 0.03); g.translate(0, 0.55, 0); g.rotateZ(a - Math.PI / 2); geo(kit, 'metal', g, '#55595c', 2.45, 0.12, 0.02); } I(kit); } // raggiera
    pier(kit, col, ...rd(-118.05, FW), -ang, { w: 0.22, h: 1.6, col: '#5a5e62', mat: 'metal', cap: '#4a4e52', box: true }); pier(kit, col, ...rd(-122.85, FW), -ang, { w: 0.22, h: 1.6, col: '#5a5e62', mat: 'metal', cap: '#4a4e52' });
    fence(kit, col, [rd(-112.3, FW), [-88.4, -112.1]], 'chain', { kerb: { h: 0, w: 0 }, h: 1.6, col: '#2c4a38', mesh: '#2f5a44' });
    surface(o, [rd(-112.4, FW), rd(-123.0, FW), [-60.6, -123.0], [-60.6, -117.4], [-89.0, -117.3], [-89.0, -112.4]], 'gravel', 0.05);
    surface(o, [[-60.6, -119.4], [-82.0, -120.2], [-82.0, -123.8], [-60.6, -123.4]], 'gravel', 0.052); // carreggiata verso ovest fra la siepe e il prato
    surface(o, [rd(-118.0, FW - 1.6), rd(-122.9, FW - 1.6), rd(-122.9, FW + 0.2), rd(-118.0, FW + 0.2)], 'concrete', 0.056); // soglia di cemento
    // alberi e arbusti: tasso a sud-est, conifera e alberi grandi a nord-ovest, alberello giallo a ovest, rose e alberelli potati davanti
    tree('fir', -49.2, -110.6, 11.0, 1.3, '#2b4527', 0.4); tree('fir', -71.5, -93.5, 11.0, 0.85, '#2f4a2c', 0.42);
    tree('broad', -68.6, -88.6, 9.5, 1.1, '#3e6a2e'); tree('broad', -60.8, -88.4, 8.0, 0.95, '#467032'); tree('broad', -78.5, -92.5, 10.0, 1.1, '#3c652c');
    tree('broad', -67.6, -103.8, 5.2, 0.8, '#c9b23a', 0.6); tree('magnolia', -62.5, -110.2, 6.5, 0.9, '#3a5e2c', 0.45);
    for (const [u, v, h, c] of [[11.4, -0.8, 2.3, '#c86a7a'], [12.0, 10.3, 2.0, '#e2c8d0'], [14.3, 2.6, 1.6, '#5a8a3c'], [14.6, 7.6, 1.4, '#c86a7a'], [11.6, 12.4, 1.5, '#e9e4e6']]) { const [x, y] = FH.p(u, v); tree('broad', x, y, h + 0.6, 0.38, c, 0.6, false); }
    for (const [u, v, h] of [[14.8, -1.6, 1.2], [14.5, 4.4, 1.0], [12.6, 6.4, 0.9], [14.6, 11.2, 1.3], [7.0, 13.0, 1.4], [-1.5, 12.8, 1.6], [-2.0, 4.0, 1.8]]) { const [x, y] = FH.p(u, v); bush(x, y, h, 0.55, '#4a7234'); }
    { const [x, y] = FH.p(9.0, -1.6); bush(x, y, 1.7, 0.8, '#b8452c', 0.5); } // fotinia rossa al cancello
    { const [x, y] = FH.p(13.9, 7.6); bush(x, y, 2.6, 1.3, '#5a8a3a', 0.55); } // cespuglio tondo davanti al portico
    for (const [u, v, h] of [[12.9, 5.0, 2.8], [13.2, 9.9, 2.6], [15.0, 3.0, 2.4]]) { const [x, y] = FH.p(u, v); tree('pollard', x, y, h, 0.45, '#b0603e', 0.5, false); } // alberelli potati in foglia rossa
    for (const [u, v, h, w] of [[15.6, -0.2, 2.2, 1.1], [15.4, 1.6, 1.9, 0.9], [15.8, 12.0, 1.8, 0.9], [15.2, 5.8, 1.1, 0.6], [15.6, 9.0, 1.2, 0.6]]) { const [x, y] = FH.p(u, v); bush(x, y, h, w, '#3a6028', 0.45); }
  }

  // ======================================================== U1: dependance a L dietro la villa (garage sullo stradello)
  {
    const F = frame([-80.5, -111.5], 0), R1 = F.R(0, 3.6, 4.5, 11.0), R2 = F.R(-1.5, 5.5, 0, 4.5), WALL = '#eadcc8', H = 2.8;
    extrude(kit, R1, 0, H, 'plaster', WALL); extrude(kit, R2, 0, H, 'plaster', WALL);
    roof(kit, R1, H + 0.15 + 0.45 * 0.42, { ob: obF(F, 0, 3.6, 4.5, 11.0, true), eave: 0.45, pitch: 0.42, col: '#b0644c', fascia: '#6a4e3e', wall: WALL });
    roof(kit, R2, H + 0.15 + 0.45 * 0.42, { ob: obF(F, -1.5, 5.5, 0, 4.5), eave: 0.45, pitch: 0.42, col: '#b0644c', fascia: '#6a4e3e', wall: WALL });
    fac(kit, R2, 0, (t) => { garage(kit, ...span(t, 0.5, 3.0), 2.2, '#7a5236', { frame: '#e6e0d4' }); garage(kit, ...span(t, 3.6, 6.1), 2.2, '#7a5236', { frame: '#e6e0d4' }); lampW(kit, t(3.3), 2.3); });
    fac(kit, R1, 1, (t) => { sdoor(kit, t(2.5), 0.02, 0.9, 2.1, '#6a4630', { panels: true, frame: '#e6e0d4' }); wd(kit, t(4.8), 0.95, 0.8, 1.1, '#6a4630'); });
    fac(kit, R2, 1, (t) => { wd(kit, t(2.2), 0.95, 0.8, 1.1, '#6a4630'); });
    col.addPolygon(W_(R1), 3.4); col.addPolygon(W_(R2), 3.4);
  }

  // ======================================================== U2 + I: garage bianco col tetto piano e la stanza verso i binari
  {
    const F = frame([-59.1, -129.8], 0.027), R = F.R(-0.6, 7.9, 0, 6.6), WALL = '#eeede8', H = 3.0;
    extrude(kit, R, 0, H, 'plaster', WALL);
    flatRoof(kit, R, H, { over: 0.45, th: 0.22, top: '#b4b2aa', fascia: '#bdbab0', fasciaH: 0.05, parapet: 0.02 }); // guaina grigia chiara (ortofoto)
    fac(kit, R, 2, (t, L) => { kit.box('matte', '#c8c5bc', ...span(t, 0, L), 0, 0.35, 0, 0.02); garage(kit, ...span(t, 5.25, 7.7), 2.35, '#cbcdcb', { ribs: false, vert: true, frame: '#e2e2de' }); sdoor(kit, t(4.3), 0.02, 0.85, 2.15, '#7c8082', { frame: '#8a8e90', step: null }); rw(kit, t(1.6), 1.0, 1.1, 1.15, '#9a9e9e', 0.15, { frame: '#9a9e9e' }); kit.box('matte', '#d8d6cc', ...span(t, 3.6, 3.95), 1.2, 1.7, 0, 0.12); });
    fac(kit, R, 1, (t, L) => { kit.box('matte', '#c8c5bc', ...span(t, 0, L), 0, 0.35, 0, 0.02); for (const m of [1.9, 4.7]) rw(kit, t(m), 1.0, 1.15, 1.2, '#9a9e9e', 0.1, { frame: '#9a9e9e' }); satDish(kit, t(5.9), 2.2); kit.box('matte', '#4a4a48', ...span(t, 0, L), H - 0.05, H, 0, 0.02); });
    fac(kit, R, 0, (t, L) => { kit.box('matte', '#c8c5bc', ...span(t, 0, L), 0, 0.35, 0, 0.02); for (const m of [5.0, 6.9]) rw(kit, t(m), 1.05, 0.9, 1.1, '#9a9e9e', 0.2, { frame: '#9a9e9e' }); tp(kit.base, t(L / 2), 1.6, 0.012, L - 0.4, 2.4, tx.stain(WALL), { rough: 1 }); });
    fac(kit, R, 3, (t) => { rw(kit, t(3.3), 1.0, 0.9, 1.1, '#9a9e9e', 0.6, { frame: '#9a9e9e' }); });
    const bd = B.get(DS.I); recollide(col, bd, [W_(R)], HGT.I); if (bd) bd.h = HGT.I;
    // cortile di ghiaia verso la strada, staccionata di legno con il cancelletto arrugginito e la vite, assi bianche e rosse sui binari
    surface(o, [rd(-122.9, FW), rd(-127.2, FW), rd(-127.2, FW + 1.4), rd(-130.4, FW + 1.4), F.p(7.9, -0.6), F.p(7.9, 6.7)], 'gravel', 0.05);
    // (all'angolo coi binari la staccionata rientra dietro la barriera e il semaforo del passaggio a livello)
    palisade(kit, col, rd(-124.35, FW), rd(-127.2, FW)); palisade(kit, col, rd(-127.2, FW), rd(-127.2, FW + 1.4)); palisade(kit, col, rd(-127.2, FW + 1.4), rd(-130.5, FW + 1.4));
    palisade(kit, col, rd(-130.5, FW + 1.4), [-62.0, -130.6], { boards: true });
    { for (const y of [-123.0, -124.3]) pier(kit, col, ...rd(y, FW), -Math.atan2(RDU[1], RDU[0]), { w: 0.12, h: 1.45, col: '#5a3e2c', cap: '#4a3424' });
      const A = rd(-123.05, FW), Bq = rd(-124.25, FW); gate(kit, col, A, Bq, 'bars', { h: 1.2, col: '#6a4232', y: 0.05 }); }
    { const A = rd(-124.6, FW - 0.15), Bq = rd(-127.0, FW - 0.15), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); hedgeBox(kit, 0, Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), 0.6, 1.55, 0.02, 0.32, 'vine', { ends: [true, true] }); I(kit); }
    bush(-48.9, -124.9, 1.6, 0.8, '#b0503a', 0.5); bush(-49.8, -128.2, 1.2, 0.6, '#47703a');
    // armadio della ferrovia e cartello presso i binari
    { const [x, y] = rd(-125.0, FW + 0.6); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('metal', '#8c9094', -0.35, 0.35, 0, 1.3, -0.25, 0.25); kit.box('metal', '#6a6e72', -0.38, 0.38, 1.3, 1.36, -0.28, 0.28); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.25, 0), 1.4); }
    // prato a ovest con la siepe, le piante giovani
    surface(o, [[-60.6, -117.4], [-89.0, -117.3], [-89.0, -130.4], [-60.6, -130.4]], 'grass', 0.04);
    hedgeLine(kit, col, [-61.0, -118.4], [-88.4, -118.3], 1.5, 0.8, 'laurel');
    tree('broad', -64.0, -126.5, 4.0, 0.6, '#5a8a3c'); tree('broad', -74.0, -126.5, 6.5, 0.9, '#4f7a34'); tree('broad', -84.0, -124.0, 5.5, 0.8, '#557f38');
    bush(-66.5, -112.9, 1.8, 0.8, '#c05a32', 0.5); bush(-70.0, -113.0, 1.5, 0.7, '#4a7234');
  }

  // ======================================================== U3: casa beige con la loggia ad arco in fondo allo stradello
  {
    const F = frame([-110.43, -127.68], 0.017), R = F.R(0, 11.5, 0, 10.1), WALL = '#e6d3ad', H = 6.2, RC = '#6a4630';
    extrude(kit, R, 0, H, 'plaster', WALL);
    roof(kit, R, H + 0.2 + 0.7 * 0.38, { ob: obF(F, 0, 11.5, 0, 10.1, true), eave: 0.7, pitch: 0.38, col: '#8a5244', fascia: '#efe9dc', soffit: '#f2ede2', gutter: '#8a7a6a', wall: WALL });
    fac(kit, R, 1, (t, L) => { kit.box('matte', '#cdbb94', ...span(t, 0, L), 0, 0.4, 0, 0.03);
      const x = t(L / 2); kit.box('dark', '#2a2622', x - 0.9, x + 0.9, 3.3, 4.9, -0.01, 0.005); halfDisc(kit, 'dark', '#2a2622', x, 4.9, 0.9, 0.005); archRing(kit, x, 4.9, 0.9, 0.12, '#f2ece0', 0, 0.06); // loggia
      plain(kit, x, 3.5, 0.8, 1.3, { glass: '#3a4248' }); kit.box('matte', '#efe9dc', x - 0.9, x + 0.9, 3.15, 3.3, 0, 0.2);
      sdoor(kit, x, 0.02, 1.15, 2.3, RC, { panels: true, frame: '#efe9dc' }); kit.box('matte', '#efe9dc', x - 1.0, x + 1.0, 2.45, 2.6, 0, 0.6);
      for (const m of [2.2, L - 2.2]) { rw(kit, t(m), 0.95, 1.0, 1.3, RC, 0.4); rw(kit, t(m), 3.6, 1.0, 1.3, RC, 0.5); } });
    fac(kit, R, 0, (t) => { for (const m of [2.5, 6.0, 9.5]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.5); rw(kit, t(m), 3.6, 0.9, 1.25, RC, 0.5); } });
    fac(kit, R, 2, (t) => { for (const m of [2.5, 9.0]) { rw(kit, t(m), 0.95, 0.9, 1.25, RC, 0.5); rw(kit, t(m), 3.6, 0.9, 1.25, RC, 0.5); } });
    fac(kit, R, 3, (t) => { for (const m of [2.5, 7.5]) rw(kit, t(m), 3.6, 0.9, 1.25, RC, 0.6); });
    chimney(kit, ...F.p(3.0, 6.5), H + 0.8, H + 3.0, { col: WALL, style: 'cotto', cap: '#8a5244' });
    const bd = B.get(DS.U3); recollide(col, bd, [W_(R)], HGT.U3); if (bd) bd.h = HGT.U3;
    // cortile e parcheggio di ghiaia, cancello grigio sullo stradello, auto
    surface(o, [[-89.0, -112.4], [-98.6, -112.4], [-98.6, -129.0], [-89.0, -129.0]], 'gravel', 0.05);
    surface(o, [[-98.6, -86.0], [-86.6, -86.0], [-86.6, -112.2], [-98.6, -112.2]], 'gravel', 0.05);
    gate(kit, col, [-89.0, -112.4], [-89.0, -117.3], 'sliding', { h: 1.5, col: '#5e6266' });
    for (const y of [-112.2, -117.5]) pier(kit, col, -89.0, y, 0, { w: 0.3, h: 1.65, col: '#d8d4ca' });
    car(-96.8, -119.6, Math.PI / 2, '#2e3236'); car(-96.6, -115.4, Math.PI / 2, '#eef0f0');
    for (const [y, c] of [[-89.5, '#f2f2f0'], [-93.0, '#3a4a5a'], [-96.6, '#c8ccd0'], [-100.4, '#f2f2f0']]) car(-90.6, y, Math.PI / 2, c);
    bush(-99.5, -114.0, 2.0, 0.9, '#3f6a30'); bush(-99.6, -125.0, 1.6, 0.8, '#4a7234'); tree('palm', -97.0, -125.8, 3.2, 0.7, '#5a7a3a');
  }

  // ======================================================== G: palazzina rossa e gialla a tre piani con le tende a righe
  {
    const F = frame([-19.72, -121.30], 0.08), R = F.R(0, 10.05, -1.5, 12.3), RED = '#c6452e', YEL = '#e3b65a', TRIM = '#f1ede4', H = 9.0, RC = '#6a4030';
    extrude(kit, R, 0, H, 'plaster', RED);
    roof(kit, R, H + 0.22 + 1.0 * 0.32, { ob: obF(F, 0, 10.05, -1.5, 12.3, true), eave: 1.0, pitch: 0.32, col: '#7a5444', fascia: '#f4f2ec', fasciaH: 0.28, soffit: '#f4f2ec', gutter: '#8a8a86', wall: RED });
    // ovest sul piazzale (x da sud a nord)
    fac(kit, R, 3, (t, L) => {
      kit.box('plaster', YEL, ...span(t, 11.0, L), 0, 6.0, 0, 0.012); kit.box('matte', '#a83a26', ...span(t, 0, 11.0), 0, 0.3, 0, 0.03); kit.box('matte', '#c99a48', ...span(t, 11.0, L), 0, 0.3, 0, 0.03);
      // piano terra: vetrina del parrucchiere con la fascia bianca, porta di legno, porta a vetri nella parte gialla
      { const [a, b] = span(t, 3.9, 7.7); tp(kit.base, (a + b) / 2, 1.3, 0.02, b - a - 0.1, 2.2, tx.shop); for (const x of [a, b, (a + b) / 2 + (b - a) / 6]) kit.box('matte', '#e8e6e0', x - 0.05, x + 0.05, 0.15, 2.45, 0, 0.06); kit.box('matte', '#e8e6e0', a, b, 2.38, 2.48, 0, 0.06); kit.box('matte', '#e8e6e0', a, b, 0.15, 0.22, 0, 0.06);
        kit.box('matte', TRIM, a - 0.15, b + 0.15, 2.55, 2.95, 0, 0.08); tp(kit.base, (a + b) / 2, 2.75, 0.085, b - a, 0.36, tx.fascia); }
      sdoor(kit, t(9.3), 0.02, 1.1, 2.3, '#5a3020', { panels: true, frame: '#e8e6e0' }); kit.box('matte', '#dcd8d0', ...span(t, 8.95, 9.65), 2.42, 2.52, 0, 0.12);
      { const [a, b] = span(t, 11.9, 12.95); tp(kit.base, (a + b) / 2, 1.2, 0.02, b - a, 2.35, tx.glassD); kit.box('metal', '#9a9c9e', a - 0.04, a, 0, 2.4, 0, 0.05); kit.box('metal', '#9a9c9e', b, b + 0.04, 0, 2.4, 0, 0.05); kit.box('metal', '#9a9c9e', a, b, 2.37, 2.42, 0, 0.05); }
      kit.box('metal', '#9a9a96', ...span(t, 10.2, 10.45), 1.3, 1.6, 0, 0.05); // citofono
      // primo piano: balcone continuo coi vasi; portafinestra gialla, finestra cogli scuri, tenda rossa, loggia ad arco
      balcony(kit, ...span(t, 0.15, L - 0.15), 3.0, 1.2, { rail: '#2a2a2a', style: 'bars', pots: true, slab: '#efece6' });
      fr_(kit, t(12.4), 3.02, 1.0, 2.25, { frame: '#efece6', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.95 } });
      wd(kit, t(8.6), 3.95, 1.0, 1.35, RC, false, { surround: { col: TRIM, w: 0.1 } });
      fr_(kit, t(5.4), 3.02, 1.35, 2.3, { frame: '#efece6', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.4 } });
      { const [a, b] = span(t, 4.5, 6.3), g = new THREE.BoxGeometry(b - a, 0.03, 0.9); g.rotateX(0.38); geo(kit, 'matte', g, '#8a2a2a', (a + b) / 2, 5.35, 0.45); kit.box('matte', '#7a2424', a, b, 5.0, 5.2, 0.86, 0.9); }
      { const x = t(1.7); kit.box('dark', '#3a1e18', x - 0.8, x + 0.8, 3.02, 4.9, -0.01, 0.005); halfDisc(kit, 'dark', '#3a1e18', x, 4.9, 0.8, 0.005); archRing(kit, x, 4.9, 0.8, 0.1, '#b23a26', 0, 0.06); fr_(kit, x, 3.05, 0.9, 2.2, { frame: '#efece6', glass: '#2a3036', shut: { type: 'none' } }); }
      // secondo piano: balcone, tre tende a caduta a righe, portafinestre dietro
      balcony(kit, ...span(t, 0.15, L - 0.15), 6.0, 1.2, { rail: '#2a2a2a', style: 'bars', slab: '#efece6' });
      for (const m of [5.0, 8.4, 11.8]) fr_(kit, t(m), 6.02, 1.2, 2.2, { frame: '#efece6', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.5 } });
      rw(kit, t(1.7), 6.9, 1.0, 1.3, RC, 0.5);
      for (const [a, b] of [[3.35, 6.65], [6.75, 10.05], [10.15, 13.45]]) dropAwning(kit, ...span(t, a, b), 8.75, 7.15, 1.05);
      pipe(kit, t(0.12), 0, H, '#8a8a86'); lampW(kit, t(10.8), 2.5);
    });
    // sud sui binari: giallo, finestre con le tapparelle, balconi che girano l'angolo
    fac(kit, R, 0, (t, L) => { kit.box('plaster', YEL, ...span(t, 0.6, L), 0, H, 0, 0.012); kit.box('matte', '#c99a48', ...span(t, 0, L), 0, 0.3, 0, 0.03);
      for (const y of [3.0, 6.0]) balcony(kit, ...span(t, 0.0, 2.8), y, 1.2, { rail: '#2a2a2a', style: 'bars', pots: y < 4, slab: '#efece6' });
      fr_(kit, t(1.5), 3.02, 1.0, 2.2, { frame: '#efece6', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.6 } }); fr_(kit, t(1.5), 6.02, 1.0, 2.2, { frame: '#efece6', glass: '#2a3036', shut: { type: 'roller', col: RC, closed: 0.6 } });
      for (const y of [0.95, 3.95, 6.9]) for (const m of [5.2, 8.2]) rw(kit, t(m), y, 1.0, 1.3, RC, 0.55);
      ac(kit, t(6.7), 4.6); });
    fac(kit, R, 1, (t) => { for (const y of [0.95, 3.95, 6.9]) for (const m of [2.5, 6.6, 10.8]) rw(kit, t(m), y, 1.0, 1.3, RC, 0.5); sdoor(kit, t(4.5), 0.02, 1.0, 2.3, '#5a3020', { panels: true, frame: '#e8e6e0' }); });
    fac(kit, R, 2, (t, L) => { kit.box('matte', '#efece6', ...span(t, 0, L), 7.3, 7.45, 0, 0.05); });
    chimney(kit, ...F.p(2.4, 9.6), H + 1.2, H + 3.3, { col: RED, style: 'hood' }); chimney(kit, ...F.p(7.6, 2.0), H + 1.2, H + 3.1, { col: RED, style: 'hood' }); antenna(kit, ...F.p(5.0, 6.0), H + 2.0);
    const bd = B.get(DS.G); recollide(col, bd, [W_(R)], HGT.G); if (bd) bd.h = HGT.G;
    // piazzale di ghiaia, soglia di cemento, recinzione di cemento sui binari, cartelli, auto
    const lot = [rd(-110.9, -FW + 0.2), [-20.9, -109.4], F.p(0, -1.6), [-6.0, -122.4], [-5.0, -128.0], rd(-128.3, -FW + 0.2)];
    surface(o, lot, 'whiteGravel', 0.05);
    surface(o, [rd(-110.9, -3.75), rd(-127.8, -3.75), rd(-127.8, -FW + 0.3), rd(-110.9, -FW + 0.3)], 'concrete', 0.056);
    cementFence(kit, col, rd(-128.8, -FW - 0.3), [-4.6, -128.3]);
    signAt(...rd(-111.6, -FW + 0.4), -0.7, 0.7, 2.05, 0.95, 0.24, tx.vet); signAt(...rd(-111.6, -FW + 0.4), -0.7, 0.7, 1.5, 0.42, 0.42, tx.park, false);
    signAt(...rd(-127.2, -FW - 0.2), 0.4, -1, 2.3, 1.5, 1.12, tx.dir);
    car(-32.6, -125.6, 0.08, '#c4c8cc'); car(-29.6, -125.4, 0.08, '#2e3438'); car(-26.6, -125.2, 0.08, '#8a1e22'); car(-24.0, -113.6, Math.PI / 2 + 0.08, '#f2f2f0');
    bush(-6.5, -126.6, 1.5, 0.8, '#4a7234'); bush(-9.0, -126.9, 1.3, 0.7, '#3f6a30');
  }
  I(kit);
}
