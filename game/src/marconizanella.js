// Via Marconi tra la villa d'angolo di via Verdi e via Leopardi (lato sud-est), con le teste di via Zanella e di
// via Leopardi: rilievo Street View 2023-2025 e foto aerea. Quattro case: la villetta moderna su pilotis (2),
// la casa beige vecchia d'angolo con via Zanella (3 e 1, un solo corpo), la casa rosa col piano terra grezzo (4).
// Le recinzioni continue sono zone delle catene marconiEst, zanella e leopardi (viachiesa.js); qui il resto.
import * as THREE from 'three';
import { W, facadeFrame, obb, hipRoof, flatCap, railing, mulberry } from './landmarks.js';

// ---------------------------------------------------------------- case
// casa 2: villetta moderna grigio chiaro su pilotis, scala esterna bianca verso via Marconi, loggia al primo piano
function pilotis(kit, d) {
  const { L, groundH: gh } = d, H = 6.6, OV = 1.3; // sbalzo del primo piano verso il prato
  const x0 = 4.6; // dalla scala in poi il piano terra è aperto sotto lo sbalzo
  kit.box('dark', '#4a4c4c', x0, L - 0.2, 0, gh - 0.1, 0.0, 0.02);           // fondo in ombra del portico
  kit.box('glass', '#2e3a42', x0 + 1.2, x0 + 3.4, 0.1, 2.3, 0.02, 0.04);     // vetrata del soggiorno
  kit.box('matte', '#e9e9e6', x0 - 0.3, L + 0.05, gh - 0.1, H, 0, OV);        // volume a sbalzo
  kit.box('matte', '#d4d5d2', x0 - 0.35, L + 0.1, H, H + 0.25, -0.1, OV + 0.12); // gronda piatta
  for (const x of [x0 + 0.1, (x0 + L) / 2, L - 0.25]) kit.box('matte', '#f4f4f2', x - 0.11, x + 0.11, 0, gh - 0.1, OV - 0.3, OV - 0.08); // pilastrini
  kit.box('matte', '#c9c6be', x0, L, 0, 0.08, 0, OV + 0.4);                  // pavimento del portico
  // loggia incassata con la ringhiera in vetro e montanti grigi
  const l0 = L * 0.48, l1 = L - 0.9;
  kit.box('plaster', '#c9cbc8', l0, l1, gh + 0.2, H - 0.45, OV - 0.9, OV - 0.88); // fondo della loggia
  kit.box('matte', '#e9e9e6', l0, l1, H - 0.47, H - 0.45, OV - 0.9, OV);
  kit.box('glass', '#4a5a64', l0 + 0.4, l1 - 0.4, gh + 0.25, gh + 2.4, OV - 0.875, OV - 0.86);
  kit.box('glass', '#b9c9cf', l0, l1, gh + 0.1, gh + 1.1, OV + 0.01, OV + 0.03);
  for (let x = l0; x <= l1 + 0.01; x += (l1 - l0) / 4) kit.box('metal', '#8a8e92', x - 0.02, x + 0.02, gh + 0.1, gh + 1.12, OV + 0.01, OV + 0.05);
  // finestre con le tapparelle bianche sul volume a sbalzo
  for (const x of [x0 + 0.9, x0 + 2.6]) {
    kit.box('glass', '#2a343c', x - 0.6, x + 0.6, gh + 0.9, gh + 2.3, OV + 0.005, OV + 0.01);
    kit.box('slats', '#f2f2ee', x - 0.6, x + 0.6, gh + 1.6, gh + 2.3, OV + 0.01, OV + 0.03);
    kit.box('matte', '#f6f6f4', x - 0.68, x + 0.68, gh + 0.86, gh + 0.9, OV, OV + 0.08);
  }
  // scala esterna a una rampa con il parapetto pieno bianco, dal prato al pianerottolo del primo piano
  const sx0 = 0.4, sx1 = x0 - 0.4, n = 15, w = 1.1;
  for (let i = 0; i < n; i++) {
    const xa = sx0 + (sx1 - sx0) * i / n, xb = sx0 + (sx1 - sx0) * (i + 1) / n, y = gh * (i + 1) / n;
    kit.box('matte', '#ecebe6', xa, xb + 0.02, y - 0.22, y, 0.05, w);
  }
  const pts = [[sx0, 0], [sx1, gh - 0.1], [sx1, gh + 0.95], [sx0, 1.0]];
  kit.prism('matte', '#f4f4f2', pts, w, w + 0.14);
  kit.box('matte', '#ecebe6', sx1 - 0.05, x0 + 0.1, gh - 0.2, gh, 0.05, w + 0.14);  // pianerottolo
  kit.box('matte', '#f4f4f2', sx1 - 0.05, x0 + 0.1, gh, gh + 0.95, w, w + 0.14);
  kit.box('matte', '#5a5e62', sx1 + 0.05, x0 - 0.05, gh, gh + 2.2, -0.02, 0.01); // portoncino in alto
}

