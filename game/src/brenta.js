// Il Brenta a Fontaniva: la valle scavata nella pianura (golena boscosa, greto di ghiaia bianca, acqua), il ponte della
// statale con la passerella ciclopedonale appesa sul lato a valle, il viadotto ferroviario ad archi in muratura,
// la linea elettrica che attraversa il fiume e l'arredo del greto (tronchi portati dalle piene, massi, cartelli).
//
// Quote (m, pianura = 0): golena ~ -4.6, pelo dell'acqua -8.2, ghiaia sempre sopra il pelo, fondo sotto.
// Dati: public/map/brenta.json + brenta.bin (quote in cm e classi su griglia di 2 m), prodotti da scripts/build_brenta.py.
// Sotto i ponti i livelli sono due: groundY(x, z, yRef) dà l'impalcato a chi ci sta sopra e il greto a chi sta sotto.
import * as THREE from 'three';
import { asRoad } from './asphalt.js';
import { E } from './engine.js';
import { addGroundHole, addGroundLayer } from './underpass.js';
import { addTree } from './trees.js';
import { Kit, makeMats, TILE } from './landmarks.js';

const toZ = (y) => -y;
// classi della griglia
const OUT = 0, WAT = 1, GRAV = 2, SHRUB = 4, WOOD = 5, MEAD = 6;
const CH = 32; // lato dei riquadri del terreno, in celle

let B = null;        // dati del fiume
let HV = null;       // quote dei vertici (m), con i bordi tra riquadri di risoluzione diversa ricuciti
let STEP = null;     // passo dei vertici per riquadro: 1 (2 m) sul letto e sui cigli, 2 (4 m) nella golena
let NCI = 0, NCJ = 0;
let DIAG = null;     // diagonale di ogni quadrilatero (indice del vertice in alto a sinistra): 0 = a-c, 1 = b-d
const DECKS = [];    // impalcati calpestabili: { fr, s0, s1, z0, z1, y(s) }
// quote del terreno fuori dalla valle disegnato insieme ad essa (velo_ponte.js: il ciglio fra via Velo e via delle Zattere):
// EDGE(i, j) → quota del vertice OUT della griglia, o null (resta il bordo a -0,03 sotto il piano di campagna)
let EDGE = null, HOOK = null;
export function setBrentaEdge(fn) { EDGE = fn; }
// impalcati calpestabili (per chi registra uno strato di quote prima di quello della valle)
export function deckAt(x, z, yRef) {
  const y = -z;
  for (const D of DECKS) {
    const [s, o] = D.fr.proj(x, y);
    if (s < D.s0 || s > D.s1 || o < D.z0 || o > D.z1) continue;
    const h = D.y(s);
    if (yRef == null || yRef > h - 0.7) return h;
  }
  return null;
}

export async function loadBrenta() {
  try {
    const [j, buf] = await Promise.all([
      fetch(`${import.meta.env.BASE_URL}map/brenta.json`).then((r) => r.json()),
      fetch(`${import.meta.env.BASE_URL}map/brenta.bin`).then((r) => r.arrayBuffer()),
    ]);
    const n = j.nx * j.ny;
    j.h = new Int16Array(buf, 0, n);
    j.c = new Uint8Array(buf, n * 2, n);
    return j;
  } catch (e) {
    console.warn('brenta: dati del fiume assenti', e);
    return null;
  }
}

// ---------------------------------------------------------------- griglia
const cls = (i, j) => B.c[i * B.nx + j];
function cellAt(x, y) {
  const j = Math.round((x - B.x0) / B.cell), i = Math.round((B.y1 - y) / B.cell);
  if (i < 0 || j < 0 || i >= B.ny || j >= B.nx) return OUT;
  return cls(i, j);
}
// quota del terreno, interpolata sugli stessi triangoli della mesh
function terrainH(x, y) {
  const fj = (x - B.x0) / B.cell, fi = (B.y1 - y) / B.cell;
  if (fi < 0 || fj < 0 || fi >= B.ny - 1 || fj >= B.nx - 1) return 0;
  const s = STEP[Math.floor(fi / CH) * NCJ + Math.floor(fj / CH)];
  const i0 = Math.floor(fi / s) * s, j0 = Math.floor(fj / s) * s;
  const i1 = Math.min(i0 + s, B.ny - 1), j1 = Math.min(j0 + s, B.nx - 1);
  const u = (fj - j0) / s, v = (fi - i0) / s, nx = B.nx;
  const a = HV[i0 * nx + j0], b = HV[i0 * nx + j1], c = HV[i1 * nx + j1], d = HV[i1 * nx + j0];
  if (DIAG && DIAG[i0 * nx + j0]) return u + v < 1 ? a + u * (b - a) + v * (d - a) : c + (1 - u) * (d - c) + (1 - v) * (b - c);
  return u > v ? a + u * (b - a) + v * (c - b) : a + v * (d - a) + u * (c - d);
}
export function brentaHeight(x, y) { return B ? terrainH(x, y) : 0; }

function pip(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inValley = (x, y) => pip(x, y, B.valley);

// riferimento locale di un'opera rettilinea: s lungo l'asse, z a destra (verso valle per il ponte), y in su
function frame(A, Bp) {
  const L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), tx = (Bp[0] - A[0]) / L, ty = (Bp[1] - A[1]) / L;
  const rx = ty, ry = -tx;
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, -ty), new THREE.Vector3(0, 1, 0), new THREE.Vector3(rx, 0, -ry));
  m.setPosition(A[0], 0, -A[1]);
  return {
    A, L, tx, ty, rx, ry, m,
    P: (s, z) => [A[0] + s * tx + z * rx, A[1] + s * ty + z * ry],          // dati
    W: (s, z) => [A[0] + s * tx + z * rx, -(A[1] + s * ty + z * ry)],       // mondo (x, z)
    proj: (x, y) => { const dx = x - A[0], dy = y - A[1]; return [dx * tx + dy * ty, dx * rx + dy * ry]; },
  };
}

// ---------------------------------------------------------------- preparazione (prima del terreno)
export function prepareBrenta(map) {
  B = map.brenta;
  if (!B) return;
  B.x0 = B.origin[0]; B.y1 = B.origin[1];
  const { nx, ny } = B;

  // risoluzione dei riquadri e quote dei vertici
  NCI = Math.ceil((ny - 1) / CH); NCJ = Math.ceil((nx - 1) / CH);
  STEP = new Uint8Array(NCI * NCJ);
  HV = new Float32Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) HV[k] = B.h[k] * 0.01;
  HOOK = new Uint8Array(nx * ny);
  if (EDGE) for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const k = i * nx + j; if (B.c[k] !== OUT) continue; const v = EDGE(i, j); if (v != null) { HV[k] = v; HOOK[k] = 1; } }
  for (let ci = 0; ci < NCI; ci++) for (let cj = 0; cj < NCJ; cj++) {
    let fine = false, any = false;
    const i0 = Math.max(0, ci * CH - 2), i1 = Math.min(ny - 1, ci * CH + CH + 2), j0 = Math.max(0, cj * CH - 2), j1 = Math.min(nx - 1, cj * CH + CH + 2);
    for (let i = i0; i <= i1 && !fine; i++) for (let j = j0; j <= j1; j++) {
      const c = cls(i, j);
      if (c) any = true;
      if (c === WAT || c === GRAV || c === SHRUB || (c === OUT && any)) { fine = true; break; }
      if (c && (j > j0 && !cls(i, j - 1) || i > i0 && !cls(i - 1, j))) { fine = true; break; } // ciglio della scarpata
    }
    STEP[ci * NCJ + cj] = fine ? 1 : 2;
  }
  // ricucitura: sul bordo di un riquadro fine che confina con uno grosso, i vertici dispari stanno sulla retta del grosso
  for (let ci = 0; ci < NCI; ci++) for (let cj = 0; cj < NCJ; cj++) {
    if (STEP[ci * NCJ + cj] !== 1) continue;
    const coarse = (a, b) => a >= 0 && b >= 0 && a < NCI && b < NCJ && STEP[a * NCJ + b] === 2;
    const fixRow = (i, j0) => { for (let j = j0 + 1; j < Math.min(j0 + CH, nx - 1); j += 2) HV[i * nx + j] = (HV[i * nx + j - 1] + HV[i * nx + j + 1]) / 2; };
    const fixCol = (j, i0) => { for (let i = i0 + 1; i < Math.min(i0 + CH, ny - 1); i += 2) HV[i * nx + j] = (HV[(i - 1) * nx + j] + HV[(i + 1) * nx + j]) / 2; };
    if (coarse(ci - 1, cj)) fixRow(ci * CH, cj * CH);
    if (coarse(ci + 1, cj) && (ci + 1) * CH < ny) fixRow((ci + 1) * CH, cj * CH);
    if (coarse(ci, cj - 1)) fixCol(cj * CH, ci * CH);
    if (coarse(ci, cj + 1) && (cj + 1) * CH < nx) fixCol((cj + 1) * CH, ci * CH);
  }

  // aree OSM ritagliate dal ciglio della valle
  const areas = [];
  map.areas.forEach((a, i) => {
    const cut = B.areas[i];
    if (!cut) areas.push(a);
    else for (const p of cut) areas.push({ ...a, poly: p.poly, holes: p.holes });
  });
  map.areas = areas;
  // il poligono OSM del fiume non coincide con l'alveo vero: al suo posto l'acqua del letto ricostruito
  map.water = map.water.filter((w) => w.k !== 'river');
  for (const w of B.waterPolys) map.water.push({ k: 'brenta', poly: w.poly, holes: w.holes, y: B.water + 0.02 });
  // rogge e fossi si fermano al ciglio
  const ww = [];
  for (const w of map.waterways) {
    if (w.t === 'river') { ww.push(w); continue; }
    let run = [];
    for (const p of w.pts) {
      if (inValley(p[0], p[1])) { if (run.length > 1) ww.push({ ...w, pts: run }); run = []; } else run.push(p);
    }
    if (run.length > 1) ww.push({ ...w, pts: run });
  }
  map.waterways = ww;
  // strade e sentieri della golena: adagiati sul terreno (buildBrenta); impalcati: rifatti qui
  for (const i of B.sunk) if (map.roads[i]) map.roads[i].brenta = map.roads[i].sunk = true;
  const RB = B.roadBridge, near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2;
  for (const r of map.roads) {
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if (r.bridge && ((near(a, RB[0]) && near(b, RB[RB.length - 1])) || (near(b, RB[0]) && near(a, RB[RB.length - 1])))) r.sunk = true;
    if (r.name === 'Passerella sul fiume Brenta') { r.sunk = r.brenta = r.passerella = true; } // il nastro solo fuori dalla valle
  }
  // capanni dentro l'alveo, appoggiati sul fondo
  for (const bd of map.buildings) if (B.lower[bd.id] != null) bd.baseY = B.lower[bd.id];
  // il luogo della storia: l'altare sulla barra di ghiaia
  if (map.places.greto) Object.assign(map.places.greto, { x: B.altar[0], y: B.altar[1], yb: B.altar[2] });

  addGroundHole(B.valley);
  addGroundLayer(layer);
}

