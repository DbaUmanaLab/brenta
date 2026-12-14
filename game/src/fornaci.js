// Via Roma, lato sud, fra via Fornaci e la posta (rilievo Street View 2025-04 e foto aerea). Coordinate "dati": x est, y nord;
// mondo = (x, quota, -y). Scritte generiche, solo i nomi delle vie e il civico.
//  - casa rossa d'angolo (OSM 367676158, col fronte basso 367673760 assorbito): due piani, cornici bianche profonde, cornicione crema
//    con la gronda bianca, vetrina con la grata estensibile su via Roma e la porta a grata su via Fornaci, targhe delle due vie;
//  - palazzo rosa del civico 3 (OSM 367676012, col fronte 367675132 assorbito): portoncino con l'inferriata dorata, portafinestra con
//    la tenda, porta a vetri col telaio dorato, lampada a globo; poggiolo con la ringhiera panciuta e il condizionatore; scuri marroni in alto;
//  - palazzo bianco (OSM 367676202, col fronte 367672472 assorbito: in foto la facciata è unica, a filo del marciapiede): tre vetrine
//    con le grate nere a rombi fra lesene bianche, poggiolino nero col condizionatore, poggiolo salmone a parapetto pieno su tutto il
//    fronte al secondo piano che gira l'angolo, tapparelle bordeaux, condizionatori;
//    sul fianco del cortile la basculante marrone, la finestrella con la grata, la porta, il poggiolo lungo;
//  - casa del cortile (OSM 367675672 e la veranda 367671933): basculanti bianche a doghe, fascia grigio-bruna, scuri bianchi a doghe,
//    pilastro in pietra a vista, veranda vetrata con la tenda e la terrazza sopra con la ringhiera bianca, la cycas nel vaso;
//  - il cortile di ghiaia (i paletti bianchi e rossi con la catena restano in viachiesa.js), il camminamento di lastre lungo il palazzo
//    bianco chiuso dalla rete verde col palo e la scatola grigia, in fondo il cespuglio, i bidoni e i vasi.
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';
import { addTree, leafTint } from './trees.js';

export const FO_RED = 367676158, FO_RED_F = 367673760, FO_PINK = 367676012, FO_PINK_F = 367675132, FO_WHITE = 367676202, FO_WHITE_G = 367672472, FO_HOUSE = 367675672, FO_VER = 367671933;
const H_RED = 7.2, H_PINK = 9.2, H_WHITE = 9.3, H_HOUSE = 6.2, H_VER = 2.7;
const HEIGHTS = { [FO_RED]: H_RED, [FO_PINK]: H_PINK, [FO_WHITE]: H_WHITE, [FO_HOUSE]: H_HOUSE, [FO_VER]: H_VER };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

// I fronti bassi di OSM davanti alla casa rossa, al palazzo rosa e al palazzo bianco sono le facciate stesse (in foto non c'è nessun
// corpo basso): allungo le tre sagome fino al filo del marciapiede e tolgo i tre poligoni.
const RED_POLY = [[-237.6, -106.0], [-247.6, -107.4], [-248.9, -95.9], [-247.0, -95.6], [-247.8, -89.0], [-246.7, -88.9], [-247.6, -81.0], [-241.3, -80.1]];
const PINK_POLY = [[-254.7, -83.4], [-247.5, -82.2], [-246.7, -88.9], [-247.8, -89.0], [-247.0, -95.6], [-252.9, -96.3]];
const WHITE_POLY = [[-252.9, -96.3], [-253.7, -96.4], [-252.9, -102.8], [-257.3, -103.5], [-257.6, -102.0], [-258.2, -102.1], [-260.9, -85.0], [-254.7, -83.4]];
export function prepareFornaci(map) {
  for (const b of map.buildings) { if (b.id === FO_RED) b.poly = RED_POLY.map((p) => [...p]); if (b.id === FO_PINK) b.poly = PINK_POLY.map((p) => [...p]); if (b.id === FO_WHITE) b.poly = WHITE_POLY.map((p) => [...p]); }
  for (let i = map.buildings.length - 1; i >= 0; i--) if ([FO_RED_F, FO_PINK_F, FO_WHITE_G].includes(map.buildings[i].id)) map.buildings.splice(i, 1);
}

