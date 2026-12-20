// Via Dante, lato ovest oltre la casa d'angolo di via Kennedy: il parcheggio di calcestruzzo e il complesso a U delle
// palazzine gialle con la farmacia (blocco nord, ala ovest, blocco sud attorno alla corte di autobloccanti rosa), la corsia
// di cubetti verso la corte, la rampa verde del garage interrato, la villa crema degli appartamenti col giardino.
// Rilievo: pianta OSM, ortofoto e Street View (aprile 2025, punti f00-f10 su via Dante), solo come riferimento.
//  - blocco nord: testata est a due piani sul parcheggio col timpano, la fascia di mattoni al centro e l'oculo, i negozi
//    (computer, ingresso vetrato con la pensilina bianca, informatica), il sagrato di autobloccanti coi paracarri; il resto
//    a tre piani con le persiane verdi e i balconi a parapetto pieno
//  - ala ovest: avancorpo di mattoni col frontone e l'oculo, logge, tenda a righe, siepi basse, tanti comignoli
//  - blocco sud: testata est a due piani (mattoni a sinistra, oculo, loggia con la tenda, manifesti in vetrina, farmacia con
//    l'insegna verde e la croce)
//  - villa: intonaco crema, cantonali bianchi a bugne, zoccolo di pietra, finestre ad arco con gli scuri verdi, serliana
//    con la balaustra a colonnine panciute, portone verde col tondo, scalinata, ringhiera grigia a riccioli
//  - rampa: fondo verde, parapetti di cemento, portone sezionale in fondo; corsia: cubetti grigi, divieto "escluso residenti"
// Scritte generiche, nessun marchio.
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, gate, hedgeLine, pipe, ac, surface, sheet, rail, balcony, lampW } from './casekit.js';
import { frame, fac, span, wn_, fr_, sdoor, chain, sm, inPoly } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, wd, plain, recollide, archRing, balustrade } from './dantesud.js';
import { addGroundHole, addGroundLayer } from './underpass.js';

