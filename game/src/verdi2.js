// Via Verdi, primo tratto (y 42–152): padiglione in sassi con l'orologio, muro coi modiglioni, palazzo crema, case a ovest,
// la casa delle tende bordò e il vecchio cinema col suo piazzale. Attrezzi (o, q) da verdi.js.
import * as THREE from 'three';
import { mulberry } from './landmarks.js';
import { fr } from './pizzeria.js';
import { VID } from './verdi.js';

export function verdi2(o, q, has) {
  has('PAD', padiglione); has('MURO', muro); has('GRANDE', grande); has('GARAGE', garage); has('SCALA', scala); has('RETRO', retro); has('BALC', balconi); has('ROSSA2', rossa2); has('TENDE', tende); has('CINEMA', cinema); o.I();
}
const dietro = (q, f) => new THREE.Vector3(...q.wp(f, 0, 0, -1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0)));
const avanti = (q, f) => new THREE.Vector3(...q.wp(f, 0, 0, 1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0)));

// ---------------------------------------------------------------- 11. padiglione in sassi di fiume all'imbocco: travetti a vista, orologio sul timpano
function padiglione(o, q) {
  const { kit } = o, SW = [385.0, 58.2], SE = [389.1, 58.9], NE = [387.4, 68.2], NW = [383.3, 67.5], H = 3.0, R = 5.0, f = fr(SW, SE), L = f.len, D = fr(NW, SW).len, XM = L / 2, WD = '#6a4630';
  q.parete(f, 'pebble', '#ffffff', [[0, 0], [L, 0], [L, H], [XM, R], [0, H]], [q.arco(XM, 0, 1.3, 1.6)], 0.4); kit.base = f.M; kit.box('dark', '#2a2420', XM - 0.65, XM + 0.65, 0, 2.25, -0.5, -0.42); q.porta(XM, 0.02, 1.25, 1.6, '#5a3c28', { n: 2, z: -0.3 });
  { const g = new THREE.TorusGeometry(0.66, 0.09, 5, 18, Math.PI); g.translate(XM, 1.6, 0.03); kit.add('matte', g, '#efe8da'); } kit.box('matte', '#efe8da', XM - 0.75, XM - 0.56, 0, 1.6, -0.02, 0.05); kit.box('matte', '#efe8da', XM + 0.56, XM + 0.75, 0, 1.6, -0.02, 0.05);
  kit.disk('conc', '#e6e0d2', XM, 3.85, 0.48, 0, 0.08, 24); q.vt('clock', XM, 3.85, 0.085, 0.8, 0.8); kit.disk('metal', '#2a2622', XM, 3.85, 0.05, 0.08, 0.11, 8);
  q.corpo(f, 0, L, 0, -D, H, 'pebble', '#ffffff'); q.tri('pebble', '#ffffff', [q.wp(f, 0, H, -D), q.wp(f, L, H, -D), q.wp(f, XM, R, -D)], dietro(q, f), H); kit.base = f.M;
  q.capanna(f, 0, L, XM, H, R, 0.75, -D - 0.6, { c: '#a45e44', ov: 0.7, soff: '#7a5a40' }); kit.base = f.M;
  for (let z = 0.5; z > -D - 0.5; z -= 0.6) for (const s of [-1, 1]) q.rod('matte', WD, [XM + s * (XM + 0.62), H - 0.3, z], [XM + s * (XM - 0.3), H + 0.17, z], 0.055, 4); // travetti sotto la gronda
  for (const s of [-1, 1]) q.rod('matte', WD, [XM + s * (XM + 0.75), H - 0.38, 0.78], [XM, R + 0.05, 0.78], 0.09, 4); kit.box('conc', '#cfc8b8', -0.05, L + 0.05, 0, 0.25, -0.02, 0.06);
  const w = fr(NW, SW); q.muro(w, 'pebble', '#ffffff', [0, D, 0, H], [['buio', D * 0.35, 1.0, 0.6, 0.9, '#2a2420', -0.25], ['buio', D * 0.7, 1.0, 0.6, 0.9, '#2a2420', -0.25]], { uv: [1.2, 1.2] }); kit.base = w.M; for (const x of [D * 0.35, D * 0.7]) { q.sbarre(x, 1.0, 0.6, 0.9, '#2a2622', -0.1, 4); kit.box('matte', '#efe8da', x - 0.38, x + 0.38, 0.92, 1.0, -0.05, 0.1); }
  q.muro(fr(SE, NE), 'pebble', '#ffffff', [0, D, 0, H], [], { uv: [1.2, 1.2] });
}

