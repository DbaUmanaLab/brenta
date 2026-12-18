// Via Roma a ovest della stazione, lato sud: dagli uffici azzurri al condominio (foto Street View 2025-04 o609-o709,
// 2023-09 per o647; ortofoto z19). Le foto servono solo da riferimento visivo: nessun nome, nessun numero civico, nessun
// marchio (l'insegna della pizzeria è generica).
//  - uffici azzurri (367675219): due piani, pannelli azzurri fra le lesene bianche, vetrine a telaio scuro, l'ingresso a
//    tutta altezza rientrato con la vetrata sfaccettata, le coppie di finestrelle con le grate, il tetto basso in coppi
//    con la gronda bianca larga, i due comignoli, l'antenna e la parabola. Sul fianco ovest il ballatoio a quota strada
//    con la ringhiera, sotto il seminterrato azzurro; la rampa d'asfalto scende verso il retro.
//  - fra uffici e casa arancione (nessun edificio sulla mappa): la rampa d'asfalto, il muro a gradoni con la ringhiera,
//    lo sterrato a due carreggiate con l'erba in mezzo, il fosso di cemento coperto dalla soletta (il ponticello) con la
//    pila e le ringhiere zincate; il palo, gli arbusti e la robinia che sale dal fosso.
//  - casa arancione (367670225): tre piani, la loggia centrale rientrata con le due porte di legno, il poggiolo a
//    colonnine bianche coi gerani e la tettoia di legno; tapparelle marroni davanti, verdi sul fianco est; la canna
//    fumaria nera. Davanti il cortile in porfido, i bossi a palla nei vasi, la recinzione nera a lance col cancelletto,
//    le fioriere di gerani, il tavolo e le sedie di ferro.
//  - casa gialla (367671506): le due falde sfalsate col frontone verso la strada, i travetti a vista, la fascia grigia
//    in alto; il poggiolo di ferro nero a foglie, le portefinestre di legno, la porta vetrata; il portico in cemento. A ovest
//    il cortile ribassato (1.5 m) col seminterrato, il muretto con la recinzione a spina e i crespi rossi lungo la strada,
//    la discesa dalla strada; dietro il prato, la casetta prefabbricata, le sedie bianche, le tuie. A est il giardino col
//    cancello ad arco.
//  - condominio (367670540): tre piani, la torre bianca a nord con le logge sovrapposte, il blocco tortora, il terrazzo
//    con le fioriere sopra lo show-room vetrato del piano terra; i balconi a scatola sui fianchi; il piazzale con i
//    paracarri, l'aiuola di spiree gialle lungo la strada; la rampa dei garage a ovest con le ringhiere bianche e la
//    tettoia scura; i cassonetti colorati e il cipresso.
//  - annessi: la casetta di cemento in fondo al fosso (367672657), il garage della casa arancione (367671217).
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { addGroundHole, addGroundLayer, addRaised } from './underpass.js';
import { surface, I, geo, shade, framesOf, fromEnd, extrude, win, french, rail, roof, flatRoof, chimney, antenna, pipe } from './casekit.js';

export const OS_IDS = { UFFICI: 367675219, ARANCIONE: 367670225, GIALLA_O: 367671506, CONDOMINIO: 367670540, ANN_FOSSO: 367672657, ANN_ARANCIO: 367671217 };

// ---------------------------------------------------------------- terne (come in romaovest.js) e quote del suolo
const frame = (O, ang) => {
  const c = Math.cos(ang), s = Math.sin(ang), p = (u, v) => [O[0] + u * c - v * s, O[1] + u * s + v * c];
  const uv = (x, y) => { const dx = x - O[0], dy = y - O[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  return { p, uv, ang, M: new THREE.Matrix4().makeRotationY(ang).setPosition(O[0], 0, -O[1]), R: (u0, u1, v0, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)] };
};
const fac = (kit, R, k, fn) => { const e = framesOf(R)[k]; kit.base = e.M; fn(fromEnd(e, R[[0, 1, 3, 0][k]]), e.L); I(kit); };
const span = (t, a, b) => { const p = t(a), q = t(b); return p < q ? [p, q] : [q, p]; };
const tube = (kit, A, B, r = 0.024, col = '#2a2a28') => { const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); geo(kit, 'metal', g, col, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); };
const done = (bd, h, hc = h) => { bd.h = h; if (bd.collider) bd.collider.height = hc; };
// aperture sporgenti di pochi centimetri dal filo del muro pieno (dentro l'estruso sfarfallerebbero o sparirebbero)
const wn_ = (kit, x, y, w, h, o = {}) => win(kit, x, y, w, h, { recess: -0.03, ...o });
const fr_ = (kit, x, y, w, h, o = {}) => french(kit, x, y, w, h, { recess: -0.03, ...o });
function sdoor(kit, x, y, w, h, col, o = {}) { // porta in superficie: anta, vetro o specchiature, telaio, maniglia, soglia
  const fc = o.frame ?? shade(col, 0.8), a = x - w / 2, b = x + w / 2;
  kit.box('matte', col, a, b, y, y + h, 0.0, 0.03);
  if (o.glazed) { kit.box('glass', '#2e3a42', a + 0.14, b - 0.14, y + h * 0.32, y + h - 0.18, 0.03, 0.036); for (const yy of [y + h * 0.32 - 0.04, y + h - 0.18]) kit.box('matte', col, a + 0.1, b - 0.1, yy, yy + 0.04, 0.03, 0.05); }
  if (o.panels) for (const yy of [y + 0.2, y + h * 0.52]) kit.box('matte', shade(col, 0.86), a + 0.14, b - 0.14, yy, yy + h * 0.3, 0.03, 0.045);
  kit.box('matte', fc, a - 0.07, a + 0.02, y, y + h + 0.07, 0.0, 0.065); kit.box('matte', fc, b - 0.02, b + 0.07, y, y + h + 0.07, 0.0, 0.065); kit.box('matte', fc, a - 0.07, b + 0.07, y + h, y + h + 0.07, 0.0, 0.065);
  kit.box('metal', o.handle ?? '#c9cccf', b - 0.22, b - 0.18, y + 0.95, y + (o.bar ? 1.75 : 1.1), 0.03, 0.09);
  if (o.step !== null) kit.box('matte', o.step ?? '#cfcac0', a - 0.12, b + 0.12, y - 0.16, y + 0.01, -0.02, 0.32);
}
const c01 = (t) => Math.max(0, Math.min(1, t));
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

const FA = frame([0, 0], 0);                     // assi: u verso est, v verso nord
const FC = frame([-703.7, -171.9], 0.2694);      // condominio: u lungo il fronte nord verso est, v verso la strada

// fra uffici e casa arancione: rampa d'asfalto (x > -634.6) che scende di 2.4 m in 15 m, sterrato (-637.6..-634.6) che
// scende di 1.2 m, fosso (-640.2..-637.6) profondo 2.2 m fino a y -176, poi colmato alla quota dello sterrato
const BZ = { x0: -640.2, x1: -630.2, y0: -186.0, y1: -160.5 }, BX = -646.2; // davanti al corpo est della casa il fosso si allarga fin sotto il ponticello
const sB = (y) => c01((BZ.y1 - y) / 15);
const rampY = (y) => -2.4 * sB(y), trackY = (y) => -1.2 * sB(y);
const depthB = (x, y) => (x > -634.6 ? rampY(y) : x > -637.6 || y < -168.5 ? trackY(y) : -2.2); // il fosso profondo è solo davanti al corpo est della casa arancione: lungo il fianco c'è il prato
// cortile ribassato a ovest della casa gialla: discesa dalla strada (x -683.2..-677.8), piano a -1.5, prato che risale
const YPOLY = [[-683.2, -158.6], [-677.8, -158.6], [-677.8, -161.9], [-667.6, -161.9], [-667.6, -168.8], [-671.4, -168.8], [-671.4, -177.15], [-664.5, -177.15], [-664.5, -200.0], [-680.4, -200.0], [-683.2, -190.5]]; // a ovest segue il fianco obliquo del condominio
const YD = -1.5;
const depthY = (x, y) => (x < -677.8 && y > -167 ? YD * c01((-158.6 - y) / 8.4) : y < -192 ? YD * c01((y + 200) / 8) : x > -671.4 && y > -168.8 ? YD * c01((-667.6 - x) / 3.8) : YD); // davanti alla parte ovest: rampa che scende verso ovest
// rampa dei garage del condominio, lungo il fianco ovest
const RPOLY = FC.R(-7.6, -1.5, -27.0, -5.0), RD = -2.8;
const depthR = (x, y) => { const [, v] = FC.uv(x, y); return RD * c01((-5.0 - v) / 16); };
const ZONES = [
  { poly: [[BZ.x0, BZ.y0], [BZ.x1, BZ.y0], [BZ.x1, BZ.y1], [BX, BZ.y1], [BX, -168.5], [BZ.x0, -168.5]], f: depthB },
  { poly: YPOLY, f: depthY },
  { poly: RPOLY, f: depthR },
];
export const osY = (x, y) => { for (const z of ZONES) if (inPoly(x, y, z.poly)) return z.f(x, y); return 0; };
const BRIDGE = { x0: -646.2, x1: -644.4, y0: -168.45, y1: -158.4 }; // il ponticello: dalla strada scavalca il fosso fino alla porta est della loggia
export function prepareOvestStaz() {
  for (const z of ZONES) addGroundHole(z.poly);
  addGroundLayer((x, zz) => { const y = -zz; for (const z of ZONES) if (inPoly(x, y, z.poly)) return z.f(x, y); return null; });
  addRaised({ box: [BRIDGE.x0, -BRIDGE.y1, BRIDGE.x1, -BRIDGE.y0], h: (x, z) => (x >= BRIDGE.x0 && x <= BRIDGE.x1 && -z >= BRIDGE.y0 && -z <= BRIDGE.y1 ? 0.08 : null) }); // la soletta sopra il fosso
  addRaised({ box: [-631.45, 167.9, -630.05, 178.0], h: (x, z) => (x >= -631.45 && x <= -630.05 && z >= 167.9 && z <= 178.0 ? 0.06 : null) });                    // il ballatoio degli uffici
}

