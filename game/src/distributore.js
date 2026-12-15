// Via Marconi tra via Leopardi e via Carducci (rilievo Street View 2023-2025 e foto aerea): il distributore con il bar
// annesso all'angolo di via Pascoli, la villa moderna di fronte dietro la siepe alta, il supermercato di fronte con
// l'angolo cilindrico in laterizio e la palazzina dei negozi a est di via Pascoli. Insegne e marchi generici.
// Riferimenti: catena marconiEst (viachiesa.js), x = s lungo via Marconi verso nord-est, z = distanza dall'asse
// (positiva verso sud-est, il lato del distributore).
import * as THREE from 'three';
import { W, facadeFrame, flatCap, hipRoof, obb, palazzo, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';

const RED = '#c8202a', WHITE = '#f1f0ec', BLUE = '#1f5fb8';
const TEXS = new Map();
function ctex(key, w, h, draw) {
  if (TEXS.has(key)) return TEXS.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEXS.set(key, t); return t;
}
const txt = (text, bg, fg, font, w = 512, h = 96) => ctex(`ds:${text}:${bg}:${fg}:${font}:${w}:${h}`, w, h, (g) => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2, w - 20);
});
const roundel = () => ctex('ds:roundel', 256, 256, (g) => { // marchio generico del distributore: disco rosso, anello bianco, fascia
  g.fillStyle = RED; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(128, 128, 82, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(20, 104, 216, 48); g.fillStyle = RED; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CARBURANTI', 128, 129, 200);
});
const banner = () => ctex('ds:banner', 512, 180, (g, w, h) => { // striscione blu del supermercato con le onde chiare
  g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,170,235,0.45)'; g.lineWidth = 3;
  for (let k = 0; k < 9; k++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, 20 + k * 20 + Math.sin(x / 50 + k) * 12); g.stroke(); }
  g.fillStyle = '#fff'; g.font = 'bold italic 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('PREZZI BASSI', w / 2, 62, w - 30); g.fillText('SEMPRE', w / 2, 122, w - 30);
});
const entrata = () => ctex('ds:entrata', 512, 96, (g, w, h) => {
  g.fillStyle = '#f2cf2e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d4fa8'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#1d4fa8'; g.beginPath(); g.moveTo(24, 48); g.lineTo(84, 14); g.lineTo(84, 34); g.lineTo(130, 34); g.lineTo(130, 62); g.lineTo(84, 62); g.lineTo(84, 82); g.fill();
  g.font = 'bold 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ENTRATA', 318, 50, 360);
});
const vtext = (text, bg, fg) => ctex(`ds:v:${text}:${bg}`, 128, 640, (g, w, h) => { // scritta verticale del totem
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2);
  g.fillStyle = fg; g.font = 'bold italic 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 4, h - 40); g.restore();
});

// box di una faccia di edificio (riferimento facadeFrame): pilastri, vetri, fasce
const plane = (ctx, M, x, y, z, w, h, tex, rot = 0) => ctx.plane({ M: rot ? M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rot)) : M }, rot ? 0 : x, rot ? 0 : y, rot ? 0 : z, w, h, tex);
const edgeFrames = (poly) => { // lati di una pianta in dati con normale esterna, nell'ordine OSM
  const P = poly.map(W), n = P.length; let cx = 0, cz = 0; for (const p of P) { cx += p[0] / n; cz += p[1] / n; }
  return P.map((A, i) => { const B = P[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L; let N = [dz, -dx]; const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if ((mx - cx) * N[0] + (mz - cz) * N[1] < 0) N = [-N[0], -N[1]]; const F = facadeFrame(A, B, N); return { ...F, L, N, i }; });
};
const glassBay = (kit, x0, x1, y0, y1, frame = '#8d9297', step = 1.6) => { // vetrata con montanti
  kit.box('glass', '#34404a', x0, x1, y0, y1, 0.0, 0.04);
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; kit.box('metal', frame, x - 0.035, x + 0.035, y0, y1, 0.0, 0.07); }
  for (const y of [y0, y1]) kit.box('metal', frame, x0, x1, y - 0.04, y + 0.04, 0.0, 0.07);
};
const flowers = (kit, x, z, y, r, n = 9) => { // fioriera: foglie e tageti arancioni
  for (let i = 0; i < n; i++) { const g = new THREE.IcosahedronGeometry(0.09 + r() * 0.07, 0); g.translate(x + (r() - 0.5) * 0.7, y + r() * 0.18, z + (r() - 0.5) * 0.3); kit.add('leaf', g, i % 3 === 0 ? '#3f6a2c' : ['#e8742a', '#d8482a', '#f0a030'][i % 3]); }
};