// ---------------------------------------------------------------- 13. muro crema sulla via: zoccolo di sassi, modiglioni di legno sotto la gronda; arco sul cortile
function muro(o, q) {
  const { kit } = o, NW = [381.1, 79.3], SW = [383.3, 67.5], f = fr(NW, SW), L = f.len, H = 3.4, CR = '#efe2c0', D = 8.4, WD = '#5c3a26';
  q.muro(f, 'e_stain', CR, [0, L, 0.95, H], [], {}); kit.base = f.M; kit.box('pebble', '#ffffff', 0, L, 0, 0.85, -0.34, 0.04); kit.box('e_brick', '#c98468', 0, L, 0.85, 0.97, -0.34, 0.05); kit.box('conc', '#d8d0c0', 0, L, 0.97, 1.0, -0.34, 0.07);
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', CR); const top = H + D * 0.16;
  kit.base = f.M; q.sotto(-0.2, L + 0.2, H + 0.17, 0, 1.0, '#7a5a40'); q.rod('metal', '#9a5a3c', [-0.2, H + 0.15, 1.05], [L + 0.2, H + 0.15, 1.05], 0.09, 8);
  for (let x = 0.4; x < L - 0.2; x += 1.05) { kit.box('matte', WD, x - 0.09, x + 0.09, H - 0.08, H + 0.14, 0, 0.75); kit.box('matte', WD, x - 0.09, x + 0.09, H - 0.25, H - 0.08, 0, 0.35); }
  kit.box('matte', '#8a5a3c', -0.2, L + 0.2, H + 0.12, H + 0.2, 0, 1.0); q.pluv(L - 0.25, H + 0.1, 0.14, '#9a5a3c'); q.rod('metal', '#9a5a3c', [L - 0.25, H + 0.1, 0.14], [L - 0.25, H + 0.15, 0.95], 0.05, 6);
  // il tetto vero: falde sopra il corpo, colmo a est
  kit.base = f.M; q.quad('roof', '#a8603f', [q.wp(f, -0.2, H + 0.2, 1.0), q.wp(f, L + 0.2, H + 0.2, 1.0), q.wp(f, L + 0.2, top, -D - 0.3), q.wp(f, -0.2, top, -D - 0.3)]); kit.base = f.M;
  const s = fr([387.7, 66.5], [391.8, 67.3]); q.parete(s, 'e_stain', CR, [[0, 0], [s.len, 0], [s.len, 4.4], [0, 4.4]], [q.arco(s.len / 2, 0, 2.6, 1.9)]); kit.base = s.M; kit.box('dark', '#2e2822', 0.6, s.len - 0.6, 0, 3.3, -3.5, -3.4); kit.box('setts', '#9a7a62', 0.7, s.len - 0.7, 0, 0.03, -3.4, 0);
  for (const g of [fr([383.3, 67.5], [387.4, 68.2])]) q.muro(g, 'e_stain', CR, [0, g.len, 0, H], []);
}

// ---------------------------------------------------------------- 14. palazzo crema a tre piani: scuri verdi, cornici di pietra, loggia ad archi sul cortile
function grande(o, q, b) {
  const { kit } = o, NE = [405.5, 83.7], SE = [408.0, 70.1], SW = [391.8, 67.3], NW = [389.4, 80.8], H = 9.4, CR = '#f2e8d2', GR = '#36553f', ST = '#ddd4c2';
  const sh = (x, y, w = 0.95, h = 1.45) => ['scuri', x, y, w, h, GR, { sill: ST }];
  q.tegole([NE, SE, SW, NW], H, { c: '#9a5c44', eave: 1.0, pitch: 0.34, soff: '#efe7d6' });
  const w = fr(NW, SW); q.muro(w, 'e_stain', CR, [0, w.len, 0, H], [sh(2.8, 7.1), sh(6.8, 7.1), sh(10.6, 7.1), sh(2.8, 4.0), sh(6.8, 4.0), sh(10.6, 4.0), ['buio', 4.6, 1.2, 0.9, 1.5, '#2a2622', -0.22], ['buio', 8.6, 1.2, 0.9, 1.5, '#2a2622', -0.22]], { trim: ST, tt: 0.14 }); kit.base = w.M; for (const x of [4.6, 8.6]) { q.win(x, 1.2, 0.9, 1.5, 2, { c: '#3a2a22', z: -0.2 }); q.sbarre(x, 1.2, 0.9, 1.5, '#2a2622', -0.06, 6); }
  kit.box('pebble', '#ffffff', 0, w.len, 0, 0.8, -0.02, 0.06); kit.box('matte', ST, 0, w.len, 3.15, 3.3, -0.02, 0.08); kit.box('matte', ST, 0, w.len, 6.25, 6.4, -0.02, 0.08);
  const s = fr(SW, SE), n = s.len, WS = [[2.2, 7.1], [5.6, 7.1], [9.0, 7.1], [12.4, 7.1], [15.0, 7.1], [2.2, 4.0], [5.6, 4.0], [9.0, 4.0], [12.4, 4.0], [15.0, 4.0], [11.4, 0.9]];
  q.parete(s, 'e_stain', CR, [[0, 0], [n, 0], [n, H], [0, H]], [q.arco(4.0, 0, 2.5, 1.75), q.arco(7.0, 0, 2.5, 1.75), q.hole(14.2, 0.12, 1.2, 2.4), ...WS.map(([x, y]) => q.hole(x, y, 0.95, 1.45))]); kit.base = s.M;
  for (const [x, y] of WS) { if (y < 1) q.aperta(x, y, 0.95, 1.45, GR, { fr: '#e8e0cc' }); else q.scuri(x, y, 0.95, 1.45, GR, { sill: ST }); q.trim(x, y, 0.95, 1.45, ST, 0.14); } q.porta(14.2, 0.12, 1.2, 2.4, '#5a3c28', { n: 2, z: -0.25 }); q.trim(14.2, 0.12, 1.2, 2.4, ST, 0.14);
  for (const x of [4.0, 7.0]) { const g = new THREE.TorusGeometry(1.3, 0.1, 5, 18, Math.PI); g.translate(x, 1.75, 0.03); kit.add('matte', g, ST); } kit.box('dark', '#3a332c', 2.6, 8.4, 0, 3.1, -2.2, -2.1); q.sotto(2.75, 8.25, 3.05, -2.1, -0.32, '#e8dfca'); kit.box('setts', '#9a7a62', 2.75, 8.25, 0, 0.03, -2.1, 0); kit.box('matte', ST, -0.02, n + 0.02, 3.15, 3.3, -0.02, 0.08);
  for (const x of [5.2, 5.9, 8.0]) q.vaso(x, -1.0, '#b8603c', 0.22, 0);
  for (const [a, c] of [[SE, NE], [NE, NW]]) { const g = fr(a, c); q.muro(g, 'e_stain', CR, [0, g.len, 0, H], [3, 7, 11, 15].filter((x) => x < g.len - 1).flatMap((x) => [sh(x, 7.1), sh(x, 4.0), sh(x, 1.0)]), { trim: ST }); }
  kit.base = w.M; for (const x of [0.15, w.len - 0.15]) q.pluv(x, H, 0.12, '#5c4a3c'); I(o);
}
const I = (o) => o.I();

