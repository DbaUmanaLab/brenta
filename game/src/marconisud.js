// Via Marconi, lato sud davanti al cancello del parco della villa (rilievo Street View 2025-04 e ortofoto). Coordinate "dati":
// x est, y nord; mondo = (x, quota, -y).
//  A) la villa gialla (367672391): due piani e il sottotetto con le finestrelle a grata, cornici bianche lavorate (timpani curvi al
//     piano nobile, chiave di volta al piano terra), portoncino verde con la lunetta, cornicione a mensole; davanti la striscia di
//     porfido con la ringhiera a croci; a ovest il cancello carraio nero fra i pilastri in pietra e il tiglio potato a palla;
//  B) il prato a ovest: muretto con la siepe e i pilastrini lungo la strada, alberello col tutore, arbusti, l'acero rosso;
//  E) la casa bianca con gli scuri verdi e il garage dietro la villa (non mappata: aggiunta qui alla mappa).
// La ciclabile davanti alla villa nella mappa passa sotto la facciata: si sposta verso la strada di 1,2 m.
import * as THREE from 'three';
import { DETAILED, SPEC_H, mulberry, boxPolyRot, hipRoof, palazzo, makeCtx } from './landmarks.js';
import { facadeKit } from './facade.js';
import { massKit } from './fornaci.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';

export const MS_A = 367672391, MS_E = 9101001;
// riferimento di via Marconi: t lungo la via verso est-nord-est, d verso sud (lato della villa)
const O = [288.9, 249.2], U = [0.745, 0.667], N = [0.667, -0.745];
const MS = (t, d = 0) => [O[0] + U[0] * t + N[0] * d, O[1] + U[1] * t + N[1] * d];
const A_T0 = 11.7, A_T1 = 21.8, A_D0 = 9.72, A_D1 = 17.6, A_H = 7.1, A_E = 0.75, A_P = 0.3;
const A_P4 = [MS(A_T1, A_D0), MS(A_T0, A_D0), MS(A_T0, A_D1), MS(A_T1, A_D1)];
const E_P4 = [[305.5, 231.2], [318.2, 232.8], [317.4, 238.6], [304.7, 237.0]];
const E_SPEC = { h: 6.4, floors: 2, wall: '#f1efe8', trim: '#e4e1d8', shutter: '#4c6a46', shutterType: 'wood', roof: 'hip', roofCol: '#6a5850', eave: 0.6, pitch: 0.3,
  chimneys: 1, winW: 1.0, winH: 1.3, spacing: 2.8, mainDir: [-0.12, 0.99], ground: 'garage', garages: 1, garage: '#d7d3c8' };
DETAILED.add(MS_A); SPEC_H.set(MS_A, A_H + 0.1 + A_E * A_P + 3.94 * A_P);
DETAILED.add(MS_E); SPEC_H.set(MS_E, E_SPEC.h);
export const VB_IDS = { 367669974: 4.7, 367674679: 4.7, 367676115: 4.3 }; // villa bassa a tetto piano all'angolo di via Verdi
for (const [id, h] of Object.entries(VB_IDS)) { DETAILED.add(Number(id)); SPEC_H.set(Number(id), h + 0.1); }

export function prepareMarconiSud(map) {
  for (const b of map.buildings) if (b.id === MS_A) b.poly = A_P4.map((p) => [...p]);
  if (!map.buildings.some((b) => b.id === MS_E)) map.buildings.push({ id: MS_E, k: 'house', h: E_SPEC.h + 1.6, poly: E_P4.map((p) => [...p]), holes: [] });
  for (const r of map.roads) if (r.t === 'cycleway') for (const p of r.pts) if (Math.hypot(p[0] - 307.7, p[1] - 254.6) < 0.3) { p[0] -= N[0] * 1.2; p[1] -= N[1] * 1.2; }
}

