// Via Tito Livio, lotto 1 parte B: il tratto centrale del ramo residenziale fino all'innesto della stradina di servizio
// (rilievo Street View 2025, punti b07-b13, t00, t02). Ogni casa è scritta a sé.
//  Lato sud del ramo:
//  - T29 tre corpi: casa arancione a ovest con la tettoia scura sulla stradina; casa vecchia a tre piani grigia e scrostata
//        con la canna fumaria in facciata, gli scuri marroni, le finestrelle in alto e la porta col cancelletto in ferro;
//        fienile in sassi a est con la gelosia di mattoni e il timpano chiuso in lamiera arrugginita; davanti il muretto coi
//        graticci di legno marrone, il cancelletto e l'alberello
//  - T31 annesso in sassi e mattoni sul filo della strada col tetto di coppi a una falda, finestrelle con l'inferriata,
//        portafinestra con la ringhiera sul lato est; pilastro in ciottoli coi contatori e il cancelletto a riccioli
//  - T33 casa rurale grigia scrostata col corpo basso in mattoni sul bivio, timpano in lamiera, corte in porfido
//  - o5676 fienile in sassi, o4944 annesso basso, o6073 casa vecchia a tre piani sulla stradina in ghiaia
//  - T34 annesso grigio grezzo col tetto in lastre; muro grigio alto 2 m lungo la stradina di servizio e cancello in ferro
//        battuto ad arco
//  Lato nord del ramo:
//  - cortile a ovest di T32: muretto bianco con la ringhiera nera, armadietto dei contatori in mattoni, cancello scorrevole
//        grigio fra i pilastri bianchi col lampeggiante, ghiaino bianco, aiuole, acero rosso, ulivi, agavi, palo di cemento;
//        dietro la rimessa bianca (non in mappa) con le grate e la gelosia di mattoni
//  - T32 casa bianca a due piani, tetto basso con la fascia grigio-verde larga, avvolgibili rosso vino, balcone in ferro,
//        tende a righe sulla rientranza, finestra bombata con l'inferriata e i gerani, edera sullo spigolo
//  - T36 casa bassa bianca col tetto di coppi e gli scuri di legno aperti, corte lastricata, rete verde verso T32
//  - T38 laboratorio bianco a due piani col tetto a una falda scuro e l'intradosso chiaro, portone in ferro e vetro,
//        finestrature a vetri smerigliati; cancello scorrevole grigio scuro col sole e le spighe, colonnina dei contatori
//  - T39 casa rosa col tetto di coppi e il fregio di mattoni a dentelli, scuri verdi, portico ad arco; prato con la rete
//        sul muretto, senso unico
//  - dietro: o1625 bassa bianca con la gelosia, o5097 bianca a due piani col camino alto, o4988 gialla moderna a tre piani
// Scritte generiche, nessun marchio, nessun nome.
import * as THREE from 'three';
import { DETAILED, SPEC_H, mulberry, boxPolyRot } from './landmarks.js';
import { hedgeBox } from './hedges.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, pipe, surface, rail, ac, framesOf, hedgeLine } from './casekit.js';
import { frame, chain, sdoor } from './velokit.js';
import { obF } from './dantesud.js';
import { opn, lantern } from './barinacentro.js';
import { RB, onR, sOf, segM, tlTextures, slope, arcade } from './titolivioA.js';
import { tlKit } from './tlkit.js';

