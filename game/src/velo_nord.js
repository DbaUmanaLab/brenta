// Via Risorgimento, lato nord, da via Roma (x -733) fino alla stradina a x -893 e alla casa d'angolo oltre (gruppo D)
// (foto Street View 2025-04 r740-r902, w725, m750-m865 da via Mazzini, s893 dalla stradina; r776 è del 2011).
// Le foto servono solo da riferimento visivo: nessun nome, nessun numero civico; le insegne sono generiche.
//  - villa ad archi (367672846): intonaco pesca, due piani col corpo bianco del portone ad arco, finestre ad arco
//    incorniciate di bianco, l'ala bassa a ovest col tetto scuro; davanti il prato in pendenza, l'abete, il cespuglio
//    tondo, la recinzione grigia sul cordolo, il guardrail, il cancello scorrevole grigio coi contatori.
//  - casa bianca a tre piani (367670262): balconi su due piani, tende, tetto a padiglione; muretto bianco con la
//    ringhiera grigia a disegno, il ciliegio fiorito, l'insegna dell'estetista, la magnolia grande e l'abete all'angolo,
//    il vialetto in autobloccanti rossi fra i pilastri di mattoni.
//  - casa bianca coi balconi e le tende marroni (367675433) e la casetta dietro (367673667); davanti il muretto con la
//    rete verde, la casetta di legno, il gazebo bianco, i cipressi, la palma, le fotinie.
//  - casa crema a tre piani dietro la villa ad archi (367668822) e il garage piccolo (367671978).
//  - villa grande (367670238): piano terra rosato con le tende, piano di sopra crema col terrazzo lungo, fascia color
//    mattone, tetto marrone a padiglione con lo sporto largo; muro di contenimento, striscia d'erba, rete verde e siepe
//    di fotinie rosse; la piazzola di sosta, la rampa pedonale a strisce gialle e nere, il cartello disabili.
//  - casa colonica bianca (367670549, parte est) col portico ad archi e gli scuri verdi; giardino col muretto a
//    balaustra di cemento a cerchi, il cancello rosso, l'ulivo, il bosso; a ovest (stessa pianta OSM) la casa gialla
//    col tetto a travi di legno e i pilastri di mattoni, il capannone in lamiera grecata bianca; davanti il muro bianco
//    coi teli verdi, le tuie, la tensostruttura bianca della piscina.
//  - casa d'angolo (367671544): piano terra in mattoni a vista, primo piano grigio, tapparelle marroni, tetto marrone
//    a padiglione con la fascia spessa, la scala col parapetto di vetro; siepe di lauro sul muretto, cancello nero, abete.
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { surface, I, geo, shade, framesOf, extrude, rail, balcony, roof, flatRoof, chimney, antenna, pipe, ac, obOf } from './casekit.js';
import { frame, fac, span, tube, done, wn_, fr_, sdoor, lerp } from './velokit.js';

export const VN_IDS = { VN_ARCHI: 367672846, VN_BIANCA3: 367670262, VN_TENDE: 367675433, VN_CASETTA: 367673667, VN_BEIGE4: 367668822, VN_GARAGE: 367671978,
  VN_VILLA: 367670238, VN_COLONICA: 367670549, VN_ANGOLO: 367671544 };

// ---------------------------------------------------------------- aiuti
const WRb = (c, col = '#d6d0c4') => ({ frame: '#ece9e2', glass: '#2e3a42', sill: '#d8d2c4', shut: { type: 'roller', col, closed: c }, mull: 1 });
const WSc = (col, closed = false) => ({ frame: '#ece9e2', glass: '#2e3a42', sill: '#d8d2c4', shut: { type: 'wood', col, closed }, mull: 1 });
// finestra ad arco: vano, telaio e la lunetta semicircolare con la cornice bianca
function arcWin(kit, x, y, w, h, o = {}) {
  const fc = o.frame ?? '#f2efe6', sc = o.surround ?? '#f4f1ea', r = w / 2;
  wn_(kit, x, y, w, h - r, { frame: fc, glass: '#2c363e', sill: o.sill ?? '#e6e0d2', shut: o.shut ?? { type: 'none' }, mull: o.mull ?? 1 });
  const g = new THREE.CircleGeometry(r, 16, 0, Math.PI); geo(kit, 'glass', g, '#2c363e', x, y + h - r, 0.02);
  for (let k = 0; k < 10; k++) { const a0 = (k / 10) * Math.PI, a1 = ((k + 1) / 10) * Math.PI;
    tube(kit, [x + Math.cos(a0) * (r + 0.06), y + h - r + Math.sin(a0) * (r + 0.06), 0.05], [x + Math.cos(a1) * (r + 0.06), y + h - r + Math.sin(a1) * (r + 0.06), 0.05], 0.06, sc); }
  for (const s of [-1, 1]) kit.box('matte', sc, x + s * r - (s > 0 ? 0 : 0.12), x + s * r + (s > 0 ? 0.12 : 0), y - 0.05, y + h - r, 0, 0.05);
}
const roofO = (col = '#9a5a44', fascia = '#6a4632', o = {}) => ({ eave: 0.7, pitch: 0.34, col, fascia, soffit: '#e8e0d2', gutter: '#7a5a46', ...o });

