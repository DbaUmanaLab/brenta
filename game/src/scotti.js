// Perimetro del parco di Villa Gallarati Scotti (rilievo Street View 2025-04 e ortofoto). Coordinate "dati": x est, y nord;
// mondo = (x, quota, -y). Il cancello con le statue, le ali e la villa restano in viachiesa.js; qui:
//  - la strada bianca dell'ingresso: dal cancello su via Marconi sale dritta verso nord lungo il lato ovest del parco, fra due
//    filari di cipressi, poi piega verso il piazzale della villa;
//  - lungo via M. Cittadella Vigodarzere le siepi di bosso potate "a nuvola" (cupole accostate) col filare fitto di cipressi dietro,
//    e oltre la strada bianca il secondo filare più rado, la siepe bassa e il campo arato;
//  - ai lati del cancello: le cupole che girano l'angolo, la macchia di arbusti verso est;
//  - lungo via Marconi fino a via Regia Postale la siepe alta rasata a foglia fine sul ciglio erboso;
//  - lungo via Regia Postale la siepe di carpino giovane coi tutori;
//  - gli alberi isolati nel prato come nell'ortofoto (il grande albero, il faggio rosso, i cipressini).
import * as THREE from 'three';
import { mulberry, boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';

// ---- linee rilevate
const MARC = [[271, 233], [289, 249], [342, 297], [354, 308], [378, 328], [393, 342], [413, 361], [428, 374], [440, 385], [449, 393]]; // via Marconi (OSM) da ovest
const POST = [[449, 393], [444, 410], [438, 430], [429, 486], [423, 531]]; // via Regia Postale (OSM) verso nord
const CITT = [[248, 361], [255, 347], [258, 326], [261, 304], [265, 275], [270, 240], [271, 233]]; // via Cittadella Vigodarzere (OSM), y crescente all'inverso
// strada bianca: dal cancello (asse del portale di viachiesa.js) verso nord, poi al piazzale della villa
const SB = [[279.9, 254.3], [244.5, 470], [242.6, 492], [243.2, 505], [247, 512.5], [258, 518.5], [274, 525.5], [283, 527]];
const SB_W = 4.6;
const G = [279.9, 254.0], GT = [0.748, 0.664], GN = [-0.664, 0.748]; // centro del cancello, direzione di via Marconi, normale verso il parco

const lerpY = (pts, y) => { // x della polilinea alla quota y (pts monotoni in y)
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; if ((y - ay) * (y - by) <= 0 && ay !== by) return ax + (bx - ax) * (y - ay) / (by - ay); }
  return y < Math.min(...pts.map((p) => p[1])) ? pts.reduce((a, b) => (a[1] < b[1] ? a : b))[0] : pts.reduce((a, b) => (a[1] > b[1] ? a : b))[0];
};
const SBx = (y) => lerpY(SB.slice(0, 2), y);
const cittX = (y) => lerpY(CITT, y);
// polilinea spostata a sinistra (d > 0) con giunti a mitra
const offsetLine = (pts, d) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
  const n1 = i > 0 ? norm(pts[i - 1], p) : norm(p, b), n2 = i < pts.length - 1 ? norm(p, pts[i + 1]) : norm(a, p);
  const m = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...m), k = d / Math.max(0.5, (m[0] * n1[0] + m[1] * n1[1]) / l);
  return [p[0] + m[0] / l * k, p[1] + m[1] / l * k];
});
function norm(a, b) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }
// intersezione di due rette p + u·d
const cross = (p, d, q, e) => { const den = d[0] * e[1] - d[1] * e[0], t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; };
// taglia una polilinea fra due punti (proiettati sulla polilinea)
function clip(pts, A, B) {
  const proj = (P) => { let best = { d: Infinity }; let s0 = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.max(0, Math.min(1, ((P[0] - a[0]) * (b[0] - a[0]) + (P[1] - a[1]) * (b[1] - a[1])) / (L * L))), q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], d = Math.hypot(P[0] - q[0], P[1] - q[1]); if (d < best.d) best = { d, s: s0 + u * L }; s0 += L; } return best.s; };
  const s0 = proj(A), s1 = proj(B), out = []; let s = 0;
  const at = (t) => { let acc = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= t) { const u = (t - acc) / L; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; } acc += L; } return pts[pts.length - 1]; };
  out.push(at(s0)); for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (s > s0 && s < s1) out.push(pts[i]); } out.push(at(s1));
  return out;
}