// ================================================================ uffici azzurri (367675219)
function uffici(kit, bd, ctx) {
  const BL = '#8ea4dc', BD = '#7a8fc8', WH = '#f1f0ea', FR = '#1e2226', H = 6.8;
  const RA = FA.R(-630.05, -608.0, -178.0, -167.9), RA2 = FA.R(-629.9, -621.1, -183.05, -178.0);
  // il volume si interrompe davanti all'ingresso vetrato (m 10.5..14.6 dallo spigolo ovest), rientrato di 0.7 m
  for (const r of [FA.R(-630.05, -619.55, -178.0, -167.9), FA.R(-619.55, -615.45, -178.0, -168.6), FA.R(-615.45, -608.0, -178.0, -167.9), RA2]) extrude(kit, r, -2.5, H, 'plaster', BL);
  const R = roof(kit, RA, H, { eave: 0.95, pitch: 0.26, col: '#94604c', fascia: WH, fasciaH: 0.5, soffit: WH, gutter: '#9a8a80' });
  roof(kit, RA2, H, { eave: 0.6, pitch: 0.26, col: '#94604c', fascia: WH, fasciaH: 0.5, soffit: WH, gutter: '#9a8a80' });
  const shop = (B, a, b, n = 3) => { // vetrina a telaio scuro con il sopraluce
    B('dark', '#20262a', a, b, 0.5, 2.95, 0.0, 0.02); B('glass', '#3e4e58', a + 0.06, b - 0.06, 0.56, 2.9, 0.02, 0.03);
    for (const y of [0.5, 2.36, 2.88]) B('matte', FR, a, b, y, y + 0.07, 0.02, 0.07);
    for (let k = 0; k <= n; k++) { const x = a + (b - a) * k / n; B('matte', FR, x - 0.04, x + 0.04, 0.5, 2.95, 0.02, 0.07); }
    B('matte', '#d8dce0', a + 0.1, b - 0.1, 0.45, 0.5, 0.0, 0.12); };
  const wn = { frame: FR, glass: '#2a3438', shut: { type: 'none' }, mull: 0, sill: WH, grate: '#2a2e32' };
  const eN = framesOf(RA)[2], tN = fromEnd(eN, RA[3]);
  fac(kit, RA, 2, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    for (const [a, b] of [[-0.05, 10.5], [14.6, L + 0.05]]) { B('matte', BD, a, b, 0, 0.5, 0, 0.03); B('matte', WH, a, b, 2.95, 3.4, 0, 0.12); } // zoccolo e marcapiano (non davanti alla vetrata)
    B('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1);                               // fascia sotto la gronda
    for (const m of [0.25, 5.25, 10.25, 14.85, 18.85, L - 0.25]) B('matte', WH, m - 0.25, m + 0.25, 0, H, 0, 0.15); // lesene
    shop(B, 0.5, 5.0); shop(B, 5.5, 10.0); shop(B, 15.1, 18.6); shop(B, 19.1, L - 0.5, 2);
    // ingresso a tutta altezza, rientrato, con la vetrata sfaccettata e la griglia scura
    { const a = 10.5, b = 14.6, d = 0.7, ia = 11.15, ib = 13.95, [xa, xb] = span(t, ia, ib);
      kit.box('glass', '#41525c', xa, xb, 0.05, 6.15, -d + 0.005, -d + 0.02);
      for (let k = 0; k <= 4; k++) { const x = xa + (xb - xa) * k / 4; kit.box('matte', FR, x - 0.04, x + 0.04, 0.05, 6.2, -d + 0.01, -d + 0.07); }
      for (const y of [0.05, 2.45, 3.2, 3.32, 4.7, 6.1]) kit.box('matte', FR, xa, xb, y, y + 0.08, -d + 0.01, -d + 0.07);
      for (const [p, q] of [[a, ia], [ib, b]]) { const x0 = t(p), x1 = t(q), z0 = 0.0, z1 = -d, Lf = Math.hypot(x1 - x0, z1 - z0), an = Math.atan2(-(z1 - z0), x1 - x0);
        const g = new THREE.BoxGeometry(Lf, 6.15, 0.02); g.rotateY(an); geo(kit, 'glass', g, '#41525c', (x0 + x1) / 2, 3.1, (z0 + z1) / 2);
        for (const y of [0.05, 2.45, 3.2, 4.7, 6.1]) { const h = new THREE.BoxGeometry(Lf, 0.08, 0.06); h.rotateY(an); geo(kit, 'matte', h, FR, (x0 + x1) / 2, y + 0.04, (z0 + z1) / 2); }
        const v = new THREE.BoxGeometry(0.08, 6.15, 0.08); geo(kit, 'matte', v, FR, x0, 3.1, z0 - 0.04); }
      const [da, db] = span(t, 11.9, 13.2); kit.box('glass', '#55666e', da, db, 0.05, 2.4, -d + 0.02, -d + 0.035); kit.box('matte', FR, (da + db) / 2 - 0.03, (da + db) / 2 + 0.03, 0.05, 2.4, -d + 0.02, -d + 0.07); // porta a due ante
      for (const x of [(da + db) / 2 - 0.12, (da + db) / 2 + 0.12]) kit.box('metal', '#b8bcc0', x - 0.015, x + 0.015, 0.8, 1.9, -d + 0.06, -d + 0.1); // maniglioni
      { const [p0, p1] = span(t, a, b); kit.box('matte', WH, p0, p1, 6.15, 6.25, -d, 0.0); kit.box('matte', '#c8c6c0', p0, p1, 0.0, 0.05, -d, 0.45); kit.box('dark', '#2a2a2a', da - 0.2, db + 0.2, 0.05, 0.06, -d + 0.05, 0.3); } // soffitto, soglia e zerbino
      B('dark', '#2a2c2e', 14.85 - 0.12, 14.85 + 0.12, 1.25, 1.6, 0.15, 0.17); B('metal', '#b8bcc0', 10.25 - 0.1, 10.25 + 0.1, 1.9, 2.2, 0.15, 0.17); } // citofono e targhetta
    // piano di sopra: coppie di finestrelle strette con le grate nelle campate esterne
    for (const c of [5.25, 18.85]) for (const dx of [-0.6, 0.6]) wn_(kit, t(c + dx), 3.75, 0.58, 2.1, wn); // ai due lati delle lesene
    { const [a, b] = span(t, 18.25 - 0.2, 18.25 + 0.2); kit.box('matte', '#e8e8e4', a, b, 3.82, 4.32, 0.06, 0.1); } // condizionatore dietro la grata
    // insegna della pizzeria sulla vetrina, il disegno della pizza sul vetro, i due faretti
    B('matte', '#1a1a1a', 5.9, 9.6, 3.42, 3.92, 0.12, 0.16);
    { const x = t(8.0); const g = new THREE.TorusGeometry(0.42, 0.025, 6, 28); geo(kit, 'matte', g, '#f2f2ee', x, 1.45, 0.035);
      for (let k = 0; k < 3; k++) { const s = new THREE.BoxGeometry(0.84, 0.02, 0.01); s.rotateZ(k * Math.PI / 3); geo(kit, 'matte', s, '#f2f2ee', x, 1.45, 0.036); } }
    for (const m of [6.6, 8.9]) { B('metal', '#2a2a2a', m - 0.02, m + 0.02, 3.92, 4.15, 0.12, 0.45); B('metal', '#2a2a2a', m - 0.06, m + 0.06, 3.9, 3.98, 0.4, 0.55); }
    pipe(kit, t(0.05), 0, H - 0.4, '#d8d8d4'); pipe(kit, t(L - 0.05), 0, H - 0.4, '#d8d8d4');
  });
  ctx?.sign?.({ M: eN.M }, tN(7.75), 3.67, 0.17, 3.5, 0.44, 'PIZZERIA', { bg: '#1a1a1a', fg: '#f2f0ea', font: 'bold 72px Arial' });
  // fianco ovest: piano terra a quota del ballatoio, finestrelle in fila di sopra, seminterrato sulla rampa
  fac(kit, RA, 3, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('matte', WH, -0.05, L + 0.05, 2.95, 3.4, 0, 0.12); B('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1); B('matte', BD, 0, L, -2.5, 0.0, 0, 0.02);
    for (const m of [0.25, L - 0.25]) B('matte', WH, m - 0.25, m + 0.25, -2.5, H, 0, 0.15);
    shop(B, 6.6, 9.6, 2); sdoor(kit, t(4.4), 0.02, 1.0, 2.3, '#2a2e32', { glazed: true, frame: FR, step: '#c8c6c0' }); wn_(kit, t(2.2), 0.9, 1.2, 1.4, { ...wn, grate: null, mull: 1 });
    for (const m of [1.4, 3.1, 4.8, 6.5, 8.2]) wn_(kit, t(m), 4.1, 0.75, 1.05, { ...wn, grate: null });
    for (const m of [3.6, 6.6]) wn_(kit, t(m), -1.6, 1.2, 0.8, { ...wn, sill: '#a8aab0' });                     // finestre del seminterrato
    pipe(kit, t(0.6), -2.4, H - 0.4, '#d8d8d4'); });
  fac(kit, RA2, 3, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('matte', WH, -0.05, L + 0.05, 2.95, 3.4, 0, 0.12); B('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1); B('matte', BD, 0, L, -2.5, -2.0, 0, 0.03);
    B('matte', '#8a8e92', 0.7, 3.9, -2.45, -0.3, 0, 0.03); for (let y = -2.25; y < -0.35; y += 0.22) B('matte', '#7a7e82', 0.75, 3.85, y, y + 0.02, 0.03, 0.04); // sezionale del magazzino
    wn_(kit, t(2.3), 0.9, 1.2, 1.4, { ...wn, grate: null, mull: 1 }); wn_(kit, t(2.3), 4.1, 0.75, 1.05, { ...wn, grate: null }); });
  fac(kit, RA, 1, (t, L) => { kit.box('matte', BD, 0, L, -0.3, 0.5, 0, 0.03); kit.box('matte', WH, -0.05, L + 0.05, 2.95, 3.4, 0, 0.12); kit.box('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1);
    for (const m of [2.2, 5.0, 7.8]) { wn_(kit, t(m), 4.1, 0.9, 1.2, { ...wn, grate: null }); wn_(kit, t(m), 0.9, 1.1, 1.4, { ...wn, mull: 1 }); } });
  fac(kit, RA, 0, (t, L) => { kit.box('matte', BD, 0, L, -2.5, 0.5, 0, 0.03); kit.box('matte', WH, -0.05, L + 0.05, 2.95, 3.4, 0, 0.12); kit.box('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1);
    for (const m of [10.5, 13.5, 16.5, 19.5]) { wn_(kit, t(m), 4.1, 0.9, 1.2, { ...wn, grate: null }); wn_(kit, t(m), 0.9, 1.1, 1.4, { ...wn, mull: 1 }); }
    sdoor(kit, t(15.0), 0.02, 0.95, 2.2, '#5a6068', {}); });
  for (const k of [0, 1]) fac(kit, RA2, k, (t, L) => { kit.box('matte', BD, 0, L, -2.5, 0.5, 0, 0.03); kit.box('matte', WH, -0.05, L + 0.05, 2.95, 3.4, 0, 0.12); kit.box('matte', WH, -0.05, L + 0.05, 6.2, H, 0, 0.1);
    wn_(kit, t(L / 2), 4.1, 0.9, 1.2, { ...wn, grate: null }); });
  // comignoli grigi, antenna sul comignolo est, parabola sul comignolo ovest
  chimney(kit, -613.4, -171.6, H, R.top + 1.1, { col: '#d0ceca', style: 'slab', cap: '#8a8a86', w: 0.75, d: 0.6 });
  chimney(kit, -625.6, -172.6, H, R.top + 1.1, { col: '#d0ceca', style: 'slab', cap: '#8a8a86', w: 0.75, d: 0.6 });
  antenna(kit, -613.0, -171.9, R.top + 1.1, 2.6);
  { I(kit); const g = new THREE.CylinderGeometry(0.36, 0.3, 0.08, 20); g.rotateX(Math.PI / 2 - 0.5); geo(kit, 'metal', g, '#ecece8', -625.4, R.top + 1.45, 172.0); kit.box('metal', '#9a9ea2', -625.43, -625.37, R.top + 0.9, R.top + 1.4, 172.25, 172.35); }
  done(bd, R.top + 1.2, H);
}

// ================================================================ casa arancione (367670225)
function arancione(kit, bd) {
  const OR = '#e4883a', OL = '#eba454', YF = '#e8c650', BR = '#5e3c24', GR = '#2f6a4a', DP = '#4a3428', H = 8.4, B0 = -2.3;
  const RW = FA.R(-654.4, -649.8, -179.5, -168.8), RM = FA.R(-649.8, -645.2, -179.45, -170.0), RE = FA.R(-645.2, -640.4, -177.0, -168.5), RX = FA.R(-654.2, -650.1, -181.75, -179.5);
  for (const r of [RW, RE]) extrude(kit, r, B0, H, 'plaster', OR); extrude(kit, RM, B0, H - 0.6, 'plaster', OR);
  extrude(kit, RX, 0, 3.0, 'plaster', OR); flatRoof(kit, RX, 3.0, { fascia: DP, over: 0.2, th: 0.18, top: '#7a7670', fasciaH: 0.15 });
  const ro = { eave: 0.6, pitch: 0.32, col: '#8a5644', fascia: DP, fasciaH: 0.22, soffit: '#d08a46', gutter: DP }; // tre padiglioni: quello della loggia più basso
  const R = roof(kit, RW, H, ro); roof(kit, RE, H, ro); roof(kit, FA.R(-649.8, -645.2, -179.45, -170.0), H - 0.6, { ...ro, eave: 0.5 });
  const wb = (closed, sh = BR) => ({ frame: '#f2efe6', sill: '#d8d0bc', shut: { type: 'roller', col: sh, closed }, mull: 1, surround: { col: YF, w: 0.08 } });
  const plinth = (t, L, y0 = 0) => kit.box('matte', '#8a8680', 0, L, y0, 0.3, 0, 0.03);
  // fronte ovest (a destra di chi guarda): una finestra per piano, le due finestrelle in alto
  fac(kit, RW, 2, (t, L) => { plinth(t, L); wn_(kit, t(1.9), 0.85, 1.55, 1.4, wb(0.72)); wn_(kit, t(1.9), 3.5, 1.55, 1.5, wb(0.96));
    for (const m of [1.45, 2.35]) wn_(kit, t(m), 6.5, 0.7, 0.55, { ...wb(0), shut: { type: 'none' }, mull: 0 });
    pipe(kit, t(L - 0.12), 0, H - 0.3, DP); });
  // loggia centrale rientrata: due porte di legno, il pilastrino, il poggiolo a colonnine bianche coi gerani, la tettoia di legno
  fac(kit, RM, 2, (t, L) => { const B = (mat, c, a, b, y0, y1, z0, z1) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0, z1);
    B('plaster', OL, 0, L, 0, H - 1.0, 0, 0.01); plinth(t, L);
    sdoor(kit, t(1.15), 0.02, 1.0, 2.35, '#6a4428', { panels: true, frame: BR, step: '#b8b0a0' }); sdoor(kit, t(3.45), 0.02, 1.0, 2.3, '#3a2a20', { glazed: true, frame: BR, step: '#b8b0a0' });
    for (const m of [0.45, 4.15]) B('metal', '#c8c8c4', m - 0.08, m + 0.08, 1.25, 1.5, 0.01, 0.04); // campanelli
    B('plaster', OR, 2.15, 2.45, 0, 2.85, 0, 1.25);                                                 // pilastrino sotto il poggiolo
    // poggiolo
    { const y = 2.85, d = 1.4, [x0, x1] = span(t, -0.2, L + 0.2); kit.box('matte', '#ece8de', x0, x1, y, y + 0.2, 0, d); kit.box('matte', '#d8d4ca', x0, x1, y - 0.06, y, d - 0.08, d);
      const bal = (xa, xb, z) => { for (let x = xa + 0.08; x < xb - 0.04; x += 0.14) { kit.box('matte', '#f4f2ec', x - 0.03, x + 0.03, y + 0.2, y + 1.0, z - 0.03, z + 0.03); kit.box('matte', '#f4f2ec', x - 0.05, x + 0.05, y + 0.45, y + 0.7, z - 0.05, z + 0.05); } };
      bal(x0, x1, d - 0.1); kit.box('matte', '#f4f2ec', x0, x1, y + 0.98, y + 1.1, d - 0.2, d); kit.box('matte', '#f4f2ec', x0, x1, y + 0.2, y + 0.28, d - 0.18, d - 0.02);
      const xm = t(2.3); kit.box('matte', '#f4f2ec', xm - 0.15, xm + 0.15, y + 0.2, y + 1.1, d - 0.25, d);           // pilastrino centrale
      for (const xx of [x0 + 0.06, x1 - 0.06]) for (let z = 0.2; z < d - 0.2; z += 0.14) kit.box('matte', '#f4f2ec', xx - 0.03, xx + 0.03, y + 0.2, y + 1.0, z - 0.03, z + 0.03);
      for (const m of [0.6, 1.7, 2.9, 4.0]) { const x = t(m); kit.box('matte', '#b5643c', x - 0.2, x + 0.2, y + 1.1, y + 1.28, d - 0.2, d); for (let k = 0; k < 6; k++) kit.box('matte', k % 2 ? '#d83a6a' : '#3e6a2e', x - 0.22 + k * 0.08, x - 0.16 + k * 0.08, y + 1.26, y + 1.42 + (k % 3) * 0.04, d - 0.2, d); } } // gerani
    fr_(kit, t(3.45), 3.05, 1.0, 2.25, { frame: '#f2efe6', shut: { type: 'none' }, mull: 1 }); fr_(kit, t(1.15), 3.05, 1.0, 2.25, { frame: BR, glass: '#3a2a20', shut: { type: 'none' }, mull: 0 });
    // tettoia di legno: travi, mensole, falda in coppi
    { const y = 5.6, d = 1.7, [x0, x1] = span(t, -0.45, L + 0.45); kit.box('matte', '#4a3020', x0, x1, y, y + 0.22, 0, d); for (let x = x0 + 0.1; x < x1; x += 0.45) kit.box('matte', '#3a2418', x - 0.05, x + 0.05, y - 0.14, y, 0, d + 0.12);
      for (const x of [x0 + 0.3, x1 - 0.3]) { const g = new THREE.BoxGeometry(0.1, 0.8, 0.1); g.rotateX(0.75); geo(kit, 'matte', g, '#3a2418', x, y - 0.35, 0.35); }
      const g = new THREE.BoxGeometry(x1 - x0 + 0.1, 0.07, d + 0.25); g.rotateX(0.32); geo(kit, 'roof', g, '#8a5644', (x0 + x1) / 2, y + 0.5, d / 2); }
  });
  // fronte est: pieno, col contatore e il pluviale
  fac(kit, RE, 2, (t, L) => { plinth(t, L); pipe(kit, t(0.12), 0, H - 0.3, DP); kit.box('matte', '#b8b4aa', ...span(t, 0.9, 1.6), 0.5, 1.6, 0, 0.2); // contatore
    kit.box('matte', '#8a8680', 0, L, B0, 0.0, 0, 0.03); }); // sul fosso: il muro scende fino al fondo
  // fianco est sul fosso: tapparelle verdi, le tendine marroni al piano terra, le finestre del seminterrato
  fac(kit, RE, 1, (t, L) => { kit.box('matte', '#8a8680', 0, L, B0, 0.3, 0, 0.03);
    for (const m of [2.2, 6.3]) { wn_(kit, t(m), 0.8, 1.0, 1.25, wb(0.5)); wn_(kit, t(m), 3.45, 1.1, 1.45, wb(1.0, GR)); wn_(kit, t(m), 6.05, 1.1, 1.45, wb(1.0, GR));
      const [a, b] = span(t, m - 0.65, m + 0.65), g = new THREE.BoxGeometry(b - a, 0.04, 0.6); g.rotateX(0.5); g.translate((a + b) / 2, 2.3, 0.3); kit.add('matte', g, '#6a3a22'); } // tendina
    wn_(kit, t(4.25), 7.4, 0.5, 0.45, { ...wb(0), shut: { type: 'none' }, mull: 0 });
    pipe(kit, t(0.12), B0, H - 0.3, DP); });
  fac(kit, RW, 3, (t, L) => { plinth(t, L); for (const m of [2.3, 5.8, 9.0]) { wn_(kit, t(m), 0.9, 1.1, 1.3, wb(0.6)); wn_(kit, t(m), 3.55, 1.1, 1.45, wb(0.9)); wn_(kit, t(m), 6.3, 0.9, 1.0, wb(0.9)); } });
  for (const [r, k] of [[RE, 0], [RM, 0], [RW, 0]]) fac(kit, r, k, (t, L) => { plinth(t, L); if (L > 3) for (const m of [L / 2]) { wn_(kit, t(m), 3.55, 1.0, 1.4, wb(0.8, GR)); wn_(kit, t(m), 6.3, 0.9, 1.0, wb(0.8, GR)); } });
  fac(kit, RX, 3, (t, L) => { wn_(kit, t(L / 2), 0.9, 0.9, 1.1, wb(0.6)); });
  // comignolo, canna fumaria nera alta sul fianco ovest, antenna
  chimney(kit, -652.0, -175.8, H, R.top + 0.9, { col: OR, style: 'cotto', cap: '#8a5644', w: 0.55, d: 0.5 });
  { I(kit); const g = new THREE.CylinderGeometry(0.09, 0.09, R.top + 2.4 - 2.5, 10); geo(kit, 'metal', g, '#1e1e1e', -654.55, (R.top + 2.4 + 2.5) / 2, 170.2); const c = new THREE.ConeGeometry(0.18, 0.2, 10); geo(kit, 'metal', c, '#1e1e1e', -654.55, R.top + 2.5, 170.2);
    for (const y of [3.0, 5.5, 7.8]) kit.box('metal', '#1e1e1e', -654.55, -654.4, y - 0.03, y + 0.03, 170.17, 170.23); }
  antenna(kit, -646.8, -173.5, R.top - 0.3, 2.4);
  done(bd, R.top + 0.9, H);
}

// ================================================================ casa gialla (367671506)
function gialla(kit, bd) {
  const YE = '#e9d47e', GY = '#c4c4be', PL = '#a6a8a4', BR = '#5a3a26', WD = '#8a5a30', DK = '#2a2a28';
  const RE = FA.R(-667.6, -660.3, -177.15, -168.8), RW = FA.R(-671.4, -667.6, -177.15, -168.8), TOP = 5.8;
  extrude(kit, RE, -0.4, TOP, 'plaster', YE); extrude(kit, RW, YD - 0.1, TOP, 'plaster', YE);
  // due falde sfalsate: quella est lunga sale verso ovest fino al colmo, quella ovest più corta scende verso il cortile
  const pE = 0.40, pW = 0.42, eE = 5.85, xEe = -659.4, xEr = -668.2, xWr = -667.3, hWr = 8.75, xWe = -672.3;
  const hE = (x) => eE + (xEe - x) * pE, hW = (x) => hWr - (xWr - x) * pW, z0 = 168.0, z1 = 178.0;
  const gable = (pts) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: 8.35, bevelEnabled: false }); g.translate(0, 0, 168.8); I(kit); kit.add('plaster', g, GY); };
  gable([[-660.3, TOP], [-660.3, hE(-660.3)], [-667.6, hE(-667.6)], [-667.6, TOP]]);
  gable([[-667.6, TOP], [-667.6, hW(-667.6)], [-671.4, hW(-671.4)], [-671.4, TOP]]);
  const slope = (xa, xb, ha, hb) => { const L = Math.hypot(xb - xa, hb - ha), an = Math.atan2(hb - ha, xb - xa), cx = (xa + xb) / 2, cy = (ha + hb) / 2;
    I(kit); let g = new THREE.BoxGeometry(L, 0.16, z1 - z0); g.rotateZ(an); geo(kit, 'roof', g, '#8a5a48', cx, cy + 0.1, (z0 + z1) / 2);
    g = new THREE.BoxGeometry(L, 0.03, z1 - z0); g.rotateZ(an); geo(kit, 'matte', g, '#e4ded2', cx, cy - 0.0, (z0 + z1) / 2);                              // tavolato chiaro
    for (const z of [z0 + 0.02, z1 - 0.02]) { g = new THREE.BoxGeometry(L, 0.26, 0.05); g.rotateZ(an); geo(kit, 'matte', g, '#4a3424', cx, cy + 0.05, z); }  // scossaline di testa
    const n = Math.round(Math.abs(xb - xa) / 1.1); for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, h = ha + (hb - ha) * k / n; kit.box('matte', '#b8986c', x - 0.06, x + 0.06, h - 0.2, h - 0.02, z0, z1); } // arcarecci a vista
    return an; };
  slope(xEe, xEr, eE, hE(xEr)); slope(xWr, xWe, hWr, hW(xWe));
  { I(kit); for (const [x, h] of [[xEe - 0.05, eE - 0.05], [xWe + 0.05, hW(xWe) - 0.05]]) { const g = new THREE.CylinderGeometry(0.07, 0.07, z1 - z0, 8, 1, true); g.rotateX(Math.PI / 2); geo(kit, 'metal', g, '#6a5040', x, h, (z0 + z1) / 2); } } // grondaie
  const wb = (closed) => ({ frame: BR, sill: '#b8b4a8', shut: { type: 'roller', col: '#6a4a32', closed }, mull: 1, glass: '#2a3034' });
  // fronte est (portico, poggiolo di ferro a foglie)
  fac(kit, RE, 2, (t, L) => { const B = (mat, c, a, b, y0, y1, z0_, z1_) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0_, z1_);
    B('matte', PL, 0, L, -0.4, 0.15, 0, 0.03);
    wn_(kit, t(4.15), 0.95, 1.4, 1.35, wb(0.98)); sdoor(kit, t(1.35), 0.15, 1.05, 2.3, WD, { glazed: true, frame: BR, step: '#c8c4bc' }); B('matte', '#e8e6e0', 2.3, 2.5, 1.3, 1.55, 0, 0.04); // citofono
    wn_(kit, t(4.15), 3.4, 1.4, 1.4, wb(1.0)); fr_(kit, t(1.35), 3.12, 1.05, 2.25, { frame: WD, glass: '#2e3236', shut: { type: 'none' }, mull: 1 });
    { const g = new THREE.CircleGeometry(0.1, 14); geo(kit, 'matte', g, '#f0f0ea', t(2.15), 5.35, 0.02); }
    // poggiolo: soletta, ringhiera nera a rombi con le foglie, vasi di fiori
    { const y = 2.95, d = 1.0, [x0, x1] = span(t, 0.0, L - 1.55); kit.box('matte', '#dedad0', x0, x1, y, y + 0.17, 0, d); kit.box('matte', '#c8c4ba', x0, x1, y - 0.04, y, d - 0.06, d);
      const z = d - 0.05; for (const yy of [y + 0.2, y + 1.15]) kit.box('metal', DK, x0, x1, yy - 0.02, yy + 0.02, z - 0.02, z + 0.02);
      for (let x = x0 + 0.02; x <= x1; x += 1.2) kit.box('metal', DK, x - 0.025, x + 0.025, y + 0.17, y + 1.15, z - 0.025, z + 0.025);
      for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.6) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.018, 0.95, 0.018); g.rotateZ(sg * 0.56); geo(kit, 'metal', g, DK, x, y + 0.67, z); }
      for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.6) for (const [dx, dy, r] of [[0, 0.35, 0.6], [0.3, 0.68, -0.6], [0, 0.98, 0.4]]) { const g = new THREE.SphereGeometry(0.09, 6, 4); g.scale(1, 0.55, 0.25); g.rotateZ(r); geo(kit, 'metal', g, DK, x + dx, y + dy, z); } // foglie
      for (const xx of [x0 + 0.03, x1 - 0.03]) kit.box('metal', DK, xx - 0.02, xx + 0.02, y + 1.13, y + 1.17, 0, d);
      for (const m of [1.0, 3.0, 5.6]) { const x = t(m); kit.box('matte', '#b5643c', x - 0.18, x + 0.18, y + 1.17, y + 1.32, z - 0.1, z + 0.1); for (let k = 0; k < 5; k++) kit.box('matte', k % 2 ? '#d84a8a' : '#4a7a34', x - 0.2 + k * 0.08, x - 0.13 + k * 0.08, y + 1.3, y + 1.45 + (k % 2) * 0.05, z - 0.1, z + 0.1); } }
    pipe(kit, t(L - 0.12), 0, 6.0, '#6a5040'); });
  // fronte ovest: le finestre e il pannello grigio, sotto il seminterrato nel cortile ribassato
  fac(kit, RW, 2, (t, L) => { kit.box('matte', PL, ...span(t, 0, L), YD - 0.1, 0.45, 0, 0.03);
    wn_(kit, t(1.75), 0.95, 1.1, 1.3, wb(0.98)); wn_(kit, t(1.75), 3.4, 1.1, 1.4, wb(1.0)); kit.box('matte', '#b8b8b4', ...span(t, 0.12, 0.5), 0.85, 4.9, 0, 0.03);
    wn_(kit, t(1.9), YD + 0.4, 1.55, 0.75, { frame: WD, sill: '#a8a49a', shut: { type: 'none' }, mull: 2, glass: '#2a2e30' }); });
  fac(kit, RE, 1, (t, L) => { kit.box('matte', PL, 0, L, -0.4, 0.4, 0, 0.03); for (const m of [2.3, 6.0]) { wn_(kit, t(m), 0.95, 1.0, 1.3, wb(0.9)); wn_(kit, t(m), 3.4, 1.0, 1.3, wb(0.9)); } pipe(kit, t(0.12), 0, 6.0, '#6a5040'); });
  fac(kit, RW, 3, (t, L) => { const B = (mat, c, a, b, y0, y1, z0_, z1_) => kit.box(mat, c, ...span(t, a, b), y0, y1, z0_, z1_);
    B('matte', PL, 0, L, YD - 0.1, 0.45, 0, 0.03);
    for (const m of [2.3, 6.0]) { wn_(kit, t(m), 0.95, 1.0, 1.3, wb(0.95)); wn_(kit, t(m), 3.4, 1.0, 1.3, wb(0.95)); }
    for (const m of [3.6, 6.1]) wn_(kit, t(m), YD + 0.4, 1.0, 0.75, { frame: WD, sill: '#a8a49a', shut: { type: 'none' }, mull: 1, glass: '#2a2e30' });
    sdoor(kit, t(1.1), YD + 0.02, 0.9, 2.1, WD, { glazed: true, frame: BR, step: '#a8a49a' }); // porta del seminterrato con la tettoia in coppi
    { const [a, b] = span(t, 0.4, 1.8), g = new THREE.BoxGeometry(b - a, 0.06, 0.95); g.rotateX(0.3); g.translate((a + b) / 2, YD + 2.55, 0.45); kit.add('roof', g, '#8a5a48'); B('matte', '#4a3424', 0.4, 1.8, YD + 2.3, YD + 2.42, 0, 0.9); }
    { const x = t(0.35); const g = new THREE.CylinderGeometry(0.09, 0.09, 8.2 - YD, 10); geo(kit, 'metal', g, '#1e1e1e', x, (8.2 + YD) / 2, 0.16); const c = new THREE.ConeGeometry(0.18, 0.2, 10); geo(kit, 'metal', c, '#1e1e1e', x, 8.3, 0.16); } // canna fumaria nera
    pipe(kit, t(L - 0.15), YD, 6.4, '#6a5040'); });
  for (const r of [RE, RW]) fac(kit, r, 0, (t, L) => { kit.box('matte', PL, 0, L, YD - 0.1, 0.4, 0, 0.03); for (let m = 1.6; m < L - 0.8; m += 2.6) { wn_(kit, t(m), 0.95, 0.95, 1.25, wb(0.7)); wn_(kit, t(m), 3.4, 0.95, 1.25, wb(0.7)); } });
  chimney(kit, -666.9, -175.6, 8.0, hE(-666.9) + 1.0, { col: '#c8bca8', style: 'slab', cap: '#8a8680', w: 0.45, d: 0.45 });
  antenna(kit, -666.0, -171.6, hE(-666.0) - 0.1, 2.4);
  done(bd, hE(xEr) + 0.3, TOP);
}

