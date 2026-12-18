// Via Roma oltre il condominio: via Risorgimento (dritta verso ovest) e via Angelo Velo (verso sud-ovest, in rilevato).
// Strumenti comuni ai moduli della zona (velo.js, fornace.js, velo_nord.js, velo_cuneo.js, velo_sud.js) e quote del suolo.
// Quote (foto Street View 2025-04, l00-l06, v00-v09, r740-r902): la carreggiata principale di via Angelo Velo corre in
// rilevato col guardrail sui due cigli; a sud la corsia laterale (OSM "Via Angelo Velo" residenziale) e i lotti oltre
// (case, fornace) scendono da quota 0 all'imbocco a -1.2 al muro di cemento (x -772), -2.3 nel tratto centrale, poi
// risalgono fino a ricongiungersi a x -871. Il cuneo fra via Risorgimento e via Angelo Velo (prato coi giovani alberi)
// sta 1.4 m sotto, con le scarpate verso le due strade; a ovest (x < -868) le case del cuneo tornano a quota strada.
import * as THREE from 'three';
import { geo, I, shade, framesOf, fromEnd, win, french } from './casekit.js';

// ---------------------------------------------------------------- terne e aiuti (come in ovestaz.js / foibe.js)
export const frame = (O, ang) => {
  const c = Math.cos(ang), s = Math.sin(ang), p = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
  const uv = (x, y) => { const dx = x - O[0], dy = y - O[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  return { p, uv, ang, M: new THREE.Matrix4().makeRotationY(ang).setPosition(O[0], 0, -O[1]), R: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] };
};
export const fac = (kit, R, k, fn) => { const e = framesOf(R)[k]; kit.base = e.M; fn(fromEnd(e, R[[0, 1, 3, 0][k]]), e.L, e); I(kit); };
export const span = (t, a, b) => { const p = t(a), q = t(b); return p < q ? [p, q] : [q, p]; };
export const tube = (kit, A, B, r = 0.024, col = '#2a2a28') => { const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(); if (L < 0.005) return; const g = new THREE.CylinderGeometry(r, r, L, 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo(kit, 'metal', g, col, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); };
export const done = (bd, h, hc = h) => { bd.h = h; if (bd.collider) bd.collider.height = hc; };
export const wn_ = (kit, x, y, w, h, o = {}) => win(kit, x, y, w, h, { recess: -0.03, ...o });
export const fr_ = (kit, x, y, w, h, o = {}) => french(kit, x, y, w, h, { recess: -0.03, ...o });
export function sdoor(kit, x, y, w, h, col, o = {}) { // porta in superficie: anta, vetro o specchiature, telaio, maniglia, soglia
  const fc = o.frame ?? shade(col, 0.8), a = x - w / 2, b = x + w / 2, z = o.z ?? 0;
  kit.box('matte', col, a, b, y, y + h, z, z + 0.03);
  if (o.glazed) { kit.box('glass', '#2e3a42', a + 0.14, b - 0.14, y + h * 0.32, y + h - 0.18, z + 0.03, z + 0.036); if (w > 1.4) kit.box('matte', col, x - 0.04, x + 0.04, y, y + h, z + 0.03, z + 0.05); }
  if (o.panels) for (const yy of [y + 0.2, y + h * 0.52]) kit.box('matte', shade(col, 0.86), a + 0.14, b - 0.14, yy, yy + h * 0.3, z + 0.03, z + 0.045);
  kit.box('matte', fc, a - 0.07, a + 0.02, y, y + h + 0.07, z, z + 0.065); kit.box('matte', fc, b - 0.02, b + 0.07, y, y + h + 0.07, z, z + 0.065); kit.box('matte', fc, a - 0.07, b + 0.07, y + h, y + h + 0.07, z, z + 0.065);
  kit.box('metal', o.handle ?? '#c9cccf', b - 0.22, b - 0.18, y + 0.95, y + (o.bar ? 1.75 : 1.1), z + 0.03, z + 0.09);
  if (o.step !== null) kit.box('matte', o.step ?? '#cfcac0', a - 0.12, b + 0.12, y - 0.16, y + 0.01, z - 0.02, z + 0.32);
}
export const c01 = (t) => Math.max(0, Math.min(1, t));
export const sm = (t) => { t = c01(t); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const ys = (a, b, st) => { const r = []; for (let y = a; y < b - 1e-6; y += st) r.push(y); r.push(b); return r; };
export const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

// ---------------------------------------------------------------- assi delle strade
export function chain(P) {
  const seg = []; let L = 0;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, l, s: L, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }); L += l; }
  const at = (s) => { const g = seg.find((q) => s <= q.s + q.l) || seg[seg.length - 1], t = Math.max(0, s - g.s); return { x: g.a[0] + g.tx * t, y: g.a[1] + g.ty * t, tx: g.tx, ty: g.ty, nx: -g.ty, ny: g.tx }; }; // n = sinistra
  const proj = (x, y) => { let best = null; for (const g of seg) { const t = Math.max(0, Math.min(g.l, (x - g.a[0]) * g.tx + (y - g.a[1]) * g.ty)), px = g.a[0] + g.tx * t, py = g.a[1] + g.ty * t, d = Math.hypot(x - px, y - py);
    if (!best || d < best.d) best = { d, s: g.s + t, l: (x - px) * -g.ty + (y - py) * g.tx }; } return best; }; // l > 0 a sinistra
  return { L, at, proj };
}
// carreggiata principale di via Angelo Velo (dall'imbocco su via Roma verso sud-ovest): a sinistra il lato sud (corsia laterale)
export const MAIN = chain([[-745, -157], [-781, -173], [-848, -225], [-967, -316]]);
export const MW = 3.75;                                   // mezza carreggiata principale
// corsia laterale bassa (OSM "Via Angelo Velo" residenziale): dall'imbocco su via Roma fino al ricongiungimento a x -871
export const LANE = chain([[-745, -157], [-747, -167], [-761, -174], [-776, -183], [-803, -205], [-837, -229], [-871, -255]]);
export const LW = 2.5;
// profondità lungo la carreggiata principale (ascissa s)
const DK = [[0, 0], [9, 0], [32, -1.2], [55, -2.3], [118, -2.3], [138, -1.0], [152, 0]];
export const depthS = (s) => { for (let i = 1; i < DK.length; i++) if (s <= DK[i][0]) { const [a, ha] = DK[i - 1], [b, hb] = DK[i]; return ha + (hb - ha) * sm((s - a) / (b - a)); } return 0; };
// larghezza orizzontale della scarpata sotto il ciglio sud (al muro di cemento è quasi verticale)
const slopeW = (s) => (s > 16 && s < 44 ? 0.35 : 4.6);
export const fadeE = (x) => c01((-752 - x) / 8);                      // a est (verso via Roma) i lotti restano a quota strada
const fadeC = (x) => Math.min(c01((-790 - x) / 15), c01((x + 868) / 16)); // il cuneo è ribassato solo fra x -868 e -790
export const RISE = -159.0;                               // ciglio sud di via Risorgimento
// zone
const EDGE_S = (s) => { const q = MAIN.at(s); return [q.x + q.nx * (MW + 0.3), q.y + q.ny * (MW + 0.3)]; };
const EDGE_N = (s) => { const q = MAIN.at(s); return [q.x - q.nx * (MW + 0.3), q.y - q.ny * (MW + 0.3)]; };
export const SPOLY = (() => { const P = []; for (let s = 9; s <= 152.01; s += 2) P.push(EDGE_S(s)); P.push([-878.0, P[P.length - 1][1]], [-878.0, -300.0], [-752.0, -300.0], [-752.0, P[0][1]]); return P; })();
export const CPOLY = (() => { const P = []; for (let s = 44; s <= 196.01; s += 2) P.push(EDGE_N(s)); P.push([-906.0, P[P.length - 1][1]], [-906.0, RISE], [P[0][0], RISE]); return P; })();
// quota del suolo (dati) o null fuori dalle zone ribassate
export function veY(x, y) {
  if (x > -745 || x < -910 || y > RISE || y < -301) return null;
  if (inPoly(x, y, SPOLY)) { const p = MAIN.proj(x, y), d = p.l - (MW + 0.3); return depthS(p.s) * fadeE(x) * c01(d / slopeW(p.s)); }
  if (inPoly(x, y, CPOLY)) { const p = MAIN.proj(x, y), d = -p.l - (MW + 0.3); return -1.4 * fadeC(x) * c01(d / 3.5) * c01((RISE - y) / 3.5); }
  return null;
}
export const gy = (x, y) => veY(x, y) ?? 0;