// ---------------------------------------------------------------- 12. casa col garage su via Verdi: sbriccio grigio, timpano marrone con la finestra a nastro, cancello a raggiera
function garage(o, q) {
  const { kit } = o, SE = [371.5, 58.7], NE = [369.0, 70.7], SW = [359.7, 56.3], NW = [357.3, 68.3], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, He = 6.2, Hr = 8.0, XM = L / 2, WH = '#ece9e2', BN = '#6a3c30', RB = '#8a4a3c';
  q.parete(f, 'e_rough', WH, [[0, 0], [L, 0], [L, 6.0], [0, 6.0]], [q.hole(1.6, 0.12, 0.9, 2.2), q.hole(7.0, 0, 3.6, 2.45), q.hole(3.55, 1.0, 0.36, 4.6), q.hole(2.3, 3.7, 1.0, 1.4), q.hole(6.0, 3.2, 1.0, 2.2), q.hole(8.4, 3.2, 0.9, 2.2)]);
  kit.base = f.M; q.porta(1.6, 0.12, 0.9, 2.2, '#7a4434', { z: -0.25 }); kit.box('slats', '#c9c9c4', 5.2, 8.8, 0, 2.45, -0.3, -0.26); for (let k = 1; k < 5; k++) kit.box('dark', '#9a9a96', 5.2, 8.8, k * 0.49 - 0.01, k * 0.49 + 0.01, -0.26, -0.25); q.vt('meter', 6.6, 1.5, -0.255, 0.18, 0.22);
  kit.box('glass', '#3c3430', 3.37, 3.73, 1.0, 5.6, -0.26, -0.24); for (let y = 1.3; y < 5.6; y += 0.45) kit.box('matte', BN, 3.37, 3.73, y, y + 0.05, -0.24, -0.2); q.roll(2.3, 3.7, 1.0, 1.4, BN); q.trim(2.3, 3.7, 1.0, 1.4, '#d8d2c6', 0.12);
  q.porta(6.0, 3.2, 1.0, 2.2, BN, { n: 1, glass: 0.6, g: '#55606a', z: -0.25 }); kit.box('slats', BN, 5.5, 6.5, 4.6, 5.4, -0.2, -0.17); q.porta(8.4, 3.2, 0.9, 2.2, '#7a4434', { z: -0.25 }); q.est('lace', 6.0, 3.9, -0.23, 0.8, 0.9);
  q.balc(4.6, 9.6, 3.15, 1.1, { rail: '#262422', step: 0.12 }); for (const y of [2.85, 5.95]) kit.box('e_stain', RB, -0.03, L + 0.03, y, y + 0.12, -0.02, 0.05);
  q.parete(f, 'e_stain', BN, [[0, 6.0], [L, 6.0], [L, He], [XM, Hr], [0, He]], [q.hole(XM, 6.75, 2.6, 0.55)]); kit.base = f.M; kit.box('glass', '#55606a', XM - 1.3, XM + 1.3, 6.75, 7.3, -0.26, -0.24); for (const x of [XM - 0.65, XM, XM + 0.65]) kit.box('matte', '#e8e4dc', x - 0.03, x + 0.03, 6.75, 7.3, -0.24, -0.2); q.trim(XM, 6.75, 2.6, 0.55, '#d8d2c6', 0.08);
  q.corpo(f, 0, L, 0, -D, He, 'e_rough', WH); q.tri('e_stain', BN, [q.wp(f, 0, He, -D), q.wp(f, L, He, -D), q.wp(f, XM, Hr, -D)], dietro(q, f), He); kit.base = f.M;
  q.capanna(f, 0, L, XM, He, Hr, 1.0, -D - 0.8, { c: '#7c5a4c', ov: 0.9, soff: '#7a4a38' }); kit.base = f.M; for (const s of [-1, 1]) { q.rod('matte', '#5a3a2c', [XM + s * (XM + 0.95), He - 0.32, 1.02], [XM, Hr + 0.15, 1.02], 0.08, 4); for (let k = 1; k < 6; k++) { const x = XM + s * (XM + 0.8) * k / 6; kit.box('matte', '#5a3a2c', x - 0.06, x + 0.06, Hr - (Hr - He) * k / 6 - 0.3, Hr - (Hr - He) * k / 6, -0.1, 0.9); } }
  // lato sud sul giardino: scala esterna bianca, finestre
  const s = fr(SW, SE); q.muro(s, 'e_rough', WH, [0, s.len, 0, He], [['roll', 2.4, 3.8, 1.2, 1.4, BN], ['roll', 6.0, 3.8, 1.2, 1.4, BN], ['porta', 9.5, 3.2, 1.0, 2.2, '#7a4434'], ['roll', 2.4, 1.0, 1.2, 1.4, BN], ['roll', 6.0, 1.0, 1.2, 1.4, BN]], { uv: [4, 4] }); kit.base = s.M; q.scalaF(s.len - 0.2, s.len - 3.4, 3.05, 0, 1.1, { pieno: true, c: '#f2f0ea', rail: '#f4f2ee', land: 1.4 }); for (const y of [2.85, 5.95]) kit.box('e_stain', RB, -0.03, s.len + 0.03, y, y + 0.12, -0.02, 0.05);
  q.muro(fr(NE, NW), 'e_rough', WH, [0, D, 0, He], [['roll', 4, 3.8, 1.0, 1.3, BN], ['roll', 8.5, 1.0, 1.0, 1.3, BN]], { uv: [4, 4] }); q.muro(fr(NW, SW), 'e_rough', WH, [0, L, 0, He], [['roll', 6, 3.8, 1.2, 1.4, BN]], { uv: [4, 4] });
}

