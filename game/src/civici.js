// Municipio (con il Monumento ai Caduti davanti) e polo scolastico del centro (scuole Battisti e Alberti),
// ricostruiti sulle impronte OSM a partire dalle foto di riferimento fornite dall'utente.
import * as THREE from 'three';
import { DETAILED, SPEC_H, TILE, Kit, W, palazzo, makeCtx, makeMats, mulberry, railing, archBay, boxPolyRot, edgesOf, facadeFrame, obb, hipRoof, flatCap, windowAt, statue, mansardRoof } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { scuolaSkip } from './scuola.js';
import { BAR_STRIP, buildBar, barSignPlane } from './barpiazza.js';
import { buildPasticceria } from './pasticceria.js';
import { buildStradina } from './stradina.js';
import { buildDante, danteWestEdge } from './dante.js';
import { buildDanteSud } from './dantesud.js';
import { buildDanteNord } from './dantenord.js';
import { buildFarmacia } from './farmacia.js';
import { buildCapitello } from './capitello.js';
import { buildBarina } from './barina.js';
import { buildBarinaCentro } from './barinacentro.js';
import { buildBarinaMargine } from './barinamargine.js';
import { buildTitoLivioA } from './titolivioA.js';
import { buildTitoLivioB } from './titolivioB.js';
import { buildMarconi } from './marconi.js';
import { buildNichele } from './nichele.js';
import { buildFornaci } from './fornaci.js';
import { buildRomaNord } from './romanord.js';
import { buildRomaSud } from './romasud.js';
import { buildCasaMarconi } from './casamarconi.js';
import { buildScottiPerimeter } from './scotti.js';
import { buildMarconiSud } from './marconisud.js';

const MUNICIPIO = 367669804;
const MUN_ANNEX = [367671857, 367670718]; // corpi bassi sul retro
const PALLADIO = 367673671, BAR_BODY = 367671711; // teatro e corpo basso vetrato del bar davanti
const TABACCHI = 367671103; // tabaccheria-cartoleria col portico (via Monte Grappa, angolo Piazza Umberto I)
const ASILO = 367670444, ASILO_TOWER = 367674636, ASILO_BACK = [367674209, 367674901]; // scuola materna parrocchiale (piazza Mons. Nichele)

// ---------------------------------------------------------------- polo scolastico
const YELLOW = '#e9d48e', GREEN = '#c9db9c', CREAM = '#efe7cf', ROOF = '#9a5c44';
const yg = (h, extra = {}) => ({ h, floors: 2, wall: YELLOW, top: GREEN, trim: '#f4eedb', shutter: '#e6e2d6', shutterType: 'roller', roof: 'hip', roofCol: ROOF, eave: 0.7, pitch: 0.25, chimneys: 0, winW: 1.4, winH: 1.5, spacing: 3.0, ...extra });
const cream = (h, extra = {}) => ({ h, floors: 2, wall: CREAM, trim: '#f8f4e8', shutter: null, frame: '#d4d6d4', roof: 'hip', roofCol: ROOF, eave: 0.7, pitch: 0.26, chimneys: 0, winW: 2.3, winH: 1.55, spacing: 3.1, ...extra });

const SCHOOL_SPECS = {
  // scuola Battisti (primaria): ala ovest celeste col murales sulla testata sud (passaggio.js), resto crema, tapparelle, tetto a padiglione
  367670570: { skipEdge: scuolaSkip, h: 8.3, floors: 2, wall: '#efe6c4', trim: '#eef1f2',
    wallOf: (e) => (Math.hypot(e.mid[0] + 177.6, e.mid[1] + 54.3) < 1 ? '#e8d481' : e.mid[0] < -186 && e.mid[1] > -56.8 ? '#b9cfe2' : e.mid[0] < -200 ? '#f1ead6' : undefined), skipWin: (e) => e.mid[1] > -42 && e.mid[0] < -188, shutter: '#ebe6da', shutterType: 'roller', roof: 'hip', roofCol: ROOF, eave: 0.8, pitch: 0.28, chimneys: 0, winW: 1.5, winH: 1.55, spacing: 3.0, plinth: '#b8ab8e', mainDir: [-0.15, -0.99],
    roofParts: [
      [[-200.2, 39.6], [-188.5, 41.6], [-190.8, 58.6], [-202.9, 56.5]],
      [[-202.2, 56.6], [-178.5, 59.7], [-175.5, 69.5], [-203.4, 65.8]],
      [[-191.9, 66.0], [-181.4, 67.8], [-182.4, 73.6], [-192.5, 72.0]],
    ],
    decorate: plate('SCUOLA PRIMARIA') },
  367673523: yg(7.4, { wall: '#dcd48e', top: null, roof: 'gable', gableCol: '#cdcf86', pitch: 0.3, eave: 0.45, spacing: 4.2 }), // palestra; il corpo basso (367674442) è in scuola.js
  // scuola Alberti (secondaria di primo grado): corpo crema con finestre larghe (foto 4, sullo sfondo)
  367670462: cream(8.6, { roofParts: [
    [[-242.6, 86.9], [-227.0, 90.1], [-229.2, 104.0], [-245.5, 104.8]],
    [[-229.2, 104.0], [-203.1, 108.5], [-205.0, 117.5], [-229.5, 114.8]],
    [[-218.8, 116.8], [-205.0, 117.5], [-207.7, 139.4], [-221.7, 137.2]],
  ] }),
  367669922: cream(8.6, { roofParts: [[[-246.7, 106.0], [-235.5, 108.0], [-233.8, 142.9], [-251.2, 139.9]]] }),
  // palestra e corpi gialli e verdi lungo il cortile rosso (foto 4, a sinistra)
  367675965: yg(8.5, { winW: 1.6, spacing: 2.8, mainDir: [0.99, 0.15] }),
  367674685: yg(9.0, { mainDir: [0.99, 0.15] }),
  367674248: { h: 3.9, floors: 1, wall: '#eebf68', trim: '#f3efe4', shutter: '#e8e6e0', shutterType: 'roller', closed: 0.6, winW: 1.1, winH: 1.3, spacing: 3.4, plinth: '#c9ccca', roof: 'gable', roofCol: '#c3c8ca', gableCol: '#dfe3e4', eave: 0.35, pitch: 0.34, chimneys: 0, door: '#4a4e52', mainDir: [0.15, -0.99], roofParts: [[[-245.6, 52.6], [-230.9, 55.1], [-233.9, 72.6], [-248.5, 70]]], decorate: lowOffice },
  // atrio bianco con il timpano, in fondo al cortile (foto 4, al centro)
  367673725: { h: 10.2, floors: 2, groundH: 4.4, wall: '#c3dae8', trim: '#ffffff', shutter: null, frame: '#6a6e72', roof: 'gable', roofCol: '#a9adae', eave: 0.4, pitch: 0.6, chimneys: 0, winW: 0.7, winH: 2.6, spacing: 1.5, downpipes: false, mainDir: [0.15, -0.99], decorate: schoolEntrance },
  367670630: { h: 9.2, floors: 2, wall: '#c3dae8', trim: '#ffffff', shutter: null, frame: '#6a6e72', roof: 'flat', winW: 0.7, winH: 2.4, spacing: 1.5, downpipes: false },
};
const ANNEX_SPEC = { h: 7, floors: 2, groundH: 3.6, wall: '#f1efe9', trim: '#f7f5f0', shutter: null, frame: '#4b5a4f', roof: 'hip', roofCol: ROOF, eave: 0.5, pitch: 0.3, chimneys: 0, winW: 1.0, winH: 1.6, spacing: 2.6 };

for (const id of [MUNICIPIO, TABACCHI, PALLADIO, BAR_BODY, BAR_STRIP, ...MUN_ANNEX, ...Object.keys(SCHOOL_SPECS).map(Number)]) DETAILED.add(id);
SPEC_H.set(MUNICIPIO, 9.6);
SPEC_H.set(TABACCHI, 7.4);
SPEC_H.set(PALLADIO, 18.7);
for (const id of [ASILO, ASILO_TOWER, ...ASILO_BACK]) DETAILED.add(id);
SPEC_H.set(ASILO, 7.8); SPEC_H.set(ASILO_TOWER, 10.4); for (const id of ASILO_BACK) SPEC_H.set(id, 7);
for (const id of MUN_ANNEX) SPEC_H.set(id, ANNEX_SPEC.h);
for (const [id, s] of Object.entries(SCHOOL_SPECS)) SPEC_H.set(Number(id), s.h);

// OSM mette il municipio (e i corpi sul retro) circa 7 m troppo a nord rispetto a via Roma e alle case di fronte:
// sul satellite il giardino col monumento arriva al marciapiede. Si sposta il municipio verso la strada e si allunga
// il parcheggio dietro, che lo segue.
const MUN_SHIFT = 7, GARDEN = 21.5; // GARDEN: profondità del giardino davanti alla facciata, fino al marciapiede
export function prepareMunicipio(map) {
  const ids = new Set([MUNICIPIO, ...MUN_ANNEX]);
  for (const b of map.buildings) if (ids.has(b.id)) b.poly = b.poly.map(([x, y]) => [x, y - MUN_SHIFT]);
  const pk = map.areas.find((a) => a.k === 'parking' && a.poly.some(([x, y]) => Math.hypot(x + 237.2, y + 19.0) < 0.3));
  if (pk) pk.poly = pk.poly.map(([x, y]) => (y < -13 ? [x, y - MUN_SHIFT] : [x, y]));
  // il palazzo giallo a ovest ha il fronte allineato alla facciata del municipio (satellite): in OSM sta ~8 m più a nord
  const WEST_BD = 367671901, WEST_SHIFT = 8;
  const wb = map.buildings.find((b) => b.id === WEST_BD);
  if (wb) wb.poly = wb.poly.map(([x, y]) => [x, y - WEST_SHIFT]);
  // la piazzetta che lo contorna segue la rientranza; a nord il lastricato occupa il posto lasciato libero
  const pz = map.areas.find((a) => a.k === 'plaza' && a.poly.some(([x, y]) => Math.hypot(x + 240.9, y + 6.9) < 0.3));
  if (pz) pz.poly = pz.poly.map(([x, y]) => {
    if (Math.hypot(x + 240.9, y + 6.9) < 0.3) return [-238.6, -15.6];
    if (Math.hypot(x + 255.9, y + 9.4) < 0.3 || Math.hypot(x + 250.1, y + 37.3) < 0.3 || Math.hypot(x + 255.9, y + 38.7) < 0.3) return [x, y - WEST_SHIFT];
    return [x, y];
  });
}

// ---------------------------------------------------------------- scritte
const texCache = new Map();
function textTex(text, { bg = null, fg = '#222', w = 1024, h = 128, font = 'bold 84px Georgia', spacing = 0 } = {}) {
  const key = [text, bg, fg, w, h, font, spacing].join('|');
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
  g.fillText(text, w / 2, h / 2 + 4, w - 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
function label(scene, F, x, y, z, w, h, text, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: textTex(text, o), transparent: !o.bg, alphaTest: o.bg ? 0 : 0.3, roughness: 0.7 }));
  m.matrixAutoUpdate = false;
  m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
  scene.add(m);
}

// targa accanto alla porta (decorate di palazzo)
function plate(text) {
  return (kit, d) => {
    const { L, ctx, F } = d;
    const x = Math.min(L - 1.6, L / 2 + 2.4);
    kit.box('matte', '#2d4a6e', x - 1.2, x + 1.2, 2.3, 2.85, 0, 0.05);
    ctx.labels.push([F, x, 2.575, 0.06, 2.3, 0.5, text, { bg: '#2d4a6e', fg: '#f4f2ea', font: 'bold 72px Arial', w: 1024, h: 160 }]);
  };
}

// uffici bassi giallo arancio davanti alla palestra: timpano in lamiera grecata, pensilina, gradini e rampa coi corrimano
function lowOffice(kit, d) {
  const { L, F, ctx } = d, c = L / 2, rise = c * 0.34, AL = '#aeb4b7';
  for (let x = 0.12; x < L; x += 0.24) kit.box('metal', '#c9ced0', x - 0.03, x + 0.03, 3.9, 3.9 + rise * (1 - Math.abs(x - c) / c), 0.005, 0.04);
  kit.box('matte', '#eceeee', -0.3, L + 0.3, 3.78, 3.95, 0, 0.12);
  kit.box('matte', '#e6e4de', c - 1.6, c + 1.6, 2.75, 2.87, 0, 1.2);
  for (let k = 0; k < 4; k++) kit.box('matte', '#dcd8ce', c - 1.3, c + 1.3, 0, 0.6 - k * 0.15, 0, 1.2 + k * 0.32);
  kit.box('matte', '#cfcbc0', c + 1.3, L - 0.4, 0, 0.42, 0, 1.3);
  for (const x of [c - 1.3, c + 1.3]) { for (const z of [0.15, 1.15]) kit.box('metal', AL, x - 0.02, x + 0.02, 0, 1.55, z - 0.02, z + 0.02); kit.box('metal', AL, x - 0.025, x + 0.025, 1.5, 1.55, 0.1, 1.2); }
  for (const y of [0.9, 1.35]) kit.box('metal', AL, c + 1.3, L - 0.4, y, y + 0.04, 1.26, 1.3);
  for (let x = c + 1.3; x < L - 0.3; x += 1.4) kit.box('metal', AL, x - 0.02, x + 0.02, 0.3, 1.38, 1.26, 1.3);
  ctx.labels.push([F, c - 2.5, 2.35, 0.06, 1.3, 0.42, 'UFFICI', { bg: '#5d6468', fg: '#f2f2ec', font: 'bold 72px Arial', w: 512, h: 160 }]);
}

// atrio della scuola media: pensilina sull'ingresso, pennoni, targa
function schoolEntrance(kit, d) {
  const { L, F, ctx } = d;
  const c = L / 2;
  kit.box('matte', '#eef0ee', c - 2.2, c + 2.2, 3.0, 3.25, 0, 2.2); // pensilina
  for (const px of [c - 2.0, c + 2.0]) kit.box('metal', '#8a9096', px - 0.05, px + 0.05, 0, 3.0, 2.0, 2.1);
  kit.box('glass', '#26303a', c - 1.3, c + 1.3, 0, 2.7, 0, 0.06);
  kit.box('matte', '#6a6e72', c - 0.04, c + 0.04, 0, 2.7, 0.06, 0.09);
  // pennoni con tricolore e bandiera europea
  for (const [i, px] of [c - 3.4, c + 3.4].entries()) {
    kit.box('metal', '#d8dcdc', px - 0.04, px + 0.04, 0, 9.5, 2.6, 2.68);
    if (i === 0) ['#2f8a3a', '#f2f2ee', '#c0303a'].forEach((col, j) => kit.box('matte', col, px + 0.05 + j * 0.4, px + 0.45 + j * 0.4, 8.2, 9.0, 2.63, 2.65));
    else kit.box('matte', '#2a4a9a', px + 0.05, px + 1.25, 8.2, 9.0, 2.63, 2.65);
  }
  ctx.labels.push([F, c, 3.55, 0.1, 4.2, 0.5, 'SCUOLA SECONDARIA DI PRIMO GRADO', { bg: null, fg: '#3a4048', font: 'bold 60px Arial', w: 1536, h: 128 }]);
}

// ---------------------------------------------------------------- municipio
const MW = '#f2f0ea', MTRIM = '#e4e0d6', MFRAME = '#4b5a4f', MGLASS = '#1d2428', MPLINTH = '#cfcabd';

// finestra con arco a tutto sesto e cornice in rilievo (assi della facciata)
function archWindow(kit, x, y, w, h) {
  const r = w / 2, ys = y + h - r;
  kit.box('glass', MGLASS, x - r, x + r, y, ys, 0, 0.04);
  kit.halfDisk('glass', MGLASS, x, ys, r, 0, 0.04);
  kit.box('matte', MFRAME, x - 0.035, x + 0.035, y, y + h, 0.04, 0.07);
  kit.box('matte', MFRAME, x - r, x + r, ys - 0.03, ys + 0.03, 0.04, 0.07);
  kit.box('matte', MFRAME, x - r, x + r, y + (ys - y) * 0.45, y + (ys - y) * 0.45 + 0.05, 0.04, 0.07);
  kit.box('matte', MTRIM, x - r - 0.16, x - r, y - 0.05, ys, 0, 0.08);
  kit.box('matte', MTRIM, x + r, x + r + 0.16, y - 0.05, ys, 0, 0.08);
  kit.arc('matte', MTRIM, x, ys, r + 0.08, 0.08, 0.04, Math.PI, 4, 16);
  kit.box('matte', MTRIM, x - 0.12, x + 0.12, ys + r - 0.02, ys + r + 0.26, 0, 0.12); // chiave
  kit.box('matte', MTRIM, x - r - 0.24, x + r + 0.24, y - 0.14, y, 0, 0.16); // davanzale
}

