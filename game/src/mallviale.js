// Viale di servizio fra il centro commerciale e il capannone di palestra e discount (rilievo Street View 2025, foto
// usate solo come riferimento visivo). Dal totem del discount verso sud:
//  - il viale, largo circa 7 m, con la linea bianca di margine sul lato ovest e il cordolo;
//  - sul lato ovest la banchina erbosa col cordolo, il filare di alberi a chioma tonda e i lampioni alti col disco;
//    dietro, nel parcheggio del centro, la fila di stalli su grigliato erboso col muso verso la banchina, la corsia,
//    poi un'altra fila di stalli verso l'ultima aiuola del parcheggio;
//  - sul lato est il parcheggio del capannone: lampioni a sbraccio sul bordo del viale, l'isola allungata col cordolo
//    bianco e la ghiaia, il palo e il paletto rosso; davanti alla palestra gli stalli a pettine (due per disabili, in
//    azzurro col cartello) e il marciapiede; davanti al discount un'altra fila di stalli.
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';

// asse del viale (dati OSM), da nord (totem) a sud
const AXIS = [[834, 700], [835, 696], [838, 673], [844, 629], [846, 616], [853, 565]];
const HW = 3.5; // metà larghezza reale del viale (OSM dice 3,5 in tutto)
// corsia del parcheggio del centro parallela al viale
const AISLE = [[829, 614], [823, 654], [820, 683]];
// fronte ovest del capannone: discount (sud, sporge verso il viale) e palestra (nord)
const DISC = [[866.2, 569.3], [859.5, 618.9]], GYM = [[870.9, 621.2], [864.5, 669.2]];

// punto a distanza s lungo una polilinea, con la tangente
function along(P, s) {
  let a = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], l = Math.hypot(x1 - x0, y1 - y0);
    if (s <= a + l || i === P.length - 2) { const u = (s - a) / l, tx = (x1 - x0) / l, ty = (y1 - y0) / l; return { x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, tx, ty }; }
    a += l;
  }
}
const lenOf = (P) => P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
// punto a distanza s lungo P, spostato di d a destra del verso di percorrenza
const off = (P, s, d) => { const q = along(P, s); return [q.x + q.ty * d, q.y - q.tx * d]; };