// ---------------------------------------------------------------- 15. casa bianca con la scala esterna sulla facciata e il balcone in ferro
function scala(o, q) {
  const { kit } = o, SE = [367.9, 80.8], NE = [366.1, 90.9], SW = [357.0, 78.8], NW = [355.1, 88.9], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, H = 6.2, WH = '#f2f1ec', GY = '#9a9a96';
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', WH);
  q.muro(f, 'e_stain', WH, [0, L, 0, H], [['roll', 1.4, 1.0, 1.1, 1.35, GY], ['porta', 4.7, 0.12, 0.9, 2.2, '#e8e6e0'], ['buio', 8.2, 0, 2.5, 2.35, '#d8d8d4', -0.12], ['porta', 2.2, 3.25, 1.0, 2.2, '#7a5a40', { n: 1, glass: 0.5 }], ['roll', 5.9, 3.7, 1.3, 1.45, GY, { gap: 0.55, frame: '#e8e6e0' }], ['win', 8.7, 3.7, 1.0, 1.4, 1, { c: '#e8e6e0' }]]);
  kit.base = f.M; for (let k = 1; k < 5; k++) kit.box('dark', '#a8a8a4', 6.95, 9.45, k * 0.47 - 0.01, k * 0.47 + 0.01, -0.12, -0.11); q.scalaF(7.0, 3.3, 3.05, 0, 1.2, { pieno: true, c: '#f4f3ee', rail: '#f6f5f0', land: 1.9 }); q.balc(4.9, L + 0.15, 3.05, 1.2, { rail: '#222', step: 0.12 }); q.est('lace', 5.9, 4.2, -0.262, 1.2, 0.7);
  for (let k = 0; k < 3; k++) q.vaso(3.0 - k * 0.55, 0.6, '#b8603c', 0.15, 3.05); q.vaso(5.5, 0.4, '#e8e4dc', 0.2, 0); kit.box('conc', '#c9c5bc', -0.05, L + 0.05, 0, 0.3, -0.02, 0.05);
  q.tetto([SE, SW, NW, NE], H, { c: '#7a6a5e', eave: 0.7, pitch: 0.24, soff: '#ecebe6', gut: '#8a8c8e' }); kit.base = f.M; q.camino(3, -6, H + 0.4, H + 1.6, { c: WH });
  q.muro(fr(SW, SE), 'e_stain', WH, [0, D, 0, H], [['roll', 3, 3.7, 1.1, 1.35, GY], ['roll', 7, 3.7, 1.1, 1.35, GY], ['roll', 5, 1.0, 1.1, 1.35, GY]]); q.muro(fr(NE, NW), 'e_stain', WH, [0, D, 0, H], [['roll', 4, 3.7, 1.1, 1.35, GY], ['roll', 4, 1.0, 1.1, 1.35, GY]]);
}

function retro(o, q, b) { q.pareti(b.poly, 5.4, 'e_stain', '#efe8dc', { items: (n) => n > 4 ? [['roll', n / 2, 3.4, 1.0, 1.3, '#7a5a44'], ['roll', n / 2, 0.9, 1.0, 1.3, '#7a5a44']] : [] }); q.tegole(b.poly, 5.4, { pitch: 0.3, eave: 0.6 }); }

