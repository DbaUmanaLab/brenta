// Via Verdi, secondo tratto (y 144–260): casa rosata col recinto antracite, case con la scala esterna, villa rosa delle tende a righe,
// bungalow col portico, casa del grigliato, casa nuova col garage, officina grigia, casa della torre di vetro. Attrezzi (o, q) da verdi.js.
import * as THREE from 'three';
import { fr } from './pizzeria.js';
import { VID } from './verdi.js';

export function verdi3(o, q, has) {
  has('GRIGIA', grigia); has('ULIVO', ulivo); has('ULIVO_E', ulivoE); has('ROSA', rosa); has('PINK', villaRosa); has('PINK_O', villaRosaO); has('BUNG', bungalow); has('BOX', box); has('GRATA', grata); has('NUOVA', nuova); has('NUOVA_B', nuovaB); has('OFF', officina); has('TORRE', torre); o.I(); // TORRE_E (la striscia bassa davanti) è compresa nella facciata della torre
}
const dietro = (q, f) => new THREE.Vector3(...q.wp(f, 0, 0, -1)).sub(new THREE.Vector3(...q.wp(f, 0, 0, 0)));
// casa col timpano su strada: facciata a pentagono con le aperture, corpo, timpano dietro, tetto a capanna col cielino a travetti
const timpano = (o, q, f, L, D, He, Hr, m, c, holes, { roof = '#8a5c4a', soff = '#f2efe8', ov = 0.9, beams = '#f2efe8' } = {}) => {
  const { kit } = o, XM = L / 2; q.parete(f, m, c, [[0, 0], [L, 0], [L, He], [XM, Hr], [0, He]], holes); q.corpo(f, 0, L, 0, -D, He, m, c); q.tri(m, c, [q.wp(f, 0, He, -D), q.wp(f, L, He, -D), q.wp(f, XM, Hr, -D)], dietro(q, f), He); kit.base = f.M;
  q.capanna(f, 0, L, XM, He, Hr, ov + 0.1, -D - ov, { c: roof, ov, soff }); kit.base = f.M; if (beams) for (const s of [-1, 1]) for (let k = 1; k < 7; k++) { const x = XM + s * (XM + ov - 0.1) * k / 7, y = Hr - (Hr - He) * k / 7 - 0.1; kit.box('matte', beams, x - 0.06, x + 0.06, y - 0.16, y, 0, ov); }
};

// ---------------------------------------------------------------- 21. casa rosata: veranda vetrata dorata, balcone con la tenda a righe
function grigia(o, q) {
  const { kit } = o, SE = [356.8, 145.6], NE = [354.9, 157.4], SW = [347.6, 144.2], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, C = '#ecd2c0', BR = '#5a4034', GD = '#b8a070';
  timpano(o, q, f, L, D, 6.0, 7.7, 'e_stain', C, [q.hole(2.6, 0.12, 3.8, 2.5), q.hole(8.2, 0.95, 1.2, 1.4), q.hole(10.4, 0.95, 0.8, 1.4), q.hole(2.4, 3.3, 1.1, 2.2), q.hole(5.6, 3.7, 1.1, 1.4), q.hole(8.6, 3.7, 1.2, 1.4)], { roof: '#6a5a50', beams: '#f0e8dc' });
  kit.base = f.M; kit.box('glass', '#55606a', 0.7, 4.5, 0.12, 2.62, -0.2, -0.18); for (let x = 0.7; x <= 4.51; x += 0.63) kit.box('metal', GD, x - 0.04, x + 0.04, 0.12, 2.62, -0.18, -0.12); for (const y of [0.15, 0.9, 2.55]) kit.box('metal', GD, 0.7, 4.5, y, y + 0.06, -0.18, -0.12);
  q.win(8.2, 0.95, 1.2, 1.4, 2, { c: '#6a4a38' }); q.win(10.4, 0.95, 0.8, 1.4, 1, { c: '#6a4a38' }); q.porta(2.4, 3.3, 1.1, 2.2, BR, { n: 2, glass: 0.9, z: -0.24 }); q.aperta(5.6, 3.7, 1.1, 1.4, BR, { fr: '#6a4a38' }); q.aperta(8.6, 3.7, 1.2, 1.4, BR, { fr: '#6a4a38' }); for (const [x, w, y] of [[8.2, 1.2, 0.95], [10.4, 0.8, 0.95], [5.6, 1.1, 3.7], [8.6, 1.2, 3.7]]) q.trim(x, y, w, 1.4, '#f2e4d8', 0.08);
  q.balc(0.9, 3.9, 3.25, 1.1, { rail: '#2a2826', step: 0.12 }); q.su(f); q.tenda(2.4, 2.7, 5.55, 1.15, '#ece4d0', { righe: '#c8b890', smerlo: false }); kit.base = f.M; kit.box('conc', '#bdb2a4', -0.05, L + 0.05, 0, 0.3, -0.02, 0.05); q.pluv(L - 0.1, 6.0, 0.12, '#5a4a40');
  q.muro(fr(SW, SE), 'e_stain', C, [0, D, 0, 6.0], [['roll', 3, 3.7, 1.1, 1.3, BR], ['roll', 6.5, 3.7, 1.1, 1.3, BR], ['roll', 5, 1.0, 1.1, 1.3, BR]]); q.muro(fr(NE, [345.7, 156.0]), 'e_stain', C, [0, D, 0, 6.0], [['roll', 4, 3.7, 1.1, 1.3, BR], ['porta', 7, 0.12, 1.0, 2.2, BR]]);
}