export function buildMarconiSud({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!Bm.has(MS_A)) return;
  const noRoad = kit.noRoad; kit.noRoad = true;
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, hole } = fk;
  const { tubeL, pavePoly, mass, eave } = massKit(kit, fk);
  const r = mulberry(6620);
  const M4 = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y);
  const ROT = Math.atan2(U[1], U[0]); // x locale lungo +t, z locale verso +d (sud)
  const MT = (t, d, h = 0) => { const p = MS(t, d); return M4(p[0], p[1], ROT, h); };
  const W3 = (t, d, h) => { const p = MS(t, d); return [p[0], h, -p[1]]; };
  const lineCol = (a, b, th, h) => col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, th, Math.atan2(b[1] - a[1], b[0] - a[0])), h);

  // =========================================================== A. villa gialla
  const WALL = '#e6d088', BASE = '#cdb574', WH = '#f3efe3', GR = '#3c5446';
  {
    let openings = [];
    const surround = (a, b, y0, y1, w = 0.14, dz = 0.05) => { for (const [p, q] of [[a - w, a], [b, b + w]]) kit.box('matte', WH, p, q, y0 - w, y1 + w, 0, dz); kit.box('matte', WH, a, b, y1, y1 + w, 0, dz); };
    const win = (a, b, y0, y1, { grille = false, mull = true, fr = GR } = {}) => {
      hole(a, b, y0, y1); openings.push([a, b, y0, y1]);
      kit.box('glass', '#26303a', a, b, y0, y1, -0.2, -0.18);
      const t = 0.06; for (const [p, q] of [[a, a + t], [b - t, b]]) kit.box('matte', fr, p, q, y0, y1, -0.2, -0.13); for (const [p, q] of [[y0, y0 + t], [y1 - t, y1]]) kit.box('matte', fr, a, b, p, q, -0.2, -0.13);
      if (mull) { kit.box('matte', fr, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y0, y1, -0.2, -0.14); kit.box('matte', fr, a, b, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.68 + 0.05, -0.2, -0.14); }
      if (grille) { for (let x = a + 0.12; x < b - 0.05; x += 0.13) kit.box('metal', '#e8e6e0', x, x + 0.022, y0 + 0.03, y1 - 0.03, -0.04, -0.02); for (const y of [y0 + 0.12, y1 - 0.12]) kit.box('metal', '#e8e6e0', a + 0.03, b - 0.03, y, y + 0.025, -0.045, -0.02); }
      kit.box('matte', WH, a - 0.12, b + 0.12, y0 - 0.1, y0, -0.02, 0.1); // davanzale
    };
    // piano nobile: cornice con le orecchie e il timpano curvo spezzato
    const noble = (x, w = 1.0) => { const a = x - w / 2, b = x + w / 2, y0 = 3.55, y1 = 5.1; win(a, b, y0, y1); surround(a, b, y0, y1);
      for (const s of [a - 0.2, b + 0.02]) kit.box('matte', WH, s, s + 0.18, y1 - 0.1, y1 + 0.14, 0, 0.06); // orecchie
      kit.box('matte', WH, a - 0.24, b + 0.24, y1 + 0.14, y1 + 0.24, 0, 0.12);
      kit.arc('matte', WH, x, y1 + 0.24, w / 2 + 0.12, 0.05, 0.07, Math.PI, 6, 14);
      for (const s of [-1, 1]) { const v = new THREE.SphereGeometry(0.07, 6, 4); v.translate(x + s * (w / 2 + 0.12), y1 + 0.3, 0.08); kit.add('matte', v, WH); } // riccioli
      kit.box('matte', WH, x - 0.07, x + 0.07, y1 + 0.24, y1 + 0.55, 0, 0.08); // conchiglia
      for (const s of [a - 0.12, b + 0.02]) kit.box('matte', WH, s, s + 0.1, y0 - 0.38, y0 - 0.1, 0, 0.05); }; // mensoline sotto il davanzale
    const ground = (x, w = 1.0, grille = false) => { const a = x - w / 2, b = x + w / 2, y0 = 0.8, y1 = 2.4; win(a, b, y0, y1, { grille }); surround(a, b, y0, y1, 0.13);
      kit.box('matte', WH, x - 0.13, x + 0.13, y1 + 0.02, y1 + 0.34, 0, 0.09); kit.box('matte', WH, x - 0.17, x + 0.17, y1 + 0.26, y1 + 0.36, 0, 0.1); }; // chiave di volta
    const attic = (x, w = 0.9) => { const a = x - w / 2, b = x + w / 2; win(a, b, 6.08, 6.52, { grille: true, mull: false }); surround(a, b, 6.08, 6.52, 0.1); };
    const door = (x, w = 1.2) => { const a = x - w / 2, b = x + w / 2, y1 = 2.75, yl = 2.15; hole(a, b, 0, y1); openings.push([a, b, 0, y1]);
      kit.box('matte', GR, a, b, 0, yl, -0.22, -0.17);
      for (const [p, q] of [[a + 0.1, x - 0.04], [x + 0.04, b - 0.1]]) { kit.box('matte', '#344a3c', p, q, 0.15, 0.95, -0.17, -0.15); kit.box('glass', '#2a343a', p + 0.04, q - 0.04, 1.1, yl - 0.15, -0.17, -0.16); for (let y = 1.2; y < yl - 0.2; y += 0.18) kit.box('metal', '#2a2a28', p + 0.04, q - 0.04, y, y + 0.02, -0.16, -0.14); }
      kit.box('matte', GR, x - 0.03, x + 0.03, 0, yl, -0.17, -0.14);
      kit.box('glass', '#27313a', a, b, yl, y1, -0.2, -0.18); kit.box('matte', GR, a, b, yl, yl + 0.07, -0.2, -0.13); // lunetta a grata
      for (let k = 1; k < 6; k++) { const xx = a + (b - a) * k / 6; kit.box('metal', '#2a2a28', xx - 0.012, xx + 0.012, yl + 0.07, y1, -0.16, -0.14); }
      kit.box('metal', '#c8b070', b - 0.22, b - 0.16, 1.05, 1.14, -0.17, -0.11);
      surround(a, b, 0, y1, 0.16); kit.box('matte', WH, x - 0.15, x + 0.15, y1 + 0.04, y1 + 0.4, 0, 0.1);
      kit.box('matte', '#bdb6a6', a - 0.25, b + 0.25, -0.1, 0.14, 0, 0.45); }; // soglia in pietra
    const bands = (L) => { kit.box('matte', BASE, 0, L, -0.1, 0.42, 0, 0.03); kit.box('matte', WH, 0, L, 2.95, 3.12, 0, 0.07); kit.box('matte', WH, 0, L, 5.8, 5.9, 0, 0.05);
      kit.box('matte', WH, -0.04, L + 0.04, 6.78, 6.9, 0, 0.1); for (let x = 0.3; x < L - 0.1; x += 0.62) kit.box('matte', WH, x, x + 0.12, 6.88, A_H, 0, 0.22); }; // fascia marcapiano, fascia del sottotetto, cornicione a mensole
    const face = (L, fn) => (M) => { kit.base = M; openings = []; fn(L); bands(L); eave(M, 0, L, A_H, A_E, WH, WH, '#5a4a40'); I0(); };
    const Lf = A_T1 - A_T0, Ls = A_D1 - A_D0;
    mass(A_P4, A_H, WALL, [
      [MS((A_T0 + A_T1) / 2, A_D0), face(Lf, () => { // fronte su via Marconi, x da est
        for (const [x, g] of [[1.25, false], [3.0, false], [7.1, false], [8.85, true]]) ground(x, 1.0, g);
        door(5.05);
        for (const x of [1.25, 3.0, 5.05, 7.1, 8.85]) { noble(x); attic(x); }
        kit.box('metal', '#e2e0da', 6.0, 6.35, 1.35, 1.65, 0.03, 0.05); // citofono e cassetta delle lettere
        kit.box('dark', '#3a3a38', 6.03, 6.32, 1.0, 1.3, 0.03, 0.07); })],
      [MS(A_T0, (A_D0 + A_D1) / 2), face(Ls, () => { // fianco ovest sul passo carraio, x dalla strada
        for (const x of [1.5, 5.9]) { ground(x); noble(x); attic(x); } door(3.7, 1.05); noble(3.7); attic(3.7); })],
      [MS((A_T0 + A_T1) / 2, A_D1), face(Lf, () => { // retro, x da ovest
        for (const x of [1.4, 3.6, 6.4, 8.7]) { ground(x, 0.95); noble(x, 0.95); attic(x); } })],
      [MS(A_T1, (A_D0 + A_D1) / 2), face(Ls, () => { // fianco est, x da sud
        for (const x of [1.9, 5.9]) { ground(x); noble(x); attic(x); } noble(3.9); })],
    ]);
    const c = MS((A_T0 + A_T1) / 2, (A_D0 + A_D1) / 2);
    hipRoof(kit, 'roof', '#7a4e3c', { M: M4(c[0], c[1], ROT), L: Lf, W: Ls }, A_H + 0.08 + A_E * A_P, { eave: A_E, pitch: A_P }); I0();
    for (const [t, d] of [[A_T0 + 2.2, A_D0 + 2.6], [A_T1 - 2.0, A_D1 - 2.4]]) { kit.base = MT(t, d); kit.box('plaster', WALL, -0.35, 0.35, A_H, A_H + 2.25, -0.3, 0.3); kit.box('matte', WH, -0.42, 0.42, A_H + 2.2, A_H + 2.32, -0.37, 0.37); kit.box('roof', '#7a4e3c', -0.3, 0.3, A_H + 2.42, A_H + 2.5, -0.25, 0.25); for (const s of [-0.25, 0.25]) kit.box('roof', '#7a4e3c', s - 0.04, s + 0.04, A_H + 2.32, A_H + 2.42, -0.2, 0.2); I0(); }
    for (const t of [A_T0 + 0.12, A_T1 - 0.12]) tubeL(W3(t, A_D0 - A_E + 0.07, A_H + 0.2), W3(t, A_D0 - 0.07, 0.15), 0.05, '#6a5a4e'); // pluviali
    // porfido davanti alla facciata e ringhiera a croci di Sant'Andrea, aperta davanti al portoncino
    const DR = 8.45; // filo della ringhiera (d)
    pavePoly([MS(A_T0 - 0.3, DR - 0.1), MS(A_T1 + 0.3, DR - 0.1), MS(A_T1 + 0.3, A_D0), MS(A_T0 - 0.3, A_D0)], 0.06, '#8a6a5c', 'porfido', 0.8);
    kit.base = MT(A_T0 - 0.3, DR - 0.1); kit.box('matte', '#bdb8ae', 0, Lf + 0.6, 0, 0.1, -0.06, 0.06); I0(); // cordolo
    const tDoor = A_T1 - 5.05;
    for (const [t0, t1] of [[A_T0 - 0.1, tDoor - 0.9], [tDoor + 0.9, A_T1 + 0.2]]) {
      const n = Math.max(1, Math.round((t1 - t0) / 1.35)), st = (t1 - t0) / n;
      for (let k = 0; k <= n; k++) { const t = t0 + k * st; kit.base = MT(t, DR); kit.box('metal', '#2e3330', -0.025, 0.025, 0.08, 0.98, -0.025, 0.025); I0(); }
      tubeL(W3(t0, DR, 0.97), W3(t1, DR, 0.97), 0.022, '#2e3330', 'metal'); tubeL(W3(t0, DR, 0.16), W3(t1, DR, 0.16), 0.015, '#2e3330', 'metal');
      for (let k = 0; k < n; k++) { const a = t0 + k * st, b = a + st; tubeL(W3(a, DR, 0.18), W3(b, DR, 0.95), 0.012, '#2e3330', 'metal'); tubeL(W3(a, DR, 0.95), W3(b, DR, 0.18), 0.012, '#2e3330', 'metal'); }
      lineCol(MS(t0, DR), MS(t1, DR), 0.06, 1.0);
    }
  }

  // =========================================================== A. cancello carraio a ovest e passo carraio
  const DG = 8.6, G0 = 7.75, G1 = 11.55; // linea del cancello e luce (t)
  const pillar = (t, d, h = 1.85, w = 0.52) => { kit.base = MT(t, d); kit.box('matte', '#d9cfba', -w / 2, w / 2, 0, h, -w / 2, w / 2);
    for (let y = 0.35; y < h - 0.2; y += 0.35) kit.box('matte', '#cbbfa6', -w / 2 - 0.005, w / 2 + 0.005, y, y + 0.025, -w / 2 - 0.005, w / 2 + 0.005); // corsi della pietra
    kit.box('matte', '#e6dfcf', -w / 2 - 0.06, w / 2 + 0.06, h, h + 0.1, -w / 2 - 0.06, w / 2 + 0.06); kit.add('matte', (() => { const g = new THREE.ConeGeometry(w / 2, 0.28, 4); g.rotateY(Math.PI / 4); g.translate(0, h + 0.24, 0); return g; })(), '#e6dfcf'); I0();
    col.addPolygon(boxPolyRot(...(() => { const p = MS(t, d); return [p[0], -p[1]]; })(), w / 2, w / 2, ROT), h + 0.3); };
  pillar(G0 - 0.3, DG); pillar(G1 + 0.05, DG, 1.85, 0.36);
  { // due ante a sbarre con la fascia di lamiera in basso e le punte; leggermente aperta l'anta verso la casa
    const leaf = (t0, t1, ang) => { const L = t1 - t0; const p = MS(t0, DG); kit.base = M4(p[0], p[1], ROT - ang);
      kit.box('metal', '#1f2221', 0, L, 0.08, 0.14, -0.03, 0.03); kit.box('metal', '#1f2221', 0, L, 1.62, 1.68, -0.03, 0.03); kit.box('metal', '#1f2221', 0, L, 0.55, 0.6, -0.03, 0.03);
      kit.box('dark', '#232625', 0.05, L - 0.05, 0.14, 0.55, -0.012, 0.012);
      for (let x = 0.06; x < L - 0.02; x += 0.12) { kit.box('metal', '#1f2221', x, x + 0.02, 0.14, 1.72, -0.01, 0.01); const g = new THREE.ConeGeometry(0.025, 0.1, 4); g.translate(x + 0.01, 1.77, 0); kit.add('metal', g, '#1f2221'); }
      for (const x of [0, L - 0.05]) kit.box('metal', '#1f2221', x, x + 0.05, 0.05, 1.72, -0.03, 0.03); I0(); };
    const m = (G0 + G1) / 2; leaf(G0, m - 0.02, 0); leaf(m + 0.02, G1, 0);
    lineCol(MS(G0, DG), MS(G1, DG), 0.05, 1.8);
    pavePoly([MS(G0, 8.0), MS(G1, 8.0), MS(G1, 21.5), MS(G0 - 0.4, 21.5)], 0.055, '#a9a39a', 'porfido', 0.7); // passo carraio fino al cortile
    pavePoly([MS(A_T0 - 0.2, A_D1), MS(A_T1 + 1, A_D1), MS(A_T1 + 1, 21.5), MS(A_T0 - 0.2, 21.5)], 0.05, '#b3aca1', 'porfido', 0.7); // cortile dietro la casa
  }
  // tiglio potato a palla dietro il cancello, arbusti lungo il passo carraio
  addTree('magnolia', ...(() => { const p = MS(6.2, 12.0); return [p[0], -p[1]]; })(), 6.4, { w: 1.35, tint: leafTint('#7aa23e', 0.62) });
  { const p = MS(6.2, 12.0); col.addPolygon(boxPolyRot(p[0], -p[1], 0.3, 0.3, 0), 3); }
  for (const t of [-0.5, 2.5]) { const p = MS(t, 10.4); kit.base = M4(p[0], p[1], ROT + r()); hedgeBox(kit, -0.7, 0.7, 0, 1.6, -0.7, 0.7, 'box', { ends: [true, true] }); I0(); }

  // =========================================================== B. prato a ovest: muretto, siepe e pilastrini fino all'angolo di via Canova
  {
    const D0 = 9.9, TA = -15.5, TB = G0 - 0.6; // filo del muretto (oltre la ciclabile), da ovest a est
    kit.base = MT(TA, D0); kit.box('matte', '#cfc7b4', 0, TB - TA, -0.1, 0.5, -0.14, 0.14); kit.box('matte', '#e2dccd', -0.03, TB - TA + 0.03, 0.5, 0.56, -0.17, 0.17); I0();
    for (let t = TA; t < TB - 0.5; t += 2.8) { kit.base = MT(t + 1.4, D0 + 0.55); hedgeBox(kit, -1.45, 1.45, 0, 2.5 + r() * 0.25, -0.5, 0.5, 'laurel', { ends: [t === TA, t + 2.8 >= TB - 0.5] }); I0(); }
    for (let t = TA; t <= TB + 0.01; t += (TB - TA) / 5) pillar(t, D0, 1.2, 0.34);
    lineCol(MS(TA, D0 + 0.3), MS(TB, D0 + 0.3), 0.5, 2.2);
    // lato ovest del lotto verso via Canova: siepe libera e l'acero rosso
    { const P = MS(TA, D0), Q = MS(TA - 0.5, 26); kit.base = M4(P[0], P[1], Math.atan2(Q[1] - P[1], Q[0] - P[0])); hedgeBox(kit, 0, Math.hypot(Q[0] - P[0], Q[1] - P[1]), 0, 2.6, -0.6, 0.6, 'wild', { ends: [true, true] }); I0(); lineCol(P, Q, 0.6, 2.4); }
    const red = MS(TA - 1.8, D0 + 1.6); addTree('broad', red[0], -red[1], 5.2, { w: 0.9, tint: leafTint('#8a2c2a', 0.42) }); col.addPolygon(boxPolyRot(red[0], -red[1], 0.25, 0.25, 0), 3);
    // alberello col tutore e un arbusto tondo nel prato
    { const p = [296, 236]; addTree('broad', p[0], -p[1], 3.6, { w: 0.55, tint: leafTint('#6a9a3a', 0.68) }); kit.box('matte', '#9a8466', p[0] + 0.12, p[0] + 0.16, 0, 1.6, -p[1] - 0.02, -p[1] + 0.02); col.addPolygon(boxPolyRot(p[0], -p[1], 0.2, 0.2, 0), 2); }
    { const p = [291.5, 233.5]; kit.base = M4(p[0], p[1], 0.4); hedgeBox(kit, -0.9, 0.9, 0, 1.5, -0.9, 0.9, 'box', { ends: [true, true] }); I0(); }
  }

  // =========================================================== E. casa bianca dietro la villa
  { const bd = Bm.get(MS_E); if (bd) { const ctx = makeCtx(world, 400); palazzo(kit, ctx, bd, E_SPEC); I0(); for (const p of ctx.planes || []) texPlane(scene, ...p); }
  }

  // =========================================================== angolo di via Verdi
  verdiCorner({ kit, scene, world, col, tubeL, pavePoly, mass, hole, I0, M4, MS, lineCol, r });

  kit.noRoad = noRoad; I0();
}

