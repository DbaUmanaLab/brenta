// Scuola primaria vista dal retro: braccio est color crema con la scala di ferro, corpo giallo, corpo basso grigio e palestra,
// parcheggio con gli stalli elettrici, cortile in ghiaia, recinzioni e marciapiede rosso di via Monte Grappa.
// Rilievo: foto dell'utente, Street View (aprile 2025) e ortofoto. Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
// Nessun marchio reale: la colonnina e i cartelli hanno scritte generiche.
import * as THREE from 'three';
import { SPEC_H, DETAILED, W, facadeFrame, hipRoof, obb, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { attrezzi } from './patronato.js';
import { cv } from './patronatotex.js';
import { GATE_W, GATE_E } from './stradina.js';

export const SCUOLA = 367670570, HALL = 367673523, LOW = 367674442;
DETAILED.add(LOW); SPEC_H.set(LOW, 4.3);

// lati della scuola rifatti qui: [da sinistra, a destra (visti da fuori), normale in coordinate mondo]
const N_ = [-0.169, -0.9856], S_ = [0.169, 0.9856], E_ = [0.9856, -0.169];
const F = {
  nord: [[-148.1, 74.2], [-175.5, 69.5], N_], est: [[-146.5, 65.3], [-148.1, 74.2], E_], sud: [[-168.8, 61.5], [-146.5, 65.3], S_],
  raccordo: [[-175.5, 69.5], [-177.3, 79.4], E_], testa: [[-177.3, 79.4], [-183.4, 78.4], N_],
  gialloS: [[-176.7, 48.9], [-167.1, 50.5], S_], gialloE: [[-167.1, 50.5], [-168.8, 61.5], E_],
};
const MIDS = Object.values(F).map(([a, b]) => [(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2]);
export const scuolaSkip = (e) => MIDS.some((m) => Math.hypot(e.mid[0] - m[0], e.mid[1] - m[1]) < 0.8);

// parcheggio: e lungo la strada interna (verso via Monte Grappa), n verso nord
const O = [-172, 82], ex = [0.9862, 0.1655], nx = [-0.1655, 0.9862], P = (e, n) => [O[0] + ex[0] * e + nx[0] * n, O[1] + ex[1] * e + nx[1] * n];
const ROT = Math.atan2(ex[1], ex[0]), DEPTH = 15.1, E1 = 36;
export function prepareScuola(map) { for (const r of map.roads) if (r.t === 'service' && r.pts.some((p) => Math.hypot(p[0] + 173.6, p[1] - 88.2) < 0.5)) { r.noLamps = true; r.w = 5; } }

// ---------------------------------------------------------------- texture
const streaks = (w, h, base, seed, top = 0.75) => cv(w, h, (g) => { // intonaco rigato dalla pioggia sotto la gronda
  const r = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 150, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, r() < 0.5 ? 'rgba(255,250,238,.16)' : 'rgba(150,138,114,.12)'); q.addColorStop(1, 'rgba(200,190,170,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let i = 0; i < w / 5; i++) { const x = r() * w, y = r() < 0.6 ? h * 0.05 : r() * h * 0.7, l = h * (0.08 + r() * r() * top), q = g.createLinearGradient(0, y, 0, y + l), c = r() < 0.6 ? '104,100,78' : '132,118,92'; q.addColorStop(0, `rgba(${c},${0.05 + r() * 0.15})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, 1 + r() * 7, l); }
  const b = g.createLinearGradient(0, h * 0.86, 0, h); b.addColorStop(0, 'rgba(120,108,80,0)'); b.addColorStop(1, 'rgba(120,108,80,.3)'); g.fillStyle = b; g.fillRect(0, h * 0.86, w, h * 0.14);
  for (let i = 0; i < w * 11; i++) { g.fillStyle = r() < 0.5 ? 'rgba(70,60,44,.07)' : 'rgba(255,252,240,.09)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
});
const stoneTex = () => cv(512, 256, (g, w, h) => { // zoccolo a blocchetti di pietra chiara e rosata (512 px = 1,6 m)
  const r = mulberry(14); g.fillStyle = '#8d8374'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let x = j % 2 ? -50 : 0, k = 0; x < w; k++) { const l = 60 + ((k * 37 + j * 23) % 50), v = 0.84 + r() * 0.26, t = r() < 0.3; g.fillStyle = `rgb(${(t ? 214 : 222) * v | 0},${(t ? 184 : 212) * v | 0},${(t ? 168 : 194) * v | 0})`; g.fillRect(x + 2, j * 64 + 2, l - 4, 60); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, j * 64 + 3, l - 6, 5); x += l; }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.6 ? 'rgba(50,42,32,.14)' : 'rgba(255,250,240,.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
}, true);
const wireTex = () => cv(256, 1024, (g, w, h) => { // pannello a maglia rettangolare: 25 cm × tutta l'altezza, doppi fili sulle pieghe
  g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) g.fillRect(k * 51.2 + 20, 0, 11, h);
  for (const y of [0.02, 0.1, 0.16, 0.33, 0.48, 0.54, 0.7, 0.86, 0.92, 0.985]) g.fillRect(0, y * h - 5, w, 10);
}, true);
const evTex = () => cv(512, 512, (g, w, h) => { // simbolo verde degli stalli di ricarica
  const r = mulberry(9); g.fillStyle = '#1f8a52'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#eef2ea'; g.lineWidth = 17; g.lineJoin = g.lineCap = 'round';
  g.beginPath(); g.moveTo(70, 330); g.lineTo(70, 262); g.lineTo(140, 244); g.lineTo(190, 178); g.lineTo(320, 178); g.lineTo(384, 246); g.lineTo(442, 262); g.lineTo(442, 330); g.closePath(); g.stroke();
  for (const x of [154, 358]) { g.beginPath(); g.arc(x, 336, 36, 0, 7); g.fillStyle = '#1f8a52'; g.fill(); g.stroke(); } g.fillStyle = '#eef2ea';
  g.beginPath(); g.moveTo(276, 196); g.lineTo(222, 272); g.lineTo(256, 272); g.lineTo(238, 324); g.lineTo(300, 244); g.lineTo(262, 244); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(256, 374); g.lineTo(256, 440); g.moveTo(226, 440); g.lineTo(286, 440); g.stroke();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 5); }
});
const chargerTex = () => cv(512, 1216, (g, w, h) => { // fronte della colonnina, senza marchi
  g.fillStyle = '#d3106f'; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(80,0,40,.35)'); q.addColorStop(0.2, 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(70,0,36,.3)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 86px Arial'; g.fillText('ricarica', w / 2, 130); g.font = 'bold 30px Arial'; g.fillText('veicoli elettrici', w / 2, 176);
  g.fillStyle = '#17181b'; g.fillRect(96, 480, 320, 280); g.fillStyle = '#2b3a46'; g.fillRect(124, 506, 264, 160); g.fillStyle = '#dfe9ee'; g.font = '22px Arial'; g.fillText('avvicina la tessera', w / 2, 548); for (let k = 0; k < 4; k++) { g.fillStyle = ['#58c07a', '#e2b33a', '#5aa4d8', '#d8dde0'][k]; g.fillRect(144 + k * 60, 584, 44, 50); }
  g.fillStyle = '#8a9096'; for (const x of [170, 256, 342]) { g.beginPath(); g.arc(x, 712, 15, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (let k = 0; k < 5; k++) g.fillRect(130, 806 + k * 22, 252 - (k % 3) * 46, 8); g.fillStyle = '#2f62b0'; g.fillRect(96, 800, 24, 24);
});
const SIGNS = {
  ev: (g) => { g.fillStyle = '#f2f3ef'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#1d56a5'; g.lineWidth = 4; g.strokeRect(4, 4, 120, 120); g.fillStyle = '#1b1d20'; g.textAlign = 'center'; g.font = 'bold 21px Arial'; g.fillText('veicoli elettrici', 64, 34, 112); g.fillText('in ricarica', 64, 58, 112); g.strokeStyle = '#c3202a'; g.lineWidth = 6; g.beginPath(); g.arc(32, 94, 17, 0, 7); g.stroke(); g.fillStyle = '#1d56a5'; g.fillRect(62, 88, 52, 16); g.fillRect(72, 76, 32, 14); for (const x of [74, 102]) { g.beginPath(); g.arc(x, 106, 6, 0, 7); g.fill(); } },
  right: (g) => { g.fillStyle = '#1d56a5'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.fillRect(20, 54, 52, 20); g.beginPath(); g.moveTo(108, 64); g.lineTo(66, 32); g.lineTo(66, 96); g.fill(); },
  stop: (g) => { const o = (R, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(64 + Math.cos((k + 0.5) * Math.PI / 4) * R, 64 + Math.sin((k + 0.5) * Math.PI / 4) * R); g.fill(); }; o(66, '#f4f3ee'); o(60, '#b81f28'); g.fillStyle = '#fff'; g.font = 'bold 42px Arial'; g.textAlign = 'center'; g.fillText('STOP', 64, 79, 100); },
  end: (g) => { g.fillStyle = '#1d56a5'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.fillRect(62, 4, 4, 120); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(38, 36, 7, 0, 7); g.fill(); g.beginPath(); g.moveTo(37, 46); g.lineTo(34, 70); g.lineTo(44, 92); g.moveTo(34, 70); g.lineTo(24, 92); g.moveTo(22, 62); g.lineTo(37, 50); g.lineTo(50, 60); g.stroke(); g.lineWidth = 4; g.beginPath(); for (const x of [80, 106]) { g.moveTo(x + 10, 78); g.arc(x, 78, 10, 0, 7); } g.moveTo(80, 78); g.lineTo(88, 60); g.lineTo(102, 60); g.lineTo(93, 78); g.lineTo(80, 78); g.moveTo(106, 78); g.lineTo(100, 53); g.stroke(); g.strokeStyle = '#d0483c'; g.lineWidth = 13; g.beginPath(); g.moveTo(20, 102); g.lineTo(108, 26); g.stroke(); },
};
const oneWayTex = () => cv(512, 128, (g, w, h) => { const r = mulberry(3); g.fillStyle = '#f0efe9'; g.fillRect(0, 0, w, h); g.strokeStyle = '#26282a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#1d4f9a'; g.beginPath(); g.moveTo(22, 34); g.lineTo(400, 34); g.lineTo(400, 16); g.lineTo(492, 64); g.lineTo(400, 112); g.lineTo(400, 94); g.lineTo(22, 94); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 44px Arial'; g.fillText('SENSO UNICO', 40, 80, 340); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(150,130,96,${r() * 0.4})`; g.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 4); } });
const plateTex = () => cv(1024, 160, (g, w, h) => { g.fillStyle = '#2d4a6e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ea'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('SCUOLA PRIMARIA', w / 2, 110); });

const CREAM = '#e7decc', YEL = '#e8d481', TAUPE = '#b3a297', WHITE = '#e9ecec', GUT = '#a4abae', ROOF = '#9a5c44', STEEL = '#7f898f', RED = '#9c5a54';

// attrezzi per facciate: quelli del patronato più finestre incassate, falde, gronde e pluviali
export function serramenti(o) {
  const { kit } = o, q = attrezzi(o);
  // finestra incassata nella mazzetta: telaio bianco a n ante, vetro che riflette il cielo, davanzale sottile
  q.win = (x, y, w, h, n = 1, { z = -0.24, c = WHITE, trans = 0, blind = 0 } = {}) => {
    kit.box('glass', ['#71879a', '#5f7486', '#8196a6'][Math.round(x * 3) % 3], x - w / 2, x + w / 2, y, y + h, z - 0.03, z);
    for (let i = 0; i <= n; i++) { const p = x - w / 2 + w * i / n, t = i && i < n ? 0.04 : 0.055; kit.box('matte', c, Math.max(x - w / 2, p - t), Math.min(x + w / 2, p + t), y, y + h, z, z + 0.05); }
    for (const a of [y, y + h - 0.06, ...(trans ? [y + h * trans] : [])]) kit.box('matte', c, x - w / 2, x + w / 2, a, a + 0.06, z, z + 0.05);
    if (blind) kit.box('slats', '#efece2', x - w / 2 + 0.04, x + w / 2 - 0.04, y + h * (1 - blind), y + h - 0.03, z + 0.005, z + 0.03);
    kit.box('conc', '#d2cabb', x - w / 2 - 0.03, x + w / 2 + 0.03, y - 0.05, y, -0.26, 0.06);
  };
  q.hole = (x, y, w, h) => { const p = new THREE.Path(), a = x - w / 2, b = x + w / 2; p.moveTo(a, y); p.lineTo(a, y + h); p.lineTo(b, y + h); p.lineTo(b, y); p.lineTo(a, y); return p; };
  q.quad = (mat, c, v) => { // falda o timpano: quattro punti mondo, il primo lato è la gronda
    const A = v.map((p) => new THREE.Vector3(...p)), L = A[0].distanceTo(A[1]), D = A[1].distanceTo(A[2]), g = new THREE.BufferGeometry(), uv = [[0, 0], [L * 0.5, 0], [L * 0.5, D * 0.55], [0, D * 0.55]], t = [0, 1, 2, 0, 2, 3];
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((i) => v[i]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t.flatMap((i) => uv[i]), 2)); g.computeVertexNormals(); o.I(); kit.add(mat, g, c);
  };
  q.gutter = (x0, x1, y, z) => { const g = new THREE.CylinderGeometry(0.085, 0.085, x1 - x0, 8); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, y, z); kit.add('metal', g, GUT); kit.box('metal', '#b7bdbf', x0, x1, y - 0.02, y + 0.12, z - 0.12, z + 0.02); };
  q.down = (x, y1, z = 0.1) => { o.cyl('metal', GUT, x, z, 0.05, 0.05, 1.3, y1, 8); o.cyl('metal', '#25282b', x, z, 0.06, 0.06, 0, 1.3, 8); for (const y of [2.4, 4.6, 6.8]) if (y < y1) kit.box('metal', GUT, x - 0.07, x + 0.07, y, y + 0.04, 0, z + 0.06); };
  return q;
}

// ---------------------------------------------------------------- costruzione
export function buildScuola(o, mkChain) {
  const { kit, mats, world } = o, std = (map, x = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.93, side: THREE.DoubleSide, ...x }), flat = { polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 };
  Object.assign(mats, { s_cream: std(streaks(2048, 620, CREAM, 71)), s_yel: std(streaks(1024, 512, YEL, 72, 0.5)), s_taupe: std(streaks(2048, 540, TAUPE, 73, 0.3)), s_stone: std(stoneTex()), s_wire: std(wireTex(), { alphaTest: 0.3, transparent: true, roughness: 0.6, metalness: 0.3 }),
    s_ev: std(evTex(), { ...flat, alphaTest: 0.4, transparent: true }), s_col: std(chargerTex(), { roughness: 0.4 }), s_one: std(oneWayTex(), { side: THREE.FrontSide }), s_plate: std(plateTex()) });
  for (const [k, f] of Object.entries(SIGNS)) mats['sg_' + k] = std(cv(128, 128, (g) => { g.clearRect(0, 0, 128, 128); f(g); }), { transparent: true, alphaTest: 0.5, roughness: 0.5, side: THREE.FrontSide });
  const q = serramenti(o), fr = (k) => facadeFrame(W(F[k][0]), W(F[k][1]), F[k][2]);

  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  braccio(o, q, fr); giallo(o, q, fr); if (B.has(LOW)) corpoBasso(o, q, B.get(LOW));
  parcheggio(o, q); recinti(o, q); marciapiede(o, mkChain); cortile(o); o.I();
}

// braccio est: fronte nord coi nastri di finestre e la scala, testata col timpano, fronte sud delle aule
function braccio({ kit, col, I, cyl }, { wall, win, hole, rod, local, gutter, down }, fr) {
  const H = 8.3, PL = 0.55;
  const plinth = (x0, x1) => wall('s_stone', '#ffffff', x0, x1, 0, PL, [], { uv: [1.6, 0.8], depth: 0.1, z: 0.09 });
  { // ---- nord (x dall'angolo est)
    const f = fr('nord'), L = f.len; kit.base = f.M;
    const up = 6.75, lo = 2.8, sm = [8.7, 11.4, 16.6, 19.1, 21.6, 24.0], DX = 14.0, wins = [];
    for (const [y, h] of [[6.9, 0.95], [2.95, 0.95]]) wins.push([2.4, y, 3.3, h, 3], [5.2, y, 1.95, h, 2]);
    for (const x of sm) wins.push([x, up, 0.86, 1.12, 1], [x, lo, 0.86, 1.1, 1]); wins.push([DX, lo, 0.86, 1.1, 1], [26.2, 5.55, 2.3, 1.95, 4, 0.36], [26.2, 1.95, 2.3, 1.8, 4, 0.36]);
    const ribbon = [[6.9, 0.95], [2.95, 0.95]].map(([y, h]) => hole(3.45, y, 5.5, h)); // ogni nastro sta in un'unica nicchia
    wall('s_cream', '#ffffff', 0, L, 0, H, [...ribbon, ...wins.slice(4).map(([x, y, w, h]) => hole(x, y, w, h)), hole(DX, 4.95, 1.3, 2.9)], { uv: [L, H], depth: 0.36 });
    for (const [y, h] of [[6.9, 0.95], [2.95, 0.95]]) kit.box('s_cream', '#ffffff', 4.05, 4.23, y, y + h, -0.3, -0.2);
    for (const [x, y, w, h, n, t] of wins) win(x, y, w, h, n, { trans: t || 0 });
    plinth(0, L); kit.box('conc', '#b1aca1', -0.2, L, 0, 0.12, 0.09, 1.1); for (const x of [8.9, 13.2, 22.6]) kit.box('dark', '#3a3835', x - 0.25, x + 0.25, 0.2, 0.36, 0.08, 0.1); // aeratori
    gutter(-0.4, L, 8.2, 0.48); down(0.12, 8.1); down(12.75, 8.1);
    // porta d'emergenza: sopraluce, vetro e traversa coi maniglioni
    kit.box('glass', '#71879a', DX - 0.65, DX + 0.65, 4.95, 7.85, -0.28, -0.25); for (const [a, b] of [[-0.65, -0.57], [0.57, 0.65]]) kit.box('matte', WHITE, DX + a, DX + b, 4.95, 7.85, -0.25, -0.19); for (const y of [4.95, 5.75, 6.95, 7.78]) kit.box('matte', WHITE, DX - 0.65, DX + 0.65, y, y + 0.08, -0.25, -0.19); kit.box('matte', '#c8ccce', DX - 0.57, DX + 0.57, 5.03, 5.75, -0.25, -0.22); kit.box('metal', '#b8322c', DX - 0.5, DX + 0.5, 5.86, 5.92, -0.17, -0.12); kit.box('matte', '#2f8a4a', DX - 0.2, DX + 0.2, 7.1, 7.25, -0.25, -0.23);

    // scala di ferro a due rampe (grigliato zincato)
    const yA = 4.9, yB = 2.5, xa0 = 13.1, xa1 = 15.3, xm0 = 20.4, xm1 = 22.0, z0 = 0.06, zi = 1.22, zo = 2.5, rail = (a, b, st = 0.13) => { // ringhiera a bacchette verticali
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / st)); for (const h of [0.1, 1.02]) rod('metal', STEEL, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], h > 1 ? 0.024 : 0.013, 6);
      for (let i = 0; i <= n; i++) { const p = a.map((v, k) => v + (b[k] - v) * i / n), t = i % 9 === 0; kit.box('metal', STEEL, p[0] - (t ? 0.02 : 0.008), p[0] + (t ? 0.02 : 0.008), p[1] + (t ? -0.1 : 0.1), p[1] + 1.02, p[2] - (t ? 0.02 : 0.008), p[2] + (t ? 0.02 : 0.008)); } };
    const deck = (x0, x1, y, za, zb) => { kit.box('metal', '#6d777d', x0, x1, y - 0.04, y, za, zb); for (const z of [za, zb]) kit.box('metal', STEEL, x0, x1, y - 0.2, y + 0.02, z - 0.02, z + 0.02); for (const x of [x0, x1]) kit.box('metal', STEEL, x - 0.02, x + 0.02, y - 0.2, y + 0.02, za, zb); };
    deck(xa0, xa1, yA, z0, zi); deck(xm0, xm1, yB, z0, zo);
    const flight = (xs, ys, xe, ye, za, zb) => { const n = 13, s = Math.sign(xe - xs), k = (ye - ys) / (xe - xs); for (let i = 0; i < n; i++) { const x = xs + (xe - xs) * (i + 0.5) / n, y = ys + (ye - ys) * (i + 1) / (n + 1); kit.box('metal', '#6d777d', x - 0.15, x + 0.15, y - 0.03, y, za, zb); } for (const z of [za, zb]) kit.prism('metal', STEEL, [[xs, ys - 0.2], [xe, ye - 0.2], [xe, ye + 0.03], [xs, ys + 0.03]], z - 0.015, z + 0.015); return [s, k]; };
    flight(xa1, yA, xm0, yB, z0 + 0.06, zi); flight(xm0, yB, 15.2, 0.12, zi + 0.12, zo);
    rail([xa0, yA, zi], [xa1, yA, zi]); rail([xa0, yA, z0], [xa0, yA, zi]); rail([xa1, yA, zi], [xm0, yB, zi]); rail([xa1, yA, 0.1], [xm0, yB, 0.1]); rail([xm1, yB, z0], [xm1, yB, zo]); rail([xm0, yB, zo], [xm1, yB, zo]); rail([xm0, yB, zo], [15.2, 0.12, zo]); rail([xm0, yB, zi + 0.12], [15.2, 0.12, zi + 0.12]);
    for (const [x, z, y] of [[xa0 + 0.1, zi, yA], [xa1 - 0.1, zi, yA], [xm1 - 0.1, zo - 0.06, yB], [xm0 + 0.1, zo - 0.06, yB], [xm1 - 0.1, 0.2, yB]]) { kit.box('metal', STEEL, x - 0.06, x + 0.06, 0, y - 0.1, z - 0.06, z + 0.06); kit.box('conc', '#aaa69b', x - 0.2, x + 0.2, 0, 0.1, z - 0.2, z + 0.2); }
    I(); col.addPolygon(local(f, [[15.2, zi], [xm1, zi], [xm1, zo + 0.05], [15.2, zo + 0.05]]), 2.6); for (const x of [xa0 + 0.1, xa1 - 0.1]) col.addPolygon(local(f, [[x - 0.1, zi - 0.1], [x + 0.1, zi - 0.1], [x + 0.1, zi + 0.1], [x - 0.1, zi + 0.1]]), 3);
  }
  { // ---- testata est: quasi cieca, due finestrelle, cornice all'imposta del timpano
    const f = fr('est'), L = f.len, x = L - 2.75; kit.base = f.M; wall('s_cream', '#ffffff', 0, L, 0, H, [hole(x, 6.15, 0.86, 1.2), hole(x, 2.4, 0.86, 1.2)], { uv: [L * 1.6, H], depth: 0.36 });
    for (const y of [6.15, 2.4]) win(x, y, 0.86, 1.2, 1); plinth(0, L); kit.box('conc', '#b1aca1', -0.2, L + 0.2, 0, 0.12, 0.09, 1.0);
    kit.box('matte', '#efe9dc', 0, L - 0.5, 8.26, 8.4, -0.02, 0.07); kit.box('dark', '#3a3835', 2, 2.5, 0.2, 0.36, 0.08, 0.1);
    for (const s of [-1, 1]) { const a = [L / 2, H + L / 2 * 0.28 + 0.02, 0.42], b = [L / 2 + s * (L / 2 + 0.5), H - 0.5 * 0.28 + 0.02, 0.42]; rod('metal', '#c6cbcc', a, b, 0.07, 6); rod('matte', '#ddd8cc', [a[0], a[1] - 0.12, 0.36], [b[0], b[1] - 0.12, 0.36], 0.07, 4); } // scossaline lungo le falde
    cyl('metal', '#9aa1a4', 0.4, 0.14, 0.3, 0.3, 4.9, 4.96, 4); I();
  }
  { // ---- sud: aule, finestroni a quattro ante con le tapparelle chiare
    const f = fr('sud'), L = f.len, xs = [2.3, 6.7, 11.1, 15.5, 19.9], r = mulberry(6); kit.base = f.M;
    wall('s_cream', '#ffffff', 0, L, 0, H, xs.flatMap((x) => [hole(x, 5.35, 2.9, 1.95), hole(x, 1.75, 2.9, 1.95)]), { uv: [L * 1.2, H], depth: 0.36 });
    for (const x of xs) for (const y of [5.35, 1.75]) win(x, y, 2.9, 1.95, 4, { trans: 0.66, blind: r() < 0.6 ? 0.15 + r() * 0.5 : 0 }); plinth(0, L); kit.box('conc', '#b1aca1', 0, L + 0.2, 0, 0.12, 0.09, 1.1); gutter(0, L + 0.4, 8.2, 0.48); down(0.3, 8.1); down(L - 0.12, 8.1); I();
  }
  // tetto a due falde, col timpano a est, prolungato fin dentro il corpo centrale
  hipRoof(kit, 'roof', ROOF, obb([[-146.5, 65.3], [-148.1, 74.2], [-180.6, 68.6], [-179, 59.7]].map(W)), H, { pitch: 0.28, eave: 0.42, gable: true, gableMat: 'plaster', gableColor: CREAM }); I();
  // raccordo a nord: sotto grigio, sopra giallo con quattro finestre strette
  for (const [k, hs, lo] of [['raccordo', [3.1, 4.15, 5.2, 6.25], [[1.5, 0.12, 1.0, 2.2], [4.6, 1.2, 0.6, 1.5], [6.9, 1.2, 0.6, 1.5]]], ['testa', [], []]]) {
    const f = fr(k), L = f.len; kit.base = f.M; wall('s_taupe', '#ffffff', 0, L, 0, 3.75, lo.map(([x, y, w, h]) => hole(x, y, w, h)), { uv: [17, 4.3] }); wall('s_yel', '#ffffff', 0, L, 3.75, H, hs.map((x) => hole(x, 5.0, 0.72, 1.85)), { uv: [L, 4.6], depth: 0.4 });
    for (const x of hs) { win(x, 5.0, 0.72, 1.85, 1, { trans: 0.5, z: -0.3 }); kit.box('matte', '#f4f3ee', x - 0.3, x + 0.3, 5.06, 5.6, -0.25, -0.24); } for (const [x, y, w, h] of lo) win(x, y, w, h, 1, { trans: h > 2 ? 0.35 : 0 });
    if (hs.length) { gutter(0, L + 0.4, 8.2, 0.48); down(L - 0.1, 8.1); kit.box('conc', '#b1aca1', 0.9, 2.2, 0, 0.12, 0, 1.2); } I();
  }
  hipRoof(kit, 'roof', ROOF, obb([[-183.4, 78.4], [-177.3, 79.4], [-175.1, 66.5], [-181.2, 65.5]].map(W)), H, { pitch: 0.28, eave: 0.42, gable: true, gableMat: 'plaster', gableColor: YEL }); I();
}