// ---------------------------------------------------------------- 22–23. casa bianca e grigia: grandi portefinestre, pensilina, scala esterna a nord col portico in alto
function ulivo(o, q) {
  const { kit, dot } = o, NW = [370.6, 172.8], SW = [372.2, 162.7], NE = [384.0, 174.9], SE = [385.6, 164.8], f = fr(NW, SW), L = f.len, D = fr(NE, NW).len, H = 6.2, WH = '#f0efeb', GY = '#a8a8a4';
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', WH);
  q.muro(f, 'e_stain', WH, [0, L, 0, H], [['porta', 3.2, 0.1, 2.6, 2.4, '#f4f4f2', { n: 3, glass: 0.95, g: '#4a565e' }], ['porta', 7.4, 0.1, 2.2, 2.4, '#f4f4f2', { n: 2, glass: 0.95, g: '#4a565e' }], ['roll', 2.6, 3.7, 1.6, 1.4, GY, { gap: 0.6, frame: '#f4f4f2' }], ['roll', 7.2, 3.7, 1.3, 1.4, GY]]);
  kit.base = f.M; kit.box('e_stain', '#e8e8e4', -0.3, L + 0.3, 2.72, 2.95, -0.1, 0.85); q.sotto(-0.3, L + 0.3, 2.715, 0, 0.85, '#efefec'); kit.box('e_stain', '#c9c9c6', 0, L, 0, 0.35, -0.02, 0.04);
  q.tegole([NW, NE, SE, SW], H, { c: '#6a5c54', eave: 0.9, pitch: 0.26, soff: '#efeeea', gut: '#5a5a58' }); kit.base = f.M; q.camino(4.5, -5, H + 0.3, H + 1.6, { c: WH });
  const n = fr(NE, NW); q.muro(n, 'e_stain', WH, [0, D, 0, H], [['porta', D - 2.0, 3.2, 1.0, 2.25, '#f4f4f2', { n: 1, glass: 0.7 }], ['roll', 4.5, 3.7, 1.1, 1.3, GY], ['roll', 4.5, 1.0, 1.1, 1.3, GY]]); kit.base = n.M;
  q.scalaF(D - 6.2, D - 2.8, 3.1, 0, 1.15, { pieno: false, rail: '#f4f3ef', land: 0 }); kit.box('conc', '#e6e4de', D - 2.8, D + 0.2, 2.95, 3.1, 0, 1.6); q.sotto(D - 2.8, D + 0.2, 2.94, 0, 1.6, '#eeede8'); q.colonna(D - 0.1, 1.45, 0, 2.95, 0.16, '#f2f1ec'); dot(...q.xy(n, D - 0.1, 1.45), 0.18, 3);
  kit.box('matte', '#f2f1ec', D - 2.8, D + 0.25, 5.4, 5.75, -0.02, 1.75); q.sotto(D - 2.8, D + 0.25, 5.39, 0, 1.75, '#efeee9'); q.colonna(D - 0.1, 1.55, 3.1, 5.4, 0.15, '#f2f1ec'); for (let x = D - 2.7; x < D + 0.2; x += 0.12) q.rod('metal', '#f4f3ef', [x, 3.1, 1.6], [x, 4.05, 1.6], 0.012, 4);
  for (let k = 0; k < 4; k++) q.vaso(D - 2.5 + k * 0.6, 1.3, '#b8603c', 0.16, 3.1);
}
function ulivoE(o, q, b) { q.pareti(b.poly, 5.6, 'e_stain', '#eeeae2', { items: (n) => n > 4 ? [['roll', n / 2, 3.5, 1.0, 1.3, '#9a9a96'], ['roll', n / 2, 0.9, 1.0, 1.3, '#9a9a96']] : [] }); q.tegole(b.poly, 5.6, { c: '#6a5c54', pitch: 0.26, eave: 0.7 }); }

