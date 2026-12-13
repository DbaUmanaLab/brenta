// Facciata del Duomo di Fontaniva e orologio del campanile, dalle foto (giorno e tramonto):
// ordine inferiore con lesene e semicolonne ioniche, trabeazione a modiglioni che risalta sui sostegni,
// portali laterali col frontone curvo su mensole, oculi ottagonali allungati con la grata, portale centrale
// in marmo grigio con lo stemma e la croce; attico con la lapide dedicatoria, frontone a lunetta con la
// conchiglia a ventaglio, statue sugli acroteri. Campanile: mattoni sbiaditi alla base, archetti pensili,
// grande orologio dipinto a numeri romani.
import * as THREE from 'three';
import { statue } from './landmarks.js';

// ---------------------------------------------------------------- atlante delle scritte (1024 × 512)
export const DMT = { plaque: [0, 0, 400, 300], dial: [400, 0, 400, 400], cammino: [800, 0, 224, 48], accoglienza: [800, 48, 224, 48], giubileo: [800, 96, 224, 96], arms: [800, 192, 160, 160] };

export function duomoTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 512);
  // lapide: pietra chiara, cornice sagomata, lettere incise scure
  { const [x, y, w, h] = DMT.plaque; g.fillStyle = '#e9e1cf'; g.fillRect(x, y, w, h); g.strokeStyle = '#b9ad94'; g.lineWidth = 10; g.strokeRect(x + 12, y + 12, w - 24, h - 24); g.lineWidth = 3; g.strokeRect(x + 26, y + 26, w - 52, h - 52);
    g.fillStyle = '#4a4134'; g.textAlign = 'center'; g.font = 'bold 46px "Times New Roman", serif'; g.fillText('D. O. M.', x + w / 2, y + 84);
    g.font = 'bold 34px "Times New Roman", serif'; ['IN HONOREM', 'DIVI BERTRANDI', 'DICATUM', 'MDCCCXIV'].forEach((t, i) => g.fillText(t, x + w / 2, y + 132 + i * 40)); }
  // quadrante: crema, anello dei numeri romani, centro dorato
  { const [x, y, w] = DMT.dial, cx = x + w / 2, cy = y + w / 2, R = w / 2; g.fillStyle = '#ebe2cb'; g.fillRect(x, y, w, w);
    g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.fill(); g.strokeStyle = '#8a6a44'; g.lineWidth = 5; g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R - 62, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, R - 20, 0, 7); g.stroke();
    const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; g.fillStyle = '#3c3126'; g.font = 'bold 34px "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    N.forEach((t, i) => { const a = i / 12 * Math.PI * 2; g.save(); g.translate(cx + Math.sin(a) * (R - 41), cy - Math.cos(a) * (R - 41)); g.rotate(a); g.fillText(t, 0, 0); g.restore(); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.fillRect(cx + Math.sin(a) * (R - 16) - 1.5, cy - Math.cos(a) * (R - 16) - 1.5, 3, 3); }
    g.fillStyle = 'rgba(120,90,60,.10)'; for (let i = 0; i < 40; i++) g.fillRect(x + Math.random() * w, y + Math.random() * w, 2, 20 + Math.random() * 60); // colature del tempo
    g.font = 'italic 26px "Times New Roman", serif'; g.fillStyle = '#5a4630'; g.fillText('1753', cx + R * 0.55, cy + R * 0.78); g.textBaseline = 'alphabetic'; }
  // striscioni del giubileo sopra i portali
  const ban = (k, t, col, size) => { const [x, y, w, h] = DMT[k]; g.fillStyle = '#f7f5ef'; g.fillRect(x, y, w, h); g.strokeStyle = '#9a1e1e'; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.fillStyle = col; g.font = `bold ${size}px Georgia, serif`; g.textAlign = 'center'; g.fillText(t, x + w / 2, y + h / 2 + size * 0.36); };
  ban('cammino', 'CAMMINO', '#8a1c1c', 30); ban('accoglienza', 'ACCOGLIENZA', '#8a1c1c', 26);
  { const [x, y, w, h] = DMT.giubileo; g.fillStyle = '#f7f5ef'; g.fillRect(x, y, w, h); g.fillStyle = '#5a1e1e'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'left'; ['GIUBILEO', 'DEL BEATO', 'BERTRANDO'].forEach((t, i) => g.fillText(t, x + 8, y + 26 + i * 22)); g.textAlign = 'right'; ['PARROCCHIA', 'DI', 'FONTANIVA'].forEach((t, i) => g.fillText(t, x + w - 8, y + 26 + i * 22));
    g.strokeStyle = '#7a6a3a'; g.lineWidth = 3; g.beginPath(); g.arc(x + w / 2, y + h / 2, 17, 0, 7); g.stroke(); g.fillStyle = '#c9a84a'; g.beginPath(); g.arc(x + w / 2, y + h / 2, 8, 0, 7); g.fill(); }
  // stemma nel cartiglio del portale: scudo rosso e oro con la croce verde
  { const [x, y, w, h] = DMT.arms, cx = x + w / 2; g.fillStyle = '#dcd6ca'; g.fillRect(x, y, w, h); g.fillStyle = '#c9c2b4'; g.beginPath(); g.ellipse(cx, y + h / 2, w * 0.45, h * 0.47, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - 40, y + 40); g.lineTo(cx + 40, y + 40); g.lineTo(cx + 40, y + 95); g.quadraticCurveTo(cx + 38, y + 125, cx, y + 135); g.quadraticCurveTo(cx - 38, y + 125, cx - 40, y + 95); g.closePath(); g.fillStyle = '#b8332c'; g.fill(); g.strokeStyle = '#8a6a2a'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#d8b54a'; g.fillRect(cx - 40, y + 80, 80, 16); g.fillStyle = '#3c6a3a'; g.fillRect(cx - 5, y + 48, 10, 70); g.fillRect(cx - 20, y + 62, 40, 9); g.fillStyle = '#6a8a4a'; g.beginPath(); g.ellipse(cx, y + 26, 36, 9, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function plate(kit, k, x, y, z, w, h) { // riquadro dell'atlante nel piano xy del sistema corrente
  const [a, b, c, d] = DMT[k], g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (a + 1 + uv.getX(i) * (c - 2)) / 1024, 1 - (b + 1 + (1 - uv.getY(i)) * (d - 2)) / 512);
  g.translate(x, y, z); kit.add('dmt', g, '#ffffff');
}