// quota calpestabile: impalcati per chi ci sta sopra (o per chi non dice la quota), poi il terreno della valle
function layer(x, z, yRef) {
  const y = -z;
  for (const D of DECKS) {
    const [s, o] = D.fr.proj(x, y);
    if (s < D.s0 || s > D.s1 || o < D.z0 || o > D.z1) continue;
    const h = D.y(s);
    if (yRef == null || yRef > h - 0.7) return h;
  }
  const c = cellAt(x, y);
  if (c === OUT) return null;
  const h = terrainH(x, y);
  return c === WAT ? Math.max(h, B.water - 0.75) : h; // nell'acqua si cammina sul fondo, al massimo con l'acqua in vita
}

// ---------------------------------------------------------------- texture
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function speckle(g, w, h, n, a, r = 1.5, rand = Math.random) {
  for (let i = 0; i < n; i++) { const v = rand() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * rand()})`; g.fillRect(rand() * w, rand() * h, r * rand() + 0.6, r * rand() + 0.6); }
}

// ciottoli del greto (calcare bianco del Brenta, qualche porfido e serpentino): 3 m per ripetizione
function cobbleTex() {
  const rand = mulberry(31);
  return canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#b9b09f'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 30000, 0.35, 1.6, rand); // sabbia
    const COL = ['#ece8df', '#e2ddd2', '#d8d1c4', '#cdc6b8', '#c2bbad', '#b3ada1', '#a29d93', '#8e8b84', '#c9b79c', '#a48d76', '#7b7f78', '#d9d4ca', '#e6e1d6'];
    const peb = (x, y, rx, ry, rot, col) => {
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const X = x + ox, Y = y + oy;
        if (X + rx < 0 || X - rx > w || Y + rx < 0 || Y - rx > h) continue;
        g.save(); g.translate(X, Y); g.rotate(rot);
        g.fillStyle = 'rgba(40,34,26,0.45)'; g.beginPath(); g.ellipse(1.5, 2, rx, ry, 0, 0, Math.PI * 2); g.fill(); // ombra
        const gr = g.createRadialGradient(-rx * 0.35, -ry * 0.4, 1, 0, 0, Math.max(rx, ry) * 1.1);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, col); gr.addColorStop(1, shade(col, -0.32));
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    };
    // grossi, medi, ghiaino
    for (let i = 0; i < 160; i++) { const r = 10 + rand() * 12; peb(rand() * w, rand() * h, r, r * (0.55 + rand() * 0.35), rand() * 3.14, COL[(rand() * COL.length) | 0]); }
    for (let i = 0; i < 1100; i++) { const r = 4 + rand() * 7; peb(rand() * w, rand() * h, r, r * (0.55 + rand() * 0.4), rand() * 3.14, COL[(rand() * COL.length) | 0]); }
    for (let i = 0; i < 2600; i++) { const r = 1.5 + rand() * 2.5; peb(rand() * w, rand() * h, r, r * 0.75, rand() * 3.14, COL[(rand() * COL.length) | 0]); }
    // patina di limo nelle conche
    for (let i = 0; i < 40; i++) { const x = rand() * w, y = rand() * h, r = 20 + rand() * 50; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,108,88,0.22)'); gr.addColorStop(1, 'rgba(120,108,88,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
}
function shade(hex, k) {
  const c = new THREE.Color(hex); const f = 1 + k;
  return `rgb(${Math.round(Math.min(255, c.r * 255 * f))},${Math.round(Math.min(255, c.g * 255 * f))},${Math.round(Math.min(255, c.b * 255 * f))})`;
}
// legno di tronchi sbiancati dal fiume: venature lungo il fusto (v della CylinderGeometry)
function woodTex() {
  const rand = mulberry(17);
  return canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = rand() * w; g.fillStyle = `rgba(${rand() < 0.5 ? '70,58,46' : '255,250,240'},${0.08 + rand() * 0.18})`; g.fillRect(x, 0, 0.6 + rand() * 2.2, h); }
    for (let i = 0; i < 14; i++) { const x = rand() * w, y = rand() * h; g.fillStyle = 'rgba(50,40,30,0.35)'; g.beginPath(); g.ellipse(x, y, 2 + rand() * 3, 5 + rand() * 8, 0, 0, 7); g.fill(); } // nodi
    for (let i = 0; i < 25; i++) { g.fillStyle = `rgba(40,32,24,${0.1 + rand() * 0.2})`; g.fillRect(rand() * w, rand() * h, 1, 10 + rand() * 50); } // crepe
  });
}
// calcestruzzo gettato in casseri: riprese orizzontali, fori dei distanziatori, colature
function concreteTex() {
  const rand = mulberry(5);
  return canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#d6d4cf'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 9000, 0.16, 1.4, rand);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(90,86,80,${0.03 + rand() * 0.05})`; g.fillRect(rand() * w, 0, 3 + rand() * 14, h); }
    g.strokeStyle = 'rgba(60,58,54,0.25)'; g.lineWidth = 1;
    for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); }
    for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, h); g.stroke(); }
    g.fillStyle = 'rgba(40,38,36,0.5)';
    for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
    for (let i = 0; i < 10; i++) { const x = rand() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,62,50,0.18)'); gr.addColorStop(1, 'rgba(70,62,50,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + rand() * 4, h * (0.3 + rand() * 0.7)); }
  });
}
// acciaio corten: ruggine compatta, macchie più scure, colature
function cortenTex() {
  const rand = mulberry(9);
  return canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = rand() * w, y = rand() * h, r = 8 + rand() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); const k = rand() < 0.5; gr.addColorStop(0, k ? 'rgba(60,30,10,0.25)' : 'rgba(255,190,120,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    speckle(g, w, h, 14000, 0.22, 1.3, rand);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(70,35,15,${0.06 + rand() * 0.08})`; g.fillRect(rand() * w, rand() * h * 0.5, 1 + rand() * 3, 30 + rand() * 120); }
  });
}
function signTex(lines, { bg = '#ffffff', fg = '#111111', border = '#c8201e', w = 512, h = 256, icon = null } = {}) {
  const t = canvas(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); }
    if (icon) icon(g, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length, x = icon ? w * 0.62 : w / 2;
    lines.forEach((l, k) => { g.font = l.font || `bold ${l.size || 40}px Arial`; g.fillText(l.t ?? l, x, h * (0.5 + (k - (n - 1) / 2) * (l.gap || 0.24))); });
    // sporco e un po' di ruggine sui bordi
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(90,60,30,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------------------------------------------------------------- utilità geometriche
// asta a sezione rettangolare tra due punti locali [s, y, z]
const _up = new THREE.Vector3(0, 1, 0);
function strut(kit, mat, col, a, b, w, d = w) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), dir = Bv.clone().sub(A), len = dir.length();
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(w, len, d);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, dir.normalize()));
  g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2);
  kit.add(mat, g, col);
}
function tube(kit, mat, col, a, b, r, seg = 8) {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), dir = Bv.clone().sub(A), len = dir.length();
  if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_up, dir.normalize()));
  g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2);
  kit.add(mat, g, col);
}
// trave lungo s tra z0 e z1, con intradosso e estradosso che seguono yb(s), yt(s); UV in metri / tile
function sweep(kit, mat, col, s0, s1, z0, z1, yb, yt, step = 2, tile = 2) {
  const ss = []; for (let s = s0; s < s1; s += step) ss.push(s); ss.push(s1);
  const pos = [], uv = [], idx = [];
  const quad = (p) => { const b = pos.length / 3; for (const q of p) { pos.push(q[0], q[1], q[2]); uv.push(q[3] / tile, q[4] / tile); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let k = 1; k < ss.length; k++) {
    const a = ss[k - 1], c = ss[k], ta = yt(a), tc = yt(c), ba = yb(a), bc = yb(c);
    quad([[a, ta, z0, a, z0], [a, ta, z1, a, z1], [c, tc, z1, c, z1], [c, tc, z0, c, z0]]);          // sopra
    quad([[a, ba, z0, a, z0], [c, bc, z0, c, z0], [c, bc, z1, c, z1], [a, ba, z1, a, z1]]);          // sotto
    quad([[a, ba, z0, a, ba], [a, ta, z0, a, ta], [c, tc, z0, c, tc], [c, bc, z0, c, bc]]);          // fianco z0
    quad([[a, ba, z1, a, ba], [c, bc, z1, c, bc], [c, tc, z1, c, tc], [a, ta, z1, a, ta]]);          // fianco z1
  }
  for (const [s, sg] of [[s0, -1], [s1, 1]]) {
    const t = yt(s), b = yb(s);
    if (sg < 0) quad([[s, b, z0, z0, b], [s, b, z1, z1, b], [s, t, z1, z1, t], [s, t, z0, z0, t]]);
    else quad([[s, b, z0, z0, b], [s, t, z0, z0, t], [s, t, z1, z1, t], [s, b, z1, z1, b]]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  kit.add(mat, g, col);
}
// prisma con pianta [s, z] estruso in verticale tra y0 e y1
function planPrism(kit, mat, col, pts, y0, y1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([s, z]) => new THREE.Vector2(s, -z))), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  kit.add(mat, g, col);
}
// sezione [z, y] estrusa lungo s tra s0 e s1
function sectionPrism(kit, mat, col, pts, s0, s1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: s1 - s0, bevelEnabled: false });
  g.rotateY(Math.PI / 2); g.translate(s0, 0, 0);
  kit.add(mat, g, col);
}
function scaleUV(g, k) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k); return g; }

// masso irregolare (icosaedro deformato), appoggiato a y
function rock(kit, mat, col, x, y, z, r, rand, flat = 0.7) {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key); if (k == null) { k = 0.75 + rand() * 0.45; seen.set(key, k); }
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flat, p.getZ(i) * k);
  }
  g.rotateY(rand() * 6.28);
  g.translate(x, y + r * flat * 0.45, z);
  g.computeVertexNormals();
  kit.add(mat, g, col);
}

