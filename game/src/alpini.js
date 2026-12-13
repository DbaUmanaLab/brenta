// Via degli Alpini e vicolo Kolbe: carreggiata e stalli davanti al condominio (condo.js), campo recintato, case del vicolo.
// I parcheggi, il passaggio pedonale e le scuole sono in passaggio.js, che riceve da qui gli attrezzi comuni.
// Rilievo: foto dell'utente e Street View 2018-2025. Coordinate "dati": x est, y nord; mondo = (x, quota, -y).
// Le insegne sono generiche: nessun nome commerciale reale.
import * as THREE from 'three';
import { DETAILED, SPEC_H, Kit, W, palazzo, makeCtx, makeMats, mulberry, railing, boxPolyRot, obb, hipRoof } from './landmarks.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { asRoad } from './asphalt.js';
import { streetSign, parseStreet } from './streetsign.js';
import { buildCondo, condoSkip, near, FR, WALL } from './condo.js';
import { buildPassaggio } from './passaggio.js';
import { buildPatronato } from './patronato.js';
import { buildScuola, prepareScuola } from './scuola.js';
import { buildPizzeria } from './pizzeria.js';
import { buildEst } from './chiesaest.js';
import { buildVerdi } from './verdi.js';

// ---------------------------------------------------------------- mappa
const NA = [-316.2, -13.4], NB = [-283.4, -0.9]; // l'asse OSM passa troppo vicino al condominio: la carreggiata vera è un metro più a nord
const ROAD = [[-350.2, -32.8], NA, NB, [-261.4, 2.6], [-250.8, 4.8], [-238.6, 6.7], [-221.1, 9.7], [-208.4, 11.5]];
const KOLBE = [NB, [-274.7, -31.2], [-285.4, -35.9], [-294.4, -37.5]];
const FIELD = [[-334.5, -14], [-344.7, 43.5], [-264.4, 66.2], [-253.6, 12.4]]; // il quarto lato segue la rete lungo la via
const FENCE_S0 = 23, FENCE_S1 = 101, FENCE_O = -7.0;

export const mkChain = (pts) => {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  const raw = (s) => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const l = cum[i] - cum[i - 1], t = (s - cum[i - 1]) / l, a = pts[i - 1], b = pts[i]; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; };
  // o > 0 a destra di chi percorre la via; la tangente gira dolcemente sui nodi
  const at = (s, o = 0) => { const q = raw(s), a = raw(s - 2.5), b = raw(s + 2.5); let tx = a.tx + b.tx, ty = a.ty + b.ty; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; return { x: q.x + ty * o, y: q.y - tx * o, tx, ty, rot: Math.atan2(ty, tx) }; };
  return { len, at, p: (s, o) => { const q = at(s, o); return [q.x, q.y]; } };
};
const CH = mkChain(ROAD), KO = mkChain(KOLBE);

const WEST = 367672261, EAST = 367673329, TIP = 367674791, YELLOW = 367671901, RUIN = 367672482, RED = 367675659;
const HOUSES = { 367674231: { h: 7.6, wall: '#d9cfc0' }, 367675287: { h: 7.6, wall: '#d4c8b8' }, 367674068: { h: 8.2, wall: '#e2d9c8' }, 367671599: { h: 8.6, wall: '#cfc6ba' } };
for (const id of [WEST, EAST, TIP, YELLOW, RUIN, RED, ...Object.keys(HOUSES).map(Number)]) DETAILED.add(id);
const ENDS = [[WEST, 10.4], [EAST, 11.8], [TIP, 10.4]];
for (const [id, h] of ENDS) SPEC_H.set(id, h);

export function prepareAlpini(map) {
  prepareScuola(map);
  for (const r of map.roads) {
    for (const p of r.pts) { if (near(p, -315.5, -14.9, 0.6)) { p[0] = NA[0]; p[1] = NA[1]; } else if (near(p, -282.6, -2.4, 0.6)) { p[0] = NB[0]; p[1] = NB[1]; } }
    const a = r.pts[0], b = r.pts[r.pts.length - 1];
    if (/degli Alpini/.test(r.name || '')) { r.noLamps = true; r.w = 5.6; }
    else if (/Kolbe/.test(r.name || '')) { r.noLamps = true; r.w = 5; }
    else if (r.t === 'service') {
      if (near(a, ...NB) || near(b, ...NB)) r.w = 5.8; // prosegue fino alla piazza
      else if (near(a, -206.4, -2.1) || near(a, -238.6, 6.7) || near(a, -227.5, 48.4) || near(a, -214.4, 50.5)) r.w = 5;
    }
  }
  for (const a of map.areas) {
    if (a.k === 'commercial' && a.poly.some((p) => near(p, -344.7, 43.5))) { // il campo è un prato falciato, non un piazzale
      const S = []; for (let s = FENCE_S1; s >= FENCE_S0; s -= 4) S.push(CH.p(s, FENCE_O));
      a.k = 'grass'; a.poly = [...FIELD, ...S];
    } else if (a.k === 'parking' && a.poly.some((p) => near(p, -209.8, 9.5) || near(p, -207.2, -14.1))) a.asphalt = true;
  }
}

