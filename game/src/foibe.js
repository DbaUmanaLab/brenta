// Via Roma a ovest della stazione, lato nord, attorno all'imbocco di via Martiri delle Foibe (foto Street View 2025-04,
// 2023-09 per n650; ortofoto z19). Le foto servono solo da riferimento visivo: nessun nome, nessun numero civico, nessun
// marchio (cartelloni e insegne generici).
//  - via Martiri delle Foibe scende in trincea da via Roma: -2.5 m a 18 m dall'incrocio, fra il muro di cemento del
//    parcheggio del condominio (con le transenne zincate a fasce rosse) e il muretto del prato; risale verso nord fino alla
//    quota del piazzale in porfido. All'imbocco l'isola lunga fra le due corsie (divieto d'accesso, passaggio obbligatorio,
//    STOP), l'isoletta col passaggio obbligatorio, la zebratura, le strisce pedonali più a nord.
//  - condominio grande (367675906): pianta a U, piano terra e quattro piani sul parcheggio ribassato di 1.5 m; piano terra rivestito in
//    lastre chiare coi negozi (tende a righe sul fianco est), i due portici passanti, la scala in vetrocemento; persiane
//    color sabbia, logge e balconi tondi con le ringhiere chiare, l'ultimo piano tortora, il tetto in rame verde con le
//    vele curve sulle testate delle ali. Davanti il parcheggio con gli alberi, la scarpata d'edera col vialetto lungo via
//    Roma, i cassonetti; a ovest la rampa dei garage; a nord il piazzale in porfido.
//  - condominio dietro (367672821): quattro piani, ultimo piano tortora, balconi in fila, tetto in rame.
//  - azienda a lame bianche (367669949): corpo a lesene bianche coi pannelli grigi in alto e le vetrate scure, ala ovest con
//    la finestra a nastro fra le fasce grigie sul basamento scuro arretrato, ingresso vetrato sotto la pensilina, la
//    scalinata, la palma; l'aiuola rialzata coi bossi, la fotinia e l'alloro; il parcheggio con le tuie sul cordolo.
//  - casa ocra (367670312): tre piani, la loggia d'angolo con le ringhiere marroni, tapparelle rosso mattone, intonaco
//    scrostato, la scala di ferro sul fianco ovest con la pensilina rotta; dietro il corpo basso e l'annesso grigio.
//  - capannone dismesso (367675376): il muro alto in blocchi di cemento lungo la via col pilastro, il corpo grigio a sud con
//    le finestre in fila, la struttura scoperchiata coi portali e le capriate, le macerie.
//  - il prato in pendenza col muretto e le transenne, la rete arancione del cantiere, il cancello scorrevole zincato, il
//    cartellone a est del parcheggio dell'azienda; sul ciglio di via Roma i delineatori gialli, il pericolo d'incrocio, i
//    cartelloni generici.
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { addGroundHole, addGroundLayer, addRaised } from './underpass.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { surface, sheet, I, geo, shade, framesOf, fromEnd, extrude, win, french, rail, balcony, roof, flatRoof, chimney, antenna, pipe, ac, obOf } from './casekit.js';

export const FB_IDS = { BANCA: 367669949, OCRA: 367670312, CAPANNONE: 367675376, CONDO_F: 367675906, CONDO_N: 367672821, PALAZZO_N: 367675645, CAPANNONE_E: 367670144 };

// ---------------------------------------------------------------- terne e aiuti (come in ovestaz.js)
const frame = (O, ang) => {
  const c = Math.cos(ang), s = Math.sin(ang), p = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
  const uv = (x, y) => { const dx = x - O[0], dy = y - O[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  return { p, uv, ang, M: new THREE.Matrix4().makeRotationY(ang).setPosition(O[0], 0, -O[1]), R: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] };
};
const fac = (kit, R, k, fn) => { const e = framesOf(R)[k]; kit.base = e.M; fn(fromEnd(e, R[[0, 1, 3, 0][k]]), e.L, e); I(kit); };
const span = (t, a, b) => { const p = t(a), q = t(b); return p < q ? [p, q] : [q, p]; };
const tube = (kit, A, B, r = 0.024, col = '#2a2a28') => { const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(); if (L < 0.005) return; const g = new THREE.CylinderGeometry(r, r, L, 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo(kit, 'metal', g, col, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); };
const done = (bd, h, hc = h) => { bd.h = h; if (bd.collider) bd.collider.height = hc; };
const wn_ = (kit, x, y, w, h, o = {}) => win(kit, x, y, w, h, { recess: -0.03, ...o });
const fr_ = (kit, x, y, w, h, o = {}) => french(kit, x, y, w, h, { recess: -0.03, ...o });
function sdoor(kit, x, y, w, h, col, o = {}) { // porta in superficie: anta, vetro o specchiature, telaio, maniglia, soglia
  const fc = o.frame ?? shade(col, 0.8), a = x - w / 2, b = x + w / 2, z = o.z ?? 0;
  kit.box('matte', col, a, b, y, y + h, z, z + 0.03);
  if (o.glazed) { kit.box('glass', '#2e3a42', a + 0.14, b - 0.14, y + h * 0.32, y + h - 0.18, z + 0.03, z + 0.036); if (w > 1.4) kit.box('matte', col, x - 0.04, x + 0.04, y, y + h, z + 0.03, z + 0.05); }
  if (o.panels) for (const yy of [y + 0.2, y + h * 0.52]) kit.box('matte', shade(col, 0.86), a + 0.14, b - 0.14, yy, yy + h * 0.3, z + 0.03, z + 0.045);
  kit.box('matte', fc, a - 0.07, a + 0.02, y, y + h + 0.07, z, z + 0.065); kit.box('matte', fc, b - 0.02, b + 0.07, y, y + h + 0.07, z, z + 0.065); kit.box('matte', fc, a - 0.07, b + 0.07, y + h, y + h + 0.07, z, z + 0.065);
  kit.box('metal', o.handle ?? '#c9cccf', b - 0.22, b - 0.18, y + 0.95, y + (o.bar ? 1.75 : 1.1), z + 0.03, z + 0.09);
  if (o.step !== null) kit.box('matte', o.step ?? '#cfcac0', a - 0.12, b + 0.12, y - 0.16, y + 0.01, z - 0.02, z + 0.32);
}
const c01 = (t) => Math.max(0, Math.min(1, t));
const sm = (t) => { t = c01(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// rivestimento in lastre chiare con le fughe sfalsate (piano terra dei condomini)
function clad(kit, t, a, b, y0, y1, col = '#e6e4de', jc = '#c9c5bc', z = 0.05) {
  const [x0, x1] = span(t, a, b);
  kit.box('matte', col, x0, x1, y0, y1, 0, z);
  for (let y = y0 + 0.5; y < y1 - 0.1; y += 0.5) kit.box('matte', jc, x0, x1, y - 0.012, y + 0.012, z, z + 0.004);
  for (let yy = y0, k = 0; yy < y1 - 0.05; yy += 0.5, k++) for (let x = x0 + 0.6 + (k % 2) * 0.6; x < x1 - 0.1; x += 1.2) kit.box('matte', jc, x - 0.012, x + 0.012, yy, Math.min(y1, yy + 0.5), z, z + 0.004);
}
// vetrina a telaio colorato, montanti ogni ~1.8 m, traverso del sopraluce
function shopW(kit, t, a, b, y0, fc, hh = 2.95) {
  const [x0, x1] = span(t, a, b);
  kit.box('dark', '#202326', x0, x1, y0 + 0.35, y0 + hh, 0, 0.055); kit.box('glass', '#6e7e88', x0 + 0.08, x1 - 0.08, y0 + 0.4, y0 + hh - 0.05, 0.055, 0.065);
  for (const yy of [y0 + 0.35, y0 + hh - 0.5, y0 + hh - 0.07]) kit.box('matte', fc, x0, x1, yy, yy + 0.07, 0.055, 0.1);
  const n = Math.max(1, Math.round((x1 - x0) / 1.8)); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('matte', fc, x - 0.045, x + 0.045, y0 + 0.35, y0 + hh, 0.055, 0.1); }
  kit.box('matte', '#d4d0c6', x0 - 0.05, x1 + 0.05, y0 + 0.3, y0 + 0.36, 0, 0.16);
}
// tenda da sole a righe inclinata con la mantovana
function awning(kit, x0, x1, y, d = 1.3, cols = ['#c42a2c', '#f1eee8']) {
  const w = x1 - x0, n = Math.max(2, Math.round(w / 0.26));
  for (let k = 0; k < n; k++) { const a = x0 + w * k / n, b = x0 + w * (k + 1) / n, c = cols[k % 2];
    const g = new THREE.BoxGeometry(b - a, 0.025, d + 0.08); g.rotateX(0.38); g.translate((a + b) / 2, y - d * 0.19, d / 2); kit.add('matte', g, c);
    kit.box('matte', c, a, b, y - d * 0.37 - 0.24, y - d * 0.37, d - 0.02, d + 0.0); }
  kit.box('metal', '#4a4a4a', x0, x1, y - 0.05, y + 0.06, 0, 0.12);
  for (const x of [x0 + 0.1, x1 - 0.1]) { const g = new THREE.BoxGeometry(0.03, 0.03, d); g.rotateX(0.38); g.translate(x, y - d * 0.2, d / 2); kit.add('metal', g, '#5a5a5a'); }
}
const WP = (closed) => ({ frame: '#efece4', glass: '#34404a', sill: '#d8d2c4', shut: { type: 'wood', col: '#d4c8ae', closed }, mull: 1 });
const WR = (closed, col = '#d8d2c4') => ({ frame: '#efece4', glass: '#34404a', sill: '#d8d2c4', shut: { type: 'roller', col, closed }, mull: 1 });

const FA = frame([0, 0], 0);
const FCO = frame([-710.7, -130.6], 0.0155);   // condominio grande: u lungo il fronte sud verso est, v verso nord
const FH = frame([-633.9, -115.3], 0.121);     // casa ocra: u lungo il fronte sud verso est
const FS = frame([-649.8, -100.3], 1.7765);    // capannone: u lungo il muro sulla via verso nord, v < 0 verso l'interno
const FP = frame([-682.7, -28.3], Math.PI + 0.0124); // palazzo a nord: u lungo il fronte nord verso ovest, v verso sud (le ali)

// ---------------------------------------------------------------- quote: via in trincea, parcheggio ribassato, prato
const LD = -1.5;                                // parcheggio e piano terra del condominio grande
const hF = (y) => (y <= -149 ? 0 : y < -131 ? -2.5 * sm((y + 149) / 18) : y < -112 ? -2.5 : y < -100 ? -2.5 + sm((y + 112) / 12) : y < -76 ? LD * (1 - sm((y + 100) / 24)) : 0);
const CL = [[-646.2, -170], [-646.2, -132.0], [-647.0, -120.0], [-653.3, -97.3], [-654.1, -92.1], [-668.4, -22.4], [-670.3, -9.5]]; // asse della via (ortofoto: l'isola lunga sta sull'asse)
const cF = (y) => { for (let i = 1; i < CL.length; i++) if (y <= CL[i][1]) { const [x0, y0] = CL[i - 1], [x1, y1] = CL[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return CL[CL.length - 1][0]; };
const RW = 3.3, SWE = 1.5;                       // mezza carreggiata; marciapiede est (lungo il muretto del prato)
// muro del parcheggio: lungo via Roma, poi la curva verso nord fino al ciglio ovest della via
const WL = [[-713.5, -149.0], [-676.0, -149.0], [-668.0, -148.9], [-665.6, -148.6], [-663.5, -148.2], [-660.0, -146.8], [-656.8, -145.2], [-654.4, -143.4], [-652.9, -141.2], [-651.9, -138.5], [-651.0, -134.5], [-650.5, -130.0], [-650.1, -126.4]];
const WLc = WL.slice(4);                        // tratto monotòno in y (dalla bocca della via in su)
const xAlong = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const [x0, y0] = P[i - 1], [x1, y1] = P[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return P[P.length - 1][0]; };
const xw = (y) => (y < -148.2 ? -663.5 : y < -126.4 ? xAlong(WLc, y) : cF(y) - RW);
const ell = (t) => Math.sqrt(Math.max(0, 1 - t * t));
// muretto del prato: la curva dell'imbocco, poi dritto col marciapiede davanti
const EL = [[-628.0, -160], [-628.0, -148.6], [-628.6, -147.8], [-633.3, -146.7], [-637.4, -145.2], [-640.0, -143.4], [-641.4, -141.0], [-641.8, -138.0], [-641.7, -134.0], [-641.5, -129.5], [-641.5, -126.4]];
const xe = (y) => (y < -126.4 ? xAlong(EL, y) : cF(y) + RW + SWE);
const Y0 = -150.6, YN = -76;
const pathH = (y) => (y < -149 ? -0.8 : -0.8 - 0.7 * c01((y + 149) / 19));
// polilinea del muro con la normale verso il parcheggio
const WALL = (() => { const P = [...WL]; for (let y = -124; y <= -104.01; y += 2) P.push([cF(y) - RW, y]); P.push([cF(-104) - RW, -104]);
  return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return { x: p[0], y: p[1], nx: -dy / L, ny: dx / L, ph: p[1] > -126.4 ? LD : pathH(p[1]) }; }); })();
const IVY_END = -139.5;                            // l'edera della curva finisce qui; più a nord il marciapiede
// quota nel lotto del condominio (dati)
function stripAt(x, y) { // vialetto ed edera lungo il muro: { h, w } con w distanza dal muro
  let w, ph;
  if (x <= -665.6) { w = y - yWall(x); ph = -0.8; }
  else { // distanza dalla polilinea del muro (tratto curvo e nord)
    let best = 1e9, bp = null; for (let i = 0; i < WALL.length - 1; i++) { const A = WALL[i], B = WALL[i + 1], dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy, t = c01(((x - A.x) * dx + (y - A.y) * dy) / L2), px = A.x + dx * t, py = A.y + dy * t, d = Math.hypot(x - px, y - py); if (d < best) { best = d; bp = lerp(A.ph, B.ph, t); } }
    w = best; ph = bp; }
  if (w < 1.2) return ph;
  if (x > -686.0 && x < -681.0 && w < 3.0) return lerp(ph, LD, (w - 1.2) / 1.8); // rampa pedonale
  if (w < 3.0 && (x <= -661 || y < IVY_END)) return lerp(ph, LD + 0.35, (w - 1.2) / 1.8);
  return null;
}
function hW(x, y) {
  let h = y > -96 ? LD * (1 - sm((y + 96) / 20)) : LD;
  if (y < -103) { const s = stripAt(Math.max(x, -713.5), y); if (s != null) h = s; }
  if (x < -713.5 && y < -131) h = lerp(h, 0, c01((-713.5 - x) / 3)); // scarpata verso il giardino della villa
  return h;
}
const hR = (x, y) => LD - 2.8 * sm((y + 131) / 15);   // rampa dei garage lungo il fianco ovest
const fe = (y) => Math.min(0, hF(y) + 0.9);            // ciglio del prato sul muretto della via
const hE = (x, y) => fe(y) * (1 - c01((x - xe(y)) / 7));
// zone (test analitici: groundY è chiamata spesso)
const inRoad = (x, y) => y >= Y0 && y <= YN && x >= xw(y) && x <= xe(y);
const inRamp = (x, y) => x >= -716.5 && x <= -711.0 && y >= -131 && y <= -108;
const inEast = (x, y) => y >= -148.6 && y <= -100.6 && x > xe(y) && x <= (y < -116 ? -627.0 : -634.5);
const westB = (y) => (y < -131 ? -716.5 : y < -108 ? -711.0 : -714.0);
const yWall = (x) => (x <= -676 ? -149.0 : x <= -668 ? lerp(-149.0, -148.9, (x + 676) / 8) : x <= -665.6 ? lerp(-148.9, -148.6, (x + 668) / 2.4) : lerp(-148.6, -148.2, (x + 665.6) / 2.1));
const inWest = (x, y) => y <= YN && x < xw(y) && x >= westB(y) && (x >= -663.5 || y >= yWall(Math.max(x, -713.5)));
export const fbY = (x, y) => {
  if (x < -717 || x > -626 || y < -151 || y > YN) return null;
  if (inRoad(x, y)) return hF(y) + (y > -140 && x > cF(y) + RW ? 0.15 : 0);
  if (inRamp(x, y)) return hR(x, y);
  if (inEast(x, y)) return hE(x, y);
  if (inWest(x, y)) return hW(x, y);
  return null;
};
const ys = (a, b, st) => { const r = []; for (let y = a; y < b - 1e-6; y += st) r.push(y); r.push(b); return r; };
const RPOLY = (() => { const Y = ys(Y0, YN, 0.5); return [...Y.map((y) => [xw(y), y]), ...Y.slice().reverse().map((y) => [xe(y), y])]; })();
const EPOLY = (() => { const Y = ys(-148.6, -100.6, 0.5); return [[-627.0, -148.6], ...Y.map((y) => [xe(y), y]), [-634.5, -100.6], [-634.5, -116.0], [-627.0, -116.0]]; })();
const WPOLY = (() => { const Y = ys(-148.2, YN, 0.5); return [[-716.5, -149.0], [-676.0, -149.0], [-668.0, -148.9], [-665.6, -148.6], ...Y.map((y) => [xw(y), y]), [-714.0, YN], [-714.0, -108.0], [-711.0, -108.0], [-711.0, -131.0], [-716.5, -131.0]]; })();
const RAPOLY = [[-716.5, -131.0], [-711.0, -131.0], [-711.0, -108.0], [-716.5, -108.0]];
// contorno unico di strada, parcheggio, rampa e prato
const HOLE = (() => { const P = [[-716.5, -149.0], [-676.0, -149.0], [-668.0, -148.9], [-665.6, -148.6], [-663.5, -148.2], [-663.5, Y0], [xe(Y0), Y0], [-628.0, -148.6], [-627.0, -148.6], [-627.0, -116.0], [-634.5, -116.0], [-634.5, -100.6]];
  for (const y of ys(-100.6, YN, 0.5)) P.push([xe(y), y]);
  return [...P, [xw(YN), YN], [-714.0, YN], [-714.0, -108.0], [-716.5, -108.0]]; })();
// scalinata dell'azienda (y dati): pianerottolo a 1.1, sette gradini da 0.157
const stairH = (x, y) => { if (x < -602.3 || x > -594.1 || y < -143.45 || y > -137.3) return null; if (y >= -139.95) return x >= -600.8 ? 1.1 : null; const k = Math.floor((-139.95 - y) / 0.5); return x >= -600.8 - (k + 1) * 0.2 ? Math.max(0, 1.1 - (k + 1) * 0.157) : null; };

export function prepareFoibe(map) {
  addGroundHole(HOLE); // un solo contorno: buchi con i lati in comune rompono la triangolazione del terreno
  addGroundLayer((x, z) => fbY(x, -z));
  addRaised({ box: [-602.3, 137.3, -594.1, 143.45], h: (x, z) => stairH(x, -z) });
  // la via e le corsie del piazzale si rifanno qui, in trincea e in pendenza
  for (const r of map.roads) if (r.name === 'Via Martiri delle Foibe' || r.name === 'Piazzetta martiri del Lavoro di Marcinelle') r.sunk = true;
  // l'asse OSM dell'imbocco corre 2 m a est di quello rilevato: lo si sposta (anche il vertice in comune con via Roma), così
  // la carreggiata del traffico sta fra il muro del parcheggio e il muretto del prato
  const near = (p, x, y) => Math.abs(p[0] - x) < 0.3 && Math.abs(p[1] - y) < 0.3, MOVE = [[-643.6, -153.9, -646.2, -153.9], [-644.2, -147.7, -646.2, -147.7], [-645.6, -126.4, -646.6, -126.4]];
  for (const r of map.roads) if (r.name === 'Via Martiri delle Foibe' || r.name === 'Via Roma') r.pts = r.pts.map((p) => { const m = MOVE.find(([x, y]) => near(p, x, y)); return m ? [m[2], m[3]] : p; });
  // il tratto OSM che attraversa il parcheggio a nord del palazzo corre a 3 m dalla facciata: lo si porta sulla corsia vera
  for (const r of map.roads) if (r.name === 'Via Martiri delle Foibe') { const i = r.pts.findIndex((p) => near(p, -709.9, -24.6)); if (i >= 0) { r.pts[i] = [-709.9, -17.0]; if (r.pts[i + 1] && near(r.pts[i + 1], -668.4, -22.4)) r.pts.splice(i + 1, 0, [-675.0, -17.0]); } }
  for (const r of map.roads) if (r.name === 'Via Martiri delle Foibe') { const i = r.pts.findIndex((p) => near(p, -646.6, -126.4)); if (i >= 0 && r.pts[i + 1] && near(r.pts[i + 1], -653.3, -97.3)) r.pts.splice(i + 1, 0, [-647.0, -120.0]); if (i > 0 && r.pts[i - 1] && near(r.pts[i - 1], -653.3, -97.3)) r.pts.splice(i, 0, [-647.0, -120.0]); }
}

// ================================================================ azienda a lame bianche (367669949)
function banca(kit, bd) {
  const GR = '#a8adb3', WH = '#ecebe7', DK = '#2a2e32', GL = '#3c4952';
  const WW = FA.R(-614.7, -598.5, -138.7, -127.2), LK = FA.R(-598.5, -594.1, -137.3, -127.2), PB = FA.R(-594.1, -578.0, -135.9, -125.3);
  // ala ovest: basamento scuro arretrato, corpo grigio sopra
  extrude(kit, FA.R(-614.2, -599.0, -138.2, -127.7), -0.1, 0.85, 'matte', '#32363a');
  extrude(kit, WW, 0.85, 5.3, 'plaster', GR); flatRoof(kit, WW, 5.3, { fascia: GR, over: 0.0, th: 0.12, top: '#7c7a74', parapet: 0.0 });
  const ribbon = (t, a, b) => { const [x0, x1] = span(t, a, b), n = Math.max(1, Math.round((x1 - x0) / 1.05));
    kit.box('matte', '#9ca1a8', x0, x1, 0.85, 1.85, 0, 0.04); kit.box('matte', WH, x0 - 0.02, x1 + 0.02, 1.85, 1.98, 0, 0.12);
    kit.box('glass', GL, x0, x1, 1.98, 3.55, 0, 0.02);
    for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; kit.box('matte', DK, x - 0.04, x + 0.04, 1.98, 3.55, 0, 0.06); }
    for (const y of [1.98, 3.48]) kit.box('matte', DK, x0, x1, y, y + 0.07, 0, 0.06);
    kit.box('matte', GR, x0 - 0.38, x1 + 0.38, 3.62, 5.32, 0, 0.38); kit.box('matte', '#7c8288', x0 - 0.38, x1 + 0.38, 3.55, 3.62, 0, 0.38); kit.box('matte', '#c2c6ca', x0 - 0.38, x1 + 0.38, 5.32, 5.38, 0, 0.4); };
  fac(kit, WW, 0, (t, L) => ribbon(t, 0.0, L - 2.2));
  fac(kit, WW, 3, (t, L) => ribbon(t, 0.0, L));
  fac(kit, WW, 2, (t, L) => { ribbon(t, 0.0, L); sdoor(kit, t(L - 3.0), 1.1, 1.0, 2.2, '#4a5056', { glazed: true, step: null }); });
  // ingresso: vetrata a telaio scuro, porta a due ante, pensilina grigia con l'intradosso bianco e i faretti
  extrude(kit, LK, -0.1, 3.75, 'matte', '#2a3036'); extrude(kit, LK, 3.75, 5.3, 'plaster', GR);
  fac(kit, LK, 0, (t, L) => { const [x0, x1] = span(t, 0.1, L - 0.1);
    kit.box('glass', GL, x0, x1, 1.1, 3.7, 0, 0.03); for (const y of [1.1, 3.0, 3.66]) kit.box('matte', DK, x0, x1, y, y + 0.06, 0, 0.07);
    for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * k / 4; kit.box('matte', DK, x - 0.05, x + 0.05, 1.1, 3.7, 0, 0.07); }
    const xm = t(L / 2); kit.box('glass', '#4a5a64', xm - 0.9, xm + 0.9, 1.12, 3.0, 0.03, 0.045); kit.box('matte', DK, xm - 0.03, xm + 0.03, 1.12, 3.0, 0.03, 0.08);
    for (const x of [xm - 0.15, xm + 0.15]) kit.box('metal', '#c0c4c8', x - 0.015, x + 0.015, 1.9, 2.6, 0.08, 0.12); });
  I(kit); kit.box('matte', GR, -600.6, -594.1, 3.75, 5.32, 137.3, 139.95); kit.box('matte', WH, -600.55, -594.15, 3.69, 3.76, 137.3, 139.9); kit.box('matte', '#c2c6ca', -600.6, -594.1, 5.32, 5.38, 137.3, 139.95);
  for (const x of [-599.4, -597.3, -595.2]) { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12); geo(kit, 'glass', g, '#fff6d8', x, 3.68, 138.7); }
  // pianerottolo e scalinata in pietra rossiccia, che si allarga verso ovest; la spalletta grigia a est
  kit.box('matte', '#8a5646', -600.8, -594.1, -0.05, 1.1, 137.3, 139.95); kit.box('matte', '#a06a58', -600.8, -594.1, 1.06, 1.1, 139.85, 139.95);
  for (let k = 0; k < 7; k++) { const top = 1.1 - (k + 1) * 0.157, z0 = 139.95 + k * 0.5, x0 = -600.8 - (k + 1) * 0.2;
    kit.box('matte', '#8a5646', x0, -594.1, -0.05, top, z0, z0 + 0.5); kit.box('matte', '#a06a58', x0, -594.1, top - 0.03, top + 0.005, z0 + 0.44, z0 + 0.5); }
  kit.box('matte', '#9a9ea3', -594.1, -593.55, -0.05, 1.5, 137.3, 140.5); for (let k = 0; k < 6; k++) kit.box('matte', '#9a9ea3', -594.1, -593.55, -0.05, 1.45 - k * 0.17, 140.5 + k * 0.5, 141.0 + k * 0.5);
  tube(kit, [-601.9, 1.0, 143.3], [-600.95, 2.05, 140.0], 0.025, '#2a2c2e'); tube(kit, [-600.95, 2.05, 140.0], [-600.95, 2.05, 138.6], 0.025, '#2a2c2e'); // corrimano
  for (const [x, z, y0] of [[-601.9, 143.3, 0.0], [-601.35, 141.4, 0.47]]) tube(kit, [x, y0, z], [x, y0 + 0.95, z], 0.025, '#2a2c2e');
  // corpo a lesene: vetrate scure fra le lesene bianche, pannelli grigi in alto, cornice bianca
  extrude(kit, PB, -0.1, 6.2, 'plaster', WH); flatRoof(kit, PB, 6.2, { fascia: WH, over: 0.0, th: 0.1, top: '#7c7a74', parapet: 0.0 });
  const piers = (t, L, n) => { const ms = []; for (let k = 0; k < n; k++) ms.push(0.275 + k * (L - 0.55) / (n - 1));
    for (let k = 0; k < n - 1; k++) { const [x0, x1] = span(t, ms[k] + 0.27, ms[k + 1] - 0.27);
      kit.box('glass', '#2c363e', x0, x1, 0.3, 5.05, 0, 0.03); kit.box('matte', '#22262a', x0, x1, 0.25, 0.35, 0, 0.06);
      for (const y of [0.95, 4.45]) kit.box('matte', '#22262a', x0, x1, y, y + 0.05, 0, 0.05); kit.box('matte', '#22262a', (x0 + x1) / 2 - 0.025, (x0 + x1) / 2 + 0.025, 0.95, 4.45, 0, 0.045);
      kit.box('matte', '#8d939a', x0, x1, 5.05, 5.85, 0, 0.03); }
    for (const m of ms) { const [x0, x1] = span(t, m - 0.275, m + 0.275); kit.box('matte', WH, x0, x1, -0.05, 6.2, 0, 0.34); kit.box('matte', '#d9d8d2', x0, x1, -0.05, 0.25, 0.3, 0.36); }
    kit.box('matte', WH, ...span(t, -0.05, L + 0.05), 5.85, 6.28, 0, 0.36); };
  fac(kit, PB, 0, (t, L) => piers(t, L, 9));
  fac(kit, PB, 1, (t, L) => piers(t, L, 6));
  fac(kit, PB, 2, (t, L) => { for (const m of [3.0, 7.0, 11.0]) wn_(kit, t(m), 1.0, 1.4, 1.3, { frame: DK, glass: GL, shut: { type: 'none' }, mull: 1, grate: '#5a5e62' }); sdoor(kit, t(14.0), 0.0, 1.0, 2.3, '#5a6066', { step: null }); ac(kit, t(5.0), 3.2); ac(kit, t(9.0), 3.2); });
  // fascia scura in pietra all'attacco col corpo a lesene, il comignolo sopra; antenna sul tetto
  kit.box('matte', '#3a3d41', -594.75, -593.8, -0.05, 6.9, 125.3, 136.35);
  chimney(kit, -594.3, -128.6, 6.9, 7.8, { col: '#3a3d41', style: 'slab', cap: '#5a5e62', w: 0.55, d: 0.5 });
  antenna(kit, -583.5, -128.2, 6.3, 3.2);
  done(bd, 6.4, 6.2);
}