// ---------------------------------------------------------------- costruzione
export function buildBrenta(scene, world, T) {
  if (!B) return;
  const t0 = performance.now();
  const col = world.collision;
  const M = makeMats(T);
  const tex = { cobble: cobbleTex(), concrete: concreteTex(), corten: cortenTex(), wood: woodTex() };
  const soilMap = T.ground.clone(); soilMap.repeat.set(1, 1); soilMap.needsUpdate = true;
  const stoneMap = T.stone.clone(); stoneMap.repeat.set(1, 1); stoneMap.needsUpdate = true;
  Object.assign(TILE, { concrete: 2.5, asphalt: 5, corten: 2, bstone: 2, cobble: 3 });
  const mats = {
    ...M,
    concrete: new THREE.MeshStandardMaterial({ map: tex.concrete, vertexColors: true, roughness: 0.93 }),
    asphalt: asRoad(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), 'tar'),
    corten: new THREE.MeshStandardMaterial({ map: tex.corten, vertexColors: true, roughness: 0.85, metalness: 0.25 }),
    bstone: new THREE.MeshStandardMaterial({ map: stoneMap, vertexColors: true, roughness: 0.95 }),
    rock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, flatShading: true }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, vertexColors: true, roughness: 0.95 }),
    paint: asRoad(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'paint'),
    led: new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffe8c0', emissiveIntensity: 1.4, vertexColors: true }),
  };
  const ctx = { scene, world, T, col, mats, tex, rand: mulberry(2024) };

  buildTerrain(ctx);
  buildSunkRoads(ctx);
  buildValleyTrees(ctx);
  buildRoadBridge(ctx);
  buildRailViaduct(ctx);
  buildPowerLine(ctx);
  buildGreto(ctx);
  world.brenta = { data: B, height: terrainH, water: B.water, decks: DECKS };
  console.log(`brenta: valle, ponti e greto in ${Math.round(performance.now() - t0)} ms`);
}

