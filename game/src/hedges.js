// Siepi realistiche, con la tecnica standard dei videogiochi:
//  - un NUCLEO interno opaco e scuro (blocca la luce, dà corpo, resta visibile da lontano);
//  - migliaia di "LEAF CARD" (ciuffi di piani incrociati con una texture di rametti a sfondo trasparente)
//    distribuiti sulla superficie del nucleo e disegnati con InstancedMesh, una draw call per cella di mappa.
// Accorgimenti: alphaTest invece della trasparenza (niente problemi di ordinamento), normali "gonfiate"
// verso l'esterno della siepe (la luce la avvolge come un volume morbido), colore per istanza più scuro
// alla base (occlusione ambientale simulata), punte rosse della fotinia, vento nel vertex shader,
// ciuffi che si rimpiccioliscono e celle nascoste con la distanza.
// Le texture sono disegnate via codice (nessun asset esterno). Rendering: thin instances di Babylon,
// una mesh per cella; il vento e l'atlante sono iniettati nel materiale PBR con un plugin (Hook).
import * as THREE from 'three';
import { Mesh, DynamicTexture, Texture } from '@babylonjs/core';
import { E, pbr, Hook, geometryFrom } from './engine.js';

const CELL = 64;          // lato (m) delle celle in cui si raggruppano le istanze (frustum culling per cella)
const FAR = 95;           // oltre questa distanza restano solo i nuclei

// tipi di siepe: tinta delle foglie, nucleo, densità (ciuffi per m²), lato del ciuffo (m), cella dell'atlante
const KINDS = {
  laurel: { tint: '#4b7a37', core: '#26401d', dens: 6.5, size: 0.62, cell: 0 },              // lauro / alloro
  box: { tint: '#527f3a', core: '#28421e', dens: 9, size: 0.42, cell: 2 },                   // ligustro, bosso
  leyland: { tint: '#3d6235', core: '#1f3519', dens: 6.5, size: 0.66, cell: 1 },             // cipresso di Leyland
  photinia: { tint: '#4e7336', core: '#28401d', dens: 7, size: 0.52, cell: 0, tip: '#b3382c' }, // fotinia con le punte rosse
  wild: { tint: '#5a873a', core: '#283f1d', dens: 6, size: 0.66, cell: 3, mix: ['#6f9442', '#3e6a2e', '#7a8a3e', '#8aa04a', '#4b7a37', '#5a7038'] }, // siepe incolta mista
  ivy: { tint: '#3f6a2e', core: '#22391b', dens: 8, size: 0.48, cell: 3 },                   // edera su rete
  vine: { tint: '#6a8f3e', core: '#2c4520', dens: 5.5, size: 0.5, cell: 3, mix: ['#6f9a44', '#5f8a3a', '#7d9c48', '#567f34', '#8aa64e', '#64883c'] }, // filari di vite
  wisteria: { tint: '#9aa846', core: '#4a5426', dens: 6, size: 0.46, cell: 3, mix: ['#a6b04c', '#94a444', '#b2ba5a', '#8c9e40', '#bcbc68', '#7f9238', '#b9a8d8'] }, // glicine (foglie giallo-verdi)
  barberry: { tint: '#9a3036', core: '#4a1a1e', dens: 9, size: 0.4, cell: 2 },               // crespino rosso (aiuole basse)
};

