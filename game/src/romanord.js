// Via Roma, lato nord, da via Fornaci (davanti al municipio) all'angolo con via Maglio (rilievo Street View 2025-04 e foto aerea).
// Coordinate "dati": x est, y nord; mondo = (x, quota, -y). Sui fronti a sud la x di facciata corre da ovest verso est. Scritte generiche.
//  - casa vecchia bianca (parte est di OSM 367675440): due piani, scuri di legno scoloriti, sfiati del sottotetto, portafinestra sul
//    poggiolo di pietra senza ringhiera, finestrella ad arco, vetrina chiusa col pannello di legno e il cartello, aperture alte, cavi;
//  - casa gialla (parte ovest di 367675440, con il pezzo basso 367671340 assorbito): scuri verdi, l'arco del passaggio, la vetrina
//    rientrata dell'ufficio coi cartelli, la porticina;
//  - palazzo bianco degli oculi (367670174): sette campate, aperture alte al piano terra, finestre a scuri grigi, il poggiolo centrale in
//    ferro battuto, gli oculi ovali sotto la gronda, il volume bianco sul tetto;
//  - casetta rosa stretta (367670909, in OSM troppo bassa): l'arco del passaggio con le lucine, i poggioletti in ferro, il fregio bianco traforato;
//  - blocco d'angolo (367670042): la parte rosa del bar (vetrina, insegna generica, lucine a tenda, tavolini) e il palazzo beige a tre piani
//    con le fasce e le cornici bianche, gli scuri color ardesia, l'agenzia immobiliare, la targa di via Roma; il fianco su via Maglio;
//  - casa vecchia sull'angolo opposto, fra via Roma, via Maglio e la roggia (367674422, spostata come sulla foto aerea): intonaco
//    slavato senza scuri, inferriate, portone di legno con la lunetta in ferro, cornici ad arco, poggiolo arrugginito col cartello,
//    sul fianco la porta, la finestra veneziana e il vano chiuso col pannello; davanti il piazzale di cemento coi copertoni.
import * as THREE from 'three';
import { DETAILED, SPEC_H, mulberry } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';
import { massKit } from './fornaci.js';

export const RN_A = 367675440, RN_A_LOW = 367671340, RN_B = 367670174, RN_C = 367670909, RN_D = 367670042, RN_E = 367674422;
const H_WO = 7.4, H_YE = 7.1, H_B = 7.4, H_C = 7.7, H_PB = 8.0, H_BE = 10.0, H_E = 9.0;
const HEIGHTS = { [RN_A]: H_WO, [RN_B]: H_B, [RN_C]: H_C, [RN_D]: H_BE, [RN_E]: H_E };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

// la casa gialla arriva fino al palazzo degli oculi: il pezzo basso di OSM (367671340) è la sua testata, alta come lei
const A_POLY = [[-238.7, -66.0], [-241.9, -56.1], [-253.5, -59.1], [-252.9, -60.9], [-258.9, -62.0], [-260.9, -68.4], [-259.4, -72.7]];
// casa vecchia fra via Roma e via Maglio: sulla foto aerea e da Street View sta 1 m più a est e 1,5 m più a sud di OSM
const E_POLY = [[-333.4, -70.3], [-327.0, -83.9], [-334.2, -87.2], [-341.0, -73.8]];
export function prepareRomaNord(map) {
  for (const b of map.buildings) if (b.id === RN_A) b.poly = A_POLY.map((p) => [...p]);
  for (const b of map.buildings) if (b.id === RN_E) b.poly = E_POLY.map((p) => [...p]);
  for (let i = map.buildings.length - 1; i >= 0; i--) if (map.buildings[i].id === RN_A_LOW) map.buildings.splice(i, 1);
}

function textures(canvasTex) {
  const T = {};
  T.roma = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#eeebe4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#1e1e1e'; g.textAlign = 'center'; g.font = 'bold 64px Georgia'; g.fillText('Via Roma', w / 2, 102); });
  T.osb = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8935a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) { const c = 150 + Math.random() * 70; g.fillStyle = `rgba(${c},${c * 0.68},${c * 0.4},0.55)`; g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * 6.3); g.fillRect(-12, -3, 18 + Math.random() * 20, 4 + Math.random() * 4); g.restore(); } }, true);
  T.affitto = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#e8dcae'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a2a'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#6a2a1a'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('AFFITTASI', w / 2, 46); g.font = '18px Arial'; g.fillText('tel. 049 000 0000', w / 2, 76); });
  T.office = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#2c3438'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = 20 + i * 120, y = 20 + j * 78; g.fillStyle = '#f2f0ea'; g.fillRect(x, y, 96, 64); g.fillStyle = ['#e8a23a', '#3a7ab8', '#c84a3a', '#4a9a5a'][(i + j) % 4]; g.fillRect(x + 6, y + 6, 40, 30); g.fillStyle = '#8a8a86'; for (let k = 0; k < 4; k++) g.fillRect(x + 52, y + 8 + k * 9, 36, 4); } });
  T.fret = canvasTex(512, 96, (g, w, h) => { // fregio bianco traforato sotto la gronda della casetta rosa
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a5a50';
    for (let x = 16; x < w; x += 32) { g.beginPath(); g.ellipse(x, h / 2, 7, 14, 0, 0, 6.29); g.fill(); g.beginPath(); g.ellipse(x + 16, h / 2 - 22, 5, 5, 0, 0, 6.29); g.fill(); g.beginPath(); g.ellipse(x + 16, h / 2 + 22, 5, 5, 0, 0, 6.29); g.fill(); }
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
  }, true);
  T.bar = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.font = 'italic 36px Georgia'; g.fillText('Bar Caffetteria', w / 2, 40); g.font = 'italic bold 30px Georgia'; g.fillText('Caffè · Aperitivi', w / 2, 80); });
  T.caffe = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#26221e'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e8d2'; g.textAlign = 'center'; g.font = 'bold 30px Georgia'; g.fillText('CAFFÈ', w / 2, 58); g.strokeStyle = '#c8a860'; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12); });
  T.blade = canvasTex(96, 192, (g, w, h) => { g.fillStyle = '#2a2420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a860'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#f2e8d2'; g.textAlign = 'center'; g.font = 'bold 22px Georgia'; for (const [i, c] of [...'CAFFÈ'].entries()) g.fillText(c, w / 2, 40 + i * 30); });
  T.agency = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e2a4a'; g.beginPath(); g.moveTo(14, 48); g.lineTo(50, 14); g.lineTo(86, 48); g.lineTo(76, 48); g.lineTo(50, 24); g.lineTo(24, 48); g.fill(); g.font = 'bold 40px Arial'; g.textAlign = 'left'; g.fillText('IMMOBILIARE', 104, 47); });
  T.houses = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#20282c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const x = 16 + i * 120, y = 14 + j * 92; g.fillStyle = '#f4f2ec'; g.fillRect(x, y, 104, 80); g.fillStyle = ['#9ab8d0', '#c8b890', '#a8c098', '#d0a890'][(i * 3 + j) % 4]; g.fillRect(x + 6, y + 6, 92, 44); g.fillStyle = '#3a3a3a'; g.fillRect(x + 6, y + 56, 60, 5); g.fillStyle = '#c83a2a'; g.fillRect(x + 6, y + 66, 40, 6); } });
  T.menu = canvasTex(64, 96, (g, w, h) => { g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a1a'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('LISTINO', w / 2, 16); for (let k = 0; k < 8; k++) { g.fillRect(8, 26 + k * 8, 30, 2); g.fillRect(46, 26 + k * 8, 10, 2); } });
  T.rail = canvasTex(256, 128, (g, w, h) => { // ringhiera in ferro battuto arrugginita: riccioli fra i montanti (trasparente)
    g.clearRect(0, 0, w, h); g.strokeStyle = '#6a3a24'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.lineWidth = 3;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x + 16, 4); g.lineTo(x + 16, h - 4); g.stroke(); for (const sd of [-1, 1]) { g.beginPath(); g.arc(x + 16 + sd * 8, 40, 8, 0, 6.29); g.stroke(); g.beginPath(); g.arc(x + 16 + sd * 8, 88, 8, 0, 6.29); g.stroke(); } g.beginPath(); g.arc(x + 16, 64, 12, 0, 6.29); g.stroke(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(0, 18); g.lineTo(w, 18); g.moveTo(0, h - 18); g.lineTo(w, h - 18); g.stroke();
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${150 + Math.random() * 40},${70 + Math.random() * 30},30,0.9)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, true);
  T.fan = canvasTex(256, 96, (g, w, h) => { // lunetta del portone: grata a raggiera con le volute (trasparente)
    g.clearRect(0, 0, w, h); g.strokeStyle = '#2a2420'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.lineWidth = 3;
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; g.beginPath(); g.moveTo(w / 2, h - 4); g.lineTo(w / 2 + Math.cos(a) * 140, h - 4 - Math.sin(a) * 140); g.stroke(); }
    for (const rr of [26, 60]) { g.beginPath(); g.arc(w / 2, h - 4, rr, Math.PI, 0); g.stroke(); }
    for (const x of [24, 62, w - 62, w - 24]) { g.beginPath(); g.arc(x, h / 2, 13, 0, 6.29); g.stroke(); } }, false);
  T.serr = canvasTex(256, 160, (g, w, h) => { // cartello generico sulla ringhiera
    g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, 34); g.fillStyle = '#ffffff'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('PRODUZIONE E POSA', w / 2, 24);
    g.fillStyle = '#c8202a'; g.font = 'bold 44px Arial'; g.fillText('INFISSI', w / 2, 82); g.fillStyle = '#2a2a2a'; g.font = 'italic 20px Georgia'; g.fillText('serramenti in PVC e legno', w / 2, 112); g.font = 'bold 18px Arial'; g.fillText('tel. 049 000 0000', w / 2, 142);
    g.strokeStyle = '#c8202a'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); });
  return T;
}