// ---------------------------------------------------------------- 24. casa rosa col timpano: scala esterna in muratura, portale bianco, finestrella
function rosa(o, q) {
  const { kit } = o, SE = [353.1, 167.1], NE = [351.5, 177.7], SW = [342.8, 165.5], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, C = '#efd2c8', WH = '#f6f3ee';
  timpano(o, q, f, L, D, 6.0, 7.6, 'e_stain', C, [q.hole(2.0, 0.95, 1.1, 1.35), q.hole(5.4, 0.12, 0.95, 2.2), q.hole(4.6, 3.2, 1.0, 2.2), q.hole(5.9, 4.2, 0.4, 0.55), q.hole(8.9, 3.7, 1.1, 1.35), q.hole(9.3, 0.95, 1.1, 1.35)], { roof: '#6a5c54', beams: WH });
  kit.base = f.M; q.roll(2.0, 0.95, 1.1, 1.35, '#f0eeea', { gap: 0.55, frame: WH }); q.porta(5.4, 0.12, 0.95, 2.2, WH, { z: -0.25 }); q.porta(4.6, 3.2, 1.0, 2.2, WH, { n: 1, glass: 0.55, z: -0.25 }); q.win(5.9, 4.2, 0.4, 0.55, 1, { c: WH }); q.roll(8.9, 3.7, 1.1, 1.35, '#f0eeea', { gap: 0.4, frame: WH }); q.roll(9.3, 0.95, 1.1, 1.35, '#f0eeea', { gap: 0.45, frame: WH });
  // scala in muratura che sale verso sud fino al pianerottolo davanti alla porta di sopra; sotto, il portale bianco
  for (let k = 0; k < 18; k++) { const x = L - 0.4 - k * 0.27, y = (k + 1) * 3.05 / 18; kit.box('conc', '#e8e2d8', x - 0.27, x, y - 0.04, y, 0, 1.2); kit.box('e_stain', C, x - 0.27, x, 0, y - 0.04, 0, 1.15); }
  kit.box('conc', '#e8e2d8', 3.6, L - 0.4 - 18 * 0.27 + 0.01, 2.9, 3.05, 0, 1.25); kit.box('e_stain', C, 3.6, 4.1, 0, 2.9, 0, 1.15); kit.box('e_stain', WH, 4.7, 6.1, 0, 2.6, 1.0, 1.22); kit.box('dark', '#4a3c34', 5.0, 5.8, 0, 2.3, 1.18, 1.23);
  { const P = [[L - 0.4, 0.95], [L - 0.4 - 18 * 0.27, 4.0], [3.6, 4.0], [3.6, 3.05], [L - 0.4 - 18 * 0.27, 3.05], [L - 0.4, 0]], b = kit.base; q.prisma('e_stain', C, P, 1.05, 1.25); kit.base = b; } kit.box('matte', WH, 3.55, L - 0.4 - 18 * 0.27, 4.0, 4.08, 1.0, 1.3);
  for (let k = 0; k < 5; k++) q.vaso(3.9 + k * 0.5, 0.9, '#a8503a', 0.14, 3.05); q.vaso(L + 0.5, 0.6, '#a8503a', 0.22, 0); q.vaso(6.5, 1.6, '#8a4a34', 0.2, 0);
  q.muro(fr(SW, SE), 'e_stain', C, [0, D, 0, 6.0], [['roll', 3, 3.7, 1.1, 1.3, '#efe9e2'], ['roll', 7, 1.0, 1.1, 1.3, '#efe9e2']]); q.muro(fr(NE, [341.1, 176.0]), 'e_stain', C, [0, D, 0, 6.0], [['roll', 4, 3.7, 1.1, 1.3, '#efe9e2'], ['roll', 4, 1.0, 1.1, 1.3, '#efe9e2']]);
}