function municipio(kit, ctx, bd, scene, world) {
  const poly = bd.poly.map(W);
  const edges = edgesOf(poly);
  const H = 9.6, G = 4.7; // gronda, piano terra
  // facciata principale: il lato lungo rivolto a sud, verso via Roma
  let front = null;
  for (const e of edges) if (e.len > 15 && (!front || e.N[1] > front.N[1])) front = e;
  let Ff = null;
  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N);
    kit.base = F.M;
    const L = F.len;
    kit.box('plaster', MW, 0, L, 0, H, -0.3, 0);
    kit.box('matte', MPLINTH, 0, L, 0, 0.6, 0, 0.06);
    kit.box('matte', MTRIM, -0.05, L + 0.05, H - 0.4, H, 0, 0.32); // cornicione
    kit.box('matte', MTRIM, -0.05, L + 0.05, H - 0.55, H - 0.4, 0, 0.14);
    kit.box('matte', MTRIM, 0, L, G - 0.12, G + 0.1, 0, 0.1);      // marcapiano
    if (L > 4) for (const px of [0, L - 0.7]) kit.box('matte', '#f7f6f2', px, px + 0.7, 0.6, H - 0.55, 0, 0.07); // lesene d'angolo
    if (e === front) { Ff = F; continue; }
    if (ctx.isBlind(e, bd) || L < 3) continue;
    const n = Math.max(1, Math.floor((L - 1.4) / 3.6));
    const m0 = (L - (n - 1) * 3.6) / 2;
    for (let i = 0; i < n; i++) {
      archWindow(kit, m0 + i * 3.6, 1.0, 1.15, 2.4);
      archWindow(kit, m0 + i * 3.6, G + 0.75, 1.15, 2.5);
    }
  }
  // --- facciata principale (foto): ali con due finestre, avancorpo centrale con balcone e attico
  kit.base = Ff.M;
  const L = Ff.len, c = L / 2;
  const a0 = c - 3.5, a1 = c + 3.5;              // avancorpo
  kit.box('plaster', MW, a0, a1, 0, H, 0, 0.35);
  kit.box('matte', MPLINTH, a0 - 0.02, a1 + 0.02, 0, 0.6, 0.3, 0.42);
  kit.box('matte', MTRIM, a0 - 0.1, a1 + 0.1, H - 0.4, H, 0.3, 0.68);
  kit.box('matte', MTRIM, a0, a1, G - 0.12, G + 0.1, 0.3, 0.46);
  for (const px of [a0, a1 - 0.6]) kit.box('matte', '#f7f6f2', px, px + 0.6, 0.6, H - 0.4, 0.35, 0.43);
  // attico con la scritta e il fastigio
  kit.box('plaster', MW, a0 + 0.2, a1 - 0.2, H, H + 1.5, 0.05, 0.4);
  kit.box('matte', MTRIM, a0 + 0.1, a1 - 0.1, H + 1.5, H + 1.68, 0, 0.5);
  {
    const pts = [[-1.3, 0]]; // fastigio curvo con lo stemma
    for (let i = 0; i <= 10; i++) { const t = Math.PI * (1 - i / 10); pts.push([Math.cos(t) * 1.3, Math.sin(t) * 0.75]); }
    pts.push([1.3, 0]);
    kit.prism('matte', '#dcd8ce', pts.map(([x, y]) => [c + x, H + 1.68 + y]), 0.1, 0.4);
    kit.disk('matte', '#b7ad98', c, H + 2.05, 0.3, 0.4, 0.48);
  }
  const wing = (x0, x1) => { const w = x1 - x0; return [x0 + w * 0.3, x0 + w * 0.72]; };
  for (const x of [...wing(0.7, a0), ...wing(a1, L - 0.7)]) {
    archWindow(kit, x, 1.0, 1.15, 2.4);
    archWindow(kit, x, G + 0.75, 1.15, 2.5);
  }
  // avancorpo: porta al centro, finestre ai lati; sopra una trifora con il balcone
  for (const x of [c - 2.2, c + 2.2]) {
    kit.base = Ff.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.35));
    archWindow(kit, x, 1.0, 1.15, 2.4);
    archWindow(kit, x, G + 0.75, 1.15, 2.5);
  }
  kit.base = Ff.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.35));
  // portone con sopraluce
  kit.box('matte', '#3b3228', c - 0.85, c + 0.85, 0.45, 3.1, -0.05, 0.03);
  kit.box('glass', MGLASS, c - 0.6, c + 0.6, 1.3, 2.8, 0.03, 0.05);
  kit.halfDisk('glass', MGLASS, c, 3.15, 0.85, -0.05, 0.03);
  kit.arc('matte', MTRIM, c, 3.15, 1.0, 0.12, 0.05, Math.PI, 4, 18);
  for (const sx of [-1, 1]) kit.box('matte', MTRIM, c + sx * 0.85 - 0.12, c + sx * 0.85 + 0.12, 0.45, 3.15, 0, 0.1);
  // targhe ai lati del portone
  for (const sx of [-1, 1]) { kit.box('matte', '#8a8d8a', c + sx * 1.35 - 0.3, c + sx * 1.35 + 0.3, 1.7, 2.1, 0, 0.04); kit.box('dark', '#2d3135', c + sx * 1.35 - 0.24, c + sx * 1.35 + 0.24, 1.75, 2.05, 0.04, 0.05); }
  // gradini
  for (let k = 0; k < 3; k++) kit.box('matte', '#d8d4ca', c - 1.8 + k * 0.15, c + 1.8 - k * 0.15, 0, 0.15 * (k + 1), 0, 1.4 - k * 0.4);
  // porta-finestra centrale sul balcone
  archWindow(kit, c, G + 0.25, 1.1, 3.0);
  kit.box('matte', MTRIM, c - 1.9, c + 1.9, G + 0.1, G + 0.28, 0, 0.95); // balcone su mensole
  for (const px of [c - 1.6, c - 0.55, c + 0.55, c + 1.6]) kit.box('matte', MTRIM, px - 0.1, px + 0.1, G - 0.35, G + 0.1, 0, 0.8);
  railing(kit, c - 1.85, c + 1.85, G + 0.28, 0.9, 0.95, 0.12, '#25282a');
  for (const sx of [c - 1.85, c + 1.85]) for (let k = 0.1; k < 0.9; k += 0.14) kit.box('dark', '#25282a', sx - 0.012, sx + 0.012, G + 0.28, G + 1.23, k - 0.012, k + 0.012);
  kit.base = new THREE.Matrix4();
  label(scene, Ff, c, H + 0.78, 0.42, 5.6, 0.8, 'MUNICIPIO', { fg: '#4a4844', font: 'bold 104px Georgia', w: 1024, h: 148, spacing: 18 });
  // tetto a padiglione e parafulmine
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#a4583e', ob, H, { pitch: 0.36, eave: 0.8 });
  kit.base = ob.M;
  kit.box('metal', '#6a6e72', 3.5, 3.56, H + ob.W / 2 * 0.36, H + ob.W / 2 * 0.36 + 2.4, -0.03, 0.03);
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'dark', '#4a3f38', poly, H - 0.05);

  // porta per la storia
  const P = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(Ff.M);
  const door = { pos: P(c, 2.6), wall: P(c, 0), normal: new THREE.Vector3(Ff.N[0], 0, Ff.N[1]) };
  if (world.places.municipio) world.places.municipio.door = door;
  return Ff;
}

// ---------------------------------------------------------------- Monumento ai Caduti e giardino davanti al municipio
function memorial(kit, F, col, scene) {
  const L = F.len, c = L / 2;
  const at = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(F.M);
  const block = (x, z, hx, hz, h) => { const p = at(x, z); col.addPolygon(boxPolyRot(p.x, p.z, hx, hz, Math.atan2(F.N[0], F.N[1])), h); };
  kit.base = F.M;
  // ghiaia chiara e camminamenti in mattoni (foto 1)
  kit.box('pebble', '#e9e6df', -5, L + 2, 0, 0.07, 0, GARDEN + 0.6);
  kit.box('brick', '#a08476', c - 1.2, c + 1.2, 0, 0.09, 1.4, GARDEN + 0.6);     // dal portone verso la via
  kit.box('brick', '#a08476', -5, L + 2, 0, 0.09, GARDEN - 1.6, GARDEN);         // lungo la via
  kit.box('brick', '#a08476', c + 1.2, L - 1, 0, 0.09, 6.4, 7.8);                 // verso il monumento
  kit.box('brick', '#a08476', -3.5, c - 1.2, 0, 0.09, 6.4, 7.8);                  // verso l'albero
  // aiuola del monumento con paletti rossi e catenelle
  const m0 = c + 2.6, m1 = L - 0.8, z0 = 10.4, z1 = 14.6;
  kit.box('matte', '#5f7d3c', m0, m1, 0, 0.1, z0, z1);
  for (let x = m0; x <= m1 + 0.01; x += (m1 - m0) / 6) for (const z of [z0, z1]) kit.box('matte', '#8a3a2a', x - 0.06, x + 0.06, 0, 0.85, z - 0.06, z + 0.06);
  for (const z of [z0, z1]) kit.box('dark', '#3a3a38', m0, m1, 0.66, 0.69, z - 0.012, z + 0.012);
  for (const x of [m0, m1]) kit.box('dark', '#3a3a38', x - 0.012, x + 0.012, 0.66, 0.69, z0, z1);
  // monumento: gradini, piedistallo, colonna, aquila ad ali spiegate
  const mx = (m0 + m1) / 2, mz = 12.5, ST = '#e4e1d8';
  kit.box('matte', '#cfcbc0', mx - 1.5, mx + 1.5, 0, 0.3, mz - 1.5, mz + 1.5);
  kit.box('matte', '#d8d4ca', mx - 1.15, mx + 1.15, 0.3, 0.6, mz - 1.15, mz + 1.15);
  kit.box('matte', ST, mx - 0.75, mx + 0.75, 0.6, 2.4, mz - 0.75, mz + 0.75);
  kit.box('matte', '#d2cec4', mx - 0.85, mx + 0.85, 2.4, 2.6, mz - 0.85, mz + 0.85);
  kit.box('dark', '#3e3a30', mx - 0.45, mx + 0.45, 1.2, 1.9, mz + 0.75, mz + 0.77); // lapide in bronzo
  {
    const g = new THREE.CylinderGeometry(0.32, 0.4, 3.0, 14); g.translate(mx, 4.1, mz); kit.add('matte', g, ST);
    const cap = new THREE.CylinderGeometry(0.52, 0.36, 0.35, 14); cap.translate(mx, 5.75, mz); kit.add('matte', cap, '#d2cec4');
    // aquila (bronzo scuro), rivolta verso la via
    const BR = '#3c3a30';
    kit.base = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(mx, 5.92, mz));
    const body = new THREE.SphereGeometry(0.3, 10, 8); body.scale(0.8, 1.1, 0.9); body.translate(0, 0.35, 0); kit.add('metal', body, BR);
    const head = new THREE.SphereGeometry(0.13, 8, 6); head.translate(0, 0.78, 0.12); kit.add('metal', head, BR);
    const beak = new THREE.ConeGeometry(0.05, 0.16, 6); beak.rotateX(Math.PI / 2); beak.translate(0, 0.75, 0.3); kit.add('metal', beak, '#5a5440');
    for (const sx of [-1, 1]) {
      const wg = new THREE.BoxGeometry(1.15, 0.5, 0.05); wg.translate(sx * 0.6, 0.2, 0); wg.rotateZ(sx * 0.55); wg.translate(sx * 0.1, 0.45, -0.05); kit.add('metal', wg, BR);
      const tip = new THREE.BoxGeometry(0.45, 0.3, 0.04); tip.translate(sx * 0.2, 0, 0); tip.rotateZ(sx * 1.0); tip.translate(sx * 1.05, 1.15, -0.05); kit.add('metal', tip, BR);
    }
    const tail = new THREE.BoxGeometry(0.3, 0.35, 0.05); tail.translate(0, 0.05, -0.2); kit.add('metal', tail, BR);
    kit.base = F.M;
  }
  block(mx, mz, 1.5, 1.5, 6.5);
  // due cannoni ai lati del monumento
  for (const [cx, rot] of [[m0 + 0.9, -0.5], [m1 - 0.9, 0.5]]) {
    kit.base = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(cx, 0, mz).multiply(new THREE.Matrix4().makeRotationY(rot)));
    const GUN = '#4a4c40';
    for (const sx of [-0.55, 0.55]) {
      const wh = new THREE.CylinderGeometry(0.5, 0.5, 0.08, 16); wh.rotateZ(Math.PI / 2); wh.translate(sx, 0.5, 0); kit.add('dark', wh, '#2e2e2a');
      const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.16, 8); hub.rotateZ(Math.PI / 2); hub.translate(sx, 0.5, 0); kit.add('dark', hub, GUN);
    }
    kit.box('dark', GUN, -0.5, 0.5, 0.45, 0.55, -0.06, 0.06);
    kit.box('dark', GUN, -0.38, 0.38, 0.55, 1.25, 0.2, 0.25); // scudo
    const brl = new THREE.CylinderGeometry(0.07, 0.11, 2.0, 10); brl.rotateX(Math.PI / 2 - 0.12); brl.translate(0, 0.78, 0.7); kit.add('dark', brl, GUN);
    const trail = new THREE.BoxGeometry(0.16, 0.12, 1.6); trail.rotateX(-0.28); trail.translate(0, 0.3, -0.75); kit.add('dark', trail, GUN);
    kit.base = F.M;
    block(cx, mz, 0.7, 1.2, 1.3);
  }
  // albero sempreverde a sinistra, su un prato tondo (foto 1)
  {
    const g = new THREE.CylinderGeometry(4.2, 4.2, 0.1, 28); g.scale(1, 1, 1.35); g.translate(c - 6.2, 0.05, 13.2); kit.add('matte', g, '#5f7d3c'); // prato ovale (satellite)
    const p = at(c - 6.2, 13.2);
    addTree('broad', p.x, p.z, 11.5, { w: 1.25, tint: leafTint('#2c4a2a', 0.6) });
  }
  // lampione
  {
    const x = L + 0.6, z = GARDEN - 2.4;
    const g = new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8); g.translate(x, 2.3, z); kit.add('metal', g, '#3a3d40');
    kit.box('metal', '#3a3d40', x - 0.22, x + 0.22, 4.6, 4.7, z - 0.22, z + 0.22);
    kit.box('glass', '#eef0e6', x - 0.16, x + 0.16, 4.2, 4.6, z - 0.16, z + 0.16);
    block(x, z, 0.15, 0.15, 4.5);
  }
  kit.base = new THREE.Matrix4();
  void scene;
}

// ---------------------------------------------------------------- cortile della scuola media (foto 4) e accessi
function schoolYard(kit, col, scene) {
  // cortile rosso con i due posti riservati
  const red = [[-219.0, 64.1], [-217.8, 56.8], [-230.8, 55.1], [-232.0, 62.0]];
  flatCap(kit, 'matte', '#7c3c34', red.map(W), 0.09);
  // pavimentazione grigia del cortile interno, fino all'atrio
  flatCap(kit, 'matte', '#b9b6ae', [[-231.0, 64.6], [-206.4, 68.4], [-206.0, 100.5], [-229.5, 99.0]].map(W), 0.08);
  // strisce gialle e simboli blu dei posti riservati
  const O = [-230.8, 55.1], u = [0.991, 0.129], v = [-0.129, 0.991];
  const frame = new THREE.Matrix4().makeRotationY(Math.atan2(u[1], u[0])).setPosition(O[0], 0, -O[1]);
  kit.base = frame; // x lungo u, -z lungo v
  for (const a of [0.6, 4.0, 7.4]) kit.box('matte', '#e9d35a', a - 0.06, a + 0.06, 0.09, 0.105, -5.6, -0.4);
  kit.box('matte', '#e9d35a', 0.6, 7.4, 0.09, 0.105, -0.52, -0.4);
  for (const a of [2.3, 5.7]) kit.box('matte', '#2a5fb8', a - 0.55, a + 0.55, 0.09, 0.11, -3.6, -2.5);
  // cancello: pilastri, cancello scorrevole chiuso a sinistra, pedonale aperto al centro
  const G0 = [-232.0, 62.0], G1 = [-219.0, 64.1];
  const gl = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]);
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(G1[1] - G0[1], G1[0] - G0[0])).setPosition(G0[0], 0, -G0[1]);
  const GR = '#4a4f55';
  for (const x of [0.2, gl * 0.55 - 0.9, gl * 0.55 + 0.9, gl - 0.2]) kit.box('matte', '#d9d6cf', x - 0.2, x + 0.2, 0, 1.9, -0.2, 0.2);
  for (let x = 0.5; x < gl * 0.55 - 1.15; x += 0.12) kit.box('dark', GR, x - 0.02, x + 0.02, 0.1, 1.7, -0.02, 0.02);
  for (const y of [0.15, 1.65]) kit.box('dark', GR, 0.4, gl * 0.55 - 1.1, y - 0.04, y + 0.04, -0.04, 0.04);
  for (let x = gl * 0.55 + 1.15; x < gl - 0.4; x += 0.12) kit.box('dark', GR, x - 0.02, x + 0.02, 0.1, 1.7, -0.02, 0.02);
  for (const y of [0.15, 1.65]) kit.box('dark', GR, gl * 0.55 + 1.1, gl - 0.4, y - 0.04, y + 0.04, -0.04, 0.04);
  kit.base = new THREE.Matrix4();
  {
    const a = (t) => [G0[0] + (G1[0] - G0[0]) * t, G0[1] + (G1[1] - G0[1]) * t];
    for (const [t0, t1] of [[0, 0.55 - 1.0 / gl], [0.55 + 1.0 / gl, 1]]) {
      const p = a(t0), q = a(t1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      col.addPolygon(boxPolyRot(m[0], -m[1], Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, 0.15, Math.atan2(G1[1] - G0[1], G1[0] - G0[0])), 1.9);
    }
  }
  void scene;
}