// ================================================================ condominio (367670540)
function condominio(kit, bd) {
  const TP = '#a59b92', TD = '#8e857d', WH = '#ecebe6', GL = '#3a4a52', FR = '#2a2c2e', G1 = 3.5, F2 = 6.6, TOPH = 10.9;
  const NW = FC.R(0, 4.8, -4.6, 0), NR = FC.R(4.8, 6.7, -4.6, -2.47), NM = FC.R(6.7, 12.8, -4.6, -1.77), NE = FC.R(12.8, 14.2, -4.6, -4.13);
  const MB = FC.R(-1.5, 14.2, -49.4, -4.6), SA = FC.R(-0.15, 12.6, -54.6, -49.4);
  extrude(kit, MB, RD - 0.15, TOPH, 'plaster', WH); extrude(kit, SA, 0, 3.2, 'plaster', '#d8d6d0'); flatRoof(kit, SA, 3.2, { fascia: '#c8c6c0', over: 0.15, th: 0.15, top: '#7a7670' });
  for (const r of [NW, NR, NM, NE]) extrude(kit, r, -0.1, G1, 'plaster', '#5a5a5c');                             // piano terra vetrato
  extrude(kit, FC.R(0.45, 4.35, -4.6, -1.5), G1, TOPH, 'plaster', WH);                                               // torre bianca: fondo delle logge
  for (const [a, b] of [[0, 0.45], [4.35, 4.8]]) extrude(kit, FC.R(a, b, -4.6, 0), G1, TOPH, 'plaster', WH);       // fianchi della torre
  extrude(kit, NR, G1, TOPH - 0.3, 'plaster', '#d8d6d0'); extrude(kit, FC.R(6.7, 10.6, -4.6, -1.77), G1, TOPH, 'plaster', TP); // giunto e blocco tortora
  for (const y of [G1, F2, TOPH - 1.2]) extrude(kit, FC.R(0, 4.8, -1.5, 0), y, y + 0.35, 'plaster', WH);           // solette delle logge
  extrude(kit, FC.R(0, 4.8, -1.5, 0), TOPH - 1.2, TOPH, 'plaster', WH);
  // vetrine del piano terra e la fascia scura con lo sbalzo del primo solaio
  for (const r of [NW, NR, NM, NE]) fac(kit, r, 2, (t, L) => { const n = Math.max(1, Math.round(L / 1.6));
    kit.box('glass', GL, ...span(t, 0.05, L - 0.05), 0.1, 3.2, 0.0, 0.02); for (let k = 0; k <= n; k++) { const x = t(L * k / n); kit.box('matte', FR, x - 0.04, x + 0.04, 0.0, 3.25, 0, 0.06); }
    kit.box('matte', FR, ...span(t, 0, L), 0.0, 0.12, 0, 0.06); kit.box('matte', FR, ...span(t, 0, L), 2.65, 2.72, 0, 0.06); kit.box('matte', '#d4d2cc', ...span(t, -0.05, L + 0.05), 3.3, 3.75, 0, 0.55); kit.box('matte', '#4a4a4c', ...span(t, -0.05, L + 0.05), 3.2, 3.3, 0, 0.55); });
  fac(kit, NM, 2, (t, L) => { sdoor(kit, t(3.0), 0.02, 1.4, 2.6, FR, { glazed: true, step: '#b8b6b0' }); kit.box('matte', '#e8e6e0', ...span(t, 0.6, 2.2), 0.9, 2.2, -0.02, -0.01); }); // ingresso, pannello in vetrina
  // logge della torre: portefinestre in fondo, ringhiera di vetro, la fioriera coi fiori al primo piano
  { const LO = FC.R(0.45, 4.35, -1.5, 0);
    fac(kit, FC.R(0.45, 4.35, -4.6, -1.5), 2, (t, L) => { for (const y of [G1 + 0.35, F2 + 0.35]) { for (const m of [1.0, 2.9]) fr_(kit, t(m), y, 1.5, 2.3, { frame: FR, glass: GL, shut: { type: 'none' }, mull: 1 }); } });
    const eL = framesOf(FC.R(0.45, 4.35, -0.5, 0))[2]; kit.base = eL.M;
    for (const y of [G1 + 0.35, F2 + 0.35]) rail(kit, 0, eL.L, y, -0.08, 1.0, '#6a6e70', 'glass', { postStep: 1.3, glass: '#8a9aa0' });
    for (let x = 0.2; x < eL.L - 0.2; x += 0.5) { kit.box('matte', '#8a8682', x, x + 0.4, G1 + 0.35, G1 + 0.6, -0.4, -0.15); hedgeBox(kit, x, x + 0.4, G1 + 0.6, G1 + 0.95, -0.4, -0.15, x % 1 > 0.5 ? 'barberry' : 'box', { ends: [true, true] }); }
    I(kit); }
  // lati della torre, del giunto e del blocco tortora
  fac(kit, FC.R(6.7, 10.6, -4.6, -1.77), 2, (t, L) => { kit.box('matte', TD, ...span(t, 0, L), TOPH - 0.12, TOPH, 0, 0.06); });
  fac(kit, NR, 2, (t, L) => { for (const y of [G1 + 0.9, F2 + 0.9]) wn_(kit, t(L / 2), y, 0.7, 1.3, { frame: FR, glass: GL, shut: { type: 'none' }, mull: 0 }); });
  // terrazzo sopra lo show-room: fioriere con gli arbusti, ringhiera di vetro, portefinestre, balcone a scatola sopra
  { const T = FC.R(10.6, 14.2, -4.6, -1.77); flatRoof(kit, T, G1 + 0.25, { fascia: '#4a4a4c', over: 0.0, th: 0.12, top: '#9a948c', parapet: 0 });
    const eT = framesOf(T)[2]; kit.base = eT.M; rail(kit, 0, eT.L, G1 + 0.37, -0.1, 1.0, '#6a6e70', 'glass', { postStep: 1.2, glass: '#8a9aa0' });
    for (let x = 0.15; x < eT.L - 0.3; x += 1.2) { kit.box('matte', '#6a6662', x, x + 1.0, G1 + 0.37, G1 + 0.85, -0.75, -0.25); hedgeBox(kit, x + 0.05, x + 0.95, G1 + 0.85, G1 + 1.6, -0.75, -0.25, 'laurel', { ends: [true, true] }); }
    I(kit); }
  fac(kit, FC.R(10.6, 14.2, -49.4, -4.6), 2, (t, L) => { fr_(kit, t(1.0), G1 + 0.37, 1.3, 2.3, { frame: FR, glass: GL, shut: { type: 'none' }, mull: 1 }); fr_(kit, t(2.7), G1 + 0.37, 1.0, 2.3, { frame: FR, glass: GL, shut: { type: 'none' }, mull: 0 });
    kit.box('plaster', TP, ...span(t, -0.1, L + 0.2), F2, F2 + 0.25, 0, 1.3); kit.box('plaster', TP, ...span(t, -0.1, L + 0.2), F2 + 0.25, F2 + 1.3, 1.1, 1.3);   // balcone a scatola
    for (const s of [-0.1, L + 0.2]) kit.box('plaster', TP, ...span(t, s - 0.1, s + 0.1), F2 + 0.25, F2 + 1.3, 0, 1.3);
    { const [a, b] = span(t, -0.1, L + 0.2), g = new THREE.BoxGeometry(b - a, 0.08, 1.6); g.rotateX(-0.35); g.translate((a + b) / 2, F2 - 0.25, 0.75); kit.add('plaster', g, TD); } // intradosso inclinato
    fr_(kit, t(1.8), F2 + 0.25, 1.4, 2.3, { frame: FR, glass: GL, shut: { type: 'none' }, mull: 1 }); });
  // fianchi lunghi: piano terra grigio chiaro, balconi a scatola tortora a due piani, finestre fra i balconi
  const box = (t, m, y, w = 2.6, d = 1.2) => { const [a, b] = span(t, m - w / 2, m + w / 2); kit.box('plaster', TP, a, b, y - 0.22, y, 0, d); kit.box('plaster', TP, a, b, y, y + 1.05, d - 0.12, d);
    kit.box('plaster', TP, a, a + 0.12, y, y + 1.05, 0, d); kit.box('plaster', TP, b - 0.12, b, y, y + 1.05, 0, d); kit.box('matte', TD, a, b, y + 1.05, y + 1.1, d - 0.14, d + 0.02); };
  const side = (t, L, k) => { kit.box('plaster', '#d4d2cc', 0, L, k === 3 ? RD - 0.15 : -0.2, G1, 0, 0.02); kit.box('matte', TD, 0, L, G1 - 0.05, G1 + 0.2, 0, 0.06); kit.box('matte', TD, 0, L, TOPH - 0.12, TOPH, 0, 0.06);
    for (let m = 3.2; m < L - 2; m += 5.6) {
      for (const y of [G1 + 0.2, F2 + 0.2]) { fr_(kit, t(m), y, 1.0, 2.3, { frame: FR, glass: GL, shut: { type: 'roller', col: '#c8c6c0', closed: 0.25 }, mull: 0 }); box(t, m, y); wn_(kit, t(m + 2.8), y + 0.9, 1.0, 1.3, { frame: FR, glass: GL, shut: { type: 'roller', col: '#c8c6c0', closed: 0.3 }, mull: 1, sill: '#c8c6c0' }); }
      wn_(kit, t(m), 0.9, 1.2, 1.3, { frame: FR, glass: GL, shut: { type: 'roller', col: '#c8c6c0', closed: 0.4 }, mull: 1, sill: '#c8c6c0' }); } };
  fac(kit, MB, 1, (t, L) => side(t, L, 1));
  fac(kit, MB, 3, (t, L) => { side(t, L, 3); const [a, b] = span(t, 22.6, 27.0); kit.box('matte', '#8a8e92', a, b, RD + 0.02, RD + 2.4, 0, 0.04); for (let y = RD + 0.2; y < RD + 2.35; y += 0.25) kit.box('matte', '#7a7e82', a + 0.03, b - 0.03, y, y + 0.02, 0.04, 0.05); // basculante dei garage
    kit.box('matte', '#bdb9ae', a - 0.25, b + 0.25, RD + 2.4, RD + 2.65, 0, 0.3); });
  fac(kit, MB, 0, (t, L) => { kit.box('matte', TD, 0, L, TOPH - 0.12, TOPH, 0, 0.06); for (const m of [3.0, 7.8, 12.6]) for (const y of [0.9, G1 + 1.1, F2 + 1.1]) wn_(kit, t(m), y, 1.0, 1.3, { frame: FR, glass: GL, shut: { type: 'roller', col: '#c8c6c0', closed: 0.5 }, mull: 1 }); });
  // tetto piano: copertina, ringhiere del terrazzo sul tetto, torrini
  for (const r of [MB, FC.R(0, 4.8, -4.6, 0), FC.R(6.7, 10.6, -4.6, -1.77)]) { extrude(kit, r, TOPH, TOPH + 0.08, 'matte', '#8a8680'); }
  for (const [r, ks] of [[MB, [0, 1, 3]], [FC.R(0, 10.6, -4.6, -1.5), [2]]]) for (const k of ks) fac(kit, r, k, (t, L) => { rail(kit, ...span(t, 0.1, L - 0.1), TOPH + 0.08, -0.15, 1.0, '#7a7e80', 'bars', { postStep: 1.6, step: 0.3 }); });
  { const [x, y] = FC.p(6.5, -20); extrude(kit, [[x - 1.2, y - 1.2], [x + 1.2, y - 1.2], [x + 1.2, y + 1.2], [x - 1.2, y + 1.2]], TOPH, TOPH + 2.4, 'plaster', '#d8d6d0'); } // torrino della scala
  done(bd, TOPH + 1.1, TOPH);
}