// ---------------------------------------------------------------- atlante delle texture (2×2 celle da 256 px)
function leafAtlas() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2;
  const g = c.getContext('2d');
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // foglie in grigio-verde chiaro: la tinta vera arriva dal colore per istanza
  const leafCol = () => { const l = 62 + rnd() * 30, h = 80 + rnd() * 30; return `hsl(${h},${18 + rnd() * 14}%,${l}%)`; };
  const leaf = (x, y, ang, len, wid, col, vein = true) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(wid, -len * 0.45, 0, -len); g.quadraticCurveTo(-wid, -len * 0.45, 0, 0); g.fill();
    if (vein) { g.strokeStyle = 'rgba(40,60,30,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -len * 0.9); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(wid * 0.2, -len * 0.55, wid * 0.25, len * 0.25, 0, 0, 7); g.fill();
    g.restore();
  };
  const cellAt = (k) => [(k % 2) * S, (1 - Math.floor(k / 2)) * S]; // flipY: la riga 0 dell'atlante è in basso
  // 0: lauro (foglie grandi, ellittiche, lucide) su rametti
  { const [ox, oy] = cellAt(0);
    for (let b = 0; b < 5; b++) {
      const bx = ox + 40 + rnd() * 176, by = oy + S - 10, ang = (rnd() - 0.5) * 0.9;
      g.strokeStyle = '#6a6250'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.sin(ang) * 170, by - Math.cos(ang) * 170); g.stroke();
      for (let i = 0; i < 9; i++) { const t = 0.15 + i * 0.1, px = bx + Math.sin(ang) * 170 * t, py = by - Math.cos(ang) * 170 * t; leaf(px, py, ang + (i % 2 ? 0.9 : -0.9) + (rnd() - 0.5) * 0.4, 52 + rnd() * 22, 16 + rnd() * 5, leafCol()); }
      leaf(bx + Math.sin(ang) * 170, by - Math.cos(ang) * 170, ang, 56, 15, leafCol());
    } }
  // 1: Leyland (ventagli piumosi di squame)
  { const [ox, oy] = cellAt(1);
    for (let b = 0; b < 7; b++) {
      const bx = ox + 30 + rnd() * 196, by = oy + S - 8, ang = (rnd() - 0.5) * 1.0, L = 150 + rnd() * 70;
      for (let i = 0; i < 40; i++) {
        const t = i / 40, px = bx + Math.sin(ang) * L * t, py = by - Math.cos(ang) * L * t, sideL = (1 - t) * 38 + 8;
        for (const sd of [-1, 1]) {
          const a2 = ang + sd * 1.0;
          g.strokeStyle = leafCol(); g.lineWidth = 5 - t * 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a2) * sideL, py - Math.cos(a2) * sideL); g.stroke();
        }
      }
    } }
  // 2: foglie piccole e fitte (ligustro, bosso)
  { const [ox, oy] = cellAt(2);
    for (let i = 0; i < 260; i++) { const r = Math.sqrt(rnd()) * 118, a = rnd() * 6.283; leaf(ox + 128 + Math.cos(a) * r, oy + 128 + Math.sin(a) * r, rnd() * 6.283, 18 + rnd() * 10, 7 + rnd() * 3, leafCol(), false); } }
  // 3: foglie miste a cuore e lobate (edera, rampicanti, siepe incolta)
  { const [ox, oy] = cellAt(3);
    for (let i = 0; i < 70; i++) {
      const r = Math.sqrt(rnd()) * 110, a = rnd() * 6.283, x = ox + 128 + Math.cos(a) * r, y = oy + 128 + Math.sin(a) * r, s = 14 + rnd() * 14;
      g.save(); g.translate(x, y); g.rotate(rnd() * 6.283); g.fillStyle = leafCol();
      g.beginPath(); g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.3, 0, -s * 0.5, -s * 1.1, 0, -s * 0.45); g.bezierCurveTo(s * 0.5, -s * 1.1, s * 1.3, 0, 0, s * 0.9); g.fill();
      g.strokeStyle = 'rgba(40,60,30,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, s * 0.8); g.lineTo(0, -s * 0.4); g.stroke();
      g.restore();
    } }
  const tex = new DynamicTexture('hedgeAtlas', c, E.scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  tex.update(true, false);
  tex.anisotropicFilteringLevel = 4;
  tex.hasAlpha = true;
  return tex;
}

