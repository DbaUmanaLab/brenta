// Via Barina, tratto centrale (x 95-210): la schiera sul lato sud e le recinzioni dei giardini sul lato nord
// (rilievo Street View aprile 2025, punti l00-l14).
//  Lato sud, da ovest:
//  - B1  sottoportico (3,4 m) verso la corte dietro; sopra i piani grigi della palazzina B2
//  - B2  palazzina grigia a tre piani: vetrina con la tenda grigia e la porta beige a quattro vetri col citofono, primo
//        piano col balcone lungo a sbarre nere coi pannelli bianchi, finestroni con l'inferriata a maglia, condizionatori;
//        losanghe arancio dipinte sul grigio; secondo piano col balcone lungo e gli avvolgibili; davanti i cubetti di porfido
//  - B3  sottoportico alto verso la corte (il portone scorrevole grigio dentro), sopra due finestre ad arco
//  - B4  casa color crema a tre piani: a ovest le finestre ad arco con gli scuri marroni, la porta ad arco; a est
//        portafinestra con gli scuri, portoncino a doghe, finestra con l'inferriata bianca a rombi, balcone in muratura
//        col condizionatore; lesena grigia decorata sull'angolo est, zoccolo di granito
//  - B5  palazzina rosa a quattro piani: due serrande grigie, zoccolo di pietra bianca, balconi a gradoni con la
//        ringhiera nera lavorata, finestre con le inferriate
//  - stradina in ghiaia verso le case dietro
//  - B6  schiera arancio a due piani: due porte ad arco con la cornice bianca a tenda, finestre con le cornici bianche,
//        lesene, tre comignoli grossi, gronda verde scuro (la scritta dipinta sul fianco ovest non si riproduce)
//  - B7  ripostiglio basso dietro B6
//  - B8  casa vecchia color crema scrostata: scuri marroni, porta in legno, finestrella quadrata, marcapiano, comignolo
//  - B9  casa crema rifatta: porta con la pensilina, quattro finestre col telaio marrone, canna fumaria d'acciaio
//  - B10 casa alta a quattro piani: piano terra grigio con le porte verdi, fascia bianca, sopra crema con gli scuri verdi,
//        travetti di gronda a vista; davanti il parcheggio con le strisce
//  - B11 casa rossa a due piani con la fascia bianca e le finestrelle del sottotetto, portico d'ingresso bianco; davanti il
//        giardinetto col muretto, la cancellata e i pilastri crema
//  - B12 casa vecchia a capanna arretrata, palma; davanti il giardino col prato, il tiglio, l'ulivo, la cancellata sul
//        muretto, i pilastri coi vasi e il cancello doppio del passo carraio
//  Lato nord: rete a rombi, cancello scorrevole e passo carraio in ghiaia, cancelletto pedonale lavorato tra due pilastri,
//  cancellata grigia a sbarre con la vite americana e la siepe, la grande magnolia, lo specchio sul palo; muretti di
//  cemento con i tratti di ringhiera a due tubi, siepe dietro, fotinie e pali; il passo carraio asfaltato del complesso
//  coi pini a ombrello; il pilastro coi due lampeggianti e le cassette, il muretto con la cancellata nera, il faggio rosso.
// Scritte generiche, nessun marchio, nessun nome di famiglia.
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { I, geo, shade, extrude, roof, chimney, antenna, pier, hedgeLine, pipe, ac, surface, rail, balcony, garage, door, lampW } from './casekit.js';
import { frame, fac, span, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, rw, wd, plain, satDish, recollide, archRing, corbels } from './dantesud.js';

export const BC = { B1: 367672836, B2: 367673740, B3: 367673388, B4: 367675393, B5: 367675295, B6: 367674586, B7: 367671351, B8: 367669824, B9: 367669871, B10: 367675168, B11: 367669872, B12: 367675588 };
const HGT = { B1: 9.9, B2: 9.9, B3: 9.4, B4: 9.4, B5: 12.0, B6: 7.4, B7: 3.0, B8: 6.9, B9: 7.4, B10: 12.4, B11: 8.6, B12: 7.2 };
for (const [k, id] of Object.entries(BC)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- via Barina (asse del gioco = linea OSM, cigli a 3.6 m)
const RDP = [[48.6, -526.5], [58.1, -527.8], [67.8, -528.4], [87.4, -528.1], [105.9, -527.0], [124.0, -524.0], [147.9, -519.4], [177.5, -512.8], [214.3, -505.6], [262.6, -499.3]], W2 = 3.6;
const axisY = (x) => { for (let k = 0; k < RDP.length - 1; k++) { const [a, b] = [RDP[k], RDP[k + 1]]; if (x <= b[0] || k === RDP.length - 2) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return RDP[0][1]; };
const roadN = (x) => axisY(x) + W2, roadS = (x) => axisY(x) - W2;
const kerbN = (x, off = 0) => [x, roadN(x) + off]; // punto sul ciglio nord, spostato verso nord di off
// v del ciglio sud lungo u = cost. della terna F (le case stanno a v < 0)
const vS = (F, u) => { let v = 0; for (let k = 0; k < 6; k++) { const [x, y] = F.p(u, v); v += (roadS(x) - y) / Math.cos(F.ang); } return v; };
// casa della schiera: terna dallo spigolo nord-ovest OSM; la facciata arretra quanto serve a lasciare la striscia davanti
const lot = (A, ang, L, D, strip, keepDepth = false) => {
  const F = frame(A, ang), sb = Math.max(0, strip - Math.min(vS(F, 0), vS(F, L)));
  return { F, L, sb, R: F.R(0, L, -D - (keepDepth ? sb : 0), -sb) };
};

// ---------------------------------------------------------------- colori
const BRN = '#6b4630', DKB = '#4a3222', WHT = '#f2f0ea', GRN = '#2e4a3a', BLK = '#262624';

// ---------------------------------------------------------------- texture
function textures(canvasTex) {
  const r = mulberry(8123);
  const text = (g, t, x, y, font, col) => { g.fillStyle = col; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const glassBg = (g, w, h, c0, c1) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, c0); bg.addColorStop(1, c1); g.fillStyle = bg; g.fillRect(0, 0, w, h); };
  const sheen = (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.05, h); g.lineTo(-w * 0.15, h); g.fill(); };
  // intonaco a grana con le macchie leggere (un colore per casa)
  const grain = (base, seed) => canvasTex(256, 256, (g, w, h) => {
    const rr = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { const a = rr() * 0.07; g.fillStyle = rr() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(rr() * w, rr() * h, 2 + rr() * 3, 2 + rr() * 3); }
    for (let k = 0; k < 6; k++) { const x = rr() * w, y = rr() * h, rad = 20 + rr() * 50, gr = g.createRadialGradient(x, y, 2, x, y, rad); gr.addColorStop(0, 'rgba(90,80,60,0.07)'); gr.addColorStop(1, 'rgba(90,80,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  });
  // intonaco vecchio scrostato (B8): crema sporco, chiazze grigio-verdi di muffa, colature sotto la gronda, mattoni a vista
  const mould = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#d4ccb4'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 60; k++) { const x = r() * w, y = r() * h, rad = 10 + r() * 45, gr = g.createRadialGradient(x, y, 1, x, y, rad), c = r() < 0.6 ? '110,112,90' : '150,140,110';
      gr.addColorStop(0, `rgba(${c},0.35)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (let x = 0; x < w; x += 3 + r() * 9) { const l = 10 + r() * 70; g.fillStyle = `rgba(70,70,55,${0.08 + r() * 0.15})`; g.fillRect(x, 0, 1.5 + r() * 2, l); }
    for (let k = 0; k < 7; k++) { const x = r() * (w - 60), y = 40 + r() * (h - 80), pw = 20 + r() * 40, ph = 12 + r() * 22;
      g.fillStyle = '#b8a890'; g.fillRect(x, y, pw, ph); for (let yy = y + 2; yy < y + ph - 3; yy += 6) for (let xx = x + ((yy / 6) % 2) * 6; xx < x + pw - 8; xx += 13) { g.fillStyle = `rgb(${150 + r() * 30},${80 + r() * 20},${60 + r() * 15})`; g.fillRect(xx, yy, 11, 4); } }
    g.fillStyle = 'rgba(60,62,50,0.25)'; g.fillRect(0, h - 26, w, 26); // umidità di risalita
  });
  // lesena grigia decorata con gli ornati bianchi (angolo est di B4)
  const pilaster = canvasTex(64, 512, (g, w, h) => {
    g.fillStyle = '#a4a6a6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#eeeeea'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    for (let y = 40; y < h - 30; y += 70) { g.beginPath(); g.arc(w / 2, y, 12, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2, y + 12); g.bezierCurveTo(w / 2 - 18, y + 30, w / 2 + 18, y + 45, w / 2, y + 58); g.stroke(); g.fillStyle = '#eeeeea'; g.beginPath(); g.arc(w / 2, y, 4, 0, 7); g.fill(); }
  });
  // zoccolo di granito grigio puntinato
  const granite = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#8e9090'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { const v = Math.floor(60 + r() * 150); g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); } for (let x = 0; x < w; x += 64) { g.fillStyle = '#6e7070'; g.fillRect(x, 0, 1, h); } });
  // zoccolo di pietra bianca (B5): lastre con le venature
  const whiteStone = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e2ded4'; g.fillRect(0, 0, w, h); for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(150,140,120,${0.1 + r() * 0.2})`; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 20 - 10, w * 0.6, y + r() * 20 - 10, w, y + r() * 10 - 5); g.stroke(); } for (let x = 0; x < w; x += 85) { g.fillStyle = '#b8b2a6'; g.fillRect(x, 0, 2, h); } });
  // vetrina della palazzina grigia (tende e tessuti): rotoli di stoffa, manichino da finestra, poltroncine bianche
  const shopIn = canvasTex(512, 256, (g, w, h) => {
    glassBg(g, w, h, '#8a8c8a', '#3a3c3c');
    for (let k = 0; k < 10; k++) { g.fillStyle = ['#e8e2d4', '#c8b89a', '#9aa8b8', '#f4f0e8', '#b89a7a'][k % 5]; g.fillRect(20 + k * 48, 30, 30, 150 + r() * 40); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(20 + k * 48, 30, 6, 160); }
    g.fillStyle = '#f4f4f0'; for (const x of [120, 330]) { g.fillRect(x, 190, 70, 40); g.fillRect(x, 160, 12, 70); g.fillRect(x + 58, 160, 12, 70); }
    g.fillStyle = '#e8e4da'; g.fillRect(0, h - 22, w, 22); sheen(g, w, h);
  });
  // porfido a cubetti grigio-rossi ad archi (marciapiede davanti alla vetrina)
  const porfido = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a5452'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h + 20; y += 15) for (let x = -10; x < w + 10; x += 15) { const v = 100 + Math.floor(r() * 60), o = Math.sin(x / 40) * 6; g.fillStyle = `rgb(${v + 10},${v - 8},${v - 14})`; g.fillRect(x + 1, y + o + 1, 13, 13); }
  });
  // muretto di cemento sporco: colature scure e gialle
  const cwall = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#c2beb4'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2 + r() * 6) { const l = 20 + r() * 100, a = 0.05 + r() * 0.16; g.fillStyle = r() < 0.7 ? `rgba(60,60,55,${a})` : `rgba(170,140,60,${a})`; g.fillRect(x, 8, 1.5 + r() * 3, l); }
    for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(80,80,75,0.35)'; g.fillRect(x, 0, 2, h); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w, 8); g.fillStyle = 'rgba(70,90,40,0.25)'; g.fillRect(0, h - 14, w, 14);
  });
  // tendine a vetro (finestre con le tende chiare)
  const curtain = canvasTex(128, 128, (g, w, h) => { glassBg(g, w, h, '#4a5054', '#2a2e30'); g.fillStyle = 'rgba(240,236,226,0.85)'; for (let x = 4; x < w; x += 10) g.fillRect(x, 0, 7, h * (0.75 + r() * 0.2)); sheen(g, w, h); });
  // cassetta della posta e campanelli
  const intercom = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#c8cacc'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2c2e'; g.fillRect(14, 10, 36, 26); for (let k = 0; k < 5; k++) { g.fillStyle = '#f4f4f0'; g.fillRect(10, 46 + k * 15, 32, 10); g.fillStyle = '#3a3c3e'; g.beginPath(); g.arc(50, 51 + k * 15, 4, 0, 7); g.fill(); } });
  // vasi delle piante e vaso di fiori
  const parkSign = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a5aa8'; g.fillRect(6, 6, w - 12, h - 12); text(g, 'P', 64, 58, 'bold 72px Arial', '#ffffff'); text(g, 'PRIVATO', 64, 108, 'bold 16px Arial', '#ffffff'); });
  return { orange: grain('#e3984e', 11), pink: grain('#e8b4a0', 12), red: grain('#c4513f', 13), cream: grain('#e6dcc4', 14), creamB9: grain('#e9e2cf', 15), grey: grain('#a3a5a6', 16), beige: grain('#ddd5c2', 17),
    mould, pilaster, granite, whiteStone, shopIn, porfido, cwall, curtain, intercom, parkSign };
}

