// Villa bianca di Piazza Umberto I, angolo via Roma, con la pasticceria (Street View 2025, satellite dell'utente).
// Posizione: la facciata è triangolata da quattro panoramiche di via Roma e della piazza (scarti di 1°): sta 2,4 m più a sud
// della pianta OSM e ruota di 4°, a 13,4 m dall'asse di via Roma.
// Corpo principale di tre piani (12 x 9,6 m): piano terra a bugnato, lesene d'angolo a bugne, marcapiano, piano nobile con
// cinque aperture e il balconcino a balaustra al centro, secondo piano con le finestrelle quadrate, fregio e cornicione,
// tetto a padiglione basso. La villa è in restauro: finestre senza serramenti, un'apertura tamponata col compensato.
// Due ali basse a terrazza con balaustra (tavole del cantiere appoggiate sopra): a ovest la pasticceria con le tende chiare,
// a est la porta chiusa col cartello di cantiere. Dietro, a nord, la torretta di due piani con la terrazza e i ponteggi.
// Lato est: cancello verde del cantiere tra pilastri bianchi, poi il muretto bianco con la siepe fino alla piazza del mercato.
// Dentro il recinto il cantiere: gru a torre (braccio verso ovest-sud-ovest, sopra la villa), baracca, bagno chimico,
// cassone, bancali di mattoni, cumuli di sabbia e ghiaia, rete arancione. A nord-ovest la tettoia in legno dietro il muro.
// Davanti: marciapiede rialzato lungo la facciata col cordolo rosso e il parcheggio a spina di pesce su via Roma.
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry } from './landmarks.js';
import { hedgeBox } from './hedges.js';
import { addRaised } from './underpass.js';
import { makeCarModel, addStaticCar } from './vehicle.js';

export const VILLA = 367674964, VILLA_W = 367670942, VILLA_T = 367672273;
for (const id of [VILLA, VILLA_W, VILLA_T]) DETAILED.add(id);
SPEC_H.set(VILLA, 11.2); SPEC_H.set(VILLA_W, 4.5); SPEC_H.set(VILLA_T, 7.6);

// terna della facciata: origine nello spigolo sud-ovest del corpo, x verso est lungo la facciata, z verso via Roma (dati)
const SW = [-186.7, -46.9], SE = [-175.3, -43.5];
const LB = Math.hypot(SE[0] - SW[0], SE[1] - SW[1]);
const U = [(SE[0] - SW[0]) / LB, (SE[1] - SW[1]) / LB], N = [U[1], -U[0]];
const DB = 9.6, WW = 3.4, WD = 5.6, EW = 3.9, ED = 7.0; // corpo, ala ovest, ala est
const TX0 = 7.6, TX1 = 11.8, TZ0 = -14.6, TZ1 = -9.6;  // torretta dietro il corpo
const TH = Math.atan2(U[1], U[0]);
const D = (x, z) => [SW[0] + x * U[0] + z * N[0], SW[1] + x * U[1] + z * N[1]];
const fromD = (x, y) => [(x - SW[0]) * U[0] + (y - SW[1]) * U[1], (x - SW[0]) * N[0] + (y - SW[1]) * N[1]];
const FM = (x = 0, z = 0, rot = 0) => new THREE.Matrix4().makeRotationY(TH).setPosition(SW[0], 0, -SW[1])
  .multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(rot));
const rectD = (x0, x1, z0, z1) => [D(x0, z0), D(x1, z0), D(x1, z1), D(x0, z1)];
const polyW = (pts) => pts.map(([x, z]) => { const d = D(x, z); return [d[0], -d[1]]; });
const toF = (wx, wz) => { const dx = wx - SW[0], dz = wz + SW[1]; return [dx * Math.cos(TH) - dz * Math.sin(TH), dx * Math.sin(TH) + dz * Math.cos(TH)]; };
const inPoly = (x, y, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};

// recinto est: cancello tra i pilastri, poi muretto con la siepe fino all'angolo della piazza del mercato
const GATE = [LB + EW + 0.05, 21.0], GZ = -0.9;
const HC = fromD(-158.5, -42.7);                // angolo del muretto, dove comincia la siepe lungo la piazza
const hedgeX = (z) => GATE[1] + ((z - GZ) * (HC[0] - GATE[1])) / (HC[1] - GZ);
const WALK = 3.0, WALK_H = 0.18;                // marciapiede rialzato davanti alla villa
const WP = [[-WW, 0], [LB + EW, 0], [LB + EW, GZ], [GATE[1], GZ], [hedgeX(WALK), WALK], [-WW, WALK]];

export function preparePasticceria(map) {
  const set = (id, poly) => { const b = map.buildings.find((q) => q.id === id); if (b) b.poly = poly; };
  set(VILLA, rectD(0, LB, -DB, 0));
  set(VILLA_W, rectD(-WW, 0, -WD, 0));
  set(VILLA_T, rectD(TX0, TX1, TZ0, TZ1));
}

