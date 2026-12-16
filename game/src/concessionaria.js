// Concessionaria d'auto di via Marconi, subito a est di via Carducci (rilievo Street View 2018-2025, immagini usate
// solo come riferimento visivo; marchi e nomi generici, nessun marchio reale).
//  - salone (OSM 367674219): corpo basso a tetto piano, vetrate a tutta altezza arretrate dietro i pilastri quadri
//    grigi; sopra corre la fascia: blu notte con stemma e scritta bianchi sul primo tratto del fronte est, bianca con
//    la scritta rossa sul resto, grigio chiaro sul lato sud. Dentro: auto esposte, bancone, parete blu con lo stemma.
//  - palazzina uffici (OSM 367673321): due piani più il sottotetto, intonaco grigio-azzurro, timpano verso sud con la
//    fila di finestrelle, balcone centrale a parapetto pieno chiaro, avvolgibili bianchi, tetto a due falde scuro.
//  - officina (OSM 367670251, pianta a U attorno alla palazzina): corpo basso grigio scuro; l'ala est è una terrazza con
//    la ringhiera, l'ala nord è l'officina coi portoni sezionali verso la strada laterale.
//  - piazzale (dealerLot): autobloccanti grigi, cordolo e ringhiera grigia a piatti verticali lungo via Marconi e la
//    strada laterale, cancello scorrevole aperto, auto in vendita in file, totem e insegne, fari del piazzale.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, edgesOf, facadeFrame, boxPolyRot } from './landmarks.js';
import { Collision } from './collision.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const SHOWROOM_ID = 367674219, OFFICE_ID = 367673321, ANNEX_ID = 367670251;

// piante (dati: x est, y nord)
const SHOWROOM_P = [[547.8, 535.3], [547.8, 535.8], [551.2, 536.2], [554.3, 512.1], [546.6, 511.3], [543.7, 534.7]];
const OFFICE_P = [[546.5, 546.1], [563.3, 548.1], [564.6, 537.8], [547.8, 535.8]];
const ANNEX_W = [[543.4, 534.7], [547.8, 535.3], [546.5, 546.1], [542.05, 545.6]];
const ANNEX_N = [[542.05, 545.6], [546.5, 546.1], [563.3, 548.1], [567.08, 548.5], [566.0, 557.1], [541.0, 554.1]];
const ANNEX_E = [[564.6, 537.8], [568.4, 538.0], [567.08, 548.5], [563.3, 548.1]];

// colori (rilievo 2023-2025)
const NAVY = '#1c2b4e', FASCIA_W = '#eef0ef', FASCIA_G = '#d3d6d8', PILLAR = '#a2a8ae', ALU = '#3a3f45';
const OFF_WALL = '#7f878f', OFF_PLINTH = '#5f666d', PARAPET = '#b3b8bd', ROOF = '#45494e', SHUT = '#e7e9ea', FRAME = '#dfe2e4';
const ANNEX = '#5a6067', COPE = '#9ba1a7', RAIL = '#8b9196';

