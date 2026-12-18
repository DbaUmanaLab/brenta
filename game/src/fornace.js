// La fornace di via Angelo Velo (foto Street View 2025-04 dalla corsia laterale l00-l04, dalla carreggiata v00-v06; ortofoto
// z19). Gruppo A della mappa: nessun nome, nessuna insegna.
//  - le due ciminiere a bottiglia in mattoni (367673513 è il loro basamento): fusto cilindrico cerchiato e fasciato di
//    piatti di ferro, collo conico col collarino in cima; la più alta ha la scala a chiocciola esterna, tutte e due la scala
//    a pioli con la gabbia sul collo, la passerella d'acciaio le unisce alla base dei coni; in cima alla più bassa cresce un
//    alberello, i parafulmini.
//  - il capannone a tre campate (367670221): quella verso la corsia col muro rosso scrostato e il tetto in coppi, le altre
//    più alte in lamiera grigia ondulata coi lucernari; l'annesso basso a nord (367669473).
//  - il forno lungo in diagonale (367670076): la metà verso via Roma è un capannone di cemento grigio con le finestre a
//    nastro; l'altra metà è il corpo del forno in mattoni con le bocche ad arco sui fianchi, il tetto in coppi in parte
//    crollato, l'edera e gli alberi che ci crescono sopra.
//  - la casa rosa a L (367675989): due piani, scuri azzurri, padiglione in coppi.
//  - il piazzale in terra battuta e ghiaia con le cataste di mattoni e coppi, i bancali, la carriola; i platani capitozzati,
//    il bosco fitto a sud.
import * as THREE from 'three';
import { boxPolyRot } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { sheet, I, geo, shade, framesOf, extrude, roof, chimney } from './casekit.js';
import { frame, fac, span, tube, done, wn_, sdoor, c01, lerp, ys, gy, LANE, LW } from './velokit.js';

export const FO_IDS = { FORNACE_HALL: 367670221, FORNACE_CIMINIERE: 367673513, FORNACE_FORNO: 367670076, FORNACE_ANNESSO: 367669473, FORNACE_CASA: 367675989 };

