// Teatro Palladio, lato piazza: il corpo basso col Bar Centrale e la gastronomia, e la piazza davanti
// (foto Street View 2025 e satellite dell'utente).
// Corpo basso: la soletta bianca col parapetto a pannelli scuri sporge di 2,6 m e fa da portico sopra un marciapiede
// rialzato di tre gradini; pilastri rivestiti scuri (su uno la scritta verticale GASTRONOMIA), vetrate in alluminio,
// a ovest la gastronomia, a est il bar. Tetto basso a padiglione chiuso dal bordo bianco, col lucernario lungo al centro.
// Piazza: riquadri di fasce chiare nel porfido, la fontana lunga e stretta scavata nel suolo in diagonale, alberelli
// con le griglie, vasi neri con gli arbusti, il gazebo bianco del dehors, i lampioni a due lame come quelli del sagrato,
// la rastrelliera con la bici e il divieto di sosta, le transenne verso gli stalli di via Monte Grappa.
import * as THREE from 'three';
import { W, edgesOf, facadeFrame, boxPolyRot, bladeLamp, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { addGroundHole, addRaised } from './underpass.js';

export const BAR_BODY = 367671711, BAR_STRIP = 367671777;
const DEPTH = 2.6; // profondità del portico
const FA = [-102.64, -9.69], FB = [-90.57, -1.51], FW = 0.85; // asse della fontana (dati) e semilarghezza esterna
let ORIG = null; // pianta OSM del corpo basso, con il portico (il collider invece arretra sotto la soletta)

const fountainPoly = (w = FW) => {
  const dx = FB[0] - FA[0], dy = FB[1] - FA[1], l = Math.hypot(dx, dy), nx = (-dy / l) * w, ny = (dx / l) * w;
  return [[FA[0] + nx, FA[1] + ny], [FB[0] + nx, FB[1] + ny], [FB[0] - nx, FB[1] - ny], [FA[0] - nx, FA[1] - ny]];
};
const inPoly = (x, y, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

export function prepareBar(map) {
  const bd = map.buildings.find((b) => b.id === BAR_BODY);
  if (bd) {
    ORIG = bd.poly.map((p) => [...p]);
    // il fronte sud arretra lungo i fianchi: sotto la soletta si cammina
    const P = bd.poly, n = P.length;
    let fi = 0;
    for (let i = 1; i < n; i++) if (P[i][1] + P[(i + 1) % n][1] < P[fi][1] + P[(fi + 1) % n][1]) fi = i;
    const a = P[fi], b = P[(fi + 1) % n], el = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / el, ny = (b[0] - a[0]) / el;
    const cx = P.reduce((s, p) => s + p[0], 0) / n, cy = P.reduce((s, p) => s + p[1], 0) / n;
    if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const slide = (i, k) => {
      const p = P[i], q = P[k], vx = q[0] - p[0], vy = q[1] - p[1], vl = Math.hypot(vx, vy), c = (vx * nx + vy * ny) / vl;
      return [p[0] + ((vx / vl) * DEPTH) / c, p[1] + ((vy / vl) * DEPTH) / c];
    };
    const na = slide(fi, (fi - 1 + n) % n), nb = slide((fi + 1) % n, (fi + 2) % n);
    bd.poly = P.map((p, i) => (i === fi ? na : i === (fi + 1) % n ? nb : p));
  }
  // la fontana è un buco vero: nel prato di base e nella piazza
  const hole = fountainPoly();
  addGroundHole(hole);
  const pz = map.areas.find((a) => a.k === 'plaza' && inPoly(-96, -5, a.poly));
  if (pz) {
    (pz.holes ||= []).push(hole);
    // OSM lascia fuori dalla piazza una striscia davanti al bar: in realtà è tutto lastricato fino ai gradini
    pz.poly = pz.poly.filter(([x, y]) => !(Math.hypot(x + 109.8, y + 0.4) < 0.3 || Math.hypot(x + 90.8, y - 2.8) < 0.3));
  }
  (map.lampless ||= []).push([-110.5, -17, -86, 8]); // qui ci sono i lampioni a due lame
}

// ---------------------------------------------------------------- texture
function gastroTex(canvasTex, seed) { // interno della gastronomia dietro la vetrina, con l'ovale satinato
  const r = mulberry(seed);
  return canvasTex(512, 290, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#efe3cc'); bg.addColorStop(1, '#a88d6c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,248,225,.8)'; g.beginPath(); g.ellipse(50 + i * 104, 10, 26, 6, 0, 0, 7); g.fill(); }
    for (let s = 0; s < 3; s++) { // scaffali con barattoli e bottiglie
      const y = 46 + s * 40; g.fillStyle = '#7a5a3e'; g.fillRect(0, y, w, 5);
      for (let x = 4; x < w; x += 10 + r() * 8) { g.fillStyle = `hsl(${r() * 60 + (r() < 0.3 ? 90 : 0)},${40 + r() * 30}%,${30 + r() * 35}%)`; const bh = 14 + r() * 18; g.fillRect(x, y - bh, 7, bh); }
    }
    for (let x = 30; x < w; x += 70) { g.fillStyle = '#8a4e2e'; g.beginPath(); g.ellipse(x, 30, 9, 20, 0, 0, 7); g.fill(); } // salumi appesi
    g.fillStyle = '#e8eef0'; g.fillRect(0, 196, w, 34); // banco frigo
    for (let x = 6; x < w; x += 26) { const k = r(); g.fillStyle = k < 0.35 ? '#e9c34a' : k < 0.65 ? '#b8473a' : k < 0.8 ? '#6f9a3a' : '#efe7d2'; g.beginPath(); g.ellipse(x + 10, 214, 11, 8, 0, 0, 7); g.fill(); }
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 230, w, 60); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 230, w, 4);
    // ovale satinato sul vetro
    g.fillStyle = 'rgba(250,250,248,.88)'; g.beginPath(); g.ellipse(w / 2, 132, 138, 42, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,96,92,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w / 2, 132, 130, 36, 0, 0, 7); g.stroke();
    g.fillStyle = '#4e5a52'; g.textAlign = 'center'; g.font = 'italic bold 30px Georgia'; g.fillText('Gastronomia', w / 2, 133);
    g.font = '15px Georgia'; g.fillText('salumi · formaggi · piatti pronti', w / 2, 155);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(120, 0); g.lineTo(30, h); g.lineTo(-50, h); g.fill(); // riflesso
  });
}