// ---------------------------------------------------------------- geometria del ciuffo
// tre piani: uno quasi parallelo alla superficie e due inclinati verso l'esterno (silhouette frastagliata).
// Tutte le normali puntano verso l'esterno (+z locale, un po' in su): illuminazione "gonfiata".
function cardGeometry() {
  const pos = [], uv = [], idx = [];
  const quad = (P) => { const b = pos.length / 3; for (const p of P) pos.push(...p); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  quad([[-0.5, -0.5, 0.02], [0.5, -0.5, 0.02], [0.5, 0.5, 0.06], [-0.5, 0.5, 0.06]]);
  for (const s of [-1, 1]) {
    const a = s * 0.9, ca = Math.cos(a), sa = Math.sin(a); // ruotato attorno a z, poi inclinato fuori dalla superficie
    const P = [[-0.45, -0.1], [0.45, -0.1], [0.45, 0.7], [-0.45, 0.7]].map(([x, y]) => { const t = (y + 0.1) / 0.8; return [x * ca - y * sa * 0.6, x * sa + y * ca * 0.6, 0.02 + t * 0.42]; });
    quad(P);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const n = new THREE.Vector3(0, 0.3, 1).normalize(), nr = [];
  for (let i = 0; i < pos.length / 3; i++) nr.push(n.x, n.y, n.z);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- raccolta delle istanze
const CHUNKS = new Map(); // "cx,cz" -> { m: number[], c: number[], k: number[] }
let rnd = (() => { let s = 99991; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _n = new THREE.Vector3(), _r = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _c = new THREE.Color(), _t = new THREE.Color();
const _nm = new THREE.Matrix3(), _ctr = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

function push(px, py, pz, basis, sc, col, cell) {
  const key = Math.floor(px / CELL) + ',' + Math.floor(pz / CELL);
  let ch = CHUNKS.get(key);
  if (!ch) { ch = { m: [], c: [], k: [] }; CHUNKS.set(key, ch); }
  const [X, Y, Z] = basis;
  ch.m.push(X.x * sc, X.y * sc, X.z * sc, 0, Y.x * sc, Y.y * sc, Y.z * sc, 0, Z.x * sc, Z.y * sc, Z.z * sc, 0, px, py, pz, 1);
  ch.c.push(col.r, col.g, col.b);
  ch.k.push(cell);
}

/**
 * Siepe a parallelepipedo nella terna corrente del kit (x lungo la siepe, y in su, z di traverso).
 * Disegna il nucleo scuro (materiale 'leaf' del kit) e registra i ciuffi di foglie sulla superficie.
 * o.ends = [bool, bool]: metti foglie anche sulle testate (x0, x1); o.dens: moltiplicatore di densità.
 */
const HEDGE_KNEE = 1.2, HEDGE_TOP = 0.55;
export function hedgeBox(kit, x0, x1, y0, y1, z0, z1, kind = 'laurel', o = {}) {
  const K = KINDS[kind] || KINDS.laurel;
  if (z0 > z1) [z0, z1] = [z1, z0];
  if (x0 > x1) [x0, x1] = [x1, x0];
  // siepi più basse in tutto il gioco: la parte sopra HEDGE_KNEE si accorcia di HEDGE_TOP
  // (un lauro di 3,1 m scende a 2,25 m, un bosso di 1,7 m a 1,5 m; quelle sotto il metro restano come sono)
  if (y1 > HEDGE_KNEE) y1 = Math.max(y0 + 0.3, HEDGE_KNEE + (y1 - HEDGE_KNEE) * HEDGE_TOP);
  const ins = Math.min(0.1, (z1 - z0) * 0.15);
  kit.noCards = true; // il nucleo della siepe ha già i suoi ciuffi (sotto)
  kit.box('leaf', K.core, x0 + (o.ends?.[0] ? ins : 0), x1 - (o.ends?.[1] ? ins : 0), y0, y1 - ins, z0 + ins, z1 - ins);
  kit.noCards = false;
  const M = kit.base;
  _nm.getNormalMatrix(M);
  _ctr.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).applyMatrix4(M);
  const H = y1 - y0, Wd = z1 - z0, L = x1 - x0, dens = K.dens * (o.dens ?? 1);
  const faces = [ // [normale locale, area, campionatore]
    [[0, 0, 1], L * H, () => [x0 + rnd() * L, y0 + rnd() * H, z1]],
    [[0, 0, -1], L * H, () => [x0 + rnd() * L, y0 + rnd() * H, z0]],
    [[0, 1, 0], L * Wd, () => [x0 + rnd() * L, y1, z0 + rnd() * Wd]],
  ];
  if (o.ends?.[0]) faces.push([[-1, 0, 0], Wd * H, () => [x0, y0 + rnd() * H, z0 + rnd() * Wd]]);
  if (o.ends?.[1]) faces.push([[1, 0, 0], Wd * H, () => [x1, y0 + rnd() * H, z0 + rnd() * Wd]]);
  const tint = new THREE.Color(K.tint), tip = K.tip ? new THREE.Color(K.tip) : null;
  for (const [nl, area, sample] of faces) {
    let n = area * dens; n = Math.floor(n) + (rnd() < n % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const [lx, ly, lz] = sample();
      const rel = (ly - y0) / Math.max(0.01, H); // 0 alla base, 1 in cima
      _p.set(lx, ly, lz).applyMatrix4(M);
      _n.set(nl[0], nl[1], nl[2]).applyMatrix3(_nm).normalize();
      // normale "gonfiata": un po' radiale rispetto al centro della siepe, un po' casuale
      _r.copy(_p).sub(_ctr); _r.y *= 0.6; _r.normalize();
      _z.copy(_n).multiplyScalar(0.72).addScaledVector(_r, 0.28);
      _z.x += (rnd() - 0.5) * 0.35; _z.y += (rnd() - 0.5) * 0.35; _z.z += (rnd() - 0.5) * 0.35; _z.normalize();
      // asse "su" del ciuffo: verso l'alto sui fianchi, casuale sulla cima
      _y.set(0, 1, 0); if (Math.abs(_z.y) > 0.8) _y.set(rnd() - 0.5, 0, rnd() - 0.5).normalize();
      _y.applyAxisAngle(_z, (rnd() - 0.5) * 1.6);
      _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x).normalize();
      const out = (rnd() - 0.35) * 0.12; // leggero rilievo o rientro rispetto al nucleo
      _p.addScaledVector(_n, out);
      const sc = K.size * (0.75 + rnd() * 0.55);
      // colore: variazione, occlusione alla base, punte chiare (o rosse) in alto
      if (K.mix) _c.set(K.mix[Math.floor(rnd() * K.mix.length)]); else _c.copy(tint);
      const sh = 0.78 + rnd() * 0.4, ao = 0.5 + 0.5 * Math.min(1, rel * 1.6 + (nl[1] > 0 ? 0.4 : 0));
      _c.multiplyScalar(sh * ao * 0.92);
      { const l = _c.r * 0.3 + _c.g * 0.59 + _c.b * 0.11; _c.lerp(_t.setRGB(l, l, l), 0.22); } // meno saturo: il verde vero è spento
      if (tip && (nl[1] > 0 || rel > 0.82) && rnd() < 0.38) _c.lerp(_t.copy(tip), 0.35 + rnd() * 0.35);
      else if (rel > 0.85 || nl[1] > 0) _c.lerp(_t.set('#a8c070'), 0.12 * rnd());
      push(_p.x, _p.y, _p.z, [_x, _y, _z], sc, _c, K.cell);
    }
  }
}

/**
 * Cespugli, piante in vaso, palle di bosso, edera... modellati nei kit come solidi 'leaf' (sfere, icosaedri, blocchi):
 * la stessa tecnica delle siepi. Il solido diventa il nucleo scuro e sulla sua superficie si spargono i ciuffi,
 * in numero proporzionale all'area. g: geometria non indicizzata già in coordinate mondo (Kit.add).
 * Restituisce false (il solido resta com'è) per i pezzi troppo piccoli o sottili e per i fiori (colori non verdi, piccoli).
 */
let blobCards = 0, blobs = 0;
const BLOB_MAX = 260, BLOB_COVER = 1.5, _hsl = {}, _bb = new THREE.Box3(), _e = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function leafBlob(g, color) {
  _bb.setFromBufferAttribute(g.attributes.position); _bb.getSize(_e);
  const mn = Math.min(_e.x, _e.y, _e.z), mx = Math.max(_e.x, _e.y, _e.z);
  if (mn < 0.2 || mx < 0.3) return false;
  const base = new THREE.Color(color); base.getHSL(_hsl);
  const green = _hsl.h > 0.1 && _hsl.h < 0.47; // dal giallo-verde al verde-azzurro
  if (!green && _hsl.s > 0.3 && mx < 0.6) return false; // fiori
  const P = g.attributes.position.array, nt = P.length / 9, cum = new Float32Array(nt);
  let A = 0;
  for (let t = 0; t < nt; t++) {
    const o = t * 9;
    _a.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
    _b.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]);
    A += _a.cross(_b).length() / 2; cum[t] = A;
  }
  const s0 = THREE.MathUtils.clamp(mx * 0.3, 0.16, 0.6);
  const n = Math.min(BLOB_MAX, Math.max(6, Math.round(A * BLOB_COVER / (s0 * s0))));
  blobCards += n; blobs++;
  _bb.getCenter(_ctr);
  const y0 = _bb.min.y, H = Math.max(0.01, _e.y);
  const cellOf = () => (mx < 0.7 ? 2 : rnd() < 0.6 ? 0 : 3); // foglie minute sui piccoli, lauro e misto sui grandi
  for (let i = 0; i < n; i++) {
    // triangolo scelto in proporzione all'area, punto uniforme al suo interno
    const u = rnd() * A; let lo = 0, hi = nt - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < u) lo = m + 1; else hi = m; }
    const o = lo * 9; let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    _p.set(P[o] + (P[o + 3] - P[o]) * r1 + (P[o + 6] - P[o]) * r2, P[o + 1] + (P[o + 4] - P[o + 1]) * r1 + (P[o + 7] - P[o + 1]) * r2, P[o + 2] + (P[o + 5] - P[o + 2]) * r1 + (P[o + 8] - P[o + 2]) * r2);
    _a.set(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
    _b.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]);
    _n.crossVectors(_a, _b).normalize();
    _r.copy(_p).sub(_ctr); _r.y *= 0.6; _r.normalize();
    if (_n.dot(_r) < 0) _n.negate(); // verso l'esterno del solido
    _z.copy(_n).multiplyScalar(0.6).addScaledVector(_r, 0.4);
    _z.x += (rnd() - 0.5) * 0.4; _z.y += (rnd() - 0.5) * 0.4; _z.z += (rnd() - 0.5) * 0.4; _z.normalize();
    _y.set(0, 1, 0); if (Math.abs(_z.y) > 0.8) _y.set(rnd() - 0.5, 0, rnd() - 0.5).normalize();
    _y.applyAxisAngle(_z, (rnd() - 0.5) * 1.8);
    _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x).normalize();
    const sc = s0 * (0.75 + rnd() * 0.55);
    _p.addScaledVector(_n, (rnd() - 0.3) * 0.25 * sc);
    const rel = (_p.y - y0) / H;
    _c.copy(base);
    const sh = 0.8 + rnd() * 0.4, ao = 0.55 + 0.45 * Math.min(1, rel * 1.5 + Math.max(0, _n.y) * 0.4);
    _c.multiplyScalar(sh * ao * 0.95);
    { const l = _c.r * 0.3 + _c.g * 0.59 + _c.b * 0.11; _c.lerp(_t.setRGB(l, l, l), 0.18); }
    if (green && rel > 0.8) _c.lerp(_t.set('#a8c070'), 0.15 * rnd());
    push(_p.x, _p.y, _p.z, [_x, _y, _z], sc, _c, cellOf());
  }
  return true;
}

