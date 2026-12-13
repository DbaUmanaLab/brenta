// Stradina delle scuole (ramo est di Piazza Umberto I, dalla piazza del mercato al cancello della scuola primaria).
// Foto dell'utente (dicembre 2026), rilievo sulla pianta OSM.
// - palazzina gialla col bar: portico ad archi ribassati su pilastri di mattoni, terrazza sopra con le fioriere e il pergolato,
//   corpo a due piani col timpano verso la piazza, tapparelle verdi, inferriate verdi; marciapiede rialzato col muretto di pietra
// - casa beige: due piani, tapparelle di legno rossicce, ringhiera nera con la siepe di pitosforo, cancelletto grigio traforato
// - casa bianca con la loggia a due piani verso sud, pilastro d'angolo, parapetto pieno, rete zincata arrugginita sulla stradina
// - palazzina della cartoleria (lato ovest): tre piani, balconi lunghi a sbalzo con ringhiere bianche, lesena di mattoni,
//   negozi con le tende a strisce, tetto a padiglione con la gronda larga; piazzale lastricato davanti
// - stradina in asfalto con la riga gialla del percorso pedonale, piazzale davanti al cancello della scuola
// Nessun nome reale: insegne e cartelli hanno scritte generiche.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DETAILED, SPEC_H, hipRoof, mulberry } from './landmarks.js';
import { hedgeBox } from './hedges.js';
import { addRaised } from './underpass.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const BAR = 367675309, BEIGE = 367673721, LOGGIA = 367671388, CARTO = 367675850;
for (const id of [BAR, BEIGE, LOGGIA, CARTO]) DETAILED.add(id);
SPEC_H.set(BAR, 9.2); SPEC_H.set(BEIGE, 8.6); SPEC_H.set(LOGGIA, 7.6); SPEC_H.set(CARTO, 11.4);

// asse della stradina (come in viachiesa.js, 'umbertoEst'): s 15 in (-156.1,-36.6), s 89.5 in (-166.8,37.1); off > 0 = est
const LA = [-156.1, -36.6], LT = [-0.1436, 0.9896], LE = [0.9896, 0.1436];
export const LP = (s, off = 0) => [LA[0] + (s - 15) * LT[0] + off * LE[0], LA[1] + (s - 15) * LT[1] + off * LE[1]];
// cancello della scuola (pilastri ovest ed est) e recinto della casa bianca
export const GATE_W = [-176.4, 43.7], GATE_E = [-164.3, 45.7];