// ================================================================ annessi
function annFosso(kit, bd) { // casetta di cemento grigia a una falda, in fondo al fosso
  const R = FA.R(-640.6, -638.0, -198.5, -188.45); extrude(kit, R, -0.3, 2.5, 'matte', '#b4b0a8');
  fac(kit, R, 1, (t, L) => { sdoor(kit, t(L - 1.5), 0.02, 0.9, 2.0, '#6a6e72', {}); for (let x = 0.3; x < L; x += 1.1) kit.box('matte', '#a49e94', ...span(t, x, x + 0.4), 0.1, 1.6, 0, 0.01); });
  I(kit); const g = new THREE.BoxGeometry(3.2, 0.06, 10.6); g.rotateZ(-0.12); geo(kit, 'metal', g, '#7a7e80', -639.3, 2.75, 193.5); for (let z = 188.5; z < 198.6; z += 0.3) kit.box('metal', '#6a6e70', -640.8, -637.8, 2.62 + 0.0, 2.66, z - 0.02, z + 0.02);
  done(bd, 2.9, 2.6);
}
function annArancio(kit, bd) { // garage della casa arancione, intonaco arancio, capanna in coppi
  const R = FA.R(-653.6, -649.0, -196.4, -191.9); extrude(kit, R, 0, 2.5, 'plaster', '#e29048');
  const RR = roof(kit, R, 2.5, { gable: true, eave: 0.35, pitch: 0.35, col: '#8a5644', fascia: '#4a3428', wall: '#e29048', gutter: '#4a3428' });
  fac(kit, R, 2, (t, L) => { kit.box('matte', '#8a6a4a', ...span(t, 0.6, 3.9), 0.02, 2.2, 0, 0.03); for (let x = 0.75; x < 3.85; x += 0.15) kit.box('matte', '#7a5a3a', ...span(t, x, x + 0.02), 0.05, 2.15, 0.03, 0.04); });
  done(bd, RR.top + 0.2, 2.5);
}