// ---------------------------------------------------------------- costruzione delle mesh
const U = { uTime: { value: 0 }, uFar: { value: FAR } };
const MESHES = [];
let total = 0, mat = null, geo = null, built = 0;

/** si può chiamare più volte: ogni chiamata costruisce le celle dei ciuffi registrati dopo la precedente */
export function buildHedges() {
  if (!CHUNKS.size) return;
  built++;
  if (!mat) initMaterial();
  for (const [key, ch] of CHUNKS) {
    const n = ch.k.length; if (!n) continue;
    const mesh = new Mesh(`hedge-${key}-${built}`, E.scene);
    geo.copy(`hedgeGeo-${key}-${built}`).applyToMesh(mesh); // geometria propria per i buffer delle thin instance
    mesh.material = mat;
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { col[i * 4] = ch.c[i * 3]; col[i * 4 + 1] = ch.c[i * 3 + 1]; col[i * 4 + 2] = ch.c[i * 3 + 2]; col[i * 4 + 3] = 1; }
    mesh.thinInstanceSetBuffer('matrix', new Float32Array(ch.m), 16, true);
    mesh.thinInstanceSetBuffer('color', col, 4, true);
    mesh.thinInstanceSetBuffer('aCell', new Float32Array(ch.k), 1, true);
    mesh.thinInstanceRefreshBoundingInfo(false);
    mesh.receiveShadows = true; // l'ombra la proietta il nucleo
    mesh.isPickable = false;
    mesh.layerMask = E.MAIN_LAYER;
    const [cx, cz] = key.split(',').map(Number);
    mesh.metadata = { cx: (cx + 0.5) * CELL, cz: (cz + 0.5) * CELL };
    MESHES.push(mesh); total += n;
  }
  CHUNKS.clear();
  console.info(`siepi e cespugli: ${total} ciuffi in ${MESHES.length} celle (${blobCards} su ${blobs} cespugli e piante dei kit)`);
}

