// Via Marconi, tratto urbano dalla piazza verso est (rilievo Street View 2025), edifici in dettaglio.
// Coordinate "dati": x est, y nord; mondo = (x, quota, -y). Scritte generiche: nessun nome commerciale reale.
// Terne di facciata (facade.js): x lungo il muro, z verso la strada, y in alto.
//
// Primo isolato:
//  - lato sud: casa gialla col piano terra rosso e lo snack bar, attaccata alla casa azzurra col negozio sfitto
//    (OSM 367670365 + il corpo 367674314 dietro, un unico isolato);
//  - lato nord: palazzo bianco col piano terra a bugnato, scuri verde chiaro e poggiolo in ferro battuto,
//    col fianco lungo il vicolo (OSM 367671758 + 367674984).
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';

export const MC_YELLOW = 367670365, MC_GREY = 367674314, MC_WHITE = 367671758, MC_WHITE_B = 367674984;
const HEIGHTS = { [MC_YELLOW]: 12.2, [MC_GREY]: 12.2, [MC_WHITE]: 12.8, [MC_WHITE_B]: 12.8 };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

function textures(canvasTex) {
  const snack = canvasTex(1024, 96, (g, w, h) => { // mantovana bianca della tenda fissa sopra le vetrine
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
    g.fillStyle = '#b8322c'; g.font = 'bold 50px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SNACK BAR', w * 0.27, h * 0.55); g.fillText('RICEVITORIA', w * 0.76, h * 0.55);
    g.fillStyle = '#b8322c'; g.fillRect(0, h - 8, w, 8);
  });
  const barSign = canvasTex(96, 224, (g, w, h) => { // insegna a bandiera: pannello blu con la stella e BAR
    g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4f9a'; g.fillRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#f2c624'; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 11 : 26; g.lineTo(w / 2 + Math.cos(a) * rr, 108 + Math.sin(a) * rr); }
    g.fill();
    g.fillStyle = '#ffffff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('B', w / 2, 42); g.fillText('A', w / 2, 70); g.fillText('R', w / 2, 168);
    g.font = 'italic 13px Georgia'; g.fillText('caffè', w / 2, 192); g.fillText('tabacchi', w / 2, 207);
  });
  const vendesi = canvasTex(96, 128, (g, w, h) => { // cartello VENDESI sul vetro della porta
    g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4161c'; g.fillRect(0, 0, w, 30);
    g.fillStyle = '#ffffff'; g.font = 'bold 19px Arial'; g.textAlign = 'center'; g.fillText('VENDESI', w / 2, 22);
    g.fillStyle = '#222'; g.font = '11px Arial'; g.fillText('negozio', w / 2, 52); g.fillText('libero subito', w / 2, 68); g.font = 'bold 12px Arial'; g.fillText('tel. 049 000000', w / 2, 100);
  });
  const shop = canvasTex(512, 256, (g, w, h) => { // vetrina del negozio vuoto: vetro scuro, riflessi, pavimento chiaro in fondo
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#3d4a52'); bg.addColorStop(0.65, '#56636a'); bg.addColorStop(1, '#8b9192'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(190, 0); g.lineTo(90, h); g.lineTo(-40, h); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(300, 0); g.lineTo(340, 0); g.lineTo(260, h); g.lineTo(220, h); g.fill();
    g.fillStyle = 'rgba(30,34,36,0.5)'; g.fillRect(350, 120, 110, 100); // banco abbandonato
  });
  const door = canvasTex(128, 256, (g, w, h) => { // porta a vetri del negozio con maniglione
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#4b5960'); bg.addColorStop(1, '#2b3338'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(60, 0); g.lineTo(25, h); g.lineTo(-15, h); g.fill();
  });
  const studio = canvasTex(128, 96, (g, w, h) => { // targhe d'ottone/plexiglass degli studi accanto al portone
    g.fillStyle = '#f3f3ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9b9b2'; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#2e3a4a'; g.font = 'bold 15px Georgia'; g.textAlign = 'center'; g.fillText('STUDIO', w / 2, 34); g.font = '11px Georgia'; g.fillText('tecnico', w / 2, 52); g.fillText('associato', w / 2, 66);
  });
  const vicolo = canvasTex(160, 48, (g, w, h) => { g.fillStyle = '#f6f5f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1e1e1e'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('VICOLO', w / 2, 31); });
  return { snack, barSign, vendesi, shop, door, studio, vicolo };
}

