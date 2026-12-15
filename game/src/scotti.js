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
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
  buildScottiNord({ kit, scene, col, canvasTex, cypress, hedgeLine, dome, lineCol, postCol, r });
}

// ======================================================================================================================
// Lato nord-est del parco: la stradina (ramo nord di via Regia Postale) fino a via Decumana e via Decumana verso ovest.
// Vecchio muro di cinta in ciottoli di fiume allettati nella calce, con corsi e rattoppi di mattoni, copertina di malta arrotondata,
// pilastri in mattoni lungo la stradina, edera; dietro il bosco di carpini, faggi e tigli col tappeto di aglio orsino; la radura a
// prato a nord della villa. La cappella neogotica (viachiesa.js) ha davanti il cancello antico in ferro battuto fra due pilastri in
// mattoni che la separa dalla strada; nella mappa la stradina le passava addosso: parte più a est, come nell'ortofoto.
const LANE = [[402.7, 527.2], [399.6, 532.0], [394.2, 546.0], [386.5, 574.6], [380.5, 622.2], [372.5, 685.7], [367.3, 726.0], [363.8, 769.5]];
const DECU = [[363.8, 769.5], [354, 768], [334, 765], [292, 756], [185, 728]];
const CLEARING = [[268, 572], [338, 572], [346, 600], [338, 632], [300, 641], [268, 634], [261, 600]];
const offL = (pts, d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d]; });
const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
// linee dei muri: a sinistra (ovest) della stradina verso nord, a sinistra (sud) di via Decumana verso ovest
const WALL_D = 3.3;
const laneWall = () => offL(LANE.slice(1), WALL_D);
const decuWall = () => { const P = offL(DECU, WALL_D); const out = []; for (const p of P) { out.push(p); if (p[0] < 200) break; } const a = out[out.length - 2], b = out[out.length - 1], t = (200 - a[0]) / (b[0] - a[0]); out[out.length - 1] = [200, a[1] + (b[1] - a[1]) * t]; return out; };
const woodsPoly = () => { const L = offL(LANE.slice(1), 4.2).reverse(), D = offL(DECU, 4.2).filter((p) => p[0] > 203); // da nord verso sud lungo la stradina... 
  return [...D.reverse().map((p) => p), ...L.slice(1), [372, 541], [345, 556], [330, 566], [262, 566], [250, 556], [238, 552], [232, 600], [222, 660], [212, 700], [205, 731]]; };

export function prepareScotti(map) {
  const r = map.roads.find((o) => o.name === 'Via Regia Postale' && o.pts.some((p) => Math.hypot(p[0] - 392.5, p[1] - 529.5) < 0.3));
  if (r) { const i = r.pts.findIndex((p) => Math.hypot(p[0] - 392.5, p[1] - 529.5) < 0.3); r.pts.splice(i, 1, [399.6, 532.0], [394.2, 546.0]); }
  const W = woodsPoly();
  map.areas.push({ k: 'wood', poly: W, holes: [CLEARING] }, { k: 'grass', poly: CLEARING.map((p) => [...p]) });
}