// ================================================================ villa ad archi (367672846)
const FV = frame([-752.6, -124.0], -0.150);      // u verso est lungo il fronte su strada, v verso nord
function villaArchi(kit, bd) {
  const PE = '#e7b68c', WH = '#f4f1ea', TL = '#a85a40', H = 6.6;
  const RM = FV.R(6.6, 19.42, 0, 9.5), RW = FV.R(0, 6.6, 0.6, 9.5);
  extrude(kit, RM, -0.2, H, 'plaster', PE); extrude(kit, RW, -0.2, 3.5, 'plaster', '#e2b088');
  const R = roof(kit, RM, H, roofO(TL, '#7a4a36', { pitch: 0.32 })); roof(kit, RW, 3.5, roofO('#6a5148', '#5a4032', { pitch: 0.3, eave: 0.45 }));
  const plinth = (t, L, a = 0, b = L) => { const [x0, x1] = span(t, a, b); kit.box('matte', '#c9b8a0', x0, x1, -0.2, 0.45, 0, 0.05); };
  // fronte sud: il corpo bianco col portone ad arco, finestre ad arco al piano terra e in fila sopra
  fac(kit, RM, 0, (t, L, e) => { plinth(t, L);
    { const [x0, x1] = span(t, 0.3, 2.9); kit.box('plaster', WH, x0, x1, -0.2, H - 0.1, 0, 0.3); kit.box('matte', '#e9e4d8', x0 - 0.05, x1 + 0.05, H - 0.45, H - 0.1, 0, 0.36); }
    kit.base = new THREE.Matrix4().copy(e.M).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.3));
    arcWin(kit, t(1.6), 0.02, 1.7, 2.9, { surround: '#e6dccb', mull: 0 }); kit.box('matte', '#6a4a30', t(1.6) - 0.8, t(1.6) + 0.8, 0.02, 2.0, 0.01, 0.04); // portone di legno sotto la lunetta
    arcWin(kit, t(1.6), 3.6, 0.9, 1.9, { surround: '#e6dccb' }); { const g = new THREE.CircleGeometry(0.28, 16); geo(kit, 'glass', g, '#2c363e', t(1.6), 6.0, 0.02); }
    kit.base = e.M;
    for (const m of [4.8, 7.0]) arcWin(kit, t(m), 0.85, 1.05, 2.15);
    for (const m of [4.2, 6.0, 7.8, 9.6, 11.4]) arcWin(kit, t(m), 3.85, 0.85, 1.75);
    for (const m of [4.8, 7.0]) for (let k = 0; k < 3; k++) kit.box('matte', '#b5643c', t(m) - 0.35 + k * 0.24, t(m) - 0.15 + k * 0.24, 0.62, 0.82, 0.05, 0.3); // vasi sul davanzale
    pipe(kit, t(L - 0.15), 0, H - 0.3, '#7a5a46'); kit.box('matte', '#c4b49a', ...span(t, 9.5, 10.2), 0.6, 1.6, 0, 0.18); }); // contatore
  fac(kit, RM, 1, (t, L) => { plinth(t, L); for (const m of [2.2, 6.0]) { arcWin(kit, t(m), 0.85, 1.0, 2.0); arcWin(kit, t(m), 3.85, 0.85, 1.7); } });
  fac(kit, RM, 2, (t, L) => { plinth(t, L); for (const m of [2.0, 5.0, 8.5, 11.0]) { wn_(kit, t(m), 0.9, 0.9, 1.3, WSc('#7a5a3a', true)); wn_(kit, t(m), 3.9, 0.9, 1.3, WSc('#7a5a3a', true)); } sdoor(kit, t(6.8), 0.02, 0.95, 2.2, '#6a4a30', { panels: true, step: '#cfc8b8' }); });
  // ala bassa a ovest: basculante, finestrella ad arco, la targa generica
  fac(kit, RW, 0, (t, L, e) => { plinth(t, L); kit.box('matte', '#6e625a', ...span(t, 1.0, 3.8), 0.02, 2.3, 0, 0.04); for (let y = 0.2; y < 2.25; y += 0.16) kit.box('matte', '#5e544c', ...span(t, 1.05, 3.75), y, y + 0.015, 0.04, 0.05);
    arcWin(kit, t(5.2), 0.9, 0.9, 1.6); });
  fac(kit, RW, 3, (t, L) => { plinth(t, L); wn_(kit, t(L / 2), 0.9, 0.9, 1.2, WSc('#7a5a3a', true)); });
  chimney(kit, ...FV.p(10.5, 6.0), H, R.top + 0.9, { col: PE, style: 'cotto', cap: TL, w: 0.55, d: 0.5 });
  antenna(kit, ...FV.p(15.0, 5.0), R.top - 0.3, 2.4);
  done(bd, R.top + 0.9, H);
}

// ================================================================ casa bianca a tre piani (367670262)
function bianca3(kit, bd) {
  const WH = '#eeece6', H = 8.9, P = bd.poly;
  extrude(kit, P, -0.2, H, 'plaster', WH);
  const ob = obOf(P), R = roof(kit, P, H, roofO('#a2563e', '#8a8a86', { pitch: 0.33, ob }));
  for (const e of framesOf(P)) { if (e.L < 2.5) continue; kit.base = e.M; const L = e.L, south = e.N[1] > 0.6; // normale verso sud in mondo (z +)
    kit.box('matte', '#c8c4bc', 0, L, -0.2, 0.5, 0, 0.04);
    const n = Math.max(1, Math.round(L / 3.2));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n; for (const y of [0.95, 3.85, 6.75]) wn_(kit, x, y, 1.0, 1.35, WRb(0.35 + ((k + y) % 3) * 0.2, '#c8c2b6')); }
    if (south) { for (const y of [3.0, 5.9]) { balcony(kit, 0.3, L - 0.3, y, 1.15, { slab: '#e6e2d8', rail: '#8a8e90', style: 'bars', step: 0.12 });
        for (let x = 0.8; x < L - 0.6; x += 2.4) { const g = new THREE.BoxGeometry(1.9, 0.03, 1.0); g.rotateX(0.45); g.translate(x + 0.95, y + 2.55, 0.5); kit.add('matte', g, ((x * 3) | 0) % 2 ? '#e6e0d0' : '#c8a878'); } } // tende
      sdoor(kit, L * 0.3, 0.02, 1.0, 2.25, '#5a4a3c', { glazed: true, step: '#cfc8b8' }); }
    I(kit); }
  chimney(kit, -762.5, -117.0, H, R.top + 0.9, { col: WH, style: 'hood', cap: '#7a7c7e', w: 0.5, d: 0.45 });
  antenna(kit, -764.5, -120.0, R.top - 0.3, 2.4);
  done(bd, R.top + 0.9, H);
}

// ================================================================ casa coi balconi e le tende marroni (367675433)
function tende(kit, bd) {
  const WH = '#f0eee8', H = 8.7, P = bd.poly;
  extrude(kit, P, -0.2, H, 'plaster', WH);
  const R = roof(kit, P, H, roofO('#9c5440', '#6e4a34', { pitch: 0.32 }));
  for (const e of framesOf(P)) { if (e.L < 2.5) continue; kit.base = e.M; const L = e.L, south = e.N[1] > 0.6;
    kit.box('matte', '#c4bfb4', 0, L, -0.2, 0.45, 0, 0.04);
    const n = Math.max(1, Math.round(L / 3.0));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n; for (const y of [0.95, 3.85, 6.7]) wn_(kit, x, y, 1.0, 1.35, WRb(0.6, '#8a5a3a')); }
    if (south) { for (const y of [3.0, 5.85]) { balcony(kit, 0.4, L * 0.62, y, 1.2, { slab: '#e6e2d8', rail: '#f2f0ea', style: 'bars', step: 0.11 });
        const g = new THREE.BoxGeometry(L * 0.62 - 0.6, 0.03, 1.3); g.rotateX(0.5); g.translate((L * 0.62 + 0.4) / 2, y + 2.45, 0.6); kit.add('matte', g, '#7a4e30'); kit.box('matte', '#6a4428', 0.4, L * 0.62, y + 2.0, y + 2.18, 1.18, 1.22); }
      sdoor(kit, L * 0.8, 0.02, 1.0, 2.25, '#6a4a30', { glazed: true, step: '#cfc8b8' }); }
    I(kit); }
  chimney(kit, -783.0, -119.0, H, R.top + 0.8, { col: WH, style: 'cotto', cap: '#9c5440', w: 0.5, d: 0.45 });
  done(bd, R.top + 0.8, H);
}
function casetta(kit, bd) {
  const P = bd.poly, H = 6.0; extrude(kit, P, -0.2, H, 'plaster', '#ece6da');
  const R = roof(kit, P, H, roofO('#a05a42', '#7a4a36', { pitch: 0.34, eave: 0.5 }));
  for (const e of framesOf(P)) { if (e.L < 3) continue; kit.base = e.M; kit.box('matte', '#c4bfb4', 0, e.L, -0.2, 0.4, 0, 0.04); for (const y of [0.9, 3.7]) wn_(kit, e.L / 2, y, 0.9, 1.25, WRb(0.5, '#a0805a')); I(kit); }
  done(bd, R.top + 0.3, H);
}