// ---------------------------------------------------------------- 17. casa a tre piani col balcone fiorito e la loggia in alto, grata a rombi
function balconi(o, q) {
  const { kit } = o, NW = [380.4, 105.1], SW = [382.1, 94.2], NE = [390.4, 106.6], SE = [392.1, 95.8], f = fr(NW, SW), L = f.len, D = fr(NE, NW).len, H = 8.4, C = '#f0e8da', BR = '#6a4a36';
  q.corpo(f, 0, L, 0, -D, 5.9, 'e_stain', C); for (const [a, b, z0] of [[0.45, L - 0.45, -1.15], [0.45, 1.2, -0.45], [4.2, L - 0.45, -0.45]]) kit.box('e_stain', C, a, b, 5.9, H, -D + 0.45, z0); // loggia scavata nel corpo
  for (const x of [1.2, 4.2]) kit.box('e_stain', C, x - 0.03, x + 0.03, 5.9, 8.2, -1.15, -0.3); q.sotto(1.2, 4.2, 8.2, -1.15, -0.3, '#e8dfcf');
  q.muro(f, 'e_stain', C, [0, L, 0, H], [['buio', 2.7, 5.9, 3.0, 2.3, '#3a3430', -1.1], ['roll', 7.6, 6.3, 1.1, 1.4, BR], ['porta', 2.6, 3.1, 1.2, 2.2, BR, { n: 2, glass: 0.9 }], ['roll', 5.6, 3.6, 1.1, 1.4, BR], ['roll', 8.6, 3.6, 1.0, 1.4, BR], ['buio', 3.0, 0.9, 1.0, 1.4, '#2a2622', -0.22], ['porta', 7.0, 0.12, 1.1, 2.3, '#5a3c2c'], ['roll', 9.4, 0.95, 1.0, 1.4, BR]], { trim: '#e6dccb', tt: 0.08 });
  kit.base = f.M; q.sbarre(3.0, 0.9, 1.0, 1.4, '#2a2622', -0.06, 6); q.vt('vent', 2.7, 6.6, -1.08, 2.9, 1.3); kit.box('conc', '#e2dccc', 1.2, 4.2, 5.85, 5.95, -1.1, 0.02); q.su(f); q.tenda(2.7, 3.1, 8.1, 0.9, '#e8dcc4', { righe: '#c0aa84', smerlo: false });
  kit.base = f.M; q.balc(0.8, 6.6, 3.05, 1.2, { rail: '#2a2826', step: 0.11 }); for (let k = 0; k < 6; k++) q.vaso(1.1 + k * 0.95, 0.95, k % 2 ? '#b8603c' : '#8a8a84', 0.17, 3.05, ['#4f7a3a', '#5a8a44', '#c23a4c'][k % 3]);
  q.tegole([NW, NE, SE, SW], H, { c: '#8f5a46', eave: 0.9, pitch: 0.3 }); kit.base = f.M; q.camino(3, -5, H + 0.5, H + 1.8, { c: C });
  for (const [a, c] of [[SW, SE], [NE, NW]]) { const g = fr(a, c); q.muro(g, 'e_stain', C, [0, g.len, 0, H], [3, 7].flatMap((x) => [['roll', x, 6.3, 1.0, 1.3, BR], ['roll', x, 3.6, 1.0, 1.3, BR], ['roll', x, 0.95, 1.0, 1.3, BR]])); }
}

// ---------------------------------------------------------------- 18. casa rossa col timpano su strada: cielino bianco a travetti, oculo, scala esterna
function rossa2(o, q) {
  const { kit } = o, SE = [364.7, 98.3], NE = [363.1, 108.8], SW = [354.1, 96.7], NW = [352.5, 107.2], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, He = 6.0, Hr = 8.4, XM = L / 2, RD = '#c9503f', WH = '#f4f1ea';
  q.parete(f, 'e_stain', RD, [[0, 0], [L, 0], [L, He], [XM, Hr], [0, He]], [q.hole(2.6, 0.95, 1.1, 1.4), q.hole(5.3, 0.95, 0.9, 1.4), q.hole(8.0, 0.12, 0.9, 2.2), q.hole(3.2, 3.7, 1.1, 1.4), q.hole(8.0, 3.2, 0.95, 2.25), q.tondo(XM, 7.0, 0.32)]);
  kit.base = f.M; for (const [x, y] of [[2.6, 0.95], [5.3, 0.95], [3.2, 3.7]]) { q.win(x, y, x === 5.3 ? 0.9 : 1.1, 1.4, 2, { c: '#3a3434' }); q.trim(x, y, x === 5.3 ? 0.9 : 1.1, 1.4, '#e8e0d4', 0.08); } q.sbarre(3.2, 3.7, 1.1, 1.4, '#2a2626', -0.05, 6);
  q.porta(8.0, 0.12, 0.9, 2.2, '#f2f0ea', { z: -0.25 }); q.porta(8.0, 3.2, 0.95, 2.25, '#f4f2ec', { z: -0.25 }); kit.box('glass', '#3a4450', 8.2, 8.3, 3.5, 5.1, -0.24, -0.22); q.oblo(XM, 7.0, 0.32, WH); kit.box('glass', '#c9d2d6', 7.2, 8.8, 5.65, 5.7, 0, 0.9); for (const x of [7.25, 8.75]) q.rod('metal', '#3a3a3a', [x, 5.68, 0.9], [x, 5.9, 0], 0.015, 4);
  q.scalaF(3.9, 6.9, 3.05, 0, 1.15, { pieno: true, c: '#c25a48', step: '#d8d2c6', rail: '#f4f2ee', land: 2.2 }); kit.box('conc', '#a8a096', -0.05, L + 0.05, 0, 0.3, -0.02, 0.05);
  q.corpo(f, 0, L, 0, -D, He, 'e_stain', RD); q.tri('e_stain', RD, [q.wp(f, 0, He, -D), q.wp(f, L, He, -D), q.wp(f, XM, Hr, -D)], dietro(q, f), He); kit.base = f.M;
  q.capanna(f, 0, L, XM, He, Hr, 1.1, -D - 0.8, { c: '#3e3c3c', ov: 1.0, soff: WH, gut: '#2e2e2e' }); kit.base = f.M; for (const s of [-1, 1]) { q.rod('matte', '#2a2a2a', [XM + s * (XM + 1.05), He - 0.45, 1.12], [XM, Hr + 0.12, 1.12], 0.1, 4); for (let k = 1; k < 7; k++) { const x = XM + s * (XM + 0.9) * k / 7, y = Hr - (Hr - He) * k / 7 - 0.12; kit.box('matte', WH, x - 0.06, x + 0.06, y - 0.16, y, 0, 1.05); } }
  const s = fr(SW, SE); q.muro(s, 'e_stain', RD, [0, D, 0, He], [['roll', 3, 3.7, 1.1, 1.35, '#e8e4dc'], ['roll', 7, 3.7, 1.1, 1.35, '#e8e4dc'], ['roll', 5, 1.0, 1.1, 1.35, '#e8e4dc']]); q.muro(fr(NE, NW), 'e_stain', RD, [0, D, 0, He], [['roll', 3.5, 3.7, 1.0, 1.35, '#e8e4dc'], ['porta', 7.5, 0.12, 1.0, 2.2, '#f2f0ea']]);
}