function buildScottiNord({ kit, scene, col, canvasTex, cypress, hedgeLine, dome, lineCol, postCol, r }) {
  const I0 = () => { kit.base = new THREE.Matrix4(); };
  const M4 = (x, y, rot = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  // ---- tessiture del muro (4 m × 2 m): ciottoli nella calce, corsi di mattoni, rattoppi d'intonaco; variante coi mattoni a vista
  const wallTex = (seed, bricky) => canvasTex(1024, 512, (g, w, h) => {
    let s = seed; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647), PX = 256; // px per metro
    g.fillStyle = '#bdb8aa'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(${110 + q() * 60},${105 + q() * 55},${95 + q() * 45},0.25)`; g.fillRect(q() * w, q() * h, 2 + q() * 5, 2 + q() * 4); }
    const brickRow = (y0, rows, x0 = 0, x1 = w) => { for (let rr = 0; rr < rows; rr++) { const y = y0 + rr * 17; for (let x = x0 - (rr % 2) * 30; x < x1; x += 62) { const c = 120 + q() * 45; g.fillStyle = `rgba(${c + 30},${c * 0.68},${c * 0.55},0.82)`; g.fillRect(x + 2, y + 2, 58, 13); } } };
    // corsi di ciottoli
    for (let y = 8; y < h - 10; y += 34 + q() * 8) for (let x = -20; x < w + 20; x += 34 + q() * 20) {
      const rx = 14 + q() * 12, ry = 9 + q() * 7, v = q(), c = v < 0.45 ? [188, 186, 178] : v < 0.75 ? [150, 146, 136] : v < 0.9 ? [138, 122, 104] : [102, 104, 100], j = (q() - 0.5) * 30;
      g.fillStyle = `rgb(${c[0] + j},${c[1] + j},${c[2] + j})`; g.beginPath(); g.ellipse(x, y + (q() - 0.5) * 10, rx, ry, (q() - 0.5) * 0.6, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.3, rx * 0.45, ry * 0.35, 0, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(60,56,50,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0.2, 3.0); g.stroke(); }
    // corsi di mattoni (ricorsi orizzontali) e rattoppi
    for (const yy of [0.62, 1.3]) brickRow(h - yy * PX, 1);
    for (let k = 0; k < (bricky ? 4 : 1); k++) { const x0 = q() * w, x1 = x0 + 80 + q() * (bricky ? 300 : 120), y0 = q() * h * 0.7; brickRow(y0, 2 + Math.floor(q() * (bricky ? 6 : 3)), x0, x1); }
    // rattoppi di calce chiara, soprattutto in alto
    for (let k = 0; k < 9; k++) { const x = q() * w, y = q() < 0.6 ? q() * h * 0.35 : q() * h, rx = 40 + q() * 160, ry = 20 + q() * 70; g.fillStyle = `rgba(${214 + q() * 18},${210 + q() * 18},${200 + q() * 18},${0.45 + q() * 0.35})`; g.beginPath(); g.ellipse(x, y, rx, ry, q(), 0, 6.3); g.fill(); }
    // muschio e sporco alla base, colature dalla copertina
    let gr = g.createLinearGradient(0, h, 0, h - 0.5 * PX); gr.addColorStop(0, 'rgba(70,80,50,0.55)'); gr.addColorStop(1, 'rgba(70,80,50,0)'); g.fillStyle = gr; g.fillRect(0, h - 0.5 * PX, w, 0.5 * PX);
    for (let k = 0; k < 40; k++) { const x = q() * w, l = 20 + q() * 120; gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(60,62,48,0.35)'); gr.addColorStop(1, 'rgba(60,62,48,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + q() * 14, l); }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(${80 + q() * 30},${110 + q() * 30},${50},0.5)`; g.beginPath(); g.ellipse(q() * w, q() * 26, 10 + q() * 30, 4 + q() * 10, 0, 0, 6.3); g.fill(); }
  }, true);
  const T1 = wallTex(311, false), T2 = wallTex(733, true);
  const capTex = canvasTex(256, 64, (g, w, h) => { let s = 5; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = '#c4c0b4'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 400; k++) { const v = 150 + q() * 80; g.fillStyle = `rgba(${v},${v},${v - 10},0.5)`; g.fillRect(q() * w, q() * h, 2 + q() * 4, 2 + q() * 3); }
    for (let k = 0; k < 25; k++) { g.fillStyle = `rgba(${80 + q() * 30},${96 + q() * 30},62,0.35)`; g.beginPath(); g.ellipse(q() * w, q() * h, 6 + q() * 20, 3 + q() * 8, 0, 0, 6.3); g.fill(); }
    for (let k = 0; k < 3; k++) { const x = q() * w; g.fillStyle = 'rgba(150,100,82,0.35)'; g.fillRect(x, 0, 14 + q() * 30, h); } }, true);
  const geo = { 1: [], 2: [], cap: [] };
  const wallSeg = (P, Q, H, t = 0.45, variant = 1) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (L < 0.05) return; const rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]);
    const g = new THREE.BoxGeometry(L, H + 0.1, t), uv = g.attributes.uv, off = r() * 4; // gruppi: px nx py ny pz nz, 4 vertici ciascuno
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i);
      if (f >= 4) uv.setXY(i, (u * L + off) / 4, (v * (H + 0.1)) / 2); else if (f < 2) uv.setXY(i, u * t / 4, (v * (H + 0.1)) / 2); else uv.setXY(i, (u * L) / 4, (v * t) / 4); }
    g.translate(0, (H + 0.1) / 2 - 0.1, 0); g.rotateY(rot); g.translate((P[0] + Q[0]) / 2, 0, -(P[1] + Q[1]) / 2); geo[variant].push(g);
    const c = new THREE.CylinderGeometry(t / 2 + 0.04, t / 2 + 0.04, L + 0.02, 8, 1, false, 0, Math.PI); c.scale(1, 1, 0.75); c.rotateZ(Math.PI / 2);
    const cu = c.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getY(i) * L / 1.5, cu.getX(i));
    c.translate(0, H, 0); c.rotateY(rot); c.translate((P[0] + Q[0]) / 2, 0, -(P[1] + Q[1]) / 2); geo.cap.push(c);
    lineCol(P, Q, t / 2 + 0.05, H + 0.2); };
  // muro lungo una polilinea, a tratti di ~3 m con l'altezza che ondeggia; pilastri in mattoni ogni ~step m
  const BRK = '#a86e58';
  const pier = (p, rot, H, { quoins = true } = {}) => { kit.base = M4(p[0], p[1], rot); kit.box('matte', BRK, -0.32, 0.32, -0.1, H + 0.12, -0.36, 0.36);
    if (quoins) for (let y = 0.1; y < H; y += 0.42) kit.box('matte', '#96604c', -0.34, 0.34, y, y + 0.2, -0.38, 0.38);
    kit.box('matte', '#d8d3c6', -0.38, 0.38, H + 0.12, H + 0.22, -0.42, 0.42); I0(); col.addPolygon(boxPolyRot(p[0], -p[1], 0.36, 0.4, rot), H + 0.3); };
  const runWall = (pts, { H0 = 1.9, step = 0, bricky = 0.3 } = {}) => {
    let acc = 0, next = step || 1e9;
    for (let i = 1; i < pts.length; i++) { const P = pts[i - 1], Q = pts[i], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.max(1, Math.ceil(L / 3.2)), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]);
      for (let k = 0; k < n; k++) { const a = [P[0] + (Q[0] - P[0]) * k / n, P[1] + (Q[1] - P[1]) * k / n], b = [P[0] + (Q[0] - P[0]) * (k + 1) / n, P[1] + (Q[1] - P[1]) * (k + 1) / n];
        wallSeg(a, b, H0 + (r() - 0.5) * 0.16, 0.45, r() < bricky ? 2 : 1); acc += L / n;
        if (acc > next) { next += step + (r() - 0.5) * 2; pier(b, rot, H0 + 0.05); }
        if (r() < 0.12) { kit.base = M4((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rot); const l = L / n / 2 * (0.5 + r() * 0.5); hedgeBox(kit, -l, l, H0 - 0.5 - r() * 0.6, H0 + 0.35, -0.4, 0.4, 'ivy', { ends: [true, true] }); I0(); } } } // edera
  };
  const LW = laneWall(), DW = decuWall();
  // la stradina: dal pilastro nord del cancello della cappella fino all'angolo; l'ultimo punto è lo spigolo con via Decumana
  const corner = (() => { const a = LW[LW.length - 2], b = LW[LW.length - 1], c = DW[0], d = DW[1]; const e = [b[0] - a[0], b[1] - a[1]], f = [d[0] - c[0], d[1] - c[1]], den = e[0] * f[1] - e[1] * f[0], t = ((c[0] - a[0]) * f[1] - (c[1] - a[1]) * f[0]) / den; return [a[0] + e[0] * t, a[1] + e[1] * t]; })();
  const lane = [...LW.slice(0, -1), corner], decu = [corner, ...DW.slice(1)];
  runWall(lane, { H0: 1.95, step: 11, bricky: 0.4 });
  runWall(decu, { H0: 1.8, step: 0, bricky: 0.15 });
  pier(corner, Math.atan2(lane[lane.length - 1][1] - lane[lane.length - 2][1], lane[lane.length - 1][0] - lane[lane.length - 2][0]), 2.0);
  { // delineatore a frecce bianche e nere sullo spigolo, verso via Decumana
    const tex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let k = -1; k < 6; k++) { g.beginPath(); g.moveTo(0, k * 26); g.lineTo(w / 2, k * 26 + 18); g.lineTo(w, k * 26); g.lineTo(w, k * 26 + 12); g.lineTo(w / 2, k * 26 + 30); g.lineTo(0, k * 26 + 12); g.fill(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); const d = [DECU[0][0] - corner[0], DECU[0][1] - corner[1]], l = Math.hypot(...d);
    m.position.set(corner[0] + d[0] / l * 0.39, 1.25, -(corner[1] + d[1] / l * 0.39)); m.rotation.y = Math.atan2(d[0], d[1]); scene.add(m); }
  const mk = (list, map, rough = 1) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ map, roughness: rough })); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  mk(geo[1], T1); mk(geo[2], T2); mk(geo.cap, capTex);
  // rete coi paletti dietro il muro nel tratto centrale della stradina
  { const F = offL(LANE.slice(3, 7), WALL_D + 0.8); for (let i = 1; i < F.length; i++) { const P = F[i - 1], Q = F[i], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]); kit.base = M4(P[0], P[1], rot);
      for (let x = 0; x < L; x += 3) kit.box('metal', '#9aa0a3', x - 0.025, x + 0.025, 0, 2.7, -0.025, 0.025); for (const y of [1.4, 2.0, 2.6]) kit.box('metal', '#b4b8ba', 0, L, y, y + 0.012, -0.006, 0.006); I0(); } }

  // =========================================================== bosco del parco
  {
    const W = woodsPoly(), keep = [[262, 560], [262, 537], [258, 585], [345, 540], [352, 570], [338, 595], [300, 600], [318, 612], [282, 612], [275, 505], [352, 515], [290, 585], [380, 560], [330, 588]];
    const GR = ['#5f8f3a', '#6a9a3c', '#4f7f32', '#76a244', '#58873a', '#668c3e'];
    const nearWall = (x, y) => [...lane, ...decu].some((p) => Math.hypot(p[0] - x, p[1] - y) < 2.2) || (x > 378 && y < 545); // non nel recinto della cappella
    let n = 0;
    for (let gx = 200; gx < 392; gx += 9.2) for (let gy = 540; gy < 772; gy += 9.2) {
      const x = gx + (r() - 0.5) * 7, y = gy + (r() - 0.5) * 7;
      if (!inP(W, x, y) || inP(CLEARING, x, y) || keep.some(([a, b]) => Math.hypot(a - x, b - y) < 7) || nearWall(x, y)) continue;
      const v = r(); n++;
      if (v < 0.66) addTree('broad', x, -y, 15 + r() * 9, { w: 0.85 + r() * 0.4, tint: leafTint(GR[Math.floor(r() * GR.length)], 0.6 + r() * 0.12) });
      else if (v < 0.8) addTree('aspen', x, -y, 19 + r() * 7, { w: 0.6 + r() * 0.3, tint: leafTint('#6f9a3e', 0.66) });
      else if (v < 0.86) addTree('broad', x, -y, 14 + r() * 6, { w: 1.0, tint: leafTint(r() < 0.5 ? '#9a8a3a' : '#7a4a32', 0.55) }); // chiome già ramate (ortofoto d'autunno)
      else if (v < 0.93) addTree('fir', x, -y, 14 + r() * 8, { w: 0.8, tint: leafTint('#3a5634', 0.55) });
      else addTree('bush', x, -y, 3 + r() * 2, { w: 1.2, tint: leafTint('#5a8a36', 0.6) });
      postCol([x, y], 0.3, 4);
      if (r() < 0.35) { const bx = x + (r() - 0.5) * 6, by = y + (r() - 0.5) * 6; if (inP(W, bx, by) && !nearWall(bx, by)) addTree('bush', bx, -by, 1.6 + r() * 1.4, { w: 1.0, tint: leafTint('#6a9a40', 0.66) }); } // sottobosco
    }
    // un filare più fitto lungo il muro, come dalla stradina
    for (const [P, Q] of [[lane[2], lane[lane.length - 1]], [decu[0], decu[decu.length - 1]]]) { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); for (let t = 3; t < L; t += 7 + r() * 3) { const u = t / L; let x = P[0] + (Q[0] - P[0]) * u, y = P[1] + (Q[1] - P[1]) * u; const nx = -(Q[1] - P[1]) / L, ny = (Q[0] - P[0]) / L, side = inP(W, x + nx * 3.5, y + ny * 3.5) ? 1 : -1; x += nx * 3.5 * side; y += ny * 3.5 * side; if (!inP(W, x, y)) continue; addTree('broad', x, -y, 13 + r() * 6, { w: 0.75, tint: leafTint(GR[Math.floor(r() * GR.length)], 0.64) }); postCol([x, y], 0.3, 4); } }
    void n;
  }

  // =========================================================== la cappella: cancello antico, vialetto, siepi, tassi
  {
    const G0 = [396.8, 527.4], G1 = [396.8, 531.2], rot = Math.atan2(G1[1] - G0[1], G1[0] - G0[0]); // linea del cancello (verso nord); z locale > 0 verso la strada (est)
    for (const p of [G0, G1]) { kit.base = M4(p[0], p[1], rot); kit.box('matte', BRK, -0.3, 0.3, 0, 2.3, -0.3, 0.3); for (let y = 0.2; y < 2.2; y += 0.5) kit.box('matte', '#96604c', -0.32, 0.32, y, y + 0.22, -0.32, 0.32);
      kit.box('matte', '#ddd7c8', -0.38, 0.38, 2.3, 2.42, -0.38, 0.38); kit.box('matte', '#ddd7c8', -0.3, 0.3, 2.42, 2.5, -0.3, 0.3); const b = new THREE.SphereGeometry(0.19, 10, 8); b.translate(0, 2.7, 0); kit.add('matte', b, '#ddd7c8'); I0(); col.addPolygon(boxPolyRot(p[0], -p[1], 0.3, 0.3, rot), 2.5); }
    { // una sola anta in ferro battuto pieno: lamiera chiodata a riquadri, cornice e traverse in rilievo, cimasa ad arco, bandelle, serratura, ruggine
      const IR = '#3b2d24', RU = ['#4a3426', '#55392a', '#43302a'], L = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]) - 0.62; kit.base = M4(G0[0], G0[1], rot).multiply(new THREE.Matrix4().makeTranslation(0.31, 0, 0));
      const top = (x) => 1.95 + 0.3 * Math.sin(Math.PI * x / L); // cimasa ad arco ribassato
      for (let x = 0, k = 0; x < L - 0.001; x += 0.2, k++) { const x1 = Math.min(L, x + 0.2); kit.box('metal', RU[k % 3], x, x1, 0.06, top((x + x1) / 2), -0.012, 0.012); } // lamiera a fasce (ruggine non uniforme)
      for (let x = 0; x < L - 0.001; x += 0.2) { const x1 = Math.min(L, x + 0.2), a = top(x), b = top(x1); kit.box('metal', IR, x - 0.005, x1 + 0.005, Math.min(a, b) - 0.06, Math.max(a, b) + 0.01, -0.03, 0.03); } // bordo superiore
      for (const x of [0, L - 0.07]) kit.box('metal', IR, x, x + 0.07, 0.04, top(x + 0.035) + 0.02, -0.035, 0.035); // montanti
      for (const y of [0.06, 0.75, 1.45]) kit.box('metal', IR, 0, L, y, y + 0.06, -0.03, 0.03); // traverse
      const n = 4; for (let k = 1; k < n; k++) kit.box('metal', IR, L * k / n - 0.025, L * k / n + 0.025, 0.06, top(L * k / n) - 0.05, -0.028, 0.028); // montanti intermedi
      for (const z of [-0.035, 0.035]) for (const y of [0.18, 0.62, 0.87, 1.33, 1.57]) for (let x = 0.12; x < L - 0.1; x += 0.27) { const g = new THREE.SphereGeometry(0.018, 5, 3); g.translate(x, y, z); kit.add('metal', g, '#2e241e'); } // chiodi
      for (let k = 0; k < n; k++) { const cx = L * (k + 0.5) / n; kit.arc('metal', IR, cx, 1.1, 0.16, 0.014, 0.03, Math.PI * 2, 4, 14); kit.arc('metal', IR, cx, 1.1, 0.16, 0.014, -0.03, Math.PI * 2, 4, 14); } // rosette nei riquadri
      for (const y of [0.3, 1.65]) kit.box('metal', '#2a2420', -0.02, 0.9, y, y + 0.07, -0.045, 0.045); // bandelle sul lato dei cardini
      kit.box('metal', '#2a2420', L - 0.42, L - 0.12, 0.95, 1.25, 0.03, 0.08); kit.box('metal', '#2a2420', L - 0.42, L - 0.12, 0.95, 1.25, -0.08, -0.03); // serratura
      kit.arc('metal', '#5a4436', L - 0.27, 0.86, 0.06, 0.012, 0.09, Math.PI * 2, 4, 10); // anello
      I0(); lineCol(G0, G1, 0.05, 2.2); }
    // vialetto in ghiaia dal cancello al sagrato della cappella, sagrato
    const tex = canvasTex(128, 128, (g, w, h) => { let s = 17; const q = () => ((s = (s * 16807) % 2147483647) / 2147483647); g.fillStyle = '#bdb4a2'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { const v = 150 + q() * 80; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); } }, true);
    const path = [[397, 528.2], [397, 530.4], [393.5, 530.0], [391.6, 525.6], [392.6, 517.4], [385.4, 517.4], [385.6, 524.6], [389.0, 524.6], [390.6, 528.0]];
    const sg = new THREE.ShapeGeometry(new THREE.Shape(path.map(([x, y]) => new THREE.Vector2(x, y)))), uv = sg.attributes.uv, pp = sg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 1.5, pp.getY(i) / 1.5);
    sg.rotateX(-Math.PI / 2); sg.translate(0, 0.045, 0); scene.add(Object.assign(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 })), { receiveShadow: true }));
    // siepe di lauro a destra della facciata, bordure di bosso lungo il vialetto, siepe verso sud fino al pilastro
    kit.base = M4(393.3, 532.6, 0.1); hedgeBox(kit, -1.7, 1.7, 0, 3.2, -1.6, 1.6, 'laurel', { ends: [true, true] }); I0(); lineCol([391.6, 532.4], [395, 532.8], 1.6, 2.2);
    hedgeLine([[396.4, 527.0], [394.0, 525.0]], 'laurel', 3.4, 1.0);
    hedgeLine([[392.4, 525.4], [392.8, 518.4]], 'box', 0.8, 0.4); hedgeLine([[385.0, 518.2], [385.0, 524.2]], 'box', 0.8, 0.4);
    // i tassi scuri a sinistra della cappella e dietro
    for (const [x, y, h] of [[382.2, 523.2, 9], [381.4, 529.8, 10], [384.2, 536.5, 8]]) { addTree('fir', x, -y, h, { w: 1.4, tint: leafTint('#2a3a22', 0.45) }); postCol([x, y], 0.4, 4); }
    dome([383.4, 518.8], 1.0, 1.4, 'box');
  }
}