// terna di un edificio: origine O, x lungo U, z verso N (a destra di U, cioè fuori); dati: x est, y nord
function frame(O, U) {
  const N = [U[1], -U[0]], TH = Math.atan2(U[1], U[0]);
  const D = (x, z) => [O[0] + x * U[0] + z * N[0], O[1] + x * U[1] + z * N[1]];
  const M = (x = 0, z = 0, rot = 0) => new THREE.Matrix4().makeRotationY(TH).setPosition(O[0], 0, -O[1])
    .multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(rot));
  const toF = (x, y) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * N[0] + (y - O[1]) * N[1]];
  const W = (pts) => pts.map(([x, z]) => { const d = D(x, z); return [d[0], -d[1]]; });
  return { D, M, toF, W };
}
const inPoly = (x, y, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
// rotazioni delle facce in una terna: sud (+z) 0, ovest (-x) -π/2, nord (-z) π, est (+x) π/2
const S_ = 0, W_ = -Math.PI / 2, N_ = Math.PI, E_ = Math.PI / 2;

// ---------------------------------------------------------------- texture
function textures(canvasTex) {
  const r = mulberry(5309);
  const chain = canvasTex(64, 64, (g, w, h) => { // rete a maglie romboidali (alpha)
    g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke();
  }, true);
  const sun = canvasTex(128, 160, (g, w, h) => { // anta grigia traforata a raggiera
    g.fillStyle = '#56595c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c2e30';
    for (let a = 0; a < 40; a++) { const t = (a / 40) * Math.PI * 2; for (let k = 1; k < 9; k++) { const R = 6 + k * 7.5; g.beginPath(); g.arc(w / 2 + Math.cos(t) * R, h * 0.42 + Math.sin(t) * R, 1.1 + k * 0.12, 0, 7); g.fill(); } }
    g.strokeStyle = '#6a6d70'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
  });
  const books = canvasTex(256, 512, (g, w, h) => { // vetrina coi libri e i quaderni
    g.fillStyle = '#e9e2d0'; g.fillRect(0, 0, w, h);
    for (let y = 30; y < h; y += 92) { g.fillStyle = '#b9b2a2'; g.fillRect(0, y + 74, w, 6); for (let x = 6; x < w - 30; x += 40) { g.fillStyle = `hsl(${r() * 360},${45 + r() * 30}%,${40 + r() * 25}%)`; g.fillRect(x, y + 10, 34, 64); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 5, y + 18, 24, 8); } }
  });
  const xmas = canvasTex(512, 384, (g, w, h) => { // vetrina grande: scaffali, pacchi, peluche, lucine
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#5a4636'); bg.addColorStop(1, '#2e241c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8c88a'; g.fillRect(40, 120, 300, 120);
    for (let i = 0; i < 14; i++) { g.fillStyle = ['#c63a32', '#3a7a4a', '#e0c050', '#4a6ab0', '#e8e0d0'][i % 5]; const x = 30 + r() * 440, y = 250 + r() * 110, s = 24 + r() * 40; g.fillRect(x, y, s, s * 0.8); }
    g.fillStyle = '#9a6a3c'; g.beginPath(); g.arc(130, 300, 46, 0, 7); g.fill(); g.beginPath(); g.arc(130, 238, 32, 0, 7); g.fill();
    g.fillStyle = '#2f5a2a'; g.beginPath(); g.moveTo(400, 60); g.lineTo(470, 330); g.lineTo(330, 330); g.fill();
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,${200 + r() * 55},${120 + r() * 80},.9)`; g.beginPath(); g.arc(r() * w, r() * h * 0.6, 2.4, 0, 7); g.fill(); }
  });
  const shelf = canvasTex(256, 320, (g, w, h) => { // vetrina a destra: scaffale bianco con libri illustrati
    g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f2ec';
    for (let y = 40; y < h; y += 70) { g.fillRect(10, y + 52, w - 20, 8); for (let x = 16; x < w - 40; x += 46) { g.fillStyle = `hsl(${r() * 360},50%,${45 + r() * 20}%)`; g.fillRect(x, y, 38, 52); g.fillStyle = '#f4f2ec'; } }
    for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(80,80,80,.18)'; g.fillRect(0, y, w, 1); }
  });
  const vsign = canvasTex(128, 512, (g, w, h) => { // insegna verticale della cartoleria con le matite
    g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h);
    for (const [y0, dir] of [[0, 1], [h, -1]]) for (let k = 0; k < 4; k++) { g.fillStyle = ['#e0a030', '#d8582c', '#e8c04a', '#c84a3a'][k]; g.beginPath(); g.moveTo(k * 32, y0); g.lineTo(k * 32 + 32, y0); g.lineTo(k * 32 + 32, y0 + dir * 50); g.lineTo(k * 32 + 16, y0 + dir * 80); g.lineTo(k * 32, y0 + dir * 50); g.fill(); }
    g.textAlign = 'center'; const L = [['CARTOLERIA', '#c0302a'], ['LIBRERIA', '#c0302a'], ['UFFICIO', '#2a5aa0'], ['SCUOLA', '#2a5aa0'], ['REGALO', '#c0302a'], ['FOTOCOPIE', '#2a8a4a'], ['RILEGATURE', '#2a8a4a'], ['TIMBRI', '#2a5aa0'], ['BIGLIETTI', '#c0302a']];
    L.forEach(([t, c], i) => { g.fillStyle = c; g.font = 'bold 19px Arial'; g.fillText(t, w / 2, 110 + i * 34, w - 10); });
  });
  const board = canvasTex(256, 160, (g, w, h) => { // cartello bianco della libreria
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e1a430'; g.fillRect(118, 36, 46, 70); g.fillStyle = '#fbfaf6'; g.fillRect(128, 46, 26, 50);
    g.fillStyle = '#2a2a2a'; g.font = 'italic 34px Georgia'; g.textAlign = 'left'; g.fillText('Libri', 20, 80); g.fillText('& giochi', 150, 120);
    g.font = '13px Arial'; g.fillText('per ragazzi', 160, 142);
  });
  const paper = canvasTex(128, 192, (g, w, h) => { // avviso sulla porta: giornali e riviste
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 15px Arial';
    ['VENDITA', 'QUOTIDIANI', 'E RIVISTE'].forEach((t, i) => g.fillText(t, w / 2, 40 + i * 20));
    g.fillStyle = '#c0392b'; g.fillRect(14, 110, w - 28, 8); g.fillStyle = '#888'; for (let y = 126; y < 180; y += 9) g.fillRect(14, y, w - 28 - r() * 30, 4);
  });
  const cafe = canvasTex(512, 96, (g, w, h) => { // insegna del bar sotto il portico
    g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3330'; g.textAlign = 'center';
    g.font = 'italic bold 56px Georgia'; g.fillText('Caffè', w / 2 - 60, 66); g.font = '24px Georgia'; g.fillText('bar · aperitivi', w / 2 + 130, 64);
  });
  return { chain, sun, books, xmas, shelf, vsign, board, paper, cafe };
}

// ---------------------------------------------------------------- costruzione
export function buildStradina({ kit, ctx, scene, world, col, texPlane, canvasTex, segArch }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const tx = textures(canvasTex), r = mulberry(5310);
  const I0 = () => { kit.base = new THREE.Matrix4(); };
  const chainGeo = []; // rete zincata: un'unica mesh con la texture a maglie

  // segmento A→B in dati: terna con x lungo il segmento, z a destra; fn(len)
  const segM = (A, B) => new THREE.Matrix4().makeRotationY(Math.atan2(B[1] - A[1], B[0] - A[0])).setPosition(A[0], 0, -A[1]);
  const seg = (A, B, fn) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); kit.base = segM(A, B); fn(L, kit.base); I0(); };
  const lineCol = (A, B, t, h) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = ((B[1] - A[1]) / L) * t, ny = (-(B[0] - A[0]) / L) * t;
    col.addPolygon([[A[0] + nx, -(A[1] + ny)], [B[0] + nx, -(B[1] + ny)], [B[0] - nx, -(B[1] - ny)], [A[0] - nx, -(A[1] - ny)]], h); };
  const chainPanel = (M, x0, x1, y0, y1) => { // rettangolo di rete nella terna M (piano z = 0)
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 0.12, uv.getY(i) * (y1 - y0) / 0.12);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); g.applyMatrix4(M); chainGeo.push(g);
  };

  // ---------------------------------------- serramenti comuni (terna della facciata: x lungo il muro, z fuori, muro in z = 0)
  const win = (xc, y0, y1, w, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2, fc = o.frame ?? '#eeece6', t = o.t ?? 0.07;
    kit.box('glass', o.glass ?? '#5f707a', a, b, y0, y1, 0, 0.02);
    for (const x of [a, b]) kit.box('matte', fc, x - t / 2, x + t / 2, y0, y1, 0, 0.06);
    kit.box('matte', fc, a, b, y1 - t, y1, 0, 0.06); kit.box('matte', fc, a, b, y0, y0 + t, 0, 0.06);
    for (let k = 1; k < (o.n ?? 2); k++) { const x = a + (w * k) / (o.n ?? 2); kit.box('matte', fc, x - 0.03, x + 0.03, y0, y1, 0, 0.05); }
    if (o.sh) kit.box('slats', o.shc ?? '#3f8a6c', a + 0.02, b - 0.02, y1 - (y1 - y0) * o.sh, y1 - 0.02, 0.025, 0.045);
    if (o.box !== false && o.sh != null) kit.box('matte', o.boxc ?? '#e9e5da', a - 0.06, b + 0.06, y1, y1 + 0.22, 0, 0.07); // cassonetto
    if (o.grill) { for (let x = a + 0.11; x < b - 0.05; x += 0.13) kit.box('metal', o.grill, x - 0.012, x + 0.012, y0 + 0.02, y1 - 0.02, 0.08, 0.1); for (const y of [y0 + 0.12, (y0 + y1) / 2, y1 - 0.12]) kit.box('metal', o.grill, a + 0.03, b - 0.03, y - 0.015, y + 0.015, 0.07, 0.11); }
    if (o.pers) for (const [p, q] of [[a - w / 2, a], [b, b + w / 2]]) kit.box('slats', o.pers, p, q, y0, y1, 0.02, 0.07); // persiane aperte sul muro
    if (o.blind) kit.box('slats', o.blind, a + 0.03, b - 0.03, y0 + 0.03, y1 - 0.03, 0.03, 0.05);
    if (y0 > 0.4 && o.sill !== false) kit.box('matte', o.sillc ?? '#e7e3d8', a - 0.06, b + 0.06, y0 - 0.06, y0, 0, 0.13);
  };
  const door = (xc, w, h, c, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2;
    kit.box('matte', o.frame ?? '#e9e6de', a - 0.08, b + 0.08, 0, h + 0.08, 0, 0.05);
    kit.box('matte', c, a, b, 0.02, h, 0, 0.07);
    if (o.panels) for (const x of o.leaves === 1 ? [a + 0.1] : [a + 0.08, (a + b) / 2 + 0.04]) for (const y of [0.25, 1.25]) kit.box('matte', o.panels, x, x + (o.leaves === 1 ? w - 0.2 : w / 2 - 0.12), y, y + 0.85, 0.07, 0.09);
    kit.box('matte', '#c9c4b8', a - 0.12, b + 0.12, 0, 0.03, 0, 0.3); // soglia
  };
  const pipe = (x, y1, c = '#8e8a82', z = 0.1) => { const g = new THREE.CylinderGeometry(0.045, 0.045, y1, 8); g.translate(x, y1 / 2, z); kit.add('metal', g, c); };
  const blob = (x, y, z, R, c, sy = 0.8) => { const g = new THREE.IcosahedronGeometry(R, 1); g.scale(1, sy, 1); g.translate(x, y, z); kit.add('leaf', g, c); };
  const cyl = (mat, c, x, z, r0, r1, y0, y1, n = 10) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n); g.translate(x, (y0 + y1) / 2, z); kit.add(mat, g, c); };
  const ac = (x, y, z = 0, grill = false) => { kit.box('matte', '#e3e3de', x - 0.42, x + 0.42, y, y + 0.58, z, z + 0.3); const g = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(x + 0.08, y + 0.29, z + 0.31); kit.add('dark', g, '#55585a');
    if (grill) for (let k = 0; k < 7; k++) kit.box('metal', '#8a8e90', x - 0.5 + k * 0.165, x - 0.48 + k * 0.165, y - 0.06, y + 0.66, z + 0.33, z + 0.36); };

  // ======================================================== asfalto della stradina e del piazzale davanti alla scuola
  const PB = frame([-154.5, -7.5], [0.9845, 0.1756]); // palazzina gialla (serve per il bordo del marciapiede rialzato)
  {
    const pts = [LP(44, -2.8), LP(78, -2.8), [-170.5, 34.4], GATE_W, GATE_E, LP(74.6, 2.7), LP(59.8, 2.7), PB.D(-2.35, -13.1), PB.D(-2.35, 0.3)];
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.1, 0);
    I0(); kit.add('rdTar', g, '#525252');
    // riga gialla del percorso pedonale (curva verso la piazza), linea bianca in fondo
    const Y = [[44.6, -0.9], [45.6, 0.2], [46.6, 0.95], [47.8, 1.3], [80.5, 1.4]].map(([s, o]) => LP(s, o));
    for (let i = 1; i < Y.length; i++) seg(Y[i - 1], Y[i], (L) => kit.box('matte', '#dcb33c', -0.03, L + 0.03, 0.1, 0.118, -0.06, 0.06));
    seg(LP(81, -2.7), LP(81, 1.3), (L) => kit.box('matte', '#ecebe4', 0, L, 0.1, 0.118, -0.06, 0.06));
    { const p = LP(86, -1.6); I0(); kit.box('matte', '#b8342e', p[0] - 0.25, p[0] + 0.25, 0.1, 0.118, -p[1] - 0.12, -p[1] + 0.12); } // segno rosso di vernice
    for (const s of [52, 70]) { const p = LP(s, -1.9); I0(); cyl('dark', '#2a2a2a', p[0], -p[1], 0.32, 0.32, 0.1, 0.112, 16); } // tombini (disco orizzontale)
  }

  // ======================================================== palazzina gialla col bar (terna PB: x est lungo il portico, z verso la piazza)
  if (B.get(BAR)) {
    const P = PB, WALL = '#e8c37e', WALL2 = '#dfba76', BAND = '#f0ebdf', BRICK = '#b5603e', CONC = '#a39d91', GREEN = '#3e8c70', GRILL = '#3f7562', WOOD = '#5a4130';
    const I = () => { kit.base = P.M(); };
    // corpo principale, due piani più il timpano
    I(); kit.box('plaster', WALL, 0, 9.8, 0, 6.6, -13.1, -3.6);
    kit.box('matte', '#d49b78', -0.02, 9.82, 0, 0.3, -13.12, -3.58); // zoccolo rosato
    kit.box('matte', BAND, -0.05, 9.85, 3.22, 3.4, -13.15, -3.55);   // fascia bianca del primo piano
    // corpo basso a est
    kit.box('plaster', WALL2, 9.8, 12.7, 0, 6.0, -13.0, -0.5); kit.box('matte', '#c9c0ad', 9.7, 12.8, 6.0, 6.35, -13.1, -0.4); kit.box('matte', '#8f8576', 9.9, 12.6, 6.0, 6.12, -12.9, -0.6);
    kit.box('plaster', WALL2, 10.9, 11.5, 6.0, 7.4, -7, -6.4); kit.box('matte', '#8a7f72', 10.8, 11.6, 7.4, 7.55, -7.1, -6.3); // comignolo
    hipRoof(kit, 'roof', '#9a5a45', { M: P.M(4.9, -8.35, Math.PI / 2), L: 9.5, W: 9.8 }, 6.6, { eave: 0.55, pitch: 0.5, gable: true, gableMat: 'plaster', gableColor: WALL }); I();
    kit.box('plaster', WALL, 1.6, 2.2, 6.6, 8.9, -4.9, -4.3); kit.box('matte', '#8a7f72', 1.5, 2.3, 8.9, 9.05, -5.0, -4.2); // comignolo sul timpano
    // --- fronte ovest sulla stradina (x da nord a sud)
    kit.base = P.M(0, -13.1, W_);
    door(0.95, 1.0, 2.3, '#6b5a48', { frame: '#efece4' });
    { const g = new THREE.BoxGeometry(1.5, 0.03, 0.9); g.rotateX(0.38); g.translate(0.95, 2.62, 0.42); kit.add('matte', g, '#eeeadf'); kit.box('matte', '#eeeadf', 0.2, 1.7, 2.3, 2.46, 0.82, 0.85); } // tendina sulla porta
    win(2.7, 0.95, 2.2, 1.0, { sh: 0.75, shc: GREEN });
    win(4.7, 0.95, 2.25, 1.15, { grill: GRILL, sh: 0.15, shc: GREEN }); win(6.9, 0.95, 2.25, 1.15, { grill: GRILL, sh: 0.1, shc: GREEN });
    ac(8.55, 2.1, 0, true);
    win(1.55, 4.0, 5.6, 0.55, { sh: 0.8, shc: GREEN, n: 1 }); win(2.3, 4.0, 5.6, 0.55, { sh: 0.55, shc: GREEN, n: 1 });
    win(3.9, 3.95, 5.6, 0.85); win(5.05, 3.95, 5.6, 0.85);
    win(7.45, 3.85, 5.75, 2.4, { blind: '#ecebe6', n: 3 });
    pipe(0.12, 6.4);
    // fianco del portico: arco ribassato verso la stradina, parapetto di mattoni sulla terrazza
    kit.box('oldbrick', BRICK, 12.6, 13.1, 0, 3.4, -0.5, 0);
    segArch(kit, 'plaster', CONC, 9.5, 12.6, 2.15, 0.6, 3.45, -0.5, 0);
    kit.box('oldbrick', BRICK, 9.5, 13.1, 3.45, 4.45, -0.25, 0.02); kit.box('matte', '#b9b3a6', 9.45, 13.15, 4.45, 4.53, -0.3, 0.06);
    // --- portico verso la piazza
    I();
    for (const x of [0, 4.65, 9.3]) kit.box('oldbrick', BRICK, x, x + 0.5, 0, 3.4, -0.5, 0);
    segArch(kit, 'plaster', CONC, 0.5, 4.65, 2.15, 0.62, 3.45, -0.5, 0); segArch(kit, 'plaster', CONC, 5.15, 9.3, 2.15, 0.62, 3.45, -0.5, 0);
    kit.box('plaster', '#cfc9bc', 0, 9.8, 3.25, 3.45, -3.6, -0.5); // soffitto
    kit.box('matte', '#9c968c', 0, 9.8, 0, 0.12, -3.6, 0);       // pavimento del portico
    kit.box('plaster', CONC, -0.04, 9.84, 3.45, 4.1, -0.15, 0.08); // parapetto in cemento grezzo
    // fondo del portico: vetrina del bar con la serranda a metà e l'insegna, finestra con l'inferriata, porta
    kit.base = P.M(0, -3.6, S_);
    kit.box('glass', '#3e4a50', 0.9, 4.1, 0.12, 2.1, 0, 0.03);
    for (const x of [0.9, 2.5, 4.1]) kit.box('metal', '#6d7173', x - 0.04, x + 0.04, 0.12, 2.1, 0, 0.07);
    kit.box('slats', '#8f9496', 0.92, 4.08, 1.1, 2.08, 0.04, 0.07); kit.box('metal', '#7d8284', 0.85, 4.15, 2.1, 2.22, 0, 0.1);
    texPlane(scene, { M: P.M(0, -3.6, S_) }, 2.5, 2.45, 0.11, 2.6, 0.44, tx.cafe, {});
    win(6.6, 0.9, 2.3, 1.6, { grill: '#3a3d3e', n: 2 });
    door(8.6, 0.9, 2.4, '#5c4130', { panels: '#4c3626', leaves: 1 });
    // piano primo sulla terrazza: portefinestre e finestra con le tapparelle verdi
    win(2.1, 3.62, 5.9, 1.0, { sh: 0.45, shc: GREEN }); win(6.0, 4.35, 5.8, 1.2, { sh: 0.6, shc: GREEN }); win(8.4, 3.62, 5.9, 0.9, { sh: 0.9, shc: GREEN });
    // terrazza: fioriere con gli arbusti ricadenti, pergolato di legno, condizionatore, grigliato
    I();
    kit.box('plaster', '#bdb6a8', 0.3, 9.5, 3.45, 4.25, -0.75, -0.15);
    for (let x = 0.5; x < 9.4; x += 0.55 + r() * 0.35) { const c = ['#3f6a35', '#4a7a3a', '#5a6e3a', '#36592f', '#6a5a3a'][Math.floor(r() * 5)]; blob(x, 4.45 + r() * 0.3, -0.45, 0.38 + r() * 0.3, c, 0.9); if (r() < 0.4) blob(x + 0.1, 3.75, 0.12, 0.28, c, 1.3); }
    for (const [x, h, c] of [[1.4, 1.3, '#4f7a3a'], [3.4, 1.7, '#5d7f45'], [6.6, 1.1, '#41693a']]) blob(x, 4.25 + h / 2, -0.5, 0.45, c, h / 0.9);
    for (const x of [0.3, 4.9, 9.5]) kit.box('matte', WOOD, x - 0.07, x + 0.07, 4.1, 6.15, -0.37, -0.23);
    kit.box('matte', WOOD, -0.1, 9.9, 6.0, 6.18, -0.38, -0.22);
    for (let x = 0.2; x < 9.8; x += 1.05) kit.box('matte', WOOD, x - 0.05, x + 0.05, 6.18, 6.3, -3.62, 0.05);
    ac(8.7, 3.45, -3.3);
    kit.base = P.M(9.45, -0.8, E_); for (let x = 0; x <= 2.6; x += 0.2) kit.box('matte', WOOD, x - 0.015, x + 0.015, 3.45, 5.6, 0, 0.03); for (let y = 3.6; y < 5.6; y += 0.2) kit.box('matte', WOOD, 0, 2.6, y - 0.015, y + 0.015, 0.03, 0.06);
    // corpo basso: fronte sud ed est
    kit.base = P.M(9.8, -0.5, S_); win(1.45, 0.95, 2.2, 1.0, { sh: 0.6, shc: GREEN }); win(1.45, 3.8, 5.2, 1.0, { sh: 0.4, shc: GREEN });
    kit.base = P.M(12.7, -0.5, E_); win(3.0, 0.95, 2.2, 1.0, { sh: 0.8, shc: GREEN }); win(3.0, 3.8, 5.2, 1.0, { sh: 0.8, shc: GREEN }); win(8.5, 3.8, 5.2, 1.0, { sh: 1, shc: GREEN }); door(8.5, 0.95, 2.3, '#6b5a48');
    // fronte nord
    kit.base = P.M(9.8, -13.1, N_); for (const x of [2.4, 7.2]) { win(x, 1.0, 2.3, 1.1, { sh: 0.7, shc: GREEN, grill: x > 5 ? GRILL : null }); win(x, 3.9, 5.5, 1.1, { sh: 0.5, shc: GREEN }); }
    kit.base = P.M(12.7, -13.0, N_); win(1.45, 3.8, 5.2, 0.9, { sh: 0.7, shc: GREEN });
    // marciapiede rialzato lastricato lungo la stradina e davanti all'angolo, muretto di pietra a blocchi
    I();
    const WP = [[-2.0, -13.1], [0, -13.1], [0, 0], [3.8, 0], [3.8, 2.0], [-2.0, 2.0]], WH = 0.3;
    kit.box('pavers', '#a59a8d', -2.0, 0, 0, WH, -13.1, 2.0); kit.box('pavers', '#a59a8d', 0, 3.8, 0, WH, 0, 2.0);
    const stone = (x0, x1, z0, z1, h) => { kit.box('plaster', '#cbc3b1', x0, x1, 0, h, z0, z1); kit.box('matte', '#d8d2c4', x0 - 0.02, x1 + 0.02, h, h + 0.06, z0 - 0.02, z1 + 0.02); };
    stone(-2.35, -2.0, -12.7, -3.1, 0.72); stone(-2.35, -2.0, -1.5, 2.35, 0.72); stone(-2.35, 3.0, 2.0, 2.35, 0.72);
    for (const [z0, z1] of [[-12.7, -3.1], [-1.5, 2.35]]) for (let z = z0; z < z1 - 0.2; z += 0.45 + r() * 0.4) for (const y of [0.05, 0.38]) kit.box('plaster', ['#c2b9a5', '#d4cdbd', '#b9b09c'][Math.floor(r() * 3)], -2.37, -2.35, y + r() * 0.04, y + 0.28, z + 0.03, Math.min(z1, z + 0.4 + r() * 0.3));
    for (let x = -2.3; x < 2.9; x += 0.45 + r() * 0.4) for (const y of [0.05, 0.38]) kit.box('plaster', ['#c2b9a5', '#d4cdbd', '#b9b09c'][Math.floor(r() * 3)], x, Math.min(3.0, x + 0.4 + r() * 0.3), y, y + 0.28, 2.35, 2.37);
    for (let k = 0; k < 2; k++) kit.box('pavers', '#b0a597', -2.35 - (k + 1) * 0.3, -2.35 - k * 0.3, 0, WH - (k + 1) * 0.1, -3.0, -1.6); // scalini verso la stradina
    kit.box('pavers', '#b0a597', 3.8, 4.15, 0, 0.15, 0, 2.0);
    col.addPolygon(P.W([[-2.4, -12.7], [-1.95, -12.7], [-1.95, -3.1], [-2.4, -3.1]]), 0.8); col.addPolygon(P.W([[-2.4, -1.5], [-1.95, -1.5], [-1.95, 2.4], [-2.4, 2.4]]), 0.8);
    col.addPolygon(P.W([[-2.4, 1.95], [3.0, 1.95], [3.0, 2.4], [-2.4, 2.4]]), 0.8);
    { const xs = [], zs = []; for (const [x, z] of P.W(WP)) { xs.push(x); zs.push(z); }
      addRaised({ box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], h: (x, z) => { const d = [x, -z], f = P.toF(d[0], d[1]); return inPoly(f[0], f[1], WP) ? WH : null; } }); }
    // bar: tavolini neri, ombrellone chiuso, fioriera col rosmarino, cestino
    const chair = (x, z, a) => { kit.base = P.M(x, z, a); kit.box('dark', '#232425', -0.22, 0.22, WH + 0.44, WH + 0.48, -0.22, 0.22); kit.box('dark', '#232425', -0.22, 0.22, WH + 0.48, WH + 0.95, -0.24, -0.2); for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) kit.box('dark', '#232425', p - 0.02, p + 0.02, WH, WH + 0.44, q - 0.02, q + 0.02); };
    for (const [x, z] of [[1.0, 1.0], [2.7, 1.0]]) { I(); kit.box('dark', '#202122', x - 0.4, x + 0.4, WH + 0.72, WH + 0.75, z - 0.4, z + 0.4); kit.box('dark', '#202122', x - 0.03, x + 0.03, WH, WH + 0.72, z - 0.03, z + 0.03); chair(x - 0.62, z, Math.PI / 2); chair(x + 0.62, z, -Math.PI / 2); }
    I(); cyl('metal', '#6e7477', -0.9, 1.4, 0.03, 0.03, WH, WH + 2.5); { const g = new THREE.ConeGeometry(0.28, 1.9, 8); g.translate(-0.9, WH + 1.7, 1.4); kit.add('matte', g, '#4c5957'); }
    kit.box('plaster', '#cfc7b6', 3.9, 5.4, 0, 0.5, 2.3, 2.75); for (let x = 4.05; x < 5.3; x += 0.28) blob(x, 0.65, 2.52, 0.22, '#5a7048', 1.2);
    cyl('metal', '#5e6366', -2.75, 2.75, 0.24, 0.24, 0, 0.95, 12); cyl('metal', '#4a4e51', -2.75, 2.75, 0.26, 0.26, 0.95, 1.0, 12);
    I0();
    // platani capitozzati sulla piazza
    for (const [x, z, h] of [[1.3, 3.6, 4.4], [5.6, 3.8, 4.0], [9.4, 3.9, 4.2]]) { const d = P.D(x, z); addTree('dead', d[0], -d[1], h, { w: 0.55 }); }
    // rastrelliera e cartello della ciclabile verso le case
    { const d = P.D(-1.2, -12.2); I0(); kit.base = new THREE.Matrix4().makeTranslation(d[0], WH, -d[1]); for (let k = 0; k < 4; k++) { const g = new THREE.TorusGeometry(0.34, 0.02, 5, 14, Math.PI); g.translate(-0.6 + k * 0.4, 0, 0); g.rotateY(Math.PI / 2 + 0.17); kit.add('metal', g, '#9aa1a5'); }
      kit.box('metal', '#9aa1a5', -0.03, 0.03, 0, 2.2, 0.8, 0.86); const s = new THREE.CircleGeometry(0.25, 20); s.translate(0, 2.0, 0.87); kit.add('matte', s, '#1d56a5'); I0(); }
  }

  // ======================================================== casa beige (terna H1: x est lungo il fronte sud, z verso sud)
  if (B.get(BEIGE)) {
    const H = frame([-157.8, 12], [0.9869, 0.1619]), WALL = '#e6c99c', TR = '#f2ede2', SH = '#7a3c28', WF = '#6f4a2f';
    const I = () => { kit.base = H.M(); };
    I(); kit.box('plaster', WALL, 0, 12.95, 0, 6.9, -9.4, 0); kit.box('matte', '#c9a684', -0.02, 12.97, 0, 0.35, -9.42, 0.02);
    kit.box('plaster', WALL, -0.4, 0, 0, 6.9, -3.6, 0); // avancorpo verso la stradina, col telaio bianco
    kit.box('matte', TR, -0.48, 0.02, 6.55, 6.9, -3.68, 0.06); for (const z of [-3.68, -0.02]) kit.box('matte', TR, -0.48, -0.36, 0.35, 6.9, z, z + 0.08);
    hipRoof(kit, 'roof', '#8c5646', { M: H.M(6.475, -4.7), L: 12.95, W: 9.4 }, 6.9, { eave: 0.75, pitch: 0.32 }); I();
    kit.box('plaster', WALL, 8.6, 9.2, 7.5, 9.4, -5.5, -4.9); kit.box('matte', '#7d736a', 8.5, 9.3, 9.4, 9.52, -5.6, -4.8);
    { cyl('metal', '#9aa0a2', 4.5, -4.7, 0.025, 0.025, 8.3, 11.0, 6); for (const y of [10.3, 10.75]) kit.box('metal', '#9aa0a2', 3.9, 5.1, y, y + 0.02, -4.71, -4.69); for (let x = 3.95; x < 5.1; x += 0.12) kit.box('metal', '#9aa0a2', x, x + 0.015, 10.6, 10.75, -4.9, -4.5); }
    // fronte ovest (x da nord a sud): due finestre per piano con le tapparelle di legno, l'avancorpo col condizionatore
    kit.base = H.M(0, -9.4, W_);
    for (const [x, s1, s0] of [[2.6, 1.0, 0.55], [4.55, 0.92, 0.7]]) { win(x, 3.9, 5.55, 1.15, { sh: s1, shc: SH, frame: WF }); win(x, 1.0, 2.55, 1.15, { sh: s0, shc: SH, frame: WF }); }
    pipe(0.15, 6.6, '#8b8f90');
    kit.base = H.M(-0.4, -3.6, W_); win(1.8, 3.9, 5.5, 1.0, { sh: 0.95, shc: SH, frame: WF }); ac(1.8, 3.05, 0); kit.box('matte', '#ecebe6', 3.0, 3.35, 1.1, 1.55, 0, 0.12);
    // fronte sud (porta d'ingresso a vetri chiari), nord ed est
    I(); for (const x of [2.2, 5.8]) { win(x, 3.9, 5.5, 1.1, { sh: 0.85, shc: SH, frame: WF }); win(x, 1.0, 2.5, 1.1, { sh: 0.6, shc: SH, frame: WF }); }
    door(9.6, 1.2, 2.35, '#d9d2c2', { frame: TR }); kit.box('glass', '#8a9aa2', 9.15, 10.05, 0.9, 2.2, 0.07, 0.09); win(9.6, 3.9, 5.5, 1.1, { sh: 0.5, shc: SH, frame: WF }); ac(11.5, 4.0, 0);
    kit.base = H.M(12.95, -9.4, N_); for (const x of [2.5, 6.5, 10.5]) { win(x, 3.9, 5.5, 1.1, { sh: 0.9, shc: SH, frame: WF }); win(x, 1.0, 2.5, 1.0, { sh: 0.8, shc: SH, frame: WF }); }
    kit.base = H.M(12.95, 0, E_); for (const x of [2.5, 6.8]) { win(x, 3.9, 5.5, 1.1, { sh: 0.7, shc: SH, frame: WF }); win(x, 1.0, 2.5, 1.0, { sh: 0.7, shc: SH, frame: WF }); }
    I0();
    // recinto sulla stradina: cordolo, ringhiera nera, siepe di pitosforo che la attraversa, cancelletto grigio traforato, cassetta
    const A = LP(59.8, 2.7), Bq = LP(74.6, 2.7), G0 = 7.4, G1 = 8.5;
    seg(A, Bq, (L, M) => {
      kit.box('plaster', '#bfb9ad', 0, L, 0, 0.28, -0.1, 0.1);
      for (const [a, b] of [[0, G0 - 0.08], [G1 + 0.08, L]]) {
        for (let x = a + 0.06; x < b; x += 0.12) kit.box('dark', '#24272a', x - 0.012, x + 0.012, 0.28, 1.25, -0.012, 0.012);
        for (const y of [0.34, 1.22]) kit.box('dark', '#24272a', a, b, y, y + 0.035, -0.02, 0.02);
        for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 2.2))) kit.box('dark', '#24272a', x - 0.03, x + 0.03, 0.28, 1.3, -0.03, 0.03);
        hedgeBox(kit, a + 0.1, b - 0.1, 0.1, 1.95, -0.05, 0.85, 'laurel');
      }
      for (const x of [G0 - 0.04, G1 + 0.04]) kit.box('metal', '#4e5154', x - 0.05, x + 0.05, 0, 1.45, -0.05, 0.05);
      texPlane(scene, { M: M.clone() }, (G0 + G1) / 2, 0.82, -0.02, G1 - G0 - 0.04, 1.2, tx.sun, { double: true });
      kit.box('matte', '#8a5034', G0 - 0.42, G0 - 0.1, 0.95, 1.4, -0.2, -0.07); // cassetta delle lettere
      kit.box('matte', '#9c9790', G0 - 0.05, G1 + 0.05, 0, 0.04, -0.05, 2.6); // vialetto
    });
    lineCol(A, LP(66.5, 2.7), 0.2, 1.3); lineCol(LP(68.6, 2.7), Bq, 0.2, 1.3);
    { const p = LP(62.6, 4.5); addTree('magnolia', p[0], -p[1], 4.6, { w: 1.05, tint: leafTint('#3e5e2c', 0.45) }); }
  }

  // ======================================================== casa bianca con la loggia (terna H2: x est lungo il fronte sud)
  if (B.get(LOGGIA)) {
    const G = frame([-160.8, 31.5], [0.9883, 0.1528]), WALL = '#e3e1da', LOG = '#e8dbbb', PAR = '#c8bd9f', BR = '#5d3b27';
    const I = () => { kit.base = G.M(); };
    I(); kit.box('plaster', WALL, 0, 9.82, 0, 6.3, -10.05, -1.7);
    kit.box('plaster', WALL, 0, 0.35, 0, 6.3, -1.7, 0); kit.box('plaster', '#d8d5cd', 9.32, 9.82, 0, 6.3, -1.7, 0.12);
    kit.box('plaster', LOG, 0.35, 9.32, 0, 6.2, -1.72, -1.69); kit.box('plaster', LOG, 0.35, 0.37, 0, 6.2, -1.7, 0); kit.box('plaster', LOG, 9.3, 9.32, 0, 6.2, -1.7, 0);
    kit.box('matte', '#bcb4a2', -0.02, 9.84, 0, 0.3, -10.07, -1.7);
    kit.box('matte', '#d3ccbc', 0.35, 9.32, 2.95, 3.2, -1.7, 0.14);  // solaio della loggia
    kit.box('plaster', PAR, 0.35, 9.32, 3.2, 4.2, -0.02, 0.14); kit.box('matte', '#b6ab90', 0.33, 9.34, 4.2, 4.27, -0.06, 0.17); // parapetto pieno
    kit.box('matte', '#a69a80', 0.35, 9.32, 2.95, 3.2, 0.14, 0.16);
    kit.box('dark', '#3a3a38', 0.5, 9.2, 2.72, 2.8, -0.12, -0.04); // rullo della tenda
    hipRoof(kit, 'roof', '#8a5747', { M: G.M(4.91, -5.025, Math.PI / 2), L: 10.05, W: 9.82 }, 6.3, { eave: 0.6, pitch: 0.3 }); I();
    kit.box('matte', '#e9e7e0', 0.35, 9.32, 6.05, 6.3, -1.7, 0.1);
    // dentro la loggia: portone di legno, finestra con la tapparella scura, muretto coi vasi, plafoniera
    kit.base = G.M(0, -1.7, S_);
    door(1.6, 1.1, 2.35, '#6a4329', { panels: '#5a3822' });
    win(5.7, 0.85, 2.4, 2.3, { sh: 1, shc: BR, frame: '#d8d2c4' });
    win(2.2, 3.75, 5.2, 1.0, { sh: 1, shc: BR, frame: '#d8d2c4' }); win(6.4, 3.6, 5.4, 2.0, { sh: 0.85, shc: BR, frame: '#d8d2c4' });
    I(); kit.box('plaster', '#d6ccb6', 3.0, 9.32, 0, 0.62, -0.45, 0.0); kit.box('matte', '#c8bfa8', 2.98, 9.32, 0.62, 0.68, -0.48, 0.03);
    for (let x = 3.4; x < 9.1; x += 0.9 + r() * 0.4) { cyl('matte', '#b5653e', x, -0.22, 0.13, 0.17, 0.68, 0.92); if (r() < 0.6) blob(x, 1.02, -0.22, 0.16, '#4f6a3a'); }
    cyl('matte', '#efefe8', 4.5, -0.9, 0.12, 0.12, 2.82, 2.95, 12); cyl('matte', '#efefe8', 4.5, -0.9, 0.12, 0.12, 5.98, 6.05, 12);
    // pilastro d'angolo: pluviale, parabola, antenna
    pipe(9.57, 6.2, '#8d9092', 0.18);
    { kit.base = G.M(9.6, -0.3, -0.6); const g = new THREE.SphereGeometry(0.42, 14, 6, 0, Math.PI * 2, 0, 0.7); g.rotateX(Math.PI / 2); g.translate(0, 5.6, 0.45); kit.add('matte', g, '#ecece6'); kit.box('metal', '#9a9ea0', -0.03, 0.03, 5.6, 5.66, 0, 0.5); I(); }
    { cyl('metal', '#9aa0a2', 7.5, -6, 0.025, 0.025, 7.6, 10.2, 6); for (const y of [9.5, 9.95]) kit.box('metal', '#9aa0a2', 6.9, 8.1, y, y + 0.02, -6.01, -5.99); }
    // fronte ovest sulla stradina (x da nord a sud): finestre coi telai marroni, persiane, targa
    kit.base = G.M(0, -10.05, W_);
    for (const x of [3.2, 7.7]) { win(x, 3.7, 5.2, 1.25, { frame: '#76502f', n: 3, glass: '#55636b' }); win(x, 0.9, 2.3, 1.1, { frame: '#76502f', pers: '#6f4a2e' }); }
    kit.box('matte', '#cfc7b4', 9.35, 9.8, 1.5, 1.8, 0, 0.03); kit.box('matte', '#3a3a38', 9.42, 9.73, 1.6, 1.62, 0.03, 0.035);
    kit.base = G.M(9.82, -10.05, N_); for (const x of [2.5, 7.0]) { win(x, 3.8, 5.2, 1.1, { sh: 0.6, shc: BR, frame: '#76502f' }); win(x, 1.0, 2.3, 1.0, { sh: 0.8, shc: BR, frame: '#76502f' }); }
    kit.base = G.M(9.82, 0, E_); for (const x of [3.5, 7.5]) { win(x, 3.8, 5.2, 1.1, { sh: 0.7, shc: BR, frame: '#76502f' }); win(x, 1.0, 2.3, 1.0, { sh: 0.7, shc: BR, frame: '#76502f' }); }
    I0();
    // recinto: porta verde di lamiera col pilastro, rete arrugginita su pali di cemento, cancelletto, bidoni della differenziata
    const A = LP(74.6, 2.7);
    seg(A, GATE_E, (L, M) => {
      kit.box('plaster', '#b1ab9f', -0.2, 0.2, 0, 2.0, -0.2, 0.2); kit.box('metal', '#3f6a4c', 0.2, 1.25, 0.03, 1.95, -0.03, 0.03); kit.box('plaster', '#b1ab9f', 1.25, 1.55, 0, 2.0, -0.15, 0.15);
      const gate = [9.0, 10.0];
      kit.box('plaster', '#9e988c', 1.55, L, 0, 0.22, -0.08, 0.08);
      for (let x = 1.55, k = 0; x <= L + 0.01; x += (L - 1.55) / Math.round((L - 1.55) / 2.4), k++) { kit.box('plaster', '#a59f93', x - 0.06, x + 0.06, 0, 1.65, -0.06, 0.06); if (k % 2) kit.box('matte', '#8a5a3a', x - 0.065, x + 0.065, 0.5 + r() * 0.8, 0.7 + r() * 0.6, -0.065, 0.065); }
      for (const [a, b] of [[1.55, gate[0]], [gate[1], L]]) { chainPanel(M, a, b, 0.22, 1.55); kit.box('metal', '#8b8478', a, b, 1.55, 1.58, -0.02, 0.02); }
      kit.box('metal', '#7e7468', gate[0] + 0.03, gate[1] - 0.03, 0.05, 1.45, -0.02, 0.02); chainPanel(M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.025)), gate[0] + 0.1, gate[1] - 0.1, 0.15, 1.35);
      kit.box('matte', '#5b5e60', gate[0] - 0.4, gate[0] - 0.1, 1.2, 1.5, -0.12, -0.03); // citofono e cassetta
      for (const [x, c] of [[10.6, '#2f5aa0'], [11.4, '#d6b23c']]) { kit.box('matte', c, x - 0.3, x + 0.3, 0.05, 1.0, 0.5, 1.1); kit.box('matte', c, x - 0.32, x + 0.32, 1.0, 1.06, 0.45, 1.15); kit.box('matte', '#e9e6dc', x - 0.31, x + 0.31, 0.45, 0.6, 1.1, 1.11); }
      kit.box('plaster', '#a59f93', L - 0.15, L + 0.15, 0, 1.9, -0.15, 0.15);
    });
    lineCol(A, GATE_E, 0.12, 1.6);
    { const L = Math.hypot(GATE_E[0] - A[0], GATE_E[1] - A[1]), u = [(GATE_E[0] - A[0]) / L, (GATE_E[1] - A[1]) / L]; // arbusti dietro la rete (lato giardino)
      for (const [x, z, h] of [[2.8, 1.4, 2.3], [5.4, 1.2, 1.7], [7.3, 1.6, 1.4]]) addTree('bush', A[0] + u[0] * x + u[1] * z, -(A[1] + u[1] * x - u[0] * z), h, { w: 0.8, tint: leafTint('#45652f', 0.5) }); }
  }

  // ======================================================== palazzina della cartoleria (terna C: x verso nord lungo il fronte, z verso la stradina)
  if (B.get(CARTO)) {
    const C = frame([-170.8, -2.8], [-0.1615, 0.9869]), WALL = '#d8c39b', LIGHT = '#e3d3ae', DARKP = '#b8a77c', TAN = '#c9a66a', RED = '#9a5444', WHITE = '#efefea';
    const I = () => { kit.base = C.M(); };
    I();
    kit.box('plaster', WALL, 0, 11.15, 0, 3.1, -8.6, 0);                // negozi
    kit.box('plaster', WALL, 1.8, 11.15, 3.1, 9.2, -8.6, 0);            // piani sopra (a sud la terrazza sul negozio)
    kit.box('plaster', WALL, -1.55, 11.15, 0, 9.2, -18.9, -8.6);        // metà ovest, più lunga verso sud
    kit.box('matte', '#b6a88f', -1.57, 11.17, 0, 0.25, -18.92, 0.02);
    hipRoof(kit, 'roof', '#8f5a48', { M: C.M(4.8, -9.45, Math.PI / 2), L: 18.9, W: 12.7 }, 9.2, { eave: 1.25, pitch: 0.27 }); I();
    kit.box('matte', '#ece6d8', -2.8, 12.4, 8.85, 8.9, -20.15, 1.25); // sottogronda bianco
    for (const [x, z] of [[3.6, -5.5], [7.6, -14.5]]) { kit.box('oldbrick', '#a85a3c', x - 0.3, x + 0.3, 9.2, 11.6, z - 0.3, z + 0.3); kit.box('matte', '#7d746a', x - 0.4, x + 0.4, 11.6, 11.72, z - 0.4, z + 0.4); }
    // balconi lunghi a sbalzo: soletta col bordo rossiccio, ringhiere bianche
    const rail = (x0, x1, y, z) => { for (let x = x0 + 0.06; x < x1; x += 0.125) kit.box('dark', WHITE, x - 0.011, x + 0.011, y, y + 1.0, z - 0.011, z + 0.011); kit.box('dark', WHITE, x0, x1, y + 0.97, y + 1.03, z - 0.025, z + 0.025); kit.box('dark', WHITE, x0, x1, y + 0.1, y + 0.13, z - 0.015, z + 0.015); };
    const railZ = (x, z0, z1, y) => { for (let z = z0 + 0.06; z < z1; z += 0.125) kit.box('dark', WHITE, x - 0.011, x + 0.011, y, y + 1.0, z - 0.011, z + 0.011); kit.box('dark', WHITE, x - 0.025, x + 0.025, y + 0.97, y + 1.03, z0, z1); };
    for (const [x0, x1, y, d] of [[-0.9, 12.3, 3.1, 1.6], [-0.4, 11.7, 6.15, 1.5]]) {
      kit.box('matte', '#d9cdb2', x0, x1, y, y + 0.25, 0, d); kit.box('matte', RED, x0 - 0.02, x1 + 0.02, y, y + 0.25, d - 0.04, d + 0.02);
      for (const x of [x0 - 0.02, x1 - 0.02]) kit.box('matte', RED, x, x + 0.04, y, y + 0.25, 0, d);
      rail(x0 + 0.05, x1 - 0.05, y + 0.25, d - 0.08); railZ(x0 + 0.08, 0, d - 0.08, y + 0.25); railZ(x1 - 0.08, 0, d - 0.08, y + 0.25);
    }
    kit.box('matte', '#d9cdb2', 0, 1.8, 3.1, 3.3, -8.6, 0); railZ(0.06, -8.6, 0, 3.3); // terrazza sul negozio, a sud
    // fronte dei piani: lesene chiare, tapparelle color tabacco, lesena di mattoni, pannello chiaro, finestra con le tende verticali
    kit.base = C.M(0, 0, S_);
    for (const [yb, top] of [[3.35, 6.15], [6.4, 8.9]]) {
      kit.box('plaster', LIGHT, 1.8, 2.45, yb - 0.05, top, 0, 0.08); kit.box('plaster', LIGHT, 10.5, 11.15, yb - 0.05, top, 0, 0.08);
      kit.box('oldbrick', '#b9673f', 3.7, 5.05, yb - 0.05, top, 0, 0.06);
      win(3.07, yb, yb + 2.35, 1.2, { sh: yb < 5 ? 1 : 0.85, shc: TAN, frame: '#d9d3c4' }); win(5.65, yb, yb + 2.35, 1.15, { sh: yb < 5 ? 1 : 0.8, shc: TAN, frame: '#d9d3c4' });
      kit.box('plaster', LIGHT, 6.3, 9.3, yb - 0.05, top, 0, 0.1);
      win(9.95, yb, yb + 2.3, 1.05, { frame: '#cfd1cc', glass: '#7a9692', blind: '#9fb8b0', n: 2 });
    }
    kit.box('dark', '#2a2a2a', 7.6, 7.85, 4.55, 4.7, 0.1, 0.18); // lampada sul pannello
    ac(7.0, 6.4, 0.5); for (const [x, h] of [[5.0, 1.1], [8.6, 0.9], [10.6, 1.3], [0.3, 1.2]]) { cyl('matte', '#9a5a3a', x, 0.9, 0.18, 0.22, 6.4, 6.8); blob(x, 6.8 + h / 2, 0.9, 0.35, '#4c6a3a', h / 0.7); }
    { const g = new THREE.BoxGeometry(1.6, 0.03, 1.2); g.rotateX(0.5); g.translate(0.9, 8.3, 0.55); kit.add('matte', g, '#4a6a4a'); } // tenda a strisce sul terrazzo alto
    // negozi: vetrine, insegna verticale, porta coi giornali, tende a strisce rosse e crema
    kit.box('glass', '#3a464c', 0.15, 1.35, 0.1, 2.6, 0, 0.03); texPlane(scene, { M: C.M(0, 0, S_) }, 0.75, 1.35, 0.035, 1.1, 2.4, tx.books, { glow: 0.25 });
    texPlane(scene, { M: C.M(0, 0, S_) }, 1.82, 1.55, 0.09, 0.8, 2.5, tx.vsign, {}); kit.box('matte', '#e9e6dc', 1.4, 2.25, 0.25, 2.82, 0, 0.08);
    texPlane(scene, { M: C.M(0, 0, S_) }, 3.85, 1.4, 0.035, 2.85, 2.4, tx.xmas, { glow: 0.45 });
    kit.box('glass', '#6c7a80', 5.35, 6.3, 0.05, 2.55, 0, 0.03); texPlane(scene, { M: C.M(0, 0, S_) }, 5.82, 1.25, 0.06, 0.55, 0.8, tx.paper, {});
    texPlane(scene, { M: C.M(0, 0, S_) }, 7.75, 1.4, 0.035, 1.8, 2.3, tx.shelf, { glow: 0.3 });
    for (const x of [0.15, 1.35, 2.4, 5.3, 5.35, 6.3, 6.8, 8.7]) kit.box('metal', '#c6c2b8', x - 0.04, x + 0.04, 0.05, 2.62, 0, 0.08);
    for (const [a, b] of [[0.15, 1.35], [2.4, 6.3], [6.8, 8.7]]) { kit.box('metal', '#c6c2b8', a, b, 2.55, 2.63, 0, 0.08); kit.box('metal', '#c6c2b8', a, b, 0.05, 0.12, 0, 0.08); }
    texPlane(scene, { M: C.M(0, 0, S_) }, 9.85, 1.75, 0.04, 1.5, 0.95, tx.board, {}); kit.box('matte', '#e2ddd0', 9.05, 10.65, 1.25, 2.25, 0, 0.03);
    kit.box('matte', '#d2cec4', 0, 11.15, 0, 0.04, 0, 0.5); // gradino di marmo
    const stripes = (a, b, y, d = 0.95) => { const n = Math.max(2, Math.round((b - a) / 0.26)), w = (b - a) / n;
      for (let k = 0; k < n; k++) { const c = k % 2 ? '#efe3cc' : '#8e3a32'; const g = new THREE.BoxGeometry(w, 0.025, d); g.rotateX(0.55); g.translate(a + w * (k + 0.5), y - Math.sin(0.55) * d / 2, Math.cos(0.55) * d / 2); kit.add('matte', g, c);
        kit.box('matte', c, a + w * k, a + w * (k + 1), y - Math.sin(0.55) * d - 0.28, y - Math.sin(0.55) * d, Math.cos(0.55) * d - 0.01, Math.cos(0.55) * d + 0.01); } };
    stripes(-0.1, 1.45, 3.0); stripes(2.3, 6.4, 3.0); stripes(6.7, 8.9, 3.0);
    kit.box('matte', '#8e3a32', -0.12, -0.08, 1.9, 2.9, 0, 0.85); // falda laterale
    // fianco nord (sulla siepe): pannelli più scuri, colonne di finestre con le tapparelle
    kit.base = C.M(11.15, 0, E_);
    for (const [a, b] of [[4.4, 6.6], [7.9, 10.1], [14.6, 16.8]]) kit.box('plaster', DARKP, a, b, 0.4, 9.0, 0, 0.04);
    for (const [x, k] of [[2.3, 0], [5.5, 1], [9.0, 2], [12.4, 3], [15.7, 4]]) for (const [y0, y1] of [[0.9, 2.3], [3.95, 5.45], [7.0, 8.45]]) win(x, y0, y1, 1.1, { sh: [0.95, 0.7, 0.85, 1, 0.6][(k + Math.round(y0)) % 5], shc: TAN, frame: '#d9d3c4' });
    pipe(0.35, 8.9, '#7e7a72');
    // fianchi sud e retro
    kit.base = C.M(0, -8.6, W_); win(4.2, 0.9, 2.3, 1.1, { sh: 0.9, shc: TAN, grill: '#555' });
    kit.base = C.M(1.8, -8.6, W_); for (const x of [3.0, 6.5]) { win(x, 3.95, 5.45, 1.1, { sh: 0.8, shc: TAN }); win(x, 7.0, 8.45, 1.1, { sh: 0.9, shc: TAN }); }
    kit.base = C.M(-1.55, -18.9, W_); for (const x of [2.5, 6.5]) for (const [y0, y1] of [[0.9, 2.3], [3.95, 5.45], [7.0, 8.45]]) win(x, y0, y1, 1.1, { sh: 0.85, shc: TAN });
    kit.base = C.M(11.15, -18.9, N_); for (const x of [3, 7, 10.5]) for (const [y0, y1] of [[0.9, 2.3], [3.95, 5.45], [7.0, 8.45]]) win(x, y0, y1, 1.1, { sh: 0.75, shc: TAN });
    I0();
    // piazzale lastricato davanti ai negozi, ulivo, vasi di cotto, cancelletto verso il cortile nord, oleandro, auto
    { const pts = [[-1.6, 0], [12.3, 0], [12.3, 6.9], [-1.6, 6.9]].map(([x, z]) => C.D(x, z)); const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
      const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
      g.rotateX(-Math.PI / 2); g.translate(0, 0.105, 0); kit.add('pavers', g, '#9d918a'); }
    I();
    for (const [x, z] of [[4.9, 1.5], [9.9, 1.7]]) { cyl('matte', '#c48a5e', x, z, 0.36, 0.48, 0, 0.75, 12); blob(x, 1.05, z, 0.45, '#4e6a3c'); }
    { const d = C.D(10.9, 1.1); addTree('aspen', d[0], -d[1], 3.6, { w: 0.6, tint: leafTint('#7a8a5a', 0.7) }); } // ulivo
    I(); kit.box('dark', '#3c3f42', 11.6, 11.75, 0, 1.6, 0.1, 0.25); kit.box('dark', '#3c3f42', 11.6, 11.75, 0, 1.6, 3.9, 4.05);
    for (let z = 0.3; z < 3.9; z += 0.12) kit.box('dark', '#3c3f42', 11.65, 11.7, 0.05, 1.45, z - 0.012, z + 0.012); kit.box('dark', '#3c3f42', 11.62, 11.73, 1.4, 1.46, 0.2, 3.95);
    kit.box('matte', '#5d6062', 11.75, 11.95, 1.05, 1.4, 3.9, 4.12); col.addPolygon(C.W([[11.55, 0], [11.8, 0], [11.8, 4.1], [11.55, 4.1]]), 1.6);
    I0(); { const d = C.D(12.9, 4.9); addTree('bush', d[0], -d[1], 3.4, { w: 1.1, tint: leafTint('#3e5a30', 0.5) }); }
    { const d = C.D(-0.3, 4.0), m = makeCarModel('#1f2226'); m.position.set(d[0], 0, -d[1]); m.rotation.y = Math.atan2(-0.1615, -0.9869); addStaticCar(m); }
    I0();
  }

  // rete zincata: un'unica mesh
  if (chainGeo.length) {
    const m = new THREE.Mesh(mergeGeometries(chainGeo), new THREE.MeshStandardMaterial({ map: tx.chain, color: '#9d978a', alphaTest: 0.35, side: THREE.DoubleSide, metalness: 0.35, roughness: 0.6 }));
    m.receiveShadow = true; scene.add(m);
  }
  I0();
}
