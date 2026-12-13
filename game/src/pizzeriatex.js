// Texture della pizzeria chiusa di via Chiesa e delle case vicine: intonaci guasti, tende con le lettere staccate,
// vetrine, fogli, grigliati. Scritte generiche: nessun nome commerciale reale.
import { cv } from './patronatotex.js';
import { mulberry } from './landmarks.js';

const blot = (g, x, y, R, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
const drip = (g, x, y, w, l, c, a) => { const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, l); };
const grain = (g, w, h, n, r) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,48,32,.08)' : 'rgba(255,250,236,.09)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const patch = (g, r, x, y, w, h, c) => { // stuccatura dai bordi irregolari
  g.fillStyle = c; g.beginPath(); const n = 22; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 0.72 + r() * 0.4; g.lineTo(x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k); } g.fill();
};
const crack = (g, r, x, y, l, a = -1.2) => { g.strokeStyle = 'rgba(70,52,36,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < l; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 12; y -= Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); };

/** intonaco pesca della pizzeria: stuccature bianche, colature, umidità alla base */
export const peachTex = () => cv(2048, 1400, (g, w, h) => {
  const r = mulberry(501); g.fillStyle = '#e4cba4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) blot(g, r() * w, r() * h, 60 + r() * 220, r() < 0.5 ? '255,226,180' : '196,156,104', 0.16);
  for (let i = 0; i < 9; i++) patch(g, r, r() * w, r() * h * 0.8, 60 + r() * 120, 90 + r() * 260, `rgba(240,232,214,${0.45 + r() * 0.35})`);
  for (let i = 0; i < 12; i++) crack(g, r, r() * w, h * (0.3 + r() * 0.65), 8 + r() * 22, r() * 6);
  for (let i = 0; i < 170; i++) drip(g, r() * w, r() < 0.55 ? 0 : r() * h * 0.6, 2 + r() * 9, h * (0.08 + r() * 0.3), '104,88,62', 0.05 + r() * 0.14);
  const b = g.createLinearGradient(0, h * 0.8, 0, h); b.addColorStop(0, 'rgba(92,82,58,0)'); b.addColorStop(1, 'rgba(84,78,56,.55)'); g.fillStyle = b; g.fillRect(0, h * 0.8, w, h * 0.2);
  for (let i = 0; i < 26; i++) patch(g, r, r() * w, h * (0.93 + r() * 0.07), 40 + r() * 130, 30 + r() * 90, r() < 0.6 ? 'rgba(168,156,132,.8)' : 'rgba(150,96,66,.6)'); // intonaco caduto
  grain(g, w, h, 26000, r);
}, true);

/** caseggiato grigio: muffa nera sopra, rappezzi di cemento, finestre murate (u 0–0,6 fronte; 0,6–1 fianco) */
export const sootTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(502); g.fillStyle = '#d8cfba'; g.fillRect(0, 0, w * 0.6, h); g.fillStyle = '#aaa498'; g.fillRect(w * 0.6, 0, w * 0.4, h);
  for (let i = 0; i < 150; i++) { const x = r() * w, f = x < w * 0.6, y = f ? h * (0.02 + r() * r() * 0.55) : r() * h; blot(g, x, y, 40 + r() * 150, f ? '92,84,72' : r() < 0.5 ? '70,68,64' : '196,188,172', f ? 0.34 : 0.3); }
  for (let i = 0; i < 22; i++) patch(g, r, r() * w, r() * h, 60 + r() * 170, 50 + r() * 150, r() < 0.5 ? 'rgba(214,206,188,.55)' : 'rgba(126,120,110,.5)');
  for (let i = 0; i < 16; i++) crack(g, r, r() * w, h * (0.2 + r() * 0.8), 14 + r() * 26, r() * 6);
  for (let i = 0; i < 260; i++) drip(g, r() * w, r() * h * 0.5, 2 + r() * 8, h * (0.1 + r() * 0.4), '54,50,42', 0.06 + r() * 0.2);
  const b = g.createLinearGradient(0, h * 0.82, 0, h); b.addColorStop(0, 'rgba(70,70,50,0)'); b.addColorStop(1, 'rgba(66,68,46,.6)'); g.fillStyle = b; g.fillRect(0, h * 0.82, w, h * 0.18);
  grain(g, w, h, 30000, r);
}, true);