export function vialeEst({ kit, col, scene, inBuilding }) {
  const r = mulberry(6151), I = () => { kit.base = new THREE.Matrix4(); };
  const ground = (pts, color, y) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  // fascia fra le distanze d0 e d1 (a destra) lungo P, da s0 a s1
  const band = (P, s0, s1, d0, d1, color, y, step = 2) => {
    const L = [], R = [];
    for (let s = s0; s < s1 + step - 0.01; s += step) { const ss = Math.min(s, s1); L.push(off(P, ss, d0)); R.push(off(P, ss, d1)); }
    ground([...L, ...R.reverse()], color, y);
  };
  // trave lungo P fra le distanze d0 e d1, altezze y0-y1 (cordoli), a tratti
  const bar = (P, s0, s1, d0, d1, y0, y1, color, mat = 'matte', step = 3) => {
    for (let s = s0; s < s1 - 0.01; s += step) {
      const a = off(P, s, 0), b = off(P, Math.min(s + step, s1), 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), th = Math.atan2(b[1] - a[1], b[0] - a[0]);
      kit.base = new THREE.Matrix4().makeRotationY(th).setPosition(a[0], 0, -a[1]);
      kit.box(mat, color, 0, l + 0.01, y0, y1, d0, d1);
    }
    I();
  };
  const lines = [];
  const seg = (a, b, w = 0.1, yy = 0.095) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * w / 2, ny = (b[0] - a[0]) / L * w / 2;
    lines.push(a[0] - nx, yy, -(a[1] - ny), a[0] + nx, yy, -(a[1] + ny), b[0] + nx, yy, -(b[1] + ny), a[0] - nx, yy, -(a[1] - ny), b[0] + nx, yy, -(b[1] + ny), b[0] - nx, yy, -(b[1] - ny));
  };
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#d8d8d4', '#2f55a0', '#1c1c1e', '#9aa0a6', '#f2f2ee', '#6a6e72'];
  const types = ['hatchback', 'compact', 'sedan', 'wagon', 'suv', 'hatchback', 'compact', 'minivan'];
  const parked = (x, y, dx, dy) => { // auto ferma, muso verso (dx, dy)
    if (inBuilding(x, y)) return;
    const m = makeCarModel(carCols[Math.floor(r() * carCols.length)], types[Math.floor(r() * types.length)]), rot = Math.atan2(dx, -dy);
    m.position.set(x, 0.06, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.15, rot), 1.4);
  };
  const discLamp = (x, y) => { // palo alto e sottile col disco piatto (come nel parcheggio del centro)
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    kit.box('matte', '#a9a69d', -0.28, 0.28, 0, 0.35, -0.28, 0.28);
    kit.box('metal', '#a9adb1', -0.12, 0.12, 0.35, 0.95, -0.12, 0.12);
    const p = new THREE.CylinderGeometry(0.06, 0.09, 10.3, 8); p.translate(0, 0.95 + 5.15, 0); kit.add('metal', p, '#a9adb1');
    const g = new THREE.CylinderGeometry(0.62, 0.55, 0.16, 16); g.translate(0, 11.3, 0); kit.add('metal', g, '#c4c7ca');
    const d = new THREE.CylinderGeometry(0.5, 0.5, 0.02, 16); d.translate(0, 11.21, 0); kit.add('glass', d, '#f4f2e6');
    I(); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 11);
  };
  const armLamp = (x, y, ax, ay) => { // palo conico col corpo LED inclinato verso (ax, ay), sul bordo est del viale
    const th = Math.atan2(ay, ax);
    kit.base = new THREE.Matrix4().makeRotationY(th).setPosition(x, 0, -y);
    kit.box('matte', '#a9a69d', -0.3, 0.3, 0, 0.3, -0.3, 0.3);
    const p = new THREE.CylinderGeometry(0.06, 0.11, 9.4, 8); p.translate(0, 0.3 + 4.7, 0); kit.add('metal', p, '#9da2a7');
    kit.box('metal', '#9da2a7', 0, 0.9, 9.55, 9.65, -0.04, 0.04);
    kit.box('metal', '#5f6468', 0.7, 1.45, 9.5, 9.72, -0.17, 0.17); kit.box('glass', '#fffbe8', 0.74, 1.41, 9.48, 9.5, -0.14, 0.14);
    I(); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 9.6);
  };
  const tree = (x, y) => { // acero a chioma tonda, fusto pulito
    addTree('broad', x, -y, 5.6 + r() * 1.2, { w: 0.62 + r() * 0.12, tint: leafTint(r() < 0.5 ? '#5f9a3e' : '#6aa446', 0.7) });
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 3);
  };

  // ---- il viale: asfalto a tutta larghezza, linea di margine a ovest, cordolo a ovest
  const S0 = 10, S1 = 79;                        // tratto fra il totem e lo spigolo del centro (y 690 → 614)
  band(AXIS, 10, 84, -HW, HW, '#5f5d59', 0.055); // niente mezzeria: nelle foto c'è solo il margine ovest
  for (let s = S0; s < 84; s += 2) seg(off(AXIS, s, HW - 0.35), off(AXIS, Math.min(s + 2, 84), HW - 0.35), 0.12);
  // banchina ovest: cordolo, erba, cordolo verso gli stalli
  bar(AXIS, S0, S1, HW, HW + 0.18, 0, 0.16, '#b9b6ae');
  band(AXIS, S0, S1, HW + 0.18, HW + 3.8, '#5d7f38', 0.16);
  bar(AXIS, S0, S1, HW + 3.8, HW + 3.98, 0, 0.16, '#b9b6ae');
  for (let s = S0 + 3.5; s < S1 - 2; s += 7.2) {               // filare di alberi a palla, lampioni ogni tre alberi
    const k = Math.round((s - S0 - 3.5) / 7.2);
    if (k % 3 === 1) { const p = off(AXIS, s, HW + 2.0); discLamp(p[0], p[1]); continue; }
    const p = off(AXIS, s + (r() - 0.5) * 0.6, HW + 2.0); tree(p[0], p[1]);
  }
  // ---- parcheggio del centro lungo la corsia parallela: due file di stalli
  const LS = lenOf(AISLE);
  for (const sd of [1, -1]) {                                     // +1 = verso il viale (est), -1 = verso il centro
    const d0 = 3.0, d1 = 8.0, s0 = 7, s1 = Math.min(LS - 5, 64);
    band(AISLE, s0, s1, sd * d0, sd * d1, sd > 0 ? '#6f7a5a' : '#64625e', 0.07); // grigliato erboso verso il viale
    if (sd > 0) for (let s = s0 + 0.5; s < s1; s += 0.6) seg(off(AISLE, s, d0 + 0.1), off(AISLE, s, d1 - 0.1), 0.06, 0.085); // giunti del grigliato
    for (let s = s0; s <= s1 + 0.01; s += 2.5) seg(off(AISLE, s, sd * d0), off(AISLE, s, sd * d1));
    for (let s = s0; s + 2.5 <= s1 + 0.01; s += 2.5) if (r() < 0.72) {
      const p = off(AISLE, s + 1.25, sd * 5.6), q = along(AISLE, s + 1.25), n = [q.ty * sd, -q.tx * sd]; // muso lontano dalla corsia
      parked(p[0], p[1], n[0], n[1]);
    }
  }
  // ---- lato est: parcheggio del capannone
  // lampioni a sbraccio sul bordo est del viale, col corpo verso il viale
  for (const s of [14, 38, 62, 86]) { const p = off(AXIS, s, -HW - 0.7), q = along(AXIS, s); armLamp(p[0], p[1], q.ty, -q.tx); }
  // isola allungata: cordolo bianco, ghiaia, palo grigio e paletto rosso
  {
    const c = [850.1, 648.5], th = Math.atan2(-17, 2.2), M = new THREE.Matrix4().makeRotationY(th).setPosition(c[0], 0, -c[1]); kit.base = M; // allungata nord-sud
    kit.box('matte', '#e9e8e2', -4.6, 4.6, 0, 0.16, -1.0, 1.0);
    kit.box('matte', '#cfc9bb', -4.4, 4.4, 0.16, 0.2, -0.8, 0.8);
    for (let i = 0; i < 26; i++) kit.box('matte', ['#bdb6a6', '#d8d2c4', '#a39c8c'][i % 3], -4.2 + r() * 8.2, -4.2 + r() * 8.2 + 0.25, 0.19, 0.23, -0.7 + r() * 1.2, -0.7 + r() * 1.2 + 0.2);
    for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(1.0, 1.0, 0.16, 16, 1, false, sx < 0 ? 0 : Math.PI, Math.PI); g.translate(sx * 4.6, 0.08, 0); kit.add('matte', g, '#e9e8e2'); }
    { const g = new THREE.CylinderGeometry(0.09, 0.12, 9.5, 8); g.translate(0, 4.75, 0); kit.add('metal', g, '#a3a8ad'); }
    { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8); g.translate(-5.2, 0.45, 0); kit.add('matte', g, '#c22a22'); kit.box('matte', '#f2f2ee', -5.27, -5.13, 0.62, 0.7, -0.07, 0.07); }
    I(); col.addPolygon(boxPolyRot(c[0], -c[1], 4.6, 1.0, th), 0.2); col.addPolygon(boxPolyRot(c[0], -c[1], 0.15, 0.15, 0), 9.5);
  }
  // davanti alla palestra: marciapiede, stalli a pettine perpendicolari al fronte, due posti azzurri per disabili
  const frontRow = (F, n0, n1, from, to, step, disabled = []) => {
    const L = Math.hypot(F[1][0] - F[0][0], F[1][1] - F[0][1]), t = [(F[1][0] - F[0][0]) / L, (F[1][1] - F[0][1]) / L], n = [-t[1], t[0]]; // n: verso ovest (fuori dal capannone)
    const P = (u, d) => [F[0][0] + t[0] * u + n[0] * d, F[0][1] + t[1] * u + n[1] * d];
    ground([P(from - 1, 0), P(to + 1, 0), P(to + 1, n0), P(from - 1, n0)], '#a8a49a', 0.12); // marciapiede
    for (let u = from; u <= to + 0.01; u += step) seg(P(u, n0), P(u, n1));
    seg(P(from, n1), P(to, n1));
    let k = 0;
    for (let u = from; u + step <= to + 0.01; u += step, k++) {
      if (disabled.includes(k)) {
        ground([P(u + 0.1, n0 + 0.1), P(u + step - 0.1, n0 + 0.1), P(u + step - 0.1, n1 - 0.1), P(u + 0.1, n1 - 0.1)], '#2f6fb3', 0.09);
        const s = P(u + 0.4, n0 - 0.4); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(-n[1], n[0])).setPosition(s[0], 0, -s[1]);
        kit.box('metal', '#9aa0a5', -0.03, 0.03, 0, 2.2, -0.03, 0.03); kit.box('matte', '#1f5aa6', -0.02, 0.02, 1.55, 2.15, -0.25, 0.25); kit.box('matte', '#f2f2ee', -0.025, 0.025, 1.6, 2.1, -0.2, 0.2);
        I(); continue;
      }
      if (r() < 0.75) { const p = P(u + step / 2, (n0 + n1) / 2 + 0.3); parked(p[0], p[1], -n[0], -n[1]); }
    }
  };
  frontRow(GYM, 2.2, 7.2, 3, 45.5, 2.5, [15, 16]);
  frontRow(DISC, 2.4, 7.4, 6, 46, 2.5);
  // fila centrale fra il viale e l'isola, col muso verso est
  {
    const A = [847.7, 661], B = [852.4, 624], L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-t[1], t[0]];
    for (let u = 0; u <= L - 2.4; u += 2.5) {
      const a = [A[0] + t[0] * u, A[1] + t[1] * u]; if (Math.abs(u - 12.6) < 5.6) continue;           // spazio dell'isola
      seg(a, [a[0] + n[0] * 5, a[1] + n[1] * 5]);
      if (r() < 0.45) parked(a[0] + t[0] * 1.25 + n[0] * 2.6, a[1] + t[1] * 1.25 + n[1] * 2.6, n[0], n[1]);
    }
  }
  if (lines.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  }
}