// ---------------------------------------------------------------- angolo via Verdi / via Marconi (lato sud), rilievo Street View 2025-04
// 1) casa della torre di vetro (verdi3.js) a ovest di via Verdi: staccionata scura a doghe verticali sul cordolo con i pilastrini in cemento
//    davanti alla casa, poi la ringhiera grigia a losanghe e il cancello scorrevole uguale sul cortile, di nuovo la staccionata dal prato
//    fino all'angolo (smussato) e lungo via Marconi; dentro il cedro deodara, il tiglio, l'acero rosso, la siepe bassa;
// 2) villa bassa a tetto piano a est: fascia bianca a lastre sopra le pareti in legno scuro coi nastri di finestre; lungo via Marconi la
//    ringhiera bianca a bacchette sul cordolo che gira l'angolo in curva, su via Verdi la stessa ringhiera dentro la siepe di lauro;
//    acero giapponese rosso sull'angolo, i cipressi, il pino domestico, il cedro grande, i cipressi in gruppo, i pennacchi, la lagerstroemia.
const VERDI = [[354.8, 227.4], [345.0, 284.9], [344.4, 287.5], [342.3, 297.0]];
const VP = (y, d) => { // d > 0 a ovest, d < 0 a est
  let i = 1; while (i < VERDI.length - 1 && y > VERDI[i][1]) i++;
  const a = VERDI[i - 1], b = VERDI[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L, u = (y - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * u - ty * d, a[1] + (b[1] - a[1]) * u + tx * d];
};
const bez = (P, C, Q, n = 6) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [a * P[0] + b * C[0] + c * Q[0], a * P[1] + b * C[1] + c * Q[1]]; });
const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