const base = (P) => Math.min(...P.map(([x, y]) => gy(x, y))) - 0.25;     // piede degli edifici sul terreno ribassato
// ================================================================ ciminiere
const CA = [-765.6, -232.2], CB = [-763.9, -237.2];                       // la bassa (verso nord) e l'alta
function bottle(kit, C, y0, h1, h2, r0, r1, seed) {
  const [x, y] = C, z = -y, col = '#9a6656';
  // fusto e collo: profilo di rivoluzione (fusto leggermente rastremato, spalla, collo conico, collarino)
  const pts = [[r0 + 0.25, y0], [r0 + 0.25, y0 + 1.2], [r0, y0 + 1.3], [r1, h1], [r1 + 0.12, h1 + 0.25], [r1 + 0.02, h1 + 0.55], [r1 * 0.78, h1 + (h2 - h1) * 0.35], [r1 * 0.5, h1 + (h2 - h1) * 0.72], [0.42, h2 - 0.5], [0.55, h2 - 0.42], [0.55, h2], [0.4, h2 + 0.02]].map(([r, h]) => new THREE.Vector2(r, h));
  const g = new THREE.LatheGeometry(pts, 20); geo(kit, 'brick', g, col, x, 0, z);
  // macchie scure di fuliggine e mattoni rifatti
  for (let k = 0; k < 9; k++) { const a = (k * 2.39 + seed) % (Math.PI * 2), h = y0 + 2 + ((k * 3.7 + seed) % 1) * (h1 - y0 - 3), r = lerp(r0, r1, (h - y0) / (h1 - y0)) + 0.01;
    kit.base = new THREE.Matrix4().makeRotationY(-a).setPosition(x, 0, z); kit.box('matte', k % 3 ? '#7a5446' : '#b07a64', -0.5, 0.5, h, h + 0.6 + (k % 2) * 0.8, r - 0.01, r + 0.005); I(kit); }
  // piatti verticali di ferro e cerchiature
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z);
    const g2 = new THREE.BoxGeometry(0.08, h1 - y0 - 1.0, 0.03); g2.translate(0, (h1 + y0 + 1.0) / 2, 0); const t = Math.atan2(r0 - r1, h1 - y0); g2.rotateX(-t * 0); kit.add('metal', g2.translate(0, 0, (r0 + r1) / 2 + 0.03), '#4a3a32'); I(kit); }
  for (let h = y0 + 1.6; h < h1 - 0.2; h += 0.95) { const r = lerp(r0, r1, (h - y0) / (h1 - y0)) + 0.04, t = new THREE.TorusGeometry(r, 0.035, 4, 26); t.rotateX(Math.PI / 2); geo(kit, 'metal', t, '#4a3a32', x, h, z); }
  for (const f of [0.18, 0.5, 0.8]) { const h = h1 + (h2 - h1) * f, r = (f < 0.4 ? lerp(r1, r1 * 0.78, f / 0.35) : lerp(r1 * 0.78, 0.45, (f - 0.35) / 0.65)) + 0.03, t = new THREE.TorusGeometry(r, 0.03, 4, 22); t.rotateX(Math.PI / 2); geo(kit, 'metal', t, '#4a3a32', x, h, z); }
  // parafulmine
  { kit.box('metal', '#5a5a58', x - 0.015, x + 0.015, h2 - 0.1, h2 + 1.6, z + 0.45, z + 0.48); }
}
// scala a pioli con la gabbia lungo il collo (lato a: angolo attorno al fusto)
function ladder(kit, C, a, hA, hB, rA, rB) {
  const [x, y] = C, z = -y, d = [Math.sin(a), Math.cos(a)], p = (h, r, s) => [x + d[0] * (r + 0.35) + d[1] * s, h, z + d[1] * (r + 0.35) - d[0] * s];
  for (const s of [-0.22, 0.22]) tube(kit, p(hA, rA, s), p(hB, rB, s), 0.02, '#3a3c3c');
  for (let h = hA + 0.3; h < hB; h += 0.3) { const r = lerp(rA, rB, (h - hA) / (hB - hA)); tube(kit, p(h, r, -0.22), p(h, r, 0.22), 0.012, '#3a3c3c'); }
  for (let h = hA + 1.6; h < hB; h += 0.75) { const r = lerp(rA, rB, (h - hA) / (hB - hA)) + 0.35, q = 10; for (let k = 0; k < q; k++) { const a0 = (k / q) * Math.PI, a1 = ((k + 1) / q) * Math.PI, P = (an) => [x + d[0] * (r + 0.35 + Math.sin(an) * 0.35) + d[1] * Math.cos(an) * 0.35, h, z + d[1] * (r + 0.35 + Math.sin(an) * 0.35) - d[0] * Math.cos(an) * 0.35]; tube(kit, P(a0), P(a1), 0.012, '#3a3c3c'); } }
}
function ciminiere(kit, bd) {
  const P = [[-764.1, -229.0], [-760.8, -238.8], [-765.4, -240.3], [-768.7, -230.6]], y0 = base(P);
  // basamento: la camera in mattoni coi due archi tamponati e la porticina di ferro
  extrude(kit, P, y0, y0 + 4.4, 'brick', '#a06a58');
  { const e = framesOf(P); for (const f of e) { if (f.L < 6) continue; kit.base = f.M; for (const m of [f.L * 0.28, f.L * 0.72]) { kit.box('matte', '#7a4a3c', m - 0.9, m + 0.9, y0 + 0.2, y0 + 2.2, 0, 0.04); const g = new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); geo(kit, 'matte', g, '#8a5646', m, y0 + 2.2, 0.03); }
      kit.box('metal', '#4a3e36', f.L * 0.5 - 0.45, f.L * 0.5 + 0.45, y0, y0 + 1.9, 0.0, 0.06); kit.box('matte', '#8a5a48', -0.05, f.L + 0.05, y0 + 4.2, y0 + 4.45, 0, 0.12); I(kit); } }
  { const g = new THREE.BoxGeometry(5.0, 0.12, 10.6); g.rotateY(-1.2464 + Math.PI / 2); geo(kit, 'matte', g, '#7a7670', -764.75, y0 + 4.5, 234.7); }
  const hA1 = y0 + 15.5, hA2 = y0 + 23.0, hB1 = y0 + 17.5, hB2 = y0 + 26.0, RA0 = 2.15, RA1 = 1.8, RB0 = 2.3, RB1 = 1.95;
  bottle(kit, CA, y0 + 4.4, hA1, hA2, RA0, RA1, 1.3); bottle(kit, CB, y0 + 4.4, hB1, hB2, RB0, RB1, 2.1);
  // passerella d'acciaio fra le due canne (alla base dei coni della bassa), coi parapetti
  { const A = [CA[0], hA1 - 0.2, -CA[1]], B = [CB[0], hA1 - 0.2, -CB[1]], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    const P0 = (s, n, h) => [A[0] + ux * s + nx * n, h, A[2] + uz * s + nz * n], gA = RA1 + 0.3, gB = RB1 + 0.3;
    I(kit); const g = new THREE.BoxGeometry(L - gA - gB, 0.08, 0.9); g.rotateY(-Math.atan2(dz, dx)); geo(kit, 'metal', g, '#4a4c4c', A[0] + ux * (gA + (L - gA - gB) / 2), A[1], A[2] + uz * (gA + (L - gA - gB) / 2));
    for (const n of [-0.45, 0.45]) { tube(kit, P0(gA, n, A[1] + 1.0), P0(L - gB, n, A[1] + 1.0), 0.025, '#4a4c4c'); tube(kit, P0(gA, n, A[1] + 0.5), P0(L - gB, n, A[1] + 0.5), 0.018, '#4a4c4c'); for (let s = gA; s <= L - gB + 0.01; s += (L - gA - gB) / 2) tube(kit, P0(s, n, A[1]), P0(s, n, A[1] + 1.0), 0.02, '#4a4c4c'); }
    for (const s of [gA, L - gB]) tube(kit, P0(s, 0, A[1] - 0.05), P0(s + (s < L / 2 ? -0.25 : 0.25), 0, A[1] - 1.2), 0.03, '#4a4c4c'); }
  // ballatoi attorno alle canne alla base dei coni
  for (const [C, h, r] of [[CA, hA1 - 0.2, RA1], [CB, hB1 - 0.2, RB1]]) { const t = new THREE.TorusGeometry(r + 0.6, 0.025, 4, 26); t.rotateX(Math.PI / 2); geo(kit, 'metal', t, '#4a4c4c', C[0], h + 1.0, -C[1]); const s = new THREE.RingGeometry(r, r + 0.6, 24); s.rotateX(-Math.PI / 2); geo(kit, 'metal', s, '#4a4c4c', C[0], h, -C[1]); }
  // scala a chiocciola esterna sulla canna alta (dal basamento al ballatoio) e scale a pioli sui colli
  { const [x, y] = CB, z = -y, r = RB0 + 0.45, h0 = y0 + 4.5, h1 = hB1 - 0.25, turns = 1.6, n = Math.round((h1 - h0) / 0.32);
    for (let k = 0; k <= n; k++) { const f = k / n, a = 0.9 + f * turns * Math.PI * 2, h = h0 + f * (h1 - h0); kit.base = new THREE.Matrix4().makeRotationY(-a).setPosition(x, h, z); kit.box('metal', '#3e3a36', -0.2, 0.2, -0.025, 0.0, RB0 - 0.05, r + 0.1); I(kit); }
    let prev = null; for (let k = 0; k <= n * 2; k++) { const f = k / (n * 2), a = 0.9 + f * turns * Math.PI * 2, h = h0 + f * (h1 - h0) + 1.0, p = [x + Math.sin(a) * (r + 0.05), h, z + Math.cos(a) * (r + 0.05)]; if (prev) tube(kit, prev, p, 0.02, '#3e3a36'); if (k % 4 === 0) tube(kit, [p[0], h - 1.0, p[2]], p, 0.016, '#3e3a36'); prev = p; } }
  ladder(kit, CA, 2.6, hA1 + 0.3, hA2 - 0.4, RA1, 0.45); ladder(kit, CB, 2.4, hB1 + 0.3, hB2 - 0.4, RB1, 0.45);
  // alberello cresciuto sulla spalla della ciminiera bassa, ciuffi d'erba
  addTree('bush', CA[0] + 0.6, -CA[1] - 0.4, 2.4, { w: 0.8, tint: leafTint('#5a8a3a', 0.6), y: hA1 + 0.3 });
  addTree('bush', CB[0] - 0.7, -CB[1] + 0.5, 1.0, { w: 0.7, tint: leafTint('#6a9a3a', 0.6), y: hB1 + 0.3 });
  done(bd, hB2 + 1.6, y0 + 4.4);
}