// ---------------------------------------------------------------- tabaccheria-cartoleria (foto dell'utente)
// Portico con pilastri in mattoni e archi ribassati in cemento, che prosegue a ovest con due arcate libere;
// vetrine col negozio dentro, cartello "T" a bandiera, insegna CARTOLERIA, bacheche e nicchia del santo sull'angolo.
TILE.concrete = 2.2; TILE.tiles = 1.6;
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const rnd = mulberry(1103);
function civicTextures() {
  const concrete = canvasTex(256, 256, (g, w, h) => { // cemento a vista, macchiato dalla pioggia
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) { const v = rnd() * 0.12; g.fillStyle = `rgba(40,38,34,${v})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * 0.25})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 2, 0, 7); g.fill(); } // bolle d'aria
    for (let i = 0; i < 14; i++) { const x = rnd() * w, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(50,45,38,.18)'); gr.addColorStop(1, 'rgba(50,45,38,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + rnd() * 14, h * (0.3 + rnd() * 0.7)); }
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); // ripresa di getto
  }, true);
  const tiles = canvasTex(256, 256, (g, w, h) => { // lastre di pietra della piazza, posate a correre
    g.fillStyle = '#5a524a'; g.fillRect(0, 0, w, h);
    const rh = 32;
    for (let y = 0; y < h; y += rh) {
      let x = -rnd() * 40;
      while (x < w) {
        const lw = 40 + rnd() * 50, c = 120 + rnd() * 45, r = c + 18 + rnd() * 10;
        g.fillStyle = `rgb(${r},${c * 0.9},${c * 0.8})`; g.fillRect(x + 1.5, y + 1.5, lw - 3, rh - 3);
        for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; g.fillRect(x + rnd() * lw, y + rnd() * rh, 2, 2); }
        x += lw;
      }
    }
  }, true);
  const shop = canvasTex(512, 256, (g, w, h) => { // interno del negozio visto dalla vetrina
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#6d6a62'); bg.addColorStop(1, '#3b3935'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let s = 0; s < 5; s++) { // scaffali con quaderni, libri, giochi
      const y = 20 + s * 44;
      g.fillStyle = '#8a7a64'; g.fillRect(0, y + 36, w, 5);
      for (let x = 4; x < w - 8;) { const bw = 5 + rnd() * 16; g.fillStyle = `hsl(${rnd() * 360},${40 + rnd() * 40}%,${35 + rnd() * 35}%)`; g.fillRect(x, y + 36 - (18 + rnd() * 16), bw - 1, 36); x += bw; }
    }
    g.fillStyle = '#b8201c'; g.fillRect(340, 60, 54, 196); g.fillStyle = '#1c1c1c'; g.fillRect(350, 80, 34, 60); g.fillStyle = '#ddd'; g.fillRect(352, 150, 30, 8); // distributore
    g.fillStyle = '#d9d2c0'; g.fillRect(60, 170, 220, 86); g.fillStyle = '#a99d84'; g.fillRect(60, 170, 220, 8); // bancone
    g.fillStyle = 'rgba(255,248,225,.18)'; g.fillRect(0, 0, w, 14); // luce al soffitto
  });
  const vetrina = canvasTex(256, 256, (g, w, h) => { // vetrina: libri e articoli esposti, locandine
    g.fillStyle = '#2a2b2c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${rnd() * 360},50%,${45 + rnd() * 25}%)`; g.fillRect(14 + (i % 3) * 78, 30 + Math.floor(i / 3) * 62, 58, 48); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(18 + (i % 3) * 78, 36 + Math.floor(i / 3) * 62, 30, 4); }
    g.fillStyle = '#efe9d6'; g.fillRect(0, 222, w, 34); g.fillStyle = '#8a7a64'; g.fillRect(0, 218, w, 4);
    for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${rnd() * 360},45%,50%)`; g.fillRect(8 + i * 28, 196, 20, 26); }
  });
  const tsign = canvasTex(256, 384, (g, w, h) => { // cartello dei tabacchi
    g.fillStyle = '#1f3f8a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#fff'; g.fillRect(48, 48, 160, 42); g.fillRect(106, 48, 44, 200);
    g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText('SALI E TABACCHI', w / 2, 296);
    g.fillStyle = '#c42020'; g.fillRect(40, 318, 176, 38); g.fillStyle = '#fff'; g.font = 'bold 24px Arial'; g.fillText('LOTTO', w / 2, 345);
  });
  const sign = canvasTex(1024, 220, (g, w, h) => { // insegna in smalto
    g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#26478e'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#26478e'; g.font = 'bold 150px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = '8px';
    g.fillText('CARTOLERIA', w / 2, h / 2 + 8, w - 60);
  });
  const board = canvasTex(256, 256, (g, w, h) => { // bacheca con avvisi
    g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc7b2'; g.fillRect(14, 14, w - 28, h - 28);
    for (let i = 0; i < 5; i++) {
      const x = 24 + rnd() * 120, y = 24 + rnd() * 120, bw = 70 + rnd() * 50, bh = 80 + rnd() * 40;
      g.fillStyle = i === 2 ? '#3a6ec0' : i === 4 ? '#e8c840' : '#fbfaf6'; g.fillRect(x, y, bw, bh);
      g.fillStyle = 'rgba(0,0,0,.45)'; for (let l = 0; l < 6; l++) g.fillRect(x + 8, y + 14 + l * 11, bw * (0.4 + rnd() * 0.45), 3);
    }
  });
  const shutter = canvasTex(128, 256, (g, w, h) => { // saracinesca marrone abbassata da anni
    g.fillStyle = '#5c4738'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 7) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 1.5); g.fillStyle = 'rgba(255,240,220,.07)'; g.fillRect(0, y + 2, w, 1.5); }
    const d = g.createLinearGradient(0, h * 0.6, 0, h); d.addColorStop(0, 'rgba(160,150,135,0)'); d.addColorStop(1, 'rgba(160,150,135,.45)'); g.fillStyle = d; g.fillRect(0, 0, w, h); // polvere in basso
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,90,60,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 3); }
    g.fillStyle = '#3a2d24'; g.fillRect(w / 2 - 10, h - 22, 20, 12); g.fillStyle = '#9a9a96'; g.fillRect(w / 2 - 3, h - 19, 6, 6); // serratura
  });
  const oldSign = canvasTex(512, 32, (g, w, h) => { // insegna vecchia, quasi illeggibile
    g.fillStyle = '#4a3a2f'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(214,200,170,.35)'; g.font = 'bold 22px Georgia'; g.textAlign = 'center'; g.fillText('C A L Z A T U R E', w / 2, 23);
  });
  const rent = canvasTex(256, 160, (g, w, h) => { // cartello "affittasi" sbiadito
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c03a2a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#c03a2a'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('AFFITTASI', w / 2, 70);
    g.fillStyle = 'rgba(40,40,40,.6)'; g.fillRect(50, 98, 156, 10); g.fillRect(70, 118, 116, 8);
  });
  const poster = canvasTex(128, 192, (g, w, h) => { // locandina nella cornice sul pilastro
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#e9d9a8'); bg.addColorStop(1, '#b8863e'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2a20'; g.beginPath(); g.ellipse(64, 80, 30, 38, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(16, 140, 96, 10); g.fillRect(28, 158, 72, 7);
  });
  return { concrete, tiles, shop, vetrina, tsign, sign, board, shutter, oldSign, rent, poster };
}

function texPlane(scene, F, x, y, z, w, h, map, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: o.rough ?? 0.75, side: o.double ? THREE.DoubleSide : THREE.FrontSide, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? map : null, emissiveIntensity: o.glow ?? 0 }));
  m.matrixAutoUpdate = false;
  m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
  if (o.rotY) m.matrix.multiply(new THREE.Matrix4().makeRotationY(o.rotY));
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// arco ribassato (segmento di cerchio) sotto la trave, pieno fino a yTop
function segArch(kit, mat, color, x0, x1, ySpring, rise, yTop, z0, z1) {
  const half = (x1 - x0) / 2, cx = (x0 + x1) / 2;
  const R = (half * half + rise * rise) / (2 * rise), cy = ySpring + rise - R;
  const pts = [[x0, yTop], [x0, ySpring]];
  const aL = Math.atan2(ySpring - cy, x0 - cx), aR = Math.atan2(ySpring - cy, x1 - cx);
  for (let i = 1; i < 16; i++) { const a = aL + (aR - aL) * (i / 16); pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
  pts.push([x1, ySpring], [x1, yTop]);
  kit.prism(mat, color, pts, z0, z1);
}

function tabaccheria(kit, ctx, bd, scene, world, tx) {
  const poly = bd.poly.map(W);
  const edges = edgesOf(poly);
  const pick = (f) => edges.reduce((a, e) => (f(e) > f(a) ? e : a));
  const front = pick((e) => e.N[1]), east = pick((e) => e.N[0]), west = pick((e) => -e.N[0]), north = pick((e) => -e.N[1]);
  const F = facadeFrame(front.A, front.B, front.N), L = F.len;
  const D = Math.min(east.len, west.len);
  const P = 2.5, H1 = 3.7, H = 7.9, HB = H - 1.25; // HB: inizio della fascia colorata sotto la gronda
  const CR = '#cfd7ca', CRL = '#d6dbcf', CON = '#c9c5bb', BRK = '#b46a52', STONE = '#dcd8cd', GR = '#3f6b5a', OR = '#e5ab76', BE = '#e2ceb5';
  const col = world.collision;

  // --- piano superiore e muri
  for (const e of [east, west, north]) {
    const G = facadeFrame(e.A, e.B, e.N);
    kit.base = G.M;
    const l = G.len;
    const blind = ctx.isBlind(e, bd);
    // al piano terra il muro est chiude il portico, quello ovest si ferma al muro del negozio
    if (e === west) {
      const fromFront = G.O === front.A || G.O === front.B; // x=0 sul fronte?
      const [g0, g1] = fromFront ? [P + 0.3, l] : [0, l - P - 0.3];
      kit.box('plaster', CRL, g0, g1, 0, H1, -0.3, 0);
      kit.box('plaster', CR, 0, l, H1, H, -0.3, 0);
      kit.box('plaster', OR, 0, l, HB, H, -0.3, 0.005);
      if (!blind) { windowAt(kit, { winW: 1.0, winH: 1.4, trim: '#e8e2cf', shutter: GR, frame: '#eeeae0', closed: 0.3 }, l / 2, H1 + 1.0, rnd, { upper: true }); }
    } else {
      kit.box('plaster', e === north ? CR : CRL, 0, l, 0, H1, -0.3, 0);
      kit.box('plaster', CR, 0, l, H1, H, -0.3, 0);
      kit.box('plaster', e === east ? BE : OR, 0, l, HB, H, -0.3, 0.005);
    }
    kit.box('concrete', CON, -0.05, l + 0.05, H - 0.28, H, 0, 0.35); // gronda in cemento
    kit.box('matte', STONE, 0, l, 0, 0.35, 0, 0.05);
    if (e === east) {
      const sx = (G.O === front.A || G.O === front.B) ? 0 : l; // spigolo sul portico
      const toIn = sx === 0 ? 1 : -1, at = (d) => sx + toIn * d;
      windowAt(kit, { winW: 1.0, winH: 1.4, trim: '#e8e2cf', shutter: GR, frame: '#eeeae0', closed: 0.2 }, at(3.6), H1 + 1.0, rnd, { upper: true });
      // nicchia del santo, con il lampioncino sotto
      const nx = at(0.75);
      kit.box('matte', '#ddd5bd', nx - 0.42, nx + 0.42, H1 + 1.55, H1 + 1.65, 0, 0.3);
      kit.box('matte', '#e3dcc6', nx - 0.36, nx + 0.36, H1 + 1.65, H1 + 2.75, -0.12, 0.02);
      kit.halfDisk('matte', '#e3dcc6', nx, H1 + 2.75, 0.36, -0.12, 0.02);
      statue(kit, nx, H1 + 1.65, 0.12, 0.42);
      kit.box('metal', '#2e3134', nx - 0.03, nx + 0.03, H1 + 0.6, H1 + 1.5, 0.05, 0.1);
      kit.box('metal', '#2e3134', nx - 0.03, nx + 0.03, H1 + 1.2, H1 + 1.26, 0.05, 0.55);
      kit.box('glass', '#e8e4d4', nx - 0.12, nx + 0.12, H1 + 0.82, H1 + 1.2, 0.43, 0.67);
      // condizionatore
      kit.box('matte', '#e9e9e4', at(2.4) - 0.42, at(2.4) + 0.42, H1 + 1.6, H1 + 2.15, 0, 0.3);
      kit.box('dark', '#555', at(2.4) - 0.17, at(2.4) + 0.17, H1 + 1.7, H1 + 2.05, 0.3, 0.31);
      // bacheche e locandine verso via Monte Grappa
      for (const [k, d] of [[0, 1.3], [1, 2.3], [2, 3.15]]) {
        const bx = at(d), bw = k === 0 ? 0.7 : 0.6;
        kit.box('matte', '#5a3e26', bx - bw / 2 - 0.04, bx + bw / 2 + 0.04, 1.15, 2.25, 0, 0.06);
        tx.planes.push([G, bx, 1.7, 0.065, bw, 1.0, tx.board]);
      }
      kit.box('metal', '#9aa0a6', at(4.6) - 0.35, at(4.6) + 0.35, 1.4, 2.1, 0, 0.15); // contatori
      kit.box('metal', '#a6abb0', at(4.6) - 0.3, at(4.6) + 0.3, 0, 1.0, 0, 0.35);
    }
  }

  // --- fronte sud (foto Street View): due corpi. A sinistra grigio-verde con la fascia arancio, due finestre con le
  // tapparelle verdi e il balcone sopra il portico (ringhiera salmone, pannello giallo); a destra il corpo un po' più
  // avanti con la fascia beige, la finestra a battenti in legno e l'insegna smaltata CARTOLERIA.
  kit.base = F.M;
  const XV = 6.7, PR = 0.25; // spigolo fra i due corpi, sporgenza del corpo destro
  kit.box('plaster', CR, 0, XV, H1, HB, -0.3, 0);
  kit.box('plaster', OR, 0, XV, HB, H, -0.3, 0);
  kit.box('plaster', '#d4d8ce', XV, L, H1, HB + 0.15, -0.3, PR);
  kit.box('plaster', BE, XV, L, HB + 0.15, H, -0.3, PR);
  kit.box('concrete', '#dfa672', -0.05, XV, H - 0.22, H, 0, 0.9); // gronde larghe: sotto arancio e beige
  kit.box('concrete', '#d9c4aa', XV, L + 0.05, H - 0.22, H + 0.04, PR, 1.0);
  const rollWin = (x0, x1, y0, y1, down) => { // finestra con tapparella verde abbassata per una frazione
    kit.box('matte', '#e7e4da', x0 - 0.1, x1 + 0.1, y0 - 0.07, y0, 0, 0.12);
    kit.box('dark', '#1b1d1e', x0, x1, y0, y1, 0, 0.01);
    const yb = y1 - (y1 - y0) * down;
    kit.box('matte', GR, x0, x1, yb, y1, 0.01, 0.04);
    for (let y = yb + 0.07; y < y1 - 0.02; y += 0.075) kit.box('matte', '#35594b', x0, x1, y, y + 0.012, 0.04, 0.045);
    if (down < 1) { kit.box('matte', '#e9e6dd', x0, x1, y0, y0 + 0.06, 0.01, 0.05); kit.box('matte', '#e9e6dd', (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, y0, yb, 0.01, 0.05); }
    for (const x of [x0 - 0.07, x1]) kit.box('matte', '#e4e1d7', x, x + 0.07, y0, y1 + 0.05, 0, 0.06);
    kit.box('matte', '#e4e1d7', x0 - 0.07, x1 + 0.07, y1, y1 + 0.08, 0, 0.06);
  };
  rollWin(2.35, 3.6, 4.4, 5.75, 0.74);
  rollWin(5.55, 6.55, 4.4, 5.85, 1.0);
  { const g = new THREE.SphereGeometry(0.09, 10, 8); g.translate(4.95, 6.0, 0.06); kit.add('matte', g, '#d6d6d0'); } // lampada a parete
  // balcone sopra la trave del portico
  kit.box('concrete', CON, 2.05, XV, H1 - 0.05, H1 + 0.08, 0, 0.85);
  const RC = '#c27a63';
  kit.box('metal', RC, 2.05, XV, H1 + 1.0, H1 + 1.05, 0.78, 0.84);
  kit.box('metal', RC, 2.05, XV, H1 + 0.12, H1 + 0.16, 0.79, 0.83);
  kit.box('metal', RC, 2.05, XV, H1 + 0.62, H1 + 0.65, 0.79, 0.83);
  for (let x = 2.08; x <= XV; x += 0.12) kit.box('metal', RC, x - 0.008, x + 0.008, H1 + 0.16, H1 + 1.0, 0.8, 0.82);
  for (let x = 3.75; x < XV - 0.2; x += 0.42) kit.arc('metal', RC, x, H1 + 0.65, 0.17, 0.012, 0.81, Math.PI, 4, 10); // ricci
  for (const x of [2.05, XV - 0.03]) kit.box('metal', RC, x, x + 0.03, H1 + 0.08, H1 + 1.05, 0, 0.84);
  kit.box('matte', '#e3c84e', 2.1, 3.6, H1 + 0.16, H1 + 0.62, 0.83, 0.85); // pannello giallo
  // finestra a battenti del corpo destro, un'anta aperta, la veneziana dentro
  { const x0 = 8.1, x1 = 9.8, y0 = 4.5, y1 = 6.05, z = PR, FRW = '#c9b28c';
    kit.box('matte', '#e9e5db', x0 - 0.12, x1 + 0.12, y0 - 0.08, y0, z, z + 0.14);
    kit.box('dark', '#141516', x0, x1, y0, y1, z, z + 0.01);
    for (let y = y0 + 0.5; y < y1 - 0.05; y += 0.06) kit.box('matte', '#8a8780', (x0 + x1) / 2 - 0.4, x1 - 0.06, y, y + 0.02, z + 0.01, z + 0.015);
    for (const [a, b2] of [[x0, x0 + 0.07], [x1 - 0.07, x1], [(x0 + x1) / 2 - 0.035, (x0 + x1) / 2 + 0.035]]) kit.box('matte', FRW, a, b2, y0, y1, z, z + 0.06);
    kit.box('matte', FRW, x0, x1, y1 - 0.07, y1, z, z + 0.06); kit.box('matte', FRW, x0, x1, y0, y0 + 0.07, z, z + 0.06);
    kit.box('glass', '#a9b8bd', (x0 + x1) / 2 + 0.035, x1 - 0.07, y0 + 0.07, y1 - 0.07, z + 0.02, z + 0.03);
    kit.base = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(x0, 0, z + 0.06)).multiply(new THREE.Matrix4().makeRotationY(-1.15)); // anta sinistra aperta verso fuori
    kit.box('matte', FRW, 0, 0.82, y0 + 0.02, y0 + 0.09, 0, 0.05); kit.box('matte', FRW, 0, 0.82, y1 - 0.09, y1 - 0.02, 0, 0.05);
    kit.box('matte', FRW, 0.75, 0.82, y0 + 0.02, y1 - 0.02, 0, 0.05); kit.box('glass', '#a9b8bd', 0.06, 0.76, y0 + 0.09, y1 - 0.09, 0.02, 0.03);
    kit.base = F.M; }
  kit.box('matte', '#d8d8d2', 7.6, 9.4, H1 + 0.02, H1 + 0.52, PR, PR + 0.04);
  tx.planes.push([F, 8.5, H1 + 0.27, PR + 0.045, 1.76, 0.46, tx.sign]);

  // --- portico: muro dei negozi arretrato, soffitto, pavimento, trave e archi
  kit.box('plaster', CRL, 0, L, 0, H1, -P - 0.3, -P);
  kit.box('concrete', '#d6d2c8', 0, L, H1 - 0.3, H1, -P, 0);
  kit.box('matte', STONE, -7.6, L, 0, 0.14, -P, 0.18);         // gradino in pietra lungo il portico
  kit.box('tiles', '#ffffff', -7.5, L, 0.14, 0.16, -P, 0.12);  // lastre
  kit.box('tiles', '#ffffff', -8.5, L + 5.5, 0, 0.06, 0.12, 6);     // piazza pavimentata davanti al portico (niente erba)
  kit.box('tiles', '#ffffff', L, L + 5.5, 0, 0.06, -D - 0.5, 0.12); // e lungo via Monte Grappa
  const px = [0.3, 1.75, 6.35, L - 0.3, -3.55, -7.3];
  const beam = (x0, x1, yb, yt) => kit.box('concrete', CON, x0, x1, yb, yt, -0.42, 0.12);
  beam(-0.05, L + 0.05, H1 - 0.62, H1);
  beam(-7.6, 0, 2.95, 3.3); // arcate libere verso ovest
  kit.box('concrete', CON, -7.6, 0, 3.3, 3.42, -1.0, 0.18); // copertina
  railing(kit, -7.5, -0.1, 3.42, -0.15, 0.9, 0.14, '#2a2c2e');
  for (const x of px) {
    const top = x < 0 ? 2.95 : H1 - 0.62;
    // base in pietre squadrate chiare, poi il mattone rosso
    kit.box('matte', STONE, x - 0.36, x + 0.36, 0.14, 0.62, -0.5, 0.18);
    for (const [yy, xx] of [[0.3, -0.12], [0.46, 0.1]]) kit.box('matte', '#c9c4b8', x + xx - 0.2, x + xx + 0.2, yy, yy + 0.015, -0.5, 0.185);
    kit.box('brick', BRK, x - 0.3, x + 0.3, 0.62, top, -0.44, 0.12);
    kit.box('concrete', CON, x - 0.34, x + 0.34, top - 0.18, top, -0.48, 0.16); // capitello
    const p = new THREE.Vector3(x, 0, -0.16).applyMatrix4(F.M);
    col.addPolygon(boxPolyRot(p.x, p.z, 0.32, 0.32, Math.atan2(F.N[0], F.N[1])), 3);
  }
  for (const [a, b] of [[px[1], px[2]], [px[2], px[3]]]) segArch(kit, 'concrete', CON, a + 0.3, b - 0.3, 2.6, 0.45, H1 - 0.6, -0.4, 0.1);
  for (const [a, b] of [[px[5], px[4]], [px[4], 0]]) segArch(kit, 'concrete', CON, a + 0.3, b - 0.3, 2.3, 0.4, 2.96, -0.4, 0.1);
  // tratto chiuso sull'angolo ovest, con la bacheca
  kit.box('plaster', CRL, px[0] + 0.3, px[1] - 0.3, 0.14, H1 - 0.62, -0.3, 0);
  kit.box('matte', '#5a3e26', 0.75, 1.3, 1.2, 2.05, 0, 0.05);
  tx.planes.push([F, 1.025, 1.625, 0.055, 0.47, 0.77, tx.board]);
  { const p = new THREE.Vector3((px[0] + px[1]) / 2, 0, -0.15).applyMatrix4(F.M); col.addPolygon(boxPolyRot(p.x, p.z, 0.75, 0.2, Math.atan2(F.N[0], F.N[1])), 3); }

  // --- negozi sul fondo del portico
  kit.base = F.M;
  const ZS = -P, FR = '#3a3f44';
  // negozio chiuso: due saracinesche marroni, l'insegna vecchia scolorita e il cartello "affittasi"
  for (const [a, b] of [[2.1, 3.3], [3.45, 4.65]]) {
    tx.planes.push([F, (a + b) / 2, 1.43, ZS + 0.04, b - a, 2.58, tx.shutter]);
    kit.box('metal', '#5e4b3d', a - 0.03, b + 0.03, 2.72, 2.92, ZS, ZS + 0.18); // cassonetto
    kit.box('metal', '#4b3c31', a, b, 0.14, 0.2, ZS + 0.03, ZS + 0.07);
  }
  kit.box('plaster', '#e6e4dc', 3.3, 3.45, 0.14, 2.92, ZS, ZS + 0.05);
  kit.box('matte', '#4a3a2f', 2.05, 4.7, 2.92, 3.1, ZS, ZS + 0.06);
  tx.planes.push([F, 3.38, 3.01, ZS + 0.065, 2.5, 0.15, tx.oldSign]);
  tx.planes.push([F, 2.55, 1.85, ZS + 0.05, 0.56, 0.36, tx.rent]);
  // tabacchi: cassetta rossa, porta con l'interno, tenda bianca con la scritta
  kit.box('matte', '#c22a22', 4.82, 5.24, 1.0, 1.55, ZS, ZS + 0.27);
  kit.box('matte', '#9b1f1a', 4.86, 5.2, 1.38, 1.42, ZS + 0.27, ZS + 0.29);
  kit.box('matte', FR, 5.38, 6.02, 0.14, 2.45, ZS, ZS + 0.08);
  tx.planes.push([F, 5.7, 1.3, ZS + 0.085, 0.54, 2.2, tx.shop, { glow: 0.12 }]);
  tx.glass.push([F, 5.7, 1.3, ZS + 0.1, 0.54, 2.2]);
  kit.box('metal', '#c8ccd0', 5.45, 5.5, 0.9, 1.5, ZS + 0.1, ZS + 0.13);
  // cartoleria: porta bianca a vetri satinati e vetrina con libri e locandine
  kit.box('matte', '#ecebe5', 6.75, 7.75, 0.14, 2.5, ZS, ZS + 0.08);
  kit.box('matte', '#d3d8d6', 6.85, 7.65, 0.3, 2.4, ZS + 0.08, ZS + 0.1); // vetro satinato
  kit.box('matte', '#ecebe5', 6.85, 7.65, 1.15, 1.22, ZS + 0.1, ZS + 0.12);
  kit.box('metal', '#b9bcbf', 7.5, 7.54, 0.95, 1.35, ZS + 0.12, ZS + 0.16);
  kit.box('matte', STONE, 7.85, 10.75, 0.14, 0.5, ZS, ZS + 0.12);
  for (const x of [7.85, 10.75]) kit.box('matte', FR, x - 0.05, x + 0.05, 0.5, 2.6, ZS, ZS + 0.1);
  kit.box('matte', FR, 7.85, 10.75, 2.55, 2.65, ZS, ZS + 0.1);
  tx.planes.push([F, 9.3, 1.55, ZS + 0.02, 2.8, 2.05, tx.vetrina, { glow: 0.1 }]);
  tx.glass.push([F, 9.3, 1.55, ZS + 0.06, 2.8, 2.05]);
  // tende a cappottina bianche con la scritta sulla mantovana
  for (const [a, b, t] of [[4.75, 6.1, 'TABACCHI'], [6.65, 10.85, 'CARTOLERIA']]) {
    const g = new THREE.BoxGeometry(b - a, 0.04, 0.75); g.rotateX(0.38); g.translate((a + b) / 2, 2.98, ZS + 0.36); kit.add('matte', g, '#f1f0ec');
    kit.box('matte', '#efeeea', a, b, 2.62, 2.85, ZS + 0.7, ZS + 0.73);
    ctx.labels.push([F, (a + b) / 2, 2.735, ZS + 0.735, Math.min(b - a - 0.2, t.length * 0.2), 0.19, t, { bg: '#efeeea', fg: '#5a5d60', font: 'bold 84px Arial', w: 1024, h: 120 }]);
  }
  // locandina incorniciata sul pilastro est
  kit.box('matte', '#6b4a2e', px[3] - 0.24, px[3] + 0.24, 1.55, 2.25, 0.12, 0.15);
  tx.planes.push([F, px[3], 1.9, 0.155, 0.42, 0.64, tx.poster]);
  // rastrelliere per le biciclette
  for (const [x0, n] of [[2 * L / 3 + 0.8, 4], [-5.4, 3]]) for (let i = 0; i < n; i++) {
    kit.base = F.M.clone().multiply(new THREE.Matrix4().makeTranslation(x0 + i * 0.75, 0, 1.3).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    kit.arc('metal', '#a2a7ac', 0, 0.12, 0.42, 0.025, 0, Math.PI, 6, 14);
    kit.box('metal', '#a2a7ac', -0.45, 0.45, 0.1, 0.14, -0.02, 0.02);
  }
  kit.base = F.M;
  // cartello "T" a bandiera sul pilastro fra tabacchi e cartoleria, col cartellino bianco sotto
  {
    const sx = px[2];
    kit.box('metal', '#3a3d40', sx - 0.03, sx + 0.03, 3.82, 3.88, 0.1, 0.95);
    kit.box('metal', '#2e5aa8', sx - 0.04, sx + 0.04, 2.45, 3.82, 0.2, 0.92);
    for (const sgn of [-1, 1]) tx.planes.push([F, sx + sgn * 0.045, 3.12, 0.56, 0.7, 1.05, tx.tsign, { rotY: sgn * Math.PI / 2 }]);
    kit.box('matte', '#f2f2ee', sx - 0.04, sx + 0.04, 2.05, 2.4, 0.3, 0.7);
  }
  kit.base = new THREE.Matrix4();

  // tetto a padiglione con gronda ampia
  const ob = obb(poly);
  hipRoof(kit, 'roof', '#9a5c44', ob, H, { pitch: 0.28, eave: 0.9 });
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'dark', '#4a3f38', poly, H - 0.05);
  flatCap(kit, 'concrete', '#ddd9cf', poly.map(([x, z]) => [x, z]), H - 0.3);

  // collisione: il portico è percorribile (il muro del negozio è arretrato di P)
  if (bd.collider) {
    const sh = (p) => [p[0] - front.N[0] * P, p[1] - front.N[1] * P];
    const moved = new Map([[front.A, sh(front.A)], [front.B, sh(front.B)]]);
    const c = bd.collider;
    for (const pt of c.pts) for (const [o, n] of moved) if (Math.abs(pt[0] - o[0]) < 1e-6 && Math.abs(pt[1] - o[1]) < 1e-6) { pt[0] = n[0]; pt[1] = n[1]; }
    for (const cell of col.cells.values()) for (const e of cell.edges) {
      if (e.poly !== c) continue;
      for (const [o, n] of moved) {
        if (Math.abs(e.ax - o[0]) < 1e-6 && Math.abs(e.az - o[1]) < 1e-6) { e.ax = n[0]; e.az = n[1]; }
        if (Math.abs(e.bx - o[0]) < 1e-6 && Math.abs(e.bz - o[1]) < 1e-6) { e.bx = n[0]; e.bz = n[1]; }
      }
    }
    // il muro est chiude il portico
    const eastEnd = new THREE.Vector3(L - 0.1, 0, -P / 2).applyMatrix4(F.M);
    col.addPolygon(boxPolyRot(eastEnd.x, eastEnd.z, 0.15, P / 2, Math.atan2(F.N[0], F.N[1])), H);
  }
  // porta per la storia: sotto il portico, davanti all'ingresso
  const Pw = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(F.M);
  const door = { pos: Pw(5.7, -P + 1.1), wall: Pw(5.7, -P), normal: new THREE.Vector3(F.N[0], 0, F.N[1]) };
  if (world.places.tabaccheria) world.places.tabaccheria.door = door;
}


// ---------------------------------------------------------------- Teatro Palladio (foto dell'utente)
// Corpo alto: facciata sulla piazza a nastri (pannelli grigio scuro, vetri, montanti bronzo), fianchi azzurri
// con lesene e finestre strette, cornicione bianco, mansarda in lamiera con abbaini. Piano terra con pensilina
// bianca e ringhiera, negozi con saracinesche dipinte e l'ingresso del teatro su via Monte Grappa.
function palladioTextures() {
  const COLS = 16, ROWS = 4, cw = 64, ch = 128;
  const ribbon = canvasTex(COLS * cw, ROWS * ch, (g) => {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * cw, y = r * ch;
      const sp = ch * 0.36; // pannello cieco in basso
      g.fillStyle = '#4e5254'; g.fillRect(x, y + ch - sp, cw, sp);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 6, y + ch - sp + 6, cw - 12, sp - 12);
      const gl = g.createLinearGradient(0, y, 0, y + ch - sp);
      const pink = r >= 2 && c >= 11 && rnd() < 0.8;
      gl.addColorStop(0, '#b9c3ca'); gl.addColorStop(0.55, '#7d8a93'); gl.addColorStop(1, '#4b555c');
      g.fillStyle = gl; g.fillRect(x, y, cw, ch - sp);
      const k = rnd();
      if (pink) { g.fillStyle = 'rgba(214,150,170,.85)'; g.fillRect(x + 4, y + 4, cw - 8, (ch - sp) * (0.6 + rnd() * 0.35)); }
      else if (k < 0.35) { g.fillStyle = `rgba(236,232,220,${0.7 + rnd() * 0.25})`; g.fillRect(x + 4, y + 4, cw - 8, (ch - sp) * (0.3 + rnd() * 0.65)); } // tende
      else if (k < 0.5) { g.fillStyle = 'rgba(60,58,52,.5)'; g.fillRect(x + 4, y + 4, cw - 8, ch - sp - 8); }
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x + 6, y + 4); g.lineTo(x + 22, y + 4); g.lineTo(x + 6, y + 40); g.fill(); // riflesso
      g.fillStyle = '#b09662'; g.fillRect(x, y, 4, ch); g.fillRect(x + cw - 4, y, 4, ch); // montanti
      g.fillStyle = '#8a7650'; g.fillRect(x + cw / 2 - 1, y, 2, ch - sp);
    }
    for (let r = 0; r <= ROWS; r++) { g.fillStyle = '#c2a76c'; g.fillRect(0, r * ch - 6, COLS * cw, 12); } // fasce marcapiano
  });
  const graffiti = (seed) => canvasTex(256, 256, (g, w, h) => { // saracinesca dipinta
    const r2 = mulberry(seed);
    g.fillStyle = '#9ea2a3'; g.fillRect(0, 0, w, h);
    const cols = ['#2f9a4a', '#f2c230', '#d8402e', '#3a7bd5', '#f08a24', '#1f6a3a', '#ffffff'];
    for (let i = 0; i < 14; i++) { g.fillStyle = cols[Math.floor(r2() * cols.length)]; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(r2() * w, r2() * h, 20 + r2() * 60, 14 + r2() * 40, r2() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.lineWidth = 6; g.strokeStyle = '#111';
    g.font = 'bold 72px Impact, Arial Black, Arial'; g.textAlign = 'center';
    for (let i = 0; i < 2; i++) { const t = ['ART', 'FNT', 'YO', 'SKZ', 'RIVA'][Math.floor(r2() * 5)], x = 60 + r2() * 140, y = 90 + i * 90; g.strokeText(t, x, y); g.fillStyle = cols[Math.floor(r2() * 6)]; g.fillText(t, x, y); }
    for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y, w, 1.5); } // doghe
  });
  const posters = canvasTex(512, 256, (g, w, h) => { // locandine del teatro
    g.fillStyle = '#2b2b2b'; g.fillRect(0, 0, w, h);
    const t = [['STAGIONE TEATRALE', '#8a1c24'], ['CONCERTO', '#1d3f74'], ['CINEMA', '#2e5d3a'], ['COMMEDIA', '#a8741c']];
    t.forEach(([s, c], i) => {
      const x = 8 + i * 126; g.fillStyle = c; g.fillRect(x, 8, 118, h - 16);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText(s, x + 59, 40);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x + 59, 120, 34, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let l = 0; l < 4; l++) g.fillRect(x + 18, 180 + l * 12, 82, 4);
    });
  });
  const seam = canvasTex(128, 128, (g, w, h) => { // lamiera aggraffata
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 2, 0, 1, h); }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
  }, true);
  return { ribbon, graffiti, posters, seam };
}

function palladio(kit, ctx, bd, scene, world, tx) {
  const poly = bd.poly.map(W);
  const edges = edgesOf(poly).filter((e) => e.len > 3);
  const front = edges.reduce((a, e) => (e.N[1] > a.N[1] ? e : a));
  const west = edges.reduce((a, e) => (e.N[0] < a.N[0] ? e : a));
  const G0 = 4.0, G1 = 4.45, FH = 2.85, H = 18.7, BLUE = '#a9c7e6', BLUE2 = '#b8d3ee', WHITE = '#eef0ef', RAIL = '#3a3e42';
  const fl = (k) => G1 + k * FH; // base del piano k (0 = primo piano)
  const shopSigns = ['RISTORANTE', 'PIZZERIA', 'PARRUCCHIERE', 'ABBIGLIAMENTO', 'OTTICA', 'ASSICURAZIONI'];
  let si = 0;
  for (const e of edges) {
    const F = facadeFrame(e.A, e.B, e.N), L = F.len;
    kit.base = F.M;
    // cornicione bianco e piano terra
    kit.box('matte', WHITE, -0.4, L + 0.4, H - 0.7, H, 0, 0.55);
    if (e === front) {
      // primo piano arretrato dietro il terrazzo del bar, poi i nastri
      kit.box('plaster', '#e6e8e8', 0, L, 0, G1, -0.3, 0);
      kit.box('glass', '#2b3338', 0.6, L - 0.6, G1, fl(1), -1.1, -1.0);
      kit.box('matte', '#dfe2e2', 0, L, fl(1) - 0.3, fl(1), -1.1, 0);
      for (let x = 0.4; x <= L - 0.3; x += (L - 0.8) / 5) kit.box('matte', '#e6e8e8', x - 0.2, x + 0.2, G1, fl(1), -1.0, -0.6);
      kit.box('plaster', BLUE, 0, L, fl(1), H - 0.7, -0.3, -0.02);
      tx.planes.push([F, L / 2, (fl(1) + H - 0.7) / 2, 0.02, L - 1.0, H - 0.7 - fl(1), tx.ribbon, { rough: 0.35 }]);
      for (let k = 1; k <= 5; k++) kit.box('matte', '#c2a76c', 0.4, L - 0.4, fl(k) - 0.08, fl(k) + 0.08, 0, 0.1);
      for (const x of [0, L - 0.5]) kit.box('plaster', BLUE2, x, x + 0.5, G1, H - 0.7, 0, 0.35); // testate azzurre
      continue;
    }
    kit.box('plaster', BLUE, 0, L, G1, H - 0.7, -0.3, 0);
    // lesene e finestre strette, una per campata e per piano
    const nb = Math.max(1, Math.round(L / 3.2)), step = L / nb;
    for (let i = 0; i <= nb; i++) kit.box('plaster', BLUE2, i * step - 0.2, i * step + 0.2, G1, H - 0.7, 0, 0.16);
    for (let i = 0; i < nb; i++) for (let k = 0; k < 5; k++) {
      const x = (i + 0.5) * step, y = fl(k) + 0.75;
      kit.box('glass', '#28323a', x - 0.38, x + 0.38, y, y + 1.55, 0, 0.03);
      kit.box('matte', '#f2f2f0', x - 0.45, x + 0.45, y - 0.08, y, 0, 0.12);
      kit.box('matte', '#e2e4e4', x - 0.03, x + 0.03, y, y + 1.55, 0.03, 0.05);
      if (rnd() < 0.3) kit.box('matte', '#ece6d6', x - 0.34, x + 0.34, y + 0.5 + rnd() * 0.6, y + 1.5, 0.01, 0.02);
    }
    // piano terra: vetrine e saracinesche sotto la pensilina
    kit.box('plaster', '#d9dcdc', 0, L, 0, G1, -0.3, 0);
    const ng = Math.max(1, Math.round(L / 4.2)), gs = L / ng;
    const isWest = e === west;
    const mid = Math.floor(ng / 2);
    for (let i = 0; i < ng; i++) {
      const x0 = i * gs + 0.3, x1 = (i + 1) * gs - 0.3, cx = (x0 + x1) / 2;
      kit.box('matte', '#8d9396', i * gs - 0.25, i * gs + 0.25, 0, G0, 0, 0.12); // pilastri
      if (isWest && Math.abs(i - mid) <= 1) { // ingresso del teatro: tre porte a vetri
        kit.box('glass', '#1f2a32', x0, x1, 0, 3.1, -0.02, 0.02);
        for (const x of [x0, cx - 0.02, x1]) kit.box('matte', '#2c2f31', x - 0.05, x + 0.05, 0, 3.1, 0, 0.06);
        kit.box('matte', '#2c2f31', x0, x1, 2.4, 2.48, 0, 0.06);
        kit.box('metal', '#c9a85a', cx - 0.5, cx - 0.1, 1.0, 1.06, 0.06, 0.12);
        kit.box('matte', '#d8d4ca', x0 - 0.2, x1 + 0.2, 0, 0.15, 0, 1.2); // gradino
        if (i === mid) tx.planes.push([F, cx, 3.55, 0.08, gs - 0.5, 0.8, tx.posters]);
        continue;
      }
      if (i % 3 === 1 || !isWest) { // vetrina con insegna
        kit.box('glass', '#26303a', x0, x1, 0.3, 3.0, 0, 0.04);
        kit.box('matte', '#3f4448', x0, x1, 3.0, 3.12, 0, 0.08);
        kit.box('matte', '#3f4448', cx - 0.04, cx + 0.04, 0.3, 3.0, 0.04, 0.07);
        ctx.labels.push([F, cx, 3.45, 0.06, x1 - x0 - 0.2, 0.5, shopSigns[si++ % shopSigns.length], { bg: '#2f4a3a', fg: '#f2ecd8', font: 'bold 64px Arial', w: 1024, h: 140 }]);
      } else {
        tx.planes.push([F, cx, 1.6, 0.03, x1 - x0, 3.2, tx.graffiti[i % tx.graffiti.length]]);
        kit.box('metal', '#8a8f92', x0, x1, 3.2, 3.6, 0, 0.25); // cassonetto
      }
    }
    kit.box('tiles', '#ffffff', -0.5, L + 0.5, 0, 0.06, 0, 2.4); // marciapiede sotto la pensilina
    // pensilina bianca con ringhiera
    kit.box('matte', WHITE, -0.3, L + 0.3, G0, G1, 0, 2.1);
    kit.box('matte', '#c9cccc', -0.3, L + 0.3, G0 - 0.02, G0, 0.3, 2.0);
    for (let x = -0.2; x <= L + 0.2; x += 0.12) kit.box('dark', RAIL, x - 0.02, x + 0.02, G1, G1 + 1.05, 1.95, 1.99);
    kit.box('dark', RAIL, -0.3, L + 0.3, G1 + 1.0, G1 + 1.1, 1.9, 2.05);
    if (isWest) ctx.labels.push([F, L / 2, (G0 + G1) / 2, 2.11, 6, 0.42, 'T E A T R O', { bg: WHITE, fg: '#7a1a20', font: 'bold 96px Georgia', w: 1536, h: 110 }]);
  }
  kit.base = new THREE.Matrix4();
  // mansarda in lamiera con abbaini
  const ob = obb(poly);
  mansardRoof(kit, '#c4c8ca', ob, H, '#dfe2e2', 'seam');
  kit.base = new THREE.Matrix4(); // mansardRoof lascia la base sul riquadro del tetto
  flatCap(kit, 'dark', '#4a4f52', poly, H - 0.05);
}


// ---------------------------------------------------------------- costruzione
// ---------------------------------------------------------------- asilo (scuola materna parrocchiale) e giardino di piazza Mons. Nichele
// Foto dell'utente da via Roma: giardino con prati a spicchi e vialetti in ghiaia, fontana tonda spenta con gradoni,
// mosaico sul bordo e scultura scura al centro; pennone, panchine, magnolie, due grandi tigli, cespugli rossi,
// lampione a due lanterne. Dietro, oltre il parcheggio, l'asilo: ali color pesca con le finestre verde acqua
// e torre d'ingresso in pietra con il portico, la loggia e la scritta consunta.
function asiloTextures() {
  const mosaic = canvasTex(512, 64, (g, w, h) => { // tessere colorate del bordo della fontana
    g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h);
    const cols = ['#c9a45a', '#3e6e9a', '#e9e4d6', '#b3553a', '#6a8a5a', '#d9c9a0', '#2e4a6a', '#a8a39a'];
    for (let y = 1; y < h; y += 8) for (let x = 1 + (y % 16 ? 4 : 0); x < w; x += 8) { g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, y, 6.5, 6.5); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(40,36,30,${rnd() * 0.25})`; g.fillRect(rnd() * w, 0, 3 + rnd() * 10, h); } // sporco della pioggia
  }, true);
  const door = canvasTex(256, 256, (g, w, h) => { // porta vetrata con i disegni dei bambini
    g.fillStyle = '#6e3242'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2228'; g.fillRect(124, 0, 8, h); g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
    for (let i = 0; i < 9; i++) {
      const x = 14 + (i % 3) * 80 + rnd() * 6, y = 20 + Math.floor(i / 3) * 70 + rnd() * 6;
      g.fillStyle = '#f4f0e4'; g.fillRect(x, y, 56, 50);
      for (let k = 0; k < 4; k++) { g.fillStyle = `hsl(${rnd() * 360},70%,55%)`; g.beginPath(); g.arc(x + 10 + rnd() * 36, y + 10 + rnd() * 30, 4 + rnd() * 8, 0, 7); g.fill(); }
      g.fillStyle = '#e8b020'; g.beginPath(); g.arc(x + 46, y + 10, 5, 0, 7); g.fill(); // sole
    }
  });
  return { mosaic, door };
}