// ---------------------------------------------------------------- texture
function textures(canvasTex) {
  const r = mulberry(4965);
  const shop = canvasTex(512, 256, (g, w, h) => { // interno della pasticceria: banco frigo, vassoi, mensole
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f4e6cf'); bg.addColorStop(1, '#c9ae8a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.8)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(50 + i * 100, 14, 12, 0, 7); g.fill(); }
    for (let k = 0; k < 2; k++) { g.fillStyle = '#8a6a4a'; g.fillRect(0, 50 + k * 40, w, 5); for (let x = 8; x < w; x += 22) { g.fillStyle = `hsl(${20 + r() * 30},${40 + r() * 30}%,${45 + r() * 30}%)`; g.fillRect(x, 50 + k * 40 - 18, 16, 18); } }
    g.fillStyle = '#e9eef0'; g.fillRect(0, 150, w, 40); // vetro del banco
    for (let x = 10; x < w; x += 34) { g.fillStyle = ['#f3d9e0', '#6b3a22', '#f6efe0', '#e8b04a', '#c2523e'][Math.floor(r() * 5)]; g.beginPath(); g.ellipse(x + 12, 175, 13, 8, 0, 0, 7); g.fill(); }
    g.fillStyle = '#5a3e2a'; g.fillRect(0, 190, w, 66);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, h);
  });
  const notice = canvasTex(256, 256, (g, w, h) => { // cartello di cantiere
    g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, w, 40);
    g.fillStyle = '#fff'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('CANTIERE EDILE', w / 2, 29);
    g.fillStyle = '#222'; g.font = 'bold 15px Arial'; g.fillText('LAVORI DI RESTAURO E', w / 2, 66); g.fillText('RISANAMENTO CONSERVATIVO', w / 2, 84);
    g.fillStyle = '#555'; for (let y = 104; y < 240; y += 13) g.fillRect(18, y, 60 + r() * 30, 4), g.fillRect(118, y, 70 + r() * 50, 4);
  });
  const gateSign = canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c62828'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#c62828'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('VIETATO', w / 2, 52);
    g.fillStyle = '#222'; g.font = 'bold 19px Arial'; g.fillText("L'ACCESSO AI NON", w / 2, 90); g.fillText('ADDETTI AI LAVORI', w / 2, 116);
  });
  const poster = canvasTex(128, 180, (g, w, h) => {
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8322a'; g.fillRect(0, 0, w, 46);
    g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('AVVISO', w / 2, 32);
    g.fillStyle = '#444'; for (let y = 62; y < 170; y += 12) g.fillRect(12, y, 90 + r() * 14, 4);
  });
  return { shop, notice, gateSign, poster };
}