/** blocchi di cemento a vista con rattoppi di mattoni (2048 px = 8 m, 1024 px = 4 m) */
export const blockTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(503); g.fillStyle = '#8f897c'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 20; j++) for (let i = -1; i < 21; i++) { const x = i * 102.4 + (j % 2 ? 51 : 0), y = j * 51.2, v = 150 + r() * 42; g.fillStyle = `rgb(${v + 8},${v + 2},${v - 14})`; g.fillRect(x + 2, y + 2, 98, 47); }
  for (const [x, n] of [[300, 13], [360, 8], [1500, 10]]) for (let k = 0; k < n; k++) if (r() < 0.75) { g.fillStyle = ['#b4563a', '#a44c34', '#c06a48'][k % 3]; const y = 60 + k * 70; for (let q = 0; q < 3; q++) g.fillRect(x + (q % 2) * 14, y + q * 17, 62 + r() * 24, 14); }
  for (let i = 0; i < 70; i++) blot(g, r() * w, r() * h, 60 + r() * 160, r() < 0.5 ? '226,216,196' : '80,74,60', 0.2);
  for (let i = 0; i < 90; i++) drip(g, r() * w, 0, 4 + r() * 16, h * (0.1 + r() * 0.5), '60,56,44', 0.1 + r() * 0.2);
  grain(g, w, h, 34000, r);
}, true);

/** tende a botte (2048×1024): sopra il frontone grande, sotto a sinistra il piccolo, sotto a destra il telo del dorso */
export const awningTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(504), cloth = (x, y, W, H, c) => { g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = c; g.fillRect(x, y, W, H); for (let i = 0; i < 50; i++) blot(g, x + r() * W, y + r() * H, 40 + r() * 130, r() < 0.45 ? '255,250,236' : '150,134,104', 0.16); for (let i = 0; i < W / 14; i++) drip(g, x + r() * W, y + r() * H * 0.6, 2 + r() * 8, H * (0.15 + r() * 0.5), '96,84,60', 0.06 + r() * 0.14); const b = g.createLinearGradient(0, y + H * 0.7, 0, y + H); b.addColorStop(0, 'rgba(90,78,54,0)'); b.addColorStop(1, 'rgba(86,74,50,.42)'); g.fillStyle = b; g.fillRect(x, y, W, H); };
  // lettere staccate: restano l'ombra della colla, strisce di adesivo bianco e qualche orlo rosso
  const ghost = (word, x, y, s) => { g.font = `bold ${s}px Arial`; g.textBaseline = 'alphabetic'; for (const ch of word) { const W = g.measureText(ch).width; g.fillStyle = 'rgba(176,66,42,.85)'; g.fillText(ch, x, y); g.fillStyle = 'rgba(238,231,214,.97)'; g.save(); g.beginPath(); for (let k = 0; k < 9; k++) g.lineTo(x - 4 + (W + 8) * k / 8, y - s * (0.6 + r() * 0.2)); g.lineTo(x + W + 5, y + 6); g.lineTo(x - 6, y + 4); g.fill(); g.restore(); g.strokeStyle = 'rgba(146,128,98,.55)'; g.lineWidth = 2; g.strokeRect(x - 5, y - s * 0.78, W + 9, s * 0.84); for (let k = 0; k < 5; k++) { g.fillStyle = r() < 0.5 ? 'rgba(120,98,70,.45)' : 'rgba(176,70,46,.6)'; g.fillRect(x + r() * W, y - r() * s * 0.72, 3 + r() * W * 0.3, 2 + r() * 8); } x += W + s * 0.1; } };
  cloth(0, 0, w, 512, '#e3dac3'); ghost('PIZZERIA', 560, 396, 176); g.fillStyle = '#3a2c1e'; for (const [x, y] of [[600, 262], [880, 280]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y + 12); g.lineTo(x + 18, y + 66); g.lineTo(x + 30, y + 96); g.lineTo(x + 6, y + 88); g.lineTo(x + 8, y + 40); g.fill(); } g.restore(); // strappi
  cloth(0, 512, 1024, 512, '#ddd3bb'); ghost('BAR', 270, 905, 190); g.restore();
  cloth(1024, 512, 1024, 512, '#8f8672'); for (let i = 0; i < 90; i++) blot(g, 1024 + r() * 1024, 512 + r() * 512, 20 + r() * 80, r() < 0.7 ? '52,50,42' : '176,166,140', 0.4); for (let k = 0; k <= 6; k++) { g.fillStyle = 'rgba(50,46,38,.5)'; g.fillRect(1024 + k * 170, 512, 5, 512); } g.restore();
});