function pillarTex(canvasTex) { // GASTRONOMIA in verticale sul rivestimento scuro del pilastro
  return canvasTex(96, 768, (g, w, h) => {
    g.fillStyle = '#383b3e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e7e1'; g.font = 'bold 54px Arial'; g.textAlign = 'center';
    [...'GASTRONOMIA'].forEach((c, i) => g.fillText(c, w / 2, 70 + i * 64));
  });
}

function signTex(canvasTex) { // divieto di sosta con il pannello "eccetto cicli e motocicli"
  return canvasTex(128, 192, (g) => {
    g.fillStyle = '#c62a25'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
    g.fillStyle = '#1f4fa0'; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill();
    g.strokeStyle = '#c62a25'; g.lineWidth = 13; g.beginPath(); g.moveTo(32, 32); g.lineTo(96, 96); g.stroke();
    g.fillStyle = '#f4f4f0'; g.fillRect(14, 134, 100, 52); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(16, 136, 96, 48);
    g.fillStyle = '#1f4fa0'; g.fillRect(22, 142, 32, 36); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('P', 38, 172);
    g.fillStyle = '#d8401f'; g.fillRect(62, 142, 44, 36); g.strokeStyle = '#fff'; g.lineWidth = 3;
    for (const cx of [72, 96]) { g.beginPath(); g.arc(cx, 166, 7, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(72, 166); g.lineTo(82, 152); g.lineTo(96, 166); g.stroke();
  });
}

// ---------------------------------------------------------------- arredi
const Mof = (x, y, rot = 0, h = 0) => new THREE.Matrix4().makeRotationY(rot).setPosition(x, h, -y); // dati → matrice

function bistro(kit, M, col, top = '#d8dadb') { // tavolino tondo con quattro sedie
  kit.base = M;
  const t = new THREE.CylinderGeometry(0.4, 0.4, 0.04, 14); t.translate(0, 0.74, 0); kit.add('metal', t, top);
  const leg = new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6); leg.translate(0, 0.37, 0); kit.add('metal', leg, '#3a3d40');
  kit.box('metal', '#3a3d40', -0.25, 0.25, 0, 0.03, -0.25, 0.25);
  for (const a of [0.4, 0.4 + Math.PI / 2, 0.4 + Math.PI, 0.4 - Math.PI / 2]) {
    const cx = Math.sin(a) * 0.7, cz = Math.cos(a) * 0.7;
    const seat = new THREE.BoxGeometry(0.42, 0.04, 0.42); seat.rotateY(a); seat.translate(cx, 0.46, cz); kit.add('matte', seat, '#2e3134');
    const back = new THREE.BoxGeometry(0.42, 0.42, 0.04); back.rotateY(a); back.translate(Math.sin(a) * 0.9, 0.69, Math.cos(a) * 0.9); kit.add('matte', back, '#2e3134');
    for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      const l = new THREE.CylinderGeometry(0.012, 0.012, 0.44, 4); l.translate(cx + lx * Math.cos(a) + lz * Math.sin(a), 0.22, cz - lx * Math.sin(a) + lz * Math.cos(a)); kit.add('metal', l, '#3a3d40');
    }
  }
  const p = new THREE.Vector3().applyMatrix4(M);
  col.addPolygon(boxPolyRot(p.x, p.z, 0.5, 0.5, 0), 0.8);
  kit.base = new THREE.Matrix4();
}