function parkBench(kit, M) { // panchina in legno con fianchi in ghisa
  kit.base = M;
  for (const x of [-0.8, 0.8]) { kit.box('dark', '#2c302c', x - 0.04, x + 0.04, 0, 0.45, -0.25, 0.22); kit.box('dark', '#2c302c', x - 0.04, x + 0.04, 0.45, 0.9, 0.18, 0.24); }
  for (let i = 0; i < 4; i++) kit.box('matte', '#7a5534', -0.95, 0.95, 0.42, 0.46, -0.24 + i * 0.11, -0.16 + i * 0.11);
  for (let i = 0; i < 3; i++) kit.box('matte', '#7a5534', -0.95, 0.95, 0.55 + i * 0.12, 0.64 + i * 0.12, 0.2, 0.24);
}

function lanternLamp(kit, M) { // lampione a due lanterne (foto, a sinistra)
  kit.base = M;
  const p = new THREE.CylinderGeometry(0.06, 0.1, 4.6, 8); p.translate(0, 2.3, 0); kit.add('metal', p, '#5d6468');
  kit.box('metal', '#5d6468', -0.75, 0.75, 4.55, 4.62, -0.03, 0.03);
  for (const x of [-0.7, 0.7]) {
    kit.box('metal', '#5d6468', x - 0.02, x + 0.02, 4.3, 4.6, -0.02, 0.02);
    const sh = new THREE.ConeGeometry(0.34, 0.22, 12); sh.translate(x, 4.28, 0); kit.add('metal', sh, '#4a5054');
    const gl = new THREE.SphereGeometry(0.17, 10, 8); gl.translate(x, 4.05, 0); kit.add('glass', gl, '#eef0e6');
  }
}