// ================================================================ casa crema a tre piani dietro la villa ad archi (367668822)
function beige4(kit, bd) {
  const BE = '#e6d6b8', H = 8.6, P = bd.poly;
  extrude(kit, P, -0.2, H, 'plaster', BE);
  const R = roof(kit, P, H, roofO('#8a4e3c', '#6a4632', { pitch: 0.3 }));
  for (const e of framesOf(P)) { if (e.L < 2.4) continue; kit.base = e.M; const L = e.L, north = e.N[1] < -0.6;
    kit.box('matte', '#b8a688', 0, L, -0.2, 0.5, 0, 0.04);
    const n = Math.max(1, Math.round(L / 3.0));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n; for (const y of [0.95, 3.75, 6.55]) wn_(kit, x, y, 1.0, 1.35, WRb(0.3 + ((k * 7 + y) % 5) * 0.12, '#8a6a4a')); }
    if (north && L > 6) for (const y of [2.9, 5.7]) { balcony(kit, 0.5, 3.4, y, 1.1, { slab: '#d8d0c0', rail: '#2e3032', style: 'bars', step: 0.12, pots: y < 6 });
      const g = new THREE.BoxGeometry(2.8, 0.03, 1.2); g.rotateX(0.45); g.translate(1.95, y + 2.5, 0.55); kit.add('matte', g, y < 4 ? '#e8e2d2' : '#d0c8b4'); }
    I(kit); }
  done(bd, R.top + 0.4, H);
}
function garageP(kit, bd) {
  const P = bd.poly; extrude(kit, P, -0.1, 2.6, 'plaster', '#d6cfc2'); const R = roof(kit, P, 2.6, roofO('#9a5a44', '#7a4a36', { pitch: 0.3, eave: 0.3 }));
  const e = framesOf(P).reduce((a, b) => (b.N[1] > a.N[1] ? b : a)); kit.base = e.M; kit.box('matte', '#8a8e90', 0.4, e.L - 0.4, 0.02, 2.15, 0, 0.04); for (let y = 0.2; y < 2.1; y += 0.15) kit.box('matte', '#7a7e80', 0.45, e.L - 0.45, y, y + 0.015, 0.04, 0.05); I(kit);
  done(bd, R.top, 2.6);
}

// ================================================================ villa grande (367670238)
function villaGrande(kit, bd) {
  const PK = '#e6b8a6', CR = '#efe4cc', BR = '#a4583e', H1 = 3.1, H = 6.4, P = bd.poly;
  extrude(kit, P, -0.2, H1, 'plaster', PK); extrude(kit, P, H1, H, 'plaster', CR);
  const R = roof(kit, P, H, roofO('#7c4a3a', '#5a3a2a', { pitch: 0.3, eave: 1.2 }));
  for (const e of framesOf(P)) { if (e.L < 2.0) continue; kit.base = e.M; const L = e.L, south = e.N[1] > 0.6;
    kit.box('matte', '#b88c7a', 0, L, -0.2, 0.4, 0, 0.04); kit.box('matte', BR, 0, L, H1 - 0.05, H1 + 0.18, 0, 0.06); kit.box('matte', BR, 0, L, H - 0.55, H - 0.42, 0, 0.05);
    const n = Math.max(1, Math.round(L / 3.4));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n;
      if (south) { wn_(kit, x, 0.15, 2.0, 2.3, { frame: '#5a3a2a', glass: '#2a3238', sill: null, shut: { type: 'roller', col: '#6a4a34', closed: 0.3 }, mull: 2 }); fr_(kit, x, H1 + 0.25, 1.3, 2.3, { frame: '#5a3a2a', glass: '#2a3238', shut: { type: 'none' }, mull: 1 }); }
      else { wn_(kit, x, 0.9, 1.1, 1.3, { frame: '#5a3a2a', glass: '#2a3238', sill: '#d8d0c0', shut: { type: 'roller', col: '#6a4a34', closed: 0.5 }, mull: 1 }); wn_(kit, x, H1 + 1.0, 1.1, 1.3, { frame: '#5a3a2a', glass: '#2a3238', sill: '#d8d0c0', shut: { type: 'roller', col: '#6a4a34', closed: 0.5 }, mull: 1 }); } }
    if (south && L > 8) { // terrazzo lungo col parapetto pieno, le tende da sole al piano terra
      kit.box('matte', '#e8dcc4', 0.2, L - 0.2, H1 - 0.12, H1 + 0.18, 0, 2.2); kit.box('plaster', CR, 0.2, L - 0.2, H1 + 0.18, H1 + 1.15, 2.0, 2.2); kit.box('matte', BR, 0.2, L - 0.2, H1 + 1.15, H1 + 1.22, 1.98, 2.24);
      for (const x of [0.2, L - 0.4]) kit.box('plaster', CR, x, x + 0.2, H1 + 0.18, H1 + 1.15, 0, 2.2);
      for (let x = 0.6; x < L - 2.4; x += 3.4) { const g = new THREE.BoxGeometry(3.0, 0.03, 1.6); g.rotateX(0.32); g.translate(x + 1.5, H1 - 0.55, 2.95); kit.add('matte', g, '#e2d4b4'); kit.box('matte', '#d8c8a4', x, x + 3.0, H1 - 1.05, H1 - 0.82, 3.7, 3.76); }
      for (const x of [1.5, L / 2, L - 2.0]) for (let k = 0; k < 3; k++) kit.box('matte', '#5a7a3a', x - 0.3 + k * 0.25, x - 0.1 + k * 0.25, H1 + 1.15, H1 + 1.5, 2.0, 2.2); } // vasi sul parapetto
    I(kit); }
  for (const [x, y] of [[-806.0, -122.0], [-818.0, -128.0], [-810.0, -134.0]]) chimney(kit, x, y, H, R.top + 0.6, { col: CR, style: 'hood', cap: '#6a6c6e', w: 0.45, d: 0.4 });
  antenna(kit, -812.0, -125.0, R.top - 0.2, 2.6);
  done(bd, R.top + 0.6, H);
}

