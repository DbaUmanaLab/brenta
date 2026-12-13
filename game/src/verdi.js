// Via Chiesa da via Manzoni all'incrocio con via Verdi, e tutta via Verdi fino a via Marconi: case singole, il vecchio cinema
// col suo piazzale, recinzioni, giardini. Rilievo: Street View (aprile 2025) e ortofoto. Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
// Qui: aggancio, assi stradali corretti, attrezzi comuni e le case di via Chiesa. Via Verdi in verdi2.js e verdi3.js, suolo in verdisuolo.js.
// Scritte generiche: nessun nome commerciale reale.
import * as THREE from 'three';
import { SPEC_H, DETAILED, TILE, W, obb, hipRoof } from './landmarks.js';
import { fr } from './pizzeria.js';
import { verdiTex, crackTex, sideTex, VT } from './verditex.js';
import { verdi2 } from './verdi2.js';
import { verdi3 } from './verdi3.js';
import { suoloVerdi } from './verdisuolo.js';

export const VID = { VILLA: 367670644, FILA: 367675886, SALMONE: 367673597, ARCO: 367670120, BIANCA: 367673090, SIEPE: 367671132, GIALLA: 367670319, ALTA: 367676036, ROSSA: 367675109, ARANCIO: 367673365,
  PAD: 367671231, GARAGE: 367671774, MURO: 367673334, GRANDE: 367674385, SCALA: 367672289, RETRO: 367672770, BALC: 367672887, ROSSA2: 367671560, TENDE: 367674105, CINEMA: 367676016,
  GRIGIA: 367671739, ULIVO: 367671803, ULIVO_E: 367675668, ROSA: 367671057, PINK_O: 367674409, PINK: 367673453, BUNG: 367674134, BOX: 367673081, GRATA: 367674465, NUOVA: 367672707, NUOVA_B: 367670084,
  OFF: 367675244, TORRE: 367670973, TORRE_E: 367674293 };
export const VH = { VILLA: 9.6, FILA: 8.2, SALMONE: 9.4, ARCO: 9.2, BIANCA: 8, SIEPE: 8.2, GIALLA: 8.4, ALTA: 8.4, ROSSA: 5.4, ARANCIO: 8.6, PAD: 6, GARAGE: 9.4, MURO: 4.6, GRANDE: 10.6, SCALA: 8.6, RETRO: 6, BALC: 8.8, ROSSA2: 9.2,
  TENDE: 7.6, CINEMA: 11, GRIGIA: 9, ULIVO: 8, ULIVO_E: 7.4, ROSA: 8.6, PINK_O: 8.4, PINK: 9, BUNG: 6.2, BOX: 3, GRATA: 8, NUOVA: 7.6, NUOVA_B: 7.6, OFF: 5.6, TORRE: 9, TORRE_E: 8.4 };
for (const [k, h] of Object.entries(VH)) { DETAILED.add(VID[k]); SPEC_H.set(VID[k], h); }
Object.assign(TILE, { v_side: 6 });

// assi rilevati: via Chiesa ~0,9 m più a sud di OSM, via Verdi ~1 m più a ovest (foto e ortofoto)
const MOVE = [[[328.3, 32.8], [328.3, 31.9]], [[384.1, 42.7], [383.1, 41.8]], [[380.9, 71.3], [379.9, 71.3]], [[373.8, 114.8], [372.8, 114.8]], [[364.6, 165.7], [363.6, 165.7]], [[359.9, 194.2], [358.9, 194.2]], [[354.8, 227.4], [353.8, 227.4]], [[345.0, 284.9], [344.2, 284.9]]];
export const JV = [383.1, 41.8];
export const AX_C = [[270, 22.4], [281, 24.1], [292, 25.8], [328.3, 31.9], JV, [399.7, 45.6], [420, 50.2]];
export const AX_V = [JV, [379.9, 71.3], [372.8, 114.8], [363.6, 165.7], [358.9, 194.2], [353.8, 227.4], [344.2, 284.9], [344.4, 287.5], [342.3, 297.0]];

/** dopo prepareEst e prima di prepareStreets */
export function prepareVerdi(map) {
  map.lampless.push([285, -14, 418, 64], [326, 40, 412, 300]);
  for (const r of map.roads) for (const p of r.pts) for (const [a, b] of MOVE) if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.3) { p[0] = b[0]; p[1] = b[1]; }
  const B = new Map(map.buildings.map((b) => [b.id, b])), set = (id, poly) => { if (B.has(id)) B.get(id).poly = poly; };
  // la casa rossa bassa sta davanti (OSM le ha scambiate): qui i poligoni seguono le foto
  set(VID.ROSSA, [[373.6, 28.3], [374.7, 21.9], [364.7, 20.3], [363.7, 26.6]]);
  if (B.has(VID.CINEMA)) B.get(VID.CINEMA).poly = [[378.2, 147.4], [409.3, 152.4], [411.8, 138.3], [380.6, 132.6]]; // facciata dritta, ali in mattoni comprese
}

const UVS = { e_stain: [14, 7], e_brick: [1.6, 1.6], e_raw: [5, 5], e_rough: [4, 4], v_side: [6, 6], pebble: [1.2, 1.2], conc: [3, 3] };

