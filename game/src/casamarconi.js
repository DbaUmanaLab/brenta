// Casa d'angolo fra via Marconi e via M. Cittadella Vigodarzere, a ovest del parco della villa (rilievo Street View 2025-04 e foto
// aerea). Coordinate "dati": x est, y nord; mondo = (x, quota, -y). Scritte generiche, nessun numero civico.
//  - corpo ovest bianco a due piani col tetto a padiglione (OSM 367675014);
//  - corpo est grigio-verdino a capanna col timpano verso la via, le quattro finestrelle quadre con la grata (367670090);
//  - davanti al corpo est il portico a due piani coi pilastri in mattoni, la loggia con la ringhiera scura e il tetto basso;
//  - l'ala bassa verdina col timpano verso est (367671636), la tettoia per le auto coi pilastri in mattoni, il cortile in porfido;
//  - il muro di cinta in ciottoli di fiume con i corsi di mattoni e la copertina arrotondata in mattoni a coltello, le ammorsature
//    in mattoni agli spigoli e alle teste, lo slargo rientrato per il parcheggio su via Marconi;
//  - all'angolo smussato l'ingresso pedonale: pilastri in mattoni, cancelletto di legno, la pensilina color ruggine che entra nel
//    giardino fino al portico, la piazzola in porfido con la cornice bianca, l'aiuola di ghiaia bianca con gli ulivi;
//  - sulla via laterale il passo carraio rientrato col portone di legno, i pilastri coi pomi bianchi e la nicchia dei contatori;
//  - il giardino: la betulla spoglia vicino all'angolo, il tiglio grande, l'albero rosso scuro, l'acero giapponese rosso, il
//    loropetalo rosso tondo, le siepi alte di lauro a ovest e a nord, i bossi, il sentiero curvo, il sasso sul prato.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DETAILED, SPEC_H, mulberry, boxPolyRot, hipRoof, railing, palazzo, makeCtx } from './landmarks.js';
import { facadeKit } from './facade.js';
import { massKit } from './fornaci.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const CM_W = 367675014, CM_E = 367670090, CM_L = 367671636;
const H_W = 6.5, H_E = 6.0, H_L = 3.1, P_E = 0.48, P_L = 0.45;
const W_P = [[238, 254], [246.5, 254], [246.5, 267.5], [238, 267.5]];
const E_P = [[246.5, 256.8], [257, 256.8], [257, 265.8], [246.5, 265.8]];
const L_P = [[251, 265.8], [257.5, 265.8], [257.5, 270], [251, 270]];
for (const [id, h] of [[CM_W, 8.6], [CM_E, H_E + 4.5 * P_E], [CM_L, 4.2]]) { DETAILED.add(id); SPEC_H.set(id, h); }
// vicini a ovest: la villa color salmone col balcone lungo e i garage (verso via Marconi) e la casa dietro i tigli
export const CM_VA = 367670419, CM_VB = 367669996;
const VA_SPEC = { h: 7.0, floors: 2, wall: '#e8b69c', trim: '#f4ede2', shutter: '#7a5a44', roof: 'hip', roofCol: '#9e5e48', eave: 0.6, pitch: 0.3, chimneys: 2, winW: 1.2, winH: 1.4, spacing: 3.0,
  mainDir: [0.15, -0.99], longBalcony: [2], balconyDepth: 1.0, railCol: '#e4ded4', ground: 'garage', garages: 2, garage: '#d8cdb0', plinth: '#c9b8a6' };
const VB_SPEC = { h: 7.2, floors: 2, wall: '#efe6d2', trim: '#f6f2ea', shutter: '#6b4a34', roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3, chimneys: 1, winW: 1.1, winH: 1.4, spacing: 3.0, mainDir: [0.1, -0.99] };
for (const [id, sp] of [[CM_VA, VA_SPEC], [CM_VB, VB_SPEC]]) { DETAILED.add(id); SPEC_H.set(id, sp.h); }

// ---------------------------------------------------------------- linee del muro di cinta (dai colliders del vecchio muro)
const MU = [0.753, 0.659], MN = [-0.659, 0.753]; // via Marconi: direzione verso est-nord-est e normale verso l'interno
const MP = (t, d = 0) => [257.81 + MU[0] * t + MN[0] * d, 230.29 + MU[1] * t + MN[1] * d];
const SX = (y) => 265.88 - 0.1395 * (y - 239.08); // via laterale: x del muro alla quota nord y
const SN = [-0.9904, -0.1381], SU = [-0.1381, 0.9904]; // normale verso l'interno (ovest) e direzione verso nord
const SP = (y, d = 0) => [SX(y) + SN[0] * d, y + SN[1] * d];
const A = MP(9.4), B = [SX(239.12), 239.12]; // smusso dell'angolo con l'ingresso pedonale

export function prepareCasaMarconi(map) {
  const P = { [CM_W]: W_P, [CM_E]: E_P, [CM_L]: L_P };
  for (const b of map.buildings) if (P[b.id]) b.poly = P[b.id].map((p) => [...p]);
}

function textures(canvasTex) {
  const T = {};
  // ciottoli di fiume a corsi orizzontali (1 m × 1 m), grigi e bianchi, nella malta grigia
  T.pebble = canvasTex(512, 512, (g, w, h) => {
    let s = 4242; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#857f72'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${60 + r() * 60},${58 + r() * 55},${50 + r() * 45},0.25)`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); }
    const cols = ['#d9d5cc', '#c8c3b8', '#e6e3dc', '#b4afa4', '#cfc6b4', '#a39e94', '#dcd6c8', '#bdb8ae', '#9a958c', '#e0dacd'];
    const rows = 11, rh = h / rows;
    for (let i = 0; i < rows; i++) {
      let x = r() * 30; const yc = (i + 0.5) * rh;
      while (x < w + 40) {
        const len = 34 + r() * 46, ht = rh * (0.62 + r() * 0.3), cx = x + len / 2, cy = yc + (r() - 0.5) * rh * 0.18, a = (r() - 0.5) * 0.35, c = cols[Math.floor(r() * cols.length)];
        for (const ox of [0, -w, w]) {
          const X = cx + ox; if (X < -60 || X > w + 60) continue;
          const gr = g.createRadialGradient(X - len * 0.15, cy - ht * 0.2, 1, X, cy, len * 0.55);
          gr.addColorStop(0, '#f4f2ec'); gr.addColorStop(0.35, c); gr.addColorStop(1, '#6e695e');
          g.fillStyle = gr; g.beginPath(); g.ellipse(X, cy, len / 2, ht / 2, a, 0, 6.2832); g.fill();
          g.strokeStyle = 'rgba(60,56,48,0.35)'; g.lineWidth = 1.5; g.stroke();
        }
        x += len + 3 + r() * 6;
      }
    }
  }, true);
  // copertina: mattoni a coltello (u lungo il muro, 1 m = 512 px; v attorno al bordo arrotondato)
  T.coping = canvasTex(512, 64, (g, w, h) => {
    let s = 977; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#c4b8a4'; g.fillRect(0, 0, w, h);
    const cols = ['#a4553a', '#b0603f', '#94492f', '#b86a48', '#8e4630', '#a85c40', '#9c4f34'];
    for (let x = 0; x < w; x += 512 / 14) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x + 2, 0, 512 / 14 - 4, h); g.fillStyle = `rgba(30,20,10,${r() * 0.18})`; g.fillRect(x + 2, 0, 512 / 14 - 4, h); }
  }, true);
  // aiuola di ghiaia bianca
  T.gravel = canvasTex(256, 256, (g, w, h) => {
    let s = 31; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#d6d3cb'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const v = 200 + r() * 55; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 3, 1.2 + r() * 2.2, r() * 3, 0, 6.3); g.fill(); }
  }, true);
  return T;
}

