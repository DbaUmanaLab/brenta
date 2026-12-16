// Centro commerciale di via Marconi e capannone a est (rilievo Street View 2025, immagini usate solo come riferimento
// visivo; insegne generiche, nessun marchio reale).
//  - centro commerciale (OSM 367669951): corpo in mattoni alto 6,6 m; sopra il fronte verso il parcheggio corre una
//    fascia vetrata arretrata con le insegne (calzature su pannello bianco, supermercato a grandi lettere verdi con la
//    scritta arancione, moda su cassone blu notte). Gli ingressi sono due cubi vetrati col telaio grigio scuro, alti
//    13 m, sopra gli atri di vetro. Fianco ovest in mattoni, fianchi est e sud in pannelli chiari.
//  - capannone a est (OSM 296337182): lamiera grigia nervata, due attività. A nord la palestra (vetrine sotto la
//    pensilina scura, blocco in cemento chiaro sull'angolo), a sud il discount che sporge di 5 m verso il viale, col
//    cassone giallo-lime sopra l'ingresso e la parte terminale in pannelli chiari.
// Terne di facciata (facadeFrame): x lungo il muro da sinistra a destra per chi guarda da fuori, z verso fuori, y su.
import * as THREE from 'three';
import { W, edgesOf, facadeFrame } from './landmarks.js';

export const MALL_ID = 367669951, MARKET_ID = 296337182;

const TEXS = new Map();
function ctex(key, w, h, draw) {
  if (TEXS.has(key)) return TEXS.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEXS.set(key, t); return t;
}
// cassone del discount: fondo lime, ovale bianco bordato di blu con la scritta verde e il sottotitolo
const discountTex = () => ctex('mm:discount', 1024, 360, (g, w, h) => {
  g.fillStyle = '#cddc2c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d4f9a'; g.beginPath(); g.ellipse(w / 2, h / 2 - 10, 330, 130, 0, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(w / 2, h / 2 - 10, 312, 114, 0, 0, 7); g.fill();
  g.fillStyle = '#2f9a3a'; g.font = 'bold italic 150px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Discount', w / 2, h / 2 - 22);
  g.fillStyle = '#1d4f9a'; g.font = 'italic 38px Arial'; g.fillText('qualità di casa', w / 2, h / 2 + 62);
});
// manifesto delle offerte nelle vetrine
const posterTex = (seed) => ctex('mm:poster' + seed, 256, 320, (g, w, h) => {
  g.fillStyle = seed % 2 ? '#d8202a' : '#f2c21a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText(seed % 2 ? 'OFFERTE' : 'SCONTI', w / 2, 80);
  g.font = 'bold 110px Arial'; g.fillText(seed % 2 ? '-30%' : '-50%', w / 2, 210);
  g.font = '30px Arial'; g.fillText('fino a domenica', w / 2, 280);
});

function box(kit, mat, col, x0, x1, y0, y1, z0, z1) { kit.box(mat, col, x0, x1, y0, y1, z0, z1); }
const plane = (ctx, M, x, y, z, w, h, tex) => ctx.plane({ M }, x, y, z, w, h, tex);

function extrude(kit, poly, h0, h1, mat, color) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h1 - h0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, h0, 0);
  kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
const framesOf = (poly) => edgesOf(poly.map(W)).map((e) => ({ ...e, ...facadeFrame(e.A, e.B, e.N), L: e.len }));

// vetrata con montanti e traversi
function curtain(kit, x0, x1, y0, y1, z, { tint = '#5d6f7a', frame = '#7d8388', dx = 1.5, rows = [], t = 0.06 } = {}) {
  box(kit, 'glass', tint, x0, x1, y0, y1, z - 0.04, z);
  const n = Math.max(1, Math.round((x1 - x0) / dx));
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(kit, 'metal', frame, x - t, x + t, y0, y1, z - 0.02, z + 0.08); }
  for (const y of [y0, y1, ...rows]) box(kit, 'metal', frame, x0, x1, y - t, y + t, z - 0.02, z + 0.08);
}