// colori dalle foto: intonaco bianco caldo, risalti appena più chiari, zoccolo di pietra grigia, legno bruno
export const DC = { STONE: '#efe7d8', TRIM: '#f3ede1', SHADE: '#d9d2c4', PLINTH: '#cdc7bb', GREY: '#b9b3a7', MARBLE: '#cfccc4', WOOD: '#5c4330', WOOD2: '#4a3424' };

// ---------------------------------------------------------------- facciata (sistema della facciata: x lungo, y su, z fuori)
export function duomoFront(kit, L) {
  const { STONE, TRIM, SHADE, PLINTH, GREY, MARBLE, WOOD, WOOD2 } = DC, c = L / 2, cw = 4.3; // corpo centrale aggettante
  const YC = 10.1, YT = 12.3; // capitelli, sommo del cornicione inferiore
  // muro e corpo centrale, zoccolo
  kit.box('plaster', STONE, -0.3, L + 0.3, 0, YT, 0, 0.45);
  kit.box('plaster', STONE, c - cw, c + cw, 0, YT, 0.45, 0.75);
  kit.box('matte', PLINTH, -0.45, L + 0.45, 0, 0.9, 0, 0.62); kit.box('matte', PLINTH, c - cw - 0.15, c + cw + 0.15, 0, 0.9, 0.62, 0.92);
  kit.box('matte', SHADE, -0.5, L + 0.5, 0.9, 1.0, 0, 0.66); kit.box('matte', SHADE, c - cw - 0.2, c + cw + 0.2, 0.9, 1.0, 0.62, 0.96);
  // capitello ionico: abaco, echino, due volute
  const ionic = (x, w, z0, z1) => {
    kit.box('matte', TRIM, x - w / 2 - 0.12, x + w / 2 + 0.12, YC + 0.42, YC + 0.58, z0, z1 + 0.1);
    kit.box('matte', TRIM, x - w / 2, x + w / 2, YC + 0.12, YC + 0.42, z0, z1 + 0.04);
    for (const s of [-1, 1]) { kit.disk('matte', TRIM, x + s * (w / 2 - 0.02), YC + 0.27, 0.19, z1 - 0.34, z1 + 0.06, 14); kit.disk('matte', SHADE, x + s * (w / 2 - 0.02), YC + 0.27, 0.07, z1 + 0.06, z1 + 0.09, 10); }
    kit.box('matte', SHADE, x - w / 2, x + w / 2, YC, YC + 0.12, z0, z1 + 0.02); // collarino
  };
  const lesena = (x, w, z0, z1 = z0 + 0.28) => { kit.box('matte', TRIM, x - w / 2, x + w / 2, 1.0, YC, z0, z1); kit.box('matte', SHADE, x - w / 2 - 0.08, x + w / 2 + 0.08, 1.0, 1.45, z0, z1 + 0.06); ionic(x, w, z0, z1); };
  const colonna = (x, R, z0) => { // semicolonna rastremata su base attica
    const g = new THREE.CylinderGeometry(R * 0.86, R, YC - 1.5, 24, 1, false, -Math.PI / 2, Math.PI); g.translate(x, 1.5 + (YC - 1.5) / 2, z0); kit.add('plaster', g, TRIM);
    for (const [y0, y1, r] of [[1.0, 1.22, R + 0.16], [1.22, 1.38, R + 0.08], [1.38, 1.5, R + 0.03]]) { const b = new THREE.CylinderGeometry(r, r, y1 - y0, 24, 1, false, -Math.PI / 2, Math.PI); b.translate(x, (y0 + y1) / 2, z0); kit.add('matte', b, SHADE); }
    ionic(x, R * 1.9, z0, z0 + R * 0.86);
  };
  // lesene d'angolo, lesene dei campi laterali, lesene e semicolonne del corpo centrale
  for (const x of [0.75, L - 0.75]) lesena(x, 1.5, 0.45);
  for (const x of [5.7, L - 5.7]) lesena(x, 1.25, 0.45);
  for (const s of [-1, 1]) { lesena(c + s * 3.45, 1.7, 0.75); colonna(c + s * 3.45, 0.58, 1.03); lesena(c + s * (cw - 0.2), 0.4, 0.75, 0.95); }
  // trabeazione: architrave a fasce, fregio, cornice a modiglioni; risalta sopra ogni sostegno
  const trab = (x0, x1, z) => {
    kit.box('matte', TRIM, x0, x1, YC + 0.58, YC + 0.78, 0, z + 0.12); kit.box('matte', TRIM, x0, x1, YC + 0.78, YC + 1.0, 0, z + 0.17);
    kit.box('plaster', STONE, x0, x1, YC + 1.0, YC + 1.5, 0, z + 0.1);
    kit.box('matte', TRIM, x0 - 0.05, x1 + 0.05, YC + 1.5, YC + 1.62, 0, z + 0.28);
    for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.52) kit.box('matte', TRIM, x - 0.1, x + 0.1, YC + 1.62, YC + 1.82, z + 0.2, z + 0.62); // modiglioni
    kit.box('matte', TRIM, x0 - 0.15, x1 + 0.15, YC + 1.82, YC + 2.08, 0, z + 0.72); kit.box('matte', SHADE, x0 - 0.15, x1 + 0.15, YC + 1.81, YC + 1.83, z + 0.2, z + 0.72);
    kit.box('matte', TRIM, x0 - 0.2, x1 + 0.2, YC + 2.08, YT, 0, z + 0.78);
  };
  trab(-0.3, L + 0.3, 0.45); trab(c - cw, c + cw, 0.75);
  for (const [x, w, z] of [[0.75, 1.5, 0.73], [L - 0.75, 1.5, 0.73], [5.7, 1.25, 0.73], [L - 5.7, 1.25, 0.73], [c - 3.45, 1.7, 1.03], [c + 3.45, 1.7, 1.03]]) trab(x - w / 2 - 0.1, x + w / 2 + 0.1, z);
  // parapetto delle ali, piedistalli d'angolo con le statue
  for (const [x0, x1] of [[-0.3, c - 6.1], [c + 6.1, L + 0.3]]) { kit.box('plaster', STONE, x0, x1, YT, 13.0, 0, 0.55); kit.box('matte', GREY, x0 - 0.05, x1 + 0.05, 13.0, 13.6, -0.2, 0.5); }
  for (const x of [0.75, L - 0.75]) { kit.box('plaster', STONE, x - 0.75, x + 0.75, YT, 13.9, 0.1, 1.05); kit.box('matte', TRIM, x - 0.85, x + 0.85, 13.9, 14.1, 0.05, 1.15); statue(kit, x, 14.1, 0.6, 0.9); }

  // ---- oculi ottagonali allungati con la grata
  const ottagono = (x, y, w, h) => { const P = (a, b) => [[-a / 2 + 0.28 * b, -b / 2], [a / 2 - 0.28 * b, -b / 2], [a / 2, -b / 2 + 0.28 * b], [a / 2, b / 2 - 0.28 * b], [a / 2 - 0.28 * b, b / 2], [-a / 2 + 0.28 * b, b / 2], [-a / 2, b / 2 - 0.28 * b], [-a / 2, -b / 2 + 0.28 * b]].map(([u, v]) => new THREE.Vector2(x + u, y + v));
    const s = new THREE.Shape(P(w, h)); s.holes = [new THREE.Path(P(w - 0.42, h - 0.42))]; const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); g.translate(0, 0, 0.45); kit.add('matte', g, TRIM);
    const s2 = new THREE.Shape(P(w - 0.42, h - 0.42)); const g2 = new THREE.ShapeGeometry(s2); g2.translate(0, 0, 0.4); kit.add('glass', g2, '#2a2e30');
    for (let k = -3; k <= 3; k++) { kit.box('dark', '#3a3530', x + k * 0.17 - 0.012, x + k * 0.17 + 0.012, y - h / 2 + 0.22, y + h / 2 - 0.22, 0.42, 0.45); kit.box('dark', '#3a3530', x - w / 2 + 0.22, x + w / 2 - 0.22, y + k * 0.13 - 0.012, y + k * 0.13 + 0.012, 0.42, 0.45); } };
  // ---- portali laterali: stipiti di pietra, porta intagliata, striscione, frontone curvo su mensole
  const segm = (x, y, w, rise, z0, z1, col = TRIM) => { const R = (w * w / 4 + rise * rise) / (2 * rise), a = Math.asin(w / 2 / R), P = []; for (let i = 0; i <= 16; i++) { const t = -a + 2 * a * i / 16; P.push([x + Math.sin(t) * R, y + Math.cos(t) * R - (R - rise)]); } kit.prism('matte', col, [...P, [x + w / 2, y - 0.18], [x - w / 2, y - 0.18]], z0, z1); };
  const porta = (x, w, h, z, col = WOOD) => { kit.box('matte', col, x - w / 2, x + w / 2, 1.0, 1.0 + h, z - 0.04, z); const n = w > 1.8 ? 2 : 2; for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n; for (const [y0, y1] of [[1.25, 1.0 + h * 0.42], [1.0 + h * 0.5, 0.85 + h]]) kit.box('matte', WOOD2, a + 0.12, a + w / n - 0.12, y0, y1, z, z + 0.03); kit.box('dark', '#2a1a10', a + w / n - 0.012, a + w / n + 0.012, 1.0, 1.0 + h, z, z + 0.02); } };
  for (const [x, k] of [[3.1, 'cammino'], [L - 3.1, 'accoglienza']]) {
    for (const s of [-1, 1]) kit.box('matte', TRIM, x + s * 0.8 - 0.14, x + s * 0.8 + 0.14, 1.0, 4.35, 0.45, 0.62);
    porta(x, 1.5, 2.95, 0.49);
    kit.box('matte', TRIM, x - 0.95, x + 0.95, 4.0, 4.35, 0.45, 0.64); plate(kit, k, x, 4.17, 0.645, 1.5, 0.3);
    kit.box('matte', TRIM, x - 1.45, x + 1.45, 4.62, 4.78, 0.45, 0.9); for (const s of [-1, 1]) { kit.box('matte', TRIM, x + s * 1.15 - 0.1, x + s * 1.15 + 0.1, 4.35, 4.62, 0.45, 0.8); kit.disk('matte', SHADE, x + s * 1.15, 4.42, 0.1, 0.8, 0.84, 10); }
    segm(x, 5.62, 3.0, 0.8, 0.45, 0.88); segm(x, 5.45, 2.5, 0.62, 0.45, 0.62, STONE);
    ottagono(x, 7.75, 1.9, 1.5);
  }
  // ---- portale centrale: marmo grigio venato, striscione, frontone curvo spezzato con lo stemma, croce
  kit.box('matte', MARBLE, c - 2.0, c - 1.25, 1.0, 5.55, 0.75, 1.05); kit.box('matte', MARBLE, c + 1.25, c + 2.0, 1.0, 5.55, 0.75, 1.05);
  for (const s of [-1, 1]) for (let y = 1.4; y < 5.4; y += 0.55) kit.box('matte', '#bdb9b0', c + s * 1.62 - 0.2, c + s * 1.62 + 0.2, y, y + 0.03, 1.05, 1.06); // venature
  kit.box('matte', MARBLE, c - 2.1, c + 2.1, 5.55, 5.95, 0.75, 1.15); 
  porta(c, 2.3, 3.35, 0.79); plate(kit, 'giubileo', c, 4.95, 0.795, 2.4, 1.0); kit.box('matte', MARBLE, c - 1.25, c + 1.25, 4.4, 4.45, 0.75, 0.78);
  { const R = 2.4, a0 = 0.9; for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= 10; i++) { const t = s * (a0 * (1 - i / 10) + 0.22 * i / 10); P.push([c + Math.sin(t) * R * 1.0, 5.95 + Math.cos(t) * R - R * Math.cos(a0)]); } const Q = P.map(([u, v]) => [u, v - 0.28]).reverse(); kit.prism('matte', TRIM, [...P, ...Q], 0.75, 1.25); } }
  kit.box('matte', TRIM, c - 2.3, c + 2.3, 5.95, 6.1, 0.75, 1.3);
  { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.12, 22); g.rotateX(Math.PI / 2); g.scale(0.85, 1, 1); g.translate(c, 6.75, 1.2); kit.add('matte', g, SHADE); plate(kit, 'arms', c, 6.75, 1.27, 0.85, 0.85); }
  kit.box('matte', TRIM, c - 0.08, c + 0.08, 7.25, 8.9, 1.0, 1.16); kit.box('matte', TRIM, c - 0.5, c + 0.5, 8.25, 8.4, 1.0, 1.16); for (const [u, v] of [[c, 8.95], [c - 0.55, 8.32], [c + 0.55, 8.32]]) for (const s of [-1, 0, 1]) kit.disk('matte', TRIM, u + (v > 8.6 ? s * 0.09 : 0), v + (v > 8.6 ? (s ? -0.05 : 0.06) : s * 0.09), 0.07, 1.0, 1.16, 8);
  kit.box('matte', TRIM, c - 0.35, c + 0.35, 7.05, 7.25, 0.9, 1.2);

  // ---- attico: lesene, lapide dedicatoria, cornice; acroteri con le statue
  const YA = 15.8;
  kit.box('plaster', STONE, c - 6.1, c + 6.1, YT, YA, 0.15, 0.8);
  for (const s of [-1, 1]) { kit.box('matte', TRIM, c + s * 5.6 - 0.5, c + s * 5.6 + 0.5, YT, 16.9, 0.8, 1.15); kit.box('matte', TRIM, c + s * 5.6 - 0.62, c + s * 5.6 + 0.62, 16.9, 17.1, 0.75, 1.25); statue(kit, c + s * 5.6, 17.1, 0.95, 0.85);
    kit.box('matte', TRIM, c + s * 3.4 - 0.45, c + s * 3.4 + 0.45, YT, YA - 0.6, 0.8, 1.02); kit.box('matte', TRIM, c + s * 1.75 - 0.3, c + s * 1.75 + 0.3, YT, YA - 0.6, 0.8, 0.95);
    for (let y = YT + 0.6; y < YA - 1.0; y += 1.2) kit.box('matte', SHADE, c + s * 4.5 - 0.55, c + s * 4.5 + 0.55, y, y + 0.9, 0.8, 0.83); } // specchiature
  kit.box('matte', TRIM, c - 6.15, c + 6.15, YA - 0.6, YA - 0.35, 0.1, 1.1); for (let x = c - 6.0; x < c + 6.0; x += 0.4) kit.box('matte', TRIM, x - 0.07, x + 0.07, YA - 0.35, YA - 0.2, 0.9, 1.22);
  kit.box('matte', TRIM, c - 6.25, c + 6.25, YA - 0.2, YA, 0.1, 1.3);
  kit.box('matte', '#d8cfb8', c - 1.3, c + 1.3, 13.0, 14.95, 0.8, 0.9); plate(kit, 'plaque', c, 13.97, 0.905, 2.3, 1.72); kit.box('matte', '#cfc4aa', c - 1.42, c + 1.42, 12.88, 13.0, 0.8, 0.95);
  // ---- frontone a lunetta: arco modanato, conchiglia a ventaglio, piedistallo e statua in cima
  const R0 = 3.35, YB = YA + 0.12; kit.box('plaster', STONE, c - R0, c + R0, YA, YB, 0.2, 0.95);
  kit.halfDisk('plaster', STONE, c, YB, R0, 0.2, 0.85, 28); kit.arc('matte', TRIM, c, YB, R0, 0.26, 0.95, Math.PI, 6, 28); kit.arc('matte', TRIM, c, YB, R0 - 0.45, 0.08, 0.92, Math.PI, 4, 26);
  kit.halfDisk('matte', '#f4efe4', c, YB, 2.45, 0.85, 0.9, 24);
  for (let i = 1; i < 18; i++) { const a = (i / 18) * Math.PI, g = new THREE.BoxGeometry(1.4, 0.07, 0.08); g.translate(1.05 + 0.7, 0, 0); g.rotateZ(a); g.translate(c, YB, 0.93); kit.add('matte', g, SHADE); }
  kit.halfDisk('matte', '#ebe5d8', c, YB, 1.05, 0.9, 0.97, 18); kit.arc('matte', TRIM, c, YB, 1.08, 0.06, 0.97, Math.PI, 4, 18);
  for (const s of [-1, 1]) { kit.disk('matte', TRIM, c + s * (R0 - 0.1), YB + 0.25, 0.28, 0.8, 1.15, 12); kit.disk('matte', SHADE, c + s * (R0 - 0.1), YB + 0.25, 0.1, 1.15, 1.18, 8); } // volute agli attacchi
  kit.box('matte', TRIM, c - 0.45, c + 0.45, YB + R0 - 0.1, YB + R0 + 0.45, 0.35, 1.05); for (const s of [-1, 1]) kit.disk('matte', TRIM, c + s * 0.55, YB + R0 + 0.1, 0.22, 0.4, 0.95, 12);
  statue(kit, c, YB + R0 + 0.45, 0.7, 0.9);
}