// ---------------------------------------------------------------- aiuti di facciata (x lungo il muro, y su, z fuori)
export function clad(tp, M, x0, x1, y0, y1, map, tw = 4, th = 3, z = 0.012) {
  for (let x = x0; x < x1 - 0.01; x += tw) for (let y = y0; y < y1 - 0.01; y += th) { const w = Math.min(tw, x1 - x), h = Math.min(th, y1 - y); tp(M, x + w / 2, y + h / 2, z, w, h, map); }
}
// rivestimento a texture che lascia scoperte le aperture incassate: holes = [[x0, x1, y0, y1]] (celle fuse per righe)
export function cladH(tp, M, x0, x1, y0, y1, map, holes, z = 0.012, tw = 4, th = 3) {
  const H = holes.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]).filter((h) => h[1] > x0 && h[0] < x1 && h[3] > y0 && h[2] < y1);
  const xs = [...new Set([x0, x1, ...H.flatMap((h) => [h[0], h[1]]).map((v) => Math.min(x1, Math.max(x0, v)))])].sort((a, b) => a - b);
  const ys = [...new Set([y0, y1, ...H.flatMap((h) => [h[2], h[3]]).map((v) => Math.min(y1, Math.max(y0, v)))])].sort((a, b) => a - b);
  for (let j = 0; j < ys.length - 1; j++) {
    const ya = ys[j], yb = ys[j + 1], ym = (ya + yb) / 2; if (yb - ya < 0.01) continue;
    let run = null;
    const flush = (xe) => { if (run !== null && xe - run > 0.01) clad(tp, M, run, xe, ya, yb, map, tw, th, z); run = null; };
    for (let i = 0; i < xs.length - 1; i++) { const xm = (xs[i] + xs[i + 1]) / 2, inH = H.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3]);
      if (inH) flush(xs[i]); else if (run === null) run = xs[i]; }
    flush(x1);
  }
}
// aperture che registrano il proprio vano (per cladH)
export function opn(kit, hs) {
  const h = (x, y, w, hh) => hs.push([x - w / 2, x + w / 2, y, y + hh]);
  return {
    hole: h,
    wd: (x, y, w, hh, c, cl, o = {}) => { wd(kit, x, y, w, hh, c, cl, o); h(x, y, w, hh); },
    rw: (x, y, w, hh, c, cl, o = {}) => { rw(kit, x, y, w, hh, c, cl, o); h(x, y, w, hh); },
    plain: (x, y, w, hh, o = {}) => { plain(kit, x, y, w, hh, o); h(x, y, w, hh); },
    archWin: (x, y, w, hh, c, cl, o = {}) => { archWin(kit, x, y, w, hh, c, cl, o); h(x, y, w, hh); },
    archDoor: (x, w, hh, c, o = {}) => { archDoor(kit, x, w, hh, c, o); h(x, 0, w, hh); },
  };
}
// mezzo disco nel piano della facciata (parte alta), centro (x, y)
export const halfDisc = (kit, mat, col, x, y, r, z) => geo(kit, mat, new THREE.CircleGeometry(r, 16, 0, Math.PI), col, x, y, z);
// finestra ad arco con gli scuri in legno (chiusi: tutto il vano coperto; aperti: ante contro il muro, vetro con l'arco)
function archWin(kit, x, y, w, h, col, closed, o = {}) {
  const r = w / 2, yr = y + h - r;
  kit.box('dark', '#1d2226', x - r, x + r, y, yr, -0.03, -0.01); halfDisc(kit, 'dark', '#1d2226', x, yr, r, -0.01);
  if (o.sill !== false) kit.box('matte', o.sillCol ?? '#e2ded4', x - r - 0.08, x + r + 0.08, y - 0.07, y - 0.01, -0.02, 0.07);
  if (closed) {
    kit.box('matte', col, x - r + 0.02, x + r - 0.02, y + 0.02, yr, 0.0, 0.04); halfDisc(kit, 'matte', col, x, yr, r - 0.02, 0.041);
    for (let yy = y + 0.1; yy < yr; yy += 0.08) kit.box('matte', shade(col, 0.78), x - r + 0.06, x + r - 0.06, yy - 0.012, yy, 0.04, 0.05);
    kit.box('matte', shade(col, 0.7), x - 0.015, x + 0.015, y + 0.02, yr + r - 0.04, 0.04, 0.055);
  } else {
    kit.box('glass', '#2e3a44', x - r + 0.05, x + r - 0.05, y + 0.05, yr, -0.01, 0.0); halfDisc(kit, 'glass', '#2e3a44', x, yr, r - 0.05, 0.001);
    kit.box('matte', WHT, x - 0.03, x + 0.03, y, yr + r - 0.05, 0, 0.03);
    for (const sx of [-1, 1]) { const a = x + sx * (r + 0.02), b = x + sx * (2 * r + 0.02), [l, q] = a < b ? [a, b] : [b, a];
      kit.box('matte', col, l, q, y, yr + r * 0.6, 0.02, 0.06); for (let yy = y + 0.1; yy < yr + r * 0.6 - 0.05; yy += 0.08) kit.box('matte', shade(col, 0.78), l + 0.04, q - 0.04, yy - 0.012, yy, 0.06, 0.07); }
  }
}
// porta ad arco (anta in legno a specchiature, lunetta vetrata)
function archDoor(kit, x, w, h, col, o = {}) {
  const r = w / 2, yr = h - r;
  kit.box('dark', '#141210', x - r, x + r, 0, yr, -0.06, -0.04); halfDisc(kit, 'dark', '#141210', x, yr, r, -0.04);
  kit.box('matte', col, x - r + 0.06, x + r - 0.06, 0.02, yr - 0.1, -0.04, -0.01);
  for (const yy of [0.2, (yr - 0.1) / 2 + 0.05]) kit.box('matte', shade(col, 0.85), x - r + 0.16, x + r - 0.16, yy, yy + (yr - 0.1) / 2 - 0.25, -0.01, 0.0);
  if (o.glazed) kit.box('glass', '#2e3a42', x - r + 0.18, x + r - 0.18, yr * 0.45, yr - 0.25, 0.0, 0.005);
  halfDisc(kit, 'glass', '#3a4650', x, yr - 0.08, r - 0.08, -0.02); kit.box('matte', col, x - r + 0.06, x + r - 0.06, yr - 0.12, yr - 0.04, -0.04, 0.0);
  kit.box('metal', '#c9a85a', x + r - 0.22, x + r - 0.17, 1.0, 1.12, 0.0, 0.05);
  kit.box('matte', o.step ?? '#cfcac0', x - r - 0.12, x + r + 0.12, -0.02, 0.06, -0.04, 0.3);
}
// losanga dipinta (parallelogramma inclinato) sul muro
function lozenge(kit, x, y, w, h, rot, col) { const g = new THREE.BoxGeometry(w, h, 0.01); g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.35, 0, 0, 0)); g.rotateZ(rot); geo(kit, 'matte', g, col, x, y, 0.016); }
// condizionatore su staffe a muro
export function acWall(kit, x, y) { kit.box('matte', '#f0f0ec', x - 0.42, x + 0.42, y, y + 0.58, 0.05, 0.36); kit.box('dark', '#3a3c3e', x - 0.3, x + 0.08, y + 0.08, y + 0.5, 0.36, 0.365); for (const sx of [-1, 1]) kit.box('metal', '#9aa0a4', x + sx * 0.3 - 0.02, x + sx * 0.3 + 0.02, y - 0.06, y, 0, 0.4); }
// cassetta della posta a muro
export function mailbox(kit, x, y, col = '#5a5c5e') { kit.box('metal', col, x - 0.17, x + 0.17, y, y + 0.36, 0, 0.12); kit.box('dark', '#1e1e1e', x - 0.12, x + 0.12, y + 0.26, y + 0.29, 0.12, 0.125); }
// lampada a muro a lanterna
export function lantern(kit, x, y) { kit.box('metal', '#2a2a28', x - 0.02, x + 0.02, y, y + 0.06, 0, 0.18); kit.box('metal', '#2a2a28', x - 0.09, x + 0.09, y - 0.25, y - 0.22, 0.1, 0.28); kit.box('glass', '#f4e8c0', x - 0.07, x + 0.07, y - 0.22, y, 0.12, 0.26); kit.box('metal', '#2a2a28', x - 0.1, x + 0.1, y, y + 0.04, 0.09, 0.29); }

