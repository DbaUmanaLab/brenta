// Texture di via Chiesa a est della pizzeria: intonaci vecchi, grezzi e macchiati, lastricati, insegne.
// Scritte generiche: nessun nome commerciale reale.
import { cv } from './patronatotex.js';
import { mulberry } from './landmarks.js';

const blot = (g, x, y, R, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
const drip = (g, x, y, w, l, c, a) => { const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, l); };
const grain = (g, w, h, n, r, a = 0.08) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(60,48,32,${a})` : `rgba(255,250,236,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const patch = (g, r, x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); const n = 26; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 0.68 + r() * 0.5; g.lineTo(x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k); } g.fill(); };
const crack = (g, r, x, y, l, a = -1.2) => { g.strokeStyle = 'rgba(70,52,36,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < l; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 12; y -= Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); };
// mattoni a vista dentro una chiazza irregolare
const bricks = (g, r, x, y, w, h, bw = 30, bh = 9) => {
  g.save(); g.beginPath(); const n = 24; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 0.65 + r() * 0.55; g.lineTo(x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k); } g.clip();
  g.fillStyle = '#b3a48c'; g.fillRect(x - w, y - h, 2 * w, 2 * h); for (let j = 0, v = y - h * 0.7; v < y + h * 0.7; v += bh + 2, j++) for (let u = x - w * 0.7 - (j % 2) * bw / 2; u < x + w * 0.7; u += bw + 2) { g.fillStyle = ['#b5654a', '#a85a42', '#c07858', '#9c5540', '#bb8468'][Math.floor(r() * 5)]; g.fillRect(u, v, bw, bh); } g.restore();
};

/** tinta neutra chiara con macchie, aloni e colature: si colora coi vertici (14 × 7 m) */
export const stainTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(601); g.fillStyle = '#f0ece4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) blot(g, r() * w, r() * h, 50 + r() * 190, r() < 0.5 ? '255,252,244' : '176,164,144', 0.12);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; for (let k = 0; k < 4; k++) blot(g, x + r() * 40, y + r() * 30, 7 + r() * 15, '255,253,246', 0.16); }
  for (let i = 0; i < 130; i++) drip(g, r() * w, r() < 0.6 ? 0 : r() * h * 0.6, 2 + r() * 8, h * (0.08 + r() * 0.3), '112,100,80', 0.04 + r() * 0.09);
  const b = g.createLinearGradient(0, h * 0.86, 0, h); b.addColorStop(0, 'rgba(104,96,76,0)'); b.addColorStop(1, 'rgba(98,92,74,.34)'); g.fillStyle = b; g.fillRect(0, h * 0.86, w, h * 0.14); grain(g, w, h, 26000, r, 0.06);
}, true);

/** fronte della vecchia casa a tre piani (11 × 8,9 m): due terzi crema, un terzo rosa sbiadito */
export const oldFrontTex = () => cv(2048, 1656, (g, w, h) => {
  const r = mulberry(602), S = w / 11, X = 7.15 * S, Y = (m) => h - m * S; g.fillStyle = '#efe2c2'; g.fillRect(0, 0, X, h); g.fillStyle = '#ecd2bf'; g.fillRect(X, 0, w - X, h);
  for (let i = 0; i < 90; i++) { const x = r() * w; blot(g, x, r() * h, 60 + r() * 180, x < X ? (r() < 0.5 ? '250,240,214' : '204,182,140') : (r() < 0.45 ? '226,168,150' : '244,232,216'), 0.22); }
  for (let i = 0; i < 16; i++) patch(g, r, X + r() * (w - X), r() * h, 80 + r() * 240, 40 + r() * 120, `rgba(240,230,212,${0.3 + r() * 0.4})`);
  g.fillStyle = 'rgba(244,236,220,.8)'; for (const y of [6.3, 3.2]) g.fillRect(X, Y(y), w - X, 0.22 * S); // marcapiani chiari
  for (let i = 0; i < 46; i++) patch(g, r, r() * w, h - r() * r() * h * 0.28, 40 + r() * 170, 20 + r() * 90, r() < 0.6 ? 'rgba(222,208,178,.85)' : 'rgba(184,170,142,.7)'); // intonaco che si stacca in basso
  bricks(g, r, 5.2 * S, Y(1.25), 0.95 * S, 0.5 * S, 28, 10); patch(g, r, 5.2 * S, Y(1.5), 150, 60, 'rgba(246,238,220,.9)'); bricks(g, r, 10.4 * S, Y(0.4), 0.8 * S, 0.5 * S, 28, 10);
  for (let i = 0; i < 18; i++) crack(g, r, r() * w, h * (0.35 + r() * 0.6), 8 + r() * 20, r() * 6);
  for (let i = 0; i < 160; i++) drip(g, r() * w, r() < 0.5 ? 0 : r() * h * 0.7, 2 + r() * 7, h * (0.05 + r() * 0.22), '96,80,56', 0.05 + r() * 0.12);
  const b = g.createLinearGradient(0, h * 0.9, 0, h); b.addColorStop(0, 'rgba(100,90,66,0)'); b.addColorStop(1, 'rgba(92,86,66,.5)'); g.fillStyle = b; g.fillRect(0, h * 0.9, w, h * 0.1); grain(g, w, h, 34000, r);
});