// ================================================================ A. bar annesso al distributore e corpo di servizio (OSM 367675471)
// La striscia OSM lungo via Pascoli: a nord il padiglione del bar (pilastri rossi, vetrate, fascia bianca col filo rosso,
// tende bianche sul dehors verso il piazzale), a sud il corpo di servizio bianco con le finestre con le grate.
function barBuild(kit, bd, ctx) {
  const r = mulberry(4711), H = 3.5, E = edgeFrames(bd.poly);
  const poly = bd.poly.map(W);
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    kit.box('plaster', WHITE, 0, L, 0, H, -0.25, 0);
    kit.box('matte', '#ecebe6', -0.05, L + 0.05, 2.9, H + 0.08, 0, 0.14);              // fascia
    kit.box('matte', RED, -0.06, L + 0.06, 3.15, 3.27, 0.14, 0.16);                    // filo rosso
    kit.box('matte', '#8f8d88', 0, L, 0, 0.12, 0, 0.04);                                // zoccolo
  }
  const pillar = (x) => { kit.box('matte', RED, x - 0.2, x + 0.2, 0, 2.9, 0, 0.16); kit.box('matte', '#a81a22', x - 0.21, x + 0.21, 0, 0.12, 0, 0.17); };
  // lato ovest, sul piazzale (e1): bar fino a x 10,9, poi servizio
  { const e = E[1]; kit.base = e.M;
    for (let i = 0; i < 3; i++) { const x0 = 0.2 + i * 3.5, x1 = x0 + 3.5; glassBay(kit, x0 + 0.22, x1 - 0.22, 0.12, 2.65, '#9aa0a5', 1.75); kit.box('metal', '#9aa0a5', x0 + 0.22, x1 - 0.22, 2.15, 2.21, 0, 0.07); }
    for (const x of [0.2, 3.7, 7.2, 10.7]) pillar(x);
    kit.box('dark', '#4a4e52', 11.6, 12.6, 0, 2.2, 0, 0.05); }                           // porta di servizio
  { const e = E[0]; kit.base = e.M;                                                       // servizio, ovest
    kit.box('metal', '#a9acad', 1.6, 4.6, 0.02, 2.75, 0, 0.06); for (let y = 0.15; y < 2.7; y += 0.12) kit.box('metal', '#8f9293', 1.6, 4.6, y, y + 0.02, 0.06, 0.07); // serranda
    kit.box('dark', '#2e3438', 6.3, 7.4, 1.2, 2.2, 0, 0.03); for (let x = 6.4; x < 7.4; x += 0.14) kit.box('metal', '#5a5e60', x, x + 0.02, 1.2, 2.2, 0.03, 0.05);
    kit.box('dark', '#5a5e62', 8.4, 9.4, 0, 2.2, 0, 0.05); }
  // spigolo smussato con la porta d'ingresso e il fronte nord verso via Marconi
  { const e = E[2]; kit.base = e.M; glassBay(kit, 0.35, e.L - 0.35, 0.12, 2.65, '#9aa0a5', 1.3); kit.box('dark', '#1e2428', e.L / 2 - 0.65, e.L / 2 + 0.65, 0.12, 2.35, 0.05, 0.08); kit.box('metal', '#c9cdd0', e.L / 2 - 0.03, e.L / 2 + 0.03, 0.9, 1.3, 0.08, 0.14); pillar(0.2); pillar(e.L - 0.2);
    ctx.sign(e, e.L / 2, 3.3, 0.17, Math.min(3.6, e.L - 0.4), 0.48, 'BAR', { bg: '#f4f4f0', fg: RED, font: 'bold 76px Arial' }); }
  { const e = E[3]; kit.base = e.M; glassBay(kit, 0.25, e.L - 0.25, 0.12, 2.65, '#9aa0a5', 1.6); pillar(e.L - 0.2);
    ctx.sign(e, e.L / 2, 3.3, 0.17, e.L - 0.3, 0.42, 'CAFFETTERIA', { bg: '#f4f4f0', fg: RED, font: 'bold 60px Arial' }); }
  // lato est su via Pascoli (e4): servizio fino a x 14, poi il bar con due vetrate
  { const e = E[4]; kit.base = e.M;
    for (const x of [2.5, 6.0, 9.5]) { kit.box('dark', '#2e3438', x - 0.45, x + 0.45, 1.25, 2.2, 0, 0.03); for (let k = x - 0.4; k < x + 0.45; k += 0.13) kit.box('metal', '#5a5e60', k, k + 0.02, 1.25, 2.2, 0.03, 0.05); kit.box('matte', '#d9d6cf', x - 0.52, x + 0.52, 1.18, 1.25, 0, 0.06); }
    kit.box('matte', '#e6e6e2', 10.9, 11.8, 2.0, 2.62, 0, 0.32); kit.box('dark', '#5a5c5c', 11.05, 11.65, 2.08, 2.55, 0.32, 0.33); // condizionatore
    kit.box('dark', '#5a5e62', 12.6, 13.5, 0, 2.2, 0, 0.05);
    for (let i = 0; i < 3; i++) { const x0 = 14.3 + i * 4.15; if (i < 2) glassBay(kit, x0 + 0.25, x0 + 3.9, 0.9, 2.65, '#9aa0a5', 1.3); pillar(x0); }
    pillar(e.L - 0.2);
    ctx.sign(e, 20.5, 3.3, 0.17, 5.2, 0.42, 'BAR  CAFFETTERIA', { bg: '#f4f4f0', fg: RED, font: 'bold 56px Arial' }); }
  { const e = E[5]; kit.base = e.M; kit.box('metal', '#8f9293', 0.3, 0.4, 0, 3.3, 0.04, 0.14); }    // pluviale
  // tende bianche sul dehors (lato ovest del bar): telo inclinato, mantovana, montanti e trave
  { const e = E[1]; kit.base = e.M; const D = 3.4, x0 = 0.35, x1 = 10.6, sl = Math.atan(0.55 / D);
    const g = new THREE.BoxGeometry(x1 - x0, 0.03, D / Math.cos(sl)); g.rotateX(sl); g.translate((x0 + x1) / 2, 2.85 - 0.275, D / 2); kit.add('matte', g, '#efeee8');
    for (let x = x0; x < x1; x += 1.0) { const s = new THREE.BoxGeometry(0.03, 0.035, D / Math.cos(sl)); s.rotateX(sl); s.translate(x, 2.585, D / 2); kit.add('matte', s, '#d9d8d0'); }
    kit.box('matte', '#efeee8', x0, x1, 2.06, 2.32, D, D + 0.02);
    kit.box('metal', '#e8e8e4', x0, x1, 2.28, 2.36, D - 0.04, D + 0.04);
    for (const x of [x0 + 0.05, 3.7, 7.2, x1 - 0.05]) kit.box('metal', '#e8e8e4', x - 0.04, x + 0.04, 0, 2.3, D - 0.04, D + 0.04);
    // pavimento del dehors, tavolini e sedie
    kit.box('pavers', '#a9a59c', 0, 11.2, 0, 0.05, 0, 4.4);
    for (const x of [1.7, 4.5, 7.3, 9.9]) {
      kit.box('metal', '#3a3c3e', x - 0.36, x + 0.36, 0.72, 0.75, 1.55, 2.27); kit.box('metal', '#3a3c3e', x - 0.03, x + 0.03, 0.05, 0.72, 1.88, 1.94);
      for (const [cz, bz] of [[1.15, 0.92], [2.67, 2.9]]) { kit.box('metal', '#4a4c4e', x - 0.22, x + 0.22, 0.44, 0.47, cz - 0.22, cz + 0.22); kit.box('metal', '#4a4c4e', x - 0.22, x + 0.22, 0.47, 0.9, bz - 0.015, bz + 0.015); for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) kit.box('metal', '#4a4c4e', x + lx - 0.012, x + lx + 0.012, 0.05, 0.44, cz + lz - 0.012, cz + lz + 0.012); }
    }
    for (const x of [0.8, 3.0, 5.2, 7.4, 9.6]) { kit.box('matte', '#cfc9bd', x - 0.45, x + 0.45, 0.05, 0.52, 3.9, 4.35); flowers(kit, x, 4.12, 0.55, r); } // fioriere
  }
  { const e = E[3]; kit.base = e.M; for (const x of [0.6, 2.4]) { kit.box('matte', '#cfc9bd', x - 0.4, x + 0.4, 0, 0.48, 1.0, 1.42); flowers(kit, x, 1.21, 0.5, r, 7); } }
  { const e = E[2]; kit.base = e.M; for (const x of [0.6, e.L - 0.6]) { kit.box('matte', '#cfc9bd', x - 0.4, x + 0.4, 0, 0.48, 1.0, 1.42); flowers(kit, x, 1.21, 0.5, r, 7); } }
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'matte', '#9a9893', poly, H + 0.02);
  { const c = bd.poly.reduce((a, p) => [a[0] + p[0] / bd.poly.length, a[1] + p[1] / bd.poly.length], [0, 0]); kit.box('matte', '#c9c9c4', c[0] - 0.6, c[0] + 0.6, H, H + 0.8, -c[1] - 2.6, -c[1] - 1.4); kit.box('metal', '#9a9c9c', c[0] - 0.4, c[0] + 0.4, H, H + 0.5, -c[1] + 3, -c[1] + 3.6); } // macchine sul tetto
  bd.h = H + 0.8; if (bd.collider) bd.collider.height = bd.h;
}

