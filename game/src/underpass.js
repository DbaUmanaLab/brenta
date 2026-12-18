// Sottopassi ferroviari (strade OSM con layer -1 / tunnel che passano sotto la ferrovia).
// Il mondo è piatto (y = 0): qui si scava una trincea vera. Il terreno ha un buco, la carreggiata scende in rampa
// fino a passare sotto il ponte dei binari, muri di contenimento e parapetti chiudono i lati.
// world.groundY(x, z) dà la quota del suolo, che giocatore, auto e nemici seguono.
import * as THREE from 'three';
import { asRoad } from './asphalt.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { E } from './engine.js';

// left/right: distanza dei muri dall'asse della carreggiata (right = lato della ciclopedonale)
const DEFS = [
  { name: 'Via Vittorio Veneto', from: [662.5, -185.6], to: [652.2, -44.0], depth: 4.5, road: 3.0, left: 3.4, right: 6.3, path: [3.5, 6.1], maxHeight: '3.1 m' },
  // via dell'Unità d'Italia (rilievo Street View 2025): trincea lunga 260 m con muri in cemento a riquadri, marciapiede
  // rialzato a est (destra, verso nord) con la ringhiera zincata a tre correnti, rete sopra i muri, galleria di 60 m sotto
  // i binari e via Roma con i murales (pesci, scacchi, scritte dei quartieri) e i graffiti
  { name: "Via dell'Unità d'Italia", from: [-389.5, -255.9], to: [-506.5, -22.2], depth: 5.6, road: 3.3, left: 3.7, right: 5.7, path: [3.75, 5.6], pathH: 0.9, pathRail: true, fence: 'mesh', murals: true, maxHeight: '4 m' },
];
const UP = [];

function makeChain(pts) {
  const segs = []; let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, l, s: len, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }); len += l;
  }
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    const g = segs.find((q) => s <= q.s + q.l) || segs[segs.length - 1], t = s - g.s;
    return { x: g.a[0] + g.tx * t, y: g.a[1] + g.ty * t, tx: g.tx, ty: g.ty, rx: g.ty, ry: -g.tx }; // r = destra
  };
  const project = (x, y) => {
    let best = null;
    for (const g of segs) {
      const t = Math.max(0, Math.min(g.l, (x - g.a[0]) * g.tx + (y - g.a[1]) * g.ty));
      const px = g.a[0] + g.tx * t, py = g.a[1] + g.ty * t, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { d, s: g.s + t, off: (x - px) * g.ty - (y - py) * g.tx };
    }
    return best;
  };
  return { pts, len, at, project };
}

// ---------------------------------------------------------------- preparazione (prima del terreno)
export function prepareUnderpasses(map) {
  const near = (p, q, r = 1.5) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
  for (const d of DEFS) {
    const parts = map.roads.filter((r) => r.name === d.name && (r.layer < 0 || r.tunnel));
    let pts = [d.from]; const used = new Set();
    for (;;) {
      const last = pts[pts.length - 1];
      const r = parts.find((o) => !used.has(o) && (near(o.pts[0], last) || near(o.pts[o.pts.length - 1], last)));
      if (!r) break;
      used.add(r);
      const q = near(r.pts[0], last) ? r.pts : [...r.pts].reverse();
      pts = pts.concat(q.slice(1));
      if (near(pts[pts.length - 1], d.to)) break;
    }
    if (pts.length < 3) continue;
    const chain = makeChain(pts);
    // incroci con i binari: fondo piatto sotto il ponte, rampe fino ai capi
    const cross = [];
    for (const line of map.rail) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i];
      for (let s = 0; s < chain.len; s += 0.5) {
        const q = chain.at(s), q2 = chain.at(s + 0.5);
        const den = (q2.x - q.x) * (b[1] - a[1]) - (q2.y - q.y) * (b[0] - a[0]);
        if (Math.abs(den) < 1e-9) continue;
        const t = ((a[0] - q.x) * (b[1] - a[1]) - (a[1] - q.y) * (b[0] - a[0])) / den;
        const u = ((a[0] - q.x) * (q2.y - q.y) - (a[1] - q.y) * (q2.x - q.x)) / den;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) cross.push({ s: s + t * 0.5, a, b });
      }
    }
    if (!cross.length) continue;
    // galleria (strade OSM tunnel=yes): copertura continua tra i due imbocchi, fondo piatto anche lì sotto
    let cover = null;
    for (const r of used) if (r.tunnel) {
      const a = chain.project(...r.pts[0]).s, b = chain.project(...r.pts[r.pts.length - 1]).s;
      cover = cover ? [Math.min(cover[0], a, b), Math.max(cover[1], a, b)] : [Math.min(a, b), Math.max(a, b)];
    }
    const sl = cross.map((c) => c.s).concat(cover || []);
    const s0 = Math.min(...sl) - 6, s1 = Math.max(...sl) + 6;
    const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const depth = (s) => (s < s0 ? -d.depth * sm(s / s0) : s > s1 ? -d.depth * sm((chain.len - s) / (chain.len - s1)) : -d.depth);
    // poligono della trincea (per il buco nel terreno e per groundY)
    const L = [], R = [];
    for (let s = 0; s <= chain.len + 0.01; s += 1) { const q = chain.at(s); L.push([q.x - q.rx * d.left, q.y - q.ry * d.left]); R.push([q.x + q.rx * d.right, q.y + q.ry * d.right]); }
    const poly = [...L, ...R.reverse()];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // le strade OSM dentro la trincea non si disegnano piatte (le rifà buildUnderpasses)
    for (const r of map.roads) {
      if (used.has(r) || r.pts.every(([x, y]) => { const p = chain.project(x, y); return p.d < d.right + 1.5 && p.s > -1 && p.s < chain.len + 1; })) r.sunk = true;
    }
    UP.push({ d, chain, depth, cross, cover, s0, s1, poly, box: [x0, y0, x1, y1] });
  }
}