// ---------------------------------------------------------------- terreno della valle
function buildTerrain({ scene, mats, tex, T }) {
  const { nx, ny } = B, W = B.water;
  const gravelMat = new THREE.MeshStandardMaterial({ map: tex.cobble, vertexColors: true, roughness: 0.96 });
  const soilMap = T.ground.clone(); soilMap.repeat.set(1, 1); soilMap.needsUpdate = true;
  const soilMat = new THREE.MeshStandardMaterial({ map: soilMap, vertexColors: true, roughness: 1 });
  // colore per vertice: classe, umidità, pendenza, un po' di rumore; poi sfumato 3×3
  const base = new Float32Array(nx * ny * 3);
  const C = {
    dry: new THREE.Color('#ece7dc'), wet: new THREE.Color('#9d998e'), bed: new THREE.Color('#5e6a58'), deep: new THREE.Color('#38443a'),
    shrub: new THREE.Color('#b9b597'), wood: new THREE.Color('#5b5638'), mead: new THREE.Color('#7c8846'), scarp: new THREE.Color('#77624a'),
    silt: new THREE.Color('#a89a82'),
  };
  const rand = mulberry(77), tmp = new THREE.Color();
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) {
    const k = i * nx + j, c = B.c[k], h = HV[k];
    if (c === OUT) { tmp.copy(C.wood); }
    else if (c === WAT) { // a riva il fondo è ghiaia bagnata (i triangoli di sponda sporgono dall'acqua), poi scurisce
      const dp = W - h;
      tmp.copy(C.wet).lerp(C.bed, Math.min(1, Math.max(0, (dp - 0.35) / 0.5))).lerp(C.deep, Math.min(1, Math.max(0, (dp - 0.9) / 1.0)));
    }
    else if (c === GRAV) tmp.copy(C.wet).lerp(C.dry, Math.min(1, Math.max(0, (h - W - 0.25) / 0.9)));
    else if (c === SHRUB) tmp.copy(C.shrub);
    else if (c === WOOD) tmp.copy(C.wood);
    else tmp.copy(C.mead);
    // pendenza: la scarpata di terra nuda; il limo delle piene ai piedi della golena
    const hx = HV[k + (j < nx - 1 ? 1 : -1)] - h, hy = HV[k + (i < ny - 1 ? nx : -nx)] - h, sl = Math.hypot(hx, hy) / B.cell;
    if (c !== WAT && c !== OUT) {
      if (sl > 0.22) tmp.lerp(C.scarp, Math.min(0.85, (sl - 0.22) * 2.4));
      if ((c === WOOD || c === MEAD) && h < B.golena - 0.4) tmp.lerp(C.silt, 0.45);
    }
    const n = 0.9 + rand() * 0.2;
    base[k * 3] = tmp.r * n; base[k * 3 + 1] = tmp.g * n; base[k * 3 + 2] = tmp.b * n;
  }
  // sfumatura 3×3 separata per i due materiali: la ghiaia prende il colore solo dalla ghiaia vicina, il terreno dal terreno
  const isBed = (c) => c === WAT || c === GRAV || c === SHRUB;
  const blur = (bed, fb) => {
    const out = new Float32Array(nx * ny * 3);
    for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let rad = 1; rad <= 3 && !n; rad++) for (let di = -rad; di <= rad; di++) for (let dj = -rad; dj <= rad; dj++) {
        const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= ny || c >= nx) continue;
        const q = B.c[a * nx + c]; if (!q || isBed(q) !== bed) continue;
        const k = (a * nx + c) * 3; r += base[k]; g += base[k + 1]; b += base[k + 2]; n++;
      }
      const k = (i * nx + j) * 3;
      if (n) { out[k] = r / n; out[k + 1] = g / n; out[k + 2] = b / n; } else { out[k] = fb.r; out[k + 1] = fb.g; out[k + 2] = fb.b; }
    }
    return out;
  };
  const colBed = blur(true, C.dry), colSoil = blur(false, C.wood);
  // luminosità media delle due texture: sul confine il terreno si scurisce quanto basta per eguagliare i ciottoli
  const meanOf = (img) => { try { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i + 1] + d[i + 2]; return t / (d.length / 4) / 765; } catch (e) { return 0.7; } };
  const kSoil = Math.min(1.2, meanOf(tex.cobble.image) / Math.max(0.05, meanOf(T.ground.image)));
  const isMix = (i, j, key) => {
    if (i <= 0 || j <= 0 || i >= ny - 1 || j >= nx - 1) return false;
    let hb = false, hs = false;
    for (const q of [key - 1, key + 1, key - nx, key + nx, key]) { const cq = B.c[q]; if (!cq) continue; if (isBed(cq)) hb = true; else hs = true; }
    return hb && hs;
  };
  DIAG = new Uint8Array(nx * ny);
  for (let ci = 0; ci < NCI; ci++) for (let cj = 0; cj < NCJ; cj++) {
    const s = STEP[ci * NCJ + cj];
    const i0 = ci * CH, j0 = cj * CH, i1 = Math.min(ny - 1, i0 + CH), j1 = Math.min(nx - 1, j0 + CH);
    const out = { g: { pos: [], col: [], uv: [], idx: [], map: new Map(), colr: colBed }, s: { pos: [], col: [], uv: [], idx: [], map: new Map(), colr: colSoil } };
    const vert = (o, i, j, uvk) => {
      const key = i * nx + j; let v = o.map.get(key);
      if (v != null) return v;
      v = o.pos.length / 3; o.map.set(key, v);
      let x = B.x0 + j * B.cell, y = B.y1 - i * B.cell;
      const c = B.c[key], mix = isMix(i, j, key);
      // i vertici sul confine ghiaia/terra si spostano un po' (fissi per vertice): il bordo diventa irregolare
      if (mix && i % CH && j % CH) { const hsh = Math.sin(key * 12.9898) * 43758.5453; x += ((hsh - Math.floor(hsh)) - 0.5) * 1.1; const h2 = Math.sin(key * 78.233) * 43758.5453; y += ((h2 - Math.floor(h2)) - 0.5) * 1.1; }
      o.pos.push(x, c === OUT ? (HOOK[key] ? HV[key] : -0.03) : HV[key], -y);
      // sul confine ghiaia/terra i due materiali hanno lo stesso colore: resta diversa solo la trama
      if (mix) for (let q = 0; q < 3; q++) o.col.push((colBed[key * 3 + q] + colSoil[key * 3 + q]) / 2 * (o === out.s ? kSoil : 1));
      else o.col.push(o.colr[key * 3], o.colr[key * 3 + 1], o.colr[key * 3 + 2]);
      o.uv.push(x / uvk, y / uvk);
      return v;
    };
    for (let i = i0; i < i1; i += s) for (let j = j0; j < j1; j += s) {
      const ia = i, ib = Math.min(i + s, i1), ja = j, jb = Math.min(j + s, j1);
      const cs = [B.c[ia * nx + ja], B.c[ia * nx + jb], B.c[ib * nx + jb], B.c[ib * nx + ja]];
      if (!cs[0] && !cs[1] && !cs[2] && !cs[3]) continue;
      // materiale per triangolo; nei quadrilatri misti la diagonale segue il confine (taglia l'angolo diverso)
      const bd = cs.map((q) => (q ? isBed(q) : null));
      const nb = bd.filter((q) => q === true).length, ns = bd.filter((q) => q === false).length;
      let diag = 0;
      if (nb && ns) {
        const hq = Math.sin((ia * nx + ja) * 3.7) * 9631.17; diag = hq - Math.floor(hq) < 0.5 ? 0 : 1; // a caso: niente denti regolari
        if (nb === 1 || ns === 1) { const odd = bd.indexOf(nb === 1 ? true : false); if (hq * 7 % 1 < 0.6) diag = odd === 1 || odd === 3 ? 0 : 1; }
      }
      DIAG[ia * nx + ja] = diag;
      const tri = (corners) => {
        const k = corners.map((q) => bd[q]).filter((q) => q != null), bed = k.filter((q) => q).length * 2 > k.length || (k.length === 2 && k[0] && k[1]);
        const o = bed ? out.g : out.s, uvk = bed ? 3 : 8, ij = [[ia, ja], [ia, jb], [ib, jb], [ib, ja]];
        for (const q of corners) o.idx.push(vert(o, ij[q][0], ij[q][1], uvk));
      };
      if (diag) { tri([0, 3, 1]); tri([1, 3, 2]); } else { tri([0, 2, 1]); tri([0, 3, 2]); }
    }
    for (const [k, mat] of [['g', gravelMat], ['s', soilMat]]) {
      const o = out[k];
      if (!o.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
      g.setIndex(o.idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      E.bridge.bake(m, scene);
    }
  }
}

// ---------------------------------------------------------------- strade e sentieri adagiati sul terreno della valle
function buildSunkRoads({ scene, world, T }) {
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#a79d8a', map: T.gravel, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
  const asphMat = asRoad(new THREE.MeshStandardMaterial({ color: '#4d4d4f', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 'tar');
  const lists = { g: [], a: [] };
  for (const r of world.map.roads) {
    if (!r.brenta) continue;
    const soft = !r.paved && ['path', 'track', 'footway', 'steps', 'cycleway', 'bridleway'].includes(r.t); // paved: ciclabili asfaltate (velo_ponte.js)
    const pos = [], uv = [], idx = [];
    let acc = 0, prev = -1;
    for (let k = 1; k < r.pts.length; k++) {
      const a = r.pts[k - 1], c = r.pts[k], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 0.01) continue;
      const tx = (c[0] - a[0]) / L, ty = (c[1] - a[1]) / L, nx = -ty, ny = tx;
      const n = Math.max(1, Math.ceil(L / 1.5));
      for (let q = (k === 1 ? 0 : 1); q <= n; q++) {
        const x = a[0] + tx * L * q / n, y = a[1] + ty * L * q / n, w = r.w / 2;
        if (r.passerella && cellAt(x, y) !== OUT) { prev = -1; continue; } // sopra la valle c'è l'impalcato
        const xl = x + nx * w, yl = y + ny * w, xr = x - nx * w, yr = y - ny * w;
        const base = pos.length / 3;
        pos.push(xl, terrainH(xl, yl) + 0.06, -yl, xr, terrainH(xr, yr) + 0.06, -yr);
        const s = acc + L * q / n;
        uv.push(0, s / 8, r.w / 8, s / 8);
        if (prev >= 0) idx.push(prev, base, prev + 1, prev + 1, base, base + 1);
        prev = base;
      }
      acc += L;
    }
    if (idx.length < 3) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    // le facce devono guardare in su
    const nm = g.attributes.normal; let up = 0; for (let i = 0; i < nm.count; i++) up += nm.getY(i);
    if (up < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    lists[soft ? 'g' : 'a'].push(g.toNonIndexed());
  }
  for (const [k, mat] of [['g', gravelMat], ['a', asphMat]]) for (const g of lists[k]) {
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; E.bridge.bake(m, scene);
  }
}

// ---------------------------------------------------------------- alberi della golena e delle barre
function buildValleyTrees({ col }) {
  const rand = mulberry(404);
  const TINT = { aspen: [0xe0d070, 0xd0d478, 0xc8c870], broad: [0xb8c880, 0xc0c078, 0xa8c078, 0x98b070], dead: [0xffffff], bush: [0xa8b870, 0xb8c078, 0x9cb068] };
  let n = 0;
  for (const [sp, x, y, , H, w] of B.trees) {
    const yb = terrainH(x, y);
    const tints = TINT[sp] || TINT.broad;
    const tint = new THREE.Color(tints[(rand() * tints.length) | 0]).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06);
    addTree(sp, x, toZ(y), H, { tint, w, y: yb - 0.15 });
    if (sp !== 'bush' && (n++ % 2 === 0)) {
      const Z = toZ(y), R = 0.3;
      col.addPolygon([[x - R, Z - R], [x + R, Z - R], [x + R, Z + R], [x - R, Z + R]], yb + 3, null, [yb - 2, yb + 4]);
    }
  }
}

// ---------------------------------------------------------------- ponte della statale + passerella
function buildRoadBridge(ctx) {
  const { scene, col, mats } = ctx;
  const RB = B.roadBridge, fr = frame(RB[0], RB[RB.length - 1]), L = fr.L;
  const kit = new Kit(); kit.base = fr.m;
  const rand = mulberry(53);
  // spalle: dove il terreno sotto l'impalcato comincia a scendere
  const rawH = (x, y) => (cellAt(x, y) === OUT ? 0 : terrainH(x, y)); // le spalle stanno dove scende la valle, non il terreno ribassato attorno
  const prof = (s) => Math.min(...[-5.5, 0, 5.5, 9.8, 11.4].map((z) => rawH(...fr.P(s, z))));
  let sA = 0, sB = L;
  for (let s = 0; s < L; s += 0.5) if (prof(s) < -0.4) { sA = s - 1; break; }
  for (let s = L; s > 0; s -= 0.5) if (prof(s) < -0.4) { sB = s + 1; break; }
  const nSp = Math.max(1, Math.round((sB - sA) / 33)), span = (sB - sA) / nSp;
  const piers = []; for (let k = 1; k < nSp; k++) piers.push(sA + k * span);
  const gAt = (s, z) => terrainH(...fr.P(s, z));
  const CONC = '#b9b6ad', CONC2 = '#a7a49b', GALV = '#a6adb0', CORT = '#8a4b2a', STEEL = '#4a5053';
  const Y0 = 0; // piano stradale

  // --- impalcato stradale (z da -5.3 a 5.3)
  kit.box('asphalt', '#55565a', 0, L, Y0, Y0 + 0.06, -4.3, 4.3);
  sweep(kit, 'concrete', CONC2, sA - 4, sB + 4, -5.3, 5.3, () => -0.36, () => Y0, 4, 2.5);       // soletta
  for (const sg of [-1, 1]) {
    kit.box('concrete', '#c4c1b8', 0, L, Y0, Y0 + 0.22, sg > 0 ? 4.3 : -5.3, sg > 0 ? 5.3 : -4.3);  // cordolo
    // veletta (trave di bordo) con gocciolatoio
    sweep(kit, 'concrete', CONC, sA - 4, sB + 4, sg > 0 ? 5.3 : -5.56, sg > 0 ? 5.56 : -5.3, () => -0.92, () => Y0 + 0.3, 4, 2.5);
    kit.box('dark', '#3b3a37', sA - 4, sB + 4, -0.97, -0.9, sg > 0 ? 5.42 : -5.48, sg > 0 ? 5.48 : -5.42);
    // colatura scura sotto la veletta
    kit.box('concrete', '#8f8c84', sA - 4, sB + 4, -0.92, -0.3, sg > 0 ? 5.565 : -5.57, sg > 0 ? 5.57 : -5.565);
    // segnaletica orizzontale: linea di margine
    kit.box('paint', '#e9e8e2', 0, L, Y0 + 0.061, Y0 + 0.066, sg * 3.62 - 0.07, sg * 3.62 + 0.07);
    // caditoie lungo il cordolo e pluviali sotto la veletta
    for (let s = sA + 6; s < sB - 4; s += 12) {
      kit.box('dark', '#2a2b2c', s - 0.25, s + 0.25, Y0 + 0.061, Y0 + 0.064, sg * 4.05 - 0.2, sg * 4.05 + 0.2);
      tube(kit, 'dark', '#5c5f60', [s, -0.4, sg * 5.0], [s, -1.75, sg * 5.0], 0.08);
    }
  }
  // doppia linea continua di mezzeria
  for (const z of [-0.11, 0.11]) kit.box('paint', '#ecebe4', 0, L, Y0 + 0.061, Y0 + 0.066, z - 0.06, z + 0.06);
  // travi prefabbricate a I e traversi
  for (const z of [-3.9, -1.3, 1.3, 3.9]) {
    kit.box('concrete', CONC2, sA - 1, sB + 1, -1.85, -0.36, z - 0.11, z + 0.11);
    kit.box('concrete', CONC2, sA - 1, sB + 1, -2.0, -1.85, z - 0.36, z + 0.36);
    kit.box('concrete', CONC2, sA - 1, sB + 1, -0.5, -0.36, z - 0.5, z + 0.5);
  }
  for (const s of [sA, ...piers, sB]) for (const ds of [-0.6, 0.6]) kit.box('concrete', CONC2, s + ds - 0.2, s + ds + 0.2, -1.7, -0.36, -3.9, 3.9);
  for (let k = 0; k < nSp; k++) kit.box('concrete', CONC2, sA + (k + 0.5) * span - 0.15, sA + (k + 0.5) * span + 0.15, -1.5, -0.36, -3.9, 3.9);
  // giunti di dilatazione (pettini d'acciaio sull'asfalto e sul cordolo)
  for (const s of [sA, ...piers, sB]) {
    kit.box('dark', '#303234', s - 0.16, s + 0.16, Y0 + 0.06, Y0 + 0.075, -4.3, 4.3);
    for (const sg of [-1, 1]) kit.box('dark', '#3c3e40', s - 0.1, s + 0.1, Y0 + 0.22, Y0 + 0.235, sg > 0 ? 4.3 : -5.3, sg > 0 ? 5.3 : -4.3);
  }

  // --- pile: pulvino rastremato su due fusti circolari, plinto, scogliera di protezione
  for (const s of piers) {
    sectionPrism(kit, 'concrete', CONC, [[-5.0, -2.0], [5.0, -2.0], [5.0, -2.6], [3.6, -3.5], [-3.6, -3.5], [-5.0, -2.6]], s - 0.95, s + 0.95);
    // appoggi in neoprene sotto le travi
    for (const z of [-3.9, -1.3, 1.3, 3.9]) for (const ds of [-0.55, 0.55]) kit.box('dark', '#2c2c2c', s + ds - 0.2, s + ds + 0.2, -2.0, -1.92, z - 0.25, z + 0.25);
    for (const z of [-2.6, 2.6]) {
      const gy = gAt(s, z);
      const g = new THREE.CylinderGeometry(0.9, 0.9, -3.5 - gy + 1.2, 24, 1, true);
      g.translate(s, (gy - 1.2 - 3.5) / 2, z);
      scaleUV(g, 1); kit.add('concrete', g, CONC);
      // segno della piena e muschio al piede
      const wl = Math.max(gy, B.water) + 0.9;
      const ring = new THREE.CylinderGeometry(0.905, 0.905, wl - gy + 0.3, 24, 1, true); ring.translate(s, (wl + gy - 0.3) / 2, z);
      kit.add('concrete', ring, '#7a7a66');
    }
    const gy = Math.min(gAt(s, -2.6), gAt(s, 2.6));
    kit.box('concrete', '#8f8d84', s - 1.6, s + 1.6, gy - 0.6, gy + 0.25, -4.2, 4.2);   // plinto che affiora
    // scogliera: massi attorno al plinto
    for (let k = 0; k < 26; k++) {
      const a = rand() * Math.PI * 2, rr = 2.2 + rand() * 2.8, ss = s + Math.cos(a) * rr * 0.6, zz = Math.sin(a) * (4.6 + rand() * 2.0);
      rock(kit, 'rock', ['#8c8981', '#a19d93', '#777570', '#b0aca1'][k % 4], ss, gAt(ss, zz) - 0.2, zz, 0.45 + rand() * 0.6, rand);
    }
    // collisioni: fusti (solo per chi sta sotto)
    for (const z of [-2.6, 2.6]) {
      const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; pts.push(fr.W(s + Math.cos(a) * 0.95, z + Math.sin(a) * 0.95)); }
      col.addPolygon(pts, -2, null, [-40, -1.2]);
    }
  }
  // detriti incastrati a monte delle pile (lato z < 0): tronchi portati dalla piena
  for (const s of piers) {
    const gy = gAt(s, -5.5);
    if (gy > B.water + 1.2) continue;
    for (let k = 0; k < 7; k++) {
      const len = 4 + rand() * 7, a = (rand() - 0.5) * 1.2, ss = s + (rand() - 0.5) * 3, zz = -4.6 - rand() * 2.5;
      const r = 0.12 + rand() * 0.22;
      const y = Math.max(gAt(ss, zz), B.water - 0.15) + r * 0.6 + k * 0.12;
      tube(kit, 'wood', ['#7d7064', '#8d8173', '#6a5f55'][k % 3], [ss - Math.cos(a) * len / 2, y, zz - Math.sin(a) * len / 2], [ss + Math.cos(a) * len / 2, y + (rand() - 0.5) * 0.6, zz + Math.sin(a) * len / 2], r, 7);
    }
  }

  // --- spalle: muro frontale, muri d'ala, bancone d'appoggio, scogliera sulla scarpata
  for (const [sF, dir] of [[sA, 1], [sB, -1]]) {
    const back = sF - dir * 7, fr0 = Math.min(sF, back), fr1 = Math.max(sF, back);
    const gF = Math.min(gAt(sF + dir * 1, 0), gAt(sF + dir * 1, 9.8));
    kit.box('concrete', CONC, Math.min(sF, sF - dir * 1.6), Math.max(sF, sF - dir * 1.6), gF - 1.5, -0.36, -6.0, 12.0);
    kit.box('concrete', CONC2, Math.min(sF, sF + dir * 0.6), Math.max(sF, sF + dir * 0.6), gF - 1.0, -2.0, -5.0, 5.0); // bancone
    for (const z of [-6.0, 11.4]) kit.box('concrete', CONC, fr0, fr1, gF - 1.5, 0.15, z, z + 0.6);
    // scogliera in massi sulla scarpata davanti alla spalla
    for (let k = 0; k < 60; k++) {
      const ss = sF + dir * (0.5 + rand() * 9), zz = -7 + rand() * 20;
      rock(kit, 'rock', ['#8e8a82', '#a29e95', '#7a7873', '#b7b3a8'][k % 4], ss, gAt(ss, zz) - 0.25, zz, 0.4 + rand() * 0.55, rand);
    }
    const P = (s, z) => fr.W(s, z), e0 = dir > 0 ? fr0 : fr0 - 2, e1 = dir > 0 ? fr1 + 2 : fr1;
    col.addPolygon([P(e0, -6.0), P(e1, -6.0), P(e1, 12.0), P(e0, 12.0)], -0.5, null, [-40, -0.9]);
  }

  // --- guardrail "bordo ponte": montanti con saetta, nastro a doppia onda, corrimano superiore
  for (const sg of [-1, 1]) {
    const z = sg * 4.62, zb = sg * 5.15;
    for (let s = 0.6; s < L; s += 1.5) {
      kit.box('metal', GALV, s - 0.05, s + 0.05, 0.22, 1.24, z - 0.05, z + 0.05);
      strut(kit, 'metal', GALV, [s, 0.24, zb], [s, 0.95, z + sg * 0.05], 0.05, 0.06);       // saetta verso il bordo
      kit.box('metal', '#8f969a', s - 0.08, s + 0.08, 0.22, 0.25, z - 0.08, zb + 0.06);      // piastra di base
    }
    kit.box('metal', GALV, 0, L, 0.55, 0.88, z - sg * 0.12, z - sg * 0.06);                  // nastro (faccia)
    kit.box('metal', '#b4babd', 0, L, 0.62, 0.66, z - sg * 0.16, z - sg * 0.12);              // onda
    kit.box('metal', '#b4babd', 0, L, 0.77, 0.81, z - sg * 0.16, z - sg * 0.12);
    kit.box('metal', GALV, 0, L, 1.12, 1.24, z - 0.06, z + 0.06);                              // corrimano
    kit.box('metal', GALV, 0, L, 0.32, 0.4, z - sg * 0.1, z - sg * 0.04);                      // corrente basso
    // catarifrangenti sul nastro
    for (let s = 2; s < L; s += 6) kit.box('led', sg > 0 ? '#ffffff' : '#ff9a30', s - 0.04, s + 0.04, 0.68, 0.76, z - sg * 0.17, z - sg * 0.16);
    const P = (s, zz) => fr.W(s, zz);
    col.addPolygon([P(0, z - 0.2), P(L, z - 0.2), P(L, z + 0.2), P(0, z + 0.2)], 1.25, null, [-1.5, 4]);
  }

  // --- passerella ciclopedonale (z da 8.3 a 11.3), appesa a mensole d'acciaio sotto la veletta
  const zc = 9.8, z0 = 8.3, z1 = 11.3;
  const pA = sA - 6, pB = sB + 6, low = -0.28;
  const py = (s) => { const t = Math.min(1, Math.max(0, Math.min(s - pA, pB - s) / 14)); return low * t * t * (3 - 2 * t); };
  sweep(kit, 'asphalt', '#6e6d6a', pA, pB, z0, z1, (s) => py(s) - 0.12, (s) => py(s), 2, 5);     // piano in asfalto
  sweep(kit, 'corten', CORT, pA, pB, z0 - 0.06, z0 + 0.02, (s) => py(s) - 0.62, (s) => py(s) + 0.1, 2, 2); // fasce di bordo
  sweep(kit, 'corten', CORT, pA, pB, z1 - 0.02, z1 + 0.06, (s) => py(s) - 0.62, (s) => py(s) + 0.1, 2, 2);
  sweep(kit, 'corten', '#7a4426', sA - 2, sB + 2, 8.9, 10.7, (s) => py(s) - 1.15, (s) => py(s) - 0.12, 4, 2); // cassone
  // mezzeria tratteggiata e simbolo della bici agli imbocchi
  for (let s = pA + 2; s < pB - 2; s += 3) sweep(kit, 'paint', '#e8e6de', s, s + 1.5, zc - 0.05, zc + 0.05, (q) => py(q) + 0.002, (q) => py(q) + 0.006, 1.5, 1);
  // mensole ogni 8 m: correnti orizzontali e puntoni dalla trave di bordo del ponte
  for (let s = sA + 2; s < sB - 1; s += 8) {
    strut(kit, 'metal', STEEL, [s, -0.6, 5.56], [s, py(s) - 0.62, 8.95], 0.16, 0.22);
    strut(kit, 'metal', STEEL, [s, -1.75, 5.56], [s, py(s) - 1.1, 8.95], 0.14, 0.18);
    kit.box('metal', STEEL, s - 0.2, s + 0.2, -1.85, -0.5, 5.56, 5.7); // piastra di ancoraggio
  }
  // parapetti: piatti in corten, nove funi d'acciaio, corrimano zincato tubolare
  for (const z of [z0 - 0.02, z1 + 0.02]) {
    for (let s = pA; s <= pB; s += 1.8) {
      const y = py(s);
      kit.box('corten', CORT, s - 0.08, s + 0.08, y + 0.1, y + 1.18, z - 0.015, z + 0.015);
    }
    for (let k = 0; k < 9; k++) {
      const yc = 0.17 + k * 0.105;
      sweep(kit, 'metal', '#c5cacc', pA, pB, z - 0.006, z + 0.006, (s) => py(s) + yc - 0.006, (s) => py(s) + yc + 0.006, 6, 1);
    }
    sweep(kit, 'metal', '#c9ced0', pA, pB, z - 0.03, z + 0.03, (s) => py(s) + 1.16, (s) => py(s) + 1.22, 3, 1);
    // strip LED sotto il corrimano, rivolta al piano
    for (let s = pA + 3; s < pB - 2; s += 6) kit.box('led', '#ffffff', s - 0.3, s + 0.3, py(s) + 1.1, py(s) + 1.13, z - 0.015 * Math.sign(zc - z), z + 0.015 * Math.sign(zc - z));
    const P = (s, zz) => fr.W(s, zz);
    col.addPolygon([P(pA, z - 0.15), P(pB, z - 0.15), P(pB, z + 0.15), P(pA, z + 0.15)], 1.2, null, [-1.6, 4]);
  }
  // chiusure tra guardrail e passerella sopra la scarpata
  for (const s of [sA - 3, sB + 3]) {
    kit.box('metal', GALV, s - 0.04, s + 0.04, 0.2, 1.1, 4.8, 8.2);
    col.addPolygon([fr.W(s - 0.15, 4.6), fr.W(s + 0.15, 4.6), fr.W(s + 0.15, 8.3), fr.W(s - 0.15, 8.3)], 1.1, null, [-1.5, 4]);
  }
  // lampione a disco all'imbocco sud-ovest
  {
    const s = pA + 1.2, z = z1 + 0.6;
    tube(kit, 'metal', '#3d4244', [s, 0, z], [s, 4.6, z], 0.07, 10);
    strut(kit, 'metal', '#3d4244', [s, 4.55, z], [s, 4.55, z - 0.9], 0.05, 0.05);
    const disc = new THREE.CylinderGeometry(0.34, 0.34, 0.07, 24); disc.translate(s, 4.5, z - 1.0); kit.add('metal', disc, '#2f3334');
    const lens = new THREE.CylinderGeometry(0.29, 0.29, 0.01, 24); lens.translate(s, 4.46, z - 1.0); kit.add('led', lens, '#ffffff');
  }

  // --- cartelli: nome del fiume all'imbocco e cippo chilometrico
  const riverSign = new THREE.MeshStandardMaterial({ map: signTex([{ t: 'FIUME', size: 44 }, { t: 'BRENTA', size: 78 }], { bg: '#6b3d22', fg: '#ffffff', border: '#ffffff' }), roughness: 0.6 });
  const kmSign = new THREE.MeshStandardMaterial({ map: signTex([{ t: 'S.S. 53', size: 46 }, { t: '111/17', size: 64 }], { bg: '#ffffff', fg: '#111111', border: '#111111', w: 256, h: 256 }), roughness: 0.6 });
  const signs = [];
  for (const [s, z, face, mat, w, h] of [[sA - 9, -6.6, 0, riverSign, 1.6, 0.8], [sB + 9, 6.0, Math.PI, riverSign, 1.6, 0.8], [sB + 14, 6.0, Math.PI, kmSign, 0.5, 0.5]]) {
    tube(kit, 'metal', GALV, [s, 0, z], [s, 2.3 + h / 2, z], 0.04, 8);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const [X, Z] = fr.W(s, z);
    pl.position.set(X, 2.2, Z);
    pl.rotation.y = Math.atan2(-fr.tx, fr.ty) + face; // di fronte a chi arriva
    signs.push(pl);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: 0.6 }));
    back.position.copy(pl.position); back.rotation.y = pl.rotation.y + Math.PI; signs.push(back);
  }
  for (const m of signs) { m.castShadow = true; E.bridge.bake(m, scene); }

  kit.build(scene, mats);
  // impalcati calpestabili
  DECKS.push({ fr, s0: -1, s1: L + 1, z0: -5.3, z1: 5.3, y: () => Y0 });
  DECKS.push({ fr, s0: pA, s1: pB, z0: z0 - 0.1, z1: z1 + 0.1, y: py });
  // i sentieri della passerella fuori dalla valle: nastro normale dopo la rampa
  ctx.world.passerella = { fr, sA, sB, pA, pB };
  ctx.roadBridge = { fr, sA, sB, piers, span };
}