// ---------------------------------------------------------------- 25–26. villa rosa: due timpani, tende a righe, scala con la balaustra bianca, patio di cotto, statue
function villaRosa(o, q) {
  const { kit, cyl, ball, dot } = o, SE = [350.0, 186.4], NE = [348.2, 197.5], SW = [339.7, 184.7], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, C = '#f0c8bc', WH = '#f6f2ec', AW = '#ece2cc', AS = '#a88a64';
  timpano(o, q, f, L, D, 6.2, 8.3, 'e_stain', C, [q.hole(2.4, 0.12, 1.2, 2.2), q.hole(5.4, 0.95, 1.2, 1.4), q.hole(8.6, 0.95, 1.2, 1.4), q.hole(2.6, 3.7, 1.2, 1.4), q.hole(5.6, 3.7, 1.1, 1.4), q.hole(8.8, 3.25, 1.2, 2.2)], { roof: '#8a5a48', beams: '#f4e8de' });
  kit.base = f.M; q.su(f); for (const [x, y, w, h] of [[2.4, 0.12, 1.2, 2.2], [5.4, 0.95, 1.2, 1.4], [8.6, 0.95, 1.2, 1.4], [2.6, 3.7, 1.2, 1.4], [5.6, 3.7, 1.1, 1.4], [8.8, 3.25, 1.2, 2.2]]) { kit.box('slats', '#f4efe6', x - w / 2, x + w / 2, y, y + h, -0.18, -0.14); q.trim(x, y, w, h, WH, 0.09); if (y > 0.5) q.tenda(x, w + 0.4, y + h + 0.45, 0.75, AW, { righe: AS, drop: 0.55 }); }
  for (let k = 0; k < 14; k++) kit.box('matte', WH, 3.6 + k * 0.08, 3.65 + k * 0.08, 7.0, 7.12, 0, 0.03); // fregio a dentelli sotto il colmo
  q.balc(7.6, L + 0.3, 3.2, 1.6, { kind: 'white', rail: WH, step: 0.16 }); for (let k = 0; k < 5; k++) q.vaso(7.9 + k * 0.7, 1.3, k % 2 ? '#b8603c' : '#e8e2d8', 0.16, 3.2, ['#5a8a44', '#c23a4c', '#4f7a3a'][k % 3]);
  q.scalaF(L + 3.2, L + 0.3, 3.2, 0.2, 1.3, { pieno: true, c: C, step: '#c87858', rail: WH }); for (let x = L + 0.5; x < L + 3.2; x += 0.22) { const y = (L + 3.2 - x) / 2.9 * 3.2; cyl('matte', WH, x, 1.3, 0.05, 0.05, y, y + 0.75, 6); }
  kit.box('e_flag', '#c87050', -1.5, L + 3.5, 0, 0.06, 0, 4.6); kit.box('conc', '#d88a6a', -1.5, L + 3.5, 0, 0.18, 4.6, 4.75); // patio di cotto
  const statua = (x, z, s = 1) => { kit.box('conc', '#e8e4dc', x - 0.2, x + 0.2, 0, 0.5 * s, z - 0.2, z + 0.2); cyl('matte', '#f2efe8', x, z, 0.14 * s, 0.1 * s, 0.5 * s, 1.15 * s, 8); ball('matte', '#f2efe8', x, 1.25 * s, z, 0.1 * s); ball('matte', '#f2efe8', x, 0.95 * s, z + 0.05, 0.13 * s, 1, 0.9, 0.8); dot(...q.xy(f, x, z), 0.2, 1.2); };
  statua(0.4, 3.6); statua(4.4, 3.9, 0.8); statua(-0.6, 2.2, 0.7); for (const [x, z] of [[1.6, 3.2], [6.2, 3.4]]) { kit.box('matte', '#efe9df', x - 0.35, x + 0.35, 0.42, 0.47, z - 0.35, z + 0.35); cyl('matte', '#2a2a2a', x, z, 0.03, 0.03, 0, 0.42, 6); } // statue, tavolini in ferro
  for (const [x, z] of [[1.2, 2.7], [2.1, 2.6], [5.6, 2.9], [6.8, 2.8]]) { kit.box('matte', '#f4f2ee', x - 0.2, x + 0.2, 0.42, 0.45, z - 0.2, z + 0.2); kit.box('matte', '#f4f2ee', x - 0.2, x + 0.2, 0.45, 0.9, z - 0.22, z - 0.18); }
}
function villaRosaO(o, q, b) { q.pareti(b.poly, 6.0, 'e_stain', '#ecc4b8', { items: (n) => n > 4 ? [['roll', n / 2, 3.6, 1.1, 1.3, '#f2eee6'], ['roll', n / 2, 0.95, 1.1, 1.3, '#f2eee6']] : [] }); q.tegole(b.poly, 6.0, { c: '#8a5a48', pitch: 0.32, eave: 0.8 }); }

