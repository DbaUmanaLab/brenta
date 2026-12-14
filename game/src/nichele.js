// Piazza Mons. Nichele, lato ovest: farmacia e centro medico su via Roma, fra l'asilo e piazza Umberto I
// (rilievo Street View 2025 e foto aerea). Coordinate "dati": x est, y nord; mondo = (x, quota, -y). Scritte generiche.
//  - farmacia (OSM 367672280): blocco color tortora a tre piani, tetto a padiglione basso dietro la cornice, portico d'angolo
//    a pilastri quadrati lungo tutto il fianco est, ingresso a vetri con i totem, vetrina scura con la croce verde, porta grigia;
//    dietro, il corpo più alto a tetto piano col finestrone a nastro (fuori OSM, sulla foto aerea);
//  - corpo basso di collegamento: vetrina col manifesto rosa, terrazza col parapetto pieno e la pergola di travi scure;
//  - centro medico (OSM 367671507): mattoni rosso bruno con le lesene color crema, bow-window bianco su due piani,
//    piano terra rivestito di pietra antracite con le vetrine, gronda profonda col frontalino scuro; sul risvolto est il
//    distributore automatico con la croce verde e i poggioli col tendone a righe; davanti il totem rosso con la croce nera;
//  - davanti il piazzale in lastre chiare; a est il passaggio pavimentato lungo il portico fino in fondo al lotto, chiuso verso il
//    prato dell'asilo dalla staccionata di doghe grigie; all'imbocco la fioriera in corten, il cespuglio tondo, l'alberello,
//    il palo col cartello del parcheggio, la siepe con la bacheca, il cartello bianco e il pannello luminoso verde;
//    il grande albero scuro fra la staccionata e la stradina dell'asilo, gli alberi alti in fondo.
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry, boxPolyRot } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { hedgeBox } from './hedges.js';

export const NI_FARM = 367672280, NI_MED = 367671507, NI_MAC = 367673052, NI_MAC_B = 367675553;
const HEIGHTS = { [NI_FARM]: 9.6, [NI_MED]: 9.75, [NI_MAC]: 8.45, [NI_MAC_B]: 6.6 };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

// Il palazzo della macelleria e il corpo dietro: nelle panoramiche 2025 il fronte sta 5,5 m dall'asse di via Roma, col marciapiede
// largo 2 m; in OSM è a 4,2 m (senza marciapiede). Sposto le due sagome di 1,4 m verso sud, perpendicolarmente alla via.
export function prepareNichele(map) {
  for (const b of map.buildings) if (b.id === NI_MAC || b.id === NI_MAC_B) b.poly = b.poly.map(([x, y]) => [+(x + 0.35).toFixed(2), +(y - 1.36).toFixed(2)]);
}

