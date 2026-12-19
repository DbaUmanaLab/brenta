// Via Angelo Velo dalla curva del bosco (s 1078) al ponte sul Brenta, via delle Zattere e le sue rampe
// (rilievo Street View 2025-04: panorami ogni 28 m lungo via Velo, ogni 35 m sul ponte, ogni 22 m su via delle Zattere).
// Qui:
//  - curve lisciate: le vie OSM della zona hanno vertici ogni 15-30 m, disegnate a spezzata (Catmull-Rom centripeta ogni ~2 m;
//    i vertici originali restano, così le catene delle vie e il ponte del Brenta li ritrovano)
//  - le quote: via Velo resta a quota 0 in rilevato; attorno il terreno scende (bosco e prati verso il fiume 2,5-3,4 m sotto,
//    il cappio dell'impianto di inerti 3,2 m sotto, il lotto del capannone e le case a est 1-1,3 m sotto); via delle Zattere corre
//    al piede della scarpata da -1,4 (incrocio con le rampe) a -3 m e poi entra nella golena; le rampe scendono da via Velo
//  - il terreno sulla griglia del Brenta (2 m): la valle si allarga fino al ciglio di via Velo, un solo buco nel piano di campagna
//  - (lotto) terreno, vegetazione fitta del bosco ripariale, scarpate di rovi ed edera, svincolo, segnaletica, staccionata della
//    ciclabile, piazzale dell'impianto di inerti
import * as THREE from 'three';
import { addGroundLayer, groundY } from './underpass.js';
import { addTree, leafTint } from './trees.js';
import { mulberry, boxPolyRot } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { setBrentaEdge, deckAt, brentaHeight } from './brenta.js';
import { setTreeGround } from './trees.js';
import { sheet } from './casekit.js';

// ---------------------------------------------------------------- griglia (quella del Brenta: public/map/brenta.json)
const X0 = -2346, Y1 = 172, CELL = 2;
const J0 = 305, J1 = 598, I0 = 0, I1 = 417;       // riquadro: x -1736..-1150, y 172..-662 (dentro: i vertici 15-29 del ciglio della valle)
const NJ = J1 - J0 + 1, NI = I1 - I0 + 1, NCJ = NJ - 1, NCI = NI - 1;
const vx = (j) => X0 + j * CELL, vy = (i) => Y1 - i * CELL;
const vid = (i, j) => (i - I0) * NJ + (j - J0);
const cid = (i, j) => (i - I0) * NCJ + (j - J0);
const ROUTE = [[-310, -96], [-703, -155], [-1337, -239], [-1339, -207], [-1346, -166], [-1348, -154], [-1380, -36], [-1615, 27], [-1669, -29], [-1683, -46]]; // come 'romaOvest' in viachiesa.js
const c01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const sm = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const tab = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (s <= T[k][0]) return T[k - 1][1] + (T[k][1] - T[k - 1][1]) * (s - T[k - 1][0]) / (T[k][0] - T[k - 1][0]); return T[T.length - 1][1]; };
function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------------------------------------------------------------- profondità del terreno (m) lungo via Velo (s della catena 'romaOvest')
// lato sinistro (verso il fiume: bosco della curva, prato, svincolo, bosco, cappio dell'impianto, testa del ponte)
const LT = [[1078, 0], [1108, -2.4], [1200, -2.8], [1290, -3.0], [1360, -3.3], [1430, -3.0], [1490, -2.3], [1540, -1.6], [1600, -1.3], [1648, -1.6], [1700, -2.8], [1830, -3.0], [1900, -3.2], [2100, -3.4], [2400, -3.6]];
// lato destro (campo, lotto del capannone coi murales, case, prati del cappio, alberi bassi alla testa del ponte)
const RT = [[1105, 0], [1140, -0.9], [1250, -1.1], [1300, -1.2], [1480, -1.2], [1520, -0.7], [1650, -0.7], [1690, -1.3], [1830, -1.3], [2050, -1.4], [2100, -2.8], [2400, -3.2]];
const extR = (s) => (s < 1200 ? [25, 38] : s < 1500 ? [50, 70] : s < 1830 ? [25, 40] : s < 2100 ? [30, 45] : [45, 60]);
// via delle Zattere: quote dei punti (sotto via Velo); nel tratto dentro la golena il terreno è quello del Brenta
const ZAT = [[-1380.7, -216.1, -1.4], [-1395.0, -231.7, -1.7], [-1398.6, -248.8, -2.0], [-1386.9, -291.8, -2.6], [-1371.6, -356.7, -3.0], [-1382.6, -400.8, -3.1],
  [-1395.4, -439.7, -3.0], [-1403.4, -465.6, -2.9], [-1409.8, -491.1, -4.4], [-1412.4, -527.9, -5.6], [-1404.0, -571.5, -5.6], [-1387.3, -607.0, -3.0],
  [-1376.0, -625.0, -1.6], [-1368.4, -637.3, -0.8], [-1360.0, -650.0, -0.2], [-1352.0, -660.0, 0]];
const ZJ = [-1380.7, -216.1]; // incrocio delle rampe con via delle Zattere
// ciclabile dalla passerella del ponte lungo l'interno del cappio fino all'incrocio di via delle Zattere (staccionata marrone)
const CYC = [[-1692.0, -73.0, 0], [-1674.1, -54.8, -0.15], [-1599.4, 36.3, -1.2], [-1529.0, 76.9, -1.3], [-1451.5, 47.3, -1.4], [-1403.1, -34.2, -1.7], [-1388.7, -117.0, -2.0], [-1396.7, -163.6, -1.9], [-1384.9, -219.2, -1.4]];

// ---------------------------------------------------------------- curve lisciate
function smoothRoads(map) {
  const inB = (p) => p[0] > -1760 && p[0] < -1150 && p[1] > -720 && p[1] < 200;
  const cr = (p0, p1, p2, p3, t) => { // Catmull-Rom centripeta
    const d = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), tt = t1 + (t2 - t1) * t;
    const L = (a, b, ta, tb) => [((tb - tt) * a[0] + (tt - ta) * b[0]) / (tb - ta), ((tb - tt) * a[1] + (tt - ta) * b[1]) / (tb - ta)];
    const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
    return L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2);
  };
  const orig = new Map(map.roads.map((r) => [r, r.pts.slice()]));
  const key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const at = new Map(); // vertice → [strada, indice] (per proseguire la curva nella strada che continua)
  for (const [r, P] of orig) if (P.some(inB)) P.forEach((p, i) => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push([r, i]); });
  const cont = (r, J, prev) => { // il vicino di J sulla strada che prosegue più dritta dopo prev → J
    let best = null, bd = 0.35;
    const dx = J[0] - prev[0], dy = J[1] - prev[1], l = Math.hypot(dx, dy) || 1;
    for (const [r2, i] of at.get(key(J)) || []) {
      if (r2 === r) continue;
      const P = orig.get(r2);
      for (const q of [P[i - 1], P[i + 1]]) {
        if (!q) continue;
        const ex = q[0] - J[0], ey = q[1] - J[1], m = Math.hypot(ex, ey) || 1, c = (dx * ex + dy * ey) / (l * m);
        if (c > bd) { bd = c; best = q; }
      }
    }
    return best;
  };
  for (const [r, P] of orig) {
    if (P.length < 2 || !P.some(inB) || (r.bridge && r.t === 'trunk' && P.length > 4)) continue; // il ponte sul Brenta è dritto
    const out = [P[0]];
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 3 && inB(a) && inB(b)) {
        const p0 = k >= 2 ? P[k - 2] : cont(r, a, b) || [2 * a[0] - b[0], 2 * a[1] - b[1]];
        const p3 = k + 1 < P.length ? P[k + 1] : cont(r, b, a) || [2 * b[0] - a[0], 2 * b[1] - a[1]];
        const n = Math.ceil(L / 2);
        for (let q = 1; q < n; q++) { const c = cr(p0, a, b, p3, q / n); out.push([Math.round(c[0] * 100) / 100, Math.round(c[1] * 100) / 100]); }
      }
      out.push(b);
    }
    r.pts = out;
  }
}