// ================================================================ capannone a tre campate (367670221) e annesso (367669473)
const FB = frame([-798.3, -219.4], -1.3694);            // u lungo le campate verso sud, v verso est
function hall(kit, bd) {
  const P = bd.poly, y0 = base(P), RD = '#a8463c', GRY = '#a9aaa4', PLA = '#b9b4a8';
  const bays = [{ v0: 0.0, v1: 9.6, u0: -0.6, u1: 29.2, H: 4.6, roofC: '#9a4e3a', tiles: true, wall: RD }, { v0: 9.6, v1: 18.4, u0: -1.6, u1: 28.3, H: 6.2, roofC: '#8e908c', wall: GRY }, { v0: 18.4, v1: 27.0, u0: -2.3, u1: 25.6, H: 5.4, roofC: '#9da09c', wall: PLA }];
  for (const b of bays) { const R = FB.R(b.u0, b.u1, b.v0, b.v1); extrude(kit, R, y0, b.H + y0, 'plaster', b.wall);
    const rf = roof(kit, R, b.H + y0, { gable: true, eave: b.tiles ? 0.55 : 0.35, pitch: b.tiles ? 0.42 : 0.3, col: b.roofC, fascia: b.tiles ? '#5a3424' : '#7a7c78', wall: b.wall, gutter: '#6a6a66', soffit: b.tiles ? '#8a6a52' : '#8a8a86' });
    if (!b.tiles) { kit.base = FB.M; const W = (b.v1 - b.v0) / 2, rh = (W + 0.35) * 0.3, vm = (b.v0 + b.v1) / 2; // lucernari e coste della lamiera
      for (let u = b.u0 + 1.5; u < b.u1 - 1; u += 4.5) for (const sv of [-1, 1]) { const g = new THREE.BoxGeometry(1.4, 0.03, W * 0.6); g.rotateX(sv * Math.atan2(rh, W + 0.35)); geo(kit, 'glass', g, '#c8d0cc', u, b.H + y0 + rh * 0.55 + 0.04, -(vm + sv * W * 0.45)); }
      for (let u = b.u0; u < b.u1; u += 0.6) for (const sv of [-1, 1]) { const g = new THREE.BoxGeometry(0.04, 0.03, W + 0.35); g.rotateX(sv * Math.atan2(rh, W + 0.35)); geo(kit, 'matte', g, shade(b.roofC, 0.88), u, b.H + y0 + rh / 2 + 0.05, -(vm + sv * (W + 0.35) / 2)); }
      I(kit); } }
  // fianco ovest della campata in coppi (verso la corsia): intonaco rosso scrostato sopra lo zoccolo chiaro macchiato, il contatore, i pluviali
  fac(kit, FB.R(-0.6, 29.2, 0, 9.6), 0, (t, L) => { kit.box('matte', '#c9c2b4', ...span(t, 0, L), y0, y0 + 1.25, 0, 0.04);
    for (let k = 0; k < 14; k++) { const m = (k * 7.3) % L, w = 0.3 + (k % 4) * 0.35, h = 0.2 + (k % 3) * 0.3; kit.box('matte', k % 2 ? '#d8cfbe' : '#8e3a30', ...span(t, m, Math.min(L, m + w)), y0 + 1.25 + (k % 5) * 0.5, y0 + 1.25 + (k % 5) * 0.5 + h, 0, 0.012); }
    for (let k = 0; k < 10; k++) { const m = (k * 5.1 + 1) % L; kit.box('matte', '#9a8e7c', ...span(t, m, m + 0.4 + (k % 3) * 0.3), y0 + 0.1, y0 + 0.6 + (k % 4) * 0.2, 0.04, 0.05); } // colature sullo zoccolo
    kit.box('matte', '#6a6a66', ...span(t, 4.2, 4.8), y0 + 1.4, y0 + 2.1, 0.04, 0.24); for (const m of [0.25, L - 0.25]) kit.box('metal', '#5a3a2a', ...span(t, m - 0.05, m + 0.05), y0, y0 + 4.5, 0.05, 0.15); });
  // testate a nord (verso la corsia) e a sud: portoni scorrevoli, finestre alte a telaio di ferro
  for (const [b, k] of [[bays[0], 3], [bays[1], 3], [bays[2], 3], [bays[0], 1], [bays[1], 1], [bays[2], 1]]) fac(kit, FB.R(b.u0, b.u1, b.v0, b.v1), k, (t, L) => {
    if (b.v0 > 0 || k === 1) { const m = L / 2; kit.box('matte', '#7a7e7c', ...span(t, m - 1.8, m + 1.8), y0, y0 + 3.4, 0, 0.06); for (let x = -1.7; x < 1.8; x += 0.45) kit.box('matte', '#6a6e6c', ...span(t, m + x, m + x + 0.03), y0 + 0.05, y0 + 3.35, 0.06, 0.07); kit.box('metal', '#5a5c5a', ...span(t, m - 2.0, m + 4.0), y0 + 3.45, y0 + 3.55, 0.05, 0.14); }
    for (const m of [L * 0.2, L * 0.8]) wn_(kit, t(m), y0 + b.H - 1.6, 1.4, 1.0, { frame: '#3a3c3c', glass: (m * 13) % 3 > 2 ? '#1a1c1e' : '#6a7a80', shut: { type: 'none' }, mull: 3, sill: '#a8a49a' }); });
  for (const b of bays.slice(2)) fac(kit, FB.R(b.u0, b.u1, b.v0, b.v1), 2, (t, L) => { for (let m = 2.5; m < L - 1; m += 4.5) wn_(kit, t(m), y0 + b.H - 1.7, 2.6, 1.1, { frame: '#3a3c3c', glass: (m * 7) % 5 > 3.5 ? '#1a1c1e' : '#6a7a80', shut: { type: 'none' }, mull: 4, sill: '#a8a49a' }); });
  done(bd, y0 + 8.5, y0 + 6.2);
}
function annesso(kit, bd) {
  const P = bd.poly, y0 = base(P); extrude(kit, P, y0, y0 + 3.1, 'plaster', '#b6b0a2');
  const ob = framesOf(P); I(kit);
  { const g = new THREE.BoxGeometry(12.6, 0.06, 6.4); g.rotateY(-0.309); g.rotateX(0.08); geo(kit, 'roof', g, '#8a8c88', -782.9, y0 + 3.3, 211.5); }
  for (const f of ob) { if (f.L < 8) continue; kit.base = f.M; kit.box('matte', '#8a8e8c', f.L * 0.3, f.L * 0.3 + 2.8, y0, y0 + 2.4, 0, 0.05); for (let x = 0.2; x < 2.8; x += 0.2) kit.box('matte', '#7a7e7c', f.L * 0.3 + x, f.L * 0.3 + x + 0.03, y0 + 0.05, y0 + 2.35, 0.05, 0.06); wn_(kit, f.L * 0.75, y0 + 1.2, 1.0, 0.8, { frame: '#3a3c3c', glass: '#4a5458', shut: { type: 'none' }, mull: 1, grate: '#3a3c3c' }); I(kit); }
  done(bd, y0 + 3.4, y0 + 3.1);
}