function initMaterial() {
  const atlas = leafAtlas();
  mat = pbr('hedgeLeaves', { roughness: 0.9, doubleSided: true, noFlip: true, map: atlas, alphaTest: 0.5, noEnv: true });
  new Hook(mat, 'hedge', {
    uniforms: U,
    attributes: ['aCell'],
    vertex: {
      CUSTOM_VERTEX_DEFINITIONS: 'attribute float aCell;',
      CUSTOM_VERTEX_UPDATE_POSITION: `
        #ifdef UV1
          uvUpdated = uvUpdated * 0.49 + 0.005 + vec2(mod(aCell, 2.0), floor(aCell / 2.0)) * 0.5;
        #endif`,
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
        {
          vec3 rootW = finalWorld[3].xyz;
          float dc = distance(rootW, vEyePosition.xyz);
          float fade = smoothstep(uFar, uFar - 22.0, dc);
          float tip = max(0.0, positionUpdated.z) * 2.0 + max(0.0, positionUpdated.y + 0.5) * 0.3;
          float w = sin(uTime * 1.9 + rootW.x * 0.8 + rootW.z * 0.6) * 0.6 + sin(uTime * 3.3 + rootW.z * 1.7 + rootW.y) * 0.4;
          vec3 off = mat3(finalWorld) * vec3(w * 0.035 * tip, 0.0, w * 0.025 * tip);
          worldPos.xyz = rootW + (worldPos.xyz + off - rootW) * fade;
          vPositionW = worldPos.xyz;
        }`,
    },
  });
  geo = geometryFrom(cardGeometry());
}

export function updateHedges(dt, camPos) {
  U.uTime.value += dt;
  const lim = FAR + CELL * 0.75;
  for (const m of MESHES) {
    const on = Math.hypot(m.metadata.cx - camPos.x, m.metadata.cz - camPos.z) < lim;
    if (m.isEnabled(false) !== on) m.setEnabled(on);
  }
}