function shrubBall(kit, x, y, z, r, c) { // arbusto potato a palla
  const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, 0.85, 1); g.translate(x, y, z); kit.add('leaf', g, c);
}

function blackPot(kit, col, x, y, big = false) { // vaso tondo nero con l'arbusto (foto, accanto al dehors)
  kit.base = Mof(x, y);
  const R = big ? 0.5 : 0.4, H = big ? 0.85 : 0.7;
  const g = new THREE.CylinderGeometry(R, R * 0.85, H, 18); g.translate(0, H / 2, 0); kit.add('dark', g, '#1c1d1f');
  kit.box('matte', '#4a3a2c', -R * 0.7, R * 0.7, H - 0.06, H - 0.02, -R * 0.7, R * 0.7);
  shrubBall(kit, 0, H + R * 0.9, 0, R * 1.15, '#3f6a32');
  if (big) shrubBall(kit, 0.1, H + R * 2.2, -0.05, R * 0.75, '#4a7638');
  kit.base = new THREE.Matrix4();
  col.addPolygon([[x - R, -y - R], [x + R, -y - R], [x + R, -y + R], [x - R, -y + R]], H);
}

function gazebo(kit, col, x, y, rot) { // dehors: telaio scuro, telo bianco a piramide con la mantovana
  kit.base = Mof(x, y, rot);
  const A = 1.85, B = 1.9, H = 2.5, K = '#34373a', WH = '#f2f1eb';
  for (const [px, pz] of [[-A, -B], [A, -B], [-A, B], [A, B], [0, -B], [0, B]]) {
    kit.box('metal', K, px - 0.04, px + 0.04, 0, H, pz - 0.04, pz + 0.04);
    kit.box('metal', K, px - 0.12, px + 0.12, 0, 0.02, pz - 0.12, pz + 0.12);
  }
  kit.box('metal', K, -A - 0.04, A + 0.04, H - 0.08, H, -B - 0.04, -B + 0.04); kit.box('metal', K, -A - 0.04, A + 0.04, H - 0.08, H, B - 0.04, B + 0.04);
  kit.box('metal', K, -A - 0.04, -A + 0.04, H - 0.08, H, -B, B); kit.box('metal', K, A - 0.04, A + 0.04, H - 0.08, H, -B, B);
  const ap = [0, H + 0.55, 0], c = [[-A - 0.1, H, -B - 0.1], [A + 0.1, H, -B - 0.1], [A + 0.1, H, B + 0.1], [-A - 0.1, H, B + 0.1]];
  const pos = [];
  for (let i = 0; i < 4; i++) pos.push(...c[(i + 1) % 4], ...c[i], ...ap);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  kit.add('matte', g, WH);
  for (const s of [-1, 1]) { // mantovana
    kit.box('matte', WH, -A - 0.1, A + 0.1, H - 0.22, H, s * (B + 0.1) - 0.01, s * (B + 0.1) + 0.01);
    kit.box('matte', WH, s * (A + 0.1) - 0.01, s * (A + 0.1) + 0.01, H - 0.22, H, -B - 0.1, B + 0.1);
  }
  kit.base = new THREE.Matrix4();
  const p = (px, pz) => new THREE.Vector3(px, 0, pz).applyMatrix4(Mof(x, y, rot));
  for (const [px, pz] of [[-A, -B], [A, -B], [-A, B], [A, B], [0, -B], [0, B]]) { const v = p(px, pz); col.addPolygon([[v.x - 0.08, v.z - 0.08], [v.x + 0.08, v.z - 0.08], [v.x + 0.08, v.z + 0.08], [v.x - 0.08, v.z + 0.08]], H); }
}