// corpo giallo verso la piazza: portichetto coi coppi, gradini, rampa rossa
function giallo(o, { wall, win, hole, rod, local, pic, gutter, down, quad }, fr) {
  const { kit, col, I, cyl } = o;
  const H = 8.3, TR = '#f3ead0'; const frame = (x, y, w, h) => { for (const s of [-1, 1]) kit.box('matte', TR, x + s * (w / 2 + 0.07) - 0.07, x + s * (w / 2 + 0.07) + 0.07, y - 0.1, y + h + 0.14, -0.04, 0.04); kit.box('matte', TR, x - w / 2, x + w / 2, y + h, y + h + 0.14, -0.04, 0.04); };
  { const f = fr('gialloE'), L = f.len, V = [[2.1, 5.2, 2.0, 1.75], [5.5, 5.2, 2.0, 1.75], [8.9, 5.2, 2.0, 1.75], [2.1, 1.7, 2.0, 1.75], [8.9, 1.7, 2.0, 1.75]]; kit.base = f.M;
    wall('s_yel', '#ffffff', 0, L, 0, H, V.map((v) => hole(...v)), { uv: [L, H] }); V.forEach((v, i) => { win(...v, 3, { trans: 0.66, blind: i % 2 ? 0.4 : 0 }); frame(...v); }); wall('s_stone', '#ffffff', 0, L, 0, 0.55, [], { uv: [1.6, 0.8], depth: 0.1, z: 0.08 }); gutter(-0.4, L, 8.1, 0.82); down(0.2, 8.0); I(); }
  // fronte d'ingresso verso la stradina (foto dell'utente, dicembre 2026): quattro finestre con le tapparelle quasi chiuse al piano
  // primo, pensilina lunga a falda di coppi su due colonne quadrate, porta a vetri al centro, serranda bianca, gradini e rampa
  const f = fr('gialloS'), L = f.len, yP = 0.75; kit.base = f.M;
  const V = [[2.6, 4.75, 1.2, 1.6], [4.15, 4.75, 1.2, 1.6], [6.0, 4.75, 1.2, 1.6], [7.55, 4.75, 1.2, 1.6]], G = [[1.35, 1.4, 1.0, 1.3], [8.5, 1.4, 1.0, 1.3]];
  const DOOR = [3.0, yP, 1.75, 2.45], ROLL = [6.85, 0.95, 1.7, 1.8];
  wall('s_yel', '#ffffff', 0, L, 0, H, [...V, ...G, DOOR, ROLL].map((v) => hole(...v)), { uv: [L, H] });
  V.forEach((v, i) => { win(...v, 2, { blind: [0.9, 0.85, 0.92, 0.8][i] }); frame(...v); }); G.forEach((v) => win(...v, 2, { blind: 0.35 }));
  win(...DOOR, 2, { trans: 0.78, c: '#3c4246' });
  { const [x, y, w, h] = ROLL; kit.box('slats', '#e6e5de', x - w / 2, x + w / 2, y, y + h, -0.2, -0.17); kit.box('matte', '#ebe8de', x - w / 2 - 0.06, x + w / 2 + 0.06, y + h, y + h + 0.22, -0.22, 0.03); }
  wall('s_stone', '#ffffff', 0, L, 0, 0.55, [], { uv: [1.6, 0.8], depth: 0.1, z: 0.08 }); down(L - 0.2, 8.0);
  kit.box('matte', '#c22a2a', 1.0, 1.36, 7.3, 7.66, 0, 0.13); kit.box('matte', '#e8e4dc', 1.08, 1.28, 7.38, 7.58, 0.13, 0.14); // campanella dell'allarme
  for (const [x, y, w, h, c] of [[5.25, 1.55, 0.55, 0.75, '#2f62a8'], [5.25, 1.62, 0.45, 0.6, '#f2f0e8'], [8.5, 0.6, 0.8, 0.5, '#d9dde0']]) kit.box('matte', c, x - w / 2, x + w / 2, y, y + h, 0, 0.02 + (c === '#f2f0e8' ? 0.01 : 0)); // bacheca e avvisi
  // pianerottolo, gradini, rampa col muretto bianco
  const PZ = 2.5, PAV = '#d8d2c4';
  kit.box('conc', PAV, 0.2, L, 0, yP, 0, PZ); kit.box('conc', '#cfc8b9', 0.2, L, yP - 0.04, yP, PZ - 0.04, PZ + 0.03);
  for (let k = 0; k < 4; k++) kit.box('conc', k % 2 ? '#dad3c4' : '#d2cbbb', 1.95, 4.15, 0, yP - (k + 1) * 0.1875, PZ + k * 0.3, PZ + (k + 1) * 0.3);
  kit.prism('conc', PAV, [[5.4, 0], [L, 0], [L, 0.02], [5.4, yP]], PZ, PZ + 1.35);
  kit.prism('conc', '#eeebe3', [[5.4, 0], [L + 0.15, 0], [L + 0.15, 0.95], [5.4, yP + 0.95]], PZ + 1.35, PZ + 1.55);
  kit.box('conc', '#eeebe3', 4.15, 4.35, 0, yP + 0.95, PZ, PZ + 1.55); kit.box('conc', '#eeebe3', 0.2, 1.95, 0, yP + 0.3, PZ - 0.15, PZ + 0.05);
  for (const z of [PZ + 1.3]) { const a = [5.4, yP + 0.95, z], b = [L, 0.95, z]; rod('metal', '#9aa2a6', [a[0], a[1], z], [b[0], b[1], z], 0.025); }
  // pensilina: colonne quadrate, trave bianca, falda di coppi a sinistra e soletta piana a destra
  for (const [x, y] of [[0.55, yP], [5.0, yP], [-1.45, 0]]) kit.box('matte', '#f1ecdf', x - 0.17, x + 0.17, y, 3.3, 2.1, 2.44);
  kit.box('matte', '#f3efe4', -1.75, L + 0.15, 3.25, 3.72, 2.3, 2.62); kit.box('matte', '#f3efe4', -1.75, -1.5, 3.25, 3.72, 0, 2.62);
  kit.box('matte', '#ece6d8', -1.75, L + 0.15, 3.2, 3.26, 0, 2.62); // intradosso
  const w = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(f.M).toArray();
  quad('roof', ROOF, [w(-1.85, 3.7, 2.75), w(5.3, 3.7, 2.75), w(5.3, 4.25, 0), w(-1.85, 4.25, 0)]); kit.base = f.M;
  kit.box('matte', '#f3efe4', 5.3, L + 0.15, 3.72, 3.95, 0, 2.62);
  for (const x of [1.6, 4.0, 7.2]) kit.box('matte', '#fbfaf2', x - 0.3, x + 0.3, 3.15, 3.2, 1.0, 1.4); // plafoniere
  for (const [x, z, s] of [[0.9, PZ + 0.5, 1.5]]) { cyl('matte', '#b9673f', x, z, 0.28 * s, 0.38 * s, 0, 0.62 * s, 16); cyl('matte', '#a85a36', x, z, 0.25 * s, 0.2 * s, 0.62 * s, 0.75 * s, 16); } // orcio di cotto
  I(); col.addPolygon(local(f, [[0.2, 0], [L, 0], [L, PZ + 1.55], [4.15, PZ + 1.55], [4.15, PZ], [0.2, PZ]]), 0.9);
  // tetto basso del corpo giallo, gronda larga col bordo bianco
  { const ob = obb([[-176.7, 48.9], [-167.1, 50.5], [-168.8, 61.5], [-178.5, 59.7]].map(W)), E = 1.15, Pt = 0.17; hipRoof(kit, 'roof', ROOF, ob, H, { eave: E, pitch: Pt });
    kit.base = ob.M; const Lh = ob.L / 2 + E, Wh = ob.W / 2 + E, e = H - E * Pt; for (const s of [-1, 1]) { kit.box('matte', '#eef0ee', -Lh, Lh, e - 0.28, e - 0.1, s * Wh - 0.03, s * Wh + 0.03); kit.box('matte', '#eef0ee', s * Lh - 0.03, s * Lh + 0.03, e - 0.28, e - 0.1, -Wh, Wh); } I(); }
  // cancello d'ingresso a quattro ante di sbarre zincate, pilastri grigi; davanti al pianerottolo il lastricato chiaro
  o.poly('setts', '#c9c2b4', [GATE_W, GATE_E, [-164.0, 45.9], [-167.1, 50.5], [-176.7, 48.9]], 0.07, 2);
  o.seg(GATE_W, GATE_E, (Lg) => {
    for (const x of [0, Lg]) { kit.box('conc', '#62676a', x - 0.15, x + 0.15, 0, 1.95, -0.15, 0.15); kit.box('conc', '#55595c', x - 0.17, x + 0.17, 1.95, 2.02, -0.17, 0.17); }
    const c = '#a2a9ad', n = 4, lw = (Lg - 0.4) / n;
    for (let k = 0; k < n; k++) { const a = 0.2 + k * lw + 0.03, b = 0.2 + (k + 1) * lw - 0.03;
      for (const x of [a, b]) kit.box('metal', '#8e969a', x - 0.03, x + 0.03, 0.05, 1.75, -0.03, 0.03);
      for (const y of [0.08, 1.7]) kit.box('metal', c, a, b, y, y + 0.045, -0.025, 0.025);
      for (let x = a + 0.12; x < b - 0.05; x += 0.12) kit.box('metal', c, x - 0.011, x + 0.011, 0.1, 1.72, -0.011, 0.011);
      const g = new THREE.BoxGeometry(Math.hypot(b - a, 1.5), 0.035, 0.025); g.rotateZ((k % 2 ? 1 : -1) * Math.atan2(1.5, b - a)); g.translate((a + b) / 2, 0.9, 0.03); kit.add('metal', g, c); }
    kit.box('metal', '#6a7074', 0.2 + 2 * lw - 0.02, 0.2 + 2 * lw + 0.02, 0, 0.05, -0.4, 0.4); // fermo centrale
  }); o.lineCol(GATE_W, GATE_E, 0.12, 1.8);
}

