// Via Chiesa (dal sagrato del Duomo verso est) ricostruita a partire da foto di riferimento:
// case con le loro facciate, recinzioni dei giardini, segnaletica, pali della luce, alberi, capitello.
// Le attività sono generiche: niente nomi commerciali reali.
import * as THREE from 'three';
import { condoSkip } from './condo.js';
import { asRoad } from './asphalt.js';
import { parseStreet, streetSign } from './streetsign.js';
import { Collision } from './collision.js';
import { DETAILED, SPEC_H, TILE, Kit, W, palazzo, makeCtx, makeMats, mulberry, railing, archBay, boxPolyRot, edgesOf, facadeFrame, obb, hipRoof, statue } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { addRaised, groundY } from './underpass.js';

// ---------------------------------------------------------------- asse stradale
class Chain {
  constructor(pts) {
    this.p = pts; this.cum = [0];
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.len = this.cum[this.cum.length - 1];
  }
  at(s) {
    s = Math.max(0, Math.min(this.len - 1e-6, s));
    let i = 1; while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const a = this.p[i - 1], b = this.p[i], l = this.cum[i] - this.cum[i - 1] || 1, t = (s - this.cum[i - 1]) / l;
    const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx, ty, rx: ty, ry: -tx };
  }
  project(x, y) {
    let best = null;
    for (let i = 1; i < this.p.length; i++) {
      const a = this.p[i - 1], b = this.p[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      let u = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; u = Math.max(0, Math.min(1, u));
      const px = a[0] + dx * u, py = a[1] + dy * u, d = Math.hypot(x - px, y - py);
      if (!best || d < best.dist) {
        const l = Math.sqrt(l2);
        best = { s: this.cum[i - 1] + u * l, dist: d, side: Math.sign((x - px) * (dy / l) - (y - py) * (dx / l)) || 1 };
      }
    }
    return best;
  }
}

const near = (p, q, r = 1.5) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;

function streetChain(map, match, start, maxLen = Infinity) {
  const parts = map.roads.filter(match);
  let cur = parts.find((r) => near(r.pts[0], start) || near(r.pts[r.pts.length - 1], start));
  if (!cur) return null;
  let pts = near(cur.pts[0], start) ? [...cur.pts] : [...cur.pts].reverse();
  const used = new Set([cur]);
  for (;;) {
    const last = pts[pts.length - 1];
    const nx = parts.find((r) => !used.has(r) && (near(r.pts[0], last) || near(r.pts[r.pts.length - 1], last)));
    if (!nx) break;
    used.add(nx);
    const q = near(nx.pts[0], last) ? nx.pts : [...nx.pts].reverse();
    pts = pts.concat(q.slice(1));
  }
  if (maxLen < Infinity) { // tronca la catena alla lunghezza voluta
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc + d >= maxLen) { const t = (maxLen - acc) / d; pts = [...pts.slice(0, i), [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]]; break; }
      acc += d;
    }
  }
  return { chain: new Chain(pts), roads: [...used] };
}

// tratto di una sola strada OSM tra i vertici più vicini a due punti
function sliceChain(map, match, from, to) {
  const r = map.roads.find(match);
  if (!r) return null;
  const nearest = (p) => { let bi = 0, bd = Infinity; r.pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const i0 = nearest(from), i1 = nearest(to);
  const pts = i0 <= i1 ? r.pts.slice(i0, i1 + 1) : r.pts.slice(i1, i0 + 1).reverse();
  return { chain: new Chain(pts), roads: [r] };
}

// percorso su più strade OSM: ogni coppia di punti consecutivi è su una stessa strada (vertici)
function routeChain(map, wps) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  let pts = []; const used = new Set();
  for (let k = 1; k < wps.length; k++) {
    const A = wps[k - 1], B = wps[k]; let best = null;
    for (const r of map.roads) {
      const ia = r.pts.findIndex((p) => d(p, A) < 1.5), ib = r.pts.findIndex((p) => d(p, B) < 1.5);
      if (ia < 0 || ib < 0 || ia === ib) continue;
      const seg = ia < ib ? r.pts.slice(ia, ib + 1) : r.pts.slice(ib, ia + 1).reverse();
      let L = 0; for (let i = 1; i < seg.length; i++) L += d(seg[i], seg[i - 1]);
      if (!best || L < best.L) best = { r, seg, L };
    }
    if (!best) return null;
    used.add(best.r);
    pts = pts.length ? pts.concat(best.seg.slice(1)) : [...best.seg];
  }
  return { chain: new Chain(pts), roads: [...used] };
}

// ---------------------------------------------------------------- testi e cartelli (canvas)
const TEX = new Map();
function canvasTex(key, w, h, draw) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  TEX.set(key, t);
  return t;
}

let markMat = null; // vernice bianca della segnaletica, unica per tutte le vie
function stopTex() { // scritta STOP alta e stretta, consumata dalle ruote
  return canvasTex('roadStop', 512, 512, (g, w, h) => {
    const r = mulberry(88); g.save(); g.scale(1, 2.6); g.fillStyle = '#b9b6ab'; g.font = 'bold 178px Arial Narrow, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', w / 2, h / 5.2 + 6, w - 20); g.restore();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5200; i++) { const s = r() * r() * 5 + 1; g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.7})`; g.fillRect(r() * w, r() * h, s, s); }
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = 14 + r() * 46; for (let k = 0; k < 90; k++) { const a = r() * 7, d = r() * r() * R, s = 1 + r() * 4; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s); } }
  });
}
function textTex(text, { bg = '#fff', fg = '#222', w = 512, h = 96, font = 'bold 64px Arial', italic = false, border = null } = {}) {
  return canvasTex(`t:${text}:${bg}:${fg}:${w}:${h}:${font}`, w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
    g.fillStyle = fg; g.font = (italic ? 'italic ' : '') + font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2, w - 24);
  });
}

// facce dei segnali stradali
function signTex(type) {
  return canvasTex('sign:' + type, 128, 128, (g, w, h) => {
    const disc = (fill, ring) => { g.fillStyle = ring; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.fill(); };
    const blueSq = () => { g.fillStyle = '#1d5bb5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (type === 'limit30' || type === 'limit50') {
      disc('#fff', '#d0202a'); g.fillStyle = '#111'; g.font = 'bold 58px Arial'; g.fillText(type.slice(5), 64, 68);
    } else if (type === 'noTrucks') {
      disc('#fff', '#d0202a'); g.fillStyle = '#111'; g.fillRect(30, 50, 44, 26); g.fillRect(76, 56, 20, 20);
      g.beginPath(); g.arc(40, 80, 7, 0, 7); g.arc(86, 80, 7, 0, 7); g.fill();
    } else if (type === 'noParking') {
      disc('#2a5fb8', '#d0202a'); g.strokeStyle = '#d0202a'; g.lineWidth = 12; g.beginPath(); g.moveTo(28, 28); g.lineTo(100, 100); g.stroke();
    } else if (type === 'noEntry') {
      disc('#d0202a', '#d0202a'); g.fillStyle = '#fff'; g.fillRect(24, 54, 80, 20);
    } else if (type === 'pedestrian') {
      blueSq(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 16); g.lineTo(112, 104); g.lineTo(16, 104); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(66, 50, 7, 0, 7); g.fill(); g.fillRect(58, 58, 12, 22);
      g.fillRect(52, 78, 8, 18); g.fillRect(68, 78, 8, 18); for (let i = 0; i < 4; i++) g.fillRect(34 + i * 16, 98, 10, 4);
    } else if (type === 'oneWay') {
      blueSq(); g.fillStyle = '#fff'; g.fillRect(56, 44, 16, 64); g.beginPath(); g.moveTo(64, 14); g.lineTo(94, 50); g.lineTo(34, 50); g.closePath(); g.fill();
    } else if (type === 'parking') {
      blueSq(); g.fillStyle = '#fff'; g.font = 'bold 92px Arial'; g.fillText('P', 64, 70);
    } else if (type === 'keepRight') {
      disc('#1d5bb5', '#fff'); g.fillStyle = '#fff'; g.font = 'bold 70px Arial'; g.fillText('↘', 64, 68);
    } else if (type === 'tabacchi') {
      blueSq(); g.fillStyle = '#fff'; g.font = 'bold 100px Georgia'; g.fillText('T', 64, 70);
    } else if (type === 'roundabout') {
      g.fillStyle = '#d0202a'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 118); g.lineTo(2, 118); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 24); g.lineTo(108, 106); g.lineTo(20, 106); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 5;
      for (let k = 0; k < 3; k++) { const a0 = (k / 3) * Math.PI * 2 - 0.3; g.beginPath(); g.arc(64, 80, 14, a0, a0 + 1.5); g.stroke(); const ax = 64 + Math.cos(a0 + 1.5) * 14, ay = 80 + Math.sin(a0 + 1.5) * 14; g.beginPath(); g.arc(ax, ay, 3.5, 0, 7); g.fillStyle = '#111'; g.fill(); }
    } else if (type === 'bikePath' || type === 'bikeEnd') {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.fillStyle = '#1d5bb5'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 5;
      g.beginPath(); g.arc(42, 76, 14, 0, 7); g.stroke(); g.beginPath(); g.arc(86, 76, 14, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(42, 76); g.lineTo(56, 52); g.lineTo(80, 52); g.lineTo(86, 76); g.moveTo(56, 52); g.lineTo(64, 76); g.lineTo(80, 52); g.moveTo(52, 46); g.lineTo(62, 46); g.stroke();
      if (type === 'bikeEnd') { g.strokeStyle = '#d0202a'; g.lineWidth = 10; g.beginPath(); g.moveTo(24, 24); g.lineTo(104, 104); g.stroke(); }
    } else if (type === 'giveWay' || type === 'cycle') {
      const down = type === 'giveWay';
      const tri = (r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (down ? Math.PI / 2 : -Math.PI / 2) + (i / 3) * Math.PI * 2; g.lineTo(64 + Math.cos(a) * r, (down ? 58 : 72) + Math.sin(a) * r); } g.fill(); };
      tri(64, '#d0202a'); tri(44, '#fff');
      if (!down) { g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.arc(50, 86, 9, 0, 7); g.arc(78, 86, 9, 0, 7); g.stroke(); g.beginPath(); g.moveTo(50, 86); g.lineTo(62, 70); g.lineTo(78, 86); g.moveTo(58, 70); g.lineTo(68, 70); g.stroke(); }
    } else if (type === 'levelCrossing') { // passaggio a livello con barriere
      g.fillStyle = '#d0202a'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 118); g.lineTo(2, 118); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 24); g.lineTo(108, 106); g.lineTo(20, 106); g.fill();
      g.fillStyle = '#111'; g.fillRect(36, 72, 56, 6); g.fillRect(36, 86, 56, 6); for (const x of [38, 52, 66, 80]) g.fillRect(x, 66, 6, 30);
    } else if (type === 'height450') { // altezza massima 4,50 m
      disc('#fff', '#d0202a'); g.fillStyle = '#111'; g.font = 'bold 36px Arial'; g.fillText('4,50', 64, 68);
      g.beginPath(); g.moveTo(64, 22); g.lineTo(56, 34); g.lineTo(72, 34); g.fill(); g.beginPath(); g.moveTo(64, 106); g.lineTo(56, 94); g.lineTo(72, 94); g.fill();
    } else if (type === 'chevron') { // delineatore di curva: frecce bianche su rosso
      g.fillStyle = '#d0202a'; g.fillRect(14, 0, 100, 128); g.strokeStyle = '#f4f4f0'; g.lineWidth = 14;
      for (const yy of [22, 64, 106]) { g.beginPath(); g.moveTo(40, yy - 18); g.lineTo(84, yy); g.lineTo(40, yy + 18); g.stroke(); }
    } else if (type === 'deadEnd') { // strada senza uscita: T bianca con la barra rossa
      blueSq(); g.fillStyle = '#fff'; g.fillRect(54, 46, 20, 64); g.fillStyle = '#d0202a'; g.fillRect(26, 22, 76, 22);
    } else if (type === 'narrows' || type === 'crossroads' || type === 'doubleBend') { // pericolo: strettoia, incrocio, doppia curva
      g.fillStyle = '#d0202a'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 118); g.lineTo(2, 118); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 24); g.lineTo(108, 106); g.lineTo(20, 106); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath();
      if (type === 'narrows') { g.moveTo(52, 98); g.lineTo(52, 80); g.lineTo(58, 66); g.lineTo(58, 50); g.moveTo(76, 98); g.lineTo(76, 80); g.lineTo(70, 66); g.lineTo(70, 50); }
      else if (type === 'crossroads') { g.moveTo(64, 46); g.lineTo(64, 100); g.moveTo(42, 74); g.lineTo(86, 74); }
      else { g.moveTo(56, 100); g.bezierCurveTo(56, 82, 74, 82, 74, 70); g.bezierCurveTo(74, 58, 58, 58, 58, 46); }
      g.stroke();
    } else if (type === 'width23') { // larghezza massima 2,3 m
      disc('#fff', '#d0202a'); g.fillStyle = '#111'; g.font = 'bold 34px Arial'; g.fillText('2,3', 64, 66);
      g.beginPath(); g.moveTo(22, 64); g.lineTo(34, 56); g.lineTo(34, 72); g.fill(); g.beginPath(); g.moveTo(106, 64); g.lineTo(94, 56); g.lineTo(94, 72); g.fill();
    } else if (type === 'stop') {
      g.fillStyle = '#d0202a'; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); }
      g.fill(); g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.fillText('STOP', 64, 66);
    }
  });
}

const SIGN_SHAPE = { deadEnd: 'sq', pedestrian: 'sq', oneWay: 'sq', parking: 'sq', tabacchi: 'sq', chevron: 'sq' };

// ---------------------------------------------------------------- vegetazione
function palm(kit, x, z, rand, h = 6) { // ez-tree (trees.js)
  addTree('palm', x, z, h + 1.8, { tint: leafTint('#5d7d35', 0.66) });
}

function araucaria(kit, x, z) {
  addTree('fir', x, z, 14, { tint: leafTint('#2f4a2a', 0.55), w: 0.75 });
}

function blobTree(kit, x, z, rand, { h = 3, r = 1.6, cols = ['#5f8a3a', '#6b9640', '#557d33'] } = {}) {
  const H = h + r * 1.5;
  addTree('broad', x, z, H, { tint: leafTint(cols[0]), w: Math.min(1.6, Math.max(0.55, (r * 2.4) / (H * 0.8))) });
}

function urn(kit, x, y, z) {
  const g = new THREE.SphereGeometry(0.2, 10, 8); g.scale(1, 1.3, 1); g.translate(x, y + 0.3, z); kit.add('matte', g, '#e3ded2');
  const b = new THREE.CylinderGeometry(0.12, 0.16, 0.15, 8); b.translate(x, y + 0.07, z); kit.add('matte', b, '#e3ded2');
}

// ---------------------------------------------------------------- facciate fotografate
const PINK_RUSTIC = { h: 8.2, floors: 2, groundH: 3.6, wall: '#efcdb8', trim: '#f2ede3', rustic: '#bfbdb6', grates: true, shutter: '#8a5a3a', closed: 0.3, surround: 0.2, roof: 'hip', roofCol: '#8f5a46', pitch: 0.38, eave: 0.6, winW: 1.0, winH: 1.5, spacing: 3.3 };

function veranda(kit, d) {
  // veranda vetrata del bar con tenda a botte (foto 3)
  const { L } = d, x0 = 1.0, x1 = Math.min(L - 1.0, 10.5), D = 2.4, H = 2.7;
  kit.box('matte', '#d9d4c8', x0, x1, 0, 0.9, 0, D); // muretto
  for (let x = x0 + 0.6; x < x1 - 0.5; x += 2.2) kit.box('brick', '#c76a52', x, x + 1.4, 0.2, 0.75, D, D + 0.02); // grigliato in cotto
  kit.box('glass', '#3d4c56', x0 + 0.05, x1 - 0.05, 0.9, H, D - 0.06, D - 0.02);
  kit.box('glass', '#3d4c56', x0, x0 + 0.04, 0.9, H, 0, D);
  kit.box('glass', '#3d4c56', x1 - 0.04, x1, 0.9, H, 0, D);
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 5) kit.box('dark', '#33302c', x - 0.05, x + 0.05, 0.9, H, D - 0.08, D);
  kit.box('dark', '#33302c', x0, x1, H - 0.1, H, 0, D);
  // tenda a botte
  const g = new THREE.CylinderGeometry(D / 2 + 0.25, D / 2 + 0.25, x1 - x0 + 0.3, 16, 1, true, 0, Math.PI);
  g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 0.55, 1); g.translate((x0 + x1) / 2, H, D / 2);
  kit.add('matte', g, '#e5dcc6');
  kit.box('matte', '#e5dcc6', x0 - 0.15, x1 + 0.15, H - 0.35, H + 0.05, D + 0.2, D + 0.26); // mantovana
  d.ctx.sign(d.F, (x0 + x1) / 2, H - 0.15, D + 0.28, 3.2, 0.4, 'BAR', { bg: null, fg: '#8a7d68', font: 'bold 70px Georgia' });
}

function mural(kit, d) {
  // scala esterna con murale (foto 2)
  const x = d.L - 3.2;
  kit.box('plaster', '#e8e4da', x - 1.4, x + 1.4, 0, 3.1, 0, 1.3);
  for (let i = 0; i < 6; i++) kit.box('matte', '#cfcac0', x - 1.4 + i * 0.45, x - 0.95 + i * 0.45, 3.1, 3.2, 0, 1.3);
  railing(kit, x - 1.4, x + 1.4, 3.2, 1.25, 1.0, 0.12);
  d.ctx.plane(d.F, x, 1.6, 1.31, 2.6, 3.0, muralTex());
}

function muralTex() {
  return canvasTex('mural', 256, 300, (g, w, h) => {
    const cols = ['#e5762c', '#f0c23a', '#3c9a5f', '#2f6fb5', '#c0396b'];
    for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.fillRect(0, (i * h) / 5, w, h / 5 + 1); }
    g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 0, 7); g.fill(); }
    const fig = (x, c1, c2) => {
      g.fillStyle = '#5a3a2a'; g.beginPath(); g.arc(x, 90, 20, 0, 7); g.fill();
      g.fillStyle = c1; g.fillRect(x - 26, 112, 52, 90); g.fillStyle = c2; g.fillRect(x - 22, 202, 18, 70); g.fillRect(x + 4, 202, 18, 70);
    };
    fig(95, '#c8202a', '#2a2a2a'); fig(160, '#f3e9d2', '#6a3a8a');
  });
}

function pizzeria(kit, d) {
  const { L, groundH } = d;
  d.ctx.sign(d.F, L * 0.62, groundH - 1.15, 0.12, Math.min(6.5, L * 0.45), 1.3, 'PIZZERIA', { bg: '#f4f1ea', fg: '#2a54a8', font: 'italic bold 80px Georgia', h: 160 });
  d.ctx.sign(d.F, L * 0.62 - 1.4, groundH - 2.0, 0.13, 1.3, 0.35, 'FORNO A LEGNA', { bg: null, fg: '#b03020', font: 'bold 44px Arial', h: 64 });
  // vasi con piante e saracinesca
  for (const x of [L * 0.35, L * 0.42, L * 0.86]) {
    kit.box('matte', '#9a6a4a', x - 0.25, x + 0.25, 0, 0.5, 0.3, 0.8);
    const g = new THREE.IcosahedronGeometry(0.45, 0); g.translate(x, 0.9, 0.55); kit.add('leaf', g, '#4d7a35');
  }
  kit.box('slats', '#b9b9b6', L * 0.2, L * 0.33, 0, groundH - 0.8, 0, 0.06);
  // balcone d'angolo all'ultimo piano
  const by = groundH + d.floorH + 0.1;
  kit.box('matte', '#f1ebe3', L - 3.6, L + 0.2, by - 0.18, by, 0, 1.3);
  railing(kit, L - 3.6, L + 0.2, by, 1.25, 1.0, 0.1, '#6c6c6c');
}

function ferramenta(kit, d) {
  const { L, groundH } = d;
  d.ctx.sign(d.F, L * 0.4, groundH - 0.25, 0.15, 3.6, 0.6, 'FERRAMENTA', { bg: '#2f5fa8', fg: '#fff', font: 'bold 64px Arial', border: '#fff' });
  // merce esposta sotto il portico e sul marciapiede: bancali di sacchi, vasi
  const rand = d.rand;
  for (let i = 0; i < 6; i++) {
    const x = 1 + rand() * (L - 2), z = 0.4 + rand() * 1.6;
    kit.box('matte', '#a88a5a', x - 0.55, x + 0.55, 0, 0.14, z - 0.4, z + 0.4);
    const c = ['#3f7fb5', '#e0c048', '#d86a3a', '#6aa84f', '#e8e8e0'][Math.floor(rand() * 5)];
    for (let k = 0; k < 3 + Math.floor(rand() * 4); k++) kit.box('matte', c, x - 0.5, x + 0.5, 0.14 + k * 0.17, 0.3 + k * 0.17, z - 0.36, z + 0.36);
  }
  for (let i = 0; i < 4; i++) { const x = L - 1 - i * 0.7; const g = new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10); g.translate(x, 0.23, 2.1); kit.add('matte', g, '#c0683a'); }
}

function showroom(kit, d) {
  const { L, groundH } = d;
  kit.box('matte', '#f1efe9', 0, L, groundH - 0.75, groundH, 0, 0.15);
  d.ctx.sign(d.F, L / 2, groundH - 0.37, 0.16, Math.min(7, L * 0.7), 0.6, 'ARREDAMENTI', { bg: null, fg: '#3a3a3a', font: 'italic 64px Georgia' });
  kit.box('matte', '#9a3b2c', 0.2, 0.8, groundH - 0.7, groundH - 0.05, 0.15, 0.17);
}

function lion(kit, d) {
  // pannello in mattoni con leone marciano in pietra (foto 10)
  const x = d.m0 + Math.floor(d.n / 2) * d.spacing, y = d.groundH + 0.05;
  kit.box('brick', '#d07a58', x - 1.6, x + 1.6, y - 0.7, y + 0.75, 0, 0.06);
  for (let k = -1.4; k <= 1.41; k += 0.35) kit.box('dark', '#5a3a30', x + k - 0.08, x + k + 0.08, y - 0.5, y - 0.35, 0.06, 0.065);
  kit.box('matte', '#efece4', x - 0.6, x + 0.6, y - 0.4, y + 0.4, 0.06, 0.12);
  const body = new THREE.SphereGeometry(0.3, 8, 6); body.scale(1.3, 0.6, 0.3); body.translate(x - 0.05, y - 0.05, 0.13); kit.add('matte', body, '#d9d4c8');
  const wing = new THREE.ConeGeometry(0.22, 0.45, 3); wing.rotateZ(-0.6); wing.scale(1, 1, 0.3); wing.translate(x + 0.1, y + 0.2, 0.14); kit.add('matte', wing, '#d9d4c8');
  const head = new THREE.SphereGeometry(0.13, 8, 6); head.translate(x - 0.38, y + 0.08, 0.14); kit.add('matte', head, '#d9d4c8');
}

function oldHouse(kit, d) {
  // intonaco scrostato con mattoni a vista e finestre murate (foto 7, a sinistra)
  const rand = d.rand;
  for (let i = 0; i < 6; i++) {
    const x = rand() * (d.L - 2), y = 0.3 + rand() * 5, w = 0.6 + rand() * 1.6, h = 0.4 + rand() * 1.2;
    kit.box('brick', '#ffffff', x, x + w, y, y + h, 0, 0.02);
  }
  const x = d.L * 0.3;
  kit.box('brick', '#e0a080', x - 0.5, x + 0.5, 3.6, 4.8, 0, 0.03);
  kit.box('matte', '#5d4a38', d.L * 0.7 - 0.6, d.L * 0.7 + 0.6, 0, 2.4, 0, 0.06);
}

function arredamenti2(kit, d) { kit.box('matte', '#c95539', 0, d.L, 0, d.groundH, 0, 0.03); }

const VC_SPECS = {
  // piazza del Sagrato, lato sud: caffè, negozi e garage (foto 1)
  367675781: { h: 9.6, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#e6dcc6', trim: '#d9cfb9', shutter: '#7a2a22', closed: 0.35, roof: 'hip', roofCol: '#8a5a48', eave: 0.8, pitch: 0.36, winW: 0.95, winH: 1.45, spacing: 3.2, frame: '#2f2f2f',
    decorate: (kit, d) => {
      d.ctx.sign(d.F, d.L * 0.18, d.groundH - 0.35, 0.14, 2.8, 0.45, 'CAFFÈ', { bg: '#3a3a3a', fg: '#f0e6cf', font: 'bold 64px Georgia' });
      d.ctx.sign(d.F, d.L * 0.42, d.groundH - 0.35, 0.14, 2.8, 0.45, 'ALIMENTARI', { bg: '#f4f1ea', fg: '#2a2a2a', font: 'bold 60px Arial' });
      for (let i = 0; i < 3; i++) { const x = d.L * 0.62 + i * 2.6; kit.box('slats', '#c96a30', x, x + 2.2, 0, 2.5, 0.0, 0.08); }
    } },
  367671449: PINK_RUSTIC, 367671748: PINK_RUSTIC, 367674554: { ...PINK_RUSTIC, h: 8.6 },
  367675584: { h: 9.4, floors: 3, wall: '#eeeae2', trim: '#f4f1ea', grates: true, shutter: '#8a6a4a', roof: 'hip', roofCol: '#8a5848', eave: 0.6, pitch: 0.38, decorate: mural },
  367669961: { h: 9.4, floors: 3, wall: '#eeeae2', trim: '#f4f1ea', grates: true, shutter: '#8a6a4a', roof: 'hip', roofCol: '#8a5848', eave: 0.6, pitch: 0.38 },
  367672169: { h: 7.5, floors: 2, wall: '#e6b59b', trim: '#efe7da', archDoor: true, door: '#7a4a2a', shutter: '#7a4a2a', roof: 'hip', roofCol: '#8f5a46' },
  // lato nord dopo il Duomo: case gialle e arancio (foto 2)
  367676231: { h: 9, floors: 3, wall: '#e8b866', trim: '#efe2c4', shutter: '#6a4a30', roof: 'hip', roofCol: '#8d5a44', eave: 0.8 },
  367673232: { h: 8.4, floors: 2, wall: '#e9cf8f', trim: '#f0e6cc', shutter: '#3e5c40', roof: 'hip', roofCol: '#8d5a44' },
  367672494: { h: 8.4, floors: 2, wall: '#e7a77a', trim: '#f0e3d2', shutter: '#6a4a30', roof: 'hip', roofCol: '#8d5a44' },
  // bar con veranda vetrata e balcone lungo (foto 3)
  367674066: { h: 6.8, floors: 2, groundH: 3.2, wall: '#ebdfc3', trim: '#e2d6ba', shutter: '#2c6672', shutterType: 'roller', roof: 'hip', roofCol: '#8a6050', eave: 1.4, pitch: 0.3, longBalcony: [1], railStep: 0.22, winW: 1.3, ac: 1, decorate: veranda },
  // pizzeria rosa (foto 4) e aiuola rialzata davanti
  367675544: { h: 10, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#eaa68c', trim: '#f3eee6', surround: 0.26, shutter: '#6b4a3a', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a48', eave: 1.2, pitch: 0.3, winW: 1.3, winH: 1.75, spacing: 3.6, frame: '#4a3a30', decorate: pizzeria },
  // casa arancio con garage verdi (foto 5)
  367674058: { h: 6.8, floors: 2, groundH: 3.0, ground: 'garage', garage: '#3f7a5c', garages: 2, wall: '#e9955c', trim: '#efe0cc', shutter: '#3f7a5c', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a48', eave: 1.0, pitch: 0.34 },
  // casa con balcone lungo in ferro battuto e garage marroni (foto 6)
  367672475: { h: 6.8, floors: 2, groundH: 3.0, ground: 'garage', garage: '#6a3e2e', garages: 3, wall: '#efe8dc', trim: '#e3dbcc', shutter: '#e29a68', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a48', eave: 1.0, pitch: 0.32, longBalcony: [1], balconyDepth: 1.4 },
  // ferramenta rosa con portico ad archi (foto 7)
  367673256: { h: 7.4, floors: 2, groundH: 3.6, ground: 'portico', arches: true, noShopSigns: true, bay: 3.0, porticoDepth: 2.4, wall: '#e8ab9a', trim: '#efe3d8', shutter: '#d9c8b6', shutterType: 'roller', roof: 'hip', roofCol: '#8f5240', eave: 0.9, pitch: 0.34, ac: 1, decorate: ferramenta },
  367675253: { h: 7.4, floors: 2, wall: '#e8ab9a', trim: '#efe3d8', shutter: '#d9c8b6', shutterType: 'roller', roof: 'hip', roofCol: '#8f5240', eave: 0.9, pitch: 0.34 },
  367674149: { h: 7.0, floors: 2, wall: '#e6b8a6', trim: '#efe3d8', shutter: '#d9c8b6', shutterType: 'roller', roof: 'hip', roofCol: '#8f5240', eave: 0.9, pitch: 0.34 },
  // case vecchie scrostate di fronte alla ferramenta
  367673283: { h: 7.2, floors: 2, wall: '#cfc5ad', trim: '#c4b99f', shutter: '#6b5640', closed: 0.6, roof: 'gable', roofCol: '#7d5040', eave: 0.4, pitch: 0.42, downpipes: false, decorate: oldHouse },
  367673375: { h: 7.0, floors: 2, wall: '#d6cbb0', trim: '#c8bc9f', shutter: '#6b5640', closed: 0.6, roof: 'gable', roofCol: '#7d5040', eave: 0.4, pitch: 0.42, downpipes: false, decorate: oldHouse },
  367669895: { h: 7.0, floors: 2, wall: '#e0cf9a', trim: '#cfbf8c', shutter: '#6b5640', closed: 0.5, roof: 'gable', roofCol: '#7d5040', eave: 0.4, pitch: 0.42, decorate: oldHouse },
  // negozio di arredamenti arancio con vetrine (foto 8) e palazzina beige dietro
  367675116: { h: 7.2, floors: 2, groundH: 3.6, ground: 'showroom', wall: '#dd6a48', trim: '#f0e0d0', frame: '#3a3a3a', shutter: null, roof: 'hip', roofCol: '#8f5240', eave: 1.1, pitch: 0.32, winW: 1.2, decorate: showroom },
  367671574: { h: 10, floors: 3, wall: '#ebe0cb', trim: '#e2d6bf', shutter: '#8a6a4a', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 1.0, pitch: 0.32 },
  367675286: { h: 10, floors: 3, wall: '#ebe0cb', trim: '#e2d6bf', shutter: '#8a6a4a', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 1.0, pitch: 0.32 },
  // casa beige con gelosie in cotto (foto 9) e casa gialla
  367672116: { h: 7.2, floors: 2, groundH: 3.2, wall: '#dccbab', trim: '#e7dcc6', lattice: 0.7, shutter: '#f0efe9', shutterType: 'roller', frame: '#b08a3a', roof: 'hip', roofCol: '#8f5a46', eave: 1.1, pitch: 0.32, winW: 1.2 },
  367671379: { h: 7.4, floors: 2, wall: '#ecc54e', trim: '#f2e5c0', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.9, pitch: 0.34, chimneys: 1 },
  // villa bianca con leone in pietra (foto 10)
  367670644: { h: 8.8, floors: 2, groundH: 3.6, wall: '#f2efe9', trim: '#dcd7cc', surround: 0.2, grates: true, shutter: null, frame: '#4a4a4a', roof: 'hip', roofCol: '#8a5a48', eave: 0.9, pitch: 0.36, chimneys: 1, decorate: lion },
  // villa gialla con portico (foto 11)
  367670120: { h: 7.6, floors: 2, groundH: 3.4, ground: 'portico', arches: true, porticoPlain: true, bay: 3.2, porticoDepth: 2.2, wall: '#efd47e', trim: '#f4ead0', shutter: '#6a4a30', roof: 'hip', roofCol: '#a35a40', eave: 0.9, pitch: 0.36, chimneys: 2 },
  // casa bianca dietro il capitello (foto 12)
  367673365: { h: 8.6, floors: 2, groundH: 3.4, ground: 'portico', arches: true, porticoPlain: true, bay: 3.4, porticoDepth: 2.0, wall: '#f3f1ec', trim: '#e2ded5', shutter: '#4a4a44', roof: 'hip', roofCol: '#9a5a44', eave: 0.8, pitch: 0.38, chimneys: 2 },
};

// planimetrie da trattare come aiuola/aiuole rialzate (non edifici)
const PLANTERS = new Set([367672103]);

// villetta veneta generica, coerente con le foto
function genericSpec(bd, rand) {
  const area = bd.area ?? 80;
  const small = area < 40 || bd.k === 'shed' || bd.k === 'garage';
  const floors = small ? 1 : Math.max(1, Math.min(3, Math.round((bd.h || 6) / 3.1)));
  const walls = ['#efe8da', '#ead9b8', '#e9c56a', '#e6a98e', '#e79a62', '#f0ece4', '#dccbab', '#e8d3a8', '#efcdb8', '#d9c09a'];
  const wall = walls[Math.floor(rand() * walls.length)];
  const roller = rand() < 0.65;
  const sh = roller ? ['#6b4a3a', '#3d6b55', '#ece8de', '#8a6a4a', '#c98a5a', '#2c6672'] : ['#3e5c40', '#6a4a30', '#2e4a36', '#7a2a22'];
  return {
    h: small ? 3.0 : floors * 3.0 + 0.5, floors, groundH: small ? 3.0 : 3.0,
    ground: !small && rand() < 0.3 ? 'garage' : 'windows', garage: ['#6a3e2e', '#3f7a5c', '#b9b9b6', '#8a6a4a'][Math.floor(rand() * 4)], garages: 2,
    wall, trim: '#efe9de', shutter: sh[Math.floor(rand() * sh.length)], shutterType: roller ? 'roller' : 'wood',
    roof: small ? 'gable' : 'hip', roofCol: ['#8f5a46', '#9a5a44', '#7e5040', '#a3644a'][Math.floor(rand() * 4)],
    eave: small ? 0.4 : 0.8 + rand() * 0.5, pitch: 0.3 + rand() * 0.12,
    longBalcony: !small && floors >= 2 && rand() < 0.3 ? [1] : null, railStep: 0.14 + rand() * 0.1,
    ac: 0.35, winW: 1.0 + rand() * 0.3, spacing: 2.9 + rand() * 0.6, chimneys: small ? 0 : undefined,
    downpipes: !small,
  };
}

// ================================================================ via G. Verdi (da via Chiesa verso via Marconi)
function conifer(kit, x, z, rand, h = 14, col = ['#3e5a34', '#456238', '#38532f']) {
  addTree('fir', x, z, h, { tint: leafTint(col[0], 0.6) });
}
function cypress(kit, x, z, h = 8) {
  addTree('pine', x, z, h + 1.6, { tint: 0xa8c49a, w: 0.32 });
}
function umbrellaPine(kit, x, z) {
  addTree('broad', x, z, 13, { tint: leafTint('#3e5a2e', 0.55), w: 1.3 });
}

function posterTex(seed) {
  return canvasTex('poster' + Math.round(seed), 96, 144, (g, w, h) => {
    const r = mulberry(Math.round(seed * 100));
    const c1 = `hsl(${r() * 360},60%,35%)`, c2 = `hsl(${r() * 360},50%,15%)`;
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.85)'; g.beginPath(); g.arc(w / 2, h * 0.42, 22, 0, 7); g.fill();
    g.fillStyle = '#f4f1ea'; g.font = 'bold 16px Arial'; g.textAlign = 'center'; g.fillText('IN SALA', w / 2, h - 30); g.font = '11px Arial'; g.fillText('ORE 21.00', w / 2, h - 14);
  });
}

function cinema(kit, d) {
  // cinema parrocchiale: corpo d'ingresso in mattoni con fascia rossa e scritta, pensilina, locandine
  const { L, F, ctx } = d;
  const a0 = 1.0, a1 = Math.max(a0 + 6, Math.min(L - 3.6, 12.5)), D = 3.0, H = 7.4;
  kit.box('brick', '#ffffff', a0, a1, 0, 4.9, 0, D);
  kit.box('plaster', '#b3262a', a0 - 0.05, a1 + 0.05, 4.9, H, -0.05, D + 0.05);
  kit.box('matte', '#e9e5dc', a0 - 0.15, a1 + 0.15, H, H + 0.25, -0.1, D + 0.2);
  kit.box('dark', '#5a4a40', a0, a1, H + 0.25, H + 0.3, 0, D);
  ctx.sign(F, a0 + (a1 - a0) * 0.6, 6.15, D + 0.07, Math.min(6, (a1 - a0) * 0.8), 1.5, 'San Francesco', { bg: null, fg: '#f6f2ea', font: 'italic 128px "Segoe Script", "Brush Script MT", cursive', h: 160 });
  const c = a0 + (a1 - a0) * 0.42;
  kit.box('glass', '#2c3238', c - 1.6, c + 1.6, 0, 2.6, D, D + 0.04);
  for (const x of [c - 1.6, c, c + 1.6]) kit.box('dark', '#3a3a3a', x - 0.05, x + 0.05, 0, 2.6, D, D + 0.07);
  kit.box('matte', '#7a2020', c - 2.4, c + 2.4, 3.0, 3.35, D, D + 1.7);
  for (const x of [c - 2.2, c + 2.2]) kit.box('dark', '#4a4a4a', x - 0.05, x + 0.05, 2.0, 3.0, D + 0.05, D + 1.6);
  ctx.sign(F, c, 3.17, D + 1.71, 2.6, 0.3, 'CINEMA', { bg: null, fg: '#f4f1ea', font: 'bold 80px Arial', h: 92 });
  for (const x of [a0 + 0.5, a1 - 1.5]) { kit.box('dark', '#2a2a2a', x, x + 1.0, 0.9, 2.4, D, D + 0.08); ctx.plane(F, x + 0.5, 1.65, D + 0.09, 0.85, 1.3, posterTex(x)); }
  kit.box('matte', '#cfc9bc', a0 - 0.2, a1 + 0.2, 0, 0.15, D, D + 1.9); // gradino d'ingresso
  // corpo bianco: balconcino con ringhiera e finestra alta
  kit.box('matte', '#e6e2d8', L - 3.3, L - 0.3, 4.85, 5.0, 0, 1.0);
  railing(kit, L - 3.2, L - 0.4, 5.0, 0.95, 1.0, 0.12, '#3a3a3a');
  kit.box('glass', '#2a3036', L - 2.5, L - 1.1, 5.0, 7.2, 0, 0.04);
  const pts = [[a0, 0], [a1, 0], [a1, D], [a0, D]].map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(F.M); return [v.x, v.z]; });
  ctx.world.collision.addPolygon(pts, H);
}

function shedFront(kit, d) {
  // capannone con grandi vetrate a griglia (foto 7)
  const { L } = d;
  const x0 = 0.6, x1 = Math.max(2, L * 0.62);
  kit.box('matte', '#c9c9c4', 0, L, 0, 1.0, 0, 0.06);
  kit.box('glass', '#9aaab2', x0, x1, 1.0, 4.4, 0, 0.03);
  for (let x = x0; x <= x1 + 0.01; x += 0.45) kit.box('matte', '#f0f2f0', x - 0.025, x + 0.025, 1.0, 4.4, 0.03, 0.06);
  for (let y = 1.0; y <= 4.41; y += 0.57) kit.box('matte', '#f0f2f0', x0, x1, y - 0.025, y + 0.025, 0.03, 0.06);
  kit.box('slats', '#c8ccce', x1 + 0.6, L - 0.6, 0, 3.8, 0, 0.06);
  kit.box('dark', '#7a7e80', x1 + 0.5, L - 0.5, 3.8, 3.9, 0, 0.12);
}

const outerStair = (rail, stepCol = '#e9e4da') => (kit, d) => {
  const { L, groundH } = d;
  const s0 = L * 0.12, n = 11, st = 0.3, land = s0 + n * st;
  for (let i = 0; i < n; i++) kit.box('matte', stepCol, s0 + i * st, s0 + (i + 1) * st, 0, ((i + 1) * groundH) / n, 0, 1.1);
  for (let i = 0; i < n; i += 1) kit.box('dark', rail, s0 + i * st + 0.14, s0 + i * st + 0.16, ((i + 1) * groundH) / n, ((i + 1) * groundH) / n + 1.0, 1.05, 1.08);
  kit.box('matte', stepCol, land, land + 1.6, groundH - 0.15, groundH, 0, 1.4);
  kit.box('plaster', stepCol, land + 1.2, land + 1.6, 0, groundH - 0.15, 1.0, 1.4);
  railing(kit, land, land + 1.6, groundH, 1.35, 1.0, 0.1, rail);
  kit.box('matte', '#6a4a30', land + 0.3, land + 1.3, groundH, groundH + 2.3, 0, 0.06);
  kit.box('dark', '#5a5a5a', land - 0.1, land + 1.7, groundH + 2.55, groundH + 2.65, 0, 1.0);
};

function redHouse(kit, d) {
  outerStair('#d8d8d4')(kit, d);
  const y = d.groundH + d.floorH + 0.2;
  kit.arc('matte', '#efe7da', d.L * 0.72, y, 0.42, 0.1, 0.05, Math.PI * 2, 4, 20);
  kit.disk('glass', '#20262b', d.L * 0.72, y, 0.36, 0, 0.04, 16);
}

function pinkVilla(kit, d) {
  const { L, groundH } = d;
  const a0 = L * 0.08, a1 = L * 0.55;
  kit.box('matte', '#f2ece4', a0, a1, groundH - 0.2, groundH, 0, 1.6);
  railing(kit, a0, a1, groundH, 1.55, 0.95, 0.09, '#f4f4f0');
  const n = 14, w = (a1 - a0) / n;
  for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w, 0.05, 1.8); g.rotateX(0.45); g.translate(a0 + w * (i + 0.5), groundH + 2.45, 0.85); kit.add('matte', g, i % 2 ? '#b98a62' : '#efe6d6'); }
  for (let i = 0; i < n; i++) { kit.box('matte', i % 2 ? '#b98a62' : '#efe6d6', a0 + w * i, a0 + w * (i + 1), groundH + 1.75, groundH + 2.05, 1.62, 1.66); }
  for (let i = 0; i < 10; i++) kit.box('matte', '#efe9e1', a1 + 0.2 + i * 0.3, a1 + 0.5 + i * 0.3, 0, groundH - i * 0.31, 0, 1.2);
  // vasi e tavolino in giardino
  for (const x of [a0 + 0.5, a0 + 2.2, a1 - 0.6]) { const g = new THREE.CylinderGeometry(0.3, 0.22, 0.5, 10); g.translate(x, 0.25, 2.2); kit.add('matte', g, '#e9e4dc'); const p = new THREE.IcosahedronGeometry(0.4, 0); p.translate(x, 0.85, 2.2); kit.add('leaf', p, '#5a8a3a'); }
}

// padiglione in sassi con orologio all'imbocco della via (foto 1)
function clockPavilion(kit, bd, ctx) {
  const poly = bd.poly.map(W);
  const H = 3.4;
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    kit.box('pebble', '#ffffff', 0, F.len, 0, H, -0.35, 0);
    kit.box('plaster', '#efe9dc', -0.05, F.len + 0.05, 0, 0.35, 0, 0.06);
  }
  const ob = obb(poly);
  const pitch = 0.5;
  hipRoof(kit, 'roof', '#a8603f', ob, H, { eave: 0.7, pitch, gable: true, gableMat: 'pebble', gableColor: '#ffffff' });
  // travetti in legno sotto la gronda
  kit.base = ob.M;
  for (let x = -ob.L / 2 - 0.6; x <= ob.L / 2 + 0.6; x += 0.55) for (const s of [1, -1]) kit.box('matte', '#7a4a2a', x - 0.06, x + 0.06, H - 0.35, H - 0.2, s > 0 ? ob.W / 2 : -ob.W / 2 - 0.7, s > 0 ? ob.W / 2 + 0.7 : -ob.W / 2);
  // orologio sul timpano rivolto verso via Chiesa (sud)
  const dir = new THREE.Vector3(1, 0, 0).transformDirection(ob.M);
  const end = dir.z > 0 ? 1 : -1;
  kit.base = ob.M.clone().multiply(new THREE.Matrix4().makeRotationY(end * Math.PI / 2));
  const z0 = ob.L / 2 + 0.02, cy = H + 0.25;
  kit.box('plaster', '#f2eee6', -0.25, 0.25, 0.3, cy - 0.7, z0, z0 + 0.18);
  kit.box('plaster', '#f2eee6', -0.4, 0.4, 0.3, 0.6, z0, z0 + 0.25);
  kit.arc('plaster', '#f2eee6', 0, cy, 0.78, 0.16, z0 + 0.08, Math.PI * 2, 6, 28);
  kit.disk('matte', '#f4f2ec', 0, cy, 0.66, z0, z0 + 0.1, 28);
  for (let h = 0; h < 12; h++) { const g = new THREE.BoxGeometry(0.04, 0.13, 0.02); g.translate(0, 0.55, 0); g.rotateZ((h / 12) * Math.PI * 2); g.translate(0, cy, z0 + 0.11); kit.add('dark', g, '#2a2a2a'); }
  const hand = (len, ang) => { const g = new THREE.BoxGeometry(0.04, len, 0.02); g.translate(0, len / 2, 0); g.rotateZ(ang); g.translate(0, cy, z0 + 0.13); kit.add('dark', g, '#1a1a1a'); };
  hand(0.38, 0.55); hand(0.55, -2.6);
  kit.base = new THREE.Matrix4();
  bd.h = H + 1.5; if (bd.collider) bd.collider.height = bd.h;
}

const MODERN = { h: 6.6, floors: 2, groundH: 3.0, ground: 'garage', garage: '#8a8d90', garages: 2, wall: '#f4f4f2', trim: '#e6e6e3', shutter: '#8a8d90', shutterType: 'roller', roof: 'hip', roofCol: '#5a5e63', eave: 0.5, pitch: 0.22, chimneys: 0, surround: 0.05 };
const PINKV = { h: 7, floors: 2, groundH: 3.2, wall: '#efd3c8', trim: '#f6f1ea', shutter: '#efe8de', shutterType: 'roller', roof: 'hip', roofCol: '#9a5a44', eave: 1.1, pitch: 0.32 };
const VV_SPECS = {
  367673334: { h: 3.8, floors: 1, groundH: 3.8, wall: '#efe6cf', trim: '#e6dcc2', pebbleBase: 1.2, blank: true, roof: 'gable', roofCol: '#a6603f', eave: 0.9, pitch: 0.35, chimneys: 0 },
  367672887: { h: 10, floors: 3, wall: '#ece2c8', trim: '#ddd3b8', shutter: '#3e5c40', closed: 0.85, roof: 'hip', roofCol: '#8f5a46', eave: 0.7, pitch: 0.32 },
  367671774: { h: 6.6, floors: 2, wall: '#efece6', trim: '#e3dfd6', shutter: '#7a5a40', shutterType: 'roller', longBalcony: [1], roof: 'hip', roofCol: '#8a5a48', eave: 1.0, pitch: 0.32 },
  367672289: { h: 6.8, floors: 2, groundH: 3.0, wall: '#efece4', trim: '#e3dfd6', shutter: '#a5a5a0', shutterType: 'roller', roof: 'hip', roofCol: '#9a5a44', eave: 1.0, pitch: 0.32, decorate: outerStair('#e8e8e4') },
  367671560: { h: 7, floors: 2, groundH: 3.2, wall: '#d8604c', trim: '#efe7da', shutter: '#efe8de', shutterType: 'roller', roof: 'hip', roofCol: '#8a5242', eave: 1.1, pitch: 0.34, decorate: redHouse },
  367674105: { h: 6.6, floors: 2, groundH: 3.0, wall: '#eeebe4', trim: '#e2ded4', grates: true, shutter: '#cfc9bd', shutterType: 'roller', longBalcony: [1], railCol: '#6a4a30', roof: 'hip', roofCol: '#8f5a46', eave: 1.1, pitch: 0.32 },
  367676016: { h: 10, floors: 1, groundH: 10, wall: '#f1efea', trim: '#e6e2d8', roof: 'flat', blank: true, downpipes: false, decorate: cinema },
  367671057: { h: 6.6, floors: 2, wall: '#ead6bd', trim: '#f2ebe0', shutter: '#5a4a3a', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 1.0, pitch: 0.3, winW: 1.2 },
  367673453: { ...PINKV, decorate: pinkVilla }, 367674409: PINKV,
  367672707: MODERN, 367670084: MODERN,
  367674465: { h: 6.4, floors: 2, wall: '#f0efea', trim: '#e6e4de', shutter: '#d8d4ca', shutterType: 'roller', longBalcony: [1], railCol: '#e8e8e4', railStep: 0.1, roof: 'hip', roofCol: '#8a5a48', eave: 1.0, pitch: 0.3 },
  367675244: { h: 5.4, floors: 1, groundH: 5.4, wall: '#b3b6b4', trim: '#a0a3a2', roof: 'gable', roofCol: '#a65a40', pitch: 0.28, eave: 0.5, blank: true, decorate: shedFront, chimneys: 0 },
};
// ================================================================ via G. Marconi (da via Verdi verso la piazza)
// lato destro (sd +1) = nord-ovest: parco di Villa Gallarati Scotti, poi case; lato sinistro (sd -1) = ciclabile e case

// ---- Villa Gallarati Scotti: corpo centrale a tre piani con portale ad arco, balcone, frontone e altana;
// due ali basse a due piani; intonaco bianco, scuri color ocra (foto del fronte)
const VGS = { center: 367675101, west: 367673362, east: 367671060, chapel: 367670998 };
const V_WALL = '#f4f1ea', V_TRIM = '#fbfaf5', V_SH = '#d6a548';
function southEdge(edges) {
  let best = null, bs = -Infinity;
  for (const e of edges) if (e.len > 3 && e.N[1] > bs) { bs = e.N[1]; best = e; }
  return best;
}
function vWin(kit, x, y, w, h, rand, arch = false) {
  kit.box('glass', '#1d2328', x - w / 2, x + w / 2, y, y + h, 0, 0.04);
  if (arch) kit.halfDisk('glass', '#1d2328', x, y + h, w / 2, 0, 0.04, 14);
  const t = 0.14;
  kit.box('matte', V_TRIM, x - w / 2 - t, x - w / 2, y - 0.05, y + h, 0, 0.08);
  kit.box('matte', V_TRIM, x + w / 2, x + w / 2 + t, y - 0.05, y + h, 0, 0.08);
  if (arch) kit.arc('matte', V_TRIM, x, y + h, w / 2 + t / 2, t / 2, 0.05, Math.PI, 4, 14);
  else kit.box('matte', V_TRIM, x - w / 2 - t, x + w / 2 + t, y + h, y + h + 0.16, 0, 0.1);
  kit.box('matte', V_TRIM, x - w / 2 - 0.22, x + w / 2 + 0.22, y - 0.14, y, 0, 0.16);
  if (rand() < 0.75) { // scuri chiusi color ocra
    kit.box('slats', V_SH, x - w / 2, x, y, y + h, 0.05, 0.09);
    kit.box('slats', V_SH, x, x + w / 2, y, y + h, 0.05, 0.09);
  } else {
    kit.box('slats', V_SH, x - w - 0.14, x - w / 2 - 0.14, y, y + h, 0.02, 0.06);
    kit.box('slats', V_SH, x + w / 2 + 0.14, x + w + 0.14, y, y + h, 0.02, 0.06);
  }
}
function villaBlock(kit, bd, { floors, eave, pitch, center = false }) {
  const poly = bd.poly.map(W);
  const rand = mulberry(bd.id);
  const edges = edgesOf(poly);
  const fe = southEdge(edges);
  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    const L = F.len, isF = e === fe;
    kit.box('plaster', V_WALL, 0, L, 0, eave, -0.4, 0);
    kit.box('matte', '#e4dfd3', -0.05, L + 0.05, 0, 0.55, 0, 0.08); // zoccolo
    kit.box('matte', V_TRIM, -0.15, L + 0.15, eave - 0.5, eave, 0, 0.35); // cornicione
    kit.box('matte', V_TRIM, 0, 0.4, 0.55, eave - 0.5, 0, 0.06); // cantonali
    kit.box('matte', V_TRIM, L - 0.4, L, 0.55, eave - 0.5, 0, 0.06);
    for (const f of floors.slice(1)) kit.box('matte', V_TRIM, 0, L, f[0] - 0.55, f[0] - 0.4, 0, 0.08); // marcapiani
    if (L < 3) continue;
    const n = Math.max(1, Math.round(L / (center && isF ? 4.4 : 3.8)));
    const mid = Math.floor(n / 2);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * L) / n;
      floors.forEach(([y, h, w], k) => {
        if (isF && i === mid && n % 2 === 1 && (center || k === 0)) return; // asse centrale: portale, balcone
        vWin(kit, x, y, w, h, rand);
      });
    }
    if (!isF || n % 2 === 0) continue;
    const c = ((mid + 0.5) * L) / n;
    // portale ad arco con cornice in pietra
    const dh = center ? 4.6 : 3.4, dw = center ? 1.3 : 0.95;
    kit.box('matte', '#5a4632', c - dw, c + dw, 0.3, dh, 0, 0.05);
    kit.halfDisk('matte', '#5a4632', c, dh, dw, 0, 0.05, 16);
    kit.box('matte', V_TRIM, c - dw - 0.3, c - dw, 0.3, dh, 0, 0.14);
    kit.box('matte', V_TRIM, c + dw, c + dw + 0.3, 0.3, dh, 0, 0.14);
    kit.arc('matte', V_TRIM, c, dh, dw + 0.15, 0.15, 0.08, Math.PI, 4, 16);
    kit.box('matte', '#d9d3c6', c - dw - 0.6, c + dw + 0.6, 0, 0.3, 0, 0.9); // gradino
    if (!center) continue;
    // piano nobile: portafinestra ad arco e balcone con balaustra su mensole
    const yb = floors[1][0] - 0.3;
    kit.box('matte', '#efebe2', c - 1.9, c + 1.9, yb - 0.22, yb, 0, 1.05);
    for (const xm of [c - 1.5, c, c + 1.5]) kit.box('matte', '#e6e1d5', xm - 0.15, xm + 0.15, yb - 0.75, yb - 0.22, 0, 0.9);
    for (let k = c - 1.75; k <= c + 1.76; k += 0.22) { const g = new THREE.CylinderGeometry(0.06, 0.08, 0.75, 6); g.translate(k, yb + 0.38, 0.95); kit.add('matte', g, '#f1eee6'); }
    for (const xs of [c - 1.8, c + 1.8]) kit.box('matte', '#efebe2', xs - 0.1, xs + 0.1, yb, yb + 0.95, 0.05, 1.05);
    kit.box('matte', '#efebe2', c - 1.9, c + 1.9, yb + 0.78, yb + 0.9, 0.05, 1.05);
    kit.box('matte', '#efebe2', c - 0.15, c + 0.15, yb, yb + 0.9, 0.05, 1.05);
    kit.box('glass', '#1d2328', c - 0.7, c + 0.7, yb, yb + 2.5, 0, 0.04);
    kit.halfDisk('glass', '#1d2328', c, yb + 2.5, 0.7, 0, 0.04, 16);
    kit.arc('matte', V_TRIM, c, yb + 2.5, 0.85, 0.15, 0.06, Math.PI, 4, 16);
    kit.box('matte', V_TRIM, c - 0.98, c - 0.7, yb, yb + 2.5, 0, 0.1);
    kit.box('matte', V_TRIM, c + 0.7, c + 0.98, yb, yb + 2.5, 0, 0.1);
    kit.box('slats', V_SH, c - 0.7, c + 0.7, yb + 0.05, yb + 2.4, 0.05, 0.08);
    // ultimo piano: finestra sull'asse
    vWin(kit, c, floors[2][0], floors[2][2], floors[2][1], rand);
    // frontone triangolare sulle tre campate centrali con oculo
    const pw = (L * 0.62) / 2, ph = pw * 0.36;
    kit.prism('matte', V_TRIM, [[c - pw - 0.35, eave - 0.05], [c + pw + 0.35, eave - 0.05], [c, eave + ph + 0.3]], -0.5, 0.3);
    kit.prism('plaster', V_WALL, [[c - pw + 0.15, eave + 0.08], [c + pw - 0.15, eave + 0.08], [c, eave + ph - 0.12]], 0.3, 0.36);
    kit.disk('glass', '#2a3036', c, eave + ph * 0.38, 0.42, 0.36, 0.4, 16);
    kit.arc('matte', V_TRIM, c, eave + ph * 0.38, 0.48, 0.08, 0.4, Math.PI * 2, 4, 16);
  }
  kit.base = new THREE.Matrix4();
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#a45f42', ob, eave, { eave: 0.75, pitch });
  kit.base = new THREE.Matrix4();
  if (center) {
    // altana (belvedere) quadrata con tre finestre ad arco per lato e tetto a padiglione
    const A = 7.0, y0 = eave + 1.2, y1 = eave + 6.4;
    for (let k = 0; k < 4; k++) {
      kit.base = ob.M.clone().multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(-A / 2, 0, A / 2));
      kit.box('plaster', V_WALL, 0, A, y0, y1, -0.3, 0);
      kit.box('matte', V_TRIM, -0.1, A + 0.1, y1 - 0.35, y1, 0, 0.25);
      kit.box('matte', V_TRIM, 0, 0.3, y0, y1, 0, 0.05);
      for (const x of [A * 0.25, A * 0.5, A * 0.75]) vWin(kit, x, y0 + 1.3, 0.9, 2.2, rand, true);
    }
    kit.base = new THREE.Matrix4();
    hipRoof(kit, 'roof', '#a45f42', { M: ob.M, L: A, W: A }, y1, { eave: 0.45, pitch: 0.42 });
    const chim = [[-ob.L * 0.3, -ob.W * 0.25], [ob.L * 0.3, ob.W * 0.25]];
    for (const [cx, cz] of chim) { kit.base = ob.M; kit.box('plaster', V_WALL, cx - 0.35, cx + 0.35, eave + 1.5, eave + 3.6, cz - 0.35, cz + 0.35); kit.box('roof', '#a45f42', cx - 0.5, cx + 0.5, eave + 3.6, eave + 3.8, cz - 0.5, cz + 0.5); }
    kit.base = new THREE.Matrix4();
  }
  bd.h = eave + 2.5; if (bd.collider) bd.collider.height = bd.h;
}
// la villa è più grande di quanto dicono le impronte OSM (si deve vedere da via Marconi, in fondo al viale):
// growVilla ingrandisce la pianta del complesso di VGS_PLAN, qui i piani si alzano di VGS_UP
const VGS_PLAN = 1.8, VGS_UP = 1.4;
const vUp = (floors) => floors.map(([y, h, w]) => [y * VGS_UP, h * VGS_UP, w * 1.2]);
const villaCenter = (kit, bd) => villaBlock(kit, bd, { center: true, eave: 12.2 * VGS_UP, pitch: 0.33, floors: vUp([[1.0, 2.3, 1.15], [5.3, 2.5, 1.2], [9.6, 1.5, 1.0]]) });
const villaWing = (kit, bd) => villaBlock(kit, bd, { eave: 7.8 * VGS_UP, pitch: 0.42, floors: vUp([[1.0, 2.2, 1.1], [4.9, 1.9, 1.05]]) });
function growVilla(map) { // pianta del corpo centrale e delle ali scalata attorno al centro del complesso
  const bs = [VGS.center, VGS.west, VGS.east].map((id) => map.buildings.find((b) => b.id === id)).filter(Boolean);
  if (!bs.length || bs[0].grown) return;
  let cx = 0, cy = 0, n = 0;
  for (const b of bs) for (const [x, y] of b.poly) { cx += x; cy += y; n++; }
  cx /= n; cy /= n;
  for (const b of bs) { b.poly = b.poly.map(([x, y]) => [cx + (x - cx) * VGS_PLAN, cy + (y - cy) * VGS_PLAN]); b.grown = true; }
}

// ---- cappella funeraria neogotica (1848-50) accanto alla villa: mattoni rosati, frontone acuto con
// pinnacoli, portale a sesto acuto con ghimberga, rosone e campaniletto a guglia
function chapelGS(kit, bd) {
  const poly = bd.poly.map(W);
  const ob = obb(poly);
  const dir = new THREE.Vector3(1, 0, 0).transformDirection(ob.M);
  const end = dir.z > 0 ? 1 : -1; // facciata verso sud (verso la villa e via Marconi)
  const M = ob.M.clone().multiply(new THREE.Matrix4().makeRotationY((end * Math.PI) / 2));
  kit.base = M;
  const hw = ob.W / 2, hl = ob.L / 2, H = 5.2, rise = hw * 1.55, BR = '#f3c4b4', ST = '#efe9dc';
  kit.box('brick', BR, -hw, hw, 0, H, -hl, hl);
  kit.box('matte', ST, -hw - 0.08, hw + 0.08, 0, 0.5, -hl - 0.08, hl + 0.08);
  for (const z of [hl, -hl]) kit.prism('brick', BR, [[-hw, H], [hw, H], [0, H + rise]], z > 0 ? hl - 0.3 : -hl, z > 0 ? hl : -hl + 0.3);
  // falde ripide
  const sl = Math.hypot(hw, rise) + 0.35, ang = Math.atan2(rise, hw);
  for (const sg of [1, -1]) { const g = new THREE.BoxGeometry(sl, 0.14, ob.L + 0.5); g.rotateZ(sg * ang); g.translate((sg * -hw) / 2 + sg * 0.05, H + rise / 2 + 0.12, 0); kit.add('roof', g, '#6f5f58'); }
  // copertina in pietra dei timpani e pinnacoli a gattoni
  for (const z of [hl + 0.12, -hl - 0.12]) for (const sg of [1, -1]) {
    const g = new THREE.BoxGeometry(sl, 0.2, 0.3); g.rotateZ(sg * -ang); g.translate((sg * hw) / 2, H + rise / 2 + 0.15, z); kit.add('matte', g, ST);
    for (let k = 1; k < 4; k++) { const c = new THREE.ConeGeometry(0.1, 0.35, 4); c.translate(sg * hw * (1 - k / 4), H + rise * (k / 4) + 0.35, z); kit.add('matte', c, ST); }
  }
  // contrafforti d'angolo con pinnacoli
  for (const [x, z] of [[-hw, hl], [hw, hl], [-hw, -hl], [hw, -hl]]) {
    kit.box('brick', BR, x - 0.28, x + 0.28, 0, H + 0.6, z - 0.28, z + 0.28);
    kit.box('matte', ST, x - 0.32, x + 0.32, H + 0.6, H + 0.75, z - 0.32, z + 0.32);
    const p = new THREE.ConeGeometry(0.3, 1.7, 4); p.rotateY(Math.PI / 4); p.translate(x, H + 1.6, z); kit.add('matte', p, ST);
    const f = new THREE.SphereGeometry(0.09, 6, 4); f.translate(x, H + 2.5, z); kit.add('matte', f, ST);
  }
  // portale a sesto acuto con ghimberga
  const zf = hl;
  kit.prism('matte', ST, [[-1.0, 0.5], [1.0, 0.5], [1.0, 2.7], [0.7, 3.5], [0, 4.0], [-0.7, 3.5], [-1.0, 2.7]], zf, zf + 0.12);
  kit.prism('matte', '#4d3426', [[-0.7, 0.5], [0.7, 0.5], [0.7, 2.6], [0.45, 3.25], [0, 3.6], [-0.45, 3.25], [-0.7, 2.6]], zf + 0.12, zf + 0.16);
  kit.prism('matte', ST, [[-1.25, 3.6], [1.25, 3.6], [0, 5.2]], zf + 0.05, zf + 0.25);
  kit.prism('brick', BR, [[-0.85, 3.8], [0.85, 3.8], [0, 4.85]], zf + 0.25, zf + 0.28);
  kit.disk('matte', ST, 0, 4.15, 0.22, zf + 0.28, zf + 0.32, 3);
  const fin = new THREE.ConeGeometry(0.1, 0.5, 4); fin.translate(0, 5.45, zf + 0.15); kit.add('matte', fin, ST);
  // rosone
  kit.disk('glass', '#3a4450', 0, H + 0.9, 0.55, zf, zf + 0.05, 16);
  kit.arc('matte', ST, 0, H + 0.9, 0.6, 0.1, zf + 0.05, Math.PI * 2, 4, 16);
  for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(0.05, 1.05, 0.04); g.rotateZ((k / 6) * Math.PI); g.translate(0, H + 0.9, zf + 0.07); kit.add('matte', g, ST); }
  // monofore a sesto acuto sui fianchi
  for (const sx of [hw, -hw]) for (const z of [-hl * 0.45, hl * 0.35]) {
    kit.box('glass', '#2c343c', sx - 0.03, sx + 0.03, 1.8, 3.6, z - 0.3, z + 0.3);
    const g = new THREE.BoxGeometry(0.08, 0.42, 0.42); g.rotateX(Math.PI / 4); g.translate(sx, 3.6, z); kit.add('glass', g, '#2c343c');
    kit.box('matte', ST, sx - 0.06, sx + 0.06, 1.7, 1.8, z - 0.4, z + 0.4);
  }
  // campaniletto sul colmo della facciata con guglia ottagonale e croce
  const yb = H + rise - 0.3, zb = hl - 0.5;
  kit.box('brick', BR, -0.45, 0.45, yb, yb + 1.9, zb - 0.45, zb + 0.45);
  kit.box('dark', '#1c1c1c', -0.2, 0.2, yb + 0.7, yb + 1.6, zb + 0.4, zb + 0.47);
  kit.box('matte', ST, -0.55, 0.55, yb + 1.9, yb + 2.05, zb - 0.55, zb + 0.55);
  const sp = new THREE.ConeGeometry(0.55, 3.2, 8); sp.translate(0, yb + 3.65, zb); kit.add('matte', sp, ST);
  kit.box('dark', '#3a3a3a', -0.03, 0.03, yb + 5.2, yb + 5.9, zb - 0.03, zb + 0.03);
  kit.box('dark', '#3a3a3a', -0.2, 0.2, yb + 5.6, yb + 5.66, zb - 0.03, zb + 0.03);
  for (let k = 0; k < 3; k++) kit.box('matte', '#d9d3c6', -1.1 - k * 0.2, 1.1 + k * 0.2, 0.17 * k, 0.17 * (k + 1), hl, hl + 0.9 - k * 0.3);
  kit.base = new THREE.Matrix4();
  bd.h = yb + 6; if (bd.collider) bd.collider.height = bd.h;
}

// ---- rudere coperto d'edera (foto 7)
function ivyRuin(kit, bd) {
  const poly = bd.poly.map(W);
  const r = mulberry(bd.id);
  const H = 5.4;
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    kit.box('plaster', '#b9b1a2', 0, F.len, 0, H, -0.35, 0);
    if (F.len > 4) { kit.box('dark', '#1e1c1a', F.len * 0.3, F.len * 0.3 + 0.9, 2.9, 4.2, 0, 0.03); kit.box('dark', '#1e1c1a', F.len * 0.65, F.len * 0.65 + 0.9, 0.8, 2.8, 0, 0.03); }
    for (let k = 0; k < F.len * 3; k++) {
      const x = r() * F.len, y = r() * H * (r() < 0.6 ? 1 : 0.6);
      const b = new THREE.IcosahedronGeometry(0.45 + r() * 0.55, 0); b.scale(1, 1, 0.45); b.translate(x, y, 0.1);
      kit.add('leaf', b, ['#3d5e2a', '#4a6c30', '#56763a', '#355226'][k % 4]);
    }
  }
  kit.base = new THREE.Matrix4();
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#8a6a58', ob, H, { eave: 0.4, pitch: 0.45, gable: true, gableMat: 'plaster', gableColor: '#b9b1a2' });
  kit.base = new THREE.Matrix4();
  for (let k = 0; k < 14; k++) { // edera anche sul tetto
    const b = new THREE.IcosahedronGeometry(0.6 + r() * 0.6, 0); b.translate(ob.cx + (r() - 0.5) * ob.L, H + 0.5 + r() * 1.2, ob.cz + (r() - 0.5) * ob.W);
    kit.add('leaf', b, ['#3d5e2a', '#4a6c30'][k % 2]);
  }
  bd.h = H + 2; if (bd.collider) bd.collider.height = bd.h;
}

// ---- decorazioni di facciata
function showroomFront(kit, d) { // showroom arancione con tettoia in coppi (foto 4-5)
  const { L, groundH, ctx, F } = d;
  const g = new THREE.BoxGeometry(L + 0.6, 0.12, 1.5); g.rotateX(0.32); g.translate(L / 2, groundH + 0.1, 0.7); kit.add('roof', g, '#9c5a40');
  kit.box('matte', '#6a4a36', -0.3, L + 0.3, groundH - 0.2, groundH - 0.05, 0, 1.4);
  for (const x of [0.4, L / 2, L - 0.4]) kit.box('matte', '#6a4a36', x - 0.08, x + 0.08, 0, groundH - 0.1, 1.25, 1.4);
  ctx.sign(F, L * 0.3, groundH - 0.75, 0.09, 2.4, 0.4, 'SHOW ROOM', { bg: null, fg: '#f4f1ea', font: 'bold 72px Arial', h: 85 });
  ctx.sign(F, L * 0.72, groundH - 0.75, 0.09, 2.4, 0.4, 'ARREDO BAGNO', { bg: null, fg: '#f4f1ea', font: 'bold 60px Arial', h: 85 });
}
function pizzeriaFront(kit, d) { // edificio moderno: piano terra vetrato, balconi continui a doghe in legno (foto 7)
  const { L, groundH, floorH, ctx, F } = d;
  kit.box('glass', '#2a3138', 0.4, L - 0.4, 0.3, groundH - 0.4, 0, 0.05);
  for (let x = 0.4; x <= L - 0.39; x += (L - 0.8) / 4) kit.box('matte', '#3b3f44', x - 0.05, x + 0.05, 0.3, groundH - 0.4, 0, 0.08);
  kit.box('matte', '#3b3f44', 0, L, groundH - 0.4, groundH - 0.25, 0, 1.6);
  ctx.sign(F, L / 2, groundH - 0.05, 0.12, 3.2, 0.5, 'PIZZERIA', { bg: '#2c2c2c', fg: '#f0b04a', font: 'bold 70px Georgia' });
  for (const k of [0, 1]) {
    const y = groundH + k * floorH;
    kit.box('matte', '#dcd6ca', 0, L, y - 0.15, y, 0, 1.3);
    for (let x = 0.1; x < L; x += 0.22) kit.box('matte', '#8a5a36', x, x + 0.14, y, y + 1.0, 1.2, 1.28);
    kit.box('matte', '#7a4c2c', 0, L, y + 0.95, y + 1.05, 1.18, 1.3);
  }
  // pergola sull'ultimo piano
  const yt = groundH + 2 * floorH;
  for (const x of [0.3, L / 2, L - 0.3]) kit.box('matte', '#6a4a30', x - 0.06, x + 0.06, yt, yt + 2.2, 1.0, 1.12);
  kit.box('matte', '#6a4a30', 0, L, yt + 2.2, yt + 2.32, -0.5, 1.2);
}
function floristFront(kit, d) { // fiorista all'angolo (foto 11-12): vetrina, scritta verde, fioriere
  const { L, groundH, ctx, F } = d;
  ctx.sign(F, L * 0.5, groundH * 0.55, 0.12, 2.2, 1.0, 'Fiori', { bg: null, fg: '#6fd05a', font: 'italic bold 170px Georgia', h: 240 });
  const r = mulberry(7);
  for (let i = 0; i < 18; i++) { // vasi di fiori sul gradino
    const x = 0.5 + r() * (L - 1);
    const p = new THREE.CylinderGeometry(0.13, 0.1, 0.25, 8); p.translate(x, 0.125, 0.35 + r() * 0.4); kit.add('matte', p, ['#f4f0e6', '#e9d24a', '#e07aa0'][i % 3]);
    const f = new THREE.IcosahedronGeometry(0.17, 0); f.translate(x, 0.38, 0.35 + r() * 0.4); kit.add('leaf', f, ['#e9d24a', '#f2f2f2', '#e05a8a', '#d23a3a'][i % 4]);
  }
  kit.box('matte', '#cfc9be', -0.1, L + 0.1, groundH + 0.05, groundH + 0.2, 0, 1.0); // balcone
  railing(kit, 0, L, groundH + 0.2, 0.95, 0.9, 0.12, '#cfd2d4');
}
function barFront(kit, d) { // casa gialla con piano terra rosso, bar (foto 10)
  const { L, groundH, ctx, F } = d;
  ctx.sign(F, L * 0.3, groundH + 0.35, 0.1, 1.2, 0.45, 'BAR', { bg: '#f4f1ea', fg: '#b3262a', font: 'bold 80px Arial', border: '#b3262a' });
  const g = new THREE.BoxGeometry(L * 0.5, 0.05, 1.2); g.rotateX(0.35); g.translate(L * 0.3, groundH - 0.5, 0.6); kit.add('matte', g, '#f0e9d8');
}
function blueFront(kit, d) { // casa blu con negozio sfitto (foto 10)
  const { L, ctx, F } = d;
  ctx.sign(F, L * 0.3, 1.3, 0.08, 0.9, 0.3, 'VENDESI', { bg: '#f4f4f0', fg: '#c0201e', font: 'bold 70px Arial' });
}
function corallo(kit, d) { // balcone con balaustra bianca (foto 17)
  const { L, groundH } = d;
  const a = L * 0.2, b = L * 0.8;
  kit.box('matte', '#f2efe8', a, b, groundH - 0.2, groundH, 0, 1.0);
  for (let x = a + 0.1; x < b; x += 0.2) { const g = new THREE.CylinderGeometry(0.05, 0.07, 0.75, 6); g.translate(x, groundH + 0.38, 0.9); kit.add('matte', g, '#f6f4ee'); }
  kit.box('matte', '#f2efe8', a, b, groundH + 0.75, groundH + 0.88, 0.8, 1.0);
}
function farVilla(kit, d) { // villa bianca in fondo al viale (foto 15): loggia a tre arcate
  const { L, groundH } = d;
  const c = L / 2, w = 1.6;
  kit.box('dark', '#2b2724', c - 2.6, c + 2.6, 0, groundH - 0.3, -0.25, 0.02);
  for (const k of [-1, 0, 1]) archBay(kit, 'plaster', '#f6f3ec', c + k * w - w / 2, c + k * w + w / 2, groundH - 1.2, groundH - 0.3, 0.02, 0.3);
  for (const x of [c - 2.4, c - 0.8, c + 0.8, c + 2.4]) kit.box('matte', '#fbfaf5', x - 0.15, x + 0.15, 0, groundH - 1.2, 0.02, 0.32);
  kit.box('matte', '#efebe2', c - 2.6, c + 2.6, groundH - 0.3, groundH, 0, 0.6);
  railing(kit, c - 2.5, c + 2.5, groundH, 0.55, 0.9, 0.12, '#2a2a2a');
}

const MC_SPECS = {
  // lato sinistro, da via Verdi
  367670973: { h: 7, floors: 2, wall: '#ebe3d2', trim: '#f4efe4', shutter: '#9a8a70', shutterType: 'roller', longBalcony: [1], railCol: '#d8dcdc', roof: 'hip', roofCol: '#8f5a46', eave: 1.0, pitch: 0.3 },
  367673852: { h: 7, floors: 2, wall: '#e9dcc2', trim: '#f2ebdc', shutter: '#7a5a3a', roof: 'hip', roofCol: '#9a5c44', eave: 1.0, pitch: 0.32 },
  367670768: { h: 7.5, floors: 2, wall: '#e3a35e', trim: '#efe3cc', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367670520: { h: 7.2, floors: 2, groundH: 3.6, ground: 'showroom', wall: '#ea983f', trim: '#f2dcb4', shutter: '#3e4a3e', frame: '#5a4a3a', roof: 'hip', roofCol: '#9a5a40', eave: 0.6, pitch: 0.3, decorate: showroomFront, mainDir: [-0.7, 0.7] },
  367672773: { h: 9.6, floors: 3, wall: '#ecd27a', trim: '#f2ead2', shutter: '#5c4632', shutterType: 'roller', longBalcony: [1, 2], railCol: '#8c8f90', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367671337: { h: 7, floors: 2, wall: '#e6c45e', rustic: '#c95b40', trim: '#efe4c6', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367675104: { h: 6.5, floors: 2, wall: '#e6c45e', rustic: '#c95b40', trim: '#efe4c6', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367675788: { h: 9.5, floors: 3, wall: '#9d988e', trim: '#b9b4a8', shutter: '#5a4a3a', closed: 0.6, roof: 'gable', roofCol: '#7e5e4c', eave: 0.5, pitch: 0.4, chimneys: 2 },
  367670160: { h: 8.5, floors: 2, wall: '#e8913c', trim: '#f2e2c6', shutter: '#5a4632', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367675589: { h: 9.6, floors: 3, groundH: 3.4, wall: '#e2684e', rustic: '#ece8e0', trim: '#f6f1e8', shutter: '#e9e4da', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: corallo },
  367670968: { h: 9.2, floors: 3, wall: '#efe2da', trim: '#f6efe8', shutter: '#7a2a2a', closed: 0.3, roof: 'gable', roofCol: '#9a5c44', eave: 0.7, pitch: 0.4, ac: true },
  367673400: { h: 9.2, floors: 3, wall: '#efe2da', trim: '#f6efe8', shutter: '#7a2a2a', closed: 0.3, roof: 'gable', roofCol: '#9a5c44', eave: 0.7, pitch: 0.4 },
  367675720: { h: 9.2, floors: 3, wall: '#ede0d8', trim: '#f6efe8', shutter: '#7a2a2a', closed: 0.3, roof: 'gable', roofCol: '#9a5c44', eave: 0.7, pitch: 0.4, ac: true },
  367675410: { h: 9.2, floors: 3, wall: '#efe2da', trim: '#f6efe8', shutter: '#7a2a2a', closed: 0.3, roof: 'gable', roofCol: '#9a5c44', eave: 0.7, pitch: 0.4 },
  367669890: { h: 8.5, floors: 3, wall: '#efe2da', trim: '#f6efe8', shutter: '#7a2a2a', roof: 'gable', roofCol: '#9a5c44', eave: 0.7, pitch: 0.4 },
  367671084: { h: 8.2, floors: 2, wall: '#e39a5c', trim: '#efe0c8', shutter: '#5e4a36', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.35 },
  367673248: { h: 8.5, floors: 2, wall: '#8f8b84', trim: '#a8a399', shutter: '#5a4a3a', closed: 0.7, roof: 'gable', roofCol: '#7a5a4a', eave: 0.4, pitch: 0.45, chimneys: 1 },
  367675493: { h: 8.5, floors: 3, wall: '#e8d7b4', trim: '#f2ead8', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.32 },
  367676218: { h: 9.6, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#3f6fc4', trim: '#e9edf2', shutter: '#e8e6e0', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3, decorate: blueFront },
  367674173: { h: 10, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#e8c24a', rustic: '#c84a35', trim: '#f3e9cc', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: barFront },
  367670365: { h: 9, floors: 3, groundH: 3.4, wall: '#e8c24a', rustic: '#cc4f3a', trim: '#f3e9cc', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3 },
  367674314: { h: 9.5, floors: 3, wall: '#c9cccb', trim: '#e2e4e3', shutter: '#d8d8d4', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.3 },
  367675288: { h: 9, floors: 3, groundH: 3.4, ground: 'showroom', frame: '#b9a56c', wall: '#c9cccb', trim: '#e2e4e3', shutter: '#d8d8d4', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.3, decorate: floristFront, mainDir: [-0.5, 0.85] },
  // lato destro
  367670291: { h: 7.6, floors: 2, wall: '#ece6d6', trim: '#f4f0e6', shutter: '#b9b2a2', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.28 },
  367675601: { h: 9, floors: 2, groundH: 3.4, floorH: 2.9, wall: '#e9e2cf', trim: '#f2ede0', blank: true, roof: 'flat', decorate: pizzeriaFront, mainDir: [0.7, -0.7] },
  367675949: { h: 8, floors: 2, wall: '#e9e2cf', trim: '#f2ede0', shutter: '#9a8a70', shutterType: 'roller', roof: 'flat' },
  367675620: { h: 7.3, floors: 2, wall: '#e8dcc0', trim: '#f2ead8', shutter: '#8a3a2a', roof: 'hip', roofCol: '#9a5c44', eave: 1.0, pitch: 0.32 },
  367675258: { h: 5.4, floors: 1, groundH: 3.4, ground: 'portico', porticoPlain: true, wall: '#e6c98a', trim: '#f2e8cf', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.35, mainDir: [0.7, -0.7] },
  367676212: { h: 9, floors: 3, wall: '#e6d2a6', trim: '#f2e6c8', shutter: '#6a4a30', longBalcony: [1], railCol: '#7a3a20', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367675922: { h: 10, floors: 3, groundH: 3.6, wall: '#f1efe8', rustic: '#cfc8b8', trim: '#e2ddd0', shutter: '#4f8f4a', grates: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, chimneys: 2 },
  367673713: { h: 10.5, floors: 3, groundH: 3.6, wall: '#f1efe8', rustic: '#cfc8b8', trim: '#e2ddd0', shutter: '#4f8f4a', grates: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367671758: { h: 9.6, floors: 3, groundH: 3.6, wall: '#f1efe8', rustic: '#cfc8b8', trim: '#e2ddd0', shutter: '#4f8f4a', grates: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367668818: { h: 9.5, floors: 2, groundH: 4.2, wall: '#f3f0e9', trim: '#fbfaf5', shutter: '#d9d2c2', closed: 0.4, roof: 'hip', roofCol: '#a65f43', eave: 1.0, pitch: 0.36, chimneys: 3, decorate: farVilla, mainDir: [0.54, -0.84] },
};
const MC_CUSTOM = { [VGS.center]: villaCenter, [VGS.west]: villaWing, [VGS.east]: villaWing, [VGS.chapel]: chapelGS, 367672464: ivyRuin };
const MC_FENCE = {
  367670973: 'concrete', 367673852: 'hedge', 367670768: 'hedge', 367670520: 'brickRail', 367672773: 'brickRail',
  367671337: 'modern', 367675104: 'modern', 367672464: 'construction', 367673248: 'construction', 367675788: 'railing',
  367675589: 'concrete', 367670291: 'concrete', 367675601: 'none', 367675949: 'none', 367670575: 'none', 367675620: 'hedge', 367675258: 'railing',
};

// lampione moderno su palo alto con sbraccio verso la strada
function streetLamp(kit, x, y, tx, ty) {
  const rot = Math.atan2(tx, ty); // locale z → (tx, ty) in dati = verso la strada
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(tx, -ty)).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.07, 0.12, 9, 8); p.translate(0, 4.5, 0); kit.add('metal', p, '#9aa0a6');
  kit.box('metal', '#9aa0a6', -0.05, 0.05, 8.75, 8.85, 0, 1.6);
  kit.box('metal', '#7d838a', -0.22, 0.22, 8.65, 8.8, 1.3, 2.1);
  kit.box('glass', '#eef0e6', -0.18, 0.18, 8.62, 8.65, 1.35, 2.05);
  kit.base = new THREE.Matrix4();
  void rot;
}

function marconiExtras({ kit, ctx, col, rand, pole, tryTree, inBuilding, planeMesh, chain, W2, scene, otherDist, cycleOff, world }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };

  // --- spartitraffico verde tra carreggiata e ciclabile, con alberelli e lampioni (foto 2, 3, 7, 17)
  let lastLamp = -99, lastTree = -99;
  for (let s = 4; s < chain.len - 6; s += 1.5) {
    for (const sd of [-1, 1]) {
      const q = chain.at(s);
      const co = cycleOff(q, sd);
      if (!co || co - 1.15 - W2 < 0.9) continue;
      const a = W2 + 0.15, b = co - 1.2, mid = (a + b) / 2;
      const x = q.x + q.rx * sd * mid, y = q.y + q.ry * sd * mid;
      if (otherDist(x, y) < 1.0 || inBuilding(x, y)) continue;
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
      const hw = (b - a) / 2;
      kit.box('matte', '#bdb9b0', -0.78, 0.78, 0, 0.16, -hw, hw);
      kit.box('leaf', '#5f7d3a', -0.78, 0.78, 0.16, 0.19, -hw + 0.14, hw - 0.14);
      // tratteggio bianco ai bordi della ciclabile
      if (Math.floor(s / 1.5) % 2 === 0) for (const e of [co - 0.95, co + 0.95]) {
        const ex = q.x + q.rx * sd * e, ey = q.y + q.ry * sd * e;
        if (otherDist(ex, ey) < -0.5) continue;
        kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(ex, 0, -ey);
        kit.box('matte', '#ecebe5', -0.4, 0.4, 0.1, 0.125, -0.06, 0.06);
      }
      kit.base = new THREE.Matrix4();
      if (s - lastLamp > 30 && hw > 0.5) { streetLamp(kit, x, y, -q.rx * sd, -q.ry * sd); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9); lastLamp = s; }
      else if (s - lastTree > 13 && hw > 0.6 && s < 330) {
        blobTree(kit, x, -y, rand, { h: 2.6, r: 0.9, cols: ['#6f9a3e', '#7aa646', '#5f8a36'] });
        col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 3); lastTree = s;
      }
    }
  }

  // --- parco della villa: siepe alta già come recinzione; cancello con pilastri e statue all'angolo di via Cittadella Vigodarzere (foto 3)
  {
    const { q, x, y } = at(75, 1, W2 + 6.5);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    for (const px of [-2.2, 2.2]) {
      kit.box('matte', '#e2ddd0', px - 0.5, px + 0.5, 0, 0.5, -0.5, 0.5);
      kit.box('matte', '#ece8de', px - 0.42, px + 0.42, 0.5, 3.0, -0.42, 0.42);
      kit.box('matte', '#e2ddd0', px - 0.55, px + 0.55, 3.0, 3.25, -0.55, 0.55);
    }
    railing(kit, -1.7, 1.7, 0.05, 0, 2.2, 0.12, '#2a2622');
    kit.box('dark', '#2a2622', -1.7, 1.7, 2.2, 2.28, -0.03, 0.03);
    for (const sx of [-1, 1]) { kit.box('matte', '#d6d1c4', Math.min(sx * 2.7, sx * 4.6), Math.max(sx * 2.7, sx * 4.6), 0, 0.6, -0.18, 0.18); railing(kit, Math.min(sx * 2.7, sx * 4.6), Math.max(sx * 2.7, sx * 4.6), 0.6, 0, 1.2, 0.13, '#2a2622'); }
    const base = kit.base.clone();
    kit.base = new THREE.Matrix4();
    for (const px of [-2.2, 2.2]) { const v = new THREE.Vector3(px, 0, 0).applyMatrix4(base); statue(kit, v.x, 3.25, v.z, 1.05); }
    col.addPolygon(boxPolyRot(x, -y, 4.8, 0.4, Math.atan2(q.ty, q.tx)), 3);
    // ghiaia davanti al cancello
    const g = new THREE.PlaneGeometry(5, 5); g.rotateX(-Math.PI / 2); g.translate(0, 0.09, -2.5); g.applyMatrix4(base);
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c9c2b2', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })));
  }
  // viale di ghiaia nel parco fino alla villa
  {
    const gate = at(75, 1, W2 + 7);
    const vb = world.map.buildings.find((b) => b.id === VGS.center);
    if (vb) {
      let cx = 0, cy = 0; for (const p of vb.poly) { cx += p[0]; cy += p[1]; } cx /= vb.poly.length; cy /= vb.poly.length;
      const F = 14 * VGS_PLAN, dx = cx - gate.x, dy = cy - F - gate.y, L = Math.hypot(dx, dy);
      const g = new THREE.PlaneGeometry(3.6, L); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(dx, dy)); g.translate((gate.x + cx) / 2, 0.08, -(gate.y + cy - F) / 2);
      scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#cbc4b3', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })));
      // piazzale di ghiaia davanti alla villa
      const pz = new THREE.CircleGeometry(13 * VGS_PLAN, 36); pz.rotateX(-Math.PI / 2); pz.translate(cx, 0.085, -(cy - F));
      scene.add(new THREE.Mesh(pz, new THREE.MeshStandardMaterial({ color: '#cbc4b3', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })));
    }
  }
  // cipressi lungo via Cittadella Vigodarzere (lato parco) e alberi del parco
  {
    const vig = [[272, 236], [265, 275], [261, 304], [258, 326], [255, 347]];
    for (let i = 1; i < vig.length; i++) {
      const [ax, ay] = vig[i - 1], [bx, by] = vig[i];
      for (let t = 0; t < 1; t += 6 / Math.hypot(bx - ax, by - ay)) tryTree(ax + (bx - ax) * t + 5.5, ay + (by - ay) * t, (x, z) => cypress(kit, x, z, 9 + rand() * 3));
    }
    const big = (x, y, cols = ['#456e32', '#4f7a38', '#3c6229']) => tryTree(x, y, (px, pz) => blobTree(kit, px, pz, rand, { h: 6 + rand() * 3, r: 3.8 + rand() * 1.8, cols }));
    const cedar = (x, y) => tryTree(x, y, (px, pz) => conifer(kit, px, pz, rand, 18 + rand() * 4, ['#3f5f3a', '#47693f', '#385633']));
    for (const [x, y] of [[262, 560], [268, 528], [258, 585], [345, 540], [352, 570], [338, 595], [300, 600], [318, 612], [282, 612], [372, 512], [396, 548], [399, 515]]) big(x, y);
    for (const [x, y] of [[275, 505], [352, 515], [290, 585], [380, 560]]) cedar(x, y);
    big(330, 588, ['#7a3a2e', '#8a4632', '#6c3428']); // faggio rosso
    big(255, 520, ['#7a3a2e', '#8a4632']);
    for (const [x, y] of [[300, 330], [320, 380], [262, 410], [395, 420], [410, 470]]) big(x, y); // alberi isolati nel prato
  }

  // --- il parco della villa bianca (cancello, muro con cancellata, viale, alberi) è in civici.js (villaPark)
  // grandi cedri (foto 6, 8, 11-13, 15) e alberi notevoli
  const cedarAt = (s, sd, off, h = 17) => { const p = at(s, sd, off); tryTree(p.x, p.y, (x, z) => conifer(kit, x, z, rand, h, ['#3f5f3a', '#47693f', '#385633'])); };
  cedarAt(186, 1, 14); cedarAt(302, 1, 19, 15);
  { const p = at(118, 1, 13); tryTree(p.x, p.y, (x, z) => blobTree(kit, x, z, rand, { h: 4.5, r: 3, cols: ['#7a3a2e', '#8a4632', '#6c3428'] })); } // faggio rosso dietro il muro (foto 4)
  { const p = at(140, 1, 15); tryTree(p.x, p.y, (x, z) => blobTree(kit, x, z, rand, { h: 4, r: 2.6, cols: ['#eeeae0', '#e2e6d8', '#dfe8cf'] })); } // albero in fiore
  for (let s = 258; s <= 278; s += 4) { const p = at(s, 1, W2 + 3.6); tryTree(p.x, p.y, (x, z) => cypress(kit, x, z, 9 + rand() * 2)); } // cipressi (foto 17)
  { const p = at(286, 1, W2 + 6); tryTree(p.x, p.y, (x, z) => blobTree(kit, x, z, rand, { h: 3, r: 2.2, cols: ['#c98a3a', '#d9a04a', '#b97a32'] })); }

  // --- portali segnaletici con il cartello del passaggio pedonale sopra la carreggiata (foto 3, 17)
  for (const s of [84, 282]) {
    const q = chain.at(s);
    const co = cycleOff(q, -1);
    const off = co ? (W2 + co - 1.15) / 2 : W2 + 1.0;
    const x = q.x - q.rx * off, y = q.y - q.ry * off;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    // in questo riferimento x lungo la strada, z verso il lato sinistro (fuori dalla carreggiata)
    kit.box('metal', '#4a4e52', -0.09, 0.09, 0, 6.2, -0.09, 0.09);
    kit.box('metal', '#4a4e52', -0.05, 0.05, 6.0, 6.1, -0.05, off - 1.2);
    kit.base = new THREE.Matrix4();
    for (const dirSign of [1, -1]) { // cartello su entrambe le facce
      const m = planeMesh(0.75, 0.75, signTex('pedestrian'));
      const fx = -q.tx * dirSign, fy = -q.ty * dirSign;
      const cx = x + q.rx * (off - 1.6) + fx * 0.04, cy = y + q.ry * (off - 1.6) + fy * 0.04;
      m.matrix.makeRotationY(Math.atan2(fx, -fy)).setPosition(cx, 5.55, -cy);
      scene.add(m);
    }
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 6);
  }
  // cartelli verticali (rivolti a chi scende verso la piazza: -t; verso via Verdi: +t)
  const sign = (s, sd, off, types, back = false, h = 2.0) => {
    const { q, x, y } = at(s, sd, off);
    pole(x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty, types, h);
  };
  sign(14, -1, W2 + 1.0, ['bikePath']);
  sign(42, 1, W2 + 1.3, ['cycle']);
  sign(90, 1, W2 + 1.3, ['pedestrian']);
  sign(286, 1, W2 + 1.0, ['pedestrian']);
  sign(352, 1, W2 + 1.6, ['roundabout', 'limit30']);
  sign(368, -1, W2 + 1.6, ['bikeEnd'], true);
  sign(374, 1, W2 + 1.6, ['parking']);
  sign(395, 1, W2 + 1.6, ['roundabout'], false, 1.8);
  sign(400, -1, W2 + 1.6, ['bikePath'], true);
  sign(446, 1, W2 + 1.4, ['pedestrian']);
  sign(449, 1, W2 + 2.4, ['dir:CENTRO', 'dir:MUNICIPIO', 'dir:CIMITERO', 'dir:BIBLIOTECA'], false, 1.6);

  // --- auto parcheggiate (foto 8, 9-11, 14, 17)
  const colsCar = ['#2b2f36', '#b9bcc0', '#e8e8e4', '#8a2a24', '#3c4a5a', '#5a5a5a', '#c22a24'];
  let ci = 0;
  const parkCar = (x, y, rot, colr) => {
    if (inBuilding(x, y)) return;
    const car = makeCarModel(colr || colsCar[ci++ % colsCar.length]);
    car.position.set(x, 0, -y); car.rotation.y = rot; addStaticCar(car);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  };
  for (const s of [280, 287, 294, 350, 357, 363, 386]) { const { q, x, y } = at(s, 1, W2 - 0.95); if (otherDist(x, y) > 3) parkCar(x, y, Math.atan2(q.tx, -q.ty)); }
  for (const s of [306, 309, 315]) { // posti a pettine davanti alla schiera bianca
    const q = chain.at(s); const co = cycleOff(q, -1) || W2 + 3;
    const off = co + 3.6, x = q.x - q.rx * off, y = q.y - q.ry * off;
    if (otherDist(x, y) > 2.5) parkCar(x, y, Math.atan2(q.rx, -q.ry) + Math.PI);
  }
  // accanto al campanile, muso verso il fianco del Duomo (foto 14)
  for (const [x, y, c] of [[6.5, 16.6, '#c22a24'], [9.6, 17.4, '#22262c']]) parkCar(x, y, Math.atan2(0.25, 0.97), c);

  // --- sagrato nord del Duomo in porfido, rastrelliera e fioriere del fiorista (foto 12-14)
  {
    const edge = [];
    for (let s = 404; s <= 466; s += 2) { const q = chain.at(s); edge.push([q.x - q.rx * (W2 + 0.1), q.y - q.ry * (W2 + 0.1)]); }
    const pts = [...edge, [-7.5, 7.0], [-2.2, 10.3], [22.5, 16.6], [19.9, 26.2], [31.0, 29.1], [30.3, 31.7]];
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.translate(0, 0.07, 0);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.6, uv.getY(i) / 2.6);
    const src = world.landmarkMats?.porfido;
    const mat = new THREE.MeshStandardMaterial({ color: '#b7a596', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 });
    if (src?.map) { mat.map = src.map.clone(); mat.map.repeat.set(1, 1); mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.needsUpdate = true; mat.color.set('#ffffff'); }
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m);
    // cordolo
    for (let i = 1; i < edge.length; i++) {
      const [ax, ay] = edge[i - 1], [bx, by] = edge[i], L = Math.hypot(bx - ax, by - ay);
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(by - ay, bx - ax)).setPosition((ax + bx) / 2, 0, -(ay + by) / 2);
      kit.box('matte', '#c9c4ba', -L / 2 - 0.02, L / 2 + 0.02, 0, 0.13, -0.12, 0.12);
    }
    // rastrelliera ad archetti
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(16.6 - 10.3, 22.5 + 2.2)).setPosition(14.5, 0, -18.2);
    for (let k = 0; k < 5; k++) { const g = new THREE.TorusGeometry(0.4, 0.025, 4, 12, Math.PI); g.translate(k * 0.5 - 1, 0.42, 0); kit.add('metal', g, '#8a8f94'); }
    // fioriere in legno a gradoni davanti al fiorista
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(29.1 - 26.2, 31.0 - 19.9)).setPosition(25.5, 0, -30.4);
    for (let k = 0; k < 3; k++) {
      const z = -k * 0.45, y = 0.45 + k * 0.3;
      kit.box('matte', '#a8743e', -2.2, 2.2, y - 0.3, y, z - 0.2, z + 0.2);
      for (let i = 0; i < 10; i++) { const f = new THREE.IcosahedronGeometry(0.17, 0); f.translate(-2 + i * 0.44, y + 0.12, z); kit.add('leaf', f, ['#e9d24a', '#f2f2f2', '#e05a8a', '#d23a3a', '#5f8a3a'][(i + k) % 5]); }
    }
    for (const x of [-2.1, 2.1]) kit.box('matte', '#8a5a2e', x - 0.06, x + 0.06, 0, 1.4, -1.2, 0.3);
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(25.5, -30.4, 2.3, 0.8, Math.atan2(29.1 - 26.2, 31.0 - 19.9)), 1.2);
  }
}

// ================================================================ via Roma (dal Duomo a Piazza Umberto I e oltre)
// Riferimenti: sequenze fotografiche Mapillary (CC BY-SA 4.0) 2016-2025 lungo l'asse.
function bankFront(kit, d) { // edificio salmone con portico, banca (insegna generica)
  const { L, groundH, ctx, F } = d;
  ctx.sign(F, L / 2, groundH + 0.28, 0.12, Math.min(3.2, L * 0.4), 0.42, 'BANCA', { bg: null, fg: '#24406e', font: 'bold 72px Arial', h: 70 });
}
function pastryFront(kit, d) { // villa bianca: pasticceria con tenda, tavolini, balcone a balaustra (W_076, W_099)
  const { L, groundH, ctx, F } = d;
  const a = L * 0.18, b = L * 0.82;
  for (let x = a; x < b - 0.01; x += 0.9) { // tenda a strisce
    const g = new THREE.BoxGeometry(0.9, 0.05, 1.8); g.rotateX(0.3); g.translate(x + 0.45, groundH - 0.75, 0.9);
    kit.add('matte', g, Math.round((x - a) / 0.9) % 2 ? '#f2ede2' : '#c9a24a');
  }
  ctx.sign(F, L / 2, groundH - 0.15, 0.1, 3.2, 0.5, 'Pasticceria', { bg: null, fg: '#7a4a24', font: 'italic bold 90px Georgia', h: 80 });
  // balcone centrale a balaustra sul primo piano
  const c0 = L * 0.35, c1 = L * 0.65;
  kit.box('matte', '#f2efe8', c0, c1, groundH - 0.05, groundH + 0.12, 0, 1.1);
  for (let x = c0 + 0.12; x < c1; x += 0.22) { const g = new THREE.CylinderGeometry(0.05, 0.07, 0.75, 6); g.translate(x, groundH + 0.5, 1.0); kit.add('matte', g, '#f6f4ee'); }
  kit.box('matte', '#f2efe8', c0, c1, groundH + 0.87, groundH + 0.98, 0.9, 1.1);
  // dehors: tavolini con ombrelloni
  const r = mulberry(31);
  for (let i = 0; i < 4; i++) {
    const x = a + 0.8 + i * ((b - a - 1.6) / 3), z = 3.2 + r() * 0.6;
    const t = new THREE.CylinderGeometry(0.4, 0.4, 0.04, 10); t.translate(x, 0.74, z); kit.add('matte', t, '#e8e6e0');
    kit.box('dark', '#3a3a3a', x - 0.03, x + 0.03, 0, 2.3, z - 0.03, z + 0.03);
    const u = new THREE.ConeGeometry(1.3, 0.45, 8); u.translate(x, 2.35, z); kit.add('matte', u, '#efe8d6');
    for (const dx of [-0.6, 0.6]) kit.box('dark', '#4a4a4a', x + dx - 0.2, x + dx + 0.2, 0.42, 0.46, z - 0.2, z + 0.2);
  }
}
function pharmacyFront(kit, d) { // edificio in mattoni: farmacia, croce verde a bandiera, logge vetrate (E_172, W_124)
  const { L, groundH, floorH, ctx, F } = d;
  kit.box('matte', '#2f6a3a', 0.3, L * 0.65, groundH - 0.55, groundH - 0.1, 0, 0.12);
  ctx.sign(F, L * 0.33, groundH - 0.32, 0.13, Math.min(4, L * 0.55), 0.38, 'FARMACIA', { bg: null, fg: '#eaf4e6', font: 'bold 70px Arial', h: 64 });
  // croce verde a bandiera
  kit.box('dark', '#3a3a3a', L * 0.7 - 0.03, L * 0.7 + 0.03, groundH + 0.3, groundH + 0.36, 0, 0.9);
  for (const [w, h] of [[0.9, 0.3], [0.3, 0.9]]) kit.box('matte', '#3ee06a', L * 0.7 - 0.06, L * 0.7 + 0.06, groundH + 0.33 - h / 2 + 0.0, groundH + 0.33 + h / 2, 0.9 - w / 2, 0.9 + w / 2);
  // logge vetrate sporgenti sui piani superiori (lato destro della facciata)
  for (const k of [0, 1]) {
    const y = groundH + k * floorH + 0.1;
    kit.box('matte', '#d8d2c6', L * 0.62, L - 0.2, y - 0.12, y, 0, 1.1);
    kit.box('glass', '#6f8494', L * 0.62 + 0.05, L - 0.25, y, y + floorH - 0.35, 0.95, 1.05);
    for (let x = L * 0.62 + 0.05; x <= L - 0.24; x += (L * 0.38 - 0.3) / 3) kit.box('matte', '#e8e4dc', x - 0.04, x + 0.04, y, y + floorH - 0.35, 0.94, 1.08);
    kit.box('matte', '#d8d2c6', L * 0.62, L - 0.2, y + floorH - 0.35, y + floorH - 0.25, 0, 1.1);
  }
}
function boardedFront(kit, d) { // casa vecchia scrostata: aperture del piano terra chiuse con pannelli di legno, balcone in ferro (W_161, W_174)
  const { L, groundH, ctx } = d;
  const r = mulberry(Math.round(L * 100));
  for (let x = 0.8; x < L - 1.6; x += 2.8 + r() * 0.8) kit.box('matte', ['#b08a5a', '#a07a4c', '#bb9866'][Math.floor(r() * 3)], x, x + 1.6, 0.15, Math.min(2.8, groundH - 0.3), 0, 0.06);
  const c = L * 0.7;
  kit.box('matte', '#8a8478', c - 1.0, c + 1.0, groundH - 0.05, groundH + 0.1, 0, 0.8);
  railing(kit, c - 1.0, c + 1.0, groundH + 0.1, 0.75, 0.95, 0.1, '#1e1e1e');
  void ctx;
}
function ornateFront(kit, d) { // palazzo d'angolo con via Fornaci: zoccolo a strisce rosa, cornici dipinte, balcone in ferro (E_189)
  const { L, groundH, floorH } = d;
  for (let y = 0.4; y < groundH - 0.3; y += 0.6) kit.box('matte', '#e08a7a', 0, L, y, y + 0.28, 0, 0.03);
  for (let k = 1; k < 3; k++) kit.box('matte', '#d9b98a', 0, L, groundH + k * floorH - 0.25, groundH + k * floorH - 0.1, 0, 0.06);
  const c = L * 0.5;
  kit.box('matte', '#d9d2c4', c - 1.2, c + 1.2, groundH + floorH - 0.05, groundH + floorH + 0.1, 0, 0.9);
  railing(kit, c - 1.2, c + 1.2, groundH + floorH + 0.1, 0.85, 1.0, 0.1, '#1e1e1e');
  for (const x of [c - 0.9, c + 0.9]) { const f = new THREE.IcosahedronGeometry(0.25, 0); f.translate(x, groundH + floorH + 0.4, 0.6); kit.add('leaf', f, '#c0303a'); } // gerani
}
function shopSign(text, bg, fg) {
  return (kit, d) => { const { L, groundH, ctx, F } = d; ctx.sign(F, L / 2, groundH - 0.35, 0.14, Math.min(L * 0.7, 3.6), 0.45, text, { bg, fg, font: 'bold 64px Arial' }); };
}

const RM_SPECS = {
  // lato sud (sinistra andando verso ovest)
  367670208: { h: 8.8, floors: 2, groundH: 3.8, ground: 'portico', wall: '#e9b08c', trim: '#f2e0cc', shutter: '#d9cbb8', shutterType: 'roller', winW: 1.5, roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.25, decorate: bankFront },
  367676205: { h: 9.6, floors: 3, wall: '#e8b49c', trim: '#f2e2d6', shutter: '#7a4a3a', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367673847: { h: 9.6, floors: 3, wall: '#e8b49c', trim: '#f2e2d6', shutter: '#7a4a3a', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367672280: { h: 9, floors: 3, wall: '#e6c2a8', trim: '#f2e4d8', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a38', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367671507: { h: 10.5, floors: 3, groundH: 3.8, ground: 'showroom', frame: '#3a3f44', wall: '#9a5a44', trim: '#d8d2c6', shutter: '#8a8d90', shutterType: 'roller', roof: 'hip', roofCol: '#7e5040', eave: 0.9, pitch: 0.28, decorate: pharmacyFront },
  367673052: { h: 10, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#eed9a6', trim: '#f4ead2', shutter: '#6a4a30', longBalcony: [1, 2], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367673760: { h: 3.6, floors: 1, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#e8cfb0', trim: '#f2e6d4', roof: 'flat', decorate: shopSign('ALIMENTARI', '#2f5d3a', '#f4f0e0') },
  367676158: { h: 10, floors: 3, groundH: 3.4, wall: '#efe2c6', rustic: '#f2d6c8', trim: '#d9b98a', shutter: '#7a2a2a', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: ornateFront },
  367676012: { h: 10, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#efe2c6', rustic: '#f2d6c8', trim: '#d9b98a', shutter: '#7a2a2a', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: ornateFront },
  367675132: { h: 3.4, floors: 1, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#e8cfb0', trim: '#f2e6d4', roof: 'flat' },
  367672472: { h: 3.4, floors: 1, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#c8503e', trim: '#ead8c8', roof: 'flat' },
  367676202: { h: 10, floors: 3, wall: '#c8503e', trim: '#ead8c8', shutter: '#e8e2d6', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.7, pitch: 0.3 },
  // lato nord (destra)
  367674964: { h: 9.6, floors: 3, groundH: 3.8, wall: '#f4f1ea', trim: '#fbfaf5', shutter: '#e9e4da', closed: 0.1, roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, chimneys: 2, decorate: pastryFront, mainDir: [0.25, -0.97] },
  367672273: { h: 3.6, floors: 1, wall: '#f4f1ea', trim: '#fbfaf5', shutter: '#e9e4da', roof: 'hip', roofCol: '#9a5c44', eave: 0.4, pitch: 0.3 },
  367670942: { h: 3, floors: 1, wall: '#f4f1ea', trim: '#fbfaf5', shutter: '#e9e4da', roof: 'hip', roofCol: '#9a5c44', eave: 0.4, pitch: 0.3 },
  367675440: { h: 10.5, floors: 3, wall: '#a8a296', trim: '#b9b4a8', shutter: '#5a4a3a', closed: 0.7, roof: 'gable', roofCol: '#7e5e4c', eave: 0.4, pitch: 0.42, chimneys: 1, decorate: boardedFront },
  367670174: { h: 10, floors: 3, wall: '#c9c2b4', trim: '#d8d2c6', shutter: '#6a4a30', closed: 0.6, roof: 'gable', roofCol: '#7e5e4c', eave: 0.5, pitch: 0.4, decorate: boardedFront },
  367675456: { h: 9.5, floors: 3, wall: '#ecebe6', trim: '#f4f3ee', shutter: '#6a4a30', closed: 0.5, roof: 'gable', roofCol: '#8a5e4c', eave: 0.5, pitch: 0.4 },
  367675142: { h: 10, floors: 3, wall: '#b9b2a4', trim: '#cfc9bc', shutter: '#5a4a3a', closed: 0.6, roof: 'gable', roofCol: '#7e5e4c', eave: 0.5, pitch: 0.4, chimneys: 1 },
};

function twinLamp(kit, x, y, tx, ty) { // lampione a due bracci (E_030, W_020)
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(ty, tx)).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.07, 0.13, 9, 8); p.translate(0, 4.5, 0); kit.add('metal', p, '#8a9096');
  for (const sz of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.08, 0.08, 2.0); g.rotateX(sz * 0.25); g.translate(0, 8.95, sz * 0.95); kit.add('metal', g, '#8a9096');
    kit.box('metal', '#6d737a', -0.18, 0.18, 8.95 + sz * 0.0, 9.1, sz * 1.7 - 0.35, sz * 1.7 + 0.35);
    kit.box('glass', '#eef0e6', -0.15, 0.15, 8.92, 8.95, sz * 1.7 - 0.3, sz * 1.7 + 0.3);
  }
  kit.base = new THREE.Matrix4();
}
function benchAt(kit, x, y, rot) {
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  kit.box('matte', '#7a5a3c', -0.9, 0.9, 0.42, 0.5, -0.22, 0.22);
  kit.box('matte', '#7a5a3c', -0.9, 0.9, 0.55, 0.85, 0.2, 0.26);
  kit.box('dark', '#3a3a3a', -0.8, -0.72, 0, 0.42, -0.2, 0.2);
  kit.box('dark', '#3a3a3a', 0.72, 0.8, 0, 0.42, -0.2, 0.2);
  kit.base = new THREE.Matrix4();
}

function romaExtras({ kit, ctx, col, rand, pole, tryTree, inBuilding, planeMesh, chain, W2, scene, otherDist, world }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const ground = (pts, color, y = 0.07) => { // superficie piatta (dati) sopra il terreno
    const shape = new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)));
    const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  // ShapeGeometry ruotata: (x, y) → (x, 0, -y) — coincide con la convenzione dati→mondo

  // --- fronti pavimentati (asfalto e piazzali) oltre il marciapiede, tranne il giardino a sud
  {
    const pos = [], step = 2;
    for (let s = 6; s < chain.len - 2; s += step) {
      const a = chain.at(s), b = chain.at(Math.min(chain.len, s + step));
      for (const sd of [-1, 1]) {
        if (sd === -1 && s > 58 && s < 120) continue; // giardino di piazza Mons. Nichele
        if (sd === -1 ? a.x < -272 && a.x > -303 : a.x < -300) continue; // piazzale della posta e piazzetta Arma di Cavalleria: pavimentazione propria
        const r0 = W2 + 1.4, r1 = W2 + 1.4 + (sd === 1 && s > 58 && s < 92 ? 0 : 10);
        if (r1 <= r0) continue;
        const P = (q, r) => [q.x + q.rx * sd * r, 0.05, -(q.y + q.ry * sd * r)];
        const A0 = P(a, r0), A1 = P(a, r1), B0 = P(b, r0), B1 = P(b, r1);
        pos.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#77746f', roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.receiveShadow = true; scene.add(m);
  }

  // --- lampioni a due bracci, alternati sui due lati
  let k = 0;
  for (let s = 14; s < chain.len - 6; s += 30) {
    const sd = k++ % 2 ? 1 : -1;
    const { q, x, y } = at(s, sd, W2 + 1.1);
    if (inBuilding(x, y) || otherDist(x, y) < 1.5 || roadDepth(x, y) > 0.1) continue;
    twinLamp(kit, x, y, q.tx, q.ty);
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  }

  // --- il giardino a sud (piazza Mons. Nichele) con la fontana è costruito insieme all'asilo in civici.js
  const r = mulberry(77);
  // pensilina dell'autobus (E_103)
  {
    const { q, x, y } = at(72, -1, W2 + 2.2); // a est del giardino, come nella foto dell'asilo
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    kit.box('metal', '#5a6068', -1.8, 1.8, 2.4, 2.5, -0.8, 0.6);
    for (const px of [-1.7, 1.7]) kit.box('metal', '#5a6068', px - 0.05, px + 0.05, 0, 2.4, -0.75, -0.65);
    kit.box('glass', '#9fb0bc', -1.7, 1.7, 0.3, 2.3, -0.74, -0.7);
    kit.box('matte', '#7a5a3c', -1.2, 1.2, 0.45, 0.5, -0.6, -0.3);
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(x, -y, 1.8, 0.4, Math.atan2(q.ty, q.tx)), 2.5);
  }

  // --- magnolia e siepe all'angolo nord di piazza Umberto I (W_124)
  tryTree(-192, -50, (px, pz) => blobTree(kit, px, pz, r, { h: 6, r: 3.2, cols: ['#2f4a24', '#35522a'] }));

  // (il lotto col muretto rosa, la bacheca e i cartelli dei negozi sono in civici.js, col complesso)

  // --- segnaletica
  for (const s of [22, 56, 100, 168]) { // passaggi pedonali con cartelli
    const z = chain.at(s);
    pole(z.x + z.rx * (W2 + 0.7) - z.tx * 2, z.y + z.ry * (W2 + 0.7) - z.ty * 2, -z.tx, -z.ty, ['pedestrian']);
    pole(z.x - z.rx * (W2 + 0.7) + z.tx * 2, z.y - z.ry * (W2 + 0.7) + z.ty * 2, z.tx, z.ty, ['pedestrian']);
  }
  // cartello pedonale su palo curvo sopra la carreggiata (E_172)
  {
    const { q, x, y } = at(165, -1, W2 + 0.8);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    kit.box('metal', '#9aa0a6', -0.07, 0.07, 0, 5.6, -0.07, 0.07);
    kit.box('metal', '#9aa0a6', -0.06, 0.06, 5.5, 5.62, 0, 2.6);
    kit.box('metal', '#24589a', -0.4, 0.4, 4.6, 5.4, 2.55, 2.6);
    kit.base = new THREE.Matrix4();
    const px = x + q.rx * 2.58, py = y + q.ry * 2.58;
    for (const k of [0, 1]) {
      const m = planeMesh(0.72, 0.72, signTex('pedestrian'));
      const f = Math.atan2(q.tx, -q.ty) + k * Math.PI;
      m.matrix.makeRotationY(f).setPosition(px + Math.sin(f) * 0.03, 5.0, -py + Math.cos(f) * 0.03);
      scene.add(m);
    }
  }
  pole(...(() => { const { q, x, y } = at(126, -1, W2 + 0.8); return [x, y, -q.tx, -q.ty]; })(), ['limit30']);
  pole(...(() => { const { q, x, y } = at(62, 1, W2 + 0.9); return [x, y, -q.tx, -q.ty]; })(), ['dir:CENTRO', 'dir:MUNICIPIO', 'dir:ZONA ARTIGIANALE'], 1.6);
  pole(...(() => { const { q, x, y } = at(118, 1, W2 + 0.9); return [x, y, q.tx, q.ty]; })(), ['parking']);
  viaFornaci({ kit, col, pole, scene, ctx });
  void planeMesh; void world; void rand;
}

// ---------------------------------------------------------------- linea ferroviaria in piena linea (doppio binario elettrificato)
// Riempie i tratti dei due binari OSM fra la stazione (estremo est dei marciapiedi) e il bordo est della mappa che non sono già
// armati altrove: stesso armamento della stazione (massicciata, traversine ogni 62 cm, rotaie col fungo lucido) e pali TE con
// mensola ogni 46 m, fili di contatto e corda portante. Salta via Fornaci, il passaggio a livello di via Dante (lastra e fili propri)
// e i ponti dei sottopassi aperti (impalcato con le rotaie in underpass.js); sopra la galleria di via dell'Unità d'Italia passa.
function railLine(kit, col, map, scene, ctx) {
  const lines = map.rail.filter((l) => Math.abs(l[0][0] - l.at(-1)[0]) > 1000).map((l) => (l[0][0] < l.at(-1)[0] ? l : [...l].reverse()));
  if (lines.length !== 2) return;
  const SKIP = [[-262, -196], [-43, -33]], SKIP_TE = [[-292, -166], [-108, 34]];
  const inR = (x, R) => R.some(([a, b]) => x > a && x < b);
  const open = (x, y) => groundY(x, -y, 10) < -0.3; // ponte di un sottopasso aperto
  const wires = [];
  lines.forEach((pts, li) => {
    const C = new Chain(pts), O = new Chain(lines[1 - li]);
    const q0 = C.at(C.len / 2), p0 = O.at(O.project(q0.x, q0.y).s);
    const inw = (p0.x - q0.x) * q0.rx + (p0.y - q0.y) * q0.ry > 0 ? 1 : -1; // l'altro binario sta a destra (+z locale)?
    const [b0, b1] = inw > 0 ? [-2.4, 2.0] : [-2.0, 2.4];
    const frameAt = (s, off = 0) => { const q = C.at(s); return new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x + q.rx * off, 0, -(q.y + q.ry * off)); };
    for (let s = 0; s < C.len - 0.5; s += 3) {
      const q = C.at(s + 1.5);
      if (inR(q.x, SKIP) || open(q.x, q.y)) continue;
      const L = Math.min(3.02, C.len - s);
      kit.base = frameAt(s);
      kit.box('pebble', '#8b847a', 0, L, 0.06, 0.15, b0, b1);
      for (let k = 0.3; k < L; k += 0.62) kit.box('matte', '#9a958c', k - 0.12, k + 0.12, 0.13, 0.24, -1.25, 1.25);
      for (const z of [-0.7175, 0.7175]) {
        kit.box('metal', '#4e4844', 0, L, 0.24, 0.36, z - 0.035, z + 0.035);
        kit.box('metal', '#b4b2ae', 0, L, 0.36, 0.375, z - 0.03, z + 0.03);
      }
    }
    // pali TE sul lato esterno, mensole verso il binario
    const SP = 46, off = -inw * 2.55;
    for (let s = 12; s < C.len - 4; s += SP) {
      const q = C.at(s), x = q.x + q.rx * off, y = q.y + q.ry * off;
      if (inR(q.x, SKIP_TE) || open(q.x, q.y) || open(x, y) || col.polyAt(x, -y)?.data || ctx.roadDist(x, -y) < 4) continue;
      kit.base = frameAt(s, off);
      kit.box('metal', '#8d9298', -0.13, 0.13, 0, 8.0, -0.1, 0.1);
      kit.box('metal', '#8d9298', -0.05, 0.05, 6.85, 6.95, Math.min(0, inw * 2.9), Math.max(0, inw * 2.9));
      kit.box('metal', '#8d9298', -0.04, 0.04, 5.95, 6.0, Math.min(0, inw * 2.6), Math.max(0, inw * 2.6));
      const tie = new THREE.BoxGeometry(0.05, 0.05, 1.5); tie.rotateX(-inw * 0.62); tie.translate(0, 6.45, inw * 0.65); kit.add('metal', tie, '#8d9298');
      kit.box('dark', '#6a5a3a', -0.06, 0.06, 5.75, 5.95, inw * 2.55 - 0.06, inw * 2.55 + 0.06); // isolatore
      kit.box('matte', '#a9a69e', -0.3, 0.3, 0, 0.25, -0.3, 0.3); // plinto
      if (((s - 12) / SP) % 4 === 1) { kit.box('matte', '#f2f2ee', -0.03, 0.03, 2.2, 2.6, -inw * 0.12, -inw * 0.1); kit.box('dark', '#1e1e1e', -0.02, 0.02, 2.3, 2.5, -inw * 0.125, -inw * 0.12); } // numero del palo
      col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, Math.atan2(q.ty, q.tx)), 8);
    }
    // fili sopra l'asse del binario: contatto a 5.8 m, corda portante con la catenaria fra un palo e l'altro
    for (let s = 0; s < C.len - 3; s += 3) {
      const A = C.at(s), B = C.at(s + 3);
      if (inR((A.x + B.x) / 2, SKIP_TE)) continue;
      const sg = (u) => 6.75 - 0.55 * Math.sin((((((u - 12) % SP) + SP) % SP) / SP) * Math.PI);
      wires.push(A.x, 5.8, -A.y, B.x, 5.8, -B.y, A.x, sg(s), -A.y, B.x, sg(s + 3), -B.y);
      if (s % 9 === 0) wires.push(A.x, 5.8, -A.y, A.x, sg(s), -A.y); // pendini
    }
  });
  kit.base = new THREE.Matrix4();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#262626' })));
}

// ---------------------------------------------------------------- via Fornaci: strada senza uscita tagliata in due dalla ferrovia
// (Street View fornaci2: cartello di fondo cieco all'imbocco da via Roma, a sud recinzione dell'azienda e staccionata bianca,
// portale di limitazione d'altezza). Il vecchio passaggio a livello è chiuso: restano l'asfalto, le lastre fra le rotaie e le barriere abbassate.
function viaFornaci({ kit, col, pole, scene, ctx }) {
  const TRK = [-135.75, -139.4], X0 = -262, X1 = -196;          // binari (y mappa) e tratto ricostruito
  const box = (mat, c, x0, x1, y0, y1, n0, n1) => kit.box(mat, c, x0, x1, y0, y1, -n0, -n1); // n = y mappa (nord)
  const colRect = (x0, x1, n0, n1, h) => col.addPolygon([[x0, -n0], [x1, -n0], [x1, -n1], [x0, -n1]], h);
  kit.base = new THREE.Matrix4();
  // --- binari: traversine, rotaie e lastre del vecchio attraversamento
  for (const ty of TRK) {
    for (let x = X0; x < X1; x += 0.62) box('matte', '#77706a', x, x + 0.24, 0.1, 0.2, ty + 1.25, ty - 1.25);
    for (const g of [-0.72, 0.72]) {
      box('metal', '#6a6460', X0, X1, 0.2, 0.3, ty + g + 0.04, ty + g - 0.04);
      box('metal', '#a9a49c', X0, X1, 0.3, 0.33, ty + g + 0.035, ty + g - 0.035);
    }
    for (const [n0, n1] of [[ty + 1.6, ty + 0.8], [ty + 0.62, ty - 0.62], [ty - 0.8, ty - 1.6]]) box('matte', '#6f6b66', -233.6, -224.0, 0.1, 0.3, n0, n1);
  }
  box('matte', '#3b3b3d', -233.0, -225.2, 0.02, 0.093, -120.9, -134.1);  // asfalto rimasto fino ai binari (nord)
  box('matte', '#3b3b3d', -230.4, -223.6, 0.02, 0.093, -137.4, -137.7);
  box('matte', '#3b3b3d', -230.0, -223.4, 0.02, 0.093, -141.0, -145.6);  // (sud)
  // --- pali della linea aerea e fili
  for (const x of [-250, -214]) for (const [n, sd] of [[-132.9, 1], [-142.3, -1]]) {
    box('metal', '#8d9298', x - 0.12, x + 0.12, 0, 7.4, n + 0.09, n - 0.09);
    box('metal', '#8d9298', x - 0.05, x + 0.05, 6.6, 6.7, n, n - sd * 4.6);
    box('metal', '#8d9298', x - 0.04, x + 0.04, 6.0, 6.06, n, n - sd * 3.6);
    colRect(x - 0.2, x + 0.2, n + 0.2, n - 0.2, 7);
  }
  { const pts = [];
    for (const ty of TRK) for (const [h, sag] of [[5.7, 0], [6.6, 0.45]]) for (let x = X0 - 30; x < X1 + 30; x += 6) {
      const sg = (t) => h - sag * Math.sin(((((t + 250) % 36) + 36) % 36) / 36 * Math.PI);
      pts.push(x, sg(x), -ty, x + 6, sg(x + 6), -ty);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2a2a' })));
  }
  // --- barriere del passaggio a livello, abbassate per sempre, con i loro armadietti
  for (const [xb, n, dir] of [[-234.4, -133.0, 1], [-223.2, -142.0, -1]]) {
    box('metal', '#d9d6cf', xb - 0.28, xb + 0.28, 0, 1.15, n + 0.28, n - 0.28);
    box('dark', '#3a3a3a', xb - 0.1, xb + 0.1, 1.15, 1.45, n + 0.1, n - 0.1);
    for (let k = 0; k < 9; k++) { const xa = xb + dir * (0.3 + k * 0.85); box('matte', k % 2 ? '#f2f2ee' : '#c8202a', Math.min(xa, xa + dir * 0.85), Math.max(xa, xa + dir * 0.85), 0.95, 1.07, n + 0.05, n - 0.05); }
    const xt = xb + dir * 8.0; box('metal', '#d9d6cf', xt - 0.05, xt + 0.05, 0, 0.95, n + 0.05, n - 0.05); // forcella d'appoggio
    colRect(xb - 0.3, xb + 0.3, n + 0.3, n - 0.3, 1.5);
  }
  // --- nord: recinzione verde della ferrovia che chiude la strada
  for (let x = -246; x < -213.9; x += 2.5) {
    const ds = Math.min(2.5, -213.5 - x), n = -131.6;
    box('metal', '#3e5a3a', x - 0.03, x + 0.03, 0, 1.8, n + 0.03, n - 0.03);
    for (let y = 0.15; y < 1.8; y += 0.15) box('dark', '#4a6a44', x, x + ds, y - 0.006, y + 0.006, n + 0.006, n - 0.006);
    for (let xx = x + 0.15; xx < x + ds; xx += 0.15) box('dark', '#4a6a44', xx - 0.006, xx + 0.006, 0, 1.8, n + 0.006, n - 0.006);
  }
  colRect(-246, -213.5, -131.5, -131.7, 1.8);
  for (const x of [-233.5, -224.6]) box('matte', '#e8e6e0', x - 0.1, x + 0.1, 0, 1.0, -131.2, -131.4); // paracarri bianchi
  // --- sud: staccionata bianca verso i binari, muro dell'azienda col pannello fotografico (generico, senza marchio)
  for (let x = -240; x < -216; x += 0.22) box('matte', '#f2f2ee', x, x + 0.1, 0, 1.2, -143.1, -143.15);
  for (const y of [0.3, 0.95]) box('matte', '#f2f2ee', -240, -216, y, y + 0.08, -143.15, -143.22);
  colRect(-240, -216, -143.05, -143.25, 1.3);
  box('matte', '#d8d6d0', -223.0, -222.6, 0, 0.9, -143.4, -160.0);                      // muretto
  box('matte', '#2b2b2d', -223.0, -222.75, 0.9, 2.6, -143.6, -154.0);                     // pannello scuro
  box('matte', '#c8202a', -223.04, -222.75, 0.9, 1.15, -143.6, -154.0);                   // fascia rossa
  { const r = mulberry(1947);
    for (let i = 0; i < 26; i++) { const nn = -143.9 - (i % 13) * 0.78, yy = 1.25 + Math.floor(i / 13) * 0.66, v = Math.floor(90 + r() * 140);
      box('matte', `rgb(${v},${v},${v})`, -223.05, -223.0, yy, yy + 0.6, nn, nn - 0.72); } }   // collage di foto in bianco e nero
  for (let nn = -154.4; nn > -160; nn -= 0.16) box('dark', '#1c1c1c', -222.95, -222.85, 0.9, 2.1, nn, nn - 0.03); // cancello
  colRect(-223.1, -222.5, -143.4, -160, 2.6);
  // --- portale di limitazione d'altezza a strisce (Street View fornaci2/06)
  { const n = -178, xc = -225.9;
    for (const sx of [-3.1, 3.1]) for (let k = 0; k < 10; k++) box('matte', k % 2 ? '#f2f2ee' : '#1a1a1a', xc + sx - 0.12, xc + sx + 0.12, k * 0.48, (k + 1) * 0.48, n + 0.12, n - 0.12);
    box('metal', '#9aa0a5', xc - 3.25, xc + 3.25, 4.5, 4.68, n + 0.1, n - 0.1);
    for (let k = 0; k < 10; k++) box('matte', k % 2 ? '#f2f2ee' : '#c8202a', xc - 3.0 + k * 0.6, xc - 2.4 + k * 0.6, 4.2, 4.5, n + 0.04, n - 0.04);
    for (const sx of [-3.1, 3.1]) colRect(xc + sx - 0.15, xc + sx + 0.15, n + 0.15, n - 0.15, 4.7);
  }
  // --- cartelli
  pole(-233.8, -78.0, 0, 1, ['deadEnd']);                         // imbocco da via Roma
  pole(-233.6, -129.8, 0, 1, ['noEntry']);                        // fondo nord
  pole(-224.0, -146.2, 0, -1, ['noEntry']);                       // fondo sud
  pole(-222.2, -179.4, 0, -1, ['height450'], 2.3);
  void ctx;
}


// ================================================================ via Dante (dal Duomo al capitello di via Barina)
// Riferimenti: sequenze fotografiche Mapillary (CC BY-SA 4.0) 2016, 2019 e 2025 lungo la via.
function awningFront(col) { // tende sopra le vetrine del piano terra
  return (kit, d) => {
    const { L, groundH } = d;
    for (let x = 0.6; x < L - 1.6; x += 3.2) {
      const g = new THREE.BoxGeometry(2.4, 0.05, 1.3); g.rotateX(0.35); g.translate(x + 1.2, groundH - 0.5, 0.62); kit.add('matte', g, col);
    }
  };
}
function dtBarFront(kit, d) { // bar all'incrocio con via Barina, tenda e insegna generica (B_535)
  awningFront('#efe6d0')(kit, d);
  const { L, groundH, ctx, F } = d;
  ctx.sign(F, L * 0.5, groundH + 0.25, 0.12, 1.8, 0.45, 'BAR', { bg: '#2a2a2a', fg: '#f2e6c4', font: 'bold 72px Georgia' });
}
const DT_SPECS = {
  // lato est (sinistra andando verso sud)
  367675796: { h: 10.4, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#ecdfc6', trim: '#f4ecdc', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: awningFront('#7a5a3c') },
  367670314: { h: 6.8, floors: 2, groundH: 3.4, ground: 'portico', porticoPlain: true, wall: '#e9dcc2', trim: '#f2eadb', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675080: { h: 10.4, floors: 3, wall: '#e6d4b4', trim: '#f2e8d6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367674213: { h: 6.6, floors: 2, wall: '#cfcdc6', trim: '#e2e0da', shutter: '#8a8d90', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.7, pitch: 0.3 },
  367675925: { h: 10.5, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#ebe5d8', trim: '#f4f1ea', shutter: '#8a8d90', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a38', roof: 'hip', roofCol: '#8f5a46', eave: 0.9, pitch: 0.25, decorate: shopSign('BANCA', '#b0302a', '#ffffff') },
  367671137: { h: 9.5, floors: 3, wall: '#f0ede6', trim: '#f8f6f0', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675574: { h: 7, floors: 2, wall: '#d8d2c4', trim: '#e8e4da', shutter: '#5a5a58', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.7, pitch: 0.3 },
  367673403: { h: 9, floors: 3, groundH: 3.2, ground: 'shops', noShopSigns: true, wall: '#efece4', trim: '#f8f6f0', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: awningFront('#5a6e5a') },
  367675603: { h: 7.5, floors: 2, wall: '#f2efe8', trim: '#faf8f2', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367672133: { h: 6.8, floors: 2, wall: '#e8c55a', trim: '#f2e6c4', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367673300: { h: 8.9, floors: 3, groundH: 3.2, ground: 'shops', noShopSigns: true, wall: '#c8644e', trim: '#ecd8c8', shutter: '#efe8dc', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.8, pitch: 0.3, decorate: awningFront('#b9a68a') },
  367675191: { h: 8.7, floors: 3, wall: '#ecd04e', trim: '#f4ead0', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: awningFront('#f2f0ea') },
  367672257: { h: 8.1, floors: 2, wall: '#f1efe9', trim: '#f8f6f0', shutter: '#7a5a3c', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3 },
  367672111: { h: 9.6, floors: 3, wall: '#f1efe9', trim: '#f8f6f0', shutter: '#7a5a3c', shutterType: 'roller', longBalcony: [1, 2], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3 },
  367671272: { h: 7.8, floors: 2, groundH: 3.2, ground: 'portico', porticoPlain: true, wall: '#cf6e45', trim: '#c86a42', shutter: '#2a2522', closed: 0, roof: 'gable', roofCol: '#6a6a66', eave: 0.6, pitch: 0.35 }, // casa in costruzione (B_376)
  367675249: { h: 9.5, floors: 3, wall: '#f2f0ea', trim: '#faf8f2', shutter: '#e0b22a', shutterType: 'wood', longBalcony: [1, 2], railCol: '#3e5a40', roof: 'gable', roofCol: '#8a5a40', eave: 1.0, pitch: 0.38 },
  367673250: { h: 8.5, floors: 2, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#e9e4da', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: awningFront('#e8dfc8') },
  367673176: { h: 8, floors: 2, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#e9e4da', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: awningFront('#e8dfc8') },
  367675858: { h: 10.1, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#eeeae2', trim: '#f6f4ee', shutter: '#9a5a3c', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.8, pitch: 0.28, decorate: awningFront('#d8d2c2') },
  367674873: { h: 9.4, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#e9d9b0', trim: '#f2e8d0', shutter: '#6a4a30', shutterType: 'wood', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: dtBarFront },
  367674311: { h: 9.5, floors: 3, wall: '#d9c27a', trim: '#e8dcb4', shutter: '#6a4a30', shutterType: 'wood', closed: 0.4, roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.3 }, // vecchia casa gialla di via Barina (B_560)
  // lato ovest (destra andando verso sud)
  367676015: { h: 8.7, floors: 2, groundH: 3.8, ground: 'showroom', frame: '#3a3f44', wall: '#e6a888', trim: '#f2dccb', shutter: '#7a4a3a', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675894: { h: 9.6, floors: 3, wall: '#e39a73', trim: '#f2d8c6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367674564: { h: 7.7, floors: 2, wall: '#e8a07a', trim: '#f2dccb', shutter: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367673205: { h: 8.6, floors: 2, wall: '#e6dccb', trim: '#f2ece0', shutter: '#5a5a58', shutterType: 'roller', roof: 'hip', roofCol: '#7e5040', eave: 1.0, pitch: 0.25 },
  367675978: { h: 9, floors: 3, wall: '#d8c6aa', trim: '#e8dcc6', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a38', roof: 'hip', roofCol: '#8f5a46', eave: 0.9, pitch: 0.3 },
  367675008: { h: 9.2, floors: 3, wall: '#e8cf8a', trim: '#f2e6c4', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675844: { h: 9.8, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#ecd9a0', trim: '#f4ead0', shutter: '#7a4a3a', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: awningFront('#6a4a34') },
  367672721: { h: 10.3, floors: 3, ground: 'garage', garage: '#c86a3a', garages: 3, wall: '#e3c9a2', trim: '#f0e2cc', shutter: '#7a4a3a', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a2a22', roof: 'hip', roofCol: '#8f5a46', eave: 0.9, pitch: 0.3 },
  367673748: { h: 7.4, floors: 2, wall: '#efe3c8', trim: '#f6eedc', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#8f5a46', eave: 1.1, pitch: 0.35 },
  367671533: { h: 9.3, floors: 3, wall: '#ecdcb8', trim: '#f4ead4', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675598: { h: 9.8, floors: 3, wall: '#eadbbd', trim: '#f4ead4', shutter: '#7a4a3a', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675183: { h: 7.7, floors: 2, groundH: 3.4, wall: '#efe6d0', trim: '#f8f2e4', shutter: '#6a4a30', arches: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: shopSign('FARMACIA', '#2f6a3a', '#eef6ea') }, // farmacia (B_407)
};

function modernLamp(kit, x, y, tx, ty, sd) { // palo dritto con armatura piatta (F_078-F_276)
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(ty, tx)).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.06, 0.11, 8.6, 8); p.translate(0, 4.3, 0); kit.add('metal', p, '#7d8287');
  kit.box('metal', '#7d8287', -0.05, 0.05, 8.5, 8.58, Math.min(0, -sd * 1.1), Math.max(0, -sd * 1.1));
  kit.box('metal', '#5d6268', -0.2, 0.2, 8.42, 8.56, -sd * 1.1 - 0.35, -sd * 1.1 + 0.35);
  kit.box('glass', '#eef0e6', -0.17, 0.17, 8.4, 8.42, -sd * 1.1 - 0.3, -sd * 1.1 + 0.3);
  kit.base = new THREE.Matrix4();
}
function curvedLamp(kit, x, y, tx, ty, sd) { // lampione a pastorale (B_435-B_504)
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(ty, tx)).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.07, 0.12, 7.6, 8); p.translate(0, 3.8, 0); kit.add('metal', p, '#9aa0a5');
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 7.5, 0), new THREE.Vector3(0, 8.9, -sd * 0.1), new THREE.Vector3(0, 8.6, -sd * 1.5));
  kit.add('metal', new THREE.TubeGeometry(c, 8, 0.05, 5), '#9aa0a5');
  kit.box('metal', '#6d737a', -0.16, 0.16, 8.35, 8.6, -sd * 1.5 - 0.3, -sd * 1.5 + 0.3);
  kit.box('glass', '#eef0e6', -0.13, 0.13, 8.33, 8.35, -sd * 1.5 - 0.25, -sd * 1.5 + 0.25);
  kit.base = new THREE.Matrix4();
}

function danteExtras({ kit, ctx, col, rand, pole, tryTree, inBuilding, chain, W2, scene, otherDist }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const sR = chain.project(-38, -136).s; // passaggio a livello

  // --- lampioni sul lato ovest: dritti in paese, a pastorale verso via Barina
  for (let s = 18; s < chain.len - 8; s += 32) {
    if (Math.abs(s - sR) < 12) continue;
    const { q, x, y } = at(s, 1, W2 + 1.0);
    if (inBuilding(x, y) || otherDist(x, y) < 1.5) continue;
    (s < 420 ? modernLamp : curvedLamp)(kit, x, y, q.tx, q.ty, 1);
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  }

  // --- passaggio a livello con barriere (F_078, F_098): lastra sui binari, barriere alzate, semafori, catenaria
  {
    const q = chain.at(sR), rot = Math.atan2(q.ty, q.tx);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(q.x, 0, -q.y);
    kit.box('matte', '#5e5b57', -4.4, 4.4, 0, 0.13, -W2 - 1.6, W2 + 1.6);
    for (const ty of [-134, -138]) {
      const ss = chain.project(-38, ty).s - sR;
      for (const g of [-0.72, 0.72]) kit.box('metal', '#6a6460', ss + g - 0.04, ss + g + 0.04, 0.13, 0.18, -W2 - 1.6, W2 + 1.6);
    }
    for (const [sx, sd] of [[-7.5, 1], [7.5, -1]]) { // a destra di chi arriva
      const z = sd * (W2 + 1.1);
      kit.box('metal', '#d9d6cf', sx - 0.28, sx + 0.28, 0, 1.15, z - 0.28, z + 0.28);
      kit.box('dark', '#3a3a3a', sx - 0.1, sx + 0.1, 1.15, 1.45, z - 0.1, z + 0.1);
      const zb = z - sd * 0.35;
      for (let k = 0; k < 8; k++) kit.box('matte', k % 2 ? '#f2f2ee' : '#c8202a', sx - 0.06, sx + 0.06, 1.3 + k * 0.72, 1.3 + (k + 1) * 0.72, zb - 0.05, zb + 0.05);
      // semaforo a due luci rosse rivolto verso il traffico
      const zl = z + sd * 0.7, face = sx < 0 ? -1 : 1;
      kit.box('dark', '#3a3a3a', sx - 0.05, sx + 0.05, 0, 3.0, zl - 0.05, zl + 0.05);
      kit.box('dark', '#1e1e1e', sx - 0.05, sx + 0.05, 2.35, 2.6, zl - 0.55, zl + 0.55);
      for (const dz of [-0.35, 0.35]) kit.box('matte', '#7a1410', sx + face * 0.06 - 0.02, sx + face * 0.06 + 0.02, 2.38, 2.57, zl + dz - 0.1, zl + dz + 0.1);
      kit.box('matte', '#f2f2ee', sx - 0.03, sx + 0.03, 1.6, 2.25, zl - 0.45, zl + 0.45); // croce di S. Andrea (semplificata)
    }
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(...(() => { const p = at(sR - 7.5, 1, W2 + 1.1); return [p.x, -p.y]; })(), 0.4, 0.4, 0), 2);
    col.addPolygon(boxPolyRot(...(() => { const p = at(sR + 7.5, -1, W2 + 1.1); return [p.x, -p.y]; })(), 0.4, 0.4, 0), 2);
    // pali della linea aerea ai lati dei binari e fili sopra le rotaie
    const ux = 1, uy = 0.022, ul = Math.hypot(ux, uy), u = [ux / ul, uy / ul], n = [u[1], -u[0]]; // n verso sud
    const C = [-38, -136];
    const P = (a, z) => [C[0] + u[0] * a + n[0] * z, C[1] + u[1] * a + n[1] * z];
    for (const a of [-16, 16, -52, 52]) for (const side of [-1, 1]) {
      const [x, y] = P(a, side * 3.6);
      if (inBuilding(x, y)) continue;
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(u[1], u[0])).setPosition(x, 0, -y);
      kit.box('metal', '#8d9298', -0.12, 0.12, 0, 7.4, -0.09, 0.09);
      kit.box('metal', '#8d9298', -0.05, 0.05, 6.6, 6.7, Math.min(0, -side * 2.6), Math.max(0, -side * 2.6));
      kit.box('metal', '#8d9298', -0.04, 0.04, 6.0, 6.06, Math.min(0, -side * 2.0), Math.max(0, -side * 2.0));
      kit.base = new THREE.Matrix4();
      col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 7);
    }
    const pts = [];
    for (const z of [-2, 2]) for (const [h, sag] of [[5.7, 0], [6.6, 0.45]]) {
      for (let a = -70; a < 70; a += 6) {
        const A = P(a, z), B = P(a + 6, z), sg = (t) => h - sag * Math.sin(((((t + 70) % 36) + 36) % 36) / 36 * Math.PI);
        pts.push(A[0], sg(a), -A[1], B[0], sg(a + 6), -B[1]);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2a2a' })));
  }

  // --- capitello della Madonna nell'isola spartitraffico di via Barina (B_535, L_527)
  {
    const cx = 46, cy = -525;
    kit.base = new THREE.Matrix4().makeTranslation(cx, 0, -cy);
    const d = new THREE.CylinderGeometry(1.9, 1.95, 0.2, 28); d.translate(0, 0.1, 0); kit.add('matte', d, '#c9c4ba');
    const l = new THREE.CylinderGeometry(1.7, 1.7, 0.03, 28); l.translate(0, 0.21, 0); kit.add('leaf', l, '#5f8a3a');
    kit.box('matte', '#d8d3c8', -0.62, 0.62, 0.2, 0.8, -0.62, 0.62);
    kit.box('matte', '#ece8df', -0.42, 0.42, 0.8, 2.7, -0.42, 0.42);
    kit.box('matte', '#d8d3c8', -0.52, 0.52, 2.7, 2.86, -0.52, 0.52);
    const W = '#f3f1ea';
    const robe = new THREE.CylinderGeometry(0.15, 0.36, 1.35, 12); robe.translate(0, 3.53, 0); kit.add('matte', robe, W);
    const mantle = new THREE.ConeGeometry(0.3, 0.55, 12); mantle.translate(0, 4.1, 0); kit.add('matte', mantle, W);
    const head = new THREE.SphereGeometry(0.12, 12, 10); head.translate(0, 4.36, 0); kit.add('matte', head, W);
    for (const sx of [-1, 1]) { const a = new THREE.CylinderGeometry(0.045, 0.05, 0.42, 6); a.rotateZ(sx * 0.9); a.translate(sx * 0.16, 3.92, -0.12); kit.add('matte', a, W); } // mani giunte
    const halo = new THREE.TorusGeometry(0.2, 0.018, 6, 20); halo.translate(0, 4.42, 0.12); kit.add('metal', halo, '#d9b24a');
    for (const sx of [-0.25, 0.25]) { const v = new THREE.CylinderGeometry(0.12, 0.09, 0.28, 8); v.translate(sx, 0.95, -0.55); kit.add('matte', v, '#b85a3a'); const f = new THREE.IcosahedronGeometry(0.16, 0); f.translate(sx, 1.18, -0.55); kit.add('leaf', f, '#c0303a'); }
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(cx, -cy, 1.9, 1.9, 0), 3);
    pole(cx, cy + 1.75, 0, 1, ['keepRight'], 0.9);
  }

  // --- croce verde della farmacia su palo, perpendicolare alla via (B_407)
  {
    const { q, x, y } = at(398, 1, W2 + 1.4);
    if (!inBuilding(x, y)) {
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
      kit.box('metal', '#8a9096', -0.06, 0.06, 0, 3.6, -0.06, 0.06);
      for (const [hh, ww] of [[0.3, 0.9], [0.9, 0.3]]) kit.box('matte', '#3ee06a', -0.07, 0.07, 3.9 - hh / 2, 3.9 + hh / 2, -ww / 2, ww / 2);
      kit.base = new THREE.Matrix4();
    }
  }

  // --- cartelloni pubblicitari verso i campi (B_461-B_504)
  const POSTERS = [['OFFERTE', '#c0303a'], ['SALDI', '#2a4a9a'], ['MOBILI', '#3a6a3a']];
  POSTERS.forEach(([t, c], i) => {
    const { q, x, y } = at(468 + i * 16, 1, W2 + 3.0);
    if (inBuilding(x, y)) return;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    for (const z of [-1.2, 1.2]) kit.box('dark', '#4a4f4a', -0.05, 0.05, 0, 3.4, z - 0.05, z + 0.05);
    kit.box('dark', '#3e5a45', -0.06, 0.06, 1.3, 3.4, -1.5, 1.5);
    kit.base = new THREE.Matrix4();
    for (const f of [1, -1]) {
      const F = { M: new THREE.Matrix4().makeRotationY(Math.atan2(f * q.tx, -f * q.ty)).setPosition(x, 0, -y) };
      ctx.sign(F, 0, 2.35, 0.08, 2.8, 1.9, t, { bg: '#f4f0e6', fg: c, font: 'bold 110px Arial' });
    }
    col.addPolygon(boxPolyRot(x, -y, 0.3, 1.5, Math.atan2(q.ty, q.tx)), 3);
  });

  // --- alberi delle foto
  const r = mulberry(91);
  for (const s of [118, 123, 128, 196, 201]) { const { x, y } = at(s, -1, W2 + 4.2); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 8 + r() * 3)); }
  { const { x, y } = at(142, -1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 9)); }          // pino potato (F_136)
  { const { x, y } = at(178, 1, W2 + 5); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.4, r: 1.5, cols: ['#8a2c2a', '#9c3a30', '#7a2626'] })); } // acero rosso (F_178)
  { const { x, y } = at(286, 1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 15)); }         // grande abete (B_293)
  for (const [s, sd] of [[300, 1], [306, 1], [352, 1], [402, -1], [408, -1], [440, -1]]) { const { x, y } = at(s, sd, W2 + 4.5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2.5)); }

  // --- segnaletica
  const facing = (s, sd, off, back) => { const { q, x, y } = at(s, sd, off); return [x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty]; };
  pole(...facing(36, 1, W2 + 0.9), ['height450', 'levelCrossing'], 1.8);       // F_036
  pole(...facing(sR + 34, -1, W2 + 0.9, true), ['height450', 'levelCrossing'], 1.8);
  pole(...facing(186, 1, W2 + 0.9), ['parking']);                                // F_178
  for (const s of [205, 368]) {                                                   // F_197, B_376
    const z = chain.at(s);
    pole(z.x + z.rx * (W2 + 0.7) - z.tx * 2, z.y + z.ry * (W2 + 0.7) - z.ty * 2, -z.tx, -z.ty, ['pedestrian']);
    pole(z.x - z.rx * (W2 + 0.7) + z.tx * 2, z.y - z.ry * (W2 + 0.7) + z.ty * 2, z.tx, z.ty, ['pedestrian']);
  }
  pole(...facing(374, -1, W2 + 0.9, true), ['parking']);                         // B_376
  pole(...facing(445, -1, W2 + 0.9, true), ['limit50']);
  void rand; void otherDist;
}

// ================================================================ via Monte Grappa (dalla piazza verso via Piave), foto Street View dell'utente
function mgFlagBalcony(kit, d) { // casa bianca col balcone lungo e la bandiera (foto 3)
  const { L, groundH } = d, x = L * 0.78, y = groundH + 1.0;
  const g = new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6); g.rotateZ(-0.7); g.translate(x + 0.7, y + 0.8, 1.2); kit.add('metal', g, '#d9d9d4');
  ['#2e8a3e', '#f4f4f0', '#c8202a'].forEach((c, i) => kit.box('matte', c, x + 1.0 + i * 0.32, x + 1.32 + i * 0.32, y + 0.2, y + 1.15, 1.18, 1.21));
}
function mgPastry(kit, d) { // casa gialla: piano terra in opus incertum, vetrina della pasticceria, garage, tettoia a travi (foto 30)
  const { L, groundH, ctx, F } = d;
  kit.box('pebble', '#e6d9c4', 0, L, 0, groundH - 0.15, 0, 0.14);
  kit.box('matte', '#efe6d2', 0, L, groundH - 0.15, groundH, 0, 0.2);
  const w0 = 0.8, w1 = Math.min(L * 0.45, 5.2);
  kit.box('dark', '#4a3a2c', w0 - 0.08, w1 + 0.08, 0.35, 2.55, 0.14, 0.18);
  kit.box('glass', '#3a4650', w0, w1, 0.45, 2.45, 0.18, 0.2);
  for (const x of [(w0 + w1) / 2]) kit.box('dark', '#4a3a2c', x - 0.04, x + 0.04, 0.45, 2.45, 0.18, 0.22);
  ctx.sign(F, (w0 + w1) / 2, 2.8, 0.22, Math.min(3.2, w1 - w0), 0.38, 'PASTICCERIA', { bg: '#f3ead8', fg: '#7a3a2a', font: 'italic bold 60px Georgia' });
  // tettoia a travi di legno con coppi sopra vetrina e ingresso
  for (let x = w0 - 0.3; x <= w1 + 0.35; x += 0.6) kit.box('matte', '#6a4428', x - 0.05, x + 0.05, 3.05, 3.17, 0.14, 1.3);
  const r = new THREE.BoxGeometry(w1 - w0 + 0.9, 0.06, 1.35); r.rotateX(0.2); r.translate((w0 + w1) / 2, 3.3, 0.78); kit.add('roof', r, '#a8603f');
  // portone del garage
  const g0 = L - 3.6, g1 = L - 1.0;
  if (g0 > w1 + 0.6) { kit.box('slats', '#cfc9bd', g0, g1, 0, 2.4, 0.14, 0.18); kit.box('matte', '#efe6d2', g0 - 0.12, g1 + 0.12, 2.4, 2.55, 0.14, 0.2); }
}
function mgBoutique(h) { // palazzina d'angolo con fascia salmone, tetto piano sporgente, negozio (foto 9)
  return (kit, d) => {
    const { L, groundH, ctx, F } = d;
    kit.box('plaster', '#e49a7c', -0.05, L + 0.05, groundH - 0.05, groundH + 0.45, 0, 0.12);
    kit.box('matte', '#ece6da', -0.8, L + 0.8, h - 0.05, h + 0.3, -0.4, 1.0);
    ctx.sign(F, L * 0.35, groundH - 0.45, 0.16, Math.min(3.2, L * 0.4), 0.42, 'BOUTIQUE', { bg: null, fg: '#2a2a2a', font: 'bold 64px Didot, Georgia' });
  };
}
function mgBrickHouse(kit, d) { // lesene in mattoni agli spigoli (foto 40, lato est)
  const { L } = d, H = 6.0 + 3.0;
  for (const x of [0, L - 0.45]) kit.box('brick', '#ffffff', x, x + 0.45, 0, H - 0.6, 0, 0.12);
  kit.box('brick', '#ffffff', 0, L, d.groundH - 0.2, d.groundH, 0, 0.12);
}
function mgShowroom(kit, d) { // negozi con cornici rosa e grande soletta del balcone (foto 40, lato ovest)
  const { L, groundH } = d;
  for (let x = 0.6; x < L - 1; x += 3.4) kit.box('plaster', '#d99a9a', x - 0.1, x + 0.1, 0, groundH, 0, 0.16);
  kit.box('matte', '#efe8dc', -0.3, L + 0.3, groundH, groundH + 0.25, 0, 2.0);
}
function mgYellowBand(kit, d) { // condominio crema con fascia gialla (foto 15)
  const { L, groundH, floorH } = d;
  kit.box('plaster', '#e9c86a', -0.04, L + 0.04, groundH + floorH - 0.25, groundH + floorH + 0.25, 0, 0.08);
}
function mgPinkStair(kit, d) { // casa rosa con tenda bianca (foto 15); la scala esterna è sul retro: la casa è a filo strada
  const { L, groundH } = d, a0 = L * 0.55, a1 = Math.min(L - 0.4, a0 + 4);
  const g = new THREE.BoxGeometry(a1 - a0, 0.05, 1.4); g.rotateX(0.32); g.translate((a0 + a1) / 2, groundH - 0.55, 0.68); kit.add('matte', g, '#f4f2ec');
}
function mgStripeAwning(col) { // veranda con tenda a strisce (foto 23)
  return (kit, d) => {
    const { L, groundH } = d, a0 = L * 0.15, a1 = Math.min(L - 0.4, a0 + 6), n = 12, w = (a1 - a0) / n;
    for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w, 0.05, 2.2); g.rotateX(0.3); g.translate(a0 + w * (i + 0.5), groundH - 0.4, 1.05); kit.add('matte', g, i % 2 ? col : '#f2f0ea'); }
    for (const x of [a0 + 0.1, a1 - 0.1]) kit.box('dark', '#4a4a48', x - 0.04, x + 0.04, 0, groundH - 0.75, 2.05, 2.13);
    kit.box('matte', '#d8d2c6', a0, a1, 0, 0.12, 0, 2.3);
  };
}
function mgPergola(kit, d) { // casa bianca con scala esterna e pergolato (foto 23)
  outerStair('#3a3a3a')(kit, d);
  const { L } = d, a0 = L * 0.6, a1 = Math.min(L - 0.3, a0 + 4);
  for (const x of [a0, a1]) kit.box('matte', '#7a5534', x - 0.07, x + 0.07, 0, 2.5, 2.6, 2.74);
  kit.box('matte', '#7a5534', a0 - 0.2, a1 + 0.2, 2.5, 2.62, 2.6, 2.74);
  for (let x = a0; x <= a1 + 0.01; x += 0.5) kit.box('matte', '#7a5534', x - 0.04, x + 0.04, 2.62, 2.7, 0, 2.9);
  for (let i = 0; i < 6; i++) { const b = new THREE.IcosahedronGeometry(0.35, 0); b.translate(a0 + (a1 - a0) * (i / 5), 2.85, 1.2 + (i % 2) * 0.9); kit.add('leaf', b, '#4f7a34'); }
}
function mgGlassBlock(kit, d) { // casa bianca con finestra in vetrocemento, oblò e portoncino ad arco (foto 60)
  const { L, groundH, floorH } = d, x0 = L * 0.18, y0 = groundH + 0.3;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) kit.box('glass', (i + j) % 2 ? '#c9d6dc' : '#bccbd2', x0 + i * 0.22, x0 + i * 0.22 + 0.2, y0 + j * 0.22, y0 + j * 0.22 + 0.2, 0, 0.06);
  const y = groundH + floorH * 0.55, cx = L * 0.42;
  kit.arc('matte', '#e8e4da', cx, y, 0.42, 0.1, 0.05, Math.PI * 2, 4, 20);
  kit.disk('glass', '#20262b', cx, y, 0.36, 0, 0.04, 16);
  const a0 = L * 0.62, a1 = a0 + 1.2;
  kit.box('matte', '#6a4428', a0, a1, 0, 2.1, 0, 0.06);
  archBay(kit, 'matte', '#6a4428', a0, a1, 2.1, 2.7, 0, 0.06);
  kit.box('matte', '#d8d2c6', a0 - 0.2, a1 + 0.2, 0, 0.16, 0, 0.6);
}

const MG_SPECS = {
  // lato ovest, dalla piazza
  367670590: { h: 6.6, floors: 2, groundH: 3.1, wall: '#f2efe9', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], balconyDepth: 1.3, railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, mainDir: [1, -0.15], decorate: mgFlagBalcony },
  367674887: { h: 9.8, floors: 3, wall: '#ece3cf', trim: '#f4eedf', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675404: { h: 7.8, floors: 2, groundH: 3.4, wall: '#efe4cc', trim: '#f6efe0', shutter: '#8a6a4a', shutterType: 'roller', roof: 'hip', roofCol: '#b0603f', eave: 1.0, pitch: 0.33, chimneys: 2 },
  367675041: { h: 9.2, floors: 3, groundH: 3.4, ground: 'showroom', frame: '#c98a8a', wall: '#efd9c8', trim: '#f6ece2', shutter: '#8a6a4a', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: mgShowroom },
  367670555: { h: 9.0, floors: 3, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#7a5a3c', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a38', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.28, decorate: mgYellowBand },
  367671660: { h: 6.6, floors: 2, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#7a5a3c', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.28, decorate: mgYellowBand },
  367674375: { h: 9.7, floors: 3, wall: '#e9c768', trim: '#f2e4be', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3 },
  367673012: { h: 6.4, floors: 2, groundH: 3.0, wall: '#f3f1ec', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.32, decorate: outerStair('#d8d8d4') },
  367675407: { h: 7.8, floors: 2, groundH: 3.2, wall: '#efe6d6', trim: '#f6f0e4', shutter: '#3e6a46', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32, decorate: mgStripeAwning('#3f7a4a') },
  367672547: { h: 8.6, floors: 2, groundH: 3.4, wall: '#efe9dc', trim: '#f6f2ea', shutter: '#7a5a3c', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  // lato est
  367675322: { h: 6.7, floors: 2, groundH: 3.4, wall: '#ebc65e', trim: '#f2e4be', shutter: '#3e6a46', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, mainDir: [-1, 0.15], decorate: mgPastry },
  367673548: { h: 10.2, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#efe9dd', trim: '#f6f2ea', shutter: '#8a8d90', shutterType: 'roller', roof: 'flat', decorate: mgBoutique(10.2) },
  367674117: { h: 9.0, floors: 2, groundH: 3.2, ground: 'garage', garage: '#a8322a', garages: 2, wall: '#efe6d6', trim: '#f4eee2', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#5a3a2a', roof: 'gable', roofCol: '#9a5c44', eave: 0.9, pitch: 0.4, decorate: mgBrickHouse },
  367672197: { h: 7.0, floors: 2, wall: '#e9b4a2', trim: '#f2e4dc', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32 },
  367670791: { h: 6.8, floors: 2, groundH: 3.0, wall: '#eab6a4', trim: '#f4e8e0', shutter: '#7a4a3a', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.32, decorate: mgPinkStair },
  367671218: { h: 9.9, floors: 3, groundH: 3.2, wall: '#ecca62', trim: '#f2e4be', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [2], railCol: '#3a2a22', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: outerStair('#5a3a2a') },
  367673246: { h: 9.0, floors: 2, groundH: 3.6, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#7a5a3c', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3 },
  367675488: { h: 7.0, floors: 2, wall: '#ebcb6a', trim: '#f2e4be', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3 },
  367671280: { h: 9.0, floors: 2, groundH: 3.4, wall: '#f3f1ec', trim: '#e2ddd2', shutter: '#7a5a3c', shutterType: 'roller', longBalcony: [1], railCol: '#3a3a3a', roof: 'hip', roofCol: '#9a5c44', eave: 0.9, pitch: 0.3, decorate: mgPergola },
  367672859: { h: 7.7, floors: 2, groundH: 3.2, wall: '#f3f1ec', trim: '#e6e2d8', shutter: '#8a8d90', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3, decorate: mgGlassBlock },
};

// ================================================================ via Giovanni XXIII e via Fontanivese (dalla piazza a via del Lazzaretto), riferimento Street View
function gxRecess(kit, d) { // casa arancione: porte in nicchie profonde con stipiti in rilievo (s 40)
  const { L } = d;
  for (const x of [L * 0.28, L * 0.62]) {
    kit.box('dark', '#26231f', x - 0.6, x + 0.6, 0, 2.25, 0, 0.02);
    for (const sx of [-1, 1]) kit.box('plaster', '#d98458', x + sx * 0.6 - 0.12, x + sx * 0.6 + 0.12, 0, 2.4, 0, 0.22);
    kit.box('plaster', '#d98458', x - 0.72, x + 0.72, 2.25, 2.45, 0, 0.22);
  }
}
function gxBalconyPlants(kit, d) { // casa bianca col balcone lungo pieno di vasi (s 80)
  const { L, groundH } = d;
  for (let x = 0.8; x < L - 0.6; x += 0.85) {
    const p = new THREE.CylinderGeometry(0.16, 0.12, 0.3, 8); p.translate(x, groundH + 0.15, 0.9); kit.add('matte', p, '#a85a3a');
    const b = new THREE.IcosahedronGeometry(0.24, 0); b.translate(x, groundH + 0.45, 0.9); kit.add('leaf', b, ['#4f7a34', '#5f8a3a', '#c94f6d'][Math.floor(x * 3) % 3]);
  }
}
function gxBank(kit, d) { // insegne generiche sopra gli archi vetrati (s 140)
  const { L, groundH, ctx, F } = d;
  ctx.sign(F, L * 0.22, groundH - 0.75, 0.06, 2.8, 0.42, 'BANCA', { bg: '#f4f4f0', fg: '#1d4f8a', font: 'bold 64px Arial' });
  kit.box('matte', '#2a8a5a', L * 0.22 - 1.55, L * 0.22 - 1.35, groundH - 0.93, groundH - 0.57, 0.05, 0.08);
}
function gxRawFrame(kit, d) { // palazzina in costruzione: telaio in cemento e tamponamenti in laterizio (s 220-245)
  const { L, groundH, floorH } = d, H = groundH + floorH;
  kit.box('brick', '#ffffff', 0, L, 0, H + 0.2, -0.05, 0.02);
  for (const y of [groundH, H + 0.2]) {
    kit.box('matte', '#bdb9b0', -0.2, L + 0.2, y - 0.25, y, 0, y < H ? 1.5 : 0.3);
    if (y < H) kit.box('matte', '#c6c2b9', -0.2, L * 0.55, y, y + 1.05, 1.3, 1.5); // parapetto del balcone
  }
  for (const x of [0, L * 0.5, L]) kit.box('matte', '#c2beb5', x - 0.2, x + 0.2, 0, H + 0.2, 0, 0.3);
  for (let i = 0; i < 3; i++) {
    const x = L * (0.15 + i * 0.3);
    kit.box('dark', '#2e2a26', x - 0.7, x + 0.7, 0, 2.3, 0.02, 0.04);
    kit.box('dark', '#2e2a26', x - 0.6, x + 0.6, groundH + 0.9, groundH + 2.2, 0.02, 0.04);
  }
  d.ctx.sign(d.F, L * 0.7, groundH + 0.6, 1.55, 0.9, 1.2, 'CANTIERE', { bg: '#f2f2ee', fg: '#1d4f8a', font: 'bold 34px Arial' });
}
function gxVeranda(kit, d) { // casetta pesca con la veranda (s 280)
  const { L } = d, a0 = L * 0.15, a1 = Math.min(L - 0.3, a0 + 5);
  for (const x of [a0, (a0 + a1) / 2, a1]) kit.box('matte', '#efe8dc', x - 0.1, x + 0.1, 0, 2.5, 2.2, 2.4);
  kit.box('matte', '#ece4d6', a0 - 0.2, a1 + 0.2, 2.5, 2.68, 0, 2.6);
  kit.box('matte', '#c9c2b4', a0 - 0.2, a1 + 0.2, 0, 0.12, 0, 2.6);
}
function gxPinkPortico(kit, d) { // casa bianca col portico su pilastri rosa (s 540)
  const { L } = d, a0 = 0.6, a1 = L - 0.6;
  const n = Math.max(2, Math.round((a1 - a0) / 3));
  for (let i = 0; i <= n; i++) { const x = a0 + (a1 - a0) * (i / n); kit.box('plaster', '#e2a8a2', x - 0.16, x + 0.16, 0, 2.6, 2.0, 2.32); }
  kit.box('matte', '#efebe3', a0 - 0.3, a1 + 0.3, 2.6, 2.85, 0, 2.5);
  kit.box('matte', '#c9c2b4', a0 - 0.3, a1 + 0.3, 0, 0.3, 0, 2.5);
}
function gxOfficeSign(kit, d) { // insegna verde generica (s 620, lato est)
  d.ctx.sign(d.F, d.L * 0.55, 1.7, 0.06, 1.3, 0.55, 'UFFICI', { bg: '#2f7a3e', fg: '#f4f4f0', font: 'bold 60px Arial' });
}

const GX_ROOF = { roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 };
const GX_SPECS = {
  // palazzina bianca a tre piani col balcone d'angolo fiorito e la scala esterna (s 78, foto gx 078)
  367673940: { h: 8.9, floors: 3, groundH: 2.9, floorH: 2.8, wall: '#efede6', trim: '#efede6', surround: 0.05, shutter: '#7a3e2a', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#7a5446', soffit: '#5a4638', eave: 0.9, pitch: 0.3, mainDir: [0.99, 0.16],
    faces: { main: [
      ['d', 6.4, { w: 1.0, h: 2.3, col: '#6a4a32' }], ['w', 2.6, 0, { w: 1.1, h: 1.3, roll: 0.4 }], ['pil', 4.6, { w: 0.4, y1: 2.9, depth: 0.5 }],
      ['bal', -0.3, 'L', 1, { depth: 1.5, col: '#3a3430', slab: '#e6e3dc', plants: 0.7 }], ['pf', 2.8, 1, { w: 1.2, h: 2.2, roll: 0.3 }], ['pf', 7.2, 1, { w: 1.2, h: 2.2, roll: 0.5 }],
      ['w', 2.8, 2, { w: 1.1, h: 1.3, roll: 0.5 }], ['w', 7.2, 2, { w: 1.1, h: 1.3, roll: 0.6 }],
    ] }, decorate: outerStair('#f0eee8') },
  // case beige-grigie con le persiane marroni e la gronda a travetti (s 103-114, foto gx 103, 109, 114)
  367674215: { h: 7.4, floors: 2, groundH: 3.2, wall: '#d2ccb4', trim: '#d2ccb4', surround: 0.05, shutter: '#5a3a2c', shutterType: 'wood', closed: 1, noBand: true, roof: 'hip', roofCol: '#7e5444', eave: 0.8, pitch: 0.32, rafters: 0.55, rafterCol: '#d8d2bc', mainDir: [0.99, 0.14],
    faces: { main: [
      ['w', 2.6, 0, { w: 1.0, h: 1.3, sh: 'closed' }], ['ac', 4.8, 2.2], ['w', 6.6, 0, { w: 0.8, h: 1.0, sh: 'closed', y: 1.2 }],
      ['w', 2.6, 1, { w: 1.0, h: 1.4, sh: 'closed' }], ['w', 6.4, 1, { w: 0.9, h: 1.3, sh: 'closed' }], ['w', 9.0, 1, { w: 0.9, h: 1.3, sh: 'closed' }],
    ] } },
  367674378: { h: 7.2, floors: 2, groundH: 3.1, wall: '#d6cfb6', trim: '#d6cfb6', surround: 0.05, shutter: '#5a3a2c', shutterType: 'wood', closed: 1, noBand: true, roof: 'hip', roofCol: '#7e5444', eave: 0.8, pitch: 0.32, rafters: 0.55, rafterCol: '#dcd6c0', mainDir: [0.99, 0.16],
    faces: { main: [['w', 1.3, 1, { w: 0.9, h: 1.3, sh: 'closed' }], ['w', 3.3, 1, { w: 0.9, h: 1.3, sh: 'closed' }], ['w', 5.4, 1, { w: 1.0, h: 1.5, sh: 'closed' }], ['ac', 1.6, 0.6], ['w', 4.4, 0, { w: 0.9, h: 1.2, sh: 'closed' }]] } },
  367671821: { h: 6.5, floors: 2, groundH: 3.0, wall: '#d6cfb6', trim: '#d6cfb6', surround: 0.05, shutter: '#5a3a2c', shutterType: 'wood', closed: 1, noBand: true, roof: 'hip', roofCol: '#7e5444', eave: 0.8, pitch: 0.32, rafters: 0.55, rafterCol: '#dcd6c0', mainDir: [0.99, 0.17],
    faces: { main: [['w', 1.8, 1, { w: 0.9, h: 1.3, sh: 'closed' }]] } },
  // lato ovest
  // casa colonica arancione sul filo strada (s 26-64, foto gx 041/050): OSM la spezza in una striscia davanti e nel corpo, qui riunite.
  // Facciata sulla via da sud a nord: finestra con inferriata e porta ad arco vetrata, due androni bui, loggia al primo piano;
  // gronda a travetti di legno; testata nord a capanna con balconcino e finestra nel timpano
  367675349: { h: 7.0, skip: true },
  367670027: {
    poly: [[-91.3, 59.3], [-86.1, 60.4], [-86.4, 61.9], [-73.9, 64.5], [-65.2, 26.7], [-72.9, 25.6], [-74.8, 32.9], [-77.3, 32.5], [-81.9, 54.1], [-89.7, 52.5]],
    h: 7.0, floors: 2, groundH: 3.1, wall: '#d9784c', trim: '#d9784c', surround: 0.06, shutter: '#2f4a38', shutterType: 'wood', noBand: true, downpipes: false,
    roof: 'gable', roofCol: '#8a5a48', eave: 0.75, pitch: 0.42, chimneys: 1, rafters: true, rafterCol: '#4a382a',
    faces: {
      rest: 'plain',
      main: [
        ['w', 2.4, 0, { w: 1.0, h: 1.3, sh: 'none', grate: true }], ['arch', 5.4, { w: 1.3, h: 2.7 }], ['d', 5.4, { w: 1.1, h: 2.05, col: '#2f6a4a', glass: true, trim: false }],
        ['w', 3.0, 1, { w: 0.8, h: 0.9, sh: 'none' }], ['w', 9.6, 1, { w: 0.85, h: 1.2, sh: 'open' }], ['w', 12.4, 1, { w: 0.6, h: 0.9, sh: 'none' }],
        ['o', 15.2, { w: 2.2, h: 2.4 }], ['pipe', 17.4], ['o', 20.0, { w: 0.95, h: 2.35 }], ['w', 22.6, 0, { w: 0.6, h: 0.8, sh: 'none', y: 1.2 }],
        ['w', 19.2, 1, { w: 0.9, h: 1.15, sh: 'closed' }], ['w', 24.4, 1, { w: 0.85, h: 1.15, sh: 'open' }], ['w', 28.6, 1, { w: 0.7, h: 1.0, sh: 'none' }],
        ['o', 33.4, { w: 3.0, h: 0.9, y: 4.2, depth: 1.2 }], ['pipe', 35.6], ['w', 37.0, 0, { w: 0.7, h: 1.0, sh: 'none', grate: true }],
      ],
      right: [ // testata nord, vista da nord: a sinistra la via
        ['o', 1.6, { w: 1.7, h: 2.3 }], ['w', 4.2, 0, { w: 0.8, h: 1.1, sh: 'none', grate: true }], ['w', 5.8, 0, { w: 0.8, h: 1.1, sh: 'none', grate: true }],
        ['w', 4.6, 1, { w: 0.9, h: 1.3, sh: 'none' }], ['pf', 3.0, 1, { w: 1.0, h: 2.2, sh: 'none' }], ['bal', 2.0, 4.0, 1, { depth: 0.7, col: '#2a2a28' }],
        ['w', 3.2, 2, { w: 0.8, h: 1.0, sh: 'none', y: 0.7 }], ['d', 8.0, { w: 0.9, h: 2.1, col: '#5a4030' }],
      ],
    },
  },
  // casa bianca col balcone lungo fiorito (s 85, foto gx 085): piano terra cieco con due porte tamponate, due porte-finestre
  // con tapparelle rosso-marroni chiuse sul balcone, due finestrelle al secondo piano
  367674875: { h: 9.2, floors: 3, groundH: 3.1, floorH: 2.8, wall: '#e8e6e0', trim: '#e8e6e0', surround: 0.05, shutter: '#7a3428', shutterType: 'roller', noBand: true, ...GX_ROOF, roofCol: '#7e5444', soffit: '#5a4a40', eave: 0.6, pitch: 0.28, mainDir: [0.99, 0.16],
    faces: { main: [
      ['w', 0.9, 0, { w: 0.8, h: 1.2, sh: 'none', grate: true }], ['blind', 3.4, { w: 1.2, h: 2.4 }], ['blind', 5.6, { w: 1.2, h: 2.4 }], ['ac', 8.0, 2.0],
      ['pf', 3.5, 1, { w: 0.95, h: 2.2, roll: 1 }], ['pf', 5.6, 1, { w: 0.95, h: 2.2, roll: 1 }], ['w', 0.9, 1, { w: 0.9, h: 1.2, grate: true, sh: 'none' }],
      ['bal', -0.2, 'L', 1, { depth: 1.2, col: '#3a3632', slab: '#cfccc4', plants: 0.9 }],
      ['w', 3.5, 2, { w: 0.9, h: 1.0, roll: 1, y: 0.8 }], ['w', 5.6, 2, { w: 0.9, h: 1.0, roll: 1, y: 0.8 }],
    ] } },
  // palazzina gialla della banca (s 124-156, foto gx 139/140): OSM separa il portico (striscia di 1,6 m) dal corpo, qui riuniti.
  // Portico ad archi con vetrine verde-azzurre e pilastri chiari; al primo piano porte-finestre con persiane marroni e balconcini in ferro
  367674612: { poly: [[-101.2, 155.0], [-90.6, 156.3], [-88.8, 123.5], [-99.2, 122.2], [-101.1, 136.6], [-99.2, 136.9]],
    h: 7.8, floors: 2, groundH: 3.8, arcadeMain: true, wall: '#ecd08a', trim: '#ecd08a', surround: 0.04, shutter: '#6a3e26', shutterType: 'wood', closed: 0, noBand: true, downpipes: false,
    roof: 'hip', roofCol: '#7a4a3a', soffit: '#4a3a30', eave: 1.0, pitch: 0.25, chimneys: 2, mainDir: [1, 0.05],
    faces: { main: [
      ['arcade', 0.2, 29.8, { n: 8, depth: 1.6, glass: '#3f6670', pil: '#ebe3cf', rise: 0.8 }], ['g', 31.3, { w: 2.4, h: 3.0, col: '#e8e8e4' }],
      ['pipe', 9.0], ['pipe', 12.3],
      ['pf', 2.2, 1, { w: 0.9, h: 2.1 }], ['pf', 4.6, 1, { w: 0.9, h: 2.1 }], ['bal', 1.2, 5.6, 1, { depth: 0.8, col: '#2a2a28', slab: '#e8dfc8' }],
      ['w', 7.0, 1, { w: 0.9, h: 1.3 }], ['pf', 10.6, 1, { w: 0.9, h: 2.1 }], ['bal', 9.7, 11.5, 1, { depth: 0.7, col: '#2a2a28', slab: '#e8dfc8' }],
      ['w', 15.2, 1, { w: 0.9, h: 1.3 }], ['w', 17.4, 1, { w: 0.9, h: 1.3 }], ['pf', 20.4, 1, { w: 0.9, h: 2.1 }], ['bal', 19.5, 21.3, 1, { depth: 0.7, col: '#2a2a28', slab: '#e8dfc8' }],
      ['pf', 24.8, 1, { w: 1.1, h: 2.1 }], ['bal', 23.0, 26.6, 1, { depth: 0.9, col: '#2a2a28', slab: '#e8dfc8' }], ['w', 28.8, 1, { w: 0.9, h: 1.3 }], ['w', 31.4, 1, { w: 0.9, h: 1.3 }],
    ] }, decorate: gxBank },
  367670595: { h: 7.8, skip: true },
  // residence giallo lungo (s 167-202, foto gx 184): ingresso centrale ad arco con loggia sopra, balconcini in ferro, cortile in autobloccanti
  367675656: { h: 7.2, floors: 2, groundH: 3.1, wall: '#e8cf86', trim: '#e8cf86', surround: 0.04, shutter: '#6a3a26', shutterType: 'wood', closed: 0.2, noBand: true, downpipes: false,
    roof: 'hip', roofCol: '#7a4a3a', soffit: '#4a3a30', eave: 0.6, pitch: 0.3, chimneys: 2, mainDir: [1, 0.09],
    faces: { main: [
      ['w', 1.2, 0, { w: 0.9, h: 1.3 }], ['w', 3.6, 0, { w: 0.9, h: 1.3 }], ['w', 6.0, 0, { w: 0.9, h: 1.3 }], ['w', 10.8, 0, { w: 0.9, h: 1.3 }], ['w', 13.2, 0, { w: 0.9, h: 1.3 }], ['w', 21.6, 0, { w: 0.9, h: 1.3 }], ['w', 24.0, 0, { w: 0.9, h: 1.3 }], ['w', 28.8, 0, { w: 0.9, h: 1.3 }], ['w', 31.2, 0, { w: 0.9, h: 1.3 }], ['w', 33.6, 0, { w: 0.9, h: 1.3 }], ['d', 8.4, { w: 1.0, h: 2.3, col: '#6a3a26' }], ['d', 26.4, { w: 1.0, h: 2.3, col: '#6a3a26' }],
      ['arch', 17.4, { w: 1.8, h: 3.0, trim: '#f0e2b0' }], ['d', 17.4, { w: 1.2, h: 2.2, col: '#5a3a24', glass: true, trim: false }],
      ['w', 1.2, 1, { w: 0.9, h: 1.3 }], ['w', 6.0, 1, { w: 0.9, h: 1.3 }], ['w', 10.8, 1, { w: 0.9, h: 1.3 }], ['w', 13.2, 1, { w: 0.9, h: 1.3 }], ['w', 21.6, 1, { w: 0.9, h: 1.3 }], ['w', 24.0, 1, { w: 0.9, h: 1.3 }], ['w', 28.8, 1, { w: 0.9, h: 1.3 }], ['w', 31.2, 1, { w: 0.9, h: 1.3 }], ['w', 33.6, 1, { w: 0.9, h: 1.3 }], ['pf', 3.0, 1, { w: 0.9, h: 2.1 }], ['bal', 2.25, 3.75, 1, { depth: 0.6, col: '#2a2a28', slab: '#e8dcb4' }], ['pf', 8.4, 1, { w: 0.9, h: 2.1 }], ['bal', 7.65, 9.15, 1, { depth: 0.6, col: '#2a2a28', slab: '#e8dcb4' }], ['pf', 26.4, 1, { w: 0.9, h: 2.1 }], ['bal', 25.65, 27.15, 1, { depth: 0.6, col: '#2a2a28', slab: '#e8dcb4' }], ['o', 17.4, { w: 1.7, h: 2.2, y: 3.25, depth: 1.2 }], ['bal', 16.4, 18.4, 1, { depth: 0.5, col: '#2a2a28', slab: '#e8dcb4' }],
      ['pipe', 15.6], ['pipe', 19.2],
    ] } },
  367673563: { h: 7.0, floors: 2, groundH: 3.1, blank: true, wall: '#b8b3a8', trim: '#c2beb5', roof: 'flat', decorate: gxRawFrame },
  367675752: { h: 6.2, floors: 2, wall: '#9fb4c8', trim: '#e6e8ea', shutter: '#ece8de', shutterType: 'roller', ...GX_ROOF },
  // casetta a un piano color sabbia (s 273, foto gx 273): veranda vetrata a sinistra, porta a vetri, tetto basso in tegole scure
  367670731: { h: 3.6, floors: 1, groundH: 3.6, wall: '#e9c98e', trim: '#f2ede2', surround: 0.06, frame: '#f4f4f0', shutter: '#7a5a40', shutterType: 'roller', noBand: true,
    roof: 'hip', roofCol: '#5e534c', eave: 0.6, pitch: 0.3, chimneys: 1, soffit: '#f0ece4', mainDir: [1, 0.09],
    faces: { main: [
      ['w', 1.3, 0, { w: 1.5, h: 1.4, sh: 'none', y: 0.8 }], ['w', 3.2, 0, { w: 1.5, h: 1.4, sh: 'none', y: 0.8 }], ['d', 5.6, { w: 1.0, h: 2.2, col: '#f4f4f0', glass: true }],
      ['w', 8.0, 0, { w: 1.0, h: 1.2, roll: 0.3, y: 0.9 }],
    ] } },
  367670130: { h: 9.7, floors: 3, wall: '#f2f0ea', trim: '#e2ddd2', shutter: '#7a5a3c', shutterType: 'roller', ...GX_ROOF },
  // casa vecchia bianca (s 285-294, foto gx 290/292): OSM la spezza in tre, qui riunita. Verso la via la testata a capanna quasi cieca
  // con la canna fumaria; sul fianco nord porte in legno bianche e finestre con le persiane chiare chiuse
  367675155: { poly: [[-113.6, 292.7], [-108.5, 293.1], [-106.2, 293.6], [-106.1, 293.1], [-93.5, 294.1], [-92.8, 285.1], [-103.6, 284.2], [-103.7, 285.1], [-103.2, 285.7], [-108.0, 284.9], [-112.9, 284.6]],
    h: 7.6, floors: 2, groundH: 3.4, wall: '#e9e9e4', trim: '#e9e9e4', surround: 0.05, shutter: '#d6d6d0', shutterType: 'wood', closed: 1, noBand: true, downpipes: false,
    roof: 'gable', roofCol: '#7e6a5c', eave: 0.4, pitch: 0.5, chimneys: 1, mainDir: [1, 0.08],
    faces: { rest: 'plain', main: [
      ['pil', 1.6, { w: 0.7, depth: 0.35, y1: 9.6 }], ['w', 4.6, 0, { w: 0.6, h: 0.9, sh: 'none', y: 1.2 }], ['w', 5.0, 1, { w: 0.7, h: 0.9, sh: 'closed' }], ['w', 4.5, 2, { w: 0.5, h: 0.6, sh: 'none', y: 0.9 }],
    ], right: [
      ['d', 2.4, { w: 1.0, h: 2.2, col: '#ecebe6' }], ['w', 5.0, 0, { w: 0.8, h: 1.2, sh: 'closed' }], ['d', 8.2, { w: 1.0, h: 2.2, col: '#ecebe6' }], ['w', 11.6, 0, { w: 0.8, h: 1.2, sh: 'closed' }], ['d', 15.0, { w: 1.0, h: 2.2, col: '#ecebe6' }], ['w', 18.0, 0, { w: 0.8, h: 1.2, sh: 'closed' }],
      ['w', 2.4, 1, { w: 0.8, h: 1.3, sh: 'closed' }], ['w', 5.6, 1, { w: 0.8, h: 1.3, sh: 'closed' }], ['w', 8.8, 1, { w: 0.8, h: 1.3, sh: 'closed' }], ['w', 12.0, 1, { w: 0.8, h: 1.3, sh: 'closed' }], ['w', 15.2, 1, { w: 0.8, h: 1.3, sh: 'closed' }], ['w', 18.4, 1, { w: 0.8, h: 1.3, sh: 'closed' }],
      ['pipe', 0.3], ['pipe', 19.8],
    ] } },
  367670887: { h: 7.6, skip: true },
  367675331: { h: 7.6, skip: true },
  // villa anni '70 (s 361, foto gx 361): seminterrato coi garage aperti, piano rialzato con la veranda lunga su pilastri e ringhiera
  // rosso-marrone, tetto a padiglione in coppi con tre comignoli
  367670204: { h: 6.6, floors: 2, groundH: 2.6, floorH: 3.0, wall: '#efe6d8', trim: '#efe6d8', surround: 0.04, shutter: '#6a3a2a', shutterType: 'roller', frame: '#5a2e22', noBand: true,
    roof: 'hip', roofCol: '#b0583e', eave: 1.2, pitch: 0.34, chimneys: 3, soffit: '#e6ddcc', mainDir: [0.98, 0.2],
    faces: { main: [
      ['o', 4.2, { w: 6.0, h: 2.4, depth: 3 }], ['pil', 1.0, { w: 0.4, y1: 2.6, col: '#d9d2c4' }], ['g', 13.0, { w: 2.6, h: 2.2, col: '#8a7a68' }],
      ['bal', -0.6, 'L', 1, { depth: 2.4, col: '#8a3a2a', slab: '#d9d2c4' }],
      ['pil', 0.0, { w: 0.35, y0: 2.6, y1: 5.9, depth: 2.4, col: '#8a3a2a' }], ['pil', 6.0, { w: 0.35, y0: 2.6, y1: 5.9, depth: 2.4, col: '#8a3a2a' }], ['pil', 12.0, { w: 0.35, y0: 2.6, y1: 5.9, depth: 2.4, col: '#8a3a2a' }],
      ['pf', 2.6, 1, { w: 2.2, h: 2.2, roll: 0.2 }], ['pf', 6.8, 1, { w: 1.8, h: 2.2, roll: 0.5 }], ['pf', 10.4, 1, { w: 1.4, h: 2.2, roll: 0.3 }], ['w', 14.6, 1, { w: 1.2, h: 1.3, roll: 0.4 }],
    ] } },
  // casa bianca semplice con la lesena centrale (s 507, foto gx 505/507): tapparelle color legno chiaro, balcone sul fianco sud
  367675408: { h: 6.4, floors: 2, groundH: 3.0, wall: '#ecebe6', trim: '#ecebe6', surround: 0.03, shutter: '#c99a6a', shutterType: 'roller', noBand: true, downpipes: false,
    roof: 'hip', roofCol: '#6e5a52', soffit: '#4a3e38', eave: 0.8, pitch: 0.28, chimneys: 2, mainDir: [0.98, 0.2],
    faces: { main: [
      ['pil', 5.3, { w: 0.55, depth: 0.1 }], ['pipe', 0.4], ['pipe', 10.2],
      ['w', 2.6, 0, { w: 0.9, h: 1.3, roll: 0.15 }], ['w', 7.6, 0, { w: 1.4, h: 1.4, roll: 1 }], ['vent', 5.3, 0.3],
      ['w', 2.6, 1, { w: 0.9, h: 1.3, roll: 1, col: '#e8e4da' }], ['w', 7.6, 1, { w: 1.4, h: 1.4, roll: 1 }],
    ], left: [['bal', 0.4, 'L', 1, { depth: 1.1, col: '#4a3a32', slab: '#dedad2' }], ['pf', 4.0, 1, { w: 0.9, h: 2.1, roll: 0.4 }], ['ac', 6.0, 2.0], ['w', 3.0, 0, { w: 0.9, h: 1.2, roll: 0.3 }]] } },
  // casa grigio-azzurra rialzata (s 529, foto gx 529): seminterrato bianco con le inferriate, piano alto col portoncino in legno a vetri
  // sul balcone, scala esterna in ferro, timpano verso la via con la gronda a travetti
  367674439: { h: 6.2, floors: 2, groundH: 2.6, floorH: 3.0, wall: '#a9b7c2', trim: '#eef0f0', surround: 0.08, frame: '#f4f4f2', shutter: null, noBand: false,
    roof: 'gable', roofCol: '#6a5a52', eave: 1.1, pitch: 0.36, rafters: 0.5, rafterCol: '#e8e6e0', chimneys: 1, mainDir: [0.98, 0.22],
    faces: { main: [
      ['paint', { col: '#e9e9e4', y1: 2.6 }], ['paint', { col: '#b9b4aa', y1: 0.5 }],
      ['w', 2.4, 0, { w: 0.9, h: 0.9, sh: 'none', grate: true, y: 1.1 }], ['d', 5.6, { w: 1.2, h: 2.2, col: '#ecebe6' }], ['w', 9.4, 0, { w: 1.2, h: 0.9, sh: 'none', grate: true, y: 1.1 }],
      ['bal', 1.6, 7.6, 1, { depth: 1.0, col: '#ecebe6', slab: '#d6d4ce' }], ['d', 5.4, { f: 1, w: 1.1, h: 2.3, col: '#a8582e', glass: true }], ['w', 2.6, 1, { w: 0.9, h: 1.3, sh: 'none' }],
      ['w', 9.6, 1, { w: 1.4, h: 1.3, sh: 'none' }], ['w', 6.0, 2, { w: 1.6, h: 0.35, sh: 'none', y: 0.3 }],
    ] }, decorate: outerStair('#ecebe6') },
  367673519: { h: 5.2, floors: 1, wall: '#f2f0ec', trim: '#e6e2d8', shutter: '#8a6a4a', shutterType: 'roller', ...GX_ROOF, roofCol: '#7a4a3a', eave: 0.9, chimneys: 2, decorate: gxPinkPortico },
  // casa bassa col tetto a padiglione in coppi e il volume grigio a due piani sopra, con la falda unica scura (s 584-590, foto gx 584/590)
  367673272: { h: 6.2, floors: 2, groundH: 3.0, wall: '#8f8b87', trim: '#8f8b87', surround: 0.03, shutter: '#6a6460', shutterType: 'roller', noBand: true, downpipes: false,
    roof: 'hip', roofCol: '#4a4644', soffit: '#3a3634', eave: 0.9, pitch: 0.12, chimneys: 0, mainDir: [0.98, 0.19] },
  367673877: { h: 3.2, floors: 1, groundH: 3.2, wall: '#d8d2c8', trim: '#d8d2c8', surround: 0.03, shutter: '#6a5a50', shutterType: 'roller', noBand: true,
    roof: 'hip', roofCol: '#9a5a44', eave: 0.9, pitch: 0.3, chimneys: 1, mainDir: [0.98, 0.21] },
  367675163: { h: 9.7, floors: 2, groundH: 3.4, wall: '#f2f0ea', trim: '#e2ddd2', shutter: '#8a6a4a', shutterType: 'roller', longBalcony: [1], balconyDepth: 1.4, railCol: '#6a4a30', ...GX_ROOF },
  // lato est
  // case moderne grigio chiaro (s 374-375, foto gx 374/375): timpano verso la via, loggia centrale rientrata grigio scuro con balcone pieno
  1421123503: { h: 6.4, floors: 2, groundH: 3.0, wall: '#c8c7c1', trim: '#c8c7c1', surround: 0.02, frame: '#4a4c50', shutter: null, noBand: true, downpipes: false,
    roof: 'gable', ridgeCross: true, roofCol: '#7c7f84', gableColor: '#c8c7c1', eave: 0.35, pitch: 0.62, chimneys: 0, mainDir: [-0.98, -0.21],
    faces: { main: [
      ['paint', { col: '#9a9a96', x0: 5.2, x1: 9.7, y0: 0, y1: 7.6000000000000005 }], ['bal', 5.2, 9.7, 1, { depth: 0.9, rail: 'solid', col: '#9a9a96', slab: '#9a9a96' }],
      ['w', 6.5, 1, { w: 0.8, h: 1.5, sh: 'none' }], ['w', 8.4, 1, { w: 0.8, h: 1.5, sh: 'none' }],
      ['d', 8.3, { w: 1.1, h: 2.3, col: '#8a8a86', trim: false }], ['w', 6.2, 0, { w: 0.8, h: 0.8, sh: 'none', y: 1.0 }], ['w', 11.3, 0, { w: 2.0, h: 0.45, sh: 'none', y: 1.7 }],
      ['paint', { col: '#3a3a38', x0: 0.6, x1: 0.85, y0: 0.3, y1: 5.6000000000000005 }], ['paint', { col: '#3a3a38', x0: 14.1, x1: 14.3, y0: 0.3, y1: 5.6000000000000005 }],
    ] } },
  1421123504: { h: 6.8, floors: 2, groundH: 3.0, wall: '#c8c7c1', trim: '#c8c7c1', surround: 0.02, frame: '#4a4c50', shutter: null, noBand: true, downpipes: false,
    roof: 'gable', ridgeCross: true, roofCol: '#7c7f84', gableColor: '#c8c7c1', eave: 0.35, pitch: 0.62, chimneys: 0, mainDir: [-0.98, -0.21],
    faces: { main: [
      ['paint', { col: '#9a9a96', x0: 5.3, x1: 9.7, y0: 0, y1: 8.0 }], ['bal', 5.3, 9.7, 1, { depth: 0.9, rail: 'solid', col: '#9a9a96', slab: '#9a9a96' }],
      ['w', 6.5, 1, { w: 0.8, h: 1.5, sh: 'none' }], ['w', 8.5, 1, { w: 0.8, h: 1.5, sh: 'none' }],
      ['d', 8.4, { w: 1.1, h: 2.3, col: '#8a8a86', trim: false }], ['w', 6.3, 0, { w: 0.8, h: 0.8, sh: 'none', y: 1.0 }], ['w', 11.4, 0, { w: 2.0, h: 0.45, sh: 'none', y: 1.7 }],
      ['paint', { col: '#3a3a38', x0: 0.6, x1: 0.85, y0: 0.3, y1: 6.0 }], ['paint', { col: '#3a3a38', x0: 14.2, x1: 14.4, y0: 0.3, y1: 6.0 }],
    ] } },
  // palazzina rosata degli uffici (s 636, foto gx 636/645): finestre quadrate senza persiane, tende grigie al piano terra, insegna verde
  367673729: { h: 9.2, floors: 3, groundH: 3.0, wall: '#e9d4c2', trim: '#e9d4c2', surround: 0.05, frame: '#e8e8e4', shutter: null, noBand: true, roof: 'gable', roofCol: '#7a5444', eave: 0.8, pitch: 0.42, chimneys: 2, rafters: 0.6, rafterCol: '#5a4034',
    winW: 0.8, winH: 1.0, spacing: 2.6, decorate: (kit, d) => { gxOfficeSign(kit, d); kit.base = d.F.M; const g = new THREE.BoxGeometry(2.6, 0.04, 1.0); g.rotateX(0.35); g.translate(d.L * 0.3, 2.45, 0.5); kit.add('matte', g, '#d8d8d2'); } },
  // villa bianca coi garage sotto la veranda e il balcone lungo pieno (s 397-403, foto gx 397/403)
  367670525: { h: 6.6, floors: 2, groundH: 3.0, wall: '#f1efe8', trim: '#f1efe8', surround: 0.04, shutter: '#8a6a4a', shutterType: 'roller', noBand: true,
    roof: 'hip', roofCol: '#9a5040', eave: 0.9, pitch: 0.3, soffit: '#ece8de', mainDir: [0.98, 0.19], longBalcony: [1], balconyDepth: 1.6, railCol: '#ece9e2' },
  // casetta bassa color nocciola col posto auto coperto (s 414, foto gx 414)
  367671786: { h: 3.4, floors: 1, groundH: 3.4, wall: '#c9b394', trim: '#c9b394', surround: 0.04, shutter: '#6a4a36', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#6a4e44', eave: 0.7, pitch: 0.3, mainDir: [0.98, 0.21] },
  // casa bassa dietro il muro con le fotinie (s 418): si vedono il tetto e la canna fumaria alta
  367670376: { h: 3.4, floors: 1, groundH: 3.4, wall: '#d9c7a8', trim: '#d9c7a8', surround: 0.04, shutter: '#6a4a36', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#7a4a3a', eave: 0.8, pitch: 0.3, chimneys: 2, mainDir: [-0.98, -0.22] },
  // villetta beige col prato e l'ulivo (s 426, foto gx 426)
  367676079: { h: 3.6, floors: 1, groundH: 3.6, wall: '#d8c8a8', trim: '#d8c8a8', surround: 0.04, shutter: '#7a5a40', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#8a5a4a', eave: 0.8, pitch: 0.3, mainDir: [0.99, 0.11] },
  // casa a due piani col balcone lungo sopra il giardino rialzato (s 468, foto gx 468)
  367675700: { h: 6.6, floors: 2, groundH: 3.0, wall: '#eceae4', trim: '#eceae4', surround: 0.04, shutter: '#6a4a36', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#7a4a3a', eave: 0.9, pitch: 0.3, longBalcony: [1], balconyDepth: 1.3, railCol: '#e6e4de', mainDir: [-0.98, -0.2] },
  // casa bassa bianca con la gronda larga in legno scuro (s 469, foto gx 469)
  367673268: { h: 3.6, floors: 1, groundH: 3.6, wall: '#f0efea', trim: '#f0efea', surround: 0.04, shutter: '#3a3430', shutterType: 'roller', noBand: true, roof: 'hip', roofCol: '#5a4a42', eave: 1.3, pitch: 0.16, soffit: '#3a3030', chimneys: 2, mainDir: [0.98, 0.19] },
  // casa bianca a due piani dietro il cortile in autobloccanti: porta e finestre verdi, padiglione in coppi
  367675050: { h: 6.6, floors: 2, groundH: 3.1, wall: '#efede6', trim: '#e4e0d6', surround: 0.04, shutter: '#2f5a44', shutterType: 'wood', door: '#2f5a44', noBand: true, roof: 'hip', roofCol: '#9a5a44', eave: 0.6, pitch: 0.3, chimneys: 1 },
  // tettoia dei posti auto davanti alla villa bianca: pilastri bianchi e falda in coppi
  367674943: { h: 2.8, floors: 1, groundH: 2.8, blank: true, wall: '#f1efe8', trim: '#f1efe8', noBand: true, downpipes: false, roof: 'hip', roofCol: '#9a5040', eave: 0.5, pitch: 0.3, chimneys: 0, mainDir: [0.98, 0.19] },
};

// ================================================================ via Roma ovest e via Angelo Velo (dal municipio al ponte sul Brenta), riferimento Street View
function vrBrickUpper(kit, d) { // villa in mattoni a vista sopra il piano terra bianco (s 40)
  const { L, groundH, floorH } = d;
  kit.box('brick', '#ffffff', 0, L, groundH, groundH + floorH + 0.4, -0.02, 0.06);
  kit.box('matte', '#efece4', -0.05, L + 0.05, groundH - 0.12, groundH + 0.05, 0, 0.16);
}
function vrKebab(kit, d) { // palazzo ocra scrostato col negozio di kebab e la tenda rossa (s 80)
  const { L, groundH, ctx, F } = d, a0 = 0.8, a1 = Math.min(L * 0.45, 5.5);
  const g = new THREE.BoxGeometry(a1 - a0 + 0.4, 0.05, 1.5); g.rotateX(0.33); g.translate((a0 + a1) / 2, groundH - 0.75, 0.72); kit.add('matte', g, '#b8262a');
  ctx.sign(F, (a0 + a1) / 2, groundH - 0.22, 0.08, Math.min(2.6, a1 - a0), 0.36, 'KEBAB', { bg: '#f2d23a', fg: '#b8262a', font: 'bold 70px Arial' });
  for (const x of [a0 + 0.6, a1 - 0.6]) { kit.box('matte', '#3a3a3a', x - 0.5, x + 0.5, 0.72, 0.76, 0.9, 1.5); kit.box('dark', '#2a2a2a', x - 0.04, x + 0.04, 0, 0.72, 1.15, 1.25); }
}
function vrBakery(kit, d) { // panificio: tenda bianca sopra la vetrina e scritta
  const { L, groundH, ctx, F } = d, a0 = L * 0.25, a1 = L * 0.75;
  const g = new THREE.BoxGeometry(a1 - a0, 0.05, 1.1); g.rotateX(0.35); g.translate((a0 + a1) / 2, groundH - 0.6, 0.52); kit.add('matte', g, '#f2f0ea');
  ctx.sign(F, (a0 + a1) / 2, groundH - 0.95, 0.1, Math.min(2.4, a1 - a0), 0.26, 'PANIFICIO', { bg: '#f2f0ea', fg: '#5a3a22', font: 'italic bold 56px Georgia' });
}
function vrBar(kit, d) { // bar: avancorpo con la facciata in legno scuro e l'insegna
  const { L, ctx, F } = d, a0 = L * 0.35, a1 = L - 0.2, D = 4.5;
  kit.box('matte', '#f2efe8', a0, a1, 0, 3.4, 0, D); kit.box('matte', '#e6e2da', a0 - 0.2, a1 + 0.2, 3.4, 3.7, -0.2, D + 0.3);
  kit.box('matte', '#6a4428', a0 + 0.3, a1 - 0.3, 0.2, 2.7, D, D + 0.12);
  for (let x = a0 + 1.2; x < a1 - 0.8; x += 2.2) { archBay(kit, 'matte', '#5a3a22', x - 0.6, x + 0.6, 1.9, 2.5, D + 0.12, D + 0.18); kit.box('glass', '#3a4650', x - 0.55, x + 0.55, 0.5, 1.9, D + 0.12, D + 0.16); }
  ctx.sign(F, (a0 + a1) / 2, 3.05, D + 0.14, 1.6, 0.42, 'BAR', { bg: '#2a1e16', fg: '#f2d27a', font: 'bold 70px Georgia' });
}
function vrFins(kit, d) { // azienda moderna: facciata bianca a lame verticali, insegna generica
  const { L, ctx, F } = d, H = 8.0;
  for (let x = 0.6; x < L - 0.3; x += 1.5) kit.box('matte', '#f6f6f2', x - 0.2, x + 0.2, 0.5, H - 0.4, 0, 0.6);
  kit.box('matte', '#d9d9d4', -0.1, L + 0.1, H - 0.4, H, -0.05, 0.65);
  ctx.sign(F, L * 0.7, H + 0.7, 0.3, 4.2, 0.9, 'BICICLETTE', { bg: '#f4f4f0', fg: '#c8202a', font: 'bold italic 64px Arial' });
}
function vrOffice(kit, d) { // uffici azzurri con lesene bianche e ingresso vetrato a tutta altezza (s 300-320)
  const { L, groundH, floorH } = d, H = groundH + floorH;
  for (let x = 0; x <= L + 0.01; x += L / Math.max(2, Math.round(L / 4))) kit.box('matte', '#f2f2ee', x - 0.2, x + 0.2, 0, H + 0.2, 0, 0.25);
  const c = L * 0.45;
  kit.box('dark', '#2a2f34', c - 1.6, c + 1.6, 0, H - 0.3, 0.02, 0.06);
  for (let x = c - 1.6; x <= c + 1.61; x += 0.8) kit.box('dark', '#1a1d20', x - 0.03, x + 0.03, 0, H - 0.3, 0.06, 0.1);
  kit.box('matte', '#f2f2ee', -0.3, L + 0.3, H + 0.2, H + 0.45, -0.3, 0.6);
}
function vrBand(col, h0, h1) { // fascia colorata del piano terra (casa gialla e magenta, s 960)
  return (kit, d) => kit.box('plaster', col, -0.04, d.L + 0.04, h0, h1, 0, 0.05);
}
function vrBlueTrim(kit, d) { // palazzina bianca con le fasce blu (s 780-800)
  const { L, groundH, floorH } = d;
  for (const y of [groundH, groundH + floorH]) kit.box('matte', '#2a5aa8', -0.05, L + 0.05, y - 0.1, y + 0.05, 0, 0.12);
  kit.box('matte', '#2a5aa8', -0.05, L + 0.05, d.groundH + floorH * 2 - 0.15, d.groundH + floorH * 2 + 0.05, 0, 0.12);
}

// capannone industriale coi murales a grandi cerchi pastello e la gronda in lamiera blu
const MURAL = ['#e9a39c', '#f0d878', '#bcd88e', '#f6f4ee', '#9ec4e4', '#f2b8a4'];
function muralShed({ roof = 'blue', wall = '#cfe0ec', h } = {}) {
  return (kit, bd) => {
    const poly = bd.poly.map(W), H = h ?? Math.max(7, Math.min(10, bd.h || 8));
    const r = mulberry(bd.id);
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    kit.add('plaster', g, wall);
    for (const e of edgesOf(poly)) {
      if (e.len < 3) continue;
      const F = facadeFrame(e.A, e.B, e.N), L = F.len;
      kit.base = F.M;
      // cerchi dipinti (dischi sottilissimi, ritagliati dentro il muro)
      const n = Math.ceil(L / 7);
      for (let i = 0; i < n; i++) {
        const rad = Math.min(1.2 + r() * 3.2, L / 2 - 0.1, H / 2 - 0.2);
        if (rad < 0.6) continue;
        const cx = rad + r() * (L - 2 * rad), cy = Math.min(H - 1.2 - rad, rad * (0.2 + r() * 1.2));
        kit.disk('matte', MURAL[Math.floor(r() * MURAL.length)], cx, cy, rad, 0.005 + i * 0.002, 0.012 + i * 0.002, 28);
      }
      // nastro di finestre industriali
      if (L > 10 && r() < 0.6) for (let x = 2; x < L - 3; x += 4.2) kit.box('glass', '#5a6a74', x, x + 3.2, H - 3.0, H - 1.6, 0.02, 0.06);
      for (let x = 8; x < L - 1; x += 10) kit.box('metal', '#2a5aa8', x - 0.06, x + 0.06, 0, H - 0.6, 0.03, 0.15); // pluviali
      if (roof === 'blue') kit.box('metal', '#2f62a8', -0.15, L + 0.15, H - 0.75, H + 0.15, -0.1, 0.35);
    }
    kit.base = new THREE.Matrix4();
    if (roof === 'tile') { const ob = obb(poly); hipRoof(kit, 'roof', '#8a5a48', ob, H, { eave: 0.6, pitch: 0.22, gable: true }); kit.base = new THREE.Matrix4(); }
    bd.h = H + 1; if (bd.collider) bd.collider.height = bd.h;
  };
}

// ================================================================ stazione ferroviaria di Fontaniva (foto di riferimento)
// Fabbricato viaggiatori ottocentesco a due piani: intonaco crema, cornici bianche, finestre del piano alto ad arco
// con le persiane brune, porte ad arco sul lato ovest, cornice marcapiano a dentelli, tetto a padiglione con la gronda scura.
// Intorno: due binari con traversine e linea aerea, due marciapiedi rialzati (calpestabili: vedi addRaised), le scale
// del sottopassaggio pedonale, pensiline rosse a botte, cippo commemorativo, panchine, lampioni, cartelli col nome,
// recinzioni (muretto bianco, ringhiere nere, rete verso i campi).
const ST_T1 = [[-483.6, -185.2], [-503.4, -194.8], [-527.5, -207.6], [-681.6, -294.0]]; // binario 1 (lato fabbricato), da est a ovest
const ST_T2 = [[-481.4, -188.9], [-501.6, -198.8], [-525.2, -211.5], [-679.8, -297.4]]; // binario 2
const ST_SHELTER2 = 1240212428; // la piccola costruzione sul secondo marciapiede: la pensilina
function fontanivaStation(kit, bd, ctx) {
  const world = ctx.world, col = world.collision, scene = ctx.scene;
  const G = 0.55;                                    // quota dei marciapiedi e del pavimento del fabbricato
  const H = 8.75 + G, WALL = '#efe3bf', TRIM = '#f6f3ea', PLINTH = '#e4e0d6', RED = '#8a2a30';
  const T1 = new Chain(ST_T1), T2 = new Chain(ST_T2);
  const frameAt = (C, s, off = 0, rot = 0) => {
    const q = C.at(s);
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x + q.rx * off, 0, -(q.y + q.ry * off));
    return rot ? M.multiply(new THREE.Matrix4().makeRotationY(rot)) : M;
  };
  const ptAt = (C, s, off = 0) => { const q = C.at(s); return [q.x + q.rx * off, q.y + q.ry * off]; };
  const colBox = (C, s, off, hl, hw, h) => { const q = C.at(s), [x, y] = ptAt(C, s, off); col.addPolygon(boxPolyRot(x, -y, hl, hw, Math.atan2(q.ty, q.tx)), h); };
  const so = (C, x, y) => { const p = C.project(x, y); return { s: p.s, off: p.dist * p.side }; };
  const signAt = (M, x, y, z, w, h, text, o) => ctx.sign({ M }, x, y, z, w, h, text, o);

  // --- dove sta il fabbricato rispetto al binario 1
  const cs = bd.poly.map(([x, y]) => so(T1, x, y));
  const sE = Math.min(...cs.map((c) => c.s)), sW = Math.max(...cs.map((c) => c.s));
  const offF = Math.min(...cs.map((c) => c.off)), offN = Math.max(...cs.map((c) => c.off));

  // ================================================================ fabbricato
  const poly = bd.poly.map(W);
  extrudePoly(kit, poly, H, 'plaster', WALL);
  const edges = edgesOf(poly).filter((e) => e.len > 3);
  const q0 = T1.at((sE + sW) / 2), west = [q0.tx, -q0.ty], south = [-q0.rx, q0.ry];
  const pick = (v) => edges.reduce((b, e) => (e.N[0] * v[0] + e.N[1] * v[1] > b.N[0] * v[0] + b.N[1] * v[1] ? e : b));
  const eS = pick(south), eW = pick(west), eN = pick([-south[0], -south[1]]), eE = pick([-west[0], -west[1]]);

  const upperWin = (x, open = false) => { // finestra del piano alto: arco a tutto sesto, cornice e sopracciglio
    const w = 1.12, y0 = G + 5.15, y1 = G + 6.95, r = w / 2;
    if (open) { kit.box('glass', '#1b2127', x - r, x + r, y0, y1, 0.005, 0.02); kit.halfDisk('glass', '#1b2127', x, y1, r, 0.005, 0.02); kit.box('matte', '#a8322a', x - 0.03, x + 0.03, y0, y1 + r, 0.02, 0.05); kit.box('matte', '#a8322a', x - r, x + r, y1 - 0.4, y1 - 0.35, 0.02, 0.05); }
    else { kit.box('slats', '#5e3a2e', x - r, x + r, y0, y1, 0.005, 0.025); kit.halfDisk('dark', '#3a2620', x, y1, r, 0.005, 0.025); }
    kit.box('matte', TRIM, x - r - 0.14, x - r, y0 - 0.04, y1, 0, 0.08);
    kit.box('matte', TRIM, x + r, x + r + 0.14, y0 - 0.04, y1, 0, 0.08);
    kit.arc('matte', TRIM, x, y1, r + 0.07, 0.07, 0.05, Math.PI, 6, 18);
    kit.arc('matte', TRIM, x, y1 - 0.05, r + 0.32, 0.06, 0.1, Math.PI, 5, 18);                 // sopracciglio
    for (const sx of [-1, 1]) kit.box('matte', TRIM, x + sx * (r + 0.32) - 0.1, x + sx * (r + 0.32) + 0.1, y1 - 0.16, y1 - 0.02, 0, 0.16);
    kit.box('matte', TRIM, x - 0.07, x + 0.07, y1 + r + 0.02, y1 + r + 0.36, 0, 0.13);         // chiave
    kit.box('matte', TRIM, x - r - 0.22, x + r + 0.22, y0 - 0.14, y0, 0, 0.15);                // davanzale
  };
  const groundArch = (x, kind) => { // apertura ad arco del piano terra: 'door' (portone a vetri con grata), 'win', 'blind'
    const w = kind === 'door' ? 1.3 : 1.4, r = w / 2, ys = G + (kind === 'door' ? 2.55 : 2.75), yb = kind === 'door' ? G : G + 0.9;
    if (kind === 'blind') { kit.box('plaster', '#e2d4aa', x - r, x + r, yb, ys, 0.002, 0.012); kit.halfDisk('plaster', '#e2d4aa', x, ys, r, 0.002, 0.012); kit.box('glass', '#1f262c', x - 0.45, x + 0.45, yb + 0.25, ys - 0.1, 0.012, 0.022); }
    else {
      kit.box(kind === 'door' ? 'dark' : 'glass', kind === 'door' ? '#2f3437' : '#1f262c', x - r, x + r, yb, ys, 0.005, 0.03);
      kit.halfDisk('glass', '#1f262c', x, ys, r, 0.005, 0.03);
      for (let k = x - r + 0.11; k < x + r; k += 0.13) kit.box('dark', '#18191b', k - 0.012, k + 0.012, kind === 'door' ? ys - 0.9 : yb, ys + Math.sqrt(Math.max(0, r * r - (k - x) ** 2)), 0.03, 0.045);
      if (kind === 'door') { kit.box('dark', '#18191b', x - r, x + r, ys - 0.95, ys - 0.88, 0.03, 0.05); kit.box('dark', '#18191b', x - 0.02, x + 0.02, yb, ys - 0.9, 0.03, 0.05); }
    }
    kit.box('matte', TRIM, x - r - 0.16, x - r, yb - (kind === 'door' ? 0 : 0.06), ys, 0, 0.09);
    kit.box('matte', TRIM, x + r, x + r + 0.16, yb - (kind === 'door' ? 0 : 0.06), ys, 0, 0.09);
    kit.arc('matte', TRIM, x, ys, r + 0.08, 0.09, 0.05, Math.PI, 6, 18);
    for (const sx of [-1, 1]) kit.box('matte', TRIM, x + sx * (r + 0.08) - 0.13, x + sx * (r + 0.08) + 0.13, ys - 0.12, ys + 0.02, 0, 0.12); // imposte
    kit.box('matte', TRIM, x - 0.08, x + 0.08, ys + r + 0.02, ys + r + 0.32, 0, 0.12);         // chiave
    if (kind !== 'door') kit.box('matte', TRIM, x - r - 0.2, x + r + 0.2, yb - 0.12, yb, 0, 0.14);
  };
  const bracketLamp = (x, y) => { // lampada a braccio ricurvo sopra le porte
    kit.box('metal', '#d8d8d4', x - 0.04, x + 0.04, y - 0.05, y + 0.05, 0, 0.55);
    kit.box('metal', '#d8d8d4', x - 0.18, x + 0.18, y - 0.12, y - 0.04, 0.45, 0.75);
    kit.box('glass', '#f2efe2', x - 0.15, x + 0.15, y - 0.15, y - 0.12, 0.47, 0.73);
  };
  const pipe = (x) => { kit.box('metal', '#6a3a2c', x - 0.05, x + 0.05, 0, H - 0.2, 0.06, 0.16); kit.box('metal', '#6a3a2c', x - 0.05, x + 0.05, H - 0.3, H - 0.2, 0.06, 0.55); };

  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N), L = F.len;
    kit.base = F.M;
    kit.box('matte', PLINTH, -0.05, L + 0.05, 0, G + 0.45, -0.01, 0.05);                      // zoccolo
    kit.box('matte', TRIM, -0.12, L + 0.12, G + 4.2, G + 4.55, 0, 0.14);                     // cornice marcapiano
    kit.box('matte', TRIM, -0.08, L + 0.08, G + 4.55, G + 4.64, 0, 0.08);
    for (let x = 0.16; x < L - 0.1; x += 0.32) kit.box('matte', TRIM, x - 0.06, x + 0.06, G + 4.05, G + 4.2, 0, 0.09); // dentelli
    kit.box('matte', TRIM, -0.05, L + 0.05, G + 4.98, G + 5.03, 0, 0.06);                    // fascia dei davanzali
    kit.box('matte', TRIM, -0.15, L + 0.15, H - 0.5, H - 0.3, 0, 0.12);                      // cornicione
    kit.box('matte', TRIM, -0.3, L + 0.3, H - 0.3, H, -0.05, 0.3);
    for (let x = 0.3; x < L - 0.2; x += 0.6) kit.box('matte', TRIM, x - 0.07, x + 0.07, H - 0.43, H - 0.3, 0.12, 0.26); // mensoline
    kit.box('dark', '#4a2e24', -0.85, L + 0.85, H - 0.24, H - 0.16, 0.3, 0.9);                // sottogronda in legno
    // finestre del piano alto: tre per lato, come in foto
    const xs = e === eS ? [L * 0.245, L * 0.53, L * 0.805] : [L * 0.2, L * 0.5, L * 0.8];
    xs.forEach((x, i) => upperWin(x, e === eS && i === 2));
    if (e === eW) { // lato ovest: due portoni ad arco, finestrella con grata, bacheca, cassetta, lampade
      const L1 = L * 0.2, L2 = L * 0.8;
      groundArch(L1, 'door'); groundArch(L2, 'door');
      kit.box('glass', '#1f262c', L * 0.5 - 0.45, L * 0.5 + 0.45, G + 1.05, G + 2.35, 0.005, 0.03);
      for (let k = L * 0.5 - 0.38; k < L * 0.5 + 0.45; k += 0.13) kit.box('dark', '#18191b', k - 0.012, k + 0.012, G + 1.05, G + 2.35, 0.03, 0.05);
      kit.box('matte', TRIM, L * 0.5 - 0.6, L * 0.5 + 0.6, G + 2.35, G + 2.5, 0, 0.09); kit.box('matte', TRIM, L * 0.5 - 0.6, L * 0.5 + 0.6, G + 0.95, G + 1.05, 0, 0.12);
      kit.box('matte', '#f4f4f2', L * 0.63 - 0.45, L * 0.63 + 0.45, G + 1.1, G + 2.3, 0, 0.12);  // bacheca con l'orario
      ctx.sign(F, L * 0.63, G + 1.7, 0.125, 0.75, 1.05, 'ORARIO', { bg: '#f2d23a', fg: '#1a1a1a', font: 'bold 64px Arial', h: 700 });
      kit.box('dark', '#2a2a2a', L2 + 1.05, L2 + 1.65, G + 1.35, G + 1.85, 0, 0.22);             // cassetta
      ctx.sign(F, L1 + 0.95, G + 3.55, 0.05, 1.35, 0.46, 'Fontaniva', { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 72px Arial', border: '#dfe8f6' });
      ctx.sign(F, L - 0.75, G + 2.55, 0.05, 0.42, 0.42, '→', { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 80px Arial', border: '#dfe8f6' });
      bracketLamp(L1, G + 3.75); bracketLamp(L2, G + 3.75);
      kit.box('dark', '#3a3d40', L * 0.5 - 0.25, L * 0.5 + 0.25, G + 3.0, G + 3.35, 0, 0.3);       // faro
      pipe(0.35); pipe(L - 0.35);
    } else if (e === eS) { // lato binari: archi ciechi al piano terra, grande nome, condizionatore
      xs.forEach((x) => groundArch(x, 'blind'));
      ctx.sign(F, 1.95, G + 3.6, 0.05, 2.9, 0.62, 'Fontaniva', { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 78px Arial', border: '#dfe8f6' });
      kit.box('matte', '#ecece8', L * 0.53 + 1.05, L * 0.53 + 1.85, G + 2.9, G + 3.5, 0, 0.28);     // condizionatore
      bracketLamp(L * 0.53 - 1.3, G + 3.85); bracketLamp(L - 1.0, G + 3.85);
    } else if (e === eN) { // verso il piazzale: portone in legno con tre gradini, finestre ad arco
      groundArch(L * 0.5, 'door');
      kit.box('dark', '#5a3a24', L * 0.5 - 0.65, L * 0.5 + 0.65, G, G + 2.55, 0.03, 0.05);
      for (let k = 0; k < 3; k++) kit.box('matte', '#cfcac0', L * 0.5 - 1.1, L * 0.5 + 1.1, k * G / 3, (k + 1) * G / 3, 0, 1.0 - k * 0.3);
      groundArch(L * 0.2, 'win'); groundArch(L * 0.8, 'win');
      ctx.sign(F, L * 0.5, G + 3.65, 0.05, 2.0, 0.46, 'Fontaniva', { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 72px Arial', border: '#dfe8f6' });
      pipe(0.35); pipe(L - 0.35);
    } else { // lato est: finestre ad arco
      groundArch(L * 0.3, 'win'); groundArch(L * 0.7, 'win');
    }
  }
  kit.base = new THREE.Matrix4();
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#93533f', ob, H + 0.12, { eave: 0.85, pitch: 0.36 });
  kit.base = ob.M; // comignolo
  kit.box('plaster', '#ece2c4', ob.L * 0.18 - 0.3, ob.L * 0.18 + 0.3, H, H + 2.9, -0.3, 0.3);
  kit.box('matte', '#d8d2c2', ob.L * 0.18 - 0.38, ob.L * 0.18 + 0.38, H + 2.9, H + 3.05, -0.38, 0.38);
  kit.box('matte', '#d8d2c2', ob.L * 0.18 - 0.2, ob.L * 0.18 + 0.2, H + 3.05, H + 3.35, -0.2, 0.2);
  kit.base = new THREE.Matrix4();
  bd.h = H + 2.5; if (bd.collider) bd.collider.height = bd.h;

  // ================================================================ marciapiedi rialzati
  // zone in coordinate (s, off) del binario: piani, rampe alle testate, fori per le scale del sottopassaggio
  const st1 = so(T1, -532.4, -205.0), st1b = so(T1, -542.0, -210.5);   // scale del sottopassaggio, marciapiede 1
  const st2 = so(T2, -526.0, -216.7), st2b = so(T2, -536.1, -222.2);   // marciapiede 2
  const W1 = { s0: st1.s, s1: st1b.s, o0: st1.off - 1.0, o1: st1.off + 1.0 };
  const W2s = { s0: st2.s, s1: st2b.s, o0: st2.off - 1.0, o1: st2.off + 1.0 };
  const P1 = { C: T1, s0: 4, s1: 176, o0: 1.65, o1: offF, holes: [W1], ramps: true };
  const YARD = { C: T1, s0: sW - 0.2, s1: sW + 8, o0: offF - 0.01, o1: offN - 0.5, holes: [], ramps: false };
  const P2 = { C: T2, s0: 4, s1: 176, o0: -5.5, o1: -1.65, holes: [W2s], ramps: true };
  const gap = so(T1, -516.6, -196.6); // il vialetto dal piazzale arriva all'angolo est del fabbricato
  const STEP = { C: T1, s0: gap.s - 1.3, s1: gap.s + 1.3, o0: offF, o1: offF + 1.6 };
  const hAt = (Z, s) => (Z.ramps ? G * Math.max(0, Math.min(1, (s - Z.s0) / 6, (Z.s1 - s) / 6)) : G);
  const slab = (Z) => {
    const { C } = Z;
    for (let s = Z.s0; s < Z.s1 - 0.01; s += 3) {
      const ds = Math.min(3, Z.s1 - s), m = s + ds / 2;
      // fasce trasversali fuori dai fori
      let ranges = [[Z.o0, Z.o1]];
      for (const h of Z.holes) {
        if (m < Math.min(h.s0, h.s1) || m > Math.max(h.s0, h.s1)) continue;
        ranges = ranges.flatMap(([a, b]) => [[a, Math.min(b, h.o0)], [Math.max(a, h.o1), b]]).filter(([a, b]) => b - a > 0.05);
      }
      kit.base = frameAt(C, s);
      const ramp0 = Z.ramps && s < Z.s0 + 6 - 0.01, ramp1 = Z.ramps && s + ds > Z.s1 - 6 + 0.01;
      for (const [a, b] of ranges) {
        if (ramp0 || ramp1) { // rampa alle testate: cuneo
          const y0 = hAt(Z, s), y1 = hAt(Z, s + ds);
          kit.prism('matte', '#b3aea4', [[0, 0], [ds + 0.02, 0], [ds + 0.02, y1], [0, y0]], a, b);
        } else {
          kit.box('matte', '#9f9a90', 0, ds + 0.02, 0, G - 0.05, a, b);              // muro del marciapiede
          kit.box('matte', '#b3aea4', 0, ds + 0.02, G - 0.05, G, a, b);               // pavimento
        }
      }
      if (!ramp0 && !ramp1 && Z.C === T1 && Z.ramps) { // cordolo chiaro e linea gialla sul bordo
        kit.box('matte', '#cdc9bf', 0, ds + 0.02, G - 0.04, G + 0.005, Z.o0, Z.o0 + 0.45);
        kit.box('matte', '#e3c23a', 0, ds + 0.02, G, G + 0.008, Z.o0 + 0.75, Z.o0 + 0.85);
      }
      if (!ramp0 && !ramp1 && Z.C === T2) {
        kit.box('matte', '#cdc9bf', 0, ds + 0.02, G - 0.04, G + 0.005, Z.o1 - 0.45, Z.o1);
        kit.box('matte', '#e3c23a', 0, ds + 0.02, G, G + 0.008, Z.o1 - 0.85, Z.o1 - 0.75);
      }
    }
    kit.base = new THREE.Matrix4();
  };
  slab(P1); slab(YARD); slab(P2);
  { // gradini dal vialetto al marciapiede (angolo est)
    kit.base = frameAt(T1, STEP.s0);
    for (let k = 0; k < 3; k++) kit.box('matte', '#b3aea4', 0, STEP.s1 - STEP.s0, 0, G * (3 - k) / 3, STEP.o0, STEP.o0 + 0.55 * (k + 1));
    kit.base = new THREE.Matrix4();
  }
  // quota calpestabile (giocatore, nemici, auto)
  const raised = (C, zones) => {
    const pts = zones.flatMap((Z) => [ptAt(C, Z.s0, Z.o0), ptAt(C, Z.s0, Z.o1), ptAt(C, Z.s1, Z.o0), ptAt(C, Z.s1, Z.o1), ptAt(C, (Z.s0 + Z.s1) / 2, Z.o0), ptAt(C, (Z.s0 + Z.s1) / 2, Z.o1)]);
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => -p[1]);
    addRaised({
      box: [Math.min(...xs) - 1, Math.min(...zs) - 1, Math.max(...xs) + 1, Math.max(...zs) + 1],
      h: (x, z) => {
        const p = so(C, x, -z);
        for (const Z of zones) {
          if (p.s < Z.s0 || p.s > Z.s1 || p.off < Z.o0 || p.off > Z.o1) continue;
          if (Z === STEP) return G * Math.max(0, Math.min(1, 1 - (p.off - Z.o0 - 0.3) / 1.4));
          return hAt(Z, p.s);
        }
        return null;
      },
    });
  };
  raised(T1, [P1, YARD, STEP]); raised(T2, [P2]);
  world.groundY = groundY;

  // ================================================================ binari: massicciata, traversine, rotaie
  for (const C of [T1, T2]) {
    const [b0, b1] = C === T1 ? [-2.4, 1.7] : [-1.7, 2.4]; // la massicciata riempie anche l'interbinario
    for (let s = 0; s < 200; s += 3) {
      kit.base = frameAt(C, s);
      kit.box('pebble', '#8b847a', 0, 3.02, 0.06, 0.15, b0, b1);
      for (let k = 0.3; k < 3; k += 0.62) kit.box('matte', '#9a958c', k - 0.12, k + 0.12, 0.13, 0.24, -1.25, 1.25);
      for (const z of [-0.7175, 0.7175]) {
        kit.box('metal', '#4e4844', 0, 3.02, 0.24, 0.36, z - 0.035, z + 0.035);
        kit.box('metal', '#b4b2ae', 0, 3.02, 0.36, 0.375, z - 0.03, z + 0.03);
      }
    }
  }
  kit.base = new THREE.Matrix4();

  // ================================================================ linea aerea
  const wires = [];
  for (const [C, side] of [[T1, 1], [T2, -1]]) {
    const poles = [];
    for (let s = 8; s < 200; s += 46) {
      const off = side * 2.55, base = (C === T1 ? P1 : P2), onP = s > base.s0 + 6 && s < base.s1 - 6;
      kit.base = frameAt(C, s, off);
      const y0 = onP ? G : 0;
      kit.box('metal', '#8d9298', -0.13, 0.13, y0, 8.0, -0.1, 0.1);                               // palo
      kit.box('metal', '#8d9298', -0.05, 0.05, 6.85, 6.95, Math.min(0, -side * 2.9), Math.max(0, -side * 2.9)); // mensola
      kit.box('metal', '#8d9298', -0.04, 0.04, 5.95, 6.0, Math.min(0, -side * 2.6), Math.max(0, -side * 2.6));
      const tie = new THREE.BoxGeometry(0.05, 0.05, 1.5); tie.rotateX(side * 0.62); tie.translate(0, 6.45, -side * 0.65); kit.add('metal', tie, '#8d9298');
      kit.box('dark', '#6a5a3a', -0.06, 0.06, 5.75, 5.95, -side * 2.55 - 0.06, -side * 2.55 + 0.06); // isolatore
      colBox(C, s, off, 0.18, 0.18, 8);
      poles.push(s);
    }
    for (let i = 1; i < poles.length; i++) {
      const a = poles[i - 1], b = poles[i];
      for (let t = a; t < b; t += 3) {
        const t1 = Math.min(b, t + 3), sg = (u) => 6.75 - 0.55 * Math.sin(((u - a) / (b - a)) * Math.PI);
        const A = ptAt(C, t), B = ptAt(C, t1);
        wires.push(A[0], 5.8, -A[1], B[0], 5.8, -B[1]);         // filo di contatto
        wires.push(A[0], sg(t), -A[1], B[0], sg(t1), -B[1]);     // corda portante
        wires.push(A[0], 5.8, -A[1], A[0], sg(t), -A[1]);        // pendini
      }
    }
  }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#262626' }))); }

  // ================================================================ arredo dei marciapiedi
  const lamp = (C, s, off, face) => { // lampione del marciapiede: stelo grigio e braccio verso il binario
    kit.base = frameAt(C, s, off);
    kit.box('metal', '#7f858a', -0.06, 0.06, G, G + 4.6, -0.06, 0.06);
    kit.box('metal', '#7f858a', -0.04, 0.04, G + 4.5, G + 4.58, Math.min(0, face * 0.9), Math.max(0, face * 0.9));
    kit.box('dark', '#4a4e52', -0.22, 0.22, G + 4.38, G + 4.55, face * 0.9 - 0.15, face * 0.9 + 0.15);
    kit.box('glass', '#f4f0dc', -0.18, 0.18, G + 4.36, G + 4.38, face * 0.9 - 0.12, face * 0.9 + 0.12);
    colBox(C, s, off, 0.1, 0.1, 5);
  };
  const bench = (M, x, z, rot) => { // panchina in metallo a tre posti
    kit.base = M.clone().multiply(new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z));
    for (const lx of [-0.75, 0.75]) kit.box('metal', '#5a6066', lx - 0.04, lx + 0.04, G, G + 0.45, -0.22, 0.22);
    for (let k = -1; k <= 1; k++) {
      kit.box('metal', '#a4aaae', k * 0.55 - 0.25, k * 0.55 + 0.25, G + 0.43, G + 0.47, -0.22, 0.2);
      const b = new THREE.BoxGeometry(0.5, 0.42, 0.03); b.rotateX(-0.18); b.translate(k * 0.55, G + 0.7, -0.24); kit.add('metal', b, '#a4aaae');
    }
  };
  const nameBoard = (C, s, off, face) => { // cartello col nome su due paline, leggibile da entrambi i lati
    kit.base = frameAt(C, s, off);
    for (const x of [-1.15, 1.15]) kit.box('metal', '#8d9298', x - 0.04, x + 0.04, G, G + 2.85, -0.04, 0.04);
    kit.box('matte', '#1f4c9c', -1.3, 1.3, G + 2.2, G + 2.75, -0.03, 0.03);
    kit.base = new THREE.Matrix4();
    for (const f of [1, -1]) signAt(frameAt(C, s, off, f > 0 ? 0 : Math.PI), 0, G + 2.475, 0.035, 2.5, 0.5, 'Fontaniva', { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 76px Arial', border: '#dfe8f6' });
    colBox(C, s, off, 1.2, 0.08, 2.8);
  };
  const shelter = (C, s, off, len = 3.4, dep = 1.9) => { // pensilina rossa con la copertura a botte trasparente
    const M = frameAt(C, s, off), r = dep / 2, yS = G + 2.25;
    kit.base = M;
    for (const x of [-len / 2, len / 2]) for (const z of [-r, r]) kit.box('metal', RED, x - 0.05, x + 0.05, G, yS, z - 0.05, z + 0.05);
    for (const z of [-r, r]) kit.box('metal', RED, -len / 2, len / 2, yS - 0.08, yS, z - 0.06, z + 0.06);
    kit.box('metal', '#9aa0a4', -len / 2 + 0.2, len / 2 - 0.2, G + 0.75, G + 0.8, r - 0.12, r - 0.06);   // appoggio
    kit.box('metal', '#9aa0a4', -len / 2 + 0.2, len / 2 - 0.2, G + 0.95, G + 1.0, r - 0.12, r - 0.06);
    for (const x of [-len / 2 + 0.25, len / 2 - 0.25]) kit.box('metal', '#9aa0a4', x - 0.03, x + 0.03, G, G + 1.0, r - 0.12, r - 0.06);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    for (const x of [-len / 2, 0, len / 2]) kit.arc('metal', RED, 0, yS, r, 0.05, x, Math.PI, 5, 16);
    kit.base = M;
    const v = new THREE.CylinderGeometry(r + 0.02, r + 0.02, len + 0.1, 16, 1, true, Math.PI, Math.PI);
    v.rotateZ(-Math.PI / 2); v.translate(0, yS, 0); kit.add('glass', v, '#9fb0b6');
    kit.base = new THREE.Matrix4();
    colBox(C, s, off - r, len / 2, 0.08, 1.1); // l'appoggio sul retro
  };
  const railingRun = (C, s0, s1, off, h = 1.15, y0 = 0) => { // ringhiera nera a bacchette
    for (let s = s0; s < s1 - 0.01; s += 2.5) {
      const ds = Math.min(2.5, s1 - s);
      kit.base = frameAt(C, s, off);
      for (let x = 0.06; x < ds; x += 0.13) kit.box('dark', '#232323', x - 0.012, x + 0.012, y0, y0 + h, -0.012, 0.012);
      kit.box('dark', '#232323', 0, ds, y0 + h - 0.05, y0 + h, -0.03, 0.03); kit.box('dark', '#232323', 0, ds, y0 + 0.1, y0 + 0.14, -0.02, 0.02);
      kit.box('dark', '#232323', -0.04, 0.04, y0, y0 + h + 0.05, -0.04, 0.04);
      colBox(C, s + ds / 2, off, ds / 2, 0.06, y0 + h);
    }
    kit.base = new THREE.Matrix4();
  };
  const meshRun = (C, s0, s1, off, h = 1.6) => { // rete verde plastificata sui paletti
    for (let s = s0; s < s1 - 0.01; s += 2.5) {
      const ds = Math.min(2.5, s1 - s);
      kit.base = frameAt(C, s, off);
      kit.box('metal', '#3e5a3a', -0.03, 0.03, 0, G + h, -0.03, 0.03);
      for (let y = G + 0.15; y < G + h; y += 0.15) kit.box('dark', '#4a6a44', 0, ds, y - 0.006, y + 0.006, -0.006, 0.006);
      for (let x = 0.15; x < ds; x += 0.15) kit.box('dark', '#4a6a44', x - 0.006, x + 0.006, G, G + h, -0.006, 0.006);
      colBox(C, s + ds / 2, off, ds / 2, 0.05, G + h);
    }
    kit.base = new THREE.Matrix4();
  };
  const stairWell = (C, W, label) => { // scale del sottopassaggio: parapetti in cemento, gradini che scendono nel buio
    const dir = Math.sign(W.s1 - W.s0), len = Math.abs(W.s1 - W.s0), sA = Math.min(W.s0, W.s1);
    const M = frameAt(C, sA);
    kit.base = M;
    const z0 = W.o0, z1 = W.o1;
    for (const [a, b] of [[z0 - 0.22, z0], [z1, z1 + 0.22]]) {
      kit.box('matte', '#aaa59b', 0, len, 0, G + 1.0, a, b);
      kit.box('metal', '#7f858a', 0, len, G + 1.0, G + 1.05, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03);
    }
    const xEnd = dir > 0 ? len : 0; // testata chiusa in fondo alla scala
    kit.box('matte', '#aaa59b', xEnd - 0.11, xEnd + 0.11, 0, G + 1.0, z0 - 0.22, z1 + 0.22);
    for (let k = 0; k < 6; k++) { // primi gradini, poi il buio
      const x = dir > 0 ? k * 0.32 : len - (k + 1) * 0.32;
      kit.box('matte', '#b8b3a9', x, x + 0.32, 0, G - (k + 1) * (G / 6.5), z0, z1);
    }
    const xd0 = dir > 0 ? 6 * 0.32 : 0, xd1 = dir > 0 ? len : len - 6 * 0.32;
    kit.box('dark', '#0b0b0c', xd0, xd1, 0, 0.015, z0, z1);
    kit.box('dark', '#26282a', xd0, xd1, 0, G - 0.02, z0, z0 + 0.02); kit.box('dark', '#26282a', xd0, xd1, 0, G - 0.02, z1 - 0.02, z1);
    kit.base = new THREE.Matrix4();
    colBox(C, sA + len / 2, (z0 + z1) / 2, len / 2, (z1 - z0) / 2 + 0.22, G + 1.05);
    // cartello del sottopassaggio all'imbocco
    const sTop = W.s0 - dir * 0.6;
    kit.base = frameAt(C, sTop, z1 + 0.35);
    kit.box('metal', '#8d9298', -0.04, 0.04, G, G + 2.6, -0.04, 0.04);
    kit.base = new THREE.Matrix4();
    signAt(frameAt(C, sTop, z1 + 0.35, dir > 0 ? Math.PI / 2 : -Math.PI / 2), 0, G + 2.35, 0.05, 1.5, 0.4, label, { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 48px Arial', border: '#dfe8f6' });
    signAt(frameAt(C, sTop, z1 + 0.35, dir > 0 ? -Math.PI / 2 : Math.PI / 2), 0, G + 2.35, 0.05, 1.5, 0.4, label, { bg: '#1f4c9c', fg: '#ffffff', font: 'bold 48px Arial', border: '#dfe8f6' });
  };
  const endSign = (C, s, off, rot) => { // testata del marciapiede: divieto di attraversare i binari
    kit.base = frameAt(C, s, off);
    kit.box('metal', '#8d9298', -0.03, 0.03, 0, 2.2, -0.03, 0.03);
    kit.base = new THREE.Matrix4();
    signAt(frameAt(C, s, off, rot), 0, 1.85, 0.04, 0.9, 0.55, 'VIETATO ATTRAVERSARE I BINARI', { bg: '#f4f4f0', fg: '#c8202a', font: 'bold 34px Arial', border: '#c8202a' });
  };

  // marciapiede 1
  const inBld = (s) => s > sE - 1 && s < sW + 1;
  for (let s = 12; s < 172; s += 16) if (!inBld(s) && !(s > W1.s0 - 1.5 && s < W1.s1 + 1.5)) lamp(T1, s, offF - 0.6, -1);
  nameBoard(T1, sE - 24, offF - 0.7, -1); nameBoard(T1, sW + 34, offF - 0.7, -1);
  shelter(T1, sW - 4.4, offF - 1.45);
  { // cippo commemorativo davanti all'angolo est del fabbricato
    kit.base = frameAt(T1, sE + 1.2, offF - 1.5);
    kit.box('matte', '#bdb8ae', -1.6, 1.6, G, G + 0.3, -0.6, 0.6);
    kit.box('matte', '#ebe8e0', 0.4, 1.3, G + 0.3, G + 1.45, -0.45, -0.05);
    kit.box('dark', '#4a4a46', 0.5, 1.2, G + 0.45, G + 1.3, -0.47, -0.45);
    for (const [x, y] of [[0.7, 1.15], [1.0, 1.15], [0.85, 0.9]]) kit.disk('metal', '#b8a060', x, G + y, 0.07, -0.49, -0.47, 10);
    kit.box('matte', '#a9a49a', -1.2, 0.2, G + 0.3, G + 2.9, -0.15, 0.25);
    kit.box('matte', '#a9a49a', -0.55, 0.2, G + 2.9, G + 3.3, -0.15, 0.25);
    const fin = new THREE.BoxGeometry(1.3, 0.04, 0.5); fin.rotateZ(0.5); fin.translate(-0.9, G + 2.3, 0.1); kit.add('metal', fin, '#6a6e72');
    kit.base = new THREE.Matrix4();
    colBox(T1, sE + 1.2, offF - 1.5, 1.6, 0.6, 3.3);
  }
  bench(frameAt(T1, sW + 1.1), 0, offF + 3.6, Math.PI / 2);        // davanti al lato ovest
  bench(frameAt(T1, sW + 1.1), 0, offF + 6.8, Math.PI / 2);
  bench(frameAt(T1, sE - 9), 0, offF - 0.7, Math.PI);
  bench(frameAt(T1, sW + 22), 0, offF - 0.7, Math.PI);
  kit.base = new THREE.Matrix4();
  stairWell(T1, W1, 'SOTTOPASSAGGIO');
  // recinzioni del marciapiede 1: ringhiera sul retro, muretto bianco alla fine del piazzaletto ovest
  railingRun(T1, P1.s0 + 6, STEP.s0, offF + 0.08, 1.15, G);
  railingRun(T1, STEP.s1, sE, offF + 0.08, 1.15, G);
  railingRun(T1, sW + 8, P1.s1 - 6, offF + 0.08, 1.15, G);
  railingRun(T1, sW - 0.2, sW + 8, offN - 0.42, 1.15, G);
  {
    kit.base = frameAt(T1, sW + 8);
    kit.box('matte', '#eeebe4', -0.13, 0.13, 0, G + 0.8, offF, offN - 0.45);
    kit.box('matte', '#dcd8d0', -0.17, 0.17, G + 0.8, G + 0.87, offF, offN - 0.45);
    kit.base = new THREE.Matrix4();
    colBox(T1, sW + 8, (offF + offN - 0.45) / 2, 0.15, (offN - 0.45 - offF) / 2, G + 1);
  }
  endSign(T1, P1.s0 + 0.6, 3.6, 0); endSign(T1, P1.s1 - 0.6, 3.6, 0);

  // marciapiede 2
  for (let s = 12; s < 172; s += 16) if (!(s > W2s.s0 - 2 && s < W2s.s1 + 2)) lamp(T2, s, -5.0, 1);
  nameBoard(T2, sE - 18, -4.6, 1); nameBoard(T2, sW + 30, -4.6, 1);
  { // pensilina: la costruzione della mappa sul secondo marciapiede
    const sb = world.map.buildings.find((b) => b.id === ST_SHELTER2);
    let px = -519.6, py = -213.3;
    if (sb) { px = 0; py = 0; for (const p of sb.poly) { px += p[0]; py += p[1]; } px /= sb.poly.length; py /= sb.poly.length; }
    const p = so(T2, px, py);
    shelter(T2, p.s, Math.max(-4.4, Math.min(-3.1, p.off)), 4.2, 1.9);
  }
  bench(frameAt(T2, sE - 6), 0, -4.4, 0); bench(frameAt(T2, sW + 14), 0, -4.4, 0);
  kit.base = new THREE.Matrix4();
  stairWell(T2, W2s, 'SOTTOPASSAGGIO');
  meshRun(T2, P2.s0 + 6, P2.s1 - 6, -5.42, 1.6);
  endSign(T2, P2.s0 + 0.6, -3.6, Math.PI); endSign(T2, P2.s1 - 0.6, -3.6, Math.PI);
}

// ---------------------------------------------------------------- vecchia fornace di via Fornaci
// Fra la ferrovia e il supermercato, a ovest di via Fornaci (posizione indicata dall'utente sulla foto satellitare):
// due capannoni in mattoni a vista; sul corpo nord le due ciminiere gemelle con la passerella.
const FORNACE_N = 367668804, FORNACE_S = 367670170, FORNACE = [FORNACE_N, FORNACE_S];
const FAR_FOG = 0.3, FAR_IDS = new Set([VGS.center, VGS.west, VGS.east, FORNACE_N, FORNACE_S, 367675179 /* MB_TOWER, campanile */]); // monumenti visibili da lontano (buildStreets): niente nebbia lontana né scarto per distanza
function brickFrustum(kit, color, x, z, y0, y1, w0, w1, rot = 0) { // tronco di piramide quadrata, UV in metri (la texture non si stira)
  const T = 1.6, h = y1 - y0, pos = [], uv = [];
  const c = Math.cos(rot), sn = Math.sin(rot), P = (lx, y, lz) => [x + lx * c + lz * sn, y, z - lx * sn + lz * c];
  const a = w0 / 2, b = w1 / 2, sl = Math.hypot(h, a - b);
  for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { // le quattro facce, viste da fuori
    const tx = -dz, tz = dx;               // tangente (antioraria vista dall'alto)
    const q = (hw, y, side) => P(dx * hw + tx * hw * side, y, dz * hw + tz * hw * side);
    const A = q(a, y0, -1), B = q(a, y0, 1), C = q(b, y1, 1), D = q(b, y1, -1);
    const uB = w0 / T, uC = (a + b) / T, uD = (a - b) / T, v1 = sl / T;
    pos.push(...A, ...C, ...B, ...A, ...D, ...C);                  // ordine che dà la normale verso l'esterno
    uv.push(0, 0, uC, v1, uB, 0, 0, 0, uD, v1, uC, v1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  kit.base = new THREE.Matrix4(); kit.add('brick', g, color);
}
function fornace(kit, bd, ctx) {
  const poly = bd.poly.map(W), H = bd.id === FORNACE_N ? 4.6 : 11.5, BR = '#f2ddd2', BR2 = '#e2c4b4'; // il corpo dei forni è basso: dalla posta si vedono fino a sotto la fascia
  // --- capannone del forno: muri in mattoni a vista, archi delle bocche, lesene, tetto a padiglione in coppi
  extrudePoly(kit, poly, H, 'matte', '#8a4a38');
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N), L = F.len;
    kit.base = F.M;
    kit.box('brick', BR, 0, L, 0, H, 0, 0.04);
    kit.box('brick', BR2, -0.05, L + 0.05, H - 0.55, H, 0.04, 0.16);                       // cornice a dentelli
    for (let x = 0.4; x < L - 0.2; x += 0.5) kit.box('brick', BR2, x, x + 0.24, H - 0.75, H - 0.55, 0.04, 0.12);
    kit.box('brick', BR2, -0.05, L + 0.05, 0, 0.45, 0.04, 0.14);                             // zoccolo
    if (L < 6) continue;
    const n = Math.floor((L - 1.5) / 3.6), x0 = (L - (n - 1) * 3.6) / 2;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 3.6;
      kit.box('dark', '#241a16', x - 0.75, x + 0.75, 0.45, 2.0, 0.04, 0.06);               // bocca del forno
      kit.halfDisk('dark', '#241a16', x, 2.0, 0.75, 0.04, 0.06, 14);
      kit.arc('brick', BR2, x, 2.0, 0.86, 0.12, 0.08, Math.PI, 4, 14);                       // ghiera in mattoni
      if (i < n - 1) kit.box('brick', BR2, x + 1.6, x + 2.0, 0.45, H - 0.75, 0.04, 0.24);   // lesena
      for (const y of H > 10 ? [4.3, 7.8] : []) {                                           // finestrelle degli essiccatoi
        kit.box('dark', '#2a2420', x - 0.5, x + 0.5, y, y + 1.3, 0.04, 0.06);
        kit.box('brick', BR2, x - 0.62, x + 0.62, y + 1.3, y + 1.5, 0.04, 0.14);
      }
    }
  }
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#8a5a48', ob, H, { eave: 0.6, pitch: H > 10 ? 0.3 : 0.14 });
  kit.base = new THREE.Matrix4();
  bd.h = H + 3; if (bd.collider) bd.collider.height = bd.h;
  // --- i due forni a bottiglia con la torre scale in acciaio (foto dell'utente dal piazzale della posta)
  if (bd.id !== FORNACE_N) return;
  const C = [-262, 188], u = [0.894, 0.447], rot = Math.atan2(-u[1], u[0]); // mondo (x, z): centro della coppia e direzione fra le due
  // misure ricavate dalla foto (obiettivo tarato sulla facciata della posta, 93 m di distanza): corpo largo 5,1 m, ballatoio a 14,8 m, bocca a 21 m
  const SEP = 5.4, RIM = 14.8;
  const KB = '#ffffff', KB2 = '#e6dfd8', KB3 = '#f2ebe4'; // il colore è nella texture 'kiln' (mattone vecchio bruno)
  const lathe = (color, prof, x, z) => {          // solido di rotazione, UV in metri (u lungo la circonferenza, v lungo il profilo)
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 40);
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const uv = g.attributes.uv, n = pts.length, rMax = Math.max(...prof.map((p) => p[0]));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * rMax / 1.6, len[i % n] / 1.6);
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, z); kit.add('kiln', g, color);
  };
  const ring = (mat, color, x, z, R, y, tube = 0.03) => { const g = new THREE.TorusGeometry(R, tube, 4, 48); g.rotateX(Math.PI / 2); g.translate(0, y, 0); kit.base = new THREE.Matrix4().makeTranslation(x, 0, z); kit.add(mat, g, color); };
  const GAL = '#bfc4c8';
  for (const k of [-1, 1]) {
    const x = C[0] + u[0] * SEP * k, z = C[1] + u[1] * SEP * k;
    lathe(KB2, [[0.01, 0], [2.78, 0], [2.8, 2], [2.76, 5], [2.66, 8], [2.6, 9.4]], x, z);                         // corpo basso, più largo
    lathe(KB3, [[2.6, 9.4], [2.74, 9.5], [2.74, 10.1], [2.42, 10.22]], x, z);                                     // fascia ad archetti
    lathe(KB, [[2.42, 10.2], [2.4, 11.4], [2.43, 12.8], [2.5, 14.0], [2.56, RIM - 0.25], [2.64, RIM - 0.2], [2.64, RIM], [1.74, RIM], // corpo alto, bombato verso l'orlo, e gradino
      [1.6, 15.5], [1.36, 16.5], [1.14, 17.4], [0.98, 18.1], [0.94, 18.5], [0.92, 20.3], [1.0, 20.34], [1.0, 20.9], [0.95, 21.0], [0.68, 21.0], [0.64, 20.4]], x, z); // cono, canna, bocca
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
    for (let i = 0; i < 28; i++) { // archetti pensili della fascia
      const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const g = new THREE.BoxGeometry(0.3, 0.3, 0.06); g.rotateY(Math.atan2(c, s)); g.translate(c * 2.72, 9.78, s * 2.72);
      kit.add('dark', g, '#4e3a32');
    }
    // ballatoio in grigliato attorno alla spalla, con la ringhiera
    { const g = new THREE.RingGeometry(1.7, 2.85, 40); g.rotateX(-Math.PI / 2); g.translate(0, RIM + 0.04, 0); kit.base = new THREE.Matrix4().makeTranslation(x, 0, z); kit.add('metal', g, '#8c9296'); }
    for (const y of [RIM + 0.55, RIM + 1.1]) ring('metal', GAL, x, z, 2.8, y, 0.025);
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, z);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; kit.box('metal', GAL, Math.cos(a) * 2.8 - 0.02, Math.cos(a) * 2.8 + 0.02, RIM, RIM + 1.12, Math.sin(a) * 2.8 - 0.02, Math.sin(a) * 2.8 + 0.02); }
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
    kit.box('dark', '#2a2420', -0.8, 0.8, 0, 2.0, -2.86, -2.6); kit.halfDisk('dark', '#2a2420', 0, 2.0, 0.8, -2.86, -2.6, 12); // bocca di carico
  }
  // torre scale in acciaio zincato nel varco fra i due forni: montanti, controventi, pianerottoli, rampe alternate
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(C[0], 0, C[1]);
  const TX = 1.55, TZ = 1.5, LV = [0, 3.0, 5.9, 8.9, 11.9, RIM + 0.02];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box('metal', GAL, sx * TX - 0.07, sx * TX + 0.07, 0, RIM + 1.12, sz * TZ - 0.07, sz * TZ + 0.07);
  for (let i = 1; i < LV.length; i++) {
    const y = LV[i], y0 = LV[i - 1];
    for (const sz of [-1, 1]) kit.box('metal', GAL, -TX, TX, y - 0.14, y, sz * TZ - 0.05, sz * TZ + 0.05);            // traversi
    for (const sx of [-1, 1]) kit.box('metal', GAL, sx * TX - 0.05, sx * TX + 0.05, y - 0.14, y, -TZ, TZ);
    kit.box('metal', '#8c9296', -TX, TX, y - 0.06, y, i % 2 ? 0.2 : -TZ, i % 2 ? TZ : -0.2);                          // pianerottolo
    for (const sz of [-1, 1]) kit.box('metal', GAL, -TX, TX, y + 1.0, y + 1.05, sz * (TZ + 0.02) - 0.02, sz * (TZ + 0.02) + 0.02); // corrimano
    // rampa: da un pianerottolo all'altro, metà profondità, alternata
    const zc = i % 2 ? -0.75 : 0.75, L = TX * 2 - 0.3, H = y - y0, ang = Math.atan2(H, L), d = Math.hypot(L, H);
    const g = new THREE.BoxGeometry(d, 0.08, 1.2); g.rotateZ(i % 2 ? ang : -ang); g.translate(0, (y + y0) / 2, zc); kit.add('metal', g, '#9aa0a4');
    const hr = new THREE.BoxGeometry(d, 0.05, 0.05); hr.rotateZ(i % 2 ? ang : -ang); hr.translate(0, (y + y0) / 2 + 0.95, zc + (i % 2 ? -0.6 : 0.6)); kit.add('metal', hr, GAL);
    for (const sz of [-1, 1]) { // croci di Sant'Andrea sui fianchi
      const b = new THREE.BoxGeometry(Math.hypot(TX * 2, H), 0.05, 0.05); b.rotateZ(Math.atan2(H, TX * 2) * (i % 2 ? 1 : -1)); b.translate(0, (y + y0) / 2, sz * TZ); kit.add('metal', b, GAL);
    }
  }
  // piattaforma in cima che unisce i due ballatoi, ringhiera e asta con la bandiera
  for (const y of [5.9, 8.9, 11.9, RIM + 0.02]) { // ogni pianerottolo prosegue come passerella fino ai due forni
    kit.box('metal', '#8c9296', -3.1, 3.1, y - 0.08, y, -0.7, 0.7);
    for (const sz of [-1, 1]) for (const yy of [0.5, 1.05]) kit.box('metal', GAL, -3.0, 3.0, y + yy, y + yy + 0.04, sz * 0.7 - 0.02, sz * 0.7 + 0.02);
  }
  kit.box('metal', '#d8dcde', -0.04, 0.04, RIM, RIM + 5.0, -0.04, 0.04);
  for (const [i, c] of [[0, '#1f8a3e'], [1, '#f4f4f0'], [2, '#c8262e']]) kit.box('matte', c, 0.05 + i * 0.4, 0.45 + i * 0.4, RIM + 4.1, RIM + 4.95, -0.01, 0.01);
  kit.base = new THREE.Matrix4(); // il collider è quello del capannone, i forni stanno dentro
}

// ---------------------------------------------------------------- ufficio postale di via Roma (foto dell'utente e Street View 2025)
// Palazzina arretrata dietro un piazzale in autobloccanti: al piano terra tre vetrine (ingresso con la ringhiera, vetrina,
// sportello automatico giallo), il portoncino sotto la tettoia di tegole, la cassetta rossa accanto all'ingresso; due ordini
// di terrazze a parapetto pieno, l'ultimo piano sotto due gronde scure sfalsate, a destra il blocco scale più alto.
// OSM la disegna a L e storta: la pianta è rifatta (rettangolo ruotato di ~10°).
const POSTA = 367675885;
const PO_E = [-277.53, -110.06], PO_U = [-0.986, -0.167], PO_N = [-0.167, 0.986]; // spigolo nord-est, verso ovest lungo la facciata, normale esterna (nord)
const PO_W = 9.8, PO_D = 13;                                                        // fronte e profondità
const poAt = (x, d) => [PO_E[0] + PO_U[0] * x - PO_N[0] * d, PO_E[1] + PO_U[1] * x - PO_N[1] * d]; // x lungo la facciata, d verso l'interno
function postaPrepare(map) {
  const bd = map.buildings.find((b) => b.id === POSTA);
  if (!bd) return;
  bd.poly = [poAt(0, 0), poAt(PO_W, 0), poAt(PO_W, PO_D), poAt(0, PO_D)];
  bd.h = 11;
  const i = map.buildings.findIndex((b) => b.id === 367672458); // corpo basso davanti alla facciata: nelle foto c'è il piazzale
  if (i >= 0) map.buildings.splice(i, 1);
}
function paveFlat(kit, pts, color, y = 0.1, mat = 'pavers') { // superficie piana (dati) con la texture in metri
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
function alongPath(kit, pts, step, fn) { // percorre una spezzata (dati) a moduli: terna con x lungo il tratto, +z a destra del verso di marcia
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / step)), r = Math.atan2(by - ay, bx - ax);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, -y); fn(L / n, x, y, r);
    }
  }
  kit.base = new THREE.Matrix4();
}
function postOffice(kit, bd, ctx) {
  const WALL = '#dcbca6', PAR = '#b9a59b', CAP = '#a8958b', EAVE = '#39403e', FR = '#3f302a', GL = '#8296a2', SUR = '#ecdccb';
  const F = facadeFrame(W(poAt(0, 0)), W(poAt(PO_W, 0)), [PO_N[0], -PO_N[1]]); // x da est verso ovest (da sinistra a destra guardando la facciata), +z fuori
  const side = F.M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)); // sezione: x = profondità verso l'interno, z = lungo la facciata
  const B = (m, c, x0, x1, y0, y1, z0, z1) => kit.box(m, c, x0, x1, y0, y1, z0, z1);
  const win = (x0, x1, y0, y1, n = 2, z = 0) => { // cornice chiara, serramento scuro, vetro
    B('matte', SUR, x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, z, z + 0.05);
    B('dark', FR, x0, x1, y0, y1, z + 0.05, z + 0.06);
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) B('glass', GL, x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, y0 + 0.07, y1 - 0.07, z + 0.06, z + 0.07);
  };
  // --- volumi per sezioni: corpo principale con la loggia in alto a sinistra, blocco scale a destra
  const XL = 1.55, XS = 7.35;
  kit.base = side;
  kit.prism('plaster', WALL, [[0, 0], [PO_D, 0], [PO_D, 7.5], [6, 10.35], [2.4, 9.6], [2.4, 6.45], [0, 6.45]], 0, XL);
  kit.prism('plaster', WALL, [[0, 0], [PO_D, 0], [PO_D, 7.5], [6, 10.35], [1.3, 9.4], [1.3, 9.0], [0, 9.0]], XL, XS);
  kit.prism('plaster', WALL, [[0, 0], [PO_D, 0], [PO_D, 7.7], [6, 11.0], [0, 10.05]], XS, PO_W);
  kit.prism('dark', EAVE, [[-1.75, 8.8], [1.4, 9.12], [1.4, 9.3], [-1.75, 9.0]], XL - 0.35, XS + 0.15);       // gronda bassa sopra la terrazza
  kit.prism('dark', EAVE, [[0.2, 9.42], [6, 10.4], [PO_D + 0.8, 7.2], [PO_D + 0.8, 7.42], [6, 10.62], [0.2, 9.64]], -0.1, XS); // tetto del corpo principale
  kit.prism('dark', EAVE, [[-0.95, 9.9], [6, 11.02], [PO_D + 0.8, 7.38], [PO_D + 0.8, 7.6], [6, 11.24], [-0.95, 10.12]], XS - 0.2, PO_W + 0.65); // tetto del blocco scale
  kit.prism('roof', '#4e4a46', [[-1.15, 3.42], [0, 3.8], [0, 3.95], [-1.15, 3.57]], XS + 0.05, PO_W + 0.45);     // tettoia di tegole sopra il portoncino
  kit.base = F.M;
  B('dark', EAVE, XS + 0.02, PO_W + 0.48, 3.38, 3.5, 1.1, 1.22);
  B('plaster', WALL, 0, 0.62, 6.4, 10.75, -2.9, -2.3); B('matte', '#6a6460', -0.06, 0.68, 10.85, 10.95, -2.96, -2.24);  // canna fumaria d'angolo
  for (const x of [0.02, 0.5]) B('plaster', WALL, x, x + 0.1, 10.7, 10.9, -2.9, -2.3);
  B('plaster', WALL, 6.2, 6.7, 9.6, 10.95, -4.6, -4.1); B('matte', EAVE, 6.12, 6.78, 10.95, 11.05, -4.68, -4.02);
  B('matte', '#bfa898', -0.02, PO_W + 0.02, 0, 0.35, 0, 0.03);                            // zoccolo
  // --- piano terra: tre vetrine in alluminio scuro (ingresso, vetrina, sportello automatico)
  const pane = (x0, x1, y0, y1) => B('glass', GL, x0, x1, y0, y1, 0.04, 0.05);
  for (const [x0, x1] of [[0.62, 2.12], [2.35, 4.45], [4.68, 6.78]]) B('dark', FR, x0, x1, 0.04, 3.02, 0, 0.04);
  pane(0.72, 1.62, 0.15, 2.36); pane(1.72, 2.02, 0.15, 2.36);                             // porta d'ingresso
  B('metal', '#c8ccd0', 1.5, 1.54, 0.9, 1.5, 0.05, 0.1);
  for (const x0 of [2.35, 4.68]) { pane(x0 + 0.08, x0 + 1.01, 2.42, 2.94); pane(x0 + 1.09, x0 + 2.02, 2.42, 2.94); }
  pane(2.43, 4.37, 0.15, 2.32); pane(4.76, 5.69, 0.15, 2.32);
  const Y = { bg: '#f2c81a', fg: '#33435c' };
  ctx.sign(F, 1.37, 2.7, 0.075, 1.34, 0.5, 'UFFICIO POSTALE', { ...Y, font: 'bold 54px Arial' });   // insegna gialla sopra l'ingresso
  ctx.sign(F, 3.65, 2.02, 0.065, 1.4, 0.26, 'UFFICIO POSTALE', { ...Y, font: 'bold 54px Arial' });  // fascia gialla nella vetrina
  B('matte', '#f2c81a', 0.74, 2.0, 0.95, 1.08, 0.05, 0.055);                              // striscia gialla sulla porta
  // sportello automatico: pannello giallo, cornice chiara, schermo, tastiera
  B('matte', '#e9c31c', 5.78, 6.7, 0.1, 2.34, 0.05, 0.1);
  B('matte', '#d9dcdc', 5.94, 6.54, 0.82, 1.62, 0.1, 0.15); B('glass', '#1c2630', 6.02, 6.46, 1.22, 1.54, 0.15, 0.16);
  B('metal', '#8a8f94', 6.02, 6.46, 0.95, 1.1, 0.15, 0.24); B('dark', '#1e1e1e', 6.1, 6.38, 1.14, 1.17, 0.15, 0.17);
  ctx.sign(F, 6.24, 1.92, 0.11, 0.78, 0.3, 'PRELIEVO 24H', { ...Y, font: 'bold 60px Arial' });
  // marciapiede davanti all'edificio e ringhiera in tubolare dell'ingresso
  B('matte', '#b9b3aa', -0.2, PO_W, 0, 0.14, 0, 1.45);
  const RA = '#c8ccd0';
  for (const [x, z] of [[0.55, 0.1], [0.55, 1.35], [1.5, 1.35]]) B('metal', RA, x - 0.03, x + 0.03, 0.14, 1.12, z - 0.03, z + 0.03);
  for (const y of [0.55, 1.08]) { B('metal', RA, 0.52, 0.58, y, y + 0.05, 0.1, 1.38); B('metal', RA, 0.52, 1.53, y, y + 0.05, 1.32, 1.38); }
  // cassetta delle lettere rossa a muro, a sinistra dell'ingresso
  B('matte', '#b8242a', 0.02, 0.46, 1.08, 1.72, 0.0, 0.24); B('matte', '#9c1c22', 0.0, 0.48, 1.72, 1.78, 0.0, 0.27);
  B('dark', '#1a1a1a', 0.1, 0.38, 1.58, 1.62, 0.24, 0.25); B('matte', '#f2f0ea', 0.12, 0.36, 1.26, 1.46, 0.24, 0.245);
  // insegna blu verticale a bandiera sullo spigolo
  B('matte', '#1f4fa0', 0.2, 0.26, 2.3, 3.2, 0.05, 0.35); B('matte', '#e8eef6', 0.19, 0.27, 2.4, 2.66, 0.12, 0.28); B('matte', '#e8eef6', 0.19, 0.27, 2.82, 3.08, 0.12, 0.28);
  // lampada tonda, citofono, telecamera, portoncino del condominio, pluviali
  kit.disk('matte', '#3a3a3a', 7.3, 2.3, 0.18, 0, 0.06, 18); kit.disk('matte', '#8a8c8c', 7.3, 2.3, 0.13, 0.06, 0.07, 18);
  B('metal', '#8a8f94', 7.5, 7.7, 1.3, 1.72, 0, 0.04);
  B('matte', '#e8e8e4', 7.0, 7.14, 2.88, 3.02, 0.05, 0.42); B('dark', '#1e1e1e', 7.03, 7.11, 2.91, 2.99, 0.42, 0.44);
  B('matte', SUR, 7.88, 9.0, 0.14, 2.48, 0, 0.06); B('dark', '#4a3a32', 8.0, 8.88, 0.14, 2.36, 0.06, 0.08); B('glass', GL, 8.12, 8.6, 0.4, 2.24, 0.08, 0.09);
  B('metal', '#c9b46a', 8.7, 8.76, 1.0, 1.4, 0.08, 0.13);
  B('dark', EAVE, 9.55, 9.65, 0.14, 3.4, 0.02, 0.1);
  B('dark', EAVE, XS - 0.12, XS - 0.02, 4.7, 8.9, 0.02, 0.1);
  // --- terrazze: soletta, parapetto pieno con giunto a metà, copertina
  for (const [y, top] of [[3.28, 4.66], [6.28, 7.68]]) {
    B('plaster', PAR, -0.15, XS - 0.05, y, y + 0.2, 0, 1.4);
    B('plaster', PAR, -0.15, 3.56, y + 0.2, top, 1.28, 1.4); B('plaster', PAR, 3.62, XS - 0.05, y + 0.2, top, 1.28, 1.4);
    B('dark', EAVE, 3.56, 3.62, y + 0.02, top, 1.3, 1.36);
    for (const x of [-0.15, XS - 0.17]) B('plaster', PAR, x, x + 0.12, y + 0.2, top, 0, 1.4);
    B('matte', CAP, -0.2, XS, top, top + 0.06, 1.22, 1.45);
    for (const x of [-0.2, XS - 0.21]) B('matte', CAP, x, x + 0.21, top, top + 0.06, 0, 1.45);
  }
  win(0.55, 2.0, 3.55, 5.75); win(4.7, 6.5, 3.55, 5.75); win(4.7, 6.5, 6.55, 8.5);
  kit.disk('matte', '#4a4240', 3.3, 5.45, 0.14, 0, 0.05, 16); kit.disk('matte', '#cfc8bc', 3.3, 5.45, 0.1, 0.05, 0.06, 16);
  for (const [y0, y1] of [[4.2, 4.82], [6.3, 6.95], [8.75, 9.35]]) win(7.85, 8.85, y0, y1, 2);   // finestrelle delle scale
  { const r = mulberry(31); for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.1 + r() * 0.08, 0); g.translate(6.2 + r() * 0.5, 7.62 - r() * 0.3, 1.45 + r() * 0.06); kit.add('leaf', g, '#4d6a3a'); } } // pianta sul parapetto
  // --- fianchi e retro
  for (const [X, out] of [[0, -1], [PO_W, 1]]) for (const [y0, y1] of [[1.0, 2.2], [4.2, 5.5], [7.0, 8.1]]) for (const d of [4.2, 9.6]) {
    if (y0 > 6 && d > 9) continue;
    B('matte', SUR, Math.min(X, X + out * 0.05), Math.max(X, X + out * 0.05), y0 - 0.1, y1 + 0.1, -d - 0.7, -d + 0.7);
    B('glass', GL, Math.min(X, X + out * 0.07), Math.max(X, X + out * 0.07), y0, y1, -d - 0.6, -d + 0.6);
  }
  for (const y0 of [1.0, 4.2]) for (const x of [1.8, 4.9, 8.2]) { B('matte', SUR, x - 0.7, x + 0.7, y0 - 0.1, y0 + 1.4, -PO_D - 0.05, -PO_D); B('glass', GL, x - 0.6, x + 0.6, y0, y0 + 1.3, -PO_D - 0.07, -PO_D); }
  bd.h = 11; if (bd.collider) bd.collider.height = bd.h;

  // --- piazzale in autobloccanti grigi fino al marciapiede di via Roma
  const col = ctx.world.collision;
  const block = (x, y, hx, hz, r, h) => col.addPolygon(boxPolyRot(x, -y, hx, hz, r), h);
  paveFlat(kit, [[-274.2, -90.3], [-290.0, -95.1], poAt(PO_W + 0.5, 0.05), poAt(-2.3, 0.05)], '#c4c2bc');
  // lato est: cordolo e ringhiera grigia verso il piazzale in ghiaia della casa vicina
  alongPath(kit, [[-274.0, -91.2], [-274.6, -107.5]], 2, (l, x, y, r) => {
    kit.box('matte', '#b5b0a6', -l / 2, l / 2, 0, 0.22, -0.09, 0.09);
    for (const yy of [0.6, 1.0]) kit.box('metal', '#a9adb0', -l / 2, l / 2, yy, yy + 0.05, -0.025, 0.025);
    kit.box('metal', '#a9adb0', -0.03, 0.03, 0.2, 1.05, -0.03, 0.03); block(x, y, l / 2, 0.1, r, 1.1);
  });
  // lato ovest: cancellata rossa bassa fino al pilastrino, poi il cancello scuro accanto al corpo basso
  alongPath(kit, [poAt(PO_W + 0.6, -1.2), poAt(PO_W + 0.6, -12.5)], 2, (l, x, y, r) => {
    kit.box('matte', '#b5b0a6', -l / 2, l / 2, 0, 0.3, -0.1, 0.1);
    for (const yy of [0.4, 1.15]) kit.box('dark', '#7e2c2c', -l / 2, l / 2, yy, yy + 0.05, -0.025, 0.025);
    for (let k = -l / 2 + 0.07; k < l / 2; k += 0.14) kit.box('dark', '#7e2c2c', k - 0.01, k + 0.01, 0.3, 1.2, -0.01, 0.01);
    block(x, y, l / 2, 0.1, r, 1.2);
  });
  { const [x, y] = poAt(PO_W + 0.6, -12.9); kit.base = new THREE.Matrix4().makeRotationY(0.17).setPosition(x, 0, -y); kit.box('matte', '#b9b09e', -0.2, 0.2, 0, 1.7, -0.2, 0.2); kit.box('matte', '#c9c2b2', -0.24, 0.24, 1.7, 1.78, -0.24, 0.24); block(x, y, 0.2, 0.2, 0.17, 1.8); }
  alongPath(kit, [poAt(PO_W + 0.1, -0.6), [-290.7, -112.2]], 5, (l, x, y, r) => {
    kit.box('dark', '#2c3230', -l / 2, l / 2, 0.08, 1.35, -0.03, 0.03);
    for (let k = -l / 2 + 0.1; k < l / 2; k += 0.16) kit.box('dark', '#23282a', k - 0.012, k + 0.012, 1.35, 1.75 + 0.22 * Math.cos(k / l * Math.PI), -0.012, 0.012);
    for (const k of [-0.25, 0.25]) kit.disk('metal', '#6a6f6e', l * k, 0.8, 0.16, -0.05, 0.05, 14);
    block(x, y, l / 2, 0.1, r, 1.8);
  });
  // cortile in cubetti davanti al corpo basso, coi vasi
  paveFlat(kit, [[-290.1, -95.2], [-303.4, -99.3], [-301.0, -107.2], [-292.8, -104.9], [-290.7, -112.4], poAt(PO_W + 0.7, 0)], '#b8a898', 0.095);
  for (const [x, y, c, s] of [[-293.5, -98.6, '#b8582e', 0.16], [-295.2, -100.4, '#b8582e', 0.16], [-296.6, -99.2, '#eceae4', 0.24]]) {
    const g = new THREE.CylinderGeometry(s, s * 0.7, s * 1.7, 12); g.translate(x, 0.1 + s * 0.85, -y); kit.add('matte', g, c);
    const f = new THREE.IcosahedronGeometry(s * 1.1, 1); f.translate(x, 0.1 + s * 2.2, -y); kit.add('leaf', f, '#6a8a3e');
  }
  // ghiaia davanti alla casa a est, coi paletti bianchi e rossi e la catena
  paveFlat(kit, [[-273.9, -90.2], [-262.4, -86.8], [-264.6, -93.4], [-271.2, -94.2], [-274.0, -98.8]], '#cdbb9c', 0.09, 'pebble');
  alongPath(kit, [[-273.2, -90.3], [-262.8, -87.2]], 3.6, (l) => {
    kit.box('matte', '#eceae6', -0.04, 0.04, 0, 1.0, -0.04, 0.04); for (const y of [0.3, 0.75]) kit.box('matte', '#c8322e', -0.045, 0.045, y, y + 0.16, -0.045, 0.045);
    for (let k = 0; k < 8; k++) { const s = Math.sin((k + 0.5) / 8 * Math.PI) * 0.3; kit.box('metal', k % 2 ? '#e8e4de' : '#c8403a', k * l / 8, (k + 1) * l / 8, 0.86 - s, 0.9 - s, -0.012, 0.012); }
  });
  // auto parcheggiate di muso verso l'ufficio
  const rotC = Math.atan2(-PO_N[0], PO_N[1]);
  for (const [x, d, c] of [[-0.6, -5.2, '#e8e8e4'], [4.6, -5.4, '#3a3f46'], [8.0, -5.2, '#2b3a52']]) {
    const [px, py] = poAt(x, d), m = makeCarModel(c);
    m.position.set(px, 0, -py); m.rotation.y = rotC; addStaticCar(m); block(px, py, 0.95, 2.1, rotC, 1.4);
  }
}

const VR_ROOF = { roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 };
const VR_STATION = 367672921;
const VR_CLAIM = [VR_STATION, ST_SHELTER2, 367675906, 367670540, 367672846, 367670552, 367670553, 367670301];
const VR_SPECS = {
  367675184: { h: 9.5, floors: 3, groundH: 3.0, ground: 'garage', garage: '#b9b4a8', garages: 3, wall: '#f2f0ea', trim: '#e2ddd2', shutter: '#d98a6a', shutterType: 'roller', balconies: true, railCol: '#6a6a66', ...VR_ROOF, chimneys: 2 },
  367674800: { h: 8.6, floors: 2, groundH: 3.2, wall: '#efece4', trim: '#f4f0e6', shutter: '#2f5a3a', shutterType: 'wood', longBalcony: [1], railCol: '#2a2a28', ...VR_ROOF, decorate: vrBrickUpper },
  367676040: { h: 7.4, floors: 2, wall: '#dcc6a4', trim: '#c9b28e', shutter: '#6a4a30', shutterType: 'roller', roof: 'flat' },
  367674148: { h: 10.0, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#d9b88c', trim: '#e6cfa8', shutter: '#8a6a4a', shutterType: 'wood', balcony: true, railCol: '#2a2a28', ...VR_ROOF, decorate: vrKebab },
  367671773: { h: 9.3, floors: 3, wall: '#d9b88c', trim: '#e6cfa8', shutter: '#8a6a4a', shutterType: 'wood', ...VR_ROOF },
  367671048: { h: 7.0, floors: 2, wall: '#cfe2cf', trim: '#eef4ee', shutter: '#3e6a46', shutterType: 'roller', ...VR_ROOF, roofCol: '#6a5a52' },
  367674839: { h: 7.2, floors: 2, wall: '#efede6', trim: '#e2ddd2', shutter: '#2f6a4a', shutterType: 'roller', longBalcony: [1], railCol: '#3a3a38', ...VR_ROOF },
  367675093: { h: 7.6, floors: 2, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#f4f2ec', trim: '#e6e2d8', shutter: '#2f8a5a', shutterType: 'roller', ...VR_ROOF, decorate: vrBakery },
  367675025: { h: 9.6, floors: 3, groundH: 3.0, wall: '#dccaa4', trim: '#e9dcc0', shutter: '#6a4a30', shutterType: 'wood', balcony: true, railCol: '#2a2a28', ...VR_ROOF },
  367671515: { h: 9.6, floors: 3, groundH: 3.0, wall: '#dccaa4', trim: '#e9dcc0', shutter: '#6a4a30', shutterType: 'wood', ...VR_ROOF },
  367675786: { h: 9.6, floors: 3, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#8a4a2a', shutterType: 'wood', balcony: true, railCol: '#2a2a28', ...VR_ROOF, decorate: vrBar },
  367669949: { h: 8.0, floors: 2, blank: true, wall: '#e9e9e4', trim: '#d9d9d4', roof: 'flat', decorate: vrFins },
  367675219: { h: 7.4, floors: 2, groundH: 3.6, wall: '#9fb6dc', trim: '#f2f2ee', shutter: '#5a5e62', shutterType: 'roller', roof: 'flat', decorate: vrOffice },
  367670225: { h: 9.4, floors: 3, groundH: 3.0, wall: '#e48a3e', trim: '#f0c8a0', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', ...VR_ROOF },
  367671506: { h: 8.6, floors: 2, groundH: 3.2, wall: '#ead27a', trim: '#f4e8c0', shutter: '#8a5a3a', shutterType: 'roller', longBalcony: [1], railCol: '#3a3a38', roof: 'gable', roofCol: '#8f5a46', eave: 1.0, pitch: 0.38 },
  367675906: { h: 13.0, floors: 4, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#d6cdbf', trim: '#e9e4da', shutter: '#7a6a5a', shutterType: 'roller', balconies: true, railCol: '#6a6a66', roof: 'flat' },
  367670540: { h: 10.0, floors: 3, groundH: 3.4, wall: '#e9e6e0', trim: '#bdb8ae', shutter: '#5a5e62', shutterType: 'roller', longBalcony: [1, 2], balconyDepth: 1.6, railCol: '#f2f2ee', roof: 'flat' },
  367672631: { h: 8.4, floors: 2, groundH: 3.2, wall: '#efede6', trim: '#e2ddd2', shutter: '#6a6a66', shutterType: 'wood', balcony: true, railCol: '#3a3a38', roof: 'hip', roofCol: '#6a6a6a', eave: 0.8, pitch: 0.36, chimneys: 1 },
  367672846: { h: 9.4, floors: 3, groundH: 3.2, wall: '#e6c48c', trim: '#f2e4c6', shutter: '#6a4a30', shutterType: 'wood', archDoor: true, ...VR_ROOF },
  367670334: { h: 8.9, floors: 3, wall: '#e3d3a8', trim: '#efe6cc', shutter: '#6a4a30', shutterType: 'wood', ...VR_ROOF },
  367675126: { h: 9.0, floors: 3, groundH: 2.8, wall: '#e3c48e', trim: '#efdcb8', shutter: '#6a4a30', shutterType: 'wood', ...VR_ROOF, roofCol: '#8a5a44', chimneys: 2 },
  367673517: { h: 8.5, floors: 3, groundH: 2.8, wall: '#c86a62', trim: '#f2e4dc', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#f2f2ee', ...VR_ROOF, decorate: vrBand('#f2e8dc', 5.9, 6.3) },
  367670560: { h: 9.0, floors: 3, groundH: 3.0, wall: '#f2f2ee', trim: '#2a5aa8', shutter: '#8a6a4a', shutterType: 'roller', grates: true, roof: 'flat', decorate: vrBlueTrim },
  367673159: { h: 10.3, floors: 3, groundH: 3.0, wall: '#ecd86a', trim: '#f4ecc0', shutter: '#3a5aa8', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...VR_ROOF, eave: 1.0, decorate: vrBand('#c0508a', 0, 3.0) },
  367670283: { h: 10.1, floors: 3, groundH: 3.0, wall: '#ecd86a', trim: '#f4ecc0', shutter: '#3a5aa8', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...VR_ROOF, eave: 1.0, decorate: vrBand('#c0508a', 0, 3.0) },
  367669909: { h: 7.0, floors: 2, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#e8b06a', trim: '#f2dcc0', shutter: '#6a4a30', shutterType: 'roller', ...VR_ROOF },
  367675542: { h: 7.4, floors: 2, wall: '#ead27a', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', ...VR_ROOF },
};
const VR_CUSTOM = {
  [VR_STATION]: fontanivaStation,
  [ST_SHELTER2]: () => {}, // pensilina del secondo marciapiede, costruita con la stazione
  [FORNACE_N]: fornace,
  [FORNACE_S]: fornace,
  [POSTA]: postOffice,
  367670326: muralShed({ roof: 'blue' }),
  367673020: muralShed({ roof: 'tile', wall: '#cfdcea' }),
  367670301: muralShed({ roof: 'blue', wall: '#eef0f2' }),
  367670552: muralShed({ roof: 'blue', wall: '#e9eef2' }),
  367670553: muralShed({ roof: 'blue' }),
};

// ================================================================ via Marconi est (da via Verdi al confine), riferimento Street View
function meSuper(kit, d) { // discount: fascia blu, pilastri d'angolo in mattoni, strisce bianche e blu (s 240-290)
  const { L, ctx, F } = d, H = 6.5;
  kit.box('matte', '#2a4fa0', -0.1, L + 0.1, H - 1.3, H + 0.2, 0, 0.35);
  for (const x of [0, L]) kit.box('brick', '#ffffff', x - 0.5, x + 0.5, 0, H + 0.3, -0.1, 0.4);
  for (let y = 0.7; y < H - 1.6; y += 0.9) kit.box('matte', '#2a4fa0', 0.5, L - 0.5, y, y + 0.32, 0, 0.04);
  const c = L * 0.3;
  kit.box('glass', '#3a4650', c - 3, c + 3, 0, 3.2, 0.04, 0.1);
  kit.box('matte', '#f4f4f0', c - 3.6, c + 3.6, 3.2, 3.55, 0, 1.8);
  ctx.sign(F, L * 0.58, H - 0.6, 0.37, Math.min(9, L * 0.5), 0.9, 'SUPERMERCATO', { bg: '#2a4fa0', fg: '#f4f4f0', font: 'bold 80px Arial' });
  ctx.sign(F, L * 0.82, 2.2, 0.06, 2.6, 1.0, 'PREZZI BASSI', { bg: '#f2d23a', fg: '#c8202a', font: 'bold 64px Arial' });
}
function meGasShop(kit, d) { // negozio del distributore con la tenda rossa
  const { L, ctx, F } = d;
  kit.box('glass', '#3a4650', L * 0.2, L * 0.8, 0.1, 2.6, 0.02, 0.06);
  const g = new THREE.BoxGeometry(L * 0.7, 0.05, 1.4); g.rotateX(0.3); g.translate(L / 2, 2.95, 0.65); kit.add('matte', g, '#c8202a');
  kit.box('matte', '#c8202a', -0.05, L + 0.05, 3.6, 4.2, 0, 0.12);
  ctx.sign(F, L / 2, 3.9, 0.13, Math.min(3, L * 0.5), 0.45, 'BAR', { bg: '#c8202a', fg: '#f4f4f0', font: 'bold 70px Arial' });
}
function meDealer(kit, d) { // salone delle auto: vetrata a tutta altezza (s 300-320)
  const { L, ctx, F } = d, n = Math.max(1, Math.round((L - 0.8) / 2.5));
  kit.box('glass', '#2f3a44', 0.4, L - 0.4, 0.1, 5.2, 0.02, 0.08);
  for (let i = 0; i <= n; i++) { const x = 0.4 + (L - 0.8) * i / n; kit.box('metal', '#c9ccd0', x - 0.06, x + 0.06, 0, 5.2, 0.06, 0.14); }
  kit.box('matte', '#d9dce0', -0.1, L + 0.1, 5.2, 6.6, 0, 0.2);
  ctx.sign(F, L / 2, 5.9, 0.21, Math.min(5, L * 0.6), 0.8, 'AUTO', { bg: '#1d3f8a', fg: '#f4f4f0', font: 'bold 80px Arial' });
}
const ME_ROOF = { roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 };
const ME_SHOPS = { h: 8.0, floors: 2, groundH: 3.8, ground: 'shops', trim: '#f4f0e8', shutter: '#6a6a66', shutterType: 'roller', ...ME_ROOF };
const ME_SPECS = {
  367672950: { h: 7.6, floors: 2, wall: '#f2efe8', trim: '#e9e4da', shutter: '#8a6a4a', shutterType: 'roller', balcony: true, railCol: '#f2f2ee', ...ME_ROOF },
  367673856: { h: 7.0, floors: 2, wall: '#f4f4f0', trim: '#d9d9d4', shutter: '#5a5e62', shutterType: 'roller', roof: 'flat' },
  367674992: { h: 7.4, floors: 2, groundH: 3.0, blank: true, wall: '#d8d2c6', trim: '#bdb9b0', roof: 'flat', decorate: gxRawFrame },
  367675471: { h: 4.2, floors: 1, groundH: 4.2, blank: true, wall: '#f2f2ee', trim: '#c8202a', roof: 'flat', decorate: meGasShop },
  367670557: { h: 6.5, floors: 1, groundH: 6.5, blank: true, wall: '#f4f4f0', trim: '#2a4fa0', roof: 'flat', decorate: meSuper },
  367671666: { ...ME_SHOPS, wall: '#ece6da' },
  367675970: { ...ME_SHOPS, wall: '#e9dcc4' },
  367674264: { ...ME_SHOPS, wall: '#f0ece4', floors: 3, h: 10 },
  367674219: { h: 6.6, floors: 1, groundH: 6.6, blank: true, wall: '#e9eaec', roof: 'flat', decorate: meDealer },
  1421123465: { h: 10.5, floors: 3, groundH: 3.2, wall: '#f4f4f0', trim: '#e4e2dc', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], balconyDepth: 1.4, railCol: '#5a3a26', ...ME_ROOF, roofCol: '#8a5a44' },
};

// ================================================================ via Maglio, via Fratta e via Brenta (da via Roma verso il fiume), riferimento Street View
function mbBarn(kit, d) { // fienile rustico: arcate tamponate, oculo, edera (s 85)
  const { L, rand } = d;
  for (let x = 1.8; x < L - 1; x += 3.6) { archBay(kit, 'brick', '#ffffff', x - 1.2, x + 1.2, 2.6, 3.6, 0, 0.08); kit.box('dark', '#3a2e26', x - 1.1, x + 1.1, 0, 2.6, 0.02, 0.05); }
  kit.disk('brick', '#ffffff', L / 2, 6.6, 0.75, 0, 0.04, 20);
  kit.disk('dark', '#2a2622', L / 2, 6.6, 0.55, 0.01, 0.06, 20);
  for (let i = 0; i < 70; i++) { const x = L * 0.6 + rand() * L * 0.4, y = rand() * (6.5 - (x - L * 0.6) * 0.3); const b = new THREE.IcosahedronGeometry(0.15 + rand() * 0.13, 0); b.scale(1, 1, 0.4); b.translate(x, y, 0.08); kit.add('leaf', b, ['#3f6b2e', '#4a7a34', '#35602a'][i % 3]); } // edera
}
function mbForSale(kit, d) { // casa rustica in vendita (s 100)
  d.ctx.sign(d.F, d.L * 0.3, 1.9, 0.06, 1.2, 0.6, 'VENDESI', { bg: '#f2f2ee', fg: '#c8202a', font: 'bold 60px Arial' });
}
function mbGlassBlock(kit, d) { // laboratorio lilla con le finestre in vetrocemento (s 140-160)
  const { L } = d;
  for (let x = 1.5; x < L - 2.5; x += 4) {
    kit.box('glass', '#cfd9dc', x, x + 2.2, 1.0, 2.6, 0.01, 0.05);
    for (let k = 1; k < 6; k++) kit.box('matte', '#e4e4e0', x + k * 0.366 - 0.02, x + k * 0.366 + 0.02, 1.0, 2.6, 0.05, 0.06);
    for (let k = 1; k < 4; k++) kit.box('matte', '#e4e4e0', x, x + 2.2, 1.0 + k * 0.4 - 0.02, 1.0 + k * 0.4 + 0.02, 0.05, 0.06);
  }
  kit.box('matte', '#e9e4ee', -0.05, L + 0.05, 5.6, 6.0, 0, 0.15);
}
function mbFanWindow(kit, d) { // casa liberty: lunetta a ventaglio sopra la porta (s 600)
  const c = d.L / 2;
  kit.halfDisk('matte', '#f6efe0', c, 2.55, 0.95, 0, 0.06);
  kit.halfDisk('glass', '#3a4650', c, 2.55, 0.78, 0.04, 0.09);
  for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6, g = new THREE.BoxGeometry(0.03, 0.78, 0.02); g.translate(0, 0.39, 0); g.rotateZ(Math.PI / 2 - a); g.translate(c, 2.55, 0.1); kit.add('matte', g, '#f6efe0'); }
}
function mbAwnings(kit, d) { // condominio giallo con le tende verdi alle finestre (s 1080-1100)
  const { L, groundH, floorH, n, m0, spacing } = d;
  for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(1.4, 0.04, 0.9); g.rotateX(0.5); g.translate(m0 + i * spacing, (f ? groundH + (f - 1) * floorH : 0) + 2.75, 0.42); kit.add('matte', g, ['#3e7a5a', '#4a8a66'][f % 2]);
  }
  void L;
}
function mbQuoins(kit, d) { // villette a schiera con gli spigoli in mattoni a vista (s 2150-2180)
  for (const x of [0.25, d.L - 0.25]) for (let y = 0; y < d.groundH + d.floorH; y += 0.5) { const w = (y / 0.5) % 2 ? 0.25 : 0.4; kit.box('brick', '#ffffff', x - w, x + w, y + 0.02, y + 0.46, 0, 0.04); }
}
function mbMarble(kit, d) { // laboratorio del marmista
  const { L, ctx, F } = d;
  kit.box('dark', '#3a3a38', L * 0.3, L * 0.3 + 4, 0, 4.2, 0.02, 0.06);
  ctx.sign(F, L * 0.65, 4.8, 0.05, Math.min(5, L * 0.5), 0.8, 'MARMI', { bg: '#f2f0ea', fg: '#2a2a28', font: 'bold 80px Georgia' });
}
function extrudePoly(kit, poly, h, mat, color) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  kit.base = new THREE.Matrix4(); kit.add(mat, g, color);
}
function roadEdge(ctx, poly) { // lato del poligono più vicino a una strada
  let best = null;
  for (const e of edgesOf(poly)) { if (e.len < 2) continue; e.road = ctx.roadDist(e.mid[0] + e.N[0] * 3, e.mid[1] + e.N[1] * 3); if (!best || e.road - e.len * 0.1 < best.road - best.len * 0.1) best = e; }
  return best;
}
function churchFront(kit, F, L, H, wall, { oculus = true, bell = false } = {}) { // facciata a capanna col timpano, portale e oculo
  const P = Math.min(3.2, L * 0.32);
  kit.box('plaster', wall, 0, L, 0, H, -0.3, 0.05);
  kit.prism('plaster', wall, [[-0.1, H], [L + 0.1, H], [L / 2, H + P]], -0.3, 0.12);
  kit.prism('matte', '#d9ccb0', [[-0.25, H - 0.05], [L + 0.25, H - 0.05], [L + 0.25, H + 0.2], [L / 2, H + P + 0.3], [-0.25, H + 0.2]], 0.05, 0.18);
  for (const x of [0.3, L - 0.3]) kit.box('matte', '#e2d6bc', x - 0.3, x + 0.3, 0, H, 0, 0.14); // lesene
  const c = L / 2;
  kit.box('dark', '#4a3626', c - 0.8, c + 0.8, 0, 2.7, 0.05, 0.08);
  archBay(kit, 'matte', '#d9ccb0', c - 0.95, c + 0.95, 2.7, 3.6, 0.05, 0.16);
  kit.box('matte', '#d9ccb0', c - 1.15, c + 1.15, 0, 0.25, 0, 0.5); // gradino
  if (oculus) { kit.disk('matte', '#d9ccb0', c, H - 1.2, 0.75, 0.05, 0.14, 24); kit.disk('glass', '#3a3430', c, H - 1.2, 0.55, 0.1, 0.17, 24); }
  if (bell) { // campaniletto a vela
    const y = H + P - 0.3;
    kit.box('plaster', wall, c - 0.8, c + 0.8, y, y + 2.0, -0.25, 0.05);
    kit.box('dark', '#2a2622', c - 0.4, c + 0.4, y + 0.4, y + 1.4, -0.26, 0.06);
    kit.prism('plaster', wall, [[c - 0.95, y + 2.0], [c + 0.95, y + 2.0], [c, y + 2.6]], -0.25, 0.05);
    const b = new THREE.CylinderGeometry(0.12, 0.28, 0.5, 10); b.translate(c, y + 0.95, -0.1); kit.add('metal', b, '#7a5a2a');
  }
  void F;
}
function mbOratory(kit, bd, ctx) { // oratorio campestre col campaniletto a vela (s 700)
  const poly = bd.poly.map(W), H = 7.2, wall = '#efe4cc';
  extrudePoly(kit, poly, H, 'plaster', wall);
  hipRoof(kit, 'roof', '#8f5a46', obb(poly), H, { eave: 0.4, pitch: 0.42, gable: true, gableMat: 'plaster', gableColor: wall }); kit.base = new THREE.Matrix4();
  const e = roadEdge(ctx, poly); const F = facadeFrame(e.A, e.B, e.N); kit.base = F.M;
  churchFront(kit, F, F.len, H, wall, { bell: true });
  kit.base = new THREE.Matrix4();
  bd.h = H + 6; if (bd.collider) bd.collider.height = bd.h;
}
function mbChurch(kit, bd, ctx) { // chiesa di Fratta: corpo a capanna con le finestre ad arco (s 1150)
  const poly = bd.poly.map(W), H = 9, wall = '#ece2cc';
  extrudePoly(kit, poly, H, 'plaster', wall);
  const top = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(top, { depth: 0.35, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, H, 0); kit.add('roof', g, '#8f5a46');
  for (const e of edgesOf(poly)) {
    if (e.len < 4) continue;
    const F = facadeFrame(e.A, e.B, e.N); kit.base = F.M;
    kit.box('matte', '#d9ccb0', -0.05, F.len + 0.05, H - 0.5, H + 0.1, 0, 0.25);
    for (let x = 2; x < F.len - 1.5; x += 3.5) { kit.box('glass', '#3a3430', x - 0.45, x + 0.45, 3.2, 6.0, 0.01, 0.05); kit.halfDisk('glass', '#3a3430', x, 6.0, 0.45, 0.01, 0.05, 12); }
  }
  const e = roadEdge(ctx, poly); const F = facadeFrame(e.A, e.B, e.N); kit.base = F.M;
  churchFront(kit, F, Math.min(F.len, 14), H, wall);
  kit.base = new THREE.Matrix4();
  bd.h = H + 3; if (bd.collider) bd.collider.height = bd.h;
}
function mbTower(kit, bd) { // campanile con la cella campanaria aperta e la cuspide
  const poly = bd.poly.map(W), ob = obb(poly), a = Math.max(ob.L, ob.W) / 2, H = 18, wall = '#ece2cc';
  kit.base = ob.M;
  kit.box('plaster', wall, -a, a, 0, H - 4, -a, a);
  for (const y of [0, 6, H - 4]) kit.box('matte', '#d9ccb0', -a - 0.12, a + 0.12, y, y + 0.35, -a - 0.12, a + 0.12);
  kit.box('dark', '#2a2622', -a + 0.5, a - 0.5, H - 4, H - 0.6, -a + 0.5, a - 0.5);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.box('plaster', wall, x * a - 0.4, x * a + 0.4, H - 4, H - 0.6, z * a - 0.4, z * a + 0.4);
  kit.box('matte', '#d9ccb0', -a - 0.15, a + 0.15, H - 0.6, H, -a - 0.15, a + 0.15);
  const b = new THREE.CylinderGeometry(0.3, 0.6, 0.9, 12); b.translate(0, H - 2.3, 0); kit.add('metal', b, '#7a5a2a');
  const cu = new THREE.ConeGeometry(a * 1.42, 4.5, 4); cu.rotateY(Math.PI / 4); cu.translate(0, H + 2.25, 0); kit.add('roof', cu, '#8a5a44');
  kit.box('metal', '#5a5a58', -0.04, 0.04, H + 4.4, H + 6, -0.04, 0.04); kit.box('metal', '#5a5a58', -0.35, 0.35, H + 5.3, H + 5.38, -0.04, 0.04);
  kit.disk('matte', '#efe9dc', 0, H - 5.8, 0.75, a, a + 0.04, 20); // quadrante fermo
  kit.box('dark', '#2a2622', -0.03, 0.03, H - 5.8, H - 5.25, a + 0.04, a + 0.06);
  kit.box('dark', '#2a2622', -0.03, 0.4, H - 5.83, H - 5.77, a + 0.04, a + 0.06);
  kit.base = new THREE.Matrix4();
  bd.h = H + 6; if (bd.collider) bd.collider.height = bd.h;
}
function greenhouse(kit, bd) { // serre a tunnel col telo opaco (s 246)
  const ob = obb(bd.poly.map(W)), n = Math.max(1, Math.round(ob.W / 8)), w = ob.W / n, rr = w / 2 - 0.15;
  kit.base = ob.M;
  for (let i = 0; i < n; i++) {
    const z = -ob.W / 2 + w * (i + 0.5);
    const g = new THREE.CylinderGeometry(rr, rr, ob.L, 16, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.75, 1); g.translate(0, 0.6, z); kit.add('glass', g, '#dfe6e2');
    for (let x = -ob.L / 2; x <= ob.L / 2 + 0.01; x += 4) { const t = new THREE.TorusGeometry(rr, 0.04, 4, 16, Math.PI); t.rotateY(Math.PI / 2); t.scale(1, 0.75, 1); t.translate(x, 0.6, z); kit.add('metal', t, '#9aa0a5'); }
    kit.box('glass', '#dfe6e2', -ob.L / 2, -ob.L / 2 + 0.02, 0, 0.6, z - rr, z + rr);
  }
  kit.base = new THREE.Matrix4();
  bd.h = 0.6 + rr * 0.75; if (bd.collider) bd.collider.height = bd.h;
}
function concreteShed(kit, bd) { // capannone in pannelli di cemento coi pilastri blu e la tettoia (s 1540-1600)
  const poly = bd.poly.map(W), H = 8.3;
  extrudePoly(kit, poly, H, 'matte', '#c9c5bb');
  for (const e of edgesOf(poly)) {
    if (e.len < 4) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    for (let x = 0.3; x < L; x += 6) kit.box('matte', '#2a5aa8', x - 0.2, x + 0.2, 0, H, 0, 0.2);
    for (let x = 1; x < L - 3; x += 6) kit.box('glass', '#5a6a74', x, x + 4.6, H - 2.4, H - 1.2, 0.01, 0.05);
    for (let x = 0.3; x < L - 2; x += 3) kit.box('dark', '#9a968e', x, x + 0.04, 0, H - 2.6, 0.01, 0.03); // giunti dei pannelli
    kit.box('matte', '#d9d6ce', -0.1, L + 0.1, H - 0.4, H + 0.2, -0.1, 0.3);
    if (L > 25) { kit.box('dark', '#2a2a28', L * 0.4, L * 0.4 + 5, 0, 5, 0.01, 0.05); kit.box('metal', '#9aa0a5', L * 0.4 - 1.5, L * 0.4 + 6.5, 5.6, 5.8, 0, 4); }
  }
  kit.base = new THREE.Matrix4();
  bd.h = H + 0.4; if (bd.collider) bd.collider.height = bd.h;
}
const MB_ROOF = { roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 };
const MB_SPECS = {
  // via Maglio
  367673353: { h: 9.8, floors: 2, groundH: 4.5, blank: true, wall: '#d6c3a0', trim: '#c9b48e', roof: 'gable', roofCol: '#8a5a44', eave: 0.6, pitch: 0.42, decorate: mbBarn },
  367675944: { h: 9.5, floors: 3, groundH: 3.0, wall: '#e2d2b0', trim: '#efe4cc', shutter: '#3e6a46', shutterType: 'wood', closed: 0.6, ...MB_ROOF, chimneys: 1, decorate: mbForSale },
  367675820: { h: 9.5, floors: 3, groundH: 3.0, wall: '#c3b2d2', trim: '#e9e4ee', shutter: '#6a6a70', shutterType: 'roller', longBalcony: [1, 2], railCol: '#8d9298', ...MB_ROOF },
  367674131: { h: 7.7, floors: 2, wall: '#bfb6a4', trim: '#cfc7b6', shutter: '#5a4a3a', shutterType: 'wood', closed: 0.8, roof: 'gable', roofCol: '#7e5e4c', eave: 0.4, pitch: 0.42, decorate: boardedFront },
  367676269: { h: 7.0, floors: 2, wall: '#9ea2a4', trim: '#e9e9e6', shutter: '#3a3e42', shutterType: 'roller', roof: 'flat' },
  367672419: { h: 6.0, floors: 1, groundH: 6.0, blank: true, wall: '#c9b8d6', trim: '#e9e4ee', roof: 'flat', decorate: mbGlassBlock },
  367671961: { h: 9.5, floors: 3, groundH: 3.0, wall: '#efe9dc', trim: '#e2dccf', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...MB_ROOF },
  367675079: { h: 7.6, floors: 2, wall: '#d6c48a', trim: '#b9b4a8', shutter: '#5a4a3a', closed: 0.7, roof: 'gable', roofCol: '#7e5e4c', eave: 0.5, pitch: 0.4, decorate: boardedFront },
  367673112: { h: 7.4, floors: 2, wall: '#f0ece4', trim: '#e2ddd2', shutter: '#2f5a3a', shutterType: 'wood', ...MB_ROOF },
  367671541: { h: 2.9, floors: 1, groundH: 2.9, blank: true, wall: '#b9b5ac', trim: '#a9a59c', roof: 'flat' },
  367674132: { h: 9.5, floors: 2, groundH: 4.2, ground: 'portico', arches: true, wall: '#e8b4a0', trim: '#f2e4d8', shutter: '#6a4a30', shutterType: 'wood', ...MB_ROOF, roofCol: '#8f5a46' },
  367670966: { h: 8.2, floors: 2, groundH: 3.6, wall: '#efe2c8', trim: '#f6efe0', shutter: '#4a6a4a', shutterType: 'wood', archDoor: true, balcony: true, railCol: '#2a2a28', ...MB_ROOF, decorate: mbFanWindow },
  367673357: { h: 9.6, floors: 3, groundH: 3.0, wall: '#f0c09a', trim: '#f6e4d2', shutter: '#6a4a30', shutterType: 'wood', balcony: true, railCol: '#2a2a28', ...MB_ROOF },
  367675423: { h: 6.5, floors: 1, groundH: 6.5, blank: true, wall: '#d9d4c8', trim: '#c9c2b4', roof: 'flat', decorate: mbMarble },
  // via Fratta
  367670410: { h: 8.7, floors: 2, groundH: 3.4, wall: '#b8644a', trim: '#e9dcc8', shutter: '#e9e4da', shutterType: 'roller', ...MB_ROOF },
  367670352: { h: 8.5, floors: 2, groundH: 3.2, wall: '#f2ece0', trim: '#e2dccf', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', ...MB_ROOF },
  367674146: { h: 10.3, floors: 3, groundH: 3.0, wall: '#ecd27a', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', balconies: true, railCol: '#3a3a38', ...MB_ROOF, decorate: mbAwnings },
  367670304: { h: 9.5, floors: 3, groundH: 3.0, wall: '#f0c4a4', trim: '#f6e6d6', shutter: '#6a4a30', shutterType: 'wood', archDoor: true, ...MB_ROOF },
  367670298: { h: 9.4, floors: 3, groundH: 3.0, ground: 'garage', garage: '#6a4a30', garages: 2, wall: '#e8b0a4', trim: '#f2e2dc', shutter: '#2f5a3a', shutterType: 'wood', ...MB_ROOF },
  367673368: { h: 9.0, floors: 2, groundH: 3.6, ground: 'portico', wall: '#f0c09a', trim: '#f6efe4', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#8d9298', ...MB_ROOF },
  367675736: { h: 9.9, floors: 3, wall: '#f0c8a8', trim: '#f6e8da', shutter: '#6a4a30', shutterType: 'wood', ...MB_ROOF, eave: 1.0 },
  367670480: { h: 7.6, floors: 2, wall: '#ecd88a', trim: '#f4ecc8', shutter: '#3a3e42', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a44', eave: 1.2, pitch: 0.22 },
  367675545: { h: 9.3, floors: 3, groundH: 2.8, ground: 'garage', garage: '#8a6440', garages: 2, wall: '#ead8c0', trim: '#f2e8da', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', ...MB_ROOF },
  367675735: { h: 4.6, floors: 1, groundH: 4.6, blank: true, wall: '#d8d2c4', trim: '#c9c2b4', roof: 'flat' },
  367673659: { h: 9.6, floors: 3, groundH: 3.0, wall: '#ebbfae', trim: '#f2e4da', shutter: '#2f5a3a', shutterType: 'wood', roof: 'flat' },
  // via Brenta
  367671390: { h: 7.6, floors: 2, groundH: 3.0, wall: '#eccfc8', trim: '#f2e8e4', shutter: '#8a3a2a', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...MB_ROOF },
  367670123: { h: 4.2, floors: 1, wall: '#efebe2', trim: '#e2ddd2', shutter: '#8a5a3a', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a44', eave: 0.9, pitch: 0.3 },
  367674591: { h: 4.4, floors: 1, wall: '#f2efe8', trim: '#e2ddd2', shutter: '#8a5a3a', shutterType: 'roller', roof: 'hip', roofCol: '#a3644a', eave: 0.8, pitch: 0.3 },
  367675972: { h: 7.8, floors: 2, wall: '#f2efe8', trim: '#e9e4da', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...MB_ROOF, chimneys: 1 },
  367672052: { h: 8.0, floors: 2, groundH: 3.0, wall: '#e8cf7a', trim: '#f2e6c0', shutter: '#2f6a4a', shutterType: 'roller', longBalcony: [1], railCol: '#2a2a28', ...MB_ROOF },
  367672732: { h: 8.6, floors: 2, groundH: 3.6, ground: 'portico', arches: true, wall: '#ecd8a0', trim: '#f4ecd2', shutter: '#4a6a4a', shutterType: 'wood', ...MB_ROOF, chimneys: 2 },
  367674595: { h: 7.0, floors: 2, wall: '#c9c6bc', trim: '#b9b5ac', shutter: '#9a3a2a', shutterType: 'roller', grates: true, roof: 'gable', roofCol: '#7e5e4c', eave: 0.5, pitch: 0.4 },
  367670882: { h: 7.8, floors: 2, wall: '#efe9dc', trim: '#e2dccf', shutter: '#8a3a2a', shutterType: 'roller', ...MB_ROOF, chimneys: 1 },
  367673213: { h: 8.0, floors: 2, wall: '#f2f0ea', trim: '#e6e2d8', shutter: '#2f5a3a', shutterType: 'wood', ...MB_ROOF, roofCol: '#6a6a6a', pitch: 0.36 },
  367671833: { h: 7.4, floors: 2, wall: '#f0c09a', trim: '#f6e4d2', shutter: '#2f5a3a', shutterType: 'wood', ...MB_ROOF },
  367675192: { h: 7.0, floors: 2, groundH: 3.0, wall: '#efe4c8', trim: '#f2ead8', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...MB_ROOF, decorate: mbQuoins },
};
const MB_CHURCH = 367670574, MB_TOWER = 367675179, MB_ORATORY = 367675679, MB_SHED = 367670109;
const MB_CUSTOM = { [MB_ORATORY]: mbOratory, [MB_CHURCH]: mbChurch, [MB_TOWER]: mbTower, 367672209: greenhouse, [MB_SHED]: concreteShed };

// ---------------------------------------------------------------- via Chiesa (oltre il centro) e via Manzoni: rilievo Street View
function decos(...fs) { return (kit, d) => { for (const f of fs) { f(kit, d); kit.base = d.F.M; } }; }
function chimneyBreast(kit, d) { // canna fumaria esterna sulla facciata, in mattoni intonacati (via Chiesa, s 328)
  const x = d.L * 0.82, H = d.groundH + d.floorH * 2 + 1.6;
  kit.box('plaster', '#e0bc56', x - 0.45, x + 0.45, 0, H - 1.2, 0, 0.4);
  kit.box('plaster', '#e0bc56', x - 0.32, x + 0.32, H - 1.2, H, 0.05, 0.35);
  kit.box('matte', '#8a5a44', x - 0.4, x + 0.4, H, H + 0.12, 0, 0.42);
}
function brickLattice(kit, d) { // fienile: grandi aperture a gelosia di mattoni sfalsati (via Chiesa, s 574 e 683)
  const { L, groundH, floorH } = d, y0 = groundH + 0.3, y1 = Math.min(groundH + floorH + 0.6, y0 + 2.4);
  for (let x = 1.2; x < L - 2.2; x += 3.6) {
    kit.box('dark', '#2a2622', x, x + 2.2, y0, y1, -0.01, 0.01);
    for (let yy = y0, k = 0; yy < y1 - 0.05; yy += 0.14, k++) for (let xx = x + (k % 2) * 0.13; xx < x + 2.1; xx += 0.26) kit.box('brick', '#ffffff', xx, xx + 0.14, yy, yy + 0.08, 0, 0.12);
  }
  kit.box('matte', '#7a5a44', L * 0.5 - 1.6, L * 0.5 + 1.6, 0, Math.min(3.2, groundH - 0.2), 0.01, 0.06); // portone di legno
}
function flowerSills(kit, d) { // vasi di gerani sui davanzali (via Chiesa, s 115)
  for (let i = 0; i < d.n; i++) {
    const x = d.m0 + i * d.spacing, y = d.groundH + 0.95;
    kit.box('matte', '#b85a3a', x - 0.45, x + 0.45, y - 0.02, y + 0.2, 0.1, 0.3);
    for (const dx of [-0.3, 0, 0.3]) { const f = new THREE.IcosahedronGeometry(0.16, 0); f.translate(x + dx, y + 0.32, 0.22); kit.add('leaf', f, (i + dx * 10) % 2 ? '#c0303a' : '#4f7a34'); }
  }
}
function portholes(kit, d) { // casetta gialla a un piano con gli oblò sulla facciata (via Manzoni, s 82)
  for (let x = 1.4; x < d.L - 1; x += 2.6) {
    kit.disk('matte', '#f4f0e6', x, 2.1, 0.42, 0, 0.06, 18);
    kit.disk('glass', '#4a5a66', x, 2.1, 0.32, 0.06, 0.08, 18);
  }
}
function grooves(kit, d) { // villa moderna bianca: scuretti orizzontali nell'intonaco e parapetto in vetro (via Manzoni, s 24)
  const { L, groundH, floorH } = d;
  for (let y = 0.6; y < groundH + floorH; y += 0.6) kit.box('dark', '#bdbab2', 0, L, y, y + 0.025, -0.01, 0.01);
  kit.box('matte', '#f6f6f2', -0.1, L + 0.1, groundH - 0.1, groundH + 0.12, 0, 1.4);
  kit.box('metal', '#9aa0a5', 0.2, L - 0.2, groundH + 0.12, groundH + 1.05, 1.32, 1.36);
}
function workshopFront(kit, d) { // laboratorio grigio: fascia vetrata alta e serranda (via Manzoni, s 50)
  const { L } = d;
  kit.box('dark', '#4a5560', 0.6, L - 0.6, 3.2, 4.2, 0.01, 0.04);
  for (let x = 0.6; x <= L - 0.6; x += 1.2) kit.box('metal', '#9aa0a5', x - 0.03, x + 0.03, 3.2, 4.2, 0.04, 0.07);
  kit.box('metal', '#a8aaa8', L * 0.3, L * 0.3 + 3.6, 0, 3.0, 0.01, 0.05);
  for (let y = 0.1; y < 3; y += 0.12) kit.box('dark', '#8a8c8a', L * 0.3, L * 0.3 + 3.6, y, y + 0.015, 0.05, 0.06);
}
const CH_ROOF = { roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.32 };
const CH_GABLE = { roof: 'gable', roofCol: '#8a5a44', eave: 0.5, pitch: 0.42 };
const CH_SPECS = {
  367675854: { h: 6.8, floors: 2, wall: '#d9cdb6', trim: '#c9bca4', shutter: '#5a4a3a', shutterType: 'wood', closed: 0.5, archDoor: true, pebbleBase: 0.9, ...CH_GABLE },
  367675174: { h: 6.5, floors: 2, wall: '#e4e2dc', trim: '#d2cfc6', shutter: '#6a4a30', shutterType: 'roller', door: '#a8acb0', ...CH_ROOF },
  367675372: { h: 9.3, floors: 3, groundH: 3.0, wall: '#e9e8c8', trim: '#f2f0dc', shutter: '#3e6a46', shutterType: 'wood', ...CH_ROOF },
  367675811: { h: 8.3, floors: 2, groundH: 3.4, wall: '#efd9a8', trim: '#f6ecd2', shutter: '#f2f0ea', shutterType: 'roller', ...CH_ROOF, decorate: flowerSills },
  367674383: { h: 9.2, floors: 3, groundH: 3.0, wall: '#e8a868', trim: '#f4dcc0', shutter: '#6a4a30', shutterType: 'wood', balcony: true, railCol: '#2a2a28', ...CH_ROOF },
  367671141: { h: 10, floors: 3, groundH: 3.4, ground: 'shops', wall: '#ecd290', trim: '#f4e8c8', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a38', ...CH_ROOF },
  367673576: { h: 6.2, floors: 2, wall: '#cbbfa6', trim: '#b9ae98', shutter: '#3e5a3e', shutterType: 'wood', closed: 0.8, rustic: '#a89c86', ...CH_GABLE, decorate: oldHouse },
  367674967: { h: 8.5, floors: 2, groundH: 3.2, wall: '#e89a6a', trim: '#f4d8c4', shutter: '#3e6a46', shutterType: 'roller', plinth: '#b9b1a2', ...CH_ROOF },
  367675536: { h: 7.4, floors: 2, wall: '#e89a6a', trim: '#f4d8c4', shutter: '#3e6a46', shutterType: 'roller', plinth: '#b9b1a2', ...CH_ROOF },
  367673203: { h: 8.5, floors: 2, groundH: 3.4, wall: '#bfb29a', trim: '#a99c84', shutter: '#4a3e30', shutterType: 'wood', closed: 0.9, rustic: '#a89c86', ...CH_GABLE, roofCol: '#7a5a48', decorate: oldHouse },
  367674749: { h: 7.2, floors: 2, wall: '#b8684a', trim: '#e9dcc8', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...CH_ROOF },
  367675880: { h: 7.1, floors: 2, wall: '#ecd27a', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', plinth: '#b9b1a2', ...CH_ROOF },
  367676001: { h: 6.6, floors: 2, wall: '#efe2c4', trim: '#f6efe0', shutter: '#9a3a2a', shutterType: 'roller', ...CH_ROOF },
  367671472: { h: 6.7, floors: 2, wall: '#efe2c4', trim: '#f6efe0', shutter: '#9a3a2a', shutterType: 'roller', ...CH_ROOF },
  367672363: { h: 7.0, floors: 2, groundH: 3.2, wall: '#e8c45a', trim: '#f4e4b0', shutter: '#2f4a32', shutterType: 'wood', ...CH_ROOF, decorate: chimneyBreast },
  367675109: { h: 8.7, floors: 2, groundH: 3.4, wall: '#c8604a', trim: '#ecd8c8', shutter: '#e9e4da', shutterType: 'roller', ...CH_ROOF },
  367676233: { h: 9.5, floors: 3, groundH: 3.0, wall: '#eaa874', trim: '#f6e4d2', shutter: '#6a4a30', shutterType: 'roller', balconies: true, railCol: '#8d9298', ...CH_ROOF },
  367673073: { h: 8.2, floors: 2, groundH: 3.6, ground: 'portico', arches: true, wall: '#f4f2ec', trim: '#e6e2d8', shutter: '#6a4a30', shutterType: 'wood', ...CH_ROOF },
  367673116: { h: 6.6, floors: 2, wall: '#eebcb0', trim: '#f6e6e0', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  367674296: { h: 9.4, floors: 3, groundH: 2.9, wall: '#efe4c8', trim: '#f6efe0', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...CH_ROOF },
  367671342: { h: 7.4, floors: 2, groundH: 3.0, ground: 'garage', garage: '#d6d2c8', garages: 2, wall: '#f4f2ec', trim: '#e2ddd2', shutter: '#6a6a70', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', roof: 'flat' },
  367674037: { h: 4.2, floors: 1, wall: '#bcc6cc', trim: '#e9e9e6', shutter: '#3a3e42', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a44', eave: 1.0, pitch: 0.28 },
  367672731: { h: 9.6, floors: 3, groundH: 3.0, wall: '#d8b464', trim: '#efe0b8', shutter: '#5a4a3a', shutterType: 'wood', ...CH_ROOF },
  367675238: { h: 8.8, floors: 2, groundH: 4.4, blank: true, wall: '#c9b898', trim: '#b9a888', ...CH_GABLE, roofCol: '#7e5a46', decorate: brickLattice },
  367674735: { h: 7.5, floors: 2, groundH: 4.0, blank: true, wall: '#bfae90', trim: '#a99a80', ...CH_GABLE, roofCol: '#7e5a46', decorate: decos(brickLattice, oldHouse) },
  367671050: { h: 4.2, floors: 1, groundH: 4.2, blank: true, wall: '#bfae90', trim: '#a99a80', ...CH_GABLE, roofCol: '#7e5a46' },
  367675610: { h: 8.6, floors: 2, groundH: 3.4, wall: '#b9b6ae', trim: '#a8a59c', shutter: '#c87a7a', shutterType: 'roller', closed: 0.6, ...CH_GABLE, decorate: oldHouse },
  367672317: { h: 8.2, floors: 2, groundH: 3.0, wall: '#eebcae', trim: '#f6e4dc', shutter: '#6a4a30', shutterType: 'roller', balconies: true, railCol: '#2a2a28', ...CH_ROOF },
  367672427: { h: 9.4, floors: 3, groundH: 3.0, wall: '#e2cf86', trim: '#f2e8c4', shutter: '#9a3a2a', shutterType: 'wood', ...CH_ROOF },
};
const MZ_SPECS = {
  367671132: { h: 8.6, floors: 2, groundH: 3.2, wall: '#f4f2ec', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...CH_ROOF },
  367673090: { h: 7.0, floors: 2, groundH: 3.4, wall: '#f6f6f2', trim: '#e2e2dc', shutter: '#5a5e62', shutterType: 'roller', roof: 'flat', decorate: grooves },
  367676197: { h: 7.4, floors: 2, groundH: 3.2, wall: '#efe6d0', trim: '#f6efe0', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#f2f2ee', ...CH_ROOF },
  367675053: { h: 7.6, floors: 2, groundH: 3.4, ground: 'portico', arches: true, wall: '#ebbcb0', trim: '#f6e4de', shutter: '#6a4a30', shutterType: 'wood', roof: 'gable', roofCol: '#9a5c44', eave: 0.6, pitch: 0.5 },
  367675343: { h: 5.0, floors: 1, groundH: 5.0, blank: true, wall: '#b9bcbe', trim: '#a8abad', roof: 'flat', decorate: workshopFront },
  367674760: { h: 7.6, floors: 2, groundH: 3.2, wall: '#f2efe8', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, decorate: vrBrickUpper },
  367675605: { h: 6.6, floors: 2, wall: '#efe4c8', trim: '#f6efe0', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a28', ...CH_ROOF },
  367674120: { h: 4.2, floors: 1, wall: '#ecd27a', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, decorate: portholes },
  367671582: { h: 5.5, floors: 1, groundH: 5.5, blank: true, wall: '#c9c5bb', trim: '#b9b5ac', roof: 'flat' },
  367672019: { h: 6.6, floors: 2, groundH: 2.6, ground: 'garage', garage: '#6a4a3a', garages: 1, wall: '#f2f0ea', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], balconyDepth: 1.6, railCol: '#3a3a38', roof: 'hip', roofCol: '#9a5c44', eave: 1.2, pitch: 0.28 },
  367675778: { h: 8.4, floors: 2, groundH: 3.4, wall: '#bcb9b2', trim: '#a9a69e', shutter: '#9a3a2a', shutterType: 'roller', ...CH_GABLE, decorate: oldHouse },
  367673795: { h: 7.0, floors: 2, groundH: 3.0, wall: '#a9acac', top: '#a9acac', trim: '#e2ddd2', shutter: '#9a3a2a', shutterType: 'roller', balcony: true, railCol: '#d8d8d4', roof: 'hip', roofCol: '#7a6a5e', eave: 1.0, pitch: 0.28, plinth: '#e9e4d6' },
  367671550: { h: 7.6, floors: 2, wall: '#a8988a', trim: '#cfc4b8', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  367672180: { h: 7.1, floors: 2, wall: '#e2d4b8', trim: '#f2e8d6', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
};
// ---------------------------------------------------------------- laterali di via Chiesa (rilievo Street View 2025)
function winAwnings(cols, floors = [1]) { // tende a strisce sopra le finestre (via Combattenti, via del Donatore)
  return (kit, d) => {
    const { groundH, floorH, n, m0, spacing } = d;
    for (const f of floors) for (let i = 0; i < n; i++) {
      const y = (f ? groundH + (f - 1) * floorH : 0) + 2.7, x = m0 + i * spacing;
      for (let k = 0; k < 7; k++) {
        const g = new THREE.BoxGeometry(0.2, 0.04, 0.85); g.rotateX(0.5); g.translate(x - 0.6 + k * 0.2, y, 0.4);
        kit.add('matte', g, cols[k % cols.length]);
      }
    }
  };
}
function scaffold(kit, d) { // ponteggio di un cantiere di ristrutturazione (via del Donatore, s 60-85)
  const { L, groundH, floorH } = d, top = groundH + floorH * 2 + 1.2, col = '#9a5a3a';
  for (let x = 0.2; x <= L - 0.1; x += 1.8) for (const z of [0.35, 1.15]) kit.box('metal', col, x - 0.03, x + 0.03, 0, top, z - 0.03, z + 0.03);
  for (let y = groundH; y < top; y += floorH) {
    kit.box('matte', '#8f9296', 0.1, L - 0.1, y - 0.05, y, 0.3, 1.2);                       // tavole
    for (const yy of [y + 0.5, y + 1.0]) kit.box('metal', col, 0.1, L - 0.1, yy - 0.025, yy + 0.025, 1.12, 1.18); // parapetti
  }
}
function pergolaFront(kit, d) { // pergolato in legno sulla terrazza (via Combattenti, s 12 e 268)
  const { L, groundH } = d, x0 = L * 0.55, x1 = L - 0.3, y = groundH + 2.6;
  for (const x of [x0, x1]) kit.box('matte', '#6e4a30', x - 0.08, x + 0.08, groundH, y, 1.6, 1.76);
  for (let x = x0; x <= x1; x += 0.45) kit.box('matte', '#7a5436', x - 0.04, x + 0.04, y, y + 0.14, 0, 1.9);
  kit.box('matte', '#6e4a30', x0 - 0.1, x1 + 0.1, y - 0.16, y, 1.6, 1.76);
}
function vaultParapet(kit, d) { // capannone: parapetto a lunette sopra le campate a volta (via Combattenti, s 170-190)
  const { L, groundH } = d;
  for (let x = 1.9; x < L - 1.5; x += 3.8) {
    const sh = new THREE.Shape(); sh.absarc(0, 0, 1.8, 0, Math.PI, false); sh.lineTo(1.8, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 10 }); g.scale(1, 0.45, 1); g.translate(x, groundH, -0.2);
    kit.add('plaster', g, '#c9c5bb');
  }
  kit.box('dark', '#3a3e42', L * 0.4, L * 0.4 + 1.6, 2.2, 3.4, 0.01, 0.03); // finestra a griglia
}
const EU_GARAGE = { h: 2.8, floors: 1, groundH: 2.8, ground: 'garage', garage: '#b8b8b2', garages: 1, wall: '#d8d4ca', trim: '#c4c0b6', roof: 'flat' };
const SV_SPECS = {
  // via Combattenti
  367675246: { h: 7.2, floors: 2, wall: '#d98a72', trim: '#f0d8cc', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#8a5040', eave: 1.0, pitch: 0.4, balcony: true, railCol: '#3a3a38' },
  367676088: { mainDir: [-1, 0], h: 7.4, floors: 2, groundH: 3.2, wall: '#e8925a', trim: '#f4d8b8', shutter: '#4a6a4a', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6660', balcony: true, railCol: '#2a2a28', decorate: decos(outerStair('#2a2a28'), winAwnings(['#3e7a5a', '#e9e6dc'], [0, 1])) },
  367673327: { h: 4.2, floors: 1, wall: '#efede6', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#5e5a56', eave: 0.6, pitch: 0.3 },
  367673545: { h: 4.4, floors: 1, wall: '#ece6da', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#5e5a56', eave: 0.6, pitch: 0.3 },
  367675994: { h: 6.8, floors: 2, wall: '#ece2a8', trim: '#f4eed6', shutter: '#7a4a30', shutterType: 'roller', ...CH_ROOF },
  367674737: { h: 6.6, floors: 2, wall: '#c98d68', trim: '#e9dccb', shutter: '#9a5a3a', shutterType: 'roller', roof: 'gable', roofCol: '#8a5a44', eave: 0.8, pitch: 0.35 },
  367675151: { h: 7.0, floors: 2, wall: '#f0ebe2', trim: '#f6f2ea', shutter: '#8a3a2a', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#2a2a28', decorate: decos(mbQuoins, outerStair('#2a2a28'), winAwnings(['#b8463a', '#efe9de'])) },
  367670904: { h: 7.4, floors: 2, groundH: 3.0, wall: '#a8503e', trim: '#f2f0ea', shutter: '#e9e6de', shutterType: 'roller', roof: 'hip', roofCol: '#3e4246', eave: 0.4, pitch: 0.18, longBalcony: [1], railCol: '#2a2a28' },
  367675522: { h: 7.6, floors: 2, groundH: 3.2, wall: '#e2bf78', trim: '#f2e6c8', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#d6cfc0', eave: 1.6, pitch: 0.12, longBalcony: [1], railCol: '#2a2a28', decorate: mgBrickHouse },
  367675664: { h: 6.6, floors: 2, wall: '#e9e2d2', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#3a3a38', decorate: awningFront('#8a6a4a') },
  367675177: { h: 5.6, floors: 1, groundH: 5.6, blank: true, wall: '#c4c0b6', trim: '#aeaaa0', roof: 'flat', decorate: vaultParapet },
  367672059: { h: 4.2, floors: 1, groundH: 4.2, blank: true, wall: '#c4c0b6', trim: '#aeaaa0', roof: 'flat' },
  // via Vittorio Veneto
  367672285: { h: 4.6, floors: 1, groundH: 4.6, blank: true, wall: '#bdb8ae', trim: '#a9a49a', roof: 'gable', roofCol: '#8a4a3a', eave: 0.3, pitch: 0.25 },
  // via del Donatore
  367674141: { h: 7.5, floors: 2, groundH: 4.0, blank: true, wall: '#b8a98c', trim: '#a8987a', ...CH_GABLE, roofCol: '#7e5a46', decorate: oldHouse },
  367672873: { h: 9.0, floors: 3, groundH: 3.0, wall: '#ecebe6', trim: '#dedad2', shutter: '#3e7a52', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64', longBalcony: [1], railCol: '#2a2a28', decorate: winAwnings(['#5a5e62']) },
  367670712: { h: 9.2, floors: 3, groundH: 3.0, wall: '#f2f2ee', trim: '#e6e6e2', shutter: '#c9c9c4', shutterType: 'roller', roof: 'flat', longBalcony: [1, 2], railCol: '#f2f2ee' },
  367671628: { h: 7.4, floors: 2, wall: '#e9e6de', trim: '#f2efe8', shutter: '#3e7a52', shutterType: 'roller', roof: 'hip', roofCol: '#6e6a64', eave: 1.4, pitch: 0.15, balcony: true, railCol: '#2a2a28' },
  367671561: { h: 9.2, floors: 3, groundH: 3.0, wall: '#b9bab6', trim: '#a9aaa6', shutter: '#5a5e62', shutterType: 'roller', ...CH_ROOF, balconies: true, railCol: '#3a3a38', decorate: scaffold },
  367672605: { h: 7.2, floors: 2, wall: '#e8d27e', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#2a2a28', decorate: winAwnings(['#3e7a5a', '#efe9de'], [0, 1]) },
  367674100: { h: 6.8, floors: 2, wall: '#e8d27e', trim: '#f4e8c0', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#8a6a5a', eave: 1.0, pitch: 0.2, balcony: true, railCol: '#2a2a28', decorate: decos(outerStair('#2a2a28'), winAwnings(['#3e7a5a', '#efe9de'], [0, 1])) },
  // via Canova
  367675643: { h: 6.5, floors: 2, wall: '#ebe6dc', trim: '#5e6266', shutter: '#8a6a4a', shutterType: 'wood', ...CH_ROOF, roofCol: '#6e6a64' },
  367674095: { h: 6.8, floors: 2, groundH: 3.0, ground: 'garage', garage: '#9a3a2a', garages: 1, wall: '#e9dcc0', trim: '#f2eadc', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64', balcony: true, railCol: '#3a3a38', decorate: decos(outerStair('#3a3a38'), awningFront('#c9a46a')) },
  367675140: { h: 6.4, floors: 2, wall: '#e6d9be', trim: '#f2ead8', shutter: '#d8d4ca', shutterType: 'roller', roof: 'hip', roofCol: '#8a6a50', eave: 1.0, pitch: 0.2 },
  367675046: { h: 6.6, floors: 2, wall: '#dcc49a', trim: '#b8704a', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#b8704a', plinth: '#b8704a' },
  367675540: { h: 7.0, floors: 2, wall: '#efede8', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64', decorate: outerStair('#d8d4ca') },
  367671598: { h: 6.8, floors: 2, groundH: 3.0, wall: '#efede8', plinth: '#d8a450', trim: '#e2ddd2', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, decorate: decos(outerStair('#6a3a2a'), awningFront('#e9e6de')) },
  367674056: { h: 6.6, floors: 2, wall: '#ece6d6', trim: '#f2ece0', shutter: '#9a3a2a', shutterType: 'roller', ...CH_ROOF },
  // via Leopardi
  367670186: { h: 6.6, floors: 2, wall: '#7f9e88', trim: '#e9ecdf', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e5a50' },
  367673143: { h: 7.2, floors: 2, groundH: 3.4, wall: '#ece2c4', trim: '#f4eedc', shutter: '#3e6a46', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64', balcony: true, railCol: '#3e6a46', decorate: decos(outerStair('#3e6a46', '#efeee8'), awningFront('#3e6a46')) },
  367675323: { h: 7.2, floors: 2, wall: '#e4825e', trim: '#f2cfb8', shutter: '#3e6a46', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#2a2a28', decorate: winAwnings(['#e9e2d2', '#c8703a']) },
  367672711: { h: 7.0, floors: 2, wall: '#e8907e', trim: '#f2dccc', shutter: '#6a4a30', shutterType: 'wood', ...CH_ROOF },
  367670156: { h: 6.8, floors: 2, wall: '#e3a052', trim: '#f2e0c0', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#e9e6de' },
  367674640: { h: 7.4, floors: 2, wall: '#efede6', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38' },
  367672960: { h: 7.0, floors: 2, wall: '#ecebe4', trim: '#c9c6bd', shutter: '#5a5e62', shutterType: 'roller', roof: 'hip', roofCol: '#7a7268', eave: 1.2, pitch: 0.15, balconies: true, railCol: '#3a3a38' },
  // via Zanella
  367674787: { h: 6.6, floors: 2, wall: '#e6c24a', trim: '#f2e2a8', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  367673732: { h: 4.0, floors: 1, wall: '#e8c050', trim: '#f2e2a8', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a05a40', eave: 0.8, pitch: 0.3 },
  367671488: { h: 6.8, floors: 2, wall: '#dedbd2', trim: '#ecebe6', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#6a3a2a' },
  367676060: { h: 4.0, floors: 1, wall: '#efede8', trim: '#e2ddd2', shutter: '#e9e6de', shutterType: 'roller', roof: 'gable', roofCol: '#5e5a56', eave: 0.6, pitch: 0.3 },
  367674907: { h: 4.0, floors: 1, wall: '#efede8', trim: '#e2ddd2', shutter: '#e9e6de', shutterType: 'roller', roof: 'gable', roofCol: '#5e5a56', eave: 0.6, pitch: 0.3 },
  367674023: { h: 6.8, floors: 2, wall: '#ece6d8', trim: '#f4f0e6', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64' },
  367672686: { h: 6.8, floors: 2, wall: '#e6dccb', trim: '#f2ece0', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#c9c4b8' },
  // via Pascoli
  367672671: { h: 6.6, floors: 2, wall: '#e8b8a0', trim: '#f4e6c8', shutter: '#3e6a46', shutterType: 'wood', ...CH_ROOF },
  367674620: { h: 7.0, floors: 2, wall: '#e48a4e', trim: '#f2d8b8', shutter: '#3e6a46', shutterType: 'wood', ...CH_ROOF, balcony: true, railCol: '#2a2a28' },
  367675533: { h: 3.0, floors: 1, groundH: 3.0, blank: true, wall: '#8a6a4a', trim: '#6a4a30', roof: 'gable', roofCol: '#6a4a30', eave: 0.4, pitch: 0.3 },
  367672575: { h: 6.8, floors: 2, wall: '#ece2c4', trim: '#f4eedc', shutter: '#3e6a46', shutterType: 'wood', ...CH_ROOF, balcony: true, railCol: '#2a2a28', decorate: winAwnings(['#3e6a46', '#e9e2d2']) },
  367672656: { h: 7.0, floors: 1, groundH: 7.0, blank: true, wall: '#e9e8e2', trim: '#cfcdc6', roof: 'flat' },
  367670250: { h: 8.0, floors: 2, groundH: 4.0, wall: '#ecebe6', trim: '#cfcdc6', shutter: '#cfcdc6', shutterType: 'roller', roof: 'flat' },
  367671091: { h: 7.5, floors: 2, groundH: 3.6, ground: 'garage', garage: '#d8d8d4', garages: 3, wall: '#e6e5df', trim: '#b8b8b2', shutter: '#cfcdc6', shutterType: 'roller', roof: 'gable', roofCol: '#9a9a96', eave: 0.3, pitch: 0.12 },
  367675531: { h: 7.5, floors: 2, groundH: 3.6, ground: 'showroom', wall: '#efeee8', trim: '#b8b8b2', shutter: '#cfcdc6', shutterType: 'roller', roof: 'flat' },
  367674139: { h: 7.0, floors: 2, wall: '#b9bab6', trim: '#e2e2de', shutter: '#5a5e62', shutterType: 'roller', roof: 'hip', roofCol: '#6e6a64', eave: 1.4, pitch: 0.15 },
  367675333: { h: 7.2, floors: 2, groundH: 3.2, wall: '#efe6d6', trim: '#e08a4a', plinth: '#e08a4a', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#efeee8', decorate: outerStair('#efeee8', '#efeee8') },
  367671067: { h: 6.8, floors: 2, groundH: 3.4, ground: 'showroom', wall: '#f0efea', trim: '#d8d6cf', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, roofCol: '#6e6a64' },
  367674487: { h: 8.0, floors: 2, groundH: 3.6, ground: 'shops', wall: '#ece6d6', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38' },
  // via Cittadella Vigodarzere
  367672884: { h: 8.6, floors: 2, groundH: 3.8, wall: '#cdb88c', trim: '#bfae88', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#8a5a44', decorate: oldHouse },
  367674694: { h: 7.0, floors: 2, wall: '#b89a7a', trim: '#a88a6a', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#9a5a44' },
  367676235: { h: 8.6, floors: 2, groundH: 4.3, ground: 'garage', garage: '#e9e8e2', garages: 3, wall: '#d8d6cf', trim: '#9a4a32', shutter: '#cfcdc6', shutterType: 'roller', roof: 'flat' },
  367674782: { h: 7.4, floors: 2, wall: '#f2f2ee', trim: '#e2e2de', shutter: '#d8d8d4', shutterType: 'roller', roof: 'flat' },
  367675058: { h: 8.2, floors: 2, groundH: 4.2, ground: 'garage', garage: '#e9e8e2', garages: 3, wall: '#d8d6cf', trim: '#9a4a32', shutter: '#cfcdc6', shutterType: 'roller', roof: 'gable', roofCol: '#8a4a3a', eave: 0.4, pitch: 0.1 },
  367670633: { h: 6.8, floors: 2, groundH: 3.4, ground: 'showroom', wall: '#f4f4f0', trim: '#e2e2de', shutter: '#d8d8d4', shutterType: 'roller', roof: 'flat' },
  367673210: { h: 7.0, floors: 1, groundH: 7.0, ground: 'garage', garage: '#efeee8', garages: 3, wall: '#f4f4f0', trim: '#e2e2de', roof: 'flat', decorate: vaultParapet },
  367675862: { h: 6.6, floors: 2, wall: '#ecebe4', trim: '#4a4e52', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#3e4246', eave: 1.8, pitch: 0.08 },
  367670090: { h: 7.4, floors: 2, wall: '#b8c0c2', trim: '#ecebe6', shutter: '#e9e6de', shutterType: 'roller', roof: 'gable', roofCol: '#8a5a44', eave: 0.6, pitch: 0.4 },
  367675014: { h: 7.6, floors: 2, wall: '#d8d4c8', trim: '#ecebe6', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF },
  // via Carducci
  367675606: { h: 7.4, floors: 2, wall: '#e8a868', trim: '#f2dcc0', shutter: '#8a2a2a', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#8a2a2a' },
  367671070: { h: 7.6, floors: 2, groundH: 3.2, wall: '#efede6', trim: '#e2ddd2', shutter: '#a83a2a', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#efede6', decorate: awningFront('#e9e6de') },
  367671967: { h: 8.8, floors: 3, groundH: 2.8, wall: '#d6cdbf', trim: '#c46a50', plinth: '#c46a50', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38', decorate: winAwnings(['#2e6a5a', '#e9e6de'], [0, 1]) },
  367671825: { h: 8.8, floors: 3, groundH: 2.8, wall: '#e6d4b8', trim: '#d88a50', plinth: '#d88a50', shutter: '#e9e6de', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38', decorate: winAwnings(['#c8703a', '#efe9de'], [0, 1]) },
  367671510: { h: 2.9, floors: 1, groundH: 2.9, blank: true, wall: '#c4c0b6', trim: '#aeaaa0', roof: 'flat' },
  367675019: { h: 7.4, floors: 2, wall: '#e8dca0', trim: '#f2ead0', shutter: '#8a6a4a', shutterType: 'roller', roof: 'flat' },
  367675878: { h: 6.5, floors: 2, groundH: 3.2, ground: 'garage', garage: '#b8b2a0', garages: 2, wall: '#e4dcb8', trim: '#cfc6a8', shutter: '#cfcdc6', shutterType: 'roller', roof: 'flat' },
  367675415: { h: 3.0, floors: 1, groundH: 3.0, blank: true, wall: '#c9c4b8', trim: '#aeaaa0', roof: 'gable', roofCol: '#9a9a96', eave: 0.3, pitch: 0.15 },
  367674703: { h: 7.0, floors: 2, wall: '#d8cbb8', trim: '#4e4640', plinth: '#8a3a2a', shutter: '#5a4a40', shutterType: 'roller', roof: 'hip', roofCol: '#4e4640', eave: 1.8, pitch: 0.05 },
  367675399: { h: 7.0, floors: 2, wall: '#d8cbb8', trim: '#4e4640', plinth: '#8a3a2a', shutter: '#5a4a40', shutterType: 'roller', roof: 'hip', roofCol: '#4e4640', eave: 1.8, pitch: 0.05 },
  // via Regia Postale, ramo verso via Decumana
  367675891: { h: 10.0, floors: 3, groundH: 3.4, wall: '#e9dcc0', trim: '#f4ecd8', shutter: '#6a4a30', shutterType: 'wood', roof: 'hip', roofCol: '#9a5a44', eave: 0.8, pitch: 0.3 },
  367675089: { h: 7.0, floors: 2, wall: '#e2d6bc', trim: '#f0e8d6', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE },
  367673225: { h: 3.0, floors: 1, groundH: 3.0, blank: true, wall: '#b8a98c', trim: '#a8987a', roof: 'gable', roofCol: '#7e5a46', eave: 0.3, pitch: 0.3 },
  367673172: { h: 7.6, floors: 2, wall: '#efede8', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#3a3a38' },
  367673909: { h: 6.2, floors: 2, wall: '#ece6d6', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  367670403: { h: 8.2, floors: 2, wall: '#ece2c4', trim: '#f4eedc', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#3a3a38' },
  367674003: { h: 7.5, floors: 2, wall: '#e9d8b8', trim: '#f2e8d4', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE },
  367675585: { h: 9.0, floors: 3, wall: '#efede6', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38' },
  // via Regia Postale, ramo verso via Muri d'Orsato
  367670212: { h: 10.0, floors: 3, groundH: 3.2, wall: '#b8583e', trim: '#c9c4b8', shutter: '#e9e6de', shutterType: 'roller', roof: 'flat', balconies: true, railCol: '#e9e6de' },
  367671890: { h: 8.5, floors: 2, groundH: 3.4, wall: '#ece2c4', trim: '#f4eedc', shutter: '#8a6a4a', shutterType: 'roller', ...CH_GABLE, roofCol: '#9a5c44', longBalcony: [1], railCol: '#3a3a38' },
  367673154: { h: 8.4, floors: 2, groundH: 3.4, wall: '#efe6cc', trim: '#f4eedc', shutter: '#8a6a4a', shutterType: 'roller', ...CH_GABLE, roofCol: '#9a5c44', longBalcony: [1], railCol: '#3a3a38' },
  367675903: { h: 7.7, floors: 2, groundH: 3.2, wall: '#eeeeea', trim: '#5a3a2a', shutter: '#3a3a38', shutterType: 'roller', roof: 'flat', longBalcony: [1], railCol: '#3a3a38' },
  367672509: { h: 7.0, floors: 2, wall: '#f2f2ee', trim: '#4a4e52', shutter: '#4a4e52', shutterType: 'roller', roof: 'flat' },
  367673935: { h: 9.6, floors: 3, wall: '#ecebe4', trim: '#d8d4ca', shutter: '#6a4a30', shutterType: 'wood', closed: 0.5, ...CH_GABLE, roofCol: '#8a6a5a' },
  367676222: { h: 8.0, floors: 2, wall: '#e8a060', trim: '#e0c890', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#d8c088' },
  367671618: { h: 3.0, floors: 1, groundH: 3.0, ground: 'garage', garage: '#9a9a96', garages: 2, wall: '#e2ddd2', trim: '#c9c4b8', roof: 'flat' },
  367671565: { h: 6.5, floors: 2, wall: '#efede8', trim: '#c9a46a', shutter: '#8a4a2a', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#efede8' },
  367671495: { h: 5.0, floors: 1, groundH: 5.0, blank: true, wall: '#b0aaa0', trim: '#9a948a', roof: 'gable', roofCol: '#8a8680', eave: 0.3, pitch: 0.25 },
  367675345: { h: 7.6, floors: 2, wall: '#bdb8ae', trim: '#a9a49a', shutter: '#6a4a30', shutterType: 'wood', closed: 0.6, ...CH_GABLE, roofCol: '#8a5a44' },
  367671885: { h: 7.7, floors: 2, wall: '#e6e4dc', trim: '#c9c6bd', shutter: '#6a4a30', shutterType: 'wood', closed: 0.5, ...CH_GABLE, roofCol: '#8a5a44' },
  367672872: { h: 9.5, floors: 3, wall: '#c4beb2', trim: '#aeaaa0', shutter: '#6a4a30', shutterType: 'wood', closed: 0.6, ...CH_GABLE, roofCol: '#8a5a44' },
  367671723: { h: 9.5, floors: 3, wall: '#b8b2a6', trim: '#a8a296', shutter: '#6a4a30', shutterType: 'wood', closed: 0.6, ...CH_GABLE, roofCol: '#8a5a44' },
  367673267: { h: 6.2, floors: 2, wall: '#ecebe4', trim: '#c9c6bd', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#8a5a44' },
  367669942: { h: 6.5, floors: 2, wall: '#e9e6dc', trim: '#c9c6bd', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#8a5a44' },
  367670023: { h: 9.0, floors: 3, wall: '#e2bf78', trim: '#f2e6c8', shutter: '#6a4a30', shutterType: 'wood', ...CH_ROOF },
  367670708: { h: 7.9, floors: 2, wall: '#ece6da', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  367670055: { h: 5.0, floors: 1, wall: '#efe6cc', trim: '#f4eedc', shutter: '#3e6a46', shutterType: 'wood', roof: 'hip', roofCol: '#8a5a44', eave: 0.8, pitch: 0.3 },
  367673271: { h: 6.5, floors: 2, wall: '#efede8', trim: '#7a5a40', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#8a5a44', eave: 1.2, pitch: 0.3 },
  367675773: { h: 5.0, floors: 1, wall: '#efede6', trim: '#7a5a40', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#7a4a3a', eave: 1.4, pitch: 0.3 },
  367671425: { h: 7.5, floors: 2, wall: '#ecebe6', trim: '#d8d8d4', shutter: '#8a8a86', shutterType: 'roller', roof: 'hip', roofCol: '#8a5a44', eave: 1.0, pitch: 0.2 },
  367671080: { h: 8.9, floors: 3, groundH: 2.8, wall: '#e9dcc0', trim: '#f2ead8', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#7a4a3a', longBalcony: [1, 2], railCol: '#6a4a30' },
  367670292: { h: 7.9, floors: 2, groundH: 2.8, wall: '#e9dcc0', trim: '#f2ead8', shutter: '#6a4a30', shutterType: 'wood', ...CH_GABLE, roofCol: '#7a4a3a', longBalcony: [1], railCol: '#6a4a30' },
  // via Fogazzaro
  367671349: { h: 8.4, floors: 2, groundH: 3.4, ground: 'portico', wall: '#efede6', trim: '#e2ddd2', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#e2ddd2' },
  367674713: { h: 7.0, floors: 2, wall: '#ecebe4', trim: '#7a5a40', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38' },
  367670127: { h: 8.2, floors: 2, groundH: 4.0, ground: 'garage', garage: '#d8d8d4', garages: 2, wall: '#c9c7c0', trim: '#8a8a86', shutter: '#cfcdc6', shutterType: 'roller', roof: 'flat' },
  // Quartiere Europa
  367670357: { h: 6.4, floors: 2, wall: '#d8d2c2', trim: '#4a4e52', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#3e4246', eave: 1.4, pitch: 0.15 },
  367675061: { h: 9.1, floors: 3, wall: '#ece2c4', trim: '#f4eedc', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1, 2], railCol: '#3a3a38' },
  367670585: { h: 6.4, floors: 2, wall: '#e6dccb', trim: '#c98d68', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balconies: true, railCol: '#3a3a38' },
  367670582: { h: 8.0, floors: 2, groundH: 3.2, wall: '#efe6cc', trim: '#f4eedc', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1], railCol: '#3a3a38' },
  367673321: { h: 10.4, floors: 3, wall: '#ece6d6', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, longBalcony: [1, 2], railCol: '#3a3a38' },
  367670251: { h: 7.6, floors: 2, wall: '#e8d8b8', trim: '#f2e8d4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF, balcony: true, railCol: '#3a3a38' },
  367670612: { h: 7.4, floors: 2, wall: '#ece6d6', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', ...CH_ROOF },
  // Quartiere Europa: file di garage
  367671042: EU_GARAGE,
  367671405: EU_GARAGE,
  367671617: EU_GARAGE,
  367672284: EU_GARAGE,
  367672880: EU_GARAGE,
  367671592: EU_GARAGE,
  367670647: EU_GARAGE,
  367672848: EU_GARAGE,
  367670948: EU_GARAGE,
  367673559: EU_GARAGE,
  367675210: EU_GARAGE,
  367673087: EU_GARAGE,
  367671035: EU_GARAGE,
};
// ================================================================ quartieri a sud-ovest: via Kennedy, via delle Magnolie, via degli Ontani,
// via dell'Unità d'Italia (supermercato e sottopasso), via Primo Maggio (campo sportivo), via della Pace (cimitero).
// Rilievo Street View 2023-2025 (sv2/notes.md nello scratchpad); insegne generiche.
const SUD_ROOF = { roof: 'hip', roofCol: '#8a5a46', eave: 0.9, pitch: 0.3 };
const SUD_TWIN = { h: 6.6, floors: 2, groundH: 3.0, ground: 'garage', garage: '#3f7a74', garages: 2, wall: '#f4f3ee', trim: '#e8e6e0', shutter: '#3f7a74', shutterType: 'roller', roof: 'hip', roofCol: '#6a5048', eave: 0.6, pitch: 0.3, chimneys: 2 };
function peeling(kit, d) { // intonaco scrostato del vecchio laboratorio (via Kennedy, s 20)
  const r = mulberry(55);
  for (let i = 0; i < 14; i++) { const x = r() * (d.L - 1.6), y = r() * 5.5, w = 0.4 + r() * 1.4, h = 0.3 + r() * 1.1; kit.box('matte', r() < 0.5 ? '#a9a49a' : '#bdb6a8', x, x + w, y, y + h, 0, 0.012); }
}
function glazedShed(kit, d) { // capannone bianco con la fascia alta di lastre traslucide ondulate (via Kennedy, s 30-40)
  const { L } = d;
  kit.box('glass', '#a9b9bc', 0.3, L - 0.3, 4.2, 7.0, 0, 0.06);
  for (let x = 0.3; x < L - 0.2; x += 0.25) kit.box('matte', '#c9d2d2', x, x + 0.04, 4.2, 7.0, 0.06, 0.09); // onde delle lastre
  for (let x = 0.3; x <= L - 0.2; x += L / Math.max(1, Math.round(L / 6))) kit.box('metal', '#d9dcd9', x - 0.08, x + 0.08, 4.2, 7.0, 0.06, 0.12);
  kit.box('matte', '#efefe9', -0.05, L + 0.05, 4.05, 4.2, 0, 0.12);
}
function redTrimShed(kit, d) { // capannone basso bianco: fascia in lamiera grigia ondulata col filo rosso (via Kennedy, s 150)
  const { L } = d;
  kit.box('metal', '#a6abae', -0.1, L + 0.1, 3.4, 4.6, 0, 0.12);
  for (let x = 0; x < L; x += 0.3) kit.box('metal', '#8e9396', x, x + 0.05, 3.4, 4.6, 0.12, 0.14);
  for (const y of [3.4, 4.55]) kit.box('matte', '#b8302a', -0.12, L + 0.12, y - 0.05, y + 0.05, 0.12, 0.16);
  kit.box('dark', '#6a6a66', L * 0.6, L * 0.6 + 3, 0, 2.8, 0, 0.04);
}
function scaffoldFront(kit, d) { // casa in costruzione col ponteggio (via Kennedy, s 174)
  const { L } = d, c = '#9a8a6a';
  for (let x = -0.5; x <= L + 0.6; x += 1.8) for (const z of [0.4, 1.4]) kit.box('metal', c, x - 0.03, x + 0.03, 0, 5.6, z - 0.03, z + 0.03);
  for (let y = 1.8; y < 5.7; y += 1.9) {
    for (const z of [0.4, 1.4]) kit.box('metal', c, -0.5, L + 0.6, y - 0.03, y + 0.03, z - 0.03, z + 0.03);
    kit.box('matte', '#8a7a5a', -0.5, L + 0.6, y - 0.05, y, 0.4, 1.4); // tavole
    kit.box('metal', '#d0a020', -0.5, L + 0.6, y + 0.95, y + 1.0, 1.38, 1.42); // parapetto giallo
  }
  for (let x = -0.5; x < L; x += 3.6) { const g = new THREE.BoxGeometry(0.05, 2.6, 0.05); g.rotateZ(0.6); g.translate(x + 0.9, 2.9, 1.42); kit.add('metal', g, c); }
}
function brickBalconyBand(kit, d) { // villette a schiera: parapetto del balcone e fioriere in mattoni a vista (via delle Magnolie, s 70)
  const { L, groundH } = d;
  kit.box('brick', '#ffffff', 0.5, L - 0.5, groundH, groundH + 1.05, 0, 1.3);
  kit.box('matte', '#e8e4dc', 0.5, L - 0.5, groundH - 0.18, groundH, 0, 1.35);
  kit.box('brick', '#ffffff', 0.4, 3.2, 0, 0.9, 0.2, 1.4);
}
function prefabClub(kit, d) { // spogliatoi prefabbricati gialli e bianchi del campetto (via delle Magnolie, s 140)
  const { L } = d;
  kit.box('matte', '#f2f0ea', L * 0.62, L, 0, 3.0, 0, 0.03);
  for (let x = 1; x < L * 0.6; x += 2.4) { kit.box('matte', '#ecebe6', x, x + 1.2, 1.6, 2.4, 0.03, 0.06); kit.box('glass', '#4a5560', x + 0.1, x + 1.1, 1.7, 2.3, 0.06, 0.07); }
  kit.box('dark', '#d6d4ce', L * 0.5, L * 0.5 + 1.0, 0, 2.2, 0.03, 0.06);
  kit.box('matte', '#e4e4e0', L * 0.75, L * 0.75 + 0.9, 2.0, 2.6, 0.03, 0.45); // condizionatore
}

// supermercato di via dell'Unità d'Italia (OSM 367669875): stecca a due piani a tetto piano, lunga facciata ocra verso la via
// con la fila di finestrelle quadre dai telai verdi e i manifesti al piano terra; testata sud bianca con l'ingresso vetrato,
// pensilina e insegna rossa; piazzale in autobloccanti grigi con paracarri, ricovero dei carrelli, auto parcheggiate
function supermarket(kit, bd, ctx) {
  const poly = bd.poly.map(W), H = 7.0;
  extrudePoly(kit, poly, H, 'plaster', '#e2c36c');
  const edges = edgesOf(poly), main = edges.filter((e) => e.len > 8).reduce((b, e) => (-e.N[0] > -b.N[0] ? e : b)); // la stecca guarda a ovest, verso la via
  for (const e of edges) {
    if (e.len < 3) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    kit.box('matte', '#efece2', -0.08, L + 0.08, H - 0.55, H + 0.25, 0, 0.18); // cornicione
    kit.box('matte', '#bfb49a', 0, L, 0, 0.45, 0, 0.05); // zoccolo
    const isMain = e === main;
    for (let x = 2; x < L - 1.5 - (isMain ? L * 0.3 : 0); x += 3.4) { // finestrelle del piano alto
      kit.box('matte', '#3e6a4a', x, x + 1.15, 4.2, 5.35, 0, 0.06); kit.box('glass', '#3a4650', x + 0.1, x + 1.05, 4.3, 5.25, 0.04, 0.07);
    }
    if (!isMain) continue;
    const wb = L * 0.3;
    kit.box('plaster', '#f4f2ee', L - wb, L + 0.1, 0, H + 0.7, 0, 0.35); // testata bianca
    kit.box('glass', '#2f3a44', L - wb + 1, L - 1, 0.1, 3.2, 0.35, 0.4); // vetrate dell'ingresso
    for (let x = L - wb + 1; x <= L - 0.9; x += 2.2) kit.box('metal', '#c9ccd0', x - 0.05, x + 0.05, 0.1, 3.2, 0.38, 0.44);
    kit.box('matte', '#f4f4f0', L - wb + 0.5, L - 0.5, 3.3, 3.6, 0.35, 2.8); // pensilina
    kit.box('matte', '#c8202a', L - wb + 0.5, L - 0.5, 3.45, 3.6, 2.8, 2.84);
    for (let x = L - wb + 2.5; x < L - 1; x += 1.2) for (let k = 0; k < 2; k++) kit.box('dark', '#5a5e62', x - 0.25, x + 0.25, 4.3 + k * 0.9, 4.9 + k * 0.9, 0.35, 0.4); // griglie
    ctx.sign(F, L - wb / 2, H - 0.1, 0.38, Math.min(9, wb * 0.8), 1.0, 'SUPERMERCATO', { bg: '#c8202a', fg: '#ffffff', font: 'bold 80px Arial' });
    const r = mulberry(31);
    for (let x = 1.5; x < L - wb - 1.5; x += 2.3) { // manifesti delle offerte al piano terra
      kit.box('matte', '#f4f2ea', x, x + 1.2, 0.9, 2.7, 0, 0.05);
      kit.box('matte', ['#c8202a', '#2a5aa8', '#f2c230', '#3e8a4a'][Math.floor(r() * 4)], x + 0.08, x + 1.12, 1.9, 2.6, 0.05, 0.06);
    }
    kit.box('dark', '#4a4a4a', L * 0.35, L * 0.35 + 1.8, 0, 2.4, 0, 0.05); // uscita di sicurezza
    // piazzale in autobloccanti davanti alla stecca
    kit.box('pavers', '#d8d6d0', -6, L + 4, 0, 0.045, 0, 19);
    for (let x = -4; x < L + 2; x += 2.6) kit.box('matte', '#f0eee8', x - 0.06, x + 0.06, 0.045, 0.055, 12, 18);
    for (let x = 0.8; x < L - 0.4; x += 1.6) kit.box('matte', '#bdbab2', x - 0.17, x + 0.17, 0, 0.55, 0.9, 1.25); // paracarri
    // ricovero dei carrelli con la copertura curva
    { const x0 = L - wb - 6; for (const x of [x0, x0 + 4]) for (const z of [5, 7]) kit.box('metal', '#8d9298', x - 0.05, x + 0.05, 0, 2.2, z - 0.05, z + 0.05);
      const g = new THREE.CylinderGeometry(1.4, 1.4, 4.4, 14, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.35, 1); g.translate(x0 + 2, 2.2, 6); kit.add('glass', g, '#c9d4da');
      for (let i = 0; i < 6; i++) kit.box('metal', '#a8aeb2', x0 + 0.3 + i * 0.6, x0 + 0.8 + i * 0.6, 0.15, 0.95, 5.4, 6.6); }
    kit.base = new THREE.Matrix4();
    const at = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(F.M);
    const rot = Math.atan2(F.U[0], F.U[1]);
    for (const [x, z, on] of [[4, 14.5, 1], [9.2, 14.5, 1], [17, 14.5, 1], [22.2, 14.5, 0.4], [30, 14.5, 1], [L - 9, 9, 0.6]]) {
      if (r() > on || x > L) continue;
      const p = at(x, z), m = makeCarModel(['#c9ccd0', '#3a3f46', '#e8e8e4', '#8a2a24'][Math.floor(r() * 4)]);
      m.position.set(p.x, 0, p.z); m.rotation.y = rot; addStaticCar(m); ctx.world?.collision?.addPolygon(boxPolyRot(p.x, p.z, 0.95, 2.1, rot + Math.PI / 2), 1.4);
    }
  }
  kit.base = new THREE.Matrix4();
  bd.h = H + 0.3; if (bd.collider) bd.collider.height = bd.h;
}

// ---------------------------------------------------------------- cimitero (via della Pace)
const CIM_POLY = [[104, -196], [154, -187], [154, -192], [177, -188], [194, -294], [166, -314], [169, -334], [98, -346], [74, -201]];
const CIM_CENTER = [134, -262];
const CIM_GATE = [124, -341.7];            // cancello principale nel muro sud, accanto alla cappella
const CIM_TOMB = [134.2, -247.8];          // tomba di famiglia della storia (places.cimitero)
// lato nord, dal satellite: campi di grano fra la strada della ferrovia e la massicciata (due appezzamenti) e piazzale bianco
const CIM_FIELDS = [
  [[53, -195], [80, -187], [100, -182.5], [120, -178.5], [136, -175.5], [137, -146.5], [53, -147.8]],
  [[137.6, -175.4], [165, -170.3], [171, -169.8], [172, -147.2], [137.6, -146.6]],
];
const CIM_LOT = [[86, -190.5], [100, -185.3], [120, -181.2], [136, -178.2], [165, -172.6], [176.5, -172], [177, -188], [154, -187], [104, -196], [88, -199]];
// strada della ferrovia (via Dante -> piazzale): asfaltata fino a metà, poi strada bianca
function prepCimiteroNord(map) {
  for (const F of CIM_FIELDS) map.areas.push({ k: 'wheat', poly: F });
  map.areas.push({ k: 'whiteGravel', poly: CIM_LOT });
  const i = map.roads.findIndex((r) => r.pts.length > 4 && Math.hypot(r.pts[0][0] + 24, r.pts[0][1] + 224) < 3 && Math.hypot(r.pts.at(-1)[0] - 168, r.pts.at(-1)[1] + 179) < 3);
  if (i < 0) { console.warn('[cimitero] strada della ferrovia non trovata'); return; }
  const r = map.roads[i], X = 70;
  const k = r.pts.findIndex((p) => p[0] > X), a = r.pts[k - 1], b = r.pts[k], t = (X - a[0]) / (b[0] - a[0]), m = [X, a[1] + (b[1] - a[1]) * t];
  const white = { ...r, pts: [m, ...r.pts.slice(k)], white: true };
  r.pts = [...r.pts.slice(0, k), m];
  map.roads.splice(i + 1, 0, white);
}
const CIM_CHAPEL = [367675517, 367670997, 367671095];
function frontFrame(bd) { // terna con +z verso l'interno del cimitero (la facciata delle cappelline guarda i viali)
  const ob = obb(bd.poly.map(W)), c = [CIM_CENTER[0], -CIM_CENTER[1]];
  const dirs = [[ob.ux, ob.uz, ob.L, ob.W], [-ob.ux, -ob.uz, ob.L, ob.W], [-ob.uz, ob.ux, ob.W, ob.L], [ob.uz, -ob.ux, ob.W, ob.L]];
  const tx = c[0] - ob.cx, tz = c[1] - ob.cz;
  const [nx, nz, depth, width] = dirs.reduce((b, d) => (d[0] * tx + d[1] * tz > b[0] * tx + b[1] * tz ? d : b));
  return { ob, M: new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(ob.cx, 0, ob.cz), width, depth };
}
function cross(kit, x, y, z, s = 1, col = '#d9d4c6') {
  kit.box('matte', col, x - 0.06 * s, x + 0.06 * s, y, y + 0.9 * s, z - 0.06 * s, z + 0.06 * s);
  kit.box('matte', col, x - 0.3 * s, x + 0.3 * s, y + 0.55 * s, y + 0.67 * s, z - 0.06 * s, z + 0.06 * s);
}
function familyChapel(kit, bd) { // cappellina di famiglia: frontone, portina in bronzo con la grata, croce sul colmo
  const { M, width: Wd, depth: D } = frontFrame(bd), r = mulberry(bd.id);
  const H = Math.max(2.8, Math.min(5.2, (bd.h || 3) + 0.2)), w = Wd / 2, d = D / 2;
  const style = Math.floor(r() * 4);
  const [mat, wall, trim, roof] = [['plaster', '#eeebe4', '#d9d2c2', '#6f9a86'], ['brick', '#ffffff', '#e6dfcf', '#8a5a46'], ['matte', '#9c9a94', '#c8c4ba', '#6a6a66'], ['plaster', '#e9dcc0', '#f4efe2', '#5f8a7a']][style];
  kit.base = M;
  kit.box(mat, wall, -w, w, 0, H, -d, d);
  kit.box('matte', trim, -w - 0.12, w + 0.12, 0, 0.35, -d - 0.12, d + 0.3); // zoccolo e gradino
  kit.box('matte', trim, -w - 0.1, w + 0.1, H - 0.25, H, -d - 0.1, d + 0.1);
  const P = Math.min(1.4, w * 0.55);
  kit.prism(mat, wall, [[-w, H], [w, H], [0, H + P]], -d, d); // timpano e volume del tetto (estruso lungo z)
  const rg = new THREE.BoxGeometry(Math.hypot(w, P) + 0.25, 0.08, D + 0.4);
  for (const k of [-1, 1]) { const g = rg.clone(); g.rotateZ(k * Math.atan2(P, w)); g.translate(k * w / 2, H + P / 2 + 0.04, 0); kit.add('roof', g, roof); }
  kit.prism('matte', trim, [[-w - 0.15, H - 0.05], [w + 0.15, H - 0.05], [0, H + P + 0.1]], d, d + 0.08); // cornice del frontone
  const dw = Math.min(1.0, Wd * 0.4);
  kit.box('dark', '#5a4a2e', -dw / 2, dw / 2, 0.35, 2.3, d, d + 0.04); // portina in bronzo
  for (let x = -dw / 2 + 0.1; x < dw / 2; x += 0.14) kit.box('metal', '#3a3226', x - 0.015, x + 0.015, 1.2, 2.2, d + 0.04, d + 0.07);
  kit.halfDisk('matte', trim, 0, 2.3, dw / 2 + 0.12, d, d + 0.06, 12);
  kit.box('matte', '#2a2622', -0.45, 0.45, 2.55, 2.85, d + 0.01, d + 0.03); // targa del nome
  cross(kit, 0, H + P, 0, 0.8, trim);
  if (r() < 0.5) for (const k of [-1, 1]) kit.box('matte', '#c8302a', k * (dw / 2 + 0.3) - 0.06, k * (dw / 2 + 0.3) + 0.06, 0.35, 0.55, d + 0.1, d + 0.22); // lumini
  kit.base = new THREE.Matrix4();
  bd.h = H + P; if (bd.collider) bd.collider.height = bd.h;
}
function cemeteryChapel(kit, bd, ctx) { // chiesetta del cimitero sul muro sud: facciata a capanna verso la via, lesene, campaniletto e guglia
  const polys = CIM_CHAPEL.map((id) => ctx.world.map.buildings.find((b) => b.id === id)).filter(Boolean).map((b) => b.poly.map(W));
  const ob = obb(polys.flat()), H = 8.2;
  // facciata verso sud (via della Pace): +z locale verso sud in dati, cioè +z mondo
  const s = Math.sign(ob.uz) || 1, nx = -ob.uz * s, nz = ob.ux * s; // asse corto
  const front = nz > 0 ? [nx, nz] : [-nx, -nz];
  const M = new THREE.Matrix4().makeRotationY(Math.atan2(front[0], front[1])).setPosition(ob.cx, 0, ob.cz);
  const across = Math.abs(front[0] * ob.uz - front[1] * ob.ux) > 0.7 ? ob.L : ob.W, deep = across === ob.L ? ob.W : ob.L;
  const w = across / 2, d = deep / 2, wall = '#f2efe8';
  kit.base = M;
  kit.box('plaster', wall, -w, w, 0, H, -d, d - 0.3);
  for (const x of [-w, w]) kit.box('matte', '#e2dccc', x - 0.35, x + 0.35, 0, H, -d, d + 0.05);
  kit.box('matte', '#e2dccc', -w - 0.3, w + 0.3, H - 0.4, H, -d - 0.2, d + 0.15);
  for (const z of [-d + 2, 0, d - 2]) { // finestre ad arco sui fianchi
    for (const x of [-w - 0.02, w - 0.02]) { kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 * Math.sign(x || 1))); kit.box('glass', '#3a4048', -0.45, 0.45, 3.2, 5.6, 0, 0.06); kit.halfDisk('glass', '#3a4048', 0, 5.6, 0.45, 0, 0.06, 12); kit.base = M; }
  }
  const F = { M: M.clone().multiply(new THREE.Matrix4().makeTranslation(-w, 0, d)) };
  kit.base = F.M; churchFront(kit, F, across, H, wall, { oculus: true, bell: true });
  kit.base = M;
  const ob2 = { ...ob, M: M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), L: deep, W: across };
  hipRoof(kit, 'roof', '#8a5a46', ob2, H, { eave: 0.4, pitch: 0.42, gable: true, gableMat: 'plaster', gableColor: wall });
  kit.base = M; // guglia sul retro (OSM: 16 m)
  kit.box('plaster', wall, -0.9, 0.9, H, H + 3.2, -d + 0.4, -d + 2.2);
  const sp = new THREE.ConeGeometry(0.95, 4.2, 4); sp.rotateY(Math.PI / 4); sp.translate(0, H + 5.3, -d + 1.3); kit.add('matte', sp, '#7a8a86');
  cross(kit, 0, H + 7.4, -d + 1.3, 1.1, '#3a3a3a');
  kit.base = new THREE.Matrix4();
  for (const id of CIM_CHAPEL) { const b = ctx.world.map.buildings.find((x) => x.id === id); if (b) { b.h = H + 3; if (b.collider) b.collider.height = b.h; } }
}
function cemeteryObelisk(kit, bd) { // ossario a guglia nell'angolo nord-ovest (OSM 16 m)
  const ob = obb(bd.poly.map(W)); kit.base = ob.M;
  kit.box('matte', '#d9d4c8', -1.4, 1.4, 0, 1.2, -1.4, 1.4);
  const g = new THREE.CylinderGeometry(0.35, 0.95, 9, 4, 1); g.rotateY(Math.PI / 4); g.translate(0, 5.7, 0); kit.add('matte', g, '#e8e4da');
  cross(kit, 0, 10.2, 0, 1.4, '#c9c2b0');
  kit.base = new THREE.Matrix4(); bd.h = 11.5; if (bd.collider) bd.collider.height = bd.h;
}
function colombario(kit, bd) { // blocco a U dei loculi: lastre di marmo a griglia con lumini e portafiori, portico e cornicione
  const poly = bd.poly.map(W), H = (bd.h || 7) > 9 ? 5.6 : 4.6;
  extrudePoly(kit, poly, H, 'plaster', '#e9e5dc');
  for (const e of edgesOf(poly)) {
    if (e.len < 2.5) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    kit.box('matte', '#d6d0c2', -0.15, L + 0.15, H - 0.45, H + 0.1, 0, 0.45);
    kit.box('matte', '#bdb7a8', 0, L, 0, 0.3, 0, 0.12);
    const rows = Math.floor((H - 0.9) / 0.78), n = Math.floor((L - 0.6) / 0.86), x0 = (L - n * 0.86) / 2, r = mulberry(bd.id + Math.round(L * 10));
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) {
      const x = x0 + i * 0.86, y = 0.35 + k * 0.78, c = r() < 0.12 ? '#c9c4b8' : ['#ece9e2', '#e4e0d6', '#d8d4cc', '#e9e2d2'][Math.floor(r() * 4)];
      kit.box('matte', c, x + 0.03, x + 0.83, y + 0.03, y + 0.75, 0, 0.03);
      if (c === '#c9c4b8') continue; // loculo libero
      kit.box('metal', '#8a6a3a', x + 0.36, x + 0.48, y + 0.52, y + 0.66, 0.03, 0.09); // lumino in bronzo
      kit.box('matte', '#2a2622', x + 0.2, x + 0.64, y + 0.3, y + 0.42, 0.03, 0.035); // nome
      if (r() < 0.55) kit.box('leaf', ['#c8302a', '#e8c020', '#f2f0ea', '#c860a0'][Math.floor(r() * 4)], x + 0.6, x + 0.76, y + 0.08, y + 0.3, 0.03, 0.16); // fiori
    }
  }
  kit.base = new THREE.Matrix4();
  bd.h = H + 0.1; if (bd.collider) bd.collider.height = bd.h;
}
const CIM_CUSTOM = { 367675685: colombario, 367675999: colombario, [CIM_CHAPEL[0]]: cemeteryChapel, [CIM_CHAPEL[1]]: () => {}, [CIM_CHAPEL[2]]: () => {}, 367674909: cemeteryObelisk };
const CIM_SMALL = [367670645, 367670713, 367670906, 367670945, 367671011, 367671051, 367671360, 367671373, 367671384, 367671474, 367671508, 367671525, 367671630, 367671726, 367671730, 367671869, 367672254, 367672434, 367672477, 367672692, 367672839, 367672996, 367674802, 367675535, 367675558];
for (const id of CIM_SMALL) CIM_CUSTOM[id] = familyChapel;

function inPoly(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function polyEdgeDist(P, x, y) { let b = Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy; let u = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; u = Math.max(0, Math.min(1, u)); b = Math.min(b, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)); } return b; }

function cemeteryExtras(o) { // via della Pace: mura, cancelli, viali, tombe, cipressi, parcheggio, cabina elettrica
  const { kit, col, tryTree, inBuilding, scene, planeMesh } = o;
  const { at, facing, local, flat, stall, lamp, done } = streetHelpers(o);
  const r = mulberry(1919), I = () => { kit.base = new THREE.Matrix4(); };
  const P = CIM_POLY;
  // terna del rilievo: u lungo il muro sud (verso est), v verso nord, origine al cancello
  const ux = 0.986, uy = 0.167, vx = -0.167, vy = 0.986;
  const D = (u, v) => [CIM_GATE[0] + ux * u + vx * v, CIM_GATE[1] + uy * u + vy * v];
  const rotUV = Math.atan2(uy, ux); // rotazione (dati) dell'asse u
  const M = (u, v) => { const [x, y] = D(u, v); return new THREE.Matrix4().makeRotationY(rotUV).setPosition(x, 0, -y); };
  // --- mura: sud, ovest e i due tratti estremi del lato nord in ciottoli di fiume a spina di pesce fra corsi di mattoni
  // (foto 081-092 e foto dell'utente), al centro del lato nord il retro delle cappelle, a est blocchi di cemento (080, 083)
  const gates = [{ c: CIM_GATE, w: 3.6 }, { c: [90.7, -302], w: 3.4 }, { c: [92, -198], w: 3.0, north: true }, { c: [165.5, -190], w: 3.4, north: true }];
  for (let i = 0; i < P.length; i++) {
    const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), rot = Math.atan2(dy, dx);
    const pebble = (A[0] === 169 && B[0] === 98) || (A[0] === 98 && B[0] === 74) || (A[0] === 74) || (A[0] === 154 && B[0] === 154) || (A[0] === 154 && B[0] === 177);
    const chapels = A[0] === 104 && B[0] === 154; // lato nord, tratto centrale: retro intonacato delle cappelle addossate al muro
    const cuts = [];
    for (const g of gates) { const t = ((g.c[0] - A[0]) * dx + (g.c[1] - A[1]) * dy) / l, dd = Math.abs((g.c[0] - A[0]) * dy - (g.c[1] - A[1]) * dx) / l; if (dd < 2 && t > 0 && t < l) cuts.push([t - g.w / 2, t + g.w / 2]); }
    const runs = []; let t0 = 0; for (const [a, b] of cuts.sort((p, q) => p[0] - q[0])) { runs.push([t0, a]); t0 = b; } runs.push([t0, l]);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(A[0], 0, -A[1]);
    for (const [a, b] of runs) {
      if (b - a < 0.2) continue;
      if (pebble) {
        kit.box('herring', '#ffffff', a, b, 0.25, 2.5, 0, 0.42);
        kit.box('brick', '#e8dcd6', a, b, 0, 0.25, -0.03, 0.45); // zoccolo in mattoni
        kit.box('brick', '#e6cfc6', a - 0.02, b + 0.02, 2.5, 2.62, -0.05, 0.47); // copertina: due corsi di mattoni
        kit.box('matte', '#8f8a82', a - 0.02, b + 0.02, 2.62, 2.66, -0.06, 0.48);
        const n = Math.max(1, Math.round((b - a) / 6.5));
        for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; kit.box('brick', '#e6cfc6', Math.max(a, x - 0.26), Math.min(b, x + 0.26), 0, 2.5, -0.02, 0.44); } // lesene in mattoni ai capi e ogni 6 m
      } else if (chapels) {
        kit.box('plaster', '#e2d9c6', a, b, 0, 3.4, 0, 0.35);
        kit.box('matte', '#bdb3a0', a, b, 0, 0.35, -0.03, 0.38);
        kit.box('roof', '#9a5d45', a - 0.05, b + 0.05, 3.4, 3.55, -0.25, 0.6); // coppi sulla copertina
        for (let x = a + 2.6; x < b - 1; x += 2.6 + r() * 1.2) { kit.box('matte', '#3a4a3a', x - 0.02, x + 0.02, 0.4, 3.0, -0.03, 0); } // pluviali
      } else {
        kit.box('matte', '#c9c4b8', a, b, 0, 2.6, 0, 0.3);
        for (let y = 0.2; y < 2.6; y += 0.2) kit.box('matte', '#b4afa4', a, b, y - 0.008, y + 0.008, -0.006, 0.306);
        for (let x = a + 3; x < b; x += 3) kit.box('matte', '#a9a499', x - 0.012, x + 0.012, 0, 2.6, -0.008, 0.308);
        kit.box('matte', '#d2cdc2', a - 0.02, b + 0.02, 2.6, 2.72, -0.04, 0.34);
        for (let x = a + 2; x < b - 3; x += 9 + r() * 8) if (r() < 0.55) hedgeBox(kit, x, x + 2 + r() * 3, 1.9, 3.0, -0.2, 1.4, 'photinia'); // fotinie che scavalcano il muro
      }
      const cx = A[0] + dx / l * (a + b) / 2, cy = A[1] + dy / l * (a + b) / 2;
      col.addPolygon(boxPolyRot(cx + dy / l * 0.2, -(cy - dx / l * 0.2), (b - a) / 2, 0.25, rot), 2.7);
    }
  }
  I();
  // --- cancelli: pilastri in pietra con la sfera, ante in ferro battuto aperte verso l'interno
  for (const g of gates) {
    const main = g === gates[0];
    let best = null; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]), dd = Math.abs((g.c[0] - A[0]) * (B[1] - A[1]) - (g.c[1] - A[1]) * (B[0] - A[0])) / l; if (!best || dd < best.dd) best = { dd, rot: Math.atan2(B[1] - A[1], B[0] - A[0]) }; }
    kit.base = new THREE.Matrix4().makeRotationY(best.rot).setPosition(g.c[0], 0, -g.c[1]);
    for (const k of [-1, 1]) {
      const x = k * (g.w / 2 + 0.3);
      kit.box('matte', '#d9d2c2', x - 0.32, x + 0.32, 0, 3.0, -0.12, 0.54);
      kit.box('matte', '#e6e0d2', x - 0.4, x + 0.4, 3.0, 3.18, -0.2, 0.62);
      const sph = new THREE.SphereGeometry(0.24, 12, 8); sph.translate(x, 3.42, 0.21); kit.add('matte', sph, '#e6e0d2');
      // anta aperta a 70 gradi
      const leaf = new THREE.Matrix4().makeTranslation(k * g.w / 2, 0, 0.2).multiply(new THREE.Matrix4().makeRotationY(-k * 1.2));
      const KB = kit.base; kit.base = KB.clone().multiply(leaf);
      const lw = g.w / 2 - 0.05;
      kit.box('dark', '#1e1e1e', -k * lw - 0.03, 0.03 * k, 0.15, 0.22, -0.02, 0.02);
      kit.box('dark', '#1e1e1e', -k * lw - 0.03, 0.03 * k, 2.15, 2.22, -0.02, 0.02);
      for (let x2 = 0.1; x2 < lw; x2 += 0.13) { const xx = -k * x2; kit.box('dark', '#1e1e1e', xx - 0.012, xx + 0.012, 0.15, 2.25 + (main ? Math.sin(x2 / lw * Math.PI) * 0.35 : 0), -0.012, 0.012); }
      kit.base = KB;
    }
    if (main) { kit.box('matte', '#b8b2a4', -g.w / 2 - 0.6, g.w / 2 + 0.6, 0, 0.1, -3, 0.6); cross(kit, 0, 3.0, 0.21, 0.9, '#1e1e1e'); }
    if (g.north) { // cancelli sul lato nord: soglia in pietra, vialetto verso l'interno, croce sopra l'arco di ferro
      kit.box('matte', '#bdb6a6', -g.w / 2 - 0.3, g.w / 2 + 0.3, 0, 0.08, -0.6, 0.8);
      kit.box('matte', '#cfc7b6', -g.w / 2 + 0.2, g.w / 2 - 0.2, 0.02, 0.06, 0.8, 8);
      for (let x2 = -g.w / 2; x2 < g.w / 2; x2 += 0.1) { const yy = 3.0 + Math.cos(x2 / g.w * Math.PI) * 0.45; kit.box('dark', '#1e1e1e', x2 - 0.012, x2 + 0.012, yy - 0.03, yy + 0.03, 0.19, 0.23); }
      cross(kit, 0, 3.45, 0.21, 0.5, '#1e1e1e');
    }
  }
  I();
  // --- viali in ghiaia: viale centrale dal cancello, viale trasversale, vialetti tra i campi
  const pathBox = (u0, u1, v0, v1, c = '#cfc7b6') => { kit.base = M(0, 0); kit.box('matte', c, u0, u1, 0.02, 0.06, -v1, -v0); I(); };
  pathBox(-1.6, 1.6, 0.5, 150); pathBox(-70, 75, 84, 88); pathBox(-70, 75, 34, 36.5, '#c9c1b0'); pathBox(-70, 75, 126, 128.5, '#c9c1b0');
  for (const u of [-42, -21, 22, 44]) pathBox(u - 1, u + 1, 2, 150, '#c9c1b0');
  // --- tombe a terra in file, orientate verso i viali; libera la tomba di famiglia della storia
  const tomb = (() => { const dx = CIM_TOMB[0] - CIM_GATE[0], dy = CIM_TOMB[1] - CIM_GATE[1]; return [dx * ux + dy * uy, dx * vx + dy * vy]; })();
  const stones = ['#e8e6e0', '#8a8884', '#3a3a3c', '#b89a8e', '#d8ccb0', '#efeee9', '#5a5856'];
  const flowers = ['#c8302a', '#e8c020', '#f2f0ea', '#c860a0', '#e86a30', '#8a2a8a'];
  for (let v = 4; v < 150; v += 3.3) for (let u = -68; u < 74; u += 1.55) {
    if (Math.abs(u) < 2.6 || Math.abs(v - 86) < 3.2 || Math.abs(v - 35.2) < 2.6 || Math.abs(v - 127.2) < 2.6 || [-42, -21, 22, 44].some((p) => Math.abs(u - p) < 1.9)) continue;
    if (Math.hypot(u - tomb[0], v - tomb[1]) < 3.2) continue;
    const [x, y] = D(u, v);
    if (gates.some((g) => g.north && Math.hypot(x - g.c[0], y - g.c[1]) < 9)) continue; // vialetti dai cancelli nord
    if (!inPoly(P, x, y) || polyEdgeDist(P, x, y) < 4.2 || inBuilding(x, y) || inBuilding(x + vx * 2, y + vy * 2) || inBuilding(x - vx * 2, y - vy * 2)) continue;
    if (r() < 0.18) continue; // posti liberi
    const c = stones[Math.floor(r() * stones.length)], c2 = r() < 0.5 ? c : stones[Math.floor(r() * stones.length)];
    kit.base = M(u, v);
    kit.box('matte', c, -0.5, 0.5, 0, 0.32, -0.95, 1.05); // lastra
    kit.box('matte', c2, -0.42, 0.42, 0.32, 0.4, -0.85, 0.95);
    const hh = 0.7 + r() * 0.6, hw = 0.3 + r() * 0.15, arch = r() < 0.3;
    kit.box('matte', c2, -hw, hw, 0.3, 0.3 + hh, -1.2, -0.98); // lapide in testa (lato nord)
    if (arch) kit.halfDisk('matte', c2, 0, 0.3 + hh, hw, -1.2, -0.98, 10);
    if (r() < 0.35) cross(kit, 0, 0.3 + hh + (arch ? hw : 0), -1.09, 0.45, c2 === '#3a3a3c' ? '#b8a060' : c2);
    kit.box('dark', '#2a2622', -0.16, 0.16, 0.3 + hh * 0.55, 0.3 + hh * 0.75, -0.979, -0.975); // foto ovale e nome
    if (r() < 0.75) kit.box('leaf', flowers[Math.floor(r() * flowers.length)], -0.28, -0.04, 0.4, 0.72, -0.9, -0.66); // fiori
    if (r() < 0.6) kit.box('matte', '#c8302a', 0.12, 0.24, 0.4, 0.58, -0.88, -0.76); // lumino rosso
    col.addPolygon(boxPolyRot(x, -y, 0.5, 1.15, rotUV), 0.45);
  }
  I();
  // tomba di famiglia della storia: cappa in granito scuro con l'angelo
  {
    kit.base = M(tomb[0], tomb[1]);
    kit.box('matte', '#4a4846', -1.3, 1.3, 0, 0.45, -1.4, 1.4);
    kit.box('matte', '#5a5856', -1.15, 1.15, 0.45, 0.55, -1.25, 1.25);
    kit.box('matte', '#4a4846', -1.1, 1.1, 0.45, 2.1, -1.7, -1.35);
    kit.prism('matte', '#4a4846', [[-1.1, 2.1], [1.1, 2.1], [0, 2.6]], -1.7, -1.35);
    kit.box('metal', '#b8a060', -0.6, 0.6, 1.5, 1.7, -1.34, -1.32); // nome in bronzo
    statue(kit, 0, 2.6, -1.52, 0.75);
    for (const k of [-0.8, 0.8]) kit.box('matte', '#c8302a', k - 0.08, k + 0.08, 0.55, 0.78, 1.0, 1.16);
    I();
    const [x, y] = D(tomb[0], tomb[1]); col.addPolygon(boxPolyRot(x, -y, 1.3, 1.6, rotUV), 0.6);
  }
  // croce monumentale all'incrocio dei viali
  { kit.base = M(0, 86); kit.box('matte', '#bdb6a6', -1.6, 1.6, 0, 0.4, -1.6, 1.6); kit.box('matte', '#d6cfbf', -0.8, 0.8, 0.4, 1.2, -0.8, 0.8); cross(kit, 0, 1.2, 0, 5.2, '#e9e5da'); I();
    const [x, y] = D(0, 86); col.addPolygon(boxPolyRot(x, -y, 1.6, 1.6, rotUV), 6); }
  // cipressi lungo il viale centrale e il trasversale; fontanella e cestini
  for (let v = 8; v < 148; v += 11) for (const k of [-1, 1]) { if (Math.abs(v - 86) < 5) continue; const [x, y] = D(k * 3.4, v); if (inPoly(P, x, y) && !inBuilding(x, y)) tryTree(x, y, (px, pz) => cypress(kit, px, pz, 8 + r() * 3)); }
  for (let u = -60; u < 70; u += 14) { if (Math.abs(u) < 6) continue; const [x, y] = D(u, 89.6); if (inPoly(P, x, y) && polyEdgeDist(P, x, y) > 3 && !inBuilding(x, y)) tryTree(x, y, (px, pz) => cypress(kit, px, pz, 7 + r() * 2)); }
  { kit.base = M(2.6, 6); kit.box('matte', '#8a8884', -0.3, 0.3, 0, 0.9, -0.3, 0.3); kit.box('metal', '#6a6a66', -0.05, 0.05, 0.9, 1.15, -0.05, 0.25); kit.box('matte', '#2a5a3a', 0.8, 1.4, 0, 0.9, -0.4, 0.2); I(); }
  // --- parcheggio a ovest (anello di strade OSM 43/512): asfalto, stalli, aiuola con l'albero
  {
    const pk = [[66, -305], [82, -302], [88, -341], [72, -343]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(pk.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.05, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#77746f', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 })); m.receiveShadow = true; scene.add(m);
    const lr = Math.atan2(-39, 6); // lato lungo (verso sud)
    for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13; for (const [x0, y0, x1, y1] of [[66, -305, 72, -343], [82, -302, 88, -341]]) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; kit.base = new THREE.Matrix4().makeRotationY(lr).setPosition(x, 0, -y); kit.box('matte', '#ecebe6', -0.06, 0.06, 0.05, 0.065, x0 < 70 ? 0 : -5, x0 < 70 ? 5 : 0); } }
    I();
    tryTree(77, -322, (px, pz) => addTree('broad', px, pz, 7, { tint: leafTint('#4a7a34', 0.66), w: 0.9 }));
    o.pole(73, -346, 0.15, 0.99, ['parking']);
  }
  // --- cabina elettrica a torre all'angolo sud-ovest (foto 103): bianca, fori di ventilazione, isolatori e fili
  {
    kit.base = new THREE.Matrix4().makeRotationY(rotUV).setPosition(88.8, 0, 346.6);
    kit.box('plaster', '#efede6', -1.5, 1.5, 0, 8.2, -1.5, 1.5);
    kit.box('matte', '#d9d6ce', -1.75, 1.75, 8.2, 8.5, -1.75, 1.75);
    for (const x of [-0.8, 0, 0.8]) kit.disk('dark', '#2a2a2a', x, 7.3, 0.17, 1.5, 1.53, 10);
    kit.box('dark', '#5a6066', -0.5, 0.5, 0, 2.2, 1.5, 1.53);
    for (const x of [-0.9, 0, 0.9]) { kit.box('metal', '#7a6a5a', x - 0.04, x + 0.04, 6.0, 6.6, 1.5, 2.1); kit.disk('matte', '#6a4a3a', x, 6.6, 0.08, 1.95, 2.15, 8); }
    I(); col.addPolygon(boxPolyRot(88.8, 346.6, 1.6, 1.6, rotUV), 8.5);
  }
  // cassonetti verdi del verde (foto 091/097)
  for (const [x, y] of [[183, -331.6], [185.4, -331.3]]) { kit.base = new THREE.Matrix4().makeRotationY(rotUV).setPosition(x, 0, -y); kit.box('matte', '#2f6a3a', -0.6, 0.6, 0.1, 1.25, -0.5, 0.5); kit.box('matte', '#2a5a32', -0.65, 0.65, 1.25, 1.32, -0.55, 0.55); I(); col.addPolygon(boxPolyRot(x, -y, 0.65, 0.55, rotUV), 1.3); }
  for (let s = 20; s < 240; s += 36) lamp(s, 1);
  o.pole(...facing(60, 1, 3.4, false), ['limit50']);
  // --- muro di fondo della strada bianca: dall'angolo nord-est del cimitero verso nord fino alla ferrovia,
  // stesso disegno della cinta (ciottoli a spina di pesce fra corsi di mattoni), chiude il piazzale e i campi a est
  {
    const A = [177, -188], B = [177.6, -138], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), rot = Math.atan2(dy, dx);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(A[0], 0, -A[1]);
    kit.box('herring', '#ffffff', 0, l, 0.25, 2.5, -0.42, 0);
    kit.box('brick', '#e8dcd6', 0, l, 0, 0.25, -0.45, 0.03);
    kit.box('brick', '#e6cfc6', -0.02, l + 0.02, 2.5, 2.62, -0.47, 0.05);
    kit.box('matte', '#8f8a82', -0.02, l + 0.02, 2.62, 2.66, -0.48, 0.06);
    const n = Math.round(l / 6.5);
    for (let k = 0; k <= n; k++) { const x = l * k / n; kit.box('brick', '#e6cfc6', Math.max(0, x - 0.26), Math.min(l, x + 0.26), 0, 2.5, -0.44, 0.02); }
    // pilastro di testata verso la ferrovia, con la copertina in pietra
    kit.box('brick', '#e6cfc6', l - 0.55, l + 0.15, 0, 2.85, -0.56, 0.14);
    kit.box('matte', '#d9d2c2', l - 0.62, l + 0.22, 2.85, 3.0, -0.63, 0.21);
    // edera e rovi alla base, verso i campi
    for (let x = 1; x < l - 1; x += 2 + r() * 3) if (r() < 0.5) hedgeBox(kit, x, x + 1 + r() * 2.5, 0, 0.6 + r() * 1.4, 0.0, 0.5, r() < 0.5 ? 'ivy' : 'wild');
    I();
    const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2;
    col.addPolygon(boxPolyRot(cx - dy / l * 0.21, -(cy + dx / l * 0.21), l / 2 + 0.2, 0.3, rot), 2.7);
  }
  // --- muro di cinta marrone sul lato nord della strada della ferrovia, da via Dante fino all'inizio del campo di grano (x 53):
  // stesso disegno a spina di pesce, ciottoli più scuri e mattoni bruni
  {
    const road = [[-23.9, -223.8], [1.7, -217.0], [23.2, -211.2], [48.7, -204.5], [72.9, -197.4]], OFF = 4.0;
    let acc = 0;
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1], b = road[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L;
      const END = 53, t0 = Math.max(0, 7 - acc), t1 = Math.min(L, END - a[0] > 0 ? (END - a[0]) / tx : 0); acc += L;
      if (t1 - t0 < 0.5) continue;
      const nx = -ty, ny = tx, x0 = a[0] + tx * t0 + nx * OFF, y0 = a[1] + ty * t0 + ny * OFF, l = t1 - t0, rot = Math.atan2(ty, tx);
      kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x0, 0, -y0); // +z = sud (verso la strada), il muro si sviluppa a nord
      kit.box('herring', '#b89478', -0.02, l + 0.02, 0.25, 2.3, -0.42, 0);
      kit.box('brick', '#9a6a4e', -0.02, l + 0.02, 0, 0.25, -0.45, 0.03);
      kit.box('brick', '#946248', -0.04, l + 0.04, 2.3, 2.42, -0.47, 0.05);
      kit.box('matte', '#6e5a4a', -0.04, l + 0.04, 2.42, 2.46, -0.48, 0.06);
      const n = Math.max(1, Math.round(l / 6.5));
      for (let k = 0; k <= n; k++) { const x = l * k / n; kit.box('brick', '#946248', Math.max(-0.02, x - 0.26), Math.min(l + 0.02, x + 0.26), 0, 2.3, -0.44, 0.02); }
      for (const px of [t0 > 0 ? 0 : null, t1 < L ? l : null]) if (px !== null) { kit.box('brick', '#946248', px - 0.35, px + 0.35, 0, 2.65, -0.56, 0.14); kit.box('matte', '#cfc6b4', px - 0.42, px + 0.42, 2.65, 2.8, -0.63, 0.21); } // pilastri di testata: verso via Dante e dove comincia il campo di grano
      for (let x = 1; x < l - 1; x += 3 + r() * 4) if (r() < 0.35) hedgeBox(kit, x, x + 1 + r() * 2, 0, 0.5 + r() * 1.0, 0, 0.45, r() < 0.6 ? 'ivy' : 'wild');
      I();
      const cx = x0 + tx * l / 2 + nx * 0.21, cy = y0 + ty * l / 2 + ny * 0.21;
      col.addPolygon(boxPolyRot(cx, -cy, l / 2 + 0.05, 0.3, rot), 2.5);
    }
  }
  // --- lato nord: piazzale in ghiaia bianca davanti ai due cancelli, campi di grano fino alla ferrovia (CIM_FIELDS)
  {
    // papaveri e fiordalisi sul bordo dei campi verso il piazzale e la strada
    for (const F of CIM_FIELDS) for (let i = 0; i < F.length; i++) {
      const a = F[i], b = F[(i + 1) % F.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      for (let t = 0; t < l; t += 0.5) {
        if (r() > 0.4) continue;
        const d = 0.3 + r() * 1.4, x = a[0] + (b[0] - a[0]) * t / l + nx * d, y = a[1] + (b[1] - a[1]) * t / l + ny * d;
        if (!inPoly(F, x, y)) continue;
        const h = 0.6 + r() * 0.35, c = r() < 0.82 ? '#c81e22' : r() < 0.6 ? '#3a5ac8' : '#f2efe4';
        kit.box('leaf', '#4a6a2a', x - 0.01, x + 0.01, 0, h, -y - 0.01, -y + 0.01);
        kit.box('leaf', c, x - 0.06, x + 0.06, h, h + 0.07, -y - 0.06, -y + 0.06);
      }
    }
    // siepe spontanea sul lato ovest del grano e filare di alberi lungo la massicciata
    kit.base = new THREE.Matrix4().makeRotationY(Math.PI / 2 - 0.02).setPosition(50, 0, 199); hedgeBox(kit, 0, 50, 0, 2.8, -0.9, 0.9, 'wild'); I();
    col.addPolygon(boxPolyRot(50.5, 173.5, 0.9, 25, -0.02), 2.6);
    for (let x = -12; x < 58; x += 5 + r() * 3) tryTree(x, -141.4 + r() * 1.5 + x * 0.022, (px, pz) => addTree(r() < 0.3 ? 'aspen' : 'broad', px, pz, 8 + r() * 5, { tint: leafTint('#4a7a34', 0.6 + r() * 0.2), w: 0.8 + r() * 0.3 }));
    for (let x = 60; x < 176; x += 9 + r() * 12) { if (r() < 0.5) continue; const [px, py] = [x, -143.2 + (x - 60) * 0.022]; kit.base = new THREE.Matrix4().makeRotationY(r() * 3).setPosition(px, 0, -py); hedgeBox(kit, -1.2, 1.2, 0, 1.4 + r(), -0.9, 0.9, 'wild'); I(); }
    // piazzale: lampioni a fungo, cestini, fontanella, panchina e cartello del cimitero
    for (const [x, y] of [[100, -187], [130, -181.5], [160, -175], [174, -186]]) { discLamp(kit, x, y, 6); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 6); }
    const fr = (x, y, rr) => { kit.base = new THREE.Matrix4().makeRotationY(rr).setPosition(x, 0, -y); };
    const wr = Math.atan2(4, 23); // muro nord-est
    fr(158, -189.6, wr); kit.box('matte', '#2f5a3a', -0.35, 0.35, 0, 1.0, -1.0, -0.4); kit.box('matte', '#2a5032', -0.38, 0.38, 1.0, 1.05, -1.03, -0.37); // cestino
    fr(171.5, -188.4, wr); kit.box('matte', '#8a8884', -0.25, 0.25, 0, 0.95, -0.7, -0.2); kit.box('metal', '#6a6a66', -0.04, 0.04, 0.85, 1.05, -0.95, -0.45); kit.box('matte', '#6a6860', -0.45, 0.45, 0, 0.05, -1.3, -0.1); // fontanella
    fr(112, -194.0, Math.atan2(9, 50)); kit.box('dark', '#5a4030', -1.0, 1.0, 0.42, 0.47, -0.9, -0.5); kit.box('dark', '#5a4030', -1.0, 1.0, 0.5, 0.85, -0.52, -0.47); for (const x of [-0.85, 0.85]) kit.box('metal', '#3a3a3a', x - 0.04, x + 0.04, 0, 0.45, -0.9, -0.5); // panchina
    I();
    col.addPolygon(boxPolyRot(158, 188.9, 0.4, 0.35, wr), 1.0);
    col.addPolygon(boxPolyRot(112, 193.3, 1.0, 0.25, Math.atan2(9, 50)), 0.5);
    o.pole(98, -186.6, -0.97, -0.24, ['parking']);
  }
  void at; void local; void stall; void planeMesh; void scene;
  done();
}

// ---------------------------------------------------------------- via Kennedy
function discLamp(kit, x, y, h = 6) { // lampione a fungo: palo grigio e piatto circolare (via delle Magnolie, via degli Ontani)
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  kit.box('metal', '#8d9298', -0.06, 0.06, 0, h, -0.06, 0.06);
  const g = new THREE.CylinderGeometry(0.55, 0.3, 0.16, 16); g.translate(0, h + 0.1, 0); kit.add('metal', g, '#8d9298');
  const l = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 16); l.translate(0, h + 0.01, 0); kit.add('glass', l, '#eef0e6');
  kit.base = new THREE.Matrix4();
}
function edgeDashes(o, s0, s1, col = '#b8443a', step = 3) { // linee di margine rosse tratteggiate (via Kennedy)
  const { kit, chain, W2 } = o;
  for (let s = s0; s < s1; s += step) for (const sd of [-1, 1]) {
    const q = chain.at(s), x = q.x + q.rx * sd * (W2 - 0.35), y = q.y + q.ry * sd * (W2 - 0.35);
    if (o.otherDist(x, y) < 1.5) continue;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
    kit.box('matte', col, -step * 0.3, step * 0.3, 0.1, 0.112, -0.07, 0.07);
  }
  kit.base = new THREE.Matrix4();
}
function kennedyExtras(o) {
  const { kit, col, pole, tryTree, inBuilding, chain, W2 } = o;
  const { at, facing, local, flat, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(7401), I = () => { kit.base = new THREE.Matrix4(); };
  edgeDashes(o, 8, chain.len - 6);
  for (let s = 14; s < chain.len - 5; s += 35) lamp(s, 1);
  pole(...facing(5, 1, W2 + 0.9, false), ['limit30']); pole(...facing(5, -1, W2 + 0.9, true), ['limit30']);
  pole(...facing(chain.len - 8, -1, W2 + 0.9, false), ['noTrucks']);
  flat(2, 22, 1, W2, W2 + 2.2, '#9a8e86'); // marciapiede in autobloccanti rossi e grigi all'angolo (foto v0000)
  // pergola di vite davanti al capannone vetrato (s 24-42)
  { kit.base = local(24, 1, W2 + 3.2);
    for (let x = 0; x <= 18; x += 3) { kit.box('metal', '#5a5a56', x - 0.04, x + 0.04, 0, 2.6, -0.04, 0.04); kit.box('metal', '#5a5a56', x - 0.04, x + 0.04, 2.55, 2.6, -0.04, 2.0); }
    for (let x = 0; x < 18; x += 1.5) hedgeBox(kit, x, x + 1.4, 2.5, 2.95, -0.3, 2.0, 'wild', { dens: 0.5 });
    I(); }
  // alberi dei giardini: magnolia, palme, aceri giapponesi rossi, olivo, ulivi
  tree(10, -1, W2 + 6, 'broad', 8, 1.1, '#2f5a2a');
  for (const [s, sd, off] of [[34, 1, 12], [83, -1, 10], [86, -1, 13], [132, 1, 10], [165, 1, 9], [168, 1, 12]]) { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 6 + r() * 2)); }
  for (const [s, sd] of [[60, -1], [72, 1], [116, 1]]) { const { x, y } = at(s, sd, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.2, r: 1.4, cols: ['#8a2c2a', '#9c3a30'] })); }
  tree(130, -1, W2 + 6, 'broad', 5, 0.8, '#6a7a5a');
  for (const s of [52, 56]) { const { x, y } = at(s, -1, W2 + 3); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.0, r: 1.1, cols: ['#d84a7a', '#e86a8a', '#c8302a'] })); } // azalee
  // cantiere (s 168-190): rete arancione, bagno chimico rosso, cumulo di ghiaia, cartello
  { const M = local(176, -1, W2 + 6); kit.base = M;
    kit.box('matte', '#c8302a', -0.6, 0.6, 0, 2.3, 0, 1.2); kit.box('matte', '#f2f2ee', -0.62, 0.62, 2.3, 2.4, -0.02, 1.22); kit.box('matte', '#f2f2ee', -0.4, 0.4, 1.6, 1.85, -0.03, 0);
    const g = new THREE.ConeGeometry(2.2, 1.3, 10); g.translate(5, 0.65, 4); kit.add('matte', g, '#a9a499');
    I(); const p = at(176, -1, W2 + 6.6); col.addPolygon(boxPolyRot(p.x, -p.y, 0.7, 0.7, 0), 2.4); }
  void inBuilding; void pole;
  done();
}

// ---------------------------------------------------------------- via delle Magnolie
function magnolieExtras(o, west) {
  const { kit, col, tryTree, chain, W2, scene } = o;
  const { at, facing, local, flat, stall, tree, done } = streetHelpers(o);
  const r = mulberry(7502), I = () => { kit.base = new THREE.Matrix4(); };
  for (let s = 10; s < chain.len - 4; s += 33) { const { x, y } = at(s, -1, W2 + 1.75); if (!o.inBuilding(x, y) && o.otherDist(x, y) > 2) { discLamp(kit, x, y); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 6); } }
  if (!west) { edgeDashes(o, chain.len - 10, chain.len - 2, '#b8443a', 1.2); done(); return; }
  // piazzale di parcheggio all'inizio (foto v0000): asfalto, stalli, albero fiorito, cartello del passaggio pedonale
  flat(2, 30, -1, W2 + 2, W2 + 18, '#6e6c68');
  for (let s = 4; s < 28; s += 2.6) stall(s, -1, W2 + 7, 5);
  { const { x, y } = at(14, -1, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3.2, r: 1.8, cols: ['#8a4a5a', '#a05a6a', '#6a3a3a'] })); }
  o.pole(...facing(9, -1, W2 + 1.6, false), ['pedestrian']);
  for (let s = 40; s < 120; s += 16) { const { x, y } = at(s, 1, W2 + 9 + r() * 20); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.6, r: 1.3 })); } // alberelli nel prato
  // campo da calcio di allenamento (OSM) con le porte, sabbia del beach volley, pallone pressostatico bianco
  const W3 = (x, y) => [x, -y];
  const goal = (a, b, w = 7.3, h = 2.44) => { // porta al centro del lato a-b (dati), aperta verso l'interno
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(...[mx, 0, -my]);
    for (const x of [-w / 2, w / 2]) kit.box('metal', '#f4f4f0', x - 0.06, x + 0.06, 0, h, -0.06, 0.06);
    kit.box('metal', '#f4f4f0', -w / 2 - 0.06, w / 2 + 0.06, h - 0.12, h, -0.06, 0.06);
    for (const x of [-w / 2, w / 2]) kit.box('metal', '#c9ccd0', x - 0.03, x + 0.03, 0, 0.05, 0, 1.8);
    kit.box('dark', '#d8d8d2', -w / 2, w / 2, 0.05, h - 0.1, 1.78, 1.8); // rete
    I(); const p = W3(mx, my); col.addPolygon(boxPolyRot(p[0], p[1], w / 2, 0.15, rot), h);
  };
  const pitch = (Q, lines = true) => { // Q: 4 vertici (dati) del rettangolo; righe bianche lungo il bordo e la metà
    if (lines) for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(a[0], 0, -a[1]); kit.box('matte', '#f0f0ea', 0, l, 0.1, 0.112, -0.06, 0.06); }
    I();
  };
  const fq = [[-526, -387], [-498, -426], [-568, -479], [-597, -438]];
  pitch(fq);
  goal(fq[0], fq[1], 5); goal(fq[2], fq[3], 5);
  for (const Q of [[[-502, -376], [-480, -407], [-495, -418], [-518, -388]], [[-502, -376], [-488, -365], [-466, -396], [-480, -407]]]) pitch(Q);
  { // beach volley: sabbia, rete, pali
    const Q = [[-501, -328], [-494, -324], [-481, -348], [-487, -352]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(Q.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.06, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#d9c9a0', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 })); m.receiveShadow = true; scene.add(m);
    const a = [(Q[0][0] + Q[3][0]) / 2, (Q[0][1] + Q[3][1]) / 2], b = [(Q[1][0] + Q[2][0]) / 2, (Q[1][1] + Q[2][1]) / 2];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(mx, 0, -my);
    for (const x of [-4.6, 4.6]) kit.box('metal', '#c9ccd0', x - 0.05, x + 0.05, 0, 2.6, -0.05, 0.05);
    kit.box('dark', '#2a2a2a', -4.5, 4.5, 1.6, 2.43, -0.01, 0.01); kit.box('matte', '#f2f2ee', -4.5, 4.5, 2.36, 2.43, -0.02, 0.02);
    I();
  }
  { // pallone bianco (tensostruttura) sul campo ovale: semi-ellissoide con le costole
    const cx = -459.5, cy = -375.5, phi = Math.atan2(29, 35);
    const g = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(9.5, 9, 21); g.rotateY(phi); g.translate(cx, 0, -cy); kit.add('matte', g, '#eeeee8');
    for (let k = -18; k <= 18; k += 3) { const t = new THREE.TorusGeometry(1, 0.012, 4, 24, Math.PI); const z = k / 21, s = Math.sqrt(Math.max(0, 1 - z * z)); t.scale(9.55 * s, 9.05 * s, 1); t.translate(0, 0, k); t.rotateY(phi); t.translate(cx, 0, -cy); kit.add('matte', t, '#b8bab8'); }
    col.addPolygon(boxPolyRot(cx, -cy, 20, 9, Math.atan2(-35, 29)), 9);
  }
  // pali dei fari del campo e grandi tigli/ippocastani lungo la rete (foto v0105_Lt, v0175_Lt)
  for (const p of [[-523, -392], [-503, -423], [-571, -474], [-592, -444]]) { kit.base = new THREE.Matrix4().makeTranslation(p[0], 0, -p[1]); kit.box('metal', '#a9aeb2', -0.1, 0.1, 0, 12, -0.1, 0.1); kit.box('metal', '#8d9298', -0.6, 0.6, 11.4, 12.2, -0.2, 0.2); I(); col.addPolygon(boxPolyRot(p[0], -p[1], 0.2, 0.2, 0), 12); }
  for (let s = 104; s < 180; s += 12) tree(s, -1, W2 + 6 + r() * 3, 'broad', 10 + r() * 3, 1.3, '#3f6a2e');
  // alberi giovani nei prati, pioppi in fondo
  for (let s = 140; s < 175; s += 7) { const { x, y } = at(s, 1, W2 + 8 + r() * 14); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.2, r: 1.2, cols: ['#6a8a3a', '#7a9a44'] })); }
  done(); void W3;
}

// ---------------------------------------------------------------- via degli Ontani
function ontaniExtras(o) {
  const { kit, col, tryTree, chain, W2 } = o;
  const { at, facing, local, tree, done } = streetHelpers(o);
  const r = mulberry(7603), I = () => { kit.base = new THREE.Matrix4(); };
  for (let s = 12; s < chain.len - 4; s += 34) { const { x, y } = at(s, 1, W2 + 1.75); if (!o.inBuilding(x, y) && o.otherDist(x, y) > 2) { discLamp(kit, x, y); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 6); } }
  // mini rotatoria all'incrocio con via delle Magnolie e via dell'Unità d'Italia (anello OSM 341)
  { const cx = -339, cy = -398; const g = new THREE.CylinderGeometry(5.2, 5.4, 0.22, 28); g.translate(cx, 0.11, -cy); kit.add('matte', g, '#bdb8ae');
    const g2 = new THREE.CylinderGeometry(4.9, 4.9, 0.05, 28); g2.translate(cx, 0.245, -cy); kit.add('leaf', g2, '#5f7a3a');
    col.addPolygon(boxPolyRot(cx, -cy, 3.6, 3.6, 0.4), 0.3);
    kit.base = new THREE.Matrix4().makeTranslation(cx, 0, -cy + 4.2); kit.box('matte', '#e8c020', -0.15, 0.15, 0, 0.9, -0.15, 0.15); I();
    o.pole(cx, cy - 4.2, 0, -1, ['keepRight']); }
  // terreno in vendita col cartello (s 70, lato est), serra a tunnel (s 210-245, lato est)
  { kit.base = local(72, -1, W2 + 6); for (const x of [-0.9, 0.9]) kit.box('matte', '#6a5a46', x - 0.05, x + 0.05, 0, 2.4, -0.05, 0.05); kit.box('matte', '#2a6a3a', -1.0, 1.0, 1.4, 2.2, 0.05, 0.08); I();
    const m = o.planeMesh(1.9, 0.7, textTex('VENDESI', { bg: '#2a6a3a', fg: '#f4f4f0', font: 'bold 80px Arial', w: 512, h: 190 })); m.matrix.copy(local(72, -1, W2 + 6)).multiply(new THREE.Matrix4().makeTranslation(0, 1.8, 0.09).multiply(new THREE.Matrix4().makeRotationY(Math.PI))); o.scene.add(m); }
  { const M = local(226, -1, W2 + 9); kit.base = M; const rr = 2.6;
    const g = new THREE.CylinderGeometry(rr, rr, 30, 16, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.85, 1); kit.add('glass', g, '#e4e8e4');
    for (let x = -15; x <= 15; x += 3) { const t = new THREE.TorusGeometry(rr, 0.03, 4, 16, Math.PI); t.rotateY(Math.PI / 2); t.scale(1, 0.85, 1); t.translate(x, 0, 0); kit.add('metal', t, '#9aa0a5'); }
    I(); const p = at(226, -1, W2 + 9); col.addPolygon(boxPolyRot(p.x, -p.y, 15, rr, Math.atan2(p.q.ty, p.q.tx)), 2.2); }
  for (const [s, off] of [[100, 6], [118, 8], [150, 7], [176, 5], [254, 9], [262, 6]]) tree(s, 1, W2 + off, 'broad', 6 + r() * 3, 0.9, '#4a7a34');
  for (const s of [268, 276]) { const { x, y } = at(s, 1, W2 + 7); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 6)); }
  for (const s of [40, 84, 138, 196]) { const { x, y } = at(s, -1, W2 + 8 + r() * 10); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3, r: 1.6 })); }
  o.pole(...facing(212, -1, W2 + 1.0, false), ['pedestrian']);
  done();
}

// ---------------------------------------------------------------- via dell'Unità d'Italia
const UNITA_TRENCH = [[-389.5, -255.9], [-427.8, -181.8], [-453.0, -127.9], [-506.5, -22.2]];
function unitaExtras(o, north) {
  const { kit, col, tryTree, chain, W2, world } = o;
  const { at, facing, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(7704);
  for (let s = 10; s < chain.len - 4; s += 34) lamp(s, 1, W2 + 2.4);
  if (!north) {
    // filare di frassini e platani giovani sul prato davanti al supermercato (foto 058-070)
    for (let s = 36; s < 128; s += 9) tree(s, 1, W2 + 7 + r() * 1.5, 'broad', 8 + r() * 2, 0.8, '#5a8a3a');
    for (const s of [60, 96]) tree(s, -1, W2 + 9, 'broad', 7, 0.9, '#4a7a34');
    // totem alto arancione delle insegne (generico) all'ingresso della trincea
    { const { q, x, y } = at(chain.len - 6, 1, W2 + 5); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
      kit.box('matte', '#e2e0da', -0.5, 0.5, 0, 7.5, -0.5, 0.5); kit.box('matte', '#e8742a', -0.52, 0.52, 4.6, 7.2, -0.52, 0.52); kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.55, 0.55, 0), 7.5); }
    o.pole(...facing(6, 1, W2 + 1.0, false), ['limit50']);
  }
  // sopra la trincea: siepi di leyland dietro la rete e lampioni sui cigli (sottopasso in underpass.js)
  if (!north) {
    const res = routeChain(world.map, UNITA_TRENCH);
    if (res) {
      const T = res.chain;
      for (let s = 30; s < T.len - 20; s += 4) for (const [sd, off] of [[-1, 4.9], [1, 6.9]]) {
        if (s > 78 && s < 152) continue; // galleria: sopra passano i binari e via Roma
        if (r() < 0.25) continue;
        const q = T.at(s), x = q.x + q.rx * sd * off, y = q.y + q.ry * sd * off;
        if (o.inBuilding(x, y) || o.otherDist(x, y) < 2.5) continue;
        kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
        hedgeBox(kit, -2.1, 2.1, 0, 3.4 + r() * 1.6, -0.8, 0.8, 'leyland');
      }
      kit.base = new THREE.Matrix4();
      for (let s = 20; s < T.len - 10; s += 30) { if (s > 74 && s < 156) continue; const q = T.at(s), x = q.x + q.rx * 6.6, y = q.y + q.ry * 6.6; if (!o.inBuilding(x, y)) { streetLamp(kit, x, y, -q.rx, -q.ry); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9); } }
    }
  }
  if (north) for (let s = 30; s < chain.len; s += 22) tree(s, -1, W2 + 7 + r() * 4, 'broad', 9 + r() * 4, 1.1, '#3f6a2e');
  void tryTree;
  done();
}

// ---------------------------------------------------------------- via Primo Maggio e il campo sportivo
const PM_MAIN = [[-783, 105], [-726, 121], [-754, 222], [-812, 206]]; // campo principale (OSM), lati corti 0-1 e 2-3
const PM_TRAIN = [[-831, 121], [-803, 128], [-821, 202], [-850, 195]];
function pmExtras(o) {
  const { kit, col, tryTree, inBuilding, chain, W2, scene } = o;
  const { at, facing, local, flat, stall, car, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(7805), I = () => { kit.base = new THREE.Matrix4(); };
  for (let s = 12; s < chain.len - 4; s += 36) lamp(s, 1);
  // tratto del campo: s dove l'asse passa davanti al complesso (x -860 .. -713)
  const sA = chain.project(-858, 62).s, sB = chain.project(-712, 90).s;
  // striscia di parcheggio a pettine tra la via e il muro di cinta (foto 088-106)
  flat(sA, sB, -1, W2, W2 + 6.2, '#6e6c68');
  for (let s = sA + 2; s < sB - 2; s += 2.5) stall(s, -1, W2 + 0.4, 5.4);
  // muro di cinta a pannelli prefabbricati in cemento, pilastri a H ogni 2,5 m, alto 2,6 m
  const gates = [sA + (sB - sA) * 0.55, sA + (sB - sA) * 0.82];
  for (let s = sA; s < sB - 0.1; s += 2.5) {
    const isGate = gates.some((g) => s >= g - 3 && s < g + 3);
    kit.base = local(s, -1, W2 + 6.4);
    kit.box('matte', '#bdb8ac', -0.12, 0.12, 0, 2.75, 0, 0.28);
    if (isGate) continue;
    for (let k = 0; k < 5; k++) { const y = k * 0.52; kit.box('matte', k % 2 ? '#c4bfb3' : '#bab5a9', 0.12, 2.38, y, y + 0.5, 0.06, 0.2); }
    if (r() < 0.25) kit.box('matte', '#7a8060', 0.3 + r(), 1.8, 0, 0.4 + r() * 0.8, 0.2, 0.21); // muffa e macchie
    const p = at(s + 1.25, -1, W2 + 6.55); col.addPolygon(boxPolyRot(p.x, -p.y, 1.3, 0.15, Math.atan2(p.q.ty, p.q.tx)), 2.6);
  }
  I();
  // cancelli in lamiera blu (due carrai e il pedonale), bandiera, bacheca, contenitore degli abiti usati
  for (const g of gates) {
    kit.base = local(g, -1, W2 + 6.5);
    kit.box('metal', '#3a6ab0', -2.9, -0.05, 0, 2.6, 0.08, 0.14); kit.box('metal', '#3a6ab0', 0.05, 2.9, 0, 2.6, 0.08, 0.14);
    for (let x = -2.8; x < 2.9; x += 0.4) kit.box('metal', '#2f5a98', x, x + 0.04, 0.1, 2.5, 0.14, 0.16);
    I();
    const p = at(g, -1, W2 + 6.55); col.addPolygon(boxPolyRot(p.x, -p.y, 3, 0.15, Math.atan2(p.q.ty, p.q.tx)), 2.6);
  }
  { kit.base = local(gates[0] + 6, -1, W2 + 7.2); kit.box('metal', '#d9dcdd', -0.06, 0.06, 0, 11, -0.06, 0.06); I();
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({ map: canvasTex('flagIT', 96, 64, (g) => { g.fillStyle = '#1e8a3e'; g.fillRect(0, 0, 32, 64); g.fillStyle = '#f4f4f0'; g.fillRect(32, 0, 32, 64); g.fillStyle = '#c8202a'; g.fillRect(64, 0, 32, 64); }), side: THREE.DoubleSide, roughness: 0.8 }));
    fl.matrixAutoUpdate = false; fl.matrix.copy(local(gates[0] + 6, -1, W2 + 7.2)).multiply(new THREE.Matrix4().makeTranslation(0.78, 10.4, 0)); scene.add(fl);
    const p = at(gates[0] + 6, -1, W2 + 7.2); col.addPolygon(boxPolyRot(p.x, -p.y, 0.1, 0.1, 0), 11); }
  { kit.base = local(gates[1] - 6, -1, W2 + 6.2); kit.box('matte', '#6a5a46', -0.9, 0.9, 0.9, 2.1, -0.06, 0); kit.box('matte', '#f2efe6', -0.8, 0.8, 1.0, 2.0, -0.07, -0.06); for (let i = 0; i < 4; i++) kit.box('matte', ['#e8c020', '#c8302a', '#2a5aa8', '#f4f4f0'][i], -0.7 + i * 0.38, -0.4 + i * 0.38, 1.2 + (i % 2) * 0.3, 1.6 + (i % 2) * 0.3, -0.075, -0.07); I(); }
  { kit.base = local(sA + 8, -1, W2 + 5.6); kit.box('matte', '#3e9a5a', -0.8, 0.8, 0, 1.9, -0.6, 0.6); kit.box('matte', '#2e7a46', -0.82, 0.82, 1.9, 2.05, -0.62, 0.62); I(); const p = at(sA + 8, -1, W2 + 5.6); col.addPolygon(boxPolyRot(p.x, -p.y, 0.8, 0.6, Math.atan2(p.q.ty, p.q.tx)), 2); }
  o.pole(...facing(sA + 14, -1, W2 + 6.0, true), ['parking', 'noParking']);
  o.pole(...facing(gates[1] + 8, -1, W2 + 6.0, true), ['parking', 'noParking']);
  for (const s of [sA + 20, sA + 52, sB - 30]) car(s, -1, W2 + 3.2, true);
  // platani capitozzati dentro il muro (foto 078-100)
  for (let s = sA + 6; s < sB - 4; s += 9) tree(s, -1, W2 + 9.5, 'broad', 8 + r() * 2, 1.4, '#6a7a4a');
  // --- campo principale: erba a strisce, righe, porte, panchine, recinzione bassa, reti parapalloni, torri faro
  const Q = PM_MAIN, A0 = [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], A1 = [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2];
  const len = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]), wid = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), rot = Math.atan2(A1[1] - A0[1], A1[0] - A0[0]);
  const C = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2];
  const PM = new THREE.Matrix4().makeRotationY(rot).setPosition(C[0], 0, -C[1]); // x lungo il campo, z di traverso
  const L2 = len / 2 - 3, W2p = wid / 2 - 3;
  kit.base = PM;
  kit.noRoad = true; // righe del campo: gesso sull'erba, non segnaletica
  for (let x = -L2, k = 0; x < L2 - 0.01; x += (2 * L2) / 14, k++) kit.box('matte', k % 2 ? '#4a7a34' : '#557f3a', x, x + (2 * L2) / 14, 0.09, 0.1, -W2p - 2.5, W2p + 2.5);
  const line = (x0, x1, z0, z1) => kit.box('matte', '#f2f2ec', Math.min(x0, x1) - 0.06, Math.max(x0, x1) + 0.06, 0.1, 0.112, Math.min(z0, z1) - 0.06, Math.max(z0, z1) + 0.06);
  line(-L2, L2, -W2p, -W2p); line(-L2, L2, W2p, W2p); line(-L2, -L2, -W2p, W2p); line(L2, L2, -W2p, W2p); line(0, 0, -W2p, W2p);
  for (const sx of [-1, 1]) { const e = sx * L2; line(e, e - sx * 16.5, -20.15, -20.15); line(e, e - sx * 16.5, 20.15, 20.15); line(e - sx * 16.5, e - sx * 16.5, -20.15, 20.15); line(e, e - sx * 5.5, -9.15, -9.15); line(e, e - sx * 5.5, 9.15, 9.15); line(e - sx * 5.5, e - sx * 5.5, -9.15, 9.15); kit.box('matte', '#f2f2ec', e - sx * 11 - 0.15, e - sx * 11 + 0.15, 0.1, 0.112, -0.15, 0.15); }
  for (let a = 0; a < 48; a++) { const t0 = a / 48 * Math.PI * 2, t1 = (a + 1) / 48 * Math.PI * 2, x0 = Math.cos(t0) * 9.15, z0 = Math.sin(t0) * 9.15, x1 = Math.cos(t1) * 9.15, z1 = Math.sin(t1) * 9.15; const g = new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0) + 0.05, 0.01, 0.12); g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, 0.106, (z0 + z1) / 2); kit.add('matte', g, '#f2f2ec'); }
  kit.noRoad = false;
  for (const sx of [-1, 1]) { // porte regolamentari con la rete
    const e = sx * L2;
    for (const z of [-3.66, 3.66]) kit.box('metal', '#f6f6f2', e - 0.06, e + 0.06, 0, 2.44, z - 0.06, z + 0.06);
    kit.box('metal', '#f6f6f2', e - 0.06, e + 0.06, 2.32, 2.44, -3.72, 3.72);
    kit.box('dark', '#dcdcd6', e + sx * 1.9, e + sx * 1.92, 0.05, 2.0, -3.66, 3.66);
    for (const z of [-3.66, 3.66]) kit.box('dark', '#dcdcd6', Math.min(e, e + sx * 1.9), Math.max(e, e + sx * 1.9), 0.05, 2.3, z - 0.01, z + 0.01);
    for (const z of [-W2p, W2p]) { kit.box('metal', '#e8e020', e - 0.02, e + 0.02, 0, 1.5, z - 0.02, z + 0.02); kit.box('matte', '#e8c020', e, e + 0.02, 1.2, 1.5, z, z + 0.35); } // bandierine
    // rete parapalloni alta dietro la porta
    for (let z = -18; z <= 18; z += 6) kit.box('metal', '#9aa0a5', e + sx * 8 - 0.07, e + sx * 8 + 0.07, 0, 9, z - 0.07, z + 0.07);
    for (let y = 1.2; y <= 9; y += 0.8) kit.box('dark', '#3a3e40', e + sx * 8 - 0.012, e + sx * 8 + 0.012, y - 0.012, y + 0.012, -18, 18); // rete a maglie larghe
    for (let z = -18; z <= 18; z += 0.9) kit.box('dark', '#3a3e40', e + sx * 8 - 0.012, e + sx * 8 + 0.012, 1.2, 9, z - 0.012, z + 0.012);
  }
  // transenna bassa a tubi attorno al campo, panchine coperte sul lato est
  for (const z of [-W2p - 3, W2p + 3]) { kit.box('metal', '#c9ccd0', -L2 - 4, L2 + 4, 1.05, 1.1, z - 0.03, z + 0.03); for (let x = -L2 - 4; x <= L2 + 4; x += 2.5) kit.box('metal', '#c9ccd0', x - 0.03, x + 0.03, 0, 1.1, z - 0.03, z + 0.03); }
  for (const x of [-9, 9]) { const z = W2p + 4.8; kit.box('glass', '#b8c4cc', x - 3, x + 3, 0, 2.1, z + 0.6, z + 0.65); kit.box('metal', '#c9ccd0', x - 3, x + 3, 2.1, 2.16, z - 0.6, z + 0.65); kit.box('matte', '#2a4a8a', x - 2.8, x + 2.8, 0.45, 0.5, z - 0.1, z + 0.5); }
  // tribunetta coperta sul lato ovest: quattro gradoni e la pensilina
  { const z0 = -W2p - 5; for (let k = 0; k < 4; k++) kit.box('matte', '#bdb8ac', -15, 15, 0, 0.45 * (k + 1), z0 - k * 0.8 - 0.8, z0 - k * 0.8); for (let x = -15; x <= 15; x += 5) kit.box('metal', '#6a6e72', x - 0.08, x + 0.08, 0, 5.2, z0 - 3.4, z0 - 3.2); kit.box('metal', '#9aa0a5', -15.5, 15.5, 5.2, 5.35, z0 - 3.6, z0 + 0.6); for (let k = 0; k < 4; k++) for (let x = -14.5; x < 14.5; x += 0.5) kit.box('matte', k % 2 ? '#2a5aa8' : '#c8202a', x, x + 0.4, 0.45 * (k + 1), 0.45 * (k + 1) + 0.35, z0 - k * 0.8 - 0.6, z0 - k * 0.8 - 0.25); }
  I();
  for (const [lx, lz, hx, hz] of [[0, -W2p - 7.4, 15.5, 2], [L2 + 8, 0, 0.1, 18], [-L2 - 8, 0, 0.1, 18]]) { const p = new THREE.Vector3(lx, 0, lz).applyMatrix4(PM); col.addPolygon(boxPolyRot(p.x, p.z, hx, hz, rot), 3); }
  for (const sx of [-1, 1]) for (const z of [-3.66, 3.66]) { const p = new THREE.Vector3(sx * L2, 0, z).applyMatrix4(PM); col.addPolygon(boxPolyRot(p.x, p.z, 0.1, 0.1, 0), 2.5); }
  // quattro torri faro a traliccio agli angoli
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const p = new THREE.Vector3(sx * (L2 - 12), 0, sz * (W2p + 7)).applyMatrix4(PM);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(p.x, 0, p.z);
    lattice(kit, '#a9aeb2', 0.9, 0.35, 20, 1.2, 0.05);
    kit.box('metal', '#8d9298', -1.6, 1.6, 19.6, 21.2, -0.3 * sz, 0.2 * sz);
    for (let i = 0; i < 6; i++) kit.box('glass', '#eef0e6', -1.4 + (i % 3) * 0.95, -0.6 + (i % 3) * 0.95, 19.8 + Math.floor(i / 3) * 0.7, 20.4 + Math.floor(i / 3) * 0.7, -0.32 * sz, -0.3 * sz);
    I(); col.addPolygon(boxPolyRot(p.x, p.z, 0.6, 0.6, 0), 20);
  }
  // --- campo di allenamento a ovest: righe e porte
  { const T = PM_TRAIN; for (let i = 0; i < 4; i++) { const a = T[i], b = T[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(b[1] - a[1], b[0] - a[0])).setPosition(a[0], 0, -a[1]); kit.box('matte', '#f2f2ec', 0, l, 0.1, 0.112, -0.06, 0.06); }
    for (const [a, b] of [[T[0], T[1]], [T[2], T[3]]]) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, rr = Math.atan2(b[1] - a[1], b[0] - a[0]); kit.base = new THREE.Matrix4().makeRotationY(rr).setPosition(mx, 0, -my); for (const x of [-2.5, 2.5]) kit.box('metal', '#f6f6f2', x - 0.05, x + 0.05, 0, 2, -0.05, 0.05); kit.box('metal', '#f6f6f2', -2.55, 2.55, 1.9, 2, -0.05, 0.05); I(); col.addPolygon(boxPolyRot(mx, -my, 2.5, 0.1, rr), 2); }
    I(); }
  // --- verso est: piazzale in ghiaia dietro la recinzione a bacchette zincate (s 725-860), cabina a torre (s 805)
  const sC = chain.project(-700, 95).s;
  for (let s = sC; s < Math.min(chain.len - 30, sC + 130); s += 2.5) { kit.base = local(s, -1, W2 + 1.6); kit.box('metal', '#a9aeb2', 0, 2.5, 1.55, 1.6, -0.02, 0.02); kit.box('metal', '#a9aeb2', 0, 2.5, 0.25, 0.3, -0.02, 0.02); for (let x = 0; x < 2.5; x += 0.13) kit.box('metal', '#a9aeb2', x - 0.012, x + 0.012, 0, 1.65, -0.012, 0.012); I(); const p = at(s + 1.25, -1, W2 + 1.6); if (o.otherDist(p.x, p.y) > 2) col.addPolygon(boxPolyRot(p.x, -p.y, 1.25, 0.08, Math.atan2(p.q.ty, p.q.tx)), 1.6); }
  flat(sC, Math.min(chain.len - 30, sC + 130), -1, W2 + 1.7, W2 + 40, '#a29a88', 0.04);
  { const s = Math.min(chain.len - 34, sC + 102); kit.base = local(s, -1, W2 + 4); kit.box('plaster', '#e9e6dc', -1.5, 1.5, 0, 8.0, 0, 3); kit.box('matte', '#d4d0c6', -1.7, 1.7, 8, 8.3, -0.2, 3.2); for (const x of [-0.7, 0, 0.7]) kit.disk('dark', '#2a2a2a', x, 7.2, 0.15, -0.02, 0.01, 10); I(); const p = at(s, -1, W2 + 5.5); col.addPolygon(boxPolyRot(p.x, -p.y, 1.6, 1.6, Math.atan2(p.q.ty, p.q.tx)), 8.3); }
  // cortile rustico con le cataste di bancali (s 630, lato sud)
  { const s = chain.project(-735, 75).s; kit.base = local(s, 1, W2 + 6); for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) kit.box('matte', i % 2 ? '#8a6a46' : '#9a7a52', k * 1.3, k * 1.3 + 1.2, i * 0.15, i * 0.15 + 0.12, 0, 0.8); I(); }
  for (const [x, y] of [[-760, 70], [-728, 78]]) tryTree(x, y, (px, pz) => addTree('broad', px, pz, 7, { tint: leafTint('#2f5a2a', 0.66), w: 1.0 })); // magnolie
  for (let s = 40; s < 260; s += 47) { const { x, y } = at(s, r() < 0.5 ? 1 : -1, W2 + 9); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 6 + r() * 2)); }
  void inBuilding;
  done();
}
const SUD_SPECS = {
  // via Kennedy (s da est)
  367674089: { h: 3.2, floors: 1, groundH: 3.2, blank: true, wall: '#e9e6de', trim: '#e9e6de', roof: 'gable', roofCol: '#a25a42', eave: 0.3, pitch: 0.35 },
  367670073: { h: 7.6, floors: 2, groundH: 3.6, wall: '#d6d1c4', trim: '#cbc5b6', shutter: '#6a6a66', shutterType: 'roller', closed: 0.6, roof: 'flat', winW: 0.8, winH: 0.9, decorate: peeling },
  367672490: { h: 7.9, floors: 1, groundH: 7.9, blank: true, wall: '#f0efe8', trim: '#e6e4dc', roof: 'flat', decorate: glazedShed },
  367675598: { h: 4.4, floors: 1, wall: '#e7dcc6', trim: '#f0ebe0', shutter: '#6a4a30', shutterType: 'roller', ...SUD_ROOF, eave: 1.0, pitch: 0.28 },
  367672374: { h: 4.4, floors: 1, wall: '#e9dcc2', trim: '#f2ece0', shutter: '#3e6b4a', shutterType: 'roller', ...SUD_ROOF, roofCol: '#7a5446', eave: 1.0, pitch: 0.28, chimneys: 2, pebbleBase: 0.6 },
  367674325: { h: 6.8, floors: 2, wall: '#f2f0ea', trim: '#e4e0d8', shutter: '#8a6a4a', shutterType: 'roller', roof: 'hip', roofCol: '#6e6660', pitch: 0.18, eave: 1.1, balcony: true, railCol: '#2e2e2c' },
  367669930: { h: 4.1, floors: 1, wall: '#efe6d4', trim: '#f4efe4', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#6a4a3e', eave: 1.0, pitch: 0.3 },
  367672756: { h: 6.6, floors: 2, groundH: 3.0, wall: '#f3f1ec', trim: '#eae6de', ground: 'garage', garage: '#d27a2a', garages: 1, shutter: '#a8562a', shutterType: 'roller', roof: 'flat' },
  367671365: SUD_TWIN, 367673077: SUD_TWIN, 367672677: SUD_TWIN,
  367675195: { h: 6.8, floors: 2, wall: '#efe3c8', trim: '#f4ecdc', shutter: '#8a5a3a', shutterType: 'roller', ...SUD_ROOF, decorate: outerStair('#ece4d2') },
  367676041: { h: 6.6, floors: 2, wall: '#f2f0ea', trim: '#e4e0d8', shutter: '#5a5e62', shutterType: 'roller', roof: 'hip', roofCol: '#5e5048', eave: 0.7, pitch: 0.3 },
  367675828: { h: 7.0, floors: 2, wall: '#efe6cf', trim: '#f6f1e6', shutter: '#9a6a3a', shutterType: 'roller', longBalcony: [1], railCol: '#f0f0ea', ...SUD_ROOF },
  367670759: { h: 7.2, floors: 2, groundH: 3.2, wall: '#f1ece0', trim: '#e6dfcf', shutter: '#8a6a3a', shutterType: 'roller', ...SUD_ROOF, decorate: outerStair('#3a3430', '#ede7da') },
  367673989: { h: 4.6, floors: 1, groundH: 4.6, blank: true, wall: '#f0efea', trim: '#f0efea', roof: 'flat', decorate: redTrimShed },
  367676147: { h: 7.0, floors: 2, wall: '#e9cdb0', trim: '#f4ece0', shutter: '#6a4a30', shutterType: 'wood', ...SUD_ROOF, balcony: true, railCol: '#3a3430' },
  367675962: { h: 4.2, floors: 1, groundH: 4.2, blank: true, wall: '#cfcac0', trim: '#cfcac0', roof: 'hip', roofCol: '#9a968e', eave: 0.3, pitch: 0.25, decorate: scaffoldFront },
  367670828: { h: 7.0, floors: 2, wall: '#f2ecd8', trim: '#f6f2e6', shutter: '#3e7a4a', shutterType: 'roller', ...SUD_ROOF, decorate: mbAwnings },
  367672032: { h: 7.4, floors: 2, wall: '#f4eedc', trim: '#f6f2e6', shutter: '#3e7a4a', shutterType: 'roller', ...SUD_ROOF, balcony: true, railCol: '#f2f2ee', decorate: mbAwnings },
  // via delle Magnolie
  367670142: { h: 8.0, floors: 2, groundH: 3.2, wall: '#d9c2a6', trim: '#efe6d8', shutter: '#5a5e62', shutterType: 'roller', ...SUD_ROOF, roofCol: '#7a5446', decorate: brickBalconyBand },
  367671880: { h: 3.4, floors: 1, groundH: 3.4, blank: true, wall: '#ecd27a', trim: '#f2f0ea', roof: 'gable', roofCol: '#b0403a', eave: 0.3, pitch: 0.12, decorate: prefabClub },
  367675898: { h: 7.4, floors: 2, wall: '#e8c870', trim: '#f4efe0', shutter: '#4a5a3a', shutterType: 'wood', ...SUD_ROOF, longBalcony: [1], railCol: '#8a4a32' },
  367670182: { h: 4.6, floors: 1, wall: '#ecebe6', trim: '#b8302a', shutter: '#8a8d90', shutterType: 'roller', roof: 'flat' },
  // via degli Ontani
  367671608: { h: 7.4, floors: 2, wall: '#e9b86a', trim: '#f2ece0', shutter: '#6a3e2a', shutterType: 'wood', ...SUD_ROOF, longBalcony: [1], railCol: '#2e2e2c', pebbleBase: 0.5 },
  367672479: { h: 7.6, floors: 2, wall: '#b8442e', trim: '#f0e6d4', shutter: '#5a3a2c', shutterType: 'wood', ...SUD_ROOF, roofCol: '#7e5040' },
  367672157: { h: 7.4, floors: 2, wall: '#efd3c8', trim: '#f6f1ea', shutter: '#efe8de', shutterType: 'roller', ...SUD_ROOF },
  // spogliatoi del campo di via Primo Maggio
  367670600: { h: 3.6, floors: 1, groundH: 3.6, wall: '#f0eee6', trim: '#d9d6ce', shutter: '#8a8d90', shutterType: 'roller', roof: 'gable', roofCol: '#7a7e82', eave: 0.4, pitch: 0.2 },
  367672163: { h: 3.6, floors: 1, groundH: 3.6, wall: '#f0eee6', trim: '#d9d6ce', shutter: '#8a8d90', shutterType: 'roller', roof: 'gable', roofCol: '#7a7e82', eave: 0.4, pitch: 0.2 },
};
const SUD_CUSTOM = { 367669875: supermarket, ...CIM_CUSTOM };

// ================================================================ via Barina e via Piave (rilievo Street View 2023-2025, fogli in sv2/)
// Via Barina: dal capitello della Madonna (fine di via Dante) verso est. Centro del borgo con la schiera continua sul lato sud,
// il bar col piazzale, i negozi col rivestimento in pietra; poi giardini, case coloniche in rovina, la curva col guardrail,
// l'incrocio con l'isola della telecamera e la stradina tra corti rurali, villette nuove, cantiere con la gru e campi arati coi fossi.
// Via Piave: stradina residenziale senza segnaletica: schiera colonica scrostata all'estremo est, villette anni '70 col timpano
// sulla via, recinzioni in pannelli di cemento traforati, magnolie, aceri rossi, il prato col parcheggio e le ville con le arcate.
const bar3 = (kit, a, b, w, c, mat = 'metal') => { // asta da a a b (coordinate locali del kit)
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
  const g = new THREE.BoxGeometry(w, w, L); g.lookAt(v); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); kit.add(mat, g, c);
};
const bpAwnings = (c1, c2, all = false) => (kit, d) => { // tende a strisce sopra porta-finestre (centrale o tutte)
  const { n, m0, spacing, groundH, floorH } = d;
  const xs = all ? Array.from({ length: n }, (_, i) => m0 + i * spacing) : [m0 + Math.floor(n / 2) * spacing];
  for (const x of xs) for (const y of [groundH - 0.15, groundH + floorH - 0.15]) for (let k = 0; k < 6; k++) {
    const g = new THREE.BoxGeometry(0.25, 0.03, 0.85); g.rotateX(0.5); g.translate(x - 0.625 + k * 0.25, y, 0.4); kit.add('matte', g, k % 2 ? c2 : c1);
  }
};
const pvRoof = (h, eave, pitch, frac = 0.7) => (kit, d) => { // pannelli fotovoltaici sulla falda verso la via
  const { L } = d, a = Math.atan(pitch), dep = 3.2;
  const g = new THREE.BoxGeometry(L * frac, 0.05, dep / Math.cos(a)); g.rotateX(a); g.translate(L / 2, h + (eave + 0.4 + dep / 2) * pitch + 0.09, -0.4 - dep / 2); kit.add('glass', g, '#1c2638');
  for (let x = L * (1 - frac) / 2; x <= L * (1 + frac) / 2 + 0.01; x += 1.0) { const r = new THREE.BoxGeometry(0.03, 0.06, dep / Math.cos(a)); r.rotateX(a); r.translate(x, h + (eave + 0.4 + dep / 2) * pitch + 0.11, -0.4 - dep / 2); kit.add('metal', r, '#b8bcc0'); }
};
const gable70 = (h, rail, a1, a2) => (kit, d) => { // villette anni '70 di via Piave: tre feritoie nel timpano, scala esterna, tende a strisce
  const { L } = d;
  for (const dx of [-0.32, 0, 0.32]) kit.box('dark', '#3a3a38', L / 2 + dx - 0.05, L / 2 + dx + 0.05, h - 1.6, h - 0.75, 0, 0.02);
  outerStair(rail)(kit, d);
  if (a1) bpAwnings(a1, a2)(kit, d);
};
const combine = (...fs) => (kit, d) => { for (const f of fs) { const B = kit.base.clone(); f(kit, d); kit.base = B; } };
function rollShutters(kit, d) { // negozi del centro di Barina: serrande grigie abbassate a metà davanti alle vetrine
  const { L } = d, nb = Math.max(1, Math.floor(L / 4.2)), st = L / nb;
  for (let i = 0; i < nb; i += 2) { const x0 = i * st + 0.35, x1 = (i + 1) * st - 0.35; kit.box('metal', '#9c9ea0', x0, x1, 1.6, 3.2, 0.1, 0.13); for (let y = 1.7; y < 3.2; y += 0.11) kit.box('metal', '#8a8c8e', x0, x1, y, y + 0.012, 0.13, 0.135); }
  kit.box('matte', '#bfb3a0', L * 0.4, L * 0.6, 4.4, 6.2, 0, 0.05); // pannello in pietra a opus incertum al primo piano
  for (let i = 0; i < 14; i++) { const x = L * 0.4 + ((i * 37) % 100) / 100 * L * 0.18, y = 4.5 + ((i * 53) % 100) / 100 * 1.5; kit.box('matte', i % 2 ? '#a89a86' : '#cfc3ae', x, x + 0.3, y, y + 0.2, 0.05, 0.06); }
  kit.box('metal', '#c8ccd0', L - 0.4, L - 0.25, 0, 8.6, 0.1, 0.25); // canna fumaria in acciaio
}
const passage = (x0, w, floor = '#a6533e') => (kit, d) => { // sottoportico: varco nel piano terra verso la corte
  const { L } = d, a = Math.min(Math.max(0.3, x0 < 0 ? L + x0 : x0), L - w - 0.3);
  kit.box('dark', '#2a2622', a, a + w, 0, 3.0, 0, 0.03);
  kit.box('matte', '#e2dccf', a - 0.15, a + w + 0.15, 3.0, 3.2, 0, 0.1);
  kit.box('matte', floor, a, a + w, 0.01, 0.05, 0.03, 1.2); // pavimento in cotto che esce sul marciapiede
};
function orangeFlags(kit, d) { // facciata grigia con le losanghe arancioni (Barina s 49-55)
  const { L, groundH, floorH } = d;
  for (let x = 0.8; x < L - 2.6; x += 4.6) for (let f = 0; f < 2; f++) { const y = groundH + f * floorH + 0.25; kit.prism('matte', '#e08a4a', [[x, y], [x + 1.4, y], [x + 2.2, y + floorH - 0.5], [x + 0.8, y + floorH - 0.5]], 0.005, 0.02); }
  for (let x = 0; x < L; x += 4.6) kit.box('matte', '#cfc5b2', x, x + 0.6, 0, groundH, 0, 0.06); // pilastri rivestiti in blocchi di pietra
}
const floorBands = (c) => (kit, d) => { const { L, groundH, floorH } = d; for (const y of [groundH, groundH + floorH]) kit.box('matte', c, -0.05, L + 0.05, y - 0.06, y + 0.12, 0, 0.07); };
function barMadonnina(kit, d) { // il bar del borgo: tendone in tela terracotta su tutta la facciata, veranda vetrata al primo piano
  const { L, groundH, F, ctx } = d;
  for (let k = 0; k < Math.floor((L - 0.6) / 0.5); k++) { const g = new THREE.BoxGeometry(0.5, 0.04, 2.2); g.rotateX(0.32); g.translate(0.55 + k * 0.5, groundH - 0.2, 1.05); kit.add('matte', g, k % 2 ? '#c8643f' : '#d0704a'); }
  kit.box('matte', '#b85a3a', 0.3, L - 0.3, groundH - 0.95, groundH - 0.65, 2.12, 2.16); // mantovana
  for (const x of [0.4, L - 0.4]) kit.box('metal', '#5a4a3a', x - 0.03, x + 0.03, 0, groundH - 0.6, 2.05, 2.11);
  kit.box('glass', '#a9bcc4', L * 0.62, L - 0.4, groundH + 0.3, groundH + 2.6, 0, 1.6); // veranda vetrata
  for (let x = L * 0.62; x <= L - 0.39; x += 0.9) kit.box('metal', '#e8e8e4', x - 0.03, x + 0.03, groundH + 0.3, groundH + 2.65, 1.57, 1.63);
  kit.box('metal', '#e8e8e4', L * 0.62, L - 0.4, groundH + 2.6, groundH + 2.7, 0, 1.65);
  ctx.sign(F, L * 0.3, groundH + 0.45, 0.12, 2.6, 0.55, 'BAR', { bg: '#f4efe4', fg: '#8a2a1a', font: 'bold 70px Georgia' });
}
function shrineNiche(kit, d) { /* vedi barinaEstExtras: nicchia sul pilastro */ void kit; void d; }

const leanTo = (c) => (kit, d) => { // tettoia in lamiera aggraffata su pali, chiusa da teli ombreggianti neri
  const { L } = d, x0 = L * 0.2, x1 = Math.min(L - 0.3, x0 + 5);
  kit.box('metal', c, x0, x1, 2.6, 2.7, 0, 3.2);
  for (let x = x0; x <= x1; x += 0.45) kit.box('metal', '#4a4038', x, x + 0.03, 2.7, 2.74, 0, 3.2);
  for (const x of [x0 + 0.05, x1 - 0.05]) kit.box('metal', '#3a3a38', x - 0.05, x + 0.05, 0, 2.6, 3.0, 3.1);
  kit.box('dark', '#1e2420', x0, x1, 0.2, 2.5, 3.04, 3.06);
};
const quoins = (c) => (kit, d) => { const { L } = d; for (const x of [0, L - 0.45]) for (let y = 0.2, k = 0; y < 6.0; y += 0.45, k++) kit.box('matte', c, x - 0.02 + (k % 2) * 0.12, x + 0.47, y, y + 0.38, 0, 0.04); };
const stoneBand = (c) => (kit, d) => { const { L } = d; kit.box('matte', c, L * 0.42, L * 0.58, 0, 7.4, 0, 0.05); for (let y = 0.3; y < 7.3; y += 0.32) kit.box('matte', '#8f8d88', L * 0.42, L * 0.58, y, y + 0.02, 0.05, 0.055); };
const brickPiers = (c) => (kit, d) => { const { L } = d, np = Math.max(1, Math.round(L / 3.0)); for (let i = 0; i <= np; i++) { const px = Math.min(L - 0.35, Math.max(0.35, i * L / np)); kit.box('brick', '#ffffff', px - 0.38, px + 0.38, 0, 2.6, -0.02, 0.04); kit.box('matte', c, px - 0.4, px + 0.4, 2.6, 2.7, -0.02, 0.06); } };
const BP_SPECS = {
  // ---------------------------------------------------------------- via Barina, centro del borgo (lato sud: schiera continua)
  367670830: { h: 9.4, floors: 3, wall: '#ece6d7', top: '#e3c27a', trim: '#f2ead2', shutter: '#2f4b3a', shutterType: 'wood', grates: true, roof: 'hip', roofCol: '#8a6a5a', eave: 0.5, pitch: 0.26 },
  367676268: { h: 9.6, floors: 3, wall: '#efe8d6', trim: '#f2ead2', shutter: '#355443', shutterType: 'wood', grates: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.5, pitch: 0.28 },
  367671026: { h: 2.9, floors: 1, wall: '#efe8d6', trim: '#f2ead2', shutter: '#355443', shutterType: 'wood', roof: 'gable', roofCol: '#9a5c44', eave: 0.3, pitch: 0.3 },
  367675023: { h: 7.2, floors: 2, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: '#ece6d8', trim: '#d6cfc0', plinth: '#d6cfc0', shutter: '#7a4a33', shutterType: 'roller', longBalcony: [1], railCol: '#4a4a4a', roof: 'flat', roofCol: '#6a6a68', decorate: rollShutters },
  367673460: { h: 7.0, floors: 2, wall: '#ece6d8', trim: '#d6cfc0', shutter: '#7a4a33', shutterType: 'roller', roof: 'flat', roofCol: '#6a6a68' },
  367676056: { h: 9.8, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#e8a95a', trim: '#f2dcc0', shutter: '#7a4a33', shutterType: 'roller', longBalcony: [1, 2], railCol: '#3a3a3a', roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3, decorate: awningFront('#3d5a3a') },
  367676190: { h: 7.8, floors: 2, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#f0ece4', trim: '#f6f2ea', frame: '#6a4a30', shutter: '#6a4a30', shutterType: 'wood', longBalcony: [1], railCol: '#2e2e2c', roof: 'hip', roofCol: '#b5583f', eave: 0.8, pitch: 0.32, chimneys: 1, decorate: barMadonnina },
  367675261: { h: 9.6, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#eaa560', trim: '#d8d0c0', plinth: '#d8d0c0', shutter: '#7d4c35', shutterType: 'roller', longBalcony: [1, 2], railCol: '#2e2e2c', ac: 0.8, roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.28, decorate: awningFront('#3d5a3a') },
  367674447: { h: 8.2, floors: 2, groundH: 3.2, ground: 'garage', garage: '#3a3a3a', garages: 2, wall: '#efe9df', trim: '#f6f2ea', shutter: '#7a4a33', shutterType: 'roller', roof: 'hip', roofCol: '#a85a40', eave: 0.8, pitch: 0.32, chimneys: 1, decorate: bpAwnings('#c87040', '#e8a070', true) },
  367672836: { h: 9.6, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#a8a8a6', trim: '#cfc5b2', shutter: '#7a4a33', shutterType: 'roller', grates: true, longBalcony: [1, 2], railCol: '#3a3a3a', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.28, decorate: combine(orangeFlags, awningFront('#8a8c8e')) },
  367673740: { h: 9.6, floors: 3, groundH: 3.4, ground: 'shops', noShopSigns: true, wall: '#a3a5a6', top: '#eaa864', trim: '#cfc5b2', shutter: '#7a4a33', shutterType: 'roller', grates: true, longBalcony: [1, 2], railCol: '#3a3a3a', ac: 0.9, roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.28, decorate: combine(orangeFlags, passage(-4.4, 3.5)) },
  367670996: { h: 7.2, floors: 2, wall: '#a8a8a6', trim: '#cfc5b2', shutter: '#7a4a33', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.5, pitch: 0.28 },
  367673388: { h: 7.8, floors: 2, wall: '#e4ddd0', trim: '#f0ebe0', shutter: '#6b4632', shutterType: 'wood', archWin: true, archDoor: true, balcony: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.5, pitch: 0.3, decorate: passage(0.6, 4.0) },
  367670643: { h: 3.5, floors: 1, wall: '#e8e2d4', trim: '#f0ebe0', shutter: null, ground: 'garage', garage: '#8a8c8e', garages: 1, roof: 'gable', roofCol: '#9a5c44', eave: 0.3, pitch: 0.3 },
  367671659: { h: 9.6, floors: 3, wall: '#efe6d0', trim: '#f6f0e2', shutter: '#7a4a33', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32, chimneys: 1 },
  367675393: { h: 7.8, floors: 2, wall: '#e4ddd0', trim: '#f0ebe0', shutter: '#6b4632', shutterType: 'wood', archWin: true, archDoor: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.5, pitch: 0.3, decorate: passage(-4.0, 3.2) },
  367670390: { h: 7.6, floors: 2, wall: '#dcd7cc', trim: '#e8e2d6', shutter: '#5d3f2e', shutterType: 'wood', archDoor: true, balcony: true, roof: 'hip', roofCol: '#8f5a46', eave: 0.5, pitch: 0.3 },
  367675295: { h: 12.4, floors: 4, groundH: 3.0, ground: 'garage', garage: '#8e9194', garages: 2, wall: '#e6b09a', trim: '#efe2d6', plinth: '#cfc6b8', shutter: '#7a4a33', shutterType: 'roller', balconies: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.28 },
  367675547: { h: 8.6, floors: 2, groundH: 3.0, ground: 'garage', garage: '#8e9194', garages: 2, wall: '#e8b8a2', trim: '#efe2d6', shutter: '#7a4a33', shutterType: 'roller', grates: true, longBalcony: [1], railCol: '#2a2a28', roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.28 },
  367669812: { h: 9.4, floors: 3, groundH: 3.0, ground: 'garage', garage: '#8e9194', garages: 1, wall: '#e3ab95', trim: '#efe2d6', shutter: '#7a4a33', shutterType: 'roller', balconies: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.28 },
  367671351: { h: 3.3, floors: 1, wall: '#e0924a', trim: '#f2ede3', shutter: '#2e3a30', shutterType: 'wood', roof: 'gable', roofCol: '#9a5c44', eave: 0.3, pitch: 0.3 },
  367674586: { h: 7.4, floors: 2, wall: '#df9048', trim: '#f4efe6', surround: 0.12, shutter: '#2e3a30', shutterType: 'wood', archDoor: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.5, pitch: 0.3, chimneys: 3 },
  367672511: { h: 7.4, floors: 2, wall: '#df9048', trim: '#f4efe6', surround: 0.12, shutter: '#2e4436', shutterType: 'wood', archDoor: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.5, pitch: 0.3, chimneys: 2 },
  367669824: { h: 7.0, floors: 2, wall: '#b8b2a3', trim: '#d6d0c2', shutter: '#6a4a30', shutterType: 'wood', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.34, chimneys: 2, decorate: peeling },
  367669871: { h: 9.0, floors: 3, wall: '#b7b3a8', trim: '#e8e4da', shutter: '#2e4436', shutterType: 'wood', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.34, chimneys: 2 },
  367675168: { h: 9.6, floors: 3, wall: '#bcb5a6', trim: '#f0ece2', surround: 0.14, shutter: '#2e4436', shutterType: 'wood', roof: 'hip', roofCol: '#8f5a46', eave: 0.5, pitch: 0.3, chimneys: 2 },
  367669872: { h: 9.6, floors: 3, wall: '#c4513d', trim: '#f4efe6', surround: 0.14, shutter: '#4b3426', shutterType: 'wood', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.3, chimneys: 1, decorate: floorBands('#f2eee6') },
  367675588: { h: 7.4, floors: 2, wall: '#ece4d2', trim: '#f4efe6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.3 },
  // margine del paese e tratto semi-rurale
  367673233: { h: 7.4, floors: 2, wall: '#e8e0cc', trim: '#f2ecde', shutter: '#7a4a33', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32 },
  367674171: { h: 7.0, floors: 2, wall: '#f0ede6', trim: '#6a4a30', shutter: '#5a3a28', shutterType: 'roller', longBalcony: [1], railCol: '#6a4a30', roof: 'hip', roofCol: '#9a5c44', eave: 1.5, pitch: 0.16 },
  367675398: { h: 7.2, floors: 2, wall: '#efe8dc', trim: '#f6f2ea', shutter: '#6a4a30', shutterType: 'roller', door: '#b03028', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32, decorate: outerStair('#2a2a28') },
  367671819: { h: 8.6, floors: 2, wall: '#a9a297', trim: '#a9a297', shutter: '#7a6a5a', shutterType: 'wood', closed: 0.7, roof: 'gable', roofCol: '#8b6a55', eave: 0.4, pitch: 0.4, noBand: true, decorate: peeling },
  367673165: { h: 7.0, floors: 2, wall: '#f0ede6', trim: '#f6f2ea', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32 },
  367675653: { h: 6.8, floors: 2, wall: '#aaa396', trim: '#aaa396', shutter: '#6e5a48', shutterType: 'wood', closed: 0.6, skip: 0.4, roof: 'gable', roofCol: '#8a6450', eave: 0.5, pitch: 0.38, noBand: true, decorate: peeling },
  367671960: { h: 8.4, floors: 3, wall: '#b2aa9c', trim: '#b2aa9c', shutter: '#8a4f35', shutterType: 'wood', closed: 0.7, roof: 'gable', roofCol: '#8a6450', eave: 0.4, pitch: 0.38, noBand: true, decorate: peeling },
  367675644: { h: 9.4, floors: 3, wall: '#a9a497', trim: '#a9a497', shutter: '#94563d', shutterType: 'wood', closed: 0.6, roof: 'hip', roofCol: '#8a6450', eave: 0.4, pitch: 0.36, noBand: true, decorate: peeling },
  367673749: { h: 9.4, floors: 3, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#7a2a2a', shutterType: 'wood', roof: 'gable', roofCol: '#a35a3e', eave: 0.6, pitch: 0.34, chimneys: 2 },
  367670321: { h: 6.6, floors: 2, wall: '#f0ede4', trim: '#f6f4ee', shutter: '#7a2a2a', shutterType: 'wood', roof: 'gable', roofCol: '#a35a3e', eave: 0.6, pitch: 0.34, chimneys: 1 },
  367672161: { h: 3.0, floors: 1, wall: '#d8d2c6', trim: '#d8d2c6', shutter: null, blank: true, roof: 'gable', roofCol: '#b53e33', eave: 0.3, pitch: 0.2 },
  367671019: { h: 7.2, floors: 2, wall: '#f1efea', trim: '#f6f4ee', shutter: '#3c6b4a', shutterType: 'wood', longBalcony: [1], railCol: '#2a2a28', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367670521: { h: 7.2, floors: 2, wall: '#ece4d0', trim: '#f4eee2', shutter: '#3c6b4a', shutterType: 'wood', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367672568: { h: 7.0, floors: 2, wall: '#f3f1ec', trim: '#f8f6f2', shutter: '#3c6b4a', shutterType: 'wood', balcony: true, roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367673259: { h: 3.3, floors: 1, wall: '#d9d3c6', trim: '#d9d3c6', shutter: null, blank: true, roof: 'gable', roofCol: '#7a5a42', eave: 0.3, pitch: 0.2 },
  367674463: { h: 9.4, floors: 3, wall: '#9d9a92', trim: '#b4b0a6', shutter: '#d9845a', shutterType: 'roller', closed: 0.8, longBalcony: [1], railCol: '#3a3a38', roof: 'hip', roofCol: '#8a6450', eave: 0.5, pitch: 0.3, decorate: peeling },
  367675810: { h: 7.0, floors: 2, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#3c6b4a', shutterType: 'wood', roof: 'gable', roofCol: '#a35a3e', eave: 0.6, pitch: 0.42 },
  367676140: { h: 9.4, floors: 3, wall: '#a3a19a', trim: '#bab6ac', shutter: '#b8643a', shutterType: 'roller', balcony: true, roof: 'gable', roofCol: '#8f5a46', eave: 0.5, pitch: 0.34 },
  367670671: { h: 8.0, floors: 2, wall: '#a8a59e', trim: '#bab6ac', shutter: '#b8643a', shutterType: 'roller', roof: 'gable', roofCol: '#8f5a46', eave: 0.5, pitch: 0.34 },
  // dopo l'incrocio: villette, muri in sassi, corti rurali, campi
  367672269: { h: 7.4, floors: 2, wall: '#f0ede6', trim: '#f6f2ea', shutter: '#7a3a2a', shutterType: 'wood', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.32 },
  367672797: { h: 7.4, floors: 2, wall: '#f1efe9', trim: '#f6f4ee', shutter: '#6a4a30', shutterType: 'roller', roof: 'gable', roofCol: '#7a7a7a', eave: 0.6, pitch: 0.3, decorate: outerStair('#3a3a38') },
  367675514: { h: 7.4, floors: 2, wall: '#f1efe9', trim: '#f6f4ee', shutter: '#c8c2b4', shutterType: 'roller', roof: 'gable', roofCol: '#6e7072', eave: 0.6, pitch: 0.32, decorate: combine(pvRoof(7.4, 0.6, 0.32), bpAwnings('#e8dcc4', '#d8c8a8', true)) },
  367676004: { h: 4.2, floors: 1, groundH: 4.2, ground: 'portico', arches: false, porticoPlain: true, bay: 3.2, porticoDepth: 2.2, wall: '#dcb46a', trim: '#efe2c4', shutter: '#6a4a30', shutterType: 'wood', roof: 'hip', roofCol: '#a85c40', eave: 0.8, pitch: 0.36, chimneys: 1 },
  367674103: { h: 7.2, floors: 2, wall: '#f2f0ec', trim: '#f8f6f2', shutter: '#9a9c9e', shutterType: 'roller', roof: 'gable', roofCol: '#6e7072', eave: 0.6, pitch: 0.32, decorate: pvRoof(7.2, 0.6, 0.32) },
  367673487: { h: 6.6, floors: 2, wall: '#ece6d8', trim: '#f4efe6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367673017: { h: 9.0, floors: 3, wall: '#ece6d8', trim: '#f4efe6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367670214: { h: 6.6, floors: 2, wall: '#e9dfc4', trim: '#f2ead6', shutter: '#3a3a36', shutterType: 'wood', roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.3 },
  367669892: { h: 4.6, floors: 1, wall: '#dcd0b8', trim: '#dcd0b8', shutter: '#6a5a48', shutterType: 'wood', closed: 0.5, roof: 'gable', roofCol: '#8f5a46', eave: 0.5, pitch: 0.36, noBand: true },
  367673279: { h: 6.4, floors: 2, wall: '#c4b393', trim: '#c4b393', shutter: null, grates: true, roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.38, noBand: true, decorate: peeling },
  367675524: { h: 8.6, floors: 2, groundH: 3.6, wall: '#f0c9a0', trim: '#fbf6ee', shutter: '#6a4a30', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#b0553a', eave: 0.8, pitch: 0.32, chimneys: 1, decorate: combine(outerStair('#f2f0ea', '#f2efe8'), pvRoof(8.6, 0.8, 0.32, 0.5)) },
  367675495: { h: 7.0, floors: 2, wall: '#d8cdb5', trim: '#d8cdb5', shutter: null, grates: true, roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.38, noBand: true, pebbleBase: 1.6, decorate: peeling },
  367670249: { h: 7.4, floors: 2, wall: '#c9a173', trim: '#c9a173', shutter: '#6e7a6a', shutterType: 'wood', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.38, noBand: true, decorate: combine(brickLattice, peeling) },
  367670194: { h: 8.4, floors: 2, wall: '#efede6', trim: '#efede6', shutter: '#1f6e64', shutterType: 'roller', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.36 },
  367673039: { h: 8.4, floors: 2, wall: '#e6e3da', trim: '#e6e3da', shutter: '#1f6e64', shutterType: 'roller', grates: true, roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.36, pebbleBase: 1.2, decorate: peeling },
  367670914: { h: 6.4, floors: 2, wall: '#e6e3da', trim: '#e6e3da', shutter: null, grates: true, roof: 'gable', roofCol: '#a35a3e', eave: 0.4, pitch: 0.36, chimneys: 1, noBand: true },
  367671604: { h: 8.6, floors: 3, wall: '#b7b2a6', trim: '#d4cfc4', shutter: '#2f5040', shutterType: 'wood', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.36, decorate: peeling },
  367674996: { h: 6.4, floors: 2, groundH: 3.0, ground: 'portico', arches: true, porticoPlain: true, bay: 3.0, porticoDepth: 2.0, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.32 },
  367673459: { h: 10.3, floors: 3, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.32 },
  367674495: { h: 3.1, floors: 1, wall: '#a9a7a2', trim: '#a9a7a2', shutter: null, blank: true, roof: 'flat', roofCol: '#8a8884' },
  367675298: { h: 9.0, floors: 3, wall: '#b4afa3', trim: '#c8c2b6', shutter: '#8c3d2c', shutterType: 'wood', roof: 'gable', roofCol: '#8f5a46', eave: 0.4, pitch: 0.36 },
  367673742: { h: 3.3, floors: 1, wall: '#a9a7a2', trim: '#a9a7a2', shutter: null, blank: true, roof: 'flat', roofCol: '#8a8884' },
  367673429: { h: 7.6, floors: 2, wall: '#b9b4a8', trim: '#b9b4a8', shutter: '#6a4a30', shutterType: 'wood', closed: 0.6, skip: 0.3, roof: 'gable', roofCol: '#8a6450', eave: 0.4, pitch: 0.38, chimneys: 2, noBand: true, decorate: combine(brickLattice, peeling) },
  367673984: { h: 4.0, floors: 1, wall: '#e2c9a0', trim: '#f2e6cc', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a85c40', eave: 0.9, pitch: 0.34, chimneys: 1 },
  367674570: { h: 7.6, floors: 2, wall: '#f0eee8', trim: '#f6f4ee', shutter: '#b0303a', shutterType: 'wood', balcony: true, roof: 'gable', roofCol: '#a35a3e', eave: 0.6, pitch: 0.34 },
  367672193: { h: 6.6, floors: 2, wall: '#ece4d0', trim: '#f4eee2', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367670784: { h: 7.2, floors: 2, wall: '#ddd3bf', trim: '#ece4d4', shutter: '#6a4a30', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#a35a3e', eave: 1.0, pitch: 0.24 },
  367671153: { h: 9.0, floors: 3, wall: '#d8a27a', trim: '#f4efe6', shutter: '#8a8c8e', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.6, pitch: 0.24, chimneys: 1 },
  367670066: { h: 6.6, floors: 2, wall: '#efe8da', trim: '#f6f2ea', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.3 },
  367675551: { h: 7.2, floors: 2, groundH: 3.2, ground: 'portico', porticoPlain: true, bay: 3.2, porticoDepth: 1.8, wall: '#eeeae4', trim: '#f6f4f0', shutter: '#2f6e5c', shutterType: 'roller', roof: 'hip', roofCol: '#7a7c7e', eave: 0.7, pitch: 0.3 },
  367673361: { h: 7.6, floors: 2, wall: '#e3ddcf', trim: '#efeae0', shutter: '#5a3a28', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.6, pitch: 0.3 },
  367672027: { h: 7.4, floors: 2, wall: '#ece4d2', trim: '#f4eee2', shutter: '#5a3a28', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.6, pitch: 0.3 },
  367675802: { h: 7.6, floors: 2, wall: '#e4dccd', trim: '#efe9dc', shutter: '#5a3a28', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.6, pitch: 0.3 },
  367671024: { h: 3.4, floors: 1, wall: '#d9d6cf', trim: '#d9d6cf', shutter: null, blank: true, roof: 'gable', roofCol: '#6e7072', eave: 0.3, pitch: 0.25 },
  367673133: { h: 7.6, floors: 2, wall: '#d6d0c4', trim: '#e6e0d4', shutter: '#5e5a3a', shutterType: 'wood', roof: 'hip', roofCol: '#8a5a44', eave: 0.9, pitch: 0.3 },
  367671392: { h: 6.6, floors: 2, wall: '#d9d2c4', trim: '#e6e0d4', shutter: '#6b5a48', shutterType: 'wood', roof: 'hip', roofCol: '#8a5a44', eave: 0.9, pitch: 0.3 },
  367673906: { h: 7.6, floors: 2, groundH: 3.2, ground: 'portico', porticoPlain: true, bay: 3.0, porticoDepth: 2.2, wall: '#efe9dd', trim: '#f6f2ea', shutter: '#6a4a30', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32, decorate: pvRoof(7.6, 0.8, 0.32, 0.8) },
  367674940: { h: 4.2, floors: 1, groundH: 4.2, ground: 'portico', porticoPlain: true, bay: 3.2, porticoDepth: 2.0, wall: '#eeece6', trim: '#f6f4ee', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.34, chimneys: 1 },

  // ---------------------------------------------------------------- via Piave
  // schiera colonica scrostata all'estremo est, persiane grigie sbiadite, pergola in rovina sulla terrazza in mattoni
  367673995: { h: 8.1, floors: 3, groundH: 2.8, wall: '#e8dfc9', trim: '#f6f2ea', shutter: '#7a6a5a', shutterType: 'roller', balcony: true, railCol: '#4a4a48', roof: 'gable', roofCol: '#4a4c50', eave: 0.6, pitch: 0.7, decorate: archCarport },
  367675831: { h: 6.5, floors: 2, wall: '#e6d3ad', trim: '#c9c6bc', quoins: '#c9c6bc', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#a85c40', eave: 0.8, pitch: 0.32, decorate: quoins('#c9c6bc') },
  367675506: { h: 10.4, floors: 3, wall: '#ecebe6', trim: '#f4f3ee', shutter: '#7b5a3c', shutterType: 'roller', door: '#8a6a3a', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3, decorate: tileCanopy },
  367670187: { h: 7.6, floors: 2, wall: '#efeeea', trim: '#f6f5f1', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.3 },
  367672202: { h: 8.6, floors: 2, groundH: 3.4, wall: '#e6dfce', trim: '#f2ece0', shutter: '#6b4a32', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#a35e45', eave: 0.8, pitch: 0.3 },
  367674885: { h: 6.1, floors: 2, wall: '#8c2f2b', top: '#f0f0ee', trim: '#f0f0ee', frame: '#4a4e54', shutter: null, roof: 'hip', roofCol: '#7a7c7e', eave: 0.6, pitch: 0.26 },
  367670171: { h: 7.8, floors: 2, wall: '#edede9', trim: '#f4f4f0', shutter: '#d9a98a', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#8e5a45', eave: 0.7, pitch: 0.3, chimneys: 1, ac: 0.9, decorate: stoneBand('#a9a8a2') },
  367675181: { h: 3.8, floors: 1, groundH: 3.8, ground: 'showroom', wall: '#3c3a42', trim: '#f2f2ef', frame: '#5a5e62', shutter: null, roof: 'hip', roofCol: '#a35a3e', eave: 0.6, pitch: 0.22, decorate: glassPavilion },
  367675559: { h: 7.8, floors: 2, wall: '#ecece8', trim: '#f4f4f0', plinth: '#9e9c96', shutter: '#d4a58a', shutterType: 'roller', balcony: true, door: '#9c5a2e', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3, ac: 0.9, decorate: bpAwnings('#e8a840', '#f4e2a0') },
  367671703: { h: 7.6, floors: 2, groundH: 3.2, wall: '#8c2b2b', top: '#f2f2f0', trim: '#f2f2f0', frame: '#3e4246', shutter: null, roof: 'hip', roofCol: '#8a8c8e', eave: 0.5, pitch: 0.28, chimneys: 1, decorate: pvRoof(7.6, 0.5, 0.28, 0.85) },
  367674955: { h: 6.6, floors: 2, groundH: 3.2, wall: '#8c2b2b', top: '#f2f2f0', trim: '#f2f2f0', frame: '#3e4246', shutter: null, roof: 'hip', roofCol: '#8a8c8e', eave: 0.5, pitch: 0.28, decorate: pvRoof(6.6, 0.5, 0.28, 0.85) },
  367672443: { h: 6.5, floors: 2, wall: '#e9e4d8', trim: '#f2eee6', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.26 },
  // le villette gemelle col timpano sulla via: tre feritoie, scala esterna, balcone bianco, tende a strisce
  367671127: { h: 7.4, floors: 2, wall: '#eeede8', trim: '#6a4a30', shutter: '#9a5a3d', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', roof: 'gable', roofCol: '#a35a3e', eave: 1.0, pitch: 0.42, decorate: gable70(7.4, '#f2f2ee', '#c8a878', '#7a5a3a') },
  367675031: { h: 6.8, floors: 2, wall: '#eeede8', trim: '#6a4a30', shutter: '#9a5a3d', shutterType: 'roller', longBalcony: [1], railCol: '#f2f2ee', roof: 'gable', roofCol: '#a35a3e', eave: 1.0, pitch: 0.42, decorate: gable70(6.8, '#f2f2ee', '#c8a878', '#7a5a3a') },
  367670135: { h: 6.7, floors: 1, groundH: 4.2, wall: '#efefec', trim: '#f6f6f3', frame: '#4a3a2c', shutter: null, roof: 'hip', roofCol: '#4a4a4c', eave: 1.1, pitch: 0.3, chimneys: 1 },
  367670305: { h: 6.7, floors: 2, wall: '#efefec', trim: '#f6f6f3', frame: '#4a3a2c', shutter: null, roof: 'hip', roofCol: '#4a4a4c', eave: 1.1, pitch: 0.3, chimneys: 1 },
  367671827: { h: 6.8, floors: 2, wall: '#edede9', trim: '#6a4a30', shutter: '#2e5b3f', shutterType: 'wood', longBalcony: [1], railCol: '#f2f2ee', roof: 'gable', roofCol: '#a35a3e', eave: 1.0, pitch: 0.42, decorate: gable70(6.8, '#f2f2ee') },
  367676029: { h: 7.4, floors: 2, wall: '#f0efea', trim: '#f6f5f0', shutter: '#6b4a32', shutterType: 'roller', grates: true, roof: 'hip', roofCol: '#55575a', eave: 0.8, pitch: 0.3, chimneys: 2 },
  367671694: { h: 6.8, floors: 2, wall: '#edede9', trim: '#6a4a30', shutter: '#2e5b3f', shutterType: 'wood', longBalcony: [1], railCol: '#f2f2ee', roof: 'gable', roofCol: '#a35a3e', eave: 1.0, pitch: 0.42, decorate: gable70(6.8, '#f2f2ee') },
  367674275: { h: 2.9, floors: 1, wall: '#efeee9', trim: '#efeee9', shutter: null, blank: true, roof: 'gable', roofCol: '#a35a3e', eave: 0.5, pitch: 0.3 },
  367670044: { h: 7.4, floors: 2, wall: '#efeee9', trim: '#6a4a30', shutter: '#2e5b3f', shutterType: 'wood', longBalcony: [1], railCol: '#f2f2ee', roof: 'gable', roofCol: '#a35a3e', eave: 1.0, pitch: 0.42, decorate: gable70(7.4, '#f2f2ee') },
  367670093: { h: 4.6, floors: 1, groundH: 4.6, wall: '#f0efea', trim: '#f6f5f0', plinth: '#c9c6be', shutter: '#2d5a3d', shutterType: 'wood', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.28, chimneys: 2 },
  367674630: { h: 6.2, floors: 2, wall: '#efe9cf', trim: '#f6f2e2', shutter: '#6b4a32', shutterType: 'roller', roof: 'flat', roofCol: '#9a9690', decorate: bpAwnings('#2f6b4a', '#3f7b5a', true) },
  367673127: { h: 7.4, floors: 2, wall: '#f2f2ee', trim: '#f8f8f4', shutter: '#6b4a32', shutterType: 'roller', roof: 'flat', roofCol: '#9a9690', decorate: bpAwnings('#2f6b4a', '#3f7b5a', true) },
  367674166: { h: 7.4, floors: 2, wall: '#eadfc4', trim: '#f2ead6', shutter: '#8a4a32', shutterType: 'roller', closed: 0.6, balcony: true, roof: 'gable', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.36, decorate: combine(outerStair('#f2f2ee'), bpAwnings('#d8c8a8', '#a87850')) },
  367671674: { h: 7.4, floors: 2, wall: '#ece2c8', trim: '#f4ecd8', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367675815: { h: 7.5, floors: 2, wall: '#f0efea', trim: '#f8f7f2', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#a45b42', eave: 0.8, pitch: 0.3, chimneys: 2 },
  367676000: { h: 7.8, floors: 2, groundH: 3.4, ground: 'portico', arches: true, porticoPlain: true, bay: 3.0, porticoDepth: 2.2, wall: '#efe6d2', trim: '#f6f0e2', shutter: '#b05a42', shutterType: 'roller', roof: 'hip', roofCol: '#a55c40', eave: 0.8, pitch: 0.32, chimneys: 1, decorate: brickPiers('#b8714e') },
  367673364: { h: 3.2, floors: 1, groundH: 3.2, ground: 'portico', arches: true, porticoPlain: true, bay: 2.6, porticoDepth: 2.0, wall: '#efe6d2', trim: '#f6f0e2', shutter: null, roof: 'hip', roofCol: '#a55c40', eave: 0.5, pitch: 0.3, decorate: brickPiers('#c8a57a') },
  367675595: { h: 7.6, floors: 2, groundH: 3.2, ground: 'garage', garage: '#7a5034', garages: 1, wall: '#e3c98a', trim: '#f2e6c4', shutter: '#6a4a30', shutterType: 'wood', roof: 'hip', roofCol: '#a35a3e', eave: 0.8, pitch: 0.32, decorate: bpAwnings('#f2f2ee', '#e6e6e0') },
  367670050: { h: 4.6, floors: 1, groundH: 4.6, wall: '#efeee9', trim: '#f6f5f0', shutter: '#6b4a32', shutterType: 'roller', roof: 'hip', roofCol: '#9a5a44', eave: 0.8, pitch: 0.3, decorate: tileCanopy },
  367669896: { h: 8.4, floors: 2, groundH: 3.6, ground: 'portico', porticoPlain: true, bay: 3.2, porticoDepth: 2.4, wall: '#e8cf9a', trim: '#f4e8cc', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.9, pitch: 0.32, chimneys: 1, decorate: quoins('#cfc8b8') },
  367670905: { h: 3.4, floors: 1, wall: '#eeede8', trim: '#f6f5f0', shutter: '#6b4a32', shutterType: 'wood', door: '#8b5a32', roof: 'hip', roofCol: '#a35a3e', eave: 0.5, pitch: 0.3, decorate: tileCanopy },
};

// decorazioni di via Piave
function ruinPergola(kit, d) { // terrazza col parapetto in mattoni sotto una pergola di travi ingrigite (Piave s 18-22)
  const { L } = d, x0 = L * 0.15, x1 = Math.min(L - 0.4, x0 + 6);
  kit.box('plaster', '#d2d0c8', x0, x1, 0, 2.9, 0, 3.0);
  kit.box('roof', '#9c5b43', x0 - 0.1, x1 + 0.1, 2.9, 3.0, 2.4, 3.2);
  for (const [a, b] of [[x0, x1]]) { kit.box('brick', '#ffffff', a, b, 3.0, 3.9, 2.8, 3.0); kit.box('brick', '#ffffff', a, a + 0.2, 3.0, 3.9, 0, 3.0); kit.box('brick', '#ffffff', b - 0.2, b, 3.0, 3.9, 0, 3.0); }
  for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 - 0.1]) kit.box('matte', '#9a958c', x - 0.09, x + 0.09, 3.0, 5.4, 2.75, 2.93);
  for (let x = x0; x <= x1; x += 0.7) { const g = new THREE.BoxGeometry(0.1, 0.14, 3.3); g.rotateX(x % 1.4 < 0.7 ? 0.04 : -0.06); g.translate(x, 5.45, 1.5); kit.add('matte', g, '#8a8478'); }
  kit.box('matte', '#8a8478', x0, x1, 5.3, 5.44, 2.7, 2.95);
  kit.box('matte', '#7a3b32', x1 - 2.6, x1 - 0.4, 0, 2.4, 3.0, 3.05); // portone del fienile, rosso ruggine
}
function archCarport(kit, d) { // tettoia ad archi di legno scuro davanti alla casa nuova (Piave s 61)
  const { L } = d;
  for (let k = 0; k < 3; k++) { const x = 0.6 + k * 2.4; for (const z of [1.2, 5.2]) { const c = new THREE.TorusGeometry(1.4, 0.07, 6, 12, Math.PI); c.translate(0, 1.2, 0); c.rotateY(Math.PI / 2); c.translate(x, 0, 3.2 + (z - 3.2) * 0); kit.add('matte', c, '#6b3f2a'); }
    kit.box('matte', '#6b3f2a', x - 0.07, x + 0.07, 0, 1.2, 1.75, 1.9); kit.box('matte', '#6b3f2a', x - 0.07, x + 0.07, 0, 1.2, 4.5, 4.65); }
  kit.box('glass', '#d8d2c0', 0.5, 5.5, 2.55, 2.6, 1.8, 4.6);
  kit.box('matte', '#3a3a3c', L - 3.2, L - 0.4, -0.6, 0, 0, 0.05); // rampa al garage interrato: portone scuro
}
function tileCanopy(kit, d) { // pensilina in coppi su mensole di legno scuro sopra il portoncino vetrato dorato
  const { L, groundH } = d, x = L / 2;
  kit.box('glass', '#b8a26a', x - 0.8, x + 0.8, 0, 2.4, 0, 0.05);
  for (const xx of [x - 0.8, x, x + 0.8]) kit.box('metal', '#6a5032', xx - 0.04, xx + 0.04, 0, 2.4, 0.05, 0.08);
  kit.box('metal', '#6a5032', x - 0.8, x + 0.8, 1.2, 1.26, 0.05, 0.08);
  for (const xx of [x - 1.1, x + 1.1]) bar3(kit, [xx, 2.4, 0], [xx, 2.8, 1.0], 0.1, '#4a3424', 'matte');
  const g = new THREE.BoxGeometry(2.6, 0.08, 1.2); g.rotateX(0.35); g.translate(x, 2.95, 0.55); kit.add('roof', g, '#a35a3e');
  void groundH;
}
function glassPavilion(kit, d) { // padiglione vetrato attaccato al bungalow in legno scuro, insegna verticale bianca generica
  const { L } = d;
  kit.box('glass', '#9fb0b8', L + 0.1, L + 5.5, 0, 3.0, -4, 0.02);
  for (let x = L + 0.1; x <= L + 5.51; x += 1.35) kit.box('metal', '#c8ccd0', x - 0.04, x + 0.04, 0, 3.0, -0.02, 0.06);
  kit.box('matte', '#f2f2ee', L, L + 5.6, 3.0, 3.35, -4.05, 0.08);
  for (let x = 0.2; x < L; x += 0.14) kit.box('matte', '#33313a', x, x + 0.1, 0, 3.6, 0, 0.03); // doghe del rivestimento
  kit.box('matte', '#f2f2ee', -1.6, -1.3, 0, 3.4, 0.4, 0.5); kit.box('matte', '#2a3a5a', -1.6, -1.3, 2.2, 3.1, 0.5, 0.51);
}

// segnaletica e arredi in comune
function bpMirror(kit, col, x, y, fx, fy, h = 2.5, twin = false) { // specchio parabolico su palo, cornice rossa e bianca
  if (roadDepth(x, y) > 0.3) return; // non in mezzo a un incrocio
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  kit.box('metal', '#9aa0a5', -0.04, 0.04, 0, h + (twin ? 1.4 : 0.6), -0.04, 0.04);
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(fx, -fy)).setPosition(x, 0, -y);
  for (const yy of twin ? [h + 0.3, h + 1.25] : [h + 0.3]) { kit.disk('matte', '#d0202a', 0, yy, 0.42, 0.05, 0.11, 20); kit.disk('matte', '#f2f2ee', 0, yy, 0.38, 0.11, 0.12, 20); kit.disk('glass', '#c8d4dc', 0, yy, 0.34, 0.12, 0.16, 20); }
  kit.base = new THREE.Matrix4();
  col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 3);
}
function towerCrane(kit, col, x, y, rot, H = 24, jib = 26, Y = '#e8a020') { // gru a torre del cantiere
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  kit.box('matte', '#9a9690', -1.7, 1.7, 0, 0.7, -1.7, 1.7);
  for (const [cx, cz] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) kit.box('metal', Y, cx - 0.06, cx + 0.06, 0.7, H, cz - 0.06, cz + 0.06);
  for (let yy = 0.7; yy < H - 0.5; yy += 1.6) for (const [a, b] of [[[-0.8, -0.8], [0.8, -0.8]], [[0.8, -0.8], [0.8, 0.8]], [[0.8, 0.8], [-0.8, 0.8]], [[-0.8, 0.8], [-0.8, -0.8]]]) {
    bar3(kit, [a[0], yy, a[1]], [b[0], yy, b[1]], 0.06, Y); bar3(kit, [a[0], yy, a[1]], [b[0], yy + 1.6, b[1]], 0.05, Y);
  }
  kit.box('metal', Y, -1.0, 1.0, H, H + 0.4, -1.0, 1.0); // ralla
  kit.box('matte', '#f2f2ee', 0.9, 2.4, H + 0.4, H + 2.2, -0.9, 0.9); kit.box('glass', '#6a8090', 2.38, 2.42, H + 1.0, H + 2.0, -0.7, 0.7); // cabina
  const t = H + 2.2;
  for (const z of [-0.45, 0.45]) kit.box('metal', Y, -jib * 0.32, jib, t, t + 0.12, z - 0.05, z + 0.05);
  kit.box('metal', Y, -jib * 0.32, jib, t + 1.0, t + 1.1, -0.05, 0.05);
  for (let xx = -jib * 0.32; xx < jib; xx += 1.5) { for (const z of [-0.45, 0.45]) bar3(kit, [xx, t + 0.1, z], [xx + 0.75, t + 1.05, 0], 0.05, Y); }
  kit.box('metal', Y, -0.12, 0.12, t, t + 5.5, -0.12, 0.12); // cuspide
  bar3(kit, [0, t + 5.5, 0], [jib * 0.7, t + 1.1, 0], 0.04, '#3a3a3a'); bar3(kit, [0, t + 5.5, 0], [-jib * 0.32, t + 1.1, 0], 0.04, '#3a3a3a');
  kit.box('matte', '#8a8884', -jib * 0.32, -jib * 0.32 + 2.4, t - 1.4, t, -0.7, 0.7); // contrappesi
  kit.box('matte', '#e8e4da', jib * 0.15, jib * 0.15 + 4, t + 0.2, t + 0.9, -0.5, -0.48); // striscione generico
  const hx = jib * 0.55; kit.box('dark', '#2a2a2a', hx - 0.02, hx + 0.02, 7, t, -0.02, 0.02); kit.box('metal', '#d0202a', hx - 0.25, hx + 0.25, 6.6, 7.0, -0.25, 0.25); // gancio
  kit.box('matte', '#9a9690', hx - 0.6, hx + 0.6, 5.2, 6.4, -0.4, 0.4); // pacco di blocchi appeso
  kit.base = new THREE.Matrix4();
  col.addPolygon(boxPolyRot(x, -y, 1.8, 1.8, rot), H);
}
function siteKit(kit, col, M, x0) { // bagno chimico blu, container bianco, muri in blocchi di cemento in costruzione
  kit.base = M;
  kit.box('matte', '#2a5ab0', x0, x0 + 1.2, 0, 2.3, 0, 1.2); kit.box('matte', '#f2f2ee', x0 - 0.02, x0 + 1.22, 2.3, 2.4, -0.02, 1.22);
  kit.box('matte', '#eeeeea', x0 + 2.5, x0 + 8.5, 0, 2.6, 0, 2.4); kit.box('glass', '#6a8090', x0 + 4, x0 + 5.2, 1.2, 2.0, -0.02, 0);
  for (const [a, b, h] of [[x0 + 11, x0 + 19, 2.2], [x0 + 11, x0 + 11.25, 2.2]]) kit.box('matte', '#a9a7a2', a, b, 0, h, 6, 6.25);
  kit.box('matte', '#a9a7a2', x0 + 18.75, x0 + 19, 0, 1.6, 6, 13); kit.box('matte', '#a9a7a2', x0 + 11, x0 + 11.25, 0, 1.0, 6, 13);
  for (let k = 0; k < 4; k++) kit.box('matte', '#9a9890', x0 + 13 + k * 1.3, x0 + 14.1 + k * 1.3, 0, 0.8, 2.5, 3.5); // bancali di blocchi
  kit.box('dark', '#7a6a48', x0 + 9.5, x0 + 10.5, 0, 0.12, 2, 4);
  kit.base = new THREE.Matrix4();
  for (const [a, b, z0, z1] of [[x0, x0 + 1.2, 0, 1.2], [x0 + 2.5, x0 + 8.5, 0, 2.4]]) { const p = new THREE.Vector3((a + b) / 2, 0, (z0 + z1) / 2).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, (b - a) / 2, (z1 - z0) / 2, Math.atan2(-M.elements[2], M.elements[0])), 2.6); }
}
function delineator(kit, x, y, rot) { // paletto di margine bianco con fascia nera e catarifrangente
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
  kit.box('matte', '#f2f2ee', -0.05, 0.05, 0, 1.0, -0.05, 0.05); kit.box('dark', '#1e1e1e', -0.052, 0.052, 0.72, 0.9, -0.052, 0.052); kit.box('matte', '#c8202a', -0.02, 0.02, 0.76, 0.86, 0.052, 0.058);
  kit.base = new THREE.Matrix4();
}
function furrows(kit, o, s0, s1, sd, r0, r1, col, step = 1.2) { // campo arato: solchi paralleli alla strada
  const { chain } = o;
  for (let s = s0; s < s1; s += 12) {
    const q = chain.at(Math.min(s + 6, s1)), L = Math.min(12, s1 - s);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x, 0, -q.y);
    for (let r = r0; r < r1; r += step) { const z = sd * r; kit.box('matte', col, -L / 2, L / 2, 0.07, 0.12, Math.min(z, z + sd * 0.35), Math.max(z, z + sd * 0.35)); }
  }
  kit.base = new THREE.Matrix4();
}

// ---------------------------------------------------------------- via Barina: centro, margine, tratto semi-rurale fino all'incrocio
function barinaOvestExtras(o) {
  const { kit, col, pole, tryTree, chain, W2, inBuilding } = o;
  const { at, facing, local, flat, car, tree, done } = streetHelpers(o);
  const r = mulberry(2604), I = () => { kit.base = new THREE.Matrix4(); };
  // lampioni dritti col braccio leggermente curvo e la testa piatta a LED, sul lato nord
  for (let s = 14; s < chain.len - 10; s += 38) { const p = at(s, -1, W2 + 0.9); if (inBuilding(p.x, p.y) || o.otherDist(p.x, p.y) < 2) continue; modernLamp(kit, p.x, p.y, p.q.tx, p.q.ty, -1); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 9); }
  // marciapiede rialzato in autobloccanti col cordolo in granito all'inizio (lato nord), striscia in lastre di cemento sul lato sud
  flat(2, 22, -1, W2, W2 + 1.2, '#9a8478');
  for (let s = 2; s < 22; s += 1) { kit.base = local(s, -1, W2); kit.box('matte', '#c9c6c0', 0, 1, 0, 0.12, -0.08, 0.08); kit.box('matte', '#9a8478', 0, 1, 0, 0.12, 0.08, 1.2); } I();
  flat(4, 130, 1, W2, W2 + 1.1, '#a9a6a0');
  // piazzale asfaltato del bar con le fioriere, auto in sosta
  flat(26, 47, -1, W2, W2 + 16, '#5f5f61', 0.075);
  for (let s = 27; s < 46; s += 2) { kit.base = local(s, -1, W2 + 0.6); kit.box('matte', '#b8b2a6', -0.4, 0.4, 0, 0.55, -0.3, 0.3); I(); const p = at(s, -1, W2 + 0.6); tryTree(p.x, p.y, (px, pz) => addTree('bush', px, pz, 1.3, { tint: leafTint('#4a7a34', 0.6), w: 0.9 })); }
  for (const [s, off] of [[30, 8], [34, 8], [38, 8], [42, 12]]) car(s, -1, W2 + off, true);
  // banchina in ghiaia chiara sul lato nord con le auto parcheggiate, magnolia
  flat(47, 130, -1, W2, W2 + 2.6, '#b9ae98');
  for (const s of [58, 66, 84, 101, 117]) car(s, -1, W2 + 1.3, false);
  tree(70, -1, W2 + 7, 'broad', 8, 1.3, '#2f5a2a');
  // giardini al margine del paese: cedro, faggio rosso, pioppi cipressini, prato con tigli e ulivo
  tree(140, -1, W2 + 12, 'cedar', 15, 1.1, '#3a5a3a');
  tree(155, -1, W2 + 10, 'broad', 12, 1.2, '#7a3b30');
  for (const s of [162, 167, 172]) tree(s, -1, W2 + 14, 'aspen', 18, 0.5, '#4f7a34');
  for (const [s, off, sp, h] of [[142, 9, 'broad', 12], [152, 11, 'broad', 11]]) tree(s, 1, W2 + off, sp, h, 1.1, '#4a7a34');
  { const p = at(147, 1, W2 + 6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a'] })); }
  // laterale a sud (s 175): doppia curva, specchio
  pole(...facing(170, 1, W2 + 0.9, false), ['doubleBend']);
  { const p = at(181, 1, W2 + 0.8); bpMirror(kit, col, p.x, p.y, -p.q.tx, -p.q.ty); }
  { const p = at(178, 1, W2 + 3); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 3)); }
  // vivaio di macchine da giardino all'aperto (s 238-256, lato nord): piazzale in cemento, tosaerba e trattorini in fila, pergola
  { flat(236, 258, -1, W2 + 0.5, W2 + 14, '#b4b0a8');
    const M = local(238, -1, W2 + 2); kit.base = M;
    const mc = ['#3a7a3a', '#e87020', '#c8302a', '#2a6a3a', '#e8a020'];
    for (let k = 0; k < 9; k++) { const x = k * 1.9, c = mc[k % mc.length]; kit.box('matte', c, x, x + 1.0, 0.15, 0.6, 0.5, 1.4); kit.box('dark', '#222', x + 0.05, x + 0.95, 0, 0.3, 0.45, 1.45); kit.box('metal', '#2a2a2a', x + 0.4, x + 0.6, 0.6, 1.1, 1.3, 1.4); }
    for (let k = 0; k < 3; k++) { const x = 2 + k * 4.5; kit.box('matte', mc[(k + 1) % 5], x, x + 1.4, 0.3, 1.0, 3.2, 5.2); kit.box('dark', '#1e1e1e', x - 0.05, x + 1.45, 0, 0.6, 4.6, 5.2); kit.box('dark', '#1e1e1e', x, x + 1.4, 1.0, 1.15, 3.6, 4.0); }
    for (const x of [0, 6, 12]) for (const z of [7, 11]) kit.box('matte', '#7a5a3a', x - 0.1, x + 0.1, 0, 2.6, z - 0.1, z + 0.1); // pergola in legno
    for (let x = -0.3; x < 12.4; x += 0.6) kit.box('matte', '#8a6a48', x, x + 0.1, 2.6, 2.72, 6.6, 11.4);
    for (const x of [0.5, 15]) { kit.box('metal', '#5a5a5a', x - 0.05, x + 0.05, 0, 3.0, -0.8, -0.7); kit.box('matte', '#2a6a3a', x - 1.0, x + 1.0, 2.2, 3.1, -0.86, -0.8); } // cartelli generici
    I();
    const pc = at(246, -1, W2 + 9); col.addPolygon(boxPolyRot(pc.x, -pc.y, 9, 2, Math.atan2(pc.q.ty, pc.q.tx)), 1.2);
  }
  // banchine in ghiaia per la sosta e pali della luce in cemento (lato nord, defs polesFrom)
  flat(230, 334, -1, W2, W2 + 3, '#bdb39d'); flat(232, 300, 1, W2, W2 + 2.2, '#bdb39d');
  // muro in lastre di pietra rosa, rastrelliera, cartello della protezione civile (s 276-290, sud)
  { const p = at(282, 1, W2 + 1.0); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y);
    for (let k = 0; k < 5; k++) { const x = k * 0.55; kit.box('metal', '#9aa0a5', x - 0.02, x + 0.02, 0, 0.8, -0.4, -0.36); const g = new THREE.TorusGeometry(0.3, 0.02, 4, 10, Math.PI); g.translate(x, 0.5, -0.38); g.rotateY(0); kit.add('metal', g, '#9aa0a5'); }
    I(); pole(...facing(279, 1, W2 + 0.9, false), ['street:PROTEZIONE CIVILE →']); }
  // curva: guardrail e delineatori di curva sul lato interno (nord), paletti di margine sul lato esterno
  for (const s of [304, 314, 324]) pole(...facing(s, -1, W2 + 1.2, false), ['chevron'], 0.6);
  for (let s = 298; s < chain.len - 4; s += 10) { const p = at(s, 1, W2 + 0.8); if (!inBuilding(p.x, p.y)) delineator(kit, p.x, p.y, Math.atan2(p.q.ty, p.q.tx)); }
  // angolo nord dell'incrocio: massa di alberi coperti d'edera
  for (const [s, off] of [[318, 8], [326, 6], [330, 11]]) tree(s, -1, W2 + off, 'broad', 10, 1.4, '#2a4a24');
  for (const [s, off] of [[322, 14], [334, 9]]) tree(s, -1, W2 + off, 'pine', 10, 0.5, '#3a5a34');
  // zebre e auto lungo la schiera
  for (const s of [12, 88, 122]) car(s, 1, W2 + 0.9, false);
  void flat; void inBuilding;
  done();
}

// ---------------------------------------------------------------- via Barina dopo l'incrocio: stradina tra ville, corti rurali e campi
function barinaEstExtras(o) {
  const { kit, col, pole, tryTree, chain, W2, inBuilding } = o;
  const { at, facing, local, flat, car, tree, done } = streetHelpers(o);
  const r = mulberry(2605), I = () => { kit.base = new THREE.Matrix4(); };
  // isola triangolare dell'incrocio in cubetti di porfido con il palo della telecamera e i "passaggio obbligatorio"
  { const isl = [[387.5, -490.8], [399.0, -489.6], [396.4, -492.8]];
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(isl.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.14, bevelEnabled: false }); g.rotateX(-Math.PI / 2); kit.add('porfido', g, '#ffffff');
    const k2 = new THREE.ExtrudeGeometry(new THREE.Shape(isl.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.16, bevelEnabled: false }); k2.rotateX(-Math.PI / 2); k2.scale(1, 1, 1); void k2;
    col.addPolygon(isl.map(([x, y]) => [x, -y]), 0.15);
    kit.base = new THREE.Matrix4().makeTranslation(394, 0, 491.1);
    kit.box('metal', '#9aa0a5', -0.07, 0.07, 0, 6.5, -0.07, 0.07); kit.box('metal', '#8a8f94', -0.06, 0.06, 6.2, 6.3, -0.6, 0.06);
    kit.box('matte', '#e8e8e4', -0.16, 0.16, 5.9, 6.2, -0.95, -0.55); kit.box('dark', '#1e1e1e', -0.1, 0.1, 5.95, 6.15, -0.96, -0.95); // telecamera
    kit.box('matte', '#9a9c9a', -0.3, 0.3, 0, 1.2, 0.2, 0.6); // armadietto
    I(); col.addPolygon(boxPolyRot(394, 491.1, 0.2, 0.2, 0), 6);
    pole(390, -490.6, -1, 0, ['keepRight'], 0.8); pole(397.8, -490.0, 1, 0, ['keepRight'], 0.8);
    kit.base = new THREE.Matrix4().makeTranslation(396, 0, 492.3); kit.box('matte', '#e8c020', -0.12, 0.12, 0, 0.9, -0.12, 0.12); kit.box('matte', '#1e1e1e', -0.125, 0.125, 0.6, 0.68, -0.125, 0.125); I();
    pole(372.6, -484.6, 0.2, -1, ['stop']);            // stop dalla laterale nord
    pole(397.5, -501.0, 0.3, -1, ['stop']);            // stop di via Sant'Antonio
  }
  pole(...facing(6, 1, W2 + 1.0, false), ['noTrucks', 'width23']);
  pole(...facing(21, 1, W2 + 1.0, false), ['narrows', 'limit50']);
  // ville dopo l'incrocio: palme e alberi capitozzati dietro le recinzioni grigie a lance
  for (const s of [24, 32, 40, 49]) { const p = at(s, 1, W2 + 4 + r() * 2); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2)); }
  for (const s of [56, 61, 66]) tree(s, 1, W2 + 3, 'broad', 5, 0.55, '#5a7a34');
  for (const s of [75, 82]) tree(s, 1, W2 + 9, 'fir', 10, 0.8, '#2f4a2a');
  // lato nord: prato aperto sulla strada fino alle corti (s 56-120)
  // villa color pesca (s 136 nord): pozzo in pietra, ciliegio in fiore, vialetto bianco
  { const p = at(136, -1, W2 + 9); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.5, r: 2, cols: ['#e8a0b8'] }));
    const w = at(128, -1, W2 + 7); kit.base = new THREE.Matrix4().makeTranslation(w.x, 0, -w.y);
    const c = new THREE.CylinderGeometry(0.6, 0.65, 0.8, 14, 1, true); c.translate(0, 0.4, 0); kit.add('matte', c, '#d8d2c4');
    for (const x of [-0.55, 0.55]) kit.box('matte', '#d8d2c4', x - 0.08, x + 0.08, 0.8, 2.0, -0.08, 0.08);
    kit.box('dark', '#2a2a28', -0.65, 0.65, 1.95, 2.02, -0.03, 0.03);
    I(); col.addPolygon(boxPolyRot(w.x, -w.y, 0.65, 0.65, 0), 1);
    flat(124, 142, -1, W2, W2 + 2.5, '#e8e6e0', 0.075); }
  // corti rurali sul filo strada: cestino arancione e cassette del gas, lampione a pastorale, dare precedenza e specchio
  { const p = at(172, 1, W2 - 0.1); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y);
    kit.box('matte', '#e87020', -0.3, 0.3, 0, 1.0, -0.3, 0.3); kit.box('matte', '#d86010', -0.33, 0.33, 1.0, 1.06, -0.33, 0.33);
    for (const x of [1.2, 1.8]) kit.box('matte', '#e88020', x - 0.25, x + 0.25, 0.9, 1.5, 0.0, 0.25);
    I(); col.addPolygon(boxPolyRot(p.x, -p.y, 0.35, 0.35, 0), 1); }
  { const p = at(156, 1, W2 + 0.6); curvedLamp(kit, p.x, p.y, p.q.tx, p.q.ty, 1); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 9); }
  pole(...facing(154, -1, W2 + 1.0, true), ['giveWay']);
  { const p = at(160, -1, W2 + 0.9); bpMirror(kit, col, p.x, p.y, p.q.tx, p.q.ty); }
  // frutteto e staccionata di legno (s 190-205 nord)
  for (let s = 186; s < 206; s += 5) tree(s, -1, W2 + 6 + r() * 4, 'broad', 4, 0.7, '#6a9a44');
  // cantiere (s 226-258 nord): rete arancione, gru a torre, bagno chimico, container, muri in blocchi
  { const p = at(240, -1, W2 + 20); towerCrane(kit, col, p.x, p.y, Math.atan2(p.q.ty, p.q.tx) + 0.6);
    siteKit(kit, col, local(228, -1, W2 + 3), 0); }
  // incrocio con via Vittorio Veneto: specchio, nicchia votiva sul pilastro, divieti, delineatore
  { const sJ = chain.project(691.4, -439.9).s;
    const m = at(sJ - 4, 1, W2 + 0.9); bpMirror(kit, col, m.x, m.y, -m.q.tx, -m.q.ty);
    pole(...facing(sJ - 8, 1, W2 + 1.0, false), ['noTrucks']); pole(...facing(sJ + 6, 1, W2 + 1.0, true), ['chevron'], 0.6);
    const n = at(sJ - 12, 1, W2 + 1.6); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(n.q.ty, n.q.tx)).setPosition(n.x, 0, -n.y);
    kit.box('plaster', '#f2f0ea', -0.4, 0.4, 0, 2.0, -0.35, 0.35); kit.box('dark', '#4a5a7a', -0.22, 0.22, 1.2, 1.75, -0.36, -0.34); kit.prism('plaster', '#f2f0ea', [[-0.5, 2.0], [0.5, 2.0], [0, 2.35]], -0.4, 0.4);
    kit.box('matte', '#f4f2ea', -0.08, 0.08, 1.25, 1.65, -0.38, -0.36); I();
    for (const ds of [-18, -14]) { const b = at(sJ + ds, 1, W2 + 4); tryTree(b.x, b.y, (px, pz) => addTree('palm', px, pz, 3.5, { tint: leafTint('#6a9a3a', 0.7), w: 1.4 })); } // banani
    const lp = at(sJ + 3, -1, W2 + 0.8); curvedLamp(kit, lp.x, lp.y, lp.q.tx, lp.q.ty, -1); col.addPolygon(boxPolyRot(lp.x, -lp.y, 0.2, 0.2, 0), 9);
    pole(...facing(sJ + 10, 1, W2 + 1.0, false), ['limit50']); }
  // casa arancio isolata nel prato incolto, olivi e pino potato a nuvole (s 262-290)
  for (const s of [268, 274, 280]) { const p = at(s, -1, W2 + 8); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.1, cols: ['#7d8f6a'] })); }
  { const p = at(286, -1, W2 + 6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.4, r: 0.9, cols: ['#3e5a2e'] })); }
  for (const s of [302, 306]) { const p = at(s, -1, W2 + 5); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.SphereGeometry(0.8, 10, 8); g.translate(0, 0.8, 0); kit.add('leaf', g, '#3e6a2e'); I(); } // palle di bosso
  tree(312, -1, W2 + 9, 'broad', 8, 1.3, '#2f4a24');
  // coniglio bianco da giardino sul muretto (s 371 nord) e camion fermo sul lato sud
  { const p = at(371, -1, W2 + 1.6); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0.6, -p.y);
    const b = new THREE.SphereGeometry(0.22, 10, 8); b.scale(1, 0.9, 1.3); b.translate(0, 0.2, 0); kit.add('matte', b, '#f2f2ee');
    const h = new THREE.SphereGeometry(0.13, 10, 8); h.translate(0, 0.42, 0.22); kit.add('matte', h, '#f2f2ee');
    for (const x of [-0.05, 0.05]) kit.box('matte', '#f2f2ee', x - 0.025, x + 0.025, 0.5, 0.75, 0.18, 0.24); I(); }
  { const p = at(392, 1, W2 + 2.2); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y);
    kit.box('matte', '#efefec', -1.2, 1.4, 0.9, 3.4, -1.25, 1.25); kit.box('glass', '#3a4652', 1.38, 1.42, 2.0, 3.0, -1.1, 1.1); kit.box('dark', '#2a2a2a', -3.4, 1.4, 0.7, 1.0, -1.2, 1.2);
    for (const x of [-2.6, -1.4, 0.8]) for (const z of [-1.1, 1.1]) kit.disk('dark', '#1e1e1e', x, 0.5, 0.5, z - 0.15, z + 0.15, 14);
    kit.box('dark', '#5a5a5a', -3.4, -1.3, 1.0, 1.1, -1.2, 1.2); I();
    col.addPolygon(boxPolyRot(p.x - p.q.tx * 1, -(p.y - p.q.ty * 1), 2.5, 1.3, Math.atan2(p.q.ty, p.q.tx)), 3.4); }
  flat(406, 420, -1, W2, W2 + 6, '#a9a8a2', 0.075); // ingresso in autobloccanti grigi della villa col fotovoltaico
  for (const [s, off] of [[398, 7], [418, 6]]) { const p = at(s, 1, W2 + off); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.3, r: 0.9, cols: ['#3e5a2e'] })); }
  // campagna (da s 426): fossi d'erba ai lati, campi arati coi solchi, pali in cemento a nord, lampioni a pastorale
  for (const sd of [-1, 1]) {
    flat(426, chain.len - 1, sd, W2 + 0.2, W2 + 1.9, '#5a7a3a', 0.072);            // banchina erbosa
    flat(426, chain.len - 1, sd, W2 + 1.9, W2 + 3.0, '#33482a', 0.074);            // fosso
  }
  flat(430, chain.len - 1, -1, W2 + 3.2, W2 + 70, '#6e5442', 0.07); furrows(kit, o, 430, chain.len - 1, -1, 3.6, 70, '#5b4636', 1.4);
  for (const [a, b] of [[430, 476], [514, chain.len - 1]]) { flat(a, b, 1, W2 + 3.2, W2 + 60, '#7a5f48', 0.07); furrows(kit, o, a, b, 1, 3.6, 60, '#5e4838', 1.4); }
  flat(560, 600, -1, W2 + 3.2, W2 + 50, '#8aa356', 0.071); // campo d'orzo verde
  for (let s = 440, k = 0; s < chain.len - 6; s += 76, k++) { const sd = k % 2 ? 1 : -1, p = at(s, sd, W2 + 0.5); curvedLamp(kit, p.x, p.y, p.q.tx, p.q.ty, sd); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 9); }
  for (let s = 430; s < chain.len - 4; s += 50) { const p = at(s, 1, W2 + 3.4); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.CylinderGeometry(0.1, 0.14, 7.5, 6); g.translate(0, 3.75, 0); kit.add('matte', g, '#6b5640'); I(); } // pali di legno a sud
  // villa con le tre palme e il ponticello sul fosso (s 494, sud)
  for (const [ds, off] of [[-8, 9], [-2, 12], [6, 9]]) { const p = at(494 + ds, 1, W2 + off); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 7 + r())); }
  { const p = at(500, 1, W2 + 7); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#8a2333'] })); }
  { kit.base = local(490, 1, W2 + 1.9); kit.box('matte', '#a9a69e', -2, 2, 0, 0.3, 0, 1.2); const c = new THREE.CylinderGeometry(0.35, 0.35, 1.3, 12, 1, true); c.rotateX(Math.PI / 2); c.translate(0, 0.0, 0.6); kit.add('matte', c, '#8f8d88'); I(); }
  flat(486, 494, 1, W2 + 1.9, W2 + 3.0, '#9a9690', 0.078);
  void car; void inBuilding;
  done();
}

// ---------------------------------------------------------------- via Piave
function piaveExtras(o) {
  const { kit, col, pole, tryTree, chain, W2, inBuilding } = o;
  const { at, facing, local, flat, car, tree, done } = streetHelpers(o);
  const r = mulberry(1518), I = () => { kit.base = new THREE.Matrix4(); };
  const lampAt = (s, sd, dark = false) => { const p = at(s, sd, W2 + 0.6); if (inBuilding(p.x, p.y) || o.otherDist(p.x, p.y) < 1.5) return; if (dark) { kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.CylinderGeometry(0.05, 0.08, 6.5, 8); g.translate(0, 3.25, 0); kit.add('dark', g, '#3a3d40'); kit.box('dark', '#3a3d40', -0.25, 0.25, 6.45, 6.6, -0.18, 0.18); I(); } else curvedLamp(kit, p.x, p.y, p.q.tx, p.q.ty, sd); col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 8); };
  for (const [s, sd] of [[3, 1], [40, -1], [72, -1], [108, 1], [146, 1], [180, 1], [205, -1], [245, 1], [320, 1]]) lampAt(s, sd);
  lampAt(282, -1, true);
  // angolo est: fondo cieco e doppio specchio, cartello "vendesi" appeso al palo
  pole(...facing(5, 1, W2 + 1.6, true), ['deadEnd']);
  { const p = at(8, 1, W2 + 1.0); bpMirror(kit, col, p.x, p.y, p.q.tx, p.q.ty, 2.4, true);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(at(3, 1, W2 + 0.6).x, 0, -at(3, 1, W2 + 0.6).y); kit.box('matte', '#e8c020', -0.35, 0.35, 2.2, 2.7, 0.1, 0.12); I(); }
  // prato recintato a nord (s 0-40) con il boschetto in filari e il cantiere con la gru più in là
  for (let k = 0; k < 2; k++) for (let x = 0; x < 10; x++) { const p = at(4 + x * 4, 1, W2 + 42 + k * 7); tryTree(p.x, p.y, (px, pz) => addTree('broad', px, pz, 7 + r() * 2, { tint: leafTint('#5a8a3a', 0.66), w: 0.6 })); }
  { const p = at(30, 1, W2 + 68); towerCrane(kit, col, p.x, p.y, 0.4, 22, 24); }
  // lato nord s 40-70: grande albero solitario nel prato, tettoia in tela bianca sull'auto, faggio rosso e acero
  tree(46, 1, W2 + 12, 'broad', 9, 1.2, '#4f7a34');
  { kit.base = local(52, 1, W2 + 2.5); for (const x of [0, 5]) for (const z of [0, 3]) kit.box('metal', '#8a8f94', x - 0.04, x + 0.04, 0, 2.2, z - 0.04, z + 0.04); kit.box('matte', '#f2f2ee', -0.1, 5.1, 2.2, 2.35, -0.1, 3.1); I(); car(54.5, 1, W2 + 4, true); }
  tree(65, 1, W2 + 6, 'broad', 6, 1.0, '#5e2a2a');
  // giardini: magnolie a cupola, aceri giapponesi rossi e verdi, palme, ulivi
  for (const [s, sd, off, h] of [[90, 1, 6, 8], [112, 1, 8, 9], [124, 1, 7, 9], [108, -1, 8, 7], [174, -1, 9, 7]]) tree(s, sd, W2 + off, 'broad', h, 1.5, '#2a4a24');
  for (const [s, sd, off] of [[65, 1, 4], [107, -1, 5], [146, 1, 7], [151, -1, 4], [281, 1, 6], [286, 1, 9], [290, 1, 5], [178, -1, 4]]) { const p = at(s, sd, W2 + off); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.3, cols: ['#8a2333'] })); }
  tree(103, 1, W2 + 7, 'broad', 8, 1.2, '#5f8a3a'); tree(151, -1, W2 + 9, 'broad', 7, 1.1, '#5f8a3a');
  for (const [s, sd, off, h] of [[55, -1, 5, 5], [57, -1, 7, 5], [61, -1, 3, 4], [319, 1, 6, 6], [322, 1, 9, 5], [324, -1, 7, 7], [326, -1, 3, 4], [329, 1, 7, 6]]) { const p = at(s, sd, W2 + off); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, h)); }
  for (const [s, sd, off] of [[61, 1, 3], [163, 1, 4], [165, 1, 5], [145, 1, 5], [193, 1, 4], [236, 1, 7], [319, 1, 3]]) { const p = at(s, sd, W2 + off); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.0, cols: ['#7d8f6a', '#8a9a76'] })); }
  { const p = at(177, -1, W2 + 6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.2, r: 0.8, cols: ['#3e5a2e'] })); } // pino potato a nuvole
  tree(232, 1, W2 + 6, 'fir', 12, 0.8, '#2f4a2a');
  tree(255, 1, W2 + 7, 'dead', 12, 1.2, '#6a6a5a');
  for (const [s, off] of [[302, 5], [308, 5], [323, 8], [327, 8]]) tree(s, 1, W2 + off, 'pine', 11, 0.45, '#3a5a34'); // cipressi
  // incroci: senso vietato e specchio a s 72, "passaggio obbligatorio" a s 85, sosta vietata
  pole(...facing(70, -1, W2 + 1.0, true), ['noEntry']);
  { const p = at(76, -1, W2 + 0.9); bpMirror(kit, col, p.x, p.y, -p.q.tx, -p.q.ty); }
  pole(...facing(86, -1, W2 + 1.0, false), ['keepRight']);
  pole(...facing(118, -1, W2 + 1.0, false), ['noParking']); pole(...facing(275, -1, W2 + 1.0, false), ['noParking']);
  // piazzale del padiglione commerciale (s 122-140 sud): asfalto e ghiaia, stalli
  flat(122, 140, -1, W2, W2 + 9, '#6a6a68', 0.075);
  { const { stall } = streetHelpers(o); for (let s = 123; s < 140; s += 2.5) stall(s, -1, W2 + 0.2, 5); }
  car(126, -1, W2 + 2.6, true); car(133.5, -1, W2 + 2.6, true);
  // prato aperto e parcheggio (s 220-282 sud), auto sul prato, recinto dei cassonetti
  flat(245, 282, -1, W2, W2 + 5.4, '#5c5c5e', 0.075);
  { const { stall } = streetHelpers(o); for (let s = 246; s < 281; s += 2.5) stall(s, -1, W2 + 0.2, 5); }
  for (const s of [249, 256.5, 264, 274]) car(s, -1, W2 + 2.6, true);
  car(228, -1, W2 + 2.0, false);
  { kit.base = local(286, -1, W2 + 0.6); kit.box('dark', '#4a4c4e', 0, 3.2, 0, 2.0, 0, 1.4); for (let x = 0.1; x < 3.2; x += 0.16) kit.box('dark', '#3a3c3e', x, x + 0.08, 0.1, 1.95, -0.02, 0); I(); const p = at(287.6, -1, W2 + 1.3); col.addPolygon(boxPolyRot(p.x, -p.y, 1.6, 0.8, Math.atan2(p.q.ty, p.q.tx)), 2); }
  // passi carrai lastricati davanti alle ville dell'estremo ovest
  flat(318, 332, 1, W2, W2 + 1.4, '#d4b8a8', 0.076);
  // oltre la strada principale all'estremo ovest: pioppi cipressini, guardrail, pilastri in mattoni con le statuette
  for (let k = 0; k < 4; k++) { const x = -451 - k * 0.8, y = 219 + k * 7; tryTree(x, y, (px, pz) => addTree('aspen', px, pz, 19 + r() * 2, { tint: leafTint('#4f7a34', 0.66), w: 0.45 })); }
  for (const [x, y] of [[-447.5, 236.5], [-446.0, 240.6]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('brick', '#ffffff', -0.35, 0.35, 0, 2.2, -0.35, 0.35); kit.box('matte', '#d8d2c4', -0.42, 0.42, 2.2, 2.32, -0.42, 0.42); I(); statue(kit, x, 2.32, -y, 0.45); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.4, 0), 2.4); }
  { const a = [-443.4, 214], b = [-441.0, 232]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(a[0], 0, -a[1]);
    kit.box('metal', '#b4b8ba', 0, L, 0.5, 0.82, -0.05, 0.05); for (let x = 0; x <= L; x += 2) kit.box('metal', '#9a9ea0', x - 0.05, x + 0.05, 0, 0.82, 0.05, 0.17); I();
    col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, L / 2, 0.15, rot), 1); }
  void inBuilding;
  done();
}

// ================================================================ via Fornaci (rilievo Street View 2025, sv2/fornaci_notes.md)
// Due tronconi separati dalla ferrovia (il passaggio a livello è in viaFornaci): a nord il moncone dal paese ai binari,
// a sud la stradina lungo le ville della fornace, il piazzale della fornace, le ville con le siepi, l'incrocio con la
// zona 30 e poi la campagna con il fosso pieno d'acqua, i muri in ciottoli e le vecchie case coloniche in fondo.
function votiveNiche(kit, d) { // nicchia votiva ad arco acuto con l'immagine sacra dietro il vetro, vicino alla targa della via
  const { L } = d, x = Math.min(L - 1.2, 1.4);
  kit.box('plaster', '#f2efe6', x - 0.32, x + 0.32, 1.6, 2.5, 0, 0.06);
  kit.prism('plaster', '#f2efe6', [[x - 0.32, 2.5], [x + 0.32, 2.5], [x, 2.85]], 0, 0.06);
  kit.box('dark', '#3a4a6a', x - 0.2, x + 0.2, 1.72, 2.45, 0.06, 0.065);
  kit.box('matte', '#e8d8b0', x - 0.1, x + 0.1, 1.85, 2.3, 0.066, 0.07);
  kit.box('glass', '#c8d4dc', x - 0.22, x + 0.22, 1.7, 2.47, 0.07, 0.08);
  kit.box('matte', '#f4f4f0', x + 0.6, x + 1.2, 2.5, 2.75, 0, 0.03); // targa della via
}
function stairTurret(kit, d) { // casa moderna anni '60 su pilotis: torretta cilindrica della scala sul tetto piano
  const { L } = d, h = 6.6, x = L * 0.8;
  const c = new THREE.CylinderGeometry(1.3, 1.3, 3.0, 18); c.translate(x, h + 1.5, -2.2); kit.add('plaster', c, '#ece8e0');
  const t = new THREE.CylinderGeometry(1.4, 1.4, 0.15, 18); t.translate(x, h + 3.05, -2.2); kit.add('matte', t, '#c8c4bc');
  railing(kit, 0.3, L * 0.65, h, -0.3, 1.0, 0.12, '#6a6e72');
}
function brownClad(kit, d) { // villa anni '70 tutta in listelli bruni: loggia bianca con la balaustra a colonnine
  const { L, groundH } = d, x0 = L * 0.62, x1 = L - 0.4;
  kit.box('plaster', '#f0eee8', x0, x1, groundH, groundH + 2.6, -1.2, 0.05);
  for (let x = x0 + 0.1; x < x1; x += 0.22) { const b = new THREE.CylinderGeometry(0.05, 0.06, 0.8, 8); b.translate(x, groundH + 0.45, 0.02); kit.add('plaster', b, '#f4f2ec'); }
  kit.box('plaster', '#f4f2ec', x0, x1, groundH + 0.85, groundH + 0.95, -0.05, 0.08);
}
const FN_SPECS = {
  // moncone nord
  367675553: { h: 8.0, floors: 2, groundH: 3.0, ground: 'garage', garage: '#d8a090', garages: 1, wall: '#eadcc8', trim: '#f2eee6', plinth: '#e8a890', shutter: '#9a6a4a', shutterType: 'roller', balcony: true, railCol: '#f2eee6', roof: 'hip', roofCol: '#8a5a48', eave: 0.6, pitch: 0.24, decorate: floorBands('#f2c8b4') },
  // oltre la ferrovia: case viste solo da lontano
  367675194: { h: 2.9, floors: 1, wall: '#d8cbb8', trim: '#d8cbb8', shutter: null, blank: true, roof: 'gable', roofCol: '#8a5a48', eave: 0.3, pitch: 0.2 },
  367675067: { h: 7.2, floors: 2, wall: '#eee6d6', trim: '#f4efe6', shutter: '#6a4a30', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3 },
  367675401: { h: 8.6, floors: 3, wall: '#d8603a', trim: '#f2e6d6', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#8f5a46', eave: 0.6, pitch: 0.28 },
  367670230: { h: 7.0, floors: 2, wall: '#f0ece4', trim: '#f6f2ea', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.7, pitch: 0.3 },
  367672233: { h: 3.3, floors: 1, wall: '#c8c0b0', trim: '#c8c0b0', shutter: null, blank: true, roof: 'gable', roofCol: '#7a7a78', eave: 0.3, pitch: 0.2 },
  367675096: { h: 5.0, floors: 2, wall: '#ece8e0', trim: '#ece8e0', shutter: '#5a4a38', shutterType: 'wood', closed: 0.5, roof: 'gable', roofCol: '#4f6a3a', eave: 0.4, pitch: 0.36, noBand: true },
  367671400: { h: 6.8, floors: 2, wall: '#ece8e0', trim: '#f4f2ec', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.26 },
  // ville della fornace
  367673040: { h: 4.0, floors: 1, wall: '#d89070', trim: '#efe2d4', frame: '#3a3a3a', shutter: null, roof: 'hip', roofCol: '#a8604a', eave: 0.6, pitch: 0.32 },
  367670240: { h: 7.0, floors: 2, wall: '#ece6da', trim: '#f6f2ea', plinth: '#c8603e', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1], railCol: '#ece6da', roof: 'hip', roofCol: '#9a5c44', eave: 0.8, pitch: 0.3 },
  367675935: { h: 3.6, floors: 1, wall: '#d8704a', trim: '#f2ece2', plinth: '#a8553a', shutter: null, door: '#3a3a3a', roof: 'hip', roofCol: '#a85e44', eave: 0.5, pitch: 0.34, chimneys: 2 },
  367671586: { h: 7.4, floors: 2, wall: '#e6c068', trim: '#f4efe6', surround: 0.12, frame: '#6a4a30', shutter: null, roof: 'hip', roofCol: '#9a5c44', eave: 0.6, pitch: 0.3, chimneys: 2, decorate: quoins('#f4efe6') },
  367673350: { h: 4.2, floors: 1, groundH: 4.2, ground: 'showroom', wall: '#a85a40', trim: '#a85a40', frame: '#3a3a3a', shutter: null, roof: 'flat', roofCol: '#6a6a68', decorate: pvRoof(4.2, 0, 0.02, 0.8) },
  367675332: { h: 7.6, floors: 2, wall: '#c8c8c6', trim: '#b4b6b8', frame: '#6a6e72', shutter: null, roof: 'flat', roofCol: '#8a8c8e', winW: 2.4, spacing: 3.2 },
  // ville
  367676191: { h: 7.2, floors: 2, wall: '#e6cfa0', trim: '#f2ead8', surround: 0.12, shutter: '#3e5a3a', shutterType: 'wood', closed: 1, door: '#3e5a3a', roof: 'hip', roofCol: '#8a5a48', eave: 0.8, pitch: 0.28, chimneys: 2 },
  367670277: { h: 7.0, floors: 1, groundH: 7.0, ground: 'garage', garage: '#3a7a5a', garages: 2, wall: '#e8e8e6', trim: '#d8d8d6', shutter: null, roof: 'flat', roofCol: '#9a9c9e' },
  367671006: { h: 8.6, floors: 3, wall: '#d8cba8', top: '#ece2cc', trim: '#f2ece0', shutter: '#f0ede6', shutterType: 'roller', longBalcony: [1], railCol: '#a8603e', roof: 'flat', roofCol: '#8a8a88' },
  367675439: { h: 6.0, floors: 2, wall: '#6e5a4c', trim: '#f2f0ea', frame: '#f2f0ea', shutter: '#f0eee8', shutterType: 'roller', roof: 'gable', roofCol: '#5e4a3c', eave: 0.5, pitch: 1.6, noBand: true, decorate: brownClad },
  367674701: { h: 6.0, floors: 2, wall: '#6e5a4c', trim: '#f2f0ea', frame: '#f2f0ea', shutter: '#f0eee8', shutterType: 'roller', roof: 'flat', roofCol: '#5e4a3c', noBand: true },
  367670526: { h: 10.0, floors: 3, wall: '#d8603a', trim: '#e8dcd0', frame: '#6a6e72', shutter: '#b4b6b8', shutterType: 'roller', balconies: true, railCol: '#a8aaa8', roof: 'gable', roofCol: '#a8aeb4', eave: 0.5, pitch: 0.55 },
  // campagna
  367671185: { h: 4.0, floors: 1, groundH: 4.0, ground: 'showroom', wall: '#d8483a', trim: '#f0e8e0', frame: '#3a3a3a', shutter: null, roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.3, chimneys: 1 },
  367674624: { h: 7.0, floors: 2, groundH: 3.0, ground: 'garage', garage: '#e6dcc4', garages: 1, wall: '#f0eee8', trim: '#f6f4f0', shutter: '#c8b496', shutterType: 'roller', balcony: true, railCol: '#1e1e1e', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24, chimneys: 1 },
  367670195: { h: 7.0, floors: 2, wall: '#f0ebe0', trim: '#f6f2ea', plinth: '#b85a40', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3, chimneys: 2 },
  // in fondo: la vecchia casa colonica, la casa gialla con la nicchia, la casa moderna su pilotis
  367673189: { h: 8.5, floors: 2, wall: '#c8bca0', trim: '#c8bca0', shutter: '#4a7a4a', shutterType: 'wood', closed: 0.8, skip: 0.45, roof: 'gable', roofCol: '#a8604a', eave: 0.4, pitch: 0.38, noBand: true, chimneys: 2, decorate: peeling },
  367672927: { h: 3.0, floors: 1, wall: '#9a9488', trim: '#9a9488', shutter: null, blank: true, roof: 'gable', roofCol: '#7a7268', eave: 0.3, pitch: 0.25 },
  367672185: { h: 7.0, floors: 2, wall: '#e8d080', trim: '#f2e8c4', shutter: '#5a4a30', shutterType: 'wood', roof: 'gable', roofCol: '#9a5c44', eave: 0.5, pitch: 0.34, chimneys: 2, decorate: quoins('#c8a850') },
  367669984: { h: 6.6, floors: 2, groundH: 3.0, ground: 'portico', porticoPlain: true, bay: 3.2, porticoDepth: 2.4, wall: '#ece8e0', trim: '#f4f2ec', shutter: '#7a4a3a', shutterType: 'roller', closed: 0.6, longBalcony: [1], railCol: '#8a8e92', roof: 'flat', roofCol: '#c8c4bc', decorate: stairTurret },
  367675002: { h: 3.4, floors: 1, wall: '#ece8e0', trim: '#f4f2ec', shutter: '#7a4a3a', shutterType: 'roller', roof: 'flat', roofCol: '#c8c4bc' },
  367675305: { h: 7.0, floors: 2, wall: '#e8e070', trim: '#f4f2ec', plinth: '#f4f2ec', frame: '#3e6a4a', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5c44', eave: 1.0, pitch: 0.28, decorate: votiveNiche },
};

function fornaciNordExtras(o) { // moncone nord: marciapiede in autobloccanti rossi coi paletti, fondo cieco
  const { kit, col } = o, { at, facing, local, flat, done } = streetHelpers(o), W2 = o.W2;
  flat(2, 24, -1, W2, W2 + 1.6, '#8a5a4a', 0.12);
  for (let s = 5; s <= 20; s += 1.5) { kit.base = local(s, -1, W2 + 0.2); kit.box('metal', '#8a8e92', -0.04, 0.04, 0, 0.9, -0.04, 0.04); kit.base = new THREE.Matrix4(); const p = at(s, -1, W2 + 0.2); col.addPolygon(boxPolyRot(p.x, -p.y, 0.06, 0.06, 0), 1); }
  kit.base = local(5, -1, W2 + 0.2); kit.box('metal', '#8a8e92', 0, 15, 0.75, 0.8, -0.025, 0.025); kit.base = new THREE.Matrix4();
  o.pole(...facing(1.5, -1, W2 + 1.3, false), ['deadEnd', 'street:Via Fornaci']);
  done();
}

function fornaciExtras(o) { // via Fornaci a sud della ferrovia; sd -1 = est (sinistra andando verso sud)
  const { kit, col, pole, tryTree, chain, W2 } = o;
  const { at, facing, local, flat, car, tree, done } = streetHelpers(o);
  const r = mulberry(3155), I = () => { kit.base = new THREE.Matrix4(); };
  const frame = (s) => { const q = chain.at(s); return new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x, 0, -q.y); }; // x lungo la via, +z = ovest (sd +1)
  // strada chiusa a sud dei binari: barriera a pannelli col telone a collage, senso vietato, armadio delle ferrovie
  { kit.base = frame(1.2);
    kit.box('metal', '#8a8e92', -0.06, 0.06, 0, 1.35, -2.3, 2.3);
    kit.box('matte', '#e8e6e0', -0.08, 0.08, 0.1, 1.3, -2.25, 1.0);
    for (let k = 0; k < 12; k++) { const z = -2.2 + (k % 6) * 0.52, y = 0.2 + Math.floor(k / 6) * 0.55; kit.box('matte', k % 3 ? '#5a5a5a' : '#9a9a98', -0.085, 0.085, y, y + 0.45, z, z + 0.45); }
    kit.box('matte', '#c8202a', -0.085, 0.085, 0.2, 1.2, 1.1, 2.2); kit.box('matte', '#f2f2ee', -0.09, 0.09, 0.5, 0.9, 1.3, 2.0);
    kit.box('matte', '#9a9c9a', -0.4, 0.4, 0, 1.3, -W2 - 1.4, -W2 - 0.8); kit.box('matte', '#e8c020', -0.41, -0.4, 0.9, 1.1, -W2 - 1.25, -W2 - 0.95);
    for (let z = -2.2; z < 2.3; z += 0.18) kit.box('matte', '#f2f0ea', -1.25, -1.2, 0, 0.9 + (Math.round(z / 0.18) % 2) * 0.05, z, z + 0.08); // staccionata bianca dietro
    I(); const p = at(1.2, 1, 0); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, W2 + 1.5, Math.atan2(p.q.ty, p.q.tx)), 1.4);
    pole(...facing(1.8, 1, W2 + 0.4, true), ['noEntry']); }
  // ingresso della ditta (s 0-13 ovest): muro rosso e antracite con la scritta, cancello nero a volute fra pilastri in sassi
  { kit.base = local(2, 1, W2 + 0.8);
    kit.box('matte', '#c8302a', 0, 5, 0, 1.0, 0, 0.25); kit.box('matte', '#3c3c3e', 5, 9, 0, 1.0, 0, 0.25);
    I(); const p = at(4.5, 1, W2 + 0.75); o.ctx.sign({ M: new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx) + Math.PI).setPosition(p.x, 0, -p.y) }, 0, 0.5, 0.02, 3.4, 0.5, 'BENVENUTI', { bg: '#c8302a', fg: '#f4f2ec', font: 'bold 64px sans-serif' });
    const pc = at(7, 1, W2 + 0.9); col.addPolygon(boxPolyRot(pc.x, -pc.y, 4.5, 0.2, Math.atan2(pc.q.ty, pc.q.tx)), 1);
    kit.base = local(10, 1, W2 + 0.9);
    for (const x of [0, 6.6]) { kit.box('pebble', '#c89a7a', x - 0.35, x + 0.35, 0, 2.3, -0.35, 0.35); kit.box('brick', '#ffffff', x - 0.42, x + 0.42, 2.3, 2.45, -0.42, 0.42); }
    for (let x = 0.4; x < 6.2; x += 0.13) { const hh = 1.8 + 0.3 * Math.sin(Math.PI * ((x - 0.4) % 2.9) / 2.9); kit.box('dark', '#1a1a1a', x - 0.012, x + 0.012, 0.05, hh, -0.012, 0.012); }
    for (const yy of [0.15, 1.0]) kit.box('dark', '#1a1a1a', 0.35, 6.25, yy, yy + 0.04, -0.02, 0.02);
    for (let k = 0; k < 6; k++) { const c = new THREE.TorusGeometry(0.16, 0.015, 4, 12); c.translate(0.9 + k * 0.95, 1.3, 0); kit.add('dark', c, '#1a1a1a'); }
    I(); const pg = at(13.3, 1, W2 + 0.9); col.addPolygon(boxPolyRot(pg.x, -pg.y, 3.3, 0.15, Math.atan2(pg.q.ty, pg.q.tx)), 2.4);
    flat(10, 16.6, 1, W2, W2 + 14, '#8f8a84', 0.075); // vialetto in cubetti di porfido
    tree(16, 1, W2 + 15, 'deodar', 18, 1.0, '#3a5a3a');
    for (const [s, off] of [[9, 9], [19, 8]]) { const p2 = at(s, 1, W2 + off); tryTree(p2.x, p2.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.3, cols: ['#a8302a'] })); } }
  // giardino della villa est (s 13-28): magnolia, lauri e olivi potati a nuvola, palme verso i binari
  tree(20, -1, W2 + 10, 'broad', 12, 1.5, '#2a4a24');
  for (const [s, off] of [[15, 4], [24, 5], [27, 7]]) { const p = at(s, -1, W2 + off); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.6, r: 0.9, cols: ['#4a6a3a', '#7d8f6a'] })); }
  for (const s of [3, 6, 9]) { const p = at(s, -1, W2 + 3.5); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 4 + r() * 2)); }
  // portale del limite d'altezza (s 43): due montanti grigi, trave a 4,2 m con le piastre bianche appese
  { kit.base = frame(43);
    for (const z of [-W2 - 0.4, W2 + 0.4]) kit.box('metal', '#8a8e92', -0.08, 0.08, 0, 4.6, z - 0.08, z + 0.08);
    kit.box('metal', '#8a8e92', -0.06, 0.06, 4.4, 4.55, -W2 - 0.5, W2 + 0.5);
    for (let k = 0; k < 5; k++) { const z = -W2 + 0.4 + k * (2 * W2 - 0.8) / 4; kit.box('dark', '#2a2a2a', -0.005, 0.005, 4.2, 4.4, z - 0.005, z + 0.005); kit.box('matte', '#f2f2ee', -0.01, 0.01, 3.9, 4.2, z - 0.2, z + 0.2); }
    I(); for (const sd of [-1, 1]) { const p = at(43, sd, W2 + 0.4); col.addPolygon(boxPolyRot(p.x, -p.y, 0.1, 0.1, 0), 4.6); }
    pole(...facing(36, 1, W2 + 0.9, false), ['height450']); }
  // cabina metallica dei servizi nel muro (s 53 ovest), pali di cemento con i cavi
  { kit.base = local(53, 1, W2 + 0.5); kit.box('metal', '#8a8e92', 0, 1.0, 0, 1.4, -0.1, 0.35); I(); }
  // piazzale della fornace (s 63-128 ovest): cemento chiaro con le toppe d'asfalto, lampioni a globo all'ingresso della residenza
  flat(63, 128, 1, W2, W2 + 15, '#a9a7a2', 0.074);
  for (let k = 0; k < 7; k++) { const s0 = 66 + r() * 56, off = W2 + 2 + r() * 10; flat(s0, s0 + 1.5 + r() * 2, 1, off, off + 1 + r() * 1.5, '#4a4a4c', 0.076); }
  for (const s of [68, 75]) { const p = at(s, 1, W2 + 0.8); if (roadDepth(p.x, p.y) > 0.1) continue; kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.CylinderGeometry(0.05, 0.07, 3.0, 8); g.translate(0, 1.5, 0); kit.add('dark', g, '#1e1e1e'); const b = new THREE.SphereGeometry(0.25, 12, 8); b.translate(0, 3.2, 0); kit.add('glass', b, '#f2f0e8'); I(); col.addPolygon(boxPolyRot(p.x, -p.y, 0.1, 0.1, 0), 3); }
  pole(...facing(98, -1, W2 + 0.9, false), ['cycle']); // ingresso del sentiero ciclopedonale
  for (const s of [112, 118, 124]) tree(s, -1, W2 + 4, 'broad', 7, 0.6, '#5a7a34'); // platani capitozzati
  // villa con la serra a tunnel e l'olivo sopra il cancelletto (s 128-140 est)
  { const p = at(134, -1, W2 + 6); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y);
    const t = new THREE.CylinderGeometry(1.5, 1.5, 6, 14, 1, true, 0, Math.PI); t.rotateZ(Math.PI / 2); t.rotateX(Math.PI / 2); t.rotateY(Math.PI / 2); kit.add('glass', t, '#e8eae6'); I();
    col.addPolygon(boxPolyRot(p.x, -p.y, 3, 1.5, Math.atan2(p.q.ty, p.q.tx)), 1.5); }
  { const p = at(134, -1, W2 + 1.8); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.2, r: 1.4, cols: ['#7d8f6a'] })); }
  // giardino in ghiaia rossa e cassetta dei contatori davanti alla villa in listelli bruni (s 140-152 ovest)
  flat(138, 153, 1, W2 + 0.3, W2 + 3.5, '#8a5a48', 0.075);
  { kit.base = local(152, 1, W2 + 0.6); kit.box('matte', '#9a9c9a', 0, 0.8, 0, 1.2, 0, 0.35); I(); }
  for (const s of [141, 145, 149]) { const p = at(s, 1, W2 + 2); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 0.9, r: 0.7, cols: [s === 145 ? '#a8302a' : '#4a6a3a'] })); }
  // platani capitozzati all'angolo (s 183 est), canneto e pioppi sul lato ovest, pergola con il glicine (s 173 est)
  for (const s of [181, 185]) tree(s, -1, W2 + 3, 'dead', 7, 0.8, '#6a6a5a');
  for (const s of [165, 170, 176]) tree(s, 1, W2 + 7, 'aspen', 17, 0.5, '#4f7a34');
  { kit.base = local(171, -1, W2 + 3); for (const x of [0, 3]) for (const z of [0, 2.5]) kit.box('matte', '#6a4a30', x - 0.07, x + 0.07, 0, 2.4, z - 0.07, z + 0.07); kit.box('leaf', '#8a7ab8', -0.3, 3.3, 2.4, 2.7, -0.3, 2.8); I(); }
  flat(190, 196, 1, W2, W2 + 25, '#b8ad98', 0.074); // capezzagna in ghiaia verso il campo
  // incrocio della zona 30 (s 233): stop e "30" sulla laterale, specchi gemelli, divieto ai camion
  pole(...facing(226, -1, W2 + 1.0, false), ['crossroads']);
  { const p = at(236, 1, W2 + 0.9); bpMirror(kit, col, p.x, p.y, -p.q.tx, -p.q.ty, 2.4, true); }
  pole(...facing(240, -1, W2 + 1.0, true), ['noTrucks', 'limit30']);
  flat(228, 245, 1, W2, W2 + 2.5, '#4a4a4c', 0.075); // pista ciclopedonale che si stacca verso sud-ovest
  for (let s = 228; s < 245; s++) { // ringhiera della pista, interrotta dove passa la laterale
    const a = at(s, 1, W2 + 2.6), b = at(s + 1, 1, W2 + 2.6); if (roadDepth(a.x, a.y) > -0.2 || roadDepth(b.x, b.y) > -0.2) continue;
    kit.base = local(s, 1, W2 + 2.6); railing(kit, 0, 1, 0, 0, 1.1, 1.0, '#a8aaa8'); I();
  }
  // campagna (s 240-328 ovest): banchina in ghiaia, fosso pieno d'acqua, prati coi pioppi cipressini, salice
  flat(245, 328, 1, W2, W2 + 4, '#b8ad98', 0.074);
  flat(245, 328, 1, W2 + 4, W2 + 7, '#56665a', 0.076);
  flat(245, 328, 1, W2 + 7, W2 + 45, '#8fae4a', 0.07);
  for (const s of [252, 259, 266, 290, 312]) tree(s, 1, W2 + 9, 'aspen', 18, 0.45, '#4f7a34');
  tree(278, 1, W2 + 10, 'broad', 10, 1.4, '#7a9a4a'); tree(302, 1, W2 + 8, 'dead', 9, 1.0, '#4a6a34');
  for (const s of [258, 300]) car(s, 1, W2 + 2, false);
  tree(288, -1, W2 + 9, 'broad', 9, 1.2, '#7a2e2a'); // faggio rosso nel giardino della villa corallo
  // stradina rurale (s 328-408): il fosso corre lungo la carreggiata, ontani e salici sulla sponda, dare precedenza e delineatore al ponticello
  flat(328, 408, 1, W2 + 0.6, W2 + 3.8, '#56665a', 0.076);
  flat(328, 408, 1, W2 + 3.8, W2 + 40, '#8fae4a', 0.07);
  for (let s = 332; s < 406; s += 9 + r() * 6) tree(s, 1, W2 + 5 + r() * 2, 'broad', 9 + r() * 4, 1.1, r() < 0.5 ? '#5f8a3a' : '#7a9a4a');
  pole(...facing(353, 1, W2 + 0.4, false), ['giveWay']);
  { const p = at(388, 1, W2 + 0.45); delineator(kit, p.x, p.y, Math.atan2(p.q.ty, p.q.tx)); }
  { kit.base = local(383, -1, W2 + 0.4); kit.box('brick', '#ffffff', 0, 0.5, 0, 1.8, 0, 0.5); for (let x = 0.6; x < 3.6; x += 0.12) kit.box('metal', '#7a4a30', x, x + 0.025, 0.1, 1.3, 0.2, 0.23); kit.box('metal', '#7a4a30', 0.6, 3.6, 1.2, 1.25, 0.2, 0.23); I(); }
  // in fondo: aia in cemento, prato col canestro, sacchi della spazzatura, stop
  { kit.base = local(425, 1, W2 + 10); kit.box('metal', '#4a4e52', -0.06, 0.06, 0, 3.0, -0.06, 0.06); kit.box('metal', '#4a4e52', -0.04, 0.04, 2.9, 3.0, 0, 0.9); kit.box('matte', '#f2f2ee', -0.6, 0.6, 2.9, 3.6, 0.9, 0.95); const h = new THREE.TorusGeometry(0.23, 0.015, 4, 14); h.rotateX(Math.PI / 2); h.translate(0, 3.05, 1.2); kit.add('metal', h, '#e86020'); I(); }
  for (let k = 0; k < 5; k++) { const p = at(412 + k * 0.6, 1, W2 + 0.7 + (k % 2) * 0.5); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.SphereGeometry(0.3, 8, 6); g.scale(1, 1.2, 1); g.translate(0, 0.32, 0); kit.add('dark', g, k % 2 ? '#2a2a2a' : '#4a4a48'); I(); }
  pole(...facing(chain.len - 5, 1, W2 + 0.6, false), ['stop']);
  // lampioni a pastorale grigi sul lato est, uno dritto in campagna
  for (const [s, sd] of [[22, -1], [62, -1], [102, -1], [136, -1], [174, -1], [210, -1], [268, -1], [318, -1], [418, -1], [420, 1]]) {
    const p = at(s, sd, W2 + 0.6); if (o.inBuilding(p.x, p.y) || o.otherDist(p.x, p.y) < 1.5) continue;
    curvedLamp(kit, p.x, p.y, p.q.tx, p.q.ty, sd); col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 8);
  }
  { const p = at(398, -1, W2 + 0.6); modernLamp(kit, p.x, p.y, p.q.tx, p.q.ty, -1); col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 7); }
  done();
}

// ================================================================ centro entro 500 m (rilievo Street View 2025: sv2/piazza_croce_rossi_notes.md, quartiere_notes.md)
// Piazza Umberto I (lato est lastricato del mercato, lato ovest davanti al municipio: municipio, monumento e scuole sono in civici.js),
// via Benedetto Croce e via Don Ottaviano Rossi (stradine di villette anni '60-'80 con la riga rosa sul bordo),
// e il quartiere a nord di via Piave: via Quattro Novembre, via Trieste, via Trento, via dei Fanti, via Pasubio.
const hStripes = (c1, c2, h = 7.0, step = 0.5) => (kit, d) => { // intonaco a fasce orizzontali (villa a fasce di via Trieste)
  const { L } = d, H = h - 0.3;
  for (let y = 0.3, k = 0; y < H; y += step, k++) if (k % 2) kit.box('plaster', c2, -0.02, L + 0.02, y, y + step, 0, 0.015);
  void c1;
};
const shellRoof = (h, depth = 20, bay = 5) => (kit, d) => { // capannone con la copertura a volte sottili in cemento
  const { L } = d;
  for (let x = 0; x < L - 0.5; x += bay) {
    const w = Math.min(bay, L - x), g = new THREE.CylinderGeometry(w / 2, w / 2, depth, 16, 1, true, -Math.PI / 2, Math.PI);
    g.rotateX(Math.PI / 2); g.scale(1, 0.45, 1); g.translate(x + w / 2, h, -depth / 2 + 0.6); kit.add('matte', g, '#a8a49a');
    kit.box('matte', '#9a968c', x - 0.12, x + 0.12, h - 0.1, h + 0.25, -depth + 0.6, 1.2); // costoloni sporgenti
  }
  kit.box('glass', '#6e7a78', 0, L, h - 1.6, h - 0.3, -0.02, 0.02); // nastro di policarbonato sotto la copertura
};
const pentPorch = (c, depth = 1.6) => (kit, d) => { // tettoia in coppi lungo tutto il piano terra
  const { L, groundH } = d, y = Math.min(groundH, 3.0);
  const g = new THREE.BoxGeometry(L - 0.4, 0.1, depth); g.rotateX(-0.28); g.translate(L / 2, y + 0.15, depth / 2); kit.add('roof', g, c);
  for (let x = 0.4; x < L - 0.2; x += Math.max(2.4, (L - 0.8) / Math.max(1, Math.round((L - 0.8) / 3.2)))) kit.box('matte', '#ece8e0', x - 0.12, x + 0.12, 0, y, depth - 0.25, depth - 0.01);
};
const extStair = (rail) => (kit, d) => outerStair(rail)(kit, d);
const shed = (c = '#d8cbb8', roofCol = '#8a5a48') => ({ h: 2.8, floors: 1, wall: c, trim: c, shutter: null, blank: true, roof: 'gable', roofCol, eave: 0.3, pitch: 0.25 });
function barBand(kit, d) { // fascia blu e bianca a strisce diagonali alla base dell'officina (via Trieste)
  const { L } = d;
  for (let x = 0, k = 0; x < L; x += 0.35, k++) kit.prism('matte', k % 2 ? '#2a4e9a' : '#f2f2f2', [[x, 0], [x + 0.35, 0], [x + 0.85, 1.2], [x + 0.5, 1.2]].map(([a, b]) => [Math.min(a, L), b]), 0.01, 0.025);
}
function brickVents(kit, d) { // timpano con due gelosie in mattoni a nido d'ape, portico giallo (bungalow d'angolo di via dei Fanti)
  const { L } = d;
  for (const cx of [L * 0.32, L * 0.68]) { kit.box('brick', '#ffffff', cx - 0.45, cx + 0.45, 3.4, 4.2, 0, 0.04); for (let y = 3.5; y < 4.1; y += 0.16) for (let x = cx - 0.38; x < cx + 0.38; x += 0.2) kit.box('dark', '#2a2420', x, x + 0.08, y, y + 0.08, 0.04, 0.045); }
  kit.box('plaster', '#e3b23c', L * 0.2, L * 0.8, 0, 2.6, 0, 0.04);
  for (const x of [L * 0.2, L * 0.5, L * 0.8]) kit.box('plaster', '#e3b23c', x - 0.18, x + 0.18, 0, 2.6, 0, 1.4);
}
const CQ_SPECS = {
  // ---- Piazza Umberto I, lato est
  367675110: { h: 3.0, floors: 1, wall: '#c8c6c0', trim: '#c8c6c0', shutter: null, blank: true, roof: 'flat', roofCol: '#9a9894' },
  367675309: { h: 8.4, floors: 2, wall: '#e6d08e', trim: '#f2eee2', surround: 0.12, shutter: '#6a4a32', shutterType: 'wood', roof: 'hip', roofCol: '#a85a40', eave: 0.6, pitch: 0.3, chimneys: 1, decorate: awningFront('#e8e4d4') },
  367671563: { h: 2.9, floors: 1, wall: '#e8dcc0', trim: '#e8dcc0', shutter: null, roof: 'flat', roofCol: '#7aa070' },
  367672683: shed('#e8dcc0'), 367672652: shed('#d8d2c6'),
  367673721: { h: 9.1, floors: 2, wall: '#e8d6a2', trim: '#f2eee2', shutter: '#6a4a32', shutterType: 'wood', balcony: true, roof: 'hip', roofCol: '#a85a40', eave: 0.6, pitch: 0.3, chimneys: 1 },
  367675850: { h: 8.4, floors: 3, wall: '#d9bc8c', trim: '#f2eee2', shutter: '#6a4a30', shutterType: 'roller', longBalcony: [1, 2], railCol: '#ece6d6', roof: 'hip', roofCol: '#a85a40', eave: 0.6, pitch: 0.28, chimneys: 2, decorate: combine(stoneBand('#b0503a'), bpAwnings('#3e7a4a', '#f0f0e8', true)) },
  367674243: { h: 6.2, floors: 2, wall: '#c09a68', trim: '#d8c09a', shutter: '#6a4a30', shutterType: 'roller', balcony: true, railCol: '#2a2a2a', roof: 'hip', roofCol: '#a85a40', eave: 0.5, pitch: 0.3 },
  // ---- via Benedetto Croce
  367675206: { h: 6.5, floors: 2, groundH: 3.0, ground: 'garage', garage: '#8a9a9e', garages: 1, wall: '#b8b2a4', trim: '#b8b2a4', shutter: '#6a6a62', shutterType: 'wood', closed: 1, balcony: true, roof: 'gable', roofCol: '#7a6a5e', eave: 0.4, pitch: 0.36, noBand: true, decorate: peeling },
  367675450: { h: 8.0, floors: 2, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#8a5a3a', shutterType: 'roller', longBalcony: [1], railCol: '#2a2a2a', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.24 },
  367676093: { h: 8.0, floors: 2, groundH: 3.0, ground: 'garage', garage: '#9a9a98', garages: 1, wall: '#f2f0ea', trim: '#f6f4ee', shutter: '#8a5a3a', shutterType: 'roller', longBalcony: [1], railCol: '#2e4a3c', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.24 },
  367669920: { h: 4.2, floors: 1, groundH: 4.2, ground: 'portico', porticoPlain: true, bay: 3.0, porticoDepth: 2.0, wall: '#ece8dc', trim: '#f4f2ea', shutter: '#7a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#9a5a40', eave: 0.9, pitch: 0.3 },
  367670124: { h: 10.0, floors: 3, wall: '#e8e0cc', trim: '#f2ecde', shutter: '#6a4a30', shutterType: 'roller', roof: 'hip', roofCol: '#a35a3e', eave: 0.7, pitch: 0.3 },
  367669955: { h: 7.0, floors: 2, wall: '#d9a07a', trim: '#e2b48e', shutter: '#8a5a3c', shutterType: 'roller', closed: 0.2, balcony: true, railCol: '#d8d8d4', roof: 'hip', roofCol: '#7e6458', eave: 0.7, pitch: 0.28, decorate: bpAwnings('#efe6d0', '#e2d6bc') },
  367670244: { h: 7.4, floors: 2, groundH: 3.2, ground: 'portico', arches: true, porticoPlain: true, bay: 3.0, porticoDepth: 2.0, wall: '#ec7845', trim: '#e8c050', surround: 0.14, shutter: '#7a3a2a', shutterType: 'wood', roof: 'hip', roofCol: '#b85a3e', eave: 0.6, pitch: 0.3, chimneys: 3, decorate: quoins('#e8c050') },
  367675823: { h: 7.0, floors: 2, wall: '#e6d6a0', trim: '#f2eedc', shutter: '#6a4a30', shutterType: 'roller', roof: 'flat', roofCol: '#4a3a30', decorate: bpAwnings('#e8c050', '#f2eedc') },
  367669978: { h: 4.0, floors: 1, groundH: 4.0, ground: 'portico', porticoPlain: true, bay: 3.0, porticoDepth: 2.2, wall: '#e0cc90', trim: '#f2eedc', shutter: '#6a4a30', shutterType: 'roller', roof: 'flat', roofCol: '#4a3a30', decorate: bpAwnings('#e8c050', '#f2eedc', true) },
  367674329: { h: 6.6, floors: 2, wall: '#e6d6a0', trim: '#f2eedc', shutter: '#6a4a30', shutterType: 'roller', roof: 'flat', roofCol: '#4a3a30', chimneys: 1 },
  367670278: { h: 7.9, floors: 2, groundH: 3.2, wall: '#f0ede4', trim: '#f6f4ee', shutter: '#5a3e2e', shutterType: 'wood', balcony: true, railCol: '#f2f2ee', roof: 'hip', roofCol: '#b0604a', eave: 0.6, pitch: 0.3, chimneys: 1 },
  // ---- via Don Ottaviano Rossi
  367674682: { h: 8.2, floors: 2, groundH: 3.4, wall: '#f0ede6', trim: '#f6f4ee', shutter: '#7a4a35', shutterType: 'roller', balconies: true, railCol: '#8a5a3e', roof: 'hip', roofCol: '#8a6a5a', eave: 0.7, pitch: 0.28, chimneys: 2 },
  367670235: { h: 6.6, floors: 2, groundH: 3.0, ground: 'garage', garage: '#8a4e34', garages: 1, wall: '#f0ece4', trim: '#d8b060', shutter: '#6e4a35', shutterType: 'roller', longBalcony: [1], railCol: '#4a3428', roof: 'gable', roofCol: '#7a5a48', eave: 1.0, pitch: 0.2, decorate: stoneBand('#8a4e34') },
  367673338: { h: 7.8, floors: 2, groundH: 3.0, ground: 'garage', garage: '#f2f0ea', garages: 1, wall: '#e8957a', trim: '#f2ece0', frame: '#5a3a28', plinth: '#a86a4a', shutter: '#5a3a28', shutterType: 'wood', longBalcony: [1], railCol: '#2a2a28', roof: 'gable', roofCol: '#8a5a48', eave: 1.2, pitch: 0.4, decorate: gable70(7.8, '#2a2a28') },
  367673698: { h: 3.4, floors: 1, wall: '#e8957a', trim: '#e8957a', shutter: null, blank: true, roof: 'flat', roofCol: '#8a8884' },
  367675910: { h: 6.7, floors: 2, wall: '#f0ede6', trim: '#d8b860', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6a4a3a', eave: 0.7, pitch: 0.28, chimneys: 1, decorate: stoneBand('#8a4a30') },
  // ---- via Quattro Novembre
  367673859: { h: 7.0, floors: 2, wall: '#f0c48c', trim: '#f4f2ec', shutter: '#efefea', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.28 },
  367675294: { h: 7.5, floors: 2, groundH: 3.0, ground: 'garage', garage: '#e6e6e2', garages: 2, wall: '#edc98e', trim: '#f4f2ec', shutter: '#efefea', shutterType: 'roller', balcony: true, roof: 'hip', roofCol: '#5e4a3e', eave: 0.9, pitch: 0.26 },
  367670264: { h: 7.2, floors: 2, groundH: 3.4, wall: '#eeece6', trim: '#f4f2ec', plinth: '#b5b2aa', shutter: '#a58a6e', shutterType: 'roller', balcony: true, railCol: '#eeece6', door: '#6b4a30', roof: 'hip', roofCol: '#9e5b42', eave: 0.7, pitch: 0.28, chimneys: 2 },
  367674845: { h: 8.0, floors: 2, wall: '#c75a3e', trim: '#f4f2ec', shutter: '#efefea', shutterType: 'roller', roof: 'hip', roofCol: '#5e4a3e', eave: 0.7, pitch: 0.28, chimneys: 2, decorate: leanTo('#4a4038') },
  367672083: { h: 6.4, floors: 2, wall: '#b9b6ae', trim: '#b9b6ae', shutter: null, blank: true, roof: 'flat', roofCol: '#a9a69e', decorate: scaffoldFront },
  367674392: { h: 9.5, floors: 2, groundH: 3.4, wall: '#a65e3e', trim: '#c9c5bc', plinth: '#c9c5bc', shutter: '#cfc6b2', shutterType: 'roller', longBalcony: [1], railCol: '#2b2b2b', roof: 'hip', roofCol: '#9e5b42', eave: 0.9, pitch: 0.28, chimneys: 1 },
  // ---- via Trieste
  367672165: { h: 4.5, floors: 1, groundH: 4.5, ground: 'showroom', wall: '#e8e6e0', trim: '#e8e6e0', frame: '#3d4a5a', shutter: null, roof: 'flat', roofCol: '#8e908e', decorate: barBand },
  367675764: { h: 8.3, floors: 2, wall: '#a9b5c2', trim: '#f4f2ec', shutter: '#4a4e52', shutterType: 'roller', balconies: true, railCol: '#b4b8ba', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.28, chimneys: 1, decorate: bpAwnings('#e6e0cf', '#d8d0bc', true) },
  367675489: shed('#d8d2c6'), 367673156: shed('#e8e2d4'), 367675725: shed('#d8d2c6'), 367674994: shed('#c8c0b0'),
  367672933: { h: 3.2, floors: 1, wall: '#f0efea', trim: '#f0efea', shutter: null, blank: true, roof: 'flat', roofCol: '#9a9894' },
  367676224: { h: 8.0, floors: 2, wall: '#f0efea', trim: '#f0efea', frame: '#5a6a7a', shutter: null, roof: 'gable', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.18, winW: 2.6, decorate: stoneBand('#c4553a') },
  367673680: { h: 7.5, floors: 2, wall: '#eeede8', plinth: '#e5d9b0', trim: '#f4f2ec', shutter: '#8e3a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.26, decorate: extStair('#5a3a2a') },
  367675308: { h: 9.0, floors: 3, wall: '#ece2b0', trim: '#f4f0e0', shutter: '#7a5038', shutterType: 'roller', balcony: true, railCol: '#f4f2ec', roof: 'hip', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.28 },
  367675967: { h: 7.5, floors: 2, wall: '#ede3b5', trim: '#f4f2ec', shutter: '#7a5038', shutterType: 'roller', balcony: true, railCol: '#f4f2ec', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.28, chimneys: 1, decorate: bpAwnings('#c8302a', '#f2f2ee') },
  367673757: { h: 6.3, floors: 2, wall: '#ede3b0', trim: '#2f3a35', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24, decorate: hStripes('#ede3b0', '#f5f0de', 6.3) },
  367675357: { h: 8.6, floors: 2, wall: '#ede3b0', trim: '#2f3a35', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24, decorate: combine(hStripes('#ede3b0', '#f5f0de', 8.6), pvRoof(8.6, 1.0, 0.24, 0.6)) },
  367669913: { h: 8.0, floors: 2, wall: '#9c8a93', trim: '#2f3a35', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24 },
  367676085: { h: 9.4, floors: 2, wall: '#ede3b0', trim: '#2f3a35', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24, decorate: combine(hStripes('#ede3b0', '#f5f0de', 9.4), bpAwnings('#f2f2ee', '#3e7a4a')) },
  367675760: { h: 7.4, floors: 2, wall: '#9c8a93', trim: '#2f3a35', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24 },
  367670822: { h: 7.0, floors: 1, groundH: 7.0, ground: 'garage', garage: '#6e726f', garages: 2, wall: '#c9c4b5', trim: '#b4b0a4', shutter: null, roof: 'flat', roofCol: '#a8a49a', decorate: shellRoof(7.0) },
  // ---- via Trento
  367675232: { h: 4.8, floors: 1, groundH: 4.8, wall: '#d7744c', trim: '#f4f2ec', frame: '#f4f2ec', shutter: null, grates: true, roof: 'hip', roofCol: '#5e4a3e', eave: 0.8, pitch: 0.3, chimneys: 2 },
  367672186: { h: 7.5, floors: 2, wall: '#efede6', trim: '#f6f4ee', shutter: '#6e4a35', shutterType: 'roller', roof: 'gable', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.24, decorate: awningFront('#7a5038') },
  1421123492: { h: 7.8, floors: 2, wall: '#f2f1ec', trim: '#f2f1ec', frame: '#3a3d40', shutter: '#3a3d40', shutterType: 'roller', roof: 'hip', roofCol: '#7a6a5e', eave: 0.5, pitch: 0.22 },
  367670698: shed('#6e5a44', '#5e4a3e'), 367671621: shed('#6e5a44', '#5e4a3e'), 367672597: shed('#6e5a44', '#5e4a3e'),
  367670691: shed('#6e5a44', '#5e4a3e'), 367671403: shed('#6e5a44', '#5e4a3e'), 367672005: shed('#6e5a44', '#5e4a3e'),
  367671313: shed('#6e5a44', '#5e4a3e'), 367671875: shed('#6e5a44', '#5e4a3e'), 367671155: shed('#6e5a44', '#5e4a3e'), 367672592: shed('#6e5a44', '#5e4a3e'),
  367670571: { h: 7.3, floors: 2, wall: '#f2f0ea', trim: '#d9a55a', shutter: '#cfc3a8', shutterType: 'roller', balconies: true, railCol: '#6a6e72', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.24, chimneys: 2, decorate: combine(pentPorch('#7a4a3a'), bpAwnings('#f2eedc', '#e6dcc4', true)) },
  367670505: { h: 7.2, floors: 2, wall: '#e3cfa0', trim: '#f2ead6', shutter: '#6e4a35', shutterType: 'roller', balconies: true, railCol: '#5a3a2a', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 3 },
  367670588: { h: 8.8, floors: 2, groundH: 3.2, wall: '#ebddb5', trim: '#c8553a', shutter: '#6e4a35', shutterType: 'roller', longBalcony: [1], railCol: '#ebddb5', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.26, chimneys: 3, decorate: combine(floorBands('#c8553a'), bpAwnings('#e8c9a0', '#c8553a', true)) },
  367670494: { h: 8.6, floors: 2, wall: '#ddbe8a', trim: '#f2e6c8', shutter: '#6e4a35', shutterType: 'roller', roof: 'gable', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.32, chimneys: 3, decorate: bpAwnings('#b83a32', '#e6d8b8') },
  // ---- via dei Fanti
  367673284: { h: 6.0, floors: 2, wall: '#f1f0eb', trim: '#f6f5f0', shutter: '#2f4a3d', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 0.8, pitch: 0.26 },
  367675279: { h: 8.5, floors: 2, wall: '#f1f0eb', trim: '#f6f5f0', shutter: '#2f4a3d', shutterType: 'roller', door: '#2f4a3d', balcony: true, railCol: '#f1f0eb', roof: 'hip', roofCol: '#6e4a3a', eave: 0.9, pitch: 0.26, chimneys: 1, decorate: pentPorch('#a75a3e', 1.2) },
  367675728: { h: 7.5, floors: 2, groundH: 3.0, ground: 'garage', garage: '#8a4a32', garages: 2, wall: '#eeece6', trim: '#f6f4ee', shutter: '#6e4a35', shutterType: 'roller', roof: 'gable', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.55 },
  367675632: { h: 7.4, floors: 2, groundH: 3.0, ground: 'garage', garage: '#a0583a', garages: 2, wall: '#eeece6', trim: '#f6f4ee', shutter: '#6e4a35', shutterType: 'roller', roof: 'gable', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.55 },
  367675563: { h: 10.0, floors: 3, groundH: 3.0, ground: 'garage', garage: '#8e908e', garages: 1, wall: '#f0efea', trim: '#f6f5f0', shutter: '#6e4a35', shutterType: 'roller', balcony: true, railCol: '#f0efea', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, decorate: bpAwnings('#e6d9b5', '#f6f2e6') },
  367673202: { h: 3.2, floors: 1, wall: '#f0efea', trim: '#f0efea', shutter: null, blank: true, roof: 'flat', roofCol: '#9a9894' },
  367674879: { h: 7.2, floors: 2, wall: '#efc560', trim: '#e0703c', surround: 0.14, shutter: '#6e4a35', shutterType: 'roller', balcony: true, railCol: '#e8956a', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 2, decorate: extStair('#e8956a') },
  367675516: { h: 8.4, floors: 2, wall: '#efc560', trim: '#e0703c', surround: 0.14, shutter: '#6e4a35', shutterType: 'roller', balcony: true, railCol: '#e8956a', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 2, decorate: extStair('#e8956a') },
  367670406: { h: 9.4, floors: 2, wall: '#e8956a', trim: '#e0703c', surround: 0.14, shutter: '#6e4a35', shutterType: 'roller', balcony: true, railCol: '#efc560', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 2, decorate: combine(extStair('#efc560'), pvRoof(9.4, 0.7, 0.26, 0.7)) },
  367676253: { h: 9.0, floors: 2, wall: '#f0efea', trim: '#f6f5f0', plinth: '#b87952', shutter: '#6e4a35', shutterType: 'roller', balcony: true, railCol: '#f0efea', roof: 'hip', roofCol: '#6e4a3a', eave: 1.1, pitch: 0.24 },
  367673568: { h: 4.6, floors: 1, groundH: 4.6, wall: '#c98f5e', trim: '#f2ece0', shutter: null, grates: true, roof: 'gable', roofCol: '#6e4a3a', eave: 0.5, pitch: 0.3, decorate: combine(brickVents, peeling) },
  // ---- via Pasubio
  367668916: { h: 9.5, floors: 2, wall: '#ede3c3', trim: '#4a3a30', shutter: '#6e4a35', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.2, pitch: 0.22, chimneys: 2 },
  367674200: shed('#d8d2c6'), 367673335: shed('#e8e2d4', '#7a7a78'),
  367670794: { h: 8.7, floors: 2, groundH: 3.4, wall: '#ebd27a', trim: '#f4f0e0', frame: '#3a3a3a', shutter: null, balcony: true, railCol: '#1e1e1e', roof: 'hip', roofCol: '#6e4a3a', eave: 0.9, pitch: 0.26, decorate: floorBands('#f4f0e0') },
  367671058: { h: 3.0, floors: 1, wall: '#eedb9c', trim: '#eedb9c', shutter: null, blank: true, roof: 'flat', roofCol: '#6e6e6c' },
  367672062: { h: 9.0, floors: 2, wall: '#eedb9c', trim: '#f4f0e0', shutter: '#6a4a30', shutterType: 'wood', grates: true, balcony: true, railCol: '#1e1e1e', roof: 'gable', roofCol: '#6e4a3a', eave: 0.6, pitch: 0.36, chimneys: 1, decorate: combine(quoins('#9a5a3e'), extStair('#1e1e1e')) },
  367671096: { h: 6.8, floors: 2, wall: '#efcf6a', plinth: '#f4f2ec', trim: '#f4f2ec', shutter: '#2f4a3d', shutterType: 'roller', longBalcony: [1], railCol: '#1e1e1e', roof: 'hip', roofCol: '#6e4a3a', eave: 1.2, pitch: 0.2, decorate: extStair('#1e1e1e') },
  367670573: { h: 7.5, floors: 2, wall: '#c8502f', trim: '#9a9c9a', shutter: '#7a4632', shutterType: 'roller', longBalcony: [1], railCol: '#9a9c9a', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 2, decorate: combine(stoneBand('#e7c64a'), pentPorch('#7a4a3a', 1.2)) },
  367673280: { h: 2.8, floors: 1, groundH: 2.8, ground: 'garage', garage: '#4a4e52', garages: 1, wall: '#c24a2e', trim: '#c24a2e', shutter: null, roof: 'flat', roofCol: '#6e6e6c' },
  367675269: { h: 9.8, floors: 2, wall: '#c24a2e', trim: '#ece6d8', shutter: '#f2f2ee', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.26, chimneys: 1, decorate: floorBands('#ece6d8') },
  367675394: { h: 9.8, floors: 2, wall: '#c24a2e', trim: '#ece6d8', shutter: '#f2f2ee', shutterType: 'roller', roof: 'hip', roofCol: '#6e4a3a', eave: 1.0, pitch: 0.26, chimneys: 1, decorate: floorBands('#ece6d8') },
  367670583: { h: 7.7, floors: 2, groundH: 3.0, wall: '#e2d3b3', trim: '#b9a98e', shutter: '#6e4a35', shutterType: 'roller', longBalcony: [1], railCol: '#e2d3b3', roof: 'hip', roofCol: '#6e4a3a', eave: 0.7, pitch: 0.26, chimneys: 2 },
};

// ---------------------------------------------------------------- arredi in comune
function hydrant(kit, col, x, y) { // idrante rosso a colonna
  kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
  const g = new THREE.CylinderGeometry(0.12, 0.14, 0.8, 10); g.translate(0, 0.4, 0); kit.add('matte', g, '#c8202a');
  const t = new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); t.translate(0, 0.8, 0); kit.add('matte', t, '#c8202a');
  for (const a of [0, Math.PI]) { const n = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8); n.rotateZ(Math.PI / 2); n.translate(Math.cos(a) * 0.17, 0.55, Math.sin(a) * 0.17); kit.add('metal', n, '#9a9c9a'); }
  kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.18, 0.18, 0), 1);
}
const pinkLine = (o, s0, s1, sd) => { // riga rosa del percorso pedonale dipinta a 0,8 m dal bordo
  const { flat } = streetHelpers(o); flat(s0, s1, sd, o.W2 - 0.95, o.W2 - 0.85, '#c08a7c', 0.085);
};
const lamps = (o, list, kind = 'curved') => { // lampioni: 'curved' pastorale, 'straight' palo con la testa piatta
  const { at } = streetHelpers(o);
  for (const [s, sd] of list) {
    const p = at(s, sd, o.W2 + 0.5); if (o.inBuilding(p.x, p.y) || o.otherDist(p.x, p.y) < 1.2 || o.world.roadDepth(p.x, p.y) > 0.1) continue;
    if (kind === 'curved') curvedLamp(o.kit, p.x, p.y, p.q.tx, p.q.ty, sd); else modernLamp(o.kit, p.x, p.y, p.q.tx, p.q.ty, sd);
    o.col.addPolygon(boxPolyRot(p.x, -p.y, 0.15, 0.15, 0), 8);
  }
};
const stopAt = (o, s, sd) => { const { facing } = streetHelpers(o); o.pole(...facing(s, sd, o.W2 + 0.6, false), ['stop']); };

// ---------------------------------------------------------------- Piazza Umberto I, lato est: piazza del mercato lastricata
function umbertoEstExtras(o) {
  const { kit, col, tryTree, W2 } = o, { at, local, flat, tree, done } = streetHelpers(o), r = mulberry(1104), I = () => { kit.base = new THREE.Matrix4(); };
  // masselli in cemento a fasce rosa, grigie e beige su tutta la piazza e sul vicolo (niente asfalto né cordoli)
  for (const [s0, s1, c] of [[4.4, 12, '#b8aca0'], [12, 24, '#a89890'], [24, 40, '#b4a89c'], [40, 60, '#a89890'], [60, 89, '#b0a498']]) { flat(s0, s1, -1, 0, W2 + (s0 < 30 ? 3 : 0.3), c, 0.08); flat(s0, s1, 1, 0, s0 < 38 ? 16 : W2 + 0.6, c, 0.08); }
  for (let s = 8; s < 38; s += 3) flat(s, s + 0.1, 1, W2 + 1, 15, '#e8e6e0', 0.085); // righe bianche degli stalli del mercato
  // paletti sul bordo della piazza, dietro il marciapiede di via Roma (s 0 è l'asse di via Roma): l'imbocco resta libero
  for (let k = -5.8; k <= 14; k += 1.4) { if (Math.abs(k) < W2 + 0.4) continue; const p = at(6.2, k < 0 ? -1 : 1, Math.abs(k)); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); kit.box('metal', '#8a8e92', -0.05, 0.05, 0, 0.9, -0.05, 0.05); I(); col.addPolygon(boxPolyRot(p.x, -p.y, 0.07, 0.07, 0), 1); }
  stopAt(o, 5, -1);
  // alberelli a spalliera e vasi davanti alle case gialle, panchina, cestino, ombrellone bianco
  for (const s of [50, 62, 76]) { const p = at(s, 1, W2 + 1.6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.2, r: 0.9, cols: ['#5f8a3a'] })); }
  for (const s of [47, 55, 68, 82]) { kit.base = local(s, 1, W2 + 1.2); const v = new THREE.CylinderGeometry(0.3, 0.22, 0.5, 10); v.translate(0, 0.25, 0); kit.add('matte', v, '#a8603e'); const b = new THREE.SphereGeometry(0.35, 8, 6); b.translate(0, 0.75, 0); kit.add('leaf', b, '#4a7a34'); I(); }
  { kit.base = local(52, 1, W2 + 2.6); kit.box('metal', '#8a8e92', -0.03, 0.03, 0, 2.3, -0.03, 0.03); const u = new THREE.ConeGeometry(1.4, 0.5, 8, 1, true); u.translate(0, 2.45, 0); kit.add('matte', u, '#f2f0e8'); I(); }
  { kit.base = local(20, 1, 12); kit.box('matte', '#4a3a2c', -0.9, 0.9, 0.42, 0.48, -0.25, 0.25); kit.box('matte', '#4a3a2c', -0.9, 0.9, 0.5, 0.9, 0.22, 0.27); for (const x of [-0.75, 0.75]) kit.box('dark', '#2a2a2a', x - 0.04, x + 0.04, 0, 0.45, -0.25, 0.25); I(); const p = at(20, 1, 12); col.addPolygon(boxPolyRot(p.x, -p.y, 0.95, 0.3, Math.atan2(p.q.ty, p.q.tx)), 0.9); }
  tree(26, -1, W2 + 6, 'broad', 12, 1.6, '#2a4a24'); // magnolia grande del giardino della villa
  lamps(o, [[30, 1], [70, 1]], 'straight');
  done();
}

// ---------------------------------------------------------------- Piazza Umberto I, lato ovest: muro della villa, carpini colonnari, cedro e stele
function umbertoOvestExtras(o) {
  const { kit, col, tryTree, W2 } = o, { at, facing, local, flat, tree, done } = streetHelpers(o), r = mulberry(1105), I = () => { kit.base = new THREE.Matrix4(); };
  // marciapiede in masselli e muro di cinta della villa (2,2 m, intonaco rigato dalla pioggia, copertina in mattoni di coltello)
  // s 0 è l'asse di via Roma: il muro comincia a s 17 col pilastro bianco, prima c'è lo slargo lastricato davanti al caffè
  flat(8, 48, 1, W2, W2 + 2.5, '#b89a8a', 0.12);
  { const P = (s, off) => { const p = at(s, 1, off); return [p.x, p.y]; };
    paveFlat(kit, [P(17, W2 + 2.4), P(9, W2 + 2.4), P(9, W2), P(7.2, W2 + 0.5), P(6.0, W2 + 1.6), P(5.2, W2 + 3.2), P(5.4, W2 + 5), P(6.2, W2 + 13), P(17, W2 + 13)], '#b89a8a', 0.115); }
  { kit.base = local(17, 1, W2 + 2.6); // pilastro con la cimasa modanata
    kit.box('matte', '#e6e2d6', -0.36, 0.36, 0, 0.3, -0.14, 0.56); kit.box('matte', '#dedacd', -0.3, 0.3, 0.3, 2.45, -0.08, 0.5);
    kit.box('matte', '#e6e2d6', -0.38, 0.38, 2.45, 2.55, -0.16, 0.58); kit.box('matte', '#dedacd', -0.33, 0.33, 2.55, 2.68, -0.11, 0.53); kit.box('matte', '#e6e2d6', -0.42, 0.42, 2.68, 2.78, -0.2, 0.62); I();
    const p = at(17, 1, W2 + 2.8); col.addPolygon(boxPolyRot(p.x, -p.y, 0.36, 0.36, Math.atan2(p.q.ty, p.q.tx)), 2.8); }
  for (const [a, b] of [[17.3, 33.2], [36.8, 48]]) {
    kit.base = local(a, 1, W2 + 2.6); const L = b - a;
    kit.box('plaster', '#b8b0a0', 0, L, 0, 2.2, 0, 0.35);
    for (let x = 0.6; x < L; x += 1.4 + r() * 1.6) kit.box('matte', '#7a7468', x, x + 0.08 + r() * 0.1, 0.3, 2.0 + r() * 0.15, -0.006, 0);
    kit.box('brick', '#b4583c', -0.03, L + 0.03, 2.2, 2.42, -0.05, 0.4);
    I(); const pa = at((a + b) / 2, 1, W2 + 2.78); col.addPolygon(boxPolyRot(pa.x, -pa.y, L / 2, 0.2, Math.atan2(pa.q.ty, pa.q.tx)), 2.4);
  }
  { kit.base = local(33.2, 1, W2 + 2.6); // cancello della villa: pilastri in pietra chiara, ante antracite a doghe e lance
    for (const x of [-0.3, 3.9]) { kit.box('matte', '#dcd8cc', x - 0.3, x + 0.3, 0, 2.6, -0.1, 0.5); kit.box('matte', '#e6e2d6', x - 0.36, x + 0.36, 2.6, 2.75, -0.16, 0.56); }
    kit.box('dark', '#3e4042', 0, 3.6, 0.05, 1.3, 0.15, 0.2);
    for (let x = 0.08; x < 3.6; x += 0.12) { const hh = 2.0 + 0.25 * Math.sin(Math.PI * x / 3.6); kit.box('dark', '#3e4042', x - 0.012, x + 0.012, 1.3, hh, 0.165, 0.185); }
    kit.box('matte', '#f2d060', -0.45, -0.3, 1.9, 2.1, -0.15, -0.1); I();
    const pg = at(35, 1, W2 + 2.8); col.addPolygon(boxPolyRot(pg.x, -pg.y, 2.1, 0.2, Math.atan2(pg.q.ty, pg.q.tx)), 2.2); }
  // strisce pedonali coi cartelli blu, lampioni a fungo
  for (const sd of [-1, 1]) o.pole(...facing(27, sd, W2 + 0.9, sd > 0), ['pedestrian']);
  { const p = at(30, 1, W2 + 0.6); discLamp(kit, p.x, p.y, 4.5); col.addPolygon(boxPolyRot(p.x, -p.y, 0.12, 0.12, 0), 4.5); }
  // pista ciclabile rossa, filare di carpini colonnari, palo di cemento, lampioni dritti
  flat(46, 61, 1, W2, W2 + 2.5, '#74443c', 0.08);
  for (let s = 48; s < 61; s += 4.4) { const p = at(s, 1, W2 + 4.2); tryTree(p.x, p.y, (px, pz) => addTree('aspen', px, pz, 8.5, { tint: leafTint('#6a9a3a', 0.7), w: 0.55 })); }
  lamps(o, [[50, 1], [85, 1]], 'straight');
  // cedri, monumento e passaggio pedonale più a nord: passaggio.js
  // fotinie rosse lungo il municipio e idrante
  for (let s = 48; s < 72; s += 3) { const p = at(s, -1, W2 + 1.2); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 0.8, r: 0.6, cols: ['#8a2a3a'] })); }
  { const p = at(50, -1, W2 + 0.6); hydrant(kit, col, p.x, p.y); }
  done();
}

// ---------------------------------------------------------------- via Benedetto Croce (da nord verso sud; sd -1 = est)
function croceExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, facing, local, tree, done } = streetHelpers(o), r = mulberry(1866), I = () => { kit.base = new THREE.Matrix4(); };
  pinkLine(o, 2, chain.len - 2, 1);
  lamps(o, [[35, -1], [75, -1], [105, -1], [150, 1]], 'straight');
  // curva a s 36: delineatore a frecce sulla ringhierina bianca e stop per il passo carraio
  { const p = at(36, -1, W2 + 0.7); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y); railing(kit, -3, 3, 0, 0, 1.0, 0.5, '#f2f2ee'); I(); }
  o.pole(...facing(37, -1, W2 + 0.9, false), ['chevron'], 0.6);
  o.pole(...facing(40, -1, W2 + 1.2, true), ['stop']);
  // incrocio con via Rossi (s 103): pannello a frecce sul recinto di fronte, rivolto verso chi arriva da via Rossi
  { const p = at(103, -1, W2 + 0.9); o.pole(p.x, p.y, -0.98, -0.18, ['chevron'], 0.6); }
  { const p = at(140, 1, W2 + 0.8); bpMirror(kit, col, p.x, p.y, p.q.tx, p.q.ty); }
  o.pole(...facing(160, -1, W2 + 1.0, true), ['giveWay']);
  // alberi: araucaria (s 46), palme cinesi (s 60-70), faggio rosso e conifere davanti alla casa nascosta, albero secco, pero in fiore
  { const p = at(46, -1, W2 + 8); tryTree(p.x, p.y, (px, pz) => addTree('fir', px, pz, 13, { tint: leafTint('#2e4a2e', 0.5), w: 0.7 })); }
  for (const [s, off] of [[61, 5], [63, 7], [66, 5.5], [68, 7.5]]) { const p = at(s, -1, W2 + off); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 6)); }
  tree(50, 1, W2 + 8, 'broad', 10, 1.4, '#5a3a3a'); tree(58, 1, W2 + 10, 'pine', 10, 0.5, '#2f4a2a'); tree(66, 1, W2 + 7, 'broad', 9, 1.2, '#2a4a24');
  for (let s = 2; s < 20; s += 2.5) tree(s, 1, W2 + 3 + r() * 4, 'broad', 4 + r() * 2, 0.8, '#5f8a3a'); // lotto incolto
  tree(118, 1, W2 + 7, 'dead', 12, 1.2, '#6a6a5a');
  { const p = at(122, 1, W2 + 4); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { const p = at(120, -1, W2 + 6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 3, r: 1.8, cols: ['#f2eee8'] })); }
  for (const s of [108, 113, 127]) { const p = at(s, -1, W2 + 3.5); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.SphereGeometry(1.2, 10, 8); g.translate(0, 1.2, 0); kit.add('leaf', g, '#3e6a2e'); I(); }
  { const p = at(88, 1, W2 + 5); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a'] })); }
  // tettoia in tela sul vialetto della bifamiliare (s 20 est), armadio dei contatori all'imbocco
  { kit.base = local(18, -1, W2 + 1.5); for (const x of [0, 5]) for (const z of [0, 3]) kit.box('metal', '#f2f2ee', x - 0.04, x + 0.04, 0, 2.2, z - 0.04, z + 0.04); kit.box('matte', '#efe6d0', -0.1, 5.1, 2.2, 2.3, -0.1, 3.1); I(); }
  { kit.base = local(2, -1, W2 + 0.4); kit.box('matte', '#d8d8d4', 0, 1.0, 0, 1.2, 0, 0.5); I(); }
  void tryTree;
  done();
}

// ---------------------------------------------------------------- via Don Ottaviano Rossi (da via Croce verso ovest; sd -1 = sud)
function rossiExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, local, tree, done } = streetHelpers(o), r = mulberry(1867), I = () => { kit.base = new THREE.Matrix4(); };
  pinkLine(o, 2, chain.len - 2, -1);
  lamps(o, [[40, -1], [80, -1], [120, -1]], 'curved');
  stopAt(o, chain.len - 4, 1);
  { const p = at(20, 1, W2 + 5); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.4, r: 1.6, cols: ['#7d8f6a'] })); }
  for (const s of [36, 39]) { const p = at(s, 1, W2 + 9); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 7)); }
  for (const s of [30, 34, 96, 102, 108]) tree(s, -1, W2 + 4, 'dead', 5, 0.8, '#6a6a5a'); // platani capitozzati
  for (const s of [49, 53, 57]) { const p = at(s, 1, W2 + 6); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.1, cols: ['#7d8f6a'] })); }
  for (const s of [74, 77]) { const p = at(s, 1, W2 + 3); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 3)); } // cordyline e yucca nel giardino roccioso
  { kit.base = local(104, -1, W2 + 1); for (let k = 0; k < 3; k++) { const b = new THREE.CylinderGeometry(0.07, 0.07, 1.0, 8); b.translate(k * 3, 0.5, 2); kit.add('metal', b, '#8a8e92'); } I(); } // lampioncini a paletto
  void col;
  done();
}

// ---------------------------------------------------------------- via Quattro Novembre (da via Piave verso nord; sd -1 = ovest)
function quattroExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, local, tree, car, done } = streetHelpers(o), r = mulberry(1104 + 11), I = () => { kit.base = new THREE.Matrix4(); };
  lamps(o, [[3, 1], [55, 1], [100, -1]], 'straight');
  stopAt(o, chain.len - 4, -1);
  tree(3, -1, W2 + 5, 'broad', 7, 1.5, '#2a4a24'); // magnolia d'angolo
  for (const [s, sd] of [[5, 1], [103, -1]]) { const p = at(s, sd, W2 + 4); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.2, cols: ['#8a2333'] })); }
  for (let s = 31; s < 48; s += 3.5) tree(s, -1, W2 + 4 + r() * 6, r() < 0.5 ? 'aspen' : 'broad', 6 + r() * 3, 0.7, '#5f8a3a'); // giardino alberato senza casa
  { kit.base = local(36, 1, W2 + 1.0); kit.box('plaster', '#f2f2ee', 0, 1.4, 0, 1.2, 0, 0.8); I(); }
  { const p = at(38, 1, W2 + 3); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a'] })); }
  { kit.base = local(48, 1, W2 + 7); for (const x of [0, 3]) for (const z of [0, 3]) kit.box('plaster', '#f0c48c', x - 0.15, x + 0.15, 0, 2.3, z - 0.15, z + 0.15); // gazebo col barbecue
    const g = new THREE.ConeGeometry(2.6, 0.9, 4, 1); g.rotateY(Math.PI / 4); g.translate(1.5, 2.75, 1.5); kit.add('roof', g, '#a75a3e'); kit.box('plaster', '#f0c48c', 3.3, 4.0, 0, 3.4, 1, 2); I(); }
  { const p = at(60, 1, W2 + 1); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.q.ty, p.q.tx)).setPosition(p.x, 0, -p.y); for (let x = -4; x < 4; x += 0.4) kit.box('matte', '#b4b0a8', x, x + 0.3, 0.07, 0.085, 0, 6); I(); } // rampa in cemento stampato
  { kit.base = local(115, 1, W2 + 6); kit.box('matte', '#5e4632', 0, 2, 0, 2, 0, 2); kit.prism('matte', '#4a3a2a', [[-0.15, 2], [2.15, 2], [1, 2.6]], -0.1, 2.1); I(); const p = at(116, 1, W2 + 7); col.addPolygon(boxPolyRot(p.x, -p.y, 1, 1, 0), 2); }
  { kit.base = local(78, 1, W2 + 0.6); kit.box('dark', '#3a3c3f', 0, 1.2, 1.0, 1.8, 0, 0.04); I(); } // cartello di cantiere
  car(20, -1, W2 + 1.0, false);
  done();
}

// ---------------------------------------------------------------- via Trieste (da via Piave verso nord, poi curva in via dei Fanti; sd -1 = ovest)
function triesteExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, facing, local, flat, tree, done } = streetHelpers(o), r = mulberry(1918), I = () => { kit.base = new THREE.Matrix4(); };
  lamps(o, [[25, 1], [75, -1], [110, -1]], 'straight');
  // piazzale dell'officina con il pannello a strisce bianche e rosse sull'angolo del muro
  flat(26, 40, 1, W2, W2 + 8, '#b4b0a8', 0.075);
  { kit.base = local(40, 1, W2 + 0.3); for (let k = 0; k < 5; k++) kit.box('matte', k % 2 ? '#f2f2f2' : '#c8202a', 0, 0.25, 0.3 + k * 0.2, 0.5 + k * 0.2, 0, 0.03); I(); }
  // cortile in ghiaia coi fichi d'India e i vasi (s 85-100 ovest)
  flat(85, 100, -1, W2 + 0.6, W2 + 9, '#c8bfa8', 0.075);
  for (let k = 0; k < 6; k++) { const p = at(87 + k * 2.2, -1, W2 + 2 + r() * 5); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); for (let j = 0; j < 4; j++) { const g = new THREE.SphereGeometry(0.25, 8, 6); g.scale(1, 1.3, 0.35); g.rotateY(r() * 3); g.translate((r() - 0.5) * 0.5, 0.3 + j * 0.3, (r() - 0.5) * 0.3); kit.add('leaf', g, '#5a7a3a'); } I(); }
  // pergola col glicine sul cancelletto della villa a fasce (s 100 est)
  { kit.base = local(99, 1, W2 + 0.4); for (const x of [0, 2]) for (const z of [0, 1.6]) kit.box('dark', '#2a2a2a', x - 0.05, x + 0.05, 0, 2.5, z - 0.05, z + 0.05); kit.box('leaf', '#9a8eb4', -0.3, 2.3, 2.4, 2.8, -0.3, 1.9); I(); }
  // curva verso via dei Fanti: pannello nero a frecce bianche davanti al capannone, targa della via
  o.pole(...facing(chain.len - 3, -1, W2 + 0.9, false), ['chevron'], 0.6);
  o.pole(...facing(chain.len - 6, -1, W2 + 1.6, false), ['street:Via dei Fanti']);
  for (const s of [55, 74]) { const p = at(s, -1, W2 + 4); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a'] })); }
  tree(92, -1, W2 + 6, 'broad', 3, 0.8, '#8a2333');
  tree(118, -1, W2 + 10, 'dead', 8, 0.6, '#6a6a5a');
  void col;
  done();
}

// ---------------------------------------------------------------- via Trento (da via Piave verso nord fino ai campi; sd -1 = ovest)
function trentoExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, local, flat, tree, done } = streetHelpers(o), r = mulberry(1915), I = () => { kit.base = new THREE.Matrix4(); };
  lamps(o, [[20, 1], [40, -1], [105, -1], [140, -1], [165, 1]], 'curved');
  tree(3, 1, W2 + 6, 'broad', 10, 1.4, '#6b3a2a'); // faggio rosso all'angolo con via Piave
  flat(2, 35, -1, W2 + 0.4, W2 + 18, '#7a9a4a', 0.07); // prato con gli alberelli
  for (const s of [10, 22, 32]) tree(s, -1, W2 + 9, 'broad', 3.5, 0.6, '#6a9a44');
  { kit.base = local(44, 1, W2 + 2); for (const x of [0, 5.5]) for (const z of [0, 5]) kit.box('dark', '#2a2c2e', x - 0.06, x + 0.06, 0, 2.5, z - 0.06, z + 0.06); kit.box('dark', '#2a2c2e', -0.15, 5.65, 2.5, 2.65, -0.15, 5.15); I(); } // carport in acciaio scuro
  { const p = at(46, 1, W2 + 1.5); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { const p = at(67, 1, W2 + 0.6); hydrant(kit, col, p.x, p.y); }
  tree(74, 1, W2 + 6, 'broad', 12, 1.4, '#4f7a34'); tree(66, -1, W2 + 5, 'broad', 7, 1.5, '#2a4a24');
  { const p = at(75, -1, W2 + 4); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.4, cols: ['#8a2333'] })); }
  for (const s of [96, 102, 108]) tree(s, 1, W2 + 3, 'dead', 6, 0.8, '#6a6a5a'); // capitozzati
  flat(95, 125, -1, W2 + 0.4, W2 + 25, '#7f9a52', 0.07); // prato incolto
  { kit.base = local(82, -1, W2 + 9); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-3, 3, -2, 3, 2.8, 0, 0, 2.6, 4, 3, 2.8, 0, -3, 3, -2, 0, 2.6, 4], 3)); g.computeVertexNormals(); kit.add('matte', g, '#4a8a3a'); I(); } // vela ombreggiante verde
  flat(125, 160, -1, W2, W2 + 2.6, '#bdb39d', 0.074); // striscia in ghiaia per la sosta
  for (const [s, sd] of [[130, -1], [150, 1], [156, 1]]) { const p = at(s, sd, W2 + 4); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.1, cols: ['#8a2333'] })); }
  { const p = at(135, -1, W2 + 4); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { kit.base = local(158, -1, W2 + 1); for (const x of [0, 5]) for (const z of [0, 3]) kit.box('metal', '#f2f2ee', x - 0.04, x + 0.04, 0, 2.2, z - 0.04, z + 0.04); kit.box('matte', '#efe6d0', -0.1, 5.1, 2.2, 2.3, -0.1, 3.1); I(); }
  // in fondo i campi arati coi filari di pioppi
  { const q = chain.at(chain.len - 1), x = q.x + q.tx * 4, y = q.y + q.ty * 4; void x; void y;
    for (let k = -3; k <= 3; k++) { const px = q.x + q.tx * 40 + q.rx * k * 9, py = q.y + q.ty * 40 + q.ry * k * 9; tryTree(px, py, (a, b) => addTree('aspen', a, b, 18, { tint: leafTint('#4f7a34', 0.66), w: 0.45 })); } }
  done();
}

// ---------------------------------------------------------------- via dei Fanti (da est verso ovest; sd -1 = sud)
function fantiExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, local, flat, tree, done } = streetHelpers(o), r = mulberry(1915 + 2), I = () => { kit.base = new THREE.Matrix4(); };
  lamps(o, [[5, 1], [85, 1], [140, -1]], 'straight');
  // angolo est: aiuola tonda col muretto curvo e la ringhiera, specchio
  { const p = at(6, -1, W2 + 8); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y);
    for (let a = 0; a < Math.PI * 1.2; a += 0.12) { const g = new THREE.BoxGeometry(0.25, 0.6, 0.95); g.rotateY(-a); g.translate(Math.cos(a) * 7.5, 0.3, Math.sin(a) * 7.5); kit.add('plaster', g, '#c9c5bb'); }
    I(); }
  { const p = at(2, -1, W2 + 0.8); bpMirror(kit, col, p.x, p.y, p.q.tx, p.q.ty); }
  // giardini: palme, magnolia rosa, conifera conica, magnolia grande all'angolo con via Quattro Novembre, frutteto
  for (const s of [14, 20]) { const p = at(s, 1, W2 + 6); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { const p = at(27, -1, W2 + 5); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.6, r: 1.8, cols: ['#e8b8d0'] })); }
  tree(58, 1, W2 + 6, 'pine', 12, 0.6, '#4a6a6a');
  tree(88, -1, W2 + 5, 'broad', 7, 1.5, '#2a4a24');
  flat(60, 68, 1, W2, W2 + 30, '#c8bfa8', 0.075); // vialetto in ghiaia verso il fondo
  flat(100, 148, 1, W2 + 0.4, W2 + 30, '#7f9a52', 0.07);
  for (let s = 103; s < 148; s += 7) tree(s, 1, W2 + 6 + r() * 15, 'broad', 4 + r() * 2, 0.8, '#6a9a44');
  // pergola in legno sul prato delle case col tetto a salto
  { kit.base = local(48, -1, W2 + 9); for (const x of [0, 3, 6]) for (const z of [0, 3]) kit.box('matte', '#7a5a3a', x - 0.07, x + 0.07, 0, 2.4, z - 0.07, z + 0.07); for (let x = -0.3; x < 6.4; x += 0.5) kit.box('matte', '#8a6a48', x, x + 0.08, 2.4, 2.5, -0.3, 3.3); I(); }
  void flat;
  done();
}

// ---------------------------------------------------------------- via Pasubio (da via Trento verso est, poi a nord fino al fondo cieco; sd -1 = sinistra)
function pasubioExtras(o) {
  const { kit, col, tryTree, W2, chain } = o, { at, facing, local, flat, tree, car, done } = streetHelpers(o), r = mulberry(1916), I = () => { kit.base = new THREE.Matrix4(); };
  lamps(o, [[10, -1], [50, 1], [70, -1], [110, 1], [chain.len - 3, -1]], 'curved');
  o.pole(...facing(3, 1, W2 + 0.8, false), ['keepRight']);
  o.pole(...facing(2, -1, W2 + 1.2, false), ['street:Via Pasubio']);
  tree(4, 1, W2 + 5, 'broad', 12, 1.4, '#4f7a34'); tree(15, -1, W2 + 6, 'broad', 6, 1.4, '#2a4a24');
  { const p = at(30, 1, W2 + 4); tryTree(p.x, p.y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.4, cols: ['#8a2333'] })); }
  tree(36, 1, W2 + 7, 'broad', 7, 1.4, '#2a4a24');
  for (const s of [58, 66]) { const p = at(s, 1, W2 + 4); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 4)); }
  // rampa in discesa verso la corte dei garage interrati, divieto
  flat(96, 101, -1, W2, W2 + 10, '#7a7670', 0.078);
  { kit.base = local(96, -1, W2 + 1); kit.box('plaster', '#f0efea', -0.25, 0, 0, 1.0, 0, 10); kit.box('plaster', '#f0efea', 5, 5.25, 0, 1.0, 0, 10); I(); }
  o.pole(...facing(95, -1, W2 + 0.8, true), ['noTrucks']);
  // magnolia potata a cupola davanti alle ville rosse, fondo cieco col muro bianco e il prato con le palme
  { const p = at(112, 1, W2 + 4); kit.base = new THREE.Matrix4().makeTranslation(p.x, 0, -p.y); const g = new THREE.SphereGeometry(2.2, 12, 10); g.translate(0, 3, 0); kit.add('leaf', g, '#2a4a24'); kit.box('matte', '#5a4a3a', -0.15, 0.15, 0, 1.2, -0.15, 0.15); I(); col.addPolygon(boxPolyRot(p.x, -p.y, 0.3, 0.3, 0), 2); }
  flat(127, 140, -1, W2, W2 + 5.5, '#5c5c5e', 0.075);
  for (const s of [128, 133.5]) car(s, -1, W2 + 2.6, true);
  for (const [s, off] of [[136, 9], [140, 12], [144, 8], [130, 4]]) { const p = at(s, s === 130 ? 1 : -1, W2 + off); tryTree(p.x, p.y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { const q = chain.at(chain.len - 0.5); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x, 0, -q.y); // fondo: rete col telo verde, varco pedonale sul prato
    kit.box('dark', '#2f4a3e', 0.6, 0.65, 0, 1.8, -W2 - 1, W2 - 2.0); kit.box('matte', '#4a6a3a', 0.6, 0.66, 0, 0.1, W2 - 0.5, W2 + 1.5); I();
    col.addPolygon(boxPolyRot(q.x + q.tx * 0.6 - q.rx * 1.5, -(q.y + q.ty * 0.6 - q.ry * 1.5), 0.1, W2 - 0.5, Math.atan2(q.ty, q.tx)), 1.8); }
  done();
}

// ---------------------------------------------------------------- case attorno alla posta e a piazzetta Arma di Cavalleria
function lamieraHouse(kit, bd, ctx) { // casa ocra scrostata col sopralzo in lamiera bruna (foto dell'utente)
  palazzo(kit, ctx, bd, { h: 6.4, floors: 2, groundH: 3.3, wall: '#dfb386', trim: '#cfa47a', shutter: '#d8d0c2', shutterType: 'wood', closed: 1, grates: true, roof: 'flat' });
  const r = mulberry(17);
  for (const e of edgesOf(bd.poly.map(W))) {
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    kit.box('dark', '#5a3430', -0.25, L + 0.25, 6.45, 7.9, -0.2, 0.25);
    for (let x = -0.2; x < L + 0.2; x += 0.22) kit.box('dark', '#4a2a28', x, x + 0.05, 6.5, 7.85, 0.25, 0.28);
    kit.box('matte', '#cfa47a', -0.3, L + 0.3, 6.2, 6.45, 0, 0.35);
    if (L > 3) for (let i = 0; i < L * 1.6; i++) { const x = r() * (L - 1), y = r() * 5, w = 0.2 + r() * 0.7, h = 0.2 + r() * 0.8; kit.box('matte', ['#c98a62', '#b98a64', '#cfae88'][i % 3], x, x + w, y, y + h, 0, 0.008); }
  }
  kit.base = new THREE.Matrix4(); bd.h = 7.9; if (bd.collider) bd.collider.height = bd.h;
}
function redVeranda(kit, bd, ctx) { // corpo basso a vetrate coi telai rossi e la terrazza sopra, accanto al cancello della posta
  const H = 3.3, poly = bd.poly.map(W), RED = '#8a3a3a';
  extrudePoly(kit, poly, H, 'matte', '#cfc3b4');
  for (const e of edgesOf(poly)) {
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    kit.box('dark', RED, -0.2, L + 0.2, H - 0.35, H, 0, 0.7);
    for (let x = 0; x <= L; x += 0.14) kit.box('dark', '#4a4a48', x - 0.01, x + 0.01, H, H + 0.95, 0.02, 0.04);
    kit.box('dark', '#4a4a48', 0, L, H + 0.93, H + 0.98, 0, 0.06);
    if (ctx.roadDist(e.mid[0] + e.N[0] * 3, e.mid[1] + e.N[1] * 3) > 12) continue;
    const n = Math.max(1, Math.round(L / 2));
    for (let i = 0; i < n; i++) {
      const a = 0.3 + i * (L - 0.6) / n, b = 0.3 + (i + 1) * (L - 0.6) / n;
      kit.box('dark', RED, a, b, 0.1, H - 0.35, 0.01, 0.05); kit.box('glass', '#93a59c', a + 0.12, b - 0.12, 0.25, H - 0.55, 0.05, 0.06);
      kit.box('metal', '#b9a99c', (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 0.25, H - 0.55, 0.06, 0.08);
    }
  }
  kit.base = new THREE.Matrix4(); bd.h = H; if (bd.collider) bd.collider.height = H + 1;
}
function salmonPalace(kit, bd, ctx) { // palazzo color salmone all'angolo: fasce bianche, scuri blu notte, aperture profonde al piano terra
  const WALL = '#f0c6a0', WH = '#f4f1ec', BLU = '#2c3340', H = 10.2;
  palazzo(kit, ctx, bd, { h: H, floors: 3, groundH: 3.9, blank: true, noBand: true, wall: WALL, trim: WH, roof: 'hip', roofCol: '#7a5a4c', eave: 0.8, pitch: 0.28, chimneys: 1 });
  for (const e of edgesOf(bd.poly.map(W))) {
    if (e.len < 4 || ctx.isBlind(e, bd)) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len, B = (...a) => kit.box(...a); kit.base = F.M;
    B('matte', WH, -0.06, L + 0.06, 0, 0.45, 0, 0.06);
    B('matte', WH, -0.1, L + 0.1, 3.9, 4.05, 0, 0.12); B('matte', WH, -0.06, L + 0.06, 7.35, 7.55, 0, 0.06);
    const n = Math.max(1, Math.floor((L - 0.8) / 3.1)), m0 = (L - (n - 1) * 3.1) / 2;
    for (let i = 0; i < n; i++) {
      const x = m0 + i * 3.1, tall = i === 1 && L > 15; // portafinestra
      B('matte', WH, x - 0.72, x + 0.72, 0, 3.3, 0.0, 0.09); B('dark', '#2a2e30', x - 0.52, x + 0.52, 0.1, 3.1, 0.09, 0.1);
      B('glass', '#8fa39c', x - 0.44, x + 0.44, 0.18, 2.5, 0.1, 0.11); B('glass', '#8fa39c', x - 0.44, x + 0.44, 2.6, 3.02, 0.1, 0.11);
      const y0 = tall ? 4.1 : 4.95;
      B('matte', WH, x - 0.62, x + 0.62, y0 - 0.1, 6.65, 0, 0.06); B('dark', BLU, x - 0.5, x + 0.5, y0, 6.53, 0.06, 0.09);
      B('matte', WH, x - 0.8, x + 0.8, 6.85, 7.0, 0, 0.22); if (!tall) B('matte', WH, x - 0.5, x + 0.5, 4.3, 4.62, 0, 0.04);
      B('matte', WH, x - 0.62, x + 0.62, 8.15, 9.4, 0, 0.06); B('dark', BLU, x - 0.5, x + 0.5, 8.25, 9.3, 0.06, 0.09); B('matte', WH, x - 0.5, x + 0.5, 7.72, 7.98, 0, 0.04);
      for (const [a, b] of [[y0, 6.53], [8.25, 9.3]]) B('dark', '#1c222c', x - 0.012, x + 0.012, a, b, 0.09, 0.1);
    }
    if (L > 8) { const x = m0 + 1.55; B('dark', '#4a3a32', x - 0.05, x + 0.05, 0.2, H - 0.3, 0.06, 0.16); }
  }
  kit.base = new THREE.Matrix4(); bd.h = H + 1.6; if (bd.collider) bd.collider.height = bd.h;
}
function stonePier(kit, d) { // casa a est della posta: pilastro in pietra a vista
  const { L } = d, r = mulberry(5);
  kit.box('matte', '#b9a79a', L - 1.7, L - 0.1, 0, 6.0, 0, 0.14);
  for (let y = 0.05; y < 5.8; y += 0.28) for (let x = L - 1.68; x < L - 0.2;) { const w = Math.min(0.2 + r() * 0.35, L - 0.12 - x); kit.box('matte', ['#cbb8aa', '#a89488', '#d6c6ba', '#b59f92'][Math.floor(r() * 4)], x, x + w - 0.03, y, y + 0.25, 0.14, 0.17 + r() * 0.03); x += w; }
}
function bayBalconies(kit, d) { // balconi poligonali in cemento, uno sopra l'altro, sullo spigolo del residence
  const { L, groundH, floorH } = d, x = Math.min(L - 1.5, 1.7);
  for (let f = 0; f < 3; f++) {
    const y = groundH + f * floorH + 0.05;
    const g = new THREE.CylinderGeometry(1.25, 1.25, 1.1, 6, 1, false, -Math.PI / 2, Math.PI); g.translate(x, y + 0.6, 0); kit.add('matte', g, '#d3cac6');
    const t = new THREE.CylinderGeometry(1.31, 1.31, 0.07, 6, 1, false, -Math.PI / 2, Math.PI); t.translate(x, y + 1.18, 0); kit.add('matte', t, '#bdb4b0');
  }
}
const PZ_RES = { h: 11.8, floors: 4, groundH: 3.5, ground: 'portico', noShopSigns: true, wall: '#d6cac2', top: '#bcb2ae', trim: '#e6dfd6', shutter: '#7c1f2e', shutterType: 'wood', noBand: true, roof: 'flat', mainDir: [0.23, -0.97] };
const PZ_INN = { h: 9.4, floors: 3, groundH: 3.5, ground: 'shops', noShopSigns: true, wall: '#e0d4d2', trim: '#f0ebe8', shutter: '#a3202e', shutterType: 'wood', closed: 0.6, roof: 'flat' };
const PZ_LOW = { h: 2.7, floors: 1, groundH: 2.7, grates: true, wall: '#dcb487', trim: '#c9a274', shutter: '#6a4a30', spacing: 4.5, roof: 'hip', roofCol: '#8a7064', eave: 0.5, pitch: 0.24 };
const PZ_SPECS = {
  // residence chiaro dagli scuri rossi attorno alla piazzetta
  367670546: { ...PZ_RES, skipEdge: condoSkip }, 367671383: { ...PZ_RES, decorate: bayBalconies },
  367675028: PZ_INN, 367670843: PZ_INN, 367673044: { ...PZ_INN, ground: undefined, wall: '#cfcacb', closed: 1 },
  // vecchia casa dall'intonaco annerito all'imbocco di via Maglio
  367674422: { h: 8.8, floors: 3, groundH: 3.1, wall: '#b9b2a2', trim: '#a39c8c', shutter: '#6a4038', shutterType: 'wood', closed: 0.5, noBand: true, roof: 'hip', roofCol: '#7e6a58', eave: 0.4, pitch: 0.34, decorate: peeling },
  // lato sud di via Roma
  367675672: { h: 6.3, floors: 2, groundH: 3.2, ground: 'garage', garage: '#e4ddd0', garages: 2, wall: '#e3d2b8', trim: '#d6c4a8', shutter: '#eae2d4', shutterType: 'wood', closed: 1, roof: 'hip', roofCol: '#7a5a4a', eave: 0.7, pitch: 0.25, decorate: stonePier },
  367671933: { h: 2.9, floors: 1, groundH: 2.9, ground: 'shops', noShopSigns: true, wall: '#e3d2b8', trim: '#d6c4a8', roof: 'flat' },
  367675693: { h: 9.0, floors: 3, groundH: 3.2, wall: '#d5d0b6', trim: '#c6c0a6', shutter: '#3a4640', shutterType: 'wood', closed: 0.8, archDoor: true, balcony: true, railCol: '#5a6a5a', roof: 'hip', roofCol: '#8a6650', eave: 0.6, pitch: 0.28 },
  367675317: { h: 12.6, floors: 4, groundH: 3.2, wall: '#c8623c', trim: '#8a4a3a', shutter: '#8a8680', shutterType: 'roller', balconies: true, railCol: '#4a3a38', roof: 'hip', roofCol: '#8a5a48', eave: 0.9, pitch: 0.25 },
  // corpi bassi fra la posta e la ferrovia: nella foto si vede solo un tetto di coppi, e dietro le fornaci
  367674455: PZ_LOW, 367675939: PZ_LOW, 367673714: PZ_LOW,
};
const PZ_CUSTOM = { 367676180: lamieraHouse, 367670593: redVeranda, 367670042: salmonPalace };
// ringhiera grigia a croce su cordolo lungo il bordo della piazzetta: da via Roma gira verso via Maglio
const PZ_EDGE = [[-302.6, -88.5], [-305.4, -89.2], [-307.6, -88.7], [-309.7, -86.5], [-324.0, -66.4], [-333.6, -50.8]];
function piazzettaCavalleria({ kit, col, scene, pole, planeMesh, tryTree }) { // Street View 2025, da via Maglio e da via Roma
  const I = () => { kit.base = new THREE.Matrix4(); };
  const put = (x, y, r) => { kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, -y); };
  const block = (x, y, hx, hz, r, h) => col.addPolygon(boxPolyRot(x, -y, hx, hz, r), h);
  paveFlat(kit, [...PZ_EDGE, [-327.5, -56], [-318, -58], [-301.5, -60], [-297.5, -70], [-303.5, -74], [-301.5, -84]], '#b59c92', 0.13);
  // cordolo in cemento con le erbacce verso la strada, pannelli di ringhiera con la croce e il tondo in mezzo
  const r = mulberry(1918), G = '#a4aab0';
  paveFlat(kit, [[-309.7, -86.5], [-324.0, -66.4], [-333.6, -50.8], [-334.7, -51.4], [-325.0, -67.1], [-310.7, -87.2]], '#77804e', 0.09, 'matte'); // ciglio erboso fuori dal cordolo
  alongPath(kit, PZ_EDGE, 2.05, (l, x, y, rot) => {
    const h = l / 2;
    kit.box('matte', '#a9a497', -h, h, 0, 0.32, -0.14, 0.14); kit.box('dark', '#7d786d', h - 0.015, h + 0.015, 0, 0.32, -0.15, 0.15);
    for (const k of [-h + 0.07, h - 0.07]) kit.box('metal', G, k - 0.03, k + 0.03, 0.3, 1.3, -0.03, 0.03);
    for (const yy of [0.45, 1.25]) kit.box('metal', G, -h + 0.07, h - 0.07, yy, yy + 0.05, -0.025, 0.025);
    const w = l - 0.14, a = Math.atan2(0.78, w), d = Math.hypot(0.78, w);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(d, 0.035, 0.03); g.rotateZ(a * s); g.translate(0, 0.87, 0); kit.add('metal', g, G); }
    kit.disk('metal', G, 0, 0.87, 0.07, -0.03, 0.03, 12);
    for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.05 + r() * 0.05, 0.2 + r() * 0.3, 4); g.translate(-h + r() * l, 0.12, -0.25 - r() * 0.25); kit.add('leaf', g, ['#7d8f3e', '#93a04a', '#6a8038'][i % 3]); }
    block(x, y, h, 0.16, rot, 1.3);
  });
  // griglia di aerazione dell'interrato lungo la ringhiera
  alongPath(kit, [[-314.2, -80.2], [-324.0, -66.4], [-331.5, -54.2]], 1.0, (l) => {
    kit.box('metal', '#7f8c98', -l / 2 + 0.01, l / 2 - 0.01, 0.08, 0.115, 0.35, 1.45);
    for (let z = 0.4; z < 1.45; z += 0.1) kit.box('dark', '#4c565f', -l / 2, l / 2, 0.115, 0.12, z, z + 0.03);
  });
  // aiuola a prato col cordolo e il grande albero
  const AX = [0.58, -0.815], C = [-309.6, -79.6];
  const ell = (a, b, n = 40) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; return [C[0] + AX[0] * u - AX[1] * v, C[1] + AX[1] * u + AX[0] * v]; });
  paveFlat(kit, ell(5.2, 2.75), '#a9a59a', 0.2, 'matte'); paveFlat(kit, ell(5.0, 2.55), '#5f8a34', 0.215, 'matte');
  { const p = ell(5.2, 2.75); alongPath(kit, [...p, p[0]], 2, (l) => kit.box('matte', '#b3aea2', -l / 2 - 0.02, l / 2 + 0.02, 0, 0.2, -0.04, 0.04)); }
  for (let i = 0; i < 260; i++) { const t = r() * Math.PI * 2, q = Math.sqrt(r()), u = Math.cos(t) * 4.8 * q, v = Math.sin(t) * 2.4 * q, h = 0.1 + r() * 0.12; const g = new THREE.ConeGeometry(0.05, h, 3); g.translate(C[0] + AX[0] * u - AX[1] * v, 0.21 + h / 2, -(C[1] + AX[1] * u + AX[0] * v)); kit.add('leaf', g, ['#6b9a3a', '#5a8a30', '#7aa544'][i % 3]); }
  tryTree(-311.3, -79.0, (x, z) => addTree('broad', x, z, 9.5, { w: 1.25, tint: leafTint('#6f9a3a', 0.72) }));
  // monumento all'Arma di Cavalleria: cippo di pietra scura con la targa e la sagoma del cavallo rampante
  {
    const x = -308.1, y = -77.9, rot = Math.atan2(0.815, -0.58); // x lungo l'aiuola (da sud a nord), +z verso il palazzo
    put(x, y, rot); const D = '#4a4f4e';
    kit.prism('matte', D, [[-1.1, 0.2], [1.1, 0.2], [1.1, 1.75], [0.85, 1.75], [0.45, 1.15], [-1.1, 1.0]], -0.22, 0.22);
    kit.prism('matte', '#5d6361', [[-1.15, 0.95], [0.45, 1.1], [0.87, 1.72], [1.12, 1.72], [1.12, 1.8], [0.82, 1.8], [0.4, 1.19], [-1.15, 1.03]], -0.25, 0.25);
    const HORSE = [[-0.35, 1.1], [-0.28, 1.4], [-0.42, 1.52], [-0.66, 1.42], [-0.72, 1.28], [-0.8, 1.32], [-0.74, 1.52], [-0.44, 1.68], [-0.62, 1.78], [-0.84, 1.72], [-0.88, 1.8], [-0.62, 1.92], [-0.34, 1.82],
      [-0.24, 2.0], [-0.34, 2.14], [-0.56, 2.08], [-0.64, 2.16], [-0.5, 2.3], [-0.3, 2.42], [-0.24, 2.54], [-0.16, 2.43], [0.02, 2.34], [0.0, 2.24], [0.16, 2.18], [0.1, 2.06], [0.26, 1.96], [0.18, 1.84], [0.34, 1.66], [0.3, 1.1]];
    kit.prism('metal', '#4e3b2c', HORSE, -0.025, 0.025);
    const m = planeMesh(1.25, 0.5, textTex("ALL'ARMA DI CAVALLERIA", { bg: '#5c6240', fg: '#d6cf9a', font: 'bold 34px Georgia', w: 512, h: 205, border: '#8a8452' }));
    m.matrix.copy(kit.base).multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(-0.2, 0.68, -0.235)); scene.add(m);
    I(); block(x, y, 1.15, 0.28, rot, 1.8);
    // asta portabandiera bianca
    const ax = -308.9, ay = -76.2; put(ax, ay, 0);
    const g = new THREE.CylinderGeometry(0.035, 0.05, 6.2, 8); g.translate(0, 3.3, 0); kit.add('metal', g, '#e2e4e4'); block(ax, ay, 0.08, 0.08, 0, 6);
    // leggio con la targhetta
    put(-307.4, -81.4, rot); kit.box('dark', '#4a4a48', -0.03, 0.03, 0.2, 0.85, -0.03, 0.03); kit.box('matte', '#e6e6de', -0.22, 0.22, 0.75, 1.05, -0.05, -0.02);
    // scala dell'interrato: parapetto nero ad archetti e spalletta bianca
    const sx = -306.1, sy = -78.9; put(sx, sy, rot);
    kit.box('dark', '#23282a', -1.7, 1.1, 0.11, 0.13, -0.5, 0.5);
    kit.box('matte', '#e4e0d8', 1.1, 1.35, 0, 1.0, -0.6, 0.6); kit.box('matte', '#d2cdc4', -1.7, 1.4, 0.98, 1.06, 0.42, 0.66); kit.box('matte', '#8a8c8c', -1.7, 1.1, 0, 0.98, 0.5, 0.6);
    for (let k = -1.65; k < 1.1; k += 0.2) { kit.box('dark', '#23282a', k - 0.012, k + 0.012, 0.1, 0.95, -0.56, -0.54); const t = new THREE.TorusGeometry(0.1, 0.012, 4, 8, Math.PI); t.translate(k + 0.1, 0.95, -0.55); kit.add('dark', t, '#23282a'); }
    I(); block(sx, sy, 1.75, 0.65, rot, 1);
    // rastrelliera nera a spirale in testa all'aiuola
    const rx = C[0] - AX[0] * 6.0, ry = C[1] - AX[1] * 6.0; put(rx, ry, rot - Math.PI / 2);
    for (let k = 0; k < 22; k++) { const t = new THREE.TorusGeometry(0.24, 0.014, 4, 12); t.rotateY(Math.PI / 2 - 0.3); t.translate(-1.2 + k * 0.115, 0.4, 0); kit.add('dark', t, '#1e2022'); }
    for (const z of [-0.2, 0.2]) kit.box('dark', '#1e2022', -1.3, 1.3, 0.18, 0.22, z - 0.02, z + 0.02);
    I(); block(rx, ry, 1.3, 0.28, rot - Math.PI / 2, 0.8);
  }
  // lampioni grigi con la calotta
  for (const [x, y] of [[-305.6, -87.6], [-315.6, -77.0], [-323.2, -65.9]]) {
    put(x, y, 0);
    const p = new THREE.CylinderGeometry(0.05, 0.07, 4.3, 10); p.translate(0, 2.15, 0); kit.add('metal', p, '#7f868c');
    const b = new THREE.CylinderGeometry(0.2, 0.12, 0.22, 14); b.translate(0, 4.35, 0); kit.add('glass', b, '#f2efe2');
    const c = new THREE.SphereGeometry(0.28, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1, 0.7, 1); c.translate(0, 4.45, 0); kit.add('metal', c, '#8d9298');
    I(); block(x, y, 0.1, 0.1, 0, 4.5);
  }
  pole(-312.6, -81.4, -0.815, -0.58, ['street:Piazzetta Arma di Cavalleria']);
  // archetti bianchi e rossi lungo via Roma davanti al palazzo salmone
  for (let k = 0; k < 5; k++) {
    const x = -300.2 + 2.2 * k, y = -87.95 + 0.667 * k, a = 0.294; put(x, y, a);
    for (const s of [-0.5, 0.5]) { kit.box('metal', '#f0efea', s - 0.03, s + 0.03, 0.1, 1.0, -0.03, 0.03); kit.box('matte', '#c8322e', s - 0.034, s + 0.034, 0.62, 0.78, -0.034, 0.034); }
    for (const yy of [0.5, 0.95]) { kit.box('metal', '#f0efea', -0.5, 0.5, yy, yy + 0.06, -0.03, 0.03); kit.box('matte', '#c8322e', -0.14, 0.14, yy - 0.004, yy + 0.064, -0.034, 0.034); }
    I(); block(x, y, 0.52, 0.06, a, 1);
  }
}

const SPECS = { ...VC_SPECS, ...VV_SPECS, ...MC_SPECS, ...RM_SPECS, ...DT_SPECS, ...MG_SPECS, ...GX_SPECS, ...VR_SPECS, ...ME_SPECS, ...MB_SPECS, ...CH_SPECS, ...MZ_SPECS, ...SV_SPECS, ...SUD_SPECS, ...BP_SPECS, ...FN_SPECS, ...CQ_SPECS, ...PZ_SPECS };
const CUSTOM = { 367671231: clockPavilion, 367670895: greenhouse, 367669951: mallBuilding, 296337182: mallMarket, ...MC_CUSTOM, ...VR_CUSTOM, ...MB_CUSTOM, ...SUD_CUSTOM, ...PZ_CUSTOM };
const FENCE_STYLE = {
  367670644: 'pebble', 367673365: 'pebble', 367670120: 'hedge', 367672475: 'railing',
  367671560: 'brickPebble', 367674105: 'hedge', 367671057: 'modern', 367672707: 'modern', 367670084: 'modern',
  367674465: 'mesh', 367673453: 'whiteRail', 367674409: 'whiteRail', 367671803: 'mesh', 367675668: 'mesh',
  367671774: 'concrete', 367672289: 'concrete', 367676016: 'none',
  ...MC_FENCE,
};

function verdiExtras({ kit, ctx, col, rand, pole, tryTree, inBuilding, planeMesh, scene, chain, W2 }) {
  // alberi delle foto
  tryTree(350, 130, (x, z) => conifer(kit, x, z, rand, 15));                 // grande conifera (foto 3)
  tryTree(357, 121, (x, z) => blobTree(kit, x, z, rand, { h: 2.8, r: 1.6, cols: ['#e3b5c4', '#d9a3b6', '#efc9d3'] })); // albero in fiore (foto 2)
  tryTree(359, 76, (x, z) => blobTree(kit, x, z, rand, { h: 2.4, r: 1.2, cols: ['#8a9a4a', '#9aa85a'] }));
  for (const [x, y] of [[371, 178], [370.5, 186]]) tryTree(x, y, (px, pz) => blobTree(kit, px, pz, rand, { h: 2.2, r: 1.8, cols: ['#7d8f6a', '#8a9a76', '#6f8060'] })); // ulivi (foto 4)
  for (const [x, y, h] of [[352.5, 186, 6], [353.5, 191, 5.2], [351.8, 196, 6.5]]) tryTree(x, y, (px, pz) => palm(kit, px, pz, rand, h)); // palme della villa rosa (foto 5)
  tryTree(363, 220, (x, z) => blobTree(kit, x, z, rand, { h: 1.6, r: 1.1, cols: ['#8a2c2a', '#9c3a30'] })); // acero rosso (foto 5)
  tryTree(333, 274, (x, z) => conifer(kit, x, z, rand, 17, ['#4f6e3c', '#5a7a44', '#466636'])); // cedro (foto 8)
  for (let x = 318; x <= 340; x += 3.5) tryTree(x, 292, (px, pz) => cypress(kit, px, pz, 8 + rand() * 3));  // cipressi
  tryTree(357, 268, (x, z) => umbrellaPine(kit, x, z, rand));                // pino domestico (foto 8)
  tryTree(359, 248, (x, z) => blobTree(kit, x, z, rand, { h: 5, r: 2.6, cols: ['#4a7a34', '#558a3a'] }));

  // piazzale del cinema: dal ciglio della strada fino alla facciata e ai lati dell'edificio
  {
    // dal ciglio est della carreggiata (nessun cordolo, nessuna recinzione: aperto sulla strada)
    const sA = chain.project(374, 124.5).s, sB = chain.project(367.5, 162.6).s;
    const rim = [];
    for (let s = sA; s <= sB + 0.01; s += 2) { const q = chain.at(Math.min(s, sB)); rim.push([q.x + q.rx * (W2 - 0.05), q.y + q.ry * (W2 - 0.05)]); }
    const g = [...rim, [393, 162.6], [393, 125.2]].map(([x, y]) => [x, -y]);
    const shape = new THREE.Shape(g.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.translate(0, 0.08, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#8f8b83', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }));
    m.receiveShadow = true; scene.add(m);
    // stalli disegnati lungo i lati nord e sud del piazzale
    const lineMat = asRoad(new THREE.MeshStandardMaterial({ color: '#eeeeea', polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 }), 'paint');
    for (const [yb, dir] of [[125.4, 1], [162.2, -1]]) for (let x = 383; x <= 392.5; x += 2.5) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 4.8), lineMat); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.1, -(yb + dir * 2.4)); scene.add(l);
    }
    const cars = [[374.5, 152, Math.PI + 0.15, '#2f55a0'], [385.8, 128, 0, '#d8d8d4'], [388.3, 159.8, Math.PI, '#7a1f24']];
    for (const [x, y, r, c] of cars) {
      const car = makeCarModel(c); car.position.set(x, 0, -y); car.rotation.y = r; addStaticCar(car);
      col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, r), 1.4);
    }
    for (const [x, y] of [[377.5, 131], [376.2, 145.5]]) {
      kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
      const pot = new THREE.CylinderGeometry(0.55, 0.4, 0.7, 12); pot.translate(0, 0.35, 0); kit.add('matte', pot, '#d9d4ca');
      const sh = new THREE.IcosahedronGeometry(0.85, 1); sh.translate(0, 1.4, 0); kit.add('leaf', sh, '#9c2c2c');
    }
    kit.base = new THREE.Matrix4();
  }
  // specchio parabolico di fronte a via Fogazzaro (foto 7)
  {
    const x = 351.6, y = 229.5, rot = Math.atan2(0.8, 0.3);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    kit.box('metal', '#a0a4a8', -0.05, 0.05, 0, 3.1, -0.05, 0.05);
    kit.disk('glass', '#b9c4cc', 0, 3.3, 0.42, 0.06, 0.12, 20);
    kit.arc('matte', '#d8602a', 0, 3.3, 0.45, 0.06, 0.1, Math.PI * 2, 6, 24);
    kit.base = new THREE.Matrix4();
  }
  // cartelli: preavviso di STOP e dare precedenza, attraversamento ciclabile (foto 5); stop finale (foto 8)
  pole(361.8, 212, 0, -1, ['street:STOP 150 m', 'giveWay', 'cycle'], 1.9);
  pole(347.6, 287.5, 0.15, -1, ['stop', 'pedestrian'], 1.9);
}

function mgExtras({ kit, ctx, col, rand, pole, tryTree, inBuilding, chain, W2, otherDist, scene }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const facing = (s, sd, off, back) => { const { q, x, y } = at(s, sd, off); return [x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty]; };
  const r = mulberry(77);

  // --- lampioni a pastorale sul lato ovest (foto 2, 9, 15)
  for (let s = 62; s < chain.len - 8; s += 30) {
    const { q, x, y } = at(s, -1, W2 + 1.0);
    if (inBuilding(x, y) || otherDist(x, y) < 1.5 || roadDepth(x, y) > 0.1) continue;
    curvedLamp(kit, x, y, q.tx, q.ty, -1);
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  }

  // --- parcheggio asfaltato a ovest (foto 9) e marciapiede in pietra davanti alla boutique
  const flat = (s0, s1, sd, r0, r1, color) => {
    const pts = [];
    for (let s = s0; s <= s1 + 0.01; s += 2) { const q = chain.at(s); pts.push([q.x + q.rx * sd * r0, q.y + q.ry * sd * r0]); }
    for (let s = s1; s >= s0 - 0.01; s -= 2) { const q = chain.at(s); pts.push([q.x + q.rx * sd * r1, q.y + q.ry * sd * r1]); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.07, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  flat(131, 161, -1, W2 - 0.05, W2 + 20, '#5f5d5a');
  flat(139, 153, 1, W2 - 0.05, W2 + 4.5, '#a7a299');
  flat(110, 125, 1, W2 - 0.05, W2 + 4, '#a7a299');
  flat(181, 196, -1, W2 - 0.05, W2 + 6, '#b3aa9c'); // piazzale in pietra dei negozi (foto 40)
  { // stalli del parcheggio
    const pos = [];
    for (let s = 133; s < 160; s += 2.6) for (const r0 of [W2 + 1, W2 + 15]) {
      const q = chain.at(s), x = q.x - q.rx * r0, y = q.y - q.ry * r0, x2 = x - q.rx * 4.8, y2 = y - q.ry * 4.8;
      const nx = q.tx * 0.05, ny = q.ty * 0.05;
      pos.push(x - nx, 0.09, -(y - ny), x + nx, 0.09, -(y + ny), x2 + nx, 0.09, -(y2 + ny), x - nx, 0.09, -(y - ny), x2 + nx, 0.09, -(y2 + ny), x2 - nx, 0.09, -(y2 - ny));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  }

  // --- alberi delle foto
  { const { x, y } = at(104, 1, W2 + 4.5); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.2, r: 1.5, cols: ['#7d8f6a', '#8a9a76'] })); }   // ulivo dopo il Palladio (foto 2)
  { const { x, y } = at(121, 1, W2 + 3.5); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.2, cols: ['#7d8f6a', '#8a9a76'] })); }   // ulivo della pasticceria (foto 30)
  { const { x, y } = at(133, 1, W2 + 7); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 17, ['#4f6e3c', '#5a7a44', '#466636'])); }                  // grande cedro all'angolo (foto 9)
  { const { x, y } = at(138, 1, W2 + 4.5); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3, r: 2, cols: ['#2f5a2a', '#356030'] })); }        // magnolia
  for (const s of [98, 112]) { const { x, y } = at(s, -1, W2 + 6); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3.5, r: 2, cols: ['#5f8a3a', '#6b9640'] })); } // alberi del cortile della scuola
  { const { x, y } = at(201, 1, W2 + 9); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 5, r: 3, cols: ['#4a7a34', '#558a3a'] })); }           // grande albero in giardino (foto 44)
  for (const [s, sd, h] of [[289, -1, 6], [298, -1, 5.5], [324, -1, 6.5]]) { const { x, y } = at(s, sd, W2 + 4.5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, h)); } // palme (foto 54, 23, 60)

  // --- segnaletica
  pole(...facing(124, 1, W2 + 0.9, true), ['oneWay'], 2.0);           // senso unico all'imbocco di via Giovanni XXIII (foto 9)
  pole(...facing(140, -1, W2 + 0.9, true), ['parking']);              // parcheggio (foto 9)
  pole(...facing(205, -1, W2 + 0.9, true), ['noParking']);            // foto 44
  pole(...facing(306, 1, W2 + 0.9, true), ['parking']);               // foto 23
  pole(...facing(272, 1, W2 + 0.9), ['limit30']);                     // foto 54: limite per chi scende verso la piazza
  pole(...facing(chain.len - 8, 1, W2 + 0.9, true), ['stop'], 1.6);   // stop su via Piave (foto 60)
}

// asta tra due punti (coordinate locali del kit)
function strut(kit, mat, col, a, b, t) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.BoxGeometry(t, len, t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  kit.add(mat, g, col);
}
// traliccio a sezione quadrata: lato w0 alla base, w1 in cima, altezza h (attorno all'origine locale)
function lattice(kit, col, w0, w1, h, step, t) {
  const hw = (y) => (w0 + (w1 - w0) * (y / h)) / 2;
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const [ax, az] = C[k]; strut(kit, 'metal', col, [ax * hw(0), 0, az * hw(0)], [ax * hw(h), h, az * hw(h)], t * 1.6); }
  for (let y = 0; y < h - 0.01; y += step) {
    const y1 = Math.min(h, y + step);
    for (let k = 0; k < 4; k++) {
      const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4];
      strut(kit, 'metal', col, [ax * hw(y1), y1, az * hw(y1)], [bx * hw(y1), y1, bz * hw(y1)], t);
      strut(kit, 'metal', col, [ax * hw(y), y, az * hw(y)], [bx * hw(y1), y1, bz * hw(y1)], t);
    }
  }
}
// traliccio dell'alta tensione; restituisce le punte delle mensole (mondo) per i conduttori
function pylon(kit, x, z, rot) {
  kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
  const H = 27, col = '#8e9397';
  lattice(kit, col, 5.0, 1.2, H, 2.6, 0.07);
  for (const [y, w] of [[19, 6.5], [23, 5.0]]) {
    for (const sx of [-1, 1]) {
      strut(kit, 'metal', col, [sx * 0.7, y, -0.5], [sx * w, y + 0.3, 0], 0.1);
      strut(kit, 'metal', col, [sx * 0.7, y, 0.5], [sx * w, y + 0.3, 0], 0.1);
      strut(kit, 'metal', col, [sx * 0.7, y + 1.6, 0], [sx * w, y + 0.3, 0], 0.08);
    }
  }
  strut(kit, 'metal', col, [0, H, 0], [0, H + 2.5, 0], 0.12);
  const tips = [];
  for (const [y, w] of [[19, 6.5], [23, 5.0]]) for (const sx of [-1, 1]) tips.push(new THREE.Vector3(sx * w, y - 0.9, 0).applyMatrix4(kit.base));
  tips.push(new THREE.Vector3(0, H + 2.5, 0).applyMatrix4(kit.base));
  kit.base = new THREE.Matrix4();
  return tips;
}
function convexMirror(kit, x, y, fx, fy) { // specchio parabolico (fx, fy: direzione verso cui guarda, dati)
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(fx, -fy)).setPosition(x, 0, -y);
  kit.box('metal', '#a0a4a8', -0.05, 0.05, 0, 3.1, -0.05, 0.05);
  kit.disk('glass', '#b9c4cc', 0, 3.3, 0.42, 0.06, 0.12, 20);
  kit.arc('matte', '#d8602a', 0, 3.3, 0.45, 0.06, 0.1, Math.PI * 2, 6, 24);
  kit.base = new THREE.Matrix4();
}

function giovanniExtras({ kit, col, rand, pole, tryTree, inBuilding, planeMesh, chain, W2, otherDist, scene }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const facing = (s, sd, off, back) => { const { q, x, y } = at(s, sd, off); return [x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty]; };
  const frame = (s, sd = 1) => { const q = chain.at(s); return new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx) + (sd < 0 ? Math.PI : 0)).setPosition(q.x, 0, -q.y); };
  const r = mulberry(2323);
  const flat = (s0, s1, sd, r0, r1, color, y = 0.07) => { // superficie a nastro lungo la via
    const pts = [];
    for (let s = s0; s <= s1 + 0.01; s += 2) { const q = chain.at(Math.min(s, s1)); pts.push([q.x + q.rx * sd * r0, q.y + q.ry * sd * r0]); }
    for (let s = s1; s >= s0 - 0.01; s -= 2) { const q = chain.at(Math.max(s, s0)); pts.push([q.x + q.rx * sd * r1, q.y + q.ry * sd * r1]); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const lines = []; // stalli
  const stall = (s, sd, r0, len) => {
    const q = chain.at(s), x = q.x + q.rx * sd * r0, y = q.y + q.ry * sd * r0, x2 = x + q.rx * sd * len, y2 = y + q.ry * sd * len, nx = q.tx * 0.05, ny = q.ty * 0.05;
    lines.push(x - nx, 0.09, -(y - ny), x + nx, 0.09, -(y + ny), x2 + nx, 0.09, -(y2 + ny), x - nx, 0.09, -(y - ny), x2 + nx, 0.09, -(y2 + ny), x2 - nx, 0.09, -(y2 - ny));
  };
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#d8d8d4'];
  let ci = 0;
  const car = (s, sd, off, perp) => {
    const { q, x, y } = at(s, sd, off);
    if (inBuilding(x, y)) return;
    const m = makeCarModel(carCols[ci++ % carCols.length]);
    const rot = perp ? Math.atan2(q.rx * sd, -q.ry * sd) : Math.atan2(q.tx, -q.ty);
    m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  };
  const board = (s, sd, off, text, bg, fg, w = 1.4, h = 0.7) => { // cartello su due paletti rivolto alla strada
    const { q, x, y } = at(s, sd, off);
    const fx = -q.rx * sd, fy = -q.ry * sd, rot = Math.atan2(fx, -fy);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    for (const sx of [-w * 0.4, w * 0.4]) kit.box('metal', '#7d8185', sx - 0.03, sx + 0.03, 0, 1.3 + h, -0.03, 0.03);
    kit.box('matte', '#d8d8d4', -w / 2, w / 2, 1.3, 1.3 + h, -0.04, 0);
    kit.base = new THREE.Matrix4();
    const m = planeMesh(w, h, textTex(text, { bg, fg, font: 'bold 64px Arial', w: 512, h: Math.round(512 * h / w) }));
    m.matrix.makeRotationY(rot).setPosition(x + Math.sin(rot) * 0.01, 1.3 + h / 2, -y + Math.cos(rot) * 0.01);
    scene.add(m);
  };

  // --- lampioni sul lato est, dal parco della villa ai parcheggi (s 140, 200, 340)
  for (let s = 124; s < 600; s += 36) {
    const { q, x, y } = at(s, 1, W2 + 0.7);
    if (inBuilding(x, y) || otherDist(x, y) < 2 || roadDepth(x, y) > 0.1) continue;
    streetLamp(kit, x, y, -q.rx, -q.ry);
    col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  }

  // --- lato ovest: viottolo in porfido con la palma (s 60), piazzale lastricato coi posti auto (s 120-170)
  { const { x, y } = at(64, -1, W2 + 7); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5.5)); }
  // il piazzale (s 122-170) è la fascia 'pave' in autobloccanti della definizione della via
  for (let s = 126; s <= 166; s += 2.7) stall(s, -1, W2 + 1.2, 4.8);
  car(131, -1, W2 + 3.6, true); car(147.2, -1, W2 + 3.6, true); car(160.7, -1, W2 + 3.6, true);
  // lato est: conifere potate dietro la rete (s 126-172) e specchio parabolico
  for (let s = 128; s < 171; s += 3.4) { const { x, y } = at(s, 1, W2 + 2.6 + r() * 0.6); tryTree(x, y, (px, pz) => (r() < 0.6 ? cypress(kit, px, pz, 3.2 + r() * 1.6) : conifer(kit, px, pz, r, 4.5 + r() * 1.8))); }
  convexMirror(kit, ...facing(118, 1, W2 + 0.8));

  // --- grande prato a est col bosco di platani spogli a file (s 180-300)
  for (let s = 182; s < 296; s += 5.5) for (let k = 0; k < 5; k++) {
    const { x, y } = at(s + (k % 2) * 2.7, 1, 46 + k * 6.5);
    tryTree(x, y, (px, pz) => addTree('dead', px, pz, 11 + r() * 2.5, { w: 0.55 }));
  }
  for (const [s, off] of [[268, 28], [282, 24], [289, 30]]) { const { x, y } = at(s, 1, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 4, r: 2.4, cols: ['#7aa04a', '#86ab52'] })); }

  // --- lato ovest: siepi e fotinie, alberi capitozzati delle case gialle (s 180-210)
  for (const s of [188, 196, 204]) { const { x, y } = at(s, -1, W2 + 3.4); tryTree(x, y, (px, pz) => addTree('dead', px, pz, 5.5, { w: 0.45 })); }
  { const { x, y } = at(236, -1, W2 + 6); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.4, cols: ['#8a2c2a', '#9c3a30'] })); } // acero rosso
  // cantiere a ovest: macerie e mattoni sul lotto (s 220-245)
  for (let i = 0; i < 8; i++) {
    const { x, y } = at(218 + r() * 22, -1, W2 + 3 + r() * 4);
    if (inBuilding(x, y)) continue;
    const g = new THREE.IcosahedronGeometry(0.5 + r() * 0.6, 0); g.scale(1.4, 0.45, 1.2); g.translate(x, 0.12, -y); kit.add('matte', g, ['#a8a298', '#b9a58c', '#8f8a82'][i % 3]);
  }
  // casetta pesca: trampolino in giardino (s 280)
  {
    const { x, y } = at(279, -1, W2 + 5.2);
    if (!inBuilding(x, y)) {
      kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
      const ring = new THREE.TorusGeometry(1.5, 0.05, 6, 28); ring.rotateX(Math.PI / 2); ring.translate(0, 0.75, 0); kit.add('metal', ring, '#3a6ab0');
      const mat = new THREE.CylinderGeometry(1.4, 1.4, 0.02, 24); mat.translate(0, 0.74, 0); kit.add('dark', mat, '#1e1e1e');
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; kit.box('metal', '#3a6ab0', Math.cos(a) * 1.5 - 0.03, Math.cos(a) * 1.5 + 0.03, 0, 2.4, Math.sin(a) * 1.5 - 0.03, Math.sin(a) * 1.5 + 0.03); }
      kit.base = new THREE.Matrix4();
      col.addPolygon(boxPolyRot(x, -y, 1.5, 1.5, 0), 0.8);
    }
  }
  // lotto vuoto a ovest col cartello VENDESI, arbusto e palma (s 320-345); VENDESI anche all'angolo est (s 305)
  board(332, -1, W2 + 2.2, 'VENDESI', '#f4f4f0', '#c8202a');
  board(306, 1, W2 + 2.0, 'VENDESI', '#f4f4f0', '#c8202a', 1.2, 0.6);
  { const { x, y } = at(338, -1, W2 + 4); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 4.5)); }
  { const { x, y } = at(334, -1, W2 + 3); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.6, cols: ['#4f7a34', '#5a8a3a'] })); }
  for (let k = 0; k < 4; k++) { const { x, y } = at(322 + k * 6, -1, 22 + r() * 6); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3, r: 2, cols: ['#5f8a3a', '#6b9640'] })); }
  // specchi all'incrocio con via Piave (s 300)
  convexMirror(kit, ...facing(292, 1, W2 + 0.8));
  convexMirror(kit, ...facing(308, 1, W2 + 0.8, true));

  // --- cantiere a est dietro il muro di cemento: palazzina col ponteggio, gru a torre e silo (s 318-364)
  {
    const s0 = 318, s1 = 364;
    for (let s = s0; s < s1; s += 2) { // muro alto 2 m
      kit.base = frame(s + 1);
      kit.box('matte', '#b4afa6', -1.0, 1.0, 0, 2.0, W2 + 1.6, W2 + 1.85);
      kit.box('matte', '#8f8b84', -1.0, 1.0, 0, 0.3, W2 + 1.55, W2 + 1.9);
    }
    { const A = at(s0, 1, W2 + 1.72), B = at(s1, 1, W2 + 1.72); col.addPolygon(boxPolyRot((A.x + B.x) / 2, -(A.y + B.y) / 2, (s1 - s0) / 2, 0.2, Math.atan2(A.q.ty, A.q.tx)), 2.0); }
    kit.base = frame(318); kit.box('metal', '#9a9e9a', -0.5, 0.5, 0, 1.5, W2 + 1.2, W2 + 1.55); // quadro elettrico
    // palazzina: 3 piani, solai in vista, pilastri, mattoni
    const M = frame(342), z0 = W2 + 6, z1 = W2 + 18, X = 17;
    kit.base = M;
    for (let f = 0; f < 4; f++) kit.box('matte', '#c7c3ba', -X, X, f * 3.1, f * 3.1 + 0.3, z0, z1);
    for (let x = -X; x <= X + 0.01; x += 4.25) for (const z of [z0, z1]) kit.box('matte', '#bdb9b0', x - 0.2, x + 0.2, 0, 9.6, z - 0.2, z + 0.2);
    for (let f = 0; f < 2; f++) for (let x = -X; x < X - 0.1; x += 4.25) {
      const y0 = f * 3.1 + 0.3, y1 = (f + 1) * 3.1;
      kit.box('brick', '#ffffff', x + 0.2, x + 4.05, y0, y0 + 0.9, z0 - 0.1, z0 + 0.1);
      kit.box('brick', '#ffffff', x + 0.2, x + 0.9, y0, y1, z0 - 0.1, z0 + 0.1);
      kit.box('brick', '#ffffff', x + 3.35, x + 4.05, y0, y1, z0 - 0.1, z0 + 0.1);
      kit.box('dark', '#26231f', x + 0.9, x + 3.35, y0 + 0.9, y1, z0 + 0.05, z0 + 0.08);
      kit.box('brick', '#ffffff', x + 0.2, x + 4.05, y0, y1, z1 - 0.1, z1 + 0.1);
    }
    for (const x of [-X, X]) kit.box('brick', '#ffffff', x - 0.1, x + 0.1, 0.3, 6.2, z0, z1);
    // ponteggio sulla facciata verso la strada
    const zs = z0 - 1.1, cs = '#9aa0a6';
    for (let x = -X - 0.6; x <= X + 0.6; x += 1.8) for (const z of [zs, z0 - 0.3]) kit.box('metal', cs, x - 0.03, x + 0.03, 0, 11, z - 0.03, z + 0.03);
    for (let y = 2; y <= 10.1; y += 2) {
      for (const z of [zs, z0 - 0.3]) kit.box('metal', cs, -X - 0.6, X + 0.6, y - 0.03, y + 0.03, z - 0.03, z + 0.03);
      kit.box('matte', '#8a7a5e', -X - 0.6, X + 0.6, y - 0.08, y - 0.03, zs, z0 - 0.3);
      kit.box('metal', cs, -X - 0.6, X + 0.6, y + 1.0, y + 1.05, zs - 0.03, zs + 0.03);
    }
    for (let x = -X; x < X; x += 3.6) strut(kit, 'metal', cs, [x, 2, zs], [x + 3.6, 10, zs], 0.05);
    // pallet di blocchi avvolti nel cellophane
    for (const [x, z] of [[-6, W2 + 3.0], [-3.8, W2 + 3.0], [8, W2 + 3.4]]) { kit.box('matte', '#c9c2b4', x - 1, x + 1, 0, 1.4, z - 0.6, z + 0.6); kit.box('glass', '#d6dde2', x - 1.02, x + 1.02, 0.15, 1.45, z - 0.62, z + 0.62); }
    // gru a torre verde
    const gx = 4, gz = W2 + 4.2, GH = 30, gc = '#3f9a44';
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(gx, 0, gz));
    kit.box('matte', '#9a968e', -1.6, 1.6, 0, 0.6, -1.6, 1.6);
    lattice(kit, gc, 1.7, 1.7, GH, 1.7, 0.06);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(gx, GH, gz)).multiply(new THREE.Matrix4().makeRotationY(-0.35));
    kit.box('matte', '#e8e4da', -0.9, 0.9, 0.2, 2.2, -1.2, 0.6); // cabina
    kit.box('glass', '#3a4650', -0.92, 0.92, 1.0, 2.0, 0.6, 0.62);
    const jib = 36, cj = 11, tw = 0.6;
    for (const [L0, L1] of [[0, jib], [-cj, 0]]) {
      for (const sz of [-tw, tw]) strut(kit, 'metal', gc, [L0, 0.4, sz], [L1, 0.4, sz], 0.08);
      if (L1 === jib) strut(kit, 'metal', gc, [0, 1.9, 0], [jib, 0.9, 0], 0.08);
      for (let x = L0; x < L1 - 0.01; x += 1.8) for (const sz of [-tw, tw]) strut(kit, 'metal', gc, [x, 0.4, sz], [x + 0.9, L1 === jib ? 1.9 - (x + 0.9) / jib : 1.0, 0], 0.05);
    }
    strut(kit, 'metal', gc, [0, 0, 0], [0, 6, 0], 0.18); // cuspide
    strut(kit, 'metal', '#2a2a2a', [0, 6, 0], [jib * 0.55, 1.6, 0], 0.03);
    strut(kit, 'metal', '#2a2a2a', [0, 6, 0], [-cj, 1.0, 0], 0.03);
    kit.box('matte', '#a9a499', -cj, -cj + 2.6, -1.4, 0.3, -0.7, 0.7); // zavorra
    strut(kit, 'metal', '#2a2a2a', [22, 0.4, 0], [22, -GH + 9, 0], 0.025);
    kit.box('dark', '#d8a020', 21.7, 22.3, -GH + 8.4, -GH + 9.0, -0.3, 0.3);
    kit.base = new THREE.Matrix4();
    { const p = new THREE.Vector3(gx, 0, gz).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 1.6, 1.6, 0), 30); }
    // silo bianco a fasce blu con scritta generica
    const sx = 13, sz = W2 + 4.5;
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(sx, 0, sz));
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strut(kit, 'metal', '#c9ccce', [a * 1.1, 0, b * 1.1], [a * 0.9, 3.2, b * 0.9], 0.14);
    const cyl = new THREE.CylinderGeometry(1.5, 1.5, 6.5, 24); cyl.translate(0, 6.6, 0); kit.add('matte', cyl, '#f2f2ee');
    const cone = new THREE.CylinderGeometry(1.5, 0.3, 1.8, 24); cone.translate(0, 2.5, 0); kit.add('matte', cone, '#ecece8');
    for (const y of [4.3, 9.0]) { const b = new THREE.CylinderGeometry(1.52, 1.52, 0.35, 24); b.translate(0, y, 0); kit.add('matte', b, '#2a4fa0'); }
    const top = new THREE.CylinderGeometry(0.4, 1.5, 0.6, 24); top.translate(0, 10.15, 0); kit.add('matte', top, '#f2f2ee');
    kit.base = new THREE.Matrix4();
    {
      const m = planeMesh(2.0, 0.6, textTex('MALTE', { bg: null, fg: '#2a4fa0', font: 'bold 120px Arial', w: 512, h: 154 }), true);
      m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(sx, 6.6, sz - 1.53)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      scene.add(m);
      const p = new THREE.Vector3(sx, 0, sz).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 1.4, 1.4, 0), 10);
    }
    const p = new THREE.Vector3(0, 0, (z0 + z1) / 2).applyMatrix4(M), q = chain.at(342);
    col.addPolygon(boxPolyRot(p.x, p.z, X, (z1 - z0) / 2, Math.atan2(q.ty, q.tx)), 10);
  }

  // --- ville anni '70-'80 (s 400-500): fotinie, palme, banano
  for (const [s, sd, off] of [[404, -1, 5], [452, 1, 4.5], [462, -1, 4]]) { const { x, y } = at(s, sd, W2 + off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.3, cols: ['#a8322e', '#b8463a'] })); }
  for (const [s, h] of [[484, 6], [491, 5], [498, 6.5]]) { const { x, y } = at(s, 1, W2 + 3.2); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, h)); }
  { const { x, y } = at(480, -1, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.3, cols: ['#8ab04a', '#9ac05a'] })); } // banano
  flat(474, 486, -1, W2 - 0.05, W2 + 4, '#b8ae9c'); // stradina in ghiaia

  // --- campo a est con la rete arancione da cantiere e una gru lontana, casetta prefabbricata (s 520-600)
  {
    const M = frame(560);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(-6, 0, 62));
    kit.box('matte', '#9a968e', -1.4, 1.4, 0, 0.5, -1.4, 1.4);
    lattice(kit, '#d8b020', 1.5, 1.5, 26, 1.5, 0.05);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(-6, 26, 62)).multiply(new THREE.Matrix4().makeRotationY(0.6));
    for (const sz of [-0.5, 0.5]) strut(kit, 'metal', '#d8b020', [-8, 0.3, sz], [30, 0.3, sz], 0.07);
    strut(kit, 'metal', '#d8b020', [0, 1.6, 0], [30, 0.8, 0], 0.07);
    for (let x = -8; x < 30; x += 2) strut(kit, 'metal', '#d8b020', [x, 0.3, 0.5], [x + 1, 1.5 - x / 40, 0], 0.04);
    kit.box('matte', '#a9a499', -8, -6, -1.2, 0.3, -0.6, 0.6);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(14, 0, 40));
    kit.box('matte', '#d9d4c8', -3, 3, 0, 2.7, -2.5, 2.5); kit.box('dark', '#4a4e54', -3.2, 3.2, 2.7, 2.9, -2.7, 2.7);
    kit.box('dark', '#3a4650', -1, 0.2, 0.9, 2.0, -2.52, -2.5);
    kit.base = new THREE.Matrix4();
  }

  // --- grande parcheggio a est (s 600-650) coi lampioni e la siepe; ghiaia a ovest dopo via Decumana
  flat(601, 648, 1, W2 - 0.05, W2 + 30, '#6a6864');
  for (let s = 604; s <= 646; s += 2.6) { stall(s, 1, W2 + 3, 4.8); stall(s, 1, W2 + 17, 4.8); }
  for (const [s, off] of [[606.3, 5.5], [611.5, 5.5], [619.3, 5.5], [624.5, 19.5], [632.3, 19.5], [637.5, 5.5], [640.1, 19.5]]) car(s, 1, W2 + off, true);
  for (const s of [608, 628, 646]) { const { q, x, y } = at(s, 1, W2 + 14); streetLamp(kit, x, y, -q.rx, -q.ry); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9); }
  for (let s = 602; s <= 648; s += 1) { kit.base = frame(s); hedgeBox(kit, -0.52, 0.52, 0, 1.8, W2 + 29.4, W2 + 30.6, 'laurel', { ends: [s === 602, s === 648] }); }
  kit.base = new THREE.Matrix4();
  flat(654, 670, -1, W2 - 0.05, W2 + 14, '#a39a88');
  car(659, -1, W2 + 3.5, true); car(663.5, -1, W2 + 9.8, true);
  convexMirror(kit, ...facing(646, 1, W2 + 0.8));
  pole(...facing(656, -1, W2 + 0.8, true), ['parking']);
  pole(...facing(662, 1, W2 + 0.8), ['limit30']);
  pole(...facing(668, 1, W2 + 0.8), ['cycle'], 1.9);
  // camion nel cortile della casa bianca (s 640)
  {
    const { q, x, y } = at(641, -1, W2 + 12);
    if (!inBuilding(x, y)) {
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
      kit.box('matte', '#f0f0ec', -3.2, 2.0, 0.6, 3.4, -1.15, 1.15); kit.box('matte', '#f0f0ec', 2.0, 3.6, 0.6, 2.7, -1.1, 1.1);
      kit.box('glass', '#2a323a', 3.0, 3.62, 1.7, 2.5, -1.0, 1.0);
      for (const xx of [-2.2, 2.6]) for (const zz of [-1.0, 1.0]) kit.disk('dark', '#1e1e1e', xx, 0.45, 0.45, zz - 0.15, zz + 0.15, 14);
      kit.base = new THREE.Matrix4();
      col.addPolygon(boxPolyRot(x, -y, 3.4, 1.2, Math.atan2(q.ty, q.tx)), 3.4);
    }
  }

  // --- via Fontanivese: campi aperti a ovest (terra arata), striscia di alberi giovani a est dietro la rete
  flat(712, 868, -1, W2 + 3, W2 + 95, '#7d6a54', 0.03);
  flat(888, 990, -1, W2 + 3, W2 + 70, '#8a7a5a', 0.03);
  for (let s = 672; s < 878; s += 2.4) for (let k = 0; k < 3; k++) {
    const { x, y } = at(s + k * 0.8 + r() * 0.8, 1, W2 + 3.2 + k * 2.6 + r());
    tryTree(x, y, (px, pz) => addTree('broad', px, pz, 5 + r() * 2.5, { w: 0.62, tint: leafTint('#6a9a3a', 0.66) }));
  }
  for (let s = 890; s < 1004; s += 6) for (let k = 0; k < 4; k++) { // alberelli giovani legati ai pali
    const { x, y } = at(s + (k % 2) * 3, 1, W2 + 6 + k * 7);
    if (inBuilding(x, y)) continue;
    kit.base = new THREE.Matrix4().makeTranslation(x + 0.25, 0, -y);
    kit.box('matte', '#a07a4a', -0.04, 0.04, 0, 1.8, -0.04, 0.04);
    kit.base = new THREE.Matrix4();
    addTree('broad', x, -y, 3.2 + r() * 0.8, { w: 0.6, tint: leafTint('#6a9a3a', 0.68) });
  }
  // filare di alberi a ovest prima di via del Lazzaretto
  for (let k = 0; k < 13; k++) { const { x, y } = at(984 + (k % 2) * 1.5, -1, W2 + 6 + k * 6); tryTree(x, y, (px, pz) => addTree('broad', px, pz, 9 + r() * 3, { w: 0.9, tint: leafTint('#4f7a34', 0.62) })); }
  for (const [s, off] of [[930, 60], [760, 120]]) { const { x, y } = at(s, -1, W2 + off); tryTree(x, y, (px, pz) => addTree('broad', px, pz, 12, { w: 1.2, tint: leafTint('#4a7232', 0.6) })); }

  // --- tralicci dell'alta tensione nei campi a ovest e conduttori
  {
    const P = [[700, 70], [850, 52], [1000, 34]].map(([s, off]) => { const { q, x, y } = at(s, -1, W2 + off); return pylon(kit, x, -y, Math.atan2(q.ty, q.tx) + Math.PI / 2 - 0.25); });
    for (const [s, off] of [[700, 70], [850, 52], [1000, 34]]) { const { x, y } = at(s, -1, W2 + off); col.addPolygon(boxPolyRot(x, -y, 2.6, 2.6, 0), 28); }
    const pts = [];
    for (let i = 1; i < P.length; i++) for (let c = 0; c < 5; c++) {
      const A = P[i - 1][c], B = P[i][c], N = 16;
      for (let k = 0; k < N; k++) {
        const t0 = k / N, t1 = (k + 1) / N, sag = (t) => Math.sin(t * Math.PI) * 3.2;
        pts.push(A.x + (B.x - A.x) * t0, A.y + (B.y - A.y) * t0 - sag(t0), A.z + (B.z - A.z) * t0, A.x + (B.x - A.x) * t1, A.y + (B.y - A.y) * t1 - sag(t1), A.z + (B.z - A.z) * t1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a3a3a' })));
  }

  if (lines.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  }
  void rand;
}

function vrExtras({ kit, col, rand, pole, tryTree, inBuilding, planeMesh, chain, W2, otherDist, scene }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const facing = (s, sd, off, back) => { const { q, x, y } = at(s, sd, off); return [x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty]; };
  const local = (s, sd, off, dx = 0) => { const q = chain.at(s); return new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx) + (sd < 0 ? Math.PI : 0)).setPosition(q.x + q.rx * sd * off + q.tx * dx, 0, -(q.y + q.ry * sd * off + q.ty * dx)); };
  const r = mulberry(5151);
  const flat = (s0, s1, sd, r0, r1, color, y = 0.07) => {
    const pts = [];
    for (let s = s0; s <= s1 + 0.01; s += 2) { const q = chain.at(Math.min(s, s1)); pts.push([q.x + q.rx * sd * r0, q.y + q.ry * sd * r0]); }
    for (let s = s1; s >= s0 - 0.01; s -= 2) { const q = chain.at(Math.max(s, s0)); pts.push([q.x + q.rx * sd * r1, q.y + q.ry * sd * r1]); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const lines = [];
  const stall = (s, sd, r0, len) => {
    const q = chain.at(s), x = q.x + q.rx * sd * r0, y = q.y + q.ry * sd * r0, x2 = x + q.rx * sd * len, y2 = y + q.ry * sd * len, nx = q.tx * 0.05, ny = q.ty * 0.05;
    lines.push(x - nx, 0.09, -(y - ny), x + nx, 0.09, -(y + ny), x2 + nx, 0.09, -(y2 + ny), x - nx, 0.09, -(y - ny), x2 + nx, 0.09, -(y2 + ny), x2 - nx, 0.09, -(y2 - ny));
  };
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#d8d8d4', '#2f55a0'];
  let ci = 0;
  const car = (s, sd, off, perp) => {
    const { q, x, y } = at(s, sd, off);
    if (inBuilding(x, y)) return;
    const m = makeCarModel(carCols[ci++ % carCols.length]);
    const rot = perp ? Math.atan2(q.rx * sd, -q.ry * sd) : Math.atan2(q.tx, -q.ty);
    m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  };
  const plates = (s, sd, off, items) => { // cartelli di direzione impilati: [testo, sfondo]
    const { q, x, y } = at(s, sd, off), rot = Math.atan2(-q.tx, q.ty);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    for (const px of [-0.7, 0.7]) kit.box('metal', '#8d9298', px - 0.04, px + 0.04, 0, 2.2 + items.length * 0.36, -0.04, 0.04);
    kit.base = new THREE.Matrix4();
    items.forEach(([t, bg], i) => {
      const yy = 2.2 + (items.length - 1 - i) * 0.36 + 0.17;
      const m = planeMesh(1.9, 0.32, textTex(t, { bg, fg: '#f4f4f0', font: 'bold 56px Arial', w: 512, h: 86, border: '#f4f4f0' }));
      m.matrix.makeRotationY(rot).setPosition(x + Math.sin(rot) * 0.06, yy, -y + Math.cos(rot) * 0.06); scene.add(m);
    });
  };
  const lamp = (s, sd, off = W2 + 0.8) => {
    const { q, x, y } = at(s, sd, off);
    if (inBuilding(x, y) || otherDist(x, y) < 2 || roadDepth(x, y) > 0.1) return;
    streetLamp(kit, x, y, -q.rx * sd, -q.ry * sd); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  };
  const tree = (s, sd, off, sp, H, w, c) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => addTree(sp, px, pz, H, { w, tint: leafTint(c, 0.66) })); };

  // --- lampioni: lato nord in paese e lungo i capannoni, lato ovest sulla rampa del ponte
  for (let s = 10; s < 1000; s += 34) lamp(s, 1);
  for (let s = 1800; s < chain.len - 10; s += 40) lamp(s, -1);

  // --- cartelli di direzione all'imbocco (s 0) e verso Vicenza (s 480)
  plates(4, -1, W2 + 1.2, [['\u2192 Municipio', '#6b3f1f'], ['\u2191 CITTADELLA', '#1d5bb5'], ['\u2191 VICENZA', '#1d5bb5'], ['\u2190 Zona Industriale', '#2a2a2a']]);
  plates(26, 1, W2 + 1.2, [['\u2191 CITTADELLA', '#1d5bb5'], ['\u2190 CASONI', '#1d5bb5']]);
  plates(476, 1, W2 + 1.4, [['\u2191 VICENZA', '#1d5bb5'], ['\u2192 CARMIGNANO', '#1d5bb5']]);
  { const { x, y } = at(6, -1, W2 + 5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 4.5)); }          // palma della villa liberty
  { const { x, y } = at(44, -1, W2 + 6); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 4.5)); }         // palma della villa in mattoni
  tree(40, 1, W2 + 6, 'fir', 13, 0.8, '#2f4a2a');                                                       // grande abete (s 40)

  // --- panificio: piazzale e furgone
  flat(112, 150, 1, W2 - 0.05, W2 + 10, '#8a8780');
  car(126, 1, W2 + 3.5, true); car(146, 1, W2 + 4, true);
  // --- piazzale della stazione con il mercato e i parcheggi
  flat(188, 292, -1, W2 - 0.05, W2 + 26, '#8f8b84');
  for (let s = 196; s < 230; s += 2.6) stall(s, -1, W2 + 14, 4.8);
  for (let s = 262; s < 290; s += 2.6) stall(s, -1, W2 + 1.5, 4.8);
  car(206, -1, W2 + 16.4, true); car(214, -1, W2 + 16.4, true); car(222, -1, W2 + 16.4, true); car(266, -1, W2 + 3.9, true); car(274, -1, W2 + 3.9, true);
  { // tenda bianca del banco del mercato col furgone
    kit.base = local(244, -1, W2 + 9);
    for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) kit.box('metal', '#d8d8d4', x - 0.04, x + 0.04, 0, 2.4, z - 0.04, z + 0.04);
    for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(6.4, 0.04, 2.4); g.rotateX(sz * 0.42); g.translate(0, 2.85, sz * 1.08); kit.add('matte', g, '#f4f4f0'); }
    kit.box('matte', '#f4f4f0', -3.2, 3.2, 1.9, 2.4, -2.05, -2.0);
    kit.box('matte', '#2a4f8a', -2.8, 2.8, 0.75, 0.8, -1.8, -0.6); kit.box('dark', '#3a3a3a', -2.7, 2.7, 0, 0.75, -1.7, -0.7);
    for (let i = 0; i < 14; i++) { const b = new THREE.BoxGeometry(0.35, 0.25, 0.3); b.translate(-2.5 + (i % 7) * 0.8, 0.95, -1.5 + Math.floor(i / 7) * 0.6); kit.add('matte', b, ['#d8602a', '#e9c03a', '#5a8a3a', '#b8262a'][i % 4]); }
    kit.base = new THREE.Matrix4();
    const p = at(244, -1, W2 + 9); col.addPolygon(boxPolyRot(p.x, -p.y, 3.2, 2.0, Math.atan2(p.q.ty, p.q.tx)), 2.5);
    car(252, -1, W2 + 9, false);
  }
  // --- azienda moderna: siepe di bossi a palla e parcheggio; uffici azzurri: parcheggio
  flat(238, 334, 1, W2 - 0.05, W2 + 16, '#8f8b84');
  for (let s = 244; s < 330; s += 1.7) { const { x, y } = at(s, 1, W2 + 2.2); if (inBuilding(x, y) || otherDist(x, y) < 3) continue; const g = new THREE.IcosahedronGeometry(0.42, 1); g.translate(x, 0.45, -y); kit.add('leaf', g, '#3f6b2e'); }
  for (let s = 250; s < 330; s += 2.6) stall(s, 1, W2 + 3.4, 4.8);
  car(262, 1, W2 + 5.8, true); car(296, 1, W2 + 5.8, true); car(312, 1, W2 + 5.8, true);
  flat(292, 336, -1, W2 - 0.05, W2 + 12, '#8f8b84');
  for (let s = 296; s < 334; s += 2.6) stall(s, -1, W2 + 1.5, 4.8);
  car(302, -1, W2 + 3.9, true); car(310, -1, W2 + 3.9, true);
  // --- condominio grande: parcheggio con la siepe d'edera bassa e due alberi
  flat(352, 420, 1, W2 - 0.05, W2 + 22, '#8f8b84');
  for (let s = 354; s < 418; s += 1) { kit.base = local(s, 1, W2 + 1.8); hedgeBox(kit, -0.52, 0.52, 0, 0.7, -0.6, 0.6, 'ivy', { ends: [s === 354, s === 417] }); }
  kit.base = new THREE.Matrix4();
  for (let s = 360; s < 414; s += 2.6) stall(s, 1, W2 + 9, 4.8);
  for (const s of [362, 367.2, 375, 382.8, 390.6, 401]) car(s, 1, W2 + 11.4, true);
  tree(372, 1, W2 + 4, 'broad', 8, 1.1, '#3e6a2e'); tree(410, 1, W2 + 4, 'broad', 7, 1.0, '#4a7a34');
  // --- uffici col cespuglio giallo e il furgone (s 400)
  flat(392, 418, -1, W2 - 0.05, W2 + 12, '#8f8b84');
  for (let s = 396; s < 414; s += 1.2) { const { x, y } = at(s, -1, W2 + 2.2); const g = new THREE.IcosahedronGeometry(0.55, 1); g.scale(1, 0.7, 1); g.translate(x, 0.45, -y); kit.add('leaf', g, '#c9b84a'); }
  car(404, -1, W2 + 7, false);

  for (const [s, off] of [[470, 10], [486, 14], [520, 12], [455, 8]]) tree(s, -1, W2 + off, 'broad', 9 + r() * 4, 1.0, '#4a7a34');
  tree(498, -1, W2 + 9, 'pine', 10, 0.35, '#3a5a30');
  // --- tettoia a capanna verde (s 478) e campo di alberi giovani a nord (s 490-640)
  {
    kit.base = local(480, 1, W2 + 6);
    for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(3.2, 0.06, 3.0); g.rotateX(sz * 1.05); g.translate(0, 1.4, sz * 0.75); kit.add('metal', g, '#4a7a5a'); }
    kit.box('matte', '#c9c5bb', -1.7, 1.7, 0, 0.15, -1.4, 1.4);
    kit.base = new THREE.Matrix4();
    const p = at(480, 1, W2 + 6); col.addPolygon(boxPolyRot(p.x, -p.y, 1.6, 1.4, Math.atan2(p.q.ty, p.q.tx)), 2.8);
  }
  for (let s = 492; s < 640; s += 5) for (let k = 0; k < 4; k++) tree(s + (k % 2) * 2.5, 1, W2 + 6 + k * 6, 'broad', 4.5 + r() * 2, 0.55, '#7aa04a');
  {
    const { q, x, y } = at(548, 1, W2 + 4), rot = Math.atan2(-q.tx, q.ty);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    for (const px of [-1.6, 1.6]) kit.box('metal', '#8d9298', px - 0.06, px + 0.06, 0, 4.4, -0.06, 0.06);
    kit.box('matte', '#e8eef4', -2.1, 2.1, 2.2, 4.6, -0.08, 0);
    kit.base = new THREE.Matrix4();
    const m = planeMesh(4.0, 2.2, textTex('CENTRO MEDICO', { bg: '#1d4f9a', fg: '#f4f4f0', font: 'bold 76px Arial', w: 512, h: 282 }));
    m.matrix.makeRotationY(rot).setPosition(x + Math.sin(rot) * 0.02, 3.4, -y + Math.cos(rot) * 0.02); scene.add(m);
  }

  // --- parcheggio dei camion (s 1000-1070), carpini potati a colonna (s 950-1040)
  flat(998, 1070, -1, W2 - 0.05, W2 + 30, '#8f8b84');
  car(1004, -1, W2 + 5, true); car(1008, -1, W2 + 5, true); car(1013, -1, W2 + 5, true);
  {
    const { q, x, y } = at(1048, -1, W2 + 8), rot = Math.atan2(q.ty, q.tx);
    kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, -y);
    kit.box('matte', '#f2f2ee', -6.5, 5.0, 1.1, 4.0, -1.25, 1.25); kit.box('matte', '#e9e9e4', 5.2, 7.4, 0.9, 3.6, -1.2, 1.2);
    kit.box('glass', '#2a323a', 6.8, 7.42, 2.3, 3.3, -1.1, 1.1);
    for (const xx of [-5.2, -4, 4.5, 6.4]) for (const zz of [-1.1, 1.1]) kit.disk('dark', '#1e1e1e', xx, 0.5, 0.5, zz - 0.15, zz + 0.15, 14);
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(x, -y, 7.2, 1.3, rot), 4);
  }
  for (let s = 952; s < 1042; s += 4) tree(s, 1, W2 + 3.5, 'broad', 6.5 + r(), 0.5, '#4f8a34');
  for (let s = 1040; s < 1078; s += 9) tree(s, -1, W2 + 16 + r() * 8, 'fir', 13 + r() * 3, 0.8, '#2f4a2a'); // cedri del parcheggio
  // cipressi della casa gialla e magenta
  for (const s of [976, 978.5]) { const { x, y } = at(s, -1, W2 + 5); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 7)); }

  // --- bosco del Brenta lungo la curva (lato ovest) e boschetti a est
  for (let s = 1078; s < 1830; s += 6) for (let k = 0; k < 3; k++) {
    if (s > 1530 && s < 1645) continue; // svincolo di via delle Zattere
    tree(s + k * 2 + r() * 2, -1, W2 + 4 + k * 6 + r() * 3, k === 2 && r() < 0.4 ? 'aspen' : 'broad', 8 + r() * 6, 0.9 + r() * 0.3, ['#4a7a34', '#5a8a3a', '#6a9a44'][k]);
  }
  for (let s = 1050; s < 1170; s += 7) tree(s, 1, W2 + 5 + r() * 4, 'broad', 6 + r() * 3, 0.9, '#5a8a3a');
  for (let s = 1500; s < 1640; s += 7) tree(s, 1, W2 + 5 + r() * 5, 'broad', 8 + r() * 4, 1.0, '#5a8a3a');
  for (let s = 1680; s < 1830; s += 4) { const { x, y } = at(s, 1, W2 + 3); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.6, r: 1.4, cols: ['#8a2c2a', '#9c3a30'] })); } // fotinie
  // cartelli a frecce sulla curva (lato esterno)
  for (let s = 1112; s < 1300; s += 26) pole(...facing(s, -1, W2 + 1.1, true), ['chevron'], 0.55);
  pole(...facing(1596, 1, W2 + 1.0, true), ['keepRight'], 1.2);
  pole(...facing(445, 1, W2 + 1.0, true), ['limit50']);
  pole(...facing(1700, -1, W2 + 1.0, true), ['limit50']);

  // --- tralicci e conduttori (s 1360 e s 2120, lato est)
  {
    const P = [[1360, 16], [2120, 12]].map(([s, off]) => { const { q, x, y } = at(s, 1, W2 + off); col.addPolygon(boxPolyRot(x, -y, 2.6, 2.6, 0), 28); return pylon(kit, x, -y, Math.atan2(q.ty, q.tx)); });
    const pts = [];
    for (let c = 0; c < 5; c++) { const A = P[0][c], B = P[1][c], N = 30; for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, sag = (t) => Math.sin(t * Math.PI) * 6; pts.push(A.x + (B.x - A.x) * t0, A.y + (B.y - A.y) * t0 - sag(t0), A.z + (B.z - A.z) * t0, A.x + (B.x - A.x) * t1, A.y + (B.y - A.y) * t1 - sag(t1), A.z + (B.z - A.z) * t1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a3a3a' })));
  }
  // silos orizzontali in acciaio accanto al capannone (s 1480)
  for (const dx of [-4, 4]) {
    kit.base = local(1482, 1, W2 + 12, dx);
    const c = new THREE.CylinderGeometry(1.3, 1.3, 7, 20); c.rotateZ(Math.PI / 2); c.translate(0, 1.6, 0); kit.add('metal', c, '#b9bec2');
    for (const x of [-2.5, 2.5]) kit.box('metal', '#6a6e72', x - 0.1, x + 0.1, 0, 0.6, -0.8, 0.8);
    kit.base = new THREE.Matrix4();
  }

  // --- impianto di inerti lungo la rampa (s 1840-2130, lato ovest): cumuli, nastri trasportatori, silos e capannone
  {
    const piles = [[1870, 30, 10, 4.5], [1905, 45, 14, 6.5], [1940, 28, 9, 4], [1975, 55, 16, 7], [2010, 32, 11, 5.5], [2050, 40, 13, 6], [1925, 75, 12, 5]];
    for (const [s, off, rad, h] of piles) {
      const { x, y } = at(s, -1, W2 + off);
      if (inBuilding(x, y)) continue;
      const g = new THREE.ConeGeometry(rad, h, 18, 3); g.translate(x, h / 2, -y);
      const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0.2 && pos.getY(i) < h - 0.2) { pos.setX(i, pos.getX(i) + (r() - 0.5) * 0.8); pos.setZ(i, pos.getZ(i) + (r() - 0.5) * 0.8); }
      kit.add('matte', g, ['#cbbb9e', '#b9a98c', '#a69a86'][Math.floor(r() * 3)]);
      col.addPolygon(boxPolyRot(x, -y, rad * 0.7, rad * 0.7, 0), h);
    }
    // nastri trasportatori inclinati verso i cumuli
    for (const [s, off, len, ang] of [[1960, 70, 26, 0.5], [2030, 60, 22, -0.7], [2080, 50, 24, 0.2]]) {
      kit.base = local(s, -1, W2 + off).multiply(new THREE.Matrix4().makeRotationY(ang));
      strut(kit, 'metal', '#7a4a2e', [0, 1.2, 0], [len, 12, 0], 0.5);
      for (let k = 1; k < 5; k++) strut(kit, 'metal', '#6a3e26', [len * k / 5, 0, 0], [len * k / 5, 1.2 + 10.8 * k / 5, 0], 0.18);
      kit.base = new THREE.Matrix4();
    }
    kit.base = local(2070, -1, W2 + 70);
    kit.box('matte', '#c9c5bb', -9, 9, 0, 7, -6, 6); kit.box('metal', '#8d9298', -9.3, 9.3, 7, 7.4, -6.3, 6.3);
    for (const [x, z] of [[-4, 9], [0, 9], [4, 9]]) { const c = new THREE.CylinderGeometry(1.6, 1.6, 10, 18); c.translate(x, 9, z); kit.add('metal', c, '#d9d9d4'); const cn = new THREE.ConeGeometry(1.6, 2.4, 18); cn.rotateX(Math.PI); cn.translate(x, 2.8, z); kit.add('metal', cn, '#cfcfca'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strut(kit, 'metal', '#7a7e82', [x + a * 1.1, 0, z + b * 1.1], [x + a * 1.1, 4, z + b * 1.1], 0.15); }
    kit.base = new THREE.Matrix4();
    { const p = at(2070, -1, W2 + 70); col.addPolygon(boxPolyRot(p.x, -p.y, 9, 9, Math.atan2(p.q.ty, p.q.tx)), 8); }
    flat(1850, 2110, -1, W2 + 6, W2 + 90, '#bdb19a', 0.04); // piazzale di ghiaia
  }
  // torre dell'acqua a fungo (lontana, a est della rampa)
  {
    const { x, y } = at(1945, 1, W2 + 110);
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    const sh = new THREE.CylinderGeometry(1.8, 2.2, 24, 12); sh.translate(0, 12, 0); kit.add('matte', sh, '#c9c9c4');
    for (let yy = 3; yy < 24; yy += 3) kit.box('dark', '#7a7e82', -1.9, 1.9, yy, yy + 0.25, -1.9, 1.9);
    const tk = new THREE.CylinderGeometry(7.5, 2.4, 4, 24); tk.translate(0, 26, 0); kit.add('matte', tk, '#d9d9d4');
    const cp = new THREE.CylinderGeometry(7.6, 7.6, 1.4, 24); cp.translate(0, 28.7, 0); kit.add('matte', cp, '#cfcfca');
    kit.base = new THREE.Matrix4();
  }
  // testa del ponte: parapetti in cemento
  for (let s = chain.len - 26; s < chain.len - 1; s += 2) for (const sd of [-1, 1]) {
    kit.base = local(s + 1, sd, W2 + 0.9);
    kit.box('matte', '#bdb9b0', -1.0, 1.0, 0, 0.9, -0.2, 0.2); kit.box('matte', '#cfcbc2', -1.0, 1.0, 0.9, 1.0, -0.25, 0.25);
  }
  kit.base = new THREE.Matrix4();

  if (lines.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  }
  void rand;
}

// ---------------------------------------------------------------- strumenti comuni degli extra (vie ricostruite da Street View)
function streetHelpers({ kit, col, chain, W2, inBuilding, otherDist, tryTree, scene }) {
  const at = (s, sd, off) => { const q = chain.at(s); return { q, x: q.x + q.rx * sd * off, y: q.y + q.ry * sd * off }; };
  const facing = (s, sd, off, back) => { const { q, x, y } = at(s, sd, off); return [x, y, back ? q.tx : -q.tx, back ? q.ty : -q.ty]; };
  // terna locale: x lungo la via, +z verso l'esterno (lontano dalla carreggiata)
  const local = (s, sd, off, dx = 0) => { const q = chain.at(s); return new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx) + (sd < 0 ? Math.PI : 0)).setPosition(q.x + q.rx * sd * off + q.tx * dx, 0, -(q.y + q.ry * sd * off + q.ty * dx)); };
  const flat = (s0, s1, sd, r0, r1, color, y = 0.07) => {
    const pts = [];
    for (let s = s0; s <= s1 + 0.01; s += 2) { const q = chain.at(Math.min(s, s1)); pts.push([q.x + q.rx * sd * r0, q.y + q.ry * sd * r0]); }
    for (let s = s1; s >= s0 - 0.01; s -= 2) { const q = chain.at(Math.max(s, s0)); pts.push([q.x + q.rx * sd * r1, q.y + q.ry * sd * r1]); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const lines = [];
  const stall = (s, sd, r0, len) => {
    const q = chain.at(s), x = q.x + q.rx * sd * r0, y = q.y + q.ry * sd * r0, x2 = x + q.rx * sd * len, y2 = y + q.ry * sd * len, nx = q.tx * 0.05, ny = q.ty * 0.05;
    lines.push(x - nx, 0.09, -(y - ny), x + nx, 0.09, -(y + ny), x2 + nx, 0.09, -(y2 + ny), x - nx, 0.09, -(y - ny), x2 + nx, 0.09, -(y2 + ny), x2 - nx, 0.09, -(y2 - ny));
  };
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#d8d8d4', '#2f55a0'];
  let ci = 0;
  const car = (s, sd, off, perp) => {
    const { q, x, y } = at(s, sd, off);
    if (inBuilding(x, y)) return;
    const m = makeCarModel(carCols[ci++ % carCols.length]);
    const rot = perp ? Math.atan2(q.rx * sd, -q.ry * sd) : Math.atan2(q.tx, -q.ty);
    m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  };
  const lamp = (s, sd, off = W2 + 0.8) => {
    const { q, x, y } = at(s, sd, off);
    if (inBuilding(x, y) || otherDist(x, y) < 2 || roadDepth(x, y) > 0.1) return;
    streetLamp(kit, x, y, -q.rx * sd, -q.ry * sd); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9);
  };
  const tree = (s, sd, off, sp, H, w, c) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => addTree(sp, px, pz, H, { w, tint: leafTint(c, 0.66) })); };
  const done = () => {
    kit.base = new THREE.Matrix4();
    if (!lines.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  };
  return { at, facing, local, flat, stall, car, lamp, tree, done };
}
function trafficLight(kit, x, y, fx, fy) { // semaforo a tre luci rivolto verso (fx, fy) in dati: resta acceso solo il giallo
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(fx, -fy)).setPosition(x, 0, -y);
  kit.box('metal', '#5a5e62', -0.06, 0.06, 0, 3.6, -0.06, 0.06);
  kit.box('dark', '#1e1e1e', -0.17, 0.17, 2.4, 3.4, 0.06, 0.3);
  kit.box('dark', '#1e1e1e', -0.26, 0.26, 2.35, 3.45, 0.04, 0.06);
  for (const [c, yy] of [['#4a0e0a', 3.12], ['#f0b020', 2.9], ['#0e3018', 2.62]]) kit.disk('matte', c, 0, yy - 0.02, 0.1, 0.3, 0.33, 12);
  kit.base = new THREE.Matrix4();
}
function powerLine(kit, col, scene, P) { // P: [[x, z], ...] in mondo; tralicci allineati e conduttori con la catenaria
  const tips = P.map(([x, z], i) => {
    const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)];
    col.addPolygon(boxPolyRot(x, z, 2.6, 2.6, 0), 28);
    return pylon(kit, x, z, Math.atan2(bx - ax, bz - az));
  });
  const pts = [];
  for (let i = 1; i < tips.length; i++) for (let c = 0; c < 5; c++) {
    const A = tips[i - 1][c], B = tips[i][c], N = 30, sag = (t) => Math.sin(t * Math.PI) * 6;
    for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N; pts.push(A.x + (B.x - A.x) * t0, A.y + (B.y - A.y) * t0 - sag(t0), A.z + (B.z - A.z) * t0, A.x + (B.x - A.x) * t1, A.y + (B.y - A.y) * t1 - sag(t1), A.z + (B.z - A.z) * t1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a3a3a' })));
}

function meExtras(o) { // via Marconi est
  const { kit, col, pole, tryTree, inBuilding, planeMesh, chain, W2, otherDist, scene, cycleOff } = o;
  const { at, facing, local, flat, stall, car, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(6161), I = () => { kit.base = new THREE.Matrix4(); };
  const outR = (s) => { const co = cycleOff(chain.at(s), 1); return co ? co + 1.3 : W2 + 0.8; }; // oltre la ciclabile
  // lampioni sul lato della ciclabile; a due bracci davanti ai negozi
  for (let s = 8; s < chain.len - 5; s += 34) if (s < 236 || s > 300) lamp(s, 1, outR(s));
  for (let s = 246; s < 300; s += 24) { const { q, x, y } = at(s, 1, outR(s)); if (!inBuilding(x, y) && otherDist(x, y) > 2) { twinLamp(kit, x, y, q.tx, q.ty); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 9); } }
  pole(...facing(100, 1, outR(100), false), ['limit30']);

  // --- distributore (s 140-232, lato sud-est), rilievo Street View 2023: piazzale aperto dietro la striscia d'erba con le barriere,
  // due pensiline bianche col filo rosso e i pilastri rossi (quella grande verso la strada, la seconda più indietro verso via
  // Regia Postale), il totem rosso dei prezzi sull'angolo, i pali dei fari, l'autolavaggio giallo in fondo; il negozio è
  // l'edificio OSM 367675471 (meGasShop). Offset misurati dall'asse di via Marconi.
  flat(140, 226, 1, W2 + 2.2, 50, '#5e5b57', 0.05);
  flat(140, 226, 1, W2 + 0.3, W2 + 2.2, '#5f7a3a', 0.055); // striscia d'erba
  const canopy = (s, off, L, D, H, isl) => { // L lungo la strada, D in profondità
    const M = local(s, 1, off); kit.base = M;
    for (const z of isl) {
      kit.box('matte', '#c9c5bb', -L / 2 + 2, L / 2 - 2, 0, 0.18, z - 0.65, z + 0.65); // isola
      for (const x of [-L / 4, L / 4]) { // colonnine
        kit.box('matte', '#f2f2ee', x - 0.4, x + 0.4, 0.18, 1.95, z - 0.32, z + 0.32);
        kit.box('matte', '#d0303c', x - 0.41, x + 0.41, 1.55, 1.95, z - 0.33, z + 0.33);
        kit.box('glass', '#2a323a', x - 0.22, x + 0.22, 1.0, 1.4, z - 0.34, z + 0.34);
      }
      for (const x of [-L / 2 + 2.6, L / 2 - 2.6]) kit.box('matte', '#d0303c', x - 0.25, x + 0.25, 0.18, H, z - 0.25, z + 0.25); // pilastri
    }
    kit.box('matte', '#f4f4f0', -L / 2, L / 2, H, H + 0.85, -D / 2, D / 2);           // tettoia
    kit.box('matte', '#d0303c', -L / 2 - 0.02, L / 2 + 0.02, H + 0.5, H + 0.62, -D / 2 - 0.02, D / 2 + 0.02); // filo rosso
    kit.box('glass', '#eef0e6', -L / 2 + 1, L / 2 - 1, H - 0.03, H, -D / 2 + 1, D / 2 - 1); // plafoniere
    I();
    for (const z of isl) for (const x of [-L / 2 + 2.6, L / 2 - 2.6]) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 0.4, 0.4, 0), H); }
    for (const z of isl) { const p = new THREE.Vector3(0, 0, z).applyMatrix4(M), q = chain.at(s); col.addPolygon(boxPolyRot(p.x, p.z, L / 2 - 2, 0.55, Math.atan2(q.ty, q.tx)), 1.95); }
  };
  canopy(176, 10.5, 18, 9.5, 4.8, [-2.2, 2.2]);  // pensilina grande verso la strada
  canopy(159, 21, 14, 8, 4.6, [-1.8, 1.8]);       // seconda pensilina, più indietro
  { // totem rosso dei prezzi sull'angolo con via Regia Postale
    const TX = 5.5, TY = 5, T = local(145, 1, W2 + 3.2).premultiply(new THREE.Matrix4().makeTranslation(TX, 0, -TY)); kit.base = T; // spostato sul piazzale: lì davanti passa una strada
    kit.box('matte', '#d0303c', -0.25, 0.25, 0, 7.5, -0.9, 0.9);
    kit.box('matte', '#f4f4f0', -0.26, 0.26, 1.6, 5.2, -0.75, 0.75);
    for (let k = 0; k < 4; k++) kit.box('matte', '#1c1c1c', -0.27, 0.27, 1.9 + k * 0.75, 2.4 + k * 0.75, -0.6, 0.6); // pannelli prezzi
    I();
    for (const sx of [-1, 1]) for (const [t, yy, hh, bg, fg] of [['CARBURANTI', 6.6, 0.55, '#d0303c', '#f4f4f0'], ['SELF 24h', 1.0, 0.45, '#f4f4f0', '#d0303c']]) {
      const m = planeMesh(1.6, hh, textTex(t, { bg, fg, font: 'bold 70px Arial', w: 512, h: Math.round(512 * hh / 1.6) }));
      m.matrix.copy(T).multiply(new THREE.Matrix4().makeTranslation(sx * 0.27, yy, 0)).multiply(new THREE.Matrix4().makeRotationY(sx * Math.PI / 2)); scene.add(m);
    }
    const p = at(145, 1, W2 + 3.2); col.addPolygon(boxPolyRot(p.x + TX, -p.y - TY, 0.5, 1.8, Math.atan2(p.q.ty, p.q.tx)), 7.5);
  }
  { // autolavaggio giallo in fondo al piazzale: due portali a telaio con la tettoia
    const M = local(168, 1, 44); kit.base = M;
    for (const x of [-4.5, 4.5]) for (const z of [-3, 3]) kit.box('metal', '#e8c020', x - 0.15, x + 0.15, 0, 4.2, z - 0.15, z + 0.15);
    for (const x of [-4.5, 0, 4.5]) kit.box('metal', '#e8c020', x - 0.15, x + 0.15, 0, 4.2, -0.15, 0.15);
    kit.box('matte', '#e8c020', -4.8, 4.8, 4.2, 4.8, -3.3, 3.3);
    kit.box('matte', '#f2f2ee', -4.82, 4.82, 4.35, 4.65, -3.32, 3.32);
    for (const x of [-2.25, 2.25]) { kit.box('matte', '#2a5aa8', x - 1.4, x + 1.4, 2.9, 3.3, -0.4, 0.4); kit.box('matte', '#3a6ac0', x - 1.3, x - 1.0, 0.2, 2.9, -0.35, 0.35); kit.box('matte', '#3a6ac0', x + 1.0, x + 1.3, 0.2, 2.9, -0.35, 0.35); } // spazzole
    I();
    const lt = local(168, 1, 44); const m = planeMesh(4.0, 0.5, textTex('AUTOLAVAGGIO', { bg: '#e8c020', fg: '#2a2a28', font: 'bold 60px Arial', w: 512, h: 64 }));
    m.matrix.copy(lt).multiply(new THREE.Matrix4().makeTranslation(0, 4.5, -3.34)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); scene.add(m);
    for (const x of [-4.5, 4.5]) for (const z of [-3, 3]) { const p = new THREE.Vector3(x, 0, z).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 0.3, 0.3, 0), 4.2); }
  }
  for (const s of [168, 176, 184]) { // pali dei fari nella striscia d'erba
    kit.base = local(s, 1, W2 + 1.3);
    kit.box('metal', '#b8bab8', -0.09, 0.09, 0, 11, -0.09, 0.09);
    kit.box('metal', '#9a9c9a', -0.35, 0.35, 10.6, 11.0, -0.2, 0.35);
    I();
    const p = at(s, 1, W2 + 1.3); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.2, 0), 11);
  }
  for (const s of [152, 194, 206]) { const { x, y } = at(s, 1, W2 + 1.3); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 3.0, r: 1.2, cols: ['#5a8a34', '#6a9a3c'] })); } // alberelli
  car(181, 1, 21.5); car(164, 1, 14.5);
  // barriere a U rosse sul bordo della striscia d'erba, aperte agli ingressi
  for (let s = 140; s < 230; s += 2) {
    if ((s > 146 && s < 158) || (s > 188 && s < 200) || (s > 214 && s < 226)) continue;
    if ([-0.8, 0.8].some((d) => { const p = at(s + d, 1, W2 + 2.0); return o.otherDist(p.x, p.y) < 0.1; })) continue; // non sull'imbocco della laterale
    kit.base = local(s, 1, W2 + 2.0);
    for (const x of [-0.7, 0.7]) kit.box('metal', '#c8202a', x - 0.04, x + 0.04, 0, 0.9, -0.04, 0.04);
    kit.box('metal', '#c8202a', -0.74, 0.74, 0.86, 0.94, -0.04, 0.04); kit.box('matte', '#f2f2ee', -0.7, 0.7, 0.55, 0.62, -0.045, 0.045);
  }
  I();

  // --- villa del parco: siepe di lauro, cedro sul vialetto, muro in sassi sotto i cedri (lato nord-ovest)
  tree(142, -1, W2 + 12, 'cedar', 18, 1.1, '#2f4a2a');
  for (const s of [164, 178]) tree(s, -1, W2 + 7, 'cedar', 15 + r() * 3, 1.0, '#34502e');
  for (const [s, off] of [[20, 7], [48, 9], [76, 6]]) tree(s, 1, W2 + off, 'fir', 8 + r() * 3, 0.6, '#2f4a2a'); // conifere delle ville
  for (const s of [34, 88]) { const { x, y } = at(s, 1, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.6, r: 1.2, cols: ['#8a2c2a', '#9c3a30'] })); } // aceri rossi
  for (let s = 56; s < 70; s += 3) { const { x, y } = at(s, 1, W2 + 3.2); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.4, r: 1.0, cols: ['#6a8a4a', '#d88aa0'] })); } // oleandri
  // --- cantiere con la gru piccola (s 110-130)
  {
    const M = local(122, 1, W2 + 14), gc = '#e0a020', GH = 16, jib = 18, cj = 6, tw = 0.45;
    kit.base = M; kit.box('matte', '#9a968e', -1.1, 1.1, 0, 0.5, -1.1, 1.1); lattice(kit, gc, 1.1, 1.1, GH, 1.1, 0.05);
    kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, GH, 0)).multiply(new THREE.Matrix4().makeRotationY(2.4));
    kit.box('matte', '#e8e4da', -0.6, 0.6, 0.1, 1.5, -0.8, 0.4);
    for (const sz of [-tw, tw]) strut(kit, 'metal', gc, [-cj, 0.3, sz], [jib, 0.3, sz], 0.07);
    for (let x = -cj; x < jib - 0.01; x += 1.6) for (const sz of [-tw, tw]) strut(kit, 'metal', gc, [x, 0.3, sz], [x + 0.8, 1.2, 0], 0.04);
    strut(kit, 'metal', gc, [-cj, 1.2, 0], [jib, 1.2, 0], 0.05);
    kit.box('matte', '#a9a499', -cj, -cj + 2, -1.2, 0.3, -0.5, 0.5);
    strut(kit, 'metal', '#2a2a2a', [jib * 0.6, 0.3, 0], [jib * 0.6, -GH + 5, 0], 0.02);
    I();
    const p = new THREE.Vector3(0, 0, 0).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 1.1, 1.1, 0), GH);
  }

  // --- supermercato discount (s 236-300, lato nord-ovest): parcheggio, ricovero carrelli, bandiere
  flat(236, 300, -1, W2 + 1.8, W2 + 30, '#8f8b84');
  for (let s = 240; s < 296; s += 2.6) { stall(s, -1, W2 + 3, 5); stall(s, -1, W2 + 14, 5); }
  for (const s of [243, 248.2, 258.6, 279.4, 290]) car(s, -1, W2 + 5.4, true);
  for (const s of [245.6, 266.4, 271.6, 287.4]) car(s, -1, W2 + 16.4, true);
  {
    const M = local(284, -1, W2 + 24); kit.base = M;
    for (const x of [-3, 3]) for (const z of [-1, 1]) kit.box('metal', '#8d9298', x - 0.05, x + 0.05, 0, 2.3, z - 0.05, z + 0.05);
    kit.box('glass', '#c9d4da', -3.2, 3.2, 2.3, 2.4, -1.3, 1.3);
    for (let i = 0; i < 8; i++) kit.box('metal', '#9aa0a5', -2.6 + i * 0.6, -2.6 + i * 0.6 + 0.5, 0.2, 1.0, -0.4, 0.4);
    I(); const p = at(284, -1, W2 + 24); col.addPolygon(boxPolyRot(p.x, -p.y, 3.2, 1.2, Math.atan2(p.q.ty, p.q.tx)), 2.4);
  }
  for (const [s, c] of [[238, '#2a4fa0'], [241, '#c8202a'], [244, '#2a4fa0']]) {
    const { x, y } = at(s, -1, W2 + 2.4); if (inBuilding(x, y)) continue;
    kit.base = local(s, -1, W2 + 2.4); kit.box('metal', '#d9d9d4', -0.04, 0.04, 0, 6, -0.04, 0.04); kit.box('matte', c, 0.05, 0.75, 3.2, 5.8, -0.01, 0.01); I();
  }
  // --- concessionaria (s 300-330): auto in fila e totem blu
  flat(300, 332, -1, W2 + 1.8, W2 + 22, '#9a9690');
  for (let s = 303; s < 330; s += 3) car(s, -1, W2 + 4.5, true);
  for (let s = 305; s < 328; s += 3.4) car(s, -1, W2 + 11, true);
  {
    const T = local(301, -1, W2 + 2.2); kit.base = T; kit.box('matte', '#1d3f8a', -0.15, 0.15, 0, 5.5, -0.6, 0.6); I();
    for (const sx of [-1, 1]) { const m = planeMesh(1.1, 0.5, textTex('AUTO', { bg: '#1d3f8a', fg: '#f4f4f0', font: 'bold 80px Arial', w: 512, h: 232 })); m.matrix.copy(T).multiply(new THREE.Matrix4().makeTranslation(sx * 0.16, 4.8, 0)).multiply(new THREE.Matrix4().makeRotationY(sx * Math.PI / 2)); scene.add(m); }
    const p = at(301, -1, W2 + 2.2); col.addPolygon(boxPolyRot(p.x, -p.y, 0.2, 0.6, Math.atan2(p.q.ty, p.q.tx)), 5.5);
  }
  // --- condominio bianco e orti (s 340-405)
  for (const s of [350, 372]) tree(s, -1, W2 + 6, 'broad', 6, 0.8, '#4a7a34');
  flat(394, 406, -1, W2 + 2, W2 + 14, '#6a5444', 0.04);
  for (let s = 395; s < 405; s += 1.4) for (let k = 0; k < 6; k++) { const { x, y } = at(s, -1, W2 + 3 + k * 1.8); const g = new THREE.IcosahedronGeometry(0.28, 0); g.translate(x, 0.25, -y); kit.add('leaf', g, ['#5f8f3a', '#4a7a34'][k % 2]); }
  for (const [s, off] of [[352, 6], [380, 8], [398, 5]]) tree(s, 1, W2 + off, 'broad', 7 + r() * 2, 0.9, '#4a7a34');
  done();
}

function mbExtras(o) { // via Maglio, via Fratta, via Brenta
  const { kit, col, pole, tryTree, inBuilding, chain, W2, otherDist, scene } = o;
  const { at, facing, local, flat, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(7272), I = () => { kit.base = new THREE.Matrix4(); };
  const rot = (s) => { const q = chain.at(s); return Math.atan2(q.ty, q.tx); };

  piazzettaCavalleria(o);
  // lampioni nei tratti abitati
  for (const [s0, s1, sd] of [[76, 250, 1], [1090, 1240, 1], [1300, 1660, 1], [1870, 2200, -1]]) for (let s = s0; s < s1; s += 34) lamp(s, sd);
  // semafori pedonali (s 60) e all'incrocio della chiesa (s 1140)
  for (const s of [60, 1140]) for (const sd of [-1, 1]) {
    const { q, x, y } = at(s - sd * 4, sd, W2 + 0.9);
    if (inBuilding(x, y) || otherDist(x, y) < 1.5) continue;
    trafficLight(kit, x, y, -q.tx * sd, -q.ty * sd); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3.6);
  }
  pole(...facing(96, -1, W2 + 1.0, true), ['giveWay']);
  pole(...facing(300, 1, W2 + 1.0, false), ['limit50']);
  pole(...facing(1296, 1, W2 + 1.0, false), ['limit50']);
  pole(...facing(1230, -1, W2 + 1.0, true), ['limit50']);
  for (const s of [672, 684, 696]) pole(...facing(s, -1, W2 + 1.1, true), ['chevron'], 0.55);
  // palma della casa rustica in vendita e ulivo della casa con la scala (s 100-180)
  { const { x, y } = at(104, 1, W2 + 6); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5)); }
  { const { x, y } = at(168, 1, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a', '#8a9a76'] })); }
  tree(84, -1, W2 + 3, 'fir', 9, 0.5, '#2f4a2a');

  // --- roggia lungo il campo di colza e ponticello (s 200-272)
  flat(200, 256, -1, W2 + 2.2, W2 + 4.4, '#3e4e46', 0.03);
  flat(204, 256, -1, W2 + 5.4, W2 + 34, '#d4c440', 0.035);
  for (let s = 254; s < 272; s += 2) for (const sd of [-1, 1]) {
    kit.base = local(s + 1, sd, W2 + 0.7);
    kit.box('matte', '#bdb9b0', -1.0, 1.0, 0, 0.85, -0.18, 0.18); kit.box('matte', '#cfcbc2', -1.0, 1.0, 0.85, 0.95, -0.22, 0.22);
  }
  I();
  for (const sd of [-1, 1]) { const p = at(263, sd, W2 + 0.7); col.addPolygon(boxPolyRot(p.x, -p.y, 9, 0.25, rot(263)), 1); }

  // --- filare di pioppi cipressini lungo la capezzagna (s 360-445, lato sud-ovest)
  flat(358, 446, -1, W2 + 5, W2 + 7.5, '#b8ae9c', 0.04);
  for (let s = 362; s < 444; s += 5.5) tree(s, -1, W2 + 9, 'aspen', 15 + r() * 3, 0.28, '#5f8f3a');
  // muro di contenimento del campo rialzato (s 400-500, lato nord-est)
  const crossed = (s) => [1.6, 4, 6.5, 8.6].some((d) => { const p = at(s, 1, W2 + d); return roadDepth(p.x, p.y) > -0.6; }); // varco dove una laterale taglia il campo
  for (let s = 400; s < 500; s += 1) {
    if (crossed(s + 0.5)) continue;
    kit.base = local(s + 0.5, 1, W2 + 1.6);
    kit.box('matte', '#b9b5ac', -0.52, 0.52, 0, 1.05, -0.15, 0.15);
    kit.box('leaf', ['#5f8f3a', '#6a9a44'][s % 2], -0.52, 0.52, 0, 1.0, 0.15, 7);
  }
  I();
  for (let s = 400; s < 500; s += 2) { if (crossed(s + 0.5) || crossed(s + 1.5)) continue; const p = at(s + 1, 1, W2 + 4.8); col.addPolygon(boxPolyRot(p.x, -p.y, 1.1, 3.4, rot(s + 1)), 1.05); }
  for (const [s, off] of [[372, 6], [384, 7], [520, 6]]) { const { x, y } = at(s, 1, W2 + off); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 4.5 + r() * 2)); }
  // casa colonica rosa: platano capitozzato e campo arato (s 590-640)
  tree(604, 1, W2 + 5, 'dead', 6, 0.7, '#5a5040');
  flat(612, 642, 1, W2 + 3, W2 + 40, '#7a5e48', 0.035);
  // cipressi dell'oratorio (s 700)
  for (const dx of [-7, 7]) { const { x, y } = at(702 + dx, -1, W2 + 12); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 9)); }
  // --- camion con la gru arancione parcheggiato (s 722)
  {
    const M = local(722, 1, W2 + 5); kit.base = M;
    kit.box('matte', '#e0701a', 3.2, 5.6, 0.9, 3.4, -1.2, 1.2); kit.box('glass', '#2a323a', 5.6, 5.62, 2.2, 3.2, -1.0, 1.0);
    kit.box('dark', '#2a2a2a', -4.2, 5.6, 0.7, 1.0, -1.1, 1.1); kit.box('matte', '#d8d2c4', -4.2, 2.0, 1.0, 1.5, -1.2, 1.2);
    kit.box('matte', '#e0701a', 2.0, 3.0, 1.0, 3.0, -0.6, 0.6); strut(kit, 'metal', '#e0701a', [2.5, 3.0, 0], [-3.8, 2.4, 0], 0.4);
    for (const x of [-3, -1.6, 4.4]) for (const z of [-1.1, 1.1]) kit.disk('dark', '#1e1e1e', x, 0.5, 0.5, z - 0.15, z + 0.15, 14);
    I(); const p = at(722, 1, W2 + 5); col.addPolygon(boxPolyRot(p.x, -p.y, 5, 1.3, rot(722)), 3.4);
  }
  // --- tralicci dell'alta tensione che attraversano la via (s 690-770 e s 1790-1850)
  for (const [[sa, da, oa], [sb, db, ob]] of [[[690, 1, 28], [770, -1, 45]], [[1790, -1, 45], [1850, 1, 50]]]) {
    const A = at(sa, da, W2 + oa), Bp = at(sb, db, W2 + ob), dx = Bp.x - A.x, dy = Bp.y - A.y;
    const P = [[A.x - dx, A.y - dy], [A.x, A.y], [Bp.x, Bp.y], [Bp.x + dx, Bp.y + dy]].filter(([x, y]) => !inBuilding(x, y) && otherDist(x, y) > 4);
    powerLine(kit, col, scene, P.map(([x, y]) => [x, -y]));
  }

  // --- marmista (s 810-848, lato sud-ovest): statue, angeli, fontane e lastre nel piazzale
  flat(810, 848, -1, W2 + 1.6, W2 + 20, '#cfc9bc', 0.04);
  const yard = [[813, 3.5, 'statue'], [817, 7, 'angel'], [821, 3.5, 'fountain'], [826, 9, 'statue'], [830, 3.5, 'slabs'], [835, 6, 'angel'], [839, 3.5, 'fountain'], [844, 8, 'statue'], [818, 12, 'slabs'], [833, 13, 'slabs'], [824, 15, 'angel'], [841, 14, 'statue']];
  for (const [s, off, k] of yard) {
    const { x, y } = at(s, -1, W2 + off); if (inBuilding(x, y) || roadDepth(x, y) > -0.8) continue;
    kit.base = local(s, -1, W2 + off).multiply(new THREE.Matrix4().makeRotationY(Math.PI + (r() - 0.5) * 0.8));
    if (k === 'statue' || k === 'angel') {
      statue(kit, 0, 0, 0, 0.85 + r() * 0.3);
      if (k === 'angel') for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(0.06, 1.1, 0.55); g.rotateZ(sx * 0.35); g.translate(sx * 0.3, 1.9, -0.3); kit.add('matte', g, '#e9e5db'); }
    } else if (k === 'fountain') {
      const b0 = new THREE.CylinderGeometry(1.1, 0.95, 0.55, 20); b0.translate(0, 0.28, 0); kit.add('matte', b0, '#e2ded4');
      const w = new THREE.CylinderGeometry(0.98, 0.98, 0.02, 20); w.translate(0, 0.5, 0); kit.add('glass', w, '#4a5a58');
      const c = new THREE.CylinderGeometry(0.12, 0.16, 1.2, 10); c.translate(0, 1.0, 0); kit.add('matte', c, '#e9e5db');
      const b1 = new THREE.CylinderGeometry(0.5, 0.2, 0.25, 16); b1.translate(0, 1.6, 0); kit.add('matte', b1, '#e9e5db');
      const t = new THREE.SphereGeometry(0.14, 10, 8); t.translate(0, 1.85, 0); kit.add('matte', t, '#e9e5db');
    } else {
      for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(1.3, 2.0, 0.07); g.rotateX(-0.14); g.translate(0, 1.0, i * 0.14); kit.add('matte', g, ['#f2f0ea', '#d9d4cc', '#b9b4ac', '#e8e2d8'][i]); }
      kit.box('dark', '#5a4a3a', -0.8, 0.8, 0, 0.12, -0.3, 0.7);
    }
    I(); col.addPolygon(boxPolyRot(x, -y, 0.7, 0.7, 0), 2);
  }

  // --- via Fratta: campo arato col filare, topiaria conica all'incrocio della chiesa
  flat(1018, 1062, 1, W2 + 3, W2 + 40, '#7a5e48', 0.035);
  for (let s = 1020; s < 1062; s += 7) tree(s, 1, W2 + 42, 'broad', 9 + r() * 2, 1.0, '#5a8a3a');
  tree(1137, 1, W2 + 3.2, 'fir', 4.5, 0.9, '#3e6a30');
  // --- cavalcavia sulla statale (s 1244-1282): parapetti in cemento e barriere antirumore trasparenti
  for (let s = 1244; s < 1282; s += 2) for (const sd of [-1, 1]) {
    const { x, y } = at(s + 1, sd, W2 + 0.7); if (otherDist(x, y) < 1.5) continue;
    kit.base = local(s + 1, sd, W2 + 0.7);
    kit.box('matte', '#bdb9b0', -1.0, 1.0, 0, 0.9, -0.18, 0.18);
    kit.box('metal', '#8d9298', -1.0, 1.0, 0.9, 1.0, -0.06, 0.06);
    for (const yy of [1.0, 1.85, 2.7]) kit.box('metal', '#8d9298', -1.0, 1.0, yy, yy + 0.06, -0.04, 0.04); // telai dei pannelli trasparenti
    kit.box('metal', '#8d9298', -1.0, 1.0, 3.2, 3.3, -0.05, 0.05);
    kit.box('metal', '#6a6e72', 0.92, 1.0, 0.9, 3.3, -0.07, 0.07);
    if ((s / 2) % 5 === 1) kit.box('dark', ['#2a2a2a', '#3a5aa8', '#c8202a'][Math.floor(r() * 3)], -0.6 + r() * 0.4, 0.5, 1.4, 1.8 + r() * 0.4, -0.05, -0.04); // scritte a spray sui telai
    I(); col.addPolygon(boxPolyRot(x, -y, 1.0, 0.22, rot(s + 1)), 3.2);
  }
  I();
  // fotinie enormi e platani capitozzati (s 1300-1400)
  for (const [s, off] of [[1362, 7], [1376, 9], [1388, 6], [1966, 6], [1978, 9], [2008, 5]]) tree(s, s > 1900 ? -1 : 1, W2 + off, 'dead', 5.5, 0.6, '#5a5040');
  for (let s = 1402; s < 1420; s += 5) tree(s, -1, W2 + 6 + r() * 4, 'broad', 9 + r() * 3, 1.0, '#4a7a34');
  // cortile del capannone: piazzale, trattore, big bag (s 1530-1600, lato sud-ovest)
  flat(1532, 1600, -1, W2 + 2, W2 + 38, '#a9a59c', 0.04);
  {
    const M = local(1548, -1, W2 + 14).multiply(new THREE.Matrix4().makeRotationY(0.6)); kit.base = M;
    kit.box('matte', '#2f6a3a', -1.2, 1.4, 0.8, 1.8, -0.7, 0.7); kit.box('matte', '#2f6a3a', -0.6, 0.8, 1.8, 3.0, -0.6, 0.6); kit.box('glass', '#2a323a', -0.62, 0.82, 2.0, 2.9, -0.62, 0.62);
    for (const [x, rr] of [[-1.0, 0.85], [1.4, 0.5]]) for (const z of [-0.9, 0.9]) kit.disk('dark', '#1e1e1e', x, rr, rr, z - 0.2, z + 0.2, 14);
    kit.box('metal', '#c9a020', -4.2, -1.6, 0.4, 0.7, -1.2, 1.2); // erpice
    I(); const p = new THREE.Vector3().applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 2.4, 1.4, 0), 3);
    for (let i = 0; i < 6; i++) { const { x, y } = at(1570 + (i % 3) * 1.5, -1, W2 + 6 + Math.floor(i / 3) * 1.5); if (inBuilding(x, y)) continue; const g = new THREE.BoxGeometry(1.1, 1.2, 1.1); g.translate(x, 0.6, -y); kit.add('matte', g, '#f2f2ee'); }
  }
  // campi aperti: grano giovane, campi arati, filari (s 1660-1850)
  flat(1662, 1788, 1, W2 + 3, W2 + 70, '#5c8436', 0.035);
  flat(1692, 1790, -1, W2 + 3, W2 + 50, '#6e8a44', 0.035);
  flat(1792, 1850, -1, W2 + 3, W2 + 60, '#7a5e48', 0.035);
  flat(1806, 1848, 1, W2 + 3, W2 + 22, '#7a5e48', 0.035);
  for (let s = 1806; s < 1850; s += 4) tree(s, 1, W2 + 25, 'aspen', 12 + r() * 3, 0.45, '#6a9a44');
  for (const [s, off] of [[1728, 6], [1758, 8]]) tree(s, -1, W2 + off, 'broad', 6, 0.7, '#7a9a48');
  // palme del cortile e della casa con il cortile (s 1790, s 1906-1918)
  for (const [s, sd, off] of [[1790, 1, 5], [1906, 1, 10], [1912, 1, 12], [1918, 1, 10], [1944, 1, 6], [2062, -1, 6]]) { const { x, y } = at(s, sd, W2 + off); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2)); }
  // --- capitello rosa all'incrocio (s 1972, lato nord-est)
  {
    const s = 1972, M = local(s, 1, W2 + 3.4), wall = '#e8a894';
    kit.base = M;
    kit.box('plaster', wall, -1.2, 1.2, 0, 3.0, -1.2, 1.4);
    kit.box('matte', '#efe0c8', -1.32, 1.32, 3.0, 3.15, -1.32, 1.52);
    kit.prism('plaster', wall, [[-1.3, 3.15], [1.3, 3.15], [0, 3.9]], -1.32, 1.52);
    for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(1.55, 0.08, 3.1); g.rotateZ(sx * -0.52); g.translate(sx * 0.66, 3.55, 0.1); kit.add('roof', g, '#8f5a46'); }
    for (const x of [-1.05, 1.05]) kit.box('matte', '#e9c86a', x - 0.15, x + 0.15, 0, 3.0, -1.26, -1.18);
    kit.box('dark', '#3a2e26', -0.55, 0.55, 0, 1.9, -1.22, -1.19);
    archBay(kit, 'matte', '#efe0c8', -0.65, 0.65, 1.9, 2.55, -1.24, -1.18);
    railing(kit, -0.5, 0.5, 0.05, -1.27, 1.75, 0.12, '#2a2a28');
    kit.disk('matte', '#e9c86a', 0, 3.45, 0.22, -1.34, -1.3, 16); // tondo con l'immagine sacra
    const v = new THREE.CylinderGeometry(0.1, 0.07, 0.25, 8); v.translate(-0.8, 0.12, -1.45); kit.add('matte', v, '#b85a3a');
    const f = new THREE.IcosahedronGeometry(0.15, 0); f.translate(-0.8, 0.32, -1.45); kit.add('leaf', f, '#d8d0a0');
    I(); const p = at(s, 1, W2 + 3.4); col.addPolygon(boxPolyRot(p.x, -p.y, 1.3, 1.4, rot(s)), 3.9);
  }
  // ulivi e giardino incolto (s 2000-2060)
  for (const [s, off] of [[2002, 4], [2010, 6]]) { const { x, y } = at(s, 1, W2 + off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.3, cols: ['#7d8f6a', '#8a9a76'] })); }
  for (let s = 2030; s < 2070; s += 6) tree(s, 1, W2 + 5 + r() * 6, r() < 0.5 ? 'dead' : 'broad', 5 + r() * 3, 0.7, '#6a8a44');
  // --- stazione di pompaggio recintata nel campo (s 2180, lato nord-est)
  {
    const M = local(2180, 1, W2 + 3); kit.base = M;
    kit.box('matte', '#c9c5bb', -4, 4, 0, 0.3, 0.5, 9);
    kit.box('matte', '#e8e8e4', 1.5, 2.6, 0.3, 1.9, 6.5, 7.3); kit.box('dark', '#8a8f94', 1.6, 2.5, 0.6, 1.7, 6.49, 6.5);
    for (const [x, z] of [[-1.5, 3.5], [0.5, 3]]) kit.box('metal', '#5a6a74', x - 0.5, x + 0.5, 0.3, 0.36, z - 0.4, z + 0.4);
    for (const z of [0.5, 9]) { for (const yy of [0.8, 1.4, 2.0]) kit.box('metal', '#8d9298', -4, 4, yy, yy + 0.025, z - 0.012, z + 0.012); for (let x = -4; x <= 4; x += 2) kit.box('metal', '#8d9298', x - 0.03, x + 0.03, 0.3, 2.1, z - 0.03, z + 0.03); }
    for (const x of [-4, 4]) { for (const yy of [0.8, 1.4, 2.0]) kit.box('metal', '#8d9298', x - 0.012, x + 0.012, yy, yy + 0.025, 0.5, 9); for (let z = 0.5; z < 9; z += 2.1) kit.box('metal', '#8d9298', x - 0.03, x + 0.03, 0.3, 2.1, z - 0.03, z + 0.03); }
    I(); const p = new THREE.Vector3(0, 0, 4.75).applyMatrix4(M); col.addPolygon(boxPolyRot(p.x, p.z, 4, 4.3, rot(2180)), 2.1);
  }
  // --- ponticello sulla roggia (s 2448) e bosco verso il Brenta
  for (let s = 2438; s < 2458; s += 2) for (const sd of [-1, 1]) {
    kit.base = local(s + 1, sd, W2 + 0.7);
    kit.box('matte', '#b4b0a6', -1.0, 1.0, 0, 0.85, -0.18, 0.18); kit.box('matte', '#c6c2b8', -1.0, 1.0, 0.85, 0.95, -0.22, 0.22);
  }
  I();
  for (const sd of [-1, 1]) { const p = at(2448, sd, W2 + 0.7); col.addPolygon(boxPolyRot(p.x, -p.y, 10, 0.25, rot(2448)), 1); }
  for (let s = 2360; s < chain.len - 4; s += 6) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
    if (s > 2436 && s < 2460) continue;
    tree(s + r() * 4, sd, W2 + 5 + k * 7 + r() * 3, r() < 0.2 ? 'aspen' : 'broad', 9 + r() * 7, 0.9 + r() * 0.3, ['#4a7a34', '#5a8a3a', '#3e6a2e'][k]);
  }
  done();
}

function vbExtras(o) { // via Brenta, ramo residenziale
  const { kit, tryTree } = o;
  const { at, lamp, tree, flat, done } = streetHelpers(o);
  const r = mulberry(8383);
  for (let s = 12; s < o.chain.len - 5; s += 40) lamp(s, -1);
  flat(10, 120, 1, o.W2 + 3, o.W2 + 50, '#5c8436', 0.035);
  for (const [s, off] of [[30, 6], [64, 5]]) { const { x, y } = at(s, -1, o.W2 + off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2.4, r: 1.4 })); }
  for (let s = 140; s < o.chain.len - 10; s += 16) tree(s, 1, o.W2 + 8 + r() * 6, 'broad', 7 + r() * 3, 0.9, '#5a8a3a');
  done();
}

function chiesaExtras(o) { // via Chiesa oltre il centro (rilievo Street View): serra in rovina, capannoni dismessi, giardini
  const { kit, col, pole, tryTree, inBuilding, chain, W2, rand } = o;
  const { at, facing, local, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(4848), I = () => { kit.base = new THREE.Matrix4(); };
  const rot = (s) => { const q = chain.at(s); return Math.atan2(q.ty, q.tx); };
  const free = (s, sd, offs) => offs.every((off) => { const { x, y } = at(s, sd, off); return !inBuilding(x, y); });
  // lampioni oltre il centro
  for (let s = 470; s < chain.len - 5; s += 36) lamp(s, -1);
  // serra in rovina: telaio in ferro senza vetri (L, s 140)
  if (free(140, -1, [W2 + 10, W2 + 17])) {
    kit.base = local(140, -1, W2 + 10);
    for (let x = -6; x <= 6.01; x += 2) {
      for (const z of [0, 7]) kit.box('metal', '#5a4a3e', x - 0.04, x + 0.04, 0, 2.4, z - 0.04, z + 0.04);
      const g = new THREE.BoxGeometry(0.06, 0.06, 4.2); g.rotateX(0.55); g.translate(x, 3.3, 1.75); kit.add('metal', g, '#5a4a3e');
      const g2 = new THREE.BoxGeometry(0.06, 0.06, 4.2); g2.rotateX(-0.55); g2.translate(x, 3.3, 5.25); kit.add('metal', g2, '#5a4a3e');
    }
    for (const z of [0, 7]) kit.box('metal', '#5a4a3e', -6, 6, 2.36, 2.44, z - 0.04, z + 0.04);
    kit.box('metal', '#5a4a3e', -6, 6, 4.4, 4.48, 3.46, 3.54);
    for (let k = 0; k < 5; k++) { const x = -5 + r() * 10; kit.box('glass', '#c8d0cc', x, x + 0.9, 0.6 + r(), 1.4 + r(), -0.01, 0.01); } // vetri superstiti
    for (let k = 0; k < 14; k++) { const b = new THREE.IcosahedronGeometry(0.4 + r() * 0.5, 0); b.scale(1, 0.7, 1); b.translate(-5.5 + r() * 11, 0.3, r() * 7); kit.add('leaf', b, ['#6a8a3a', '#7d9a46', '#5a7a32'][k % 3]); }
    I(); const { x, y } = at(140, -1, W2 + 13.5); col.addPolygon(boxPolyRot(x, -y, 6, 3.6, rot(140)), 3);
  }
  // muro diroccato coperto d'edera con due porte di legno (L, s 234-248)
  {
    kit.base = local(241, -1, W2 + 1.0);
    kit.box('brick', '#ffffff', -7, 7, 0, 2.6, 0, 0.35);
    for (let x = -7; x < 7; x += 1.4) kit.box('plaster', '#cbbfa8', x, x + 0.6 + r() * 0.7, 0.3 + r() * 0.8, 1.2 + r() * 1.3, 0.35, 0.37);
    for (const x of [-3.5, 3.0]) kit.box('matte', '#6a4a30', x - 0.7, x + 0.7, 0, 2.2, 0.35, 0.4);
    for (const [a, b] of [[-7, -4.4], [-2.6, 2], [4, 7]]) hedgeBox(kit, a, b, 1.6, 2.9, -0.1, 0.5, 'ivy', { dens: 0.8 });
    I(); const { x, y } = at(241, -1, W2 + 1.2); col.addPolygon(boxPolyRot(x, -y, 7, 0.3, rot(241)), 2.6);
  }
  // alberi dei giardini (foto)
  for (const s of [420, 478]) tree(s, -1, W2 + 6, 'broad', 6.5, 1.0, '#2f4a26');             // magnolie
  { const { x, y } = at(398, -1, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.2, cols: ['#8a2c2a', '#9c3a30', '#7a2626'] })); } // acero giapponese
  for (const [s, sd] of [[404, -1], [402, 1], [242, 1]]) { const { x, y } = at(s, sd, W2 + 4.5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2)); }
  for (const [s, sd] of [[398, 1], [236, 1]]) { const { x, y } = at(s, sd, W2 + 4); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 2, r: 1.2, cols: ['#7d8f6a', '#8a9a76'] })); } // ulivi
  { const { x, y } = at(518, -1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 11)); }
  // capannoni dismessi dietro la siepe incolta (L, s 570-625): volta a botte e shed a dente di sega
  for (const [s, kind] of [[582, 'barrel'], [612, 'saw']]) {
    if (!free(s, -1, [W2 + 18, W2 + 32]) || !free(s - 10, -1, [W2 + 18, W2 + 32]) || !free(s + 10, -1, [W2 + 18, W2 + 32])) continue;
    kit.base = local(s, -1, W2 + 18);
    const Hw = 5.2;
    kit.box('plaster', '#c9c2b2', -11, 11, 0, Hw, 0, 13);
    for (let k = 0; k < 9; k++) { const x = -10 + r() * 19; kit.box('brick', '#ffffff', x, x + 0.8 + r() * 1.4, 0.4 + r() * 3, 1.2 + r() * 3.6, -0.02, 0); }
    for (let x = -9; x < 9; x += 3.6) { kit.box('dark', '#2a2a28', x, x + 2.2, 2.6, 4.2, -0.03, 0); for (let xx = x + 0.3; xx < x + 2.2; xx += 0.36) kit.box('metal', '#6a5a4a', xx, xx + 0.03, 2.6, 4.2, -0.06, -0.03); }
    kit.box('matte', '#6a5a4a', -2, 2, 0, 3.6, -0.06, 0);
    if (kind === 'barrel') {
      const g = new THREE.CylinderGeometry(6.5, 6.5, 22.4, 20, 1, true, -Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.4, 1); g.translate(0, Hw, 6.5); kit.add('roof', g, '#7a7670');
      for (const xx of [-11.05, 11.05]) { const h = new THREE.CircleGeometry(6.5, 20, 0, Math.PI); h.rotateY(Math.PI / 2); h.scale(1, 0.4, 1); h.translate(xx, Hw, 6.5); kit.add('plaster', h, '#c9c2b2'); }
    } else {
      for (let z = 0; z < 13; z += 3.25) {
        const len = Math.hypot(3.25, 2.1), g = new THREE.BoxGeometry(22, 0.1, len); g.rotateX(-Math.atan2(2.1, 3.25)); g.translate(0, Hw + 1.05, z + 1.625); kit.add('roof', g, '#6a6660');
        kit.box('dark', '#3a4248', -11, 11, Hw, Hw + 2.1, z + 3.2, z + 3.25);
      }
    }
    I();
    const { x, y } = at(s, -1, W2 + 24.5); col.addPolygon(boxPolyRot(x, -y, 11, 6.5, rot(s)), Hw + 2);
  }
  // specchio, albero capitozzato e segnali in fondo alla via
  { const [x, y, fx, fy] = facing(640, 1, W2 + 0.9, false); convexMirror(kit, x, y, fx, fy); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3.3); }
  tree(684, 1, W2 + 3, 'dead', 6, 0.7, '#5a7a3a');
  pole(...facing(688, 1, W2 + 1.0, false), ['giveWay', 'noEntry']);
  done(); I();
}
function manzoniExtras(o) { // via Manzoni (rilievo Street View)
  const { kit, col, tryTree, W2 } = o;
  const { at, facing, local, lamp, done } = streetHelpers(o);
  const r = mulberry(5151);
  { const [x, y, fx, fy] = facing(2, -1, W2 + 0.9, false); convexMirror(kit, x, y, fx, fy); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3.3); }
  { const { x, y } = at(4, 1, W2 + 3.5); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.8, r: 1.1, cols: ['#8a2c2a', '#9c3a30', '#7a2626'] })); }
  for (const s of [20, 60, 100]) { const { x, y } = at(s, 1, W2 + 4.5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2.5)); }
  for (let s = 14; s < o.chain.len - 6; s += 34) lamp(s, -1);
  const { chain, inBuilding } = o;
  const rot = (s) => { const q = chain.at(s); return Math.atan2(q.ty, q.tx); };
  // casa recente non mappata (s 155-167, ovest): grigia, due piani, terrazzi lunghi, garage bianco
  {
    const s0 = 161, off = W2 + 3.2, free = [-6.5, 0, 6.5].every((dx) => [off + 0.5, off + 9].every((d) => { const q = chain.at(s0 + dx), x = q.x - q.rx * d, y = q.y - q.ry * d; return !inBuilding(x, y); }));
    if (free) {
      kit.base = local(s0, -1, off);
      kit.box('plaster', '#c2c6c6', -6, 6, 0, 6.2, 0, 9);
      kit.box('matte', '#d8dbdb', -6.4, 6.4, 6.2, 6.5, -0.6, 9.4);
      kit.box('matte', '#d8dbdb', -6.2, 6.2, 2.9, 3.1, -1.6, 0);              // soletta dei terrazzi
      railing(kit, -6.1, -0.4, 3.1, -1.5, 1.0, 0.13, '#3a3a38'); railing(kit, 0.4, 6.1, 3.1, -1.5, 1.0, 0.13, '#3a3a38');
      kit.box('plaster', '#aeb2b2', -0.4, 0.4, 0, 6.2, -1.6, 0);               // setto centrale
      for (const x of [-4.2, 2.4]) { kit.box('glass', '#3a4650', x - 1.1, x + 1.1, 3.1, 5.4, -0.03, 0.01); kit.box('matte', '#2a2a2a', x - 1.15, x + 1.15, 5.4, 5.5, -0.05, 0.01); }
      kit.box('glass', '#3a4650', -4.6, -2.4, 1.0, 1.9, -0.03, 0.01);
      kit.box('matte', '#f4f4f0', 2.2, 5.0, 0, 2.4, -0.04, 0.01);               // garage
      kit.box('matte', '#4a4e52', -1.5, -0.7, 0, 2.3, -0.04, 0.01);             // portoncino
      kit.base = new THREE.Matrix4();
      const q = chain.at(s0), x = q.x - q.rx * (off + 4.5), y = q.y - q.ry * (off + 4.5);
      col.addPolygon(boxPolyRot(x, -y, 6.1, 4.6, rot(s0)), 6.5);
    }
  }
  // asfalto chiaro e consumato, rattoppato (Street View): sovrapposto alla carreggiata
  {
    const pts = [];
    for (let s = 3; s <= chain.len; s += 2) { const q = chain.at(Math.min(s, chain.len)); pts.push([q.x + q.rx * W2, q.y + q.ry * W2]); }
    for (let s = chain.len; s >= 3; s -= 2) { const q = chain.at(Math.max(s, 3)); pts.push([q.x - q.rx * W2, q.y - q.ry * W2]); }
    const sg = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); sg.rotateX(-Math.PI / 2); sg.translate(0, 0.1, 0);
    const m = new THREE.Mesh(sg, asRoad(new THREE.MeshStandardMaterial({ color: '#918e88', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), 'tar'));
    m.receiveShadow = true; o.scene.add(m);
  }
  // fondo chiuso: muretto e rete verde da un lato all'altro, con il cancello grigio del lotto (Street View s 160, avanti)
  {
    const sE = chain.len - 0.8, q = chain.at(sE);
    kit.base = new THREE.Matrix4().makeRotationY(rot(sE)).setPosition(q.x, 0, -q.y);
    for (let z = -15; z < 15; z += 1) {
      const x = q.x + q.rx * (z + 0.5), y = q.y + q.ry * (z + 0.5);
      if (inBuilding(x, y)) continue;
      kit.box('matte', '#c9c5bb', -0.13, 0.13, 0, 0.55, z, z + 1);
      if (Math.abs(z + 0.5) < W2) { kit.box('matte', '#8a8e90', -0.03, 0.03, 0.55, 1.7, z, z + 1); continue; } // cancello in lamiera
      for (let yy = 0.6; yy < 1.8; yy += 0.15) kit.box('matte', '#3f6a48', -0.008, 0.008, yy, yy + 0.016, z, z + 1); // rete a maglie
      for (let zz = z; zz < z + 1; zz += 0.15) kit.box('matte', '#3f6a48', -0.008, 0.008, 0.55, 1.8, zz, zz + 0.016);
      kit.box('matte', '#3f6a48', -0.02, 0.02, 1.78, 1.82, z, z + 1);
      if (z % 2 === 0) kit.box('dark', '#2e4a34', -0.03, 0.03, 0, 1.85, z - 0.03, z + 0.03);
    }
    hedgeBox(kit, 0.5, 1.4, 0, 2.2, -14, -W2 - 0.5, 'laurel', { ends: [true, true] }); // siepe dietro la rete
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(q.x, -q.y, 0.35, 15, rot(sE)), 3.5);
  }
  done();
}
function verdiSV(o) { // via Verdi, aggiunte dal rilievo Street View: croce di legno vicino al cedro, specchio all'imbocco
  const { kit, col, W2 } = o;
  const { at, facing, local, done } = streetHelpers(o);
  { const [x, y, fx, fy] = facing(4, 1, W2 + 0.9, false); convexMirror(kit, x, y, fx, fy); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 3.3); }
  {
    kit.base = local(240, -1, W2 + 2.2);
    kit.box('matte', '#d0cbc0', -0.5, 0.5, 0, 0.4, -0.5, 0.5);
    kit.box('matte', '#5a3e28', -0.09, 0.09, 0.4, 3.6, -0.09, 0.09);
    kit.box('matte', '#5a3e28', -0.7, 0.7, 2.7, 2.88, -0.09, 0.09);
    const { x, y } = at(240, -1, W2 + 2.2); col.addPolygon(boxPolyRot(x, -y, 0.5, 0.5, 0), 3.6);
  }
  done();
}

function combattentiExtras(o) { // via Combattenti: anello a U a sud di via Chiesa (rilievo Street View 2025)
  const { kit, tryTree, pole, W2 } = o;
  const { at, facing, lamp, tree, done } = streetHelpers(o);
  const r = mulberry(7101);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  for (const [s, off] of [[45, 5], [53, 6], [122, 5], [271, 6]]) { const { x, y } = at(s, -1, W2 + off); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2)); }
  blob(92, -1, W2 + 6, { h: 2.6, r: 1.6, cols: ['#7a2424', '#8a2c2a', '#6a1e1e'] });     // acero rosso
  blob(93, 1, W2 + 6, { h: 3.2, r: 2.0, cols: ['#7d8a64', '#8a9670', '#6e7a58'] });      // ulivo
  blob(220, -1, W2 + 5, { h: 2.4, r: 1.4, cols: ['#7d8a64', '#8a9670'] });
  { const { x, y } = at(262, -1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 11)); } // abete
  for (const s of [222, 232, 244]) tree(s, 1, W2 + 9 + r() * 5, 'broad', 8 + r() * 3, 0.9, '#5f8f3a');
  for (const s of [134, 140]) pole(...facing(s, -1, W2 + 1.0, true), ['chevron'], 0.55); // curva sulla ferrovia
  for (let s = 126; s < 166; s += 4) tree(s, -1, W2 + 16 + r() * 4, 'broad', 9 + r() * 4, 0.7, '#5f8f3a'); // filare oltre i binari
  for (let s = 20; s < o.chain.len - 10; s += 38) lamp(s, 1);
  done();
}
function vVenetoExtras(o) { // via Vittorio Veneto: frutteto a ovest, campi a est
  const { kit, tryTree, W2 } = o;
  const { at, flat, tree, done } = streetHelpers(o);
  const r = mulberry(7202);
  const K = 45; // la catena parte dalla rampa del sottopasso, 45 m a sud del rilievo
  flat(K + 3, K + 92, 1, W2 + 1.5, W2 + 90, '#8f955a', 0.035);   // prato incolto e campo
  flat(K + 3, K + 40, -1, W2 + 1.5, W2 + 40, '#86a04e', 0.035);   // frutteto
  for (let s = K + 6; s < K + 40; s += 4.5) for (let row = 0; row < 7; row++) {
    const { x, y } = at(s + (row % 2) * 2, -1, W2 + 4 + row * 5);
    tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.9 + r() * 0.4, r: 1.0 + r() * 0.3, cols: ['#8a9670', '#7d8a64', '#9aa47c'] }));
  }
  for (const s of [K + 68, K + 80]) { const { x, y } = at(s, -1, W2 + 9); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 5.5, r: 3, cols: ['#4f8a34', '#5a9a3c'] })); }
  { const { x, y } = at(K + 70, 1, W2 + 40); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 18)); }
  tree(K + 78, 1, W2 + 46, 'broad', 9, 0.8, '#6a7a5a');
  done();
}
function donatoreExtras(o) { // via del Donatore: case, serre e orti verso i campi
  const { kit, tryTree, W2 } = o;
  const { at, lamp, done } = streetHelpers(o);
  const r = mulberry(7303);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  for (const s of [12, 30]) { const { x, y } = at(s, -1, W2 + 3.5); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5.5 + r() * 2)); }
  blob(33, -1, W2 + 9, { h: 4.5, r: 2.8, cols: ['#7d8a64', '#8a9670', '#6e7a58'] });   // ulivo grande
  blob(22, -1, W2 + 6, { h: 2.0, r: 1.2, cols: ['#7a2424', '#8a2c2a'] });              // acero rosso
  blob(72, -1, W2 + 5, { h: 3.2, r: 2.0, cols: ['#b8322a', '#c8402e', '#9a2a24'] });   // acero giapponese
  blob(110, -1, W2 + 6, { h: 2.6, r: 1.6, cols: ['#c98a5a', '#7a8a4a'] });
  for (let s = 92; s < 120; s += 6) blob(s, 1, W2 + 4 + r() * 6, { h: 1.6, r: 1.2, cols: ['#5a8a34', '#6a9a3c'] }); // orto
  for (let s = 16; s < o.chain.len - 8; s += 36) lamp(s, -1);
  done();
}

function canovaExtras(o) { // via Canova: stradina tra le case, sbocca su via Marconi davanti all'officina ocra
  const { kit, tryTree, W2 } = o;
  const { at, lamp, done } = streetHelpers(o);
  const r = mulberry(7404);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  blob(20, -1, W2 + 7, { h: 3, r: 1.6, cols: ['#7d8a64', '#8a9670'] });                       // ulivo potato
  blob(72, 1, W2 + 4, { h: 3.4, r: 2.0, cols: ['#7a2424', '#8a2c2a', '#6a1e1e'] });          // acero rosso
  blob(86, 1, W2 + 5, { h: 3.2, r: 1.8, cols: ['#8a2424', '#9a3a30'] });
  blob(80, -1, W2 + 8, { h: 2.6, r: 1.6, cols: ['#7d8a64', '#8a9670'] });
  blob(122, 1, W2 + 4, { h: 3.0, r: 1.6, cols: ['#7d8a64', '#8a9670'] });
  for (let s = 18; s < o.chain.len - 10; s += 40) lamp(s, 1);
  done();
}
function leopardiExtras(o) { // via Leopardi: villette tra le siepi alte, la casa abbandonata, i campi verso via Marconi
  const { kit, tryTree, W2 } = o;
  const { at, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(7505);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  blob(8, -1, W2 + 4, { h: 3.6, r: 2.2, cols: ['#7d8a64', '#8a9670', '#6e7a58'] });         // ulivo
  for (const s of [30, 36, 64]) blob(s, -1, W2 + 5, { h: 2.2, r: 1.3, cols: ['#8a2424', '#9a2c2a', '#6a1e1e'] }); // aceri rossi
  blob(36, 1, W2 + 6, { h: 3.6, r: 1.8, cols: ['#8a8a6a', '#7a7a5a'] });
  for (const s of [128, 134]) { const { x, y } = at(s, -1, W2 + 14); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 15)); }
  { const { x, y } = at(100, 1, W2 + 12); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 10)); }
  tree(104, 1, W2 + 16, 'broad', 9, 0.9, '#5f8f3a');
  for (let s = 14; s < o.chain.len - 8; s += 38) lamp(s, 1);
  done();
}
function zanellaExtras(o) { // via Zanella: villette con siepi selvatiche, prato aperto verso via Marconi
  const { kit, tryTree, W2 } = o;
  const { at, lamp, done } = streetHelpers(o);
  const r = mulberry(7606);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  { const { x, y } = at(64, 1, W2 + 3); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 9)); }
  blob(40, -1, W2 + 6, { h: 3.0, r: 1.8, cols: ['#7d8a64', '#8a9670'] });
  blob(84, 1, W2 + 6, { h: 4.0, r: 2.4, cols: ['#4f8a34', '#5a9a3c'] });
  for (let s = 16; s < o.chain.len - 8; s += 38) lamp(s, 1);
  done();
}
function pascoliExtras(o) { // via Pascoli: capannoni a est, case e autolavaggio a ovest
  const { kit, tryTree, W2 } = o;
  const { at, flat, lamp, done } = streetHelpers(o);
  const r = mulberry(7707);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  { const { x, y } = at(116, 1, W2 + 4); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 6)); }
  blob(138, 1, W2 + 4, { h: 3.4, r: 2.0, cols: ['#7d8a64', '#8a9670', '#6e7a58'] }); // ulivo
  blob(64, -1, W2 + 5, { h: 2.4, r: 1.4, cols: ['#8a2424', '#9a3a30'] });
  flat(134, 152, -1, W2 + 1.5, W2 + 18, '#7e7c76', 0.03); // piazzale dell'autolavaggio
  for (const s of [214, 220]) { const { x, y } = at(s, -1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 12)); }
  for (let s = 20; s < o.chain.len - 8; s += 38) lamp(s, 1);
  done();
}
function cittadellaExtras(o) { // via Cittadella Vigodarzere: vigneto e capannoni a est, campi aperti a ovest, ville tra cipressi e siepi
  const { kit, tryTree, W2 } = o;
  const { at, flat, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(7808);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  flat(2, 30, -1, W2 + 1.5, W2 + 22, '#86a04e', 0.035);   // vigneto
  for (let s = 4; s < 28; s += 3) for (let row = 0; row < 6; row++) {
    const { x, y } = at(s, -1, W2 + 3 + row * 3);
    tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: 1.3, r: 0.45, cols: ['#6e8a44', '#7d9a4e'] }));
  }
  flat(30, 72, -1, W2 + 1.5, W2 + 22, '#a8a294', 0.03);   // piazzale in ghiaia dei capannoni
  flat(22, 128, 1, W2 + 1.5, W2 + 110, '#8f9a5a', 0.035); // campi aperti
  blob(72, 1, W2 + 3, { h: 3.8, r: 1.6, cols: ['#5a8a34', '#6a9a3c'] });
  for (let s = 150; s < 285; s += 9) { const { x, y } = at(s + r() * 3, -1, W2 + 3 + r() * 2); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 8 + r() * 4)); }
  for (let s = 168; s < 280; s += 5) blob(s, -1, W2 + 1.8, { h: 1.6, r: 1.3, cols: ['#4f7a2c', '#5a8a34'] }); // siepi potate a palla
  for (const s of [150, 176, 192, 230]) blob(s, 1, W2 + 7, { h: 3.2, r: 1.8, cols: ['#7a2424', '#8a2c2a', '#6a1e1e'] }); // aceri rossi
  { const { x, y } = at(206, 1, W2 + 9); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 7)); }
  for (const s of [186, 196]) { const { x, y } = at(s, 1, W2 + 10); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 10)); }
  tree(222, 1, W2 + 10, 'broad', 10, 1.0, '#4f7a34');
  for (let s = 20; s < o.chain.len - 8; s += 40) lamp(s, 1);
  done();
}

function carducciExtras(o) { // via Carducci: villette a schiera con le tende, palme; a ovest magazzini e ville anni Settanta
  const { kit, tryTree, W2 } = o;
  const { at, lamp, done } = streetHelpers(o);
  const r = mulberry(7909);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  for (const [s, off] of [[62, 6], [88, 5], [92, 7], [123, 4], [152, 5], [166, 6]]) { const { x, y } = at(s, -1, W2 + off); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5 + r() * 2.5)); }
  blob(52, -1, W2 + 7, { h: 3.4, r: 2.0, cols: ['#7d8a64', '#8a9670', '#6e7a58'] });     // ulivo
  blob(104, -1, W2 + 4, { h: 3.6, r: 2.2, cols: ['#8a2424', '#9a3a30', '#6a1e1e'] });    // acero rosso
  blob(115, 1, W2 + 6, { h: 3.8, r: 2.2, cols: ['#7a2424', '#8a2c2a', '#6a1e1e'] });
  blob(57, 1, W2 + 4, { h: 3.0, r: 1.8, cols: ['#5a8a34', '#6a9a3c'] });
  for (let s = 14; s < o.chain.len - 8; s += 38) lamp(s, 1);
  done();
}
function postaleExtras(o) { // via Regia Postale verso via Decumana: siepe e campi a ovest, poi il bosco; a est il parco della villa dietro il muretto
  const { kit, tryTree, W2 } = o;
  const { at, flat, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(8010);
  flat(3, 32, -1, W2 + 2.5, W2 + 70, '#9a9a5a', 0.035);       // campo oltre la siepe
  for (let s = 36; s < 140; s += 4.5) for (let k = 0; k < 3; k++) tree(s + r() * 3, -1, W2 + 3 + k * 6 + r() * 3, 'broad', 9 + r() * 6, 0.9, ['#4f7a2c', '#5a8a34', '#46702a'][k]); // boschetto
  { const { x, y } = at(16, 1, W2 + 5); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 16)); }    // cedro
  for (let s = 30; s < 134; s += 11) tree(s + r() * 4, 1, W2 + 6 + r() * 14, 'broad', 10 + r() * 5, 0.9, '#4f8a34'); // parco della villa
  flat(205, 410, -1, W2 + 1.5, W2 + 80, '#8f8a5a', 0.035);     // campi arati
  flat(205, 330, 1, W2 + 1.5, W2 + 60, '#8f9a5a', 0.035);
  for (let s = 18; s < o.chain.len - 8; s += 42) lamp(s, 1);
  done();
}
function postaleEstExtras(o) { // via Regia Postale verso via Muri d'Orsato: ville e case coloniche, orti e campi
  const { kit, tryTree, W2 } = o;
  const { at, flat, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(8111);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  for (const s of [4, 10]) { const { x, y } = at(s, -1, W2 + 5); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 9)); }
  for (let s = 14; s < 32; s += 4) blob(s, 1, W2 + 5 + r() * 6, { h: 2.6, r: 1.6, cols: ['#6a9a3c', '#7aa04a'] }); // frutteto
  flat(176, 216, 1, W2 + 1.5, W2 + 40, '#8f9a5a', 0.035);      // prato incolto
  for (let s = 100; s < 125; s += 6) blob(s, -1, W2 + 3, { h: 3.2, r: 1.0, cols: ['#5a8a34', '#6a9a3c'] }); // alberelli nel prato
  for (const s of [288, 296, 304]) { const { x, y } = at(s, 1, W2 + 6); tryTree(x, y, (px, pz) => palm(kit, px, pz, r, 5.5 + r() * 2)); }
  blob(290, 1, W2 + 9, { h: 3.0, r: 1.8, cols: ['#7a2424', '#8a2c2a'] });
  for (let s = 312; s < 330; s += 4) blob(s, -1, W2 + 5 + r() * 6, { h: 3.0, r: 1.6, cols: ['#5a8a34', '#6a9a3c'] }); // ciliegi
  tree(352, -1, W2 + 6, 'broad', 10, 1.0, '#3f6a2a');
  for (let s = 16; s < o.chain.len - 8; s += 40) lamp(s, 1);
  done();
}
function fogazzaroExtras(o) { // via Fogazzaro: campi e capannoni a est, poi siepi selvatiche e villette fino a via Verdi
  const { kit, tryTree, W2 } = o;
  const { at, flat, tree, lamp, done } = streetHelpers(o);
  const r = mulberry(8212);
  const blob = (s, sd, off, opt) => { const { x, y } = at(s, sd, off); tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, opt)); };
  flat(6, 100, 1, W2 + 1.5, W2 + 70, '#8f9a5a', 0.035);        // campi
  flat(6, 100, -1, W2 + 1.5, W2 + 40, '#9a9a5a', 0.035);
  flat(205, 256, -1, W2 + 1.5, W2 + 30, '#a8a294', 0.03);      // piazzale del capannone
  for (let s = 262; s < 340; s += 7) tree(s + r() * 3, -1, W2 + 3 + r() * 4, 'broad', 8 + r() * 5, 0.8, '#4f7a2c'); // alberi lungo il fosso
  { const { x, y } = at(376, 1, W2 + 6); tryTree(x, y, (px, pz) => conifer(kit, px, pz, r, 14)); }    // cedro
  for (let s = 358; s < 418; s += 9) tree(s + r() * 3, 1, W2 + 4 + r() * 5, 'broad', 8 + r() * 4, 0.8, '#4f8a34');
  blob(368, -1, W2 + 7, { h: 3.4, r: 2.0, cols: ['#7d8a64', '#8a9670', '#6e7a58'] }); // ulivi
  blob(378, -1, W2 + 6, { h: 3.4, r: 2.0, cols: ['#8a2424', '#9a3a30'] });             // acero rosso
  for (let s = 20; s < o.chain.len - 8; s += 40) lamp(s, 1);
  done();
}
function europaExtras(o) { // Quartiere Europa: condomini, file di garage
  const { kit, tryTree, W2 } = o;
  const { at, lamp, done } = streetHelpers(o);
  const r = mulberry(8313);
  for (const s of [6, 12, 18]) { const { x, y } = at(s, -1, W2 + 4); tryTree(x, y, (px, pz) => cypress(kit, px, pz, 8 + r() * 3)); }
  for (let s = 14; s < o.chain.len - 6; s += 36) lamp(s, 1);
  done();
}

// ---------------------------------------------------------------- centro commerciale di via Marconi (rilievo Street View 2025)
// edificio basso in pannelli color terracotta, fronte vetrato verso il parcheggio con la pensilina continua, la fascia
// delle insegne e i due ingressi a cubo di vetro azzurro; insegne generiche, nessun marchio reale
function mallBuilding(kit, bd, ctx) {
  const poly = bd.poly.map(W), H = 7.6;
  extrudePoly(kit, poly, H, 'matte', '#c2703f');
  const edges = edgesOf(poly);
  const front = edges.filter((e) => e.N[1] < -0.8).sort((a, b) => b.len - a.len)[0];
  const east = edges.filter((e) => e.N[0] > 0.8).sort((a, b) => b.len - a.len)[0];
  for (const e of edges) {
    if (e.len < 3) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    for (let y = 1.25; y < H - 0.2; y += 1.25) kit.box('dark', '#a4602f', 0, L, y - 0.03, y + 0.03, 0.005, 0.03); // giunti dei pannelli
    for (let x = 6; x < L - 1; x += 6) kit.box('dark', '#a4602f', x - 0.03, x + 0.03, 0, H, 0.005, 0.03);
    kit.box('matte', '#8a8e92', -0.1, L + 0.1, H - 0.15, H + 0.35, -0.1, 0.12); // scossalina
    if (e !== front && L > 30) { // portone di servizio con la tettoia
      kit.box('dark', '#5a5e62', L * 0.5 - 2, L * 0.5 + 2, 0, 4.2, 0.02, 0.06);
      kit.box('matte', '#9a9ea2', L * 0.5 - 2.6, L * 0.5 + 2.6, 4.2, 4.45, 0, 1.4);
    }
    if (e !== front && L > 15) kit.box('dark', '#6a6e72', L * 0.2 - 0.6, L * 0.2 + 0.6, 0, 2.3, 0.02, 0.06); // porta di sicurezza
  }
  if (east) { // murale colorato sull'angolo nord-est
    const F = facadeFrame(east.A, east.B, east.N), L = F.len; kit.base = F.M;
    const cols = ['#2e8a8a', '#e8b83a', '#d0503a', '#3a6ab0', '#6aa84a'];
    const x0 = F.O === east.A ? (front && Math.hypot(east.A[0] - front.B[0], east.A[1] - front.B[1]) < 3 ? 0 : L - 9) : L - 9;
    for (let i = 0; i < 9; i++) kit.box('matte', cols[i % 5], x0 + i, x0 + i + 1, 0.6 + (i % 3) * 0.5, 6.2 - (i % 2) * 0.8, 0.03, 0.05);
  }
  // facciata principale verso il parcheggio
  const F = facadeFrame(front.A, front.B, front.N), L = F.len; kit.base = F.M;
  kit.box('glass', '#4a5a66', 2, L - 2, 0.1, 3.4, 0.03, 0.08); // vetrine
  for (let x = 2; x <= L - 2; x += 5) kit.box('metal', '#7a7e82', x - 0.08, x + 0.08, 0, 3.4, 0.08, 0.14); // montanti
  kit.box('matte', '#ecebe6', 1, L - 1, 3.4, 3.85, 0, 3.2);   // pensilina continua
  kit.box('glass', '#eef0e6', 1.5, L - 1.5, 3.37, 3.4, 0.5, 3.0); // plafoniere
  for (let x = 4; x < L - 2; x += 8) kit.box('metal', '#d8d8d4', x - 0.12, x + 0.12, 0, 3.4, 2.9, 3.14); // pilastrini
  kit.box('matte', '#2f7a4e', L * 0.12, L * 0.88, 4.5, 6.0, 0.08, 0.3);     // fascia verde delle insegne
  const doors = [L * 0.3, L * 0.72];
  for (const c of doors) { // ingressi: cubo di vetro azzurro più alto del tetto
    kit.box('matte', '#8fb2cc', c - 3, c + 3, 0, 10.4, -3, 1.6);
    kit.box('glass', '#6a90ae', c - 2.6, c + 2.6, 0.2, 10.0, 1.6, 1.64);
    for (const y of [3.5, 7.0]) kit.box('matte', '#e9ecef', c - 3.05, c + 3.05, y - 0.12, y + 0.12, -3.05, 1.65); // marcapiani bianchi
    kit.box('matte', '#d8dce0', c - 3.1, c + 3.1, 10.4, 10.7, -3.1, 1.7);
    for (const x of [c - 3, c + 3]) kit.box('metal', '#9aa0a5', x - 0.1, x + 0.1, 0, 10.4, 1.5, 1.7);
    kit.box('dark', '#2a3a44', c - 1.6, c + 1.6, 0, 2.6, 1.6, 1.66); // porte automatiche
  }
  for (const [x, t] of [[L * 0.5, 'CENTRO COMMERCIALE'], [L * 0.18, 'MODA'], [L * 0.82, 'SUPERMERCATO']]) {
    const w = t.length > 10 ? 14 : 6;
    ctx.sign(F, x, 5.25, 0.32, w, 1.1, t, { bg: '#2f7a4e', fg: '#f4f4f0', font: 'bold 30px Arial' });
  }
  for (const c of doors) ctx.sign(F, c, 8.8, 1.72, 4.4, 0.8, 'INGRESSO', { bg: '#f4f4f0', fg: '#2f7a4e', font: 'bold 36px Arial' });
  kit.base = new THREE.Matrix4();
  bd.h = H + 0.35; if (bd.collider) bd.collider.height = bd.h;
}
// supermercato a est: scatola bianca con le fasce rosse
function mallMarket(kit, bd, ctx) {
  const poly = bd.poly.map(W), H = 7.8;
  extrudePoly(kit, poly, H, 'matte', '#f2f2ee');
  const edges = edgesOf(poly);
  const front = edges.filter((e) => e.N[0] < -0.7).sort((a, b) => b.len - a.len)[0];
  for (const e of edges) {
    if (e.len < 3) continue;
    const F = facadeFrame(e.A, e.B, e.N), L = F.len; kit.base = F.M;
    for (const y of [5.2, 6.0, 6.8]) kit.box('matte', '#d0303c', 0, L, y, y + 0.35, 0.01, 0.05);
    kit.box('matte', '#c9c9c4', -0.1, L + 0.1, H - 0.1, H + 0.25, -0.1, 0.1);
  }
  if (front) {
    const F = facadeFrame(front.A, front.B, front.N), L = F.len; kit.base = F.M;
    kit.box('glass', '#4a5a66', L * 0.15, L * 0.55, 0.1, 3.2, 0.03, 0.08);
    kit.box('matte', '#d0303c', L * 0.12, L * 0.58, 3.2, 3.6, 0, 2.6);
    ctx.sign(F, L * 0.35, 4.3, 0.1, 10, 1.0, 'SUPERMERCATO', { bg: '#f2f2ee', fg: '#d0303c', font: 'bold 40px Arial' });
  }
  kit.base = new THREE.Matrix4();
  bd.h = H + 0.25; if (bd.collider) bd.collider.height = bd.h;
}
function mallExtras(o) { // parcheggio, aiuole, alberi, lampioni, auto, totem, rotatoria, recinzioni
  const { kit, col, tryTree, scene, inBuilding } = o;
  const { lamp, done } = streetHelpers(o);
  const r = mulberry(9119), I = () => { kit.base = new THREE.Matrix4(); };
  const ground = (pts, color, y = 0.075) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy)))); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
    m.receiveShadow = true; scene.add(m);
  };
  const strip = (A, B, w0, w1, color, y) => { // fascia parallela al segmento AB, tra le distanze w0 e w1 (a sinistra di AB)
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
    ground([[A[0] + nx * w0, A[1] + ny * w0], [B[0] + nx * w0, B[1] + ny * w0], [B[0] + nx * w1, B[1] + ny * w1], [A[0] + nx * w1, A[1] + ny * w1]], color, y);
  };
  const lines = [];
  const seg = (x1, y1, x2, y2, w = 0.1) => {
    const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L * w / 2, ny = (x2 - x1) / L * w / 2;
    lines.push(x1 - nx, 0.09, -(y1 - ny), x1 + nx, 0.09, -(y1 + ny), x2 + nx, 0.09, -(y2 + ny), x1 - nx, 0.09, -(y1 - ny), x2 + nx, 0.09, -(y2 + ny), x2 - nx, 0.09, -(y2 - ny));
  };
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a', '#d8d8d4', '#2f55a0', '#1c1c1e', '#9aa0a6'];
  const parked = (x, y, dx, dy) => { // auto ferma, muso verso (dx, dy)
    if (inBuilding(x, y)) return;
    const m = makeCarModel(carCols[Math.floor(r() * carCols.length)]), rot = Math.atan2(dx, -dy);
    m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  };
  const parkLamp = (x, y) => { // palo alto del parcheggio a due bracci
    if (inBuilding(x, y)) return;
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    kit.box('metal', '#9aa0a5', -0.1, 0.1, 0, 10, -0.1, 0.1);
    kit.box('metal', '#9aa0a5', -1.4, 1.4, 9.7, 9.85, -0.06, 0.06);
    for (const sx of [-1.4, 1.4]) { kit.box('metal', '#5a5e62', sx - 0.35, sx + 0.35, 9.5, 9.75, -0.22, 0.22); kit.box('glass', '#f4f2e6', sx - 0.3, sx + 0.3, 9.47, 9.5, -0.18, 0.18); }
    I(); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 10);
  };
  const tree = (x, y, h = 4.5) => tryTree(x, y, (px, pz) => blobTree(kit, px, pz, r, { h: h + r() * 1.2, r: 1.5 + r() * 0.5, cols: ['#4f8a34', '#5a9a3c', '#6aa446'] }));
  const hedge = (A, B, off = 0, h = 0.9, w = 1.0) => { // siepe bassa potata lungo AB
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[0] - A[0], -(B[1] - A[1]));
    const nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L, cx = (A[0] + B[0]) / 2 + nx * off, cy = (A[1] + B[1]) / 2 + ny * off;
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(cx, 0, -cy);
    kit.box('matte', '#3d5c2a', -w / 2, w / 2, 0, h, -L / 2, L / 2);
    I(); col.addPolygon(boxPolyRot(cx, -cy, w / 2, L / 2, a), h);
  };
  // corsie nord-sud del parcheggio davanti all'ingresso (dal viale lungo la facciata a quello parallelo alla strada)
  const AISLES = [[[743, 601], [739, 626]], [[761, 603], [755, 640]], [[777, 606], [770, 654]], [[794, 609], [787, 668]], [[812, 611], [801, 680]]];
  const front = [[719, 597], [846, 616]];
  AISLES.forEach(([A, B], k) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L, nx = -ty, ny = tx;
    for (const sd of [-1, 1]) {
      for (let t = 4; t < L - 4.5; t += 2.5) { // posti a pettine, 2.5 x 5 m
        const bx = A[0] + tx * t + nx * sd * 1.9, by = A[1] + ty * t + ny * sd * 1.9;
        seg(bx, by, bx + nx * sd * 5, by + ny * sd * 5);
        if (t + 2.5 < L - 4.5 && r() < 0.62) parked(bx + tx * 1.25 + nx * sd * 2.7, by + ty * 1.25 + ny * sd * 2.7, -nx * sd, -ny * sd);
      }
    }
    // aiuola di separazione con gli alberi tra questa fila e la successiva
    if (k < AISLES.length - 1) {
      const [C, D] = AISLES[k + 1], m0 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2], m1 = [(B[0] + D[0]) / 2, (B[1] + D[1]) / 2];
      const ML = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]), ux = (m1[0] - m0[0]) / ML, uy = (m1[1] - m0[1]) / ML;
      const a0 = [m0[0] + ux * 3, m0[1] + uy * 3], a1 = [m1[0] - ux * 3, m1[1] - uy * 3];
      strip(a0, a1, -0.9, 0.9, '#5f7a3a', 0.08);
      for (let t = 3; t < ML - 6; t += 7) tree(a0[0] + ux * t, a0[1] + uy * t);
      parkLamp((a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2);
    }
  });
  // marciapiede lungo la facciata e le strisce pedonali verso gli ingressi
  strip([732, 593], [822, 605], 0, 4.2, '#b8b4aa', 0.08);
  for (const x of [760, 800]) { const y = 597 + (x - 732) * 0.133; for (let k = -2; k <= 2; k++) seg(x + k * 0.9, y + 4.4, x + k * 0.9 + 0.1, y + 10, 0.5); }
  // fila di posti lungo il viale parallelo alla strada, poi siepe, alberi, pista ciclabile e strada
  const DG = [[703, 594], [812, 688]];
  {
    const [A, B] = DG, L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, ty = (B[1] - A[1]) / L, nx = -ty, ny = tx;
    for (let t = 6; t < L - 8; t += 2.5) {
      const bx = A[0] + tx * t + nx * 1.9, by = A[1] + ty * t + ny * 1.9;
      seg(bx, by, bx + nx * 5, by + ny * 5);
      if (r() < 0.55) parked(bx + tx * 1.25 + nx * 2.7, by + ty * 1.25 + ny * 2.7, -nx, -ny);
    }
    strip(A, B, 7.2, 9.4, '#5f7a3a', 0.08);
    hedge([A[0] + tx * 4, A[1] + ty * 4], [B[0] - tx * 6, B[1] - ty * 6], 8.3, 0.8, 0.9);
    for (let t = 6; t < L - 6; t += 9) tree(A[0] + tx * t + nx * 11.5, A[1] + ty * t + ny * 11.5, 4.0);
    for (let t = 20; t < L - 10; t += 32) parkLamp(A[0] + tx * t + nx * 9.8, A[1] + ty * t + ny * 9.8);
  }
  // parcheggio a ovest dell'edificio, lungo il vialetto
  for (let y = 530; y < 590; y += 2.5) { seg(711.5, y, 716.5, y + 0.4); if (r() < 0.5) parked(714, y + 1.25, 1, 0.1); }
  ground([[831, 612], [849, 616], [855, 563], [836, 560]], '#5e5b57', 0.06);
  ground([[826, 612], [832.4, 612], [837.8, 566], [831, 566]], '#a8a49a', 0.07); // marciapiede in cemento contro il muro
  // lato est: auto a pettine contro la recinzione nera, tra il muro del centro e il viale di servizio
  for (let y = 568; y < 610; y += 2.5) { seg(839, y, 844, y + 0.6); if (r() < 0.7) parked(841.5, y + 1.25, -1, -0.12); }
  kit.base = new THREE.Matrix4();
  for (let y = 566; y < 612; y += 0.3) { const x = 837.6 - (y - 566) * 0.12; kit.box('metal', '#2a2a2a', x - 0.02, x + 0.02, 0, 1.8, -y - 0.02, -y + 0.02); }
  for (let y = 566; y < 612; y += 2.5) { const x = 837.6 - (y - 566) * 0.12; kit.box('metal', '#2a2a2a', x - 0.05, x + 0.05, 0, 1.9, -y - 0.05, -y + 0.05); }
  I(); col.addPolygon([[837.6, -566], [832.1, -612], [831.9, -612], [837.4, -566]], 1.8);
  for (const [x, y] of [[851, 600], [852, 585], [853, 572]]) tree(x, y, 6);
  // rotatoria del viale di servizio: aiuola erbosa con due pali
  { const c = [846.5, 536.8], pts = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; pts.push([c[0] + Math.cos(a) * 6.5, c[1] + Math.sin(a) * 6.5]); } ground(pts, '#5f8a3a', 0.1); parkLamp(c[0] - 1.5, c[1]); parkLamp(c[0] + 1.5, c[1] + 0.5); col.addPolygon(pts.map(([x, y]) => [x, -y]), 0.2); }
  // totem lungo via Marconi: due lame bianche e quello rosso e bianco del supermercato
  const totem = (x, y, a, Hh, colA, colB, text) => {
    const M = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y); kit.base = M;
    kit.box('matte', colA, -0.35, 0.35, 0, Hh, -1.1, 1.1);
    kit.box('matte', colB, -0.36, 0.36, Hh - 2.2, Hh - 0.4, -1.0, 1.0);
    I();
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshStandardMaterial({ map: textTex(text, { bg: colB, fg: colA === '#f4f4f0' ? '#2f7a4e' : '#f4f4f0', w: 256, h: 216, font: 'bold 30px Arial' }), roughness: 0.6 }));
      m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(sx * 0.37, Hh - 1.3, 0)).multiply(new THREE.Matrix4().makeRotationY(sx * Math.PI / 2)); scene.add(m);
    }
    col.addPolygon(boxPolyRot(x, -y, 0.4, 1.15, a), Hh);
  };
  const aM = Math.atan2(0.748, 0.664); // parallelo alla strada
  totem(781, 683, aM, 9, '#f4f4f0', '#2f7a4e', 'NEGOZI');
  totem(787, 679, aM, 7, '#f4f4f0', '#2f7a4e', 'PARCHEGGIO');
  totem(708, 606, aM, 8, '#f4f4f0', '#2f7a4e', 'CENTRO');
  totem(834, 692, aM, 8, '#d0303c', '#f4f4f0', 'SUPERMERCATO');
  // pensilina dei carrelli vicino all'ingresso
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(0.148, 0.989) - Math.PI / 2).setPosition(785, 0, -616);
  kit.box('metal', '#9aa0a5', -4, 4, 2.3, 2.4, -1.2, 1.2);
  for (const x of [-3.8, 3.8]) for (const z of [-1, 1]) kit.box('metal', '#9aa0a5', x - 0.05, x + 0.05, 0, 2.3, z - 0.05, z + 0.05);
  for (let x = -3.4; x < 3.5; x += 0.55) kit.box('metal', '#c8c8c4', x - 0.22, x + 0.22, 0.3, 1.0, -0.4, 0.4);
  I(); col.addPolygon(boxPolyRot(785, 616, 4, 1.2, Math.atan2(0.148, 0.989) - Math.PI / 2), 2.4);
  // strisce
  if (lines.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e6e4de', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })));
  }
  for (let s = 10; s < o.chain.len - 5; s += 34) lamp(s, -1);
  done();
}

const STREETS = [
  {
    key: 'chiesa', start: [-50, -19], W2: 3,
    match: (r) => r.name === 'Via Chiesa' || (r.name === 'Piazza del Sagrato' && r.t === 'unclassified'),
    sidewalk: (q) => q.x < 150, fence: (q) => q.x >= 140,
    zebras: [[-38, -22.5], [46, -9.5], [204, 8.5], [322, 31.5]],
    zones: [ // rilievo Street View (s lungo la via verso est; sd -1 = nord, +1 = sud)
      { sd: -1, s0: 136, s1: 148, style: 'greenSheet', gate: false },
      { sd: -1, s0: 296, s1: 312, style: 'brickPebble' },
      { sd: -1, s0: 318, s1: 330, style: 'hedge' },
      { sd: -1, s0: 334, s1: 352, style: 'gabion', gate: false },
      { sd: -1, s0: 356, s1: 372, style: 'greyWall' },
      { sd: -1, s0: 376, s1: 382, style: 'photinia', gate: false },
      { sd: -1, s0: 392, s1: 416, style: 'rustRail' }, // oltre resta il muretto delle foto (367671774)
      { sd: -1, s0: 455, s1: 470, style: 'brickPebble' },
      { sd: -1, s0: 472, s1: 486, style: 'mesh' },
      { sd: -1, s0: 515, s1: 532, style: 'balustrade' },
      { sd: -1, s0: 535, s1: 556, style: 'tallHedge', gate: false },
      { sd: -1, s0: 556, s1: 632, style: 'wildHedge', gate: false },
      { sd: -1, s0: 636, s1: 652, style: 'hedge' },
      { sd: -1, s0: 655, s1: 672, style: 'greyWall' },
      { sd: 1, s0: 236, s1: 252, style: 'brickRail' },
      { sd: 1, s0: 396, s1: 412, style: 'brickPebble' },
      { sd: 1, s0: 412, s1: 432, style: 'mesh' },
      { sd: 1, s0: 470, s1: 492, style: 'brickRail' },
      { sd: 1, s0: 496, s1: 512, style: 'concrete' },
      { sd: 1, s0: 512, s1: 534, style: 'pebble' },
      { sd: 1, s0: 536, s1: 556, style: 'concrete' },
      { sd: 1, s0: 556, s1: 566, style: 'greyWall' },
      { sd: 1, s0: 606, s1: 640, style: 'photinia', gate: false },
      { sd: 1, s0: 640, s1: 652, style: 'concrete' },
      { sd: 1, s0: 652, s1: 676, style: 'photinia', gate: false },
      { sd: 1, s0: 676, s1: 690, style: 'mesh' },
      { sd: 1, s0: 690, s1: 708, style: 'wire', gate: false },
    ],
    extras: chiesaExtras,
    cars: [[92, -4, 1], [128, 1, -1], [175, 8, -1], [305, 28, -1], [372, 41, 1]], // (258, 17): posto dell'auto di Marco, davanti a casa
    polesFrom: 140, polesSide: -1,
  },
  {
    key: 'verdi', start: [384, 43], W2: 2.75,
    match: (r) => r.name === 'Via G. Verdi',
    sidewalk: null, fence: (q, s) => s > 9, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, from: [365, 113], to: [358, 163], style: 'pebbleLow', gate: false },   // terreno vuoto (foto 3)
      { sd: -1, from: [351, 259], to: [345.5, 291], style: 'balustrade', gate: false }, // parco (foto 8)
      { sd: 1, from: [358, 234], to: [348, 291], style: 'tallHedge', gate: false },     // siepe alta (foto 7-8)
      { sd: 1, from: [374, 124.5], to: [367.5, 162.6], style: 'none' },                 // piazzale del cinema
      { sd: 1, s0: 12, s1: 44, style: 'tileWall', gate: false },                        // muro giallo coi coppi (Street View)
      { sd: 1, s0: 55, s1: 68, style: 'hedge' },
    ],
    cars: [[367, 205, 1]], gardenTrees: 0.08,
    polesFrom: 12, polesSide: 1,
    extras: (o) => { verdiExtras(o); verdiSV(o); },
  },
  {
    key: 'manzoni', W2: 2.5, narrow: true, noMarks: true, fenceOff: 0.45,
    // le foto Street View stanno ~2,5 m a ovest della linea OSM: sposto la via (tranne l'innesto su via Chiesa)
    prepare: (map) => {
      const r = map.roads.find((o) => o.name === 'Via A. Manzoni' && Math.hypot(o.pts[0][0] - 328, o.pts[0][1] - 33) < 3);
      if (!r || r.shifted) return;
      const [a, b] = r.pts, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      r.pts.splice(1, 0, [a[0] + (b[0] - a[0]) * 16 / l, a[1] + (b[1] - a[1]) * 16 / l]);
      for (let k = 1; k < r.pts.length; k++) {
        const p = r.pts[k], q0 = r.pts[k - 1], q1 = r.pts[Math.min(k + 1, r.pts.length - 1)];
        const tx = q1[0] - q0[0], ty = q1[1] - q0[1], tl = Math.hypot(tx, ty) || 1;
        p[0] -= (ty / tl) * 2.5; p[1] += (tx / tl) * 2.5; // a sinistra della direzione nord = ovest
      }
      r.shifted = true;
    },
    route: [[328, 33], [297.8, 209.8]], // da via Chiesa verso nord (sd +1 = est); vicolo cieco
    sidewalk: null,
    fence: (q, s) => s > 4,
    zones: [ // dal confronto con Street View (sd -1 = ovest)
      { sd: -1, s0: 4, s1: 34, style: 'greyWall' },
      { sd: -1, s0: 36, s1: 46, style: 'panelGate', gate: false },
      { sd: -1, s0: 46, s1: 72, style: 'none' },                         // portico del laboratorio e cortile
      { sd: -1, s0: 72, s1: 94, style: 'panelGate', gate: false },
      { sd: -1, s0: 96, s1: 110, style: 'shadeNet', gate: false },
      { sd: -1, s0: 112, s1: 132, style: 'mzRail', green: 'photinia', gate: false },
      { sd: -1, s0: 132, s1: 152, style: 'ivyMesh', gate: false },
      { sd: -1, s0: 152, s1: 200, style: 'panelGate', gate: false },
      { sd: 1, s0: 4, s1: 18, style: 'rustRail' },
      { sd: 1, s0: 18, s1: 36, style: 'tallHedge', gate: false },
      { sd: 1, s0: 36, s1: 50, style: 'brickRail' },
      { sd: 1, s0: 50, s1: 70, style: 'photinia', gate: false },
      { sd: 1, s0: 72, s1: 90, style: 'construction', gate: false },
      { sd: 1, s0: 90, s1: 112, style: 'tallHedge', gate: false },
      { sd: 1, s0: 112, s1: 150, style: 'mzRail' },
      { sd: 1, s0: 150, s1: 200, style: 'mzRail', green: 'laurel' },
    ],
    junctionFrom: 8,
    polesFrom: 10, polesSide: -1,
    gardenTrees: 0.08,
    extras: manzoniExtras,
  },
  {
    key: 'marconi', W2: 3.25,
    match: (r) => r.name === 'Via Guglielmo Marconi' && r.t === 'tertiary',
    slice: [[342, 297], [-49, -5]], // dall'incrocio con via Verdi alla piazza
    claim: [VGS.center, VGS.west, VGS.east, VGS.chapel, 367668818],
    sidewalk: (q, s) => s > 326,
    fence: (q, s) => s < 326,
    cycleFence: true,
    zones: [
      { sd: 1, s0: 2, s1: 69, style: 'tallHedge', gate: false },   // siepe del parco della villa (foto 1-2)
      { sd: 1, s0: 69, s1: 99, style: 'none' },                    // cancello con le statue
      { sd: 1, s0: 101, s1: 168, style: 'brickPebbleTall', gate: false }, // muro in mattoni e sassi (foto 4)
      // (il muro con la cancellata del parco della villa bianca, s 384-478, è in civici.js)
    ],
    zebraS: [84, 282, 444],
    junctionFrom: 10,
    polesFrom: false,
    gardenTrees: 0.05,
    extras: marconiExtras,
  },
  {
    key: 'roma', start: [-71, -19], W2: 3.6, maxLen: 250,
    claim: [...FORNACE, POSTA, 367674455, 367675939], // la fornace di via Fornaci (viaFornaci è chiamata da romaExtras), l'ufficio postale
    prepare: postaPrepare,
    match: (r) => r.t === 'secondary' && (!r.name || r.name === 'Via Roma'),
    sidewalk: (q, s) => s > 7,
    fence: () => false,
    zones: [], // il muretto rosa del lotto davanti al complesso è in civici.js
    zebraS: [22, 56, 100, 168],
    junctionFrom: 12,
    polesFrom: false,
    gardenTrees: 0,
    extras: romaExtras,
  },
  {
    key: 'dante', start: [-56, -24], W2: 3.75,
    match: (r) => r.name === 'Via Dante' && r.t === 'secondary',
    sidewalk: (q, s) => s > 8 && (s < 440 ? true : -1), sidewalkCol: '#9a6a58', // autobloccanti rossi (F_016-F_276)
    fence: (q, s) => s > 40,
    zones: [
      { sd: -1, s0: 36, s1: 50, style: 'yellowWall', gate: false },     // F_036
      { sd: 1, s0: 54, s1: 100, style: 'plasterPillar' },              // F_057, F_078
      { sd: -1, s0: 116, s1: 136, style: 'picket', gate: false },       // F_118
      { sd: 1, s0: 160, s1: 186, style: 'panelWall', gate: false },     // F_159
      { sd: -1, s0: 290, s1: 312, style: 'pebbleLow', gate: false },    // F_300
      { sd: -1, s0: 372, s1: 392, style: 'construction', gate: false }, // B_376
      { sd: 1, s0: 418, s1: 508, style: 'fieldMesh', gate: false },     // campi (B_461-B_504)
    ],
    zebraS: [205, 368],
    junctionFrom: 20,
    polesFrom: 425, polesSide: 1, // pali con i fili verso via Barina
    gardenTrees: 0.06,
    extras: danteExtras,
  },  {
    key: 'montegrappa', start: [-113.5, -41.3], W2: 2.75, maxLen: 343,
    match: (r) => r.name === 'Via Monte Grappa',
    sidewalk: (q, s) => (s > 52 && s < 130 ? -1 : false), sidewalkCol: '#c39a8c', // marciapiede rosa lungo la scuola (foto 2)
    fence: (q, s) => s > 56,
    zones: [
      { sd: 1, s0: 40, s1: 100, style: 'none' },                       // Bar Centrale e Palladio
      { sd: -1, s0: 58, s1: 72, style: 'brickRail', gate: false },      // muro a pilastri in mattoni (foto 3)
      { sd: -1, s0: 86, s1: 130, style: 'chainLink' },                 // cortile della scuola con cancello (foto 2)
      { sd: -1, s0: 131, s1: 162, style: 'none' },                     // parcheggio (foto 9)
      { sd: 1, s0: 100, s1: 109, style: 'yellowPillarRail', gate: false }, // muretto giallo col cancello (foto 30)
      { sd: 1, s0: 109, s1: 125, style: 'none' },                      // vetrina della pasticceria a filo strada
      { sd: 1, s0: 128, s1: 150, style: 'hedge', gate: false },        // cedro e magnolia (foto 9)
      { sd: -1, s0: 162, s1: 180, style: 'hedge' },                    // villa crema (foto 9)
      { sd: 1, s0: 163, s1: 184, style: 'redRail' },                   // casa coi garage rossi (foto 40)
      { sd: -1, s0: 181, s1: 196, style: 'none' },                     // piazzale dei negozi (foto 40)
      { sd: -1, s0: 196, s1: 216, style: 'picket' },                   // foto 44
      { sd: 1, s0: 188, s1: 212, style: 'yellowPillarRail' },          // foto 44
      { sd: 1, s0: 212, s1: 226, style: 'hedge' },                     // foto 15
      { sd: 1, s0: 238, s1: 262, style: 'wood' },                      // foto 52
      { sd: -1, s0: 292, s1: 336, style: 'picket' },                   // foto 23, 60
    ],
    junctionFrom: 60, endStop: true,
    cars: [[-133, 118, -1], [-146.5, 205, 1], [-151, 236, -1], [-158, 275, 1]],
    polesFrom: 150, polesSide: 1,
    gardenTrees: 0.06,
    extras: mgExtras,
  },
  {
    key: 'giovanni', start: [-57, 2], W2: 2.75, maxLen: 1018,
    pave: [
      { sd: -1, s0: 6, s1: 66, w: 3.2, col: '#77746f' },   // casa grigia e colonica: asfalto fino al muro
      { sd: -1, s0: 122, s1: 170, w: 11, mat: 'pavers' }, // piazzale della banca in autobloccanti
      { sd: -1, s0: 170, s1: 206, w: 9.8, mat: 'pavers', col: '#f4f0ec' }, // cortile del residence
      { sd: -1, s0: 282, s1: 296, w: 1.6, col: '#77746f' }, // casa vecchia bianca sul filo strada
    ],
    match: (r) => r.name === 'Via Giovanni XXIII' || r.name === 'Via Fontanivese',
    sidewalk: (q, s) => { const w = s > 300 && s < 460, e = (s > 316 && s < 366) || (s > 545 && s < 580); return w && e ? true : w ? -1 : e ? 1 : false; },
    sidewalkCol: '#a9a59c',
    fence: (q, s, sd) => (sd < 0 ? s > 58 && s < 652 : s > 400 && s < 600),
    zones: [
      // lato est (rilievo gx: foto 079-645)
      { sd: 1, s0: 2, s1: 100, style: 'none' },                         // parco della villa (civici.js)
      { sd: 1, s0: 100, s1: 126, style: 'rustRail', gate: false },       // rustico: ringhiera arrugginita sul cordolo, prato e alberi
      { sd: 1, s0: 126, s1: 172, style: 'chainLink', gate: false },      // conifere potate dietro la rete
      { sd: 1, s0: 172, s1: 296, style: 'wire', gate: false },        // prato e platani
      { sd: 1, s0: 296, s1: 366, style: 'none' },                        // laterale e muro del cantiere (extras)
      { sd: 1, s0: 366, s1: 404, style: 'hedge', gate: false },          // case moderne grigie dietro la siepe sul muretto
      { sd: 1, s0: 404, s1: 442, style: 'photinia', gate: false },       // casa bassa dietro il muro con le fotinie
      { sd: 1, s0: 442, s1: 476, style: 'mzRail' },                      // giardino rialzato: muretto curvo e ringhiera grigia
      { sd: 1, s0: 476, s1: 506, style: 'hedge' },                       // palme
      { sd: 1, s0: 512, s1: 600, style: 'construction', gate: false },   // campo recintato
      { sd: 1, s0: 600, s1: 672, style: 'none' },                        // parcheggio e incrocio
      { sd: 1, s0: 672, s1: 880, style: 'chainLink', gate: false },      // striscia di alberi giovani
      // lato ovest
      { sd: -1, s0: 2, s1: 66, style: 'none' },                          // casa grigia e colonica sul filo strada
      { sd: -1, s0: 66, s1: 82, style: 'rustRail' },                     // palazzina bianca: ringhiera marrone sul muretto
      { sd: -1, s0: 82, s1: 100, style: 'none' },                        // aiuola in cemento e marciapiede all'angolo
      { sd: -1, s0: 100, s1: 120, style: 'wildHedge', gate: false },     // case beige dietro gli arbusti fioriti
      { sd: -1, s0: 120, s1: 206, style: 'none' },                       // piazzale della banca e cortile del residence
      { sd: -1, s0: 214, s1: 250, style: 'mesh', gate: false },          // lotto in costruzione
      { sd: -1, s0: 252, s1: 268, style: 'tinGate', gate: false },       // lotto vuoto con la lamiera
      { sd: -1, s0: 268, s1: 282, style: 'shadeNet' },                   // casetta col trampolino: rete col telo verde e cancello
      { sd: -1, s0: 282, s1: 298, style: 'none' },                       // casa vecchia bianca sul filo strada
      { sd: -1, s0: 315, s1: 346, style: 'wire', gate: false },       // prato in vendita
      { sd: -1, s0: 346, s1: 382, style: 'concrete' },                   // villa anni '70: muri in cemento e rampa del seminterrato
      { sd: -1, s0: 382, s1: 410, style: 'hedge' },                      // villa bianca: siepe sul muretto
      { sd: -1, s0: 410, s1: 446, style: 'plasterPillar' },              // villette col prato: ringhiera nera
      { sd: -1, s0: 446, s1: 500, style: 'mzRail' },                     // casa bassa bianca: ringhiera grigia sul muretto
      { sd: -1, s0: 500, s1: 572, style: 'whiteRail' },                  // ringhiere bianche e pilastri rosa
      { sd: -1, s0: 572, s1: 616, style: 'photinia' },                   // fotinie sul muretto
      { sd: -1, s0: 616, s1: 650, style: 'fauxWood' },                   // staccionata in cemento finto legno
      { sd: -1, s0: 652, s1: 672, style: 'none' },                       // parcheggio in ghiaia
      { sd: -1, s0: 672, s1: 708, style: 'wire', gate: false },       // rete all'inizio dei campi
    ],
    junctionFrom: 30,
    claim: [367670525], // villa bianca arretrata (baricentro a 36 m dalla via)
    polesFrom: 684, polesSide: -1,
    gardenTrees: 0.06,
    extras: giovanniExtras,
  },
  {
    key: 'romaOvest', W2: 3.6,
    route: [[-310, -96], [-703, -155], [-1337, -239], [-1339, -207], [-1346, -166], [-1348, -154], [-1380, -36], [-1615, 27], [-1669, -29], [-1683, -46]],
    claim: VR_CLAIM,
    sidewalk: (q, s) => s > 2 && s < 440,
    fence: (q, s) => s > 30 && s < 1000 && !(s > 532 && s < 740),
    zones: [
      // lato nord (poi est, dopo la curva)
      { sd: 1, s0: 14, s1: 30, style: 'pipeRail', gate: false },     // roggia
      { sd: 1, s0: 108, s1: 152, style: 'none' },                    // panificio
      { sd: 1, s0: 236, s1: 336, style: 'none' },                    // azienda e parcheggio
      { sd: 1, s0: 350, s1: 420, style: 'none' },                    // condominio
      { sd: 1, s0: 440, s1: 520, style: 'guardrail', gate: false },
      { sd: 1, s0: 600, s1: 812, style: 'none' },                    // muro del capannone coi murales
      { sd: 1, s0: 812, s1: 945, style: 'woodPicket', gate: false },
      { sd: 1, s0: 945, s1: 1530, style: 'guardrail', gate: false },
      { sd: 1, s0: 1530, s1: 1640, style: 'none' },                  // svincoli
      { sd: 1, s0: 1640, s1: 1700, style: 'mesh', gate: false },
      { sd: 1, s0: 1700, s1: 1760, style: 'none' },
      { sd: 1, s0: 1760, s1: 1810, style: 'photinia', gate: false },
      { sd: 1, s0: 1810, s1: 2162, style: 'guardrail', gate: false },
      // lato sud (poi ovest)
      { sd: -1, s0: 14, s1: 30, style: 'pipeRail', gate: false },
      { sd: -1, s0: 100, s1: 156, style: 'photinia' },
      { sd: -1, s0: 186, s1: 336, style: 'none' },                   // piazzale della stazione e uffici
      { sd: -1, s0: 390, s1: 420, style: 'none' },
      { sd: -1, s0: 420, s1: 468, style: 'guardrail', gate: false },
      { sd: -1, s0: 468, s1: 532, style: 'brickWall' },              // muro di mattoni
      { sd: -1, s0: 740, s1: 1072, style: 'none' },                  // capannoni e parcheggio camion
      { sd: -1, s0: 1072, s1: 1530, style: 'guardrail', gate: false },
      { sd: -1, s0: 1530, s1: 1645, style: 'none' },
      { sd: -1, s0: 1645, s1: 1835, style: 'guardrail', gate: false },
      { sd: -1, s0: 1835, s1: 2105, style: 'guardRust', gate: false }, // recinzione arrugginita dell'impianto di inerti
      { sd: -1, s0: 2105, s1: 2162, style: 'guardrail', gate: false },
      { sd: 1, s0: 2162, s1: 2200, style: 'none' }, { sd: -1, s0: 2162, s1: 2200, style: 'none' }, // parapetti del ponte (extras)
    ],
    zebraS: [12, 222, 330],
    junctionFrom: 6,
    polesFrom: false,
    gardenTrees: 0.06,
    extras: vrExtras,
  },
  {
    key: 'marconiEst', W2: 3.25,
    route: [[342, 297], [652.7, 577.0]], // da via Verdi verso nord-est (vertice OSM dopo l'ampliamento della mappa a est): destra = sud-est
    claim: [1421123465],
    sidewalk: (q, s) => (s > 4 ? 1 : false),
    fence: () => true,
    cycleFence: true,
    zones: [
      // lato nord-ovest
      { sd: -1, s0: 2, s1: 135, style: 'tallHedge', gate: false },     // siepe di lauro davanti al campo della villa
      { sd: -1, s0: 135, s1: 150, style: 'none' },                     // vialetto col cedro
      { sd: -1, s0: 150, s1: 188, style: 'pebbleLow', gate: false },   // muro in sassi sotto i cedri
      { sd: -1, s0: 190, s1: 216, style: 'hedge' },
      { sd: -1, s0: 236, s1: 262, style: 'pipeRail', gate: false },    // parcheggio del supermercato
      { sd: -1, s0: 262, s1: 272, style: 'none' },
      { sd: -1, s0: 272, s1: 300, style: 'pipeRail', gate: false },
      { sd: -1, s0: 300, s1: 334, style: 'none' },                     // concessionaria
      { sd: -1, s0: 338, s1: 388, style: 'whiteRail' },                // condominio bianco
      { sd: -1, s0: 392, s1: 406, style: 'mesh', gate: false },        // orti
      // lato sud-est
      { sd: 1, s0: 2, s1: 104, style: 'whiteRail' },                   // ville con le ringhiere bianche
      { sd: 1, s0: 108, s1: 136, style: 'construction', gate: false }, // cantiere
      { sd: 1, s0: 136, s1: 236, style: 'none' },                      // distributore
      { sd: 1, s0: 236, s1: 312, style: 'none' },                      // negozi
      { sd: 1, s0: 338, s1: 404, style: 'hedge' },
    ],
    junctionFrom: 10,
    polesFrom: false,
    gardenTrees: 0.05,
    extras: meExtras,
  },
  {
    key: 'maglio', W2: 3.5,
    // via Maglio (verso nord), via Fratta (verso nord-ovest), via Brenta (verso ovest) fino al bosco del Brenta
    route: [[-310, -96], [-416, 152], [-728, 554], [-843, 905], [-859, 935], [-879, 972], [-969, 1130], [-1991, 844]],
    claim: [MB_SHED],
    sidewalk: (q, s) => (s > 2 && s < 70 ? (s < 54 ? -1 : true) : s > 1100 && s < 1200 ? 1 : false),
    fence: (q, s) => s > 6 && !(s > 252 && s < 274) && !(s > 1242 && s < 1284) && !(s > 2436 && s < 2460),
    zones: [
      // lato sinistro (ovest, poi sud-ovest, poi sud)
      { sd: -1, s0: 6, s1: 40, style: 'none' },                         // case vecchie a filo strada
      { sd: -1, s0: 40, s1: 72, style: 'wood', gate: false },           // staccionata sulla roggia
      { sd: -1, s0: 74, s1: 112, style: 'tallHedge', gate: false },
      { sd: -1, s0: 198, s1: 252, style: 'wire', gate: false },         // roggia e colza
      { sd: -1, s0: 288, s1: 316, style: 'panelWall', gate: false },    // recinzione a pannelli prefabbricati
      { sd: -1, s0: 318, s1: 346, style: 'guardrail', gate: false },
      { sd: -1, s0: 352, s1: 448, style: 'none' },                      // capezzagna coi pioppi
      { sd: -1, s0: 556, s1: 584, style: 'mesh', gate: false },         // orti
      { sd: -1, s0: 640, s1: 690, style: 'photinia' },
      { sd: -1, s0: 806, s1: 850, style: 'none' },                      // marmista
      { sd: -1, s0: 896, s1: 962, style: 'wire', gate: false },
      { sd: -1, s0: 1130, s1: 1200, style: 'none' },                    // chiesa e case del borgo
      { sd: -1, s0: 1298, s1: 1362, style: 'photinia' },               // fotinie enormi
      { sd: -1, s0: 1436, s1: 1524, style: 'wire', gate: false },       // campi
      { sd: -1, s0: 1528, s1: 1596, style: 'mesh', gate: false },       // cortile del capannone
      { sd: -1, s0: 1596, s1: 1648, style: 'tallHedge', gate: false },  // siepe di leyland sulla rete blu
      { sd: -1, s0: 1690, s1: 1818, style: 'wire', gate: false },
      { sd: -1, s0: 1818, s1: 1852, style: 'wood', gate: false },       // staccionata lungo il campo
      { sd: -1, s0: 2078, s1: 2112, style: 'wire', gate: false },
      { sd: -1, s0: 2140, s1: 2200, style: 'wire', gate: false },
      // lato destro (est, poi nord-est, poi nord)
      { sd: 1, s0: 0, s1: 54, style: 'none' },                          // piazzetta Arma di Cavalleria: ringhiera propria (extras)
      { sd: 1, s0: 360, s1: 400, style: 'wood' },                       // staccionata rustica
      { sd: 1, s0: 400, s1: 500, style: 'none' },                       // muro di contenimento (extras)
      { sd: 1, s0: 580, s1: 642, style: 'none' },                       // casa colonica e campo arato
      { sd: 1, s0: 642, s1: 716, style: 'photinia' },
      { sd: 1, s0: 868, s1: 896, style: 'balustrade' },                 // recinzione decorativa in cemento
      { sd: 1, s0: 900, s1: 962, style: 'tallHedge', gate: false },
      { sd: 1, s0: 1016, s1: 1064, style: 'wire', gate: false },        // campo arato
      { sd: 1, s0: 1108, s1: 1136, style: 'photinia' },
      { sd: 1, s0: 1150, s1: 1200, style: 'none' },
      { sd: 1, s0: 1284, s1: 1312, style: 'wire', gate: false },
      { sd: 1, s0: 1474, s1: 1532, style: 'fauxWood' },                 // recinzioni in cemento a graticcio
      { sd: 1, s0: 1536, s1: 1560, style: 'concrete' },
      { sd: 1, s0: 1560, s1: 1584, style: 'mesh' },
      { sd: 1, s0: 1594, s1: 1628, style: 'brickPebble' },              // muro curvo in sassi e mattoni
      { sd: 1, s0: 1656, s1: 1786, style: 'wire', gate: false },        // grano
      { sd: 1, s0: 1786, s1: 1804, style: 'none' },                     // cortile
      { sd: 1, s0: 1804, s1: 1850, style: 'wire', gate: false },
      { sd: 1, s0: 1962, s1: 1984, style: 'none' },                     // capitello
      { sd: 1, s0: 2000, s1: 2066, style: 'mesh', gate: false },        // giardino incolto
      { sd: 1, s0: 2110, s1: 2140, style: 'woodPicket' },
      { sd: 1, s0: 2150, s1: 2200, style: 'wire', gate: false },
    ],
    zebraS: [60, 1140],
    junctionFrom: 6,
    polesFrom: 290, polesSide: 1,
    gardenTrees: 0.06,
    extras: mbExtras,
  },
  {
    key: 'brentaRes', W2: 2.75,
    route: [[-1135, 1079], [-1317, 983]], // ramo residenziale di via Brenta (verso ovest)
    sidewalk: null,
    fence: (q, s) => s > 6,
    zones: [
      { sd: -1, s0: 6, s1: 64, style: 'tallHedge', gate: false },
      { sd: 1, s0: 6, s1: 30, style: 'concrete' },
      { sd: 1, s0: 30, s1: 124, style: 'wire', gate: false },
    ],
    junctionFrom: 8,
    polesFrom: 14, polesSide: 1,
    gardenTrees: 0.07,
    extras: vbExtras,
  },
  {
    key: 'combattenti', start: [225.4, 12.4], W2: 2.75, // rilievo Street View 2025; sd -1 = sinistra (esterno della U)
    match: (r) => r.name === 'Via Combattenti',
    sidewalk: null, fence: (q, s) => s > 8 && s < 283, junctionFrom: 8,
    zones: [
      { sd: -1, s0: 8, s1: 22, style: 'concrete' },
      { sd: -1, s0: 22, s1: 36, style: 'none' },                       // cortile lastricato
      { sd: -1, s0: 38, s1: 124, style: 'whiteRail' },
      { sd: -1, s0: 128, s1: 162, style: 'woodPicket', gate: false },  // staccionata sulla ferrovia
      { sd: -1, s0: 164, s1: 214, style: 'none' },                     // piazzale del capannone
      { sd: -1, s0: 215, s1: 283, style: 'brickRail' },
      { sd: 1, s0: 8, s1: 30, style: 'mesh' },
      { sd: 1, s0: 50, s1: 78, style: 'concrete' },
      { sd: 1, s0: 78, s1: 100, style: 'photinia', gate: false },
      { sd: 1, s0: 100, s1: 126, style: 'whiteRail' },
      { sd: 1, s0: 130, s1: 160, style: 'whiteRail' },
      { sd: 1, s0: 164, s1: 186, style: 'rustRail' },
      { sd: 1, s0: 186, s1: 214, style: 'brickRail' },
      { sd: 1, s0: 216, s1: 238, style: 'hedge' },
      { sd: 1, s0: 238, s1: 258, style: 'picket' },
    ],
    gardenTrees: 0.06,
    extras: combattentiExtras,
  },
  {
    key: 'vveneto', start: [652.2, -44.0], W2: 2.5, noMarks: true, // dalla rampa nord del sottopasso (underpass.js) verso nord fino a via Chiesa; sd -1 = ovest
    match: (r) => r.name === 'Via Vittorio Veneto',
    sidewalk: null, fence: () => false, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, s0: 48, s1: 85, style: 'wire', gate: false },           // frutteto dietro il cordolo
      { sd: -1, s0: 105, s1: 137, style: 'greyWall' },                   // muro dell'orto
      { sd: 1, s0: 123, s1: 139, style: 'fieldMesh', gate: false },
    ],
    polesFrom: 50, polesSide: 1,
    extras: vVenetoExtras,
  },
  {
    key: 'donatore', start: [145.9, 6.7], W2: 2.75, // da via Chiesa verso sud; sd -1 = est
    match: (r) => r.name === 'Via del Donatore',
    sidewalk: null, fence: (q, s) => s > 8, junctionFrom: 8,
    zones: [
      { sd: -1, s0: 6, s1: 20, style: 'wood' },
      { sd: -1, s0: 20, s1: 30, style: 'brickRail' },
      { sd: -1, s0: 32, s1: 58, style: 'concrete' },
      { sd: -1, s0: 60, s1: 70, style: 'mesh' },
      { sd: -1, s0: 72, s1: 125, style: 'concrete' },
      { sd: 1, s0: 20, s1: 48, style: 'concrete', gate: false },       // cortile del fienile
      { sd: 1, s0: 50, s1: 60, style: 'whiteRail' },
      { sd: 1, s0: 60, s1: 86, style: 'rustRail' },                    // cantiere col ponteggio
      { sd: 1, s0: 86, s1: 125, style: 'wire', gate: false },          // orti e serre
    ],
    gardenTrees: 0.05,
    extras: donatoreExtras,
  },
  {
    key: 'canova', start: [291.9, 80.1], W2: 2.5, noMarks: true, // verso nord fino a via Marconi; sd -1 = ovest (a est le case di via Manzoni)
    match: (r) => r.name === 'Via A. Canova',
    sidewalk: null, fence: (q, s) => s > 6 && s < 140, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, s0: 14, s1: 30, style: 'concrete' },
      { sd: -1, s0: 32, s1: 42, style: 'none' },                       // passo carraio e tettoia
      { sd: -1, s0: 44, s1: 60, style: 'mesh' },
      { sd: -1, s0: 60, s1: 90, style: 'brickRail' },
      { sd: -1, s0: 96, s1: 126, style: 'concrete', gate: false },     // officina ocra a filo strada
      { sd: -1, s0: 126, s1: 145, style: 'none' },
      { sd: 1, s0: 6, s1: 14, style: 'concrete' },
      { sd: 1, s0: 44, s1: 56, style: 'hedge' },
      { sd: 1, s0: 64, s1: 82, style: 'concrete' },
      { sd: 1, s0: 84, s1: 92, style: 'mesh' },
      { sd: 1, s0: 94, s1: 122, style: 'none' },                       // garage a filo strada
      { sd: 1, s0: 124, s1: 145, style: 'photinia', gate: false },
    ],
    gardenTrees: 0.05,
    extras: canovaExtras,
  },
  {
    key: 'leopardi', start: [475.9, 245.3], W2: 2.75, // da via Fogazzaro verso nord fino a via Marconi; sd -1 = ovest
    match: (r) => r.name === 'Via G. Leopardi',
    sidewalk: null, fence: (q, s) => s > 4 && s < 148, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 3, s1: 15, style: 'whiteRail' },
      { sd: -1, s0: 16, s1: 26, style: 'hedge' },
      { sd: -1, s0: 26, s1: 82, style: 'concrete' },
      { sd: -1, s0: 84, s1: 96, style: 'hedge' },
      { sd: -1, s0: 98, s1: 126, style: 'chainLink', gate: false },    // casa abbandonata
      { sd: -1, s0: 126, s1: 150, style: 'woodPicket', gate: false },
      { sd: 1, s0: 2, s1: 14, style: 'leyland', gate: false },
      { sd: 1, s0: 16, s1: 46, style: 'concrete' },
      { sd: 1, s0: 46, s1: 92, style: 'whiteRail' },
      { sd: 1, s0: 96, s1: 108, style: 'fieldMesh', gate: false },
      { sd: 1, s0: 108, s1: 150, style: 'chainLink', gate: false },    // recinzione del distributore
    ],
    gardenTrees: 0.06,
    extras: leopardiExtras,
  },
  {
    key: 'zanella', start: [437.5, 239.7], W2: 2.5, noMarks: true, // verso nord fino a via Marconi; sd -1 = ovest
    match: (r) => r.name === 'Via G. Zanella',
    sidewalk: null, fence: (q, s) => s > 3 && s < 124, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 3, s1: 15, style: 'rustRail' },
      { sd: -1, s0: 22, s1: 50, style: 'concrete' },
      { sd: -1, s0: 55, s1: 65, style: 'rustRail' },
      { sd: -1, s0: 70, s1: 100, style: 'concrete' },
      { sd: -1, s0: 100, s1: 124, style: 'fieldMesh', gate: false },
      { sd: 1, s0: 0, s1: 20, style: 'wildHedge', gate: false },
      { sd: 1, s0: 22, s1: 45, style: 'concrete' },
      { sd: 1, s0: 70, s1: 90, style: 'wildHedge' },
      { sd: 1, s0: 90, s1: 110, style: 'tallHedge' },
      { sd: 1, s0: 110, s1: 124, style: 'wildHedge', gate: false },
    ],
    gardenTrees: 0.05,
    extras: zanellaExtras,
  },
  {
    key: 'pascoli', start: [514.9, 252.8], W2: 2.75, // verso nord fino a via Marconi; sd -1 = ovest
    match: (r) => r.name === 'Via Giovanni Pascoli',
    sidewalk: null, fence: (q, s) => s > 4 && s < 205, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 2, s1: 20, style: 'tallHedge', gate: false },
      { sd: -1, s0: 22, s1: 50, style: 'concrete' },
      { sd: -1, s0: 56, s1: 70, style: 'photinia' },
      { sd: -1, s0: 72, s1: 100, style: 'concrete' },
      { sd: -1, s0: 112, s1: 130, style: 'greyWall' },
      { sd: -1, s0: 132, s1: 153, style: 'chainLink', gate: false },  // autolavaggio
      { sd: -1, s0: 153, s1: 200, style: 'tallHedge', gate: false },
      { sd: 1, s0: 2, s1: 52, style: 'panelWall' },                     // capannone
      { sd: 1, s0: 56, s1: 104, style: 'none' },                       // parcheggio dell'ufficio
      { sd: 1, s0: 110, s1: 126, style: 'concrete' },
      { sd: 1, s0: 128, s1: 146, style: 'whiteRail' },
      { sd: 1, s0: 150, s1: 176, style: 'redRail' },                    // piazzale industriale
      { sd: 1, s0: 180, s1: 198, style: 'none' },
    ],
    gardenTrees: 0.05,
    claim: [367670250], // capannone lungo il lato est, col baricentro lontano dalla via
    extras: pascoliExtras,
  },
  {
    key: 'cittadella', start: [175.6, 474.4], W2: 2.75, // da nord-ovest verso via Marconi; sd -1 = est (capannoni e ville), +1 = ovest (campi)
    match: (r) => r.name === 'Via M. Cittadella Vigodarzere',
    sidewalk: null, fence: (q, s) => s > 3 && s < 292, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 3, s1: 30, style: 'chainLink', gate: false },      // vigneto
      { sd: -1, s0: 30, s1: 72, style: 'none' },                       // piazzale dei capannoni
      { sd: -1, s0: 72, s1: 150, style: 'greenSheet', gate: false },
      { sd: -1, s0: 150, s1: 166, style: 'rustRail' },                 // cancello rosso
      { sd: -1, s0: 166, s1: 268, style: 'tallHedge', gate: false },
      { sd: -1, s0: 268, s1: 282, style: 'plasterPillar' },             // cancello con le statue
      { sd: -1, s0: 282, s1: 292, style: 'hedge', gate: false },
      { sd: 1, s0: 3, s1: 22, style: 'hedge' },
      { sd: 1, s0: 128, s1: 180, style: 'hedge' },
      { sd: 1, s0: 180, s1: 240, style: 'hedge' },
      { sd: 1, s0: 240, s1: 292, style: 'brickPebbleTall' },           // muro in ciottoli e mattoni
    ],
    gardenTrees: 0.05,
    extras: cittadellaExtras,
  },
  {
    key: 'marconiMall', W2: 3.25, // via Marconi davanti al centro commerciale (rilievo Street View 2025): sd +1 = sud-est (parcheggio)
    route: [[652.7, 577.0], [810.3, 716.8]],
    claim: [367669951, 296337182],
    sidewalk: null, fence: () => false, junctionFrom: 12,
    zones: [
      { sd: -1, s0: 4, s1: 70, style: 'hedge' },
      { sd: -1, s0: 72, s1: 120, style: 'hedge' },
      { sd: -1, s0: 122, s1: 150, style: 'tallHedge', gate: false },
      { sd: -1, s0: 152, s1: 185, style: 'greyWall' },
      { sd: -1, s0: 186, s1: 206, style: 'chainLink', gate: false },  // piazzale dei camion
    ],
    gardenTrees: 0.04,
    extras: mallExtras,
  },
  {
    key: 'carducci', start: [561.6, 495.3], W2: 2.75, // da via Marconi verso sud, a fondo cieco; sd -1 = est
    match: (r) => r.name === 'Via Giosuè Carducci',
    sidewalk: null, fence: (q, s) => s > 12 && s < 170, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 40, s1: 60, style: 'whiteRail' },
      { sd: -1, s0: 62, s1: 100, style: 'pipeRail' },
      { sd: -1, s0: 100, s1: 112, style: 'rustRail' },
      { sd: -1, s0: 112, s1: 150, style: 'concrete' },
      { sd: -1, s0: 150, s1: 170, style: 'whiteRail' },
      { sd: 1, s0: 45, s1: 80, style: 'wood' },
      { sd: 1, s0: 80, s1: 110, style: 'concrete', gate: false },      // deposito di materiali
      { sd: 1, s0: 112, s1: 148, style: 'hedge' },
      { sd: 1, s0: 150, s1: 170, style: 'chainLink', gate: false },
    ],
    gardenTrees: 0.05,
    extras: carducciExtras,
  },
  {
    key: 'postale', start: [448.8, 392.7], W2: 2.5, // da via Marconi verso nord fino a via Decumana; sd -1 = ovest
    match: (r) => r.name === 'Via Regia Postale',
    sidewalk: null, fence: (q, s) => s > 4 && s < 412, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 3, s1: 32, style: 'tallHedge', gate: false },     // carpini davanti al campo
      { sd: -1, s0: 34, s1: 140, style: 'wildHedge', gate: false },   // bosco
      { sd: -1, s0: 150, s1: 170, style: 'hedge' },
      { sd: -1, s0: 385, s1: 412, style: 'greyWall', gate: false },    // vecchio muro in sasso
      { sd: 1, s0: 10, s1: 136, style: 'pebbleLow', gate: false },     // muretto in ciottoli del parco della villa
      { sd: 1, s0: 146, s1: 200, style: 'hedge' },
      { sd: 1, s0: 330, s1: 412, style: 'hedge' },
    ],
    gardenTrees: 0.04,
    extras: postaleExtras,
  },
  {
    key: 'postaleEst', start: [423.4, 530.7], W2: 2.5, // dall'incrocio sul ramo nord verso nord-est; sd -1 = nord-ovest
    match: (r) => r.name === 'Via Regia Postale',
    sidewalk: null, fence: (q, s) => s > 6 && s < 386, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, s0: 2, s1: 12, style: 'rustRail' },
      { sd: -1, s0: 12, s1: 28, style: 'greenSheet', gate: false },
      { sd: -1, s0: 28, s1: 62, style: 'hedge' },
      { sd: -1, s0: 64, s1: 90, style: 'pipeRail' },
      { sd: -1, s0: 90, s1: 128, style: 'wire' },
      { sd: -1, s0: 128, s1: 172, style: 'concrete' },
      { sd: -1, s0: 174, s1: 200, style: 'concrete' },
      { sd: -1, s0: 200, s1: 312, style: 'hedge' },
      { sd: -1, s0: 312, s1: 332, style: 'wire', gate: false },       // ciliegi
      { sd: -1, s0: 334, s1: 386, style: 'photinia' },
      { sd: 1, s0: 2, s1: 10, style: 'brickRail' },
      { sd: 1, s0: 10, s1: 32, style: 'pebbleLow' },
      { sd: 1, s0: 34, s1: 108, style: 'hedge' },
      { sd: 1, s0: 110, s1: 132, style: 'wood' },
      { sd: 1, s0: 134, s1: 160, style: 'modern' },
      { sd: 1, s0: 166, s1: 196, style: 'rustRail', gate: false },    // prato incolto e baracca
      { sd: 1, s0: 250, s1: 312, style: 'wire' },
      { sd: 1, s0: 314, s1: 352, style: 'leyland' },
      { sd: 1, s0: 354, s1: 386, style: 'panelWall' },
    ],
    gardenTrees: 0.05,
    extras: postaleEstExtras,
  },
  {
    key: 'fogazzaro', start: [681.0, 181.4], W2: 2.5, noMarks: true, // dal fondo cieco a est fino a via Verdi; sd -1 = sud (ovest sul primo tratto)
    match: (r) => r.name === 'Via A. Fogazzaro',
    sidewalk: null, fence: (q, s) => s > 100 && s < 418, junctionFrom: 6, endStop: true,
    zones: [
      { sd: -1, s0: 100, s1: 200, style: 'wildHedge', gate: false },
      { sd: -1, s0: 200, s1: 256, style: 'none' },                     // piazzale (tratto senza foto)
      { sd: -1, s0: 258, s1: 340, style: 'wildHedge', gate: false },
      { sd: -1, s0: 352, s1: 362, style: 'pipeRail' },
      { sd: -1, s0: 364, s1: 384, style: 'hedge' },
      { sd: -1, s0: 384, s1: 418, style: 'pipeRail' },
      { sd: 1, s0: 100, s1: 145, style: 'fieldMesh', gate: false },
      { sd: 1, s0: 145, s1: 268, style: 'panelWall' },                 // capannoni
      { sd: 1, s0: 270, s1: 300, style: 'pipeRail' },
      { sd: 1, s0: 302, s1: 334, style: 'whiteRail' },
      { sd: 1, s0: 354, s1: 418, style: 'wildHedge', gate: false },
    ],
    polesFrom: 10, polesSide: 1,
    gardenTrees: 0.05,
    extras: fogazzaroExtras,
  },
  {
    key: 'europa', start: [507.1, 445.7], W2: 2.75, noMarks: true, // da via Marconi verso nord; sd -1 = ovest
    match: (r) => r.name === 'Quartiere Europa',
    sidewalk: null, fence: (q, s) => s > 4 && s < 92, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 3, s1: 24, style: 'hedge', gate: false },
      { sd: -1, s0: 26, s1: 92, style: 'concrete' },
      { sd: 1, s0: 0, s1: 60, style: 'none' },                         // parcheggio del negozio
      { sd: 1, s0: 60, s1: 92, style: 'none' },                        // garage
    ],
    gardenTrees: 0.04,
    extras: europaExtras,
  },
  {
    key: 'europaEst', start: [494.1, 519.6], W2: 2.5, noMarks: true, // ramo dei garage verso est
    match: (r) => r.name === 'Quartiere Europa',
    sidewalk: null, fence: (q, s) => s > 40 && s < 62, junctionFrom: 6,
    zones: [{ sd: -1, s0: 40, s1: 62, style: 'hedge' }, { sd: 1, s0: 0, s1: 62, style: 'none' }],
  },
  // ---- quartieri a sud-ovest (rilievo Street View 2023-2025, sv2/notes.md)
  {
    key: 'kennedy', start: [-1.9, -334.4], W2: 2.6, // da via della Pace verso ovest fino a via delle Magnolie; sd -1 = nord
    match: (r) => r.name === 'Via Kennedy',
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 8, endStop: true,
    zones: [
      { sd: 1, s0: 2, s1: 20, style: 'none' },                       // vecchio laboratorio sul filo strada
      { sd: 1, s0: 20, s1: 52, style: 'mzRail', gate: false },        // capannone vetrato con la pergola di vite
      { sd: 1, s0: 58, s1: 96, style: 'plasterPillar' },
      { sd: 1, s0: 100, s1: 124, style: 'mzRail' },                   // casa bianca col garage arancione e l'altalena
      { sd: 1, s0: 126, s1: 146, style: 'concrete' },                 // vialetto in autobloccanti, muretto intonacato
      { sd: 1, s0: 146, s1: 160, style: 'rustRail' },                 // scala esterna e rampa del seminterrato
      { sd: 1, s0: 160, s1: 180, style: 'photinia' },
      { sd: 1, s0: 180, s1: 190, style: 'mesh' },                     // tettoia coi bancali
      { sd: 1, s0: 190, s1: 201, style: 'photinia', gate: false },    // fotinia d'angolo con lo stop
      { sd: -1, s0: 6, s1: 40, style: 'mzRail' },                     // muretto in pietra e ringhiera, magnolia
      { sd: -1, s0: 44, s1: 70, style: 'plasterPillar' },             // giardino delle azalee
      { sd: -1, s0: 74, s1: 100, style: 'plasterPillar' },            // villa bassa con le palme
      { sd: -1, s0: 102, s1: 122, style: 'modern' },                  // villette gemelle: cancelli grigio antracite
      { sd: -1, s0: 122, s1: 140, style: 'photinia' },                // siepe di fotinia sul muretto, rampa del garage
      { sd: -1, s0: 144, s1: 162, style: 'fauxWood', gate: false },   // capannone bianco: staccionata in cemento finto legno
      { sd: -1, s0: 164, s1: 190, style: 'construction', gate: false }, // cantiere col ponteggio
      { sd: -1, s0: 190, s1: 201, style: 'wire', gate: false },
    ],
    polesFrom: 96, polesSide: -1,
    gardenTrees: 0.07,
    extras: kennedyExtras,
  },
  {
    key: 'magnolieOvest', start: [-477.9, -532.1], W2: 3.2, // nuova lottizzazione: marciapiedi rialzati, lampioni a fungo; sd -1 = nord-ovest (campi sportivi)
    match: (r) => r.name === 'Via delle Magnolie',
    sidewalk: () => true, sidewalkCol: '#8f8c87', fence: (q, s) => s > 4, junctionFrom: 8,
    zones: [
      { sd: -1, s0: 2, s1: 32, style: 'none' },                       // piazzale di parcheggio
      { sd: -1, s0: 32, s1: 98, style: 'mesh' },                      // villette a schiera
      { sd: -1, s0: 100, s1: 182, style: 'mesh', gate: false },       // rete verde a pannelli del campetto
      { sd: -1, s0: 184, s1: 205, style: 'concrete' },
      { sd: -1, s0: 205, s1: 222, style: 'mesh', gate: false },       // giardino d'angolo col grande albero
      { sd: -1, s0: 222, s1: 262, style: 'mesh' },
      { sd: 1, s0: 2, s1: 40, style: 'mesh' },
      { sd: 1, s0: 40, s1: 168, style: 'none' },                      // prato incolto
      { sd: 1, s0: 168, s1: 200, style: 'photinia' },                 // casa gialla con l'ibisco
      { sd: 1, s0: 200, s1: 214, style: 'mesh', gate: false },
      { sd: 1, s0: 224, s1: 262, style: 'mzRail' },                   // villa bianca col tetto piano
    ],
    zebraS: [6],
    polesFrom: false,
    gardenTrees: 0.05,
    extras: (o) => magnolieExtras(o, true),
  },
  {
    key: 'magnolieEst', start: [-329.7, -396.6], W2: 3.2, // dalla rotatoria verso est fino a via Kennedy; sd -1 = nord
    match: (r) => r.name === 'Via delle Magnolie' && r.pts.length === 2,
    sidewalk: () => true, sidewalkCol: '#8f8c87', fence: (q, s) => s > 4 && s < 90, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, s0: 4, s1: 90, style: 'none' },                       // prati con gli alberelli
      { sd: -1, s0: 92, s1: 128, style: 'photinia', gate: false },
      { sd: 1, s0: 4, s1: 28, style: 'mesh' },
      { sd: 1, s0: 28, s1: 92, style: 'none' },                       // prato e alberi coperti d'edera
      { sd: 1, s0: 92, s1: 128, style: 'photinia', gate: false },
    ],
    polesFrom: false,
    extras: (o) => magnolieExtras(o, false),
  },
  {
    key: 'ontani', start: [-337.0, -407.2], W2: 3.0, maxLen: 320, // dalla rotatoria verso sud; sd -1 = est (lotti vuoti), +1 = ovest (ville)
    match: (r) => r.name === 'Via degli Ontani',
    sidewalk: () => true, sidewalkCol: '#8f8c87', fence: (q, s) => s > 6, junctionFrom: 12,
    zones: [
      { sd: 1, s0: 4, s1: 18, style: 'none' },
      { sd: 1, s0: 18, s1: 60, style: 'photinia' },                   // muretti rivestiti in pietra e fotinie
      { sd: 1, s0: 60, s1: 100, style: 'brickRail' },                 // casa ocra col balcone in mattoni
      { sd: 1, s0: 108, s1: 168, style: 'photinia' },
      { sd: 1, s0: 168, s1: 200, style: 'plasterPillar' },            // casa rossa con la loggia ad arco
      { sd: 1, s0: 200, s1: 240, style: 'mesh' },
      { sd: 1, s0: 240, s1: 262, style: 'hedge' },
      { sd: 1, s0: 262, s1: 320, style: 'mesh' },
      { sd: -1, s0: 4, s1: 100, style: 'none' },                      // terreno incolto in vendita
      { sd: -1, s0: 100, s1: 130, style: 'mesh', gate: false },
      { sd: -1, s0: 130, s1: 204, style: 'none' },
      { sd: -1, s0: 204, s1: 250, style: 'mesh', gate: false },       // orto con la serra a tunnel
      { sd: -1, s0: 250, s1: 320, style: 'hedge' },
    ],
    zebraS: [12, 212],
    polesFrom: 240, polesSide: -1,
    gardenTrees: 0.05,
    extras: ontaniExtras,
  },
  {
    key: 'unitaSud', W2: 3.3, // dalla rotatoria verso nord fino all'imbocco della trincea (underpass.js); sd +1 = est (supermercato)
    route: [[-340.4, -389.4], [-387.0, -261.5], [-389.5, -255.9]],
    claim: [367669875],
    sidewalk: () => 1, sidewalkCol: '#8f8c87', fence: (q, s) => s > 6 && s < 132, junctionFrom: 10,
    zones: [
      { sd: 1, s0: 2, s1: 140, style: 'none' },                       // prato coi frassini davanti al supermercato
      { sd: -1, s0: 4, s1: 30, style: 'concrete' },                   // muro in cemento col cancello grigio
      { sd: -1, s0: 30, s1: 60, style: 'mesh', gate: false },
      { sd: -1, s0: 60, s1: 140, style: 'none' },                     // prato
    ],
    zebraS: [8, 70],
    polesFrom: false,
    extras: (o) => unitaExtras(o, false),
  },
  {
    key: 'unitaNord', W2: 3.3, // dall'uscita nord della trincea fino a via Primo Maggio; sd -1 = ovest
    route: [[-506.5, -22.2], [-536.8, 70.3], [-536.0, 107.3], [-534.1, 111.7], [-504.8, 133.4]],
    sidewalk: () => 1, sidewalkCol: '#8f8c87', fence: (q, s) => s > 4, junctionFrom: 10,
    zones: [
      { sd: -1, s0: 4, s1: 80, style: 'fieldMesh', gate: false },     // campi arati e colza dietro il cordolo e la rete
      { sd: -1, s0: 80, s1: 122, style: 'tallHedge', gate: false },
      { sd: -1, s0: 122, s1: 170, style: 'fieldMesh', gate: false },
      { sd: 1, s0: 4, s1: 170, style: 'fieldMesh', gate: false },
    ],
    zebraS: [120],
    polesFrom: false,
    extras: (o) => unitaExtras(o, true),
  },
  {
    key: 'primoMaggio', start: [-1388.3, 44.5], W2: 2.75, // da ovest verso via dell'Unità d'Italia; sd -1 = nord (campo sportivo)
    match: (r) => r.name === 'Via Primo Maggio',
    claim: [367670600, 367672163],
    sidewalk: null, fence: (q, s) => s > 6, junctionFrom: 10,
    zones: [
      { sd: 1, s0: 128, s1: 150, style: 'tileWall' },                 // muretti bianchi coi coppi
      { sd: -1, s0: 160, s1: 186, style: 'tileWall' },
      { sd: -1, s0: 538, s1: 556, style: 'photinia' },
      { sd: -1, s0: 556, s1: 860, style: 'none' },                    // parcheggio e muro del campo, piazzale in ghiaia (extras)
      { sd: 1, s0: 520, s1: 558, style: 'concrete' },
      { sd: 1, s0: 592, s1: 650, style: 'none' },                     // casa rurale e bancali
      { sd: 1, s0: 700, s1: 800, style: 'hedge' },
    ],
    polesFrom: 60, polesSide: 1,
    gardenTrees: 0.06,
    extras: pmExtras,
  },
  {
    key: 'pace', start: [6.3, -369.7], W2: 2.5, // via della Pace lungo il muro sud del cimitero; sd -1 = nord (cimitero)
    match: (r) => r.name === 'Via della Pace',
    claim: [...CIM_SMALL, ...CIM_CHAPEL, 367675685, 367675999, 367674909],
    sidewalk: null, fence: (q, s) => s > 6 && (q.x < 60 || q.x > 200), junctionFrom: 8,
    zones: [{ sd: -1, s0: 50, s1: 200, style: 'none' }, { sd: 1, s0: 50, s1: 200, style: 'none' }],
    polesFrom: false,
    extras: cemeteryExtras,
  },
  {
    key: 'barinaOvest', W2: 3.6, // via Barina dal capitello della Madonna all'incrocio con via Sant'Antonio; sd -1 = nord
    route: [[48.6, -526.5], [379.3, -488.8]],
    sidewalk: null, fence: (q, s) => s > 2, junctionFrom: 10,
    zebraS: [33, 48],
    zones: [
      { sd: 1, s0: 0, s1: 176, style: 'none' },                       // schiera continua sul filo strada
      { sd: 1, s0: 178, s1: 230, style: 'brickRail' },                // case arretrate coi giardinetti
      { sd: 1, s0: 230, s1: 276, style: 'plasterPillar' },
      { sd: 1, s0: 276, s1: 290, style: 'stoneSlab', gate: false },   // muro in lastre di pietra rosa
      { sd: 1, s0: 290, s1: 312, style: 'whiteRail' },
      { sd: 1, s0: 312, s1: 322, style: 'rustRail' },                 // cancellata in ferro battuto a riccioli
      { sd: 1, s0: 322, s1: 334, style: 'modern' },
      { sd: -1, s0: 2, s1: 22, style: 'pipeRail' },                   // ringhierina zincata sul giardino
      { sd: -1, s0: 22, s1: 47, style: 'none' },                      // piazzale del bar
      { sd: -1, s0: 47, s1: 132, style: 'hedge' },                    // lauro sui muretti dietro la banchina in ghiaia
      { sd: -1, s0: 132, s1: 178, style: 'concrete' },                // muretti grigi con la ringhiera scura, cedro e pioppi
      { sd: -1, s0: 178, s1: 236, style: 'mesh' },
      { sd: -1, s0: 236, s1: 258, style: 'none' },                    // piazzale delle macchine da giardino
      { sd: -1, s0: 258, s1: 296, style: 'shadeNet' },
      { sd: -1, s0: 296, s1: 334, style: 'guardrail', gate: false },  // guardrail all'interno della curva
    ],
    polesFrom: 230, polesSide: -1,
    gardenTrees: 0.06,
    extras: barinaOvestExtras,
  },
  {
    key: 'barinaEst', W2: 2.6, noCenter: true, // via Barina dopo l'incrocio, tra corti rurali, ville e campi; sd -1 = nord
    route: [[379.3, -488.8], [971.6, -386.9]],
    sidewalk: null, fence: (q, s) => s > 18, junctionFrom: 14,
    zones: [
      { sd: 1, s0: 0, s1: 21, style: 'none' },
      { sd: 1, s0: 21, s1: 76, style: 'spear' },                      // cancellate grigie a lance, palme cinesi
      { sd: 1, s0: 76, s1: 136, style: 'brickPebbleTall', gate: false }, // muro in sassi di fiume
      { sd: 1, s0: 136, s1: 200, style: 'none' },                     // corti rurali sul filo strada
      { sd: 1, s0: 200, s1: 262, style: 'photinia' },
      { sd: 1, s0: 262, s1: 301, style: 'concrete' },
      { sd: 1, s0: 301, s1: 311, style: 'openwork' },
      { sd: 1, s0: 311, s1: 336, style: 'none' },                     // incrocio con via Vittorio Veneto
      { sd: 1, s0: 336, s1: 396, style: 'galvMesh' },
      { sd: 1, s0: 396, s1: 416, style: 'aluBrick' },
      { sd: 1, s0: 416, s1: 426, style: 'modern' },
      { sd: 1, s0: 426, s1: 476, style: 'none' },
      { sd: 1, s0: 476, s1: 514, style: 'pebbleLow' },                // villa con le palme e il ponticello
      { sd: 1, s0: 514, s1: 620, style: 'none' },
      { sd: -1, s0: 0, s1: 40, style: 'none' },
      { sd: -1, s0: 40, s1: 56, style: 'modern' },
      { sd: -1, s0: 56, s1: 120, style: 'none' },                     // prato aperto
      { sd: -1, s0: 120, s1: 142, style: 'pinkPillar' },              // villa color pesca col pozzo
      { sd: -1, s0: 142, s1: 186, style: 'none' },
      { sd: -1, s0: 186, s1: 206, style: 'woodPicket' },              // frutteto
      { sd: -1, s0: 206, s1: 226, style: 'chainLink' },
      { sd: -1, s0: 226, s1: 258, style: 'construction', gate: false }, // cantiere con la gru
      { sd: -1, s0: 258, s1: 300, style: 'wire' },                    // prato incolto
      { sd: -1, s0: 300, s1: 336, style: 'tallHedge' },
      { sd: -1, s0: 336, s1: 366, style: 'mesh' },
      { sd: -1, s0: 366, s1: 376, style: 'concrete' },                // muretto col coniglio
      { sd: -1, s0: 376, s1: 426, style: 'photinia' },
      { sd: -1, s0: 426, s1: 620, style: 'none' },                    // campi arati
    ],
    polesFrom: 60, polesSide: -1,
    gardenTrees: 0.05,
    extras: barinaEstExtras,
  },
  {
    key: 'piave', start: [-89.2, 298.5], W2: 2.6, noMarks: true, maxLen: 360, // dall'angolo con via Monte Grappa verso ovest; sd -1 = sud
    match: (r) => r.name === 'Via Piave',
    sidewalk: null, fence: (q, s) => s > 2, junctionFrom: 8,
    zones: [
      { sd: -1, s0: 0, s1: 12, style: 'shadeNet' },
      { sd: -1, s0: 12, s1: 50, style: 'greyPanel', gate: false },
      { sd: -1, s0: 50, s1: 70, style: 'hedge' },
      { sd: -1, s0: 70, s1: 80, style: 'none' },
      { sd: -1, s0: 80, s1: 100, style: 'galvMesh' },
      { sd: -1, s0: 100, s1: 122, style: 'balustrade' },
      { sd: -1, s0: 122, s1: 144, style: 'none' },                    // piazzale del padiglione vetrato
      { sd: -1, s0: 144, s1: 168, style: 'hedge' },
      { sd: -1, s0: 168, s1: 195, style: 'splitBlock' },
      { sd: -1, s0: 195, s1: 214, style: 'greyWall' },
      { sd: -1, s0: 214, s1: 282, style: 'none' },                    // prato e parcheggio
      { sd: -1, s0: 282, s1: 300, style: 'photinia' },
      { sd: -1, s0: 300, s1: 320, style: 'rustRail' },
      { sd: -1, s0: 320, s1: 360, style: 'tallHedge' },
      { sd: 1, s0: 0, s1: 40, style: 'fieldMesh', gate: false },      // prato col boschetto
      { sd: 1, s0: 40, s1: 58, style: 'mesh' },
      { sd: 1, s0: 58, s1: 70, style: 'whiteRail' },
      { sd: 1, s0: 70, s1: 80, style: 'none' },
      { sd: 1, s0: 80, s1: 100, style: 'rustRail' },
      { sd: 1, s0: 100, s1: 125, style: 'concrete' },
      { sd: 1, s0: 125, s1: 145, style: 'openwork' },
      { sd: 1, s0: 145, s1: 160, style: 'brickCap' },
      { sd: 1, s0: 160, s1: 175, style: 'rustRail' },
      { sd: 1, s0: 175, s1: 200, style: 'brickCap' },
      { sd: 1, s0: 200, s1: 212, style: 'plasterPillar' },
      { sd: 1, s0: 212, s1: 245, style: 'tallHedge' },
      { sd: 1, s0: 245, s1: 262, style: 'scallop' },
      { sd: 1, s0: 262, s1: 295, style: 'galvMesh' },
      { sd: 1, s0: 295, s1: 315, style: 'brickRail' },
      { sd: 1, s0: 315, s1: 360, style: 'plasterPillar' },
    ],
    polesFrom: 120, polesSide: 1,
    gardenTrees: 0.06,
    extras: piaveExtras,
  },
  {
    key: 'fornaciNord', W2: 2.5, noMarks: true, // via Fornaci: moncone dal paese ai binari (strada chiusa oltre la ferrovia); sd -1 = est
    route: [[-237.8, -74.0], [-230.5, -120.9]],
    sidewalk: null, fence: () => false, junctionFrom: 6,
    zebraS: [3],
    polesFrom: false,
    extras: fornaciNordExtras,
  },
  {
    key: 'fornaci', W2: 2.5, // via Fornaci a sud della ferrovia fino alla trasversale in fondo; sd -1 = est
    route: [[-226.8, -145.4], [-146.2, -594.6]],
    sidewalk: null, fence: (q, s) => s > 2, junctionFrom: 8, endStop: true,
    zones: [
      { sd: -1, s0: 0, s1: 13, style: 'tallHedge', gate: false },     // siepe sempreverde e palme verso i binari
      { sd: -1, s0: 13, s1: 28, style: 'mesh' },                      // villa con la magnolia
      { sd: -1, s0: 28, s1: 63, style: 'hedge' },                     // lauro sul muretto imbiancato
      { sd: -1, s0: 63, s1: 128, style: 'wildHedge' },
      { sd: -1, s0: 128, s1: 158, style: 'shadeNet' },                // serra a tunnel e olivo
      { sd: -1, s0: 158, s1: 188, style: 'greyPanel', gate: false },  // muro di contenimento grezzo da 2 m
      { sd: -1, s0: 188, s1: 228, style: 'openwork' },                // traforati e fotinie
      { sd: -1, s0: 228, s1: 240, style: 'none' },                    // incrocio della zona 30
      { sd: -1, s0: 240, s1: 300, style: 'galvMesh' },
      { sd: -1, s0: 300, s1: 320, style: 'plasterPillar' },           // muro bianco a onde con le doghe brune
      { sd: -1, s0: 320, s1: 328, style: 'galvMesh' },
      { sd: -1, s0: 328, s1: 408, style: 'cobbleChain', gate: false }, // muro in ciottoli e rete sui prati
      { sd: -1, s0: 408, s1: 474, style: 'openwork' },                // muretto rosa coi traforati e il lauro
      { sd: 1, s0: 0, s1: 17, style: 'none' },                        // ingresso della ditta
      { sd: 1, s0: 17, s1: 63, style: 'scrollWall', gate: false },    // muro della fornace con la ringhiera a riccioli
      { sd: 1, s0: 63, s1: 93, style: 'none' },                       // piazzale della fornace
      { sd: 1, s0: 93, s1: 128, style: 'shadeNet', gate: false },     // capannone bianco
      { sd: 1, s0: 128, s1: 158, style: 'none' },                     // giardino in ghiaia rossa
      { sd: 1, s0: 158, s1: 190, style: 'tallHedge' },
      { sd: 1, s0: 190, s1: 408, style: 'none' },                     // campi, fosso e capezzagne
      { sd: 1, s0: 408, s1: 470, style: 'chainLink' },                // prato col canestro
    ],
    polesFrom: 20, polesSide: 1,
    gardenTrees: 0.05,
    extras: fornaciExtras,
  },
  {
    key: 'umbertoEst', W2: 2.5, noMarks: true, // Piazza Umberto I, lato est: la piazza del mercato lastricata; sd -1 = ovest (giardino della villa)
    prepare: (map) => { for (const r of map.roads) if (r.name === 'Piazza Umberto I' && r.pts.some((p) => Math.hypot(p[0] + 156.1, p[1] + 36.6) < 1.5)) r.paved = [-153.1, -51.3, 4]; },
    route: [[-153.1, -51.3], [-156.1, -36.6], [-166.8, 37.1]],
    sidewalk: null, fence: (q, s) => s > 8, junctionFrom: 4,
    zones: [{ sd: -1, s0: 8, s1: 45, style: 'hedge', gate: false }, { sd: -1, s0: 45, s1: 60, style: 'hedge' }, { sd: -1, s0: 60, s1: 90, style: 'none' }, { sd: 1, s0: 0, s1: 90, style: 'none' }],
    polesFrom: false,
    extras: umbertoEstExtras,
  },
  {
    key: 'umbertoOvest', W2: 3.25, // Piazza Umberto I, lato ovest davanti al municipio (municipio e monumento in civici.js); sd -1 = ovest
    route: [[-195.4, -63.0], [-208.4, 11.5], [-214.4, 50.5]],
    sidewalk: null, fence: () => false, junctionFrom: 6,
    zebraS: [30],
    polesFrom: false,
    extras: umbertoOvestExtras,
  },
  {
    key: 'croce', W2: 2.4, noMarks: true, // via Benedetto Croce, da nord verso sud; sd -1 = est
    route: [[-122.2, -179.7], [-93.1, -350.4]],
    sidewalk: null, fence: (q, s) => s > 2, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 9, style: 'pebbleLow' }, { sd: -1, s0: 10, s1: 40, style: 'iron' }, { sd: -1, s0: 40, s1: 70, style: 'mesh' },
      { sd: -1, s0: 70, s1: 85, style: 'hedge' }, { sd: -1, s0: 85, s1: 101, style: 'iron' }, { sd: -1, s0: 106, s1: 136, style: 'galvMesh' },
      { sd: -1, s0: 136, s1: 144, style: 'none' }, { sd: -1, s0: 144, s1: 173, style: 'iron' },
      { sd: 1, s0: 0, s1: 20, style: 'wire', gate: false }, { sd: 1, s0: 20, s1: 35, style: 'tallHedge', gate: false }, { sd: 1, s0: 35, s1: 45, style: 'wildHedge' },
      { sd: 1, s0: 45, s1: 70, style: 'tallHedge' }, { sd: 1, s0: 70, s1: 75, style: 'photinia' }, { sd: 1, s0: 75, s1: 100, style: 'rustRail' },
      { sd: 1, s0: 100, s1: 108, style: 'none' }, { sd: 1, s0: 108, s1: 140, style: 'mesh' }, { sd: 1, s0: 140, s1: 150, style: 'none' }, { sd: 1, s0: 150, s1: 173, style: 'spear' },
    ],
    polesFrom: 10, polesSide: -1,
    extras: croceExtras,
  },
  {
    key: 'rossi', W2: 2.4, noMarks: true, // via Don Ottaviano Rossi, da via Croce verso ovest fino a via Fornaci; sd -1 = sud
    route: [[-104.6, -281.0], [-231.8, -304.0]],
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 45, style: 'mesh' }, { sd: -1, s0: 45, s1: 60, style: 'hedge' }, { sd: -1, s0: 60, s1: 72, style: 'modern' },
      { sd: -1, s0: 72, s1: 80, style: 'galvMesh' }, { sd: -1, s0: 80, s1: 90, style: 'hedge' }, { sd: -1, s0: 90, s1: 118, style: 'concrete' }, { sd: -1, s0: 118, s1: 130, style: 'none' },
      { sd: 1, s0: 0, s1: 35, style: 'photinia' }, { sd: 1, s0: 35, s1: 45, style: 'hedge' }, { sd: 1, s0: 45, s1: 62, style: 'openwork' },
      { sd: 1, s0: 62, s1: 70, style: 'hedge' }, { sd: 1, s0: 70, s1: 82, style: 'brickRail' }, { sd: 1, s0: 82, s1: 95, style: 'hedge' },
      { sd: 1, s0: 95, s1: 122, style: 'shadeNet', gate: false }, { sd: 1, s0: 122, s1: 130, style: 'none' },
    ],
    polesFrom: 4, polesSide: 1,
    extras: rossiExtras,
  },
  {
    key: 'quattro', W2: 2.5, noMarks: true, // via Quattro Novembre, da via Piave verso nord fino a via dei Fanti; sd -1 = ovest
    route: [[-200.8, 295.2], [-223.4, 421.7]],
    exclude: [367672165, 367675357, 367676085, 367675760, 367673568],
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 70, style: 'openwork' }, { sd: -1, s0: 70, s1: 108, style: 'hedge' }, { sd: -1, s0: 108, s1: 125, style: 'iron' },
      { sd: 1, s0: 0, s1: 30, style: 'galvMesh' }, { sd: 1, s0: 30, s1: 45, style: 'hedge' }, { sd: 1, s0: 45, s1: 55, style: 'modern' },
      { sd: 1, s0: 55, s1: 68, style: 'none' }, { sd: 1, s0: 68, s1: 84, style: 'galvMesh' }, { sd: 1, s0: 84, s1: 96, style: 'construction', gate: false },
      { sd: 1, s0: 96, s1: 125, style: 'galvMesh' },
    ],
    polesFrom: 30, polesSide: -1,
    extras: quattroExtras,
  },
  {
    key: 'trieste', W2: 2.5, noMarks: true, // via Trieste, da via Piave verso nord fino alla curva di via dei Fanti; sd -1 = ovest
    route: [[-243.3, 286.8], [-264.8, 414.8]],
    exclude: [367676085, 367675489],
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 25, style: 'chainLink' }, { sd: -1, s0: 25, s1: 45, style: 'shadeNet' }, { sd: -1, s0: 50, s1: 85, style: 'concrete' },
      { sd: -1, s0: 85, s1: 100, style: 'mesh' }, { sd: -1, s0: 100, s1: 105, style: 'none' }, { sd: -1, s0: 105, s1: 128, style: 'mesh', gate: false },
      { sd: 1, s0: 0, s1: 25, style: 'iron' }, { sd: 1, s0: 25, s1: 40, style: 'none' }, { sd: 1, s0: 40, s1: 60, style: 'oxideWall' },
      { sd: 1, s0: 60, s1: 75, style: 'shadeNet' }, { sd: 1, s0: 75, s1: 85, style: 'oxideWall' }, { sd: 1, s0: 85, s1: 95, style: 'hedge' },
      { sd: 1, s0: 95, s1: 126, style: 'creamCoping' },
    ],
    polesFrom: 4, polesSide: -1,
    extras: triesteExtras,
  },
  {
    key: 'trento', W2: 2.5, noMarks: true, // via Trento, da via Piave verso nord fino ai campi; sd -1 = ovest
    route: [[-349.8, 247.0], [-381.8, 415.1]],
    exclude: [367672186, 367670698, 367671621, 367670691, 367671875],
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 35, style: 'galvMesh', gate: false }, { sd: -1, s0: 35, s1: 95, style: 'hedge' }, { sd: -1, s0: 95, s1: 125, style: 'chainLink', gate: false },
      { sd: -1, s0: 125, s1: 171, style: 'hedge' },
      { sd: 1, s0: 0, s1: 40, style: 'scallop' }, { sd: 1, s0: 40, s1: 67, style: 'hedge' }, { sd: 1, s0: 67, s1: 75, style: 'none' },
      { sd: 1, s0: 75, s1: 100, style: 'hedge' }, { sd: 1, s0: 100, s1: 125, style: 'photinia' }, { sd: 1, s0: 125, s1: 171, style: 'galvMesh' },
    ],
    polesFrom: 10, polesSide: 1,
    extras: trentoExtras,
  },
  {
    key: 'fanti', W2: 2.9, // via dei Fanti, da est verso ovest fino alla curva su via Trieste; sd -1 = sud
    route: [[-116.9, 440.1], [-264.8, 414.8]],
    sidewalk: null, fence: (q, s) => s > 14, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 14, s1: 35, style: 'galvMesh' }, { sd: -1, s0: 35, s1: 90, style: 'hedge' }, { sd: -1, s0: 90, s1: 98, style: 'none' },
      { sd: -1, s0: 98, s1: 120, style: 'iron' }, { sd: -1, s0: 120, s1: 147, style: 'creamCoping' },
      { sd: 1, s0: 14, s1: 35, style: 'galvMesh' }, { sd: 1, s0: 35, s1: 60, style: 'modern' }, { sd: 1, s0: 60, s1: 68, style: 'none' },
      { sd: 1, s0: 68, s1: 100, style: 'whiteLattice' }, { sd: 1, s0: 100, s1: 148, style: 'mesh', gate: false },
    ],
    polesFrom: 80, polesSide: -1,
    extras: fantiExtras,
  },
  {
    key: 'pasubio', W2: 2.3, noMarks: true, // via Pasubio, da via Trento verso est e poi a nord fino al fondo cieco; sd -1 = sinistra
    route: [[-364.4, 319.2], [-327.6, 423.2]],
    sidewalk: null, fence: (q, s) => s > 4, junctionFrom: 6,
    zones: [
      { sd: -1, s0: 0, s1: 85, style: 'hedge' }, { sd: -1, s0: 85, s1: 95, style: 'fauxWood' }, { sd: -1, s0: 95, s1: 102, style: 'none' },
      { sd: -1, s0: 102, s1: 125, style: 'hedge' }, { sd: -1, s0: 125, s1: 147, style: 'none' },
      { sd: 1, s0: 0, s1: 55, style: 'hedge' }, { sd: 1, s0: 55, s1: 100, style: 'balustrade' }, { sd: 1, s0: 100, s1: 125, style: 'iron' },
      { sd: 1, s0: 125, s1: 146, style: 'hedge' },
    ],
    polesFrom: 30, polesSide: 1,
    extras: pasubioExtras,
  },
];

// ---------------------------------------------------------------- preparazione (prima della costruzione del mondo)
const PREP = [];
export function prepareStreets(map) {
  growVilla(map);
  prepCimiteroNord(map);
  for (const def of STREETS) {
    def.prepare?.(map);
    const res = def.route ? routeChain(map, def.route) : def.slice ? sliceChain(map, def.match, def.slice[0], def.slice[1]) : streetChain(map, def.match, def.start, def.maxLen);
    if (!res) { console.warn(`[vie] catena di '${def.key}' non trovata nella mappa: via saltata`); continue; }
    const { chain, roads } = res;
    for (const r of roads) r.w = def.narrow ? def.W2 * 2 : Math.max(r.w, def.W2 * 2); // narrow: la via è più stretta di quanto dice OSM
    const list = [];
    for (const bd of map.buildings) {
      if (DETAILED.has(bd.id) || def.exclude?.includes(bd.id)) continue; // exclude: edifici d'angolo lasciati alla via su cui si affacciano
      let cx = 0, cy = 0; for (const p of bd.poly) { cx += p[0]; cy += p[1]; } cx /= bd.poly.length; cy /= bd.poly.length;
      const pr = chain.project(cx, cy);
      if (pr.dist > 34 || pr.s < 2 || pr.s > chain.len - 2) continue;
      if ((bd.k === 'industrial' || bd.k === 'church') && !SPECS[bd.id] && !CUSTOM[bd.id]) continue;
      DETAILED.add(bd.id);
      list.push({ bd, pr });
      const spec = SPECS[bd.id];
      if (spec) SPEC_H.set(bd.id, spec.h);
    }
    for (const id of def.claim || []) { // edifici lontani dalla via ma ricostruiti con essa
      const bd = map.buildings.find((b) => b.id === id);
      if (!bd || DETAILED.has(id)) continue;
      DETAILED.add(id); list.push({ bd, pr: null });
      if (SPECS[id]) SPEC_H.set(id, SPECS[id].h);
    }
    PREP.push({ def, chain, roads, list });
  }
}

// ---------------------------------------------------------------- costruzione
export function buildStreets(scene, world, T) {
  const mats = world.landmarkMats || makeMats(T);
  const kit = new Kit();
  const ctx = makeCtx(world, 2500); // le vie arrivano fino al Brenta (x -2000)
  // i monumenti che si devono vedere da lontano (villa da via Marconi, fornace da via Roma) hanno materiali propri
  // che la nebbia attenua meno: per lei sono FAR_FOG volte più vicini (vedi fogScale in bridge.js)
  ctx.farKit = new Kit();
  for (const P of PREP) buildStreet(scene, world, P.def, P, kit, ctx);
  railLine(kit, world.collision, world.map, scene, ctx); // la linea fra la stazione e il bordo est, a nord del cimitero
  kit.build(scene, mats);
  const farMats = {};
  for (const [k, m] of Object.entries(mats)) { farMats[k] = m.clone(); farMats[k].userData.fogScale = FAR_FOG; }
  ctx.farKit.build(scene, farMats);
}

let roadDepth = () => -Infinity; // metri dentro la carreggiata più vicina (world.js), per gli arredi messi a mano
function buildStreet(scene, world, def, P, kit, ctx) {
  roadDepth = world.roadDepth;
  const { chain, roads, list } = P;
  const map = world.map, col = world.collision;
  const rand = mulberry(4242);
  const flat = []; // mesh con texture proprie (insegne, cartelli, murale)

  const planeMesh = (w, h, tex, transparent = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent, alphaTest: transparent ? 0.3 : 0 }));
    m.matrixAutoUpdate = false;
    return m;
  };
  ctx.plane = (F, x, y, z, w, h, tex) => {
    const m = planeMesh(w, h, tex);
    m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    scene.add(m); flat.push(m);
  };
  ctx.scene = scene;
  ctx.sign = (F, x, y, z, w, h, text, o = {}) => {
    const tex = textTex(text, { ...o, w: 512, h: o.h ?? Math.round(512 * h / w) });
    const m = planeMesh(w, h, tex, !o.bg);
    m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    scene.add(m); flat.push(m);
  };

  // --- edifici
  for (const { bd } of list) {
    if (CUSTOM[bd.id]) { CUSTOM[bd.id](FAR_IDS.has(bd.id) ? ctx.farKit : kit, bd, ctx); continue; }
    if (PLANTERS.has(bd.id)) {
      // aiuola rialzata in cemento con arbusti (foto 4)
      const poly = bd.poly.map(W);
      const h = 0.7;
      const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
      kit.add('matte', g, '#a8a397');
      const r2 = mulberry(bd.id);
      let cx = 0, cz = 0; for (const p of poly) { cx += p[0]; cz += p[1]; } cx /= poly.length; cz /= poly.length;
      for (let i = 0; i < 26; i++) {
        const p = poly[Math.floor(r2() * poly.length)], t = r2();
        const x = cx + (p[0] - cx) * t * 0.85, z = cz + (p[1] - cz) * t * 0.85;
        const s = 0.25 + r2() * 0.35;
        const b = new THREE.IcosahedronGeometry(s, 0); b.translate(x, h + s * 0.6, z);
        kit.add('leaf', b, r2() < 0.2 ? '#c94f6d' : ['#4d7a35', '#5f8a3a', '#3e6a2e'][Math.floor(r2() * 3)]);
      }
      bd.h = h; if (bd.collider) bd.collider.height = h;
      continue;
    }
    const s = SPECS[bd.id] || genericSpec(bd, mulberry(bd.id));
    SPEC_H.set(bd.id, s.h);
    if (s.skip) { bd.h = s.h; if (bd.collider) bd.collider.height = bd.h; continue; } // pezzo assorbito dalla pianta di un vicino (poly)
    if (s.poly) bd.poly = s.poly; // pianta corretta dal rilievo (OSM spezza o deforma l'edificio)
    palazzo(kit, ctx, bd, s);
    bd.h = s.h + 1.6; if (bd.collider) bd.collider.height = bd.h;
  }

  // --- altre strade (per incroci, passaggi pedonali, stop)
  const chainSet = new Set(roads);
  const others = [];
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
  for (const [x, y] of chain.p) { bx0 = Math.min(bx0, x - 60); bx1 = Math.max(bx1, x + 60); by0 = Math.min(by0, y - 60); by1 = Math.max(by1, y + 60); }
  for (const r of map.roads) {
    if (chainSet.has(r)) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      if (Math.max(a[0], b[0]) < bx0 || Math.min(a[0], b[0]) > bx1 || Math.max(a[1], b[1]) < by0 || Math.min(a[1], b[1]) > by1) continue;
      others.push({ a, b, r });
    }
  }
  const otherDist = (x, y) => {
    let best = Infinity;
    for (const { a, b, r } of others) {
      if (['path', 'footway', 'track', 'steps'].includes(r.t)) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      let u = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; u = Math.max(0, Math.min(1, u));
      best = Math.min(best, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) - r.w / 2);
    }
    return best;
  };
  const inBuilding = (x, y) => { const p = col.polyAt(x, -y); return p && p.data ? p : null; };
  const onRoad = (x, y, m = 0.1) => world.roadDepth(x, y) > m; // dentro una carreggiata qualsiasi, compresa la propria
  const W2 = def.W2; // semicarreggiata
  // ciclabile separata parallela alla via: distanza del suo asse dal centro strada su un lato (o null)
  const cyc = others.filter((o) => o.r.t === 'cycleway');
  const cycleOff = (q, sd) => {
    for (let d = W2 + 1; d < 13; d += 0.5) {
      const x = q.x + q.rx * sd * d, y = q.y + q.ry * sd * d;
      for (const { a, b } of cyc) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
        let u = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; u = Math.max(0, Math.min(1, u));
        if (Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < 0.5) return d;
      }
    }
    return null;
  };

  // --- segnaletica orizzontale
  const marks = [], markUv = [];
  const quad = (x, y, tx, ty, len, wid) => { // rettangolo centrato, asse lungo (tx,ty) in dati
    const nx = -ty, ny = tx;
    const p = [[-len / 2, -wid / 2], [len / 2, -wid / 2], [len / 2, wid / 2], [-len / 2, wid / 2]].map(([a, b]) => [x + tx * a + nx * b, -(y + ty * a + ny * b)]);
    marks.push(p[0][0], 0.115, p[0][1], p[1][0], 0.115, p[1][1], p[2][0], 0.115, p[2][1], p[0][0], 0.115, p[0][1], p[2][0], 0.115, p[2][1], p[3][0], 0.115, p[3][1]);
    markUv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };
  for (let s = 6; s < chain.len - 2 && !def.noMarks; s += 1.5) { // noMarks: stradina senza segnaletica
    const q = chain.at(s);
    if (otherDist(q.x, q.y) < 2.5) continue;
    // linee di bordo continue
    for (const sd of [-1, 1]) quad(q.x + q.rx * sd * (W2 - 0.3), q.y + q.ry * sd * (W2 - 0.3), q.tx, q.ty, 1.55, 0.12);
    // mezzeria tratteggiata 3 m pieno / 3 m vuoto; noCenter: stradina con le sole linee di bordo
    if (!def.noCenter && Math.floor(s / 1.5) % 4 < 2) quad(q.x, q.y, q.tx, q.ty, 1.53, 0.12);
  }
  const zebra = (x, y, tx, ty, w) => { // strisce parallele all'asse della strada attraversata
    const nx = -ty, ny = tx;
    for (let o = -w / 2 + 0.5; o <= w / 2 - 0.4; o += 1.0) quad(x + nx * o, y + ny * o, tx, ty, 3.0, 0.5);
  };
  const stopAt = (x, y, tx, ty, w, text = true) => { // linea d'arresto + scritta STOP (verso di marcia tx,ty)
    const nx = -ty, ny = tx;
    quad(x - nx * w * 0.25, y - ny * w * 0.25, nx, ny, w * 0.5, 0.5);
    if (!text) return;
    const c = { x: x - nx * w * 0.25 - tx * 2.1, y: y - ny * w * 0.25 - ty * 2.1 };
    const m = planeMesh(Math.min(2.2, w * 0.42), 2.2, stopTex(), true);
    Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10, roughness: 0.8 }); // sopra l'asfalto anche a vista radente
    m.matrix.makeRotationY(Math.atan2(-tx, ty)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).setPosition(c.x, 0.12, -c.y);
    scene.add(m);
  };
  // passaggi pedonali su via Chiesa (foto 1, 2, 7) e sulle laterali
  const onChain = ([x, y]) => chain.at(chain.project(x, y).s);
  const zebras = [...(def.zebras || []).map(onChain), ...(def.zebraS || []).map((s) => chain.at(s))].map((q) => { zebra(q.x, q.y, q.tx, q.ty, W2 * 2); return q; });
  if (def.endStop) { // stop in fondo alla via
    const q = chain.at(chain.len - W2 - 4.5);
    stopAt(q.x, q.y, q.tx, q.ty, W2 * 2);
  }
  // imbocchi delle laterali: stop e strisce
  const junctions = [];
  for (const { a, b, r } of others) {
    if (['path', 'footway', 'track', 'steps', 'cycleway', 'service', 'trunk', 'trunk_link'].includes(r.t)) continue; // la statale non ha stop né strisce
    for (const [p, q] of [[a, b], [b, a]]) {
      const pr = chain.project(p[0], p[1]);
      if (pr.dist > 1.5 || pr.s < (def.junctionFrom ?? 30) || pr.s > chain.len - 3) continue; // la piazza ha già la sua segnaletica
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 8) continue;
      const tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; // verso l'esterno della laterale
      junctions.push({ p, tx, ty, r });
      const zx = p[0] + tx * (W2 + 2.2), zy = p[1] + ty * (W2 + 2.2);
      zebra(zx, zy, tx, ty, r.w);
      if (l > W2 + 5.5) stopAt(p[0] + tx * (W2 + 4.7), p[1] + ty * (W2 + 4.7), -tx, -ty, r.w, l > W2 + 8.5); // la linea d'arresto sta prima delle strisce
    }
  }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(marks, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(markUv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, (markMat ||= asRoad(new THREE.MeshStandardMaterial({ color: '#e9e8e2', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 }), 'paint')));
    m.receiveShadow = true; scene.add(m);
  }

  // --- marciapiedi nel tratto del centro (foto 1-4)
  for (let s = 4; s < chain.len; s += 1) {
    const q = chain.at(s);
    const sw = def.sidewalk && def.sidewalk(q, s); // true = entrambi i lati, ±1 = solo quel lato
    if (!sw) continue;
    if (otherDist(q.x, q.y) < 1.5) continue;
    for (const sd of [-1, 1]) {
      if (sw !== true && sw !== sd) continue;
      const x = q.x + q.rx * sd * (W2 + 0.75), y = q.y + q.ry * sd * (W2 + 0.75);
      if (inBuilding(x, y) || inBuilding(x + q.rx * sd * 0.6, y + q.ry * sd * 0.6)) continue;
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(x, 0, -y);
      kit.box('matte', def.sidewalkCol || '#a49a90', -0.52, 0.52, 0, 0.14, -0.75, 0.75);
      kit.box('matte', '#c9c4bb', -0.52, 0.52, 0.14, 0.16, -0.75 * sd - 0.08, -0.75 * sd + 0.08);
    }
  }
  kit.base = new THREE.Matrix4();
  // --- fasce pavimentate tra carreggiata e case (asfalto fino al muro, cortili in autobloccanti): coprono il prato
  for (const pv of def.pave || []) {
    if (pv.mat) { // superficie con texture: un'unica striscia continua con UV in metri, così il disegno non si spezza
      const tile = TILE[pv.mat] || 1, w = pv.w ?? 3, o0 = W2 - 0.05, sd = pv.sd, pos = [], uv = [];
      const P = (s, o) => { const q = chain.at(Math.min(s, chain.len - 0.01)); return [q.x + q.rx * sd * o, 0.05, -(q.y + q.ry * sd * o)]; };
      for (let s = pv.s0; s < pv.s1; s += 1) {
        const s1 = Math.min(s + 1, pv.s1), a = P(s, o0), b = P(s, o0 + w), c = P(s1, o0 + w), d = P(s1, o0);
        const ua = [s / tile, 0], ub = [s / tile, w / tile], uc = [s1 / tile, w / tile], ud = [s1 / tile, 0];
        // verso l'alto: il prodotto vettoriale dipende dal lato della strada
        const up = ((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2])) > 0;
        const tri = up ? [a, b, c, a, c, d] : [a, c, b, a, d, c], tuv = up ? [ua, ub, uc, ua, uc, ud] : [ua, uc, ub, ua, ud, uc];
        for (const p of tri) pos.push(...p);
        for (const t of tuv) uv.push(...t);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      kit.base = new THREE.Matrix4(); // la fascia precedente lascia la matrice dell'ultimo box
      kit.add(pv.mat, g, pv.col || '#ffffff');
      continue;
    }
    for (let s = pv.s0; s < pv.s1; s += 1) {
      const q = chain.at(Math.min(s + 0.5, chain.len - 0.01)), w = pv.w ?? 3, o0 = W2 - 0.05, sd = pv.sd;
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(q.ty, q.tx)).setPosition(q.x + q.rx * sd * (o0 + w / 2), 0, -(q.y + q.ry * sd * (o0 + w / 2)));
      kit.box('matte', pv.col || '#6a6864', -0.52, 0.52, 0, 0.025, -w / 2, w / 2);
    }
  }
  kit.base = new THREE.Matrix4();

  // --- recinzioni dei giardini (foto 5-12): muretti con ringhiera, sassi di fiume, siepi
  const styleOf = (id) => {
    const forced = FENCE_STYLE[id];
    if (forced) return forced;
    const r = mulberry(id)();
    return r < 0.3 ? 'pebble' : r < 0.55 ? 'concrete' : r < 0.8 ? 'hedge' : 'railing';
  };
  const fenceRuns = [];
  const zones = (def.zones || []).map((z) => {
    const a = z.s0 ?? chain.project(...z.from).s, b = z.s1 ?? chain.project(...z.to).s;
    return { ...z, s0: Math.min(a, b), s1: Math.max(a, b) };
  });
  for (const sd of [-1, 1]) {
    // 1) un'ipotesi di recinzione per ogni metro: punto, stile e lotto, oppure il motivo per cui manca
    const slots = [];
    for (let s = 2; s < chain.len - 1; s += 1) {
      const q = chain.at(s);
      const zone = zones.find((z) => z.sd === sd && s >= z.s0 && s <= z.s1);
      if (!zone && !def.fence(q, s, sd)) { slots.push({ hard: true }); continue; }
      const co = def.cycleFence ? cycleOff(q, sd) : null;
      const off = co ? co + 3.8 : W2 + (def.fenceOff ?? 1.4); // oltre la ciclabile, se c'è (abbastanza lontano da non toccarla)
      const x = q.x + q.rx * sd * off, y = q.y + q.ry * sd * off;
      const pt = { x, y, tx: q.tx, ty: q.ty, rx: q.rx * sd, ry: q.ry * sd };
      // ostacoli veri: un'altra strada (accesso, laterale) o un edificio sulla linea della recinzione o verso la strada
      if (otherDist(x, y) <= 2.0 || onRoad(x, y) || inBuilding(x, y) || inBuilding(x - q.rx * sd * 0.9, y - q.ry * sd * 0.9)) { slots.push({ hard: true }); continue; }
      if (zone?.style === 'none') { slots.push({ hard: true }); continue; }
      // casa a ridosso della recinzione: qui da sola non si mette, ma si può usare per ricucire due tratti
      if (inBuilding(x + q.rx * sd * 1.6, y + q.ry * sd * 1.6)) { slots.push({ soft: true, pt }); continue; }
      if (zone) { slots.push({ pt, style: zone.style, oid: 'z' + zone.s0, zone }); continue; }
      // proprietario del lotto: primo edificio cercando verso l'esterno
      let owner = null;
      for (let d = 2; d < 26 && !owner; d += 1.5) owner = inBuilding(x + q.rx * sd * d, y + q.ry * sd * d);
      if (!owner) { slots.push({ soft: true, pt }); continue; }
      const style = styleOf(owner.data.id);
      if (style === 'none') { slots.push({ hard: true }); continue; }
      slots.push({ pt, style, oid: owner.data.id });
    }
    // 2) ricucitura: i buchi brevi (fino a 8 m) tra due tratti di recinzione, senza ostacoli veri, prendono lo stile del tratto precedente
    for (let i = 0; i < slots.length; i++) {
      if (!slots[i].style) continue;
      let j = i + 1;
      while (j < slots.length && slots[j].soft) j++;
      if (j > i + 1 && j - i - 1 <= 8 && j < slots.length && slots[j].style) {
        for (let k = i + 1; k < j; k++) Object.assign(slots[k], { style: slots[i].style, oid: slots[i].oid, zone: slots[i].zone, soft: false });
      }
    }
    // 3) tratti continui con lo stesso stile e lo stesso lotto
    let run = null;
    for (const sl of slots) {
      if (!sl.style) { run = null; continue; }
      if (!run || run.style !== sl.style || run.owner !== sl.oid) { run = { style: sl.style, owner: sl.oid, pts: [], sd, gate: sl.zone ? sl.zone.gate !== false : true, green: sl.zone?.green }; fenceRuns.push(run); }
      run.pts.push(sl.pt);
    }
  }
  for (const run of fenceRuns) {
    const n = run.pts.length;
    if (n < 2) continue;
    const gateAt = n > 9 && run.gate ? Math.floor(n / 2) : -1;
    run.pts.forEach((p, i) => {
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.ty, p.tx)).setPosition(p.x, 0, -p.y);
      const x0 = -0.51, x1 = 0.51, ends = [i === 0, i === n - 1];
      if (i === gateAt) { // cancello con pilastri (e vasi sui pilastri delle ville)
        for (const px of [x0, x1]) {
          kit.box(run.style === 'pebble' ? 'pebble' : 'plaster', run.style === 'pebble' ? '#ffffff' : '#e8e4dc', px - 0.25, px + 0.25, 0, 1.9, -0.25, 0.25);
          kit.box('matte', '#e3ded2', px - 0.3, px + 0.3, 1.9, 2.0, -0.3, 0.3);
          if (run.style === 'pebble') urn(kit, px, 2.0, 0);
        }
        railing(kit, x0 + 0.25, x1 - 0.25, 0.05, 0, 1.6, 0.1, '#1e1e1e');
        return;
      }
      if (run.style === 'pebble') {
        kit.box('pebble', '#ffffff', x0, x1, 0, 0.9, -0.2, 0.2);
        kit.box('brick', '#d08a6a', x0, x1, 0.9, 1.0, -0.22, 0.22);
        railing(kit, x0, x1, 1.0, 0, 0.8, 0.14, '#222');
      } else if (run.style === 'concrete') {
        kit.box('plaster', '#e7e4dc', x0, x1, 0, 0.8, -0.15, 0.15);
        kit.box('matte', '#d6d2c8', x0, x1, 0.8, 0.86, -0.18, 0.18);
        railing(kit, x0, x1, 0.86, 0, 0.9, 0.12, '#3a3a38');
      } else if (run.style === 'hedge') { // muretto e siepe di ligustro
        kit.box('plaster', '#d9d5cc', x0, x1, 0, 0.45, -0.15, 0.15);
        hedgeBox(kit, x0, x1, 0.45, 1.7, -0.45, 0.45, 'box', { ends });
      } else if (run.style === 'modern') { // muretto in cemento e pannelli grigio antracite a doghe
        kit.box('matte', '#bdbab3', x0, x1, 0, 0.55, -0.15, 0.15);
        kit.box('dark', '#4a4e54', x0, x1, 0.55, 1.6, -0.03, 0.03);
        for (const yy of [0.8, 1.05, 1.3]) kit.box('matte', '#8a8f94', x0 + 0.1, x1 - 0.1, yy, yy + 0.03, 0.03, 0.04);
        if (i % 2 === 0) kit.box('matte', '#c9c6bf', x0 - 0.18, x0 + 0.18, 0, 1.75, -0.2, 0.2);
      } else if (run.style === 'mesh') { // muretto e rete metallica verde a pannelli
        kit.box('plaster', '#d5d2ca', x0, x1, 0, 0.5, -0.12, 0.12);
        kit.box('dark', '#3e5a45', x0, x1, 0.5, 1.6, -0.01, 0.01);
        if (i % 2 === 0) kit.box('dark', '#3e5a45', x0 - 0.03, x0 + 0.03, 0.5, 1.7, -0.03, 0.03);
      } else if (run.style === 'tallHedge') { // siepe alta di lauro
        hedgeBox(kit, x0, x1, 0, 3.0 + rand() * 0.3, -0.6, 0.6, 'laurel', { ends });
      } else if (run.style === 'leyland') { // siepe alta di cipresso di Leyland sulla rete
        hedgeBox(kit, x0, x1, 0, 3.1 + rand() * 0.25, -0.7, 0.7, 'leyland', { ends });
      } else if (run.style === 'wildHedge') { // siepe incolta e mista (fotinia, lauro, rampicanti) davanti ai ruderi
        hedgeBox(kit, x0, x1, 0, 2.3 + rand() * 0.9, -0.8, 0.8, 'wild', { ends });
      } else if (run.style === 'balustrade') { // balaustra in cemento a colonnine
        kit.box('matte', '#c9c3b6', x0, x1, 0, 0.3, -0.15, 0.15);
        for (let k = x0 + 0.1; k < x1; k += 0.16) { const g = new THREE.CylinderGeometry(0.045, 0.06, 0.8, 6); g.translate(k, 0.7, 0); kit.add('matte', g, '#d6d0c2'); }
        kit.box('matte', '#c9c3b6', x0, x1, 1.1, 1.22, -0.14, 0.14);
        if (i % 3 === 0) kit.box('matte', '#c2bcae', x0 - 0.15, x0 + 0.15, 0, 1.3, -0.18, 0.18);
      } else if (run.style === 'whiteRail') { // ringhiera bianca lavorata su muretto, pilastrini rosa
        kit.box('plaster', '#efe2da', x0, x1, 0, 0.4, -0.13, 0.13);
        railing(kit, x0, x1, 0.4, 0, 1.0, 0.09, '#f2f2ee');
        kit.box('dark', '#f2f2ee', x0, x1, 0.75, 0.8, -0.02, 0.02);
        if (i % 3 === 0) kit.box('plaster', '#e3b9b0', x0 - 0.18, x0 + 0.18, 0, 1.5, -0.18, 0.18);
      } else if (run.style === 'brickPebble') { // pilastri in mattoni, specchiature in sassi, ringhiera
        kit.box('pebble', '#ffffff', x0, x1, 0, 0.8, -0.16, 0.16);
        railing(kit, x0, x1, 0.8, 0, 0.8, 0.12, '#2a2a2a');
        if (i % 3 === 0) { kit.box('brick', '#ffffff', x0 - 0.22, x0 + 0.22, 0, 1.4, -0.22, 0.22); kit.box('matte', '#d9d4c8', x0 - 0.26, x0 + 0.26, 1.4, 1.48, -0.26, 0.26); }
      } else if (run.style === 'brickPebbleTall') { // muro alto: cornice in mattoni e specchiature in sassi (via Marconi)
        kit.box('brick', '#ffffff', x0, x1, 0, 0.35, -0.2, 0.2);
        kit.box('pebble', '#ffffff', x0, x1, 0.35, 1.75, -0.17, 0.17);
        kit.box('brick', '#ffffff', x0 - 0.02, x1 + 0.02, 1.75, 1.95, -0.24, 0.24);
        if (i % 4 === 0) { kit.box('brick', '#ffffff', x0 - 0.3, x0 + 0.3, 0, 2.05, -0.27, 0.27); kit.box('matte', '#b9a48e', x0 - 0.34, x0 + 0.34, 2.05, 2.13, -0.31, 0.31); }
      } else if (run.style === 'brickRail') { // muretto e pilastri in mattoni con cappello in pietra, ringhiera nera
        kit.box('brick', '#ffffff', x0, x1, 0, 0.5, -0.15, 0.15);
        kit.box('matte', '#d9d4c8', x0, x1, 0.5, 0.56, -0.17, 0.17);
        railing(kit, x0, x1, 0.56, 0, 1.0, 0.11, '#232323');
        if (i % 3 === 0) { kit.box('brick', '#ffffff', x0 - 0.22, x0 + 0.22, 0, 1.45, -0.22, 0.22); kit.box('matte', '#e9e5dc', x0 - 0.27, x0 + 0.27, 1.45, 1.55, -0.27, 0.27); }
      } else if (run.style === 'construction') { // rete arancione da cantiere su paletti
        kit.box('matte', '#e5622c', x0, x1, 0.1, 1.25, -0.01, 0.01);
        if (i % 2 === 0) kit.box('dark', '#5a5a5a', x0 - 0.03, x0 + 0.03, 0, 1.35, -0.03, 0.03);
      } else if (run.style === 'parkRail') { // parco della villa: muretto in pietra, pilastri e cancellata in ferro
        kit.box('matte', '#a9a499', x0, x1, 0, 0.75, -0.2, 0.2);
        kit.box('matte', '#bdb8ac', x0, x1, 0.75, 0.82, -0.23, 0.23);
        railing(kit, x0, x1, 0.82, 0, 1.4, 0.13, '#5a3d2c');
        if (i % 6 === 0) { kit.box('matte', '#b9b4a8', x0 - 0.3, x0 + 0.3, 0, 2.4, -0.3, 0.3); kit.box('matte', '#c9c4b8', x0 - 0.36, x0 + 0.36, 2.4, 2.55, -0.36, 0.36); }
      } else if (run.style === 'pinkPillar') { // muretto rosa, rete metallica, pilastri rosa (via Roma)
        kit.box('plaster', '#e2a08c', x0, x1, 0, 0.45, -0.15, 0.15);
        kit.box('dark', '#5a5f63', x0, x1, 0.45, 1.75, -0.02, 0.02);
        if (i % 3 === 0) { kit.box('plaster', '#e2a08c', x0 - 0.22, x0 + 0.22, 0, 1.95, -0.22, 0.22); kit.box('matte', '#ead6c8', x0 - 0.26, x0 + 0.26, 1.95, 2.03, -0.26, 0.26); }
      } else if (run.style === 'plasterPillar') { // muretto intonacato, ringhiera nera, pilastri bianchi (via Dante, F_057-F_078)
        kit.box('plaster', '#ece8df', x0, x1, 0, 0.6, -0.15, 0.15);
        railing(kit, x0, x1, 0.6, 0, 1.0, 0.12, '#222');
        if (i % 3 === 0) { kit.box('plaster', '#f0ece4', x0 - 0.22, x0 + 0.22, 0, 1.8, -0.22, 0.22); kit.box('matte', '#d9d4c8', x0 - 0.26, x0 + 0.26, 1.8, 1.88, -0.26, 0.26); }
      } else if (run.style === 'yellowWall') { // muretto giallo pieno (F_036)
        kit.box('plaster', '#e6c65a', x0, x1, 0, 1.2, -0.15, 0.15);
        kit.box('matte', '#d8d2c6', x0, x1, 1.2, 1.26, -0.18, 0.18);
      } else if (run.style === 'panelWall') { // muro alto a pannelli di cemento beige (F_159)
        kit.box('matte', '#e2d6c2', x0, x1, 0, 2.0, -0.1, 0.1);
        if (i % 3 === 0) kit.box('matte', '#d6cab4', x0 - 0.2, x0 + 0.2, 0, 2.15, -0.2, 0.2);
      } else if (run.style === 'picket') { // staccionata bianca con siepe dietro (F_118)
        for (let x = x0 + 0.05; x < x1; x += 0.17) kit.box('matte', '#f4f4f0', x, x + 0.08, 0, 1.0, -0.02, 0.02);
        for (const yy of [0.3, 0.8]) kit.box('matte', '#f4f4f0', x0, x1, yy, yy + 0.07, -0.05, -0.02);
        hedgeBox(kit, x0, x1, 0, 1.5, run.sd * 0.35, run.sd * 1.1, 'box', { ends });
      } else if (run.style === 'fieldMesh') { // cordolo basso e rete sui paletti verso i campi (B_461-B_504)
        kit.box('matte', '#c9c5bb', x0, x1, 0, 0.35, -0.1, 0.1);
        kit.box('dark', '#3e4a40', x0, x1, 0.35, 1.35, -0.01, 0.01);
        if (i % 2 === 0) kit.box('dark', '#4a4f4a', x0 - 0.03, x0 + 0.03, 0.35, 1.45, -0.03, 0.03);
      } else if (run.style === 'pebbleLow') { // muro in sassi di fiume con copertina in mattoni
        kit.box('pebble', '#ffffff', x0, x1, 0, 1.0, -0.2, 0.2);
        kit.box('brick', '#ffffff', x0, x1, 1.0, 1.15, -0.24, 0.24);
        if (i % 4 === 0) kit.box('brick', '#ffffff', x0 - 0.25, x0 + 0.25, 0, 1.3, -0.26, 0.26);
      } else if (run.style === 'chainLink') { // cordolo in cemento e rete a maglie sciolte grigia (scuola, foto 2)
        kit.box('matte', '#c9c5bb', x0, x1, 0, 0.3, -0.12, 0.12);
        for (let x = x0 + 0.04; x < x1; x += 0.12) kit.box('metal', '#8d9298', x - 0.008, x + 0.008, 0.3, 1.9, -0.008, 0.008); // maglie (semplificate)
        for (const yy of [0.7, 1.1, 1.5]) kit.box('metal', '#8d9298', x0, x1, yy - 0.008, yy + 0.008, -0.008, 0.008);
        kit.box('metal', '#8d9298', x0, x1, 1.86, 1.9, -0.03, 0.03);
        if (i % 2 === 0) kit.box('metal', '#8d9298', x0 - 0.03, x0 + 0.03, 0.3, 1.95, -0.03, 0.03);
      } else if (run.style === 'redRail') { // muretto e recinzione in ferro rossa (foto 40, lato est)
        kit.box('plaster', '#e2ddd2', x0, x1, 0, 0.5, -0.14, 0.14);
        railing(kit, x0, x1, 0.5, 0, 1.1, 0.12, '#9a2a24');
        kit.box('metal', '#9a2a24', x0, x1, 1.55, 1.6, -0.03, 0.03);
      } else if (run.style === 'yellowPillarRail') { // muretto giallo basso, pilastri e ringhiera scura (foto 30, 44)
        kit.box('plaster', '#e8c862', x0, x1, 0, 0.6, -0.15, 0.15);
        kit.box('matte', '#ddd6c8', x0, x1, 0.6, 0.66, -0.17, 0.17);
        railing(kit, x0, x1, 0.66, 0, 0.95, 0.12, '#2a2a28');
        if (i % 3 === 0) { kit.box('plaster', '#e8c862', x0 - 0.22, x0 + 0.22, 0, 1.6, -0.22, 0.22); kit.box('matte', '#ddd6c8', x0 - 0.26, x0 + 0.26, 1.6, 1.68, -0.26, 0.26); }
      } else if (run.style === 'wood') { // staccionata in legno a doghe orizzontali (foto 52)
        kit.box('matte', '#c9c5bb', x0, x1, 0, 0.25, -0.1, 0.1);
        for (const yy of [0.4, 0.7, 1.0, 1.3]) kit.box('matte', '#8a6440', x0, x1, yy, yy + 0.2, -0.03, 0.03);
        if (i % 2 === 0) kit.box('matte', '#6e4e30', x0 - 0.05, x0 + 0.05, 0, 1.55, -0.06, 0.06);
      } else if (run.style === 'guardrail' || run.style === 'guardRust') { // guardrail a nastro su paletti (via Angelo Velo)
        const zr = -run.sd * 0.12;
        if (i % 2 === 0) kit.box('metal', '#8f9498', x0 - 0.05, x0 + 0.05, 0, 0.78, zr - 0.05 + run.sd * 0.12, zr + 0.05 + run.sd * 0.12);
        kit.box('metal', '#b9bdc0', x0, x1, 0.42, 0.74, zr - 0.04, zr + 0.04);
        kit.box('metal', '#a9adb0', x0, x1, 0.52, 0.64, zr - 0.07, zr - 0.04);
        if (run.style === 'guardRust') { // ringhiera arrugginita più indietro
          const zb = run.sd * 1.4;
          for (const yy of [0.5, 1.05]) kit.box('metal', '#7a4a2e', x0, x1, yy, yy + 0.06, zb - 0.03, zb + 0.03);
          if (i % 2 === 0) kit.box('metal', '#6a3e26', x0 - 0.04, x0 + 0.04, 0, 1.15, zb - 0.04, zb + 0.04);
        }
      } else if (run.style === 'brickWall') { // muro alto in mattoni con la copertina (s 470-530)
        kit.box('brick', '#ffffff', x0, x1, 0, 2.1, -0.17, 0.17);
        kit.box('matte', '#c9bfae', x0, x1, 2.1, 2.2, -0.2, 0.2);
        if (i % 5 === 0) kit.box('brick', '#ffffff', x0 - 0.25, x0 + 0.25, 0, 2.4, -0.25, 0.25);
      } else if (run.style === 'woodPicket') { // staccionata di legno ingrigito (s 820-940)
        for (let x = x0 + 0.03; x < x1; x += 0.13) kit.box('matte', ['#9a8c76', '#8a7e6a'][Math.round(x * 10) % 2], x, x + 0.08, 0, 1.15 + ((Math.round(x * 31) % 3) * 0.03), -0.015, 0.015);
        for (const yy of [0.3, 0.85]) kit.box('matte', '#7a6e5a', x0, x1, yy, yy + 0.08, -0.05, -0.015);
      } else if (run.style === 'pipeRail') { // ringhiera a tubi sopra la roggia
        kit.box('matte', '#c9c5bb', x0, x1, 0, 0.3, -0.15, 0.15);
        for (const yy of [0.7, 1.1]) kit.box('metal', '#8d9298', x0, x1, yy, yy + 0.05, -0.025, 0.025);
        if (i % 2 === 0) kit.box('metal', '#8d9298', x0 - 0.03, x0 + 0.03, 0.3, 1.15, -0.03, 0.03);
      } else if (run.style === 'wire') { // paletti e fili verso i campi aperti (via Giovanni XXIII, s 200)
        if (i % 3 === 0) kit.box('dark', '#4a4f4a', x0 - 0.025, x0 + 0.025, 0, 1.45, -0.025, 0.025);
        for (const yy of [0.35, 0.8, 1.25]) kit.box('metal', '#6d7276', x0, x1, yy - 0.006, yy + 0.006, -0.006, 0.006);
      } else if (run.style === 'fauxWood') { // muretto e staccionata in cemento "finto legno" a rami intrecciati (via Giovanni XXIII, s 620)
        kit.box('matte', '#d2cdc2', x0, x1, 0, 0.45, -0.14, 0.14);
        for (const yy of [0.62, 1.05]) kit.box('matte', '#bfb6a6', x0, x1, yy, yy + 0.08, -0.05, 0.05);
        for (let k = 0; k < 3; k++) {
          const g = new THREE.BoxGeometry(0.06, 0.72, 0.06); g.rotateZ((k % 2 ? 1 : -1) * 0.55); g.translate(x0 + 0.17 + k * 0.34, 0.86, 0); kit.add('matte', g, '#c6bdad');
        }
        if (i % 3 === 0) kit.box('matte', '#b9b0a0', x0 - 0.1, x0 + 0.1, 0.45, 1.3, -0.1, 0.1);
      } else if (run.style === 'shadeNet') { // rete metallica coperta da telo ombreggiante verde (s 110-125, lato est)
        kit.box('matte', '#c9c5bb', x0, x1, 0, 0.3, -0.12, 0.12);
        kit.box('matte', '#2f5a3a', x0, x1, 0.3, 1.9, -0.01, 0.01);
        if (i % 2 === 0) kit.box('metal', '#8d9298', x0 - 0.03, x0 + 0.03, 0.3, 2.0, -0.03, 0.03);
      } else if (run.style === 'photinia') { // muretto in cemento e siepe di fotinia con le punte rosse
        kit.box('matte', '#cfcac0', x0, x1, 0, 0.6, -0.14, 0.14);
        hedgeBox(kit, x0, x1, 0.6, 1.9 + rand() * 0.2, run.sd * 0.15, run.sd * 1.0, 'photinia', { ends });
      } else if (run.style === 'mzRail') { // muretto in cemento, pilastrini bianchi e ringhiera grigia a bacchette (via Manzoni)
        kit.box('matte', '#d4d0c6', x0, x1, 0, 0.55, -0.13, 0.13);
        kit.box('matte', '#e2dfd8', x0 - 0.01, x1 + 0.01, 0.55, 0.6, -0.15, 0.15);
        if (i % 3 === 0) { kit.box('plaster', '#f2f0ea', x0 - 0.17, x0 + 0.17, 0, 1.45, -0.17, 0.17); kit.box('matte', '#e2dfd8', x0 - 0.2, x0 + 0.2, 1.45, 1.52, -0.2, 0.2); }
        for (let x = x0 + 0.06; x < x1; x += 0.12) kit.box('metal', '#5e6266', x - 0.012, x + 0.012, 0.6, 1.35, -0.012, 0.012);
        kit.box('metal', '#5e6266', x0, x1, 1.33, 1.37, -0.025, 0.025);
        if (run.green) hedgeBox(kit, x0, x1, 0, 1.6 + rand() * 0.2, run.sd * 0.25, run.sd * 0.95, run.green, { ends });
      } else if (run.style === 'panelGate') { // cancelli e recinzione in lamiera grigia piena con la rosa dei venti (via Manzoni, s 160)
        kit.box('matte', '#cfcbc2', x0, x1, 0, 0.25, -0.12, 0.12);
        kit.box('matte', '#8a8e90', x0, x1, 0.25, 1.55, -0.03, 0.03);
        for (const yy of [0.25, 1.52]) kit.box('matte', '#74787a', x0, x1, yy, yy + 0.04, -0.04, 0.04);
        if (i % 4 === 0) { kit.box('plaster', '#f2f0ea', x0 - 0.2, x0 + 0.2, 0, 1.7, -0.2, 0.2); kit.box('matte', '#e2dfd8', x0 - 0.23, x0 + 0.23, 1.7, 1.77, -0.23, 0.23); }
        if (i % 4 === 2) { // rosa dei venti a quattro punte, chiara, sulla lamiera (entrambe le facce)
          for (const zz of [-0.035, 0.035]) for (const [ax, ay] of [[1, 0], [0, 1]]) {
            const g = new THREE.BufferGeometry(), c = [0, 0.9], r = 0.3, w = 0.06;
            const P = [[c[0] + ax * r, c[1] + ay * r], [c[0] - ay * w, c[1] + ax * w], [c[0] - ax * r, c[1] - ay * r], [c[0] + ay * w, c[1] - ax * w]];
            g.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], zz, ...P[1], zz, ...P[2], zz, ...P[0], zz, ...P[2], zz, ...P[3], zz], 3)); g.computeVertexNormals();
            kit.add('matte', g, '#d6d8d0');
          }
        }
      } else if (run.style === 'ivyMesh') { // rete metallica sommersa dall'edera, su muretto (via Manzoni, s 140)
        kit.box('matte', '#c6c1b6', x0, x1, 0, 0.35, -0.12, 0.12);
        if (i % 3 === 0) kit.box('metal', '#5a5e5a', x0 - 0.025, x0 + 0.025, 0.35, 1.7, -0.025, 0.025);
        hedgeBox(kit, x0, x1, 0.3, 1.65 + rand() * 0.25, -0.32, 0.32, 'ivy', { ends, dens: 1.1 });
      } else if (run.style === 'gabion') { // gabbioni di ciottoli nella rete zincata (via Chiesa, s 340)
        kit.box('pebble', '#ffffff', x0, x1, 0, 1.1, -0.25, 0.25);
        for (const zz of [-0.26, 0.26]) {
          for (const yy of [0.02, 0.37, 0.73, 1.09]) kit.box('metal', '#9a9ea2', x0, x1, yy, yy + 0.012, zz - 0.006, zz + 0.006);
          for (let x = x0; x < x1; x += 0.255) kit.box('metal', '#9a9ea2', x, x + 0.012, 0, 1.1, zz - 0.006, zz + 0.006);
        }
        kit.box('metal', '#a8acb0', x0, x1, 1.1, 1.112, -0.26, 0.26);
      } else if (run.style === 'rustRail') { // muretto in cemento e ringhiera arrugginita (via Chiesa, s 400)
        kit.box('matte', '#c6c1b6', x0, x1, 0, 0.5, -0.14, 0.14);
        railing(kit, x0, x1, 0.5, 0, 1.0, 0.12, '#7a4a2e');
      } else if (run.style === 'greyWall') { // muro intonacato grigio, macchiato dall'umidità
        kit.box('plaster', '#bdb9b0', x0, x1, 0, 1.15, -0.13, 0.13);
        kit.box('matte', '#a9a59c', x0 - 0.01, x1 + 0.01, 1.15, 1.22, -0.16, 0.16);
        if (rand() < 0.3) kit.box('matte', '#8f8c84', x0, x1, 0, 0.18 + rand() * 0.3, -0.135, 0.135);
      } else if (run.style === 'tileWall') { // muro giallo su zoccolo di sassi, coperto di coppi (via Verdi)
        kit.box('pebble', '#ffffff', x0, x1, 0, 0.35, -0.17, 0.17);
        kit.box('plaster', '#e2c97e', x0, x1, 0.35, 1.9, -0.15, 0.15);
        const g = new THREE.CylinderGeometry(0.13, 0.13, x1 - x0, 8, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.translate((x0 + x1) / 2, 1.9, 0); kit.add('roof', g, '#a8583e');
      } else if (run.style === 'greenSheet') { // lamiera verde del cantiere/deposito (via Chiesa, s 140)
        for (let x = x0; x < x1 - 0.01; x += 0.2) kit.box('metal', (Math.round((x - x0) / 0.2) % 2) ? '#3f6a48' : '#4b7a52', x, x + 0.2, 0.05, 2.0, -0.02 - ((Math.round((x - x0) / 0.2) % 2) * 0.03), 0.01);
        if (i % 3 === 0) kit.box('dark', '#2e3a30', x0 - 0.04, x0 + 0.04, 0, 2.1, -0.06, 0.04);
      } else if (run.style === 'tinGate') { // lamiera ondulata e rete verde del lotto vuoto (s 260)
        for (let x = x0; x < x1 - 0.01; x += 0.17) kit.box('metal', (Math.round((x - x0) / 0.17) % 2) ? '#9a9c98' : '#b4b6b2', x, x + 0.17, 0, 2.0, -0.02 - ((Math.round((x - x0) / 0.17) % 2) * 0.03), 0.01);
        if (i % 3 === 0) kit.box('dark', '#4a4a48', x0 - 0.04, x0 + 0.04, 0, 2.1, -0.06, 0.04);
      } else if (run.style === 'openwork') { // pannelli prefabbricati in cemento grigio traforati ad archi, anni '60-'70 (via Piave)
        kit.box('matte', '#b4b1a9', x0, x1, 0, 0.3, -0.13, 0.13);
        kit.box('matte', '#a9a69e', x0, x1, 0.3, 0.36, -0.06, 0.06); kit.box('matte', '#a9a69e', x0, x1, 1.14, 1.2, -0.06, 0.06);
        for (let k = 0; k < 4; k++) { const cx = x0 + 0.13 + k * 0.255; kit.box('matte', '#b1aea6', cx - 0.03, cx + 0.03, 0.36, 1.14, -0.05, 0.05); archBay(kit, 'matte', '#b1aea6', cx - 0.1, cx + 0.1, 0.62, 0.9, -0.05, 0.05); archBay(kit, 'matte', '#b1aea6', cx + 0.03, cx + 0.225, 0.62, 0.9, -0.05, 0.05); }
        if (i % 2 === 0) { kit.box('matte', '#bdbab2', x0 - 0.1, x0 + 0.1, 0, 1.3, -0.1, 0.1); kit.prism('matte', '#c4c1b9', [[x0 - 0.12, 1.3], [x0 + 0.12, 1.3], [x0, 1.42]], -0.12, 0.12); }
      } else if (run.style === 'splitBlock') { // muri a terrazze in blocchi beige a spacco, cancelli antracite a doghe (via Piave, s 177)
        kit.box('matte', '#d8cdb6', x0, x1, 0, 0.75, -0.18, 0.18);
        for (let yy = 0.19; yy < 0.75; yy += 0.19) kit.box('matte', '#c3b79e', x0, x1, yy - 0.008, yy + 0.008, -0.185, 0.185);
        kit.box('matte', '#e2d9c6', x0, x1, 0.75, 0.81, -0.2, 0.2);
        kit.box('matte', '#d8cdb6', x0, x1, 0, 0.45, run.sd * 0.9, run.sd * 1.4); // seconda terrazza più bassa
        hedgeBox(kit, x0, x1, 0.75, 1.35, run.sd * 0.25, run.sd * 0.85, i % 3 === 0 ? 'barberry' : 'photinia', { ends });
      } else if (run.style === 'galvMesh') { // muretto e pannelli zincati a maglia quadra su paletti
        kit.box('plaster', '#d9d6ce', x0, x1, 0, 0.45, -0.13, 0.13);
        for (let x = x0; x < x1; x += 0.2) kit.box('metal', '#a8acaa', x - 0.008, x + 0.008, 0.45, 1.6, -0.008, 0.008);
        for (let yy = 0.5; yy < 1.6; yy += 0.2) kit.box('metal', '#a8acaa', x0, x1, yy, yy + 0.016, -0.012, 0.012);
        if (i % 2 === 0) kit.box('metal', '#9a9e9c', x0 - 0.03, x0 + 0.03, 0.45, 1.65, -0.03, 0.03);
      } else if (run.style === 'brickCap') { // muro intonacato da 1 m con la copertina in mattoni e i contatori (via Piave, s 180-195)
        kit.box('plaster', '#cfcbc2', x0, x1, 0, 1.0, -0.15, 0.15);
        kit.box('brick', '#ffffff', x0, x1, 1.0, 1.1, -0.18, 0.18);
        if (i % 9 === 4) { kit.box('matte', '#9a9c9a', -0.35, 0.35, 0.15, 0.95, -0.2, -0.15); kit.box('dark', '#6a6c6a', -0.3, 0.3, 0.2, 0.22, -0.205, -0.2); }
      } else if (run.style === 'scallop') { // muretto bianco traforato a onde, siepe di ligustro dietro
        kit.box('plaster', '#ecebe6', x0, x1, 0, 0.35, -0.12, 0.12);
        for (let k = 0; k < 3; k++) { const cx = x0 + 0.17 + k * 0.34; archBay(kit, 'plaster', '#ecebe6', cx - 0.17, cx + 0.17, 0.35, 0.75, -0.08, 0.08); }
        kit.box('plaster', '#ecebe6', x0, x1, 0.75, 0.85, -0.12, 0.12);
        hedgeBox(kit, x0, x1, 0, 1.5, run.sd * 0.3, run.sd * 0.9, 'box', { ends });
      } else if (run.style === 'spear') { // muretto intonacato e cancellata grigia a lance, pilastrini ogni 2 m (via Barina dopo l'incrocio)
        kit.box('plaster', '#e4e1da', x0, x1, 0, 0.5, -0.14, 0.14); kit.box('matte', '#cfcbc2', x0, x1, 0.5, 0.55, -0.16, 0.16);
        for (let x = x0 + 0.06; x < x1; x += 0.13) { kit.box('metal', '#6a6e72', x - 0.01, x + 0.01, 0.55, 1.55, -0.01, 0.01); kit.prism('metal', '#6a6e72', [[x - 0.025, 1.55], [x + 0.025, 1.55], [x, 1.64]], -0.01, 0.01); }
        for (const yy of [0.68, 1.42]) kit.box('metal', '#5e6266', x0, x1, yy, yy + 0.03, -0.015, 0.015);
        if (i % 2 === 0) kit.box('plaster', '#e4e1da', x0 - 0.18, x0 + 0.18, 0, 1.7, -0.18, 0.18);
      } else if (run.style === 'stoneSlab') { // muro rivestito in lastre di pietra rosa a correre, copertina chiara (via Barina, s 276-290)
        kit.box('matte', '#c9a596', x0, x1, 0, 1.4, -0.15, 0.15);
        for (let yy = 0, r = 0; yy < 1.4; yy += 0.35, r++) { kit.box('matte', '#a8857a', x0, x1, yy, yy + 0.015, -0.155, 0.155); const xo = x0 + ((r + i) % 2) * 0.5; kit.box('matte', '#a8857a', xo, xo + 0.015, yy, yy + 0.35, -0.155, 0.155); }
        kit.box('matte', '#e2d8cc', x0, x1, 1.4, 1.48, -0.18, 0.18);
      } else if (run.style === 'aluBrick') { // pannelli in alluminio bianco a doghe orizzontali tra pilastri in mattoni (via Barina, s 396-416)
        kit.box('brick', '#ffffff', x0, x1, 0, 0.3, -0.13, 0.13);
        for (let yy = 0.34; yy < 1.6; yy += 0.12) kit.box('metal', '#efefec', x0, x1, yy, yy + 0.09, -0.02, 0.02);
        if (i % 3 === 0) { kit.box('brick', '#ffffff', x0 - 0.22, x0 + 0.22, 0, 1.75, -0.22, 0.22); kit.box('matte', '#d8d2c4', x0 - 0.26, x0 + 0.26, 1.75, 1.83, -0.26, 0.26); }
      } else if (run.style === 'oxideWall') { // muretto intonacato rosso ossido con la ringhiera nera (via Trieste)
        kit.box('plaster', '#b5473a', x0, x1, 0, 0.6, -0.13, 0.13); kit.box('matte', '#9a3a30', x0, x1, 0.6, 0.65, -0.15, 0.15);
        railing(kit, x0, x1, 0.65, 0, 0.9, 0.13, '#2b2b2b');
      } else if (run.style === 'creamCoping') { // muro crema da 1,1 m con la copertina in cotto e il lauro a 2,5 m (villa a fasce)
        kit.box('plaster', '#e3dcb5', x0, x1, 0, 1.1, -0.15, 0.15); kit.box('brick', '#b5654a', x0 - 0.01, x1 + 0.01, 1.1, 1.18, -0.19, 0.19);
        hedgeBox(kit, x0, x1, 0.6, 2.5, run.sd * 0.2, run.sd * 1.1, 'laurel', { ends });
      } else if (run.style === 'whiteLattice') { // traforati bianchi a greca su muretto bianco (via dei Fanti)
        kit.box('plaster', '#f1f0eb', x0, x1, 0, 0.4, -0.12, 0.12);
        kit.box('plaster', '#f1f0eb', x0, x1, 0.4, 0.46, -0.05, 0.05); kit.box('plaster', '#f1f0eb', x0, x1, 1.24, 1.3, -0.06, 0.06);
        for (let k = 0; k < 4; k++) { const cx = x0 + 0.13 + k * 0.255; kit.box('plaster', '#f1f0eb', cx - 0.11, cx + 0.11, 0.55, 0.6, -0.04, 0.04); kit.box('plaster', '#f1f0eb', cx - 0.11, cx + 0.11, 1.1, 1.15, -0.04, 0.04); kit.box('plaster', '#f1f0eb', cx - 0.11, cx - 0.06, 0.55, 1.15, -0.04, 0.04); kit.box('plaster', '#f1f0eb', cx + 0.06, cx + 0.11, 0.6, 1.0, -0.04, 0.04); kit.box('plaster', '#f1f0eb', cx - 0.06, cx + 0.06, 0.82, 0.87, -0.04, 0.04); }
        if (i % 2 === 0) kit.box('plaster', '#f1f0eb', x0 - 0.1, x0 + 0.1, 0, 1.4, -0.1, 0.1);
      } else if (run.style === 'cobbleChain') { // muro a secco in ciottoli di fiume da 1 m e rete a maglie sciolte sopra (via Fornaci, campagna)
        kit.box('pebble', '#c8bca8', x0, x1, 0, 1.0, -0.22, 0.22);
        kit.box('matte', '#a9a499', x0, x1, 1.0, 1.05, -0.2, 0.2);
        for (let x = x0 + 0.05; x < x1; x += 0.14) kit.box('metal', '#8d9298', x - 0.006, x + 0.006, 1.05, 2.4, -0.006, 0.006);
        for (const yy of [1.5, 1.95, 2.38]) kit.box('metal', '#8d9298', x0, x1, yy - 0.008, yy + 0.008, -0.008, 0.008);
        if (i % 3 === 0) kit.box('metal', '#6e7276', x0 - 0.025, x0 + 0.025, 1.0, 2.45, -0.025, 0.025);
      } else if (run.style === 'scrollWall') { // muro di contenimento in cemento macchiato da 1,5 m e ringhiera nera a riccioli (fornace)
        kit.box('matte', '#b8b4ac', x0, x1, 0, 1.5, -0.18, 0.18);
        if (rand() < 0.4) kit.box('matte', '#8f8c84', x0, x1, 0.2 + rand() * 0.4, 1.5, -0.185, -0.18); // colature scure
        kit.box('matte', '#c9c5bb', x0, x1, 1.5, 1.56, -0.2, 0.2);
        for (let x = x0 + 0.06; x < x1; x += 0.12) kit.box('dark', '#1e1e1e', x - 0.01, x + 0.01, 1.56, 2.7, -0.01, 0.01);
        for (const yy of [1.66, 2.6]) kit.box('dark', '#1e1e1e', x0, x1, yy, yy + 0.03, -0.015, 0.015);
        { const c = new THREE.TorusGeometry(0.07, 0.012, 4, 10, Math.PI * 1.5); c.translate((x0 + x1) / 2, 1.78, 0); kit.add('dark', c, '#1e1e1e'); }
      } else if (run.style === 'greyPanel') { // pannelli lisci in cemento grigio alti 2 m tra montanti (via Piave, s 12-50)
        kit.box('matte', i % 2 ? '#a7a6a2' : '#a19f9a', x0, x1, 0, 2.0, -0.05, 0.05);
        if (i % 2 === 0) kit.box('matte', '#96948f', x0 - 0.07, x0 + 0.07, 0, 2.1, -0.09, 0.09);
        if (rand() < 0.25) kit.box('matte', '#7f8a6a', x0, x1, 0, 0.15 + rand() * 0.4, -0.055, 0.055); // muschio alla base
      } else {
        kit.box('plaster', '#dcd8cf', x0, x1, 0, 0.5, -0.15, 0.15);
        railing(kit, x0, x1, 0.5, 0, 1.0, 0.16, '#4a3a30');
      }
      // un po' di verde nei giardini
      if (rand() < (def.gardenTrees ?? 0.05) && !['tallHedge', 'pebbleLow', 'balustrade', 'construction', 'brickPebbleTall', 'parkRail', 'pinkPillar', 'fieldMesh', 'panelWall', 'yellowWall', 'chainLink', 'shadeNet', 'tinGate', 'wire', 'guardrail', 'guardRust', 'brickWall', 'woodPicket', 'pipeRail', 'leyland', 'wildHedge', 'gabion', 'greyWall', 'tileWall', 'greenSheet', 'panelGate', 'ivyMesh'].includes(run.style)) {
        const gx = p.x + p.rx * 3.2, gy = p.y + p.ry * 3.2;
        if (!inBuilding(gx, gy) && !inBuilding(gx + p.rx * 1.5, gy + p.ry * 1.5)) {
          const r = rand();
          if (r < 0.25) palm(kit, gx, -gy, rand, 4 + rand() * 3);
          else if (r < 0.45) blobTree(kit, gx, -gy, rand, { h: 2, r: 1.1, cols: ['#7d8f6a', '#8a9a76'] }); // ulivo
          else blobTree(kit, gx, -gy, rand, { h: 2.5 + rand() * 2, r: 1.3 + rand() * 0.8 });
          kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(p.ty, p.tx)).setPosition(p.x, 0, -p.y);
        }
      }
    });
    // collisione: un rettangolo sottile per ogni tratto rettilineo
    let a = 0;
    for (let i = 1; i <= n; i++) {
      const straight = i < n && Math.abs(run.pts[i].tx - run.pts[a].tx) + Math.abs(run.pts[i].ty - run.pts[a].ty) < 0.02 && i - a < 12;
      if (straight) continue;
      const A = run.pts[a], B = run.pts[i - 1];
      const cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2, half = Math.hypot(B.x - A.x, B.y - A.y) / 2 + 0.5;
      col.addPolygon(boxPolyRot(cx, -cy, half, 0.25, Math.atan2(A.ty, A.tx)), 1.2);
      a = i;
    }
  }
  kit.base = new THREE.Matrix4();

  const tryTree = (x, y, fn) => { if (!inBuilding(x, y) && ctx.roadDist(x, -y) > 3.6) { fn(x, -y); col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 4); } };
  if (def.key === 'chiesa') {
  // --- alberi notevoli delle foto (posizioni in dati: x est, y nord)
  tryTree(234, 3, (x, z) => palm(kit, x, z, rand, 7));         // palma dopo la ferramenta (foto 7)
  tryTree(268, 30, (x, z) => araucaria(kit, x, z, rand));      // araucaria (foto 9)
  tryTree(342, 50, (x, z) => palm(kit, x, z, rand, 6.5));      // palme dopo via Manzoni (foto 11)
  tryTree(348, 30, (x, z) => palm(kit, x, z, rand, 5.5));
  tryTree(321, 48, (x, z) => blobTree(kit, x, z, rand, { h: 2.6, r: 1.5, cols: ['#8a2c2a', '#9c3a30', '#7a2626'] })); // acero rosso
  tryTree(160, 0, (x, z) => blobTree(kit, x, z, rand, { h: 2, r: 1.2, cols: ['#7d8f6a', '#8a9a76'] })); // ulivo (foto 6)
  tryTree(405, 30, (x, z) => blobTree(kit, x, z, rand, { h: 4.5, r: 2.2, cols: ['#7a6a58', '#8a7a62', '#6f8a4a'] })); // albero spoglio (foto 12)

  // --- capitello all'incrocio (foto 12): fa parte della proprietà della casa con l'orologio,
  // all'angolo nord-est dell'incrocio con via Verdi, rivolto verso l'incrocio (sud-ovest)
  {
    const cx = 390.4, cy = 53.0;
    if (!inBuilding(cx, cy)) {
      const rot = Math.atan2(-1, 1);
      kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(cx, 0, -cy);
      // recinto curvo in sassi con ringhiera
      for (let i = 0; i <= 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI;
        const px = Math.sin(a) * 4.2, pz = Math.cos(a) * 4.2;
        const m = new THREE.Matrix4().makeRotationY(rot).setPosition(cx, 0, -cy).multiply(new THREE.Matrix4().makeTranslation(px, 0, pz)).multiply(new THREE.Matrix4().makeRotationY(a + Math.PI / 2));
        kit.base = m;
        kit.box('pebble', '#ffffff', -0.7, 0.7, 0, 0.75, -0.2, 0.2);
        kit.box('matte', '#e3ded2', -0.7, 0.7, 0.75, 0.82, -0.24, 0.24);
        railing(kit, -0.7, 0.7, 0.82, 0, 0.75, 0.13, '#cfd2d4');
      }
      kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(cx, 0, -cy);
      // prato
      const lawn = new THREE.CircleGeometry(4.1, 24, -Math.PI / 2, Math.PI); lawn.rotateX(-Math.PI / 2); lawn.rotateY(-Math.PI / 2); lawn.translate(0, 0.06, 0);
      kit.add('leaf', lawn, '#5f8f3a');
      // cappella: muri bianchi, zoccolo in sassi, tetto a capanna in coppi
      kit.box('pebble', '#ffffff', -1.2, 1.2, 0, 0.8, -3.6, -1.4);
      kit.box('plaster', '#f0ece4', -1.2, 1.2, 0.8, 2.6, -3.6, -1.4);
      kit.box('glass', '#2a2622', -0.5, 0.5, 0.8, 2.0, -1.42, -1.38);
      archBay(kit, 'plaster', '#f0ece4', -0.5, 0.5, 2.0, 2.55, -1.42, -1.38);
      kit.box('matte', '#f2efe8', -0.12, 0.12, 0.9, 1.6, -1.6, -1.45);
      const roof = new THREE.CylinderGeometry(1.0, 1.0, 2.8, 3, 1); roof.rotateX(Math.PI / 2); roof.rotateZ(Math.PI); roof.scale(1.6, 0.7, 1); roof.translate(0, 3.0, -2.5);
      kit.add('roof', roof, '#a35a40');
      // grande capriata ad A in cemento con traverso, croce di legno davanti
      for (const sx of [-1, 1]) {
        const g = new THREE.BoxGeometry(0.28, 4.6, 0.28); g.translate(0, 2.3, 0); g.rotateZ(-sx * 0.38); g.translate(-sx * 1.75, 0, 0.2);
        kit.add('matte', g, '#d8d3c8');
      }
      kit.box('matte', '#d8d3c8', -1.25, 1.25, 1.6, 1.85, 0.06, 0.34);
      const cr = new THREE.BoxGeometry(0.14, 2.6, 0.1); cr.translate(0, 1.3, 0); cr.rotateX(-0.2); cr.translate(0, 0, 1.4); kit.add('matte', cr, '#a06a3a');
      const cb = new THREE.BoxGeometry(1.0, 0.12, 0.1); cb.translate(0, 1.9, 1.05); kit.add('matte', cb, '#a06a3a');
      // pilastri del cancello con vasi
      for (const sx of [-1, 1]) {
        kit.box('matte', '#e3ded2', sx * 4.6 - 0.3, sx * 4.6 + 0.3, 0, 2.0, -0.3, 0.3);
        urn(kit, sx * 4.6, 2.0, 0);
      }
      kit.base = new THREE.Matrix4();
      col.addPolygon(boxPolyRot(cx, -cy, 4.2, 4.2, rot), 1);
    }
  }
  }

  // --- segnali verticali
  const pole = (x, y, fx, fy, types, h = 2.2) => {
    if (inBuilding(x, y) || onRoad(x, y, 0.3)) return; // niente cartelli in mezzo a una strada
    { // due vie che si incrociano descrivono lo stesso incrocio: un solo palo per segnale uguale rivolto dalla stessa parte
      const key = types.join('|').toLowerCase(), L = Math.hypot(fx, fy) || 1, list = (ctx.poleDone ||= []);
      if (list.some((p) => p.key === key && Math.hypot(p.x - x, p.y - y) < 4 && (p.fx * fx + p.fy * fy) / L > 0.7)) return;
      list.push({ key, x, y, fx: fx / L, fy: fy / L });
    }
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    { const H = h + types.length * 0.7, g = new THREE.CylinderGeometry(0.038, 0.038, H, 12); g.translate(0, H / 2, 0); kit.add('metal', g, '#9aa0a5'); }
    kit.base = new THREE.Matrix4();
    const rot = Math.atan2(fx, -fy);
    types.forEach((t, i) => {
      const yy = h + (types.length - 1 - i) * 0.7 + 0.32;
      let m;
      const street = t.startsWith('street:') && parseStreet(t.slice(7));
      if (street) { // nome della via a bandiera: sporge dal lato libero, di preferenza verso il marciapiede
        const bad = (sd) => Math.max(...[0.5, 1, 1.35].map((d) => { const px = x + Math.cos(rot) * sd * d, py = y + Math.sin(rot) * sd * d; return inBuilding(px, py) ? 10 : onRoad(px, py) ? 1 : 0; }));
        streetSign(scene, kit, new THREE.Matrix4().makeRotationY(rot).setPosition(x, yy, -y), bad(1) <= bad(-1) ? 1 : -1, street);
        return;
      }
      if (t.startsWith('street:')) {
        m = planeMesh(1.3, 0.3, textTex(t.slice(7), { bg: '#f4f4f0', fg: '#222', font: 'bold 54px Arial', w: 512, h: 118, border: '#222' }));
      } else if (t.startsWith('dir:')) { // indicazione turistica marrone con freccia
        m = planeMesh(1.3, 0.3, textTex('\u2190 ' + t.slice(4), { bg: '#6b3f1f', fg: '#f3e6c4', font: 'bold 52px Arial', w: 512, h: 118, border: '#f3e6c4' }));
      } else m = planeMesh(0.62, 0.62, signTex(t), !SIGN_SHAPE[t]);
      const L = Math.hypot(fx, fy) || 1, ux = fx / L, uz = -fy / L; // direzione verso cui guarda (mondo)
      m.matrix.makeRotationY(rot).setPosition(x + ux * 0.07, yy, -y + uz * 0.07);
      scene.add(m);
      // piastra grigia sul retro
      kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x + ux * 0.05, yy, -y + uz * 0.05);
      if (t.startsWith('street:') || t.startsWith('dir:')) kit.box('metal', '#8a8f94', -0.66, 0.66, -0.16, 0.16, -0.02, 0);
      else if (SIGN_SHAPE[t]) kit.box('metal', '#8a8f94', -0.31, 0.31, -0.31, 0.31, -0.02, 0);
      else kit.disk('metal', '#8a8f94', 0, 0, 0.31, -0.02, 0, 20);
      kit.base = new THREE.Matrix4();
    });
  };
  if (def.key === 'chiesa') {
  // foto 1: angolo degli alimentari e sagrato
  pole(-46.5, -25.2, -1, 0, ['noTrucks', 'limit30']);
  pole(-31, -18.2, -1, 0, ['oneWay', 'pedestrian']);
  pole(-25, -18.0, -1, 0, ['parking']);
  pole(-41, -17.0, -1, 0.3, ['keepRight'], 1.2);
  // foto 2: divieto di sosta e strisce
  pole(30, -17.6, -1, 0, ['noParking']);
  pole(43, -6.0, -1, 0, ['pedestrian']);
  pole(48, -14.2, 1, 0, ['pedestrian']);
  // segnali alle strisce e targhe stradali agli incroci
  for (const z of zebras.slice(2)) {
    pole(z.x + z.rx * (W2 + 0.6) - z.tx * 2, z.y + z.ry * (W2 + 0.6) - z.ty * 2, -z.tx, -z.ty, ['pedestrian']);
    pole(z.x - z.rx * (W2 + 0.6) + z.tx * 2, z.y - z.ry * (W2 + 0.6) + z.ty * 2, z.tx, z.ty, ['pedestrian']);
  }
  }
  const named = new Set();
  for (const j of junctions) {
    if (!j.r.name || named.has(j.r.name)) continue;
    named.add(j.r.name);
    const pr = chain.project(j.p[0], j.p[1]); const q = chain.at(pr.s);
    const side = Math.sign(j.tx * q.rx + j.ty * q.ry) || 1;
    const x = j.p[0] + q.rx * side * (W2 + 0.8) - q.tx * (j.r.w / 2 + 1.0), y = j.p[1] + q.ry * side * (W2 + 0.8) - q.ty * (j.r.w / 2 + 1.0);
    pole(x, y, -q.tx, -q.ty, [`street:${j.r.name}`, ...(j.r.name.includes('Donatore') ? ['noParking'] : [])], 2.4);
    // stop all'uscita della laterale
    pole(j.p[0] + j.tx * (W2 + 1.2) - j.ty * (j.r.w / 2 + 0.6), j.p[1] + j.ty * (W2 + 1.2) + j.tx * (j.r.w / 2 + 0.6), j.tx, j.ty, ['stop'], 1.6);
  }
  if (def.key === 'chiesa') {
  pole(324, 41.5, -1, -0.2, ['tabacchi'], 2.6); // insegna T (foto 11)
  pole(392.5, 37.5, -1, -0.2, ['limit50', 'noEntry'], 1.8); // foto 12
  {
    const q = chain.at(chain.project(168, 3).s);
    pole(q.x - q.rx * (W2 + 0.9), q.y - q.ry * (W2 + 0.9), -q.tx, -q.ty, ['street:Via Chiesa'], 2.4);
  }
  // pannello arrugginito su palo (foto 6)
  {
    const x = 168, y = 1.6;
    if (!inBuilding(x, y)) {
      kit.base = new THREE.Matrix4().makeRotationY(0.3).setPosition(x, 0, -y);
      kit.box('dark', '#5a3a26', -0.05, 0.05, 0, 3.2, -0.05, 0.05);
      kit.box('dark', '#7a4a2a', -0.55, 0.55, 2.0, 3.0, -0.1, 0.1);
      kit.base = new THREE.Matrix4();
    }
  }
  }

  // --- pali della luce in cemento con i cavi (lato nord, foto 5-12)
  const wires = [];
  for (let s = def.polesFrom ?? 140; def.polesFrom !== false && s < chain.len - 5; s += 36) {
    const q = chain.at(s);
    const ps = def.polesSide ?? -1;
    let x = q.x + q.rx * ps * (W2 + 1.0), y = q.y + q.ry * ps * (W2 + 1.0);
    if (inBuilding(x, y) || otherDist(x, y) < 1 || onRoad(x, y)) continue;
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    const g = new THREE.CylinderGeometry(0.1, 0.17, 8.5, 6); g.translate(0, 4.25, 0); kit.add('matte', g, '#a9a69e');
    kit.box('dark', '#444', -0.6, 0.6, 7.9, 8.0, -0.05, 0.05);
    kit.base = new THREE.Matrix4();
    wires.push([x, -y]);
  }
  if (wires.length > 1) {
    const pts = [];
    for (let i = 1; i < wires.length; i++) {
      const [ax, az] = wires[i - 1], [bx, bz] = wires[i];
      if (Math.hypot(bx - ax, bz - az) > 60) continue;
      for (const off of [-0.5, 0.5]) for (let k = 0; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 1) / 8, sag = (t) => 7.95 - Math.sin(t * Math.PI) * 0.6;
        pts.push(ax + (bx - ax) * t0 + off * 0.0, sag(t0), az + (bz - az) * t0 + off, ax + (bx - ax) * t1, sag(t1), az + (bz - az) * t1 + off);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2a2a2a' })));
  }

  // --- auto parcheggiate lungo la via
  const carCols = ['#b9bcc0', '#2b3a52', '#e8e8e4', '#5a5a5a', '#8a2a24', '#3c5a7a'];
  let ci = 0;
  for (const [px, py, side] of def.cars || []) {
    const q = onChain([px, py]);
    const x = q.x + q.rx * side * (W2 - 1.0), y = q.y + q.ry * side * (W2 - 1.0);
    if (inBuilding(x, y) || otherDist(x, y) < 3) continue;
    const car = makeCarModel(carCols[ci++ % carCols.length]);
    const rot = Math.atan2(q.tx, -q.ty) + (side > 0 ? 0 : Math.PI);
    car.position.set(x, 0, -y); car.rotation.y = rot;
    addStaticCar(car);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4);
  }

  if (def.extras) def.extras({ kit, ctx, col, rand, pole, tryTree, inBuilding, planeMesh, chain, onChain, W2, scene, otherDist, cycleOff, world });
}
