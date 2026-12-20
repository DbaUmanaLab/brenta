// Via Barina subito dopo il capitello (girando a sinistra da via Dante): il bar col piazzale e le due case di fronte
// (rilievo Street View aprile 2025, punti b00-b09).
//  Lato nord:
//  - bar  casa bianca a due piani col tetto a padiglione di coppi: tendone color salmone su tutta la facciata con la
//         scritta, vetrate in legno scuro con le specchiature a doghe, porta vetrata, colonna coi manifesti; al primo
//         piano il balcone lungo con la ringhiera scura, la parabola e i panni stesi, la veranda vetrata a quattro luci;
//         otto fioriere di cemento coi bossi a palla, tavolini e sedie di plastica bianca
//  - ala est del bar (posto auto coperto a due posti, sopra l'alloggio col parapetto pieno e gli avvolgibili marroni)
//  - annesso basso a ovest col basculante bianco
//  - piazzale in ghiaia: a ovest la rete sul cordolo con la striscia d'erba e le fotinie rosse, l'ingresso lastricato a
//    spina di pesce col cancello grigio scorrevole, il blocco delle cassette della posta e la colonnina dei contatori;
//    a est il muretto di cemento con la rete verde, il telo e il lauro, il cartello del posto disabili, il cartello
//    dell'attraversamento pedonale, l'armadio dell'Enel e il cancello grigio a rombi del passo carraio dell'ala est
//  Lato sud:
//  - A  casa a due piani: piano terra rivestito in lastre di pietra a spacco, vetrine con le inferriate, basculanti
//       grigi, vetrina grande con la serranda mezza abbassata; balcone lungo con la ringhiera arrugginita, avvolgibili
//       marroni, lesena di pietra, canna fumaria d'acciaio, cartello del senso unico sull'angolo di via Trutta
//  - B  palazzina arancio a tre piani: piano terra in blocchi di pietra, frutta e verdura con le due tende verde oliva,
//       cassette della frutta fuori, cartelli gialli dei prezzi; due balconi lunghi con la ringhiera a volute, fioriere
//       di gerani, avvolgibili marroni, condizionatore
// Scritte generiche, nessun marchio: niente nome del bar né del negozio (solo parole comuni).
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, pier, hedgeLine, pipe, ac, surface, rail, balcony, garage } from './casekit.js';
import { frame, fac, span, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, rw, plain, satDish, recollide } from './dantesud.js';