export const OS_CUSTOM = {
  [OS_IDS.UFFICI]: uffici, [OS_IDS.ARANCIONE]: arancione, [OS_IDS.GIALLA_O]: gialla, [OS_IDS.CONDOMINIO]: condominio,
  [OS_IDS.ANN_FOSSO]: annFosso, [OS_IDS.ANN_ARANCIO]: annArancio,
};

// ================================================================ lotti
export function ovestStazLot(o) {
  const { kit, col } = o;
  const gy = (x, y) => osY(x, y);
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: gy(x, y) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55, y0 = null) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: y0 ?? gy(x, y) });
  const ground = (pts, kind, y = 0.05) => surface(o, pts, kind, y);
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  // quadrilatero inclinato da 4 punti [x, y, quota] in senso antiorario (dati)
  const quad = (P, c, mat = 'matte') => { const g = new THREE.PlaneGeometry(1, 1, 1, 1), pos = g.attributes.position; [P[3], P[2], P[0], P[1]].forEach(([x, y, h], i) => pos.setXYZ(i, x, h, -y)); pos.needsUpdate = true; g.computeVertexNormals(); I(kit); kit.add(mat, g, c); };
  // muro di cemento fra due punti, base e cima (y0, y1) costanti o funzioni dell'ascissa; blocca nella fascia di quote
  const cwall = (A, B, y0, y1, th = 0.25, c = '#b8b4aa', blk = true) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); if (L < 0.05) return;
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', c, 0, L, y0, y1, -th / 2, th / 2); kit.box('matte', shade(c, 0.93), -0.01, L + 0.01, y1, y1 + 0.04, -th / 2 - 0.02, th / 2 + 0.02);
    for (let x = 0.3; x < L - 0.3; x += 0.9 + ((x * 3.7) % 1) * 0.8) kit.box('matte', ['#a6a294', '#9c988c', '#aea898'][Math.floor((x * 5.3) % 3)], x, Math.min(L, x + 0.25 + ((x * 2.1) % 1) * 0.5), y0, y0 + (y1 - y0) * (0.35 + ((x * 1.3) % 1) * 0.5), -th / 2 - 0.004, th / 2 + 0.004); // colature
    I(kit); if (blk) col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, th / 2 + 0.02, a), y1 + 0.04, null, [y0 - 0.5, y1 + 0.04]); };
  // ringhiera a tubi (zincata o bianca) lungo una spezzata [x, y, quota del piede]
  const prail = (pts, h = 1.0, c = '#a8acae', r = 0.024, blk = true) => { I(kit);
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, ah] = pts[i], [bx, by, bh] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 1.6));
      for (const f of [0.5, 1.0]) tube(kit, [ax, ah + h * f, -ay], [bx, bh + h * f, -by], r, c);
      for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, hh = ah + (bh - ah) * k / n; tube(kit, [x, hh, -y], [x, hh + h, -y], r + 0.006, c); }
      if (blk) col.addPolygon(boxPolyRot((ax + bx) / 2, -(ay + by) / 2, L / 2, 0.06, ang([ax, ay], [bx, by])), Math.max(ah, bh) + h, null, [Math.min(ah, bh) - 0.5, Math.max(ah, bh) + h]); } };
  const pot = (x, y, w, d, h, c, plant, y0 = 0.05, kind = 'box', ph = 0.5) => { kit.base = new THREE.Matrix4().setPosition(x, y0, -y); kit.box('matte', c, -w / 2, w / 2, 0, h, -d / 2, d / 2); kit.box('matte', '#4a3a2c', -w / 2 + 0.05, w / 2 - 0.05, h - 0.04, h - 0.02, -d / 2 + 0.05, d / 2 - 0.05);
    if (plant) hedgeBox(kit, -w / 2 + 0.02, w / 2 - 0.02, h, h + ph, -d / 2 + 0.02, d / 2 - 0.02, kind, { ends: [true, true] }); I(kit); col.addPolygon(boxPolyRot(x, -y, w / 2, d / 2, 0), y0 + h); };
  const flowers = (x0, x1, y, z0, z1, cols) => { for (let x = x0, k = 0; x < x1; x += 0.11, k++) kit.box('matte', cols[k % cols.length], x, x + 0.08, y, y + 0.1 + (k % 3) * 0.05, z0 + ((k * 0.37) % 1) * (z1 - z0 - 0.1), z0 + ((k * 0.37) % 1) * (z1 - z0 - 0.1) + 0.1); };

  // ---------------------------------------------------------------- uffici: ballatoio, rampa, sterrato, fosso, ponticello
  { // rampa d'asfalto e piazzola in fondo
    quad([[-634.6, -175.5, -2.4 + 0.03], [-630.2, -175.5, -2.4 + 0.03], [-630.2, -160.5, 0.03], [-634.6, -160.5, 0.03]], '#5e5c58');
    quad([[-634.6, -186.0, -2.4 + 0.03], [-630.2, -186.0, -2.4 + 0.03], [-630.2, -175.5, -2.4 + 0.03], [-634.6, -175.5, -2.4 + 0.03]], '#64625c');
    for (let y = -162.0; y > -175; y -= 2.2) { const h = rampY(y) + 0.04; kit.base = new THREE.Matrix4().setPosition(-632.4, h, -y); kit.box('matte', '#4e4c48', -1.6, 1.6, 0, 0.01, -0.05, 0.05); I(kit); } // rattoppi
    // sterrato a due carreggiate con l'erba in mezzo e ai lati
    for (const [a, b, c] of [[-637.6, -637.1, '#5e6e3a'], [-637.1, -636.4, '#9a927e'], [-636.4, -635.7, '#6a7a40'], [-635.7, -635.0, '#9a927e'], [-635.0, -634.6, '#5e6e3a']]) {
      quad([[a, -175.5, trackY(-175.5) + 0.03], [b, -175.5, trackY(-175.5) + 0.03], [b, -160.5, 0.03], [a, -160.5, 0.03]], c);
      quad([[a, -186.0, -1.2 + 0.03], [b, -186.0, -1.2 + 0.03], [b, -175.5, -1.2 + 0.03], [a, -175.5, -1.2 + 0.03]], c); }
    for (let y = -161; y > -185; y -= 0.7) { const h = trackY(y); bush(-636.05 + Math.sin(y * 3.1) * 0.15, y, 0.25 + ((y * 7.3) % 1 + 1) % 1 * 0.2, 0.3, '#6a8a3a', 0.6, h); } // ciuffi d'erba in mezzo
    // fosso: fondo d'erba e rovi, muri di cemento
    quad([[-640.2, -168.5, -2.17], [-637.6, -168.5, -2.17], [-637.6, -160.5, -2.17], [-640.2, -160.5, -2.17]], '#4e5a30');
    quad([[-640.2, -175.5, trackY(-175.5) + 0.03], [-637.6, -175.5, trackY(-175.5) + 0.03], [-637.6, -168.5, trackY(-168.5) + 0.03], [-640.2, -168.5, trackY(-168.5) + 0.03]], '#5a6634'); // prato lungo il fianco
    quad([[-640.2, -186.0, -1.17], [-637.6, -186.0, -1.17], [-637.6, -175.5, -1.17], [-640.2, -175.5, -1.17]], '#5a6634');
    cwall([-640.2, -168.5], [-637.6, -168.5], -2.2, trackY(-168.5), 0.25);                                              // testata del fosso
    for (let y = -160.5; y > -168.5; y -= 2.0) cwall([-637.6, y], [-637.6, Math.max(-168.5, y - 2.0)], -2.2, trackY(y - 2.0) + 0.3, 0.25); // muro fra fosso e sterrato
    for (let y = -168.5; y > -186; y -= 1.2) { const y1 = Math.max(-186, y - 1.1); cwall([-637.6, y], [-637.6, y1], trackY(y1) - 0.1, trackY(y1) + 0.22, 0.3, '#b4b0a6', false); } // cordoli di cemento in fila
    cwall([BX, -160.5], [-637.6, -160.5], -2.2, 0.0, 0.3, '#b0aca2', false);                                             // testata sotto la strada
    cwall([BX, -160.5], [BX, -168.4], -2.2, 0.0, 0.25, '#b0aca2', false);                                                // sponda sotto il cortile
    cwall([BX, -168.5], [-645.2, -168.5], -2.2, 0.0, 0.2, '#b0aca2', false);                                              // davanti alla loggia
    quad([[BX, -168.5, -2.17], [-640.2, -168.5, -2.17], [-640.2, -160.5, -2.17], [BX, -160.5, -2.17]], '#4e5a30');
    for (let y = -160.5; y > -186; y -= 2.5) { const y1 = Math.max(-186, y - 2.5), top = trackY(y1) + 0.45; cwall([-634.6, y], [-634.6, y1], rampY(y1) - 0.1, top, 0.3); // muro a gradoni
      kit.base = new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-634.6, 0, -y); for (let x = 0.12; x < y - y1 - 0.05; x += 0.13) kit.box('metal', '#2a2a28', x - 0.012, x + 0.012, top + 0.04, top + 0.95, -0.012, 0.012);
      for (const hh of [top + 0.12, top + 0.9]) kit.box('metal', '#2a2a28', 0, y - y1, hh - 0.02, hh + 0.02, -0.018, 0.018); kit.box('metal', '#2a2a28', -0.04, 0.04, top, top + 1.0, -0.04, 0.04); I(kit); }
    { kit.base = new THREE.Matrix4().setPosition(-634.6, 0, 160.4); kit.box('matte', '#c8c4b8', -0.22, 0.22, 0, 1.15, -0.22, 0.22); kit.box('matte', '#b4b0a6', -0.27, 0.27, 1.15, 1.25, -0.27, 0.27); I(kit); col.addPolygon(boxPolyRot(-634.6, 160.4, 0.25, 0.25, 0), 1.2); } // pilastrino in pietra
    cwall([-640.2, -186.0], [-630.2, -186.0], -2.5, 0.2, 0.3);                                                           // muro di fondo
    cwall([-630.2, -183.1], [-630.2, -186.0], -2.5, 0.2, 0.25);
    // ballatoio del fianco ovest degli uffici, a quota strada, con la ringhiera scura
    { kit.base = new THREE.Matrix4().setPosition(0, 0, 0); kit.box('matte', '#c8c6c0', -631.45, -630.05, -0.2, 0.06, 167.9, 178.0); kit.box('matte', '#b4b2ac', -631.5, -631.4, -0.25, 0.06, 167.9, 178.0); I(kit);
      prail([[-631.42, -168.0, 0.06], [-631.42, -177.9, 0.06]], 1.0, '#2e3236', 0.022); prail([[-631.42, -177.9, 0.06], [-630.1, -177.9, 0.06]], 1.0, '#2e3236', 0.022);
      for (const y of [-171.0, -175.0]) { kit.base = new THREE.Matrix4().makeRotationZ(0.6).setPosition(-630.6, -0.8, -y); kit.box('matte', '#c8c6c0', -0.1, 0.1, -0.9, 0.5, -0.1, 0.1); I(kit); } } // mensole
    { I(kit); kit.box('metal', '#8a8e92', -632.45, -632.35, 0, 1.0, 160.95, 161.05); kit.box('metal', '#c8c8c4', -632.47, -632.33, 0.9, 1.0, 160.93, 161.07); } // paletto in cima alla rampa
    // pergolato col tavolo nella piazzola in fondo
    { const y0 = -2.37, P = [[-634.1, -179.5], [-631.0, -179.5], [-631.0, -184.5], [-634.1, -184.5]]; I(kit);
      for (const [x, y] of P) kit.box('matte', '#6a4a30', x - 0.07, x + 0.07, y0, y0 + 2.4, -y - 0.07, -y + 0.07);
      for (const x of [-634.1, -631.0]) kit.box('matte', '#5a3a24', x - 0.06, x + 0.06, y0 + 2.3, y0 + 2.5, 179.3, 184.7); for (let y = -179.6; y > -184.6; y -= 0.5) kit.box('matte', '#6a4a30', -634.3, -630.8, y0 + 2.5, y0 + 2.6, -y - 0.04, -y + 0.04);
      kit.box('matte', '#d8d4cc', -633.3, -631.8, y0 + 0.72, y0 + 0.76, 181.4, 182.6); kit.box('metal', '#4a4a48', -632.6, -632.5, y0, y0 + 0.72, 181.95, 182.05);
      for (const [x, y] of [[-633.6, -182.0], [-631.5, -182.0]]) { kit.box('matte', '#f0f0ec', x - 0.22, x + 0.22, y0 + 0.42, y0 + 0.47, -y - 0.22, -y + 0.22); kit.box('matte', '#f0f0ec', x - 0.22, x + 0.22, y0 + 0.47, y0 + 0.9, -y + (x < -632 ? -0.22 : 0.18), -y + (x < -632 ? -0.18 : 0.22)); }
      bush(-633.6, -179.6, 1.6, 0.6, '#5a8a3a', 0.6, y0); }
    // soletta sopra il fosso (il ponticello): pila, ringhiere zincate sui due lati, vasi grigi
    { const { x0, x1, y0, y1 } = BRIDGE; I(kit); kit.box('matte', '#bdb9ae', x0, x1, -0.32, 0.08, -y1, -y0); kit.box('matte', '#a8a49a', x0 - 0.02, x1 + 0.02, -0.4, -0.25, -y1, -y0);
      kit.box('matte', '#b0aca2', -645.6, -645.0, -2.2, -0.32, 163.2, 163.8); kit.box('matte', '#a4a096', -645.8, -644.8, -2.2, -1.9, 163.0, 164.0);                // pila
      ground([[x0, y1], [x1, y1], [x1, y0], [x0, y0]], 'porfido', 0.085);
      prail([[x1 - 0.05, y1, 0.08], [x1 - 0.05, y0 + 0.05, 0.08]], 1.0); prail([[x0 + 0.05, y1, 0.08], [x0 + 0.05, y0 + 0.05, 0.08]], 1.0);
      for (let y = -161.4; y > -167.5; y -= 1.5) pot(x1 - 0.3, y, 0.35, 0.7, 0.35, '#8a8682', true, 0.08, y > -164 ? 'box' : 'photinia', 0.35); } // vasi grigi lungo la ringhiera est
    // il palo, gli arbusti e la robinia del fosso, gli alberi in fondo
    { I(kit); const g = new THREE.CylinderGeometry(0.11, 0.16, 9.0, 8); geo(kit, 'matte', g, '#9a968e', -636.2, 4.5, 162.0); col.addPolygon(boxPolyRot(-636.2, 162.0, 0.18, 0.18, 0), 3); }
    tree('broad', -642.2, -164.2, 9.5, 1.2, '#6a9a3a', 0.62, 0.3); bush(-643.4, -161.6, 2.4, 1.3, '#5a8a34', 0.6); bush(-641.0, -166.8, 2.8, 1.4, '#4e7e30', 0.58); bush(-639.0, -162.0, 2.0, 1.1, '#6a9a3a', 0.6); tree('broad', -636.0, -181.5, 8.0, 1.0, '#5a8a34', 0.6, 0.3);
    for (const [x, y, h, w] of [[-639.2, -171.0, 2.6, 1.2], [-638.4, -174.8, 2.2, 1.0], [-639.0, -178.5, 1.8, 1.0], [-637.9, -183.0, 2.4, 1.2]]) bush(x, y, h, w, '#5a8a34', 0.58);
  }
  // ---------------------------------------------------------------- bosco fra il piazzale della stazione e gli uffici
  // (ortofoto, foto 2025-04 dal piazzale): il piazzale d'asfalto finisce a x -565; da lì agli uffici un bosco fitto di robinie,
  // pioppi e sambuchi arriva fino al ciglio della strada. Sul bordo verso il piazzale la striscia d'erba incolta, la vecchia
  // rete arrugginita sui pali di legno storti, il palo di cemento della linea elettrica, un tronco secco.
  { const EA = [-565.5, -158.7], EB = [-557.5, -201.0];                        // bordo del piazzale
    const edgeX = (y) => EA[0] + (EA[1] - y) * (EB[0] - EA[0]) / (EA[1] - EB[1]), E188 = [edgeX(-188.0), -188.0];
    // la macchia lungo la strada e il bosco grande a sud-ovest; a sud-est il prato aperto col sentiero (ortofoto)
    const WOODS = [EA, [-607.7, -158.7], [-607.7, -167.6], [-608.2, -167.6], [-608.2, -212.0], [-590.0, -212.0], [-590.0, -188.0], E188];
    ground(WOODS, 'woods', 0.04);
    ground([E188, [-590.0, -188.0], [-590.0, -212.0], [-560.0, -212.0], EB], 'meadow', 0.04);
    { const A = [-552.0, -196.0], B = [-584.0, -212.0], L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / L * 0.7, ny = (B[0] - A[0]) / L * 0.7;
      ground([[A[0] - nx, A[1] - ny], [A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny]], 'dirt', 0.05); } // sentiero battuto nel prato
    ground([[EA[0] + 2.6, EA[1]], EA, E188, [E188[0] + 2.6, E188[1]]], 'meadow', 0.045); // erba alta fra l'asfalto e la rete
    const inW = (x, y, m = 1.5) => inPoly(x, y, WOODS) && x < edgeX(y) - m && y < -160.6;
    const rr = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const TC = ['#5a8a34', '#6a9a3a', '#3e6a2c', '#4a7a30', '#355e28', '#7aa040'];
    let k = 0; for (let y = -161.8; y > -211; y -= 4.6) for (let x = -568.0; x > -607; x -= 4.8) { k++;
      const px = x + (rr(k) - 0.5) * 3.2, py = y + (rr(k + 99) - 0.5) * 3.2; if (!inW(px, py) || (px < -592 && py > -182 && rr(k + 31) < 0.55)) continue; // più rado nell'ombra davanti agli uffici
      const sp = rr(k + 7) < 0.22 ? 'aspen' : 'broad', h = sp === 'aspen' ? 15 + rr(k + 3) * 5 : 8 + rr(k + 3) * 7;
      tree(sp, px, py, h, sp === 'aspen' ? 0.5 : 0.9 + rr(k + 5) * 0.4, TC[Math.floor(rr(k + 11) * TC.length)], 0.56 + rr(k + 13) * 0.08, 0.25); }
    for (let i = 0; i < 46; i++) { const x = -566.5 - rr(i + 600) * 41, y = -159.8 - rr(i + 500) * 50; if (!(inPoly(x, y, WOODS) && x < edgeX(y) - 1.2 && y < -159.6)) continue; if (y < -188 && x > -590) continue;
      bush(x, y, 1.4 + rr(i + 700) * 2.2, 1.0 + rr(i + 800) * 1.2, TC[i % TC.length], 0.58); }      // sottobosco, fitto anche sul ciglio della strada
    for (let i = 0; i < 9; i++) { const f = i / 8, x = EA[0] + (EB[0] - EA[0]) * f - 1.0, y = EA[1] + (EB[1] - EA[1]) * f; bush(x, y, 2.2 + rr(i + 900) * 1.6, 1.4, '#5a8a34', 0.6); } // rovi e sambuchi lungo la rete
    // vecchia rete arrugginita su pali di legno storti, a tratti piegata
    { const n = 17; let prev = null; I(kit);
      for (let i = 0; i <= n; i++) { const f = i / n, x = EA[0] + (EB[0] - EA[0]) * f - 0.4, y = EA[1] + (EB[1] - EA[1]) * f - (i === 0 ? 0.8 : 0), lean = (rr(i + 40) - 0.5) * 0.12, h = 1.3 + rr(i + 50) * 0.3;
        kit.base = new THREE.Matrix4().makeRotationZ(lean).setPosition(x, 0, -y); kit.box('matte', shade('#6a5a46', 0.85 + rr(i + 60) * 0.3), -0.05, 0.05, 0, h, -0.05, 0.05); I(kit);
        if (prev) { const [px, py, ph] = prev, L = Math.hypot(x - px, y - py), an = Math.atan2(y - py, x - px), sag = rr(i + 70) < 0.25 ? 0.35 : 0;
          kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(px, 0, -py); const g = new THREE.PlaneGeometry(L, Math.min(h, ph) - 0.15 - sag); g.translate(L / 2, (Math.min(h, ph) - 0.15 - sag) / 2 + 0.08, 0); kit.add('glass', g, '#4a3e30');
          for (const yy of [0.12, Math.min(h, ph) - 0.05 - sag]) kit.box('metal', '#7a5a3a', 0, L, yy - 0.006, yy + 0.006, -0.006, 0.006); I(kit);
          col.addPolygon(boxPolyRot((x + px) / 2, -(y + py) / 2, L / 2, 0.08, an), 1.2); }
        prev = [x, y, h]; } }
    // palo di cemento della linea elettrica coi fili, e il tronco secco
    { I(kit); const g = new THREE.CylinderGeometry(0.1, 0.16, 9.5, 8); geo(kit, 'matte', g, '#a8a49a', -565.0, 4.75, 163.6); kit.box('metal', '#5a5a58', -565.7, -564.3, 8.9, 9.0, 163.55, 163.65);
      for (const dx of [-0.6, 0.0, 0.6]) tube(kit, [-565.0 + dx, 9.0, 163.6], [-563.0 + dx, 8.0, 175.0], 0.008, '#2a2a28'); col.addPolygon(boxPolyRot(-565.0, 163.6, 0.18, 0.18, 0), 3);
      const t = new THREE.CylinderGeometry(0.12, 0.2, 7.5, 7); geo(kit, 'matte', t, '#8a8274', -567.6, 3.75, 170.5); const b = new THREE.CylinderGeometry(0.05, 0.08, 2.0, 5); b.rotateZ(0.7); geo(kit, 'matte', b, '#8a8274', -568.3, 6.4, 170.5);
      col.addPolygon(boxPolyRot(-567.6, 170.5, 0.2, 0.2, 0), 3); }
  }
  // alberi dietro gli uffici e la casa arancione
  for (const [x, y, h, sp, c] of [[-612.0, -189.5, 13, 'broad', '#3f6a2c'], [-618.5, -191.5, 12, 'broad', '#355e28'], [-625.0, -194.0, 11, 'broad', '#4a7a34'], [-646.0, -199.0, 12, 'broad', '#3e6a2c'],
    [-657.0, -192.0, 10, 'broad', '#4a7a34'], [-660.5, -199.5, 13, 'broad', '#355e28']]) tree(sp, x, y, h, 1.1, c, 0.56, 0.3);

  // ---------------------------------------------------------------- casa arancione: cortile in porfido, bossi, recinzione, gerani
  { ground([[-654.5, -158.0], [BX, -158.0], [BX, -168.5], [-645.2, -168.5], [-645.2, -170.0], [-649.8, -170.0], [-649.8, -168.8], [-654.5, -168.8]], 'porfido', 0.05);
    for (let x = -654.3; x < BX - 0.2; x += 0.45) { kit.base = new THREE.Matrix4().setPosition(x, 0.05, 159.2); kit.box('matte', '#7a706a', 0, 0.02, 0, 0.004, -0.6, 0.6); I(kit); } // archi dei cubetti (accenno)
    for (let y = -159.6; y > -168; y -= 2.0) pot(BX - 0.45, y, 0.4, 0.8, 0.45, '#8a8682', true, 0.05, 'box', 0.35); // fioriere grigie lungo la ringhiera del ponticello
    // fila di bossi a palla nei vasi quadrati, dal ciglio della strada alla porta
    for (const y of [-159.6, -161.6, -163.6, -165.6]) { pot(-647.3, y, 0.75, 0.75, 0.55, '#a8a49c', false); bush(-647.3, y, 1.2, 0.85, '#5a7a34', 0.6, 0.6); }
    bush(-646.3, -168.0, 1.9, 0.9, '#4e7030', 0.58, 0.05);
    // recinzione nera a lance sul muretto, cancelletto, cassetta delle lettere bianca
    { const c = '#1e1e1e', F = (A, B) => { kit.base = new THREE.Matrix4().makeRotationY(ang(A, B)).setPosition(A[0], 0, -A[1]); const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        kit.box('matte', '#b8b4aa', 0, L, 0, 0.18, -0.1, 0.1); for (let x = 0.06; x < L - 0.03; x += 0.11) { kit.box('metal', c, x - 0.011, x + 0.011, 0.18, 1.02, -0.011, 0.011); const g = new THREE.ConeGeometry(0.025, 0.08, 4); geo(kit, 'metal', g, c, x, 1.06, 0); }
        for (const yy of [0.28, 0.92]) kit.box('metal', c, 0, L, yy - 0.015, yy + 0.015, -0.015, 0.015); for (let x = 0; x <= L + 0.01; x += 1.8) kit.box('metal', c, Math.min(x, L) - 0.03, Math.min(x, L) + 0.03, 0.18, 1.1, -0.03, 0.03);
        I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.1, ang(A, B)), 1.1); };
      F([-654.45, -166.3], [-649.1, -166.3]); F([-647.75, -166.3], [-646.3, -166.3]);
      kit.base = new THREE.Matrix4().setPosition(-649.1, 0, 166.3); for (let x = -1.3; x < 0; x += 0.11) { kit.box('metal', c, x - 0.011, x + 0.011, 0.05, 1.05, -0.011, 0.011); const g = new THREE.ConeGeometry(0.025, 0.08, 4); geo(kit, 'metal', g, c, x, 1.09, 0); }
      for (const yy of [0.15, 0.95]) kit.box('metal', c, -1.35, 0, yy - 0.015, yy + 0.015, -0.015, 0.015); kit.box('metal', '#8a8e92', -0.7, -0.6, 0.5, 0.56, -0.05, 0.05); I(kit); // cancelletto
      kit.base = new THREE.Matrix4().setPosition(-649.0, 0, 166.15); kit.box('matte', '#f2f2ee', -0.15, 0.15, 0.9, 1.25, -0.08, 0.06); kit.box('dark', '#2a2a2a', -0.1, 0.1, 1.15, 1.17, 0.06, 0.07); I(kit); }
    // fioriere grigie coi gerani davanti alla recinzione
    for (const x of [-653.6, -652.2, -650.8]) { pot(x, -165.75, 1.0, 0.45, 0.4, '#9a968e', false); kit.base = new THREE.Matrix4().setPosition(x, 0.45, 165.75); flowers(-0.45, 0.45, 0, -0.2, 0.2, ['#d8304a', '#3e6a2e', '#e85a8a', '#3e6a2e', '#c42a3a']); I(kit); }
    bush(-649.5, -165.7, 0.55, 0.5, '#c8304a', 0.7, 0.45);
    // tavolo e sedie di ferro nel giardinetto dietro la recinzione
    { const c = '#1e1e1e', X = -651.8, Y = -167.6; kit.base = new THREE.Matrix4().setPosition(X, 0.05, -Y); const g = new THREE.CylinderGeometry(0.5, 0.5, 0.04, 20); g.translate(0, 0.74, 0); kit.add('metal', g, c); kit.box('metal', c, -0.04, 0.04, 0, 0.74, -0.04, 0.04);
      for (const [dx, dz, r] of [[-0.85, 0, 0], [0.85, 0, Math.PI], [0, 0.75, -Math.PI / 2], [0, -0.75, Math.PI / 2]]) { const M = new THREE.Matrix4().makeRotationY(r).setPosition(X + dx, 0.05, -Y + dz); kit.base = M;
        kit.box('metal', c, -0.22, 0.22, 0.44, 0.47, -0.22, 0.22); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) kit.box('metal', c, sx - 0.015, sx + 0.015, 0, 0.45, sz - 0.015, sz + 0.015);
        kit.box('metal', c, -0.22, -0.19, 0.47, 0.95, -0.22, 0.22); for (let z = -0.15; z < 0.2; z += 0.1) { const s = new THREE.TorusGeometry(0.05, 0.008, 4, 8); s.rotateY(Math.PI / 2); geo(kit, 'metal', s, c, -0.205, 0.75, z); } }
      I(kit); col.addPolygon(boxPolyRot(X, -Y, 1.0, 0.9, 0), 0.9); }
  }
  // ---------------------------------------------------------------- giardino a est della casa gialla: cancello ad arco, siepe
  { ground([[-660.3, -160.9], [-654.5, -160.9], [-654.5, -177.0], [-660.3, -177.0]], 'grass', 0.04);
    hedge2([[-654.6, -161.2], [-654.6, -168.7]], 1.5, 0.7, 'laurel');
    chevron([[-654.5, -160.9], [-656.1, -160.9]], 0.35, 0.95); chevron([[-658.7, -160.9], [-660.3, -160.9]], 0.35, 0.95);
    for (const x of [-656.15, -658.65]) { kit.base = new THREE.Matrix4().setPosition(x, 0, 160.9); kit.box('matte', '#9a9a96', -0.15, 0.15, 0, 1.45, -0.15, 0.15); kit.box('matte', '#8a8a86', -0.19, 0.19, 1.45, 1.52, -0.19, 0.19); I(kit); col.addPolygon(boxPolyRot(x, 160.9, 0.16, 0.16, 0), 1.5); }
    { const c = '#2a2a28'; kit.base = new THREE.Matrix4().setPosition(-656.3, 0, 160.9); const L = 2.2; // cancello a due ante con l'arco
      for (let x = 0.08; x < L; x += 0.12) { const xm = -x, top = 1.05 + 0.3 * Math.sin(Math.PI * x / L); kit.box('metal', c, xm - 0.011, xm + 0.011, 0.06, top, -0.011, 0.011); }
      for (let k = 0; k < 16; k++) { const xa = -L * k / 16, xb = -L * (k + 1) / 16, ya = 1.05 + 0.3 * Math.sin(Math.PI * k / 16), yb = 1.05 + 0.3 * Math.sin(Math.PI * (k + 1) / 16), g = new THREE.BoxGeometry(Math.hypot(xb - xa, yb - ya), 0.04, 0.03); g.rotateZ(Math.atan2(yb - ya, xb - xa)); geo(kit, 'metal', g, c, (xa + xb) / 2, (ya + yb) / 2, 0); }
      for (const yy of [0.08, 0.55]) kit.box('metal', c, -L, 0, yy - 0.02, yy + 0.02, -0.02, 0.02); kit.box('metal', c, -L / 2 - 0.02, -L / 2 + 0.02, 0.05, 1.32, -0.025, 0.025);
      for (let x = -L + 0.2; x < -0.1; x += 0.44) for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.015, 0.5, 0.015); g.rotateZ(sg * 0.7); geo(kit, 'metal', g, c, x, 0.32, 0); }
      I(kit); col.addPolygon(boxPolyRot(-657.4, 160.9, 1.1, 0.08, 0), 1.3); }
    bush(-656.8, -163.2, 1.3, 1.1, '#c8507a', 0.7); bush(-655.4, -164.6, 1.0, 0.8, '#4a7a30', 0.6); bush(-659.3, -170.5, 2.6, 0.7, '#2e5a28', 0.55); bush(-655.6, -172.0, 1.4, 1.0, '#5a8a3a', 0.6);
    hedge2([[-660.0, -177.0], [-654.8, -177.0]], 1.6, 0.6, 'laurel'); }
  // ---------------------------------------------------------------- casa gialla: portico, cortile ribassato, discesa, giardino dietro
  { ground([[-667.6, -158.0], [-660.3, -158.0], [-660.3, -165.2], [-667.6, -165.2]], 'concrete', 0.05);                  // piazzale davanti al portico
    { I(kit); kit.box('matte', '#c8c4bc', -667.6, -660.3, 0.0, 0.15, 165.2, 168.8); kit.box('matte', '#b4b0a8', -667.6, -660.3, 0.0, 0.17, 165.1, 165.3); } // portico
    quad([[-671.4, -168.8, YD + 0.03], [-667.6, -168.8, 0.03], [-667.6, -161.9, 0.03], [-671.4, -161.9, YD + 0.03]], '#a8a49c'); // rampa verso il cortile
    prail([[-667.4, -162.15, 0.15], [-671.4, -162.15, YD + 0.03]], 1.0, '#a8acae', 0.022);                              // ringhiera zincata lungo la rampa
    { I(kit); const g = new THREE.CylinderGeometry(0.07, 0.08, 8.5, 8); geo(kit, 'metal', g, '#9a9ea2', -669.0, 4.25, 160.55); kit.box('matte', '#e8e030', -669.3, -668.7, 1.55, 2.6, 160.38, 160.42); kit.box('matte', '#2a2a28', -669.25, -668.75, 2.3, 2.5, 160.37, 160.38); col.addPolygon(boxPolyRot(-669.0, 160.55, 0.1, 0.1, 0), 3); } // palo della luce col cartello giallo
    // muro lungo la strada con la recinzione a spina e i crespi rossi nella fioriera
    cwall([-677.8, -158.6], [-677.8, -160.75], -0.6, 0.45, 0.25, '#b8b4aa', false);                                  // spalla fra la discesa e la fioriera
    for (let y = -160.9; y > -167; y -= 1.5) { const y1 = Math.max(-167, y - 1.5); cwall([-677.8, y], [-677.8, y1], YD - 0.1, depthY(-677.9, y1) + 0.1, 0.25); } // gradino fra la discesa e il cortile
    cwall([-677.8, -161.9], [-667.6, -161.9], YD - 0.1, 0.0, 0.2, '#b0aca2', false);
    ground([[-677.8, -161.85], [-667.6, -161.85], [-667.6, -160.95], [-677.8, -160.95]], 'soil', 0.02);
    { kit.base = new THREE.Matrix4().setPosition(-677.8, 0, 161.4); hedgeBox(kit, 0.1, 10.1, 0.0, 0.85, -0.4, 0.4, 'barberry', { ends: [true, true] }); I(kit); }
    chevron([[-677.8, -160.9], [-667.6, -160.9]], 0.45, 0.85);
    { kit.base = new THREE.Matrix4().setPosition(-677.8, 0, 160.9); kit.box('matte', '#a8a8a4', -0.2, 0.2, 0, 1.45, -0.2, 0.2); kit.box('matte', '#989894', -0.24, 0.24, 1.45, 1.52, -0.24, 0.24); I(kit); col.addPolygon(boxPolyRot(-677.8, 160.9, 0.2, 0.2, 0), 1.5); }
    // discesa dalla strada e piano del cortile in autobloccanti grigi
    quad([[-683.2, -167.0, YD + 0.03], [-677.8, -167.0, YD + 0.03], [-677.8, -158.6, 0.03], [-683.2, -158.6, 0.03]], '#a8a49c');
    ground([[-682.76, -192.0], [-664.5, -192.0], [-664.5, -177.15], [-671.4, -177.15], [-671.4, -161.9], [-677.8, -161.9], [-677.8, -167.0], [-683.2, -167.0], [-683.2, -190.5]], 'concrete', YD + 0.03);
    quad([[-680.4, -200.0, 0.03], [-664.5, -200.0, 0.03], [-664.5, -192.0, YD + 0.03], [-682.76, -192.0, YD + 0.03]], '#5a6a36');
    for (let y = -167; y > -190.5; y -= 2.5) { const y1 = Math.max(-190.5, y - 2.5); cwall([-683.2, y], [-683.2, y1], YD - 0.1, 0.25, 0.25); }  // muro verso il condominio
    cwall([-683.2, -190.5], [-681.8, -195.25], YD - 0.1, 0.25, 0.25); cwall([-681.8, -195.25], [-680.4, -200.0], YD - 0.1, 0.25, 0.25);
    cwall([-683.2, -158.6], [-683.2, -167.0], YD - 0.1, 0.25, 0.25);
    for (let y = -177.15; y > -192; y -= 2.5) cwall([-664.5, y], [-664.5, Math.max(-192, y - 2.5)], YD - 0.1, 0.1, 0.25);
    prail([[-683.4, -158.8, 0.25], [-683.4, -166.0, 0.25]], 0.9, '#2a2a28', 0.02);
    { kit.base = new THREE.Matrix4().setPosition(-684.4, 0, 159.6); kit.box('matte', '#a8a8a4', -1.0, 1.0, 0, 0.6, -0.15, 0.15); I(kit); col.addPolygon(boxPolyRot(-684.4, 159.6, 1.0, 0.15, 0), 0.6); pot(-683.5, -159.6, 0.3, 0.3, 1.1, '#a8a8a4', false); }
    // giardino dietro: prato, casetta prefabbricata grigia, sedie bianche, tuie, l'albero fiorito
    ground([[-677.0, -215.0], [-664.5, -215.0], [-664.5, -200.0], [-680.4, -200.0]], 'grass', 0.04);
    { const X = -677.0, Y = -206.0, w = 2.8, d = 2.2, h = 2.05; kit.base = new THREE.Matrix4().setPosition(X, 0, -Y); kit.box('matte', '#8a8e90', -w / 2, w / 2, 0, h, -d / 2, d / 2);
      for (let x = -w / 2 + 0.15; x < w / 2; x += 0.25) kit.box('matte', '#7a7e80', x, x + 0.03, 0.05, h - 0.05, d / 2, d / 2 + 0.01);
      kit.box('matte', '#5a5e60', -0.45, 0.45, 0.02, 1.85, d / 2 + 0.01, d / 2 + 0.03);
      for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(w + 0.25, 0.05, d / 2 + 0.25); g.rotateX(sg * 0.38); g.translate(0, h + 0.22, sg * (d / 4 + 0.05)); kit.add('metal', g, '#5a5e60'); }
      I(kit); col.addPolygon(boxPolyRot(X, -Y, w / 2, d / 2, 0), h); }
    { const X = -672.8, Y = -203.2; kit.base = new THREE.Matrix4().setPosition(X, 0.04, -Y); kit.box('matte', '#f2f2ee', -0.45, 0.45, 0.7, 0.74, -0.45, 0.45); for (const sx of [-0.4, 0.4]) for (const sz of [-0.4, 0.4]) kit.box('matte', '#f2f2ee', sx - 0.025, sx + 0.025, 0, 0.7, sz - 0.025, sz + 0.025);
      for (const [dx, dz, r] of [[-0.9, 0.2, 0.3], [0.9, -0.1, Math.PI - 0.2], [0.1, 0.95, -Math.PI / 2]]) { kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(X + dx, 0.04, -Y + dz);
        kit.box('matte', '#f4f4f0', -0.24, 0.24, 0.4, 0.45, -0.24, 0.24); kit.box('matte', '#f4f4f0', -0.26, -0.2, 0.45, 0.95, -0.24, 0.24); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) kit.box('matte', '#ecece8', sx - 0.02, sx + 0.02, 0, 0.42, sz - 0.02, sz + 0.02); }
      I(kit); col.addPolygon(boxPolyRot(X, -Y, 1.1, 1.1, 0), 0.9); }
    for (const [x, y, h] of [[-678.6, -203.2, 5.5], [-676.6, -209.8, 6.5], [-668.0, -209.0, 5.0], [-666.0, -203.5, 4.5]]) tree('pine', x, y, h, 0.5, '#2e5a28', 0.55, 0.25);
    tree('broad', -670.2, -207.0, 4.5, 0.8, '#b85a7a', 0.68, 0.2);
    for (const [x, y, h, sp] of [[-673.6, -214.0, 13, 'broad'], [-656.5, -206.0, 12, 'broad'], [-674.0, -230.0, 14, 'broad'], [-657.5, -213.5, 11, 'aspen']]) tree(sp, x, y, h, sp === 'aspen' ? 0.55 : 1.15, '#3e6a2c', 0.55, 0.3);
    for (const [x, y] of [[-682.4, -194.5], [-665.4, -186.0], [-665.4, -181.0]]) pot(x, y, 0.6, 0.6, 0.5, '#8a6a52', false, YD + 0.03);
    for (const [x, y] of [[-682.4, -194.5], [-665.4, -186.0], [-665.4, -181.0]]) bush(x, y, 0.8, 0.6, '#c84a7a', 0.68, YD + 0.5);
  }
  // ---------------------------------------------------------------- condominio: piazzale, aiuola di spiree, paracarri, rampa, cassonetti
  { ground([[-686.0, -158.0], [-710.5, -158.0], [-709.7, -178.7], [-703.8, -177.1], [-703.7, -171.9], [-688.9, -172.1], [-686.0, -170.0]], 'asphalt', 0.045);
    { const X0 = -704.6, X1 = -690.6, Y0 = -161.4, Y1 = -159.4; I(kit); kit.box('matte', '#b8b4aa', X0, X1, 0, 0.32, -Y1, -Y1 + 0.18); kit.box('matte', '#b8b4aa', X0, X1, 0, 0.32, -Y0 - 0.18, -Y0); kit.box('matte', '#b8b4aa', X0, X0 + 0.18, 0, 0.32, -Y1, -Y0); kit.box('matte', '#b8b4aa', X1 - 0.18, X1, 0, 0.32, -Y1, -Y0);
      kit.box('matte', '#4a3a2c', X0 + 0.18, X1 - 0.18, 0, 0.28, -Y1 + 0.18, -Y0 - 0.18); col.addPolygon(boxPolyRot((X0 + X1) / 2, -(Y0 + Y1) / 2, (X1 - X0) / 2, (Y1 - Y0) / 2, 0), 0.35);
      for (let x = X0 + 0.7; x < X1 - 0.4; x += 1.05) bush(x, -160.4 + ((x * 3.1) % 1 - 0.5) * 0.3, 0.75 + ((x * 7.7) % 1) * 0.25, 0.75, '#c8b440', 0.72, 0.28); } // spiree gialle
    for (const u of [1.6, 5.2, 8.8, 12.4]) { const [x, y] = FC.p(u, 1.1); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); const g = new THREE.CylinderGeometry(0.22, 0.25, 0.55, 14); g.translate(0, 0.28, 0); kit.add('matte', g, '#c8c4b8'); const c = new THREE.SphereGeometry(0.22, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); c.translate(0, 0.55, 0); kit.add('matte', c, '#c8c4b8'); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 0.7); }
    { const [x, y] = FC.p(5.2, 1.1); kit.base = new THREE.Matrix4().makeRotationY(FC.ang).setPosition(x, 0, -y); kit.box('matte', '#2a5aa8', -0.12, 0.12, 0.3, 0.5, 0.22, 0.24); I(kit); }   // targhetta del parcheggio
    // siepe, bosso e azalea fra il piazzale e la discesa della casa gialla
    hedge2([[-683.7, -160.5], [-686.0, -160.5]], 0.6, 0.55, 'box'); bush(-685.0, -161.6, 1.3, 1.1, '#4e7030', 0.6); bush(-686.0, -163.3, 1.2, 0.9, '#c84a8a', 0.68);
    // rampa dei garage: fondo d'asfalto, muro e ringhiera bianca sul lato ovest, tettoia scura sulla parte bassa
    { const P = (u, v) => FC.p(u, v), Q = (u, v, h) => [...P(u, v), h];
      quad([Q(-7.6, -21.0, RD + 0.03), Q(-1.5, -21.0, RD + 0.03), Q(-1.5, -5.0, 0.03), Q(-7.6, -5.0, 0.03)], '#5e5c58');
      quad([Q(-7.6, -27.0, RD + 0.03), Q(-1.5, -27.0, RD + 0.03), Q(-1.5, -21.0, RD + 0.03), Q(-7.6, -21.0, RD + 0.03)], '#64625c');
      for (let v = -5; v > -27; v -= 2.5) { const v1 = Math.max(-27, v - 2.5); cwall(P(-7.6, v), P(-7.6, v1), RD - 0.1, 0.1, 0.25, '#c4c0b6'); }
      cwall(P(-7.6, -27.0), P(-1.5, -27.0), RD - 0.1, 0.1, 0.25, '#c4c0b6');
      prail([Q(-7.75, -5.0, 0.12), Q(-7.75, -27.0, 0.12), Q(-1.5, -27.0, 0.12)], 1.0, '#f2f2ee', 0.026);
      prail([Q(-1.8, -5.0, 0.03), Q(-6.0, -5.0, 0.03)], 1.0, '#f2f2ee', 0.026, false);                                   // ringhiera in cima, verso il piazzale
      { const v0 = -14.0, v1 = -27.0, hA = RD * c01((-5 - v0) / 16) + 2.6, hB = RD + 2.6; kit.base = new THREE.Matrix4().makeRotationY(FC.ang).setPosition(...((q) => [q[0], 0, -q[1]])(P(0, 0)));
        for (const v of [v0, (v0 + v1) / 2, v1]) for (const u of [-7.4, -1.7]) { const h0 = RD * c01((-5 - v) / 16); kit.box('metal', '#2a2c2e', u - 0.06, u + 0.06, h0, h0 + 2.6, -v - 0.06, -v + 0.06); }
        const L = Math.hypot(v1 - v0, hB - hA), g = new THREE.BoxGeometry(6.4, 0.08, L + 0.4); g.rotateX(Math.atan2(hA - hB, v0 - v1)); g.translate(-4.55, (hA + hB) / 2 + 0.05, -(v0 + v1) / 2); kit.add('metal', g, '#2a2c2e');
        I(kit); } }
    // cassonetti colorati sulla piazzola a ovest, ringhiera zincata, cipresso
    { ground([[-711.4, -161.4], [-714.0, -161.4], [-714.0, -169.0], [-711.4, -169.0]], 'concrete', 0.05);
      [['#e8c020', -162.4], ['#3a3c3e', -163.6], ['#3a3c3e', -164.8], ['#2a5ab0', -166.0], ['#2a5ab0', -167.2]].forEach(([c, y]) => { kit.base = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-712.7, 0.05, -y); // in fila verso sud, il fronte verso il piazzale
        kit.box('matte', '#3a3c3e', -0.55, 0.55, 0.2, 1.2, -0.5, 0.5); kit.box('matte', c, -0.58, 0.58, 1.2, 1.32, -0.55, 0.55); kit.box('matte', '#c8202a', -0.22, 0.22, 0.75, 1.0, -0.505, -0.5);
        for (const sx of [-0.45, 0.45]) for (const sz of [-0.38, 0.38]) { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10); g.rotateZ(Math.PI / 2); g.translate(sx, 0.1, sz); kit.add('dark', g, '#1a1a1a'); }
        I(kit); col.addPolygon(boxPolyRot(-712.7, -y, 0.55, 0.58, Math.PI / 2), 1.35); });
      prail([[-711.55, -161.6, 0.05], [-711.55, -168.6, 0.05]], 1.0);                                                       // ringhiera a tubi verso il piazzale
      { const A = [-713.6, -160.7], L = 7.0; kit.base = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(A[0], 0, -A[1]); for (let x = 0; x <= L + 0.01; x += 1.75) kit.box('metal', '#9a9ea0', x - 0.05, x + 0.05, 0, 0.8, -0.06, 0.06);
        for (const y of [0.42, 0.62]) { kit.box('metal', '#b8bcbe', 0, L, y - 0.08, y + 0.08, -0.1, -0.06); kit.box('metal', '#9a9ea0', 0, L, y - 0.02, y + 0.02, -0.12, -0.1); } I(kit); col.addPolygon(boxPolyRot(A[0] - L / 2, -A[1], L / 2, 0.1, 0), 0.8); } // guardrail sulla strada
      tree('pine', -715.2, -169.8, 15.0, 1.45, '#1e3e1c', 0.5, 0.6); ground([[-714.0, -161.0], [-721.0, -161.0], [-721.0, -174.0], [-714.0, -174.0]], 'grass', 0.04); } // cipresso di Leyland largo
    // fianco est verso il cortile ribassato: vasi d'azalee
    for (const v of [-12, -22, -32]) { const [x, y] = FC.p(15.0, v); pot(x, y, 0.55, 0.55, 0.45, '#8a6a52', false); bush(x, y, 0.75, 0.55, '#d84a8a', 0.7, 0.45); }
  }

  // siepe centrata sulla spezzata
  function hedge2(pts, h, d, kind) { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    kit.base = new THREE.Matrix4().makeRotationY(ang(A, B)).setPosition(A[0], 0, -A[1]); hedgeBox(kit, -0.02, L + 0.02, 0, h, -d / 2, d / 2, kind, { ends: [i === 0, i === pts.length - 2] }); I(kit);
    col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, d / 2, ang(A, B)), Math.min(2, h)); } }
  // recinzione in ferro a spina (piatti inclinati fra due correnti) sopra un muretto alto kh
  function chevron(pts, kh, H, c = '#3a3c3e') { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    kit.base = new THREE.Matrix4().makeRotationY(ang(A, B)).setPosition(A[0], 0, -A[1]); kit.box('matte', '#b8b4aa', 0, L, 0, kh, -0.12, 0.12); kit.box('matte', '#a8a49a', -0.01, L + 0.01, kh, kh + 0.04, -0.14, 0.14);
    const y0 = kh + 0.04; for (const yy of [y0 + 0.06, y0 + H - 0.04]) kit.box('metal', c, 0, L, yy - 0.02, yy + 0.02, -0.015, 0.015);
    for (let x = 0; x <= L + 0.01; x += 1.8) kit.box('metal', c, Math.min(x, L) - 0.03, Math.min(x, L) + 0.03, y0, y0 + H, -0.03, 0.03);
    for (let x = 0.15; x < L - 0.1; x += 0.3) { const g = new THREE.BoxGeometry(0.02, (H - 0.1) / Math.cos(0.45), 0.012); g.rotateZ((Math.floor(x / 0.3) % 2 ? 1 : -1) * 0.45); geo(kit, 'metal', g, c, x, y0 + H / 2, 0); }
    I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.14, ang(A, B)), kh + H); } }
}