// corpo basso grigio tortora: feritoie, porte, finestrelle; il tetto di coppi sale verso la palestra
function corpoBasso({ kit, I }, { wall, win, hole, gutter, down, quad, pic }, bd) {
  const A = [-177.3, 79.4], C = [-180.1, 95.5], D = [-186.2, 95.0], E = [-183.4, 78.4], H = 4.2, HW = 6.2, f = facadeFrame(W(A), W(C), [0.985, -0.171]), L = f.len; kit.base = f.M;
  const slit = [1.8, 2.5, 3.2], V = [[8.1, 2.2, 0.62, 0.62], [8.85, 2.2, 0.62, 0.62], [11.2, 2.2, 0.7, 0.5], [12.5, 2.2, 0.7, 0.5], [13.8, 2.2, 0.7, 0.5]];
  wall('s_taupe', '#ffffff', 0, L, 0, H, [...slit.map((x) => hole(x, 0.75, 0.36, 2.7)), ...V.map((v) => hole(...v)), hole(6.1, 0.14, 1.15, 2.2), hole(15.1, 0.14, 0.62, 2.6)], { uv: [L, 4.3], depth: 0.36 });
  for (const x of slit) win(x, 0.75, 0.36, 2.7, 1, { c: '#9aa0a2', z: -0.3 }); for (const v of V) win(...v, 1, { c: '#b9bcbb' });
  kit.box('matte', '#e3e3dd', 5.53, 6.68, 0.14, 2.34, -0.16, -0.1); kit.box('glass', '#1d2327', 5.72, 6.5, 1.3, 2.14, -0.1, -0.09); kit.box('matte', '#eeeeea', 5.9, 6.22, 1.6, 2.02, -0.09, -0.085); kit.box('metal', '#8a8f92', 6.5, 6.6, 1.1, 1.16, -0.1, -0.03); win(15.1, 0.14, 0.62, 2.6, 1, { trans: 0.45, c: '#b9bcbb' });
  kit.box('matte', '#f0eee6', 4.5, 5.2, 1.75, 2.3, 0, 0.05); kit.box('glass', '#59636a', 4.55, 5.15, 1.8, 2.25, 0.05, 0.055); // bacheca
  kit.box('dark', '#2a2c2e', 10.1, 10.24, 3.6, 3.72, 0, 0.14); kit.box('matte', '#d9d2c4', 0, L + 0.1, H - 0.16, H, 0, 0.3); gutter(-0.1, L + 0.35, H, 0.4); down(0.12, H - 0.1, 0.1); down(L - 0.1, H - 0.1, 0.1);
  { const g = facadeFrame(W(C), W(D), [-0.08, -0.997]), l = g.len; kit.base = g.M; kit.prism('plaster', '#b3a297', [[0, 0], [l, 0], [l, HW], [0, H]], -0.3, 0); kit.box('glass', '#323c44', 2, 3, 1.6, 2.5, -0.01, 0.01); kit.box('matte', WHITE, 1.94, 3.06, 1.52, 1.6, 0, 0.05); }
  const k = (p, dx, dy, y) => [p[0] + dx, y, -(p[1] + dy)]; quad('roof', ROOF, [k(A, 0.42, 0.07, H + 0.02), k(C, 0.36, 0.45, H + 0.02), k(D, -0.06, 0.4, HW + 0.1), k(E, 0, 0, HW + 0.1)]);
  I(); bd.h = 5; if (bd.collider) bd.collider.height = 6;
}