// ================================================================ casa ocra (367670312)
function ocra(kit, bd) {
  const OC = '#d0a462', ST = '#e4dfd2', RB = '#8a3b24', BR = '#5a3424', H = 9.0;
  const RS = FH.R(0, 10.8, 0, 12.5), RBp = FH.R(10.8, 13.05, 2.6, 12.5), RN = FH.R(2.9, 13.05, 12.5, 20.5), RL = FH.R(0.8, 5.9, 16.4, 25.0);
  extrude(kit, RS, -0.2, H, 'plaster', OC); extrude(kit, RBp, -0.2, H, 'plaster', OC);
  extrude(kit, RN, -0.2, 6.1, 'plaster', '#c99c5c'); flatRoof(kit, RN, 6.1, { fascia: '#bf9a66', over: 0.2, th: 0.15, top: '#6e6a62' });
  extrude(kit, RL, -0.2, 5.6, 'plaster', '#a9a59c'); flatRoof(kit, RL, 5.6, { fascia: '#98948c', over: 0.1, th: 0.15, top: '#66625c' });
  const R = roof(kit, FH.R(0, 13.05, 0, 12.5), H, { eave: 0.75, pitch: 0.36, col: '#7c4a3a', fascia: '#5a3c2c', soffit: '#d6c6a6', gutter: '#6a4a36' });
  const wr = (c) => ({ frame: '#e6dccb', glass: '#2e3438', sill: '#e0d8c6', shut: { type: 'roller', col: RB, closed: c }, mull: 1 });
  const plinth = (t, L, a = 0, b = L) => { const [x0, x1] = span(t, a, b); kit.box('matte', ST, x0, x1, -0.2, 1.0, 0, 0.05); for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.45 + Math.abs(Math.sin(x * 3.1)) * 0.4) kit.box('matte', '#cfc8b6', x, x + 0.25, 0.1 + Math.abs(Math.sin(x * 1.7)) * 0.4, 0.35 + Math.abs(Math.sin(x * 1.7)) * 0.4, 0.05, 0.06); };
  const peel = (t, a, b, y0, y1, seed) => { for (let k = 0; k < 9; k++) { const r = (n) => Math.abs(Math.sin(seed * 12.9898 + k * 78.233 + n * 37.719)) % 1, x = a + (b - a) * r(1), y = y0 + (y1 - y0) * r(2), w = 0.15 + r(3) * 0.7, h = 0.1 + r(4) * 0.6, [p, q] = span(t, x, x + w);
    kit.box('matte', k % 3 ? '#ebe2cc' : '#e9e6dc', p, q, y, y + h, 0, 0.012); } };
  // fronte sud: due colonne di finestre a sinistra, la porta, la loggia d'angolo a destra
  fac(kit, RS, 0, (t, L) => { plinth(t, L); for (const m of [2.2, 5.4]) wn_(kit, t(m), 1.1, 1.2, 1.5, wr(0.92));
    sdoor(kit, t(8.6), 0.02, 1.0, 2.3, '#6a4630', { panels: true, frame: BR, step: '#cfc8b8' }); wn_(kit, t(10.0), 1.1, 0.8, 1.4, wr(1.0));
    for (const y of [3.9, 6.9]) for (const m of [2.2, 5.4]) wn_(kit, t(m), y, 1.2, 1.45, wr(m === 5.4 && y > 5 ? 0.6 : 0.98));
    for (const y of [3.0, 6.0]) fr_(kit, t(9.0), y + 0.02, 1.1, 2.3, { frame: '#e6dccb', glass: '#2e3438', shut: { type: 'roller', col: RB, closed: 0.9 }, mull: 1 }); // portefinestre sulla loggia
    peel(t, 0.3, L - 0.5, 0.9, 3.2, 1); pipe(kit, t(0.15), 0, H - 0.3, '#6a4a36'); });
  fac(kit, RBp, 0, (t, L) => { sdoor(kit, t(L / 2), 0.02, 0.95, 2.3, '#6a4630', { glazed: true, frame: BR, step: null }); for (const y of [3.05, 6.05]) fr_(kit, t(L / 2), y, 1.0, 2.25, { frame: '#e6dccb', glass: '#2e3438', shut: { type: 'roller', col: RB, closed: 0.85 }, mull: 1 }); });
  fac(kit, RS, 1, (t) => { wn_(kit, t(1.3), 3.9, 0.9, 1.4, wr(1.0)); wn_(kit, t(1.3), 6.9, 0.9, 1.4, wr(1.0)); });
  // loggia d'angolo: solette, pilastrino, ringhiere marroni a sbarre sui due lati liberi
  kit.base = FH.M;
  // loggia sul fronte sud (quasi metà facciata): solette sporgenti, pilastrini, ringhiere marroni a sbarre
  for (const [x, z] of [[13.05, 0.9], [7.7, 0.9]]) kit.box('plaster', OC, x - 0.3, x, -0.2, H - 0.05, z - 0.3, z);
  for (const y of [3.0, 6.0]) { kit.box('matte', '#dcd4c2', 7.6, 13.05, y - 0.2, y, -2.6, 0.9); kit.box('matte', '#c8bfaa', 7.6, 13.05, y - 0.24, y - 0.2, 0.82, 0.9);
    for (let x = 7.7; x < 12.75; x += 0.12) kit.box('metal', BR, x - 0.012, x + 0.012, y, y + 1.0, 0.82, 0.85);
    kit.box('metal', BR, 7.6, 12.75, y + 0.97, y + 1.03, 0.8, 0.87); kit.box('metal', BR, 7.6, 12.75, y + 0.05, y + 0.09, 0.82, 0.85);
    for (let z = -2.5; z < 0.6; z += 0.12) kit.box('metal', BR, 12.97, 13.0, y, y + 1.0, z - 0.012, z + 0.012);
    kit.box('metal', BR, 12.94, 13.02, y + 0.97, y + 1.03, -2.6, 0.6); }
  kit.box('matte', '#cfc6b2', 7.6, 13.05, -0.02, 0.08, -2.6, 0.9);
  for (let x = 7.8; x < 13.0; x += 0.6) kit.box('matte', '#6a4a36', x - 0.05, x + 0.05, H - 0.35, H - 0.2, -0.2, 0.95); I(kit);
  // fianco est (sul cortile) e fronte nord
  fac(kit, RBp, 1, (t, L) => { plinth(t, L); for (const m of [2.6, 6.2]) { wn_(kit, t(m), 1.1, 1.1, 1.4, wr(0.9)); wn_(kit, t(m), 3.9, 1.1, 1.45, wr(0.95)); wn_(kit, t(m), 6.9, 1.1, 1.45, wr(0.95)); } sdoor(kit, t(8.6), 0.02, 0.9, 2.2, '#6a4630', { frame: BR }); pipe(kit, t(L - 0.15), 0, H - 0.3, '#6a4a36'); });
  // fianco ovest: finestre, la scala di ferro alla porta del primo piano con la pensilina rotta, l'intonaco scrostato
  fac(kit, RS, 3, (t, L) => { plinth(t, L); for (const m of [2.0, 6.8]) wn_(kit, t(m), 1.1, 1.1, 1.4, wr(1.0));
    for (const y of [3.9, 6.9]) for (const m of [2.0, 4.6]) wn_(kit, t(m), y, 1.1, 1.45, wr(0.97)); wn_(kit, t(7.6), 6.9, 1.1, 1.45, wr(1.0));
    sdoor(kit, t(10.6), 3.02, 0.9, 2.15, '#5a3a28', { panels: true, frame: BR, step: null });
    const sx = (m) => t(m); // scala: sale da sud verso nord addossata al muro
    for (let k = 0; k < 15; k++) { const m0 = 5.4 + k * 0.28, top = 0.2 * (k + 1); const [a, b] = span(t, m0, m0 + 0.28); kit.box('metal', '#4a4c4e', a, b, top - 0.04, top, 0.12, 1.02); }
    for (const z of [0.12, 1.02]) tube(kit, [sx(5.4), 0, z], [sx(9.6), 3.0, z], 0.035, '#3a3c3e');
    tube(kit, [sx(5.4), 1.0, 1.04], [sx(9.6), 4.0, 1.04], 0.022, '#3a3c3e'); for (let k = 0; k <= 5; k++) { const m = 5.4 + k * 0.84, h = 3.0 * (m - 5.4) / 4.2; tube(kit, [sx(m), h, 1.04], [sx(m), h + 1.0, 1.04], 0.018, '#3a3c3e'); }
    { const [a, b] = span(t, 9.6, 11.6); kit.box('metal', '#4a4c4e', a, b, 2.94, 3.0, 0.0, 1.1); kit.box('metal', '#3a3c3e', a, b, 3.95, 4.0, 1.06, 1.1); for (const m of [9.6, 11.6]) tube(kit, [sx(m), 0, 1.06], [sx(m), 4.0, 1.06], 0.03, '#3a3c3e'); }
    { const g = new THREE.BoxGeometry(1.6, 0.03, 1.0); g.rotateZ(0.32); g.rotateX(0.25); g.translate(t(10.7), 5.45, 0.5); kit.add('metal', g, '#7a7a76'); kit.box('metal', '#5a5a58', ...span(t, 10.0, 11.4), 5.55, 5.6, 0.0, 0.08); } // pensilina in lamiera divelta
    peel(t, 0.3, L - 0.3, 3.0, 8.4, 2); peel(t, 4.0, 9.0, 0.9, 2.8, 3); });
  fac(kit, RN, 1, (t, L) => { for (const m of [2.0, 5.5]) { wn_(kit, t(m), 1.0, 1.1, 1.3, wr(1.0)); wn_(kit, t(m), 3.9, 1.1, 1.3, wr(1.0)); } });
  fac(kit, RN, 3, (t, L) => { for (const m of [5.0]) { wn_(kit, t(m), 1.0, 1.0, 1.2, wr(1.0)); wn_(kit, t(m), 3.9, 1.0, 1.2, wr(1.0)); } });
  fac(kit, RN, 2, (t, L) => { for (const m of [6.0, 8.5]) wn_(kit, t(m), 3.9, 1.0, 1.2, wr(0.9)); });
  for (const k of [0, 1, 2, 3]) fac(kit, RL, k, (t, L) => { if (L > 4) for (let m = 1.4; m < L - 0.8; m += 2.6) { wn_(kit, t(m), 1.2, 1.0, 1.1, { frame: '#5a5e60', glass: '#1e2224', shut: { type: 'none' }, mull: 1, sill: '#8a8680' }); wn_(kit, t(m), 3.8, 1.0, 1.0, { frame: '#5a5e60', glass: '#1e2224', shut: { type: 'none' }, mull: 1, sill: '#8a8680' }); } });
  { const [x, y] = FH.p(6.5, 7.5); antenna(kit, x, y, R.top - 0.35, 2.4); }
  { const [x, y] = FH.p(3.0, 10.5); chimney(kit, x, y, H, R.top + 0.5, { col: OC, style: 'cotto', cap: '#7c4a3a', w: 0.5, d: 0.45 }); }
  done(bd, R.top + 0.5, H);
}

