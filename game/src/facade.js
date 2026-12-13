// Strumenti per facciate dettagliate (estratti da dante.js): terna di facciata, pelle bucata dalle aperture,
// serramenti, scuri, cornici, impianti. Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
// Terna di facciata: x lungo il muro, z verso l'esterno (muro in z = 0), y in alto.
import * as THREE from 'three';

export function frame(O, U) {
  const N = [U[1], -U[0]], TH = Math.atan2(U[1], U[0]);
  const D = (x, z) => [O[0] + x * U[0] + z * N[0], O[1] + x * U[1] + z * N[1]];
  const M = (x = 0, z = 0, rot = 0) => new THREE.Matrix4().makeRotationY(TH).setPosition(O[0], 0, -O[1])
    .multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(rot));
  const W = (pts) => pts.map(([x, z]) => { const d = D(x, z); return [d[0], -d[1]]; });
  const toF = (x, y) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * N[0] + (y - O[1]) * N[1]];
  return { D, M, W, toF };
}
export const unit = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; };

export function facadeKit({ kit, scene, col, texPlane }) {
  const I0 = () => { kit.base = new THREE.Matrix4(); };
  const VERT = new THREE.Matrix4().makeRotationX(-Math.PI / 2); // prisma della pianta (dati) estruso in altezza

  // volumi: pianta (in una terna) estrusa in altezza; le facciate hanno una pelle di 0.3 m coi fori (le aperture restano incassate)
  const bodyF = (F, pts, y0, y1, color) => { kit.base = VERT; kit.prism('plaster', color, pts.map(([x, z]) => F.D(x, z)), y0, y1); I0(); };
  let HOLES = [];
  const clearHoles = () => { HOLES = []; };
  const holes = () => HOLES;
  const hole = (a, b, y0, y1) => HOLES.push([a, b, y0, y1]);
  // fascia di muro x0..x1, y0..y1 (spessore z0..z1) bucata dalle aperture: i fori interni sono buchi della forma,
  // quelli che la attraversano la spezzano in tratti
  const band = (M, x0, x1, y0, y1, color, z0 = -0.3, z1 = 0, mat = 'plaster') => {
    const inside = [], cuts = [];
    for (const h of HOLES) {
      if (h[1] <= x0 || h[0] >= x1 || h[3] <= y0 || h[2] >= y1) continue;
      if (h[2] > y0 + 0.02 && h[3] < y1 - 0.02 && h[0] > x0 + 0.02 && h[1] < x1 - 0.02) inside.push(h); else cuts.push([Math.max(x0, h[0]), Math.min(x1, h[1])]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const segs = []; let s0 = x0;
    for (const [a, b] of cuts) { if (a > s0 + 0.01) segs.push([s0, a]); s0 = Math.max(s0, b); }
    if (x1 > s0 + 0.01) segs.push([s0, x1]);
    for (const [a, b] of segs) {
      const sh = new THREE.Shape([new THREE.Vector2(a, y0), new THREE.Vector2(b, y0), new THREE.Vector2(b, y1), new THREE.Vector2(a, y1)]);
      for (const h of inside) if (h[0] > a + 0.01 && h[1] < b - 0.01) sh.holes.push(new THREE.Path([new THREE.Vector2(h[0], h[2]), new THREE.Vector2(h[0], h[3]), new THREE.Vector2(h[1], h[3]), new THREE.Vector2(h[1], h[2])]));
      const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
      kit.base = M; kit.add(mat, g, color);
    }
  };
  // collisione: tolgo il poligono della pianta e metto i miei (portici e passaggi percorribili)
  const recollide = (bd, polys, h) => {
    const c = bd.collider; if (!c) return;
    for (const cell of col.cells.values()) { cell.edges = cell.edges.filter((e) => e.poly !== c); cell.polys.delete(c); }
    c.pts = []; c.minX = c.minZ = Infinity; c.maxX = c.maxZ = -Infinity;
    for (const p of polys) col.addPolygon(p, h, bd);
  };
  // lastre a terra nella terna M (rettangolo x0..x1, z0..z1 a quota y)
  const pave = (F, x0, x1, z0, z1, y = 0.05, color = '#8f877c', mat = 'pavers') => {
    const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => F.D(x, z));
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I0(); kit.add(mat, g, color);
  };
  const floorTex = (M, x0, x1, z0, z1, y, map, tile) => { // pavimento con texture ripetuta (scacchi del portico)
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tile, uv.getY(i) * (z1 - z0) / tile);
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.05 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M); m.receiveShadow = true; scene.add(m);
  };
  const lineCol = (A, Bp, t, h) => { const L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, nx = ((Bp[1] - A[1]) / L) * t, ny = (-(Bp[0] - A[0]) / L) * t;
    col.addPolygon([[A[0] + nx, -(A[1] + ny)], [Bp[0] + nx, -(Bp[1] + ny)], [Bp[0] - nx, -(Bp[1] - ny)], [A[0] - nx, -(A[1] - ny)]], h); };

  // ---------------------------------------- serramenti (terna della facciata: x lungo il muro, z fuori, muro in z = 0)
  const surround = (a, b, y0, y1, c = '#ece8de', t = 0.12, d = 0.05) => { // cornice di pietra/intonaco attorno a un'apertura
    kit.box('matte', c, a - t, a, y0, y1 + t, 0, d); kit.box('matte', c, b, b + t, y0, y1 + t, 0, d); kit.box('matte', c, a - t, b + t, y1, y1 + t, 0, d);
  };
  const sill = (a, b, y, c = '#e4e0d6') => kit.box('matte', c, a - 0.08, b + 0.08, y - 0.06, y, 0, 0.12);
  // finestra con gli scuri chiusi (persiane di legno), eventualmente socchiusi
  const scuri = (xc, y0, y1, w, c, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2; hole(a, b, y0, y1);
    kit.box('glass', '#3f4950', a, b, y0, y1, -0.08, -0.06);
    kit.box('slats', c, a + 0.02, xc - 0.01, y0 + 0.02, y1 - 0.02, 0.0, 0.05); kit.box('slats', c, xc + 0.01, b - 0.02, y0 + 0.02, y1 - 0.02, 0.0, 0.05);
    for (const y of [y0 + 0.25, y1 - 0.25]) for (const x of [a + 0.06, b - 0.2]) kit.box('metal', '#2a2a2a', x, x + 0.14, y - 0.015, y + 0.015, 0.05, 0.065); // cardini
    if (o.frame !== false) surround(a, b, y0, y1, o.frame ?? '#e6e1d4', 0.1);
    sill(a, b, y0, o.sillc);
  };
  // finestra a vetri con telaio (n ante), avvolgibile (roll = quota abbassata, 0..1), tenda interna
  const win = (xc, y0, y1, w, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2, fc = o.frame ?? '#f0eee8', t = 0.06; hole(a, b, y0, y1);
    kit.box('glass', o.glass ?? '#4e5a62', a, b, y0, y1, -0.1, -0.08);
    if (o.curtain) kit.box('matte', o.curtain, a + 0.05, b - 0.05, y0 + 0.05, y1 - 0.05, -0.12, -0.11);
    for (const x of [a, b]) kit.box('matte', fc, x - t / 2, x + t / 2, y0, y1, -0.1, -0.04);
    kit.box('matte', fc, a, b, y1 - t, y1, -0.1, -0.04); kit.box('matte', fc, a, b, y0, y0 + t, -0.1, -0.04);
    for (let k = 1; k < (o.n ?? 2); k++) { const x = a + (w * k) / (o.n ?? 2); kit.box('matte', fc, x - 0.03, x + 0.03, y0, y1, -0.1, -0.05); }
    if (o.roll) kit.box('slats', o.rollc ?? '#7a2a2e', a + 0.01, b - 0.01, y1 - (y1 - y0) * o.roll, y1 - 0.01, -0.05, -0.03);
    if (o.surround) surround(a, b, y0, y1, o.surround, 0.1);
    if (o.sill !== false && y0 > 0.4) sill(a, b, y0, o.sillc);
  };
  const roller = (a, b, y1, c, o = {}) => { // serranda/basculante del garage, avvolgibile a doghe
    hole(a, b, 0, y1);
    kit.box('slats', c, a, b, 0.02, y1, -0.1, -0.07);
    if (o.split) kit.box('matte', o.splitc ?? '#5a1c20', (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 0.02, y1, -0.07, -0.05);
    kit.box('matte', o.frame ?? '#d6d0c4', a - 0.1, a, 0, y1 + 0.1, 0, 0.04); kit.box('matte', o.frame ?? '#d6d0c4', b, b + 0.1, 0, y1 + 0.1, 0, 0.04); kit.box('matte', o.frame ?? '#d6d0c4', a - 0.1, b + 0.1, y1, y1 + 0.1, 0, 0.04);
    kit.box('metal', '#3a3a3a', (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, 0.35, 0.39, -0.07, -0.04); // maniglia
  };
  const pipe = (x, y1, c = '#7c5a3e', z = 0.1) => { const g = new THREE.CylinderGeometry(0.045, 0.045, y1, 8); g.translate(x, y1 / 2, z); kit.add('metal', g, c); };
  const cable = (x0, x1, y) => kit.box('dark', '#1f1f1f', x0, x1, y - 0.012, y + 0.012, 0.03, 0.055);
  const mailbox = (x, y) => { kit.box('metal', '#9a9a96', x - 0.18, x + 0.18, y, y + 0.32, 0, 0.12); kit.box('dark', '#2a2a2a', x - 0.12, x + 0.12, y + 0.24, y + 0.26, 0.12, 0.125); };
  const meter = (x, y0, w, h, c = '#a8a49a') => { kit.box('matte', c, x - w / 2, x + w / 2, y0, y0 + h, 0, 0.04); kit.box('dark', '#3c3c3a', x - 0.02, x + 0.02, y0 + h * 0.5, y0 + h * 0.6, 0.04, 0.05); };
  const lampW = (x, y) => { kit.box('metal', '#2c2c2c', x - 0.07, x + 0.07, y, y + 0.22, 0, 0.12); const g = new THREE.SphereGeometry(0.09, 10, 8); g.translate(x, y + 0.06, 0.16); kit.add('matte', g, '#f2efe2'); };
  const railing = (x0, x1, y0, h, z, c = '#2b2a28', o = {}) => { // ringhiera lungo x a quota y0, profondità z
    kit.box('metal', c, x0, x1, y0 + h - 0.05, y0 + h, z - 0.03, z + 0.03); kit.box('metal', c, x0, x1, y0 + 0.08, y0 + 0.11, z - 0.02, z + 0.02);
    for (let x = x0 + 0.06; x < x1 - 0.03; x += o.step ?? 0.11) kit.box('metal', c, x - 0.011, x + 0.011, y0, y0 + h, z - 0.011, z + 0.011);
    if (o.rings) for (let x = x0 + 0.45; x < x1 - 0.3; x += 0.9) { const g = new THREE.TorusGeometry(0.15, 0.016, 5, 16); g.translate(x, y0 + h * 0.55, z); kit.add('metal', g, c); const s = new THREE.TorusGeometry(0.07, 0.014, 5, 12); s.translate(x, y0 + h * 0.55, z); kit.add('metal', s, c); }
  };
  const railingZ = (x, z0, z1, y0, h, c = '#2b2a28', o = {}) => { // ringhiera lungo z
    kit.box('metal', c, x - 0.03, x + 0.03, y0 + h - 0.05, y0 + h, z0, z1); kit.box('metal', c, x - 0.02, x + 0.02, y0 + 0.08, y0 + 0.11, z0, z1);
    for (let z = z0 + 0.06; z < z1 - 0.03; z += o.step ?? 0.11) kit.box('metal', c, x - 0.011, x + 0.011, y0, y0 + h, z - 0.011, z + 0.011);
    if (o.rings) for (let z = z0 + 0.45; z < z1 - 0.3; z += 0.9) { const g = new THREE.TorusGeometry(0.15, 0.016, 5, 16); g.rotateY(Math.PI / 2); g.translate(x, y0 + h * 0.55, z); kit.add('metal', g, c); }
  };
  const ac = (x, y, z = 0) => { kit.box('matte', '#e3e3de', x - 0.4, x + 0.4, y, y + 0.55, z, z + 0.28); const g = new THREE.CylinderGeometry(0.19, 0.19, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(x + 0.08, y + 0.28, z + 0.29); kit.add('dark', g, '#55585a'); };
  const tp = (F, x, y, z, w, h, map, o) => texPlane(scene, { M: F }, x, y, z, w, h, map, o || {});
  return { I0, VERT, bodyF, hole, clearHoles, holes, band, recollide, pave, floorTex, lineCol, surround, sill, scuri, win, roller, pipe, cable, mailbox, meter, lampW, railing, railingZ, ac, tp };
}