function asiloPark(kit, scene, world, T, tx) {
  const col = world.collision;
  const O = [-151, -65], th = Math.atan2(0.207, 0.978); // x lungo via Roma (verso est), z verso l'asilo (sud)
  const M = new THREE.Matrix4().makeRotationY(th).setPosition(O[0], 0, -O[1]);
  const at = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(M);
  const Mat = (x, z, r = 0) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(r)));
  const flat = (pts, y, mat, holes = []) => { // poligono locale (x, z) appoggiato a terra
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); g.applyMatrix4(M);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };
  // ghiaia di tutto il giardino
  const grav = T.gravel?.clone(); if (grav) { grav.wrapS = grav.wrapT = THREE.RepeatWrapping; grav.repeat.set(0.35, 0.35); grav.needsUpdate = true; }
  flat([[-25, -7.6], [22.5, -7.6], [18.5, 7.2], [-19.5, 7.2], [-25.5, 1]], 0.06,
    new THREE.MeshStandardMaterial({ color: '#c9c1b0', map: grav || null, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  // marciapiede in lastre di pietra lungo via Roma
  kit.base = M;
  kit.box('tiles', '#ffffff', -26, 23.5, 0, 0.16, -10.4, -7.6);
  kit.box('matte', '#b9b4aa', -26, 23.5, 0, 0.18, -10.55, -10.4); // cordolo

  // prati a spicchi attorno alla fontana: viale centrale, viale trasversale e diagonali verso gli angoli
  const C = [-2, 0], R = 7.6, band = 1.3, axis = 1.4;
  const lawnMat = new THREE.MeshStandardMaterial({ color: '#5f7d3c', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const lawns = [];
  for (const su of [1, -1]) for (const sv of [1, -1]) {
    const ux = su > 0 ? 20.2 : 17.2, vz = sv > 0 ? 6.6 : 7.2; // estensione del quadrante
    const a = Math.atan2(vz, ux), n = [-Math.sin(a), Math.cos(a)];
    // due spicchi convessi (sopra e sotto la diagonale), in coordinate del quadrante (u, v ≥ 0)
    const up = [], lo = [];
    const uAt = (v, k) => (v * n[1] - k) / -n[0]; // u sulla retta n·p = k a quota v
    up.push([axis, (band + axis * -n[0]) / n[1]], [uAt(vz, band), vz], [axis, vz]);
    lo.push([uAt(axis, -band), axis], [ux, axis], [ux, (-band + ux * -n[0]) / n[1]]);
    for (const piece of [up, lo]) {
      // contorno campionato, i punti dentro il cerchio della fontana vengono spinti sul cerchio
      const pts = [];
      for (let i = 0; i < piece.length; i++) {
        const A = piece[i], B = piece[(i + 1) % piece.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.max(1, Math.ceil(l / 0.4));
        for (let j = 0; j < k; j++) {
          let u = A[0] + (B[0] - A[0]) * j / k, v = A[1] + (B[1] - A[1]) * j / k;
          const r = Math.hypot(u, v); if (r < R) { u *= R / r; v *= R / r; }
          pts.push([C[0] + su * u, C[1] + sv * v]);
        }
      }
      if (su * sv < 0) pts.reverse();
      lawns.push(pts);
    }
  }
  for (const pts of lawns) {
    const m = flat(pts, 0.11, lawnMat);
    world.grassSources?.push({ mesh: m, kind: 'park' });
    kit.base = M;
    for (let i = 0; i < pts.length; i++) { // cordolo basso in cemento attorno al prato
      const A = pts[i], B = pts[(i + 1) % pts.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 0.01) continue;
      kit.base = Mat((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, -Math.atan2(B[1] - A[1], B[0] - A[0]));
      kit.box('matte', '#77736a', -l / 2 - 0.03, l / 2 + 0.03, 0, 0.16, -0.06, 0.06);
    }
  }

  // fontana spenta: tre gradoni, vasca rivestita a mosaico, fondo asciutto, scultura scura
  kit.base = Mat(C[0], C[1]);
  [[5.3, 0.16], [4.8, 0.32], [4.3, 0.48]].forEach(([r, h]) => { const g = new THREE.CylinderGeometry(r, r, h, 48); g.translate(0, h / 2, 0); kit.add('matte', g, '#c9c5bb'); });
  {
    const H0 = 0.48, H1 = 1.05, r = 3.6;
    const tex = tx.mosaic.clone(); tex.repeat.set(9, 1); tex.needsUpdate = true;
    const mm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide });
    const p = at(C[0], C[1]);
    for (const rr of [r, r - 0.22]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, H1 - H0, 64, 1, true), mm); c.position.set(p.x, (H0 + H1) / 2, p.z); c.receiveShadow = c.castShadow = true; scene.add(c); }
    const rim = new THREE.RingGeometry(r - 0.25, r + 0.04, 64); rim.rotateX(-Math.PI / 2); rim.translate(0, H1, 0); kit.add('matte', rim, '#d6d1c6');
    const floor = new THREE.CircleGeometry(r - 0.2, 48); floor.rotateX(-Math.PI / 2); floor.translate(0, 0.62, 0); kit.add('matte', floor, '#6f6a60');
    for (let i = 0; i < 40; i++) { const a = rnd() * 7, d = rnd() * 3.1; kit.box('matte', ['#7a5a32', '#8a6a3a', '#5a4a30'][i % 3], Math.cos(a) * d - 0.05, Math.cos(a) * d + 0.05, 0.62, 0.64, Math.sin(a) * d - 0.04, Math.sin(a) * d + 0.04); } // foglie secche
    kit.box('matte', '#55514a', -0.7, 0.7, 0.62, 1.0, -0.6, 0.6);
    const sc = new THREE.CylinderGeometry(0.95, 0.62, 1.7, 4); sc.rotateY(Math.PI / 4); sc.translate(0, 1.85, 0); kit.add('metal', sc, '#3a3935');
    kit.box('metal', '#33322e', -0.9, 0.2, 2.7, 3.0, -0.5, 0.55);
    kit.box('metal', '#33322e', 0.3, 0.85, 1.3, 2.6, 0.55, 0.75);
    const c = at(C[0], C[1]), poly = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; poly.push([c.x + Math.cos(a) * r, c.z + Math.sin(a) * r]); }
    col.addPolygon(poly, 1.1);
  }
  // pennone su basamento in cemento, davanti alla fontana
  {
    const x = -5.2, z = -5.6;
    kit.base = Mat(x, z);
    kit.box('matte', '#c4bfb4', -0.85, 0.85, 0, 0.3, -0.85, 0.85);
    kit.box('matte', '#cfcac0', -0.6, 0.6, 0.3, 0.55, -0.6, 0.6);
    const g = new THREE.CylinderGeometry(0.07, 0.12, 11, 8); g.translate(0, 0.55 + 5.5, 0); kit.add('metal', g, '#a8adb0');
    const p = at(x, z); col.addPolygon(boxPolyRot(p.x, p.z, 0.85, 0.85, th), 0.6);
  }
  // panchine rivolte verso la fontana
  for (const [x, z] of [[4.2, -2.8], [-12.5, -0.6], [-16.5, 3.4], [12.5, 4.8], [-9, -5.8]]) {
    const r = Math.atan2(C[0] - x, C[1] - z) + Math.PI; // il retro verso l'esterno
    parkBench(kit, Mat(x, z, r));
    const p = at(x, z); col.addPolygon(boxPolyRot(p.x, p.z, 0.95, 0.3, th + r), 0.9);
  }
  // lampioni a due lanterne
  for (const [x, z] of [[15, -5.2], [-19, -5.2]]) { lanternLamp(kit, Mat(x, z)); const p = at(x, z); col.addPolygon(boxPolyRot(p.x, p.z, 0.15, 0.15, 0), 5); }
  // alberi: due magnolie scure, due grandi tigli dietro la fontana, alberello fiorito, cespugli rossi (fotinie)
  const tree = (x, z, sp, H, o) => { const p = at(x, z); addTree(sp, p.x, p.z, H, o); col.addPolygon(boxPolyRot(p.x, p.z, 0.3, 0.3, 0), 4); };
  tree(9.5, 3.6, 'broad', 11.5, { w: 0.62, tint: leafTint('#26422a', 0.5) });
  tree(-13.5, 4.4, 'broad', 11, { w: 0.62, tint: leafTint('#26422a', 0.5) });
  tree(4.6, 5.6, 'broad', 15.5, { w: 0.95, tint: leafTint('#7aa642', 0.72) });
  tree(-7.4, 5.9, 'broad', 15, { w: 1.0, tint: leafTint('#7aa642', 0.72) });
  tree(13, -2.6, 'broad', 5.5, { w: 0.9, tint: leafTint('#c9a860', 0.7) });
  tree(19, 1.5, 'broad', 8, { w: 0.9, tint: leafTint('#5f8a3a', 0.65) });
  kit.base = M;
  for (const [x0, z0, n] of [[16, -6.2, 5], [-21.5, 2.5, 4], [-18.2, 5.6, 4], [11, 6.2, 3]]) {
    hedgeBox(kit, x0 - 0.55, x0 + (n - 1) * 0.9 + 0.55, 0, 0.9, z0 - 0.5, z0 + 0.5, 'barberry', { ends: [true, true] }); // crespino rosso
  }
  // auto parcheggiate davanti all'asilo
  [[13.5, '#2a2c30'], [8.2, '#3a3e44'], [-9.5, '#4a5560'], [-14.5, '#e8e8e4'], [-19, '#d8d8d6']].forEach(([x, c], i) => {
    const z = 8.9, r = th + (i % 2 ? Math.PI / 2 : -Math.PI / 2), p = at(x, z);
    const car = makeCarModel(c); car.position.set(p.x, 0, p.z); car.rotation.y = r; addStaticCar(car);
    col.addPolygon(boxPolyRot(p.x, p.z, 0.95, 2.1, r), 1.4);
  });
  kit.base = new THREE.Matrix4();
}

const ASILO_WING = { h: 7.8, floors: 2, groundH: 3.7, wall: '#efc8a0', trim: '#f2e2cc', shutter: '#3f8f8b', shutterType: 'roller', closed: 0.55, frame: '#3f8f8b', roof: 'hip', roofCol: '#b0603f', eave: 0.7, pitch: 0.3, chimneys: 0, winW: 1.9, winH: 1.7, spacing: 3.5, plinth: '#c9a98a', mainDir: [-0.18, 0.98] };
const ASILO_ROOFS = [
  [[-165.5, -79.5], [-153.3, -77.4], [-154.1, -101.1], [-161.5, -102.5]],
  [[-144.7, -75.5], [-132.4, -73.5], [-128.6, -96.7], [-136.6, -98.0]],
  [[-153.3, -81.8], [-143.9, -80.2], [-141, -85.4], [-156.1, -88.5]],
];

function asiloTower(kit, ctx, bd, scene, tx) { // torre d'ingresso in pietra
  const poly = bd.poly.map(W), H = 10.4, ST = '#c3beb2', YEL = '#e6c35a';
  const edges = edgesOf(poly);
  const front = edges.reduce((a, e) => (e.N[1] < a.N[1] ? e : a));
  for (const e of edges) {
    if (e === front) continue;
    const F = facadeFrame(e.A, e.B, e.N); kit.base = F.M;
    kit.box('concrete', ST, 0, F.len, 0, H, -0.3, 0);
  }
  const F = facadeFrame(front.A, front.B, front.N), L = F.len;
  kit.base = F.M;
  const p0 = 2.0, p1 = L - 2.0;
  kit.box('matte', '#9f9a8e', -0.05, L + 0.05, 0, 0.4, -0.3, 0.05);                 // zoccolo
  kit.box('concrete', ST, 0, p0, 0.4, H, -0.3, 0);                                    // pilastri
  kit.box('concrete', ST, p1, L, 0.4, H, -0.3, 0);
  for (const [x0, x1] of [[0, p0], [p1, L]]) for (let y = 1.6; y < H; y += 1.2) kit.box('dark', '#8f8a80', x0, x1, y - 0.015, y + 0.015, 0, 0.012); // giunti delle lastre
  // portico d'ingresso
  kit.box('plaster', YEL, p0, p1, 0, 3.3, -2.0, -1.8);
  for (const x of [p0, p1 - 0.1]) kit.box('plaster', YEL, x, x + 0.1, 0, 3.3, -1.8, -0.3);
  kit.box('concrete', ST, p0, p1, 3.3, 4.1, -2.0, 0.15);                              // architrave e solaio della loggia
  ctx.planes.push([F, L / 2, 1.3, -1.78, 1.9, 2.5, tx.door]);
  kit.box('dark', '#3a2228', L / 2 - 1.0, L / 2 + 1.0, 2.55, 2.65, -1.8, -1.74);
  kit.box('matte', '#d8d2c4', p0, p1, 0, 0.12, -2.0, 0);
  for (let i = 0; i < 3; i++) kit.box('matte', '#d4cfc4', p0 - 0.4, p1 + 0.4, 0, 0.12 * (3 - i), 0.05 + i * 0.4, 0.45 + i * 0.4); // gradini
  // loggia al primo piano
  kit.box('plaster', YEL, p0, p1, 4.1, 6.9, -1.5, -1.3);
  for (const x of [p0, p1 - 0.1]) kit.box('plaster', YEL, x, x + 0.1, 4.1, 6.9, -1.3, -0.3);
  kit.box('glass', '#2a3236', L / 2 - 1.1, L / 2 + 1.1, 4.4, 6.4, -1.3, -1.26);
  for (const x of [L / 2 - 1.1, L / 2, L / 2 + 1.1]) kit.box('matte', '#3f8f8b', x - 0.05, x + 0.05, 4.4, 6.4, -1.3, -1.22);
  kit.box('concrete', '#d2cec4', p0, p1, 4.1, 5.15, -0.2, 0.05);                       // parapetto
  kit.box('matte', '#e2ded4', p0 - 0.05, p1 + 0.05, 5.15, 5.25, -0.25, 0.1);
  kit.box('concrete', ST, p0, p1, 6.9, H, -0.3, 0);
  kit.box('plaster', '#e9e2cc', p0, p1, 6.8, 6.9, -1.5, -0.3);                       // soffitto della loggia
  // scritta consunta e macchie scure in cima
  ctx.labels.push([F, L / 2, 8.35, 0.02, 6.2, 0.7, 'SCUOLA MATERNA', { fg: 'rgba(70,66,58,0.55)', font: 'bold 92px Georgia', spacing: 14, w: 1024, h: 120 }]);
  kit.box('matte', '#9a968a', -0.08, L + 0.08, H - 0.6, H, 0.0, 0.03);
  kit.box('matte', '#d6d2c8', -0.15, L + 0.15, H, H + 0.22, -0.3, 0.15);               // cornice
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'matte', '#8a8478', poly, H + 0.05);
  { // antenna sul tetto
    const ob = obb(poly); kit.base = ob.M;
    kit.box('metal', '#9aa0a4', -0.03, 0.03, H, H + 2.2, -0.03, 0.03);
    for (const [y, w] of [[H + 1.6, 0.7], [H + 1.9, 0.5], [H + 2.15, 0.35]]) kit.box('metal', '#9aa0a4', -w, w, y - 0.015, y + 0.015, -0.015, 0.015);
    kit.base = new THREE.Matrix4();
  }
  // fascia rossa sull'ala est accanto alla torre e ringhiere della rampa davanti all'ala ovest
  const inv = F.M.clone().invert();
  const loc = (p) => new THREE.Vector3(p[0], 0, -p[1]).applyMatrix4(inv);
  const eW = loc([-144.7, -75.5]), wW = loc([-153.3, -77.4]);
  kit.base = F.M;
  const xr = Math.max(L, eW.x);
  kit.box('plaster', '#a4554a', xr, xr + 2.0, 0.35, 7.6, eW.z - 0.02, eW.z + 0.07);
  kit.box('plaster', '#d98e86', Math.min(0, wW.x) - 1.6, Math.min(0, wW.x), 0.35, 2.4, wW.z - 0.02, wW.z + 0.07);
  railing(kit, -9, -0.3, 0.05, 1.4, 1.0, 0.12, '#2a2a2a');
  railing(kit, L + 0.3, L + 2.6, 0.05, 1.4, 1.0, 0.12, '#2a2a2a');
  kit.box('matte', '#cfcac0', -9, -0.3, 0, 0.1, 0, 1.4);                                // rampa
  kit.base = new THREE.Matrix4();
  return F;
}