export const FM = { NB: 367670191, SB: 367670242, WW: 367670272, VL: 367675183 };
const HGT = { NB: 9.0, SB: 9.0, WW: 8.9, VL: 7.6 };
for (const [k, id] of Object.entries(FM)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- terne
const NBF = frame([-80.7, -410.1], 0.183), SBF = frame([-72.5, -452.3], 0.183), WWF = frame([-76.6, -439.6], 0.183);
const VF = frame([-4.4, -437.2], 0.188);   // villa: u verso la via (est), v verso nord; il filo di via Dante è a u ≈ 20.8
const PF = frame([-30.1, -380.4], 0.173);  // parcheggio: u lungo il muretto nord, v verso nord (dentro il parcheggio v < 0)
const UFW = 20.8;                          // filo del marciapiede nella terna della villa

// ---------------------------------------------------------------- via Dante: asse e filo (come in dantenord.js, prolungato)
const DP = [[-1.9, -334.4], [6.3, -369.7], [13.6, -397.4], [17.9, -413.8], [25.0, -446.4]];
const seg = (y) => { for (let i = 0; i < DP.length - 1; i++) if (y <= DP[i][1] + 1e-6 && y >= DP[i + 1][1] - 1e-6) return i; return y > DP[0][1] ? 0 : DP.length - 2; };
const dirAt = (y) => { const i = seg(y), [a, b] = [DP[i], DP[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const rd = (y, off = 0) => { const i = seg(y), [a, b] = [DP[i], DP[i + 1]], t = (y - a[1]) / (b[1] - a[1]), [ux, uy] = dirAt(y); return [a[0] + (b[0] - a[0]) * t + uy * off, a[1] + (b[1] - a[1]) * t - ux * off]; };
const FW = 5.15;

// ---------------------------------------------------------------- rampa del garage interrato (terna della villa)
// asse: tratto piano lungo il fianco nord della villa (prato sintetico verde), poi scende curvando verso il blocco sud
const RCL = [[13.0, 16.4], [3.0, 16.4], [-0.5, 16.3], [-4.8, 15.6], [-10.0, 14.3], [-14.9, 12.5], [-18.9, 10.1], [-22.4, 7.1]].map(([u, v]) => VF.p(u, v));
const RCH = chain(RCL), RS0 = 10.0, RDEPTH = 2.9, RHW = 1.45, RWT = 0.25; // inizio discesa, profondità in fondo, mezza larghezza, muri
const rampY = (s) => (s <= RS0 ? 0 : -RDEPTH * sm((s - RS0) / (RCH.L - RS0)));
const rOff = (s, l) => { const q = RCH.at(Math.min(s, RCH.L - 1e-3)); return [q.x + q.nx * l, q.y + q.ny * l]; }; // l > 0: a sinistra (sud)
const rampPoly = (l0, l1, s0 = RS0, s1 = RCH.L) => { const A = [], B = []; for (let s = s0; s <= s1 + 1e-6; s += 0.5) { A.push(rOff(s, l0)); B.push(rOff(s, l1)); } return [...A, ...B.reverse()]; };

// ---------------------------------------------------------------- correzione della mappa (prima delle vie e del terreno)
export function prepareFarmacia(map) {
  const near = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) < 0.6;
  for (const a of map.areas) if ((a.k === 'parking' && near(a.poly[0], -28.7, -386)) || (a.k === 'plaza' && near(a.poly[0], -35.7, -406.7))) a.k = 'farmaciaLotto'; // le disegna il lotto
  for (const r of map.roads) if (r.t === 'service' && (near(r.pts[0], 13.6, -397.4) || near(r.pts[0], -0.2, -400.7) || near(r.pts[0], 17.9, -413.8))) r.sunk = true;
  const hole = rampPoly(-RHW - RWT, RHW + RWT, RS0 - 0.2, RCH.L + 0.3);
  addGroundHole(hole);
  addGroundLayer((x, z) => {
    const y = -z; if (x < -32 || x > 6 || y < -440 || y > -418) return null;
    const p = RCH.proj(x, y); if (p.s <= RS0 || p.s >= RCH.L + 0.3 || Math.abs(p.l) > RHW + RWT) return null;
    return Math.abs(p.l) > RHW ? 0 : rampY(p.s); // sui muri: quota del cortile (il parapetto blocca)
  });
}

// ---------------------------------------------------------------- aiuti di facciata
const OC = '#e4c16c', OCs = '#c9a658', GS = '#4f7552', WF = '#f4f1ea', SILL = '#efe9dc', ROOF = '#b0603f', FASC = '#f2ede2', GUT = '#8a6446', STONE = '#f1efe8';
const FL = [0, 2.9, 5.75];                 // piani delle palazzine
// finestra con le persiane verdi (chiuse o aperte contro il muro)
const gw = (kit, x, y, closed = true, w = 1.0, h = 1.4) => wd(kit, x, y, w, h, GS, closed, { frame: WF, sill: SILL });
// portafinestra con le persiane aperte
const gfr = (kit, x, y, w = 1.1, h = 2.3) => fr_(kit, x, y, w, h, { frame: WF, glass: '#2a3036', shut: { type: 'wood', col: GS }, sill: SILL });
// balcone a sbalzo col parapetto pieno intonacato (giallo) e la portafinestra
function pbal(kit, x0, x1, fl, d = 1.2, door = [(x0 + x1) / 2]) {
  for (const x of door) gfr(kit, x, fl + 0.02);
  balcony(kit, x0, x1, fl + 0.02, d, { parapet: OC, h: 1.0, slab: FASC });
  kit.box('matte', FASC, x0 - 0.02, x1 + 0.02, fl + 1.0, fl + 1.07, d - 0.14, d + 0.02); // copertina
}
// loggia (fondo in ombra, guance, architrave) col parapetto pieno a filo
function loggia(kit, x0, x1, fl, h = 2.75, o = {}) {
  kit.box('matte', o.back ?? shade(OC, 0.7), x0, x1, fl, fl + h, 0, 0.012);
  for (const x of o.doors ?? [(x0 + x1) / 2]) fr_(kit, x, fl + 0.02, 1.1, 2.3, { frame: WF, glass: '#2a3036', shut: { type: 'wood', col: GS }, sill: SILL, recess: -0.045 });
  for (const x of [x0 - 0.3, x1]) kit.box(o.mat ?? 'plaster', o.col ?? OC, x, x + 0.3, fl, fl + h + 0.3, 0, 0.32);
  kit.box(o.mat ?? 'plaster', o.col ?? OC, x0 - 0.3, x1 + 0.3, fl + h, fl + h + 0.3, 0, 0.32);
  kit.box('plaster', o.par ?? OC, x0, x1, fl - 0.15, fl + 1.0, 0.18, 0.32); kit.box('matte', FASC, x0, x1, fl + 1.0, fl + 1.06, 0.14, 0.34);
  if (o.awning) awn(kit, x0 + 0.05, x1 - 0.05, fl + h - 0.05, 0.9);
}
// tenda da sole a righe bianche e verdi a bracci (terna di facciata)
export function awn(kit, x0, x1, y, d, c1 = '#f2efe6', c2 = '#5a8a6a') {
  const drop = 0.55, L = Math.hypot(d, drop);
  for (let x = x0, k = 0; x < x1 - 0.01; x += 0.2, k++) { const xb = Math.min(x1, x + 0.2), g = new THREE.BoxGeometry(xb - x, 0.02, L); g.rotateX(Math.atan2(drop, d)); geo(kit, 'matte', g, k % 2 ? c2 : c1, (x + xb) / 2, y - drop / 2, d / 2 + 0.3); }
  kit.box('matte', c1, x0, x1, y - drop - 0.22, y - drop, d + 0.29, d + 0.31); kit.box('metal', '#9a9c9e', x0, x1, y - 0.05, y + 0.06, 0.3, 0.42);
}
// finestra ad arco a tutto sesto con la cornice di pietra bianca, gli scuri verdi chiusi, il davanzale e la chiave
function archWin(kit, x, y, w, h, o = {}) {
  const r = w / 2, hr = h - r, S = o.sur ?? STONE, sw = 0.13, G = o.shut ?? '#2f4a3a';
  kit.box('dark', '#1d2226', x - r, x + r, y, y + hr, 0.0, 0.012);
  geo(kit, 'dark', new THREE.CircleGeometry(r, 16, 0, Math.PI), '#1d2226', x, y + hr, 0.012);
  if (o.glass) { // vetro con la tenda chiara dietro
    kit.box('glass', o.glass, x - r + 0.07, x + r - 0.07, y + 0.07, y + hr, 0.014, 0.02);
    geo(kit, 'glass', new THREE.CircleGeometry(r - 0.07, 16, 0, Math.PI), o.glass, x, y + hr, 0.02);
    kit.box('matte', WF, x - 0.03, x + 0.03, y, y + h - 0.05, 0.014, 0.03); kit.box('matte', WF, x - r, x + r, y + hr - 0.03, y + hr + 0.03, 0.014, 0.03);
  } else {
    kit.box('matte', G, x - r + 0.03, x + r - 0.03, y + 0.03, y + hr, 0.012, 0.04);
    geo(kit, 'matte', new THREE.CircleGeometry(r - 0.03, 16, 0, Math.PI), G, x, y + hr, 0.041);
    for (let yy = y + 0.12; yy < y + hr - 0.04; yy += 0.09) kit.box('matte', shade(G, 0.78), x - r + 0.08, x + r - 0.08, yy - 0.012, yy, 0.04, 0.048); // stecche
    kit.box('matte', shade(G, 0.7), x - 0.012, x + 0.012, y + 0.03, y + h - 0.05, 0.04, 0.052); // battuta
  }
  if (!o.door) { kit.box('matte', S, x - r - 0.06, x + r + 0.06, y - 0.12, y - 0.0, 0, 0.11); kit.box('matte', S, x - r - 0.12, x + r + 0.12, y - 0.19, y - 0.12, 0, 0.13); }
  for (const sx of [-1, 1]) kit.box('matte', S, x + sx * r - (sx > 0 ? 0 : sw), x + sx * r + (sx > 0 ? sw : 0), y, y + hr, 0, 0.05);
  archRing(kit, x, y + hr, r, sw, S, 0, 0.05);
  kit.box('matte', S, x - 0.09, x + 0.09, y + h - 0.02, y + h + 0.17, 0, 0.07); // chiave
}
// finestra rettangolare con la cornice di pietra e gli scuri chiusi (villa)
const vwin = (kit, x, y, w = 0.9, h = 1.7, o = {}) => wd(kit, x, y, w, h, '#2f4a3a', o.open ? false : true, { frame: WF, sill: STONE, surround: { col: STONE, w: 0.13 }, ...o });
// cantonale a bugne alternate (terna di facciata, spigolo in x0 verso dentro di dir)
function quoins(kit, x0, dir, y0, y1, col = STONE) {
  for (let y = y0, k = 0; y < y1 - 0.05; y += 0.34, k++) { const w = k % 2 ? 0.32 : 0.52, a = x0, b = x0 + dir * w; kit.box('matte', k % 2 ? col : shade(col, 0.97), Math.min(a, b), Math.max(a, b), y + 0.02, Math.min(y1, y + 0.32), 0, 0.045); }
}
// oculo: anello bianco e vetro scuro
export function oculus(kit, x, y, r, col = '#f2efe6') {
  const s = new THREE.Shape(); s.absarc(0, 0, r + 0.12, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, r, 0, Math.PI * 2, true); s.holes.push(h);
  geo(kit, 'matte', new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 20 }), col, x, y, 0);
  geo(kit, 'matte', new THREE.CircleGeometry(r, 20), '#d8c9a0', x, y, 0.015); geo(kit, 'glass', new THREE.CircleGeometry(r * 0.8, 20), '#3a4450', x, y, 0.02);
}
// timpano: triangolo (o fascia del triangolo fra xa e xb) sopra la gronda, colmo in xc a yr (terna di facciata)
export function gableFill(kit, mat, col, xa, xb, ye, xc, yr, half, z = 0.04) {
  const yAt = (x) => yr - Math.abs(x - xc) * (yr - ye) / half - 0.06, s = new THREE.Shape();
  s.moveTo(xa, ye); s.lineTo(xb, ye); s.lineTo(xb, yAt(xb)); if (xa < xc && xb > xc) s.lineTo(xc, yr - 0.06); s.lineTo(xa, yAt(xa)); s.closePath();
  geo(kit, mat, new THREE.ExtrudeGeometry(s, { depth: z, bevelEnabled: false }), col, 0, 0, 0);
}
// vetrina con telaio metallico e montanti
export function storefront(kit, p, q, y0, y1, fcol, o = {}) {
  kit.box('glass', o.glass ?? '#3a464c', p, q, y0, y1, 0.015, 0.025);
  for (const x of [p - 0.07, q]) kit.box('metal', fcol, x, x + 0.07, y0 - 0.07, y1 + 0.07, 0, 0.05);
  kit.box('metal', fcol, p, q, y0 - 0.07, y0, 0, 0.05); kit.box('metal', fcol, p, q, y1, y1 + 0.07, 0, 0.05);
  const n = o.n ?? Math.max(1, Math.round((q - p) / 1.3)); for (let k = 1; k < n; k++) { const x = p + (q - p) * k / n; kit.box('metal', fcol, x - 0.03, x + 0.03, y0, y1, 0.015, 0.045); }
  if (o.transom) kit.box('metal', fcol, p, q, o.transom - 0.03, o.transom + 0.03, 0.015, 0.045);
  kit.box('matte', '#bdb8ae', p - 0.12, q + 0.12, 0, Math.max(0.02, y0 - 0.07), 0, 0.12); // zoccolo
}
// porta vetrata a due ante
export function glassDoor(kit, x, y, w, h, fcol) { storefront(kit, x - w / 2, x + w / 2, y + 0.05, y + h, fcol, { n: 2 }); kit.box('metal', '#c8ccd0', x - 0.12, x - 0.08, y + 0.9, y + 1.5, 0.03, 0.08); kit.box('metal', '#c8ccd0', x + 0.08, x + 0.12, y + 0.9, y + 1.5, 0.03, 0.08); }
// paracarro di cemento grigio
export function bollard(kit, x, y) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.1, 0.12, 0.62, 10); g.translate(0, 0.31, 0); kit.add('matte', g, '#a8a6a0'); const c = new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); c.translate(0, 0.62, 0); kit.add('matte', c, '#a8a6a0'); kit.box('dark', '#3a3a3a', -0.115, 0.115, 0.44, 0.5, -0.115, 0.115); I(kit); }
// lampione a due bracci del parcheggio
function lamp2(kit, x, y, a = 0) {
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.065, 0.11, 7.6, 8); p.translate(0, 3.8, 0); kit.add('metal', p, '#6a6e72');
  for (const s of [-1, 1]) { kit.box('metal', '#6a6e72', Math.min(0, s * 0.75), Math.max(0, s * 0.75), 7.52, 7.6, -0.03, 0.03); const h = new THREE.CylinderGeometry(0.26, 0.2, 0.12, 12); h.translate(s * 0.85, 7.6, 0); kit.add('metal', h, '#4a4e52'); const gl = new THREE.CylinderGeometry(0.19, 0.19, 0.02, 12); gl.translate(s * 0.85, 7.53, 0); kit.add('glass', gl, '#eef0e6'); }
  kit.box('metal', '#5a5e62', -0.13, 0.13, 0, 0.5, -0.13, 0.13); I(kit);
}
// cartello stradale tondo su palo (terna orientata verso fx, fy in dati)
export function signPole(kit, x, y, fx, fy, items, h = 2.0) {
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(fx, -fy)).setPosition(x, 0, -y);
  const p = new THREE.CylinderGeometry(0.03, 0.03, h + items.length * 0.66, 6); p.translate(0, (h + items.length * 0.66) / 2, -0.05); kit.add('metal', p, '#9aa0a4');
  items.forEach((k, i) => {
    const yc = h + i * 0.66 + 0.33, disc = (c, r, z) => { const g = new THREE.CylinderGeometry(r, r, 0.012, 24); g.rotateX(Math.PI / 2); geo(kit, 'matte', g, c, 0, yc, z); };
    if (k === 'noEntry') { disc('#c3202a', 0.3, 0.0); kit.box('matte', '#f4f2ec', -0.21, 0.21, yc - 0.055, yc + 0.055, 0.007, 0.012); disc('#8a8e90', 0.3, -0.018); }
    else if (k === 'keepRight') { disc('#2a5aa8', 0.3, 0.0); const a = new THREE.BoxGeometry(0.07, 0.36, 0.006); a.rotateZ(Math.PI / 4); geo(kit, 'matte', a, '#f4f2ec', 0.02, yc + 0.02, 0.009); const h1 = new THREE.BoxGeometry(0.07, 0.2, 0.006); geo(kit, 'matte', h1, '#f4f2ec', 0.12, yc - 0.06, 0.01); const h2 = new THREE.BoxGeometry(0.2, 0.07, 0.006); geo(kit, 'matte', h2, '#f4f2ec', 0.05, yc - 0.13, 0.01); disc('#8a8e90', 0.3, -0.018); }
    else if (k === 'noPark') { disc('#c3202a', 0.3, 0.0); disc('#2a5aa8', 0.24, 0.007); const a = new THREE.BoxGeometry(0.05, 0.5, 0.006); a.rotateZ(Math.PI / 4); geo(kit, 'matte', a, '#c3202a', 0, yc, 0.012); disc('#8a8e90', 0.3, -0.018); }
    else if (k === 'back') disc('#c9ccce', 0.3, 0.0);
    else if (k === 'stop') { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.012, 8); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / 8); geo(kit, 'matte', g, '#c3202a', 0, yc, 0); kit.box('matte', '#f4f2ec', -0.2, 0.2, yc - 0.05, yc + 0.05, 0.007, 0.012); const b = new THREE.CylinderGeometry(0.32, 0.32, 0.012, 8); b.rotateX(Math.PI / 2); b.rotateZ(Math.PI / 8); geo(kit, 'matte', b, '#8a8e90', 0, yc, -0.018); }
  });
  I(kit);
}
// recinzione grigia a riccioli (bacchette con gli archetti in cima) su muretto; fuori a destra di A→B
function loopFence(kit, col, A, B, o = {}) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = Math.atan2(B[1] - A[1], B[0] - A[0]), kh = o.kerb ?? 0.45, H = o.h ?? 0.75, c = o.col ?? '#8a8e90', y0 = o.y0 ?? 0;
  kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
  if (kh > 0) kit.box('matte', o.kc ?? '#c8c4ba', 0, L, y0, y0 + kh, -0.13, 0.13);
  const y = y0 + kh, st = 0.12;
  for (let x = 0.06; x < L - 0.03; x += st) kit.box('metal', c, x - 0.009, x + 0.009, y, y + H, -0.009, 0.009);
  for (let x = 0.06; x + st < L; x += 2 * st) { const t = new THREE.TorusGeometry(st / 2, 0.01, 4, 8, Math.PI); geo(kit, 'metal', t, c, x + st / 2, y + H, 0); }
  for (const yy of [y + 0.08, y + H - 0.03]) kit.box('metal', c, 0, L, yy - 0.015, yy + 0.015, -0.012, 0.012);
  for (let x = 0; x <= L + 0.01; x += o.post ?? 2.0) kit.box('metal', c, Math.min(x, L) - 0.03, Math.min(x, L) + 0.03, y, y + H + 0.1, -0.03, 0.03);
  I(kit);
  if (o.solid !== false) o.col2?.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.14, a), y + H);
}