// ---------------------------------------------------------------- centro commerciale
const BRICK = '#b5603a', BRICK_D = '#9a5032', PANEL = '#dcdcd7', DARKF = '#45494d';
const MH = 6.6;   // corpo in mattoni
const CL = 3.0;   // fascia vetrata sopra il fronte
const CUBE = [10, 78.5]; // centri dei cubi d'ingresso lungo il fronte (x da est: il fronte guarda a nord)

// cubo vetrato col telaio grigio scuro, sopra l'atrio di vetro
function entranceCube(kit, ctx, c) {
  const h0 = MH + 0.8, h1 = 13.2, hw = 4.4, z0 = -6.5, z1 = 1.6;
  // atrio di vetro che sporge dal muro, porte automatiche, bussola
  box(kit, 'matte', '#c9ccce', c - 5.2, c + 5.2, 0, 0.06, z0 + 3, z1 + 2.6);           // pedana in cemento
  curtain(kit, c - 4.9, c + 4.9, 0, h0, z1, { tint: '#6f8794', dx: 1.25, rows: [2.7, 5.0] });
  for (const sx of [-1, 1]) {                                                                 // fianchi vetrati dell'atrio
    const M = ctx._F.M.clone().multiply(new THREE.Matrix4().makeTranslation(c + sx * 4.9, 0, (z1 - 0.2) / 2)).multiply(new THREE.Matrix4().makeRotationY(sx * Math.PI / 2));
    kit.base = M; curtain(kit, -(z1 + 0.2) / 2, (z1 + 0.2) / 2, 0, h0, 0, { tint: '#6f8794', dx: 1.0, rows: [2.7, 5.0] }); kit.base = ctx._F.M;
  }
  box(kit, 'dark', '#273038', c - 1.6, c + 1.6, 0.02, 2.55, z1 + 0.02, z1 + 0.07);           // porte scorrevoli
  box(kit, 'metal', '#9aa0a5', c - 0.03, c + 0.03, 0.02, 2.55, z1 + 0.07, z1 + 0.1);
  box(kit, 'metal', '#b8bcc0', c - 2.4, c + 2.4, 2.62, 2.78, z1, z1 + 1.4);                  // pensilina sulle porte
  box(kit, 'matte', '#d8dadc', c - 2.4, c + 2.4, 2.58, 2.62, z1 + 0.05, z1 + 1.35);
  ctx.sign(ctx._F, c, 3.05, z1 + 0.1, 2.6, 0.36, 'INGRESSO', { bg: '#1f2a33', fg: '#f2f2ee', font: 'bold 64px Arial' });
  // cubo: telaio pieno sugli spigoli, quattro lastre per faccia, solaio e copertura
  box(kit, 'dark', DARKF, c - hw, c + hw, h1 - 0.45, h1, z0, z1 + 0.3);                     // cornice alta
  box(kit, 'dark', DARKF, c - hw, c + hw, h0, h0 + 0.45, z0, z1 + 0.3);                     // cornice bassa
  for (const x of [c - hw, c + hw - 0.5]) box(kit, 'dark', DARKF, x, x + 0.5, h0, h1, z1 - 0.2, z1 + 0.3);
  for (const x of [c - hw, c + hw - 0.5]) box(kit, 'dark', DARKF, x, x + 0.5, h0, h1, z0, z0 + 0.5);
  box(kit, 'glass', '#7f9cad', c - hw + 0.5, c + hw - 0.5, h0 + 0.45, h1 - 0.45, z1 - 0.05, z1);
  box(kit, 'metal', '#5a5e62', c - 0.06, c + 0.06, h0 + 0.45, h1 - 0.45, z1 - 0.02, z1 + 0.06); // giunti delle lastre
  box(kit, 'metal', '#5a5e62', c - hw + 0.5, c + hw - 0.5, (h0 + h1) / 2 - 0.06, (h0 + h1) / 2 + 0.06, z1 - 0.02, z1 + 0.06);
  for (const sx of [-1, 1]) { // fianchi del cubo: due lastre per altezza
    const x = c + sx * (hw - 0.02);
    box(kit, 'glass', '#7f9cad', Math.min(x, x - sx * 0.04), Math.max(x, x - sx * 0.04), h0 + 0.45, h1 - 0.45, z0 + 0.5, z1 - 0.2);
    box(kit, 'metal', '#5a5e62', x - 0.05, x + 0.05, (h0 + h1) / 2 - 0.06, (h0 + h1) / 2 + 0.06, z0 + 0.5, z1 - 0.2);
    box(kit, 'metal', '#5a5e62', x - 0.05, x + 0.05, h0 + 0.45, h1 - 0.45, (z0 + z1) / 2 - 0.06, (z0 + z1) / 2 + 0.06);
  }
  box(kit, 'matte', '#5c6064', c - hw + 0.3, c + hw - 0.3, h1 - 0.5, h1 - 0.4, z0 + 0.3, z1);   // copertura
  box(kit, 'matte', '#c6cacd', c - hw + 0.4, c + hw - 0.4, h0 - 0.02, h0 + 0.02, z0 + 0.4, z1 - 0.2); // solaio chiaro dietro il vetro
}