/** casa in sasso rosa e bianca, scrostata, coi legni a vista (8,2 × 6 m) */
export const pinkStoneTex = () => cv(2048, 1500, (g, w, h) => {
  const r = mulberry(603); g.fillStyle = '#eadfce'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) patch(g, r, r() * w, r() * h * 0.62, 80 + r() * 260, 40 + r() * 130, ['rgba(230,182,158,.5)', 'rgba(236,200,178,.6)', 'rgba(242,232,216,.7)', 'rgba(216,160,134,.35)'][i % 4]);
  for (let i = 0; i < 40; i++) patch(g, r, r() * w, h * (0.6 + r() * 0.4), 80 + r() * 240, 40 + r() * 130, ['rgba(246,242,232,.8)', 'rgba(206,194,172,.6)', 'rgba(228,214,196,.7)'][i % 3]);
  for (const y of [0.18, 0.3, 0.42, 0.55, 0.68]) { g.fillStyle = 'rgba(150,118,90,.32)'; for (let x = 0; x < w; x += 60 + r() * 120) g.fillRect(x, h * y + r() * 8, 40 + r() * 130, 4 + r() * 5); } // correnti orizzontali
  for (let i = 0; i < 7; i++) bricks(g, r, r() * w, h * (0.2 + r() * 0.75), 60 + r() * 150, 30 + r() * 70, 34, 11);
  for (let i = 0; i < 6; i++) { const x = r() * w; patch(g, r, x, h * 0.4, 40, h * 0.5, 'rgba(176,168,154,.55)'); }
  for (let i = 0; i < 26; i++) crack(g, r, r() * w, h * (0.2 + r() * 0.8), 8 + r() * 20, r() * 6); for (let i = 0; i < 110; i++) drip(g, r() * w, r() * h * 0.5, 2 + r() * 8, h * (0.1 + r() * 0.3), '90,74,54', 0.05 + r() * 0.14);
  const b = g.createLinearGradient(0, h * 0.88, 0, h); b.addColorStop(0, 'rgba(80,74,56,0)'); b.addColorStop(1, 'rgba(76,72,56,.6)'); g.fillStyle = b; g.fillRect(0, h * 0.88, w, h * 0.12); grain(g, w, h, 34000, r);
});

/** intonaco a sbriccio grigio, ruvido (1024 px = 4 m) */
export const roughTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(604); g.fillStyle = '#b4a996'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) blot(g, r() * w, r() * h, 60 + r() * 160, r() < 0.5 ? '206,196,176' : '130,120,104', 0.22);
  for (let i = 0; i < 24000; i++) { const x = r() * w, y = r() * h, s = 1.5 + r() * 3.5; g.fillStyle = 'rgba(64,56,46,.3)'; g.fillRect(x + 1, y + 2, s, s); g.fillStyle = r() < 0.5 ? 'rgba(212,202,184,.55)' : 'rgba(164,152,134,.6)'; g.fillRect(x, y, s, s * 0.8); }
  for (let i = 0; i < 5; i++) patch(g, r, r() * w, h * (0.7 + r() * 0.3), 120 + r() * 160, 60 + r() * 100, 'rgba(206,198,184,.7)');
}, true);