// ================================================================ casa colonica bianca e casa gialla a ovest (367670549)
function colonica(kit, bd) {
  const WH = '#f2f0ea', YE = '#e6c27c', TL = '#a85a42';
  // parte est: casa colonica a due piani col portico ad archi; parte ovest: casa gialla bassa col tetto a travi; a sud il capannone
  const CE = [[-869.8, -126.0], [-834.7, -124.4], [-834.9, -113.1], [-841.6, -113.2], [-841.6, -114.4], [-855.6, -114.6], [-855.6, -112.5], [-869.8, -112.7]];
  const CW = [[-887.5, -128.3], [-869.8, -128.3], [-869.8, -115.5], [-887.5, -115.8]];
  const CS = [[-885.3, -130.9], [-870.8, -130.7], [-870.8, -128.3], [-885.3, -128.3]];
  extrude(kit, CE, -0.2, 7.2, 'plaster', WH); extrude(kit, CW, -0.2, 4.6, 'plaster', YE); extrude(kit, CS, -0.1, 4.4, 'matte', '#dcdcd6');
  const RE = roof(kit, CE, 7.2, roofO(TL, '#7a4a36', { pitch: 0.36, gable: true, wall: WH, eave: 0.5 }));
  const RW = roof(kit, CW, 4.6, roofO('#9a5440', '#7a5030', { pitch: 0.36, gable: true, wall: YE, eave: 1.1, rafters: '#8a5a34' }));
  flatRoof(kit, CS, 4.4, { fascia: '#c8c8c2', over: 0.1, th: 0.1, top: '#b4b4ae' });
  for (const e of framesOf(CE)) { if (e.L < 3) continue; kit.base = e.M; const L = e.L, south = e.N[1] > 0.6;
    kit.box('matte', '#c4c0b6', 0, L, -0.2, 0.45, 0, 0.04);
    const n = Math.max(1, Math.round(L / 2.9));
    for (let k = 0; k < n; k++) { const x = L * (k + 0.5) / n; if (south && x < 9.6) continue; wn_(kit, x, 0.95, 0.9, 1.3, WSc('#3f6a4a', (k % 3) === 1)); wn_(kit, x, 4.0, 0.9, 1.3, WSc('#3f6a4a', (k % 2) === 0)); }
    if (south) { // portico ad archi all'estremità est, porta gialla, tendina verde sul balconcino
      for (let k = 0; k < 3; k++) { const x0 = 0.0 + k * 3.0; kit.box('plaster', WH, x0, x0 + 0.45, -0.2, 3.1, 0, 0.45); const g = new THREE.RingGeometry(1.05, 1.32, 14, 1, 0, Math.PI); geo(kit, 'plaster', g, WH, x0 + 1.72, 2.05, 0.46); }
      kit.box('plaster', WH, 9.0, 9.45, -0.2, 3.1, 0, 0.45); kit.box('matte', '#e8e6e0', 0, 9.45, 3.1, 3.4, 0, 0.5);
      kit.box('dark', '#3a3a38', 0, 9.45, 0, 2.9, -0.02, 0.0); sdoor(kit, 4.6, 0.02, 1.0, 2.3, '#d8b04a', { panels: true, step: '#cfc8b8' });
      kit.box('matte', '#d8d2c4', 10.0, 12.5, 3.6, 3.75, 0, 0.8); rail(kit, 10.0, 12.5, 3.75, 0.75, 0.9, '#3a5a3a', 'bars'); { const g = new THREE.BoxGeometry(2.6, 0.03, 0.9); g.rotateX(0.5); g.translate(11.25, 6.0, 0.45); kit.add('matte', g, '#3a8a5a'); }
      sdoor(kit, 13.5, 0.02, 1.0, 2.3, '#d8b04a', { panels: true, step: '#cfc8b8' }); }
    I(kit); }
  for (const e of framesOf(CW)) { if (e.L < 3) continue; kit.base = e.M; const L = e.L, south = e.N[1] > 0.6;
    kit.box('matte', '#c8b48a', 0, L, -0.2, 0.4, 0, 0.04);
    if (south) { for (const x of [1.2, L / 2, L - 1.2]) { kit.box('brick', '#a85a3c', x - 0.28, x + 0.28, -0.1, 4.4, 1.2, 1.76); } kit.box('matte', '#8a5a34', 0, L, 4.3, 4.6, 0, 1.9); }
    for (let x = 1.6; x < L - 1; x += 3.2) wn_(kit, x, 0.95, 0.9, 1.3, WRb(0.55, '#8a6a4a'));
    I(kit); }
  { const e = framesOf(CS).reduce((a, b) => (b.N[1] > a.N[1] ? b : a)); kit.base = e.M; for (let x = 0.1; x < e.L; x += 0.2) kit.box('matte', '#c8c8c2', x, x + 0.08, -0.1, 4.4, 0, 0.05); I(kit); } // lamiera grecata
  for (const [x, y] of [[-850.0, -119.0], [-862.0, -120.0]]) chimney(kit, x, y, 7.2, RE.top + 0.7, { col: WH, style: 'cotto', cap: TL, w: 0.55, d: 0.5 });
  chimney(kit, -880.0, -121.0, 4.6, RW.top + 0.6, { col: YE, style: 'hood', cap: '#6a6c6e', w: 0.45, d: 0.4 });
  done(bd, RE.top + 0.7, 7.2);
}

// ================================================================ casa d'angolo (367671544)
function angolo(kit, bd) {
  const GR = '#c8c6c0', H1 = 3.0, H = 6.2, P = bd.poly;
  extrude(kit, P, -0.2, H1, 'brick', '#a8583c'); extrude(kit, P, H1, H, 'plaster', GR);
  const R = roof(kit, P, H, roofO('#7a4a3a', '#6a3e28', { pitch: 0.3, eave: 1.0, fasciaH: 0.45 }));
  for (const e of framesOf(P)) { kit.base = e.M; const L = e.L, south = e.N[1] > 0.6;
    kit.box('matte', '#d8d4cc', 0, L, H1 - 0.05, H1 + 0.12, 0, 0.08);
    for (const x of [L * 0.3, L * 0.7]) { wn_(kit, x, 0.6, 1.6, 1.4, { frame: '#5a3a2a', glass: '#2a3238', sill: '#d8d0c0', shut: { type: 'roller', col: '#5e4030', closed: 0.2 }, mull: 1 }); wn_(kit, x, H1 + 0.6, 1.2, 1.5, { frame: '#5a3a2a', glass: '#2a3238', sill: '#d8d0c0', shut: { type: 'roller', col: '#5e4030', closed: 0.85 }, mull: 1 }); }
    kit.box('matte', '#b4744e', L / 2 - 0.12, L / 2 + 0.12, H1, H - 0.3, 0, 0.1); // lesena color mattone
    if (south) { // scala al primo piano col parapetto di vetro, il terrazzino
      for (let k = 0; k < 14; k++) kit.box('matte', '#d8d4cc', 0.6 + k * 0.28, 0.9 + k * 0.28, 0, 0.21 * (k + 1), 0.0, 1.1);
      kit.box('glass', '#a8c0c8', 0.6, 4.6, 0.3, 4.0, 1.08, 1.12); kit.box('matte', '#d8d4cc', 4.5, L - 0.5, H1 - 0.1, H1 + 0.15, 0, 1.6); kit.box('glass', '#a8c0c8', 4.5, L - 0.5, H1 + 0.15, H1 + 1.15, 1.55, 1.6);
      sdoor(kit, 6.0, H1 + 0.15, 1.0, 2.25, '#5a3a2a', { glazed: true, step: null }); }
    I(kit); }
  chimney(kit, -904.0, -126.0, H, R.top + 0.8, { col: GR, style: 'slab', cap: '#7a7c7e', w: 0.6, d: 0.5 });
  antenna(kit, -906.0, -129.0, R.top - 0.3, 2.6);
  done(bd, R.top + 0.8, H);
}

export const VN_CUSTOM = { [VN_IDS.VN_ARCHI]: villaArchi, [VN_IDS.VN_BIANCA3]: bianca3, [VN_IDS.VN_TENDE]: tende, [VN_IDS.VN_CASETTA]: casetta, [VN_IDS.VN_BEIGE4]: beige4,
  [VN_IDS.VN_GARAGE]: garageP, [VN_IDS.VN_VILLA]: villaGrande, [VN_IDS.VN_COLONICA]: colonica, [VN_IDS.VN_ANGOLO]: angolo };

