// Via Chiesa (x 284–416) e via Verdi (y 42–297): asfalto fino ai muri, recinzioni e cancelli uno per uno, giardini, alberi, lampioni,
// pali coi cavi, specchi, cartelli, auto, l'angolo dell'incrocio col cavalletto del nome della via. Attrezzi (o, q) da verdi.js.
import * as THREE from 'three';
import { mulberry } from './landmarks.js';
import { streetSign, parseStreet, SIGN_W } from './streetsign.js';

export function suoloVerdi(o, q) {
  const { kit, I, M4, poly, lawn, seg, lineCol, curb, dot, cyl, ball, tree, shrub, hedge, car, sign, lampTall, manhole, netting } = o, { rod, recinto, pil, cesp, Cc, Cv } = q;
  const R = mulberry(6161), TAR = '#615f5d', HC = 3, HV = 2.75, GRN = ['#4f6b36', '#6d8242', '#3f5a2c'], RED = ['#5c1626', '#6e1c2e', '#48101e'], PINKF = ['#d86a9a', '#e88ab0', '#4f6b36', '#c25a8a', '#5c7436'];
  const N = (x, d = 4.1) => q.cx(x, -d), S = (x, d = 3.8) => q.cx(x, d), Wv = (y, d = 3.6) => q.vy(y, -d), Ev = (y, d = 3.4) => q.vy(y, d);
  const kc = (x) => Cc.at(q.cs(x)), kv = (y) => Cv.at(q.vs(y));
  const stripC = (x0, x1, d0, d1, mat = 'tar', c = TAR, y = 0.061, m = 8) => poly(mat, c, [...q.cstrip(x0, x1, d0), ...q.cstrip(x0, x1, d1).reverse()], y, m);
  const stripV = (y0, y1, d0, d1, mat = 'tar', c = TAR, y = 0.061, m = 8) => poly(mat, c, [...q.vstrip(y0, y1, d0), ...q.vstrip(y0, y1, d1).reverse()], y, m);
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

  // ---------------------------------------------------------------- pezzi di recinzione (x lungo a→b, z a destra)
  const muro = (a, b, { m = 'conc', c = '#b4aea2', h = 1.5, t = 0.12, cap = '#c6c0b4', capM = 'conc' } = {}) => recinto(a, b, { m, c, h, t, cap, capM, bars: null, colH: h + 0.06 });
  const ringh = (a, b, x = {}) => recinto(a, b, { m: 'conc', c: '#b4aea2', h: 0.45, t: 0.12, cap: '#c6c0b4', bars: '#2e3032', H: 1.0, sp: 0.12, tip: false, colH: 1.5, ...x });
  const pila = (p, rot, { m = 'conc', c = '#d8d4ca', w = 0.22, h = 1.7, cap = '#c9c4b8', urna = null } = {}) => { pil(p, { m, c, w, h, cap, rot }); if (urna) { kit.base = M4(...p, rot); cyl('conc', urna, 0, 0, 0.09, 0.07, h + 0.08, h + 0.18, 10); cyl('conc', urna, 0, 0, 0.1, 0.17, h + 0.18, h + 0.36, 12); cyl('conc', urna, 0, 0, 0.17, 0.13, h + 0.36, h + 0.5, 12); ball('conc', urna, 0, h + 0.55, 0, 0.07); I(); } };
  const cancello = (a, b, { c = '#85898c', h = 1.5, sp = 0.12, tip = false, sheet = 0, ante = 2, R0 = 0.011 } = {}) => { seg(a, b, (L) => { const w = L / ante; for (let i = 0; i < ante; i++) { const x0 = i * w + 0.02, x1 = (i + 1) * w - 0.02; for (const x of [x0, x1 - 0.05]) kit.box('metal', c, x, x + 0.05, 0.05, h, -0.03, 0.03); for (const y of [0.1, h - 0.06]) kit.box('metal', c, x0, x1, y, y + 0.05, -0.025, 0.025); if (sheet) kit.box('metal', c, x0, x1, 0.1, sheet, -0.012, 0.012); for (let x = x0 + sp; x < x1 - 0.04; x += sp) { rod('metal', c, [x, sheet || 0.1, 0], [x, h + (tip ? 0.06 : 0), 0], R0, 4); if (tip) { const g = new THREE.ConeGeometry(0.026, 0.12, 4); g.translate(x, h + 0.1, 0); kit.add('metal', g, c); } } } }); lineCol(a, b, 0.1, h); };
  const raggi = (a, b, { c = '#3c3e40', h = 1.6 } = {}) => { seg(a, b, (L) => { for (const [x0, x1] of [[0.02, L / 2 - 0.02], [L / 2 + 0.02, L - 0.02]]) { for (const x of [x0, x1 - 0.06]) kit.box('metal', c, x, x + 0.06, 0.05, h, -0.035, 0.035); for (const y of [0.08, h - 0.07]) kit.box('metal', c, x0, x1, y, y + 0.07, -0.03, 0.03); kit.box('metal', c, x0, x1, 0.6, 0.64, -0.02, 0.02); const cx = x0 < L / 4 ? x1 : x0; for (let k = 1; k < 9; k++) { const t = k / 9 * Math.PI / 2, ex = cx + (x0 < L / 4 ? -1 : 1) * Math.cos(t) * 5, ey = 0.64 + Math.sin(t) * 5, s = Math.min(1, (x1 - x0) / Math.abs(ex - cx || 1e-3), (h - 0.72) / Math.abs(ey - 0.64)); rod('metal', c, [cx, 0.64, 0], [cx + (ex - cx) * s, 0.64 + (ey - 0.64) * s, 0], 0.012, 4); } for (let x = x0 + 0.12; x < x1 - 0.06; x += 0.12) rod('metal', c, [x, 0.1, 0], [x, 0.6, 0], 0.01, 4); } kit.arc('metal', c, L / 2, 0.64, 0.42, 0.025, 0, Math.PI, 4, 16); }); lineCol(a, b, 0.1, h); };
  const scorr = (a, b, { c = '#a9adb0', h = 1.5 } = {}) => { seg(a, b, (L) => { for (const y of [0.08, h - 0.08]) kit.box('metal', c, 0, L, y, y + 0.08, -0.035, 0.035); for (const x of [0, L - 0.07]) kit.box('metal', c, x, x + 0.07, 0.04, h, -0.035, 0.035); for (let x = 0.12; x < L - 0.06; x += 0.11) kit.box('metal', c, x - 0.012, x + 0.012, 0.16, h - 0.08, -0.012, 0.012); kit.box('metal', '#6a6c6e', -0.3, L + 0.3, 0, 0.03, -0.03, 0.03); for (const x of [0.4, L - 0.4]) cyl('dark', '#2a2a2a', x, 0, 0.05, 0.05, 0.02, 0.08, 8); }); lineCol(a, b, 0.1, h); };
  const lamelle = (a, b, { c = '#3a3c3e', h = 1.8, plinth = 0, pc = '#efeee8', stripe = null, gap = 0.025 } = {}) => { seg(a, b, (L) => { if (plinth) kit.box('conc', pc, 0, L, 0, plinth, -0.12, 0.12); const n = Math.max(1, Math.round(L / 1.8)); for (let i = 0; i <= n; i++) kit.box('metal', c, L * i / n - 0.04, L * i / n + 0.04, plinth, h, -0.05, 0.05); let k = 0; for (let y = plinth + 0.04; y < h - 0.1; y += 0.14 + gap, k++) kit.box('matte', stripe && k === 4 ? stripe : c, 0, L, y, y + 0.14, -0.025, 0.025); }); lineCol(a, b, 0.12, h); };
  const pannelli = (a, b, { c = '#7c8184', h = 1.6, plinth = 0.25 } = {}) => { seg(a, b, (L) => { kit.box('conc', '#a8a49a', 0, L, 0, plinth, -0.1, 0.1); const n = Math.max(1, Math.round(L / 2.5)); for (let i = 0; i <= n; i++) kit.box('metal', c, L * i / n - 0.03, L * i / n + 0.03, 0, h + 0.05, -0.03, 0.03); for (let x = 0.1; x < L; x += 0.2) rod('metal', c, [x, plinth, 0.01], [x, h, 0.01], 0.0065, 3); for (const y of [plinth + 0.05, plinth + 0.6, h - 0.45, h - 0.02]) kit.box('metal', c, 0, L, y - 0.008, y + 0.008, 0.0, 0.02); }); lineCol(a, b, 0.1, h); };
  const legno = (a, b, { c = '#7a5a3c', h = 1.2 } = {}) => { seg(a, b, (L) => { for (let x = 0; x <= L + 0.01; x += 1.8) kit.box('matte', '#6a4c30', x - 0.05, x + 0.05, 0, h + 0.08, -0.05, 0.05); for (const y of [0.25, 0.65, 1.05]) kit.box('matte', c, 0, L, y, y + 0.14, 0.05, 0.08); }); lineCol(a, b, 0.1, h); };
  const picchetti = (a, b, { c = '#f2f1ec', h = 0.95 } = {}) => { seg(a, b, (L) => { for (const y of [0.25, 0.7]) kit.box('matte', c, 0, L, y, y + 0.08, 0.02, 0.05); for (let x = 0.06; x < L; x += 0.15) { kit.box('matte', c, x - 0.04, x + 0.04, 0.02, h, -0.015, 0.015); const g = new THREE.ConeGeometry(0.056, 0.08, 4); g.rotateY(Math.PI / 4); g.translate(x, h + 0.04, 0); kit.add('matte', g, c); } }); lineCol(a, b, 0.08, h); };
  const ruggine = (a, b, h = 1.5) => cancello(a, b, { c: '#7c4a34', h, sp: 0.13, tip: true });
  const tarC = (x0, x1, d, side) => stripC(x0, x1, side * (HC - 0.1), side * d);

  // =================================================================== VIA CHIESA, LATO NORD (d < 0)
  tarC(284.4, 378.8, 4.1, -1);
  { // 284–313: lamelle antracite, muri di cemento, cancelli
    const D = 4.1; lamelle(N(284.4, D), N(287.6, D), { h: 1.7 }); muro(N(287.6, D), N(293.2, D), { h: 1.6, c: '#c4beb2' }); cancello(N(293.3, D), N(294.2, D), { ante: 1, c: '#9aa0a3', h: 1.3 }); scorr(N(294.4, D), N(299.7, D), { c: '#b5babd', h: 1.45 });
    muro(N(299.8, D), N(304.1, D), { h: 1.6, c: '#c4beb2' }); cancello(N(304.2, D), N(305.2, D), { ante: 1, c: '#7c8184', h: 1.35, sheet: 0.5 }); muro(N(305.3, D), N(306.6, D), { h: 1.6, c: '#c4beb2' }); cancello(N(306.7, D), N(312.4, D), { c: '#7c8184', h: 1.45, sheet: 0.55 });
    for (const x of [287.6, 293.2, 294.3, 299.8, 306.6, 312.5]) pila(N(x, D), kc(x).rot, { c: '#c8c2b6', w: 0.2, h: 1.75 });
    muro(N(312.5, D), N(324.6, D), { h: 1.25, c: '#bab4a8' }); hedge(N(312.8, D + 0.5), N(324.3, D + 0.5), 'photinia', 2.3, 0.9); for (let x = 314; x < 324; x += 3) cesp(...N(x, D + 0.8), 2.7, 0.5, ['#8a2a22', '#9c3a2a', ...GRN], 22);
  }
  { // 330–347: muretto, ringhiera arrugginita, alloro; cancelli arrugginiti fra pilastri
    const D = 4.1; ringh(N(330.6, D), N(341, D), { bars: '#7c4a34', h: 0.55, H: 0.9 }); hedge(N(330.8, D + 0.6), N(340.8, D + 0.6), 'laurel', 1.9, 0.9);
    for (const x of [341.3, 344, 346.6]) pila(N(x, D), kc(x).rot, { m: 'e_brick', c: '#c48a72', w: 0.22, h: 1.7, cap: '#a07060' }); ruggine(N(341.55, D), N(343.75, D)); ruggine(N(344.25, D), N(346.35, D), 1.6);
  }
  { // 347–379: muro con la ringhiera arrugginita (pietra bianca da 352), armadio dei contatori, cancelli della casa col garage
    const D = 4.1, rail = { bars: '#7c4a34', h: 0.7, H: 0.85, tip: true };
    ringh(N(347.5, D), N(352, D), { ...rail, c: '#b4aea2' }); ringh(N(352, D), N(360.6, D), { ...rail, m: 'conc', c: '#ecebe6', cap: '#d8d6d0' }); ringh(N(361.9, D), N(370.4, D), { ...rail, c: '#ecebe6', cap: '#d8d6d0' });
    { const p = N(361.25, D), k = kc(361.25); kit.base = M4(...p, k.rot); kit.box('matte', '#dcd8cc', -0.6, 0.6, 0, 1.45, -0.25, 0.22); kit.box('dark', '#3a3a38', -0.62, 0.62, 1.45, 1.5, -0.27, 0.24); for (const x of [-0.3, 0.3]) kit.box('metal', '#b8b4aa', x - 0.28, x + 0.28, 0.2, 1.3, 0.22, 0.24); q.vt('num', 0.3, 1.1, 0.245, 0.24, 0.16); I(); dot(...p, 0.6, 1.5); }
    for (const x of [370.6, 372.3, 376.3]) pila(N(x, D), kc(x).rot, { m: 'e_raw', c: '#d6d0c4', w: 0.24, h: 1.85, cap: '#bdb6a8' }); cancello(N(370.85, D), N(372.05, D), { ante: 1, c: '#3c3e40', h: 1.4 }); raggi(N(372.55, D), N(376.05, D), { c: '#3c3e40', h: 1.55 });
    ringh(N(376.6, D), N(378.8, D), { ...rail, c: '#ecebe6', cap: '#d8d6d0' }); poly('gravel', '#9d9683', [N(372.5, D), N(376.2, D), N(376, 12), N(372.6, 12)], 0.064, 3);
  }
  // spigolo nord-ovest dell'incrocio: smusso fino a via Verdi
  const CNW = Wv(46.8); ringh(N(378.8), CNW, { bars: '#f2f1ec', h: 0.5, H: 0.9, tip: true, c: '#e8e6e0' }); poly('tar', TAR, [N(378.8, HC - 0.1), N(378.8), CNW, Wv(46.8, HV - 0.1), q.cx(381, -HC + 0.1)], 0.061, 8);

  // =================================================================== VIA CHIESA, LATO SUD (d > 0)
  tarC(306.4, 381.5, 3.8, 1); tarC(386.5, 392, 3.8, 1);
  { // 306–316: cancelli verdi lavorati fra pilastri bianchi, il leone sul primo
    const D = 3.8, G = '#2f4a3a'; for (const x of [306.8, 310.4, 314.2]) pila(S(x, D), kc(x).rot, { m: 'e_stain', c: '#f2efe8', w: 0.26, h: 1.9, cap: '#e2ded4' });
    for (const [a, b] of [[307.1, 310.1], [310.7, 313.9]]) { cancello(S(a, D), S(b, D), { c: G, h: 1.55, sp: 0.11, tip: true }); seg(S(a, D), S(b, D), (L) => { for (const c of [L * 0.25, L * 0.75]) { kit.arc('metal', G, c, 1.1, 0.22, 0.014, 0.02, Math.PI * 2, 4, 18); kit.arc('metal', G, c - 0.3, 0.55, 0.14, 0.012, 0.02, Math.PI * 2, 4, 14); kit.arc('metal', G, c + 0.3, 0.55, 0.14, 0.012, 0.02, Math.PI * 2, 4, 14); } kit.arc('metal', G, L / 2, 1.55, L / 2 - 0.05, 0.02, 0, Math.PI, 4, 20); }); }
    { const p = S(306.8, D); kit.base = M4(...p, kc(306.8).rot); const h = 2.0, W = '#ece8de'; kit.box('conc', W, -0.24, 0.24, h, h + 0.08, -0.16, 0.16); ball('conc', W, 0, h + 0.28, 0.02, 0.17, 1.0, 0.85, 1.5); ball('conc', W, 0, h + 0.46, -0.2, 0.12); ball('conc', W, 0, h + 0.44, -0.28, 0.13, 1.1, 1.0, 0.8); for (const s of [-1, 1]) cyl('conc', W, s * 0.1, -0.18, 0.05, 0.05, h + 0.08, h + 0.3, 6); I(); }
    muro(S(314.4, D), S(315.6, D), { m: 'e_stain', c: '#f2efe8', h: 1.0 });
  }
  { // 315–334: muretto bianco curvo, ringhiera nera, fotinie e arbusti misti; contatore
    const D = 3.8; ringh(S(315.6, D), S(334, D), { m: 'e_stain', c: '#f2efe8', cap: '#e6e2d8', h: 0.6, bars: '#262626', H: 0.85, wave: 0.12, tip: false }); for (let x = 316.5; x < 333.5; x += 1.4) cesp(...S(x, D + 0.7 + R() * 0.3), 1.4 + R() * 0.9, 0.55 + R() * 0.25, R() < 0.5 ? ['#8a2a22', '#a03a2a', ...GRN] : ['#5f7a3a', '#7a9048', '#4f6b36', '#e8e0c0'], 26);
    { const p = S(334.9, D), k = kc(334.9); kit.base = M4(...p, k.rot); kit.box('conc', '#cfcac0', -0.45, 0.45, 0, 1.4, -0.2, 0.25); q.est('meter', 0, 0.85, -0.205, 0.5, 0.6, Math.PI); I(); dot(...p, 0.45, 1.4); }
    poly('gravel', '#a39a86', [S(336.5, HC - 0.1), S(343.5, HC - 0.1), [343.8, 22], [342.6, 12], [337.4, 12], [336.4, 22]], 0.064, 3);
  }
  { // 343–357: sassi con pilastri di mattoni e ringhiera nera
    const D = 3.8; for (const x of [343.5, 347.8, 352.4, 357]) pila(S(x, D), kc(x).rot, { m: 'e_brick', c: '#c48a72', w: 0.24, h: 1.5, cap: '#9c7a68' });
    for (const [a, b] of [[343.75, 347.55], [348.05, 352.15], [352.65, 356.75]]) ringh(S(a, D), S(b, D), { m: 'pebble', c: '#efe8dc', cap: '#b98c76', capM: 'e_brick', h: 0.8, bars: '#262626', H: 0.6, tip: true });
    lawn([S(343.6, D + 0.25), S(357, D + 0.25), [357, 21], [347, 22], [343.8, 22]], 0.066);
  }
  { // 357–381: vialetto col cancello scorrevole grigio in fondo, muretto con le sbarre scure
    const D = 3.8; poly('tar', '#6a6866', [S(357.2, HC - 0.1), S(361.5, HC - 0.1), [362.2, 21.6], [357.6, 21.8]], 0.063, 8); scorr([357.5, 22.0], [363.4, 21.6], { c: '#9a9ea0', h: 1.5 });
    for (const x of [357.2, 361.5]) pila(S(x, D), kc(x).rot, { c: '#d4d0c6', w: 0.2, h: 1.4 }); ringh(S(361.8, D), S(381.3, D), { h: 0.5, bars: '#2a2c2e', H: 0.95, c: '#c8c4ba', cap: '#b8b4aa', sp: 0.11, tip: false });
    lawn([S(361.8, D + 0.2), S(381.2, D + 0.2), [378, 30.5], [374.5, 29], [364, 27.2], [362.2, 22]], 0.066);
  }
  { // 386–392: cordolo, ringhiera nera, azalee rosa
    const D = 3.8; curb(S(386.5, HC + 0.05), S(392, HC + 0.05), '#b9b4aa', 0.14); ringh(S(386.6, D), S(392, D), { h: 0.25, bars: '#222', H: 0.9, tip: false }); for (let x = 387.2; x < 391.8; x += 0.8) cesp(...S(x, D + 0.6), 0.9, 0.45, ['#e87aa8', '#f096bc', '#d65a8e', ...GRN], 24);
  }
  { // 392–416: posteggio di masselli della casa arancio, muretto con la ringhiera, pilastri del cancello
    poly('setts', '#a89a8c', [...q.cstrip(392, 416, HC - 0.05), ...q.cstrip(392, 416, 8.5).reverse()], 0.07, 2); for (let x = 392; x < 416; x += 2) curb(S(x, HC), S(Math.min(x + 2, 416), HC), '#aaa69c', 0.06);
    ringh(S(392, 8.5), S(401, 8.5), { h: 0.55, bars: '#2a2c2e', H: 0.9 }); ringh(S(405, 8.5), S(416, 8.5), { h: 0.55, bars: '#2a2c2e', H: 0.9 }); for (const x of [401, 405]) pila(S(x, 8.5), kc(x).rot, { c: '#e0dcd2', w: 0.26, h: 1.8, cap: '#c4bfb4', urna: '#d8d4ca' }); cancello(S(401.3, 8.5), S(404.7, 8.5), { c: '#4a4c4e', h: 1.5, sheet: 0.4 });
    for (const [x, c, t] of [[394.6, '#2a2d31', 'wagon'], [397.6, '#9aa0a6', 'compact'], [409.6, '#22304a', 'hatchback']]) { const k = kc(x), p = S(x, 5.6); car(p[0], p[1], k.ty, -k.tx, c, t); }
    for (const x of [395.5, 410.5]) q.palma(...S(x, 9.6), 5.6);
  }

  // =================================================================== ANGOLO NORD-EST: muro curvo di sassi bianchi, ringhiera a lance, cancello fra pilastri con le urne
  {
    const P0 = Ev(58.2), C0 = [386.4, 46.6], P2 = N(391.2), B = (t) => [P0[0] * (1 - t) ** 2 + 2 * C0[0] * t * (1 - t) + P2[0] * t * t, P0[1] * (1 - t) ** 2 + 2 * C0[1] * t * (1 - t) + P2[1] * t * t], OPB = { m: 'pebble', c: '#f4f0e6', cap: '#e2ded4', h: 0.75, bars: '#f4f4f0', H: 0.95, sp: 0.12, tip: true, colH: 1.7 };
    const CV = Array.from({ length: 9 }, (_, i) => B(i / 8)); for (let i = 1; i < CV.length; i++) ringh(CV[i - 1], CV[i], OPB);
    poly('tar', TAR, [...q.vstrip(46, 58.2, HV - 0.1).reverse(), q.cx(391.2, -HC + 0.1), ...[...CV].reverse()].reverse(), 0.061, 8);
    for (const x of [391.5, 396.5]) { const p = N(x), k = kc(x); kit.base = M4(...p, k.rot); kit.box('e_raw', '#cfc8b8', -0.32, 0.32, 0, 2.1, -0.32, 0.32); kit.box('conc', '#bdb6a6', -0.38, 0.38, 2.1, 2.22, -0.38, 0.38); I(); dot(...p, 0.34, 2.2); pila(p, k.rot, { c: '#cfc8b8', w: 0.01, h: 2.22, cap: null, urna: '#d8d2c4' }); }
    cancello(N(391.85), N(396.15), { c: '#d6d8d6', h: 1.75, sheet: 0.9, sp: 0.1 }); ringh(N(396.85), N(402), OPB);
    poly('setts', '#a05a48', [N(391.8, 4.4), N(396.2, 4.4), [395.4, 58], [392.6, 58]], 0.066, 2); lawn([N(396.9, 4.4), N(402, 4.4), [400.5, 60], [395.6, 58.2], [392.2, 58.4], [389.6, 57]], 0.065);
    tree('broad', 398.6, 52.5, 3.2, 0.9, '#5f7a3a', 0.6, 0.2); cesp(397.2, 50.6, 1.1, 0.6, GRN, 30); cesp(393.8, 55.4, 0.8, 0.5, ['#e8e0c0', ...GRN], 20);
    // cavalletto di cemento col nome della via e la statuetta
    { const p = [386.2, 46.9], rot = Math.atan2(-0.7, 0.71); kit.base = M4(...p, rot); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.16, 3.0, 0.16); g.rotateZ(s * 0.2); g.translate(s * 0.33, 1.47, 0); kit.add('conc', g, '#c9c4b8'); } kit.box('conc', '#c2bdb1', -0.6, 0.6, 2.05, 2.18, -0.08, 0.08); kit.box('conc', '#b4afa4', -0.75, 0.75, 0, 0.12, -0.2, 0.2);
      kit.box('conc', '#d8d4ca', -0.16, 0.16, 2.95, 3.05, -0.12, 0.12); ball('matte', '#e8e4dc', 0, 3.42, 0, 0.11); cyl('matte', '#e8e4dc', 0, 0, 0.1, 0.13, 3.05, 3.32, 8); ball('matte', '#e8e4dc', 0, 3.25, 0.06, 0.09, 1.4, 0.7, 0.8);
      const M = M4(...p, rot).multiply(new THREE.Matrix4().makeTranslation(-(0.085 + SIGN_W / 2), 1.8, 0.1)); I(); streetSign(o.scene, kit, M, 1, parseStreet('Via G. Verdi')); I(); dot(...p, 0.7, 3); }
  }

  // =================================================================== VIA VERDI, LATO OVEST (d < 0)
  const tarW = (y0, y1, d = 3.6) => stripV(y0, y1, -(HV - 0.1), -d), tarE = (y0, y1, d = 3.4) => stripV(y0, y1, HV - 0.1, d);
  tarW(46.8, 291); tarE(58.2, 124.8); tarE(150.8, 291);
  const vr = (y) => kv(y).rot + Math.PI;
  { // 47–70: ferro bianco sul muretto, cancello a raggiera col pilastro rivestito di pietra
    const WI = { m: 'e_stain', c: '#efede6', cap: '#dedad0', h: 0.45, bars: '#f4f4f0', H: 1.05, sp: 0.12, tip: true }; ringh(Wv(46.8), Wv(60.6), WI); pila(Wv(60.8), vr(60.8), { m: 'e_raw', c: '#cfc6b4', w: 0.28, h: 1.9, cap: '#bdb4a4' }); raggi(Wv(61.1), Wv(65.9), { c: '#3c3e40', h: 1.6 }); pila(Wv(66.2), vr(66.2), { m: 'e_raw', c: '#cfc6b4', w: 0.28, h: 1.9, cap: '#bdb4a4' }); ringh(Wv(66.4), Wv(70), WI);
    lawn([Wv(47.2, 3.9), Wv(60.4, 3.9), [368, 55.5], [372.6, 50], [374.8, 46.4]], 0.066); poly('gravel', '#9d9683', [Wv(61.1, 3.7), Wv(65.9, 3.7), [372.4, 64.4], [372.4, 60.8]], 0.064, 3);
  }
  { // 70–109: ghiaia, muretto con la ringhiera grigia, vialetto di lastre, prato col corniolo rosa
    poly('gravel', '#a49c88', [Wv(70.1, HV - 0.1), Wv(79, HV - 0.1), [366.8, 79.6], [367.4, 70.4]], 0.064, 3); for (const y of [70, 79]) pila(Wv(y), vr(y), { c: '#d6d2c8', w: 0.2, h: 1.4 });
    ringh(Wv(79.3), Wv(90.8), { h: 0.55, bars: '#8a8e90', H: 0.85, c: '#cfc9bc', cap: '#bdb7aa' }); poly('e_slab', '#cfcbc2', [Wv(91, 3.65), Wv(97, 3.65), [365.6, 96.4], [366.4, 91.2]], 0.075, 1.6); for (const y of [91, 97]) pila(Wv(y), vr(y), { c: '#d6d2c8', w: 0.2, h: 1.2 });
    curb(Wv(97.2), Wv(109), '#c4bfb4', 0.22); lawn([Wv(97.3, 3.8), Wv(109, 3.8), [363.4, 108.2], [364.8, 97.6]], 0.068); tree('broad', 368.6, 102.5, 3.6, 1.2, '#d8909c', 0.7, 0.2); cesp(367.6, 99, 0.7, 0.5, GRN, 20); cesp(366.6, 106.4, 0.9, 0.6, ['#e8e0c0', ...GRN], 22);
  }
  { // 109–145: terreno aperto di ghiaia, il grande cedro, l'auto grigia, il box grigio
    poly('gravel', '#9a927e', [...q.vstrip(109, 145, -(HV - 0.1)), [356.6, 145.2], [345.6, 143.8], [346, 120], [349, 109.6]], 0.063, 3); q.weeds([Wv(109.5, 3.2), Wv(126, 3.4), Wv(144.5, 3.2), [350, 140], [348, 118]], 120, R);
    tree('deodar', 350, 130, 15, 1.2, '#3f5a34', 0.56, 0.5); car(358, 124, -0.98, -0.2, '#9aa0a6', 'wagon'); tree('broad', 357, 116.5, 3.0, 1.4, '#e3b5c4', 0.75, 0.2);
    { const f = (y) => Wv(y, 5.2), A = f(136.5), Z = f(141.6), r = ang(A, Z); kit.base = M4(...A, r); kit.box('e_stain', '#a8acae', 0, 5.1, 0, 2.5, -6, 0); kit.box('conc', '#8c9092', -0.1, 5.2, 2.5, 2.62, -6.1, 0.1); kit.box('metal', '#3c3e40', 0.4, 4.7, 0, 2.15, 0.0, 0.04); for (let y = 0.2; y < 2.1; y += 0.15) kit.box('metal', '#2e3032', 0.4, 4.7, y, y + 0.02, 0.04, 0.05); I(); lineCol(A, Z, 0.1, 2.6); col4(A, Z, 6); }
  }
  { // 145–165: lamelle antracite col filo dorato sullo zoccolo bianco; 165–178 sassi coi corsi di mattoni e cancello nero
    lamelle(Wv(145.2), Wv(157.8), { h: 1.75, plinth: 0.35, stripe: '#b8984a' }); pila(Wv(158.1), vr(158.1), { c: '#efeee8', w: 0.22, h: 1.75 }); cancello(Wv(158.4), Wv(161.6), { c: '#3a3c3e', h: 1.5, sheet: 1.45 }); pila(Wv(161.9), vr(161.9), { c: '#efeee8', w: 0.22, h: 1.75 }); lamelle(Wv(162.1), Wv(164.8), { h: 1.75, plinth: 0.35, stripe: '#b8984a' });
    poly('e_slab', '#d2cec6', [Wv(158.4, 3.7), Wv(161.6, 3.7), [354.2, 161.2], [354.6, 158.2]], 0.075, 1.6);
    const PB = { m: 'pebble', c: '#ebe2d2', h: 1.35, t: 0.15, cap: '#b98c76', capM: 'e_brick' }; muro(Wv(165), Wv(170.6), PB); muro(Wv(173.6), Wv(178), PB); for (const y of [170.8, 173.4]) pila(Wv(y), vr(y), { m: 'e_brick', c: '#c48a72', w: 0.24, h: 1.6, cap: '#9c7a68' }); cancello(Wv(171.05), Wv(173.15), { c: '#222426', h: 1.5, tip: true, ante: 1 });
    seg(Wv(165), Wv(178), (L) => { for (const y of [0.45, 0.9]) kit.box('e_brick', '#c48a72', 0, L, y, y + 0.12, -0.17, 0.17); }); lawn([Wv(165.2, 3.9), Wv(178, 3.9), [351, 177.4], [352.8, 166.4]], 0.066);
  }
  { // 178–199: muro rosa con i pilastri a urna (villa rosa), palme; i divieti di sosta
    const PK = { m: 'e_stain', c: '#f0c8bc', cap: '#e8e0d6', capM: 'matte', h: 1.25 }; for (const y of [178.2, 183.5, 188.5, 193.8, 199]) pila(Wv(y), vr(y), { m: 'e_stain', c: '#f2cec2', w: 0.26, h: 1.6, cap: '#ece4da', urna: '#f2efe8' });
    muro(Wv(178.5), Wv(183.2), PK); cancello(Wv(183.8), Wv(188.2), { c: '#f2f1ec', h: 1.45, tip: true }); muro(Wv(188.8), Wv(193.5), PK); muro(Wv(194.1), Wv(198.7), PK);
    for (const [x, y, h] of [[352.5, 186, 6], [353.5, 191, 5.2], [351.8, 196, 6.5]]) q.palma(x, y, h); poly('e_flag', '#c87050', [Wv(183.8, 3.7), Wv(188.2, 3.7), [353.5, 187.8], [353.8, 184]], 0.072, 3);
    for (const y of [196.5, 201.5]) { const p = Wv(y, 3.2), k = kv(y); kit.base = M4(...p, Math.atan2(-k.tx, -k.ty)); cyl('metal', '#a9afb3', 0, 0, 0.03, 0.03, 0, 2.6, 8); q.vt('noPark', 0, 2.3, 0.04, 0.6, 0.6); kit.box('metal', '#9aa0a3', -0.3, 0.3, 2.0, 2.6, 0.0, 0.035); I(); dot(...p, 0.06, 3); }
  }
  { // 199–217: terreno vuoto con l'ulivo e la rete; 217–232 pannelli grigi e cancello scorrevole della casa nuova
    netting(Wv(199.3), Wv(216.8), 1.5, { color: '#5a7a5c', post: '#6a6e6a', step: 2.5 }); q.weeds([Wv(200, 4), Wv(208, 6), Wv(216, 4.5)], 80, R); tree('broad', 350.4, 208, 4, 1.4, '#8c9a7c', 0.7, 0.3); lawn([Wv(199.4, 3.8), Wv(216.8, 3.8), [344, 215.6], [346.2, 199.4]], 0.064);
    pannelli(Wv(217.2), Wv(222.6)); scorr(Wv(222.8), Wv(228.6), { c: '#8c9294', h: 1.6 }); pannelli(Wv(228.8), Wv(232)); poly('conc', '#b8b4ac', [Wv(222.8, HV - 0.1), Wv(228.6, HV - 0.1), [348, 228.8], [348.8, 222.6]], 0.068, 3);
  }
  { // 232–244: piazzale aperto dell'officina; 244–259 staccionata di legno e siepe; 259–291 balaustra, cortile, cedro, croce di legno
    poly('conc', '#a8a49c', [Wv(232.2, HV - 0.1), Wv(244, HV - 0.1), [341.8, 244], [343.4, 232.8]], 0.066, 3); q.weeds([Wv(232.5, 3), Wv(243.5, 3)], 30, R); for (const y of [232.2, 244]) pila(Wv(y), vr(y), { c: '#9aa0a2', w: 0.14, h: 1.2, cap: null });
    legno(Wv(244.3), Wv(258.8)); hedge(Wv(244.5, 4.5), Wv(258.6, 4.5), 'leyland', 2.4, 1.0);
    const BW = '#efede6'; seg(Wv(259.2), Wv(290), (L) => { kit.box('conc', BW, 0, L, 0, 0.25, -0.16, 0.16); kit.box('conc', BW, 0, L, 0.95, 1.07, -0.17, 0.17); for (let x = 0.2; x < L - 0.1; x += 0.24) { if (Math.abs(x % 4) < 0.24) { kit.box('conc', BW, x - 0.14, x + 0.14, 0.25, 0.95, -0.14, 0.14); continue; } cyl('conc', BW, x, 0, 0.05, 0.075, 0.25, 0.45, 8); cyl('conc', BW, x, 0, 0.075, 0.045, 0.45, 0.75, 8); cyl('conc', BW, x, 0, 0.045, 0.07, 0.75, 0.95, 8); } }); lineCol(Wv(259.2), Wv(290), 0.16, 1.1);
    poly('setts', '#b4a898', [Wv(259.4, 3.8), Wv(289.5, 3.8), [334, 284.5], [331, 260]], 0.066, 2); tree('cedar', 333, 274, 17, 1.3, '#4f6e3c', 0.55, 0.55);
    { const p = [341.2, 279]; kit.base = M4(...p, vr(279)); kit.box('matte', '#d0cbc0', -0.5, 0.5, 0, 0.4, -0.5, 0.5); kit.box('matte', '#5a3e28', -0.09, 0.09, 0.4, 3.6, -0.09, 0.09); kit.box('matte', '#5a3e28', -0.7, 0.7, 2.7, 2.88, -0.09, 0.09); I(); dot(...p, 0.5, 3.6); }
    for (let x = 318; x <= 340; x += 3.5) { const y = 292.5, dm = (x - 271) * 0.666 - (y - 233.2) * 0.746; if (Math.abs(dm) > 4.6) tree('fir', x, y, 8 + R() * 3, 0.32, '#2f4a2a', 0.5, 0.3); } // non sulla carreggiata di via Marconi
  }

  // =================================================================== VIA VERDI, LATO EST (d > 0)
  { // 79–124: muro, siepe di alloro e l'alloro grande, il piazzaletto della casa delle tende col vaso e il paletto
    muro(Ev(80.8), Ev(84), { c: '#e8e2d4', h: 1.6, cap: '#d6d0c2' }); hedge(Ev(84.2, 3.8), Ev(107.8, 3.8), 'laurel', 2.2, 1.1); tree('broad', 383.6, 90, 6.4, 1.6, '#3f5a2c', 0.5, 0.3);
    poly('setts', '#9c948a', [...q.vstrip(108, 124.8, HV - 0.05), ...q.vstrip(108, 124.8, 7.0).reverse()], 0.07, 2);
    { I(); const p = Ev(113, 4.6); cyl('conc', '#b8b2a6', p[0], -p[1], 0.5, 0.42, 0, 0.65, 14); cesp(p[0], p[1], 1.9, 0.55, ['#8a2a22', '#a83a2a', ...GRN], 32); dot(...p, 0.5, 0.7); const t = Ev(110.6, 3.5); for (let j = 0; j < 7; j++) cyl('matte', j % 2 ? '#f2f1ec' : '#c0242a', t[0], -t[1], 0.05, 0.05, j * 0.14, (j + 1) * 0.14, 8); dot(...t, 0.06, 1); }
  }
  { // 151–176: rete verde e grigia, l'ulivo, l'auto bianca nel vialetto
    netting(Ev(151.2), Ev(158), 1.6, { color: '#4f6e52', post: '#5a6a5a', step: 2.2 }); pannelli(Ev(162.4), Ev(176), { c: '#6c7476', h: 1.4 }); for (const y of [158.2, 162.2]) pila(Ev(y), kv(y).rot, { c: '#cfcac0', w: 0.2, h: 1.5 }); cancello(Ev(158.4), Ev(162), { c: '#6c7476', h: 1.4 });
    tree('broad', 375, 156, 3.8, 1.6, '#7d8f6a', 0.72, 0.3); poly('tar', '#6a6866', [Ev(158.4, HV - 0.1), Ev(162, HV - 0.1), [373.6, 162.8], [374.4, 158.6]], 0.063, 8); car(372.4, 160.6, 0.98, 0.17, '#eceeec', 'hatchback');
    for (const [x, y] of [[371, 178], [370.5, 186]]) tree('broad', x, y, 3.6, 1.7, '#7d8f6a', 0.72, 0.3);
  }
  { // 176–188: l'orto col tunnel di plastica e il palo di legno con la cassetta
    netting(Ev(176.2), Ev(187.8), 1.3, { color: '#6a7a68', post: '#6a5a44', step: 2 }); const f = Ev(178, 6.5), g = Ev(185.5, 6.5), a = ang(f, g); kit.base = M4(...f, a); { const t = new THREE.CylinderGeometry(1.2, 1.2, 7.5, 16, 1, true, 0, Math.PI); t.rotateZ(Math.PI / 2); t.translate(3.75, 0, 2); kit.add('glass', t, '#dde4e2'); } I();
    seg(f, g, (L) => { for (let x = 0; x <= L + 0.01; x += 1.5) { const t = new THREE.TorusGeometry(1.2, 0.02, 4, 16, Math.PI); t.rotateY(Math.PI / 2); t.translate(x, 0, 2); kit.add('metal', t, '#c8ccca'); } }); lineCol(Ev(178, 7.3), Ev(185.5, 7.3), 0.1, 1.2); lineCol(Ev(178, 9.7), Ev(185.5, 9.7), 0.1, 1.2);
    for (let y = 177; y < 187.5; y += 1.2) for (const d of [4.2, 5.4, 8.5]) cesp(...Ev(y, d), 0.4 + R() * 0.3, 0.32, ['#5f8a3a', '#7aa04a', '#4f7a34', '#b8402a'], 12); I(); poly('path', '#6a5a44', [Ev(176.4, 3.7), Ev(187.6, 3.7), Ev(187.6, 10), Ev(176.4, 10)], 0.065, 2);
    { const p = Ev(187, 3.9); I(); cyl('matte', '#6a5038', p[0], -p[1], 0.1, 0.09, 0, 7.4, 8); kit.base = M4(...p, kv(187).rot); kit.box('matte', '#d4d0c6', -0.2, 0.2, 2.8, 3.3, -0.1 - 0.15, -0.1); I(); dot(...p, 0.12, 7); }
  }
  { // 188–200: muretto, ringhiera nera, acero rosso, ciottoli bianchi, gradini (bungalow)
    ringh(Ev(188.2), Ev(193.2), { h: 0.5, bars: '#1e2022', H: 0.9, c: '#e8e2d2', cap: '#d6cfbe' }); ringh(Ev(195.4), Ev(199.8), { h: 0.5, bars: '#1e2022', H: 0.9, c: '#e8e2d2', cap: '#d6cfbe' });
    { const A = Ev(193.3), Z = Ev(195.3), r = ang(A, Z); kit.base = M4(...A, r); for (let k = 0; k < 4; k++) kit.box('conc', '#dcd6c8', 0, 2.0, 0, 0.18 * (k + 1), 0.4 * k, 0.4 * (k + 1)); I(); }
    poly('gravel', '#efece4', [Ev(188.4, 3.7), Ev(193.2, 3.7), [370.8, 192.6], [370.4, 188.2]], 0.07, 3); tree('broad', 366.8, 191, 3.2, 1.3, '#8a2c2a', 0.6, 0.2); cesp(366.2, 197.6, 0.8, 0.5, GRN, 20); lawn([Ev(195.5, 3.7), Ev(199.8, 3.7), [370.6, 199.6], [370.8, 195.4]], 0.066);
  }
  { // 200–214: vialetto con la tettoia di rete verde, acero rosso; 214–227 ringhiera con le sfere
    poly('tar', '#6a6866', [Ev(200, HV - 0.1), Ev(214, HV - 0.1), Ev(214, 12), Ev(200, 12)], 0.063, 8); const P4 = [Ev(203, 5), Ev(212, 5), Ev(212, 10.5), Ev(203, 10.5)]; I(); for (const p of P4) { cyl('metal', '#6a6e70', p[0], -p[1], 0.04, 0.04, 0, 2.5, 8); dot(...p, 0.05, 2.5); } { const g = new THREE.BufferGeometry().setFromPoints([...P4.map(([x, y]) => new THREE.Vector3(x, 2.5, -y))]); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); kit.add('fabric', g, '#3f6a3a'); }
    tree('broad', 370.4, 211.6, 2.6, 1.1, '#9c3a30', 0.6, 0.2); car(364.6, 207.6, 0.98, 0.15, '#3b4148', 'suv');
    for (const y of [214.2, 220.4, 224.8]) { const p = Ev(y); pila(p, kv(y).rot, { c: '#e6e2d8', w: 0.2, h: 1.45, cap: '#d6d0c4' }); kit.base = M4(...p); ball('conc', '#e6e2d8', 0, 1.68, 0, 0.16); I(); } for (const [a, b] of [[214.4, 220.2], [220.6, 224.6]]) { ringh(Ev(a), Ev(b), { h: 0.4, bars: '#2a2c2e', H: 0.95, tip: false, c: '#d8d4ca' }); seg(Ev(a), Ev(b), (L) => { for (let x = 0.4; x < L; x += 0.8) ball('metal', '#2a2c2e', x, 1.45, 0, 0.045); }); }
  }
  { // 227–232: bocca di via Fogazzaro (senso vietato), staccionata bianca
    for (const y of [225.1, 230.9]) { const p = Ev(y, 3.1), k = kv(y); sign(...p, -k.ty, k.tx, ['noEntry'], 2.2); } picchetti(Ev(231.3), Ev(234.6));
  }
  { // 232–291: siepe alta d'alloro con gli alberi dietro, pino domestico, cancello bianco
    hedge(Ev(234.8, 3.8), Ev(268.6, 3.8), 'laurel', 3.2, 1.3); hedge(Ev(271.6, 3.8), Ev(291, 3.8), 'laurel', 3.2, 1.3); for (const y of [268.8, 271.4]) pila(Ev(y), kv(y).rot, { m: 'e_stain', c: '#f2f0ea', w: 0.24, h: 1.9, cap: '#e2ded4' }); cancello(Ev(269.05), Ev(271.15), { c: '#f2f1ec', h: 1.6, tip: true, ante: 1 });
    tree('stone', 357, 268, 12, 1.2, '#3f5a2c', 0.55, 0.4); tree('broad', 359, 248, 7, 2.2, '#4a7a34', 0.55, 0.3); tree('broad', 356, 285, 6.4, 1.8, '#557a3a', 0.58, 0.3); poly('path', '#b8b2a6', [Ev(269.05, 3.6), Ev(271.15, 3.6), Ev(271.15, 8), Ev(269.05, 8)], 0.07, 2);
  }

  // =================================================================== ALBERI DEI GIARDINI DI VIA CHIESA
  tree('fir', 291.5, 38.5, 11, 0.9, '#2f4a2a', 0.5, 0.35); tree('fir', 296.5, 40.5, 9.5, 0.3, '#2c4426', 0.48, 0.3); for (const [x, y] of [[316.5, 45], [320.6, 44.6], [334, 44]]) tree('broad', x, y, 7, 1.6, '#5c7c38', 0.6, 0.3); tree('broad', 343, 46, 4.2, 1.3, '#8a2c2a', 0.6, 0.2); q.palma(347, 46.5, 6.4); tree('magnolia', 368.5, 49, 6, 1.0, '#2f4a26', 0.5, 0.3);
  tree('broad', 321, 19.5, 3.8, 1.6, '#8c9a7c', 0.72, 0.3); tree('broad', 316, 20, 3.4, 1.3, '#e3a5c0', 0.72, 0.2); tree('aspen', 327, 21, 8.5, 0.8, '#6f8a42', 0.6, 0.2); tree('broad', 317.5, 18, 3.2, 1.1, '#8a2c2a', 0.6, 0.2);
  q.palma(345.6, 27.8, 6.2); for (const [x, y] of [[349.5, 27], [355.5, 24.5]]) tree('broad', x, y, 3.8, 1.6, '#8c9a7c', 0.72, 0.3); tree('broad', 391, 36, 4, 1.5, '#e8b0c4', 0.74, 0.2); tree('broad', 359, 76, 4.4, 1.3, '#8a9a4a', 0.65, 0.25);

  // =================================================================== LAMPIONI, PALI COI CAVI, SPECCHI, LIMITE, TOMBINI
  { const L = (p, fx, fy, H = 8) => lampTall(...p, fx, fy, H, '#9aa2a6');
    { const k = kc(323.8); L(N(323.8, 3.5), k.ty, -k.tx); } for (const x of [318, 341, 363, 405]) { const k = kc(x); L(S(x, 3.45), -k.ty, k.tx); }
    for (const [y, s] of [[62, 1], [96, -1], [132, -1], [168, 1], [206, 1], [240, -1], [262, 1], [288, -1]]) { const k = kv(y), p = q.vy(y, s * 3.25); L(p, -s * k.ty, s * k.tx); } }
  { const PL = [N(302.5, 3.7), N(331.6, 3.7), N(352, 3.7), N(380.6, 3.7), Ev(95, 3.2), Wv(140, 3.2), Ev(197, 3.2), Wv(229, 3.2), Ev(262, 3.2)];
    PL.forEach((p, i) => { if (i === 6) { I(); cyl('matte', '#5a4630', p[0], -p[1], 0.14, 0.1, 0, 8.2, 8); kit.box('dark', '#4a4844', p[0] - 0.4, p[0] + 0.4, 7.6, 7.68, -p[1] - 0.04, -p[1] + 0.04); dot(...p, 0.15, 8); } else q.palo(p); });
    for (let i = 1; i < PL.length; i++) { const a = PL[i - 1], b = PL[i], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L2 * 0.3, ny = (b[0] - a[0]) / L2 * 0.3; for (const s of [-1, 1]) q.filo([a[0] + s * nx, a[1] + s * ny], [b[0] + s * nx, b[1] + s * ny]); } }
  const specchio = (p, fx, fy) => { kit.base = M4(...p, Math.atan2(fx, -fy)); kit.box('metal', '#a0a4a8', -0.05, 0.05, 0, 3.1, -0.05, 0.05); kit.disk('glass', '#b9c4cc', 0, 3.3, 0.42, 0.06, 0.12, 20); kit.arc('matte', '#d8602a', 0, 3.3, 0.45, 0.06, 0.1, Math.PI * 2, 6, 24); I(); dot(...p, 0.1, 3.3); };
  specchio([334.5, 29.0], -0.15, 0.99); specchio([385.8, 49.5], -0.6, -0.8);
  { const p = Wv(52, 3.1), k = kv(52); kit.base = M4(...p, Math.atan2(-k.tx, -k.ty)); cyl('metal', '#a9afb3', 0, 0, 0.03, 0.03, 0, 2.6, 8); kit.box('metal', '#9aa0a3', -0.3, 0.3, 1.95, 2.55, 0.0, 0.035); q.vt('lim50', 0, 2.25, 0.04, 0.6, 0.6); I(); dot(...p, 0.06, 3); }
  for (const x of [300, 340, 372]) manhole(...q.cx(x, 1.1), kc(x).rot, 0.34); for (const y of [80, 140, 200, 260]) manhole(...q.vy(y, -0.9), kv(y).rot, 0.34);
  for (const [x, d] of [[310, 1.6], [350, -1.2], [398, 0.8]]) { const a = q.cx(x, d); poly('tar', R() < 0.5 ? '#4a4846' : '#77746e', Array.from({ length: 8 }, (_, i) => { const t = i / 8 * 6.283, z = 0.35 + R() * 0.5; return [a[0] + Math.cos(t) * z * 1.9, a[1] + Math.sin(t) * z * 0.6]; }), 0.068, 8); }
  I();

  // collisione di un box rettangolare a terra (A→Z lungo la via, profondo dp verso sinistra)
  function col4(A, Z, dp) { const L = Math.hypot(Z[0] - A[0], Z[1] - A[1]), nx = -(Z[1] - A[1]) / L, ny = (Z[0] - A[0]) / L; const B = [A[0] + nx * dp, A[1] + ny * dp], C = [Z[0] + nx * dp, Z[1] + ny * dp]; lineCol(B, C, 0.1, 2.6); lineCol(A, B, 0.1, 2.6); lineCol(Z, C, 0.1, 2.6); }
}