/** rasatura grezza della casa in costruzione: spatolate chiare (1024 px = 5 m) */
export const rawTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(605); g.fillStyle = '#c2bba9'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) blot(g, r() * w, r() * h, 60 + r() * 170, r() < 0.5 ? '214,208,192' : '168,160,144', 0.28);
  for (let i = 0; i < 150; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate((r() - 0.5) * 0.7 + (r() < 0.4 ? 1.5 : 0)); g.fillStyle = `rgba(228,223,210,${0.1 + r() * 0.26})`; g.fillRect(0, 0, 40 + r() * 150, 2 + r() * 9); g.restore(); }
  for (let i = 0; i < 10; i++) patch(g, r, r() * w, r() * h, 20 + r() * 50, 12 + r() * 40, 'rgba(236,232,222,.6)'); grain(g, w, h, 16000, r);
}, true);

/** muro diroccato (14 × 3,4 m): intonaco beige, fasce di mattoni scoperti a ovest, crepe, umido */
export const ruinTex = () => cv(2048, 512, (g, w, h) => {
  const r = mulberry(606), S = w / 14; g.fillStyle = '#d8ccb4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) blot(g, r() * w, r() * h, 40 + r() * 130, r() < 0.5 ? '236,228,208' : '160,146,120', 0.26);
  for (const [x, y, a, b] of [[0.9, 0.35, 2.6, 0.7], [2.6, 0.5, 1.6, 0.5], [2.8, 1.9, 1.5, 1.1], [1.3, 2.3, 1.1, 0.8], [4.2, 2.9, 0.8, 0.9], [2.1, 3.1, 1.6, 0.5]]) bricks(g, r, x * S, y * S, a * S, b * S, 34, 9);
  for (let i = 0; i < 26; i++) patch(g, r, r() * w, r() * h, 40 + r() * 140, 20 + r() * 60, r() < 0.5 ? 'rgba(230,220,200,.6)' : 'rgba(176,164,140,.5)'); for (let i = 0; i < 22; i++) crack(g, r, r() * w, h * (0.3 + r() * 0.7), 8 + r() * 18, r() * 6);
  for (let i = 0; i < 90; i++) drip(g, r() * w, 0, 3 + r() * 10, h * (0.2 + r() * 0.5), '70,62,46', 0.06 + r() * 0.16); const b = g.createLinearGradient(0, h * 0.72, 0, h); b.addColorStop(0, 'rgba(80,76,56,0)'); b.addColorStop(1, 'rgba(76,72,54,.6)'); g.fillStyle = b; g.fillRect(0, h * 0.72, w, h * 0.28); grain(g, w, h, 18000, r);
});

/** lastricato a opera incerta, porfido grigio-bruno (1024 px = 3 m) */
export const flagTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(607), n = 7, P = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) P.push([(i + 0.15 + r() * 0.7) * w / n, (j + 0.15 + r() * 0.7) * h / n, 92 + r() * 46, r()]);
  const s = 4, m = w / s, I = g.createImageData(m, m); // celle di Voronoi periodiche a un quarto di risoluzione
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let a = 1e9, b = 1e9, k = null; for (const p of P) { let dx = Math.abs(p[0] - x * s), dy = Math.abs(p[1] - y * s); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; k = p; } else if (d < b) b = d; } const e = b - a < 9, v = e ? 168 : k[2], o = (y * m + x) * 4; I.data[o] = v + (e ? 0 : 8 * k[3]); I.data[o + 1] = v - (e ? 6 : 4 + 4 * k[3]); I.data[o + 2] = v - (e ? 18 : 10); I.data[o + 3] = 255; }
  const c = document.createElement('canvas'); c.width = c.height = m; c.getContext('2d').putImageData(I, 0, 0); g.drawImage(c, 0, 0, w, h); for (let i = 0; i < 60; i++) blot(g, r() * w, r() * h, 20 + r() * 70, r() < 0.5 ? '60,52,46' : '190,176,158', 0.16); grain(g, w, h, 16000, r, 0.12);
}, true);