// ================================================================ forno lungo (367670076): capannone grigio + corpo del forno in mattoni
const FL1 = frame([-753.6, -243.5], 0.5114), FL2 = frame([-783.8, -273.5], 0.5114);
function forno(kit, bd) {
  // metà verso via Roma: capannone di cemento grigio, finestre a nastro alte, tetto a bassa pendenza in lastre
  { const R = FL1.R(0, 38.2, -16.8, 0), y0 = base(R), H = y0 + 5.2; extrude(kit, R, y0, H, 'plaster', '#b4b2aa');
    roof(kit, R, H, { gable: true, eave: 0.4, pitch: 0.18, col: '#9a9c98', fascia: '#8a8c88', wall: '#b4b2aa', gutter: '#6a6a66', soffit: '#8a8a86' });
    for (const k of [0, 2]) fac(kit, R, k, (t, L) => { kit.box('matte', '#9a9890', ...span(t, 0, L), y0, y0 + 0.6, 0, 0.04); for (let m = 0; m <= L; m += 4.8) kit.box('matte', '#a8a69e', ...span(t, m - 0.2, m + 0.2), y0, H, 0, 0.2);
      for (let m = 0.4; m < L - 4; m += 4.8) { const [a, b] = span(t, m + 0.25, m + 4.35); kit.box('dark', '#26292a', a, b, H - 1.8, H - 0.55, 0, 0.02); for (let x = a; x <= b + 0.01; x += (b - a) / 6) kit.box('metal', '#4a4e50', x - 0.02, x + 0.02, H - 1.8, H - 0.55, 0.02, 0.05); kit.box('glass', (m * 3) % 4 > 3 ? '#1a1c1e' : '#7a8a90', a + 0.03, b - 0.03, H - 1.75, H - 0.6, 0.015, 0.025); }
      kit.box('matte', '#8a8e8c', ...span(t, L * 0.45, L * 0.45 + 3.6), y0, y0 + 3.2, 0.2, 0.26); });
    fac(kit, R, 1, (t, L) => { kit.box('matte', '#8a8e8c', ...span(t, L / 2 - 1.8, L / 2 + 1.8), y0, y0 + 3.4, 0, 0.06); }); }
  // metà verso ovest: il corpo del forno in mattoni, le bocche ad arco, il tetto in coppi in parte crollato, edera e alberi
  { const R = FL2.R(0, 41.1, -11.2, 0), y0 = base(R), H = y0 + 3.4; extrude(kit, R, y0, H, 'brick', '#9a6252');
    for (const k of [0, 2]) fac(kit, R, k, (t, L) => { for (let m = 1.8; m < L - 1.0; m += 3.3) { const [a, b] = span(t, m - 0.6, m + 0.6); kit.box('dark', '#1c1614', a, b, y0, y0 + 1.5, 0, 0.03);
        const g = new THREE.CylinderGeometry(0.6, 0.6, 0.06, 14, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); geo(kit, 'dark', g, '#1c1614', (a + b) / 2, y0 + 1.5, 0.02);
        const g2 = new THREE.TorusGeometry(0.68, 0.09, 4, 12, Math.PI); geo(kit, 'brick', g2, '#8a5444', (a + b) / 2, y0 + 1.5, 0.06); if ((m * 7) % 3 < 1.2) kit.box('brick', '#a06e5c', a + 0.05, b - 0.05, y0, y0 + 1.4, 0.03, 0.05); } // qualche bocca tamponata
      for (let k2 = 0; k2 < 8; k2++) { const m = (k2 * 5.3 + 2) % L; hedgeBox(kit, ...span(t, m, Math.min(L, m + 1.6 + (k2 % 3))), y0 + 0.4 + (k2 % 3) * 0.6, H + 0.2, 0.0, 0.25, 'ivy', { ends: [true, true] }); } });
    // tetto: capriate e falde in coppi, con due tratti crollati
    kit.base = FL2.M;
    for (let u = 0.5; u < 41; u += 3.0) { tube(kit, [u, H, 0.2], [u, H + 1.9, 5.6], 0.08, '#5a4030'); tube(kit, [u, H, 11.0], [u, H + 1.9, 5.6], 0.08, '#5a4030'); }
    for (const [u0, u1] of [[0, 12.5], [18.0, 27.5], [33.0, 41.1]]) for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(u1 - u0, 0.12, 6.2); g.rotateX(sz * Math.atan2(1.9, 5.6)); geo(kit, 'roof', g, '#8e5444', (u0 + u1) / 2, H + 0.95, 5.6 + sz * 2.8); }
    I(kit); }
  done(bd, 7.0, 4.5);
}

