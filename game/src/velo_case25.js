// Via Angelo Velo a sud-ovest dell'incrocio con via Venticinque Aprile, lato sud-est: le quattro case e il piazzale del
// ristorante (foto Street View 2025-04 z00-z13 e viste ingrandite, ortofoto z19). Tutto a quota strada. Nessun nome vero:
// l'insegna del ristorante porta solo scritte generiche.
//  1. villa bianca a quattro livelli (367673159): scuri rossi, portico col terrazzo a balaustra traforata, poggiolo centrale,
//     sottogronda a mensole; ala bassa col terrazzo sul tetto (367673726); cancello in ferro fra pilastri in pietra,
//     rete verde lungo la stradina laterale (cartello di strada senza uscita sul palo)
//  2. casa gialla e magenta (367670283): due volumi a padiglione sfalsati, cornici blu a zig-zag, scuri lilla, balcone a
//     colonnine nell'angolo rientrante; corpo basso magenta col tetto in coppi verso l'incrocio, terrazzino di cemento con
//     le fioriere sul ciglio (367670883), pensilina bianca sul fianco ovest (367675537), recinzione bianca a maglia quadra
//  3. ristorante-albergo ocra (367669909): due piani, tetti a padiglione a L, portico d'ingresso sotto il primo piano,
//     pergolato di glicine, corpo basso col camino a ovest; il piazzale asfaltato fino alla strada con le auto, i furgoni,
//     i camion in fondo, l'aiuola col sommaco, il cartello su palo con la targa nera del caffè e le transenne
//  4. casetta nascosta dagli alberi verso la ferrovia (367672235) con la legnaia (367673649); casotti dietro (367673514, 367673994)
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { hedgeBox } from './hedges.js';
import { surface, I, geo, shade, framesOf, extrude, roof, flatRoof, pipe, ac, chimney, antenna, pier, gate, fence, hedgeLine, lampW } from './casekit.js';
import { frame, fac, span, tube, done, wn_, sdoor } from './velokit.js';

export const VQ_IDS = { VQ_VILLA: 367673159, VQ_ALA: 367673726, VQ_GIALLA: 367670283, VQ_TERR: 367670883, VQ_PENS: 367675537, VQ_RIST: 367669909, VQ_CAS4: 367672235, VQ_LEGN: 367673649, VQ_CASOT: 367673514, VQ_GAR: 367673994, VQ_PAD: 367671733, VQ_PARCO: 367675623 };

// ---------------------------------------------------------------- terne
const FR = frame([-1136.5, -451.9], 0.67467);   // asse di via Angelo Velo dall'incrocio: u verso nord-est, v > 0 a nord-ovest
const FV = frame([-1123.6, -473.3], 0.8098);    // villa: u -8.7..0 (0 = fianco verso la stradina), v -7.4..0 (0 = fronte sulla via)
const FP = frame([-1239.83, -480.89], 0.64567);   // padiglione sui pilastri dietro il filare: u 0..13.7 (13.7 = fianco con la scala, verso la strada di servizio), v 0..15.1 (0 = verso via Velo)
const F3 = frame([-1177.0, -517.8], 0.5243);    // ristorante: u lungo il fronte da ovest, v > 0 verso la via
// asse della via (OSM: si piega leggermente a u -53 e a u -85) e ciglio sud-est
const vC = (u) => (u >= -53.3 ? u * 2.3 / 53.3 : u >= -85.2 ? -2.3 + (u + 53.3) * 1.4 / 31.9 : -3.7 + (u + 85.2) * 0.145);
const vE = (u) => vC(u) - 3.75;
const rp = (L) => L.map(([u, v]) => FR.p(u, v));
const at = (F, u, v, a = 0) => { const [x, y] = F.p(u, v); return new THREE.Matrix4().makeRotationY(F.ang + a).setPosition(x, 0, -y); };
// tratto in pianta: sistema locale con x da A a B, z = destra
const segM = (A, B) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); return { M: new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]), L: Math.hypot(B[0] - A[0], B[1] - A[1]), a }; };
const seg2 = (kit, ax, ay, bx, by, th, col, z) => { const L = Math.hypot(bx - ax, by - ay); if (L < 1e-3) return; const g = new THREE.BoxGeometry(L + th * 0.6, th, 0.015); g.rotateZ(Math.atan2(by - ay, bx - ax)); geo(kit, 'matte', g, col, (ax + bx) / 2, (ay + by) / 2, z); };
// zig-zag da A a B con le punte a sinistra della direzione
function zigLine(kit, ax, ay, bx, by, amp, st, col, z = 0.05, th = 0.04) {
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux, n = Math.max(1, Math.round(L / st)), s = L / n;
  let px = ax, py = ay;
  for (let i = 0; i < n; i++) { const mx = ax + ux * (i + 0.5) * s + nx * amp, my = ay + uy * (i + 0.5) * s + ny * amp, qx = ax + ux * (i + 1) * s, qy = ay + uy * (i + 1) * s;
    seg2(kit, px, py, mx, my, th, col, z); seg2(kit, mx, my, qx, qy, th, col, z); px = qx; py = qy; }
}
// balaustra in cemento traforata (cerchi e montanti) lungo x, al filo z
function pierced(kit, x0, x1, y, z, h = 0.95, col = '#f4f2ec', d = 0.2) {
  if (x0 > x1) [x0, x1] = [x1, x0];
  const L = x1 - x0, n = Math.max(1, Math.round(L / 1.5));
  kit.box('matte', col, x0, x1, y, y + 0.16, z - d / 2, z + d / 2);
  kit.box('matte', col, x0 - 0.05, x1 + 0.05, y + h - 0.12, y + h, z - d / 2 - 0.04, z + d / 2 + 0.04);
  for (let k = 0; k <= n; k++) { const x = Math.min(x1 - 0.11, Math.max(x0 + 0.11, x0 + L * k / n)); kit.box('matte', col, x - 0.11, x + 0.11, y, y + h - 0.12, z - d / 2, z + d / 2); }
  const ya = y + 0.16, yb = y + h - 0.12, hh = yb - ya;
  for (let k = 0; k < n; k++) { const a = x0 + L * k / n + 0.11, b = x0 + L * (k + 1) / n - 0.11, m = Math.max(1, Math.round((b - a) / 0.27)), cw = (b - a) / m;
    for (let i = 0; i < m; i++) { const cx = a + cw * (i + 0.5);
      if (i) kit.box('matte', col, a + cw * i - 0.02, a + cw * i + 0.02, ya, yb, z - 0.04, z + 0.04);
      for (const cy of [ya + hh * 0.27, ya + hh * 0.73]) { const g = new THREE.TorusGeometry(Math.min(cw, hh / 2) * 0.34, 0.024, 4, 10); geo(kit, 'matte', g, col, cx, cy, z); } }
    kit.box('matte', col, a, b, ya + hh * 0.5 - 0.02, ya + hh * 0.5 + 0.02, z - 0.04, z + 0.04); }
}
// ringhiera a colonnine di cemento
function balusters(kit, x0, x1, y, z, h = 0.95, col = '#eeece4') {
  if (x0 > x1) [x0, x1] = [x1, x0];
  kit.box('matte', col, x0, x1, y, y + 0.12, z - 0.12, z + 0.12); kit.box('matte', col, x0 - 0.04, x1 + 0.04, y + h - 0.12, y + h, z - 0.15, z + 0.15);
  for (const x of [x0 + 0.1, x1 - 0.1]) kit.box('matte', col, x - 0.1, x + 0.1, y, y + h, z - 0.12, z + 0.12);
  for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.17) { const g = new THREE.CylinderGeometry(0.035, 0.055, h - 0.24, 7); geo(kit, 'matte', g, col, x, y + 0.12 + (h - 0.24) / 2, z); const b = new THREE.SphereGeometry(0.06, 6, 4); geo(kit, 'matte', b, col, x, y + 0.12 + (h - 0.24) * 0.72, z); }
}
// lato corto di un balcone: sottosistema con x lungo +z della facciata
const sideM = (M0, x) => M0.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, 0, 0));
// mensole sotto lo sporto di gronda
function brackets(kit, t, L, y0, y1, d, col, st = 0.7) {
  for (let m = 0.35; m < L - 0.2; m += st) { const x = t(m); kit.box('matte', col, x - 0.06, x + 0.06, y0 + (y1 - y0) * 0.45, y1, 0, d); kit.box('matte', col, x - 0.05, x + 0.05, y0, y1, 0, 0.18); }
}

// ================================================================ 1. villa bianca (367673159)
const VW = '#f2f0ea', VT = '#e6e2d8', VR = '#b0302a', VH = 10.4;
const vwin = (kit, x, y, w, h, closed = true, o = {}) => {
  wn_(kit, x, y, w, h, { frame: '#f6f4f0', glass: '#2a3036', sill: '#e2ded4', shut: { type: 'wood', col: VR, closed }, mull: 1, surround: { col: VT, w: 0.1 }, ...o });
  kit.box('matte', VT, x - w / 2 - 0.2, x + w / 2 + 0.2, y + h + 0.1, y + h + 0.18, 0, 0.12); // cornice
  const g = new THREE.CylinderGeometry(w / 2 + 0.14, w / 2 + 0.14, 0.08, 16, 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.scale(1, 0.32, 1); geo(kit, 'matte', g, VT, x, y + h + 0.18, 0.06);
};
const vdoor = (kit, x, y, w, h, closed) => { vwin(kit, x, y, w, h, closed, { sill: null }); kit.box('matte', '#d8d4ca', x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.05, y + 0.02, -0.02, 0.1); };
function villa(kit, bd, ctx) {
  const R = FV.R(-8.7, 0, -7.4, 0), F1 = 3.2, F2 = 6.2;
  extrude(kit, R, -0.1, VH, 'plaster', VW);
  const r = roof(kit, R, VH, { eave: 0.85, pitch: 0.38, col: '#9c4e3a', fascia: '#e8e4da', soffit: '#f0ede6', gutter: '#8a8a86', wall: VW });
  const bands = (t, L) => { kit.box('matte', '#b8b2a6', ...span(t, 0, L), -0.1, 0.45, 0, 0.05); for (const y of [F1 - 0.08, F2 - 0.08]) kit.box('matte', VT, ...span(t, -0.02, L + 0.02), y, y + 0.16, 0, 0.07);
    kit.box('matte', VT, ...span(t, -0.02, L + 0.02), 8.85, 8.93, 0, 0.05); kit.box('matte', VT, ...span(t, -0.02, L + 0.02), r.e - 0.62, r.e - 0.2, 0, 0.04); brackets(kit, t, L, r.e - 0.42, r.e - 0.2, 0.75, '#f4f2ec', 0.55); };
  const BAYS = [1.3, 3.4, 5.3, 7.4];
  // fronte sulla via (dall'angolo ovest): porta rossa nella campata verso la stradina, portico col terrazzo, poggiolo al secondo
  fac(kit, R, 2, (t, L, e) => { bands(t, L);
    BAYS.forEach((m, i) => { const x = t(m);
      if (i === 3) sdoor(kit, x, 0.05, 1.0, 2.3, VR, { panels: true, frame: '#f4f2ee' }); else vwin(kit, x, 0.7, 0.95, 1.65, i === 0);
      if (i === 1 || i === 2) { vdoor(kit, x, F1 + 0.12, 0.95, 2.25, false); vdoor(kit, x, F2 + 0.12, 0.95, 2.2, true); } else { vwin(kit, x, F1 + 0.85, 0.95, 1.6, true); vwin(kit, x, F2 + 0.85, 0.95, 1.55, true); }
      wn_(kit, x, 9.05, 0.75, 0.5, { frame: '#f6f4f0', glass: '#2a3036', sill: '#e2ded4', shut: { type: 'none' }, mull: 1 }); });
    { const [a, b] = span(t, 2.45, 6.25); kit.box('matte', VT, a, b, F2 - 0.06, F2 + 0.12, 0, 0.95); for (const x of [a + 0.3, (a + b) / 2, b - 0.3]) kit.box('matte', VT, x - 0.09, x + 0.09, F2 - 0.45, F2 - 0.06, 0, 0.6);
      pierced(kit, a + 0.05, b - 0.05, F2 + 0.12, 0.85, 0.95, '#f4f2ec', 0.16); for (const x of [a + 0.08, b - 0.08]) { kit.base = sideM(e.M, x); pierced(kit, 0, 0.92, F2 + 0.12, 0, 0.95, '#f4f2ec', 0.16); kit.base = e.M; } }
    for (const m of [0.12, L - 0.12]) pipe(kit, t(m), 0, r.e - 0.1, '#8a8a86'); });
  // fianco verso la stradina (dal retro): due campate, porta rossa verso il fronte, targa
  fac(kit, R, 1, (t, L) => { bands(t, L);
    for (const m of [2.3, 5.3]) { vwin(kit, t(m), F1 + 0.85, 0.95, 1.6, true); vwin(kit, t(m), F2 + 0.85, 0.95, 1.55, true); wn_(kit, t(m), 9.05, 0.75, 0.5, { frame: '#f6f4f0', glass: '#2a3036', shut: { type: 'none' }, mull: 1 }); }
    vwin(kit, t(2.3), 0.7, 0.95, 1.65, true); sdoor(kit, t(5.6), 0.05, 1.0, 2.3, VR, { panels: true, frame: '#f4f2ee' });
    kit.box('matte', '#f6f6f2', t(3.9) - 0.25, t(3.9) + 0.25, 2.3, 2.62, 0, 0.03); kit.box('matte', '#3a3a3a', t(3.9) - 0.18, t(3.9) + 0.18, 2.44, 2.47, 0.03, 0.035); // targa della via
    lampW(kit, t(6.5), 2.5, '#2a2a2a'); });
  fac(kit, R, 3, (t, L) => { bands(t, L); for (const m of [2.3, 5.3]) { vwin(kit, t(m), 0.7, 0.95, 1.65, true); vwin(kit, t(m), F1 + 0.85, 0.95, 1.6, true); vwin(kit, t(m), F2 + 0.85, 0.95, 1.55, true); wn_(kit, t(m), 9.05, 0.75, 0.5, { frame: '#f6f4f0', glass: '#2a3036', shut: { type: 'none' }, mull: 1 }); } });
  fac(kit, R, 0, (t, L) => { bands(t, L); for (const m of [2.0, 4.35, 6.7]) { if (m === 4.35) sdoor(kit, t(m), 0.05, 0.95, 2.25, VR, { panels: true, frame: '#f4f2ee' }); else vwin(kit, t(m), 0.7, 0.9, 1.6, true);
    vwin(kit, t(m), F1 + 0.85, 0.9, 1.55, m !== 4.35); vwin(kit, t(m), F2 + 0.85, 0.9, 1.5, true); wn_(kit, t(m), 9.05, 0.7, 0.5, { frame: '#f6f4f0', glass: '#2a3036', shut: { type: 'none' }, mull: 1 }); } });
  // portico sul fronte: colonne, solaio, terrazzo con la balaustra traforata
  { const RP = FV.R(-8.9, 0.3, 0, 2.8); kit.base = FV.M;
    kit.box('matte', VT, -8.9, 0.3, F1 - 0.25, F1 + 0.08, -2.8, 0.0); kit.box('matte', '#e8e4da', -8.95, 0.35, F1 - 0.3, F1 - 0.12, -2.85, -2.6);
    for (const u of [-8.7, -4.35, 0.1]) { kit.box('plaster', VW, u - 0.18, u + 0.18, 0, F1 - 0.25, -2.78, -2.42); kit.box('matte', VT, u - 0.24, u + 0.24, F1 - 0.4, F1 - 0.25, -2.84, -2.36); kit.box('matte', VT, u - 0.24, u + 0.24, 0, 0.25, -2.84, -2.36); }
    kit.box('matte', '#c8b8a2', -8.9, 0.3, 0, 0.12, -2.8, 0.0); // pavimento in cotto chiaro
    I(kit);
    for (const k of [1, 2, 3]) fac(kit, RP, k, (t, L) => pierced(kit, t(0.05), t(L - 0.05), F1 + 0.08, -0.1, 0.95));
  }
  // comignoli e antenna
  { for (const [u, v] of [[-0.9, -2.2], [-7.8, -5.4]]) { const [x, y] = FV.p(u, v); chimney(kit, x, y, VH - 0.5, r.top + 0.9, { col: VW, style: 'cotto', cap: '#9c4e3a', w: 0.55, d: 0.45, rot: FV.ang }); }
    const [x, y] = FV.p(-3.0, -4.0); antenna(kit, x, y, r.top - 0.3, 2.4); }
  done(bd, r.top + 0.9, VH);
}

// ---- ala bassa col terrazzo (367673726): bianca, scuri rossi, balaustra traforata, sedie
function ala(kit, bd) {
  const H = 2.9;
  extrude(kit, bd.poly, -0.1, H, 'plaster', VW); flatRoof(kit, bd.poly, H, { fascia: VT, over: 0.12, th: 0.18, top: '#b46e4e', fasciaH: 0.2 });
  for (const e of framesOf(bd.poly)) { const mid = FV.uv((e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2), onVilla = Math.abs(mid[0]) < 0.8 && mid[1] > -9.5;
    kit.base = e.M; kit.box('matte', '#b8b2a6', -0.02, e.L + 0.02, -0.1, 0.45, 0, 0.05);
    if (!onVilla) { for (let x = 1.6; x < e.L - 1.0; x += 2.6) vwin(kit, x, 0.8, 0.9, 1.4, (x * 7 | 0) % 2 === 0);
      pierced(kit, 0.12, e.L - 0.12, H + 0.18, -0.12, 0.9); }
    else pierced(kit, Math.max(0.12, e.L - 5.2), e.L - 0.12, H + 0.18, -0.12, 0.9);
    I(kit); }
  { const [cx, cy] = bd.poly.reduce((a, p) => [a[0] + p[0] / bd.poly.length, a[1] + p[1] / bd.poly.length], [0, 0]); kit.base = new THREE.Matrix4().makeRotationY(FV.ang).setPosition(cx, H + 0.18, -cy); // tavolino e sedie scure
    const g = new THREE.CylinderGeometry(0.45, 0.45, 0.04, 16); geo(kit, 'metal', g, '#2a2a2a', 0, 0.72, 0); kit.box('metal', '#2a2a2a', -0.03, 0.03, 0, 0.72, -0.03, 0.03);
    for (const [x, z, a] of [[-0.8, 0.2, 0], [0.8, -0.1, Math.PI], [0.1, 0.9, -Math.PI / 2]]) { const M = kit.base.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)); kit.base = M;
      kit.box('dark', '#222426', -0.22, 0.22, 0.42, 0.46, -0.22, 0.22); kit.box('dark', '#222426', -0.25, -0.21, 0.42, 0.95, -0.22, 0.22); for (const [sx, sz] of [[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]]) kit.box('dark', '#222426', sx - 0.015, sx + 0.015, 0, 0.42, sz - 0.015, sz + 0.015);
      kit.base = new THREE.Matrix4().makeRotationY(FV.ang).setPosition(cx, H + 0.18, -cy); }
    I(kit); }
  done(bd, H + 1.1, H);
}