export function buildMarconi({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, bodyF, hole, clearHoles, holes, band, pave, surround, sill, scuri, win, pipe, cable, meter, lampW, railing, ac, tp } = fk;
  const tx = textures(canvasTex), r = mulberry(4401);

  // bugnato: corsi orizzontali e giunti verticali sfalsati, interrotti dalle aperture
  const bugnato = (x0, x1, y0, y1, step = 0.45, c = '#968d7b') => {
    const free = (a, b, ya, yb) => { // tratti di [a,b] non coperti dalle aperture alla quota ya..yb
      let segs = [[a, b]];
      for (const h of holes()) {
        if (h[3] <= ya || h[2] >= yb) continue;
        const ha = h[0] - 0.16, hb = h[1] + 0.16; // con la cornice
        segs = segs.flatMap(([p, q]) => (hb <= p || ha >= q ? [[p, q]] : [[p, Math.max(p, ha)], [Math.min(q, hb), q]].filter(([u, v]) => v - u > 0.05)));
      }
      return segs;
    };
    let k = 0;
    for (let y = y0 + step; y < y1 - 0.05; y += step, k++) {
      for (const [a, b] of free(x0, x1, y - 0.02, y + 0.02)) kit.box('matte', c, a, b, y - 0.03, y + 0.03, 0.03, 0.046);
      for (let x = x0 + (k % 2 ? 0.55 : 1.1); x < x1 - 0.1; x += 1.1) for (const [a, b] of free(x - 0.02, x + 0.02, y, y + step - 0.02)) if (b - a > 0.03) kit.box('matte', c, a - 0.01, b + 0.01, y, y + step, 0.03, 0.046);
    }
  };
  const archetto = (F, x, z) => { // archetto parapedonale bianco e rosso
    kit.base = F.M(x, z);
    const g = new THREE.TorusGeometry(0.34, 0.03, 6, 14, Math.PI); g.translate(0, 0.62, 0); kit.add('metal', g, '#f2f2ee');
    for (const sx of [-0.34, 0.34]) { kit.box('metal', '#f2f2ee', sx - 0.03, sx + 0.03, 0, 0.62, -0.03, 0.03); kit.box('metal', '#c8262c', sx - 0.032, sx + 0.032, 0.32, 0.5, -0.032, 0.032); }
    I0(); const d = F.D(x, z); col.addPolygon([[d[0] - 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] + 0.4], [d[0] - 0.4, -d[1] + 0.4]], 0.9);
  };
  const flowers = (x0, x1, y, z) => { // fioriera sul parapetto del balcone, gerani rossi e rosa
    kit.box('matte', '#8a5a38', x0, x1, y, y + 0.2, z - 0.12, z + 0.12);
    for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.16) { const f = new THREE.IcosahedronGeometry(0.1 + r() * 0.04, 0); f.translate(x, y + 0.28, z + (r() - 0.5) * 0.1); kit.add('leaf', f, r() < 0.5 ? '#c8283a' : r() < 0.5 ? '#e06090' : '#4f7a34'); }
  };
  const wood = (a, b, y0, y1, c, z = -0.12, lc = '#22382a') => { // portoncino di legno a doghe
    hole(a, b, y0, y1); kit.box('matte', c, a, b, y0 + 0.02, y1, z, z + 0.04);
    for (let x = a + 0.13; x < b - 0.05; x += 0.14) kit.box('matte', lc, x - 0.008, x + 0.008, y0 + 0.06, y1 - 0.06, z + 0.04, z + 0.05);
  };

  // ======================================================== casa gialla dello snack bar e casa azzurra (lato sud)
  const bdY = B.get(MC_YELLOW);
  if (bdY) {
    const A = [56.2, 45.9], Bq = [35.4, 39.1], F = frame(A, unit(A, Bq)); // x da est (0) a ovest (L), z verso via Marconi
    const L = 21.88, XB = 8.4, D = 11.3, H = 9.8, HB = 9.4;
    const YEL = '#e8c04a', RED = '#c4483a', REDLO = '#a83c30', BLUE = '#7aa6ea', WT = '#f3f0e8', GREEN = '#2f4b38';
    const NF = [-0.3107, 0.9505], Fw = frame(F.D(L, 0), [-NF[0], -NF[1]]), Fb = frame(F.D(L, -D), [-unit(A, Bq)[0], -unit(A, Bq)[1]]), Fe = frame(F.D(0, -D), NF);
    bodyF(F, [[0.3, -0.3], [XB, -0.3], [XB, -D + 0.3], [0.5, -D + 0.3]], 0, HB, BLUE);
    bodyF(F, [[XB, -0.3], [L - 0.3, -0.3], [L - 0.3, -D + 0.3], [XB, -D + 0.3]], 0, H, YEL);
    hipRoof(kit, 'roof', '#9a5c44', { M: F.M(XB / 2, -D / 2), L: XB, W: D }, HB, { eave: 0.55, pitch: 0.3 }); I0();
    hipRoof(kit, 'roof', '#94583f', { M: F.M((XB + L) / 2, -D / 2), L: L - XB, W: D }, H, { eave: 0.7, pitch: 0.3 }); I0();
    kit.base = F.M();
    for (const [x, z, h] of [[4.0, -6.5, HB], [12.5, -7.0, H], [18.6, -3.6, H]]) { kit.box('plaster', '#d9c9a8', x - 0.3, x + 0.3, h + 0.8, h + 2.2, z - 0.3, z + 0.3); kit.box('roof', '#7c4a38', x - 0.4, x + 0.4, h + 2.2, h + 2.32, z - 0.4, z + 0.4); } // comignoli
    { kit.box('metal', '#8a8d90', 15.0, 15.04, H + 1.6, H + 3.6, -5.0, -4.96); for (const y of [H + 2.8, H + 3.3]) kit.box('metal', '#8a8d90', 14.4, 15.6, y, y + 0.02, -4.99, -4.97); } // antenna

    // --- casa azzurra: portoncino nella mazzetta bianca, finestrella, porta a vetri col VENDESI, vetrina vuota
    clearHoles(); kit.base = F.M();
    { const a = 0.5, b = 1.42; hole(a, b, 0, 2.45); kit.box('matte', '#5a3c2a', a, b, 0.02, 2.45, -0.26, -0.22); for (let y = 0.4; y < 2.3; y += 0.5) kit.box('matte', '#4a3020', a + 0.08, b - 0.08, y, y + 0.03, -0.22, -0.21);
      kit.box('metal', '#c9b46a', b - 0.16, b - 0.1, 1.0, 1.12, -0.22, -0.18); surround(a, b, 0, 2.45, WT, 0.16, 0.06); kit.box('matte', '#d8d4ca', a - 0.16, b + 0.16, 0, 0.1, 0, 0.25); }
    win(2.05, 0.35, 2.35, 0.42, { n: 1, glass: '#3a464d', frame: WT, surround: WT });
    { const a = 2.65, b = 3.7, y1 = 2.5; hole(a, b, 0, y1); tp(F.M(), (a + b) / 2, y1 / 2, -0.14, b - a, y1, tx.door); tp(F.M(), (a + b) / 2, 1.05, -0.12, 0.42, 0.56, tx.vendesi);
      for (const x of [a, b]) kit.box('matte', '#e9e9e4', x - 0.05, x + 0.05, 0, y1, -0.16, -0.08); kit.box('matte', '#e9e9e4', a, b, y1 - 0.08, y1, -0.16, -0.08); kit.box('matte', '#e9e9e4', a, b, 0, 0.1, -0.16, -0.08);
      kit.box('metal', '#c8c8c4', b - 0.22, b - 0.19, 0.8, 1.6, -0.08, -0.04); surround(a, b, 0, y1, WT, 0.14, 0.05); }
    { const a = 4.25, b = 6.95, y0 = 0.35, y1 = 2.45; hole(a, b, y0, y1); tp(F.M(), (a + b) / 2, (y0 + y1) / 2, -0.14, b - a, y1 - y0, tx.shop);
      for (const x of [a, (a + b) / 2, b]) kit.box('matte', '#e9e9e4', x - 0.05, x + 0.05, y0, y1, -0.16, -0.08); kit.box('matte', '#e9e9e4', a, b, y1 - 0.08, y1, -0.16, -0.08); kit.box('matte', '#e9e9e4', a, b, y0, y0 + 0.08, -0.16, -0.08);
      surround(a, b, y0, y1, WT, 0.14, 0.05); sill(a, b, y0, '#e4e0d6'); }
    meter(7.55, 0.25, 0.42, 0.72, '#d8d6d0'); meter(7.55, 1.1, 0.3, 0.38, '#c9c7c0'); kit.box('matte', '#f4f4f0', 7.35, 7.75, 1.7, 1.86, 0, 0.02); // numero civico
    for (const y0 of [4.2, 7.0]) for (const x of [2.2, 6.0]) win(x, y0, y0 + 1.42, 1.25, { roll: 0.35 + r() * 0.5, rollc: '#eceae4', frame: WT, surround: WT, sillc: '#efece4' });
    ac(0.75, 3.75, 0); ac(0.75, 6.65, 0); kit.box('metal', '#cfcfca', 0.95, 1.0, 3.0, 3.75, 0.05, 0.1); // condizionatori e scarico condensa
    pipe(0.15, HB - 0.1, '#9a9a96'); cable(0, XB, 3.35); cable(0, XB, 6.4);
    band(F.M(), 0, XB, -0.1, HB, BLUE); band(F.M(), 0, XB, -0.1, 0.14, '#9aa2a8', 0, 0.02);
    kit.base = F.M(); kit.box('matte', WT, -0.05, XB, HB - 0.28, HB - 0.08, 0, 0.18);
    for (const y of [3.95, 6.75]) kit.box('matte', '#e9e6dd', 0, XB, y - 0.05, y + 0.05, 0, 0.05); // marcapiani bianchi

    // --- casa gialla: piano terra rosso con lo snack bar (ante verdi chiuse, mantovana), portone verde, porta a vetri
    kit.base = F.M();
    meter(8.95, 0.55, 0.5, 0.85, '#c9c5bb'); meter(8.95, 1.55, 0.34, 0.42, '#b9b5ab');
    for (const x of [10.3, 12.6]) { scuri(x, 0.18, 2.62, 1.5, GREEN, { frame: '#efe7d2', sillc: '#d8d2c4' }); kit.box('matte', '#d8d4ca', x - 0.85, x + 0.85, 0, 0.12, 0, 0.3); }
    { const a = 9.35, b = 13.6, y = 2.78; // tenda fissa con la mantovana
      const g = new THREE.BoxGeometry(b - a, 0.05, 0.62); g.rotateX(0.28); g.translate((a + b) / 2, y + 0.38, 0.3); kit.add('matte', g, '#ecebe4');
      tp(F.M(), (a + b) / 2, y + 0.16, 0.61, b - a, 0.33, tx.snack); kit.box('matte', '#ecebe4', a, b, y - 0.01, y + 0.33, 0.58, 0.6);
      for (const x of [a, b]) kit.box('matte', '#ecebe4', x - 0.02, x, y, y + 0.55, 0, 0.6); }
    wood(14.25, 15.2, 0, 2.5, GREEN); surround(14.25, 15.2, 0, 2.5, '#efe7d2', 0.12, 0.05); kit.box('metal', '#c9b46a', 15.0, 15.06, 1.05, 1.18, -0.08, -0.04);
    { const a = 15.7, b = 16.6, y1 = 2.4; hole(a, b, 0, y1); tp(F.M(), (a + b) / 2, y1 / 2, -0.12, b - a, y1, tx.door); for (const x of [a, b]) kit.box('matte', '#f4f4f0', x - 0.04, x + 0.04, 0, y1, -0.14, -0.06); kit.box('matte', '#f4f4f0', a, b, y1 - 0.07, y1, -0.14, -0.06); kit.box('matte', '#f4f4f0', a, b, 1.05, 1.1, -0.12, -0.06); surround(a, b, 0, y1, '#efe7d2', 0.1, 0.04); }
    kit.box('metal', '#b9b7b0', 16.75, 16.95, 1.2, 1.55, 0, 0.04); for (let k = 0; k < 4; k++) kit.box('dark', '#2a2a2a', 16.8, 16.9, 1.25 + k * 0.07, 1.29 + k * 0.07, 0.04, 0.05); // campanelli
    for (const x of [17.9, 20.0]) win(x, 1.0, 2.45, 0.95, { glass: '#3a454c', frame: '#5b3d28', n: 2, surround: '#efe7d2', sillc: '#d8d2c4', curtain: '#ece6d6' });
    for (const x of [17.4, 18.4, 19.5, 20.5]) kit.box('metal', '#2d2c2a', x - 0.012, x + 0.012, 1.0, 2.45, 0.02, 0.045); // inferriate
    lampW(9.0, 3.05); pipe(XB + 0.1, H - 0.1, '#8a6248'); pipe(L - 0.18, H - 0.1, '#8a6248');
    cable(XB, L, 3.62); kit.box('matte', '#e8e2d2', XB, L, 3.36, 3.52, 0, 0.09); // cornicetta bianca sopra il rosso
    // insegna a bandiera del bar, su braccio di ferro
    kit.box('metal', '#2c2c2c', 13.68, 13.74, 6.0, 6.05, 0, 1.15); { const g = new THREE.BoxGeometry(0.03, 0.03, 1.25); g.rotateX(-0.6); g.translate(13.71, 5.55, 0.5); kit.add('metal', g, '#2c2c2c'); }
    tp(F.M(), 13.71, 5.15, 0.72, 0.62, 1.45, tx.barSign, { rotY: Math.PI / 2, double: true });
    // primo e secondo piano: scuri verdi chiusi; a ovest le porte-finestre sui balconi coi gerani
    for (const [y0, yb] of [[4.45, 3.95], [7.45, 6.95]]) {
      for (const x of [10.3, 12.6, 15.0]) scuri(x, y0, y0 + 1.5, 1.0, GREEN, { frame: '#efe7d2', sillc: '#e0d8c6' });
      for (const x of [17.9, 20.2]) { win(x, yb, yb + 2.1, 0.95, { glass: '#2c3236', frame: '#f2efe6', curtain: '#e8e2d2', n: 2 }); surround(x - 0.475, x + 0.475, yb, yb + 2.1, '#efe7d2', 0.1); }
      kit.box('matte', '#ddd6c6', 17.0, 21.1, yb - 0.14, yb, 0, 0.95); kit.box('matte', '#c9c2b2', 17.0, 21.1, yb - 0.2, yb - 0.14, 0, 0.9);
      railing(17.0, 21.1, yb, 1.0, 0.92, '#2b2a28'); for (const x of [17.03, 21.07]) { kit.box('metal', '#2b2a28', x - 0.02, x + 0.02, yb + 0.95, yb + 1.0, 0, 0.92); kit.box('metal', '#2b2a28', x - 0.012, x + 0.012, yb, yb + 1.0, 0.45, 0.47); }
      flowers(17.2, 18.8, yb + 1.0, 0.92); flowers(19.4, 20.9, yb + 1.0, 0.92);
      kit.box('matte', '#d6cfc0', 17.6, 18.2, yb, yb + 0.45, 0.2, 0.5); // vaso grande
    }
    band(F.M(), XB, L, -0.1, H, YEL); band(F.M(), XB, L, -0.1, 3.38, RED, 0, 0.012); band(F.M(), XB, L, -0.1, 0.48, REDLO, 0, 0.02); band(F.M(), XB, L, -0.1, 0.12, '#8c8a86', 0, 0.03);
    kit.base = F.M(); kit.box('matte', '#efe6c8', XB, L + 0.05, H - 0.3, H - 0.08, 0, 0.22);

    // --- fianco ovest (verso il campanile) e retro: intonaco giallo, finestre con gli scuri, porta di servizio
    kit.base = Fw.M(); clearHoles();
    wood(1.2, 2.1, 0, 2.4, GREEN); scuri(4.0, 0.9, 2.5, 1.0, GREEN, { frame: '#efe7d2' });
    for (const y0 of [4.45, 7.45]) for (const x of [2.0, 5.2, 8.6]) scuri(x, y0, y0 + 1.5, 0.95, GREEN, { frame: '#efe7d2' });
    kit.base = Fw.M(); meter(6.4, 0.6, 0.5, 0.7, '#c9c5bb'); pipe(D - 0.2, H - 0.1, '#8a6248');
    band(Fw.M(), 0.3, D - 0.3, -0.1, H, YEL); band(Fw.M(), 0.3, D - 0.3, -0.1, 3.38, RED, 0, 0.012); band(Fw.M(), 0.3, D - 0.3, -0.1, 0.48, REDLO, 0, 0.02);
    kit.base = Fw.M(); kit.box('matte', '#efe6c8', 0, D, H - 0.3, H - 0.08, 0, 0.22); kit.box('matte', '#e8e2d2', 0.3, D - 0.3, 3.36, 3.52, 0, 0.09);
    kit.base = Fb.M(); clearHoles();
    for (const y0 of [1.0, 4.45, 7.45]) for (const x of [2.5, 6.0, 10.5, 15.5, 19.0]) { if (x > L - XB - 0.5 && x < L - XB + 0.5) continue; win(x, y0, y0 + 1.4, 1.0, { roll: 0.2 + r() * 0.6, rollc: x > L - XB ? '#eceae4' : '#7a5a3e', frame: WT, sillc: '#e4e0d6' }); }
    band(Fb.M(), 0.3, L - XB, -0.1, H, YEL); band(Fb.M(), L - XB, L - 0.3, -0.1, HB, BLUE);
    kit.base = Fe.M(); clearHoles(); band(Fe.M(), 0.3, D - 0.3, -0.1, HB, BLUE); I0();

    // marciapiede in porfido scuro fino alla strada, canaletta di scolo, archetti
    pave(F, -0.4, L + 0.6, 0, 4.3, 0.05, '#6e6a66'); pave(Fw, -0.6, D + 0.2, 0, 2.2, 0.05, '#6e6a66');
    kit.base = F.M(); kit.box('dark', '#2b2b2a', 0.8, 7.9, 0.051, 0.058, 0.35, 0.6); for (let x = 0.85; x < 7.9; x += 0.05) kit.box('metal', '#3e3d3b', x, x + 0.02, 0.058, 0.064, 0.36, 0.59); I0();
    archetto(F, 3.4, 3.85); archetto(F, 5.6, 3.85);
    bdY.h = HEIGHTS[MC_YELLOW]; if (bdY.collider) bdY.collider.height = bdY.h;
    const bg = B.get(MC_GREY); if (bg) { bg.h = HEIGHTS[MC_GREY]; if (bg.collider) bg.collider.height = bg.h; }
  }

  // ======================================================== palazzo bianco a bugnato (lato nord), col fianco sul vicolo
  const bdW = B.get(MC_WHITE);
  if (bdW) {
    const A = [38.8, 56.2], Bq = [55.9, 65.9], P = frame(A, unit(A, Bq)); // x da ovest (0) a est (LP), z verso via Marconi
    const LP = 19.66, H = 10.0, HG = 3.6;
    const WALL = '#f3f1ea', RUST = '#cfc6b3', STONE = '#d9d1bf', LG = '#93c47f', LGD = '#7fae6c';
    const C1 = P.D(LP, 0), C2 = [48.1, 82.3], Fs = frame(C1, unit(C1, C2)), LS = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]); // fianco sul vicolo, x da sud
    const Fwb = frame(P.D(6.18, -18.8), unit(P.D(6.18, -18.8), P.D(0, 0))), Fbk = frame(C2, unit(C2, P.D(6.18, -18.8)));
    bodyF(P, [[0.3, -0.3], [LP - 0.3, -0.3], [19.65, -7.5], [20.4, -17.9], [6.3, -18.5], [2.6, -7.9]], 0, H, WALL);
    hipRoof(kit, 'roof', '#98593f', { M: P.M(LP / 2, -3.95), L: LP, W: 7.9 }, H, { eave: 0.75, pitch: 0.3 }); I0();
    hipRoof(kit, 'roof', '#9a5c44', { M: P.M(13.4, -13.2), L: 14.4, W: 10.6 }, H, { eave: 0.75, pitch: 0.3 }); I0();
    kit.base = P.M(); for (const [x, z] of [[5.0, -4.0], [15.5, -4.0], [12.0, -14.0]]) { kit.box('plaster', '#e9e5da', x - 0.3, x + 0.3, H + 0.8, H + 2.3, z - 0.3, z + 0.3); kit.box('matte', '#bdb6a6', x - 0.42, x + 0.42, H + 2.3, H + 2.42, z - 0.42, z + 0.42); }

    const BAYS = [1.5, 4.2, 6.9, 9.6, 12.3, 14.95, 17.8], DX = 14.95;
    const grille = (x, y0, y1, w) => { for (let k = 1; k < 6; k++) kit.box('metal', '#262624', x - w / 2 + (w * k) / 6 - 0.012, x - w / 2 + (w * k) / 6 + 0.012, y0 + 0.03, y1 - 0.03, 0.02, 0.045); for (const y of [y0 + 0.3, y1 - 0.3]) kit.box('metal', '#262624', x - w / 2, x + w / 2, y - 0.015, y + 0.015, 0.03, 0.05); };
    const frameS = (x, y0, y1, w) => surround(x - w / 2, x + w / 2, y0, y1, STONE, 0.15, 0.07);
    // --- fronte su via Marconi
    kit.base = P.M(); clearHoles();
    for (const x of BAYS) if (x !== DX) { win(x, 0.95, 2.5, 0.95, { glass: '#2e363b', frame: '#ece9e1', n: 2, sill: false }); grille(x, 0.95, 2.5, 0.95); frameS(x, 0.95, 2.5, 0.95); kit.box('matte', STONE, x - 0.6, x + 0.6, 0.83, 0.95, 0, 0.14); }
    { const a = DX - 0.66, b = DX + 0.66, y1 = 2.8; hole(a, b, 0, y1); // portone di legno chiaro
      kit.box('matte', '#9a6a3e', a, b, 0.02, y1, -0.2, -0.16); for (let x = a + 0.12; x < b - 0.05; x += 0.13) kit.box('matte', '#865a32', x - 0.01, x + 0.01, 0.08, y1 - 0.08, -0.16, -0.15);
      kit.box('matte', '#865a32', DX - 0.02, DX + 0.02, 0.02, y1, -0.16, -0.14); kit.box('metal', '#c9b46a', DX + 0.08, DX + 0.14, 1.05, 1.2, -0.15, -0.11);
      surround(a, b, 0, y1, STONE, 0.24, 0.1); kit.box('matte', STONE, a - 0.3, b + 0.3, y1 + 0.18, y1 + 0.34, 0, 0.16); kit.box('matte', '#d0c9ba', a - 0.3, b + 0.3, 0, 0.12, 0, 0.32); }
    tp(P.M(), DX + 1.25, 1.75, 0.02, 0.5, 0.38, tx.studio); kit.box('metal', '#b9b7b0', DX + 1.05, DX + 1.25, 1.1, 1.45, 0, 0.04);
    lampW(DX - 1.1, 3.0);
    // poggiolo in ferro battuto sopra il portone, su tre mensole
    { const a = DX - 1.55, b = DX + 1.55, yb = 4.0, dp = 0.85;
      kit.box('matte', STONE, a, b, yb - 0.16, yb, 0, dp); kit.box('matte', '#cfc8b8', a + 0.04, b - 0.04, yb - 0.22, yb - 0.16, 0, dp - 0.04);
      for (const x of [a + 0.2, DX, b - 0.2]) kit.prism('matte', STONE, [[x - 0.09, yb - 0.22], [x + 0.09, yb - 0.22], [x + 0.09, yb - 0.32], [x + 0.04, yb - 0.75], [x - 0.04, yb - 0.75], [x - 0.09, yb - 0.32]], 0, dp - 0.12);
      railing(a + 0.05, b - 0.05, yb, 0.95, dp - 0.06, '#2b2a28', { rings: true, step: 0.16 });
      for (const x of [a + 0.05, b - 0.05]) { kit.box('metal', '#2b2a28', x - 0.015, x + 0.015, yb, yb + 0.95, 0, dp - 0.06); kit.box('metal', '#2b2a28', x - 0.02, x + 0.02, yb + 0.9, yb + 0.95, 0, dp); }
      for (let x = a + 0.4; x < b - 0.3; x += 0.42) { const g = new THREE.TorusGeometry(0.1, 0.012, 4, 10); g.translate(x, yb + 0.2, dp - 0.06); kit.add('metal', g, '#2b2a28'); } // volute basse
    }
    for (const x of BAYS) {
      if (x === DX) { scuri(x, 4.0, 6.35, 1.05, LG, { frame: STONE, sillc: STONE }); kit.box('matte', STONE, x - 0.72, x + 0.72, 6.5, 6.66, 0, 0.12); }
      else { scuri(x, 4.55, 6.2, 1.0, LG, { frame: STONE, sillc: STONE }); kit.box('matte', STONE, x - 0.66, x + 0.66, 6.33, 6.47, 0, 0.1); }
      scuri(x, 7.4, 8.95, 0.95, LG, { frame: STONE, sillc: STONE });
    }
    kit.base = P.M(); pipe(0.15, H - 0.1, '#7a7a76');
    band(P.M(), 0, LP, -0.1, H, WALL); band(P.M(), 0, LP, -0.1, HG, RUST, 0, 0.03); kit.base = P.M(); bugnato(0, LP, 0.1, HG, 0.45);
    kit.box('matte', '#e3ddcf', -0.05, LP + 0.05, HG, HG + 0.18, 0, 0.13); kit.box('matte', '#e3ddcf', -0.05, LP + 0.05, H - 0.38, H - 0.1, 0, 0.32); kit.box('matte', '#ece8dc', -0.1, LP + 0.1, H - 0.1, H, 0, 0.45);
    kit.box('matte', '#bdb5a3', 0, LP, 0, 0.12, 0, 0.05);
    cable(0, LP, 3.95);
    // --- fianco sul vicolo: bugnato, scuri verdi anche al piano terra, targa del vicolo, bidone
    kit.base = Fs.M(); clearHoles();
    for (const [i, x] of [1.6, 4.6, 7.6, 10.6, 13.6, 16.4].entries()) {
      if (i === 2) { win(x, 0.95, 2.5, 0.95, { glass: '#2e363b', frame: '#ece9e1', n: 2, sill: false }); grille(x, 0.95, 2.5, 0.95); frameS(x, 0.95, 2.5, 0.95); }
      else scuri(x, 0.95, 2.55, 1.0, LGD, { frame: STONE, sillc: STONE });
      scuri(x, 4.55, 6.2, 1.0, LG, { frame: STONE, sillc: STONE }); scuri(x, 7.4, 8.95, 0.95, LG, { frame: STONE, sillc: STONE });
    }
    tp(Fs.M(), 3.1, 3.05, 0.03, 0.62, 0.19, tx.vicolo); kit.base = Fs.M(); pipe(LS - 0.2, H - 0.1, '#7a7a76'); meter(12.1, 0.6, 0.5, 0.7, '#c9c5bb');
    band(Fs.M(), 0.3, LS - 0.3, -0.1, H, WALL); band(Fs.M(), 0.3, LS - 0.3, -0.1, HG, RUST, 0, 0.03); kit.base = Fs.M(); bugnato(0.3, LS - 0.3, 0.1, HG, 0.45);
    kit.box('matte', '#e3ddcf', 0, LS, HG, HG + 0.18, 0, 0.13); kit.box('matte', '#e3ddcf', 0, LS, H - 0.38, H - 0.1, 0, 0.32); kit.box('matte', '#ece8dc', 0, LS, H - 0.1, H, 0, 0.45);
    { kit.base = Fs.M(1.2, 0.55); kit.box('matte', '#2b5fa8', -0.3, 0.3, 0.05, 1.0, -0.33, 0.33); kit.box('matte', '#244f8c', -0.32, 0.32, 1.0, 1.08, -0.36, 0.36); for (const sx of [-0.2, 0.2]) { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10); g.rotateX(Math.PI / 2); g.translate(sx, 0.1, -0.36); kit.add('dark', g, '#1e1e1e'); } I0(); const d = Fs.D(1.2, 0.55); col.addPolygon([[d[0] - 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] + 0.4], [d[0] - 0.4, -d[1] + 0.4]], 1.1); }
    // --- retro e fianco ovest: intonaco bianco, scuri
    for (const [Fx, Lx] of [[Fwb, Math.hypot(6.18, 18.8)], [Fbk, Math.hypot(20.97 - 6.18, -18.11 + 18.8)]]) {
      kit.base = Fx.M(); clearHoles();
      for (let x = 2.0; x < Lx - 1.2; x += 3.1) for (const y0 of [1.0, 4.55, 7.4]) scuri(x, y0, y0 + 1.5, 0.95, LGD, { frame: STONE });
      band(Fx.M(), 0.3, Lx - 0.3, -0.1, H, WALL); band(Fx.M(), 0.3, Lx - 0.3, -0.1, 0.6, '#d8d2c4', 0, 0.02);
      kit.base = Fx.M(); kit.box('matte', '#ece8dc', 0, Lx, H - 0.1, H, 0, 0.45);
    }
    I0();
    pave(P, -0.5, LP + 0.4, 0, 5.4, 0.05, '#76716b'); pave(Fs, 0, LS, 0, 1.0, 0.05, '#76716b');
    bdW.h = HEIGHTS[MC_WHITE]; if (bdW.collider) bdW.collider.height = bdW.h;
    const bb = B.get(MC_WHITE_B); if (bb) { bb.h = HEIGHTS[MC_WHITE_B]; if (bb.collider) bb.collider.height = bb.h; }
  }
  I0();
}
