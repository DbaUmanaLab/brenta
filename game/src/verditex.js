// Texture di via Chiesa est (oltre via Manzoni) e di via Verdi: il vecchio cinema, il suo piazzale, cartelli.
// Scritte generiche, nessun nome commerciale reale; fa eccezione l'insegna del vecchio cinema, chiuso da decenni.
import { cv } from './patronatotex.js';
import { mulberry } from './landmarks.js';

const blot = (g, x, y, R, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
const drip = (g, x, y, w, l, c, a) => { const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, l); };
const grain = (g, w, h, n, r, a = 0.08) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? `rgba(40,36,30,${a})` : `rgba(255,250,240,${a})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const flake = (g, r, x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); const n = 18; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 0.45 + r() * 0.75; g.lineTo(x + Math.cos(a) * w / 2 * k, y + Math.sin(a) * h / 2 * k); } g.fill(); };
const crack = (g, r, x, y, l, a, c = 'rgba(30,28,26,.55)', lw = 2) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < l; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); if (r() < 0.08) crack(g, r, x, y, l / 3, a + (r() - 0.5) * 2.4, c, lw * 0.7); } g.stroke(); };

/** particolari: [x, y, larghezza, altezza] in pixel su 2048×1024 */
export const VT = { fascia: [0, 0, 2048, 520], poster: [0, 520, 200, 300], board: [200, 520, 200, 420], lim50: [400, 520, 128, 128], noPark: [528, 520, 128, 128], clock: [656, 520, 256, 256], plaque: [912, 520, 160, 112], bell: [1072, 520, 96, 160], meter: [1168, 520, 128, 160], vent: [1296, 520, 256, 160], tag: [400, 648, 256, 128], blinds: [1552, 520, 256, 256], num: [1808, 520, 96, 64], mail: [1904, 520, 128, 96] };
export const verdiTex = () => cv(2048, 1024, (g, w, h) => {
  const r = mulberry(7301), on = (k, f) => { const [x, y, W, H] = VT[k]; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); f(W, H); g.restore(); }; g.clearRect(0, 0, w, h);
  // fascia rossa del cinema (16 × 2,35 m): vernice che si sfoglia sul cemento, scritta corsiva bianca "San Francisco" come nelle foto
  on('fascia', (W, H) => {
    g.fillStyle = '#a2372f'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) blot(g, r() * W, r() * H, 40 + r() * 160, r() < 0.5 ? '120,34,30' : '190,80,66', 0.22);
    for (let i = 0; i < 90; i++) drip(g, r() * W, 0, 2 + r() * 6, H * (0.2 + r() * 0.7), '70,30,26', 0.08 + r() * 0.14);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = r() < 0.6 ? r() * H * 0.35 : r() * H, s = 3 + r() * r() * 26; flake(g, r, x, y, s * (1 + r()), s, r() < 0.6 ? '#cfc4b6' : '#b2a596'); if (r() < 0.5) flake(g, r, x + 2, y + 1, s * 0.5, s * 0.4, '#8f8478'); }
    g.lineWidth = 1.4; for (let i = 0; i < 40; i++) { let x = r() * W, y = r() * H; g.strokeStyle = `rgba(${r() < 0.5 ? '60,24,20' : '214,190,176'},${0.35 + r() * 0.3})`; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); } // crepe sottili
    g.fillStyle = 'rgba(40,30,28,.35)'; g.fillRect(0, H - 10, W, 10); g.fillStyle = 'rgba(255,230,220,.18)'; g.fillRect(0, 0, W, 6);
    g.save(); g.translate(W * 0.71, H * 0.66); g.rotate(-0.03); g.font = 'italic 150px "Brush Script MT", "Segoe Script", cursive'; g.textAlign = 'center';
    g.fillStyle = 'rgba(40,20,18,.45)'; g.fillText('San Francisco', 5, 7); g.fillStyle = '#f4f1ea'; g.fillText('San Francisco', 0, 0); g.restore();
    for (let i = 0; i < 26; i++) flake(g, r, W * (0.55 + r() * 0.33), H * (0.4 + r() * 0.4), 6 + r() * 14, 5 + r() * 10, '#a2372f'); // la scritta è smangiata anche lei
    grain(g, W, H, 16000, r, 0.07);
  });
  // locandina rosa sbiadita: "vendita diretta" e righe illeggibili
  on('poster', (W, H) => { g.fillStyle = '#e9a8c4'; g.fillRect(0, 0, W, H); g.fillStyle = '#f6e6ee'; g.fillRect(10, 10, W - 20, H - 20); g.fillStyle = '#d4589a'; g.fillRect(10, 10, W - 20, 52); g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('VENDITA', W / 2, 34); g.fillText('DIRETTA', W / 2, 58);
    g.fillStyle = '#a0a0b0'; g.fillRect(28, 82, W - 56, 30); for (let y = 130; y < H - 60; y += 22) { g.fillStyle = `rgba(110,60,90,${0.4 + r() * 0.3})`; g.fillRect(24 + r() * 16, y, W - 60 - r() * 50, 9); } g.fillStyle = '#c23c7a'; g.font = 'bold 30px Arial'; g.fillText('MQ 800', W / 2, H - 30); blot(g, W * 0.3, H * 0.4, 90, '255,255,255', 0.35); });
  // tavolato di compensato che chiude la porta
  on('board', (W, H) => { g.fillStyle = '#c9ad84'; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '150,116,74' : '220,196,160'},.45)`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * H; g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 30, W * 0.7, y + (r() - 0.5) * 30, W, y + (r() - 0.5) * 20); g.stroke(); }
    g.fillStyle = 'rgba(90,70,50,.6)'; g.fillRect(0, H * 0.5 - 2, W, 4); for (const [x, y] of [[12, 14], [W - 14, 14], [12, H - 16], [W - 14, H - 16], [12, H / 2 - 10], [W - 14, H / 2 - 10]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fillStyle = '#555'; g.fill(); } for (let i = 0; i < 8; i++) drip(g, r() * W, H * 0.7, 3 + r() * 10, H * 0.3, '90,72,52', 0.3); });
  const disc = (W, H, c) => { g.fillStyle = '#c8ccd0'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 1, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 4, 0, 7); g.fill(); };
  on('lim50', (W, H) => { disc(W, H, '#c3202a'); g.fillStyle = '#f6f5f0'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 17, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('50', W / 2, H / 2 + 19); });
  on('noPark', (W, H) => { disc(W, H, '#c3202a'); g.fillStyle = '#2a5ab0'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 17, 0, 7); g.fill(); g.strokeStyle = '#c3202a'; g.lineWidth = 13; g.beginPath(); g.moveTo(W * 0.24, H * 0.24); g.lineTo(W * 0.76, H * 0.76); g.stroke(); });
  on('clock', (W, H) => { g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 2, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#222'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; const N = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; N.forEach((t, i) => { const a = i / 12 * 6.283 - Math.PI / 2; g.fillText(t, W / 2 + Math.cos(a) * 96, H / 2 + Math.sin(a) * 96 + 9); });
    g.lineCap = 'round'; for (const [a, l, lw] of [[2.2, 60, 9], [5.3, 92, 6]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.sin(a) * l, H / 2 - Math.cos(a) * l); g.stroke(); } blot(g, W * 0.6, H * 0.7, 80, '120,110,90', 0.25); });
  on('plaque', (W, H) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, W, H); g.strokeStyle = '#9c968a'; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#8a8478'; for (let y = 30; y < H - 20; y += 18) g.fillRect(24, y, W - 48 - r() * 30, 6); blot(g, W * 0.5, H * 0.5, 70, '190,180,160', 0.3); });
  on('bell', (W, H) => { g.fillStyle = '#c9c6bc'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8e6de'; g.fillRect(8, 8, W - 16, H - 16); for (let k = 0; k < 4; k++) { g.fillStyle = '#d6d2c6'; g.fillRect(16, 18 + k * 30, W - 32, 20); g.fillStyle = '#6a6a6a'; g.beginPath(); g.arc(W - 26, 28 + k * 30, 5, 0, 7); g.fill(); } g.fillStyle = '#3a3a3a'; g.fillRect(20, H - 30, W - 40, 14); });
  on('meter', (W, H) => { g.fillStyle = '#d6d6d0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#9a9a94'; g.lineWidth = 3; g.strokeRect(6, 6, W / 2 - 9, H - 12); g.strokeRect(W / 2 + 3, 6, W / 2 - 9, H - 12); g.fillStyle = '#8a8a84'; g.fillRect(W / 4 - 6, H / 2 - 4, 12, 8); g.fillRect(W * 0.75 - 6, H / 2 - 4, 12, 8); for (let i = 0; i < 6; i++) drip(g, r() * W, 0, 3 + r() * 8, H * 0.6, '120,110,96', 0.2); });
  on('vent', (W, H) => { g.fillStyle = '#efeee8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#bdbcb4'; g.lineWidth = 4; for (let i = -H; i < W; i += 18) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke(); } g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < W; x += 18) for (let y = 0; y < H; y += 18) { g.beginPath(); g.moveTo(x + 9, y + 3); g.lineTo(x + 15, y + 9); g.lineTo(x + 9, y + 15); g.lineTo(x + 3, y + 9); g.fill(); } g.globalCompositeOperation = 'source-over'; });
  on('tag', (W, H) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, W, H); g.lineWidth = 7; g.lineCap = 'round'; for (const c of ['#1a1a1a', '#2a2a36']) { g.strokeStyle = c; g.beginPath(); let x = 18, y = H * 0.6; g.moveTo(x, y); for (let k = 0; k < 16; k++) { x += 12 + r() * 6; y = H * (0.3 + r() * 0.5); g.quadraticCurveTo(x - 6, H * (0.2 + r() * 0.7), x, y); } g.stroke(); } });
  on('blinds', (W, H) => { g.fillStyle = '#7f9a86'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 9) { g.fillStyle = 'rgba(40,60,46,.45)'; g.fillRect(0, y + 6, W, 3); g.fillStyle = 'rgba(220,236,224,.25)'; g.fillRect(0, y, W, 2); } for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(40,52,44,.5)'; g.fillRect(r() * W, 0, 2, H); } blot(g, W * 0.3, H * 0.4, 120, '255,255,255', 0.22); });
  on('num', (W, H) => { g.fillStyle = '#26386a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f2f2ec'; g.lineWidth = 4; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = '#f2f2ec'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText(String(10 + Math.floor(r() * 80)), W / 2, 45); });
  on('mail', (W, H) => { g.fillStyle = '#5c5f62'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a3c3e'; g.fillRect(14, 20, W - 28, 10); g.fillStyle = '#e8e8e2'; g.fillRect(W / 2 - 20, 50, 40, 16); });
});

/** cemento del piazzale: lastre con i giunti, crepe con l'erba, macchie d'olio, toppe d'asfalto (1024 px = 8 m) */
export const crackTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(7302); g.fillStyle = '#9a968e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) blot(g, r() * w, r() * h, 40 + r() * 140, r() < 0.5 ? '176,172,164' : '120,116,108', 0.3);
  for (let i = 0; i < 30000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,58,54,.25)' : 'rgba(210,206,198,.3)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } // ghiaietto affiorante
  for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h; g.fillStyle = 'rgba(70,68,66,.75)'; g.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, R = 60 + r() * 70; g.lineTo(x + Math.cos(a) * R * 1.4, y + Math.sin(a) * R); } g.fill(); } // toppe di asfalto
  for (let i = 0; i < 10; i++) blot(g, r() * w, r() * h, 24 + r() * 50, '36,34,32', 0.45); // olio
  g.strokeStyle = 'rgba(52,50,46,.7)'; g.lineWidth = 4; for (const t of [0.5]) { g.beginPath(); g.moveTo(t * w, 0); g.lineTo(t * w, h); g.moveTo(0, t * h); g.lineTo(w, t * h); g.stroke(); } // giunti ogni 4 m
  for (let i = 0; i < 26; i++) crack(g, r, r() * w, r() * h, 10 + r() * 30, r() * 6.283);
  for (let i = 0; i < 70; i++) { const along = r() < 0.6, x = along ? (r() < 0.5 ? w / 2 : r() * w) : r() * w, y = along ? r() * h : (r() < 0.5 ? h / 2 : r() * h); for (let k = 0; k < 6; k++) blot(g, x + (r() - 0.5) * 22, y + (r() - 0.5) * 22, 4 + r() * 8, r() < 0.5 ? '96,112,52' : '120,130,64', 0.7); } // erba nelle crepe
}, true);

/** cemento grigio dei fianchi del cinema: colature nere sotto le mensole, ombre di muffa (1024 px = 6 m) */
export const sideTex = () => cv(1024, 1024, (g, w, h) => {
  const r = mulberry(7303); g.fillStyle = '#c9c5bc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) blot(g, r() * w, r() * h, 50 + r() * 150, r() < 0.5 ? '232,228,220' : '120,118,110', 0.25);
  for (let i = 0; i < 140; i++) drip(g, r() * w, r() * h * 0.3, 2 + r() * 12, h * (0.2 + r() * 0.7), '40,40,38', 0.06 + r() * 0.2);
  for (let i = 0; i < 12; i++) blot(g, r() * w, h * (0.7 + r() * 0.3), 60 + r() * 90, '70,82,58', 0.25); grain(g, w, h, 30000, r, 0.07);
}, true);