// ---------------------------------------------------------------- texture
const cv = (w, h, draw, rep = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const settsTex = () => cv(512, 512, (g, w, h) => { // masselli bruni a correre (512 px = 2 m)
  const r = mulberry(91); g.fillStyle = '#3a342e'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const v = 118 + r() * 62, x = i * 64 + (j % 2 ? 32 : 0); g.fillStyle = `rgb(${v + 10},${v - 2},${v - 12})`; g.fillRect(x + 2, j * 32 + 2, 60, 28); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, j * 32 + 2, 60, 3); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.6 ? 'rgba(20,18,14,.14)' : 'rgba(255,250,240,.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = 20 + r() * 60, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, r() < 0.4 ? 'rgba(70,84,46,.35)' : 'rgba(24,20,16,.3)'); q.addColorStop(1, 'rgba(30,26,20,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
});
const concTex = () => cv(256, 256, (g, w, h) => {
  const r = mulberry(17); g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,38,34,.1)' : 'rgba(255,255,255,.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 12; i++) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(60,55,46,.2)'); q.addColorStop(1, 'rgba(60,55,46,0)'); g.fillStyle = q; g.fillRect(r() * w, 0, 4 + r() * 16, h); }
});
const grainTex = () => cv(512, 512, (g, w, h) => { // conglomerato colorato delle ciclabili: graniglia fine, chiazze slavate (512 px = 2 m)
  const r = mulberry(61); g.fillStyle = '#d8d4d0'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 90; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); q.addColorStop(0, r() < 0.5 ? 'rgba(255,250,244,.14)' : 'rgba(70,60,56,.12)'); q.addColorStop(1, 'rgba(120,110,104,0)'); g.fillStyle = q; g.fillRect(x + dx - R, y + dy - R, 2 * R, 2 * R); } }
  for (let i = 0; i < 42000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(34,24,22,${0.1 + r() * 0.3})` : v < 0.93 ? `rgba(255,244,236,${0.08 + r() * 0.25})` : 'rgba(190,186,180,.7)'; const z = 1 + r() * 1.8; g.fillRect(r() * w, r() * h, z, z); }
});
const meshTex = () => cv(128, 128, (g, w) => { // rete a maglia sciolta (una maglia per ripetizione)
  g.clearRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'square';
  g.beginPath(); g.moveTo(-8, -8); g.lineTo(136, 136); g.moveTo(136, -8); g.lineTo(-8, 136); g.stroke();
});
const fabricTex = () => cv(128, 128, (g, w) => { const r = mulberry(5); g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let k = 0; k < w; k += 4) { g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.16})`; g.fillRect(k, 0, 1.5, w); g.fillRect(0, k, w, 1.5); } });
const wordTex = (word, color) => cv(512, 512, (g, w, h) => { // scritta a terra, consumata
  g.clearRect(0, 0, w, h); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2 + 18); g.scale(1, 2.6); g.font = 'bold 168px Arial'; g.fillText(word, 0, 0, 480); g.restore();
  g.globalCompositeOperation = 'destination-out'; const r = mulberry(word.length * 9); for (let i = 0; i < 700; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); }
}, false);
const BLUE = '#1d56a5';
const sq = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(5, 5, 118, 118); };
const disc = (g, c) => { g.fillStyle = c; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); };
const man = (g, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(4, -26, 7, 0, 7); g.fill(); g.lineWidth = 8; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(1, -15); g.lineTo(-2, 8); g.lineTo(10, 18); g.lineTo(8, 32); g.moveTo(-2, 8); g.lineTo(-14, 28); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(1, -14); g.lineTo(15, -2); g.moveTo(1, -14); g.lineTo(-14, -2); g.stroke(); g.restore(); };
const bike = (g) => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); for (const x of [36, 92]) { g.moveTo(x + 18, 80); g.arc(x, 80, 18, 0, 6.3); } g.moveTo(36, 80); g.lineTo(50, 50); g.lineTo(80, 50); g.lineTo(62, 80); g.lineTo(36, 80); g.moveTo(62, 80); g.lineTo(48, 44); g.moveTo(92, 80); g.lineTo(78, 38); g.lineTo(90, 36); g.moveTo(40, 43); g.lineTo(56, 43); g.stroke(); };
const SIGN = { // pittogrammi, senza testi di enti reali
  noEntry: (g) => { disc(g, '#c3202a'); g.fillStyle = '#f6f5f0'; g.fillRect(16, 50, 96, 28); },
  P: (g) => { sq(g, BLUE); g.fillStyle = '#fff'; g.font = 'bold 100px Arial'; g.textAlign = 'center'; g.fillText('P', 64, 100); },
  cross: (g) => { sq(g, BLUE); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 106); g.lineTo(12, 106); g.fill(); g.fillStyle = '#111'; man(g, 64, 62, 0.8); for (let k = 0; k < 5; k++) g.fillRect(30 + k * 15, 96, 8, 5); },
  bike: (g) => { sq(g, BLUE); bike(g); },
  bikeO: (g) => { disc(g, BLUE); g.save(); g.translate(13, 13); g.scale(0.8, 0.8); bike(g); g.restore(); },
  up: (g) => { sq(g, BLUE); g.fillStyle = '#fff'; g.fillRect(55, 48, 18, 64); g.beginPath(); g.moveTo(64, 14); g.lineTo(94, 56); g.lineTo(34, 56); g.fill(); },
  school: (g) => { sq(g, '#e87a1e'); g.fillStyle = '#111'; man(g, 46, 56, 1.1); man(g, 86, 64, 0.95); },
  no: (g) => { g.fillStyle = '#f2f2ec'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c3202a'; g.lineWidth = 9; g.beginPath(); g.arc(64, 58, 36, 0, 7); g.moveTo(38, 33); g.lineTo(90, 83); g.stroke(); g.fillStyle = '#222'; g.fillRect(57, 36, 14, 40); g.fillRect(24, 106, 80, 6); },
  bus: (g) => { sq(g, BLUE); g.fillStyle = '#fff'; g.fillRect(24, 30, 80, 62); g.fillStyle = BLUE; g.fillRect(31, 38, 66, 24); g.fillStyle = '#111'; for (const x of [42, 86]) { g.beginPath(); g.arc(x, 94, 9, 0, 7); g.fill(); } },
};