function textures(canvasTex) {
  const T = {};
  T.poster = canvasTex(512, 384, (g, w, h) => { // manifesto rosa della vetrina del collegamento (cosmetici, generico)
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#e4577f'); bg.addColorStop(1, '#c9365f'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = 'bold 44px Arial'; g.fillText('beauty', w / 2, 64); g.font = '20px Arial'; g.fillText('cura della persona', w / 2, 92);
    g.font = 'bold 34px Arial'; g.fillText('PRENDITI CURA', w / 2, 150); g.fillText('DELLA TUA PELLE', w / 2, 188);
    for (let k = 0; k < 5; k++) { const x = 120 + k * 64, hh = 70 + (k % 2) * 30; g.fillStyle = ['#f7f1ee', '#f2c8d4', '#ffffff', '#f4b6c8', '#fbe9ef'][k]; g.fillRect(x - 18, h - 40 - hh, 36, hh); g.fillStyle = '#9a2048'; g.fillRect(x - 10, h - 40 - hh - 14, 20, 14); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(150, 0); g.lineTo(60, h); g.lineTo(-50, h); g.fill();
  });
  T.totem = canvasTex(96, 320, (g, w, h) => { // totem espositivo dietro i vetri della farmacia
    g.fillStyle = '#f4f6f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a6fb0'; g.fillRect(0, 0, w, 54); g.fillStyle = '#ffffff'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.fillText('SALUTE', w / 2, 33);
    g.fillStyle = '#8fc0e0'; g.fillRect(12, 80, w - 24, 120); g.fillStyle = '#2a4a6a'; g.font = '12px Arial'; g.fillText('prevenzione', w / 2, 230); g.fillText('e benessere', w / 2, 248);
    g.fillStyle = '#3aa65a'; g.fillRect(0, h - 30, w, 30);
  });
  T.shop = canvasTex(256, 256, (g, w, h) => { // vetro scuro con l'interno in penombra
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2f383e'); bg.addColorStop(0.7, '#46525a'); bg.addColorStop(1, '#7c8486'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(30, 0); g.lineTo(100, 0); g.lineTo(40, h); g.lineTo(-30, h); g.fill();
    g.fillStyle = 'rgba(240,240,235,0.55)'; g.fillRect(150, 120, 70, 60);
  });
  T.medWin = canvasTex(256, 320, (g, w, h) => { // vetrina del centro medico: vetro scuro con le lettere bianche satinate (generiche)
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#26302f'); bg.addColorStop(1, '#4a5658'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.moveTo(140, 0); g.lineTo(210, 0); g.lineTo(130, h); g.lineTo(60, h); g.fill();
    g.fillStyle = 'rgba(235,240,238,0.8)'; g.font = 'bold 58px Georgia'; g.textAlign = 'center'; g.fillText('M·D', w / 2, 120); g.font = '16px Arial'; g.fillText('CENTRO MEDICO', w / 2, 150);
    g.fillStyle = 'rgba(235,240,238,0.35)'; g.fillRect(20, 250, w - 40, 3);
  });
  T.medPoster = canvasTex(256, 320, (g, w, h) => { // manifesto dietro il vetro (visite, analisi)
    g.fillStyle = '#2c3336'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9ecec'; g.fillRect(30, 40, w - 60, h - 70);
    g.fillStyle = '#2f7f8a'; g.fillRect(30, 40, w - 60, 60); g.fillStyle = '#ffffff'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('VISITE', w / 2, 80);
    g.fillStyle = '#2f3a40'; g.font = '15px Arial'; ['cardiologia', 'ortopedia', 'fisioterapia', 'analisi'].forEach((t, k) => g.fillText(t, w / 2, 140 + k * 26));
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(70, 0); g.lineTo(0, 120); g.fill();
  });
  T.vend = canvasTex(128, 256, (g, w, h) => { // distributore automatico della farmacia
    g.fillStyle = '#25282b'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fd2a0'; g.fillRect(14, 30, 64, 44); g.fillStyle = '#163a26'; g.font = 'bold 11px Arial'; g.fillText('24h', 34, 56);
    g.fillStyle = '#3a3f44'; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) g.fillRect(16 + i * 20, 90 + j * 16, 16, 11);
    g.fillStyle = '#3aa65a'; g.fillRect(92, 30, 24, 8); g.fillRect(100, 22, 8, 24); g.fillStyle = '#111'; g.fillRect(20, 180, 70, 30); g.fillStyle = '#555'; g.fillRect(96, 100, 18, 40);
  });
  T.cross = canvasTex(96, 96, (g, w, h) => { g.fillStyle = '#1e2224'; g.fillRect(0, 0, w, h); g.fillStyle = '#4fd07a'; g.fillRect(36, 10, 24, 76); g.fillRect(10, 36, 76, 24); });
  T.totemRed = canvasTex(64, 512, (g, w, h) => { // pannello luminoso del totem rosso
    const bg = g.createLinearGradient(0, 0, w, 0); bg.addColorStop(0, '#b3261e'); bg.addColorStop(0.5, '#f0583a'); bg.addColorStop(1, '#b3261e'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5a0e0a'; g.fillRect(22, 30, 20, h - 60); g.fillStyle = '#ffb08a'; for (let y = 40; y < h - 40; y += 18) g.fillRect(27, y, 10, 9);
  });
  T.awning = canvasTex(128, 64, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#e9e2d6' : '#b8322c'; g.fillRect(x, 0, 16, h); } g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, h - 8, w, 8); }, true);
  T.pSign = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f55a8'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#ffffff'; g.font = 'bold 100px Arial'; g.textAlign = 'center'; g.fillText('P', w / 2, 102); });
  T.arrow = canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f55a8'; g.fillRect(5, 5, w - 10, h - 10); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(92, 46); g.lineTo(74, 46); g.lineTo(74, 82); g.lineTo(54, 82); g.lineTo(54, 46); g.lineTo(36, 46); g.fill(); });
  T.topSign = canvasTex(128, 96, (g, w, h) => { // pannello integrativo: sosta riservata e disco orario (generico)
    g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1e1e1e'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#1e1e1e'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('SOSTA', w / 2, 34); g.fillText('MAX 1 ORA', w / 2, 58); g.font = '13px Arial'; g.fillText('8-20 feriali', w / 2, 80);
  });
  T.bacheca = canvasTex(256, 192, (g, w, h) => { // bacheca parrocchiale: sughero coi fogli
    g.fillStyle = '#b08a5a'; g.fillRect(0, 0, w, h);
    const sheets = [[14, 14, 70, 96, '#f4f2ea'], [92, 10, 66, 88, '#f8e27a'], [168, 18, 74, 100, '#ffffff'], [24, 118, 90, 62, '#dfe9f2'], [128, 112, 60, 70, '#f6d7d0'], [196, 126, 48, 56, '#f4f2ea']];
    for (const [x, y, ww, hh, c] of sheets) { g.fillStyle = c; g.fillRect(x, y, ww, hh); g.fillStyle = '#5a5a5a'; for (let k = 0; k < 5; k++) g.fillRect(x + 6, y + 14 + k * 12, ww * (0.5 + ((k * 37) % 40) / 100), 3); }
  });
  T.white = canvasTex(192, 128, (g, w, h) => { g.fillStyle = '#f7f7f3'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4f8a'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('PARCHEGGIO', w / 2, 44); g.fillStyle = '#333'; g.font = '16px Arial'; g.fillText('riservato ai clienti', w / 2, 74); g.fillText('e ai genitori', w / 2, 96); });
  T.led = canvasTex(256, 192, (g, w, h) => { // pannello luminoso verde degli avvisi
    g.fillStyle = '#9be03a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c3a0a'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('AVVISI', w / 2, 44);
    g.font = 'bold 20px Arial'; g.fillText('FESTA DI PRIMAVERA', w / 2, 86); g.font = '17px Arial'; g.fillText('domenica in piazza', w / 2, 116); g.fillText('ore 15.00', w / 2, 142);
  });
  T.boards = canvasTex(256, 128, (g, w, h) => { // doghe verticali grigie della staccionata, fessure trasparenti
    for (let k = 0; k < 8; k++) { const x = k * 32; g.fillStyle = ['#9c9a93', '#a6a39b', '#918f88', '#a09d95'][k % 4]; g.fillRect(x, 0, 29, h); g.fillStyle = 'rgba(70,66,60,0.25)'; for (let y = 6; y < h; y += 23) g.fillRect(x + 3 + (k * 7) % 18, y, 2, 10); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x, 0, 3, h); }
  }, true);
  T.mac = canvasTex(1024, 128, (g, w, h) => { // fascia adesiva gialla sopra la vetrina della macelleria (generica)
    g.fillStyle = '#f0cf2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8202a'; g.fillRect(0, h - 10, w, 10);
    g.fillStyle = '#1e1e1e'; g.textAlign = 'center'; g.textBaseline = 'middle'; // una scritta per vetro, ai lati del montante centrale
    g.font = 'italic bold 66px Georgia'; g.fillText('MACELLERIA', w * 0.25, h / 2); g.font = 'italic bold 60px Georgia'; g.fillText('carni scelte', w * 0.75, h / 2);
  });
  T.shopE = canvasTex(512, 256, (g, w, h) => { // negozio chiuso: banco frigo vuoto, riflessi della strada
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#59646a'); bg.addColorStop(0.6, '#6c767a'); bg.addColorStop(1, '#a2a6a2'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(230,232,230,0.55)'; g.fillRect(40, 150, 300, 70); g.fillStyle = 'rgba(40,44,46,0.4)'; g.fillRect(40, 140, 300, 12);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(330, 0); g.lineTo(420, 0); g.lineTo(330, h); g.lineTo(240, h); g.fill();
    g.fillStyle = 'rgba(30,30,30,0.35)'; g.fillRect(380, 90, 70, 40); // auto riflessa
  });
  T.frost = canvasTex(256, 256, (g, w, h) => { // vetrina vuota con la pellicola satinata a righe
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#46525a'); bg.addColorStop(1, '#6a757a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(235,238,238,0.78)'; for (let y = 120; y < h - 6; y += 14) g.fillRect(0, y, w, 8);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(150, 0); g.lineTo(200, 0); g.lineTo(120, h); g.lineTo(70, h); g.fill();
  });
  const num = (n) => canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#eeeee8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#555'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#222'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText(n, w / 2, 45); });
  T.n27 = num('27'); T.n28 = num('28');
  T.wire = canvasTex(64, 64, (g, w, h) => { g.strokeStyle = '#6c7568'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }, true);
  return T;
}

export function buildNichele({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, VERT, bodyF, hole, clearHoles, holes, band, recollide, surround, win, pipe, railing, railingZ, ac, tp, lineCol } = fk;
  const tx = textures(canvasTex), r = mulberry(5150);
  const W3 = (F, x, y, z) => { const p = F.D(x, z); return [p[0], y, -p[1]]; };
  const carAt = (d, dir, c) => { const rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(c); m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); };
  const pavePoly = (pts, y, color, mat = 'pavers') => { // lastre su un poligono in dati
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I0(); kit.add(mat, g, color);
  };
  const alphaPlane = (M, x, y, z, w, h, map, rep = [1, 1], double = true) => { // piano traforato (doghe, rete)
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep[0], uv.getY(i) * rep[1]);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: double ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.9 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  };
  // fascia di mattoni bucata dalle aperture (come band, ma con la texture dei mattoni in scala: 1,6 m per modulo)
  const brickBand = (M, x0, x1, y0, y1, color, z0 = -0.3, z1 = 0) => {
    const inside = [], cuts = [];
    for (const h of holes()) {
      if (h[1] <= x0 || h[0] >= x1 || h[3] <= y0 || h[2] >= y1) continue;
      if (h[2] > y0 + 0.02 && h[3] < y1 - 0.02 && h[0] > x0 + 0.02 && h[1] < x1 - 0.02) inside.push(h); else cuts.push([Math.max(x0, h[0]), Math.min(x1, h[1])]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const segs = []; let s0 = x0;
    for (const [a, b] of cuts) { if (a > s0 + 0.01) segs.push([s0, a]); s0 = Math.max(s0, b); }
    if (x1 > s0 + 0.01) segs.push([s0, x1]);
    for (const [a, b] of segs) {
      const sh = new THREE.Shape([new THREE.Vector2(a, y0), new THREE.Vector2(b, y0), new THREE.Vector2(b, y1), new THREE.Vector2(a, y1)]);
      for (const h of inside) if (h[0] > a + 0.01 && h[1] < b - 0.01) sh.holes.push(new THREE.Path([new THREE.Vector2(h[0], h[2]), new THREE.Vector2(h[0], h[3]), new THREE.Vector2(h[1], h[3]), new THREE.Vector2(h[1], h[2])]));
      const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
      kit.base = M; kit.add('brick', g, color);
    }
  };
  const shrubs = (F, x, z, s, cols, n = 5, y0 = 0) => { kit.base = F.M(); for (let k = 0; k < n; k++) { const g = new THREE.IcosahedronGeometry(s * (0.5 + r() * 0.35), 0); g.translate(x + (r() - 0.5) * s, y0 + s * (0.55 + r() * 0.5), z + (r() - 0.5) * s); kit.add('leaf', g, cols[k % cols.length]); } I0(); };
  const boxCol = (F, x0, x1, z0, z1, h) => col.addPolygon(F.W([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), h);

  // ======================================================== farmacia (OSM 367672280)
  const NE = [-189.3, -74.6], NW = [-198.7, -76.3];
  const FN = frame(NE, unit(NE, NW)); // x da est (0) a ovest lungo via Roma, z verso la strada
  const L = 9.55, DP = 10.0, H = 9.6, GH = 3.5, PD = 2.6; // PD: profondità del portico lungo il fianco est
  const BEI = '#b5a089', COP = '#c9baa4', FRM = '#4b4e50', GL = '#38444b', ANT = '#383b3e';
  const FE = frame(FN.D(0, -DP), unit(FN.D(0, -DP), NE)); // fianco est: x da sud (0) a nord (DP), z verso est
  const FI = frame(FN.D(PD, -DP), unit(FN.D(PD, -DP), FN.D(PD, 0))); // vetrine in fondo al portico
  const bdF = B.get(NI_FARM);
  if (bdF) {
    bodyF(FN, [[PD + 0.3, -0.3], [L - 0.3, -0.3], [L - 0.3, -DP + 0.3], [PD + 0.3, -DP + 0.3]], 0, GH, BEI); // piano terra arretrato dietro il portico
    bodyF(FN, [[0.3, -0.3], [L - 0.3, -0.3], [L - 0.3, -DP + 0.3], [0.3, -DP + 0.3]], GH, H, BEI);
    kit.base = FN.M();
    kit.box('matte', '#d6cdbf', 0, PD + 0.3, GH - 0.06, GH, -DP, 0); // soffitto del portico
    for (const z of [0, -3.4, -6.7, -DP + 0.55]) { kit.box('plaster', BEI, 0, 0.55, 0, GH, z - 0.55, z); kit.box('matte', '#8f887d', -0.01, 0.56, 0, 0.18, z - 0.56, z + 0.01); } // pilastri quadrati
    kit.box('matte', COP, -0.06, L + 0.06, H - 0.14, H, -DP - 0.06, 0.06); // cornice di coronamento
    { const g = new THREE.CylinderGeometry(0.17, 0.17, GH - 0.06, 14); g.translate(1.5, (GH - 0.06) / 2, -1.7); kit.add('matte', g, '#2c6fb5'); } // colonnina blu nel portico
    kit.box('plaster', BEI, 6.2, 6.9, H - 0.5, H + 1.3, -6.4, -5.7); kit.box('matte', COP, 6.1, 7.0, H + 1.3, H + 1.4, -6.5, -5.6); // comignolo
    I0();
    hipRoof(kit, 'roof', '#8c6a56', { M: FN.M(L / 2, -DP / 2), L, W: DP }, H + 0.08, { eave: 0.32, pitch: 0.3 }); I0();
    // facciata nord su via Roma
    { const M = FN.M(); kit.base = M; clearHoles();
      // ingresso a vetri con i totem
      { const a = 2.95, b = 4.25, y1 = 3.0; hole(a, b, 0, y1); kit.box('glass', GL, a, b, 0, y1, -0.14, -0.12);
        for (const x of [a, (a + b) / 2 - 0.03, b - 0.06]) kit.box('metal', '#9a9c9c', x, x + 0.06, 0, y1, -0.12, -0.06);
        for (const y of [0, 2.4, y1 - 0.06]) kit.box('metal', '#9a9c9c', a, b, y, y + 0.06, -0.12, -0.06);
        kit.box('metal', '#cfd2d2', (a + b) / 2 - 0.12, (a + b) / 2 - 0.08, 0.9, 1.6, -0.06, -0.02);
        tp(M, a + 0.32, 0.95, -0.2, 0.42, 1.4, tx.totem); tp(M, b - 0.32, 0.95, -0.2, 0.42, 1.4, tx.totem); }
      // vetrina scura con la croce verde
      { const a = 4.65, b = 7.2, y0 = 0.9, y1 = 3.4; hole(a, b, y0, y1); kit.box('glass', '#2a3034', a, b, y0, y1, -0.12, -0.1);
        const xc = (a + b) / 2, yc = (y0 + y1) / 2;
        kit.box('matte', '#4fae63', xc - 0.17, xc + 0.17, y0 + 0.04, y1 - 0.04, -0.1, -0.08); kit.box('matte', '#4fae63', a + 0.04, b - 0.04, yc - 0.17, yc + 0.17, -0.1, -0.08);
        for (const [x0, x1] of [[a, a + 0.05], [b - 0.05, b]]) kit.box('metal', FRM, x0, x1, y0, y1, -0.1, -0.05); kit.box('metal', FRM, a, b, y0, y0 + 0.05, -0.1, -0.05); kit.box('metal', FRM, a, b, y1 - 0.05, y1, -0.1, -0.05);
        kit.box('matte', '#c9c1b2', a - 0.06, b + 0.06, y0 - 0.06, y0, 0, 0.08); }
      // porta grigia di servizio
      { const a = 7.6, b = 8.85, y1 = 3.3; hole(a, b, 0, y1); kit.box('metal', '#8a8c8a', a, b, 0.02, y1, -0.14, -0.1);
        for (let x = a + 0.15; x < b - 0.1; x += 0.155) kit.box('metal', '#787a78', x, x + 0.015, 0.1, y1 - 0.1, -0.1, -0.095);
        kit.box('metal', '#3a3a3a', a + 0.1, a + 0.14, 1.0, 1.2, -0.1, -0.05); }
      // primo piano: finestra piccola, doppia larga, piccola; sotto la gronda le finestrelle a nastro
      for (const [xc, w, n] of [[3.625, 1.05, 1], [5.875, 2.25, 3], [8.15, 1.1, 1]]) {
        win(xc, 5.4, 7.0, w, { n, frame: FRM, glass: GL, sill: false }); kit.base = M; kit.box('metal', '#8f8b84', xc - w / 2 - 0.04, xc + w / 2 + 0.04, 5.36, 5.4, -0.02, 0.06);
        win(xc, 7.85, 8.45, w, { n: n + 1, frame: FRM, glass: GL, sill: false }); kit.base = M;
      }
      band(M, PD, L, -0.1, GH, BEI); band(M, -0.05, L + 0.05, GH, H - 0.14, BEI); kit.base = M;
      for (const [a, b] of [[4.25, 7.6], [8.85, L]]) kit.box('matte', '#8f887d', a, b, 0, 0.22, 0, 0.03); // zoccolo
      kit.box('matte', '#a9947c', 0, L, GH - 0.02, GH + 0.02, 0, 0.02); // giunto del marcapiano
      I0(); }
    // fianco est sul passaggio: finestre a griglia
    { const M = FE.M(); kit.base = M; clearHoles();
      for (const [xc, w, n] of [[1.6, 1.0, 1], [3.9, 1.0, 1], [6.3, 2.2, 3], [8.7, 0.9, 1]]) {
        win(xc, 5.4, 7.0, w, { n, frame: FRM, glass: GL, sill: false }); kit.base = M; kit.box('metal', '#8f8b84', xc - w / 2 - 0.04, xc + w / 2 + 0.04, 5.36, 5.4, -0.02, 0.06);
        win(xc, 7.85, 8.45, w, { n: n + 1, frame: FRM, glass: GL, sill: false }); kit.base = M;
      }
      band(M, -0.05, DP + 0.05, GH, H - 0.14, BEI); kit.base = M;
      kit.box('matte', '#c8beb0', -0.05, DP + 0.05, GH - 0.45, GH, -0.02, 0.02); // trave del portico
      pipe(0.2, H - 0.1, '#8d8479', 0.1); I0(); }
    // vetrine in fondo al portico
    { const M = FI.M(); kit.base = M; clearHoles();
      const a = 0.7, b = DP - 0.6; hole(a, b, 0.05, 3.0);
      kit.box('glass', GL, a, b, 0.05, 3.0, -0.14, -0.12);
      for (let x = a; x <= b + 0.01; x += (b - a) / 6) kit.box('metal', '#9a9c9c', x - 0.03, x + 0.03, 0.05, 3.0, -0.12, -0.06);
      kit.box('metal', '#9a9c9c', a, b, 2.4, 2.46, -0.12, -0.06); kit.box('metal', '#9a9c9c', a, b, 2.94, 3.0, -0.12, -0.06);
      tp(M, 2.3, 0.95, -0.2, 0.42, 1.4, tx.totem); tp(M, 5.6, 1.2, -0.27, 2.2, 1.1, tx.shop); tp(M, 7.9, 0.95, -0.2, 0.42, 1.4, tx.totem);
      band(M, 0, DP, -0.1, GH - 0.06, BEI); I0(); }
    // portico percorribile: tolgo la pianta e rimetto il corpo chiuso e i pilastri
    recollide(bdF, [FN.W([[PD, 0], [L, 0], [L, -DP], [PD, -DP]]), ...[0, -3.4, -6.7, -DP + 0.55].map((z) => FN.W([[0, z - 0.55], [0.55, z - 0.55], [0.55, z], [0, z]]))], H);
    bdF.h = H; if (bdF.collider) bdF.collider.height = H;

    // corpo posteriore più alto, a tetto piano (fuori OSM): finestrone a nastro all'ultimo piano, feritoia verticale
    { const H2 = 11.2, X0 = -0.4, X1 = 7.3, Z0 = -10, Z1 = -19.3;
      bodyF(FN, [[X0 + 0.3, Z0], [X1, Z0], [X1, Z1 + 0.3], [X0 + 0.3, Z1 + 0.3]], 0, H2, BEI);
      kit.base = FN.M();
      kit.box('matte', COP, X0 - 0.06, X1 + 0.06, H2 - 0.12, H2, Z1 - 0.06, Z0 + 0.06);
      kit.box('matte', '#5d5f60', X0 + 0.25, X1 - 0.25, H2 - 0.02, H2 + 0.02, Z1 + 0.25, Z0 - 0.25); // guaina del tetto piano
      for (const [x0, x1, z0, z1] of [[X0, X1, Z1, Z1 + 0.25], [X0, X1, Z0 - 0.25, Z0], [X0, X0 + 0.25, Z1, Z0], [X1 - 0.25, X1, Z1, Z0]]) kit.box('plaster', BEI, x0, x1, H2, H2 + 0.45, z0, z1); // parapetto
      kit.box('plaster', BEI, 3.6, 5.6, H2, H2 + 1.6, -13.8, -11.6); kit.box('matte', COP, 3.55, 5.65, H2 + 1.6, H2 + 1.7, -13.85, -11.55); // torrino della scala
      kit.box('matte', '#c9c6be', 1.0, 1.9, H2, H2 + 0.7, -17.5, -16.6); // unità esterna del condizionatore
      I0();
      const FS = frame(FN.D(X0, Z1), unit(FN.D(X0, Z1), FN.D(X0, Z0))), Ms = FS.M(); kit.base = Ms; clearHoles(); // fianco est (x da sud)
      for (const xc of [1.6, 3.4]) { win(xc, 5.4, 7.0, 0.95, { n: 1, frame: FRM, glass: GL, sill: false }); win(xc, 7.85, 8.45, 0.95, { n: 2, frame: FRM, glass: GL, sill: false }); }
      win(7.2, 8.0, 10.5, 3.6, { n: 3, frame: FRM, glass: GL, sill: false }); // finestrone a nastro
      win(4.75, 4.2, 7.4, 0.4, { n: 1, frame: FRM, glass: GL, sill: false }); // feritoia della scala
      kit.base = Ms; hole(6.4, 7.5, 0, 2.5); kit.box('metal', '#8a8c8a', 6.4, 7.5, 0.02, 2.5, -0.14, -0.1); // porta di servizio
      for (const xc of [2.0, 4.0]) { win(xc, 1.9, 2.6, 0.8, { n: 1, frame: FRM, glass: GL, sill: false }); kit.base = Ms; for (let x = xc - 0.35; x < xc + 0.4; x += 0.12) kit.box('metal', '#3c3e40', x, x + 0.02, 1.9, 2.6, 0, 0.03); }
      band(Ms, 0, 9.3, -0.1, H2 - 0.12, BEI); kit.base = Ms; kit.box('matte', '#8f887d', 0, 9.3, 0, 0.22, 0, 0.03); pipe(9.05, H2 - 0.1, '#8d8479', 0.1);
      I0();
      const FSs = frame(FN.D(X1, Z1), unit(FN.D(X1, Z1), FN.D(X0, Z1))), Mz = FSs.M(); kit.base = Mz; clearHoles(); // retro (sud)
      for (const xc of [2.0, 4.6]) { win(xc, 5.4, 7.0, 1.0, { n: 2, frame: FRM, glass: GL, sill: false }); win(xc, 8.2, 9.8, 1.0, { n: 2, frame: FRM, glass: GL, sill: false }); }
      kit.base = Mz; band(Mz, 0, X1 - X0, -0.1, H2 - 0.12, BEI); I0();
      col.addPolygon(FN.W([[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]]), H2);
    }
  }

  // ======================================================== collegamento fra farmacia e centro medico
  const XC1 = 16.3, ZC = -6, HC = 3.6;
  {
    bodyF(FN, [[L, -0.3], [L + 0.15, -0.3], [L + 0.15, -0.95], [10.6, -0.95], [10.6, -0.3], [XC1, -0.3], [XC1, ZC], [L, ZC]], 0, HC, BEI); // con la rientranza dell'ingresso
    const M = FN.M(); kit.base = M; clearHoles();
    hole(L + 0.15, 10.6, 0, 3.2); kit.box('glass', '#22292d', L + 0.15, 10.6, 0, 3.2, -0.9, -0.88); // ingresso rientrato, vetro scuro
    kit.box('matte', '#9a9286', L + 0.15, 10.6, 0, 0.04, -0.9, 0); kit.box('matte', BEI, L + 0.15, L + 0.2, 0, 3.2, -0.9, 0); kit.box('matte', BEI, 10.55, 10.6, 0, 3.2, -0.9, 0); kit.box('matte', '#d6cdbf', L + 0.15, 10.6, 3.15, 3.2, -0.9, 0);
    { const a = 10.75, b = 14.95, y0 = 0.08, y1 = 3.25; hole(a, b, y0, y1); kit.box('glass', GL, a, b, y0, y1, -0.14, -0.12);
      tp(M, (a + b) / 2, (y0 + y1) / 2, -0.11, b - a - 0.1, y1 - y0 - 0.1, tx.poster);
      for (const x of [a, (a + b) / 2 - 0.03, b - 0.06]) kit.box('metal', '#3a3c3e', x, x + 0.06, y0, y1, -0.12, -0.05);
      kit.box('metal', '#3a3c3e', a, b, y0, y0 + 0.06, -0.12, -0.05); kit.box('metal', '#3a3c3e', a, b, y1 - 0.06, y1, -0.12, -0.05); }
    band(M, L, XC1, -0.1, HC, BEI); band(M, L, XC1, HC, 5.0, BEI); kit.base = M;
    kit.box('matte', COP, L, XC1, 5.0, 5.08, -0.34, 0.04);
    kit.box('plaster', BEI, L, XC1, HC, 5.0, ZC, ZC + 0.25); kit.box('matte', COP, L, XC1, 5.0, 5.08, ZC, ZC + 0.25); // parapetti della terrazza
    kit.box('matte', '#9a958c', L, XC1, HC - 0.02, HC + 0.03, ZC + 0.25, -0.3); // pavimento della terrazza
    // pergola di travi scure fra i due edifici
    for (const z of [-0.45, -2.7, -4.9]) kit.box('metal', '#2e3135', L, XC1, 6.55, 6.85, z - 0.1, z + 0.1);
    for (let x = L + 0.3; x < XC1 - 0.1; x += 1.05) kit.box('metal', '#2e3135', x - 0.05, x + 0.05, 6.85, 7.0, -5.1, -0.25);
    I0();
    for (const [x, z] of [[11.2, -1.0], [13.0, -1.1], [15.1, -1.0], [12.4, -4.4]]) { // vasi con le palme e gli arbusti sulla terrazza
      kit.base = M; const p = new THREE.CylinderGeometry(0.3, 0.24, 0.6, 10); p.translate(x, HC + 0.3, z); kit.add('matte', p, '#6c6f72'); I0();
      shrubs(FN, x, z, 0.7, ['#4f7a34', '#3f6a2e', '#5c8a3c'], 4, HC + 0.5);
    }
    col.addPolygon(FN.W([[L, 0], [XC1, 0], [XC1, ZC], [L, ZC]]), 5.1);
  }

  // ======================================================== centro medico (OSM 367671507)
  const NEm = [-206.0, -73.5], NWm = [-216.7, -75.2];
  const BN = frame(NEm, unit(NEm, NWm)); // x da est (0) a ovest, z verso via Roma
  const Lm = 10.83, Dm = 18.86, Hm = 9.75, GHm = 3.9;
  const BRK = '#b48c82', CRM = '#e4d9c6', WT = '#f2f0ea', FAS = '#34373a';
  const BE = frame(BN.D(0, -Dm), unit(BN.D(0, -Dm), NEm)); // fianco est: x da sud
  const BW = frame(NWm, unit(NWm, BN.D(Lm, -Dm)));          // fianco ovest: x da nord
  const BS = frame(BN.D(Lm, -Dm), unit(BN.D(Lm, -Dm), BN.D(0, -Dm))); // retro
  const xr = BE.toF(...FN.D(XC1, 0))[0], xb = BE.toF(...FN.D(XC1, ZC))[0]; // tratto del fianco est coperto dal collegamento
  const bdM = B.get(NI_MED);
  if (bdM) {
    bodyF(BN, [[0.3, -0.3], [Lm - 0.3, -0.3], [Lm - 0.3, -Dm + 0.3], [0.3, -Dm + 0.3]], 0, Hm, BRK);
    // gronda profonda: intradosso bianco, frontalino scuro, padiglione basso
    { const E = 1.1, P = [[-E, E], [Lm + E, E], [Lm + E, -Dm - E], [-E, -Dm - E]].map(([x, z]) => BN.D(x, z));
      kit.base = VERT; kit.prism('matte', '#eeebe4', P, Hm - 0.04, Hm); kit.prism('metal', FAS, P, Hm, Hm + 0.3); I0();
      hipRoof(kit, 'roof', '#93594a', { M: BN.M(Lm / 2, -Dm / 2), L: Lm, W: Dm }, Hm + 0.3 + E * 0.27, { eave: E, pitch: 0.27 }); I0();
      kit.base = BN.M(); kit.box('matte', '#7a4a3c', 3.0, 3.6, Hm, Hm + 2.4, -12.4, -11.8); kit.box('matte', '#5a5a58', 2.9, 3.7, Hm + 2.4, Hm + 2.5, -12.5, -11.7); // comignolo
      { const g = new THREE.CylinderGeometry(0.025, 0.025, 3.0, 5); g.translate(6.5, Hm + 2.6, -9.0); kit.add('metal', g, '#8c8f92'); for (const [y, l] of [[Hm + 3.4, 1.3], [Hm + 3.8, 0.9]]) kit.box('metal', '#8c8f92', 6.5 - l / 2, 6.5 + l / 2, y, y + 0.03, -9.02, -8.98); }
      I0(); }
    // facciata nord su via Roma
    { const M = BN.M(); kit.base = M; clearHoles();
      // piano terra in pietra antracite: porta a vetri e quattro vetrine
      { const a = 1.35, b = 2.5; hole(a, b, 0, 3.3); kit.box('glass', '#1f2628', a, b, 0, 3.3, -0.16, -0.14);
        for (const x of [a, b - 0.08]) kit.box('metal', '#1a1c1e', x, x + 0.08, 0, 3.3, -0.14, -0.06); for (const y of [0, 2.6, 3.22]) kit.box('metal', '#1a1c1e', a, b, y, y + 0.08, -0.14, -0.06);
        kit.box('metal', '#b9bcbc', b - 0.3, b - 0.26, 0.9, 1.9, -0.06, -0.02); }
      [[2.9, 4.9, tx.medWin], [5.2, 7.1, tx.medPoster], [7.4, 9.0, tx.medWin], [9.3, 10.45, tx.shop]].forEach(([a, b, map]) => {
        hole(a, b, 0.3, 3.4); kit.box('glass', '#1f2628', a, b, 0.3, 3.4, -0.18, -0.16); tp(M, (a + b) / 2, 1.85, -0.15, b - a - 0.12, 3.0, map);
        for (const x of [a, b - 0.1]) kit.box('metal', '#16181a', x, x + 0.1, 0.3, 3.4, -0.15, -0.05); kit.box('metal', '#16181a', a, b, 0.3, 0.4, -0.15, -0.05); kit.box('metal', '#16181a', a, b, 3.3, 3.4, -0.15, -0.05);
      });
      // piani superiori: colonna di finestre con gli avvolgibili bianchi abbassati, lesena crema con le finestrelle, bow-window, lesena crema
      for (const [y0, y1] of [[4.8, 6.4], [7.6, 9.2]]) {
        win(1.1, y0, y1, 0.8, { n: 2, frame: WT, glass: GL, roll: 1, rollc: '#ebe7dd', sillc: '#e8e4da' });
        win(2.35, y0, y1, 0.5, { n: 1, frame: WT, glass: GL, roll: 0.3, rollc: '#ebe7dd', sill: false });
        win(8.65, y0, y1, 0.45, { n: 1, frame: WT, glass: GL, roll: 1, rollc: '#ebe7dd', sill: false });
      }
      kit.base = M;
      band(M, -0.05, Lm + 0.05, -0.1, GHm, '#3a3d40', -0.3, 0, 'matte'); kit.base = M;
      for (const y of [1.3, 2.6]) for (const [a, b] of [[0, 1.35], [10.45, Lm]]) kit.box('matte', '#2b2d30', a, b, y - 0.01, y + 0.01, 0, 0.005); // giunti della pietra
      brickBand(M, -0.05, Lm + 0.05, GHm, Hm, BRK);
      band(M, 1.9, 2.8, GHm, Hm - 0.02, CRM, 0, 0.06); band(M, 8.3, 9.0, GHm, Hm - 0.02, CRM, 0, 0.06); band(M, -0.05, 0.4, GHm, Hm - 0.02, CRM, 0, 0.06); kit.base = M;
      kit.box('matte', '#2b2d30', -0.05, Lm + 0.05, GHm - 0.05, GHm + 0.05, 0, 0.08); // copertina del basamento
      // bow-window bianco su due piani
      { const a = 4.0, b = 5.8, d = 0.55;
        kit.box('matte', WT, a, b, 4.2, 4.45, 0, d); kit.box('matte', WT, a, b, 9.3, 9.45, 0, d); kit.box('matte', WT, a, b, 6.75, 7.25, 0, d);
        for (const x of [a, b - 0.08]) kit.box('matte', WT, x, x + 0.08, 4.45, 9.3, 0, d);
        for (const [y0, y1] of [[4.45, 6.75], [7.25, 9.3]]) {
          kit.box('matte', WT, a, b, y0, y0 + 0.5, d - 0.06, d); kit.box('glass', '#3a464c', a + 0.08, b - 0.08, y0 + 0.5, y1, d - 0.08, d - 0.05);
          for (const x of [a + 0.6, b - 0.66]) kit.box('matte', WT, x, x + 0.06, y0 + 0.5, y1, d - 0.07, d - 0.02);
          for (const x of [a, b]) kit.box('glass', '#3a464c', x - 0.03, x + 0.03, y0 + 0.5, y1, 0.05, d - 0.08);
        } }
      I0(); }
    // fianco ovest
    { const M = BW.M(); kit.base = M; clearHoles();
      for (const xc of [3.0, 7.2, 11.4, 15.6]) for (const [y0, y1] of [[4.8, 6.4], [7.6, 9.2]]) win(xc, y0, y1, 0.9, { n: 2, frame: WT, glass: GL, roll: 0.45, rollc: '#ebe7dd', sillc: '#e8e4da' });
      kit.base = M; win(9.5, 0.9, 2.4, 1.0, { n: 2, frame: WT, glass: GL, roll: 0.6, rollc: '#ebe7dd', sillc: '#e8e4da' }); kit.base = M; hole(13.2, 14.2, 0, 2.3); kit.box('matte', '#5a4030', 13.2, 14.2, 0, 2.3, -0.12, -0.08);
      band(M, -0.05, 5.0, -0.1, GHm, '#3a3d40', -0.3, 0, 'matte'); band(M, 5.0, Dm + 0.05, -0.1, GHm, '#cfc8bb'); brickBand(M, -0.05, Dm + 0.05, GHm, Hm, BRK);
      band(M, -0.05, 0.4, GHm, Hm - 0.02, CRM, 0, 0.06); kit.base = M; kit.box('matte', '#2b2d30', -0.05, Dm + 0.05, GHm - 0.05, GHm + 0.05, 0, 0.08); pipe(Dm - 0.3, Hm, '#5a5a58', 0.1); I0(); }
    // retro
    { const M = BS.M(); kit.base = M; clearHoles();
      for (const xc of [2.2, 5.4, 8.6]) { win(xc, 4.8, 6.4, 1.0, { n: 2, frame: WT, glass: GL, roll: 0.5, rollc: '#ebe7dd', sillc: '#e8e4da' }); win(xc, 7.6, 9.2, 1.0, { n: 2, frame: WT, glass: GL, roll: 0.3, rollc: '#ebe7dd', sillc: '#e8e4da' }); win(xc, 1.0, 2.4, 1.0, { n: 2, frame: WT, glass: GL, roll: 0.7, rollc: '#ebe7dd', sillc: '#e8e4da' }); }
      kit.base = M; band(M, -0.05, Lm + 0.05, -0.1, GHm, '#cfc8bb'); brickBand(M, -0.05, Lm + 0.05, GHm, Hm, BRK); I0(); }
    // fianco est: in fondo le finestre, sopra il collegamento due finestre, sul risvolto verso via Roma il distributore e i poggioli
    { const M = BE.M(); kit.base = M; clearHoles();
      for (const xc of [2.4, 5.6]) for (const [y0, y1] of [[1.0, 2.4], [4.8, 6.4], [7.6, 9.2]]) win(xc, y0, y1, 1.0, { n: 2, frame: WT, glass: GL, roll: 0.5, rollc: '#ebe7dd', sillc: '#e8e4da' });
      for (const xc of [xb + 1.6, xb + 4.2]) win(xc, 7.6, 9.2, 0.9, { n: 2, frame: WT, glass: GL, roll: 0.4, rollc: '#ebe7dd', sillc: '#e8e4da' });
      kit.base = M;
      // risvolto: croce verde luminosa, distributore automatico nella nicchia, porta a vetri
      hole(xr + 1.25, xr + 2.35, 0, 2.3); kit.box('matte', '#202326', xr + 1.25, xr + 2.35, 0, 2.3, -0.29, -0.27); tp(M, xr + 1.8, 1.15, -0.26, 1.0, 2.2, tx.vend);
      kit.box('metal', '#1a1c1e', xr + 1.25, xr + 2.35, 2.3, 2.38, -0.29, 0);
      hole(xr + 2.8, xr + 3.8, 0, 2.7); kit.box('glass', '#1f2628', xr + 2.8, xr + 3.8, 0, 2.7, -0.16, -0.14); for (const x of [xr + 2.8, xr + 3.72]) kit.box('metal', '#1a1c1e', x, x + 0.08, 0, 2.7, -0.14, -0.06);
      kit.box('dark', '#1e2224', xr + 0.35, xr + 0.95, 2.35, 2.95, 0, 0.12); tp(M, xr + 0.65, 2.65, 0.125, 0.56, 0.56, tx.cross, { glow: true });
      // poggioli coi serramenti scuri, tendone a righe all'ultimo piano
      for (const [ys, yw0, yw1] of [[3.95, 4.15, 6.5], [6.85, 7.0, 9.3]]) {
        kit.base = M; hole(xr + 1.0, xr + 2.5, yw0, yw1); kit.box('glass', '#2a3236', xr + 1.0, xr + 2.5, yw0, yw1, -0.12, -0.1);
        for (const x of [xr + 1.0, xr + 1.72, xr + 2.44]) kit.box('matte', '#3a3328', x, x + 0.06, yw0, yw1, -0.1, -0.05);
        kit.box('matte', '#d8d3c8', xr + 0.3, Dm - 0.2, ys, ys + 0.17, 0, 1.15); railing(xr + 0.3, Dm - 0.2, ys + 0.17, 1.0, 1.1, '#262626'); railingZ(xr + 0.33, 0.05, 1.1, ys + 0.17, 1.0, '#262626'); railingZ(Dm - 0.23, 0.05, 1.1, ys + 0.17, 1.0, '#262626');
      }
      kit.base = M;
      band(M, xb - 0.05, Dm + 0.05, -0.1, GHm, '#3a3d40', -0.3, 0, 'matte'); band(M, -0.05, xb, -0.1, GHm, '#cfc8bb'); brickBand(M, -0.05, Dm + 0.05, GHm, Hm, BRK);
      band(M, Dm - 0.45, Dm + 0.05, GHm, Hm - 0.02, CRM, 0, 0.06); kit.base = M; kit.box('matte', '#2b2d30', xr, Dm + 0.05, GHm - 0.05, GHm + 0.05, 0, 0.08);
      { const g = new THREE.PlaneGeometry(Dm - 0.2 - xr - 0.3, 1.3); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.awning, side: THREE.DoubleSide, roughness: 0.8 }));
        tx.awning.repeat.set(Math.round((Dm - 0.5 - xr) / 0.5), 1);
        m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation((xr + 0.3 + Dm - 0.2) / 2, 8.95, 0.6)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.55)); m.castShadow = true; scene.add(m);
        kit.box('matte', '#b8322c', xr + 0.3, Dm - 0.2, 8.42, 8.62, 1.12, 1.16); } // mantovana
      pipe(xr + 0.12, Hm, '#5a5a58', 0.1); I0(); }
    bdM.h = Hm; if (bdM.collider) bdM.collider.height = Hm;

    // totem rosso con la croce nera e la fioriera bianca di cemento
    { const Ft = frame(BN.D(1.0, 1.35), unit(NEm, NWm)), M = Ft.M(); kit.base = M;
      kit.box('matte', '#7c7a74', -0.5, 0.5, 0, 0.12, -0.25, 0.25);
      for (const x of [-0.45, 0.33]) kit.box('matte', '#d6301f', x, x + 0.12, 0.12, 4.7, -0.2, 0.2);
      kit.box('matte', '#d6301f', -0.45, 0.45, 4.6, 4.75, -0.2, 0.2); kit.box('matte', '#d6301f', -0.45, 0.45, 0.12, 0.45, -0.2, 0.2);
      kit.box('matte', '#d6301f', 0.45, 1.05, 4.2, 4.32, -0.05, 0.05); // braccio della croce
      kit.box('matte', '#1a1a1a', 0.85, 0.99, 3.6, 4.2, -0.06, 0.06); kit.box('matte', '#1a1a1a', 0.62, 1.22, 3.83, 3.97, -0.06, 0.06);
      tp(M, -0.06, 2.55, 0.155, 0.66, 4.1, tx.totemRed, { glow: true }); tp(M, -0.06, 2.55, -0.155, 0.66, 4.1, tx.totemRed, { glow: true, rotY: Math.PI });
      kit.box('matte', '#8a1d14', -0.33, 0.33, 0.45, 4.6, -0.15, 0.15);
      I0(); boxCol(Ft, -0.5, 0.5, -0.25, 0.25, 4.7);
      const Fp = frame(BN.D(-1.15, 1.45), unit(NEm, NWm)); kit.base = Fp.M(); kit.box('matte', '#e2dfd8', -0.65, 0.65, 0, 0.45, -0.3, 0.3); kit.box('matte', '#5a4a3a', -0.58, 0.58, 0.42, 0.44, -0.23, 0.23); I0(); boxCol(Fp, -0.65, 0.65, -0.3, 0.3, 0.45);
    }
  }

  // ======================================================== piazzale, passaggio laterale, staccionata, verde e cartelli
  // lastre chiare dal marciapiede di via Roma ai fronti, e il passaggio lungo il portico fino in fondo al lotto
  const FENCE = [[-184.2, -69.0], [-183.2, -82.0], [-182.2, -94.0], [-181.3, -106.0]];
  pavePoly([[-183.6, -65.08], [-184.2, -69.0], [-183.2, -82.0], [-182.2, -94.0], [-181.5, -104.6], [-187.5, -104.6], [-190.5, -90], [-196, -88], [-217.5, -80], [-218.0, -74.24], [-211.07, -72.52], [-194.13, -67.84]], 0.06, '#dcd9d2');
  { const g = [[-191.2, -70.1], [-204.5, -73.4], [-185.6, -88.0]]; for (const [x, y] of g) { const F = frame([x, y], [1, 0]); kit.base = F.M(); kit.box('metal', '#3a3c3d', -0.25, 0.25, 0.06, 0.08, -0.25, 0.25); I0(); } } // caditoie

  // auto in sosta a pettine davanti alla farmacia
  { const n = [-unit(NE, NW)[1], unit(NE, NW)[0]]; // verso sud (muso al muro)
    carAt(FN.D(5.7, 3.1), n, '#3b3e42'); carAt(FN.D(8.6, 3.0), n, '#4b4f55'); }
  carAt([-181.55, -68.6], [0.12, -0.99], '#55595c'); // sul bordo della stradina dell'asilo

  // staccionata di doghe grigie sul cordolo di cemento, verso il prato dell'asilo
  for (let i = 1; i < FENCE.length; i++) {
    const a = FENCE[i - 1], b = FENCE[i], F = frame(a, unit(a, b)), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]), M = F.M();
    kit.base = M; kit.box('matte', '#a8a49b', 0, Ls, 0, 0.25, -0.1, 0.1);
    for (let x = 0; x <= Ls + 0.01; x += Ls / Math.max(1, Math.round(Ls / 2))) kit.box('matte', '#6e6b64', x - 0.05, x + 0.05, 0.25, 1.9, -0.1, -0.02);
    kit.box('matte', '#7a776f', 0, Ls, 1.72, 1.8, -0.1, -0.03); I0();
    alphaPlane(M, Ls / 2, 1.05, 0.02, Ls, 1.6, tx.boards, [Ls / 1.2, 1]);
    lineCol(a, b, 0.1, 1.9);
  }
  // all'imbocco: fioriera in corten col grigliato, cespuglio tondo, alberello, siepe con la bacheca, il cartello bianco e il pannello verde
  { const Fc = frame([-184.6, -68.0], unit(FENCE[0], FENCE[1])), M = Fc.M(); kit.base = M; // x lungo la staccionata (verso sud)
    kit.box('matte', '#8a4a2a', -0.9, 0.9, 0, 0.7, -0.45, 0.45); kit.box('matte', '#4a3a2c', -0.84, 0.84, 0.66, 0.68, -0.39, 0.39);
    for (const x of [-0.85, 0.85]) kit.box('metal', '#6c7568', x - 0.025, x + 0.025, 0.7, 2.1, -0.03, 0.03);
    I0(); alphaPlane(M, 0, 1.4, 0, 1.7, 1.4, tx.wire, [17, 14]);
    shrubs(Fc, -0.3, 0, 0.6, ['#5a873a', '#4b7a37', '#6f9442'], 5, 0.68); shrubs(Fc, 0.45, 0.05, 0.5, ['#4b7a37', '#3e6a2e'], 3, 0.68);
    boxCol(Fc, -0.9, 0.9, -0.45, 0.45, 0.7); }
  addTree('bush', -184.1, 66.3, 1.8, { w: 1.15, tint: leafTint('#6a9a3e', 0.72) }); col.addPolygon(boxPolyRot(-184.1, 66.3, 0.7, 0.7, 0), 1.5);
  addTree('aspen', -184.9, 67.2, 4.3, { w: 0.5, tint: leafTint('#93b54c', 0.8) }); // fico giovane
  { const a = [-183.3, -65.9], b = [-183.0, -71.8], F = frame(a, unit(a, b)), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]);
    kit.base = F.M(); hedgeBox(kit, 0, Ls, 0, 1.55, -0.45, 0.45, 'laurel'); I0(); lineCol(a, b, 0.45, 1.5);
    const a2 = [-182.6, -72.2], b2 = [-182.9, -78.5], F2 = frame(a2, unit(a2, b2)), L2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
    kit.base = F2.M(); hedgeBox(kit, 0, L2, 0, 1.35, -0.4, 0.4, 'photinia'); I0(); lineCol(a2, b2, 0.4, 1.3); }
  { const U = unit([-182.6, -71.8], [-183.0, -65.9]); // pannelli rivolti a est, verso la stradina
    const board = (p, w, h, y0, map, frameC, glow) => {
      const F = frame(p, U), M = F.M(); kit.base = M;
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) kit.box('metal', frameC, x - 0.04, x + 0.04, 0, y0 + h, -0.04, 0.04);
      kit.box('metal', frameC, -w / 2, w / 2, y0 - 0.06, y0 + h + 0.06, -0.06, 0.0); kit.box('metal', frameC, -w / 2 - 0.04, w / 2 + 0.04, y0 + h + 0.04, y0 + h + 0.12, -0.1, 0.08);
      I0(); tp(M, 0, y0 + h / 2, 0.005, w - 0.08, h - 0.08, map, glow ? { glow: true } : undefined); boxCol(F, -w / 2, w / 2, -0.1, 0.1, y0 + h);
    };
    board([-182.65, -66.6], 1.3, 1.0, 1.0, tx.bacheca, '#24452e');
    board([-182.6, -68.0], 0.9, 0.6, 1.15, tx.white, '#9a9c9c');
    board([-182.55, -69.4], 1.3, 1.0, 1.0, tx.led, '#1a1a1a', true); }
  // palo del parcheggio: pannello integrativo, P, freccia
  { const F = frame([-184.3, -65.5], [-0.95, 0.31]), M = F.M(); kit.base = M; // rivolto verso via Roma
    kit.box('metal', '#9aa0a6', -0.04, 0.04, 0, 3.55, -0.04, 0.04);
    for (const [y0, h, w] of [[1.85, 0.42, 0.56], [2.32, 0.6, 0.6], [3.0, 0.45, 0.6]]) kit.box('metal', '#9aa0a6', -w / 2, w / 2, y0, y0 + h, -0.07, -0.05);
    I0(); tp(M, 0, 2.06, -0.045, 0.56, 0.42, tx.arrow); tp(M, 0, 2.62, -0.045, 0.6, 0.6, tx.pSign); tp(M, 0, 3.22, -0.045, 0.6, 0.45, tx.topSign);
    boxCol(F, -0.06, 0.06, -0.06, 0.06, 3.5); }

  // alberi: il grande albero scuro fra la staccionata e la stradina, il prato dell'asilo, gli alberi alti in fondo
  const T = (sp, x, y, H, w, c, l, rc = 0.3) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, l) }); col.addPolygon(boxPolyRot(x, -y, rc, rc, 0), 4); };
  T('magnolia', -180.8, -74.6, 10.5, 0.95, '#1d3322', 0.36, 0.35);
  T('broad', -176.5, -97.0, 13, 0.85, '#6f9a3e', 0.7);
  T('aspen', -183.6, -113.0, 16, 0.9, '#7aa642', 0.72);
  T('aspen', -176.0, -118.5, 15, 0.9, '#6f9a3e', 0.72);
  T('broad', -189.5, -117.0, 12, 0.9, '#5f8a3a', 0.65);
  T('broad', -207.0, -98.5, 9, 0.8, '#557f36', 0.62);
  T('bush', -170.5, -88.0, 2.6, 1.0, '#4f7a34', 0.62, 0.2);
  T('broad', -167.6, -104.0, 6, 0.7, '#6a8f3c', 0.68, 0.2);

  // ======================================================== palazzo della macelleria (OSM 367673052) e corpo dietro (367675553)
  //   intonaco rosa pallido, piano terra a fasce salmone e rosa con le lesene d'angolo a bugne, vetrina vuota col portoncino 27,
  //   cancelletto estensibile del 28 sotto il poggiolo a balaustrini, vetrina della macelleria con la fascia gialla; piano nobile con le
  //   persiane rosso scuro, i grembiuli lilla sotto i davanzali e i cappelli ocra; fregio con le finestrelle quadrate del sottotetto e
  //   le mensoline ocra sotto la gronda; sul passaggio verso il centro medico la porta bianca con la pensilina, i bidoni, la finestra con
  //   l'inferriata e il condizionatore; in fondo il cancello scorrevole grigio; su via Fornaci il cancelletto all'angolo, la lapide,
  //   la rastrelliera; dietro il corpo basso rosa e crema con la cassa vetrata sul poggiolo e il poggiolo lungo verso il passaggio
  const bdP = B.get(NI_MAC), bdQ = B.get(NI_MAC_B);
  if (bdP) {
    const [NE3, SE3, SW3, NW3] = bdP.poly;
    const F3 = frame(NE3, unit(NE3, NW3)), L3 = Math.hypot(NW3[0] - NE3[0], NW3[1] - NE3[1]), D3 = -F3.toF(...SE3)[1], H3 = 8.45;
    const SAL = '#e29c84', PNK = '#f0c6b0', WALL = '#ead2bd', CRM = '#f1e9dc', LAV = '#8f88a6', OCH = '#d7a44c', RED = '#8a3832', GT = '#3a3d40';
    bodyF(F3, [[0.3, -0.3], [L3 - 0.3, -0.3], [L3 - 0.3, -D3 + 0.3], [0.3, -D3 + 0.3]], 0, H3, WALL);
    hipRoof(kit, 'roof', '#9a5a46', { M: F3.M(L3 / 2, -D3 / 2), L: L3, W: D3 }, H3 + 0.08 + 0.75 * 0.3, { eave: 0.75, pitch: 0.3 }); I0();
    kit.base = F3.M(); kit.box('plaster', '#c98a72', 8.6, 9.2, H3 - 0.5, H3 + 2.1, -2.6, -2.0); kit.box('matte', '#8a8580', 8.5, 9.3, H3 + 2.1, H3 + 2.18, -2.7, -1.9); kit.box('matte', '#8a8580', 8.75, 9.05, H3 + 2.18, H3 + 2.45, -2.45, -2.15); I0(); // comignolo
    const tubeL = (a, b, rr, c) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Lt = v.length(), g = new THREE.CylinderGeometry(rr, rr, Lt, 5); g.translate(0, Lt / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(...a); kit.add('metal', g, c); };
    const freeSegs = (a, b, ya, yb, m = 0.14) => { let segs = [[a, b]]; for (const h of holes()) { if (h[3] <= ya || h[2] >= yb) continue; const ha = h[0] - m, hb = h[1] + m; segs = segs.flatMap(([p, q]) => (hb <= p || ha >= q ? [[p, q]] : [[p, Math.max(p, ha)], [Math.min(q, hb), q]].filter(([u, v]) => v - u > 0.04))); } return segs; };
    const stripes = (x0, x1) => { for (let k = 0, y = 0.32; y < 3.18; y += 0.24, k++) if (k % 2) for (const [a, b] of freeSegs(x0, x1, y, y + 0.24)) kit.box('plaster', PNK, a, b, y, y + 0.24, 0, 0.008); };
    const pier = (x0, x1, worn) => { // lesena d'angolo a bugne color crema
      kit.box('plaster', CRM, x0, x1, 0, H3 - 0.5, 0, 0.05);
      for (let y = 0.36; y < H3 - 0.6; y += 0.36) kit.box('matte', '#d9cebd', x0, x1, y - 0.012, y + 0.012, 0.05, 0.056);
      if (worn) for (const [a, b, y0, y1] of worn) kit.box('plaster', '#b9b2a6', a, b, y0, y1, 0.05, 0.058); // intonaco caduto
    };
    const apron = (a, b, y1) => { const xc = (a + b) / 2, s = new THREE.Shape([new THREE.Vector2(a, y1), new THREE.Vector2(b, y1), new THREE.Vector2(b, y1 - 0.38), new THREE.Vector2(xc, y1 - 0.58), new THREE.Vector2(a, y1 - 0.38)]); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); kit.add('plaster', g, LAV); };
    const cap = (a, b, y0) => { const s = new THREE.Shape([new THREE.Vector2(a - 0.14, y0), new THREE.Vector2(b + 0.14, y0), new THREE.Vector2(b + 0.02, y0 + 0.24), new THREE.Vector2(a - 0.02, y0 + 0.24)]); const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); kit.add('plaster', g, OCH); };
    // finestra del piano nobile: persiane chiuse o aperte (accostate al muro), cornice crema, grembiule lilla, cappello ocra
    const winN = (M, xc, w, open, y0 = 4.5, y1 = 6.6, apr = true) => {
      kit.base = M; const a = xc - w / 2, b = xc + w / 2;
      win(xc, y0, y1, w, { n: 2, frame: '#f4f1ea', glass: '#3f4a52', curtain: open ? '#efeee8' : null, sill: false }); kit.base = M;
      kit.box('matte', CRM, a - 0.1, b + 0.1, y0 - 0.08, y0, 0, 0.1);
      surround(a, b, y0, y1, CRM, 0.14, 0.04);
      if (open) { kit.box('slats', RED, a - w / 2 - 0.16, a - 0.15, y0 + 0.02, y1 - 0.02, 0.04, 0.07); kit.box('slats', RED, b + 0.15, b + w / 2 + 0.16, y0 + 0.02, y1 - 0.02, 0.04, 0.07); }
      else { kit.box('slats', RED, a + 0.01, xc - 0.005, y0 + 0.02, y1 - 0.02, -0.05, -0.01); kit.box('slats', RED, xc + 0.005, b - 0.01, y0 + 0.02, y1 - 0.02, -0.05, -0.01); }
      if (apr) apron(a - 0.05, b + 0.05, y0 - 0.1); cap(a, b, y1 + 0.16); kit.base = M;
    };
    const attic = (M, xc, closed) => { kit.base = M; const a = xc - 0.24, b = xc + 0.24; hole(a, b, 7.25, 7.68); kit.box('glass', '#3a4248', a, b, 7.25, 7.68, -0.1, -0.08); if (closed) kit.box('slats', RED, a + 0.01, b - 0.01, 7.26, 7.67, -0.07, -0.04); surround(a, b, 7.25, 7.68, LAV, 0.08, 0.03); kit.box('matte', LAV, a - 0.08, b + 0.08, 7.17, 7.25, 0, 0.03); };
    const cornice = (M, x0, x1) => { kit.base = M;
      kit.box('matte', CRM, x0 - 0.05, x1 + 0.05, 7.9, 8.05, 0, 0.14); kit.box('matte', LAV, x0, x1, 7.82, 7.9, 0, 0.02);
      for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.55) { kit.box('matte', OCH, x - 0.06, x + 0.06, 8.05, 8.38, 0, 0.42); kit.box('matte', '#b98a3c', x - 0.06, x + 0.06, 8.05, 8.12, 0.3, 0.42); }
      kit.box('matte', '#e9dcc0', x0 - 0.75, x1 + 0.75, 8.38, 8.45, 0, 0.75); kit.box('matte', '#6a4a32', x0 - 0.75, x1 + 0.75, 8.36, 8.52, 0.72, 0.78); I0(); };
    const groundTop = (M, x0, x1) => { kit.base = M; kit.box('matte', CRM, x0, x1, 3.2, 3.48, 0, 0.09); kit.box('matte', LAV, x0, x1, 3.29, 3.39, 0.09, 0.096); kit.box('matte', '#b88070', x0, x1, 0, 0.32, 0, 0.012); };

    // --- facciata nord su via Roma (x da est)
    { const M = F3.M(); kit.base = M; clearHoles();
      // vetrina vuota con la pellicola satinata e il portoncino 27 nello stesso telaio
      { const a = 0.75, b = 2.85; hole(a, b, 0.15, 3.0); kit.box('glass', '#2c3439', a, b, 0.15, 3.0, -0.14, -0.12); tp(M, (a + b) / 2, 1.2, -0.11, b - a - 0.1, 1.9, tx.frost);
        for (const [x0, x1] of [[a, a + 0.08], [b - 0.08, b]]) kit.box('metal', GT, x0, x1, 0.15, 3.0, -0.12, -0.05);
        for (const y of [0.15, 2.5, 2.92]) kit.box('metal', GT, a, b, y, y + 0.08, -0.12, -0.05); kit.box('matte', '#cfc8bb', a - 0.05, b + 0.05, 0.08, 0.15, -0.05, 0.08); }
      { const a = 2.9, b = 3.85; hole(a, b, 0, 3.0); kit.box('glass', '#2a3236', a, b, 0, 3.0, -0.14, -0.12);
        for (const [x0, x1] of [[a, a + 0.08], [b - 0.08, b]]) kit.box('metal', GT, x0, x1, 0, 3.0, -0.12, -0.05);
        for (const y of [0, 2.45, 2.92]) kit.box('metal', GT, a, b, y, y + 0.08, -0.12, -0.05); kit.box('metal', '#b9bcbc', b - 0.22, b - 0.18, 0.9, 1.5, -0.05, -0.01); }
      kit.box('metal', GT, 2.85, 2.9, 0, 3.0, -0.12, -0.05);
      tp(M, 4.1, 1.85, 0.012, 0.16, 0.16, tx.n27);
      // portoncino 28 dietro il cancelletto estensibile
      { const a = 5.0, b = 6.15, y1 = 2.8; hole(a, b, 0, y1); kit.box('matte', '#4e3a2c', a, b, 0, y1, -0.2, -0.17); for (let y = 0.3; y < y1 - 0.2; y += 0.6) kit.box('matte', '#3e2e22', a + 0.1, b - 0.1, y, y + 0.04, -0.17, -0.16);
        const xs = []; for (let x = a + 0.05; x < b - 0.03; x += (b - a - 0.1) / 8) xs.push(x);
        for (const x of xs) kit.box('metal', '#1c1c1c', x - 0.012, x + 0.012, 0.05, y1 - 0.05, -0.08, -0.06);
        for (let i = 1; i < xs.length; i++) for (let y = 0.1; y < y1 - 0.35; y += 0.42) { tubeL([xs[i - 1], y, -0.07], [xs[i], y + 0.21, -0.07], 0.008, '#1c1c1c'); tubeL([xs[i - 1], y + 0.42, -0.07], [xs[i], y + 0.21, -0.07], 0.008, '#1c1c1c'); }
        kit.box('metal', '#1c1c1c', a, b, y1 - 0.1, y1 - 0.05, -0.09, -0.05); kit.box('metal', '#1c1c1c', a, b, 0.03, 0.08, -0.09, -0.05);
        surround(a, b, 0, y1, CRM, 0.13, 0.04); kit.base = M; kit.box('matte', '#bdb6aa', a - 0.05, b + 0.05, 0, 0.1, -0.2, 0.12); }
      tp(M, 6.37, 1.85, 0.012, 0.16, 0.16, tx.n28);
      // vetrina della macelleria
      { const a = 7.3, b = 10.1, y1 = 3.0; hole(a, b, 0.1, y1); kit.box('glass', '#38434a', a, b, 0.25, y1, -0.14, -0.12); tp(M, (a + b) / 2, 1.3, -0.11, b - a - 0.2, 2.0, tx.shopE);
        tp(M, (a + b) / 2, 2.62, -0.11, b - a - 0.16, 0.36, tx.mac);
        for (const x of [a, (a + b) / 2 - 0.04, b - 0.08]) kit.box('metal', '#4a4d50', x, x + 0.08, 0.1, y1, -0.12, -0.05);
        for (const y of [0.1, 2.38, 2.92]) kit.box('metal', '#4a4d50', a, b, y, y + 0.08, -0.12, -0.05); kit.box('metal', '#4a4d50', a, b, 0.18, 0.25, -0.12, -0.05);
        surround(a, b, 0.1, y1, CRM, 0.12, 0.04); kit.base = M; kit.box('matte', '#bdb6aa', a - 0.05, b + 0.05, 0.02, 0.1, -0.2, 0.1); }
      // piano nobile: finestre, porta finestra del poggiolo, sottotetto
      for (const [xc, open] of [[1.75, false], [3.4, true], [7.7, false], [9.2, false], [10.55, true]]) { winN(M, xc, 0.95, open); attic(M, xc, !open); }
      winN(M, 5.58, 1.0, true, 3.82, 6.6, false); attic(M, 5.58, false);
      band(M, -0.05, L3 + 0.05, -0.1, 3.5, SAL); band(M, -0.05, L3 + 0.05, 3.5, 7.95, WALL); kit.base = M;
      stripes(0.6, L3 - 0.6); groundTop(M, 0.6, L3 - 0.6); kit.base = M;
      pier(0, 0.6); pier(L3 - 0.6, L3, [[L3 - 0.6, L3, 0.4, 2.1], [L3 - 1.6, L3 - 0.62, 0.3, 1.2]]); kit.base = M;
      for (const [x0, x1, y0, y1, c] of [[10.35, 10.8, 0.4, 1.15, '#bdb4a8'], [10.55, 11.15, 0.9, 1.9, '#c7bdb0'], [10.3, 10.6, 1.6, 2.35, '#b3aa9e'], [10.75, 11.05, 2.0, 2.6, '#cfc5b8'], [10.6, 10.85, 0.55, 0.85, '#a8604a']]) kit.box('plaster', c, x0, x1, y0, y1, 0, 0.012); // pilastro scrostato: intonaco grigio e un mattone a vista
      kit.box('plaster', '#d8d0c4', L3 - 0.55, L3 - 0.05, 4.7, 5.1, 0.05, 0.07); // lapide sullo spigolo
      // poggiolo a balaustrini su mensole
      { const a = 4.72, b = 6.44, dz = 0.85, ys = 3.62;
        kit.box('matte', '#d9d4c8', a, b, ys, ys + 0.18, 0, dz); kit.box('matte', '#7c786e', a, b, ys - 0.02, ys, 0.1, dz - 0.05);
        for (const x of [a + 0.18, b - 0.3]) { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.7, 0), new THREE.Vector2(0.7, -0.12), new THREE.Vector2(0.15, -0.55), new THREE.Vector2(0, -0.55)]); const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x + 0.12, ys, 0); kit.add('matte', g, '#d8c79a'); }
        kit.box('matte', '#d6d2c6', a + 0.02, b - 0.02, ys + 0.18, ys + 0.28, 0.05, dz - 0.03); kit.box('matte', '#d6d2c6', a, b, ys + 0.86, ys + 0.96, 0.03, dz);
        const bal = (x, z) => { const g = new THREE.LatheGeometry([[0.045, 0], [0.06, 0.08], [0.035, 0.2], [0.07, 0.38], [0.04, 0.52], [0.05, 0.58]].map(([r0, y]) => new THREE.Vector2(r0, y)), 7); g.translate(x, ys + 0.28, z); kit.add('matte', g, '#e2ded4'); };
        for (let x = a + 0.12; x < b - 0.08; x += 0.17) bal(x, dz - 0.1);
        for (const x of [a + 0.08, b - 0.08]) for (let z = 0.12; z < dz - 0.15; z += 0.17) bal(x, z);
        for (const x of [a + 0.08, b - 0.08]) kit.box('matte', '#d6d2c6', x - 0.06, x + 0.06, ys + 0.18, ys + 0.96, 0.03, dz);
        kit.box('matte', '#6f6b62', a + 0.1, b - 0.1, ys - 0.25, ys - 0.02, 0, 0.01); } // colatura sotto la soletta
      pipe(L3 - 0.08, H3 - 0.1, '#6a6460', 0.1); pipe(0.08, H3 - 0.1, '#6a6460', 0.1);
      I0(); cornice(M, 0, L3); }

    // --- fianco est sul passaggio (x da sud)
    const E3 = frame(SE3, unit(SE3, NE3));
    { const M = E3.M(); kit.base = M; clearHoles();
      hole(0.6, 1.5, 0, 2.25); kit.box('matte', '#efeee8', 0.6, 1.5, 0, 2.25, -0.14, -0.1); kit.box('metal', '#9a9c9c', 1.3, 1.34, 0.95, 1.15, -0.1, -0.05); surround(0.6, 1.5, 0, 2.25, CRM, 0.1, 0.04);
      kit.base = M; kit.box('metal', '#8f9396', 0.35, 1.75, 2.48, 2.53, 0, 0.75); kit.box('glass', '#a9b8bf', 0.38, 1.72, 2.53, 2.55, 0.02, 0.73); tubeL([0.4, 2.15, 0], [0.4, 2.5, 0.7], 0.012, '#8f9396'); tubeL([1.7, 2.15, 0], [1.7, 2.5, 0.7], 0.012, '#8f9396'); // pensilina
      { const a = 5.8, b = 6.7; hole(a, b, 0.9, 2.7); kit.box('glass', '#3a444a', a, b, 0.9, 2.7, -0.12, -0.1); for (let x = a + 0.1; x < b - 0.05; x += 0.13) kit.box('metal', '#222', x - 0.01, x + 0.01, 0.9, 2.7, -0.02, 0.0); for (const y of [1.3, 2.3]) kit.box('metal', '#222', a, b, y - 0.01, y + 0.01, -0.02, 0.0); surround(a, b, 0.9, 2.7, CRM, 0.1, 0.04); kit.base = M; kit.box('matte', CRM, a - 0.08, b + 0.08, 0.84, 0.9, 0, 0.1); }
      kit.base = M; ac(4.6, 2.2, 0.02); kit.box('metal', '#ddd', 4.55, 4.6, 0.3, 2.2, 0.02, 0.05);
      winN(M, 3.0, 0.95, false); attic(M, 3.0, true); winN(M, 6.2, 0.95, true); attic(M, 6.2, false);
      band(M, -0.05, D3 + 0.05, -0.1, 3.5, SAL); band(M, -0.05, D3 + 0.05, 3.5, 7.95, WALL); kit.base = M;
      stripes(0, D3 - 0.6); groundTop(M, 0, D3 - 0.6); kit.base = M; pier(D3 - 0.6, D3); pipe(0.2, H3 - 0.1, '#6a6460', 0.1); pipe(D3 - 0.75, H3 - 0.1, '#6a6460', 0.1);
      I0(); cornice(M, 0, D3);
      // bidoni e vasi accanto alla porta
      kit.base = M; kit.box('matte', '#2f5fae', 1.85, 2.45, 0, 1.05, 0.15, 0.75); kit.box('matte', '#24488a', 1.82, 2.48, 1.05, 1.12, 0.12, 0.78);
      kit.box('matte', '#e9e9e4', 2.55, 3.1, 0, 0.95, 0.2, 0.7); kit.box('matte', '#d4d4cf', 2.52, 3.13, 0.95, 1.02, 0.17, 0.73);
      for (const [x, z] of [[0.3, 0.35], [3.4, 0.3]]) { const p = new THREE.CylinderGeometry(0.2, 0.15, 0.32, 10); p.translate(x, 0.16, z); kit.add('matte', p, '#a65a3a'); }
      I0(); shrubs(E3, 0.3, 0.35, 0.35, ['#4f7a34', '#6a9a3e'], 3, 0.3); shrubs(E3, 3.4, 0.3, 0.3, ['#5c8a3c', '#3f6a2e'], 3, 0.3);
      boxCol(E3, 1.8, 3.15, 0.1, 0.8, 1.1); }

    // --- fianco ovest su via Fornaci (x da nord)
    const W3f = frame(NW3, unit(NW3, SW3));
    { const M = W3f.M(); kit.base = M; clearHoles();
      { const a = 0.75, b = 1.75, y1 = 2.6; hole(a, b, 0, y1); kit.box('matte', '#4e3a2c', a, b, 0, y1, -0.2, -0.17);
        const xs = []; for (let x = a + 0.05; x < b - 0.03; x += (b - a - 0.1) / 7) xs.push(x);
        for (const x of xs) kit.box('metal', '#1c1c1c', x - 0.012, x + 0.012, 0.05, y1 - 0.05, -0.08, -0.06);
        for (let i = 1; i < xs.length; i++) for (let y = 0.1; y < y1 - 0.35; y += 0.42) { tubeL([xs[i - 1], y, -0.07], [xs[i], y + 0.21, -0.07], 0.008, '#1c1c1c'); tubeL([xs[i - 1], y + 0.42, -0.07], [xs[i], y + 0.21, -0.07], 0.008, '#1c1c1c'); }
        surround(a, b, 0, y1, CRM, 0.12, 0.04); }
      { const a = 6.9, b = 7.4; hole(a, b, 1.3, 2.4); kit.box('glass', '#3a444a', a, b, 1.3, 2.4, -0.12, -0.1); for (let x = a + 0.08; x < b - 0.04; x += 0.11) kit.box('metal', '#222', x - 0.01, x + 0.01, 1.3, 2.4, -0.02, 0); surround(a, b, 1.3, 2.4, CRM, 0.08, 0.04); }
      winN(M, 2.0, 0.95, false); attic(M, 2.0, true); winN(M, 6.0, 0.95, false); attic(M, 6.0, true);
      band(M, -0.05, D3 + 0.05, -0.1, 3.5, SAL); band(M, -0.05, D3 + 0.05, 3.5, 7.95, WALL); kit.base = M;
      stripes(0.6, D3); groundTop(M, 0.6, D3); kit.base = M; pier(0, 0.6, [[0, 0.6, 0.3, 2.8], [0.6, 1.1, 2.0, 2.9]]); pipe(D3 - 0.2, H3 - 0.1, '#6a6460', 0.1);
      I0(); cornice(M, 0, D3);
      // rastrelliera arrugginita lungo il muro
      kit.base = M; kit.box('metal', '#6e4430', 2.3, 4.9, 0.05, 0.09, 0.25, 0.29); kit.box('metal', '#6e4430', 2.3, 4.9, 0.05, 0.09, 0.85, 0.89);
      for (let x = 2.45; x < 4.85; x += 0.42) { const g = new THREE.TorusGeometry(0.3, 0.015, 4, 10, Math.PI); g.rotateY(Math.PI / 2); g.translate(x, 0.08, 0.57); kit.add('metal', g, '#7a4a32'); }
      I0(); boxCol(W3f, 2.3, 4.9, 0.2, 0.9, 0.5); }
    // --- retro sopra il corpo basso
    { const S3 = frame(SW3, unit(SW3, SE3)), M = S3.M(); kit.base = M; clearHoles();
      for (const xc of [2.4, 6.0, 9.6]) attic(M, xc, true);
      band(M, -0.05, L3 + 0.05, -0.1, 7.95, WALL); kit.base = M; pier(0, 0.6); pier(L3 - 0.6, L3); I0(); cornice(M, 0, L3); }
    bdP.h = H3; if (bdP.collider) bdP.collider.height = H3;

    // marciapiede in masselli dal cordolo al muro (davanti al palazzo il bordo della via Roma è a 5,5 m dall'asse)
    { const C = [-212.4, -67.7], U = unit(C, [-237.8, -74.0]), R = frame(C, U), xa = R.toF(...NE3)[0] - 0.6, xb = R.toF(...NW3)[0] + 1.1, zf = Math.min(R.toF(...NE3)[1], R.toF(...NW3)[1]) - 0.05;
      kit.base = R.M(); kit.box('pavers', '#b89184', xa, xb, 0, 0.17, zf, -3.75); kit.box('matte', '#c7c3bb', xa, xb, 0, 0.18, -3.75, -3.58); I0(); }
  }
  if (bdQ) {
    const P = bdQ.poly, [SE5, , , SW5, NW5, NE5] = P, H5 = 6.6, CR5 = '#efe2cf', PK5 = '#e6a790', WT5 = '#f4f2ec';
    const DATA = { D: (x, z) => [x, z] };
    bodyF(DATA, P, 0, H5, CR5);
    { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); // gronda: poligono allargato di 0,7 m, falde fino al baricentro
      let A2 = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A2 += p[0] * q[1] - q[0] * p[1]; }
      const sg = A2 > 0 ? 1 : -1; // antiorario: la normale esterna sta a destra del lato
      const out = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u1 = unit(a, p), u2 = unit(p, b), n1 = [u1[1] * sg, -u1[0] * sg], n2 = [u2[1] * sg, -u2[0] * sg], bi = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...bi) || 1, cs = Math.max(0.5, (bi[0] * n1[0] + bi[1] * n1[1]) / l); return [p[0] + bi[0] / l * 0.7 / cs, p[1] + bi[1] / l * 0.7 / cs]; });
      kit.base = VERT; kit.prism('matte', WT5, out, H5 - 0.04, H5 + 0.18); I0();
      const pos = [], uv = [], yt = H5 + 0.18;
      for (let i = 0; i < out.length; i++) { const p = out[i], q = out[(i + 1) % out.length]; let t = [[p[0], yt, -p[1]], [q[0], yt, -q[1]], [c[0], yt + 1.5, -c[1]]];
        const e1 = [t[1][0] - t[0][0], 0, t[1][2] - t[0][2]], e2 = [t[2][0] - t[0][0], 0, t[2][2] - t[0][2]]; if (e1[2] * e2[0] - e1[0] * e2[2] < 0) t = [t[0], t[2], t[1]];
        for (const v of t) { pos.push(...v); uv.push(v[0] * 0.5, v[2] * 0.5); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); kit.add('roof', g, '#8a5a48'); }
    const rollW = (M, xc, y0, y1, w, roll = 0.4) => { kit.base = M; kit.box('glass', '#3c464c', xc - w / 2, xc + w / 2, y0, y1, 0.0, 0.02); for (const x of [xc - w / 2, xc + w / 2]) kit.box('matte', WT5, x - 0.04, x + 0.04, y0, y1, 0, 0.06); kit.box('slats', '#9a6a4a', xc - w / 2, xc + w / 2, y1 - (y1 - y0) * roll, y1, 0.02, 0.05); kit.box('matte', WT5, xc - w / 2 - 0.08, xc + w / 2 + 0.08, y0 - 0.06, y0, 0, 0.12); };
    // fianco ovest su via Fornaci (x da nord): cassa vetrata bianca sopra il poggiolo, condizionatore, porta, finestra con l'avvolgibile
    { const Fw = frame(NW5, unit(NW5, SW5)), Lw = Math.hypot(SW5[0] - NW5[0], SW5[1] - NW5[1]), M = Fw.M(); kit.base = M;
      kit.box('plaster', PK5, 0, Lw, 0, 3.0, 0, 0.012); kit.box('matte', WT5, 0, Lw, 3.0, 3.12, 0, 0.06);
      kit.box('matte', '#d8d3c8', 0.6, 2.9, 3.0, 3.15, 0, 1.0); railing(0.6, 2.9, 3.15, 0.95, 0.97, WT5); railingZ(0.62, 0.05, 0.97, 3.15, 0.95, WT5); railingZ(2.88, 0.05, 0.97, 3.15, 0.95, WT5);
      kit.box('matte', WT5, 0.8, 2.7, 3.15, 5.75, 0, 0.55); kit.box('glass', '#55646c', 0.9, 2.6, 3.4, 5.55, 0.55, 0.57); for (const x of [0.9, 1.72, 2.54]) kit.box('matte', WT5, x, x + 0.06, 3.4, 5.55, 0.55, 0.6); kit.box('matte', WT5, 0.75, 2.75, 5.75, 5.85, -0.05, 0.62);
      ac(1.6, 2.0, 0.02); kit.base = M;
      kit.box('matte', '#5a4434', 4.0, 4.95, 0, 2.2, 0, 0.05); kit.box('matte', WT5, 3.9, 5.05, 2.2, 2.3, 0, 0.08);
      rollW(M, 7.3, 0.9, 2.2, 0.9, 0.5); rollW(M, 5.2, 3.9, 5.4, 1.0); rollW(M, 7.6, 3.9, 5.4, 1.0, 0.25);
      I0(); }
    // fianco est sul passaggio (x da sud): poggiolo lungo col parapetto pieno bianco
    { const Fe = frame(SE5, unit(SE5, NE5)), Le = Math.hypot(NE5[0] - SE5[0], NE5[1] - SE5[1]), M = Fe.M(); kit.base = M;
      kit.box('plaster', PK5, 0, Le, 0, 3.0, 0, 0.012); kit.box('matte', WT5, 0, Le, 3.0, 3.12, 0, 0.06);
      kit.box('matte', '#d8d3c8', 6.5, Le - 0.4, 3.0, 3.15, 0, 1.2); kit.box('plaster', WT5, 6.5, Le - 0.4, 3.15, 4.15, 1.1, 1.2); for (const x of [6.5, Le - 0.5]) kit.box('plaster', WT5, x, x + 0.1, 3.15, 4.15, 0, 1.2); kit.box('matte', '#dedad0', 6.45, Le - 0.35, 4.15, 4.2, 1.05, 1.25);
      for (const xc of [7.6, 10.4]) { kit.box('glass', '#3c464c', xc - 0.6, xc + 0.6, 3.15, 5.4, 0, 0.02); kit.box('slats', '#9a6a4a', xc - 0.6, xc + 0.6, 4.7, 5.4, 0.02, 0.05); for (const x of [xc - 0.6, xc, xc + 0.6]) kit.box('matte', WT5, x - 0.04, x + 0.04, 3.15, 5.4, 0, 0.06); }
      rollW(M, 2.4, 3.9, 5.4, 1.0); rollW(M, 4.6, 3.9, 5.4, 1.0, 0.6); rollW(M, 3.4, 0.9, 2.2, 1.0, 0.7);
      kit.box('matte', '#ece9e2', 8.6, 9.6, 0, 2.3, 0, 0.05); kit.box('metal', '#9a9c9c', 9.4, 9.44, 1.0, 1.15, 0.05, 0.09);
      pipe(0.15, H5, '#8d8479', 0.1); I0(); }
    // fianchi sud
    for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1], Fs = frame(b, unit(b, a)), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]), M = Fs.M(); kit.base = M;
      kit.box('plaster', PK5, 0, Ls, 0, 3.0, 0, 0.012); if (Ls > 3) { rollW(M, Ls * 0.35, 3.9, 5.4, 1.0, 0.5); rollW(M, Ls * 0.7, 0.9, 2.2, 0.9, 0.6); } I0(); }
    bdQ.h = H5; if (bdQ.collider) bdQ.collider.height = H5;
    // verso via Fornaci: muretto con la ringhiera, cancelletto, tuia
    { const a = [SW5[0] + 0.3, SW5[1] - 0.4], b = [SW5[0] + 0.85, SW5[1] - 4.2], F = frame(a, unit(a, b)), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = F.M();
      kit.box('matte', '#c9c5bc', 0, Ls, 0, 0.5, -0.12, 0.12); railing(0, Ls - 1.1, 0.5, 0.65, 0, '#9a9c9a'); kit.box('metal', '#9a9c9a', Ls - 1.05, Ls - 0.05, 0.05, 1.15, -0.02, 0.02); I0(); lineCol(a, b, 0.12, 1.15);
      addTree('fir', SW5[0] + 1.6, -(SW5[1] - 1.8), 3.4, { w: 0.55, tint: leafTint('#3d6235', 0.55) }); col.addPolygon(boxPolyRot(SW5[0] + 1.6, -(SW5[1] - 1.8), 0.4, 0.4, 0), 3); }
  }
  // passaggio fra il palazzo e il centro medico: cemento, canaletta, cancello scorrevole grigio in fondo, siepe e albero oltre
  if (bdP && bdQ) {
    const NE3 = bdP.poly[0], SE3 = bdP.poly[1], NE5 = bdQ.poly[5], SE5 = bdQ.poly[0];
    const t = (y) => [NE5[0] + (SE5[0] - NE5[0]) * (y - NE5[1]) / (SE5[1] - NE5[1]), y]; // muro est del corpo dietro alla quota y
    const g1 = [-215.1, -84.6], g0 = t(-85.4);
    pavePoly([[-218.0, -74.24], [-217.5, -80], [-215.9, -80.2], g1, g0, [NE5[0], NE5[1]], SE3, NE3], 0.065, '#cfccc4', 'matte');
    { const a = [-218.1, -74.9], b = [NE3[0] + 0.1, NE3[1] - 0.25], F = frame(a, unit(a, b)), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = F.M(); kit.box('metal', '#4a4c4e', 0, Ls, 0.065, 0.08, -0.12, 0.12); for (let x = 0.05; x < Ls; x += 0.06) kit.box('metal', '#2a2c2e', x, x + 0.02, 0.08, 0.085, -0.1, 0.1); I0(); }
    { const F = frame(g0, unit(g0, g1)), Ls = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]), M = F.M(); kit.base = M;
      for (const x of [0.1, Ls - 0.1]) kit.box('metal', '#6e7274', x - 0.08, x + 0.08, 0, 1.9, -0.08, 0.08);
      kit.box('metal', '#5a5e60', 0.2, Ls - 0.2, 0.05, 0.12, -0.06, 0.06); kit.box('metal', '#8a8e90', 0.2, Ls - 0.2, 0.12, 1.7, -0.03, 0.03);
      for (let x = 0.3; x < Ls - 0.25; x += 0.14) kit.box('metal', '#6a6e70', x, x + 0.04, 0.15, 1.65, 0.03, 0.045);
      kit.box('metal', '#e2b31c', Ls / 2 - 0.15, Ls / 2 + 0.15, 1.2, 1.35, 0.045, 0.05); I0(); lineCol(g0, g1, 0.1, 1.8);
      const h0 = [g0[0] + 0.4, g0[1] - 1.2], h1 = [g1[0] - 0.3, g1[1] - 1.1], Fh = frame(h0, unit(h0, h1)), Lh = Math.hypot(h1[0] - h0[0], h1[1] - h0[1]);
      kit.base = Fh.M(); hedgeBox(kit, 0, Lh, 0, 1.9, -0.45, 0.45, 'laurel'); I0(); }
    addTree('broad', -217.6, 89.6, 7, { w: 0.7, tint: leafTint('#5c8a3c', 0.66) }); col.addPolygon(boxPolyRot(-217.6, 89.6, 0.25, 0.25, 0), 3);
  }
  I0();
}