// ---------------------------------------------------------------- parcheggio
function parcheggio(o, { pic, rod }) {
  const { kit, col, r, I, M4, poly, seg, curb, curbs, bar, cyl, dot, hedge, tree, shrub, car, sign, manhole, decal, world, lawn } = o;
  const Y = '#e0a92c', WH = '#dcdcd4', dirS = [-nx[0], -nx[1]], K = (e, n, h = 0, rot = 0) => { const p = P(e, n); kit.base = M4(p[0], p[1], ROT + rot, h); }; // x locale verso est, +z verso sud
  poly('tar', '#58585a', [P(-0.4, 0), P(E1, 0), P(E1, 3.4), P(E1 + 5.2, 3.0), P(E1 + 5.2, 12.4), P(E1, 12), P(E1, DEPTH), P(-0.4, DEPTH)], 0.079, 8);

  // stalli: quelli a sud contro il cordolo della scuola, quelli a nord contro la siepe
  const S0 = 0.6, ST = 2.45, NS = 10; for (let i = 0; i <= NS; i++) bar(P(S0 + ST * i, 0.1), P(S0 + ST * i, 5), 0.12, i === NS ? Y : WH); bar(P(S0, 5), P(S0 + ST * NS, 5), 0.12);
  const T0 = 2.2, NT = 13; for (let i = 0; i <= NT; i++) bar(P(T0 + ST * i, 10.2), P(T0 + ST * i, DEPTH - 0.1), 0.12); bar(P(T0, 10.2), P(T0 + ST * NT, 10.2), 0.12);
  const C1 = [['#22262a', 'hatchback'], ['#f0f1ef', 'suv'], null, ['#20242a', 'suv'], ['#e9eae8', 'compact'], ['#23272b', 'hatchback'], ['#9aa0a5', 'compact'], ['#24508e', 'suv'], ['#2b5fb0', 'hatchback'], ['#eef0ee', 'compact']];
  C1.forEach((c, i) => { if (c) { const p = P(S0 + ST * (i + 0.5), 2.45 + r() * 0.25); car(...p, ...dirS, ...c); } });
  const C2 = [['#e8eae9', 'suv'], null, ['#eef0ee', 'compact'], ['#8f959a', 'minivan'], null, null, null, ['#2c5fa8', 'hatchback'], ['#5d6165', 'suv'], ['#b9bdbf', 'hatchback'], ['#2c4658', 'compact'], null, null];
  C2.forEach((c, i) => { if (c) { const p = P(T0 + ST * (i + 0.5), 12.7 - r() * 0.2); car(...p, ...nx, ...c); } });

  // stalli elettrici: due fasce tratteggiate gialle, simboli verdi, colonnina, paletti
  const x2 = S0 + ST * NS, h2 = x2 + 2.6, h3 = h2 + 1.7, h4 = h3 + 2.6, h5 = h4 + 1.5, bx = (a, b) => { for (const [p, q] of [[[a, 0.15], [a, 5]], [[b, 0.15], [b, 5]], [[a, 5], [b, 5]]]) bar(P(...p), P(...q), 0.14, Y); for (let n = 0.5; n < 3.9; n += 1.15) poly('paint', Y, [P(a + 0.07, n), P(b - 0.07, n + 0.75), P(b - 0.07, n + 1.2), P(a + 0.07, n + 0.45)], 0.1185); };
  bx(h2, h3); bx(h4, h5); for (const a of [x2, h3]) { bar(P(a, 5), P(a + 2.6, 5), 0.14, Y); decal('s_ev', ...P(a + 1.3, 4.35), ...dirS, 1.1, 0.9); } bar(P(h5, 5), P(E1 - 0.2, 5), 0.12);
  colonnina(o, P((h2 + h3) / 2, 1.5), rod, pic); for (const d of [-0.28, 0.42]) { const p = P((h2 + h3) / 2 + d, 3.2 + d * 0.4); kit.base = M4(...p); for (let k = 0; k < 5; k++) cyl('matte', k % 2 ? '#eeeae2' : '#c8452f', 0, 0, 0.045, 0.045, 0.08 + k * 0.21, 0.08 + (k + 1) * 0.21, 10); I(); dot(...p, 0.07, 1.1); }
  car(...P(x2 + 1.3, 2.5), ...dirS, '#e6e8e6', 'compact');

  // frecce di corsia, arresto all'uscita, tombini e chiusini
  const arrow = (e, n, s) => { const a = (u, v) => P(e + u * s, n + v); poly('paint', WH, [a(-1.6, -0.1), a(0.2, -0.1), a(0.2, -0.45), a(1.7, 0), a(0.2, 0.45), a(0.2, 0.1), a(-1.6, 0.1)], 0.118); }; arrow(27, 6.6, 1); arrow(14, 6.6, 1); arrow(20, 8.8, -1); arrow(8, 8.8, -1); bar(P(E1 + 0.6, 4.2), P(E1 + 0.6, 7.6), 0.45); decal('STOP', ...P(E1 - 1.6, 5.9), ...ex, 1.8, 2.1);
  for (let e = 23.5; e < E1 - 2; e += 2.6) bar(P(e, 7.7), P(e + 1.4, 7.7), 0.12); { const p = P(E1 - 0.4, 9.6); kit.base = M4(...p, ROT + 0.2); kit.box('conc', '#b9b4a6', -0.8, 0.8, 0.08, 0.108, -0.65, 0.65); kit.box('dark', '#5b4a40', -0.58, 0.58, 0.1, 0.116, -0.44, 0.44); for (let k = -5; k <= 5; k++) kit.box('dark', '#45382f', k * 0.1 - 0.012, k * 0.1 + 0.012, 0.116, 0.12, -0.42, 0.42); I(); } manhole(...P(4.2, 7.4), ROT, 0.4); manhole(...P(17, 7.9), ROT, 0.3);

  // a sud: striscia rialzata di cemento fra cordolo e recinzione, con lampioni e quadri elettrici; varchi coi cordoli spezzati
  poly('gravel', '#b9b3a6', [P(-0.6, -1.3), P(E1, -1.3), P(E1, -0.05), P(-0.6, -0.05)], 0.11, 3); for (let e = -0.5; e < E1; e += 2.5) if (Math.round(e) % 13 !== 4) curb(P(e, 0), P(Math.min(E1, e + 2.4), 0), r() < 0.5 ? '#a39e92' : '#8f8b80', 0.22); poly('gravel', '#a5a196', [P(27.5, -1.2), P(E1, -1.2), P(E1, -0.06), P(27.5, -0.06)], 0.16, 2);
  for (const e of [7, 18.5, 27]) lamp(o, P(e, -0.55), nx); for (const e of [9, 21, 33.2]) lamp(o, P(e, DEPTH + 0.5), dirS);
  quadri(o, K);
  { const p = P(33.6, -0.75); sign(...p, ...nx, ['P'], 2.55); kit.base = M4(...p, Math.atan2(nx[0], -nx[1])); const g = new THREE.PlaneGeometry(0.58, 0.52); g.translate(0, 2.27, 0.052); kit.box('metal', '#9aa0a3', -0.29, 0.29, 2.01, 2.53, 0.03, 0.05); kit.add('sg_ev', g, '#ffffff'); I(); }
  sign(...P(E1 + 0.4, 2.6), -ex[0], -ex[1], ['right', 'stop'], 1.95); sign(...P(34.4, DEPTH + 0.5), ...dirS, ['no'], 2.3);

  // a nord: cordolo, striscia d'erba, siepe sopra il muretto; alberi giovani e spogli in fondo
  curbs([P(-0.4, DEPTH), P(12, DEPTH), P(24, DEPTH), P(E1 + 0.2, DEPTH)], '#a9a498'); lawn([P(-0.4, DEPTH + 0.1), P(E1, DEPTH + 0.1), P(E1, DEPTH + 1.3), P(12, DEPTH + 1.3), P(12, DEPTH + 6), P(-9, DEPTH + 6), P(-9, DEPTH - 0.6), P(-0.4, DEPTH - 0.6)], 0.1);
  const wall = (a, b) => seg(P(a, DEPTH + 1.4), P(b, DEPTH + 1.4), (L) => { kit.box('plaster', '#ddd2c2', 0, L, 0, 0.55, -0.12, 0.12); kit.box('conc', '#b98a72', 0, L, 0.55, 0.62, -0.16, 0.16); }); wall(12, E1 + 1);
  hedge(P(12.2, DEPTH + 1.9), P(21.5, DEPTH + 1.9), 'laurel', 2.0, 1.0); hedge(P(21.5, DEPTH + 1.9), P(E1 + 0.6, DEPTH + 1.9), 'photinia', 1.9, 1.0); hedge(P(-9, DEPTH + 6.4), P(12, DEPTH + 6.4), 'laurel', 2.4, 1.1);
  for (const [e, n, sp, H, w, c] of [[-4.5, 18, 'broad', 6.2, 1.05, '#8a8c44'], [-0.5, 19, 'broad', 5.4, 1, '#a08a3e'], [4, 18.4, 'broad', 6.6, 1, '#7f8a42'], [9, 18.8, 'broad', 5.2, 1.1, '#94803c'], [26, 18.6, 'dead', 6.6, 1.1, '#6a6252']]) tree(sp, ...P(e, n), H, w, c, 0.62, 0.15);
  for (let k = 0; k < 14; k++) shrub(...P(-8 + r() * 18, DEPTH + 2.2 + r() * 3), 0.5 + r() * 0.7, 1.3, r() < 0.4 ? '#8f8746' : '#5f7a3a');
  for (const [k, H] of [[1, 11], [0.86, 9.5]]) addTree('atlas', -193, -112, H, { w: 0.8 / Math.sqrt(k), tint: leafTint('#5c7566', 0.5) }); dot(-193, 112, 0.4, 5);

  // marciapiede di cemento del corpo basso, coi bidoni
  poly('gravel', '#a5a196', [[-177.25, 79.6], [-180, 95.4], P(-0.9, DEPTH + 0.3), P(-0.45, DEPTH), P(-0.45, -0.1), P(-0.6, -1.3)], 0.155, 1.6); curbs([P(-0.42, -0.1), P(-0.42, 7.5), P(-0.42, DEPTH)], '#97928a');
  const wb = (e, n, c, lid, w, h, d) => { K(e, n, 0.16, Math.PI / 2); // i bidoni guardano il parcheggio
    kit.prism('matte', c, [[-w / 2 + 0.05, 0.12], [w / 2 - 0.05, 0.12], [w / 2, h], [-w / 2, h]], -d / 2, d / 2); kit.box('matte', lid, -w / 2 - 0.03, w / 2 + 0.03, h, h + 0.07, -d / 2 - 0.03, d / 2 + 0.04); kit.box('matte', lid, -w / 2 + 0.06, w / 2 - 0.06, h + 0.07, h + 0.13, -d / 2 + 0.05, d / 2 - 0.08); kit.box('matte', '#f0efe8', -0.14, 0.14, h * 0.5, h * 0.82, d / 2, d / 2 + 0.008);
    for (const s of [-1, 1]) { kit.box('dark', '#1d1f21', s * (w / 2 - 0.12) - 0.04, s * (w / 2 - 0.12) + 0.04, 0, 0.16, -d / 2 + 0.05, -d / 2 + 0.2); kit.box('dark', '#1d1f21', s * (w / 2 - 0.12) - 0.04, s * (w / 2 - 0.12) + 0.04, 0, 0.16, d / 2 - 0.2, d / 2 - 0.05); for (let k = 0; k < 3; k++) kit.box('matte', k % 2 ? '#f2f0ea' : '#cf3a30', s * (w / 2 - 0.13) - 0.06, s * (w / 2 - 0.13) + 0.06, h * 0.45 + k * 0.11, h * 0.45 + (k + 1) * 0.11, d / 2, d / 2 + 0.01); } I(); const p = P(e, n); col.addPolygon(boxPolyRot(p[0], -p[1], d / 2, w / 2, ROT), h); };
  wb(-2.1, 9.2, '#3f6a3a', '#4a7a44', 1.35, 1.1, 0.95); wb(-2.05, 10.75, '#3c6638', '#4a7a44', 1.35, 1.1, 0.95); wb(-2.1, 12.3, '#2c2f33', '#7c8388', 1.35, 1.1, 0.95); for (const n of [2.6, 3.3, 4.0]) wb(-3.3, n, '#e08f1c', '#e89a26', 0.6, 0.98, 0.7); wb(-3.9, 0.6, '#2a55a8', '#2f5fb8', 0.5, 0.9, 0.5); wb(-3.85, 1.2, '#3f6a3a', '#4a7a44', 0.5, 0.9, 0.5);
  manhole(...P(-1.6, 13.8), ROT, 0.3);
}