// ---------------------------------------------------------------- attrezzi comuni
function tools(scene, world, T) {
  const col = world.collision, kit = new Kit(), r = mulberry(8123), I = () => { kit.base = new THREE.Matrix4(); };
  kit.noRoad = true; // le superfici a terra scelgono qui il loro materiale
  const std = (o, off = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, ...o, ...(off ? { polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off * 2 } : {}) });
  const tone = (t) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1, 1); return c; };
  const word = (w, c) => std({ map: wordTex(w, c), transparent: true, alphaTest: 0.4 }, 8);
  const mats = { ...(world.landmarkMats || makeMats(T)),
    setts: std({ map: settsTex() }, 3), conc: std({ map: concTex() }), gravel: std({ map: tone(T.gravel) }, 2), fabric: std({ map: fabricTex() }),
    tar: asRoad(std({}, 2), 'tar'), path: std({ map: grainTex() }, 4), paint: asRoad(std({ roughness: 0.8 }, 7), 'paint'),
    mesh: std({ map: meshTex(), transparent: true, alphaTest: 0.3, roughness: 0.7, metalness: 0.3 }), STOP: word('STOP', '#e8e8e2'), BUS: word('BUS', '#d8a628') };
  for (const [k, f] of Object.entries(SIGN)) mats['sg_' + k] = std({ map: cv(128, 128, (g) => { g.clearRect(0, 0, 128, 128); f(g); }, false), transparent: true, alphaTest: 0.5, roughness: 0.5, side: THREE.FrontSide });
  const M4 = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y);
  const flatG = (pts, y, m) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) m ? uv.setXY(i, uv.getX(i) / m, uv.getY(i) / m) : uv.setXY(i, 0.5, 0.5); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  const poly = (mat, color, pts, y, m = 2) => { I(); kit.add(mat, flatG(pts, y, mat === 'paint' ? 0 : mat === 'path' ? 2 : m), color); };
  const lawn = (pts, y, color = '#48583a') => { // prato vero (ci cresce l'erba)
    const m = new THREE.Mesh(flatG(pts, y, 8), new THREE.MeshStandardMaterial({ color, map: T.ground, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
    m.receiveShadow = true; scene.add(m); world.grassSources?.push({ mesh: m, kind: 'park' });
  };
  const lineCol = (P, Q, t = 0.12, h = 1.1) => col.addPolygon(boxPolyRot((P[0] + Q[0]) / 2, -(P[1] + Q[1]) / 2, Math.hypot(Q[0] - P[0], Q[1] - P[1]) / 2, t, Math.atan2(Q[1] - P[1], Q[0] - P[0])), h);
  const dot = (x, y, R = 0.15, h = 3) => col.addPolygon(boxPolyRot(x, -y, R, R, 0), h);
  const seg = (P, Q, fn) => { kit.base = M4(P[0], P[1], Math.atan2(Q[1] - P[1], Q[0] - P[0])); fn(Math.hypot(Q[0] - P[0], Q[1] - P[1])); I(); }; // x da P a Q, +z a destra
  const curb = (P, Q, color = '#bdb9ae', h = 0.17) => seg(P, Q, (L) => kit.box('conc', color, -0.03, L + 0.03, 0, h, -0.07, 0.07));
  const curbs = (pts, color, close = false) => { for (let i = 1; i < pts.length + (close ? 1 : 0); i++) curb(pts[i - 1], pts[i % pts.length], color); };
  const bar = (P, Q, w, color = '#dcdcd4', y = 0.118) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1, nx = -(Q[1] - P[1]) / L * w / 2, ny = (Q[0] - P[0]) / L * w / 2; poly('paint', color, [[P[0] + nx, P[1] + ny], [P[0] - nx, P[1] - ny], [Q[0] - nx, Q[1] - ny], [Q[0] + nx, Q[1] + ny]], y); };
  const cyl = (mat, color, x, z, R0, R1, y0, y1, n = 10) => { const g = new THREE.CylinderGeometry(R1, R0, y1 - y0, n); g.translate(x, (y0 + y1) / 2, z); kit.add(mat, g, color); };
  const ball = (mat, color, x, y, z, R, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(R, 12, 9); g.scale(sx, sy, sz); g.translate(x, y, z); kit.add(mat, g, color); };
  const tree = (sp, x, y, H, w, c, l = 0.66, R = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, l) }); dot(x, y, R, 4); };
  const shrub = (x, y, H, w, c, l = 0.62) => addTree('bush', x, -y, H, { w, tint: leafTint(c, l) });
  const hedge = (P, Q, kind, h, d) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.ceil(L / 3), rot = Math.atan2(Q[1] - P[1], Q[0] - P[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; kit.base = M4(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, rot); hedgeBox(kit, -L / n / 2 - 0.03, L / n / 2 + 0.03, 0, h * (0.94 + r() * 0.12), -d / 2, d / 2, kind, { ends: [i === 0, i === n - 1] }); } I(); lineCol(P, Q, d / 2, h); };
  const decal = (mat, x, y, dx, dy, w, h) => { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); g.translate(0, 0.12, 0); kit.base = M4(x, y, Math.atan2(dy, dx) - Math.PI / 2); kit.add(mat, g, '#ffffff'); I(); }; // si legge andando verso (dx, dy)
  const along = (P, Q, st, fn) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); for (let d = 0; d <= L; d += st) fn(P[0] + (Q[0] - P[0]) * d / L, P[1] + (Q[1] - P[1]) * d / L, d); };
  // auto: tinte e sagome come nelle foto, quasi tutte chiare o grigie
  const paints = ['#e9eae8', '#f1f2f1', '#2a2d31', '#9aa0a6', '#3b4148', '#e4e5e2', '#6c7379', '#22304a', '#b7bbbe', '#8f2420', '#eceeee'], types = ['hatchback', 'compact', 'wagon', 'suv', 'hatchback', 'minivan', 'compact', 'sedan'], any = (a) => a[Math.floor(r() * a.length)];
  const car = (x, y, fx, fy, c = any(paints), t = any(types)) => { const m = makeCarModel(c, t), rot = Math.atan2(fx, -fy) + (r() - 0.5) * 0.05; m.position.set(x, 0.09, -y); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4); };
  // cartelli su palo zincato: i pannelli guardano verso (fx, fy)
  const sign = (x, y, fx, fy, kinds, h = 2.35) => {
    const GREY = '#9aa0a3'; kit.base = M4(x, y, Math.atan2(fx, -fy)); cyl('metal', '#a9afb3', 0, 0, 0.03, 0.03, 0, h + kinds.length * 0.64, 8);
    kinds.forEach((k, i) => { const y0 = h + i * 0.64, g = new THREE.PlaneGeometry(0.6, 0.6); g.translate(0, y0 + 0.3, 0.052); if (['noEntry', 'bikeO', 'right', 'stop', 'end'].includes(k)) kit.disk('metal', GREY, 0, y0 + 0.3, 0.295, 0.03, 0.05); else kit.box('metal', GREY, -0.3, 0.3, y0, y0 + 0.6, 0.03, 0.05); kit.add('sg_' + k, g, '#ffffff'); });
    I(); dot(x, y, 0.06, 3);
  };
  world.extraLamps ||= [];
  const lampTall = (x, y, fx, fy, H = 8.2, color = '#3a4147', arms = 1) => { // palo con sbraccio verso (fx, fy)
    const rot = Math.atan2(fy, fx); kit.base = M4(x, y, rot); cyl('metal', color, 0, 0, 0.09, 0.055, 0, H); cyl('metal', color, 0, 0, 0.13, 0.13, 0, 0.5);
    for (const s of arms === 2 ? [1, -1] : [1]) { const g = new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), lo = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)]; g.rotateZ(Math.PI / 2 + s * 0.1); g.translate(s * 0.74, H - 0.1, 0); kit.add('metal', g, color); kit.box('metal', color, ...lo(1.2, 1.85), H - 0.08, H + 0.02, -0.13, 0.13); kit.box('matte', '#fff3d6', ...lo(1.3, 1.75), H - 0.1, H - 0.08, -0.09, 0.09); }
    I(); dot(x, y, 0.12, 8); world.extraLamps.push({ x, y, ang: rot, bulb: new THREE.Vector3(x + fx * 1.5, H - 0.3, -(y + fy * 1.5)) });
  };
  const lampGlobe = (x, y, H = 4.4) => { kit.base = M4(x, y); cyl('metal', '#9aa1a6', 0, 0, 0.06, 0.045, 0, H); cyl('metal', '#9aa1a6', 0, 0, 0.1, 0.1, 0, 0.4); ball('matte', '#e9e6da', 0, H + 0.2, 0, 0.21); ball('metal', '#9aa1a6', 0, H + 0.29, 0, 0.215, 1, 0.62, 1); I(); dot(x, y, 0.1, 4); world.extraLamps.push({ x, y, ang: 0, bulb: new THREE.Vector3(x, H, -y) }); };
  const manhole = (x, y, rot = 0, s = 0.4) => { kit.base = M4(x, y, rot); kit.box('dark', '#5d4f48', -s, s, 0.09, 0.112, -s * 0.75, s * 0.75); I(); };
  const rust = ['#6a4a38', '#75523c', '#5c463a', '#7c6a5c'];
  const netting = (P, Q, h = 1.9, { step = 3, color = '#8d8378', post = null, mat = 'mesh', wire = true } = {}) => { // rete un po' lasca su paletti storti
    seg(P, Q, (L) => {
      const n = Math.max(1, Math.round(L / step)), u = mat === 'mesh' ? 0.075 : 1;
      for (let i = 0; i < n; i++) { const x0 = L * i / n, x1 = L * (i + 1) / n, g = new THREE.PlaneGeometry(x1 - x0, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (uv.getX(k) ? x1 : x0) / u, uv.getY(k) * h / u); g.translate((x0 + x1) / 2, h / 2 + 0.04, 0); kit.add(mat, g, color); }
      for (let i = 0; i <= n; i++) { const x = L * i / n, l = (r() - 0.5) * 0.09, hp = h + 0.12 + r() * 0.1; kit.prism('metal', post || any(rust), [[x - 0.022, 0], [x + 0.022, 0], [x + 0.022 + l, hp], [x - 0.022 + l, hp]], -0.02, 0.02); }
      if (wire) for (const y of [0.1, h * 0.5, h + 0.02]) kit.box('metal', '#7d756c', 0, L, y - 0.004, y + 0.004, -0.004, 0.004);
    }); lineCol(P, Q, 0.08, h);
  };
  // strisce lungo una catena
  const road = (C) => ({
    band: (mat, color, s0, s1, o0, o1, y, m) => { const P = [], Q = [], n = Math.max(1, Math.round((s1 - s0) / 2)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; P.push(C.p(s, o0)); Q.push(C.p(s, o1)); } poly(mat, color, [...P, ...Q.reverse()], y, m); },
    dash: (s0, s1, o, len = 3, gap = 3, w = 0.12, color) => { for (let s = s0; s + len <= s1 + 0.01; s += len + gap) bar(C.p(s, o), C.p(s + len, o), w, color); },
    solid: (s0, s1, o, w = 0.12, color) => { for (let s = s0; s < s1 - 0.01; s += 2) bar(C.p(s, o), C.p(Math.min(s + 2, s1), o), w, color); },
    runCurb: (s0, s1, o, c) => { for (let s = s0; s < s1 - 0.01; s += 2) curb(C.p(s, o), C.p(Math.min(s + 2, s1), o), c); },
  });
  return { scene, world, col, kit, mats, r, I, M4, poly, lawn, lineCol, dot, seg, curb, curbs, bar, cyl, ball, tree, shrub, hedge, decal, along, car, sign, lampTall, lampGlobe, manhole, netting, road };
}