// ---------------------------------------------------------------- viadotto ferroviario ad archi (1877)
function buildRailViaduct(ctx) {
  const { scene, col, mats } = ctx;
  // asse a metà tra i due binari OSM
  const fr = frame([-1621.95, -820.5], [-1341.25, -666.1]);
  const kit = new Kit(); kit.base = fr.m;
  const rand = mulberry(1877);
  const gAt = (s, z) => terrainH(...fr.P(s, z));
  // passo degli archi scelto perché i due sentieri della golena passino in mezzo a un'arcata
  const sc = 71.9, MOD = 13.04, PIER = 2.4, SPAN = MOD - PIER;
  const prof = (s) => Math.min(gAt(s, -5), gAt(s, 0), gAt(s, 5));
  let sA = 0, sB = fr.L;
  for (let s = 0; s < fr.L; s += 0.5) if (prof(s) < -0.4) { sA = s; break; }
  for (let s = fr.L; s > 0; s -= 0.5) if (prof(s) < -0.4) { sB = s; break; }
  const k0 = Math.floor((sA - (sc - MOD / 2)) / MOD), k1 = Math.ceil((sB - (sc - MOD / 2)) / MOD);
  const piers = []; for (let k = k0; k <= k1; k++) piers.push(sc - MOD / 2 + k * MOD);
  const S0 = piers[0] - 8, S1 = piers[piers.length - 1] + 8;
  const YS = -4.2, YC = -1.0, rise = YC - YS, R = (SPAN * SPAN / 4 + rise * rise) / (2 * rise), ang = Math.asin(SPAN / 2 / R);
  const YF = -12, HW = 5.0;
  const BRICK = '#c98d6a', STONE = '#d2c8b6';
  // prospetto: un unico poligono con gli archi ritagliati in basso, estruso sulla larghezza
  const outline = [[S0, 0], [S1, 0], [S1, YF]];
  for (let k = piers.length - 1; k >= 1; k--) {
    const pr = piers[k] - PIER / 2, pl = piers[k - 1] + PIER / 2, mid = (pr + pl) / 2, cy = YC - R;
    outline.push([pr, YF], [pr, YS]);
    for (let q = 1; q < 24; q++) { const a = -ang + (2 * ang * q) / 24; outline.push([mid + R * Math.sin(-a), cy + R * Math.cos(a)]); }
    outline.push([pl, YS], [pl, YF]);
  }
  outline.push([S0, YF]);
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.ExtrudeGeometry(shape, { depth: HW * 2, bevelEnabled: false, curveSegments: 1 });
  body.translate(0, 0, -HW); scaleUV(body, 1 / 1.6);
  kit.add('brick', body, BRICK);
  // ghiere degli archi in pietra, sporgenti dalle due facce
  for (let k = 1; k < piers.length; k++) {
    const pr = piers[k] - PIER / 2, pl = piers[k - 1] + PIER / 2, mid = (pr + pl) / 2, cy = YC - R;
    const ring = [];
    for (let q = 0; q <= 24; q++) { const a = -ang + (2 * ang * q) / 24; ring.push([mid + R * Math.sin(a), cy + R * Math.cos(a)]); }
    for (let q = 24; q >= 0; q--) { const a = -ang + (2 * ang * q) / 24; ring.push([mid + (R + 0.62) * Math.sin(a), cy + (R + 0.62) * Math.cos(a)]); }
    for (const [za, zb] of [[-HW - 0.08, -HW + 0.02], [HW - 0.02, HW + 0.08]]) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))), { depth: zb - za, bevelEnabled: false, curveSegments: 1 });
      g.translate(0, 0, za); scaleUV(g, 1 / 2); kit.add('bstone', g, STONE);
      // chiave di volta
      kit.box('bstone', '#d8cfbe', mid - 0.32, mid + 0.32, YC - 0.05, YC + 0.78, za - 0.04, zb + 0.04);
    }
    // imposte in pietra
    for (const s of [pr, pl]) for (const sg of [-1, 1]) kit.box('bstone', STONE, s - 0.35, s + 0.35, YS - 0.35, YS, sg * HW - 0.12, sg * HW + 0.12);
  }
  // pile intermedie: rostri triangolari in pietra a monte e a valle, con cappello
  for (let k = 1; k < piers.length - 1; k++) {
    const s = piers[k], gy = Math.min(gAt(s, -6.5), gAt(s, 6.5), gAt(s, 0));
    for (const sg of [-1, 1]) {
      planPrism(kit, 'bstone', '#c4baa6', [[s - PIER / 2, sg * HW], [s + PIER / 2, sg * HW], [s, sg * (HW + 1.7)]].map(([a, b]) => [a, b]), gy - 1.5, YS - 0.6);
      const capPts = [[s - PIER / 2 - 0.1, sg * HW], [s + PIER / 2 + 0.1, sg * HW], [s, sg * (HW + 1.85)]];
      planPrism(kit, 'bstone', '#d6ccb8', capPts, YS - 0.6, YS - 0.4);
      // cappello a piramide
      const g = new THREE.ConeGeometry(1.0, 1.1, 3); g.rotateY(sg > 0 ? 0 : Math.PI);
      g.scale(1.2, 1, 1); g.translate(s, YS + 0.15, sg * (HW + 0.55)); kit.add('bstone', g, '#cbc1ad');
    }
    // fondazione e massi della scogliera
    kit.box('concrete', '#8e8b82', s - 1.8, s + 1.8, gy - 0.8, gy + 0.2, -HW - 2.2, HW + 2.2);
    for (let q = 0; q < 14; q++) { const ss = s + (rand() - 0.5) * 5, zz = (rand() < 0.5 ? -1 : 1) * (HW + 1 + rand() * 3); rock(kit, 'rock', ['#8c8981', '#a19d93', '#777570'][q % 3], ss, gAt(ss, zz) - 0.2, zz, 0.4 + rand() * 0.5, rand); }
    const P = (a, b) => fr.W(a, b);
    col.addPolygon([P(s - PIER / 2, -HW - 1.7), P(s + PIER / 2, -HW - 1.7), P(s + PIER / 2, HW + 1.7), P(s - PIER / 2, HW + 1.7)], YS, null, [-40, -1.2]);
  }
  // spalle in pietra con lesene
  for (const [s, dir] of [[piers[0], -1], [piers[piers.length - 1], 1]]) {
    const a = s + dir * PIER / 2;
    for (const sg of [-1, 1]) kit.box('bstone', '#c9bfab', Math.min(a, a + dir * 1.4), Math.max(a, a + dir * 1.4), YF + 6, -0.4, sg * HW - 0.18, sg * HW + 0.18);
    const P = (q, z) => fr.W(q, z), e0 = Math.min(a, a + dir * 8), e1 = Math.max(a, a + dir * 8);
    col.addPolygon([P(e0, -HW - 0.2), P(e1, -HW - 0.2), P(e1, HW + 0.2), P(e0, HW + 0.2)], -0.5, null, [-40, -1.2]);
  }
  // cornicione, parapetti in mattoni con copertina in pietra, gocciolatoi
  for (const sg of [-1, 1]) {
    kit.box('bstone', STONE, S0, S1, -0.62, -0.3, sg * HW - 0.18, sg * HW + 0.18);
    kit.box('bstone', '#bfb5a2', S0, S1, -0.75, -0.62, sg * HW - 0.1, sg * HW + 0.1);
    kit.box('brick', '#b97e5e', S0, S1, -0.3, 1.0, sg > 0 ? HW - 0.45 : -HW, sg > 0 ? HW : -HW + 0.45);
    kit.box('bstone', '#d9d1c2', S0, S1, 1.0, 1.12, sg > 0 ? HW - 0.52 : -HW - 0.06, sg > 0 ? HW + 0.06 : -HW + 0.52);
    for (let k = 1; k < piers.length; k++) { const m = (piers[k] + piers[k - 1]) / 2; tube(kit, 'dark', '#3a3a38', [m, -0.5, sg * (HW + 0.05)], [m, -0.5, sg * (HW + 0.45)], 0.06, 8); }
    const P = (q, z) => fr.W(q, z), zi = sg * (HW - 0.25);
    col.addPolygon([P(S0, zi - 0.25), P(S1, zi - 0.25), P(S1, zi + 0.25), P(S0, zi + 0.25)], 1.1, null, [-1.5, 4]);
  }
  // armamento: traversine in cemento e rotaie, oltre i capi per qualche decina di metri
  const R0 = S0 - 40, R1 = S1 + 40;
  for (const zt of [-1.85, 1.85]) {
    for (let s = R0; s < R1; s += 0.62) kit.box('concrete', '#a3a098', s - 0.13, s + 0.13, 0.1, 0.27, zt - 1.3, zt + 1.3);
    for (const zr of [zt - 0.75, zt + 0.75]) {
      kit.box('metal', '#5d5047', R0, R1, 0.27, 0.42, zr - 0.035, zr + 0.035);
      kit.box('metal', '#9aa0a3', R0, R1, 0.42, 0.44, zr - 0.03, zr + 0.03); // fungo lucidato dalle ruote
    }
  }
  // pali della linea aerea (TE) con mensole e fili
  const masts = [];
  for (let s = R0 + 10; s < R1; s += 50) masts.push(s);
  for (const s of masts) for (const sg of [-1, 1]) {
    const z = sg * (HW + 0.35);
    kit.box('metal', '#6f7376', s - 0.12, s + 0.12, s > S0 && s < S1 ? -0.6 : 0, 7.2, z - 0.1, z + 0.1);
    kit.box('metal', '#6f7376', s - 0.03, s + 0.03, s > S0 && s < S1 ? -0.6 : 0, 7.2, z - 0.16, z + 0.16);
    strut(kit, 'metal', '#7b7f82', [s, 6.6, z], [s, 6.6, sg * 1.85 - sg * 0.3], 0.07, 0.07);
    strut(kit, 'metal', '#7b7f82', [s, 5.5, z], [s, 6.6, sg * 1.85], 0.05, 0.05);
    kit.box('dark', '#5a4a3a', s - 0.06, s + 0.06, 6.35, 6.6, sg * 1.85 - 0.06, sg * 1.85 + 0.06); // isolatore
  }
  for (const zt of [-1.85, 1.85]) {
    kit.box('dark', '#4a3c30', R0, R1, 5.48, 5.5, zt - 0.01, zt + 0.01);   // filo di contatto
    kit.box('dark', '#4a3c30', R0, R1, 6.4, 6.42, zt - 0.01, zt + 0.01);   // fune portante
    for (let s = R0 + 5; s < R1; s += 10) kit.box('dark', '#4a3c30', s - 0.005, s + 0.005, 5.5, 6.4, zt - 0.005, zt + 0.005); // pendini
  }
  kit.build(scene, mats);
  DECKS.push({ fr, s0: S0, s1: S1, z0: -HW + 0.5, z1: HW - 0.5, y: () => 0 });
  ctx.railBridge = { fr, piers, S0, S1 };
}