// ================================================================ 2. casa gialla e magenta (367670283)
const YE = '#e8da78', MG = '#c0508e', LV = '#6e78d6', BZ = '#4a5ad2', WT2 = '#f4f2ea', H2 = 9.0, G2 = 3.0, P2 = 6.0;
const RE2 = FR.R(-35.2, -29.0, -19.45, -10.3), RW2 = FR.R(-41.0, -35.2, -19.4, -8.0), RA2 = FR.R(-29.0, -23.0, -18.0, -11.8);
function ywin(kit, x, y, w, h, o = {}) { // finestra con la cornice bianca e il contorno blu a zig-zag
  wn_(kit, x, y, w, h, { frame: WT2, glass: '#2a3040', sill: WT2, shut: o.shut ?? { type: 'wood', col: LV, closed: true }, mull: 1, surround: { col: WT2, w: 0.1 }, grate: o.grate });
  const a = x - w / 2 - 0.16, b = x + w / 2 + 0.16, y0 = y - 0.12, y1 = y + h + 0.16;
  zigLine(kit, a, y1, b, y1, 0.07, 0.13, BZ, 0.05); zigLine(kit, b, y1, b, y0, 0.07, 0.13, BZ, 0.05); zigLine(kit, a, y0, a, y1, 0.07, 0.13, BZ, 0.05);
  if (o.bottom) zigLine(kit, b, y0, a, y0, 0.07, 0.13, BZ, 0.05);
}
const GRILLE = { type: 'none' };
function gialla(kit, bd, ctx) {
  for (const R of [RE2, RW2]) { extrude(kit, R, -0.1, G2, 'plaster', MG); extrude(kit, R, G2, H2, 'plaster', YE); }
  const ro = { eave: 0.9, pitch: 0.36, col: '#8a4a3a', fascia: '#5a3a2a', soffit: '#f4f2ec', gutter: '#7a6a5a', wall: YE };
  const rW = roof(kit, RW2, H2, ro), rE = roof(kit, RE2, H2, ro);
  const dress = (t, L, r) => { // zoccolo, cornice fra magenta e giallo, fregio bianco col bordo a zig-zag e le mensole
    kit.box('matte', '#9a8a96', ...span(t, 0, L), -0.1, 0.35, 0, 0.04);
    kit.box('matte', '#efe4c8', ...span(t, -0.01, L + 0.01), G2 - 0.04, G2 + 0.14, 0, 0.05); { const [a, b] = span(t, 0.05, L - 0.05); zigLine(kit, a, G2 + 0.1, b, G2 + 0.1, 0.06, 0.16, BZ, 0.06, 0.03); }
    kit.box('matte', WT2, ...span(t, -0.01, L + 0.01), r.e - 0.72, r.e - 0.2, 0, 0.03); { const [a, b] = span(t, 0.02, L - 0.02); zigLine(kit, b, r.e - 0.72, a, r.e - 0.72, 0.13, 0.22, BZ, 0.04, 0.045); }
    brackets(kit, t, L, r.e - 0.42, r.e - 0.2, 0.82, '#f4f2ec', 0.62); };
  // volume est (fronte arretrato): finestre accoppiate, portafinestra sul balcone, porta lilla, finestrone con la grata
  fac(kit, RE2, 2, (t, L, e) => { dress(t, L, rE);
    ywin(kit, t(3.85), 0.85, 2.4, 1.55, { shut: GRILLE, grate: LV, bottom: true }); sdoor(kit, t(1.0), 0.05, 0.9, 2.1, LV, { panels: true, frame: WT2 });
    wn_(kit, t(1.3), G2 + 0.1, 0.95, 2.2, { frame: WT2, glass: '#2a3040', sill: null, shut: { type: 'wood', col: LV, closed: false }, mull: 1 });
    for (const m of [3.2, 4.5]) ywin(kit, t(m), G2 + 0.9, 0.82, 1.45);
    for (const m of [1.3, 3.2, 4.5]) ywin(kit, t(m), P2 + 0.75, 0.8, 0.95);
    { const [a, b] = span(t, 0.0, 2.6); kit.box('matte', '#dcd8cc', a, b, G2 - 0.08, G2 + 0.1, 0, 2.1); kit.box('matte', '#c8c4b8', a, b, G2 - 0.16, G2 - 0.08, 1.9, 2.1);
      balusters(kit, a + 0.02, b - 0.02, G2 + 0.1, 1.98); kit.base = sideM(e.M, t(2.5)); balusters(kit, 0.05, 1.98, G2 + 0.1, 0); kit.base = e.M; }
    pipe(kit, t(L - 0.12), 0, rE.e - 0.1, '#7a6a5a'); });
  fac(kit, RE2, 1, (t, L) => { dress(t, L, rE); kit.box('matte', '#e2d06a', ...span(t, 3.2, 3.55), G2, rE.e - 0.72, 0, 0.06); // lesena
    ywin(kit, t(5.2), G2 + 0.9, 0.85, 1.45); ywin(kit, t(5.2), P2 + 0.75, 0.8, 0.95); ac(kit, t(1.8), G2 + 0.35); });
  fac(kit, RE2, 0, (t, L) => { dress(t, L, rE); for (const m of [1.6, 4.6]) { ywin(kit, t(m), 0.9, 0.9, 1.3, { bottom: true }); ywin(kit, t(m), G2 + 0.9, 0.85, 1.45); ywin(kit, t(m), P2 + 0.75, 0.8, 0.95); } });
  // volume ovest (sporge di 2.3 m verso la via)
  fac(kit, RW2, 2, (t, L) => { dress(t, L, rW); for (const m of [1.6, 4.2]) { ywin(kit, t(m), 0.85, 1.1, 1.5, { shut: GRILLE, grate: LV, bottom: true }); ywin(kit, t(m), G2 + 0.9, 0.85, 1.45); ywin(kit, t(m), P2 + 0.75, 0.8, 0.95); }
    for (const m of [0.12, L - 0.12]) pipe(kit, t(m), 0, rW.e - 0.1, '#7a6a5a'); });
  fac(kit, RW2, 1, (t, L) => { dress(t, L, rW); const [a, b] = span(t, 9.75, 10.55); kit.box('matte', '#f2f0ea', a, b, 0.3, 1.5, 0, 0.18); kit.box('dark', '#3a3a3a', a + 0.05, b - 0.05, 0.95, 0.98, 0.18, 0.19); }); // armadietto dei contatori
  fac(kit, RW2, 3, (t, L) => { dress(t, L, rW); for (const m of [3.0, 8.2]) { ywin(kit, t(m), 0.85, 1.0, 1.4, { shut: GRILLE, grate: LV, bottom: true }); ywin(kit, t(m), G2 + 0.9, 0.85, 1.45); ywin(kit, t(m), P2 + 0.75, 0.8, 0.95); }
    sdoor(kit, t(5.6), 0.05, 0.95, 2.15, '#7a4a2a', { panels: true, frame: WT2 }); lampW(kit, t(6.4), 2.3, '#2a2a2a'); });
  fac(kit, RW2, 0, (t, L) => { dress(t, L, rW); ywin(kit, t(2.9), G2 + 0.9, 0.85, 1.45); ywin(kit, t(2.9), P2 + 0.75, 0.8, 0.95); });
  // canna fumaria in lamiera e antenna
  { const [x, y] = FR.p(-31.4, -16.8); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); const g = new THREE.CylinderGeometry(0.11, 0.11, 2.4, 10); geo(kit, 'metal', g, '#5a5a5a', 0, rE.top + 0.3, 0); const c = new THREE.ConeGeometry(0.2, 0.18, 10); geo(kit, 'metal', c, '#4a4a4a', 0, rE.top + 1.6, 0); I(kit);
    const [ax, ay] = FR.p(-38.0, -14.0); antenna(kit, ax, ay, rW.top - 0.3, 2.2); }
  // corpo basso magenta verso l'incrocio: tetto in coppi coi travetti a vista
  extrude(kit, RA2, -0.1, 2.9, 'plaster', MG);
  const rA = roof(kit, RA2, 2.9, { eave: 0.6, pitch: 0.42, col: '#8a4a3a', fascia: '#5a3a26', gutter: '#7a6a5a', rafters: '#6a4630', wall: MG });
  fac(kit, RA2, 2, (t, L) => { kit.box('matte', '#9a8a96', ...span(t, 0, L), -0.1, 0.35, 0, 0.04); kit.box('matte', WT2, ...span(t, 0, L), 2.55, 2.9, 0, 0.03);
    ywin(kit, t(2.9), 0.9, 1.4, 1.45, { shut: GRILLE, grate: LV, bottom: true }); { const x = t(4.6), g = new THREE.SphereGeometry(0.13, 10, 8); g.scale(0.75, 1.1, 0.4); geo(kit, 'glass', g, '#f4ecd8', x, 2.05, 0.06); } });
  fac(kit, RA2, 1, (t, L) => { kit.box('matte', '#9a8a96', ...span(t, 0, L), -0.1, 0.35, 0, 0.04); kit.box('matte', WT2, ...span(t, 0, L), 2.55, 2.9, 0, 0.03); sdoor(kit, t(3.2), 0.05, 0.95, 2.15, LV, { panels: true, frame: WT2 }); ywin(kit, t(5.1), 0.9, 0.7, 1.0, { shut: GRILLE, grate: LV, bottom: true }); });
  fac(kit, RA2, 0, (t, L) => { kit.box('matte', WT2, ...span(t, 0, L), 2.55, 2.9, 0, 0.03); ywin(kit, t(3.0), 1.2, 0.8, 0.9, { shut: GRILLE, grate: LV, bottom: true }); });
  done(bd, rE.top + 1.5, H2);
}
// ---- terrazzino di cemento con le fioriere sul ciglio (367670883)
function terrazzino(kit, bd) {
  const H = 1.05;
  extrude(kit, bd.poly, -0.1, H, 'matte', '#bcb8ae'); flatRoof(kit, bd.poly, H, { fascia: '#c8c4ba', over: 0.06, th: 0.06, top: '#a86a4a', fasciaH: 0.08 });
  for (const e of framesOf(bd.poly)) { kit.base = e.M; const mid = FR.uv((e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2);
    for (let x = 0.4; x < e.L - 0.3; x += 1.7) kit.box('matte', '#9a968c', x, x + 0.04, 0.1, H - 0.1, 0, 0.02); // giunti dei casseri
    if (mid[1] > -7.5 || Math.abs(mid[0] + 15.7) < 0.6) { // fioriere di cemento lungo i lati verso la via e verso l'incrocio
      for (let x = 0.2; x < e.L - 0.9; x += 1.25) { kit.box('matte', '#a8a49a', x, x + 1.15, H + 0.06, H + 0.48, -0.55, -0.05); hedgeBox(kit, x + 0.05, x + 1.1, H + 0.44, H + 0.78, -0.5, -0.1, (x * 3 | 0) % 3 ? 'box' : 'laurel', { ends: [true, true] }); } }
    if (Math.abs(mid[0] + 26) < 0.8) { for (let x = 0.1; x < e.L; x += 0.22) kit.box('metal', '#f2f2ee', x - 0.012, x + 0.012, H + 0.06, H + 0.95, -0.1, -0.08); for (const y of [H + 0.08, H + 0.5, H + 0.93]) kit.box('metal', '#f2f2ee', 0, e.L, y - 0.012, y + 0.012, -0.1, -0.08); } // ringhierina bianca a maglia
    if (mid[1] > -7.5) { kit.box('metal', '#7a7a76', e.L * 0.62, e.L * 0.62 + 0.08, -0.1, H - 0.1, 0.02, 0.1); kit.box('metal', '#7a7a76', e.L * 0.62 - 0.9, e.L * 0.62 + 0.08, 0.15, 0.23, 0.02, 0.1); } // tubo di scarico
    I(kit); }
  done(bd, H + 0.9, H + 0.5);
}
// ---- cortiletto sul fianco ovest con la pensilina bianca sul retro (367675537)
function pensilina(kit, bd) {
  const H = 2.7;
  flatRoof(kit, rp([[-47.6, -20.6], [-41.0, -20.6], [-41.0, -14.2], [-47.6, -14.2]]), H, { fascia: '#f4f4f0', over: 0.18, th: 0.32, top: '#d8d8d4', fasciaH: 0.38, soffit: '#ecece8' }); // solo sul retro (foto z_s1, z03)
  { kit.base = at(FR, -47.0, -13.2); kit.box('plaster', '#eeece6', -0.5, 0.5, 0, 1.0, -0.12, 0.12); I(kit); } // muretto bianco del cortile
  for (const [u, v] of [[-47.4, -14.5], [-47.4, -20.3]]) { kit.base = at(FR, u, v); kit.box('plaster', '#f4f4f0', -0.16, 0.16, 0, H, -0.16, 0.16); kit.box('matte', '#d8d8d4', -0.2, 0.2, 0, 0.15, -0.2, 0.2); I(kit); }
  done(bd, H + 0.4, H + 0.35);
}

// ================================================================ 3. ristorante-albergo (367669909)
const OC = '#dea56a', OCs = '#d39a60', RSH = '#efe7d6', E3 = 6.5;
// u 0 = spigolo ovest. Foto z03-z05: a ovest l'ala col tetto a padiglione trasversale e il portico d'ingresso sotto il
// primo piano (pilastro rientrato, pensilina oltre lo spigolo, poi il pergolato); al centro tre campate sotto il tetto
// lungo; a est, verso la casa gialla, il corpo basso arretrato (il risvolto OSM) con la canna fumaria alta
const RWW = F3.R(0, 4.6, -12.7, 0), RMB = F3.R(4.6, 17.0, -12.7, 0), REB = F3.R(11.37, 21.0, -19.2, -12.7), RLT = F3.R(17.0, 21.0, -12.7, -2.75);
const rwin = (kit, x, y, w, h, c = 0.6) => wn_(kit, x, y, w, h, { frame: '#f2ece0', glass: '#2a2e32', sill: '#e8e2d4', shut: { type: 'roller', col: RSH, closed: c }, guide: '#d8d2c4', mull: 1 });
function ristorante(kit, bd, ctx) {
  const G = 3.1, PD = 2.6; // piano terra, profondità del portico
  extrude(kit, [[0, -12.7], [17.0, -12.7], [17.0, 0], [4.6, 0], [4.6, -PD], [0, -PD]].map(([u, v]) => F3.p(u, v)), -0.1, G, 'plaster', OC);
  extrude(kit, F3.R(0, 17.0, -12.7, 0), G, E3, 'plaster', OC); extrude(kit, REB, -0.1, E3, 'plaster', OC); extrude(kit, RLT, -0.1, 3.7, 'plaster', OCs);
  const ro = { eave: 0.75, pitch: 0.36, col: '#a8543e', fascia: '#5a3a2a', soffit: '#f0e6d0', gutter: '#8a6a50', wall: OC };
  const rW = roof(kit, RWW, E3, ro), rM = roof(kit, F3.R(4.6, 17.0, -8.0, 0), E3, ro), rE = roof(kit, REB, E3, { ...ro, pitch: 0.34 });
  flatRoof(kit, F3.R(4.6, 17.0, -12.7, -8.0), E3, { fascia: '#efe4cc', over: 0.1, th: 0.15, top: '#6a6862', parapet: 0.35 }); // terrazzino fra i tetti
  const base = (t, a, b) => kit.box('matte', '#c9c6be', ...span(t, a, b), -0.1, 0.42, 0, 0.04), cor = (t, a, b) => kit.box('matte', '#efe4cc', ...span(t, a, b), E3 - 0.42, E3 - 0.32, 0, 0.03);
  // fronte sul piazzale (u dallo spigolo ovest): finestra dell'ala sopra il portico, tre campate, bacheca del menù verso est
  fac(kit, F3.R(0, 17.0, -12.7, 0), 2, (t, L) => { base(t, 4.6, L); cor(t, 0, L);
    rwin(kit, t(2.4), G + 1.0, 1.15, 1.35, 0.5);
    for (const [m, c1, c0] of [[6.7, 0.55, 0.6], [10.6, 0.6, 0.3], [14.4, 0.55, 0.85]]) { rwin(kit, t(m), 1.0, 1.15, 1.35, c0); rwin(kit, t(m), G + 1.0, 1.15, 1.35, c1); }
    for (const m of [8.65, 12.5]) lampW(kit, t(m), 2.35, '#1e1e1e');
    { const x = t(16.2); kit.box('dark', '#1a1a1a', x - 0.22, x + 0.22, 3.25, 3.95, 0, 0.12); kit.box('matte', '#f4f2ec', x - 0.16, x + 0.16, 3.33, 3.87, 0.12, 0.125); }
    for (const m of [4.6, L - 0.12]) pipe(kit, t(m), 0, rM.e - 0.1, '#8a6a50');
    { const [a, b] = span(t, -1.2, 4.6); kit.box('matte', '#4e3a2c', a, b, G - 0.18, G + 0.14, 0, 0.14); } });
  // portico: parete arretrata con la porta a vetri, risvolto, soffitto, pilastro rientrato, pensilina oltre lo spigolo
  fac(kit, F3.R(0, 4.6, -12.7, -PD), 2, (t, L) => { base(t, 0, L);
    sdoor(kit, t(2.6), 0.05, 1.7, 2.45, '#7a4a28', { glazed: true, frame: '#5a3418' }); { const x = t(2.6); kit.box('glass', '#2e3a42', x - 0.85, x + 0.85, 2.55, 2.85, 0.0, 0.01); kit.box('matte', '#5a3418', x - 0.9, x + 0.9, 2.5, 2.55, 0, 0.05); }
    lampW(kit, t(0.9), 2.3, '#1e1e1e'); { const x = t(4.0); kit.box('matte', '#d4c8b0', x - 0.25, x + 0.25, 1.3, 1.65, 0, 0.03); kit.box('matte', '#a88a3a', x - 0.12, x + 0.12, 1.42, 1.5, 0.03, 0.035); } }); // targa delle stelle
  fac(kit, F3.R(4.6, 17.0, -PD, 0), 3, (t, L) => base(t, 0, L));
  { kit.base = F3.M; kit.box('matte', '#f0e6d0', 0, 4.6, G - 0.02, G, 0, PD);
    kit.box('matte', '#4e3a2c', -1.2, 0, G - 0.05, G + 0.25, -0.3, PD); kit.box('matte', '#f0e6d0', -1.2, 0, G - 0.07, G - 0.05, -0.3, PD);
    kit.box('plaster', '#efe6d2', 1.25, 1.55, 0, G - 0.05, -0.18, 0.12); kit.box('matte', '#c9c6be', 1.21, 1.59, 0, 0.3, -0.22, 0.16);
    kit.box('matte', '#b8a88e', -1.2, 4.6, 0, 0.08, -0.3, PD); I(kit); }
  // fianco ovest sopra il portico e verso il retro; corpo est (retro) e corpo basso
  fac(kit, RWW, 3, (t, L) => { cor(t, 0, L); base(t, 0, L - PD); for (const m of [3.0, 7.2]) { rwin(kit, t(m), 1.0, 1.1, 1.35, 0.7); rwin(kit, t(m), G + 1.0, 1.1, 1.35, 0.6); } rwin(kit, t(11.2), G + 1.0, 1.1, 1.35, 0.6); });
  fac(kit, F3.R(0, 17.0, -12.7, 0), 0, (t, L) => { base(t, 0, 11.37); cor(t, 0, L); for (const m of [2.3, 6.4, 9.6]) { rwin(kit, t(m), 1.0, 1.1, 1.3, 0.85); rwin(kit, t(m), G + 1.0, 1.1, 1.35, 0.8); } sdoor(kit, t(4.3), 0.05, 0.9, 2.2, '#6a4a30', { panels: true }); });
  fac(kit, REB, 1, (t, L) => { base(t, 0, L); cor(t, 0, L); for (const m of [2.0, 4.6]) { rwin(kit, t(m), 1.0, 1.1, 1.35, 0.6); rwin(kit, t(m), G + 1.0, 1.1, 1.35, 0.7); } });
  fac(kit, REB, 0, (t, L) => { base(t, 0, L); cor(t, 0, L); for (const m of [2.5, 7.0]) { rwin(kit, t(m), 1.0, 1.1, 1.35, 0.8); rwin(kit, t(m), G + 1.0, 1.1, 1.35, 0.8); } ac(kit, t(4.8), 1.2); });
  fac(kit, REB, 3, (t, L) => { base(t, 0, L); cor(t, 0, L); rwin(kit, t(3.2), G + 1.0, 1.0, 1.3, 0.9); });
  fac(kit, F3.R(0, 17.0, -12.7, 0), 1, (t, L) => { cor(t, 0, L); rwin(kit, t(7.0), G + 1.0, 1.0, 1.3, 0.7); }); // fianco est sopra il corpo basso
  fac(kit, RLT, 2, (t, L) => { base(t, 0, L); sdoor(kit, t(2.6), 0.05, 0.9, 2.15, '#6a4a30', { panels: true }); rwin(kit, t(1.1), 1.3, 0.6, 0.8, 0.3); });
  fac(kit, RLT, 1, (t, L) => { base(t, 0, L); rwin(kit, t(5.0), 1.2, 0.9, 1.0, 0.5); pipe(kit, t(L - 0.12), 0, 3.5, '#8a6a50'); });
  { kit.base = F3.M; const sl = Math.atan2(0.6, 4.4), g = new THREE.BoxGeometry(Math.hypot(4.4, 0.6), 0.08, 10.5); g.rotateZ(-sl); geo(kit, 'roof', g, '#a8543e', 19.2, 3.75, 7.75);
    kit.box('matte', '#5a3a2a', 21.3, 21.42, 3.2, 3.5, 2.45, 13.05); I(kit); } // falda unica del corpo basso, verso la casa gialla
  { const [x, y] = F3.p(17.4, -3.5); chimney(kit, x, y, 0, 7.7, { col: OC, style: 'slab', cap: '#8a8680', w: 0.72, d: 0.62, rot: F3.ang }); }
  { const [x, y] = F3.p(9.0, -6.6); chimney(kit, x, y, rM.top - 0.6, rM.top + 0.8, { col: OC, style: 'cotto', cap: '#a8543e', w: 0.5, d: 0.45, rot: F3.ang }); }
  { kit.base = F3.M; for (const u of [7.2, 10.8]) kit.box('glass', '#9fb4c0', u, u + 0.6, rM.e + 0.9, rM.e + 0.96, 2.6, 3.3); I(kit); } // lucernari
  done(bd, Math.max(rM.top, rW.top, rE.top) + 0.8, E3);
}

// ================================================================ 4. casetta verso la ferrovia (367672235), legnaia, casotti
const CR = '#e6dcc4';
function casa4(kit, bd) {
  extrude(kit, bd.poly, -0.1, 5.9, 'plaster', CR);
  const r = roof(kit, bd.poly, 5.9, { eave: 0.6, pitch: 0.38, col: '#9a5a40', fascia: '#5a4030', gutter: '#6a5a4a', wall: CR });
  for (const e of framesOf(bd.poly)) { kit.base = e.M; kit.box('matte', '#a8a296', -0.02, e.L + 0.02, -0.1, 0.4, 0, 0.04); kit.box('matte', '#d6ccb2', -0.02, e.L + 0.02, 2.85, 2.95, 0, 0.04);
    const mid = FR.uv((e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2), front = mid[1] > -51.5;
    for (let x = 1.6; x < e.L - 1.0; x += 2.3) { const dr = front && Math.abs(x - e.L / 2) < 1.2;
      if (dr) sdoor(kit, x, 0.05, 1.0, 2.2, '#6a4026', { panels: true }); else wn_(kit, x, 0.9, 0.9, 1.25, { frame: '#e8e4da', glass: '#2a2e30', shut: { type: 'wood', col: '#6a4a2c', closed: (x * 5 | 0) % 2 === 0 }, mull: 1 });
      wn_(kit, x, 3.8, 0.9, 1.2, { frame: '#e8e4da', glass: '#2a2e30', shut: { type: 'wood', col: '#6a4a2c', closed: true }, mull: 1 }); }
    I(kit); }
  { const c = bd.poly.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); chimney(kit, c[0] + 1.2, c[1] - 0.8, 5.4, r.top + 0.7, { col: CR, style: 'cotto', cap: '#9a5a40', w: 0.5, d: 0.45 }); }
  done(bd, r.top + 0.7, 5.9);
}
function shed(kit, bd, o) { // legnaia, casotto, garage: muri, tetto, porte
  extrude(kit, bd.poly, -0.1, o.h, 'plaster', o.wall);
  const r = o.flat ? (flatRoof(kit, bd.poly, o.h, { fascia: '#c8c4ba', over: 0.15, th: 0.2, top: '#7a766e' }), { top: o.h + 0.25 }) : roof(kit, bd.poly, o.h, { eave: 0.4, pitch: o.pitch ?? 0.3, col: o.roof ?? '#9a5a40', fascia: '#5a4030', gutter: '#6a5a4a', wall: o.wall, gable: !!o.gable });
  const fs = framesOf(bd.poly); let best = fs[0]; for (const e of fs) if (e.L > best.L) best = e;
  for (const e of fs) { kit.base = e.M; kit.box('matte', '#a8a296', -0.02, e.L + 0.02, -0.1, 0.3, 0, 0.04);
    if (e === best && o.doors) { const n = o.doors, w = Math.min(2.5, (e.L - 0.6) / n - 0.3); for (let k = 0; k < n; k++) { const x = e.L * (k + 0.5) / n; if (o.flat) { kit.box('matte', '#8a8e90', x - w / 2, x + w / 2, 0.02, 2.2, 0, 0.03); for (let y = 0.3; y < 2.2; y += 0.14) kit.box('matte', '#7a7e80', x - w / 2 + 0.04, x + w / 2 - 0.04, y, y + 0.02, 0.03, 0.04); } else { kit.box('matte', '#6a4a2c', x - w / 2, x + w / 2, 0.02, 2.0, 0, 0.03); for (let xx = x - w / 2 + 0.12; xx < x + w / 2; xx += 0.14) kit.box('matte', '#5a3c22', xx - 0.012, xx + 0.012, 0.05, 1.95, 0.03, 0.04); } } }
    else if (e.L > 3) wn_(kit, e.L / 2, 1.2, 0.7, 0.6, { frame: '#d8d4ca', glass: '#2a2e30', shut: { type: 'none' }, mull: 0, grate: '#4a4a48' });
    I(kit); }
  done(bd, r.top + 0.2, o.h);
}

// ================================================================ 5. padiglione degli uffici sui pilastri (367671733), dietro il filare (foto s2, w1, s1)
// piano unico sollevato su pilastri bianchi; soletta col bordo giallo, ballatoio tutto intorno con la ringhiera blu a tubi;
// pareti a pannelli corallo divisi da lesene bianche, avvolgibili color ocra chiusi, tre porte scure sul lato verso via Velo,
// porta vetrata con sopraluce e due lampade tonde sul lato della scala; tetto piano a grande sporto con la fascia in lamiera
// grecata blu e l'intradosso bianco; scala esterna in acciaio blu lungo il fianco est; sotto, un locale chiuso a pannelli
// bianchi con le finestrelle scure, il resto aperto sull'asfalto.
function padiglione(kit, bd) {
  const B = (u0, u1, y0, y1, v0, v1, m, c) => kit.box(m, c, u0, u1, y0, y1, -v1, -v0); // x locale = u, z locale = -v
  const W = (u, y, v) => { const [x, yy] = FP.p(u, v); return [x, y, -yy]; };
  const BL = '#3d6cc4', BLd = '#3460b8', WH = '#ecebe6', CO = '#e0634c', YE = '#d6cc58', OCR = '#c9a464';
  const UL = 13.7, VL = 15.1, YS = 3.0, YF = 3.45, YT = 6.5, i0 = 1.25;
  kit.base = at(FP, 0, 0);
  // pilastri e locale chiuso sotto
  for (const u of [1.6, 6.85, 12.1]) for (const v of [1.6, 5.6, 9.5, 13.5]) if (!(u > 6 && v > 6)) B(u - 0.2, u + 0.2, 0, YS, v - 0.2, v + 0.2, 'plaster', '#e8e6e0');
  B(6.6, 12.4, 0, YS, 6.0, 13.8, 'plaster', '#ecebe4');
  for (let v = 6.0; v <= 13.81; v += 1.3) B(12.4, 12.43, 0, YS, v - 0.02, v + 0.02, 'matte', '#c8c6be'); for (let u = 6.6; u <= 12.41; u += 1.3) B(u - 0.02, u + 0.02, 0, YS, 5.97, 6.0, 'matte', '#c8c6be');
  for (const v of [7.0, 8.6, 10.2, 11.8]) { B(12.4, 12.45, 1.85, 2.55, v - 0.4, v + 0.4, 'matte', '#d8d6d0'); B(12.45, 12.47, 1.9, 2.5, v - 0.35, v + 0.35, 'glass', '#2a2e32'); }
  B(9.0, 10.0, 0.02, 2.15, 5.95, 5.98, 'metal', '#8a8e92'); B(9.82, 9.92, 1.0, 1.06, 5.92, 5.95, 'metal', '#3a3a3a');
  // soletta: anima chiara, bordo giallo
  B(0, UL, YS, YF, 0, VL, 'matte', '#d8d4ca');
  B(-0.03, UL + 0.03, YS, YF, -0.03, 0, 'matte', YE); B(-0.03, UL + 0.03, YS, YF, VL, VL + 0.03, 'matte', YE); B(-0.03, 0, YS, YF, 0, VL, 'matte', YE); B(UL, UL + 0.03, YS, YF, 0, VL, 'matte', YE);
  // piano: pareti corallo, lesene bianche
  B(i0, UL - i0, YF, YT, i0, VL - i0, 'plaster', CO);
  const u1 = UL - i0, v1 = VL - i0;
  for (let u = i0; u <= u1 + 0.01; u += (u1 - i0) / 5) { B(u - 0.09, u + 0.09, YF, YT, i0 - 0.04, i0, 'plaster', WH); B(u - 0.09, u + 0.09, YF, YT, v1, v1 + 0.04, 'plaster', WH); }
  for (let v = i0; v <= v1 + 0.01; v += (v1 - i0) / 6) { B(i0 - 0.04, i0, YF, YT, v - 0.09, v + 0.09, 'plaster', WH); B(u1, u1 + 0.04, YF, YT, v - 0.09, v + 0.09, 'plaster', WH); }
  const shutN = (u, v, n, w = 1.6) => { // avvolgibile ocra chiuso sul lato nord (n=1) o sud (n=-1)
    const z = n > 0 ? v1 : i0, d = n > 0 ? [z, z + 0.05] : [z - 0.05, z]; B(u - w / 2 - 0.06, u + w / 2 + 0.06, 3.85, 5.95, d[0], d[1], 'matte', '#e8e4dc');
    B(u - w / 2, u + w / 2, 3.9, 5.85, n > 0 ? d[1] - 0.01 : d[0] - 0.005, n > 0 ? d[1] + 0.005 : d[0] + 0.01, 'matte', OCR); for (let y = 4.0; y < 5.85; y += 0.12) B(u - w / 2, u + w / 2, y, y + 0.015, n > 0 ? d[1] : d[0] - 0.012, n > 0 ? d[1] + 0.012 : d[0], 'matte', '#a8844a'); };
  const shutE = (u, v, n, w = 1.6) => { const z = n > 0 ? u1 : i0, d = n > 0 ? [z, z + 0.05] : [z - 0.05, z]; B(d[0], d[1], 3.85, 5.95, v - w / 2 - 0.06, v + w / 2 + 0.06, 'matte', '#e8e4dc');
    B(n > 0 ? d[1] - 0.01 : d[0] - 0.005, n > 0 ? d[1] + 0.005 : d[0] + 0.01, 3.9, 5.85, v - w / 2, v + w / 2, 'matte', OCR); for (let y = 4.0; y < 5.85; y += 0.12) B(n > 0 ? d[1] : d[0] - 0.012, n > 0 ? d[1] + 0.012 : d[0], y, y + 0.015, v - w / 2, v + w / 2, 'matte', '#a8844a'); };
  // lato della scala (est): due avvolgibili, porta vetrata col sopraluce al centro, due lampade tonde
  shutE(0, 3.4, 1); shutE(0, 11.4, 1);
  B(u1, u1 + 0.06, YF, 6.25, 6.6, 8.0, 'matte', '#3a3030'); B(u1 + 0.06, u1 + 0.07, 3.55, 5.55, 6.7, 7.9, 'glass', '#5a4a40'); B(u1 + 0.06, u1 + 0.07, 5.68, 6.15, 6.7, 7.9, 'glass', '#c8c0a8');
  for (let v = 6.78; v < 7.9; v += 0.16) B(u1 + 0.07, u1 + 0.075, 5.68, 6.15, v, v + 0.03, 'matte', '#6a5a48');
  for (const v of [6.15, 8.45]) { const g = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14); g.rotateZ(Math.PI / 2); geo(kit, 'glass', g, '#f2f0e8', u1 + 0.08, 5.1, -v); }
  // lato verso via Velo (sud): tre porte scure, condizionatore
  for (const u of [3.0, 6.9, 10.6]) { B(u - 0.72, u + 0.72, YF, 5.95, i0 - 0.05, i0, 'matte', '#e8e4dc'); B(u - 0.65, u + 0.65, YF, 5.88, i0 - 0.07, i0 - 0.05, 'matte', '#4a2c26'); B(u + 0.45, u + 0.55, 4.6, 4.66, i0 - 0.1, i0 - 0.07, 'metal', '#c8ccce'); }
  B(4.6, 5.5, 5.4, 6.0, i0 - 0.3, i0, 'metal', '#eeeeea'); { const g = new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#3a3a3a', 5.05, 5.7, -(i0 - 0.31)); }
  // lati nord e ovest: avvolgibili
  for (const u of [3.4, 6.85, 10.3]) shutN(u, 0, 1);
  for (const v of [3.6, 7.55, 11.5]) shutE(0, v, -1);
  // pilastrini bianchi agli angoli fino al tetto
  for (const [u, v] of [[0.2, 0.2], [UL - 0.2, 0.2], [UL - 0.2, VL - 0.2], [0.2, VL - 0.2]]) B(u - 0.15, u + 0.15, YF, YT + 0.05, v - 0.15, v + 0.15, 'plaster', WH);
  // ringhiera blu a tubi sul bordo della soletta, aperta in cima alla scala
  const rail = (a0, a1, fixed, alongU) => { const L = a1 - a0; if (L < 0.2) return; const P = (t0, t1, y0, y1, w) => alongU ? B(t0, t1, y0, y1, fixed - w, fixed + w, 'metal', BL) : B(fixed - w, fixed + w, y0, y1, t0, t1, 'metal', BL);
    P(a0, a1, YF + 0.98, YF + 1.04, 0.03); for (const y of [YF + 0.35, YF + 0.68]) P(a0, a1, y, y + 0.035, 0.018); P(a0, a1, YF + 0.08, YF + 0.11, 0.018);
    for (let t = a0; t <= a1 + 0.01; t += L / Math.max(1, Math.round(L / 1.6))) P(t - 0.03, t + 0.03, YF, YF + 1.04, 0.03); };
  rail(0.08, UL - 0.08, 0.08, true); rail(0.08, UL - 0.08, VL - 0.08, true); rail(0.08, VL - 0.08, 0.08, false); rail(0.08, 6.55, UL - 0.08, false); rail(8.05, VL - 0.08, UL - 0.08, false);
  // tetto: intradosso bianco, fascia grecata blu, copertura grigia
  const R0 = -0.9, R1 = UL + 0.9, Q0 = -0.9, Q1 = VL + 0.9, YR = YT + 0.05, YH = YT + 1.0;
  B(R0, R1, YT, YR, Q0, Q1, 'matte', '#f2f2ee'); B(R0 + 0.05, R1 - 0.05, YH - 0.12, YH - 0.05, Q0 + 0.05, Q1 - 0.05, 'matte', '#8a8c88');
  B(R0, R1, YR, YH, Q0 - 0.05, Q0, 'metal', BL); B(R0, R1, YR, YH, Q1, Q1 + 0.05, 'metal', BL); B(R0 - 0.05, R0, YR, YH, Q0, Q1, 'metal', BL); B(R1, R1 + 0.05, YR, YH, Q0, Q1, 'metal', BL);
  for (let u = R0 + 0.12; u < R1; u += 0.26) { B(u - 0.04, u + 0.04, YR, YH, Q0 - 0.08, Q0 - 0.05, 'metal', BLd); B(u - 0.04, u + 0.04, YR, YH, Q1 + 0.05, Q1 + 0.08, 'metal', BLd); }
  for (let v = Q0 + 0.12; v < Q1; v += 0.26) { B(R0 - 0.08, R0 - 0.05, YR, YH, v - 0.04, v + 0.04, 'metal', BLd); B(R1 + 0.05, R1 + 0.08, YR, YH, v - 0.04, v + 0.04, 'metal', BLd); }
  for (const [u, v] of [[R0 + 0.6, 2.0], [R0 + 0.6, 13.0], [R1 - 0.6, 2.0], [R1 - 0.6, 13.0]]) B(u - 0.12, u + 0.12, YT - 0.06, YT, v - 0.12, v + 0.12, 'glass', '#f4f0e0'); // faretti nell'intradosso
  // scala esterna in acciaio blu lungo il fianco est: pianerottolo davanti alla porta, rampa verso nord fino a terra
  const SU0 = UL + 0.05, SU1 = UL + 1.25, VT = 8.05, N = 18, run = 0.33;
  B(SU0, SU1, YF - 0.08, YF, 6.55, VT, 'metal', '#4a4e52');
  for (let k = 1; k <= N; k++) { const y = YF - k * (YF / N), v = VT + (k - 0.5) * run; B(SU0 + 0.05, SU1 - 0.05, y - 0.04, y, v - run / 2, v + run / 2, 'metal', '#4a4e52'); }
  for (let k = 0; k < 5; k++) { const v0 = VT + (N - 5 + k) * run, h = (5 - k) * (YF / N); B(SU0 + 0.05, SU1 - 0.05, 0, h - 0.05, v0, v0 + run, 'plaster', '#e8e6e0'); } // zoccolo bianco sotto il piede della rampa
  I(kit);
  const vEnd = VT + N * run;
  for (const u of [SU0, SU1]) { tube(kit, W(u, YF - 0.12, VT), W(u, 0.05, vEnd), 0.06, BL); for (const dy of [1.0, 0.68, 0.36]) tube(kit, W(u, YF - 0.12 + dy, VT), W(u, 0.05 + dy, vEnd), dy === 1.0 ? 0.03 : 0.018, BL);
    for (let v = VT; v <= vEnd + 0.01; v += (vEnd - VT) / 5) { const y = YF - 0.12 - (v - VT) / (vEnd - VT) * (YF - 0.17); tube(kit, W(u, y, v), W(u, y + 1.0, v), 0.025, BL); } }
  for (const dy of [1.0, 0.68, 0.36]) { tube(kit, W(SU1, YF + dy, 6.55), W(SU1, YF + dy, VT), 0.02, BL); tube(kit, W(SU0, YF + dy, 6.55), W(SU1, YF + dy, 6.55), 0.02, BL); }
  for (const [u, v] of [[SU1, 6.55], [SU0, 6.55]]) tube(kit, W(u, YF, v), W(u, YF + 1.04, v), 0.025, BL);
  done(bd, YH, YH);
}
// ================================================================ 6. casa nel parco (367675623): invisibile da ogni strada, chiusa dai carpini; due piani,
// tetto a padiglione, intonaco avorio, scuri marroni, avancorpo a nord. Ingresso dal cancello su via Venticinque Aprile.
function parco(kit, bd) {
  const IV = '#e6dcc2';
  extrude(kit, bd.poly, -0.1, 6.3, 'plaster', IV);
  const r = roof(kit, bd.poly, 6.3, { eave: 0.7, pitch: 0.4, col: '#9a5a40', fascia: '#e8e2d2', gutter: '#7a6a5a', wall: IV });
  for (const e of framesOf(bd.poly)) { kit.base = e.M; kit.box('matte', '#b8b0a0', -0.02, e.L + 0.02, -0.1, 0.5, 0, 0.04); kit.box('matte', '#efe8d8', -0.02, e.L + 0.02, 3.05, 3.2, 0, 0.05);
    const mid = FR.uv((e.A[0] + e.B[0]) / 2, (e.A[1] + e.B[1]) / 2), east = mid[0] > -42.5;
    if (e.L < 2.5) { I(kit); continue; }
    const n = Math.max(1, Math.round(e.L / 2.8));
    for (let k = 0; k < n; k++) { const x = e.L * (k + 0.5) / n, dr = east && k === Math.floor(n / 2);
      if (dr) { sdoor(kit, x, 0.05, 1.1, 2.3, '#5a3a24', { panels: true }); kit.box('matte', '#efe8d8', x - 0.95, x + 0.95, 2.45, 2.6, 0, 0.5); }
      else wn_(kit, x, 0.95, 1.0, 1.35, { frame: '#efe8d8', glass: '#2a2e30', shut: { type: 'wood', col: '#5a3a24', closed: (k + n) % 3 === 0 }, mull: 1 });
      wn_(kit, x, 4.0, 1.0, 1.3, { frame: '#efe8d8', glass: '#2a2e30', shut: { type: 'wood', col: '#5a3a24', closed: k % 2 === 1 }, mull: 1 }); }
    I(kit); }
  { const c = bd.poly.reduce((a, p) => [a[0] + p[0] / bd.poly.length, a[1] + p[1] / bd.poly.length], [0, 0]); chimney(kit, c[0] - 1.5, c[1] + 0.6, 5.8, r.top + 0.8, { col: IV, style: 'cotto', cap: '#9a5a40', w: 0.55, d: 0.5 }); antenna(kit, c[0] + 1.2, c[1] - 0.5, r.top - 0.3); }
  done(bd, r.top + 0.8, 6.3);
}
export const VQ_CUSTOM = {
  [VQ_IDS.VQ_VILLA]: villa, [VQ_IDS.VQ_ALA]: ala, [VQ_IDS.VQ_GIALLA]: gialla, [VQ_IDS.VQ_TERR]: terrazzino, [VQ_IDS.VQ_PENS]: pensilina, [VQ_IDS.VQ_RIST]: ristorante, [VQ_IDS.VQ_CAS4]: casa4,
  [VQ_IDS.VQ_LEGN]: (kit, bd) => shed(kit, bd, { h: 2.6, wall: '#d8ccb0', pitch: 0.25, doors: 1 }),
  [VQ_IDS.VQ_CASOT]: (kit, bd) => shed(kit, bd, { h: 2.6, wall: '#d8b888', gable: true, doors: 1, roof: '#a8543e' }),
  [VQ_IDS.VQ_GAR]: (kit, bd) => shed(kit, bd, { h: 2.7, wall: '#e8e4da', flat: true, doors: 2 }),
  [VQ_IDS.VQ_PAD]: padiglione, [VQ_IDS.VQ_PARCO]: parco,
};

// ================================================================ lotto: piazzale, recinzioni, cancello, insegne, alberi, mezzi
// semirimorchio, cassone ribaltabile, furgone (scatole): c = centro, a = direzione del muso (angolo dati)
function truck(kit, col, x, y, a, o = {}) {
  const M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); kit.base = M; // x locale = muso (a: angolo dati del muso)
  const L = o.L ?? 16.5, cab = o.cab ?? '#f2f2f0', box = o.box ?? '#e8e8e6';
  const wheel = (wx, wz, r = 0.5) => { const g = new THREE.CylinderGeometry(r, r, 0.34, 14); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#1e1e1e', wx, r, wz); };
  if (o.kind === 'semi') {
    kit.box('matte', cab, L / 2 - 2.3, L / 2, 0.9, 3.75, -1.25, 1.25); kit.box('glass', '#2a3440', L / 2 - 0.02, L / 2 + 0.01, 2.2, 3.2, -1.1, 1.1); kit.box('dark', '#2a2a2a', L / 2 - 0.05, L / 2 + 0.06, 0.5, 1.1, -1.25, 1.25);
    kit.box('dark', '#2a2a2a', L / 2 - 6.0, L / 2 - 2.3, 0.9, 1.25, -1.1, 1.1);
    kit.box('matte', box, -L / 2, L / 2 - 2.6, 1.25, 4.0, -1.27, 1.27); kit.box('matte', shade(box, 0.85), -L / 2, L / 2 - 2.6, 1.2, 1.3, -1.28, 1.28);
    for (const wx of [L / 2 - 1.3, L / 2 - 4.2, L / 2 - 5.5, -L / 2 + 1.5, -L / 2 + 2.9, -L / 2 + 4.3]) for (const s of [-1, 1]) wheel(wx, s * 1.05);
  } else if (o.kind === 'tipper') { // cassone con le sponde basse in alluminio
    kit.box('matte', cab, L / 2 - 1.7, L / 2, 0.55, 2.45, -0.98, 0.98); kit.box('glass', '#2a3440', L / 2 - 0.02, L / 2 + 0.01, 1.55, 2.25, -0.85, 0.85); kit.box('matte', '#c8c8c4', L / 2 - 1.75, L / 2 - 1.7, 0.55, 2.5, -0.98, 0.98);
    kit.box('metal', '#c8ccce', -L / 2, L / 2 - 1.8, 0.85, 0.95, -1.0, 1.0); for (const s of [-1, 1]) kit.box('metal', '#d8dcde', -L / 2, L / 2 - 1.8, 0.95, 1.35, s * 1.0 - 0.03, s * 1.0 + 0.03); kit.box('metal', '#d8dcde', -L / 2, -L / 2 + 0.05, 0.95, 1.35, -1.0, 1.0);
    kit.box('metal', '#9aa0a4', L / 2 - 1.85, L / 2 - 1.75, 0.95, 2.2, -0.95, 0.95); for (let z = -0.85; z < 0.9; z += 0.15) kit.box('metal', '#9aa0a4', L / 2 - 1.84, L / 2 - 1.76, 1.4, 2.2, z - 0.01, z + 0.01);
    kit.box('dark', '#2a2a2a', -L / 2 + 0.3, L / 2 - 0.3, 0.35, 0.85, -0.8, 0.8); for (const wx of [L / 2 - 0.95, -L / 2 + 1.0]) for (const s of [-1, 1]) wheel(wx, s * 0.82, 0.36);
  }
  I(kit); col.addPolygon(boxPolyRot(x, -y, o.kind === 'semi' ? 1.3 : 1.0, L / 2, a + Math.PI / 2), o.kind === 'semi' ? 4.0 : 2.4);
}
export function veloQLot(o) {
  const { kit, col, ctx } = o;
  const tree = (sp, x, y, H, w, c, light = 0.6) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: 0 }); col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: 0 });
  const trR = (sp, u, v, H, w, c, l) => { const [x, y] = FR.p(u, v); tree(sp, x, y, H, w, c, l); }, buR = (u, v, h, w, c, l) => { const [x, y] = FR.p(u, v); bush(x, y, h, w, c, l); };
  const trV = (sp, u, v, H, w, c, l) => { const [x, y] = FV.p(u, v); tree(sp, x, y, H, w, c, l); }, buV = (u, v, h, w, c, l) => { const [x, y] = FV.p(u, v); bush(x, y, h, w, c, l); };
  const car = (x, y, a, c, type, scale) => { const m = makeCarModel(c, type); m.position.set(x, 0.06, -y); m.rotation.y = a; if (scale) m.scale.set(...scale); addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, scale ? 1.1 : 0.95, scale ? 2.8 : 2.1, a), scale ? 2.2 : 1.4); };
  const carF = (F, u, v, aLocal, c, type, scale) => { const [x, y] = F.p(u, v); car(x, y, F.ang + aLocal, c, type, scale); }; // aLocal 0: il muso verso -v della terna
  const VAN = [1.08, 1.25, 1.35];
  const lamp = (x, y, H, a) => { // lampione stradale col braccio curvo verso la direzione dati a
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); const g = new THREE.CylinderGeometry(0.07, 0.12, H, 8); geo(kit, 'metal', g, '#8a9096', 0, H / 2, 0);
    let prev = [0, H, 0]; for (let k = 1; k <= 6; k++) { const f = k / 6, p = [Math.sin(f * Math.PI / 2) * 1.4, H + Math.sin(f * Math.PI) * 0.35 - f * 0.15, 0]; tube(kit, prev, p, 0.045, '#8a9096'); prev = p; }
    kit.box('metal', '#6a6e72', 1.2, 1.85, H - 0.3, H - 0.12, -0.18, 0.18); kit.box('glass', '#f4f0e0', 1.25, 1.8, H - 0.32, H - 0.3, -0.14, 0.14); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3); };
  const upole = (x, y, H = 9) => { I(kit); const g = new THREE.CylinderGeometry(0.1, 0.17, H, 8); geo(kit, 'matte', g, '#a8a49c', x, H / 2, -y); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 4); };

  // ---------------------------------------------------------------- piazzale del ristorante (asfalto chiaro dalla strada alla casa)
  const PZ = [[-52.9, vE(-52.9) - 0.3], [-60, vE(-60) - 0.3], [-70, vE(-70) - 0.3], [-85.2, vE(-85.2) - 0.3], [-95, vE(-95) - 0.3], [-104, vE(-104) - 0.3], [-118, vE(-118) - 2.5],
    [-118, -33.0], [-106, -44.0], [-94, -48.5], [-79.5, -48.5], [-75.6, -39.6], [-73.4, -26.5], [-56.0, -29.0], [-52.4, -29.6], [-51.3, -26.6]];
  surface(o, rp(PZ), 'asphalt', 0.06); // asfalto come la strada
  // aiuola fra il piazzale e la casa gialla: cordolo, terra, sommaco, crespini rossi, bossi tondi
  { const B = [[-48.6, vE(-48.6) - 0.8], [-52.8, vE(-52.8) - 0.6], [-51.2, -26.5], [-48.6, -24.5]]; surface(o, rp(B), 'soil', 0.07);
    for (let i = 0; i < 3; i++) { const { M, L } = segM(FR.p(...B[i]), FR.p(...B[i + 1])); kit.base = M; kit.box('matte', '#c8c4ba', 0, L, 0, 0.16, -0.06, 0.06); I(kit); }
    buR(-50.6, -11.0, 3.6, 0.6, '#a07058', 0.5); buR(-50.4, -12.4, 2.8, 0.5, '#8a6048', 0.5); buR(-50.3, -18.0, 2.4, 0.5, '#8a3a3a', 0.45); // sommaco cespuglioso, fogliame bruno-rossiccio, senza fusto
    for (const [u, v, h, c] of [[-50.9, -8.6, 0.9, '#8a2a36'], [-49.9, -15.2, 1.0, '#8a2a36'], [-50.0, -20.4, 0.8, '#7a2a3a'], [-50.2, -23.2, 1.2, '#4e7a32'], [-51.6, -13.4, 0.9, '#5a8a3a'], [-49.6, -10.2, 0.7, '#4e7a32']]) buR(u, v, h, 0.8, c, 0.5); }
  // recinzione della casa gialla verso il piazzale: muretto bianco col contatore, poi sbarre nere su cordolo
  { const A = FR.p(-48.3, vE(-48.3) - 0.9), B = FR.p(-48.3, -9.4), C = FR.p(-48.3, -24.2); const { M, L } = segM(A, B); kit.base = M; kit.box('plaster', '#e8e6e0', 0, L, 0, 1.1, -0.1, 0.1); kit.box('matte', '#d8d6d0', -0.05, L + 0.05, 1.1, 1.16, -0.14, 0.14);
    kit.box('matte', '#e8c43a', L * 0.4, L * 0.4 + 0.4, 0.45, 0.95, 0.1, 0.28); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, Math.atan2(B[1] - A[1], B[0] - A[0])), 1.1);
    { const { M: M2, L: L2, a: a2 } = segM(B, C); kit.base = M2; kit.box('plaster', '#e8e6e0', 0, L2, 0, 0.45, -0.1, 0.1); // nelle foto: muretto bianco basso con la rete bianca a maglia quadra, come sul fronte
      for (let x = 0; x <= L2 + 0.01; x += 0.2) kit.box('metal', '#eeeeea', x - 0.008, x + 0.008, 0.45, 1.5, -0.008, 0.008);
      for (let y = 0.47; y <= 1.51; y += 0.2) kit.box('metal', '#eeeeea', 0, L2, y - 0.008, y + 0.008, -0.008, 0.008);
      for (let x = 0; x <= L2 + 0.01; x += 2.5) kit.box('metal', '#eeeeea', x - 0.03, x + 0.03, 0, 1.54, -0.03, 0.03);
      I(kit); col.addPolygon(boxPolyRot((B[0] + C[0]) / 2, -(B[1] + C[1]) / 2, L2 / 2, 0.12, a2), 1.5); } }
  // cartello su palo: tabella bianca (ristorante e albergo, cuoco col vassoio) verso la strada, targa nera del caffè verso il piazzale
  { const [x, y] = FR.p(-62.9, -7.4), M = new THREE.Matrix4().makeRotationY(FR.ang + Math.PI / 2).setPosition(x, 0, -y); kit.base = M; // x locale verso la via, z verso nord-est
    const g = new THREE.CylinderGeometry(0.08, 0.1, 7.3, 10); geo(kit, 'metal', g, '#9aa0a4', 0, 3.65, 0); kit.box('metal', '#8a9094', -0.14, 0.14, 0, 0.3, -0.14, 0.14);
    kit.box('matte', '#f6f4ee', 0.12, 2.42, 5.0, 6.75, -0.06, 0.06); for (const [a, b, c, d] of [[0.08, 2.46, 4.96, 5.02], [0.08, 2.46, 6.73, 6.79], [0.08, 0.14, 4.96, 6.79], [2.4, 2.46, 4.96, 6.79]]) kit.box('metal', '#c8ccce', a, b, c, d, -0.07, 0.07);
    for (const y0 of [5.3, 6.4]) kit.box('metal', '#8a9094', 0, 0.14, y0, y0 + 0.05, -0.03, 0.03);
    for (const s of [1, -1]) { const z = s * 0.065, zo = z + s * 0.006, X = (v) => (s > 0 ? v : 2.54 - v); // cuoco stilizzato col vassoio, a sinistra su tutte e due le facce
      const blk = (a, b, y0, y1) => kit.box('dark', '#1a1a1a', Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, z - 0.004, z + 0.004), wht = (a, b, y0, y1) => kit.box('matte', '#fbfaf6', Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, zo - 0.002, zo + 0.002);
      blk(0.42, 0.82, 5.18, 5.82); wht(0.47, 0.77, 5.24, 5.76); blk(0.46, 0.55, 5.05, 5.2); blk(0.69, 0.78, 5.05, 5.2);
      const hd = new THREE.CylinderGeometry(0.11, 0.11, 0.012, 16); hd.rotateX(Math.PI / 2); geo(kit, 'dark', hd, '#1a1a1a', X(0.62), 5.96, z);
      blk(0.52, 0.72, 6.07, 6.3); wht(0.55, 0.69, 6.1, 6.27); blk(0.78, 1.02, 5.62, 5.67); blk(0.9, 1.14, 5.74, 5.78); }
    kit.box('dark', '#18181a', -1.45, -0.12, 5.72, 6.32, -0.04, 0.04); kit.box('metal', '#8a9094', -0.14, 0, 5.85, 5.9, -0.03, 0.03); kit.box('metal', '#8a9094', -0.14, 0, 6.15, 6.2, -0.03, 0.03);
    I(kit);
    if (ctx?.sign) { const back = M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), ink = '#3a2a5a', f = 'italic bold 64px Georgia';
      for (const [F, s] of [[M, 1], [back, -1]]) { const X = (v) => (s > 0 ? v : v - 2.54), z = 0.068;
        ctx.sign({ M: F }, X(1.27), 6.48, z, 2.1, 0.36, 'RISTORANTE', { fg: ink, font: f });
        ctx.sign({ M: F }, X(1.72), 6.08, z, 1.3, 0.26, 'cucina tipica', { fg: ink, font: 'italic 60px Georgia' });
        ctx.sign({ M: F }, X(1.72), 5.72, z, 1.3, 0.3, 'ALBERGO', { fg: ink, font: f });
        ctx.sign({ M: F }, X(1.72), 5.47, z, 0.6, 0.18, '★ ★', { fg: '#a88a3a', font: 'bold 72px Arial' });
        ctx.sign({ M: F }, X(1.72), 5.2, z, 1.3, 0.26, 'camere', { fg: ink, font: f });
        ctx.sign({ M: F }, s * -0.79, 6.02, 0.045, 1.2, 0.5, 'CAFFÈ', { bg: '#18181a', fg: '#f2f2f2', font: 'bold 72px Georgia' }); } }
    col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3); }
  // archetti bianchi e rossi attorno al palo del cartello (foto z04, c3)
  for (const u of [-61.5, -62.9, -64.3, -65.7]) { const [x, y] = FR.p(u, -7.4); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y);
    for (const s of [-0.38, 0.38]) for (let k = 0; k < 4; k++) kit.box('metal', k % 2 ? '#f2f2f0' : '#c82a24', s - 0.025, s + 0.025, k * 0.24, k * 0.24 + 0.24, -0.025, 0.025);
    for (const s of [-0.38, 0.38]) kit.box('metal', '#a8acae', s - 0.03, s + 0.03, 0.0, 0.03, -0.25, 0.25);
    for (let k = 0; k < 4; k++) { const a = -0.38 + k * 0.19; kit.box('metal', k % 2 ? '#f2f2f0' : '#c82a24', a, a + 0.19, 0.94, 0.99, -0.025, 0.025); }
    kit.box('metal', '#c8ccce', -0.38, 0.38, 0.45, 0.47, -0.012, 0.012);
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.08, FR.ang), 1.0); }
  // lampioni: davanti alla casa gialla, nel giardino, in fondo al piazzale
  for (const [u, v, H] of [[-31.5, vE(-31.5) - 0.6, 8.5], [-98.0, vE(-98.0) - 0.5, 8.5]]) { const [x, y] = FR.p(u, v); lamp(x, y, H, FR.ang + Math.PI / 2); }
  // delineatori sul ciglio erboso a ovest del piazzale (foto z06): paletto bianco, fascia nera, catarifrangente rosso verso chi arriva da ovest
  for (const u of [-106.0, -112.0, -118.0]) { const [x, y] = FR.p(u, vE(u) - 0.7); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y);
    kit.box('matte', '#f2f2ee', -0.05, 0.05, 0, 1.05, -0.06, 0.06); kit.box('dark', '#1a1a1a', -0.051, 0.051, 0.78, 0.98, -0.061, 0.061);
    kit.box('glass', '#d82020', -0.053, -0.051, 0.82, 0.94, -0.025, 0.025); kit.box('glass', '#f0f0f0', 0.051, 0.053, 0.84, 0.92, -0.02, 0.02); I(kit); }
  // ---------------------------------------------------------------- casa gialla: recinzione bianca a maglia quadra su cordolo, siepe di lauro, cipresso
  surface(o, rp([[-48.3, vE(-48.3) - 0.2], [-26.3, vE(-26.3) - 0.2], [-26.3, vE(-26.3) - 1.2], [-48.3, vE(-48.3) - 1.2]]), 'gravel', 0.065); // banchina in ghiaia
  { const A = FR.p(-44.0, vE(-44.0) - 1.25), B = FR.p(-26.3, vE(-26.3) - 1.25), { M, L, a } = segM(A, B); kit.base = M;
    kit.box('matte', '#c4c0b6', 0, L, 0, 0.32, -0.11, 0.11); const y0 = 0.32, H = 1.15;
    for (let x = 0.0; x <= L + 0.01; x += 0.2) kit.box('metal', '#f2f2ee', x - 0.008, x + 0.008, y0, y0 + H, -0.008, 0.008);
    for (let y = y0 + 0.02; y <= y0 + H + 0.01; y += 0.2) kit.box('metal', '#f2f2ee', 0, L, y - 0.008, y + 0.008, -0.008, 0.008);
    for (let x = 0; x <= L + 0.01; x += 2.5) kit.box('metal', '#f2f2ee', x - 0.03, x + 0.03, 0, y0 + H + 0.04, -0.03, 0.03);
    I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.5);
    hedgeLine(kit, col, FR.p(-27.2, vE(-27.2) - 1.45), FR.p(-40.6, vE(-40.6) - 1.45), 2.0, 0.95, 'laurel', 0.05); }
  { const W = (u0, u1, h) => { const A = FR.p(u0, vE(u0) - 1.25), B = FR.p(u1, vE(u1) - 1.25), { M, L, a } = segM(A, B); kit.base = M; kit.box('plaster', '#eeece6', 0, L, 0, h, -0.11, 0.11); kit.box('matte', '#d8d6d0', -0.04, L + 0.04, h, h + 0.06, -0.15, 0.15); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.13, a), h); };
    W(-48.3, -46.8, 1.1); W(-44.2, -44.0, 1.3);
    for (const u of [-46.8, -44.2]) { const [x, y] = FR.p(u, vE(u) - 1.25); pier(kit, col, x, y, FR.ang, { w: 0.32, h: 1.35, col: '#eeece6' }); }
    gate(kit, col, FR.p(-46.6, vE(-46.6) - 1.25), FR.p(-44.4, vE(-44.4) - 1.25), 'mesh', { h: 1.2, col: '#f2f2ee' });
    const [x, y] = FR.p(-47.3, vE(-47.3) - 0.6); kit.base = new THREE.Matrix4().makeRotationY(FR.ang - Math.PI / 2).setPosition(x, 0, -y); // cartello marrone dei pedoni
    kit.box('metal', '#9aa0a4', -0.03, 0.03, 0, 2.4, -0.03, 0.03); kit.box('matte', '#b8662a', -0.3, 0.3, 1.8, 2.4, 0.03, 0.05); kit.box('matte', '#f4f2ec', -0.27, 0.27, 1.83, 2.37, 0.05, 0.052); kit.box('matte', '#b8662a', -0.24, 0.24, 1.86, 2.34, 0.052, 0.054);
    for (const [cx, hh] of [[-0.08, 0.3], [0.09, 0.24]]) { kit.box('dark', '#1a1a1a', cx - 0.04, cx + 0.04, 1.95, 1.95 + hh, 0.054, 0.056); const g = new THREE.CylinderGeometry(0.045, 0.045, 0.004, 10); g.rotateX(Math.PI / 2); geo(kit, 'dark', g, '#1a1a1a', cx, 2.0 + hh, 0.056); }
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 2.4); }
  trR('pine', -41.6, vE(-41.6) - 1.6, 14.5, 0.7, '#2e4a26', 0.45);
  for (const [u, v] of [[-37.6, vE(-37.6) - 2.0], [-33.2, vE(-33.2) - 2.0]]) buR(u, v, 2.3, 1.3, '#5a8a3a', 0.55);
  surface(o, rp([[-47.6, -20.6], [-41.2, -20.6], [-41.2, -8.1], [-47.6, -8.1]]), 'pavers', 0.065); // cortiletto e pensilina
  // ---------------------------------------------------------------- villa (foto z00, z01, z10, v1): cancello verso via Velo centrato sulla facciata, 14 m dentro, ghiaia
  // dal ciglio; siepe di lauro verso ovest; rete verde lungo la stradina; siepe e cancelletto grigio sul ciglio accanto al terrazzino
  { const GV = -14.0, stone = (u, h) => { const [x, y] = FR.p(u, GV); pier(kit, col, x, y, FR.ang, { w: 0.55, h, col: '#b4aa94', mat: 'matte', cap: '#d8d2c4' });
      kit.base = at(FR, u, GV); for (let k = 0; k < 18; k++) { const yy = 0.15 + (k % 6) * 0.28, sd = (k / 6 | 0), xx = -0.2 + ((k * 7) % 5) * 0.08; kit.box('matte', ['#a89c84', '#c2b8a2', '#9a907c'][k % 3], xx, xx + 0.16, yy, yy + 0.18, sd === 0 ? 0.276 : sd === 1 ? -0.296 : -0.1, sd === 0 ? 0.286 : sd === 1 ? -0.276 : 0.1); } I(kit); };
    stone(-4.5, 1.9); stone(-10.2, 1.9);
    gate(kit, col, FR.p(-9.9, GV), FR.p(-4.8, GV), 'spear', { h: 1.55, col: '#1c1c1c', leaves: 2 });
    { kit.base = FR.M; let prev = null; for (let k = 0; k <= 12; k++) { const u = -9.9 + 5.1 * k / 12, h = 1.6 + Math.sin(Math.PI * ((k % 6) / 6)) * 0.35, p = [u, h, -GV]; if (prev) tube(kit, prev, p, 0.02, '#1c1c1c'); prev = p; } I(kit); } // archi sopra le ante
    kit.base = at(FR, -4.5, GV); kit.box('metal', '#2a2a2a', -0.18, 0.18, 1.0, 1.32, -0.4, -0.28); kit.box('metal', '#b8bcc0', -0.12, 0.12, 1.26, 1.28, -0.41, -0.4); // cassetta delle lettere verso la via
    { const g = new THREE.CylinderGeometry(0.08, 0.09, 0.18, 12); geo(kit, 'glass', g, '#ff9a1a', 0, 2.05, 0); } I(kit); // lampeggiante del cancello automatico
    hedgeLine(kit, col, FR.p(-10.5, GV), FR.p(-17.8, GV), 1.9, 1.1, 'laurel', 0.05);
    fence(kit, col, [FR.p(-17.8, GV + 0.1), FR.p(-10.5, GV + 0.1)], 'chain', { h: 1.2, col: '#3a5a3a', kerb: { h: 0.2, col: '#c4c0b6', w: 0.18 } });
    // dal pilastro est la rete verde su cordolo piega verso la stradina e la segue, col cancelletto bianco
    const RN = [[-4.2, GV - 0.3], [0.3, -17.6], [2.3, -24.0], [4.3, -31.0], [6.2, -40.0]];
    fence(kit, col, rp(RN.slice(0, 3)), 'chain', { h: 1.4, col: '#2e4a2e', kerb: { h: 0.22, col: '#c4c0b6', w: 0.18 } });
    fence(kit, col, rp([[2.75, -25.6], ...RN.slice(3)]), 'chain', { h: 1.4, col: '#2e4a2e', kerb: { h: 0.22, col: '#c4c0b6', w: 0.18 } });
    for (const [u, v] of [[2.3, -24.0], [2.75, -25.6]]) { const [x, y] = FR.p(u, v); pier(kit, col, x, y, FR.ang, { w: 0.22, h: 1.45, col: '#f2f2ee' }); }
    gate(kit, col, FR.p(2.35, -24.2), FR.p(2.7, -25.4), 'mesh', { h: 1.3, col: '#f2f2ee' });
    surface(o, rp([[-10.0, vE(-10.0) - 0.2], [-4.7, vE(-4.7) - 0.2], [-4.7, GV + 0.3], [-10.0, GV + 0.3]]), 'gravel', 0.06);       // passo carraio in ghiaia
    surface(o, rp([[-11.0, GV - 0.3], [-3.8, GV - 0.3], [-3.4, -21.8], [-12.4, -23.0]]), 'whiteGravel', 0.06);               // cortile fino al portico
    // fioriere bianche a gradoni coi fiori rosa dietro il cancello, fotinia dietro il pilastro est
    for (let k = 0; k < 4; k++) { kit.base = at(FR, -9.4 + k * 0.6, GV - 1.2 - k * 0.1); kit.box('matte', '#f2f2ee', -0.28, 0.28, 0, 0.35 + k * 0.12, -0.25, 0.25); hedgeBox(kit, -0.26, 0.26, 0.33 + k * 0.12, 0.62 + k * 0.12, -0.22, 0.22, 'photinia', { ends: [true, true] }); I(kit); }
    buR(-3.6, GV - 1.2, 2.4, 1.2, '#8a3a2a', 0.5);
    // siepe e cancelletto in rete grigia sul ciglio fra il terrazzino della casa gialla e il passo carraio
    hedgeLine(kit, col, FR.p(-10.6, vE(-10.6) - 1.0), FR.p(-12.9, vE(-12.9) - 1.0), 1.8, 1.0, 'laurel', 0.05);
    gate(kit, col, FR.p(-15.2, vE(-15.2) - 1.0), FR.p(-13.1, vE(-13.1) - 1.0), 'mesh', { h: 1.25, col: '#8a9094' }); for (const u of [-15.3, -13.0]) { const [x, y] = FR.p(u, vE(u) - 1.0); pier(kit, col, x, y, FR.ang, { w: 0.12, h: 1.35, col: '#8a9094', mat: 'metal' }); }
    // cartello di strada senza uscita e palo della linea accanto al pilastro est
    { const [x, y] = FR.p(-2.4, -14.6); kit.base = new THREE.Matrix4().makeRotationY(FR.ang + Math.atan2(16.3, -4.16) + Math.PI / 2).setPosition(x, 0, -y);
      kit.box('metal', '#9aa0a4', -0.03, 0.03, 0, 2.6, -0.03, 0.03); kit.box('matte', '#1d5bb5', -0.3, 0.3, 1.95, 2.55, 0.03, 0.05); kit.box('matte', '#f4f4f0', -0.26, 0.26, 1.99, 2.51, 0.05, 0.052);
      kit.box('matte', '#1d5bb5', -0.23, 0.23, 2.02, 2.48, 0.052, 0.054); kit.box('matte', '#f4f4f0', -0.06, 0.06, 2.06, 2.32, 0.054, 0.056); kit.box('matte', '#c8201e', -0.17, 0.17, 2.32, 2.43, 0.054, 0.056);
      kit.box('metal', '#8a9094', -0.3, 0.3, 1.95, 2.55, -0.01, 0.03); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 2.6); }
    { const [x, y] = FR.p(-3.3, -13.9); upole(x, y, 9.5); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y); kit.box('matte', '#e8c43a', -0.12, 0.12, 2.3, 2.6, 0.17, 0.19); kit.box('metal', '#6a6a66', -0.6, 0.6, 9.1, 9.2, -0.05, 0.05); I(kit); } }
  for (const [u, v] of [[-8.7, 2.6], [-4.35, 2.6], [0.1, 2.6]]) { const [x, y] = FV.p(u, v); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 3); } // colonne del portico
  // alberi e arbusti della villa: magnolia e latifoglia alta dietro la siepe, palma e tasso lungo la rete, cipressi a ovest
  trR('broad', -18.7, -16.4, 10.5, 1.15, '#2c4a24', 0.42); trR('broad', -13.2, -16.6, 15.0, 1.1, '#7aa848', 0.62);
  trR('palm', 0.6, -23.8, 7.2, 0.9, '#4a6a2a', 0.5); trR('pine', 1.0, -21.6, 6.5, 1.5, '#2e4a2a', 0.4);
  trV('pine', -10.2, 2.0, 12.5, 0.75, '#2e4a26', 0.42); trV('pine', -10.8, -4.0, 13.5, 0.75, '#2e4a26', 0.42);
  buV(-5.0, 3.3, 1.0, 1.0, '#5a8a3a'); buV(-7.8, 3.4, 1.2, 1.0, '#4e7a32');
  for (const [u, v] of [[-0.4, -17.8], [1.2, -27.5], [2.6, -32.0], [3.6, -36.5]]) buR(u, v, 1.2, 0.9, '#4e7a32', 0.5);
  // ---------------------------------------------------------------- ristorante: auto in fila davanti alla casa (foto z05), cassone davanti al pergolato, camion in fondo
  { const W = ['#f2f2f0', '#e8e8e6', '#f4f4f2'];
    carF(F3, 21.6, 3.4, 0, W[0], 'minivan', VAN); carF(F3, 19.0, 3.0, 0, '#b8232a', 'compact'); carF(F3, 16.6, 3.3, 0, W[1], 'minivan', VAN); carF(F3, 13.8, 3.0, 0, '#f2f2f0', 'suv');
    carF(F3, 11.0, 3.0, 0, '#e6e6e4', 'hatchback'); carF(F3, 8.3, 3.0, 0, '#f4f4f2', 'suv'); carF(F3, 5.0, 5.8, 0, W[2], 'minivan', VAN); carF(F3, -6.7, 9.4, 0, '#c22a2a', 'suv');
    { const [x, y] = F3.p(-1.5, 7.9); truck(kit, col, x, y, F3.ang - Math.PI / 2, { kind: 'tipper', L: 5.4 }); } // muso verso il pergolato
    { const [x, y] = FR.p(-60.8, -10.6); car(x, y, FR.ang - Math.PI / 2, '#6a6e74', 'wagon'); }
    { const [x, y] = FR.p(-95.0, -14.0); car(x, y, FR.ang + Math.PI, '#e8e8e6', 'minivan', VAN); }
    { const [x, y] = FR.p(-88.0, -44.0); car(x, y, FR.ang + 2.0, '#2b3a6a', 'hatchback'); }
    { const [x, y] = FR.p(-108.0, -36.5); truck(kit, col, x, y, FR.ang + Math.PI, { kind: 'semi', L: 16.0, cab: '#1e2a3a', box: '#f2f2f2' }); }
    { const [x, y] = FR.p(-99.0, -24.0); truck(kit, col, x, y, FR.ang + Math.PI / 2, { kind: 'semi', L: 15.5, cab: '#f2f2f0', box: '#e8eaec' }); } }
  // isola verde a ovest della casa: prato col cordolo, palme, cedri; dentro il pergolato di glicine accanto al portico
  { const ISL = [[-0.3, -13.0], [-0.3, 3.6], [-4.5, 4.6], [-8.5, 6.8], [-13.5, 6.8], [-17.0, 1.0], [-17.0, -10.0], [-12.0, -15.0]];
    surface(o, ISL.map(([u, v]) => F3.p(u, v)), 'grass', 0.075);
    for (let i = 1; i < ISL.length; i++) { const { M, L } = segM(F3.p(...ISL[i - 1]), F3.p(...ISL[i])); kit.base = M; kit.box('matte', '#c8c4ba', 0, L, 0, 0.15, -0.07, 0.07); I(kit); }
    for (const [u, v, H] of [[-4.0, 4.0, 7.2], [-7.4, 5.0, 8.0], [-9.6, 3.0, 9.0], [-12.0, 5.6, 7.5], [-13.6, 1.0, 8.4], [-10.2, -2.2, 7.0], [-12.4, -5.4, 8.8], [-8.4, -9.0, 7.6], [-3.4, -9.6, 6.8]]) { const [x, y] = F3.p(u, v); tree('palm', x, y, H, 0.95, '#4a6a2a', 0.5); }
    for (const [u, v, H] of [[-14.6, -9.0, 19], [-6.0, -13.0, 18], [-15.6, -2.4, 17]]) { const [x, y] = F3.p(u, v); tree('deodar', x, y, H, 1.15, '#3e5a3a', 0.45); }
    for (const [u, v, h] of [[-1.2, 2.6, 1.3], [-6.0, 4.4, 1.0], [-11.0, 6.0, 0.9], [-15.8, 4.0, 1.4]]) { const [x, y] = F3.p(u, v); bush(x, y, h, 1.0, '#4e7a32', 0.55); }
    { const [x, y] = F3.p(-7.9, 6.3); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.DodecahedronGeometry(0.55, 0); g.scale(1.3, 0.7, 1); geo(kit, 'matte', g, '#a8a49a', 0, 0.3, 0); I(kit); } } // masso nell'aiuola
  { const U = [-6.8, -3.5, -0.4], V = [2.8, -1.6, -5.8], H = 3.0; kit.base = F3.M;
    for (const u of U) for (const v of V) kit.box('matte', '#4a3a2c', u - 0.07, u + 0.07, 0, H, -v - 0.07, -v + 0.07);
    for (const v of V) kit.box('matte', '#4a3a2c', U[0] - 0.3, U[2] + 0.3, H - 0.18, H, -v - 0.06, -v + 0.06);
    for (let u = U[0] - 0.2; u < U[2] + 0.3; u += 0.6) kit.box('matte', '#5a4634', u - 0.04, u + 0.04, H, H + 0.08, -V[0] - 0.3, -V[2] + 0.3);
    hedgeBox(kit, U[0] - 0.3, U[2] + 0.3, H + 0.05, H + 0.55, -V[0] - 0.4, -V[2] + 0.4, 'laurel', { ends: [true, true] });
    let s = 5; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let k = 0; k < 140; k++) { const u = U[0] + r() * (U[2] - U[0]), v = V[2] + r() * (V[0] - V[2]), l = 0.25 + r() * 0.4; kit.box('matte', r() < 0.5 ? '#9a80d0' : '#b49ade', u - 0.08, u + 0.08, H - l, H, -v - 0.08, -v + 0.08); }
    for (let k = 0; k < 40; k++) { const u = U[0] + r() * (U[2] - U[0]), v = V[0] + 0.3; kit.box('matte', r() < 0.5 ? '#9a80d0' : '#b49ade', u - 0.08, u + 0.08, 1.4 + r() * 1.4, 3.0, -v - 0.08, -v + 0.08); } // grappoli che pendono sul davanti
    for (const [u, v] of [[-6.8, 2.8], [-0.4, 2.8], [-6.8, -5.8]]) for (let k = 0; k < 6; k++) { const a = k * 1.1; tube(kit, [u + Math.cos(a) * 0.12, k * 0.5, -v + Math.sin(a) * 0.12], [u + Math.cos(a + 1.1) * 0.12, (k + 1) * 0.5, -v + Math.sin(a + 1.1) * 0.12], 0.05, '#5a4a3a'); }
    // fioriera tonda in pietra col cespuglio davanti al portico, fioriera di mattoni, vasi
    { const g = new THREE.CylinderGeometry(1.0, 1.05, 0.42, 20); geo(kit, 'matte', g, '#a8a092', 3.9, 0.21, -1.6); hedgeBox(kit, 3.2, 4.6, 0.4, 1.7, -2.3, -0.9, 'box', { ends: [true, true] }); }
    kit.box('matte', '#9a5a42', 0.2, 2.2, 0, 0.45, -1.3, -0.7); hedgeBox(kit, 0.25, 2.15, 0.42, 0.9, -1.25, -0.75, 'box', { ends: [true, true] });
    I(kit);
    for (const [u, v] of [[-0.6, 0.4], [4.4, -0.3], [0.2, -1.9]]) { const [x, y] = F3.p(u, v); bush(x, y, 1.3, 0.7, '#5a7a3a', 0.5); kit.base = at(F3, u, v); kit.box('matte', '#8a5a40', -0.25, 0.25, 0, 0.45, -0.25, 0.25); I(kit); }
    const [cx, cy] = F3.p(-3.6, -1.5); col.addPolygon(boxPolyRot(cx, -cy, 3.6, 4.6, F3.ang), 3.0, null, [2.9, 3.6]);
    for (const u of U) for (const v of V) { const [x, y] = F3.p(u, v); col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 3.0); } }
  { const [x, y] = F3.p(3.9, 1.6); col.addPolygon(boxPolyRot(x, -y, 1.0, 1.0, 0), 0.45); }
  // alberi del giardino fra le case, dietro la casa e attorno alla casetta
  for (const [u, v, H] of [[-47.8, -33.0, 7.5], [-44.6, -31.6, 6.8]]) trR('palm', u, v, H, 0.9, '#4a6a2a', 0.5);
  for (const [u, v, H] of [[-96.0, -56.0, 18], [-110.0, -49.0, 19], [-123.0, -28.0, 17], [-100.0, -57.0, 16]]) trR('deodar', u, v, H, 1.1, '#3e5a3a', 0.45);
  for (const [u, v, H] of [[-118.0, -42.0, 14], [-125.0, -36.0, 15], [-86.0, -64.0, 14]]) trR('fir', u, v, H, 0.9, '#2e4a2a', 0.42);
  trR('fir', -46.0, -44.0, 14.0, 0.8, '#2e4a2a', 0.42);
  for (const [u, v, H] of [[-40.5, -42.0, 11], [-52.0, -46.0, 10], [-33.0, -40.0, 10], [-64.0, -57.5, 9], [-75.0, -56.0, 9], [-30.0, -28.0, 9], [-24.0, -24.0, 8], [-46.0, -36.0, 10], [-70.0, -45.0, 8.5], [-80.0, -62.0, 9], [-92.0, -60.0, 10]]) trR('broad', u, v, H, 1.0, '#4e7e30', 0.58);
  for (const [u, v] of [[-53.5, -33.0], [-55.5, -36.0], [-91.0, -50.0]]) buR(u, v, 1.4, 1.1, '#4e7a32', 0.55);
  // ---------------------------------------------------------------- palo della linea nell'aiuola e fili verso l'imbocco della stradina
  { const A = FR.p(-50.0, -21.0), B = FR.p(-3.3, -13.9); upole(A[0], A[1], 9.0); // B: il palo all'angolo della villa
    for (const s of [-0.4, 0.4]) { const nx = -Math.sin(FR.ang) * s, ny = Math.cos(FR.ang) * s; let prev = [A[0] + nx, 8.7, -(A[1] + ny)];
      for (let k = 1; k <= 8; k++) { const f = k / 8, sag = Math.sin(Math.PI * f) * 0.8, p = [A[0] + (B[0] - A[0]) * f + nx, 8.7 - sag, -(A[1] + (B[1] - A[1]) * f + ny)]; tube(kit, prev, p, 0.008, '#2a2a2a'); prev = p; } } }

  // ---------------------------------------------------------------- lato nord-ovest fino a via Venticinque Aprile (foto n00-n06, verso 319°)
  // da via 25 Aprile all'ingresso del piazzale industriale: filare fitto di carpini piramidali alti 10-11 m sopra una siepe
  // mista di 1.5 m, guardrail zincato sul ciglio; all'imbocco delle due strade di servizio l'isola triangolare in cemento col
  // paracarro arancione e i cartelli; più a ovest solo la siepe bassa davanti al prato, coi due abeti verso il capannone.
  { const vN = (u) => vC(u) + 3.75;
    const guard = (P) => { for (let i = 1; i < P.length; i++) { const A = FR.p(...P[i - 1]), B = FR.p(...P[i]), { M, L, a } = segM(A, B); kit.base = M; // z locale verso la carreggiata
      kit.box('metal', '#a9adb0', 0, L, 0.5, 0.62, 0.14, 0.19); kit.box('metal', '#9ea2a5', 0, L, 0.62, 0.66, 0.1, 0.15); kit.box('metal', '#a9adb0', 0, L, 0.66, 0.78, 0.14, 0.19);
      kit.box('metal', '#8e9295', 0, L, 0.6, 0.68, 0.04, 0.1); for (let x = 0.3; x < L; x += 2.0) kit.box('metal', '#8a8e90', x - 0.05, x + 0.05, 0, 0.76, -0.05, 0.05);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 0.8); } };
    const sgn = (u, v, f, H, plates) => { const [x, y] = FR.p(u, v); kit.base = new THREE.Matrix4().makeRotationY(f + Math.PI / 2).setPosition(x, 0, -y); // z locale verso la direzione dati f
      const g = new THREE.CylinderGeometry(0.04, 0.04, H, 8); geo(kit, 'metal', g, '#9aa0a4', 0, H / 2, 0);
      for (const pl of plates) {
        if (pl.k === 'disc') { const d = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 22); d.rotateX(Math.PI / 2); geo(kit, 'matte', d, '#d8dadc', 0, pl.y, 0.05);
          const d2 = new THREE.CylinderGeometry(0.28, 0.28, 0.01, 22); d2.rotateX(Math.PI / 2); geo(kit, 'matte', d2, pl.c, 0, pl.y, 0.065);
          if (pl.bar) kit.box('matte', '#f4f4f0', -0.19, 0.19, pl.y - 0.045, pl.y + 0.045, 0.07, 0.075);
          if (pl.arrow) { kit.box('matte', '#f4f4f0', -0.035, 0.035, pl.y - 0.18, pl.y + 0.06, 0.07, 0.075); const t = new THREE.CylinderGeometry(0.13, 0.13, 0.005, 3); t.rotateX(Math.PI / 2); t.rotateZ(Math.PI / 2 * pl.arrow); geo(kit, 'matte', t, '#f4f4f0', 0, pl.y + 0.08, 0.075); } }
        else { kit.box('matte', '#d8dadc', -pl.w / 2, pl.w / 2, pl.y - pl.h / 2, pl.y + pl.h / 2, 0.03, 0.05); kit.box('matte', pl.c, -pl.w / 2 + 0.02, pl.w / 2 - 0.02, pl.y - pl.h / 2 + 0.02, pl.y + pl.h / 2 - 0.02, 0.05, 0.055); } }
      I(kit); col.addPolygon(boxPolyRot(x, -y, 0.08, 0.08, 0), H); };
    const carp = (u, v, H) => { const [x, y] = FR.p(u, v), r = ((u * 13.7 + v * 3.1) % 1 + 1) % 1; addTree('aspen', x, -y, H, { w: 0.62 + r * 0.12, tint: leafTint('#5e9a3a', 0.62), y: 0 }); col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 3); // carpino piramidale: chioma fitta e stretta
      const [bx, by] = FR.p(u + 2.4, v - 0.6); addTree('bush', bx, -by, 3.6 + r * 1.4, { w: 0.85, tint: leafTint('#6aa640', 0.66), y: 0 }); }; // arbusti chiari fra un fusto e l'altro
    // filare lungo via Velo e la siepe sotto
    for (let u = -51.5, i = 0; u < -6; u += 5.4, i++) carp(u, vN(u) + 3.3 + (i % 2) * 0.4, 10.2 + ((i * 7) % 5) * 0.35);
    hedgeLine(kit, col, FR.p(-55.5, vN(-55.5) + 1.8), FR.p(-53.0, vN(-53.0) + 1.3), 1.4, 2.0, 'wild'); hedgeLine(kit, col, FR.p(-53.0, vN(-53.0) + 1.3), FR.p(-6.5, vN(-6.5) + 1.3), 1.8, 2.4, 'wild');
    // all'angolo e lungo il fianco ovest di via 25 Aprile (asse (0,0) -> (-12.7, 42.9), mezza larghezza 2.5)
    const Q = (t, off) => [-0.959 * off - 0.284 * t, -0.284 * off + 0.959 * t];
    hedgeLine(kit, col, FR.p(...Q(6.5, 4.0)), FR.p(...Q(32.3, 4.0)), 1.8, 2.4, 'wild'); hedgeLine(kit, col, FR.p(...Q(46.6, 4.0)), FR.p(...Q(58, 4.0)), 1.8, 2.4, 'wild'); // varco del cancello
    for (let t = 10, i = 0; t < 58; t += 5.4, i++) if (t < 31 || t > 42) carp(...Q(t, 6.2 + (i % 2) * 0.3), 10.0 + ((i * 5) % 4) * 0.4);
    carp(-6.6, 8.4, 10.6);
    guard([[-56.5, vN(-56.5) + 1.6], [-54.5, vN(-54.5) + 0.7], [-52.5, vN(-52.5) + 0.45], [-7.5, vN(-7.5) + 0.45], [-5.2, 4.6], Q(9, 3.0)]);
    // a ovest delle strade di servizio: guardrail e siepe bassa irregolare davanti al prato, abeti verso il capannone
    guard([[-125.0, vN(-125.0) + 0.45], [-83.8, vN(-83.8) + 0.45]]);
    for (const [u0, u1, h] of [[-125, -112, 1.3], [-112, -100, 1.55], [-100, -88, 1.2], [-88, -84.3, 1.0]]) hedgeLine(kit, col, FR.p(u0, vN(u0) + 1.2), FR.p(u1, vN(u1) + 1.2), h, 2.6, 'wild');
    for (const [u, dv, h] of [[-123, 2.6, 1.9], [-118, 3.2, 2.4], [-114, 2.4, 1.8], [-110, 3.0, 2.1], [-106, 3.4, 2.8], [-102, 2.5, 1.7], [-98, 3.0, 2.3], [-94, 3.1, 2.2], [-90, 2.6, 1.8], [-86.5, 2.4, 1.6]]) buR(u, vN(u) + dv, h, 1.1, ['#5a8a3a', '#6a9440', '#4e7a32'][Math.round(-u) % 3], 0.55); // siepe mossa: cespugli più alti qua e là
    trR('fir', -79.5, 32.5, 11.0, 0.85, '#6a8a96', 0.5); trR('fir', -76.8, 35.8, 9.0, 0.8, '#4e7a32', 0.5); // abete azzurro e l'albero coperto d'edera accanto (foto s1, w1)
    // isola triangolare fra le due strade di servizio: cordolo, cemento, paracarro arancione, cartelli
    { const T = [[-78.4, 1.0], [-60.9, 1.0], [-71.4, 12.8]]; surface(o, rp(T), 'concrete', 0.2);
      for (let i = 0; i < 3; i++) { const { M, L } = segM(FR.p(...T[i]), FR.p(...T[(i + 1) % 3])); kit.base = M; kit.box('matte', '#cfcbc2', 0, L, 0, 0.2, -0.15, 0.15); I(kit); }
      { const [x, y] = FR.p(-73.0, 2.6); I(kit); const g = new THREE.CylinderGeometry(0.09, 0.1, 0.95, 12); geo(kit, 'matte', g, '#e8862a', x, 0.675, -y); const b = new THREE.CylinderGeometry(0.095, 0.095, 0.1, 12); geo(kit, 'matte', b, '#1e1e1e', x, 0.95, -y); col.addPolygon(boxPolyRot(x, -y, 0.12, 0.12, 0), 1.2); }
      sgn(-69.0, 5.0, FR.ang + Math.PI / 2 + 0.6, 2.7, [{ k: 'disc', y: 2.35, c: '#c8202a', bar: true }]); // senso vietato verso chi esce dalla strada est
      sgn(-68.4, 5.3, FR.ang + Math.PI / 2 - 0.7, 2.7, [{ k: 'disc', y: 2.35, c: '#1f4fa8', arrow: -1 }]); // obbligo di direzione verso chi esce dalla strada ovest
      sgn(-55.6, 4.2, FR.ang - Math.PI / 2, 3.1, [{ k: 'plate', y: 2.75, w: 0.5, h: 0.5, c: '#1f4fa8' }]); } // cartello sul fianco della strada est
    // cartelli davanti al filare: delineatore all'imbocco, segnale blu tondo e targhetta verde, palo della linea; gialli all'angolo
    { const [x, y] = FR.p(-49.6, vN(-49.6) + 0.9); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y);
      kit.box('matte', '#f2f2ee', -0.05, 0.05, 0, 1.05, -0.06, 0.06); kit.box('dark', '#1a1a1a', -0.051, 0.051, 0.78, 0.98, -0.061, 0.061); kit.box('glass', '#d82020', 0.051, 0.053, 0.82, 0.94, -0.025, 0.025); I(kit); }
    sgn(-47.8, vN(-47.8) + 0.9, FR.ang - Math.PI / 2, 2.1, [{ k: 'plate', y: 1.85, w: 0.4, h: 0.3, c: '#1f4fa8' }]);
    sgn(-19.5, vN(-19.5) + 0.95, FR.ang - Math.PI / 2 + 0.35, 2.4, [{ k: 'disc', y: 2.1, c: '#1f4fa8', arrow: 1 }]);
    sgn(-16.2, vN(-16.2) + 1.0, FR.ang - Math.PI / 2, 1.9, [{ k: 'plate', y: 1.65, w: 0.35, h: 0.45, c: '#2a7a4a' }]);
    { const [x, y] = FR.p(-13.0, vN(-13.0) + 1.0); upole(x, y, 9.0); }
    sgn(...Q(7.5, 3.4), FR.ang + Math.PI / 2 - 0.3, 2.6, [{ k: 'plate', y: 2.35, w: 0.9, h: 0.22, c: '#e8c42a' }, { k: 'plate', y: 2.08, w: 0.9, h: 0.22, c: '#e8c42a' }]);

    // ---- dietro il filare: il piazzale del padiglione, il prato incolto, il muro di pannelli bianchi in fondo alla strada di servizio
    surface(o, rp([[-100.5, 39.5], [-73.6, 39.5], [-73.6, 59.6], [-100.5, 59.6]]), 'asphalt', 0.05);
    surface(o, rp([[-115, vN(-115) + 3.6], [-84.5, 3.6], [-79.6, 12], [-75.6, 20], [-74.2, 39.4], [-100.5, 39.4], [-115, 30]]), 'meadow', 0.04);
    { const wall = (u0, u1) => { const A = FR.p(u0, 60.0), B = FR.p(u1, 60.0), { M, L, a } = segM(A, B); kit.base = M; kit.box('matte', '#9a968c', 0, L, 0, 0.6, -0.12, 0.12);
        kit.box('matte', '#f0f0ec', 0, L, 0.6, 3.0, -0.08, 0.08); for (let x = 0; x <= L + 0.01; x += 2.5) kit.box('matte', '#d4d4ce', x - 0.06, x + 0.06, 0.6, 3.05, -0.1, 0.1); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.15, a), 3); };
      wall(-104, -74.2); wall(-69.4, -58);
      const A = FR.p(-74.2, 60.0), B = FR.p(-69.4, 60.0), { M, L, a } = segM(A, B); kit.base = M; kit.box('metal', '#8a8e90', 0, L, 0.05, 2.2, -0.04, 0.04); // cancello scorrevole grigio
      for (let x = 0.15; x < L; x += 0.14) kit.box('metal', '#7a7e80', x - 0.025, x + 0.025, 0.1, 2.15, 0.04, 0.06); kit.box('metal', '#6a6e70', 0, L, 0.05, 0.15, -0.06, 0.06); I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, a), 2.2); }
    // ---- carpini e siepe anche lungo il fianco est della strada di servizio, fino al muro in fondo
    { const SR = [[-53.3, -2.3], [-64.9, 6.9], [-71.8, 16.4], [-71.8, 58.1]], f0 = [0.42, 0, 0];
      for (let i = 0; i < 3; i++) { const [a0, b0] = SR[i], [a1, b1] = SR[i + 1], L = Math.hypot(a1 - a0, b1 - b0), du = (a1 - a0) / L, dv = (b1 - b0) / L, nu = dv, nv = -du; // normale verso est
        const at_ = (t, off) => [a0 + du * t + nu * off, b0 + dv * t + nv * off], t0 = L * f0[i], t1 = i === 2 ? L - 1.5 : L;
        hedgeLine(kit, col, FR.p(...at_(t1, 2.9)), FR.p(...at_(t0, 2.9)), 1.8, 2.2, 'wild');
        for (let t = t0 + 2.0, k = 0; t < t1 - 1.0; t += 5.4, k++) carp(...at_(t, 4.7 + (k % 2) * 0.3), 10.2 + ((k * 3 + i) % 4) * 0.4); } }
    // ---- ingresso della casa nel parco su via 25 Aprile (foto q2): pilastri di cemento grezzo col cappello, cancello carraio e
    // pedonale in lamiera antracite, muretto con la cassetta delle lettere e il numero civico, risvolto verso il giardino
    { const piece = (t0, t1, off0, off1, fn) => { const A = FR.p(...Q(t0, off0)), B = FR.p(...Q(t1, off1)), g = segM(A, B); kit.base = g.M; fn(g.L); I(kit); return { A, B, ...g }; };
      const pil = (t, off = 3.9) => { const [x, y] = FR.p(...Q(t, off)); kit.base = new THREE.Matrix4().makeRotationY(FR.ang).setPosition(x, 0, -y);
        kit.box('matte', '#8e8a80', -0.23, 0.23, 0, 2.3, -0.23, 0.23); kit.box('matte', '#9a968c', -0.29, 0.29, 2.3, 2.42, -0.29, 0.29); kit.box('matte', '#9a968c', -0.2, 0.2, 2.42, 2.5, -0.2, 0.2); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 2.5); };
      const sheet = (L, h, arch) => { kit.box('metal', '#3a3d40', 0.04, L - 0.04, 0.06, h, -0.03, 0.03); kit.box('metal', '#2e3133', 0.04, L - 0.04, h - 0.06, h, -0.05, 0.05);
        if (arch) for (let k = 0; k < 10; k++) { const x = 0.04 + (L - 0.08) * (k + 0.5) / 10, yy = h + Math.sin(Math.PI * (k + 0.5) / 10) * 0.22; kit.box('metal', '#3a3d40', x - (L - 0.08) / 20, x + (L - 0.08) / 20, h, yy, -0.03, 0.03); }
        kit.box('metal', '#9a9ea2', L / 2 - 0.05, L / 2 + 0.05, 1.05, 1.12, -0.07, 0.07); };
      for (const t of [32.6, 36.6, 38.1, 39.85]) pil(t);
      const g1 = piece(32.85, 36.35, 3.9, 3.9, (L) => sheet(L, 1.95, true)); col.addPolygon(boxPolyRot((g1.A[0] + g1.B[0]) / 2, -(g1.A[1] + g1.B[1]) / 2, g1.L / 2, 0.1, g1.a), 2.2);
      const g2 = piece(36.85, 37.85, 3.9, 3.9, (L) => sheet(L, 1.85, false)); col.addPolygon(boxPolyRot((g2.A[0] + g2.B[0]) / 2, -(g2.A[1] + g2.B[1]) / 2, g2.L / 2, 0.1, g2.a), 2.0);
      for (const [t0, t1, o0, o1, mail] of [[38.35, 39.6, 3.9, 3.9, true], [40.1, 41.4, 3.9, 5.4, false]]) { const g = piece(t0, t1, o0, o1, (L) => { kit.box('matte', '#8e8a80', 0, L, 0, 1.5, -0.12, 0.12); kit.box('matte', '#9a968c', -0.03, L + 0.03, 1.5, 1.58, -0.16, 0.16);
          if (mail) { kit.box('metal', '#2e3133', L / 2 - 0.18, L / 2 + 0.18, 0.95, 1.3, -0.22, -0.12); kit.box('matte', '#f2f2ee', L / 2 - 0.1, L / 2 + 0.1, 1.38, 1.46, -0.14, -0.12); } });
        col.addPolygon(boxPolyRot((g.A[0] + g.B[0]) / 2, -(g.A[1] + g.B[1]) / 2, g.L / 2, 0.14, g.a), 1.6); }
      pil(41.4, 5.4);
      { const g = piece(41.65, 46.6, 5.4, 4.0, (L) => { kit.box('matte', '#8e8a80', 0, L, 0, 0.6, -0.14, 0.14); kit.box('matte', '#9a968c', -0.02, L + 0.02, 0.6, 0.66, -0.17, 0.17); // muretto con le lastre antracite sopra
          for (let x = 0; x < L - 0.05; x += 1.25) kit.box('metal', '#3a3d40', x + 0.04, Math.min(L, x + 1.25) - 0.04, 0.66, 1.75, -0.025, 0.025); for (let x = 0; x <= L + 0.01; x += 1.25) kit.box('metal', '#2e3133', x - 0.03, x + 0.03, 0.66, 1.8, -0.04, 0.04); });
        col.addPolygon(boxPolyRot((g.A[0] + g.B[0]) / 2, -(g.A[1] + g.B[1]) / 2, g.L / 2, 0.16, g.a), 1.8); }
      // viale in ghiaia fino alla casa, il grande albero dietro il cancello, il cipressino, i rododendri e i lauri contro la siepe
      surface(o, rp([Q(32.85, 4.2), Q(36.35, 4.2), [-41.6, 47.8], [-41.6, 44.8]]), 'gravel', 0.05);
      trR('broad', ...Q(39.5, 9.5), 14.0, 1.0, '#5a8a3a', 0.55); trR('pine', ...Q(34.0, 8.0), 4.2, 0.6, '#2e4a26', 0.45);
      for (const [t, off, h, c] of [[28.0, 6.8, 3.6, '#35602c'], [30.5, 6.6, 4.4, '#2e5228'], [32.5, 8.6, 5.0, '#2a4a24'], [35.2, 9.4, 4.6, '#35602c'], [37.4, 7.0, 4.8, '#2e5228'], [38.6, 6.3, 3.8, '#35602c'], [40.6, 8.4, 5.2, '#2a4a24'], [42.8, 6.8, 4.4, '#2e5228'], [45.5, 7.0, 3.6, '#3e6a30'], [36.0, 12.0, 5.5, '#2e5228'], [41.5, 12.5, 5.0, '#35602c']]) buR(...Q(t, off), h, 0.75, c, 0.42); } // massa fitta di rododendri, lauri e viburni che nasconde la casa
    // ---- il parco intorno alla casa: grandi latifoglie e qualche abete fra i filari
    for (const [u, v, H, sp] of [[-30.5, 45.0, 13.0, 'broad'], [-56.5, 41.0, 12.0, 'broad'], [-36.0, 56.5, 12.5, 'broad'], [-24.0, 22.0, 11.0, 'broad'], [-58.0, 55.0, 10.5, 'fir'], [-45.0, 30.0, 12.0, 'broad'], [-33.0, 33.0, 9.5, 'fir']])
      trR(sp, u, v, H, sp === 'fir' ? 0.8 : 1.0, sp === 'fir' ? '#2e4a3a' : '#4e7a32', 0.5);
  }
}