/** perlinato e arredo in fondo alla veranda */
export const woodTex = () => cv(1024, 512, (g, w, h) => {
  const r = mulberry(505); for (let x = 0; x < w; x += 32) { const v = 0.8 + r() * 0.3; g.fillStyle = `rgb(${168 * v | 0},${124 * v | 0},${76 * v | 0})`; g.fillRect(x, 0, 31, h); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(90,56,26,.25)'; g.fillRect(x + r() * 30, 0, 1.5, h); } if (r() < 0.5) blot(g, x + 16, r() * h, 12, '70,40,18', 0.6); g.fillStyle = '#4a3018'; g.fillRect(x + 31, 0, 1, h); }
  for (let i = 0; i < 24; i++) blot(g, r() * w, h * (0.6 + r() * 0.4), 40 + r() * 90, '40,34,26', 0.35);
}, true);

/** ringhiera lavorata del condominio: volute su bacchette (256 px = 0,5 m) */
export const scrollTex = () => cv(256, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 15; g.beginPath(); for (const x of [0, w]) { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke(); g.lineWidth = 11; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, 490); g.bezierCurveTo(128 + s * 6, 360, 128 + s * 96, 330, 128 + s * 78, 250); g.arc(128 + s * 46, 250, 32, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI * 1.4 : Math.PI * 1.6, s < 0 ? false : true); g.stroke(); g.beginPath(); g.arc(128 + s * 44, 120, 36, 0, 6.3); g.stroke(); }
  g.beginPath(); g.moveTo(128, 20); g.lineTo(128, 490); g.stroke();
}, true);