export function buildVerdi(o, mkChain) {
  const { mats, kit, I, M4, cyl, ball, dot } = o, q0 = o.qEst; if (!q0) return;
  const std = (map, x = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.93, side: THREE.DoubleSide, ...x });
  Object.assign(mats, { v_misc: std(verdiTex(), { alphaTest: 0.35, transparent: true }), v_crack: std(crackTex(), { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), v_side: std(sideTex()) });
  const q = Object.create(q0), Cc = mkChain(AX_C), Cv = mkChain(AX_V); q.Cc = Cc; q.Cv = Cv;
  const bis = (C, k, v) => { let a = 0, b = C.len; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (C.at(m)[k] < v) a = m; else b = m; } return a; };
  q.cs = (x) => bis(Cc, 'x', x); q.vs = (y) => bis(Cv, 'y', y);
  q.cx = (x, d) => Cc.p(q.cs(x), d); // via Chiesa: d > 0 a sud
  q.vy = (y, d) => Cv.p(q.vs(y), d); // via Verdi: d > 0 a est
  q.cstrip = (x0, x1, d) => { const A = []; for (let x = x0; x < x1 - 0.5; x += 3) A.push(q.cx(x, d)); A.push(q.cx(x1, d)); return A; };
  q.vstrip = (y0, y1, d) => { const A = []; for (let y = y0; y < y1 - 0.5; y += 3) A.push(q.vy(y, d)); A.push(q.vy(y1, d)); return A; };
  q.vt = (k, x, y, z, w, h, ry = 0) => { const [a, b, c, d] = VT[k], g = new THREE.PlaneGeometry(w, h), t = g.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, (a + 1 + t.getX(i) * (c - 2)) / 2048, 1 - (b + 1 + (1 - t.getY(i)) * (d - 2)) / 1024); if (ry) g.rotateY(ry); g.translate(x, y, z); kit.add('v_misc', g, '#ffffff'); };
  // parete qualsiasi (timpani, archi) nel riferimento della facciata, spessa dep verso l'interno
  q.parete = (f, m, c, P, H = [], dep = 0.32) => { kit.base = f.M; const s = new THREE.Shape(P.map((p) => new THREE.Vector2(...p))); s.holes = H; const g = new THREE.ExtrudeGeometry(s, { depth: dep, bevelEnabled: false, curveSegments: 20 }), t = g.attributes.uv, [U, V] = UVS[m] || [3, 3]; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / U, (m === 'e_stain' ? t.getY(i) + 2.4 : t.getY(i)) / V); g.translate(0, 0, -dep); kit.add(m, g, c); };
  q.arco = (x, y, w, hs) => { const p = new THREE.Path(), a = x - w / 2; p.moveTo(a, y); p.lineTo(a + w, y); p.lineTo(a + w, hs); p.absarc(x, hs, w / 2, 0, Math.PI, false); p.lineTo(a, y); return p; };
  q.tondo = (x, y, R) => { const p = new THREE.Path(); p.absarc(x, y, R, 0, Math.PI * 2, true); return p; };
  q.oblo = (x, y, R, c = '#f2efe6') => { const g = new THREE.TorusGeometry(R, 0.06, 6, 28); g.translate(x, y, 0.02); kit.add('matte', g, c); kit.disk('glass', '#5a6c78', x, y, R, -0.2, -0.17, 24); };
  // corpo pieno dietro le facciate (rientrato di 6 cm perché le pareti con le aperture stiano davanti)
  q.corpo = (f, x0, x1, z0, z1, H, m = 'e_stain', c = '#efe9dc', ins = 0.45) => { kit.base = f.M; kit.box(m, c, x0 + ins, x1 - ins, 0, H, z1 + ins, z0 - ins); }; // dietro lo spessore dei muri: non chiude finestre e porte
  // falda piana: e = [x, y] in gronda, k = [x, y] al colmo, da z0 (davanti) a z1 (dietro)
  q.spiov = (f, e, k, z0, z1, { c = '#9a5a44', soff = '#e6dfcf', t = 0.12 } = {}) => { const w = (x, y, z) => q.wp(f, x, y, z); q.quad('roof', c, [w(e[0], e[1] + t, z0), w(e[0], e[1] + t, z1), w(k[0], k[1] + t, z1), w(k[0], k[1] + t, z0)]); if (soff) q.soff('matte', soff, [w(e[0], e[1], z0), w(k[0], k[1], z0), w(k[0], k[1], z1), w(e[0], e[1], z1)]); kit.base = f.M; };
  // tetto a capanna col colmo perpendicolare alla facciata (timpano su strada): gronde a xl e xr
  q.capanna = (f, xl, xr, xm, He, Hr, z0, z1, { c = '#9a5a44', soff = '#e6dfcf', ov = 0.5, gut = '#4a4440', fascia = null, back = null, Hr2 = He } = {}) => {
    const p = (Hr - He) / Math.abs(xm - xl), p2 = (Hr - Hr2) / Math.abs(xr - xm), E = [xl - ov, He - ov * p], F = [xr + ov, Hr2 - ov * p2]; q.spiov(f, E, [xm, Hr], z0, z1, { c, soff }); q.spiov(f, F, [xm, Hr], z0, z1, { c, soff }); kit.base = f.M;
    for (const [a, s] of [[E, -1], [F, 1]]) { q.rod('metal', gut, [a[0] + s * 0.06, a[1] + 0.05, z0], [a[0] + s * 0.06, a[1] + 0.05, z1], 0.08, 8); if (fascia) for (const z of [z0, z1]) q.rod('matte', fascia, [a[0], a[1] + 0.1, z], [xm, Hr + 0.12, z], 0.09, 4); }
    if (back) { const k = kit.base; q.tri('e_stain', back, [q.wp(f, xl, He, z1 + ov), q.wp(f, xr, Hr2, z1 + ov), q.wp(f, xm, Hr - 0.02, z1 + ov)], new THREE.Vector3(...q.wp(f, 0, 0, -1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0))), He); kit.base = k; } I(); kit.base = f.M;
  };
  // balcone: soletta, cielino, ringhiera (bars: ferro; white: tubolare bianco; solid: parapetto pieno; glass: vetro)
  q.balc = (x0, x1, y, D, { slab = '#e2ddd2', rail = '#2e2c2a', kind = 'bars', h = 1.0, ends = true, step = 0.12 } = {}) => {
    kit.box('conc', slab, x0, x1, y - 0.16, y, 0, D); q.sotto(x0, x1, y - 0.166, 0, D, slab); kit.box('conc', slab, x0, x1, y - 0.2, y - 0.02, D - 0.04, D + 0.02);
    const sides = ends ? [[x0, 0, x0, D], [x0, D, x1, D], [x1, D, x1, 0]] : [[x0, D, x1, D]];
    for (const [a, za, b, zb] of sides) { const L = Math.hypot(b - a, zb - za), n = Math.max(1, Math.round(L / step)), at = (t) => [a + (b - a) * t, za + (zb - za) * t];
      if (kind === 'solid') { const [u0, v0] = at(0), [u1, v1] = at(1); kit.box('e_stain', rail, Math.min(u0, u1) - 0.06, Math.max(u0, u1) + 0.06, y, y + h, Math.min(v0, v1) - 0.06, Math.max(v0, v1) + 0.06); continue; }
      if (kind === 'glass') { const [u0, v0] = at(0), [u1, v1] = at(1); kit.box('glass', '#a9bcc4', Math.min(u0, u1) - 0.01, Math.max(u0, u1) + 0.01, y + 0.05, y + h - 0.05, Math.min(v0, v1) - 0.01, Math.max(v0, v1) + 0.01); }
      const R = kind === 'white' ? 0.022 : 0.011; for (let i = 0; i <= n; i++) { if (kind === 'glass' && i % 6) continue; const [u, v] = at(i / n); q.rod('metal', rail, [u, y, v], [u, y + h, v], R, 4); }
      q.rod('metal', rail, [...[at(0)].map(([u, v]) => [u, y + h, v])[0]], [...[at(1)].map(([u, v]) => [u, y + h, v])[0]], kind === 'white' ? 0.03 : 0.022, 5); if (kind !== 'glass') q.rod('metal', rail, [at(0)[0], y + 0.12, at(0)[1]], [at(1)[0], y + 0.12, at(1)[1]], 0.014, 4); }
  };
  // tenda da sole: telo inclinato con la mantovana (smerlata o dritta), righe facoltative
  q.tenda = (x, w, y, D, c, { drop = 0.55, smerlo = true, righe = null } = {}) => { const P = [q.wp0(x - w / 2, y, 0.02), q.wp0(x + w / 2, y, 0.02), q.wp0(x + w / 2, y - drop, D), q.wp0(x - w / 2, y - drop, D)];
    q.quad('fabric', c, [P[3], P[2], P[1], P[0]]); kit.base = q.fM; const n = Math.max(2, Math.round(w / 0.32)); for (let i = 0; i < n; i++) { const a = x - w / 2 + w * i / n, b = a + w / n, cc = righe && i % 2 ? righe : c; kit.box('fabric', cc, a, b, y - drop - 0.22, y - drop, D, D + 0.01); if (smerlo) { const g = new THREE.CircleGeometry(w / n / 2, 8, Math.PI, Math.PI); g.translate((a + b) / 2, y - drop - 0.22, D + 0.005); kit.add('fabric', g, cc); } }
    if (righe) for (let i = 1; i < n; i += 2) { const a = x - w / 2 + w * i / n, b = a + w / n; q.quad('fabric', righe, [q.wp0(a, y - drop + 0.01, D - 0.005), q.wp0(b, y - drop + 0.01, D - 0.005), q.wp0(b, y + 0.01, 0.025), q.wp0(a, y + 0.01, 0.025)]); kit.base = q.fM; }
    for (const s of [-1, 1]) q.rod('metal', '#6a6a66', [x + s * w / 2, y - 0.1, 0], [x + s * w / 2, y - drop, D], 0.015, 4); };
  q.su = (f) => { q.fM = f.M; q.wp0 = (x, y, z) => q.wp(f, x, y, z); kit.base = f.M; };
  // scala esterna lungo la facciata: sale da xa (terra) a xb (quota H), larga da z0 a z1; muretto pieno o a giorno
  q.scalaF = (xa, xb, H, z0, z1, { c = '#ebe6dc', step = '#cfc8ba', rail = '#f1efe9', pieno = true, land = 0 } = {}) => { const n = Math.max(3, Math.round(H / 0.17)), s = Math.sign(xb - xa), dx = (xb - xa) / n;
    for (let i = 0; i < n; i++) { const x = xa + dx * i, y = H * (i + 1) / n; kit.box('conc', step, Math.min(x, x + dx), Math.max(x, x + dx), y - 0.04, y, z0, z1 + 0.03); if (pieno) kit.box('e_stain', c, Math.min(x, x + dx), Math.max(x, x + dx), 0, y - 0.04, z0, z1); }
    if (land) { kit.box('conc', step, Math.min(xb, xb + s * land), Math.max(xb, xb + s * land), H - 0.16, H, z0, z1 + 0.03); if (pieno) kit.box('e_stain', c, Math.min(xb, xb + s * land), Math.max(xb, xb + s * land), 0, H - 0.16, z0, z1); }
    const top = (x) => (x - xa) / (xb - xa) * H; for (let x = xa + s * 0.15; s > 0 ? x < xb : x > xb; x += s * 0.13) q.rod('metal', rail, [x, top(x), z1], [x, top(x) + 0.95, z1], 0.011, 4); q.rod('metal', rail, [xa, 0.95, z1], [xb, H + 0.95, z1], 0.026, 5); if (land) q.rod('metal', rail, [xb, H + 0.95, z1], [xb + s * land, H + 0.95, z1], 0.026, 5); };
  q.colonna = (x, z, y0, y1, R = 0.16, c = '#f1ede4', m = 'matte') => { cyl(m, c, x, z, R, R * 0.9, y0, y1, 12); kit.box(m, c, x - R - 0.04, x + R + 0.04, y1 - 0.1, y1, z - R - 0.04, z + R + 0.04); kit.box(m, c, x - R - 0.03, x + R + 0.03, y0, y0 + 0.12, z - R - 0.03, z + R + 0.03); };
  q.camino = (x, z, y0, y1, { c = '#e8e2d6', cap = '#7a6a5c', w = 0.32, ven = false } = {}) => { kit.box('e_stain', c, x - w, x + w, y0, y1, z - w, z + w); if (ven) { const g = new THREE.CylinderGeometry(w * 1.5, w * 0.7, 0.55, 10, 1, true); g.translate(x, y1 + 0.27, z); kit.add('conc', g, c); cyl('dark', '#2a2622', x, z, w * 1.4, w * 1.4, y1 + 0.5, y1 + 0.52, 10); } else { kit.box('conc', cap, x - w - 0.08, x + w + 0.08, y1, y1 + 0.08, z - w - 0.08, z + w + 0.08); for (const s of [-1, 1]) kit.box('conc', cap, x + s * w * 0.6 - 0.06, x + s * w * 0.6 + 0.06, y1 + 0.08, y1 + 0.32, z - w * 0.6, z + w * 0.6); kit.box('conc', cap, x - w - 0.1, x + w + 0.1, y1 + 0.32, y1 + 0.4, z - w - 0.1, z + w + 0.1); } };
  // pareti di un poligono in senso orario (OSM), con aperture per lato; skip: [A, B] il lato già fatto a parte
  q.pareti = (P, H, m, c, { skip = null, items = () => [], trim = null } = {}) => { const n = P.length, near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.15; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (skip && ((near(a, skip[0]) && near(b, skip[1])) || (near(a, skip[1]) && near(b, skip[0])))) continue; const g = fr(b, a); if (g.len < 0.3) continue; q.muro(g, m, c, [0, g.len, 0, H], items(g.len), trim ? { trim } : {}); } I(); };
  q.pluv = (x, y1, z = 0.1, c = '#4a4440') => { q.rod('metal', c, [x, 0.05, z], [x, y1, z], 0.05, 8); };
  q.tegole = (pts, H, opts = {}) => q.tetto(pts, H, { c: '#9a5a44', eave: 0.8, pitch: 0.34, soff: '#e8e2d6', ...opts });
  q.capp = (pts, H, { c = '#9a5a44', eave = 0.7, pitch = 0.5, gm = 'e_stain', gc = '#efe9dc' } = {}) => { const ob = obb(pts.map(W)); hipRoof(kit, 'roof', c, ob, H, { eave, pitch, gable: true, gableMat: gm, gableColor: gc }); kit.base = ob.M; const L = ob.L / 2 + eave, V = ob.W / 2 + eave, e = H - eave * pitch; q.sotto(-L, L, e - 0.02, -V, V, '#e6dfcf'); for (const s of [-1, 1]) kit.box('metal', '#4a4440', -L, L, e - 0.13, e + 0.03, s > 0 ? V : -V - 0.12, s > 0 ? V + 0.12 : -V); I(); return ob; };

  const has = (k, f) => { const b = q.B.get(VID[k]); if (b) { f(o, q, b); I(); } };
  has('VILLA', villa); has('FILA', fila); has('ARCO', arco); has('SIEPE', siepe); has('GIALLA', gialla); has('ROSSA', rossa); has('ARANCIO', arancio); I();
  verdi2(o, q, has); verdi3(o, q, has); suoloVerdi(o, q); I();
  for (const [k, h] of Object.entries(VH)) q.setH(VID[k], h);
}

