// Via Roma, lato sud, dalla posta a via Maglio, e il canale che passa sotto la strada (rilievo Street View 2025-04 e foto aerea).
// Coordinate "dati": x est, y nord; mondo = (x, quota, -y). I fronti guardano via Roma (a nord): nei riferimenti di facciata dei
// fronti la x corre da est verso ovest. Scritte e insegne generiche.
//  - villa vecchia verdina (OSM 367670593, in OSM troppo bassa e spostata): tre piani, intonaco scrostato, scuri verdi, finestre ad
//    arco al primo piano, la loggia ad arco sopra l'androne ad arco col portoncino verde, il giardinetto col muretto di mattoni e la palma;
//  - davanti alla parte est della villa il corpo basso a vetrate coi telai rosso scuro e la terrazza sopra (non in OSM), il cancello
//    nero in ferro battuto verso la posta, il cortile in cubetti coi vasi;
//  - casa bianca stretta (367675693): finestre ad arco al primo piano, portoncino di legno, la cancellata rossa, i cartelli stradali;
//  - palazzo arancione sul canale (367675317): piano terra bianco con le vetrine, la colonna dei poggioli in cemento rientrata, la
//    finestra d'angolo col cassonetto, il finestrone con la grata bianca, la fila di finestrelle sotto la gronda piatta sporgente;
//    sul canale l'androne aperto con la scaletta;
//  - corpo basso sul retro (367676234);
//  - il canale: scavato davvero nel terreno, muri in cemento, acqua, il tombino sotto via Roma, la passerella ad arco, le ringhiere
//    zincate e la ringhiera del ponte stradale, il giardino a terrazze sull'altra sponda, fino al rilevato della ferrovia.
import * as THREE from 'three';
import { DETAILED, SPEC_H, mulberry, boxPolyRot } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';
import { massKit } from './fornaci.js';
import { addGroundHole } from './underpass.js';
import { makeWater } from './water.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const RS_B = 367670593, RS_C = 367675693, RS_E = 367675317, RS_D = 367676234;
const H_B = 10.4, H_C = 10.0, H_E = 11.8, H_D = 6.6, H_V = 3.1, G_E = 3.25;
for (const [id, h] of [[RS_B, H_B], [RS_C, H_C], [RS_E, H_E + 1.8], [RS_D, H_D]]) { DETAILED.add(id); SPEC_H.set(id, h); }

// filo dei fronti su via Roma (dalla foto aerea e da Street View) e normale verso la strada
const NO = [-0.2643, 0.9645];
const Lf = (x) => -105.2 + 0.274 * (x + 301.6);
const Fp = (x, d = 0) => [x + NO[0] * d, Lf(x) + NO[1] * d]; // d > 0 verso la strada, < 0 dentro
const XE0 = -322.6, XE1 = -312.6, XC1 = -306.3, XB1 = -292.6, VW = -299.5; // spigoli dei fronti (x sul filo); VW: lato ovest della veranda
const E_P = [Fp(XE0), Fp(XE1), Fp(XE1, -16), Fp(XE0, -16)];
const C_P = [Fp(XE1), Fp(XC1), Fp(XC1, -10), Fp(XE1, -10)];
const B_P = [Fp(XC1), Fp(XB1), Fp(XB1, -10), Fp(XC1, -10)];
const D_P = [Fp(XE1, -10), Fp(-300, -10), Fp(-300, -14.5), Fp(XE1, -14.5)];
const V_P = [Fp(VW), Fp(XB1), Fp(XB1, 3.6), Fp(VW, 3.6)];

// ---------------------------------------------------------------- asse del canale, da via Roma verso la ferrovia (a sinistra = ovest)
const AX = [[-329.4, -106.3], [-327.6, -112.0], [-322.0, -133.5], [-321.4, -136.8]];
const CUM = [0];
for (let i = 1; i < AX.length; i++) CUM.push(CUM[i - 1] + Math.hypot(AX[i][0] - AX[i - 1][0], AX[i][1] - AX[i - 1][1]));
const LEN = CUM[CUM.length - 1];
const raw = (s) => { s = Math.max(0, Math.min(LEN, s)); let i = 1; while (i < CUM.length - 1 && CUM[i] < s) i++; const t = (s - CUM[i - 1]) / (CUM[i] - CUM[i - 1]); return [AX[i - 1][0] + (AX[i][0] - AX[i - 1][0]) * t, AX[i - 1][1] + (AX[i][1] - AX[i - 1][1]) * t]; };
/** punto a distanza o dall'asse (o > 0 = ovest), direzione smussata su ±1,5 m */
const at = (s, o = 0) => { const a = raw(s - 1.5), b = raw(s + 1.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, p = raw(s); return { x: p[0] + ty * o, y: p[1] - tx * o, tx, ty, rot: Math.atan2(ty, tx) }; };
const HW = 1.5, WT = 0.3, WATER = -1.3, BED = -1.9, TOPC = 0.1, S_FB = 18.5; // semilarghezza, muri, acqua, fondo, coronamento, passerella

export function prepareRomaSud(map) {
  const P = { [RS_B]: B_P, [RS_C]: C_P, [RS_E]: E_P, [RS_D]: D_P };
  for (const b of map.buildings) if (P[b.id]) b.poly = P[b.id].map((p) => [...p]);
  // il corso d'acqua OSM di questo tratto: sulla mappa resta, il nastro piatto no (deep: scavato qui); oltre la ferrovia continua piatto
  const out = [];
  for (const w of map.waterways) {
    if (!w.deep && w.pts.length > 2 && Math.hypot(w.pts[0][0] + 331, w.pts[0][1] + 101) < 1) { const end = AX[AX.length - 1]; out.push({ ...w, pts: [w.pts[0], ...AX], deep: true }, { ...w, pts: [end, w.pts[w.pts.length - 1]] }); continue; }
    out.push(w);
  }
  map.waterways = out;
  const L = [], R = [];
  for (let s = 0; s < LEN + 0.5; s += 1) { const q = Math.min(s, LEN), a = at(q, HW + WT), b = at(q, -HW - WT); L.push([a.x, a.y]); R.push([b.x, b.y]); }
  addGroundHole([...L, ...R.reverse()]);
}

function textures(canvasTex) {
  const T = {};
  // cartello a freccia (trasparente fuori dalla sagoma): dir -1 punta a sinistra, +1 a destra, 0 rettangolo
  const shape = (g, w, h, dir) => { const k = h * 0.42; g.beginPath(); if (dir > 0) { g.moveTo(3, 3); g.lineTo(w - k, 3); g.lineTo(w - 3, h / 2); g.lineTo(w - k, h - 3); g.lineTo(3, h - 3); } else if (dir < 0) { g.moveTo(w - 3, 3); g.lineTo(k, 3); g.lineTo(3, h / 2); g.lineTo(k, h - 3); g.lineTo(w - 3, h - 3); } else g.rect(3, 3, w - 6, h - 6); g.closePath(); };
  const plate = (dir, bg, fg, draw) => ({
    f: canvasTex(512, 96, (g, w, h) => { g.clearRect(0, 0, w, h); shape(g, w, h, dir); g.fillStyle = bg; g.fill(); g.strokeStyle = fg; g.lineWidth = 4; g.save(); g.translate(w * 0.015, h * 0.08); g.scale(0.97, 0.84); shape(g, w, h, dir); g.restore(); g.stroke(); g.fillStyle = fg; g.strokeStyle = fg; draw(g, w, h); }),
    b: canvasTex(64, 16, (g, w, h) => { g.clearRect(0, 0, w, h); shape(g, w, h, dir); g.fillStyle = '#8e9296'; g.fill(); }),
  });
  const txt = (g, s, x, y, font, align = 'center') => { g.font = font; g.textAlign = align; g.fillText(s, x, y); };
  T.mun = plate(-1, '#f4f4f0', '#1a1a1a', (g, w) => { g.lineWidth = 5; g.beginPath(); g.arc(80, 48, 20, 0, 6.29); g.stroke(); g.beginPath(); g.arc(80, 48, 6, 0, 6.29); g.fill(); txt(g, 'municipio', w / 2 + 40, 62, '40px Arial'); });
  T.sta = plate(1, '#f4f4f0', '#1a1a1a', (g, w) => { g.fillRect(40, 30, 46, 30); g.fillStyle = '#f4f4f0'; g.fillRect(46, 36, 14, 10); g.fillRect(66, 36, 14, 10); g.fillStyle = '#1a1a1a'; g.fillRect(44, 62, 8, 6); g.fillRect(74, 62, 8, 6); txt(g, 'stazione', w / 2 - 10, 62, '40px Arial'); });
  T.aut = plate(1, '#1f7a44', '#f2f2ee', (g, w) => { txt(g, 'autostrada', 40, 44, 'bold 30px Arial', 'left'); txt(g, 'valdastico', 40, 76, 'bold 30px Arial', 'left'); g.fillStyle = '#f2f2ee'; g.fillRect(300, 26, 96, 46); g.fillStyle = '#1f7a44'; txt(g, 'A31', 348, 62, 'bold 34px Arial'); });
  T.cit = plate(-1, '#1d4fa8', '#f2f2ee', (g, w) => txt(g, 'CITTADELLA', w / 2 + 24, 64, 'bold 46px Arial'));
  T.vic = plate(1, '#1d4fa8', '#f2f2ee', (g, w) => txt(g, 'VICENZA', w / 2 - 24, 64, 'bold 46px Arial'));
  T.ind = plate(-1, '#d8a32a', '#1a1a1a', (g, w) => { g.fillRect(56, 22, 52, 52); g.fillStyle = '#d8a32a'; g.beginPath(); g.moveTo(62, 68); g.lineTo(62, 48); g.lineTo(74, 40); g.lineTo(74, 48); g.lineTo(86, 40); g.lineTo(86, 48); g.lineTo(98, 40); g.lineTo(98, 68); g.fill(); g.fillRect(90, 28, 6, 14); g.fillStyle = '#1a1a1a'; txt(g, 'zona industriale', w / 2 + 50, 62, 'bold 36px Arial'); });
  T.post = plate(-1, '#f2c81e', '#1e3a8a', (g, w) => txt(g, 'Ufficio postale', w / 2 + 26, 62, 'bold 42px Arial'));
  T.truck = canvasTex(256, 224, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#1a1a1a'; g.fillRect(28, 50, 70, 46); g.fillRect(98, 64, 28, 32); g.beginPath(); g.arc(44, 100, 9, 0, 6.29); g.arc(110, 100, 9, 0, 6.29); g.fill();
    g.fillStyle = '#1d4fa8'; g.beginPath(); g.arc(186, 76, 50, 0, 6.29); g.fill(); g.strokeStyle = '#f4f4f0'; g.lineWidth = 9; g.beginPath(); g.moveTo(150, 76); g.lineTo(214, 76); g.stroke(); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(228, 76); g.lineTo(206, 60); g.lineTo(206, 92); g.fill();
    g.fillStyle = '#1a1a1a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.fillText('eccetto', w / 2, 166); g.fillText('autorizzati', w / 2, 196); });
  T.P = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f0'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f4f4f0'; g.font = 'bold 92px Arial'; g.textAlign = 'center'; g.fillText('P', w / 2, 98); });
  T.tri = canvasTex(256, 224, (g, w, h) => { g.clearRect(0, 0, w, h); const tri = (i) => { g.beginPath(); g.moveTo(w / 2, 6 + i * 1.7); g.lineTo(w - 6 - i, h - 6 - i * 0.5); g.lineTo(6 + i, h - 6 - i * 0.5); g.closePath(); }; tri(0); g.fillStyle = '#c8202a'; g.fill(); tri(30); g.fillStyle = '#f4f4f0'; g.fill();
    g.fillStyle = '#1a1a1a'; g.fillRect(70, 170, 116, 10); g.beginPath(); g.moveTo(92, 170); g.quadraticCurveTo(128, 120, 164, 170); g.fill(); });
  T.cons = canvasTex(256, 80, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1a1a1a'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('2 CONSECUTIVI', w / 2, 52); });
  T.disc = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e88a1a'; g.beginPath(); g.arc(64, 64, 60, 0, 6.29); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 44, 0, 6.29); g.stroke(); g.fillStyle = '#1a1a1a'; g.fillRect(30, 58, 68, 12); });
  T.tiles = canvasTex(256, 128, (g, w, h) => { const c = ['#7fa89a', '#5e8c84', '#9ab8a8', '#c8d0b8', '#4e7470', '#a8b89a']; for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) { g.fillStyle = c[Math.floor(Math.random() * c.length)]; g.fillRect(x, y, 7, 7); } g.fillStyle = 'rgba(200,196,180,0.6)'; for (let k = 0; k < 9; k++) g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 10 + Math.random() * 20); }, true);
  T.blinds = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = x % 32 ? '#e4dcc8' : '#d6cdb6'; g.fillRect(x, 0, 16, h); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 14, 0, 2, h); } g.fillStyle = '#b8ae98'; g.fillRect(0, 0, w, 10); }, true);
  T.shop = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3a3a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#2a3a5a'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText('Spedizioni', w / 2, 50); g.font = '20px Arial'; g.fillText('TRASPORTI CONTO TERZI', w / 2, 80); });
  T.office = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2a3034'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d0bc'; for (let x = 0; x < w; x += 14) g.fillRect(x, 0, 11, h * 0.75); g.fillStyle = '#5a5a56'; g.fillRect(20, 200, 90, 50); g.fillStyle = '#c8c4b8'; g.fillRect(150, 170, 60, 80); });
  T.rail = canvasTex(256, 128, (g, w, h) => { // ringhiera in ferro battuto a volute (trasparente)
    g.clearRect(0, 0, w, h); g.strokeStyle = '#2a2624'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.lineWidth = 3;
    for (let x = 0; x < w; x += 42) { g.beginPath(); g.moveTo(x + 21, 4); g.lineTo(x + 21, h - 4); g.stroke(); for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + 21 + sd * 10, 46, 10, sd > 0 ? Math.PI : 0, sd > 0 ? Math.PI * 2.6 : Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(x + 21 + sd * 10, 84, 10, sd > 0 ? 0 : Math.PI, sd > 0 ? Math.PI * 1.6 : Math.PI * 2.6); g.stroke(); } }
    g.lineWidth = 4; g.beginPath(); g.moveTo(0, 22); g.lineTo(w, 22); g.moveTo(0, h - 22); g.lineTo(w, h - 22); g.stroke(); }, true);
  T.gate = canvasTex(256, 256, (g, w, h) => { // anta del cancello nero: montanti, cerchi e volute, cimasa ad arco (trasparente)
    g.clearRect(0, 0, w, h); g.strokeStyle = '#1e1c1a'; g.lineWidth = 7; g.strokeRect(4, 60, w - 8, h - 64); g.lineWidth = 4;
    g.beginPath(); g.moveTo(4, 60); g.quadraticCurveTo(w / 2, -10, w - 4, 60); g.stroke();
    for (let x = 18; x < w; x += 20) { const top = 60 - 50 * Math.sin(Math.PI * x / w) * 0.75; g.beginPath(); g.moveTo(x, top); g.lineTo(x, h - 6); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); g.moveTo(4, 150); g.lineTo(w - 4, 150); g.moveTo(4, 196); g.lineTo(w - 4, 196); g.stroke();
    g.fillStyle = '#1e1c1a'; g.fillRect(4, 196, w - 8, 56); g.strokeStyle = '#3a3634'; g.strokeRect(14, 204, w - 28, 40);
    g.strokeStyle = '#1e1c1a'; g.lineWidth = 5; for (const x of [64, 128, 192]) { g.beginPath(); g.arc(x, 173, 17, 0, 6.29); g.stroke(); }
    for (const x of [64, 192]) { g.beginPath(); g.arc(x, 105, 24, 0, 6.29); g.stroke(); g.beginPath(); g.arc(x, 105, 9, 0, 6.29); g.stroke(); } });
  return T;
}