function verdiCorner({ kit, world, col, tubeL, pavePoly, mass, hole, I0, M4, MS, lineCol, r }) {
  const tOf = (p) => (p[0] - O[0]) * U[0] + (p[1] - O[1]) * U[1];
  // percorre una polilinea: fn(M, L, i) col riferimento del tratto (x lungo il tratto, z a destra)
  const run = (pts, fn) => { for (let i = 1; i < pts.length; i++) { const P = pts[i - 1], Q = pts[i], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (L < 0.05) continue; const M = M4(P[0], P[1], Math.atan2(Q[1] - P[1], Q[0] - P[0])); kit.base = M; fn(M, L, i); I0(); } };
  const post = (p, { c = '#a9a6a0', w = 0.14, h = 1.3, cap = '#b8b5ae' } = {}) => { kit.base = M4(p[0], p[1], 0); kit.box('matte', c, -w / 2, w / 2, -0.05, h, -w / 2, w / 2); if (cap) kit.box('matte', cap, -w / 2 - 0.03, w / 2 + 0.03, h, h + 0.05, -w / 2 - 0.03, w / 2 + 0.03); I0(); };

  // ---- staccionata a doghe verticali scure sul cordolo, pilastrini in cemento ogni ~2 m
  const doghe = (pts) => { const D = ['#4a3426', '#553c2c', '#3f2d21'];
    run(pts, (M, L) => { kit.box('matte', '#bcb8ae', -0.06, L + 0.06, -0.1, 0.2, -0.12, 0.12);
      const n = Math.max(1, Math.round(L / 2.0)); for (let k = 0; k < n; k++) { const x0 = L * k / n + 0.09, x1 = L * (k + 1) / n - 0.09;
        for (let x = x0; x < x1 - 0.05; x += 0.135) kit.box('matte', D[Math.floor(x * 7.3) % 3], x, Math.min(x + 0.095, x1), 0.24, 1.1 + ((Math.round(x / 0.135) % 2) ? 0 : 0.03), -0.014, 0.014);
        for (const y of [0.38, 0.92]) kit.box('matte', '#3a2a1e', x0, x1, y, y + 0.08, 0.014, 0.05); }
      for (let k = 0; k <= n; k++) kit.box('matte', '#a9a6a0', L * k / n - 0.07, L * k / n + 0.07, 0.2, 1.24, -0.07, 0.07); });
    for (let i = 1; i < pts.length; i++) lineCol(pts[i - 1], pts[i], 0.12, 1.2); };
  // ---- ringhiera grigia a losanghe (aste diagonali incrociate fra due correnti), anche per il cancello scorrevole
  const GRY = '#8b9094';
  const losanghe = (P, Q, { gate = false } = {}) => run([P, Q], (M, L) => {
    if (!gate) kit.box('matte', '#c2beb4', 0, L, -0.1, 0.28, -0.13, 0.13); else kit.box('metal', '#6e7072', -0.3, L + 2.5, 0, 0.03, -0.03, 0.03); // binario
    const y0 = gate ? 0.1 : 0.32, y1 = gate ? 1.62 : 1.5;
    for (const y of [y0, y1 - 0.06]) kit.box('metal', GRY, 0, L, y, y + 0.06, -0.025, 0.025);
    for (const x of [0, L - 0.05]) kit.box('metal', GRY, x, x + 0.05, y0, y1, -0.025, 0.025);
    const w = 0.3, n = Math.max(2, Math.round((L - 0.1) / w)), st = (L - 0.1) / n;
    for (let k = 0; k < n; k++) { const a = 0.05 + k * st; tubeL([a, y0 + 0.06, 0], [a + st, y1 - 0.06, 0], 0.013, GRY, 'metal'); tubeL([a + st, y0 + 0.06, 0], [a, y1 - 0.06, 0], 0.013, GRY, 'metal'); }
    if (gate) { kit.box('metal', '#3a3c3e', L - 0.25, L - 0.05, 1.0, 1.2, 0.025, 0.06); for (const x of [0.3, L - 0.3]) { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 10); g.rotateX(Math.PI / 2); g.translate(x, 0.08, 0); kit.add('metal', g, '#3a3c3e'); } }
    lineCol(P, Q, 0.06, y1); });
  const pilastro = (p, h = 1.7) => { post(p, { c: '#b0ada6', w: 0.34, h, cap: '#c6c3bb' }); col.addPolygon(boxPolyRot(p[0], -p[1], 0.17, 0.17, 0), h); };
  // ---- ringhiera bianca a bacchette col riccio in cima, corrente sotto le punte, sul cordolo
  const WR = '#f1f0ea';
  const bianca = (pts, { curb = true, H = 1.15 } = {}) => { run(pts, (M, L) => {
      if (curb) kit.box('matte', '#cfcbc2', -0.05, L + 0.05, -0.1, 0.22, -0.11, 0.11);
      for (const y of [0.32, H - 0.12]) kit.box('metal', WR, 0, L, y, y + 0.04, -0.02, 0.02);
      for (let x = 0.06; x < L - 0.03; x += 0.12) { kit.box('metal', WR, x - 0.009, x + 0.009, 0.22, H, -0.009, 0.009); kit.box('metal', WR, x - 0.009, x + 0.05, H, H + 0.022, -0.009, 0.009); kit.box('metal', WR, x + 0.035, x + 0.05, H - 0.07, H + 0.02, -0.009, 0.009); }
      const n = Math.max(1, Math.round(L / 2.3)); for (let k = 0; k <= n; k++) kit.box('metal', WR, L * k / n - 0.025, L * k / n + 0.025, 0.22, H + 0.08, -0.025, 0.025); });
    for (let i = 1; i < pts.length; i++) lineCol(pts[i - 1], pts[i], 0.06, H); };

  // =========================================================== 1) casa della torre di vetro
  const DM = 10.2; // filo delle recinzioni su via Marconi (oltre la ciclabile)
  {
    const W = (y) => VP(y, 3.6);
    doghe([W(244.3), W(258.9)]); // davanti alla casa (dietro: la siepe di leyland di verdisuolo.js)
    pilastro(W(259.25)); losanghe(W(259.5), W(261.6)); pilastro(W(261.85));
    losanghe(W(262.05), W(268.95), { gate: true }); pilastro(W(269.2));
    losanghe(W(269.45), W(275.6)); pilastro(W(275.85));
    // dal prato all'angolo smussato e lungo via Marconi fino al confine con la villa gialla
    const yA = 281.4, A = W(yA), tA = tOf(A), C = MS(tA + 0.4, DM), B = MS(tA - 3.2, DM);
    doghe([W(276.1), W(279.6), ...bez(W(279.6), C, B, 4).slice(1), MS(57, DM), MS(44.2, DM)]);
    post(MS(44.0, DM), { c: '#b0ada6', w: 0.3, h: 1.4, cap: '#c6c3bb' });
    // prato, alberi, siepe bassa dentro la staccionata su via Marconi, la croce (verdisuolo.js)
    deodara(kit, r, 338.6, 279.2, 18, 4.6); col.addPolygon(boxPolyRot(338.6, -279.2, 0.45, 0.45, 0), 6);
    tree('broad', [332.0, 277.6], 13, 1.0, '#7a9a44', 0.66); col.addPolygon(boxPolyRot(332.0, -277.6, 0.3, 0.3, 0), 5);
    tree('broad', [323.0, 263.2], 8, 1.0, '#8a3a2a', 0.5); col.addPolygon(boxPolyRot(323.0, -263.2, 0.25, 0.25, 0), 4); // acero rosso
    for (let t = 46; t < 56; t += 2.5) { kit.base = MS_M(t + 1.25, DM + 1.4); hedgeBox(kit, -1.3, 1.3, 0, 1.35, -0.45, 0.45, 'box', { ends: [t === 46, t + 2.5 >= 56] }); I0(); }
    lineCol(MS(46, DM + 1.4), MS(56, DM + 1.4), 0.45, 1.3);
    for (const [t, d] of [[56, 14], [49, 14.5]]) { kit.base = MS_M(t, d); hedgeBox(kit, -0.8, 0.8, 0, 1.4, -0.8, 0.8, 'box', { ends: [true, true] }); I0(); }
  }

  // =========================================================== 2) villa bassa a tetto piano
  {
    const E = (y) => VP(y, -3.25);
    const yE = 282.8, A = E(yE), tA = tOf(A), Bq = MS(tA + 4.2, DM), Cq = MS(tA + 0.3, DM);
    bianca([E(234.9), E(268.6)], { curb: true }); bianca([E(271.6), E(yE), ...bez(E(yE), Cq, Bq, 6).slice(1), MS(150, DM)]);
    { const p = MS(tA + 2.4, DM - 0.5); kit.base = M4(p[0], p[1], Math.atan2(U[1], U[0])); kit.box('matte', '#b9bcb8', -0.45, 0.45, 0, 1.35, -0.2, 0.2); kit.box('matte', '#a9aca8', -0.48, 0.48, 1.35, 1.42, -0.23, 0.23); kit.box('dark', '#8e918e', -0.02, 0.02, 0.15, 1.25, -0.205, -0.2); I0(); col.addPolygon(boxPolyRot(p[0], -p[1], 0.45, 0.2, Math.atan2(U[1], U[0])), 1.4); } // armadio della linea elettrica
    // la villa
    const polys = Object.keys(VB_IDS).map((id) => world.map.buildings.find((b) => b.id === Number(id))).filter(Boolean);
    const BRN = '#5e4231', FAS = '#eeede7';
    for (const bd of polys) {
      const H = VB_IDS[bd.id], P0 = bd.poly; let a2 = 0; for (let i = 0; i < P0.length; i++) { const p = P0[i], q = P0[(i + 1) % P0.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
      const P = a2 > 0 ? P0 : [...P0].reverse(), others = polys.filter((o) => o !== bd).map((o) => o.poly);
      const faces = P.map((A, i) => { const B = P[(i + 1) % P.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [u[1], -u[0]], mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const inner = others.some((o) => inPoly(o, mid[0] + n[0] * 0.6, mid[1] + n[1] * 0.6));
        return [mid, (M, Lf) => { kit.base = M; const ops = [];
          const win = (x0, x1, y0, y1) => { if (x1 - x0 < 0.4) return; hole(x0, x1, y0, y1); ops.push([x0, x1]); kit.box('glass', '#28323a', x0, x1, y0, y1, -0.2, -0.18);
            for (const x of [x0, x1 - 0.06]) kit.box('matte', '#2e2620', x, x + 0.06, y0, y1, -0.2, -0.13); for (const y of [y0, y1 - 0.06]) kit.box('matte', '#2e2620', x0, x1, y, y + 0.06, -0.2, -0.13);
            for (let x = x0 + 1.1; x < x1 - 0.5; x += 1.1) kit.box('matte', '#2e2620', x - 0.03, x + 0.03, y0, y1, -0.2, -0.14);
            kit.box('matte', '#bdb3a3', x0 - 0.04, x1 + 0.04, y0 - 0.05, y0, -0.04, 0.06); };
          if (!inner && Lf > 2.2) {
            if (n[1] > 0.6) for (let x = 1.0; x < Lf - 2.0; x += 4.6) win(x, Math.min(x + 3.4, Lf - 0.8), 0.45, 2.55); // verso il prato: vetrate
            else if (n[1] < -0.6) for (let x = 1.0; x < Lf - 1.6; x += 3.2) win(x, x + 1.8, 1.0, 2.3);
            else for (let x = 1.2; x < Lf - 1.4; x += 4.2) win(x, x + 1.2, 1.0, 2.3);
          }
          // doghe orizzontali fra le aperture, zoccolo in pietra, fascia bianca a lastre col coprimuro
          const gaps = [[-0.3, 0], ...ops.sort((p, q) => p[0] - q[0]), [Lf, Lf + 0.3]];
          for (let k = 1; k < gaps.length; k++) { const x0 = gaps[k - 1][1], x1 = gaps[k][0]; if (x1 - x0 < 0.1) continue; for (let y = 0.6; y < 3.2; y += 0.26) kit.box('dark', '#3e2c20', x0, x1, y, y + 0.025, 0, 0.012); }
          kit.box('matte', '#a39a8b', -0.02, Lf + 0.02, -0.1, 0.4, 0, 0.05);
          kit.box('matte', FAS, -0.05, Lf + 0.05, 3.25, H, 0, 0.1); for (let x = 1.25; x < Lf - 0.3; x += 1.25) kit.box('dark', '#b9b8b0', x - 0.01, x + 0.01, 3.27, H - 0.02, 0.1, 0.106);
          kit.box('matte', '#d6d5cf', -0.06, Lf + 0.06, H, H + 0.07, -0.35, 0.13); kit.box('dark', '#4a4038', -0.04, Lf + 0.04, 3.2, 3.26, 0, 0.11); I0(); }];
      });
      mass(P, H, BRN, faces);
      pavePoly(P, H + 0.03, '#8f8b84', 'matte', 1); // ghiaia del tetto piano
    }
    // pietre nel prato dal cancelletto di via Verdi alla villa
    { const a = VP(270.1, -4.4), b = [369.6, 270.6]; for (let k = 0; k <= 13; k++) { const t = k / 13, x = a[0] + (b[0] - a[0]) * t + (k % 2 ? 0.15 : -0.15), y = a[1] + (b[1] - a[1]) * t; const g = new THREE.CylinderGeometry(0.33, 0.35, 0.06, 7); g.rotateY(k); g.translate(x, 0.04, -y); kit.add('matte', g, '#bdb6aa'); } }
    // alberi e arbusti
    tree('magnolia', [350.0, 290.6], 3.4, 1.5, '#7a1a26', 0.42); col.addPolygon(boxPolyRot(350.0, -290.6, 0.25, 0.25, 0), 2.5); // acero giapponese rosso
    for (const [x, y, h] of [[355.6, 286.0, 13], [357.2, 283.4, 14], [358.8, 280.8, 12.5], [393.0, 307.4, 12], [395.4, 305.8, 13.5], [397.6, 304.2, 11.5]]) cypress(kit, col, r, x, y, h);
    tree('stone', [362.5, 276.0], 15, 1.5, '#3f5a2c', 0.5); col.addPolygon(boxPolyRot(362.5, -276.0, 0.4, 0.4, 0), 6);
    deodara(kit, r, 403.0, 312.0, 21, 5.6); col.addPolygon(boxPolyRot(403, -312, 0.5, 0.5, 0), 6);
    tree('broad', MS(86, 12.8), 5.2, 1.4, '#5f8a3a', 0.6, true);
    tree('broad', MS(142, 12.0), 4.2, 0.9, '#c86a92', 0.72, true); // lagerstroemia fiorita
    for (const [t, d, s] of [[96, 14, 1.1], [104, 18, 1.3], [112, 22, 1.0], [118, 26, 1.4], [132, 30, 1.2], [126, 16, 0.9]]) { const p = MS(t, d); kit.base = M4(p[0], p[1], r() * 3); hedgeBox(kit, -s, s, 0, s * 1.4, -s, s, r() < 0.5 ? 'box' : 'leyland', { ends: [true, true] }); I0(); } // ginepri e tassi potati
    for (const [t, d] of [[124, 11.6], [128.5, 11.8], [136, 11.9]]) pampas(kit, r, MS(t, d));
  }

  function MS_M(t, d) { const p = MS(t, d); return M4(p[0], p[1], Math.atan2(U[1], U[0])); }
  function tree(sp, p, H, w, c, light, coll = false) { addTree(sp, p[0], -p[1], H, { w, tint: leafTint(c, light) }); if (coll) col.addPolygon(boxPolyRot(p[0], -p[1], 0.25, 0.25, 0), 3); }
}
// cipresso: colonna stretta e fitta (come in scotti.js)
function cypress(kit, col, r, x, y, h) { const z = -y, R = 0.62 + r() * 0.22, N = Math.round(h / 0.55), C = ['#26381f', '#2d4325', '#33492a', '#22331c'];
  const t0 = new THREE.CylinderGeometry(0.09, 0.15, h * 0.3, 6); t0.translate(x, h * 0.15, z); kit.add('matte', t0, '#4a3c30');
  for (let k = 0; k < N; k++) { const t = k / (N - 1), yy = h * (0.08 + 0.88 * t), rr = R * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.14 + 0.86 * t)), 0.75) * (t > 0.68 ? 1 - (t - 0.68) * 1.7 : 1);
    for (let j = 0; j < 3; j++) { const a = j * 2.1 + r(), g = new THREE.IcosahedronGeometry(Math.max(0.14, rr * (0.6 + r() * 0.2)), 0); g.scale(1, 1.7, 1); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr * 0.4, yy + (r() - 0.5) * 0.3, z + Math.sin(a) * rr * 0.4); kit.add('leaf', g, C[(k + j) % 4]); } }
  col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 3); }