// ---------------------------------------------------------------- 27. bungalow crema col portico a colonne, comignolo bianco, rialzato sul prato
function bungalow(o, q, b) {
  const { kit, dot } = o, NW = [371.6, 197.4], SW = [371.1, 187.6], NE = [385.7, 199.7], SE = [387.2, 190.3], f = fr(NW, SW), L = f.len, D = fr(NE, NW).len, H = 4.0, Y0 = 0.9, C = '#f0e2c4', WH = '#f6f2ea';
  q.corpo(f, 0, L, 0, -D, H, 'e_stain', C); q.muro(f, 'e_stain', C, [0, L, 0, H], [['win', 2.0, Y0 + 0.8, 1.3, 1.4, 2, { c: WH }], ['porta', 4.6, Y0 + 0.05, 1.0, 2.3, '#6a4a34'], ['win', 7.5, Y0 + 0.8, 1.6, 1.4, 2, { c: WH }]], { trim: WH, tt: 0.08 });
  kit.base = f.M; kit.box('e_stain', '#e2d0aa', -0.02, L + 0.02, 0, Y0, -0.02, 0.06); for (const x of [2.0, 7.5]) { q.est('lace', x, Y0 + 1.5, -0.262, 1.2, 1.3); }
  const PD = 2.3; kit.box('conc', '#d8ccb4', 3.2, L + 0.2, 0, Y0, 0, PD); kit.box('e_flag', '#cfc4b0', 3.2, L + 0.2, Y0, Y0 + 0.03, 0, PD); for (const x of [3.4, 6.4, L]) { q.colonna(x, PD - 0.25, Y0, H - 0.05, 0.17, '#f2ead8'); dot(...q.xy(f, x, PD - 0.25), 0.2, 3); } kit.box('matte', C, 3.2, L + 0.25, H - 0.3, H, -0.05, PD); q.sotto(3.2, L + 0.25, H - 0.31, 0, PD, '#f4eee2');
  for (let k = 0; k < 5; k++) kit.box('conc', '#e8e0cc', 1.7 + k * 0.05, 3.2, Y0 - (k + 1) * 0.18, Y0 - k * 0.18, PD - 1.5 - k * 0.3, PD - 0.3); for (let x = 3.6; x < L; x += 0.13) q.rod('metal', '#2a2a28', [x, Y0, PD - 0.05], [x, Y0 + 0.9, PD - 0.05], 0.01, 4); q.rod('metal', '#2a2a28', [3.4, Y0 + 0.92, PD - 0.05], [L, Y0 + 0.92, PD - 0.05], 0.02, 5);
  q.tegole(b.poly, H, { c: '#5c5a5a', eave: 1.1, pitch: 0.27, soff: '#f4efe6', gut: '#4a4a48' }); kit.base = f.M; kit.box('e_stain', WH, 1.5, 2.3, H, H + 2.4, -2.8, -2.0); kit.box('conc', '#8a8a86', 1.4, 2.4, H + 2.4, H + 2.55, -2.9, -1.9);
  for (const g of [fr(NE, NW), fr(SE, NE), fr(SW, SE)]) q.muro(g, 'e_stain', C, [0, g.len, 0, H], [['win', g.len * 0.3, Y0 + 0.8, 1.2, 1.3, 2, { c: WH }], ['win', g.len * 0.7, Y0 + 0.8, 1.2, 1.3, 2, { c: WH }]], { trim: WH, tt: 0.08 }); o.I();
}

function box(o, q, b) { q.pareti(b.poly, 2.8, 'e_stain', '#eceae4', {}); q.capp(b.poly, 2.8, { c: '#8a5a48', eave: 0.3, pitch: 0.12 }); }

// ---------------------------------------------------------------- 29. casa bianca col grigliato nel timpano e il balcone bianco curvo
function grata(o, q, b) {
  const { kit } = o, NW = [360.1, 223.7], SW = [361.7, 213.9], f = fr(NW, SW), L = f.len, D = fr(SW, [378.1, 216.5]).len, WH = '#f2f1ec', GY = '#d4d2cc';
  timpano(o, q, f, L, D, 6.0, 7.9, 'e_stain', WH, [q.hole(2.5, 0.95, 1.0, 1.3), q.hole(5.0, 0.95, 1.0, 1.3), q.hole(7.6, 0.12, 1.0, 2.2), q.hole(3.0, 3.2, 1.3, 2.2), q.hole(6.6, 3.2, 1.3, 2.2), q.hole(L / 2, 6.1, 2.4, 1.0)], { roof: '#5c5a58', beams: null, soff: '#ecebe6' });
  kit.base = f.M; for (const x of [2.5, 5.0]) { q.win(x, 0.95, 1.0, 1.3, 2, { c: WH }); q.sbarre(x, 0.95, 1.0, 1.3, '#d8d8d2', -0.05, 6); } q.porta(7.6, 0.12, 1.0, 2.2, '#8a6a4a', { z: -0.25 }); for (const x of [3.0, 6.6]) { q.porta(x, 3.2, 1.3, 2.2, WH, { n: 2, glass: 0.92, g: '#55626a', z: -0.25 }); kit.box('slats', GY, x - 0.65, x + 0.65, 4.7, 5.4, -0.2, -0.16); }
  kit.box('dark', '#4a4844', L / 2 - 1.2, L / 2 + 1.2, 6.1, 7.1, -1.2, -1.1); q.vt('vent', L / 2, 6.6, -0.05, 2.4, 1.0);
  q.balc(1.6, 8.0, 3.15, 1.25, { kind: 'white', rail: '#f4f4f0', step: 0.13 }); q.ac(L - 0.8, 3.9, 0.02);
  q.pareti(b.poly, 6.0, 'e_stain', WH, { skip: [NW, SW], items: (n) => n > 4 ? [['roll', n * 0.3, 3.6, 1.1, 1.3, GY], ['roll', n * 0.7, 3.6, 1.1, 1.3, GY], ['win', n / 2, 0.95, 0.9, 1.2, 1, { c: WH }]] : [] });
}