// ---------------------------------------------------------------- 1. villa bianca: cantonali e cornice a dente di sega in mattoni, scuri verdi, terrazzo sul muro di sassi
function villa(o, q) {
  const { kit, cyl, dot, I } = o, { muro, rod } = q, NW = [285.5, 18.8], NE = [304.4, 22.1], SE = [306.4, 11.0], SW = [287.6, 7.6], H = 7.1, WH = '#f5f2eb', GR = '#2b4a3c', ST = '#e4dfd4', BR = '#c8775a', f = fr(NE, NW), L = f.len, D = fr(SE, NE).len;
  const sh = (x, y, w = 0.95, h = 1.45) => ['scuri', x, y, w, h, GR, { sill: ST }], Y0 = 1.0;
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', WH);
  muro(f, 'e_stain', WH, [0, L, Y0, H], [sh(2.3, 4.4), sh(6.0, 4.4), ['win', 9.6, 4.0, 1.2, 2.15, 2, { c: '#2a2420' }], sh(13.2, 4.4), sh(16.9, 4.4), ['aperta', 2.3, Y0 + 0.45, 0.95, 1.5, GR, { fr: '#7a4e2c' }], sh(6.0, Y0 + 0.45), ['buio', 9.6, Y0 + 0.25, 1.2, 1.25, '#1c1a18', -0.22], ['cotto', 9.6, 2.75, 1.25, 1.05], sh(13.2, Y0 + 0.45), ['aperta', 16.9, Y0 + 0.45, 0.95, 1.5, GR, { fr: '#7a4e2c' }]], { trim: ST, tt: 0.13 });
  q.est('lace', 9.6, 5.05, -0.262, 1.1, 2.0); q.sbarre(9.6, Y0 + 0.25, 1.2, 1.25, '#24221f', -0.06, 8); q.vt('plaque', 9.6, 3.25, 0.012, 0.42, 0.3); kit.box('matte', ST, 8.85, 10.35, 2.62, 2.72, -0.1, 0.08);
  // cantonali, cornice, zoccolo
  const quoin = (g, x0, x1) => { kit.base = g.M; kit.box('e_brick', BR, x0, x1, Y0 * (g === f ? 1 : 0), H, -0.02, 0.035); }; quoin(f, 0, 0.7); quoin(f, L - 0.7, L);
  const cornice = (g, n, y0 = Y0) => { kit.base = g.M; kit.box('e_brick', BR, -0.04, n + 0.04, H - 0.62, H - 0.02, -0.02, 0.06); for (let x = 0.1; x < n - 0.1; x += 0.24) kit.box('e_brick', '#b8664a', x, x + 0.12, H - 0.46, H - 0.34, 0.06, 0.16); kit.box('e_brick', '#a85a40', -0.06, n + 0.06, H - 0.2, H - 0.02, 0.06, 0.2); kit.box('conc', '#c9c2b4', -0.02, n + 0.02, y0, y0 + 0.16, -0.02, 0.05); }; cornice(f, L);
  kit.base = f.M; kit.box('pebble', '#ffffff', -0.2, L + 0.2, 0, 0.82, 0, 1.3); kit.box('e_brick', '#c98a6c', -0.22, L + 0.22, 0.82, 0.98, 0.02, 1.32); kit.box('conc', '#dcd7cc', -0.25, L + 0.25, 0.98, 1.04, -0.02, 1.38); kit.box('e_slab', '#cfcac0', 0, L, 1.04, 1.05, 0, 1.25);
  for (const x of [3.8, 8.0]) kit.box('dark', '#3a4a5c', x, x + 1.1, 1.05, 1.06, 0.1, 0.65); o.lineCol(q.xy(f, -0.2, 1.3), q.xy(f, L + 0.2, 1.3), 0.12, 1.05);
  // lanterne su mensole a ricciolo, campanello, gronda e pluviali
  const lant = (x, y, z = 0) => { rod('metal', '#1e1d1c', [x, y, z], [x, y, z + 0.55], 0.018, 5); q.rod('metal', '#1e1d1c', [x, y - 0.25, z], [x, y, z + 0.4], 0.012, 4); const g = new THREE.CylinderGeometry(0.12, 0.08, 0.32, 6); g.translate(x, y - 0.2, z + 0.6); kit.add('glass', g, '#d8d0b0'); cyl('metal', '#1e1d1c', x, z + 0.6, 0.15, 0.04, y - 0.04, y + 0.12, 6); };
  kit.base = f.M; lant(0.95, 3.4); lant(L - 1.0, 3.4); for (const x of [0.12, L - 0.12]) rod('metal', '#4a4440', [x, Y0, 0.12], [x, H, 0.12], 0.05, 8);
  q.falde(f, 0, L, D, H, { c: '#8f5a44', pitch: 0.42, ridge: D / 2, ef: 0.45, eb: 0.45, es: 0.3, soff: '#e6dfcf', gm: 'e_stain', gc: WH, gut: '#3e3a36' });
  // testata est sul cortile: balconcino, porta, oculo, comignolo; cornice di mattoni sui rampanti
  const e = fr(SE, NE); muro(e, 'e_stain', WH, [0, D, 0, H], [sh(3.4, 4.4), ['win', 7.2, 3.85, 1.0, 2.2, 2, { c: '#2a2420' }], sh(3.4, 1.2), ['porta', 7.2, 0.12, 1.15, 2.45, '#3c2a1e', { n: 2 }]], { trim: ST, tt: 0.13 }); kit.base = e.M;
  q.balc(6.5, 7.9, 3.8, 0.55, { rail: '#1e1d1c', step: 0.1, h: 0.95 }); q.volute(6.55, 7.85, 3.8, 0.53, '#1e1d1c', { u: 0.6 }); q.oblo(D / 2, H + 1.4, 0.3); quoin(e, 0, 0.7); quoin(e, D - 0.7, D); cornice(e, D, 0); lant(D - 1.0, 3.3); q.vt('bell', 8.25, 1.35, 0.012, 0.16, 0.26); q.vt('num', 8.25, 1.85, 0.012, 0.18, 0.12);
  for (const s of [-1, 1]) q.rod('e_brick', BR, [D / 2 + s * (D / 2 + 0.3), H - 0.1, 0.08], [D / 2, H + D / 2 * 0.42 - 0.02, 0.08], 0.13, 4);
  q.camino(D / 2, -0.6, H + 1.6, H + 4.2, { c: '#ece6da', cap: '#bdb4a4', w: 0.36 });
  // ovest e retro
  muro(fr(NW, SW), 'e_stain', WH, [0, D, 0, H], [sh(3.2, 4.4), sh(7.6, 4.4)], { trim: ST }); quoin(fr(NW, SW), 0, 0.7); muro(fr(SW, SE), 'e_stain', '#ece7dc', [0, L, 0, H], [3, 7, 12, 16].flatMap((x) => [sh(x, 4.4), sh(x, 1.2)]), { trim: ST }); I();
}