/** atlante dei dettagli: [x, y, larghezza, altezza] in pixel su 2048×1024 */
export const MISC = { grille: [0, 0, 512, 256], closed: [512, 0, 256, 256], rent: [768, 0, 384, 256], news: [1152, 0, 384, 256], tag: [1536, 0, 512, 256], sun: [0, 256, 768, 384], hair: [768, 256, 640, 384], gate: [1408, 256, 384, 384], mirror: [1792, 256, 256, 256], valA: [0, 640, 768, 96], valB: [768, 640, 640, 96], ac: [1408, 640, 256, 192], broken: [0, 768, 512, 256], park: [1792, 512, 192, 256] };
export const miscTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(506), on = (k, f) => { const [x, y, W, H] = MISC[k]; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); f(W, H); g.restore(); }; g.clearRect(0, 0, w, h);
  on('grille', (W, H) => { g.fillStyle = '#4e281c'; g.fillRect(0, 0, W, H); for (let j = -1; j < 8; j++) for (let i = -1; i < 18; i++) { if (r() < 0.05) continue; const x = i * 32 + (j % 2 ? 16 : 0), y = j * 37; g.strokeStyle = ['#b4563c', '#a04a34', '#c06848'][(i + j + 9) % 3]; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y + 37); g.quadraticCurveTo(x + 2, y + 6, x + 16, y); g.quadraticCurveTo(x + 30, y + 6, x + 32, y + 37); g.stroke(); } });
  on('closed', (W, H) => { g.fillStyle = '#d8cfa8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) blot(g, r() * W, r() * H, 60, '150,116,60', 0.25); g.fillStyle = '#4c4438'; g.textAlign = 'center'; g.font = 'bold 54px Arial'; g.fillText('CHIUSO', W / 2, 104); g.font = '22px Arial'; g.fillText('per cessata', W / 2, 150); g.fillText('attività', W / 2, 180); });
  on('rent', (W, H) => { g.fillStyle = '#d79a5c'; g.fillRect(0, 0, W, H); g.fillStyle = '#f0e2c6'; g.fillRect(14, 14, W - 28, H - 28); g.fillStyle = '#b4613a'; g.textAlign = 'center'; g.font = 'bold 72px Arial'; g.fillText('AFFITTASI', W / 2, 112, W - 50); g.fillStyle = '#8a7a62'; g.font = '30px Arial'; g.fillText('locale commerciale', W / 2, 164); g.fillRect(90, 192, W - 180, 5); for (let i = 0; i < 14; i++) blot(g, r() * W, r() * H, 70, '236,220,186', 0.4); });
  on('news', (W, H) => { for (let k = 0; k < 7; k++) { g.save(); g.translate(k * 60 + r() * 20, r() * 20); g.rotate((r() - 0.5) * 0.12); g.fillStyle = ['#c9bc94', '#d2c6a2', '#bdae84'][k % 3]; g.fillRect(0, -10, 110, 280); g.fillStyle = 'rgba(60,54,44,.5)'; g.fillRect(8, 10, 92, 14); for (let y = 34; y < 240; y += 8) for (const c of [8, 42, 76]) g.fillRect(c, y, 26 + r() * 4, 3); g.restore(); } });
  on('tag', (W, H) => { g.strokeStyle = 'rgba(38,40,60,.85)'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(40, 190); g.bezierCurveTo(60, 20, 120, 40, 110, 170); g.bezierCurveTo(150, 30, 190, 60, 180, 180); g.bezierCurveTo(230, 190, 270, 60, 220, 80); g.bezierCurveTo(180, 110, 240, 220, 300, 160); g.lineTo(330, 70); g.lineTo(350, 190); g.bezierCurveTo(400, 120, 440, 60, 480, 110); g.moveTo(60, 222); g.lineTo(450, 206); g.stroke(); for (const x of [112, 226, 352]) { g.lineWidth = 4; g.beginPath(); g.moveTo(x, 190); g.lineTo(x, 226 + r() * 26); g.stroke(); } });
  on('sun', (W, H) => { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, '#a9a2a6'); q.addColorStop(0.5, '#d4cdd0'); q.addColorStop(1, '#9d949c'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(94,74,150,.8)'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 130); g.quadraticCurveTo(150, 40, 260, 0); g.moveTo(0, 170); g.quadraticCurveTo(190, 60, 330, 0); g.moveTo(W, 260); g.quadraticCurveTo(620, 330, 520, H); g.stroke(); g.lineWidth = 4; g.strokeStyle = 'rgba(80,70,84,.6)'; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(330 + k * 16, 70); g.bezierCurveTo(440 + k * 20, 120, 300 + k * 24, 230, 420 + k * 22, 340); } g.stroke(); g.strokeStyle = '#4e3f8e'; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); });
  on('hair', (W, H) => { g.fillStyle = '#4a3a38'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 18) { g.fillStyle = `rgba(214,170,164,${0.3 + r() * 0.35})`; g.fillRect(x, 0, 11, H); } g.fillStyle = '#c2262c'; g.fillRect(0, H - 108, W, 74); g.fillStyle = '#f6efe8'; g.textAlign = 'center'; g.font = 'italic bold 52px Georgia'; g.fillText('Parrucchiera', W / 2, H - 54); g.strokeStyle = '#e6c9c4'; g.lineWidth = 5; g.beginPath(); g.ellipse(W / 2, 130, 120, 60, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(250,240,236,.75)'; g.font = 'italic 40px Georgia'; g.fillText('unisex', W / 2, 143); });
  on('gate', (W, H) => { g.fillStyle = '#23211e'; g.fillRect(0, 0, W, H); g.fillStyle = '#cdbb86'; for (let k = 0; k <= 4; k++) g.fillRect(k * (W - 20) / 4, 0, 20, H); for (let x = 12; x < W; x += 30) g.fillRect(x, 0, 6, H); for (const y of [0, 70, 190, H - 18]) g.fillRect(0, y, W, 16); });
  on('mirror', (W, H) => { g.fillStyle = '#c8501e'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); const q = g.createLinearGradient(0, 20, 0, 236); q.addColorStop(0, '#b9cad6'); q.addColorStop(0.5, '#d9dcd6'); q.addColorStop(0.55, '#6c6a64'); q.addColorStop(1, '#8c8982'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 102, 0, 7); g.fill(); g.fillStyle = '#b58f60'; g.fillRect(150, 92, 54, 46); g.fillStyle = '#d8cfae'; g.fillRect(56, 100, 50, 36); });
  for (const [k, t] of [['valA', 'ABBRONZATURA'], ['valB', 'ESTETICA']]) on(k, (W, H) => { g.fillStyle = '#a88e62'; g.fillRect(0, 0, W, H - 20); for (let x = 0; x < W; x += 48) { g.beginPath(); g.arc(x + 24, H - 22, 22, 0, Math.PI); g.fill(); } for (let i = 0; i < 20; i++) drip(g, r() * W, 0, 6 + r() * 20, H * 0.7, '70,52,30', 0.25); g.fillStyle = '#7c2f28'; g.textAlign = 'center'; g.font = 'bold 52px Arial'; g.fillText(t, W / 2, 58, W - 60); });
  on('ac', (W, H) => { g.fillStyle = '#d6d1c4'; g.fillRect(0, 0, W, H); g.fillStyle = '#3c3b38'; g.beginPath(); g.arc(96, 98, 74, 0, 7); g.fill(); g.strokeStyle = '#b9b4a8'; g.lineWidth = 4; for (let k = 10; k < 76; k += 13) { g.beginPath(); g.arc(96, 98, k, 0, 7); g.stroke(); } g.strokeStyle = 'rgba(90,80,62,.6)'; g.strokeRect(2, 2, W - 4, H - 4); for (let i = 0; i < 10; i++) drip(g, r() * W, r() * 90, 6, 90, '120,72,34', 0.4); });
  on('broken', (W, H) => { g.strokeStyle = 'rgba(236,242,244,.85)'; for (let k = 0; k < 17; k++) { const a = k / 17 * 6.283 + r() * 0.3, l = 60 + r() * 190; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(200, 120); g.lineTo(200 + Math.cos(a) * l * 0.5 + r() * 10, 120 + Math.sin(a) * l * 0.5); g.lineTo(200 + Math.cos(a + 0.1) * l, 120 + Math.sin(a + 0.1) * l); g.stroke(); } for (const R of [22, 52]) { g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; g.lineTo(200 + Math.cos(a) * R * (0.8 + r() * 0.5), 120 + Math.sin(a) * R * (0.8 + r() * 0.5)); } g.closePath(); g.stroke(); } g.fillStyle = '#15130f'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; g.lineTo(200 + Math.cos(a) * (10 + r() * 14), 120 + Math.sin(a) * (10 + r() * 14)); } g.fill(); g.fillStyle = 'rgba(206,178,120,.9)'; g.save(); g.translate(200, 120); g.rotate(0.5); g.fillRect(-150, -13, 300, 22); g.rotate(1.3); g.fillRect(-100, -11, 210, 20); g.restore(); });
  on('park', (W, H) => { g.fillStyle = '#f0f0ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d56a5'; g.beginPath(); g.arc(96, 88, 62, 0, 7); g.fill(); g.strokeStyle = '#c3202a'; g.lineWidth = 16; g.beginPath(); g.arc(96, 88, 62, 0, 7); g.moveTo(52, 44); g.lineTo(140, 132); g.stroke(); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 26px Arial'; g.fillText('PASSO', 96, 194); g.fillText('CARRABILE', 96, 224, 176); });
});