export function underpassHoles() { return UP.map((u) => u.poly); }

// altri scavi nel terreno (la valle del Brenta, brenta.js): buchi nel prato di base e strati di quota
// layer(x, z, yRef) → quota o null; yRef = quota attuale di chi chiede (serve sotto i ponti, dove i livelli sono due)
const HOLES = [], LAYERS = [];
export function addGroundHole(poly) { HOLES.push(poly); }
export function addGroundLayer(fn) { LAYERS.push(fn); }

// superfici rialzate calpestabili (marciapiedi della stazione): { box: [x0, z0, x1, z1] in mondo, h(x, z) → quota o null }
const RAISED = [];
export function addRaised(r) { RAISED.push(r); }

// altezza del marciapiede sul fondo: rialzato (pathH) dove la trincea è profonda, raccordato agli imbocchi
function pathLift(u, s) { return u.d.pathH ? Math.min(u.d.pathH, Math.max(0.15, -u.depth(s) * 0.3)) : 0.15; }

// quota del suolo (coordinate three: x, z = -y)
export function groundY(x, z, yRef = null) {
  for (const L of LAYERS) { const h = L(x, z, yRef); if (h != null) return h; }
  for (const r of RAISED) {
    const [x0, z0, x1, z1] = r.box;
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const h = r.h(x, z);
    if (h != null) return h;
  }
  const y = -z;
  for (const u of UP) {
    const [x0, y0, x1, y1] = u.box;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const p = u.chain.project(x, y);
    if (p.off < -u.d.left || p.off > u.d.right || p.s <= 0 || p.s >= u.chain.len) continue;
    if (u.cover && p.s > u.cover[0] && p.s < u.cover[1] && yRef != null && yRef > u.depth(p.s) + 2.5) return 0.08; // sopra la galleria
    return u.depth(p.s) + (p.off > u.d.path[0] ? pathLift(u, p.s) : 0);
  }
  return 0;
}

// terreno col buco: stessa mappatura UV del PlaneGeometry W×H centrato in (cx, cy)
export function groundGeometry(W, H, cx, cy) {
  if (!UP.length && !HOLES.length) return new THREE.PlaneGeometry(W, H);
  const sh = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const poly of [...UP.map((u) => u.poly), ...HOLES]) {
    let a = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) a += (poly[j][0] - poly[i][0]) * (poly[j][1] + poly[i][1]);
    const pts = poly.map(([x, y]) => new THREE.Vector2(x - cx, y - cy));
    sh.holes.push(new THREE.Path(a > 0 ? pts.reverse() : pts)); // i buchi girano in senso orario
  }
  const g = new THREE.ShapeGeometry(sh);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  return g;
}