export const TB = {
  T29: 367670266, T31: 367671698, T32: 367675245, T33: 367676009, T34: 367670911, T36: 367675713, T38: 367675281, T39: 367672541,
  o6073: 367676073, o5676: 367675676, o4944: 367674944, o4988: 367674988, o5097: 367675097, o1625: 367671625,
};
const HGT = { T29: 8.2, T31: 4.0, T32: 6.0, T33: 6.4, T34: 3.4, T36: 3.0, T38: 6.5, T39: 6.2, o6073: 9.0, o5676: 5.8, o4944: 3.0, o4988: 9.0, o5097: 6.0, o1625: 3.2 };
for (const [k, id] of Object.entries(TB)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- strade
// La carreggiata vera del ramo dopo la curva corre più a sud-ovest dell'asse OSM (T31 e il fienile di T29 stanno sul ciglio,
// fra le recinzioni a nord e i muri a sud passano ~5.5 m): si spostano il nodo della curva di 1.4 m e i due nodi del bivio con
// la stradina di servizio di 2.25 m, solo per l'asfalto (le tre strade che li condividono si spostano insieme).
const road = (P) => { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { C: chain(P), S }; };
const SH1 = [-0.95, -1.03], SH2 = [-1.52, -1.66];
export const RB2 = road([[15.8, -584.8], [30.9 + SH1[0], -594.9 + SH1[1]], [52.0 + SH2[0], -614.3 + SH2[1]], [57.3 + SH2[0], -619.2 + SH2[1]], [68.1, -627.2], [80.6, -635.6]]); // sinistra = nord
export const RS = road([[52.0 + SH2[0], -614.3 + SH2[1]], [54.2, -648.1]]); // stradina di servizio verso sud, sinistra = est
export function prepareTitoLivioB(map) {
  const near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 0.3; let n = 0;
  for (const r of map.roads) { if (r.name !== 'Via Tito Livio') continue;
    for (const p of r.pts) { if (near(p, 30.9, -594.9)) { p[0] += SH1[0]; p[1] += SH1[1]; n++; } else if (near(p, 52.0, -614.3) || near(p, 57.3, -619.2)) { p[0] += SH2[0]; p[1] += SH2[1]; n++; } } }
  if (n < 5) console.warn('[tito livio B] nodi del ramo non trovati', n);
}

// ---------------------------------------------------------------- colori e muri vecchi
const IRON = '#2c2a28', ROLR = '#7a2a3a', BRS = '#6a4630', GRS = '#2f5a3e', WOOD = '#7a4e2e';
const OW = {
  t29w: { base: '#dedad0', under: '#aaa498', brick: 0.1, flakes: 3, mould: 0.85, tide: 0.7, damp: 0.45 },
  t29g: { base: '#b4afa4', under: '#8e877a', brick: 0.3, flakes: 7, mould: 1.1, tide: 1.0, damp: 0.55 },
  t29o: { base: '#d8955a', under: '#bc7a48', brick: 0.05, flakes: 1, mould: 0.45, damp: 0.35 },
  t33: { base: '#b6b1a6', under: '#8a8276', brick: 0.25, flakes: 6, mould: 1.0, tide: 0.9, damp: 0.5 },
  o6073: { base: '#d4cbb6', under: '#aaa290', brick: 0.1, flakes: 4, mould: 0.85, tide: 0.6, damp: 0.45 },
  cream: { base: '#ece6d6', under: '#d8d2c2', brick: 0, flakes: 0, mould: 0.12, damp: 0.12 },
  white: { base: '#f0eee8', under: '#dcdad4', brick: 0, flakes: 0, mould: 0.14, damp: 0.15 },
  white2: { base: '#ebe8e0', under: '#d4d0c6', brick: 0, flakes: 1, mould: 0.35, damp: 0.3 },
  pink: { base: '#ecc6bc', under: '#d6aea4', brick: 0, flakes: 0, mould: 0.16, damp: 0.18 },
  yellow: { base: '#ecd8a4', under: '#d8c48e', brick: 0, flakes: 0, mould: 0.08, damp: 0.1 },
  rough: { base: '#a8a69e', under: '#8c8a82', brick: 0, flakes: 1, mould: 0.9, damp: 0.5 },
  grey: { base: '#b0ada4', under: '#969389', brick: 0.03, flakes: 2, mould: 0.8, damp: 0.45 },
};

// ---------------------------------------------------------------- texture
function tbTextures(canvasTex) {
  const r = mulberry(8123);
  const specks = (g, w, h, n, a = 0.08, s = 3) => { for (let k = 0; k < n; k++) { const q = r() * a; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${q})` : `rgba(255,255,255,${q})`; g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };
  const stone = (g, x, y, rx, ry, c) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, f = 0.75 + r() * 0.3; g.lineTo(x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f); } g.closePath(); g.fillStyle = c; g.fill();
    g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x - rx * 0.5, y - ry * 0.7, rx, ry * 0.3); };
  // muro in sassi di fiume e pietrame col cemento fra i sassi, colature scure
  const drawRubble = (g, w, h, cols, n = 190) => { g.fillStyle = '#a29e94'; g.fillRect(0, 0, w, h); specks(g, w, h, 3000, 0.12, 2);
    for (let k = 0; k < n; k++) stone(g, r() * w, r() * h, 6 + r() * 15, 4 + r() * 9, cols[(r() * cols.length) | 0]);
    for (let k = 0; k < 9; k++) { const x = r() * w, y = r() * h, rr = 20 + r() * 40, gr = g.createRadialGradient(x, y, 2, x, y, rr); gr.addColorStop(0, 'rgba(184,180,170,0.85)'); gr.addColorStop(0.7, 'rgba(184,180,170,0.55)'); gr.addColorStop(1, 'rgba(184,180,170,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); } // intonaco grezzo rimasto
    for (let k = 0; k < 8; k++) { g.fillStyle = `rgb(${(140 + r() * 30) | 0},${(80 + r() * 20) | 0},${(60 + r() * 16) | 0})`; g.fillRect(r() * w, r() * h, 18 + r() * 12, 7); }
    for (let k = 0; k < 14; k++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(36,36,30,0.28)'); gr.addColorStop(1, 'rgba(36,36,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + r() * 12, h * (0.4 + r() * 0.6)); } };
  const RUB = ['#928c80', '#9a958a', '#aaa498', '#868076', '#a29482', '#b4aea2', '#8e887c'];
  const rubble = canvasTex(256, 256, (g, w, h) => drawRubble(g, w, h, RUB), true);
  // sassi e mattoni: ricorsi di tre file di mattoni ogni mezzo metro circa
  const brickRubble = canvasTex(256, 256, (g, w, h) => { drawRubble(g, w, h, RUB, 150);
    for (const y0 of [8, 136]) for (let row = 0; row < 2; row++) { const y = y0 + row * 10; for (let x = -(row % 2) * 15; x < w; x += 31) if (r() < 0.8) { g.fillStyle = `rgb(${(140 + r() * 30) | 0},${(90 + r() * 20) | 0},${(74 + r() * 16) | 0})`; g.fillRect(x, y, 29, 8); } }
    specks(g, w, h, 1500, 0.1, 2); }, true);
  // muratura di mattoni (fronte dell'annesso sul bivio)
  const bricks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8a894'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 10, row++) for (let x = -(row % 2) * 15; x < w; x += 31) { const q = r(); g.fillStyle = q < 0.15 ? '#7a4a38' : `rgb(${(150 + r() * 40) | 0},${(78 + r() * 26) | 0},${(56 + r() * 20) | 0})`; g.fillRect(x, y, 29, 8); }
    specks(g, w, h, 2500, 0.12, 2); for (let k = 0; k < 10; k++) { const x = r() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,40,34,0.25)'); gr.addColorStop(1, 'rgba(40,40,34,0)'); g.fillStyle = gr; g.fillRect(x, 0, 5 + r() * 10, h); } }, true);
  // ciottoli di fiume nel cemento (pilastro dei contatori)
  const river = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#c4beb2'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) stone(g, r() * w, r() * h, 6 + r() * 8, 5 + r() * 6, ['#9a9488', '#d8d2c6', '#8a7c6a', '#b6a68e', '#6e6a64', '#e2dccf'][(r() * 6) | 0]); specks(g, w, h, 800, 0.1, 2); }, true);
  // gelosia di mattoni (mattoni a giorno sfalsati, vuoti scuri)
  const gelosia = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#231e1a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 16, row++) for (let x = (row % 2) * 16; x < w + 16; x += 32) { g.fillStyle = `rgb(${(168 + r() * 30) | 0},${(92 + r() * 20) | 0},${(62 + r() * 16) | 0})`; g.fillRect(x - 13, y, 26, 9); }
    specks(g, w, h, 600, 0.12, 2); }, true);
  // tenda a righe beige e marroni
  const awning = canvasTex(128, 64, (g, w, h) => { const c = ['#e2d4b0', '#9a6e48', '#e8dcc0', '#c2a47c']; for (let x = 0, k = 0; x < w; x += 8, k++) { g.fillStyle = c[k % 4]; g.fillRect(x, 0, 8, h); } specks(g, w, h, 300, 0.08, 2);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, true);
  // pannelli del cancello grigio scuro col sole a raggi e con le spighe (disegni generici)
  const panel = (draw) => canvasTex(384, 256, (g, w, h) => { g.fillStyle = '#3a3c3e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(0, y, w, 1); }
    g.strokeStyle = '#2a2c2e'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.strokeStyle = '#b4b6b8'; g.fillStyle = '#b4b6b8'; draw(g, w, h); });
  const sunGate = panel((g, w, h) => { const cx = w / 2, cy = h / 2; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, 52, 0, 7); g.stroke();
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, l = k % 2 ? 22 : 34; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.05) * 56, cy + Math.sin(a - 0.05) * 56); g.lineTo(cx + Math.cos(a) * (56 + l), cy + Math.sin(a) * (56 + l)); g.lineTo(cx + Math.cos(a + 0.05) * 56, cy + Math.sin(a + 0.05) * 56); g.fill(); }
    g.lineWidth = 3; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * 15, cy - 8, 4, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx - 4, cy + 10); g.lineTo(cx + 3, cy + 10); g.stroke(); g.beginPath(); g.arc(cx, cy + 14, 16, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); });
  const wheatGate = panel((g, w, h) => { g.lineWidth = 3;
    for (const [x0, bend] of [[w * 0.42, 0.5], [w * 0.5, 0.15], [w * 0.58, -0.3]]) { const x1 = x0 + bend * 90, y1 = h * 0.22; g.beginPath(); g.moveTo(w * 0.5, h * 0.88); g.quadraticCurveTo(x0, h * 0.5, x1, y1); g.stroke();
      for (let k = 0; k < 7; k++) { const t = k / 7, x = x1 + (x0 - x1) * t * 0.5, y = y1 + t * 70; for (const sx of [-1, 1]) { g.save(); g.translate(x + sx * 6, y); g.rotate(sx * 0.5); g.beginPath(); g.ellipse(0, 0, 4, 9, 0, 0, 7); g.fill(); g.restore(); } }
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + bend * 8, y1 - 26); g.stroke(); }
    g.beginPath(); g.moveTo(w * 0.5, h * 0.7); g.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.24, h * 0.45); g.stroke(); });
  return { rubble, brickRubble, bricks, river, gelosia, awning, sunGate, wheatGate };
}

// ======================================================================== costruzione
export function buildTitoLivioB(ctx) {
  const { kit, col, canvasTex } = ctx;
  const K = tlKit(ctx, { ids: TB, hgt: HGT, presets: OW, seed: 9311 });
  const { o, rnd, tp, ow, T, tree, bush, car, done, segCol, face, seg, runR, colR, cladG, oldWall, grateWin, roll, conPole, slimLamp, pot } = K;
  const tx = { ...tlTextures(canvasTex), ...tbTextures(canvasTex) };
  const sx = (t, a, b) => [t(a), t(b)].sort((p, q) => p - q);
  // muro vecchio su una parte della facciata (x0..x1): le colature seguono i vani della parte
  const owPart = (x0, x1, y0, y1, hs, key) => cladG(kit.base, x0, x1, y0, y1, ow(key, x1 - x0, y1, hs.map(([a, b, c, d]) => [Math.min(a, b) - x0, Math.max(a, b) - x0, c, d])), hs, 0.012, x1 - x0, y1);
  // muro a texture ripetuta (sassi, mattoni) coi vani scoperti
  const texWall = (Lf, y0, y1, hs, map, s = 2.0) => cladG(kit.base, 0, Lf, y0, y1, map, hs, 0.012, s, s);
  // tetto a una falda: piano che scende verso il lato i (gronda a hE sul filo, +k per metro verso l'interno); muri compresi
  const monoRoof = (P, i, hE, k, op = {}) => {
    const F = framesOf(P), e = F[i], inv = e.M.clone().invert(), eave = op.eave ?? 0.35, back = op.back ?? 0.05, c = op.col ?? '#a4583c', mat = op.mat ?? 'roof', st = op.step ?? 0.2;
    const loc = (x, y) => { const v = new THREE.Vector3(x, 0, -y).applyMatrix4(inv); return [v.x, v.z]; }, hz = (z) => hE - k * z;
    const L = P.map(([x, y]) => loc(x, y));
    extrude(kit, P, 0, hE, op.wallMat ?? 'plaster', op.wall ?? '#d8d4ca');
    for (let j = 0; j < P.length; j++) { if (j === i) continue; const f = F[j], a = new THREE.Vector3(0, 0, 0).applyMatrix4(f.M), b = new THREE.Vector3(f.L, 0, 0).applyMatrix4(f.M);
      const h0 = hz(loc(a.x, -a.z)[1]), h1 = hz(loc(b.x, -b.z)[1]); if (Math.max(h0, h1) - hE < 0.02) continue;
      kit.base = f.M; kit.prism(op.wallMat ?? 'plaster', op.wall ?? '#d8d4ca', [[0, hE], [f.L, hE], [f.L, h1], [0, h0]], -0.3, 0); }
    kit.base = e.M; const xs = L.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let x = x0 - 0.2, n = 0; x < x1 + 0.2; x += st, n++) { const xc = Math.min(x1 - 0.01, Math.max(x0 + 0.01, x + st / 2)), zs = [];
      for (let j = 0; j < L.length; j++) { const [ax, az] = L[j], [bx, bz] = L[(j + 1) % L.length]; if ((ax - xc) * (bx - xc) <= 0 && ax !== bx) zs.push(az + (bz - az) * (xc - ax) / (bx - ax)); }
      if (zs.length < 2) continue; const zT = Math.min(...zs) - back, zB = Math.max(...zs) + eave, th = n % 2 ? 0.04 : 0.065, cc = n % 2 ? shade(c, op.rib ?? 0.86) : c;
      slope(kit, mat, cc, x, x + st, zT, hz(zT) + 0.05, zB, hz(zB) + 0.05, th);
      if (x < x0 + st - 0.2 || x + st > x1 + 0.2 - st) slope(kit, 'matte', op.fascia ?? shade(c, 0.7), x, x + 0.05, zT, hz(zT), zB, hz(zB), 0.2); } // scossaline di testa
    if (op.gutter !== false) { const g = new THREE.CylinderGeometry(0.06, 0.06, e.L + 0.3, 8, 1, true); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, op.gutter ?? '#7a5a46', e.L / 2, hz(eave) - 0.04, eave + 0.04); }
    if (op.soffit) kit.box('matte', op.soffit, -0.1, e.L + 0.1, hz(eave) - 0.02, hz(eave) + 0.0, 0, eave); // intradosso chiaro
    I(kit); return hz;
  };
  // graticcio di legno a rombi fra x0 e x1, y0..y1 (terna già impostata)
  const lattice = (x0, x1, y0, y1, c = WOOD, z = 0, stp = 0.24) => {
    for (const [a, b] of [[y0, y0 + 0.05], [y1 - 0.05, y1]]) kit.box('matte', c, x0, x1, a, b, z - 0.02, z + 0.02);
    for (const sg of [1, -1]) for (let cc = -(y1 - y0); cc < x1 - x0 + (y1 - y0); cc += stp) { // rette y - y0 = sg*(x - x0 - cc)
      const pts = []; for (const x of [x0, x1]) { const y = y0 + sg * (x - x0 - cc); if (y >= y0 && y <= y1) pts.push([x, y]); }
      for (const y of [y0, y1]) { const x = x0 + cc + (y - y0) / sg; if (x >= x0 && x <= x1) pts.push([x, y]); }
      if (pts.length < 2) continue; const [p, q] = pts, len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 0.05) continue;
      const g = new THREE.BoxGeometry(len, 0.035, 0.016); g.rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])); geo(kit, 'matte', g, sg > 0 ? c : shade(c, 0.9), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z + (sg > 0 ? 0.01 : -0.01)); }
  };
  // tenda da sole a righe a caduta: dal muro (yTop) sporge per depth scendendo di drop, con la mantovana
  const awn = (x0, x1, yTop, drop, depth) => { const len = Math.hypot(drop, depth), w = x1 - x0, a = -Math.atan2(depth, drop);
    const Ms = kit.base.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, yTop - drop / 2, depth / 2)).multiply(new THREE.Matrix4().makeRotationX(a));
    tp(Ms, 0, 0, 0, w, len, tx.awning, { double: true }); tp(kit.base, (x0 + x1) / 2, yTop - drop - 0.1, depth + 0.005, w, 0.2, tx.awning, { double: true });
    for (const x of [x0 + 0.03, x1 - 0.03]) { const g = new THREE.BoxGeometry(0.025, 0.025, len); g.rotateX(Math.atan2(drop, depth)); geo(kit, 'metal', g, '#8a8c8e', x, yTop - drop / 2 - 0.03, depth / 2); }
    kit.box('metal', '#6a6c6e', x0, x1, yTop - 0.06, yTop + 0.06, 0, 0.12); kit.box('metal', '#8a8c8e', x0, x1, yTop - drop - 0.03, yTop - drop, depth - 0.02, depth + 0.02); };
  // ringhiera lungo z (fianco di un balcone) alla quota x
  const zRail = (x, z0, z1, y, h, c) => { kit.box('metal', c, x - 0.022, x + 0.022, y + h - 0.045, y + h, z0, z1); kit.box('metal', c, x - 0.012, x + 0.012, y + 0.06, y + 0.09, z0, z1);
    for (let z = z0 + 0.06; z < z1 - 0.03; z += 0.12) kit.box('metal', c, x - 0.012, x + 0.012, y + 0.06, y + h - 0.03, z - 0.012, z + 0.012); };
  const L3 = (s, l) => onR(RB2, s, l);
  const tanA = (s) => { const q = RB2.C.at(s); return Math.atan2(-q.nx, q.ny); }; // direzione della strada (x locale lungo s, z a destra)

  // ==================================================== T29: casa arancione, casa vecchia grigia, fienile in sassi
  {
    const PO = [[21.9, -602.26], [24.5, -602.68], [23.29, -610.3], [21.1, -610.0], [20.6, -610.0]], HO = 5.6, OR = '#d8955a'; // arretrata di 3 m dietro la tettoia (foto b07)
    const PG = [[24.97, -599.72], [30.4, -600.6], [30.1, -602.4], [28.6, -611.25], [23.29, -610.3]], HG = 8.2;
    const PB = [[30.1, -602.4], [33.9, -603.0], [33.8, -603.5], [34.4, -603.7], [33.1, -611.5], [32.6, -611.4], [32.5, -611.9], [28.6, -611.25]], HB = 7.2;
    // casa vecchia a tre piani col colmo parallelo alla via
    extrude(kit, PG, 0, HG, 'plaster', '#c8c4b8');
    roof(kit, PG, HG + 0.45 * 0.42, { ob: obF(frame([24.97, -599.72], -0.1606), -0.05, 5.5, -10.65, 0), gable: true, eave: 0.45, pitch: 0.42, col: '#8a5a48', fascia: '#5a4434', fasciaH: 0.2, gutter: '#6a4a3a', soffit: '#b8b2a4', wall: '#c8c4b8' });
    face(PG, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sulla via, t da ovest: porta col cancelletto, canna fumaria, due colonne di finestre
      { const x = t(0.95); Op.hole(x, 0.05, 1.0, 2.2); kit.box('dark', '#141210', x - 0.5, x + 0.5, 0.05, 2.25, 0.001, 0.005); sdoor(kit, x, 0.05, 0.94, 2.15, '#4a3426', { panels: true, z: -0.02, step: null });
        for (let xx = x - 0.42; xx < x + 0.45; xx += 0.1) kit.box('metal', IRON, xx - 0.01, xx + 0.01, 0.08, 2.2, 0.03, 0.05); for (const y of [0.12, 1.1, 1.6, 2.15]) kit.box('metal', IRON, x - 0.48, x + 0.48, y - 0.02, y + 0.02, 0.025, 0.055);
        for (let k = 0; k < 4; k++) { const tr = new THREE.TorusGeometry(0.1, 0.012, 4, 12); geo(kit, 'metal', tr, IRON, x - 0.33 + k * 0.22, 1.35, 0.04); }
        for (const s of [-1, 1]) kit.box('matte', '#b8b2a4', x + s * 0.55 - 0.07, x + s * 0.55 + 0.07, 0.0, 2.32, 0, 0.06); kit.box('matte', '#b8b2a4', x - 0.62, x + 0.62, 2.25, 2.36, 0, 0.07);
        kit.box('matte', '#b0aa9c', x - 0.65, x + 0.65, -0.05, 0.08, 0, 0.35); }
      for (const [u, ground] of [[0.95, false], [3.05, true], [4.7, true]]) { Op.wd(t(u), 3.45, 0.85, 1.3, BRS, u !== 3.05, { frame: '#d8d2c4', sill: '#b8b2a4' }); Op.plain(t(u), 6.45, 0.55, 0.62, { frame: '#cfc9bc', sill: '#b8b2a4', mull: 0 });
        if (ground) Op.wd(t(u), 0.9, 0.8, 1.2, BRS, true, { frame: '#d8d2c4', sill: '#b8b2a4' }); }
      { const [a, b] = sx(t, 1.75, 2.3); kit.box('plaster', '#c4c0b4', a, b, 0, HG + 2.0, 0, 0.38); tp(kit.base, (a + b) / 2, (HG + 2.0) / 2, 0.385, b - a, HG + 2.0, ow('t29w', b - a, HG + 2.0, []));
        kit.box('matte', '#9a948a', a - 0.08, b + 0.08, HG + 2.0, HG + 2.08, -0.08, 0.46); kit.box('dark', '#2a2622', a + 0.08, b - 0.08, HG + 1.55, HG + 1.95, 0.38, 0.386); } // canna fumaria in facciata
      pipe(kit, t(Lf - 0.12), 0, HG, '#6a5a4c', 0.08); kit.box('metal', '#8a8c8c', t(2.6) - 0.015, t(2.6) + 0.015, 2.4, HG - 0.2, 0.02, 0.04);
      owPart(0, 3.9, 0, HG, hs, 't29w'); owPart(3.9, Lf, 0, HG, hs, 't29g'); });
    face(PG, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [1.5, 3.9]) { Op.wd(t(u), 0.9, 0.8, 1.15, BRS, true); Op.wd(t(u), 3.5, 0.8, 1.2, BRS, u > 2); Op.plain(t(u), 6.4, 0.5, 0.6, { frame: '#cfc9bc', mull: 0 }); } oldWall(Lf, HG, hs, 't29g'); });
    face(PG, 1, (t, Lf) => { oldWall(Lf, HG, [], 't29g'); });
    face(PG, 4, (t, Lf) => { owPart(0, Lf, HO, HG, [], 't29g'); owPart(7.72, Lf, 0, HO, [], 't29g'); pipe(kit, t(Lf - 0.1), 0, HG, '#6a5a4c', 0.08); });
    face(PG, 2, (t, Lf) => { owPart(0, Lf, HB, HG, [], 't29g'); });
    // casa arancione a ovest, più bassa, con la tettoia scura sulla stradina
    extrude(kit, PO, 0, HO, 'plaster', OR);
    roof(kit, PO, HO + 0.45 * 0.4, { eave: 0.45, pitch: 0.4, col: '#a0583e', fascia: '#5a3a2a', fasciaH: 0.2, soffit: '#c88a58', gutter: '#5a3a2a', wall: OR });
    face(PO, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // nord, dietro la tettoia: finestra di sopra, porta sotto
      Op.wd(t(1.3), 3.3, 0.8, 1.2, '#5a3a28', false, { frame: '#e0d0b8' }); { const xd = t(1.5); Op.hole(xd, 0.05, 0.9, 2.1); sdoor(kit, xd, 0.05, 0.9, 2.1, '#5a3a28', { panels: true, frame: '#e0d0b8' }); }
      oldWall(Lf, HO, hs, 't29o');
      // tettoia scura a una falda fino al muretto, sui pali di legno
      slope(kit, 'matte', '#4a3428', -0.15, Lf + 0.05, 0, 2.6, 3.05, 2.15, 0.04); for (let x = -0.15; x < Lf; x += 0.16) slope(kit, 'matte', '#3a2a20', x, x + 0.05, 0, 2.62, 3.05, 2.17, 0.03);
      kit.box('matte', '#3e2c22', -0.15, Lf + 0.05, 2.02, 2.17, 2.95, 3.05); for (const x of [0.0, Lf - 0.1]) kit.box('matte', '#4a3428', x - 0.05, x + 0.05, 0, 2.1, 2.88, 2.98);
      kit.box('matte', '#8a6a4a', 0.2, 1.1, 0, 0.9, 0.05, 0.6); for (let k = 0; k < 6; k++) kit.box('matte', k % 2 ? '#6a4a30' : '#9a7a54', 0.22, 1.08, 0.12 + k * 0.13, 0.2 + k * 0.13, 0.6, 0.62); }); // catasta di legna
    face(PO, 4, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sulla stradina (t da sud)
      for (const u of [2.6, 5.6]) Op.wd(t(u), 3.3, 0.8, 1.2, '#5a3a28', u < 4, { frame: '#e0d0b8' }); Op.wd(t(2.6), 0.95, 0.8, 1.15, '#5a3a28', true, { frame: '#e0d0b8' });
      { const xd = t(5.8); Op.hole(xd, 0.05, 0.9, 2.1); sdoor(kit, xd, 0.05, 0.9, 2.1, '#5a3a28', { panels: true, frame: '#e0d0b8' }); }
      oldWall(Lf, HO, hs, 't29o'); });
    face(PO, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.wd(t(1.1), 3.3, 0.7, 1.1, '#5a3a28', true); oldWall(Lf, HO, hs, 't29o'); });
    chimney(kit, 21.7, -607.6, HO, HO + 2.3, { w: 0.45, d: 0.45, col: '#d08c58', style: 'cotto', cap: '#9a5040' });
    // fienile in sassi a est: gelosia in alto, finestrella con lo scuro, timpano est chiuso in lamiera arrugginita
    extrude(kit, PB, 0, HB, 'matte', '#8e887c');
    roof(kit, PB, HB + 0.4 * 0.42, { ob: obF(frame([30.1, -602.4], -0.1566), -0.1, 4.45, -9.0, 0), gable: true, eave: 0.4, pitch: 0.42, col: '#9a5a44', fascia: '#5a4a3e', fasciaH: 0.16, gutter: '#5a4a3e', soffit: '#8a8478', wall: '#8e887c' });
    face(PB, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sulla via, t da ovest
      { const [a, b] = sx(t, 1.9, 3.65); hs.push([a, b, 5.3, 6.6]); tp(kit.base, (a + b) / 2, 5.95, 0.014, b - a, 1.3, tx.gelosia); kit.box('matte', '#8a5a44', a - 0.06, b + 0.06, 5.22, 5.3, 0, 0.05); }
      Op.wd(t(3.0), 0.95, 0.55, 0.75, BRS, true, { frame: '#a49c8e', sill: '#8e887c' });
      texWall(Lf, 0, HB, hs, tx.rubble);
      for (let y = 0.1, k = 0; y < HB - 0.2; y += 0.28, k++) { const [a, b] = sx(t, Lf - (k % 2 ? 0.45 : 0.3), Lf); kit.box('matte', '#9a5a44', a, b, y, y + 0.22, 0, 0.03); } // cantonali di mattoni
      for (const [u, y] of [[0.5, 2.1], [1.6, 3.4], [3.3, 4.0]]) { const [a, b] = sx(t, u, u + 0.5); kit.box('matte', '#a0604a', a, b, y, y + 0.28, 0, 0.022); } });
    face(PB, 3, (t, Lf) => { // est, sopra il tetto dell'annesso T31: sassi e poi la lamiera arrugginita fino al timpano
      texWall(Lf, 2.1, HB, [[Math.min(t(3.9), t(Lf)), Math.max(t(3.9), t(Lf)), 5.6, HB]], tx.rubble); { const [a, b] = sx(t, 3.9, Lf); tp(kit.base, (a + b) / 2, (5.6 + HB) / 2, 0.014, b - a, HB - 5.6, tx.rustSheet); }
      const ua = 0.26, ub = 0.2, um = 3.89, yt = (u) => HB + (u < um ? ua + (1.89 - ua) * u / um : 1.89 - (1.89 - ub) * (u - um) / (Lf - um));
      kit.prism('matte', '#8e887c', [[t(0), HB], [t(um), HB], [t(um), yt(um)], [t(0), yt(0)]], 0.06, 0.1); kit.prism('matte', '#94583a', [[t(um), HB], [t(Lf), HB], [t(Lf), yt(Lf)], [t(um), yt(um)]], 0.06, 0.1);
      for (let u = um + 0.05; u < Lf; u += 0.16) kit.box('matte', u % 0.32 < 0.16 ? '#7a4a30' : '#a8683e', t(u) - 0.025, t(u) + 0.025, 5.6, yt(u) - 0.04, 0.1, 0.115); });
    face(PB, 6, (t, Lf) => { texWall(Lf, 0, HB, [], tx.rubble); });
    for (const i of [1, 2, 4, 5]) face(PB, i, (t, Lf) => { texWall(Lf, 0, HB, [], tx.rubble); });
    face(PB, 7, (t, Lf) => { texWall(Lf, HG - 0.2, HG, [], tx.rubble); });
    done('T29', [PO, PG, PB]);
    // davanti: muretto coi graticci di legno marrone, pilastrini, cancelletto in ferro davanti alla porta, ghiaia, alberello
    const sW = 9.2, sE = 22.4, sGa = 16.75, sGb = 17.9, OF = -2.9;
    const Q0 = [22.4, -599.3], QW = L3(sW, OF), QE = L3(sE, OF), QB = [30.1, -602.4];
    surface(o, [QW, ...[11, 14, 18, 21].map((s) => L3(s, OF)), QE, QB, [30.4, -600.6], [24.97, -599.72], Q0], 'gravel', 0.066);
    const fenceL = ({ L }) => { kit.box('matte', '#a49c8e', 0, L, 0, 0.5, -0.12, 0.12); kit.box('matte', '#b4ac9e', -0.02, L + 0.02, 0.5, 0.55, -0.14, 0.14);
      const n = Math.max(1, Math.round(L / 1.9)), w = L / n; for (let k = 0; k <= n; k++) { kit.box('matte', '#a8a092', k * w - 0.1, k * w + 0.1, 0, 1.25, -0.1, 0.1); kit.box('matte', '#b8b0a2', k * w - 0.12, k * w + 0.12, 1.25, 1.3, -0.12, 0.12); }
      for (let k = 0; k < n; k++) lattice(k * w + 0.1, (k + 1) * w - 0.1, 0.57, 1.18, '#5e4432', 0, 0.16); };
    seg(QW, Q0, fenceL); segCol(QW, Q0, 0.14, 1.4); // lungo la stradina
    runR(RB2, sW, sGa, OF, fenceL); runR(RB2, sGb, sE, OF, fenceL); colR(RB2, sW, sGa, OF, 0.14, 1.4); colR(RB2, sGb, sE, OF, 0.14, 1.4);
    seg(QE, QB, fenceL); segCol(QE, QB, 0.14, 1.4);
    runR(RB2, sGa, sGb, OF, ({ L }) => { for (let x = 0.1; x < L - 0.06; x += 0.11) kit.box('metal', IRON, x - 0.011, x + 0.011, 0.06, 1.3, -0.011, 0.011); for (const y of [0.1, 0.75, 1.26]) kit.box('metal', IRON, 0.04, L - 0.04, y, y + 0.035, -0.015, 0.015);
      for (let k = 0; k < 3; k++) { const tr = new THREE.TorusGeometry(0.11, 0.01, 4, 12); geo(kit, 'metal', tr, IRON, 0.25 + k * (L - 0.5) / 2, 1.02, 0); } });
    tree('broad', ...L3(19.3, -4.35), 3.1, 0.55, '#5a6a3e', 0.5); // alberello potato a palla davanti alla casa
    bush(...L3(12.3, -4.6), 0.9, 0.7, '#4f6a34'); bush(...L3(21.3, -3.7), 0.8, 0.6, '#5a7a3a');
    pot(...L3(18.3, -5.6), 0.22, 0.3, '#2e6a3a', 'box'); // tubo da giardino arrotolato sul vaso verde
  }

  // ==================================================== T31: annesso in sassi e mattoni col tetto a una falda verso la via
  {
    const P = [[34.4, -603.7], [41.4, -610.3], [41.0, -613.0], [33.1, -611.5]], W = '#8e7c68';
    monoRoof(P, 0, 2.2, 0.3, { eave: 0.35, col: '#a4583c', wall: W, wallMat: 'matte', gutter: '#7a5a46' }); // gronda bassa: dalla via si vede tutta la falda (foto b10)
    face(P, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sulla via (t da ovest)
      grateWin(Op, t(2.6), 1.15, 0.55, 0.6, { frame: '#e8e4da', bar: '#3a3634' }); grateWin(Op, t(6.9), 0.85, 0.65, 0.75, { frame: '#e8e4da', bar: '#3a3634' });
      texWall(Lf, 0, 2.2, hs, tx.brickRubble); kit.box('matte', '#a05a44', 0, Lf, 0, 0.3, 0, 0.03); // zoccolo di mattoni
      pipe(kit, t(Lf - 0.15), 0, 2.15, '#7a5a46', 0.08); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); grateWin(Op, t(1.4), 1.0, 0.55, 0.6, { frame: '#e8e4da', bar: '#3a3634' }); texWall(Lf, 0, 2.2, hs, tx.brickRubble); }); // est sul bivio
    face(P, 2, (t, Lf) => { texWall(Lf, 0, 2.2, [], tx.rubble); });
    done('T31', [P]);
    // fra T31 e T33: pilastro in ciottoli coi due contatori bianchi e cancelletto a riccioli, pilastrino
    { const A = [41.15, -613.25], B = [42.95, -616.2]; seg(A, B, ({ L }) => {
        kit.box('matte', '#c4beb2', 0, 0.7, 0, 1.75, -0.3, 0.3); cladG(kit.base, 0, 0.7, 0, 1.75, tx.river, [], 0.301, 0.7, 0.7); cladG(kit.base, 0, 0.7, 0, 1.75, tx.river, [], -0.301, 0.7, 0.7);
        kit.box('matte', '#d8d4ca', -0.04, 0.74, 1.75, 1.82, -0.34, 0.34);
        for (const xx of [0.18, 0.52]) { kit.box('matte', '#f0eee8', xx - 0.15, xx + 0.15, 0.55, 1.15, -0.36, -0.3); kit.box('dark', '#3a3c3e', xx - 0.08, xx + 0.08, 0.95, 1.05, -0.365, -0.36); }
        kit.box('matte', '#c4beb2', L - 0.35, L, 0, 1.3, -0.18, 0.18); kit.box('matte', '#d8d4ca', L - 0.38, L + 0.03, 1.3, 1.36, -0.2, 0.2);
        const g0 = 0.75, g1 = L - 0.38; for (let x = g0 + 0.08; x < g1 - 0.05; x += 0.12) kit.box('metal', IRON, x - 0.01, x + 0.01, 0.05, 1.15, -0.01, 0.01); for (const y of [0.08, 1.12]) kit.box('metal', IRON, g0, g1, y, y + 0.03, -0.015, 0.015);
        for (let k = 0; k < 4; k++) { const tr = new THREE.TorusGeometry(0.09, 0.01, 3, 10, Math.PI * 1.5); tr.rotateZ(k % 2 ? 0 : Math.PI); geo(kit, 'metal', tr, IRON, g0 + 0.2 + k * (g1 - g0 - 0.4) / 3, 0.62, 0); } });
      segCol(A, B, 0.3, 1.8); }
    // sul ciglio a nord del fienile: armadietto grigio col tetto rosso e lampione sottile; lampione in fondo a T31
    { const [x, y] = L3(23.6, -3.1); kit.base = T(x, y, tanA(23.6));
      kit.box('matte', '#d8d6d0', -0.32, 0.32, 0, 1.25, -0.16, 0.16); kit.box('matte', '#b0302a', -0.35, 0.35, 1.25, 1.35, -0.19, 0.19); kit.box('dark', '#5a5c5e', -0.26, 0.26, 0.15, 1.1, -0.165, -0.16); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.32, 0.16, 0), 1.35); }
    slimLamp(...L3(24.7, -2.75), tanA(24.7) + Math.PI); slimLamp(...L3(37.3, -2.75), tanA(37.3) + Math.PI); // sbraccio verso la strada
  }

  // ==================================================== T33: casa rurale grigia scrostata col corpo basso in mattoni sul bivio
  {
    const TE = [[43.1, -616.5], [44.4, -621.8], [40.1, -622.9], [39.0, -617.36]];
    const TM = [[30.7, -619.1], [39.0, -617.36], [40.1, -622.9], [40.7, -625.2], [36.1, -626.3], [35.4, -623.8], [32.0, -624.6]], H = 6.4, F = frame([30.7, -619.1], 0.2066);
    extrude(kit, TM, 0, H, 'plaster', '#b6b1a6');
    roof(kit, TM, H + 0.4 * 0.42, { ob: obF(F, -0.05, 8.55, -5.7, 0), gable: true, eave: 0.4, pitch: 0.42, col: '#9a5a44', fascia: '#5a4a3e', fasciaH: 0.16, gutter: '#5a4a3e', soffit: '#a8a294', wall: '#b6b1a6' });
    roof(kit, TM, H - 0.3 + 0.35 * 0.4, { ob: obF(F, 3.6, 8.6, -8.25, -5.6, true), eave: 0.35, pitch: 0.4, col: '#a05e46', fascia: '#5a4a3e', fasciaH: 0.16, gutter: '#5a4a3e', wall: '#b6b1a6' });
    face(TM, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [1.8, 4.6, 7.2]) { Op.wd(t(u), 3.6, 0.8, 1.2, BRS, u > 4, { frame: '#d4cec0', sill: '#aaa496' }); if (u < 7) Op.wd(t(u), 0.95, 0.8, 1.15, BRS, true, { frame: '#d4cec0', sill: '#aaa496' }); }
      { const xd = t(6.2); Op.hole(xd, 0.05, 0.95, 2.1); sdoor(kit, xd, 0.05, 0.95, 2.1, '#5a3e2c', { panels: true, frame: '#d4cec0' }); }
      pipe(kit, t(0.2), 0, H, '#6a5a4c', 0.08); oldWall(Lf, H, hs, 't33'); });
    face(TM, 1, (t, Lf) => { texWall(Lf, 2.4, 5.2, [], tx.rubble); tp(kit.base, Lf / 2, (5.2 + H) / 2, 0.014, Lf, H - 5.2, tx.rustSheet); kit.prism('matte', '#94583a', [[0, H], [Lf, H], [Lf / 2, H + 1.2]].map(([x, y]) => [t(x), y]), 0.1, 0.15);
      for (let u = 0.1; u < Lf - 0.05; u += 0.16) kit.box('matte', u % 0.32 < 0.16 ? '#7a4a30' : '#a8683e', t(u) - 0.025, t(u) + 0.025, 5.2, H + 1.2 * (1 - Math.abs(u - Lf / 2) / (Lf / 2)) - 0.05, 0.15, 0.165); });
    face(TM, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.wd(t(2.3), 3.4, 0.75, 1.1, BRS, true); Op.wd(t(2.3), 0.95, 0.75, 1.1, BRS, true); oldWall(Lf, H - 0.3, hs, 't33'); });
    for (const i of [2, 4, 5]) face(TM, i, (t, Lf) => { oldWall(Lf, H - 0.3, [], 't33'); });
    face(TM, 6, (t, Lf) => { owPart(0, Lf, 5.6, H, [], 't33'); });
    // corpo basso in mattoni sul bivio col tetto a una falda
    monoRoof(TE, 3, 2.5, 0.3, { eave: 0.35, col: '#a65c40', wall: '#a8705a', wallMat: 'matte', gutter: '#6a4a3a' }); // falda verso nord sulla portafinestra (foto b10)
    face(TE, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); grateWin(Op, t(1.6), 1.15, 0.7, 0.75, { frame: '#ece8de', bar: '#3a3634' }); grateWin(Op, t(4.0), 1.15, 0.6, 0.7, { frame: '#ece8de', bar: '#3a3634' });
      texWall(Lf, 0, 2.5, hs, tx.bricks, 2.4); });
    face(TE, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); // nord verso T31: portafinestra con la ringhiera sulla lastra bianca
      const x = t(2.6); Op.hole(x, 0.18, 0.95, 2.1); sdoor(kit, x, 0.18, 0.95, 2.1, '#5a3a24', { glazed: true, frame: '#e8e4da', step: null });
      kit.box('matte', '#ecebe6', x - 0.8, x + 0.8, 0.0, 0.18, 0, 0.6); kit.box('matte', '#dcdad4', x - 0.82, x + 0.82, 0.16, 0.2, 0.55, 0.64);
      rail(kit, x - 0.76, x + 0.76, 0.2, 0.56, 0.95, IRON, 'bars'); zRail(x - 0.76, 0, 0.56, 0.2, 0.95, IRON); zRail(x + 0.76, 0, 0.56, 0.2, 0.95, IRON);
      texWall(Lf, 0, 2.5, hs, tx.brickRubble); pipe(kit, t(Lf - 0.15), 0, 2.45, '#6a4a3a', 0.08); });
    face(TE, 1, (t, Lf) => { texWall(Lf, 0, 2.5, [], tx.brickRubble); });
    done('T33', [TE, TM]);
    // corte in porfido verso il bivio e la stradina di servizio
    const sJ = RB2.S[2];
    surface(o, [[41.4, -610.3], L3(36.4, -2.35), L3(40, -2.35), L3(44, -2.35), L3(sJ - 1.2, -2.35), onR(RS, 2.2, -1.85), onR(RS, 5.0, -1.85), [44.4, -621.8], [43.1, -616.5], [41.0, -613.0]], 'porfido', 0.068);
    // cortile interno fra T29, T33, o5676, o6073: orto e ghiaia
    surface(o, [[21.1, -610.0], [32.5, -611.9], [33.1, -611.5], [41.0, -613.0], [43.1, -616.5], [30.7, -619.1], [26.1, -619.7], [24.7, -626.2]], 'grass', 0.064);
    surface(o, [[25.2, -612.0], [29.6, -612.6], [29.0, -617.6], [25.6, -617.4]], 'soil', 0.067);
    bush(28.4, -614.6, 1.4, 1.1, '#4f7a34'); tree('broad', 34.6, -615.4, 5.2, 0.8, '#5f8a3a', 0.6); bush(38.8, -614.9, 1.0, 0.9, '#5a8a3a');
  }

  // ==================================================== o5676 fienile in sassi, o4944 annesso basso, o6073 casa vecchia sulla stradina
  {
    const P = [[31.9, -626.2], [27.8, -627.1], [26.1, -619.7], [30.0, -618.8], [30.2, -619.3], [30.7, -619.1], [32.0, -624.6], [31.4, -624.7]], H = 5.8;
    extrude(kit, P, 0, H, 'matte', '#8e887c');
    roof(kit, P, H + 0.4 * 0.42, { gable: true, eave: 0.4, pitch: 0.42, col: '#9a5a44', fascia: '#5a4a3e', fasciaH: 0.16, gutter: '#5a4a3e', soffit: '#8a8478', wall: '#8e887c' });
    face(P, 2, (t, Lf) => { const [a, b] = sx(t, 0.6, 3.2), hs = [[a, b, 0, 2.6]];
      kit.box('dark', '#1a1612', a, b, 0, 2.6, 0.001, 0.004); for (const [p, q] of [[a, (a + b) / 2 - 0.02], [(a + b) / 2 + 0.02, b]]) { kit.box('matte', '#6a4a30', p, q, 0, 2.55, 0.004, 0.04); for (let x = p + 0.12; x < q - 0.05; x += 0.14) kit.box('matte', '#5a3e28', x - 0.01, x + 0.01, 0, 2.55, 0.04, 0.046); }
      kit.box('matte', '#7a5a40', a - 0.1, b + 0.1, 2.6, 2.75, 0, 0.08); texWall(Lf, 0, H, hs, tx.rubble); });
    for (const i of [0, 1, 7]) face(P, i, (t, Lf) => { texWall(Lf, 0, H, [], tx.rubble); });
    done('o5676', [P]);
  }
  {
    const P = [[22.4, -626.7], [24.7, -626.2], [25.6, -630.2], [28.5, -629.7], [29.6, -635.8], [24.6, -636.8]], H = 2.9;
    extrude(kit, P, 0, H, 'plaster', '#b0ada4'); extrude(kit, P, H, H + 0.1, 'matte', '#9a9890');
    for (const i of [1, 2, 3]) face(P, i, (t, Lf) => { const hs = [], Op = opn(kit, hs); if (i === 3) { const x = t(2.4); Op.hole(x, 0, 2.2, 2.1); kit.box('metal', '#7a7e80', x - 1.1, x + 1.1, 0, 2.1, 0, 0.03); for (let y = 0.15; y < 2.1; y += 0.15) kit.box('metal', '#6a6e70', x - 1.08, x + 1.08, y - 0.01, y + 0.01, 0.03, 0.04); }
      kit.box('matte', '#8a8880', 0, Lf, H - 0.05, H + 0.15, 0, 0.12); oldWall(Lf, H, hs, 'grey'); });
    done('o4944', [P]);
  }
  {
    const P = [[24.7, -626.2], [15.7, -628.0], [14.7, -622.9], [18.3, -622.2], [15.6, -609.2], [20.8, -609.0], [20.6, -610.0], [21.1, -610.0]], H = 8.8, CW = '#d4cbb6';
    extrude(kit, P, 0, H, 'plaster', CW);
    roof(kit, P, H + 0.45 * 0.42, { ob: obF(frame([15.6, -609.2], -1.7759), 0, 18.6, -6.0, 0.2), gable: true, eave: 0.45, pitch: 0.42, col: '#8e5a46', fascia: '#5a4434', fasciaH: 0.2, gutter: '#6a4a3a', soffit: '#c8c0ac', wall: CW });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); // ovest sulla stradina (t da sud)
      for (const u of [1.6, 4.6, 7.9, 11.2]) { Op.wd(t(u), 3.4, 0.8, 1.25, BRS, u === 7.9, { frame: '#e4dccb', sill: '#bcb4a2' }); Op.plain(t(u), 6.3, 0.6, 0.75, { frame: '#e4dccb', sill: '#bcb4a2', mull: 0 }); if (u !== 7.9) Op.wd(t(u), 0.95, 0.8, 1.2, BRS, true, { frame: '#e4dccb', sill: '#bcb4a2' }); }
      { const xd = t(7.9); Op.hole(xd, 0.05, 1.0, 2.2); sdoor(kit, xd, 0.05, 1.0, 2.2, '#5a3e2c', { panels: true, frame: '#e4dccb' }); }
      pipe(kit, t(Lf - 0.15), 0, H, '#6a5a4c', 0.08); oldWall(Lf, H, hs, 'o6073'); });
    face(P, 4, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [1.4, 3.8]) { Op.wd(t(u), 3.4, 0.8, 1.25, BRS, true); Op.wd(t(u), 0.95, 0.8, 1.2, BRS, true); Op.plain(t(u), 6.3, 0.6, 0.75, { frame: '#e4dccb', mull: 0 }); } oldWall(Lf, H, hs, 'o6073'); });
    face(P, 7, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [4.0, 8.5, 12.8]) { Op.wd(t(u), 3.4, 0.8, 1.2, BRS, u > 8); Op.plain(t(u), 6.3, 0.6, 0.7, { frame: '#e4dccb', mull: 0 }); } oldWall(Lf, H, hs, 'o6073'); });
    for (const i of [0, 1, 2]) face(P, i, (t, Lf) => { oldWall(Lf, H, [], 'o6073'); });
    chimney(kit, 17.4, -614.0, H, 11.3, { w: 0.5, d: 0.5, col: '#cfc6b2', style: 'cotto', cap: '#8a5040' });
    done('o6073', [P]);
  }

  // ==================================================== T34 annesso grigio col tetto in lastre, muro sulla stradina, cancello ad arco
  {
    const P = [[46.9, -632.4], [43.1, -633.1], [42.2, -627.8], [46.6, -626.4]];
    monoRoof(P, 3, 3.1, 0.06, { eave: 0.25, col: '#bcbab2', mat: 'matte', rib: 0.9, step: 0.18, wall: '#a8a69e', gutter: '#8a8c8c' });
    for (let i = 0; i < 4; i++) face(P, i, (t, Lf) => { const hs = [], Op = opn(kit, hs); if (i === 3) { const x = t(3.0); Op.hole(x, 0.05, 0.95, 2.1); sdoor(kit, x, 0.05, 0.95, 2.1, '#6a6e70', { frame: '#8a8c8c' }); grateWin(Op, t(1.2), 1.1, 0.6, 0.6); }
      oldWall(Lf, 3.1, hs, 'rough'); });
    done('T34', [P]);
    // muro grigio alto 2 m lungo il lato ovest della stradina, col ritorno fino all'angolo di T33
    const s0 = 5.0, s1 = 18.5, s2 = 21.6, OF = -2.3, A0 = [44.4, -621.8], A1 = onR(RS, s0, OF);
    const mw = ({ L }) => { kit.box('plaster', '#a8a69e', 0, L, 0, 2.0, -0.1, 0.1); kit.box('matte', '#9a988f', -0.02, L + 0.02, 2.0, 2.06, -0.12, 0.12);
      cladG(kit.base, 0, L, 0, 2.0, ow('rough', L, 2.0, []), [], 0.112, L, 2.0); };
    seg(A0, A1, mw); segCol(A0, A1, 0.12, 2.0); runR(RS, s0, s1, OF, mw); colR(RS, s0, s1, OF, 0.12, 2.0);
    surface(o, [A0, A1, onR(RS, s1, OF - 0.1), [46.9, -634.4], [46.9, -632.4], [46.6, -626.4], [42.2, -627.8], [40.1, -622.9]], 'concrete', 0.067);
    // cancello in ferro battuto a due ante con la cima ad arco (più alta verso i pilastri) e i riccioli
    runR(RS, s1, s2, OF, ({ L }) => { for (const x of [0.2, L - 0.2]) { kit.box('plaster', '#a8a69e', x - 0.25, x + 0.25, 0, 2.3, -0.25, 0.25); kit.box('matte', '#9a988f', x - 0.29, x + 0.29, 2.3, 2.38, -0.29, 0.29); }
      const a = 0.45, b = L - 0.45, m = (a + b) / 2, hw = (b - a) / 2, top = (x) => 1.75 + 0.45 * ((x - m) / hw) ** 2;
      for (let x = a + 0.05; x < b - 0.03; x += 0.11) { const h = top(x); kit.box('metal', IRON, x - 0.012, x + 0.012, 0.06, h, -0.012, 0.012); const g = new THREE.ConeGeometry(0.025, 0.08, 4); geo(kit, 'metal', g, IRON, x, h + 0.04, 0); }
      for (const y of [0.1, 0.55, 1.2]) kit.box('metal', IRON, a, b, y, y + 0.04, -0.02, 0.02); kit.box('metal', IRON, m - 0.03, m + 0.03, 0.06, 1.8, -0.03, 0.03);
      for (let k = 0; k < 16; k++) { const x0 = a + 0.1 + k * (b - a - 0.2) / 15, x1 = Math.min(b, x0 + 0.13), y = top((x0 + x1) / 2) - 0.12, g = new THREE.BoxGeometry(x1 - x0, 0.03, 0.03); geo(kit, 'metal', g, IRON, (x0 + x1) / 2, y, 0); } // corrente ad arco
      for (let k = 0; k < 8; k++) { const tr = new THREE.TorusGeometry(0.11, 0.012, 3, 10, Math.PI * 1.5); tr.rotateZ(k % 2 ? 0 : Math.PI); geo(kit, 'metal', tr, IRON, a + 0.25 + k * (b - a - 0.5) / 7, 0.85, 0); } });
    colR(RS, s1, s2, OF, 0.25, 2.2);
  }

  // ==================================================== lato nord: cortile a ovest di T32, rimessa bianca, cancello scorrevole
  const pA = onR(RB, sOf(RB, 27.0, -589.5), 2.9), ON = 3.0, sG0 = 17.6, sG1 = 21.2;
  {
    const P1 = L3(sG0, ON);
    // muretto bianco con la ringhiera nera fino all'armadietto dei contatori
    const wfence = ({ L }) => { kit.box('plaster', '#ecebe6', 0, L, 0, 0.6, -0.12, 0.12); kit.box('matte', '#dcdad2', -0.02, L + 0.02, 0.6, 0.65, -0.14, 0.14);
      for (let x = 0.06; x < L - 0.03; x += 0.12) kit.box('metal', '#1e1e1e', x - 0.01, x + 0.01, 0.65, 1.45, -0.01, 0.01); for (const y of [0.72, 1.4]) kit.box('metal', '#1e1e1e', 0, L, y, y + 0.03, -0.012, 0.012);
      for (let x = 0; x <= L; x += 1.8) kit.box('metal', '#1e1e1e', x - 0.025, x + 0.025, 0.65, 1.48, -0.025, 0.025); };
    const PM = L3(sG0 - 1.1, ON);
    seg(pA, PM, wfence); segCol(pA, PM, 0.14, 1.45);
    seg(PM, P1, ({ L }) => { kit.box('matte', '#a05a44', 0, L, 0, 1.3, -0.3, 0.12); for (let y = 0.075; y < 1.3; y += 0.075) kit.box('matte', '#84483a', -0.005, L + 0.005, y - 0.01, y, -0.305, 0.125); // armadietto in mattoni
      kit.box('matte', '#d8d4ca', -0.04, L + 0.04, 1.3, 1.38, -0.34, 0.16); for (const [a, b] of [[0.1, L / 2 - 0.02], [L / 2 + 0.02, L - 0.1]]) { kit.box('matte', '#6a4630', a, b, 0.2, 1.15, 0.12, 0.15); kit.box('metal', '#c9cccf', b - 0.08, b - 0.05, 0.65, 0.75, 0.15, 0.17); } });
    segCol(PM, P1, 0.2, 1.4);
    // cancello scorrevole grigio a doghe fra i pilastri bianchi, lampeggiante sul pilastro ovest
    runR(RB2, sG0, sG1, ON, ({ L }) => { for (const x of [0.22, L - 0.22]) { kit.box('plaster', '#ecebe6', x - 0.22, x + 0.22, 0, 1.6, -0.22, 0.22); kit.box('matte', '#d8d6d0', x - 0.26, x + 0.26, 1.6, 1.68, -0.26, 0.26); }
      { const g = new THREE.CylinderGeometry(0.08, 0.09, 0.18, 12); geo(kit, 'glass', g, '#ff9a1a', 0.22, 1.77, 0); kit.box('matte', '#2e3133', 0.14, 0.3, 1.68, 1.7, -0.08, 0.08); }
      kit.box('metal', '#6a6e70', 0.46, L - 0.46, 0.06, 1.42, -0.025, 0.025); for (let y = 0.12; y < 1.4; y += 0.1) kit.box('metal', '#8a8e90', 0.48, L - 0.48, y, y + 0.055, 0.025, 0.035);
      kit.box('metal', '#5a5c5e', 0.0, L, 0, 0.04, -0.05, 0.05); kit.box('dark', '#2a2c2e', 0.14, 0.3, 1.1, 1.3, 0.22, 0.225); }); // citofono
    colR(RB2, sG0, sG1, ON, 0.22, 1.6);
    // il cortile: ghiaino bianco, aiuole di terra coi sassi, acero rosso, ulivi, agavi, palle di bosso; palo di cemento
    const sA = sOf(RB2, ...pA);
    surface(o, [pA, [27.2, -588.0], [29.5, -581.0], [30.4, -579.8], [39.4, -578.6], [40.3, -582.2], [33.1, -583.1], [34.3, -593.1], P1], 'whiteGravel', 0.067);
    surface(o, [L3(sA + 0.2, 3.95), L3(sG0 - 1.3, ON + 0.3), L3(sG0 - 1.6, 5.6), L3(sA + 1.2, 6.2)], 'soil', 0.07);
    for (let s = sA + 0.6; s < sG0 - 1.6; s += 0.55) { const [x, y] = L3(s, 5.4 + Math.sin(s) * 0.25); kit.base = T(x, y, rnd() * 3); kit.box('matte', '#e6e2d8', -0.2, 0.2, 0.06, 0.1, -0.14, 0.14); I(kit); } // sassi bianchi del vialetto
    tree('broad', ...L3(sA + 1.0, 4.6), 2.2, 0.5, '#a8302a', 0.45); // acero rosso
    tree('broad', ...L3(sA + 3.2, 4.4), 2.6, 0.4, '#8a9a6a', 0.62); tree('broad', ...L3(sG0 - 2.4, 4.3), 2.4, 0.38, '#8a9a6a', 0.62); // ulivi giovani
    for (const [s, l] of [[sA + 2.1, 3.7], [sA + 4.6, 3.6], [sG0 - 1.9, 3.7]]) bush(...L3(s, l), 0.55, 0.45, '#527f3a');
    for (const [s, l] of [[sA + 5.2, 4.0], [sG0 - 2.8, 3.6]]) pot(...L3(s, l), 0.24, 0.36, '#b5643c', 'agave');
    hedgeLine(kit, col, [30.8, -580.4], [35.8, -579.8], 1.5, 0.7, 'laurel'); bush(29.6, -583.0, 1.3, 1.0, '#4f7a34');
    conPole(...L3(14.9, 3.65), 9.2);
    car(31.6, -585.8, 0.12, '#b4b8bc', 'hatchback');
    // rimessa bianca bassa (non in mappa) con le finestre a grata e la gelosia sopra la basculante
    const P = [[29.6, -573.6], [38.6, -572.4], [39.4, -578.6], [30.4, -579.8]], H = 3.3;
    extrude(kit, P, 0, H, 'plaster', '#eeebe4'); col.addPolygon(P.map(([x, y]) => [x, -y]), H);
    roof(kit, P, H + 0.5 * 0.4, { eave: 0.5, pitch: 0.4, col: '#8a786c', fascia: '#e8e4da', fasciaH: 0.16, soffit: '#ecebe6', gutter: '#8a6a56', wall: '#eeebe4' });
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud (t da est)
      for (const u of [9.4, 7.5, 5.7]) grateWin(Op, t(u), 1.0, 1.25, 1.0, { frame: '#f0eee8', bar: '#e8e8e4' });
      { const [a, b] = sx(t, 0.6, 3.6); hs.push([a, b, 2.2, 3.1]); tp(kit.base, (a + b) / 2, 2.65, 0.014, b - a, 0.9, tx.gelosia); const xg = (a + b) / 2; Op.hole(xg, 0, 2.4, 2.05); kit.box('matte', '#ece8de', xg - 1.2, xg + 1.2, 0, 2.05, 0.0, 0.03); for (let y = 0.25; y < 2.0; y += 0.5) kit.box('matte', '#d8d4ca', xg - 1.18, xg + 1.18, y - 0.01, y + 0.01, 0.03, 0.04); }
      oldWall(Lf, H, hs, 'white2'); const [a, b] = sx(t, Lf - 0.7, Lf); kit.base = kit.base.clone(); hedgeBox(kit, a, b, 0, 2.9, 0, 0.35, 'ivy', { ends: [true, true] }); });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); grateWin(Op, t(3.0), 1.0, 1.0, 1.0, { frame: '#f0eee8', bar: '#e8e8e4' }); oldWall(Lf, H, hs, 'white2'); });
    chimney(kit, 33.0, -575.6, H, 6.0, { w: 0.5, d: 0.5, col: '#ecebe6', style: 'slab', cap: '#cfcac0' }); chimney(kit, 37.2, -575.0, H, 5.6, { w: 0.45, d: 0.45, col: '#ecebe6', style: 'cotto', cap: '#a8553c' });
  }

  // ==================================================== T32: casa bianca a due piani col tetto basso e la fascia grigio-verde
  {
    const P = [[37.1, -595.6], [36.7, -592.9], [34.3, -593.1], [33.1, -583.1], [40.3, -582.2], [41.8, -595.0]], H = 6.0, WH = '#ece6d6';
    extrude(kit, P, 0, H, 'plaster', WH);
    roof(kit, P, H + 0.9 * 0.3, { eave: 0.9, pitch: 0.3, col: '#6a5a52', fascia: '#4e5a54', fasciaH: 0.34, soffit: '#ece6d6', gutter: '#4e5a54', wall: WH });
    const RW = (Op, x, y, w, h, cl, o2 = {}) => roll(Op, x, y, w, h, ROLR, cl, { frame: '#f2f0ea', sill: '#d8d2c4', guide: '#c8c4ba', ...o2 });
    face(P, 5, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud, corpo avanzato (t da est)
      { const x = t(2.4); RW(Op, x, 0.9, 1.3, 1.3, 0.85); // finestra bombata con l'inferriata e la cassetta dei gerani
        for (let k = 0; k <= 10; k++) { const f = k / 10, xx = x - 0.72 + f * 1.44, z = 0.06 + Math.sin(f * Math.PI) * 0.26; kit.box('metal', IRON, xx - 0.011, xx + 0.011, 0.7, 2.3, z - 0.011, z + 0.011); }
        for (const y of [0.72, 1.5, 2.28]) for (let k = 0; k < 10; k++) { const f0 = k / 10, f1 = (k + 1) / 10, z0 = 0.06 + Math.sin(f0 * Math.PI) * 0.26, z1 = 0.06 + Math.sin(f1 * Math.PI) * 0.26, x0 = x - 0.72 + f0 * 1.44, x1 = x - 0.72 + f1 * 1.44, g = new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), 0.025, 0.02); g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); geo(kit, 'metal', g, IRON, (x0 + x1) / 2, y, (z0 + z1) / 2); }
        kit.box('matte', '#8a4a32', x - 0.55, x + 0.55, 0.78, 0.95, 0.06, 0.26); hedgeBox(kit, x - 0.56, x + 0.56, 0.92, 1.18, 0.05, 0.28, 'box', { ends: [true, true] });
        for (let k = 0; k < 8; k++) kit.box('leaf', k % 3 ? '#d8303a' : '#e85a6a', x - 0.5 + k * 0.14, x - 0.42 + k * 0.14, 1.1, 1.22, 0.15, 0.27); }
      RW(Op, t(2.4), 3.55, 1.3, 1.5, 0.9); lantern(kit, t(0.6), 2.35);
      pipe(kit, t(0.12), 0, H, '#4e5a54', 0.08);
      oldWall(Lf, H, hs, 'cream');
      // balcone del primo piano: soletta davanti al corpo avanzato e sopra la rientranza, ringhiera in ferro
      const [a, b] = sx(t, -0.3, Lf + 2.41), [ra, rb] = sx(t, Lf, Lf + 2.41);
      kit.box('matte', '#e2ddd0', a, b, 2.88, 3.06, 0, 1.0); kit.box('matte', '#e2ddd0', ra, rb, 2.88, 3.06, -2.73, 0); kit.box('matte', '#d4cebf', a, b, 2.86, 2.88, 0, 1.0);
      rail(kit, a + 0.03, b - 0.03, 3.06, 0.97, 1.0, '#5a5c5e', 'bars'); zRail(a + 0.03, -0.0, 0.97, 3.06, 1.0, '#5a5c5e'); zRail(b - 0.03, -2.73, 0.97, 3.06, 1.0, '#5a5c5e');
      // edera sullo spigolo sud-est fino alla gronda
      { const [p, q] = sx(t, -0.55, 0.25); hedgeBox(kit, p, q, 0, H + 0.3, -0.1, 0.45, 'ivy', { ends: [true, true] }); hedgeBox(kit, p - 0.25, q + 0.15, 0, 1.6, -0.2, 0.7, 'ivy', { ends: [true, true] }); } });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // fondo della rientranza (sud): porta con la tenda, portafinestra con la tenda
      const x = t(1.2); Op.hole(x, 0.05, 1.0, 2.2); sdoor(kit, x, 0.05, 1.0, 2.2, '#6a3e26', { glazed: true, frame: '#f2f0ea' });
      awn(x - 0.8, x + 0.8, 2.78, 0.62, 0.8);
      RW(Op, x, 3.1, 1.2, 2.2, 0.3, { sill: null }); awn(x - 0.85, x + 0.85, 5.6, 1.25, 0.55);
      lantern(kit, t(0.25), 2.2); oldWall(Lf, H, hs, 'cream'); });
    face(P, 0, (t, Lf) => { const hs = [], Op = opn(kit, hs); lantern(kit, t(1.4), 2.25); Op.plain(t(1.4), 3.7, 0.6, 1.1, { frame: '#f2f0ea', mull: 0 }); oldWall(Lf, H, hs, 'cream'); });
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); // ovest sul cortile (t da sud): 2x2 finestre rosso vino
      for (const u of [1.9, 5.2]) { RW(Op, t(u), 0.95, 1.15, 1.35, 0.7); RW(Op, t(u), 3.7, 1.15, 1.4, 0.85); }
      oldWall(Lf, H, hs, 'cream');
      for (const u of [1.9]) for (const d of [-0.3, 0.25]) { const v = new THREE.Vector3(t(u) + d, 0.88, 0.1).applyMatrix4(framesOf(P)[2].M); kit.base = T(v.x, -v.z); kit.box('matte', '#b5643c', -0.07, 0.07, 0.86, 0.98, -0.07, 0.07); hedgeBox(kit, -0.09, 0.09, 0.96, 1.16, -0.09, 0.09, 'box', { ends: [true, true] }); I(kit); } }); // vasetti sui davanzali
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [2.0, 5.2]) { RW(Op, t(u), 0.95, 1.0, 1.3, 0.6); RW(Op, t(u), 3.7, 1.0, 1.3, 0.5); } oldWall(Lf, H, hs, 'cream'); });
    face(P, 4, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [3.0, 9.6]) RW(Op, t(u), 3.7, 1.0, 1.3, 0.5); oldWall(Lf, H, hs, 'cream', 3.0, H); });
    chimney(kit, 38.4, -586.4, H + 1.0, 8.4, { w: 0.5, d: 0.5, col: '#e8e2d2', style: 'cotto', cap: '#6a5a52' }); antenna(kit, 36.8, -588.6, H + 1.2, 2.4);
    done('T32', [P]);
    // giardino davanti: ghiaino, aiuole, vasi a urna bianchi su colonnina; ringhiera grigia sul muretto fino alla rete verde
    const sF1 = 25.0, sP = 26.6;
    surface(o, [L3(sG1, ON), L3(23, ON), L3(sF1, ON), L3(sP, ON), [41.9, -595.1], [37.1, -595.6], [36.7, -592.9], [34.3, -593.1]], 'gravel', 0.068);
    surface(o, [L3(sG1 + 0.3, ON + 0.25), L3(sF1, ON + 0.25), L3(sF1, ON + 0.9), L3(sG1 + 0.3, ON + 0.9)], 'soil', 0.071);
    for (let s = sG1 + 0.5; s < sF1 - 0.2; s += 0.5) { const [x, y] = L3(s, ON + 0.55); kit.base = T(x, y); hedgeBox(kit, -0.22, 0.22, 0, 0.35, -0.22, 0.22, 'box', { ends: [true, true] }); for (let k = 0; k < 3; k++) kit.box('leaf', '#d8303a', -0.15 + k * 0.12, -0.08 + k * 0.12, 0.3, 0.4, -0.05, 0.05); I(kit); }
    for (const [x, y] of [[38.4, -596.9], [35.5, -594.3]]) { kit.base = T(x, y); kit.box('matte', '#ecebe6', -0.15, 0.15, 0, 0.55, -0.15, 0.15); const g = new THREE.CylinderGeometry(0.28, 0.16, 0.38, 14); g.translate(0, 0.74, 0); kit.add('matte', g, '#f0eee8'); hedgeBox(kit, -0.3, 0.3, 0.9, 1.25, -0.3, 0.3, 'box', { ends: [true, true] }); I(kit); }
    runR(RB2, sG1, sF1, ON, ({ L }) => { kit.box('matte', '#c4c0b6', 0, L, 0, 0.42, -0.12, 0.12); kit.box('matte', '#b4b0a6', -0.02, L + 0.02, 0.42, 0.46, -0.14, 0.14);
      for (let x = 0.06; x < L - 0.03; x += 0.12) kit.box('metal', '#5a5c5e', x - 0.01, x + 0.01, 0.46, 1.4, -0.01, 0.01); for (const y of [0.52, 1.36]) kit.box('metal', '#5a5c5e', 0, L, y, y + 0.03, -0.012, 0.012);
      for (let x = 0; x <= L; x += 2.0) kit.box('metal', '#5a5c5e', x - 0.025, x + 0.025, 0.46, 1.44, -0.025, 0.025); });
    colR(RB2, sG1, sF1, ON, 0.14, 1.4);
    // rete verde sul muretto fino alla colonnina dei contatori, e fra T32 e la corte di T36
    const mesh = ({ L }) => { kit.box('matte', '#c4c0b6', 0, L, 0, 0.3, -0.1, 0.1); for (let x = 0; x <= L + 0.01; x += Math.max(0.5, L / Math.max(1, Math.round(L / 2)))) kit.box('metal', '#3e5a3a', Math.min(x, L) - 0.02, Math.min(x, L) + 0.02, 0.3, 1.3, -0.02, 0.02);
      kit.box('glass', '#3e5a3a', 0, L, 0.32, 1.28, -0.004, 0.004); for (const y of [0.32, 0.8, 1.28]) kit.box('metal', '#3e5a3a', 0, L, y - 0.008, y + 0.008, -0.008, 0.008); };
    runR(RB2, sF1, sP, ON, mesh); colR(RB2, sF1, sP, ON, 0.12, 1.3);
    seg(L3(sP, ON + 0.1), [41.9, -595.15], mesh); segCol(L3(sP, ON + 0.1), [41.9, -595.15], 0.1, 1.3);
  }

  // ==================================================== T36: casa bassa bianca col tetto di coppi e gli scuri di legno
  const sP = 26.6, sK1 = 34.3;
  {
    const P = [[41.8, -595.0], [41.0, -588.2], [50.5, -586.6], [52.1, -596.6], [48.6, -597.0], [48.7, -598.1], [42.9, -599.1], [42.5, -594.9]], H = 3.0, WH = '#f0eee8';
    extrude(kit, P, 0, H, 'plaster', WH);
    { const F = frame([42.9, -599.1], 0.1708), ro = { eave: 0.75, pitch: 0.42, col: '#a8553c', fascia: '#5a4434', fasciaH: 0.2, soffit: '#e8e4da', gutter: '#7a5a46', wall: WH };
      roof(kit, P, H + 0.75 * 0.42, { ...ro, ob: obF(F, 0, 5.9, 0, 4.4) }); roof(kit, P, H + 0.75 * 0.42, { ...ro, ob: obF(F, -1.4, 9.4, 3.9, 12.6) }); }
    const SH = (Op, x, y, w = 0.85, h = 1.25) => Op.wd(x, y, w, h, '#8a5a30', false, { frame: '#f2f0ea', sill: '#d8d2c4' });
    face(P, 5, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud sulla corte (t da est)
      SH(Op, t(5.0), 0.95); SH(Op, t(3.75), 0.95);
      { const x = t(2.4); Op.hole(x, 0.05, 0.95, 2.2); sdoor(kit, x, 0.05, 0.95, 2.2, '#6a3e26', { glazed: true, frame: '#f2f0ea' }); }
      { const x = t(0.85); Op.hole(x, 0.05, 0.85, 2.1); sdoor(kit, x, 0.05, 0.85, 2.1, '#f2f0ea', { panels: true, frame: '#e0ddd4' }); }
      kit.box('matte', '#d8d4ca', 0, Lf, 0, 0.12, 0, 0.18); oldWall(Lf, H, hs, 'white');
      for (let u = 0.3; u < Lf - 0.2; u += 0.45) if (Math.abs(u - 2.4) > 0.6 && Math.abs(u - 0.85) > 0.5) { const e = framesOf(P)[5], v = new THREE.Vector3(t(u), 0, 0.3).applyMatrix4(e.M); pot(v.x, -v.z, 0.13, 0.2, rnd() < 0.5 ? '#b5643c' : '#8a5a3a', rnd() < 0.4 ? 'flowers' : 'box'); } });
    face(P, 6, (t, Lf) => { const hs = [], Op = opn(kit, hs); SH(Op, t(2.1), 0.95); oldWall(Lf, H, hs, 'white'); });
    face(P, 7, (t, Lf) => { oldWall(Lf, H, [], 'white'); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); SH(Op, t(3.0), 0.95); SH(Op, t(6.5), 0.95); oldWall(Lf, H, hs, 'white'); });
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); SH(Op, t(4.0), 0.95); oldWall(Lf, H, hs, 'white'); });
    chimney(kit, 46.0, -590.4, H + 1.4, 5.6, { w: 0.45, d: 0.45, col: '#ecebe6', style: 'cotto', cap: '#a8553c' }); antenna(kit, 48.0, -592.0, H + 1.5, 2.2);
    done('T36', [P]);
    // corte lastricata davanti a T36 e T38, colonnina grigia dei contatori, cancello scorrevole col sole e le spighe
    surface(o, [L3(sP, ON), [41.9, -595.15], [42.5, -594.9], [42.9, -599.1], [48.7, -598.1], [48.6, -597.0], [49.6, -601.1], L3(sK1, ON)], 'concrete', 0.068);
    surface(o, [[42.9, -599.1], [48.7, -598.1], [48.8, -599.0], [43.0, -600.0]], 'gravel', 0.071);
    { const [x, y] = L3(sP + 0.2, ON); kit.base = T(x, y); kit.box('metal', '#6a6e70', -0.2, 0.2, 0, 1.5, -0.15, 0.15); kit.box('dark', '#2a2c2e', -0.14, 0.14, 0.9, 1.3, -0.155, -0.15); kit.box('metal', '#8a8e90', -0.22, 0.22, 1.5, 1.55, -0.17, 0.17); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 1.5); }
    runR(RB2, sP + 0.4, sK1, ON, ({ L, i }) => { const n = Math.max(1, Math.round(L / 2.4)), w = L / n;
      for (let k = 0; k < n; k++) { const a = k * w + 0.03, b = (k + 1) * w - 0.03, m = (k + i) % 3 === 1 ? tx.sunGate : tx.wheatGate;
        kit.box('metal', '#2e3032', a, b, 0.06, 1.75, -0.03, 0.02); tp(kit.base, (a + b) / 2, 0.905, -0.031, b - a, 1.69, m, { rotY: Math.PI }); tp(kit.base, (a + b) / 2, 0.905, 0.021, b - a, 1.69, m); }
      kit.box('metal', '#5a5c5e', -0.1, L + 0.1, 0, 0.05, -0.06, 0.06); });
    colR(RB2, sP + 0.4, sK1, ON, 0.1, 1.75);
  }

  // ==================================================== T38: laboratorio bianco col tetto a una falda e le vetrate smerigliate
  {
    const P = [[52.7, -598.0], [53.3, -597.9], [54.8, -606.2], [51.0, -606.9], [48.6, -597.0], [52.1, -596.6]], WH = '#f0eee8';
    monoRoof(P, 3, 6.0, 0.12, { eave: 1.25, col: '#3a3a3a', mat: 'matte', rib: 0.92, step: 0.3, wall: WH, soffit: '#e8dcc0', fascia: '#262626', gutter: '#2a2a2a' });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); // ovest sulla corte (t da sud)
      { const x = t(6.6); Op.hole(x, 0.02, 2.2, 2.85); kit.box('dark', '#141618', x - 1.1, x + 1.1, 0.02, 2.87, 0.001, 0.004);
        for (const xx of [x - 1.1, x - 0.03, x + 1.05]) kit.box('metal', '#1e1e1e', xx, xx + 0.06, 0, 2.9, 0, 0.06); kit.box('metal', '#1e1e1e', x - 1.12, x + 1.12, 2.84, 2.92, 0, 0.06);
        for (const y of [0.9, 1.6, 2.2]) kit.box('metal', '#1e1e1e', x - 1.1, x + 1.1, y - 0.025, y + 0.025, 0, 0.05); kit.box('metal', '#1e1e1e', x - 1.1, x + 1.1, 0, 0.9, 0.004, 0.03);
        for (const xx of [x - 0.55, x + 0.55]) kit.box('metal', '#1e1e1e', xx - 0.02, xx + 0.02, 0.9, 2.84, 0, 0.04); kit.box('glass', '#3a4248', x - 1.06, x + 1.06, 0.9, 2.84, 0.004, 0.008); }
      for (const [u0, u1, n] of [[0.6, 3.4, 6], [4.0, 7.7, 7], [8.2, 9.9, 4]]) { const [a, b] = sx(t, u0, u1); hs.push([a, b, 3.3, 4.75]); kit.box('dark', '#2a2e30', a, b, 3.3, 4.75, 0.001, 0.004);
        const w = (b - a) / n; for (let k = 0; k < n; k++) kit.box('glass', '#c4c8c4', a + k * w + 0.04, a + (k + 1) * w - 0.04, 3.36, 4.69, 0.004, 0.012);
        for (let k = 0; k <= n; k++) kit.box('matte', '#f2f0ea', a + k * w - 0.04, a + k * w + 0.04, 3.3, 4.75, 0, 0.05); for (const [p, q] of [[3.26, 3.36], [4.69, 4.79]]) kit.box('matte', '#f2f0ea', a - 0.04, b + 0.04, p, q, 0, 0.06); }
      oldWall(Lf, 6.0, hs, 'white');
      // pensilina di coppi che prosegue quella della casa bassa
      slope(kit, 'roof', '#a8553c', 0, Lf, 0, 2.95, 0.85, 2.62, 0.05); for (let x = 0; x < Lf; x += 0.2) slope(kit, 'roof', '#94482f', x, x + 0.07, 0, 2.98, 0.85, 2.65, 0.03);
      kit.box('matte', '#4a3a30', 0, Lf, 2.5, 2.64, 0.82, 0.9);
      for (let u = 0.6; u < 5.2; u += 0.75) { const e = framesOf(P)[3], v = new THREE.Vector3(t(u), 0, 0.35).applyMatrix4(e.M); pot(v.x, -v.z, 0.2, 0.28, '#a85a38', rnd() < 0.5 ? 'flowers' : 'box'); } });
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud sul prato (t da est): grata bianca di aerazione, finestrella, rosa rampicante
      { const x = t(1.7); hs.push([x - 0.55, x + 0.55, 1.15, 2.35]); kit.box('dark', '#2a2c2e', x - 0.55, x + 0.55, 1.15, 2.35, 0.001, 0.004); for (let k = 0; k <= 8; k++) { const xx = x - 0.55 + k * 1.1 / 8; kit.box('matte', '#f2f0ea', xx - 0.025, xx + 0.025, 1.15, 2.35, 0, 0.05); } for (let k = 0; k <= 9; k++) { const y = 1.15 + k * 1.2 / 9; kit.box('matte', '#f2f0ea', x - 0.55, x + 0.55, y - 0.025, y + 0.025, 0, 0.05); } }
      Op.plain(t(2.9), 4.2, 0.45, 0.55, { frame: '#f2f0ea', mull: 0 }); oldWall(Lf, 6.0, hs, 'white');
      kit.box('matte', '#4a3a30', 0, Lf, 2.52, 2.6, 0, 0.08);
      { const [a, b] = sx(t, 0.45, 0.85); hedgeBox(kit, a, b, 0, 3.4, 0, 0.3, 'vine', { ends: [true, true] }); for (let k = 0; k < 9; k++) kit.box('leaf', '#d86a8a', a + rnd() * 0.35, a + rnd() * 0.35 + 0.07, 0.6 + k * 0.3, 0.68 + k * 0.3, 0.25, 0.32); } });
    face(P, 1, (t, Lf) => { oldWall(Lf, 6.2, [], 'white'); });
    antenna(kit, 53.0, -601.0, 6.6, 2.4);
    done('T38', [P]);
  }

  // ==================================================== prato fra T38 e la via, rete verde elettrosaldata, T39 casa rosa
  {
    const sT = 49.9, sE = 53.2, sD = 55.4, OF = 3.1;
    surface(o, [L3(sK1, ON), [49.6, -601.1], [51.0, -606.9], [54.8, -606.2], [55.9, -615.1], L3(sT, OF)], 'park', 0.066);
    const wmesh = ({ L }) => { kit.box('matte', '#c4c0b6', 0, L, 0, 0.35, -0.11, 0.11); const n = Math.max(1, Math.round(L / 2.5)), w = L / n;
      for (let k = 0; k <= n; k++) kit.box('metal', '#4e5e50', k * w - 0.025, k * w + 0.025, 0.35, 1.35, -0.025, 0.025);
      for (let x = 0.1; x < L - 0.05; x += 0.2) kit.box('metal', '#6a7a6c', x - 0.003, x + 0.003, 0.37, 1.33, -0.003, 0.003); for (const y of [0.4, 0.85, 1.32]) kit.box('metal', '#6a7a6c', 0, L, y - 0.003, y + 0.003, -0.003, 0.003);
      for (const y of [0.62, 1.08]) kit.box('metal', '#6a7a6c', 0, L, y - 0.02, y + 0.02, 0.008, 0.012); };
    runR(RB2, sK1, sT, OF, wmesh); colR(RB2, sK1, sT, OF, 0.11, 1.35);
    { const A = L3(sK1, ON), B = L3(sK1, OF); if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 0.05) seg(A, B, wmesh); }
    tree('broad', 51.5, -610.0, 4.6, 0.8, '#6a9a3a', 0.6); bush(52.4, -607.8, 0.9, 0.7, '#5a8a3a'); bush(50.2, -603.8, 0.8, 0.6, '#4f7a34');
    // senso unico (freccia bianca su fondo blu) sul ciglio davanti al timpano di T39
    { const [x, y] = L3(44.2, 2.75), a = tanA(44.2); kit.base = T(x, y, a);
      const g = new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8); g.translate(0, 1.3, 0); kit.add('metal', g, '#9a9ea2'); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.05, 0.05, 0), 2.6);
      const M = T(x, y, a); const sign = canvasTex(160, 48, (gg, w, h) => { gg.fillStyle = '#f4f4f2'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#1f4fa8'; gg.fillRect(3, 3, w - 6, h - 6); gg.fillStyle = '#f4f4f2';
        gg.fillRect(40, h / 2 - 5, w - 56, 10); gg.beginPath(); gg.moveTo(16, h / 2); gg.lineTo(44, h / 2 - 15); gg.lineTo(44, h / 2 + 15); gg.fill(); });
      tp(M, 0, 2.35, 0.035, 0.8, 0.25, sign); kit.base = M; kit.box('metal', '#9a9ea2', -0.4, 0.4, 2.22, 2.48, -0.03, 0.03); I(kit); }
    // T39: casa rosa a due piani, colmo est-ovest, timpani a est e a ovest, fregio di mattoni a dentelli sotto la gronda
    const P = [[59.1, -605.5], [60.5, -614.3], [55.9, -615.1], [54.8, -606.2]], H = 6.2, PK = '#ecc6bc', F = frame([55.9, -615.1], 0.1721);
    extrude(kit, P, 0, H, 'plaster', PK);
    roof(kit, P, H + 0.4 * 0.45, { ob: obF(F, -0.1, 4.8, -0.05, 8.98), gable: true, eave: 0.4, pitch: 0.45, col: '#b0583e', fascia: '#8a4a36', fasciaH: 0.16, soffit: '#d8a89c', gutter: '#8a5a46', wall: PK });
    const dentils = (Lf) => { kit.box('matte', '#a8604a', -0.05, Lf + 0.05, H - 0.42, H - 0.34, 0, 0.06); kit.box('matte', '#b86a50', -0.05, Lf + 0.05, H - 0.12, H, 0, 0.14);
      for (let x = 0.05; x < Lf - 0.05; x += 0.16) kit.box('matte', '#9a5440', x, x + 0.08, H - 0.32, H - 0.14, 0, 0.1); };
    const GW = (Op, x, y, w = 0.8, h = 1.2) => Op.wd(x, y, w, h, GRS, true, { frame: '#f2f0ea', sill: '#e2d4cc' });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); // sud sul prato (t da est): portico ad arco, finestre verdi
      const [a, b] = sx(t, 0.35, 2.45); hs.push([a, b, 0, 2.65]); kit.box('plaster', '#d8aea4', a, b, 0, 2.65, 0.001, 0.004);
      { const x = t(1.15); sdoor(kit, x, 0.05, 0.9, 2.1, '#f2f0ea', { panels: true, frame: '#e0d8d0', z: 0.005, step: null }); kit.box('matte', '#d8ccc0', a, b, 0, 0.05, 0.004, 1.2); }
      arcade(kit, 'plaster', PK, [a, b], 1.6, 2.65, 0, 0.06); for (const x of [a, b]) kit.box('plaster', PK, x - (x === a ? 0.18 : 0), x + (x === b ? 0.18 : 0), 0, 2.65, 0, 0.06);
      GW(Op, t(3.6), 0.95); GW(Op, t(1.0), 3.55); GW(Op, t(2.2), 3.55); Op.plain(t(3.6), 3.75, 0.55, 0.9, { frame: '#f2f0ea', mull: 0 });
      pipe(kit, t(Lf - 0.12), 0, H, '#8a5a46', 0.08); oldWall(Lf, H, hs, 'pink'); dentils(Lf);
      { const e = framesOf(P)[1], v = new THREE.Vector3(t(1.7), 0, 0.6).applyMatrix4(e.M); kit.base = T(v.x, -v.z, 0.3); for (const sxx of [-1, 1]) kit.box('metal', '#e8e8e4', sxx * 0.22 - 0.01, sxx * 0.22 + 0.01, 0, 0.75, -0.2, 0.2); kit.box('metal', '#e8e8e4', -0.25, 0.25, 0.7, 0.73, -0.25, 0.25); I(kit); } }); // tavolino pieghevole
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); // timpano ovest sul prato (t da sud)
      GW(Op, t(1.6), 0.7, 1.3, 1.5); Op.plain(t(6.7), 1.2, 0.45, 0.55, { frame: '#f2f0ea', mull: 0 }); GW(Op, t(6.0), 3.6, 0.75, 1.1); ac(kit, t(4.5), 2.0);
      oldWall(Lf, H, hs, 'pink'); });
    face(P, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); GW(Op, t(2.2), 3.6); oldWall(Lf, H, hs, 'pink'); dentils(Lf); });
    face(P, 0, (t, Lf) => { oldWall(Lf, H, [], 'pink'); });
    chimney(kit, 55.9, -610.6, H + 1.0, 9.0, { w: 0.5, d: 0.5, col: '#e8c0b4', style: 'cotto', cap: '#a8553c' }); chimney(kit, 59.0, -610.2, H + 1.0, 8.6, { w: 0.45, d: 0.45, col: '#e8c0b4', style: 'slab', cap: '#d8d0c8' });
    { kit.base = T(57.2, -612.5, 0.6); const g = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16); g.rotateX(1.2); geo(kit, 'metal', g, '#e8e8e4', 0, H + 1.6, 0); kit.box('metal', '#9a9ea2', -0.02, 0.02, H + 0.9, H + 1.55, -0.02, 0.02); I(kit); } // parabola
    done('T39', [P]);
    // davanti: rete a maglie sciolte sul muretto, prato coi vasi, ghiaia verso il portico
    surface(o, [[55.9, -615.1], [60.5, -614.3], L3(sD, OF), L3(sT, OF)], 'park', 0.066);
    surface(o, [[58.6, -614.7], [60.5, -614.3], L3(sD, OF), L3(sE, OF)], 'gravel', 0.07);
    const chainF = ({ L }) => { kit.box('matte', '#b8b4aa', 0, L, 0, 0.3, -0.1, 0.1); for (let x = 0; x <= L + 0.01; x += Math.max(0.5, L / Math.max(1, Math.round(L / 2.2)))) kit.box('metal', '#5a6a5a', Math.min(x, L) - 0.02, Math.min(x, L) + 0.02, 0.3, 1.35, -0.02, 0.02);
      kit.box('glass', '#7a8a7a', 0, L, 0.32, 1.3, -0.003, 0.003); for (let x = 0.08; x < L; x += 0.16) for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(0.004, 1.38, 0.004); g.rotateZ(sg * 0.12); geo(kit, 'metal', g, '#8a9a8a', x, 0.81, 0); } };
    runR(RB2, sT, sE, OF, chainF); colR(RB2, sT, sE, OF, 0.1, 1.35);
    for (const [s, l] of [[51.0, 4.2], [52.4, 4.6]]) pot(...L3(s, l), 0.18, 0.25, '#b0603c', 'flowers');
  }

  // ==================================================== dietro: o1625 bassa bianca, o5097 bianca a due piani, o4988 gialla moderna
  {
    const P = [[47.6, -574.7], [49.9, -582.2], [45.3, -583.3], [43.4, -575.6]], H = 3.2;
    extrude(kit, P, 0, H, 'plaster', '#eeebe4');
    roof(kit, P, H + 0.5 * 0.4, { eave: 0.5, pitch: 0.4, col: '#b0583e', fascia: '#e8e4da', fasciaH: 0.16, gutter: '#8a6a56', wall: '#eeebe4' });
    face(P, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); grateWin(Op, t(5.5), 1.0, 1.1, 1.0, { frame: '#f0eee8', bar: '#e8e8e4' }); grateWin(Op, t(3.6), 1.0, 1.1, 1.0, { frame: '#f0eee8', bar: '#e8e8e4' });
      const [a, b] = sx(t, 0.4, 2.4); hs.push([a, b, 2.15, 2.95]); tp(kit.base, (a + b) / 2, 2.55, 0.014, b - a, 0.8, tx.gelosia); oldWall(Lf, H, hs, 'white2'); });
    face(P, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); grateWin(Op, t(2.4), 1.0, 1.1, 1.0, { frame: '#f0eee8', bar: '#e8e8e4' }); oldWall(Lf, H, hs, 'white2'); });
    done('o1625', [P]);
  }
  {
    const P = [[47.6, -574.7], [41.6, -576.0], [40.2, -569.7], [46.1, -568.3]], H = 5.8, WH = '#efece4';
    extrude(kit, P, 0, H, 'plaster', WH);
    roof(kit, P, H + 0.6 * 0.42, { eave: 0.6, pitch: 0.42, col: '#b0583e', fascia: '#8a6a56', fasciaH: 0.18, soffit: '#ecebe6', gutter: '#8a6a56', wall: WH });
    for (const i of [0, 1]) face(P, i, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const u of [1.6, 4.4]) { roll(Op, t(u), 0.95, 0.9, 1.2, '#ecebe6', 0.4); roll(Op, t(u), 3.6, 0.9, 1.2, '#ecebe6', 0.3); } oldWall(Lf, H, hs, 'white2'); });
    chimney(kit, 43.4, -571.4, H, 10.2, { w: 0.55, d: 0.55, col: '#e8e4da', style: 'slab', cap: '#cfcac0' }); antenna(kit, 45.0, -572.0, 7.8, 2.2);
    done('o5097', [P]);
  }
  {
    const P = [[39.2, -556.4], [41.1, -554.4], [47.0, -553.5], [52.0, -566.8], [41.5, -569.4]], H = 9.0, YL = '#ecd8a4';
    extrude(kit, P, 0, H, 'plaster', YL); flatRoof(kit, P, H, { fascia: '#f2f0ea', th: 0.25, over: 0.4, parapet: 0.1 });
    for (const i of [2, 3]) face(P, i, (t, Lf) => { const hs = [], Op = opn(kit, hs);
      for (let u = 1.6; u < Lf - 1.0; u += 3.0) for (const y of [0.9, 3.9, 6.8]) { const x = t(u); Op.plain(x, y, 1.0, 1.4, { frame: '#f2f2ee', sill: '#f0eee8', mull: 1 });
        for (let xx = x - 0.42; xx < x + 0.45; xx += 0.14) kit.box('metal', '#f2f2ee', xx - 0.012, xx + 0.012, y, y + 1.4, 0.07, 0.09); kit.box('metal', '#f2f2ee', x - 0.5, x + 0.5, y + 0.7, y + 0.73, 0.07, 0.09);
        if (y > 6 && rnd() < 0.6) { hedgeBox(kit, x - 0.5, x + 0.5, y - 1.3, y + 0.15, 0.08, 0.32, 'wisteria', { dens: 0.5 }); } } // piante ricadenti dalle grate
      ac(kit, t(Lf - 1.0), 3.2); ac(kit, t(Lf - 1.0), 6.1); oldWall(Lf, H, hs, 'yellow'); });
    done('o4988', [P]);
  }
}