// ---------------------------------------------------------------- complesso salmone tra via Roma, via Dante e piazza del Sagrato
// Tre foto dell'utente (2025): blocco a tre piani con le persiane verdi e i negozi (orologi, gioielli) all'angolo ovest,
// corpo a due piani della banca con il portico a pilastri e le finestre alte a coppie, corte interna aperta verso via Roma
// con i corpi bassi e i balconi in fondo; davanti il piazzale lastricato con le auto. A ovest il lotto chiuso dal muretto
// rosa con la rete coperta di teli bianchi, gli alberi capitozzati, la bacheca coi manifesti e il cartello del parcheggio;
// poi la stradina di servizio e l'asilo. Sull'angolo verso la rotatoria: cartelli, panche in legno, cestino, paletti.
const CX = { A: 367676205, B: 367673847, C: 367675894, D: 367671010, E: 367670208, F: 367676015, G: 367673184 };
for (const id of Object.values(CX)) DETAILED.add(id);
SPEC_H.set(CX.A, 10.2); SPEC_H.set(CX.B, 10.2); SPEC_H.set(CX.E, 8.2); SPEC_H.set(CX.F, 8.2); SPEC_H.set(CX.G, 8.2); SPEC_H.set(CX.C, 7.6); SPEC_H.set(CX.D, 7.6);
const CX_AB = [[-100.3, -49.7], [-90.2, -47.8], [-84.7, -75.5], [-82.5, -82.6], [-85.6, -82.7], [-93.7, -83.0], [-99.7, -52.7]];
const CX_EFG = [[-81.6, -37.2], [-64.2, -33.8], [-63.8, -36.0], [-61.7, -46.6], [-62.4, -46.7], [-58.2, -68.3], [-57.6, -71.3], [-70.1, -73.7], [-74.8, -49.0], [-79.1, -49.9], [-81.2, -39.5]];
const CX_CD = [[-85.4, -72.3], [-70.9, -69.6], [-70.3, -72.8], [-70.1, -73.7], [-56.9, -71.1], [-55.3, -79.2], [-72.4, -82.2], [-82.5, -82.6], [-84.7, -75.5]];
const SALMON = '#e6ab8c', STRIM = '#f0e2d2', SROOF = '#8f5546', SGREEN = '#2f6b4c';

function cxShops(kit, d) { // negozi del blocco a tre piani (foto 2): insegne a cassonetto bianche, orologio digitale
  const { L, groundH, ctx, F } = d;
  const signs = [['Argenteria', 'italic bold 70px Georgia'], ['OROLOGI', 'bold 74px Arial'], ['GIOIELLI', 'bold 74px Arial']];
  signs.forEach(([t, font], i) => {
    const x = L * (0.36 + i * 0.24);
    kit.box('dark', '#2a2a2a', x - 1.05, x + 1.05, groundH - 0.72, groundH - 0.22, 0.05, 0.2);
    ctx.labels.push([F, x, groundH - 0.47, 0.21, 1.95, 0.42, t, { bg: '#f6f6f2', fg: '#1e1e1e', font, w: 768, h: 160 }]);
  });
  const x = L * 0.12;
  kit.box('dark', '#1a1a1a', x - 0.55, x + 0.55, groundH - 0.62, groundH - 0.3, 0.05, 0.14);
  ctx.labels.push([F, x, groundH - 0.46, 0.15, 0.6, 0.24, '19.4', { bg: '#1a1a1a', fg: '#ff3a2a', font: 'bold 100px "Courier New", monospace', w: 256, h: 100 }]);
  for (const vx of [0.6, L - 1.2]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) // grigliati di aerazione
    kit.box('dark', '#7a5446', vx + i * 0.2, vx + i * 0.2 + 0.1, d.groundH + d.floorH * 2 - 0.2 + j * 0.2, d.groundH + d.floorH * 2 - 0.1 + j * 0.2, -0.02, 0.01);
}
function cxBank(kit, d) { // banca sotto il portico (foto 2, 3): vetrate, insegne a cassonetto, condizionatori sul tetto
  const { L, groundH, ctx, F } = d;
  const np = Math.max(1, Math.round(L / 2.9)), st = L / np, zb = -2.5 + 0.02;
  for (let i = 0; i < np; i++) {
    const x0 = i * st + 0.45, x1 = (i + 1) * st - 0.45;
    kit.box('glass', '#26303a', x0, x1, 0.12, groundH - 0.55, zb, zb + 0.05);
    kit.box('dark', '#4a4f55', x0 - 0.06, x1 + 0.06, groundH - 0.6, groundH - 0.5, zb, zb + 0.08);
    for (const x of [x0, (x0 + x1) / 2, x1]) kit.box('dark', '#4a4f55', x - 0.04, x + 0.04, 0.12, groundH - 0.55, zb, zb + 0.08);
    kit.box('matte', '#cfc8bc', x0 - 0.1, x1 + 0.1, 0, 0.12, zb, zb + 0.3);
  }
  for (const fx of [0.3, 0.72]) {
    const x = L * fx;
    kit.box('matte', '#eef0f2', x - 1.0, x + 1.0, groundH - 0.75, groundH - 0.35, -0.05, 0.08);
    ctx.labels.push([F, x, groundH - 0.55, 0.09, 1.9, 0.34, 'BANCA', { bg: '#eef0f2', fg: '#1f3f7a', font: 'bold 84px Georgia', w: 768, h: 140 }]);
  }
  kit.box('matte', '#d9dcdc', L * 0.55, L * 0.55 + 1.2, 8.2, 8.9, -3.5, -2.6);
  kit.box('matte', '#d9dcdc', L * 0.55 + 1.4, L * 0.55 + 2.4, 8.2, 8.8, -3.5, -2.7);
  kit.box('dark', '#4a4a48', L * 0.55 + 0.1, L * 0.55 + 1.1, 8.35, 8.75, -2.59, -2.57);
  kit.box('dark', '#8a8a86', L * 0.2, L * 0.2 + 0.08, 8.2, 9.6, -3, -2.92); // antenna
}
function cxCourt(kit, d) { // fondo della corte: vasi con piante e ombrellone bianco (foto 2)
  const { L } = d;
  for (const x of [L * 0.3, L * 0.38, L * 0.62]) {
    kit.box('matte', '#cfc8bc', x - 0.35, x + 0.35, 0, 0.55, 0.6, 1.3);
    const b = new THREE.IcosahedronGeometry(0.45, 0); b.translate(x, 0.95, 0.95); kit.add('leaf', b, '#4f7a34');
  }
  const x = L * 0.5;
  kit.box('metal', '#d8d8d4', x - 0.03, x + 0.03, 0, 2.4, 2.2, 2.26);
  const u = new THREE.ConeGeometry(1.3, 0.5, 8, 1, true); u.translate(x, 2.45, 2.23); kit.add('matte', u, '#f2f0ea');
}
const CX_SPECS = {
  AB: { h: 10.2, floors: 3, groundH: 3.6, ground: 'shops', noShopSigns: true, wall: SALMON, trim: STRIM, shutter: SGREEN, shutterType: 'wood', closed: 0.55, winW: 0.85, winH: 1.5, spacing: 1.9, roof: 'hip', roofCol: SROOF, eave: 0.6, pitch: 0.26, chimneys: 1, plinth: '#efe6d6', mainDir: [-0.19, 0.98], decorate: cxShops },
  EFG: { skipEdge: danteWestEdge, h: 8.2, floors: 2, groundH: 3.9, ground: 'portico', noShopSigns: true, porticoDepth: 2.5, bay: 2.9, wall: SALMON, trim: STRIM, shutter: null, frame: '#6a4a3a', winW: 0.62, winH: 2.1, spacing: 1.35, roof: 'hip', roofCol: SROOF, eave: 0.6, pitch: 0.22, chimneys: 0, plinth: '#efe6d6', mainDir: [-0.19, 0.98], decorate: cxBank,
    roofParts: [[[-81.6, -37.2], [-64.2, -33.8], [-61.7, -46.6], [-79.1, -49.9]], [[-74.8, -49.0], [-61.7, -46.6], [-57.6, -71.3], [-70.1, -73.7]]] },
  CD: { skipEdge: danteWestEdge, h: 7.6, floors: 2, groundH: 3.4, wall: SALMON, trim: STRIM, shutter: SGREEN, shutterType: 'wood', closed: 0.4, longBalcony: [1], balconyDepth: 1.2, railCol: '#3e6a4a', roof: 'hip', roofCol: SROOF, eave: 0.6, pitch: 0.26, chimneys: 1, plinth: '#efe6d6', mainDir: [-0.19, 0.98], decorate: cxCourt },
};

function signCanvas(kind) {
  return canvasTex(128, 128, (g, w, h) => {
    if (kind === 'giveWay') {
      g.fillStyle = '#d0202a'; g.beginPath(); g.moveTo(4, 10); g.lineTo(124, 10); g.lineTo(64, 120); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(26, 22); g.lineTo(102, 22); g.lineTo(64, 92); g.fill();
    } else if (kind === 'roundabout') {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#1d5bb5'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 9;
      for (let k = 0; k < 3; k++) { const a0 = (k / 3) * Math.PI * 2; g.beginPath(); g.arc(64, 64, 30, a0, a0 + 1.4); g.stroke(); const ax = 64 + Math.cos(a0 + 1.5) * 30, ay = 64 + Math.sin(a0 + 1.5) * 30; g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, 9, 0, 7); g.fill(); }
    } else if (kind === 'parking') {
      g.fillStyle = '#1d5bb5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#fff'; g.font = 'bold 74px Arial'; g.textAlign = 'center'; g.fillText('P', 64, 74);
      g.fillRect(44, 96, 56, 8); g.beginPath(); g.moveTo(26, 100); g.lineTo(48, 86); g.lineTo(48, 114); g.fill();
    }
  });
}
function cxPoster() {
  return canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#333'; g.font = '13px Arial'; g.textAlign = 'center';
    for (let i = 0; i < 9; i++) g.fillRect(50 + rnd() * 20, 40 + i * 14, 120 + rnd() * 30, 4);
    g.fillStyle = '#1d3f8a'; g.font = 'bold 22px Arial'; g.fillText('SPETTACOLO', w / 2, 230); g.font = 'bold 18px Arial'; g.fillText('SABATO ORE 20.45', w / 2, 256);
    g.fillStyle = '#7a1a20'; g.font = 'italic bold 40px Georgia'; g.fillText('Teatro', w / 2, 320);
  });
}

function complesso(kit, ctx, scene, world, T, B) {
  const col = world.collision;
  // edifici
  const parts = [[CX.A, CX_AB, CX_SPECS.AB, [CX.B]], [CX.F, CX_EFG, CX_SPECS.EFG, [CX.E, CX.G]], [CX.C, CX_CD, CX_SPECS.CD, [CX.D]]];
  for (const [id, poly, s, others] of parts) {
    const bd = B.get(id); if (!bd) continue;
    palazzo(kit, ctx, { ...bd, poly }, s);
    for (const b of [bd, ...others.map((o) => B.get(o)).filter(Boolean)]) { b.h = s.h + 1.6; if (b.collider) b.collider.height = b.h; }
  }
  // piazzale lastricato davanti al complesso e nella corte (foto 2, 3)
  {
    const pts = [[-100.6, -42.6], [-89, -38], [-80, -32.7], [-71, -27.3], [-62.5, -27.8], [-64.2, -33.8], [-81.6, -37.2], [-81.2, -39.5], [-79.1, -49.9], [-74.8, -49.0], [-70.9, -69.6], [-85.4, -72.3], [-90.2, -47.8], [-100.3, -49.7]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2);
    g.rotateX(-Math.PI / 2); g.translate(0, 0.16, 0);
    kit.base = new THREE.Matrix4(); kit.add('tiles', g, '#e8dcd4');
  }
  // auto parcheggiate a pettine davanti ai negozi e alla corte
  [[-97.5, -45.2, '#3a3e44'], [-94.6, -44.6, '#e8e8e4'], [-88.2, -42.6, '#f0f0ec'], [-85.4, -42.0, '#d8d8d6'], [-82.6, -41.3, '#b02a2a']].forEach(([x, y, c], i) => {
    const r = 0.19 + (i % 2 ? Math.PI : 0), car = makeCarModel(c);
    car.position.set(x, 0, -y); car.rotation.y = r; addStaticCar(car);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, r), 1.4);
  });

  // lotto recintato a ovest: muretto rosa macchiato, rete coperta da teli, pilastri, siepe lungo la stradina
  const fence = [[-100.6, -49.4], [-99.9, -42.4], [-106.3, -44.7], [-111.9, -46.4], [-120.2, -48.6]];
  const seg = (A, B, fn) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(A[0], 0, -A[1]);
    fn(L);
    col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.2, Math.atan2(dy, dx)), 2);
  };
  for (let i = 1; i < fence.length; i++) seg(fence[i - 1], fence[i], (L) => {
    kit.box('plaster', '#d8978a', 0, L, 0, 0.85, -0.15, 0.15);
    for (let x = 0.2; x < L - 0.3; x += 0.7 + rnd() * 0.8) kit.box('plaster', ['#a56c62', '#b97d72', '#8f5e56'][Math.floor(rnd() * 3)], x, x + 0.3 + rnd() * 0.6, 0.02, 0.25 + rnd() * 0.5, 0.15, 0.16); // colature
    kit.box('matte', '#c98d80', -0.02, L + 0.02, 0.85, 0.92, -0.18, 0.18);
    const n = Math.max(1, Math.round(L / 2.6)), st = L / n;
    for (let k = 0; k < n; k++) {
      const x0 = k * st + 0.12, x1 = (k + 1) * st - 0.12;
      for (let x = x0 + 0.06; x < x1; x += 0.1) kit.box('metal', '#3a5440', x - 0.007, x + 0.007, 0.95, 1.95, -0.007, 0.007);
      for (const yy of [0.97, 1.45, 1.93]) kit.box('dark', '#2f4a36', x0, x1, yy - 0.02, yy + 0.02, -0.02, 0.02);
      if (rnd() < 0.85) kit.box('matte', '#e9e7e1', x0 + 0.03, x1 - 0.03, 1.0, 1.9, 0.015, 0.035);
      if (rnd() < 0.6) kit.box('matte', '#c8322a', (x0 + x1) / 2 - 0.2, (x0 + x1) / 2 + 0.2, 1.62, 1.72, 0.036, 0.04);
      kit.box('dark', '#2f4a36', x0 - 0.04, x0 + 0.04, 0.92, 2.0, -0.04, 0.04);
    }
    for (const x of [0, L]) { kit.box('plaster', '#d9988a', x - 0.28, x + 0.28, 0, 2.25, -0.28, 0.28); kit.box('matte', '#e2b2a6', x - 0.33, x + 0.33, 2.25, 2.35, -0.33, 0.33); }
  });
  kit.base = new THREE.Matrix4();
  kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(-11, -0.33)).setPosition(-120.3, 0, 50);
  hedgeBox(kit, -0.4, 11.4, 0, 1.9, -0.6, 0.6, 'laurel', { ends: [true, true] });
  kit.base = new THREE.Matrix4();
  col.addPolygon(boxPolyRot(-120.5, 55.5, 0.5, 5.5, 0), 1.6);
  { // stradina di servizio (foto 1): il prato del giardino dell'asilo arriva fino al bordo, col cordolo; niente terra vuota
    const lawn = [[-130.6, -52.9], [-124.85, -50.4], [-124.5, -55.7], [-129.6, -68.2], [-131.4, -68.2]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(lawn.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.1, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5f7d3c', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
    m.receiveShadow = true; scene.add(m); world.grassSources?.push({ mesh: m, kind: 'park' });
    const kerb = [[-124.85, -50.4], [-124.5, -55.7], [-129.6, -68.2]];
    for (let i = 1; i < kerb.length; i++) {
      const A = kerb[i - 1], Bp = kerb[i], dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy);
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#c9c5bc', -0.1, L + 0.1, 0, 0.16, -0.08, 0.08);
    }
    kit.base = new THREE.Matrix4();
    // marciapiede di via Roma che prosegue sopra l'imbocco della stradina (passo carraio)
    // e davanti al muretto del lotto, fino al piazzale del complesso (foto 1)
    for (const walk of [[[-130.5, -49.3], [-120.3, -46.7], [-120.3, -48.7], [-124.85, -50.4], [-130.6, -52.9]],
      [[-120.3, -46.7], [-112.5, -44.75], [-106.9, -43.0], [-100.5, -40.6], [-100.3, -42.5], [-106.3, -44.65], [-111.9, -46.35], [-120.3, -48.6]]]) {
      const gw = new THREE.ShapeGeometry(new THREE.Shape(walk.map(([x, y]) => new THREE.Vector2(x, y))));
      const uv = gw.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2);
      gw.rotateX(-Math.PI / 2); gw.translate(0, 0.17, 0);
      kit.add('tiles', gw, '#e6ddd2');
    }
    // magnolia sull'angolo del giardino, accanto alla stradina
    addTree('broad', -128.2, 56.5, 7, { w: 0.9, tint: leafTint('#3f5f2c', 0.6) }); col.addPolygon(boxPolyRot(-128.2, 56.5, 0.3, 0.3, 0), 4);
  }
  { // prato del lotto
    const pts = [[-120.4, -48.9], [-100.9, -43.4], [-100.6, -49.5], [-99.7, -52.7], [-95.5, -74], [-124.6, -67], [-121, -56]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, 0.09, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a7638', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.receiveShadow = true; scene.add(m); world.grassSources?.push({ mesh: m, kind: 'grass' });
  }
  for (const [x, y, H, w, c] of [[-105.5, -52, 9.5, 0.85, '#7aa642'], [-112, -55, 10, 0.95, '#7aa642'], [-117.5, -53.5, 8, 0.8, '#86a85a'], [-108, -62, 8.5, 0.9, '#6f9a3a']]) {
    addTree('broad', x, -y, H, { w, tint: leafTint(c, 0.7) }); col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 4);
  }
  // bacheca bianca coi manifesti, sul filo del muretto
  {
    const x = -108.9, y = -45.1, r = Math.atan2(-1.7, -5.6);
    const F = { M: new THREE.Matrix4().makeRotationY(r).setPosition(x, 0, -y) };
    kit.base = F.M;
    kit.box('matte', '#ecebe6', -0.75, 0.75, 0, 2.55, -0.15, 0.15);
    kit.box('matte', '#d9d8d2', -0.8, 0.8, 2.55, 2.65, -0.18, 0.18);
    kit.box('dark', '#5a5a58', -0.1, 0.1, 2.65, 2.8, -0.05, 0.05);
    kit.base = new THREE.Matrix4();
    texPlane(scene, F, 0, 1.45, 0.16, 1.1, 1.65, cxPoster());
    col.addPolygon(boxPolyRot(x, -y, 0.8, 0.25, r), 2.6);
  }
  // palo coi cartelli: parcheggio, e palo con le indicazioni dei negozi; palo della luce in cemento
  const post = (x, y, h, col_ = '#8a9096') => { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('metal', col_, -0.04, 0.04, 0, h, -0.04, 0.04); kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.12, 0.12, 0), 3); };
  const face = (x, y, h, rotY, w, hh, tex, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true, alphaTest: 0.3, side: o.double ? THREE.DoubleSide : THREE.FrontSide }));
    m.matrixAutoUpdate = false; m.matrix.makeRotationY(rotY).setPosition(x, 0, -y).multiply(new THREE.Matrix4().makeTranslation(0, h, 0.03)); scene.add(m);
  };
  post(-103.2, -43.0, 2.6); face(-103.2, -43.0, 2.2, Math.PI + 0.36, 0.6, 0.6, signCanvas('parking'));
  post(-99.2, -41.4, 5.4);
  const roRot = Math.PI + 0.36; // cartelli rivolti verso la via, frecce verso ovest (foto 1)
  face(-99.2, -41.4, 4.75, roRot, 1.5, 0.5, textTex('AGENZIA VIAGGI \u2192', { bg: '#f2c81e', fg: '#1d3f8a', font: 'bold 70px Arial', w: 768, h: 256 }), { double: true });
  face(-99.2, -41.4, 4.05, roRot, 1.5, 0.6, textTex('PANIFICIO', { bg: '#f6f4ee', fg: '#7a3a22', font: 'bold 96px Georgia', w: 768, h: 192 }), { double: true });
  face(-99.2, -41.4, 3.6, roRot, 1.5, 0.3, textTex('PASTICCERIA \u2192', { bg: '#2a2a2a', fg: '#f6f4ee', font: 'bold 84px Arial', w: 768, h: 150 }), { double: true });
  {
    kit.base = new THREE.Matrix4().makeTranslation(-102.6, 0, 42.2);
    const g = new THREE.CylinderGeometry(0.12, 0.2, 9.5, 8); g.translate(0, 4.75, 0); kit.add('matte', g, '#b8b4aa');
    kit.box('dark', '#4a4a48', -0.7, 0.7, 8.9, 9.0, -0.05, 0.05);
    kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(-102.6, 42.2, 0.2, 0.2, 0), 9);
    const pts = []; for (const [bx, by] of [[-124, -45.2], [-95, -48.6]]) for (const off of [-0.5, 0.5]) for (let k = 0; k < 8; k++) {
      const t0 = k / 8, t1 = (k + 1) / 8, sag = (t) => 8.95 - Math.sin(t * Math.PI) * 0.5 - (bx === -95 ? t * 0.6 : 0);
      const ax = -102.6 + off, az = 42.2;
      pts.push(ax + (bx - ax) * t0, sag(t0), az + (-by - az) * t0, ax + (bx - ax) * t1, sag(t1), az + (-by - az) * t1);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#2a2a2a' })));
  }

  // angolo verso la rotatoria (foto 3): dare precedenza + rotatoria, panche in legno, cestino, paletti, cavalletto
  post(-72.6, -29.4, 2.9);
  face(-72.6, -29.4, 2.75, -1.21, 0.7, 0.62, signCanvas('giveWay'), { double: false });
  face(-72.6, -29.4, 2.05, -1.21, 0.6, 0.6, signCanvas('roundabout'));
  for (const [x, y] of [[-69.5, -31.2], [-67.2, -30.4]]) {
    kit.base = new THREE.Matrix4().makeRotationY(0.36).setPosition(x, 0, -y);
    kit.box('matte', '#8a8a84', -0.8, 0.8, 0, 0.12, -0.25, 0.25);
    for (let k = 0; k < 5; k++) kit.box('matte', '#8a6a48', -0.8, 0.8, 0.12 + k * 0.07, 0.17 + k * 0.07, -0.22, 0.22);
    kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.8, 0.25, 0.36), 0.5);
  }
  kit.base = new THREE.Matrix4().makeTranslation(-65.4, 0, 32.6);
  { const g = new THREE.CylinderGeometry(0.28, 0.25, 0.9, 12); g.translate(0, 0.45, 0); kit.add('matte', g, '#2f5fa8'); }
  kit.base = new THREE.Matrix4().makeRotationY(0.36).setPosition(-73.4, 0, 30.6);
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.7, 1.0, 0.04); g.rotateX(s * 0.2); g.translate(0, 0.5, s * 0.1); kit.add('dark', g, '#2a2a2a'); }
  for (const [x, y] of [[-74.5, -30.4], [-75.6, -31.6], [-70.8, -27.2]]) {
    kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
    const g = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8); g.translate(0, 0.5, 0); kit.add('dark', g, '#2a2a2a');
    kit.box('matte', '#f0f0ea', -0.065, 0.065, 0.78, 0.86, -0.065, 0.065);
    col.addPolygon(boxPolyRot(x, -y, 0.1, 0.1, 0), 1);
  }
  kit.base = new THREE.Matrix4();
}