// ---------------------------------------------------------------- 2–3–5. fila a nord: casa moderna grigia, casa crema col balcone lungo, casa salmone, casa bianca dagli scuri rossi
function fila(o, q) {
  const { kit } = o, { muro, rod } = q, BR = '#6a4836', p = (a, b) => [a, b];
  // casa moderna (x 280–287): intonaco bianco e grigio, balconi a tubolari bianchi, scala esterna
  { const SW = p(281.6, 43.7), SE = p(286.8, 44.5), NE = p(285.5, 55.3), NW = p(279.9, 54.5), f = fr(SW, SE), L = f.len, D = 10.6, H = 6.4; q.corpo(f, 0, L, 0, -D, H, 'e_stain', '#eeeeea');
    muro(f, 'e_stain', '#f1f1ee', [0, L, 0, H], [['porta', 3.4, 0.12, 1.8, 2.3, '#e8e8e4', { n: 2, glass: 0.88, g: '#5c6870' }], ['win', 1.2, 0.95, 1.0, 1.4, 1, { c: '#e8e8e4' }], ['porta', 2.6, 3.4, 2.6, 2.2, '#e8e8e4', { n: 2, glass: 0.9, g: '#5c6870' }]]); kit.base = f.M; kit.box('e_stain', '#9a9c9c', L - 1.6, L, 0, H, 0, 0.12);
    q.balc(-0.3, L + 0.2, 3.3, 1.5, { rail: '#f2f2ee', kind: 'white', step: 0.6, h: 1.0 }); for (let k = 0; k < 3; k++) rod('metal', '#f2f2ee', [-0.3, 3.55 + k * 0.25, 1.5], [L + 0.2, 3.55 + k * 0.25, 1.5], 0.018, 5); for (const x of [-0.1, L]) { kit.box('matte', '#f0f0ec', x - 0.12, x + 0.12, 0, 3.15, 1.3, 1.54); o.dot(...q.xy(f, x, 1.42), 0.14, 3); }
    q.tetto([SW, SE, NE, NW], H, { c: '#7a5a4c', eave: 0.9, pitch: 0.26, soff: '#e8e6e0' }); kit.base = f.M; q.scalaF(-0.2, -0.2 - 2.9, 3.2, -0.2, -1.4, { pieno: false, rail: '#f2f2ee' }); }
  // casa crema (x 287–295.6): balcone lungo col parapetto pieno, tende a righe, porticato
  { const SW = p(286.7, 45.7), SE = p(295.6, 46.8), NE = p(294.5, 56.8), f = fr(SW, SE), L = f.len, D = 10.2, H = 6.6, Y = '#f0d8a2', AW = '#e8dcc0'; q.corpo(f, 0, L, 0, -D, H, 'e_stain', Y);
    muro(f, 'e_stain', Y, [0, L, 0, H], [['roll', 1.6, 4.0, 1.3, 1.45, BR], ['porta', 4.6, 3.45, 1.4, 2.2, BR, { n: 2, glass: 0.9 }], ['roll', 7.6, 4.0, 1.3, 1.45, BR], ['win', 1.7, 0.95, 1.5, 1.4, 2, { c: '#7a5038' }], ['porta', 4.5, 0.12, 1.1, 2.25, '#6a4430'], ['porta', 7.3, 0.12, 2.4, 2.25, '#c9c4ba', { n: 3, glass: 0.9 }]], { trim: '#f4ead2', tt: 0.08 });
    kit.base = f.M; q.balc(-0.1, L + 0.1, 3.3, 1.3, { kind: 'solid', rail: '#f4ecd8', h: 0.95 }); q.su(f); q.tenda(1.7, 2.2, 3.05, 1.2, AW, { righe: '#c8b48c', smerlo: false }); q.tenda(6.9, 3.6, 3.05, 1.25, AW, { righe: '#c8b48c', smerlo: false }); kit.base = f.M; for (const x of [3.4, 5.8]) { rod('dark', '#5c5650', [x, 3.6, 0.04], [x, 5.4, 0.04], 0.012, 4); }
    q.tetto([SW, SE, NE, [287.9, 55.9]], H, { c: '#8f5a46', eave: 0.85, pitch: 0.3, soff: '#ece4d2' }); kit.base = f.M; q.camino(4.2, -5, H + 0.6, H + 2.5, { c: Y }); q.ac(L - 0.7, 5.2); }
  // casa salmone (x 295.6–306.6): due piani alti, finestrelle del sottotetto, marcapiano, portone di legno
  { const SW = p(295.6, 46.8), SE = p(306.6, 48.1), NE = p(305.5, 57.2), NW = p(294.6, 55.8), f = fr(SW, SE), L = f.len, H = 7.9, S = '#ec9a82', SC = '#7a4a32';
    q.corpo(f, 0, L, 0, -9.1, H, 'e_stain', S); const xs = [1.5, 4.1, 6.8, 9.4];
    muro(f, 'e_stain', S, [0, L, 0, H], [...xs.map((x) => ['scuri', x, 4.1, 0.9, 1.45, SC, { sill: '#f0e2d0' }]), ...[2.8, 5.5, 8.2].map((x) => ['buio', x, 6.75, 0.55, 0.42, '#2a201c', -0.12]), ['aperta', 1.5, 0.9, 0.9, 1.4, SC, { fr: '#8a5a3a' }], ['porta', 5.4, 0.12, 1.5, 2.5, '#6a4632', { n: 2 }], ['aperta', 9.0, 0.9, 0.9, 1.4, SC, { fr: '#8a5a3a' }]], { trim: '#f4e0cc', tt: 0.1 });
    kit.base = f.M; kit.box('e_stain', '#dc7e66', -0.02, L + 0.02, 3.15, 3.42, -0.02, 0.06); kit.box('e_stain', '#dc7e66', -0.02, L + 0.02, 0, 0.42, -0.02, 0.04); for (const x of [3.3, 7.4]) { kit.disk('matte', '#f2dcc8', x, 1.85, 0.2, 0, 0.03, 16); kit.disk('matte', '#d88870', x, 1.85, 0.14, 0.03, 0.05, 16); }
    for (const x of [1.5, 9.0]) for (let k = 0; k < 7; k++) o.ball('leaf', ['#c23a4c', '#4f7a3a', '#e8a0b4'][k % 3], x - 0.35 + k * 0.12, 0.95, 0.12, 0.08); q.falde(f, 0, L, 9.1, H, { c: '#8f5a46', pitch: 0.3, ef: 0.55, es: 0.15, soff: '#e8d4c4', gm: 'e_stain', gc: S, gut: '#5a4436' }); kit.base = f.M; q.camino(7.4, -6, H + 1.3, H + 2.6, { c: S }); }
  // casa bianca (x 306.6–319.4): scuri bordò aperti, balcone a vetri, tetto a padiglione basso col bordo di lamiera
  { const SW = p(306.6, 48.1), SE = p(319.4, 49.7), NE = p(318.0, 58.8), NW = p(311.4, 57.9), f = fr(SW, SE), L = f.len, H = 6.6, WH = '#f6f5f1', RD = '#9c2434';
    q.corpo(f, 0, L, 0, -9.2, H, 'e_stain', WH); const op = (x, y, w, h) => ['aperta', x, y, w, h, RD, { fr: '#f2f0ea', lace: false, sill: '#e4e2dc' }];
    muro(f, 'e_stain', WH, [0, L, 0, H], [op(1.4, 4.0, 0.9, 1.35), op(3.5, 4.0, 0.9, 1.35), ['porta', 6.4, 3.4, 1.6, 2.2, '#f2f0ea', { n: 2, glass: 0.92, g: '#55626a' }], op(9.4, 4.0, 0.9, 1.35), op(11.4, 4.0, 0.9, 1.35), ['porta', 2.6, 0.12, 2.6, 2.3, '#f2f0ea', { n: 3, glass: 0.92, g: '#55626a' }], ['porta', 7.2, 0.12, 1.1, 2.3, '#8a8f92'], op(10.4, 0.95, 1.0, 1.4)]);
    kit.base = f.M; kit.box('e_stain', '#f2f1ec', 4.8, L, 0, 3.0, 0, 1.8); kit.box('e_stain', WH, 4.7, 4.9, 0, 3.3, 0, 1.8); q.balc(4.6, L + 0.1, 3.3, 1.8, { kind: 'glass', rail: '#c9ccce', h: 1.0, slab: '#f0efea' }); kit.box('glass', '#55626a', 5.2, 6.8, 0.12, 2.6, 1.81, 1.83); kit.box('matte', '#6a6e70', 7.1, 8.4, 0.12, 2.5, 1.81, 1.85);
    q.tetto([SW, SE, NE, NW], H, { c: '#7c6a5e', eave: 0.6, pitch: 0.2, soff: '#ecebe6', gut: '#b9bcbe' }); kit.base = f.M; q.camino(3.5, -6, H + 0.4, H + 1.7, { c: WH, cap: '#9aa0a2' }); rod('metal', '#d8dcdc', [L - 0.12, 0, 0.12], [L - 0.12, H, 0.12], 0.05, 8); q.ac(-0.5, 4.2, -0.2); }
}