// erba delle pampas: ciuffo di foglie arcuate e i pennacchi chiari
function pampas(kit, r, p) { const [x, y] = p;
  for (let k = 0; k < 26; k++) { const a = r() * 6.283, tl = 0.25 + r() * 0.5, h = 0.9 + r() * 0.6, g = new THREE.ConeGeometry(0.035, h, 3); g.translate(0, h / 2, 0); g.rotateZ(tl); g.rotateY(a); g.translate(x, 0, -y); kit.add('leaf', g, ['#8a9468', '#9aa274', '#7e8a5c'][k % 3]); }
  for (let k = 0; k < 9; k++) { const a = r() * 6.283, rr = r() * 0.35, h = 1.5 + r() * 0.7; const s = new THREE.CylinderGeometry(0.008, 0.01, h, 3); s.translate(x + Math.cos(a) * rr * 0.5, h / 2, -y + Math.sin(a) * rr * 0.5); kit.add('matte', s, '#b8b090');
    const g = new THREE.ConeGeometry(0.07, 0.55, 5); g.rotateX(Math.PI); g.translate(x + Math.cos(a) * rr * 0.5, h + 0.2, -y + Math.sin(a) * rr * 0.5); kit.add('leaf', g, '#e6ddc6'); } }
// cedro deodara: tronco, palchi di rami cadenti sempre più corti verso la cima ricurva, ciuffi verde-azzurri
function deodara(kit, r, x, y, H, R0) { const z = -y, C = ['#4c6448', '#56704f', '#445c40', '#5e7856', '#3f563c'];
  const t0 = new THREE.CylinderGeometry(0.16, 0.4, H * 0.92, 7); t0.translate(x, H * 0.46, z); kit.add('matte', t0, '#5a4a3c');
  const N = Math.round(H / 0.75);
  for (let k = 0; k < N; k++) { const t = k / (N - 1), yy = H * (0.2 + 0.78 * t), R = (0.4 + (R0 - 0.4) * Math.pow(1 - t, 0.9)) * (0.8 + r() * 0.35), m = Math.max(3, Math.round(R * 1.8));
    for (let j = 0; j < m; j++) { if (r() < 0.18) continue; const a = (j + r() * 0.8) / m * 6.283 + k * 1.3, Rj = R * (0.75 + r() * 0.4);
      for (const f of [0.3, 0.55, 0.78, 1.0]) { const rr = Rj * f, s = 0.32 + Rj * 0.07 * (1.3 - f * 0.6), g = new THREE.IcosahedronGeometry(s, 0); g.scale(1.4, 0.6, 1.4); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr, yy - f * f * 1.1 * (1 - t * 0.6) + (r() - 0.5) * 0.25, z + Math.sin(a) * rr); kit.add('leaf', g, C[(j + k + Math.floor(f * 3)) % 5]); } } }
  const tip = new THREE.ConeGeometry(0.3, 1.5, 5); tip.rotateZ(0.4); tip.translate(x + 0.3, H + 0.3, z); kit.add('leaf', tip, C[1]); }