// ---------------------------------------------------------------- linea elettrica che attraversa il fiume
function buildPowerLine(ctx) {
  const { scene, col, mats, roadBridge } = ctx;
  if (!roadBridge) return;
  const fr = roadBridge.fr, kit = new Kit();
  const free = (s, z) => { const [x, y] = fr.P(s, z); return !col.polyAt(x, -y) ? [x, y] : null; };
  // un traliccio vicino all'imbocco sud-ovest della passerella, l'altro oltre il fiume
  const pick = (s, z) => { for (let d = 0; d < 40; d += 3) for (const q of [z + d, z - d]) { const p = free(s, q); if (p && cellAt(p[0], p[1]) !== WAT) return p; } return fr.P(s, z); };
  const P1 = pick(-8, 28), P2 = pick(fr.L + 30, 64);
  const H = 32, top = (p) => [p[0], p[1], terrainH(p[0], p[1])];
  const towers = [top(P1), top(P2)];
  const dx = P2[0] - P1[0], dy = P2[1] - P1[1], dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl; // direzione della linea
  const arm = (t, k) => { const [x, y, g] = t; const ex = -uy, ey = ux; return [x + ex * k.o, g + k.h, y + ey * k.o]; };
  const ARMS = [{ o: -6.5, h: H - 7 }, { o: 6.5, h: H - 7 }, { o: -4.8, h: H - 12 }, { o: 4.8, h: H - 12 }, { o: 0, h: H + 0.5 }];
  const STL = '#80878a';
  const W3 = (x, y, z) => [x, y, -z];
  for (const [x, y, g] of towers) {
    // quattro montanti rastremati, correnti e croci di sant'Andrea
    const base = 3.2, tp = 0.9, lev = [0, 6, 12, 18, 23, 27, H];
    const corner = (h, cx, cy) => { const w = base + (tp - base) * Math.min(1, h / (H - 5)); return [x + cx * w, g + h, y + cy * w]; };
    const C4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [cx, cy] of C4) for (let k = 1; k < lev.length; k++) strut(kit, 'metal', STL, W3(...corner(lev[k - 1], cx, cy)), W3(...corner(lev[k], cx, cy)), 0.16);
    for (let k = 0; k < lev.length; k++) for (let e = 0; e < 4; e++) {
      const a = C4[e], b = C4[(e + 1) % 4];
      strut(kit, 'metal', STL, W3(...corner(lev[k], ...a)), W3(...corner(lev[k], ...b)), 0.08);
      if (k > 0) {
        strut(kit, 'metal', STL, W3(...corner(lev[k - 1], ...a)), W3(...corner(lev[k], ...b)), 0.06);
        strut(kit, 'metal', STL, W3(...corner(lev[k - 1], ...b)), W3(...corner(lev[k], ...a)), 0.06);
      }
    }
    // mensole delle fasi
    for (const k of ARMS.slice(0, 4)) {
      const t = arm([x, y, g], k), r = arm([x, y, g], { o: Math.sign(k.o) * 1.0, h: k.h });
      strut(kit, 'metal', STL, W3(...r), W3(...t), 0.12);
      strut(kit, 'metal', STL, W3(r[0], r[1] + 2, r[2]), W3(...t), 0.08);
      // catena di isolatori
      for (let q = 0; q < 8; q++) { const d = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10); d.translate(t[0], t[1] - 0.3 - q * 0.17, -t[2]); kit.add('glass', d, '#5f7f86'); }
    }
    // cartello di pericolo sul traliccio
    kit.box('matte', '#f2c21c', x - 0.25, x + 0.25, g + 2.6, g + 3.0, -y - base - 0.01, -y - base + 0.01);
    // basamenti
    for (const [cx, cy] of C4) { const g2 = new THREE.BoxGeometry(0.9, 0.5, 0.9); g2.translate(x + cx * base, g + 0.15, -(y + cy * base)); kit.add('concrete', g2, '#a9a69e'); }
    col.addPolygon([[x - base, -y - base], [x + base, -y - base], [x + base, -y + base], [x - base, -y + base]], H, null, [g - 2, g + H]);
  }
  // conduttori: catenarie campionate
  for (const k of ARMS) {
    const a = arm(towers[0], k), b = arm(towers[1], k), sag = k.o === 0 ? 7 : 10;
    const p0 = k.o === 0 ? a : [a[0], a[1] - 1.65, a[2]], p1 = k.o === 0 ? b : [b[0], b[1] - 1.65, b[2]];
    let prev = null;
    for (let q = 0; q <= 40; q++) {
      const t = q / 40, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[2] + (p1[2] - p0[2]) * t, h = p0[1] + (p1[1] - p0[1]) * t - sag * 4 * t * (1 - t);
      const pt = W3(x, h, y);
      if (prev) strut(kit, 'dark', '#2d2f30', prev, pt, 0.035);
      prev = pt;
    }
  }
  kit.build(scene, mats);
}

