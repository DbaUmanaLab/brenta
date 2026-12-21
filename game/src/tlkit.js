// Via Tito Livio: attrezzi comuni dei moduli titolivioB.js e titolivioC.js (gli stessi che titolivioA.js definisce al suo
// interno): facciate di un poligono, tratti lungo una strada, rivestimenti a texture coi vani scoperti, muri vecchi, alberi,
// vasi, pali, lampioni, auto ferme, collisori.
import * as THREE from 'three';
import { boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { I, geo, framesOf, fromEnd } from './casekit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { W_, recollide } from './dantesud.js';
import { oldWallTex } from './barinamargine.js';
import { onR, segM } from './titolivioA.js';

const IRON = '#2c2a28';

// ctx: { kit, scene, world, col, texPlane, canvasTex }; ids/hgt: chiavi → id OSM e altezze; presets: muri vecchi per chiave
export function tlKit({ kit, scene, world, col, texPlane, canvasTex }, { ids, hgt, presets, seed = 1 }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(seed);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  let owSeed = seed * 13 + 5;
  const ow = (key, Lf, H, hs) => oldWallTex(canvasTex, Lf, H, hs.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]), presets[key], owSeed++);
  const T = (x, y, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = Bm.get(ids[k]); recollide(col, bd, polys.map(W_), hgt[k]); if (bd) bd.h = hgt[k]; };
  const segCol = (A, B, hw, h) => { const { a, L } = segM(A, B); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, hw, a), h); };
  // lato i del poligono P: kit.base sulla facciata (z fuori), t(u) in metri da P[i]
  const face = (P, i, fn) => { const e = framesOf(P)[i]; kit.base = e.M; fn(fromEnd(e, P[i]), e.L, e); I(kit); };
  // tratto dritto tra due punti dati: x lungo A→B, z a destra
  const seg = (A, B, fn) => { const s = segM(A, B); kit.base = s.M; fn({ ...s, A, B }); I(kit); };
  // tratti lungo una strada da s0 a s1 alla distanza l (l > 0 a sinistra), sempre con la strada a destra (z verso la strada)
  const runR = (R, s0, s1, l, fn) => { const ks = [s0, ...R.S.filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1];
    for (let i = 0; i < ks.length - 1; i++) { let A = onR(R, ks[i] + 0.001, l), B = onR(R, ks[i + 1] - 0.001, l); if (l < 0) [A, B] = [B, A]; seg(A, B, (q) => fn({ ...q, i })); } };
  // collisore di un tratto lungo la strada, spezzato sui nodi come runR
  const colR = (R, s0, s1, l, hw, h) => { const ks = [s0, ...R.S.filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1];
    for (let i = 0; i < ks.length - 1; i++) segCol(onR(R, ks[i] + 0.001, l), onR(R, ks[i + 1] - 0.001, l), hw, h); };
  // punti della linea a distanza l fra s0 e s1 (nodi compresi), per i poligoni dei cortili
  const lineR = (R, s0, s1, l) => [s0, ...R.S.filter((s) => s > s0 + 0.05 && s < s1 - 0.05), s1].map((s) => onR(R, s, l));
  // rivestimento a texture sulla griglia della facciata coi vani lasciati scoperti
  const cladG = (M, x0, x1, y0, y1, map, holes, z = 0.012, tw = 4, th = 3) => {
    const H = holes.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]).filter((h) => h[1] > x0 && h[0] < x1 && h[3] > y0 && h[2] < y1);
    const xs = [...new Set([x0, x1, ...H.flatMap((h) => [h[0], h[1]]).map((v) => Math.min(x1, Math.max(x0, v)))])].sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...H.flatMap((h) => [h[2], h[3]]).map((v) => Math.min(y1, Math.max(y0, v)))])].sort((a, b) => a - b);
    const cell = (xa, xb, ya, yb) => { const w = xb - xa, h = yb - ya; if (w < 0.01 || h < 0.01) return;
      const u0 = (xa - x0) / tw, u1 = (xb - x0) / tw, v0 = ya / th, v1 = yb / th;
      const m = tp(M, xa + w / 2, ya + h / 2, z, w, h, map); const uv = m?.geometry?.attributes?.uv; if (uv) { uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true; } };
    for (let j = 0; j < ys.length - 1; j++) { const ya = ys[j], yb = ys[j + 1], ym = (ya + yb) / 2; if (yb - ya < 0.01) continue; let run = null;
      const flush = (xe) => { if (run !== null && xe - run > 0.01) cell(run, xe, ya, yb); run = null; };
      for (let i = 0; i < xs.length - 1; i++) { const xm = (xs[i] + xs[i + 1]) / 2, inH = H.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3]); if (inH) flush(xs[i]); else if (run === null) run = xs[i]; }
      flush(x1); }
  };
  // muro vecchio: una texture per facciata (colature dalla gronda e dai davanzali, umidità alla base)
  const oldWall = (Lf, H, hs, key, y0 = 0, y1 = H) => cladG(kit.base, 0, Lf, y0, y1, ow(key, Lf, H, hs), hs, 0.012, Lf, H);
  // finestrella con l'inferriata e il vano buio
  const grateWin = (Op, x, y, w, h, o2 = {}) => { Op.hole(x, y, w, h);
    kit.box('dark', '#141210', x - w / 2, x + w / 2, y, y + h, 0.001, 0.005); for (const [a, b] of [[y, y + 0.05], [y + h - 0.05, y + h]]) kit.box('matte', o2.frame ?? '#7a7266', x - w / 2, x + w / 2, a, b, 0, 0.05);
    for (const sx of [-1, 1]) kit.box('matte', o2.frame ?? '#7a7266', x + sx * w / 2 - 0.03, x + sx * w / 2 + 0.03, y, y + h, 0, 0.05);
    kit.box('glass', '#2e3840', x - w / 2 + 0.06, x + w / 2 - 0.06, y + 0.06, y + h - 0.06, 0.005, 0.01);
    for (let xx = x - w / 2 + 0.1; xx < x + w / 2 - 0.05; xx += 0.11) kit.box('metal', o2.bar ?? IRON, xx - 0.011, xx + 0.011, y, y + h, 0.05, 0.072);
    for (const yy of [y + 0.12, y + h - 0.12]) kit.box('metal', o2.bar ?? IRON, x - w / 2, x + w / 2, yy - 0.011, yy + 0.011, 0.045, 0.065);
    if (o2.sill !== false) kit.box('matte', '#a8a296', x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.06, y, -0.02, 0.06); };
  const roll = (Op, x, y, w, h, c, cl, o2 = {}) => Op.rw(x, y, w, h, c, cl, { frame: o2.frame ?? '#f0eee8', sill: o2.sill ?? '#d8d4ca', ...o2 });
  // palo di cemento con la traversa e gli isolatori
  const conPole = (x, y, h = 9.0) => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.1, 0.16, h, 8); g.translate(0, h / 2, 0); kit.add('matte', g, '#b8b6ae');
    kit.box('metal', '#5a5c5e', -0.6, 0.6, h - 0.45, h - 0.38, -0.04, 0.04); for (const sx of [-0.5, 0, 0.5]) { const c = new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8); geo(kit, 'matte', c, '#e8e6e0', sx, h - 0.3, 0); }
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.16, 0.16, 0), 3); };
  // lampione sottile a sbraccio (armA: direzione dello sbraccio, 0 = verso -z locale... come in titolivioA)
  const slimLamp = (x, y, armA = 0) => { kit.base = T(x, y, armA); const g = new THREE.CylinderGeometry(0.05, 0.08, 7.4, 8); g.translate(0, 3.7, 0); kit.add('metal', g, '#9aa0a4');
    kit.box('metal', '#9aa0a4', -0.03, 0.03, 7.25, 7.32, 0, 1.3); kit.box('metal', '#8a8e92', -0.16, 0.16, 7.16, 7.3, 0.9, 1.5); kit.box('glass', '#f4f0dc', -0.13, 0.13, 7.12, 7.16, 0.95, 1.45);
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.09, 0.09, 0), 7); };
  const pot = (x, y, r0 = 0.22, h = 0.35, c = '#b0603c', kind = 'box') => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(r0, r0 * 0.78, h, 10); g.translate(0, h / 2, 0); kit.add('matte', g, c);
    if (kind === 'agave') for (let k = 0; k < 9; k++) { const a = k * 0.7, b = new THREE.BoxGeometry(0.06, 0.7, 0.02); b.translate(0, 0.35, 0); b.rotateZ(0.55); b.rotateY(a); geo(kit, 'leaf', b, '#7a9a8a', 0, h - 0.05, 0); }
    else if (kind === 'flowers') { hedgeBox(kit, -r0 * 1.1, r0 * 1.1, h - 0.05, h + r0 * 1.3, -r0 * 1.1, r0 * 1.1, 'box', { ends: [true, true] }); for (let k = 0; k < 5; k++) { const a = k * 1.26; kit.box('leaf', k % 2 ? '#d8303a' : '#e8608a', Math.cos(a) * r0 * 0.7 - 0.05, Math.cos(a) * r0 * 0.7 + 0.05, h + r0, h + r0 + 0.12, Math.sin(a) * r0 * 0.7 - 0.05, Math.sin(a) * r0 * 0.7 + 0.05); } }
    else hedgeBox(kit, -r0 * 1.1, r0 * 1.1, h - 0.05, h + r0 * 1.6, -r0 * 1.1, r0 * 1.1, kind, { ends: [true, true] });
    I(kit); };
  return { o, rnd, tp, ow, T, tree, bush, car, done, segCol, face, seg, runR, colR, lineR, cladG, oldWall, grateWin, roll, conPole, slimLamp, pot, Bm };
}