// ---------------------------------------------------------------- cavalcavia dello svincolo (foto v1868-v2036)
// la rampa 178 sale da via Velo (-1390.8, -9.5) in rilevato erboso, l'impalcato 177 scavalca le due carreggiate della
// statale (trunk 300 e la rampa 0) a +6,6 m, il cappio 414 riscende a quota 0 a nord (-1588.8, 272). OSM le dà piatte:
// world.js non le disegna (sunk), qui la quota, il rilevato, le spalle, la pila, i guardrail e i lampioni.
export const OV = { ok: false };
const OVH = 6.6; // quota dell'impalcato: 5,4 m liberi sulla statale
function prepareOverpass(map) {
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5;
  const E = [-1390.8, -9.5], A = [-1526.1, 118.6], W = [-1574.6, 139.4], Nn = [-1588.8, 272.0];
  const find = (p, q, f = () => true) => map.roads.find((r) => r.t === 'trunk_link' && f(r) && ((near(r.pts[0], p) && near(r.pts[r.pts.length - 1], q)) || (near(r.pts[0], q) && near(r.pts[r.pts.length - 1], p))));
  const r178 = find(A, E), r177 = find(W, A, (r) => r.bridge), r414 = find(Nn, W, (r) => r.pts.length > 5);
  if (!r178 || !r177 || !r414) { console.warn('[velo_ponte] cavalcavia: rampe non trovate'); return; }
  const from = (r, p) => (near(r.pts[0], p) ? r.pts.slice() : r.pts.slice().reverse());
  const P0 = [...from(r414, Nn), ...from(r177, W).slice(1), ...from(r178, A).slice(1)];
  // lisciata (Catmull-Rom ogni ~1,5 m: il cappio a nord ha vertici ogni 10 m)
  const Q = [P0[0]];
  for (let k = 1; k < P0.length; k++) {
    const a = P0[k - 1], b = P0[k], p0 = P0[k - 2] || [2 * a[0] - b[0], 2 * a[1] - b[1]], p3 = P0[k + 1] || [2 * b[0] - a[0], 2 * b[1] - a[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5));
    for (let q = 1; q <= n; q++) { const t = q / n, t2 = t * t, t3 = t2 * t;
      Q.push([0, 1].map((c) => 0.5 * (2 * a[c] + (-p0[c] + b[c]) * t + (2 * p0[c] - 5 * a[c] + 4 * b[c] - p3[c]) * t2 + (-p0[c] + 3 * a[c] - 3 * b[c] + p3[c]) * t3))); }
  }
  const T = [0]; for (let k = 1; k < Q.length; k++) T.push(T[k - 1] + Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]));
  const len = (P) => P.reduce((s, p, k) => s + (k ? Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]) : 0), 0);
  // estremi dell'impalcato OSM sulla polilinea lisciata
  const tOf = (p) => { let bi = 0, bd = 1e9; Q.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bi = k; } }); return T[bi]; };
  const tW = tOf(W), tA = tOf(A), tE = T[T.length - 1], rise = Math.min(150, tW - 30);
  // le carreggiate che passano sotto: l'impalcato le scavalca con 7 m di margine, la pila nello spartitraffico
  const X = [];
  for (const r of map.roads) {
    if (r === r177 || r === r178 || r === r414 || !['trunk', 'trunk_link'].includes(r.t)) continue;
    for (let i = 1; i < r.pts.length; i++) for (let k = 1; k < Q.length; k++) {
      if (T[k] < tW - 40 || T[k - 1] > tA + 40) continue;
      const a = r.pts[i - 1], b = r.pts[i], c = Q[k - 1], d = Q[k], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(den) < 1e-9) continue;
      const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      // larghezza misurata lungo l'asse del cavalcavia (incrocio obliquo)
      const ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey), fx = d[0] - c[0], fy = d[1] - c[1], fl = Math.hypot(fx, fy), sin = Math.abs(ex * fy - ey * fx) / (el * fl);
      X.push({ t: T[k - 1] + v * (T[k] - T[k - 1]), hw: (r.w || 7) / 2 / Math.max(0.4, sin), r, dir: [ex / el, ey / el] });
    }
  }
  if (!X.length) { console.warn('[velo_ponte] cavalcavia: nessuna carreggiata sotto'); return; }
  X.sort((a, b) => a.t - b.t);
  // l'impalcato è tutto il 177 OSM (52 m, foto v1980), almeno 7 m oltre le carreggiate; pile a 2,5 m dai cigli dove la luce è lunga
  const e0 = Math.min(...X.map((c) => c.t - c.hw)), e1 = Math.max(...X.map((c) => c.t + c.hw)), s0 = Math.min(tW, e0 - 7), s1 = Math.max(tA, e1 + 7);
  const piers = [];
  for (let k = 1; k < X.length; k++) { const a = X[k - 1], b = X[k], g0 = a.t + a.hw, g1 = b.t - b.hw; if (g1 - g0 > 2.2) piers.push({ t: (g0 + g1) / 2, dir: b.dir }); }
  if (e0 - s0 > 12) piers.push({ t: e0 - 2.5 }); if (s1 - e1 > 12) piers.push({ t: e1 + 2.5 });
  const w = r178.w || 7, hw = w / 2 + 1.4; // carreggiata + banchina e guardrail
  for (const r of [r177, r178, r414]) r.sunk = true; // world.js non le disegna a quota 0
  // spazio per la scarpata su ogni lato: si ferma 0,6 m prima del ciglio delle altre strade (la rampa 202 corre accanto in basso)
  const OTH = map.roads.filter((r) => r !== r177 && r !== r178 && r !== r414 && !['path', 'track', 'footway', 'steps', 'bridleway'].includes(r.t) && r.pts.some((p) => Math.abs(p[0] + 1520) < 200 && Math.abs(p[1] - 130) < 200));
  const segs = []; for (const r of OTH) for (let i = 1; i < r.pts.length; i++) segs.push([r.pts[i - 1], r.pts[i], (r.w || 4) / 2 + 0.6]);
  const clear = (x, y) => { for (const [a, b, h] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, u = c01(((x - a[0]) * dx + (y - a[1]) * dy) / l2); if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < h) return false; } return true; };
  // in basso la 178 corre accanto alla 202 fino a dove si separano: lì arriva già a quota 0
  let kF = Q.length - 1; while (kF > 0 && !(clear(Q[kF][0] - 0, Q[kF][1]) && [-1, 1].every((sd) => { const a = Q[kF - 1], b = Q[kF], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return clear(Q[kF][0] - (b[1] - a[1]) / l * sd * (w / 2 + 0.4), Q[kF][1] + (b[0] - a[0]) / l * sd * (w / 2 + 0.4)); }))) kF--;
  const tF = Math.max(tA + 120, T[kF] - 6);
  const prof = OV.prof = (t) => (t < tW ? OVH * sm(tW - rise, tW, t) : t <= tA ? OVH + 0.15 * Math.sin(Math.PI * (t - tW) / (tA - tW)) : OVH * (1 - sm(tA, tF, t)));
  OV.tF = tF;
  const AV = Q.map((p, k) => { const a = Q[Math.max(0, k - 1)], b = Q[Math.min(Q.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    return [-1, 1].map((sd) => { let d = hw; while (d < hw + 24 && clear(p[0] + nx * sd * (d + 0.5), p[1] + ny * sd * (d + 0.5))) d += 0.5; return d - hw; }); });
  // raster del campione più vicino (1 m) per la quota a costo costante
  const bx0 = Math.min(...Q.map((p) => p[0])) - 26, by0 = Math.min(...Q.map((p) => p[1])) - 26, bx1 = Math.max(...Q.map((p) => p[0])) + 26, by1 = Math.max(...Q.map((p) => p[1])) + 26;
  const nx = Math.ceil(bx1 - bx0), ny = Math.ceil(by1 - by0), NR = new Int32Array(nx * ny).fill(-1), ND = new Float32Array(nx * ny).fill(1e9);
  Q.forEach((p, k) => { const cx = Math.floor(p[0] - bx0), cy = Math.floor(p[1] - by0);
    for (let a = Math.max(0, cx - 25); a <= Math.min(nx - 1, cx + 25); a++) for (let b = Math.max(0, cy - 25); b <= Math.min(ny - 1, cy + 25); b++) {
      const d = Math.hypot(a + 0.5 + bx0 - p[0], b + 0.5 + by0 - p[1]); const c = b * nx + a; if (d < ND[c]) { ND[c] = d; NR[c] = k; } } });
  Object.assign(OV, { ok: true, Q, T, AV, prof, tW, tA, tE, s0, s1, X, piers, w, hw, bx0, by0, nx, ny, NR, r178, r177, r414, slope: 1.45 });
  addGroundLayer((x, z, yRef) => ovAt(x, -z, yRef));
}
// asse più vicino: { t, d (con segno, + a sinistra del verso), h, x, y, tx, ty }
export function ovNear(x, y) {
  if (!OV.ok) return null;
  const a = Math.floor(x - OV.bx0), b = Math.floor(y - OV.by0);
  if (a < 0 || b < 0 || a >= OV.nx || b >= OV.ny) return null;
  const k = OV.NR[b * OV.nx + a]; if (k < 0) return null;
  const { Q, T } = OV; let best = null;
  for (const i of [k, k + 1]) { if (i < 1 || i >= Q.length) continue;
    const p = Q[i - 1], q = Q[i], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, u = c01(((x - p[0]) * dx + (y - p[1]) * dy) / (L * L)), px = p[0] + dx * u, py = p[1] + dy * u, d = Math.hypot(x - px, y - py);
    if (!best || d < Math.abs(best.d)) { const t = T[i - 1] + u * L; best = { t, k: u < 0.5 ? i - 1 : i, d: ((x - p[0]) * -dy + (y - p[1]) * dx) / L >= 0 ? d : -d, h: OV.prof(t), x: px, y: py, tx: dx / L, ty: dy / L }; } }
  return best;
}
// quota del rilevato e dell'impalcato (dati); sotto l'impalcato solo per chi ci sta sopra (yRef)
const ovBase = (x, y) => vpGround(x, y) ?? 0;
export function ovAt(x, y, yRef = null) {
  const n = ovNear(x, y); if (!n || n.h < 0.05) return null;
  const d = Math.abs(n.d);
  if (n.t > OV.s0 && n.t < OV.s1) return d <= OV.hw + 0.3 && (yRef == null || yRef > n.h - 2.2) ? n.h : null;
  if (d <= OV.hw) return n.h;
  if (d > OV.hw + OV.AV[n.k][n.d > 0 ? 1 : 0]) return null; // oltre il muro di sostegno
  const e = n.h - (d - OV.hw) / OV.slope;
  return e > ovBase(x, y) + 0.02 ? e : null;
}

// ---------------------------------------------------------------- catena di via Velo (come routeChain di viachiesa.js)
export class VChain {
  constructor(p) { this.p = p; this.cum = [0]; for (let i = 1; i < p.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); this.len = this.cum[this.cum.length - 1]; }
  at(s) {
    s = Math.max(0, Math.min(this.len - 1e-6, s));
    let lo = 1, hi = this.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < s) lo = m + 1; else hi = m; }
    const i = lo, a = this.p[i - 1], b = this.p[i], l = this.cum[i] - this.cum[i - 1] || 1, t = (s - this.cum[i - 1]) / l;
    const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx, ty, rx: ty, ry: -tx };
  }
  // punto a distanza off dall'asse: sd = 1 destra, -1 sinistra (come le zone di viachiesa.js)
  pt(s, sd, off) { const q = this.at(s); return [q.x + q.rx * sd * off, q.y + q.ry * sd * off]; }
}
function routePts(map) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let pts = [];
  for (let k = 1; k < ROUTE.length; k++) {
    const A = ROUTE[k - 1], B = ROUTE[k]; let best = null;
    for (const r of map.roads) {
      const ia = r.pts.findIndex((p) => d(p, A) < 1.5), ib = r.pts.findIndex((p) => d(p, B) < 1.5);
      if (ia < 0 || ib < 0 || ia === ib) continue;
      const seg = ia < ib ? r.pts.slice(ia, ib + 1) : r.pts.slice(ib, ia + 1).reverse();
      let L = 0; for (let i = 1; i < seg.length; i++) L += d(seg[i], seg[i - 1]);
      if (!best || L < best.L) best = { seg, L };
    }
    if (!best) return null;
    pts = pts.length ? pts.concat(best.seg.slice(1)) : [...best.seg];
  }
  return pts;
}

// ---------------------------------------------------------------- stato
export const VP = { ok: false, chain: null, H: null, draw: null, cellM: null, hookV: null, cls: null, rawH: null };

// quota del terreno ribassato (coordinate dati) o null fuori dalle celle disegnate qui
// strict: nelle celle del Brenta risponde solo dove il vertice più vicino è OUT (il resto lo sa brenta.js: impalcati, acqua)
export function vpGround(x, y, strict = false) {
  if (!VP.ok) return null;
  const fj = (x - X0) / CELL, fi = (Y1 - y) / CELL, j0 = Math.floor(fj), i0 = Math.floor(fi);
  if (i0 < I0 || j0 < J0 || i0 >= I1 || j0 >= J1) return null;
  const c = cid(i0, j0);
  if (!VP.cellM[c]) return null;
  if (!VP.draw[c]) { // cella del Brenta (con i vertici OUT già alle quote di qui)
    if (strict && VP.cls[vid(Math.round(fi), Math.round(fj))] !== 0) return null;
    return brentaHeight(x, y);
  }
  const u = fj - j0, v = fi - i0, H = VP.H;
  const a = H[vid(i0, j0)], b = H[vid(i0, j0 + 1)], cc = H[vid(i0 + 1, j0 + 1)], d = H[vid(i0 + 1, j0)];
  return u > v ? a + u * (b - a) + v * (cc - b) : a + v * (d - a) + u * (cc - d); // stessi triangoli della mesh (diagonale a-c)
}