export function buildRomaSud({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!Bm.has(RS_B)) return;
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, hole, tp } = fk;
  const { tubeL, pavePoly, dist, mass, eave, pipeD, roofOn, notch } = massKit(kit, fk);
  const tx = textures(canvasTex), r = mulberry(8817);
  const M4 = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y);
  const lineCol = (a, b, t = 0.12, h = 1.1) => col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, t, Math.atan2(b[1] - a[1], b[0] - a[0])), h);
  const FR = frame(Fp(XB1), unit(Fp(XB1), Fp(XE0))); // riferimento dei fronti: x da est verso ovest, z verso via Roma
  const xf = (x) => FR.toF(...Fp(x))[0]; // x di facciata di un punto del filo

  // ---- attrezzi di facciata (riferimento corrente, kit.base = M)
  let openings = [];
  const sur = (a, b, y0, y1, c, t = 0.12, d = 0.05) => { kit.box('matte', c, a - t, a, y0, y1 + t, 0, d); kit.box('matte', c, b, b + t, y0, y1 + t, 0, d); kit.box('matte', c, a - t, b + t, y1, y1 + t, 0, d); };
  const sillW = (a, b, y, c) => kit.box('matte', c, a - 0.18, b + 0.18, y - 0.08, y, 0, 0.11);
  const louvres = (a, b, y0, y1, c) => { hole(a, b, y0, y1); openings.push([a, b, y0, y1]); kit.box('glass', '#3a4248', a, b, y0, y1, -0.16, -0.14); const m = (a + b) / 2; for (const [p, q] of [[a + 0.015, m - 0.008], [m + 0.008, b - 0.015]]) kit.box('slats', c, p, q, y0 + 0.02, y1 - 0.02, -0.09, -0.05); kit.box('matte', '#2a2a2a', m - 0.008, m + 0.008, y0 + 0.02, y1 - 0.02, -0.09, -0.05); };
  const pane = (a, b, y0, y1, fc, z = -0.15, bars = 1) => { kit.box('glass', '#2c3438', a, b, y0, y1, z - 0.02, z); for (let k = 0; k <= bars + 1; k++) { const x = a + (b - a) * k / (bars + 1); kit.box('matte', fc, x - 0.035, x + 0.035, y0, y1, z, z + 0.05); } for (const y of [y0, y1 - 0.06]) kit.box('matte', fc, a, b, y, y + 0.06, z, z + 0.05); };
  const glazed = (a, b, y0, y1, fc, z = -0.15, bars = 1) => { hole(a, b, y0, y1); openings.push([a, b, y0, y1]); pane(a, b, y0, y1, fc, z, bars); };
  const spandrels = (cx, cy, R, c, mat = 'plaster') => { const top = cy + R, P = (t) => [cx + R * Math.cos(t), cy + R * Math.sin(t)];
    const l = new THREE.Shape(); l.moveTo(P(Math.PI)[0], top); l.lineTo(...P(Math.PI)); l.absarc(cx, cy, R, Math.PI, Math.PI / 2, true); l.lineTo(P(Math.PI)[0], top);
    const q = new THREE.Shape(); q.moveTo(cx, top); q.absarc(cx, cy, R, Math.PI / 2, 0, true); q.lineTo(P(0)[0], top); q.lineTo(cx, top);
    for (const sh of [l, q]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.3); kit.add(mat, g, c); } };
  // volta a botte vista da sotto (androni e logge ad arco): mezzo cilindro con le facce verso l'interno
  const vault = (cx, cy, R, z0, z1, c) => { let g = new THREE.CylinderGeometry(R, R, z1 - z0, 14, 1, true, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); g.translate(cx, cy, (z0 + z1) / 2); g = g.toNonIndexed(); g.scale(1, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) for (let c2 = 0; c2 < 3; c2++) { const t = p.array[(i + 1) * 3 + c2]; p.array[(i + 1) * 3 + c2] = p.array[(i + 2) * 3 + c2]; p.array[(i + 2) * 3 + c2] = t; } g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.computeVertexNormals(); kit.add('plaster', g, c); };
  // finestra ad arco a tutto sesto: fori, vetro, scuri (anche la lunetta), pennacchi, ghiera di pietra
  const archWin = (a, b, y0, ys, wall, { shut = null, fc = '#f2f0ea', trim = null } = {}) => { const R = (b - a) / 2, cx = (a + b) / 2; hole(a, b, y0, ys + R); openings.push([a, b, y0, ys + R]); spandrels(cx, ys, R, wall);
    kit.box('glass', '#2c3438', a, b, y0, ys + R, -0.18, -0.16); kit.halfDisk('glass', '#2c3438', cx, ys, R, -0.18, -0.16);
    if (shut) { for (const [p, q] of [[a + 0.015, cx - 0.008], [cx + 0.008, b - 0.015]]) kit.box('slats', shut, p, q, y0 + 0.02, ys, -0.09, -0.05); kit.halfDisk('slats', shut, cx, ys, R - 0.02, -0.09, -0.05); kit.box('matte', '#2a2a2a', cx - 0.008, cx + 0.008, y0 + 0.02, ys + R - 0.03, -0.09, -0.05); }
    else { for (const x of [a + 0.03, cx, b - 0.03]) kit.box('matte', fc, x - 0.03, x + 0.03, y0, ys + (x === cx ? R : 0), -0.16, -0.11); kit.box('matte', fc, a, b, ys - 0.03, ys + 0.03, -0.16, -0.11); kit.arc('matte', fc, cx, ys, R - 0.03, 0.03, -0.135, Math.PI, 4, 16); }
    if (trim) { kit.arc('matte', trim, cx, ys, R + 0.06, 0.07, 0.02, Math.PI, 4, 18); for (const x of [a - 0.06, b + 0.06]) kit.box('matte', trim, x - 0.07, x + 0.07, y0, ys, 0, 0.05); kit.box('matte', trim, cx - 0.08, cx + 0.08, ys + R, ys + R + 0.18, 0, 0.08); } };
  const aPlane = (M, x, y, z, w, h, map, rot = 0, rough = 0.6) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: rough, metalness: 0.2 })); m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rot)); m.castShadow = true; scene.add(m); };
  // velo di sporco per facciata (colature, umidità di risalita, aloni, intonaco caduto), vuoto sulle aperture
  const grime = (M, L, H, { dirt = 10, peel = 0, y0 = 0 } = {}) => { const PX = 40, HH = H - y0, w = Math.min(1024, Math.ceil(L * PX)), h = Math.min(1024, Math.ceil(HH * PX)), sx = w / L, sy = h / HH, Y = (y) => h - (y - y0) * sy;
    const map = canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h);
      const drip = (x, y, len, wd, a, c = '58,56,48') => { const gr = g.createLinearGradient(0, Y(y), 0, Y(y - len)); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x * sx, Y(y), wd * sx, len * sy); };
      for (let k = 0; k < dirt * 3; k++) drip(r() * L, H - 0.3, 0.6 + r() * 3, 0.04 + r() * 0.25, 0.1 + r() * 0.22);
      for (const [a, b, yy] of openings) if (yy > y0 + 0.5) for (let k = 0; k < 2; k++) drip(a - 0.1 + r() * (b - a + 0.2), yy - 0.1, 0.4 + r() * 1.4, 0.03 + r() * 0.1, 0.12 + r() * 0.2);
      if (y0 === 0) { const gr = g.createLinearGradient(0, Y(0), 0, Y(1.0)); gr.addColorStop(0, 'rgba(80,82,62,0.5)'); gr.addColorStop(1, 'rgba(96,94,76,0)'); g.fillStyle = gr; g.fillRect(0, Y(1.0), w, 1.0 * sy); }
      for (let k = 0; k < dirt; k++) { const x = r() * w, y = r() * h, rr = (0.3 + r() * 1.2) * PX, gr = g.createRadialGradient(x, y, 0, x, y, rr), lite = r() < 0.5; gr.addColorStop(0, lite ? 'rgba(236,232,214,0.3)' : 'rgba(110,106,90,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      for (let k = 0; k < peel; k++) { // intonaco caduto: chiazze irregolari più chiare col bordo scuro, qualcuna fino ai mattoni
        const cx = r() * w, cy = r() * h, rr = (0.06 + r() * 0.22) * PX, brick = r() < 0.2; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = rr * (0.55 + r() * 0.6); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q * 1.4, cy + Math.sin(a) * q); } g.closePath();
        g.fillStyle = brick ? 'rgba(150,110,88,0.6)' : 'rgba(210,204,184,0.45)'; g.fill(); g.strokeStyle = 'rgba(80,76,62,0.35)'; g.lineWidth = 1.2; g.stroke(); }
      for (const [a, b, yy, y1] of openings) g.clearRect(a * sx, Y(y1), (b - a) * sx, (y1 - yy) * sy); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, HH), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(L / 2, y0 + HH / 2, 0.008)); scene.add(m); };
  const cable = (pts, c = '#1e1e1e') => { for (let i = 1; i < pts.length; i++) tubeL(pts[i - 1], pts[i], 0.008, c); };
  const pot = (x, y, s, c = '#b8582e', leaf = '#5e8a3a') => { I0(); const g = new THREE.CylinderGeometry(s, s * 0.72, s * 1.6, 12); g.translate(x, 0.1 + s * 0.8, -y); kit.add('matte', g, c); const f = new THREE.IcosahedronGeometry(s * 1.15, 1); f.scale(1, 0.8, 1); f.translate(x, 0.1 + s * 2.0, -y); kit.add('leaf', f, leaf); };

  // =========================================================== 1. villa vecchia verdina (367670593)
  const VG = '#c3c29f', VT = '#d6d3bb', GRN = '#3c5c46';
  const LB = dist(Fp(XB1), Fp(XC1)), xL = xf(VW) + 0.1; // xL: fine della veranda sul fronte della villa
  const lg = { a: xL + 0.3, b: xL + 2.3, D: 1.0 }; // androne e loggia
  const bays = [lg.b + 1.4, lg.b + 3.55];
  const villaTop = (M, L) => { kit.base = M; kit.box('matte', VT, -0.05, L + 0.05, H_B - 0.5, H_B - 0.3, 0, 0.12); kit.box('matte', '#cfcbb2', -0.1, L + 0.1, H_B - 0.3, H_B, 0, 0.22); eave(M, 0, L, H_B, 0.8, '#d8d2bc', '#5a4638', '#4a4a46'); };
  const bandsV = (L, x0 = 0) => { kit.box('matte', '#a8a68a', 0, L, 0, 0.55, 0, 0.03); kit.box('matte', VT, x0, L, 3.4, 3.56, 0, 0.07); kit.box('matte', VT, 0, L, 6.95, 7.11, 0, 0.07); };
  mass(B_P, H_B, VG, [
    [Fp((XC1 + XB1) / 2), (M, L) => { kit.base = M; openings = []; // fronte, x da est (la parte est è dietro la veranda)
      bandsV(L, xL);
      // androne ad arco col portoncino verde e, sopra, la loggia ad arco col poggiolo a mosaico
      { const { a, b, D } = lg, cx = (a + b) / 2, R = (b - a) / 2; hole(a, b, 0, 2.3 + R); openings.push([a, b, 0, 2.3 + R]); notch(a, b, D + 0.05, 6.6); spandrels(cx, 2.3, R, VG); vault(cx, 2.3, R, -D, -0.3, '#d8d0b8');
        for (const [p, q] of [[a, a + 0.04], [b - 0.04, b]]) kit.box('plaster', '#d2cab0', p, q, 0, 2.3, -D, -0.3);
        kit.box('matte', '#cfc4a6', a, b, 0, 0.06, -D, 0.15); kit.box('matte', '#bdb6a0', a - 0.2, b + 0.2, 0, 0.12, 0, 0.35); // soglia e gradino
        { const da = cx - 0.55, db = cx + 0.55; kit.box('matte', '#e4dcc0', da - 0.12, db + 0.12, 0, 2.75, -D, -D + 0.04); kit.box('matte', GRN, da, db, 0.06, 2.2, -D + 0.04, -D + 0.08); for (const [p, q] of [[da + 0.07, cx - 0.04], [cx + 0.04, db - 0.07]]) for (const [y0, y1] of [[0.2, 1.0], [1.15, 2.05]]) kit.box('matte', '#30503a', p, q, y0, y1, -D + 0.08, -D + 0.1);
          kit.box('glass', '#2a3034', da, db, 2.25, 2.7, -D + 0.04, -D + 0.06); kit.box('metal', '#b89a50', cx + 0.1, cx + 0.14, 1.05, 1.15, -D + 0.1, -D + 0.13); }
        kit.arc('matte', VT, cx, 2.3, R + 0.06, 0.08, 0.02, Math.PI, 4, 20); for (const x of [a - 0.1, b + 0.1]) kit.box('matte', VT, x - 0.1, x + 0.1, 0, 2.3, 0, 0.05);
        // loggia: pavimento, fondo con la portafinestra, volta, poggiolo sporgente col parapetto a mosaico
        const a2 = a + 0.1, b2 = b - 0.1, R2 = (b2 - a2) / 2, ys = 5.5; hole(a2, b2, 3.65, ys + R2); openings.push([a2, b2, 3.65, ys + R2]); spandrels(cx, ys, R2, VG); vault(cx, ys, R2, -D, -0.3, '#d8d0b8');
        kit.box('plaster', VG, a, b, 2.3 + R, 3.65, -D, -0.3); for (const [p, q] of [[a2, a2 + 0.04], [b2 - 0.04, b2]]) kit.box('plaster', '#d2cab0', p, q, 3.65, ys, -D, -0.3);
        kit.box('glass', '#2a3034', cx - 0.5, cx + 0.5, 3.65, 5.9, -D - 0.01, -D + 0.01); for (const x of [cx - 0.5, cx, cx + 0.5]) kit.box('matte', '#f0ece0', x - 0.03, x + 0.03, 3.65, 5.9, -D, -D + 0.05); kit.box('matte', '#f0ece0', cx - 0.5, cx + 0.5, 5.85, 5.92, -D, -D + 0.05);
        kit.arc('matte', VT, cx, ys, R2 + 0.06, 0.07, 0.02, Math.PI, 4, 20);
        const pa = a - 0.45, pb = b + 0.45, z1 = 0.6; kit.box('matte', '#bdb8a0', pa, pb, 3.45, 3.65, 0, z1); for (const x of [pa + 0.25, pb - 0.25]) { kit.box('matte', '#c8c2a8', x - 0.1, x + 0.1, 3.0, 3.45, 0, 0.45); kit.box('matte', '#c8c2a8', x - 0.08, x + 0.08, 2.8, 3.0, 0, 0.2); }
        kit.box('matte', '#b8b49e', pa, pb, 3.65, 4.6, z1 - 0.12, z1); tp(M, (pa + pb) / 2, 4.12, z1 + 0.006, pb - pa - 0.1, 0.85, tx.tiles); kit.base = M; kit.box('matte', '#d0ccb4', pa - 0.03, pb + 0.03, 4.6, 4.68, z1 - 0.15, z1 + 0.03);
        for (const x of [pa, pb - 0.12]) kit.box('matte', '#b8b49e', x, x + 0.12, 3.65, 4.6, 0, z1); }
      // due campate a ovest: piano terra a scuri chiusi, primo piano ad arco, secondo quadre
      for (const xc of bays) { kit.base = M; louvres(xc - 0.47, xc + 0.47, 0.85, 2.45, GRN); sur(xc - 0.47, xc + 0.47, 0.85, 2.45, VT, 0.12, 0.04); sillW(xc - 0.47, xc + 0.47, 0.85, '#cdc8ae');
        archWin(xc - 0.45, xc + 0.45, 4.15, 5.7, VG, { shut: GRN, trim: VT }); sillW(xc - 0.45, xc + 0.45, 4.15, '#cdc8ae');
        louvres(xc - 0.45, xc + 0.45, 7.55, 8.8, GRN); sur(xc - 0.45, xc + 0.45, 7.55, 8.8, VT, 0.11, 0.04); sillW(xc - 0.45, xc + 0.45, 7.55, '#cdc8ae'); }
      // sopra la veranda: portefinestre sulla terrazza e finestre quadre; finestrella sopra la loggia
      for (const xc of [1.9, 5.1]) { kit.base = M; louvres(xc - 0.5, xc + 0.5, 3.25, 5.75, GRN); sur(xc - 0.5, xc + 0.5, 3.25, 5.75, VT, 0.11, 0.04); louvres(xc - 0.45, xc + 0.45, 7.55, 8.8, GRN); sur(xc - 0.45, xc + 0.45, 7.55, 8.8, VT, 0.11, 0.04); sillW(xc - 0.45, xc + 0.45, 7.55, '#cdc8ae'); }
      { const xc = (lg.a + lg.b) / 2; kit.base = M; louvres(xc - 0.35, xc + 0.35, 7.7, 8.7, GRN); sur(xc - 0.35, xc + 0.35, 7.7, 8.7, VT, 0.1, 0.04); }
      kit.base = M; { const x = lg.a - 0.45; kit.box('metal', '#2a2a28', x - 0.05, x + 0.05, 2.5, 2.85, 0, 0.1); kit.box('glass', '#e8dca8', x - 0.09, x + 0.09, 2.55, 2.8, 0.1, 0.26); kit.box('metal', '#2a2a28', x - 0.11, x + 0.11, 2.8, 2.86, 0.08, 0.28); } // lanterna
      cable([[L - 0.1, H_B - 0.4, 0.06], [lg.b + 0.2, H_B - 0.9, 0.06], [lg.a - 0.3, H_B - 0.6, 0.06], [0.1, H_B - 0.7, 0.06]]);
      grime(M, L, H_B, { dirt: 22, peel: 60 }); villaTop(M, L); pipeD(M, 0.12, H_B + 0.15, '#6a6a62'); pipeD(M, L - 0.12, H_B + 0.15, '#6a6a62'); I0(); }],
    [Fp(XB1, -5), (M, L) => { kit.base = M; openings = []; bandsV(L); // fianco est verso la posta, x da sud
      for (const xc of [3.2, 6.6]) { louvres(xc - 0.45, xc + 0.45, 4.3, 5.8, GRN); sur(xc - 0.45, xc + 0.45, 4.3, 5.8, VT, 0.11, 0.04); sillW(xc - 0.45, xc + 0.45, 4.3, '#cdc8ae'); louvres(xc - 0.45, xc + 0.45, 7.55, 8.8, GRN); sur(xc - 0.45, xc + 0.45, 7.55, 8.8, VT, 0.11, 0.04); }
      louvres(2.8, 3.6, 1.0, 2.2, GRN); kit.box('metal', '#a8aca8', 5.2, 5.7, 1.1, 1.7, 0, 0.14);
      grime(M, L, H_B, { dirt: 18, peel: 20 }); villaTop(M, L); I0(); }],
    [Fp((XC1 + XB1) / 2, -10), (M, L) => { kit.base = M; openings = []; bandsV(L); // retro, x da ovest
      for (const xc of [7.5, 10.2, 12.8]) { louvres(xc - 0.45, xc + 0.45, 4.3, 5.8, GRN); louvres(xc - 0.45, xc + 0.45, 7.55, 8.8, GRN); } louvres(10.0, 10.8, 1.0, 2.3, GRN);
      grime(M, L, H_B, { dirt: 14, peel: 14 }); villaTop(M, L); I0(); }],
  ]);
  { const F = frame(Fp(XB1), unit(Fp(XB1), Fp(XC1))); roofOn(F, 0, LB, -10, 0, H_B, '#8a5e4a', 0.8, 0.45);
    kit.base = F.M(); for (const [x, z] of [[3.0, -6.5], [10.5, -3.5]]) { kit.box('plaster', '#bdb7a0', x - 0.3, x + 0.3, H_B, H_B + 3.6, z - 0.3, z + 0.3); kit.box('matte', '#8a8274', x - 0.38, x + 0.38, H_B + 3.6, H_B + 3.72, z - 0.38, z + 0.38); kit.box('roof', '#6a4a3a', x - 0.32, x + 0.32, H_B + 3.72, H_B + 3.9, z - 0.32, z + 0.32); }
    tubeL([7.2, H_B + 2.4, -5], [7.2, H_B + 4.8, -5], 0.025, '#9a9a96'); for (const [y, w] of [[H_B + 4.6, 0.8], [H_B + 4.2, 0.6]]) { tubeL([7.2 - w, y, -5], [7.2 + w, y, -5], 0.012, '#9a9a96'); for (let k = -3; k <= 3; k++) tubeL([7.2 + k * w / 3.5, y, -5.25], [7.2 + k * w / 3.5, y, -4.75], 0.006, '#9a9a96'); } I0(); }

  // =========================================================== 2. veranda a vetrate davanti alla villa e cancello verso la posta
  const RED = '#8a3b34', VC = '#ddd3bf';
  const vTop = (M, L) => { kit.box('matte', RED, -0.12, L + 0.12, H_V - 0.62, H_V - 0.2, 0, 0.22); kit.box('matte', '#d8ceb8', -0.15, L + 0.15, H_V - 0.2, H_V + 0.02, -0.02, 0.14); };
  const rail = (M, x0, x1, z, y = H_V) => { kit.base = M; kit.box('metal', '#1e1e1e', x0, x1, y + 0.96, y + 1.0, z - 0.02, z + 0.02); kit.box('metal', '#1e1e1e', x0, x1, y + 0.08, y + 0.11, z - 0.012, z + 0.012); for (let x = x0 + 0.02; x <= x1; x += 0.12) kit.box('metal', '#1e1e1e', x - 0.008, x + 0.008, y + 0.08, y + 0.97, z - 0.008, z + 0.008); for (const x of [x0 + 0.02, x1 - 0.02]) kit.box('metal', '#1e1e1e', x - 0.02, x + 0.02, y, y + 1.0, z - 0.02, z + 0.02); };
  mass(V_P, H_V, VC, [
    [Fp((VW + XB1) / 2, 3.6), (M, L) => { kit.base = M; openings = []; // fronte, x da est: tre campate vetrate fra i pilastri rossi
      const piers = [0, L / 3, (2 * L) / 3, L];
      for (let i = 0; i < 3; i++) { const a = piers[i] + 0.16, b = piers[i + 1] - 0.16; hole(a, b, 0.14, H_V - 0.62); kit.box('glass', '#3a4448', a, b, 0.14, H_V - 0.62, -0.2, -0.18); tp(M, (a + b) / 2, (H_V - 0.48) / 2, -0.175, b - a, H_V - 0.8, tx.blinds); kit.base = M;
        for (const x of [a + 0.03, a + (b - a) / 3, a + (2 * (b - a)) / 3, b - 0.03]) kit.box('matte', RED, x - 0.03, x + 0.03, 0.14, H_V - 0.62, -0.18, -0.12); for (const y of [0.14, 2.05, H_V - 0.68]) kit.box('matte', RED, a, b, y, y + 0.06, -0.18, -0.12);
        kit.box('matte', '#b2aa98', a, b, 0, 0.14, -0.2, 0.06); }
      for (const x of piers) kit.box('matte', RED, x - 0.16, x + 0.16, 0, H_V - 0.62, 0, 0.1);
      vTop(M, L); rail(M, 0, L, 0.1); grime(M, L, H_V, { dirt: 6 }); I0(); }],
    [Fp(XB1, 1.8), (M, L) => { kit.base = M; openings = []; // fianco est (verso il cancello), x da sud
      kit.box('matte', RED, L - 0.16, L, 0, H_V - 0.62, 0, 0.1); glazed(0.9, 1.6, 1.2, 2.2, '#8a3b34', -0.12, 0); kit.box('metal', '#8a8e90', 2.2, 2.55, 1.0, 1.4, 0, 0.12); kit.box('metal', '#c8b25a', 2.65, 2.95, 1.55, 1.75, 0, 0.01);
      vTop(M, L); rail(M, 0, L, 0.1); grime(M, L, H_V, { dirt: 6 }); I0(); }],
    [Fp(VW, 1.8), (M, L) => { kit.base = M; openings = []; kit.box('matte', RED, 0, 0.16, 0, H_V - 0.62, 0, 0.1); vTop(M, L); rail(M, 0, L, 0.1); grime(M, L, H_V, { dirt: 6 }); I0(); }],
    [Fp((VW + XB1) / 2), () => ({ skip: true })],
  ]);
  { const F = frame(Fp(XB1, 3.6), unit(Fp(XB1), Fp(XC1))), L = xf(VW) - xf(XB1); kit.base = F.M(); kit.box('matte', '#b5a596', 0, L, H_V, H_V + 0.03, -3.6, 0); // terrazza: piastrelle, vasi, una pianta alta
    for (const [x, z, s] of [[0.6, -3.1, 0.25], [2.2, -3.2, 0.2], [4.6, -3.1, 0.3], [6.4, -3.2, 0.22], [0.5, -1.2, 0.2]]) { const g = new THREE.CylinderGeometry(s, s * 0.75, s * 1.6, 10); g.translate(x, H_V + s * 0.8, z); kit.add('matte', g, '#a85a34'); const f = new THREE.IcosahedronGeometry(s * 1.3, 1); f.translate(x, H_V + s * 2.1, z); kit.add('leaf', f, r() < 0.5 ? '#4e7a34' : '#62883e'); }
    I0(); const p = F.D(3.4, -3.0); addTree('bush', p[0], -p[1], 2.4, { w: 1.1, tint: leafTint('#4a7a36', 0.66), y: H_V }); }
  col.addPolygon(V_P.map(([x, y]) => [x, -y]), H_V + 1);
  { const A = Fp(XB1, 3.6), B2 = [-290.15, -99.45], u = unit(A, B2), L = dist(A, B2), M = M4(A[0], A[1], Math.atan2(u[1], u[0])); kit.base = M; // cancello nero a due ante fra la veranda e il pilastrino della posta
    kit.box('matte', VC, -0.1, 0.3, 0, 2.3, -0.2, 0.2); kit.box('matte', '#c8beaa', -0.14, 0.34, 2.3, 2.4, -0.24, 0.24);
    const a = 0.32, b = L - 0.05, m = (a + b) / 2; for (const [p, q] of [[a, m - 0.02], [m + 0.02, b]]) aPlane(M, (p + q) / 2, 1.0, 0, q - p, 2.0, tx.gate, 0, 0.8);
    kit.base = M; for (const x of [a + 0.02, m - 0.03, m + 0.03, b - 0.02]) kit.box('metal', '#1e1c1a', x - 0.025, x + 0.025, 0, 1.75, -0.025, 0.025); kit.box('metal', '#3a3634', m - 0.03, m + 0.03, 0.95, 1.1, 0.025, 0.06);
    lineCol(A, B2, 0.1, 2); I0(); }
  // cortile in cubetti a spina di pesce fra la posta, la veranda e il marciapiede, coi vasi
  pavePoly([[-290.1, -95.2], [-302.6, -99.05], Fp(-302.4, 3.0), Fp(-302.4), Fp(VW), Fp(VW, 3.6), Fp(XB1, 3.6), Fp(XB1), Fp(XB1, -10), [-287.88, -111.81]], 0.095, '#b4a596', 'herring', 1.2);
  for (const [d, x, s, c] of [[4.3, -293.7, 0.17, '#b8582e'], [4.5, -296.2, 0.15, '#b8582e'], [4.4, -298.4, 0.24, '#eceae4'], [3.9, -300.4, 0.15, '#9a4a2a']]) { const p = Fp(x, d); pot(p[0], p[1], s, c); }
  { const p = Fp(-294.4, 5.2), M = M4(p[0], p[1], Math.atan2(NO[0], -NO[1])); kit.base = M; tubeL([0, 0, 0], [0, 2.6, 0], 0.035, '#8d9298'); aPlane(M, -0.45, 2.42, 0.045, 1.0, 0.19, tx.post.f, 0, 0.7); aPlane(M, -0.45, 2.42, 0.035, 1.0, 0.19, tx.post.b, Math.PI, 0.7); col.addPolygon(boxPolyRot(p[0], -p[1], 0.06, 0.06, 0), 3); I0(); } // freccia per la posta
  { const p = [-289.25, -99.0], M = M4(p[0], p[1], Math.atan2(NO[0], -NO[1])); kit.base = M; tubeL([0, 0, 0], [0, 2.7, 0], 0.035, '#8d9298'); tp(M, 0, 2.38, 0.045, 0.6, 0.6, tx.P); kit.base = M; kit.box('metal', '#8e9296', -0.3, 0.3, 2.08, 2.68, 0.0, 0.04); col.addPolygon(boxPolyRot(p[0], -p[1], 0.06, 0.06, 0), 3); I0(); } // parcheggio della posta

  // =========================================================== 3. casa bianca stretta (367675693)
  const CW = '#e9e7e0', CT = '#f3f1ec', CS = '#5a3a2a';
  mass(C_P, H_C, CW, [
    [Fp((XE1 + XC1) / 2), (M, L) => { kit.base = M; openings = []; // fronte, x da est
      kit.box('matte', '#cfcbc0', 0, L, 0, 0.5, 0, 0.03); kit.box('matte', CT, 0, L, 3.45, 3.58, 0, 0.05);
      { const a = 0.85, b = 1.85; hole(a, b, 0, 2.45); openings.push([a, b, 0, 2.45]); kit.box('matte', '#5a3a26', a, b, 0, 2.45, -0.16, -0.1); for (const [y0, y1] of [[0.15, 1.05], [1.2, 2.3]]) for (const [p, q] of [[a + 0.08, (a + b) / 2 - 0.04], [(a + b) / 2 + 0.04, b - 0.08]]) kit.box('matte', '#4a2e1e', p, q, y0, y1, -0.1, -0.08); kit.box('metal', '#b89a50', (a + b) / 2 + 0.06, (a + b) / 2 + 0.09, 1.05, 1.18, -0.08, -0.05); sur(a, b, 0, 2.45, CT, 0.13, 0.05); kit.box('matte', '#c4beb2', a - 0.15, b + 0.15, 0, 0.1, 0, 0.3); }
      for (const [a, b] of [[3.05, 3.85], [5.0, 5.75]]) { louvres(a, b, 0.9, 2.3, CS); sur(a, b, 0.9, 2.3, CT, 0.11, 0.04); sillW(a, b, 0.9, '#d8d4ca'); }
      for (const [a, b] of [[1.0, 1.72], [2.25, 2.97], [4.85, 5.55]]) { archWin(a, b, 3.85, 4.95, CW, { fc: '#f4f2ee' }); kit.base = M; sillW(a, b, 3.85, '#d8d4ca'); }
      for (const [a, b] of [[1.02, 1.72], [2.27, 2.97], [4.87, 5.55]]) { glazed(a, b, 7.2, 8.45, '#3e2a20', -0.14, 1); sillW(a, b, 7.2, '#d8d4ca'); }
      kit.box('metal', '#a8aca8', 2.3, 2.75, 1.0, 1.6, 0, 0.13); kit.box('matte', '#2a2a28', 4.3, 4.6, 1.55, 1.75, 0, 0.02); // contatore, campanelli
      eave(M, 0, L, H_C, 0.6, '#efede6', '#4a3a30', '#4a3a30'); pipeD(M, 4.25, H_C + 0.15, '#7a7a76');
      cable([[L - 0.1, H_C - 0.3, 0.06], [3.5, H_C - 0.75, 0.06], [0.1, H_C - 0.5, 0.06]]);
      grime(M, L, H_C, { dirt: 12, peel: 3 }); I0(); }],
    [Fp((XE1 + XC1) / 2, -10), (M, L) => { kit.base = M; openings = []; for (const [a, b] of [[1.2, 2.0], [4.2, 5.0]]) { louvres(a, b, 3.9, 5.3, CS); louvres(a, b, 7.2, 8.45, CS); } eave(M, 0, L, H_C, 0.6, '#efede6', '#4a3a30', '#4a3a30'); grime(M, L, H_C, { dirt: 8 }); I0(); }],
  ]);
  { const F = frame(Fp(XC1), unit(Fp(XC1), Fp(XE1))); roofOn(F, 0, dist(Fp(XC1), Fp(XE1)), -10, 0, H_C, '#7a5a4a', 0.6, 0.42);
    kit.base = F.M(); kit.box('plaster', '#d8d4ca', 4.4, 4.9, H_C, H_C + 2.9, -6.0, -5.5); kit.box('matte', '#8a8274', 4.32, 4.98, H_C + 2.9, H_C + 3.0, -6.08, -5.42); tubeL([4.65, H_C + 3.0, -5.75], [4.65, H_C + 3.5, -5.75], 0.07, '#8a8a86'); I0(); }

  // =========================================================== 4. palazzo arancione sul canale (367675317)
  const OR = '#c86a3c', ORD = '#b05a32', EW = '#e9e7e2', BRN = '#5a3222', LE = dist(Fp(XE1), Fp(XE0));
  const XB = 4.3, lv = [G_E, 6.1, 8.95, H_E]; // colonna dei poggioli fra x 0,3 e XB (da est); quote dei piani
  // piano terra bianco: vetrine a telaio bianco, portoncino, ufficio con l'insegna
  mass(E_P, G_E, EW, [
    [Fp((XE0 + XE1) / 2), (M, L) => { kit.base = M; openings = [];
      kit.box('matte', '#c8c4bc', 0, L, 0, 0.3, 0, 0.03);
      { const a = 0.4, b = 3.9; glazed(a, b, 0.3, 2.8, '#f2f2f0', -0.14, 2); tp(M, (a + b) / 2, 1.5, -0.135, b - a - 0.1, 2.3, tx.office); kit.base = M; kit.box('matte', '#bdb8ae', a, b, 0, 0.3, -0.16, 0.04); }
      { const a = 4.45, b = 5.55; hole(a, b, 0, 2.6); kit.box('glass', '#2a3236', a, b, 0, 2.6, -0.2, -0.18); for (const x of [a + 0.04, b - 0.04]) kit.box('matte', '#f2f2f0', x - 0.04, x + 0.04, 0, 2.6, -0.18, -0.12); for (const y of [0.05, 1.0, 2.1, 2.54]) kit.box('matte', '#f2f2f0', a, b, y, y + 0.06, -0.18, -0.12); kit.box('matte', '#c4c0b6', a - 0.1, b + 0.1, 0, 0.12, -0.2, 0.25);
        kit.box('metal', '#b8bcbc', b + 0.12, b + 0.4, 1.2, 1.65, 0, 0.04); kit.box('metal', '#8a8e90', a - 0.75, a - 0.15, 0.9, 1.5, 0, 0.12); } // citofono, cassette
      { const a = 6.0, b = 9.9; glazed(a, b, 0.3, 2.62, '#f2f2f0', -0.14, 3); tp(M, (a + b) / 2, 1.45, -0.135, b - a - 0.1, 2.1, tx.blinds); kit.base = M; kit.box('matte', '#bdb8ae', a, b, 0, 0.3, -0.16, 0.04); tp(M, 7.95, 2.92, 0.05, 1.9, 0.34, tx.shop); kit.base = M; }
      kit.box('matte', '#f4f3f0', -0.05, L + 0.05, G_E - 0.2, G_E + 0.05, 0, 0.16); grime(M, L, G_E, { dirt: 5 }); I0(); }],
    [Fp(XE0, -8), (M, L) => { kit.base = M; openings = []; // fianco sul canale, x da nord: androne aperto con la scaletta
      const a = 0.35, b = 4.4, D = 1.7; hole(a, b, 0, G_E - 0.2); openings.push([a, b, 0, G_E - 0.2]); notch(a, b, D, G_E - 0.2);
      kit.box('plaster', '#dad6ce', a, b, G_E - 0.25, G_E - 0.2, -D, -0.3); kit.box('plaster', '#e4e1da', b - 0.04, b, 0, G_E - 0.2, -D, -0.3); kit.box('matte', '#b8b4aa', a, b, 0, 0.04, -D, 0);
      for (let k = 0; k < 3; k++) kit.box('matte', '#c4c0b6', a + 1.3, b - 0.2, 0, 0.17 * (k + 1), -D + 0.02, -D + 0.02 + 0.32 * (3 - k)); // gradini verso il portoncino
      kit.box('glass', '#2a3236', a + 1.6, a + 2.6, 0.51, 2.7, -D - 0.01, -D + 0.01); for (const x of [a + 1.6, a + 2.6]) kit.box('matte', '#f2f2f0', x - 0.04, x + 0.04, 0.51, 2.7, -D, -D + 0.05);
      { const x = a + 1.2, c = '#e8e8e4'; tubeL([x, 0.17, -0.55], [x, 1.17, -0.55], 0.025, c); tubeL([x, 0.51, -1.55], [x, 1.51, -1.55], 0.025, c); tubeL([x, 1.17, -0.55], [x, 1.51, -1.55], 0.025, c); tubeL([x, 0.67, -0.55], [x, 1.01, -1.55], 0.02, c); tubeL([x, 0.0, -0.1], [x, 1.0, -0.1], 0.025, c); tubeL([x, 1.0, -0.1], [x, 1.17, -0.55], 0.025, c); }
      glazed(7.0, 7.8, 1.4, 2.3, '#f2f2f0', -0.12, 0); for (let x = 7.08; x < 7.8; x += 0.12) kit.box('metal', '#2a2622', x - 0.01, x + 0.01, 1.4, 2.3, -0.06, -0.04);
      glazed(11.2, 12.0, 1.4, 2.3, '#f2f2f0', -0.12, 0); kit.box('matte', '#f4f3f0', -0.05, L + 0.05, G_E - 0.2, G_E + 0.05, 0, 0.16); grime(M, L, G_E, { dirt: 6 }); I0(); }],
    [Fp((XE0 + XE1) / 2, -16), (M, L) => { kit.base = M; openings = []; for (const a of [1.5, 5.0]) glazed(a, a + 0.9, 1.0, 2.3, '#f2f2f0', -0.12, 1); kit.box('matte', '#f4f3f0', -0.05, L + 0.05, G_E - 0.2, G_E + 0.05, 0, 0.16); I0(); }],
  ]);
  // piani sopra: arancione, la colonna rientrata dei poggioli a est, gronda piatta molto sporgente
  const winR = (a, b, y0, y1) => { glazed(a, b, y0, y1, BRN, -0.15, 1); kit.box('matte', BRN, a - 0.03, b + 0.03, y1, y1 + 0.24, -0.08, 0.06); sillW(a, b, y0, '#e8e4dc'); }; // finestra marrone col cassonetto
  const flatEave = (M, x0, x1, H, e) => { kit.base = M; kit.box('matte', '#ece9e2', x0 - e, x1 + e, H - 0.06, H + 0.02, 0, e); kit.box('matte', '#f6f5f2', x0 - e, x1 + e, H - 0.12, H + 0.26, e - 0.1, e); };
  mass(E_P, H_E, OR, [
    [Fp((XE0 + XE1) / 2), (M, L) => { kit.base = M; openings = [];
      // colonna dei poggioli: parete arretrata, solette, parapetti (cemento, ferro battuto, cemento con le fioriere), parete di fondo
      const D = 1.0; hole(0.3, XB, G_E + 0.002, H_E - 0.002); openings.push([0.3, XB, G_E, H_E]); notch(0.3, XB, D + 0.05, H_E);
      for (let f = 0; f < 3; f++) { const y = lv[f], y1 = lv[f + 1];
        kit.box('plaster', ORD, 0.3, XB, y, y1, -D - 0.05, -D); // fondo
        pane(0.75, 1.75, y + 0.05, y + 2.3, BRN, -D + 0.02, 1); kit.box('matte', BRN, 0.72, 1.78, y + 2.3, y + 2.52, -D, -D + 0.12);
        pane(2.35, 3.95, y + 0.95, y + 2.3, BRN, -D + 0.02, 2); kit.box('matte', BRN, 2.32, 3.98, y + 2.3, y + 2.52, -D, -D + 0.12);
        kit.box('matte', '#8e8a82', 0.3, XB, y - 0.02, y + 0.16, -D, 0.6); kit.box('matte', '#a8a49c', 0.25, XB + 0.05, y - 0.2, y - 0.02, -0.1, 0.62); // soletta
        if (f === 1) { kit.box('matte', '#9a968e', 0.3, XB, y + 0.16, y + 0.3, 0.45, 0.6); aPlane(M, (0.3 + XB) / 2, y + 0.65, 0.53, XB - 0.3, 0.7, tx.rail); kit.base = M; kit.box('metal', '#2a2624', 0.3, XB, y + 0.98, y + 1.03, 0.48, 0.58); }
        else { kit.box('matte', '#9a968e', 0.3, XB, y + 0.16, y + 0.62, 0.45, 0.6); kit.box('matte', '#b0aca2', 0.28, XB + 0.02, y + 0.62, y + 0.68, 0.43, 0.62);
          if (f === 0) { tubeL([0.4, y + 1.02, 0.53], [XB - 0.1, y + 1.02, 0.53], 0.022, '#e8e8e4'); for (let x = 0.45; x < XB; x += 0.55) tubeL([x, y + 0.68, 0.53], [x, y + 1.02, 0.53], 0.015, '#e8e8e4'); kit.box('matte', '#f0f0ec', 3.0, 3.8, y + 1.5, y + 2.05, -D, -D + 0.3); kit.box('dark', '#3a3a38', 3.1, 3.7, y + 1.6, y + 1.95, -D + 0.3, -D + 0.31); } // condizionatore
          else { tubeL([0.4, y + 1.02, 0.53], [XB - 0.1, y + 1.02, 0.53], 0.02, '#4a4440'); for (let x = 0.45; x < XB; x += 0.12) kit.box('metal', '#4a4440', x - 0.008, x + 0.008, y + 0.68, y + 1.02, 0.52, 0.54); for (let k = 0; k < 9; k++) { const g = new THREE.IcosahedronGeometry(0.16 + r() * 0.12, 0); g.translate(0.5 + r() * (XB - 0.8), y + 0.7 + r() * 0.15, 0.35 + r() * 0.15); kit.add('leaf', g, r() < 0.5 ? '#5a6e44' : '#76845a'); } } }
        for (let k = 0; k < 5; k++) { const x = 0.4 + r() * (XB - 0.6); kit.box('matte', '#6e6a60', x, x + 0.05 + r() * 0.1, y - 0.2 - r() * 0.6, y - 0.2, 0.6, 0.625); } } // colature sotto le solette
      for (const x of [0.15, XB + 0.15]) kit.box('plaster', OR, x - 0.15, x + 0.15, G_E, H_E, -D, 0);
      // terrazza in cima e vano scala scuro dietro
      kit.box('matte', '#8e8a82', 0.3, XB, H_E - 0.02, H_E + 0.16, -D, 0.6); kit.box('matte', '#9a968e', 0.3, XB, H_E + 0.16, H_E + 0.55, 0.45, 0.6); tubeL([0.4, H_E + 1.05, 0.53], [XB - 0.1, H_E + 1.05, 0.53], 0.022, '#d8d8d4'); for (let x = 0.45; x < XB; x += 0.6) tubeL([x, H_E + 0.55, 0.53], [x, H_E + 1.05, 0.53], 0.015, '#d8d8d4');
      kit.box('plaster', '#6b3d2c', 0.3, XB, H_E, H_E + 2.0, -6.5, -2.8); kit.box('matte', '#8a8274', 0.2, XB + 0.1, H_E + 2.0, H_E + 2.15, -6.6, -2.7); kit.box('glass', '#2a3236', 1.2, 2.1, H_E + 0.1, H_E + 1.95, -2.8, -2.78); kit.box('matte', BRN, 1.15, 2.15, H_E + 1.95, H_E + 2.0, -2.8, -2.76);
      kit.box('plaster', '#c8c0b2', 3.0, 3.6, H_E, H_E + 3.0, -8.0, -7.4); kit.box('matte', '#7a746a', 2.92, 3.68, H_E + 3.0, H_E + 3.12, -8.08, -7.32);
      tubeL([1.0, H_E + 2.15, -4], [1.0, H_E + 4.6, -4], 0.025, '#9a9a96'); for (const [y, w] of [[H_E + 4.4, 0.8], [H_E + 4.0, 0.6]]) { tubeL([1 - w, y, -4], [1 + w, y, -4], 0.012, '#9a9a96'); for (let k = -3; k <= 3; k++) tubeL([1 + k * w / 3.5, y, -4.25], [1 + k * w / 3.5, y, -3.75], 0.006, '#9a9a96'); }
      // parte ovest: finestra d'angolo col cassonetto al primo piano, finestrone con la grata bianca, fila di finestrelle sotto la gronda
      { const a = 6.3, b = L + 0.5, y0 = 3.75, y1 = 5.6, z = 0.5, zb = -1.2; kit.box('plaster', OR, a - 0.1, b, y0 - 0.25, y1 + 0.35, 0, z); kit.box('plaster', OR, L, b, y0 - 0.25, y1 + 0.35, zb, 0);
        kit.box('matte', '#e8e4dc', a - 0.15, b + 0.05, y0 - 0.33, y0 - 0.25, -0.02, z + 0.08); kit.box('matte', '#e8e4dc', L, b + 0.05, y0 - 0.33, y0 - 0.25, zb - 0.05, 0);
        kit.box('glass', '#2c3438', a + 0.08, b - 0.08, y0, y1, z, z + 0.02); for (const x of [a + 0.1, a + 1.15, a + 2.2, a + 3.25, b - 0.1]) kit.box('matte', BRN, x - 0.04, x + 0.04, y0, y1, z + 0.01, z + 0.06); for (const y of [y0, y1 - 0.06, y0 + 1.25]) kit.box('matte', BRN, a + 0.06, b - 0.06, y, y + 0.06, z + 0.01, z + 0.06);
        kit.box('glass', '#2c3438', b, b + 0.02, y0, y1, zb + 0.1, z - 0.08); for (const zz of [zb + 0.12, (zb + z) / 2, z - 0.1]) kit.box('matte', BRN, b, b + 0.06, y0, y1, zz - 0.04, zz + 0.04); for (const y of [y0, y1 - 0.06]) kit.box('matte', BRN, b, b + 0.06, y, y + 0.06, zb + 0.1, z - 0.08);
        kit.box('matte', BRN, a - 0.05, b + 0.03, y1, y1 + 0.3, 0.02, z + 0.1); kit.box('matte', BRN, b - 0.02, b + 0.1, y1, y1 + 0.3, zb, z + 0.1); }
      { const a = 6.7, b = 9.6, y0 = 6.7, y1 = 8.25; glazed(a, b, y0, y1, '#f2f2f0', -0.15, 2); for (let x = a + 0.05; x < b; x += 0.1) kit.box('metal', '#f0f0ec', x - 0.012, x + 0.012, y0, y1, 0.0, 0.03); for (const y of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.05]) kit.box('metal', '#f0f0ec', a, b, y - 0.015, y + 0.015, 0.01, 0.04); sillW(a, b, y0, '#e8e4dc'); }
      { kit.base = M; glazed(4.75, 5.5, 6.95, 8.25, '#f2f2f0', -0.15, 0); sillW(4.75, 5.5, 6.95, '#e8e4dc'); }
      { const n = 8, a = 4.8, b = 10.05, w = (b - a) / n; for (let k = 0; k < n; k++) { const p = a + k * w + 0.05, q = a + (k + 1) * w - 0.05; glazed(p, q, 10.7, 11.4, '#f2f2f0', -0.13, 0); } kit.box('matte', '#e8e4dc', a - 0.1, b + 0.1, 10.62, 10.7, 0, 0.08); }
      cable([[L - 0.05, 9.6, 0.05], [8.0, 9.2, 0.05], [5.2, 9.45, 0.05], [XB + 0.3, 9.4, 0.05]]); tubeL([XB + 0.05, G_E + 0.2, 0.05], [XB + 0.05, 9.4, 0.05], 0.012, '#2a2a2a');
      grime(M, L, H_E, { dirt: 9, y0: G_E }); flatEave(M, XB + 1.3, L, H_E, 1.3); pipeD(M, L - 0.12, H_E, '#7a6a5a'); I0(); }],
    [Fp(XE0, -8), (M, L) => { kit.base = M; openings = []; // fianco sul canale, x da nord
      for (const f of [1, 2]) { const y = lv[f]; for (const a of [3.3, 7.4, 11.6]) winR(a, a + 1.1, y + 0.85, y + 2.25); }
      for (const a of [3.4, 7.5, 11.7]) winR(a, a + 0.9, G_E + 0.85, G_E + 2.25);
      { const n = 6, a = 2.0, b = 6.0, w = (b - a) / n; for (let k = 0; k < n; k++) glazed(a + k * w + 0.05, a + (k + 1) * w - 0.05, 10.7, 11.4, '#f2f2f0', -0.13, 0); }
      cable([[0.05, 9.6, 0.05], [5.5, 9.0, 0.05], [L - 0.1, 9.3, 0.05]]); pipeD(M, L - 0.12, H_E, '#7a6a5a');
      grime(M, L, H_E, { dirt: 10, y0: G_E }); flatEave(M, 0, L, H_E, 1.3); I0(); }],
    [Fp((XE0 + XE1) / 2, -16), (M, L) => { kit.base = M; openings = []; for (const f of [0, 1, 2]) { const y = lv[f]; for (const a of [1.2, 4.3, 7.6]) winR(a, a + 1.1, y + 0.85, y + 2.25); } grime(M, L, H_E, { dirt: 8, y0: G_E }); flatEave(M, 0, L, H_E, 1.3); I0(); }],
    [Fp(XE1, -13), (M, L) => { kit.base = M; openings = []; for (const f of [1, 2]) winR(2.3, 3.2, lv[f] + 0.85, lv[f] + 2.25); flatEave(M, 0, L, H_E, 1.3); I0(); }],
  ], { y0: G_E });
  { const F = frame(Fp(XE1), unit(Fp(XE1), Fp(XE0))); roofOn(F, XB + 1.3, LE, -16, 0, H_E, '#5e5650', 1.3, 0.2); roofOn(F, 0, XB + 0.2, -16, -7.6, H_E, '#5e5650', 1.3, 0.2);
    kit.base = F.M(); kit.box('matte', '#7e7a72', 0.3, XB, H_E, H_E + 0.05, -7.6, -1.0); I0(); } // pavimento della terrazza

  // =========================================================== 5. corpo basso sul retro (367676234)
  mass(D_P, H_D, '#dcd6c8', [
    [Fp((XE1 - 300) / 2, -14.5), (M, L) => { kit.base = M; openings = []; for (const a of [1.5, 4.5, 8.0]) { glazed(a, a + 1.0, 1.0, 2.3, '#f0eee8', -0.13, 1); glazed(a, a + 1.0, 4.0, 5.3, '#f0eee8', -0.13, 1); } eave(M, 0, L, H_D, 0.5, '#e8e4da', '#5a4a40', '#5a4a40'); grime(M, L, H_D, { dirt: 8 }); I0(); }],
  ]);
  { const F = frame(Fp(-300, -10), unit(Fp(-300, -10), Fp(XE1, -10))); roofOn(F, 0, dist(Fp(-300, -10), Fp(XE1, -10)), -4.5, 0, H_D, '#7a5c4c', 0.5, 0.35); }

  // =========================================================== 6. giardinetto della villa, cancellata rossa, piazzale di cemento
  { const a = Fp(XC1, 3.0), b = Fp(-302.4, 3.0), u = unit(a, b), L = dist(a, b); kit.base = M4(a[0], a[1], Math.atan2(u[1], u[0])); // muretto di mattoni
    kit.box('oldbrick', '#a85a40', 0, L, 0, 0.42, -0.12, 0.12); kit.box('matte', '#c8c0b0', -0.02, L + 0.02, 0.42, 0.48, -0.15, 0.15); lineCol(a, b, 0.15, 0.6);
    const c = Fp(-302.4), v = unit(b, c), L2 = dist(b, c); kit.base = M4(b[0], b[1], Math.atan2(v[1], v[0])); kit.box('oldbrick', '#a85a40', 0, L2, 0, 0.42, -0.12, 0.12); kit.box('matte', '#c8c0b0', -0.02, L2 + 0.02, 0.42, 0.48, -0.15, 0.15); lineCol(b, c, 0.15, 0.6); I0();
    pavePoly([Fp(XC1, 0), Fp(-302.4, 0), Fp(-302.4, 2.9), Fp(XC1, 2.9)], 0.05, '#4a3c2e', 'matte');
    for (const [x, d, h] of [[-305.6, 0.8, 0.9], [-303.0, 0.9, 0.7], [-304.8, 2.3, 0.55], [-302.9, 2.3, 0.6]]) { const p = Fp(x, d); addTree('bush', p[0], -p[1], h, { w: 1.0, tint: leafTint(r() < 0.5 ? '#4e7a34' : '#6a8a3a', 0.66) }); }
    for (let k = 0; k < 14; k++) { const p = Fp(-306 + r() * 3.4, 0.4 + r() * 2.3); const g = new THREE.IcosahedronGeometry(0.07, 0); g.translate(p[0], 0.35, -p[1]); kit.add('leaf', g, ['#d8c040', '#e8e4dc', '#c84a5a'][k % 3]); }
    const pp = Fp(-304.1, 1.6); addTree('palm', pp[0], -pp[1], 6.3, { tint: leafTint('#5d7d35', 0.66) }); col.addPolygon(boxPolyRot(pp[0], -pp[1], 0.3, 0.3, 0), 4);
    { const p = Fp(-302.7, 3.35); kit.base = M4(p[0], p[1]); tubeL([0, 0, 0], [0, 2.7, 0], 0.045, '#2e3a34'); kit.box('metal', '#2e3a34', -0.16, 0.16, 2.7, 2.76, -0.16, 0.16); kit.box('glass', '#ece2bc', -0.13, 0.13, 2.76, 3.1, -0.13, 0.13); kit.box('metal', '#2e3a34', -0.18, 0.18, 3.1, 3.16, -0.18, 0.18); const g = new THREE.ConeGeometry(0.2, 0.2, 4); g.rotateY(Math.PI / 4); g.translate(0, 3.26, 0); kit.add('metal', g, '#2e3a34'); col.addPolygon(boxPolyRot(p[0], -p[1], 0.08, 0.08, 0), 3); I0(); } }
  { const a = Fp(XC1, 3.0), b = Fp(-311.0, 3.0), c = Fp(-311.0, 0), u = unit(a, b); // cancellata rossa bassa davanti alla casa bianca, col cancelletto
    for (const [P, Q] of [[a, b], [b, c]]) { const v = unit(P, Q), L = dist(P, Q); kit.base = M4(P[0], P[1], Math.atan2(v[1], v[0])); kit.box('matte', '#bdb8ae', 0, L, 0, 0.2, -0.1, 0.1); for (const y of [0.3, 1.05]) kit.box('metal', '#9a2c26', 0, L, y, y + 0.04, -0.02, 0.02); for (let x = 0.06; x < L; x += 0.13) kit.box('metal', '#9a2c26', x - 0.01, x + 0.01, 0.2, 1.1, -0.01, 0.01); for (const x of [0, L]) kit.box('metal', '#9a2c26', x - 0.03, x + 0.03, 0, 1.2, -0.03, 0.03); }
    kit.base = M4(a[0], a[1], Math.atan2(u[1], u[0])); kit.box('metal', '#9a2c26', 0.95, 2.05, 0.95, 1.0, -0.03, 0.03); kit.box('metal', '#b8b4aa', 1.47, 1.53, 0.5, 0.7, -0.06, 0.06); I0(); // cancelletto davanti al portoncino
    lineCol(a, b, 0.1, 1.2); lineCol(b, c, 0.1, 1.2);
    pavePoly([Fp(XC1, 0), Fp(-311.0, 0), Fp(-311.0, 2.95), Fp(XC1, 2.95)], 0.05, '#9a958c', 'matte'); }
  pavePoly([[-302.6, -99.05], [-309.0, -101.03], [-327.5, -106.4], [-326.7, -109.4], Fp(XE0), Fp(XC1), Fp(XC1, 3.0), Fp(-302.4, 3.0)], 0.04, '#8e8a82', 'matte');
  for (const [p, q] of [[Fp(-314.0, 0), Fp(-314.2, 5.9)], [Fp(-318.5, 0), Fp(-318.7, 5.6)], [Fp(-322.6, 2.4), Fp(-312.8, 2.4)]]) { const d = unit(p, q), n = [-d[1] * 0.02, d[0] * 0.02]; pavePoly([[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], 0.043, '#77736b', 'matte'); }
  for (let k = 0; k < 7; k++) { const c = Fp(-321 + r() * 12, 1 + r() * 4), s2 = 0.3 + r() * 0.6, P = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; P.push([c[0] + Math.cos(a) * s2 * (0.7 + r() * 0.5), c[1] + Math.sin(a) * s2 * (0.5 + r() * 0.5)]); } pavePoly(P, 0.045, r() < 0.5 ? '#7e7a72' : '#9a968e', 'matte'); }
  { const p = Fp(-315.6, 2.7), m = makeCarModel('#8fb0cc'), rot = Math.atan2(NO[0], -NO[1]); m.position.set(p[0], 0, -p[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(p[0], -p[1], 0.95, 2.1, rot), 1.4); }
  // lampione stradale sul marciapiede
  { const x = -312.4, y = -101.3, M = M4(x, y, Math.atan2(-0.2854, -0.9585)); kit.base = M; const p = new THREE.CylinderGeometry(0.07, 0.12, 9, 8); p.translate(0, 4.5, 0); kit.add('metal', p, '#9aa0a6');
    kit.box('metal', '#9aa0a6', -0.05, 0.05, 8.75, 8.85, 0, 1.6); kit.box('metal', '#7d838a', -0.22, 0.22, 8.65, 8.8, 1.3, 2.1); kit.box('glass', '#eef0e6', -0.18, 0.18, 8.62, 8.65, 1.35, 2.05); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 9); I0(); }

  // =========================================================== 7. cartelli di direzione davanti alla casa bianca
  { const p = Fp(-311.4, 3.35), M = M4(p[0], p[1], Math.atan2(NO[0], -NO[1])); kit.base = M; // locale: x verso ovest, z verso via Roma
    for (const x of [-0.45, 0.45]) { tubeL([x, 0, 0], [x, 3.25, 0], 0.04, '#8d9298'); kit.box('metal', '#6e7276', x - 0.05, x + 0.05, 3.25, 3.29, -0.05, 0.05); }
    const list = [tx.mun, tx.sta, tx.aut, tx.cit, tx.vic, tx.ind]; list.forEach((pl, i) => { const y = 3.05 - i * 0.29; aPlane(M, 0, y, 0.06, 1.35, 0.25, pl.f); aPlane(M, 0, y, 0.045, 1.35, 0.25, pl.b, Math.PI); kit.base = M; for (const x of [-0.45, 0.45]) kit.box('metal', '#6e7276', x - 0.05, x + 0.05, y - 0.06, y + 0.06, 0.0, 0.045); });
    tp(M, 0.0, 0.95 + 0.27, 0.06, 0.56, 0.49, tx.truck); kit.base = M; kit.box('metal', '#8e9296', -0.29, 0.29, 0.95, 1.47, 0.02, 0.05);
    col.addPolygon(boxPolyRot(p[0], -p[1], 0.6, 0.12, Math.atan2(NO[0], -NO[1])), 3); I0(); }
  // triangolo dei dossi sullo spigolo del palazzo arancione, rivolto a chi arriva da ovest
  { const x = -325.0, y = -105.45, M = M4(x, y, Math.atan2(-0.9585, 0.2854)); kit.base = M; tubeL([0, 0, 0], [0, 2.75, 0], 0.035, '#8d9298'); aPlane(M, 0, 2.4, 0.05, 0.7, 0.61, tx.tri); kit.base = M; kit.box('metal', '#8e9296', -0.3, 0.3, 2.12, 2.6, 0.0, 0.03); tp(M, 0, 1.86, 0.045, 0.6, 0.19, tx.cons); kit.base = M; kit.box('metal', '#8e9296', -0.3, 0.3, 1.76, 1.96, 0.0, 0.035); col.addPolygon(boxPolyRot(x, -y, 0.06, 0.06, 0), 3); I0(); }

  // =========================================================== 8. il canale
  const sheet = (mat, color, s0, s1, A, Bf, ref, uvs, step = 1) => { // telo fra due bordi lungo il canale: A(s), B(s) → [x, y, quota]
    const pos = [], uv = [], n = Math.max(1, Math.round((s1 - s0) / step)), v = (p) => [p[0], p[2], -p[1]];
    for (let i = 0; i < n; i++) { const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n, P = [v(A(a)), v(A(b)), v(Bf(b)), v(Bf(a))], U = [uvs(a, 0), uvs(b, 0), uvs(b, 1), uvs(a, 1)], N = ref(a);
      const e1 = P[1].map((c, k) => c - P[0][k]), e2 = P[2].map((c, k) => c - P[0][k]), d = (e1[1] * e2[2] - e1[2] * e2[1]) * N[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * N[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * N[2];
      for (const k of d >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...P[k]); uv.push(...U[k]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); I0(); kit.add(mat, g, color); };
  const P3 = (s, o, h) => { const p = at(s, o); return [p.x, p.y, h]; };
  const inward = (sd) => (s) => { const p = at(s); return [-p.ty * sd, 0, -p.tx * sd]; };
  const uvW = (h0, h1) => (s, k) => [s / 2.5, k ? (h1 - h0) / 2.5 : 0];
  for (const sd of [1, -1]) { // sd 1 = sponda ovest
    sheet('plaster', sd > 0 ? '#a29d90' : '#a8a396', 0, LEN, (s) => P3(s, sd * HW, BED), (s) => P3(s, sd * HW, TOPC), inward(sd), uvW(BED, TOPC));
    sheet('matte', '#4a5438', 0, LEN, (s) => P3(s, sd * (HW - 0.012), WATER - 0.25), (s) => P3(s, sd * (HW - 0.012), WATER + 0.22), inward(sd), uvW(0, 0.5)); // alghe sul pelo dell'acqua
    sheet('matte', '#7a7668', 0, LEN, (s) => P3(s, sd * (HW - 0.01), WATER + 0.22), (s) => P3(s, sd * (HW - 0.01), WATER + 0.6), inward(sd), uvW(0, 0.4)); // segno delle piene
    sheet('matte', '#b4afa2', 0, LEN, (s) => P3(s, sd * (HW - 0.04), TOPC), (s) => P3(s, sd * (HW + WT + 0.06), TOPC), () => [0, 1, 0], (s, k) => [s / 2, k * 0.2]); // coronamento
    sheet('matte', '#a8a396', 0, LEN, (s) => P3(s, sd * (HW + WT + 0.06), -0.05), (s) => P3(s, sd * (HW + WT + 0.06), TOPC), (s) => { const p = at(s); return [p.ty * sd, 0, p.tx * sd]; }, uvW(0, 0.15));
    sheet('matte', '#b8b2a4', 0, LEN, (s) => P3(s, sd * (HW - 0.04), TOPC - 0.12), (s) => P3(s, sd * (HW - 0.04), TOPC), inward(sd), uvW(0, 0.12));
  }
  sheet('matte', '#3e3a2c', 0, LEN, (s) => P3(s, HW, BED + 0.01), (s) => P3(s, -HW, BED + 0.01), () => [0, 1, 0], (s, k) => [s / 3, k]);
  for (let k = 0; k < 10; k++) { const s = 1 + r() * (LEN - 2), sd = r() < 0.5 ? 1 : -1, p = at(s, sd * (HW - 0.3 - r() * 0.4)); I0(); const g = new THREE.IcosahedronGeometry(0.18 + r() * 0.2, 0); g.scale(1.4, 0.5, 1); g.translate(p.x, BED + 0.08, -p.y); kit.add('matte', g, r() < 0.5 ? '#5a5444' : '#6a6656'); } // sassi sul fondo
  // testate: tombino sotto via Roma (bocca rettangolare) e tubo sotto il rilevato della ferrovia
  for (const [s, f] of [[0, Math.PI], [LEN, 0]]) { const p = at(s); kit.base = M4(p.x, p.y, Math.atan2(p.ty, p.tx) - Math.PI / 2 + f); const w = HW + WT + 0.1;
    kit.box('plaster', '#9e998c', -w, w, BED, s ? 0.55 : TOPC, -0.35, 0); kit.box('matte', '#b4afa2', -w, w, s ? 0.55 : TOPC, (s ? 0.55 : TOPC) + 0.06, -0.4, 0.04);
    if (!s) { kit.box('matte', '#0c0e0d', -1.25, 1.25, BED, -0.42, 0, 0.02); kit.box('plaster', '#8e8a7e', -1.4, 1.4, -0.42, -0.3, 0, 0.12); }
    else { kit.disk('matte', '#0c0e0d', 0, -1.0, 0.85, 0, 0.02, 20); kit.arc('plaster', '#8e8a7e', 0, -1.0, 0.9, 0.08, 0.02, Math.PI * 2, 4, 24); kit.box('plaster', '#9e998c', -w - 1.5, w + 1.5, -0.05, 0.55, -0.7, -0.35); }
    kit.box('matte', '#4a5438', -HW, HW, WATER - 0.2, WATER + 0.15, 0.001, 0.012); I0(); }
  { const a = at(LEN, HW + WT + 0.4), b = at(LEN, -HW - WT - 0.4); lineCol([a.x, a.y], [b.x, b.y], 0.2, 1.1); }
  // scarico tondo sul muro est, con la colatura
  { const s = 7.5, p = at(s, -HW), M = M4(p.x, p.y, Math.atan2(p.ty, p.tx)); kit.base = M; kit.disk('metal', '#5a5c58', 0, -0.55, 0.16, 0, 0.12, 14); kit.disk('matte', '#121412', 0, -0.55, 0.12, 0.1, 0.125, 14); kit.box('matte', '#5a5a4a', -0.1, 0.1, WATER, -0.7, 0.002, 0.01); I0(); }
  // acqua
  { const pos = [], uv = [], poly = [], pl = [], pts = [];
    for (let i = 0, n = Math.ceil(LEN / 1.5); i <= n; i++) { const s = (LEN * i) / n, a = at(s, HW), b = at(s, -HW); pl.push([a, b]); poly.push([a.x, -a.y]); pts.push(a.x, -a.y);
      if (i) { const [c, d] = pl[i - 1]; for (const q of [c, b, a, c, d, b]) { pos.push(q.x, WATER, -q.y); uv.push(q.x / 8, q.y / 8); } } }
    for (const [, b] of [...pl].reverse()) poly.push([b.x, -b.y]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const P = g.attributes.position, V = g.attributes.uv; for (let i = 0; i < P.count; i += 3) for (const [A, k] of [[P, 3], [V, 2]]) for (let c = 0; c < k; c++) { const t = A.array[(i + 1) * k + c]; A.array[(i + 1) * k + c] = A.array[(i + 2) * k + c]; A.array[(i + 2) * k + c] = t; } g.computeVertexNormals(); }
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#40523f', roughness: 0.1, metalness: 0.5 })));
    const g2 = g.clone(), q = g2.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0);
    const wm = (world.waterCanale = makeWater(g2)), mt = wm.material; wm.unfreezeWorldMatrix(); wm.position.y = WATER + 0.02; wm.computeWorldMatrix(true); wm.freezeWorldMatrix();
    mt.waterColor.set(0.14, 0.19, 0.13); mt.colorBlendFactor = 0.42; mt.waterColor2.set(0.12, 0.17, 0.12); mt.colorBlendFactor2 = 0.2; mt.bumpHeight = 0.06; mt.windForce = 1.6; mt.backFaceCulling = false;
    world.waters.push([wm, pts, 75]);
    const fb = [[-0.95, 3], [0.95, 3], [0.95, -3], [-0.95, -3]].map(([z, o]) => { const p = at(S_FB + z, o); return [p.x, -p.y]; });
    poly.y = WATER; poly.holes = [fb]; poly.quiet = true; world.riverPolys.push(poly); }
  // passerella ad arco in cemento con la ringhiera marrone
  { const p = at(S_FB), M = M4(p.x, p.y, Math.atan2(p.ty, p.tx) - Math.PI / 2); kit.base = M; const w = HW + WT + 0.9, Wd = 0.85; // locale: x attraverso il canale (verso est), z lungo il canale
    const sh = [[-w, TOPC + 0.2], [w, TOPC + 0.2], [w, -0.02], [HW + 0.1, -0.02], [HW, -0.5]]; for (let i = 1; i < 12; i++) { const t = -1 + (2 * i) / 12; sh.push([-t * HW, -0.5 + 0.34 * Math.cos((t * Math.PI) / 2)]); } sh.push([-HW, -0.5], [-HW - 0.1, -0.02], [-w, -0.02]);
    kit.prism('plaster', '#b6b0a2', sh, -Wd, Wd); kit.box('matte', '#a49e90', -w, w, TOPC + 0.2, TOPC + 0.24, -Wd, Wd);
    for (const z of [-Wd + 0.06, Wd - 0.06]) { for (const x of [-w + 0.1, -HW / 2 - 0.4, 0, HW / 2 + 0.4, w - 0.1]) tubeL([x, TOPC + 0.24, z], [x, TOPC + 1.24, z], 0.028, '#5e4636'); tubeL([-w + 0.1, TOPC + 1.24, z], [w - 0.1, TOPC + 1.24, z], 0.035, '#5e4636'); tubeL([-w + 0.1, TOPC + 0.7, z], [w - 0.1, TOPC + 0.7, z], 0.022, '#5e4636'); }
    for (const z of [-Wd + 0.06, Wd - 0.06]) { const A = [p.x + p.ty * w + p.tx * z, p.y - p.tx * w + p.ty * z], B2 = [p.x - p.ty * w + p.tx * z, p.y + p.tx * w + p.ty * z]; lineCol(A, B2, 0.08, 1.3); }
    I0(); }
  // ringhiere zincate lungo le sponde (aperte davanti alla passerella), con le collisioni
  const bankRail = (sd, s0, s1, c = '#9aa3a8') => { const o = sd * (HW + 0.12), n = Math.max(1, Math.round((s1 - s0) / 2));
    for (let i = 0; i <= n; i++) { const s = s0 + ((s1 - s0) * i) / n, p = at(s, o); I0(); tubeL([p.x, TOPC, -p.y], [p.x, TOPC + 1.05, -p.y], 0.03, c); if (i) { const q = at(s0 + ((s1 - s0) * (i - 1)) / n, o); for (const y of [1.05, 0.55]) tubeL([q.x, TOPC + y, -q.y], [p.x, TOPC + y, -p.y], 0.025, c); lineCol([q.x, q.y], [p.x, p.y], 0.12, 1.15); } } };
  bankRail(1, 0.1, S_FB - 1.0); bankRail(1, S_FB + 1.0, LEN - 0.4); bankRail(-1, 0.1, S_FB - 1.0); bankRail(-1, S_FB + 1.0, LEN - 0.4);
  // ponte stradale: ringhiera zincata sul ciglio del marciapiede, dal palazzo arancione al pilastrino di cemento oltre il canale
  { const u = [-0.9585, -0.2854], e0 = [-325.6, -105.85], L = 8.3, rot = Math.atan2(u[1], u[0]), M = M4(e0[0], e0[1], rot); kit.base = M; // locale: x verso ovest lungo via Roma, z verso nord
    kit.box('matte', '#b4afa2', -0.1, L + 0.1, 0, 0.2, -0.12, 0.12);
    for (let x = 0; x <= L + 0.01; x += L / 4) kit.box('metal', '#9aa3a8', x - 0.035, x + 0.035, 0.2, 1.15, -0.035, 0.035);
    for (const y of [1.1, 0.65]) tubeL([0, y, 0], [L, y, 0], 0.03, '#9aa3a8'); kit.box('metal', '#9aa3a8', 0, L, 0.2, 0.24, -0.015, 0.015);
    kit.box('plaster', '#c4beb0', L, L + 0.45, 0, 1.2, -0.22, 0.22); kit.box('matte', '#d0cabc', L - 0.04, L + 0.49, 1.2, 1.28, -0.26, 0.26);
    aPlane(M, L * 0.55, 0.9, 0.05, 0.3, 0.3, tx.disc); lineCol(e0, [e0[0] + u[0] * (L + 0.45), e0[1] + u[1] * (L + 0.45)], 0.12, 1.2); I0(); }
  // sponda ovest: il giardino a terrazze del vicino, con la scaletta, la ringhiera bianca e le palme
  { const s0 = 9.5, s1 = 16.0, o0 = HW + WT + 1.6, o1 = o0 + 4.6, hT = 0.75, Q = (s, o) => { const p = at(s, o); return [p.x, p.y]; };
    const poly = [Q(s0, o0), Q(s1, o0), Q(s1, o1), Q(s0, o1)]; I0(); kit.base = new THREE.Matrix4().makeRotationX(-Math.PI / 2); kit.prism('plaster', '#b4ae9e', poly, 0, hT); I0();
    pavePoly(poly, hT + 0.02, '#56703a', 'matte'); col.addPolygon(poly.map(([x, y]) => [x, -y]), hT + 0.1);
    for (let k = 0; k < 4; k++) { const sA = s0 - 0.2 - (k + 1) * 0.34; const pg = [Q(sA, o0 + 0.6), Q(sA + 0.34, o0 + 0.6), Q(sA + 0.34, o0 + 1.9), Q(sA, o0 + 1.9)]; kit.base = new THREE.Matrix4().makeRotationX(-Math.PI / 2); kit.prism('matte', '#c4beb0', pg, 0, hT - (k + 1) * (hT / 5)); I0(); } // gradini verso il canale
    for (const [a2, b2] of [[Q(s0, o0), Q(s1, o0)], [Q(s1, o0), Q(s1, o1)]]) { const n = Math.max(1, Math.round(dist(a2, b2) / 1.4)); for (let i = 0; i <= n; i++) { const t = i / n, x = a2[0] + (b2[0] - a2[0]) * t, y = a2[1] + (b2[1] - a2[1]) * t; tubeL([x, hT, -y], [x, hT + 1.0, -y], 0.025, '#ecece8'); } tubeL([a2[0], hT + 1.0, -a2[1]], [b2[0], hT + 1.0, -b2[1]], 0.028, '#ecece8'); tubeL([a2[0], hT + 0.5, -a2[1]], [b2[0], hT + 0.5, -b2[1]], 0.02, '#ecece8'); }
    for (const [s, o, h] of [[13.5, o0 + 3.2, 4.8], [10.6, o1 - 0.8, 3.6]]) { const p = at(s, o); addTree('palm', p.x, -p.y, h + 1.8, { tint: leafTint('#5d7d35', 0.66), y: hT }); }
    for (let s = s0 + 0.5; s < s1; s += 1.1) { const p = at(s, o1 - 0.4); addTree('bush', p.x, -p.y, 1.0, { w: 1.1, tint: leafTint('#3e6a30', 0.66), y: hT }); }
    for (const [s, o] of [[4, HW + WT + 1.2], [6, HW + WT + 2.5], [21, HW + WT + 1.0], [25, HW + WT + 2.0], [24, -HW - WT - 0.9]]) { const p = at(s, o); addTree('bush', p.x, -p.y, 0.8 + r() * 0.5, { w: 1.2, tint: leafTint('#4e7a34', 0.66) }); } }
  // sponda est: prato fra il palazzo arancione e il canale, oltre l'androne
  { const q = (s2) => { const p = at(s2, -HW - WT - 0.05); return [p.x, p.y]; }; pavePoly([[-326.7, -109.4], Fp(XE0), Fp(XE0, -5), q(5.5)], 0.04, '#8e8a82', 'matte'); pavePoly([q(5.5), q(LEN - 1), Fp(XE0, -16), Fp(XE0, -5)], 0.03, '#5c6e40', 'matte'); }

  I0();
}