/** lastre di ghiaino lavato scuro, 40 cm (1024 px = 1,6 m) */
export const slabTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(608); g.fillStyle = '#5e5b57'; g.fillRect(0, 0, w, h); for (let i = 0; i < 15000; i++) { const v = 88 + r() * 120, s = 2 + r() * 5; g.fillStyle = `rgba(${v},${v - 3},${v - 9},.8)`; g.beginPath(); g.ellipse(r() * w, r() * h, s, s * 0.7, r() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(70,66,60,.9)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * 256 - 3, 0, 6, h); g.fillRect(0, k * 256 - 3, w, 6); } for (let i = 0; i < 10; i++) blot(g, r() * w, r() * h, 60 + r() * 120, '50,46,42', 0.3);
}, true);

/** mattoni chiari dai toni arancio e beige, giunti sabbia: si colorano coi vertici (1024 px = 1,6 m) */
export const brickTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(610); g.fillStyle = '#d9cfbe'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 24; j++) for (let i = -1; i < 7; i++) { const y = j * h / 24, x = (i + (j % 2) / 2) * w / 6.0; if (i === 6 && j % 2) continue; const k = r(), c = [[244, 206, 182], [236, 192, 164], [250, 220, 196], [226, 178, 152], [242, 212, 178]][Math.floor(k * 5)]; for (const dx of [0]) { g.fillStyle = `rgb(${c})`; g.fillRect(x + dx + 3, y + 3, w / 6 - 7, h / 24 - 7); g.fillStyle = 'rgba(120,70,44,.16)'; g.fillRect(x + 3, y + h / 24 - 8, w / 6 - 7, 4); for (let n = 0; n < 5; n++) { g.fillStyle = r() < 0.5 ? 'rgba(130,80,56,.16)' : 'rgba(255,240,224,.22)'; g.fillRect(x + 6 + r() * 120, y + 5 + r() * 24, 8 + r() * 36, 2 + r() * 7); } } }
  for (let i = 0; i < 24; i++) blot(g, r() * w, r() * h, 60 + r() * 160, r() < 0.5 ? '120,90,66' : '255,246,232', 0.12); grain(g, w, h, 12000, r, 0.07);
}, true);

