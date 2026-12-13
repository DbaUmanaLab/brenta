// Texture del patronato e del fianco del Duomo: intonaco vecchio, legno a spina di pesce, lastre, lapidi, meridiana, murales della scala.
// Tutto disegnato qui su canvas: nessuna fotografia, testi generici o illeggibili.
import * as THREE from 'three';
import { mulberry } from './landmarks.js';

export const cv = (w, h, draw, rep = false) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; return t;
};
const blot = (g, x, y, R, c) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); };

// intonaco vecchio del patronato: ocra rosata con chiazze, fascia arancio in basso, la parte della scala quasi bianca
export const oldWall = (L) => cv(2048, 1314, (g, w, h) => {
  const r = mulberry(505), S = w / L, Y = (y) => h - y * S, xs = 5.3 * S; // xs: pluviale fra scala e portone
  g.fillStyle = '#f2c8a0'; g.fillRect(0, 0, w, h);
  { const q = g.createLinearGradient(0, 0, xs, 0); q.addColorStop(0, '#e9dfcf'); q.addColorStop(0.8, '#ebe0cd'); q.addColorStop(1, '#ecd9b8'); g.fillStyle = q; g.fillRect(0, 0, xs, h); }
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, left = x < xs; blot(g, x, y, 30 + r() * 130, r() < 0.5 ? (left ? 'rgba(206,170,120,.16)' : 'rgba(214,148,84,.2)') : (left ? 'rgba(255,252,244,.3)' : 'rgba(250,232,196,.26)')); }
  // rappezzo arancio attorno alla finestrella e al portone, zoccolo arancio
  g.fillStyle = 'rgba(236,160,86,.75)'; g.beginPath(); g.moveTo(xs, Y(2.9)); for (let i = 0; i <= 14; i++) g.lineTo(xs + i * 0.1 * S, Y(2.75 + Math.sin(i * 1.3) * 0.12 + r() * 0.1)); g.lineTo(xs + 1.4 * S, Y(0)); g.lineTo(xs, Y(0)); g.fill();
  g.fillStyle = 'rgba(233,150,84,.8)'; g.beginPath(); g.moveTo(9.8 * S, Y(0)); for (let i = 0; i <= 30; i++) g.lineTo((9.8 + i * 0.105) * S, Y(0.36 + i * 0.006 + r() * 0.03)); g.lineTo(w, Y(0)); g.fill();
  // umidità che sale, colature sotto i davanzali, crepe e scrostature
  for (let i = 0; i < 40; i++) blot(g, r() * w, Y(r() * 0.5), 20 + r() * 70, 'rgba(110,84,58,.16)');
  for (const x of [10.75, 5.95, 1.95]) for (let k = 0; k < 9; k++) { const x0 = (x - 0.5 + r()) * S, q = g.createLinearGradient(0, Y(5), 0, Y(3 + r())); q.addColorStop(0, 'rgba(96,72,48,.28)'); q.addColorStop(1, 'rgba(96,72,48,0)'); g.fillStyle = q; g.fillRect(x0, Y(5), 2 + r() * 8, 2 * S); }
  g.lineCap = 'round'; for (let i = 0; i < 38; i++) { g.strokeStyle = `rgba(92,66,44,${0.2 + r() * 0.3})`; g.lineWidth = 0.8 + r() * 1.4; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo((x += (r() - 0.5) * 34), (y += r() * 34)); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.fillStyle = 'rgba(206,176,138,.8)'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, R = 5 + r() * 15; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); }
  for (let i = 0; i < 30000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,56,34,.09)' : 'rgba(255,248,232,.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
});

