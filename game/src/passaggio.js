// Parcheggi e vie davanti alle scuole, pensilina del bus, murales della scuola primaria, passaggio pedonale verso l'altro lato di
// Piazza Umberto I col monumento a vela, i due cedri dell'Atlante e la magnolia (foto dell'utente, Street View 2018 e 2025).
// Chiamato da alpini.js, che passa gli attrezzi comuni (o), l'asse di via degli Alpini (CH) e il costruttore di catene.
import * as THREE from 'three';
import { W, railing, boxPolyRot, facadeFrame } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { drawMural, MURAL_W, MURAL_H } from './mural.js';

const RED = '#8c6b62', WHITE_CURB = '#e2dfd6', YEL = '#d9a93a', TAR = '#4b4b4d';

export function buildPassaggio(o, CH, mkChain) {
  const { kit, scene, col, r, I, M4, poly, lawn, lineCol, dot, seg, curb, curbs, bar, cyl, ball, tree, shrub, hedge, decal, along, car, sign, lampTall } = o;
  const { band, runCurb, solid, dash } = o.road(CH), H2 = 2.9, MAPLE = ['#c4642c', '#b85a30', '#cc7a34', '#a8502c', '#c08a3a'];
  const maple = (x, y, H = 4.2) => tree('broad', x, y, H * (0.9 + r() * 0.2), 0.95, MAPLE[Math.floor(r() * 5)], 0.56, 0.15); // aceri a palla, foglie secche d'autunno
  const bed = (pts) => { lawn(pts, 0.12); curbs(pts, '#d8d4c8', true); };

  // ======================================================== prolungamento di via degli Alpini: ciclabile rossa a nord, marciapiede rosso e ringhiera a sud
  band('path', RED, 101, 121.5, -H2 - 0.1, -H2 - 3.1, 0.125, 8); runCurb(101, 117.6, -H2 - 0.02, '#d3cfc4'); runCurb(121.8, 133, -H2 - 0.02, '#d3cfc4');
  band('path', RED, 97, 138, H2 + 0.1, H2 + 1.9, 0.125, 8); runCurb(97, 138, H2 + 0.02, '#d3cfc4');
  solid(98, 119, -H2 + 0.25); solid(98, 112, H2 - 0.25); solid(124, 132, H2 - 0.25); dash(124, 147, 0, 2, 1.6);
  for (const [s, c, l] of [[113.2, YEL, 0.9], [115.2, '#e2e2da', 3], [119.3, YEL, 0.9]]) for (let k = 0; k < 6; k++) { const a = -2.45 + k * 0.98; bar(CH.p(s, a), CH.p(s + l, a), 0.5, c); } // zebra fra i dossi gialli
  bed([CH.p(122, -H2 - 0.12), CH.p(127, -H2 - 0.12), CH.p(132.6, -H2 - 0.12), [-226.2, 13.2], [-236.6, 11.2]]); // aiuola a spicchio fra ciclabile e strada
  { const q = CH.at(112.6, -H2 - 0.5), p = CH.at(121, H2 + 0.5); sign(q.x, q.y, -q.tx, -q.ty, ['cross']); sign(p.x, p.y, p.tx, p.ty, ['cross']); }
  for (const s of [99, 125]) { const q = CH.at(s, -H2 - 0.5); lampTall(q.x, q.y, q.ty, -q.tx, 8.6); }
  { const q = CH.at(102.6, -8.4); kit.base = M4(q.x, q.y, q.rot); for (const x of [-1.9, 0, 1.9]) kit.box('metal', '#8d9499', x - 0.03, x + 0.03, 0, 2, -0.03, 0.03); kit.box('metal', '#a3aaae', -1.9, 0, 0.15, 1.95, -0.01, 0.01); for (const x of [-1.8, 1.8]) kit.box('conc', '#a8a49a', x - 0.3, x + 0.3, 0, 0.18, -0.3, 0.3); I(); col.addPolygon(boxPolyRot(q.x, -q.y, 1.9, 0.1, q.rot), 2); } // cancello di cantiere
  { const P = CH.p(101, H2 + 2.2), Q = CH.p(113, H2 + 2.2); seg(P, Q, (L) => { railing(kit, 0, L, 0, 0, 1.05, 1.4, '#1f2123'); for (const y of [0.4, 0.7]) kit.box('dark', '#1f2123', 0, L, y, y + 0.03, -0.015, 0.015); }); lineCol(P, Q, 0.1, 1); }

  // ======================================================== parcheggio delle scuole (terna: a verso nord, q verso la piazza)
  const d = [-0.163, 0.9866], e = [0.9866, 0.163], cp = (a, q) => [-222.1 + d[0] * a + e[0] * q, 15.7 + d[1] * a + e[1] * q];
  poly('tar', TAR, [cp(-3.5, -24.5), cp(-4.2, 9.3), cp(36.5, 9.3), cp(38.2, -8), cp(34.5, -24.5)], 0.079, 8);
  const row = (f, dir, a0, a1, q0, q1, k, fill, lead = []) => { const n = Math.round((a1 - a0) / 2.5), st = (a1 - a0) / n; for (let i = 0; i <= n; i++) bar(f(a0 + st * i, q0), f(a0 + st * i, q1), 0.1); bar(f(a0, q1), f(a1, q1), 0.1); for (let i = 0; i < n; i++) if (r() < fill) { const p = f(a0 + st * (i + 0.5), (q0 + q1) / 2), s = r() < 0.25 ? -k : k; car(p[0], p[1], dir[0] * s, dir[1] * s, lead[i]); } };
  row(cp, e, 3.5, 30, 2.7, 7.5, 1, 0.85, ['#f0f1f0', '#8fa3b0', '#23262b', '#2a2d31', '#7c1f24', '#2a2d31']); row(cp, e, 4, 29, -2.7, -7.8, -1, 0.6); row(cp, e, 4, 29, -15, -9.9, 1, 0.45); row(cp, e, 3, 27, -20.3, -24.3, -1, 0.5);
  bed([cp(1.5, 7.7), cp(30.5, 7.7), cp(30.8, 9.0), cp(1, 9.2)]); for (let a = 4; a < 30; a += 5.6) maple(...cp(a, 8.5)); // filare di aceri lungo la piazza
  bed([cp(0.2, -14.6), cp(0.9, -2.9), cp(2.2, -2.9), cp(2.2, -14.6)]); for (const q of [-13, -9, -5]) maple(...cp(1.4, q));
  bed([cp(5, -8.5), cp(28, -8.5), cp(28, -9.2), cp(5, -9.2)]); for (const a of [9, 17, 25]) maple(...cp(a, -8.85), 3.8);
  for (const [a, q] of [[7, 9.6], [24, 9.6], [13, -8.85]]) lampTall(...cp(a, q), -e[0], -e[1], 8, '#8f979c', q < 0 ? 2 : 1);
  decal('STOP', ...cp(3.2, -1.2), -d[0], -d[1], 1.9, 2.1); bar(cp(1.6, -2.4), cp(1.6, 0), 0.4);
  { const p = cp(1.0, 2.9), q = cp(1.4, -15.2), t = cp(10.5, 8.5), c = cp(1.2, 4.4); sign(...p, -d[0], -d[1], ['noEntry']); sign(...q, -d[0], -d[1], ['noEntry']); sign(...t, ...e, ['P']); kit.base = M4(...c); cyl('metal', '#4d565c', 0, 0, 0.17, 0.19, 0.35, 1.0, 12); cyl('metal', '#4d565c', 0, 0.22, 0.03, 0.03, 0, 1.1, 6); I(); }
  // ciclabile rossa fra parcheggio e via, con le zebre sulle corsie
  const CY = [[-266.5, 7.8], [-253.5, 10], [-239.5, 12.5], [-222.1, 15.7], [-212.8, 17.4]];
  for (let i = 1; i < CY.length; i++) { const a = CY[i - 1], b = CY[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.55, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; poly('path', RED, [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], 0.1235, 8); }
  for (const c of [[-239.6, 12.6], [-222.1, 15.7]]) for (let k = -2; k <= 2; k++) { const x = c[0] + e[0] * k * 0.95, y = c[1] + e[1] * k * 0.95; bar([x - d[0] * 1.4, y - d[1] * 1.4], [x + d[0] * 1.4, y + d[1] * 1.4], 0.5, '#e2e2da', 0.13); }

  // ======================================================== parcheggio a sud, davanti al municipio (terna: t verso ovest, q verso nord)
  const u = [-0.986, -0.1675], n = [-0.1675, 0.986], sp = (t, q) => [-206.4 + u[0] * t + n[0] * q, -2.1 + u[1] * t + n[1] * q];
  poly('tar', TAR, [sp(3.2, 8), sp(34, 8.6), sp(35.5, -12), sp(3.2, -12)], 0.078, 8);
  row(sp, n, 7, 32, 2.7, 7.4, 1, 0.8); row(sp, n, 7, 32, -2.7, -7.6, -1, 0.65);
  bed([sp(6, 7.6), sp(32.5, 7.6), sp(33, 8.9), sp(6, 8.9)]); for (let t = 8; t < 32; t += 5.4) maple(...sp(t, 8.25)); lampTall(...sp(21.6, 8.3), -n[0], -n[1], 8);

  // ======================================================== strada a senso unico davanti alla scuola: corsia del bus, zebra del passaggio
  const PZ = mkChain([[-206.4, -2.1], [-208.4, 11.5], [-209.3, 18], [-214.4, 50.5]]), pz = PZ.p, PR = o.road(PZ), sZ = 20.3; // o > 0 = est, lato scuola
  PR.band('path', RED, 0, 14, 3.2, 5.25, 0.124, 8); PR.band('path', RED, 14, PZ.len, 3.2, 6.6, 0.125, 8); PR.runCurb(0, 18, 3.25, WHITE_CURB); PR.runCurb(25, PZ.len, 3.25, WHITE_CURB); PR.runCurb(4, 14, 5.3, WHITE_CURB);
  for (let k = 0; k < 6; k++) { const a = -2.6 + k * 1.04; bar(pz(sZ - 1.5, a), pz(sZ + 1.5, a), 0.52, '#e6e6de', 0.122); for (const s of [sZ - 2.9, sZ + 2.3]) bar(pz(s, a), pz(s + 0.8, a), 0.52, YEL, 0.122); }
  PR.dash(27, PZ.len - 2, 0.5, 1.8, 1.2, 0.14, YEL); // linea gialla della corsia bus
  for (const s of [34, 46]) { const q = PZ.at(s, 1.95); decal('BUS', q.x, q.y, q.tx, q.ty, 1.7, 2.4); }
  bar(pz(25.4, -1.2), pz(27.4, -1.2), 0.16); poly('paint', '#dcdcd4', [pz(28.3, -1.2), pz(27.2, -1.6), pz(27.2, -0.8)], 0.118); // freccia

  PR.band('path', RED, 34.5, PZ.len, 6.5, 7.6, 0.1245, 8);

  busShelter(o, PZ);

  // ======================================================== recinto della scuola primaria: muretto di cemento, idrante, cancello grigio
  const WC = [-204.6, 36.4], WN = [-208.9, 64.2], G = [WC, [-199.6, 33.6], [-192, 31.8], [-181, 31.4], [-170.5, 34.4], [-176.4, 43.7]]; // poi il cancello davanti al corpo giallo (scuola.js)
  seg(WC, WN, (L) => { kit.box('conc', '#b5b0a5', 0, L, 0, 1.15, -0.13, 0.13); for (let x = 2.4; x < L; x += 2.4) kit.box('dark', '#8c877d', x - 0.008, x + 0.008, 0, 1.15, -0.133, 0.133); kit.box('conc', '#c3beb3', 0, L, 1.15, 1.2, -0.16, 0.16); for (const x of [3, 12, 20]) kit.box('matte', '#b3262a', x, x + 0.16, 0.5, 0.66, -0.136, -0.13); }); lineCol(WC, WN, 0.18, 1.2);
  kit.base = M4(-206, 36.2); cyl('matte', '#b81f22', 0, 0, 0.1, 0.1, 0.1, 0.75, 12); ball('matte', '#b81f22', 0, 0.78, 0, 0.12); kit.box('matte', '#b81f22', -0.2, 0.2, 0.5, 0.6, -0.05, 0.05); cyl('matte', '#8f1a1c', 0, 0, 0.15, 0.15, 0.1, 0.16, 12); I(); dot(-206, 36.2, 0.15, 0.9);
  for (let i = 1; i < G.length; i++) {
    const gate = i < 3, c = '#9aa1a5'; seg(G[i - 1], G[i], (L) => {
      const m = Math.max(1, Math.round(L / 2.4)); for (let k = 0; k <= m; k++) kit.box('metal', '#868e93', L * k / m - 0.035, L * k / m + 0.035, 0, 1.75, -0.035, 0.035);
      for (const y of [0.12, 1.62]) kit.box('metal', c, 0, L, y, y + 0.05, -0.02, 0.02); for (let x = 0.12; x < L; x += 0.125) kit.box('metal', c, x - 0.01, x + 0.01, 0.12, 1.66, -0.01, 0.01);
      if (!gate) kit.box('conc', '#b5b0a5', 0, L, 0, 0.16, -0.1, 0.1);
      else { for (let k = 0; k < 2; k++) { const g = new THREE.BoxGeometry(Math.hypot(L / 2, 1.4), 0.04, 0.03); g.rotateZ((k ? 1 : -1) * Math.atan2(1.4, L / 2)); g.translate(L * k / 2 + L / 4, 0.88, 0.02); kit.add('metal', g, c); } kit.box('matte', '#e9e9e2', 0.5, 1.3, 1.0, 1.4, 0.03, 0.04); }
    }); lineCol(G[i - 1], G[i], 0.1, 1.7);
  }
  // cortile: battuto chiaro, sempreverdi tondi contro la facciata, giochi
  poly('gravel', '#c9c4b8', [...G, [-177, 48.7], [-178.5, 59.5], [-191, 57.8], [-188.5, 41.4], [-200.4, 39.4], [-203.6, 64.8], WN], 0.06, 4);
  for (const [x, y, H] of [[-202.6, 43.2, 5.6], [-205.2, 58.2, 5.2]]) { tree('magnolia', x, y, H, 1.1, '#26421f', 0.36, 0.2); shrub(x, y, H * 0.6, 1.0, '#2c4a28', 0.4); }
  playground(o);
  mural(scene, kit); I();

  // ======================================================== passaggio pedonale: piazzola rossa, aiuola coi cedri, vialetto
  const pa = mkChain([[-209.3, 18], [-189, 20.55], [-168.7, 23.1]]), P = pa.p, PA = o.road(pa); // o > 0 = sud
  poly('path', RED, [pz(14, 5), pz(14, 3.2), pz(25, 3.2), pz(36, 3.2), [-204.8, 36.2], [-199.8, 33.4], [-204.6, 29.5], [-205.2, 23.2], P(8, -2), P(10, 1.9), P(7, 2.2)], 0.126, 8);
  PA.band('path', '#877873', 7, pa.len - 0.5, -1.95, 1.95, 0.1245, 8); PA.runCurb(9, pa.len - 1, -1.95, WHITE_CURB); PA.runCurb(8, pa.len - 1, 1.95, WHITE_CURB); PA.solid(7, pa.len - 2, 0, 0.1, '#cfa83c');
  const BED = [P(8.4, -2.3), [-204.9, 23.2], [-204.4, 29.2], [-199.4, 32.8], [-192, 31.1], [-181, 30.7], [-178, 25], P(31, -2.3)];
  lawn(BED, 0.11, '#4a4534'); curbs(BED, WHITE_CURB, true);
  for (const [x, y, H, w] of [[-191.2, 25.6, 18, 1.0], [-180.6, 27.4, 15.5, 0.95]]) { for (const [k, q, l] of [[1, 1, 0.5], [0.95, 1.12, 0.46], [0.87, 1.25, 0.43], [0.78, 1.36, 0.42]]) addTree('atlas', x + (1 - k) * 0.4, -y, H * k, { w: w * q, tint: leafTint('#4a5f3c', l) }); dot(x, y, 0.75, 8); } // i due cedri dell'Atlante
  for (const k of [1, 0.86, 0.7]) addTree('magnolia', -177.2, -15.6, 12.5 * k, { w: 0.85 / Math.sqrt(k), tint: leafTint('#27401f', 0.36) }); dot(-177.2, 15.6, 0.3, 4);
  for (const [A, B, st] of [[[-203.4, 23.8], [-203, 28.8], 1.5], [[-202.6, 29.4], [-198.4, 31.6], 1.4], [P(9.5, -3.4), P(17, -3.4), 1.5], [[-190, 30], [-182, 29.8], 1.7]]) along(A, B, st, (x, y) => shrub(x, y, 1.0 + r() * 0.5, 1.25, r() < 0.5 ? '#2f5a2c' : '#3a6430', 0.5));
  // prato a sud con la piazzola e le panchine di pietra bianca
  lawn([P(8.2, 2.3), P(39.5, 2.3), [-170.5, 10.2], [-191, 7.2], [-197.6, 6.4], pz(4, 5.35), pz(9, 5.35), pz(14, 5.35)], 0.10);
  { const c = P(22, 4.6), rot = pa.at(22, 0).rot; poly('conc', '#b9b2a6', [P(16.5, 2.2), P(27.5, 2.2), P(26.8, 7.2), P(17.2, 7.2)], 0.135, 2);
    for (const [x, z, a] of [[-3.6, 1.4, 0], [0, 1.8, 0], [3.6, 1.4, 0], [-3.4, -1.0, 0.5], [3.4, -1.0, -0.5]]) { const X = c[0] + x * Math.cos(rot) + z * Math.sin(rot), Y = c[1] + x * Math.sin(rot) - z * Math.cos(rot); kit.base = M4(X, Y, rot + a); kit.box('conc', '#efece4', -1.0, 1.0, 0.36, 0.48, -0.26, 0.26); for (const q of [-0.7, 0.7]) kit.box('conc', '#d9d5ca', q - 0.12, q + 0.12, 0.1, 0.36, -0.2, 0.2); col.addPolygon(boxPolyRot(X, -Y, 1, 0.26, rot + a), 0.5); } I(); }
  monument(o);
  tree('broad', -197.4, 7.8, 5.4, 1.05, '#a8a04a', 0.62, 0.15); hedge([-196.4, 5.4], [-172.4, 9.4], 'photinia', 1.9, 0.9);
  for (const [x, y] of [[-201.6, 2.6], [-201.2, -1], [-200.7, -4.6]]) tree('pine', x, y, 5, 0.6, '#5f7a3a', 0.6, 0.15); // carpini a colonna lungo la siepe
  // arredi dell'ingresso: cartelli, lampioni, archetto col tondo ciclabile, transenna gialla
  { const a = pz(sZ + 4.2, 3.9); sign(...a, -0.9, -0.43, ['school', 'up']); sign(-204.6, 16.0, -0.99, -0.1, ['bike', 'cross'], 2.2); for (const s of [9.6, 25, 37]) lampTall(...P(s, 2.7), 0, 1, 5.2);
    const h = P(9.2, -0.9), Y = '#d9a82c'; kit.base = M4(...h, -Math.PI / 2 + 0.12); kit.arc('metal', '#b3babd', 0, 0.95, 0.34, 0.03, 0); for (const x of [-0.34, 0.34]) cyl('metal', '#b3babd', x, 0, 0.03, 0.03, 0, 0.96, 8); kit.disk('metal', '#9aa0a3', 0, 0.85, 0.225, 0.02, 0.04); const g = new THREE.PlaneGeometry(0.46, 0.46); g.translate(0, 0.85, 0.045); kit.add('sg_bikeO', g, '#ffffff'); I(); dot(...h, 0.3, 1);
    kit.base = M4(-204.6, 14.6, Math.PI / 2 + 0.3); for (const y of [0.22, 1.05]) kit.box('metal', Y, -1.1, 1.1, y, y + 0.05, -0.025, 0.025); for (let x = -1.1; x <= 1.11; x += 0.2) kit.box('metal', Y, x - 0.013, x + 0.013, 0.22, 1.08, -0.013, 0.013); for (const x of [-0.85, 0.85]) { kit.box('metal', Y, x - 0.025, x + 0.025, 0, 0.25, -0.025, 0.025); kit.box('metal', Y, x - 0.03, x + 0.03, 0, 0.05, -0.3, 0.3); } I(); col.addPolygon(boxPolyRot(-204.6, -14.6, 1.1, 0.1, Math.PI / 2 + 0.3), 1.1); }
  // pino domestico nel cortile della scuola media, con la chioma a ombrello
  addTree('stone', -207.6, -80, 12.5, { w: 1.35, tint: leafTint('#3d5a2e', 0.5) }); dot(-207.6, 80, 0.4, 5);
}

// pensilina del bus: telai d'acciaio scuro e copertura piana lungo il marciapiede, davanti alla scuola primaria
function busShelter({ kit, col, poly, seg, sign }, PZ) {
  const ST = '#3d444a', DK = '#2f353a', a = 34, b = 63, end = PZ.len;
  const at = (s, q) => { const p = PZ.p(Math.min(s, end), q), k = Math.max(0, s - end); return [p[0] - 0.12 * k, p[1] + 0.993 * k]; }; // oltre la curva prosegue verso il cancello
  poly('path', RED, [at(end, 3.2), at(b + 1.5, 3.2), at(b + 1.5, 7), at(end, 7)], 0.125, 8);
  seg(at(a, 5.0), at(b, 5.0), (L) => { // x da sud a nord, +z = lato scuola
    kit.box('metal', ST, -0.4, L + 0.4, 2.95, 3.1, -1.45, 1.35); kit.box('matte', '#c9ccca', -0.3, L + 0.3, 2.93, 2.95, -1.3, 1.2); for (const z of [-1.5, 1.4]) kit.box('metal', DK, -0.45, L + 0.45, 2.88, 3.16, z - 0.05, z + 0.05);
    for (let x = 0.3; x < L; x += 0.34) kit.box('metal', '#545c62', x - 0.03, x + 0.03, 2.8, 2.9, -1.3, 1.2); // doghe
    const m = Math.round(L / 4.8);
    for (let i = 0; i <= m; i++) { const x = L * i / m; kit.box('metal', ST, x - 0.07, x + 0.07, 2.72, 2.95, -1.4, 1.3); for (const z of [-1.1, 1.05]) { kit.box('metal', ST, x - 0.09, x + 0.09, 0.1, 2.95, z - 0.06, z + 0.06); const w = new THREE.Vector3(x, 0, z).applyMatrix4(kit.base); col.addPolygon(boxPolyRot(w.x, w.z, 0.12, 0.12, 0), 3); } }
    for (const x of [5.2, 14.5, 24]) { kit.box('matte', '#8a6a48', x, x + 2, 0.5, 0.56, 0.62, 1.0); for (const q of [x + 0.2, x + 1.8]) kit.box('metal', ST, q - 0.03, q + 0.03, 0.1, 0.5, 0.66, 0.96); } // panche
    kit.box('metal', DK, 10.6, 11.6, 0.8, 2.1, 1.0, 1.06); kit.box('matte', '#e6e6df', 10.68, 11.52, 0.88, 2.02, 0.985, 1.0); for (let k = 0; k < 9; k++) kit.box('matte', '#55595c', 10.76, 11.44 - (k % 3) * 0.14, 1.9 - k * 0.11, 1.93 - k * 0.11, 0.98, 0.985); // bacheca degli orari
  });
  sign(...at(a - 1.4, 3.8), -0.13, -0.99, ['bus']);
}

// testata sud della scuola primaria: murales e finestrella
function mural(scene, kit) {
  const F = facadeFrame(W([-200.2, 39.6]), W([-188.5, 41.6]), [0.168, 0.986]), c = document.createElement('canvas'), h = 7.75; c.width = MURAL_W; c.height = MURAL_H; drawMural(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(F.len, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  m.matrixAutoUpdate = false; m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(F.len / 2, 0.25 + h / 2, 0.095)); m.receiveShadow = true; scene.add(m);
  const x = F.len * 0.555; kit.base = F.M; kit.box('matte', '#e6e9ea', x - 0.05, x + 0.85, 5.35, 6.95, 0.05, 0.13); kit.box('glass', '#1c2226', x + 0.04, x + 0.76, 5.45, 6.85, 0.1, 0.14); kit.box('matte', '#d5dadc', x - 0.12, x + 0.92, 5.27, 5.35, 0.05, 0.18);
}

// monumento: vela di marmo bianco con la falce d'acciaio in punta, lastre basse, ciottoli, pennone; accanto, la cabina grigia
function monument({ kit, col, r, I, M4, poly, cyl, ball, dot }) {
  const X = -201.4, Y = 10.4;
  poly('gravel', '#f0eee8', [[X - 1.9, Y - 2.2], [X - 2.0, Y + 1.4], [X, Y + 1.8], [X + 2.3, Y + 1.4], [X + 2.4, Y - 1.9], [X, Y - 2.5]], 0.125, 1.5);
  kit.base = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(X, 0, -Y); // x locale = verso sud, +z = ovest: la vela si legge dalla strada
  for (const [x0, x1, z0, z1, h, c] of [[-1.5, 1.9, -1.0, 0.95, 0.24, '#ece9e2'], [-2.7, -1.3, -0.5, 1.5, 0.2, '#e4e1d9'], [-4.2, -2.5, -1.4, 0.2, 0.26, '#efece6'], [-5.4, -4.3, -0.6, 0.8, 0.18, '#e6e3db']]) kit.box('conc', c, x0, x1, 0.05, h, z0, z1);
  const p = [[-0.55, 0.24], [-0.6, 1.0], [-0.58, 1.9], [-0.5, 2.6], [-0.4, 3.05]]; for (let i = 1; i <= 12; i++) { const t = i / 12; p.push([-0.4 + 1.65 * Math.pow(t, 1.9) + 0.12 * t, 3.05 - 2.81 * Math.pow(t, 0.86)]); } kit.prism('matte', '#eeece6', p, -0.17, 0.17);
  for (let k = 0; k < 12; k++) kit.box('conc', '#d9d8d4', -0.45 + r() * 0.2, -0.2 + r() * 0.3, 0.5 + k * 0.14, 0.505 + k * 0.14, 0.17, 0.172); // venature
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.5, 0.75, 5.2, false); s.absarc(0.055, 0.01, 0.455, 5.12, 0.83, true); const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 22 }); g.translate(-0.28, 3.15, -0.02); kit.add('matte', g, '#d5dadd'); }
  I(); col.addPolygon(boxPolyRot(X, -(Y - 0.2), 0.3, 1.2, 0), 2.8);
  kit.base = M4(-198.6, 13.4); kit.box('conc', '#ece9e2', -0.7, 0.7, 0, 0.28, -0.7, 0.7); cyl('metal', '#aab1b5', 0, 0, 0.07, 0.045, 0.28, 8.6); ball('metal', '#c8ced2', 0, 8.62, 0, 0.08); dot(-198.6, 13.4, 0.6, 1);
  kit.base = M4(-194.6, 8.9, 0.12); kit.box('conc', '#a8a59c', -0.95, 0.95, 0, 0.14, -0.85, 0.85); kit.box('metal', '#a9b2b4', -0.8, 0.8, 0.14, 2.35, -0.7, 0.7); kit.box('metal', '#dfe3e2', -0.95, 0.95, 2.35, 2.5, -0.85, 0.85); kit.box('metal', '#8f999c', -0.82, -0.8, 0.25, 2.2, -0.45, 0.45); for (const z of [-0.12, 0.12]) kit.box('dark', '#4a5254', -0.83, -0.82, 1.75, 2.05, z - 0.06, z + 0.06);
  I(); col.addPolygon(boxPolyRot(-194.6, -8.9, 0.85, 0.75, 0.12), 2.5);
}