export function prepareVeloPonte(map) {
  smoothRoads(map);
  prepareOverpass(map);
  const Bd = map.brenta;
  if (!Bd || Bd.origin[0] !== X0 || Bd.origin[1] !== Y1 || Bd.cell !== CELL || !Bd.valley || Bd.valley.length < 32) { console.warn('[velo_ponte] dati del Brenta assenti o diversi: terreno non ribassato'); return; }
  const pts = routePts(map);
  if (!pts) { console.warn('[velo_ponte] catena di via Velo non trovata'); return; }
  const chain = VP.chain = new VChain(pts);
  const N = NI * NJ, NC = NCI * NCJ, bnx = Bd.nx;
  // classi e quote grezze del Brenta sui vertici del riquadro
  const cls = VP.cls = new Uint8Array(N), raw = VP.rawH = new Float32Array(N);
  for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { const k = i * bnx + j; cls[vid(i, j)] = Bd.c[k]; raw[vid(i, j)] = Bd.h[k] * 0.01; }

  // per ogni vertice entro il raggio R del segmento AB
  const rast = (A, B, R, fn) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-9, l = Math.sqrt(l2);
    const jA = Math.max(J0, Math.floor((Math.min(A[0], B[0]) - R - X0) / CELL)), jB = Math.min(J1, Math.ceil((Math.max(A[0], B[0]) + R - X0) / CELL));
    const iA = Math.max(I0, Math.floor((Y1 - Math.max(A[1], B[1]) - R) / CELL)), iB = Math.min(I1, Math.ceil((Y1 - Math.min(A[1], B[1]) + R) / CELL));
    for (let i = iA; i <= iB; i++) { const y = vy(i); for (let j = jA; j <= jB; j++) { const x = vx(j);
      let u = ((x - A[0]) * dx + (y - A[1]) * dy) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u;
      const d = Math.hypot(x - A[0] - dx * u, y - A[1] - dy * u);
      if (d <= R) fn(vid(i, j), u, d, (dx * (y - A[1]) - dy * (x - A[0])) / l); } }
  };

  // ---- proiezione sulla catena (prolungata sul ponte): s, distanza, lato
  const D = new Float32Array(N).fill(1e9), SV = new Float32Array(N), SD = new Int8Array(N);
  { const P = chain.p, C = chain.cum, ext = [[-1771.2, -152.8]];
    const segs = []; for (let k = 1; k < P.length; k++) if (C[k] > 950) segs.push([P[k - 1], P[k], C[k - 1]]);
    let s = chain.len; for (const q of ext) { const a = P[P.length - 1]; segs.push([a, q, s]); s += Math.hypot(q[0] - a[0], q[1] - a[1]); }
    for (const [a, b, s0] of segs) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); rast(a, b, 140, (v, u, d, cr) => { if (d < D[v]) { D[v] = d; SV[v] = s0 + u * L; SD[v] = cr >= 0 ? -1 : 1; } }); } }
  // ---- profondità di base, sfumata ai margini del riquadro di lavoro
  let F = new Float32Array(N);
  for (let v = 0; v < N; v++) {
    if (D[v] > 400) continue;
    const s = SV[v], d = D[v];
    if (SD[v] < 0) F[v] = tab(LT, s) * (s < 1300 ? 1 - sm(38, 58, d) : 1);
    else { const [a, b] = extR(s); F[v] = tab(RT, s) * (1 - sm(a, b, d)); }
  }
  for (let pass = 0; pass < 3; pass++) { // sfumatura 3×3
    const G = new Float32Array(F);
    for (let i = I0 + 1; i < I1; i++) for (let j = J0 + 1; j < J1; j++) { let t = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) t += F[vid(i + a, j + b)]; G[vid(i, j)] = t / 9; }
    F = G;
  }

  // ---- ripiano del quartiere a est (foto l1_Js, e1_Esw, recinto della torre visto dalla rampa): case, vie e recinto
  //      dell'acquedotto stanno 1,25 m sotto via Velo e le rampe, che ci scendono con le loro scarpate; il ripiano
  //      risale a 0 verso est (x -1290..-1255), al bordo nord della griglia (y 140..164) e a sud (y -110..-128)
  const PLAT = [[-1352, -128], [-1250, -128], [-1250, 166], [-1480, 166], [-1472, 128], [-1454, 104], [-1424, 80], [-1408, 46], [-1393, 4], [-1376, -50], [-1360, -100]];
  const platAt = VP.platAt = (x, y) => {
    if (!pip(x, y, PLAT)) return 0;
    let de = 1e9; for (let k = 0; k < PLAT.length; k++) { const a = PLAT[k], b = PLAT[(k + 1) % PLAT.length], dx = b[0] - a[0], dy = b[1] - a[1], u = c01(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); de = Math.min(de, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)); }
    return -1.25 * sm(0, 6, de) * (1 - sm(-1290, -1255, x)) * (1 - sm(140, 164, y)) * sm(-128, -110, y);
  };
  for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { const v = vid(i, j), h = platAt(vx(j), vy(i)); if (h < F[v]) F[v] = h; }
  // le vie del quartiere seguono il ripiano: tagliate al confine (x -1250, y 166), il tratto dentro lo disegna brenta.js adagiato
  const inPlat = (p) => p[0] <= -1250 && p[1] <= 166 && pip(p[0], p[1], PLAT);
  const splitTown = (r) => {
    const P = r.pts, parts = []; let cur = [P[0]], st = inPlat(P[0]);
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], sb = inPlat(b);
      if (sb !== st) { let lo = 0, hi = 1; for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2, q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (inPlat(q) === st) lo = m; else hi = m; }
        const c = [Math.round((a[0] + (b[0] - a[0]) * lo) * 100) / 100, Math.round((a[1] + (b[1] - a[1]) * lo) * 100) / 100]; cur.push(c); parts.push([st, cur]); cur = [c]; st = sb; }
      cur.push(b); }
    parts.push([st, cur]);
    const ins = parts.filter(([i, q]) => i && q.length > 1), outs = parts.filter(([i, q]) => !i && q.length > 1);
    if (!outs.length) { r.brenta = r.sunk = r.town = true; return; }
    r.pts = outs[0][1]; for (const [, q] of outs.slice(1)) map.roads.push({ ...r, pts: q });
    for (const [, q] of ins) map.roads.push({ ...r, pts: q, brenta: true, sunk: true, town: true });
  };

  // ---- sorgenti: strade e edifici che tengono la loro quota (riporto o scavo attorno)
  const SRC = [];
  const profile = (P, ctrl) => { // quota per vertice interpolando i punti di controllo lungo la polilinea
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const cs = ctrl.map(([x, y, h]) => { let bi = 0, bd = Infinity; P.forEach((p, i) => { const dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; bi = i; } }); return [cum[bi], h]; }).sort((a, b) => a[0] - b[0]);
    return Float32Array.from(cum, (s) => tab(cs, s));
  };
  const nearChain = (p, r) => { for (let k = 1; k < chain.p.length; k++) { const a = chain.p[k - 1], b = chain.p[k], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; const u = c01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2); if (Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u) < r) return true; } return false; };
  const inS = (p) => p[0] > vx(J0) - 30 && p[0] < vx(J1) + 30 && p[1] > vy(I1) - 30 && p[1] < vy(I0) + 30;
  const sunkSet = new Set(Bd.sunk || []);
  map.roads.forEach((r, idx) => {
    if (!r.pts.some(inS)) return;
    if (r.name === 'Via delle Zattere' && r.t === 'tertiary') { r.w = 5.2; SRC.push({ pts: r.pts, lv: profile(r.pts, ZAT), e: r.w / 2 + 0.6, k: 1 / 1.6, cut: true }); return; }
    if (r.t === 'tertiary_link') { // rampe dello svincolo: da via Velo (0) all'incrocio di via delle Zattere (-1,4)
      const lvOf = (p) => (nearChain(p, 9) ? 0 : Math.min(0, -1.4 + Math.hypot(p[0] - ZJ[0], p[1] - ZJ[1]) * 0.02));
      const P = r.pts, a = lvOf(P[0]), b = lvOf(P[P.length - 1]);
      SRC.push({ pts: P, lv: profile(P, [[...P[0], a], [...P[P.length - 1], b]]), e: r.w / 2 + 0.6, k: 1 / 1.6, cut: true }); r.brenta = r.sunk = true; return;
    }
    if (r.name === 'Via Angelo Velo' || ['trunk', 'trunk_link', 'secondary', 'primary'].includes(r.t)) { SRC.push({ pts: r.pts, lv: null, e: Math.max(r.w / 2, 3.6) + 1.7, k: 1 / 1.6, zero: true }); return; }
    if (['residential', 'unclassified', 'living_street', 'service'].includes(r.t) && r.pts.some((p) => platAt(p[0], p[1]) < -0.3)) { splitTown(r); return; }
    if (['residential', 'unclassified', 'living_street', 'service', 'tertiary'].includes(r.t) && !sunkSet.has(idx)) SRC.push({ pts: r.pts, lv: null, e: r.w / 2 + 1.5, k: 1 / 2.5 });
  });
  SRC.push({ pts: chain.p, lv: null, e: 3.6 + 1.8, k: 1 / 1.6, zero: true });
  { // ciclabile del cappio, sul suo argine
    const find = (A, B) => { for (const r of map.roads) { const P = r.pts, ia = P.findIndex((p) => Math.hypot(p[0] - A[0], p[1] - A[1]) < 1), ib = P.findIndex((p) => Math.hypot(p[0] - B[0], p[1] - B[1]) < 1); if (ia >= 0 && ib >= 0 && ia !== ib) return ia < ib ? P.slice(ia, ib + 1) : P.slice(ib, ia + 1).reverse(); } return null; };
    let P = [[-1692.0, -73.0]];
    for (const [A, B] of [[[-1674.1, -54.8], [-1599.4, 36.3]], [[-1599.4, 36.3], [-1529.0, 76.9]], [[-1529.0, 76.9], [-1388.7, -117.0]], [[-1388.7, -117.0], [-1384.9, -219.2]]]) { const s = find(A, B); if (s) P = P.concat(P.length > 1 ? s.slice(1) : s); }
    for (const [A, B] of [[[-1674.1, -54.8], [-1599.4, 36.3]], [[-1599.4, 36.3], [-1529.0, 76.9]], [[-1529.0, 76.9], [-1388.7, -117.0]], [[-1388.7, -117.0], [-1384.9, -219.2]], [[-1355.4, -156.0], [-1396.7, -163.6]]]) for (const r of map.roads) { const has = (q) => r.pts.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1); if (has(A) && has(B)) { r.w = 2.5; r.paved = true; } } // asfalto, 2,5 m (foto v1644)
    if (P.length > 4) { VP.cycle = P; SRC.push({ pts: P, lv: profile(P, CYC), e: 1.6, k: 1 / 1.7, cut: true }); }
    const cross = find([-1355.4, -156.0], [-1396.7, -163.6]); // sentiero dalle strisce di via Velo alla ciclabile
    if (cross) VP.cross = cross;
    if (cross) SRC.push({ pts: cross, lv: profile(cross, [[-1355.4, -156.0, 0], [-1396.7, -163.6, -1.9]]), e: 1.2, k: 1 / 1.6, cut: true });
  }
  // edifici vicini alla via (li ricostruisce viachiesa.js a quota 0): attorno resta un piano di 1,5 m
  const ZB = [];
  for (const bd of map.buildings) {
    if (!bd.poly.some(inS)) continue;
    let cx = 0, cy = 0; for (const p of bd.poly) { cx += p[0]; cy += p[1]; } cx /= bd.poly.length; cy /= bd.poly.length;
    if (nearChain([cx, cy], 34) && !(platAt(cx, cy) < -0.3)) { ZB.push(bd); SRC.push({ pts: [...bd.poly, bd.poly[0]], lv: null, e: 1.5, k: 1 / 2, poly: bd.poly }); }
  }

  // ---- quote finali: base, riporti, scavi, poi di nuovo il rilevato di via Velo
  const H = VP.H = new Float32Array(F), CUT = new Float32Array(N).fill(1e9), PROT = new Uint8Array(N);
  const fill = (src) => { const P = src.pts;
    for (let k = 1; k < P.length; k++) rast(P[k - 1], P[k], src.e + 8, (v, u, d) => {
      const lv = src.lv ? src.lv[k - 1] * (1 - u) + src.lv[k] * u : 0, h = lv - src.k * Math.max(0, d - src.e);
      if (h > H[v]) H[v] = h;
      if (d <= src.e + 1) PROT[v] = 1;
      if (src.cut) { const c = lv + 0.62 * Math.max(0, d - src.e); if (c < CUT[v]) CUT[v] = c; }
    });
    if (src.poly) { const bx = src.poly.map((p) => p[0]), by = src.poly.map((p) => p[1]); for (let i = Math.max(I0, Math.floor((Y1 - Math.max(...by)) / CELL)); i <= Math.min(I1, Math.ceil((Y1 - Math.min(...by)) / CELL)); i++) for (let j = Math.max(J0, Math.floor((Math.min(...bx) - X0) / CELL)); j <= Math.min(J1, Math.ceil((Math.max(...bx) - X0) / CELL)); j++) if (pip(vx(j), vy(i), src.poly)) { const v = vid(i, j); H[v] = Math.max(H[v], 0); PROT[v] = 1; } }
  };
  for (const src of SRC) fill(src);
  for (let v = 0; v < N; v++) if (CUT[v] < H[v]) H[v] = CUT[v];
  for (const src of SRC) if (src.zero) fill(src);
  // ciglio della golena: i vertici OUT accanto alla valle si raccordano alle quote del Brenta
  { const near = new Uint8Array(N);
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { if (cls[vid(i, j)] === 0) continue; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const ii = i + a, jj = j + b; if (ii >= I0 && ii <= I1 && jj >= J0 && jj <= J1) near[vid(ii, jj)] = 1; } }
    for (let it = 0; it < 4; it++) { const G = new Float32Array(H);
      for (let i = I0 + 1; i < I1; i++) for (let j = J0 + 1; j < J1; j++) { const v = vid(i, j); if (!near[v] || cls[v] !== 0 || PROT[v]) continue;
        let t = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const w = vid(i + a, j + b); t += cls[w] ? raw[w] : H[w]; }
        G[v] = 0.5 * H[v] + 0.5 * t / 8; }
      H.set(G); } }
  for (let v = 0; v < N; v++) if (Math.abs(H[v]) < 0.004) H[v] = 0;

  // ---- celle: quelle del buco nel piano di campagna (M) e quelle disegnate qui (OUT ai quattro vertici)
  const V = Bd.valley, inZoneV = (v) => Math.abs(H[v]) > 0.004 || (D[v] < (SD[v] < 0 ? (SV[v] < 1300 ? 62 : 400) : extR(SV[v])[1] + 4) && SV[v] >= 1070);
  let M = new Uint8Array(NC);
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) {
    const vs = [vid(i, j), vid(i, j + 1), vid(i + 1, j + 1), vid(i + 1, j)];
    const inV = pip(vx(j) + 1, vy(i) - 1, V);
    const edge = i - I0 < 2 || I1 - i <= 2 || j - J0 < 2 || J1 - j <= 2;
    const z = vs.some(inZoneV) || vs.some((w) => cls[w] !== 0);
    M[cid(i, j)] = inV || (!edge && z) ? 1 : 0;
  }
  // componente collegata alla valle, buchi interni riempiti, niente celle toccate solo in diagonale
  { const seedI = Math.floor((Y1 + 200) / CELL), seedJ = Math.floor((-1550 - X0) / CELL);
    const keep = new Uint8Array(NC), st = [cid(seedI, seedJ)]; if (!M[st[0]]) { console.warn('[velo_ponte] seme fuori dalla valle'); return; }
    keep[st[0]] = 1;
    while (st.length) { const c = st.pop(), i = Math.floor(c / NCJ), j = c % NCJ; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NCI || jj >= NCJ) continue; const n = ii * NCJ + jj; if (M[n] && !keep[n]) { keep[n] = 1; st.push(n); } } }
    const out = new Uint8Array(NC), q = [];
    for (let i = 0; i < NCI; i++) for (let j = 0; j < NCJ; j++) if ((i === 0 || j === 0 || i === NCI - 1 || j === NCJ - 1) && !keep[i * NCJ + j]) { out[i * NCJ + j] = 1; q.push(i * NCJ + j); }
    while (q.length) { const c = q.pop(), i = Math.floor(c / NCJ), j = c % NCJ; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NCI || jj >= NCJ) continue; const n = ii * NCJ + jj; if (!keep[n] && !out[n]) { out[n] = 1; q.push(n); } } }
    M = new Uint8Array(NC); for (let c = 0; c < NC; c++) M[c] = out[c] ? 0 : 1;
    for (let it = 0, ch = 1; ch && it < 20; it++) { ch = 0;
      for (let i = 0; i < NCI - 1; i++) for (let j = 0; j < NCJ - 1; j++) { const a = M[i * NCJ + j], b = M[i * NCJ + j + 1], c = M[(i + 1) * NCJ + j], d = M[(i + 1) * NCJ + j + 1];
        if (a && d && !b && !c) { M[i * NCJ + j + 1] = 1; ch = 1; } else if (b && c && !a && !d) { M[i * NCJ + j] = 1; ch = 1; } } } }
  const draw = new Uint8Array(NC), hookV = new Uint8Array(N);
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) { const c = cid(i, j); if (!M[c]) continue;
    const vs = [vid(i, j), vid(i, j + 1), vid(i + 1, j + 1), vid(i + 1, j)];
    if (vs.every((w) => cls[w] === 0)) draw[c] = 1;
    for (const w of vs) hookV[w] = 1; }

  // ---- contorno del buco (celle M) e innesto nel poligono della valle al posto dei vertici 15-29
  const loop = (() => {
    const nxt = new Map(), K = (i, j) => i * 10000 + j;
    const inM = (i, j) => i >= I0 && i < I1 && j >= J0 && j < J1 && M[cid(i, j)];
    for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) { if (!inM(i, j)) continue;
      if (!inM(i + 1, j)) nxt.set(K(i + 1, j), [i + 1, j + 1]);   // sotto, verso est
      if (!inM(i, j + 1)) nxt.set(K(i + 1, j + 1), [i, j + 1]);   // a destra, verso nord
      if (!inM(i - 1, j)) nxt.set(K(i, j + 1), [i, j]);           // sopra, verso ovest
      if (!inM(i, j - 1)) nxt.set(K(i, j), [i + 1, j]); }         // a sinistra, verso sud
    let start = null; for (const k of nxt.keys()) { start = k; break; }
    const L = []; let cur = start, guard = 0;
    do { const i = Math.floor(cur / 10000), j = cur % 10000; L.push([i, j]); const n = nxt.get(cur); if (!n) return null; cur = K(n[0], n[1]); } while (cur !== start && ++guard < 200000);
    return nxt.size === L.length ? L : null; // un solo anello
  })();
  if (!loop) { console.warn('[velo_ponte] contorno del terreno non chiuso: terreno non ribassato'); return; }
  const onB = ([i, j]) => j === J0 || i === I1;
  const n = loop.length; let rs = -1;
  for (let k = 0; k < n; k++) if (onB(loop[k]) && !onB(loop[(k - 1 + n) % n])) { if (rs >= 0) { console.warn('[velo_ponte] la valle tocca il riquadro in più tratti'); return; } rs = k; }
  if (rs < 0) { console.warn('[velo_ponte] contorno senza tratto sul bordo'); return; }
  let re = rs; while (onB(loop[(re + 1) % n])) re = (re + 1) % n;
  const path = []; for (let k = re; k !== rs; k = (k + 1) % n) path.push(loop[k]); path.push(loop[rs]);
  // via i vertici allineati
  const C = path.map(([i, j]) => [vx(j), vy(i)]).filter((p, k, A) => { if (k === 0 || k === A.length - 1) return true; const a = A[k - 1], b = A[k + 1]; return (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]) !== 0; });
  const v15 = V[15], v29 = V[29];
  if (Math.hypot(C[0][0] - v15[0], C[0][1] - v15[1]) > Math.hypot(C[0][0] - v29[0], C[0][1] - v29[1])) C.reverse();
  const inside = V.map((p, k) => (p[0] >= vx(J0) && p[0] <= vx(J1) && p[1] <= vy(I0) && p[1] >= vy(I1) ? k : -1)).filter((k) => k >= 0);
  if (inside[0] !== 15 || inside[inside.length - 1] !== 29 || inside.length !== 15) { console.warn('[velo_ponte] ciglio della valle diverso dal previsto', inside); return; }
  Bd.valley = [...V.slice(0, 15), ...C, ...V.slice(30)];
  VP.valleyCut = C;

  Object.assign(VP, { ok: true, draw, cellM: M, hookV, D, SV, SD });
  setBrentaEdge((i, j) => (i >= I0 && i <= I1 && j >= J0 && j <= J1 && hookV[vid(i, j)] ? H[vid(i, j)] : null));
  addGroundLayer((x, z, yRef) => { const g = vpGround(x, -z, true); if (g == null) return null; const d = deckAt(x, z, yRef); return d != null ? d : g; });
  setTreeGround((x, z) => vpGround(x, -z));

  // ---- strade adagiate sul terreno ribassato (le disegna brenta.js), edifici più bassi, il parco OSM del fiume via
  const low = (p) => { const g = vpGround(p[0], p[1]); return g != null && g < -0.05; };
  map.roads.forEach((r) => {
    if (r.brenta || r.name === 'Via Angelo Velo' || ['trunk', 'trunk_link', 'secondary', 'primary', 'residential', 'unclassified', 'living_street'].includes(r.t)) return;
    if (r.t === 'service' && !r.pts.some(low)) return;
    if (r.pts.some(low)) r.brenta = r.sunk = true;
  });
  const zb = new Set(ZB);
  for (const bd of map.buildings) {
    if (zb.has(bd) || bd.baseY != null || !bd.poly.some(inS)) continue;
    const hs = bd.poly.map((p) => vpGround(p[0], p[1])).filter((h) => h != null);
    if (hs.length && Math.min(...hs) < -0.05) bd.baseY = Math.min(...hs);
  }
  for (const a of map.areas) if (a.k === 'park' && a.poly.some((p) => p[0] < -1374 && p[0] > -1834 && p[1] < -18 && p[1] > -683) && a.poly.length > 100) a.k = 'parcoBrenta'; // bosco e prati li disegna il lotto
}