export const MZE_SPECS = {
  367672950: {
    h: 6.6, floors: 2, groundH: 2.8, wall: '#e2e3df', trim: '#e9e9e6', shutter: '#f2f2ee', shutterType: 'roller', roof: 'flat',
    mainDir: [-0.1, 1], faces: { main: [] }, decorate: pilotis, downpipes: false,
  },
  367673856: {
    h: 7.0, floors: 2, groundH: 3.0, wall: '#e2d7bd', trim: '#efe7d6', shutter: '#6a4a30', shutterType: 'roller', plinth: '#cfc5ae',
    longBalcony: [1], balconyDepth: 1.3, railCol: '#ecebe6', roof: 'hip', roofCol: '#9a5c44', eave: 0.75, pitch: 0.32, mainDir: [-1, 0.1],
  },
  367672686: {
    h: 6.8, floors: 2, groundH: 3.0, wall: '#e2d7bd', trim: '#efe7d6', shutter: '#6a4a30', shutterType: 'roller', plinth: '#cfc5ae',
    balcony: true, railCol: '#ecebe6', roof: 'hip', roofCol: '#9a5c44', eave: 0.75, pitch: 0.32, mainDir: [-1, 0.1],
  },
};

// casa 4 (angolo via Leopardi / via Marconi): rosa salmone, abitata fino agli anni 2010, poi svuotata per una ristrutturazione
// mai finita (Street View 2023-2025): serramenti e tapparelle tolti, vani vuoti, finestre tamponate a mattoni, piano terra
// aperto con i laterizi a vista, il finestrone a griglia del vano scala su via Leopardi, il balcone arretrato verso
// via Marconi col telo del cantiere, gronde larghe a modiglioni scrostate. Pianta: corpo 12,3 × 12,6 m con la sporgenza
// di nord-est (4,9 × 2,3 m) verso via Marconi. Coordinate locali: a verso est lungo il lato sud, b verso nord.
const LUX = 0.98694, LUY = 0.16312;
const LO = [439.2, 347.5], LU = [0.98694, 0.16312], LV = [-0.16312, 0.98694];
export const lpD = (a, b) => [LO[0] + LU[0] * a + LV[0] * b, LO[1] + LU[1] * a + LV[1] * b]; // locale → dati
export const lpM = (a = 0, b = 0, rot = 0) => { const p = lpD(a, b); return new THREE.Matrix4().makeRotationY(Math.atan2(LU[1], LU[0]) + rot).setPosition(p[0], 0, -p[1]); }; // x = a, z = -b
const LP_H = 6.9, LP_GH = 3.05, PINK = '#e0ae98';

// muro forato: fasce di muro tra i vani (vani = { x0, x1, y0, y1 }), spessore 0,3 verso l'interno
function holedWall(kit, L, H, holes, col) {
  const xs = [...new Set([0, L, ...holes.flatMap((h) => [h.x0, h.x1])])].filter((x) => x >= 0 && x <= L).sort((p, q) => p - q);
  for (let i = 0; i < xs.length - 1; i++) {
    const xa = xs[i], xb = xs[i + 1]; if (xb - xa < 0.005) continue;
    const cut = holes.filter((h) => h.x0 <= xa + 1e-4 && h.x1 >= xb - 1e-4).sort((p, q) => p.y0 - q.y0);
    let y = 0;
    for (const h of cut) { if (h.y0 > y + 0.005) kit.box('plaster', col, xa, xb, y, h.y0, -0.3, 0); y = Math.max(y, h.y1); }
    if (H > y + 0.005) kit.box('plaster', col, xa, xb, y, H, -0.3, 0);
  }
}