// lampione nero sottile col becco curvo
function lamp({ kit, M4, cyl, I, dot, world }, [x, y], d) {
  const C = '#22272b', rot = Math.atan2(d[1], d[0]), H = 5.5; kit.base = M4(x, y, rot); cyl('metal', C, 0, 0, 0.085, 0.07, 0, H, 10); cyl('metal', C, 0, 0, 0.12, 0.12, 0, 0.18, 10); cyl('metal', C, 0, 0, 0.095, 0.095, H - 0.05, H + 0.1, 10);
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, H], [0.02, H + 0.35], [0.3, H + 0.85], [0.36, H + 1.12], [0.48, H + 1.27], [0.75, H + 1.3]].map((p) => new THREE.Vector3(p[0], p[1], 0))), 16, 0.035, 7); kit.add('metal', g, C);
  const t = new THREE.SphereGeometry(0.2, 12, 6); t.scale(1.15, 0.28, 0.75); t.translate(0.86, H + 1.29, 0); kit.add('metal', t, C); kit.box('matte', '#fff3d6', 0.7, 1.02, H + 1.22, H + 1.245, -0.1, 0.1); I(); dot(x, y, 0.1, 6);
  world.extraLamps.push({ x, y, ang: rot, bulb: new THREE.Vector3(x + d[0] * 0.86, H + 1.1, -(y + d[1] * 0.86)) });
}