// ---------------------------------------------------------------- terreno (celle OUT del buco)
export function vpTerrain(o) {
  if (!VP.ok) return;
  const { draw, H } = VP, P = [], U = [], C = [], ix = [], idx = new Map();
  const b = o.world?.map?.bounds, tW = b ? b.maxX - b.minX + 1600 : 0, tH = b ? b.maxY - b.minY + 1600 : 0, tcx = b ? (b.minX + b.maxX) / 2 : 0, tcy = b ? (b.minY + b.maxY) / 2 : 0;
  const col = new THREE.Color(), base = new THREE.Color('#4a5135'), dark = new THREE.Color('#353e26'), soil = new THREE.Color('#6a5a40');
  const vert = (i, j) => { const v = vid(i, j); let k = idx.get(v); if (k != null) return k; k = P.length / 3; idx.set(v, k);
    const x = vx(j), y = vy(i), h = H[v]; P.push(x, h, -y);
    if (b) U.push((x - tcx) / tW + 0.5, (y - tcy) / tH + 0.5); else U.push(x / 8, -y / 8);
    // pendenza: scarpate di terra; più scuro sotto il bosco
    const hx = H[vid(i, Math.min(J1, j + 1))] - H[vid(i, Math.max(J0, j - 1))], hy = H[vid(Math.min(I1, i + 1), j)] - H[vid(Math.max(I0, i - 1), j)], sl = Math.hypot(hx, hy) / (2 * CELL);
    col.copy(base).lerp(dark, c01(-h / 3) * 0.55).lerp(soil, c01((sl - 0.3) * 1.2) * 0.5);
    const nz = 0.93 + ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.14;
    C.push(col.r * nz / base.r, col.g * nz / base.g, col.b * nz / base.b);
    return k; };
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) { if (!draw[cid(i, j)]) continue;
    const a = vert(i, j), bb = vert(i, j + 1), c = vert(i + 1, j + 1), d = vert(i + 1, j);
    ix.push(a, c, bb, a, d, c); } // diagonale a-c come brenta.js; in mondo y = -z: le facce guardano in su
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i);
  if (up < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  const mt = new THREE.MeshStandardMaterial({ color: '#4a5135', map: o.world?.textures?.ground || null, vertexColors: true, roughness: 1 });
  const m = new THREE.Mesh(g, mt); m.receiveShadow = true; o.scene.add(m);
  o.world?.grassSources?.push({ mesh: m, kind: 'base', flat: true });
  return m;
}