// ---------------------------------------------------------------- 4. casa crema col timpano su strada, l'oculo e il grande arco del portico a ovest
function arco(o, q) {
  const { kit, dot } = o, NE = [329.9, 16.2], NW = [315.7, 13.6], SE = [333.1, -2.1], CR = '#f0e6cc', WH = '#f6f1e6', GR = '#3c5a44', f = fr(NE, NW), L = f.len, D = fr(SE, NE).len, H = 6.3, R = 9.0, XM = 4.75, XS = 9.5, HW = 3.6, P = (H - 0) / 1;
  const ap = (x, y, w, h) => ['aperta', x, y, w, h, GR, { fr: '#e8e0cc', sill: '#e0d6c0' }];
  q.parete(f, 'e_stain', CR, [[0, 0], [L, 0], [L, HW], [XS, H], [XM, R], [0, H]], [q.hole(2.2, 3.5, 1.0, 2.15), q.hole(6.7, 3.75, 0.95, 1.35), q.hole(2.2, 0.95, 1.0, 1.4), q.hole(6.7, 0.95, 1.0, 1.4), q.arco(11.95, 0, 3.3, 2.3), q.tondo(XM, 7.75, 0.3)]);
  kit.base = f.M; q.win(2.2, 3.5, 1.0, 2.15, 2, { c: '#6a4a30' }); q.est('lace', 2.2, 4.55, -0.262, 0.9, 2.0); q.balc(1.5, 2.9, 3.45, 0.55, { rail: '#1e1d1c', step: 0.1 }); for (let k = 0; k < 6; k++) o.ball('leaf', ['#c23a4c', '#4f7a3a', '#e0d040'][k % 3], 1.65 + k * 0.22, 3.62, 0.4, 0.1);
  q.scuri(6.7, 3.75, 0.95, 1.35, GR, { sill: '#e0d6c0' }); q.win(2.2, 0.95, 1.0, 1.4, 2, { c: '#6a4a30' }); q.scuri(6.7, 0.95, 1.0, 1.4, GR, { sill: '#e0d6c0' }); q.oblo(XM, 7.75, 0.3, WH); q.vt('plaque', 4.3, 2.75, 0.01, 0.3, 0.2);
  for (const [x, y, w, h] of [[2.2, 3.5, 1.0, 2.15], [6.7, 3.75, 0.95, 1.35], [2.2, 0.95, 1.0, 1.4], [6.7, 0.95, 1.0, 1.4]]) q.trim(x, y, w, h, WH, 0.1);
  kit.box('matte', WH, XS - 0.22, XS + 0.22, 0, H - 0.1, -0.02, 0.07); kit.box('conc', '#d8ceb8', -0.02, L + 0.02, 0, 0.35, -0.02, 0.05); // lesena, zoccolo
  for (const [a, b] of [[[0, H], [XM, R]], [[XM, R], [XS, H]], [[XS, H], [L, HW]]]) q.rod('matte', WH, [a[0], a[1] - 0.1, 0.05], [b[0], b[1] - 0.1, 0.05], 0.09, 4);
  { const g = new THREE.TorusGeometry(1.75, 0.12, 6, 24, Math.PI); g.translate(11.95, 2.3, 0.02); kit.add('matte', g, WH); kit.box('matte', WH, 11.75, 12.15, 3.85, 4.2, -0.02, 0.1); } // ghiera e chiave
  // androne sotto l'arco: pareti, travetti, luce in fondo
  kit.box('e_stain', '#e4dac2', XS + 0.6, XS + 0.75, 0, 4.0, -7.0, -0.32); kit.box('e_stain', '#e4dac2', L - 0.85, L - 0.7, 0, 4.0, -7.0, -0.32); q.sotto(XS + 0.6, L - 0.7, 4.0, -7.0, -0.32, '#8a6a4a'); for (let z = -0.7; z > -7; z -= 0.6) kit.box('matte', '#6a4a30', XS + 0.6, L - 0.7, 3.82, 4.0, z - 0.07, z + 0.07); kit.box('setts', '#9a8c7c', XS + 0.75, L - 0.85, 0, 0.04, -7, 0);
  // corpi: blocco principale e ala bassa
  q.corpo(f, 0, XS, 0, -D, H, 'e_stain', CR); kit.base = f.M; kit.box('e_stain', CR, XS + 0.06, XS + 0.6, 0, H - 0.2, -11.3, -0.3); kit.box('e_stain', CR, L - 0.7, L - 0.06, 0, HW, -11.3, -0.3); kit.box('e_stain', CR, XS + 0.6, L - 0.7, 4.0, 5.0, -11.3, -0.32); kit.box('e_stain', CR, XS, L - 0.06, 0, 3.5, -11.36, -7.0);
  q.tri('e_stain', CR, [q.wp(f, 0, H, -D), q.wp(f, XS, H, -D), q.wp(f, XM, R, -D)], new THREE.Vector3(...q.wp(f, 0, 0, -1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0))), H); kit.base = f.M;
  q.capanna(f, 0, XS, XM, H, R, 0.55, -D - 0.5, { c: '#9a5c44', ov: 0.55, fascia: null }); q.spiov(f, [L + 0.45, HW - 0.45 * 0.545], [XS, H], 0.55, -11.8, { c: '#9a5c44' }); kit.base = f.M; q.rod('metal', '#4a4440', [L + 0.5, HW - 0.2, 0.55], [L + 0.5, HW - 0.2, -11.8], 0.08, 8);
  q.camino(XM, -2.2, R - 1.0, R + 1.5, { c: CR, cap: '#9a8c78' }); q.camino(XM, -D + 2.4, R - 1.0, R + 0.9, { c: CR, cap: '#9a8c78' });
  // fianco est sul vialetto: finestre con gli scuri verdi
  q.muro(fr(SE, NE), 'e_stain', CR, [0, D, 0, H], [4, 8.5, 13.5, 16.6].flatMap((x, i) => [ap(x, 3.9, 0.9, 1.3), i === 3 ? ['porta', x, 0.12, 1.0, 2.25, '#6a4a30'] : ap(x, 1.0, 0.9, 1.3)]), { trim: WH });
  o.lineCol(q.xy(f, XS + 0.6, -0.2), q.xy(f, XS + 0.6, -7), 0.1, 4); o.lineCol(q.xy(f, L - 0.75, -0.2), q.xy(f, L - 0.75, -7), 0.1, 4);
}