// ================================================================ casa rosa a L (367675989)
function casaRosa(kit, bd) {
  const P = bd.poly, y0 = base(P), PK = '#d9958a', H = y0 + 6.4, SH = '#3e5c96';
  extrude(kit, P, y0, H, 'plaster', PK);
  const R = roof(kit, [[-774.9, -217.6], [-761.6, -213.3], [-758.5, -225.5], [-771.9, -226.8]], H, { eave: 0.65, pitch: 0.36, col: '#9a5440', fascia: '#5a3a2c', soffit: '#e2c2b8', gutter: '#6a4a36' });
  const wb = { frame: '#f2ece2', glass: '#2e3640', sill: '#e8dcd0', shut: { type: 'wood', col: SH, closed: false }, mull: 1 };
  for (const f of framesOf(P)) { if (f.L < 3) continue; kit.base = f.M; const n = Math.max(1, Math.round(f.L / 3.2));
    kit.box('matte', '#bfb0a6', -0.02, f.L + 0.02, y0, y0 + 0.5, 0, 0.04);
    for (let k = 0; k < n; k++) { const m = f.L * (k + 0.5) / n; wn_(kit, m, y0 + 3.6, 1.0, 1.4, { ...wb, shut: { type: 'wood', col: SH, closed: (k + f.i) % 3 === 0 } }); if (k === 0 && f.L > 10) sdoor(kit, m, y0 + 0.02, 1.0, 2.3, '#5a3a28', { panels: true, frame: '#f2ece2' }); else wn_(kit, m, y0 + 0.95, 1.0, 1.4, wb); }
    kit.box('matte', '#e8d2c8', -0.05, f.L + 0.05, H - 0.25, H, 0, 0.08); I(kit); }
  chimney(kit, -766.5, -218.0, H, R.top + 0.8, { col: PK, style: 'cotto', cap: '#9a5440', w: 0.55, d: 0.45 });
  done(bd, R.top + 0.8, H);
}