// ---------------------------------------------------------------- parco della villa bianca, a nord del Duomo (via Marconi / via Giovanni XXIII)
// Ricostruito da cinque foto di riferimento: muretto grezzo con la cancellata arrugginita, cancello a quattro pilastri
// (pigne all'interno, vasi all'esterno), angolo curvo sulla rotonda col grande cedro piangente, viale di ghiaia bianca,
// cedri, abete, latifoglie, faggio rosso, tamerice rosa, alberi secchi; sul lato di via Giovanni XXIII la villetta col fotovoltaico.
const VILLA_LODGE = 367670957;
DETAILED.add(VILLA_LODGE); SPEC_H.set(VILLA_LODGE, 3.4);
const VP = { // tracciati in dati (x est, y nord)
  marconiW: [[-40.75, 11.06], [-31.68, 15.51], [-9.77, 27.05]],        // muro su via Marconi, a ovest del cancello
  marconiE: [[-0.51, 32.23], [19.05, 43.37], [32.13, 51.11]],          // e a est, fino al cancello verde del vicino
  gate: [-5.14, 29.64], gateDir: [0.873, 0.488],
  corner: [[-40.75, 11.06], [-52.6, 5.2], [-55.49, 18]],               // curva sulla rotonda (Bézier quadratica)
  giovS: [[-55.49, 18], [-65.34, 65.5]],                               // via Giovanni XXIII, parco
  giovLodge: [[-65.34, 65.5], [-66.79, 72.5], [-70.52, 90.5], [-70.95, 92.57]], // villetta
  giovN: [[-70.95, 92.57], [-72.74, 106]],
  east: [[32.13, 51.11], [34, 60], [33.5, 80], [14, 118], [10, 126]],  // siepe alta verso le case dietro il Duomo
  front: [-44.5, 104],                                                 // davanti alla loggia della villa
};
const RUST = '#5e3f2c';

function parkWall(kit, col, pts, rand) { // muretto in cemento grezzo, macchie di muschio, copertina e cancellata in ferro
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1], Bp = pts[i], dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy);
    if (L < 0.05) continue;
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(A[0], 0, -A[1]);
    kit.box('concrete', '#a9a59c', -0.02, L + 0.02, 0, 0.8, -0.18, 0.18);
    kit.box('matte', '#6f6d60', -0.02, L + 0.02, 0, 0.18 + rand() * 0.1, -0.186, 0.186); // piede annerito
    for (let x = rand() * 2; x < L - 0.4; x += 1.5 + rand() * 2.5) kit.box('matte', ['#7d7b6c', '#878473', '#6a6a5c'][Math.floor(rand() * 3)], x, x + 0.4 + rand() * 1.2, 0.15, 0.4 + rand() * 0.35, -0.188, 0.188); // colature
    kit.box('matte', '#b8b4aa', -0.04, L + 0.04, 0.8, 0.88, -0.22, 0.22);
    for (let x = 0.06; x < L - 0.03; x += 0.12) kit.box('dark', RUST, x - 0.011, x + 0.011, 0.88, 2.16, -0.011, 0.011);
    kit.box('dark', RUST, 0, L, 1.95, 2.0, -0.022, 0.022);
    kit.box('dark', RUST, 0, L, 0.96, 1.0, -0.02, 0.02);
    const np = Math.max(1, Math.round(L / 2.4));
    for (let k = 0; k <= np; k++) { // montanti più spessi, con il puntone verso l'interno ogni tanto
      const x = (k / np) * L;
      kit.box('dark', RUST, x - 0.03, x + 0.03, 0.88, 2.2, -0.03, 0.03);
      if (k % 2 === 1) { const g = new THREE.BoxGeometry(0.03, 1.35, 0.03); g.rotateX(-0.5); g.translate(x, 1.45, -0.33); kit.add('dark', g, RUST); }
    }
    col.addPolygon(boxPolyRot((A[0] + Bp[0]) / 2, -(A[1] + Bp[1]) / 2, L / 2 + 0.05, 0.25, Math.atan2(dy, dx)), 2.2);
  }
  kit.base = new THREE.Matrix4();
}