// ---------------------------------------------------------------- 30. casa nuova bianca: ala bassa a sud, blocco a due piani col portone sezionale grigio
function nuova(o, q) {
  const { kit } = o, SE = [347.9, 219.7], NE = [346.0, 231.1], SW = [331.6, 217.0], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, WH = '#f4f4f2', GY = '#8f9294', DK = '#3c3e40';
  q.corpo(f, 0, 5.6, 0, -D, 3.3, 'e_stain', WH, 1.3); q.corpo(f, 5.6, L, 0, -D, 6.4, 'e_stain', WH); q.corpo(f, 0, 5.6, -3.6, -D, 6.4, 'e_stain', WH);
  q.muro(f, 'e_stain', WH, [0, 5.6, 0, 3.3], [['roll', 1.4, 0.9, 1.0, 1.4, GY], ['buio', 3.8, 0, 1.4, 2.5, '#2c2c2c', -1.2]], { uv: [14, 7] }); kit.base = f.M; q.porta(3.8, 0.02, 0.95, 2.3, DK, { z: -1.15 }); kit.box('e_stain', WH, -0.05, 5.6, 3.3, 3.55, -0.1, 0.12);
  q.muro(fr(q.xy(f, 0, -3.6), q.xy(f, 5.6, -3.6)), 'e_stain', WH, [0, 5.6, 3.3, 6.4], [['roll', 1.6, 4.0, 1.2, 1.4, GY], ['roll', 4.2, 4.0, 1.2, 1.4, GY]]);
  q.muro(f, 'e_stain', WH, [5.6, L, 0, 6.4], [['roll', 6.6, 0.9, 0.9, 1.4, GY], ['buio', 9.2, 0, 3.0, 2.4, '#c4c6c6', -0.15], ['roll', 6.8, 4.0, 1.2, 1.4, GY], ['roll', 10.2, 4.0, 1.2, 1.4, GY]]);
  kit.base = f.M; for (let k = 1; k < 6; k++) kit.box('dark', '#9a9c9c', 7.7, 10.7, k * 0.4 - 0.01, k * 0.4 + 0.01, -0.15, -0.14); for (const [x, y] of [[8.0, 3.0], [L - 0.4, 3.0], [6.0, 5.9]]) kit.disk('dark', '#1a1a1a', x, y, 0.06, 0, 0.03, 8);
  kit.box('metal', DK, 5.55, L + 0.05, 6.4, 6.55, -0.08, 0.06); kit.box('metal', DK, -0.05, 5.6, 6.4, 6.55, -3.68, -3.54); kit.box('metal', DK, -0.05, 5.6, 3.55, 3.62, -3.6, 0.12); for (const x of [-0.05, L - 0.02]) kit.box('metal', DK, x, x + 0.07, 6.4, 6.55, -D, 0.06);
  kit.box('metal', DK, -0.05, L + 0.05, 6.4, 6.55, -D - 0.06, -D + 0.08); kit.box('conc', '#4a4a48', 0.1, L - 0.1, 6.38, 6.42, -D + 0.1, -0.1); kit.box('conc', '#5a5a58', 0, 5.6, 3.32, 3.36, -3.6, 0);
  const NW = [329.7, 228.4], s = fr(SW, SE), n = fr(NE, NW), w = fr(NW, SW); q.muro(s, 'e_stain', WH, [0, D - 3.6, 0, 6.4], [['roll', 4, 4.0, 1.2, 1.4, GY], ['roll', 9, 4.0, 1.2, 1.4, GY], ['roll', 6, 0.9, 1.2, 1.4, GY]]); q.muro(s, 'e_stain', WH, [D - 3.6, D, 0, 3.3], [['roll', D - 1.8, 0.9, 1.0, 1.4, GY]]);
  q.muro(n, 'e_stain', WH, [0, n.len, 0, 6.4], [['roll', 4, 4.0, 1.2, 1.4, GY], ['roll', 10, 4.0, 1.2, 1.4, GY], ['roll', 7, 0.9, 1.0, 1.4, GY]]); q.muro(w, 'e_stain', WH, [0, w.len, 0, 6.4], [['roll', w.len / 2, 4.0, 1.2, 1.4, GY]]); o.I();
}
function nuovaB(o, q, b) { q.pareti(b.poly, 3.4, 'e_stain', '#f2f2f0', { items: (n) => n > 4 ? [['roll', n / 2, 0.9, 1.2, 1.4, '#8f9294']] : [] }); o.poly('conc', '#5a5a58', b.poly, 3.42, 4); }