export const BR = { BAR: 367676190, BC: 367674447, BA: 367675023, BB: 367675261 };
const HGT = { BAR: 8.6, BC: 7.8, BA: 7.6, BB: 10.9 };
for (const [k, id] of Object.entries(BR)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- terne
// bar (lato nord): u verso est lungo la facciata, v verso nord dentro la casa; facciata sul piazzale a v = 0 (fac k 0)
const FR = frame([76.3, -508.3], 0.1608);
// lato sud: u verso est, v verso nord (la casa sta a v < 0); facciata su via Barina a v = 0 (fac k 2, t da ovest)
const FA = frame([70.5, -537.8], 0.2129);
const FB = frame([85.3, -534.6], 0.2283);
// via Barina: l'asse del gioco è la linea OSM (viachiesa.js, barinaOvest: routeChain); i cigli stanno a 3.6 m dall'asse
const RDP = [[48.6, -526.5], [58.1, -527.8], [67.8, -528.4], [87.4, -528.1], [105.9, -527.0], [124.0, -524.0], [147.9, -519.4]], W2 = 3.6;
const axisY = (x) => { for (let k = 0; k < RDP.length - 1; k++) { const [a, b] = [RDP[k], RDP[k + 1]]; if (x <= b[0] || k === RDP.length - 2) { const t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } } return RDP[0][1]; };
const roadN = (x) => axisY(x) + W2, roadS = (x) => axisY(x) - W2;
const RDA = 0.03; // pendenza media del tratto davanti al bar
// v del ciglio nord lungo la retta u = cost. della terna F
const vRoad = (F, u) => { let v = -10; for (let k = 0; k < 6; k++) { const [x, y] = F.p(u, v); v += (roadN(x) - y) * Math.cos(RDA) / Math.cos(F.ang - RDA); } return v; };

// ---------------------------------------------------------------- colori
const WF = '#f4f3ef', WOOD = '#5e3e28', BRN = '#7a3e2c', GREY = '#9a9c9c';

// ---------------------------------------------------------------- texture (scritte generiche)
function textures(canvasTex) {
  const r = mulberry(7717);
  const shadeC = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const glassBg = (g, w, h, c0, c1) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, c0); bg.addColorStop(1, c1); g.fillStyle = bg; g.fillRect(0, 0, w, h); };
  const sheen = (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.05, h); g.lineTo(-w * 0.15, h); g.fill(); };
  const text = (g, t, x, y, font, col, align = 'center') => { g.fillStyle = col; g.font = font; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  // lastre di pietra a spacco (casa A): pezzi irregolari chiari, fughe grigie
  const stoneIrr = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#8e8a83'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 34 + Math.floor(r() * 14)) {
      const rh = 30 + r() * 16;
      for (let x = -r() * 40; x < w; ) { const rw_ = 36 + r() * 70, v = 178 + Math.floor(r() * 52), t = Math.floor(r() * 10);
        g.fillStyle = `rgb(${v},${v - 3 - t},${v - 10 - t})`; g.beginPath();
        g.moveTo(x + 2 + r() * 4, y + 2 + r() * 4); g.lineTo(x + rw_ - 2 - r() * 4, y + 2 + r() * 5); g.lineTo(x + rw_ - 2 - r() * 6, y + rh - r() * 5); g.lineTo(x + 2 + r() * 5, y + rh - r() * 4); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x + 4, y + rh * 0.6, rw_ - 10, 3); x += rw_; }
    }
  });
  // blocchi di pietra squadrati (palazzina B): corsi regolari, toni beige e grigi
  const stoneBlk = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h);
    for (let y = 0, k = 0; y < h; y += 42, k++) for (let x = -(k % 2) * 40; x < w; ) { const bw = 60 + r() * 50, v = 168 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + 2, y + 2, bw - 4, 38);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 4, y + 4, bw - 8, 6); x += bw; }
  });
  // pavimentazione in mattoncini a spina di pesce
  const herring = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a5a48'; g.fillRect(0, 0, w, h);
    for (let y = -32; y < h + 32; y += 16) for (let x = -64; x < w + 64; x += 32) {
      const o = ((y / 16) % 2) * 16, v = 150 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${v},${Math.floor(v * 0.62)},${Math.floor(v * 0.5)})`;
      g.save(); g.translate(x + o, y); g.rotate(Math.PI / 4); g.fillRect(1, 1, 30, 14); g.rotate(-Math.PI / 2); g.fillRect(1, 1, 30, 14); g.restore();
    }
  });
  // mantovana del tendone del bar: tela salmone, scritta rossa scura
  const barValance = canvasTex(1024, 64, (g, w, h) => {
    g.fillStyle = '#e8987a'; g.fillRect(0, 0, w, h); g.fillStyle = '#d88262'; g.fillRect(0, h - 10, w, 10);
    for (let x = 0; x < w; x += 40) { g.fillStyle = '#f0a88a'; g.beginPath(); g.arc(x + 20, h, 20, Math.PI, 0); g.fill(); }
    text(g, 'B A R', w / 2, 26, 'bold 34px Arial', '#7a2a1a'); text(g, '·  caffè  ·  aperitivi  ·', w / 2 - 230, 26, '20px Arial', '#8a3a22'); text(g, '·  gelati  ·  tavola calda  ·', w / 2 + 230, 26, '20px Arial', '#8a3a22');
  });
  // dentro il bar: bancone, bottiglie, luci calde
  const barIn = canvasTex(256, 256, (g, w, h) => {
    glassBg(g, w, h, '#5a4a3a', '#2a2018');
    for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(255,220,150,0.6)'; g.beginPath(); g.arc(40 + k * 90, 30, 12, 0, 7); g.fill(); }
    g.fillStyle = '#3a2a1e'; g.fillRect(0, 90, w, 6); for (let x = 10; x < w - 10; x += 14) { g.fillStyle = ['#2a5a3a', '#8a3a2a', '#c8a050', '#e8e0d0'][Math.floor(r() * 4)]; g.fillRect(x, 62, 8, 28); }
    g.fillStyle = '#6a4a30'; g.fillRect(0, 170, w, 86); g.fillStyle = '#8a6a48'; g.fillRect(0, 165, w, 10);
    g.fillStyle = '#d8d0c4'; for (let x = 30; x < w; x += 70) g.fillRect(x, 140, 30, 25); sheen(g, w, h);
  });
  // colonna coi manifesti del bar (gelato, aperitivo, lotteria)
  const posters = canvasTex(128, 384, (g, w, h) => {
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4d24a'; g.fillRect(8, 8, w - 16, 116); g.fillStyle = '#c87a3a'; g.beginPath(); g.moveTo(44, 70); g.lineTo(84, 70); g.lineTo(64, 116); g.fill();
    g.fillStyle = '#f0a0b8'; g.beginPath(); g.arc(64, 56, 22, 0, 7); g.fill(); text(g, 'GELATI', 64, 22, 'bold 18px Arial', '#c8302a');
    g.fillStyle = '#e8602a'; g.fillRect(8, 134, w - 16, 116); g.fillStyle = '#f8c8a0'; g.beginPath(); g.moveTo(44, 170); g.lineTo(84, 170); g.lineTo(64, 200); g.fill(); g.fillRect(62, 200, 4, 26);
    text(g, 'APERITIVO', 64, 238, 'bold 15px Arial', '#ffffff');
    g.fillStyle = '#2a5aa8'; g.fillRect(8, 260, w - 16, 116); text(g, 'GRATTA', 64, 296, 'bold 18px Arial', '#f4d24a'); text(g, 'E VINCI', 64, 322, 'bold 18px Arial', '#f4d24a');
  });
  // negozio dietro l'inferriata (casa A): scaffali con la merce
  const goods = canvasTex(256, 256, (g, w, h) => {
    glassBg(g, w, h, '#4a4a46', '#22221e');
    for (let y = 40; y < h - 20; y += 52) { g.fillStyle = '#8a8478'; g.fillRect(8, y + 38, w - 16, 5);
      for (let x = 12; x < w - 20; ) { const bw = 10 + r() * 22; g.fillStyle = ['#c8302a', '#e8c040', '#3a6aa8', '#f0ece0', '#4a8a4a', '#d87a2a', '#8a5a8a'][Math.floor(r() * 7)]; g.fillRect(x, y + 38 - (14 + r() * 22), bw - 3, 14 + r() * 22); x += bw; } }
    sheen(g, w, h);
  });
  // vetrina grande della casa A (ferramenta e casalinghi): merce in basso, cartello rosso e bianco
  const shopA = canvasTex(512, 256, (g, w, h) => {
    glassBg(g, w, h, '#6a6e70', '#2a2c2e');
    for (let k = 0; k < 9; k++) { g.fillStyle = ['#c8302a', '#e8e4da', '#3a6aa8', '#e8c040', '#4a8a4a'][k % 5]; g.fillRect(20 + k * 54, 150 + r() * 30, 40, 100); }
    g.fillStyle = '#f4f4f0'; g.fillRect(300, 170, 90, 50); g.fillStyle = '#c8202a'; for (let k = 0; k < 4; k++) g.fillRect(300 + k * 24, 170, 12, 50); sheen(g, w, h);
  });
  // frutta e verdura (palazzina B): cassette colorate sui banchi, fiori
  const fruit = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#6a6a5e', '#2e2e28');
    for (const [y, n] of [[150, 8], [230, 7], [310, 8]]) for (let k = 0; k < n; k++) { const x = 20 + k * (w - 40) / n, cw = (w - 40) / n - 8;
      g.fillStyle = '#9a7a52'; g.fillRect(x, y, cw, 34); const c = ['#e8802a', '#d8302a', '#f0d040', '#6aa83a', '#8a2a4a', '#e8a040', '#3a7a2a'][Math.floor(r() * 7)];
      for (let j = 0; j < 9; j++) { g.fillStyle = shadeC(c, 0.8 + r() * 0.4); g.beginPath(); g.arc(x + 6 + r() * (cw - 12), y + 4 + r() * 10, 6 + r() * 3, 0, 7); g.fill(); } }
    for (let k = 0; k < 14; k++) { g.fillStyle = ['#e8508a', '#f8f0f0', '#f0d040', '#c8302a'][k % 4]; g.beginPath(); g.arc(30 + r() * 120, 40 + r() * 80, 9, 0, 7); g.fill(); }
    g.fillStyle = '#4a7a34'; for (let k = 0; k < 20; k++) g.fillRect(30 + r() * 120, 60 + r() * 70, 4, 18); sheen(g, w, h);
  });
  // vetrina coi cartelli gialli dei prezzi
  const prices = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#5e6062', '#262828');
    g.fillStyle = '#e8e4da'; g.fillRect(0, h * 0.62, w, 10);
    for (const [x, y] of [[40, 60], [150, 60], [260, 60], [370, 60], [90, 160], [300, 160]]) { g.fillStyle = '#f4dc30'; g.fillRect(x, y, 96, 70); text(g, '€ ' + (1 + Math.floor(r() * 4)) + ',' + ['50', '90', '20', '00'][Math.floor(r() * 4)], x + 48, y + 26, 'bold 24px Arial', '#1e1e1e'); text(g, 'al kg', x + 48, y + 52, '15px Arial', '#1e1e1e'); }
    for (let k = 0; k < 8; k++) { g.fillStyle = ['#e8802a', '#d8302a', '#6aa83a'][k % 3]; g.beginPath(); g.arc(40 + k * 58, h * 0.62 - 12, 12, 0, 7); g.fill(); } sheen(g, w, h);
  });
  // mantovane verde oliva delle tende della frutta (parole comuni)
  const oliveVal = (t) => canvasTex(512, 48, (g, w, h) => { g.fillStyle = '#8a8a52'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a7a46'; g.fillRect(0, h - 6, w, 6); text(g, t, w / 2, 22, 'bold 26px Georgia', '#f2ecd8'); });
  // cartelli stradali generici
  const disabled = canvasTex(128, 160, (g, w, h) => {
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a5aa8'; g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(60, 36, 9, 0, 7); g.fill(); g.fillRect(55, 48, 10, 40); g.fillRect(55, 80, 34, 9); g.fillRect(82, 80, 9, 34);
    g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); g.arc(58, 100, 24, 0.2, 5.5); g.stroke(); text(g, 'P', 64, 140, 'bold 22px Arial', '#ffffff');
  });
  const pedestrian = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2a5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 12); g.lineTo(118, 112); g.lineTo(10, 112); g.fill();
    g.fillStyle = '#1e1e1e'; for (let k = 0; k < 4; k++) g.fillRect(28 + k * 20, 98, 12, 8);
    g.beginPath(); g.arc(66, 40, 7, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#1e1e1e'; g.beginPath(); g.moveTo(64, 48); g.lineTo(60, 72); g.lineTo(50, 92); g.moveTo(60, 72); g.lineTo(72, 92); g.moveTo(52, 58); g.lineTo(74, 62); g.stroke();
  });
  const oneWay = canvasTex(96, 160, (g, w, h) => { g.fillStyle = '#2a5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(38, 50, 20, 90); g.beginPath(); g.moveTo(48, 14); g.lineTo(80, 58); g.lineTo(16, 58); g.fill(); });
  return { stoneIrr, stoneBlk, herring, barValance, barIn, posters, goods, shopA, fruit, prices, ortVal: oliveVal('ORTOFRUTTA'), fvVal: oliveVal('FRUTTA  E  VERDURA'), disabled, pedestrian, oneWay };
}

// ---------------------------------------------------------------- aiuti di facciata (terna di facciata: x lungo il muro, y su, z fuori)
// rivestimento a texture su un riquadro di muro, a piastrelle di tw x th metri
function clad(tp, M, x0, x1, y0, y1, map, tw = 3.2, th = 2.4, z = 0.025) {
  for (let x = x0; x < x1 - 0.01; x += tw) for (let y = y0; y < y1 - 0.01; y += th) { const w = Math.min(tw, x1 - x), h = Math.min(th, y1 - y); tp(M, x + w / 2, y + h / 2, z, w, h, map); }
}
// rivestimento intorno alle aperture incassate (basculanti): ops = [[x0, x1, altezza]]
function cladAround(tp, M, L, H, map, ops) {
  ops = ops.slice().sort((a, b) => a[0] - b[0]); let x = 0;
  for (const [a, b, h] of ops) { if (a - x > 0.02) clad(tp, M, x, a, 0, H, map, 3.0, H, 0.02); if (H - h > 0.02) clad(tp, M, a, b, h, H, map, b - a, H - h, 0.02); x = b; }
  if (L - x > 0.02) clad(tp, M, x, L, 0, H, map, 3.0, H, 0.02);
}
// vetrata del bar in legno scuro: specchiatura bassa a doghe verticali, vetro con l'interno, traverso alto
function woodBay(kit, tp, M, x0, x1, map, o = {}) {
  const y1 = o.h ?? 2.65, n = o.n ?? Math.max(1, Math.round((x1 - x0) / 1.2));
  kit.box('dark', '#1c1a18', x0, x1, 0.05, y1, 0, 0.02);
  tp(M, (x0 + x1) / 2, 1.0 + (y1 - 0.45 - 1.0) / 2, 0.035, x1 - x0 - 0.1, y1 - 0.45 - 1.0, map);
  kit.box('glass', '#3a3a34', x0, x1, y1 - 0.42, y1 - 0.08, 0.02, 0.03); // sopraluce
  kit.box('matte', WOOD, x0, x1, 0.05, 1.0, 0.02, 0.05); // specchiatura bassa
  for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.09) kit.box('matte', shade(WOOD, 0.8), x, x + 0.02, 0.12, 0.94, 0.05, 0.06); // doghe
  for (const yy of [0.05, 0.98, y1 - 0.45, y1 - 0.1]) kit.box('matte', WOOD, x0, x1, yy, yy + 0.08, 0.02, 0.07);
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('matte', WOOD, x - 0.05, x + 0.05, 0.05, y1, 0.02, 0.07); }
  kit.box('matte', '#d8d2c6', x0 - 0.05, x1 + 0.05, 0, 0.06, 0, 0.12); // soglia
}
// ringhiera a volute: sbarre, corrimano, due riccioli a S per campata (palazzina B)
function scrollRail(kit, x0, x1, y, z, h, col) {
  rail(kit, x0, x1, y, z, h, col, 'bars', { step: 0.14, postStep: 99 });
  for (let x = x0 + 0.3; x < x1 - 0.25; x += 0.56) for (const [yy, s] of [[y + h * 0.68, 1], [y + h * 0.32, -1]]) {
    for (const d of [-1, 1]) { const g = new THREE.TorusGeometry(0.09, 0.011, 4, 10, Math.PI); g.rotateZ(d > 0 ? 0 : Math.PI); g.translate(x + d * 0.09 * s, yy + d * 0.0, z); kit.add('metal', g, col); }
  }
  kit.box('metal', col, x0, x1, y + h * 0.5 - 0.012, y + h * 0.5 + 0.012, z - 0.01, z + 0.01);
}
// fioriera di gerani appesa al corrimano
function geraniums(kit, x, y, z, w = 0.7) {
  kit.box('matte', '#b5643c', x - w / 2, x + w / 2, y - 0.2, y, z, z + 0.18);
  hedgeBox(kit, x - w / 2 - 0.04, x + w / 2 + 0.04, y - 0.02, y + 0.26, z - 0.02, z + 0.22, 'box', { ends: [true, true] });
  for (let k = 0; k < Math.round(w / 0.12); k++) kit.box('leaf', k % 3 ? '#d8303a' : '#e8607a', x - w / 2 + 0.05 + k * 0.12, x - w / 2 + 0.12 + k * 0.12, y + 0.18, y + 0.3, z + 0.04, z + 0.16);
}

// ======================================================================== costruzione
export function buildBarina({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(7731);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tx = textures(canvasTex);
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = Bm.get(BR[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const flat = (F, u0, u1, v0, v1, y0, y1, c, mat = 'matte') => { kit.base = F.M; kit.box(mat, c, u0, u1, y0, y1, -v1, -v0); I(kit); };
  const ground = (F) => F.M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); // piano del suolo: x = u, y = v
  const solid = (F, u0, u1, v0, v1, h) => col.addPolygon(W_(F.R(u0, u1, v0, v1)), h);
  // cartello su palo (texture sulle due facce), nella terna F con la faccia verso -v
  const signPost = (F, u, v, map, w, h, top = 2.4) => {
    const [x, y] = F.p(u, v); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    const p = new THREE.CylinderGeometry(0.03, 0.03, top, 6); p.translate(0, top / 2, 0); kit.add('metal', p, '#9aa0a4'); I(kit);
    const M = new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y); tp(M, 0, top - h / 2, 0.045, w, h, map);
    kit.base = M; kit.box('metal', '#b8bcc0', -w / 2, w / 2, top - h, top, 0.0, 0.04); I(kit);
    col.addPolygon(boxPolyRot(x, -y, 0.05, 0.05, 0), 2);
  };

  // ==================================================== bar: casa bianca col tendone salmone e la veranda vetrata
  const RB = FR.R(0, 18.74, 0, 10.9), RBr = FR.R(0, 7.9, 10.9, 14.05), GH = 3.3, HB = 6.5, WB = '#f2efe8';
  {
    const F = FR;
    extrude(kit, RB, 0, HB, 'plaster', WB); extrude(kit, RBr, 0, 5.9, 'plaster', WB);
    const rf = roof(kit, RB, HB + 0.2 + 0.75 * 0.32, { ob: obF(F, 0, 18.74, 0, 10.9), eave: 0.75, pitch: 0.32, col: '#ad573e', fascia: '#5a3a28', soffit: '#e8e2d6', gutter: '#6a4a38', wall: WB });
    roof(kit, RBr, 5.9 + 0.2 + 0.5 * 0.3, { ob: obF(F, 0, 7.9, 10.9, 14.05), eave: 0.5, pitch: 0.3, col: '#a8553c', fascia: '#5a3a28', soffit: '#e8e2d6', gutter: '#6a4a38', wall: WB });
    fac(kit, RB, 0, (t, L) => { // fronte sul piazzale (t da ovest)
      const M = kit.base;
      kit.box('matte', '#d9d4ca', ...span(t, 0, L), 0, 0.3, 0, 0.04); // zoccolo
      // piano terra: finestrella, due vetrate, porta, colonna dei manifesti, porta, tre vetrate
      plain(kit, t(1.3), 1.0, 1.0, 1.4, { frame: WOOD, glass: '#2e2a26' }); rail(kit, t(0.75), t(1.85), 0.95, 0.08, 1.5, '#2e2e2c', 'bars', { step: 0.12 });
      woodBay(kit, tp, M, t(2.4), t(4.7), tx.barIn, { n: 2 }); woodBay(kit, tp, M, t(4.7), t(7.0), tx.barIn, { n: 2 });
      { const [a, b] = span(t, 7.1, 8.5); kit.box('dark', '#141210', a, b, 0.05, 2.65, 0, 0.02); kit.box('matte', WOOD, a, a + 0.1, 0.05, 2.65, 0.02, 0.08); kit.box('matte', WOOD, b - 0.1, b, 0.05, 2.65, 0.02, 0.08); kit.box('matte', WOOD, a, b, 2.25, 2.33, 0.02, 0.08);
        kit.box('glass', '#3a3630', a + 0.1, a + 0.75, 0.1, 2.25, 0.25, 0.27); kit.box('matte', WOOD, a + 0.1, a + 0.75, 0.1, 0.3, 0.24, 0.28); // anta aperta
        kit.box('matte', '#d8d2c6', a - 0.05, b + 0.05, 0, 0.06, 0, 0.3); tp(M, (a + b) / 2, 1.2, 0.022, b - a - 0.3, 2.0, tx.barIn); }
      { const [a, b] = span(t, 8.6, 9.9); kit.box('matte', WOOD, a, b, 0.05, 2.65, 0, 0.04); tp(M, (a + b) / 2, 1.35, 0.045, b - a - 0.16, 2.3, tx.posters); }
      { const [a, b] = span(t, 10.4, 12.1); woodBay(kit, tp, M, a, b, tx.barIn, { n: 2 }); kit.box('metal', '#c8c4b8', (a + b) / 2 - 0.15, (a + b) / 2 - 0.12, 1.0, 1.6, 0.07, 0.1); kit.box('metal', '#c8c4b8', (a + b) / 2 + 0.12, (a + b) / 2 + 0.15, 1.0, 1.6, 0.07, 0.1); }
      for (const [a, b] of [[12.2, 13.9], [13.9, 15.6], [15.6, 17.3]]) woodBay(kit, tp, M, ...span(t, a, b), tx.barIn, { n: 2 });
      // tendone salmone su tutta la facciata: tela inclinata, mantovana con la scritta, bracci
      { const [a, b] = span(t, 0.15, 18.5), d = 2.0, y0 = GH - 0.05, drop = 0.6, Lc = Math.hypot(d, drop);
        for (let x = a, k = 0; x < b - 0.01; x += 0.5, k++) { const xb = Math.min(b, x + 0.5), g = new THREE.BoxGeometry(xb - x, 0.025, Lc); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, k % 2 ? '#e08c6c' : '#e8987a', (x + xb) / 2, y0 - drop / 2, d / 2 + 0.05); }
        kit.box('matte', '#e8987a', a, b, y0 - drop - 0.32, y0 - drop, d + 0.04, d + 0.06); tp(M, (a + b) / 2, y0 - drop - 0.16, d + 0.065, Math.min(9, b - a), 0.3, tx.barValance);
        for (const x of [a + 1, a + 6.5, b - 6.5, b - 1]) { const g = new THREE.BoxGeometry(0.035, 0.035, Lc); g.rotateX(Math.atan2(drop, d)); geo(kit, 'metal', g, '#8a8c8e', x, y0 - drop / 2 - 0.05, d / 2 + 0.05); }
        kit.box('metal', '#8a8c8e', a, b, y0 - 0.04, y0 + 0.08, 0, 0.14); }
      // primo piano: soletta del balcone lungo, ringhiera scura, veranda vetrata a quattro luci sul lato est
      balcony(kit, ...span(t, 0, 11.6), GH + 0.12, 1.15, { rail: '#2e2e2c', style: 'bars', slab: '#ece8e0', h: 1.0, step: 0.11 });
      { const [a, b] = span(t, 11.6, 18.1), d = 1.15, y0 = GH + 0.12, y1 = HB - 0.45;
        kit.box('matte', '#ece8e0', a, b, y0 - 0.16, y0, 0, d);
        kit.box('glass', '#a8b8be', a + 0.05, b - 0.05, y0 + 0.95, y1 - 0.05, d - 0.06, d - 0.04);
        rail(kit, a + 0.04, b - 0.04, y0, d - 0.03, 0.95, '#2e2e2c', 'bars', { step: 0.11 }); kit.box('glass', '#c8ccc8', a + 0.05, b - 0.05, y0 + 0.05, y0 + 0.92, d - 0.1, d - 0.08); // tende dietro
        for (let k = 0; k <= 4; k++) { const x = a + (b - a) * k / 4; kit.box('matte', WOOD, x - 0.06, x + 0.06, y0, y1, d - 0.1, d); }
        for (const yy of [y0 + 0.92, y1 - 0.42]) kit.box('matte', WOOD, a, b, yy, yy + 0.08, d - 0.1, d);
        kit.box('matte', '#f2efe8', a - 0.05, b + 0.05, y1, y1 + 0.18, 0, d + 0.05); // copertina della veranda
        for (const x of [b - 0.02]) { kit.box('glass', '#a8b8be', x - 0.04, x, y0 + 0.95, y1, 0.05, d - 0.05); kit.box('matte', WOOD, x - 0.06, x, y0, y1, 0, d); }
        // dentro: piante e tende chiare
        for (let k = 0; k < 6; k++) kit.box('leaf', k % 2 ? '#4a7a34' : '#5a8a3a', a + 0.4 + k * 1.0, a + 0.7 + k * 1.0, y0 + 0.9, y0 + 1.5, d - 0.5, d - 0.2); }
      rw(kit, t(3.2), GH + 0.95, 1.3, 1.4, BRN, 0.5); rw(kit, t(7.9), GH + 0.95, 0.9, 1.4, BRN, 0.4);
      { const x = t(10.7); kit.box('dark', '#2a2622', x - 0.5, x + 0.5, GH + 0.15, GH + 2.45, 0, 0.02); kit.box('glass', '#3a4248', x - 0.42, x + 0.42, GH + 0.2, GH + 2.35, 0.02, 0.03); kit.box('matte', WF, x - 0.03, x + 0.03, GH + 0.15, GH + 2.45, 0.02, 0.05); kit.box('matte', BRN, x - 0.5, x + 0.5, GH + 2.2, GH + 2.45, 0.02, 0.07); }
      satDish(kit, t(0.45), GH + 1.5);
      for (let k = 0; k < 7; k++) { const x = t(5.0 + k * 0.32); kit.box('matte', ['#e8e4da', '#3a6aa8', '#c8302a', '#f0d040', '#e8e4da', '#6a4a8a', '#2a2a2a'][k], x, x + 0.26, GH + 0.65 + rnd() * 0.2, GH + 1.1, 1.0, 1.02); } // panni stesi
      pipe(kit, t(0.12), 0, HB, '#6a4a38'); pipe(kit, t(L - 0.12), 0, HB, '#6a4a38');
    });
    fac(kit, RB, 3, (t, L) => { // ovest (t dal piazzale verso nord)
      kit.box('matte', '#d9d4ca', ...span(t, 0, L), 0, 0.3, 0, 0.04);
      rw(kit, t(2.2), GH + 0.95, 1.0, 1.35, BRN, 0.3); rw(kit, t(6.6), GH + 0.95, 1.0, 1.35, BRN, 0.6);
      sdoor(kit, t(7.6), 0.05, 0.95, 2.2, '#5e5a54', { glazed: true, frame: WF }); plain(kit, t(5.2), 1.1, 0.8, 1.1, { frame: WF });
      ac(kit, t(3.4), 0.3); ac(kit, t(4.4), 0.3); balcony(kit, ...span(t, 0, 1.6), GH + 0.12, 0.6, { rail: '#2e2e2c', style: 'bars', slab: '#ece8e0', h: 1.0, step: 0.11 });
    });
    fac(kit, RB, 2, (t) => { rw(kit, t(10.0), GH + 0.95, 1.0, 1.35, BRN, 0.6); rw(kit, t(15.5), GH + 0.95, 1.0, 1.35, BRN, 0.6); plain(kit, t(15.5), 1.1, 0.8, 1.0, {}); });
    fac(kit, RBr, 3, (t) => { rw(kit, t(1.6), GH + 0.95, 0.9, 1.3, BRN, 0.6); plain(kit, t(1.6), 1.1, 0.6, 0.9, {}); });
    fac(kit, RBr, 2, (t) => { rw(kit, t(4.0), GH + 0.95, 1.0, 1.3, BRN, 0.6); sdoor(kit, t(5.8), 0.05, 0.9, 2.15, '#6a5a4a', { panels: true, frame: WF }); });
    chimney(kit, ...FR.p(14.6, 7.2), rf.e - 0.3, rf.top + 0.9, { col: WB, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...FR.p(5.0, 6.0), rf.top - 0.2, 2.2);
    done('BAR', [RB, RBr]);
  }

  // ==================================================== ala est del bar: posto auto coperto, sopra l'alloggio col parapetto pieno
  const RC = FR.R(18.74, 24.15, 0, 12.4), HC = 6.0;
  {
    const F = FR, PH = 2.6, DEP = 6.0;
    extrude(kit, FR.R(18.74, 24.15, 0, 12.4), PH, HC, 'plaster', WB);
    extrude(kit, FR.R(18.74, 24.15, DEP, 12.4), 0, PH, 'plaster', WB);
    extrude(kit, FR.R(23.85, 24.15, 0, DEP), 0, PH, 'plaster', WB);
    extrude(kit, FR.R(18.74, 18.95, 0, DEP), 0, PH, 'plaster', WB);
    flat(F, 18.74, 23.85, 0, DEP, PH - 0.02, PH, '#4a4642'); // soffitto scuro del posto auto
    flat(F, 18.74, 23.85, 0, DEP, 0.0, 0.06, '#a4a098'); // pavimento
    { kit.base = F.M; kit.box('matte', WB, 18.74, 24.15, PH - 0.35, PH, -0.25, 0); I(kit); } // architrave
    fac(kit, FR.R(18.74, 23.85, DEP, 12.4), 0, (t, L) => { garage(kit, ...span(t, 0.5, 4.6), 2.3, '#c8c6c0', {}); });
    car(...FR.p(21.3, 3.0), Math.PI + FR.ang, '#e8e8e6', 'hatchback');
    roof(kit, RC, HC + 0.2 + 0.7 * 0.3, { ob: obF(F, 18.74, 24.15, 0, 12.4, true), eave: 0.7, pitch: 0.3, col: '#a8553c', fascia: '#5a3a28', soffit: '#e8e2d6', gutter: '#6a4a38', wall: WB });
    fac(kit, RC, 0, (t, L) => {
      // parapetto pieno del terrazzino e fascia decorata sotto la gronda
      kit.box('plaster', '#f4f2ec', ...span(t, 0, L), PH + 0.05, PH + 1.1, 0, 0.85); kit.box('matte', '#e2ddd2', ...span(t, 0, L), PH + 1.1, PH + 1.16, 0, 0.9);
      for (const [m, c] of [[0.9, 0.85], [2.65, 0.4], [4.4, 0.6]]) rw(kit, t(m), PH + 1.35, 0.95, 1.35, BRN, c);
      kit.box('matte', '#e8e0d0', ...span(t, 0, L), HC - 0.4, HC - 0.1, 0, 0.03); for (let x = 0.1; x < L; x += 0.3) kit.box('matte', '#b8a890', ...span(t, x, x + 0.12), HC - 0.33, HC - 0.17, 0.03, 0.04);
    });
    fac(kit, RC, 1, (t, L) => { for (const m of [3.0, 7.5, 10.5]) rw(kit, t(m), PH + 1.3, 1.0, 1.3, BRN, 0.6); plain(kit, t(9.0), 1.1, 0.8, 1.0, {}); });
    chimney(kit, ...FR.p(22.6, 8.4), HC + 0.5, HC + 2.6, { col: WB, style: 'cotto', cap: '#7a5a48' });
    done('BC', [FR.R(18.74, 24.15, DEP, 12.4), FR.R(23.85, 24.15, 0, DEP)]);
    solid(F, 18.74, 18.95, 0, DEP, 2.6);
  }

  // ==================================================== annesso basso a ovest col basculante bianco
  {
    const R = FR.R(-3.8, 0, 2.6, 9.0);
    extrude(kit, R, 0, 2.9, 'plaster', '#ece8e0'); flatRoof(kit, R, 2.9, { th: 0.2, top: '#8a8680', fascia: '#e2ded4', over: 0.15 });
    fac(kit, R, 0, (t) => { garage(kit, ...span(t, 0.6, 3.2), 2.2, '#f2f0ea', {}); });
    fac(kit, R, 3, (t) => { plain(kit, t(3.5), 1.2, 0.7, 0.8, {}); });
    col.addPolygon(W_(R), 2.9);
  }

  // ==================================================== piazzale in ghiaia davanti al bar
  {
    const F = FR, uW = -5.5, uE = 18.74, vW = vRoad(F, uW), vE = vRoad(F, uE);
    surface(o, [F.p(uW, vW + 0.05), F.p(uE, vE + 0.05), F.p(uE, 0), F.p(-3.8, 0), F.p(-3.8, 2.6), F.p(uW, 2.6)], 'gravel', 0.07);
    // fioriere di cemento coi bossi a palla, tavolini e sedie di plastica bianca
    for (const u of [2.6, 4.1, 5.6, 9.0, 12.5, 14.0, 15.5, 17.0]) {
      kit.base = F.M; kit.box('matte', '#c4bfb4', u - 0.36, u + 0.36, 0, 0.5, 1.15, 1.85); kit.box('matte', '#b2ada2', u - 0.38, u + 0.38, 0.46, 0.52, 1.13, 1.87); kit.box('matte', '#5a4a3a', u - 0.3, u + 0.3, 0.5, 0.52, 1.21, 1.79);
      hedgeBox(kit, u - 0.38, u + 0.38, 0.5, 1.15 + rnd() * 0.15, 1.12, 1.88, 'box', { ends: [true, true] }); I(kit);
      solid(F, u - 0.36, u + 0.36, -1.85, -1.15, 0.6);
    }
    const chair = (u, v, a) => { const [x, y] = F.p(u, v); kit.base = new THREE.Matrix4().makeRotationY(F.ang + a).setPosition(x, 0, -y);
      kit.box('matte', '#f2f2ee', -0.22, 0.22, 0.42, 0.46, -0.22, 0.22); kit.box('matte', '#f2f2ee', -0.22, 0.22, 0.46, 0.85, 0.18, 0.22);
      for (const [a1, b1] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) kit.box('matte', '#ecece8', a1 - 0.02, a1 + 0.02, 0, 0.42, b1 - 0.02, b1 + 0.02); I(kit); };
    const table = (u, v) => { const [x, y] = F.p(u, v); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.38, 0.38, 0.04, 16); g.translate(0, 0.72, 0); kit.add('matte', g, '#f2f2ee'); kit.box('matte', '#ecece8', -0.03, 0.03, 0, 0.72, -0.03, 0.03); kit.box('matte', '#ecece8', -0.25, 0.25, 0, 0.03, -0.25, 0.25); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.38, 0.38, 0), 0.8); };
    table(6.6, -1.0); chair(6.0, -1.0, Math.PI / 2); chair(7.2, -1.1, -Math.PI / 2 + 0.3);
    table(10.6, -2.4); chair(10.0, -2.3, Math.PI / 2 - 0.2); chair(11.2, -2.5, -Math.PI / 2); chair(10.6, -3.0, 0.1);
    // posacenere a colonna e cestino vicino alla porta
    { const [x, y] = F.p(8.9, -0.5); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.14, 0.14, 0.95, 12); g.translate(0, 0.475, 0); kit.add('metal', g, '#5a5c5e'); I(kit); }
    // auto in sosta: station wagon scura davanti alla vetrata ovest, utilitaria bianca all'ingresso
    car(...F.p(1.2, -4.6), Math.PI / 2 + F.ang, '#2e3236', 'wagon');
    car(...F.p(-1.6, -9.4), Math.PI + F.ang + 0.15, '#eeeeec', 'compact');
    // lato ovest: rete plastificata sul cordolo, striscia d'erba con le fotinie rosse
    surface(o, [F.p(uW, vW + 1.0), F.p(uW + 1.4, vW + 1.0), F.p(uW + 1.4, 2.6), F.p(uW, 2.6)], 'grass', 0.075);
    fence(kit, col, [F.p(uW, vW + 0.5), F.p(uW, 2.6)], 'chain', { kerb: { h: 0.3, col: '#bdb8ae' }, h: 1.3, col: '#7a7e78', mesh: '#8a8e88' });
    for (let v = -4.5; v < 2.4; v += 1.1) bush(...F.p(uW + 0.7, v + rnd() * 0.3), 1.4 + rnd() * 0.6, 1.1, rnd() < 0.6 ? '#b8383a' : '#5a7a34', 0.6);
    // lato est: muretto di cemento, rete verde col telo ombreggiante, lauro dietro, cartello dei disabili
    { const A = F.p(uE, vE + 0.2), B = F.p(uE, -0.1);
      kit.base = F.M; kit.box('matte', '#b4b0a6', uE - 0.12, uE + 0.12, 0, 0.85, 0.1, -vE - 0.2); I(kit); solid(F, uE - 0.12, uE + 0.12, vE + 0.2, -0.1, 2.0);
      fence(kit, col, [A, B], 'chain', { y: 0.85, h: 1.2, col: '#2f4a32', mesh: '#2f5a36' });
      kit.base = F.M; kit.box('matte', '#24382a', uE + 0.03, uE + 0.05, 0.9, 2.0, 0.1, -vE - 0.2); I(kit); // telo
      hedgeLine(kit, col, B, A, 2.5, 0.9, 'laurel', 0.15);
      { const M = new THREE.Matrix4().makeRotationY(F.ang - Math.PI / 2).setPosition(...((p) => [p[0], 0, -p[1]])(F.p(uE - 0.06, -5.2))); tp(M, 0, 1.6, 0.02, 0.36, 0.45, tx.disabled); } }
    // angolo sulla via, a est del muretto: lampione, armadio dei contatori bianco, cartello dell'attraversamento pedonale, cestino
    { const [x, y] = F.p(uE + 0.9, vE + 0.55); kit.base = new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y);
      kit.box('matte', '#e8e8e4', -0.32, 0.32, 0, 1.6, -0.22, 0.22); kit.box('matte', '#d0d0cc', -0.34, 0.34, 1.6, 1.66, -0.24, 0.24); kit.box('dark', '#9a9c9c', -0.26, 0.26, 0.15, 1.45, -0.225, -0.22);
      kit.box('matte', '#c8c8c4', 0.45, 0.8, 0, 0.75, -0.18, 0.18); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.45, 0.25, F.ang), 1.7);
      const [bx, by] = F.p(uE + 2.0, vE + 0.45); kit.base = new THREE.Matrix4().makeTranslation(bx, 0, -by); const g = new THREE.CylinderGeometry(0.2, 0.18, 0.75, 12); g.translate(0, 0.375, 0); kit.add('matte', g, '#4a4c4e'); I(kit); }
    signPost(F, uE + 1.5, vE + 0.9, tx.pedestrian, 0.6, 0.6, 2.7);
    { const [x, y] = F.p(uE + 0.3, vE + 0.65); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.07, 0.1, 7.5, 8); g.translate(0, 3.75, 0); kit.add('metal', g, '#7a5a40');
      const a = new THREE.BoxGeometry(0.06, 0.06, 1.0); a.translate(0, 7.4, -0.4); kit.add('metal', a, '#7a5a40'); kit.box('metal', '#5a5c5e', -0.18, 0.18, 7.2, 7.35, -1.1, -0.75); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 3); }
    // fronte dell'ala est sulla via: cordolo, recinzione grigia a sbarre coi rombi, lauro dietro; cortile in cemento
    { surface(o, [F.p(uE + 0.12, vE + 1.2), F.p(24.6, vRoad(F, 24.6) + 1.2), F.p(24.6, 0), F.p(uE + 0.12, 0)], 'concrete', 0.07);
      const A = F.p(uE + 2.4, vRoad(F, uE + 2.4) + 0.55), B = F.p(25.0, vRoad(F, 25.0) + 0.55), L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#b8b4aa', 0, L, 0, 0.3, -0.12, 0.12);
      for (let x = 0.06; x < L; x += 0.12) kit.box('metal', '#8e9294', x - 0.011, x + 0.011, 0.3, 1.55, -0.011, 0.011);
      for (const yy of [0.36, 1.5]) kit.box('metal', '#7a7e80', 0, L, yy, yy + 0.04, -0.02, 0.02);
      for (let x = 0.3; x < L - 0.2; x += 0.6) { const g = new THREE.TorusGeometry(0.1, 0.012, 4, 4); g.rotateZ(Math.PI / 4); geo(kit, 'metal', g, '#8e9294', x, 0.95 + ((x / 0.6) % 2 < 1 ? 0.18 : -0.18), 0.02); }
      for (let x = 0; x <= L; x += 2.0) kit.box('metal', '#6a6e70', x - 0.03, x + 0.03, 0.3, 1.6, -0.03, 0.03); I(kit);
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.6);
      hedgeLine(kit, col, A, B, 2.3, 0.9, 'laurel', 0.2); }
    // a ovest della rete: ingresso lastricato a spina di pesce, cancello scorrevole in lamiera grigia, cassette della posta
    { const u0 = -15.4, u1 = uW - 0.1, vG = -4.6, vR = vRoad(F, (u0 + u1) / 2);
      surface(o, [F.p(u0, vRoad(F, u0) + 0.05), F.p(u1, vRoad(F, u1) + 0.05), F.p(u1, vG), F.p(u0, vG)], 'pavers', 0.07);
      tp(ground(F), (u0 + u1) / 2, (vR + vG) / 2, 0.075, u1 - u0, vG - vR - 0.1, tx.herring);
      for (const u of [-14.9, -8.6]) pier(kit, col, ...F.p(u, vG + 0.1), F.ang, { w: 0.42, h: 1.75, col: '#c8c4ba' });
      { const A = F.p(-14.65, vG + 0.1), B = F.p(-8.85, vG + 0.1), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        kit.base = new THREE.Matrix4().makeRotationY(F.ang).setPosition(A[0], 0, -A[1]);
        kit.box('metal', '#a6a8a6', 0.02, L - 0.02, 0.08, 1.6, -0.02, 0.02);
        for (let x = 0.08; x < L; x += 0.16) kit.box('metal', '#8e908e', x - 0.03, x + 0.03, 0.08, 1.6, 0.02, 0.035); // lamiera grecata
        for (const yy of [0.08, 1.56]) kit.box('metal', '#7e807e', 0, L, yy, yy + 0.06, -0.04, 0.04); kit.box('metal', '#7e807e', L / 2 - 0.03, L / 2 + 0.03, 0.08, 1.6, -0.04, 0.04); I(kit);
        col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.08, F.ang), 1.6); }
      // blocco delle cassette della posta (otto, su due file) sul muretto verso la rete
      { const [x, y] = F.p(-6.6, vG - 1.9); kit.base = new THREE.Matrix4().makeRotationY(F.ang + Math.PI / 2).setPosition(x, 0, -y);
        kit.box('matte', '#d2cec4', -1.6, 1.6, 0, 1.15, -0.2, 0.2); kit.box('matte', '#c2beb4', -1.65, 1.65, 1.15, 1.22, -0.24, 0.24);
        for (let k = 0; k < 8; k++) { const xx = -1.45 + k * 0.38; kit.box('metal', '#c8cac8', xx, xx + 0.32, 0.62, 1.05, -0.24, -0.2); kit.box('dark', '#2a2c2e', xx + 0.05, xx + 0.27, 0.95, 0.98, -0.25, -0.24); kit.box('matte', '#f4f4f0', xx + 0.1, xx + 0.22, 0.75, 0.82, -0.25, -0.24); } I(kit);
        col.addPolygon(boxPolyRot(x, -y, 1.6, 0.2, F.ang + Math.PI / 2), 1.2); }
      // colonnina dei contatori grigia col cappello rosso, sull'angolo della via
      { const [x, y] = F.p(-6.0, vRoad(F, -6.0) + 0.5); kit.base = new THREE.Matrix4().makeRotationY(F.ang).setPosition(x, 0, -y);
        kit.box('matte', '#a8aaa8', -0.28, 0.28, 0, 1.75, -0.2, 0.2); kit.box('matte', '#c8302a', -0.3, 0.3, 1.75, 1.85, -0.22, 0.22); kit.box('dark', '#3a3c3e', -0.2, 0.2, 0.9, 1.5, -0.205, -0.2); I(kit);
        col.addPolygon(boxPolyRot(x, -y, 0.3, 0.22, F.ang), 1.8); }
      // dietro il cancello: fotinie rosse
      for (const u of [-14.0, -12.2, -10.4]) bush(...F.p(u, vG + 1.4), 2.0 + rnd() * 0.5, 1.6, '#b0383a', 0.58);
    }
  }

  // ==================================================== piazzale asfaltato davanti alle case A e B (sosta), fino al marciapiede
  {
    const P0 = FA.p(0, 0), P1 = FB.p(10.16, 0), off = 1.1;
    surface(o, [P0, [P0[0], roadS(P0[0]) - off], [P1[0], roadS(P1[0]) - off], P1], 'asphalt', 0.065);
  }

  // ==================================================== A: casa a due piani rivestita in pietra a spacco (lato sud)
  const RA = FA.R(0, 15.14, -10.1, 0), HA = 6.2, GA = 3.1, WA = '#f0ede6';
  {
    const F = FA;
    extrude(kit, RA, 0, HA, 'plaster', WA);
    const rf = roof(kit, RA, HA + 0.2 + 0.6 * 0.24, { ob: obF(F, 0, 15.14, -10.1, 0), eave: 0.6, pitch: 0.24, col: '#7c6a5c', fascia: '#5a3a2a', soffit: '#e2dcd0', gutter: '#6a6e70', wall: WA });
    fac(kit, RA, 2, (t, L) => { // fronte su via Barina (t da ovest)
      const M = kit.base;
      cladAround(tp, M, L, GA, tx.stoneIrr, [[3.8, 5.0, 2.47], [11.1, 13.0, 2.47]].map(([a, b, h]) => [...span(t, a, b), h])); kit.box('matte', '#8e8a83', 0, L, 0, GA, 0, 0.015);
      // vetrine e basculanti (da ovest): vetrina con l'inferriata, basculante stretto, vetrina grande, pilastro coi contatori, basculante, vetrina con l'inferriata
      const grilleWin = (a, b, h0, h1) => { kit.box('dark', '#1e1e1c', a, b, h0, h1, 0.02, 0.03); tp(M, (a + b) / 2, (h0 + h1) / 2, 0.035, b - a - 0.1, h1 - h0 - 0.1, tx.goods);
        kit.box('matte', '#4a4440', a - 0.06, b + 0.06, h0 - 0.06, h0, 0.02, 0.08); kit.box('matte', '#4a4440', a - 0.06, b + 0.06, h1, h1 + 0.06, 0.02, 0.08);
        for (let x = a + 0.06; x < b - 0.02; x += 0.13) kit.box('metal', '#3a3836', x - 0.01, x + 0.01, h0, h1, 0.08, 0.1);
        for (let y = h0 + 0.06; y < h1; y += 0.13) kit.box('metal', '#3a3836', a, b, y - 0.008, y + 0.008, 0.1, 0.11); // inferriata a maglia
        kit.box('metal', '#6a6a66', a - 0.05, b + 0.05, h1 + 0.06, h1 + 0.28, 0.02, 0.22); }; // cassonetto della serranda
      grilleWin(t(0.9), t(3.5), 0.35, 2.45);
      garage(kit, ...span(t, 3.8, 5.0), 2.4, '#a8aaa8', { frame: '#6a6a66' }); kit.box('glass', '#3a4248', t(3.9), t(4.9), 2.0, 2.3, 0.035, 0.045);
      { const a = t(5.5), b = t(9.1); kit.box('dark', '#1e1e1c', a, b, 0.3, 2.55, 0.02, 0.03); tp(M, (a + b) / 2, 1.1, 0.035, b - a - 0.12, 1.5, tx.shopA);
        for (const x of [a, (a + b) / 2, b]) kit.box('metal', '#2a2826', x - 0.04, x + 0.04, 0.3, 2.55, 0.03, 0.07); kit.box('metal', '#2a2826', a, b, 0.3, 0.38, 0.03, 0.07);
        kit.box('matte', '#8a8c8c', a, b, 1.85, 2.55, 0.04, 0.07); for (let y = 1.9; y < 2.55; y += 0.09) kit.box('matte', '#6e7070', a, b, y, y + 0.015, 0.07, 0.075); // serranda mezza abbassata
        kit.box('metal', '#6a6a66', a - 0.05, b + 0.05, 2.55, 2.8, 0.02, 0.2); }
      { const x = t(10.1); kit.box('matte', '#d4d4d0', x - 0.18, x + 0.18, 1.3, 1.7, 0.02, 0.15); kit.box('dark', '#3a3a3a', x - 0.12, x + 0.12, 1.4, 1.6, 0.15, 0.16); } // contatore
      garage(kit, ...span(t, 11.1, 13.0), 2.4, '#a8aaa8', { frame: '#6a6a66' });
      grilleWin(t(13.5), t(15.0), 0.35, 2.45);
      // balcone lungo con la ringhiera arrugginita (soletta rivestita di pietra sul bordo)
      balcony(kit, 0.05, L - 0.05, GA + 0.12, 1.05, { rail: '#6a4a34', style: 'bars', slab: '#c8c4ba', h: 0.95, step: 0.13 });
      for (let x = 1; x < L; x += 2.7) kit.box('metal', '#8a5a3a', x, x + 0.6, GA + 0.5, GA + 0.56, 1.0, 1.04); // ruggine
      // primo piano (da ovest): avvolgibile, portafinestra con l'avvolgibile, avvolgibile, lesena di pietra, avvolgibile largo
      rw(kit, t(2.2), GA + 0.85, 1.2, 1.35, BRN, 0.95); rw(kit, t(7.2), GA + 0.85, 1.6, 1.4, BRN, 0.92); rw(kit, t(13.15), GA + 0.75, 2.5, 1.5, BRN, 0.95);
      { const x = t(4.55); kit.box('dark', '#2a2622', x - 0.48, x + 0.48, GA + 0.15, GA + 2.45, 0, 0.02); kit.box('matte', BRN, x - 0.44, x + 0.44, GA + 0.18, GA + 2.4, 0.02, 0.05); for (let y = GA + 0.25; y < GA + 2.4; y += 0.06) kit.box('matte', shade(BRN, 0.8), x - 0.44, x + 0.44, y, y + 0.012, 0.05, 0.055); kit.box('matte', WF, x - 0.52, x + 0.52, GA + 2.45, GA + 2.55, 0, 0.06); }
      { const [a, b] = span(t, 9.1, 10.9); clad(tp, M, a, b, GA, HA, tx.stoneIrr, b - a, 1.6, 0.02); kit.box('matte', '#8e8a83', a, b, GA, HA, 0, 0.015); } // lesena di pietra
      // cartello del senso unico sull'angolo di via Trutta
      tp(M, t(0.35), 2.6, 0.04, 0.3, 0.5, tx.oneWay); kit.box('metal', '#9aa0a4', t(0.35) - 0.16, t(0.35) + 0.16, 2.33, 2.87, 0.0, 0.035);
      pipe(kit, t(L - 0.15), GA, HA, '#6a6e70'); pipe(kit, t(0.15), GA, HA, '#6a6e70');
    });
    fac(kit, RA, 3, (t, L) => { // ovest su via Trutta: muro cieco intonacato, zoccolo, sfiato (t dal retro verso la via)
      kit.box('matte', '#e6dcc4', ...span(t, 0, L), 0.35, HA, 0, 0.012); kit.box('matte', '#cfc8b8', ...span(t, 0, L), 0, 0.35, 0, 0.04);
      kit.box('dark', '#5a5a56', t(L - 2.5) - 0.1, t(L - 2.5) + 0.1, 4.6, 4.8, 0.01, 0.03); pipe(kit, t(0.3), 0, HA, '#6a6e70');
    });
    fac(kit, RA, 0, (t) => { for (const m of [2.0, 6.0, 10.5, 13.5]) rw(kit, t(m), GA + 0.85, 1.0, 1.3, BRN, 0.6); sdoor(kit, t(8.0), 0.05, 0.9, 2.15, '#6a5a4a', { panels: true, frame: WF }); plain(kit, t(4.0), 1.2, 0.8, 1.0, {}); });
    // canna fumaria d'acciaio sopra il tetto
    { const [x, y] = F.p(4.6, -1.6); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.09, 0.09, 2.6, 12); g.translate(0, rf.top + 0.3, 0); kit.add('metal', g, '#c8ccd0'); const c = new THREE.CylinderGeometry(0.16, 0.12, 0.18, 12); c.translate(0, rf.top + 1.65, 0); kit.add('metal', c, '#c8ccd0'); I(kit); }
    antenna(kit, ...F.p(9.0, -5.0), rf.top - 0.2, 2.0);
    done('BA', [RA]);
  }

  // ==================================================== B: palazzina arancio a tre piani, frutta e verdura sotto (lato sud)
  const RBB = FB.R(0, 10.16, -10.2, 0), HBB = 9.2, GBB = 3.2, FL = 3.0, OR = '#eba35a';
  {
    const F = FB;
    extrude(kit, RBB, 0, HBB, 'plaster', OR);
    const Rr = [F.p(-0.98, -12.19), F.p(3.53, -12.63), F.p(3.85, -9.93), F.p(0.3, -10.2)]; extrude(kit, Rr, 0, 3.0, 'plaster', '#e8dcc8'); flatRoof(kit, Rr, 3.0, { th: 0.2, top: '#8a8680', fascia: '#e2ded4', over: 0.1 });
    const rf = roof(kit, RBB, HBB + 0.2 + 0.65 * 0.28, { ob: obF(F, 0, 10.16, -10.2, 0), eave: 0.65, pitch: 0.28, col: '#94583f', fascia: '#6a4a38', soffit: '#f0ece4', gutter: '#6a4a38', wall: OR });
    fac(kit, RBB, 2, (t, L) => { // fronte su via Barina (t da ovest)
      const M = kit.base;
      clad(tp, M, 0, L, 0, GBB, tx.stoneBlk, 2.6, GBB, 0.02); kit.box('matte', '#9a948a', 0, L, 0, GBB, 0, 0.015);
      // piano terra (da ovest): bacheca, vetrina dei prezzi, porta aperta del negozio, muro, due vetrine con la frutta
      { const [a, b] = span(t, 0.2, 0.7); kit.box('matte', '#5a4a3a', a, b, 0.3, 1.9, 0.02, 0.08); kit.box('matte', '#f2eee4', a + 0.05, b - 0.05, 0.9, 1.8, 0.08, 0.09); }
      const shopWin = (a, b, map) => { kit.box('dark', '#1e1e1c', a, b, 0.3, 2.5, 0.02, 0.03); tp(M, (a + b) / 2, 1.4, 0.035, b - a - 0.12, 2.1, map); for (const x of [a, b]) kit.box('metal', '#c8c8c4', x - 0.04, x + 0.04, 0.3, 2.5, 0.03, 0.07); kit.box('metal', '#c8c8c4', a, b, 0.3, 0.36, 0.03, 0.07); kit.box('metal', '#c8c8c4', a, b, 2.44, 2.5, 0.03, 0.07); kit.box('matte', '#d8d2c6', a - 0.06, b + 0.06, 0.24, 0.3, 0, 0.14); };
      shopWin(...span(t, 0.95, 2.75), tx.prices);
      { const [a, b] = span(t, 2.95, 3.85); kit.box('dark', '#141210', a, b, 0.05, 2.5, 0, 0.02); for (const x of [a, b]) kit.box('metal', '#c8c8c4', x - 0.04, x + 0.04, 0.05, 2.5, 0.02, 0.06); kit.box('metal', '#c8c8c4', a, b, 2.44, 2.5, 0.02, 0.06); tp(M, (a + b) / 2, 1.3, 0.022, b - a - 0.1, 2.3, tx.fruit); }
      shopWin(...span(t, 6.15, 8.0), tx.fruit); shopWin(...span(t, 8.15, 9.3), tx.fruit);
      // due tende verde oliva con le mantovane scritte
      for (const [a0, b0, map] of [[0.1, 5.1, tx.fvVal], [5.1, 10.1, tx.ortVal]]) { const [a, b] = span(t, a0, b0), d = 1.6, y0 = GBB - 0.05, drop = 0.5, Lc = Math.hypot(d, drop);
        const g = new THREE.BoxGeometry(b - a - 0.04, 0.025, Lc); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, '#8a8a52', (a + b) / 2, y0 - drop / 2, d / 2 + 0.05);
        kit.box('matte', '#8a8a52', a + 0.02, b - 0.02, y0 - drop - 0.26, y0 - drop, d + 0.04, d + 0.06); tp(M, (a + b) / 2, y0 - drop - 0.13, d + 0.065, b - a - 0.1, 0.24, map);
        for (const x of [a + 0.3, b - 0.3]) { const ga = new THREE.BoxGeometry(0.035, 0.035, Lc); ga.rotateX(Math.atan2(drop, d)); geo(kit, 'metal', ga, '#7a7c7e', x, y0 - drop / 2 - 0.05, d / 2 + 0.05); }
        kit.box('metal', '#7a7c7e', a, b, y0 - 0.04, y0 + 0.08, 0, 0.14); }
      // primo e secondo piano: balconi lunghi con la ringhiera a volute, portafinestra a est e due finestre, avvolgibili marroni
      for (const [y, closed] of [[GBB + 0.1, [0.15, 0.55, 0.5]], [GBB + 0.1 + FL, [0.85, 0.6, 0.65]]]) {
        kit.box('matte', '#f0ece4', 0, L, y - 0.18, y, 0, 1.05); kit.box('matte', '#e2ddd2', 0, L, y - 0.22, y - 0.18, 0.95, 1.05);
        scrollRail(kit, 0.06, L - 0.06, y, 1.0, 1.0, '#262624');
        for (const x of [0.06, L - 0.06]) { kit.box('metal', '#262624', x - 0.02, x + 0.02, y + 0.96, y + 1.0, 0, 1.0); for (let z = 0.12; z < 1.0; z += 0.14) kit.box('metal', '#262624', x - 0.01, x + 0.01, y, y + 1.0, z - 0.01, z + 0.01); }
        { const x = t(8.1); kit.box('dark', '#2a2420', x - 0.62, x + 0.62, y + 0.05, y + 2.35, 0, 0.02); kit.box('glass', '#3a4248', x - 0.55, x + 0.55, y + 0.1, y + 2.25, 0.02, 0.03);
          kit.box('matte', '#7a5030', x - 0.03, x + 0.03, y + 0.05, y + 2.3, 0.02, 0.06); for (const sx of [-1, 1]) kit.box('matte', '#7a5030', x + sx * 0.6 - 0.04, x + sx * 0.6 + 0.04, y + 0.05, y + 2.3, 0.02, 0.06);
          const c = closed[0]; kit.box('matte', BRN, x - 0.62, x + 0.62, y + 2.35 - 2.3 * c, y + 2.35, 0.03, 0.06); kit.box('matte', '#efe8dc', x - 0.7, x + 0.7, y + 2.35, y + 2.5, 0, 0.06);
          for (let yy = y + 2.35 - 2.3 * c + 0.05; yy < y + 2.33; yy += 0.06) kit.box('matte', shade(BRN, 0.8), x - 0.62, x + 0.62, yy, yy + 0.012, 0.06, 0.065); }
        rw(kit, t(5.2), y + 0.95, 1.1, 1.35, BRN, closed[1]); rw(kit, t(2.2), y + 0.95, 1.25, 1.35, BRN, closed[2]);
        if (y < 5) { geraniums(kit, t(5.2), y + 1.0, 1.02, 0.8); geraniums(kit, t(2.2), y + 1.0, 1.02, 0.9); } else { geraniums(kit, t(5.2), y + 1.0, 1.02, 0.6); ac(kit, t(0.9), y + 0.05); }
      }
      pipe(kit, t(0.12), GBB, HBB, '#6a4a38'); pipe(kit, t(L - 0.12), GBB, HBB, '#6a4a38');
    });
    fac(kit, RBB, 3, (t, L) => { // ovest, sopra il tetto della casa A: muro arancio, una finestra in alto
      rw(kit, t(L - 4.0), GBB + FL + 0.95, 0.9, 1.3, BRN, 0.7);
    });
    fac(kit, RBB, 0, (t) => { for (const y of [GBB + 0.9, GBB + FL + 0.9]) for (const m of [2.0, 5.5, 8.6]) rw(kit, t(m), y, 1.0, 1.3, BRN, 0.6); });
    chimney(kit, ...F.p(2.6, -6.0), rf.e - 0.2, rf.top + 0.9, { col: OR, style: 'cotto', cap: '#7a5a48' }); antenna(kit, ...F.p(6.5, -4.5), rf.top - 0.2, 2.2);
    // cassette della frutta sui banchetti davanti al negozio, bilancia, cesto dei fiori
    const crate = (u, v, h, c) => { kit.base = F.M; kit.box('matte', '#a88a5a', u - 0.28, u + 0.28, h, h + 0.22, -v - 0.2, -v + 0.2); kit.box('leaf', c, u - 0.25, u + 0.25, h + 0.16, h + 0.26, -v - 0.17, -v + 0.17); I(kit); };
    const stand = (u0, u1, v) => { kit.base = F.M; kit.box('matte', '#7a5a3a', u0, u1, 0.62, 0.68, -v - 0.25, -v + 0.25); for (const u of [u0 + 0.05, u1 - 0.05]) kit.box('matte', '#6a4a2e', u - 0.03, u + 0.03, 0, 0.62, -v - 0.22, -v + 0.22); I(kit); col.addPolygon(W_(F.R(u0, u1, v - 0.25, v + 0.25)), 0.9); };
    stand(3.95, 5.85, 0.45); for (const [u, c] of [[4.25, '#e8802a'], [4.9, '#d8302a'], [5.55, '#6aa83a']]) crate(u, 0.45, 0.68, c);
    stand(0.95, 2.7, 0.45); for (const [u, c] of [[1.25, '#f0d040'], [1.85, '#8a2a4a'], [2.45, '#e8a040']]) crate(u, 0.45, 0.68, c);
    for (const [u, h, c] of [[3.0, 0, '#6aa83a'], [3.0, 0.24, '#e8802a'], [9.6, 0, '#3a7a2a'], [9.6, 0.24, '#d8302a'], [8.6, 0, '#f0d040']]) crate(u, 0.4, h, c);
    for (const u of [6.3, 6.8]) { kit.base = F.M; kit.box('matte', '#3a4a8a', u - 0.2, u + 0.2, 0, 0.5, -0.55, -0.25); kit.box('leaf', '#e8508a', u - 0.22, u + 0.22, 0.45, 0.7, -0.57, -0.23); I(kit); } // secchi dei fiori
    done('BB', [RBB, Rr]);
  }
}