// ================================================================ lotti lungo via Risorgimento (lato nord)
// ciglio nord della carreggiata: asse OSM (-893.0,-155.3) -> (-765.9,-154.2) -> (-744.8,-157.2), mezza larghezza 2.75
// oltre x -744.8 il ciglio è quello di via Roma (asse -157.2 -> -155.1, mezza larghezza 3.75)
const edgeN = (x) => (x < -765.9 ? lerp(-155.3, -154.2, (x + 893.0) / 127.1) + 2.75 : x < -744.8 ? lerp(-154.2, -157.2, (x + 765.9) / 21.1) + 2.75 : lerp(-157.2, -155.1, (x + 744.8) / 29.5) + 3.75);
export function veloNordLot(o) {
  const { kit, col, ctx } = o;
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55, y0 = 0) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: y0 });
  const ground = (pts, kind, y = 0.06) => surface(o, pts, kind, y);
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);
  // muretto/cordolo lungo una spezzata (A->B) con l'altezza h, spessore th
  const wall = (A, B, h, th = 0.25, c = '#c8c4ba', blk = true, y0 = -0.1) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), a = ang(A, B); if (L < 0.05) return;
    kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]); kit.box('matte', c, 0, L, y0, h, -th / 2, th / 2); kit.box('matte', shade(c, 0.92), -0.01, L + 0.01, h, h + 0.05, -th / 2 - 0.02, th / 2 + 0.02);
    for (let x = 0.4; x < L - 0.4; x += 1.3 + ((x * 3.7) % 1)) kit.box('matte', shade(c, 0.88), x, x + 0.3, y0 + 0.05, y0 + (h - y0) * 0.55, -th / 2 - 0.004, th / 2 + 0.004); // colature
    I(kit); if (blk) col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, th / 2 + 0.02, a), h + 0.05); };
  // recinzioni sopra un muretto lungo x (la quota del muretto è hw): 'bars' grigia, 'deco' a disegno, 'mesh' rete verde, 'tarp' telo verde, 'balus' balaustra a cerchi
  const fenceX = (x0, x1, yOf, hw, kind, H = 1.2) => { for (let x = x0; x < x1 - 0.05; x += 2.0) { const xa = x, xb = Math.min(x1, x + 2.0), ya = yOf(xa), yb = yOf(xb), L = Math.hypot(xb - xa, yb - ya), a = ang([xa, ya], [xb, yb]);
      kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(xa, 0, -ya);
      kit.box('metal', kind === 'tarp' || kind === 'mesh' ? '#3a4a3a' : '#7a7e80', -0.03, 0.03, hw, hw + H + 0.05, -0.03, 0.03);
      if (kind === 'bars') { for (let t = 0.1; t < L; t += 0.12) kit.box('metal', '#8a8e90', t - 0.01, t + 0.01, hw, hw + H, -0.01, 0.01); for (const hh of [hw + 0.08, hw + H - 0.05]) kit.box('metal', '#7a7e80', 0, L, hh - 0.02, hh + 0.02, -0.015, 0.015); }
      if (kind === 'deco') { for (let t = 0.12; t < L; t += 0.14) kit.box('metal', '#8e9294', t - 0.012, t + 0.012, hw, hw + H, -0.012, 0.012); for (const hh of [hw + 0.1, hw + H * 0.75, hw + H]) kit.box('metal', '#8e9294', 0, L, hh - 0.02, hh + 0.02, -0.02, 0.02);
        for (let t = 0.25; t < L - 0.1; t += 0.28) { const g = new THREE.TorusGeometry(0.08, 0.012, 4, 10); geo(kit, 'metal', g, '#8e9294', t, hw + H * 0.87, 0); } }
      if (kind === 'mesh') { for (let t = 0.1; t < L; t += 0.1) kit.box('metal', '#2e4a36', t - 0.004, t + 0.004, hw + 0.05, hw + H, -0.004, 0.004); for (let hh = hw + 0.08; hh <= hw + H; hh += 0.1) kit.box('metal', '#2e4a36', 0, L, hh - 0.004, hh + 0.004, -0.004, 0.004); for (const hh of [hw + 0.06, hw + H]) kit.box('metal', '#3a4a3a', 0, L, hh - 0.02, hh + 0.02, -0.015, 0.015); }
      if (kind === 'tarp') { kit.box('matte', '#2f7a52', 0.04, L - 0.04, hw + 0.05, hw + H, -0.01, 0.01); kit.box('metal', '#2a3a2e', 0, L, hw + H - 0.03, hw + H + 0.02, -0.02, 0.02); }
      if (kind === 'balus') { kit.box('matte', '#bdb9ae', 0, L, hw + H - 0.08, hw + H, -0.1, 0.1); kit.box('matte', '#bdb9ae', 0, L, hw, hw + 0.08, -0.1, 0.1);
        for (let t = 0.22; t < L - 0.1; t += 0.36) { const g = new THREE.TorusGeometry(0.15, 0.035, 5, 12); geo(kit, 'matte', g, '#b4b0a5', t, hw + H / 2, 0); kit.box('matte', '#b4b0a5', t + 0.16, t + 0.2, hw + 0.08, hw + H - 0.08, -0.03, 0.03); } }
      I(kit); }
    col.addPolygon(boxPolyRot((x0 + x1) / 2, -(yOf(x0) + yOf(x1)) / 2, (x1 - x0) / 2, 0.15, ang([x0, yOf(x0)], [x1, yOf(x1)])), hw + H); };
  const pierB = (x, y, h = 1.6, c = '#a85a3c', mat = 'brick') => { kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box(mat, c, -0.22, 0.22, -0.1, h, -0.22, 0.22); kit.box('matte', '#c8c0b0', -0.27, 0.27, h, h + 0.08, -0.27, 0.27); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), h); };
  const gateG = (xa, xb, y, h = 1.5, c = '#6e7276', style = 'bars') => { kit.base = new THREE.Matrix4().setPosition(0, 0, -y);
    if (style === 'panel') { kit.box('metal', c, xa, xb, 0.05, h, -0.03, 0.03); for (let x = xa + 0.25; x < xb; x += 0.25) kit.box('metal', shade(c, 0.85), x - 0.01, x + 0.01, 0.1, h - 0.05, 0.03, 0.04); }
    else { for (let x = xa + 0.06; x < xb - 0.03; x += 0.11) kit.box('metal', c, x - 0.012, x + 0.012, 0.05, h, -0.012, 0.012); for (const hh of [0.1, h * 0.55, h]) kit.box('metal', c, xa, xb, hh - 0.025, hh + 0.025, -0.02, 0.02);
      for (let x = xa + 0.3; x < xb - 0.2; x += 0.55) { const g = new THREE.TorusGeometry(0.16, 0.014, 4, 12); geo(kit, 'metal', g, c, x, h * 0.78, 0); } }
    I(kit); col.addPolygon(boxPolyRot((xa + xb) / 2, -y, (xb - xa) / 2, 0.08, 0), h); };
  const meter = (x, y, w = 0.9) => { kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('matte', '#d4d0c6', -w / 2, w / 2, 0, 1.25, -0.2, 0.2); kit.box('matte', '#9a9690', -w / 2 + 0.06, w / 2 - 0.06, 0.25, 1.15, 0.2, 0.22); I(kit); col.addPolygon(boxPolyRot(x, -y, w / 2, 0.2, 0), 1.3); };
  const lamp = (x, y, dir = Math.PI / 2, H = 8.0) => { I(kit); const g = new THREE.CylinderGeometry(0.06, 0.1, H, 8); geo(kit, 'metal', g, '#8a8e90', x, H / 2, -y);
    kit.base = new THREE.Matrix4().makeRotationY(dir).setPosition(x, H, -y); kit.box('metal', '#8a8e90', -0.04, 1.0, -0.06, 0.02, -0.035, 0.035); kit.box('metal', '#6a6e70', 0.75, 1.35, -0.2, -0.04, -0.15, 0.15); kit.box('glass', '#f4ecd2', 0.8, 1.3, -0.22, -0.2, -0.12, 0.12); I(kit);
    col.addPolygon(boxPolyRot(x, -y, 0.14, 0.14, 0), 3); };
  const pole = (x, y, H = 9.0, wood = false) => { I(kit); const g = new THREE.CylinderGeometry(wood ? 0.12 : 0.1, wood ? 0.15 : 0.17, H, 8); geo(kit, 'matte', g, wood ? '#8a7a62' : '#a4a29a', x, H / 2, -y); kit.box('metal', '#5a5c5e', x - 0.5, x + 0.5, H - 0.4, H - 0.32, -y - 0.04, -y + 0.04); col.addPolygon(boxPolyRot(x, -y, 0.18, 0.18, 0), 3); };
  let ci = 0; const CC = ['#2a3a8a', '#c9ccd0', '#3a3f46', '#e8c03a', '#8a2a24', '#5a5a5a', '#e8e8e4'];
  const car = (x, y, rot) => { const m = makeCarModel(CC[ci++ % CC.length]); m.position.set(x, 0, -y); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, rot), 1.4); };
  const yN = (x) => edgeN(x) + 0.35;                                    // filo dei muretti, 35 cm dentro il ciglio

  // ---------------------------------------------------------------- villa ad archi (x -752.5..-733): prato in pendenza, abete, recinzione grigia, guardrail, cancello scorrevole
  { ground(FV.R(-0.5, 20.0, -9.5, 0.0), 'grass', 0.05); ground(FV.R(6.6, 11.0, -9.2, -0.2), 'gravel', 0.07);
    const fy = (x) => yN(x) + 0.6; wall([-751.0, fy(-751.0)], [-733.0, fy(-733.0)], 0.25, 0.2, '#c0bcb2'); fenceX(-751.0, -733.0, fy, 0.25, 'bars', 1.0);
    { I(kit); for (let x = -752.5; x < -733; x += 2.0) { const y = edgeN(x) + 0.3; kit.box('metal', '#9a9ea2', x - 0.05, x + 0.05, 0, 0.75, -y - 0.05, -y + 0.05); }
      for (let x = -752.6; x < -733.1; x += 1.0) { const ya = edgeN(x) + 0.18, yb = edgeN(x + 1.0) + 0.18; tube(kit, [x, 0.62, -ya], [x + 1.0, 0.62, -yb], 0.13, '#b4b8bc'); } } // guardrail sul ciglio
    tree('fir', -737.0, -141.0, 10.5, 1.0, '#2e5a2e', 0.5, 0.35); bush(-745.5, -143.0, 1.8, 1.6, '#3e6a2e'); bush(-734.5, -146.0, 1.0, 0.9, '#5a7a3a');
    pole(-742.8, -149.6, 9.0, true); pole(-736.0, -148.8, 8.5, false);
    { const yG = (x) => edgeN(x) + 3.4; gateG(-757.0, -752.2, yG(-754.6), 1.7, '#55595d', 'panel'); pierB(-757.3, yG(-757.3), 1.8, '#d0ccc2', 'matte'); pierB(-751.9, yG(-751.9), 1.8, '#d0ccc2', 'matte'); meter(-750.8, yG(-750.8)); }
    car(-744.0, -135.5, Math.PI / 2 - 0.15); }
  // ---------------------------------------------------------------- casa bianca a tre piani (x -772..-757): muretto bianco con ringhiera a disegno, ciliegio, insegna, vialetto
  { const yN = (x) => edgeN(x) + 3.4;                                     // dietro la piazzola in ghiaia
    ground([[-773.0, edgeN(-773.0)], [-750.0, edgeN(-750.0)], [-750.0, yN(-750.0)], [-773.0, yN(-773.0)]], 'gravel', 0.065);
    ground([[-772.0, yN(-772.0)], [-757.5, yN(-757.5)], [-757.5, -127.0], [-772.0, -127.0]], 'grass', 0.05);
    ground([[-772.0, yN(-772.0)], [-768.4, yN(-768.4)], [-768.4, -127.0], [-772.0, -127.0]], 'pavers', 0.07);
    wall([-768.0, yN(-768.0)], [-764.2, yN(-764.2)], 0.55, 0.25, '#efede6'); fenceX(-768.0, -764.2, yN, 0.55, 'deco', 0.75);
    wall([-761.2, yN(-761.2)], [-757.6, yN(-757.6)], 0.55, 0.25, '#efede6'); fenceX(-761.2, -757.6, yN, 0.55, 'deco', 0.75);
    gateG(-764.0, -761.4, yN(-762.7), 1.35, '#7e8286'); for (const x of [-764.2, -761.2, -757.4]) pierB(x, yN(x), 1.45, '#efede6', 'matte');
    for (const x of [-768.6, -772.2]) pierB(x, yN(x), 1.9); gateG(-772.0, -768.8, yN(-770.4) + 0.2, 1.8, '#7e8286'); meter(-773.4, yN(-773.4));
    tree('broad', -760.5, -146.5, 5.5, 0.9, '#f0e8ec', 0.85, 0.2); tree('broad', -765.5, -147.0, 4.8, 0.85, '#6a9a3a', 0.62, 0.2);
    tree('magnolia', -775.0, -146.0, 11.0, 1.15, '#2f5a2a', 0.45, 0.35); tree('fir', -779.5, -140.0, 10.0, 0.9, '#2e5a2e', 0.5, 0.3); addTree('palm', -766.0, 141.5, 5.5, { tint: leafTint('#5d7d35', 0.66) });
    for (const [x, y, c] of [[-758.6, -148.0, '#c83a5a'], [-763.0, -149.5, '#a8305a'], [-769.0, -140.0, '#c86a8a']]) bush(x, y, 1.4, 1.0, c, 0.5);
    { kit.base = new THREE.Matrix4().setPosition(-766.2, 0, -yN(-766.2) + 0.6); for (const s of [-0.6, 0.6]) kit.box('metal', '#8a8e90', s - 0.03, s + 0.03, 0, 2.4, -0.03, 0.03); I(kit);
      ctx?.sign?.({ M: new THREE.Matrix4().setPosition(-766.2, 0, -yN(-766.2) + 0.65) }, 0, 2.0, 0.0, 1.3, 0.7, 'ESTETICA', { bg: '#f4f2ee', fg: '#3a8aa8', font: 'italic bold 64px Arial' }); } }
  // ---------------------------------------------------------------- siepe alta di lauro (x -793..-773), cipressi, palma
  { for (let x = -793.0; x < -773.0; x += 2.0) { const y = yN(x) + 0.6; I(kit); hedgeBox(kit, x, x + 2.02, 0, 1.4, -y - 0.6, -y + 0.6, 'laurel', { ends: [x === -793.0, x + 2 >= -773.0] }); }
    col.addPolygon(boxPolyRot(-783.0, -(yN(-783) + 0.6), 10.0, 0.6, 0), 1.4); ground([[-793.0, yN(-793)], [-772.0, yN(-772)], [-772.0, -127.0], [-793.0, -127.0]], 'grass', 0.05);
    tree('pine', -789.0, -146.0, 7.5, 0.5, '#2e4a2a', 0.45, 0.2); tree('pine', -787.6, -146.3, 7.0, 0.5, '#2e4a2a', 0.45, 0.2); addTree('palm', -781.0, 143.5, 6.5, { tint: leafTint('#5d7d35', 0.66) });
    for (const [x, y] of [[-778.0, -144.0], [-785.0, -142.0]]) bush(x, y, 1.6, 1.4, '#a8302a', 0.5); }
  // ---------------------------------------------------------------- casa coi balconi (x -800..-793): muretto con la rete verde, casetta di legno, gazebo bianco
  { const hw = 0.7; wall([-800.0, yN(-800)], [-793.0, yN(-793)], hw, 0.25, '#c4c0b6'); fenceX(-800.0, -793.0, yN, hw, 'mesh', 1.2); ground([[-800.0, yN(-800)], [-793.0, yN(-793)], [-793.0, -127.0], [-800.0, -127.0]], 'grass', 0.05);
    { kit.base = new THREE.Matrix4().makeRotationY(0.1).setPosition(-789.5, 0, 136.5); kit.box('matte', '#8a5a36', -1.8, 1.8, 0, 2.2, -1.5, 1.5); for (let y = 0.15; y < 2.2; y += 0.18) kit.box('matte', '#7a4c2c', -1.82, 1.82, y, y + 0.03, -1.52, 1.52);
      for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(4.0, 0.08, 1.95); g.rotateX(s * 0.55); g.translate(0, 2.65, s * 0.82); kit.add('roof', g, '#9a4a36'); }
      kit.box('matte', '#6a4428', -0.45, 0.45, 0, 1.9, 1.5, 1.54); I(kit); col.addPolygon(boxPolyRot(-789.5, 136.5, 1.9, 1.6, 0.1), 2.8); }
    { I(kit); for (const [x, y] of [[-785.5, -134.0], [-780.5, -134.0], [-785.5, -139.0], [-780.5, -139.0]]) kit.box('metal', '#e8e8e4', x - 0.04, x + 0.04, 0, 2.2, -y - 0.04, -y + 0.04);
      const g = new THREE.ConeGeometry(3.7, 1.2, 4); g.rotateY(Math.PI / 4); geo(kit, 'matte', g, '#f4f4f0', -783.0, 2.8, 136.5); kit.box('matte', '#f0f0ec', -785.6, -780.4, 1.9, 2.25, 133.9, 139.1); }
    bush(-796.0, -146.0, 1.8, 1.2, '#a8302a', 0.5); tree('pine', -798.5, -145.0, 8.0, 0.45, '#2e4a2a', 0.45, 0.2); }
  // ---------------------------------------------------------------- villa grande (x -825..-800): muro di contenimento, striscia d'erba, rete, fotinie; sosta, rampa a strisce
  { const hw = 0.9; wall([-825.0, yN(-825)], [-813.2, yN(-813.2)], hw, 0.3, '#b8b4aa'); wall([-810.4, yN(-810.4)], [-800.0, yN(-800)], hw, 0.3, '#b8b4aa');
    for (const [a, b] of [[-825.0, -813.2], [-810.4, -800.0]]) { const g = []; for (let x = a; x <= b + 0.01; x += 1) g.push([x, yN(x) + 0.15]); for (let x = b; x >= a - 0.01; x -= 1) g.push([x, yN(x) + 1.4]);
      const sh = new THREE.Shape(g.map(([x, y]) => new THREE.Vector2(x, y))), gg = new THREE.ExtrudeGeometry(sh, { depth: hw, bevelEnabled: false }); gg.rotateX(-Math.PI / 2); I(kit); kit.add('matte', gg, '#5a7a3a');
      fenceX(a, b, (x) => yN(x) + 1.35, hw, 'mesh', 1.2);
      for (let x = a; x < b - 0.2; x += 2.0) { const y = yN(x) + 2.2; I(kit); hedgeBox(kit, x, Math.min(b, x + 2.02), hw, hw + 1.7, -y - 0.6, -y + 0.6, 'photinia', { ends: [x === a, x + 2 >= b - 0.2] }); } }
    // rampa pedonale a strisce gialle e nere che sale al cancelletto, il corrimano, il cartello disabili
    { const y0 = yN(-812) - 0.1, g = new THREE.BoxGeometry(2.6, 0.12, 2.0); g.rotateX(-Math.atan2(hw, 2.0)); I(kit); geo(kit, 'matte', g, '#8a8680', -811.8, hw / 2, -(y0 + 1.0));
      for (let k = 0; k < 6; k++) { const s = new THREE.BoxGeometry(0.25, 0.02, 2.4); s.rotateY(0.6); s.rotateX(-Math.atan2(hw, 2.0)); geo(kit, 'matte', s, '#e0b82a', -812.9 + k * 0.42, hw / 2 + 0.08, -(y0 + 1.0)); }
      tube(kit, [-810.5, 1.0, -y0], [-810.5, hw + 1.0, -(y0 + 2.0)], 0.03, '#8a8e90'); for (const yy of [y0, y0 + 2.0]) tube(kit, [-810.5, 0, -yy], [-810.5, (yy - y0) / 2 * hw + 1.0, -yy], 0.03, '#8a8e90');
      gateG(-813.0, -810.6, yN(-811.8) + 2.0, 1.3, '#4a5a4a'); }
    o.pole?.(-808.6, yN(-808.6) - 0.3, 0, -1, ['parking'], 2.0);
    ground([[-813.2, yN(-813.2) - 0.05], [-795.0, yN(-795.0) - 0.05], [-795.0, yN(-795.0) - 5.5], [-813.2, yN(-813.2) - 5.5]], 'asphalt', 0.075);
    lamp(-799.0, yN(-799.0) - 0.3, -Math.PI / 2); pole(-820.0, yN(-820.0) - 0.2, 9.0, false);
    ground([[-825.0, yN(-825) + 2.8], [-800.0, yN(-800) + 2.8], [-800.0, -139.0], [-825.0, -139.0]], 'grass', 0.05); tree('pine', -824.0, -143.0, 8.0, 0.45, '#2e4a2a', 0.45, 0.2); }
  // ---------------------------------------------------------------- casa colonica (x -848..-825): muretto con la balaustra a cerchi, cancello rosso, vialetto, ulivo, bosso; vialetto in autobloccanti
  { const hw = 0.55; wall([-848.0, yN(-848)], [-846.4, yN(-846.4)], hw, 0.3, '#b8b4aa'); wall([-843.4, yN(-843.4)], [-831.0, yN(-831.0)], hw, 0.3, '#b8b4aa');
    fenceX(-848.0, -846.4, yN, hw, 'balus', 0.8); fenceX(-843.4, -831.0, yN, hw, 'balus', 0.8);
    for (const x of [-846.4, -843.4]) pierB(x, yN(x), 1.5, '#c8c4ba', 'matte'); gateG(-846.2, -843.6, yN(-844.9), 1.3, '#a84a30');
    meter(-839.0, yN(-839.0) - 0.05, 1.3);
    ground([[-848.0, yN(-848) + 0.2], [-831.0, yN(-831) + 0.2], [-831.0, -124.6], [-848.0, -124.6]], 'grass', 0.05);
    ground([[-845.6, yN(-845.6) + 0.2], [-844.0, yN(-844) + 0.2], [-844.0, -124.6], [-845.6, -124.6]], 'concrete', 0.07);
    ground([[-830.8, yN(-830.8)], [-826.0, yN(-826.0)], [-826.0, -139.0], [-830.8, -139.0]], 'pavers', 0.07); wall([-830.9, yN(-830.9)], [-830.9, -139.0], 0.9, 0.2, '#c0bcb2');
    tree('broad', -841.0, -139.0, 4.5, 1.0, '#7a8a5a', 0.6, 0.2); bush(-838.0, -142.0, 1.0, 0.9, '#3e6a2e'); bush(-848.5, -141.0, 3.2, 2.0, '#3e6a2e'); bush(-834.5, -137.0, 2.0, 1.6, '#4a7a34'); bush(-832.5, -143.0, 1.6, 1.4, '#a8302a', 0.5);
    for (const x of [-848.4, -846.8]) { I(kit); hedgeBox(kit, x, x + 1.6, 0, 2.6, -(yN(x) + 2.4), -(yN(x) + 0.6), 'laurel', { ends: [true, true] }); }
    car(-828.4, -146.0, 0.0); lamp(-838.0, yN(-838.0) - 0.3, -Math.PI / 2); pole(-832.0, yN(-832.0) - 0.2, 9.0, false); }
  // ---------------------------------------------------------------- muro bianco coi teli verdi, tuie, tensostruttura (x -885..-848)
  { const hw = 1.2; wall([-885.0, yN(-885)], [-857.5, yN(-857.5)], hw, 0.3, '#e4e2dc'); fenceX(-885.0, -859.8, yN, hw, 'tarp', 1.9); fenceX(-858.8, -857.5, yN, hw, 'tarp', 1.9);
    // fra il telo e il cancello della casa colonica: siepe alta di lauro sul muretto basso
    wall([-857.5, yN(-857.5)], [-848.0, yN(-848.0)], 0.5, 0.25, '#c0bcb2'); for (let x = -857.5; x < -848.2; x += 2.0) { const y = yN(x) + 0.7; I(kit); hedgeBox(kit, x, Math.min(-848.0, x + 2.02), 0.5, 3.2, -y - 0.7, -y + 0.7, 'laurel', { ends: [x === -857.5, x + 2 >= -848.2] }); }
    { const x = -859.3, y = yN(x); kit.base = new THREE.Matrix4().setPosition(x, 0, -y); kit.box('metal', '#5a5e60', -0.5, 0.5, hw, hw + 1.9, -0.03, 0.03); I(kit);
      for (let k = 0; k < 5; k++) kit.box('matte', '#c8c4ba', x - 0.6, x + 0.6, k * 0.24, (k + 1) * 0.24, -(y - 0.3 * (5 - k)), -(y - 0.3 * (4 - k))); tube(kit, [x + 0.75, 0.9, -(y - 1.6)], [x + 0.75, hw + 0.9, -y], 0.025, '#5a5e60'); }
    for (let x = -884.0; x < -859; x += 1.6) addTree('pine', x, -(yN(x) + 1.4), 4.2 + Math.abs(Math.sin(x * 1.7)) * 1.2, { w: 0.42, tint: leafTint('#3a6a32', 0.55) });
    { I(kit); const g = new THREE.SphereGeometry(7.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.72, 0.75); geo(kit, 'matte', g, '#f4f4f0', -866.5, 0, 137.5); col.addPolygon(boxPolyRot(-866.5, 137.5, 7.0, 5.2, 0), 5); }
    ground([[-885.0, yN(-885) + 0.2], [-848.2, yN(-848.2) + 0.2], [-848.2, -128.5], [-885.0, -128.5]], 'grass', 0.05);
    lamp(-862.0, yN(-862.0) - 0.3, -Math.PI / 2); pole(-874.0, yN(-874.0) - 0.2, 9.0, true); }
  // ---------------------------------------------------------------- cortile in autobloccanti all'angolo della stradina (x -893..-885)
  { ground([[-890.3, yN(-890.3)], [-885.0, yN(-885.0)], [-885.0, -131.0], [-890.3, -131.0]], 'concrete', 0.07); meter(-886.0, -133.0, 0.8);
    wall([-889.6, -131.2], [-889.6, -114.5], 1.9, 0.25, '#e2d2c4'); wall([-889.6, -131.2], [-885.4, -131.2], 1.9, 0.25, '#e2d2c4'); // muro intonacato lungo la stradina
    o.pole?.(-889.5, yN(-889.5) - 0.2, 0, -1, ['noTrucks'], 2.0); }
  // ---------------------------------------------------------------- casa d'angolo oltre la stradina (x -910..-896): siepe di lauro sul muretto, cancello nero coi gradini, abete
  { const hw = 0.5; wall([-910.0, yN(-910)], [-907.6, yN(-907.6)], hw, 0.25, '#c8c4ba'); wall([-905.8, yN(-905.8)], [-896.5, yN(-896.5)], hw, 0.25, '#c8c4ba');
    for (const [a, b] of [[-910.0, -907.6], [-905.8, -896.5]]) for (let x = a; x < b - 0.1; x += 2.0) { const y = yN(x) + 0.55; I(kit); hedgeBox(kit, x, Math.min(b, x + 2.02), hw, hw + 1.2, -y - 0.5, -y + 0.5, 'laurel', { ends: [x === a, x + 2 >= b - 0.1] }); }
    gateG(-907.5, -905.9, yN(-906.7) + 0.5, 1.4, '#1e1e1e');
    { I(kit); for (let k = 0; k < 4; k++) kit.box('matte', '#b4aea2', -907.6, -905.8, 0, 0.16 * (k + 1), -(yN(-906.7) + 0.6 + k * 0.3), -(yN(-906.7) + 0.3 + k * 0.3)); }
    ground([[-910.0, yN(-910) + 0.3], [-896.5, yN(-896.5) + 0.3], [-896.5, -133.6], [-910.0, -133.6]], 'grass', 0.05);
    tree('fir', -897.8, -143.5, 11.0, 0.95, '#2e5a2e', 0.5, 0.35); bush(-900.5, -146.0, 1.6, 1.2, '#8a2a24', 0.5); bush(-903.5, -138.0, 1.2, 1.0, '#5a7a3a');
    { I(kit); for (let y = -133.2; y < -121.0; y += 0.12) kit.box('metal', '#5a3a2a', -898.5, -898.48, 0, 0.9, -y - 0.01, -y + 0.01); for (const hh of [0.1, 0.9]) kit.box('metal', '#5a3a2a', -898.52, -898.46, hh - 0.02, hh + 0.02, 121.0, 133.2); col.addPolygon(boxPolyRot(-898.5, 127.1, 0.05, 6.1, 0), 0.9); } // ringhierina sul fianco est
    pole(-895.6, yN(-895.6) - 0.1, 9.0, false); }
}