// ---------------------------------------------------------------- lotto
const TEXC = new Map();
function textTex(key, w, h, draw) {
  if (TEXC.has(key)) return TEXC.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEXC.set(key, t); return t;
}
// superficie adagiata sul terreno (ghiaia, sterrato): triangoli suddivisi fino a ~1,5 m
function drape(o, poly, color, tk, lift = 0.05, block = true) {
  const g0 = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y))));
  const p = g0.attributes.position, ix = g0.index ? g0.index.array : [...Array(p.count).keys()], out = [];
  const sub = (A, B, C, n = 0) => {
    const l = [Math.hypot(B[0] - A[0], B[1] - A[1]), Math.hypot(C[0] - B[0], C[1] - B[1]), Math.hypot(A[0] - C[0], A[1] - C[1])], m = Math.max(...l);
    if (m < 1.5 || n > 14) { out.push(A, B, C); return; }
    const k = l.indexOf(m), V = [A, B, C], P0 = V[k], P1 = V[(k + 1) % 3], P2 = V[(k + 2) % 3], M = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2];
    sub(P0, M, P2, n + 1); sub(M, P1, P2, n + 1);
  };
  for (let i = 0; i < ix.length; i += 3) sub(...[0, 1, 2].map((q) => [p.getX(ix[i + q]), p.getY(ix[i + q])]));
  const P = [], U = [];
  for (const [x, y] of out) { P.push(x, groundY(x, -y) + lift, -y); U.push(x / 4, y / 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  const N = g.attributes.normal; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i);
  if (up < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let q = 0; q < 3; q++) { const t = a[i + 3 + q]; a[i + 3 + q] = a[i + 6 + q]; a[i + 6 + q] = t; } g.computeVertexNormals(); }
  const mt = new THREE.MeshStandardMaterial({ color, map: o.world?.textures?.[tk] || null, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const m = new THREE.Mesh(g, mt); m.receiveShadow = true; o.scene.add(m);
  if (block) o.world?.grassSources?.push({ mesh: m, kind: 'none', flat: true, block: true });
  return m;
}
// nastro lungo una polilinea (dati), largo w, spostato di off a sinistra
function ribbon(P, w, off = 0) {
  const L = [], R = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    L.push([P[i][0] + nx * (off + w / 2), P[i][1] + ny * (off + w / 2)]); R.push([P[i][0] + nx * (off - w / 2), P[i][1] + ny * (off - w / 2)]);
  }
  return [...L, ...R.reverse()];
}
// sbarra fra due punti in 3D (mondo): sezione w × h
function bar(kit, mat, color, A, B, w, h) {
  const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], Lh = Math.hypot(dx, dz), L = Math.hypot(Lh, dy);
  if (L < 0.01) return;
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(dy, Lh))).setPosition(A[0], A[1], A[2]);
  kit.box(mat, color, 0, L, -h / 2, h / 2, -w / 2, w / 2);
  kit.base = new THREE.Matrix4();
}