// ---------------------------------------------------------------- costruzione
export function buildPasticceria({ kit, ctx, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!B.get(VILLA)) return;
  const F = { M: FM() };
  const tx = textures(canvasTex);
  const r = mulberry(4964);
  const I = () => { kit.base = FM(); };
  const WALL = '#efece3', TRIM = '#f7f5ef', GROOVE = '#d3cec3', DARK = '#2b2a28', STONE = '#d6d2c8';
  const ORANGE = '#c8492f', WOOD = '#b89060', STEEL = '#a3a8aa';
  const bar = (mat, c, p, q, rad = 0.025) => {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), len = a.distanceTo(b);
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1));
    kit.add(mat, new THREE.CylinderGeometry(rad, rad, len, 4), c, m);
  };
  const solid = (x0, x1, z0, z1, h) => col.addPolygon(polyW([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), h);

  // finestra nella terna corrente (x lungo la parete, z verso l'esterno): vano scuro arretrato dentro la cornice
  const win = (xc, y0, y1, w, o = {}) => {
    const t = o.t ?? 0.13, a = xc - w / 2, b = xc + w / 2;
    kit.box('matte', o.fill ?? DARK, a, b, y0, y1, 0, 0.02);
    kit.box('matte', TRIM, a - t, a, y0, y1 + t, 0, 0.07); kit.box('matte', TRIM, b, b + t, y0, y1 + t, 0, 0.07);
    kit.box('matte', TRIM, a, b, y1, y1 + t, 0, 0.07);
    if (y0 > 0.2) kit.box('matte', TRIM, a - t - 0.06, b + t + 0.06, y0 - 0.1, y0, 0, 0.12); // davanzale
    if (o.cap) kit.box('matte', TRIM, a - t - 0.1, b + t + 0.1, y1 + t, y1 + t + 0.1, 0, 0.15);
    if (o.mesh) for (let k = 1; k < 6; k++) { const x = a + (k * w) / 6; kit.box('matte', '#4e4d4a', x - 0.008, x + 0.008, y0 + 0.04, y1 - 0.04, 0.03, 0.035); }
    if (o.plank) for (const f of [0.3, 0.62]) { const y = y0 + (y1 - y0) * f; kit.box('matte', WOOD, a - 0.08, b + 0.08, y - 0.1, y + 0.1, 0.07, 0.1); }
  };
  // balaustra a colonnine (terna corrente: lungo x da a a b, alla profondità z, sulla quota yb)
  const baluster = (() => {
    const p = [[0, 0], [0.065, 0], [0.07, 0.05], [0.045, 0.1], [0.085, 0.28], [0.095, 0.36], [0.055, 0.48], [0.038, 0.53], [0.06, 0.58], [0.065, 0.64], [0, 0.64]];
    return new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 6);
  })();
  const balustrade = (a, b, z, yb, post = 1.7) => {
    const n = Math.max(1, Math.round((b - a) / post));
    for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; kit.box('matte', TRIM, x - 0.11, x + 0.11, yb, yb + 0.9, z - 0.11, z + 0.11); }
    for (let k = 0; k < n; k++) {
      const xa = a + ((b - a) * k) / n + 0.2, xb = a + ((b - a) * (k + 1)) / n - 0.2, m = Math.max(1, Math.round((xb - xa) / 0.2));
      for (let j = 0; j <= m; j++) { const g = baluster.clone(); g.translate(xa + ((xb - xa) * j) / m, yb + 0.1, z); kit.add('matte', g, TRIM); }
    }
    kit.box('matte', TRIM, a, b, yb, yb + 0.1, z - 0.1, z + 0.1);
    kit.box('matte', TRIM, a - 0.04, b + 0.04, yb + 0.74, yb + 0.84, z - 0.13, z + 0.13);
  };
  const along = (ax, az, bx, bz, fn) => { // esegue fn(len) in una terna da A a B (coordinate della facciata)
    const len = Math.hypot(bx - ax, bz - az);
    kit.base = FM(ax, az, Math.atan2(-(bz - az), bx - ax)); fn(len); I();
  };
  const plank = (len, yb) => kit.box('matte', WOOD, 0, len, yb + 0.84, yb + 0.88, -0.15, 0.15); // tavole del cantiere sulla balaustra

  // ================================================================ corpo principale
  I();
  kit.box('plaster', WALL, 0, LB, 0, 9.7, -DB, 0);
  kit.box('matte', STONE, -0.04, LB + 0.04, 0, 0.35, -DB - 0.04, 0.04); // zoccolo
  for (let y = 0.72; y < 3.3; y += 0.37) kit.box('matte', GROOVE, -0.012, LB + 0.012, y, y + 0.03, -DB - 0.012, 0.012); // bugnato
  const band = (y0, y1, p, c = TRIM) => kit.box('matte', c, -p, LB + p, y0, y1, -DB - p, p);
  band(3.35, 3.62, 0.1);          // marcapiano
  band(4.33, 4.4, 0.04);          // fascia dei davanzali del piano nobile
  band(7.06, 7.12, 0.035);        // fascia del secondo piano
  band(8.62, 9.3, 0.03, '#f3f1ea'); // fregio
  band(9.3, 9.44, 0.22); band(9.44, 9.6, 0.42); band(9.6, 9.7, 0.5, '#e9e6dd'); // cornicione a gradoni
  for (const [cx, cz] of [[0, 0], [LB, 0], [0, -DB], [LB, -DB]]) { // lesene d'angolo a bugne
    const x0 = cx ? LB - 0.5 : -0.06, x1 = cx ? LB + 0.06 : 0.5, z0 = cz ? -DB - 0.06 : -0.5, z1 = cz ? -DB + 0.5 : 0.06;
    kit.box('plaster', TRIM, x0, x1, 0.35, 8.62, z0, z1);
    for (let y = 0.8; y < 8.5; y += 0.45) kit.box('matte', GROOVE, x0 - 0.008, x1 + 0.008, y, y + 0.03, z0 - 0.008, z1 + 0.008);
  }
  const XS = [1.55, 3.75, LB / 2, LB - 3.75, LB - 1.55];
  // --- fronte su via Roma
  XS.forEach((x, i) => {
    if (i === 2) win(x, 3.62, 6.25, 1.0, { cap: true, mesh: true }); // portafinestra del balcone
    else win(x, 4.45, 6.25, 0.95, { cap: true, mesh: i !== 3, plank: i === 3 });
    win(x, 7.2, 8.0, 0.8, { t: 0.11 });
  });
  { // balconcino a balaustra su mensole
    const a = LB / 2 - 0.8, b = LB / 2 + 0.8;
    kit.box('matte', TRIM, a - 0.1, b + 0.1, 3.62, 3.8, 0, 0.72);
    for (const x of [a + 0.15, b - 0.15]) kit.box('matte', TRIM, x - 0.09, x + 0.09, 3.2, 3.62, 0, 0.6);
    balustrade(a, b, 0.6, 3.8, 1.6);
    along(a, 0.05, a, 0.6, (l) => balustrade(0, l, 0, 3.8, 1)); along(b, 0.6, b, 0.05, (l) => balustrade(0, l, 0, 3.8, 1));
  }
  // vetrina e porta della pasticceria (telai arancio), tenda chiara
  const shopFront = (a, b, doorLeft = true) => {
    kit.box('matte', TRIM, a - 0.16, b + 0.16, 0, 2.78, 0, 0.05); // cornice in pietra
    kit.box('matte', '#3a2e26', a, b, 0, 2.62, 0, 0.055);
    texPlane(scene, F, (a + b) / 2, 1.42, 0.06, b - a - 0.1, 2.3, tx.shop, { glow: 0.55 });
    for (const x of [a, b]) kit.box('matte', ORANGE, x - 0.05, x + 0.05, 0, 2.62, 0.04, 0.12);
    kit.box('matte', ORANGE, a, b, 2.52, 2.62, 0.04, 0.12); kit.box('matte', ORANGE, a, b, 0, 0.3, 0.04, 0.12);
    const m = doorLeft ? a + 0.95 : b - 0.95; kit.box('matte', ORANGE, m - 0.04, m + 0.04, 0, 2.6, 0.04, 0.12); // montante della porta
    kit.box('matte', '#c9c2b4', a - 0.1, b + 0.1, 0, 0.04, 0.05, 0.35); // soglia
  };
  const awning = (a, b, text) => {
    const g = new THREE.BoxGeometry(b - a, 0.04, 1.3); g.rotateX(0.42); g.translate((a + b) / 2, 3.0, 0.62); kit.add('matte', g, '#efe7d0');
    kit.box('matte', '#efe7d0', a, b, 2.5, 2.78, 1.2, 1.23);
    for (const x of [a + 0.05, b - 0.05]) kit.box('metal', '#8a8a86', x - 0.015, x + 0.015, 2.7, 3.2, 0, 1.2);
    ctx.labels.push([F, (a + b) / 2, 2.64, 1.235, Math.min(2.4, b - a - 0.3), 0.24, text, { bg: null, fg: '#7a5232', font: 'italic bold 78px Georgia', w: 1024, h: 110 }]);
  };
  shopFront(1.45, 3.25); awning(0.8, 3.9, 'Pasticceria');
  { // portone centrale in legno con gli avvisi
    const a = LB / 2 - 0.53, b = LB / 2 + 0.53;
    kit.box('matte', TRIM, a - 0.2, b + 0.2, 0, 3.0, 0, 0.06);
    kit.box('matte', '#5b432e', a, b, 0, 2.8, 0, 0.08);
    for (const x of [a + 0.1, (a + b) / 2 + 0.03]) for (const y of [0.25, 1.5]) kit.box('matte', '#4d3826', x, x + 0.4, y, y + 1.05, 0.08, 0.1);
    texPlane(scene, F, a + 0.32, 1.5, 0.105, 0.34, 0.48, tx.poster, {});
    texPlane(scene, F, b - 0.3, 1.25, 0.105, 0.3, 0.42, tx.poster, {});
  }
  { // apertura tamponata col compensato
    const a = LB - 3.5, b = LB - 1.6;
    kit.box('matte', TRIM, a - 0.16, b + 0.16, 0, 3.0, 0, 0.05);
    kit.box('matte', '#b48d5c', a, b, 0, 2.85, 0, 0.07);
    for (const x of [a + 0.62, a + 1.25]) kit.box('matte', '#9a7646', x - 0.01, x + 0.01, 0, 2.85, 0.07, 0.075);
    kit.box('matte', '#9a7646', a, b, 1.42, 1.44, 0.07, 0.075);
  }
  // --- retro (nord): la torretta copre le aperture basse del lato est
  kit.base = FM(LB, -DB, Math.PI);
  XS.forEach((x, i) => {
    const hid = x < TX1 - TX0 + 0.6 + (LB - TX1);
    if (!hid) win(x, 4.45, 6.25, 0.95, { cap: true, plank: i === 2 });
    if (!hid) win(x, 0.9, 2.5, 0.9, { plank: true });
    win(x, 7.2, 8.0, 0.8, { t: 0.11 });
  });
  // --- fianco ovest (da nord a sud) e fianco est (da sud a nord): portefinestre sulle terrazze
  kit.base = FM(0, -DB, -Math.PI / 2);
  win(DB - 2.6, 3.62, 6.25, 1.0, { cap: true, plank: true }); win(2.6, 4.45, 6.25, 0.95, { cap: true, mesh: true });
  win(DB - 2.6, 7.2, 8.0, 0.8, { t: 0.11 }); win(2.6, 7.2, 8.0, 0.8, { t: 0.11 }); win(1.9, 0.9, 2.5, 0.9, { mesh: true });
  kit.base = FM(LB, 0, Math.PI / 2);
  win(2.6, 3.62, 6.25, 1.0, { cap: true, mesh: true }); win(DB - 2.4, 4.45, 6.25, 0.95, { cap: true, mesh: true });
  win(2.6, 7.2, 8.0, 0.8, { t: 0.11 }); win(DB - 2.4, 7.2, 8.0, 0.8, { t: 0.11 });
  I();
  // --- tetto a padiglione basso e comignolo
  hipRoof(kit, 'roof', '#a8614a', { M: FM(LB / 2, -DB / 2), L: LB, W: DB }, 9.7, { eave: 0.85, pitch: 0.3 }); I();
  kit.box('plaster', '#e6e1d6', 3.9, 4.5, 9.7, 11.5, -5.2, -4.6); kit.box('matte', '#8a8580', 3.8, 4.6, 11.5, 11.62, -5.3, -4.5);

  // ================================================================ ali basse a terrazza
  const wing = (x0, x1, z0) => {
    kit.box('plaster', WALL, x0, x1, 0, 3.35, z0, 0);
    kit.box('matte', STONE, x0 - 0.04, x1 + 0.04, 0, 0.35, z0 - 0.04, 0.04);
    for (let y = 0.72; y < 3.3; y += 0.37) kit.box('matte', GROOVE, x0 - 0.012, x1 + 0.012, y, y + 0.03, z0 - 0.012, 0.012);
    kit.box('matte', TRIM, x0 - 0.12, x1 + 0.12, 3.35, 3.55, z0 - 0.12, 0.12);
    kit.box('matte', '#cfcbc2', x0, x1, 3.55, 3.6, z0, 0);
  };
  const YB = 3.6;
  // ala ovest: la seconda vetrina della pasticceria, la tenda, la terrazza con le tavole sulla balaustra
  wing(-WW, 0, -WD);
  kit.box('plaster', TRIM, -WW - 0.05, -WW + 0.4, 0.35, 3.35, -0.4, 0.05); // lesena d'angolo
  shopFront(-2.75, -0.6, false); awning(-3.1, -0.3, 'Pasticceria');
  along(-WW + 0.11, -0.11, 0, -0.11, (l) => { balustrade(0, l, 0, YB); plank(l, YB); });
  along(-WW + 0.11, -WD + 0.11, -WW + 0.11, -0.11, (l) => { balustrade(0, l, 0, YB); plank(l, YB); });
  along(0, -WD + 0.11, -WW + 0.11, -WD + 0.11, (l) => balustrade(0, l, 0, YB));
  kit.base = FM(-WW, -WD, -Math.PI / 2); win(2.4, 0.9, 2.5, 0.9, { mesh: true }); I();
  // ala est: porta chiusa col compensato e il cartello di cantiere
  wing(LB, LB + EW, -ED);
  kit.box('plaster', TRIM, LB + EW - 0.4, LB + EW + 0.05, 0.35, 3.35, -0.4, 0.05);
  { const a = LB + 1.0, b = LB + 2.7;
    kit.box('matte', TRIM, a - 0.16, b + 0.16, 0, 2.75, 0, 0.05);
    kit.box('matte', '#b48d5c', a, b, 0, 2.6, 0, 0.07);
    texPlane(scene, F, (a + b) / 2, 1.95, 0.085, 1.15, 1.15, tx.notice, {}); }
  along(LB, -0.11, LB + EW - 0.11, -0.11, (l) => { balustrade(0, l, 0, YB); plank(l, YB); });
  along(LB + EW - 0.11, -0.11, LB + EW - 0.11, -ED + 0.11, (l) => balustrade(0, l, 0, YB));
  along(LB + EW - 0.11, -ED + 0.11, LB, -ED + 0.11, (l) => balustrade(0, l, 0, YB));
  kit.base = FM(LB + EW, 0, Math.PI / 2); win(2.2, 0.9, 2.4, 0.9, { mesh: true }); win(5.2, 0, 2.3, 1.2, { plank: true, fill: '#b48d5c' }); I();
  col.addPolygon(polyW([[LB, -ED], [LB + EW, -ED], [LB + EW, 0], [LB, 0]]), 4.5);

  // ================================================================ torretta nord, intonaco grigio rigato dalla pioggia
  kit.box('plaster', '#d8d3c8', TX0, TX1, 0, 6.5, TZ0, TZ1);
  kit.box('matte', '#cfcabe', TX0 - 0.04, TX1 + 0.04, 0, 0.35, TZ0 - 0.04, TZ1);
  kit.box('matte', '#e4e0d6', TX0 - 0.12, TX1 + 0.12, 6.5, 6.68, TZ0 - 0.12, TZ1);
  kit.box('matte', '#bdb8ae', TX0, TX1, 6.68, 6.72, TZ0, TZ1);
  for (let k = 0; k < 26; k++) { // colature scure
    const side = k % 3, t = r(), y1 = 6.4 - r() * 0.6, y0 = y1 - 1.2 - r() * 3.2, w = 0.03 + r() * 0.07;
    if (side === 0) { const z = TZ0 + 0.2 + t * 4.6; kit.box('matte', '#a8a297', TX0 - 0.006, TX0, y0, y1, z, z + w); }
    else if (side === 1) { const x = TX0 + 0.2 + t * 3.8; kit.box('matte', '#a8a297', x, x + w, y0, y1, TZ0 - 0.006, TZ0); }
    else { const z = TZ0 + 0.2 + t * 4.6; kit.box('matte', '#a8a297', TX1, TX1 + 0.006, y0, y1, z, z + w); }
  }
  along(TX0 + 0.11, TZ1, TX0 + 0.11, TZ0 + 0.11, (l) => balustrade(0, l, 0, 6.72));
  along(TX0 + 0.11, TZ0 + 0.11, TX1 - 0.11, TZ0 + 0.11, (l) => balustrade(0, l, 0, 6.72));
  along(TX1 - 0.11, TZ0 + 0.11, TX1 - 0.11, TZ1, (l) => balustrade(0, l, 0, 6.72));
  kit.box('plaster', '#d0cbc0', TX1 - 0.85, TX1 - 0.25, 6.5, 8.7, TZ0 + 0.25, TZ0 + 0.85); kit.box('matte', '#8a8580', TX1 - 0.95, TX1 - 0.15, 8.7, 8.82, TZ0 + 0.15, TZ0 + 0.95);
  kit.base = FM(TX0, TZ0, -Math.PI / 2); for (const x of [1.4, 3.6]) { win(x, 0.9, 2.4, 0.85, { plank: x > 2 }); win(x, 3.9, 5.5, 0.85, {}); }
  kit.base = FM(TX1, TZ0, Math.PI); for (const x of [1.2, 3.0]) { win(x, 3.9, 5.5, 0.85, { mesh: true }); } win(2.1, 0, 2.3, 1.1, { fill: '#5b432e' });
  kit.base = FM(TX1, TZ1, Math.PI / 2); for (const x of [1.4, 3.6]) { win(x, 0.9, 2.4, 0.85, {}); win(x, 3.9, 5.5, 0.85, { plank: x < 2 }); }
  I();

  // ================================================================ ponteggi (fianco ovest della torretta e retro del corpo)
  const scaffold = (a, b, top) => {
    const n = Math.max(1, Math.round((b - a) / 1.8));
    for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; for (const z of [0.35, 1.15]) kit.box('metal', STEEL, x - 0.024, x + 0.024, 0, top, z - 0.024, z + 0.024); }
    for (let y = 2; y <= top; y += 2) {
      for (const z of [0.35, 1.15]) kit.box('metal', STEEL, a, b, y - 0.024, y + 0.024, z - 0.024, z + 0.024);
      kit.box('matte', WOOD, a, b, y + 0.025, y + 0.065, 0.3, 1.2);
      kit.box('metal', STEEL, a, b, y + 1.0, y + 1.04, 1.13, 1.17);
    }
    for (let k = 0; k < n; k++) { const x0 = a + ((b - a) * k) / n, x1 = a + ((b - a) * (k + 1)) / n; for (let y = 0; y + 2 <= top; y += 4) bar('metal', STEEL, [x0, y, 1.15], [x1, y + 2, 1.15], 0.022); }
  };
  kit.base = FM(TX0, TZ0, -Math.PI / 2); scaffold(0.1, TZ1 - TZ0 + 0.2, 8.0);
  kit.base = FM(LB, -DB, Math.PI); scaffold(LB - TX0 + 0.3, LB - 3.0, 9.0); I();
  col.addPolygon(polyW([[TX0 - 1.3, TZ0], [TX0, TZ0], [TX0, -DB - 1.3], [3.0, -DB - 1.3], [3.0, -DB], [TX0 - 1.3, -DB]]), 3);

  // ================================================================ lato est: cancello verde, pilastri, muretto con la siepe
  for (const x of [GATE[0] + 0.25, GATE[1] - 0.25]) {
    kit.box('matte', '#e6e2d8', x - 0.25, x + 0.25, 0, 2.55, GZ - 0.25, GZ + 0.25);
    kit.box('matte', '#efece4', x - 0.31, x + 0.31, 2.55, 2.68, GZ - 0.31, GZ + 0.31);
    kit.box('matte', '#e6e2d8', x - 0.2, x + 0.2, 2.68, 2.8, GZ - 0.2, GZ + 0.2);
    solid(x - 0.25, x + 0.25, GZ - 0.25, GZ + 0.25, 2.8);
  }
  { const a = GATE[0] + 0.5, b = GATE[1] - 0.5, GC = '#2f5a42';
    for (const y of [0.12, 1.05, 2.05]) kit.box('dark', GC, a, b, y, y + 0.06, GZ - 0.03, GZ + 0.03);
    for (const x of [a, (a + b) / 2, b]) kit.box('dark', GC, x - 0.04, x + 0.04, 0.05, 2.15, GZ - 0.035, GZ + 0.035);
    for (let x = a + 0.11; x < b - 0.05; x += 0.11) kit.box('dark', GC, x - 0.009, x + 0.009, 0.12, 2.1, GZ - 0.01, GZ + 0.01);
    kit.box('dark', '#3e5f4a', a, b, 0.18, 1.0, GZ + 0.012, GZ + 0.016); // lamiera bassa
    texPlane(scene, F, a + 1.0, 1.45, GZ + 0.05, 0.62, 0.39, tx.gateSign, {});
    texPlane(scene, F, b - 1.05, 1.5, GZ + 0.05, 0.75, 0.75, tx.notice, {});
    solid(a, b, GZ - 0.08, GZ + 0.08, 2.2); }
  along(GATE[1], GZ, HC[0], HC[1], (l) => {
    kit.box('plaster', '#e4e0d6', 0, l, 0, 0.75, -0.15, 0.15);
    kit.box('matte', '#d6d2c8', -0.02, l, 0.75, 0.82, -0.19, 0.19);
    hedgeBox(kit, 0.05, l - 0.1, 0.82, 2.9, -0.42, 0.38, 'laurel');
  });
  { const [ax, az] = [GATE[1], GZ], dl = Math.hypot(HC[0] - ax, HC[1] - az), ux = (HC[0] - ax) / dl, uz = (HC[1] - az) / dl;
    col.addPolygon(polyW([[ax + uz * 0.3, az - ux * 0.3], [HC[0] + uz * 0.3, HC[1] - ux * 0.3], [HC[0] - uz * 0.3, HC[1] + ux * 0.3], [ax - uz * 0.3, az + ux * 0.3]]), 2.2); }

  // ================================================================ cantiere
  { // terra battuta e ghiaino nel cortile est e nord
    const yard = [[GATE[0], GZ - 0.1], [fromD(-159.96, -37.18)[0], GZ - 0.1], fromD(-161.76, -25.28), fromD(-164.5, -8.6), [3.5, fromD(-164.5, -8.6)[1]], [3.5, -DB], [LB + EW, -ED]];
    const s = new THREE.Shape(yard.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, 0.03, 0); kit.add('matte', g, '#968b78');
  }
  // gru a torre: torre a traliccio, ralla, cabina, cuspide coi tiranti, braccio verso ovest-sud-ovest, controbraccio zavorrato
  const CR = fromD(-170.1, -26.3);
  kit.box('matte', '#a9a69e', CR[0] - 2, CR[0] + 2, 0, 0.8, CR[1] - 2, CR[1] + 2);
  solid(CR[0] - 2, CR[0] + 2, CR[1] - 2, CR[1] + 2, 24);
  {
    const jb = 246 * Math.PI / 180, dd = [Math.sin(jb), Math.cos(jb)], fx = dd[0] * U[0] + dd[1] * U[1], fz = dd[0] * N[0] + dd[1] * N[1];
    kit.base = FM(CR[0], CR[1], Math.atan2(-fz, fx));
    const MH = 22.4, S = 0.8, CC = '#dcded9';
    for (const [sx, sz] of [[-S, -S], [S, -S], [S, S], [-S, S]]) kit.box('metal', CC, sx - 0.07, sx + 0.07, 0.8, MH, sz - 0.07, sz + 0.07);
    for (let y = 0.8; y < MH - 0.1; y += 1.6) {
      for (const z of [-S, S]) kit.box('metal', CC, -S, S, y - 0.03, y + 0.03, z - 0.03, z + 0.03);
      for (const x of [-S, S]) kit.box('metal', CC, x - 0.03, x + 0.03, y - 0.03, y + 0.03, -S, S);
      const y1 = Math.min(MH, y + 1.6);
      bar('metal', CC, [-S, y, -S], [S, y1, -S], 0.03); bar('metal', CC, [S, y, S], [-S, y1, S], 0.03);
      bar('metal', CC, [-S, y, S], [-S, y1, -S], 0.03); bar('metal', CC, [S, y, -S], [S, y1, S], 0.03);
    }
    kit.box('metal', '#c8cac4', -1.0, 1.0, MH, MH + 0.9, -1.0, 1.0); // ralla
    kit.box('matte', '#ececec', 0.9, 2.3, MH - 0.5, MH + 1.3, 0.95, 2.15); // cabina
    kit.box('glass', '#5d6e78', 2.3, 2.33, MH - 0.1, MH + 1.1, 1.05, 2.05);
    const A = [0, MH + 5.6, 0];
    for (const [sx, sz] of [[-S, -S], [S, -S], [S, S], [-S, S]]) bar('metal', CC, [sx, MH + 0.9, sz], A, 0.06);
    const yb = MH + 0.95, yt = MH + 2.0, J = 26;
    for (const z of [-0.5, 0.5]) kit.box('metal', CC, 1.0, J, yb - 0.05, yb + 0.05, z - 0.05, z + 0.05);
    kit.box('metal', CC, 1.0, J - 0.6, yt - 0.05, yt + 0.05, -0.05, 0.05);
    for (let x = 1.0; x < J - 1.2; x += 1.25) for (const z of [-0.5, 0.5]) { bar('metal', CC, [x, yb, z], [x + 0.625, yt, 0], 0.025); bar('metal', CC, [x + 0.625, yt, 0], [x + 1.25, yb, z], 0.025); }
    for (let x = 1.0; x < J; x += 2.5) kit.box('metal', CC, x - 0.03, x + 0.03, yb - 0.03, yb + 0.03, -0.5, 0.5);
    bar('metal', CC, A, [J * 0.62, yt, 0], 0.035); bar('metal', CC, A, [J * 0.3, yt, 0], 0.035);
    for (const z of [-0.6, 0.6]) { kit.box('metal', CC, -8.6, -1.0, yb - 0.06, yb + 0.06, z - 0.06, z + 0.06); bar('metal', CC, A, [-8.4, yb + 0.3, z], 0.03); }
    kit.box('matte', '#8f8f8a', -8.6, -1.0, yb + 0.06, yb + 0.1, -0.6, 0.6);
    kit.box('matte', '#b8b4aa', -8.6, -6.6, MH - 0.5, yb + 0.05, -0.95, 0.95); // zavorra
    for (const x of [-8.0, -7.3]) kit.box('matte', '#9e9a90', x - 0.01, x + 0.01, MH - 0.5, yb + 0.05, -0.96, 0.96);
    kit.box('matte', '#7e8a92', -5.4, -3.8, yb + 0.1, yb + 1.0, -0.5, 0.5); // argano
    kit.box('metal', '#c8cac4', 4.1, 4.9, yb - 0.25, yb, -0.6, 0.6); // carrello
    for (const z of [-0.12, 0.12]) bar('metal', '#3a3a3a', [4.5, yb - 0.25, z], [4.5, MH - 4.2, z], 0.012);
    kit.box('matte', '#e0b030', 4.25, 4.75, MH - 4.8, MH - 4.2, -0.22, 0.22); // bozzello
    bar('metal', '#4a4a4a', [4.5, MH - 4.8, 0], [4.5, MH - 5.3, 0], 0.03);
    I();
  }
  // baracca, bagno chimico, cassone, bancali, cumuli, tubi e tavole
  { const [x0, x1, z0, z1] = [23.0, 25.5, -27.5, -21.5];
    kit.box('matte', '#d9dcd8', x0, x1, 0, 2.6, z0, z1); kit.box('matte', '#c4c8c4', x0 - 0.05, x1 + 0.05, 2.6, 2.75, z0 - 0.05, z1 + 0.05);
    for (let z = z0 + 0.3; z < z1; z += 0.45) kit.box('matte', '#c8ccc8', x0 - 0.02, x0, 0.1, 2.55, z, z + 0.06);
    kit.box('matte', '#8a9096', x0 - 0.03, x0, 0, 2.1, z1 - 1.3, z1 - 0.4); kit.box('glass', '#6a7a84', x0 - 0.03, x0, 1.2, 2.0, z0 + 1.0, z0 + 2.4);
    for (const [a, b] of [[z0, z0 + 0.3], [z1 - 0.3, z1]]) kit.box('matte', '#6a6a66', x0 - 0.05, x1 + 0.05, 0, 0.18, a, b);
    solid(x0, x1, z0, z1, 2.8); }
  { const [x, z] = [27.0, -19.2]; kit.box('matte', '#2f5fa8', x, x + 1.15, 0, 2.2, z, z + 1.15); kit.box('matte', '#eaeaea', x - 0.03, x + 1.18, 2.2, 2.32, z - 0.03, z + 1.18); kit.box('matte', '#24498a', x - 0.02, x, 0.1, 2.0, z + 0.2, z + 0.95); solid(x, x + 1.15, z, z + 1.15, 2.3); }
  { const [x0, x1, z0, z1] = [23.8, 27.8, -6.6, -4.6]; // cassone per le macerie
    kit.box('matte', '#d8752a', x0, x1, 0.1, 1.35, z0, z1); kit.box('matte', '#8a8580', x0 + 0.15, x1 - 0.15, 1.35, 1.38, z0 + 0.12, z1 - 0.12);
    for (let k = 0; k < 9; k++) { const g = new THREE.DodecahedronGeometry(0.25 + r() * 0.3, 0); g.translate(x0 + 0.5 + r() * 3, 1.35 + r() * 0.15, z0 + 0.4 + r() * 1.2); kit.add('matte', g, ['#b0a89a', '#9a5a44', '#d8d2c4'][k % 3]); }
    kit.box('dark', '#3a3a3a', x0 + 0.3, x0 + 0.5, 0, 0.1, z0, z1); kit.box('dark', '#3a3a3a', x1 - 0.5, x1 - 0.3, 0, 0.1, z0, z1);
    solid(x0, x1, z0, z1, 1.4); }
  for (const [x, z] of [[14.2, -12.0], [15.5, -12.0], [14.2, -13.3], [16.8, -12.2]]) { // bancali di mattoni
    kit.box('matte', '#a88a5c', x - 0.55, x + 0.55, 0, 0.14, z - 0.5, z + 0.5);
    kit.box('matte', '#b0563c', x - 0.5, x + 0.5, 0.14, 1.0, z - 0.45, z + 0.45);
    for (let y = 0.3; y < 1.0; y += 0.14) kit.box('matte', '#c9c3b6', x - 0.505, x + 0.505, y, y + 0.012, z - 0.455, z + 0.455); // fughe
    solid(x - 0.55, x + 0.55, z - 0.5, z + 0.5, 1.0);
  }
  for (const [x, z, rr, hh, c] of [[18.0, -21.5, 1.7, 1.1, '#bda57c'], [15.8, -24.2, 1.3, 0.85, '#9c978e']]) { const g = new THREE.ConeGeometry(rr, hh, 14); g.translate(x, hh / 2 + 0.02, z); kit.add('matte', g, c); solid(x - rr * 0.6, x + rr * 0.6, z - rr * 0.6, z + rr * 0.6, hh); }
  { const [x0, z0] = [20.0, -8.6]; // tubi e tavole da ponteggio accatastati
    for (let k = 0; k < 4; k++) kit.box('matte', '#7a6a58', x0 + k * 0.9, x0 + k * 0.9 + 0.1, 0, 0.12, z0 - 0.2, z0 + 1.2);
    for (let k = 0; k < 14; k++) { const y = 0.16 + Math.floor(k / 7) * 0.06, z = z0 + (k % 7) * 0.14; kit.box('metal', STEEL, x0 - 0.2, x0 + 3.0, y, y + 0.05, z, z + 0.05); }
    for (let k = 0; k < 6; k++) kit.box('matte', WOOD, x0 - 0.1, x0 + 3.2, 0.3 + k * 0.05, 0.34 + k * 0.05, z0 + 0.1, z0 + 0.9);
    solid(x0 - 0.2, x0 + 3.2, z0 - 0.2, z0 + 1.2, 0.6); }
  // rete arancione: a nord della villa (dal muro alla torretta) e attorno alla base della gru
  const fence = (pts) => { for (let i = 1; i < pts.length; i++) along(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], (l) => {
    for (let x = 0; x <= l + 0.01; x += l / Math.max(1, Math.round(l / 2))) kit.box('metal', '#8a8e90', x - 0.02, x + 0.02, 0, 1.25, -0.02, 0.02);
    kit.box('matte', '#e0562e', 0, l, 0.05, 1.2, -0.006, 0.006);
  }); };
  fence([[-3.1, -17.0], [TX0, -17.0], [TX0, TZ0]]);
  fence([[CR[0] - 3, CR[1] - 3], [CR[0] + 3, CR[1] - 3], [CR[0] + 3, CR[1] + 3], [CR[0] - 3, CR[1] + 3], [CR[0] - 3, CR[1] - 1]]);
  // tettoia in legno a nord-ovest, dietro il muro sulla strada
  { const [x0, x1, z0, z1] = [0.3, 5.3, -33.0, -28.8];
    for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of [z0 + 0.15, z1 - 0.15]) { kit.box('plaster', '#ebe7de', x - 0.15, x + 0.15, 0, 2.6, z - 0.15, z + 0.15); solid(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 2.6); }
    for (const z of [z0 + 0.15, z1 - 0.15]) kit.box('matte', '#7a5638', x0 - 0.2, x1 + 0.2, 2.6, 2.82, z - 0.1, z + 0.1);
    for (let x = x0; x <= x1 + 0.01; x += 0.62) kit.box('matte', '#80593a', x - 0.05, x + 0.05, 2.82, 2.98, z0 - 0.4, z1 + 0.4);
    kit.box('roof', '#a35a44', x0 - 0.3, x1 + 0.3, 2.98, 3.06, z0 - 0.45, z1 + 0.45); }

  // ================================================================ davanti: marciapiede rialzato, cordolo rosso, parcheggio a spina di pesce
  { const s = new THREE.Shape(WP.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: WALK_H, bevelEnabled: false }); g.rotateX(-Math.PI / 2); kit.add('porfido', g, '#d8d0c8');
    const xe = hedgeX(WALK) - 0.2;
    kit.box('matte', '#7c3d33', -WW, xe, 0, WALK_H + 0.015, WALK - 0.24, WALK);
    const wp = polyW(WP), xs = wp.map((p) => p[0]), zs = wp.map((p) => p[1]);
    addRaised({ box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], h: (x, z) => { const [a, b] = toF(x, z); return inPoly(a, b, WP) ? WALK_H : null; } }); }
  // fioriere ai lati della pasticceria e panchina davanti al portone
  for (const [x, z] of [[-3.0, 0.55], [1.05, 0.5], [-0.25, 0.5]]) {
    const v = new THREE.CylinderGeometry(0.34, 0.26, 0.55, 12); v.translate(x, WALK_H + 0.275, z); kit.add('matte', v, '#9a5a3c');
    const b = new THREE.SphereGeometry(0.42, 8, 6); b.scale(1, 1.2, 1); b.translate(x, WALK_H + 0.95, z); kit.add('leaf', b, '#3f6a32');
    solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 1.2);
  }
  { const [a, b] = [7.0, 8.7]; kit.box('matte', '#cfcbc2', a, a + 0.2, WALK_H, WALK_H + 0.42, 1.9, 2.4); kit.box('matte', '#cfcbc2', b - 0.2, b, WALK_H, WALK_H + 0.42, 1.9, 2.4);
    kit.box('matte', '#8a6a48', a - 0.05, b + 0.05, WALK_H + 0.42, WALK_H + 0.48, 1.85, 2.45); solid(a, b, 1.85, 2.45, 0.5); }
  // asfalto fino al bordo di via Roma (al posto del marciapiede), stalli inclinati a 60° coi musi verso la villa
  const road = world.map.roads.find((q) => q.pts.some((p) => Math.hypot(p[0] + 181.3, p[1] + 59.3) < 0.5));
  const rdist = (x, y) => {
    let best = Infinity;
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, ay] = road.pts[i - 1], [bx, by] = road.pts[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      best = Math.min(best, Math.hypot(x - ax - dx * u, y - ay - dy * u));
    }
    return best;
  };
  const edgeZ = (x) => { let a = WALK, b = 18; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (rdist(...D(x, m)) > 3.55) a = m; else b = m; } return a; };
  if (road) {
    const pts = [[-8, WALK - 0.1], [hedgeX(WALK - 0.1), WALK - 0.1], HC];
    for (let x = HC[0]; x >= -8.01; x -= 2) pts.push([x, edgeZ(x)]);
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, 0.065, 0); kit.add('rdTar', g, '#525252'); // tinta neutra: lo shader tar resta sul tono della carreggiata
  }
  const SP = 2.5 / Math.sin(Math.PI / 3), K0 = -3.0;
  for (let i = 0; i <= 7; i++) { kit.base = FM(K0 + i * SP, WALK, -Math.PI / 3); kit.box('matte', '#f2f2ee', 0.1, 5.0, 0.085, 0.1, -0.06, 0.06); }
  I();
  const carCols = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#8a2a24', '#5a5a5a'];
  const nose = [-0.5 * U[0] - 0.866 * N[0], -0.5 * U[1] - 0.866 * N[1]];
  for (const i of [0, 1, 3, 5]) {
    const [x, y] = D(K0 + i * SP + SP / 2 + 1.35, WALK + 2.35), rot = Math.atan2(nose[0], -nose[1]);
    const m = makeCarModel(carCols[i % carCols.length]); m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m);
    const c = Math.cos(rot), s = Math.sin(rot);
    col.addPolygon([[-0.95, -2.1], [0.95, -2.1], [0.95, 2.1], [-0.95, 2.1]].map(([a, b]) => [x + a * c + b * s, -y - a * s + b * c]), 1.4);
  }
  // palo coi cartelli d'indicazione all'angolo del muro (vista dalla piazza)
  { const [px, py] = [-192.4, -51.6], rot = Math.atan2(-0.447, 0.894);
    const PF = { M: new THREE.Matrix4().makeRotationY(rot).setPosition(px, 0, -py) };
    kit.base = PF.M; kit.box('metal', '#8a8e92', -0.04, 0.04, 0, 3.2, -0.04, 0.04);
    ['Municipio', 'Scuole', 'Biblioteca', 'Parcheggio', 'Centro'].forEach((t, k) => {
      const y = 1.95 + k * 0.24; kit.box('matte', '#f4f4f0', -0.05, 1.15, y, y + 0.2, 0.04, 0.06);
      ctx.labels.push([PF, 0.55, y + 0.1, 0.065, 1.1, 0.17, t + '  →', { bg: null, fg: '#1e1e1e', font: 'bold 64px Arial', w: 768, h: 110 }]);
    });
    I(); col.addPolygon([[px - 0.1, -py - 0.1], [px + 0.1, -py - 0.1], [px + 0.1, -py + 0.1], [px - 0.1, -py + 0.1]], 3.2); }

  // altezze dei collider
  for (const [id, h] of [[VILLA, 11.2], [VILLA_W, 4.5], [VILLA_T, 7.6]]) { const bd = B.get(id); if (bd) { bd.h = h; if (bd.collider) bd.collider.height = h; } }
}
