// Condominio di via degli Alpini (foto dell'utente e Street View 2025): portico con le vetrine, logge quadrate, scuri bordeaux,
// balconi poligonali alle due testate, ultimo piano arretrato sotto la gronda con le mensole curve.
// Qui ci sono i fronti su via degli Alpini, via Maglio e vicolo Kolbe; il resto del residence è in viachiesa.js (piazzetta).
import * as THREE from 'three';
import { W, railing, facadeFrame } from './landmarks.js';

export const near = (p, x, y, r = 1) => Math.hypot(p[0] - x, p[1] - y) < r;
// fronti da est verso ovest (dati)
export const FR = [[-285.6, -10.4], [-289.6, -11.6], [-296.7, -13.7], [-321.3, -24.9], [-332.8, -32], [-340.9, -37.1]];
const MAGLIO = [[-340.9, -37.1], [-335.6, -45.9], [-329, -57]], KOLBE_END = [-280.6, -26.2];

/** lato (mondo) che appartiene ai fronti costruiti qui */
export const condoSkip = (e) => {
  const p = [e.mid[0], -e.mid[1]], mid = (a, b) => near(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.9);
  for (let i = 1; i < FR.length; i++) if (mid(FR[i], FR[i - 1])) return true;
  return mid(MAGLIO[0], MAGLIO[1]) || mid(MAGLIO[1], MAGLIO[2]) || mid(FR[0], KOLBE_END);
};

export const WALL = '#d6cac2';
const WHITE = '#efeae4', GREY = '#a89f98', STONE = '#cfc4b6', BURG = '#611b27', FRAME = '#303437', WOOD = '#5d3a28';
const G0 = 3.4, F1 = 2.9, BAND = 9.2, EAVE = 11.8, LW = 2.1, LH = 1.45; // portico, interpiano, fascia bianca, gronda, loggia