// ---------------------------------------------------------------- costruzione
function maxHeightTex(text) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8201e'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#111'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 66);
  g.beginPath(); for (const yy of [30, 100]) { g.moveTo(52, yy); g.lineTo(76, yy); g.lineTo(64, yy + (yy < 64 ? 10 : -10)); g.closePath(); } g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function boxPoly(x, z, hx, hz, rot) { // come boxPolyRot di landmarks.js
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
}
function canvas(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function meshTex() { // rete a maglia romboidale zincata (64 px = 0,5 m)
  const t = canvas(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64); g.strokeStyle = '#e6eaec'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.moveTo(32, -32); g.lineTo(96, 32); g.moveTo(-32, 32); g.lineTo(32, 96); g.moveTo(32, 96); g.lineTo(96, 32); g.moveTo(-32, 32); g.lineTo(32, -32); g.stroke();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// murales della galleria (foto 2025): trota a pois tra cerchi gialli, pezzi degli scacchi, scritte dei quartieri, astratti
function muralTex(kind, seed) {
  const r = rng(seed);
  return canvas(512, 256, (g, w, h) => {
    g.fillStyle = kind === 'chess' ? '#e9e6dc' : '#d9d4c6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,70,60,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
    if (kind === 'fish') {
      for (let i = 0; i < 9; i++) { g.fillStyle = ['#f2c230', '#f0a028', '#9ccf5a'][i % 3]; g.beginPath(); g.arc(r() * w, r() * h, 12 + r() * 26, 0, 7); g.fill(); }
      for (let i = 0; i < 4; i++) { g.fillStyle = '#8cc0e4'; g.save(); g.translate(r() * w, r() * h); g.rotate(0.78); g.fillRect(-14, -14, 28, 28); g.restore(); }
      const cx = w * (0.4 + r() * 0.2), cy = h * 0.5, L = 170, H = 52;
      g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(cx + L * 0.5, cy); g.lineTo(cx + L * 0.85, cy - H * 0.9); g.lineTo(cx + L * 0.78, cy); g.lineTo(cx + L * 0.85, cy + H * 0.9); g.fill(); // coda
      g.fillStyle = '#7fb8c8'; g.beginPath(); g.ellipse(cx, cy, L * 0.55, H, 0, 0, 7); g.fill();
      g.strokeStyle = '#c8302a'; g.lineWidth = 7; g.stroke();
      g.fillStyle = '#e4b07a'; g.beginPath(); g.ellipse(cx - 10, cy + 16, L * 0.45, H * 0.4, 0, 0, 7); g.fill();
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, rr = Math.sqrt(r()); g.fillStyle = r() < 0.5 ? '#e8d23a' : '#2a5fa8'; g.beginPath(); g.arc(cx + Math.cos(a) * rr * L * 0.48, cy + Math.sin(a) * rr * H * 0.85, 3, 0, 7); g.fill(); }
      g.fillStyle = '#1e1e1e'; g.beginPath(); g.arc(cx - L * 0.42, cy - 10, 6, 0, 7); g.fill();
      g.strokeStyle = '#c8302a'; g.lineWidth = 5; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy + k * H * 0.95); g.lineTo(cx + 30, cy + k * (H + 26)); g.lineTo(cx + 60, cy + k * H * 0.9); g.stroke(); }
    } else if (kind === 'chess') {
      const piece = (x, base, type, col) => {
        g.fillStyle = col; g.fillRect(x - 32, base - 14, 64, 14); g.fillRect(x - 22, base - 26, 44, 12);
        if (type === 'rook') { g.fillRect(x - 16, base - 96, 32, 70); for (const k of [-1, 0, 1]) g.fillRect(x + k * 13 - 6, base - 114, 12, 18); g.fillRect(x - 22, base - 100, 44, 8); }
        else if (type === 'pawn') { g.beginPath(); g.moveTo(x - 18, base - 26); g.lineTo(x - 8, base - 70); g.lineTo(x + 8, base - 70); g.lineTo(x + 18, base - 26); g.fill(); g.beginPath(); g.arc(x, base - 82, 16, 0, 7); g.fill(); }
        else if (type === 'king') { g.beginPath(); g.moveTo(x - 20, base - 26); g.lineTo(x - 14, base - 104); g.lineTo(x + 14, base - 104); g.lineTo(x + 20, base - 26); g.fill(); g.fillRect(x - 5, base - 140, 10, 36); g.fillRect(x - 16, base - 128, 32, 9); }
        else { g.beginPath(); g.moveTo(x - 24, base - 26); g.lineTo(x - 18, base - 70); g.quadraticCurveTo(x - 30, base - 96, x - 4, base - 128); g.lineTo(x + 26, base - 104); g.lineTo(x + 22, base - 88); g.lineTo(x + 4, base - 92); g.lineTo(x + 20, base - 26); g.fill(); }
      };
      const types = ['knight', 'rook', 'pawn', 'king'];
      for (let i = 0; i < 3; i++) piece(90 + i * 165 + r() * 30, 230, types[Math.floor(r() * 4)], i === 1 && r() < 0.6 ? '#c8302a' : '#1e1e22');
      g.strokeStyle = 'rgba(60,60,60,.5)'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    } else if (kind === 'text') {
      const t = seed % 2 ? ['QUARTIERE', 'DEI FIORI'] : ['QUARTIERE', 'DELLA RESISTENZA'];
      g.fillStyle = '#e8c838'; g.beginPath(); g.moveTo(0, 30); g.lineTo(80, 60); g.lineTo(0, 90); g.fill();
      g.fillStyle = '#2a2622'; g.font = 'bold 54px Georgia'; g.textAlign = 'center'; g.fillText(t[0], w / 2 + 20, 100); g.font = 'bold 44px Georgia'; g.fillText(t[1], w / 2 + 20, 160);
      for (let i = 0; i < 6; i++) { const x = 60 + r() * (w - 120), y = 200 + r() * 40; g.fillStyle = ['#d04060', '#f0a028', '#7a50b8'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 9, y + Math.sin(k * 1.26) * 9, 7, 0, 7); g.fill(); } g.fillStyle = '#f2d23a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
      g.fillStyle = '#c8302a'; g.beginPath(); g.arc(w - 40, 60, 14, 0, 7); g.fill();
    } else { // astratto: quadrati e rombi colorati
      for (let i = 0; i < 26; i++) { g.fillStyle = ['#f2c230', '#8cc0e4', '#e46a4a', '#9ccf5a', '#f4f0e6'][i % 5]; g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 1.6); const z = 14 + r() * 40; g.fillRect(-z / 2, -z / 2, z, z); g.restore(); }
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(r() * w, r() * h); g.stroke();
    }
  });
}
function tagTex(seed) { // graffito a lettere gonfie con contorno (sfondo trasparente)
  const r = rng(seed), words = ['ZEKO', 'BRN', 'K2R', 'OVO', 'MASE', 'DUKE', 'RYO', 'SKA', 'TOX'];
  return canvas(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const word = words[Math.floor(r() * words.length)], fill = ['#e8e4dc', '#f2c230', '#5ab0e0', '#e05a8a', '#9ccf5a', '#f07030'][Math.floor(r() * 6)];
    g.font = `bold italic ${70 + Math.floor(r() * 20)}px Arial Black, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w / 2, h / 2); g.rotate((r() - 0.5) * 0.3);
    g.lineJoin = 'round'; g.strokeStyle = '#1e1e1e'; g.lineWidth = 12; g.strokeText(word, 0, 0);
    g.fillStyle = fill; g.fillText(word, 0, 0);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.strokeText(word, -2, -2);
    g.restore();
    g.strokeStyle = '#1e1e1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(20 + r() * 40, h - 12); g.bezierCurveTo(80, h - 30 * r(), 160, h, w - 20, h - 20 * r()); g.stroke();
  });
}
function murals(u, scene, path) {
  const { d, chain, depth, cover } = u, r = rng(4321);
  const put = (tex, s, o, face, y0, w, h, transparent) => {
    const q = chain.at(s), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent, alphaTest: transparent ? 0.3 : 0 }));
    m.position.set(q.x + q.rx * o, y0 + h / 2, -(q.y + q.ry * o));
    m.rotation.y = Math.atan2(q.rx * face, -q.ry * face); // la normale guarda dentro la trincea (face: verso lungo la destra)
    m.updateMatrix(); E.bridge.bake(m, scene);
  };
  const kinds = ['fish', 'chess', 'text', 'abstract', 'fish', 'chess', 'text', 'abstract'];
  let k = 0;
  for (let s = cover[0] + 3; s < cover[1] - 4; s += 6.5, k++) {
    put(muralTex(kinds[k % kinds.length], 100 + k), s, d.right - 0.03, -1, path(s) + 0.5, 4.6, 2.3, false);       // sopra il marciapiede
    if (k % 2 === 0) put(muralTex(kinds[(k + 3) % kinds.length], 200 + k), s + 3, -d.left + 0.03, 1, depth(s) + 0.7, 4.2, 2.1, false);
  }
  for (let i = 0; i < 16; i++) { // graffiti sui muri della trincea, fuori dalla galleria
    const s = 6 + r() * (chain.len - 12); if (s > cover[0] - 2 && s < cover[1] + 2) continue;
    const dd = depth(s); if (dd > -2.2) continue;
    const right = r() < 0.5, o = right ? d.right - 0.02 : -d.left + 0.02, yb = right ? path(s) : dd;
    put(tagTex(500 + i), s, o, right ? -1 : 1, yb + 0.3 + r() * 0.8, 2.6 + r() * 1.4, 1.3 + r() * 0.5, true);
  }
}

export function buildUnderpasses(scene, world, T) {
  world.groundY = groundY;
  if (!UP.length) return;
  const col = world.collision;
  const concrete = new THREE.MeshStandardMaterial({ color: '#a8a49b', map: T.stone, roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2e3034', roughness: 0.6, metalness: 0.4 });
  const asphalt = asRoad(new THREE.MeshStandardMaterial({ color: '#55565a', roughness: 0.9 }), 'tar');
  const pathMat = asRoad(new THREE.MeshStandardMaterial({ color: '#8c8a84', roughness: 0.95 }), 'tar');
  const white = asRoad(new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.7 }), 'paint');
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#fff0c8', emissiveIntensity: 1.2 });
  const galv = new THREE.MeshStandardMaterial({ color: '#b4babd', roughness: 0.45, metalness: 0.6 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#c8231e', roughness: 0.6 });
  const meshMat = new THREE.MeshStandardMaterial({ map: meshTex(), color: '#c4c9cc', roughness: 0.5, metalness: 0.5, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  const topMat = new THREE.MeshStandardMaterial({ color: '#6f6a5c', map: T.stone, roughness: 1 });
  for (const u of UP) {
    const { d, chain, depth } = u;
    const conc = [], drk = [], asp = [], pth = [], wht = [], lmp = [], gal = [], red = [], mesh = [], gtop = [];
    const STEP = 1;
    const samples = []; for (let s = 0; s <= chain.len + 0.001; s += STEP) samples.push(Math.min(s, chain.len));
    // fascia orizzontale tra due scostamenti, alla quota yFn(s)
    const strip = (o0, o1, yFn, out, uvScale = 1 / 8) => {
      const pos = [], uv = [], idx = [];
      samples.forEach((s, i) => {
        const q = chain.at(s), y = yFn(s);
        pos.push(q.x + q.rx * o0, y, -(q.y + q.ry * o0), q.x + q.rx * o1, y, -(q.y + q.ry * o1));
        uv.push(0, s * uvScale, (o1 - o0) * uvScale, s * uvScale);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      out.push(g.toNonIndexed());
    };
    // parete verticale allo scostamento o, da yB(s) a yT(s); faceRight: normale verso destra
    const wall = (o, yB, yT, faceRight, out) => {
      const pos = [], uv = [], idx = [];
      samples.forEach((s, i) => {
        const q = chain.at(s), x = q.x + q.rx * o, z = -(q.y + q.ry * o);
        pos.push(x, yB(s), z, x, Math.max(yB(s) + 0.001, yT(s)), z);
        uv.push(s / 4, yB(s) / 4, s / 4, yT(s) / 4);
        if (i) { const k = i * 2; if (faceRight) idx.push(k - 2, k, k - 1, k - 1, k, k + 1); else idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      out.push(g.toNonIndexed());
    };
    const dep = depth, top = () => 0.02, lift = (s) => pathLift(u, s), path = (s) => dep(s) + lift(s);
    const cov = u.cover, inCover = (s) => cov && s > cov[0] - 0.5 && s < cov[1] + 0.5;
    // fondo: carreggiata, cunette, ciclopedonale rialzata
    strip(-d.road, d.road, (s) => dep(s) + 0.03, asp);
    strip(-d.left, -d.road, (s) => dep(s) + 0.01, conc);
    strip(d.road, d.path[0], (s) => dep(s) + 0.01, conc);
    strip(d.path[0], d.right, path, pth);
    // segnaletica: linee di bordo e mezzeria tratteggiata
    for (const o of [-d.road + 0.25, d.road - 0.25]) strip(o - 0.06, o + 0.06, (s) => dep(s) + 0.045, wht);
    // muri di contenimento (interni) e cordolo/muretto tra carreggiata e ciclabile
    wall(-d.left, dep, top, true, conc);
    wall(d.right, path, top, false, conc);
    if (d.pathH) wall(d.path[0], dep, path, false, conc); // fianco del marciapiede rialzato
    else {
      wall(d.path[0] - 0.2, dep, (s) => dep(s) + 0.9, false, conc);
      wall(d.path[0], path, (s) => dep(s) + 0.9, true, conc);
      strip(d.path[0] - 0.2, d.path[0], (s) => dep(s) + 0.9, conc);
    }
    // giunti verticali dei getti nei muri (riquadri di 5 m, come nelle foto)
    for (let s = 2.5; s < chain.len - 1; s += 5) {
      if (dep(s) > -0.8) continue;
      for (const [o, yb] of [[-d.left + 0.012, dep(s)], [d.right - 0.012, path(s)]]) {
        const q = chain.at(s), g = new THREE.BoxGeometry(0.05, -yb, 0.06); g.rotateY(Math.atan2(q.tx, -q.ty) + Math.PI / 2);
        g.translate(q.x + q.rx * o, yb / 2, -(q.y + q.ry * o)); drk.push(g);
      }
    }
    // ringhiera zincata a tre correnti sul ciglio del marciapiede rialzato
    if (d.pathRail) {
      const o = d.path[0] + 0.12;
      for (let s = 1; s < chain.len - 1; s += 2) {
        if (lift(s) < 0.5 && lift(s + 2) < 0.5) continue;
        const q = chain.at(s), q2 = chain.at(s + 2), x = q.x + q.rx * o, z = -(q.y + q.ry * o), x2 = q2.x + q2.rx * o, z2 = -(q2.y + q2.ry * o), l = Math.hypot(x2 - x, z2 - z);
        const yb = path(s), yb2 = path(s + 2);
        const post = new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6); post.translate(x, yb + 0.55, z); gal.push(post);
        for (const h of [0.38, 0.72, 1.06]) {
          const r = new THREE.CylinderGeometry(0.025, 0.025, l, 6); r.rotateX(Math.PI / 2);
          r.rotateX(-Math.atan2(yb2 - yb, l)); r.rotateY(Math.atan2(x2 - x, z2 - z)); r.translate((x + x2) / 2, (yb + yb2) / 2 + h, (z + z2) / 2); gal.push(r);
        }
      }
      for (let s = 0; s < chain.len; s += 2) { // collisione: non si scavalca la ringhiera
        if (lift(s) < 0.5) continue;
        const a = chain.at(s), b = chain.at(Math.min(chain.len, s + 2)), P = (q, oo) => [q.x + q.rx * oo, -(q.y + q.ry * oo)];
        col.addPolygon([P(a, o - 0.08), P(b, o - 0.08), P(b, o + 0.08), P(a, o + 0.08)], 1.2, null, [-20, -0.4]);
      }
      // barriere rosse e bianche all'ingresso del marciapiede
      for (const [s, dir] of [[3, 1], [chain.len - 3, -1]]) {
        const q = chain.at(s), oc = (d.path[0] + d.right) / 2;
        for (const k of [-0.45, 0.45]) {
          const x = q.x + q.rx * (oc + k), z = -(q.y + q.ry * (oc + k)), yb = path(s);
          const pst = new THREE.BoxGeometry(0.06, 0.95, 0.06); pst.translate(x, yb + 0.47, z); red.push(pst);
        }
        const bar = new THREE.BoxGeometry(0.06, 0.06, 0.96); bar.rotateY(Math.atan2(q.rx, -q.ry)); bar.translate(q.x + q.rx * oc, path(s) + 0.93, -(q.y + q.ry * oc)); red.push(bar);
        const band = new THREE.BoxGeometry(0.065, 0.12, 0.7); band.rotateY(Math.atan2(q.rx, -q.ry)); band.translate(q.x + q.rx * oc, path(s) + 0.6, -(q.y + q.ry * oc)); wht.push(band);
        void dir;
      }
    }
    // copertine dei muri e parapetti (dove la trincea è profonda); sopra la galleria passano binari e via Roma
    { // fuori dalla galleria: sopra la soletta passano via Roma e la vecchia strada al passaggio a livello, niente gradino
      const all = samples.slice(), parts = cov ? [all.filter((s) => s <= cov[0] - 0.5), all.filter((s) => s >= cov[1] + 0.5)] : [all];
      for (const part of parts) {
        if (part.length < 2) continue;
        samples.length = 0; samples.push(...part);
        for (const [o0, o1] of [[-d.left - 0.35, -d.left], [d.right, d.right + 0.35]]) {
          strip(o0, o1, () => 0.35, conc);
          wall(o0, () => 0, () => 0.35, false, conc); wall(o1, () => 0, () => 0.35, true, conc);
        }
      }
      samples.length = 0; samples.push(...all);
    }
    for (let s = 1; s < chain.len - 1; s += d.fence === 'mesh' ? 2.5 : 2) {
      if (dep(s) > -0.6 || inCover(s) || inCover(s + 2.5)) continue;
      for (const o of [-d.left - 0.17, d.right + 0.17]) {
        const q = chain.at(s), x = q.x + q.rx * o, z = -(q.y + q.ry * o);
        const st = d.fence === 'mesh' ? 2.5 : 2, q2 = chain.at(s + st), x2 = q2.x + q2.rx * o, z2 = -(q2.y + q2.ry * o), l = Math.hypot(x2 - x, z2 - z);
        if (d.fence === 'mesh') { // pali zincati e rete a maglia romboidale alta 2 m (foto)
          const post = new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6); post.translate(x, 0.35 + 1.05, z); gal.push(post);
          const r = new THREE.CylinderGeometry(0.025, 0.025, l, 6); r.rotateX(Math.PI / 2); r.rotateY(Math.atan2(x2 - x, z2 - z)); r.translate((x + x2) / 2, 2.43, (z + z2) / 2); gal.push(r);
          const pnl = new THREE.PlaneGeometry(l, 1.95); const uvp = pnl.attributes.uv; for (let i = 0; i < uvp.count; i++) uvp.setXY(i, uvp.getX(i) * l / 0.5, uvp.getY(i) * 1.95 / 0.5);
          pnl.rotateY(Math.atan2(x2 - x, z2 - z) + Math.PI / 2); pnl.translate((x + x2) / 2, 0.35 + 1.0, (z + z2) / 2); mesh.push(pnl);
        } else {
          const post = new THREE.BoxGeometry(0.06, 1.0, 0.06); post.translate(x, 0.85, z); drk.push(post);
          for (const yy of [0.75, 1.32]) { const r = new THREE.BoxGeometry(0.05, 0.05, l); r.rotateY(Math.atan2(x2 - x, z2 - z)); r.translate((x + x2) / 2, yy, (z + z2) / 2); drk.push(r); }
        }
      }
    }
    // collisioni: parapetti lungo i bordi dove la trincea è profonda più di 40 cm (sotto la galleria bloccano solo in basso)
    for (let s = 0; s < chain.len; s += 2) {
      if (dep(s) > -0.4 && dep(Math.min(chain.len, s + 2)) > -0.4) continue;
      for (const [o0, o1] of [[-d.left - 0.35, -d.left], [d.right, d.right + 0.35]]) {
        const a = chain.at(s), b = chain.at(Math.min(chain.len, s + 2));
        const P = (q, o) => [q.x + q.rx * o, -(q.y + q.ry * o)];
        col.addPolygon([P(a, o0), P(b, o0), P(b, o1), P(a, o1)], d.fence === 'mesh' ? 2.4 : 1.35, null, inCover(s) || inCover(s + 2) ? [-30, -0.6] : null);
      }
    }
    if (cov) {
      // galleria: soletta continua tra i due imbocchi, terra e ghiaia sopra, plafoniere, murales sui muri
      const P = (s, o) => { const q = chain.at(s); return [q.x + q.rx * o, q.y + q.ry * o]; };
      const outline = [], o0 = -d.left - 0.35, o1 = d.right + 0.35;
      for (let s = cov[0]; s <= cov[1] + 0.01; s += 1) outline.push(P(Math.min(s, cov[1]), o0));
      for (let s = cov[1]; s >= cov[0] - 0.01; s -= 1) outline.push(P(Math.max(s, cov[0]), o1));
      const slab = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 1.33, bevelEnabled: false });
      slab.rotateX(-Math.PI / 2); slab.translate(0, -1.25, 0); conc.push(slab.toNonIndexed());
      const sv = samples; samples.length = 0; for (let s = cov[0] + 0.4; s <= cov[1] - 0.4 + 0.001; s += 1) samples.push(Math.min(s, cov[1] - 0.4));
      strip(-d.left, d.right, () => 0.1, gtop, 1 / 6);
      samples.length = 0; for (let s = 0; s <= chain.len + 0.001; s += STEP) samples.push(Math.min(s, chain.len)); void sv;
      for (let s = cov[0] + 3; s < cov[1] - 2; s += 6) for (const o of [-1.6, 1.6]) {
        const q = chain.at(s + (o > 0 ? 3 : 0)); const g = new THREE.BoxGeometry(0.35, 0.1, 1.3); g.rotateY(Math.atan2(q.tx, -q.ty)); g.translate(q.x + q.rx * o, -1.31, -(q.y + q.ry * o)); lmp.push(g);
        const c = new THREE.BoxGeometry(0.02, 0.02, 1.2); c.rotateY(Math.atan2(q.tx, -q.ty)); c.translate(q.x + q.rx * (o + 0.3), -1.27, -(q.y + q.ry * o)); drk.push(c);
      }
      // canalina dei cavi lungo il muro di sinistra, sotto la soletta
      strip(-d.left + 0.02, -d.left + 0.18, () => -1.55, drk);
      // parapetti zincati sulle testate della galleria (chi sta sopra non cade nella trincea)
      for (const sc of [cov[0], cov[1]]) {
        const a = P(sc, o0), b = P(sc, o1), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let k = 0; k <= l + 0.01; k += 1.6) { const t = k / l, p = new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6); p.translate(a[0] + (b[0] - a[0]) * t, 0.08 + 0.55, -(a[1] + (b[1] - a[1]) * t)); gal.push(p); }
        for (const h of [0.6, 1.1]) { const r = new THREE.CylinderGeometry(0.03, 0.03, l, 6); r.rotateX(Math.PI / 2); r.rotateY(Math.atan2(b[0] - a[0], -(b[1] - a[1]))); r.translate((a[0] + b[0]) / 2, 0.08 + h, -(a[1] + b[1]) / 2); gal.push(r); }
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        col.addPolygon(boxPoly((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, l / 2, 0.1, ang), 1.2, null, [-0.6, 20]);
      }
      if (d.murals) murals(u, scene, path);
    } else {
      // ponte ferroviario: impalcato in cemento lungo i binari, sopra il fondo piatto
      const c = u.cross, sA = Math.min(...c.map((o) => o.s)) - 2.6, sB = Math.max(...c.map((o) => o.s)) + 2.6;
      const qa = chain.at(sA), qb = chain.at(sB);
      const [a, b] = [c[0].a, c[0].b], rl = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = (b[0] - a[0]) / rl, ry = (b[1] - a[1]) / rl; // direzione dei binari
      const halfSpan = Math.max(d.left, d.right) + 1.6;
      // quadrilatero dell'impalcato: lungo i binari per ±halfSpan, attraverso da sA a sB
      const corner = (q, k) => [q.x + rx * k, q.y + ry * k];
      const quad = [corner(qa, -halfSpan), corner(qa, halfSpan), corner(qb, halfSpan), corner(qb, -halfSpan)];
      const shape = new THREE.Shape(quad.map(([x, y]) => new THREE.Vector2(x, y)));
      const deck = new THREE.ExtrudeGeometry(shape, { depth: 1.35, bevelEnabled: false }); deck.rotateX(-Math.PI / 2); deck.translate(0, -1.27, 0);
      conc.push(deck.toNonIndexed());
      // cordoli e parapetti del ponte sui due lati
      for (const q of [qa, qb]) {
        const x0 = q.x - rx * halfSpan, y0 = q.y - ry * halfSpan, x1 = q.x + rx * halfSpan, y1 = q.y + ry * halfSpan, l = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(x1 - x0, -(y1 - y0));
        const curb = new THREE.BoxGeometry(0.35, 0.5, l); curb.rotateY(ang); curb.translate((x0 + x1) / 2, 0.3, -(y0 + y1) / 2); conc.push(curb.toNonIndexed());
        const rail = new THREE.BoxGeometry(0.06, 0.06, l); rail.rotateY(ang); rail.translate((x0 + x1) / 2, 1.5, -(y0 + y1) / 2); drk.push(rail);
        for (let k = 0; k <= l; k += 1.6) { const p = new THREE.BoxGeometry(0.06, 1.0, 0.06); p.translate(x0 + (x1 - x0) * k / l, 1.0, -(y0 + (y1 - y0) * k / l)); drk.push(p); }
      }
      // plafoniere sotto l'impalcato
      for (const k of [-0.25, 0.25]) { const q = chain.at((sA + sB) / 2 + k * (sB - sA)); const g = new THREE.BoxGeometry(0.5, 0.08, 1.2); g.rotateY(Math.atan2(q.tx, -q.ty)); g.translate(q.x, -1.32, -q.y); lmp.push(g); }
    }
    // cartelli di altezza massima agli imbocchi
    if (d.maxHeight) {
      const tex = maxHeightTex(d.maxHeight), signMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true, alphaTest: 0.3 });
      for (const [s, dir] of [[2, 1], [chain.len - 2, -1]]) {
        const q = chain.at(s), o = -(d.left + 0.9), x = q.x + q.rx * o, y = q.y + q.ry * o;
        const pole = new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6); pole.translate(x, 1.3, -y); drk.push(pole);
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.33, 24), signMat);
        m.position.set(x, 2.35, -y); m.rotation.y = Math.atan2(-q.tx * dir, q.ty * dir); // guarda chi entra
        m.updateMatrix(); E.bridge.bake(m, scene);
      }
    }
    const add = (list, mat) => {
      if (!list.length) return;
      const g = mergeGeometries(list.map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); if (!y.attributes.uv) y.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(y.attributes.position.count * 2), 2)); if (!y.attributes.normal) y.computeVertexNormals(); return y; }));
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; E.bridge.bake(m, scene);
    };
    add(conc, concrete); add(drk, dark); add(asp, asphalt); add(pth, pathMat); add(wht, white); add(lmp, lampMat);
    add(gal, galv); add(red, redMat); add(mesh, meshMat); add(gtop, topMat);
  }
}