// legno a spina di pesce: tavole inclinate (dir 1: colmo al centro; -1: al contrario), con venature, nodi e chiodi
function woodPlanks(g, w, h, { step, slope, dir = 1, base = [164, 92, 50], seed = 3 }) {
  const r = mulberry(seed);
  for (const side of [-1, 1]) {
    g.save(); g.beginPath(); g.rect(side < 0 ? 0 : w / 2, 0, w / 2, h); g.clip();
    const rise = (w / 2) * slope, e = side < 0 ? 0 : w, X = (t) => (side < 0 ? t * w / 2 : w / 2 + t * w / 2);
    for (let y = -rise - step; y < h + rise + step; y += step) {
      const v = 0.88 + r() * 0.24, yo = (x) => y + dir * Math.abs(x - w / 2) * slope;
      const path = () => { g.beginPath(); g.moveTo(e, yo(e)); g.lineTo(w / 2, yo(w / 2)); g.lineTo(w / 2, yo(w / 2) + step); g.lineTo(e, yo(e) + step); g.closePath(); };
      path(); g.fillStyle = `rgb(${base.map((c) => c * v | 0).join(',')})`; g.fill();
      g.save(); path(); g.clip();
      for (let k = 0; k < 16; k++) { // venature lungo la tavola
        const q = r() * step, a = r() * 0.6, b = a + 0.3 + r() * 0.7; g.strokeStyle = r() < 0.6 ? `rgba(44,18,6,${0.12 + r() * 0.3})` : `rgba(220,140,84,${0.08 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 1.8;
        g.beginPath(); for (let t = a; t <= b; t += 0.1) g.lineTo(X(t), yo(X(t)) + q + Math.sin(t * 17 + k) * 1.4); g.stroke();
      }
      if (r() < 0.6) { const t = r(); g.fillStyle = 'rgba(40,16,6,.6)'; g.beginPath(); g.ellipse(X(t), yo(X(t)) + step * (0.3 + r() * 0.4), 5, 3, 0, 0, 7); g.fill(); }
      g.restore();
      for (const [d, c, l] of [[0, 'rgba(20,8,3,.85)', 2.4], [2.5, 'rgba(232,160,104,.25)', 1]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(X(0), yo(X(0)) + d); g.lineTo(X(1), yo(X(1)) + d); g.stroke(); }
      g.fillStyle = 'rgba(24,14,10,.8)'; for (const t of [0.04, 0.5, 0.96]) for (const q of [0.28, 0.72]) { g.beginPath(); g.arc(X(t), yo(X(t)) + step * q, 1.7, 0, 7); g.fill(); }
    }
    g.restore();
  }
}
export const gateTex = () => cv(1024, 1088, (g, w, h) => { // portone, 3,2 × 3,4 m
  woodPlanks(g, w, h, { step: 62, slope: 0.17, seed: 11 });
  const S = w / 3.2;
  for (const [y0, y1, a, b] of [[h * 0.55, h, 0, 0.5], [0, h * 0.3, 0.45, 0]]) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(28,12,4,${a})`); q.addColorStop(1, `rgba(28,12,4,${b})`); g.fillStyle = q; g.fillRect(0, y0, w, y1 - y0); } // più scuro in basso e sotto l'arco
  g.strokeStyle = '#150803'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); // battuta fra le ante
  const x0 = w / 2 + 0.2 * S, x1 = x0 + 0.86 * S, y0 = h - 2.12 * S, y1 = h - 0.16 * S; // porticina ritagliata nell'anta destra
  g.lineWidth = 5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.strokeStyle = 'rgba(230,160,110,.35)'; g.lineWidth = 1.5; g.strokeRect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10);
});
export const doorTex = (base, seed) => cv(512, 1024, (g, w, h) => {
  woodPlanks(g, w, h, { step: 58, slope: 0.42, dir: -1, base, seed }); g.strokeStyle = '#150803'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.strokeRect(2, 2, w - 4, h - 4);
});
export const slatDoorTex = () => cv(512, 1120, (g, w, h) => { // anta esterna del Duomo: listelli scuri quasi orizzontali, consumati
  const r = mulberry(8); g.fillStyle = '#2a1710'; g.fillRect(0, 0, w, h);
  for (let y = -40; y < h; y += 46) {
    const v = 0.8 + r() * 0.5; g.fillStyle = `rgb(${96 * v | 0},${56 * v | 0},${40 * v | 0})`; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 34); g.lineTo(w, y + 70); g.lineTo(0, y + 36); g.fill();
    for (let k = 0; k < 9; k++) { const q = r() * 34; g.strokeStyle = r() < 0.6 ? 'rgba(20,8,4,.4)' : 'rgba(190,130,96,.25)'; g.lineWidth = 0.8 + r() * 1.8; g.beginPath(); g.moveTo(0, y + q); g.lineTo(w, y + 34 + q + (r() - 0.5) * 3); g.stroke(); }
  }
});
export const slabTex = (c, seed) => cv(1024, 1024, (g, w, h) => { // lastre di pietra a correre (1024 px = 4 m)
  const r = mulberry(seed); g.fillStyle = '#3c3530'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 12; j++) {
    const y = j * h / 12, off = r() * w, cuts = []; let x = 0; while (x < w - 190) { x += 120 + r() * 130; cuts.push(Math.min(x, w)); } cuts[cuts.length - 1] = w;
    let a = 0; for (const b of cuts) { const v = 0.82 + r() * 0.34, t = (r() - 0.5) * 12; g.fillStyle = `rgb(${c[0] * v + t | 0},${c[1] * v | 0},${c[2] * v - t | 0})`; for (const dx of [off, off - w]) g.fillRect(a + dx + 2, y + 2, b - a - 4, h / 12 - 4); a = b; }
  }
  for (let i = 0; i < 26000; i++) { g.fillStyle = r() < 0.55 ? 'rgba(24,18,14,.14)' : 'rgba(255,246,232,.1)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
  for (let i = 0; i < 40; i++) blot(g, 80 + r() * (w - 160), 80 + r() * (h - 160), 16 + r() * 60, 'rgba(26,20,16,.22)');
}, true);
export const plaqueTex = (w, h, lines, seed, frame = true) => cv(w, h, (g) => { // lapide: righe incise, illeggibili
  const r = mulberry(seed); g.fillStyle = '#ded7c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) blot(g, r() * w, r() * h, 10 + r() * 60, r() < 0.5 ? 'rgba(160,146,120,.2)' : 'rgba(255,252,244,.3)');
  if (frame) { g.strokeStyle = 'rgba(120,108,88,.7)'; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18); }
  for (let i = 0; i < lines; i++) { const y = h * 0.16 + (h * 0.66 * i) / Math.max(1, lines - 1), m = w * (0.1 + r() * 0.1); g.fillStyle = 'rgba(92,78,60,.75)'; let x = m; while (x < w - m) { const l = 5 + r() * 24; g.fillRect(x, y, l, Math.max(2, h * 0.28 / lines)); x += l + 5; } }
});
export const sundialTex = () => cv(512, 560, (g, w, h) => { // meridiana sul fianco del Duomo
  const r = mulberry(21); g.fillStyle = '#e6ebf0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) blot(g, r() * w, r() * h, 20 + r() * 90, 'rgba(176,190,206,.3)'); g.strokeStyle = '#8f9aa6'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
  const X = w / 2, Y = 120; g.lineWidth = 2; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.fillStyle = '#5d6a78';
  ['VIII', 'IX', 'X', 'XI', 'XII', 'I', 'II', 'III', 'IV'].forEach((t, i) => {
    const a = Math.PI * (0.94 - (i / 8) * 0.88), c = Math.cos(a), s = Math.sin(a), L = Math.min(196 / Math.max(0.001, Math.abs(c)), 350 / Math.max(0.001, s));
    g.strokeStyle = 'rgba(80,94,112,.8)'; g.beginPath(); g.moveTo(X + c * 46, Y + s * 46); g.lineTo(X + c * L, Y + s * L); g.stroke(); g.fillText(t, X + c * (L + 6), Math.min(h - 26, Y + s * L + 26));
  });
  g.fillStyle = '#3b5f9a'; g.beginPath(); g.arc(X, Y, 34, 0, 7); g.fill(); g.fillStyle = '#e8c65a'; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, R = k % 2 ? 15 : 28; g.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); } g.fill();
});
export const plateTex = () => cv(512, 352, (g, w, h) => { // targa d'ottone accanto al portone
  const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#d9bd7a'); q.addColorStop(0.5, '#b8944c'); q.addColorStop(1, '#d4b670'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a4f22'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#3a2810'; g.textAlign = 'center'; g.font = 'bold 66px Georgia'; g.fillText('PATRONATO', w / 2, 122, w - 60); g.font = '40px Georgia'; g.fillText('bar · sala giochi', w / 2, 196); g.fillText('aperto di giorno', w / 2, 262);
  for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
});