// ================================================================ B. villa moderna di fronte (OSM 367670357): bianca, pilastri grigi,
// tetto a padiglione grigio scuro con le gronde lunghe e sottili, il camino alto; dietro la siepe alta sul muretto
function villaPillars(kit, d) {
  const { L, groundH } = d;
  for (const x of [L * 0.28, L * 0.62]) kit.box('matte', '#7d8287', x - 0.22, x + 0.22, 0, d.L > 8 ? 6.1 : 3, 0, 0.3);
  kit.box('glass', '#2c343a', L * 0.32, L * 0.58, 0.1, groundH - 0.3, 0.0, 0.04);
  kit.box('matte', '#7d8287', L * 0.3, L * 0.6, groundH - 0.25, groundH - 0.05, 0, 0.35);
}
function villaBuild(kit, bd, ctx) {
  palazzo(kit, ctx, bd, { h: 6.4, floors: 2, groundH: 3.1, wall: '#eeede8', trim: '#e4e3de', frame: '#4a4e52', shutter: null, winW: 1.3, winH: 1.5, spacing: 3.8, roof: 'hip', roofCol: '#3d4145', eave: 1.6, pitch: 0.4, chimneys: 0, plinth: '#8e9296', noBand: true, mainDir: [0.67, -0.74], decorate: villaPillars });
  kit.base = new THREE.Matrix4();
  const [x, y] = [481.2, 458.5]; // camino alto bianco col cappello grigio (Street View)
  kit.box('plaster', '#f2f2ee', x - 0.4, x + 0.4, 6.0, 10.2, -y - 0.4, -y + 0.4); kit.box('matte', '#6a6e72', x - 0.55, x + 0.55, 10.2, 10.32, -y - 0.55, -y + 0.55); kit.box('matte', '#6a6e72', x - 0.25, x + 0.25, 10.32, 10.6, -y - 0.25, -y + 0.25);
  bd.h = 8.6; if (bd.collider) bd.collider.height = bd.h;
}

// ================================================================ C. supermercato (OSM 367670557)
// corpo basso bianco con due strisce blu, nastro di finestre alte, coronamento blu arrotondato; l'angolo sud-ovest è un
// cilindro rivestito in listelli di laterizio, l'angolo est un blocco nello stesso rivestimento con la porta blu di servizio
const SUP_C = [509.0, 474.5], SUP_R = 3.95, SUP_H = 4.25;
function superBuild(kit, bd, ctx) {
  const r = mulberry(5150), E = edgeFrames(bd.poly), front = E.find((e) => e.L > 30 && e.N[0] > 0.4 && e.N[1] > 0.4); // N in mondo: (x, -y) → sud-est
  const bull = (L) => { // coronamento: fascia bianca, toro blu, bordo bianco
    kit.box('matte', '#f2f2ee', -0.02, L + 0.02, SUP_H - 0.3, SUP_H, 0, 0.12);
    kit.box('matte', BLUE, -0.02, L + 0.02, SUP_H, SUP_H + 0.75, 0, 0.2);
    const g = new THREE.CylinderGeometry(0.38, 0.38, L + 0.04, 10); g.rotateZ(Math.PI / 2); g.translate(L / 2, SUP_H + 0.38, 0.2); kit.add('matte', g, BLUE);
    kit.box('matte', '#f2f2ee', -0.02, L + 0.02, SUP_H + 0.75, SUP_H + 0.82, -0.05, 0.25);
  };
  for (const e of E) {
    const ctr = new THREE.Vector3(e.L / 2, 0, 0).applyMatrix4(e.M), dc = Math.hypot(ctr.x - SUP_C[0], -ctr.z - SUP_C[1]);
    if (dc < SUP_R + 0.6) continue;                                                          // l'angolo cilindrico
    kit.base = e.M; const L = e.L;
    kit.box('plaster', '#f4f4f0', 0, L, 0, SUP_H, -0.25, 0); bull(L);
    if (L < 2) continue;
    const isFront = e === front, east = e.N[0] > 0.9 && L > 10;
    if (east) { // fianco su via Carducci: blocco in laterizio a sud, poi muro bianco con la porta blu
      const b = L * 0.45; kit.box('plaster', '#d9aa94', L - b, L, 0, SUP_H - 0.3, 0, 0.1); for (let y = 0.25; y < SUP_H - 0.4; y += 0.25) kit.box('matte', '#c8957e', L - b, L, y, y + 0.02, 0.1, 0.105);
      kit.box('matte', '#2a5ab8', 2.0, 3.3, 0, 2.3, 0, 0.06); kit.box('matte', '#3a6ac8', 2.1, 3.2, 1.2, 1.25, 0.06, 0.08);
      kit.box('matte', BLUE, 0, L - b, 1.15, 1.45, 0, 0.03); continue;
    }
    for (const [y0, y1] of [[1.15, 1.45], [2.2, 2.5]]) kit.box('matte', BLUE, 0.2, L - 0.2, y0, y1, 0, 0.03);
    if (!isFront) { if (L > 14) kit.box('dark', '#5a6066', L * 0.5, L * 0.5 + 3.2, 0, 3.0, 0, 0.05); continue; }
    // fronte su via Marconi: nastro di finestre alte, lesene, ingresso, striscioni, cartelli, blocco in laterizio a est
    const bE = L - 4.6;
    kit.box('glass', '#45524f', 0.3, bE, 2.95, 3.65, 0, 0.04); for (let x = 0.3; x <= bE; x += 1.55) kit.box('matte', '#e8e8e4', x - 0.04, x + 0.04, 2.95, 3.65, 0, 0.06);
    kit.box('matte', '#e8e8e4', 0.3, bE, 2.9, 2.96, 0, 0.07); kit.box('matte', '#e8e8e4', 0.3, bE, 3.64, 3.7, 0, 0.07);
    for (let x = 0.3; x < bE; x += 7.1) kit.box('matte', '#f6f6f2', x - 0.25, x + 0.25, 0, 3.7, 0, 0.14);
    kit.box('plaster', '#d9aa94', bE, L, 0, SUP_H - 0.3, 0, 0.1); for (let y = 0.25; y < SUP_H - 0.4; y += 0.25) kit.box('matte', '#c8957e', bE, L, y, y + 0.02, 0.1, 0.105);
    kit.box('glass', '#26303a', 4.2, 7.8, 0.02, 2.6, 0.0, 0.05); kit.box('metal', '#b9bdc0', 4.15, 7.85, 2.6, 2.75, 0, 0.08); kit.box('metal', '#b9bdc0', 5.97, 6.03, 0.02, 2.6, 0.05, 0.08); // porte automatiche
    kit.box('matte', '#d9d6cf', 3.6, 8.4, 0, 0.04, 0, 1.6);
    plane(ctx, e.M, 6.0, 3.98, 0.2, 2.9, 0.54, entrata());
    for (const x of [11.6, 21.4]) { plane(ctx, e.M, x, 1.7, 0.06, 4.8, 1.68, banner()); kit.box('metal', '#9aa0a5', x - 2.45, x + 2.45, 2.52, 2.56, 0.02, 0.07); }
    for (let i = 0; i < 7; i++) { const x = 9 + r() * (bE - 10), y = 3.05 + r() * 0.2; kit.box('matte', '#f8f8f4', x, x + 0.3, y, y + 0.42, 0.04, 0.05); } // avvisi appesi ai vetri
    kit.box('matte', '#2a5ab8', bE + 1.4, bE + 2.5, 0, 2.2, 0.1, 0.14);                        // porta blu
    kit.box('metal', '#9aa0a5', bE + 0.6, bE + 0.75, 2.6, 2.75, 0.1, 0.45); kit.box('matte', '#e8e8e4', bE + 0.55, bE + 0.85, 2.45, 2.65, 0.4, 0.6); // telecamera
  }
  // angolo cilindrico in laterizio col coronamento
  kit.base = new THREE.Matrix4();
  { const g = new THREE.CylinderGeometry(SUP_R, SUP_R, SUP_H - 0.3, 32, 1, true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * SUP_R / 1.6, uv.getY(i) * (SUP_H - 0.3) / 1.6); g.translate(SUP_C[0], (SUP_H - 0.3) / 2, -SUP_C[1]); kit.add('plaster', g, '#d9aa94'); }
  for (let y = 0.25; y < SUP_H - 0.4; y += 0.25) { const g = new THREE.CylinderGeometry(SUP_R + 0.006, SUP_R + 0.006, 0.02, 32, 1, true); g.translate(SUP_C[0], y, -SUP_C[1]); kit.add('matte', g, '#c8957e'); } // fughe dei listelli
  { const g = new THREE.CylinderGeometry(SUP_R + 0.12, SUP_R + 0.12, 0.3, 32); g.translate(SUP_C[0], SUP_H - 0.15, -SUP_C[1]); kit.add('matte', g, '#f2f2ee'); }
  { const g = new THREE.CylinderGeometry(SUP_R + 0.2, SUP_R + 0.2, 0.75, 32); g.translate(SUP_C[0], SUP_H + 0.375, -SUP_C[1]); kit.add('matte', g, BLUE); }
  { const g = new THREE.TorusGeometry(SUP_R + 0.2, 0.38, 8, 40); g.rotateX(Math.PI / 2); g.translate(SUP_C[0], SUP_H + 0.38, -SUP_C[1]); kit.add('matte', g, BLUE); }
  { const g = new THREE.CylinderGeometry(SUP_R + 0.25, SUP_R + 0.25, 0.07, 32); g.translate(SUP_C[0], SUP_H + 0.785, -SUP_C[1]); kit.add('matte', g, '#f2f2ee'); }
  flatCap(kit, 'matte', '#8e9094', bd.poly.map(W), SUP_H + 0.7);
  { const g = new THREE.CylinderGeometry(SUP_R, SUP_R, 0.1, 32); g.translate(SUP_C[0], SUP_H + 0.7, -SUP_C[1]); kit.add('matte', g, '#8e9094'); }
  for (const [x, y, w, d] of [[520, 488, 2.6, 1.6], [526, 496, 1.8, 1.8], [515, 483, 1.2, 1.2]]) kit.box('metal', '#b4b8bb', x - w / 2, x + w / 2, SUP_H + 0.7, SUP_H + 1.9, -y - d / 2, -y + d / 2); // macchine sul tetto
  bd.h = SUP_H + 1.2; if (bd.collider) bd.collider.height = bd.h;
}