// colonnina di ricarica: corpo magenta rastremato, cappello nero, due cavi appesi
function colonnina({ kit, col, M4, I, seg }, [x, y], rod, pic) {
  const M = M4(x, y, ROT + Math.PI / 2 + 0.12, 0.08); kit.base = M; // il fronte guarda l'ingresso (est)
  const h = 1.9, k = '#1b1d20'; kit.box('dark', k, -0.44, 0.44, 0, 0.1, -0.34, 0.34); kit.prism('matte', '#c40f66', [[-0.4, 0.1], [0.36, 0.1], [0.46, h], [-0.46, h]], -0.3, 0.3);
  { const g = new THREE.PlaneGeometry(0.8, h - 0.1), p = g.attributes.position; p.setX(0, -0.455); p.setX(1, 0.455); p.setX(2, -0.395); p.setX(3, 0.355); g.translate(0, (h + 0.1) / 2, 0.304); kit.add('s_col', g, '#ffffff'); }
  kit.box('dark', k, -0.5, 0.5, h, h + 0.2, -0.36, 0.38); kit.box('dark', '#2a2d30', -0.5, -0.4, h - 0.12, h + 0.16, 0.2, 0.46); kit.box('dark', k, 0.43, 0.58, 0.95, 1.3, -0.1, 0.16); kit.box('dark', k, -0.58, -0.43, 0.95, 1.3, -0.1, 0.16);
  const cable = (pts, c, R = 0.02) => kit.add('matte', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, R, 6), c);
  cable([[-0.46, h + 0.1, 0.42], [-0.72, 1.7, 0.45], [-0.76, 1.1, 0.42], [-0.55, 0.45, 0.46], [-0.1, 0.14, 0.5], [0.4, 0.2, 0.46], [0.66, 0.6, 0.3], [0.56, 1.1, 0.1]], '#6d757a'); cable([[-0.4, h + 0.06, 0.4], [-0.15, 1.5, 0.44], [0.2, 1.28, 0.44], [0.5, 1.36, 0.36], [0.52, h, 0.3]], '#5a6166', 0.018); cable([[0.52, h + 0.02, 0.3], [0.74, 1.3, 0.3], [0.78, 0.7, 0.3], [0.6, 0.35, 0.3], [0.5, 0.9, 0.2]], '#26292c');
  kit.box('dark', '#101214', 0.5, 0.62, 1.1, 1.22, 0.1, 0.34); I(); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.5, ROT), 2);
}