// ---------------------------------------------------------------- greto: tronchi, massi, cartelli, focolare, staccionate
function buildGreto(ctx) {
  const { scene, col, mats, roadBridge, railBridge } = ctx;
  const rand = mulberry(8);
  const kit = new Kit();
  const W3 = (x, y, z) => [x, y, -z];
  const { nx, ny } = B;
  // celle candidate
  const cand = { shore: [], bar: [], cut: [], wood: [] };
  for (let i = 2; i < ny - 2; i += 2) for (let j = 2; j < nx - 2; j += 2) {
    const c = cls(i, j); if (!c) continue;
    const x = B.x0 + j * B.cell, y = B.y1 - i * B.cell;
    let nearW = false, nearSoil = false;
    for (let d = -3; d <= 3 && !(nearW && nearSoil); d++) for (const [a, b] of [[i + d, j], [i, j + d]]) { if (a < 0 || b < 0 || a >= ny || b >= nx) continue; const q = cls(a, b); if (q === WAT) nearW = true; if (q === WOOD || q === MEAD) nearSoil = true; }
    if (c === GRAV && nearW) cand.shore.push([x, y]);
    else if (c === GRAV) cand.bar.push([x, y]);
    if (c === GRAV && nearSoil) cand.cut.push([x, y]);
    if (c === WOOD && nearW) cand.wood.push([x, y]);
  }
  const pickN = (list, n) => { const out = []; for (let k = 0; k < n && list.length; k++) out.push(list[(rand() * list.length) | 0]); return out; };
  const nearBridge = (x, y) => {
    for (const br of [roadBridge, railBridge]) { if (!br) continue; const [s, o] = br.fr.proj(x, y); if (s > -5 && s < br.fr.L + 5 && Math.abs(o - 3) < 13) return true; }
    return false;
  };
  const WOODC = ['#9a8f80', '#a89d8d', '#8a7f72', '#b7ad9c', '#7a6e62'];
  // tronchi sbiancati portati dalle piene, sulle rive e sulle barre
  const log = (x, y, len, r, a, colr) => {
    const g0 = terrainH(x, y), c = Math.cos(a), s = Math.sin(a);
    const xa = x - c * len / 2, ya = y - s * len / 2, xb = x + c * len / 2, yb = y + s * len / 2;
    const ha = Math.max(terrainH(xa, ya), B.water - 0.1) + r * 0.7, hb = Math.max(terrainH(xb, yb), B.water - 0.1) + r * 0.7;
    tube(kit, 'wood', colr, W3(xa, ha, ya), W3(xb, hb, yb), r, 8);
    // monconi dei rami
    for (let q = 0; q < 3; q++) {
      const t = 0.2 + rand() * 0.7, px = xa + (xb - xa) * t, py = ya + (yb - ya) * t, ph = ha + (hb - ha) * t, b = a + (rand() < 0.5 ? 1 : -1) * (0.5 + rand() * 0.6);
      tube(kit, 'wood', colr, W3(px, ph, py), W3(px + Math.cos(b) * (0.6 + rand()), ph + 0.2 + rand() * 0.5, py + Math.sin(b) * (0.6 + rand())), r * 0.35, 6);
    }
    return g0;
  };
  for (const [x, y] of pickN(cand.shore, 90)) { if (nearBridge(x, y)) continue; log(x + (rand() - 0.5) * 2, y + (rand() - 0.5) * 2, 2 + rand() * 6, 0.08 + rand() * 0.2, rand() * Math.PI, WOODC[(rand() * WOODC.length) | 0]); }
  for (const [x, y] of pickN(cand.bar, 40)) { if (nearBridge(x, y)) continue; log(x, y, 1.5 + rand() * 4, 0.06 + rand() * 0.14, rand() * Math.PI, WOODC[(rand() * WOODC.length) | 0]); }
  // alberi interi spiaggiati, con la zolla delle radici
  for (const [x, y] of pickN(cand.shore, 14)) {
    if (nearBridge(x, y)) continue;
    const a = rand() * Math.PI, len = 9 + rand() * 8, r = 0.28 + rand() * 0.2, colr = WOODC[(rand() * WOODC.length) | 0];
    const g0 = log(x, y, len, r, a, colr);
    const rx = x - Math.cos(a) * len / 2, ry = y - Math.sin(a) * len / 2;
    const plate = new THREE.CylinderGeometry(1.4 + rand() * 0.6, 1.0, 0.45, 9);
    plate.rotateZ(Math.PI / 2); plate.rotateY(a); plate.translate(rx, g0 + 1.0, -ry);
    kit.add('wood', plate, '#6b5a48');
    for (let q = 0; q < 9; q++) { const b = rand() * 6.28; tube(kit, 'wood', '#5e5042', W3(rx, g0 + 1.0, ry), W3(rx + Math.cos(b) * 0.4 - Math.cos(a) * 0.6, g0 + 1.0 + Math.sin(b) * 1.6, ry - Math.sin(a) * 0.6 + Math.cos(b) * 1.3), 0.06, 5); }
    for (let q = 0; q < 5; q++) { const t = 0.55 + rand() * 0.4, px = rx + Math.cos(a) * len * t, py = ry + Math.sin(a) * len * t, b = a + (rand() - 0.5) * 2.2; tube(kit, 'wood', colr, W3(px, g0 + r, py), W3(px + Math.cos(b) * 3, g0 + 0.5 + rand() * 2, py + Math.sin(b) * 3), r * 0.35, 6); }
  }
  // massi alla base delle sponde erose e sparsi sulle barre
  const ROCK = ['#a8a398', '#bdb8ac', '#8f8b83', '#cfc9bc', '#7d7a74'];
  for (const [x, y] of pickN(cand.cut, 160)) { if (nearBridge(x, y)) continue; const xx = x + (rand() - 0.5) * 2, yy = y + (rand() - 0.5) * 2; rock(kit, 'rock', ROCK[(rand() * 5) | 0], xx, terrainH(xx, yy) - 0.15, -yy, 0.3 + rand() * 0.7, rand); }
  for (const [x, y] of pickN(cand.bar, 120)) { if (nearBridge(x, y)) continue; rock(kit, 'rock', ROCK[(rand() * 5) | 0], x, terrainH(x, y) - 0.1, -y, 0.15 + rand() * 0.35, rand); }

  // focolare sotto il ponte stradale, sul lato asciutto
  if (roadBridge) {
    const { fr, piers } = roadBridge;
    let spot = null;
    find: for (const s of piers) for (const z of [8, 12, -8]) {
      const [x, y] = fr.P(s + 12, z);
      if (cellAt(x, y) === GRAV && terrainH(x, y) > B.water + 0.8) { spot = [x, y]; break find; }
    }
    if (spot) {
      const [x, y] = spot, g = terrainH(x, y);
      for (let q = 0; q < 11; q++) { const a = q / 11 * 6.28; rock(kit, 'rock', '#8a857c', x + Math.cos(a) * 0.75, g - 0.05, -(y + Math.sin(a) * 0.75), 0.18 + rand() * 0.06, rand); }
      const ash = new THREE.CircleGeometry(0.6, 16); ash.rotateX(-Math.PI / 2); ash.translate(x, g + 0.03, -y); kit.add('matte', ash, '#2b2826');
      for (let q = 0; q < 4; q++) { const a = rand() * 6.28; tube(kit, 'wood', '#1e1a17', [x - Math.cos(a) * 0.5, g + 0.08, -(y - Math.sin(a) * 0.5)], [x + Math.cos(a) * 0.5, g + 0.12, -(y + Math.sin(a) * 0.5)], 0.05, 6); }
      // un paio di casse di legno come sedili e una bottiglia
      for (const [ox, oy] of [[1.8, 0.4], [-1.2, 1.6]]) { const b = new THREE.BoxGeometry(0.5, 0.35, 0.4); b.rotateY(rand()); b.translate(x + ox, terrainH(x + ox, y + oy) + 0.17, -(y + oy)); kit.add('wood', b, '#8a6a46'); }
      const bt = new THREE.CylinderGeometry(0.035, 0.04, 0.28, 8); bt.rotateZ(1.4); bt.translate(x + 0.9, g + 0.05, -(y - 1.0)); kit.add('glass', bt, '#3d6b3a');
    }
    // pneumatico mezzo sepolto e un altro incastrato tra i sassi
    for (const [x, y] of pickN(cand.shore, 3)) { const t = new THREE.TorusGeometry(0.33, 0.12, 8, 18); t.rotateX(1.2 + rand() * 0.3); t.rotateY(rand() * 6); t.translate(x, terrainH(x, y) + 0.12, -y); kit.add('matte', t, '#1c1c1c'); }
  }

  // cartelli: divieto di balneazione e pericolo di piena improvvisa, sui sentieri che scendono al greto
  const ban = new THREE.MeshStandardMaterial({
    map: signTex([{ t: 'DIVIETO', size: 52 }, { t: 'DI BALNEAZIONE', size: 40 }], {
      icon: (g, w, h) => { g.strokeStyle = '#c8201e'; g.lineWidth = 14; g.beginPath(); g.arc(h * 0.5 + 10, h / 2, h * 0.34, 0, 7); g.stroke(); g.fillStyle = '#1a3d7a'; g.beginPath(); g.arc(h * 0.5 + 10, h / 2 - 22, 13, 0, 7); g.fill(); g.fillRect(h * 0.5 - 30, h / 2 + 2, 70, 12); g.beginPath(); g.moveTo(h * 0.5 + 10 - 60, h / 2 + 60); g.lineTo(h * 0.5 + 10 + 60, h / 2 - 60); g.stroke(); },
    }), roughness: 0.6,
  });
  const flood = new THREE.MeshStandardMaterial({
    map: signTex([{ t: 'ATTENZIONE', size: 46 }, { t: 'IL LIVELLO DEL FIUME', size: 28 }, { t: 'PUÒ ALZARSI', size: 28 }, { t: 'IMPROVVISAMENTE', size: 28 }], {
      bg: '#f4cf1e', border: '#111111', icon: (g, w, h) => { g.fillStyle = '#111'; g.beginPath(); g.moveTo(h * 0.5 + 10, 40); g.lineTo(h * 0.5 + 10 + 90, h - 40); g.lineTo(h * 0.5 + 10 - 90, h - 40); g.closePath(); g.fill(); g.fillStyle = '#f4cf1e'; g.font = 'bold 110px Arial'; g.textAlign = 'center'; g.fillText('!', h * 0.5 + 10, h * 0.62); },
    }), roughness: 0.6,
  });
  const signs = [];
  const roads = ctx.world.map.roads.filter((r) => r.brenta);
  const spots = [];
  for (const r of roads) {
    // dove il sentiero scende sotto la golena verso il letto attivo
    for (let k = 1; k < r.pts.length; k++) {
      const [x, y] = r.pts[k], h = terrainH(x, y), [px, py] = r.pts[k - 1], hp = terrainH(px, py);
      if (hp > B.golena - 0.6 && h < B.golena - 1.0 && spots.every((q) => Math.hypot(q[0] - x, q[1] - y) > 90)) spots.push([px, py, Math.atan2(y - py, x - px), r.w]);
    }
  }
  if (roadBridge) { const [x, y] = roadBridge.fr.P(roadBridge.sA + 14, 16); spots.push([x, y, Math.atan2(-roadBridge.fr.ty, -roadBridge.fr.tx), 3]); }
  spots.slice(0, 7).forEach(([x, y, a, w], k) => {
    const nx = -Math.sin(a), ny = Math.cos(a), sx = x + nx * (w / 2 + 0.8), sy = y + ny * (w / 2 + 0.8), g = terrainH(sx, sy);
    tube(kit, 'metal', '#9da3a6', W3(sx, g - 0.3, sy), W3(sx, g + 2.4, sy), 0.035, 8);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), k % 2 ? flood : ban);
    pl.position.set(sx, g + 2.05, -sy); pl.rotation.y = Math.atan2(-Math.cos(a), Math.sin(a)); signs.push(pl);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshStandardMaterial({ color: '#8d9396', roughness: 0.6 }));
    back.position.copy(pl.position); back.rotation.y = pl.rotation.y + Math.PI; signs.push(back);
  });
  for (const m of signs) { m.castShadow = true; E.bridge.bake(m, scene); }

  // staccionata color corten lungo la rampa ciclabile che scende in golena all'imbocco sud-ovest
  const ramp = ctx.world.map.roads.find((r) => r.brenta && r.pts.some((p) => Math.hypot(p[0] + 1947.6, p[1] + 482.9) < 1));
  if (ramp) {
    for (const sg of [-1, 1]) for (let k = 1; k < ramp.pts.length; k++) {
      const a = ramp.pts[k - 1], c = ramp.pts[k], L = Math.hypot(c[0] - a[0], c[1] - a[1]), tx = (c[0] - a[0]) / L, ty = (c[1] - a[1]) / L;
      const off = sg * (ramp.w / 2 + 0.5);
      let prev = null;
      for (let d = 0; d <= L; d += 2) {
        const x = a[0] + tx * d - ty * off, y = a[1] + ty * d + tx * off, g = terrainH(x, y);
        kit.box('corten', '#8a4b2a', x - 0.06, x + 0.06, g - 0.2, g + 1.05, -y - 0.06, -y + 0.06);
        if (prev) for (const hh of [0.45, 0.95]) strut(kit, 'corten', '#7f4527', W3(prev[0], prev[2] + hh, prev[1]), W3(x, g + hh, y), 0.05, 0.09);
        prev = [x, y, g];
      }
    }
  }

  // altare della storia: abbassato con il luogo (world.js lo costruisce in places.greto.pos)
  kit.build(scene, mats);
}