export function buildScottiPerimeter({ kit, scene, col, canvasTex }) {
  const r = mulberry(4471);
  const I0 = () => { kit.base = new THREE.Matrix4(); };
  const M4 = (x, y, rot = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  const lineCol = (a, b, t, h) => col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, t, Math.atan2(b[1] - a[1], b[0] - a[0])), h);
  const postCol = (p, hx, h) => col.addPolygon(boxPolyRot(p[0], -p[1], hx, hx, 0), h);

  // ---- siepe rasata lungo una polilinea (tratti di ~2,8 m)
  const hedgeLine = (pts, kind, H, D, { stakes = false, jitter = 0.06 } = {}) => {
    for (let i = 1; i < pts.length; i++) {
      const P = pts[i - 1], Q = pts[i], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (L < 0.2) continue;
      const k = Math.max(1, Math.ceil(L / 2.8)), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]);
      for (let j = 0; j < k; j++) { const t = (j + 0.5) / k; kit.base = M4(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, rot); const l = L / k / 2 + 0.06; hedgeBox(kit, -l, l, 0, H * (1 - jitter + r() * jitter * 2), -D / 2, D / 2, kind, { ends: [i === 1 && j === 0, i === pts.length - 1 && j === k - 1] }); }
      if (stakes) { kit.base = M4(P[0], P[1], rot); for (let x = 0.6; x < L; x += 1.5) kit.box('matte', '#8a7458', x - 0.02, x + 0.02, 0, 1.75, D / 2 + 0.06, D / 2 + 0.1); kit.box('metal', '#6a6a66', 0, L, 1.45, 1.47, D / 2 + 0.08, D / 2 + 0.09); }
      I0(); lineCol(P, Q, D / 2, 2.2);
    }
  };
  // ---- cupola di siepe potata (gradoni ruotati)
  const dome = (p, R, H, kind = 'box') => { for (const [h0, h1, k, a] of [[0, 0.52, 1, 0.2], [0.4, 0.84, 0.82, 0.98], [0.72, 1, 0.52, 0.55]]) { kit.base = M4(p[0], p[1], a + r() * 0.4); const w = R * k; hedgeBox(kit, -w, w, H * h0, H * h1, -w, w, kind, { ends: [true, true] }); } I0(); };
  // ---- cipresso: colonna stretta e fitta, scura
  const cypress = (x, y, h) => { const z = -y, R = 0.62 + r() * 0.22, N = Math.round(h / 0.55), C = ['#26381f', '#2d4325', '#33492a', '#22331c'];
    const t0 = new THREE.CylinderGeometry(0.09, 0.15, h * 0.3, 6); t0.translate(x, h * 0.15, z); kit.add('matte', t0, '#4a3c30');
    for (let k = 0; k < N; k++) { const t = k / (N - 1), yy = h * (0.08 + 0.88 * t), rr = R * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.14 + 0.86 * t)), 0.75) * (t > 0.68 ? 1 - (t - 0.68) * 1.7 : 1);
      for (let j = 0; j < 3; j++) { const a = j * 2.1 + r(), g = new THREE.IcosahedronGeometry(Math.max(0.14, rr * (0.6 + r() * 0.2)), 0); g.scale(1, 1.7, 1); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr * 0.4, yy + (r() - 0.5) * 0.3, z + Math.sin(a) * rr * 0.4); kit.add('leaf', g, C[(k + j) % 4]); } }
    postCol([x, y], 0.3, 3); };

  // =========================================================== strada bianca
  {
    const tex = canvasTex(256, 512, (g, w, h) => { // larghezza intera della strada (u) × 4 m (v)
      let s = 91; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      g.fillStyle = '#c4bcab'; g.fillRect(0, 0, w, h);
      for (const u of [0.27, 0.73]) { const gr = g.createLinearGradient((u - 0.1) * w, 0, (u + 0.1) * w, 0); gr.addColorStop(0, 'rgba(150,138,118,0)'); gr.addColorStop(0.5, 'rgba(150,138,118,0.35)'); gr.addColorStop(1, 'rgba(150,138,118,0)'); g.fillStyle = gr; g.fillRect((u - 0.1) * w, 0, 0.2 * w, h); }
      for (let k = 0; k < 5200; k++) { const v = 165 + q() * 60; g.fillStyle = `rgba(${v},${v - 6},${v - 18},${0.5 + q() * 0.5})`; g.beginPath(); g.ellipse(q() * w, q() * h, 0.8 + q() * 2, 0.6 + q() * 1.5, q() * 3, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgba(96,120,60,0.55)'; for (let k = 0; k < 260; k++) { const u = q() < 0.5 ? q() * 0.07 : 1 - q() * 0.07; g.fillRect(u * w, q() * h, 1.5, 3 + q() * 5); } // erba sui bordi
      for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(110,130,70,0.5)'; g.fillRect(0.49 * w + (q() - 0.5) * 18, q() * h, 1.5, 3 + q() * 4); } // erba fra le tracce
    }, true);
    // nastro: u attraverso, v lungo (in metri / 4)
    const pts = []; for (let i = 1; i < SB.length; i++) { const a = SB[i - 1], b = SB[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 3)); for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const pos = [], uv = [], idx = []; let v = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = norm(a, b); if (i > 0) v += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 4;
      for (const sgn of [-1, 1]) { pos.push(pts[i][0] + n[0] * sgn * SB_W / 2, 0.045, -(pts[i][1] + n[1] * sgn * SB_W / 2)); uv.push(sgn < 0 ? 0 : 1, v); }
      if (i > 0) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 })); m.receiveShadow = true; scene.add(m);
    // piazzale di ghiaia davanti al cancello, fino al ciglio di via Marconi
    const at = (a, d) => [G[0] + GT[0] * a + GN[0] * d, G[1] + GT[1] * a + GN[1] * d];
    const ap = [at(-4.6, 0.1), at(4.6, 0.1), at(5.6, -4.6), at(-6.2, -4.6)];
    const ag = new THREE.ShapeGeometry(new THREE.Shape(ap.map(([x, y]) => new THREE.Vector2(x, y)))), au = ag.attributes.uv, apos = ag.attributes.position;
    for (let i = 0; i < au.count; i++) au.setXY(i, apos.getX(i) / 4.6, apos.getY(i) / 4); ag.rotateX(-Math.PI / 2); ag.translate(0, 0.05, 0);
    const am = new THREE.Mesh(ag, m.material); am.receiveShadow = true; scene.add(am);
  }

  // =========================================================== lato di via Cittadella: cupole di bosso, cipressi, la siepe bassa e il campo arato
  const hedgeX = (y) => Math.min(cittX(y) + 4.35 + Math.max(0, y - 338) * 0.12, SBx(y) - 5.6); // alla curva verso ovest si scosta dal ciglio // a ridosso del ciglio, poi (dove la strada piega a ovest) a fianco della strada bianca
  // cupole accostate, irregolari, dal cancello all'angolo e poi verso nord
  {
    const WW = [G[0] - GT[0] * 4.6, G[1] - GT[1] * 4.6], CO = [hedgeX(247), 247];
    for (let t = 0; t < 1.001; t += 1 / 3) dome([WW[0] + (CO[0] - WW[0]) * t + GN[0] * 1.0, WW[1] + (CO[1] - WW[1]) * t + GN[1] * 1.0], 1.15 + r() * 0.25, 2.1 + r() * 0.4);
    let y = 249.5;
    while (y < 466) { const R = 1.1 + r() * 0.35; dome([hedgeX(y) + (r() - 0.5) * 0.25, y], R, 1.9 + r() * 0.6); y += R * 1.75; }
    for (let y0 = 247; y0 < 466; y0 += 6) lineCol([hedgeX(y0), y0], [hedgeX(Math.min(466, y0 + 6)), Math.min(466, y0 + 6)], 1.0, 2);
  }
  // filare fitto di cipressi fra le cupole e la strada bianca; filare rado sul lato est
  for (let y = 251; y < 468; y += 6.2 + r() * 0.8) { const x = (hedgeX(y) + 1.3 + SBx(y) - SB_W / 2) / 2; cypress(x + (r() - 0.5) * 0.2, y, 10.5 + r() * 2.5); }
  for (let y = 262; y < 468; y += 9.2 + r() * 0.8) cypress(SBx(y) + SB_W / 2 + 1.1, y, 9.5 + r() * 2.5);
  // siepe bassa lungo il lato est della strada bianca (foto da via Cittadella)
  { const pts = []; for (let y = 266; y <= 345; y += 8) pts.push([SBx(y) + SB_W / 2 + 2.6, y]); hedgeLine(pts, 'box', 1.15, 0.75, { jitter: 0.03 }); }
  // campo arato oltre la siepe bassa
  {
    const tex = canvasTex(256, 256, (g, w, h) => { let s = 7; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      g.fillStyle = '#7a644a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) { const x = (i + 0.5) * w / 12; const gr = g.createLinearGradient(x - w / 24, 0, x + w / 24, 0); gr.addColorStop(0, 'rgba(60,46,32,0.55)'); gr.addColorStop(0.5, 'rgba(150,126,96,0.45)'); gr.addColorStop(1, 'rgba(60,46,32,0.55)'); g.fillStyle = gr; g.fillRect(x - w / 24, 0, w / 12, h); }
      for (let k = 0; k < 2500; k++) { const v = 70 + q() * 70; g.fillStyle = `rgba(${v + 20},${v},${v - 20},0.5)`; g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); }
      g.fillStyle = 'rgba(100,130,60,0.5)'; for (let k = 0; k < 120; k++) g.fillRect(q() * w, q() * h, 2, 3); }, true);
    const P = [[286.4, 258.7], [314.3, 283.7], [SBx(350) + 40, 350], [SBx(350) + 7.2, 350]]; // a sud si ferma a 9 m da via Marconi, dietro la siepe
    const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y)))), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 9, p.getY(i) / 9); g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })); m.receiveShadow = true; scene.add(m);
  }

  // =========================================================== via Marconi: arbusti a est del cancello, poi la siepe alta rasata fino a via Regia Postale
  const MH = offsetLine(MARC, 6.75), PH = offsetLine(POST, 4.3); // POST va verso nord: sinistra = ovest (lato del parco)
  const C = cross(MH[MH.length - 2], [MH[MH.length - 1][0] - MH[MH.length - 2][0], MH[MH.length - 1][1] - MH[MH.length - 2][1]], PH[0], [PH[1][0] - PH[0][0], PH[1][1] - PH[0][1]]);
  {
    const EE = [G[0] + GT[0] * 4.6, G[1] + GT[1] * 4.6], S0 = clip(MH, [291, 260], [291, 260])[0];
    for (let t = 0.12; t < 1; t += 0.2) { const p = [EE[0] + (S0[0] - EE[0]) * t, EE[1] + (S0[1] - EE[1]) * t]; dome([p[0] + GN[0] * 1.0, p[1] + GN[1] * 1.0], 1.2 + r() * 0.4, 2.3 + r() * 0.5, t < 0.5 ? 'laurel' : 'photinia'); }
    lineCol(EE, S0, 1.0, 2.2);
    { const p = [EE[0] + (S0[0] - EE[0]) * 0.55 + GN[0] * 2.6, EE[1] + (S0[1] - EE[1]) * 0.55 + GN[1] * 2.6]; cypress(p[0], p[1], 10); cypress(p[0] + GT[0] * 4, p[1] + GT[1] * 4 + 1, 11); }
    hedgeLine(clip(MH, S0, C), 'box', 3.4, 1.15);
  }
  // via Regia Postale: carpino giovane coi tutori nel primo tratto, poi siepe cresciuta
  { const ph = clip(PH, C, [PH[PH.length - 1][0], 524]), split = clip(PH, C, [441, 428]); hedgeLine(split, 'box', 3.0, 0.9, { stakes: true }); hedgeLine(clip(PH, split[split.length - 1], [PH[PH.length - 1][0], 524]), 'box', 3.2, 1.0); void ph; }

  // =========================================================== alberi isolati nel prato (ortofoto)
  addTree('broad', 311, -413, 13, { w: 1.5, tint: leafTint('#6a8a3e', 0.66) }); postCol([311, 413], 0.4, 4);
  addTree('broad', 374, -496, 14, { w: 1.45, tint: leafTint('#7a3a2e', 0.45) }); postCol([374, 496], 0.4, 4); // faggio rosso
  for (const [x, y, h] of [[404, 415, 8], [391.6, 487.5, 7]]) cypress(x, y, h);
  for (const [x, y] of [[332.5, 487.5], [410.5, 506]]) { addTree('fir', x, -y, 7, { tint: leafTint('#3e5a34', 0.6), w: 0.7 }); postCol([x, y], 0.3, 3); }
  I0();
}