// quadri elettrici grigi sulla striscia di cemento, fioriera di granito sull'angolo
function quadri({ kit, col, I }, K) {
  const tri = (x, y, z) => { kit.prism('matte', '#1c1c1a', [[x - 0.075, y], [x + 0.075, y], [x, y + 0.13]], z, z + 0.004); kit.prism('matte', '#efc22e', [[x - 0.056, y + 0.011], [x + 0.056, y + 0.011], [x, y + 0.108]], z + 0.004, z + 0.007); kit.box('matte', '#1c1c1a', x - 0.006, x + 0.006, y + 0.03, y + 0.07, z + 0.007, z + 0.009); };
  const cab = (e, w, h, d, c, c2, y0) => { K(e, -0.62, 0.16, Math.PI); kit.box('metal', '#6a7178', -w / 2 - 0.02, w / 2 + 0.02, 0, y0, -d / 2 - 0.02, d / 2 + 0.02); kit.box('metal', c, -w / 2, w / 2, y0, h, -d / 2, d / 2); kit.box('metal', c2, -w / 2 + 0.05, w / 2 - 0.05, y0 + 0.06, h - 0.07, d / 2, d / 2 + 0.018); kit.box('metal', c2, -w / 2 - 0.03, w / 2 + 0.03, h, h + 0.05, -d / 2 - 0.03, d / 2 + 0.04); kit.box('dark', '#2b2f33', w / 2 - 0.15, w / 2 - 0.1, h * 0.52, h * 0.62, d / 2 + 0.018, d / 2 + 0.04); tri(0.02, h * 0.56, d / 2 + 0.018); kit.box('matte', '#e6e7e3', -w / 2 + 0.14, -w / 2 + 0.34, h * 0.8, h * 0.85, d / 2 + 0.018, d / 2 + 0.021); for (let k = 0; k < 4; k++) kit.box('dark', '#30353a', -w / 2 + 0.1, w / 2 - 0.1, y0 + 0.12 + k * 0.035, y0 + 0.13 + k * 0.035, d / 2 + 0.018, d / 2 + 0.02); I(); const p = P(e, -0.62); col.addPolygon(boxPolyRot(p[0], -p[1], w / 2, d / 2, ROT), h); };
  cab(29.3, 0.95, 1.95, 0.6, '#566069', '#5f6a74', 0.42); cab(30.3, 0.95, 1.95, 0.6, '#566069', '#5f6a74', 0.42); cab(31.8, 0.68, 1.2, 0.42, '#a9afb5', '#b6bcc1', 0.3);
  K(E1 - 0.9, -0.55, 0.1); const G = '#7a665f', G2 = '#8d7870', w = 0.75, d = 0.36; for (const s of [-1, 1]) { kit.box('pebble', G, -w, w, 0, 0.72, s * d - 0.05, s * d + 0.05); kit.box('pebble', G, s * w - 0.05, s * w + 0.05, 0, 0.72, -d, d); kit.box('conc', G2, -w - 0.06, w + 0.06, 0.72, 0.77, s * d - 0.06, s * d + 0.06); kit.box('conc', G2, s * w - 0.06, s * w + 0.06, 0.72, 0.77, -d, d); } kit.box('matte', '#3d332b', -w, w, 0.4, 0.5, -d, d);
  for (let k = 0; k < 6; k++) { const g = new THREE.ConeGeometry(0.04, 0.5 + (k % 3) * 0.12, 4); g.rotateZ((k - 2.5) * 0.14); g.translate((k - 2.5) * 0.22, 0.75, (k % 2 - 0.5) * 0.2); kit.add('leaf', g, k % 2 ? '#8c7a48' : '#6f7a42'); } I(); const p = P(E1 - 0.9, -0.55); col.addPolygon(boxPolyRot(p[0], -p[1], 0.8, 0.42, ROT), 0.8);
}

// ---------------------------------------------------------------- recinzioni
const FX = [[-129.0, 33.6], [-131.0, 45.5], [-133.6, 60.0], [-136.9, 84.6]]; // rete lungo il marciapiede, da sud a nord
const GATE = [58.6, 62.0], onF = (y) => { for (let i = 1; i < FX.length; i++) if (y <= FX[i][1] || i === FX.length - 1) { const a = FX[i - 1], b = FX[i], t = (y - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, y]; } };
function recinti({ kit, col, r, I, seg, lineCol, netting, M4 }) {
  const BLK = '#23282c', panel = (A, B, h = 1.35) => { // pannelli neri a maglia rettangolare con le pieghe, pali quadrati
    seg(A, B, (L) => {
      const n = Math.max(1, Math.round(L / 2.5)), prof = [[0, 0], [0.1, 0], [0.13, 0.045], [0.16, 0], [0.48, 0], [0.51, 0.045], [0.54, 0], [0.86, 0], [0.89, 0.045], [0.92, 0], [1, 0]], pos = [], uv = [];
      for (let i = 1; i < prof.length; i++) { const [a, za] = prof[i - 1], [b, zb] = prof[i], v = [[0, a, za], [L, a, za], [L, b, zb], [0, b, zb]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(v[k][0], 0.08 + v[k][1] * h, v[k][2]); uv.push(v[k][0] / 0.25, v[k][1]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); kit.add('s_wire', g, BLK);
      for (let i = 0; i <= n; i++) { const x = L * i / n; kit.box('metal', BLK, x - 0.032, x + 0.032, 0, h + 0.17, -0.06, 0.004); kit.box('metal', '#15181a', x - 0.036, x + 0.036, h + 0.17, h + 0.19, -0.064, 0.008); }
    }); lineCol(A, B, 0.1, h);
  };
  panel(P(E1 - 0.1, -1.25), P(18, -1.25)); panel(P(18, -1.25), P(-0.6, -1.25)); panel(P(-0.6, -1.25), P(-2.6, -1.25)); // davanti alla scuola
  { const a = P(-2.6, -1.25), b = P(-4.6, -1.4); seg(a, b, (L) => { // cancelletto grigio verso il corpo basso
    for (const x of [0, L]) kit.box('metal', '#8b9499', x - 0.035, x + 0.035, 0, 2.05, -0.035, 0.035); for (const y of [0.15, 1.05, 1.9]) kit.box('metal', '#8b9499', 0.05, L - 0.05, y, y + 0.04, -0.02, 0.02); for (let x = 0.14; x < L - 0.08; x += 0.11) kit.box('metal', '#98a1a6', x - 0.008, x + 0.008, 0.15, 1.92, -0.008, 0.008); }); lineCol(a, b, 0.1, 1.9); }
  // rete zincata su cordolo di cemento lungo la strada, col cancello a sbarre grigie
  const zinc = (y0, y1) => { const n = Math.max(1, Math.round((y1 - y0) / 7.5)); for (let i = 0; i < n; i++) { const A = onF(y0 + (y1 - y0) * i / n), B = onF(y0 + (y1 - y0) * (i + 1) / n); seg(A, B, (L) => { kit.box('conc', '#8a8274', -0.02, L + 0.02, 0, 0.3, -0.1, 0.1); kit.box('leaf', '#5d6a3a', L * r() * 0.6, L * (0.7 + r() * 0.3), 0.28, 0.315, -0.07, 0.09); }); netting(A, B, 1.45, { step: 2.5, post: '#8f979b', color: '#9aa0a2' }); } };
  zinc(45.5, GATE[0]); zinc(GATE[1], 84.6);
  { const A = onF(GATE[0]), B = onF(GATE[1]); seg(A, B, (L) => { const c = '#9aa2a7'; for (const x of [0, L / 2 - 0.03, L]) kit.box('metal', '#858d92', x - 0.045, x + 0.045, 0, 1.85, -0.045, 0.045); for (const y of [0.16, 1.55]) kit.box('metal', c, 0, L, y, y + 0.045, -0.02, 0.02); for (let x = 0.14; x < L; x += 0.125) kit.box('metal', c, x - 0.011, x + 0.011, 0.16, 1.72, -0.011, 0.011); for (let x = 0.4; x < L; x += L / 2) { const g = new THREE.BoxGeometry(1.5, 0.035, 0.025); g.rotateZ(0.75); g.translate(x + 0.45, 0.85, 0.02); kit.add('metal', g, c); } kit.box('dark', '#3b4145', L / 2 - 0.1, L / 2 + 0.1, 0.9, 1.05, -0.05, 0.05); }); lineCol(A, B, 0.1, 1.7); }
  // angolo col parcheggio: palo zincato controventato
  seg(onF(84.6), P(E1 - 0.1, -1.25), (L) => { kit.box('s_stone', '#8f877a', 0, L, 0, 0.25, -0.1, 0.1); }); netting(onF(84.6), P(E1 - 0.1, -1.25), 1.45, { step: 2.5, post: '#8f979b', color: '#9aa0a2' });
  { const c = onF(84.6); for (const a of [-1.45, 2.95]) { kit.base = M4(c[0], c[1], a); const g = new THREE.CylinderGeometry(0.025, 0.025, 2.0, 6); g.rotateZ(0.85); g.translate(0.72, 0.75, 0); kit.add('metal', g, '#848c91'); } I(); }
  netting([-163.4, 44.6], [-148, 46.8], 1.5, { step: 2.6, post: '#7d858a', color: '#8f9698' }); netting([-148, 46.8], onF(45.5), 1.5, { step: 2.6, post: '#7d858a', color: '#8f9698' }); netting([-167, 50.2], [-163.4, 44.6], 1.5, { step: 2.6, post: '#7d858a', color: '#8f9698' });
}

// ---------------------------------------------------------------- marciapiede rosso di via Monte Grappa
function marciapiede(o, mkChain) {
  const { kit, I, M4, poly, dot, curb, bar, cyl, tree, sign, decal, lampTall, hedge, seg, manhole, r, col } = o, C = mkChain([[-121.7, 38.2], [-129.3, 83.1], [-130.6, 95.4], [-136, 136.3]]), R = o.road(C), IN = -2.85; // o < 0 = ovest, lato scuola
  const yOf = (s) => C.at(s).y, sAt = (y) => { let a = 0, b = C.len; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (yOf(m) < y) a = m; else b = m; } return a; }, edge = (s) => { const q = C.at(s), f = onF(Math.min(84.6, Math.max(45.5, q.y))); return -Math.hypot(f[0] - q.x, f[1] - q.y) + 0.2; };
  const s0 = sAt(45.2), s1 = sAt(84.8), N = 16, A = [], Bq = []; for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N; A.push(C.p(s, IN)); Bq.push(C.p(s, edge(s))); } poly('path', RED, [...A, ...Bq.reverse()], 0.135, 8); R.runCurb(s0, s1, IN, '#b4afa4');
  // davanti al parcheggio: il rosso prosegue, poi cubetti di porfido fino all'asfalto
  const k0 = P(E1, -1.2), k1 = P(E1, 3.2), k2 = P(E1, 12.1), k3 = P(E1, DEPTH + 1.2), sa = sAt(89.4), sb = sAt(98.6), sc = sAt(104);
  poly('path', RED, [C.p(s1, IN), C.p(sa, IN), C.p(sa, -4.8), k1, k0, onF(84.6)], 0.134, 8); R.runCurb(s1, sa, IN, '#b4afa4'); curb(k0, k1, '#a9a498', 0.2); curb(k1, C.p(sa, -4.8), '#b4afa4');
  poly('setts', '#9a7f74', [C.p(sa, IN + 0.1), C.p(sAt(93.5), IN + 0.1), C.p(sb, IN + 0.1), C.p(sb, -5), k2, k1, C.p(sa, -4.8)], 0.1, 2); poly('path', RED, [C.p(sb, IN), C.p(sc, IN), C.p(sc, -6.6), k3, k2, C.p(sb, -5)], 0.134, 8); R.runCurb(sb, sc, IN, '#b4afa4'); curb(k2, k3, '#a9a498', 0.2);
  for (const [a, b] of [[sAt(70), sAt(80)]]) R.band('setts', '#8e8078', a, b, IN - 0.15, IN - 1.5, 0.14, 2);
  R.band('path', RED, sc, sAt(116), IN, -5.2, 0.134, 8); R.runCurb(sc, sAt(116), IN, '#b4afa4');
  for (let k = 0; k < 9; k++) { const s = s0 + 2 + r() * (s1 - s0 - 4), p = C.p(s, IN - 0.8 - r() * 2.4); poly('path', k % 2 ? '#ab6f67' : '#8a4e48', Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283, q = 0.12 + r() * 0.3; return [p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q]; }), 0.1365, 8); } // vernice scrostata
  // alberelli potati nelle conche, archetti, lampioni a frusta, cartelli
  for (const [y, sp, H, c] of [[50, 'broad', 4.6, '#8c8a3c'], [66, 'broad', 4.2, '#a4863a'], [72.5, 'magnolia', 4.4, '#3a5a2c'], [79, 'broad', 3.8, '#93873c']]) { const s = sAt(y), p = C.p(s, edge(s) + 0.75); tree(sp, ...p, H, 1.05, c, sp === 'magnolia' ? 0.42 : 0.6, 0.14); kit.base = M4(...p); const g = new THREE.TorusGeometry(0.5, 0.06, 5, 18); g.rotateX(Math.PI / 2); g.translate(0, 0.16, 0); kit.add('conc', g, '#a9a498'); cyl('leaf', '#5d6b38', 0, 0, 0.46, 0.4, 0.12, 0.18, 12); I(); }
  for (const y of [57.5, 60.2, 63]) { const q = C.at(sAt(y), IN - 0.35); kit.base = M4(q.x, q.y, q.rot); const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1, 0], [-1, 0.85], [-0.85, 1], [0.85, 1], [1, 0.85], [1, 0]].map(([a, b]) => new THREE.Vector3(a, b, 0))), 24, 0.028, 7); kit.add('metal', t, '#a9b0b4'); kit.box('metal', '#a9b0b4', -1, 1, 0.52, 0.56, -0.015, 0.015); I(); col.addPolygon(boxPolyRot(q.x, -q.y, 1, 0.08, q.rot), 1); }
  for (const y of [54, 88, 112]) { const q = C.at(sAt(y), IN - 0.45); lampTall(q.x, q.y, q.ty, -q.tx, 8, '#8f989d'); }
  { const s = sAt(87.6), q = C.at(s, IN - 0.75); sign(q.x, q.y, q.tx, q.ty, ['end'], 2.2); const p = C.p(sAt(84.6), -6.5), rot = Math.atan2(0.93, 0.36); kit.base = M4(p[0], p[1], rot); cyl('metal', '#a9afb3', 0, 0, 0.032, 0.032, 0, 3.3, 8); kit.disk('metal', '#9aa0a3', 0, 2.3, 0.3, 0.03, 0.05); const g = new THREE.PlaneGeometry(0.6, 0.6); g.translate(0, 2.3, 0.054); kit.add('sg_right', g, '#ffffff'); kit.box('metal', '#9aa0a3', -0.5, 0.5, 2.8, 3.06, 0.03, 0.05); const w = new THREE.PlaneGeometry(1, 0.26); w.translate(0, 2.93, 0.054); kit.add('s_one', w, '#ffffff'); I(); dot(...p, 0.06, 3); }
  seg([-138.2, 104.6], [-139.6, 112], (L) => { kit.box('plaster', '#e6dccd', 0, L, 0, 0.7, -0.12, 0.12); kit.box('conc', '#c98a78', 0, L, 0.7, 0.77, -0.16, 0.16); }); hedge([-139, 104.8], [-140.4, 112], 'photinia', 1.9, 0.9); manhole(...C.p(sAt(76), -1.2), C.at(sAt(76)).rot, 0.35); manhole(...C.p(sAt(91), 0.8), C.at(sAt(91)).rot, 0.45);
}