// ---------------------------------------------------------------- 31. officina grigia: portone in ferro a riquadri, vetrate opaline, copertura piana
function officina(o, q, b) {
  const { kit } = o, SE = [343.3, 232.8], NE = [341.6, 244.0], f = fr(SE, NE), L = f.len, H = 4.4, GY = '#8c9294', DK = '#3a3d40';
  q.muro(f, 'e_stain', GY, [0, L, 0, H], [['buio', 2.0, 1.0, 2.6, 2.4, '#c8d0cc', -0.12], ['buio', 6.0, 0, 3.8, 3.4, '#9aa0a2', -0.12], ['buio', 10.0, 1.0, 2.2, 2.4, '#9ab0a4', -0.12]]);
  kit.base = f.M; for (const [x, w] of [[2.0, 2.6], [10.0, 2.2]]) { kit.box('glass', x < 5 ? '#c8d0cc' : '#a4bcae', x - w / 2, x + w / 2, 1.0, 3.4, -0.16, -0.14); for (const a of [x - w / 2, x + w / 2]) kit.box('metal', '#d8dcdc', a - 0.04, a + 0.04, 1.0, 3.4, -0.14, -0.08); for (const y of [1.0, 3.4]) kit.box('metal', '#d8dcdc', x - w / 2, x + w / 2, y - 0.04, y + 0.04, -0.14, -0.08); }
  kit.box('metal', '#a8adb0', 4.1, 7.9, 0, 3.4, -0.18, -0.15); for (let x = 4.1; x <= 7.91; x += 0.38) kit.box('metal', '#6a6e72', x - 0.02, x + 0.02, 0, 3.4, -0.15, -0.12); for (let y = 0.4; y < 3.4; y += 0.42) kit.box('metal', '#6a6e72', 4.1, 7.9, y - 0.02, y + 0.02, -0.15, -0.12); kit.box('metal', '#4a4e52', 5.96, 6.04, 0, 3.4, -0.12, -0.1); q.vt('mail', 5.2, 1.6, -0.1, 0.32, 0.24);
  kit.box('e_stain', '#6c7072', -0.02, L + 0.02, 0, 0.6, -0.02, 0.05); kit.box('metal', DK, -0.2, L + 0.2, H - 0.5, H + 0.05, -0.02, 0.35); q.sotto(-0.2, L + 0.2, H - 0.51, 0, 0.35, '#5a5e60');
  q.pareti(b.poly, H, 'e_stain', '#9a9fa0', { skip: [SE, NE] }); o.poly('conc', '#55575a', b.poly, H + 0.02, 4);
}