export function veloPonteLot(o) {
  overpassLot(o); // anche senza la valle del Brenta: le rampe non le disegna più world.js
  if (!VP.ok) return;
  const { kit, col, scene } = o, ch = VP.chain, rnd = mulberry(91577);
  vpTerrain(o);
  const G = (x, y) => groundY(x, -y);
  const at = (s, sd, off) => ch.pt(s, sd, off);
  const map = o.world?.map;
  // proiezione sulla catena dal vertice più vicino della griglia
  const proj = (x, y) => { const j = Math.round((x - X0) / CELL), i = Math.round((Y1 - y) / CELL); if (i < I0 || j < J0 || i > I1 || j > J1) return null; const v = vid(i, j); return VP.D[v] > 1e8 ? null : { s: VP.SV[v], sd: VP.SD[v], d: VP.D[v], out: VP.cls[v] === 0 }; };
  // strade ed edifici da evitare (griglia di 10 m)
  const HS = new Map(), hk = (x, y) => `${Math.floor(x / 10)},${Math.floor(y / 10)}`;
  const put = (x0, y0, x1, y1, it) => { for (let a = Math.floor(x0 / 10); a <= Math.floor(x1 / 10); a++) for (let b = Math.floor(y0 / 10); b <= Math.floor(y1 / 10); b++) { const k = `${a},${b}`; if (!HS.has(k)) HS.set(k, []); HS.get(k).push(it); } };
  const inArea = (p) => p[0] > -1760 && p[0] < -1140 && p[1] > -700 && p[1] < 190;
  for (const r of map?.roads || []) { if (!r.pts.some(inArea)) continue; const hw = Math.max(r.w / 2, r === undefined ? 0 : 0.8);
    for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k]; put(Math.min(a[0], b[0]) - hw - 3, Math.min(a[1], b[1]) - hw - 3, Math.max(a[0], b[0]) + hw + 3, Math.max(a[1], b[1]) + hw + 3, { a, b, hw }); } }
  for (let k = 1; k < ch.p.length; k++) { const a = ch.p[k - 1], b = ch.p[k]; if (!inArea(a)) continue; put(Math.min(a[0], b[0]) - 8, Math.min(a[1], b[1]) - 8, Math.max(a[0], b[0]) + 8, Math.max(a[1], b[1]) + 8, { a, b, hw: 3.6 + 1.6 }); } // carreggiata, banchina e guardrail
  for (const bd of map?.buildings || []) { if (!bd.poly.some(inArea)) continue; const xs = bd.poly.map((p) => p[0]), ys = bd.poly.map((p) => p[1]); put(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), { poly: bd.poly }); }
  const KEEP = []; // aree tenute libere qui sotto (piazzali, isole, impianto)
  const free = (x, y, m) => {
    for (const it of HS.get(hk(x, y)) || []) {
      if (it.poly) { if (pip(x, y, it.poly)) return false; continue; }
      const { a, b, hw } = it, dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, u = c01(((x - a[0]) * dx + (y - a[1]) * dy) / l2);
      if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < hw + m) return false;
    }
    for (const P of KEEP) if (pip(x, y, P)) return false;
    if (OV.ok) { const n = ovNear(x, y); if (n && n.h > 0.05 && Math.abs(n.d) < OV.hw + (n.h + 1.8) * OV.slope + m) return false; }
    return true;
  };

  // ---------------------------------------------------------------- superfici: piazzale di ghiaia dell'impianto, sterrati, spiazzi lungo via delle Zattere
  { const L = [], R = []; for (let s = 1850; s <= 2110; s += 5) { L.push(at(s, -1, 17 + 3 * Math.sin(s * 0.05))); R.push(at(s, -1, 80 + 8 * Math.sin(s * 0.031))); }
    const P = [...L, ...R.reverse()].filter((p) => { const q = proj(p[0], p[1]); return q && q.out; });
    if (P.length > 6) { drape(o, P, '#c2b59c', 'gravel', 0.05); KEEP.push(P); } }
  const ZP = map?.roads.find((r) => r.name === 'Via delle Zattere' && r.t === 'tertiary')?.pts || [];
  const zSeg = (y0, y1) => ZP.filter((p) => p[1] <= y0 && p[1] >= y1);
  { const P = zSeg(-258, -352); if (P.length > 3) { const rb = ribbon(P, 2.6, -7.2); drape(o, rb, '#b5aa94', 'gravel', 0.06); KEEP.push(rb); } } // sterrato parallelo a ovest (z110-z198)
  { const C = [[-1392.5, -398], [-1410, -393], [-1431, -401], [-1446, -425], [-1449, -452], [-1441, -476], [-1418, -489], [-1404.5, -481], [-1401.5, -458], [-1396, -437], [-1391.5, -418]]; drape(o, C, '#cbc1ab', 'gravel', 0.05); KEEP.push(C); } // spiazzo di ghiaia (z242-z330)
  { const T = [[-1383.2, -288.2], [-1374, -286.8], [-1366, -284.6], [-1360.5, -282.0]], rb = ribbon(T, 2.6); drape(o, rb, '#8a7a5e', 'ground', 0.06); KEEP.push(rb); } // sterrato nel prato verso l'auto (z132)

  // ---------------------------------------------------------------- vegetazione
  const TR = { // colori di chioma
    ash: ['#4f7a34', '#5a8438', '#46702f'], poplar: ['#6e9440', '#7d9c48', '#62883a'], locust: ['#7fa04a', '#8aa852'], willow: ['#8fa27a', '#9aac84'], elder: ['#4d6e32', '#567a36'],
    bush: ['#4a6a2e', '#56763a', '#3f6028', '#5f7e3c'], bramble: ['#3d5a28', '#4a6630', '#56723a', '#445f2c'],
  };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const tree = (sp, x, y, H, w, c, light = 0.6, colR = 0.3) => { const g = G(x, y); addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: g }); if (colR) col.addPolygon(boxPolyRot(x, -y, colR, colR, 0), 3, null, [g - 1, g + 3]); return g; };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: G(x, y) - 0.15 });
  // edera sul tronco: manicotto di foglie scure fino a metà altezza e qualche festone
  const ivy = (x, y, H, g) => {
    const h = H * (0.35 + rnd() * 0.3), r0 = 0.32 + rnd() * 0.15, cyl = new THREE.CylinderGeometry(r0 * 0.8, r0, h, 7, 3, true);
    const pp = cyl.attributes.position; for (let i = 0; i < pp.count; i++) { const f = 1 + (rnd() - 0.5) * 0.5; pp.setX(i, pp.getX(i) * f); pp.setZ(i, pp.getZ(i) * f); }
    cyl.translate(x, g + h / 2, -y); kit.add('leaf', cyl, pick(['#2c4220', '#33492a', '#26391c']));
    for (let k = 0; k < 2; k++) { const b = new THREE.IcosahedronGeometry(0.5 + rnd() * 0.4, 0); b.scale(1, 0.7, 1); b.translate(x + (rnd() - 0.5) * 0.8, g + h * (0.5 + rnd() * 0.5), -y + (rnd() - 0.5) * 0.8); kit.add('leaf', b, '#2f4523'); }
  };
  // rovi e vitalbe: cumuli bassi di foglie (geometria semplice, tanti)
  const bramble = (x, y, r = 1) => {
    const g = G(x, y), n = 2 + Math.floor(rnd() * 3), c = pick(TR.bramble);
    for (let k = 0; k < n; k++) { const R = (0.6 + rnd() * 0.8) * r, b = new THREE.IcosahedronGeometry(R, 0);
      const pp = b.attributes.position; for (let i = 0; i < pp.count; i++) { pp.setX(i, pp.getX(i) * (0.85 + rnd() * 0.3)); pp.setY(i, pp.getY(i) * (0.55 + rnd() * 0.2)); }
      b.translate(x + (rnd() - 0.5) * 1.6 * r, g + R * 0.25, -y + (rnd() - 0.5) * 1.6 * r); kit.add('leaf', b, c); }
  };
  // un albero del bosco ripariale: frassino/ontano, pioppo, robinia, salice; qualcuno coperto d'edera, qualcuno secco
  const riparian = (x, y, k = {}) => {
    const r = rnd(), tall = k.tall ?? 0.22;
    let g;
    if (r < tall) g = tree('aspen', x, y, 17 + rnd() * 8, 0.62 + rnd() * 0.18, pick(TR.poplar), 0.62);
    else if (r < tall + 0.2) g = tree('broad', x, y, 10 + rnd() * 4, 0.8 + rnd() * 0.2, pick(TR.locust), 0.68);
    else if (r < tall + 0.3) g = tree('broad', x, y, 8 + rnd() * 4, 1.1 + rnd() * 0.2, pick(TR.willow), 0.7);
    else if (r < 0.97) g = tree('broad', x, y, 9 + rnd() * 6, 0.85 + rnd() * 0.3, pick(TR.ash), 0.6);
    else { g = tree('dead', x, y, 9 + rnd() * 5, 0.8, '#6a5a4a', 0.6); }
    if (rnd() < (k.ivy ?? 0.25)) ivy(x, y, 11, g);
  };
  // zone e densità (per m²): alberi, arbusti, rovi
  // zone: densità per m² di alberi, arbusti, rovi; k: misto del bosco, bh/bw: altezza e larghezza degli arbusti, tm: distanza minima degli alberi dalle strade
  const Z = {
    boscoCurva: [1 / 34, 1 / 16, 1 / 14, { tall: 0.2, ivy: 0.3 }],
    scarpata: [1 / 80, 1 / 18, 1 / 6, { tall: 0.25, ivy: 0.45 }],
    prato: [1 / 900, 1 / 260, 1 / 400, { tall: 0.5, tm: 8 }],
    svincolo: [1 / 300, 1 / 120, 1 / 300, { tall: 0.4, tm: 7 }],
    boscoNord: [1 / 32, 1 / 18, 1 / 16, { tall: 0.38, ivy: 0.3 }],
    erbaNord: [1 / 260, 1 / 60, 1 / 80, { tall: 0.5, tm: 6 }],
    cappioOrlo: [1 / 45, 1 / 26, 1 / 30, { tall: 0.4 }],
    testa: [1 / 32, 1 / 22, 1 / 20, { tall: 0.3, ivy: 0.2 }],
    testaOrlo: [0, 1 / 30, 1 / 30, { bh: [1.4, 2.6] }],
    campo: [1 / 1400, 1 / 110, 0, { tall: 0.3, bh: [1.2, 2.4], bw: [0.8, 1.1] }],
    ciglioE: [0, 1 / 22, 1 / 40, { bh: [1.0, 2.2], bw: [0.8, 1.0] }],
    arbustiE: [1 / 90, 1 / 24, 1 / 40, { tall: 0.15, ivy: 0.35, small: true, bh: [1.5, 3.0] }],
    pratoE: [0, 1 / 220, 0, { bh: [1.2, 2.0] }],
    scarpataZ: [1 / 260, 1 / 16, 1 / 5, { small: true, ivy: 0.3, tm: 4.5, bh: [1.4, 3.0] }], // fra via Velo e via delle Zattere: rovi e arbusti (z176, z264)
    pratoZ: [1 / 2500, 1 / 300, 1 / 500, { tall: 0.5, tm: 9, bh: [1.0, 2.0] }],             // a ovest di via delle Zattere: prato e spiazzi aperti
  };
  // via delle Zattere più vicina: distanza e se il punto sta dal lato di via Velo
  const zNear = (x, y) => { let bd = 1e9, bp = null; for (let k = 0; k < ZP.length; k += 2) { const d = Math.hypot(ZP[k][0] - x, ZP[k][1] - y); if (d < bd) { bd = d; bp = ZP[k]; } } return bp ? { d: bd, p: bp } : null; };
  const zone = (x, y) => {
    const q = proj(x, y); if (!q || !q.out) return null;
    const { s, sd, d } = q; if (d < 6.2) return null;
    if (sd < 0) {
      if (s < 1088) return null;
      if (s < 1300) return d < 58 ? 'boscoCurva' : null;
      if (s < 1478) { const z = zNear(x, y); if (z && z.d < 26 && z.p[1] > -470) { const qz = proj(z.p[0], z.p[1]); return qz && d < qz.d ? 'scarpataZ' : 'pratoZ'; } return 'scarpata'; }
      if (s < 1545) return 'prato';
      if (s < 1652) return 'svincolo';
      if (s < 1800) return 'boscoNord';
      if (s < 1838) return 'erbaNord';
      if (s < 2140) return d > 82 ? 'cappioOrlo' : null;
      return d < 12 ? 'testaOrlo' : 'testa';
    }
    if (s < 1112) return null;
    if (s < 1215) return d < 36 ? 'campo' : null;
    if (s < 1492) return d < 13 ? 'ciglioE' : null;
    if (s < 1626) return d < 30 ? 'arbustiE' : null;
    if (s < 1838) return null;
    if (s < 2062) return d < 16 ? 'pratoE' : null;
    return d < 58 ? (d < 12 ? 'testaOrlo' : 'testa') : null;
  };
  { const ST = 2.0; let nT = 0, nB = 0, nR = 0;
    for (let y = vy(I1) + 1; y < vy(I0) - 1; y += ST) for (let x = vx(J0) + 1; x < vx(J1) - 1; x += ST) {
      const px = x + (rnd() - 0.5) * ST, py = y + (rnd() - 0.5) * ST, z = zone(px, py); if (!z) continue;
      const [pt, pb, pr, k] = Z[z], A = ST * ST, q = proj(px, py), far = q.d > 45 ? 0.7 : 1;
      const u = rnd();
      if (u < pt * A * far) { if (free(px, py, k.tm ?? 3.2)) { if (k.small) { const g = tree('broad', px, py, 6 + rnd() * 4, 0.8 + rnd() * 0.25, pick(TR.ash), 0.62); if (rnd() < (k.ivy ?? 0)) ivy(px, py, 7, g); } else riparian(px, py, k); nT++; } }
      else if (u < (pt + pb) * A * far) { if (free(px, py, 1.0)) { const [h0, h1] = k.bh ?? [2.0, 4.2], [w0, w1] = k.bw ?? [0.9, 1.3]; bush(px, py, h0 + rnd() * (h1 - h0), w0 + rnd() * (w1 - w0), pick(TR.bush)); nB++; } }
      else if (u < (pt + pb + pr) * A) { if (free(px, py, 0.7)) { bramble(px, py, 0.8 + rnd() * 0.6); nR++; } }
    }
    VP.counts = { nT, nB, nR }; }
  // sambuchi e noccioli sul ciglio del rilevato, a filo del guardrail (foto v1112-v1280: le chiome arrivano alla strada)
  for (let s = 1095; s < 1296; s += 3.2) { const [x, y] = at(s + rnd() * 1.5, -1, 6.8 + rnd() * 1.8); if (free(x, y, 0.4)) bush(x, y, 2.0 + rnd() * 1.2, 0.9 + rnd() * 0.2, pick(TR.elder)); }
  for (let s = 1660; s < 1800; s += 3.6) { const [x, y] = at(s + rnd() * 1.5, -1, 7.0 + rnd() * 1.6); if (free(x, y, 0.4)) bush(x, y, 2.0 + rnd() * 1.2, 0.9 + rnd() * 0.2, pick(TR.elder)); }
  // fotinie rosse davanti alle case (lato est, s 1745-1812) e platani capitozzati (s 1776-1796)
  for (let s = 1744; s < 1813; s += 2.4) { const [x, y] = at(s, 1, 6.4 + rnd() * 1.2); if (free(x, y, 0.3)) bush(x, y, 2.3 + rnd() * 0.7, 1.15, pick(['#9c3a30', '#8a2c2a', '#a8483a']), 0.5); }
  for (const s of [1778, 1784.5, 1791, 1797.5]) { const [x, y] = at(s, 1, 10.5); if (free(x, y, 0.5)) tree('pollard', x, y, 6.5 + rnd(), 0.8, '#5a8a3a'); }
  // filare di pioppi cipressini al margine dell'impianto e oltre la testa del ponte (foto v2064-v2176)
  for (let s = 1850; s < 2140; s += 9) { const [x, y] = at(s, -1, 92 + rnd() * 8); const q = proj(x, y); if (q && q.out && free(x, y, 1)) tree('aspen', x, y, 19 + rnd() * 6, 0.5, pick(TR.poplar), 0.62); }

  // ---------------------------------------------------------------- svincolo di via delle Zattere
  { // cumulo di lauro col contatore del gas e i paletti gialli (z22, z44)
    const [x, y] = [-1360.8, -224.0], g = G(x, y);
    hedgeBlob(kit, x, y, g, 3.6, 2.4, 2.6, '#3e5a2e');
    kit.base = new THREE.Matrix4().makeRotationY(0.5).setPosition(x + 2.6, g, -(y + 0.4));
    kit.box('metal', '#9aa1a3', -0.6, 0.6, 0, 1.25, -0.22, 0.22); kit.box('metal', '#868c8e', -0.65, 0.65, 1.25, 1.31, -0.27, 0.27); // armadio
    kit.box('dark', '#2b2d2e', -0.5, 0.5, 0.9, 1.1, 0.221, 0.225);
    kit.base = new THREE.Matrix4();
    for (const [dx, dy] of [[3.6, 1.8], [-3.0, 2.6]]) { const px = x + dx, py = y + dy, gg = G(px, py); kit.base = new THREE.Matrix4().makeTranslation(px, gg, -py);
      kit.box('matte', '#e8c832', -0.05, 0.05, 0, 1.2, -0.05, 0.05); const t = new THREE.ConeGeometry(0.16, 0.22, 3); t.translate(0, 1.32, 0); kit.add('matte', t, '#e8c832'); kit.base = new THREE.Matrix4(); }
    hedgeBlob(kit, -1349.5, -231.5, G(-1349.5, -231.5), 2.4, 1.8, 1.6, '#4a6a34'); // bosso tondo sull'isola (z0)
  }
  // pali della luce in cemento con i fili (z44, z66, z88)
  { const P = [[-1365.5, -232.0], [-1386.5, -240.5], [-1407, -249]].map(([x, y]) => [x, G(x, y) + 9.2, -y]);
    for (const [x, top, z] of P) { const g = top - 9.2, c = new THREE.CylinderGeometry(0.11, 0.17, 9.4, 8); c.translate(x, g + 4.7, z); kit.add('concrete', c, '#b2aea4'); kit.box('metal', '#6a6e70', x - 0.5, x + 0.5, top - 0.25, top - 0.17, z - 0.04, z + 0.04); col.addPolygon(boxPolyRot(x, z, 0.2, 0.2, 0), 9); }
    for (let k = 1; k < P.length; k++) for (const dz of [-0.4, 0.4]) { const A = P[k - 1], B = P[k]; for (let q = 0; q < 8; q++) { const t0 = q / 8, t1 = (q + 1) / 8, sag = (t) => Math.sin(t * Math.PI) * 0.5; bar(kit, 'dark', '#2a2a2a', [A[0] + (B[0] - A[0]) * t0 + dz, A[1] + (B[1] - A[1]) * t0 - 0.2 - sag(t0), A[2] + (B[2] - A[2]) * t0], [A[0] + (B[0] - A[0]) * t1 + dz, A[1] + (B[1] - A[1]) * t1 - 0.2 - sag(t1), A[2] + (B[2] - A[2]) * t1], 0.02, 0.02); } } }
  // segnali: divieto di sosta (z66), passaggio obbligatorio e freccia di curva al bivio del sentiero (z88), doppia curva (z242), delineatore (z176)
  const sign = (x, y, fx, fy, types, h = 2.2) => o.pole?.(x, y, fx, fy, types, h, { y0: G(x, y), force: true });
  sign(-1393.8, -221.6, 0.6, 0.8, ['noParking']);
  sign(-1394.6, -236.4, 0.1, 1, ['keepRight', 'chevron'], 1.0);
  sign(-1383.6, -397.5, -0.3, 1, ['doubleBend', 'keepRight'], 1.6);
  sign(-1366.2, -331.0, 0.2, -1, ['chevron'], 0.5);
  // pannello informativo del parco fluviale (z88): due montanti di legno, tettuccio, pannello verde
  { const x = -1398.6, y = -247.8, g = G(x, y);
    kit.base = new THREE.Matrix4().makeRotationY(1.35).setPosition(x, g, -y);
    for (const px of [-0.75, 0.75]) kit.box('wood', '#6a4a30', px - 0.06, px + 0.06, 0, 2.3, -0.06, 0.06);
    kit.box('matte', '#2f6a3a', -0.7, 0.7, 0.95, 2.0, -0.03, 0.03); kit.box('matte', '#e9e4d0', -0.62, 0.62, 1.05, 1.9, 0.031, 0.034);
    for (const sz of [-1, 1]) { const r = new THREE.BoxGeometry(1.8, 0.04, 0.42); r.rotateX(sz * 0.5); r.translate(0, 2.42, sz * 0.18); kit.add('wood', r, '#5a3e28'); }
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(x, -y, 0.9, 0.2, 1.35), 2.4); }
  // paletti delineatori bianchi con la fascia nera lungo via delle Zattere
  for (let k = 0; k < ZP.length; k += 4) { const a = ZP[k], b = ZP[Math.min(ZP.length - 1, k + 1)]; if (a[1] < -460 || a[1] > -240) continue;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, sd = (k / 4) % 2 ? 1 : -1, x = a[0] - dy / l * 3.4 * sd, y = a[1] + dx / l * 3.4 * sd, g = G(x, y);
    kit.base = new THREE.Matrix4().makeTranslation(x, g, -y); kit.box('matte', '#f2f2ee', -0.06, 0.06, 0, 1.05, -0.05, 0.05); kit.box('dark', '#1c1c1c', -0.061, 0.061, 0.72, 0.9, -0.051, 0.051); kit.box('led', '#ff9a30', -0.04, 0.04, 0.8, 0.86, -0.052, -0.05); kit.base = new THREE.Matrix4(); }
  // sbarra verde fra due cilindri di cemento all'imbocco dello spiazzo (z264) e blocchi di cemento sparsi (z110, z154, z286)
  { const A = [-1392.6, -415.2], B = [-1392.0, -420.4];
    for (const [x, y] of [A, B]) { const g = G(x, y), c = new THREE.CylinderGeometry(0.42, 0.45, 0.75, 14); c.translate(x, g + 0.37, -y); kit.add('concrete', c, '#9c9890'); col.addPolygon(boxPolyRot(x, -y, 0.45, 0.45, 0), 0.8); }
    const ga = G(...A), gb = G(...B); bar(kit, 'metal', '#2f6a44', [A[0], ga + 0.62, -A[1]], [B[0], gb + 0.62, -B[1]], 0.07, 0.07); bar(kit, 'metal', '#2f6a44', [A[0], ga + 0.4, -A[1]], [B[0], gb + 0.4, -B[1]], 0.05, 0.05);
    for (const [x, y, a] of [[-1395.5, -266.5, 0.3], [-1394.0, -306.2, 1.1], [-1405.5, -431.5, 0.5], [-1409.0, -470.5, 2.0], [-1366.0, -286.2, 0.2]]) { const g = G(x, y); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, g, -y); kit.box('concrete', '#a6a298', -0.6, 0.6, -0.1, 0.55, -0.35, 0.35); kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.6, 0.35, a), 0.6); } }
  // nel prato: l'auto bianca in fondo allo sterrato e il cartello marrone (z132)
  { const x = -1359.6, y = -280.8, g = G(x, y), m = makeCarModel('#e8e8e4');
    m.position.set(x, g + 0.05, -y); m.rotation.y = 1.25; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, 1.25), 1.4);
    sign(-1381.8, -285.4, 1, 0.1, ['dir:PERCORSO NATURA'], 1.6); }

  // ---------------------------------------------------------------- ciclabile del cappio: staccionata marrone sul lato verso il fondo
  const rail2 = (P, sideFn, step = 2.0, off = 1.55) => { // P: polilinea (dati); sideFn(a, b) → +1 sinistra / -1 destra del verso
    const cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    let prev = null, k = 1;
    for (let t = 0; t <= cum[cum.length - 1] + 1e-6; t += step) {
      while (k < P.length - 1 && cum[k] < t) k++;
      const a = P[k - 1], b = P[k], L = cum[k] - cum[k - 1] || 1, u = (t - cum[k - 1]) / L, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, sd = sideFn(a, b);
      const x = a[0] + (b[0] - a[0]) * u - ty * sd * off, y = a[1] + (b[1] - a[1]) * u + tx * sd * off, g = G(x, y), cur = [x, g, -y];
      kit.base = new THREE.Matrix4().makeTranslation(x, g, -y); kit.box('wood', '#6b4a30', -0.06, 0.06, -0.2, 1.12, -0.06, 0.06); kit.base = new THREE.Matrix4();
      if (prev && Math.hypot(cur[0] - prev[0], cur[2] - prev[2]) < step * 1.8) { for (const hh of [0.5, 1.02]) bar(kit, 'wood', '#5e4028', [prev[0], prev[1] + hh, prev[2]], [cur[0], cur[1] + hh, cur[2]], 0.07, 0.1);
        col.addPolygon([[prev[0], prev[2]], [cur[0], cur[2]], [cur[0] + 0.05, cur[2] + 0.05], [prev[0] + 0.05, prev[2] + 0.05]], 1.1, null, [Math.min(prev[1], cur[1]) - 0.5, Math.max(prev[1], cur[1]) + 1.1]); }
      prev = cur;
    }
  };
  if (VP.cycle) {
    const away = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, q1 = proj(m[0] - dy / l * 4, m[1] + dx / l * 4), q2 = proj(m[0] + dy / l * 4, m[1] - dx / l * 4); return (q1?.d ?? 0) > (q2?.d ?? 0) ? 1 : -1; };
    rail2(VP.cycle.filter((p) => { const q = proj(p[0], p[1]); return q && q.out; }), away);
  }
  if (VP.cross) { rail2(VP.cross.slice(1), () => 1, 2.0); rail2(VP.cross.slice(1), () => -1, 2.0); }

  // ---------------------------------------------------------------- attraversamento pedonale e ciclabile con semaforo (s ≈ 1650)
  if (VP.cross) {
    const [cx, cy] = VP.cross[0], q0 = proj(cx, cy), s0 = q0 ? q0.s : 1650, q = ch.at(s0);
    const R = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x, 0, -q.y); // x lungo la via, z a destra
    kit.base = R;
    for (let z = -3.2; z <= 3.21; z += 1.0) kit.box('paint', '#ecebe4', -1.9, 1.9, 0.06, 0.068, z - 0.25, z + 0.25); // strisce zebrate
    for (let z = -3.4; z <= 3.41; z += 0.9) kit.box('paint', '#ecebe4', 2.3, 2.8, 0.06, 0.068, z - 0.25, z + 0.25);  // quadrotti della ciclabile
    kit.base = new THREE.Matrix4();
    for (const sd of [-1, 1]) { const [x, y] = at(s0 - sd * 3.2, sd, 3.6 + 0.9), face = sd > 0 ? Math.atan2(-q.tx, q.ty) : Math.atan2(q.tx, -q.ty); // la testa guarda chi arriva
      kit.base = new THREE.Matrix4().makeRotationY(face).setPosition(x, 0, -y);
      { const c = new THREE.CylinderGeometry(0.06, 0.07, 3.6, 10); c.translate(0, 1.8, 0); kit.add('metal', c, '#3a3d40'); }
      kit.box('dark', '#1f2123', -0.16, 0.16, 2.45, 3.4, 0.07, 0.31); kit.box('dark', '#141516', -0.24, 0.24, 2.4, 3.45, 0.05, 0.07); // testa a tre luci e pannello di contrasto
      for (const [yy, c] of [[3.18, '#5a1a14'], [2.93, '#6a5216'], [2.68, '#2bd86a']]) { const d = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 14); d.rotateX(Math.PI / 2); d.translate(0, yy, 0.325); kit.add(c === '#2bd86a' ? 'led' : 'matte', d, c); kit.box('dark', '#1f2123', -0.12, 0.12, yy + 0.1, yy + 0.12, 0.31, 0.45); }
      kit.box('dark', '#1f2123', -0.1, 0.1, 2.05, 2.35, -0.25, -0.07); kit.box('matte', '#e8c832', -0.08, 0.08, 1.1, 1.35, 0.07, 0.17); // luce pedonale e pulsantiera gialla
      kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3.6);
      o.pole?.(x + q.tx * 0.9 * sd, y + q.ty * 0.9 * sd, -q.tx * sd, -q.ty * sd, ['pedestrian', 'bikePath'], 1.9, { force: true }); }
  }
  // barriera antirumore verde sul lato est (s 1628-1668, foto v1644)
  { for (let s = 1628; s < 1668; s += 2) { const [x0, y0] = at(s, 1, 5.0), [x1, y1] = at(s + 2, 1, 5.0), a = Math.atan2(y1 - y0, x1 - x0);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x0, 0, -y0);
      kit.box('matte', '#2f4a36', 0, 2.0, 0, 2.25, -0.06, 0.06); for (let yy = 0.3; yy < 2.2; yy += 0.45) kit.box('matte', '#3a5a42', 0, 2.0, yy, yy + 0.04, 0.06, 0.075);
      kit.box('metal', '#5a5e60', -0.06, 0.06, 0, 2.35, -0.09, 0.09); kit.base = new THREE.Matrix4();
      col.addPolygon([[x0, -y0], [x1, -y1], [x1 + 0.1, -y1 - 0.1], [x0 + 0.1, -y0 - 0.1]], 2.3); } }
  // cartello d'inizio paese (s 1702, lato ovest)
  { const s = 1703, [x, y] = at(s, -1, 3.6 + 1.6), q = ch.at(s), rot = Math.atan2(q.tx, -q.ty); // guarda verso il ponte (chi entra in paese)
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y); for (const d of [-0.62, 0.62]) kit.box('metal', '#9aa0a5', d - 0.035, d + 0.035, 0, 2.75, -0.08, -0.01); kit.box('metal', '#8a8f94', -0.82, 0.82, 1.83, 2.71, -0.012, 0); kit.base = new THREE.Matrix4();
    const tex = textTex('paese', 512, 272, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#111'; g.font = 'bold 82px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FONTANIVA', w / 2, h / 2); });
    const m = o.planeMesh ? o.planeMesh(1.6, 0.85, tex) : null;
    if (m) { m.matrix.makeRotationY(rot).setPosition(x + Math.sin(rot) * 0.004, 2.27, -y + Math.cos(rot) * 0.004); scene.add(m); }
    col.addPolygon(boxPolyRot(x, -y, 0.8, 0.1, rot), 2.7); }
  // portale a bandiera con le direzioni (s 2036, lato est)
  { const s = 2036, q = ch.at(s), [x, y] = at(s, 1, 3.6 + 2.6), a = Math.atan2(q.ty, q.tx);
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); // x lungo la via, z verso destra (esterno)
    { const c = new THREE.CylinderGeometry(0.22, 0.26, 7.4, 14); c.translate(0, 3.7, 0); kit.add('metal', c, '#9aa0a5'); }
    kit.box('metal', '#9aa0a5', -0.12, 0.12, 6.6, 6.85, -5.6, 0); kit.box('metal', '#9aa0a5', -0.1, 0.1, 5.1, 5.3, -5.6, 0); for (let z = -5.2; z < -0.2; z += 1.2) bar(kit, 'metal', '#9aa0a5', [0, 5.2, z], [0, 6.7, z + 0.6], 0.06, 0.06);
    kit.box('matte', '#8a8f94', -0.18, -0.1, 4.4, 7.1, -6.4, -1.3); // retro del pannello
    kit.base = new THREE.Matrix4();
    const tex = textTex('portale', 512, 300, (g, w, h) => { g.fillStyle = '#1d5bb5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f4f0'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f4f4f0'; g.font = 'bold 58px Arial'; g.textAlign = 'left'; g.fillText('\u2191 VICENZA', 40, 110); g.fillText('\u2197 CITTADELLA', 40, 220); });
    const m = o.planeMesh ? o.planeMesh(4.6, 2.7, tex) : null;
    if (m) { const [px, py] = at(s - 0.2, 1, 2.3); m.matrix.makeRotationY(Math.atan2(-q.tx, q.ty)).setPosition(px, 5.75, -py); scene.add(m); } // guarda chi arriva
    col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 7); }
}
// ---------------------------------------------------------------- cavalcavia: rilevato, impalcato, spalle, pila, guardrail, lampioni
function overpassLot(o) {
  if (!OV.ok) return;
  const { kit, col, scene } = o, { Q, T, prof, s0, s1, w, hw, slope } = OV;
  // campioni ogni ~2 m lungo l'asse
  const S = []; { let last = -9; for (let k = 0; k < Q.length; k++) if (T[k] - last >= 1.9 || k === Q.length - 1) { const a = Q[Math.max(0, k - 1)], b = Q[Math.min(Q.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    S.push({ k, x: Q[k][0], y: Q[k][1], t: T[k], h: prof(T[k]), tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }); last = T[k]; } }
  const off = (p, d) => [p.x - p.ty * d, p.y + p.tx * d]; // d > 0 a sinistra del verso (414 → 177 → 178)
  const span = (p) => p.t > s0 && p.t < s1;
  // superficie della carreggiata (tutta: anche i tratti a raso, world.js non le disegna più)
  const road = sheet(o, S.map((p) => [-w / 2, -w / 4, 0, w / 4, w / 2].map((d) => [...off(p, d), p.h])), 'asphalt', 0.09, '#4d4d4f');
  o.world?.grassSources?.push({ mesh: road, kind: 'none', flat: true, block: true });
  for (const d of [-(w / 2 - 0.3), w / 2 - 0.3]) sheet(o, S.map((p) => [d - 0.075, d + 0.075].map((e) => [...off(p, e), p.h])), 'concrete', 0.1, '#e6e6de'); // strisce di margine
  // rilevato: banchina erbosa fino al guardrail e scarpate 2:3 fino al terreno, a tratti continui fuori dall'impalcato
  const NS = 7, runs = []; let cur = null;
  for (const p of S) { const ok = !span(p) && p.h > 0.04; if (ok) { if (!cur) runs.push(cur = []); cur.push(p); } else cur = null; }
  for (const R of runs) for (const sd of [-1, 1]) {
    let wall = null; const walls = [];
    const rows = R.map((p) => { const cols = [[...off(p, sd * (w / 2)), p.h], [...off(p, sd * hw), p.h]], av = OV.AV[p.k][sd > 0 ? 1 : 0], full = (p.h + 1.8) * slope, run = Math.min(full, av);
      let top = 0, foot = 0, wx = 0, wy = 0;
      for (let c = 1; c <= NS; c++) { const d = hw + run * c / NS, [x, y] = off(p, sd * d), e = p.h - (d - hw) / slope, b = ovBase(x, y); cols.push([x, y, Math.max(e, b - 0.25)]); if (c === NS) { top = e; foot = b; wx = x; wy = y; } }
      // la scarpata non ci sta: muro di sostegno in cemento al piede
      if (top > foot + 0.15) { if (!wall) walls.push(wall = []); wall.push([wx, wy, top + 0.1, foot - 0.4]); } else wall = null;
      return cols; });
    sheet(o, rows, 'grass', 0.02, '#5a6c36');
    for (const Wl of walls) for (let k = 1; k < Wl.length; k++) { const [x0, y0, t0, f0] = Wl[k - 1], [x1, y1, t1, f1] = Wl[k], tp = (t0 + t1) / 2, ft = Math.min(f0, f1);
      bar(kit, 'concrete', '#94928c', [x0, (tp + ft) / 2, -y0], [x1, (tp + ft) / 2, -y1], 0.35, tp - ft); bar(kit, 'concrete', '#a4a29c', [x0, tp + 0.05, -y0], [x1, tp + 0.05, -y1], 0.45, 0.1);
      col.addPolygon([[x0, -y0], [x1, -y1], [x1 + 0.1, -y1 + 0.1], [x0 + 0.1, -y0 + 0.1]], tp - ft, null, null); }
  }
  // impalcato: soletta, travi a cassone, cordoli e veletta; spalle con muri d'ala che chiudono la scarpata
  const SP = S.filter(span), conc = '#9e9c96', concD = '#8c8a84';
  const sp0 = S.filter((p) => p.t <= s0).pop(), sp1 = S.find((p) => p.t >= s1);
  const DK = [sp0, ...SP, sp1].filter(Boolean);
  for (let k = 1; k < DK.length; k++) { const a = DK[k - 1], b = DK[k], A = (d, z) => [...off(a, d), a.h + z], B = (d, z) => [...off(b, d), b.h + z], W3 = (p) => [p[0], p[2], -p[1]];
    bar(kit, 'concrete', conc, W3(A(0, -0.25)), W3(B(0, -0.25)), 2 * hw + 0.3, 0.5); // soletta
    for (const d of [-hw * 0.62, 0, hw * 0.62]) bar(kit, 'concrete', concD, W3(A(d, -1.05)), W3(B(d, -1.05)), 1.4, 1.1); // cassoni
    for (const sd of [-1, 1]) { bar(kit, 'concrete', '#a8a6a0', W3(A(sd * (hw - 0.05), 0.15)), W3(B(sd * (hw - 0.05), 0.15)), 0.6, 0.5); // cordolo
      bar(kit, 'concrete', '#a09e98', W3(A(sd * (hw + 0.2), -0.25)), W3(B(sd * (hw + 0.2), -0.25)), 0.12, 1.1); } // veletta
  }
  for (const p of [sp0, sp1]) { if (!p) continue;
    const away = p === sp0 ? -1 : 1, g0 = Math.min(ovBase(...off(p, 0)), ovBase(...off(p, hw)), ovBase(...off(p, -hw))), run = (p.h + 1.8) * slope, a = Math.atan2(p.ty, p.tx);
    const sh = new THREE.Shape(); sh.moveTo(-(hw + run), g0 - 0.6); sh.lineTo(-(hw + run), g0 + 0.3); sh.lineTo(-hw - 0.4, p.h + 0.4); sh.lineTo(hw + 0.4, p.h + 0.4); sh.lineTo(hw + run, g0 + 0.3); sh.lineTo(hw + run, g0 - 0.6); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }); // x locale = sinistra, y = quota, z = verso
    const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(-p.ty * away, 0, -p.tx * away), new THREE.Vector3(0, 1, 0), new THREE.Vector3(p.tx * away, 0, -p.ty * away)).setPosition(p.x, 0, -p.y);
    g.applyMatrix4(M); g.translate(-p.tx * away * 0.7, 0, p.ty * away * 0.7); kit.add('concrete', g, '#9c9a94');
    // paramento della spalla sotto l'impalcato e banchina d'appoggio
    const [fx, fy] = [p.x + p.tx * away * 0.3, p.y + p.ty * away * 0.3];
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(fx, 0, -fy);
    kit.box('concrete', '#93918b', -0.5, 0.5, g0 - 0.6, p.h - 1.6, -hw - 0.6, hw + 0.6);
    kit.box('concrete', '#a5a39d', -0.9, 0.9, p.h - 1.75, p.h - 1.6, -hw - 0.3, hw + 0.3);
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(fx, -fy, 0.6, hw + run, a), p.h + 0.4, null, [g0 - 1, p.h - 0.5]);
  }
  // pila: due fusti tondi e pulvino nello spartitraffico, nel verso delle carreggiate
  for (const pr of OV.piers) { const p = S.reduce((b, q) => (Math.abs(q.t - pr.t) < Math.abs(b.t - pr.t) ? q : b)), g0 = ovBase(p.x, p.y);
    for (const d of [-hw * 0.5, hw * 0.5]) { const [x, y] = off(p, d), c = new THREE.CylinderGeometry(0.55, 0.6, p.h - 1.6 - g0 + 0.3, 20); c.translate(x, (p.h - 1.6 + g0 - 0.3) / 2, -y); kit.add('concrete', c, '#9a9892'); col.addPolygon(boxPolyRot(x, -y, 0.6, 0.6, 0), p.h - 1.6, null, [g0 - 1, p.h - 1.6]); }
    const [a0, a1] = [off(p, -hw + 0.4), off(p, hw - 0.4)]; bar(kit, 'concrete', '#a19f99', [a0[0], p.h - 1.9, -a0[1]], [a1[0], p.h - 1.9, -a1[1]], 1.4, 0.7);
  }
  // guardrail a doppia onda sul rilevato, ringhiera da ponte sull'impalcato
  const GR = w / 2 + 0.9;
  for (const sd of [-1, 1]) { let prev = null;
    S.forEach((p, k) => {
      const onDeck = span(p) || p === sp0 || p === sp1, [x, y] = off(p, sd * (onDeck ? hw - 0.25 : GR)), h = p.h + (onDeck ? 0.4 : 0), cur = [x, h, -y];
      if (p.h < 0.5 && !onDeck) { prev = null; return; }
      if (onDeck) { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.ty, p.tx)).setPosition(x, h, -y); kit.box('metal', '#8f9599', -0.05, 0.05, 0, 1.1, -0.05, 0.05); kit.base = new THREE.Matrix4(); }
      else { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.ty, p.tx)).setPosition(x, h - 0.4, -y); kit.box('metal', '#8a8f93', -0.06, 0.06, 0, 1.2, -0.04, 0.04); kit.base = new THREE.Matrix4(); }
      if (prev) {
        if (onDeck) { for (const hh of [0.45, 0.75]) bar(kit, 'metal', '#b6babd', [prev[0], prev[1] + hh, prev[2]], [x, h + hh, -y], 0.08, 0.3); bar(kit, 'metal', '#9da2a6', [prev[0], prev[1] + 1.12, prev[2]], [x, h + 1.12, -y], 0.07, 0.07); }
        else { bar(kit, 'metal', '#b9bdc0', [prev[0], prev[1] + 0.6, prev[2]], [x, h + 0.6, -y], 0.1, 0.32); bar(kit, 'metal', '#a9adb0', [prev[0], prev[1] + 0.6, prev[2]], [x, h + 0.6, -y], 0.14, 0.1); }
        col.addPolygon([[prev[0], prev[2]], [x, -y], [x + 0.06, -y + 0.06], [prev[0] + 0.06, prev[2] + 0.06]], 1.2, null, [Math.min(prev[1], h) - 0.6, Math.max(prev[1], h) + 1.3]);
      }
      prev = cur;
    }); }
  // lampioni a stelo con sbraccio sul lato esterno della rampa (v1980)
  for (let t = OV.tA + 18; t < OV.tE - 25; t += 38) { const p = S.reduce((b, q) => (Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b)); lamp(p, -1); }
  for (let t = OV.tW - 60; t < OV.tW; t += 38) { const p = S.reduce((b, q) => (Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b)); lamp(p, 1); }
  function lamp(p, sd) { const [x, y] = off(p, sd * (GR + 0.6)), g = p.h - 0.05, a = Math.atan2(-p.tx * sd, -p.ty * sd) ; // sbraccio verso la carreggiata
    const c = new THREE.CylinderGeometry(0.07, 0.13, 10, 12); c.translate(x, g + 5, -y); kit.add('metal', c, '#9aa0a5');
    const [ex, ey] = off(p, sd * (GR - 1.6)); bar(kit, 'metal', '#9aa0a5', [x, g + 9.8, -y], [ex, g + 10.1, -ey], 0.07, 0.07);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(ey - y, -(ex - x)) ).setPosition(ex, g + 10.05, -ey); kit.box('dark', '#4a4e52', -0.35, 0.35, -0.08, 0.06, -0.16, 0.16); kit.box('matte', '#eef0ea', -0.3, 0.3, -0.09, -0.08, -0.12, 0.12); kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 10, null, [g - 1, g + 10]); }
  // divieto d'accesso in fondo alla rampa, per chi arriva da via Velo (v1868)
  { const p = S.reduce((b, q) => (Math.abs(q.t - (OV.tE - 14)) < Math.abs(b.t - (OV.tE - 14)) ? q : b)), [x, y] = off(p, w / 2 + 1.0);
    o.pole?.(x, y, p.tx, p.ty, ['noEntry'], 1.9, { y0: p.h, force: true }); }

  // la torre piezometrica dell'acquedotto è in velo_svincolo.js
}
// cumulo di siepe libera (lauro, bosso) su base piatta
function hedgeBlob(kit, x, y, g, rx, rz, h, c) {
  const b = new THREE.SphereGeometry(1, 12, 8); const pp = b.attributes.position;
  for (let i = 0; i < pp.count; i++) { const n = 1 + Math.sin(i * 7.31) * 0.06; pp.setXYZ(i, pp.getX(i) * rx * n, Math.max(-0.1, pp.getY(i)) * h * n, pp.getZ(i) * rz * n); }
  b.translate(x, g, -y); kit.add('leaf', b, c);
}