// ---------------------------------------------------------------- costruzione
export function buildAlpini(scene, world, T) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b])), o = tools(scene, world, T);
  const { col, kit, mats, r, I, M4, poly, lineCol, dot, seg, curb, curbs, bar, cyl, tree, shrub, decal, along, car, sign, lampTall, lampGlobe, manhole, netting } = o;
  const { band, dash, solid, runCurb } = o.road(CH), SETT = '#b9aca0', SETT2 = '#8f8278', H2 = 2.8;
  const setH = (bd, h) => { bd.h = h; if (bd.collider) bd.collider.height = h; };

  // ======================================================== lato nord: stalli in linea, cordolo, marciapiede in masselli, rete
  for (const [a, b] of [[22, 70], [78, 101]]) { band('tar', '#4c4c4e', a, b, -H2 + 0.3, -H2 - 2.15, 0.082, 8); band('setts', SETT, a, b, -H2 - 2.2, FENCE_O + 0.1, 0.14); runCurb(a, b, -H2 - 2.15); curb(CH.p(a, -H2), CH.p(a, -H2 - 2.15)); curb(CH.p(b, -H2), CH.p(b, -H2 - 2.15)); }
  band('setts', SETT, 5, 22, -H2, -H2 - 2.6, 0.14); band('setts', SETT, 70, 78, -H2, FENCE_O + 0.1, 0.141); runCurb(5, 22, -H2); runCurb(70, 78, -H2);
  for (const [a, b] of [[23, 70], [79, 100]]) { for (let s = a; s < b; s += 5.2) bar(CH.p(s, -H2), CH.p(s, -H2 - 2), 0.1); dash(a, b, -H2 + 0.02, 1.0, 1.0); }
  for (const [s, c] of [[25.6], [36], [41.2], [46.6, '#b3202a'], [57], [62, '#f0f1f0'], [67.3, '#f0f1f0'], [81.6], [86.8], [92, '#eef0ef'], [97.2, '#eef0ef']]) { const q = CH.at(s, -H2 - 1.15); car(q.x, q.y, -q.tx, -q.ty, c); }

  // ======================================================== lato sud: piazzola in masselli, stalli a pettine, lastre chiare davanti alle vetrine
  const CORNER = [CH.p(4.5, H2), CH.p(22, H2), CH.p(22.6, H2 + 3.4), FR[4], FR[5], [-343, -36.6], [-345.2, -33.6]];
  poly('setts', SETT2, CORNER, 0.14); curbs([CORNER[6], ...[4.5, 8, 12, 16, 20, 22].map((s) => CH.p(s, H2)), CORNER[2]]);
  const offs = (P, Q, d) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), nx = -(Q[1] - P[1]) / l * d, ny = (Q[0] - P[0]) / l * d; return [[P[0] + nx, P[1] + ny], [Q[0] + nx, Q[1] + ny]]; };
  const A = FR[4], M = FR[3], Z = FR[2], fr = [offs(A, M, 0.95)[0], offs(M, Z, 0.97)[0], offs(M, Z, 0.95)[1]]; // da ovest a est
  { const S = []; for (let s = 22; s <= 62; s += 2) S.push(CH.p(s, H2 - 0.3)); poly('tar', '#4c4c4e', [...S, ...fr.slice().reverse()], 0.083, 8); poly('conc', '#d6d0c4', [...fr, Z, M, A], 0.15, 1.6); curbs(fr, '#cfcabe'); }
  dash(23, 62, H2, 1.0, 1.0);
  { const th = 0.58, C = ['#f0f1f0', '#27406e', '#eef0ee', '#e6e8e6', '#3a3f45', '#23262b', null, '#f0f1f0'], K = ['hatchback', 'suv', 'compact', 'minivan', 'suv', 'suv', '', 'compact'];
    for (let s = 25, i = 0; s < 61; s += 4.45, i++) {
      const q = CH.at(s, H2), ux = q.tx * Math.cos(th) + q.ty * Math.sin(th), uy = q.ty * Math.cos(th) - q.tx * Math.sin(th), k = i % 3 ? 1 : -1; bar([q.x, q.y], [q.x + ux * 5.4, q.y + uy * 5.4], 0.1);
      if (C[i]) { const c = CH.at(s + 4.05, H2 + 1.92); car(c.x, c.y, ux * k, uy * k, C[i], K[i]); }
    } }
  // piazzetta del bar sull'angolo con vicolo Kolbe
  const BAR = [CH.p(62, H2), CH.p(66, H2), CH.p(69.2, H2 + 0.1), KO.p(5.4, 3.4), KO.p(6.8, 2.6), KO.p(26.5, 2.6), [-281.2, -26.4], FR[0], FR[1], FR[2], CH.p(62.3, H2 + 4.1)];
  poly('tar', '#4c4c4e', [CH.p(64, 1), CH.p(80, 1), CH.p(79, H2 + 0.3), KO.p(8, -2.8), KO.p(8, 2.8), CH.p(67, H2 + 0.4)], 0.081, 8); // raccordi dell'incrocio
  poly('setts', SETT2, BAR, 0.141); curbs([BAR[10], ...BAR.slice(0, 6)]);
  // mezzeria, strisce pedonali, STOP verso via Maglio, tombini
  dash(12, 66, 0); solid(5.2, 11, 0); dash(80, 118, 0);
  for (let k = 0; k < 6; k++) bar(CH.p(71.2, -2.45 + k * 0.98), CH.p(74.6, -2.45 + k * 0.98), 0.5);
  { const q = CH.at(9.6, -1.45); decal('STOP', q.x, q.y, -q.tx, -q.ty, 2.0, 2.4); bar(CH.p(5.4, -0.1), CH.p(5.4, -2.7), 0.45); }
  for (const [s, k] of [[14, 0.9], [33, -1.1], [52, 1.3], [66, -0.7], [88, 1.2], [108, -1.4]]) manhole(...CH.p(s, k), 0.4);
  // lampioni a due bracci sul marciapiede della rete, sbracci piccoli davanti ai portici, cartelli
  for (const s of [32, 58, 84]) { const q = CH.at(s, -H2 - 2.6); lampTall(q.x, q.y, q.ty, -q.tx, 8.4, '#9aa3a8', 2); }
  for (const s of [27, 40, 53, 61]) { const q = CH.at(s, H2 + 3.75); lampTall(q.x, q.y, -q.ty, q.tx, 4.3, '#8b9297'); }
  for (const [s, k, f, t] of [[22.6, H2 + 0.6, -1, 'P'], [62.6, H2 + 0.7, 1, 'P'], [75.4, -H2 - 0.5, 1, 'cross'], [70.4, H2 + 0.5, -1, 'cross']]) { const q = CH.at(s, k); sign(q.x, q.y, q.tx * f, q.ty * f, [t]); }
  // muretto coi contatori e rastrelliera a spirale sulla piazzola, dissuasori di pietra fra le lastre
  { const q = CH.at(15.5, H2 + 2.9); kit.base = M4(q.x, q.y, q.rot); kit.box('conc', '#ddd6cc', -2.1, 2.1, 0.1, 1.25, 0.1, 0.4); kit.box('conc', '#cfc7bc', -2.16, 2.16, 1.25, 1.33, 0.04, 0.46);
    for (const x of [-1.9, -0.62, 0.66]) { kit.box('metal', '#8b9499', x, x + 1.2, 0.2, 1.1, -0.28, 0.1); kit.box('dark', '#5a6268', x + 0.59, x + 0.61, 0.24, 1.06, -0.285, -0.28); } I(); col.addPolygon(boxPolyRot(q.x, -q.y, 2.1, 0.4, q.rot), 1.3);
    const s = CH.at(20.2, H2 + 1.8); kit.base = M4(s.x, s.y, s.rot); for (let k = 0; k < 9; k++) kit.arc('metal', '#70777c', -0.9 + k * 0.22, 0.4, 0.26, 0.022, (k % 2 - 0.5) * 0.1, Math.PI * 2, 5, 14); for (const z of [-0.06, 0.06]) kit.box('metal', '#70777c', -1.2, 1.2, 0.14, 0.18, z - 0.02, z + 0.02); I(); }
  for (const t of [0.12, 0.36, 0.6, 0.84]) { const [P, Q] = offs(M, Z, 1.15); kit.base = M4(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t); cyl('conc', '#9a948a', 0, 0, 0.17, 0.12, 0, 0.6, 12); I(); }

  // ======================================================== il campo: rete, erba alta al piede, fondale
  for (let s = FENCE_S0; s < FENCE_S1 - 0.1; s += 9) netting(CH.p(s, FENCE_O), CH.p(Math.min(s + 9, FENCE_S1), FENCE_O));
  netting(CH.p(FENCE_S0, FENCE_O), FIELD[0]);
  for (const s of [34, 48, 60.5, 89]) { const q = CH.at(s, FENCE_O + 0.04); kit.base = M4(q.x, q.y, q.rot); const g = new THREE.PlaneGeometry(0.32, 0.42); g.translate(0, 1.35, 0.03); kit.add('sg_no', g, '#ffffff'); I(); }
  const mix = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
  { // ovest: rete, poi telo verde, rovi; est, lungo la pedonale: rete zincata
    const [a, b, c, e] = FIELD, m = mix(a, b, 0.45); netting(a, m, 1.7, { step: 4 }); netting(m, b, 1.8, { mat: 'fabric', color: '#2f6a48', post: '#5c6a60', wire: false });
    along(a, b, 3.4, (x, y, d) => { if (d > 6 && r() < 0.75) shrub(x - 1 - r() * 1.6, y, 1.6 + r() * 1.6, 1.2, ['#55743a', '#6a7a3c', '#7a6a38'][Math.floor(r() * 3)]); });
    for (let k = 0; k < 6; k++) netting(mix(e, c, k / 6), mix(e, c, (k + 1) / 6), 1.7, { post: '#8b9094', color: '#a5aaac' });
    // fondo: cespugli, un arbusto rosso d'autunno, alberi spogli, tronchi vestiti d'edera, rete rossa di cantiere
    const L = Math.hypot(c[0] - b[0], c[1] - b[1]), back = (d, k) => { const p = mix(b, c, d / L); return [p[0], p[1] + k]; };
    along(b, c, 2.8, (x, y, d) => { const k = r(); if (k < 0.85) shrub(x + (r() - 0.5) * 2, y + 1.5 + r() * 2.5, 1.5 + r() * 2.2, 1.25, d > 24 && d < 30 ? '#b8482a' : k < 0.2 ? '#8a7438' : k < 0.55 ? '#5f7a3a' : '#48652f'); });
    for (const [d, sp, H, w, k] of [[7, 'broad', 7, 1.1, '#7a8a44'], [15, 'broad', 8, 1.1, '#8f8a48'], [23, 'dead', 8.5, 1.1, '#6a6252'], [33, 'dead', 9.5, 1, '#6a6252'], [41, 'broad', 6.5, 1.1, '#5d7436'], [60, 'dead', 11, 0.8, '#6a6252'], [66, 'dead', 12, 0.75, '#6a6252'], [73, 'dead', 11, 0.8, '#6a6252']]) tree(sp, ...back(d, 4), H, w, k);
    for (const d of [47, 57, 60.4, 66]) tree('pine', ...back(d, 3.4), 6 + r() * 3, 0.42, '#4f7a34', 0.6);
    seg(back(9, 0.5), back(30, 0.5), (l) => { const g = new THREE.PlaneGeometry(l, 1.1), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) * l, uv.getY(k) * 1.1); g.translate(l / 2, 0.6, 0); kit.add('fabric', g, '#d8402a'); for (let x = 0; x <= l; x += 2.5) kit.box('metal', '#5a4a40', x - 0.015, x + 0.015, 0, 1.3, -0.015, 0.015); });
  }
  for (let s = FENCE_S0 + 1; s < FENCE_S1; s += 2.3) if (r() < 0.55) { const q = CH.at(s + r(), FENCE_O - 0.35); shrub(q.x, q.y, 0.45 + r() * 0.45, 1.3, r() < 0.4 ? '#9a8a4c' : '#6a7f3e', 0.6); }
  for (const [x, y, a, b, t] of [[-286, 34, 5, 0.9, 0.4], [-322, 12, 4, 0.8, -0.2], [-301, 50, 3.5, 1.1, 0.2]]) poly('gravel', '#a2957c', Array.from({ length: 16 }, (_, i) => { const k = i / 16 * Math.PI * 2, u = Math.cos(k) * a * (0.85 + r() * 0.3), v = Math.sin(k) * b * (0.8 + r() * 0.4); return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; }), 0.05, 3);

  { // rudere con l'edera dietro il granaio
    const bd = B.get(RUIN); if (bd) {
      const ob = obb(bd.poly.map(W)), L = ob.L / 2, D = ob.W / 2, C = ['#b9ab98', '#a5957f', '#c4b8a6']; kit.base = ob.M;
      const wall = (x0, x1, z0, z1, hs) => { const n = hs.length, ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), f = (a, b, t) => a + (b - a) * t; hs.forEach((h, i) => { const a = i / n, b = (i + 1) / n; ax ? kit.box('conc', C[i % 3], f(x0, x1, a), f(x0, x1, b), 0, h, z0, z1) : kit.box('conc', C[i % 3], x0, x1, 0, h, f(z0, z1, a), f(z0, z1, b)); }); };
      wall(-L, L, -D, -D + 0.35, [4.6, 4.2, 3.1, 3.4, 2.2]); wall(-L, L, D - 0.35, D, [4.7, 4.5, 3.8, 2.6, 2.4]); wall(-L, -L + 0.35, -D, D, [4.6, 5.0, 4.7]); wall(L - 0.35, L, -D, D, [2.2, 1.6, 2.3]);
      for (let i = 0; i < 5; i++) { const x = -L + 0.8 + i * (L * 2 - 1.6) / 4; hedgeBox(kit, x - 0.9, x + 0.9, 2 + r() * 0.6, 4.4 - i * 0.35, D - 0.05, D + 0.4, 'ivy', { ends: [true, true] }); }
      hedgeBox(kit, L - 0.1, L + 0.45, 0.2, 2.7, -D * 0.8, D * 0.7, 'ivy', { ends: [true, true] }); I(); setH(bd, 5);
    } }

  // ======================================================== condominio
  const ctx = makeCtx(world, 600); ctx.labels = [];
  buildCondo(kit, r);
  for (const [id, h] of ENDS) { const bd = B.get(id); if (!bd) continue; palazzo(kit, ctx, bd, { h, floors: 4, groundH: 3.4, wall: WALL, trim: '#e6dfd6', blank: true, roof: 'flat', skipEdge: condoSkip }); setH(bd, h); }
  barTables(o);
  poly('tar', '#57575a', [KO.p(26.5, 2.7), KO.p(34, 2.3), KO.p(40, 2.3), KO.p(51, 2.3), [-293.5, -29.5], [-289.8, -29.2], [-284.4, -26.9], [-281, -26.3]], 0.08, 8); // cortile dietro la testata

  // ======================================================== vicolo Kolbe
  const K = o.road(KO);
  K.band('setts', SETT, 7, 28, -2.6, -3.85, 0.14); K.runCurb(7, 28, -2.6); K.dash(9.5, 28, 0);
  { const q = KO.at(7.4, -1.25); decal('STOP', q.x, q.y, -q.tx, -q.ty, 1.9, 2.2); bar(KO.p(3.9, -2.4), KO.p(3.9, 0), 0.45); manhole(...KO.p(14, 1), 0.3); manhole(...KO.p(22, -1.1), 0.3); }
  { // divieto d'accesso col pannello integrativo (senza testo leggibile), lampioni a globo, nomi delle vie
    const q = KO.at(6.2, 3.1); sign(q.x, q.y, -q.tx, -q.ty, ['noEntry'], 2.3); kit.base = M4(q.x, q.y, Math.atan2(-q.tx, q.ty)); kit.box('matte', '#efefe9', -0.3, 0.3, 1.98, 2.24, 0.03, 0.05); for (const y of [2.05, 2.13]) kit.box('matte', '#3a3c3e', -0.22, 0.22, y, y + 0.035, 0.05, 0.053); I();
    lampGlobe(...KO.p(5.4, 4.6)); lampGlobe(...KO.p(21, -3.6));
    for (const [c, t] of [[KO.at(5.6, -3.5), 'Vicolo Padre M. Kolbe'], [CH.at(7.5, -H2 - 0.7), 'Via degli Alpini']]) { kit.base = M4(c.x, c.y); cyl('metal', '#a9afb3', 0, 0, 0.034, 0.034, 0, 2.75); I(); dot(c.x, c.y, 0.06, 3); streetSign(scene, kit, new THREE.Matrix4().makeRotationY(c.rot).setPosition(c.x, 2.5, -c.y), 1, parseStreet(t)); }
  }
  // muro di cinta bianco: gira l'angolo e segue via degli Alpini; cancello scuro a doghe sul vicolo
  const whiteWall = (P, Q, h = 2.1) => { seg(P, Q, (L) => { kit.box('plaster', '#e4ded4', 0, L, 0, h, -0.12, 0.12); kit.box('conc', '#d8d2c8', -0.04, L + 0.04, h, h + 0.07, -0.17, 0.17); }); lineCol(P, Q, 0.15, h); };
  const K0 = KO.p(6.6, -3.95), K1 = KO.p(20.5, -3.95), K2 = KO.p(25.5, -3.95), E0 = CH.p(78.4, H2 + 2.0), E1 = CH.p(95.5, H2 + 2.0), E2 = [-257.8, -9], E3 = [-256.8, -22];
  for (const [P, Q] of [[K0, K1], [K0, E0], [E0, E1], [E1, E2], [E2, E3]]) whiteWall(P, Q);
  band('setts', SETT, 76.6, 96, H2, H2 + 1.9, 0.14); runCurb(76.6, 96, H2); poly('setts', SETT, [CH.p(76.6, H2), CH.p(78.6, H2 + 1.9), KO.p(6.6, -3.85), KO.p(5.8, -2.6)], 0.139);
  seg(K1, K2, (L) => { for (const x of [0, L]) kit.box('plaster', '#d8d0c4', x - 0.2, x + 0.2, 0, 2.15, -0.2, 0.2); for (let y = 0.1; y < 1.95; y += 0.135) kit.box('dark', '#46484a', 0.2, L - 0.2, y, y + 0.1, -0.025, 0.025); }); lineCol(K1, K2, 0.15, 1.9);
  poly('gravel', '#a39d90', [E0, E1, E2, E3, [-268, -24], KO.p(25.5, -3.9), K0], 0.045, 4);
  for (const [x, y, l, w, a] of [[-268.2, -7.2, 5.5, 2.6, 0.2], [-262.4, -13.6, 4, 2.4, -1.4]]) { const ob = { M: M4(x, y, a), L: l * 2, W: w * 2 }; kit.base = ob.M; kit.box('plaster', '#dccfb8', -l, l, 0, 2.35, -w, w); hipRoof(kit, 'roof', '#a4604a', ob, 2.35, { pitch: 0.3, eave: 0.4 }); I(); col.addPolygon(boxPolyRot(x, -y, l, w, a), 2.6); } // tettoie coi coppi
  tree('broad', -272.6, -15.5, 4.5, 1, '#7a8a44'); for (const [x, y] of [[-270.5, -19], [-266, -18], [-274.2, -10.5]]) shrub(x, y, 1.6, 1.2, '#4f6f34');
  // case del vicolo, casa dal fronte rosso, casa gialla coi terrazzini
  const ROOF = { roof: 'hip', roofCol: '#a5624a', eave: 0.6, pitch: 0.32 };
  for (const [id, s] of Object.entries(HOUSES)) { const bd = B.get(Number(id)); if (!bd) continue; palazzo(kit, ctx, bd, { h: s.h, floors: 2, groundH: 3.2, wall: s.wall, trim: '#e8e2d6', shutter: '#8a8f92', shutterType: 'roller', closed: 0.35, ...ROOF, winW: 0.95, winH: 1.6, spacing: 3.6, ground: id === '367675287' ? 'garage' : undefined, garage: '#4a4d50', garages: 1, plinth: '#b9b2a6', mainDir: [-0.95, 0.3] }); setH(bd, s.h + 1); }
  if (B.get(RED)) { palazzo(kit, ctx, B.get(RED), { h: 7.2, floors: 2, groundH: 3.6, ground: 'showroom', wall: '#a8442e', trim: '#8f8f8c', frame: '#4a4d50', shutter: null, winW: 2.2, winH: 1.7, spacing: 3.2, roof: 'flat', mainDir: [-0.2, 0.98] }); setH(B.get(RED), 7.4); }
  if (B.get(YELLOW)) { palazzo(kit, ctx, B.get(YELLOW), { h: 7.4, floors: 2, groundH: 3.3, wall: '#e2bd6a', trim: '#efe2c0', shutter: '#2f4a3a', shutterType: 'wood', closed: 0.2, winW: 1.0, winH: 1.9, spacing: 3.1, roof: 'hip', roofCol: '#9c6a4c', eave: 0.8, pitch: 0.24, mainDir: [-0.98, 0.15], plinth: '#cdb98e',
    decorate: (k, d) => { for (let i = 0; i < d.n; i += 2) { const x = d.m0 + i * d.spacing, y = d.groundH + 0.45; k.box('matte', '#e6dcc4', x - 1.0, x + 1.0, y, y + 0.12, 0, 0.6); railing(k, x - 1, x + 1, y + 0.12, 0.56, 0.95, 0.11, '#1e2022'); } } }); setH(B.get(YELLOW), 8.6); }

  buildPassaggio(o, CH, mkChain);
  buildScuola(o, mkChain); // retro della scuola primaria, parcheggio, cortile, via Monte Grappa
  buildPatronato(o); // centro: patronato e fianco del Duomo, con gli stessi attrezzi
  buildPizzeria(o, mkChain); // via Chiesa: pizzeria chiusa, case di fronte, condominio col parcheggio
  buildEst(o, mkChain); // via Chiesa fino alla casa di Marco
  buildVerdi(o, mkChain); // via Chiesa fino a via Verdi, e via Verdi
  I(); kit.build(scene, mats);
}