// ======================================================================== costruzione
export function buildBarinaCentro({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(8141);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tx = textures(canvasTex);
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = Bm.get(BC[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const ground = (F) => F.M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  const segM = (A, B) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); return { a, L: Math.hypot(B[0] - A[0], B[1] - A[1]), M: new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]) }; };
  const segCol = (A, B, hw, h) => { const { a, L } = segM(A, B); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, hw, a), h); };
  // striscia davanti alla facciata, fino al ciglio sud (dalla terna della casa)
  const strip = (F, u0, u1, sb, kind, y = 0.065) => surface(o, [F.p(u0, -sb), F.p(u1, -sb), F.p(u1, vS(F, u1)), F.p(u0, vS(F, u0))], kind, y);

  // ==================================================== B1 + B2: palazzina grigia col sottoportico a ovest
  {
    const { F, L, sb, R } = lot([95.2, -532.3], 0.229, 12.3, 10.2, 1.5);
    const PW = 3.5, GH = 3.3, FL = 3.0, H = HGT.B2, GREY = '#a3a5a6';
    const RP = F.R(0, PW, -10.2, -sb), RS = F.R(PW, L, -10.2, -sb);
    extrude(kit, RS, 0, H, 'plaster', GREY);
    extrude(kit, RP, GH, H, 'plaster', GREY); // sopra il sottoportico
    extrude(kit, F.R(0, 0.3, -10.2, -sb), 0, GH, 'plaster', GREY); // spalla ovest (contro la casa arancio)
    { kit.base = F.M; kit.box('matte', '#d8d6d0', 0.3, PW, GH - 0.03, GH, sb, 10.2); kit.box('matte', '#c8c4bc', 0.3, PW, 0, 0.04, sb, 10.2); I(kit); } // soffitto e pavimento del passaggio
    tp(ground(F), PW / 2 + 0.15, -sb - 5, 0.05, PW - 0.3, 10, tx.porfido);
    const rf = roof(kit, R, H + 0.2 + 0.6 * 0.26, { ob: obF(F, 0, L, -10.2, -sb), eave: 0.6, pitch: 0.26, col: '#8f5a46', fascia: '#6a6c6c', soffit: '#d8d8d4', gutter: '#6a6e70', wall: GREY });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#c8c6c0', ...span(t, PW, Lf), 0, 0.3, 0, 0.04); // zoccolo
      // sottoportico: architrave e spalle
      kit.box('matte', '#bcbab4', ...span(t, 0, PW), GH - 0.2, GH, 0, 0.03);
      // portoncino beige a quattro vetri col citofono
      { const x = t(PW + 0.65); kit.box('dark', '#1c1c1c', x - 0.5, x + 0.5, 0.05, 2.5, -0.02, 0.0); kit.box('matte', '#d8c8a8', x - 0.45, x + 0.45, 0.05, 2.45, 0.0, 0.04);
        for (const [yy, xx] of [[0.9, -0.17], [0.9, 0.17], [1.6, -0.17], [1.6, 0.17]]) kit.box('glass', '#3a4650', x + xx - 0.13, x + xx + 0.13, yy, yy + 0.55, 0.04, 0.045);
        kit.box('matte', '#d8c8a8', x - 0.48, x + 0.48, 2.5, 3.1, 0, 0.03); kit.box('glass', '#3a4650', x - 0.42, x + 0.42, 2.55, 3.05, 0.03, 0.035);
        tp(M, x + 0.65, 1.35, 0.02, 0.16, 0.32, tx.intercom); kit.box('metal', '#c9cccf', x + 0.3, x + 0.34, 1.0, 1.2, 0.04, 0.09); }
      // vetrina in alluminio e tenda grigia a sbalzo
      { const [a, b] = span(t, PW + 1.45, Lf - 0.25); kit.box('dark', '#1e1e1c', a, b, 0.3, 2.75, -0.02, 0.0); tp(M, (a + b) / 2, 1.5, 0.015, b - a - 0.1, 2.3, tx.shopIn);
        for (let k = 0; k <= 3; k++) { const x = a + (b - a) * k / 3; kit.box('metal', '#9a9c9e', x - 0.04, x + 0.04, 0.3, 2.75, 0.0, 0.05); }
        kit.box('metal', '#9a9c9e', a, b, 0.3, 0.38, 0, 0.05); kit.box('metal', '#9a9c9e', a, b, 2.2, 2.26, 0, 0.05); kit.box('matte', '#d8d2c6', a - 0.05, b + 0.05, 0.22, 0.3, 0, 0.16);
        const d = 1.25, y0 = GH - 0.25, drop = 0.35, Lc = Math.hypot(d, drop); const g = new THREE.BoxGeometry(b - a + 0.1, 0.025, Lc); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, '#8a8c8a', (a + b) / 2, y0 - drop / 2, d / 2 + 0.05);
        kit.box('matte', '#7a7c7a', a - 0.05, b + 0.05, y0 - drop - 0.2, y0 - drop, d + 0.03, d + 0.05); kit.box('metal', '#6a6c6c', a - 0.05, b + 0.05, y0 - 0.06, y0 + 0.08, 0, 0.16); }
      // primo piano: balcone lungo a sbarre nere coi pannelli bianchi, finestroni con l'inferriata a maglia
      const y1 = GH + 0.1, y2 = GH + FL + 0.1;
      balcony(kit, 0.05, Lf - 0.05, y1, 1.0, { rail: BLK, style: 'bars', slab: '#d8d6d0', h: 1.0, step: 0.12 });
      for (const m of [1.2, 4.6, 8.0, 10.9]) { const x = t(m); kit.box('matte', '#f4f4f0', x - 0.14, x + 0.14, y1 + 0.08, y1 + 0.95, 1.03, 1.05); kit.box('dark', '#3a3c3e', x - 0.03, x + 0.03, y1 + 0.6, y1 + 0.66, 1.05, 1.06); kit.box('dark', '#3a3c3e', x - 0.01, x + 0.01, y1 + 0.2, y1 + 0.5, 1.05, 1.06); }
      const gridWin = (x, w, h) => { Op.plain(x, y1 + 0.15, w, h, { frame: '#6a6c6c', glass: '#2a3036', mull: 2 });
        for (let xx = x - w / 2 + 0.05; xx <= x + w / 2; xx += 0.16) kit.box('metal', '#2a2a28', xx - 0.012, xx + 0.012, y1 + 0.15, y1 + 0.15 + h, 0.05, 0.07);
        for (let yy = y1 + 0.2; yy < y1 + 0.15 + h; yy += 0.16) kit.box('metal', '#2a2a28', x - w / 2, x + w / 2, yy - 0.01, yy + 0.01, 0.07, 0.08); };
      gridWin(t(1.75), 2.4, 2.25); gridWin(t(9.6), 2.6, 2.25);
      { const x = t(6.4); french(x, y1, 1.0, 2.3); Op.hole(x, y1, 1.0, 2.3); for (let xx = x - 0.45; xx <= x + 0.45; xx += 0.15) kit.box('metal', '#2a2a28', xx - 0.012, xx + 0.012, y1, y1 + 2.3, 0.06, 0.08); }
      acWall(kit, t(4.0), y1 + 0.12); acWall(kit, t(5.0), y1 + 0.12); acWall(kit, t(11.6), y1 + 0.12);
      // losanghe arancio dipinte sul grigio
      for (const [m, y, rot] of [[0.35, y1 + 1.4, 0.5], [3.3, y1 + 1.6, -0.4], [4.1, y1 + 2.4, 0.6], [7.5, y1 + 1.8, -0.5], [8.2, y1 + 2.5, 0.45], [11.6, y1 + 1.9, -0.55]]) lozenge(kit, t(m), y, 0.42, 0.62, rot, '#e8823a');
      // secondo piano: balcone lungo e avvolgibili bianchi
      balcony(kit, 0.05, Lf - 0.05, y2, 1.0, { rail: BLK, style: 'bars', slab: '#d8d6d0', h: 1.0, step: 0.12 });
      for (const [m, c] of [[1.7, 0.95], [6.4, 0.5], [9.6, 0.7]]) { const x = t(m); Op.hole(x, y2 + 0.05, 1.2, 2.25); kit.box('dark', '#2a2e30', x - 0.6, x + 0.6, y2 + 0.05, y2 + 2.3, -0.02, 0); kit.box('matte', '#ecebe6', x - 0.6, x + 0.6, y2 + 2.3 - 2.25 * c, y2 + 2.3, 0.0, 0.03); for (let yy = y2 + 2.3 - 2.25 * c + 0.05; yy < y2 + 2.3; yy += 0.06) kit.box('matte', '#d4d2cc', x - 0.6, x + 0.6, yy, yy + 0.012, 0.03, 0.035); kit.box('matte', '#c8c6c0', x - 0.65, x + 0.65, y2 + 2.3, y2 + 2.45, 0, 0.05); }
      pipe(kit, t(Lf - 0.12), GH, H, '#6a6e70');
      cladH(tp, M, 0, Lf, GH, H, tx.grey, hs);
    });
    // nel sottoportico: portoncino laterale e lampada
    fac(kit, F.R(PW, L, -10.2, -sb), 3, (t) => { sdoor(kit, t(3.0), 0.05, 0.95, 2.2, '#7a6a5a', { panels: true, frame: '#c8c4bc' }); lampW(kit, t(4.5), 2.4); });
    fac(kit, R, 1, (t) => { rw(kit, t(4.0), GH + FL + 0.95, 1.0, 1.3, '#d8d6d0', 0.6); });
    // marciapiede davanti: porfido nel tratto della vetrina, cemento sotto il portone
    strip(F, PW, L, sb, 'porfido'); tp(ground(F), (PW + L) / 2, (vS(F, (PW + L) / 2) - sb) / 2, 0.07, L - PW, Math.max(0.3, vS(F, (PW + L) / 2) + sb), tx.porfido);
    strip(F, 0, PW, sb, 'concrete');
    { kit.base = F.M; for (let u = PW + 0.2; u < PW + 1.2; u += 0.3) kit.box('metal', '#a8acb0', u, u + 0.03, 0, 0.7, sb - 0.5, sb - 0.47); I(kit); } // rastrelliera
    chimney(kit, ...F.p(8.0, -6.5), rf.e - 0.3, rf.top + 0.8, { col: GREY, style: 'slab', cap: '#8a8c8c' }); antenna(kit, ...F.p(5.0, -5.5), rf.top - 0.2, 2.0);
    done('B1', [F.R(0, 0.3, -10.2, -sb)]); done('B2', [RS]);
    // corte dietro: auto scura e un po' di verde (visti dal sottoportico)
    car(...F.p(1.8, -13.5), Math.PI + F.ang, '#2a2c30', 'hatchback'); bush(...F.p(4.5, -14.5), 1.8, 1.4, '#4a7a34');
  }
  // portafinestra del primo piano (vetro e telaio in un colpo)
  function french(x, y, w, h) { kit.box('dark', '#1d2226', x - w / 2, x + w / 2, y + 0.02, y + h, -0.02, 0); kit.box('glass', '#2e3a44', x - w / 2 + 0.06, x + w / 2 - 0.06, y + 0.06, y + h - 0.06, 0, 0.01); for (const xx of [x - w / 2 + 0.03, x, x + w / 2 - 0.03]) kit.box('matte', '#6a6c6c', xx - 0.035, xx + 0.035, y, y + h, 0, 0.04); kit.box('matte', '#6a6c6c', x - w / 2, x + w / 2, y + h - 0.06, y + h, 0, 0.04); }

  // ==================================================== B3 + B4: casa crema a tre piani, sottoportico a ovest
  {
    const { F, L, sb, R } = lot([107.41, -530.67], 0.185, 16.0, 10.2, 1.2);
    const PW = 3.6, PH = 4.4, H = HGT.B4, CR = '#e6dcc4', Y1 = 3.5, Y2 = 6.5;
    const RP = F.R(0, PW, -10.2, -sb), RS = F.R(PW, L, -10.2, -sb);
    extrude(kit, RS, 0, H, 'plaster', CR); extrude(kit, RP, PH, H, 'plaster', CR);
    { kit.base = F.M; kit.box('matte', '#d6d0c2', 0, PW, PH - 0.03, PH, sb, 10.2); I(kit); }
    surface(o, [F.p(0, -sb), F.p(PW, -sb), F.p(PW, -10.2), F.p(0, -10.2)], 'pavers', 0.05); tp(ground(F), PW / 2, -sb - 5.1, 0.055, PW, 10.2 - sb, tx.porfido);
    // portone scorrevole grigio dentro il sottoportico (lato est) e la corte con l'auto
    fac(kit, F.R(PW, L, -10.2, -sb), 3, (t) => { const [a, b] = span(t, 1.5, 4.0); kit.box('metal', '#4a4c4e', a, b, 0.02, 2.6, 0, 0.05); for (let x = a + 0.1; x < b; x += 0.12) kit.box('metal', '#3a3c3e', x, x + 0.02, 0.05, 2.55, 0.05, 0.06); });
    car(...F.p(1.8, -14.5), Math.PI + F.ang, '#1e2024', 'compact');
    const rf = roof(kit, R, H + 0.2 + 0.55 * 0.28, { ob: obF(F, 0, L, -10.2, -sb), eave: 0.55, pitch: 0.28, col: '#9a5c44', fascia: '#e6dcc4', soffit: '#ece6d8', gutter: '#6a6e70', wall: CR });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      
      clad(tp, M, PW, Lf, 0, 0.4, tx.granite, 2, 0.4, 0.04); kit.box('matte', '#8e9090', ...span(t, PW, Lf), 0, 0.4, 0, 0.035); // zoccolo di granito
      kit.box('matte', '#d6d0c2', ...span(t, 0, PW), PH - 0.2, PH, 0, 0.03);
      // parte ovest (archi): finestrella ad arco con gli scuri chiusi, porta ad arco
      Op.archWin(t(4.3), 0.9, 0.75, 1.5, BRN, true); Op.archDoor(t(5.6), 1.05, 2.55, '#5a3a26', { glazed: true });
      { const x = t(6.4); kit.box('matte', '#3a5aa8', x - 0.09, x + 0.09, 2.0, 2.16, 0.0, 0.02); kit.box('matte', '#f4f4f0', x - 0.07, x + 0.07, 2.02, 2.14, 0.02, 0.025); tp(M, x, 1.4, 0.015, 0.14, 0.28, tx.intercom); }
      for (const [m, cl] of [[4.4, false], [5.6, true], [6.9, true]]) Op.archWin(t(m), Y1 + 0.5, 0.85, 1.6, BRN, cl);
      for (const m of [1.0, 2.6, 4.4, 5.6, 6.9]) Op.archWin(t(m), Y2 + 0.5, 0.8, 1.45, BRN, m > 3);
      // lesena grigia liscia tra le due parti
      { const [a, b] = span(t, 7.45, 7.95); tp(M, (a + b) / 2, (0.4 + H) / 2, 0.06, b - a, H - 0.4, tx.pilaster); kit.box('matte', '#a4a6a6', a, b, 0.4, H, 0, 0.055); }
      // parte est: portafinestra con gli scuri aperti, portoncino a doghe, finestra con l'inferriata bianca a rombi
      Op.wd(t(12.4), 0.25, 1.0, 2.2, BRN, false, { mull: 1 });
      { const x = t(10.4); Op.hole(x, 0.05, 1.2, 2.4); kit.box('dark', '#141210', x - 0.6, x + 0.6, 0.05, 2.45, -0.03, 0); for (const sx of [-1, 1]) { kit.box('matte', DKB, x + sx * 0.3 - 0.28, x + sx * 0.3 + 0.28, 0.05, 2.4, 0, 0.04); for (let yy = 0.15; yy < 2.35; yy += 0.09) kit.box('matte', shade(DKB, 0.8), x + sx * 0.3 - 0.24, x + sx * 0.3 + 0.24, yy, yy + 0.015, 0.04, 0.05); } kit.box('matte', '#e8e4da', x - 0.7, x + 0.7, 2.45, 2.6, 0, 0.06); kit.box('matte', '#cfcac0', x - 0.7, x + 0.7, 0, 0.08, 0, 0.3); }
      { const x = t(8.7); Op.plain(x, 0.95, 1.0, 1.4, { frame: WHT }); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const g = new THREE.TorusGeometry(0.15, 0.014, 4, 4); g.rotateZ(Math.PI / 4); geo(kit, 'metal', g, '#f0f0ec', x - 0.36 + k * 0.24, 1.2 + j * 0.46, 0.08); } kit.box('matte', '#f0f0ec', x - 0.52, x + 0.52, 0.95, 1.0, 0.07, 0.08); }
      Op.rw(t(14.4), 0.95, 1.0, 1.4, BRN, 0.9);
      // primo piano a est: balcone in muratura col parapetto pieno e il condizionatore, tre finestre
      { const [a, b] = span(t, 8.0, 13.0); kit.box('plaster', '#ece6d6', a, b, Y1 - 0.15, Y1 + 0.95, 0, 0.9); kit.box('matte', '#d8d2c4', a - 0.03, b + 0.03, Y1 + 0.95, Y1 + 1.02, -0.02, 0.94); acWall(kit, (a + b) / 2 + 0.4, Y1 + 0.95 + 0.02); }
      Op.wd(t(8.7), Y1 + 0.05, 0.95, 2.2, BRN, true); Op.wd(t(10.4), Y1 + 0.05, 0.95, 2.2, BRN, true); Op.plain(t(12.2), Y1 + 0.85, 0.9, 1.4, { frame: WHT }); tp(M, t(12.2), Y1 + 1.55, -0.005, 0.8, 1.3, tx.curtain);
      Op.wd(t(14.4), Y1 + 0.85, 0.9, 1.4, BRN, true);
      // secondo piano a est: finestre quadrate con la cornice bianca
      for (const m of [8.7, 10.4, 12.2, 14.4]) Op.plain(t(m), Y2 + 0.9, 0.7, 0.8, { frame: WHT, surround: { col: '#f4f0e6', w: 0.1 } });
      // lesena decorata sull'angolo est e cantonali bianchi
      for (let y = 0.6, k = 0; y < H - 0.3; y += 0.6, k++) { const [a, b] = span(t, Lf - (k % 2 ? 0.35 : 0.6), Lf); kit.box('matte', '#f2eee4', a, b, y, y + 0.5, 0, 0.06); } // cantonali
      pipe(kit, t(PW + 0.15), 0.4, H, '#6a6e70'); pipe(kit, t(Lf - 0.7), 0.4, H, '#6a6e70');
      mailbox(kit, t(11.2), 1.1, '#6a5a4a');
      cladH(tp, M, 0, Lf, 0.4, H, tx.cream, [...hs, [...span(t, 0, PW), 0, PH]]);
    });
    strip(F, PW, L, sb, 'concrete');
    chimney(kit, ...F.p(6.0, -6.0), rf.e - 0.3, rf.top + 0.9, { col: CR, style: 'cotto', cap: '#7a5a48' }); chimney(kit, ...F.p(12.5, -5.0), rf.e - 0.3, rf.top + 0.7, { col: CR, style: 'cotto', cap: '#7a5a48' });
    antenna(kit, ...F.p(9.5, -4.0), rf.top - 0.3, 2.2);
    done('B3', [F.R(0, 0.25, -10.2, -sb)]); done('B4', [RS]);
  }

  // ==================================================== B5: palazzina rosa a quattro piani coi balconi a gradoni
  {
    const { F, L, sb, R } = lot([123.3, -527.7], 0.1924, 7.84, 10.5, 1.2);
    const H = HGT.B5, PK = '#e8b4a0', GH = 3.0, FL = 2.9;
    extrude(kit, R, 0, H, 'plaster', PK);
    const rf = roof(kit, R, H + 0.2 + 0.7 * 0.28, { ob: obF(F, 0, L, -10.5, -sb), eave: 0.7, pitch: 0.28, col: '#9a5c44', fascia: '#5a3a2a', soffit: '#efe2d6', gutter: '#6a4a38', wall: PK });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      clad(tp, M, 0, Lf, 0, 0.6, tx.whiteStone, 2.6, 0.6, 0.04); kit.box('matte', '#e2ded4', ...span(t, 0, Lf), 0, 0.6, 0, 0.035);
      // due serrande grigie con la cornice di pietra bianca
      for (const [a0, b0] of [[0.4, 3.6], [4.0, 7.2]]) { const [a, b] = span(t, a0, b0); garage(kit, a, b, 2.55, '#8e9194', { pitch: 0.08, frame: '#e2ded4' }); kit.box('matte', '#e8e4da', a - 0.12, b + 0.12, 2.55, 2.75, 0, 0.06); }
      for (const m of [3.8]) kit.box('matte', '#e8e4da', t(m) - 0.2, t(m) + 0.2, 0, GH, 0, 0.06);
      // primo piano: balcone lungo che sporge a gradoni, ringhiera nera lavorata; finestre con le inferriate
      const y1 = GH + 0.1, y2 = y1 + FL, y3 = y2 + FL;
      const step = (y, a0, b0, d) => { const [a, b] = span(t, a0, b0); kit.box('matte', '#efe8e0', a, b, y - 0.18, y, 0, d); kit.box('matte', '#e2d8ce', a, b, y - 0.22, y - 0.18, d - 0.08, d);
        rail(kit, a, b, y, d - 0.03, 1.0, BLK, 'bars', { step: 0.11 }); for (let x = a + 0.3; x < b - 0.2; x += 0.6) { const g = new THREE.TorusGeometry(0.09, 0.012, 4, 10); geo(kit, 'metal', g, BLK, x, y + 0.55, d - 0.03); }
        for (const x of [a + 0.02, b - 0.02]) kit.box('metal', BLK, x - 0.015, x + 0.015, y, y + 1.0, 0, d); };
      step(y1, 0, 3.2, 1.0); step(y1, 3.2, Lf, 1.5);
      step(y2, 0, 4.0, 1.4); step(y2, 4.0, Lf, 0.9);
      step(y3, 0, 2.6, 0.9); step(y3, 2.6, Lf, 1.3);
      const grWin = (x, y, w, h, c) => { Op.rw(x, y, w, h, BRN, c); for (let xx = x - w / 2 + 0.1; xx < x + w / 2; xx += 0.14) kit.box('metal', BLK, xx - 0.01, xx + 0.01, y, y + h, 0.06, 0.08); for (const yy of [y + 0.2, y + h / 2, y + h - 0.2]) kit.box('metal', BLK, x - w / 2, x + w / 2, yy - 0.01, yy + 0.01, 0.08, 0.09); for (let xx = x - w / 2 + 0.17; xx < x + w / 2; xx += 0.28) { const g = new THREE.TorusGeometry(0.06, 0.01, 4, 8); geo(kit, 'metal', g, BLK, xx, y + h * 0.75, 0.09); } };
      grWin(t(1.6), y1 + 0.05, 1.3, 2.2, 0.55); grWin(t(5.4), y1 + 0.05, 1.0, 2.2, 0.7);
      grWin(t(1.8), y2 + 0.05, 1.1, 2.2, 0.8); grWin(t(5.6), y2 + 0.85, 1.0, 1.4, 0.6);
      Op.rw(t(1.4), y3 + 0.05, 1.0, 2.2, BRN, 0.9); Op.rw(t(5.2), y3 + 0.05, 1.0, 2.2, BRN, 0.95);
      for (const y of [y1 - 0.05, y2 - 0.05]) kit.box('matte', '#f0e6dc', ...span(t, 0, Lf), y, y + 0.08, 0, 0.03);
      pipe(kit, t(Lf - 0.12), GH, H, '#6a4a38');
      kit.box('dark', '#2a2c2e', t(7.5) - 0.12, t(7.5) + 0.12, 1.7, 1.94, 0.0, 0.03); // numero civico in ceramica
      cladH(tp, M, 0, Lf, 0.6, H, tx.pink, hs);
    });
    fac(kit, R, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // fianco est sulla stradina: finestrelle, finestra con l'inferriata, balconcino
      kit.box('matte', '#e2ded4', ...span(t, 0, Lf), 0, 0.6, 0, 0.035);
      for (const [m, y] of [[2.0, GH + 0.9], [5.5, GH + 0.9], [2.0, GH + 3.8], [5.0, GH + 3.8], [8.0, GH + 6.7]]) Op.rw(t(m), y, 0.8, 1.2, BRN, 0.6);
      Op.plain(t(8.0), 1.0, 0.6, 0.6, { frame: WHT }); sdoor(kit, t(9.3), 0.05, 0.9, 2.2, '#8e9194', { frame: '#e2ded4' });
      cladH(tp, kit.base, 0, Lf, 0.6, H, tx.pink, hs);
    });
    fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.rw(t(Lf - 3), 9.7, 0.8, 1.2, BRN, 0.7); cladH(tp, kit.base, 0, Lf, 9.0, H, tx.pink, hs); });
    strip(F, 0, L, sb, 'concrete');
    chimney(kit, ...F.p(2.4, -6.5), rf.e - 0.3, rf.top + 0.9, { col: PK, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...F.p(5.0, -4.0), rf.top - 0.2, 2.2);
    done('B5', [R]);
  }

  // ==================================================== stradina in ghiaia tra B5 e B6 verso le case dietro
  surface(o, [[131.0, roadS(131.0) - 0.05], [137.4, roadS(137.4) - 0.05], [139.3, -545.0], [133.2, -546.0]], 'gravel', 0.06);

  // ==================================================== B6: schiera arancio a due piani
  {
    const { F, L, sb, R } = lot([137.4, -524.5], 0.1799, 17.89, 10.6, 1.1);
    const H = HGT.B6, ORc = '#e3984e', GH = 3.4;
    extrude(kit, R, 0, H, 'plaster', ORc);
    const rf = roof(kit, R, H + 0.2 + 0.55 * 0.3, { ob: obF(F, 0, L, -10.6, -sb), eave: 0.55, pitch: 0.3, col: '#8f5a46', fascia: '#3e4a44', soffit: '#4a564e', gutter: '#3e4a44', wall: ORc });
    let hs6 = [];
    const win = (x, y, w, h, curt) => { hs6.push([x - w / 2, x + w / 2, y, y + h]); kit.box('dark', '#1d2226', x - w / 2, x + w / 2, y, y + h, -0.04, -0.02); tp(kit.base, x, y + h / 2, -0.015, w - 0.1, h - 0.1, curt ? tx.curtain : tx.curtain);
      for (const sx of [-1, 1]) kit.box('matte', GRN, x + sx * (w / 2 - 0.03) - 0.03, x + sx * (w / 2 - 0.03) + 0.03, y, y + h, -0.02, 0.0); kit.box('matte', GRN, x - 0.025, x + 0.025, y, y + h, -0.02, 0.0);
      kit.box('matte', '#f6f2ea', x - w / 2 - 0.13, x - w / 2, y - 0.08, y + h + 0.13, 0, 0.04); kit.box('matte', '#f6f2ea', x + w / 2, x + w / 2 + 0.13, y - 0.08, y + h + 0.13, 0, 0.04);
      kit.box('matte', '#f6f2ea', x - w / 2 - 0.13, x + w / 2 + 0.13, y + h, y + h + 0.13, 0, 0.04); kit.box('matte', '#ece6da', x - w / 2 - 0.16, x + w / 2 + 0.16, y - 0.1, y, 0, 0.08); };
    const stuccoDoor = (x) => { hs6.push([x - 0.5, x + 0.5, 0, 2.55]); archDoor(kit, x, 1.0, 2.55, '#6a3a20', { glazed: false }); archRing(kit, x, 2.05, 0.5, 0.16, '#f6f2ea', 0, 0.05);
      for (const sx of [-1, 1]) { kit.box('matte', '#f6f2ea', x + sx * 0.5 + (sx > 0 ? 0 : -0.16), x + sx * 0.5 + (sx > 0 ? 0.16 : 0), 0.0, 2.05, 0, 0.05); const g = new THREE.TorusGeometry(0.25, 0.08, 4, 10, Math.PI / 2); g.rotateZ(sx > 0 ? 0 : Math.PI / 2); geo(kit, 'matte', g, '#f6f2ea', x + sx * 0.4, 0.25, 0.02); } };
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base; hs6 = [];
      kit.box('matte', '#c88a4a', ...span(t, 0, Lf), 0, 0.3, 0, 0.03);
      // lesene in leggero rilievo: due ai capi, una larga in mezzo (col comignolo sopra) e una sottile a est
      for (const [a, b] of [[0, 0.3], [2.6, 3.35], [6.85, 7.15], [13.6, 14.35], [Lf - 0.3, Lf]]) kit.box('plaster', '#e8a058', ...span(t, a, b), 0.3, H - 0.1, 0, 0.1);
      // piano terra (da ovest): due finestre, porta ad arco, due finestre | lesena | finestra, finestra, porta ad arco, finestra | lesena | porta ad arco, finestra
      for (const m of [0.9, 1.9, 5.2, 6.1, 10.4, 11.7, 15.6]) win(t(m), 0.9, 0.8, 1.35);
      for (const m of [4.0, 8.3, 16.95]) stuccoDoor(t(m));
      for (const m of [0.9, 1.9, 4.0, 5.2, 6.1, 7.6, 10.4, 11.7, 15.4]) win(t(m), GH + 0.75, 0.75, 1.3);
      for (const m of [3.55, 9.0, 14.75]) mailbox(kit, t(m), 1.2, '#4a4c4e');
      kit.box('matte', '#3e4a44', ...span(t, 0, Lf), H - 0.12, H, 0, 0.12); // cornice verde scuro
      for (const m of [0.15, 13.45, Lf - 0.15]) pipe(kit, t(m), 0, H, '#3e4a44');
      cladH(tp, M, 0, Lf, 0.3, H, tx.orange, hs6);
    });
    fac(kit, R, 3, (t, Lf) => { hs6 = []; win(t(Lf - 2.2), 0.9, 0.7, 1.2); win(t(Lf - 2.2), GH + 0.75, 0.7, 1.2); win(t(3.0), GH + 0.75, 0.7, 1.2); cladH(tp, kit.base, 0, Lf, 0.3, H, tx.orange, hs6); }); // fianco ovest sulla stradina, senza la scritta
    strip(F, 0, L, sb, 'concrete');
    for (const u of [3.0, 7.0, 13.95]) chimney(kit, ...F.p(u, -4.5), rf.e - 0.3, rf.top + 1.2, { col: ORc, w: 0.85, d: 0.7, style: 'slab', cap: '#d8d0c0' });
    chimney(kit, ...F.p(9.6, -7.5), rf.e - 0.3, rf.top + 0.5, { col: ORc, w: 0.45, d: 0.45, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...F.p(6.5, -6.0), rf.top - 0.3, 2.0);
    done('B6', [R]);
    // B7: ripostiglio basso arancio dietro, col tetto a una falda
    const R7 = [[151.8, -533.0], [152.1, -535.1], [143.6, -536.4], [143.3, -534.3]];
    extrude(kit, R7, 0, 2.6, 'plaster', '#d88a48'); roof(kit, R7, 2.6 + 0.2 + 0.3 * 0.3, { eave: 0.3, pitch: 0.3, col: '#9a5c44', fascia: '#3e4a44', gutter: '#3e4a44', wall: '#d88a48' });
    done('B7', [R7]);
  }

  // ==================================================== B8: casa vecchia crema scrostata
  {
    const { F, L, sb, R } = lot([155.0, -521.3], 0.1707, 8.83, 11.0, 1.0);
    const H = HGT.B8, GH = 3.0;
    extrude(kit, R, 0, H, 'plaster', '#d4ccb4');
    const rf = roof(kit, R, H + 0.2 + 0.4 * 0.36, { ob: obF(F, 0, L, -11.0, -sb), gable: true, eave: 0.4, pitch: 0.36, col: '#8a5a46', fascia: '#6a5a4a', soffit: '#a89a84', gutter: '#5a5c5e', wall: '#d4ccb4' });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      
      kit.box('matte', '#c8c0a8', ...span(t, 0, Lf), GH - 0.05, GH + 0.12, 0, 0.08); // marcapiano
      for (const m of [1.3, 3.7, 6.9]) Op.wd(t(m), 0.85, 0.8, 1.3, '#6a4a30', true, { frame: '#b8a890', sill: '#b8b0a0' });
      { const x = t(5.2); Op.hole(x, 0.12, 1.0, 2.2); door(kit, x, 0.12, 1.0, 2.2, '#5a3a24', { panels: true, frame: '#5a3a24', step: '#a8a090' }); kit.box('glass', '#3a4248', x - 0.3, x + 0.3, 1.5, 1.95, -0.02, -0.01); kit.box('matte', '#c8c0a8', x - 0.65, x + 0.65, 2.32, 2.5, 0, 0.12); mailbox(kit, x + 0.85, 1.1, '#8a8c8e'); }
      for (const m of [1.1, 3.7, 6.9]) Op.wd(t(m), GH + 0.6, 0.8, 1.25, '#6a4a30', true, { frame: '#b8a890', sill: '#b8b0a0' });
      Op.plain(t(5.2), GH + 1.1, 0.4, 0.45, { frame: '#9a9088', mull: 0, sill: '#b8b0a0' });
      pipe(kit, t(0.15), 0, H, '#6a6e70');
      cladH(tp, M, 0, Lf, 0, H, tx.mould, hs, 0.012, 4.4, H);
    });
    strip(F, 0, L, sb, 'gravel');
    chimney(kit, ...F.p(5.6, -3.8), rf.e, rf.top + 1.4, { col: '#c8bfa6', w: 0.55, d: 0.5, style: 'slab', cap: '#9a9084' }); antenna(kit, ...F.p(3.0, -6.0), rf.top - 0.3, 2.4);
    done('B8', [R]);
  }

  // ==================================================== B9: casa crema rifatta, porta con la pensilina
  {
    const { F, L, sb, R } = lot([163.7, -519.8], 0.1754, 8.02, 11.4, 1.0);
    const H = HGT.B9, GH = 3.2, CR = '#e9e2cf';
    extrude(kit, R, 0, H, 'plaster', CR);
    const rf = roof(kit, R, H + 0.2 + 0.45 * 0.32, { ob: obF(F, 0, L, -11.4, -sb), gable: true, eave: 0.45, pitch: 0.32, col: '#8f5a46', fascia: '#5a4a3a', soffit: '#e8e2d4', gutter: '#6a6e70', wall: CR });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#c8c2b2', ...span(t, 0, Lf), 0, 0.3, 0, 0.03);
      const bw = (x, y, w, h) => { Op.plain(x, y, w, h, { frame: '#4a3222', glass: '#2a3036', mull: 1, sill: '#e2ded4' }); tp(M, x, y + h / 2, -0.01, w - 0.12, h - 0.12, tx.curtain); };
      bw(t(1.6), 0.9, 1.0, 1.35); bw(t(2.2), GH + 0.8, 1.0, 1.35); bw(t(5.9), GH + 0.8, 1.0, 1.35);
      { const x = t(4.6); Op.hole(x, 0.1, 1.0, 2.25); kit.box('dark', '#141210', x - 0.5, x + 0.5, 0.1, 2.35, -0.05, -0.03); kit.box('matte', '#4a3020', x - 0.45, x + 0.45, 0.1, 2.3, -0.03, 0.0);
        halfDisc(kit, 'glass', '#5a7a8a', x, 1.75, 0.22, 0.002); kit.box('glass', '#5a7a8a', x - 0.22, x + 0.22, 1.35, 1.75, 0.0, 0.003); kit.box('metal', '#c9a85a', x + 0.28, x + 0.33, 1.0, 1.12, 0, 0.05);
        kit.box('metal', '#7a7c7e', x - 0.8, x + 0.8, 2.6, 2.66, 0, 0.75); kit.box('metal', '#6a6c6e', x - 0.8, x + 0.8, 2.52, 2.66, 0.71, 0.75); // pensilina in lamiera
        lantern(kit, x + 0.95, 2.1); tp(M, x - 0.75, 1.35, 0.015, 0.14, 0.28, tx.intercom); kit.box('matte', '#cfcac0', x - 0.65, x + 0.65, 0, 0.1, 0, 0.35); }
      kit.box('matte', '#d8d4cc', t(6.9) - 0.25, t(6.9) + 0.25, 0.3, 0.9, 0, 0.18); // armadietto del gas
      pipe(kit, t(Lf - 0.12), 0, H, '#6a6e70');
      cladH(tp, M, 0, Lf, 0.3, H, tx.creamB9, hs);
    });
    // canna fumaria d'acciaio sul fianco ovest, oltre il tetto
    { const [x, y] = F.p(0.25, -sb + 0.14); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.08, 0.08, H + 2.2, 10); g.translate(0, (H + 2.2) / 2 + 0.5, 0); kit.add('metal', g, '#c8ccd0'); const c = new THREE.CylinderGeometry(0.15, 0.11, 0.18, 10); c.translate(0, H + 2.8, 0); kit.add('metal', c, '#c8ccd0'); I(kit); }
    strip(F, 0, L, sb, 'concrete');
    chimney(kit, ...F.p(4.0, -6.0), rf.e, rf.top + 0.8, { col: CR, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...F.p(6.0, -6.5), rf.top - 0.3, 2.2);
    done('B9', [R]);
  }

  // ==================================================== B10: casa alta a quattro piani, parcheggio davanti
  {
    const { F, L, sb, R } = lot([171.6, -518.4], 0.1504, 10.01, 14.9, 2.6);
    const H = HGT.B10, GH = 3.2, FL = 2.95, CR = '#ddd5c2';
    extrude(kit, R, 0, H, 'plaster', CR);
    const rf = roof(kit, R, H + 0.2 + 0.8 * 0.3, { ob: obF(F, 0, L, -14.9, -sb), eave: 0.8, pitch: 0.3, col: '#8f5a46', fascia: '#5a3a28', rafters: '#6a4a30', gutter: '#6a4a38', wall: CR });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#8e908e', ...span(t, 0, Lf), 0, 0.35, 0, 0.03);
      kit.box('matte', '#f4f2ec', ...span(t, 0, Lf), GH, GH + 0.25, 0, 0.06); // fascia bianca
      // piano terra (da ovest): porta verde, finestra, portafinestra vetrata, finestra, portone verde a due ante
      sdoor(kit, t(1.0), 0.05, 0.95, 2.3, '#2e4a3a', { panels: true, frame: '#f2f0ea' });
      Op.wd(t(2.7), 0.9, 0.9, 1.35, GRN, true); Op.wd(t(6.0), 0.9, 0.9, 1.35, GRN, true);
      { const x = t(4.3); Op.hole(x, 0.05, 1.1, 2.3); kit.box('dark', '#141210', x - 0.55, x + 0.55, 0.05, 2.35, -0.03, 0); kit.box('glass', '#3a4650', x - 0.45, x + 0.45, 0.12, 2.25, -0.01, 0.0); kit.box('matte', '#f2f0ea', x - 0.55, x + 0.55, 2.25, 2.35, 0, 0.04); for (const sx of [-1, 0, 1]) kit.box('matte', '#f2f0ea', x + sx * 0.5 - 0.04, x + sx * 0.5 + 0.04, 0.05, 2.35, 0, 0.04); tp(M, x + 0.8, 1.35, 0.015, 0.14, 0.28, tx.intercom); }
      sdoor(kit, t(8.4), 0.05, 1.5, 2.35, '#2e4a3a', { panels: true, frame: '#f2f0ea' });
      for (const m of [3.5, 7.2]) { kit.box('matte', '#f4f4f0', t(m) - 0.2, t(m) + 0.2, 1.7, 2.0, 0, 0.02); }
      // tre piani sopra: cinque finestre con gli scuri verdi e la cornice bianca
      for (let k = 0; k < 3; k++) { const y = GH + 0.25 + 0.7 + k * FL; for (const [m, cl] of [[1.0, k === 2], [3.0, false], [5.0, true], [7.0, k !== 1], [9.0, true]]) Op.wd(t(m), y, 0.85, 1.35, GRN, cl, { surround: { col: '#f4f2ec', w: 0.1 } }); }
      pipe(kit, t(0.12), 0, H, '#6a6e70'); pipe(kit, t(Lf - 0.12), 0, H, '#6a6e70');
      cladH(tp, M, 0, Lf, GH + 0.2, H, tx.beige, hs); cladH(tp, M, 0, Lf, 0.35, GH, tx.grey, hs);
    });
    fac(kit, R, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (let k = 0; k < 3; k++) for (const m of [Lf - 2.0, Lf - 5.0]) Op.wd(t(m), GH + 0.95 + k * FL, 0.8, 1.3, GRN, (k + m) % 2 > 0.5, { surround: { col: '#f4f2ec', w: 0.1 } }); cladH(tp, kit.base, 0, Lf, GH + 0.2, H, tx.beige, hs); });
    // parcheggio in asfalto con le strisce bianche, cartello del parcheggio privato
    strip(F, 0, L, sb, 'asphalt', 0.065);
    { kit.base = F.M; for (const u of [0.3, 2.8, 5.3, 7.8]) { const v0 = -sb + 0.3, v1 = vS(F, u) - 0.3; kit.box('matte', '#ecebe6', u - 0.06, u + 0.06, 0.07, 0.078, -v1, -v0); } I(kit); }
    { const [x, y] = F.p(9.6, -sb + 0.3); kit.base = new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y); kit.box('metal', '#9aa0a4', -0.03, 0.03, 0, 2.0, -0.03, 0.03); I(kit); tp(new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y), 0, 1.8, 0.035, 0.4, 0.4, tx.parkSign); col.addPolygon(boxPolyRot(x, -y, 0.05, 0.05, 0), 2); }
    car(...F.p(4.0, -sb + 1.6), Math.PI / 2 + F.ang + 0.5, '#1e2a48', 'compact'); car(...F.p(7.0, -sb + 1.65), Math.PI / 2 + F.ang + 0.45, '#f2f2ee', 'hatchback');
    chimney(kit, ...F.p(2.5, -7.5), rf.e, rf.top + 0.9, { col: CR, style: 'cotto', cap: '#7a5a48' }); chimney(kit, ...F.p(7.5, -9.0), rf.e, rf.top + 0.9, { col: CR, style: 'cotto', cap: '#7a5a48' });
    antenna(kit, ...F.p(5.0, -6.0), rf.top - 0.3, 2.4);
    done('B10', [R]);
  }

  // ==================================================== B11: casa rossa col portico, giardinetto davanti
  {
    const { F, L, sb, R } = lot([181.5, -516.9], 0.1566, 11.54, 10.5, 2.6, true);
    const H = HGT.B11, GH = 3.1, RED = '#c4513f', D = 10.5 + sb;
    extrude(kit, R, 0, H, 'plaster', RED);
    const rf = roof(kit, R, H + 0.2 + 0.6 * 0.3, { ob: obF(F, 0, L, -D, -sb), eave: 0.6, pitch: 0.3, col: '#8f5a46', fascia: '#5a3a28', soffit: '#f0ece4', gutter: '#6a4a38', wall: RED });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#b8b2a6', ...span(t, 0, Lf), 0, 0.3, 0, 0.03);
      kit.box('matte', '#f2eee6', ...span(t, 0, Lf), GH, GH + 0.22, 0, 0.06); // fascia bianca
      // portico d'ingresso incassato con la cornice bianca, portafinestra, vasi
      { const [a, b] = span(t, 6.2, 8.4); Op.hole((a + b) / 2, 0.3, b - a, 2.3); kit.box('matte', '#f2eee6', a - 0.14, a, 0.3, 2.75, 0, 0.06); kit.box('matte', '#f2eee6', b, b + 0.14, 0.3, 2.75, 0, 0.06); kit.box('matte', '#f2eee6', a - 0.14, b + 0.14, 2.6, 2.75, 0, 0.06);
        kit.box('dark', '#5a504a', a, b, 0.3, 2.6, -0.05, -0.04); kit.box('glass', '#3a4650', (a + b) / 2 - 0.55, (a + b) / 2 + 0.55, 0.35, 2.4, -0.04, -0.03); for (const x of [(a + b) / 2 - 0.55, (a + b) / 2, (a + b) / 2 + 0.55]) kit.box('matte', '#f2eee6', x - 0.04, x + 0.04, 0.35, 2.4, -0.04, -0.01);
        for (const x of [a + 0.25, b - 0.25]) { kit.box('matte', '#8a5a3a', x - 0.18, x + 0.18, 0.3, 0.75, 0.05, 0.4); hedgeBox(kit, x - 0.22, x + 0.22, 0.75, 1.5, 0.02, 0.43, 'box', { ends: [true, true] }); } }
      for (const m of [1.6, 3.8, 10.2]) Op.wd(t(m), 0.95, 0.9, 1.35, '#4b3426', m === 10.2, { surround: { col: '#f4efe6', w: 0.12 } });
      for (const m of [1.6, 3.8, 7.3, 10.2]) Op.wd(t(m), GH + 0.6, 0.9, 1.35, '#4b3426', m > 7, { surround: { col: '#f4efe6', w: 0.12 } });
      // finestrelle del sottotetto con la griglia
      for (const m of [1.6, 3.8, 7.3, 10.2]) { const x = t(m); Op.hole(x, H - 1.15, 0.84, 0.6); kit.box('dark', '#2a2a28', x - 0.32, x + 0.32, H - 1.05, H - 0.65, -0.02, 0); for (let xx = x - 0.28; xx < x + 0.3; xx += 0.08) kit.box('matte', '#f4efe6', xx - 0.012, xx + 0.012, H - 1.05, H - 0.65, 0, 0.02); kit.box('matte', '#f4efe6', x - 0.42, x + 0.42, H - 1.15, H - 0.55, -0.005, 0.005); }
      lantern(kit, t(8.65), 2.2); tp(M, t(8.75), 1.35, 0.015, 0.14, 0.28, tx.intercom);
      pipe(kit, t(0.15), 0, H, '#6a4a38'); pipe(kit, t(Lf - 0.15), 0, H, '#6a4a38');
      cladH(tp, M, 0, Lf, 0.3, H, tx.red, hs);
    });
    fac(kit, R, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); const M = kit.base; kit.box('matte', '#f2eee6', ...span(t, 0, Lf), GH, GH + 0.22, 0, 0.06);
      for (const m of [3.0, 6.0]) { Op.wd(t(m), 0.95, 0.85, 1.3, '#4b3426', true, { surround: { col: '#f4efe6', w: 0.12 } }); Op.wd(t(m), GH + 0.6, 0.85, 1.3, '#4b3426', m > 4, { surround: { col: '#f4efe6', w: 0.12 } }); }
      acWall(kit, t(1.3), H - 1.3); sdoor(kit, t(8.6), 0.05, 0.95, 2.3, '#4b3426', { panels: true, frame: '#f4efe6' }); cladH(tp, M, 0, Lf, 0.3, H, tx.red, hs); });
    // giardinetto: muretto basso crema con la cancellata nera, pilastri, cancelletto; palma, piante in vaso
    { const vk = (u) => vS(F, u) - 0.55, A = F.p(-0.1, vk(-0.1)), B = F.p(L + 0.3, vk(L + 0.3));
      surface(o, [F.p(0, -sb), F.p(L, -sb), F.p(L, vk(L)), F.p(0, vk(0))], 'gravel', 0.065);
      const { M, L: SL, a } = segM(A, B); kit.base = M;
      kit.box('plaster', '#e8dcc4', 0, SL, 0, 0.45, -0.12, 0.12); kit.box('matte', '#d8ccb4', -0.02, SL + 0.02, 0.45, 0.5, -0.15, 0.15);
      for (let x = 0.1; x < SL; x += 0.12) { if (x > 6.6 && x < 7.7) continue; kit.box('metal', BLK, x - 0.01, x + 0.01, 0.5, 1.4, -0.01, 0.01); }
      for (const yy of [0.58, 1.34]) { kit.box('metal', BLK, 0, 6.6, yy, yy + 0.03, -0.015, 0.015); kit.box('metal', BLK, 7.7, SL, yy, yy + 0.03, -0.015, 0.015); }
      for (const x of [0, 6.6, 7.7, SL]) { kit.box('plaster', '#ece2cc', x - 0.2, x + 0.2, 0, 1.6, -0.2, 0.2); kit.box('matte', '#d8ccb4', x - 0.24, x + 0.24, 1.6, 1.68, -0.24, 0.24); const g = new THREE.SphereGeometry(0.14, 10, 6); geo(kit, 'matte', g, '#ece2cc', x, 1.8, 0); }
      for (let x = 6.75; x < 7.6; x += 0.11) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.1, 1.35, -0.01, 0.01); kit.box('metal', BLK, 6.7, 7.65, 1.3, 1.34, -0.015, 0.015); kit.box('metal', BLK, 6.7, 7.65, 0.1, 0.14, -0.015, 0.015);
      I(kit); segCol(A, F.p(6.4, vk(6.4)), 0.15, 1.4); segCol(F.p(7.5, vk(7.5)), B, 0.15, 1.4);
      tree('palm', ...F.p(5.0, -sb + 1.0), 3.2, 0.7, '#5a7a3a'); bush(...F.p(9.5, -sb + 0.9), 1.6, 1.1, '#4e7a34'); bush(...F.p(L + 0.8, -sb + 0.5), 1.8, 1.2, '#4a7234');
      for (const u of [2.7, 9.3]) { kit.base = F.M; kit.box('matte', '#b5643c', u - 0.22, u + 0.22, 0.05, 0.5, sb - 1.0, sb - 0.56); I(kit); bush(...F.p(u, -sb + 0.78), 0.9, 0.6, '#5a8a3a'); } }
    chimney(kit, ...F.p(6.0, -6.0), rf.e - 0.2, rf.top + 0.9, { col: RED, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...F.p(3.5, -5.0), rf.top - 0.3, 2.2);
    done('B11', [R]);
  }

  // ==================================================== B12: casa vecchia a capanna arretrata e il giardino davanti
  {
    const F = frame([197.7, -521.4], 0.1419), CR = '#e6dcc6';
    // la casa: corpo nord col timpano sulla via (OSM), corpo lungo dietro
    const RN = F.R(0, 4.95, -8.4, 0), RL = [[194.4, -552.4], [194.0, -546.7], [199.0, -546.3], [197.5, -532.9], [198.6, -529.7], [203.4, -529.2], [206.2, -551.6]];
    extrude(kit, RN, 0, 6.2, 'plaster', CR); extrude(kit, RL, 0, 6.4, 'plaster', CR);
    roof(kit, RN, 6.2 + 0.2 + 2.9 * 0.55, { ob: obF(F, 0, 4.95, -8.4, 0, true), gable: true, eave: 0.4, pitch: 0.55, col: '#8f5a46', fascia: '#6a5a4a', gutter: '#6a6e70', wall: CR });
    roof(kit, RL, 6.4 + 0.2 + 0.5 * 0.32, { eave: 0.5, pitch: 0.32, col: '#94583f', fascia: '#6a5a4a', gutter: '#6a6e70', wall: CR });
    fac(kit, RN, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); const M = kit.base; 
      Op.wd(t(1.4), 0.9, 0.8, 1.3, '#6a4a30', true); sdoor(kit, t(3.4), 0.05, 0.95, 2.2, '#5a3a24', { panels: true, frame: '#c8bfa6' });
      Op.wd(t(1.4), 3.7, 0.8, 1.2, '#6a4a30', false); Op.wd(t(3.5), 3.7, 0.8, 1.2, '#6a4a30', true); plain(kit, t(Lf / 2), 6.5, 0.4, 0.4, { frame: '#c8bfa6', mull: 0 });
      cladH(tp, M, 0, Lf, 0, 6.2, tx.mould, hs, 0.012, Lf, 6.2); });
    done('B12', [RN, RL]);
    // giardino davanti: prato, viale del passo carraio in cemento, cancellata sul muretto, pilastri coi vasi, cancello doppio
    const x0 = 193.2, x1 = 213.0, vy = (x) => roadS(x) - 0.55;
    surface(o, [[x0, vy(x0)], [x1, vy(x1)], [x1, -522.5], [203.0, -521.0], ...F.R(0, 4.95, -0.3, 0).slice(0, 2).reverse(), [192.9, -515.6]], 'grass', 0.07);
    surface(o, [[194.6, vy(194.6) + 0.02], [198.4, vy(198.4) + 0.02], [198.4, -521.6], [194.6, -522.0]], 'concrete', 0.075);
    const P = (x) => [x, vy(x)];
    { const A = P(x0), B = P(x1), { M, L: SL } = segM(A, B); kit.base = M;
      const gA = 194.75 - x0, gB = 198.3 - x0; // vano del cancello (lungo la recinzione)
      kit.box('plaster', '#e8dcc4', 0, gA, 0, 0.5, -0.12, 0.12); kit.box('plaster', '#e8dcc4', gB, SL, 0, 0.5, -0.12, 0.12);
      kit.box('matte', '#d8ccb4', 0, gA, 0.5, 0.55, -0.15, 0.15); kit.box('matte', '#d8ccb4', gB, SL, 0.5, 0.55, -0.15, 0.15);
      for (let x = 0.1; x < SL; x += 0.12) { if (x > gA - 0.1 && x < gB + 0.1) continue; kit.box('metal', BLK, x - 0.01, x + 0.01, 0.55, 1.45, -0.01, 0.01); }
      for (const yy of [0.62, 1.4]) { kit.box('metal', BLK, 0, gA, yy, yy + 0.03, -0.015, 0.015); kit.box('metal', BLK, gB, SL, yy, yy + 0.03, -0.015, 0.015); }
      // pilastri crema coi vasi in cima (ai lati del cancello e lungo la cancellata)
      for (const x of [gA, gB, gB + 5.6, SL - 2.0]) { kit.box('plaster', '#ece2cc', x - 0.22, x + 0.22, 0, 1.75, -0.22, 0.22); kit.box('matte', '#d8ccb4', x - 0.27, x + 0.27, 1.75, 1.83, -0.27, 0.27);
        const v = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.16, 0.12], [0.18, 0.3], [0.12, 0.4], [0.15, 0.44], [0, 0.44]].map(([a, b]) => new THREE.Vector2(a, b)), 10); geo(kit, 'matte', v, '#c8703a', x, 1.83, 0); }
      // cancello doppio a sbarre nere con la fascia a riccioli
      for (const [a, b] of [[gA + 0.24, (gA + gB) / 2], [(gA + gB) / 2, gB - 0.24]]) { for (let x = a + 0.06; x < b - 0.03; x += 0.11) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.06, 1.5, -0.01, 0.01); for (const yy of [0.08, 0.5, 1.45]) kit.box('metal', BLK, a, b, yy, yy + 0.04, -0.015, 0.015); for (const x of [a + 0.03, b - 0.03]) kit.box('metal', BLK, x - 0.025, x + 0.025, 0.05, 1.5, -0.02, 0.02); for (let x = a + 0.2; x < b - 0.1; x += 0.3) { const g = new THREE.TorusGeometry(0.08, 0.01, 4, 10); geo(kit, 'metal', g, BLK, x, 0.95, 0); } }
      I(kit); segCol(A, P(194.5), 0.15, 1.5); segCol(P(194.6), P(198.4), 0.12, 1.5); segCol(P(198.5), B, 0.15, 1.5);
      // cassette della posta e campanello sul pilastro ovest, bidoni della differenziata dietro la cancellata
      { kit.base = M; kit.box('metal', '#7a7c7e', gA - 0.17, gA + 0.17, 0.9, 1.26, 0.22, 0.34); kit.box('dark', '#1e1e1e', gA - 0.12, gA + 0.12, 1.16, 1.19, 0.34, 0.345); kit.box('matte', '#b8bcc0', gA - 0.08, gA + 0.08, 1.35, 1.55, 0.22, 0.25); I(kit); }
      { kit.base = M; for (const [x, c] of [[0.5, '#3a6aa8'], [0.95, '#d8c030'], [1.4, '#5a5c5e']]) { kit.box('matte', c, x - 0.2, x + 0.2, 0, 0.95, -0.8, -0.35); kit.box('matte', shade(c, 0.8), x - 0.22, x + 0.22, 0.95, 1.0, -0.82, -0.33); } I(kit); }
    }
    // prato: tiglio grande, ulivo, palma davanti alla casa, cespugli e una rosa rampicante sulla cancellata
    tree('broad', 206.0, -514.5, 11.5, 1.25, '#5a8a34', 0.58); tree('broad', 210.5, -513.2, 6.5, 0.8, '#6a8a44', 0.6);
    tree('pollard', 202.8, -516.0, 4.5, 0.8, '#7d8f6a', 0.6); tree('palm', 199.5, -519.5, 4.0, 0.7, '#5a7a3a');
    bush(196.2, -513.6, 1.8, 1.4, '#5a8a3a'); bush(200.8, -512.8, 1.4, 1.0, '#6a9a44'); bush(209.0, -511.8, 1.6, 1.3, '#4a7234'); bush(212.0, -511.4, 1.5, 1.1, '#b8383a', 0.58);
  }

  // ==================================================== lato nord: recinzioni e giardini (x 101-213)
  {
    const N = (x, off = 0.55) => kerbN(x, off);
    // cordolo di cemento continuo davanti alle recinzioni
    const kerb = (xa, xb, h = 0.25, c = '#c0bcb2') => { const A = N(xa), B = N(xb), { M, L } = segM(A, B); kit.base = M; kit.box('matte', c, 0, L, 0, h, -0.12, 0.12); I(kit); };
    // recinzione grigia a sbarre (con i rombi o liscia) sul cordolo
    const barFence = (xa, xb, o2 = {}) => { const A = N(xa), B = N(xb), { M, L, a } = segM(A, B), y = o2.y ?? 0.3, h = o2.h ?? 1.25, c = o2.col ?? '#8e9294';
      kit.base = M; if (o2.kerb !== false) kit.box('matte', '#b8b4aa', 0, L, 0, y, -0.12, 0.12);
      for (let x = 0.06; x < L; x += o2.step ?? 0.12) kit.box('metal', c, x - 0.011, x + 0.011, y, y + h, -0.011, 0.011);
      for (const yy of [y + 0.06, y + h - 0.05]) kit.box('metal', shade(c, 0.85), 0, L, yy, yy + 0.04, -0.02, 0.02);
      if (o2.diamonds) for (let x = 0.3; x < L - 0.2; x += 0.6) { const g = new THREE.TorusGeometry(0.1, 0.012, 4, 4); g.rotateZ(Math.PI / 4); geo(kit, 'metal', g, c, x, y + h / 2 + ((x / 0.6) % 2 < 1 ? 0.18 : -0.18), 0.02); }
      for (let x = 0; x <= L; x += 2.0) kit.box('metal', shade(c, 0.75), x - 0.03, x + 0.03, y, y + h + 0.05, -0.03, 0.03); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), y + h); };
    // muretto di cemento sporco (h variabile), con texture sul lato strada
    const cWall = (xa, xb, h) => { const A = N(xa), B = N(xb), { M, L, a } = segM(A, B); kit.base = M; kit.box('matte', '#c2beb4', 0, L, 0, h, -0.12, 0.12); kit.box('matte', '#b4b0a6', -0.02, L + 0.02, h, h + 0.05, -0.14, 0.14); I(kit);
      clad(tp, M, 0, L, 0, h, tx.cwall, 4, h, 0.125); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.14, a), h); };
    // tratto di ringhiera a due tubi zincati sopra il muretto basso
    const pipeGap = (xa, xb, h0) => { const A = N(xa), B = N(xb), { M, L } = segM(A, B); kit.base = M; kit.box('matte', '#c2beb4', 0, L, 0, h0, -0.12, 0.12); clad(tp, M, 0, L, 0, h0, tx.cwall, 4, h0, 0.125);
      for (const yy of [h0 + 0.25, h0 + 0.55]) { const g = new THREE.CylinderGeometry(0.025, 0.025, L, 8); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, '#a8aca8', L / 2, yy, 0); }
      for (const x of [0.05, L - 0.05]) { const g = new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8); geo(kit, 'metal', g, '#a8aca8', x, h0 + 0.31, 0); } I(kit); segCol(A, B, 0.12, 1.2); };
    // muretto basso con la cancellata nera a sbarre sopra
    const blackFence = (xa, xb) => { const A = N(xa), B = N(xb), { M, L, a } = segM(A, B); kit.base = M; kit.box('matte', '#c8c2b4', 0, L, 0, 0.85, -0.14, 0.14); kit.box('matte', '#b8b2a4', -0.02, L + 0.02, 0.85, 0.9, -0.16, 0.16); clad(tp, M, 0, L, 0, 0.85, tx.cwall, 4, 0.85, 0.145);
      for (let x = 0.06; x < L; x += 0.12) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.9, 1.75, -0.01, 0.01); for (const yy of [0.98, 1.7]) kit.box('metal', BLK, 0, L, yy, yy + 0.03, -0.015, 0.015); for (let x = 0; x <= L; x += 2.2) kit.box('metal', BLK, x - 0.025, x + 0.025, 0.9, 1.8, -0.025, 0.025); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.16, a), 1.8); };
    // siepe dietro (a sinistra di A→B guardando verso est = a nord)
    const hedge = (xa, xb, h, d, kind, off = 0.25) => hedgeLine(kit, col, N(xa), N(xb), h, d, kind, off);

    // x 101-104.3: rete a rombi del bar che continua, telo verde, lauro dietro
    barFence(101.0, 104.3, { diamonds: true }); { const A = N(101.0), B = N(104.3), { M, L } = segM(A, B); kit.base = M; kit.box('matte', '#2f4a36', 0, L, 0.4, 1.5, -0.05, -0.04); I(kit); } hedge(101.0, 104.3, 2.3, 0.9, 'laurel', 0.3);
    // x 104.3-108.2: passo carraio in ghiaia, il cancello scorrevole grigio a rombi aperto dietro la rete
    surface(o, [N(104.3, 0.0), N(108.2, 0.0), [108.6, roadN(108.2) + 14], [104.9, roadN(104.3) + 14]], 'whiteGravel', 0.07);
    { const A = N(101.2, 0.85), B = N(104.4, 0.85), { M, L, a } = segM(A, B); kit.base = M; kit.box('metal', '#9a9c9c', 0, L, 0.08, 1.55, -0.02, 0.02); for (let x = 0.05; x < L; x += 0.12) kit.box('metal', '#8a8c8c', x, x + 0.02, 0.1, 1.5, 0.02, 0.03);
      for (let x = 0.4; x < L - 0.3; x += 0.8) { const g = new THREE.TorusGeometry(0.14, 0.015, 4, 4); g.rotateZ(Math.PI / 4); geo(kit, 'metal', g, '#d8dad8', x, 0.85, 0.035); } kit.box('metal', '#6a6c6c', 0, L, 0, 0.08, -0.04, 0.04); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.06, a), 1.6); }
    pier(kit, col, ...N(104.45, 0.6), Math.atan2(N(105)[1] - N(104)[1], 1), { w: 0.3, h: 1.7, col: '#d8d4ca' });
    // pilastri bianchi e cancelletto pedonale lavorato
    for (const x of [108.4, 109.9]) pier(kit, col, ...N(x, 0.6), 0.16, { w: 0.38, h: 1.9, col: '#ecebe6', box: x < 109 });
    { const A = N(108.6, 0.6), B = N(109.7, 0.6), { M, L } = segM(A, B); kit.base = M;
      for (const x of [0.03, L - 0.03]) kit.box('metal', '#e8e8e4', x - 0.025, x + 0.025, 0.05, 1.75, -0.02, 0.02); for (const yy of [0.06, 0.8, 1.7]) kit.box('metal', '#e8e8e4', 0, L, yy, yy + 0.04, -0.02, 0.02);
      for (let x = 0.12; x < L - 0.05; x += 0.13) kit.box('metal', '#d8d8d4', x - 0.01, x + 0.01, 0.06, 0.8, -0.01, 0.01);
      for (let k = 0; k < 3; k++) { const x = 0.2 + k * 0.35; for (const yy of [1.05, 1.42]) { const g = new THREE.TorusGeometry(0.13, 0.012, 4, 12, Math.PI); g.rotateZ(yy > 1.2 ? 0 : Math.PI); geo(kit, 'metal', g, '#e0e0dc', x, yy, 0); } }
      I(kit); }
    surface(o, [N(108.6, 0.0), N(109.7, 0.0), [109.7, roadN(109.7) + 8], [108.6, roadN(108.6) + 8]], 'concrete', 0.072);
    // x 110-136: cancellata grigia a sbarre con la vite americana, siepe chiara dietro
    barFence(110.1, 123.0); barFence(123.0, 136.0);
    for (const [a, b] of [[110.2, 116.0], [117.5, 124.0], [125.0, 130.6], [131.6, 135.8]]) { const A = N(a, 0.62), B = N(b, 0.62), { M, L } = segM(A, B); kit.base = M; hedgeBox(kit, 0, L, 0.3, 1.5 + rnd() * 0.15, -0.02, 0.18, 'vine', { ends: [true, true] }); I(kit); }
    hedge(110.1, 136.0, 2.3, 1.0, 'wild', 0.35);
    // palo di cemento con lo specchio parabolico tondo (uscita della stradina di fronte)
    { const [x, y] = N(131.0, 0.75); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const p = new THREE.CylinderGeometry(0.08, 0.11, 6.5, 8); p.translate(0, 3.25, 0); kit.add('matte', p, '#b8b6ae');
      kit.box('metal', '#8a8c8e', -0.02, 0.02, 2.6, 2.75, -0.35, 0); I(kit);
      const M = new THREE.Matrix4().makeRotationY(Math.PI + 0.25).setPosition(x, 0, -y); kit.base = M; const d = new THREE.CylinderGeometry(0.33, 0.33, 0.06, 20); d.rotateX(Math.PI / 2); geo(kit, 'metal', d, '#e8702a', 0, 2.7, 0.35);
      const m = new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, 0.6); m.rotateX(Math.PI / 2); m.scale(1, 1, 0.4); geo(kit, 'glass', m, '#c8d0d8', 0, 2.7, 0.38); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.12, 0.12, 0), 3); }
    // la grande magnolia, l'ulivo, gli alberi del giardino della villa
    tree('magnolia', 118.5, roadN(118.5) + 5.0, 11.5, 1.35, '#2f5a2a', 0.42); tree('magnolia', 125.0, roadN(125) + 6.5, 8.0, 1.0, '#33602c', 0.44);
    tree('pollard', 128.5, roadN(128.5) + 9.0, 4.5, 0.9, '#7d8f6a', 0.6);
    tree('broad', 133.5, roadN(133.5) + 8.0, 12.5, 1.2, '#4f8a34', 0.58); tree('broad', 141.0, roadN(141) + 9.0, 13.0, 1.25, '#5a8a3a', 0.58);
    // x 136-176: muretti di cemento, tratti di ringhiera a due tubi, siepe scura dietro
    cWall(136.0, 141.0, 1.05); pipeGap(141.0, 143.4, 0.55); cWall(143.4, 150.2, 1.15); pipeGap(150.2, 152.2, 0.6); cWall(152.2, 157.0, 1.1); pipeGap(157.0, 159.4, 0.55); cWall(159.4, 167.0, 1.15); pipeGap(167.0, 169.0, 0.6); cWall(169.0, 177.0, 1.1);
    hedge(136.0, 165.5, 2.4, 1.1, 'leyland', 0.3); hedge(165.5, 177.0, 2.2, 1.0, 'laurel', 0.3);
    for (const x of [166.0, 168.5, 171.0, 174.5]) bush(...N(x, 1.7), 1.7 + rnd() * 0.4, 1.4, '#b0383a', 0.58);
    for (const x of [168.0, 170.2]) { const [px, py] = N(x, 1.0); kit.base = new THREE.Matrix4().makeTranslation(px, 0, -py); const g = new THREE.CylinderGeometry(0.1, 0.15, 9.5, 8); g.translate(0, 4.75, 0); kit.add('matte', g, '#b8b6ae'); I(kit); col.addPolygon(boxPolyRot(px, -py, 0.15, 0.15, 0), 3); }
    tree('broad', 150.0, roadN(150) + 9.0, 12.0, 1.15, '#4a7a34', 0.56); tree('broad', 158.0, roadN(158) + 10.0, 13.5, 1.2, '#5a8a3a', 0.58);
    // x 177-185.5: passo carraio asfaltato del complesso, fotinie ai lati, pini a ombrello in fondo
    surface(o, [N(177.0, 0.0), N(185.5, 0.0), [186.5, roadN(185.5) + 22], [178.0, roadN(177) + 22]], 'asphalt', 0.068);
    { kit.base = new THREE.Matrix4(); const A = N(177.0, 0), B = N(185.5, 0), { M, L } = segM(A, B); kit.base = M; kit.box('matte', '#ecebe6', 0.3, L - 0.3, 0.068, 0.075, -0.25, -0.1); I(kit); }
    for (const [x, d] of [[176.6, 4], [176.6, 8], [176.8, 12], [186.0, 4], [186.2, 8], [186.4, 13]]) bush(x, roadN(x) + d, 1.6, 1.4, '#b0383a', 0.58);
    for (const [x, d] of [[180.0, 25], [184.0, 27], [174.0, 22], [189.0, 24]]) tree('stone', x, roadN(x) + d, 7.0, 0.8, '#3e5e30', 0.5);
    // x 185.5-213: pilastro coi due lampeggianti e le cassette, muretto con la cancellata nera, giardino
    { const [x, y] = N(185.8, 0.6); kit.base = new THREE.Matrix4().makeRotationY(0.19).setPosition(x, 0, -y);
      kit.box('matte', '#c8c2b4', -0.35, 0.35, 0, 1.45, -0.3, 0.3); kit.box('matte', '#b8b2a4', -0.38, 0.38, 1.45, 1.5, -0.33, 0.33);
      for (const sx of [-0.18, 0.18]) { const g = new THREE.CylinderGeometry(0.07, 0.08, 0.17, 12); geo(kit, 'glass', g, '#ff9a1a', sx, 1.6, 0); kit.box('metal', '#2e3133', sx - 0.08, sx + 0.08, 1.5, 1.53, -0.08, 0.08); mailbox(kit, sx, 0.8, '#3a3c3e'); }
      I(kit); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.3, 0.19), 1.6); }
    cWall(186.2, 193.0, 1.3); blackFence(193.0, 199.5); blackFence(199.5, 213.0);
    hedge(186.2, 192.6, 2.0, 0.9, 'photinia', 0.4); hedge(200.0, 213.0, 1.4, 0.8, 'box', 0.5);
    for (const [x, d] of [[195.0, 1.2], [196.8, 1.1]]) bush(...N(x, d), 2.0, 1.4, '#8a7ab8', 0.62); // glicine sulla cancellata
    bush(...N(193.0, 3.0), 2.4, 1.6, '#b0383a', 0.56); bush(...N(198.5, 4.0), 1.8, 1.3, '#5a8a3a');
    for (const x of [197.3, 198.4]) { const [px, py] = N(x, 0.75); kit.base = new THREE.Matrix4().makeTranslation(px, 0, -py); const g = new THREE.CylinderGeometry(0.05, 0.07, 8.0, 8); g.translate(0, 4.0, 0); kit.add('metal', g, '#a8acb0'); I(kit); col.addPolygon(boxPolyRot(px, -py, 0.08, 0.08, 0), 3); }
    tree('broad', 208.0, roadN(208) + 6.5, 9.0, 1.0, '#8a6a3a', 0.55);
  }
}