function bikeRack(kit, col, x, y, rot) { // rastrelliera a onda e una bici agganciata
  kit.base = Mof(x, y, rot);
  const n = 5, s = 0.7, K = '#9ea4a7';
  for (let i = 0; i < n; i++) {
    const g = new THREE.TorusGeometry(0.35, 0.022, 6, 14, Math.PI); g.translate((i - (n - 1) / 2) * s, 0.45, 0); kit.add('metal', g, K);
  }
  for (let i = 0; i <= n; i++) { const xx = (i - n / 2) * s; kit.box('metal', K, xx - 0.022, xx + 0.022, 0, 0.45, -0.022, 0.022); }
  // bici: ruote, telaio, manubrio, sella
  const bz = 0.12, BK = '#2c3a2e';
  for (const wx of [-0.55, 0.5]) { const w = new THREE.TorusGeometry(0.33, 0.022, 6, 20); w.translate(-0.6 + wx, 0.34, bz); kit.add('dark', w, '#1d1d1d'); }
  const tube = (a, b, r = 0.018) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), 5); g.translate(0, d.length() / 2, 0); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))); g.translate(a.x, a.y, a.z); kit.add('metal', g, BK); };
  const V = (a, b) => new THREE.Vector3(a, b, bz), rear = V(-1.15, 0.34), front = V(-0.1, 0.34), bb = V(-0.68, 0.3), seat = V(-0.8, 0.82), head = V(-0.25, 0.86);
  tube(rear, bb); tube(bb, seat); tube(seat, rear); tube(bb, head, 0.022); tube(seat, head); tube(head, front);
  kit.box('matte', '#1b1b1b', -0.92, -0.7, 0.84, 0.88, bz - 0.06, bz + 0.06);
  kit.box('metal', BK, -0.27, -0.23, 0.86, 0.9, bz - 0.28, bz + 0.28);
  kit.base = new THREE.Matrix4();
  col.addPolygon(boxPolyRot(x, -y, 1.9, 0.3, rot), 0.9);
}

function barrier(kit, P, Q) { // transenna pedonale grigio scuro
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), K = '#43474a';
  kit.base = Mof((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, Math.atan2(Q[1] - P[1], Q[0] - P[0]));
  for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) kit.box('metal', K, x - 0.03, x + 0.03, 0, 1.0, -0.03, 0.03);
  kit.box('metal', K, -L / 2, L / 2, 0.95, 1.0, -0.025, 0.025);
  kit.box('metal', K, -L / 2, L / 2, 0.25, 0.29, -0.02, 0.02);
  for (let x = -L / 2 + 0.2; x < L / 2 - 0.1; x += 0.16) kit.box('metal', K, x - 0.008, x + 0.008, 0.29, 0.95, -0.008, 0.008);
  kit.base = new THREE.Matrix4();
}