// facciata: muro, zoccolo bituminoso, marcapiano, davanzali, cornice, gronda a modiglioni, scrostature e rappezzi
function lpFacade(kit, F, L, holes, r, o = {}) {
  kit.base = F.M;
  const H = LP_H, gh = LP_GH;
  holedWall(kit, L, H, holes, PINK);
  const free = (x0, x1, y0, y1) => !holes.some((h) => h.x0 < x1 && h.x1 > x0 && h.y0 < y1 && h.y1 > y0);
  // zoccolo scuro e marcapiano bianco, interrotti dai vani
  const run = (y0, y1, z, mat, c) => { let x = 0; const hs = holes.filter((h) => h.y0 < y1 && h.y1 > y0).sort((p, q) => p.x0 - q.x0); for (const h of hs) { if (h.x0 > x + 0.02) kit.box(mat, c, x, h.x0, y0, y1, 0, z); x = Math.max(x, h.x1); } if (L > x + 0.02) kit.box(mat, c, x, L, y0, y1, 0, z); };
  run(0, 0.42, 0.03, 'matte', '#4a4744');
  run(gh - 0.08, gh + 0.14, 0.07, 'matte', '#eeeae2');
  kit.box('matte', '#eeeae2', -0.05, L + 0.05, H - 0.32, H - 0.06, 0, 0.1);              // cornice sotto la gronda
  // vani: davanzali, mazzette, tamponamenti, telai superstiti
  for (const h of holes) {
    const w = h.x1 - h.x0;
    if (h.k === 'brick') { kit.box('brick', '#d9cdc4', h.x0, h.x1, h.y0, h.y1, -0.14, -0.07); if (h.y0 > 0.5) kit.box('matte', '#d9d4ca', h.x0 - 0.06, h.x1 + 0.06, h.y0 - 0.06, h.y0, -0.02, 0.04); continue; }
    if (h.y0 > 0.5 && !h.noSill) kit.box('matte', '#f1ede5', h.x0 - 0.09, h.x1 + 0.09, h.y0 - 0.07, h.y0, -0.05, 0.06);
    if (h.k === 'door') { kit.box('matte', '#f1ede5', h.x0 - 0.18, h.x0, h.y0, h.y1 + 0.18, 0, 0.05); kit.box('matte', '#f1ede5', h.x1, h.x1 + 0.18, h.y0, h.y1 + 0.18, 0, 0.05); kit.box('matte', '#f1ede5', h.x0 - 0.18, h.x1 + 0.18, h.y1, h.y1 + 0.18, 0, 0.05); kit.box('matte', '#bdb7ab', h.x0, h.x1, 0.25, 0.4, -0.3, 0.12); } // soglia
    if (h.k === 'steel') { // vecchio serramento in ferro rimasto: montanti e traversi grigi, vetri sporchi, qualcuno rotto
      const z = -0.17, nx = Math.max(2, Math.round(w / 0.5)), ny = 3;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() > 0.25) kit.box('glass', '#3b4246', h.x0 + w * i / nx, h.x0 + w * (i + 1) / nx, h.y0 + (h.y1 - h.y0) * j / ny, h.y0 + (h.y1 - h.y0) * (j + 1) / ny, z - 0.01, z);
      for (let i = 0; i <= nx; i++) { const x = h.x0 + w * i / nx; kit.box('metal', '#55595b', x - 0.025, x + 0.025, h.y0, h.y1, z - 0.02, z + 0.02); }
      for (let j = 0; j <= ny; j++) { const y = h.y0 + (h.y1 - h.y0) * j / ny; kit.box('metal', '#55595b', h.x0, h.x1, y - 0.025, y + 0.025, z - 0.02, z + 0.02); }
    }
    if (h.k === 'stair') { // finestrone del vano scala: telaio bianco a griglia 3 × 4 coi vetri ancora su
      const z = -0.1, nx = 3, ny = 4;
      kit.box('glass', '#2c343a', h.x0, h.x1, h.y0, h.y1, z - 0.01, z);
      for (let i = 0; i <= nx; i++) { const x = h.x0 + w * i / nx; kit.box('matte', '#d8d6d0', x - 0.04, x + 0.04, h.y0, h.y1, z - 0.02, z + 0.03); }
      for (let j = 0; j <= ny; j++) { const y = h.y0 + (h.y1 - h.y0) * j / ny; kit.box('matte', '#d8d6d0', h.x0, h.x1, y - 0.04, y + 0.04, z - 0.02, z + 0.03); }
    }
    if (h.k === 'hole' && h.y0 > 0.5 && r() < 0.6) kit.box('matte', '#b9b3a8', h.x0 - 0.08, h.x1 + 0.08, h.y1, h.y1 + 0.22, 0, 0.006); // rappezzo grigio del cassonetto tolto
    if (h.k === 'hole' && r() < 0.5) { const x = r() < 0.5 ? h.x0 - 0.12 : h.x1 + 0.04; kit.box('matte', '#bcb4a6', x, x + 0.08, h.y0 + 0.2, h.y1 - 0.1, 0, 0.006); } // guida della tapparella strappata
  }
  // gronda: soffitto chiaro, frontalino scrostato, modiglioni
  const e = o.eave ?? 1.0, xa = o.e0 ?? -e, xb = L + (o.e1 ?? e);
  kit.box('matte', '#ebe5d9', xa, xb, H - 0.06, H, 0, e);
  kit.box('matte', '#e4ddcf', xa, xb, H - 0.1, H + 0.16, e - 0.06, e);
  for (let x = xa + 0.4; x < xb - 0.3; x += 1.2 + r() * 2.5) kit.box('matte', '#8e877b', x, x + 0.2 + r() * 0.7, H - 0.1, H + 0.12 - r() * 0.12, e, e + 0.008);
  for (let x = 0.25; x < L - 0.1; x += 0.62) kit.box('matte', '#ece6da', x - 0.07, x + 0.07, H - 0.24, H - 0.06, 0, 0.34);
  // scrostature, colature sotto i davanzali, umidità di risalita
  for (let i = 0; i < L * 1.4; i++) {
    const w = 0.15 + r() * 0.6, h = 0.12 + r() * 0.5, x = r() * (L - w), y = 0.45 + r() * (H - 1.1);
    if (free(x - 0.05, x + w + 0.05, y - 0.05, y + h + 0.05)) kit.box('matte', ['#d29c86', '#e8c4b2', '#c9b9a8', '#bfa89a'][Math.floor(r() * 4)], x, x + w, y, y + h, 0, 0.006);
  }
  for (const h of holes) if (h.y0 > 0.5 && h.k !== 'brick' && r() < 0.7) { const x = h.x0 + r() * (h.x1 - h.x0 - 0.2); kit.box('matte', '#b28a7a', x, x + 0.1 + r() * 0.15, Math.max(0.45, h.y0 - 1.0 - r() * 0.8), h.y0 - 0.07, 0, 0.005); }
  for (let x = 0; x < L - 0.2; x += 0.5 + r() * 0.9) { const w = 0.4 + r() * 0.9, top = 0.55 + r() * 0.45; if (free(x, x + w, 0.4, top)) kit.box('matte', '#b98e7e', x, Math.min(L, x + w), 0.42, top, 0, 0.005); }
  // pluviali arrugginiti agli spigoli (uno spezzato)
  for (const [x, y0] of o.pipes || []) { kit.box('metal', '#7a5e4a', x - 0.05, x + 0.05, y0, H - 0.1, 0.05, 0.15); kit.box('metal', '#7a5e4a', x - 0.08, x + 0.08, H - 0.12, H + 0.02, 0.0, 0.2); }
}