function mallBuilding(kit, bd, ctx) {
  const poly = bd.poly.map(W);
  extrude(kit, poly, 0, MH, 'matte', BRICK_D);
  const E = framesOf(bd.poly);
  const front = E.filter((e) => e.N[1] < -0.8).sort((a, b) => b.L - a.L)[0];   // verso il parcheggio e via Marconi (nord)
  const west = E.filter((e) => e.N[0] < -0.8).sort((a, b) => b.L - a.L)[0];
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    if (L < 2) { box(kit, 'brick', BRICK, -0.02, L + 0.02, 0, MH, -0.2, 0.02); continue; }
    const brick = e === front || e === west || e.N[0] < -0.5 || (e.N[1] < -0.5 && L < 9);
    if (brick) {
      box(kit, 'brick', BRICK, -0.02, L + 0.02, 0, MH, -0.2, 0.02);
      box(kit, 'matte', '#8a8e92', -0.1, L + 0.1, MH, MH + 0.22, -0.25, 0.1);         // scossalina in lamiera
      box(kit, 'matte', '#a8a49c', -0.02, L + 0.02, 0, 0.35, 0.0, 0.05);             // zoccolo in cemento
    } else { // pannelli prefabbricati chiari a fasce orizzontali
      box(kit, 'matte', PANEL, -0.02, L + 0.02, 0, MH + 0.6, -0.2, 0.02);
      for (let y = 1.25; y < MH + 0.5; y += 1.25) box(kit, 'dark', '#b4b4b0', 0, L, y - 0.025, y + 0.025, 0.02, 0.035);
      for (let x = 7; x < L - 1; x += 7) box(kit, 'dark', '#b4b4b0', x - 0.025, x + 0.025, 0, MH + 0.6, 0.02, 0.035);
      box(kit, 'matte', '#9a9ea2', -0.1, L + 0.1, MH + 0.6, MH + 0.75, -0.2, 0.1);
    }
    if (e === front) continue;
    if (L > 30) { // portone di servizio con la tettoia e la porta di sicurezza
      box(kit, 'metal', '#7d8287', L * 0.5 - 2, L * 0.5 + 2, 0, 4.3, 0.02, 0.07);
      for (let y = 0.4; y < 4.2; y += 0.45) box(kit, 'metal', '#6d7277', L * 0.5 - 2, L * 0.5 + 2, y, y + 0.03, 0.07, 0.09);
      box(kit, 'matte', '#9a9ea2', L * 0.5 - 2.7, L * 0.5 + 2.7, 4.3, 4.5, 0, 1.6);
    }
    if (L > 15) {
      for (const f of [0.18, 0.82]) {
        box(kit, 'metal', '#5f6b74', L * f - 0.6, L * f + 0.6, 0, 2.25, 0.02, 0.07);
        box(kit, 'matte', '#1f8a3a', L * f - 0.3, L * f + 0.3, 2.45, 2.7, 0.02, 0.06);   // cartello verde di uscita
      }
    }
  }
  // fronte nord: fascia vetrata con le insegne, cubi d'ingresso, dettagli del muro
  const F = front, L = F.L; kit.base = F.M; ctx._F = F;
  const zc = -2.4, top = MH + CL;
  box(kit, 'matte', '#9ea2a5', 2.5, L - 2.5, MH, MH + 0.12, zc - 14, zc);                    // copertura della fascia
  curtain(kit, 2.5, L - 2.5, MH + 0.12, top, zc, { tint: '#8ea1a8', frame: '#9aa0a4', dx: 1.8, rows: [MH + 1.6] });
  box(kit, 'matte', '#e4e5e2', 2.3, L - 2.3, top, top + 0.45, zc - 14.2, zc + 0.15);          // coronamento bianco
  for (const x of [2.5, L - 2.5]) { // testate cieche della fascia
    const M = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, zc - 7)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    kit.base = M; box(kit, 'glass', '#8ea1a8', -7, 7, MH + 0.12, top, -0.03, 0.03); kit.base = F.M;
  }
  // insegne (da est): moda sul cassone blu notte, supermercato a lettere verdi con la scritta arancione, calzature
  const zs = zc + 0.2;
  box(kit, 'matte', '#17243a', 15.5, 27.5, MH + 0.55, MH + 2.55, zc, zs);
  ctx.sign(F, 21.5, MH + 1.72, zs + 0.01, 10.5, 1.3, 'MODA', { bg: null, fg: '#f0a51e', font: 'bold 120px Arial', h: 148 });
  ctx.sign(F, 21.5, MH + 0.92, zs + 0.01, 8, 0.32, 'abbigliamento · casa · bambini', { bg: null, fg: '#e8e8e8', font: '40px Arial', h: 52 });
  ctx.sign(F, 41, MH + 1.6, zs + 0.06, 19, 3.2, 'Supermercato', { bg: null, fg: '#2f9b46', font: 'bold italic 150px Arial', h: 270 });
  for (let i = 0; i < 3; i++) box(kit, 'metal', '#8a8e92', 32 + i * 9, 32.1 + i * 9, MH + 0.2, MH + 3.1, zc, zs + 0.05); // staffe delle lettere
  box(kit, 'matte', '#e8742a', 50.2, 51.6, MH + 2.2, MH + 2.95, zs, zs + 0.1);                // fogliolina arancione
  ctx.sign(F, 57.5, MH + 1.25, zs + 0.06, 10, 1.1, 'DI FONTANIVA', { bg: null, fg: '#ea6a1c', font: 'bold 110px Arial', h: 120 });
  box(kit, 'matte', '#f4f4f0', 63.5, 75.5, MH + 0.45, MH + 2.45, zc, zs);
  box(kit, 'matte', '#c9cbcc', 63.4, 75.6, MH + 0.4, MH + 0.45, zc, zs + 0.02);
  ctx.sign(F, 69.5, MH + 1.45, zs + 0.01, 11.2, 1.4, 'Calzature', { bg: null, fg: '#c8202c', font: 'bold italic 140px Arial', h: 160 });
  // cubi d'ingresso
  for (const c of CUBE) entranceCube(kit, ctx, c);
  kit.base = F.M;
  // tra i cubi: muro pieno in mattoni con i dettagli, porte di servizio, bacheche e le rastrelliere vicino agli ingressi
  for (const x of [26, 46, 66]) { box(kit, 'metal', '#5f6b74', x - 0.6, x + 0.6, 0, 2.25, 0.02, 0.07); box(kit, 'matte', '#1f8a3a', x - 0.3, x + 0.3, 2.45, 2.7, 0.02, 0.06); }
  for (const x of [33, 57]) { box(kit, 'matte', '#c8202a', x - 0.25, x + 0.25, 1.2, 1.75, 0.02, 0.12); box(kit, 'matte', '#f4f4f0', x - 0.2, x + 0.2, 1.8, 2.05, 0.02, 0.04); } // naspi antincendio
  for (const x of [18.5, 70.5]) { // bacheca con gli orari
    box(kit, 'metal', '#3a3e42', x - 0.65, x + 0.65, 0.9, 2.1, 0.02, 0.1);
    ctx.sign(F, x, 1.5, 0.11, 1.1, 1.0, 'ORARI', { bg: '#f4f4f0', fg: '#2a2a2a', font: 'bold 60px Arial' });
  }
  for (const c of CUBE) for (let k = 0; k < 6; k++) { // rastrelliere delle bici
    const x = c + 6.5 + k * 0.7;
    box(kit, 'metal', '#9aa0a5', x - 0.02, x + 0.02, 0, 0.8, 1.2, 1.24); box(kit, 'metal', '#9aa0a5', x - 0.02, x + 0.02, 0.76, 0.8, 0.5, 1.24); box(kit, 'metal', '#9aa0a5', x - 0.02, x + 0.02, 0, 0.8, 0.5, 0.54);
  }
  for (let x = 4; x < L - 3; x += 5) box(kit, 'metal', '#c9c9c4', x - 0.06, x + 0.06, MH - 0.55, MH - 0.4, 0.02, 0.35); // faretti del muro
  kit.base = new THREE.Matrix4();
  bd.h = top + 0.45; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- capannone a est (palestra e discount)