// ================================================================ capannone dismesso (367675376)
function capannone(kit, bd) {
  const BL = '#b4b1a8', GY = '#b9b5ac';
  const RF = FS.R(0, 5.0, -15.3, 0), RO = FS.R(5.0, 20.0, -15.3, 0), RNW = FS.R(83.2, 83.7, -17.4, 0);
  extrude(kit, RF, -2.0, 3.6, 'plaster', '#c2bdb0'); flatRoof(kit, RF, 3.6, { fascia: '#b0aba0', over: 0.1, th: 0.15, top: '#6a6862' });
  extrude(kit, RO, -2.0, 7.2, 'plaster', GY); flatRoof(kit, RO, 7.2, { fascia: '#a8a49c', over: 0.15, th: 0.2, top: '#626058' });
  extrude(kit, RNW, -0.5, 6.8, 'matte', BL);
  const blocks = (t, a, b, y0, y1, z = 0.0) => { const [x0, x1] = span(t, a, b);
    for (let y = y0 + 0.25; y < y1 - 0.05; y += 0.25) kit.box('matte', '#9d9a92', x0, x1, y - 0.01, y + 0.01, z, z + 0.006);
    for (let k = 0; k < (x1 - x0) * 1.6; k++) { const r = (n) => Math.abs(Math.sin(k * 12.9898 + n * 78.233 + a)) % 1, x = x0 + (x1 - x0) * r(1), y = y0 + (y1 - y0 - 0.25) * r(2), yy = y0 + Math.floor((y - y0) / 0.25) * 0.25;
      kit.box('matte', r(3) > 0.5 ? '#aaa79e' : '#c0bdb4', x, Math.min(x1, x + 0.48), yy + 0.01, yy + 0.24, z, z + 0.008); }
    for (let k = 0; k < (x1 - x0) / 3; k++) { const r = (n) => Math.abs(Math.sin(k * 3.17 + n * 9.71 + a)) % 1, x = x0 + (x1 - x0) * r(1); kit.box('matte', '#8e8a80', x, Math.min(x1, x + 0.3 + r(2) * 1.2), y0, y0 + 0.6 + r(3) * 1.8, z, z + 0.01); } };
  // corpo sud: la parte bassa davanti con le aperture, il piano di sopra con le finestre in fila
  fac(kit, RF, 3, (t, L) => { kit.box('dark', '#1c1e20', ...span(t, 1.0, 6.5), 0.0, 2.8, 0, 0.02); kit.box('matte', '#8a8a86', ...span(t, 1.0, 6.5), 2.8, 2.95, 0, 0.06); sdoor(kit, t(10.5), 0.02, 1.0, 2.2, '#6a6e70', { step: null }); kit.box('dark', '#1c1e20', ...span(t, 12.0, 14.6), 0.0, 2.6, 0, 0.02); });
  fac(kit, RO, 3, (t, L) => { for (let m = 1.4; m < L - 0.8; m += 2.45) { wn_(kit, t(m), 4.3, 1.5, 1.2, { frame: '#6a6e70', glass: m % 2 > 1 ? '#1a1c1e' : '#46525a', shut: { type: 'none' }, mull: 2, sill: '#a8a49c' }); } });
  fac(kit, RO, 0, (t, L) => { for (let m = 1.5; m < L - 1; m += 3.0) { wn_(kit, t(m), 4.3, 1.5, 1.2, { frame: '#6a6e70', glass: '#1a1c1e', shut: { type: 'none' }, mull: 2, sill: '#a8a49c' }); wn_(kit, t(m), 1.0, 1.5, 1.2, { frame: '#6a6e70', glass: '#1a1c1e', shut: { type: 'none' }, mull: 2, sill: '#a8a49c' }); } });
  fac(kit, RF, 2, (t, L) => blocks(t, 0, L, -2.0, 3.6)); fac(kit, RO, 2, (t, L) => blocks(t, 0, L, -2.0, 7.2));
  // il muro alto lungo la via, il pilastro
  kit.base = FS.M;
  kit.box('matte', BL, 20.0, 83.7, -2.0, 7.4, 0.0, 0.35); kit.box('matte', '#a8a59c', 20.0, 83.7, 7.4, 7.5, -0.03, 0.38);
  kit.box('matte', '#aeaba2', 23.6, 24.5, -2.0, 9.6, -0.4, 0.9); kit.box('matte', '#9c998f', 23.5, 24.6, 9.6, 9.75, -0.5, 1.0);
  I(kit);
  { const e = { M: FS.M }; kit.base = new THREE.Matrix4().copy(FS.M).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); // faccia ovest del muro (verso la via): x = -u, z verso ovest
    const t = (m) => -m; blocks(t, 20.0, 83.7, -2.0, 7.4, 0.0); I(kit); void e; }
  // la struttura scoperchiata: portali in cemento, travi, capriate e arcarecci di ferro, qualche lastra rimasta, macerie
  kit.base = FS.M;
  const ridge = (z) => 6.4 + 1.6 * (1 - Math.abs(z - 8.7) / 8.7);
  for (let u = 26; u < 83; u += 6) {
    kit.box('matte', '#a6a299', u - 0.2, u + 0.2, 0, 6.2, 17.0, 17.4);
    if (u % 12 === 2 || u > 60) { kit.box('matte', '#9e9a90', u - 0.15, u + 0.15, 6.0, 6.4, 0.3, 17.4);
      for (const [za, zb] of [[0.3, 8.7], [8.7, 17.4]]) { const A = [u, ridge(za), za], B = [u, ridge(zb), zb]; tube(kit, A, B, 0.05, '#5a4e46'); }
      for (let z = 2; z < 17; z += 2.9) tube(kit, [u, 6.4, z], [u, ridge(z), z], 0.025, '#5a4e46'); }
  }
  for (const z of [1.5, 4.5, 7.5, 10.0, 13.0, 16.0]) tube(kit, [20.5, ridge(z) + 0.08, z], [83.0, ridge(z) + 0.08, z], 0.035, '#6a5a4e');
  for (let u = 62; u < 82; u += 2.4) for (const s of [-1, 1]) { if ((u * 7) % 5 < 1.2) continue; const g = new THREE.BoxGeometry(2.3, 0.04, 8.6); g.rotateX(s * Math.atan2(1.6, 8.7)); geo(kit, 'metal', g, (u * 3) % 2 > 1 ? '#8a8c8a' : '#7a7c78', u + 1.2, 7.25, 8.7 + s * 4.35); }
  for (const [u, z, w, h, r] of [[30, 9, 3.5, 1.2, 0.2], [41, 13, 2.6, 0.9, -0.3], [52, 6, 4.0, 1.5, 0.5], [70, 11, 3.0, 1.0, 0.1]]) { const g = new THREE.ConeGeometry(w, h, 7); g.rotateY(r); geo(kit, 'matte', g, '#8e8a82', u, h / 2, z); }
  // portico basso in cemento all'attacco col corpo sud (mezzo crollato)
  for (const [u, z] of [[21.0, 15.0], [27.0, 15.0], [21.0, 2.0], [27.0, 2.0]]) kit.box('matte', '#a19d94', u - 0.18, u + 0.18, 0, 4.4, z - 0.18, z + 0.18);
  { const g = new THREE.BoxGeometry(6.6, 0.25, 9.0); g.rotateX(0.08); geo(kit, 'matte', g, '#9e9a92', 24.0, 4.5, 6.5); }
  I(kit);
  done(bd, 9.6, 7.4);
}