// giochi nel cortile: castello con lo scivolo e altalena
function playground({ kit, col, I, M4 }) {
  kit.base = M4(-184.5, 37.2, 0.3); const GREEN = '#3f8a4a', add = (g, c) => kit.add('matte', g, c);
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) kit.box('matte', GREEN, x - 0.06, x + 0.06, 0, 2.7, z - 0.06, z + 0.06);
  kit.box('matte', '#c98a3a', -0.8, 0.8, 1.15, 1.25, -0.8, 0.8); for (const z of [-0.8, 0.8]) kit.box('matte', '#e0b428', -0.8, 0.8, 1.3, 1.85, z - 0.03, z + 0.03);
  { const g = new THREE.ConeGeometry(1.45, 0.8, 4); g.rotateY(Math.PI / 4); g.translate(0, 3.05, 0); add(g, '#c0282c'); }
  for (const [h, w, y, z, c] of [[0.06, 0.6, 0.68, 0, '#d8312c'], [0.22, 0.05, 0.78, -0.32, '#b82420'], [0.22, 0.05, 0.78, 0.32, '#b82420']]) { const g = new THREE.BoxGeometry(2.5, h, w); g.rotateZ(-0.5); g.translate(1.85, y, z); add(g, c); }
  for (let k = 0; k < 4; k++) kit.box('matte', GREEN, -1.5 + k * 0.18, -1.3 + k * 0.18, 0.2 + k * 0.28, 0.26 + k * 0.28, -0.35, 0.35);
  I(); col.addPolygon(boxPolyRot(-184.5, -37.2, 1.1, 0.9, 0.3), 2.5);
  kit.base = M4(-176.5, 38.5, 0.1); for (const x of [-1.6, 1.6]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6); g.rotateX(s * 0.32); g.translate(x, 1.18, -s * 0.4); add(g, '#3f6fa8'); }
  kit.box('matte', '#3f6fa8', -1.7, 1.7, 2.32, 2.42, -0.05, 0.05); for (const x of [-0.75, 0.75]) { for (const k of [-0.22, 0.22]) kit.box('dark', '#333', x + k - 0.008, x + k + 0.008, 0.5, 2.32, -0.008, 0.008); kit.box('dark', '#1e1e1e', x - 0.24, x + 0.24, 0.46, 0.5, -0.1, 0.1); }
  I(); col.addPolygon(boxPolyRot(-176.5, -38.5, 1.7, 0.5, 0.1), 2);
}