const RIB = '#8b9094', RIB_L = '#c9ccce';
function ribbed(kit, x0, x1, y0, y1, col = RIB) { // lamiera grecata orizzontale
  box(kit, 'slats', col, x0, x1, y0, y1, -0.2, 0.02);
  for (let y = y0 + 1.1; y < y1 - 0.2; y += 1.1) box(kit, 'metal', '#6f7478', x0, x1, y - 0.02, y + 0.02, 0.02, 0.04);
}
function shopFront(kit, ctx, F, x0, x1, gh, { posters = 0, seed = 1 } = {}) { // vetrine sotto la pensilina scura
  box(kit, 'dark', '#2c3035', x0, x1, gh, gh + 0.7, -0.2, 1.1);                // pensilina
  box(kit, 'matte', '#d6d8d8', x0 + 0.1, x1 - 0.1, gh - 0.02, gh + 0.02, 0, 1.05);
  curtain(kit, x0 + 0.2, x1 - 0.2, 0.02, gh, -1.2, { tint: '#3c4a52', frame: '#2c3035', dx: 2.4, rows: [2.5] });
  box(kit, 'matte', '#b9b6ae', x0, x1, 0, 0.05, -1.25, 1.1);                    // marciapiede coperto
  box(kit, 'matte', '#e8e2c8', x0 + 0.4, x1 - 0.4, 1.0, 1.0 + 0.02, -1.5, -1.3); // luce dall'interno
  for (let i = 0; i < posters; i++) plane(ctx, F.M, x0 + 3 + i * 3.1, 1.35, -1.15, 1.1, 1.4, posterTex(seed + i));
}
function mallMarket(kit, bd, ctx) {
  const H = 7.0, poly = bd.poly.map(W);
  extrude(kit, poly, 0, H, 'matte', '#7f8488');
  const E = framesOf(bd.poly);
  const fronts = E.filter((e) => e.N[0] < -0.8 && e.L > 30).sort((a, b) => a.mid[1] - b.mid[1]); // in mondo z = -nord
  const north = fronts[0], south = fronts[1];
  for (const e of E) {
    kit.base = e.M; const L = e.L;
    ribbed(kit, -0.02, L + 0.02, 0.6, H);
    box(kit, 'matte', '#b2b0aa', -0.02, L + 0.02, 0, 0.6, -0.2, 0.04);               // zoccolo in cemento
    box(kit, 'metal', '#a7abaf', -0.1, L + 0.1, H, H + 0.2, -0.2, 0.08);             // scossalina
    if (fronts.includes(e) || L < 12) continue;
    if (L > 40) { box(kit, 'metal', '#9a9fa4', L * 0.4 - 2, L * 0.4 + 2, 0, 4.4, 0.02, 0.07); for (let y = 0.45; y < 4.3; y += 0.5) box(kit, 'metal', '#80868b', L * 0.4 - 2, L * 0.4 + 2, y, y + 0.03, 0.07, 0.09); }
    box(kit, 'metal', '#626a72', L * 0.75 - 0.55, L * 0.75 + 0.55, 0, 2.2, 0.02, 0.07);
  }
  if (north) { // palestra: blocco in cemento chiaro sull'angolo nord, vetrine, insegna bianca
    const F = north, L = F.L; kit.base = F.M;
    box(kit, 'plaster', '#d3d1cb', -0.3, 6.5, 0, H + 1.4, -3, 0.35);
    box(kit, 'matte', '#c4c2bc', -0.35, 6.55, H + 1.4, H + 1.55, -3.05, 0.4);
    box(kit, 'glass', '#1e262c', 2.2, 4.4, 0, 2.6, 0.35, 0.39); box(kit, 'metal', '#2a2e32', 2.1, 4.5, 2.6, 2.75, 0.35, 0.42);
    shopFront(kit, ctx, F, 6.5, L - 0.3, 3.3);
    box(kit, 'matte', '#f4f4f2', 20, 27, 4.3, 6.3, 0.02, 0.3);
    ctx.sign(F, 23.5, 5.3, 0.31, 6.6, 1.8, 'FITNESS', { bg: '#f4f4f2', fg: '#1d1d1f', font: 'bold 150px Arial Black, Arial', h: 280 });
    for (const x of [9, 15, 33, 40]) { // vasi con gli ulivi davanti alle vetrine
      box(kit, 'matte', '#6a4a32', x - 0.4, x + 0.4, 0, 0.7, 0.2, 1.0);
      box(kit, 'leaf', '#55703a', x - 0.6, x + 0.6, 0.9, 2.0, 0.0, 1.2);
    }
  }
  if (south) { // discount: cassone lime sopra l'ingresso, vetrine con le offerte, testata in pannelli chiari
    const F = south, L = F.L; kit.base = F.M;
    box(kit, 'matte', '#9da2a6', -0.2, 13.5, H, H + 1.8, -1.5, 0.3);                // attico sopra l'ingresso
    box(kit, 'matte', '#cddc2c', 0.4, 13.0, 3.9, H + 1.5, 0.3, 0.45);
    plane(ctx, F.M, 6.7, 5.95, 0.46, 12.2, 4.1, discountTex());
    shopFront(kit, ctx, F, 0, 32, 3.3, { posters: 6, seed: 3 });
    box(kit, 'glass', '#22303a', 4.0, 7.2, 0.02, 2.5, -1.18, -1.12); box(kit, 'metal', '#c9ccce', 5.57, 5.63, 0.02, 2.5, -1.12, -1.08); // porte
    box(kit, 'matte', RIB_L, 32, L + 0.02, 0, H + 0.2, -0.2, 0.05);                 // testata sud in pannelli chiari
    for (let y = 1.2; y < H; y += 1.2) box(kit, 'dark', '#aeb1b3', 32, L, y - 0.02, y + 0.02, 0.05, 0.07);
    // ricovero dei carrelli con la tettoia azzurra
    box(kit, 'metal', '#2f6fb3', 34, 40, 2.3, 2.4, 1.5, 3.5);
    for (const x of [34.2, 39.8]) for (const z of [1.7, 3.3]) box(kit, 'metal', '#9aa0a5', x - 0.04, x + 0.04, 0, 2.3, z - 0.04, z + 0.04);
    for (let x = 34.6; x < 39.6; x += 0.5) box(kit, 'metal', '#c8c8c4', x - 0.2, x + 0.2, 0.3, 1.0, 2.0, 3.0);
  }
  kit.base = new THREE.Matrix4();
  bd.h = H + 1.8; if (bd.collider) bd.collider.height = H + 0.2;
}

export const MALL_CUSTOM = { [MALL_ID]: mallBuilding, [MARKET_ID]: mallMarket };