// ================================================================ condomini gemelli a U (parti comuni)
// livelli: piano terra, tre piani color crema, l'ultimo tortora (condominio grande: sul parcheggio ribassato)
const LV4 = { G0: LD, F1: 2.0, F2: 5.0, F2b: 8.0, F3: 11.0, TOP: 14.0 };
const CCOL = { CR: '#e3dccd', TP: '#8b7f74', WH: '#f1efe9', CU: '#6aa28a', CD: '#4d806c', FRm: '#ece6d6' };
// pezzi di facciata comuni ai condomini gemelli (finestre a coppie, logge, balconi tondi)
function condoParts(kit, lv) {
  const { F1, F2, F2b, F3, TOP: TOPC } = lv, { CR, TP, WH, FRm } = CCOL;
  const band = (t, L, a = 0, b = L) => { const [x0, x1] = span(t, a, b); kit.box('matte', WH, x0, x1, F1 - 0.05, F1 + 0.15, 0, 0.1); kit.box('matte', shade(TP, 0.9), x0, x1, F3 - 0.06, F3, 0, 0.05); kit.box('matte', shade(TP, 0.85), x0, x1, TOPC - 0.12, TOPC, 0, 0.06); };
  // finestre a coppie (due ante strette affiancate), persiane color sabbia; all'ultimo piano tapparelle chiare
  const flo = (t, ms, from = F1) => { for (const m of ms) for (const d of [-0.52, 0.52]) { for (const y of [F1, F2, F2b].filter((y) => y >= from)) wn_(kit, t(m + d), y + 0.9, 0.75, 1.45, { ...WP(((m + d) * 7 + y) % 3 > 0.8), mull: 0 }); wn_(kit, t(m + d), F3 + 0.85, 0.75, 1.3, { ...WR(0.35 + ((m * 3) % 1) * 0.5, '#d8d2c4'), mull: 0 }); } };
  const loggia = (t, a, b, ys = [F1, F2, F2b], d = 1.05) => { const [x0, x1] = span(t, a, b), xm = (x0 + x1) / 2;
    for (const y of ys) { fr_(kit, xm - 0.75, y + 0.05, 1.1, 2.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'wood', col: '#d4c8ae', closed: true }, mull: 1 }); fr_(kit, xm + 0.85, y + 0.05, 0.8, 2.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'none' }, mull: 0 });
      balcony(kit, x0 + 0.12, x1 - 0.12, y + 0.05, d, { slab: '#e6e2d8', rail: FRm, style: 'bars', step: 0.11 });
      for (const x of [x0, x1 - 0.14]) kit.box('plaster', y >= F3 ? TP : CR, x, x + 0.14, y - 0.12, y + 2.95, 0, d + 0.06); } };
  const round = (t, a, b, ys = [F1, F2, F2b], d = 1.25) => { const [x0, x1] = span(t, a, b), xm = (x0 + x1) / 2, r = 0.55;
    for (const y of ys) { fr_(kit, xm - 0.6, y + 0.05, 1.1, 2.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'none' }, mull: 1 }); fr_(kit, xm + 0.85, y + 0.05, 0.8, 2.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'roller', col: '#d8d2c4', closed: 0.3 }, mull: 0 });
      kit.box('matte', '#e6e2d8', x0 + r, x1 - r, y - 0.12, y + 0.05, 0, d); kit.box('matte', '#e6e2d8', x0, x1, y - 0.12, y + 0.05, 0, d - r);
      for (const xc of [x0 + r, x1 - r]) { const g = new THREE.CylinderGeometry(r, r, 0.17, 14); geo(kit, 'matte', g, '#e6e2d8', xc, y - 0.035, d - r); }
      rail(kit, x0 + r, x1 - r, y + 0.05, d - 0.04, 1.0, FRm, 'bars', { step: 0.11 });
      for (const [xc, sg] of [[x0 + r, -1], [x1 - r, 1]]) { for (let k = 0; k <= 5; k++) { const a = (k / 5) * Math.PI / 2, px = xc + sg * Math.sin(a) * (r - 0.04), pz = d - r + Math.cos(a) * (r - 0.04); kit.box('metal', FRm, px - 0.012, px + 0.012, y + 0.05, y + 1.0, pz - 0.012, pz + 0.012); }
        for (let k = 0; k < 6; k++) { const a0 = (k / 6) * Math.PI / 2, a1 = ((k + 1) / 6) * Math.PI / 2; tube(kit, [xc + sg * Math.sin(a0) * (r - 0.04), y + 1.0, d - r + Math.cos(a0) * (r - 0.04)], [xc + sg * Math.sin(a1) * (r - 0.04), y + 1.0, d - r + Math.cos(a1) * (r - 0.04)], 0.025, FRm); }
        kit.box('metal', FRm, sg < 0 ? x0 + 0.02 : x1 - 0.06, sg < 0 ? x0 + 0.06 : x1 - 0.02, y + 0.05, y + 1.0, 0.0, d - r); } } };
  const glass = (t, a, b) => { const [x0, x1] = span(t, a, b); kit.box('glass', '#c6d2d0', x0, x1, F1 + 0.35, F3 - 0.35, 0, 0.03); // vetrocemento della scala
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(4, Math.round((x1 - x0) / 0.6))) kit.box('matte', '#b4b8b6', x - 0.02, x + 0.02, F1 + 0.35, F3 - 0.35, 0.03, 0.045);
    for (let y = F1 + 0.35; y <= F3 - 0.34; y += (F3 - F1 - 0.7) / 9) kit.box('matte', '#b4b8b6', x0, x1, y - 0.02, y + 0.02, 0.03, 0.045);
    kit.box('matte', WH, x0 - 0.1, x1 + 0.1, F1 + 0.25, F1 + 0.35, 0, 0.08); kit.box('matte', WH, x0 - 0.1, x1 + 0.1, F3 - 0.35, F3 - 0.25, 0, 0.08); };
  const passage = (t, a, b) => { const [x0, x1] = span(t, a, b); kit.box('dark', '#1c1e20', x0, x1, lv.G0, F1 - 0.3, 0.0, 0.07); kit.box('matte', '#bdb9b0', x0, x1, F1 - 0.35, F1 - 0.28, 0.0, 0.07); kit.box('matte', '#d0ccc2', x0, x1, lv.G0 - 0.02, lv.G0 + 0.02, 0, 0.6); };
  return { band, flo, loggia, round, glass, passage };
}
// guscio a U: corpo lungo (v 0..BD) e due ali (v BD..WD) separate dal cortile (u n0..n1); tetti in rame, vele sulle testate
function condoShell(kit, F, d, lv) {
  const { F3, TOP: TOPC } = lv, { CR, TP, CU, CD } = CCOL, { U, BD, WD, n0, n1 } = d;
  const SB = F.R(0, U, 0, BD), WWg = F.R(0, n0, BD, WD), EWg = F.R(n1, U, BD, WD);
  for (const r of [SB, WWg, EWg]) { extrude(kit, r, d.base, F3, 'plaster', CR); extrude(kit, r, F3, TOPC, 'plaster', TP); }
  const ro = { eave: 0.6, pitch: 0.28, col: CU, fascia: CD, fasciaH: 0.25, soffit: '#ece8df', gutter: CD }, vc = WD - 3.4;
  roof(kit, SB, TOPC, ro); roof(kit, F.R(0, n0, BD - 4.0, vc), TOPC, ro); roof(kit, F.R(n1, U, BD - 4.0, vc), TOPC, ro);
  for (const [u0, u1] of [[-0.3, n0 + 0.3], [n1 - 0.3, U + 0.3]]) { const s = new THREE.Shape(); const N = 14, Rv = 4.0, Rh = 2.8;
    s.moveTo(vc, TOPC); for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI / 2; s.lineTo(vc + (Rv + 0.25) * Math.cos(a), TOPC - 0.15 + (Rh + 0.15) * Math.sin(a)); }
    const g = new THREE.ExtrudeGeometry(s, { depth: u1 - u0, bevelEnabled: false, curveSegments: 4 }); g.rotateY(Math.PI / 2); g.translate(u0, 0, 0);
    kit.base = F.M; kit.add('roof', g, CU);
    for (let k = 1; k < 8; k++) { const u = u0 + (u1 - u0) * k / 8; for (let j = 0; j < N; j++) { const a0 = (j / N) * Math.PI / 2, a1 = ((j + 1) / N) * Math.PI / 2; tube(kit, [u, TOPC - 0.15 + (Rh + 0.18) * Math.sin(a0), -(vc + (Rv + 0.28) * Math.cos(a0))], [u, TOPC - 0.15 + (Rh + 0.18) * Math.sin(a1), -(vc + (Rv + 0.28) * Math.cos(a1))], 0.025, CD); } }
    I(kit); }
  for (const [u, v] of [[U * 0.18, BD / 2], [U * 0.82, BD / 2], [U / 2, BD * 0.38]]) { const [x, y] = F.p(u, v); chimney(kit, x, y, TOPC, TOPC + 2.6, { col: TP, style: 'hood', cap: CD, w: 0.6, d: 0.5 }); }
  { const [x, y] = F.p(U * 0.66, BD * 0.44); antenna(kit, x, y, TOPC + 1.4, 2.6); }
  return [SB, WWg, EWg];
}
// ================================================================ condominio grande (367675906)
function condoF(kit, bd, ctx) {
  const lv = LV4, { G0, F1, F2, F2b, F3, TOP: TOPC } = lv, { CR, TP, WH, CU, CD, FRm } = CCOL;
  const { band, flo, loggia, round, glass, passage } = condoParts(kit, lv);
  const [SB, WWg, EWg] = condoShell(kit, FCO, { U: 45.05, BD: 16.0, WD: 27.0, n0: 16.25, n1: 28.85, base: -4.4 }, lv);
  // ---- fronte sud (sul parcheggio): negozi, portici passanti, scala in vetrocemento, logge, persiane
  fac(kit, SB, 0, (t, L, e) => { clad(kit, t, 0, L, LD, F1); band(t, L);
    for (const [a, b] of [[15.8, 18.6], [25.9, 28.7]]) passage(t, a, b);
    for (const [a, b] of [[6.4, 11.2], [33.3, 38.1]]) shopW(kit, t, a, b, LD, '#5a2424');
    for (const [a, b] of [[2.2, 5.3], [39.2, 42.3]]) { shopW(kit, t, a, b, LD, '#efece6'); sdoor(kit, t(a + 0.6), LD + 0.02, 0.95, 2.4, '#efece6', { glazed: true, z: 0.1, step: null }); }
    ctx?.sign?.({ M: e.M }, t(3.75), LD + 2.75, 0.11, 1.2, 0.3, 'NEGOZIO', { bg: '#b8262a', fg: '#f4f2ee', font: 'bold 64px Arial' });
    for (const [m, txt] of [[8.8, 'VENDESI'], [35.7, 'AFFITTASI']]) ctx?.sign?.({ M: e.M }, t(m), LD + 1.9, 0.075, 2.2, 0.55, txt, { bg: '#b8262a', fg: '#f4f2ee', font: 'bold 64px Arial' });
    sdoor(kit, t(22.25), LD + 0.02, 1.9, 2.55, '#2c2e30', { glazed: true, step: '#c8c4bc', z: 0.05 });
    { const [a, b] = span(t, 23.6, 24.4); kit.box('metal', '#b8bcc0', a, b, LD + 1.1, LD + 1.75, 0.05, 0.1); }   // citofono
    flo(t, [1.4, 3.75, 14.05, 17.1, 27.4, 30.45, 40.75, 43.1]);
    for (const [a, b] of [[6.0, 11.2], [33.3, 38.5]]) { loggia(t, a, b); for (const d of [-0.6, 0.6]) wn_(kit, t((a + b) / 2 + d), F3 + 0.85, 0.8, 1.3, { ...WR(0.4), mull: 0 }); }
    glass(t, 19.2, 25.3);
    for (const m of [0.15, L - 0.15, 19.0, 25.5]) pipe(kit, t(m), LD, TOPC - 0.2, '#7d8486'); });
  // ---- fianco est (sul piazzale in porfido): quattro negozi con le tende a righe, balconi tondi, vetrine grandi
  fac(kit, SB, 1, (t, L, e) => { clad(kit, t, 0, L, LD, F1); band(t, L);
    for (const [a, b] of [[0.5, 2.9], [3.3, 5.7], [6.1, 8.5], [8.9, 11.3]]) { shopW(kit, t, a, b, LD, '#efece6', 2.85); const [x0, x1] = span(t, a - 0.1, b + 0.1); awning(kit, x0, x1, F1 - 0.25, 1.35); }
    shopW(kit, t, 12.0, 15.6, LD, '#efece6');
    round(t, 2.6, 6.0);
    flo(t, [8.4, 11.3, 14.2]);
    ac(kit, t(4.3), F3 + 0.15); pipe(kit, t(L - 0.2), LD, TOPC - 0.2, '#7d8486'); });
  // testata est dell'ala nord: balconi tondi sopra il negozio scuro, la vetrina col manifesto, il muro cieco fino all'angolo
  fac(kit, EWg, 1, (t, L, e) => { clad(kit, t, 0, L, LD, F1); band(t, L);
    shopW(kit, t, 1.4, 5.4, LD, '#efece6'); shopW(kit, t, 6.8, 10.3, LD, '#efece6');
    ctx?.sign?.({ M: e.M }, t(8.55), LD + 1.85, 0.075, 3.0, 0.75, 'PARRUCCHIERE', { bg: '#efe6ea', fg: '#a8306a', font: 'italic bold 56px Arial' });
    round(t, 1.6, 5.4); ac(kit, t(2.6), F3 + 0.15); });
  // ---- fianco ovest (sulla rampa dei garage): basamento in cemento, una vetrina, finestre
  fac(kit, SB, 3, (t, L, e) => { const [p0, p1] = span(t, 0, L); kit.box('matte', '#a7a49c', p0, p1, -4.4, LD, 0, 0.04);
    clad(kit, t, 0, L, LD, F1); band(t, L); shopW(kit, t, 1.0, 6.0, LD, '#efece6');
    ctx?.sign?.({ M: e.M }, t(3.5), LD + 1.9, 0.075, 2.4, 0.5, 'INFORMATICA', { bg: '#f2f0ea', fg: '#2a3a6a', font: 'bold 60px Arial' });
    for (const m of [8.5, 12.5]) wn_(kit, t(m), LD + 1.1, 1.2, 1.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'none' }, mull: 1, grate: '#6a6e70', sill: '#d8d2c4' });
    for (const m of [9.0, 13.0]) wn_(kit, t(m), LD - 1.4, 1.0, 0.6, { frame: '#8a8e90', glass: '#26292c', shut: { type: 'none' }, mull: 1, grate: '#5a5e60', sill: null });
    flo(t, [3.5, 8.0, 12.5]); pipe(kit, t(0.2), -4.3, TOPC - 0.2, '#7d8486'); });
  fac(kit, WWg, 3, (t, L) => { const [p0, p1] = span(t, 0, L); kit.box('matte', '#a7a49c', p0, p1, -4.4, LD, 0, 0.04); clad(kit, t, 0, L, LD, F1); band(t, L);
    for (const m of [2.5, 6.0, 9.5]) wn_(kit, t(m), LD + 1.1, 1.0, 1.2, { frame: '#efece4', glass: '#34404a', shut: { type: 'roller', col: '#d8d2c4', closed: 0.6 }, mull: 1, sill: '#d8d2c4' });
    flo(t, [2.5, 6.0, 9.5]); });
  // ---- testate delle ali (sul piazzale nord): logge al centro, vetrine al piano terra; lati verso il cortile
  for (const r of [WWg, EWg]) fac(kit, r, 2, (t, L, e) => { clad(kit, t, 0, L, LD, F1); band(t, L);
    shopW(kit, t, 0.8, 5.6, LD, '#efece6'); shopW(kit, t, 10.6, L - 0.8, LD, '#efece6'); sdoor(kit, t(8.1), LD + 0.02, 1.4, 2.4, '#2c2e30', { glazed: true, z: 0.05, step: '#c8c4bc' });
    if (r === EWg) { const [x0, x1] = span(t, 10.5, L - 0.7); awning(kit, x0, x1, F1 - 0.25, 1.2); }
    flo(t, [1.8, 3.9, 12.3, 14.4]); loggia(t, 6.0, 10.2, [F1, F2, F2b, F3], 1.1); });
  fac(kit, WWg, 1, (t, L) => { clad(kit, t, 0, L, LD, F1); band(t, L); flo(t, [2.2, 5.5, 8.8]); sdoor(kit, t(3.0), LD + 0.02, 1.0, 2.3, '#5a5e62', { z: 0.05, step: null }); });
  fac(kit, EWg, 3, (t, L) => { clad(kit, t, 0, L, LD, F1); band(t, L); flo(t, [2.2, 5.5, 8.8]); sdoor(kit, t(8.0), LD + 0.02, 1.0, 2.3, '#5a5e62', { z: 0.05, step: null }); });
  fac(kit, SB, 2, (t, L) => { clad(kit, t, 16.25, 28.85, LD, F1); band(t, L, 16.25, 28.85); flo(t, [18.6, 26.5]); sdoor(kit, t(22.5), LD + 0.02, 1.8, 2.5, '#2c2e30', { glazed: true, z: 0.05, step: '#c8c4bc' });
    { const [x0, x1] = span(t, 20.8, 24.2); kit.box('glass', '#c6d2d0', x0, x1, F1 + 0.35, TOPC - 0.6, 0, 0.03); for (let y = F1 + 0.35; y < TOPC - 0.6; y += 0.6) kit.box('matte', '#b4b8b6', x0, x1, y - 0.02, y + 0.02, 0.03, 0.045); } });
  done(bd, TOPC + 2.8, TOPC);
}

// ================================================================ condominio dietro (367672821)
function condoN(kit, bd) {
  const CR = '#e6e0d2', TP = '#8d8177', CU = '#6aa28a', CD = '#4d806c', R5 = FA.R(-730.4, -714.1, -99.1, -68.8), B0 = -1.0;
  extrude(kit, R5, -1.6, 11.0, 'plaster', CR); extrude(kit, R5, 11.0, 14.0, 'plaster', TP);
  const R = roof(kit, R5, 14.0, { eave: 0.6, pitch: 0.24, col: CU, fascia: CD, fasciaH: 0.25, soffit: '#ece8df', gutter: CD });
  const wp = (c) => ({ frame: '#efece4', glass: '#34404a', sill: '#d8d2c4', shut: { type: 'wood', col: '#d4c8ae', closed: c }, mull: 1 });
  const band = (t, L) => { kit.box('matte', '#f1efe9', 0, L, 1.95, 2.1, 0, 0.08); kit.box('matte', '#7e736a', 0, L, 13.88, 14.0, 0, 0.05); };
  fac(kit, R5, 1, (t, L) => { clad(kit, t, 0, L, -1.6, 2.0); band(t, L);
    for (const m of [3.0, 6.5, 23.8, 27.3]) { const [a, b] = span(t, m - 1.25, m + 1.25); kit.box('matte', '#ecebe6', a, b, B0 + 0.02, B0 + 2.3, 0.05, 0.08); for (let y = B0 + 0.3; y < B0 + 2.25; y += 0.22) kit.box('matte', '#d6d4ce', a + 0.05, b - 0.05, y, y + 0.02, 0.08, 0.09); }
    sdoor(kit, t(15.15), B0 + 0.02, 1.8, 2.4, '#2c2e30', { glazed: true, z: 0.05, step: '#c8c4bc' });
    for (const [a, b] of [[9.3, 12.8], [17.5, 21.0]]) { const [x0, x1] = span(t, a, b); for (const y of [2.05, 5.05, 8.05, 11.05]) { fr_(kit, (x0 + x1) / 2, y, 1.4, 2.3, { frame: '#efece4', glass: '#34404a', shut: { type: 'none' }, mull: 1 }); balcony(kit, x0, x1, y, 1.2, { slab: '#e6e2d8', rail: '#7a7e80', style: 'bars', step: 0.11 }); } }
    for (const y of [2.0, 5.0, 8.0]) for (const m of [3.0, 6.5, 15.15, 23.8, 27.3]) wn_(kit, t(m), y + 0.9, 1.0, 1.45, wp((m + y) % 2 > 0.7));
    for (const m of [3.0, 6.5, 15.15, 23.8, 27.3]) wn_(kit, t(m), 11.85, 1.0, 1.3, WR(0.4)); });
  for (const k of [0, 2, 3]) fac(kit, R5, k, (t, L) => { clad(kit, t, 0, L, -1.6, 2.0); band(t, L);
    for (let m = 2.2; m < L - 1; m += 3.2) { for (const y of [2.0, 5.0, 8.0]) wn_(kit, t(m), y + 0.9, 1.0, 1.45, wp((m + y + k) % 2 > 0.8)); wn_(kit, t(m), 11.85, 1.0, 1.3, WR(0.5)); if (m < L - 3) wn_(kit, t(m), B0 + 1.0, 1.0, 1.2, WR(0.7)); } });
  for (const [x, y] of [[-718.5, -76.0], [-726.0, -92.0]]) chimney(kit, x, y, 14.0, R.top + 0.8, { col: TP, style: 'hood', cap: CD, w: 0.55, d: 0.5 });
  done(bd, R.top + 0.6, 14.0);
}