// ---------------------------------------------------------------- campanile: cornice e orologio dipinto (sistema del fusto, faccia a +z = S)
export function campanileFace(kit, S) {
  const T = '#e6dfd0';
  kit.box('matte', T, -S - 0.1, S + 0.1, 17.3, 17.75, S, S + 0.28); kit.box('matte', T, -S, S, 17.1, 17.3, S, S + 0.14); // cornice sotto l'orologio
  // grande orologio: cornice dipinta rosa antico, quadrante a numeri romani, lancette scure dorate
  const Y = 20.7, R = 2.05; kit.box('matte', '#d39a86', -2.55, 2.55, Y - 2.55, Y + 2.55, S, S + 0.05); kit.box('matte', '#e7c2b2', -2.4, 2.4, Y - 2.4, Y + 2.4, S + 0.05, S + 0.06);
  for (const [a, b] of [[-2.55, -2.42], [2.42, 2.55]]) kit.box('matte', '#b9786a', a, b, Y - 2.55, Y + 2.55, S + 0.05, S + 0.07);
  kit.disk('matte', '#c8a888', 0, Y, R + 0.12, S + 0.06, S + 0.1, 40); plate(kit, 'dial', 0, Y, S + 0.105, 2 * R, 2 * R);
  const hand = (len, ang, wdt, z) => { const g = new THREE.BoxGeometry(wdt, len, 0.03); g.translate(0, len / 2 - 0.2, 0); g.rotateZ(ang); g.translate(0, Y, S + z); kit.add('dark', g, '#2c241a'); };
  hand(1.15, -Math.PI * 0.42, 0.12, 0.13); hand(1.65, -Math.PI * 0.05, 0.07, 0.15); kit.disk('dark', '#b8964a', 0, Y, 0.12, S + 0.12, S + 0.18, 12);
}