function lpHouse(kit, bd, ctx) {
  const r = mulberry(992), H = LP_H, gh = LP_GH;
  const fac = (a0, b0, a1, b1, nd) => { const A = W(lpD(a0, b0)), B = W(lpD(a1, b1)), n = nd === 'E' ? LU : nd === 'W' ? [-LU[0], -LU[1]] : nd === 'N' ? LV : [-LV[0], -LV[1]]; return facadeFrame(A, B, [n[0], -n[1]]); };
  const f1 = 0.95 + gh, hw = (x0, x1, k = 'hole', y0 = f1, y1 = f1 + 1.4) => ({ x0, x1, y0, y1, k }); // finestra del primo piano
  const gw = (x0, x1, k = 'hole') => ({ x0, x1, y0: 0.95, y1: 2.35, k });                            // finestra del piano terra
  // est, su via Leopardi (x = b): vano grande aperto, portoncino col finestrone della scala, finestre tamponate a nord
  const E = fac(12.3, 0, 12.3, 14.9, 'E');
  lpFacade(kit, E, 14.9, [
    { x0: 0.9, x1: 4.3, y0: 0, y1: 2.65, k: 'hole', noSill: true }, hw(2.0, 3.15),
    { x0: 6.35, x1: 7.45, y0: 0.25, y1: 2.55, k: 'door' }, { x0: 6.15, x1: 7.65, y0: 3.45, y1: 6.25, k: 'stair', noSill: true },
    gw(9.3, 10.35), hw(9.75, 10.75, 'brick', f1 + 0.1), hw(11.25, 12.25, 'brick', f1 + 0.1),
    { x0: 11.55, x1: 12.45, y0: 0.42, y1: 2.6, k: 'brick' }, { x0: 13.35, x1: 14.35, y0: 0.42, y1: 2.6, k: 'brick' }, { x0: 12.45, x1: 13.35, y0: 0.42, y1: 1.0, k: 'brick' }, { x0: 12.45, x1: 13.35, y0: 2.05, y1: 2.6, k: 'brick' }, { x0: 12.45, x1: 13.35, y0: 1.0, y1: 2.05, k: 'hole', noSill: true }, // vano tamponato con la finestrella lasciata aperta hw(13.0, 14.0),
  ], r, { pipes: [[0.2, 0.4], [14.7, 2.1]] });
  // nord della sporgenza, su via Marconi (x = 12.3 - a): vano grande col laterizio dietro, una finestra sopra
  const N1 = fac(12.3, 14.9, 7.4, 14.9, 'N');
  lpFacade(kit, N1, 4.9, [{ x0: 0.75, x1: 4.15, y0: 0, y1: 2.6, k: 'hole', noSill: true }, hw(1.85, 3.05)], r, { e1: 0, pipes: [[0.2, 0.4]] });
  // fianco ovest della sporgenza (sopra il balcone)
  const N2 = fac(7.4, 14.9, 7.4, 12.6, 'W');
  lpFacade(kit, N2, 2.3, [], r, { e0: 0, e1: 0, eave: 0 });
  // nord del corpo arretrato (x = 7.4 - a): due finestre sotto, portafinestra e finestra sul balcone
  const N3 = fac(7.4, 12.6, 0, 12.6, 'N');
  lpFacade(kit, N3, 7.4, [gw(1.2, 2.3), gw(4.1, 5.2, 'steel'), { x0: 1.35, x1: 2.35, y0: gh + 0.15, y1: gh + 2.4, k: 'hole', noSill: true }, hw(4.3, 5.5)], r, { e0: 0, eave: 2.3 });
  // ovest, verso il giardino degli abeti (x = 12.6 - b)
  const Wf = fac(0, 12.6, 0, 0, 'W');
  lpFacade(kit, Wf, 12.6, [gw(1.6, 2.7), gw(5.4, 6.5, 'steel'), { x0: 8.6, x1: 9.7, y0: 0.42, y1: 2.35, k: 'brick' }, hw(1.6, 2.7), hw(4.4, 5.4, 'brick'), hw(7.3, 8.4), hw(10.1, 11.2)], r, { pipes: [[12.4, 0.4]] });
  // sud, verso il vicino (x = a): finestre in ferro superstiti al piano terra, quattro vani sopra
  const S = fac(0, 0, 12.3, 0, 'S');
  lpFacade(kit, S, 12.3, [gw(1.0, 2.4, 'steel'), gw(3.3, 4.7, 'steel'), gw(7.5, 8.9, 'steel'), { x0: 10.2, x1: 11.2, y0: 0.25, y1: 2.5, k: 'door' }, hw(1.2, 2.3), hw(3.3, 4.4), hw(7.1, 8.2), hw(9.0, 10.1)], r, { pipes: [[0.2, 0.4], [12.1, 0.4]] });

  // interno spoglio visto dai vani: solai grezzi, nucleo di tramezzi, laterizio dietro i vani grandi, macerie
  kit.base = lpM();
  const slab = (y0, y1, c) => { kit.box('matte', c, 0.3, 12.0, y0, y1, -12.3, -0.3); kit.box('matte', c, 7.7, 12.0, y0, y1, -14.6, -12.3); };
  slab(0, 0.26, '#77726a'); slab(gh - 0.12, gh + 0.12, '#66625b'); slab(H - 0.24, H - 0.06, '#5f5b55');
  kit.box('matte', '#57534c', 2.7, 9.6, 0.26, H - 0.24, -10.0, -2.7);                       // tramezzi interni (nucleo)
  kit.box('brick', '#7a706a', 7.7, 12.0, 0.26, gh - 0.12, -13.35, -13.2);                   // laterizio dietro il vano su via Marconi
  kit.box('brick', '#6e6660', 9.6, 9.75, 0.26, gh - 0.12, -5.0, -0.3);                      // tramezzo dietro il vano su via Leopardi
  kit.box('brick', '#7a706a', 6.1, 6.22, 0.26, 2.0, -2.7, -0.3);                            // tramezzo lasciato a metà
  for (const [a0, a1, y0, y1] of [[10.0, 11.9, 0.26, 0.31]]) kit.box('matte', '#4a4640', a0, a1, y0, y1, -4.3, -0.9);
  // vecchi serramenti in ferro appoggiati dentro il vano grande (si vedono da via Leopardi)
  for (const [a, b] of [[9.55, 1.4], [9.5, 2.9]]) { kit.base = lpM(a, b, -0.12); for (const x of [0, 0.6, 1.2]) kit.box('metal', '#5a5e60', x - 0.025, x + 0.025, 0.3, 2.1, -0.02, 0.02); for (const y of [0.3, 1.2, 2.1]) kit.box('metal', '#5a5e60', 0, 1.2, y - 0.025, y + 0.025, -0.02, 0.02); }
  kit.base = lpM();
  for (let i = 0; i < 26; i++) { const a = 10.2 + r() * 1.8, b = 0.9 + r() * 3.4, s = 0.08 + r() * 0.2; const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.55, 1); g.translate(a, 0.26 + s * 0.3, -b); kit.add('matte', g, ['#8f897e', '#a4553a', '#b8b1a4', '#7a7469'][i % 4]); } // macerie e mattoni rotti
  for (let i = 0; i < 18; i++) { const a = 8.2 + r() * 3.4, b = 13.4 + r() * 1.2, s = 0.07 + r() * 0.16; const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.55, 1); g.translate(a, 0.26 + s * 0.3, -b); kit.add('matte', g, ['#8f897e', '#a4553a', '#b8b1a4'][i % 3]); }
  // balcone del corpo arretrato: soletta, ringhiera scura, telo bianco del cantiere legato alla ringhiera
  kit.base = N3.M;
  kit.box('matte', '#d9d3c8', 0, 7.25, gh - 0.06, gh + 0.14, 0, 1.25);
  kit.box('matte', '#bfb8ac', 0, 7.25, gh - 0.1, gh - 0.06, 1.15, 1.25);
  railing(kit, 0, 7.25, gh + 0.14, 1.19, 1.0, 0.12, '#2f2f2d');
  for (let z = 0.08; z < 1.2; z += 0.12) kit.box('dark', '#2f2f2d', 7.2 - 0.012, 7.2 + 0.012, gh + 0.14, gh + 1.14, z - 0.012, z + 0.012);
  kit.box('dark', '#2f2f2d', 7.18, 7.22, gh + 1.1, gh + 1.16, 0, 1.22);
  ctx.sign?.(N3, 3.4, gh + 0.66, 1.235, 2.6, 0.85, 'RISTRUTTURAZIONE', { bg: '#f4f4f0', fg: '#1f4f8f', font: 'bold 52px Arial' });
  kit.base = N3.M; for (const x of [2.15, 4.65]) kit.box('dark', '#d8d8d4', x - 0.01, x + 0.01, gh + 0.25, gh + 1.1, 1.24, 1.26); // fascette
  // rampicante sul pilastro accanto al portoncino (via Leopardi)
  kit.base = E.M;
  for (let y = 0.1; y < 4.6; y += 0.16) { const x = 5.95 + Math.sin(y * 2.3) * 0.08; kit.box('dark', '#4a3a2a', x - 0.015, x + 0.015, y, y + 0.17, 0.02, 0.05); if (r() < 0.75) { const g = new THREE.IcosahedronGeometry(0.1 + r() * 0.09, 0); g.scale(1.2, 0.8, 0.5); g.translate(x + (r() - 0.5) * 0.35, y, 0.08); kit.add('leaf', g, ['#4f7a34', '#5f8a3a', '#3f6a2c'][Math.floor(r() * 3)]); } }
  // tetto a padiglione grigio con la falda della sporgenza
  const ob = (a0, b0, a1, b1) => obb([lpD(a0, b0), lpD(a1, b0), lpD(a1, b1), lpD(a0, b1)].map(W));
  hipRoof(kit, 'roof', '#6c645d', ob(0, 0, 12.3, 12.6), H + 0.26, { eave: 1.0, pitch: 0.26 });
  hipRoof(kit, 'roof', '#6c645d', ob(7.4, 9.0, 12.3, 14.9), H + 0.26, { eave: 1.0, pitch: 0.26 });
  kit.base = new THREE.Matrix4();
  flatCap(kit, 'dark', '#4a3f38', bd.poly.map(W), H - 0.02);
  bd.h = H + 2.2; if (bd.collider) bd.collider.height = bd.h;
}
export const MZE_CUSTOM = { 367674992: lpHouse };