// ---------------------------------------------------------------- costruzione
export function buildBar({ kit, ctx, scene, world, col, texPlane, canvasTex, barTex }) {
  if (!ORIG) return;
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const bd = B.get(BAR_BODY), strip = B.get(BAR_STRIP);
  const polyW = ORIG.map(W);
  const front = edgesOf(polyW).reduce((a, e) => (e.N[1] > a.N[1] ? e : a));
  const F = facadeFrame(front.A, front.B, front.N), L = F.len;
  const inv = F.M.clone().invert();
  const loc = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(inv);
  const Pw = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(F.M);
  const D = Math.max(...[...polyW, ...(strip ? strip.poly.map(W) : [])].map(([x, z]) => -loc(x, z).z)); // fino alla facciata del teatro
  const G = 0.45, SOF = 3.7, TOP = 4.35, ZG = -DEPTH, box = (...a) => kit.box(...a);
  const gTex = [gastroTex(canvasTex, 7), gastroTex(canvasTex, 19)], pTex = pillarTex(canvasTex);

  // ---- marciapiede rialzato sotto il portico e tre gradini (anche sulla testata est)
  kit.base = F.M;
  box('pavers', '#efe5d3', -0.2, L + 0.3, 0, G, ZG - 0.05, 0.2);
  box('matte', '#ddd3c1', -0.2, L + 0.65, 0, 0.3, ZG, 0.55);
  box('matte', '#d4cab8', -0.2, L + 1.0, 0, 0.15, ZG, 0.9);
  const c4 = [Pw(-0.2, ZG), Pw(L + 1, ZG), Pw(-0.2, 0.9), Pw(L + 1, 0.9)];
  addRaised({
    box: [Math.min(...c4.map((v) => v.x)) - 0.5, Math.min(...c4.map((v) => v.z)) - 0.5, Math.max(...c4.map((v) => v.x)) + 0.5, Math.max(...c4.map((v) => v.z)) + 0.5],
    h: (x, z) => {
      const p = loc(x, z);
      if (p.x < -0.2 || p.x > L + 1.0 || p.z > 0.9 || p.z < ZG) return null;
      const d = Math.max(p.z - 0.2, p.x - (L + 0.3), 0);
      return d <= 0 ? G : d <= 0.35 ? 0.3 : 0.15;
    },
  });

  // ---- vetrine in fondo al portico: gastronomia a ovest, bar a est
  box('matte', '#d4d6d6', -0.2, L + 0.2, SOF - 0.55, SOF, ZG - 0.1, ZG + 0.02);
  const bays = [[0.15, 5.0, 0], [5.4, 10.0, 1], [10.4, 15.0, -1], [15.4, L - 0.15, -1]];
  for (const [x0, x1, k] of bays) {
    texPlane(scene, F, (x0 + x1) / 2, (G + SOF - 0.55) / 2, ZG + 0.01, x1 - x0, SOF - 0.55 - G, k >= 0 ? gTex[k] : barTex, { glow: 0.3, rough: 0.2 });
    kit.base = F.M;
    const n = Math.max(2, Math.round((x1 - x0) / 1.6));
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; box('metal', '#a3a8ab', x - 0.035, x + 0.035, G, SOF - 0.55, ZG, ZG + 0.08); }
    box('metal', '#a3a8ab', x0, x1, G, G + 0.12, ZG, ZG + 0.08);
    box('metal', '#a3a8ab', x0, x1, 2.66, 2.72, ZG, ZG + 0.08);
  }
  for (const x of [5.2, 10.2, 15.2]) box('matte', '#3a3d40', x - 0.2, x + 0.2, G, SOF, ZG - 0.1, ZG + 0.06);
  // porte: gastronomia (una anta) e bar (due ante)
  for (const [x0, x1, two] of [[7.1, 8.2, false], [16.4, 18.1, true]]) {
    box('glass', '#2a3238', x0, x1, G, 2.66, ZG + 0.08, ZG + 0.11);
    box('metal', '#8e9397', x0 - 0.05, x1 + 0.05, 2.62, 2.7, ZG + 0.08, ZG + 0.13);
    for (const x of two ? [x0, (x0 + x1) / 2, x1] : [x0, x1]) box('metal', '#8e9397', x - 0.04, x + 0.04, G, 2.66, ZG + 0.08, ZG + 0.13);
    for (const hx of two ? [(x0 + x1) / 2 - 0.12, (x0 + x1) / 2 + 0.12] : [x1 - 0.15]) box('metal', '#c9cdd0', hx - 0.015, hx + 0.015, 1.0, 1.9, ZG + 0.13, ZG + 0.17);
  }
  // pilastri del portico rivestiti scuri; quello in mezzo alla gastronomia porta la scritta su due facce
  for (const x of [0.25, 5.2, 10.2, 15.2, L - 0.25]) {
    box('matte', '#3a3d40', x - 0.22, x + 0.22, G, SOF, -0.72, -0.28);
    box('matte', '#2a2c2e', x - 0.25, x + 0.25, G, G + 0.07, -0.75, -0.25);
  }
  texPlane(scene, F, 5.2, 2.15, -0.275, 0.36, 2.9, pTex);
  texPlane(scene, F, 4.975, 2.15, -0.5, 0.36, 2.9, pTex, { rotY: -Math.PI / 2 });
  kit.base = F.M;
  // soffitto del portico con i faretti, soletta bianca col gocciolatoio
  box('matte', '#f2f2ef', -0.3, L + 0.3, SOF - 0.02, SOF, ZG, 0.05);
  for (let x = 1.2; x < L; x += 2.5) box('led', '#ffffff', x - 0.09, x + 0.09, SOF - 0.035, SOF - 0.02, -1.45, -1.27);
  box('matte', '#f0f0ec', -0.35, L + 0.35, SOF, TOP, -0.1, 0.06);
  box('matte', '#a5a8a8', -0.35, L + 0.35, SOF - 0.05, SOF, -0.08, 0.04);
  ctx.labels.push([F, 15.7, (SOF + TOP) / 2, 0.07, 5.2, 0.46, 'BAR CENTRALE', { bg: '#f0f0ec', fg: '#3a2a20', font: 'bold 92px Georgia', w: 1536, h: 130 }]);
  // fioriere in cemento sul bordo del marciapiede
  for (const [x0, x1] of [[1.0, 2.2], [3.1, 4.3], [6.1, 6.9]]) {
    box('matte', '#c9ad92', x0, x1, G, G + 0.5, -0.45, 0.05);
    shrubBall(kit, (x0 + x1) / 2 - 0.2, G + 0.75, -0.2, 0.42, '#466f34'); shrubBall(kit, (x0 + x1) / 2 + 0.25, G + 0.7, -0.18, 0.36, '#3c6230');
  }

  // ---- parapetto a pannelli scuri sul bordo del tetto
  const railing = (M, x0, x1, z) => {
    kit.base = M;
    const n = Math.max(1, Math.round((x1 - x0) / 2.4)), s = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) { const x = x0 + i * s; box('dark', '#3a3e42', x - 0.04, x + 0.04, TOP, TOP + 1.1, z - 0.04, z + 0.04); }
    box('dark', '#3a3e42', x0, x1, TOP + 1.04, TOP + 1.12, z - 0.06, z + 0.05);
    box('dark', '#3a3e42', x0, x1, TOP + 0.08, TOP + 0.13, z - 0.03, z + 0.03);
    box('glass', '#454c52', x0, x1, TOP + 0.15, TOP + 1.0, z - 0.015, z + 0.015);
  };
  railing(F.M, -0.3, L + 0.3, -0.05);

  // ---- fianchi: ovest (gastronomia, su via Monte Grappa) ed est (bar); x lungo il fianco, z verso fuori
  const Fw = { M: F.M.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)) }; // x = z del fronte
  const Fe = { M: F.M.clone().multiply(new THREE.Matrix4().makeTranslation(L, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)) }; // x = -z del fronte
  for (const [S, a0, a1, tex] of [[Fw, -D, ZG, gTex[1]], [Fe, -ZG, D, barTex]]) {
    kit.base = S.M;
    box('plaster', '#e3e2dc', a0, a1, 0, SOF, -0.3, 0);
    const g0 = a0 + (S === Fw ? 0.6 : 0.4), g1 = a1 - (S === Fw ? 0.4 : 0.6);
    texPlane(scene, S, (g0 + g1) / 2, 1.75, 0.015, g1 - g0, 2.5, tex, { glow: 0.25, rough: 0.2 });
    kit.base = S.M;
    const n = Math.max(2, Math.round((g1 - g0) / 1.6));
    for (let i = 0; i <= n; i++) { const x = g0 + ((g1 - g0) * i) / n; box('metal', '#a3a8ab', x - 0.035, x + 0.035, 0.45, 3.05, 0, 0.07); }
    box('metal', '#a3a8ab', g0, g1, 0.38, 0.5, 0, 0.07); box('metal', '#a3a8ab', g0, g1, 3.0, 3.06, 0, 0.07);
    box('matte', '#8f9396', a0, a1, 0, 0.38, 0, 0.04); // zoccolo
    const b0 = S === Fw ? -D : 0, b1 = S === Fw ? 0 : D;
    box('matte', '#f0f0ec', b0, b1, SOF, TOP, 0, 0.35);
    box('matte', '#a5a8a8', b0, b1, SOF - 0.05, SOF, 0.02, 0.33);
    railing(S.M, b0 + 0.3, b1 - 0.3, 0.2);
  }

  // ---- tetto basso a padiglione chiuso dal bordo bianco, lucernario lungo al centro (satellite)
  kit.base = F.M;
  box('matte', '#f0f0ec', -0.35, L + 0.35, SOF, TOP + 0.1, -D, -D + 0.35);
  const o = [0.3, L - 0.3, -D + 0.3, -0.3], sk = [4.8, L - 4.8, -9.8, -6.4], R = TOP + 0.7;
  const pos = [];
  const quad = (a, b, c, d) => {
    const n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c), new THREE.Vector3(...a)));
    if (n.y < 0) [b, d] = [d, b];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  };
  quad([o[0], TOP, o[3]], [o[1], TOP, o[3]], [sk[1], R, sk[3]], [sk[0], R, sk[3]]);
  quad([o[1], TOP, o[2]], [o[0], TOP, o[2]], [sk[0], R, sk[2]], [sk[1], R, sk[2]]);
  quad([o[0], TOP, o[2]], [o[0], TOP, o[3]], [sk[0], R, sk[3]], [sk[0], R, sk[2]]);
  quad([o[1], TOP, o[3]], [o[1], TOP, o[2]], [sk[1], R, sk[2]], [sk[1], R, sk[3]]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.computeVertexNormals();
  kit.add('metal', rg, '#c4c7c8');
  box('matte', '#d8dadb', o[0], o[1], SOF, TOP, o[2], o[3]); // solaio sotto le falde
  box('glass', '#2b3237', sk[0], sk[1], R - 0.02, R + 0.1, sk[2], sk[3]);
  for (let x = sk[0]; x <= sk[1] + 0.01; x += (sk[1] - sk[0]) / 8) box('metal', '#9da2a5', x - 0.03, x + 0.03, R + 0.1, R + 0.14, sk[2], sk[3]);
  box('metal', '#9da2a5', sk[0], sk[1], R + 0.1, R + 0.14, (sk[2] + sk[3]) / 2 - 0.03, (sk[2] + sk[3]) / 2 + 0.03);

  // ---- tavolini sotto il portico del bar
  for (const x of [11.4, 13.6, 19.2]) bistro(kit, F.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, G, -1.45)), col);
  if (bd) { bd.h = 5.5; if (bd.collider) bd.collider.height = bd.h; }
  if (strip) { strip.h = 5.5; if (strip.collider) strip.collider.height = strip.h; }
  const door = { pos: Pw(17.25, -1.2), wall: Pw(17.25, ZG), normal: new THREE.Vector3(F.N[0], 0, F.N[1]) };
  if (world.places.bar) world.places.bar.door = door;

  piazza(kit, world, col, Math.atan2(-(front.B[1] - front.A[1]), front.B[0] - front.A[0])); // rot: x locale lungo il fronte
}