// ---------------------------------------------------------------- 19. casa delle tende bordò: piano terra a vetrine, primo piano cotto con la balconata
function tende(o, q) {
  const { kit } = o, NW = [378.7, 122.1], SW = [381.1, 109.1], NE = [389.1, 124.1], f = fr(NW, SW), L = f.len, D = fr(NE, NW).len, H = 6.3, Y0 = 3.05, TC = '#d98a66', GW = '#e9e7e2', BU = '#7a2a34';
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', TC);
  q.muro(f, 'e_stain', GW, [0, L, 0, Y0], [['buio', 1.55, 0.5, 1.9, 2.1, '#3a4248', -0.18], ['buio', 3.85, 0.5, 1.9, 2.1, '#3a4248', -0.18], ['buio', 6.15, 0.5, 1.9, 2.1, '#3a4248', -0.18], ['porta', 7.9, 0.08, 1.2, 2.5, '#d8d8d4', { n: 1, glass: 0.95, g: '#3a4248' }], ['roll', 10.6, 0.95, 1.1, 1.4, '#8f9092', { gap: 0.3, frame: '#e8e8e4' }]]);
  kit.base = f.M; for (const x of [1.55, 3.85, 6.15]) { for (const a of [x - 0.95, x + 0.95]) kit.box('metal', '#d8d8d4', a - 0.04, a + 0.04, 0.45, 2.65, -0.2, -0.1); for (const y of [0.46, 2.6]) kit.box('metal', '#d8d8d4', x - 0.95, x + 0.95, y - 0.02, y + 0.05, -0.2, -0.1); kit.box('glass', '#55666e', x - 0.9, x + 0.9, 0.5, 2.6, -0.16, -0.15); } q.vt('bell', 8.75, 1.35, 0.01, 0.15, 0.25); kit.box('conc', '#a8a49c', -0.05, L + 0.05, 0, 0.45, -0.02, 0.05);
  q.muro(f, 'e_stain', TC, [0, L, Y0, H], [['porta', 2.4, 3.15, 1.3, 2.2, '#6a4636', { n: 2, glass: 0.88 }], ['porta', 5.9, 3.15, 1.3, 2.2, '#6a4636', { n: 2, glass: 0.88 }], ['porta', 9.4, 3.15, 1.3, 2.2, '#6a4636', { n: 2, glass: 0.88 }], ['roll', 12.0, 3.7, 0.9, 1.3, '#8a5a40']], { uv: [14, 7] });
  kit.base = f.M; for (const x of [2.4, 5.9, 9.4]) kit.box('slats', '#8a5a40', x - 0.65, x + 0.65, 4.3, 5.35, -0.17, -0.13);
  q.balc(-0.15, L + 0.15, Y0, 1.25, { rail: '#2c2a28', step: 0.12, slab: '#e8e6e0' }); for (let x = 0.3; x < L; x += 0.75) { q.rod('metal', '#2c2a28', [x, Y0 + 0.5, 1.25], [x + 0.37, Y0 + 0.85, 1.25], 0.012, 4); q.rod('metal', '#2c2a28', [x + 0.37, Y0 + 0.85, 1.25], [x + 0.75, Y0 + 0.5, 1.25], 0.012, 4); q.rod('metal', '#2c2a28', [x, Y0 + 0.5, 1.25], [x + 0.37, Y0 + 0.15, 1.25], 0.012, 4); q.rod('metal', '#2c2a28', [x + 0.37, Y0 + 0.15, 1.25], [x + 0.75, Y0 + 0.5, 1.25], 0.012, 4); }
  q.su(f); for (const [x, w] of [[0.6, 1.2], [2.4, 2.2], [5.9, 2.2], [9.4, 2.2]]) q.tenda(x, w, 5.75, 0.85, BU, { drop: 0.5 }); kit.base = f.M;
  q.tegole([NW, NE, [390.7, 115.4], SW], H, { c: '#7a6a60', eave: 1.1, pitch: 0.22, soff: '#f0eee8' }); kit.base = f.M; for (let x = -1; x < L + 1; x += 0.9) kit.box('matte', '#f0eee8', x - 0.05, x + 0.05, H - 0.32, H - 0.14, 0, 1.05);
  q.pluv(-0.05, H, 0.12, '#7a7a76'); kit.box('metal', '#e8e8e4', 0.3, 0.6, H - 0.5, H - 0.3, 0, 0.25); q.ac(12.0, 1.0, 0.02);
  q.pareti([[389.1, 124.1], [390.7, 115.4], [393.2, 115.9], [394.0, 111.5], [381.1, 109.1], [378.7, 122.1]], H, 'e_stain', TC, { skip: [NW, SW], items: (n) => n > 5 ? [['roll', n / 2, 3.7, 1.0, 1.3, '#8a5a40'], ['roll', n / 2, 0.95, 1.0, 1.3, '#9a9a96']] : [] });
}