// ---------------------------------------------------------------- utilità
const TEXS = new Map();
export function ctex(key, w, h, draw) {
  if (TEXS.has(key)) return TEXS.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEXS.set(key, t); return t;
}
const DMATS = new Map();
export function decal(scene, M, x, y, z, w, h, tex, ry = 0) {
  if (!DMATS.has(tex)) DMATS.set(tex, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, transparent: true, alphaTest: 0.3 }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), DMATS.get(tex));
  m.matrixAutoUpdate = false;
  m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(ry));
  scene.add(m);
}
let CLEAR = null; // vetro trasparente del salone: si vedono le auto esposte
function flushGlass(scene, G) {
  if (!G.length) return;
  CLEAR ||= new THREE.MeshStandardMaterial({ color: '#b5c7cf', roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
  for (const g of G) { const m = new THREE.Mesh(g, CLEAR); m.renderOrder = 2; scene.add(m); }
  G.length = 0;
}
function pane(G, M, x0, x1, y0, y1, z, t = 0.02) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, t); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); g.applyMatrix4(M); G.push(g);
}
export function extrude(kit, polyData, h0, h1, mat, color) {
  const shape = new THREE.Shape(polyData.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h1 - h0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, h0, 0);
  kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
const framesOf = (poly) => edgesOf(poly.map(W)).map((e) => ({ ...e, ...facadeFrame(e.A, e.B, e.N), L: e.len }));
const best = (E, f) => E.reduce((a, e) => (f(e) > f(a) ? e : a));
const inPolys = (x, z, polys) => polys.some((p) => Collision.pointInPoly(x, z, p));
const covered = (e, polys) => inPolys(e.mid[0] + e.N[0] * 0.6, e.mid[1] + e.N[1] * 0.6, polys);
const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
function geo(kit, mat, g, color, x, y, z) { g.translate(x, y, z); kit.add(mat, g, color); }

// ---------------------------------------------------------------- insegne (canvas)
function shield(g, x, y, s, stroke, fill) { // stemma generico: scudo con una "A" stilizzata
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-40, -48); g.lineTo(40, -48); g.lineTo(40, 6); g.quadraticCurveTo(40, 38, 0, 56); g.quadraticCurveTo(-40, 38, -40, 6); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  g.lineWidth = 7; g.strokeStyle = stroke; g.stroke();
  g.beginPath(); g.moveTo(-20, 30); g.lineTo(0, -30); g.lineTo(20, 30); g.moveTo(-11, 8); g.lineTo(11, 8); g.lineWidth = 8; g.stroke();
  g.restore();
}
function lettering(g, w, text, font, spacing, mark) { // marchio a sinistra e scritta, centrati sulla fascia
  g.font = font; g.letterSpacing = spacing; g.textBaseline = 'middle';
  const tw = g.measureText(text).width, x0 = (w - (110 + tw)) / 2;
  mark(x0 + 45); return x0 + 110;
}
const navyFasciaTex = () => ctex('cd:navy', 1024, 128, (g, w, h) => {
  const x = lettering(g, w, 'AUTOMOBILI', 'bold 74px Arial', '10px', (cx) => shield(g, cx, 64, 1.0, '#f4f5f6'));
  g.fillStyle = '#f4f5f6'; g.fillText('AUTOMOBILI', x, 68);
});
const whiteFasciaTex = () => ctex('cd:white', 1024, 128, (g, w, h) => {
  const x = lettering(g, w, 'ASSISTENZA', 'bold 70px Arial', '6px', (cx) => {
    g.strokeStyle = '#8d9297'; g.lineWidth = 9; g.beginPath(); g.arc(cx, 64, 42, 0, 7); g.stroke();
    g.fillStyle = '#c8202c'; g.beginPath(); g.arc(cx, 64, 22, 0, 7); g.fill();
  });
  g.fillStyle = '#c8202c'; g.fillText('ASSISTENZA', x, 68);
});
const wallEmblemTex = () => ctex('cd:wall', 512, 512, (g, w, h) => {
  shield(g, 256, 210, 2.6, '#f4f5f6');
  g.fillStyle = '#f4f5f6'; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.letterSpacing = '8px'; g.fillText('AUTOMOBILI', 256, 440);
});
const hoursTex = () => ctex('cd:hours', 256, 320, (g, w, h) => {
  g.fillStyle = '#f4f5f6'; g.textAlign = 'center'; g.font = 'bold 34px Arial'; g.fillText('ORARI', w / 2, 46);
  g.font = '22px Arial';
  ['lun - ven', '8.30 - 12.30', '14.30 - 19.00', '', 'sabato', '9.00 - 12.30'].forEach((t, i) => g.fillText(t, w / 2, 96 + i * 34));
  g.fillRect(40, 62, w - 80, 3);
});
const bannerTex = (k) => ctex('cd:banner' + k, 256, 600, (g, w, h) => {
  g.fillStyle = k ? '#f2f3f4' : NAVY; g.fillRect(0, 0, w, h);
  g.fillStyle = k ? '#c8202c' : '#f4f5f6'; g.textAlign = 'center';
  if (!k) { shield(g, w / 2, 110, 1.3, '#f4f5f6'); g.font = 'bold 40px Arial'; g.fillText('NUOVI', w / 2, 260); g.fillText('MODELLI', w / 2, 310); g.font = '26px Arial'; g.fillText('vieni a provarli', w / 2, 380); }
  else { g.font = 'bold 44px Arial'; g.fillText('TASSO', w / 2, 170); g.font = 'bold 150px Arial'; g.fillText('0%', w / 2, 320); g.fillStyle = NAVY; g.font = '26px Arial'; g.fillText('finanziamenti', w / 2, 400); g.fillText('su tutta la gamma', w / 2, 436); }
  g.fillStyle = k ? NAVY : '#c8202c'; g.fillRect(0, h - 40, w, 40);
});
const officinaTex = () => ctex('cd:officina', 512, 96, (g, w, h) => {
  g.fillStyle = '#f4f5f6'; g.font = 'bold 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '8px'; g.fillText('OFFICINA', w / 2, h / 2 + 3);
});
export const plaqueTex = (text, bg, fg) => ctex('cd:pl' + text + bg, 256, 96, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2, w - 16);
});
const usatoTex = () => ctex('cd:usato', 256, 360, (g, w, h) => {
  g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8d9297'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, 120, 70, 0, 7); g.stroke();
  g.fillStyle = '#c8202c'; g.beginPath(); g.arc(w / 2, 120, 36, 0, 7); g.fill();
  g.font = 'bold 62px Arial'; g.textAlign = 'center'; g.fillText('USATO', w / 2, 262);
  g.fillStyle = '#6a7076'; g.font = '28px Arial'; g.fillText('garantito', w / 2, 306);
});
const centroTex = () => ctex('cd:centro', 512, 420, (g, w, h) => {
  g.fillStyle = '#383b3f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#55595e'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#d0202c'; // "A" rossa a nastro
  g.beginPath(); g.moveTo(256, 50); g.lineTo(330, 200); g.lineTo(296, 200); g.lineTo(256, 118); g.lineTo(216, 200); g.lineTo(182, 200); g.closePath(); g.fill();
  g.fillRect(214, 150, 84, 18);
  g.fillStyle = '#f4f5f6'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('Autocentro', w / 2, 300);
  g.font = '30px Arial'; g.fillStyle = '#b9bec3'; g.letterSpacing = '6px'; g.fillText('VENDITA  ·  ASSISTENZA', w / 2, 360);
});
const poleTex = () => ctex('cd:pole', 256, 600, (g, w, h) => {
  g.fillStyle = NAVY; g.fillRect(0, 0, w, h);
  shield(g, w / 2, 120, 1.5, '#f4f5f6');
  g.save(); g.translate(w / 2 + 22, 520); g.rotate(-Math.PI / 2); g.fillStyle = '#f4f5f6'; g.font = 'bold 58px Arial'; g.letterSpacing = '6px'; g.fillText('AUTOMOBILI', 0, 0); g.restore();
});
const bannerOffTex = () => ctex('cd:bannerOff', 1024, 256, (g, w, h) => {
  g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d3f8a'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 30, w, 30);
  g.font = 'bold 120px Arial'; g.textBaseline = 'middle'; g.fillText('OFFICINA', 60, h / 2 + 4);
  g.fillStyle = '#c8202c'; g.beginPath(); g.moveTo(700, 95); g.lineTo(880, 95); g.lineTo(880, 55); g.lineTo(980, 128); g.lineTo(880, 201); g.lineTo(880, 161); g.lineTo(700, 161); g.closePath(); g.fill();
  for (const x of [18, w - 18]) for (const y of [50, h - 50]) { g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } // occhielli
});
const passoTex = () => ctex('cd:passo', 256, 384, (g, w, h) => {
  g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#c8202c'; g.beginPath(); g.arc(w / 2, 120, 86, 0, 7); g.fill();
  g.fillStyle = '#1d4f9a'; g.beginPath(); g.arc(w / 2, 120, 66, 0, 7); g.fill();
  g.strokeStyle = '#c8202c'; g.lineWidth = 18; g.beginPath(); g.moveTo(w / 2 - 47, 73); g.lineTo(w / 2 + 47, 167); g.stroke();
  g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 34px Arial'; g.fillText('PASSO', w / 2, 260); g.fillText('CARRABILE', w / 2, 298);
  g.font = '22px Arial'; g.fillText('aut. n. 137', w / 2, 344);
});