// ---------------------------------------------------------------- lotti
export function marconiZanella(o, H) {
  const { kit, col, chain, W2 } = o;
  const { boxPolyRot, addTree, leafTint } = H;
  const { at } = H.streetHelpers(o);
  const r = mulberry(4471);
  const fo = (s) => { const co = o.cycleOff(chain.at(s), 1); return co ? co + 3.8 : W2 + 1.4; }; // linea della recinzione
  const sZ = chain.project(417, 353).s; // imbocco di via Zanella
  const treeAt = (sp, x, y, Hh, w, c, light = 0.62, rr = 0.3) => { addTree(sp, x, -y, Hh, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, rr, rr, 0), 3); };
  const tree = (sp, s, off, Hh, w, c, light) => { const p = at(s, 1, off); treeAt(sp, p.x, p.y, Hh, w, c, light); };

  // casa 2: prato rasato e la fila di piantine di lauro appena messe dentro la rete
  for (let s = 79.5; s < sZ - 2; s += 1.1) { const p = at(s, 1, fo(s) + 0.7); addTree('bush', p.x, -p.y, 0.8 + r() * 0.3, { w: 0.9, tint: leafTint('#4b7a37', 0.5) }); }
  tree('broad', 80.5, fo(80) + 9, 4.5, 1.1, '#6a9a3e');                       // alberello sul lato verso la villa
  // giardino d'angolo della casa 3 (s sZ-112): magnolia, leccio, alloro ad albero e gli abeti rossi verso la casa 4
  tree('magnolia', sZ + 4, fo(sZ + 4) + 3.2, 9.5, 1.35, '#3f6a2c', 0.52);
  tree('broad', sZ + 10, fo(sZ + 10) + 4.5, 10.5, 1.25, '#34502c', 0.5);       // leccio
  tree('bush', sZ + 7, fo(sZ + 7) + 1.6, 4.2, 1.2, '#3e6a30', 0.5);            // alloro ad albero
  tree('bush', sZ + 15, fo(sZ + 15) + 1.5, 3.6, 1.1, '#4b7a37', 0.5);
  tree('fir', sZ + 17.5, fo(sZ + 17.5) + 5, 17, 0.75, '#2f4a2a', 0.45);        // abeti rossi
  tree('fir', sZ + 13, fo(sZ + 13) + 9, 15.5, 0.7, '#2f4a2a', 0.45);
  treeAt('fir', 436.2, 346.0, 16, 0.72, '#2f4a2a', 0.45);
  treeAt('broad', 451.5, 342.5, 6.5, 1.15, '#6a2430', 0.45);                    // prugno rosso dietro la casa 4
  // casa 4: lotto incolto col prato alto, qualche avanzo del cantiere fermo
  for (let i = 0; i < 26; i++) { const a = -1.5 + r() * 16, b = -1.2 + r() * 21; if (a > -0.6 && a < 13 && b > -0.6 && b < (a > 7 ? 15.6 : 13.4)) continue; const p = lpD(a, b); if (p[0] > 453.6) continue; addTree('bush', p[0], -p[1], 0.3 + r() * 0.45, { w: 1.1 + r() * 0.8, tint: leafTint(['#7a9a4a', '#8a9a52', '#6a8a42'][i % 3], 0.55) }); } // ciuffi d'erba alta
  for (const [a, b, h] of [[13.4, -0.6, 1.7], [13.6, 1.4, 1.2], [-0.9, 15.5, 1.4]]) { const p = lpD(a, b); addTree('bush', p[0], -p[1], h, { w: 1.0, tint: leafTint('#5e8a3a', 0.55) }); } // polloni di ailanto lungo la ringhiera
  { // bancale di mattoni forati mezzo coperto dall'erba, a nord-ovest della casa
    kit.base = lpM(2.2, 16.6, 0.25);
    kit.box('matte', '#9a7a56', 0, 1.2, 0, 0.14, 0, 1.0);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (k < 3 || r() < 0.5) kit.box('matte', ['#b8603e', '#a8553a', '#c06a48'][(i + j + k) % 3], 0.02 + i * 0.295, 0.31 + i * 0.295, 0.14 + k * 0.25, 0.38 + k * 0.25, 0.02 + j * 0.32, 0.33 + j * 0.32);
    for (const [x, z] of [[1.5, 0.2], [1.8, 0.7], [-0.4, 1.3]]) kit.box('matte', '#a8553a', x, x + 0.3, 0, 0.12, z, z + 0.25); // mattoni sparsi
    const p = lpD(2.8, 17.1); col.addPolygon(boxPolyRot(p[0], -p[1], 0.65, 0.55, Math.atan2(LUY, LUX) + 0.25), 1.1);
    // carriola arrugginita rovesciata accanto
    kit.base = lpM(4.2, 16.0, -0.5);
    kit.prism('metal', '#7a4a32', [[-0.45, 0.05], [0.45, 0.05], [0.6, 0.45], [-0.6, 0.45]], -0.3, 0.3);
    { const g = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12); g.rotateX(Math.PI / 2); g.translate(0.85, 0.2, 0); kit.add('dark', g, '#2a2a28'); }
    for (const z of [-0.22, 0.22]) kit.box('metal', '#5a3a2a', -1.2, 0.8, 0.02, 0.06, z - 0.02, z + 0.02);
  }
  { // tavole da ponteggio appoggiate al muro est, sotto il finestrone, e un mucchio di sabbia sotto il telo strappato
    kit.base = lpM(12.3, 4.75);
    for (let i = 0; i < 4; i++) { const m = new THREE.BoxGeometry(0.04, 2.6, 0.24); m.rotateZ(0.3 + i * 0.03); m.translate(0.45 + i * 0.05, 1.22, -0.1 - i * 0.26); kit.add('matte', m, ['#9a7a56', '#8a6a48', '#a6865e', '#7e6244'][i]); }
    kit.base = lpM(4.6, 13.9);
    { const g = new THREE.SphereGeometry(0.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.2, 0.45, 0.8); kit.add('matte', g, '#b9aa8a'); }
    { const g = new THREE.SphereGeometry(0.93, 8, 5, 0, Math.PI * 1.2, 0, Math.PI / 2); g.scale(1.2, 0.47, 0.82); g.rotateY(0.6); kit.add('dark', g, '#3a4a5a'); }
  }
  { // armadietto dei contatori nella ringhiera su via Leopardi
    const p = lpD(15.7, 1.6); kit.base = new THREE.Matrix4().makeRotationY(Math.atan2(LUY, LUX) - Math.PI / 2).setPosition(p[0], 0, -p[1]);
    kit.box('matte', '#b8b9b4', -0.35, 0.35, 0.1, 1.25, -0.15, 0.15); kit.box('matte', '#a8a9a4', -0.38, 0.38, 1.25, 1.32, -0.18, 0.18); kit.box('dark', '#5a5c5a', -0.02, 0.02, 0.6, 0.8, 0.15, 0.17);
    col.addPolygon(boxPolyRot(p[0], -p[1], 0.18, 0.38, Math.atan2(LUY, LUX)), 1.3);
  }
  kit.base = new THREE.Matrix4();
  { // curva d'angolo della ringhiera a canne su cordolo, da via Marconi a via Leopardi (Street View 2025)
    const p1 = at(131, 1, fo(131)), P1 = [p1.x, p1.y], d1 = [p1.q.tx, p1.q.ty], P2 = [452.7, 373.4], d2 = [0.1065, -0.9943]; // d2: lungo via Leopardi verso sud
    const den = d1[0] * d2[1] - d1[1] * d2[0], tt = ((P2[0] - P1[0]) * d2[1] - (P2[1] - P1[1]) * d2[0]) / den, C = [P1[0] + d1[0] * tt, P1[1] + d1[1] * tt];
    const B = (u) => [0, 1].map((k) => (1 - u) * (1 - u) * P1[k] + 2 * u * (1 - u) * C[k] + u * u * P2[k]);
    let acc = 0, next = 0.05, post = 0;
    for (let i = 0; i < 28; i++) {
      const A = B(i / 28), Q = B((i + 1) / 28), l = Math.hypot(Q[0] - A[0], Q[1] - A[1]), ang = Math.atan2(Q[1] - A[1], Q[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(ang).setPosition(A[0], 0, -A[1]);
      kit.box('matte', '#c6c0b2', -0.02, l + 0.02, 0, 0.32, -0.13, 0.13);
      for (const yy of [0.5, 1.02]) kit.box('matte', '#b3a183', -0.01, l + 0.01, yy, yy + 0.025, -0.02, 0.02);
      while (next < acc + l) { const x = next - acc, lean = (r() - 0.5) * 0.03; kit.box('matte', '#c2b294', x - 0.012 + lean, x + 0.012 + lean, 0.32, 1.18 + (r() - 0.5) * 0.06, -0.012, 0.012); next += 0.1; }
      if (acc >= post) { kit.box('matte', '#a8957a', -0.025, 0.025, 0.32, 1.25, -0.025, 0.025); post += 2.4; }
      col.addPolygon(boxPolyRot((A[0] + Q[0]) / 2, -(A[1] + Q[1]) / 2, l / 2 + 0.05, 0.15, ang), 1.2);
      acc += l;
    }
    kit.base = new THREE.Matrix4();
    { const g = new THREE.CylinderGeometry(0.11, 0.13, 0.6, 10); const q = B(0.5); g.translate(q[0] + 0.9, 0.3, -(q[1] - 0.9)); kit.add('matte', g, '#c0392b'); } // idrante rosso fuori dalla curva
  }
}