// ---------------------------------------------------------------- 20. il vecchio cinema: ali di mattoni, fascia rossa scrostata col nome, pensilina crema a festoni su mensole d'acciaio,
// vetrate con le veneziane verdi e le locandine, porta chiusa col compensato; fianchi in cemento a lesene; davanti il piazzale crepato
function cinema(o, q) {
  const { kit, cyl, dot, poly, lawn, car, seg, lineCol, M4 } = o, NW = [378.2, 147.4], SW = [380.6, 132.6], NE = [409.3, 152.4], SE = [411.8, 138.3], f = fr(NW, SW), L = f.len, D = fr(NE, NW).len, r = mulberry(7311);
  const BK = '#d27d5c', ZG = -1.8, Hw = 9.5, ix0 = (y) => 3.3 - 0.1 * y, ix1 = (y) => L - 3.3 + 0.1 * y, CRM = '#f2d8c4', RED = '#a83a30', IRON = '#4a2a20';
  kit.base = f.M;
  // ali in mattoni, più larghe in basso; costole bianche sugli spigoli esterni con la feritoia vetrata
  q.prisma('e_brick', BK, [[0, 0], [ix0(0), 0], [ix0(Hw), Hw], [0, Hw]], -4.2, 0); q.prisma('e_brick', BK, [[ix1(0), 0], [L, 0], [L, Hw], [ix1(Hw), Hw]], -4.2, 0);
  for (const [a, b] of [[-0.42, 0], [L, L + 0.42]]) { kit.box('conc', '#e8e5dc', a, b, 0, Hw + 0.5, -3.9, 0.18); const m = (a + b) / 2; kit.box('glass', '#2c3438', m - 0.09, m + 0.09, 0.35, Hw + 0.2, 0.18, 0.2); kit.box('conc', '#d8d4ca', a - 0.04, b + 0.04, Hw + 0.5, Hw + 0.58, -3.95, 0.22); }
  for (const [a, b] of [[0, ix0(Hw)], [ix1(Hw), L]]) kit.box('conc', '#b8b0a2', a, b, Hw, Hw + 0.08, -4.2, 0.04);
  // fascia rossa e pensilina
  kit.box('matte', RED, ix0(Hw) - 0.05, ix1(Hw) + 0.05, 6.35, 9.2, -0.4, 0); q.vt('fascia', L / 2, 7.775, 0.006, ix1(Hw) - ix0(Hw) - 0.1, 2.85); kit.box('metal', '#5a5650', ix0(Hw) - 0.05, ix1(Hw) + 0.05, 9.2, 9.26, -0.42, 0.04);
  // fra le mensole la fascia crema pende a trapezio
  const BX = [3.0, 4.95, 6.6, 8.4, 10.05, 12.0], out = [[ix0(6.35), 6.35]]; for (let i = 0; i < BX.length; i++) { out.push([BX[i], 4.9]); if (i < BX.length - 1) for (const [t, y] of [[0.16, 4.5], [0.84, 4.5]]) out.push([BX[i] + (BX[i + 1] - BX[i]) * t, y]); } out.push([ix1(6.35), 6.35]);
  q.parete(f, 'e_stain', CRM, out, [], 0.3); kit.base = f.M; q.sotto(ix0(4.5), ix1(4.5), 4.56, ZG, -0.28, '#e6cdb8'); kit.box('e_stain', CRM, ix0(5), ix1(5), 4.55, 6.35, ZG, ZG + 0.05);
  for (const x of BX) { const b = kit.base; kit.base = f.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); q.prisma('matte', IRON, [[-ZG, 3.5], [-ZG, 4.15], [-0.6, 4.75], [-0.6, 4.45]], -0.1, 0.1); q.prisma('matte', '#5c3426', [[0.2, 4.4], [0.2, 4.7], [-0.62, 4.8], [-0.62, 4.6]], -0.13, 0.13); kit.base = b; for (let k = 0; k < 3; k++) kit.box('matte', '#8a4a30', x - 0.11, x + 0.11, 4.0 + k * 0.2, 4.05 + k * 0.2, -1.3 + k * 0.4, -1.1 + k * 0.4); } // mensole arrugginite
  // vetrate: cinque campate fra montanti scuri, veneziane verdi in alto, locandine e compensato in basso
  const x0 = ix0(0), x1 = ix1(0), n = 5, bw = (x1 - x0) / n; kit.box('matte', RED, ix0(3.5) - 0.1, ix1(3.5) + 0.1, 3.5, 4.4, ZG - 0.25, ZG); kit.box('matte', '#efe0cc', ix0(3.5), ix1(3.5), 4.4, 4.56, ZG - 0.25, ZG + 0.02);
  for (let i = 0; i < n; i++) { const a = x0 + bw * i, c = a + bw / 2; kit.box('glass', '#2e383c', a, a + bw, 0.1, 3.5, ZG - 0.2, ZG - 0.18); q.vt('blinds', c, 2.72, ZG - 0.175, bw - 0.16, 1.45);
    if (i === 2) q.vt('board', c, 1.0, ZG - 0.17, bw - 0.12, 1.85); else { kit.box('matte', '#1c2224', a + 0.05, a + bw - 0.05, 0.12, 1.9, ZG - 0.26, ZG - 0.24); if (i % 2) q.vt('poster', c, 1.05, ZG - 0.172, 0.78, 1.15); } }
  for (let i = 0; i <= n; i++) { const a = x0 + bw * i; kit.box('matte', '#3a3634', a - 0.1, a + 0.1, 0, 3.5, ZG - 0.25, ZG - 0.02); } for (const y of [0.1, 1.95, 3.45]) kit.box('matte', '#3a3634', x0, x1, y - 0.04, y + 0.04, ZG - 0.22, ZG - 0.1);
  q.vt('tag', x0 + bw * 3.6, 0.55, ZG - 0.168, 1.0, 0.45); kit.box('metal', '#8a8a86', x0 + bw * 2.5 - 0.07, x0 + bw * 2.5 + 0.07, 2.2, 2.36, ZG - 0.17, ZG - 0.12);
  kit.box('conc', '#a8a49c', ix0(0), ix1(0), 0, 0.14, ZG, 0.9); for (let k = 0; k < 5; k++) { const a = ix0(0) + r() * 7.5; kit.box('dark', '#5a5650', a, a + 0.6 + r() * 1.2, 0.141, 0.143, ZG + r() * 2.3, ZG + 0.05 + r() * 2.3); }
  lineCol(q.xy(f, ix0(0), ZG + 0.1), q.xy(f, ix1(0), ZG + 0.1), 0.15, 3.5);
  // corpo e fianchi: cemento grigio a lesene con le mensole che spuntano sopra la copertura
  kit.box('v_side', '#bcb8b0', 0.05, L - 0.05, 0, 9.0, -D, -4.2); kit.box('conc', '#5c5852', 0.1, L - 0.1, 9.0, 9.1, -D + 0.1, -4.25);
  for (const [a, b, s] of [[NE, NW, 1], [SW, SE, -1]]) { const g = fr(a, b), n2 = g.len; kit.base = g.M; const z0 = s > 0 ? 0 : 0; for (let x = s > 0 ? 0.6 : 4.6; x < n2 - (s > 0 ? 4.4 : 0.4); x += 3.1) { kit.box('conc', '#bdb9b0', x - 0.22, x + 0.22, 0, 9.0, -0.02, 0.4); kit.box('conc', '#bdb9b0', x - 0.22, x + 0.22, 9.0, 9.8, -0.6, 0.25); kit.box('conc', '#b8b4aa', x - 0.26, x + 0.26, 9.8, 9.9, -0.65, 0.3); }
    for (let k = 0; k < 14; k++) { const x = r() * (n2 - 5) + (s > 0 ? 0.5 : 4.5); kit.box('dark', '#3a3a36', x, x + 0.05 + r() * 0.1, 3 + r() * 5, 9.0, 0.001, 0.004); }  }
  // ---- il piazzale: lastre crepate con l'erba nei giunti, strisce d'erba lungo i fianchi, la vecchia utilitaria blu
  const fx = (y) => 380.6 - (y - 132.6) * 0.1622, AP = [...q.vstrip(124.8, 150.8, 2.85), [fx(150.8), 150.8], [fx(124.8), 124.8]];
  poly('v_crack', '#ffffff', AP, 0.07, 8); q.weeds([q.vy(125.5, 3.2), [fx(126) - 0.4, 126.3], [fx(132), 132.2], [fx(147.5) - 0.3, 148], [fx(150) - 1, 150.4], q.vy(150.3, 3.1)], 90, r); q.weeds([[fx(133), 133], [fx(147), 147]], 40, r);
  lawn([[fx(150.8), 150.8], [409.8, 156.0], [409.3, 152.4], NW], 0.066); lawn([[fx(124.8), 124.8], [389.2, 124.6], [412.2, 131.2], SE, SW], 0.066); q.weeds([[fx(151), 151.1], [395, 153.5], [408, 155.4]], 70, r); q.weeds([[fx(125), 125.6], [398, 129], [410, 132]], 70, r);
  for (let i = 0; i < 26; i++) { const t = r(), y = 125 + t * 25.5; kit.base = M4(q.vy(y, 3.0 + r() * 0.5)[0], y, r() * 6); const h = 0.2 + r() * 0.35; for (let j = 0; j < 4; j++) { const g = new THREE.ConeGeometry(0.03, h, 3); g.translate((r() - 0.5) * 0.2, h / 2, (r() - 0.5) * 0.2); kit.add('leaf', g, ['#6d7a3c', '#8a8446', '#54682f'][j % 3]); } } o.I();
  car(374.9, 140.2, 0.99, 0.16, '#2c4a86', 'compact');
  seg([390.6, 125.4], [390.0, 133.9], (L2) => { for (const y of [0.15, 1.25]) kit.box('metal', '#7c8286', 0, L2, y, y + 0.05, -0.02, 0.02); for (let x = 0.1; x < L2; x += 0.13) q.rod('metal', '#7c8286', [x, 0.1, 0], [x, 1.4, 0], 0.011, 4); for (const x of [0, L2]) kit.box('metal', '#6c7276', x - 0.04, x + 0.04, 0, 1.5, -0.04, 0.04); }); lineCol([390.6, 125.4], [390.0, 133.9], 0.08, 1.5);
}