// ---------------------------------------------------------------- murales della scala
const INK = '#1a1210';
const shape = (g, c, pts, smooth = true, lw = 5) => { // contorno per punti, morbido o a spigoli
  g.beginPath(); const n = pts.length, P = (i) => pts[(i + n) % n], m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (smooth) { g.moveTo(...m(P(-1), P(0))); for (let i = 0; i < n; i++) g.quadraticCurveTo(...P(i), ...m(P(i), P(i + 1))); } else pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  if (c) { g.closePath(); g.fillStyle = c; g.fill(); } g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke();
};
const limb = (g, c, pts, w, lw = 5) => { g.lineCap = g.lineJoin = 'round'; for (const [s, k] of [[INK, w + lw * 2], [c, w]]) { g.strokeStyle = s; g.lineWidth = k; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } };
const head = (g, c, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); };
const flames = (g, w, h, y0, amp, seed) => {
  const r = mulberry(seed); g.beginPath(); g.moveTo(0, h); g.lineTo(0, y0);
  for (let x = 0; x < w;) { const d = 12 + r() * 22; g.quadraticCurveTo(x + d * 0.2, y0 - amp * 0.2, x + d * 0.65, y0 - amp * (0.5 + r() * 0.6)); g.quadraticCurveTo(x + d * 0.75, y0 - amp * 0.1, x + d, y0 + r() * 8); x += d; }
  g.lineTo(w, h); g.fillStyle = '#23803c'; g.fill(); g.strokeStyle = '#1a6630'; g.lineWidth = 3; g.stroke();
};
const grainy = (g, w, h, seed) => { const r = mulberry(seed); for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(50,20,0,.06)' : 'rgba(255,240,210,.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };

export const SIDE_W = 4.3, SIDE_H = 3.5, FRONT_W = 1.5, FRONT_H = 3.45; // metri
export const muralSide = () => cv(SIDE_W * 240, SIDE_H * 240, (g, w, h) => { // bambino, ragazzo, uomo che camminano su fondo arancio
  const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#e79a3a'); q.addColorStop(0.5, '#ea9030'); q.addColorStop(1, '#ee9a20'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  const r = mulberry(4); for (let i = 0; i < 60; i++) blot(g, r() * w, r() * h, 40 + r() * 120, r() < 0.5 ? 'rgba(200,104,24,.16)' : 'rgba(255,190,90,.16)');
  flames(g, w, h, h - 78, 34, 9);
  { // bambino che corre
    const x = 205, y = h - 62;
    limb(g, '#3b3230', [[x - 6, y - 128], [x - 50, y - 84], [x - 96, y - 74]], 24); limb(g, '#b02a26', [[x - 100, y - 78], [x - 112, y - 56]], 13);
    limb(g, '#3b3230', [[x + 4, y - 126], [x + 36, y - 74], [x + 48, y - 22]], 24); limb(g, '#b02a26', [[x + 48, y - 16], [x + 72, y - 14]], 14);
    limb(g, '#eadfbf', [[x - 6, y - 196], [x - 50, y - 190], [x - 62, y - 158]], 17); limb(g, '#a52824', [[x - 62, y - 152], [x - 64, y - 146]], 13);
    shape(g, '#eadfbf', [[x - 28, y - 218], [x + 32, y - 214], [x + 26, y - 164], [x + 16, y - 110], [x - 30, y - 114], [x - 26, y - 166]]);
    limb(g, '#eadfbf', [[x + 18, y - 198], [x + 46, y - 176], [x + 72, y - 206]], 17); limb(g, '#a52824', [[x + 73, y - 212], [x + 74, y - 218]], 14); head(g, '#a52824', x + 14, y - 246, 27, 30);
  }
  { // ragazzo con lo zaino
    const x = 520, y = h - 40;
    limb(g, '#a62c28', [[x - 4, y - 208], [x - 12, y - 108], [x - 48, y - 18]], 34); limb(g, '#a62c28', [[x + 12, y - 208], [x + 22, y - 108], [x + 34, y - 18]], 34); for (const [a, b] of [[x - 50, y - 4], [x + 40, y - 6]]) limb(g, '#efe2c4', [[a, b], [a + 30, b + 2]], 15);
    limb(g, '#efe9dc', [[x + 4, y - 380], [x + 2, y - 350]], 16);
    shape(g, '#5a504c', [[x - 32, y - 368], [x + 34, y - 364], [x + 42, y - 296], [x + 36, y - 192], [x - 28, y - 192], [x - 30, y - 290]]); shape(g, '#453c3a', [[x - 18, y - 356], [x + 10, y - 300], [x - 4, y - 214], [x - 62, y - 204], [x - 88, y - 250], [x - 64, y - 308]]);
    limb(g, '#5a504c', [[x + 2, y - 330], [x + 4, y - 270], [x + 20, y - 216]], 19); limb(g, '#efe2c4', [[x + 22, y - 206], [x + 26, y - 200]], 13); head(g, '#f0eadb', x + 6, y - 414, 35, 42);
  }
  { // uomo con la borsa
    const x = 845, y = h - 46;
    limb(g, '#ecc868', [[x - 6, y - 222], [x - 18, y - 118], [x - 48, y - 36]], 36); limb(g, '#3b322f', [[x - 58, y - 20], [x - 36, y - 10]], 17); limb(g, '#ecc868', [[x + 14, y - 222], [x + 10, y - 118], [x + 14, y - 26]], 36); limb(g, '#3b322f', [[x + 8, y - 4], [x + 42, y - 4]], 18);
    shape(g, '#1c1716', [[x - 112, y - 208], [x - 22, y - 190], [x - 34, y - 92], [x - 128, y - 118]], false, 6); shape(g, null, [[x - 84, y - 204], [x - 78, y - 226], [x - 52, y - 220], [x - 50, y - 198]], false, 7);
    limb(g, '#b02a2a', [[x + 22, y - 356], [x + 44, y - 296], [x + 66, y - 250]], 20); limb(g, '#3b322f', [[x + 70, y - 240], [x + 84, y - 232]], 13); limb(g, '#4a403c', [[x + 6, y - 410], [x + 4, y - 380]], 17);
    shape(g, '#b23030', [[x - 34, y - 398], [x + 38, y - 396], [x + 40, y - 320], [x + 30, y - 210], [x - 38, y - 208], [x - 34, y - 310]]); limb(g, '#b23030', [[x - 12, y - 366], [x - 26, y - 296], [x - 46, y - 232]], 21); limb(g, '#3b322f', [[x - 50, y - 222], [x - 58, y - 212]], 14); head(g, '#4a403c', x + 10, y - 440, 31, 38);
  }
  grainy(g, w, h, 5);
});
export const muralFront = () => cv(FRONT_W * 400, FRONT_H * 400, (g, w, h) => { // arcobaleno e la coppia col neonato
  const C = ['#b34a86', '#7a4a98', '#4a50a4', '#3d86c6', '#3f9a44', '#8cbc30', '#f0d23a', '#f0a02a', '#e0562c', '#c23030'], b = 168;
  g.save(); g.translate(0, h); g.rotate(-0.5); C.forEach((c, i) => { g.fillStyle = c; g.fillRect(-900, -1330 + i * b - (i ? 0 : 900), 2600, b + 2 + (i ? 0 : 900)); }); g.fillStyle = C[9]; g.fillRect(-900, -1330 + 10 * b, 2600, 900); g.restore();
  flames(g, w, h, h - 110, 70, 14);
  g.fillStyle = '#55405f'; g.fillRect(w * 0.22, h * 0.115, w * 0.54, 44); g.fillStyle = '#20161f'; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.fillRect(w * 0.235 + i * w * 0.0435, h * 0.12 + j * 20, 15, 12); // griglia d'aerazione
  const y = h - 40;
  // lui
  limb(g, '#45383a', [[206, y - 560], [196, y - 300], [190, y - 60]], 66, 7); limb(g, '#45383a', [[280, y - 560], [282, y - 300], [276, y - 60]], 66, 7); for (const x of [186, 274]) limb(g, '#7a2222', [[x - 8, y - 14], [x + 10, y - 2]], 36, 7);
  limb(g, '#7a2a22', [[238, y - 990], [238, y - 930]], 38, 7); shape(g, '#e9c860', [[128, y - 910], [214, y - 968], [306, y - 956], [346, y - 880], [334, y - 700], [330, y - 530], [150, y - 530], [142, y - 720]], true, 8);
  head(g, '#7a2a22', 240, y - 1046, 52, 68); g.fillStyle = INK; g.beginPath(); g.moveTo(180, y - 1070); for (let k = 0; k <= 10; k++) g.lineTo(180 + k * 12, y - 1112 - (k % 2 ? 40 : 14)); g.lineTo(302, y - 1070); g.quadraticCurveTo(240, y - 1104, 180, y - 1070); g.fill();
  // lei: capelli neri lunghi, vestito rosso scuro
  for (const x of [372, 442]) { limb(g, '#1c1716', [[x, y - 170], [x, y - 50]], 34, 6); limb(g, '#ecd49a', [[x - 2, y - 20], [x + 4, y - 4]], 30, 6); }
  shape(g, INK, [[406, y - 1090], [476, y - 1050], [492, y - 930], [468, y - 838], [344, y - 838], [322, y - 930], [336, y - 1050]]);
  limb(g, '#ecd49a', [[406, y - 935], [406, y - 884]], 34, 6); shape(g, '#8e1f2c', [[332, y - 884], [402, y - 908], [478, y - 884], [510, y - 800], [488, y - 600], [520, y - 330], [524, y - 116], [400, y - 96], [292, y - 116], [300, y - 340], [332, y - 600], [314, y - 780]], true, 8);
  head(g, '#ecd49a', 406, y - 978, 44, 60); g.fillStyle = INK; g.beginPath(); g.moveTo(356, y - 960); g.quadraticCurveTo(350, y - 1060, 406, y - 1062); g.quadraticCurveTo(462, y - 1060, 456, y - 960); g.quadraticCurveTo(446, y - 1012, 406, y - 1016); g.quadraticCurveTo(366, y - 1012, 356, y - 960); g.fill();
  limb(g, '#8e1f2c', [[484, y - 800], [500, y - 690], [420, y - 668]], 44, 7); limb(g, '#e9c860', [[160, y - 860], [176, y - 700], [330, y - 690]], 46, 7); limb(g, '#7a2a22', [[348, y - 694], [372, y - 700]], 28, 6);
  g.save(); g.translate(424, y - 730); g.rotate(-0.45); head(g, '#f1ece2', 0, 0, 62, 34); head(g, '#e0b890', 38, -2, 20, 20); g.restore();
  g.fillStyle = '#c79a4a'; g.fillRect(w * 0.84, h * 0.56, 80, 56); g.strokeStyle = '#6a4a1a'; g.lineWidth = 3; g.strokeRect(w * 0.84, h * 0.56, 80, 56); g.fillStyle = '#5a3f18'; for (let k = 0; k < 4; k++) g.fillRect(w * 0.84 + 10, h * 0.56 + 10 + k * 11, 60 - k * 7, 3);
  grainy(g, w, h, 6);
});