// ---------------------------------------------------------------- 6. casa bianca dietro la siepe di lauro e il grande acero (x 329–340)
function siepe(o, q) {
  const { kit } = o, SW = [330.3, 51.8], SE = [339.6, 53.4], NE = [338.4, 60.9], NW = [329.0, 59.4], f = fr(SW, SE), L = f.len, H = 6.4, WH = '#f3f1ea', BR = '#6a4a36';
  q.corpo(f, 0, L, 0, -7.6, H, 'e_stain', WH); q.muro(f, 'e_stain', WH, [0, L, 0, H], [['roll', 1.8, 4.0, 1.3, 1.4, BR], ['porta', 5.0, 3.4, 1.6, 2.2, BR, { n: 2, glass: 0.9 }], ['roll', 7.9, 4.0, 1.1, 1.4, BR], ['roll', 1.8, 1.0, 1.3, 1.4, BR, { gap: 0.4, frame: '#e8e4dc' }], ['porta', 5.0, 0.12, 1.2, 2.3, '#5c4232'], ['roll', 7.9, 1.0, 1.1, 1.4, BR]]);
  kit.base = f.M; q.balc(3.6, 6.4, 3.3, 1.2, { rail: '#2c2a28' }); q.tetto([SW, SE, NE, NW], H, { c: '#8a5c4a', eave: 1.0, pitch: 0.3, soff: '#ecebe4' }); kit.base = f.M; q.camino(2.4, -4.5, H + 0.6, H + 2.0, { c: WH }); q.muro(fr(SE, NE), 'e_stain', WH, [0, 7.6, 0, H], [['roll', 3.8, 4.0, 1.0, 1.3, BR], ['roll', 3.8, 1.0, 1.0, 1.3, BR]]);
}