// ================================================================ D. palazzina dei negozi a est di via Pascoli (OSM 367671666, 367674487, 367671067)
// a nord lo showroom d'angolo su via Marconi con la terrazza e la pergola, al centro la palazzina di due piani col tetto
// a padiglione (negozio di stufe, tapparelle marroni), a sud lo showroom basso dai grandi vetri col fotovoltaico
const D7 = [[544, 439.1], [526, 436.8], [526.2, 438.4], [542.1, 451.1]];
const D10 = [[546, 423.4], [528, 421.2], [526, 436.8], [544, 439.1]];
const D5 = [[546.4, 408.8], [530.2, 407.3], [528.8, 421.3], [545, 423.3]];
const BROWN_SH = '#6e4a32';
const rollWin = (kit, x, y, w, h, down, col = BROWN_SH) => { // finestra con la tapparella in legno (davanti al muro)
  kit.box('glass', '#2a343c', x - w / 2, x + w / 2, y, y + h, 0.0, 0.02); kit.box('matte', '#e8e6e0', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.07, y, 0, 0.08);
  kit.box('slats', col, x - w / 2, x + w / 2, y + h * (1 - down), y + h, 0.02, 0.04); kit.box('matte', '#e4e2dc', x - w / 2 - 0.04, x + w / 2 + 0.04, y + h, y + h + 0.22, 0, 0.06);
  for (const s of [-1, 1]) kit.box('matte', '#8a8e90', x + s * (w / 2 + 0.02) - 0.02, x + s * (w / 2 + 0.02) + 0.02, y, y + h, 0, 0.05); // guide
};
function shopBlock(kit, bd, ctx) {
  const r = mulberry(5353);
  // ---- corpo centrale (D10), due piani e tetto a padiglione
  { const E = edgeFrames(D10), H = 7.1, gh = 3.7;
    for (const e of E) { kit.base = e.M; const L = e.L; const y0 = e.i === 2 ? 3.95 : e.i === 0 ? 4.65 : 0; // a nord lo showroom, a sud quello basso
      kit.box('plaster', '#f2f1ec', 0, L, y0, H, -0.25, 0); kit.box('matte', '#e6e4de', -0.05, L + 0.05, H - 0.25, H, 0, 0.1); }
    { const e = E[1]; kit.base = e.M; const L = e.L; // ovest su via Pascoli (x da nord)
      kit.box('matte', '#d8d6d0', 0, L, gh - 0.1, gh + 0.1, 0, 0.12);
      kit.box('metal', '#a9acad', 0.6, 3.6, 0.02, 2.9, 0, 0.06); for (let y = 0.2; y < 2.9; y += 0.12) kit.box('metal', '#8f9293', 0.6, 3.6, y, y + 0.02, 0.06, 0.07);
      kit.box('matte', '#5a3a26', 4.3, 5.9, 0, 2.5, 0.0, 0.05); kit.box('glass', '#3a4650', 4.5, 5.7, 1.0, 2.3, 0.05, 0.06); kit.box('metal', '#c9cdd0', 5.6, 5.65, 1.0, 1.4, 0.06, 0.12); // portoncino
      { const g = new THREE.ConeGeometry(1.35, 0.42, 4, 1); g.rotateY(Math.PI / 4); g.scale(1.25, 1, 0.75); g.translate(5.1, 2.95, 0.55); kit.add('roof', g, '#7a4a32'); kit.box('matte', '#6a4030', 3.9, 6.3, 2.62, 2.74, 0, 1.05); } // pensilina
      glassBay(kit, 6.4, 9.6, 0.15, 2.85, '#8d9297', 1.6); kit.box('metal', '#a9acad', 10.2, 13.6, 0.02, 2.9, 0, 0.06); for (let y = 0.2; y < 2.9; y += 0.12) kit.box('metal', '#8f9293', 10.2, 13.6, y, y + 0.02, 0.06, 0.07);
      kit.box('matte', '#f7f7f4', 6.3, 13.6, 2.98, 3.5, 0, 0.12);
      ctx.sign(e, 9.9, 3.24, 0.13, 6.8, 0.48, 'CAMINETTI & STUFE', { bg: '#f7f7f4', fg: '#3a2a22', font: 'bold 56px Arial' });
      kit.box('matte', '#d23a1a', 6.6, 7.05, 3.02, 3.46, 0.13, 0.14);
      for (const [x, d] of [[1.8, 0.5], [6.5, 0.85], [10.3, 0.2], [13.6, 0.6]]) rollWin(kit, x, gh + 0.95, 1.3, 1.45, d);
      kit.box('metal', '#8f9293', L - 0.3, L - 0.2, 0, H - 0.2, 0.04, 0.14);
      for (const x of [3.95, 10.0]) { kit.box('matte', '#8a6a4a', x - 0.3, x + 0.3, 0, 0.55, 0.3, 0.9); const g = new THREE.IcosahedronGeometry(0.45, 1); g.scale(1, 1.3, 1); g.translate(x, 1.05, 0.6); kit.add('leaf', g, '#4a6a34'); } // vasi
    }
    { const e = E[2]; kit.base = e.M; for (const [x, d] of [[3.0, 0.3], [7.0, 1.0], [11.5, 0.5]]) rollWin(kit, x, 4.65, 1.2, 1.4, d); kit.box('glass', '#2a343c', 13.5, 15.0, 4.0, 6.3, -0.12, -0.1); kit.box('slats', BROWN_SH, 13.5, 15.0, 5.9, 6.3, -0.09, -0.07); } // verso la terrazza
    { const e = E[3]; kit.base = e.M; for (const [x, d] of [[2.5, 1], [6.5, 0.4], [10.5, 0.7], [13.5, 1]]) { rollWin(kit, x, gh + 0.95, 1.2, 1.4, d); rollWin(kit, x, 1.0, 1.2, 1.3, 1); } }
    kit.base = new THREE.Matrix4();
    hipRoof(kit, 'roof', '#9a5a44', obb(D10.map(W)), H + 0.25, { eave: 0.9, pitch: 0.32 });
    flatCap(kit, 'dark', '#4a3f38', D10.map(W), H - 0.02);
  }
  // ---- showroom d'angolo (D7): vetrate su via Marconi, insegna, terrazza con parapetto e pergola
  { const E = edgeFrames(D7), H = 3.95;
    for (const e of E) { if (e.i === 0) continue; kit.base = e.M; const L = e.L;
      kit.box('plaster', '#f2f1ec', 0, L, 0, H + 1.0, -0.25, 0);
      kit.box('matte', '#e6e4de', -0.05, L + 0.05, H + 0.95, H + 1.05, -0.3, 0.08);
      if (e.i === 1) { kit.box('glass', '#34404a', 0.2, L - 0.2, 0.1, 2.9, 0, 0.04); continue; }
      if (e.i === 2) { glassBay(kit, 0.4, L - 0.5, 0.1, 2.95, '#6a6e72', 2.2);
        kit.box('matte', '#f7f7f4', 0.2, L - 0.2, 3.05, 3.85, 0, 0.14); kit.box('matte', '#4a2a22', L * 0.5 - 3.4, L * 0.5 + 3.4, 3.15, 3.75, 0.14, 0.16);
        ctx.sign(e, L * 0.5, 3.45, 0.17, 6.4, 0.5, 'ARREDAMENTI', { bg: '#4a2a22', fg: '#f0e6d8', font: 'bold 58px Arial' });
        for (const x of [2.8, L - 3.2]) { kit.box('matte', '#4a2a22', x - 1.0, x + 1.0, 3.3, 3.6, 0.14, 0.16); }
        continue; }
      glassBay(kit, 0.5, L * 0.55, 0.1, 2.9, '#6a6e72', 2.0); kit.box('dark', '#5a5e62', L * 0.7, L * 0.7 + 1.1, 0, 2.3, 0, 0.05);
    }
    kit.base = new THREE.Matrix4(); flatCap(kit, 'matte', '#b9a596', D7.map(W), H + 0.03);
    // pergola in legno sulla terrazza con i vasi
    const c = D7.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]), q = edgeFrames(D7)[2];
    kit.base = q.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, H, 0));
    for (const x of [4, 7.5, 11]) for (const z of [-1.0, -4.2]) kit.box('matte', '#6a4a30', x - 0.08, x + 0.08, 0, 2.5, z - 0.08, z + 0.08);
    for (const z of [-1.0, -4.2]) kit.box('matte', '#6a4a30', 3.8, 11.2, 2.4, 2.55, z - 0.08, z + 0.08);
    for (let x = 4; x <= 11; x += 0.6) kit.box('matte', '#7a5a3a', x - 0.04, x + 0.04, 2.55, 2.65, -4.5, -0.7);
    for (let i = 0; i < 14; i++) { const g = new THREE.IcosahedronGeometry(0.35 + r() * 0.3, 1); g.translate(4 + r() * 7, 2.6 + r() * 0.3, -0.8 - r() * 3.6); kit.add('leaf', g, ['#4f7a34', '#5f8a3a', '#3f6a2c'][i % 3]); } // vite sulla pergola
    for (const x of [2.0, 12.6, 14.5]) { kit.box('matte', '#b0603a', x - 0.3, x + 0.3, 0, 0.6, -1.2, -0.6); const g = new THREE.IcosahedronGeometry(0.5, 1); g.scale(1, 1.4, 1); g.translate(x, 1.2, -0.9); kit.add('leaf', g, '#4a7030'); }
    kit.base = new THREE.Matrix4(); void c;
  }
  // ---- showroom basso a sud (D5): telaio bianco a tre campate, vetrate, rampicante sul parapetto, fotovoltaico
  { const E = edgeFrames(D5), H = 4.6;
    for (const e of E) { if (e.i === 2) continue; kit.base = e.M; const L = e.L;
      kit.box('plaster', '#f2f1ec', 0, L, 0, H, -0.25, 0); kit.box('matte', '#e6e4de', -0.05, L + 0.05, H - 0.12, H, 0, 0.1);
      if (e.i === 1) { // ovest su via Pascoli
        for (let k = 0; k < 3; k++) { const x0 = 0.45 + k * (L - 0.9) / 3, x1 = 0.45 + (k + 1) * (L - 0.9) / 3; glassBay(kit, x0 + 0.25, x1 - 0.25, 0.1, 3.4, '#c9cdd0', 1.2); if (k === 1) { kit.box('dark', '#1e2428', (x0 + x1) / 2 - 0.8, (x0 + x1) / 2 + 0.8, 0.1, 2.4, 0.05, 0.08); } }
        for (let k = 0; k <= 3; k++) { const x = 0.45 + k * (L - 0.9) / 3; kit.box('matte', '#f6f6f2', x - 0.3, x + 0.3, 0, H - 0.4, 0, 0.3); }
        kit.box('matte', '#f6f6f2', 0.15, L - 0.15, 3.45, H - 0.3, 0, 0.32);
        for (let x = L * 0.45; x < L - 0.2; x += 0.22) { const g = new THREE.IcosahedronGeometry(0.16 + r() * 0.12, 0); g.translate(x, H - 0.2 + r() * 0.35, 0.3 + r() * 0.2); kit.add('leaf', g, ['#4f7a34', '#3f6a2c', '#6a8a3a'][Math.floor(r() * 3)]); } // glicine sul parapetto
        for (const x of [L - 1.2, L - 3.4]) for (let y = 0.2; y < H - 0.3; y += 0.32) { const g = new THREE.IcosahedronGeometry(0.13, 0); g.translate(x + Math.sin(y * 3) * 0.12, y, 0.36); kit.add('leaf', g, '#4a7030'); }
      } else { kit.box('dark', '#5a5e62', L * 0.4, L * 0.4 + 1.1, 0, 2.3, 0, 0.05); kit.box('glass', '#34404a', L * 0.65, L * 0.65 + 2.4, 1.0, 2.6, 0, 0.04); }
    }
    kit.base = new THREE.Matrix4(); flatCap(kit, 'matte', '#9a9893', D5.map(W), H - 0.1);
    const q = edgeFrames(D5)[1]; kit.base = q.M; // fotovoltaico in file sul tetto
    for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) { const g = new THREE.BoxGeometry(2.8, 0.05, 1.6); g.rotateX(-0.35); g.translate(1.6 + k * 3.0, H + 0.45, -2.5 - row * 3.4); kit.add('glass', g, '#1c2a48'); kit.box('metal', '#9aa0a5', 1.6 + k * 3.0 - 1.3, 1.6 + k * 3.0 + 1.3, H - 0.1, H + 0.3, -2.0 - row * 3.4, -1.9 - row * 3.4); }
    kit.base = new THREE.Matrix4();
  }
  bd.h = 8.6; if (bd.collider) bd.collider.height = bd.h;
}
const shopPiece = (h) => (kit, bd) => { bd.h = h; if (bd.collider) bd.collider.height = h; };