// ---------------------------------------------------------------- pezzi di facciata (nella terna corrente kit.base)
export function win(kit, x, y, w, h, { roll = 0.35, door = false, sill = true, frame = FRAME, glass = '#283038', shutter = SHUT } = {}) {
  const t = 0.07;
  kit.box('glass', glass, x - w / 2, x + w / 2, y, y + h, 0, 0.02);
  kit.box('matte', frame, x - w / 2 - t, x - w / 2, y - (door ? 0 : t), y + h + t, 0, 0.07);
  kit.box('matte', frame, x + w / 2, x + w / 2 + t, y - (door ? 0 : t), y + h + t, 0, 0.07);
  kit.box('matte', frame, x - w / 2, x + w / 2, y + h, y + h + t, 0, 0.07);
  if (!door) kit.box('matte', frame, x - w / 2, x + w / 2, y - t, y, 0, 0.07);
  if (w > 0.8) kit.box('matte', frame, x - 0.03, x + 0.03, y, y + h, 0.02, 0.05); // battente centrale
  if (door) kit.box('matte', frame, x - w / 2, x + w / 2, y + 0.9, y + 0.96, 0.02, 0.05); // traverso della portafinestra
  if (sill && !door) kit.box('matte', '#c9cccf', x - w / 2 - 0.12, x + w / 2 + 0.12, y - 0.12, y - 0.06, 0, 0.15);
  if (door) kit.box('matte', '#c9cccf', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.05, y, 0, 0.14);
  if (roll > 0) {
    kit.box('slats', shutter, x - w / 2, x + w / 2, y + h * (1 - roll), y + h, 0.025, 0.045);
    kit.box('matte', shutter, x - w / 2, x + w / 2, y + h * (1 - roll) - 0.04, y + h * (1 - roll), 0.02, 0.05); // terminale
  }
  for (const sx of [-1, 1]) kit.box('metal', '#c3c7cb', x + sx * w / 2 - 0.025, x + sx * w / 2 + 0.025, y, y + h, 0.02, 0.07); // guide
}
export function glassDoor(kit, x, w, h, { frame = ALU, y = 0 } = {}) { // porta a due ante vetrate col telaio in alluminio
  kit.box('glass', '#26303a', x - w / 2, x + w / 2, y, y + h, 0, 0.02);
  for (const xx of [x - w / 2, x - 0.03, x + w / 2 - 0.06]) kit.box('metal', frame, xx, xx + (xx === x - 0.03 ? 0.06 : 0.06), y, y + h, 0, 0.07);
  kit.box('metal', frame, x - w / 2, x + w / 2, y + h - 0.08, y + h, 0, 0.07);
  kit.box('metal', frame, x - w / 2, x + w / 2, y, y + 0.12, 0, 0.07);
  for (const sx of [-1, 1]) kit.box('metal', '#c4c8cc', x + sx * 0.12 - 0.015, x + sx * 0.12 + 0.015, y + 0.8, y + 1.5, 0.09, 0.11); // maniglioni
}
export function sectional(kit, x0, x1, h, open = 0) { // portone sezionale a pannelli con la fila di oblò; open = quota a cui è alzato
  kit.box('matte', '#4d5258', x0 - 0.12, x0, 0, h + 0.12, 0, 0.09);
  kit.box('matte', '#4d5258', x1, x1 + 0.12, 0, h + 0.12, 0, 0.09);
  kit.box('matte', '#4d5258', x0 - 0.12, x1 + 0.12, h, h + 0.12, 0, 0.09);
  if (open > 0) kit.box('dark', '#17191b', x0, x1, 0, open, 0, 0.012); // buio dell'officina
  kit.box('metal', '#a9aeb3', x0, x1, open, h, 0, 0.05);
  for (let y = open + 0.5; y < h - 0.05; y += 0.5) kit.box('dark', '#7a7f85', x0, x1, y - 0.012, y + 0.012, 0.05, 0.058);
  if (open < h - 1.2) {
    const yw = h - 0.95, n = Math.max(2, Math.round((x1 - x0) / 0.9));
    for (let i = 0; i < n; i++) { const xc = x0 + (i + 0.5) * (x1 - x0) / n; kit.box('glass', '#2a3239', xc - 0.28, xc + 0.28, yw, yw + 0.3, 0.05, 0.06); }
  }
  kit.box('matte', '#1e1f20', x0, x1, open, open + 0.06, 0.05, 0.07); // guarnizione in basso
}
export function wallLamp(kit, x, y) {
  kit.box('dark', '#2e3236', x - 0.14, x + 0.14, y, y + 0.1, 0, 0.3);
  kit.box('matte', '#fff6d8', x - 0.11, x + 0.11, y - 0.005, y, 0.04, 0.27);
}
function bollard(kit, x, z) {
  geo(kit, 'matte', cyl(0.09, 0.09, 1.0), '#e2b51c', x, 0.5, z);
  for (const y of [0.35, 0.7]) geo(kit, 'matte', cyl(0.095, 0.095, 0.12), '#1e1e1e', x, y, z);
}
function plant(kit, x, z, s = 1) {
  geo(kit, 'matte', cyl(0.24 * s, 0.18 * s, 0.55 * s), '#2d3034', x, 0.15 + 0.275 * s, z);
  geo(kit, 'leaf', new THREE.IcosahedronGeometry(0.42 * s, 0), '#3f6e34', x, 0.15 + 1.0 * s, z);
  geo(kit, 'leaf', new THREE.IcosahedronGeometry(0.3 * s, 0), '#4f8040', x + 0.12 * s, 0.15 + 1.4 * s, z - 0.05);
}

// ---------------------------------------------------------------- salone
const SH = 5.35, FB = 3.95, FL = 0.15; // gronda, sotto della fascia, pavimento

// fronte vetrato: pilastri quadri davanti, vetrata arretrata con i montanti, fascia sopra
function glazed(kit, G, sc, F, nb, fascia, door) {
  const L = F.L, M = F.M; kit.base = M;
  const zG = -0.52; // piano della vetrata
  for (let i = 0; i <= nb; i++) { const x = Math.min(L - 0.45, Math.max(0, i * L / nb - 0.225)); kit.box('matte', PILLAR, x, x + 0.45, 0, FB, -0.45, 0); }
  kit.box('dark', ALU, 0, L, FL, FL + 0.08, zG - 0.05, zG + 0.04);        // profilo di base
  kit.box('dark', ALU, 0, L, FB - 0.08, FB, zG - 0.05, zG + 0.04);        // profilo di testa
  const bw = L / nb, gaps = [];
  for (let i = 0; i < nb; i++) {
    const xc = (i + 0.5) * bw;
    if (i === door) gaps.push([xc - 1.25, xc + 1.25]);
    else kit.box('dark', ALU, xc - 0.03, xc + 0.03, FL, FB, zG - 0.05, zG + 0.03); // montante di mezzeria
    kit.box('matte', '#fffbe6', xc - 0.09, xc + 0.09, FB - 0.035, FB - 0.025, -0.32, -0.14); // faretti sotto la fascia
    kit.box('matte', '#fffbe6', xc - 0.09 - bw * 0.25, xc + 0.09 - bw * 0.25, FB - 0.035, FB - 0.025, -0.32, -0.14);
  }
  // vetro (fuori dalla porta)
  let x = 0.02;
  for (const [a, b] of gaps) { pane(G, M, x, a, FL + 0.08, FB - 0.08, zG); pane(G, M, a, b, 2.82, FB - 0.08, zG); x = b; }
  pane(G, M, x, L - 0.02, FL + 0.08, FB - 0.08, zG);
  // porta automatica a due ante scorrevoli, socchiusa
  for (const [a, b] of gaps) {
    const xc = (a + b) / 2;
    for (const xx of [a, b - 0.06]) kit.box('dark', ALU, xx, xx + 0.06, FL, 2.82, zG - 0.06, zG + 0.06);
    kit.box('dark', ALU, a, b, 2.72, 2.82, zG - 0.06, zG + 0.06);
    kit.box('dark', '#202326', xc - 0.25, xc + 0.25, 2.84, 2.95, zG + 0.02, zG + 0.12);   // radar
    for (const sx of [-1, 1]) {
      const l0 = sx < 0 ? a + 0.06 - 0.45 : xc + 0.45, l1 = l0 + 1.13 - 0.06;          // ante scostate di 45 cm
      pane(G, M, l0, l1, FL + 0.05, 2.7, zG + 0.06);
      kit.box('dark', ALU, l0, l1, FL, FL + 0.1, zG + 0.04, zG + 0.08);
      kit.box('dark', ALU, l0, l1, 2.62, 2.7, zG + 0.04, zG + 0.08);
      for (const xx of [l0, l1 - 0.05]) kit.box('dark', ALU, xx, xx + 0.05, FL, 2.7, zG + 0.04, zG + 0.08);
    }
    kit.box('matte', '#2b2c2e', a + 0.05, b - 0.05, 0.0, 0.085, -0.4, 1.1);             // zerbino
    decal(sc, M, b + 0.6, 1.45, zG + 0.035, 0.42, 0.52, hoursTex());
  }
  // fascia
  for (const [a, b, col, tex] of fascia) {
    kit.box('matte', col, a, b, FB, SH, -0.02, 0.1);
    for (let xx = a + 3; xx < b - 0.5; xx += 3) kit.box('matte', col === NAVY ? '#16223d' : '#c4c7c9', xx - 0.008, xx + 0.008, FB, SH, 0.1, 0.104); // giunti dei pannelli
    if (tex) decal(sc, M, (a + b) / 2, (FB + SH) / 2 + 0.02, 0.106, Math.min(8.2, (b - a) * 0.82), Math.min(8.2, (b - a) * 0.82) / 8, tex);
  }
  kit.box('metal', '#9ea3a8', 0, L, FB - 0.03, FB, -0.5, 0.12);                          // gocciolatoio
  kit.box('metal', '#9ea3a8', -0.05, L + 0.05, SH, SH + 0.08, -0.35, 0.14);              // scossalina
  kit.box('dark', '#3c3f42', 0.5, L - 0.5, 0.06, 0.08, 1.6, 1.78);                        // canaletta di scolo con la griglia
}