// ---------------------------------------------------------------- 7. schiera gialla lunga: portici su pilastri di mattoni, terrazzi, comignoli alla veneziana
function gialla(o, q, b) {
  const { kit, dot, I } = o, Y = '#f4cf72', BR = '#5c4232', SE = [356.8, -3.0], NE = [352.7, 22.7], NWc = [345.6, 22.2], f = fr(SE, NE), L = f.len, H = 6.0, TL = '#a65a42';
  const ob = q.capp(b.poly, H, { c: TL, eave: 0.7, pitch: 0.48, gm: 'e_stain', gc: Y }); kit.base = ob.M; for (const x of [-ob.L / 2 + 4.5, 0, ob.L / 2 - 4.5]) q.camino(x, 0, H + 1.6, H + 2.9, { c: Y, w: 0.26, ven: true }); I();
  q.pareti(b.poly, H, 'e_stain', Y, { skip: [NE, SE], items: (n) => n > 6 ? [['roll', n * 0.3, 3.7, 1.0, 1.3, BR], ['roll', n * 0.7, 3.7, 1.0, 1.3, BR]] : [] });
  // fronte est sul giardino: tre unità con porte, terrazzini, portichetti
  const items = []; for (let u = 0; u < 3; u++) { const x0 = u * L / 3; items.push(['win', x0 + 1.6, 0.9, 1.4, 1.45, 2, { c: BR }], ['porta', x0 + 3.9, 0.12, 1.0, 2.3, '#3a2a20', { n: 1 }], ['porta', x0 + 6.4, 0.12, 1.6, 2.3, BR, { n: 2, glass: 0.9 }], ['roll', x0 + 1.6, 3.7, 1.2, 1.35, '#8a6a48', { gap: 0.35, frame: BR }], ['porta', x0 + 4.6, 3.3, 1.5, 2.2, BR, { n: 2, glass: 0.9 }], ['win', x0 + 6.9, 3.75, 0.8, 1.2, 1, { c: BR }]); }
  q.muro(f, 'e_stain', Y, [0, L, 0, H], items, { trim: '#f6e4b4', tt: 0.07 }); kit.base = f.M;
  for (let u = 0; u < 3; u++) { const x0 = u * L / 3; q.balc(x0 + 3.6, x0 + 5.6, 3.25, 1.1, { kind: 'solid', rail: '#f6e0a0', h: 0.9 }); kit.box('conc', '#b8786a', x0 + 3.3, x0 + 4.5, 0, 0.12, 0, 1.0); q.vt('num', x0 + 3.2, 1.6, 0.01, 0.16, 0.11); for (let k = 0; k < 5; k++) o.ball('leaf', ['#4f7a3a', '#c23a4c', '#e8d0e0'][k % 3], x0 + 3.75 + k * 0.38, 3.32, 1.0, 0.09); }
  // portico a nord-est: falda di coppi su pilastri di mattoni, e il suo ritorno sulla testata nord
  const PD = 2.8, YP = 2.75; for (const x of [L - 8.6, L - 4.4, L - 0.2]) { kit.box('e_brick', '#c47c60', x - 0.2, x + 0.2, 0, YP, PD - 0.4, PD); dot(...q.xy(f, x, PD - 0.2), 0.22, 3); } kit.box('matte', '#e6d6b0', L - 8.9, L + 2.6, YP, YP + 0.25, PD - 0.45, PD + 0.02); q.sotto(L - 8.9, L, YP - 0.01, 0, PD, '#e8dcc0');
  q.quad('roof', TL, [q.wp(f, L - 9.2, YP + 0.25, PD + 0.4), q.wp(f, L + 0.2, YP + 0.25, PD + 0.4), q.wp(f, L + 0.2, YP + 1.25, 0), q.wp(f, L - 9.2, YP + 1.25, 0)]); kit.base = f.M; kit.box('conc', '#c9a894', L - 8.8, L + 0.2, 0, 0.1, 0, PD + 0.2);
  { const g = fr(NE, NWc); kit.base = g.M; q.su(g); for (const x of [2.6, 0]) { kit.box('e_brick', '#c47c60', x - 0.2, x + 0.2, 0, YP, PD - 0.4, PD); dot(...q.xy(g, x, PD - 0.2), 0.22, 3); } kit.box('matte', '#e6d6b0', -0.2, 3.0, YP, YP + 0.25, PD - 0.45, PD + 0.02); q.quad('roof', TL, [q.wp(g, -0.3, YP + 0.25, PD + 0.4), q.wp(g, 3.2, YP + 0.25, PD + 0.4), q.wp(g, 3.2, YP + 1.25, 0), q.wp(g, -0.3, YP + 1.25, 0)]); kit.base = g.M; q.sotto(-0.2, 3.0, YP - 0.01, 0, PD, '#e8dcc0'); kit.box('conc', '#c9a894', -0.3, 3.2, 0, 0.1, 0, PD + 0.2);
    // arredi del portico: tavolino, sedie, panca
    const sedia = (x, z, a = 0) => { const b = kit.base; kit.base = g.M.clone().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)); for (const u of [-0.2, 0.2]) for (const v of [-0.2, 0.2]) q.rod('metal', '#2a2a2a', [u, 0, v], [u, 0.45, v], 0.012, 4); kit.box('metal', '#2a2a2a', -0.22, 0.22, 0.45, 0.48, -0.22, 0.22); kit.box('metal', '#2a2a2a', -0.22, 0.22, 0.48, 0.9, -0.24, -0.21); kit.base = b; };
    o.cyl('metal', '#2a2a2a', 1.3, 1.4, 0.35, 0.35, 0.7, 0.73, 14); q.rod('metal', '#2a2a2a', [1.3, 0, 1.4], [1.3, 0.7, 1.4], 0.02); sedia(0.7, 1.4, 1.57); sedia(1.9, 1.4, -1.57); sedia(1.3, 2.0, 3.14); }
  kit.base = f.M; for (const x of [L - 6.5, L - 2.4]) { kit.box('matte', '#3a2a22', x - 0.6, x + 0.6, 0.42, 0.46, 1.6, 2.0); kit.box('matte', '#3a2a22', x - 0.6, x + 0.6, 0.46, 0.85, 1.96, 2.0); }
  for (const x of [0.12, L / 3, 2 * L / 3, L - 0.12]) q.rod('metal', '#6a5038', [x, 0, 0.12], [x, H, 0.12], 0.05, 8);
}