// bar sull'angolo (senza nome): tavolini, sgabelli, botti, ombrellone giallo
function barTables({ kit, r, I, M4, cyl, col, dot }) {
  const c = '#a39a90';
  const seat = (sh, tall) => { for (const u of [-0.18, 0.18]) for (const v of [-0.18, 0.18]) kit.box('matte', c, u - 0.018, u + 0.018, 0, sh, v - 0.018, v + 0.018); kit.box('matte', c, -0.21, 0.21, sh, sh + 0.03, -0.21, 0.21); kit.box('matte', c, -0.21, 0.21, sh + 0.22, sh + (tall ? 0.34 : 0.42), 0.18, 0.21); for (const u of [-0.19, 0.19]) kit.box('matte', c, u - 0.018, u + 0.018, sh, sh + 0.36, 0.18, 0.21); };
  [[-285.6, -7.4], [-289.4, -9.2], [-284.9, -9.6], [-291.2, -8.7], [-288.2, -6.9]].forEach(([x, y], i) => {
    const brl = i % 2 === 1, H = brl ? 0.98 : 0.74, B0 = M4(x, y, r() * 3, 0.14); kit.base = B0;
    if (brl) { // botte col piano di legno
      kit.add('matte', new THREE.LatheGeometry([[0.2, 0], [0.27, 0.2], [0.3, 0.46], [0.27, 0.72], [0.2, 0.92]].map(([a, b]) => new THREE.Vector2(a, b)), 16), '#7a4a2c');
      for (const q of [0.14, 0.34, 0.6, 0.8]) { const g = new THREE.TorusGeometry(0.297 - Math.pow(Math.abs(q - 0.46), 1.7) * 0.3, 0.012, 5, 18); g.rotateX(Math.PI / 2); g.translate(0, q, 0); kit.add('metal', g, '#4a4c4e'); }
      cyl('matte', '#8a5a36', 0, 0, 0.42, 0.42, 0.92, H, 18);
    } else { cyl('metal', '#6a6e70', 0, 0, 0.04, 0.04, 0, H, 8); cyl('metal', '#6a6e70', 0, 0, 0.24, 0.22, 0, 0.03, 14); cyl('matte', '#6e5640', 0, 0, 0.42, 0.42, H - 0.03, H, 18); }
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; kit.base = B0.clone().multiply(new THREE.Matrix4().makeRotationY(-a + Math.PI / 2).setPosition(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85)); seat(brl ? 0.74 : 0.45, brl); }
    I(); col.addPolygon(boxPolyRot(x, -y, 0.45, 0.45, 0), 0.9);
  });
  const M = M4(-286.9, -7.6, 0.28, 0.14); kit.base = M; cyl('matte', '#e8e6e0', 0, 0, 0.035, 0.035, 0, 2.7, 8); kit.box('conc', '#8a867e', -0.4, 0.4, 0, 0.1, -0.4, 0.4);
  const g = new THREE.ConeGeometry(2.5, 0.75, 4, 1, true); g.rotateY(Math.PI / 4); g.translate(0, 2.85, 0); kit.add('fabric', g, '#e9b818');
  for (const a of [0, 1, 2, 3]) { kit.base = M.clone().multiply(new THREE.Matrix4().makeRotationY(a * Math.PI / 2)); kit.box('matte', '#dba910', -1.77, 1.77, 2.28, 2.48, 1.75, 1.77); }
  I(); dot(-286.9, -7.6, 0.12, 2.5);
}