function showroom(kit, bd, ctx) {
  const sc = ctx.scene, G = [], E = framesOf(SHOWROOM_P);
  const east = best(E, (e) => e.N[0]), south = best(E, (e) => e.N[1]), west = best(E, (e) => -e.N[0]);
  extrude(kit, SHOWROOM_P, 0, FL, 'matte', '#d9d8d3');          // gres chiaro
  extrude(kit, SHOWROOM_P, FB, SH, 'matte', '#eef0f0');         // solaio: intradosso bianco
  extrude(kit, SHOWROOM_P, SH, SH + 0.03, 'matte', '#6b6f73');  // guaina del tetto
  glazed(kit, G, sc, east, 5, [[-0.08, east.L * 0.6, NAVY, navyFasciaTex()], [east.L * 0.6, east.L + 0.08, FASCIA_W, whiteFasciaTex()]], 1);
  glazed(kit, G, sc, south, 2, [[-0.08, south.L + 0.08, FASCIA_G, null]], -1);
  for (const e of E) {
    if (e === east || e === south) continue;
    kit.base = e.M; const L = e.L;
    kit.box('plaster', '#c6cacd', 0, L, 0, SH, -0.03, 0);
    kit.box('matte', '#f1f1ef', 0, L, FL, FB, -0.3, -0.03);      // parete interna bianca
    kit.box('matte', '#8e9398', -0.02, L + 0.02, 0, 0.3, 0, 0.03);
    kit.box('metal', '#9ea3a8', -0.05, L + 0.05, SH, SH + 0.08, -0.35, 0.1);
    if (e === west) {
      kit.box('metal', '#8f959b', L * 0.55 - 0.5, L * 0.55 + 0.5, 0, 2.15, 0, 0.05);      // uscita di sicurezza
      kit.box('matte', '#d8dadc', L * 0.55 - 0.58, L * 0.55 + 0.58, 0, 2.23, -0.01, 0.03);
      kit.box('matte', '#1f8a3a', L * 0.55 - 0.2, L * 0.55 + 0.2, 2.35, 2.55, 0.02, 0.05);
      for (const x of [0.25, L - 0.25]) kit.box('metal', '#8a9096', x - 0.05, x + 0.05, 0, SH, 0.03, 0.13); // pluviali
    }
  }
  // interno (terna del fronte est: z negativo verso il fondo, a circa -7,4 m)
  const M = east.M, L = east.L; kit.base = M;
  kit.box('matte', NAVY, 2.5, 10.5, FL, 3.5, -7.4, -7.28);                     // parete dello stemma
  decal(sc, M, 6.5, 1.95, -7.275, 2.3, 2.3, wallEmblemTex());
  kit.box('matte', '#c8202c', 16, 21, FL, 3.5, -7.4, -7.28);                    // parete rossa del service
  decal(sc, M, 18.5, 2.6, -7.275, 4.4, 0.55, whiteFasciaTex());
  kit.box('matte', '#f4f4f2', 5.6, 8.6, FL, 1.1, -6.3, -5.6);                   // bancone
  kit.box('matte', NAVY, 5.6, 8.6, FL + 0.1, 1.0, -5.62, -5.58);
  kit.box('matte', '#f4f4f2', 5.5, 8.7, 1.1, 1.16, -6.4, -5.5);
  kit.box('dark', '#1d1f22', 6.3, 6.9, 1.16, 1.55, -6.2, -6.15);                // monitor
  for (const x of [6.4, 7.8]) { kit.box('dark', '#2a2d30', x - 0.25, x + 0.25, FL, 0.6, -7.0, -6.5); kit.box('dark', '#2a2d30', x - 0.25, x + 0.25, 0.6, 1.1, -7.05, -6.95); }
  for (const [x, z] of [[12.4, -6.2], [14.2, -6.2]]) { // scrivanie dei venditori
    kit.box('matte', '#f2f2f0', x - 0.7, x + 0.7, 0.88, 0.92, z - 0.4, z + 0.4);
    kit.box('dark', '#3a3d40', x - 0.65, x + 0.65, FL, 0.88, z - 0.36, z - 0.32);
    kit.box('dark', '#2a2d30', x - 0.22, x + 0.22, FL, 0.55, z + 0.5, z + 0.95);
  }
  for (let x = 1.8; x < L - 1; x += 2.4) for (const z of [-2.0, -5.0]) kit.box('matte', '#fbfbf6', x - 0.3, x + 0.3, FB - 0.02, FB - 0.005, z - 0.3, z + 0.3); // pannelli luminosi
  plant(kit, 1.1, -1.2); plant(kit, 12.9, -1.2); plant(kit, L - 1.2, -6.6, 1.2);
  for (const [x, k] of [[3.7, 0], [10.4, 1]]) { // roll-up
    kit.box('metal', '#b9bdc1', x - 0.42, x + 0.42, FL, FL + 0.08, -1.1, -0.95);
    decal(sc, M, x, FL + 1.1, -1.02, 0.82, 1.92, bannerTex(k));
    kit.box('metal', '#b9bdc1', x - 0.42, x + 0.42, FL + 2.06, FL + 2.09, -1.05, -1.0);
  }
  // auto esposte, di sbieco verso la vetrata
  const cols = [['#f2f3f2', 'suv'], ['#c8202c', 'hatchback'], ['#3b4249', 'sedan'], ['#e07a24', 'compact'], ['#e9eae8', 'minivan']];
  const xs = [2.9, 11.5, 15.4, 19.6, 23.0], th = Math.atan2(east.N[0], east.N[1]);
  xs.forEach((x, i) => {
    if (x > L - 1.6) return;
    const p = new THREE.Vector3(x, FL, i === 4 ? -3.4 : -3.9).applyMatrix4(M), m = makeCarModel(cols[i][0], cols[i][1]);
    m.position.copy(p); m.rotation.y = th + (i % 2 ? -0.75 : 0.75); addStaticCar(m);
  });
  // tetto: macchine del clima
  for (const x of [6, 15.5]) {
    kit.box('matte', '#c9cdd1', x, x + 1.5, SH + 0.03, SH + 1.0, -5.2, -4.0);
    kit.box('dark', '#2a2c2e', x + 0.15, x + 0.7, SH + 1.0, SH + 1.02, -5.0, -4.2);
    kit.box('dark', '#2a2c2e', x + 0.8, x + 1.35, SH + 1.0, SH + 1.02, -5.0, -4.2);
  }
  kit.base = new THREE.Matrix4();
  flushGlass(sc, G);
  bd.h = SH + 0.1; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- palazzina uffici
const EV = 7.0, RISE = 2.0, OV = 0.7, RT = 0.22;
function office(kit, bd, ctx) {
  const E = framesOf(OFFICE_P);
  const S = best(E, (e) => e.N[1]), Nf = best(E, (e) => -e.N[1]), Ef = best(E, (e) => e.N[0]), Wf = best(E, (e) => -e.N[0]);
  const Ls = S.L, Dp = (S.mid[0] - Nf.mid[0]) * S.N[0] + (S.mid[1] - Nf.mid[1]) * S.N[1];
  kit.base = S.M;
  kit.box('plaster', OFF_WALL, 0, Ls, 0, EV, -Dp, 0);
  kit.box('matte', OFF_PLINTH, -0.02, Ls + 0.02, 0, 0.45, -Dp - 0.02, 0.02);
  kit.box('matte', '#8e959c', -0.02, Ls + 0.02, 3.5, 3.6, -Dp - 0.02, 0.02);          // marcapiano
  // timpani
  const V = (x, y) => new THREE.Vector2(x, y);
  for (const z0 of [-0.3, -Dp]) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([V(0, EV), V(Ls, EV), V(Ls / 2, EV + RISE)]), { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, z0); kit.add('plaster', g, OFF_WALL);
  }
  // tetto a due falde, scossaline, gronde e pluviali
  const sl = RISE / (Ls / 2), y0 = EV - OV * sl;
  const prof = (dy0, dy1, ox) => { const ye = EV - ox * sl; return new THREE.Shape([V(-ox, ye + dy0), V(Ls / 2, EV + RISE + dy0), V(Ls + ox, ye + dy0), V(Ls + ox, ye + dy1), V(Ls / 2, EV + RISE + dy1), V(-ox, ye + dy1)]); };
  { const g = new THREE.ExtrudeGeometry(prof(0, RT, OV), { depth: Dp + 2 * OV, bevelEnabled: false }); g.translate(0, 0, -Dp - OV); kit.add('matte', g, ROOF); }
  for (const z0 of [OV, -Dp - OV - 0.04]) { const g = new THREE.ExtrudeGeometry(prof(-0.12, RT + 0.03, OV + 0.03), { depth: 0.04, bevelEnabled: false }); g.translate(0, 0, z0); kit.add('matte', g, '#34383c'); }
  for (let i = 1; i < 18; i++) { // aggraffature della lamiera
    const u = i / 18, x = -OV + (Ls / 2 + OV) * u, y = y0 + (EV + RISE - y0) * u + RT;
    kit.box('matte', '#3a3e42', x - 0.015, x + 0.015, y - 0.01, y + 0.03, -Dp - OV, OV);
    kit.box('matte', '#3a3e42', Ls - x - 0.015, Ls - x + 0.015, y - 0.01, y + 0.03, -Dp - OV, OV);
  }
  kit.box('matte', '#34383c', Ls / 2 - 0.2, Ls / 2 + 0.2, EV + RISE + RT - 0.02, EV + RISE + RT + 0.08, -Dp - OV, OV); // colmo
  for (const [a, b] of [[-OV - 0.16, -OV], [Ls + OV, Ls + OV + 0.16]]) kit.box('metal', '#6b7075', a, b, y0 - 0.16, y0 + 0.02, -Dp - OV, OV);
  for (const [x, xo] of [[-0.16, -OV], [Ls + 0.06, Ls + OV]]) for (const z of [0.25, -Dp - 0.35]) {
    kit.box('metal', '#6b7075', x, x + 0.1, 0.1, y0 - 0.2, z - 0.05, z + 0.05);
    kit.box('metal', '#6b7075', Math.min(x, xo), Math.max(x + 0.1, xo), y0 - 0.3, y0 - 0.2, z - 0.05, z + 0.05);
  }
  // fronte sud (timpano verso il piazzale); a sinistra il piano terra è coperto dal salone
  win(kit, 5.6, 1.0, 1.6, 1.5, { roll: 0.25 });
  glassDoor(kit, 9.2, 1.8, 2.6, { y: 0.12 });
  kit.box('matte', '#c2c5c8', 8.0, 10.4, 0, 0.12, 0, 0.6);                             // gradino
  kit.box('matte', '#b8bdc2', 7.9, 10.5, 2.85, 2.98, 0, 1.1);                          // pensilina in lamiera
  wallLamp(kit, 7.65, 2.4); wallLamp(kit, 10.75, 2.4);
  kit.box('matte', '#dfe2e4', 10.45, 10.95, 1.5, 1.85, 0.0, 0.03);                     // citofono e targa
  win(kit, 13.4, 1.0, 2.0, 1.5, { roll: 0.2 });
  win(kit, 15.9, 1.0, 1.0, 1.5, { roll: 0.6 });
  // balcone a parapetto pieno chiaro
  const b0 = 5.3, b1 = 13.6, bd0 = 1.45;
  kit.box('matte', '#b7bcc1', b0, b1, 3.5, 3.72, 0, bd0);
  kit.box('plaster', PARAPET, b0, b1, 3.72, 4.78, bd0 - 0.17, bd0);
  for (const x of [b0, b1 - 0.17]) kit.box('plaster', PARAPET, x, x + 0.17, 3.72, 4.78, 0, bd0);
  kit.box('matte', '#d3d7db', b0 - 0.02, b1 + 0.02, 4.78, 4.84, bd0 - 0.2, bd0 + 0.02);
  for (const x of [b0 - 0.02, b1 - 0.19]) kit.box('matte', '#d3d7db', x, x + 0.21, 4.78, 4.84, 0, bd0);
  kit.box('metal', '#8a9096', b1 - 0.5, b1 - 0.42, 3.55, 3.62, bd0, bd0 + 0.14);        // doccione
  win(kit, 7.3, 3.72, 1.3, 2.45, { door: true, roll: 0.5 });
  win(kit, 11.5, 3.72, 1.3, 2.45, { door: true, roll: 0.62 });
  kit.box('matte', '#ecedee', 12.3, 13.1, 3.72, 4.3, 0.15, 0.45);                       // condizionatore sul balcone
  win(kit, 2.5, 5.5, 1.3, 1.2, { roll: 0.45 }); // sopra il tetto del salone
  win(kit, 15.4, 4.45, 1.2, 1.45, { roll: 0.3 });
  for (let k = 0; k < 6; k++) win(kit, Ls / 2 + (k - 2.5) * 0.82, 7.35, 0.5, 0.42, { roll: 0, sill: false }); // finestrelle del sottotetto
  // fronte est: il piano terra è dietro l'ala bassa (terrazza)
  kit.base = Ef.M;
  win(kit, 2.6, 3.95, 0.95, 2.3, { door: true, roll: 0.35 });
  win(kit, 5.7, 4.45, 1.2, 1.45, { roll: 0.3 });
  win(kit, 8.4, 4.45, 1.2, 1.45, { roll: 0.55 });
  wallLamp(kit, 3.5, 6.1);
  kit.box('matte', '#ecedee', 4.3, 5.1, 3.9, 4.45, 0, 0.3);                             // condizionatore sulla terrazza
  // fronte nord: sopra il tetto dell'officina
  kit.base = Nf.M;
  for (const f of [0.2, 0.5, 0.8]) win(kit, Nf.L * f, 5.35, 1.2, 1.15, { roll: 0.3 });
  // fronte ovest
  kit.base = Wf.M;
  for (const f of [0.3, 0.7]) win(kit, Wf.L * f, 4.45, 1.2, 1.45, { roll: f < 0.5 ? 0.7 : 0.25 });
  kit.base = new THREE.Matrix4();
  bd.h = EV + RISE + 0.3; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- officina (U attorno alla palazzina)
function annex(kit, bd, ctx) {
  const sc = ctx.scene;
  const others = [SHOWROOM_P, OFFICE_P].map((p) => p.map(W));
  const pieces = [[ANNEX_W, 3.8, 'w'], [ANNEX_N, 5.0, 'n'], [ANNEX_E, 3.8, 'e']];
  for (const [P, h, tag] of pieces) {
    extrude(kit, P, 0, h, 'matte', ANNEX);
    const blind = [...others, ...pieces.filter((q) => q[0] !== P).map((q) => q[0].map(W))];
    for (const e of framesOf(P)) {
      if (covered(e, blind)) continue;
      kit.base = e.M; const L = e.L;
      kit.box('plaster', ANNEX, 0, L, 0, h, 0, 0.02);
      kit.box('matte', '#454a50', -0.02, L + 0.02, 0, 0.35, 0.02, 0.04);
      kit.box('matte', COPE, -0.05, L + 0.05, h, h + 0.1, -0.3, 0.07);
      const east = e.N[0] > 0.7, south = e.N[1] > 0.7, north = e.N[1] < -0.7, west = e.N[0] < -0.7;
      if (tag === 'e' && east) { // accettazione officina verso la strada laterale
        win(kit, 2.0, 1.0, 1.4, 1.3, { roll: 0, frame: ALU, sill: true });
        glassDoor(kit, 4.9, 1.1, 2.3, { y: 0.05 });
        kit.box('matte', '#9aa0a6', 4.1, 5.7, 2.55, 2.65, 0, 0.9);                     // pensilina
        decal(sc, e.M, 6.05, 1.75, 0.03, 0.5, 0.19, plaqueTex('ACCETTAZIONE', '#1d3f8a', '#f4f5f6'));
        wallLamp(kit, 4.9, 2.9);
        win(kit, 7.8, 1.0, 1.4, 1.3, { roll: 0, frame: ALU });
        kit.box('matte', '#e9eaeb', 9.0, 9.8, 0.5, 1.1, 0.02, 0.32);                    // pompa di calore
      }
      if (tag === 'e' && south) { // testata verso il piazzale
        glassDoor(kit, 1.15, 1.0, 2.3, { y: 0.05 });
        win(kit, 2.85, 1.0, 1.0, 1.3, { roll: 0, frame: ALU });
        decal(sc, e.M, 1.15, 2.6, 0.03, 0.8, 0.3, plaqueTex('OFFICINA', '#1d3f8a', '#f4f5f6'));
      }
      if (tag === 'e' && (east || south)) { // ringhiera della terrazza
        for (let x = 0.05; x <= L - 0.04; x += 0.12) kit.box('dark', '#3a3e42', x - 0.012, x + 0.012, h + 0.1, h + 1.1, -0.17, -0.14);
        kit.box('dark', '#3a3e42', 0, L, h + 1.06, h + 1.12, -0.19, -0.12);
        for (let x = 0; x <= L; x += Math.max(1.4, L / Math.ceil(L / 1.8))) kit.box('dark', '#3a3e42', x - 0.03, x + 0.03, h + 0.1, h + 1.12, -0.19, -0.12);
      }
      if (tag === 'n' && east) { // l'officina: portone sezionale alzato a metà verso la strada laterale
        sectional(kit, 0.9, 4.7, 3.7, 2.4);
        kit.box('matte', '#1d3f8a', 0.9, 4.7, 3.95, 4.65, 0.02, 0.16);
        decal(sc, e.M, 2.8, 4.3, 0.165, 3.4, 0.64, officinaTex());
        glassDoor(kit, 6.3, 1.0, 2.2, { y: 0.05, frame: '#5a6068' });
        wallLamp(kit, 2.8, 4.75); wallLamp(kit, 7.3, 2.6);
        bollard(kit, 0.5, 0.35); bollard(kit, 5.1, 0.35);
        kit.box('matte', '#c62828', 7.5, 7.85, 1.3, 1.65, 0.02, 0.05);                    // cartello dell'estintore
        kit.box('matte', '#b02020', 7.55, 7.8, 0.9, 1.25, 0.06, 0.2);
      }
      if (tag === 'n' && north) { for (const x of [5, 12]) sectional(kit, x, x + 4, 3.7); for (const x of [17.5, 20, 22.5]) win(kit, x, 2.6, 1.6, 0.8, { roll: 0, frame: ALU, sill: false }); }
      if (west) for (let x = 1.6; x < L - 1.2; x += 2.6) win(kit, x, 2.5, 1.8, 0.7, { roll: 0, frame: ALU, sill: false }); // finestre a nastro
      if (tag === 'w' && west) { kit.box('metal', '#8f959b', L - 1.6, L - 0.6, 0, 2.15, 0, 0.05); kit.box('matte', '#1f8a3a', L - 1.3, L - 0.9, 2.3, 2.5, 0.02, 0.05); }
    }
  }
  kit.base = new THREE.Matrix4();
  bd.h = 5.2; if (bd.collider) bd.collider.height = bd.h;
}

export const DEALER_CUSTOM = { [SHOWROOM_ID]: showroom, [OFFICE_ID]: office, [ANNEX_ID]: annex };

// ---------------------------------------------------------------- piazzale, ringhiera, cancello, insegne, auto
// o = { kit, col, scene, at, local, flat } da streetHelpers di via Marconi est (lato nord-ovest = sd -1)
export function dealerLot(o) {
  const { kit, col, scene, at, local, flat } = o;
  const I = () => { kit.base = new THREE.Matrix4(); };
  const P = (s, off) => { const { x, y } = at(s, -1, off); return [x, y]; };
  let seed = 9173; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // recinzione: via Marconi a 6,1 m dall'asse, poi lo smusso e la strada laterale (asse (585.5,517)→(575.6,531)→(570.4,566.6))
  const F0 = P(297, 6.1), F1 = P(322.5, 6.1), Q1 = [579.0, 521.0], Q2 = [576.7, 524.3], Q3 = [572.66, 529.98], QE = [568.9, 537.7];
  const LOT = [F0, F1, Q1, Q2, Q3, QE, [568.4, 538.0], [564.6, 537.8], [551.2, 536.2], [554.3, 512.1], [546.6, 511.3]];
  // pavimentazione in autobloccanti grigi
  {
    const g = new THREE.ShapeGeometry(new THREE.Shape(LOT.map(([x, y]) => new THREE.Vector2(x, y))));
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.4, pos.getY(i) / 2.4);
    g.rotateX(-Math.PI / 2); g.translate(0, 0.07, 0); I(); kit.add('pavers', g, '#aeaca6');
  }
  flat(296, 322.5, -1, 3.45, 5.95, '#6c8a44', 0.065);                       // banchina erbosa fino al cordolo
  // terna di un tratto (dati) con x da A a B; zIn = segno di z verso il piazzale
  const segM = (A, B) => {
    const dx = B[0] - A[0], dz = -(B[1] - A[1]), L = Math.hypot(dx, dz), th = Math.atan2(-dz, dx);
    const M = new THREE.Matrix4().makeRotationY(th).setPosition(A[0], 0, -A[1]);
    const zW = [Math.sin(th), Math.cos(th)]; // il piazzale sta verso (554, 522)
    const zIn = Math.sign(zW[0] * (554 - A[0]) + zW[1] * (A[1] - 522)) || 1;
    return { M, L, th, zIn };
  };
  const fence = (A, B, { gateGap = null } = {}) => {
    const { M, L, th } = segM(A, B); kit.base = M;
    kit.box('matte', '#b9b7b1', 0, L, 0, 0.32, -0.13, 0.13);                  // cordolo in cemento
    const n = Math.max(1, Math.round(L / 2.0));
    for (let i = 0; i <= n; i++) { const x = L * i / n; kit.box('metal', RAIL, x - 0.03, x + 0.03, 0.32, 1.47, -0.03, 0.03); kit.box('metal', '#6f757b', x - 0.035, x + 0.035, 1.47, 1.5, -0.035, 0.035); }
    for (let x = 0.08; x < L - 0.05; x += 0.12) kit.box('metal', RAIL, x - 0.015, x + 0.015, 0.4, 1.4, -0.005, 0.005); // piatti verticali
    kit.box('metal', RAIL, 0, L, 1.38, 1.43, -0.02, 0.02);
    kit.box('metal', RAIL, 0, L, 0.4, 0.45, -0.02, 0.02);
    I();
    const mx = (A[0] + B[0]) / 2, mz = -(A[1] + B[1]) / 2; col.addPolygon(boxPolyRot(mx, mz, L / 2, 0.15, th), 1.5);
  };
  fence(F0, F1); fence(F1, Q1); fence(Q1, Q2); fence(Q3, QE);
  { // testate del cordolo e quadro elettrico grigio accanto al palo bianco
    const M = local(299.6, -1, 5.55); kit.base = M;
    kit.box('matte', '#a9adb0', -0.4, 0.4, 0, 1.25, -0.18, 0.18); kit.box('matte', '#9a9ea2', -0.42, 0.42, 1.25, 1.3, -0.2, 0.2);
    kit.box('dark', '#55595d', -0.05, 0.05, 0.8, 0.9, -0.19, -0.18); I();
  }
  // cancello scorrevole a sbalzo, aperto: l'anta è parcheggiata dietro la ringhiera verso l'officina
  {
    const { M: Mg, L: Lg } = segM(Q2, Q3);
    kit.base = Mg; // pilastri, fotocellule, binario di battuta
    for (const x of [0, Lg]) { kit.box('metal', '#6f757b', x - 0.08, x + 0.08, 0, 1.85, -0.08, 0.08); kit.box('metal', '#5a6066', x - 0.09, x + 0.09, 1.85, 1.89, -0.09, 0.09); }
    const sIn = segM(Q2, Q3).zIn;
    for (const x of [0.25, Lg - 0.25]) { kit.box('matte', '#dcdcdc', x - 0.05, x + 0.05, 0, 0.55, sIn * 0.25 - 0.05, sIn * 0.25 + 0.05); kit.box('dark', '#202224', x - 0.04, x + 0.04, 0.42, 0.5, sIn * 0.25 - 0.06, sIn * 0.25 + 0.06); }
    geo(kit, 'matte', cyl(0.07, 0.09, 0.16, 10), '#f29a2a', Lg, 1.97, 0);                 // lampeggiante
    kit.box('dark', '#4a4e52', 0, Lg, 0.0, 0.035, -0.06, 0.06);                         // soglia
    decal(scene, Mg, -0.35, 1.05, -sIn * 0.04, 0.36, 0.54, passoTex(), sIn > 0 ? Math.PI : 0);
    I();
    const { M, L, zIn } = segM(Q3, QE), z = zIn * 0.32, x0 = -0.6, x1 = 6.6;
    kit.base = M;
    kit.box('metal', RAIL, x0, x1, 0.06, 0.24, z - 0.06, z + 0.06);                     // trave a sbalzo
    kit.box('metal', RAIL, x0, x1, 1.52, 1.58, z - 0.03, z + 0.03);
    for (const x of [x0, x1 - 0.06]) kit.box('metal', RAIL, x, x + 0.06, 0.06, 1.58, z - 0.03, z + 0.03);
    for (let x = x0 + 0.12; x < x1 - 0.06; x += 0.12) kit.box('metal', RAIL, x - 0.015, x + 0.015, 0.24, 1.52, z - 0.006, z + 0.006);
    for (const x of [0.6, 2.4]) { kit.box('dark', '#3c4044', x - 0.25, x + 0.25, 0, 0.12, z - 0.12, z + 0.12); geo(kit, 'dark', cyl(0.06, 0.06, 0.1, 8).rotateX(Math.PI / 2), '#2a2c2e', x, 0.12, z); }
    kit.box('matte', '#b9b7b1', -0.2, 0.75, 0, 0.12, z + zIn * 0.2 - 0.25, z + zIn * 0.2 + 0.25); // plinto del motore
    kit.box('matte', '#3e4246', 0.0, 0.55, 0.12, 0.5, z + zIn * 0.2 - 0.14, z + zIn * 0.2 + 0.14); // motore
    I();
    const p = [(Q3[0] + QE[0]) / 2, (Q3[1] + QE[1]) / 2];
    col.addPolygon(boxPolyRot(p[0], -p[1], 1.0, 0.25, segM(Q3, QE).th), 1.6);
  }
  // striscione dell'officina sulla ringhiera, verso via Marconi; la freccia indica il cancello
  {
    const M = local(316.5, -1, 6.1); kit.base = M;
    decal(scene, M, 0, 0.95, -0.03, 2.6, 0.65, bannerOffTex(), Math.PI);
    for (const x of [-1.25, 1.25]) for (const y of [0.68, 1.22]) kit.box('dark', '#e8e8e8', x - 0.01, x + 0.01, y - 0.01, y + 0.01, -0.04, 0.01); // fascette
    I();
  }
  // palo bianco col pannello dell'usato (angolo sud-ovest, vicino al salone)
  {
    const M = local(298.3, -1, 5.0); kit.base = M;
    kit.box('matte', '#eaeae8', -0.1, 0.1, 0, 7.3, -0.1, 0.1);
    kit.box('matte', '#f2f2f0', -0.12, 0.12, 5.5, 7.1, -0.55, 0.55);
    kit.box('matte', '#b7bbbf', -0.13, 0.13, 7.1, 7.16, -0.57, 0.57);
    I();
    for (const sx of [-1, 1]) decal(scene, M, sx * 0.125, 6.3, 0, 1.0, 1.4, usatoTex(), sx * Math.PI / 2);
    const p = at(298.3, -1, 5.0); col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 7);
  }
  // grande pannello grigio antracite col nome della concessionaria, su due steli
  {
    const M = local(309.5, -1, 4.85); kit.base = M;
    for (const z of [-0.75, 0.75]) kit.box('metal', '#a2a7ac', -0.07, 0.07, 0, 2.65, z - 0.07, z + 0.07);
    kit.box('matte', '#383b3f', -0.14, 0.14, 2.6, 4.55, -1.2, 1.2);
    kit.box('metal', '#55595e', -0.15, 0.15, 4.55, 4.62, -1.22, 1.22);
    I();
    for (const sx of [-1, 1]) decal(scene, M, sx * 0.145, 3.575, 0, 2.3, 1.89, centroTex(), sx * Math.PI / 2);
    for (const z of [-0.75, 0.75]) { const v = new THREE.Vector3(0, 0, z).applyMatrix4(M); col.addPolygon(boxPolyRot(v.x, v.z, 0.12, 0.12, 0), 4.6); }
  }
  // stele blu verticale sul palo, all'angolo con la strada laterale
  {
    const M = local(321.8, -1, 5.0); kit.base = M;
    geo(kit, 'metal', cyl(0.08, 0.09, 6.4, 10), '#9aa0a6', 0, 3.2, 0);
    kit.box('matte', NAVY, -0.1, 0.1, 4.0, 6.3, -0.45, 0.45);
    kit.box('metal', '#9aa0a6', -0.11, 0.11, 6.3, 6.36, -0.47, 0.47);
    I();
    for (const sx of [-1, 1]) decal(scene, M, sx * 0.105, 5.15, 0, 0.88, 2.24, poleTex(), sx * Math.PI / 2);
    const p = at(321.8, -1, 5.0); col.addPolygon(boxPolyRot(p.x, -p.y, 0.12, 0.12, 0), 6.4);
  }
  // fari del piazzale su pali zincati
  for (const s of [304.5, 318.5]) {
    const M = local(s, -1, 5.2); kit.base = M;
    geo(kit, 'metal', cyl(0.07, 0.1, 7.5, 10), '#a7acb1', 0, 3.75, 0);
    kit.box('metal', '#a7acb1', -0.7, 0.7, 7.3, 7.38, -0.04, 0.04);
    for (const x of [-0.6, 0.6]) {
      const g = new THREE.BoxGeometry(0.42, 0.12, 0.34); g.rotateX(0.5); g.translate(x, 7.25, 0.2); kit.add('dark', g, '#3a3d40');
      const l = new THREE.BoxGeometry(0.36, 0.02, 0.28); l.rotateX(0.5); l.translate(x, 7.18, 0.22); kit.add('matte', l, '#fff6dc');
    }
    I(); const p = at(s, -1, 5.2); col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 7.5);
  }

  // auto in vendita: file perpendicolari a via Marconi, corsia lungo l'asse a 16,8 m che porta dal cancello al salone
  const LOTW = LOT.map(W);
  const showroomE = [[554.3, 512.1], [551.2, 536.2]], door = [553.4, 519.3];
  const lineDist = ([x, y], [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return ((x - a[0]) * dy - (y - a[1]) * dx) / l; };
  const builds = [SHOWROOM_P, OFFICE_P, ANNEX_E].map((p) => p.map(W));
  const paints = [['#eceeed', 'suv'], ['#f1f2f1', 'hatchback'], ['#2a2d31', 'compact'], ['#9aa0a6', 'wagon'], ['#3b4148', 'suv'], ['#e4e5e2', 'minivan'],
    ['#e07a24', 'compact'], ['#b7bbbe', 'hatchback'], ['#22304a', 'sedan'], ['#8f2420', 'hatchback'], ['#f4f4f2', 'minivan'], ['#6c7379', 'suv']];
  const rows = [[8.7, 1], [13.3, 0], [20.4, 1], [25.0, 0], [31.8, 1], [36.4, 0]];
  let n = 0;
  for (const [off, toRoad] of rows) for (let s = 297.8; s < 327; s += 2.55) {
    const { q, x, y } = at(s, -1, off);
    const rot = Math.atan2(-q.rx, q.ry) + (toRoad ? Math.PI : 0) + (r() - 0.5) * 0.06; // muso verso la strada o verso il fondo
    const ca = Math.cos(rot), sa = Math.sin(rot);
    const corners = [[-1.2, -2.45], [1.2, -2.45], [1.2, 2.45], [-1.2, 2.45]].map(([lx, lz]) => [x + lx * ca + lz * sa, -y - lx * sa + lz * ca]);
    if (!corners.every(([cx, cz]) => Collision.pointInPoly(cx, cz, LOTW))) continue;
    if (corners.some(([cx, cz]) => inPolys(cx, cz, builds))) continue;
    if (corners.some(([cx, cz]) => lineDist([cx, -cz], showroomE) < 2.2)) continue; // marciapiede davanti alle vetrine
    if (Math.hypot(x - door[0], y - door[1]) < 5) continue;
    if (Math.hypot(x - 556.9, y - 536.9) < 3.5) continue;                                     // porta degli uffici
    if (Math.hypot(x - 574.7, y - 527.1) < 6.5) continue;                                     // ingresso dal cancello
    if (r() < 0.08) continue;                                                                 // qualche posto libero
    const [c, t] = paints[Math.floor(r() * paints.length)], m = makeCarModel(c, t);
    m.position.set(x, 0.07, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
    if (++n > 46) break;
  }
  // l'auto in accettazione davanti al portone dell'officina
  { const m = makeCarModel('#f1f2f1', 'wagon'), x = 569.4, y = 551.2, rot = Math.atan2(-0.99, 0.14); m.position.set(x, 0.02, -y); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4); }
  I();
}