// ---------------------------------------------------------------- 8–9. casa rossa bassa col timpano su strada e i garage bianchi, casa bianca dietro
function rossa(o, q, b) {
  const { kit, I } = o, NE = [373.6, 28.3], NW = [363.7, 26.6], SW = [364.7, 20.3], SE = [374.7, 21.9], RD = '#c4553e', DK = '#3c3a3a', f = fr(NE, NW), L = f.len, D = fr(SE, NE).len, H = 3.0, R = 5.1, XM = L / 2;
  q.parete(f, 'e_stain', RD, [[0, 0], [L, 0], [L, H], [XM, R], [0, H]], [2.6, 4.9, 7.2].map((x) => q.hole(x, 1.2, 0.85, 0.85)));
  kit.base = f.M; for (const x of [2.6, 4.9, 7.2]) { q.win(x, 1.2, 0.85, 0.85, 2, { c: '#3a3030' }); q.sbarre(x, 1.2, 0.85, 0.85, '#2a2626', -0.05, 6); kit.box('conc', '#d8cfc0', x - 0.5, x + 0.5, 1.13, 1.2, -0.05, 0.08); }
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', RD); q.tri('e_stain', RD, [q.wp(f, 0, H, -D), q.wp(f, L, H, -D), q.wp(f, XM, R, -D)], new THREE.Vector3(...q.wp(f, 0, 0, -1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0))), H); kit.base = f.M;
  q.capanna(f, 0, L, XM, H, R, 0.9, -D - 0.6, { c: '#8a5c4a', ov: 0.9, soff: '#d8d2c8' }); kit.base = f.M; for (const s of [-1, 1]) q.rod('matte', DK, [XM + s * (XM + 0.95), H - 0.42, 0.95], [XM, R + 0.14, 0.95], 0.17, 4); kit.box('conc', '#a8a196', -0.05, L + 0.05, 0, 0.3, -0.02, 0.05);
  const w = fr(NW, SW); q.muro(w, 'e_stain', RD, [0, w.len, 0, H], [['buio', 1.7, 0, 2.4, 2.25, '#e8e8e4', -0.1], ['buio', 4.4, 0, 2.4, 2.25, '#e8e8e4', -0.1]]); kit.base = w.M; for (const x of [1.7, 4.4]) { for (let k = 1; k < 5; k++) kit.box('dark', '#b8b8b4', x - 1.2, x + 1.2, k * 0.45 - 0.01, k * 0.45 + 0.01, -0.09, -0.08); kit.box('matte', '#efefec', x - 1.3, x + 1.3, 2.25, 2.35, -0.05, 0.04); } kit.box('matte', '#f0efea', 2.95, 3.15, 0, 2.3, -0.04, 0.03);
  q.muro(fr(SE, NE), 'e_stain', RD, [0, D, 0, H], [['win', 3.2, 1.2, 0.85, 0.85, 2, { c: '#3a3030' }]]); I();
  // casa bianca a due piani dietro (sagoma a L)
  const B2 = q.B.get(VID.ALTA); if (B2) { const P = B2.poly, WH = '#f1eee6'; q.pareti(P, 6.0, 'e_stain', WH, { items: (n) => n > 5 ? [['roll', n * 0.28, 3.7, 1.1, 1.35, '#6a4a36'], ['roll', n * 0.72, 3.7, 1.1, 1.35, '#6a4a36'], ['roll', n * 0.5, 0.95, 1.0, 1.35, '#6a4a36']] : [] }); q.tegole(P, 6.0, { c: '#8a5a48', pitch: 0.3, eave: 0.8 }); const n = fr([374.4, 21.9], [365.3, 20.3]); kit.base = n.M; q.camino(3.5, -3, 6.6, 7.9, { c: WH }); q.camino(8.0, -3, 6.4, 7.7, { c: WH }); }
}

// ---------------------------------------------------------------- 10. palazzina arancio oltre l'incrocio: balcone centrale in ferro, posti auto davanti
function arancio(o, q) {
  const { kit } = o, NW = [397.9, 29.1], NE = [410.1, 31.5], SE = [414.8, 7.1], SW = [402.6, 4.7], f = fr(NE, NW), L = f.len, H = 6.6, OR = '#e8836a', BR = '#4a3a30';
  q.corpo(f, 0, L, 0, -fr(SE, NE).len, H, 'e_stain', OR);
  q.muro(f, 'e_stain', OR, [0, L, 0, H], [['roll', 1.9, 3.9, 1.0, 1.4, '#7a4a36'], ['porta', 4.6, 3.35, 0.95, 2.25, BR, { n: 1, glass: 0.9, g: '#4a5660' }], ['porta', 7.8, 3.35, 0.95, 2.25, BR, { n: 1, glass: 0.9, g: '#4a5660' }], ['roll', 10.5, 3.9, 1.0, 1.4, '#7a4a36'], ['roll', 1.9, 1.0, 1.0, 1.4, '#7a4a36'], ['porta', 4.6, 0.12, 1.0, 2.3, '#5c3a2a'], ['porta', 7.8, 0.12, 0.95, 2.3, BR, { n: 1, glass: 0.9, g: '#4a5660' }], ['roll', 10.5, 1.0, 1.0, 1.4, '#7a4a36']], { trim: '#f2c8b0', tt: 0.09 });
  kit.base = f.M; q.balc(3.8, 8.6, 3.3, 1.2, { rail: '#262422', step: 0.11 }); q.volute(3.85, 8.55, 3.3, 1.18, '#262422', { u: 0.55, h: 0.9 }); kit.box('conc', '#e2a088', -0.02, L + 0.02, 0, 0.35, -0.02, 0.05); q.ac(10.5, 2.75, 0.02);
  q.tetto([NW, NE, SE, SW], H, { c: '#8a5a48', eave: 1.0, pitch: 0.26, soff: '#efe6da' }); kit.base = f.M; q.camino(2.5, -9, H + 0.5, H + 1.8, { c: OR });
  for (const [a, bb] of [[SE, NE], [NW, SW]]) { const g = fr(a, bb); q.muro(g, 'e_stain', OR, [0, g.len, 0, H], [5, 12, 19].flatMap((x) => [['roll', x, 3.9, 1.0, 1.35, '#7a4a36'], ['roll', x, 1.0, 1.0, 1.35, '#7a4a36']]), { trim: '#f2c8b0', tt: 0.08 }); }
}