// ---------------------------------------------------------------- cortile in ghiaia
function cortile({ kit, r, I, M4, poly, tree, shrub, col, hedge }) {
  const G = '#a39c8e'; poly('gravel', G, [[-167.1, 50.6], [-163.4, 44.6], [-148, 46.8], onF(45.5), onF(60), onF(84.6), P(E1 - 0.1, -1.3), P(18, -1.3), P(-0.6, -1.3), P(-4.8, -1.4), [-177.2, 79.3], [-175.5, 69.6], [-148.1, 74.3], [-146.4, 65.2], [-168.8, 61.4]], 0.06, 3);
  // aiuola di terra e foglie lungo la rete: fotinie, magnolia, alberi spogli
  const bed = [onF(46), onF(57.8)], b2 = [onF(62.6), onF(84)]; for (const [a, b] of [bed, b2]) { const pts = [[a[0] - 0.1, a[1]], [b[0] - 0.1, b[1]]]; for (let k = 8; k >= 0; k--) pts.push([a[0] + (b[0] - a[0]) * k / 8 - 2.4 - r() * 1.4, a[1] + (b[1] - a[1]) * k / 8]); poly('gravel', '#7d6f58', pts, 0.07, 2); }
  for (const [y, d, sp, H, w, c, l] of [[47.5, 2, 'broad', 6.4, 1, '#7c8a3e', 0.6], [52, 1.6, 'dead', 5.6, 1.2, '#6a6252', 0.6], [56.4, 2.1, 'broad', 7.2, 0.8, '#9a7a3a', 0.6], [65, 2.4, 'broad', 8.2, 1.05, '#a8983e', 0.62], [69.5, 1.5, 'magnolia', 6, 1.1, '#34522a', 0.4], [76, 2.2, 'dead', 6.4, 1.1, '#6a6252', 0.6], [81, 1.6, 'broad', 5, 1.1, '#8f8a40', 0.6]]) { const p = onF(y); tree(sp, p[0] - d, p[1], H, w, c, l, 0.2); }
  for (const [y, d, H, c] of [[48.8, 1.2, 2.6, '#8e3f32'], [50.6, 2.4, 2.2, '#9a4a36'], [54, 1.2, 2.4, '#4c7034'], [57, 1.1, 1.5, '#5c7a38'], [63.4, 1, 1.4, '#5c7a38'], [67.4, 1.6, 2.6, '#8e3f32'], [72.8, 1.4, 2.2, '#a0503a'], [74.4, 2.2, 1.6, '#55743a'], [79, 1.1, 1.3, '#6a7c3c']]) { const p = onF(y); shrub(p[0] - d, p[1], H, 1.2, c, 0.55); }
  hedge([-162.6, 45.4], [-149, 47.4], 'laurel', 1.7, 0.8); for (const [x, y, H, c] of [[-158, 48, 4.6, '#8e3f32'], [-141, 48.2, 4.2, '#55743a'], [-136, 47.8, 3.4, '#7c8a3e']]) tree('broad', x, y, H, 1.05, c, 0.5, 0.15);
  // rastrelliere nere a spirale
  const rack = (x, y, rot, n) => { kit.base = M4(x, y, rot); for (let k = 0; k < n; k++) { const g = new THREE.TorusGeometry(0.3, 0.02, 5, 16, Math.PI * 1.25); g.rotateZ(-0.4); g.rotateY(Math.PI / 2 + 0.35); g.translate((k - (n - 1) / 2) * 0.42, 0.38, 0); kit.add('metal', g, '#2a2d30'); } for (const z of [-0.28, 0.28]) kit.box('metal', '#2a2d30', -n * 0.21, n * 0.21, 0.07, 0.11, z - 0.02, z + 0.02); I(); col.addPolygon(boxPolyRot(x, -y, n * 0.21, 0.3, rot), 0.7); };
  rack(...P(31.5, -2.1), ROT, 7); rack(...P(27.6, -2.1), ROT, 7); { const p = onF(73.5); rack(p[0] - 0.75, p[1], 1.72, 10); }
  for (const [x, y, a] of [[-163.6, 58.4, 0.17], [-158.2, 59.3, 0.17]]) { kit.base = M4(x, y, a); for (const z of [-0.2, 0, 0.2]) kit.box('matte', '#8a6442', -0.9, 0.9, 0.44, 0.49, z - 0.08, z + 0.08); for (const z of [0.2, 0.36]) kit.box('matte', '#8a6442', -0.9, 0.9, 0.36 + z * 1.6, 0.48 + z * 1.6, -0.3, -0.26); for (const q of [-0.7, 0.7]) kit.box('dark', '#26292b', q - 0.03, q + 0.03, 0, 0.95, -0.28, 0.24); I(); col.addPolygon(boxPolyRot(x, -y, 0.9, 0.3, a), 0.6); } // panchine al sole
  { const p = [-144.9, 67.2]; kit.base = M4(...p); kit.box('matte', '#8b7a5c', -0.25, 0.25, 0.1, 0.9, -0.25, 0.25); kit.box('matte', '#d6cf4e', -0.27, 0.27, 0.9, 0.98, -0.27, 0.27); I(); } // pozzetto all'angolo
}