// ---------------------------------------------------------------- la piazza
function piazza(kit, world, col, rot) {
  // fasce chiare nel porfido: cornice, una fascia verticale e una orizzontale; la fontana le interrompe
  const hole = fountainPoly(FW + 0.15);
  const stripe = (P, Q, w = 0.3) => {
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), n = Math.ceil(L / 0.4), at = (t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
    let run = null;
    const flush = (t1) => {
      if (run == null) return;
      const a = at(run), b = at(t1), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.base = Mof((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]));
      kit.box('matte', '#ebe7de', -l / 2 - w / 2, l / 2 + w / 2, 0.085, 0.097, -w / 2, w / 2);
      run = null;
    };
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, m = at((t0 + t1) / 2);
      if (inPoly(m[0], m[1], hole)) flush(t0); else if (run == null) run = t0;
    }
    flush(1);
    kit.base = new THREE.Matrix4();
  };
  const TL = [-110.21, 0.35], TR = [-93.48, 3.88], BR = [-90.09, -12.71], BL = [-106.82, -16.11];
  stripe(TL, TR); stripe(TR, BR); stripe(BR, BL); stripe(BL, TL);
  stripe([-101.92, 2.26], [-98.41, -14.0]);
  stripe([-108.94, -7.65], [-91.83, -4.18]);

  // fontana scavata: bordo in pietra chiara a filo, pareti, fondo chiaro, acqua bassa e ugelli
  const ux = FB[0] - FA[0], uy = FB[1] - FA[1], FL = Math.hypot(ux, uy);
  kit.base = Mof(FA[0], FA[1], Math.atan2(uy, ux));
  const ST = '#e2dccd', IN = FW - 0.25;
  kit.box('matte', ST, 0, FL, -0.12, 0.07, IN, FW); kit.box('matte', ST, 0, FL, -0.12, 0.07, -FW, -IN);
  kit.box('matte', ST, 0, 0.25, -0.12, 0.07, -IN, IN); kit.box('matte', ST, FL - 0.25, FL, -0.12, 0.07, -IN, IN);
  kit.box('matte', '#c9c2b2', 0.25, FL - 0.25, -0.62, -0.12, IN, IN + 0.05); kit.box('matte', '#c9c2b2', 0.25, FL - 0.25, -0.62, -0.12, -IN - 0.05, -IN);
  kit.box('matte', '#c9c2b2', 0.2, 0.25, -0.62, -0.12, -IN, IN); kit.box('matte', '#c9c2b2', FL - 0.25, FL - 0.2, -0.62, -0.12, -IN, IN);
  kit.box('matte', '#d7d0c0', 0.25, FL - 0.25, -0.66, -0.6, -IN, IN);
  for (let x = 1.2; x < FL - 0.8; x += 2.05) {
    const u = new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10); u.translate(x, -0.56, 0); kit.add('metal', u, '#8c7a55'); // ugello in bronzo
    const g = new THREE.ConeGeometry(0.09, 0.16, 8); g.translate(x, -0.2, 0); kit.add('matte', g, '#f3f6f6'); // spuma
  }
  kit.box('pool', '#ffffff', 0.25, FL - 0.25, -0.29, -0.27, -IN, IN);
  kit.base = new THREE.Matrix4();
  col.addPolygon(fountainPoly(FW).map(([x, y]) => [x, -y]), 0.6);

  // alberelli con la griglia in ghisa
  const tint = leafTint('#6a9a45', 0.64);
  for (const [x, y, H] of [[-90.28, 3.1, 6.4], [-98.6, -3.14, 6.0], [-102.99, -5.72, 4.8], [-93.91, -5.91, 4.9], [-98.23, -8.55, 4.7], [-107.21, -9.12, 5.4], [-101.83, -11.85, 5.0], [-89.68, -2.78, 4.6]]) {
    addTree('broad', x, -y, H, { tint, w: 0.72 });
    kit.base = Mof(x, y, rot);
    kit.box('dark', '#2f2e2c', -0.5, 0.5, 0.05, 0.075, -0.5, 0.5);
    for (let i = -4; i <= 4; i++) kit.box('dark', '#1f1e1d', i * 0.11 - 0.02, i * 0.11 + 0.02, 0.075, 0.08, -0.45, 0.45);
    kit.base = new THREE.Matrix4();
    col.addPolygon([[x - 0.2, -y - 0.2], [x + 0.2, -y - 0.2], [x + 0.2, -y + 0.2], [x - 0.2, -y + 0.2]], 3);
  }
  // vasi neri con gli arbusti attorno al dehors
  for (const [x, y, big] of [[-102.47, 2.15], [-102.23, 0.37], [-101.71, -1.66], [-93.23, 4.31, true], [-92.0, 6.85], [-92.33, 0.51, true]]) blackPot(kit, col, x, y, big);
  // gazebo del dehors con i tavolini, altri tavolini attorno
  gazebo(kit, col, -97.34, 1.54, rot);
  for (const [x, y] of [[-98.2, 2.2], [-96.4, 0.8], [-94.6, 2.4], [-94.2, -0.6], [-100.4, 1.2]]) bistro(kit, Mof(x, y), col);
  // lampioni a due lame
  for (const [x, y] of [[-106.92, -4.34], [-95.81, -7.31], [-90.47, -4.89], [-90.5, 7.13]]) bladeLamp(kit, world, col, x, y, rot);
  // rastrelliera con la bici e divieto di sosta vicino all'angolo su via Monte Grappa
  bikeRack(kit, col, -108.3, -1.3, rot);
  kit.base = Mof(-106.3, -2.3, rot);
  kit.box('metal', '#9aa0a3', -0.03, 0.03, 0, 2.95, -0.03, 0.03);
  kit.box('metal', '#9aa0a3', -0.33, 0.33, 2.0, 2.95, -0.05, -0.03);
  kit.base = new THREE.Matrix4();
  world.barSign = [-106.3, -2.3, rot];
  col.addPolygon([[-106.4, 2.2], [-106.2, 2.2], [-106.2, 2.4], [-106.4, 2.4]], 3);
  // transenne verso gli stalli lungo via Monte Grappa
  const P0 = [-110.04, -4.42], P1 = [-108.28, -12.98], nB = 4;
  for (let i = 0; i < nB; i++) {
    const a = [P0[0] + ((P1[0] - P0[0]) * i) / nB, P0[1] + ((P1[1] - P0[1]) * i) / nB], b = [P0[0] + ((P1[0] - P0[0]) * (i + 0.92)) / nB, P0[1] + ((P1[1] - P0[1]) * (i + 0.92)) / nB];
    barrier(kit, a, b);
    col.addPolygon(boxPolyRot((a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.06, Math.atan2(b[1] - a[1], b[0] - a[0])), 1.0);
  }
}

// cartello del divieto di sosta: piano con la texture, rivolto verso la piazza (sud)
export function barSignPlane(scene, world, canvasTex) {
  if (!world.barSign) return;
  const [x, y, rot] = world.barSign;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.99), new THREE.MeshStandardMaterial({ map: signTex(canvasTex), roughness: 0.6 }));
  m.matrixAutoUpdate = false;
  m.matrix.copy(Mof(x, y, rot)).multiply(new THREE.Matrix4().makeTranslation(0, 2.47, 0.0));
  scene.add(m);
}