// ================================================================ palazzo a nord del piazzale (367675645)
// gemello del condominio grande, girato: corpo lungo sulla via a nord, ali e vele verso il piazzale; piano terra a quota strada
// (foto 2025-04 nr700, nr725, fa30, fa50, fa70, fa90): vetrocemento della scala fra i due portici, logge a ±10.5 m, balconi
// tondi sui fianchi, vetrine grandi al piano terra.
const LVP = { G0: 0, F1: 3.5, F2: 6.5, F2b: 9.5, F3: 12.5, TOP: 15.5 };
function palazzoN(kit, bd, ctx) {
  const lv = LVP, { G0, F1, F2, F2b, F3, TOP: TOPC } = lv;
  const { band, flo, loggia, round, glass, passage } = condoParts(kit, lv);
  const U = 48.3, C = U / 2;
  const [SB, EWn, WWn] = condoShell(kit, FP, { U, BD: 16.6, WD: 27.2, n0: 16.2, n1: 32.1, base: -0.3 }, lv);
  const G = (t, L, a = 0, b = L) => { clad(kit, t, a, b, G0, F1); band(t, L, a, b); };
  // fronte nord sulla via: portici e vetrocemento al centro, logge coi negozi sotto, finestre a coppie
  fac(kit, SB, 0, (t, L, e) => { G(t, L);
    passage(t, C - 6.45, C - 3.65); passage(t, C + 3.65, C + 6.45); glass(t, C - 3.05, C + 3.05);
    sdoor(kit, t(C), G0 + 0.02, 1.9, 2.6, '#2c2e30', { glazed: true, step: '#c8c4bc', z: 0.05 });
    for (const [a, b] of [[C - 16.25, C - 11.05], [C + 11.05, C + 16.25]]) { shopW(kit, t, a + 0.4, b, G0, '#2c2e30', 3.0); loggia(t, a, b); for (const d of [-0.6, 0.6]) wn_(kit, t((a + b) / 2 + d), F3 + 0.85, 0.8, 1.3, { ...WR(0.4), mull: 0 }); }
    for (const [a, b] of [[C - 20.05, C - 16.95], [C + 16.95, C + 20.05]]) { shopW(kit, t, a, b, G0, '#efece6'); sdoor(kit, t(a + 0.6), G0 + 0.02, 0.95, 2.4, '#efece6', { glazed: true, z: 0.1, step: null }); }
    flo(t, [C - 22.4, C - 20.0, C - 8.2, C - 5.15, C + 5.15, C + 8.2, C + 20.0, C + 22.4]);
    for (const m of [0.15, L - 0.15, C - 3.25, C + 3.25]) pipe(kit, t(m), G0, TOPC - 0.2, '#7d8486'); });
  // fianchi (est su via Martiri delle Foibe, ovest sul parcheggio): balconi tondi, vetrine grandi
  for (const k of [1, 3]) fac(kit, SB, k, (t, L) => { G(t, L); shopW(kit, t, 1.0, 5.5, G0, '#efece6'); shopW(kit, t, 12.0, 15.8, G0, '#efece6'); sdoor(kit, t(9.0), G0 + 0.02, 1.0, 2.4, '#efece6', { glazed: true, z: 0.05, step: null });
    round(t, 6.7, 11.2); flo(t, [2.6, 14.4]); ac(kit, t(8.9), F3 + 0.15); });
  fac(kit, EWn, 3, (t, L) => { G(t, L); shopW(kit, t, 0.6, 5.8, G0, '#efece6'); shopW(kit, t, 6.6, L - 0.6, G0, '#efece6'); round(t, 0.9, 5.5); flo(t, [8.5]); });
  fac(kit, WWn, 1, (t, L) => { G(t, L); shopW(kit, t, 0.6, 5.8, G0, '#efece6'); round(t, 0.9, 5.5); flo(t, [8.5]); sdoor(kit, t(8.5), G0 + 0.02, 1.0, 2.4, '#5a5e62', { z: 0.05, step: null }); });
  // testate delle ali sul piazzale: logge al centro, vetrine al piano terra; lati verso il cortile
  for (const r of [EWn, WWn]) fac(kit, r, 2, (t, L) => { G(t, L);
    shopW(kit, t, 0.8, 5.6, G0, '#efece6'); shopW(kit, t, 10.6, L - 0.8, G0, '#efece6'); sdoor(kit, t(8.1), G0 + 0.02, 1.4, 2.4, '#2c2e30', { glazed: true, z: 0.05, step: '#c8c4bc' });
    flo(t, [1.8, 3.9, 12.3, 14.4]); loggia(t, 6.0, 10.2, [F1, F2, F2b, F3], 1.1); });
  fac(kit, EWn, 1, (t, L) => { G(t, L); flo(t, [2.2, 5.5, 8.8]); sdoor(kit, t(3.0), G0 + 0.02, 1.0, 2.3, '#5a5e62', { z: 0.05, step: null }); });
  fac(kit, WWn, 3, (t, L) => { G(t, L); flo(t, [2.2, 5.5, 8.8]); sdoor(kit, t(8.0), G0 + 0.02, 1.0, 2.3, '#5a5e62', { z: 0.05, step: null }); });
  fac(kit, SB, 2, (t, L) => { G(t, L, 16.2, 32.1); flo(t, [18.6, 29.7]); sdoor(kit, t(C), G0 + 0.02, 1.8, 2.5, '#2c2e30', { glazed: true, z: 0.05, step: '#c8c4bc' });
    { const [x0, x1] = span(t, C - 1.7, C + 1.7); kit.box('glass', '#c6d2d0', x0, x1, F1 + 0.35, TOPC - 0.6, 0, 0.03); for (let y = F1 + 0.35; y < TOPC - 0.6; y += 0.6) kit.box('matte', '#b4b8b6', x0, x1, y - 0.02, y + 0.02, 0.03, 0.045); } });
  done(bd, TOPC + 2.8, TOPC);
}

// ================================================================ capannone a shed a est (367670144)
// (foto 2025-04 da via Pio X px60-px100): cemento grigio chiaro, lesene ogni 5 m, finestre a nastro coi telai d'acciaio e
// qualche vetro rotto, porte tamponate col compensato, portoni scorrevoli; tetto a shed con le travi a dente sporgenti.
const CE1 = [[-625.7, -65.8], [-610.8, -60.6], [-613.1, -44.7], [-618.0, -10.6], [-636.4, -11.1], [-638.7, -14.1]];
const CE2 = [[-620.9, -78.0], [-588.4, -65.3], [-592.8, -53.6], [-610.8, -60.6], [-625.7, -65.8]];
function capE(kit, bd) {
  const GR = '#cdcac2', PL = '#bebbb3';
  const shared = (e) => [e.A, e.B].every(([x, y]) => (Math.abs(x + 610.8) < 0.1 && Math.abs(y + 60.6) < 0.1) || (Math.abs(x + 625.7) < 0.1 && Math.abs(y + 65.8) < 0.1));
  for (const [P, H, seed] of [[CE1, 6.6, 1], [CE2, 6.2, 2]]) {
    extrude(kit, P, -0.1, H, 'plaster', GR);
    for (const e of framesOf(P)) { if (e.L < 2.5 || shared(e)) continue; kit.base = e.M; const t = fromEnd(e, e.A), L = e.L, n = Math.max(1, Math.round(L / 5.0));
      kit.box('matte', '#a9a69e', ...span(t, 0, L), -0.1, 0.4, 0, 0.04);                                                     // zoccolo sporco
      for (let k = 0; k <= n; k++) { const m = Math.min(L - 0.2, Math.max(0.2, L * k / n)); kit.box('matte', PL, ...span(t, m - 0.2, m + 0.2), -0.1, H, 0, 0.22); }
      kit.box('matte', PL, ...span(t, 0, L), H - 0.45, H, 0, 0.26);                                                          // trave di bordo
      for (let k = 0; k < n; k++) { const a = L * k / n + 0.45, b = L * (k + 1) / n - 0.45, r = Math.abs(Math.sin((k + 1) * 12.9898 * seed + L)) % 1;
        if (b - a < 1.2) continue;
        { const [x0, x1] = span(t, a + 0.2, b - 0.2); kit.box('dark', '#2a2e30', x0, x1, 3.5, 4.7, 0, 0.02); kit.box('glass', r > 0.75 ? '#1e2224' : '#7c8a90', x0 + 0.04, x1 - 0.04, 3.55, 4.65, 0.02, 0.03);
          for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(3, Math.round((x1 - x0) / 0.55))) kit.box('metal', '#4a4e50', x - 0.02, x + 0.02, 3.5, 4.7, 0.02, 0.05);
          kit.box('metal', '#4a4e50', x0, x1, 4.08, 4.12, 0.02, 0.05); kit.box('matte', '#b4b1a8', x0 - 0.05, x1 + 0.05, 3.42, 3.5, 0, 0.1); }
        if (r < 0.22) { const m = (a + b) / 2, [x0, x1] = span(t, m - 0.6, m + 0.6); kit.box('matte', '#b48a5a', x0, x1, 0.0, 2.4, 0.0, 0.04); for (const xx of [x0 + 0.1, x1 - 0.1]) kit.box('matte', '#8a6a44', xx - 0.03, xx + 0.03, 0.0, 2.4, 0.04, 0.05); }   // porta tamponata
        else if (r < 0.36) { const m = (a + b) / 2, [x0, x1] = span(t, m - 1.7, m + 1.7); kit.box('matte', '#9a9c9a', x0, x1, 0.0, 3.3, 0.0, 0.05); for (let x = x0 + 0.3; x < x1; x += 0.6) kit.box('matte', '#8a8c8a', x - 0.015, x + 0.015, 0.05, 3.25, 0.05, 0.06); kit.box('metal', '#6a6c6a', x0 - 0.2, x1 + 1.8, 3.35, 3.45, 0.05, 0.12); } // portone scorrevole
        if (r > 0.6) kit.box('matte', '#7f7c74', ...span(t, a, a + 0.6 + r), 0.4, 2.0 + r, 0, 0.006); } // colature
      I(kit); }
    // tetto a shed: falde inclinate verso sud-est, vetrate verticali, travi a dente sporgenti sui lati lunghi
    const ob = obOf(P); kit.base = ob.M; const X = ob.L / 2, Z = ob.W / 2, pz = 4.6, rise = 1.6, sl = Math.atan2(rise, pz - 0.25);
    for (let x = -X; x < X - 0.5; x += pz) { const len = Math.min(pz, X - x);
      const g = new THREE.BoxGeometry(Math.hypot(len - 0.25, rise), 0.14, 2 * Z + 0.1); g.rotateZ(sl); geo(kit, 'matte', g, '#a9a7a0', x + (len - 0.25) / 2, H + rise / 2, 0);
      kit.box('glass', '#6e7a80', x + len - 0.27, x + len - 0.23, H, H + rise, -Z, Z); for (let z = -Z; z <= Z; z += 1.2) kit.box('metal', '#5a5e60', x + len - 0.29, x + len - 0.21, H, H + rise, z - 0.03, z + 0.03);
      for (const sz of [-1, 1]) { const b = new THREE.BoxGeometry(Math.hypot(len - 0.25, rise), 0.3, 0.3); b.rotateZ(sl); geo(kit, 'matte', b, '#b9b6ae', x + (len - 0.25) / 2, H + rise / 2 - 0.1, sz * (Z + 0.25)); } }
    I(kit); }
  done(bd, 8.4, 6.6);
}

export const FB_CUSTOM = { [FB_IDS.BANCA]: banca, [FB_IDS.OCRA]: ocra, [FB_IDS.CAPANNONE]: capannone, [FB_IDS.CONDO_F]: condoF, [FB_IDS.CONDO_N]: condoN, [FB_IDS.PALAZZO_N]: palazzoN, [FB_IDS.CAPANNONE_E]: capE };