// ---------------------------------------------------------------- texture (scritte generiche)
function textures(canvasTex) {
  const r = mulberry(6611);
  const labels = new Map(), label = (text, o = {}) => { const k = text + JSON.stringify(o); if (!labels.has(k)) labels.set(k, canvasTex(o.w ?? 512, 96, (g, w, h) => { g.fillStyle = o.bg ?? '#f2f0ea'; g.fillRect(0, 0, w, h); if (o.band) { g.fillStyle = o.band; g.fillRect(0, h - 14, w, 14); } g.fillStyle = o.fg ?? '#222'; g.font = o.font ?? 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 - (o.band ? 5 : 0)); if (o.sub) { g.font = '20px Arial'; g.fillText(o.sub, w / 2, h - 26); } })); return labels.get(k); };
  const poster = (c1, c2, t) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#ffffff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText(t, w / 2, 54); g.font = '18px Arial'; g.fillText('orari e servizi', w / 2, 86);
    g.beginPath(); g.arc(w * 0.72, h * 0.45, 34, 0, 7); g.fill(); g.strokeStyle = c1; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.72, h * 0.45); g.lineTo(w * 0.72, h * 0.45 - 24); g.moveTo(w * 0.72, h * 0.45); g.lineTo(w * 0.72 + 18, h * 0.45); g.stroke(); });
  const pharma = canvasTex(512, 256, (g, w, h) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#59646a'); bg.addColorStop(1, '#2c3236'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8ece8'; for (const y of [70, 130, 190]) g.fillRect(20, y, w - 40, 5);
    for (const y of [70, 130, 190]) for (let x = 26; x < w - 30; x += 18) { g.fillStyle = ['#f2f2f0', '#3a8a5a', '#d84a3a', '#4a7ab8', '#f0d050'][Math.floor(r() * 5)]; g.fillRect(x, y - 20 - r() * 10, 12, 20 + r() * 8); }
    g.fillStyle = '#f08a3a'; g.fillRect(0, h - 30, w, 30); });
  const shopIn = canvasTex(512, 256, (g, w, h) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#6a7276'); bg.addColorStop(1, '#30363a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#dfe2e4'; g.fillRect(30, 140, 200, 60); g.fillRect(280, 120, 180, 80); g.fillStyle = '#1e2226'; for (let x = 40; x < 220; x += 50) g.fillRect(x, 105, 40, 30); g.fillStyle = '#3a6aa8'; g.fillRect(300, 60, 140, 50); });
  return { label, teal: poster('#2a8a8a', '#e6eef0', 'SERVIZI'), green: poster('#3a9a6a', '#eef4ea', 'BENESSERE'), pharma, shopIn };
}