export function buildCondo(kit, r) {
  const I = () => { kit.base = new THREE.Matrix4(); };
  const frame = (A, B) => { // x da sinistra a destra vista da fuori; fuori = lontano dal cortile
    const a = W(A), b = W(B), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], c = W([-309, -40]);
    return facadeFrame(a, b, ((a[0] + b[0]) / 2 - c[0]) * n[0] + ((a[1] + b[1]) / 2 - c[1]) * n[1] > 0 ? n : [-n[0], -n[1]]);
  };
  // parete con i vani delle logge ritagliati: hs = [x0, x1, y0, y1]
  const holes = (L, y0, y1, hs, z0, z1) => {
    const xs = [...new Set([0, L, ...hs.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) {
      const a = xs[i - 1], b = xs[i], m = (a + b) / 2; let y = y0;
      for (const h of hs.filter((q) => q[0] < m && q[1] > m).sort((p, q) => p[2] - q[2])) { if (h[2] > y) kit.box('plaster', WALL, a, b, y, h[2], z0, z1); y = h[3]; }
      if (y < y1) kit.box('plaster', WALL, a, b, y, y1, z0, z1);
    }
  };
  const shut = (x0, x1, y0, y1, z) => { // scuro a doghe
    kit.box('matte', BURG, x0, x1, y0, y1, z, z + 0.045);
    for (let y = y0 + 0.08; y < y1 - 0.06; y += 0.075) kit.box('matte', '#4c131d', x0 + 0.06, x1 - 0.06, y, y + 0.03, z + 0.045, z + 0.055);
  };
  const win = (x, y, z = 0, w = 1.0, h = 1.5, closed = r() < 0.35) => {
    const a = x - w / 2, b = x + w / 2, rail = r() < 0.4;
    kit.box('matte', WHITE, a - 0.11, b + 0.11, y - 0.1, y + h + 0.11, z, z + 0.035);
    if (closed) { shut(a, x - 0.01, y, y + h, z + 0.035); shut(x + 0.01, b, y, y + h, z + 0.035); return; }
    kit.box('glass', '#1d2529', a, b, y, y + h, z + 0.03, z + 0.045);
    kit.box('matte', '#cfc9bf', a + 0.08, a + w * 0.3, y + 0.08, y + h - 0.08, z + 0.043, z + 0.048); // tenda
    for (const [p, q] of [[a, a + 0.06], [b - 0.06, b], [x - 0.04, x + 0.04]]) kit.box('matte', WOOD, p, q, y, y + h, z + 0.04, z + 0.06);
    for (const q of [y, y + h - 0.06]) kit.box('matte', WOOD, a, b, q, q + 0.06, z + 0.04, z + 0.06);
    shut(a - 0.61, a - 0.11, y, y + h, z + 0.035); shut(b + 0.11, b + 0.61, y, y + h, z + 0.035);
    if (rail) { for (let k = a; k <= b + 0.01; k += 0.1) kit.box('dark', '#23262a', k - 0.008, k + 0.008, y, y + 0.55, z + 0.09, z + 0.106); kit.box('dark', '#23262a', a, b, y + 0.53, y + 0.56, z + 0.085, z + 0.11); }
  };
  const loggia = (x, y, z = 0) => { // vano quadrato aperto nella facciata, con la porta in fondo e il globo a parete
    const a = x - LW / 2, b = x + LW / 2, D = z - 1.5, c = x + (r() < 0.5 ? -0.35 : 0.3);
    kit.box('plaster', '#b9aea8', a - 0.1, b + 0.1, y - 1.0, y + LH + 0.4, D - 0.1, D);
    for (const q of [a, b]) kit.box('plaster', '#c4b9b2', q - 0.05, q + 0.05, y - 1, y + LH + 0.4, D, z - 0.3);
    kit.box('plaster', '#b2a8a2', a, b, y + LH, y + LH + 0.08, D, z - 0.3);
    kit.box('matte', WHITE, a - 0.04, b + 0.04, y - 0.07, y, z - 0.31, z + 0.03);
    kit.box('glass', '#1c2226', c - 0.6, c + 0.6, y - 1, y + 1.25, D, D + 0.03); kit.box('matte', WOOD, c - 0.04, c + 0.04, y - 1, y + 1.25, D + 0.03, D + 0.06);
    shut(c + 0.62, Math.min(b - 0.1, c + 1.05), y - 1, y + 1.25, D); kit.disk('matte', '#eeeae2', a + 0.28, y + 1.05, 0.12, D, D + 0.09);
  };
  const bal = (x, w = 4.2) => { // tre balconi poligonali pieni, uno sull'altro
    const hw = w / 2, d = 1.35, c = 0.8, pl = [[-hw, 0], [-hw, 0.45], [-hw + c, d], [hw - c, d], [hw, 0.45], [hw, 0]], B0 = kit.base.clone();
    for (let f = 0; f < 3; f++) {
      const y = G0 + 0.05 + f * F1, g = new THREE.ExtrudeGeometry(new THREE.Shape(pl.map(([a, b]) => new THREE.Vector2(a, -b))), { depth: 0.18, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); g.translate(x, y - 0.14, 0); kit.base = B0; kit.add('plaster', g, GREY);
      for (let i = 1; i < pl.length; i++) {
        const a = pl[i - 1], b = pl[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        kit.base = B0.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(x + a[0], 0, a[1]));
        kit.box('plaster', GREY, -0.03, l + 0.03, y, y + 1.08, -0.1, 0); kit.box('matte', '#8f8781', -0.05, l + 0.05, y + 1.08, y + 1.14, -0.13, 0.03);
      }
      kit.base = B0;
      kit.box('glass', '#1c2226', x - 0.8, x + 0.1, y, y + 2.15, 0, 0.03); shut(x - 1.3, x - 0.82, y, y + 2.15, 0.02); shut(x + 0.12, x + 0.6, y, y + 2.15, 0.02); win(x + 1.35, y + 0.75, 0, 0.6, 1.35, true);
    }
  };
  const shops = (L, bay = 4.4, depth = 0.95) => { // portico: pilastri di pietra chiara, specchiature grigio scuro, vetrine arretrate
    const n = Math.max(1, Math.round(L / bay)), st = L / n, z = -depth;
    kit.box('matte', '#44484b', 0, L, 0, G0, z - 0.2, z); kit.box('plaster', '#c4b9b2', 0, L, G0 - 0.08, G0, z, 0); kit.box('conc', '#d6d0c4', 0, L, 0, 0.15, z, 0);
    for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.32, Math.max(0.32, i * st)); kit.box('conc', STONE, x - 0.32, x + 0.32, 0.1, G0, z, 0.01); kit.box('conc', '#b9ae9f', x - 0.335, x + 0.335, 0.1, 0.4, z, 0.025); }
    for (let i = 0; i < n; i++) {
      const a = i * st + 0.4, b = (i + 1) * st - 0.4, door = i % 2 === 1, d1 = door ? a + 1.25 : a, g0 = door ? d1 + 0.35 : a;
      if (door) { // portoncino vetrato, maniglione, citofono
        kit.box('glass', '#4c5d5e', a + 0.1, d1 - 0.1, 0.18, 2.6, z, z + 0.04); for (const q of [a + 0.05, d1 - 0.1]) kit.box('metal', FRAME, q, q + 0.07, 0.15, 2.7, z, z + 0.07); kit.box('metal', FRAME, a + 0.05, d1, 2.6, 2.7, z, z + 0.07);
        kit.box('metal', '#c9cccd', d1 - 0.28, d1 - 0.25, 0.9, 1.5, z + 0.07, z + 0.1); kit.box('metal', '#b9bdbf', d1 + 0.06, d1 + 0.24, 1.35, 1.7, z, z + 0.04);
      }
      kit.box('glass', '#56696a', g0, b, 0.45, G0 - 0.45, z, z + 0.04); kit.box('glass', '#8a9d99', g0 + 0.1, b - 0.1, 0.55, 1.5, z + 0.035, z + 0.045);
      for (const q of [g0, b - 0.07, ...(b - g0 > 2.4 ? [(g0 + b) / 2 - 0.03] : [])]) kit.box('metal', FRAME, q, q + 0.07, 0.4, G0 - 0.4, z, z + 0.08);
      for (const q of [0.4, G0 - 0.5]) kit.box('metal', FRAME, g0, b, q, q + 0.08, z, z + 0.08);
      kit.box('matte', '#4b4f52', a, b, G0 - 0.4, G0 - 0.08, z, z + 0.05);
    }
  };
  const vents = (L) => { for (let x = 2.1; x < L - 1.5; x += 4.6) { kit.box('dark', '#1c1d1f', x, x + 0.1, G0 + 0.42, G0 + 0.5, 0, 0.02); kit.box('dark', '#1c1d1f', x + 1.3, x + 1.4, G0 + F1 + 0.36, G0 + F1 + 0.44, 0, 0.02); } };
  const pipe = (x, y1 = EAVE) => { kit.box('dark', '#3a3331', x - 0.05, x + 0.05, 0.1, y1, 0.04, 0.14); for (const y of [2, 5, 8]) kit.box('dark', '#2c2725', x - 0.07, x + 0.07, y, y + 0.05, 0.02, 0.16); };
  const bracket = (x) => { // mensola curva sotto la gronda
    const B0 = kit.base.clone(), p = [[-0.25, BAND + 0.05], [0.1, BAND + 0.05]];
    kit.base = B0.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, 0, 0));
    for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI / 2; p.push([0.12 + 1.08 * (1 - Math.cos(t)), BAND + 0.15 + 2.35 * Math.sin(t)]); }
    p.push([1.2, EAVE - 0.04], [-0.25, EAVE - 0.04]); kit.prism('plaster', '#d9cdc3', p, -0.14, 0.14); kit.base = B0;
  };
  const YS = [G0 + 0.95, G0 + F1 + 0.95], hole = (x, y) => [x - LW / 2, x + LW / 2, y, y + LH];
  const fascia = (L) => kit.box('matte', WHITE, 0, L, BAND - 0.05, BAND + 0.12, -0.3, 0.07);
  const parapet = (L) => { kit.box('matte', WHITE, -0.07, L + 0.07, 10.4, 10.52, -0.35, 0.07); };

  // corpo lungo: modulo loggia · finestra · pluviale · finestra · loggia
  const long = (F, mods) => {
    kit.base = F.M; const L = F.len, m = L / mods, LX = [], WX = [], yT = BAND + 0.75;
    for (let i = 0; i < mods; i++) { const x = i * m; LX.push(x + 1.6, x + m - 2.6); WX.push(x + m * 0.35, x + m * 0.56); }
    holes(L, G0, BAND, LX.flatMap((x) => YS.map((y) => hole(x, y))), -0.3, 0); holes(L, BAND, EAVE, LX.map((x) => hole(x, yT)), -0.55, -0.25); kit.box('plaster', WALL, 0, L, BAND - 0.3, BAND, -0.6, -0.2);
    for (const x of LX) { for (const y of YS) loggia(x, y); loggia(x, yT, -0.25); }
    for (const x of WX) { for (const y of YS) win(x, y - 0.1); win(x, yT - 0.05, -0.25, 0.95, 1.35); }
    for (let i = 0; i < mods; i++) { pipe(i * m + m * 0.455); bracket(i * m + m * 0.455 + 0.4); }
    fascia(L); vents(L); shops(L);
  };
  const corner = (F, b, l) => { // corpo d'angolo con la terrazza piana: balconi e logge
    kit.base = F.M; const L = F.len; holes(L, G0, 10.4, YS.map((y) => hole(l, y)), -0.3, 0); for (const y of YS) loggia(l, y); bal(b, 4.0); parapet(L); vents(L); shops(L);
  };
  long(frame(FR[2], FR[3]), 2); long(frame(FR[3], FR[4]), 1);
  { const F = frame(FR[1], FR[2]), L = F.len; kit.base = F.M; kit.box('plaster', WALL, 0, L, G0, EAVE, -0.3, 0); bal(L / 2 - 0.2, 4.6); pipe(L - 0.4); shops(L, 3.6); bracket(L - 0.25);
    kit.disk('dark', '#1c1d1f', L - 1.2, 2.5, 0.42, -0.9, -0.83); kit.disk('metal', '#4b5054', L - 1.2, 2.5, 0.34, -0.83, -0.81); }
  { const F = frame(FR[0], FR[1]); kit.base = F.M; kit.box('plaster', WALL, 0, F.len, G0, 10.4, -0.3, 0); parapet(F.len); shops(F.len, 4.2); }
  { const F = frame(KOLBE_END, FR[0]), L = F.len, g = 5.5; kit.base = F.M; // testata cieca su vicolo Kolbe, vetrata del bar sull'angolo
    kit.box('plaster', WALL, 0, L, G0, 10.4, -0.3, 0); kit.box('plaster', WALL, 0, L - g, 0, G0, -0.3, 0); parapet(L); pipe(L - 0.3, 10.4);
    kit.base = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(L - g, 0, 0)); shops(g, 5); }
  corner(frame(FR[4], FR[5]), 3.0, 7.7);
  { const F = frame(MAGLIO[0], MAGLIO[1]); corner(F, 6.6, 1.9); // ringhiera nera e rampa lungo via Maglio
    kit.box('conc', '#b3aa9e', -0.5, F.len + 13, 0, 0.145, 0, 1.76);
    for (const [x0, x1] of [[0.3, 4.6], [5.4, F.len + 4]]) { kit.box('conc', '#a39c92', x0, x1, 0, 0.35, 1.75, 2.0); railing(kit, x0, x1, 0.35, 1.87, 0.95, 1.1, '#26282a'); kit.box('dark', '#26282a', x0, x1, 0.8, 0.83, 1.85, 1.89); } }
  { const F = frame(MAGLIO[1], MAGLIO[2]), L = F.len, l = L - 1.65; kit.base = F.M;
    holes(L, G0, BAND, YS.map((y) => hole(l, y)), -0.3, 0); kit.box('plaster', WALL, 0, L, BAND, EAVE, -0.3, 0);
    for (const y of YS) { loggia(l, y); win(6.8, y - 0.1); win(8.9, y - 0.1); } for (const x of [7.8, 10.6]) win(x, BAND + 0.7); bal(2.8, 4.0); pipe(5.6); fascia(L);
    kit.box('matte', WHITE, -0.05, L, EAVE - 0.1, EAVE + 0.08, -0.35, 0.1); shops(L); }

  // tetto a falde sul corpo lungo: gronda sporgente con la dogatura, colmo a metà profondità
  const F0 = FR.slice(1, 5), BK = [[-284.6, -26.9], [-291.1, -26.5], [-316.8, -38.2], [-327.3, -41]], rise = 2.05;
  const off = (o) => F0.map((p, i) => { // parallela al fronte, o > 0 verso la strada
    let nx = 0, ny = 0; for (const [a, b] of [[i - 1, i], [i, i + 1]]) if (F0[a] && F0[b]) { const l = Math.hypot(F0[b][0] - F0[a][0], F0[b][1] - F0[a][1]); nx += (F0[b][1] - F0[a][1]) / l; ny -= (F0[b][0] - F0[a][0]) / l; }
    const l = Math.hypot(nx, ny) * (ny < 0 ? -1 : 1); return [p[0] + nx / l * o, p[1] + ny / l * o]; });
  const fr = off(1.35), rd = F0.map((p, i) => [(p[0] + BK[i][0]) / 2, (p[1] + BK[i][1]) / 2]);
  strip(kit, 'roof', '#8a5f50', fr, rd, EAVE + 0.1, EAVE + rise); strip(kit, 'roof', '#8a5f50', rd, BK, EAVE + rise, EAVE + 0.05); strip(kit, 'matte', '#6c6664', fr, off(-0.4), EAVE, EAVE);
  for (const z of [0.2, 0.4, 0.6, 0.8, 1.0, 1.2]) { const a = off(1.35 - z); for (let i = 1; i < a.length; i++) board(kit, a[i - 1], a[i], '#55504e', EAVE - 0.025, EAVE - 0.005, 0.014); }
  for (let i = 1; i < fr.length; i++) board(kit, fr[i - 1], fr[i], '#35302e', EAVE - 0.06, EAVE + 0.14, 0.07);
  I();
  for (const i of [0, 3]) { // timpani
    const g = new THREE.BufferGeometry(), p = [fr[i], BK[i], rd[i]], y = [EAVE + 0.05, EAVE + 0.02, EAVE + rise - 0.03];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((q, k) => [q[0], y[k], -q[1]]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 4, 0, 2, 1], 2)); g.computeVertexNormals(); kit.add('plaster', g, WALL);
  }
}

function board(kit, a, b, color, y0, y1, t) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(a[0], 0, -a[1]);
  kit.box('dark', color, -0.02, l + 0.02, y0, y1, -t, t);
}
// telo fra due spezzate (dati) a quote diverse
function strip(kit, mat, color, A, B, ya, yb, k = 0.5) {
  const pos = [], uv = []; let u = 0;
  for (let i = 1; i < A.length; i++) {
    const l = Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]) * k, v = Math.hypot(B[i][0] - A[i][0], B[i][1] - A[i][1]) * k;
    const P = [[A[i - 1], ya, u, 0], [A[i], ya, u + l, 0], [B[i], yb, u + l, v], [B[i - 1], yb, u, v]];
    const c = (A[i][0] - A[i - 1][0]) * (B[i][1] - A[i - 1][1]) - (A[i][1] - A[i - 1][1]) * (B[i][0] - A[i - 1][0]);
    for (const q of c > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(P[q][0][0], P[q][1], -P[q][0][1]); uv.push(P[q][2], P[q][3]); }
    u += l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