// ---------------------------------------------------------------- 32–33. casa della torre di vetro: nastro di finestre fra pilastri di mattoni, pensilina di coppi, oculi nel timpano
function torre(o, q, b) {
  const { kit, cyl, dot } = o, SE = [341.9, 244.1], NE = [339.4, 259.3], SW = [322.3, 241.1], f = fr(SE, NE), L = f.len, D = fr(SW, SE).len, He = 6.6, Hr = 8.6, XM = L * 0.45, GG = '#c6c6b2', PE = '#ecc8a8', BK = '#c06a4c';
  q.corpo(f, 0, L, 0, -D, He, 'e_stain', GG); q.parete(f, 'e_stain', GG, [[0, 0], [L, 0], [L, 3.4], [0, 3.4]], [q.hole(5.2, 0.15, 1.0, 2.3), q.hole(8.0, 0.9, 1.5, 1.5), q.hole(2.2, 0.9, 1.1, 1.4), q.hole(11.4, 0.9, 1.1, 1.4)]);
  kit.base = f.M; q.porta(5.2, 0.15, 1.0, 2.3, '#f2efe8', { n: 1, z: -0.25 }); for (const x of [8.0]) { q.win(x, 0.9, 1.5, 1.5, 3, { c: '#e8e6e0' }); for (let k = 1; k < 4; k++) kit.box('metal', '#3a3836', x - 0.75, x + 0.75, 0.9 + k * 0.37, 0.92 + k * 0.37, -0.02, 0.0); } q.win(2.2, 0.9, 1.1, 1.4, 2, { c: '#e8e6e0' }); q.win(11.4, 0.9, 1.1, 1.4, 2, { c: '#e8e6e0' }); q.vt('plaque', 5.2, 2.75, 0.01, 0.4, 0.22); kit.box('e_stain', '#8a8a7a', -0.02, L + 0.02, 0, 0.4, -0.02, 0.05);
  // pensilina di coppi fra i piani
  q.quad('roof', '#a4604a', [q.wp(f, -0.3, 3.35, 1.1), q.wp(f, L + 0.3, 3.35, 1.1), q.wp(f, L + 0.3, 3.85, 0), q.wp(f, -0.3, 3.85, 0)]); kit.base = f.M; q.sotto(-0.3, L + 0.3, 3.34, 0, 1.1, '#7a5a44'); for (let x = 0; x < L; x += 0.9) kit.box('matte', '#6a4a34', x - 0.05, x + 0.05, 3.2, 3.36, 0, 1.05);
  // primo piano: nastro di finestre con le tende fra pilastri di mattoni
  for (const x of [0.25, L * 0.5, L - 0.25]) kit.box('e_brick', BK, x - 0.28, x + 0.28, 3.85, He, -0.3, 0.08); kit.box('glass', '#6a7680', 0.5, L - 0.5, 4.1, 5.9, -0.22, -0.2); for (let x = 0.55; x < L - 0.4; x += 1.2) { kit.box('matte', '#e8e4dc', x - 0.03, x + 0.03, 4.1, 5.9, -0.2, -0.15); } for (const y of [4.05, 5.9]) kit.box('matte', '#e8e4dc', 0.5, L - 0.5, y - 0.03, y + 0.05, -0.2, -0.12); q.est('lace', L * 0.25, 5.0, -0.195, L * 0.45, 1.7); q.est('lace', L * 0.75, 5.0, -0.195, L * 0.45, 1.7);
  kit.box('e_stain', GG, 0, L, 3.85, 4.05, -0.3, 0.02); kit.box('e_stain', GG, 0, L, 5.92, He, -0.3, 0.02);
  // timpano color pesca con gli oculi, tetto a capanna verso la via
  q.parete(f, 'e_stain', PE, [[0, He], [L, He], [XM, Hr + 0.8]], [q.tondo(XM - 1.6, He + 0.9, 0.16), q.tondo(XM + 1.6, He + 0.9, 0.16)]); q.tri('e_stain', PE, [q.wp(f, 0, He, -D), q.wp(f, L, He, -D), q.wp(f, XM, Hr + 0.8, -D)], dietro(q, f), He); kit.base = f.M; q.capanna(f, 0, L, XM, He, Hr + 0.8, 0.8, -D - 0.6, { c: '#8a5a48', ov: 0.7, soff: '#f0e6da' }); kit.base = f.M; q.rod('metal', '#6a6a68', [XM + 2.6, Hr, -0.5], [XM + 2.6, Hr + 2.3, -0.5], 0.08, 8);
  // torre cilindrica di vetro con la scala a chiocciola (a nord, sul fronte)
  { const cx = L - 2.3, cz = 1.95, R = 1.75, HT = 7.2; kit.base = f.M; const g = new THREE.CylinderGeometry(R, R, HT - 0.4, 28, 1, true, -Math.PI * 0.9, Math.PI * 1.8); g.translate(cx, (HT - 0.4) / 2 + 0.3, cz); kit.add('z_glass', g, '#b8ccd2'); cyl('metal', '#e8e8e4', cx, cz, R + 0.25, R + 0.25, HT - 0.1, HT + 0.12, 28); cyl('conc', '#c8c4b8', cx, cz, R + 0.1, R + 0.1, 0, 0.3, 28);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; q.rod('metal', '#e8e8e4', [cx + Math.cos(a) * R, 0.3, cz + Math.sin(a) * R], [cx + Math.cos(a) * R, HT, cz + Math.sin(a) * R], 0.03, 5); } for (const y of [2.2, 4.6]) { const t = new THREE.TorusGeometry(R, 0.03, 4, 28); t.rotateX(Math.PI / 2); t.translate(cx, y, cz); kit.add('metal', t, '#e8e8e4'); }
    cyl('metal', '#e8e8e4', cx, cz, 0.08, 0.08, 0, HT, 8); for (let k = 0; k < 30; k++) { const a = k * 0.42, y = 0.3 + k * 0.21, b = kit.base; kit.base = f.M.clone().multiply(new THREE.Matrix4().makeTranslation(cx, y, cz)).multiply(new THREE.Matrix4().makeRotationY(-a)); kit.box('conc', '#f2f2ee', 0, R - 0.15, -0.03, 0.03, -0.22, 0.22); kit.base = b; } dot(...q.xy(f, cx, cz), R, HT); }
  kit.base = f.M; q.muro(fr(SW, SE), 'e_stain', GG, [0, D, 0, He], [['win', 4, 4.2, 1.0, 1.3, 2, { c: '#e8e6e0' }], ['win', 12, 4.2, 1.0, 1.3, 2, { c: '#e8e6e0' }], ['win', 8, 1.0, 1.0, 1.3, 2, { c: '#e8e6e0' }]]);
}