export const FO_CUSTOM = { [FO_IDS.FORNACE_HALL]: hall, [FO_IDS.FORNACE_CIMINIERE]: ciminiere, [FO_IDS.FORNACE_FORNO]: forno, [FO_IDS.FORNACE_ANNESSO]: annesso, [FO_IDS.FORNACE_CASA]: casaRosa };

// ================================================================ piazzale, cataste, alberi, fronte sulla corsia
export function fornaceLot(o) {
  const { kit, col } = o;
  const tree = (sp, x, y, H, w, c, light = 0.6, rr = 0.25) => { const h0 = gy(x, y); addTree(sp, x, -y, H, { w, tint: leafTint(c, light), y: h0 }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), h0 + 3, null, [h0 - 0.5, h0 + 3]); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light), y: gy(x, y) });
  // piazzale in terra battuta e ghiaia fra il capannone, la casa, le ciminiere e il forno
  { const Y = (x, y) => gy(x, y), xa = (y) => (y > -232 ? -797.5 + (y + 219) * -0.2 : -792 + (y + 248) * -0.1);
    const rows = ys(-262, -206, 1.0).map((y) => { const a = -800 + (y < -250 ? 12 : 0), b = y > -228 ? -757 : -752 + (y + 228) * 0.9; return Array.from({ length: 31 }, (_, k) => { const x = lerp(a, b, k / 30); return [x, y, Y(x, y)]; }); });
    sheet(o, rows, 'dirt', 0.025, '#8a7c64'); }
  // cataste di mattoni e di coppi su bancali, la carriola, i bancali vuoti, le lastre accatastate
  I(kit);
  for (const [x, y, r, n] of [[-772.0, -244.5, 0.5, 4], [-769.5, -246.5, 0.5, 3], [-777.0, -250.0, 0.5, 5], [-757.5, -242.0, 0.5, 2]]) { const h0 = gy(x, y);
    kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, -y);
    for (let k = 0; k < n; k++) { kit.box('matte', '#a8875a', -0.6, 0.6, k * 0.95, k * 0.95 + 0.14, -0.5, 0.5); kit.box('brick', k % 2 ? '#a8604c' : '#9a5646', -0.55, 0.55, k * 0.95 + 0.14, k * 0.95 + 0.92, -0.45, 0.45); }
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.65, 0.55, r), h0 + n * 0.95, null, [h0 - 0.3, h0 + n * 0.95]); }
  for (const [x, y, r] of [[-779.5, -253.0, 0.5], [-781.0, -255.0, 0.5]]) { const h0 = gy(x, y); kit.base = new THREE.Matrix4().makeRotationY(r).setPosition(x, h0, -y);
    for (let k = 0; k < 9; k++) { const g = new THREE.CylinderGeometry(0.22, 0.22, 1.6, 8, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.translate(0, 0.35 + (k % 3) * 0.22, -0.45 + Math.floor(k / 3) * 0.45); kit.add('roof', g, '#9a5440'); }
    kit.box('matte', '#a8875a', -0.85, 0.85, 0, 0.14, -0.7, 0.7); I(kit); }
  { const x = -774.6, y = -241.8, h0 = gy(x, y); kit.base = new THREE.Matrix4().makeRotationY(1.1).setPosition(x, h0, -y); kit.box('metal', '#4a6a3a', -0.35, 0.35, 0.45, 0.75, -0.55, 0.3); for (const s of [-1, 1]) tube(kit, [s * 0.3, 0.5, 0.3], [s * 0.25, 0.85, 1.2], 0.02, '#3a3a38'); const g = new THREE.TorusGeometry(0.2, 0.06, 6, 12); g.rotateY(Math.PI / 2); geo(kit, 'dark', g, '#1e1e1e', 0, 0.22, -0.6); I(kit); }
  for (const [x, y] of [[-760.0, -246.0], [-786.0, -245.0]]) { const h0 = gy(x, y); for (let k = 0; k < 5; k++) kit.box('matte', '#9a7a52', x - 0.6, x + 0.6, h0 + k * 0.15, h0 + k * 0.15 + 0.13, -y - 0.4, -y + 0.4); }
  // il fronte sulla corsia fra x -800 e -786: muretto di mattoni coi ciottoli e la copertina, ciuffi d'edera
  { const pts = []; for (let s = 0; s <= LANE.L; s += 0.5) { const q = LANE.at(s); if (q.x <= -786 && q.x >= -800) pts.push([q.x + q.nx * (LW + 0.4), q.y + q.ny * (LW + 0.4)]); }
    for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]), h0 = gy(A[0], A[1]);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(A[0], h0, -A[1]); kit.box('brick', '#a8604c', 0, L + 0.01, -0.1, 1.0, -0.14, 0.14); kit.box('matte', '#b8a89a', -0.01, L + 0.02, 1.0, 1.1, -0.18, 0.18);
      if (i % 3 === 0) kit.box('matte', '#c8c2b6', 0.1, L - 0.1, 0.35, 0.45, -0.15, 0.15); // corso di ciottoli
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.15, an), h0 + 1.1, null, [h0 - 0.5, h0 + 1.1]); } }
  // alberi: platani capitozzati accanto alle ciminiere, il cipresso, i pioppi cipressini, il bosco fitto a sud del forno
  for (const [x, y, H] of [[-770.5, -243.0, 9.5], [-768.0, -245.5, 8.8], [-759.0, -241.0, 9.0]]) tree('dead', x, y, H, 0.45, '#6a6a5a', 0.6, 0.25);
  tree('fir', -756.8, -230.5, 10.0, 0.5, '#2e5a2a', 0.5, 0.3); tree('pine', -799.5, -233.5, 9.5, 0.55, '#2e5a2a', 0.5, 0.25);
  for (const [x, y] of [[-799.0, -252.0], [-797.5, -257.0]]) tree('aspen', x, y, 16.0, 0.6, '#6a9a3a', 0.62, 0.3);
  for (let x = -800; x < -742; x += 5.5) for (let y = -300; y < Math.min(-266, -283.3 + (x + 778.3) * 0.564) - 2.5; y += 5.5) { const j = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, r = j - Math.floor(j); tree(r > 0.75 ? 'aspen' : 'broad', x + r * 3, y + (r * 7 % 1) * 3, 9 + r * 7, 0.9 + r * 0.3, r > 0.5 ? '#4a7a30' : '#5a8a36', 0.58, 0.3); }
  for (const [x, y, H] of [[-788.0, -265.5, 11.0], [-781.0, -266.0, 12.5], [-772.0, -262.5, 10.5], [-764.0, -259.0, 11.5], [-757.0, -255.5, 9.5], [-763.0, -280.5, 12.0], [-752.5, -274.0, 10.0]]) tree('broad', x, y, H, 1.0, '#4a7a30', 0.58, 0.3); // alberi cresciuti attorno e sopra il forno
  for (const [x, y, h] of [[-784.0, -262.0, 2.5], [-779.0, -265.0, 3.0], [-790.0, -257.0, 2.2], [-752.0, -262.0, 2.6], [-747.0, -264.0, 3.0]]) bush(x, y, h, 1.4, '#4e7e30');
}