// ======================================================================== costruzione
export function buildFarmacia({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(7717);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = B.get(FM[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const hedgeAt = (A, Bq, h, d, kind, off = 0) => hedgeLine(kit, col, A, Bq, h, d, kind, off);
  const tx = textures(canvasTex);
  const sign = (M, x, y, z, w, h, text, o2) => tp(M, x, y, z, w, h, tx.label(text, o2));
  const flat = (F, u0, u1, v0, v1, y0, y1, c, mat = 'matte') => { kit.base = F.M; kit.box(mat, c, u0, u1, y0, y1, -v1, -v0); I(kit); }; // scatola allineata a una terna
  const staked = (x, y, H, c = '#6f9a48') => { tree('broad', x, y, H, 0.55, c, 0.6); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); for (const s of [-1, 1]) kit.box('matte', '#9a7a52', s * 0.32 - 0.03, s * 0.32 + 0.03, 0, 1.6, -0.03, 0.03); kit.box('matte', '#9a7a52', -0.35, 0.35, 1.3, 1.36, -0.025, 0.025); I(kit); };

  // ==================================================== BLOCCO NORD
  {
    const F = NBF, RA = F.R(0, 9.75, 0, 13.54), RM = F.R(9.75, 34.9, -0.58, 12.13), RE = F.R(34.9, 44.6, -1.7, 13.55), HE = 6.5, H3 = 8.6;
    extrude(kit, RA, 0, H3, 'plaster', OC); extrude(kit, RM, 0, H3, 'plaster', OC); extrude(kit, RE, 0, HE, 'plaster', OC);
    roof(kit, F.R(0, 34.9, -0.58, 13.54), H3 + 0.2 + 0.6 * 0.28, { ob: obF(F, 0, 35.6, -0.58, 13.54), eave: 0.6, pitch: 0.28, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    const re = roof(kit, RE, HE + 0.2 + 0.5 * 0.33, { ob: obF(F, 34.9, 44.6, -1.7, 13.55), gable: true, eave: 0.5, pitch: 0.33, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    // testata est sul parcheggio: fascia di mattoni centrale fino al colmo, oculo, due finestre quadrate, negozi
    fac(kit, RE, 1, (t, L) => {
      const xc = t(L / 2), half = L / 2 + 0.5, ye = HE + 0.2, yr = re.top - 0.05;
      const [b0, b1] = span(t, 5.1, 10.5);
      kit.box('brick', '#ffffff', b0, b1, 0, ye, 0, 0.04); gableFill(kit, 'brick', '#ffffff', b0, b1, ye, xc, yr, half);
      for (const [a, b] of [[0, 0.5], [L - 0.5, L]]) kit.box('brick', '#ffffff', ...span(t, a, b), 0, ye, 0, 0.04); // lesene d'angolo
      oculus(kit, xc, yr - 1.45, 0.42);
      for (const m of [6.6, 8.7]) { const [a, b] = span(t, m - 0.6, m + 0.6); kit.box('matte', OCs, a, b, 4.25, 5.65, 0.04, 0.06); kit.box('glass', '#2a3036', a + 0.12, b - 0.12, 4.35, 5.55, 0.06, 0.07); kit.box('matte', WF, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 4.35, 5.55, 0.06, 0.08);
        for (const x of [a - 0.12, b]) kit.box('plaster', OC, x, x + 0.12, 4.13, 5.77, 0.04, 0.3); kit.box('plaster', OC, a - 0.12, b + 0.12, 5.65, 5.77, 0.04, 0.3); kit.box('matte', SILL, a - 0.12, b + 0.12, 4.13, 4.25, 0.04, 0.34); }
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.06); // zoccolo
      // negozio col bandone beige (assistenza computer)
      { const [a, b] = span(t, 1.6, 4.5); kit.box('dark', '#2a2c2e', a, b, 0.3, 2.75, 0.04, 0.045); for (let y = 0.35; y < 2.7; y += 0.11) kit.box('matte', '#e6dcc0', a + 0.03, b - 0.03, y, y + 0.09, 0.045, 0.06); kit.box('metal', '#c8c4ba', a - 0.08, b + 0.08, 2.75, 2.95, 0.04, 0.2);
        kit.box('matte', '#f4f4f2', a, b, 3.0, 3.42, 0.04, 0.09); sign(kit.base, (a + b) / 2, 3.21, 0.095, b - a - 0.1, 0.38, 'ASSISTENZA COMPUTER', { bg: '#f4f6f8', fg: '#2a6ab0', font: 'bold 40px Arial', band: '#3a8ad0' }); }
      glassDoor(kit, t(6.7), 0.3, 1.7, 2.45, '#9aa0a4'); kit.box('matte', '#bdb8ae', ...span(t, 5.7, 7.7), 0.0, 0.3, 0, 0.6);
      { const [a, b] = span(t, 7.85, 10.6); storefront(kit, a, b, 0.4, 2.75, '#9aa0a4', { transom: 2.25 }); tp(kit.base, (a + b) / 2, 1.3, 0.03, b - a - 0.2, 1.6, tx.shopIn);
        kit.box('matte', '#f6f6f4', a - 0.25, b + 0.25, 2.95, 3.1, 0, 1.05); kit.box('matte', '#e8e8e6', a - 0.25, b + 0.25, 2.88, 2.95, 0.9, 1.05); } // pensilina bianca
      { const [a, b] = span(t, 11.3, 13.9); storefront(kit, a, b, 0.4, 2.75, '#9aa0a4', { transom: 2.3 }); tp(kit.base, (a + b) / 2, 1.35, 0.03, b - a - 0.2, 1.7, tx.shopIn);
        kit.box('matte', '#f4f4f2', a, b, 3.0, 3.42, 0.04, 0.09); sign(kit.base, (a + b) / 2, 3.21, 0.095, b - a - 0.1, 0.38, 'INFORMATICA', { bg: '#f4f6f8', fg: '#2a6ab0', band: '#3a8ad0' }); }
      pipe(kit, t(0.65), 0, HE, GUT); pipe(kit, t(L - 0.65), 0, HE, GUT); lampW(kit, t(4.95), 3.0);
    });
    chimney(kit, ...F.p(41.0, 8.6), re.top - 1.4, re.top + 0.9, { col: OC, style: 'slab', cap: '#d8d0c0' }); chimney(kit, ...F.p(41.0, 3.2), re.top - 1.4, re.top + 0.9, { col: OC, style: 'slab', cap: '#d8d0c0' });
    fac(kit, RE, 0, (t, L) => { // sud verso la corte: vetrina e porta, due finestre
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      { const [a, b] = span(t, 1.2, 5.6); storefront(kit, a, b, 0.4, 2.7, '#9aa0a4'); tp(kit.base, (a + b) / 2, 1.3, 0.03, b - a - 0.2, 1.6, tx.shopIn); }
      glassDoor(kit, t(7.4), 0.02, 1.4, 2.5, '#9aa0a4'); for (const m of [2.6, 7.2]) gw(kit, t(m), 3.9, m > 5);
    });
    fac(kit, RE, 2, (t) => { for (const m of [2.4, 7.2]) { gw(kit, t(m), 0.95, true); gw(kit, t(m), 3.9, m < 5); } });
    // tre piani: nord verso i giardini, sud sulla corte, ovest
    fac(kit, RM, 2, (t, L) => {
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      for (const m of [1.8, 4.6, 7.4, 13.2, 16.0, 21.8, 24.0]) { gw(kit, t(m), 0.95, rnd() < 0.7); }
      sdoor(kit, t(10.3), 0.02, 1.3, 2.4, '#6a4a32', { glazed: true, frame: WF }); kit.box('matte', FASC, ...span(t, 9.4, 11.2), 2.6, 2.72, 0, 0.9);
      sdoor(kit, t(19.0), 0.02, 1.3, 2.4, '#6a4a32', { glazed: true, frame: WF }); kit.box('matte', FASC, ...span(t, 18.1, 19.9), 2.6, 2.72, 0, 0.9);
      for (const f of [FL[1], FL[2]]) { for (const m of [1.8, 7.4, 10.3, 16.0, 19.0, 24.0]) gw(kit, t(m), f + 0.95, rnd() < 0.6); pbal(kit, ...span(t, 3.4, 5.8), f, 1.1); pbal(kit, ...span(t, 12.2, 14.6), f, 1.1); pbal(kit, ...span(t, 20.6, 22.8), f, 1.1); }
      for (const m of [0.2, L - 0.2]) pipe(kit, t(m), 0, H3, GUT);
    });
    fac(kit, RA, 2, (t, L) => { kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05); for (const f of FL) for (const m of [2.0, 5.0, 8.0]) gw(kit, t(m), f + 0.95, rnd() < 0.6); });
    fac(kit, RA, 3, (t, L) => { kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05); for (const f of FL) for (const m of [2.2, 5.6, 9.4, 12.0]) gw(kit, t(m), f + 0.95, rnd() < 0.6); for (const f of [FL[1], FL[2]]) loggia(kit, ...span(t, 6.6, 8.6), f); });
    fac(kit, RM, 0, (t, L) => { // sud sulla corte: ingressi con la pensilina, finestre, balconi a parapetto pieno
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      for (const m of [2.0, 4.8, 7.6, 13.6, 16.4, 21.0, 23.8]) gw(kit, t(m), 0.95, rnd() < 0.7);
      for (const m of [10.6, 18.7]) { sdoor(kit, t(m), 0.02, 1.4, 2.4, '#5a4030', { glazed: true, frame: WF }); kit.box('matte', FASC, ...span(t, m - 1.0, m + 1.0), 2.62, 2.74, 0, 1.0); lampW(kit, t(m + 1.1), 2.2); sign(kit.base, t(m - 1.05), 1.5, 0.03, 0.22, 0.32, '12', { bg: '#2a4a8a', fg: '#fff' }); }
      for (const f of [FL[1], FL[2]]) { for (const m of [2.0, 7.6, 10.6, 16.4, 18.7, 23.8]) gw(kit, t(m), f + 0.95, rnd() < 0.6); pbal(kit, ...span(t, 3.6, 6.2), f, 1.2); pbal(kit, ...span(t, 12.4, 15.0), f, 1.2); pbal(kit, ...span(t, 20.0, 22.4), f, 1.2); }
      ac(kit, t(9.2), FL[1] + 0.3);
    });
    for (const [u, v] of [[4.0, 6.8], [14.0, 2.6], [14.0, 9.6], [24.0, 2.6], [24.0, 9.6], [32.0, 6.0]]) chimney(kit, ...F.p(u, v), H3 + 0.5, H3 + 2.6, { col: OC, style: 'slab', cap: '#d8d0c0' });
    antenna(kit, ...F.p(19.0, 6.0), H3 + 1.7);
    done('NB', [RA, RM, RE]);
  }

  // ==================================================== ALA OVEST (sulla corte): avancorpo di mattoni col frontone, logge, tende
  {
    const F = WWF, R = F.R(0, 11.1, 0, 29.7), RP = F.R(11.1, 12.37, 8.08, 21.7), H3 = 8.6;
    extrude(kit, R, 0, H3, 'plaster', OC); extrude(kit, RP, 0, H3, 'plaster', OC);
    roof(kit, R, H3 + 0.2 + 0.6 * 0.28, { ob: obF(F, 0, 11.1, -6.6, 36.3, true), eave: 0.6, pitch: 0.28, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    const rp = roof(kit, F.R(5.5, 12.37, 8.08, 21.7), H3 + 0.2 + 0.5 * 0.33, { ob: obF(F, 5.5, 12.37, 8.08, 21.7), gable: true, eave: 0.5, pitch: 0.33, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    fac(kit, RP, 1, (t, L) => { // avancorpo: mattoni, logge coi parapetti gialli, tenda a righe, oculo nel frontone
      const xc = t(L / 2), ye = H3 + 0.2;
      kit.box('brick', '#ffffff', ...span(t, 0, L), 0.3, ye, 0, 0.04); gableFill(kit, 'brick', '#ffffff', ...span(t, 0, L), ye, xc, rp.top - 0.05, L / 2 + 0.5);
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.06);
      oculus(kit, xc, rp.top - 1.3, 0.38);
      sdoor(kit, xc, 0.02, 1.5, 2.45, '#5a4030', { glazed: true, frame: WF }); kit.box('matte', FASC, xc - 1.1, xc + 1.1, 2.62, 2.74, 0, 1.0);
      for (const m of [2.2, 4.4, 9.2, 11.4]) gw(kit, t(m), 0.95, true);
      for (const f of [FL[1], FL[2]]) { loggia(kit, ...span(t, 3.0, 10.6), f, 2.7, { doors: [t(4.8), t(8.8)], col: OC, awning: f === FL[2] }); for (const m of [1.3, 12.3]) gw(kit, t(m), f + 0.95, f === FL[1]); }
    });
    for (const k of [0, 2]) fac(kit, RP, k, (t, L) => kit.box('brick', '#ffffff', ...span(t, 0, L), 0.3, H3 + 0.2, 0, 0.04));
    fac(kit, R, 1, (t) => { // corte, ai lati dell'avancorpo: finestre e balconi d'angolo
      for (const [a, b] of [[0.8, 7.4], [22.4, 29.0]]) { for (const m of [a + 1.4, b - 1.6]) { gw(kit, t(m), 0.95, true); gw(kit, t(m), FL[1] + 0.95, rnd() < 0.5); } loggia(kit, ...span(t, (a + b) / 2 - 1.0, (a + b) / 2 + 1.0), FL[2], 2.6); gw(kit, t((a + b) / 2), FL[1] + 0.95, false); }
    });
    fac(kit, R, 3, (t, L) => { // ovest
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      for (const f of FL) for (const m of [2.0, 5.2, 8.4, 14.8, 21.2, 24.4, 27.6]) gw(kit, t(m), f + 0.95, rnd() < 0.6);
      sdoor(kit, t(11.6), 0.02, 1.3, 2.4, '#5a4030', { glazed: true, frame: WF });
      for (const f of [FL[1], FL[2]]) { pbal(kit, ...span(t, 10.4, 12.8), f, 1.1); pbal(kit, ...span(t, 16.8, 19.2), f, 1.1); }
    });
    for (const [u, v] of [[4.0, 3.0], [7.0, 3.0], [4.0, 11.0], [7.0, 18.6], [4.0, 26.0], [7.0, 26.0]]) chimney(kit, ...F.p(u, v), H3 + 0.4, H3 + 2.7, { col: OC, style: 'slab', cap: '#d8d0c0' });
    done('WW', [R, RP]);
  }

  // ==================================================== BLOCCO SUD: testata est con la farmacia
  {
    const F = SBF, RW = F.R(0, 8.45, 0, 13.25), RM = F.R(8.45, 35.6, 1.55, 14.0), RE = F.R(34.8, 44.17, 0.12, 15.33), HE = 6.5, H3 = 8.6;
    extrude(kit, RW, 0, H3, 'plaster', OC); extrude(kit, RM, 0, H3, 'plaster', OC); extrude(kit, RE, 0, HE, 'plaster', OC);
    roof(kit, F.R(0, 35.6, 0, 14.0), H3 + 0.2 + 0.6 * 0.28, { ob: obF(F, 0, 35.6, 0.0, 14.0), eave: 0.6, pitch: 0.28, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    const re = roof(kit, RE, HE + 0.2 + 0.5 * 0.33, { ob: obF(F, 34.8, 44.17, 0.12, 15.33), gable: true, eave: 0.5, pitch: 0.33, col: ROOF, fascia: FASC, soffit: FASC, gutter: GUT, wall: OC });
    fac(kit, RE, 1, (t, L) => { // testata est (sopra la rampa): mattoni a sud fino al colmo, oculo, loggia con la tenda, manifesti, farmacia
      const xc = t(L / 2), half = L / 2 + 0.5, ye = HE + 0.2, yr = re.top - 0.05, [b0, b1] = span(t, 1.8, 11.2);
      kit.box('brick', '#ffffff', b0, b1, 0.3, ye, 0, 0.04); gableFill(kit, 'brick', '#ffffff', b0, b1, ye, xc, yr, half);
      kit.box('brick', '#ffffff', ...span(t, L - 0.45, L), 0.3, ye, 0, 0.04);
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.06);
      oculus(kit, xc, yr - 1.4, 0.4);
      { const [a, b] = span(t, 3.1, 6.6); kit.box('matte', OCs, a, b, 3.75, 5.75, 0.04, 0.06); fr_(kit, (a + b) / 2, 3.8, 1.2, 1.9, { frame: WF, glass: '#2a3036', shut: { type: 'none' } }); // loggia con la tenda
        for (const x of [a - 0.14, b]) kit.box('plaster', OC, x, x + 0.14, 3.6, 5.85, 0.04, 0.32); kit.box('plaster', OC, a - 0.14, b + 0.14, 5.75, 5.89, 0.04, 0.32); kit.box('matte', SILL, a - 0.14, b + 0.14, 3.6, 3.72, 0.04, 0.36);
        rail(kit, a + 0.05, b - 0.05, 3.72, 0.26, 0.95, '#e8e8e4', 'bars'); awn(kit, a, b, 5.7, 0.6, '#f2efe6', '#8a5a4a'); }
      { const [a, b] = span(t, 8.0, 10.6); kit.box('matte', OCs, a, b, 3.75, 5.75, 0.04, 0.06); plain(kit, (a + b) / 2 - 0.35, 4.0, 1.0, 1.55, { frame: WF }); kit.box('matte', GS, (a + b) / 2 + 0.2, b - 0.1, 3.85, 5.6, 0.06, 0.09);
        for (const x of [a - 0.14, b]) kit.box('plaster', OC, x, x + 0.14, 3.6, 5.85, 0.04, 0.32); kit.box('plaster', OC, a - 0.14, b + 0.14, 5.75, 5.89, 0.04, 0.32); kit.box('matte', SILL, a - 0.14, b + 0.14, 3.6, 3.72, 0.04, 0.36); }
      for (const [m, p] of [[5.0, tx.teal], [9.3, tx.green]]) { const [a, b] = span(t, m - 1.35, m + 1.35); storefront(kit, a, b, 0.5, 2.6, '#8a9094', { n: 1 }); tp(kit.base, (a + b) / 2, 1.55, 0.03, b - a - 0.12, 2.0, p); }
      { const [a, b] = span(t, 11.7, 14.4); storefront(kit, a, b, 0.4, 2.65, '#8a9094', { n: 2 }); tp(kit.base, (a + b) / 2, 1.5, 0.03, b - a - 0.12, 2.1, tx.pharma);
        kit.box('matte', '#2f8a4a', a - 0.05, b + 0.05, 2.78, 3.2, 0.04, 0.1); sign(kit.base, (a + b) / 2, 2.99, 0.105, b - a - 0.05, 0.38, 'FARMACIA', { bg: '#2f8a4a', fg: '#ffffff', font: 'bold 52px Arial' }); }
      lampW(kit, t(11.4), 3.5); pipe(kit, t(L - 0.6), 0, HE, GUT); pipe(kit, t(0.6), 0, HE, GUT);
      // croce verde a bandiera sullo spigolo nord
      { const x = t(L - 0.3); kit.box('metal', '#8a9096', x - 0.03, x + 0.03, 3.95, 4.05, 0, 0.7); for (const [hh, ww] of [[0.24, 0.7], [0.7, 0.24]]) kit.box('glass', '#3ee06a', x - ww / 2, x + ww / 2, 3.85 - hh / 2, 3.85 + hh / 2, 0.68, 0.76); }
    });
    chimney(kit, ...F.p(40.0, 10.0), re.top - 1.4, re.top + 0.9, { col: OC, style: 'slab', cap: '#d8d0c0' }); chimney(kit, ...F.p(40.6, 4.4), re.top - 1.4, re.top + 0.9, { col: OC, style: 'slab', cap: '#d8d0c0' });
    fac(kit, RE, 2, (t, L) => { // nord verso la corsia: ingresso della farmacia
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05); kit.box('brick', '#ffffff', ...span(t, 0, 0.45), 0.3, HE + 0.2, 0, 0.04);
      glassDoor(kit, t(7.4), 0.02, 1.8, 2.5, '#8a9094'); kit.box('matte', '#2f8a4a', ...span(t, 6.2, 8.6), 2.7, 3.05, 0.04, 0.1); sign(kit.base, t(7.4), 2.875, 0.105, 2.3, 0.3, 'FARMACIA', { bg: '#2f8a4a', fg: '#ffffff', font: 'bold 52px Arial' });
      { const [a, b] = span(t, 2.0, 5.6); storefront(kit, a, b, 0.4, 2.6, '#8a9094'); tp(kit.base, (a + b) / 2, 1.45, 0.03, b - a - 0.12, 2.0, tx.pharma); }
      for (const m of [3.0, 7.0]) gw(kit, t(m), 3.9, m > 5);
    });
    fac(kit, RM, 2, (t, L) => { // nord sulla corte
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      for (const m of [2.0, 4.8, 9.6, 12.4, 17.6, 20.4, 25.0]) gw(kit, t(m), 0.95, rnd() < 0.7);
      for (const m of [7.2, 15.0, 22.7]) { sdoor(kit, t(m), 0.02, 1.4, 2.4, '#5a4030', { glazed: true, frame: WF }); kit.box('matte', FASC, ...span(t, m - 1.0, m + 1.0), 2.62, 2.74, 0, 1.0); }
      for (const f of [FL[1], FL[2]]) { for (const m of [2.0, 7.2, 12.4, 15.0, 20.4, 25.0]) gw(kit, t(m), f + 0.95, rnd() < 0.6); pbal(kit, ...span(t, 3.6, 6.0), f, 1.2); pbal(kit, ...span(t, 16.6, 19.0), f, 1.2); loggia(kit, ...span(t, 9.9, 11.7), f); }
    });
    for (const [R, k, n] of [[RM, 0, 8], [RW, 0, 2], [RE, 0, 3], [RW, 3, 4]]) fac(kit, R, k, (t, L) => { // sud verso i campi e ovest
      kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      const fl = R === RE ? [0, FL[1]] : FL, st = L / n;
      for (const f of fl) for (let i = 0; i < n; i++) { const m = st * (i + 0.5); if (f > 0 && R === RM && i % 3 === 1) pbal(kit, ...span(t, m - 1.3, m + 1.3), f, 1.3); else gw(kit, t(m), f + 0.95, rnd() < 0.6); }
    });
    for (const [u, v] of [[4.0, 6.6], [14.0, 4.0], [14.0, 11.0], [25.0, 4.0], [25.0, 11.0], [32.0, 7.6]]) chimney(kit, ...F.p(u, v), H3 + 0.5, H3 + 2.6, { col: OC, style: 'slab', cap: '#d8d0c0' });
    antenna(kit, ...F.p(20.0, 8.0), H3 + 1.7);
    done('SB', [RW, RM, RE]);
  }

  // ==================================================== VILLA CREMA (appartamenti)
  {
    const F = VF, RM = F.R(0, 13.13, 1.6, 13.9), RJ = F.R(0, 4.88, 0, 1.6), RA = F.R(-5.0, 0, 1.6, 13.3), WL = '#ebdfc2', H = 7.3, P1 = 4.0, CORN = '#3e403c';
    extrude(kit, RM, 0, H, 'plaster', WL); extrude(kit, RJ, 0, H, 'plaster', WL); extrude(kit, RA, 0, 5.9, 'plaster', '#f0eee8');
    roof(kit, RM, H + 0.2 + 0.7 * 0.3, { ob: obF(F, 0, 13.13, 1.6, 13.9, true), eave: 0.7, pitch: 0.3, col: '#a65a44', fascia: CORN, fasciaH: 0.32, soffit: '#e8e2d2', gutter: '#4a4a46', wall: WL });
    roof(kit, F.R(0, 4.88, 0, 3.6), H + 0.2 + 0.7 * 0.3, { ob: obF(F, 0, 4.88, 0, 3.6), eave: 0.7, pitch: 0.3, col: '#a65a44', fascia: CORN, fasciaH: 0.32, soffit: '#e8e2d2', gutter: '#4a4a46', wall: WL });
    flatRoof(kit, RA, 5.9, { over: 0.12, th: 0.25, top: '#d6d4ce', fascia: '#f4f2ec', parapet: 0.3 });
    const base = (t, L, k) => { // zoccolo di pietra bianca a bozze, fascia marcapiano, cantonali, cornicione scuro
      for (let x = 0, k2 = 0; x < L - 0.05; x += 0.55, k2++) kit.box('matte', k2 % 2 ? '#e6e2d6' : '#dcd8cc', ...span(t, x, Math.min(L, x + 0.55)), 0, 0.95, 0, 0.07);
      kit.box('matte', STONE, ...span(t, 0, L), 0.95, 1.05, 0, 0.1);
      kit.box('matte', '#e6e0cc', ...span(t, 0, L), P1 - 0.18, P1 - 0.08, 0, 0.06);
      if (k !== 'noL') quoins(kit, t(0), Math.sign(t(1) - t(0)), 1.05, H); if (k !== 'noR') quoins(kit, t(L), -Math.sign(t(1) - t(0)), 1.05, H);
      kit.box('matte', '#e8e2d2', ...span(t, -0.05, L + 0.05), H - 0.35, H, 0, 0.12); kit.box('matte', CORN, ...span(t, -0.1, L + 0.1), H, H + 0.2, 0, 0.3);
    };
    fac(kit, RM, 1, (t, L) => { // est sulla via: cinque campate, serliana con la balconata, portone verde col tondo, scalinata
      base(t, L);
      for (const m of [1.2, 3.75, 8.55, 11.1]) { archWin(kit, t(m), P1 + 0.55, 0.95, 2.05, m === 3.75 ? { glass: '#5a6a9a' } : {}); vwin(kit, t(m), 1.4, 0.9, 1.75); }
      const xc = t(6.15);
      archWin(kit, xc, P1, 1.15, 2.75, { door: true }); for (const s of [-1, 1]) { const x = t(6.15 + s * 0.95); kit.box('matte', STONE, x - 0.33, x + 0.33, P1 + 0.55, P1 + 2.4, 0, 0.05); kit.box('glass', '#3a4a52', x - 0.2, x + 0.2, P1 + 0.68, P1 + 2.27, 0.05, 0.06); }
      // portone col bugnato, architrave, balcone a colonnine sopra
      kit.box('matte', '#2a3a30', xc - 0.55, xc + 0.55, 0.8, 3.1, 0.0, 0.04); geo(kit, 'glass', new THREE.CircleGeometry(0.17, 16), '#c8ccc4', xc, 2.45, 0.045); kit.box('metal', '#c9cccf', xc + 0.32, xc + 0.36, 1.7, 2.0, 0.04, 0.09);
      for (const s of [-1, 1]) for (let y = 0.8, k = 0; y < 3.3; y += 0.36, k++) { const w = k % 2 ? 0.36 : 0.5, x0 = xc + s * 0.55; kit.box('matte', k % 2 ? STONE : '#e6e2d8', Math.min(x0, x0 + s * w), Math.max(x0, x0 + s * w), y + 0.02, y + 0.34, 0, 0.1); }
      kit.box('matte', STONE, xc - 1.15, xc + 1.15, 3.3, 3.7, 0, 0.14);
      kit.box('matte', STONE, ...span(t, 4.6, 7.7), P1 - 0.16, P1, 0, 0.95); for (const m of [4.85, 6.15, 7.45]) kit.box('matte', STONE, t(m) - 0.1, t(m) + 0.1, P1 - 0.5, P1 - 0.16, 0, 0.8); // mensole
      const [p, q] = span(t, 4.65, 7.65); balustrade(kit, [p, 0.82], [q, 0.82], P1, STONE); balustrade(kit, [p, 0.05], [p, 0.82], P1, STONE); balustrade(kit, [q, 0.82], [q, 0.05], P1, STONE);
      // scalinata di quattro gradini col pianerottolo e il corrimano
      for (let i = 0; i < 4; i++) kit.box('matte', '#d8d4ca', xc - 1.3, xc + 1.3, 0, 0.8 - i * 0.2, 0, 1.0 + i * 0.32);
      kit.box('metal', '#8a8e90', xc + 1.2, xc + 1.24, 0.2, 1.75, 1.0, 1.04); { const g = new THREE.BoxGeometry(0.04, 0.04, 1.4); g.rotateX(-Math.atan2(0.8, 1.28)); geo(kit, 'metal', g, '#8a8e90', xc + 1.22, 1.4, 1.65); }
      kit.box('matte', '#e8ece4', t(5.25) - 0.15, t(5.25) + 0.15, 1.6, 1.8, 0.0, 0.02); // targa
    });
    fac(kit, RM, 2, (t, L) => { // nord sulla rampa: finestre ad arco, porta di servizio
      base(t, L);
      for (const m of [2.4, 5.0, 8.3, 11.0]) archWin(kit, t(m), P1 + 0.55, 0.95, 2.05);
      for (const m of [5.0, 11.0]) vwin(kit, t(m), 1.4, 0.9, 1.75); vwin(kit, t(8.3), 1.6, 0.7, 1.2);
      sdoor(kit, t(2.2), 0.3, 1.0, 2.3, '#2a3a30', { frame: STONE }); pipe(kit, t(L - 0.4), 0, H, '#5a5a56');
    });
    fac(kit, RM, 0, (t, L) => { // sud: finestre ad arco al piano, finestre con gli scuri, l'avancorpo a ovest
      base(t, L, 'noL');
      for (const m of [6.5, 9.0, 11.6]) archWin(kit, t(m), P1 + 0.55, 0.95, 2.05);
      for (const m of [7.0, 11.0]) vwin(kit, t(m), 1.4, 0.9, 1.75); vwin(kit, t(9.0), 1.6, 0.7, 1.2); pipe(kit, t(5.3), 0, H, '#5a5a56');
    });
    fac(kit, RJ, 0, (t, L) => { // avancorpo sud: porta con la scaletta, balconcino a colonnine
      base(t, L);
      const xc = t(2.6); sdoor(kit, xc, 0.6, 1.0, 2.35, '#2a3a30', { frame: STONE, step: null }); for (let i = 0; i < 3; i++) kit.box('matte', '#d8d4ca', xc - 0.8, xc + 0.8, 0, 0.6 - i * 0.2, 0, 0.5 + i * 0.3);
      fr_(kit, xc, P1 + 0.02, 1.0, 2.3, { frame: WF, glass: '#2a3036', shut: { type: 'wood', col: '#2f4a3a' }, sill: STONE, surround: { col: STONE, w: 0.12 } });
      kit.box('matte', STONE, xc - 1.0, xc + 1.0, P1 - 0.16, P1, 0, 0.7); const [p, q] = [xc - 0.95, xc + 0.95]; balustrade(kit, [p, 0.6], [q, 0.6], P1, STONE); balustrade(kit, [p, 0.05], [p, 0.6], P1, STONE); balustrade(kit, [q, 0.6], [q, 0.05], P1, STONE);
      vwin(kit, t(0.9), 1.4, 0.7, 1.5);
    });
    fac(kit, RJ, 1, (t, L) => { base(t, L); });
    fac(kit, RA, 0, (t, L) => { // annesso bianco: porta, portafinestra col parapetto
      kit.box('matte', '#d8d6d0', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      sdoor(kit, t(2.0), 0.02, 0.95, 2.2, '#6a6c6e', { frame: '#e8e6e0' }); plain(kit, t(4.0), 1.1, 0.8, 1.2, { grate: '#3a3a3a' });
      fr_(kit, t(2.5), 3.0, 1.1, 2.2, { frame: WF, glass: '#2a3036', shut: { type: 'roller', col: '#e6e2d8', closed: 0.3 } }); balcony(kit, ...span(t, 1.4, 3.6), 3.0, 0.8, { rail: '#e8e8e4', style: 'bars', slab: '#ece8e0' });
    });
    fac(kit, RA, 3, (t) => { for (const m of [3.0, 7.0, 10.2]) { plain(kit, t(m), 1.1, 0.9, 1.2, { grate: '#3a3a3a' }); plain(kit, t(m), 3.9, 0.9, 1.2); } });
    fac(kit, RA, 2, (t) => { plain(kit, t(2.5), 4.4, 1.2, 0.6, { mull: 1 }); });
    chimney(kit, ...F.p(1.6, 5.5), H + 0.4, H + 2.1, { col: WL, style: 'cotto', cap: '#a65a44' }); chimney(kit, ...F.p(1.6, 10.5), H + 0.4, H + 2.1, { col: WL, style: 'cotto', cap: '#a65a44' }); antenna(kit, ...F.p(10.0, 4.2), H + 1.0); // comignoli sulla falda ovest: dalla via non si vedono (foto)
    done('VL', [RM, RJ, RA]);

    // giardino davanti: muretto con la ringhiera grigia a riccioli, cancello pedonale con le cassette, aiuole, olivi, cartello
    surface(o, [F.p(13.13, -6.0), F.p(UFW, -6.0), F.p(UFW, 17.9), F.p(13.13, 17.9)], 'park', 0.04);
    surface(o, [F.p(13.13, 6.9), F.p(UFW, 6.9), F.p(UFW, 8.6), F.p(13.13, 8.6)], 'porfido', 0.06);         // vialetto al portone
    surface(o, [F.p(14.3, 0.4), F.p(19.8, 0.4), F.p(19.8, 6.3), F.p(14.3, 6.3)], 'soil', 0.15);
    flat(F, 14.2, 19.9, 0.3, 6.4, 0.0, 0.14, '#cfcac0'); // cordolo dell'aiuola di terra a sud del vialetto
    flat(F, 13.13, UFW - 0.15, 8.75, 17.75, 0.0, 0.065, '#4e7c54'); // a nord del vialetto prato sintetico, tutt'uno con la striscia della rampa (r_ramp)
    flat(F, 13.13, 14.6, 8.7, 8.8, 0.0, 0.1, '#bdb8ae'); for (const [u, v] of [[13.6, 16.9], [13.6, 14.2]]) { const [x, y] = F.p(u, v); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('matte', '#f4f4f0', -0.07, 0.07, 0, 1.1, -0.07, 0.07); I(kit); } // paletti bianchi
    surface(o, [F.p(-25.0, -6.0), F.p(13.13, -6.0), F.p(13.13, 1.6), F.p(-25.0, 1.6)], 'park', 0.04);      // prato a sud
    surface(o, [F.p(-4.0, -1.6), F.p(UFW, -1.6), F.p(UFW, 0.4), F.p(-4.0, 0.4)], 'dirt', 0.05);            // carraia sterrata
    { const s0 = RCH.proj(...F.p(-5.0, 15.5)).s, SW = []; for (let s2 = s0; s2 < RCH.L; s2 += 1.0) SW.push(rOff(s2, RHW + RWT + 0.05)); SW.push(rOff(RCH.L, RHW + RWT + 0.05)); // dietro, verso il blocco sud: fino al muro della rampa
      surface(o, [F.p(-24.2, 1.6), F.p(-5.0, 1.6), F.p(-5.0, 13.3), ...SW, F.p(-24.2, 3.6)], 'park', 0.04); }
    surface(o, [F.p(-0.4, 13.9), F.p(13.13, 13.9), F.p(13.13, 15.0), F.p(-0.4, 15.0)], 'porfido', 0.05);   // camminamento lungo il fianco nord
    const ff = (v0, v1, gap) => loopFence(kit, null, F.p(UFW, v0), F.p(UFW, v1), { col2: col, ...gap });
    ff(-6.0, -2.7); ff(0.9, 6.9); ff(8.6, 17.9);
    gate(kit, col, F.p(UFW, 6.95), F.p(UFW, 8.55), 'bars', { h: 1.2, col: '#8a8e90', y: 0.05 });
    gate(kit, col, F.p(UFW, -2.65), F.p(UFW, 0.85), 'bars', { h: 1.2, col: '#8a8e90', leaves: 2 });
    kit.base = F.M; for (const v of [6.9, 8.6, -2.7, 0.9]) { kit.box('matte', '#c8c4ba', UFW - 0.2, UFW + 0.2, 0, 1.35, -v - 0.2, -v + 0.2); }
    for (const dv of [0.25, 0.65]) { kit.box('metal', '#4a4e50', UFW - 0.22, UFW - 0.18, 1.0, 1.35, -(6.6 - dv) - 0.15, -(6.6 - dv) + 0.15); } I(kit); // cassette delle lettere
    // cartello di legno su due pali
    { const [x, y] = F.p(17.5, 10.4); kit.base = new THREE.Matrix4().makeRotationY(F.ang + Math.PI / 2).setPosition(x, 0, -y); for (const s of [-0.5, 0.5]) kit.box('matte', '#6a5038', s - 0.05, s + 0.05, 0, 2.3, -0.05, 0.05); kit.box('matte', '#8a6a48', -0.45, 0.45, 1.0, 2.1, -0.04, 0.04); kit.box('matte', '#5a4030', -0.55, 0.55, 2.1, 2.2, -0.07, 0.07);
      tp(kit.base, 0, 1.55, 0.045, 0.8, 0.95, tx.label('APPARTAMENTI', { bg: '#7a5a3a', fg: '#f2e6c8', font: 'bold 54px Georgia' })); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.6, F.ang + Math.PI / 2), 2.3); }
    tree('broad', ...F.p(17.0, 3.0), 4.2, 0.75, '#8a9a76', 0.62); tree('broad', ...F.p(19.2, 9.6), 3.6, 0.6, '#8a9a76', 0.62); // olivi (davanti; il prato sintetico a nord resta libero)
    for (const [u, v, h] of [[18.8, 5.0, 0.7], [15.2, 1.5, 0.6], [16.0, 4.2, 0.5]]) bush(...F.p(u, v), h, 0.6, '#6a8a4a', 0.6);
    tree('dead', ...F.p(16.5, -3.8), 7.5, 0.9, '#6a6458'); tree('pollard', ...F.p(-6.0, -4.0), 7.0, 0.9, '#5a8a3a'); tree('palm', ...F.p(-12.0, -3.5), 5.5, 0.7, '#5a7a3a');
    for (const [u, v] of [[-18.0, -2.0], [-21.0, 4.0], [-14.0, 6.0]]) tree('broad', ...F.p(u, v), 6.5 + rnd() * 2, 0.9, '#4f7a34', 0.5);
    { const [x, y] = F.p(12.0, 14.5); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const v = new THREE.CylinderGeometry(0.28, 0.2, 0.45, 12); v.translate(0, 0.27, 0); kit.add('matte', v, '#8a8478'); I(kit); bush(x, y, 0.8, 0.5, '#4e7a34'); } // vaso
    signPole(kit, ...F.p(UFW - 0.3, 17.6), 1, 0, ['noPark'], 1.9); // divieto di sosta 0-24 sull'angolo
    // muretto a sud verso il campo
    fence(kit, col, [F.p(UFW, -6.0), F.p(-25.0, -6.0)], 'chain', { kerb: { h: 0.2, w: 0.2 }, h: 1.2, col: '#3a4a3a', mesh: '#3d5a3a' });
  }

  // ==================================================== RAMPA del garage, corsia di cubetti, recinzione lungo la corsia
  {
    const rows = []; for (let s = RS0; s <= RCH.L + 1e-6; s += 0.5) rows.push([-RHW, 0, RHW].map((l) => [...rOff(s, l), rampY(s)]));
    sheet(o, rows, 'concrete', 0.02, '#4e7c54');                                  // fondo di resina verde
    flat(VF, 3.0, 13.13, 15.0, 17.8, 0.0, 0.07, '#4e7c54');                      // tratto piano lungo la villa (prato sintetico)
    flat(VF, 3.0, 13.13, 14.95, 15.0, 0.0, 0.12, '#cfcac0'); flat(VF, 3.0, 13.13, 17.75, 17.8, 0.0, 0.12, '#cfcac0');
    // muri di cemento ai due lati e in fondo, parapetto alto 1 m
    const wall = (l, s0, s1, top) => { for (let s = s0; s < s1 - 1e-6; s += 0.5) { const sb = Math.min(s1, s + 0.5), A = rOff(s, l), Bq = rOff(sb, l), L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) + 0.02, a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]), y0 = Math.min(rampY(s), rampY(sb)) - 0.05;
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', '#b4b0a8', -0.01, L, y0, top, -RWT / 2, RWT / 2); kit.box('matte', '#c8c4bc', -0.01, L, top, top + 0.05, -RWT / 2 - 0.02, RWT / 2 + 0.02); I(kit);
      col.addPolygon(boxPolyRot((A[0] + Bq[0]) / 2, -(A[1] + Bq[1]) / 2, L / 2, RWT / 2, a), top + 0.2); } };
    wall(-(RHW + RWT / 2), RS0 - 0.5, RCH.L, 0.95); wall(RHW + RWT / 2, RS0 - 0.2, RCH.L, 1.0);
    // in fondo: muro di testa col portone sezionale grigio
    { const q = RCH.at(RCH.L - 1e-3), a = Math.atan2(q.ty, q.tx), yb = -RDEPTH; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(q.x, 0, -q.y); // x avanti, z a destra (nord)
      kit.box('matte', '#b4b0a8', 0, 0.3, yb - 0.1, 1.0, -RHW - RWT, RHW + RWT);
      kit.box('matte', '#8e9294', -0.03, 0.0, yb, yb + 2.4, -1.3, 1.3); for (let y = yb + 0.5; y < yb + 2.35; y += 0.5) kit.box('matte', '#7a7e80', -0.045, -0.03, y - 0.02, y + 0.02, -1.28, 1.28);
      kit.box('matte', '#6a6e70', -0.06, 0.0, yb + 2.4, yb + 2.5, -1.4, 1.4); for (const z of [-1.38, 1.38]) kit.box('matte', '#6a6e70', -0.06, 0.0, yb, yb + 2.5, z - 0.05, z + 0.05);
      I(kit); col.addPolygon(boxPolyRot(q.x + q.tx * 0.15, -(q.y + q.ty * 0.15), RHW + RWT, 0.15, a + Math.PI / 2), 2); }
    // canalina di scolo in fondo e lampada
    // corsia di cubetti grigi dalla via alla corte, col cordolo verso il prato
    const NW = []; for (let s = RS0 - 0.5; s <= RCH.L + 1e-6; s += 1.0) NW.push(rOff(s, -(RHW + RWT)));
    const SWE = rOff(RCH.L, RHW + RWT), NWE = rOff(RCH.L, -(RHW + RWT));
    surface(o, [VF.p(UFW, 17.9), VF.p(UFW, 22.6), VF.p(-26.0, 22.6), VF.p(-26.0, 13.2), VF.p(-25.0, 3.6), SWE, NWE, ...NW.reverse()], 'porfido', 0.06);
    flat(VF, -25.0, UFW, 22.55, 22.75, 0.0, 0.14, '#cfcac0');                              // cordolo verso il prato
    // ringhiera a riccioli sul muretto fra la corsia e la rampa (tratto diritto) e sul parapetto curvo
    loopFence(kit, null, VF.p(13.13, 17.95), VF.p(-0.5, 17.95), { col2: col, kerb: 0.45 });
    loopFence(kit, null, VF.p(UFW, 17.95), VF.p(13.13, 17.95), { col2: col, kerb: 0.45 });
    for (let s = RS0 - 0.5; s < RS0 + 9.0; s += 1.5) loopFence(kit, null, rOff(s, -(RHW + RWT / 2)), rOff(Math.min(RCH.L, s + 1.5), -(RHW + RWT / 2)), { kerb: 0, y0: 1.0, h: 0.6, solid: false });
    for (let s = RS0 + 1.0; s < RS0 + 7.0; s += 1.5) (() => { const A = rOff(s, RHW + RWT / 2), Bq = rOff(s + 1.5, RHW + RWT / 2), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]), L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); rail(kit, 0, L, 1.05, 0, 0.9, '#8a8e90', 'bars', { postStep: 1.5 }); I(kit); })();
    // gradini dal camminamento della villa al fondo della corte (lato sud, in fondo al camminamento)
    // segnaletica all'imbocco: proprietà privata, divieto d'accesso con "escluso residenti"
    { const [x, y] = VF.p(UFW - 0.6, 22.9); signPole(kit, x, y, 0.98, 0.19, ['noEntry'], 2.0); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(0.98, -0.19)).setPosition(x, 0, -y);
      kit.box('matte', '#f4f4f0', -0.3, 0.3, 1.62, 1.92, 0.0, 0.015); tp(kit.base, 0, 1.77, 0.02, 0.56, 0.26, tx.label('escluso residenti', { bg: '#f4f4f0', fg: '#1e1e1e', font: 'bold 50px Arial' }));
      kit.box('matte', '#f4f4f0', -0.25, 0.25, 2.72, 3.0, 0.0, 0.015); tp(kit.base, 0, 2.86, 0.02, 0.46, 0.24, tx.label('PROPRIETÀ PRIVATA', { bg: '#f4f4f0', fg: '#c3202a', font: 'bold 44px Arial' })); I(kit); }
  }

  // ==================================================== CORTE: autobloccanti rosa, siepi, paracarri, alberi, auto
  {
    const CT = [[-36.5, -403.7], [-46.1, -405.4], [-46.3, -404.3], [-71.0, -408.9], [-69.6, -416.3], [-68.4, -416.0], [-65.9, -429.4], [-67.0, -429.6], [-65.6, -436.8], [-40.9, -432.2], [-41.1, -430.9], [-31.9, -429.2], VF.p(-26.0, 13.2), VF.p(-26.0, 22.6), VF.p(-25.0, 28.0), [-33.55, -403.15]];
    surface(o, CT, 'pavers', 0.055);
    surface(o, [[-39.3, -388.7], [-36.35, -388.15], [-33.55, -403.15], [-36.5, -403.7]], 'pavers', 0.055); // sagrato della testata nord
    surface(o, [VF.p(-25.6, -2.0), VF.p(-24.2, -2.0), VF.p(-24.2, 3.6), VF.p(-25.6, 3.6)], 'pavers', 0.055);   // marciapiede davanti alla farmacia
    // fughe chiare a riquadri (griglia di 3 m)
    kit.base = NBF.M; for (let u = -1; u <= 50; u += 3.0) for (let v = -30; v <= -2; v += 1.0) { const [x, y] = NBF.p(u, v); if (inPoly(x, y, CT)) kit.box('matte', '#c9a08e', u - 0.05, u + 0.05, 0.056, 0.062, -v - 0.5, -v + 0.5); }
    for (let v = -2.5; v >= -30; v -= 3.0) for (let u = -1; u <= 50; u += 1.0) { const [x, y] = NBF.p(u, v); if (inPoly(x, y, CT)) kit.box('matte', '#c9a08e', u - 0.5, u + 0.5, 0.056, 0.062, -v - 0.05, -v + 0.05); } I(kit);
    // paracarri lungo il sagrato e all'imbocco della corte
    for (let k = 0; k <= 7; k++) { const t = k / 7; bollard(kit, -36.35 + 2.8 * t + 0.25, -388.15 - 15.0 * t); }
    for (const [x, y] of [[-35.0, -405.5], [-34.6, -408.0]]) bollard(kit, x, y);
    // siepi basse di ligustro sotto le finestre della corte
    hedgeAt(WWF.p(11.3, 7.6), WWF.p(11.3, 1.0), 1.0, 0.8, 'box', 0.15); hedgeAt(WWF.p(11.3, 28.8), WWF.p(11.3, 22.2), 1.0, 0.8, 'box', 0.15);
    hedgeAt(WWF.p(12.57, 13.9), WWF.p(12.57, 8.6), 1.0, 0.8, 'box', 0.15); hedgeAt(WWF.p(12.57, 21.2), WWF.p(12.57, 15.9), 1.0, 0.8, 'box', 0.15);
    hedgeAt(NBF.p(12.0, -0.8), NBF.p(9.9, -0.8), 1.0, 0.7, 'box'); hedgeAt(NBF.p(27.0, -0.8), NBF.p(20.0, -0.8), 1.0, 0.7, 'box'); hedgeAt(NBF.p(33.6, -0.8), NBF.p(29.6, -0.8), 1.0, 0.7, 'box');
    hedgeAt(SBF.p(9.0, 14.2), SBF.p(14.0, 14.2), 1.0, 0.7, 'box'); hedgeAt(SBF.p(16.2, 14.2), SBF.p(21.4, 14.2), 1.0, 0.7, 'box'); hedgeAt(SBF.p(24.0, 14.2), SBF.p(33.0, 14.2), 1.2, 0.8, 'laurel');
    // aiuola rialzata di mattoni col lampione e i due alberi grandi
    { const [x, y] = [-38.2, -419.5]; kit.base = new THREE.Matrix4().makeRotationY(0.183).setPosition(x, 0, -y); kit.box('brick', '#ffffff', -1.4, 1.4, 0, 0.55, -0.9, 0.9); kit.box('matte', '#d8d2c6', -1.45, 1.45, 0.55, 0.62, -0.95, 0.95); kit.box('matte', '#5a4a3a', -1.3, 1.3, 0.62, 0.64, -0.8, 0.8); I(kit); bush(x - 0.5, y, 1.0, 0.7, '#5a8a3a'); bush(x + 0.6, y + 0.2, 0.8, 0.6, '#8a3a3a', 0.5); col.addPolygon(boxPolyRot(x, -y, 1.45, 0.95, 0.183), 0.6); }
    lamp2(kit, -37.0, -422.0, 0.183);
    for (const [x, y, r] of [[-52.0, -417.0, 1.6], [-45.0, -416.0, 1.6], [-48.5, -425.0, 1.2]]) { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(r, r, 0.12, 20); g.translate(0, 0.1, 0); kit.add('matte', g, '#c8c2b6'); const s2 = new THREE.CylinderGeometry(r - 0.12, r - 0.12, 0.02, 20); s2.translate(0, 0.16, 0); kit.add('matte', s2, '#5a4a3a'); I(kit); }
    tree('broad', -52.0, -417.0, 10.0, 1.15, '#6f9a48', 0.58); tree('broad', -45.0, -416.0, 9.0, 1.1, '#6a9444', 0.58); tree('broad', -48.5, -425.0, 4.8, 0.85, '#8a9a76', 0.62); // olivo
    // tre auto parcheggiate di punta contro il blocco nord
    [[17.5, '#f2f2f0'], [20.2, '#c8ccd0'], [22.9, '#f2f2f0']].forEach(([u, c]) => car(...NBF.p(u, -3.4), 0.183, c, 'hatchback'));
    // biciclette e porta-rifiuti vicino all'ingresso
    for (let k = 0; k < 4; k++) { const [x, y] = NBF.p(30.6 + k * 0.6, -1.4); kit.base = new THREE.Matrix4().makeRotationY(0.183).setPosition(x, 0, -y); kit.box('metal', '#9aa0a4', -0.02, 0.02, 0, 0.75, -0.5, 0.5); I(kit); }
  }

  // ==================================================== PARCHEGGIO di calcestruzzo
  {
    const PK = [rd(-375.9, FW), [-30.1, -380.4], [-28.7, -386.0], [-36.35, -388.15], [-33.55, -403.15], VF.p(-25.0, 28.0), VF.p(UFW, 28.0), rd(-397.4, FW)];
    surface(o, PK, 'concrete', 0.05);
    // giunti scuri, crepe e righe sbiadite degli stalli (terna del parcheggio)
    kit.base = PF.M;
    for (let u = 0; u <= 36; u += 6) for (let v = -36; v < 0; v += 1.0) { const [x, y] = PF.p(u, v); if (inPoly(x, y, PK)) kit.box('matte', '#7e7a72', u - 0.03, u + 0.03, 0.05, 0.056, -v - 0.5, -v + 0.5); }
    for (let v = -6; v >= -36; v -= 6) for (let u = 0; u <= 38; u += 1.0) { const [x, y] = PF.p(u, v); if (inPoly(x, y, PK)) kit.box('matte', '#7e7a72', u - 0.5, u + 0.5, 0.05, 0.056, -v - 0.03, -v + 0.03); }
    for (let k = 0; k < 40; k++) { const u = 1 + rnd() * 33, v = -1 - rnd() * 32, [x, y] = PF.p(u, v); if (!inPoly(x, y, PK)) continue; const g = new THREE.BoxGeometry(0.6 + rnd() * 1.6, 0.004, 0.025); g.rotateY(rnd() * 3.14); geo(kit, 'matte', g, '#6e6a62', u, 0.055, -v); }
    const line = (u0, v0, u1, v1) => { const L = Math.hypot(u1 - u0, v1 - v0), g = new THREE.BoxGeometry(L, 0.006, 0.08); g.rotateY(Math.atan2(v1 - v0, u1 - u0)); geo(kit, 'matte', g, '#d8d6cc', (u0 + u1) / 2, 0.056, -(v0 + v1) / 2); };
    for (let k = 0; k <= 10; k++) { const u = 3.65 + 2.5 * k; line(u, -0.3, u, -5.0); }                                  // fila nord
    for (let k = 0; k <= 6; k++) { const u = 5.5 + 2.5 * k; line(u, -9.0, u, -19.0); } line(5.5, -14.0, 20.5, -14.0);      // doppia fila centrale
    for (let k = 0; k <= 4; k++) { const u = 3.85 + 2.5 * k; line(u, -26.8, u, -31.6); } for (let k = 0; k <= 1; k++) line(20.4 + 2.5 * k, -26.8, 20.4 + 2.5 * k, -31.2);
    I(kit);
    // fila ovest: stalli di traverso lungo il sagrato
    { const d0 = [0.183, -0.983], n0 = [0.983, 0.183], P0 = [-36.35, -388.15]; kit.base = new THREE.Matrix4();
      for (let k = 0; k <= 6; k++) { const d = 0.4 + 2.5 * k, A = [P0[0] + d0[0] * d + n0[0] * 0.3, P0[1] + d0[1] * d + n0[1] * 0.3], Bq = [A[0] + n0[0] * 4.8, A[1] + n0[1] * 4.8], g = new THREE.BoxGeometry(4.8, 0.006, 0.08); g.rotateY(Math.atan2(Bq[1] - A[1], Bq[0] - A[0])); geo(kit, 'matte', g, '#d8d6cc', (A[0] + Bq[0]) / 2, 0.056, -(A[1] + Bq[1]) / 2); }
      [[1, '#2a2c30', 'suv'], [3, '#f2f2f0', 'minivan'], [5, '#b8a88a', 'hatchback'], [6, '#8a8e92', 'compact']].forEach(([k, c, ty]) => { const d = 1.65 + 2.5 * k; car(P0[0] + d0[0] * d + n0[0] * 2.7, P0[1] + d0[1] * d + n0[1] * 2.7, Math.PI / 2 + 0.183, c, ty); }); }
    // auto: fila nord, doppia fila centrale, fila sud, lungo l'aiuola della via
    const pc = (u, v, c, ty, flip = false) => car(...PF.p(u, v), 0.173 + (flip ? Math.PI : 0), c, ty);
    [[4.9, '#2a2c30', 'compact'], [12.4, '#f2f2f0', 'hatchback'], [14.9, '#c8ccd0', 'wagon'], [19.9, '#e8e4dc', 'hatchback'], [22.4, '#5a5e62', 'suv'], [24.9, '#2a3a5a', 'compact']].forEach(([u, c, ty]) => pc(u, -2.7, c, ty));
    [[6.75, '#f2f2f0', 'minivan'], [11.75, '#9a2a2a', 'hatchback'], [14.25, '#2a2c30', 'sedan']].forEach(([u, c, ty]) => pc(u, -11.5, c, ty, true));
    [[6.75, '#c8ccd0', 'suv'], [9.25, '#f2f2f0', 'hatchback'], [14.25, '#d8d4c8', 'compact']].forEach(([u, c, ty]) => pc(u, -16.5, c, ty));
    [[5.1, '#f2f2f0', 'minivan'], [9.9, '#c8ccd0', 'hatchback'], [12.4, '#2a2c30', 'wagon'], [21.65, '#e8e4dc', 'hatchback']].forEach(([u, c, ty]) => pc(u, -29.3, c, ty, true));
    car(...rd(-393.2, FW + 2.9), 0.258, '#f2f2f0', 'suv'); car(...rd(-386.6, FW + 2.9), 0.258, '#c8ccd0', 'hatchback');
    // isoletta in fondo alla doppia fila centrale: lampione e passaggio obbligatorio (nb_E); all'uscita lampione con lo stop (c_lane)
    { const [cx, cy] = PF.p(4.0, -14.0); kit.base = new THREE.Matrix4().makeRotationY(PF.ang).setPosition(cx, 0, -cy); kit.box('matte', '#cfcac0', -0.7, 0.7, 0, 0.15, -2.4, 2.4); kit.box('matte', '#5a4a3a', -0.55, 0.55, 0.15, 0.16, -2.25, 2.25); I(kit);
      bush(cx, cy, 0.6, 0.5, '#5a8a3a'); col.addPolygon(boxPolyRot(cx, -cy, 0.7, 2.4, PF.ang + Math.PI / 2), 0.3);
      const [lx, ly] = PF.p(4.0, -12.3); lamp2(kit, lx, ly, PF.ang); col.addPolygon(boxPolyRot(lx, -ly, 0.15, 0.15, 0), 7);
      const [sx, sy] = PF.p(4.0, -12.0); signPole(kit, sx, sy, 0.985, 0.17, ['keepRight'], 1.9); }
    { const [x, y] = [5.0, -404.2]; lamp2(kit, x, y, 0.173); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 7); signPole(kit, x - 0.25, y, -1, 0, ['stop'], 1.9); }
    // aiuola lungo il marciapiede con gli alberelli legati ai pali, varchi per gli ingressi
    for (const [y0, y1, ts] of [[-376.6, -383.0, [-379.6]], [-390.0, -396.0, [-393.0]], [-402.4, -405.6, [-404.2]]]) {
      const A = rd(y0, FW), Bq = rd(y1, FW), C = rd(y1, FW + 1.7), D = rd(y0, FW + 1.7);
      surface(o, [A, Bq, C, D], 'soil', 0.13);
      for (const [P, Q] of [[A, Bq], [D, C], [A, D], [Bq, C]]) { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), a = Math.atan2(Q[1] - P[1], Q[0] - P[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(P[0], 0, -P[1]); kit.box('matte', '#cfcac0', -0.06, L + 0.06, 0, 0.15, -0.06, 0.06); I(kit); }
      for (const y of ts) staked(...rd(y, FW + 0.85), 5.0 + rnd(), '#6f9a48');
    }
    // lampioni a due bracci
    for (const [x, y] of [[-29.0, -399.5]]) { lamp2(kit, x, y, 0.173); col.addPolygon(boxPolyRot(x, -y, 0.15, 0.15, 0), 7); }
    // cestino marrone e armadietto bianco dei contatori sull'aiuola sud
    { const [x, y] = rd(-399.5, FW + 0.6); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.22, 0.2, 0.75, 10); g.translate(0, 0.45, 0); kit.add('matte', g, '#5a4232'); kit.box('metal', '#4a3a2a', -0.03, 0.03, 0, 0.6, -0.03, 0.03); I(kit); }
    { const [x, y] = VF.p(UFW - 2.6, 27.2); kit.base = new THREE.Matrix4().makeRotationY(VF.ang).setPosition(x, 0, -y); kit.box('matte', '#ecebe6', -0.45, 0.45, 0, 1.4, -0.22, 0.22); kit.box('matte', '#d8d6d0', -0.47, 0.47, 1.4, 1.46, -0.24, 0.24); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.45, 0.22, VF.ang), 1.4); }
  }

  // ==================================================== PRATO fra il parcheggio e la corsia: alberelli, idrante, susino rosso
  {
    surface(o, [VF.p(UFW, 22.75), VF.p(UFW, 28.0), VF.p(-25.0, 28.0), VF.p(-25.0, 22.75)], 'grass', 0.045);
    tree('broad', ...VF.p(10.6, 23.8), 10.0, 1.2, '#6a9a44', 0.58); tree('broad', ...VF.p(4.0, 25.6), 9.0, 1.1, '#7aa84c', 0.62); // i due alberi grandi verso la via (c_lane)
    tree('broad', -27.0, -412.0, 7.5, 1.2, '#5f8a3e', 0.55);
    { const [x, y] = VF.p(17.2, 23.6); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.11, 0.13, 0.65, 10); g.translate(0, 0.33, 0); kit.add('matte', g, '#c8302a'); const h = new THREE.SphereGeometry(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); h.translate(0, 0.65, 0); kit.add('matte', h, '#c8302a'); for (const s of [-1, 1]) kit.box('matte', '#c8302a', s * 0.1, s * 0.2, 0.4, 0.5, -0.05, 0.05); I(kit); }
    for (const [u, v, h] of [[11.0, 26.5, 0.6], [-3.0, 23.6, 0.5], [-16.0, 27.0, 0.7]]) bush(...VF.p(u, v), h, 0.5, '#7a9a4a', 0.62);
  }

  // ==================================================== GIARDINO a nord del parcheggio: muretto bianco con la ringhiera nera, palme
  {
    const G = [rd(-370.2, FW), [-29.83, -370.4], [-30.1, -380.4], rd(-375.9, FW)];
    surface(o, G, 'park', 0.04);
    fence(kit, col, [rd(-370.2, FW), rd(-375.9, FW)], 'flatbars', { kerb: { h: 0.5, col: '#ecebe6', w: 0.24 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.0 });
    fence(kit, col, [rd(-375.9, FW), [-30.1, -380.4]], 'flatbars', { kerb: { h: 0.5, col: '#ecebe6', w: 0.24 }, h: 1.0, col: '#1e1e1e', barW: 0.011, postStep: 2.0 });
    hedgeAt([-30.0, -380.2], [-29.85, -370.6], 2.2, 1.0, 'laurel');
    tree('palm', -2.0, -373.2, 6.5, 0.75, '#5a7a3a'); tree('palm', -6.0, -375.8, 2.4, 0.55, '#4e7a34'); tree('magnolia', -11.0, -373.0, 6.0, 1.0, '#2f5a2a', 0.42);
    for (const [x, y, h, c] of [[-16.0, -376.5, 1.6, '#4e7a34'], [-21.0, -377.0, 1.4, '#5a8a3a'], [-25.5, -377.2, 1.8, '#3f6a30'], [0.5, -376.2, 1.2, '#5a8a3a']]) bush(x, y, h, 0.9, c);
  }
  I(kit);
}