/** scritte e particolari: [x, y, larghezza, altezza] in pixel su 2048×1024 */
export const EST = { pizza: [0, 0, 768, 400], ferr: [768, 0, 640, 320], arr: [1408, 0, 640, 128], n69: [1408, 128, 128, 128], n71: [1536, 128, 128, 128], n75: [1664, 128, 128, 128], door: [1792, 128, 256, 384], sheet: [0, 400, 512, 384], block: [512, 400, 256, 256], lace: [768, 320, 320, 320], goods: [1088, 320, 640, 320], pack: [768, 640, 512, 256], seal: [1280, 640, 192, 256], bagA: [1472, 640, 192, 128], bagB: [1664, 640, 192, 128], bagC: [1856, 640, 192, 128], pal: [0, 784, 512, 240], meter: [1472, 768, 192, 224], stripe: [1664, 768, 256, 256], limit: [1920, 768, 128, 256] };
export const estTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(609), on = (k, f) => { const [x, y, W, H] = EST[k]; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); f(W, H); g.restore(); }; g.clearRect(0, 0, w, h);
  on('pizza', (W, H) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a3f86'; g.textAlign = 'center'; g.font = 'bold 82px Arial'; const t = 'PIZZERIA'; for (let i = 0; i < t.length; i++) { const a = (i - 3.5) * 0.17; g.save(); g.translate(W / 2 - 60 + Math.sin(a) * 420, 500 - Math.cos(a) * 400); g.rotate(a); g.fillText(t[i], 0, 0); g.restore(); } // scritta ad arco
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = 190 + i * 34 + (j % 2) * 17, y = 180 + j * 21, d = Math.hypot((x - 330) / 160, (y - 320) / 170); if (d < 1) { g.fillStyle = ['#c8503a', '#b8452f', '#d9674e'][(i + j) % 3]; g.fillRect(x, y, 31, 18); } } g.fillStyle = '#33201a'; g.beginPath(); g.arc(330, 306, 66, Math.PI, 0); g.fill(); g.fillStyle = '#e88a2c'; for (const [x, a] of [[300, 34], [328, 46], [358, 30]]) { g.beginPath(); g.moveTo(x - 14, 306); g.lineTo(x, 306 - a); g.lineTo(x + 14, 306); g.fill(); }
    for (const [x, y, R] of [[520, 320, 46], [620, 336, 42]]) { g.fillStyle = '#d9a05a'; g.beginPath(); g.ellipse(x, y, R, R * 0.5, 0, 0, 7); g.fill(); g.fillStyle = '#c23a24'; g.beginPath(); g.ellipse(x, y, R * 0.82, R * 0.38, 0, 0, 7); g.fill(); g.fillStyle = '#f2e6c4'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + (r() - 0.5) * R * 1.2, y + (r() - 0.5) * R * 0.5, 5, 0, 7); g.fill(); } } g.fillStyle = '#c8503a'; g.font = 'italic bold 34px Georgia'; g.fillText('forno a legna', W / 2 - 40, 384); });
  on('ferr', (W, H) => { g.fillStyle = '#2f6f9e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cfe0ea'; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24); g.fillStyle = '#eef4f6'; g.textAlign = 'center'; g.font = 'bold 92px Arial'; g.fillText('FERRAMENTA', W / 2, 150, W - 60); g.font = '40px Arial'; g.fillText('casalinghi · giardino · sementi', W / 2, 230, W - 70); for (let i = 0; i < 12; i++) drip(g, r() * W, 0, 10, H, '20,50,70', 0.12); });
  on('arr', (W, H) => { g.fillStyle = '#2e2f33'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d8d8d4'; g.lineWidth = 5; g.strokeRect(22, 24, 80, 80); g.fillStyle = '#e8e8e4'; g.font = 'bold 54px Arial'; g.fillText('a', 44, 82); g.font = '62px Arial'; g.fillText('arredamenti', 130, 72, 480); g.font = '24px Arial'; g.fillStyle = '#b9b9b4'; g.fillText('falegnameria e progetti su misura', 134, 106, 440); });
  for (const [k, t] of [['n69', '69'], ['n71', '71'], ['n75', '75']]) on(k, (W, H) => { g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3a3a5a'; g.lineWidth = 12; g.setLineDash(k === 'n71' ? [] : [14, 8]); g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = '#26263a'; g.textAlign = 'center'; g.font = 'italic bold 66px Georgia'; g.fillText(t, W / 2, 88); });
  on('door', (W, H) => { g.fillStyle = '#12241c'; g.fillRect(0, 0, W, H); const pn = (x, y, a, b) => { g.fillStyle = '#1d3a2d'; g.fillRect(x, y, a, b); g.strokeStyle = '#0a1611'; g.lineWidth = 5; g.strokeRect(x, y, a, b); g.strokeStyle = '#3a5f4c'; g.lineWidth = 2; g.strokeRect(x + 9, y + 9, a - 18, b - 18); g.fillStyle = '#234636'; g.fillRect(x + 16, y + 16, a - 32, b - 32); }; for (const x of [12, 134]) { pn(x, 14, 110, 120); pn(x, 150, 110, 90); pn(x, 256, 110, 114); } g.fillStyle = '#060c09'; g.fillRect(126, 0, 4, H); for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.14)' : 'rgba(120,160,140,.07)'; g.fillRect(r() * W, r() * H, 2, 10 + r() * 60); } g.fillStyle = '#c2a055'; g.beginPath(); g.arc(142, 212, 8, 0, 7); g.arc(114, 212, 6, 0, 7); g.fill(); g.fillRect(96, 244, 64, 14); g.fillStyle = '#1a1408'; g.fillRect(104, 249, 48, 4); });
  on('sheet', (W, H) => { g.fillStyle = '#dfe1df'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.6)' : 'rgba(120,124,124,.28)'; g.lineWidth = 2 + r() * 5; g.beginPath(); const x = r() * W, y = r() * H; g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 120, y + 60, x + (r() - 0.5) * 160, y + 140 + r() * 100); g.stroke(); } const b = g.createLinearGradient(0, H * 0.8, 0, H); b.addColorStop(0, 'rgba(120,108,84,0)'); b.addColorStop(1, 'rgba(116,104,80,.5)'); g.fillStyle = b; g.fillRect(0, H * 0.8, W, H * 0.2); });
  on('block', (W, H) => { g.fillStyle = '#a7a08f'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; const cell = (x, y) => { for (const [a, b] of [[10, 10], [68, 10]]) { g.beginPath(); g.moveTo(x + a + 10, y + b); g.lineTo(x + a + 38, y + b); g.quadraticCurveTo(x + a + 50, y + b + 16, x + a + 38, y + b + 32); g.lineTo(x + a + 10, y + b + 32); g.quadraticCurveTo(x + a - 2, y + b + 16, x + a + 10, y + b); g.fill(); } }; for (let j = 0; j < 5; j++) for (let i = -1; i < 3; i++) cell(i * 128 + (j % 2) * 34, j * 51); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 14; i++) blot(g, r() * W, r() * H, 40, '84,82,62', 0.3); });
  on('lace', (W, H) => { g.fillStyle = '#e6e4da'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 22) { g.fillStyle = `rgba(150,150,140,${0.12 + r() * 0.22})`; g.fillRect(x, 0, 9, H); } g.fillStyle = 'rgba(120,120,112,.3)'; for (let y = 14; y < H; y += 32) for (let x = 14 + (y % 64 ? 16 : 0); x < W; x += 32) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } });
  on('goods', (W, H) => { g.fillStyle = '#352f29'; g.fillRect(0, 0, W, H); for (let y = 60; y < H; y += 64) { g.fillStyle = '#b9b4a6'; g.fillRect(0, y, W, 5); for (let x = 6; x < W - 20;) { const k = Math.floor(r() * 6), c = ['#a8463a', '#56707f', '#d8d2c2', '#4d7660', '#c9984c', '#3a3a3e', '#8c8a84', '#a0684a', '#b9bcb8'][Math.floor(r() * 9)]; g.fillStyle = c; let a = 24;
      if (k === 0) { a = 26; for (let s = 0; s < 2; s++) { g.fillRect(x, y - 22 - s * 24, a, 21); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y - 15 - s * 24, a, 8); g.fillStyle = c; } } // barattoli
      else if (k === 1) { a = 34; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + a, y - 30); g.lineTo(x + a - 6, y); g.lineTo(x + 6, y); g.fill(); g.strokeStyle = '#8d9094'; g.lineWidth = 2; g.beginPath(); g.arc(x + a / 2, y - 30, 14, Math.PI, 0); g.stroke(); } // secchi
      else if (k === 2) { a = 52; g.fillRect(x + 8, y - 26, 28, 26); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 34, y - 10); g.lineTo(x + 50, y - 32); g.stroke(); g.beginPath(); g.arc(x + 20, y - 26, 14, Math.PI, 0); g.stroke(); } // annaffiatoi
      else if (k === 3) { a = 40; for (let s = 0; s < 4; s++) { g.fillRect(x + s * 10, y - 24, 7, 24); g.fillRect(x + s * 10 + 2, y - 32, 3, 9); } } // flaconi
      else if (k === 4) { a = 36; g.beginPath(); g.ellipse(x + 18, y - 16, 17, 16, 0, 0, 7); g.fill(); g.fillStyle = '#352f29'; g.beginPath(); g.ellipse(x + 18, y - 16, 8, 8, 0, 0, 7); g.fill(); } // rotoli di filo
      else { a = 22 + r() * 24; const b = 16 + r() * 28; g.fillRect(x, y - b, a, b); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 3, y - b + 4, a - 6, b * 0.35); } x += a + 5 + r() * 12; } } for (let x = 0; x < W; x += 160) { g.fillStyle = '#8f8a7e'; g.fillRect(x, 0, 5, H); } const b = g.createLinearGradient(0, 0, W, H); b.addColorStop(0, 'rgba(200,214,224,.34)'); b.addColorStop(0.45, 'rgba(200,214,224,.04)'); b.addColorStop(1, 'rgba(200,214,224,.24)'); g.fillStyle = b; g.fillRect(0, 0, W, H); });
  on('pack', (W, H) => { g.fillStyle = '#23201d'; g.fillRect(0, 0, W, H); g.fillStyle = '#6b5844'; g.fillRect(0, H * 0.72, W, H * 0.28); g.fillStyle = '#a49a8a'; g.fillRect(50, 120, 190, 70); g.fillStyle = '#8d8375'; g.fillRect(50, 84, 190, 44); g.fillStyle = '#5c4632'; g.fillRect(300, 140, 150, 12); g.fillRect(312, 150, 10, 62); g.fillRect(430, 150, 10, 62); g.fillStyle = '#e8d9b0'; g.beginPath(); g.moveTo(350, 96); g.lineTo(398, 96); g.lineTo(386, 60); g.lineTo(362, 60); g.fill(); g.fillRect(372, 96, 4, 44); g.fillStyle = '#cfc6b4'; g.fillRect(120, 20, 70, 46); const b = g.createLinearGradient(0, 0, W, H); b.addColorStop(0, 'rgba(196,212,224,.42)'); b.addColorStop(0.4, 'rgba(196,212,224,.06)'); b.addColorStop(0.7, 'rgba(196,212,224,.3)'); b.addColorStop(1, 'rgba(196,212,224,.08)'); g.fillStyle = b; g.fillRect(0, 0, W, H); });
  on('seal', (W, H) => { g.fillStyle = '#ece9e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(96, 84, 50, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(96, 84, 36, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(88, 58, 16, 52); g.strokeStyle = '#b3261e'; g.lineWidth = 10; g.beginPath(); g.moveTo(66, 54); g.lineTo(126, 114); g.stroke(); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 22px Arial'; g.fillText('VIETATO', 96, 172); g.fillText("L'ACCESSO", 96, 198); g.fillText('AL CANTIERE', 96, 224, 170); });
  for (const [k, a, b, t] of [['bagA', '#dfe6d8', '#5c9a3c', 'TERRICCIO'], ['bagB', '#e6ddd4', '#8c3f7a', 'CONCIME'], ['bagC', '#d9d4c8', '#c4572c', 'PELLET']]) on(k, (W, H) => { g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; g.beginPath(); g.moveTo(0, 18); g.quadraticCurveTo(W / 2, 46, W, 10); g.lineTo(W, 92); g.quadraticCurveTo(W / 2, 112, 0, 84); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 30px Arial'; g.fillText(t, W / 2, 74, W - 24); for (let i = 0; i < 14; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.1)'; g.fillRect(r() * W, 0, 4 + r() * 14, H); } });
  on('pal', (W, H) => { for (let j = 0; j < 4; j++) { g.fillStyle = ['#b98d5a', '#a87c4a', '#c29a68', '#b08552'][j]; g.fillRect(0, 10 + j * 58, W, 34); for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(90,60,30,.16)'; g.fillRect(r() * W, 10 + j * 58 + r() * 32, 30 + r() * 60, 1.5); } } g.fillStyle = '#8a643a'; for (const x of [10, 240, 468]) g.fillRect(x, 0, 34, H); });
  on('meter', (W, H) => { g.fillStyle = '#c9c8c2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8d8c86'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#4c5052'; g.fillRect(50, 30, 92, 40); g.fillStyle = '#a8a7a0'; g.fillRect(24, 100, W - 48, 4); g.fillRect(24, 120, W - 48, 4); for (let i = 0; i < 6; i++) drip(g, r() * W, 0, 10, H, '110,96,70', 0.2); });
  on('stripe', (W, H) => { for (let x = 0; x < W; x += 32) { g.fillStyle = x % 64 ? '#f0e8da' : '#c25a44'; g.fillRect(x, 0, 32, H - 30); g.beginPath(); g.arc(x + 16, H - 31, 16, 0, Math.PI); g.fill(); } for (let i = 0; i < 14; i++) drip(g, r() * W, 0, 8, H, '96,80,56', 0.12); });
  on('limit', (W) => { g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W - 2, 116); g.lineTo(2, 116); g.fillStyle = '#c3202a'; g.fill(); g.beginPath(); g.moveTo(W / 2, 30); g.lineTo(W - 24, 104); g.lineTo(24, 104); g.fillStyle = '#f6f4ee'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.moveTo(48, 98); g.lineTo(48, 82); g.lineTo(58, 68); g.lineTo(58, 54); g.moveTo(80, 98); g.lineTo(80, 82); g.lineTo(70, 68); g.lineTo(70, 54); g.stroke(); g.fillStyle = '#c3202a'; g.beginPath(); g.arc(64, 188, 60, 0, 7); g.fill(); g.fillStyle = '#f6f4ee'; g.beginPath(); g.arc(64, 188, 43, 0, 7); g.fill(); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 54px Arial'; g.fillText('30', 64, 207); });
});