function textures(canvasTex) {
  const T = {};
  const plate = (txt, sub) => canvasTex(512, 160, (g, w, h) => { // targa di marmo bianco col nome della via
    g.fillStyle = '#eeebe4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#1e1e1e'; g.textAlign = 'center'; g.font = 'bold 64px Georgia'; g.fillText(txt, w / 2, sub ? 92 : 102); if (sub) { g.font = '24px Georgia'; g.fillText(sub, w / 2, 130); }
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,80,70,${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 30, 1 + Math.random() * 3); }
  });
  T.roma = plate('Via Roma'); T.fornaci = plate('Via Fornaci');
  T.n3 = canvasTex(96, 96, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4a4a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#222'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.fillText('3', w / 2, 70); });
  T.alarm = canvasTex(96, 96, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8402a'; g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w - 20, h - 26); g.lineTo(20, h - 26); g.fill(); g.fillStyle = '#fff'; g.fillRect(w / 2 - 3, 44, 6, 18); g.fillRect(w / 2 - 3, 66, 6, 6); });
  T.sticker = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#c8302a'; g.beginPath(); g.arc(32, 32, 30, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.fillRect(10, 27, 44, 10); });
  T.stone = canvasTex(256, 1024, (g, w, h) => { // pietra a vista a corsi irregolari (pilastro della casa del cortile)
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, w, h); let y = 0, s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    while (y < h) { const rh = 34 + rnd() * 30; let x = -rnd() * 40; while (x < w) { const rw = 50 + rnd() * 80, c = 196 + rnd() * 40; g.fillStyle = `rgb(${c},${c - 6 - rnd() * 8},${c - 16 - rnd() * 10})`; g.fillRect(x + 3, y + 3, rw - 6, rh - 6);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(120,110,95,${0.08 + rnd() * 0.12})`; g.fillRect(x + 3 + rnd() * (rw - 10), y + 3 + rnd() * (rh - 10), 3 + rnd() * 12, 2 + rnd() * 5); } x += rw; } y += rh; }
  }, true);
  T.wire = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#3f7a4c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke(); }, true);
  T.curtain = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); for (let k = 0; k <= 12; k++) gr.addColorStop(k / 12, k % 2 ? '#d9d6ce' : '#ebe8e1'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(60,66,70,0.25)'); v.addColorStop(1, 'rgba(60,66,70,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  return T;
}

export function buildFornaci({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!B.has(FO_RED)) return;
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, VERT, clearHoles, hole, band, surround, win, railing, ac, tp, lineCol } = fk;
  const tx = textures(canvasTex), r = mulberry(4417);
  const { tubeL, pavePoly, dist, mass, eave, pipeD, roofOn } = massKit(kit, fk);
  // grata estensibile a pantografo (vetrine e porte), argento o nera
  const grilleX = (x0, x1, y0, y1, z, c = '#9a9ea2', step = 0.26, row = 0.42) => {
    for (let x = x0; x <= x1 + 0.01; x += step) kit.box('metal', c, x - 0.016, x + 0.016, y0, y1, z - 0.018, z + 0.018);
    for (const y of [y0, y1 - 0.05]) kit.box('metal', c, x0, x1, y, y + 0.05, z - 0.03, z + 0.03);
    for (let x = x0; x < x1 - 0.05; x += step) { const xb = Math.min(x1, x + step); for (let y = y0 + 0.05; y < y1 - 0.1; y += row) { const yb = Math.min(y1 - 0.05, y + row); tubeL([x, y, z + 0.012], [xb, yb, z + 0.012], 0.008, c); tubeL([xb, y, z - 0.012], [x, yb, z - 0.012], 0.008, c); } }
  };
  const plankDoor = (a, b, y1, c = '#efece4', z = -0.12) => { hole(a, b, 0, y1); kit.box('matte', c, a, b, 0.02, y1, z - 0.03, z); for (let x = a + 0.12; x < b - 0.05; x += 0.12) kit.box('matte', '#c9c5bc', x - 0.008, x + 0.008, 0.05, y1 - 0.03, z, z + 0.004); kit.box('matte', '#dedad0', a - 0.06, a, 0, y1 + 0.06, -0.1, 0.02); kit.box('matte', '#dedad0', b, b + 0.06, 0, y1 + 0.06, -0.1, 0.02); kit.box('matte', '#dedad0', a - 0.06, b + 0.06, y1, y1 + 0.06, -0.1, 0.02); kit.box('metal', '#8a8a86', (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 1.0, 1.04, z, z + 0.03); };
  const plankShutters = (a, b, y0, y1, c = '#efece4') => { hole(a, b, y0, y1); kit.box('glass', '#3a4248', a, b, y0, y1, -0.14, -0.12); const m = (a + b) / 2; for (const [p, q] of [[a + 0.02, m - 0.01], [m + 0.01, b - 0.02]]) { kit.box('matte', c, p, q, y0 + 0.02, y1 - 0.02, -0.08, -0.04); for (let x = p + 0.11; x < q - 0.04; x += 0.11) kit.box('matte', '#cfcbc2', x - 0.007, x + 0.007, y0 + 0.04, y1 - 0.04, -0.04, -0.037); for (const y of [y0 + 0.3, y1 - 0.3]) kit.box('matte', '#dcd8ce', p + 0.04, q - 0.04, y - 0.05, y + 0.05, -0.04, -0.025); } kit.box('matte', '#ddd6c8', a - 0.08, b + 0.08, y0 - 0.06, y0, -0.02, 0.1); };

  // =========================================================== 1. casa rossa d'angolo
  const RED = '#c4473d', WSUR = '#f3eee4', CRE = '#efe3c8', SALM = '#e6a58e'; // il corpo dietro, su via Fornaci, è color salmone
  const winR = (xc, y0, y1, w, curtain) => { win(xc, y0, y1, w, { n: 2, frame: '#f4f2ec', glass: '#2f3a40', curtain: curtain ? '#ebe7de' : null, sill: false }); const a = xc - w / 2, b = xc + w / 2; kit.box('matte', WSUR, a - 0.16, a, y0 - 0.1, y1 + 0.16, 0, 0.07); kit.box('matte', WSUR, b, b + 0.16, y0 - 0.1, y1 + 0.16, 0, 0.07); kit.box('matte', WSUR, a - 0.16, b + 0.16, y1, y1 + 0.16, 0, 0.07); kit.box('matte', WSUR, a - 0.2, b + 0.2, y0 - 0.12, y0, 0, 0.12); kit.box('matte', WSUR, a, b, y0, y1, -0.3, -0.12); };
  const shopGrille = (M, a, b, y1, c) => { kit.base = M; hole(a, b, 0.08, y1); kit.box('glass', '#28323a', a, b, 0.08, y1, -0.26, -0.24); for (const x of [a + 0.05, (a + b) / 2, b - 0.05]) kit.box('matte', '#e8e6e0', x - 0.04, x + 0.04, 0.08, y1, -0.24, -0.19); kit.box('matte', '#e8e6e0', a, b, y1 - 0.6, y1 - 0.53, -0.24, -0.19); grilleX(a + 0.03, b - 0.03, 0.1, y1 - 0.04, -0.12, c); kit.box('matte', WSUR, a - 0.15, a, 0, y1 + 0.15, 0, 0.06); kit.box('matte', WSUR, b, b + 0.15, 0, y1 + 0.15, 0, 0.06); kit.box('matte', WSUR, a - 0.15, b + 0.15, y1, y1 + 0.15, 0, 0.06); kit.box('matte', '#b8b2a6', a, b, 0, 0.08, -0.3, 0.04); };
  const cornice = (M, x0, x1, H) => { kit.base = M; kit.box('matte', CRE, x0, x1, H - 0.48, H, 0, 0.1); kit.box('matte', '#e2d4b6', x0, x1, H - 0.5, H - 0.44, 0.1, 0.16); };
  mass(B.get(FO_RED).poly, H_RED, RED, [
    [[-244.45, -80.55], (M, L) => { // fronte su via Roma, x dall'angolo con via Fornaci
      shopGrille(M, 0.55, L - 0.55, 2.95, '#9a9ea2'); tp(M, 2.3, 1.55, -0.235, 0.3, 0.3, tx.sticker);
      kit.base = M; winR(1.55, 4.3, 5.75, 1.0, true); winR(L - 1.65, 4.3, 5.75, 1.0, false);
      kit.base = M; cornice(M, -0.05, L, H_RED); tp(M, 0.75, 3.62, 0.01, 0.6, 0.19, tx.roma); kit.base = M; kit.box('matte', '#f4f4f0', L - 0.5, L - 0.2, 3.1, 3.4, 0, 0.08); tp(M, L - 0.35, 3.25, 0.085, 0.26, 0.26, tx.alarm);
      kit.base = M; kit.box('matte', '#a83a32', 0, L, 0, 0.3, 0, 0.012); eave(M, 0, L, H_RED, 0.8); I0(); }],
    [[-239.45, -93.05], (M, L) => { // fianco su via Fornaci, x da sud verso l'angolo
      shopGrille(M, L - 2.4, L - 1.15, 2.75, '#8e9296'); kit.base = M;
      for (const x of [L - 1.75, L - 5.2, L - 8.6, L - 13.2, L - 16.4, L - 19.6, L - 22.8]) winR(x, 4.3, 5.6, x < 10.5 ? 0.75 : 0.95, r() < 0.4);
      for (const x of [L - 6.6, L - 13.4, L - 17.0, L - 20.6]) { winR(x, 1.05, 2.3, 0.85, false); for (let k = 0; k < 6; k++) kit.box('metal', '#2a2a2a', x - 0.36 + k * 0.144, x - 0.345 + k * 0.144, 1.05, 2.3, 0.07, 0.09); }
      hole(L - 10.5, L - 9.5, 0, 2.3); kit.box('matte', '#6a4632', L - 10.5, L - 9.5, 0, 2.3, -0.16, -0.12); for (let y = 0.3; y < 2.2; y += 0.42) kit.box('matte', '#5a3a28', L - 10.42, L - 9.58, y, y + 0.03, -0.12, -0.11); kit.box('matte', WSUR, L - 10.65, L - 9.35, 2.3, 2.45, 0, 0.07); kit.box('matte', '#c8c2b6', L - 10.6, L - 9.4, 0, 0.1, -0.12, 0.3);
      hole(1.0, 3.6, 0, 2.4); kit.box('slats', '#8a6a52', 1.0, 3.6, 0.02, 2.4, -0.16, -0.13); kit.box('matte', WSUR, 0.85, 3.75, 2.4, 2.55, 0, 0.06);
      cornice(M, 10.5, L + 0.05, H_RED); kit.base = M; kit.box('matte', '#f2e2d2', 0, 10.5, H_RED - 0.3, H_RED, 0, 0.06); tp(M, L - 0.6, 3.75, 0.01, 0.5, 0.16, tx.fornaci); pipeD(M, L - 6.0, H_RED + 0.2); pipeD(M, 10.6, H_RED + 0.2); pipeD(M, 0.25, H_RED + 0.2);
      kit.base = M; kit.box('matte', '#a83a32', 10.5, L, 0, 0.3, 0, 0.012); kit.box('matte', '#c98a76', 0, 10.5, 0, 0.3, 0, 0.012); band(M, 0, 10.5, -0.1, H_RED, SALM, 0.0, 0.004); eave(M, 0, L, H_RED, 0.8); I0(); }],
    [[-242.6, -106.7], (M, L) => { kit.base = M; for (const x of [2.0, 5.5, 8.4]) winR(x, 4.3, 5.6, 0.9, false); winR(3.6, 1.1, 2.2, 0.8, false); eave(M, 0, L, H_RED, 0.8); I0(); return { color: SALM }; }],
  ]);
  { const F = frame([-241.3, -80.1], unit([-241.3, -80.1], [-247.6, -81.0])); roofOn(F, 0, 6.5, -15.6, 0, H_RED, '#8c5444', 0.8); roofOn(F, -0.4, 7.7, -26.2, -15.0, H_RED, '#8c5444', 0.8); }

  // l'asfalto di via Fornaci arriva al muro (OSM lascia 1,8 m di prato); erbacce al piede
  pavePoly([[-241.15, -81.3], [-239.0, -81.3], [-237.75, -88.9], [-235.25, -106.2], [-237.62, -106.2]], 0.045, '#5f5d5a', 'matte');
  for (let k = 0; k < 40; k++) { const t = r(), y = -81.5 - t * 24.4, x = -241.1 + (y + 81.5) * (-3.5 / -24.5) * -1 + 0.12 + r() * 0.12, h = 0.12 + r() * 0.25, g = new THREE.ConeGeometry(0.02, h, 3); g.translate(x, 0.05 + h / 2, -y); g.rotateY(0); kit.add('leaf', g, ['#5e7a34', '#7a8a3c', '#4e6a2c'][k % 3]); }

  // =========================================================== 2. palazzo rosa del civico 3
  const PNK = '#eec3b3', PSUR = '#f6f0e6';
  const surr = (a, b, y0, y1, c = PSUR) => { kit.box('matte', c, a - 0.14, a, y0, y1 + 0.14, 0, 0.05); kit.box('matte', c, b, b + 0.14, y0, y1 + 0.14, 0, 0.05); kit.box('matte', c, a - 0.14, b + 0.14, y1, y1 + 0.14, 0, 0.05); };
  const goldGrille = (a, b, y0, y1, z) => { for (let x = a + 0.06; x < b - 0.03; x += 0.11) kit.box('metal', '#a8843a', x - 0.011, x + 0.011, y0, y1, z - 0.011, z + 0.011); for (const y of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.08]) kit.box('metal', '#8a6a2a', a, b, y, y + 0.035, z - 0.02, z + 0.02); for (let x = a + 0.17; x < b - 0.1; x += 0.22) { const g = new THREE.TorusGeometry(0.05, 0.008, 4, 10); g.translate(x, y1 - 0.25, z); kit.add('metal', g, '#a8843a'); } };
  mass(B.get(FO_PINK).poly, H_PINK, PNK, [
    [[-251.1, -82.8], (M, L) => { kit.base = M; // fronte su via Roma, x da est
      hole(0.45, 1.55, 0, 2.45); kit.box('matte', '#5a3a2a', 0.45, 1.55, 0, 2.45, -0.2, -0.17); kit.box('glass', '#2a3036', 0.6, 1.4, 0.9, 2.3, -0.17, -0.16); goldGrille(0.5, 1.5, 0.05, 2.4, -0.1); surr(0.45, 1.55, 0, 2.45); tp(M, 1.85, 1.9, 0.01, 0.13, 0.13, tx.n3);
      kit.base = M; hole(2.55, 3.85, 0.12, 2.45); kit.box('glass', '#3a4248', 2.55, 3.85, 0.12, 2.45, -0.14, -0.12); tp(M, 3.2, 1.3, -0.115, 1.2, 2.25, tx.curtain); for (const x of [2.55, 3.2, 3.85]) kit.box('matte', '#f4f2ec', x - 0.035, x + 0.035, 0.12, 2.45, -0.12, -0.06); kit.box('matte', '#f4f2ec', 2.55, 3.85, 1.95, 2.0, -0.12, -0.06); kit.box('matte', '#f4f2ec', 2.55, 3.85, 0.12, 0.2, -0.12, -0.06); surr(2.55, 3.85, 0.0, 2.45); kit.box('matte', '#dcd6ca', 2.4, 4.0, 0, 0.12, -0.12, 0.08);
      hole(4.65, 5.5, 0, 2.45); kit.box('glass', '#2c3238', 4.65, 5.5, 0.05, 2.45, -0.16, -0.14); for (const [p, q] of [[4.65, 4.72], [5.43, 5.5]]) kit.box('metal', '#b08a3c', p, q, 0, 2.45, -0.14, -0.08); kit.box('metal', '#b08a3c', 4.65, 5.5, 2.38, 2.45, -0.14, -0.08); kit.box('metal', '#b08a3c', 4.65, 5.5, 1.05, 1.1, -0.14, -0.1); goldGrille(4.72, 5.43, 0.05, 2.38, -0.1); surr(4.65, 5.5, 0, 2.45);
      kit.box('metal', '#b8a070', 5.78, 5.98, 1.25, 1.55, 0, 0.03); kit.box('matte', '#a8a49a', 6.3, 6.75, 0.25, 0.85, 0, 0.12);
      { const g = new THREE.SphereGeometry(0.11, 12, 8); g.translate(1.0, 2.78, 0.15); kit.add('matte', g, '#f4f1e6'); kit.box('metal', '#6a6a66', 0.97, 1.03, 2.66, 2.72, 0, 0.12); }
      // primo piano: poggiolo con la ringhiera panciuta, portafinestra azzurrata, condizionatore; finestra con la veneziana
      win(1.65, 3.5, 5.7, 1.15, { n: 2, frame: '#f4f2ec', glass: '#3a5a86', sill: false }); kit.base = M; surr(1.075, 2.225, 3.5, 5.7);
      win(5.05, 4.2, 5.7, 1.2, { n: 2, frame: '#f4f2ec', glass: '#3d474e', curtain: '#d8d6cf', sill: false }); kit.base = M; surr(4.45, 5.65, 4.2, 5.7); kit.box('matte', PSUR, 4.3, 5.8, 4.08, 4.2, 0, 0.1);
      kit.box('matte', '#d8d2c6', 0.05, 3.75, 3.3, 3.45, 0, 1.05); kit.box('matte', '#ece6da', 0.05, 3.75, 3.24, 3.3, 0.02, 1.02);
      { const z = 1.0; for (let x = 0.12; x < 3.7; x += 0.12) { const k = (x - 0.12) / 3.55, bow = Math.sin(k * Math.PI) * 0.12; tubeL([x, 3.45, z - 0.02], [x, 3.85, z + bow], 0.01, '#1e1e1e'); tubeL([x, 3.85, z + bow], [x, 4.45, z], 0.01, '#1e1e1e'); }
        kit.box('metal', '#1e1e1e', 0.05, 3.75, 4.43, 4.48, z - 0.03, z + 0.03); for (const x of [0.07, 3.73]) kit.box('metal', '#1e1e1e', x - 0.02, x + 0.02, 3.45, 4.48, 0, z); kit.box('metal', '#1e1e1e', 0.05, 0.09, 4.43, 4.48, 0, z); kit.box('metal', '#1e1e1e', 3.71, 3.75, 4.43, 4.48, 0, z); }
      ac(0.55, 3.46, 0.25); kit.base = M; kit.box('dark', '#4a4a48', 0.85, 0.88, 3.6, 4.0, 0.05, 0.08);
      // secondo piano: finestre con gli scuri marroni aperti
      for (const xc of [1.65, 5.05]) { win(xc, 6.85, 8.3, 1.1, { n: 2, frame: '#f4f2ec', glass: '#3a444a', sill: false }); kit.base = M; surr(xc - 0.55, xc + 0.55, 6.85, 8.3); kit.box('matte', PSUR, xc - 0.7, xc + 0.7, 6.73, 6.85, 0, 0.1); for (const s of [-1, 1]) kit.box('slats', '#6a3e2c', xc + s * 0.72 - 0.28, xc + s * 0.72 + 0.28, 6.88, 8.27, 0.05, 0.08); }
      pipeD(M, L - 0.18, H_PINK + 0.2, '#7a5a48'); kit.base = M; kit.box('matte', '#d4a898', 0, L, 0, 0.35, 0, 0.012); kit.box('matte', PSUR, 0, L, H_PINK - 0.3, H_PINK, 0, 0.08); eave(M, 0, L, H_PINK, 0.7); I0(); }],
    [[-247.1, -85.55], (M, L) => { kit.base = M; win(L - 2.0, 7.6, 8.4, 0.6, { n: 1, frame: '#f4f2ec', glass: '#3a444a', sill: false }); I0(); }],
  ]);
  { const F = frame([-247.5, -82.2], unit([-247.5, -82.2], [-254.7, -83.4])); roofOn(F, 0, 7.3, -13.3, 0, H_PINK, '#8f5a46', 0.7); }

  // =========================================================== 3. palazzo bianco coi poggioli salmone
  const WH = '#efe9dc', SAL = '#e2a68f', BOR = '#7a3a32';
  const blackGrille = (M, a, b, y1) => { kit.base = M; hole(a, b, 0.05, y1); kit.box('glass', '#22282c', a, b, 0.05, y1, -0.26, -0.24); grilleX(a + 0.02, b - 0.02, 0.06, y1 - 0.02, -0.12, '#1c1d1e', 0.24, 0.36); for (const y of [0.9, 1.8]) kit.box('metal', '#a8873c', a + 0.02, b - 0.02, y, y + 0.03, -0.1, -0.08); kit.box('matte', '#bdb7ab', a, b, 0, 0.06, -0.3, 0.03); };
  const pil = (a, b, H, c = '#f4f0e6') => kit.box('matte', c, a, b, 0, H, 0, 0.06);
  const parapet = (x0, x1, y, z0, z1, h = 1.0) => { kit.box('matte', SAL, x0, x1, y, y + h, z0, z1); kit.box('matte', '#f2eee6', x0 - 0.02, x1 + 0.02, y + h, y + h + 0.06, z0 - 0.02, z1 + 0.02); };
  mass(B.get(FO_WHITE).poly, H_WHITE, WH, [
    [[-257.8, -84.2], (M, L) => { kit.base = M; // fronte su via Roma, x da est: tre vetrine con le grate nere a rombi fra lesene bianche
      blackGrille(M, 0.3, 2.1, 2.7); blackGrille(M, 2.42, 4.22, 2.7); blackGrille(M, 4.54, 6.05, 2.7); kit.base = M; for (const [a, b] of [[0, 0.3], [2.1, 2.42], [4.22, 4.54]]) pil(a, b, 2.95); kit.box('matte', '#ece8de', 6.05, L + 0.3, 0, 3.0, 0, 0.1); kit.box('matte', '#f4f0e6', 0, L + 0.3, 2.95, 3.25, 0, 0.08);
      // primo piano: poggiolino nero col condizionatore a est, finestra con la tapparella abbassata a ovest
      win(1.15, 3.55, 5.75, 1.0, { n: 2, frame: '#f4f2ec', glass: '#3a444a', roll: 0.35, rollc: BOR, sill: false }); kit.base = M; kit.box('matte', '#e9e3d6', 0.1, 2.0, 3.4, 3.55, 0, 0.8); railing(0.12, 1.98, 3.55, 1.0, 0.78, '#1e1e1e'); kit.base = M; ac(1.55, 3.56, 0.05); kit.base = M;
      win(4.9, 4.2, 5.6, 1.0, { n: 2, frame: '#f4f2ec', glass: '#3a444a', roll: 1, rollc: BOR, sill: false }); kit.base = M; kit.box('matte', '#ece6da', 4.3, 5.5, 4.1, 4.2, 0, 0.12);
      // secondo piano: soletta e parapetto pieno salmone su tutto il fronte, che gira l'angolo
      kit.box('matte', '#ece6da', -0.05, L + 0.3, 6.3, 6.48, 0, 1.25); parapet(-0.05, L + 0.3, 6.48, 1.0, 1.25); kit.box('matte', SAL, L + 0.05, L + 0.3, 6.48, 7.48, 0, 1.0);
      for (const xc of [1.4, 4.6]) { win(xc, 6.55, 8.75, 1.0, { n: 2, frame: '#f4f2ec', glass: '#3a444a', roll: 0.45, rollc: BOR, sill: false }); kit.base = M; } ac(3.0, 8.2, 0); kit.base = M;
      kit.box('matte', '#cfc9bc', 0, L, 0, 0.06, 0, 0.012); eave(M, 0, L, H_WHITE, 0.8, '#f2efe6', '#f2efe6', '#5a4030'); I0(); }],
    [[-259.55, -93.55], (M, L) => { kit.base = M; // fianco sul cortile, x dal fronte verso sud
      blackGrille(M, 0.3, 1.8, 2.7); kit.base = M; kit.box('matte', '#ece8de', -0.3, 0.3, 0, 3.0, 0, 0.1); kit.box('matte', '#f4f0e6', -0.3, 2.0, 2.95, 3.25, 0, 0.08);
      hole(5.2, 6.45, 0, 2.4); kit.box('slats', '#7a4a34', 5.2, 6.45, 0.02, 2.4, -0.14, -0.11); kit.box('matte', '#f2eee6', 5.1, 6.55, 2.4, 2.5, 0, 0.05);
      win(8.65, 1.4, 2.0, 0.55, { n: 1, frame: '#f4f2ec', glass: '#2e363c', sill: false }); kit.base = M; for (let k = 0; k < 4; k++) kit.box('metal', '#2a2a2a', 8.42 + k * 0.15, 8.44 + k * 0.15, 1.4, 2.0, 0.04, 0.06);
      hole(11.4, 12.35, 0, 2.3); kit.box('matte', '#3a3430', 11.4, 12.35, 0, 2.3, -0.16, -0.13); kit.box('glass', '#2a3034', 11.55, 12.2, 1.3, 2.15, -0.13, -0.12); kit.box('matte', '#f2eee6', 11.3, 12.45, 2.3, 2.4, 0, 0.05);
      win(14.8, 1.2, 2.3, 0.9, { n: 2, frame: '#f4f2ec', glass: '#2e363c', roll: 0.6, rollc: BOR }); kit.base = M;
      kit.box('matte', '#d8d2c4', 2.0, L, 0, 0.3, 0, 0.015);
      // primo piano: poggiolo lungo col parapetto salmone e la ringhierina nera
      kit.box('matte', '#e9e3d6', 1.95, 11.6, 3.2, 3.38, 0, 1.15); parapet(1.95, 11.6, 3.38, 0.9, 1.15, 0.9); kit.box('matte', SAL, 11.35, 11.6, 3.38, 4.28, 0, 0.9); kit.box('matte', SAL, 1.95, 2.2, 3.38, 4.28, 0, 0.9); railing(1.95, 11.6, 4.34, 0.22, 1.03, '#1e1e1e', { step: 0.5 }); kit.base = M;
      for (const [xc, w, y0] of [[1.0, 0.9, 4.2], [3.4, 1.0, 3.4], [6.4, 1.0, 3.4], [9.4, 1.1, 4.2], [13.4, 1.1, 4.2], [16.0, 0.9, 4.2]]) { win(xc, y0, 5.65, w, { n: 2, frame: '#f4f2ec', glass: '#3a444a', roll: 0.3 + r() * 0.5, rollc: BOR, sill: y0 > 4 }); kit.base = M; }
      for (const xc of [3.4, 6.4, 9.4, 13.4, 16.0]) { win(xc, 6.9, 8.4, 1.0, { n: 2, frame: '#f4f2ec', glass: '#3a444a', roll: 0.2 + r() * 0.6, rollc: BOR }); kit.base = M; }
      ac(4.9, 8.35, 0); kit.base = M; ac(7.9, 8.35, 0); kit.base = M; ac(11.0, 5.9, 0); kit.base = M; pipeD(M, 2.2, H_WHITE + 0.2, '#6a4a3a'); pipeD(M, 11.9, H_WHITE + 0.2, '#6a4a3a');
      eave(M, 0, L, H_WHITE, 0.8, '#f2efe6', '#f2efe6', '#5a4030'); I0(); }],
  ]);
  { const F = frame([-254.7, -83.4], unit([-254.7, -83.4], [-260.9, -85.0])); roofOn(F, 0, 6.4, -19.4, 0, H_WHITE, '#8a5a46', 0.8); }

  // =========================================================== 4. casa del cortile e veranda
  const HS = '#e3d6be', TAU = '#8e8775', STC = '#d6cfc2';
  const stoneBox = (M, x0, x1, y0, y1, z0, z1) => { kit.base = M; kit.box('matte', STC, x0, x1, y0, y1, z0, z1); tp(M, (x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.004, x1 - x0, y1 - y0, tx.stone); };
  const hF = frame([-266.3, -93.6], unit([-266.3, -93.6], [-271.0, -94.4])), LH = dist([-266.3, -93.6], [-271.0, -94.4]);
  mass(B.get(FO_HOUSE).poly, H_HOUSE, HS, [
    [[-268.65, -94.0], (M, L) => { kit.base = M; // fronte, x da est: due basculanti a doghe, fascia grigio-bruna, scuri chiusi, pilastro in pietra
      plankDoor(0.48, 1.72, 2.5); plankDoor(1.92, 3.48, 2.5); kit.base = M; stoneBox(M, -0.04, 0.4, 0, 2.6, -0.3, 0.05); kit.base = M; kit.box('matte', '#ddd6c8', 1.72, 1.92, 0, 2.6, 0, 0.04);
      kit.box('matte', TAU, -0.04, 3.55, 2.6, 4.05, 0, 0.03); plankShutters(1.75, 3.45, 4.15, 5.75); kit.base = M;
      stoneBox(M, 3.55, L + 0.1, 0, H_HOUSE + 0.05, -0.3, 0.1); kit.base = M; pipeD(M, 0.1, H_HOUSE + 0.15, '#6a4a3a');
      kit.base = M; kit.box('matte', '#c8c0b0', -0.05, 3.55, 0, 0.12, 0, 0.02); eave(M, 0, L, H_HOUSE, 0.7, '#e8e0d0', '#6a4a36', '#5a4030'); I0(); }],
    [[-270.7, -96.2], (M, L) => { stoneBox(M, -0.1, 0.55, 0, H_HOUSE + 0.05, -0.3, 0.1); kit.base = M; win(0.95, 4.3, 5.4, 0.5, { n: 1, frame: '#f2f0ea', glass: '#3a4248', sill: false }); kit.base = M; I0(); }],
    [[-271.9, -98.3], (M, L) => { kit.base = M; // fondo della rientranza, sopra la veranda: portafinestra verde e finestra con gli scuri
      hole(0.35, 1.15, H_VER + 0.12, 5.1); kit.box('glass', '#2e3a36', 0.35, 1.15, H_VER + 0.12, 5.1, -0.14, -0.12); for (const x of [0.35, 0.75, 1.15]) kit.box('matte', '#3e5a4a', x - 0.04, x + 0.04, H_VER + 0.12, 5.1, -0.12, -0.07); for (const y of [H_VER + 0.12, 5.05]) kit.box('matte', '#3e5a4a', 0.35, 1.15, y, y + 0.06, -0.12, -0.07);
      plankShutters(1.55, 2.55, 3.6, 5.0); kit.base = M; eave(M, 0, L, H_HOUSE, 0.7, '#e8e0d0', '#6a4a36', '#5a4030'); I0(); }],
    [[-273.45, -102.1], (M, L) => { kit.base = M; plankShutters(2.2, 3.1, 3.8, 5.1); kit.base = M; win(2.65, 1.2, 2.0, 0.6, { n: 1, frame: '#f2f0ea', glass: '#2e363c', sill: false }); kit.base = M; for (let k = 0; k < 4; k++) kit.box('metal', '#2a2a2a', 2.4 + k * 0.16, 2.42 + k * 0.16, 1.2, 2.0, 0.04, 0.06); pipeD(M, 0.2, H_HOUSE + 0.15, '#6a4a3a'); eave(M, 0, L, H_HOUSE, 0.7, '#e8e0d0', '#6a4a36', '#5a4030'); I0(); }],
    [[-265.3, -98.85], (M, L) => { kit.base = M; plankShutters(3.0, 3.9, 4.2, 5.4); kit.base = M; plankShutters(7.0, 7.9, 4.2, 5.4); kit.base = M; win(5.2, 1.2, 2.1, 0.7, { n: 1, frame: '#f2f0ea', glass: '#2e363c' }); kit.base = M; stoneBox(M, L - 0.35, L + 0.04, 0, 2.6, -0.3, 0.05); kit.base = M; eave(M, 0, L, H_HOUSE, 0.7, '#e8e0d0', '#6a4a36', '#5a4030'); I0(); }],
  ]);
  roofOn(hF, 0, LH, -10.7, 0, H_HOUSE, '#7c5a48', 0.7, 0.32); roofOn(hF, LH - 0.2, LH + 3.1, -11.6, -4.2, H_HOUSE, '#7c5a48', 0.7, 0.32);
  { const C = hF.D(1.0, -3.5); kit.base = VERT; I0(); const g = new THREE.BoxGeometry(0.45, 1.4, 0.45); g.translate(C[0], H_HOUSE + 0.9, -C[1]); kit.add('plaster', g, '#d8ccb6'); const h = new THREE.BoxGeometry(0.6, 0.12, 0.6); h.translate(C[0], H_HOUSE + 1.66, -C[1]); kit.add('matte', h, '#8a7a6a'); I0(); } // comignolo
  // veranda vetrata con la tenda; sopra la terrazza con la ringhiera bianca e le fioriere
  mass(B.get(FO_VER).poly, H_VER, HS, [
    [[-272.3, -96.05], (M, L) => { kit.base = M; hole(0.22, L - 0.12, 0.2, 2.4); kit.box('glass', '#4a5458', 0.22, L - 0.12, 0.2, 2.4, -0.16, -0.14); tp(M, (L + 0.1) / 2, 1.3, -0.135, L - 0.4, 2.1, tx.curtain); for (const x of [0.22, (L + 0.1) / 2, L - 0.12]) kit.box('matte', '#f2f0ea', x - 0.04, x + 0.04, 0.2, 2.4, -0.14, -0.08); for (const y of [0.2, 2.0, 2.36]) kit.box('matte', '#f2f0ea', 0.22, L - 0.12, y, y + 0.05, -0.14, -0.08);
      kit.box('matte', '#d2cabb', 0, L, 0, 0.2, 0, 0.03); kit.box('matte', '#f0ece2', -0.08, L + 0.08, H_VER, H_VER + 0.14, -0.02, 0.1); railing(0.05, L - 0.05, H_VER + 0.14, 0.98, -0.05, '#f2f2ee', { step: 0.95 }); kit.base = M; for (const y of [0.35, 0.6]) kit.box('metal', '#f2f2ee', 0.05, L - 0.05, H_VER + 0.14 + y, H_VER + 0.17 + y, -0.07, -0.03);
      for (const x of [0.6, 1.8]) { kit.box('matte', '#8a5a3c', x - 0.35, x + 0.35, H_VER + 0.14, H_VER + 0.42, -0.4, -0.12); for (let k = 0; k < 7; k++) { const g = new THREE.IcosahedronGeometry(0.12 + r() * 0.06, 0); g.translate(x - 0.3 + k * 0.1, H_VER + 0.5 + r() * 0.1, -0.26); kit.add('leaf', g, ['#5a7a3a', '#6a8a44', '#4a6a30'][k % 3]); } } I0(); }],
    [[-273.6, -97.45], (M, L) => { kit.base = M; kit.box('matte', '#f0ece2', -0.08, L, H_VER, H_VER + 0.14, -0.02, 0.1); railing(0.05, L - 0.1, H_VER + 0.14, 0.98, -0.05, '#f2f2ee', { step: 0.95 }); kit.base = M; for (const y of [0.35, 0.6]) kit.box('metal', '#f2f2ee', 0.05, L - 0.1, H_VER + 0.14 + y, H_VER + 0.17 + y, -0.07, -0.03); I0(); }],
    [[-270.6, -96.9], () => ({ skip: true })],
  ]);
  { kit.base = VERT; I0(); pavePoly([[-270.8, -95.8], [-273.8, -96.3], [-273.45, -98.4], [-270.45, -97.9]], H_VER + 0.15, '#c9bfb0', 'pavers', 0.5); }

  // =========================================================== 5. cortile: ghiaia, platea davanti alla casa, camminamento, rete, fondo
  pavePoly([[-273.9, -90.3], [-262.6, -87.2], [-260.05, -103.3], [-264.3, -104.05], [-266.3, -93.6], [-271.0, -94.4], [-270.8, -95.8], [-273.8, -96.3], [-274.0, -98.8]], 0.085, '#bdb3a2', 'pebble', 1.2);
  { const P = [hF.D(-0.35, 0), hF.D(-0.35, 1.35), hF.D(LH + 0.2, 1.35), hF.D(LH + 0.2, -0.75), hF.D(LH + 3.4, -0.75), hF.D(LH + 3.4, -2.1), hF.D(LH, -2.1), hF.D(LH, 0)]; pavePoly(P, 0.11, '#c3bdb2', 'matte'); kit.base = hF.M(); kit.box('matte', '#b6b0a4', -0.35, LH + 0.2, 0, 0.11, 1.3, 1.36); I0(); }
  pavePoly([[-260.9, -85.0], [-262.45, -85.4], [-260.05, -103.3], [-257.5, -102.95], [-258.2, -102.1], [-260.6, -87.0]], 0.09, '#b9b4aa', 'pavers', 0.8);
  { // rete verde plastificata su cordolo, dal palo con la scatola grigia fino al muro in fondo
    const A = [-262.55, -86.9], Z = [-260.12, -103.15], u = unit(A, Z), Lf = dist(A, Z), F = frame(A, u), M = F.M(); kit.base = M;
    kit.box('matte', '#aaa59a', 0, Lf, 0, 0.12, -0.07, 0.07); for (let x = 0; x <= Lf + 0.01; x += Lf / Math.round(Lf / 2.2)) tubeL([x, 0.1, 0], [x, 1.25, 0], 0.022, '#3c6a44');
    tubeL([0, 1.2, 0], [Lf, 1.2, 0], 0.012, '#3c6a44'); tubeL([0, 0.2, 0], [Lf, 0.2, 0], 0.008, '#3c6a44');
    { const g = new THREE.PlaneGeometry(Lf, 1.05), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Lf / 0.07, uv.getY(i) * 1.05 / 0.07); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.wire, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 })); m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(Lf / 2, 0.68, 0)); m.castShadow = true; scene.add(m); }
    kit.base = M; kit.box('metal', '#9a5a32', -0.04, 0.04, 0, 1.3, -0.04, 0.04); kit.box('matte', '#9ea2a2', -0.2, 0.2, 1.3, 1.72, -0.1, 0.1); kit.box('matte', '#7a7e7e', -0.2, 0.2, 1.72, 1.75, -0.11, 0.11); I0(); lineCol(A, Z, 0.08, 1.3);
  }
  { // in fondo: il cespuglio contro il muro vecchio, i bidoni, i vasi
    addTree('bush', -262.6, 102.1, 2.4, { w: 1.5, tint: leafTint('#3f5e2e', 0.5) }); addTree('bush', -263.6, 102.6, 1.6, { w: 1.0, tint: leafTint('#4a6a34', 0.5) });
    const bin = (x, y, c, h = 0.95, w = 0.5) => { kit.base = new THREE.Matrix4().makeRotationY(0.15 + r() * 0.3).setPosition(x, 0, -y); kit.box('matte', c, -w / 2, w / 2, 0.05, h, -w / 2, w / 2); kit.box('matte', c, -w / 2 - 0.03, w / 2 + 0.03, h, h + 0.06, -w / 2 - 0.05, w / 2 + 0.03); kit.box('dark', '#2a2a2a', -0.2, 0.2, 0.0, 0.12, -w / 2, w / 2); I0(); };
    bin(-264.6, -103.4, '#d6b62a'); bin(-265.3, -103.55, '#3c7a3e', 0.8, 0.42); bin(-265.95, -103.6, '#6a4a32', 0.6, 0.36); bin(-263.9, -103.25, '#b8bab6', 0.5, 0.3);
    for (const [x, y, s] of [[-261.0, -102.8, 0.2], [-261.5, -102.95, 0.16], [-260.6, -102.6, 0.14], [-266.9, -103.7, 0.18]]) { const g = new THREE.CylinderGeometry(s, s * 0.72, s * 1.5, 12); g.translate(x, 0.09 + s * 0.75, -y); kit.add('matte', g, '#b0603a'); const f = new THREE.IcosahedronGeometry(s * 1.05, 1); f.translate(x, 0.09 + s * 1.9, -y); kit.add('leaf', f, '#5a7a3a'); }
    // la cycas nel vaso di cotto davanti alla veranda
    const C = hF.D(LH + 0.45, -0.25); { const g = new THREE.CylinderGeometry(0.24, 0.17, 0.36, 14); g.translate(C[0], 0.29, -C[1]); kit.add('matte', g, '#b4643c'); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + r() * 0.3, l = 0.5 + r() * 0.25, g = new THREE.ConeGeometry(0.06, l, 4); g.scale(1, 1, 0.25); g.translate(0, l / 2, 0); g.rotateZ(-(0.7 + r() * 0.5)); g.rotateY(a); g.translate(C[0], 0.5, -C[1]); kit.add('leaf', g, k % 2 ? '#3f5e2c' : '#4f6e34'); }
    I0();
  }
  I0();
}

// Attrezzi comuni ai palazzi rilevati di via Roma (fornaci.js, romanord.js): corpo arretrato con una fascia per lato, gronde, pluviali, tetti.
export function massKit(kit, fk) {
  const { I0, VERT, clearHoles, band } = fk;
  const tubeL = (a, b, rr, c, mat = 'metal') => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Lt = v.length(), g = new THREE.CylinderGeometry(rr, rr, Lt, 5); g.translate(0, Lt / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(...a); kit.add(mat, g, c); };
  const pavePoly = (pts, y, color, mat = 'pavers', tile = 1.6) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getY(i) / tile); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I0(); kit.add(mat, g, color); };
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // ---- corpo generico: pianta (dati) → corpo arretrato di 0,3 e una fascia per lato; i lati con un rilievo hanno la loro funzione
  const ccw = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? P : [...P].reverse(); };
  const inset = (P, d) => P.map((p, i) => { const n = P.length, a = P[(i - 1 + n) % n], b = P[(i + 1) % n], u1 = unit(a, p), u2 = unit(p, b), A = [p[0] - u1[1] * d, p[1] + u1[0] * d], C = [p[0] - u2[1] * d, p[1] + u2[0] * d], den = u1[0] * u2[1] - u1[1] * u2[0]; if (Math.abs(den) < 1e-6) return A; const t = ((C[0] - A[0]) * u2[1] - (C[1] - A[1]) * u2[0]) / den; return [A[0] + u1[0] * t, A[1] + u1[1] * t]; });
  const mass = (P0, H, color, faces = [], { y0 = 0 } = {}) => {
    const P = ccw(P0), n = P.length; notches = [];
    for (let i = 0; i < n; i++) {
      const A = P[i], Bq = P[(i + 1) % n], C = P[(i + 2) % n], L = dist(A, Bq); if (L < 0.05) continue;
      const u = unit(A, Bq), v = unit(Bq, C), convex = u[0] * v[1] - u[1] * v[0] > 0, ext = convex ? 0.3 : 0, F = frame(A, u), M = F.M(), mid = [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2];
      const f = faces.find(([p]) => dist(p, mid) < 1.0); kit.base = M; clearHoles(); let o = {}; curFace = { i, A, u };
      if (f) o = f[1](M, L, F) || {}; if (o.skip) { I0(); continue; }
      band(M, 0, L + ext, (o.y0 ?? y0) - (y0 === 0 && o.y0 === undefined ? 0.1 : 0), H, o.color ?? color); I0();
    }
    curFace = null; const IP = inset(P, 0.3);
    if (!notches.length) { kit.base = VERT; kit.prism('plaster', color, IP, y0, H); I0(); return; }
    // corpo scavato: sotto la rientranza più alta la pianta arretrata prende le tacche degli androni, sopra resta piena
    const top = Math.min(H, Math.max(...notches.map((t) => t.y1))), lo = [];
    for (let i = 0; i < n; i++) { lo.push(IP[i]); const ts = notches.filter((t) => t.i === i).sort((p, q) => p.x0 - q.x0);
      for (const t of ts) { const at = (x, z) => [t.A[0] + t.u[0] * x + t.u[1] * z, t.A[1] + t.u[1] * x - t.u[0] * z]; lo.push(at(t.x0, -0.3), at(t.x0, -t.D), at(t.x1, -t.D), at(t.x1, -0.3)); } }
    kit.base = VERT; kit.prism('plaster', color, lo, y0, top); if (top < H) kit.prism('plaster', color, IP, top, H); I0();
  };
  // tacca nel corpo (riferimento della facciata corrente): x0..x1 lungo la facciata, profonda D dal filo, alta fino a y1
  let notches = [], curFace = null;
  const notch = (x0, x1, D, y1) => { if (curFace && D > 0.3) notches.push({ ...curFace, x0, x1, D, y1 }); };
  // gronda: soffitto chiaro, frontalino e canale lungo un lato (in un riferimento di facciata)
  const eave = (M, x0, x1, H, e, soffit = '#f2efe6', fascia = '#f2efe6', gut = '#4a3a30') => { kit.base = M; kit.box('matte', soffit, x0 - e, x1 + e, H, H + 0.06, 0, e); kit.box('matte', fascia, x0 - e, x1 + e, H + 0.02, H + 0.24, e - 0.05, e); tubeL([x0 - e, H + 0.2, e + 0.07], [x1 + e, H + 0.2, e + 0.07], 0.07, gut); };
  const pipeD = (M, x, y1, c = '#5a4a40') => { kit.base = M; tubeL([x, 0.05, 0.09], [x, y1, 0.09], 0.045, c); kit.box('metal', c, x - 0.07, x + 0.07, y1 - 0.06, y1, 0.0, 0.16); };
  const roofOn = (F, x0, x1, z0, z1, H, color, e = 0.75, p = 0.3) => { const L = x1 - x0, W = z1 - z0; hipRoof(kit, 'roof', color, { M: F.M((x0 + x1) / 2, (z0 + z1) / 2), L, W }, H + 0.08 + e * p, { eave: e, pitch: p }); I0(); };
  return { tubeL, pavePoly, dist, mass, eave, pipeD, roofOn, notch };
}