export const DS_CUSTOM = { 367675471: barBuild, 367670357: villaBuild, 367670557: superBuild, 367674487: shopBlock, 367671666: shopPiece(5.0), 367671067: shopPiece(4.6) };

// ================================================================ arredi dei lotti (chiamato da meExtras al posto del vecchio distributore)
export function distributoreLots(o, H) {
  const { kit, col, scene, planeMesh, W2, chain, ctx } = o;
  const { at, local, car } = H.streetHelpers(o);
  const r = mulberry(6262), q0 = chain.at(150), RR = Math.atan2(q0.ty, q0.tx);
  const B = local(0, 1, 0), I = () => { kit.base = new THREE.Matrix4(); };
  const solid = (s0, s1, o0, o1, h) => { const p = at((s0 + s1) / 2, 1, (o0 + o1) / 2); col.addPolygon(H.boxPolyRot(p.x, -p.y, Math.abs(s1 - s0) / 2, Math.abs(o1 - o0) / 2, RR), h); };
  const pl = (M, x, y, z, w, h, tex, rot = 0) => { const m = planeMesh(w, h, tex); m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rot)); scene.add(m); };
  const tree = (x, y, h, w, c, light = 0.55) => { addTree('broad', x, -y, h, { w, tint: leafTint(c, light) }); col.addPolygon(H.boxPolyRot(x, -y, 0.2, 0.2, 0), 3); };

  // ---- pensiline: tettoia bianca col filo rosso, marchio sugli spigoli verso la strada, pilastri rossi, isole con le colonnine
  const canopy = (sc, oc, L, D, Hc, isl) => {
    kit.base = B;
    kit.box('matte', '#f4f4f0', sc - L / 2, sc + L / 2, Hc, Hc + 0.95, oc - D / 2, oc + D / 2);
    kit.box('matte', RED, sc - L / 2 - 0.02, sc + L / 2 + 0.02, Hc + 0.62, Hc + 0.74, oc - D / 2 - 0.02, oc + D / 2 + 0.02);
    kit.box('matte', RED, sc - L / 2 - 0.02, sc + L / 2 + 0.02, Hc + 0.06, Hc + 0.11, oc - D / 2 - 0.02, oc + D / 2 + 0.02);
    kit.box('matte', '#e6e6e2', sc - L / 2 + 0.1, sc + L / 2 - 0.1, Hc - 0.03, Hc, oc - D / 2 + 0.1, oc + D / 2 - 0.1);
    for (let x = sc - L / 2 + 1.5; x < sc + L / 2 - 1; x += 3) for (const z of [oc - D / 4, oc + D / 4]) kit.box('glass', '#fbfbf2', x - 0.6, x + 0.6, Hc - 0.05, Hc - 0.03, z - 0.3, z + 0.3); // plafoniere
    for (const sx of [-1, 1]) pl(B, sc + sx * (L / 2 - 0.9), Hc + 0.47, oc - D / 2 - 0.03, 0.9, 0.9, roundel(), Math.PI);
    pl(B, sc + L / 2 + 0.03, Hc + 0.47, oc - D / 2 + 0.9, 0.9, 0.9, roundel(), Math.PI / 2);
    for (const iz of isl) {
      const z = oc + iz, x0 = sc - L / 2 + 2.2, x1 = sc + L / 2 - 2.2;
      kit.box('matte', '#c9c5bb', x0, x1, 0, 0.18, z - 0.6, z + 0.6);                                       // isola
      for (const x of [x0, x1]) { const g = new THREE.CylinderGeometry(0.6, 0.6, 0.18, 14); g.translate(x, 0.09, z); kit.base = B; kit.add('matte', g, '#c9c5bb'); }
      for (const x of [x0 + 0.5, x1 - 0.5]) { kit.box('matte', RED, x - 0.19, x + 0.19, 0.18, Hc, z - 0.19, z + 0.19); kit.box('matte', '#a81a22', x - 0.24, x + 0.24, 0.18, 0.5, z - 0.24, z + 0.24); }
      for (const x of [x0 - 0.35, x1 + 0.35]) { const g = new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8); g.translate(x, 0.45, z); kit.base = B; kit.add('matte', g, '#d8d8d4'); for (const y of [0.3, 0.7]) kit.box('matte', RED, x - 0.085, x + 0.085, y, y + 0.12, z - 0.085, z + 0.085); } // paracolpi
      for (const xc of [sc - L / 5, sc + L / 5]) { // colonnina: corpo bianco, testa rossa, display, pistole, tubi
        kit.box('matte', '#f2f2ee', xc - 0.55, xc + 0.55, 0.18, 1.95, z - 0.28, z + 0.28);
        kit.box('matte', RED, xc - 0.56, xc + 0.56, 1.65, 2.05, z - 0.29, z + 0.29);
        kit.box('matte', '#d8d8d4', xc - 0.56, xc + 0.56, 2.05, 2.35, z - 0.2, z + 0.2);
        for (const sz of [-1, 1]) {
          kit.box('glass', '#1e2a30', xc - 0.3, xc + 0.3, 1.15, 1.5, z + sz * 0.28, z + sz * 0.3);
          kit.box('matte', '#3a3c3e', xc - 0.15, xc + 0.15, 0.85, 1.0, z + sz * 0.28, z + sz * 0.31);
          for (const [k, c] of [[-0.42, '#2a8a3a'], [0.42, '#1e1e1e']]) { kit.box('matte', c, xc + k - 0.06, xc + k + 0.06, 0.95, 1.3, z + sz * 0.28, z + sz * 0.36); const g = new THREE.TorusGeometry(0.42, 0.018, 4, 10, Math.PI); g.rotateZ(Math.PI); g.translate(xc + k, 1.35, z + sz * 0.42); kit.base = B; kit.add('dark', g, '#1a1a1a'); }
        }
      }
      { const xb = x1 - 1.4; kit.box('metal', '#5a5e60', xb - 0.25, xb + 0.25, 0.18, 1.1, z - 0.2, z + 0.2); kit.box('matte', '#2a6a3a', xb - 0.26, xb + 0.26, 0.9, 1.0, z - 0.21, z + 0.21); kit.box('metal', '#8d9297', xb + 0.35, xb + 0.45, 0.18, 1.3, z - 0.05, z + 0.05); kit.box('matte', '#e6e6e2', xb + 0.3, xb + 0.5, 1.0, 1.35, z - 0.15, z + 0.15); } // cestino e carta
      for (const x of [x0 + 0.5, x1 - 0.5]) solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3, Hc);
      solid(x0, x1, z - 0.6, z + 0.6, 0.9);
    }
    I();
  };
  canopy(191, 12.5, 17, 10, 4.9, [-2.3, 2.3]);   // pensilina grande davanti
  canopy(163, 22.5, 14, 8.5, 4.7, [-1.9, 1.9]);  // seconda pensilina, verso via Leopardi
  // ---- tre pennoni senza bandiera davanti alla pensilina grande
  kit.base = B;
  for (const s of [179.2, 180.8, 182.4]) { const g = new THREE.CylinderGeometry(0.05, 0.08, 11, 8); g.translate(s, 5.5, 7.2); kit.add('metal', g, '#c9cdd0'); const b = new THREE.SphereGeometry(0.1, 8, 6); b.translate(s, 11.05, 7.2); kit.add('metal', b, '#d8dcdf'); kit.box('matte', '#b8b4aa', s - 0.25, s + 0.25, 0, 0.12, 6.95, 7.45); solid(s - 0.15, s + 0.15, 7.05, 7.35, 11); }
  // ---- officina bassa dietro la pensilina grande: serrande grigie, porta vetrata, tetto a padiglione in lamiera bruna
  { const s0 = 180.5, s1 = 192.5, o0 = 18.6, o1 = 28.5, Hh = 4.0; kit.base = B;
    kit.box('plaster', WHITE, s0, s1, 0, Hh, o0, o1);
    kit.box('matte', RED, s0 - 0.03, s1 + 0.03, Hh - 0.45, Hh - 0.33, o0 - 0.03, o1 + 0.03);
    kit.box('matte', '#8f8d88', s0 - 0.02, s1 + 0.02, 0, 0.14, o0 - 0.02, o1 + 0.02);
    for (const a of [s0 + 1.0, s0 + 4.6]) { kit.box('metal', '#a9acad', a, a + 3.1, 0.02, 3.1, o0 - 0.06, o0); for (let y = 0.15; y < 3.1; y += 0.12) kit.box('metal', '#8f9293', a, a + 3.1, y, y + 0.02, o0 - 0.07, o0 - 0.06); }
    kit.box('glass', '#2e3a42', s0 + 8.4, s0 + 9.6, 0.05, 2.3, o0 - 0.04, o0); kit.box('glass', '#2e3a42', s0 + 10.0, s0 + 11.4, 1.0, 2.3, o0 - 0.04, o0);
    I(); const pts = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, of]) => { const p = at(s, 1, of); return [p.x, -p.y]; });
    hipRoof(kit, 'roof', '#8a5440', obb(pts), Hh + 0.12, { eave: 0.45, pitch: 0.24 }); I();
    solid(s0, s1, o0, o1, Hh + 1.2);
    ctx.sign({ M: B.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, o0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)) }, -(s0 + 6.2), Hh - 0.75, 0.02, 2.2, 0.36, 'OFFICINA', { bg: '#f4f4f0', fg: RED, font: 'bold 60px Arial' });
  }
  // ---- autolavaggio giallo in fondo verso via Leopardi: tettoia su montanti, portale con le spazzole, gettoniera
  { const sc = 147, oc = 27.5; kit.base = B;
    for (const x of [-4.8, 4.8]) for (const z of [-3.4, 3.4]) { kit.box('metal', '#e8c020', sc + x - 0.15, sc + x + 0.15, 0, 4.3, oc + z - 0.15, oc + z + 0.15); solid(sc + x - 0.2, sc + x + 0.2, oc + z - 0.2, oc + z + 0.2, 4.3); }
    kit.box('matte', '#e8c020', sc - 5.1, sc + 5.1, 4.3, 4.95, oc - 3.7, oc + 3.7); kit.box('matte', '#f2f2ee', sc - 5.12, sc + 5.12, 4.45, 4.75, oc - 3.72, oc + 3.72);
    for (const x of [-1.6, 1.6]) kit.box('metal', '#e8c020', sc + x - 0.2, sc + x + 0.2, 0, 3.4, oc - 2.4, oc + 2.4); // portale
    kit.box('metal', '#e8c020', sc - 1.8, sc + 1.8, 3.2, 3.6, oc - 2.4, oc + 2.4);
    for (const z of [-1.3, 1.3]) { const g = new THREE.CylinderGeometry(0.42, 0.42, 2.9, 10); g.translate(sc, 1.75, oc + z); kit.add('matte', g, '#2a5aa8'); }
    { const g = new THREE.CylinderGeometry(0.4, 0.4, 2.6, 10); g.rotateX(Math.PI / 2); g.translate(sc, 2.9, oc); kit.add('matte', g, '#3a6ac0'); }
    for (const z of [-2.3, 2.3]) kit.box('metal', '#8d9297', sc - 4.5, sc + 4.5, 0, 0.08, oc + z - 0.05, oc + z + 0.05); // binari
    kit.box('matte', '#c9c5bb', sc - 4.6, sc + 4.6, 0, 0.04, oc - 2.9, oc + 2.9);
    kit.box('metal', '#9aa0a5', sc + 5.6, sc + 6.3, 0, 1.6, oc - 3.0, oc - 2.5); kit.box('matte', '#e8c020', sc + 5.58, sc + 6.32, 1.2, 1.6, oc - 3.02, oc - 2.48); solid(sc + 5.6, sc + 6.3, oc - 3.0, oc - 2.5, 1.6); // gettoniera
    for (const x of [sc - 7, sc + 7.5]) { kit.box('metal', '#2a5aa8', x - 0.25, x + 0.25, 0, 1.4, oc - 0.2, oc + 0.2); kit.box('matte', '#e8c020', x - 0.26, x + 0.26, 1.1, 1.4, oc - 0.21, oc + 0.21); solid(x - 0.25, x + 0.25, oc - 0.2, oc + 0.2, 1.4); } // aspirapolvere
    I();
    pl(B, sc, 4.62, oc - 3.75, 4.4, 0.32, txt('AUTOLAVAGGIO', '#f2f2ee', '#2a2a28', 'bold 60px Arial', 512, 40), Math.PI);
  }
  // ---- deposito bianco lungo via Pascoli, dietro il bar
  { const c = [515.7, 393.7], u = [-0.187, 0.982], v = [0.982, 0.187], L = 15, Wd = 7, Hd = 3.3;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(v[1], v[0])).setPosition(c[0], 0, -c[1]); // x verso est, z verso sud
    kit.box('plaster', WHITE, -Wd / 2, Wd / 2, 0, Hd, -L / 2, L / 2); kit.box('matte', RED, -Wd / 2 - 0.03, Wd / 2 + 0.03, Hd - 0.4, Hd - 0.28, -L / 2 - 0.03, L / 2 + 0.03); kit.box('matte', '#ecebe6', -Wd / 2 - 0.05, Wd / 2 + 0.05, Hd, Hd + 0.15, -L / 2 - 0.05, L / 2 + 0.05);
    for (const z of [-4.5, 0, 4.5]) { kit.box('metal', '#a9acad', -Wd / 2 - 0.06, -Wd / 2, 0.02, 2.6, z - 1.4, z + 1.4); for (let y = 0.15; y < 2.6; y += 0.12) kit.box('metal', '#8f9293', -Wd / 2 - 0.07, -Wd / 2 - 0.06, y, y + 0.02, z - 1.4, z + 1.4); }
    I(); col.addPolygon(H.boxPolyRot(c[0], -c[1], Wd / 2, L / 2, Math.atan2(v[1], v[0])), Hd + 0.2); void u;
  }
  // ---- lagerstroemie fiorite nella striscia d'erba e davanti ai negozi
  for (const s of [158, 171.5, 186, 203, 237]) { // chioma verde e grappoli rosa in cima
    const p = at(s, 1, W2 + 1.3), h = 4.2 + r() * 0.8; tree(p.x, p.y, h, 0.7, '#5e8a3a', 0.6);
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 0.25 + r() * 1.0, g = new THREE.IcosahedronGeometry(0.06 + r() * 0.07, 0); g.translate(p.x + Math.cos(a) * d, h * 0.62 + r() * h * 0.38, -p.y + Math.sin(a) * d); kit.add('leaf', g, ['#e070a0', '#d85a8e', '#f08ab4'][i % 3]); }
  }
  // ---- angolo con via Pascoli: palo rosso col cassonetto del bar, cartellone bianco, cartello giallo d'indicazione
  { const [x, y] = [510.6, 433.2]; kit.base = new THREE.Matrix4().makeRotationY(RR).setPosition(x, 0, -y);
    kit.box('matte', RED, -0.13, 0.13, 0, 5.6, -0.13, 0.13); kit.box('matte', '#f4f4f0', -0.08, 0.08, 4.3, 5.8, -0.6, 0.6); kit.box('matte', RED, -0.09, 0.09, 5.8, 5.95, -0.62, 0.62);
    for (const sx of [-1, 1]) pl(kit.base, sx * 0.085, 5.05, 0, 1.1, 1.4, vtext('BAR', '#f4f4f0', RED), sx * Math.PI / 2);
    I(); col.addPolygon(H.boxPolyRot(x, -y, 0.2, 0.2, 0), 5.6);
  }
  { const [x, y] = [513.4, 435.6], rot = RR + 0.5; kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    for (const sx of [-1.3, 1.3]) kit.box('metal', '#8d9297', sx - 0.06, sx + 0.06, 0, 4.2, -0.06, 0.06);
    kit.box('matte', '#f6f6f4', -1.6, 1.6, 2.1, 4.2, -0.08, 0.08); kit.box('metal', '#b8bcbf', -1.65, 1.65, 2.05, 4.25, -0.11, -0.08);
    I(); col.addPolygon(H.boxPolyRot(x, -y, 1.6, 0.15, rot), 4.2);
    const p = [512.2, 436.6]; kit.base = new THREE.Matrix4().makeRotationY(RR + 2.2).setPosition(p[0], 0, -p[1]);
    kit.box('metal', '#8d9297', -0.04, 0.04, 0, 3.1, -0.04, 0.04); kit.box('matte', '#f2cf2e', -0.05, 1.5, 2.3, 2.75, 0.05, 0.08);
    pl(kit.base, 0.72, 2.52, 0.09, 1.5, 0.4, txt('ZONA ARTIGIANALE', '#f2cf2e', '#1e1e1e', 'bold 46px Arial', 512, 128));
    I(); col.addPolygon(H.boxPolyRot(p[0], -p[1], 0.1, 0.1, 0), 3);
  }
  // ---- barriere rosse davanti alla palazzina dei negozi
  for (let s = 232; s < 252; s += 2) { kit.base = local(s, 1, W2 + 2.0); for (const x of [-0.7, 0.7]) kit.box('metal', '#c8202a', x - 0.04, x + 0.04, 0, 0.9, -0.04, 0.04); kit.box('metal', '#c8202a', -0.74, 0.74, 0.86, 0.94, -0.04, 0.04); kit.box('matte', '#f2f2ee', -0.7, 0.7, 0.55, 0.62, -0.045, 0.045); }
  I();
  // ---- villa di fronte: muretto grigio in cemento e siepe alta di lauro a cuscini (s 190-221, lato nord-ovest)
  kit.base = B;
  { const z0 = -(W2 + 2.9), z1 = -(W2 + 2.6); kit.box('matte', '#8f9194', 190, 221, 0, 0.85, z0, z1); kit.box('matte', '#9c9ea0', 190, 221, 0.85, 0.9, z0 - 0.02, z1 + 0.02); solid(190, 221, -(W2 + 2.9), -(W2 + 2.6), 1.2);
    for (let s = 190.3; s < 220.7;) { const l = 2.2 + r() * 2.4, s1 = Math.min(220.7, s + l); hedgeBox(kit, s, s1, 0.5, 3.0 + r() * 0.9, -(W2 + 5.4 + r() * 0.6), -(W2 + 2.95 - r() * 0.25), 'laurel'); s = s1; } }
  I();
  // ---- supermercato: totem blu verso via Carducci
  { const [x, y] = [545.5, 487.5]; kit.base = new THREE.Matrix4().makeRotationY(RR).setPosition(x, 0, -y);
    kit.box('matte', BLUE, -0.45, 0.45, 0.6, 7.6, -0.18, 0.18); kit.box('matte', '#8d9297', -0.55, 0.55, 0, 0.6, -0.28, 0.28);
    for (const sz of [-1, 1]) pl(kit.base, 0, 4.1, sz * 0.185, 0.75, 6.6, vtext('SUPERMERCATO', BLUE, '#ffffff'), sz < 0 ? Math.PI : 0);
    I(); col.addPolygon(H.boxPolyRot(x, -y, 0.5, 0.25, RR), 7.6);
  }
  // ---- auto al rifornimento
  car(187.5, 1, 12.5); car(160.5, 1, 22.5);
  I();
}