export function buildRomaNord({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  if (!B.has(RN_A)) return;
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, hole, win, surround, railing, tp } = fk;
  const { tubeL, pavePoly, dist, mass, eave, pipeD, roofOn, notch } = massKit(kit, fk);
  const tx = textures(canvasTex), r = mulberry(7321);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // ---- attrezzi di facciata (nel riferimento corrente, kit.base = M)
  const sur = (a, b, y0, y1, c = '#f4f1ea', t = 0.14, d = 0.06) => { kit.box('matte', c, a - t, a, y0, y1 + t, 0, d); kit.box('matte', c, b, b + t, y0, y1 + t, 0, d); kit.box('matte', c, a - t, b + t, y1, y1 + t, 0, d); };
  const sillW = (a, b, y, c = '#f0ece2') => kit.box('matte', c, a - 0.2, b + 0.2, y - 0.08, y, 0, 0.1);
  const louvres = (a, b, y0, y1, c) => { hole(a, b, y0, y1); kit.box('glass', '#3a4248', a, b, y0, y1, -0.16, -0.14); const m = (a + b) / 2; for (const [p, q] of [[a + 0.015, m - 0.008], [m + 0.008, b - 0.015]]) kit.box('slats', c, p, q, y0 + 0.02, y1 - 0.02, -0.09, -0.05); kit.box('matte', '#2a2a2a', m - 0.008, m + 0.008, y0 + 0.02, y1 - 0.02, -0.09, -0.05); };
  const planks = (a, b, y0, y1, c, worn = false) => { hole(a, b, y0, y1); kit.box('glass', '#3a4248', a, b, y0, y1, -0.16, -0.14); const m = (a + b) / 2; for (const [p, q] of [[a + 0.015, m - 0.008], [m + 0.008, b - 0.015]]) { kit.box('matte', c, p, q, y0 + 0.02, y1 - 0.02, -0.09, -0.05); for (let x = p + 0.1; x < q - 0.03; x += 0.1) kit.box('matte', worn ? (r() < 0.5 ? '#a07a58' : '#6e4e36') : '#30363c', x - 0.006, x + 0.006, y0 + 0.04, y1 - 0.04, -0.05, -0.047); for (const y of [y0 + 0.22, y1 - 0.22]) kit.box('matte', c, p + 0.03, q - 0.03, y - 0.05, y + 0.05, -0.05, -0.035); } };
  const recess = (a, b, y1, inner = '#ebe6da', door = null, depth = 0.7) => { hole(a, b, 0, y1); notch(a, b, depth + 0.05, y1); kit.box('matte', inner, a, a + 0.04, 0, y1, -depth, -0.02); kit.box('matte', inner, b - 0.04, b, 0, y1, -depth, -0.02); kit.box('matte', inner, a, b, y1 - 0.04, y1, -depth, -0.02); kit.box('matte', '#bdb6a8', a, b, 0, 0.04, -depth, 0.02); if (door) kit.box('matte', door, a + 0.04, b - 0.04, 0.04, Math.min(y1 - 0.05, 2.35), -depth, -depth + 0.04); };
  const glassDoor = (a, b, y1, fc = '#3a3e40', z = -0.18, map = null) => { hole(a, b, 0, y1); kit.box('glass', '#2a3236', a, b, 0.02, y1, z - 0.02, z); if (map) tp(kit.base, (a + b) / 2, y1 * 0.5, z + 0.004, b - a - 0.14, y1 * 0.62, map); for (const x of [a + 0.03, b - 0.03, (a + b) / 2]) kit.box('metal', fc, x - 0.03, x + 0.03, 0, y1, z, z + 0.05); for (const y of [0.02, y1 - 0.06, y1 * 0.72]) kit.box('metal', fc, a, b, y, y + 0.06, z, z + 0.05); kit.box('matte', '#d8d2c6', a, b, 0, 0.03, z, 0.04); };
  // pennacchi di un arco (centro cx,cy raggio R, dall'angolo aL all'angolo aR): due mezze forme, perché la chiave tocca il filo superiore
  const spandrels = (cx, cy, R, aL, aR, c) => { const top = cy + R, P = (t) => [cx + R * Math.cos(t), cy + R * Math.sin(t)];
    const l = new THREE.Shape(); l.moveTo(P(aL)[0], top); l.lineTo(...P(aL)); l.absarc(cx, cy, R, aL, Math.PI / 2, true); l.lineTo(P(aL)[0], top);
    const q = new THREE.Shape(); q.moveTo(cx, top); q.absarc(cx, cy, R, Math.PI / 2, aR, true); q.lineTo(P(aR)[0], top); q.lineTo(cx, top);
    for (const sh of [l, q]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -0.3); kit.add('plaster', g, c); } };
  const bulbs = (x0, x1, y, drop, curtain = true) => { // lucine: festone fra x0 e x1 e, se a tenda, pendenti
    const n = Math.max(2, Math.round((x1 - x0) / 0.55)); let prev = null;
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, sag = curtain ? 0.03 * Math.sin(i * 1.7) : 0, p = [x, y - sag, 0.08]; if (prev) tubeL(prev, p, 0.004, '#e8e6de'); prev = p;
      if (curtain && i < n) { const L = drop * (0.5 + 0.5 * Math.abs(Math.sin(i * 0.9))), xm = x + (x1 - x0) / n / 2; tubeL([xm, y, 0.08], [xm, y - L, 0.09], 0.003, '#e8e6de'); for (let k = 1; k <= 3; k++) kit.box('led', '#fff6d8', xm - 0.012, xm + 0.012, y - L * k / 3 - 0.012, y - L * k / 3 + 0.012, 0.075, 0.1); } }
  };
  const chair = (M, x, z, a) => { kit.base = M.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(a)); const c = '#b8bcbe'; for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) kit.box('metal', c, p - 0.012, p + 0.012, 0, 0.45, q - 0.012, q + 0.012); kit.box('metal', c, -0.22, 0.22, 0.44, 0.47, -0.22, 0.22); for (const p of [-0.2, 0.2]) kit.box('metal', c, p - 0.012, p + 0.012, 0.45, 0.85, -0.22, -0.2); kit.box('metal', c, -0.21, 0.21, 0.6, 0.85, -0.225, -0.205); kit.base = M; };
  const table = (M, x, z) => { kit.base = M; tubeL([x, 0.02, z], [x, 0.72, z], 0.025, '#3a3a3a'); const g = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 18); g.translate(x, 0.74, z); kit.add('metal', g, '#d4d6d6'); const h = new THREE.CylinderGeometry(0.2, 0.22, 0.03, 14); h.translate(x, 0.02, z); kit.add('metal', h, '#3a3a3a'); };

  // =========================================================== 1-2. casa vecchia bianca e casa gialla (OSM 367675440)
  const A = B.get(RN_A).poly, W0 = [-259.4, -72.7], E0 = [-238.7, -66.0], LA = dist(W0, E0), XS = 10.66, SP = lerp(W0, E0, XS / LA), SB = [-252.68, -58.88];
  const YE_POLY = [W0, SP, SB, [-253.5, -59.1], [-252.9, -60.9], [-258.9, -62.0], [-260.9, -68.4]], WO_POLY = [SP, E0, [-241.9, -56.1], SB];
  const YEL = '#ecd9a6', GRN = '#3d6a52', WHT = '#f2f0ea', OLD = '#8b6446';
  mass(YE_POLY, H_YE, YEL, [
    [lerp(W0, SP, 0.5), (M, L) => { kit.base = M; // casa gialla, x da ovest
      recess(0.86, 2.16, 2.5, '#e6d4a2', '#5a4a3a', 0.25); kit.base = M; kit.box('metal', '#cfcac0', 2.3, 2.42, 1.0, 1.5, 0, 0.04);
      { const a = 2.56, b = 4.96, ys = 2.0, rr = (b - a) / 2, D = 2.2; hole(a, b, 0, ys + rr); notch(a, b, 0.3 + D + 0.1, ys + rr); spandrels((a + b) / 2, ys, rr, Math.PI, 0, YEL);
        kit.box('plaster', '#dcc994', a - 0.05, a, 0, ys + rr, -0.3 - D, -0.3); kit.box('plaster', '#dcc994', b, b + 0.05, 0, ys + rr, -0.3 - D, -0.3); kit.box('plaster', '#e6d6a6', a, b, ys + rr - 0.05, ys + rr, -0.3 - D, -0.3); // pareti e soffitto del passaggio
        kit.box('matte', '#4a3a2e', (a + b) / 2 - 0.5, (a + b) / 2 + 0.5, 0, 2.3, -0.3 - D + 0.05, -0.3 - D + 0.1); kit.box('matte', '#bdb39a', a, b, 0, 0.03, -0.3 - D, -0.3); for (const [p, q] of [[a - 0.22, a], [b, b + 0.22]]) kit.box('matte', '#f2ead6', p, q, ys - 0.08, ys, 0, 0.04);
        for (const x of [a - 0.18, b + 0.18]) kit.box('metal', '#ece8de', x - 0.09, x + 0.09, 1.0, 1.5, 0, 0.03); }
      kit.base = M; kit.box('matte', '#e2cf98', 5.0, 6.2, 0, 2.95, 0, 0.05);
      // vetrina rientrata dell'ufficio: telaio bronzo, cartelli dietro il vetro, citofono
      { const a = 6.36, b = 9.86, D = 1.4; hole(a, b, 0, 2.95); notch(a, b, D + 0.1, 2.95); kit.box('plaster', '#e2cf98', a, a + 0.05, 0, 2.95, -D, -0.02); kit.box('plaster', '#e2cf98', b - 0.05, b, 0, 2.95, -D, -0.02); kit.box('plaster', '#efe2bc', a, b, 2.9, 2.95, -D, -0.02); kit.box('matte', '#c9c0ac', a, b, 0, 0.04, -D, 0.04);
        kit.box('glass', '#2a3236', a + 0.05, b - 0.05, 0.04, 2.9, -D - 0.02, -D); tp(M, a + 1.1, 1.45, -D + 0.005, 1.3, 1.3, tx.office); tp(M, b - 0.9, 1.45, -D + 0.005, 1.1, 1.3, tx.office);
        for (const x of [a + 0.08, a + 2.0, a + 2.85, b - 0.08]) kit.box('metal', '#5a4a34', x - 0.035, x + 0.035, 0.04, 2.9, -D, -D + 0.06); for (const y of [0.04, 2.3, 2.86]) kit.box('metal', '#5a4a34', a + 0.05, b - 0.05, y, y + 0.05, -D, -D + 0.06); kit.box('metal', '#c8c8c4', a + 2.15, a + 2.25, 1.0, 1.1, -D, -D + 0.08);
        kit.box('metal', '#8a8a86', b + 0.15, b + 0.3, 1.25, 1.55, 0, 0.04); }
      kit.base = M; kit.box('matte', '#e2cf98', 9.86, L, 0, 2.95, 0, 0.05);
      for (const [xc, w] of [[1.06, 0.78], [2.56, 0.78], [4.16, 0.8], [6.46, 0.95], [8.86, 0.95]]) { louvres(xc - w / 2, xc + w / 2, 4.05, 5.6, GRN); sur(xc - w / 2, xc + w / 2, 4.05, 5.6, '#f2ead6', 0.12, 0.04); sillW(xc - w / 2, xc + w / 2, 4.05, '#f0e6cc'); }
      kit.box('matte', '#d8c58e', 0, L, 0, 0.3, 0, 0.012); eave(M, 0, L, H_YE, 0.7, '#efe6cc', '#6a5444', '#5a4a3a'); pipeD(M, 0.15, H_YE + 0.2, '#7a6450'); I0(); }],
  ]);
  mass(WO_POLY, H_WO, WHT, [
    [lerp(SP, E0, 0.5), (M, L) => { kit.base = M; const X = (x) => x - XS; // casa vecchia bianca: x di facciata misurata dall'estremo ovest della coppia
      { const a = X(11.26), b = X(14.46); hole(a, b, 0, 2.6); kit.box('matte', '#6a5a4a', a, b, 0, 2.6, -0.24, -0.22); tp(M, (a + b) / 2, 1.3, -0.04, b - a, 2.6, tx.osb); kit.box('matte', '#b08050', a, b, 0, 2.6, -0.06, -0.045); tp(M, a + 0.9, 2.05, -0.035, 0.6, 0.23, tx.affitto); kit.base = M; sur(a, b, 0, 2.6, '#ece9e0', 0.12, 0.03); }
      recess(X(16.41), X(17.31), 2.6, '#e6e2d8', '#6a4e38', 0.45); kit.base = M; recess(X(18.61), X(19.51), 2.6, '#e6e2d8', '#7a5a40', 0.55); kit.base = M; recess(X(20.56), X(21.41), 2.6, '#e6e2d8', null, 0.7); kit.base = M;
      kit.box('matte', '#dcd8ce', X(16.16), X(17.56), 3.3, 3.45, 0, 0.42); for (const x of [X(16.35), X(17.37)]) kit.box('matte', '#d2cec4', x - 0.07, x + 0.07, 2.95, 3.3, 0, 0.36); // poggiolo di pietra
      planks(X(16.41), X(17.31), 3.45, 5.75, OLD, true); kit.base = M; sur(X(16.41), X(17.31), 3.45, 5.75, '#ece9e0', 0.1, 0.03);
      for (const [xc, w] of [[20.96, 0.75], [19.06, 0.85], [14.81, 0.9], [11.96, 1.1]]) { planks(X(xc) - w / 2, X(xc) + w / 2, 4.1, 5.6, OLD, true); kit.base = M; sur(X(xc) - w / 2, X(xc) + w / 2, 4.1, 5.6, '#ece9e0', 0.1, 0.03); sillW(X(xc) - w / 2, X(xc) + w / 2, 4.1, '#e2ded4'); }
      { const xc = X(20.21); hole(xc - 0.18, xc + 0.18, 4.5, 5.2); kit.box('glass', '#2e363c', xc - 0.18, xc + 0.18, 4.5, 5.2, -0.16, -0.14); kit.arc('matte', '#ece9e0', xc, 5.02, 0.22, 0.04, 0.01, Math.PI, 4, 10); kit.box('matte', '#ece9e0', xc - 0.24, xc + 0.24, 4.42, 4.5, 0, 0.06); }
      for (const xc of [12.06, 14.76, 16.86, 18.86, 20.86]) { const x = X(xc); hole(x - 0.3, x + 0.3, 6.55, 6.8); kit.box('dark', '#2a2a28', x - 0.3, x + 0.3, 6.55, 6.8, -0.12, -0.1); for (let k = 0; k < 5; k++) kit.box('metal', '#6a6a66', x - 0.28, x + 0.28, 6.57 + k * 0.05, 6.59 + k * 0.05, -0.1, -0.06); sur(x - 0.3, x + 0.3, 6.55, 6.8, '#e8e4da', 0.06, 0.02); }
      for (const [y, s] of [[6.05, 0.18], [6.2, 0.12]]) { let p = [0, y, 0.05]; for (let k = 1; k <= 8; k++) { const x = (L + 0.3) * k / 8, q = [x, y - s * Math.sin(k / 8 * Math.PI), 0.05]; tubeL(p, q, 0.008, '#1e1e1e'); p = q; } }
      kit.box('dark', '#4a4a48', X(21.1), X(21.3), 5.95, 6.25, 0, 0.06);
      for (let k = 0; k < 14; k++) { const x = r() * L, y = 0.3 + r() * 6; kit.box('matte', '#d8d4cb', x, x + 0.2 + r() * 0.8, y, y + 0.1 + r() * 0.4, 0, 0.004); } // macchie e rappezzi
      kit.box('matte', '#cfcac0', 0, L, 0, 0.35, 0, 0.012); eave(M, 0, L, H_WO, 0.6, '#ece8de', '#5a4a3c', '#4a3a30'); pipeD(M, 0.12, H_WO + 0.15, '#6a6a66'); pipeD(M, L - 0.12, H_WO + 0.15, '#6a6a66'); I0(); }],
    [[-240.3, -61.05], (M, L) => { kit.base = M; planks(3.0, 3.8, 4.1, 5.5, OLD, true); kit.base = M; planks(6.5, 7.3, 4.1, 5.5, OLD, true); kit.base = M; eave(M, 0, L, H_WO, 0.6, '#ece8de', '#5a4a3c', '#4a3a30'); I0(); }],
  ]);
  { const F = frame(W0, unit(W0, E0)); roofOn(F, 0, XS, -9.5, 0, H_YE, '#8a5a46', 0.7, 0.32); roofOn(F, XS, LA, -10.2, 0, H_WO, '#7e5444', 0.6, 0.34); }

  // =========================================================== 3. palazzo bianco degli oculi (367670174)
  const BW = [-275.1, -76.9], BE = [-259.4, -72.7], LB = dist(BW, BE), BWH = '#f3f1ea', SH = '#3e454c';
  mass(B.get(RN_B).poly, H_B, BWH, [
    [lerp(BW, BE, 0.5), (M, L) => { kit.base = M; const bx = (k) => 1.16 + k * (L - 2.32) / 6;
      for (let k = 0; k < 7; k++) { const x = bx(k), a = x - 0.58, b = x + 0.58;
        if (k === 0 || k === 6) { recess(a + 0.1, b - 0.1, 2.95, '#e8e6e0', '#3a3a38', 0.35); kit.base = M; }
        else glassDoor(a, b, 2.95, '#2e3234', -0.2, k === 3 ? null : null); kit.base = M; sur(a, b, 0, 2.95, '#fbfaf6', 0.16, 0.05);
        if (k === 3) { planks(a + 0.12, b - 0.12, 3.75, 5.9, SH); kit.base = M; sur(a + 0.12, b - 0.12, 3.75, 5.9, '#fbfaf6', 0.14, 0.05); kit.box('matte', '#e8e4da', a - 0.05, b + 0.05, 3.62, 3.75, 0, 0.5); for (const xx of [a + 0.05, b - 0.05]) kit.box('matte', '#ddd8cc', xx - 0.06, xx + 0.06, 3.3, 3.62, 0, 0.42);
          const z = 0.46; for (const xx of [a + 0.02, b - 0.02]) kit.box('metal', '#1e1e1e', xx - 0.015, xx + 0.015, 3.75, 4.75, 0, z); kit.box('metal', '#1e1e1e', a, b, 4.72, 4.76, z - 0.02, z + 0.02); kit.box('metal', '#1e1e1e', a, b, 3.8, 3.83, z - 0.015, z + 0.015);
          for (let i = 0; i < 4; i++) { const cx = a + 0.17 + i * ((b - a - 0.34) / 3); const g = new THREE.TorusGeometry(0.13, 0.01, 4, 14); g.translate(cx, 4.27, z); kit.add('metal', g, '#1e1e1e'); const h = new THREE.TorusGeometry(0.06, 0.008, 4, 10); h.translate(cx, 4.27, z); kit.add('metal', h, '#1e1e1e'); }
          for (const xx of [a + 0.02, b - 0.02]) kit.box('metal', '#1e1e1e', xx - 0.012, xx + 0.012, 3.75, 4.75, 0.02, 0.05); kit.box('metal', '#1e1e1e', a, b, 4.72, 4.76, 0, z); }
        else { planks(x - 0.48, x + 0.48, 4.05, 5.6, SH); kit.base = M; sur(x - 0.48, x + 0.48, 4.05, 5.6, '#fbfaf6', 0.14, 0.05); sillW(x - 0.48, x + 0.48, 4.05, '#f4f2ec'); }
        // oculo ovale sotto la gronda
        { const g = new THREE.CylinderGeometry(0.27, 0.27, 0.12, 18); g.rotateX(Math.PI / 2); g.scale(1, 0.42, 1); g.translate(x, 6.6, -0.02); kit.add('dark', g, '#1e2224'); const t = new THREE.TorusGeometry(0.28, 0.035, 4, 20); t.scale(1, 0.45, 1); t.translate(x, 6.6, 0.03); kit.add('matte', t, '#e6e2d8'); } }
      kit.box('matte', '#e4e0d6', 0, L, 0, 0.3, 0, 0.015); kit.box('matte', '#f6f4ee', -0.05, L + 0.05, H_B - 0.32, H_B, 0, 0.12); eave(M, 0, L, H_B, 0.75, '#ece8de', '#3a2e28', '#3a2e28'); pipeD(M, 0.12, H_B + 0.15, '#4a4440'); I0(); }],
  ]);
  { const F = frame(BW, unit(BW, BE)); roofOn(F, 0, LB, -5.0, 0, H_B, '#7c5446', 0.75, 0.3);
    // volume bianco sul tetto, arretrato, col tetto piano e una finestra
    kit.base = F.M(); kit.box('plaster', BWH, 6.35, 11.35, H_B - 0.5, H_B + 2.9, -4.4, -1.6); kit.box('matte', '#e6e2d8', 6.25, 11.45, H_B + 2.9, H_B + 3.05, -4.5, -1.5); kit.box('matte', '#b8b2a6', 6.3, 11.4, H_B + 3.05, H_B + 3.1, -4.45, -1.55);
    kit.box('glass', '#2e363c', 9.6, 10.3, H_B + 1.2, H_B + 2.2, -1.6, -1.58); kit.box('matte', '#f4f2ec', 9.5, 10.4, H_B + 1.1, H_B + 1.2, -1.6, -1.5); I0(); }

  // =========================================================== 4. casetta rosa stretta con l'arco (367670909)
  const CW = [-279.0, -78.0], CE = [-275.1, -76.9], LC = dist(CW, CE), PNK = '#e8917f', PGN = '#2f6a52';
  const balconette = (a, b, y) => { const z = 0.22; kit.box('matte', '#efe8dc', a - 0.05, b + 0.05, y - 0.08, y, 0, z + 0.04); for (const x of [a, b]) kit.box('metal', '#1e1e1e', x - 0.012, x + 0.012, y, y + 0.48, z - 0.012, z + 0.012); kit.box('metal', '#1e1e1e', a, b, y + 0.46, y + 0.49, z - 0.015, z + 0.015);
    for (let x = a + 0.13; x < b - 0.06; x += 0.2) { const g = new THREE.TorusGeometry(0.075, 0.008, 4, 10); g.translate(x, y + 0.24, z); kit.add('metal', g, '#1e1e1e'); } for (const x of [a, b]) kit.box('metal', '#1e1e1e', x - 0.01, x + 0.01, y + 0.44, y + 0.47, 0, z); };
  mass(B.get(RN_C).poly, H_C, PNK, [
    [lerp(CW, CE, 0.5), (M, L) => { kit.base = M;
      { const a = 0.42, b = L - 0.42, ys = 2.35, rr = (b - a) / 2, rise = 0.55, D = 3.2, R = (rr * rr + rise * rise) / (2 * rise), cy = ys + rise - R, ang = Math.asin(rr / R); hole(a, b, 0, ys + rise); notch(a, b, 0.3 + D + 0.1, ys + rise);
        spandrels(L / 2, cy, R, Math.PI / 2 + ang, Math.PI / 2 - ang, PNK);
        const bandS = new THREE.Shape(); bandS.absarc(L / 2, cy, R + 0.2, Math.PI / 2 - ang - 0.04, Math.PI / 2 + ang + 0.04, false); bandS.absarc(L / 2, cy, R, Math.PI / 2 + ang + 0.04, Math.PI / 2 - ang - 0.04, true); const gb = new THREE.ExtrudeGeometry(bandS, { depth: 0.03, bevelEnabled: false, curveSegments: 12 }); kit.add('matte', gb, '#c86a5a');
        kit.box('plaster', '#f0e8dc', a, a + 0.04, 0, ys + rise, -0.3 - D, -0.3); kit.box('plaster', '#f0e8dc', b - 0.04, b, 0, ys + rise, -0.3 - D, -0.3); kit.box('plaster', '#f4eee4', a, b, ys + rise - 0.04, ys + rise, -0.3 - D, -0.3); kit.box('matte', '#b8b0a2', a, b, 0, 0.03, -0.3 - D, 0.1);
        kit.box('matte', '#2a2622', a + 0.1, b - 0.1, 0.03, 2.6, -0.3 - D, -0.3 - D + 0.06); for (let x = a + 0.3; x < b - 0.2; x += 0.3) kit.box('matte', '#1e1a18', x - 0.01, x + 0.01, 0.1, 2.55, -0.3 - D + 0.06, -0.3 - D + 0.065);
        for (let k = 0; k < 9; k++) { const t = Math.PI / 2 - ang + (2 * ang) * k / 8, t2 = Math.PI / 2 - ang + (2 * ang) * (k + 1) / 8, p = [L / 2 + Math.cos(t) * (R + 0.05), cy + Math.sin(t) * (R + 0.05), 0.06]; if (k < 8) tubeL(p, [L / 2 + Math.cos(t2) * (R + 0.05), cy + Math.sin(t2) * (R + 0.05), 0.06], 0.004, '#e8e6de');
          const Ld = 0.25 + (k % 3) * 0.15; tubeL(p, [p[0], p[1] - Ld, 0.07], 0.003, '#e8e6de'); for (let j = 1; j <= 3; j++) kit.box('led', '#fff6d8', p[0] - 0.012, p[0] + 0.012, p[1] - Ld * j / 3 - 0.012, p[1] - Ld * j / 3 + 0.012, 0.055, 0.085); }
        table(M, L / 2 - 0.3, -1.6); chair(M, L / 2 - 0.85, -1.6, Math.PI / 2); chair(M, L / 2 + 0.25, -1.6, -Math.PI / 2); kit.base = M; }
      bulbs(-0.1, L + 0.1, 3.5, 0.55);
      kit.box('matte', '#f2ece0', -0.05, L + 0.05, 3.55, 3.75, 0, 0.1);
      for (const xc of [1.08, L - 1.08]) { louvres(xc - 0.38, xc + 0.38, 4.05, 5.6, PGN); sur(xc - 0.38, xc + 0.38, 4.05, 5.6, '#f6f0e6', 0.13, 0.05); balconette(xc - 0.48, xc + 0.48, 4.05); kit.base = M; kit.box('matte', '#f6f0e6', xc - 0.55, xc + 0.55, 5.74, 5.84, 0, 0.1); }
      kit.box('matte', '#f2ece0', -0.05, L + 0.05, 6.1, 6.28, 0, 0.1); tp(M, L / 2, 6.66, 0.05, L, 0.76, tx.fret); kit.base = M; kit.box('matte', '#f2ece0', -0.05, L + 0.05, 7.04, 7.2, 0, 0.12); kit.box('matte', '#f2ece0', -0.12, L + 0.12, 7.2, 7.7, 0, 0.2); kit.box('matte', '#e4ddd0', -0.15, L + 0.15, 7.7, 7.78, 0, 0.32);
      kit.box('matte', '#e9d6c8', 0, L, 6.28, 7.04, 0, 0.03);
      kit.box('matte', '#c87a6a', 0, L, 0, 0.3, 0, 0.012); I0(); }],
  ]);
  { const F = frame(CW, unit(CW, CE)); roofOn(F, 0, LC, -4.2, 0, H_C + 0.05, '#8a5a46', 0.25, 0.3); }

  // =========================================================== 5. blocco d'angolo: parte rosa del bar e palazzo beige (367670042)
  const DW = [-303.0, -84.4], DE = [-279.0, -78.0], LD = dist(DW, DE), XP = LD - 5.9, PP = lerp(DW, DE, XP / LD), PB = [-286.7, -71.0];
  const D_ALL = B.get(RN_D).poly, PINK_POLY = [PP, DE, [-280.9, -69.5], PB], BEIGE_POLY = [DW, PP, PB, [-287.9, -66.0], [-295.5, -68.0], [-295.2, -69.5], [-305.9, -72.5]];
  mass(PINK_POLY, H_PB, PNK, [
    [lerp(PP, DE, 0.5), (M, L) => { kit.base = M; // parte rosa del bar, x da ovest (dal palazzo beige)
      { const a = 0.75, b = L - 0.75; hole(a, b, 0, 2.95); notch(a, b, 0.62, 2.95); kit.box('glass', '#2a3236', a, b, 0.05, 2.9, -0.55, -0.53); kit.box('matte', '#f4f2ec', a, b, 0, 2.95, -0.56, -0.55);
        for (const x of [a + 0.06, a + 1.5, b - 1.5, b - 0.06]) kit.box('metal', '#b8babc', x - 0.03, x + 0.03, 0.05, 2.9, -0.53, -0.47); for (const y of [0.05, 2.25, 2.85]) kit.box('metal', '#b8babc', a, b, y, y + 0.05, -0.53, -0.47);
        kit.box('matte', '#efece4', a, a + 0.05, 0, 2.95, -0.55, 0); kit.box('matte', '#efece4', b - 0.05, b, 0, 2.95, -0.55, 0); kit.box('matte', '#efece4', a, b, 2.9, 2.95, -0.55, 0); kit.box('matte', '#d8d6d0', a, b, 0, 0.04, -0.55, 0.05); kit.box('matte', '#b8b4ac', a + 0.4, b - 0.4, 0.04, 0.05, -0.5, -0.1);
        sur(a, b, 0, 2.95, '#fbfaf6', 0.2, 0.07); tp(M, (a + b) / 2 - 0.4, 3.32, 0.09, 3.0, 0.52, tx.bar); tp(M, b - 0.35, 3.32, 0.09, 0.7, 0.52, tx.caffe); kit.base = M; kit.box('matte', '#2a2a2a', a + 0.75, b + 0.05, 3.04, 3.6, 0.05, 0.085);
        kit.box('matte', '#d8a832', a + 0.1, b - 0.1, 2.55, 2.75, -0.45, -0.42); tp(M, a - 0.5, 1.45, 0.07, 0.22, 0.32, tx.menu); tp(M, a - 0.5, 1.05, 0.07, 0.22, 0.32, tx.menu); kit.base = M; kit.box('metal', '#9a9a96', a - 0.64, a - 0.36, 0.86, 1.64, 0.03, 0.065); }
      bulbs(-0.1, L + 0.1, 3.95, 0.5);
      for (const xc of [1.3, L / 2, L - 1.3]) { louvres(xc - 0.42, xc + 0.42, 4.5, 6.05, PGN); sur(xc - 0.42, xc + 0.42, 4.5, 6.05, '#f6f0e6', 0.13, 0.05); sillW(xc - 0.42, xc + 0.42, 4.5, '#f0e8dc'); }
      kit.box('matte', '#f2ece0', -0.05, L + 0.05, H_PB - 0.45, H_PB, 0, 0.14); eave(M, 0, L, H_PB, 0.6, '#ece6da', '#4a3a30', '#4a3a30'); kit.box('matte', '#c87a6a', 0, L, 0, 0.3, 0, 0.012);
      // insegna a bandiera sullo spigolo col palazzo beige
      kit.box('metal', '#2a2a2a', 0.15, 0.22, 4.3, 4.36, 0, 0.75); tubeL([0.2, 4.36, 0.0], [0.2, 4.8, 0.0], 0.012, '#2a2a2a'); tubeL([0.2, 4.8, 0.0], [0.2, 4.36, 0.7], 0.008, '#2a2a2a'); kit.box('matte', '#2a2420', 0.17, 0.2, 3.45, 4.3, 0.12, 0.62);
      tp(M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), -0.37, 3.875, 0.205, 0.48, 0.82, tx.blade); tp(M.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)), 0.37, 3.875, -0.165, 0.48, 0.82, tx.blade); kit.base = M;
      pipeD(M, 0.08, H_PB + 0.15, '#4a4440');
      // tavolini e sedie sul marciapiede davanti alla vetrina, il cestino
      table(M, 1.6, 1.15); chair(M, 1.05, 1.15, Math.PI / 2); chair(M, 2.15, 1.15, -Math.PI / 2); table(M, 4.2, 1.1); chair(M, 3.65, 1.1, Math.PI / 2); chair(M, 4.75, 1.1, -Math.PI / 2); kit.base = M;
      { const g = new THREE.CylinderGeometry(0.2, 0.18, 0.75, 14); g.translate(0.45, 0.4, 0.35); kit.add('metal', g, '#d8dad8'); } I0(); }],
  ]);
  const BEI = '#ecd2b2', BSH = '#3b4450', WT = '#f6f2ea';
  const bands = (M, x0, x1) => { kit.base = M; kit.box('matte', WT, x0, x1, 0, 0.42, 0, 0.05); kit.box('matte', WT, x0, x1, 3.5, 3.78, 0, 0.1); kit.box('matte', WT, x0, x1, 6.55, 6.75, 0, 0.08); kit.box('matte', WT, x0 - 0.05, x1 + 0.05, H_BE - 0.42, H_BE, 0, 0.14); };
  const bayBE = (x, k, ground) => {
    if (ground === 'door') glassDoor(x - 0.52, x + 0.52, 2.75, '#2e3234', -0.22);
    else if (ground === 'agency') glassDoor(x - 0.52, x + 0.52, 2.75, '#3a3e40', -0.22, tx.houses);
    else if (ground === 'dark') recess(x - 0.48, x + 0.48, 2.75, '#e8e0d2', '#3a3634', 0.3);
    sur(x - 0.52, x + 0.52, 0, 2.75, WT, 0.17, 0.06);
    const tall = k === 3; louvres(x - 0.45, x + 0.45, tall ? 3.95 : 4.4, 5.95, BSH); sur(x - 0.45, x + 0.45, tall ? 3.95 : 4.4, 5.95, WT, 0.13, 0.05); kit.box('matte', WT, x - 0.65, x + 0.65, 6.09, 6.24, 0, 0.16); kit.box('matte', '#e8e2d6', x - 0.6, x + 0.6, 6.24, 6.29, 0, 0.12);
    if (!tall) { kit.box('matte', WT, x - 0.45, x + 0.45, 3.95, 4.22, 0, 0.03); sillW(x - 0.45, x + 0.45, 4.4, WT); }
    louvres(x - 0.42, x + 0.42, 7.5, 8.75, BSH); sur(x - 0.42, x + 0.42, 7.5, 8.75, WT, 0.12, 0.05); kit.box('matte', WT, x - 0.42, x + 0.42, 7.0, 7.25, 0, 0.03); sillW(x - 0.42, x + 0.42, 7.5, WT);
  };
  mass(BEIGE_POLY, H_BE, BEI, [
    [lerp(DW, PP, 0.5), (M, L) => { kit.base = M; // fronte su via Roma, x da ovest (angolo con via Maglio)
      const G = ['dark', 'door', 'door', 'door', 'dark', 'agency', 'agency']; for (let k = 0; k < 7; k++) { kit.base = M; bayBE(1.35 + k * 2.7, k, G[k]); }
      kit.base = M; bands(M, 0, L); tp(M, 16.2, 3.18, 0.07, 3.3, 0.41, tx.agency); kit.base = M; kit.box('metal', '#c8c8c4', 14.5, 17.9, 2.96, 2.99, 0, 0.06); tp(M, 12.38, 3.25, 0.065, 0.48, 0.15, tx.roma); kit.base = M; kit.box('metal', '#c8b25a', 2.15, 2.35, 1.2, 1.5, 0, 0.03);
      eave(M, 0, L, H_BE, 0.7, '#ece6da', '#3a2e28', '#3a2e28'); pipeD(M, 0.12, H_BE + 0.15, '#4a4440'); pipeD(M, 10.8, H_BE + 0.15, '#4a4440'); I0(); }],
    [[-304.45, -78.45], (M, L) => { kit.base = M; // fianco su via Maglio, x da nord
      for (const [x, g] of [[1.6, null], [4.5, 'dark'], [7.4, 'door'], [10.4, 'dark']]) { kit.base = M; if (g) bayBE(x, 0, g); else { louvres(x - 0.45, x + 0.45, 4.4, 5.95, BSH); sur(x - 0.45, x + 0.45, 4.4, 5.95, WT, 0.13, 0.05); sillW(x - 0.45, x + 0.45, 4.4, WT); louvres(x - 0.42, x + 0.42, 7.5, 8.75, BSH); sur(x - 0.42, x + 0.42, 7.5, 8.75, WT, 0.12, 0.05); } }
      kit.base = M; bands(M, 0, L); eave(M, 0, L, H_BE, 0.7, '#ece6da', '#3a2e28', '#3a2e28'); pipeD(M, L - 0.15, H_BE + 0.15, '#4a4440'); pipeD(M, 6.0, H_BE + 0.15, '#4a4440'); I0(); }],
    [[-300.55, -71.0], (M, L) => { kit.base = M; for (const x of [2.0, 5.0, 8.0]) { louvres(x - 0.42, x + 0.42, 4.4, 5.95, BSH); sur(x - 0.42, x + 0.42, 4.4, 5.95, WT, 0.12, 0.05); louvres(x - 0.4, x + 0.4, 7.5, 8.7, BSH); sur(x - 0.4, x + 0.4, 7.5, 8.7, WT, 0.12, 0.05); } kit.base = M; bands(M, 0, L); eave(M, 0, L, H_BE, 0.7, '#ece6da', '#3a2e28', '#3a2e28'); I0(); }],
  ]);
  { const F = frame(DW, unit(DW, DE)); roofOn(F, 0, XP, -12.6, 0, H_BE, '#7a5444', 0.7, 0.3); roofOn(F, XP, LD, -8.9, 0, H_PB, '#8a5a46', 0.6, 0.3); }
  // =========================================================== 6. casa vecchia fra via Roma, via Maglio e la roggia (367674422)
  if (B.has(RN_E)) {
    const [NE, SE, SW, NW] = E_POLY, WE = '#d4cdbc', STONE = '#cfc8b6', H = H_E;
    const st = (x0, x1, y0, y1, c) => kit.box('matte', c, x0, x1, y0, y1, 0.001, 0.005);
    const aPlane = (M, x, y, z, w, h, map, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0.2 })); m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rot)); m.castShadow = true; scene.add(m); };
    // finestra vecchia: telaio di legno scuro, vetri scuri, mazzetta di pietra e davanzale; white = serramento nuovo in PVC bianco
    const oldWin = (a, b, y0, y1, white = false) => { const fc = white ? '#f2f2ee' : '#5e4a3c', m = (a + b) / 2; hole(a, b, y0, y1); openings.push([a, b, y0, y1]); kit.box('glass', '#2c3438', a, b, y0, y1, -0.18, -0.16);
      for (const [p, q] of [[a, a + 0.06], [b - 0.06, b], [m - 0.03, m + 0.03]]) kit.box('matte', fc, p, q, y0, y1, -0.16, -0.11);
      for (const y of [y0, y1 - 0.06, y1 - (y1 - y0) * 0.3]) kit.box('matte', fc, a, b, y, y + 0.06, -0.16, -0.11);
      if (!white && r() < 0.6) kit.box('matte', '#e8e2d2', a + 0.06, m - 0.03, y0 + 0.1, y1 - 0.4, -0.2, -0.19); // tenda
      sur(a, b, y0, y1, STONE, 0.11, 0.04); sillW(a, b, y0, '#c6bea9'); };
    // inferriata al piano terra
    const grille = (a, b, y0, y1) => { oldWin(a, b, y0, y1); for (let x = a + 0.08; x < b - 0.04; x += 0.12) kit.box('metal', '#2a2622', x - 0.012, x + 0.012, y0, y1, -0.07, -0.045); for (const y of [y0 + 0.25, (y0 + y1) / 2, y1 - 0.25]) kit.box('metal', '#2a2622', a, b, y - 0.015, y + 0.015, -0.075, -0.04); };
    // cornice ad arco ribassato sopra la finestra
    const hood = (a, b, y) => { const w = b - a + 0.3, R = w * 0.85, ang = 2 * Math.asin(w / 2 / R); for (const [t, c, z] of [[0.07, STONE, 0.05], [0.035, '#bdb5a2', 0.1]]) { const g = new THREE.TorusGeometry(R, t, 4, 14, ang); g.rotateZ(Math.PI / 2 - ang / 2); g.translate((a + b) / 2, y - R * Math.cos(ang / 2) + 0.05, z); kit.add('matte', g, c); }
      for (const x of [a - 0.15, b + 0.15]) kit.box('matte', STONE, x - 0.07, x + 0.07, y - 0.08, y + 0.04, 0, 0.09); };
    // portone di legno a due ante con le specchiature
    const doorW = (a, b, y1, c = '#6a3e26') => { const m = (a + b) / 2; openings.push([a, b, 0, 2.95]); kit.box('matte', c, a, b, 0, y1, -0.16, -0.1);
      for (const [p, q] of [[a + 0.08, m - 0.05], [m + 0.05, b - 0.08]]) { for (const [y0, yy] of [[0.15, 0.9], [1.05, y1 - 0.15]]) { kit.box('matte', '#5a3220', p, q, y0, yy, -0.1, -0.08); kit.box('matte', '#7a4a30', p + 0.05, q - 0.05, y0 + 0.05, yy - 0.05, -0.08, -0.07); } }
      kit.box('matte', '#3a2216', m - 0.012, m + 0.012, 0, y1, -0.1, -0.075); kit.box('metal', '#b89a50', m + 0.05, m + 0.08, 1.1, 1.22, -0.08, -0.05); };
    // intonaco slavato: un velo semitrasparente per facciata (colature sotto cornicione, fascia e davanzali, muffa allo zoccolo, aloni), vuoto sulle aperture
    let openings = [], dirt = 1;
    const stains = (L, n) => { openings = []; dirt = n; kit.box('matte', '#cbc3b0', 0, L, 3.35, 3.55, 0, 0.06); };
    const grime = (M, L) => { const PX = 48, w = Math.min(1024, Math.ceil(L * PX)), h = Math.ceil(H * PX), sx = w / L, Y = (y) => h - y * PX;
      const map = canvasTex(w, h, (g) => { g.clearRect(0, 0, w, h);
        const drip = (x, y, len, wd, a, c = '60,56,46') => { const gr = g.createLinearGradient(0, Y(y), 0, Y(y - len)); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x * sx, Y(y), wd * sx, len * PX); };
        for (let k = 0; k < dirt * 3; k++) drip(r() * L, H - 0.45, 0.6 + r() * 3.5, 0.04 + r() * 0.25, 0.12 + r() * 0.25);
        for (let k = 0; k < dirt * 3; k++) drip(r() * L, 3.35, 0.4 + r() * 2.2, 0.04 + r() * 0.3, 0.15 + r() * 0.3);
        for (const [a, b, y0] of openings) if (y0 > 0.5) for (let k = 0; k < 3; k++) drip(a - 0.1 + r() * (b - a + 0.2), y0 - 0.1, 0.5 + r() * 1.6, 0.03 + r() * 0.12, 0.15 + r() * 0.25);
        { const gr = g.createLinearGradient(0, Y(0), 0, Y(1.1)); gr.addColorStop(0, 'rgba(84,86,66,0.55)'); gr.addColorStop(0.5, 'rgba(96,94,76,0.25)'); gr.addColorStop(1, 'rgba(96,94,76,0)'); g.fillStyle = gr; g.fillRect(0, Y(1.1), w, 1.1 * PX); }
        for (let k = 0; k < dirt; k++) { const x = r() * w, y = r() * h, rr = (0.3 + r() * 1.2) * PX, gr = g.createRadialGradient(x, y, 0, x, y, rr), lite = r() < 0.5; gr.addColorStop(0, lite ? 'rgba(236,230,214,0.35)' : 'rgba(120,112,96,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
        for (const [a, b, y0, y1] of openings) g.clearRect(a * sx, Y(y1), (b - a) * sx, (y1 - y0) * PX); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(L, H), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(L / 2, H / 2, 0.008)); scene.add(m); };
    const top = (M, L) => { grime(M, L); kit.base = M; kit.box('matte', '#cfc7b4', -0.05, L + 0.05, H - 0.45, H - 0.25, 0, 0.12); kit.box('matte', '#d6cfbd', -0.12, L + 0.12, H - 0.25, H, 0, 0.3); eave(M, 0, L, H, 0.55, '#aaa08e', '#6a5a4a', '#5a5a56'); };
    mass(E_POLY, H, WE, [
      [lerp(SW, SE, 0.5), (M, L) => { kit.base = M; // fronte sul piazzale e via Roma, x da ovest
        stains(L, 14);
        grille(1.0, 1.75, 0.95, 2.35);
        { const a = 3.1, b = 4.45; hole(a, b, 0, 2.95); doorW(a, b, 2.42); kit.box('matte', '#4a2c1c', a, b, 2.42, 2.48, -0.16, -0.1); kit.box('glass', '#1e2428', a, b, 2.48, 2.95, -0.2, -0.18); aPlane(M, (a + b) / 2, 2.715, -0.12, b - a, 0.47, tx.fan); kit.base = M;
          sur(a, b, 0, 2.95, STONE, 0.15, 0.05); kit.box('matte', '#e0b050', 3.95, 4.2, 1.7, 1.86, -0.1, -0.095); kit.box('matte', '#f2f0ea', 4.7, 4.86, 1.95, 2.07, 0, 0.02); kit.box('matte', '#b8b2a4', a - 0.1, b + 0.1, 0, 0.12, 0, 0.18); }
        grille(5.65, 6.7, 0.85, 2.4);
        oldWin(0.9, 1.7, 4.4, 6.0); hood(0.9, 1.7, 6.4); oldWin(3.35, 4.2, 4.4, 6.0); hood(3.35, 4.2, 6.4);
        oldWin(5.65, 6.6, 3.74, 6.2, true); kit.box('matte', STONE, 5.5, 6.75, 6.31, 6.45, 0, 0.08);
        { const a = 4.25, b = L - 0.12, z = 0.8; kit.box('matte', '#c4bca8', a, b, 3.55, 3.72, 0, z); kit.box('matte', '#b8af9a', a, b, 3.5, 3.55, 0, z - 0.04); // poggiolo: lastra, mensole, ringhiera, cartello
          for (const x of [a + 0.25, a + 1.25, b - 1.2, b - 0.2]) { kit.box('matte', '#c8c0ac', x - 0.09, x + 0.09, 3.25, 3.5, 0, 0.6); kit.box('matte', '#bfb7a2', x - 0.08, x + 0.08, 3.0, 3.25, 0, 0.32); kit.box('matte', '#c8c0ac', x - 0.07, x + 0.07, 2.9, 3.0, 0, 0.14); }
          for (const x of [a + 0.03, b - 0.03]) kit.box('metal', '#5a3420', x - 0.02, x + 0.02, 3.72, 4.72, z - 0.06, z - 0.02); kit.box('metal', '#5a3420', a, b, 4.7, 4.75, z - 0.07, z - 0.01);
          aPlane(M, (a + b) / 2, 4.21, z - 0.04, b - a, 0.98, tx.rail); for (const x of [a + 0.03, b - 0.03]) aPlane(M, x, 4.21, z / 2, z - 0.08, 0.98, tx.rail, Math.PI / 2);
          kit.base = M; for (const x of [a + 0.03, b - 0.03]) kit.box('metal', '#5a3420', x - 0.02, x + 0.02, 4.7, 4.75, 0, z); tp(M, 5.65, 4.2, z + 0.01, 1.1, 0.68, tx.serr); kit.base = M;
          for (const [x0, y0] of [[5.15, 4.52], [6.15, 4.52]]) tubeL([x0, y0, z + 0.02], [x0, y0 + 0.2, z - 0.03], 0.006, '#d8d8d4'); }
        for (const x of [0.85, 3.3, 5.6]) oldWin(x, x + 0.8, 7.25, 7.95, x > 5);
        top(M, L); pipeD(M, 0.12, H + 0.15, '#6a6a66');
        let p = [L - 0.1, H - 0.1, 0.07]; for (const q of [[6.2, H - 0.55, 0.07], [4.0, H - 0.4, 0.07], [2.6, H - 0.7, 0.07]]) { tubeL(p, q, 0.008, '#1e1e1e'); p = q; } // cavi
        tubeL([L - 0.18, 0.5, 0.06], [L - 0.18, H - 0.1, 0.06], 0.012, '#2a2a2a'); I0(); }],
      [lerp(SE, NE, 0.5), (M, L) => { kit.base = M; // fianco su via Maglio, x da sud
        stains(L, 22);
        kit.box('metal', '#a4a8a4', 0.55, 0.95, 1.25, 1.75, 0, 0.12); kit.box('metal', '#8a8e8a', 0.6, 0.9, 1.3, 1.7, 0.12, 0.13);
        grille(4.6, 5.5, 0.95, 2.4);
        for (let k = 0; k < 9; k++) { const a = r() * 6.28, x = 6.4 + Math.cos(a) * 0.3, y = 1.4 + Math.sin(a) * 0.25; st(x, x + 0.25, y, y + 0.025, '#8a857c'); } // vecchio graffito sbiadito
        { const a = 7.9, b = 9.0; hole(a, b, 0, 2.55); doorW(a, b, 2.55, '#6e3a28'); sur(a, b, 0, 2.55, STONE, 0.14, 0.05); kit.box('matte', '#b8b2a4', a - 0.1, b + 0.1, 0, 0.1, 0, 0.18); }
        kit.box('matte', '#b2aea4', 9.7, 12.7, 0, 2.8, 0, 0.02); kit.box('matte', '#a8a49a', 9.9, 12.4, 2.4, 2.65, 0.02, 0.025); tp(M, 11.2, 1.17, 0.035, 1.2, 2.34, tx.osb); kit.base = M; // vano chiuso col pannello, intonaco rifatto attorno
        oldWin(4.6, 5.5, 4.4, 6.0, true); oldWin(7.2, 8.0, 4.4, 6.0);
        { const a = 7.2, b = 8.0; for (const x of [a - 0.12, b + 0.12]) { const g = new THREE.TorusGeometry(0.1, 0.025, 4, 10, Math.PI * 1.5); g.translate(x, 6.2, 0.05); kit.add('matte', g, STONE); } kit.box('matte', STONE, a - 0.05, b + 0.05, 6.2, 6.3, 0, 0.07); kit.box('matte', STONE, (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, 6.3, 6.5, 0, 0.07); }
        oldWin(10.9, 11.8, 4.4, 6.0, true);
        for (const x of [4.7, 7.25, 11.0]) oldWin(x, x + 0.7, 7.25, 7.95);
        // lampione a braccio sullo spigolo verso il piazzale
        tubeL([0.45, 7.3, 0], [0.45, 7.75, 0.6], 0.035, '#8a8e90'); tubeL([0.45, 7.75, 0.6], [0.45, 7.85, 1.3], 0.035, '#8a8e90'); kit.box('metal', '#8a8e90', 0.35, 0.55, 7.1, 7.5, 0, 0.06);
        kit.box('metal', '#6e7276', 0.3, 0.6, 7.72, 7.84, 1.15, 1.6); kit.box('glass', '#e8e4d8', 0.33, 0.57, 7.66, 7.72, 1.2, 1.55);
        top(M, L); pipeD(M, 0.12, H + 0.15, '#6a6a66'); pipeD(M, L - 0.12, H + 0.15, '#6a6a66');
        tubeL([0.25, H - 0.2, 0.06], [0.25, 2.2, 0.06], 0.01, '#1e1e1e'); I0(); }],
      [lerp(NE, NW, 0.5), (M, L) => { kit.base = M; stains(L, 8); for (const x of [2.2, 5.6]) { oldWin(x, x + 0.8, 4.4, 6.0); oldWin(x + 0.05, x + 0.75, 7.25, 7.95); } grille(2.3, 3.0, 1.0, 2.2); top(M, L); I0(); }],
      [lerp(NW, SW, 0.5), (M, L) => { kit.base = M; stains(L, 14); for (const x of [3.5, 7.8, 11.6]) { oldWin(x, x + 0.8, 4.4, 6.0); oldWin(x + 0.05, x + 0.75, 7.25, 7.95); } grille(7.9, 8.5, 1.1, 2.2); top(M, L); I0(); }],
    ]);
    { const F = frame(SW, unit(SW, SE)), LS = dist(SW, SE), LE = dist(SE, NE); roofOn(F, 0, LS, -LE, 0, H, '#7a6252', 0.55, 0.3);
      kit.base = F.M(); kit.box('plaster', '#c8c0ae', 1.7, 2.3, H, H + 2.6, -9.6, -9.0); kit.box('matte', '#8a8274', 1.6, 2.4, H + 2.6, H + 2.75, -9.7, -8.9); kit.box('roof', '#6a4a3a', 1.75, 2.25, H + 2.75, H + 2.95, -9.55, -9.05); // comignolo
      tubeL([LS - 0.6, H + 0.3, -0.7], [LS - 0.6, H + 3.4, -0.7], 0.03, '#9a9a96'); for (const [y, w] of [[H + 3.3, 0.9], [H + 2.8, 0.7]]) { tubeL([LS - 0.6 - w, y, -0.7], [LS - 0.6 + w, y, -0.7], 0.012, '#9a9a96'); for (let k = -3; k <= 3; k++) tubeL([LS - 0.6 + k * w / 3.5, y, -0.95], [LS - 0.6 + k * w / 3.5, y, -0.45], 0.006, '#9a9a96'); }
      { const g = new THREE.SphereGeometry(0.4, 14, 6, 0, Math.PI * 2, 0, 0.75); g.rotateX(-Math.PI / 2); g.scale(1, 1, 0.5); g.translate(LS - 0.6, H + 1.5, -0.25); kit.add('metal', g, '#e8e8e4'); tubeL([LS - 0.6, H + 1.5, -0.7], [LS - 0.6, H + 1.5, -0.45], 0.02, '#9a9a96'); tubeL([LS - 0.6, H + 1.2, -0.35], [LS - 0.6, H + 1.45, 0.15], 0.01, '#9a9a96'); kit.box('metal', '#3a3a3a', LS - 0.66, LS - 0.54, H + 1.4, H + 1.52, 0.12, 0.22); } // parabola sul palo dell'antenna
      tubeL([LS - 0.6, H + 0.4, -0.7], [LS - 0.1, H - 0.1, 0.07], 0.008, '#1e1e1e'); I0(); }
    // piazzale di cemento fra la casa, il parapetto della roggia e le due strade (niente erba), macchie, giunti e i copertoni
    { const W1 = [-341.65, -72.05], W2 = [-335.9, -84.75], W3 = [-330.75, -95.5];
      pavePoly([W1, W2, W3, [-330.75, -98.3], [-318.0, -94.5], [-315.4, -93.0], [-322.1, -84.0], [-331.9, -70.3], [-333.6, -69.4]], 0.035, '#75726a', 'matte');
      for (let k = 0; k < 9; k++) { const c = [-330 + r() * 7, -92 + r() * 5], s2 = 0.3 + r() * 0.7, P = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; P.push([c[0] + Math.cos(a) * s2 * (0.7 + r() * 0.5), c[1] + Math.sin(a) * s2 * (0.5 + r() * 0.5)]); } pavePoly(P, 0.04, r() < 0.5 ? '#68655e' : '#827f77', 'matte'); }
      for (const [a, b] of [[[-333.0, -90.0], [-321.4, -86.3]], [[-326.6, -86.0], [-329.5, -96.9]]]) { const d = unit(a, b), n = [-d[1] * 0.02, d[0] * 0.02]; pavePoly([[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 0.042, '#6e6b64', 'matte'); }
      I0(); for (const [x, y, t] of [[-330.0, -93.3, 0], [-328.3, -92.2, 0.4], [-326.5, -91.0, 0.2], [-324.5, -89.9, 0], [-322.7, -88.5, 0.3], [-325.6, -86.2, 0.1]]) { const g = new THREE.TorusGeometry(0.3, 0.11, 6, 16); g.rotateX(Math.PI / 2 + t * 0.15); g.translate(x, 0.12, -y); kit.add('dark', g, '#1c1c1c'); const h = new THREE.TorusGeometry(0.2, 0.02, 4, 14); h.rotateX(Math.PI / 2); h.translate(x, 0.2, -y); kit.add('metal', h, '#4a4a48'); } }
  }

  void D_ALL; void surround; void railing; void win;
  I0();
}