function villaGate(kit, col) { // cancello d'ingresso su via Marconi (foto 1, 5)
  const [gx, gy] = VP.gate, [ux, uy] = VP.gateDir, a = Math.atan2(uy, ux);
  const base = new THREE.Matrix4().makeRotationY(a).setPosition(gx, 0, -gy); // x lungo il muro, +z verso la strada
  kit.base = base;
  const STONE = '#aaa69c';
  const pil = (px, top) => {
    kit.box('concrete', '#9c988e', px - 0.42, px + 0.42, 0, 0.55, -0.42, 0.42);
    kit.box('matte', '#b3afa5', px - 0.46, px + 0.46, 0.55, 0.62, -0.46, 0.46);
    kit.box('concrete', STONE, px - 0.32, px + 0.32, 0.62, 3.0, -0.32, 0.32);
    kit.box('matte', '#8d8a80', px - 0.325, px + 0.325, 0.62, 1.25, -0.325, 0.325); // macchia di umidità
    kit.box('matte', '#b8b4aa', px - 0.36, px + 0.36, 2.72, 2.8, -0.36, 0.36);
    kit.box('matte', '#b8b4aa', px - 0.4, px + 0.4, 3.0, 3.12, -0.4, 0.4);
    kit.box('matte', '#a8a49a', px - 0.46, px + 0.46, 3.12, 3.26, -0.46, 0.46);
    if (top === 'pigna') {
      kit.box('matte', '#a19d93', px - 0.2, px + 0.2, 3.26, 3.4, -0.2, 0.2);
      const g = new THREE.IcosahedronGeometry(0.26, 1); g.scale(1, 1.75, 1); g.translate(px, 3.8, 0); kit.add('matte', g, '#86765a');
      const t = new THREE.ConeGeometry(0.07, 0.18, 6); t.translate(px, 4.3, 0); kit.add('matte', t, '#7a6a50');
    } else {
      const b = new THREE.CylinderGeometry(0.12, 0.16, 0.12, 10); b.translate(px, 3.32, 0); kit.add('matte', b, '#9a8f78');
      const u = new THREE.CylinderGeometry(0.24, 0.12, 0.42, 12); u.translate(px, 3.59, 0); kit.add('matte', u, '#9a8f78');
      const l = new THREE.SphereGeometry(0.13, 10, 6); l.scale(1, 0.8, 1); l.translate(px, 3.86, 0); kit.add('matte', l, '#8f846e');
    }
  };
  pil(-2.3, 'pigna'); pil(2.3, 'pigna'); pil(-5.0, 'urn'); pil(5.0, 'urn');
  for (const [x0, x1] of [[-4.68, -2.62], [2.62, 4.68]]) { // muretto e cancellata tra i pilastri
    kit.box('concrete', '#a9a59c', x0, x1, 0, 0.8, -0.18, 0.18);
    kit.box('matte', '#b8b4aa', x0, x1, 0.8, 0.88, -0.22, 0.22);
    for (let x = x0 + 0.06; x < x1; x += 0.12) kit.box('dark', RUST, x - 0.011, x + 0.011, 0.88, 2.16, -0.011, 0.011);
    kit.box('dark', RUST, x0, x1, 1.95, 2.0, -0.022, 0.022);
  }
  // ante aperte verso l'interno: barre con le punte, traversi e montante della cerniera
  for (const [hx, sg, ang] of [[-1.98, 1, 0.95], [1.98, -1, -1.3]]) {
    kit.base = base.clone().multiply(new THREE.Matrix4().makeTranslation(hx, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(ang));
    const x0 = sg > 0 ? 0 : -1.95, x1 = sg > 0 ? 1.95 : 0;
    for (let x = x0 + 0.08; x < x1 - 0.05; x += 0.12) {
      kit.box('dark', RUST, x - 0.012, x + 0.012, 0.08, 2.3, -0.012, 0.012);
      const p = new THREE.ConeGeometry(0.03, 0.1, 4); p.translate(x, 2.35, 0); kit.add('dark', p, RUST);
    }
    for (const y of [0.08, 0.95, 2.02]) kit.box('dark', RUST, x0, x1, y, y + 0.06, -0.025, 0.025);
    kit.box('dark', RUST, sg > 0 ? -0.03 : -0.05, sg > 0 ? 0.05 : 0.03, 0.05, 2.25, -0.03, 0.03);
    kit.box('dark', RUST, sg > 0 ? x1 - 0.05 : x0, sg > 0 ? x1 : x0 + 0.05, 0.05, 2.2, -0.03, 0.03);
  }
  kit.base = base;
  kit.box('matte', '#c9c9c4', 2.62, 2.68, 1.25, 1.7, -0.22, 0.12); // cassetta delle lettere sul pilastro destro
  kit.box('matte', '#f0efe9', -2.66, -2.62, 1.6, 1.82, 0.05, 0.2);  // targhetta del civico
  kit.base = new THREE.Matrix4();
  for (const px of [-5.0, -2.3, 2.3, 5.0]) { const v = new THREE.Vector3(px, 0, 0).applyMatrix4(base); col.addPolygon(boxPolyRot(v.x, v.z, 0.48, 0.48, 0), 4); }
}

function villaPark(kit, ctx, scene, world, T, B) {
  const col = world.collision, rand = mulberry(9911);
  const bez = (P0, C, P2, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * P0[0] + 2 * u * t * C[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * C[1] + t * t * P2[1]]; });
  const corner = bez(...VP.corner);
  // muri e cancellate
  parkWall(kit, col, [...VP.marconiW].reverse().concat(corner.slice(1)).concat([VP.giovS[1]]), rand);
  parkWall(kit, col, VP.marconiE, rand);
  parkWall(kit, col, VP.giovN, rand);
  villaGate(kit, col);
  // fine del muro a est: pilastri lisci e cancelletto verde del vicino (foto 2)
  {
    const A = VP.marconiE[2], u = [0.86, 0.51];
    kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(u[1], u[0])).setPosition(A[0], 0, -A[1]);
    for (const px of [0, 2.6]) { kit.box('concrete', '#b2aea4', px - 0.3, px + 0.3, 0, 2.3, -0.3, 0.3); kit.box('matte', '#c2beb4', px - 0.35, px + 0.35, 2.3, 2.4, -0.35, 0.35); }
    for (let x = 0.4; x < 2.25; x += 0.11) kit.box('dark', '#2f6b48', x - 0.012, x + 0.012, 0.06, 1.9, -0.012, 0.012);
    for (const y of [0.1, 1.0, 1.85]) kit.box('dark', '#2f6b48', 0.3, 2.3, y, y + 0.05, -0.02, 0.02);
    kit.base = new THREE.Matrix4();
    col.addPolygon(boxPolyRot(A[0] + 1.1, -A[1] - 0.65, 1.6, 0.3, Math.atan2(u[1], u[0])), 2.4);
  }
  // villetta: muretto basso, rete verde scuro e siepe; cancello scorrevole chiuso
  {
    const pts = VP.giovLodge;
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], Bp = pts[i], dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy);
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(A[0], 0, -A[1]);
      kit.box('concrete', '#b5b1a8', 0, L, 0, 0.55, -0.15, 0.15);
      kit.box('matte', '#c6c2b8', -0.02, L + 0.02, 0.55, 0.6, -0.18, 0.18);
      kit.box('dark', '#2c4232', 0, L, 0.6, 1.75, -0.012, 0.012);
      for (let x = 0; x <= L; x += 2.2) kit.box('dark', '#2c4232', x - 0.03, x + 0.03, 0.6, 1.8, -0.03, 0.03);
      col.addPolygon(boxPolyRot((A[0] + Bp[0]) / 2, -(A[1] + Bp[1]) / 2, L / 2, 0.22, Math.atan2(dy, dx)), 1.9);
    }
    kit.base = new THREE.Matrix4();
  }
  const hedge = (pts, h, thick, kind = 'laurel') => { // siepe: nucleo scuro + migliaia di ciuffi di foglie istanziati (hedges.js)
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], Bp = pts[i], dx = Bp[0] - A[0], dy = Bp[1] - A[1], L = Math.hypot(dx, dy);
      kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(A[0], 0, -A[1]);
      hedgeBox(kit, -0.2, L + 0.2, 0, h * (0.95 + rand() * 0.1), -thick / 2, thick / 2, kind, { ends: [i === 1, i === pts.length - 1] });
      col.addPolygon(boxPolyRot((A[0] + Bp[0]) / 2, -(A[1] + Bp[1]) / 2, L / 2, thick / 2, Math.atan2(dy, dx)), h);
    }
    kit.base = new THREE.Matrix4();
  };
  hedge(VP.east, 2.6, 1.4);
  hedge([[-65.0, 65.0], [-51.5, 65.0], [-51.5, 92.3], [-70.2, 92.3]], 1.8, 1.0);
  // lauro e fotinia dietro la cancellata, a tratti (foto 1, 2)
  hedge([[0.6, 34.0], [18.4, 44.5]], 1.9, 1.2, 'photinia');
  hedge([[20.9, 45.6], [30.0, 51.0]], 2.1, 1.2);
  hedge([[-29.6, 18.05], [-21.6, 22.25]], 1.6, 1.1);

  // prato del parco (con l'erba alta), sotto i vialetti
  const lawnPts = [[-72.4, 106], [-70.6, 92.6], [-51.5, 92.6], [-51.5, 65.3], [-65.3, 65.3], ...[...VP.giovS].reverse().slice(1), ...[...corner].reverse().slice(1), ...VP.marconiW.slice(1), ...VP.marconiE, ...VP.east.slice(1), [-11, 121], [-15, 117], [-34, 113], [-58, 108], [-70, 108]];
  const flat = (pts, y, mat) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };
  const lawn = flat(lawnPts, 0.07, new THREE.MeshStandardMaterial({ color: '#5d7c38', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  world.grassSources?.push({ mesh: lawn, kind: 'park' });
  flat([[-70.6, 92.6], [-51.5, 92.6], [-51.5, 65.3], [-65.3, 65.3], [-66.79, 72.5], [-70.52, 90.5]], 0.09, new THREE.MeshStandardMaterial({ color: '#9c988f', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }));
  // ghiaia bianca: viale dal cancello alla villa, piazzale davanti alla loggia, vialetto curvo a est (foto 2, 5)
  const grav = T.gravel?.clone(); if (grav) { grav.wrapS = grav.wrapT = THREE.RepeatWrapping; grav.repeat.set(0.4, 0.4); grav.needsUpdate = true; }
  const gravMat = new THREE.MeshStandardMaterial({ color: '#e2dccf', map: grav || null, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const strip = (pts, w) => {
    const pos = [], idx = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      const nx = -dy / l * w / 2, ny = dx / l * w / 2;
      pos.push(p[0] + nx, 0.11, -(p[1] + ny), p[0] - nx, 0.11, -(p[1] - ny));
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / 3, pos[i + 2] / 3); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, gravMat); m.material.side = THREE.DoubleSide; m.receiveShadow = true; scene.add(m);
  };
  const [gx, gy] = VP.gate, [fx, fy] = VP.front;
  const inG = [gx - VP.gateDir[1] * 0.3, gy + VP.gateDir[0] * 0.3];
  strip([[gx + VP.gateDir[1] * 1.2, gy - VP.gateDir[0] * 1.2], inG, [fx, fy]], 4.2);
  { const g = new THREE.CircleGeometry(1, 32); g.rotateX(-Math.PI / 2); g.scale(9.5, 1, 6.5); const m = new THREE.Mesh(g.rotateY(-0.2).translate(fx - 1.5, 0.11, -(fy + 1.5)), gravMat); m.receiveShadow = true; scene.add(m); }
  const cr = (P, n = 8) => { // Catmull-Rom
    const out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
    }
    out.push(P[P.length - 1]); return out;
  };
  strip(cr([[-17.2, 52.2], [-2, 50], [14, 58], [20, 72], [10, 88], [-10, 95], [-36.7, 89.2]]), 1.8);

  // alberi (posizioni in dati): grandi cedri, cedro piangente all'angolo, abete, latifoglie, faggio rosso, alberi secchi
  const tree = (sp, x, y, H, w, c, light = 0.6) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, 0.35, 0.35, 0), 5); };
  tree('deodar', -47.5, 16.5, 19, 1.35, '#3d5a40');           // cedro piangente sull'angolo curvo (foto 3)
  tree('cedar', -28, 22.5, 18, 1.2, '#2f4a30');               // cedro scuro a ovest del cancello (foto 1, 5)
  tree('cedar', 6.5, 40.5, 19, 1.3, '#56706a', 0.62);         // cedro dell'Atlante, glauco, a destra del viale (foto 1, 2)
  tree('cedar', -18, 70, 21, 1.3, '#4a6656');
  tree('cedar', -48, 80, 18, 1.2, '#3f5a44');
  tree('fir', 28, 57, 23, 0.95, '#2d4a2e', 0.5);              // abete alto verso le case (foto 2)
  tree('broad', -14, 33, 16, 1.15, '#7fae4a', 0.62);          // latifoglie chiare vicino al cancello (foto 1, 5)
  tree('broad', 18, 50, 17, 1.2, '#79a548', 0.62);
  tree('broad', 24, 67, 15, 1.1, '#6f9a3e');
  tree('broad', -40, 45, 13, 1.1, '#5f8a3a');
  tree('broad', -25, 56, 11, 1.0, '#6a9440');
  tree('broad', 12, 97, 14, 1.1, '#5f8a3a');
  tree('broad', -60, 99, 12, 1.0, '#5a8436');
  tree('broad', -57.5, 40, 12, 1.0, '#64903c');               // lungo via Giovanni XXIII (foto 4)
  tree('broad', -55, 54, 10, 0.95, '#6f9a3e');
  tree('broad', -54.5, 29, 8, 1.15, '#2c4f28', 0.5);           // magnolia
  tree('broad', -21, 27.5, 8, 0.9, '#7a3328', 0.36);           // faggio rosso (foto 5)
  tree('dead', 2, 72, 15, 1.0, '#6a6a5a');                     // alberi secchi che spuntano sopra le chiome (foto 3, 5)
  tree('dead', -38, 62, 12, 0.9, '#6a6a5a');
  for (const [x, y, H] of [[-36, 24, 2.6], [-31, 28.5, 3.2], [-42, 30, 2.4], [-56.8, 36, 2.2], [-59.2, 47, 2.6], [-50, 63, 2.2], [9, 36.5, 2.4], [-8, 56, 2.0]]) {
    addTree('bush', x, -y, H, { w: 1.2, tint: leafTint(['#35582a', '#2f5226', '#4a6e34'][Math.floor(rand() * 3)], 0.55) }); // tassi e arbusti tondi (foto 3)
  }
  // vegetazione fitta sparsa nel prato (foto 3, 4): latifoglie, conifere e arbusti, lontano da viali e vialetti
  {
    const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const segD = (x, y, pts) => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
    const path = cr([[-17.2, 52.2], [-2, 50], [14, 58], [20, 72], [10, 88], [-10, 95], [-36.7, 89.2]]);
    const taken = [[-47.5, 16.5], [-28, 22.5], [6.5, 40.5], [-18, 70], [-48, 80], [28, 57], [-14, 33], [18, 50], [24, 67], [-40, 45], [-25, 56], [12, 97], [-60, 99], [-57.5, 40], [-55, 54], [-54.5, 29], [-21, 27.5], [2, 72], [-38, 62], [-51.5, 59.5]];
    const ok = (x, y, gap) => inPoly(x, y, lawnPts) && !(x < -51 && y > 64 && y < 93) && segD(x, y, [[gx, gy], [fx, fy]]) > 4.5 && segD(x, y, path) > 3 && Math.hypot((x - fx) / 11, (y - fy) / 8) > 1
      && segD(x, y, lawnPts.concat([lawnPts[0]])) > 3 && taken.every(([tx, ty]) => Math.hypot(x - tx, y - ty) > gap);
    let nT = 0, nB = 0;
    for (let k = 0; k < 900 && (nT < 16 || nB < 22); k++) {
      const x = -72 + rand() * 106, y = 12 + rand() * 112;
      if (nT < 16 && ok(x, y, 8.5)) {
        const r = rand();
        if (r < 0.2) tree('cedar', x, y, 15 + rand() * 5, 1.1, ['#3f5a44', '#56706a'][Math.floor(rand() * 2)]);
        else if (r < 0.3) tree('fir', x, y, 16 + rand() * 5, 0.85, '#2d4a2e', 0.5);
        else tree('broad', x, y, 9 + rand() * 7, 0.9 + rand() * 0.35, ['#5f8a3a', '#6f9a3e', '#4f7f36', '#7fae4a'][Math.floor(rand() * 4)]);
        taken.push([x, y]); nT++;
      } else if (nB < 22 && ok(x, y, 3.5)) {
        addTree('bush', x, -y, 1.8 + rand() * 1.6, { w: 1.1 + rand() * 0.4, tint: leafTint(['#35582a', '#2f5226', '#4a6e34', '#3d6a2e'][Math.floor(rand() * 4)], 0.55) });
        taken.push([x, y]); nB++;
      }
    }
  }
  // tamerice in fiore, rosa (foto 4)
  {
    const x = -51.5, y = 59.5;
    kit.base = new THREE.Matrix4();
    for (const [dx, dz, h] of [[0, 0, 2.2], [0.5, 0.3, 1.8], [-0.4, 0.4, 2.0]]) { const g = new THREE.CylinderGeometry(0.05, 0.08, h, 5); g.rotateZ(dx * 0.4); g.translate(x + dx * 0.4, h / 2, -y + dz * 0.3); kit.add('dark', g, '#5a4a3c'); }
    for (let i = 0; i < 9; i++) {
      const g = new THREE.IcosahedronGeometry(0.75 + rand() * 0.45, 1); g.scale(1, 1.35, 1);
      g.translate(x + (rand() - 0.5) * 2.4, 2.2 + rand() * 1.6, -y + (rand() - 0.5) * 2.4);
      kit.add('leaf', g, ['#d996b2', '#e3a9c2', '#c97f9f'][i % 3]);
    }
    col.addPolygon(boxPolyRot(x, -y, 0.3, 0.3, 0), 3);
  }
  // auto davanti alla villetta (foto 4)
  [[-62.5, 68.6, '#9aa0a6'], [-58.6, 68.2, '#e9e9e5']].forEach(([x, y, c]) => {
    const car = makeCarModel(c); car.position.set(x, 0, -y); car.rotation.y = Math.PI + 0.12; addStaticCar(car);
    col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, Math.PI + 0.12), 1.4);
  });
  // villetta a un piano con il fotovoltaico sulla falda verso la strada (foto 4)
  const lb = B.get(VILLA_LODGE);
  if (lb) {
    const s = { h: 3.4, floors: 1, groundH: 3.4, wall: '#f2eee6', trim: '#e2ddd2', shutter: '#6e5e4c', shutterType: 'roller', roof: 'hip', roofCol: '#b0563c', eave: 0.9, pitch: 0.32, chimneys: 1, plinth: '#cfc9bc', mainDir: [0.15, -1] };
    palazzo(kit, ctx, lb, s);
    lb.h = 5.2; if (lb.collider) lb.collider.height = lb.h;
    const ob = obb(lb.poly.map(W));
    const zW = new THREE.Vector3(0, 0, 1).transformDirection(ob.M);
    const sg = zW.x * -0.6 + zW.z * 0.8 > 0 ? 1 : -1; // falda verso sud-ovest
    const z0 = 0.7, z1 = ob.W / 2 - 0.3, zc = sg * (z0 + z1) / 2, len = (z1 - z0) / Math.cos(Math.atan(s.pitch));
    const yc = s.h + s.pitch * (ob.W / 2 - Math.abs(zc)) + 0.09;
    kit.base = ob.M;
    for (const [w, d, yo, c, m] of [[ob.L * 0.62, len, 0, '#8e969e', 'metal'], [ob.L * 0.6, len - 0.1, 0.035, '#1c2636', 'glass']]) {
      const g = new THREE.BoxGeometry(w, 0.04, d); g.rotateX(sg * Math.atan(s.pitch)); g.translate(0, yc + yo, zc); kit.add(m, g, c);
    }
    for (let k = -2; k <= 2; k++) { const g = new THREE.BoxGeometry(0.03, 0.045, len - 0.1); g.rotateX(sg * Math.atan(s.pitch)); g.translate(k * ob.L * 0.12, yc + 0.045, zc); kit.add('metal', g, '#9aa3ad'); }
    kit.base = new THREE.Matrix4();
  }
}

export function buildCivic(scene, world, T) {
  const map = world.map, col = world.collision;
  const mats = world.landmarkMats || makeMats(T);
  const kit = new Kit();
  const ctx = makeCtx(world, 400);
  ctx.labels = [];
  const B = new Map(map.buildings.map((b) => [b.id, b]));

  const mun = B.get(MUNICIPIO);
  if (mun) {
    const F = municipio(kit, ctx, mun, scene, world);
    mun.h = 11.5; if (mun.collider) mun.collider.height = mun.h;
    memorial(kit, F, col, scene);
  }
  for (const id of MUN_ANNEX) {
    const bd = B.get(id); if (!bd) continue;
    palazzo(kit, ctx, bd, ANNEX_SPEC);
    bd.h = ANNEX_SPEC.h + 1.2; if (bd.collider) bd.collider.height = bd.h;
  }
  for (const [id, s] of Object.entries(SCHOOL_SPECS)) {
    const bd = B.get(Number(id)); if (!bd) continue;
    palazzo(kit, ctx, bd, s);
    bd.h = s.h + 1.6; if (bd.collider) bd.collider.height = bd.h;
  }
  schoolYard(kit, col, scene);
  const pbd = B.get(PALLADIO);
  if (pbd) {
    const ptx = { ...palladioTextures(), planes: [] };
    ptx.graffiti = [ptx.graffiti(11), ptx.graffiti(23), ptx.graffiti(37)];
    palladio(kit, ctx, pbd, scene, world, ptx);
    pbd.h = 21; if (pbd.collider) pbd.collider.height = pbd.h;
    for (const p of ptx.planes) texPlane(scene, ...p);
    mats.seam = new THREE.MeshStandardMaterial({ map: ptx.seam, vertexColors: true, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide });
  }
  ctx.planes = [];
  ctx.barTex = canvasTex(256, 256, (g, w, h) => { // interno del bar
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#8a6a48'); bg.addColorStop(1, '#3a2c22'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,220,160,.5)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(30 + i * 65, 18, 10, 0, 7); g.fill(); }
    for (let r = 0; r < 3; r++) { g.fillStyle = '#5a4030'; g.fillRect(0, 60 + r * 34, w, 4); for (let x = 6; x < w; x += 9) { g.fillStyle = `hsl(${rnd() * 360},45%,${35 + rnd() * 30}%)`; g.fillRect(x, 60 + r * 34 - 22, 6, 22); } }
    g.fillStyle = '#d9cbb0'; g.fillRect(0, 176, w, 12); g.fillStyle = '#6a4a32'; g.fillRect(0, 188, w, 68); // bancone
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 0, w, h);
  });
  mats.pool = new THREE.MeshStandardMaterial({ color: '#8fb0b2', vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.04, metalness: 0.25, depthWrite: false }); // acqua bassa della fontana
  buildBar({ kit, ctx, scene, world, col, texPlane, canvasTex, barTex: ctx.barTex }); // corpo basso col bar e la gastronomia, piazza davanti (barpiazza.js)
  barSignPlane(scene, world, canvasTex);
  buildPasticceria({ kit, ctx, scene, world, col, texPlane, canvasTex }); // villa bianca della pasticceria col cantiere (pasticceria.js)
  buildStradina({ kit, ctx, scene, world, col, texPlane, canvasTex, segArch }); // palazzina del bar, case della stradina e cartoleria (stradina.js)
  buildDante({ kit, scene, world, col, texPlane, canvasTex }); // negozi del Sagrato e di via Dante fino al passaggio a livello (dante.js)
  buildDanteSud({ kit, scene, world, col, texPlane, canvasTex }); // corte dietro i negozi e case verso la ferrovia (dantesud.js)
  buildDanteNord({ kit, scene, world, col, texPlane, canvasTex }); // via Dante dal passaggio a livello a via Kennedy (dantenord.js)
  buildFarmacia({ kit, scene, world, col, texPlane, canvasTex }); // parcheggio e palazzine della farmacia, villa crema, rampa (farmacia.js)
  buildCapitello({ kit, scene, world, col, texPlane, canvasTex }); // fine di via Dante e case davanti al capitello (capitello.js)
  buildBarina({ kit, scene, world, col, texPlane, canvasTex }); // bar di via Barina col piazzale e le due case di fronte (barina.js)
  buildBarinaCentro({ kit, scene, world, col, texPlane, canvasTex }); // via Barina x 95-210: schiera sud B1-B12, recinzioni e giardini a nord (barinacentro.js)
  buildBarinaMargine({ kit, scene, world, col, texPlane, canvasTex }); // via Barina x 210-378: case B13-B21, recinzioni, officina delle macchine da giardino (barinamargine.js)
  buildTitoLivioA({ kit, scene, world, col, texPlane, canvasTex }); // via Tito Livio: bivio col ramo residenziale e primo tratto del ramo, T19-T28 e o126-o5346 (titolivioA.js)
  buildTitoLivioB({ kit, scene, world, col, texPlane, canvasTex }); // via Tito Livio: tratto centrale del ramo fino alla stradina di servizio, T29-T39 (titolivioB.js)
  buildMarconi({ kit, scene, world, col, texPlane, canvasTex }); // via Marconi, tratto urbano (marconi.js)
  buildNichele({ kit, scene, world, col, texPlane, canvasTex }); // farmacia e centro medico su via Roma, accanto all'asilo (nichele.js)
  buildFornaci({ kit, scene, world, col, texPlane, canvasTex }); // via Roma sud fra via Fornaci e la posta (fornaci.js)
  buildRomaNord({ kit, scene, world, col, texPlane, canvasTex }); // via Roma nord fra il municipio e via Maglio (romanord.js)
  buildCasaMarconi({ kit, scene, world, col, texPlane, canvasTex }); // casa d'angolo su via Marconi col muro in ciottoli (casamarconi.js)
  buildScottiPerimeter({ kit, scene, col, canvasTex }); // perimetro del parco di villa Scotti e strada bianca (scotti.js)
  buildMarconiSud({ kit, scene, world, col, texPlane, canvasTex }); // villa gialla, prato e casa bianca sul lato sud di via Marconi (marconisud.js)
  buildRomaSud({ kit, scene, world, col, texPlane, canvasTex }); // via Roma sud fra la posta e il canale, e il canale (romasud.js)
  for (const p of ctx.planes) texPlane(scene, ...p);
  const tbd = B.get(TABACCHI);
  if (tbd) {
    const tx = { ...civicTextures(), planes: [], glass: [] };
    tabaccheria(kit, ctx, tbd, scene, world, tx);
    tbd.h = 10.2; if (tbd.collider) tbd.collider.height = tbd.h;
    for (const p of tx.planes) texPlane(scene, ...p);
    const gm = new THREE.MeshStandardMaterial({ color: '#9fb4c0', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.22, depthWrite: false });
    for (const [F, x, y, z, w, h] of tx.glass) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); m.matrixAutoUpdate = false; m.matrix.copy(F.M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)); scene.add(m); }
    mats.concrete = new THREE.MeshStandardMaterial({ map: tx.concrete, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    mats.tiles = new THREE.MeshStandardMaterial({ map: tx.tiles, vertexColors: true, roughness: 0.9 });
  }
  // asilo e giardino davanti
  const abd = B.get(ASILO);
  if (abd) {
    const atx = asiloTextures();
    palazzo(kit, ctx, abd, { ...ASILO_WING, roofParts: ASILO_ROOFS });
    abd.h = ASILO_WING.h + 1.6; if (abd.collider) abd.collider.height = abd.h;
    for (const id of ASILO_BACK) { const bd = B.get(id); if (!bd) continue; palazzo(kit, ctx, bd, { ...ASILO_WING, h: 7, mainDir: null }); bd.h = 8.4; if (bd.collider) bd.collider.height = bd.h; }
    const tw = B.get(ASILO_TOWER);
    ctx.planes = [];
    if (tw) { asiloTower(kit, ctx, tw, scene, atx); tw.h = 11; if (tw.collider) tw.collider.height = tw.h; }
    for (const p of ctx.planes) texPlane(scene, ...p);
    asiloPark(kit, scene, world, T, atx);
  }
  complesso(kit, ctx, scene, world, T, B);
  villaPark(kit, ctx, scene, world, T, B);
  for (const l of ctx.labels) label(scene, ...l);
  kit.build(scene, mats);
  void mulberry; void archBay;
}