export function buildCasaMarconi({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!Bm.has(CM_E)) return;
  const noRoad = kit.noRoad; kit.noRoad = true; // nessuna lastra di questo modulo è strada
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, hole } = fk;
  const { tubeL, pavePoly, dist, mass, eave, pipeD } = massKit(kit, fk);
  const tx = textures(canvasTex), r = mulberry(5521);
  const M4 = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y);
  const rotOf = (P, Q) => Math.atan2(Q[1] - P[1], Q[0] - P[0]); // per M4: x locale da P verso Q, z locale alla destra
  const lineCol = (a, b, t = 0.2, h = 1.4) => col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, t, Math.atan2(b[1] - a[1], b[0] - a[0])), h);
  const postCol = (p, hx, hz, rot, h) => col.addPolygon(boxPolyRot(p[0], -p[1], hx, hz, rot), h);
  const at = (P, Q, x, z = 0) => { const L = dist(P, Q), u = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L]; return [P[0] + u[0] * x + u[1] * z, P[1] + u[1] * x - u[0] * z]; }; // punto nella terna P→Q
  // prisma: sezione (a, b) estrusa lungo c; uvs scala le uv in metri (o le scambia per le falde)
  const prismG = (pts, c0, c1, uvf) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: c1 - c0, bevelEnabled: false }); g.translate(0, 0, c0);
    if (uvf) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...uvf(uv.getX(i), uv.getY(i))); } return g; };
  const ALONG = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1); // (a, b, c) → mondo (c, b, -a): a = y dati, c = x dati

  // =========================================================== 1. muro di cinta in ciottoli e mattoni
  const pebG = [], copG = [];
  const boxUV = (M, x0, x1, y0, y1, z0, z1, tile, out) => { const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, (uv.getX(i) * dims[f][0] + (f >= 4 ? x0 : 0)) / tile, (uv.getY(i) * dims[f][1] + y0) / tile); }
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.applyMatrix4(M); out.push(g.toNonIndexed()); };
  const copingG = (M, x0, x1, y, R = 0.18, hh = 0.15) => { const L = x1 - x0, g = new THREE.CylinderGeometry(R, R, L, 12, 1, false, 0, Math.PI), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (x0 + (1 - v) * L), u); }
    g.rotateZ(Math.PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * hh / R); g.translate((x0 + x1) / 2, y, 0); g.applyMatrix4(M); copG.push(g.toNonIndexed()); };
  const BANDS = [[0.40, 0.50], [0.82, 0.92]], TOP = 1.22, T2 = 0.17;
  // tratto di muro P→Q; o.top: quota del corso di coronamento; e0/e1: prolungamenti agli spigoli; q0/q1: ammorsature in mattoni
  const wallRun = (P, Q, o = {}) => {
    const L = dist(P, Q), M = M4(P[0], P[1], rotOf(P, Q)), top = o.top ?? TOP, x0 = -(o.e0 ?? 0), x1 = L + (o.e1 ?? 0), cTop = top - 0.12;
    boxUV(M, x0, x1, -0.12, cTop, -T2, T2, 1, pebG);
    kit.base = M;
    kit.box('matte', '#5f5b52', x0, x1, -0.12, 0.05, -T2 - 0.006, T2 + 0.006); // piede bagnato
    for (const [a, b] of BANDS) if (b < cTop - 0.05) kit.box('brick', '#ffffff', x0, x1, a, b, -T2 - 0.012, T2 + 0.012);
    kit.box('brick', '#ffffff', x0 - 0.01, x1 + 0.01, cTop, top, -T2 - 0.02, T2 + 0.02);
    kit.box('matte', '#bfb4a2', x0 - 0.01, x1 + 0.01, top, top + 0.012, -T2 - 0.01, T2 + 0.01); // letto di malta sotto la copertina
    copingG(M, x0, x1, top + 0.01);
    // ammorsature: blocchetti di mattoni alternati corti/lunghi fra i corsi
    const quoin = (end) => { const spans = [[0.05, BANDS[0][0]], [BANDS[0][1], BANDS[1][0]], [BANDS[1][1], cTop]].filter(([a, b]) => b > a + 0.05 && a < cTop); let k = 0;
      for (const [a, b] of spans) { const n = Math.max(1, Math.round((b - a) / 0.15)); for (let i = 0; i < n; i++, k++) { const len = k % 2 ? 0.42 : 0.24, ya = a + (b - a) * i / n + 0.008, yb = a + (b - a) * (i + 1) / n - 0.008; if (end === 0) kit.box('brick', '#ffffff', x0, x0 + len, ya, yb, -T2 - 0.014, T2 + 0.014); else kit.box('brick', '#ffffff', x1 - len, x1, ya, yb, -T2 - 0.014, T2 + 0.014); } } };
    if (o.q0) quoin(0); if (o.q1) quoin(1);
    I0(); lineCol(P, Q, 0.2, top + 0.15);
    return M;
  };
  const r1 = MP(-20), r2 = MP(-17), r3 = MP(-17, 2.4), r4 = MP(-12, 2.4), r5 = MP(-12);
  wallRun(r1, r2, { q0: true, q1: true, e1: T2 });
  wallRun(r2, r3, { q0: true, q1: true, e0: T2, e1: T2 });
  wallRun(r3, r4, { top: 0.72, e0: T2, e1: T2 });
  wallRun(r4, r5, { q0: true, q1: true, e0: T2, e1: T2 });
  wallRun(r5, A, { q0: true, e0: T2, e1: 0.1 });
  const g0 = SP(278), gp0 = SP(279.75, 2.0), gp1 = SP(284.75, 2.0), g1 = SP(286.5), gEnd = SP(288.5);
  wallRun(B, g0, { q1: true, e0: 0.1, e1: T2 });
  wallRun(g0, gp0, { q0: true, e0: T2, e1: 0.1 });
  wallRun(gp1, g1, { q1: true, e0: 0.1, e1: T2 });
  const M9 = wallRun(g1, gEnd, { q0: true, q1: true, e0: T2 });
  { kit.base = M9; kit.box('matte', '#d8d6d0', 0.55, 1.25, 0.28, 1.05, T2, T2 + 0.025); kit.box('metal', '#b9bbb8', 0.6, 1.2, 0.33, 1.0, T2 + 0.025, T2 + 0.04); kit.box('dark', '#3a3a3a', 1.08, 1.13, 0.62, 0.72, T2 + 0.04, T2 + 0.05); I0(); } // nicchia dei contatori
  {
    const mat = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
    for (const [list, map] of [[pebG, tx.pebble], [copG, tx.coping]]) { const m = new THREE.Mesh(mergeGeometries(list), mat(map)); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  }

  // =========================================================== 2. ingresso pedonale sull'angolo smussato
  const LA = dist(A, B), MA = M4(A[0], A[1], rotOf(A, B)), PH = 2.25, GC = 1.11; // GC: asse del cancelletto
  {
    kit.base = MA;
    const pillar = (a, b) => { kit.box('brick', '#ffffff', a, b, -0.12, PH, -0.25, 0.25); kit.box('matte', '#ece8de', a - 0.04, b + 0.04, PH, PH + 0.08, -0.29, 0.29); kit.box('matte', '#5f5b52', a - 0.005, b + 0.005, -0.12, 0.05, -0.255, 0.255); };
    pillar(0, 0.5); pillar(1.72, LA);
    // cancelletto di legno a doghe con la cimasa leggermente ad arco
    const ga = 0.52, gb = 1.70;
    for (let x = ga; x < gb - 0.01; x += 0.098) { const t = (x + 0.049 - ga) / (gb - ga), top = 1.62 + 0.13 * Math.sin(Math.PI * t); kit.box('matte', (Math.round(x * 100) % 3) ? '#6e4632' : '#654030', x + 0.004, x + 0.094, 0.08, top, -0.02, 0.02); }
    for (const y of [0.3, 1.25]) kit.box('matte', '#5a3826', ga, gb, y, y + 0.1, -0.06, -0.02);
    kit.box('matte', '#5a3826', ga + 0.05, gb - 0.05, 0.4, 1.25, -0.055, -0.025);
    for (const y of [0.35, 1.28]) kit.box('metal', '#2a2a28', ga, ga + 0.25, y, y + 0.04, -0.07, -0.06);
    kit.box('metal', '#c8b070', gb - 0.16, gb - 0.12, 0.98, 1.1, 0.02, 0.06); kit.box('metal', '#3a3a38', gb - 0.2, gb - 0.08, 1.02, 1.05, 0.05, 0.08);
    // cassetta delle lettere, citofono e targhetta (vuota) sul pilastro largo
    kit.box('metal', '#ecebe6', 2.02, 2.42, 1.05, 1.42, 0.25, 0.34); kit.box('dark', '#2a2a2a', 2.08, 2.36, 1.33, 1.35, 0.34, 0.345); kit.box('matte', '#c8c6c0', 2.16, 2.28, 1.5, 1.72, 0.25, 0.28); kit.box('dark', '#303234', 2.18, 2.26, 1.6, 1.66, 0.28, 0.29); kit.box('metal', '#b8a468', 2.1, 2.34, 1.8, 1.9, 0.25, 0.27);
    // pensilina color ruggine: poggia sui pilastri ed entra nel giardino fino al palo sottile
    const ca = GC - 0.7, cb = GC + 0.7, cz0 = 0.32, cz1 = -7.0, cy = PH + 0.08;
    kit.box('metal', '#7a4630', ca, cb, cy, cy + 0.07, cz1, cz0); kit.box('metal', '#6a3a26', ca - 0.02, cb + 0.02, cy + 0.02, cy + 0.15, cz1, cz1 + 0.04); kit.box('metal', '#6a3a26', ca - 0.02, cb + 0.02, cy + 0.02, cy + 0.15, cz0 - 0.04, cz0);
    for (const x of [ca - 0.02, cb - 0.02]) kit.box('metal', '#6a3a26', x, x + 0.04, cy + 0.02, cy + 0.15, cz1, cz0);
    kit.box('metal', '#5e3422', ca + 0.05, cb - 0.05, cy - 0.06, cy, -0.25, cz1 + 0.3); // trave sotto
    for (const x of [GC - 0.62, GC + 0.62]) kit.box('metal', '#5e3422', x - 0.035, x + 0.035, 0, cy, cz1 + 0.22, cz1 + 0.29);
    kit.box('matte', '#f4e8c8', GC - 0.1, GC + 0.1, cy - 0.08, cy - 0.06, -0.8, -0.6); kit.box('matte', '#f4e8c8', GC - 0.1, GC + 0.1, cy - 0.08, cy - 0.06, -4.2, -4.0); // faretti
    I0();
    postCol(at(A, B, 0.25), 0.25, 0.27, rotOf(A, B), 2.4); postCol(at(A, B, (1.72 + LA) / 2), (LA - 1.72) / 2, 0.27, rotOf(A, B), 2.4); lineCol(at(A, B, 0.5), at(A, B, 1.72), 0.06, 1.7);
    for (const x of [GC - 0.62, GC + 0.62]) postCol(at(A, B, x, cz1 + 0.25), 0.05, 0.05, 0, 2.4);
    // fuori: piazzola in porfido con la cornice di pietra bianca; aiuola di ghiaia bianca lungo la via laterale con gli ulivi
    const out = (x, z) => at(A, B, x, z);
    pavePoly([out(0.1, 0.27), out(LA - 0.1, 0.27), out(LA - 0.1, 1.62), out(0.1, 1.62)], 0.055, '#d8d0c8', 'porfido', 0.9);
    kit.base = MA; for (const [x0, x1, z0, z1] of [[0, LA, 1.62, 1.76], [-0.02, 0.12, 0.25, 1.76], [LA - 0.12, LA + 0.02, 0.25, 1.76]]) kit.box('matte', '#ece9e2', x0, x1, 0, 0.075, z0, z1); I0();
    const gr = [SP(239.6, -0.19), SP(247.5, -0.19), SP(247.5, -1.35), SP(239.6, -1.35)];
    { const g = new THREE.ShapeGeometry(new THREE.Shape(gr.map(([x, y]) => new THREE.Vector2(x, y)))), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.6, p.getY(i) / 0.6); g.rotateX(-Math.PI / 2); g.translate(0, 0.045, 0);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.gravel, roughness: 1 })); m.receiveShadow = true; scene.add(m); }
    { const Mg = M4(...SP(239.6, -1.35), rotOf(SP(239.6), SP(247.5))); kit.base = Mg; kit.box('matte', '#b8b4aa', 0, 7.9, 0, 0.08, -0.04, 0.04); kit.box('matte', '#b8b4aa', 7.86, 7.94, 0, 0.08, -1.16, 0); I0(); }
    for (const [p, H, w] of [[SP(241.9, -0.75), 3.9, 1.0], [SP(245.4, -0.8), 2.8, 0.8]]) { addTree('broad', p[0], -p[1], H, { w, tint: leafTint('#8b9878', 0.74) }); postCol(p, 0.16, 0.16, 0, 2); }
  }

  // =========================================================== 3. passo carraio sulla via laterale
  {
    const rot = rotOf(gp0, gp1), Mg = M4(gp0[0], gp0[1], rot), Lg = dist(gp0, gp1);
    kit.base = Mg;
    for (const x of [0, Lg]) { kit.box('brick', '#ffffff', x - 0.28, x + 0.28, -0.12, 2.1, -0.28, 0.28); kit.box('matte', '#efece4', x - 0.32, x + 0.32, 2.1, 2.2, -0.32, 0.32); kit.box('matte', '#5f5b52', x - 0.285, x + 0.285, -0.12, 0.05, -0.285, 0.285); }
    { const s = new THREE.SphereGeometry(0.16, 12, 8); s.translate(0, 2.38, 0); kit.add('matte', s, '#f2f0ea'); kit.box('matte', '#efece4', -0.1, 0.1, 2.2, 2.24, -0.1, 0.1); }
    { kit.box('metal', '#2a2a28', Lg - 0.08, Lg + 0.08, 2.2, 2.26, -0.08, 0.08); kit.box('glass', '#f0dc98', Lg - 0.07, Lg + 0.07, 2.26, 2.48, -0.07, 0.07); kit.box('metal', '#2a2a28', Lg - 0.1, Lg + 0.1, 2.48, 2.54, -0.1, 0.1); } // lanterna sul pilastro
    // portone di legno a due ante, doghe verticali, telaio, maniglia
    const a = 0.28, b = Lg - 0.28, m = (a + b) / 2;
    for (const [p, q] of [[a, m - 0.01], [m + 0.01, b]]) {
      kit.box('matte', '#7b4b34', p, q, 0.06, 2.02, -0.03, 0.03);
      for (let x = p + 0.13; x < q - 0.05; x += 0.13) kit.box('dark', '#4e2e20', x - 0.006, x + 0.006, 0.12, 1.96, 0.03, 0.034);
      for (const [y0, y1] of [[0.06, 0.16], [1.92, 2.02]]) kit.box('matte', '#845238', p, q, y0, y1, 0.03, 0.05);
      for (const x of [p, q - 0.08]) kit.box('matte', '#845238', x, x + 0.08, 0.06, 2.02, 0.03, 0.05);
    }
    kit.box('metal', '#2a2a28', m + 0.08, m + 0.12, 1.0, 1.25, 0.05, 0.08);
    I0(); postCol(gp0, 0.28, 0.28, rot, 2.3); postCol(gp1, 0.28, 0.28, rot, 2.3); lineCol(at(gp0, gp1, 0.28), at(gp0, gp1, Lg - 0.28), 0.06, 2.1);
    // porfido fuori dal portone fino al ciglio della via
    pavePoly([g0, gp0, gp1, g1, SP(286.5, -1.35), SP(278, -1.35)], 0.05, '#d8d0c8', 'porfido', 0.9);
  }

  // =========================================================== 4. case
  let openings = [];
  // finestra: foro, vetro, telaio chiaro, davanzale; roll: tapparella calata (0..1); grille: grata a listelli
  const win = (a, b, y0, y1, { fr = '#f0eee8', sill = '#e4e0d6', roll = 0, grille = false, mull = true } = {}) => {
    hole(a, b, y0, y1); openings.push([a, b, y0, y1]);
    kit.box('glass', '#2a3238', a, b, y0, y1, -0.22, -0.2);
    const t = 0.06; for (const [p, q] of [[a, a + t], [b - t, b]]) kit.box('matte', fr, p, q, y0, y1, -0.22, -0.15); for (const [p, q] of [[y0, y0 + t], [y1 - t, y1]]) kit.box('matte', fr, a, b, p, q, -0.22, -0.15);
    if (mull && b - a > 0.7) kit.box('matte', fr, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y0, y1, -0.22, -0.16);
    if (roll > 0) { const yr = y1 - (y1 - y0) * roll; kit.box('slats', '#c2bfb6', a + 0.01, b - 0.01, yr, y1, -0.14, -0.12); }
    if (grille) for (let y = y0 + 0.07; y < y1 - 0.06; y += 0.075) kit.box('matte', '#f2f2ee', a + 0.04, b - 0.04, y, y + 0.035, -0.12, -0.08);
    kit.box('matte', sill, a - 0.05, b + 0.05, y0 - 0.06, y0, -0.06, 0.05);
  };
  const door = (a, b, h, c, { glass = false, y0 = 0 } = {}) => {
    const y1 = y0 + h; hole(a, b, y0, y1); openings.push([a, b, y0, y1]);
    if (glass) { kit.box('glass', '#262e34', a, b, y0, y1, -0.22, -0.2); for (const x of [a, (a + b) / 2 - 0.03, b - 0.06]) kit.box('matte', c, x, x + 0.06, y0, y1, -0.22, -0.15); for (const y of [y0, y1 - 0.06]) kit.box('matte', c, a, b, y, y + 0.06, -0.22, -0.15); kit.box('matte', c, a, b, y0, y0 + 0.12, -0.22, -0.15); }
    else { kit.box('matte', c, a, b, y0, y1, -0.22, -0.17); for (let x = a + 0.1; x < b - 0.05; x += 0.12) kit.box('dark', '#3a2618', x, x + 0.01, y0 + 0.1, y1 - 0.1, -0.17, -0.165); kit.box('metal', '#c8b070', b - 0.14, b - 0.1, y0 + 1.0, y0 + 1.12, -0.17, -0.12); }
    kit.box('matte', '#d8d4ca', a - 0.08, b + 0.08, y0 - 0.05, y0 + 0.03, -0.22, y0 > 0 ? 0 : 0.12);
  };
  const plinth = (L, c = '#c9c6be') => kit.box('matte', c, 0, L, -0.1, 0.32, 0, 0.025);
  const grime = (M, L, H, dirt = 8) => { const PX = 40, w = Math.min(1024, Math.ceil(L * PX)), h = Math.min(1024, Math.ceil(H * PX)), sx = w / L, sy = h / H, Y = (y) => h - y * sy;
    const map = canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h);
      const drip = (x, y, len, wd, a) => { const gr = g.createLinearGradient(0, Y(y), 0, Y(y - len)); gr.addColorStop(0, `rgba(70,68,58,${a})`); gr.addColorStop(1, 'rgba(70,68,58,0)'); g.fillStyle = gr; g.fillRect(x * sx, Y(y), wd * sx, len * sy); };
      for (let k = 0; k < dirt * 2; k++) drip(r() * L, H - 0.2, 0.4 + r() * 1.6, 0.05 + r() * 0.3, 0.04 + r() * 0.07);
      for (const [a, b, yy] of openings) if (yy > 0.5) drip(a + r() * (b - a) * 0.6, yy - 0.06, 0.3 + r() * 0.8, 0.05 + r() * 0.1, 0.1 + r() * 0.1);
      const gr = g.createLinearGradient(0, Y(0), 0, Y(0.9)); gr.addColorStop(0, 'rgba(90,92,70,0.35)'); gr.addColorStop(1, 'rgba(90,92,70,0)'); g.fillStyle = gr; g.fillRect(0, Y(0.9), w, 0.9 * sy);
      for (const [a, b, yy, y1] of openings) g.clearRect(a * sx, Y(y1), (b - a) * sx, (y1 - yy) * sy); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, H), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(L / 2, H / 2, 0.006)); scene.add(m); };
  // tetto a capanna col colmo est-ovest: falde con la loro tessitura, timpani pieni, scossaline scure, grondaie, colmo
  const gableRoof = (x0, x1, y0, y1, H, { pitch, e = 0.55, ge = 0.4, color = '#93583f', wall, barge = '#3a2e28' }) => {
    const Hb = H + 0.08 + e * pitch, ym = (y0 + y1) / 2, w = (y1 - y0) / 2, Hr = Hb + w * pitch, th = 0.14, lo = Hb - e * pitch, X0 = x0 - ge, X1 = x1 + ge;
    kit.base = ALONG;
    const slope = (s) => { const ye = s < 0 ? y0 - e : y1 + e; return [[ye, lo], [ym, Hr], [ym, Hr + th], [ye, lo + th]]; };
    for (const s of [-1, 1]) { let pts = slope(s); if (s > 0) pts = [pts[1], pts[0], pts[3], pts[2]]; kit.add('roof', prismG(pts, X0, X1, (u, v) => [v * 0.5, u * 0.55]), color); }
    for (const [c0, c1] of [[x0, x0 + 0.3], [x1 - 0.3, x1]]) kit.add('plaster', prismG([[y0, H - 0.02], [y1, H - 0.02], [y1, Hb], [ym, Hr + 0.02], [y0, Hb]], c0, c1, (u, v) => [u / 3, v / 3]), wall);
    for (const [c0, c1] of [[X0 - 0.04, X0 + 0.02], [X1 - 0.02, X1 + 0.04]]) for (const s of [-1, 1]) { const ye = s < 0 ? y0 - e : y1 + e; let pts = [[ye, lo - 0.06], [ym, Hr - 0.06], [ym, Hr + th + 0.05], [ye, lo + th + 0.05]]; if (s > 0) pts = [pts[1], pts[0], pts[3], pts[2]]; kit.add('matte', prismG(pts, c0, c1), barge); }
    I0();
    tubeL([X0, Hr + th + 0.02, -ym], [X1, Hr + th + 0.02, -ym], 0.11, '#7e4a36', 'roof');
  };
  // tetto a padiglione (rettangolo allineato agli assi): la falda passa a H sul filo del muro
  const hip = (x0, x1, y0, y1, H, { e = 0.6, pitch = 0.4, color = '#93583f', raise = false } = {}) => { hipRoof(kit, 'roof', color, { M: M4((x0 + x1) / 2, (y0 + y1) / 2), L: x1 - x0, W: y1 - y0 }, raise ? H + 0.08 + e * pitch : H + 0.02, { eave: e, pitch }); I0(); }; // raise: sopra la gronda di eave()

  // ---- 4a. corpo ovest bianco (367675014)
  const WH = '#f1efe9', WT = '#e2dfd6';
  mass(W_P, H_W, WH, [
    [[242.25, 254], (M, L) => { kit.base = M; openings = []; plinth(L); // fronte sud verso il giardino, x da ovest
      for (const x of [1.5, 4.2]) win(x - 0.55, x + 0.55, 0.95, 2.3, { roll: 0.15 }); door(6.3, 7.4, 2.35, '#f0eee8', { glass: true });
      for (const x of [1.5, 4.2, 6.85]) win(x - 0.55, x + 0.55, 3.85, 5.25, { roll: x === 4.2 ? 0.5 : 0.1 });
      kit.box('matte', WT, 0, L, 3.1, 3.2, 0, 0.04); grime(M, L, H_W, 6); eave(M, 0, L, H_W, 0.6, '#f4f2ec', '#f4f2ec', '#5a4a40'); pipeD(M, 0.15, H_W + 0.1, '#6a5a4e'); I0(); }],
    [[246.5, 260.75], (M, L) => { kit.base = M; openings = []; plinth(2.8); win(1.0, 1.9, 3.9, 5.2, { roll: 0.2 }); grime(M, L, H_W, 4); eave(M, 0, L, H_W, 0.6, '#f4f2ec', '#f4f2ec', '#5a4a40'); I0(); }], // fianco est (in gran parte coperto dal corpo est)
    [[242.25, 267.5], (M, L) => { kit.base = M; openings = []; plinth(L); // retro sul cortile, x da est
      win(1.4, 2.4, 0.95, 2.3, { roll: 0.2 }); door(3.6, 4.6, 2.3, '#6a4632'); win(5.8, 6.8, 0.95, 2.3);
      for (const x of [1.9, 4.1, 6.3]) win(x - 0.5, x + 0.5, 3.9, 5.2, { roll: 0.3 });
      kit.box('matte', '#efece4', 3.4, 4.8, 2.45, 2.55, 0, 0.6); grime(M, L, H_W, 8); eave(M, 0, L, H_W, 0.6, '#f4f2ec', '#f4f2ec', '#5a4a40'); pipeD(M, L - 0.15, H_W + 0.1, '#6a5a4e'); I0(); }],
    [[238, 260.75], (M, L) => { kit.base = M; openings = []; plinth(L); // fianco ovest, x da nord
      for (const x of [2.6, 6.8, 10.8]) { win(x - 0.5, x + 0.5, 0.95, 2.3, { roll: 0.25 }); win(x - 0.5, x + 0.5, 3.9, 5.2, { roll: 0.25 }); }
      grime(M, L, H_W, 8); eave(M, 0, L, H_W, 0.6, '#f4f2ec', '#f4f2ec', '#5a4a40'); I0(); }],
  ]);
  hip(238, 246.5, 254, 267.5, H_W, { e: 0.6, pitch: 0.4, color: '#97593f', raise: true });
  { const x = 241.5, y = 263.5, h0 = H_W + 1.7; tubeL([x, h0, -y], [x, h0 + 2.4, -y], 0.025, '#8a8c8e'); for (const [hh, l] of [[h0 + 1.9, 0.7], [h0 + 2.2, 0.5]]) tubeL([x - l / 2, hh, -y], [x + l / 2, hh, -y], 0.012, '#8a8c8e'); } // antenna

  // ---- 4b. corpo est a capanna (367670090) e portico
  const EG = '#cdd6d0', ET = '#e8ece8', PX0 = 247.6, PX1 = 254.4, PY0 = 252.6, PY1 = E_P[0][1], SLAB = 3.1;
  mass(E_P, H_E, EG, [
    [[251.75, 256.8], (M, L) => { kit.base = M; openings = []; plinth(L, '#bfc8c2'); // fronte sud sotto il portico, x da ovest
      door(2.2, 3.3, 2.35, '#f2f2ee', { glass: true }); win(4.4, 5.6, 0.9, 2.3, { roll: 0.1 }); door(6.3, 7.3, 2.3, '#5e3e2c');
      door(1.9, 3.1, 2.25, '#f2f2ee', { glass: true, y0: SLAB }); door(4.8, 6.0, 2.25, '#f2f2ee', { glass: true, y0: SLAB });
      win(8.7, 9.6, 0.95, 2.2, { grille: true }); win(8.7, 9.6, 3.9, 5.0, { roll: 0.2 });
      grime(M, L, H_E, 5); eave(M, 0, L, H_E, 0.55, '#f4f4f0', '#3a2e28', '#5a4a40'); I0(); }],
    [[257, 261.3], (M, L) => { kit.base = M; openings = []; plinth(L, '#bfc8c2'); // timpano est verso la via: le quattro finestrelle quadre
      for (const x of [3.0, 6.0]) { win(x - 0.32, x + 0.32, 1.3, 1.94, { grille: true, mull: false, sill: '#f0f0ec' }); win(x - 0.32, x + 0.32, 4.25, 4.89, { grille: true, mull: false, sill: '#f0f0ec' }); }
      grime(M, L, H_E, 6); pipeD(M, 0.12, H_E - 0.25, '#5a4a40'); pipeD(M, L - 0.12, H_E - 0.25, '#5a4a40'); I0(); }],
    [[251.75, 265.8], (M, L) => { kit.base = M; openings = []; // retro, x da est (in basso l'ala verdina)
      for (const x of [2.2, 5.0, 8.4]) win(x - 0.45, x + 0.45, 3.9, 5.1, { roll: 0.3 }); win(7.9, 8.9, 0.95, 2.2, { roll: 0.2 });
      grime(M, L, H_E, 5); eave(M, 0, L, H_E, 0.55, '#f4f4f0', '#3a2e28', '#5a4a40'); I0(); }],
    [[246.5, 261.3], () => ({ skip: true })],
  ]);
  gableRoof(E_P[0][0], E_P[1][0], E_P[0][1], E_P[2][1], H_E, { pitch: P_E, e: 0.55, ge: 0.4, color: '#93583f', wall: EG });
  { const x = 248.3, y = 263.4, yr = H_E + 0.08 + 0.55 * P_E + (4.5 - (y - 261.3)) * P_E; kit.box('plaster', '#d8ddd8', x - 0.32, x + 0.32, yr - 0.6, yr + 1.15, -y - 0.32, -y + 0.32); kit.box('matte', '#c8ccc8', x - 0.38, x + 0.38, yr + 1.15, yr + 1.22, -y - 0.38, -y + 0.38);
    kit.box('roof', '#8a5440', x - 0.4, x + 0.4, yr + 1.45, yr + 1.52, -y - 0.42, -y + 0.42); for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) kit.box('matte', '#c8ccc8', x + dx - 0.05, x + dx + 0.05, yr + 1.22, yr + 1.45, -y + dz - 0.05, -y + dz + 0.05); } // comignolo
  // portico: pilastri in mattoni a tutta altezza, solaio della loggia, ringhiera scura, soffitto, tetto basso a padiglione
  {
    const px = [247.85, 251.0, 254.15], PT = 5.45;
    for (const x of px) { kit.box('brick', '#ffffff', x - 0.24, x + 0.24, -0.05, PT, -(PY0 + 0.49), -(PY0 + 0.01)); kit.box('matte', '#e8e6e0', x - 0.26, x + 0.26, -0.05, 0.12, -(PY0 + 0.51), -PY0 + 0.01); postCol([x, PY0 + 0.25], 0.25, 0.25, 0, 3); }
    for (const x of [px[0], px[2]]) { kit.box('brick', '#ffffff', x - 0.2, x + 0.2, -0.05, PT, -(PY1 - 0.02), -(PY1 - 0.4)); postCol([x, PY1 - 0.2], 0.2, 0.2, 0, 3); }
    kit.box('matte', '#f2f0ea', PX0, PX1, SLAB - 0.25, SLAB, -PY1, -PY0); kit.box('matte', '#e6e2da', PX0 - 0.02, PX1 + 0.02, SLAB - 0.3, SLAB - 0.25, -(PY0 + 0.1), -PY0 + 0.02);
    kit.box('matte', '#c9c2b6', PX0 + 0.05, PX1 - 0.05, SLAB, SLAB + 0.02, -PY1, -PY0 - 0.05); // pavimento della loggia
    kit.box('matte', '#f4f2ec', PX0, PX1, PT, PT + 0.12, -PY1, -PY0 + 0.1); // soffitto
    for (let x = PX0 + 0.6; x < PX1 - 0.3; x += 0.9) kit.box('matte', '#a07a58', x - 0.06, x + 0.06, PT - 0.14, PT, -PY1, -PY0); // travetti
    kit.base = M4(PX0, PY0); for (const [a, b] of [[0.49, 3.16], [3.64, 6.31]]) { railing(kit, a, b, SLAB, -0.25, 1.0, 0.11, '#2c2e30'); kit.box('glass', '#3c4448', a, b, SLAB + 0.12, SLAB + 0.95, -0.235, -0.225); }
    for (const [x0, z] of [[PX0, 0.25], [PX1, -0.25]]) { kit.base = M4(x0, PY0, Math.PI / 2); railing(kit, 0.5, PY1 - PY0 - 0.42, SLAB, z, 1.0, 0.11, '#2c2e30'); kit.box('glass', '#3c4448', 0.5, PY1 - PY0 - 0.42, SLAB + 0.12, SLAB + 0.95, z - 0.006, z + 0.006); }
    I0(); hip(PX0 - 0.05, PX1 + 0.05, PY0, PY1 + 0.6, PT + 0.12, { e: 0.5, pitch: 0.36, color: '#93583f' });
    pavePoly([[PX0, PY0], [PX1, PY0], [PX1, PY1], [PX0, PY1]], 0.05, '#b8b0a4', 'pavers', 0.6);
    // tavolo, sedie, vasi, lampada
    { const cx = 250.0, cy = 254.8; kit.box('matte', '#f0eee8', cx - 0.8, cx + 0.8, 0.72, 0.76, -cy - 0.45, -cy + 0.45); for (const [dx, dz] of [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]]) kit.box('metal', '#d8d8d4', cx + dx - 0.03, cx + dx + 0.03, 0.05, 0.72, -cy + dz - 0.03, -cy + dz + 0.03);
      for (const [dx, dz] of [[-0.45, -0.75], [0.45, -0.75], [-0.45, 0.75], [0.45, 0.75]]) { const x = cx + dx, z = -cy + dz, s = Math.sign(dz); kit.box('matte', '#ecebe6', x - 0.22, x + 0.22, 0.44, 0.48, z - 0.2, z + 0.2); kit.box('matte', '#ecebe6', x - 0.22, x + 0.22, 0.48, 0.95, z + s * 0.18, z + s * 0.22); for (const [ex, ez] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]]) kit.box('metal', '#d0d0cc', x + ex - 0.015, x + ex + 0.015, 0.05, 0.44, z + ez - 0.015, z + ez + 0.015); }
      postCol([cx, cy], 0.8, 0.45, 0, 0.8); }
    const pot = (x, y, s, c, leaf, flower) => { const g = new THREE.CylinderGeometry(s, s * 0.75, s * 1.5, 12); g.translate(x, 0.05 + s * 0.75, -y); kit.add('matte', g, c); const f = new THREE.IcosahedronGeometry(s * 1.1, 1); f.scale(1, 0.85, 1); f.translate(x, 0.05 + s * 1.95, -y); kit.add('leaf', f, leaf); if (flower) for (let k = 0; k < 7; k++) { const a = k * 0.9, q = new THREE.IcosahedronGeometry(s * 0.22, 0); q.translate(x + Math.cos(a) * s * 0.7, 0.05 + s * (2.2 + r() * 0.4), -y + Math.sin(a) * s * 0.7); kit.add('matte', q, flower); } };
    pot(247.55, 252.35, 0.22, '#b8582e', '#4e7a34', '#c8303a'); pot(254.45, 252.35, 0.22, '#b8582e', '#4e7a34', '#c8303a'); pot(252.6, 256.3, 0.26, '#d8d4cc', '#3e6a30'); pot(PX0 + 0.4, PY1 - 0.4, 0.2, '#8a8478', '#4e7a34', '#f0f0f0');
    kit.box('metal', '#2a2a28', 251.6, 251.7, SLAB - 0.95, SLAB - 0.55, -(PY1 - 0.02), -(PY1 - 0.1)); kit.box('glass', '#f4ead0', 251.55, 251.75, SLAB - 0.9, SLAB - 0.6, -(PY1 - 0.1), -(PY1 - 0.2)); // applique
    I0();
  }

  // ---- 4c. ala bassa verdina (367671636)
  const LG = '#c5d8c8';
  mass(L_P, H_L, LG, [
    [[254.25, 265.8], () => ({ skip: true })],
    [[257.5, 267.9], (M, L) => { kit.base = M; openings = []; plinth(L, '#b8c6ba'); win(0.9, 1.7, 1.0, 2.1, { roll: 0.2, mull: false }); win(2.6, 3.4, 1.0, 2.1, { roll: 0.2, mull: false }); grime(M, L, H_L, 4); I0(); }],
    [[254.25, 270], (M, L) => { kit.base = M; openings = []; plinth(L, '#b8c6ba'); door(1.0, 1.9, 2.2, '#f0eee8', { glass: true }); win(3.4, 4.4, 1.0, 2.1, { roll: 0.3 }); grime(M, L, H_L, 4); eave(M, 0, L, H_L, 0.45, '#f4f4f0', '#3a2e28', '#5a4a40'); I0(); }],
    [[251, 267.9], (M, L) => { kit.base = M; openings = []; plinth(L, '#b8c6ba'); I0(); }],
  ]);
  gableRoof(L_P[0][0], L_P[1][0], L_P[0][1] + 0.02, L_P[2][1], H_L, { pitch: P_L, e: 0.45, ge: 0.35, color: '#96583f', wall: LG });

  // ---- 4d. tettoia per le auto coi pilastri in mattoni, vetrata sul lato nord
  {
    const X0 = 243.5, X1 = 253.5, Y0 = 270.1, Y1 = 276.5, CH = 2.55;
    for (const x of [X0 + 0.2, (X0 + X1) / 2, X1 - 0.2]) for (const y of [Y0 + 0.2, Y1 - 0.2]) { kit.box('brick', '#ffffff', x - 0.2, x + 0.2, 0, CH, -y - 0.2, -y + 0.2); postCol([x, y], 0.2, 0.2, 0, 2.6); }
    kit.box('matte', '#efece4', X0, X1, CH, CH + 0.22, -Y1, -Y0); kit.box('matte', '#9a7350', X0 + 0.1, X1 - 0.1, CH - 0.02, CH, -Y1 + 0.1, -Y0 - 0.1);
    for (let x = X0 + 0.5; x < X1; x += 0.6) kit.box('matte', '#8a6444', x - 0.03, x + 0.03, CH - 0.08, CH - 0.02, -Y1 + 0.1, -Y0 - 0.1);
    for (const [a, b] of [[X0 + 0.4, (X0 + X1) / 2 - 0.2], [(X0 + X1) / 2 + 0.2, X1 - 0.4]]) { kit.box('glass', '#9aaeb4', a, b, 0.05, CH - 0.05, -Y1 + 0.17, -Y1 + 0.2); for (const y of [0.05, CH - 0.1]) kit.box('metal', '#3a3c3e', a, b, y, y + 0.05, -Y1 + 0.15, -Y1 + 0.22); }
    lineCol([X0 + 0.4, Y1 - 0.2], [X1 - 0.4, Y1 - 0.2], 0.05, 2.5);
    I0(); hip(X0, X1, Y0, Y1, CH + 0.22, { e: 0.45, pitch: 0.34, color: '#9a5e46' });
    pavePoly([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], 0.04, '#d8d0c8', 'porfido', 0.9);
    for (const [y, c] of [[271.8, '#2b2d31'], [274.7, '#4a4e54']]) { const m = makeCarModel(c), rot = Math.PI / 2, x = 248.9; m.position.set(x, 0.04, -y); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4); }
  }

  // =========================================================== 5. cortile, sentieri, parcheggio fuori
  pavePoly([[237.8, 276.6], [253.6, 276.6], [253.6, 270.1], [257.8, 270.1], [257.8, 279.6], [258.1, 279.8], [257.6, 284.3], [258.9, 286.4], [237.8, 287.0]], 0.035, '#d8d0c8', 'porfido', 0.9);
  // sotto la pensilina e poi il sentiero curvo fino al portico
  {
    const p0 = at(A, B, GC, -0.27), p1 = at(A, B, GC, -6.9), lat = (q, t, w) => [q[0] + t[1] * w, q[1] - t[0] * w];
    const t01 = [(p1[0] - p0[0]) / dist(p0, p1), (p1[1] - p0[1]) / dist(p0, p1)];
    const tgt = [251.0 + 0.0, PY0 - 0.15], c = [p1[0] + t01[0] * 3.5, p1[1] + t01[1] * 3.5];
    const pts = [p0]; for (let k = 0; k <= 16; k++) { const s = k / 16, u = 1 - s; pts.push([u * u * p1[0] + 2 * u * s * c[0] + s * s * tgt[0], u * u * p1[1] + 2 * u * s * c[1] + s * s * tgt[1]]); }
    const L = [], R = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = dist(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = i === 0 ? 0.62 : 0.62 - 0.05 * (i / pts.length); L.push(lat(pts[i], t, -w)); R.push(lat(pts[i], t, w)); }
    pavePoly([...L, ...R.reverse()], 0.04, '#c9c4b8', 'pavers', 0.55);
    // lampioncini da giardino lungo il sentiero
    for (const i of [6, 13]) { const p = pts[i], a = pts[i - 1], b = pts[i + 1], l = dist(a, b), q = lat(p, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], 0.9); kit.box('metal', '#2e2e2c', q[0] - 0.06, q[0] + 0.06, 0, 0.6, -q[1] - 0.06, -q[1] + 0.06); kit.box('glass', '#f2e6c0', q[0] - 0.07, q[0] + 0.07, 0.45, 0.58, -q[1] - 0.07, -q[1] + 0.07); kit.box('metal', '#2e2e2c', q[0] - 0.09, q[0] + 0.09, 0.6, 0.64, -q[1] - 0.09, -q[1] + 0.09); }
    // vialetto dal portico alla porta del corpo ovest
    pavePoly([[244.0, 252.7], [PX0, 252.7], [PX0, 253.95], [244.0, 253.95]], 0.04, '#c9c4b8', 'pavers', 0.55);
  }
  // fuori, su via Marconi: la striscia d'asfalto per la sosta, lo slargo rientrato con l'auto in sosta
  pavePoly([MP(-20, -0.19), MP(8.2, -0.19), MP(8.2, -2.5), MP(-20, -2.5)], 0.012, '#5c5e60', 'matte', 1);
  pavePoly([MP(-17, -0.19), MP(-12, -0.19), MP(-12, 2.23), MP(-17, 2.23)], 0.014, '#626466', 'matte', 1);
  { const p = MP(-14.5, 1.0), rot = Math.atan2(MU[0], -MU[1]), m = makeCarModel('#5e646a'); m.position.set(p[0], 0.01, -p[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(p[0], -p[1], 0.95, 2.1, rot), 1.4); }
  { const p = MP(-8, -1.3); kit.box('matte', '#3e4042', p[0] - 0.3, p[0] + 0.3, 0.014, 0.03, -p[1] - 0.3, -p[1] + 0.3); } // tombino nello slargo

  // =========================================================== 6. vegetazione
  const tree = (sp, p, H, w, tint, light = 0.66, trunk = 0.22) => { addTree(sp, p[0], -p[1], H, { w, tint: leafTint(tint, light) }); if (trunk) postCol(p, trunk, trunk, 0, 3); };
  // betulla spoglia vicino all'angolo, tiglio grande, l'albero rosso scuro, l'albero chiaro verso ovest
  tree('dead', at(A, B, GC - 3.0, -3.5), 9.5, 0.8, '#8a6a5a', 0.7, 0.18);
  tree('magnolia', [250.0, 236.0], 11, 1.3, '#5a9a3a', 0.66, 0.35);
  tree('magnolia', [255.2, 239.4], 7.2, 1.0, '#6a2c34', 0.42, 0.22);
  tree('magnolia', [245.8, 230.4], 8.5, 1.05, '#8ab052', 0.72, 0.25);
  tree('broad', [241.0, 239.0], 7.5, 1.0, '#4a7a34', 0.62, 0.25);
  // prato: due alberelli giovani, il sasso, l'acero giapponese rosso, il loropetalo rosso all'angolo
  tree('aspen', [250.2, 246.2], 5.2, 0.55, '#86a85a', 0.72, 0.1); tree('aspen', [247.0, 244.0], 4.6, 0.5, '#7a9e50', 0.72, 0.1);
  { const g = new THREE.IcosahedronGeometry(0.42, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1.2 + 0.1 * Math.sin(i)), Math.max(-0.05, p.getY(i) * 0.6), p.getZ(i)); g.computeVertexNormals(); g.translate(252.2, 0.1, -243.6); kit.add('matte', g, '#dcdad2'); postCol([252.2, 243.6], 0.45, 0.4, 0, 0.4); }
  // arbusti tondi fitti: tre gradoni di siepe ruotati, il più largo in basso (cupola)
  const dome = (p, R, H, kind, y0 = 0) => { for (const [h0, h1, k, a] of [[0, 0.5, 1, 0.3], [0.42, 0.82, 0.8, 1.08], [0.74, 1, 0.5, 0.7]]) { kit.base = M4(p[0], p[1], a + r() * 0.3); const w = R * k; hedgeBox(kit, -w, w, y0 + H * h0, y0 + H * h1, -w, w, kind, { ends: [true, true] }); } I0(); postCol(p, R * 0.8, R * 0.8, 0, H); };
  dome(at(A, B, 3.7, -2.0), 1.05, 2.0, 'barberry');
  dome([255.5, 252.1], 0.55, 0.9, 'barberry');
  // acero giapponese rosso: tronchetto e chioma larga e piatta
  { const p = [257.6, 251.4]; tubeL([p[0], 0, -p[1]], [p[0] + 0.1, 0.7, -p[1] + 0.05], 0.06, '#4a3a30', 'matte'); dome(p, 1.2, 1.1, 'barberry', 0.55); }
  // bossi a palla attorno al portico e sotto il corpo ovest
  for (const p of [[247.1, 252.1], [254.9, 252.1], [239.4, 253.3], [243.2, 253.3]]) addTree('bush', p[0], -p[1], 0.75 + r() * 0.2, { w: 0.9, tint: leafTint('#4a7434', 0.64) });
  // siepi alte di lauro: dietro il muro su via Marconi, sul confine ovest e su quello nord
  const hedgeRun = (P, Q, kind, H, D, off = 0) => { const L = dist(P, Q), k = Math.max(1, Math.ceil(L / 3)), rot = rotOf(P, Q);
    for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; kit.base = M4(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, rot); const l = L / k / 2 + 0.05; hedgeBox(kit, -l, l, 0, H * (0.92 + r() * 0.16), off - D / 2, off + D / 2, kind, { ends: [i === 0, i === k - 1] }); } I0(); lineCol(P, Q, D / 2, 2); };
  hedgeRun(MP(-12, 0.9), MP(-4, 0.9), 'laurel', 3.0, 1.2);
  hedgeRun(MP(-20, 1.0), MP(-17.3, 1.0), 'laurel', 2.6, 1.1);
  hedgeRun(MP(-20, 0.7), [237.3, 221.2], 'laurel', 2.9, 1.2);
  hedgeRun([236.9, 221.5], [236.9, 253.2], 'laurel', 3.2, 1.3);
  hedgeRun([237.4, 287.9], [258.4, 287.9], 'laurel', 2.8, 1.2);
  // bordure basse lungo il muro della via laterale e davanti al corpo est
  hedgeRun(SP(247, 0.75), SP(262, 0.75), 'box', 0.7, 0.55);
  hedgeRun([257.65, 256.4], [257.65, 265.4], 'box', 0.6, 0.5);

  buildWest();
  kit.noRoad = noRoad; I0();

  // =========================================================== 7. il lotto a ovest, fino a via Marconi
  function buildWest() {
    const ctx = makeCtx(world, 400);
    for (const [id, sp] of [[CM_VA, VA_SPEC], [CM_VB, VB_SPEC]]) { const bd = Bm.get(id); if (!bd) continue; palazzo(kit, ctx, bd, sp); I0(); bd.h = sp.h + 1.6; if (bd.collider) bd.collider.height = bd.h; }
    // fronte su via Marconi (t decrescente = verso ovest): muretto in cemento con la staccionata marrone, cancelli, muretto alto
    const seg = (t0, t1) => { const P = MP(t0), Q = MP(t1); return { P, Q, L: dist(P, Q), M: M4(P[0], P[1], rotOf(P, Q)) }; }; // z locale > 0 verso l'interno
    const lowWall = (t0, t1, { h = 0.45, c = '#aaa79e', picket = true, cap = '#c4c1b8' } = {}) => { const { P, Q, L, M } = seg(t0, t1); kit.base = M;
      kit.box('matte', c, 0, L, -0.1, h, -0.13, 0.13); kit.box('matte', cap, -0.02, L + 0.02, h, h + 0.05, -0.15, 0.15); kit.box('matte', '#6f6c62', 0, L, -0.1, 0.06, -0.135, 0.135);
      if (picket) { for (let x = 0.05; x < L - 0.08; x += 0.13) { const tp = h + 0.05 + 0.82 + ((Math.round(x / 0.13) % 2) ? 0 : 0.04); kit.box('matte', (Math.round(x * 7) % 3) ? '#6e5642' : '#62493a', x, x + 0.085, h + 0.05, tp, -0.015, 0.015); }
        for (const y of [h + 0.2, h + 0.7]) kit.box('matte', '#5a4434', 0, L, y, y + 0.07, 0.015, 0.045);
        for (let x = 0; x <= L; x += 2.2) kit.box('matte', '#54402f', Math.min(x, L - 0.08), Math.min(x, L - 0.08) + 0.08, h + 0.05, h + 0.9, 0.015, 0.09); }
      I0(); lineCol(P, Q, 0.15, picket ? h + 0.95 : h + 0.1); };
    const pier = (t, w, h, c, capC, urn = false) => { const p = MP(t), rot = rotOf(MP(t + 1), MP(t - 1)); kit.base = M4(p[0], p[1], rot); kit.box('plaster', c, -w / 2, w / 2, -0.1, h, -w / 2, w / 2); kit.box('matte', capC, -w / 2 - 0.05, w / 2 + 0.05, h, h + 0.09, -w / 2 - 0.05, w / 2 + 0.05);
      if (urn) { const g = new THREE.CylinderGeometry(0.12, 0.17, 0.1, 12); g.translate(0, h + 0.14, 0); kit.add('matte', g, capC); const b = new THREE.SphereGeometry(0.2, 12, 8, 0, 6.3, 0, 1.9); b.scale(1, 0.9, 1); b.translate(0, h + 0.38, 0); kit.add('matte', b, '#d8d2c4'); const rim = new THREE.CylinderGeometry(0.22, 0.2, 0.06, 12); rim.translate(0, h + 0.5, 0); kit.add('matte', rim, '#d0cabc'); }
      I0(); postCol(p, w / 2, w / 2, rot, h); };
    // cancello in ferro a due ante con la cimasa ad arco, zoccolo pieno e anelli
    const ironGate = (t0, t1, hS, hT, c) => { const { P, Q, L, M } = seg(t0, t1); kit.base = M; const top = (x) => hS + (hT - hS) * Math.sin(Math.PI * x / L);
      for (let x = 0.06; x < L - 0.03; x += 0.11) kit.box('metal', c, x - 0.012, x + 0.012, 0.08, top(x), -0.012, 0.012);
      for (const y of [0.08, 0.55, 1.0]) kit.box('metal', c, 0, L, y, y + 0.05, -0.02, 0.02); kit.box('metal', c, 0.04, L - 0.04, 0.1, 0.55, -0.008, 0.008);
      for (let k = 0; k < 12; k++) { const a = k / 12 * L, b = (k + 1) / 12 * L; tubeL([a, top(a), 0], [b, top(b), 0], 0.025, c); }
      for (const x of [L * 0.25, L * 0.75]) kit.arc('metal', c, x, 0.78, 0.17, 0.012, 0, Math.PI * 2, 4, 20); kit.box('metal', c, L / 2 - 0.025, L / 2 + 0.025, 0.08, top(L / 2), -0.025, 0.025);
      I0(); lineCol(P, Q, 0.05, hS); };
    const flatGate = (t0, t1, h, c) => { const { P, Q, L, M } = seg(t0, t1); kit.base = M; for (let x = 0.05; x < L - 0.02; x += 0.1) kit.box('metal', c, x - 0.015, x + 0.015, 0.06, h, -0.01, 0.01);
      for (const y of [0.06, h - 0.06]) kit.box('metal', c, 0, L, y, y + 0.06, -0.025, 0.025); for (const x of [0, L - 0.05, L / 2 - 0.025]) kit.box('metal', c, x, x + 0.05, 0.06, h, -0.025, 0.025); I0(); lineCol(P, Q, 0.05, h); };
    // da est: siepe con la staccionata fino al cancello in ferro (casa dietro i tigli), poi staccionata fino al secondo ingresso (villa)
    lowWall(-20.25, -26.95);
    pier(-27.2, 0.5, 2.3, '#f0ede6', '#e4e0d8', true); ironGate(-27.45, -30.95, 1.75, 2.15, '#5e6264'); pier(-31.2, 0.5, 2.3, '#f0ede6', '#e4e0d8', true);
    lowWall(-31.45, -41.15);
    pier(-41.25, 0.3, 1.5, '#b9b6ae', '#cfccc4'); flatGate(-41.4, -45.1, 1.35, '#7a7e80'); pier(-45.25, 0.3, 1.5, '#b9b6ae', '#cfccc4');
    lowWall(-45.4, -46.4, { h: 0.8, c: '#b9b6ae', picket: false });
    pier(-46.5, 0.3, 1.5, '#b9b6ae', '#cfccc4'); flatGate(-46.65, -47.6, 1.3, '#7a7e80'); pier(-47.75, 0.3, 1.5, '#b9b6ae', '#cfccc4');
    { const p = MP(-46.5), rot = rotOf(MP(-45.5), MP(-47.5)); kit.base = M4(p[0], p[1], rot); kit.box('metal', '#e8e6e0', -0.14, 0.14, 0.95, 1.25, -0.24, -0.15); kit.box('dark', '#303234', -0.1, 0.1, 1.15, 1.17, -0.25, -0.24); I0(); } // cassetta
    lowWall(-47.9, -66.6, { h: 0.8, c: '#b9b6ae', picket: false });
    // davanti: battuto di cemento al cancello, sosta in asfalto davanti al muretto basso; transenna bianca e rossa allo slargo
    pavePoly([MP(-27.0, -0.15), MP(-31.4, -0.15), MP(-31.8, -2.4), MP(-26.6, -2.4)], 0.02, '#a8a59e', 'matte', 1);
    pavePoly([MP(-41.0, -0.15), MP(-48.0, -0.15), MP(-48.6, -2.4), MP(-40.4, -2.4)], 0.02, '#a8a59e', 'matte', 1);
    pavePoly([MP(-50.0, -0.15), MP(-58.5, -0.15), MP(-59.5, -2.4), MP(-49.0, -2.4)], 0.015, '#5c5e60', 'matte', 1);
    { const a = MP(-21.7, -0.45), b = MP(-20.3, -0.45); for (const q of [a, b]) tubeL([q[0], 0, -q[1]], [q[0], 0.95, -q[1]], 0.03, '#d8d8d4'); for (let k = 0; k < 6; k++) { const u0 = k / 6, u1 = (k + 1) / 6, x0 = a[0] + (b[0] - a[0]) * u0, y0 = a[1] + (b[1] - a[1]) * u0, x1 = a[0] + (b[0] - a[0]) * u1, y1 = a[1] + (b[1] - a[1]) * u1; tubeL([x0, 0.95, -y0], [x1, 0.95, -y1], 0.03, k % 2 ? '#f2f2ee' : '#c8242a'); tubeL([x0, 0.5, -y0], [x1, 0.5, -y1], 0.022, k % 2 ? '#c8242a' : '#f2f2ee'); }
      lineCol(a, b, 0.05, 1); }
    // dentro: il vialetto alla casa dietro i tigli, il piazzale davanti ai garage della villa
    pavePoly([MP(-27.5, 0.1), [235.6, 240.6], [232.3, 240.6], MP(-30.9, 0.1)], 0.03, '#b9b5aa', 'pavers', 0.8);
    pavePoly([MP(-41.2, 0.1), [228.5, 214.0], [217.6, 217.6], [211.2, 216.4], [211.8, 214.0], MP(-47.6, 0.1)], 0.03, '#c2bdb2', 'pavers', 0.6);
    // siepi alte di lauro (in parte coperte d'edera) dietro la staccionata, bossi e arbusti dietro il muretto alto
    const hr = (t0, t1, d, kind, H, D) => hedgeRun(MP(t0, d), MP(t1, d), kind, H, D);
    hr(-20.4, -24.0, 0.85, 'laurel', 3.0, 1.2); hr(-24.0, -26.8, 0.85, 'ivy', 2.8, 1.2);
    hr(-31.6, -34.0, 0.85, 'ivy', 3.0, 1.3); hr(-34.0, -38.5, 0.85, 'laurel', 3.2, 1.3); hr(-38.5, -41.0, 0.85, 'ivy', 2.9, 1.2);
    hr(-48.2, -52.0, 0.75, 'box', 1.25, 0.8); hr(-55.5, -66.3, 0.75, 'box', 1.25, 0.8);
    dome(MP(-53.6, 1.4), 1.0, 1.7, 'laurel');
    // alberi: i due tigli enormi sul fronte, il cedro azzurro davanti alla villa, il giardino scuro fra le due case
    tree('broad', MP(-23.5, 2.8), 16, 1.5, '#5aa03c', 0.68, 0.45);
    tree('broad', MP(-36, 3.8), 16.5, 1.55, '#58a03a', 0.68, 0.45);
    tree('atlas', MP(-50, 7), 14, 1.2, '#7f9aa0', 0.7, 0.45);
    tree('aspen', MP(-56, 2.6), 6.5, 0.8, '#9ac060', 0.74, 0.15);
    for (const [p, H, sp, c] of [[[229.0, 229.0], 11, 'magnolia', '#2f5a2a'], [[224.0, 221.5], 9, 'magnolia', '#355f2c'], [[230.4, 236.5], 10, 'broad', '#3a6a30'], [[205.0, 246.5], 10, 'broad', '#6a9a40'],
      [[213.0, 251.5], 9, 'magnolia', '#3e6a30'], [[197.5, 243.5], 8, 'broad', '#9ab048'], [[208.5, 258.0], 10, 'broad', '#4f7a34'], [[219.5, 238.5], 7, 'broad', '#4a7434']]) tree(sp, p, H, 1.1, c, 0.64, 0.3);
  }
}