// ================================================================ lotti
export function foibeLot(o) {
  const { kit, col, ctx } = o;
  const gy = (x, y) => fbY(x, y) ?? 0;
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: gy(x, y) }); const h0 = gy(x, y); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), h0 + 3, null, [h0 - 0.5, h0 + 3]); };
  const bush = (x, y, h, w, c, light = 0.55, y0 = null) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: y0 ?? gy(x, y) });
  const ground = (pts, kind, y = 0.065) => surface(o, pts, kind, y);
  const quad = (P, c, mat = 'matte') => { const g = new THREE.PlaneGeometry(1, 1, 1, 1), pos = g.attributes.position; [P[3], P[2], P[0], P[1]].forEach(([x, y, h], i) => pos.setXYZ(i, x, h, -y)); pos.needsUpdate = true; g.computeVertexNormals(); if (mat === 'matte' && g.attributes.normal.getY(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); } I(kit); kit.add(mat, g, c); };
  const paint = (P, c = '#ecebe4') => quad(P.map(([x, y]) => [x, y, (fbY(x, y) ?? 0) + 0.1]), c);
  const cwall = (A, B, y0, y1, th = 0.25, c = '#b8b4aa', blk = true) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); if (L < 0.05) return;
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', c, 0, L, y0, y1, -th / 2, th / 2); kit.box('matte', shade(c, 0.93), -0.01, L + 0.01, y1, y1 + 0.04, -th / 2 - 0.02, th / 2 + 0.02);
    if (L > 0.6) kit.box('matte', shade(c, 0.9), L * 0.3, L * 0.3 + Math.min(0.4, L * 0.2), y0, y0 + (y1 - y0) * 0.6, -th / 2 - 0.004, th / 2 + 0.004); // colature
    I(kit); if (blk) col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, th / 2 + 0.02, a), y1 + 0.04, null, [y0 - 0.5, y1 + 0.04]); };
  const GAL = '#a6aaac';
  // transenne zincate a fasce rosse lungo una spezzata [x, y, quota del piede]: un telaio ogni ~2 m
  const barrier = (pts, h = 1.0) => { const P = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, ah] = pts[i], [bx, by, bh] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2.0)); for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n, ah + (bh - ah) * k / n]); } P.push(pts[pts.length - 1]);
    I(kit);
    for (let i = 0; i < P.length - 1; i++) { const [ax, ay, ah] = P[i], [bx, by, bh] = P[i + 1], L = Math.hypot(bx - ax, by - ay); if (L < 0.3) continue;
      const Q = (f, hh) => [ax + (bx - ax) * f, ah + (bh - ah) * f + hh, -(ay + (by - ay) * f)], f0 = 0.05 / L, f1 = 1 - f0, fr = 0.1 / L;
      for (const f of [f0, f1]) { tube(kit, Q(f, 0), Q(f, h - 0.1), 0.022, GAL); tube(kit, Q(f, h * 0.62), Q(f, h * 0.78), 0.027, '#c43a2c'); }
      tube(kit, Q(f0, h - 0.1), Q(f0 + fr, h), 0.022, GAL); tube(kit, Q(f1, h - 0.1), Q(f1 - fr, h), 0.022, GAL); tube(kit, Q(f0 + fr, h), Q(f1 - fr, h), 0.022, GAL);
      tube(kit, Q(f0, h * 0.45), Q(f1, h * 0.45), 0.018, GAL);
      for (const f of [0.2, 0.8]) tube(kit, Q(f - 0.06, h), Q(f + 0.06, h), 0.028, '#c43a2c');
      col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.06, Math.atan2(by - ay, bx - ax)), Math.max(ah, bh) + h, null, [Math.min(ah, bh) - 0.5, Math.max(ah, bh) + h]); } };
  // rete arancione da cantiere su paletti coi piedi di cemento
  const orange = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B), n = Math.max(1, Math.round(L / 2.2)), Ls = L / n;
      for (let k = 0; k < n; k++) { const x0 = A[0] + (B[0] - A[0]) * k / n, y0 = A[1] + (B[1] - A[1]) * k / n, h0 = gy(x0 + Math.cos(a) * Ls / 2, y0 + Math.sin(a) * Ls / 2), sag = 0.05 + ((k * 7) % 3) * 0.04;
        kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x0, h0, -y0);
        kit.box('metal', '#7e8284', -0.02, 0.02, 0, 1.3, -0.02, 0.02); kit.box('matte', '#9a968c', -0.22, 0.22, -0.05, 0.12, -0.1, 0.1);
        for (let y = 0.1; y < 1.2; y += 0.12) kit.box('matte', '#e8692a', 0.03, Ls - 0.03, y - sag * Math.sin(y * 2), y - sag * Math.sin(y * 2) + 0.035, -0.006, 0.006);
        for (let x = 0.12; x < Ls - 0.05; x += 0.16) kit.box('matte', '#e26426', x, x + 0.03, 0.08, 1.17, -0.007, 0.007);
        I(kit); }
      col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.08, a), gy(A[0], A[1]) + 1.3, null, [gy(A[0], A[1]) - 0.5, gy(A[0], A[1]) + 1.3]); } };
  let ci = 0; const CC = ['#c9ccd0', '#3a3f46', '#e8e8e4', '#2b3a52', '#a8302a', '#5a5a5a', '#d8d8d4', '#7a8088', '#2f55a0', '#e6e6e0'];
  const car = (x, y, rot, h = gy(x, y)) => { const m = makeCarModel(CC[ci++ % CC.length]); m.position.set(x, h, -y); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), h + 1.4, null, [h - 0.3, h + 1.4]); };
  const bin = (x, y, rot, c, h0 = gy(x, y)) => { kit.base = new THREE.Matrix4().makeRotationY(rot).setPosition(x, h0, -y); kit.box('matte', c, -0.3, 0.3, 0.08, 1.02, -0.34, 0.34); kit.box('matte', shade(c, 0.8), -0.32, 0.32, 1.02, 1.09, -0.38, 0.36);
    kit.box('dark', '#1e1e1e', -0.34, -0.26, 0.0, 0.2, 0.18, 0.32); kit.box('dark', '#1e1e1e', 0.26, 0.34, 0.0, 0.2, 0.18, 0.32); kit.box('matte', shade(c, 0.7), -0.2, 0.2, 0.95, 1.0, 0.34, 0.4); I(kit);
    col.addPolygon(boxPolyRot(x, -y, 0.32, 0.38, rot), h0 + 1.1, null, [h0 - 0.3, h0 + 1.1]); };
  const lamp = (x, y, h0, dir, H = 7.6) => { I(kit); const g = new THREE.CylinderGeometry(0.065, 0.11, H, 8); geo(kit, 'metal', g, '#3a3e42', x, h0 + H / 2, -y);
    kit.base = new THREE.Matrix4().makeRotationY(dir).setPosition(x, h0 + H, -y); kit.box('metal', '#3a3e42', -0.04, 0.85, -0.06, 0.02, -0.035, 0.035); kit.box('metal', '#2e3236', 0.65, 1.25, -0.22, -0.04, -0.15, 0.15); kit.box('glass', '#f4ecd2', 0.7, 1.2, -0.24, -0.22, -0.12, 0.12); I(kit);
    col.addPolygon(boxPolyRot(x, -y, 0.14, 0.14, 0), h0 + 3, null, [h0 - 0.5, h0 + 3]); };
  const flatM = (x, y, h, r, tilt = 0) => ({ M: new THREE.Matrix4().makeTranslation(x, h, -y).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationY(r)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)) });
  const board = (x, y, fx, fy, w, hh, base, text, opt, postCol = '#8a8e92') => { // cartellone su due pali
    const r = Math.atan2(fx, -fy), h0 = gy(x, y); kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, -y);
    for (const s of [-1, 1]) kit.box('metal', postCol, s * w * 0.35 - 0.05, s * w * 0.35 + 0.05, 0, base + hh + 0.05, -0.05, 0.05);
    kit.box('metal', '#6a6e70', -w / 2 - 0.04, w / 2 + 0.04, base - 0.04, base + hh + 0.04, -0.09, -0.06); I(kit);
    ctx?.sign?.({ M: new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, -y) }, 0, base + hh / 2, 0.0, w, hh, text, opt);
    col.addPolygon(boxPolyRot(x, -y, w * 0.4, 0.12, Math.atan2(fy, fx) + Math.PI / 2), h0 + 2, null, [h0 - 0.5, h0 + 2]); };

  // ---------------------------------------------------------------- via Martiri delle Foibe in trincea
  { const rows = ys(Y0, YN, 0.5).map((y) => { const a = xw(y), b = xe(y); return [0, 0.25, 0.5, 0.75, 1].map((f) => [lerp(a, b, f), y, hF(y)]); });
    sheet(o, rows, 'asphalt', 0.088);
    const rows2 = ys(YN, -9.5, 1.0).map((y) => [0, 0.5, 1].map((f) => [cF(y) - RW + 2 * RW * f, y, 0]));
    sheet(o, rows2, 'asphalt', 0.088);
    // marciapiede est lungo il muretto del prato, col cordolo
    sheet(o, ys(-140, -100.6, 1.0).map((y) => [[cF(y) + RW, y, hF(y) + 0.15], [xe(y), y, hF(y) + 0.15]]), 'concrete', 0.0, '#bdb9af');
    for (const y of ys(-140, -101.6, 1.0)) cwall([cF(y) + RW, y], [cF(y + 1) + RW, y + 1], Math.min(hF(y), hF(y + 1)) - 0.05, Math.max(hF(y), hF(y + 1)) + 0.15, 0.14, '#cdc9bf', false); }
  // segnaletica orizzontale: linea d'arresto e STOP sulla corsia in uscita, mezzeria tratteggiata, strisce pedonali
  paint([[-664.6, -148.75], [-647.3, -148.75], [-647.3, -148.25], [-664.6, -148.25]]);
  { const h = hF(-146.2) + 0.1; ctx?.sign?.(flatM(-650.0, -146.2, h, Math.PI, -0.1), 0, 0, 0, 2.0, 2.6, 'STOP', { fg: '#ecebe4', font: 'bold 150px Arial' }); }
  for (let y = -137.5; y < -102; y += 6) { const a = cF(y) - 0.06, b = cF(y + 3) - 0.06; paint([[a, y], [a + 0.12, y], [b + 0.12, y + 3], [b, y + 3]]); }
  for (let k = 0; k < 6; k++) { const y0 = -123.0, y1 = -120.0, x = cF(-121.5) - RW + 0.45 + k * 1.05; paint([[x, y0], [x + 0.5, y0], [x + 0.5, y1], [x, y1]]); }
  // zebratura attorno all'isoletta d'ingresso
  for (let k = 0; k < 4; k++) { const x = -643.6 + k * 1.15; paint([[x, -150.0], [x + 0.35, -150.0], [x + 1.4, -148.7], [x + 1.05, -148.7]]); }
  paint([[-644.0, -150.1], [-637.6, -150.1], [-637.6, -149.95], [-644.0, -149.95]]); paint([[-644.0, -148.75], [-640.6, -148.75], [-640.6, -148.6], [-644.0, -148.6]]);
  // isole spartitraffico: cordoli di cemento giallastri, ghiaia e erbacce, che seguono la pendenza
  const island = (C, R, rot, n = 18) => { const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, lx = Math.cos(a) * R[0], ly = Math.sin(a) * R[1]; pts.push([C[0] + lx * Math.cos(rot) - ly * Math.sin(rot), C[1] + lx * Math.sin(rot) + ly * Math.cos(rot)]); }
    const top = 0.2, H = (x, y) => (fbY(x, y) ?? 0) + 0.09; I(kit);
    for (let k = 0; k < n; k++) { const A = pts[k], B = pts[(k + 1) % n]; quad([[A[0], A[1], H(...A) - 0.05], [B[0], B[1], H(...B) - 0.05], [B[0], B[1], H(...B) + top], [A[0], A[1], H(...A) + top]], k % 2 ? '#cbbd92' : '#c2b488', 'plaster'); }
    const g = new THREE.BufferGeometry(), P = [C[0], H(...C) + top + 0.02, -C[1]]; for (const [x, y] of pts) { const ix = C[0] + (x - C[0]) * 0.86, iy = C[1] + (y - C[1]) * 0.86; P.push(ix, H(ix, iy) + top + 0.01, -iy); }
    const idx = []; for (let k = 0; k < n; k++) idx.push(0, 1 + ((k + 1) % n), 1 + k); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); kit.add('plaster', g, '#b4ae9e');
    for (let k = 0; k < n; k++) { const A = pts[k], B = pts[(k + 1) % n], ia = [C[0] + (A[0] - C[0]) * 0.86, C[1] + (A[1] - C[1]) * 0.86], ib = [C[0] + (B[0] - C[0]) * 0.86, C[1] + (B[1] - C[1]) * 0.86];
      quad([[A[0], A[1], H(...A) + top], [B[0], B[1], H(...B) + top], [ib[0], ib[1], H(...ib) + top + 0.01], [ia[0], ia[1], H(...ia) + top + 0.01]], '#d0c49c', 'plaster'); }
    return pts; };
  island([-646.2, -143.6], [1.0, 5.2], 0, 22); island([-639.0, -149.35], [1.6, 0.55], 0.05, 14);
  for (const [x, y, h] of [[-646.4, -141.2, 0.35], [-645.9, -144.7, 0.3], [-646.5, -146.6, 0.25]]) bush(x, y, h, 0.4, '#7a8a4a', 0.6, (fbY(x, y) ?? 0) + 0.29);
  o.pole?.(-646.2, -148.25, 0, -1, ['noEntry', 'keepRight'], 1.6, { force: true });
  o.pole?.(-646.65, -147.6, 0, 1, ['stop'], 1.6, { force: true, y0: hF(-147.6) + 0.25 });
  o.pole?.(-646.2, -138.9, 0, 1, ['keepRight'], 1.4, { force: true, y0: hF(-138.9) + 0.25 });
  o.pole?.(-639.0, -149.4, 0, -1, ['keepRight'], 1.3, { force: true, y0: 0.25 });
  o.pole?.(cF(-121.5) - RW - 0.6, -123.3, 0, -1, ['pedestrian'], 2.2, { y0: LD });
  o.pole?.(cF(-121.5) + RW + 1.0, -119.8, 0, 1, ['pedestrian'], 2.2, { y0: hF(-119.8) + 0.15 });
  { const g = new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10); I(kit); for (const [x, y] of [[-650.6, -134.0], [-643.3, -128.6], [-644.0, -112.0]]) { geo(kit, 'dark', g.clone(), '#2a2826', x, hF(y) + 0.11, -y); kit.box('dark', '#252422', x - 0.25, x + 0.25, hF(y) + 0.09, hF(y) + 0.105, -y - 0.4, -y + 0.4); } } // caditoie

  // ---------------------------------------------------------------- muro del parcheggio, vialetto, edera, transenne
  { const W = WALL; const PI = W.map((p) => [p.x + p.nx * 1.2, p.y + p.ny * 1.2]), IV = W.map((p) => [p.x + p.nx * 3.0, p.y + p.ny * 3.0]);
    const hasIvy = (i) => W[i].y < IVY_END || W[i].x <= -661;
    sheet(o, W.map((p, i) => [[p.x, p.y, p.ph], [PI[i][0], PI[i][1], p.ph]]), 'concrete', 0.03, '#b9b5ab');
    const ivyRows = []; W.forEach((p, i) => { if (hasIvy(i)) ivyRows.push([[PI[i][0], PI[i][1], p.ph], [IV[i][0], IV[i][1], LD + 0.35]]); }); sheet(o, ivyRows, 'ivy', 0.02);
    // muro: sopra la strada o sopra il vialetto; transenne in cima
    for (let i = 0; i < W.length - 1; i++) { const A = W[i], B = W[i + 1], road = (p) => (p.x <= -663.5 ? 0 : hF(p.y)), lo = Math.min(road(A), road(B), A.ph, B.ph) - 0.3, hi = Math.max(road(A), road(B), A.ph, B.ph) + 0.12;
      cwall([A.x, A.y], [B.x, B.y], lo, hi, 0.25, '#aeaaa0'); }
    barrier(W.filter((p) => p.x >= -668.5).map((p) => [p.x + p.nx * 0.05, p.y + p.ny * 0.05, Math.max(p.x <= -663.5 ? 0 : hF(p.y), p.ph) + 0.16])); // le transenne solo dalla curva in poi
    // muretto basso dell'aiuola d'edera verso il parcheggio
    for (let i = 0; i < W.length - 1; i++) if (hasIvy(i) && hasIvy(i + 1)) { const A = IV[i], B = IV[i + 1];
      if (A[1] < -145.5 && A[0] < -686.0 && B[0] > -683.0) { cwall(A, [-686.0, A[1]], LD - 0.05, LD + 0.3, 0.18, '#a8a49a'); cwall([-681.0, A[1]], B, LD - 0.05, LD + 0.3, 0.18, '#a8a49a'); continue; } // varco della rampa pedonale
      cwall(A, B, LD - 0.05, LD + 0.3, 0.18, '#a8a49a'); }
    cwall([-680.5, -145.9], [-675.6, -145.9], LD - 0.05, LD + 0.55, 0.3, '#8a6e5a'); cwall([-680.5, -146.6], [-680.5, -145.9], LD - 0.05, LD + 0.55, 0.3, '#8a6e5a'); // muretto marrone davanti all'albero
    // rampa pedonale in cemento dal vialetto al parcheggio, fra l'edera
    sheet(o, [[[-686.0, -147.8, -0.8], [-681.0, -147.8, -0.8]], [[-686.0, -146.0, LD + 0.02], [-681.0, -146.0, LD + 0.02]]].map((r) => r), 'concrete', 0.035, '#bcb8ae');
    for (const x of [-686.0, -681.0]) cwall([x, -147.8], [x, -146.0], LD - 0.05, -0.65, 0.15, '#a8a49a', false);
    // edera: cuscini bassi sull'aiuola in pendenza
    for (let i = 0; i < W.length - 1; i++) { if (!hasIvy(i) || !hasIvy(i + 1)) continue; const A = W[i], B = W[i + 1], L = Math.hypot(B.x - A.x, B.y - A.y), a = Math.atan2(B.y - A.y, B.x - A.x);
      for (let s = 0; s < L - 0.2; s += 1.0) { const f = s / L, x = A.x + (B.x - A.x) * f + A.nx * 2.1, y = A.y + (B.y - A.y) * f + A.ny * 2.1, h = lerp(A.ph, LD + 0.35, 0.5); if (x > -687.0 && x < -680.0 && y < -145) continue;
        kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, h, -y); hedgeBox(kit, 0, Math.min(1.05, L - s), -0.12, 0.38, -0.85, 0.85, 'ivy', { ends: [s === 0, s + 1.0 >= L - 0.2] }); I(kit); } }
    // ciglio d'erba su via Roma (davanti al muro) e i delineatori, il pericolo d'incrocio
    for (const [x, zz] of [[-664.3, 149.6], [-666.0, 149.65]]) { const h0 = 0, r = Math.atan2(1, 0); kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, zz); kit.box('metal', '#5a5e60', -0.03, 0.03, 0, 1.6, -0.03, 0.03); kit.box('metal', '#3a3c3e', -0.32, 0.32, 1.0, 1.62, -0.03, -0.01); I(kit);
      ctx?.sign?.({ M: new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, zz) }, 0, 1.31, 0.0, 0.6, 0.6, '❮', { bg: '#f2c200', fg: '#141414', font: 'bold 300px Arial' }); }
    o.pole?.(-668.5, -149.6, 1, 0, ['crossroads'], 2.0);
    // cartelloni pubblicitari generici sul ciglio
    board(-706.5, -149.4, 0.35, -0.94, 1.7, 1.05, 1.6, 'SUPERMERCATO', { bg: '#2f8a3a', fg: '#f4f2ea', font: 'bold 64px Arial' }, '#2f7a34');
    board(-716.6, -148.7, 0.5, -0.87, 2.1, 1.35, 1.55, 'INFORMATICA', { bg: '#f2f0ea', fg: '#9a1e24', font: 'bold 58px Arial' }); }

  // ---------------------------------------------------------------- parcheggio del condominio grande (ribassato)
  { const W = WALL, IV = W.map((p) => [p.x + p.nx * 3.0, p.y + p.ny * 3.0]), PI = W.map((p) => [p.x + p.nx * 1.2, p.y + p.ny * 1.2]);
    const edge = []; let j9 = 0; W.forEach((p, i) => { if (p.y > -132.3) return; j9 = i + 1; edge.push(p.y < IVY_END || p.x <= -661 ? IV[i] : PI[i]); });
    const P9 = PI[j9]; // primo punto del marciapiede lungo la via: qui l'asfalto lascia il posto al porfido
    ground([[-713.5, -146.0], ...edge.filter((q) => q[0] > -713.5), P9, [-664.0, P9[1]], [-713.5, -132.3]], 'asphalt', LD + 0.05);
    const pe = []; W.forEach((p, i) => { if (i > j9 && p.y <= -103.3) pe.push(PI[i]); });
    ground([[-664.0, P9[1]], P9, ...pe, [PI[W.length - 1][0], -103.3], [-664.0, -103.3]], 'porfido', LD + 0.045);
    // marciapiedi rialzati attorno al condominio
    extrude(kit, FCO.R(-0.2, 45.05, -1.7, 0), LD, LD + 0.12, 'matte', '#c4c0b6'); extrude(kit, FCO.R(45.05, 47.0, -1.7, 27.0), LD, LD + 0.12, 'matte', '#c4c0b6');
    for (const [a, b] of [[0, 16.25], [28.85, 45.05]]) extrude(kit, FCO.R(a, b, 27.0, 28.6), LD, LD + 0.12, 'matte', '#c4c0b6');
    ground(FCO.R(16.25, 28.85, 16.0, 27.0), 'porfido', LD + 0.05);
    // stalli: fila contro l'edera e fila contro il condominio
    I(kit); const line = (x, y0, y1) => kit.box('matte', '#e6e6e0', x - 0.06, x + 0.06, LD + 0.055, LD + 0.065, -y1, -y0);
    for (let x = -712.0; x < -664; x += 2.5) { line(x, -146.0, -141.0); if (x > -711 && x < -667) line(x, -137.4, -132.3); }
    for (const [x, y, r] of [[-710.75, -143.6, Math.PI], [-705.75, -143.6, Math.PI], [-703.25, -143.6, Math.PI], [-698.25, -143.6, Math.PI], [-693.25, -143.6, Math.PI], [-685.75, -143.6, Math.PI], [-680.75, -143.6, Math.PI], [-673.25, -143.6, Math.PI],
      [-695.75, -134.9, 0], [-688.25, -134.9, 0], [-678.25, -134.9, 0], [-670.75, -134.9, 0]]) car(x, y, r, LD);
    for (const [x, y, r] of [[-656.0, -126.0, 0], [-655.6, -118.0, 0], [-655.4, -112.4, Math.PI]]) car(x, y, r, LD);
    // alberi nell'aiuola d'edera, uno spoglio
    tree('broad', -714.9, -142.5, 11.0, 1.05, '#4a7a34', 0.6, 0.3); tree('broad', -707.8, -146.4, 10.0, 0.95, '#4e7e36', 0.6, 0.3);
    tree('dead', -694.0, -146.4, 9.5, 0.9, '#6a6a5a', 0.6, 0.25); tree('broad', -675.8, -146.4, 11.5, 1.1, '#46763a', 0.6, 0.32); tree('broad', -664.6, -144.6, 9.0, 0.95, '#4e7e36', 0.62, 0.28);
    // cassonetti: in fondo a ovest lungo l'edera, a est contro la curva
    [['#2a3a5a'], ['#3a3a3a'], ['#2a5a8a'], ['#c8a02a'], ['#3a6a3a']].forEach(([c], k) => bin(-712.2 + k * 0.75, -145.45, 0, c, LD));
    [['#2a5aa8'], ['#2a5aa8'], ['#e0b02a'], ['#3a7a3a'], ['#6a6a6a']].forEach(([c], k) => bin(-664.0 + k * 0.7, -143.7 + k * 0.32, -0.42, c, LD));
    { const h0 = LD; kit.base = new THREE.Matrix4().setPosition(-663.0, h0, 132.9); kit.box('matte', '#8a8c8e', -0.6, 0.6, 0, 1.3, -0.2, 0.2); kit.box('matte', '#9a9c9e', -0.65, 0.65, 1.3, 1.38, -0.25, 0.25); I(kit); col.addPolygon(boxPolyRot(-663.0, 132.9, 0.65, 0.25, 0), h0 + 1.4, null, [h0 - 0.3, h0 + 1.4]); } // armadio dei contatori
    lamp(-652.6, -137.2, pathH(-137.2), 0); lamp(cF(-116) - RW - 0.7, -116.0, LD, 0);
    // rampa dei garage lungo il fianco ovest: muri, la basculante in fondo, la rete del giardino sopra
    sheet(o, ys(-131, -108, 1).map((y) => [[-716.5, y, hR(0, y)], [-713.75, y, hR(0, y)], [-711.0, y, hR(0, y)]]), 'concrete', 0.03, '#a9a69e');
    for (let y = -131; y < -108; y += 1) cwall([-716.5, y], [-716.5, y + 1], hR(0, y + 1) - 0.3, 0.25, 0.3, '#aeaaa0');
    cwall([-716.5, -108.0], [-711.0, -108.0], -4.6, LD + 0.1, 0.3, '#aeaaa0'); cwall([-714.0, -108.0], [-714.0, -99.1], LD - 0.3, 0.1, 0.25, '#aeaaa0');
    { kit.base = new THREE.Matrix4().makeTranslation(-716.5, 0, 108.16); kit.box('matte', '#8e9296', 0.4, 5.1, -4.28, -1.95, 0.0, 0.05); for (let y = -4.1; y < -2.0; y += 0.24) kit.box('matte', '#7e8286', 0.45, 5.05, y, y + 0.02, 0.05, 0.065); kit.box('matte', '#6e7276', 0.3, 5.2, -1.95, -1.85, 0.0, 0.08); I(kit); }
    prail([[-711.6, -108.15, LD + 0.1], [-716.3, -108.15, LD + 0.1]], 1.0, '#e8e6e0');
    { I(kit); for (let y = -131; y <= -108; y += 2.3) kit.box('metal', '#5a6a5a', -716.68, -716.62, 0.25, 1.45, -y - 0.03, -y + 0.03); kit.box('metal', '#5a6a5a', -716.68, -716.62, 1.4, 1.45, 108, 131); for (let y = -131; y < -108; y += 0.12) kit.box('metal', '#5e6e5e', -716.66, -716.64, 0.3, 1.4, -y - 0.006, -y + 0.006); }
    // scarpata d'erba verso il giardino della villa
    sheet(o, ys(-149.0, -131.0, 1.0).map((y) => [-716.5, -715.5, -714.5, -713.5].map((x) => [x, y, hW(x, y)])), 'grass', 0.02);
    bush(-715.8, -137.0, 1.2, 1.0, '#4a7a30'); bush(-715.4, -133.0, 0.9, 0.8, '#557f36'); }

  // ---------------------------------------------------------------- piazzale in porfido a nord del condominio
  { sheet(o, ys(-103.3, YN, 1.0).map((y) => { const a = -714.0, b = xw(y); return [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => [lerp(a, b, f), y, hW(lerp(a, b, f), y)]); }), 'porfido', 0.03);
    ground([[-714.0, YN], [xw(YN), YN], [cF(-55.5) - RW, -55.5], [-730.7, -55.8], [-730.7, -68.8], [-714.0, -68.8]], 'porfido', 0.065);
    ground(FP.R(16.2, 32.1, 16.6, 27.0), 'concrete', 0.07);                                                           // cortile fra le ali del palazzo
    // (ortofoto) l'isolato centrale del piazzale: due file di stalli ai lati dello spartitraffico con la siepe, l'anello
    // carrabile tutt'attorno, la fila di stalli a ovest, la siepe bassa lungo via Martiri delle Foibe, i lampioni alti
    const kerbed = (x0, x1, y0, y1, kind = 'box', hh = 0.8) => { const H = (x, y) => hW(x, y) + 0.18;
      quad([[x0, y0, H(x0, y0)], [x1, y0, H(x1, y0)], [x1, y1, H(x1, y1)], [x0, y1, H(x0, y1)]], '#5a6a3a');
      for (const [A, B] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) cwall(A, B, Math.min(hW(...A), hW(...B)) - 0.05, Math.max(hW(...A), hW(...B)) + 0.17, 0.15, '#cfcbc2', false);
      if (kind) for (let y = y0 + 0.3; y < y1 - 0.4; y += 2.0) { const yy = Math.min(y1 - 0.3, y + 2.0), h0 = hW((x0 + x1) / 2, (y + yy) / 2) + 0.18; I(kit); hedgeBox(kit, x0 + 0.25, x1 - 0.25, h0, h0 + hh, -yy, -y, kind, { ends: [y === y0 + 0.3, yy >= y1 - 0.4] }); }
      col.addPolygon(boxPolyRot((x0 + x1) / 2, -(y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 0), hW((x0 + x1) / 2, (y0 + y1) / 2) + 0.9, null, [hW((x0 + x1) / 2, (y0 + y1) / 2) - 0.5, hW((x0 + x1) / 2, (y0 + y1) / 2) + 0.9]); };
    // isolato centrale: due file di stalli ai lati del cordolo sottile; anello carrabile tutt'attorno
    kerbed(-686.6, -685.8, -92.0, -70.0, null);
    I(kit); const sline = (x0, x1, y) => { const h = hW((x0 + x1) / 2, y) + 0.08; kit.box('matte', '#e2e0da', x0, x1, h, h + 0.01, -y - 0.05, -y + 0.05); };
    for (let y = -92.0; y <= -69.9; y += 2.5) { sline(-691.7, -686.6, y); sline(-685.8, -680.7, y); sline(-672.0, -667.3, y); sline(-704.2, -699.6, y); }
    for (const [x, y] of [[-689.2, -71.2], [-689.2, -76.2], [-689.2, -81.2], [-689.2, -86.2], [-683.2, -73.7], [-683.2, -78.7], [-683.2, -83.7]]) car(x, y, x < -686 ? -Math.PI / 2 : Math.PI / 2);
    // lungo via Martiri delle Foibe: la fascia d'erba con la siepe bassa fino al ciglio, subito dopo la fila di stalli
    { const x0 = -667.3, yA = -89.2, yB = -69.5, H = (x, y) => hW(x, y) + 0.15;
      const rows = ys(yA, yB, 1.0).map((y) => [[x0, y, H(x0, y)], [cF(y) - RW - 0.2, y, H(cF(y) - RW - 0.2, y)]]); sheet(o, rows, 'grass', 0.02);
      cwall([x0, yA], [x0, yB], hW(x0, yA) - 0.05, hW(x0, yB) + 0.16, 0.15, '#cfcbc2', false); cwall([x0, yA], [cF(yA) - RW - 0.2, yA], hW(x0, yA) - 0.05, hW(x0, yA) + 0.16, 0.15, '#cfcbc2', false); cwall([x0, yB], [cF(yB) - RW - 0.2, yB], hW(x0, yB) - 0.05, hW(x0, yB) + 0.16, 0.15, '#cfcbc2', false);
      for (let y = yA + 0.4; y < yB - 0.4; y += 2.0) { const yy = Math.min(yB - 0.4, y + 2.0), xm = (x0 + cF(y) - RW) / 2; I(kit); hedgeBox(kit, x0 + 0.6, cF(y) - RW - 0.8, hW(xm, y) + 0.15, hW(xm, y) + 0.95, -yy, -y, 'box', { ends: [y === yA + 0.4, yy >= yB - 0.4] }); }
      col.addPolygon(boxPolyRot((x0 + cF(-79.4) - RW) / 2, 79.4, (cF(-79.4) - RW - x0) / 2, 9.85, 0), 1.2, null, [hW(-664, -79.4) - 0.5, hW(-664, -79.4) + 1.2]);
      for (const [y, r] of [[-71.2, Math.PI / 2], [-76.2, Math.PI / 2], [-83.7, Math.PI / 2], [-86.2, Math.PI / 2]]) car(-669.6, y, r); }
    // verso il condominio dietro: la fascia d'erba con la siepe bassa, il marciapiede, la fila di stalli con le aiuole tonde
    { const H = (x, y) => hW(x, y);
      sheet(o, ys(-93.0, -58.0, 1.0).map((y) => [[-713.8, y, H(-713.8, y) + 0.15], [-707.2, y, H(-707.2, y) + 0.15]]), 'grass', 0.02);
      sheet(o, ys(-93.0, -58.0, 1.0).map((y) => [[-707.2, y, H(-707.2, y) + 0.15], [-704.4, y, H(-704.4, y) + 0.15]]), 'concrete', 0.0, '#c2beb4');
      for (let y = -93.0; y < -58.5; y += 1.0) cwall([-704.4, y], [-704.4, y + 1.0], H(-704.4, y + 1) - 0.05, H(-704.4, y + 1) + 0.15, 0.14, '#cdc9bf', false);
      for (let y = -92.6; y < -58.4; y += 2.0) { const yy = Math.min(-58.4, y + 2.0), h0 = H(-708.6, y) + 0.15; I(kit); hedgeBox(kit, -709.7, -707.5, h0, h0 + 0.7, -yy, -y, 'box', { ends: [y === -92.6, yy >= -58.4] }); }
      for (const y of [-63.9, -71.1]) { const h0 = H(-702.2, y) + 0.15; I(kit); geo(kit, 'matte', new THREE.CylinderGeometry(1.3, 1.3, 0.35, 18), '#cfcbc2', -702.2, h0 - 0.17, -y); geo(kit, 'matte', new THREE.CylinderGeometry(1.15, 1.15, 0.02, 18), '#4a3a2c', -702.2, h0 + 0.01, -y); bush(-702.2, y, 1.6, 1.4, '#3e6a2e', 0.5, h0); col.addPolygon(boxPolyRot(-702.2, -y, 1.2, 1.2, 0), h0 + 1.0, null, [h0 - 0.5, h0 + 1.0]); }
      for (const [y, r] of [[-78.6, -Math.PI / 2], [-81.1, -Math.PI / 2], [-86.1, -Math.PI / 2]]) car(-701.9, y, r); }
    // stalli contro la testata est del palazzo
    for (let x = -698.4; x <= -689.9; x += 2.5) sline(x, x + 0.01, -58.0);
    I(kit); for (let x = -698.4; x <= -689.9; x += 2.5) kit.box('matte', '#e2e0da', x - 0.05, x + 0.05, 0.075, 0.085, 56.2, 61.2);
    for (const x of [-697.2, -694.7, -689.7]) car(x, -58.7, 0);
    for (const y of [-91.0, -72.0]) lamp(-686.2, y, hW(-686.2, y) + 0.18, Math.PI / 2);
    tree('broad', -664.0, -91.5, 8.5, 0.9, '#4e7e36', 0.62, 0.25); }

  // ---------------------------------------------------------------- palazzo a nord: parcheggio sulla via, lato su via Martiri delle Foibe, lato ovest
  { const xW = (y) => cF(y) - RW;                                                                                        // ciglio ovest di via Martiri delle Foibe
    ground([[-733.0, -29.0], [-682.4, -28.4], [xW(-28.0), -28.0], [xW(-14.0), -14.0], [-733.0, -14.6]], 'concrete', 0.065);
    ground([[-682.4, -28.4], [xW(-28.0), -28.0], [xW(-55.5), -55.5], [-682.4, -55.2]], 'asphalt', 0.07);
    ground([[-739.0, -29.0], [-731.0, -29.0], [-731.0, -56.0], [-739.0, -56.0]], 'asphalt', 0.07);
    sheet(o, ys(-762, -733, 1).map((x) => { const y = -26.0 + (x + 762) * (0.6 / 29); return [[x, y - 2.75, 0], [x, y + 2.75, 0]]; }), 'asphalt', 0.088); // tratto di strada a ovest del parcheggio
    // aiuole con la siepe fiorita e gli armadi dei contatori davanti al fronte nord, il marciapiede, gli stalli
    I(kit); const gaps = [[-686.0, -684.0], [-698.3, -695.5], [-703.6, -701.4], [-709.3, -707.0], [-718.0, -715.0], [-728.0, -726.5]];
    for (let x = -731.0; x < -682.6; x += 1.0) { if (gaps.some(([a, b]) => x + 1 > a && x < b)) continue; const y = -28.3 - (x + 682.7) * 0.0124;
      kit.box('matte', '#c9c5bb', x, x + 1.0, 0, 0.3, -y - 2.2, -y + 0.05); hedgeBox(kit, x + 0.02, x + 0.98, 0.3, 1.0, -y - 2.05, -y - 0.15, (x * 7) % 3 < 1 ? 'photinia' : 'laurel', { ends: [false, false] }); }
    for (const x of [-726.0, -712.0, -692.0]) { const y = -28.3 - (x + 682.7) * 0.0124; kit.box('matte', '#4a4e52', x - 1.2, x + 1.2, 0.0, 1.35, -y - 2.8, -y - 2.2); kit.box('matte', '#5a5e62', x - 1.25, x + 1.25, 1.35, 1.42, -y - 2.85, -y - 2.15); col.addPolygon(boxPolyRot(x, -y - 2.5, 1.25, 0.35, 0), 1.4); }
    kit.box('matte', '#bdb9af', -731.0, -682.6, 0.065, 0.16, 24.5, 26.1);                                                     // marciapiede
    for (let x = -729.5; x < -684; x += 2.5) kit.box('matte', '#e6e4dc', x - 0.06, x + 0.06, 0.075, 0.085, 19.5, 24.5);
    kit.box('matte', '#d8b02a', -705.5, -703.0, 0.075, 0.085, 19.5, 24.5); // stallo giallo (disabili)
    for (const [x, y, r] of [[-714.7, -22.0, 0], [-712.2, -22.0, 0], [-697.2, -22.0, Math.PI], [-688.5, -22.0, 0]]) car(x, y, r, 0);
    o.pole?.(-704.3, -25.6, 0, 1, ['parking'], 2.0); o.pole?.(-700.8, -25.6, 0, 1, ['pedestrian'], 2.0);
    for (const x of [-716.5, -703.8, -690.0]) lamp(x, -25.3, 0, -Math.PI / 2);
    // lato est: siepe bassa lungo la via, stalli contro il fianco del palazzo
    for (let y = -55.0; y < -29; y += 2.0) { kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(2, cF(y + 2) - cF(y))).setPosition(xW(y) - 1.4, 0, -y); hedgeBox(kit, 0, 2.02, 0, 0.9, -0.7, 0.7, (y * 3) % 2 < 1 ? 'laurel' : 'box', { ends: [y === -55.0, y + 2 > -29] }); I(kit); }
    for (let y = -53.0; y < -30; y += 2.5) kit.box('matte', '#e6e4dc', -682.2, -677.4, 0.075, 0.085, -y - 0.06, -y + 0.06);
    for (const [y, r] of [[-49.2, Math.PI / 2], [-41.7, Math.PI / 2], [-34.2, -Math.PI / 2]]) car(-679.8, y, r, 0);
    lamp(xW(-42) - 2.6, -42.0, 0, 0);
    // lato ovest: fila di stalli contro il fianco
    for (let y = -55.0; y < -30; y += 2.5) kit.box('matte', '#e6e4dc', -736.0, -731.2, 0.075, 0.085, -y - 0.06, -y + 0.06);
    for (const [y, r] of [[-51.2, -Math.PI / 2], [-46.2, Math.PI / 2], [-36.2, -Math.PI / 2]]) car(-733.6, y, r, 0); }

  // ---------------------------------------------------------------- capannone a shed: piazzale coi rottami, recinzione su via Pio X
  { const PIO = (y, off = 4.3) => { const ux = -0.35538, uy = 0.93469, nx = -0.93469, ny = -0.35538, t = (y + 144.9 - ny * off) / uy; return [-545.2 + ux * t + nx * off, y]; };
    ground([[-638.9, -77.5], [-636.7, -88.0], [-612.5, -88.0], [-612.5, -104.0], PIO(-104.0), PIO(-60.0), [-588.4, -65.3], [-620.9, -78.0], [-625.7, -65.8]], 'concrete', 0.064);
    // recinzione: muretto, sbarre zincate, la rete arancione dietro nel tratto del cantiere; il cancello scorrevole
    const F0 = PIO(-146.5), F1 = PIO(-93.0), F2 = PIO(-87.0), F3 = PIO(-55.0);
    for (const [A, B, orangeNet] of [[F0, PIO(-112.0), false], [PIO(-112.0), F1, true], [F2, F3, true]]) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', '#bdb9ae', 0, L, 0, 0.45, -0.12, 0.12); kit.box('matte', '#c8c4b8', -0.02, L + 0.02, 0.45, 0.5, -0.15, 0.15);
      for (let x = 0.06; x < L; x += 0.12) kit.box('metal', GAL, x - 0.012, x + 0.012, 0.5, 1.75, -0.012, 0.012);
      for (const h of [0.62, 1.68]) kit.box('metal', GAL, 0, L, h - 0.02, h + 0.02, -0.02, 0.02);
      for (let x = 0; x <= L; x += 2.5) kit.box('metal', '#8a9094', x - 0.04, x + 0.04, 0.45, 1.85, -0.04, 0.04);
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.15, a), 1.8);
      if (orangeNet) { const n = [-0.93469, -0.35538], o2 = (p) => [p[0] + n[0] * 0.4, p[1] + n[1] * 0.4]; /* dentro le sbarre */ orange([o2(A), o2(B)]); } }
    { const L = Math.hypot(F2[0] - F1[0], F2[1] - F1[1]), a = ang(F1, F2); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(F1[0], 0, -F1[1]);
      for (const x of [0, L]) kit.box('matte', '#c8c4b8', x - 0.22, x + 0.22, 0, 2.0, -0.22, 0.22);
      for (let x = 0.3; x < L - 0.2; x += 0.12) kit.box('metal', GAL, x - 0.012, x + 0.012, 0.1, 1.7, -0.012, 0.012); for (const h of [0.15, 1.65]) kit.box('metal', GAL, 0.2, L - 0.2, h - 0.025, h + 0.025, -0.02, 0.02);
      I(kit); col.addPolygon(boxPolyRot((F1[0] + F2[0]) / 2, -(F1[1] + F2[1]) / 2, L / 2, 0.15, a), 1.8); }
    // cumulo di rottami e telai d'acciaio, il cassone blu, il bagno chimico, i bancali, i fari su palo
    I(kit);
    for (const [x, y, w, d, h, r] of [[-603.0, -90.0, 7.0, 4.5, 1.4, 0.3], [-596.5, -88.0, 4.0, 3.2, 1.1, -0.4], [-608.5, -86.0, 3.5, 2.6, 0.9, 0.8]]) { const g = new THREE.ConeGeometry(Math.max(w, d) / 2, h, 7); g.scale(1, 1, d / w); g.rotateY(r); geo(kit, 'matte', g, '#4a4440', x, h / 2, -y);
      col.addPolygon(boxPolyRot(x, -y, w / 2, d / 2, r), h); }
    for (let k = 0; k < 14; k++) { const x = -606 + (k * 3.7) % 11, y = -91.5 + (k * 2.3) % 6, h = 0.9 + (k % 3) * 0.3; kit.base = new THREE.Matrix4().makeRotationY(k * 0.7).setPosition(x, h, -y);
      kit.box('metal', k % 2 ? '#3a4a5a' : '#5a3a2a', -1.2, 1.2, -0.05, 0.05, -0.05, 0.05); kit.box('metal', '#4a4a4a', -0.05, 0.05, -0.8, 0.05, -0.05, 0.05); I(kit); }
    for (const [x, y, n] of [[-592.0, -96.0, 3], [-589.6, -96.0, 2], [-590.8, -93.6, 4]]) for (let k = 0; k < n; k++) { kit.box('matte', '#3a4a6a', x - 1.0, x + 1.0, k * 0.5, k * 0.5 + 0.45, -y - 0.6, -y + 0.6); }      // telai blu impilati
    kit.base = new THREE.Matrix4().makeRotationY(0.36).setPosition(-596.0, 0, 78.5); kit.box('metal', '#2a6aa8', -2.8, 2.8, 0.1, 1.5, -1.1, 1.1); kit.box('metal', '#245c94', -2.9, 2.9, 1.4, 1.55, -1.15, 1.15); I(kit); col.addPolygon(boxPolyRot(-596.0, 78.5, 2.9, 1.15, 0.36), 1.55);
    kit.base = new THREE.Matrix4().makeRotationY(0.36).setPosition(-584.8, 0, 72.5); kit.box('matte', '#2a5ab0', -0.6, 0.6, 0, 2.25, -0.6, 0.6); kit.box('matte', '#e8e8e4', -0.62, 0.62, 2.25, 2.4, -0.62, 0.62); kit.box('dark', '#1e3a7a', -0.45, 0.45, 0.1, 2.0, 0.6, 0.62); I(kit); col.addPolygon(boxPolyRot(-584.8, 72.5, 0.6, 0.6, 0.36), 2.4);
    for (const [x, y] of [[-600.5, -72.8], [-599.0, -73.4]]) for (let k = 0; k < 3; k++) kit.box('matte', '#a8875a', x - 0.6, x + 0.6, k * 0.15, k * 0.15 + 0.13, -y - 0.4, -y + 0.4);
    for (const [x, y] of [[-608.0, -95.0], [-586.0, -68.0]]) { const g = new THREE.CylinderGeometry(0.1, 0.16, 9.0, 8); geo(kit, 'metal', g, '#8a8e90', x, 4.5, -y); kit.box('metal', '#3a3c3e', x - 0.4, x + 0.4, 8.7, 9.2, -y - 0.15, -y + 0.15); col.addPolygon(boxPolyRot(x, -y, 0.18, 0.18, 0), 3); }
    for (const [x, y, h] of [[-597.0, -70.0, 0.6], [-627.0, -82.0, 0.9], [-616.0, -98.0, 0.7]]) bush(x, y, h, 0.8, '#7a8a3e', 0.6); }

  // ---------------------------------------------------------------- prato in pendenza fra la via e il cortile, transenne, rete del cantiere
  { sheet(o, ys(-149.3, -116.0, 0.5).map((y) => { const a = xe(y), b = -627.0; return [0, 0.15, 0.35, 0.6, 1].map((f) => [lerp(a, b, f), y, hE(lerp(a, b, f), y)]); }), 'meadow', 0.02);
    sheet(o, ys(-116.0, -100.6, 0.5).map((y) => { const a = xe(y), b = -634.5; return [0, 0.25, 0.5, 1].map((f) => [lerp(a, b, f), y, hE(lerp(a, b, f), y)]); }), 'meadow', 0.02);
    const E = ys(-149.3, -100.6, 1.0).map((y) => [xe(y), y]);
    for (let i = 0; i < E.length - 1; i++) { const A = E[i], B = E[i + 1]; cwall(A, B, Math.min(hF(A[1]), hF(B[1])) - 0.2, Math.max(fe(A[1]), fe(B[1])) + 0.12, 0.25, '#b3afa5'); }
    barrier(E.filter(([, y]) => y <= -118.5).map(([x, y]) => [x + 0.12, y, fe(y) + 0.16]));
    for (const [x, y, h, w] of [[-634.0, -140.0, 0.6, 0.7], [-638.5, -128.0, 0.5, 0.6], [-631.0, -125.0, 0.7, 0.8], [-636.0, -120.5, 0.9, 0.9], [-640.5, -110.0, 1.4, 1.1], [-637.5, -104.0, 1.6, 1.2]]) bush(x, y, h, w, '#7a8a3e', 0.6);
    orange([[xe(-117.0) + 0.8, -117.0], [-627.2, -117.0], [-612.5, -117.0], [-612.5, -104.5]]);
    orange([[xe(-117.0) + 0.8, -117.0], [xe(-110) + 1.2, -110.0], [xe(-105.6) + 0.5, -105.6]]);
    // muro intonacato e macchiato che prosegue verso sud il muro in blocchi, lungo il marciapiede
    { const A = [xe(-100.7) + 0.15, -100.7], B = [xe(-105.6) + 0.15, -105.6]; cwall(A, B, hF(-105.6) - 0.2, 3.2, 0.3, '#cbc4b4');
      const a = ang(A, B), L = Math.hypot(B[0] - A[0], B[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
      for (const [x0, w, y0, h, c] of [[0.6, 1.2, 0.2, 1.6, '#a9a394'], [2.1, 0.8, 1.2, 1.4, '#b8b2a2'], [3.3, 1.0, -0.8, 2.0, '#9e998c'], [0.2, 0.5, 2.3, 0.7, '#e2dccc']]) kit.box('matte', c, x0, Math.min(L, x0 + w), y0, y0 + h, 0.16, 0.17);
      I(kit); }
    cwall([xe(-100.7) + 0.15, -100.7], [-635.0, -100.7], -0.3, 1.0, 0.25, '#b8b2a2'); }

  // ---------------------------------------------------------------- azienda: parcheggio, cortile, tuie, aiuola, cancello
  { ground([[-627.0, -150.5], [-600.0, -151.15], [-558.5, -151.6], [-558.5, -121.5], [-614.7, -121.5], [-614.7, -148.1], [-627.0, -148.1]], 'asphalt', 0.07);
    ground([[-627.0, -148.1], [-614.7, -148.1], [-614.7, -121.5], [-558.7, -121.5], [-565.35, -104.0], [-612.5, -104.0], [-612.5, -88.0], [-636.7, -88.0], [-634.8, -97.2], [-634.5, -100.6], [-634.5, -116.0], [-627.0, -116.0]], 'concrete', 0.065);
    // stalli davanti al corpo a lesene e lungo le tuie
    I(kit); const line = (x, y0, y1) => kit.box('matte', '#e8e8e2', x - 0.06, x + 0.06, 0.075, 0.085, -y1, -y0), line2 = (y) => kit.box('matte', '#e8e8e2', -577.6, -572.6, 0.075, 0.085, -y - 0.06, -y + 0.06); // stalli lungo il fianco est
    for (let x = -593.4; x < -559; x += 2.5) line(x, -141.1, -136.1);
    for (let x = -589.0; x < -559; x += 2.5) line(x, -147.3, -142.5);
    kit.box('matte', '#e8e8e2', -593.4, -560.0, 0.075, 0.085, 141.0, 141.12);
    for (let y = -134.0; y < -122; y += 2.5) line2(y);
    for (const [x, y, r] of [[-580.6, -138.6, 0], [-575.6, -144.9, Math.PI], [-585.6, -138.6, 0], [-563.1, -138.6, 0], [-575.1, -130.0, Math.PI / 2]]) car(x, y, r, 0);
    // fioriera delle tuie: cordolo di cemento, ghiaia bianca, tuie a cono
    I(kit); kit.box('matte', '#c8c4ba', -596.1, -559.0, 0, 0.28, 147.2, 148.4); kit.box('matte', '#ddd8cc', -596.0, -559.1, 0.28, 0.31, 147.3, 148.3);
    col.addPolygon(boxPolyRot(-577.55, 147.8, 18.55, 0.6, 0), 0.3);
    for (let x = -595.4; x < -559.2; x += 1.27) addTree('pine', x, 147.8, 1.25 + ((x * 7.3) % 1 + 1) % 1 * 0.2, { w: 0.42, tint: leafTint('#2e5a26', 0.5), y: 0.3 });
    o.pole?.(-591.5, -147.8, 0, -1, ['pedestrian'], 2.2);
    // aiuola rialzata davanti all'ala ovest: muretto grigio, bossi, fotinia rossa, alloro grande vicino alla scalinata
    kit.box('matte', '#9a9ea3', -614.6, -600.9, -0.05, 0.45, 141.35, 141.6); kit.box('matte', '#9a9ea3', -614.6, -614.35, -0.05, 0.45, 138.7, 141.6); kit.box('matte', '#5a4a38', -614.35, -600.9, 0.38, 0.42, 138.7, 141.35);
    col.addPolygon(boxPolyRot(-607.75, 140.15, 6.85, 1.45, 0), 0.5);
    for (const [x0, x1, h, k] of [[-614.2, -612.9, 1.05, 'box'], [-609.3, -608.3, 0.8, 'box'], [-607.9, -606.6, 0.95, 'box']]) { I(kit); hedgeBox(kit, x0, x1, 0.4, 0.4 + h, 139.0, 141.2, k, { ends: [true, true] }); }
    bush(-611.7, -140.0, 1.45, 1.0, '#8a2a24', 0.5, 0.4); bush(-605.2, -140.0, 1.4, 1.2, '#3e6e2e', 0.55, 0.4); bush(-603.4, -140.2, 1.6, 1.3, '#4a7a34', 0.55, 0.4);
    { I(kit); hedgeBox(kit, -602.6, -600.95, 0.4, 2.7, 139.0, 141.3, 'laurel', { ends: [true, true] }); }
    // palma nel vaso grigio e il cestino bianco accanto alla spalletta
    kit.box('matte', '#8e9398', -593.3, -591.8, 0, 0.9, 138.0, 139.6); kit.box('matte', '#4a3a2c', -593.2, -591.9, 0.86, 0.9, 138.1, 139.5); col.addPolygon(boxPolyRot(-592.55, 138.8, 0.75, 0.8, 0), 0.9);
    addTree('palm', -592.55, 138.8, 3.6, { tint: leafTint('#5d7d35', 0.66), y: 0.9 });
    { const g = new THREE.CylinderGeometry(0.22, 0.2, 0.85, 14); I(kit); geo(kit, 'matte', g, '#f0f0ec', -592.2, 0.43, 140.6); kit.box('matte', '#d8d8d4', -592.25, -592.15, 0.86, 1.0, 140.5, 140.7); }
    // cancello scorrevole zincato a sbarre col bordo ad arco, fra i pilastri
    { I(kit); for (const x of [-626.6, -621.0, -615.4]) { kit.box('metal', '#9aa0a4', x - 0.09, x + 0.09, 0, 2.0, 148.0, 148.2); kit.box('metal', '#8a9094', x - 0.11, x + 0.11, 2.0, 2.05, 147.98, 148.22); }
      for (const [a, b] of [[-626.5, -621.1], [-620.9, -615.5]]) { const L = b - a, top = (x) => 1.45 + 0.32 * Math.sin(Math.PI * (x - a) / L);
        for (let x = a + 0.06; x < b - 0.03; x += 0.12) kit.box('metal', GAL, x - 0.012, x + 0.012, 0.1, top(x), 148.08, 148.12);
        for (const y of [0.12, 1.25]) kit.box('metal', GAL, a, b, y - 0.025, y + 0.025, 148.06, 148.14);
        for (let k = 0; k < 10; k++) { const x0 = a + L * k / 10, x1 = a + L * (k + 1) / 10; tube(kit, [x0, top(x0), 148.1], [x1, top(x1), 148.1], 0.025, GAL); } }
      kit.box('metal', '#7a7e80', -627.5, -615.4, 0.0, 0.05, 148.06, 148.14); col.addPolygon(boxPolyRot(-621.0, 148.1, 5.6, 0.1, 0), 2.0); }
    // recinzione a sbarre zincate fra il prato e il cortile
    { I(kit); for (let y = -148.0; y < -118.6; y += 0.13) kit.box('metal', GAL, -627.02, -626.98, 0.05, 1.15, -y - 0.012, -y + 0.012);
      for (const h of [0.15, 1.1]) kit.box('metal', GAL, -627.03, -626.97, h - 0.02, h + 0.02, 118.5, 148.0); for (let y = -148.0; y < -118.5; y += 2.5) kit.box('metal', '#8a9094', -627.06, -626.94, 0, 1.25, -y - 0.04, -y + 0.04);
      col.addPolygon(boxPolyRot(-627.0, 133.25, 0.06, 14.75, 0), 1.2); }
    prail([[xe(-120.0) + 0.4, -120.0, fe(-120.0)], [-627.0, -120.0, 0]], 1.1, GAL); // ringhiera zincata bassa in fondo al prato
    // recinzione zincata e cartellone generico a est del parcheggio
    board(-556.0, -141.0, 0.3, -0.95, 5.2, 1.3, 1.9, 'CICLI  BICI', { bg: '#f4f2ee', fg: '#1d3f9a', font: 'bold italic 96px Arial' }, '#8a8e92');
    // cortile della casa ocra: bancali, un cassone, sacchi da cantiere
    I(kit); for (const [x, y, n] of [[-618.0, -112.0, 4], [-616.6, -110.4, 2]]) for (let k = 0; k < n; k++) { kit.box('matte', '#a8875a', x - 0.6, x + 0.6, k * 0.15, k * 0.15 + 0.13, -y - 0.4, -y + 0.4); }
    kit.box('matte', '#3a6a9a', -620.6, -617.0, 0, 1.3, 103.6, 105.6); kit.box('matte', '#2e5a86', -620.7, -616.9, 1.25, 1.35, 103.5, 105.7); col.addPolygon(boxPolyRot(-618.8, 104.6, 1.8, 1.0, 0), 1.35);
    for (const [x, y] of [[-623.0, -108.5], [-622.0, -107.2]]) { kit.box('matte', '#f0f0ea', x - 0.45, x + 0.45, 0, 0.8, -y - 0.45, -y + 0.45); }
    tree('broad', -611.0, -95.0, 8.0, 0.9, '#5a8a3a', 0.6, 0.25); bush(-614.0, -100.0, 1.4, 1.0, '#6a8a3a'); }

  function prail(pts, h = 1.0, c = '#a8acae', r = 0.024) { I(kit);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, ah] = pts[i], [bx, by, bh] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 1.6));
      for (const f of [0.5, 1.0]) tube(kit, [ax, ah + h * f, -ay], [bx, bh + h * f, -by], r, c);
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, hh = ah + (bh - ah) * k / n; tube(kit, [x, hh, -y], [x, hh + h, -y], r + 0.006, c); }
      col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.06, ang([ax, ay], [bx, by])), Math.max(ah, bh) + h, null, [Math.min(ah, bh) - 0.5, Math.max(ah, bh) + h]); } }
}
