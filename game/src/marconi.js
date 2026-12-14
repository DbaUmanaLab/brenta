// Via Marconi, tratto urbano dalla piazza verso est (rilievo Street View 2025), edifici in dettaglio.
// Coordinate "dati": x est, y nord; mondo = (x, quota, -y). Scritte generiche: nessun nome commerciale reale.
// Terne di facciata (facade.js): x lungo il muro, z verso la strada, y in alto.
//
// Primo isolato:
//  - lato sud: casa gialla col piano terra rosso e lo snack bar, attaccata alla casa azzurra col negozio sfitto
//    (OSM 367670365 + il corpo 367674314 dietro, un unico isolato);
//  - lato nord: palazzo bianco col piano terra a bugnato, scuri verde chiaro e poggiolo in ferro battuto,
//    col fianco lungo il vicolo (OSM 367671758 + 367674984).
// Secondo isolato: rovina dietro la rete, casa ocra e casa grigia, casa crema dell'autosalone.
// Terzo tratto: ottica-foto arancione all'angolo col portico (OSM 367675589) e pizzeria col portico a pilotis,
//    la veranda vetrata e la torre con la pergola (OSM 367675601 + 367675949; il triangolo 367670575 è piazzale).
// Inoltre: casa beige oltre il vicolo col parcheggio (367675922, 367673123), ala bassa del palazzo a bugnato (367673713),
//    fioreria grigio-azzurra all'angolo verso il campanile (367675288), vecchio bar chiuso con la scritta consumata (367675258 + 367675186)
//    e casa bianca anni '60 col poggiolo lungo e gli avvolgibili rossi (367675620), col prato incolto e il parco dei cipressi fino alla pizzeria.
// Di fronte al bar (lato sud): tre palazzine grigie con gli scuri bordeaux (367670968 + 367673400, 367675720, 367675410, retro 367669890)
//    e la vecchia cabina elettrica a torre.
// A est dell'ottica: palazzina rossa coi marcapiani bianchi e il poggiolo a balaustrini, con la casetta gialla (367675788),
//    poi la vecchia torre con la lunetta (367672464) e il rudere chiuso dal ponteggio coi teli neri.
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry, boxPolyRot } from './landmarks.js';
import { frame, unit, facadeKit } from './facade.js';
import { addTree, leafTint } from './trees.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { hedgeBox } from './hedges.js';

export const MC_YELLOW = 367670365, MC_GREY = 367674314, MC_WHITE = 367671758, MC_WHITE_B = 367674984;
export const MC_RUIN = 367674173, MC_OCHRE = 367676218, MC_CREAM = 367673248, MC_CREAM_E = 367673674;
export const MC_WHITE_V = 367673713, MC_BEIGE = 367675922, MC_BEIGE_A = 367673123;
export const MC_FIORI = 367675288;
export const MC_BAR = 367675258, MC_BAR_W = 367675186, MC_GRIGIA = 367675620;
export const MC_SUD_EE = 367670968, MC_SUD_E = 367673400, MC_SUD_M = 367675720, MC_SUD_W = 367675410, MC_SUD_R = 367669890;
export const MC_OTTICA = 367675589, MC_PIZZA = 367675601, MC_PIZZA_T = 367675949, MC_PIZZA_X = 367670575;
export const MC_ROSSA = 367675788, MC_TORRE = 367672464;
export const MC_VERDE = 367670160, MC_SCHIERA = 367670291, MC_SCHIERA_P = 367674929;
export const MC_NEGOZI = 367670520, MC_CASAB = 367671337, MC_CASAB_T = 367675104;
const HEIGHTS = { [MC_YELLOW]: 12.2, [MC_GREY]: 12.2, [MC_WHITE]: 12.8, [MC_WHITE_B]: 12.8, [MC_RUIN]: 6.0, [MC_OCHRE]: 10.6, [MC_CREAM]: 11.2, [MC_CREAM_E]: 11.2,
  [MC_WHITE_V]: 8.3, [MC_BEIGE]: 10.8, [MC_BEIGE_A]: 4.0,
  [MC_FIORI]: 10.2, [MC_BAR]: 10.0, [MC_BAR_W]: 7.2, [MC_GRIGIA]: 8.6,
  [MC_SUD_EE]: 8.0, [MC_SUD_E]: 11.4, [MC_SUD_M]: 11.4, [MC_SUD_W]: 9.3, [MC_SUD_R]: 7.9,
  [MC_OTTICA]: 8.6, [MC_PIZZA]: 6.5, [MC_PIZZA_T]: 12.6, [MC_PIZZA_X]: 0.1,
  [MC_ROSSA]: 10.9, [MC_TORRE]: 9.9, [MC_VERDE]: 9.0, [MC_SCHIERA]: 9.2, [MC_SCHIERA_P]: 3.3, [MC_NEGOZI]: 8.4, [MC_CASAB]: 7.0, [MC_CASAB_T]: 3.3 };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

// Asse di via Marconi corretto sulle panoramiche 2025: le auto del rilievo corrono nella corsia sud, 1,3 m a destra dell'asse
// (così è fino a x 75); fra x 75 e l'incrocio con via Verdi la stessa corsa risultava a nord dell'asse OSM, che stava fino a 4 m
// troppo a sud (davanti al vecchio bar). Sposto a nord l'asse e la ciclabile parallela, coi nodi delle laterali che vi si innestano.
const MC_SHIFT = [[74.7, 0], [82.6, 1.1], [90.6, 2.2], [98.4, 3.3], [106.3, 4.0], [114.1, 3.7], [122, 3.4], [129.8, 3.2], [137.5, 2.9], [145.3, 2.6], [152.9, 2.5],
  [160.5, 2.3], [168.2, 2.1], [175.9, 1.9], [183.5, 1.7], [191, 1.7], [198.6, 1.8], [213.4, 1.9], [228.1, 2.0], [242.9, 2.1], [259.7, 2.0], [268, 1.9], [283.5, 1.5], [342.3, 0]];
export const mcShift = (x) => {
  if (x <= MC_SHIFT[0][0] || x >= MC_SHIFT[MC_SHIFT.length - 1][0]) return 0;
  for (let i = 1; i < MC_SHIFT.length; i++) { const [x1, d1] = MC_SHIFT[i]; if (x <= x1) { const [x0, d0] = MC_SHIFT[i - 1]; return d0 + ((d1 - d0) * (x - x0)) / (x1 - x0); } }
  return 0;
};
/** prima di prepareStreets */
// pizzeria (sala, torre e triangolo del piazzale) spostata verso la strada lungo la sua terna: davanti resta il piazzale
// con la sosta in linea per cinque auto lungo via Marconi (rilievo Street View 2025)
const PIZ_S = 6.5, PIZ_D = [0.206 * PIZ_S, -0.9786 * PIZ_S];
export function prepareMarconi(map) {
  for (const b of map.buildings) if (b.id === MC_PIZZA || b.id === MC_PIZZA_T || b.id === MC_PIZZA_X) b.poly = b.poly.map(([x, y]) => [x + PIZ_D[0], y + PIZ_D[1]]);
  // blocco dei negozi: sagoma ridisegnata sul rilievo (in OSM il fianco ovest invade la stradina e lo spigolo est sfiora via Canova)
  for (const b of map.buildings) if (b.id === MC_NEGOZI) b.poly = [[242.54, 191.25], [251, 197.6], [252.0, 198.9], [253.7, 199.75], [253, 202.9], [265.94, 205.27], [267.74, 195.43], [268.8, 192.3], [271.4, 184.0], [273.1, 172.3], [260.5, 170.3], [259.8, 182.6], [256.6, 184], [246.1, 176.8]];
  const NO = [-0.64, 0.77], moved = new Map(); // a nord della strada; nodi originali spostati (per le laterali)
  // infittisce la polilinea nel tratto corretto e sposta ogni punto lungo la normale locale verso nord
  const redo = (pts) => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push([...a]);
      if (!b || (Math.max(a[0], b[0]) < MC_SHIFT[0][0]) || (Math.min(a[0], b[0]) > MC_SHIFT[MC_SHIFT.length - 1][0])) continue;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 6);
      for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    }
    return out.map((p, i) => {
      const d = mcShift(p[0]); if (!d) return p;
      const key = p.join(',');
      const q = out[Math.max(0, i - 1)], r = out[Math.min(out.length - 1, i + 1)]; let nx = -(r[1] - q[1]), ny = r[0] - q[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * NO[0] + ny * NO[1] < 0) { nx = -nx; ny = -ny; }
      const np = [+(p[0] + nx * d).toFixed(2), +(p[1] + ny * d).toFixed(2)]; moved.set(key, np); return np;
    });
  };
  const main = map.roads.find((r) => r.name === 'Via Guglielmo Marconi' && r.t === 'tertiary' && r.pts.some((p) => Math.hypot(p[0] - 153.3, p[1] - 128.8) < 0.3));
  const cyc = map.roads.find((r) => r.t === 'cycleway' && r.pts.some((p) => Math.hypot(p[0] - 109, p[1] - 84.5) < 0.3));
  for (const r of [main, cyc]) if (r) r.pts = redo(r.pts);
  for (const r of map.roads) { if (r === main || r === cyc) continue; for (let i = 0; i < r.pts.length; i++) { const m = moved.get(r.pts[i].join(',')); if (m) r.pts[i] = [...m]; } }
}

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
  const net = canvasTex(64, 64, (g, w, h) => { // rete arancione da cantiere: maglie ovali su fondo trasparente
    g.strokeStyle = '#ff5a1e'; g.lineWidth = 4;
    for (const [x, y] of [[0, 0], [32, 32], [64, 0], [0, 64], [64, 64]]) { g.beginPath(); g.ellipse(x, y, 17, 9, 0, 0, Math.PI * 2); g.stroke(); }
  }, true);
  const autoBand = canvasTex(1024, 48, (g, w, h) => { // fascia arancione sopra le vetrine dell'autosalone
    g.fillStyle = '#e8822a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['AUTO', 'EPOCA', 'STORICHE', 'CAMPER', 'FURGONI', 'MOTO'].forEach((t, k) => g.fillText(t, (w * (k + 0.5)) / 6, h / 2 + 1));
  });
  const autoSign = canvasTex(512, 96, (g, w, h) => { // insegna bianca dell'autosalone (generica)
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8822a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#e8822a'; g.fillRect(14, 14, 68, 68); g.fillStyle = '#ffffff'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('A', 48, 63);
    g.fillStyle = '#e8822a'; g.font = 'bold 44px Arial'; g.textAlign = 'left'; g.fillText('AUTO 2000', 100, 56); g.fillStyle = '#4a4a48'; g.font = 'bold 17px Arial'; g.fillText('AUTO SELEZIONATE CON GARANZIA', 102, 82);
  });
  const showroom = canvasTex(512, 256, (g, w, h) => { // vetrata dell'autosalone: riflessi, auto in esposizione, cartelli
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#46525a'); bg.addColorStop(0.6, '#5d686d'); bg.addColorStop(1, '#9a9c98'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b02a26'; g.beginPath(); g.moveTo(60, 230); g.lineTo(90, 190); g.lineTo(200, 180); g.lineTo(250, 200); g.lineTo(260, 232); g.fill();
    g.fillStyle = '#202426'; for (const x of [95, 225]) { g.beginPath(); g.arc(x, 232, 16, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#d9dbd8'; g.beginPath(); g.moveTo(300, 236); g.lineTo(330, 196); g.lineTo(450, 192); g.lineTo(490, 214); g.lineTo(492, 238); g.fill();
    g.fillStyle = '#202426'; for (const x of [335, 460]) { g.beginPath(); g.arc(x, 238, 15, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(220, 0); g.lineTo(140, h); g.lineTo(40, h); g.fill();
  });
  // --- ottica e foto all'angolo
  const metalWord = (txt, w, size) => canvasTex(w, 160, (g, W, H) => { // lettere scatolate in metallo grigio, sfondo trasparente
    g.font = `900 ${size}px "Arial Black", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = `${Math.round(size * 0.12)}px`;
    g.fillStyle = 'rgba(150,84,22,0.9)'; g.fillText(txt, W / 2 + 6, H / 2 + 7); // ombra sul muro
    g.lineWidth = 7; g.strokeStyle = '#2b2e31'; g.strokeText(txt, W / 2, H / 2);
    g.fillStyle = '#767c80'; g.fillText(txt, W / 2, H / 2);
    g.lineWidth = 2; g.strokeStyle = 'rgba(220,226,230,0.9)'; g.strokeText(txt, W / 2 - 2, H / 2 - 2);
  });
  const wOttica = metalWord('OTTICA', 1024, 118), wVista = metalWord('VISTA', 1024, 118), wFoto = metalWord('FOTO', 768, 118);
  const glassBg = (g, w, h) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2c3338'); bg.addColorStop(0.55, '#4b555b'); bg.addColorStop(1, '#848886'); g.fillStyle = bg; g.fillRect(0, 0, w, h); };
  const glare = (g, h, x0, x1) => { g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, 0); g.lineTo(x1 - 90, h); g.lineTo(x0 - 90, h); g.fill(); };
  const ottica = canvasTex(512, 320, (g, w, h) => { // vetrina dell'ottica: mensole con le montature, pannello col volto
    glassBg(g, w, h);
    for (const [k, y] of [130, 190, 250].entries()) {
      g.fillStyle = 'rgba(230,236,240,0.6)'; g.fillRect(24, y, 250, 4);
      for (let i = 0; i < 4; i++) { const x = 46 + i * 60; g.strokeStyle = ['#151515', '#7a3a1e', '#24407a', '#a8843a'][(i + k) % 4]; g.lineWidth = 4;
        for (const dx of [0, 25]) { g.beginPath(); g.ellipse(x + dx, y - 13, 11, 8, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x + 11, y - 15); g.lineTo(x + 14, y - 17); g.stroke(); }
    }
    g.fillStyle = '#ece7dc'; g.fillRect(300, 60, 160, 210);
    g.fillStyle = '#3a2a20'; g.beginPath(); g.ellipse(380, 128, 50, 36, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#d6ad8c'; g.beginPath(); g.ellipse(380, 160, 42, 54, 0, 0, 7); g.fill();
    g.strokeStyle = '#141414'; g.lineWidth = 6; for (const x of [362, 398]) { g.beginPath(); g.ellipse(x, 152, 16, 12, 0, 0, 7); g.stroke(); }
    g.fillStyle = '#1f4a8a'; g.fillRect(300, 232, 160, 38); g.fillStyle = '#ffffff'; g.font = 'bold 19px Arial'; g.textAlign = 'center'; g.fillText('NUOVE MONTATURE', 380, 258);
    glare(g, h, 150, 240);
  });
  const fotoWin = canvasTex(512, 320, (g, w, h) => { // vetrina del fotografo: stampe incorniciate, macchina fotografica, cartello
    glassBg(g, w, h);
    [['#6a9ac8', '#3d7a3a'], ['#f0c89a', '#a0603a'], ['#8ab0d8', '#ece2d0'], ['#c87a5a', '#f0d8b0'], ['#5a8a5a', '#d8c890'], ['#9a7ab8', '#f0e8f0']].forEach(([a, b], k) => {
      const x = 36 + (k % 3) * 124, y = 50 + Math.floor(k / 3) * 104; g.fillStyle = '#f4f2ec'; g.fillRect(x, y, 100, 82);
      const gr = g.createLinearGradient(0, y + 6, 0, y + 76); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(x + 7, y + 7, 86, 68);
    });
    g.fillStyle = '#1c1c1c'; g.fillRect(410, 246, 72, 46); g.fillStyle = '#3c3c3c'; g.beginPath(); g.arc(446, 270, 17, 0, 7); g.fill(); g.fillStyle = '#6a7e90'; g.beginPath(); g.arc(446, 270, 8, 0, 7); g.fill();
    g.fillStyle = '#c4161c'; g.fillRect(36, 272, 230, 30); g.fillStyle = '#ffffff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('STAMPA FOTO IN 1 ORA', 151, 293);
    glare(g, h, 330, 420);
  });
  const vistaDoor = canvasTex(256, 320, (g, w, h) => { // porta a vetri: negozio illuminato, bancone, orari
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#5c6468'); bg.addColorStop(1, '#a29e94'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e5dc'; g.fillRect(30, 200, 200, 70); g.fillStyle = '#c9c3b6'; g.fillRect(30, 196, 200, 6);
    g.fillStyle = 'rgba(255,248,220,0.7)'; for (const x of [70, 180]) { g.beginPath(); g.arc(x, 40, 12, 0, 7); g.fill(); }
    g.fillStyle = '#f6f6f2'; g.fillRect(150, 120, 44, 54); g.fillStyle = '#333'; g.font = 'bold 9px Arial'; g.textAlign = 'center'; g.fillText('ORARI', 172, 134); for (let k = 0; k < 4; k++) g.fillRect(156, 142 + k * 8, 32, 2);
    glare(g, h, 60, 120);
  });
  const blade = canvasTex(128, 400, (g, w, h) => { // insegna a bandiera FOTO / OTTICA
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1c1c'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.font = 'bold 36px Arial'; [...'FOTO'].forEach((c, k) => g.fillText(c, w / 2, 52 + k * 38));
    g.lineWidth = 5; g.beginPath(); g.ellipse(w / 2, 214, 34, 18, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, 214, 9, 0, 7); g.fill();
    g.font = 'bold 26px Arial'; [...'OTTICA'].forEach((c, k) => g.fillText(c, w / 2, 262 + k * 25));
  });
  const lion = canvasTex(256, 256, (g, w, h) => { // formella in pietra col leone alato, a rilievo
    g.fillStyle = '#d9d5cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3aea2'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
    const draw = (dx, dy, c) => {
      g.fillStyle = c; g.strokeStyle = c;
      g.beginPath(); g.ellipse(132 + dx, 156 + dy, 66, 30, -0.08, 0, 7); g.fill();
      g.beginPath(); g.arc(70 + dx, 116 + dy, 30, 0, 7); g.fill();
      g.beginPath(); g.moveTo(112 + dx, 128 + dy); g.quadraticCurveTo(140 + dx, 40 + dy, 214 + dx, 42 + dy); g.quadraticCurveTo(196 + dx, 100 + dy, 166 + dx, 134 + dy); g.fill();
      for (const lx of [84, 112, 158, 186]) g.fillRect(lx + dx, 168 + dy, 13, 48);
      g.lineWidth = 9; g.beginPath(); g.moveTo(196 + dx, 152 + dy); g.quadraticCurveTo(236 + dx, 150 + dy, 226 + dx, 108 + dy); g.stroke();
      g.fillRect(28 + dx, 176 + dy, 50, 40);
    };
    draw(6, 6, '#9f9a8e'); draw(0, 0, '#eeebe3');
    g.strokeStyle = '#b9b4a8'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(130 + k * 12, 118 - k * 6); g.lineTo(160 + k * 9, 80 - k * 5); g.stroke(); }
    g.beginPath(); g.arc(70, 116, 38, 0, 7); g.stroke(); g.fillStyle = '#b9b4a8'; g.fillRect(36, 192, 42, 3);
  });
  // --- pizzeria
  const trattoria = canvasTex(1024, 256, (g, w, h) => { // sala vista dal portico: tovaglie rosse, lampade, riflessi
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#4a3e34'); bg.addColorStop(1, '#94806a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(232,220,196,0.45)'; g.fillRect(0, 40, w, 110);
    g.fillStyle = 'rgba(255,236,180,0.85)'; for (let x = 60; x < w; x += 150) { g.beginPath(); g.arc(x, 30, 10, 0, 7); g.fill(); }
    for (let x = 30; x < w - 60; x += 124) { g.fillStyle = '#5a2a20'; g.fillRect(x - 10, 150, 8, 60); g.fillRect(x + 82, 150, 8, 60); g.fillStyle = '#b8242a'; g.fillRect(x, 168, 80, 12); g.fillRect(x + 4, 180, 72, 36); g.fillStyle = '#f2efe6'; g.fillRect(x + 30, 162, 8, 8); }
    g.fillStyle = '#4e6e3a'; for (const x of [10, 1000]) { g.beginPath(); g.arc(x, 170, 30, 0, 7); g.fill(); }
    for (const x0 of [120, 520, 860]) glare(g, h, x0, x0 + 70);
  });
  const portico = canvasTex(512, 64, (g, w, h) => { // insegna bianca sotto la veranda, nome generico
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d2cec4'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#26282a'; g.font = 'bold 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '6px'; g.fillText('IL PORTICO', 214, 34);
    g.fillStyle = '#c3262b'; g.beginPath(); g.ellipse(440, 32, 44, 20, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.letterSpacing = '0px'; g.font = 'italic bold 20px Georgia'; g.fillText('pizza', 440, 33);
  });
  const pylon = canvasTex(256, 384, (g, w, h) => { // cartello su due pali a bordo strada
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c6be'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.textAlign = 'center'; g.fillStyle = '#2a3a6a'; g.font = 'italic 36px Georgia'; g.fillText('Ristorante', w / 2, 70);
    g.fillStyle = '#9a1e22'; g.font = 'italic bold 52px Georgia'; g.fillText('Il Portico', w / 2, 152);
    g.fillStyle = '#2a3a6a'; g.font = 'italic 42px Georgia'; g.fillText('Pizzeria', w / 2, 238);
    g.fillStyle = '#c3262b'; g.beginPath(); g.ellipse(w / 2, 312, 72, 36, 0, 0, 7); g.fill(); g.strokeStyle = '#f4f2ea'; g.lineWidth = 4; g.beginPath(); g.ellipse(w / 2, 312, 61, 27, 0, 0, 7); g.stroke();
    g.fillStyle = '#ffffff'; g.font = 'italic bold 28px Georgia'; g.fillText('pizza', w / 2, 321);
  });
  // --- fioreria
  const flowerShop = (seed) => canvasTex(512, 288, (g, w, h) => { // interno della fioreria visto dal vetro: mensole bianche, vasi, fiori, piante appese
    let q = seed; const rr = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#6b5f52'); bg.addColorStop(0.6, '#8a7c6a'); bg.addColorStop(1, '#a89a86'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,246,220,0.75)'; for (let x = 40; x < w; x += 90) { g.beginPath(); g.arc(x, 14, 6, 0, 7); g.fill(); }
    for (const y of [92, 150, 208]) { g.fillStyle = '#efece4'; g.fillRect(10, y, w - 20, 6); }
    const cols = ['#f2d230', '#e83a5a', '#f6f4f0', '#c45ad0', '#ff8a3a', '#e85a9a', '#f2b8c8', '#d02a3a', '#ffe08a'];
    for (const y of [92, 150, 208, 270]) for (let x = 14; x < w - 10; x += 16 + rr() * 14) {
      g.fillStyle = rr() < 0.5 ? '#efece6' : '#7a5a40'; g.fillRect(x - 7, y - 16, 14, 16);
      g.fillStyle = '#4f7a34'; g.beginPath(); g.arc(x, y - 22, 10 + rr() * 6, 0, 7); g.fill();
      for (let k = 0; k < 4; k++) { g.fillStyle = cols[Math.floor(rr() * cols.length)]; g.beginPath(); g.arc(x + (rr() - 0.5) * 16, y - 26 - rr() * 12, 3 + rr() * 4, 0, 7); g.fill(); }
    }
    g.strokeStyle = '#4e7232'; g.lineWidth = 2; for (let x = 30; x < w; x += 46) { const L = 30 + rr() * 50; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, L); g.stroke(); g.fillStyle = '#5a8a3e'; for (let y = 6; y < L; y += 7) { g.beginPath(); g.arc(x + 2 + (y % 14 ? 4 : -4), y, 3, 0, 7); g.fill(); } }
    g.fillStyle = '#d9d2c4'; g.fillRect(150, 236, 120, 52); g.fillStyle = '#f4f0e8'; g.fillRect(150, 232, 120, 6); // bancone
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(320, 0); g.lineTo(380, 0); g.lineTo(300, h); g.lineTo(240, h); g.fill();
  });
  const fiori = flowerShop(1234), fiori2 = flowerShop(987);
  const fioreria = canvasTex(512, 192, (g, w, h) => { // scritta in corsivo verde chiaro sul vetro (nome generico)
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'italic 110px "Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive'; g.lineWidth = 6; g.strokeStyle = '#f4fbee'; g.strokeText('Fioreria', w / 2, 70); g.fillStyle = '#9ad86a'; g.fillText('Fioreria', w / 2, 70);
    g.font = 'italic 54px "Segoe Script", "Brush Script MT", cursive'; g.lineWidth = 4; g.strokeText('Primavera', w / 2 + 70, 152); g.fillText('Primavera', w / 2 + 70, 152);
  });
  // --- vecchio bar: scritta dipinta sopra le serrande, consumata dal tempo
  const barScritta = canvasTex(1024, 80, (g, w, h) => {
    let q = 4242; const rr = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    g.fillStyle = '#efd8a8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rr() < 0.5 ? '190,160,110' : '250,235,200'},${rr() * 0.25})`; g.fillRect(rr() * w, rr() * h, 2 + rr() * 6, 1 + rr() * 3); } // intonaco macchiato
    g.font = 'bold 52px "Arial Narrow", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [t, x, vis] of [['CAFFÈ', 0.13, 0.35], ['VINO', 0.36, 0.75], ['BIRRA', 0.62, 0.85], ['LIQUORI', 0.86, 0.45]]) { // parola, posizione, quanto si legge ancora
      g.fillStyle = `rgba(178,58,48,${0.55 * vis})`; g.fillText(t, x * w + 3, h / 2 + 4); g.fillStyle = `rgba(252,248,238,${0.9 * vis})`; g.fillText(t, x * w, h / 2 + 1); }
    for (let i = 0; i < 1700; i++) { g.fillStyle = `rgba(${rr() < 0.6 ? '239,216,168' : '214,190,140'},${0.5 + rr() * 0.5})`; const s = 1 + rr() * 5; g.fillRect(rr() * w, rr() * h, s, s * (0.5 + rr())); } // scaglie d'intonaco sulle lettere
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(232,206,160,0.85)'; g.beginPath(); g.ellipse(rr() * w, rr() * h, 8 + rr() * 30, 4 + rr() * 12, rr() * 3, 0, 7); g.fill(); } // rappezzi
    g.strokeStyle = 'rgba(120,100,70,0.35)'; g.lineWidth = 1; for (let i = 0; i < 25; i++) { const x = rr() * w; g.beginPath(); g.moveTo(x, rr() * h); g.lineTo(x + (rr() - 0.5) * 60, rr() * h); g.stroke(); } // crepe
    g.fillStyle = 'rgba(190,90,70,0.35)'; g.fillRect(0, 2, w, 3); g.fillRect(0, h - 5, w, 3); // filetti rossi della cornice
  });
  const wire = canvasTex(32, 32, (g) => { g.strokeStyle = '#6f5d4b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 32); g.moveTo(32, 0); g.lineTo(0, 32); g.stroke(); }, true); // rete metallica a maglie romboidali
  const wireG = canvasTex(32, 32, (g) => { g.strokeStyle = '#3f5a44'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 32); g.moveTo(32, 0); g.lineTo(0, 32); g.stroke(); }, true); // rete plastificata verde
  const dirSign = canvasTex(192, 168, (g, w, h) => { // preavviso della rotonda: fondo blu, rotatoria e frecce
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f4fa0'; g.fillRect(6, 6, w - 12, h - 12);
    g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, 96, 22, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(w / 2, 160); g.lineTo(w / 2, 118); g.moveTo(w / 2 - 22, 96); g.lineTo(34, 96); g.moveTo(w / 2 + 22, 96); g.lineTo(w - 34, 96); g.moveTo(w / 2, 74); g.lineTo(w / 2, 52); g.stroke();
    g.fillStyle = '#ffffff'; for (const [x, y] of [[22, 30], [w - 82, 30], [22, 130], [w - 82, 130]]) g.fillRect(x, y, 60, 12);
  });
  const grate = canvasTex(64, 64, (g) => { g.fillStyle = '#8c9195'; g.fillRect(10, 0, 9, 64); g.fillRect(42, 0, 9, 64); }, true); // pannelli di recinzione a barre
  const netBlk = canvasTex(64, 64, (g, w, h) => { // telo antipolvere del ponteggio: trama fitta (il colore lo dà il materiale)
    g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < w; i += 4) g.fillRect(i, 0, 1, h); g.fillStyle = '#9a9a9a'; for (let j = 2; j < h; j += 4) g.fillRect(0, j, w, 1);
  }, true);
  const netGrn = canvasTex(64, 64, (g, w, h) => { // rete verde da ponteggio, a maglie
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9fb8a4'; g.lineWidth = 2; for (let k = -64; k < 128; k += 8) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); }
  }, true);
  const tag = canvasTex(512, 160, (g) => { // scritta a spray generica sul telo
    g.fillStyle = '#efeee8'; g.font = 'italic bold 112px "Segoe Script", "Brush Script MT", cursive'; g.textBaseline = 'alphabetic'; g.fillText('Ipnes', 22, 112);
    for (const [x, l] of [[70, 26], [168, 18], [262, 34], [355, 14]]) g.fillRect(x, 104, 4, l);
  });
  const herrG = canvasTex(256, 256, (g) => { // masselli grigi a spina di pesce (10x20 cm): la texture si ripete ogni 1,6 m
    g.fillStyle = '#6f6c67'; g.fillRect(0, 0, 256, 256); const u = 16, rr = mulberry(77);
    const brick = (x, y, w, h) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const v = 128 + Math.floor(rr() * 30); g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x * u + ox + 1, y * u + oy + 1, w * u - 2, h * u - 2); } };
    for (let t = -20; t < 36; t++) for (let k = -12; k < 12; k++) { const x = t + 2 * k, y = t - 2 * k; if (x < -3 || x > 18 || y < -3 || y > 18) continue; brick(x, y, 2, 1); brick(x, y + 1, 1, 2); }
  }, true);
  const soil = canvasTex(256, 256, (g) => { // terra arata: solchi paralleli con le zolle
    g.fillStyle = '#6a5440'; g.fillRect(0, 0, 256, 256); const rr = mulberry(91);
    for (let y = 0; y < 256; y += 32) { g.fillStyle = '#5a4634'; g.fillRect(0, y + 20, 256, 9); g.fillStyle = '#7a634c'; g.fillRect(0, y + 4, 256, 8); }
    for (let k = 0; k < 700; k++) { const v = 80 + Math.floor(rr() * 50); g.fillStyle = `rgb(${v + 20},${v},${v - 18})`; g.fillRect(rr() * 256, rr() * 256, 2 + rr() * 5, 2 + rr() * 3); }
    for (let k = 0; k < 60; k++) { g.fillStyle = rr() < 0.5 ? '#6f7a44' : '#58663a'; g.fillRect(rr() * 256, rr() * 256, 2, 3); }
  }, true);
  // insegne e cartelli del blocco dei negozi a est della casa diroccata (scritte generiche)
  const calz = canvasTex(512, 72, (g, w, h) => { g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e1e1e'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('C A L Z A T U R E', w / 2, h / 2 + 2); });
  const bott = canvasTex(1024, 110, (g, w, h) => { g.fillStyle = '#e7b524'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5a2a'; g.fillRect(0, h - 12, w, 12);
    g.beginPath(); g.arc(70, h / 2 - 4, 34, 0, 7); g.fill(); g.fillStyle = '#e7b524'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', 70, h / 2 - 2);
    g.fillStyle = '#2f3a2a'; g.font = 'bold 54px Georgia'; g.textAlign = 'left'; g.fillText('BOTTEGA', 130, h / 2 - 6); g.font = 'italic 36px Georgia'; g.fillText('prodotti del territorio', 470, h / 2 - 4); });
  const poster = canvasTex(128, 400, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); const rr = mulberry(31);
    for (let k = 0; k < 40; k++) { g.fillStyle = ['#d23a2a', '#e8a030', '#6a9a3a', '#8a3a6a', '#f0d040'][k % 5]; g.beginPath(); g.arc(14 + rr() * 100, 40 + rr() * 170, 8 + rr() * 12, 0, 7); g.fill(); }
    g.fillStyle = '#2f5a2a'; g.fillRect(0, 240, w, 70); g.fillStyle = '#f4efe2'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('FRUTTA', w / 2, 268); g.fillText('VERDURA', w / 2, 296);
    g.fillStyle = '#3a3a3a'; for (let y = 330; y < 390; y += 12) g.fillRect(14, y, 60 + rr() * 40, 5); });
  const showTxt = canvasTex(512, 90, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f6f4ee'; g.font = 'bold 66px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHOW ROOM', w / 2, h / 2 + 3); });
  const plate = (t) => canvasTex(256, 44, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f5a3e'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#2a2a2a'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 1); });
  const plateA = plate('IMPIANTI'), plateB = plate('ARREDO BAGNO');
  const poleSign = canvasTex(160, 460, (g, w, h) => { g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f6a4a'; g.lineWidth = 8; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#2f6a4a'; g.textAlign = 'center'; g.font = 'italic bold 30px Georgia'; [['Impianti', 70], ['idraulici', 108], ['', 0], ['Arredo', 200], ['bagno', 238], ['', 0], ['Ceramiche', 330], ['Show room', 400]].forEach(([t, y]) => t && g.fillText(t, w / 2, y));
    g.fillRect(30, 150, w - 60, 4); g.fillRect(30, 280, w - 60, 4); });
  const tri = (draw) => canvasTex(128, 112, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c8262c'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 110); g.lineTo(2, 110); g.closePath(); g.fill();
    g.fillStyle = '#f6f5f0'; g.beginPath(); g.moveTo(64, 22); g.lineTo(110, 101); g.lineTo(18, 101); g.closePath(); g.fill(); g.fillStyle = '#1e1e1e'; draw(g); });
  const triPed = tri((g) => { g.fillRect(36, 90, 56, 4); for (let k = 0; k < 4; k++) g.fillRect(40 + k * 13, 80, 8, 10); g.beginPath(); g.arc(66, 46, 6, 0, 7); g.fill(); g.fillRect(62, 54, 8, 20); g.fillRect(56, 72, 6, 14); g.fillRect(70, 72, 6, 14); });
  const triBump = tri((g) => { g.beginPath(); g.moveTo(28, 92); g.quadraticCurveTo(64, 50, 100, 92); g.closePath(); g.fill(); });
  const signBack = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#8a8e90'; g.fillRect(0, 0, w, h); });
  return { calz, bott, poster, showTxt, plateA, plateB, poleSign, triPed, triBump, signBack, soil, herrG, netBlk, netGrn, tag, snack, barSign, vendesi, shop, door, studio, vicolo, net, autoBand, autoSign, showroom, wOttica, wVista, wFoto, ottica, fotoWin, vistaDoor, blade, lion, trattoria, portico, pylon, grate, wire, wireG, dirSign, fiori, fiori2, fioreria, barScritta };
}

export function buildMarconi({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const fk = facadeKit({ kit, scene, col, texPlane });
  const { I0, bodyF, hole, clearHoles, holes, band, pave, surround, sill, scuri, win, pipe, cable, meter, lampW, railing, ac, tp, lineCol } = fk;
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
    // --- fianco est del corpo alto: sopra l'ala bassa resta solo l'intonaco col cornicione
    kit.base = Fs.M(); clearHoles(); band(Fs.M(), 0.3, LS - 0.3, 6.9, H, WALL);
    kit.base = Fs.M(); kit.box('matte', '#e3ddcf', 0, LS, H - 0.38, H - 0.1, 0, 0.32); kit.box('matte', '#ece8dc', 0, LS, H - 0.1, H, 0, 0.45);
    // --- ala bassa verso il vicolo (OSM 367673713): due piani, stesso bugnato e scuri verdi, targa del vicolo; il fianco lungo il vicolo
    const bdV = B.get(MC_WHITE_V);
    if (bdV) {
      const HV = 7.0, XV = 25.61, Fv = frame([61.1, 68.8], unit([61.1, 68.8], [54.8, 85.1])), LV = 17.47; // Fv: x dalla strada verso il fondo, z verso il vicolo
      bodyF(P, [[LP - 0.1, -0.3], [XV - 0.3, -0.3], [27.88, -17.2], [20.97, -18.11]], 0, HV, WALL);
      hipRoof(kit, 'roof', '#9a5c44', { M: Fv.M(LV / 2, -3.0), L: LV + 0.3, W: 6.0 }, HV, { eave: 0.7, pitch: 0.3 }); I0();
      kit.base = P.M(); clearHoles();
      for (const x of [21.5, 24.1]) { scuri(x, 0.95, 2.55, 1.0, LGD, { frame: STONE, sillc: STONE }); kit.box('matte', STONE, x - 0.6, x + 0.6, 0.83, 0.95, 0, 0.14); scuri(x, 4.35, 5.95, 1.0, LG, { frame: STONE, sillc: STONE }); }
      tp(P.M(), 22.8, 3.0, 0.05, 0.62, 0.19, tx.vicolo);
      band(P.M(), LP, XV, -0.1, HV, WALL); band(P.M(), LP, XV, -0.1, HG, RUST, 0, 0.03); kit.base = P.M(); bugnato(LP, XV, 0.1, HG, 0.45);
      kit.box('matte', '#e3ddcf', LP, XV + 0.05, HG, HG + 0.18, 0, 0.13); kit.box('matte', '#e3ddcf', LP, XV + 0.05, HV - 0.34, HV - 0.08, 0, 0.3); kit.box('matte', '#bdb5a3', LP, XV, 0, 0.12, 0, 0.05);
      pipe(XV - 0.15, HV - 0.1, '#7a7a76');
      kit.base = Fv.M(); clearHoles();
      for (const x of [1.7, 5.7, 9.7, 13.7]) { scuri(x, 0.95, 2.55, 1.0, LGD, { frame: STONE, sillc: STONE }); scuri(x, 4.35, 5.95, 1.0, LG, { frame: STONE, sillc: STONE }); }
      kit.base = Fv.M(); meter(11.7, 0.6, 0.5, 0.7, '#c9c5bb'); pipe(LV - 0.2, HV - 0.1, '#7a7a76');
      band(Fv.M(), 0.3, LV - 0.3, -0.1, HV, WALL); band(Fv.M(), 0.3, LV - 0.3, -0.1, HG, RUST, 0, 0.03); kit.base = Fv.M(); bugnato(0.3, LV - 0.3, 0.1, HG, 0.45);
      kit.box('matte', '#e3ddcf', 0, LV, HG, HG + 0.18, 0, 0.13); kit.box('matte', '#e3ddcf', 0, LV, HV - 0.34, HV - 0.08, 0, 0.3);
      { kit.base = Fv.M(1.0, 0.55); kit.box('matte', '#2b5fa8', -0.3, 0.3, 0.05, 1.0, -0.33, 0.33); kit.box('matte', '#244f8c', -0.32, 0.32, 1.0, 1.08, -0.36, 0.36); for (const sx of [-0.2, 0.2]) { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10); g.rotateX(Math.PI / 2); g.translate(sx, 0.1, -0.36); kit.add('dark', g, '#1e1e1e'); } I0(); const d = Fv.D(1.0, 0.55); col.addPolygon([[d[0] - 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] - 0.4], [d[0] + 0.4, -d[1] + 0.4], [d[0] - 0.4, -d[1] + 0.4]], 1.1); }
      // il vicolo: asfalto con le caditoie fino in fondo
      pave(Fv, -2.6, 26, 0.02, 4.15, 0.03, '#5e5d59', 'matte');
      kit.base = Fv.M(); for (const x of [2.2, 11.0, 19.5]) { kit.box('dark', '#2b2b2a', x - 0.25, x + 0.25, 0.031, 0.036, 0.6, 1.1); for (let k = 0; k < 6; k++) kit.box('metal', '#3e3d3b', x - 0.22 + k * 0.08, x - 0.18 + k * 0.08, 0.036, 0.04, 0.62, 1.08); }
      { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.012, 16); g.translate(6.5, 0.036, 2.2); kit.add('metal', g, '#3c3b39'); } I0();
      bdV.h = HEIGHTS[MC_WHITE_V]; if (bdV.collider) bdV.collider.height = bdV.h;
    }
    // --- retro e fianco ovest: intonaco bianco, scuri
    for (const [Fx, Lx] of [[Fwb, Math.hypot(6.18, 18.8)], [Fbk, Math.hypot(20.97 - 6.18, -18.11 + 18.8)]]) {
      kit.base = Fx.M(); clearHoles();
      for (let x = 2.0; x < Lx - 1.2; x += 3.1) for (const y0 of [1.0, 4.55, 7.4]) scuri(x, y0, y0 + 1.5, 0.95, LGD, { frame: STONE });
      band(Fx.M(), 0.3, Lx - 0.3, -0.1, H, WALL); band(Fx.M(), 0.3, Lx - 0.3, -0.1, 0.6, '#d8d2c4', 0, 0.02);
      kit.base = Fx.M(); kit.box('matte', '#ece8dc', 0, Lx, H - 0.1, H, 0, 0.45);
    }
    I0();
    pave(P, -0.5, 25.9, 0, 5.4, 0.05, '#76716b');
    bdW.h = HEIGHTS[MC_WHITE]; if (bdW.collider) bdW.collider.height = bdW.h;
    const bb = B.get(MC_WHITE_B); if (bb) { bb.h = HEIGHTS[MC_WHITE_B]; if (bb.collider) bb.collider.height = bb.h; }
  }
  // ======================================================== secondo isolato a sud: rovina dietro la rete, casa grigia e casa ocra, casa crema
  const fenceNet = (F, x0, x1, z, h = 1.15, tilt = 0) => { // rete arancione su paletti con i piedi di cemento
    const L = x1 - x0, g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 0.16, uv.getY(i) * h / 0.12);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.net, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }));
    m.matrixAutoUpdate = false; m.matrix.copy(F.M((x0 + x1) / 2, z)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.12, 0)).multiply(new THREE.Matrix4().makeRotationZ(tilt)); scene.add(m);
    kit.base = F.M();
    for (let x = x0; x <= x1 + 0.01; x += L / Math.max(1, Math.round(L / 2.3))) { const p = new THREE.CylinderGeometry(0.02, 0.02, h + 0.2, 6); p.translate(x, (h + 0.2) / 2 + 0.05, z); kit.add('metal', p, '#8e9296'); kit.box('matte', '#a9a69f', x - 0.32, x + 0.32, 0, 0.13, z - 0.1, z + 0.1); }
    I0(); lineCol(F.D(x0, z), F.D(x1, z), 0.08, h + 0.2);
  };
  const weeds = (F, x0, x1, z0, z1, n, hmax = 0.9) => { // erbacce e arbusti selvatici
    kit.base = F.M();
    for (let k = 0; k < n; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.12 + r() * hmax * 0.35; const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.6 + r() * 0.9, 1); g.translate(x, s * 0.7, z); kit.add('leaf', g, ['#5a7a34', '#6b8a3c', '#4e6a2e', '#7a8f48'][k % 4]); }
    I0();
  };
  const patch = (x0, x1, y0, y1, c, z = 0.012) => kit.box('plaster', c, x0, x1, y0, y1, 0, z);

  // --- rovina: muri d'ambito senza tetto, cima sbrecciata, finestre vuote, mattoni a vista, dentro erbacce e calcinacci
  const bdR = B.get(MC_RUIN);
  if (bdR) {
    const A = [66.8, 48.4], R = frame(A, unit(A, [56.4, 45.3])), LR = 10.85, RW = '#a29b8f', RB = '#9c6c54';
    kit.base = R.M(); clearHoles();
    hole(2.55, 3.45, 3.2, 4.4); kit.box('matte', '#b3ab9c', 2.45, 3.55, 3.12, 3.2, 0, 0.1); // finestra vuota (si vede il cielo)
    scuri(7.6, 3.2, 4.4, 0.9, '#6b5a46', { frame: '#b9b2a4', sillc: '#a8a093' });
    { const g = new THREE.BoxGeometry(0.44, 1.1, 0.04); g.translate(0.22, 0, 0); g.rotateY(-0.9); g.translate(8.05, 3.8, 0.06); kit.add('slats', g, '#6b5a46'); } // anta scardinata
    band(R.M(), 0, LR, -0.1, 4.6, RW);
    kit.base = R.M();
    for (let x = 0; x < LR - 0.05; ) { const w = 0.35 + r() * 0.8, h = Math.max(0, (x > 4 && x < 6 ? -0.4 : 0.15) + r() * 0.75); if (h > 0.05) kit.box('plaster', r() < 0.3 ? RB : RW, x, Math.min(LR, x + w), 4.6, 4.6 + h, -0.3, 0); x += w; }
    for (const [x0, x1, y0, y1] of [[0.3, 1.9, 0.15, 1.5], [6.4, 9.9, 0.1, 0.95], [0.9, 2.2, 3.0, 4.3], [8.7, 10.5, 3.5, 4.6], [4.3, 5.6, 1.9, 2.9]]) patch(x0, x1, y0, y1, RB);
    for (const [x0, x1, y0, y1] of [[2.0, 4.0, 0.0, 0.7], [9.9, 10.8, 1.2, 3.4], [4.9, 6.3, 3.6, 4.6]]) patch(x0, x1, y0, y1, '#868074', 0.014);
    patch(4.95, 6.15, 0, 2.2, '#9a5a3c', 0.016); for (let y = 0.1; y < 2.2; y += 0.14) kit.box('matte', '#7e4a32', 4.95, 6.15, y, y + 0.015, 0, 0.018); // porta murata
    patch(8.5, 9.3, 1.0, 2.0, '#9a5a3c', 0.016);
    // muri di fondo e di spina, più bassi e sbrecciati
    for (const [x0, x1, z0, z1, h] of [[5.3, 10.9, -5.95, -5.65, 3.8], [5.05, 5.35, -9.4, -5.65, 3.2], [-0.3, 5.3, -9.45, -9.15, 4.2]]) {
      kit.box('plaster', RW, x0, x1, 0, h, z0, z1); for (let x = x0; x < x1 - 0.1; x += 0.6) kit.box('plaster', r() < 0.4 ? RB : RW, x, Math.min(x1, x + 0.6), h, h + r() * 0.6, z0, z1);
    }
    kit.box('matte', '#6b5e4a', -0.3, LR, 0.01, 0.03, -9.3, -0.3); // terra battuta
    for (let k = 0; k < 9; k++) { const g = new THREE.IcosahedronGeometry(0.25 + r() * 0.35, 0); g.scale(1, 0.45, 1); g.translate(0.5 + r() * 9.5, 0.1, -0.8 - r() * 4.5); kit.add('matte', g, r() < 0.5 ? '#8f877a' : '#9a5a3c'); } // calcinacci
    I0(); weeds(R, 0.3, LR - 0.3, -5.3, -0.5, 26, 1.4); weeds(R, -2.4, LR, 0.4, 4.1, 30, 1.1);
    { const d = R.D(3.2, -3.0); addTree('broad', d[0], -d[1], 4.2, { w: 0.5, tint: leafTint('#5f8a3a', 0.55) }); } // sambuco cresciuto dentro
    fenceNet(R, -2.6, 4.4, 4.3, 1.15, 0.0); fenceNet(R, 4.5, LR, 4.25, 1.1, 0.025); fenceNet(R, LR, LR + 0.01, 4.3); // (paletto d'angolo)
    bdR.h = HEIGHTS[MC_RUIN]; if (bdR.collider) bdR.collider.height = bdR.h;
  }

  // --- casa ocra (est) e casa grigia abbandonata (ovest), piazzale d'erba con l'asfalto rotto
  const bdO = B.get(MC_OCHRE);
  if (bdO) {
    const A = [81.4, 52.7], O = frame(A, unit(A, [66.8, 48.4])), L6 = 15.22, XO = 10.2, H = 7.6, HG = 7.2;
    const OCH = '#d8a66a', OCHLO = '#c4925a', GW = '#8f8a80', ST = '#e8dcc2', GR = '#2f5a3e';
    bodyF(O, [[0.3, -0.3], [XO, -0.3], [XO, -10.2], [9.75, -14.55], [0.55, -14.1]], 0, H, OCH);
    bodyF(O, [[XO, -0.3], [L6 - 0.3, -0.3], [14.45, -10.1], [XO, -10.2]], 0, HG, GW);
    hipRoof(kit, 'roof', '#8c5a46', { M: O.M(XO / 2, -7.2), L: XO, W: 14.4 }, H, { eave: 0.55, pitch: 0.36 }); I0();
    hipRoof(kit, 'roof', '#7f5a4c', { M: O.M((XO + L6) / 2, -5.1), L: L6 - XO, W: 10.2 }, HG, { eave: 0.35, pitch: 0.38, gable: true, gableMat: 'plaster', gableColor: GW }); I0();
    kit.base = O.M(); kit.box('plaster', '#c9b9a0', 6.5, 7.0, H + 0.6, H + 2.0, -7.5, -7.0); kit.box('roof', '#7a4a38', 6.4, 7.1, H + 2.0, H + 2.1, -7.6, -6.9);
    // casa ocra: ante verdi chiuse e porta di legno al piano terra, finestre stinte al primo piano, finestrelle nel sottotetto
    kit.base = O.M(); clearHoles();
    const BX = [1.2, 3.2, 5.25, 7.35, 9.2];
    for (const [x, w] of [[1.2, 0.9], [3.2, 1.1], [5.25, 1.2], [9.2, 1.0]]) scuri(x, 0.85, 2.4, w, GR, { frame: ST, sillc: '#d8ccb2' });
    { const a = 6.85, b = 7.85; hole(a, b, 0, 2.4); kit.box('matte', '#6a4a30', a, b, 0.02, 2.4, -0.14, -0.1); for (let y = 0.3; y < 2.3; y += 0.45) kit.box('matte', '#573c26', a + 0.06, b - 0.06, y, y + 0.025, -0.1, -0.09); surround(a, b, 0, 2.4, ST, 0.13, 0.05); kit.box('matte', '#f4f2ea', 7.1, 7.6, 2.62, 2.85, 0, 0.02); kit.box('matte', '#cfc6b2', a - 0.2, b + 0.2, 0, 0.12, 0, 0.3); }
    for (const [i, x] of BX.entries()) {
      if (i === 0 || i === 4) scuri(x, 3.85, 5.35, 0.85, '#7a6248', { frame: ST, sillc: '#d8ccb2' });
      else win(x, 3.85, 5.35, 0.85, { glass: '#2c3236', frame: '#8a7058', curtain: i === 2 ? '#e0d6c0' : undefined, surround: ST, sillc: '#d8ccb2' });
      win(x, 6.3, 6.72, 0.62, { n: 1, glass: '#25292c', frame: '#8a7058', surround: ST });
    }
    kit.base = O.M(); pipe(0.15, H - 0.1, '#8a6248'); pipe(XO, H - 0.1, '#8a6248'); cable(0, L6, 3.3);
    band(O.M(), 0, XO, -0.1, H, OCH); band(O.M(), 0, XO, -0.1, 1.1, OCHLO, 0, 0.012); band(O.M(), 0, XO, -0.1, 0.4, '#a98a62', 0, 0.02);
    kit.base = O.M(); kit.box('matte', '#e6d6b4', 0, XO, H - 0.28, H - 0.06, 0, 0.22); kit.box('matte', '#e2d2b0', 0, XO, 3.25, 3.35, 0, 0.05);
    for (const [x0, x1, y0, y1] of [[2.0, 2.9, 1.2, 2.6], [8.2, 8.8, 4.0, 6.0], [4.0, 6.5, 6.8, 7.3]]) patch(x0, x1, y0, y1, '#c99a62', 0.014); // macchie e colature
    // casa grigia: finestrella, portone del garage a doghe, scuri stinti, intonaco scrostato con i mattoni sotto
    kit.base = O.M();
    win(11.0, 1.0, 2.2, 0.8, { glass: '#22272a', frame: '#6a5644', sillc: '#9a948a' });
    { const a = 12.55, b = 14.65; hole(a, b, 0, 2.3); kit.box('matte', '#4a3a2c', a, b, 0.02, 2.3, -0.14, -0.1); for (let x = a + 0.12; x < b - 0.05; x += 0.15) kit.box('matte', '#3a2c20', x - 0.012, x + 0.012, 0.05, 2.25, -0.1, -0.09); kit.box('matte', '#3a2c20', 13.58, 13.62, 0.02, 2.3, -0.1, -0.08); }
    for (const x of [11.2, 13.6]) scuri(x, 3.8, 5.3, 0.9, '#7d7466', { frame: '#a9a297', sillc: '#9a948a' });
    win(12.4, 6.0, 6.45, 0.6, { n: 1, glass: '#1e2124', frame: '#6a5644' });
    band(O.M(), XO, L6, -0.1, HG, GW);
    kit.base = O.M();
    for (const [x0, x1, y0, y1, c] of [[10.6, 12.1, 0.1, 0.9, '#7a756c'], [14.0, 15.1, 2.6, 4.0, '#9f5f42'], [10.4, 11.3, 5.6, 6.9, '#9f5f42'], [12.0, 13.2, 2.5, 3.4, '#a8a296'], [14.5, 15.2, 5.5, 7.0, '#7a756c']]) patch(x0, x1, y0, y1, c);
    kit.box('matte', '#a39d92', XO, L6, HG - 0.22, HG - 0.05, 0, 0.16);
    // fianco ovest della casa grigia sopra la rovina: la grande macchia rossa dipinta
    const Ow = frame(O.D(L6, 0), unit(O.D(L6, 0), O.D(14.45, -10.1)));
    kit.base = Ow.M(); clearHoles(); win(6.5, 5.9, 6.4, 0.55, { n: 1, glass: '#1e2124', frame: '#6a5644' });
    band(Ow.M(), 0.3, 9.8, -0.1, HG, GW); kit.base = Ow.M(); patch(1.4, 4.1, 4.1, 6.4, '#b5584a'); patch(1.8, 3.4, 3.6, 4.1, '#b5584a'); patch(2.6, 3.0, 5.2, 5.6, '#d9d2c4', 0.016); patch(0.4, 1.2, 4.8, 6.6, '#7a756c');
    // retro e fianco est: intonaco semplice
    const Ob = frame(O.D(14.45, -10.1), unit(O.D(14.45, -10.1), O.D(0.28, -14.41))), Oe = frame(O.D(0.28, -14.41), unit(O.D(0.28, -14.41), A));
    kit.base = Ob.M(); clearHoles(); for (const x of [3.0, 7.5, 11.0]) for (const y0 of [1.0, 3.9]) scuri(x, y0, y0 + 1.3, 0.85, '#7a6248', { frame: ST });
    band(Ob.M(), 0.3, 14.1, -0.1, HG, OCH);
    kit.base = Oe.M(); clearHoles(); for (const x of [3.5, 9.5]) scuri(x, 3.9, 5.3, 0.85, GR, { frame: ST }); scuri(6.5, 0.9, 2.3, 0.9, GR, { frame: ST });
    band(Oe.M(), 0.3, 14.1, -0.1, H, OCH); band(Oe.M(), 0.3, 14.1, -0.1, 1.1, OCHLO, 0, 0.012);
    I0();
    // piazzale: asfalto rotto nell'erba, fioriere di cemento, paletto, recinzione di teli verdi verso est, oleandro
    pave(O, 0.4, 6.6, 0.6, 6.2, 0.03, '#5f5e5a', 'matte'); pave(O, 7.1, 11.6, 2.2, 5.8, 0.03, '#62615c', 'matte'); pave(O, 12.0, 15.0, 0.3, 2.4, 0.03, '#6a6862', 'matte');
    kit.base = O.M();
    for (const x of [3.0, 6.2]) { kit.box('matte', '#aaa69d', x - 0.7, x + 0.7, 0, 0.48, 7.6, 8.1); kit.box('matte', '#5a4a38', x - 0.62, x + 0.62, 0.48, 0.5, 7.68, 8.02); }
    { const g = new THREE.CylinderGeometry(0.07, 0.08, 0.9, 10); g.translate(0.6, 0.45, 8.3); kit.add('metal', g, '#7f8386'); }
    for (let z = 0.6; z < 8.5; z += 1.95) { kit.box('metal', '#4d5a50', -0.55, -0.5, 0, 1.95, z - 0.03, z + 0.03); kit.box('matte', '#2f5a3e', -0.53, -0.51, 0.08, 1.9, z, Math.min(8.6, z + 1.95)); }
    I0(); weeds(O, 2.3, 6.9, 7.65, 8.05, 10, 0.6); weeds(O, 0.2, 15, 0.2, 8.5, 22, 0.7);
    { kit.base = O.M(); for (let k = 0; k < 14; k++) { const g = new THREE.IcosahedronGeometry(0.28 + r() * 0.2, 0); g.translate(2.2 + (r() - 0.5) * 1.2, 0.5 + r() * 1.1, 0.9 + (r() - 0.5) * 0.9); kit.add('leaf', g, k % 3 ? '#4f6e34' : '#e07aa0'); } I0(); } // oleandro fiorito
    for (const [x0, x1] of [[2.3, 3.7], [5.5, 6.9]]) col.addPolygon(O.W([[x0, 7.6], [x1, 7.6], [x1, 8.1], [x0, 8.1]]), 0.6);
    lineCol(O.D(-0.52, 0.5), O.D(-0.52, 8.6), 0.06, 2.0);
    bdO.h = HEIGHTS[MC_OCHRE]; if (bdO.collider) bdO.collider.height = bdO.h;
  }

  // --- casa crema moderna: piano terra senape con le vetrine dell'autosalone, porte-finestre coi balconcini, oblò, lesena in mattoni
  const bdC = B.get(MC_CREAM);
  if (bdC) {
    const A = [91.1, 68.4], C = frame(A, unit(A, [80.7, 62.7])), L5 = 11.86, H = 8.8, GF = 3.3, D5 = 5.7;
    const CRM = '#f1e6c4', MUS = '#d7a64e', GRN = '#2f5a4a', ST = '#e6dcc4';
    bodyF(C, [[0.3, -0.3], [L5 - 0.3, -0.3], [L5 - 0.3, -D5], [0.55, -D5]], 0, H, CRM);
    hipRoof(kit, 'roof', '#9a5c44', { M: C.M(L5 / 2, -D5 / 2), L: L5, W: D5 }, H, { eave: 0.5, pitch: 0.42, gable: true, gableMat: 'plaster', gableColor: CRM }); I0();
    kit.base = C.M(); clearHoles();
    const BX = [2.0, 5.93, 9.86];
    // vetrine: tre aperture con la porta, fascia arancione con le scritte, cartelli appesi dentro
    BX.forEach((xc, k) => {
      const a = xc - 1.45, b = xc + 1.45, y1 = 2.8; hole(a, b, 0, y1);
      tp(C.M(), xc, 1.3, -0.14, b - a, 2.6, tx.showroom);
      const t = tx.autoBand.clone(); t.repeat.set(1 / 3, 1); t.offset.set(k / 3, 0); t.needsUpdate = true; tp(C.M(), xc, 2.69, -0.12, b - a, 0.2, t);
      for (const x of [a, a + 1.05, b]) kit.box('matte', '#2b2b2b', x - 0.04, x + 0.04, 0, y1, -0.16, -0.1); kit.box('matte', '#2b2b2b', a, b, 2.55, 2.6, -0.16, -0.1); kit.box('matte', '#2b2b2b', a, b, 0, 0.08, -0.16, -0.1);
      kit.box('metal', '#c8c8c4', a + 0.88, a + 0.92, 0.8, 1.7, -0.1, -0.05);
      for (const [x, y] of [[a + 1.5, 1.6], [b - 0.6, 1.75]]) kit.box('matte', '#f6f6f2', x - 0.11, x + 0.11, y, y + 0.3, -0.11, -0.105);
    });
    tp(C.M(), 5.93, 3.18, 0.05, 3.0, 0.56, tx.autoSign); kit.box('matte', '#e9e6dd', 4.38, 7.48, 2.88, 3.48, 0, 0.04);
    meter(3.97, 0.4, 0.4, 0.55, '#c9c5bb'); kit.box('metal', '#b9b7b0', 7.78, 7.98, 1.2, 1.5, 0, 0.04); kit.box('matte', '#f4f4f0', 7.75, 8.05, 1.7, 1.92, 0, 0.02);
    // porte-finestre: scuri verdi (quella centrale aperta), balconcini in ferro
    BX.forEach((x, k) => {
      if (k === 1) { win(x, 3.95, 6.3, 0.95, { glass: '#2a3034', frame: '#f2efe6', n: 2, curtain: '#e6dece' }); for (const sx of [-1, 1]) kit.box('slats', GRN, x + sx * 0.48 - (sx < 0 ? 0.5 : 0), x + sx * 0.48 + (sx > 0 ? 0.5 : 0), 4.0, 6.25, 0, 0.05); surround(x - 0.475, x + 0.475, 3.95, 6.3, ST, 0.1); }
      else scuri(x, 3.95, 6.3, 0.95, GRN, { frame: ST, sillc: ST });
      kit.box('matte', '#d8d0bc', x - 0.7, x + 0.7, 3.82, 3.95, 0, 0.38);
      railing(x - 0.66, x + 0.66, 3.95, 1.0, 0.34, '#38393a', { step: 0.1 }); for (const sx of [x - 0.66, x + 0.66]) kit.box('metal', '#38393a', sx - 0.012, sx + 0.012, 3.95, 4.95, 0, 0.34);
      if (k === 1) tp(C.M(), x + 0.2, 4.55, 0.36, 0.42, 0.56, tx.vendesi);
      const g = new THREE.CylinderGeometry(0.3, 0.3, 0.03, 22); g.rotateX(Math.PI / 2); g.translate(x, 7.45, 0.015); kit.add('glass', g, '#2a2e31');
      const t = new THREE.TorusGeometry(0.33, 0.05, 6, 22); t.translate(x, 7.45, 0.03); kit.add('matte', t, ST);
    });
    kit.box('oldbrick', '#9c5638', -0.08, 0.9, 0, H + 0.7, -0.45, 0.08); kit.box('matte', '#d8ccb2', -0.14, 0.96, H + 0.7, H + 0.82, -0.5, 0.12); // lesena in mattoni sull'angolo
    pipe(1.0, H - 0.1, '#8a6248'); pipe(L5 - 0.15, H - 0.1, '#8a6248');
    band(C.M(), 0, L5, -0.1, H, CRM); band(C.M(), 0, L5, -0.1, GF, MUS, 0, 0.02);
    kit.base = C.M(); kit.box('matte', '#e4d6ae', 0, L5, GF, GF + 0.12, 0, 0.1); kit.box('matte', '#efe6cc', 0, L5 + 0.05, H - 0.25, H - 0.05, 0, 0.2);
    // timpano ovest: porta-finestra col balconcino e finestra ad arco in alto
    const Cw = frame(C.D(L5, 0), unit(C.D(L5, 0), C.D(L5, -D5)));
    kit.base = Cw.M(); clearHoles();
    scuri(2.85, 3.95, 6.3, 0.9, GRN, { frame: ST }); kit.box('matte', '#d8d0bc', 2.2, 3.5, 3.82, 3.95, 0, 0.38); railing(2.23, 3.47, 3.95, 1.0, 0.34, '#38393a', { step: 0.1 });
    win(2.85, 7.05, 8.05, 0.8, { n: 2, glass: '#2a2e31', frame: '#f2efe6', surround: ST });
    { const g = new THREE.CircleGeometry(0.4, 18, 0, Math.PI); g.translate(2.85, 8.05, 0.012); kit.add('glass', g, '#2a2e31'); const t = new THREE.TorusGeometry(0.45, 0.06, 5, 16, Math.PI); t.translate(2.85, 8.05, 0.03); kit.add('matte', t, ST); }
    band(Cw.M(), 0.3, D5 - 0.3, -0.1, H, CRM); band(Cw.M(), 0.3, D5 - 0.3, -0.1, GF, MUS, 0, 0.02);
    const Ce = frame(C.D(0.55, -D5), unit(C.D(0.55, -D5), A));
    kit.base = Ce.M(); clearHoles(); band(Ce.M(), 0.3, D5 - 0.3, -0.1, H, CRM); band(Ce.M(), 0.3, D5 - 0.3, -0.1, GF, MUS, 0, 0.02);
    const Cb = frame(C.D(L5, -D5), unit(C.D(L5, -D5), C.D(0.55, -D5)));
    kit.base = Cb.M(); clearHoles(); for (const x of [2.5, 6, 9.5]) { win(x, 4.2, 5.6, 1.0, { roll: 0.4, rollc: '#e6e2d8', frame: '#f2efe6' }); win(x, 1.0, 2.3, 1.0, { roll: 0.7, rollc: '#e6e2d8', frame: '#f2efe6' }); }
    band(Cb.M(), 0.3, L5 - 0.3, -0.1, H, CRM);
    I0();
    pave(C, -1.0, L5 + 1.2, 0, 3.4, 0.035, '#5d5d5a', 'matte'); // piazzale asfaltato davanti all'autosalone
    kit.base = C.M(); kit.box('dark', '#2a2a29', 1.0, 10.8, 0.036, 0.042, 0.45, 0.7); for (let x = 1.05; x < 10.8; x += 0.06) kit.box('metal', '#3c3b39', x, x + 0.025, 0.042, 0.048, 0.46, 0.69); I0();
    // corpo d'angolo verso est (OSM 367673674): stesso intonaco, tetto proprio
    const bdE = B.get(MC_CREAM_E);
    if (bdE) { const Q = bdE.poly.map(([x, y]) => C.toF(x, y)); bodyF(C, Q, 0, H, CRM); const xs = Q.map((q) => q[0]), zs = Q.map((q) => q[1]);
      hipRoof(kit, 'roof', '#9a5c44', { M: C.M((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2), L: Math.max(...xs) - Math.min(...xs), W: Math.max(...zs) - Math.min(...zs) }, H, { eave: 0.4, pitch: 0.42 }); I0();
      bdE.h = HEIGHTS[MC_CREAM_E]; if (bdE.collider) bdE.collider.height = bdE.h; }
    bdC.h = HEIGHTS[MC_CREAM]; if (bdC.collider) bdC.collider.height = bdC.h;
  }

  // ======================================================== terzo tratto: l'ottica-foto arancione all'angolo (lato sud) e la pizzeria col portico (lato nord)
  const VERT = fk.VERT;
  const pavePoly = (F, pts, y, color, mat = 'pavers') => { // lastre su un poligono della terna
    const P = pts.map(([x, z]) => F.D(x, z)), g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, yy]) => new THREE.Vector2(x, yy))));
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I0(); kit.add(mat, g, color);
  };
  const aPlane = (M, x, y, z, w, h, map, rotY = 0) => { // piano con la trasparenza (scritte scatolate)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.45 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(rotY)); scene.add(m);
  };
  const extr = (s, z0, z1, mat, color) => { const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, z0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); kit.add(mat, g, color); };
  const segArc = (a, b, ys, rise) => { const c = (b - a) / 2, R = (c * c + rise * rise) / (2 * rise), cy = ys + rise - R, t0 = Math.atan2(ys - cy, c); return { xc: (a + b) / 2, R, cy, t0, t1: Math.PI - t0 }; };
  // pennacchi sopra un arco ribassato: riempiono il foro rettangolare fino alla chiave, a filo della pelle
  const spandrel = (a, b, ys, rise, color, z0 = -0.3, z1 = 0) => {
    const { xc, R, cy, t1 } = segArc(a, b, ys, rise), top = ys + rise, t0 = Math.PI - t1;
    const sl = new THREE.Shape(); sl.moveTo(a, ys); sl.lineTo(a, top); sl.lineTo(xc, top); sl.absarc(xc, cy, R, Math.PI / 2, t1, false); extr(sl, z0, z1, 'plaster', color);
    const sr = new THREE.Shape(); sr.moveTo(xc, top); sr.lineTo(b, top); sr.lineTo(b, ys); sr.absarc(xc, cy, R, t0, Math.PI / 2, false); extr(sr, z0, z1, 'plaster', color);
  };
  const archRing = (a, b, ys, rise, tIn, tOut, z0, z1, color, mat = 'matte') => { // fascia lungo l'arco (cornice o telaio)
    const { xc, R, cy, t0, t1 } = segArc(a, b, ys, rise), s = new THREE.Shape();
    s.absarc(xc, cy, R + tOut, t0, t1, false); s.absarc(xc, cy, R - tIn, t1, t0, true); extr(s, z0, z1, mat, color);
  };
  // copertura a padiglione bassa su un poligono qualsiasi: intradosso chiaro, frontalino scuro, falde fino al baricentro
  const polyRoof = (F, RO, y, rise, cTop, cSoff = '#dcd7cc', cFas = '#3a3c3d') => {
    const P = RO.map(([x, z]) => F.D(x, z));
    kit.base = VERT; kit.prism('matte', cSoff, P, y - 0.04, y + 0.02); kit.prism('metal', cFas, P, y + 0.02, y + 0.28); I0();
    const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), pos = [], uv = [], yt = y + 0.28;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], q = P[(i + 1) % P.length]; let t = [[p[0], yt, -p[1]], [q[0], yt, -q[1]], [c[0], yt + rise, -c[1]]];
      const e1 = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], e2 = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
      if (e1[2] * e2[0] - e1[0] * e2[2] < 0) t = [t[0], t[2], t[1]];
      for (const v of t) { pos.push(...v); uv.push(v[0] * 0.5, v[2] * 0.5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    kit.add('roof', g, cTop);
  };
  const shrub = (F, x, z, s, cols) => { kit.base = F.M(); for (let k = 0; k < 5; k++) { const g = new THREE.IcosahedronGeometry(s * (0.5 + r() * 0.35), 0); g.translate(x + (r() - 0.5) * s, s * (0.55 + r() * 0.5), z + (r() - 0.5) * s); kit.add('leaf', g, cols[k % cols.length]); } I0(); };

  // --- ottica e foto: intonaco arancio, tre vetrine ad arco con le lettere in metallo, griglie a gradoni,
  //     portico d'angolo con la loggia e la colonna tonda, gronda larga col fregio di mattoni, leone in pietra, aiuola gialla
  const bdT = B.get(MC_OTTICA);
  if (bdT) {
    const A = [144.4, 112.1], T = frame(A, unit(A, [131.2, 99])), LT = 18.6, H = 7.2, GH = 3.0, XP = 15.55; // x da est (0) a ovest, z verso via Marconi
    const ORA = '#eda43c', WT = '#f5f0e6', BRN = '#6b3f2a', MET = '#25272a', STN = '#d3cfc5', BRK = '#b25a3c';
    const Pw = T.D(LT, 0), Fw = frame(Pw, unit(Pw, T.D(24.86, -9.29))), LW = 11.2; // fianco ovest (sul giardino), x dall'angolo verso il retro
    const Pe = T.D(7.03, -11.76), Fe = frame(Pe, unit(Pe, A)), LE = 13.72;
    const BACK = [[24.44, -9.2], [17.77, -13.93], [14.74, -9.74], [13.75, -10.59], [12.34, -8.6], [7.13, -11.35]];
    bodyF(T, [[0.53, -0.3], [15.25, -0.3], [15.25, -2.9], [20.19, -2.9], ...BACK], 0, GH, ORA); // piano terra col vuoto del portico
    bodyF(T, [[0.53, -0.3], [18.44, -0.3], ...BACK], GH, 4.4, ORA);
    bodyF(T, [[0.53, -0.3], [XP, -0.3], [XP, -1.9], [19.52, -1.9], ...BACK], 4.4, H, ORA); // primo piano con la loggia d'angolo
    polyRoof(T, [[-1.93, 1.15], [19.2, 1.15], [25.8, -8.7], [18.2, -15.0], [6.1, -12.3]], H, 1.25, '#8f5a46');

    // ---- fronte su via Marconi: piano terra
    kit.base = T.M(); clearHoles();
    const shopArch = (a, b, y0, ys, rise, tex, door) => {
      const top = ys + rise, xc = (a + b) / 2; hole(a, b, y0, top);
      tp(T.M(), xc, (y0 + top) / 2, door ? -0.2 : -0.17, b - a, top - y0, tex);
      kit.base = T.M(); spandrel(a, b, ys, rise, ORA);
      archRing(a, b, ys, rise, 0.0, 0.15, 0, 0.05, WT); for (const x of [a - 0.15, b]) kit.box('matte', WT, x, x + 0.15, y0, ys, 0, 0.05); // cornice bianca
      archRing(a, b, ys, rise, 0.09, 0.0, -0.15, -0.08, MET); for (const x of [a, b - 0.09]) kit.box('matte', MET, x, x + 0.09, y0, ys, -0.15, -0.08); // telaio scuro
      kit.box('matte', MET, a, b, ys - 0.06, ys + 0.02, -0.15, -0.09); kit.box('matte', MET, a, b, y0, y0 + 0.08, -0.15, -0.08);
      if (door) { kit.box('matte', MET, xc - 0.05, xc + 0.05, y0, ys, -0.15, -0.08); for (const x of [xc - 0.16, xc + 0.13]) kit.box('metal', '#b9bcbe', x, x + 0.03, 0.75, 1.75, -0.08, -0.03); kit.box('matte', STN, a - 0.15, b + 0.15, 0, 0.07, 0, 0.42); }
      else { for (const k of [1, 2]) { const x = a + ((b - a) * k) / 3; kit.box('matte', MET, x - 0.03, x + 0.03, y0, ys, -0.15, -0.09); } kit.box('matte', STN, a - 0.2, b + 0.2, y0 - 0.07, y0, 0, 0.14); }
    };
    shopArch(1.0, 4.3, 0.45, 2.3, 0.42, tx.ottica);
    shopArch(5.0, 7.9, 0.0, 2.35, 0.45, tx.vistaDoor, true);
    shopArch(8.75, 11.35, 0.45, 2.3, 0.42, tx.fotoWin);
    kit.base = T.M();
    aPlane(T.M(), 2.65, 3.08, 0.07, 2.5, 0.39, tx.wOttica); aPlane(T.M(), 6.45, 3.1, 0.07, 2.5, 0.39, tx.wVista); aPlane(T.M(), 10.05, 3.08, 0.07, 1.9, 0.39, tx.wFoto);
    // griglie a gradoni (due colonne di quadrati, l'ultimo sfalsato) e finestrelle 2x2 al piede
    const lattice = (x0, y0, nx, ny, c = 0.3) => {
      kit.box('glass', '#2b3338', x0, x0 + nx * c, y0, y0 + ny * c, -0.14, -0.12);
      for (let i = 0; i <= nx; i++) kit.box('matte', WT, x0 + i * c - 0.035, x0 + i * c + 0.035, y0 - 0.035, y0 + ny * c + 0.035, -0.12, 0.03);
      for (let j = 0; j <= ny; j++) kit.box('matte', WT, x0 - 0.035, x0 + nx * c + 0.035, y0 + j * c - 0.035, y0 + j * c + 0.035, -0.12, 0.03);
    };
    for (const [x0, ex] of [[12.85, 12.85], [14.0, 14.3]]) {
      hole(x0, x0 + 0.6, 3.25, 4.75); lattice(x0, 3.25, 2, 5); hole(ex, ex + 0.3, 2.9, 3.2); lattice(ex, 2.9, 1, 1);
      hole(x0, x0 + 0.6, 0.45, 1.05); lattice(x0, 0.45, 2, 2);
    }
    // portico d'angolo: arco sul fronte, pilastro di pietra, spalla sopra l'arco fino al parapetto della loggia
    kit.base = T.M(); spandrel(XP, 17.95, 2.35, 0.55, ORA); archRing(XP, 17.95, 2.35, 0.55, 0, 0.13, 0, 0.04, WT); kit.box('matte', WT, XP, XP + 0.13, 0, 2.35, 0, 0.04);
    kit.base = VERT; kit.prism('matte', STN, [[17.95, 0.03], [18.63, 0.03], [19.0, -0.57], [17.95, -0.57]].map(([x, z]) => T.D(x, z)), 0, 2.9);
    kit.prism('matte', '#e2ddd2', [[17.88, 0.1], [18.7, 0.1], [19.1, -0.64], [17.88, -0.64]].map(([x, z]) => T.D(x, z)), 2.25, 2.4); I0();
    // poggiolo sopra la porta del negozio: soletta, pilastrini bianchi e due specchiature in cotto
    kit.base = T.M();
    { const a = 4.85, b = 8.1, yb = 3.75, d = 0.95;
      kit.box('matte', '#e9e4d8', a, b, yb - 0.15, yb, 0, d + 0.03); for (const x of [a + 0.3, b - 0.3]) kit.box('matte', '#e2dccf', x - 0.1, x + 0.1, yb - 0.45, yb - 0.15, 0, 0.6);
      for (const x of [a, (a + b) / 2 - 0.07, b - 0.14]) kit.box('matte', WT, x, x + 0.14, yb, yb + 0.95, d - 0.13, d);
      kit.box('matte', WT, a - 0.02, b + 0.02, yb + 0.88, yb + 1.0, d - 0.16, d + 0.02);
      for (const [p, q] of [[a + 0.14, (a + b) / 2 - 0.07], [(a + b) / 2 + 0.07, b - 0.14]]) { kit.box('oldbrick', BRK, p, q, yb + 0.06, yb + 0.86, d - 0.1, d - 0.04); for (let x = p + 0.25; x < q - 0.1; x += 0.25) kit.box('matte', '#c9b49a', x - 0.012, x + 0.012, yb + 0.1, yb + 0.82, d - 0.04, d - 0.03); }
      for (const x of [a, b - 0.12]) kit.box('matte', WT, x, x + 0.12, yb, yb + 0.95, 0, d);
    }
    // primo piano: scuri marroni nelle cornici bianche
    for (const [x, y0, y1, w] of [[2.65, 4.3, 5.95, 0.95], [5.75, 3.75, 5.95, 0.9], [7.2, 3.75, 5.95, 0.9], [9.45, 4.45, 6.15, 0.95], [10.8, 4.45, 6.15, 0.95]]) scuri(x, y0, y1, w, BRN, { frame: WT, sillc: WT });
    kit.base = T.M(); pipe(0.22, H - 0.45, '#34373a'); pipe(12.2, H - 0.45, '#34373a');
    band(T.M(), 0, XP, -0.1, H - 0.45, ORA); band(T.M(), 0, XP, -0.1, 0.32, STN, 0, 0.03);
    kit.base = T.M(); band(T.M(), XP, LT, 2.9, 5.3, ORA); // spalla e parapetto della loggia
    // fregio di mattoni a dentelli sotto la gronda
    const frieze = (M, x0, x1) => { kit.base = M; kit.box('matte', BRK, x0, x1, H - 0.45, H, -0.3, 0.04); kit.box('matte', '#c87a54', x0, x1, H - 0.47, H - 0.43, 0, 0.07); for (let x = x0 + 0.08; x < x1 - 0.08; x += 0.21) kit.box('matte', '#9e4a30', x, x + 0.1, H - 0.37, H - 0.24, 0.04, 0.1); };
    frieze(T.M(), 0, LT);
    // insegna a bandiera sull'angolo est
    kit.base = T.M(); kit.box('metal', '#2c2c2c', 0.4, 0.5, 4.35, 4.42, 0, 0.95); kit.box('metal', '#2c2c2c', 0.4, 0.5, 2.85, 2.92, 0, 0.95);
    kit.box('matte', '#fbfaf6', 0.43, 0.47, 2.92, 4.32, 0.24, 0.86); tp(T.M(), 0.476, 3.62, 0.55, 0.62, 1.4, tx.blade, { rotY: Math.PI / 2 }); tp(T.M(), 0.424, 3.62, 0.55, 0.62, 1.4, tx.blade, { rotY: -Math.PI / 2 });
    // portastanghe davanti alle griglie
    kit.base = T.M(); kit.box('metal', '#8d9295', 12.55, 13.95, 0.04, 0.08, 0.35, 0.42);
    for (let x = 12.65; x < 13.95; x += 0.22) { const g = new THREE.TorusGeometry(0.2, 0.012, 5, 10, Math.PI); g.rotateY(Math.PI / 2); g.translate(x, 0.08, 0.6); kit.add('metal', g, '#8d9295'); }
    kit.box('matte', '#3a3a38', 5.2, 7.7, 0.051, 0.06, 0.45, 1.05); // zerbino-grata davanti alla porta

    // ---- loggia e portico: colonna tonda sull'angolo fino alla gronda, parapetto con la fascia in ferro, porta di legno
    kit.base = T.M();
    { const g = new THREE.CylinderGeometry(0.15, 0.17, H - 0.45 - 5.5, 14); g.translate(18.3, (5.5 + H - 0.45) / 2, -0.24); kit.add('matte', g, '#d8d4ca');
      kit.box('matte', '#e4e0d6', 18.08, 18.52, 5.36, 5.5, -0.46, -0.02); kit.box('matte', '#e4e0d6', 18.06, 18.54, H - 0.6, H - 0.45, -0.48, 0.0); }
    const parapetTop = (M, x0, x1) => { kit.base = M; kit.box('matte', WT, x0, x1, 5.3, 5.36, -0.33, 0.04); kit.box('metal', '#4a3e34', x0 + 0.1, x1 - 0.1, 5.36, 5.52, -0.2, -0.16);
      for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.42) { const g = new THREE.TorusGeometry(0.05, 0.01, 4, 8); g.translate(x, 5.44, -0.15); kit.add('metal', g, '#8a5a32'); } };
    parapetTop(T.M(), XP, LT); kit.base = T.M(); kit.box('matte', WT, XP, XP + 0.14, 4.4, 5.36, 0, 0.05);
    kit.base = T.M(0, -1.9); clearHoles(); scuri(16.75, 4.55, 6.25, 0.95, BRN, { frame: WT, sillc: WT }); lampW(15.85, 5.95);
    kit.base = T.M(0, -2.9); // porta di legno in fondo al portico, con la luce laterale
    kit.box('matte', '#5a3422', 16.15, 17.25, 0, 2.3, 0, 0.05); for (const y of [0.5, 1.2, 1.9]) kit.box('matte', '#4a2a1a', 16.25, 17.15, y, y + 0.03, 0.05, 0.06); kit.box('metal', '#c9b46a', 17.08, 17.13, 1.0, 1.15, 0.05, 0.09);
    surround(16.15, 17.25, 0, 2.3, WT, 0.12, 0.04); kit.box('glass', '#2e363b', 17.5, 17.85, 0.3, 2.3, 0, 0.03); kit.box('metal', '#b9b7b0', 15.55, 15.72, 1.2, 1.5, 0, 0.04);
    pavePoly(T, [[15.25, 0.25], [18.6, 0.25], [20.3, -2.9], [15.25, -2.9]], 0.065, '#cfc8ba');
    // ---- fianco ovest sul giardino: arco del portico, leone alato, finestre, aiuola
    kit.base = Fw.M(); clearHoles();
    spandrel(0.69, 3.25, 2.3, 0.6, ORA); archRing(0.69, 3.25, 2.3, 0.6, 0, 0.13, 0, 0.04, WT); kit.box('matte', WT, 3.12, 3.25, 0, 2.3, 0, 0.04);
    band(Fw.M(), 0, 3.25, 2.9, 5.3, ORA); band(Fw.M(), 2.29, 3.25, 5.3, H - 0.45, ORA); parapetTop(Fw.M(), 0, 2.29);
    kit.base = Fw.M(); clearHoles();
    for (const x of [5.6, 7.1, 9.8]) { scuri(x, 0.95, 2.35, 0.8, BRN, { frame: WT, sillc: WT }); scuri(x, 4.45, 6.1, 0.85, BRN, { frame: WT, sillc: WT }); }
    kit.base = Fw.M(); kit.box('matte', '#bdb8ad', 3.6, 4.7, 3.3, 4.4, 0, 0.05); tp(Fw.M(), 4.15, 3.85, 0.055, 0.95, 0.95, tx.lion); pipe(8.45, H - 0.45, '#34373a');
    band(Fw.M(), 3.25, LW, -0.1, H - 0.45, ORA); band(Fw.M(), 3.25, LW, -0.1, 0.32, STN, 0, 0.03); frieze(Fw.M(), 0, LW);
    // fianco est: intonaco arancio con le finestre
    kit.base = Fe.M(); clearHoles();
    for (const x of [3.4, 7.0, 10.6]) scuri(x, 4.4, 6.0, 0.85, BRN, { frame: WT, sillc: WT });
    win(8.8, 1.0, 2.3, 0.8, { glass: '#2b3236', frame: WT, n: 2, surround: WT, sillc: WT }); for (let k = 1; k < 5; k++) kit.box('metal', '#2a2a2a', 8.4 + k * 0.16 - 0.01, 8.4 + k * 0.16 + 0.01, 1.0, 2.3, 0.02, 0.04);
    band(Fe.M(), 0.3, LE, -0.1, H - 0.45, ORA); band(Fe.M(), 0.3, LE, -0.1, 0.32, STN, 0, 0.03); frieze(Fe.M(), 0.3, LE);
    I0();
    // ---- marciapiede, aiuola con le margherite gialle, cancelletto nero, giardino col ciliegio in fiore
    pavePoly(T, [[-1.2, 0], [28, 0], [28, 5.1], [-1.2, 2.7]], 0.045, '#a9a7a1');
    kit.base = T.M();
    kit.box('plaster', ORA, 19.9, 27.6, 0, 0.72, -0.1, 0.6); kit.box('matte', STN, 19.85, 27.65, 0.72, 0.79, -0.14, 0.64); kit.box('matte', '#5a4632', 19.98, 27.52, 0.79, 0.82, -0.04, 0.5);
    for (let x = 20.05; x < 27.5; x += 0.2) { const g = new THREE.IcosahedronGeometry(0.15 + r() * 0.07, 0); g.translate(x, 0.92 + r() * 0.12, 0.23 + (r() - 0.5) * 0.3); kit.add('leaf', g, r() < 0.62 ? '#f0cc2a' : r() < 0.5 ? '#e8b81e' : '#5d7e36'); }
    kit.box('dark', '#26282a', 20.25, 20.6, 0.32, 0.62, 0.6, 0.66); kit.box('matte', '#f4f4f0', 20.3, 20.55, 0.45, 0.5, 0.66, 0.665); // cassetta delle lettere
    { const a = 18.75, b = 19.85; for (const x of [a, b]) kit.box('metal', '#1e1f20', x - 0.03, x + 0.03, 0, 1.35, 0.1, 0.16); kit.box('metal', '#1e1f20', a, b, 0.12, 0.15, 0.11, 0.15); kit.box('metal', '#1e1f20', a, b, 1.05, 1.08, 0.11, 0.15);
      for (let x = a + 0.1; x < b - 0.05; x += 0.1) kit.box('metal', '#1e1f20', x - 0.009, x + 0.009, 0.12, 1.12 + 0.12 * Math.sin((Math.PI * (x - a)) / (b - a)), 0.12, 0.14);
      const t = new THREE.TorusGeometry((b - a) / 2, 0.015, 4, 16, Math.PI); t.translate((a + b) / 2, 1.08, 0.13); kit.add('metal', t, '#1e1f20'); }
    I0(); lineCol(T.D(19.85, 0.25), T.D(27.65, 0.25), 0.4, 0.8); lineCol(T.D(18.7, 0.13), T.D(19.9, 0.13), 0.06, 1.35);
    { const d = T.D(24.6, -4.3); addTree('broad', d[0], -d[1], 4.4, { w: 0.55, tint: leafTint('#e08aac', 0.72) }); } // ciliegio in fiore
    shrub(T, 21.4, -1.2, 0.9, ['#3f6a34', '#4a7a3a']); shrub(T, 26.6, -1.6, 1.1, ['#b8306a', '#c44a7a', '#3f6a34']); shrub(T, 23.0, -2.6, 0.8, ['#5a7e3e', '#6a8a44']); shrub(T, 27.5, -4.6, 1.3, ['#2f5a2c', '#3a6a34']);
    bdT.h = HEIGHTS[MC_OTTICA]; if (bdT.collider) bdT.collider.height = bdT.h;
  }

  // --- pizzeria: piano terra a pilotis col portico e i tavoli rossi, veranda vetrata bronzo con la fascia inclinata,
  //     torre dietro con terrazza e pergolato, insegna su due pali a bordo strada, piazzale e recinzione del passo carraio
  const bdP = B.get(MC_PIZZA);
  if (bdP) {
    const A = [162.9 + PIZ_D[0], 166.7 + PIZ_D[1]], P = frame(A, unit(A, [174.3 + PIZ_D[0], 169.1 + PIZ_D[1]])), S = PIZ_S, LP = 11.65, G1 = 3.0, V0 = 3.35, F1 = 6.3, X0 = -0.8; // x da ovest (0) a est, z verso la strada (sud)
    const CON = '#c9c5bc', CRM = '#ece7dc', BRZ = '#3d3027', RED = '#c22a2e', WH = '#f1eee6';
    // sala al piano terra arretrata, solaio del portico, pilastri quadrati
    bodyF(P, [[X0, -2.3], [LP, -2.3], [LP, -4.7], [X0, -4.7]], 0, G1, CRM);
    kit.base = P.M();
    kit.box('matte', CON, X0 - 0.05, LP + 0.05, G1, V0, -4.7, 0.06); kit.box('matte', '#b3aea4', X0 - 0.05, LP + 0.05, G1, G1 + 0.04, -4.7, 0.06);
    const COLS = [-0.45, 3.6, 7.6, 11.3];
    for (const x of COLS) kit.box('matte', CON, x - 0.19, x + 0.19, 0, G1, -0.45, -0.07);
    tp(P.M(), (X0 + LP) / 2, G1 / 2, -2.29, LP - X0, G1, tx.trattoria);
    for (let k = 0; k <= 8; k++) { const x = X0 + ((LP - X0) * k) / 8; kit.box('matte', BRZ, x - 0.04, x + 0.04, 0, G1, -2.3, -2.22); }
    kit.box('matte', BRZ, X0, LP, 2.35, 2.42, -2.3, -2.22); kit.box('matte', BRZ, X0, LP, 0, 0.14, -2.3, -2.22);
    for (const x of [5.0, 5.75]) kit.box('metal', '#b9bcbe', x - 0.015, x + 0.015, 0.8, 1.8, -2.22, -2.16); // maniglioni della porta
    for (let x = 0.6; x < LP; x += 2.4) { const g = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12); g.translate(x, G1 - 0.015, -1.3); kit.add('matte', g, '#fbf6e2'); } // faretti
    tp(P.M(), 5.4, 2.8, 0.075, 3.4, 0.42, tx.portico); kit.box('matte', '#e6e2d8', 3.65, 7.15, 2.57, 3.02, 0.0, 0.07);
    kit.box('matte', '#f4f2ec', 3.45, 3.75, 1.25, 1.75, -0.07, 0.0); kit.box('glass', '#3a4448', 3.48, 3.72, 1.3, 1.7, 0.0, 0.01); // bacheca del menù sul pilastro
    // tavoli con le tovaglie rosse e le sedie sotto il portico
    for (const x of [0.9, 2.45, 4.8, 6.3, 8.9, 10.3]) {
      const z = -1.32; kit.box('matte', RED, x - 0.42, x + 0.42, 0.5, 0.77, z - 0.42, z + 0.42); kit.box('matte', '#f4f2ec', x - 0.3, x + 0.3, 0.77, 0.775, z - 0.3, z + 0.3);
      kit.box('metal', '#3a3a3a', x - 0.03, x + 0.03, 0, 0.5, z - 0.03, z + 0.03);
      for (const s of [-1, 1]) { const cx = x + s * 0.62; kit.box('matte', '#d3402e', cx - 0.2, cx + 0.2, 0.44, 0.49, z - 0.2, z + 0.2); kit.box('matte', '#d3402e', cx + s * 0.17 - 0.03, cx + s * 0.17 + 0.03, 0.49, 0.92, z - 0.2, z + 0.2);
        for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) kit.box('metal', '#3a3a3a', cx + lx - 0.015, cx + lx + 0.015, 0, 0.44, z + lz - 0.015, z + lz + 0.015); }
    }
    for (const x of [-0.1, 0.45]) { kit.box('matte', '#8c8a84', x - 0.24, x + 0.24, 0, 0.5, 0.1, 0.58); } I0(); shrub(P, -0.1, 0.34, 0.6, ['#4e7a38', '#5a8a3e']); shrub(P, 0.45, 0.34, 0.55, ['#3f6a30', '#e07aa0']);
    pave(P, X0, LP, -2.25, 0.3, 0.065, '#bdb6aa');
    // veranda al primo piano: vetri, tende basse color sabbia, montanti bronzo, fascia alta inclinata verso fuori
    bodyF(P, [[X0 + 0.1, -0.1], [LP - 0.1, -0.1], [LP - 0.1, -4.6], [X0 + 0.1, -4.6]], V0, F1, '#2e2924');
    const veranda = (M, x0, x1) => {
      kit.base = M; const yT = 5.45, n = Math.max(1, Math.round((x1 - x0) / 0.95)), hb = 0.95, tl = 0.42;
      kit.box('glass', '#a3b2ba', x0, x1, V0 + 0.6, yT, 0, 0.03); kit.box('matte', '#d9c48e', x0, x1, V0 + 0.04, V0 + 0.6, 0, 0.03);
      for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n; kit.box('matte', BRZ, x - 0.045, x + 0.045, V0, yT, 0.03, 0.1); }
      for (const y of [V0, V0 + 0.58, yT - 0.06]) kit.box('matte', BRZ, x0, x1, y, y + 0.07, 0.03, 0.1);
      const tilt = (w, h, z, x, mat, c) => { const g = new THREE.BoxGeometry(w, h, 0.05); g.translate(0, h / 2, z); g.rotateX(tl); g.translate(x, yT, 0.06); kit.add(mat, g, c); };
      tilt(x1 - x0, hb, 0, (x0 + x1) / 2, 'glass', '#7a6450');
      for (let k = 0; k <= n; k++) tilt(0.07, hb, 0.04, x0 + ((x1 - x0) * k) / n, 'matte', BRZ);
      { const g = new THREE.BoxGeometry(x1 - x0, 0.08, 0.1); g.translate(0, hb, 0.04); g.rotateX(tl); g.translate((x0 + x1) / 2, yT, 0.06); kit.add('matte', g, BRZ); }
    };
    veranda(P.M(), X0, LP);
    const Pwv = frame(P.D(X0, -4.7), unit(P.D(X0, -4.7), P.D(X0, 0))), Pev = frame(P.D(LP, 0), unit(P.D(LP, 0), P.D(LP, -4.7)));
    veranda(Pwv.M(), 0, 4.7); veranda(Pev.M(), 0, 4.7);
    kit.base = P.M(); kit.box('matte', '#8f8b84', X0, LP, F1 - 0.05, F1 + 0.08, -4.7, 0.05); I0(); // tetto piano della veranda (terrazzino)
    // torre residenziale dietro (OSM 367675949): due piani sopra la veranda, terrazza col parapetto bianco, attico e pergolato
    const bdR = B.get(MC_PIZZA_T);
    if (bdR) {
      const TW = [[0.33, -19.55], [10.06, -19.65], [10.32, -9.68], [11.26, -9.79], [11.11, -4.71], [-0.44, -4.69], [-0.49, -19.52]], HT = 9.25;
      bodyF(P, TW, 0, HT, CRM);
      kit.base = P.M(); for (const [x0, x1, z0, z1] of [[-0.6, 11.3, -19.7, -4.6]]) kit.box('matte', '#a9a59d', x0, x1, HT - 0.02, HT + 0.06, z0, z1);
      const faces = [[[-0.44, -4.69], [11.11, -4.71]], [[11.11, -4.71], [11.26, -9.79]], [[10.32, -9.68], [10.06, -19.65]], [[10.06, -19.65], [0.33, -19.55]], [[0.33, -19.55], [-0.49, -19.52]], [[-0.49, -19.52], [-0.44, -4.69]]];
      const FF = faces.map(([p, q]) => { const a = P.D(...p), b = P.D(...q); return { F: frame(a, unit(a, b)), L: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
      const wnd = (F, x, y0, y1, w, o = {}) => { kit.base = F.M(0, 0.12); win(x, y0, y1, w, { glass: '#2b3236', frame: '#f4f2ec', n: 2, ...o }); };
      for (const [i, { F, L }] of FF.entries()) {
        kit.base = F.M(); kit.box('matte', WH, -0.05, L + 0.05, HT, HT + 1.05, -0.28, 0.06); kit.box('matte', '#d9d5cc', -0.08, L + 0.08, HT + 1.05, HT + 1.12, -0.3, 0.1); // parapetto della terrazza
        for (const y of [V0, F1]) if (i !== 0 || y > F1 - 0.1) kit.box('matte', '#ddd8cc', 0, L, y - 0.1, y + 0.05, 0, 0.06); // marcapiani
        if (L < 2) continue;
        clearHoles();
        const n = Math.max(1, Math.floor(L / 3.2));
        for (let k = 0; k < n; k++) { const x = (L * (k + 0.5)) / n;
          if (i !== 0) { wnd(F, x, 0.95, 2.3, 1.0, { roll: 0.5, rollc: '#e2ddd2' }); wnd(F, x, 3.95, 5.4, 1.1, { roll: 0.3 + r() * 0.4, rollc: '#e2ddd2' }); }
          wnd(F, x, 6.9, 8.6, 1.1, { roll: 0.2 + r() * 0.5, rollc: '#e2ddd2' }); }
      }
      clearHoles(); I0();
      // fronte della torre sopra la veranda: porte-finestre con le tende da sole rosse
      const Ft = FF[0].F;
      for (const [a, b] of [[1.0, 4.6], [6.2, 9.8]]) {
        kit.base = Ft.M(); const g = new THREE.BoxGeometry(b - a, 0.04, 1.2); g.translate(0, 0, 0.6); g.rotateX(0.32); g.translate((a + b) / 2, 8.95, 0.12); kit.add('matte', g, RED);
        kit.box('matte', '#f3efe6', a, b, 8.3, 8.58, 1.2, 1.25); for (let x = a + 0.25; x < b; x += 0.5) kit.box('matte', RED, x - 0.12, x + 0.12, 8.3, 8.58, 1.25, 1.26); // mantovana a strisce
      }
      // balconi sul fianco ovest verso il passo carraio
      const Fwt = FF[5].F, LWt = FF[5].L;
      for (const yb of [V0, F1]) { kit.base = Fwt.M(); kit.box('matte', WH, LWt - 5.2, LWt - 0.3, yb - 0.18, yb, 0, 1.25); kit.box('matte', WH, LWt - 5.2, LWt - 0.3, yb, yb + 1.0, 1.1, 1.25); for (const x of [LWt - 5.2, LWt - 0.45]) kit.box('matte', WH, x, x + 0.15, yb, yb + 1.0, 0, 1.25); }
      // attico arretrato e pergolato in legno sulla terrazza
      bodyF(P, [[-0.1, -11.2], [10.0, -11.2], [9.8, -19.2], [0.4, -19.2]], HT, HT + 2.7, WH);
      kit.base = P.M(); kit.box('matte', '#d9d5cc', -0.25, 10.15, HT + 2.7, HT + 2.82, -19.35, -11.05);
      for (const x of [1.2, 3.6, 6.4, 8.8]) { kit.box('glass', '#2b3236', x - 0.6, x + 0.6, HT + 0.1, HT + 2.3, -11.2, -11.15); kit.box('matte', '#f4f2ec', x - 0.65, x + 0.65, HT + 2.3, HT + 2.36, -11.2, -11.12); }
      const WD = '#6e4b30';
      for (const x of [-0.1, 5.3, 10.7]) for (const z of [-5.0, -10.9]) kit.box('matte', WD, x - 0.08, x + 0.08, HT + 1.1, HT + 3.1, z - 0.08, z + 0.08);
      for (const z of [-5.0, -10.9]) kit.box('matte', WD, -0.5, 11.1, HT + 3.1, HT + 3.3, z - 0.07, z + 0.07);
      for (let x = -0.4; x < 11.1; x += 0.55) kit.box('matte', WD, x - 0.04, x + 0.04, HT + 3.3, HT + 3.42, -11.3, -4.5);
      I0();
      for (const [x, z] of [[1.0, -6.0], [4.5, -5.6], [8.0, -6.2], [10.2, -8.5]]) { kit.base = P.M(); kit.box('matte', '#8a6a4a', x - 0.3, x + 0.3, HT, HT + 0.5, z - 0.3, z + 0.3); I0(); shrub({ M: (xx, zz) => P.M(xx, zz).multiply(new THREE.Matrix4().makeTranslation(0, HT + 0.4, 0)) }, x, z, 0.7, ['#4e7a38', '#5f8a40']); }
      bdR.h = HEIGHTS[MC_PIZZA_T]; if (bdR.collider) bdR.collider.height = bdR.h;
    }
    // piazzale della pizzeria, passo carraio a ovest con la recinzione a pannelli grigi
    // autobloccanti a spina di pesce dalla sala fino a via Marconi; lungo la strada la sosta in linea per cinque auto;
    // il passo carraio lungo la recinzione e, accanto alla sala, il posto per un'auto
    const zr = (x) => 10.75 - S + (16 - x) * 0.544; // bordo di via Marconi nella terna
    const herrMat = new THREE.MeshStandardMaterial({ map: tx.herrG, roughness: 0.92 });
    const paveH = (pts, y) => { const Q = pts.map(([x, z]) => P.D(x, z)), g = new THREE.ShapeGeometry(new THREE.Shape(Q.map(([x, yy]) => new THREE.Vector2(x, yy))));
      const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
      g.rotateX(-Math.PI / 2); g.translate(0, y, 0); const m = new THREE.Mesh(g, herrMat); m.receiveShadow = true; scene.add(m); };
    paveH([[X0, 0.3], [21.5, 0.3], [21.5, zr(21.5) - 0.05], [X0, zr(X0) - 0.05]], 0.04);
    paveH([[-4.3, -21 - S], [X0, -21 - S], [X0, zr(X0) - 0.05], [-4.3, zr(-4.3) - 0.05]], 0.041);
    paveH([[X0, -19.6], [11.3, -19.6], [11.3, -19.7 - S], [X0, -19.7 - S]], 0.04); // cortile dietro la torre
    { const a = P.D(0.2, zr(0.2)), b = P.D(21.2, zr(21.2)), R = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 5, w = L / n; // stalli in linea, strisce bianche
      kit.base = R.M(); kit.box('matte', '#e9e8e2', 0, L, 0.041, 0.05, -2.3, -2.18);
      for (let k = 0; k <= n; k++) kit.box('matte', '#e9e8e2', k * w - 0.06, k * w + 0.06, 0.041, 0.05, -2.3, -0.1); I0(); }
    { const d = P.D(-2.65, -4.0), dir = [-0.206, 0.978], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel('#c4c7c9'); // l'auto parcheggiata accanto alla sala
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); }
    // alberi oltre la recinzione a ovest: chiome fitte che sporgono sul passo carraio, uno fiorito, cespugli verso la strada, cipressi dietro
    { const tree = (sp, x, z0, h, w, c, l) => { const z = z0 - S, d = P.D(x, z); addTree(sp, d[0], -d[1], h, { w, tint: leafTint(c, l) }); col.addPolygon(P.W([[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]]), 3); };
      for (const [x, z, h, w, c, l] of [[-6.0, 13.2, 7.2, 0.85, '#7fa850', 0.5], [-6.6, 7.4, 7.8, 0.9, '#76a04a', 0.48], [-6.0, 1.8, 7.0, 0.85, '#82aa52', 0.5], [-6.3, -4.0, 6.8, 0.8, '#7aa44e', 0.48], [-6.5, 18.2, 5.6, 0.75, '#7aa44e', 0.5],
        [-7.8, 10.2, 6.2, 0.75, '#eceee4', 0.78], [-6.4, -10.0, 6.6, 0.8, '#6f9a46', 0.45], [-8.6, 4.6, 8.4, 0.85, '#6b9444', 0.44], [-8.2, -7.0, 7.6, 0.8, '#719a48', 0.46]]) tree('broad', x, z, h, w, c, l);
      for (const [x, z] of [[-5.2, 20.3], [-5.3, 16.0], [-5.1, 10.4], [-5.2, 4.6], [-5.1, -1.0], [-5.3, -7.0], [-5.2, -13.0]]) tree('bush', x, z, 2.6, 0.7, '#5f8a3c', 0.45);
      for (let z = -15 - S; z < 21 - S; z += 1.3) shrub(P, -5.1 - r() * 0.5, z, 0.65 + r() * 0.35, ['#45692e', '#527a34', '#3d5e2a', '#5c8238']); // siepe incolta e rami che sporgono sulla recinzione
      const C = ['#26381f', '#2d4325', '#33492a', '#22331c'];
      for (const [x, z0, h] of [[-10.2, -7.5, 12.5], [-10.6, -2.0, 13.5], [-11.0, 3.6, 11.8], [-10.4, 9.0, 12.8], [-11.2, 14.2, 10.5]]) { const z = z0 - S; kit.base = P.M(); const R = 0.85 + r() * 0.35, N = Math.round(h / 0.5);
        const t0 = new THREE.CylinderGeometry(0.1, 0.16, h * 0.35, 6); t0.translate(x, h * 0.175, z); kit.add('matte', t0, '#4a3c30');
        for (let k = 0; k < N; k++) { const t = k / (N - 1), y = h * (0.14 + 0.82 * t), rr = R * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * t)), 0.8) * (t > 0.7 ? 1 - (t - 0.7) * 1.6 : 1);
          for (let j = 0; j < 3; j++) { const a = j * 2.1 + r(), g = new THREE.IcosahedronGeometry(Math.max(0.15, rr * (0.55 + r() * 0.2)), 0); g.scale(1, 1.6, 1); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr * 0.42, y + (r() - 0.5) * 0.3, z + Math.sin(a) * rr * 0.42); kit.add('leaf', g, C[(k + j) % 4]); } }
        I0(); col.addPolygon(P.W([[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]]), 3); } }
    { const a = P.D(-4.5, 21.5 - S), b = P.D(-4.5, -21 - S), Fd = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = 1.15;
      const g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 0.24, uv.getY(i));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.grate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }));
      m.matrixAutoUpdate = false; m.matrix.copy(Fd.M(L / 2, 0)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.25, 0)); scene.add(m);
      kit.base = Fd.M(); kit.box('matte', '#b8b4ac', 0, L, 0, 0.25, -0.1, 0.1); for (const y of [0.3, h + 0.22]) kit.box('metal', '#8c9195', 0, L, y, y + 0.05, -0.025, 0.025);
      for (let x = 0; x <= L + 0.01; x += L / Math.round(L / 2.5)) kit.box('metal', '#7e8387', x - 0.03, x + 0.03, 0.25, h + 0.3, -0.03, 0.03);
      I0(); lineCol(a, b, 0.08, h + 0.3); }
    // insegna su due pali a bordo strada, girata verso chi arriva lungo via Marconi
    { const th = Math.atan2(0.869, -0.495), M0 = P.M(-3.4, 20.0 - S, th); kit.base = M0;
      for (const x of [-0.62, 0.62]) { const g = new THREE.CylinderGeometry(0.06, 0.07, 4.4, 10); g.translate(x, 2.2, 0); kit.add('metal', g, '#7a3426'); }
      kit.box('matte', '#fbfaf6', -0.58, 0.58, 2.55, 4.3, -0.05, 0.05);
      tp(M0, 0, 3.42, 0.056, 1.1, 1.65, tx.pylon); tp(M0, 0, 3.42, -0.056, 1.1, 1.65, tx.pylon, { rotY: Math.PI });
      I0(); for (const x of [-0.62, 0.62]) { const d = P.D(-3.4 + Math.cos(th) * x, 20.0 - S - Math.sin(th) * x); col.addPolygon([[d[0] - 0.1, -d[1] - 0.1], [d[0] + 0.1, -d[1] - 0.1], [d[0] + 0.1, -d[1] + 0.1], [d[0] - 0.1, -d[1] + 0.1]], 4.4); } }
    // bidone blu e lampione del piazzale
    { kit.base = P.M(12.6, -1.6); kit.box('matte', '#2b5fa8', -0.3, 0.3, 0.05, 1.0, -0.33, 0.33); kit.box('matte', '#244f8c', -0.32, 0.32, 1.0, 1.08, -0.36, 0.36); I0(); }
    // collisioni: la sala e i pilastri (il portico si attraversa), niente sul piazzale
    fk.recollide(bdP, [P.W([[X0, -2.25], [LP, -2.25], [LP, -4.7], [X0, -4.7]]), ...COLS.map((x) => P.W([[x - 0.19, -0.45], [x + 0.19, -0.45], [x + 0.19, -0.07], [x - 0.19, -0.07]]))], HEIGHTS[MC_PIZZA]);
    bdP.h = HEIGHTS[MC_PIZZA];
    const bx = B.get(MC_PIZZA_X); if (bx) { bx.h = 0.1; fk.recollide(bx, [], 0.1); } // triangolo OSM sul piazzale: nessun edificio
  }

  // ======================================================== casa beige oltre il vicolo (OSM 367675922), annesso basso scrostato (367673123) e parcheggio pubblico
  const bdBe = B.get(MC_BEIGE);
  if (bdBe) {
    const A = [64.9, 73.3], Fb = frame(A, unit(A, [73.8, 78.6])), LB = 10.36, H = 9.0; // x da ovest (vicolo) a est (parcheggio), z verso via Marconi
    const BEI = '#e2c995', BEILO = '#d2b47e', ST = '#e7dab9', BR = '#6a4c33', WT = '#efe8d4', CRN = '#d6c193';
    const Fbw = frame(Fb.D(0.1, -6.23), unit(Fb.D(0.1, -6.23), A)), LBW = 6.23; // fianco sul vicolo, x dal retro verso la strada
    const Fbe = frame(Fb.D(LB, 0), unit(Fb.D(LB, 0), Fb.D(10.4, -8.47))), LBE = 8.47; // fianco sul parcheggio, x dalla strada verso il retro
    bodyF(Fb, [[0.3, -0.3], [LB - 0.3, -0.3], [10.1, -8.47], [6.13, -8.92], [5.83, -6.07], [0.4, -5.95]], 0, H, BEI);
    hipRoof(kit, 'roof', '#8c5a46', { M: Fb.M(LB / 2, -3.1), L: LB, W: 6.2 }, H, { eave: 0.6, pitch: 0.36 }); I0();
    hipRoof(kit, 'roof', '#87573f', { M: Fb.M(8.2, -6.9), L: 4.3, W: 3.8 }, H - 0.4, { eave: 0.5, pitch: 0.36 }); I0();
    kit.base = Fb.M(); kit.box('plaster', '#cdb68c', 8.4, 8.95, H + 0.7, H + 2.3, -2.6, -2.05); kit.box('roof', '#7a4a38', 8.3, 9.05, H + 2.3, H + 2.42, -2.7, -1.95); kit.box('plaster', '#cdb68c', 8.55, 8.8, H + 2.42, H + 2.65, -2.45, -2.2); // comignolo
    const corn = (M, x0, x1) => { kit.base = M; // cornicione modanato sotto la gronda, marcapiano doppio bianco
      kit.box('matte', CRN, x0 - 0.1, x1 + 0.1, H - 0.6, H - 0.32, 0, 0.16); kit.box('matte', '#e2cfa4', x0 - 0.2, x1 + 0.2, H - 0.32, H - 0.04, 0, 0.34);
      for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.32) kit.box('matte', '#c4ad80', x, x + 0.14, H - 0.42, H - 0.32, 0.16, 0.24);
      kit.box('matte', WT, x0 - 0.04, x1 + 0.04, 3.86, 3.98, 0, 0.08); kit.box('matte', WT, x0 - 0.04, x1 + 0.04, 4.06, 4.13, 0, 0.06); };
    // --- fronte: cinque campate, portoncino al centro col poggiolo in ferro sopra, finestrelle del sottotetto
    kit.base = Fb.M(); clearHoles();
    const BX = [1.35, 3.35, 5.3, 7.2, 9.05], DC = 5.3;
    for (const x of BX) {
      if (x !== DC) { scuri(x, 1.0, 2.85, 0.85, BR, { frame: ST, sillc: ST }); scuri(x, 5.0, 6.95, 0.85, BR, { frame: ST, sillc: ST }); }
      win(x, 7.75, 8.15, 0.62, { n: 1, glass: '#1f2326', frame: '#5a4a38', surround: ST });
    }
    { const a = DC - 0.55, b = DC + 0.55, y1 = 2.95; hole(a, b, 0, y1); // portoncino a due ante con la lunetta a vetri
      kit.box('matte', '#5e3f28', a, b, 0.02, y1 - 0.5, -0.16, -0.12); kit.box('glass', '#2a3034', a, b, y1 - 0.5, y1, -0.16, -0.14); kit.box('matte', '#5e3f28', a, b, y1 - 0.55, y1 - 0.47, -0.16, -0.1);
      kit.box('matte', '#4a3020', DC - 0.02, DC + 0.02, 0.02, y1 - 0.55, -0.12, -0.1); for (const [p, q] of [[a + 0.08, DC - 0.08], [DC + 0.08, b - 0.08]]) for (const [y0, y1b] of [[0.2, 1.1], [1.3, 2.25]]) kit.box('matte', '#523522', p, q, y0, y1b, -0.12, -0.1);
      kit.box('metal', '#c9b46a', DC + 0.08, DC + 0.13, 1.1, 1.2, -0.1, -0.06); surround(a, b, 0, y1, ST, 0.16, 0.06); kit.box('matte', '#cfc6b0', a - 0.25, b + 0.25, 0, 0.12, 0, 0.35); }
    { const yb = 4.85; win(DC, yb, 6.95, 0.95, { glass: '#2a3034', frame: BR, n: 2, curtain: '#e8e0cc', surround: ST }); // porta-finestra coi balconi aperti e poggiolo
      for (const s of [-1, 1]) kit.box('slats', BR, DC + s * 0.475 + (s < 0 ? -0.47 : 0), DC + s * 0.475 + (s > 0 ? 0.47 : 0), yb + 0.05, 6.9, 0.02, 0.06);
      kit.box('matte', '#d8ccb0', DC - 0.95, DC + 0.95, yb - 0.14, yb, 0, 0.78); for (const x of [DC - 0.7, DC + 0.7]) kit.prism('matte', '#d8ccb0', [[x - 0.08, yb - 0.14], [x + 0.08, yb - 0.14], [x + 0.03, yb - 0.6], [x - 0.03, yb - 0.6]], 0, 0.6);
      railing(DC - 0.92, DC + 0.92, yb, 0.95, 0.74, '#6e3a26', { rings: true, step: 0.13 }); for (const x of [DC - 0.92, DC + 0.92]) { kit.box('metal', '#6e3a26', x - 0.012, x + 0.012, yb, yb + 0.95, 0, 0.74); kit.box('metal', '#6e3a26', x - 0.02, x + 0.02, yb + 0.9, yb + 0.95, 0, 0.76); }
      for (let x = DC - 0.75; x < DC + 0.8; x += 0.5) { const g = new THREE.TorusGeometry(0.12, 0.012, 4, 10); g.translate(x, yb + 0.22, 0.74); kit.add('metal', g, '#6e3a26'); } }
    kit.base = Fb.M(); pipe(0.15, H - 0.45, '#6a5a48'); pipe(LB - 0.15, H - 0.45, '#6a5a48'); meter(0.7, 0.5, 0.42, 0.62, '#cfc8b6'); lampW(DC + 0.95, 3.25);
    band(Fb.M(), 0, LB, -0.1, H, BEI); band(Fb.M(), 0, LB, -0.1, 0.6, BEILO, 0, 0.012);
    kit.base = Fb.M(); for (const [x0, x1, y0, y1] of [[0.2, 1.4, 0.6, 1.6], [7.9, 8.6, 2.9, 3.8], [3.9, 4.6, 6.9, 7.6], [9.6, 10.2, 0.6, 2.2]]) patch(x0, x1, y0, y1, '#ccb07a', 0.014); // macchie d'umidità
    corn(Fb.M(), 0, LB);
    // --- fianco sul vicolo e fianco sul parcheggio
    kit.base = Fbw.M(); clearHoles();
    for (const x of [1.7, 4.3]) { scuri(x, 1.0, 2.6, 0.8, BR, { frame: ST, sillc: ST }); scuri(x, 5.0, 6.8, 0.8, BR, { frame: ST, sillc: ST }); } win(3.0, 7.75, 8.15, 0.6, { n: 1, glass: '#1f2326', frame: '#5a4a38', surround: ST });
    band(Fbw.M(), 0.3, LBW, -0.1, H, BEI); band(Fbw.M(), 0.3, LBW, -0.1, 0.6, BEILO, 0, 0.012); kit.base = Fbw.M(); patch(0.6, 2.3, 0.0, 1.1, '#bfa36e', 0.014); corn(Fbw.M(), 0.3, LBW);
    kit.base = Fbe.M(); clearHoles();
    scuri(1.8, 1.0, 2.6, 0.8, BR, { frame: ST, sillc: ST }); for (const x of [1.8, 5.2]) { scuri(x, 5.0, 6.8, 0.8, BR, { frame: ST, sillc: ST }); win(x, 7.75, 8.15, 0.6, { n: 1, glass: '#1f2326', frame: '#5a4a38', surround: ST }); }
    band(Fbe.M(), 0, LBE - 0.3, -0.1, H, BEI); band(Fbe.M(), 0, LBE - 0.3, -0.1, 0.6, BEILO, 0, 0.012); corn(Fbe.M(), 0, LBE - 0.3);
    kit.base = Fbe.M(); pipe(LBE - 0.4, H - 0.45, '#6a5a48');
    I0();
    // annesso basso d'intonaco bianco scrostato, col tetto a una falda
    const bdA = B.get(MC_BEIGE_A);
    if (bdA) {
      const Q = bdA.poly.map(([x, y]) => Fb.toF(x, y)), HA = 3.3; bodyF(Fb, Q, 0, HA, '#e4e0d6');
      hipRoof(kit, 'roof', '#a4583c', { M: Fbe.M(6.6, 1.2), L: 5.2, W: 2.6 }, HA, { eave: 0.35, pitch: 0.42 }); I0();
      const Fa = frame(Fb.D(12.2, -4.3), unit(Fb.D(12.2, -4.3), Fb.D(12.8, -9.0))), Fs2 = frame(Fb.D(10.3, -4.2), unit(Fb.D(10.3, -4.2), Fb.D(12.2, -4.3)));
      kit.base = Fa.M(0, 0.02); kit.box('dark', '#26292b', 1.4, 2.2, 1.1, 2.0, 0, 0.03); kit.box('matte', '#8a8478', 1.35, 2.25, 1.05, 1.1, 0, 0.08);
      for (const [x0, x1, y0, y1] of [[0.2, 1.1, 0.3, 1.6], [2.6, 4.2, 0.1, 0.9], [3.2, 4.4, 1.8, 2.9]]) kit.box('plaster', '#9c978c', x0, x1, y0, y1, 0, 0.012);
      kit.base = Fs2.M(0, 0.02); kit.box('matte', '#5a4632', 0.4, 1.3, 0, 2.1, 0, 0.04); kit.box('plaster', '#a19b8f', 1.4, 1.9, 0.6, 2.4, 0, 0.012); I0();
      bdA.h = HEIGHTS[MC_BEIGE_A]; if (bdA.collider) bdA.collider.height = bdA.h;
    }
    // --- giardinetto davanti: cordolo, rete arrugginita col cancelletto, erbacce; archetti e paracarro sul bordo strada
    { const z = 1.45, h = 1.0;
      for (const [x0, x1] of [[-0.1, DC - 0.55], [DC + 0.55, LB + 0.1]]) {
        const L = x1 - x0, g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 0.12, (uv.getY(i) * h) / 0.12);
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.wire, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }));
        m.matrixAutoUpdate = false; m.matrix.copy(Fb.M((x0 + x1) / 2, z)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.22, 0)); scene.add(m);
        kit.base = Fb.M(); for (let x = x0; x <= x1 + 0.01; x += L / Math.max(1, Math.round(L / 2.0))) kit.box('metal', '#6d5644', x - 0.025, x + 0.025, 0.2, h + 0.26, z - 0.025, z + 0.025);
        kit.box('metal', '#6d5644', x0, x1, h + 0.2, h + 0.23, z - 0.015, z + 0.015); I0(); lineCol(Fb.D(x0, z), Fb.D(x1, z), 0.06, h + 0.25);
      }
      kit.base = Fb.M(); kit.box('plaster', '#bdb7aa', -0.1, LB + 0.1, 0, 0.22, z - 0.1, z + 0.1);
      { const a = DC - 0.55, b = DC + 0.55; kit.box('metal', '#5c4a3a', a, b, 0.25, 1.15, z - 0.02, z + 0.02); for (let x = a + 0.1; x < b; x += 0.11) kit.box('metal', '#4a3a2c', x - 0.008, x + 0.008, 0.25, 1.15, z - 0.03, z + 0.03); lineCol(Fb.D(a, z), Fb.D(b, z), 0.05, 1.2); }
      I0(); weeds(Fb, 0.2, LB - 0.2, 0.15, 1.3, 26, 1.1); shrub(Fb, 8.6, 0.8, 0.45, ['#4a6e32', '#c8304a', '#5a7e3a']); shrub(Fb, 1.0, 0.9, 0.5, ['#3e5e2c', '#4e7234']);
      pavePoly(Fb, [[-0.2, 1.55], [LB + 0.2, 1.55], [LB + 0.2, 5.0], [-0.2, 5.25]], 0.035, '#5f5e5a', 'matte');
      archetto(Fb, 8.4, 4.2); archetto(Fb, 10.0, 4.2);
      kit.base = Fb.M(); { const g = new THREE.CylinderGeometry(0.13, 0.15, 0.55, 10); g.translate(1.9, 0.27, 2.6); kit.add('matte', g, '#ebe8e0'); const s = new THREE.SphereGeometry(0.13, 10, 6); s.translate(1.9, 0.55, 2.6); kit.add('matte', s, '#ebe8e0'); } I0();
    }
    // --- parcheggio in autobloccanti: aiuola d'erba col cordolo verso la casa, isola spartitraffico, cassonetti, siepe, auto
    const edge = (x) => 5.2 - 0.025 * x - mcShift(Fb.D(x, 5)[0]); // bordo di via Marconi (con l'asse spostato a nord)
    pavePoly(Fb, [[14.8, edge(14.8) - 0.15], [30.5, edge(30.5) - 0.15], [30.5, -20], [14.6, -20], [14.6, -12.6], [13.4, -8.9], [13.2, -4.0]], 0.04, '#a49d97', 'herring');
    { const a = Fb.D(13.2, -4.0), b = Fb.D(14.8, edge(14.8) - 0.15), Fc = frame(a, unit(a, b)), Lc = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.base = Fc.M(); kit.box('plaster', '#bcb8ae', 0, Lc, 0, 0.15, -0.08, 0.08); I0(); }
    kit.base = Fb.M();
    kit.box('plaster', '#bdb9b0', 17.4, 21.6, 0, 0.14, 2.25, 2.95); for (const x of [17.4, 21.6]) { const g = new THREE.CylinderGeometry(0.35, 0.35, 0.14, 14); g.translate(x, 0.07, 2.6); kit.add('plaster', g, '#bdb9b0'); } // isola
    const bin = (x, z, c, big = true) => { const w = big ? 0.65 : 0.3, d = big ? 0.5 : 0.35, h = big ? 1.15 : 1.0;
      kit.box('matte', c, x - w, x + w, 0.12, h, z - d, z + d); kit.box('matte', c, x - w - 0.03, x + w + 0.03, h, h + 0.08, z - d - 0.04, z + d + 0.04);
      for (const sx of [-w + 0.12, w - 0.12]) { const g = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10); g.rotateZ(Math.PI / 2); g.translate(x + sx, 0.1, z + d - 0.1); kit.add('dark', g, '#1e1e1e'); } };
    for (const x of [14.6, 16.0, 17.4]) bin(x, -4.7, '#3e5c3a'); for (const x of [26.2, 26.9, 27.6]) bin(x, -15.3, '#2b5fa8', false);
    col.addPolygon(Fb.W([[13.9, -5.3], [18.1, -5.3], [18.1, -4.1], [13.9, -4.1]]), 1.3);
    I0(); kit.base = Fb.M(); hedgeBox(kit, 14.6, 30.5, 0, 1.7, -21.0, -20.1, 'laurel'); I0(); lineCol(Fb.D(14.6, -20.5), Fb.D(30.5, -20.5), 0.45, 1.7);
    { const d = Fb.D(16.5, -23.5); addTree('broad', d[0], -d[1], 9.5, { w: 0.9, tint: leafTint('#6a9a48', 0.62) }); }
    // muretto con la ringhiera verso il giardino a est
    kit.base = Fb.M(); kit.box('plaster', '#cfc9bd', 30.5, 30.8, 0, 0.5, -12, edge(30.5) - 0.2); fk.railingZ(30.65, -12, edge(30.5) - 0.2, 0.5, 0.95, '#3a3a38', { step: 0.13 }); I0();
    lineCol(Fb.D(30.65, -12), Fb.D(30.65, edge(30.5) - 0.2), 0.15, 1.45);
    // lampione nero, palo della luce, armadi dei contatori, cartello della rotonda
    kit.base = Fb.M();
    { const g = new THREE.CylinderGeometry(0.06, 0.09, 7.2, 10); g.translate(13.6, 3.6, 3.4); kit.add('metal', g, '#2a2b2c'); kit.box('metal', '#2a2b2c', 13.45, 13.75, 7.1, 7.32, 3.25, 3.75); kit.box('matte', '#f2efe2', 13.5, 13.7, 7.04, 7.1, 3.35, 3.7); }
    { const g = new THREE.CylinderGeometry(0.11, 0.17, 8.5, 10); g.translate(12.3, 4.25, 4.0); kit.add('matte', g, '#a9a69e'); }
    for (const [x, w] of [[10.9, 0.45], [11.45, 0.4], [11.95, 0.42]]) { kit.box('matte', '#c2c0b8', x - w / 2, x + w / 2, 0, 1.05, 3.4, 3.75); kit.box('dark', '#4a4a48', x - 0.02, x + 0.02, 0.55, 0.65, 3.75, 3.76); }
    { kit.box('metal', '#8a8d90', 10.42, 10.48, 0, 2.8, 4.35, 4.41); kit.box('matte', '#e8e8e4', 10.0, 10.9, 1.95, 2.75, 4.42, 4.45); tp(Fb.M(), 10.45, 2.35, 4.456, 0.84, 0.74, tx.dirSign); }
    I0();
    for (const [x, z] of [[13.6, 3.4], [12.3, 4.0], [10.45, 4.38]]) { const d = Fb.D(x, z); col.addPolygon([[d[0] - 0.15, -d[1] - 0.15], [d[0] + 0.15, -d[1] - 0.15], [d[0] + 0.15, -d[1] + 0.15], [d[0] - 0.15, -d[1] + 0.15]], 3); }
    col.addPolygon(Fb.W([[10.65, 3.35], [12.2, 3.35], [12.2, 3.8], [10.65, 3.8]]), 1.1);
    // auto ferme col muso verso la siepe, una in mezzo al piazzale
    const carCols = ['#c9ccd0', '#3a3f46', '#8a2a24', '#d8d8d4', '#2b3a52'];
    for (const [i, [x, z, nx]] of [[16.6, -17.2, 0], [19.4, -17.2, 0], [24.6, -17.2, 0], [27.4, -17.3, 0], [25.5, -6.5, 1]].entries()) {
      const d = Fb.D(x, z), dir = nx ? [0.512, -0.859] : [-0.512, 0.859], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(carCols[i % carCols.length]); // muso verso la siepe o verso la strada
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4);
    }
    bdBe.h = HEIGHTS[MC_BEIGE]; if (bdBe.collider) bdBe.collider.height = bdBe.h;
  }

  // ======================================================== fioreria all'angolo verso il campanile (OSM 367675288): palazzina grigio-azzurra,
  //   vetrine a tutta altezza coi profili d'ottone piene di fiori, scritta in corsivo sul vetro, primo piano a sbalzo, tenda e scalinate di legno coi vasi
  const bdF = B.get(MC_FIORI);
  if (bdF) {
    const A = [35.4, 39.1], Ff = frame(A, unit(A, [29.1, 36])), LF = 7.02, GH = 3.3, H = 8.9, OV = 0.8; // x da est (casa gialla) a ovest, z verso via Marconi
    const GRY = '#b4bec1', GRYLO = '#a7b1b4', WT = '#f1f2ef', BRS = '#b39a5a';
    const Pw = Ff.D(LF, 0), Fw = frame(Pw, unit(Pw, Ff.D(7.84, -4.39))), LW = 4.47; // fianco ovest sulla piazzetta, x dall'angolo verso il retro
    const Pu = Ff.D(7.69, OV), Fwu = frame(Pu, unit(Pu, Ff.D(8.62, -4.25))), LWU = 5.14; // fianco ovest del primo piano a sbalzo
    bodyF(Ff, [[0.06, -0.3], [6.78, -0.3], [7.55, -4.42], [0.9, -5.46], [1.04, -5.06]], 0, GH, GRY);
    bodyF(Ff, [[0, OV - 0.3], [7.4, OV - 0.3], [8.32, -4.25], [0.9, -5.46], [1.04, -5.06], [0, 0]], GH, H, GRY);
    hipRoof(kit, 'roof', '#94583f', { M: Ff.M(4.3, -2.25), L: 8.9, W: 6.3 }, H, { eave: 0.5, pitch: 0.32 }); I0();
    const word = (M, x, y, z, rot, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx.fioreria, alphaTest: 0.4, roughness: 0.3 }));
      m.matrixAutoUpdate = false; m.matrix.copy(M).multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationZ(rot)); scene.add(m); };
    // vetrina: vetro con l'interno fiorito, montanti e traversi d'ottone, zoccolo grigio
    const shop = (M, a, b, side) => {
      kit.base = M; hole(a, b, 0.22, 3.1);
      tp(M, (a + b) / 2, 1.66, -0.18, b - a, 2.88, side ? tx.fiori2 : tx.fiori);
      const n = Math.max(1, Math.round((b - a) / 1.7));
      for (let k = 0; k <= n; k++) { const x = a + ((b - a) * k) / n; kit.box('metal', BRS, x - 0.035, x + 0.035, 0.22, 3.1, -0.15, -0.07); }
      for (const y of [0.22, 2.62, 3.03]) kit.box('metal', BRS, a, b, y, y + 0.07, -0.15, -0.07);
      kit.box('matte', '#8f989b', a, b, 0, 0.22, -0.12, 0.02);
    };
    // --- fronte su via Marconi
    kit.base = Ff.M(); clearHoles();
    { const a = 0.95, b = 1.9; hole(a, b, 0, 2.6); kit.box('matte', '#4b5052', a, b, 0.02, 2.6, -0.14, -0.1); // portoncino di ferro a griglia, citofono, lampade a globo
      for (let x = a + 0.12; x < b - 0.05; x += 0.13) kit.box('metal', '#3a3e40', x - 0.012, x + 0.012, 0.1, 2.5, -0.1, -0.08); for (const y of [0.9, 1.7]) kit.box('metal', '#3a3e40', a, b, y, y + 0.03, -0.1, -0.08);
      kit.box('metal', BRS, a - 0.04, b + 0.04, 2.6, 2.66, -0.14, -0.06); kit.box('metal', '#b9bcbe', b - 0.18, b - 0.14, 1.0, 1.15, -0.1, -0.05);
      kit.box('matte', '#6f8590', 0.2, 0.85, 0.9, 1.95, 0, 0.05); for (const y of [1.35, 1.6]) kit.box('metal', '#9aa1a4', 0.28, 0.77, y, y + 0.18, 0.05, 0.09); kit.box('dark', '#2a2c2e', 0.4, 0.65, 1.0, 1.25, 0.05, 0.07);
      for (const x of [1.15, 1.65]) { const g = new THREE.SphereGeometry(0.11, 12, 8); g.translate(x, 2.85, 0.14); kit.add('matte', g, '#f4f2ea'); kit.box('metal', '#9a9a96', x - 0.02, x + 0.02, 2.8, 2.86, 0, 0.12); } }
    shop(Ff.M(), 1.97, LF - 0.05, false);
    kit.base = Ff.M(); kit.box('metal', BRS, LF - 0.09, LF + 0.04, 0, 3.12, -0.12, 0.02); // montante d'angolo
    word(Ff.M(), 5.75, 1.7, -0.06, 1.25, 2.5, 0.8);
    band(Ff.M(), 0, LF, -0.1, GH, GRY); band(Ff.M(), 0, LF, -0.1, 0.22, '#8f989b', 0, 0.02);
    // --- fianco ovest sulla piazzetta: vetrina con la tenda e le scalinate di legno fuori
    kit.base = Fw.M(); clearHoles();
    shop(Fw.M(), 0.05, 3.75, true);
    kit.base = Fw.M(); { const a = 3.95, b = 4.35; kit.box('glass', '#3a4448', a - 0.25, b + 0.1, 0.05, 2.5, -0.12, -0.1); hole(a - 0.25, b + 0.1, 0, 2.5); }
    word(Fw.M(), 1.2, 1.7, -0.06, 1.25, 2.5, 0.8);
    band(Fw.M(), 0, LW, -0.1, GH, GRY); band(Fw.M(), 0, LW, -0.1, 0.22, '#8f989b', 0, 0.02);
    kit.base = Fw.M();
    { const a = -0.1, b = 3.9, y = 3.2, d = 1.55; const g = new THREE.BoxGeometry(b - a, 0.03, d); g.translate(0, 0, d / 2); g.rotateX(0.3); g.translate((a + b) / 2, y, 0.05); kit.add('matte', g, '#ddd2b6'); // tenda da sole
      const yv = y - d * Math.sin(0.3), zv = d * Math.cos(0.3) + 0.05; kit.box('matte', '#d4c6a4', a, b, yv - 0.24, yv, zv - 0.02, zv);
      for (let x = a + 0.2; x < b; x += 0.4) kit.box('matte', '#b8a27a', x - 0.09, x + 0.09, yv - 0.24, yv, zv, zv + 0.005);
      for (const x of [a + 0.1, b - 0.1]) { const t = new THREE.BoxGeometry(0.03, 0.03, d); t.translate(0, 0, d / 2); t.rotateX(0.3); t.translate(x, y - 0.02, 0.06); kit.add('metal', t, '#8a8a86'); } }
    // scalinate di legno coi vasi fioriti, davanti al fianco e girate sull'angolo
    const stand = (M, x0, x1, z0) => { kit.base = M;
      for (const [k, [y, dz]] of [[0.42, 0.95], [0.72, 0.6], [1.02, 0.28]].entries()) {
        kit.box('matte', '#9a7348', x0, x1, y - 0.05, y, z0, z0 + dz); kit.box('matte', '#7d5a36', x0, x1, y - 0.2, y - 0.05, z0 + dz - 0.04, z0 + dz);
        for (let x = x0 + 0.13; x < x1 - 0.08; x += 0.24) { const zz = z0 + dz - 0.15; kit.box('matte', ['#6b4a30', '#e8e4dc', '#a0583a'][(k + Math.round(x * 4)) % 3], x - 0.09, x + 0.09, y, y + 0.16, zz - 0.09, zz + 0.09);
          for (let f = 0; f < 3; f++) { const g = new THREE.IcosahedronGeometry(0.07 + r() * 0.04, 0); g.translate(x + (r() - 0.5) * 0.14, y + 0.22 + r() * 0.1, zz + (r() - 0.5) * 0.14); kit.add('leaf', g, ['#f2d230', '#e83a5a', '#f4f2ee', '#c45ad0', '#ff8a3a', '#e85a9a', '#5a8a3a', '#f2b8c8'][Math.floor(r() * 8)]); } } }
      for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, z0 + 0.9]) kit.box('matte', '#7d5a36', x - 0.03, x + 0.03, 0, 1.02, z - 0.03, z + 0.03);
      I0(); };
    stand(Fw.M(), 0.2, 1.95, 0.7); stand(Fw.M(), 2.15, 3.8, 0.7); stand(Ff.M(), 5.0, 6.8, 0.55);
    for (const [F, x0, x1, z] of [[Fw, 0.2, 3.8, 1.15], [Ff, 5.0, 6.8, 1.0]]) col.addPolygon(F.W([[x0, z - 0.5], [x1, z - 0.5], [x1, z + 0.5], [x0, z + 0.5]]), 1.1);
    { kit.base = Ff.M(); kit.box('matte', '#8c6a4c', 0.1, 0.5, 0, 0.45, 0.2, 0.6); I0(); shrub(Ff, 0.3, 0.4, 0.5, ['#4f7e36', '#5f8e40']); } // vaso col bosso accanto al portoncino
    // --- primo e secondo piano: sbalzo grigio con la sirena dell'allarme, finestre bianche con le tendine, piante ricadenti, tenda sulla finestra grande
    const Fu = { M: (x = 0, z = 0, rot = 0) => Ff.M(x, z + OV, rot) };
    kit.base = Fu.M(); clearHoles();
    for (const x of [2.4, 5.6]) { win(x, 4.4, 5.95, 1.1, { glass: '#3a454c', frame: WT, n: 2, curtain: '#f1efe8', surround: WT, sillc: WT }); win(x, 6.9, 8.2, 0.95, { glass: '#3a454c', frame: WT, n: 2, roll: 0.25, rollc: '#e8e8e4', surround: WT, sillc: WT }); }
    kit.base = Fu.M(); kit.box('matte', '#f4f4f0', 1.0, 1.32, 3.55, 3.92, 0, 0.12); kit.box('matte', '#e2702a', 1.08, 1.24, 3.6, 3.68, 0.12, 0.13); // sirena
    kit.box('matte', WT, -0.02, LF + 0.7, GH - 0.06, GH + 0.02, -0.02, 0.04); kit.box('matte', '#dfe3e3', 0, LF + 0.7, 4.2, 4.28, 0, 0.05);
    pipe(0.1, H - 0.1, '#8a8d90');
    const hang = (x, y, z) => { kit.box('matte', '#8a6248', x - 0.2, x + 0.2, y, y + 0.22, z - 0.12, z + 0.12); for (let k = 0; k < 16; k++) { const g = new THREE.IcosahedronGeometry(0.05 + r() * 0.035, 0); g.translate(x + (r() - 0.5) * 0.4, y + 0.22 - r() * 0.8, z + 0.08 + r() * 0.12); kit.add('leaf', g, k % 4 ? '#5a8a3e' : '#e8a8c0'); } };
    hang(5.6, 4.36, 0.2); hang(3.0, 4.36, 0.2);
    band(Fu.M(), 0, LF + 0.67, GH, H, GRY); kit.base = Fu.M(); kit.box('matte', '#dde1e1', -0.02, LF + 0.7, H - 0.22, H, 0, 0.2);
    kit.base = Fwu.M(); clearHoles();
    win(2.4, 4.35, 6.0, 2.6, { glass: '#3a454c', frame: WT, n: 3, curtain: '#f1efe8', surround: WT, sillc: WT }); for (const x of [1.4, 3.6]) win(x, 6.9, 8.2, 0.85, { glass: '#3a454c', frame: WT, n: 2, surround: WT, sillc: WT });
    kit.base = Fwu.M(); { const g = new THREE.BoxGeometry(3.0, 0.03, 0.9); g.translate(0, 0, 0.45); g.rotateX(0.45); g.translate(2.4, 6.25, 0.05); kit.add('matte', g, '#ddd2b6'); kit.box('matte', '#d4c6a4', 0.9, 3.9, 5.67, 5.86, 0.83, 0.86); }
    kit.box('matte', '#8a6248', 1.3, 3.5, 4.35, 4.55, 0.05, 0.3); for (let x = 1.4; x < 3.45; x += 0.15) { const g = new THREE.IcosahedronGeometry(0.1, 0); g.translate(x, 4.65, 0.18); kit.add('leaf', g, r() < 0.5 ? '#d8304a' : '#4f7a34'); }
    band(Fwu.M(), 0, LWU, GH, H, GRY); kit.base = Fwu.M(); kit.box('matte', '#dde1e1', 0, LWU, H - 0.22, H, 0, 0.2); kit.box('matte', WT, 0, LWU, GH - 0.06, GH + 0.02, -0.02, 0.04);
    I0();
    pave(Ff, -0.2, LF + 0.3, 0, 1.6, 0.05, '#77736d');
    bdF.h = HEIGHTS[MC_FIORI]; if (bdF.collider) bdF.collider.height = bdF.h;
  }

  // ======================================================== vecchio bar chiuso a est del parcheggio (OSM 367675258 + corpo basso 367675186):
  //   facciata ocra con lo zoccolo rosso e le serrande abbassate, scritta dipinta consumata dal tempo, scuri rossi, poggiolo, finestrelle del sottotetto
  const bdBar = B.get(MC_BAR);
  if (bdBar) {
    const A = [105.6, 109.9], Fr = frame(A, unit(A, [114, 116.7])), LR = 10.81, H = 8.6; // x da ovest a est, z verso via Marconi
    const OCH = '#ead19c', RED = '#b5443a', ST = '#efe3c6', SH = '#b3302a', GR = '#8e9294';
    const Frw = frame(Fr.D(-0.08, -4.83), unit(Fr.D(-0.08, -4.83), A)), LRW = 4.83; // fianco ovest sul passaggio
    const Fre = frame(Fr.D(LR, 0), unit(Fr.D(LR, 0), Fr.D(10.63, -9.79))), LRE = 9.79;
    bodyF(Fr, [[0.3, -0.3], [LR - 0.3, -0.3], [10.33, -9.79], [4.02, -9.74], [4.01, -5.12], [0.22, -4.83]], 0, H, OCH);
    hipRoof(kit, 'roof', '#9a5a44', { M: Fr.M(LR / 2, -2.45), L: LR, W: 4.9 }, H, { eave: 0.55, pitch: 0.3 }); I0();
    hipRoof(kit, 'roof', '#94573f', { M: Fr.M(7.33, -7.3), L: 6.6, W: 5.0 }, H - 0.15, { eave: 0.5, pitch: 0.3 }); I0();
    kit.base = Fr.M(); kit.box('plaster', '#d9c290', 2.4, 2.9, H + 0.4, H + 1.6, -3.2, -2.7); kit.box('roof', '#7a4a38', 2.3, 3.0, H + 1.6, H + 1.7, -3.3, -2.6); // comignolo
    { const g = new THREE.CylinderGeometry(0.02, 0.02, 2.4, 5); g.translate(8.6, H + 1.6, -3.0); kit.add('metal', g, '#8a8d90'); for (const y of [H + 2.3, H + 2.6]) kit.box('metal', '#8a8d90', 8.1, 9.1, y, y + 0.02, -3.01, -2.99); } // antenna
    // --- fronte: serrande grigie nello zoccolo rosso, scritta dipinta, scuri rossi, poggiolo al centro
    kit.base = Fr.M(); clearHoles();
    fk.roller(1.7, 3.45, 2.65, GR, { frame: '#cfc6b2' }); fk.roller(8.2, 10.15, 2.65, GR, { frame: '#cfc6b2' });
    { const a = 5.8, b = 6.85; hole(a, b, 0, 2.5); kit.box('slats', GR, a, b, 1.1, 2.5, -0.1, -0.07); kit.box('glass', '#2a2f32', a, b, 0.02, 1.1, -0.14, -0.12); kit.box('matte', '#5a5c5c', a, b, 1.06, 1.12, -0.1, -0.06); surround(a, b, 0, 2.5, '#cfc6b2', 0.08, 0.03); } // porta con la serranda a metà
    for (const x of [1.84, 4.14, 8.03, 9.99]) scuri(x, 4.35, 5.95, 0.85, SH, { frame: ST, sillc: ST });
    { const x = 6.13, yb = 4.12; scuri(x, yb, 6.15, 0.95, SH, { frame: ST }); // porta-finestra col poggiolo in ferro
      kit.box('matte', '#d9ccb0', x - 0.85, x + 0.85, yb - 0.14, yb, 0, 0.62); for (const xx of [x - 0.6, x + 0.6]) kit.prism('matte', '#d9ccb0', [[xx - 0.07, yb - 0.14], [xx + 0.07, yb - 0.14], [xx + 0.03, yb - 0.5], [xx - 0.03, yb - 0.5]], 0, 0.5);
      railing(x - 0.82, x + 0.82, yb, 0.95, 0.58, '#4a4542', { step: 0.12 }); for (const xx of [x - 0.82, x + 0.82]) kit.box('metal', '#4a4542', xx - 0.015, xx + 0.015, yb, yb + 0.95, 0, 0.58);
      for (let xx = x - 0.65; xx < x + 0.7; xx += 0.32) { const g = new THREE.TorusGeometry(0.08, 0.01, 4, 10); g.translate(xx, yb + 0.5, 0.58); kit.add('metal', g, '#4a4542'); } }
    for (const x of [1.0, 2.9, 4.8, 7.0, 8.95, 10.0]) win(x, 7.35, 7.75, 0.6, { n: 1, glass: '#25292c', frame: '#b8a682', surround: ST });
    kit.base = Fr.M(); pipe(0.15, H - 0.3, '#8c8f90'); pipe(LR - 0.15, H - 0.3, '#8c8f90'); meter(7.4, 0.9, 0.45, 0.65, '#bdb8ac'); meter(4.9, 1.1, 0.3, 0.4, '#bdb8ac');
    cable(0, LR, 6.9);
    band(Fr.M(), 0, LR, -0.1, H, OCH);
    band(Fr.M(), 0, LR, -0.1, 2.75, RED, 0, 0.012); band(Fr.M(), 0, LR, -0.1, 0.3, '#8f3630', 0, 0.02);
    kit.base = Fr.M();
    for (const x of [1.7, 3.45, 5.8, 6.85, 8.2, 10.15]) kit.box('matte', '#c45a4c', x - 0.06, x + 0.06, 0.3, 2.75, 0.012, 0.02); // filetti più chiari delle lesene dipinte
    tp(Fr.M(), LR / 2, 3.32, 0.016, LR - 0.2, 0.78, tx.barScritta); // scritta CAFFÈ VINO BIRRA LIQUORI, sbiadita
    for (const [x0, x1, y0, y1, c] of [[0, LR, 6.48, 6.6, '#ddb48e'], [0, LR, 2.95, 3.0, '#d9a48a'], [0, LR, 3.72, 3.77, '#d9a48a'], [0.0, 1.1, 2.75, 5.0, '#dcc8a0'], [3.2, 4.4, 6.0, 7.1, '#e2cfa8'], [9.2, LR, 2.9, 4.2, '#d6c094']])
      patch(x0, x1, y0, y1, c, 0.014); // cornici dipinte sbiadite, rappezzi
    kit.box('matte', '#e2cfa0', -0.05, LR + 0.05, H - 0.32, H - 0.05, 0, 0.26);
    // --- fianco ovest cieco, coi segni dell'umidità; fianco est
    kit.base = Frw.M(); clearHoles(); band(Frw.M(), 0.3, LRW, -0.1, H, OCH); kit.base = Frw.M();
    patch(0.3, LRW, 0, 1.9, '#c8bca4', 0.012); patch(0.6, 2.9, 1.9, 2.4, '#d3c6ac', 0.014); patch(1.2, 3.6, 4.5, 6.8, '#e2cfa4', 0.014); kit.box('matte', '#e2cfa0', 0.3, LRW, H - 0.32, H - 0.05, 0, 0.26);
    kit.base = Fre.M(); clearHoles();
    for (const x of [2.0, 6.5]) scuri(x, 4.35, 5.95, 0.85, SH, { frame: ST, sillc: ST }); scuri(2.0, 1.0, 2.4, 0.8, SH, { frame: ST, sillc: ST }); win(2.0, 7.35, 7.75, 0.6, { n: 1, glass: '#25292c', frame: '#b8a682', surround: ST });
    band(Fre.M(), 0, LRE - 0.2, -0.1, H, OCH); band(Fre.M(), 0, LRE - 0.2, -0.1, 0.9, '#cdb88e', 0, 0.012); kit.base = Fre.M(); kit.box('matte', '#e2cfa0', 0, LRE - 0.2, H - 0.32, H - 0.05, 0, 0.26);
    I0();
    // corpo basso dietro a ovest (OSM 367675186)
    const bdBw = B.get(MC_BAR_W);
    if (bdBw) { const Q = bdBw.poly.map(([x, y]) => Fr.toF(x, y)), HW = 6.0; bodyF(Fr, Q, 0, HW, '#e2cc9a');
      hipRoof(kit, 'roof', '#9a5c44', { M: Fr.M(1.66, -7.55), L: 4.8, W: 5.3 }, HW, { eave: 0.45, pitch: 0.32 }); I0();
      const Fq = frame(Fr.D(-0.68, -9.81), unit(Fr.D(-0.68, -9.81), Fr.D(-0.5, -4.78))); kit.base = Fq.M(0, 0.02);
      patch(0.2, 4.8, 0, 1.6, '#c4b79e', 0.012); scuri(2.5, 3.4, 4.8, 0.8, SH, { frame: ST }); I0();
      bdBw.h = HEIGHTS[MC_BAR_W]; if (bdBw.collider) bdBw.collider.height = bdBw.h; }
    // piazzale d'asfalto davanti, con gli stalli dipinti; fioriere di cemento col bosso
    pavePoly(Fr, [[-8, 0], [16, 0], [16, 9.25], [-8, 9.0]], 0.035, '#66645f', 'matte'); // fino al bordo di via Marconi
    pavePoly(Fr, [[-8, -16], [-0.9, -16], [-0.9, 0.2], [-8, 0.2]], 0.035, '#6a6863', 'matte');
    kit.base = Fr.M();
    for (let x = -7.5; x <= 1.6; x += 2.5) kit.box('matte', '#e6e5df', x - 0.05, x + 0.05, 0.036, 0.042, 0.8, 5.6); kit.box('matte', '#e6e5df', -7.5, 1.6, 0.036, 0.042, 5.55, 5.65);
    for (const [x, z] of [[7.4, 0.65]]) { kit.box('matte', '#a9a59c', x - 0.42, x + 0.42, 0, 0.6, z - 0.42, z + 0.42); kit.box('matte', '#5a4632', x - 0.36, x + 0.36, 0.6, 0.62, z - 0.36, z + 0.36); }
    { const g = new THREE.CylinderGeometry(0.32, 0.28, 0.5, 14); g.translate(10.5, 0.25, 0.55); kit.add('matte', g, '#b1aca2'); }
    I0(); shrub(Fr, 7.4, 0.65, 0.75, ['#5f8e3a', '#6e9a44']); shrub(Fr, 10.5, 0.55, 0.5, ['#4f7a34', '#5f8a3c']);
    col.addPolygon(Fr.W([[6.98, 0.23], [7.82, 0.23], [7.82, 1.07], [6.98, 1.07]]), 0.6);
    bdBar.h = HEIGHTS[MC_BAR]; if (bdBar.collider) bdBar.collider.height = bdBar.h;
  }

  // ======================================================== casa bianca anni '60 a est del bar (OSM 367675620) e il verde fino alla pizzeria (rilievo Street View 2025):
  //   piano terra rivestito di lastre chiare con tre avvolgibili di legno, poggiolo lungo tutta la facciata con la ringhiera sottile, avvolgibili rossi,
  //   ingresso di fianco con la scaletta, tetto basso a padiglione con la gronda scura; a ovest il prato incolto verso il bar,
  //   a est il parco dei cipressi con l'acero rosso, i lecci e i vecchi cancelli arrugginiti dietro la recinzione verde; banchina d'asfalto con le auto
  const bdG = B.get(MC_GRIGIA);
  if (bdG) {
    const A = [125.7, 124.5], Fg = frame(A, unit(A, [132.4, 131])), LG = 9.33, H = 6.95, PL = 0.45; // x da ovest a est, z verso via Marconi
    const UPW = '#ece7db', CLAD = '#e2dbc9', JNT = '#cbc2ad', RED = '#b4462f', WOOD = '#7b4b2c', WT = '#f1ede3', RAIL = '#6f6152', PIPE = '#8a8d90';
    const EDGE = [[-14, 6.84], [-7, 7.5], [0, 8.22], [10, 9.24], [20, 10.13], [30, 10.85], [40, 11.51]]; // bordo nord della carreggiata nella terna
    const edge = (x) => { for (let i = 1; i < EDGE.length; i++) if (x <= EDGE[i][0] || i === EDGE.length - 1) { const [x0, z0] = EDGE[i - 1], [x1, z1] = EDGE[i]; return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0); } return 0; };
    // --- volume (pianta OSM obliqua: il fianco ovest rientra verso il retro; a est il corpo scala arretrato e l'ala dietro)
    bodyF(Fg, [[0.48, -0.3], [9.03, -0.3], [8.73, -4.33], [11.31, -4.22], [11.39, -8.33], [14.22, -8.23], [14.62, -12.51], [6.75, -13.1]], 0, H, UPW);
    polyRoof(Fg, [[-0.75, 0.65], [10.0, 0.65], [9.7, -3.45], [12.25, -3.35], [12.3, -7.45], [15.1, -7.35], [15.55, -13.4], [5.95, -14.1]], H, 1.35, '#8c5a48', '#ebe6da', '#4a4440');
    kit.base = Fg.M(); kit.box('plaster', UPW, 7.75, 8.35, H + 0.6, H + 2.55, -5.0, -4.4); kit.box('matte', '#5a4e46', 7.6, 8.5, H + 2.55, H + 2.62, -5.15, -4.25); // comignolo col cappello
    for (const [a, b] of [[7.75, 7.9], [8.2, 8.35]]) kit.box('plaster', UPW, a, b, H + 2.62, H + 2.82, -5.0, -4.4); kit.box('matte', '#5a4e46', 7.65, 8.45, H + 2.82, H + 2.88, -5.1, -4.3);
    I0();

    // --- fronte: piano terra a lastre chiare con gli avvolgibili di legno, piattaforma rialzata, poggiolo, avvolgibili rossi di sopra
    kit.base = Fg.M(); clearHoles();
    const ROL = [[1.0, 2.0], [2.95, 5.35], [6.35, 7.6]];
    for (const [a, b] of ROL) { fk.roller(a, b, 3.15, WOOD, { frame: '#ece6d8' }); kit.box('matte', '#e9e3d5', a - 0.12, b + 0.12, 3.15, 3.35, 0, 0.06); kit.box('dark', '#3a2a20', a, b, 3.05, 3.15, -0.09, -0.07); } // cassonetti
    band(Fg.M(), 0, LG, -0.1, 3.95, CLAD);
    kit.base = Fg.M(); bugnato(0.35, LG - 0.35, PL, 3.95, 0.5, JNT); // giunti delle lastre
    for (const [a, b] of [[0, 0.35], [LG - 0.35, LG]]) kit.box('plaster', '#efeadf', a, b, PL, 3.95, 0, 0.05); // lesene lisce agli angoli
    kit.box('matte', '#cfc9bb', -0.25, LG + 0.7, 0, PL, 0, 1.45); kit.box('matte', '#bdb7a9', -0.25, LG + 0.7, 0, 0.2, 1.45, 1.75); // piattaforma e gradino
    kit.box('matte', '#a7a194', -0.25, LG + 0.7, 0.02, PL - 0.05, 1.451, 1.46); kit.box('matte', '#d8d2c4', -0.25, LG + 0.7, PL - 0.03, PL, 0, 1.47);
    patch(0.35, LG - 0.35, PL, PL + 0.35, '#cfc6b2', 0.05);
    // poggiolo lungo tutta la facciata: soletta con la colatura, ringhiera sottile a bacchette
    kit.box('matte', '#ddd7ca', -0.12, LG + 0.12, 3.95, 4.15, 0, 1.15); kit.box('matte', '#c9c2b3', -0.12, LG + 0.12, 3.9, 3.95, 1.0, 1.15);
    patch(0.4, 2.2, 3.55, 3.95, '#d2c9b4', 0.051); patch(6.0, 8.6, 3.6, 3.95, '#d0c7b2', 0.051);
    railing(-0.08, LG + 0.08, 4.15, 1.0, 1.08, RAIL, { step: 0.12 }); kit.box('metal', '#5f5345', -0.1, LG + 0.1, 5.1, 5.16, 1.03, 1.13);
    fk.railingZ(-0.08, 0.05, 1.08, 4.15, 1.0, RAIL, { step: 0.12 }); fk.railingZ(LG + 0.08, 0.05, 1.08, 4.15, 1.0, RAIL, { step: 0.12 });
    // primo piano: porta-finestra e due finestre con gli avvolgibili rossi abbassati
    clearHoles(); kit.base = Fg.M();
    win(1.5, 4.15, 6.3, 0.95, { roll: 1, rollc: RED, frame: WT, sill: false });
    for (const x of [4.15, 7.0]) win(x, 4.95, 6.3, 1.3, { roll: 1, rollc: RED, frame: WT, surround: '#e8e2d4', sillc: '#e4ded0' });
    for (const [x, w] of [[1.5, 0.95], [4.15, 1.3], [7.0, 1.3]]) kit.box('matte', '#e3ddcf', x - w / 2 - 0.05, x + w / 2 + 0.05, 6.3, 6.42, -0.02, 0.04); // cassonetti
    band(Fg.M(), 0, LG, 3.95, H, UPW);
    kit.base = Fg.M(); pipe(0.12, H - 0.15, PIPE, 0.1); pipe(LG - 0.15, H - 0.15, PIPE, 0.1);
    patch(0.2, LG - 0.2, H - 0.45, H - 0.05, '#ddd7ca', 0.012); patch(2.6, 3.2, 4.15, 4.9, '#e0d9cb', 0.012); patch(5.4, 5.9, 4.15, 5.0, '#e0d9cb', 0.012); // colature sotto la gronda e dai davanzali
    // cartello di divieto di sosta e palla di pietra sul prato
    { const x = 7.9, z = 2.3; const g = new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6); g.translate(x, 0.95, z); kit.add('metal', g, '#9a9d9f');
      kit.box('matte', '#f6f6f2', x - 0.17, x + 0.17, 1.6, 2.05, z + 0.03, z + 0.04); { const t = new THREE.TorusGeometry(0.13, 0.025, 4, 16); t.translate(x, 1.88, z + 0.045); kit.add('matte', t, '#c8202a'); const d = new THREE.CylinderGeometry(0.105, 0.105, 0.005, 16); d.rotateX(Math.PI / 2); d.translate(x, 1.88, z + 0.043); kit.add('matte', d, '#2a4f9a'); }
      kit.box('matte', '#f6f6f2', x - 0.15, x + 0.15, 1.62, 1.72, z + 0.041, z + 0.046);
      const s = new THREE.SphereGeometry(0.2, 12, 8); s.translate(8.5, 0.18, 2.75); kit.add('matte', s, '#eeeae2'); }

    // --- fianco est del corpo davanti: ingresso di lato con la scaletta, la ringhiera, la finestrella stretta
    const Fst = frame(Fg.D(LG, 0), unit(Fg.D(LG, 0), Fg.D(9.03, -4.03))), LST = 4.04;
    kit.base = Fst.M(); clearHoles();
    { const a = 2.45, b = 3.35; hole(a, b, 0.85, 3.0); kit.box('matte', '#6d4a32', a, b, 0.85, 3.0, -0.12, -0.08); for (let y = 1.0; y < 2.9; y += 0.32) kit.box('matte', '#5d3e2a', a + 0.05, b - 0.05, y, y + 0.02, -0.08, -0.07); // portoncino di legno
      kit.box('metal', '#b9bcbe', b - 0.14, b - 0.1, 1.85, 1.95, -0.08, -0.03); surround(a, b, 0.85, 3.0, '#ece6d8', 0.1, 0.04); }
    win(1.0, 4.6, 6.1, 0.6, { roll: 0.85, rollc: RED, frame: WT, n: 1, surround: '#e8e2d4' }); win(1.0, 1.6, 2.6, 0.55, { n: 1, glass: '#2c3236', frame: WT });
    band(Fst.M(), 0, LST, -0.1, H, UPW); band(Fst.M(), 0, LST, -0.1, 0.8, '#d6d0c2', 0, 0.012);
    kit.base = Fst.M();
    kit.box('matte', '#cfc9bb', 2.2, 3.7, 0, 0.85, 0, 1.2); // pianerottolo e gradini verso la piattaforma
    for (let k = 0; k < 3; k++) kit.box('matte', '#cbc5b7', 1.25 + k * 0.32, 2.2, 0, PL + 0.14 + k * 0.13, 0, 1.2);
    kit.box('matte', '#d8d2c4', 3.7, 3.85, 0, 1.25, 0, 1.2); { const c = '#4a4540'; for (const z of [1.15]) { kit.box('metal', c, 1.2, 3.7, 1.75, 1.79, z - 0.02, z + 0.02); for (let x = 1.25; x <= 3.7; x += 0.12) kit.box('metal', c, x - 0.01, x + 0.01, 0.85, 1.75, z - 0.01, z + 0.01); } }
    kit.box('matte', '#e0dace', 2.0, 3.8, 3.05, 3.15, 0, 1.25); // pensilina sopra la porta
    pipe(LST - 0.1, H - 0.15, PIPE, 0.1);
    I0();
    // --- corpo scala arretrato e ala dietro: avvolgibili rossi
    const fac = (P0, P1, fill) => { const a = Fg.D(...P0), b = Fg.D(...P1), F = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = F.M(); clearHoles(); fill(L); band(F.M(), 0, L, -0.1, H, UPW); band(F.M(), 0, L, -0.1, 0.8, '#d6d0c2', 0, 0.012); kit.base = F.M(); return F; };
    fac([9.03, -4.03], [11.61, -3.92], (L) => { win(L / 2, 1.15, 2.45, 0.8, { roll: 0.7, rollc: RED, frame: WT, surround: '#e8e2d4' }); win(L / 2, 4.7, 6.0, 0.8, { roll: 1, rollc: RED, frame: WT, surround: '#e8e2d4' }); });
    fac([11.61, -3.92], [11.69, -8.03], (L) => { win(L / 2, 4.6, 5.9, 0.7, { roll: 0.5, rollc: RED, frame: WT }); });
    fac([11.69, -8.03], [14.52, -7.93], (L) => { win(L / 2, 1.2, 2.5, 0.9, { roll: 1, rollc: RED, frame: WT }); win(L / 2, 4.6, 5.9, 0.9, { roll: 0.6, rollc: RED, frame: WT }); });
    fac([14.52, -7.93], [14.94, -12.81], (L) => { win(L * 0.35, 4.6, 5.9, 0.9, { roll: 1, rollc: RED, frame: WT }); win(L * 0.7, 1.2, 2.5, 0.9, { roll: 1, rollc: RED, frame: WT }); kit.box('dark', '#2a2a2a', L - 0.4, L - 0.25, 2.8, 3.1, 0, 0.1); });
    I0();
    // --- fianco ovest lungo il prato: striscia di vetrocemento della scala, finestrella, bocca di lupo, zoccolo scurito dall'umido
    const Fgw = frame(Fg.D(6.3, -13.53), unit(Fg.D(6.3, -13.53), A)), LGW = 14.93;
    kit.base = Fgw.M(); clearHoles();
    { const a = 7.4, b = 7.85, y0 = 2.4, y1 = 6.2; hole(a, b, y0, y1); kit.box('glass', '#d6e2e2', a, b, y0, y1, -0.1, -0.08);
      for (let x = a; x <= b + 0.01; x += (b - a) / 2) kit.box('matte', '#c9ccc8', x - 0.015, x + 0.015, y0, y1, -0.08, -0.05); for (let y = y0; y <= y1 + 0.01; y += 0.2) kit.box('matte', '#c9ccc8', a, b, y - 0.015, y + 0.015, -0.08, -0.05); surround(a, b, y0, y1, WT, 0.08); }
    win(5.4, 5.55, 6.2, 0.6, { roll: 1, rollc: RED, frame: WT, n: 1 }); win(3.2, 0.55, 0.95, 0.7, { n: 1, glass: '#22272a', frame: '#bdb7aa', sill: false });
    win(11.6, 1.2, 2.5, 0.8, { roll: 1, rollc: WOOD, frame: WT, surround: '#e8e2d4' });
    band(Fgw.M(), 0, LGW, -0.1, H, UPW);
    kit.base = Fgw.M(); patch(0, LGW, 0, 1.05, '#aaa498', 0.012); patch(1.0, 6.0, 1.05, 1.5, '#c9c3b5', 0.012); patch(9.0, 13.5, 1.05, 1.35, '#c4beb0', 0.012); patch(0, 4.0, 0, 0.35, '#7d8462', 0.014); // umido e muschio
    patch(6.5, 9.0, H - 0.6, H - 0.05, '#d6d0c3', 0.012); pipe(0.25, H - 0.15, PIPE, 0.1);
    I0();
    shrub(Fgw, 13.6, 0.5, 0.75, ['#4f7a34', '#5f8a3c', '#6b8f44']); shrub(Fgw, 12.4, 0.4, 0.55, ['#4a6e30', '#5a7e3a']);

    // --- verde davanti alla casa e passo carraio a due corsie di cemento verso il retro
    kit.base = Fg.M();
    for (const [a, b] of [[10.05, 10.5], [11.15, 11.6]]) { const z1 = edge((a + b) / 2) - 2.35; kit.box('matte', '#b8b3a8', a, b, 0, 0.06, -3.7, z1); for (let z = -3.4; z < z1; z += 1.9) kit.box('matte', '#a9a497', a, b, 0.061, 0.064, z, z + 0.03); }
    I0();
    shrub(Fg, -0.55, 1.3, 0.7, ['#5a7f3a', '#6c8f44', '#c8607a']); shrub(Fg, 0.4, 2.4, 0.45, ['#4f7a34', '#5f8a3c']); // rosaio e bossi all'angolo
    // --- banchina d'asfalto lungo la strada, dal bar alla pizzeria, con le auto in sosta
    { const xs = [-1.6, 0, 10, 20, 30, 39.6], P = [...xs.map((x) => [x, edge(x) + 0.05]), ...xs.slice().reverse().map((x) => [x, edge(x) - 2.4])]; pavePoly(Fg, P, 0.03, '#615f5a', 'matte'); }
    for (const [x, c] of [[1.2, '#b9bcbe'], [5.6, '#9b9890'], [22.5, '#c3c6c8'], [27.6, '#1d2024'], [37.0, '#15171a']]) {
      const z = edge(x) - 1.15, d = Fg.D(x, z), dir = [-0.737, -0.676], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(c);
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); }

    // --- prato incolto fra il bar e la casa: rete bassa verso il giardino, rovi e arbusti lungo il bar, tettoia in fondo, palo della luce
    { const x = -1.6, z0 = -9.0, z1 = edge(-1.6) - 2.6, a = Fg.D(x, z1), b = Fg.D(x, z0), Fr2 = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = 1.0; // rete verde su paletti
      const g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 0.1, uv.getY(i) * h / 0.1);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.wireG, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 })); m.matrixAutoUpdate = false; m.matrix.copy(Fr2.M(L / 2, 0)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.05, 0)); scene.add(m);
      kit.base = Fr2.M(); for (let xx = 0; xx <= L + 0.01; xx += L / Math.round(L / 2.2)) { const p = new THREE.CylinderGeometry(0.025, 0.025, h + 0.15, 6); p.translate(xx, (h + 0.15) / 2, 0); kit.add('metal', p, '#3f5a44'); }
      kit.box('metal', '#3f5a44', 0, L, h + 0.02, h + 0.05, -0.012, 0.012); I0(); lineCol(a, b, 0.06, h + 0.1); }
    // prato rasato fino alla strada; lungo il bar la siepe incolta coi rampicanti, in fondo rovi e sambuchi
    kit.base = Fg.M(); hedgeBox(kit, -13.55, -12.7, 0, 1.4, -11.6, 3.4, 'laurel'); hedgeBox(kit, -12.5, -2.2, 0, 2.4, -13.4, -11.9, 'laurel'); I0();
    lineCol(Fg.D(-13.1, -11.6), Fg.D(-13.1, 3.4), 0.45, 1.4); lineCol(Fg.D(-12.5, -12.6), Fg.D(-2.2, -12.6), 0.75, 2.4);
    kit.base = Fg.M(); hedgeBox(kit, -2.3, -1.75, 0, 0.85, -8.8, edge(-2) - 2.8, 'laurel'); I0(); // siepe bassa lungo la rete
    for (const [x, z, s] of [[-11.6, -10.9, 0.9], [-8.5, -11.4, 0.8], [-3.0, -11.0, 0.7]]) shrub(Fg, x, z, s, ['#4f7232', '#5d8238', '#47662c']); // rovi e sambuchi
    for (const [x, z, h, c] of [[-10.2, -12.4, 5.5, '#4e7434'], [-5.0, -12.8, 4.2, '#5a7e38']]) { const d = Fg.D(x, z); addTree('broad', d[0], -d[1], h, { w: 0.45, tint: leafTint(c, 0.42) }); }
    { kit.base = Fg.M(); const x0 = -8.6, x1 = -4.4, z0 = -14.4, z1 = -12.2; for (const [x, z] of [[x0, z1], [x1, z1], [x0, z0], [x1, z0]]) kit.box('matte', '#6b5a48', x - 0.07, x + 0.07, 0, z === z1 ? 2.3 : 2.0, z - 0.07, z + 0.07); // tettoia di lamiera
      const g = new THREE.BoxGeometry(x1 - x0 + 0.5, 0.04, z1 - z0 + 0.5); g.rotateX(-0.13); g.translate((x0 + x1) / 2, 2.18, (z0 + z1) / 2); kit.add('metal', g, '#8e8a82');
      for (let x = x0 - 0.2; x < x1 + 0.25; x += 0.25) { const c = new THREE.BoxGeometry(0.04, 0.02, z1 - z0 + 0.5); c.rotateX(-0.13); c.translate(x, 2.215, (z0 + z1) / 2); kit.add('metal', c, '#7e7a72'); }
      kit.box('matte', '#8a6a4a', x0, x1, 0, 0.9, z0 - 0.02, z0 + 0.05); kit.box('matte', '#6d5640', x0 + 0.3, x0 + 1.5, 0, 0.6, z0 + 0.2, z0 + 1.0); I0(); col.addPolygon(Fg.W([[x0, z0], [x1, z0], [x1, z0 + 0.2], [x0, z0 + 0.2]]), 2.0); }

    // --- parco dei cipressi a est: recinzione verde a bacchette con due vecchi cancelli arrugginiti, siepi, acero rosso, cipressi, lecci
    const zf = (x) => edge(x) - 2.55, PX0 = 12.4, PX1 = 39.2, GATES = [[24.6, 3.0], [33.4, 3.2]];
    { let x = PX0; const runs = []; for (const [gc, gw] of GATES) { runs.push([x, gc - gw / 2 - 0.25]); x = gc + gw / 2 + 0.25; } runs.push([x, PX1]);
      for (const [x0, x1] of runs) { const a = Fg.D(x0, zf(x0)), b = Fg.D(x1, zf(x1)), Fp = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        kit.base = Fp.M(); kit.box('matte', '#a9a59b', 0, L, 0, 0.22, -0.1, 0.1); railing(0, L, 0.22, 1.35, 0, '#3d5a46', { step: 0.13 }); weeds(Fp, 0.2, L - 0.2, -0.5, -0.12, Math.round(L * 1.3), 0.4); kit.base = Fp.M();
        for (let xx = 0; xx <= L + 0.01; xx += L / Math.max(1, Math.round(L / 2.4))) kit.box('metal', '#34503e', xx - 0.035, xx + 0.035, 0.22, 1.62, -0.035, 0.035);
        I0(); lineCol(a, b, 0.1, 1.6); }
      for (const [gc, gw] of GATES) { const a = Fg.D(gc - gw / 2, zf(gc)), b = Fg.D(gc + gw / 2, zf(gc)), Fq = frame(a, unit(a, b)); kit.base = Fq.M();
        for (const x of [-0.25, gw + 0.25]) { kit.box('plaster', '#9d978a', x - 0.25, x + 0.25, 0, 2.15, -0.25, 0.25); kit.box('matte', '#8f897c', x - 0.3, x + 0.3, 2.15, 2.27, -0.3, 0.3); kit.box('plaster', '#8c877a', x - 0.25, x + 0.25, 0, 0.7, -0.252, 0.252); kit.box('plaster', '#9a9588', x - 0.12, x + 0.05, 0.7, 2.1, 0.25, 0.256); kit.box('plaster', '#7d8462', x - 0.25, x + 0.25, 0, 0.25, -0.254, 0.254); } // pilastri scrostati, muschio al piede
        const RU = ['#7a4a30', '#6b3f2a', '#85543a'];
        for (const [s, x0, x1] of [[0, 0.02, gw / 2 - 0.02], [1, gw / 2 + 0.02, gw - 0.02]]) { const c = RU[s];
          for (const y of [0.15, 1.0, 1.75]) kit.box('metal', c, x0, x1, y, y + 0.05, -0.025, 0.025); for (const x of [x0, x1]) kit.box('metal', c, x - 0.03, x + 0.03, 0.1, 1.85, -0.03, 0.03);
          for (let x = x0 + 0.11; x < x1 - 0.05; x += 0.11) { const top = 1.8 + 0.25 * Math.sin((Math.PI * (s ? x - gw / 2 : x)) / (gw / 2)); kit.box('metal', c, x - 0.012, x + 0.012, 0.15, top, -0.012, 0.012); const g = new THREE.ConeGeometry(0.03, 0.09, 4); g.translate(x, top + 0.04, 0); kit.add('metal', g, c); }
          const arc = new THREE.TorusGeometry(gw / 4, 0.02, 4, 18, Math.PI); arc.scale(1, 0.25 / (gw / 4) * 1.0, 1); arc.translate((x0 + x1) / 2, 1.8, 0); kit.add('metal', arc, c);
          for (const x of [x0 + 0.35, x1 - 0.35]) { const t = new THREE.TorusGeometry(0.12, 0.014, 4, 12); t.translate(x, 1.38, 0); kit.add('metal', t, c); } }
        kit.box('metal', '#5a3a28', gw / 2 - 0.05, gw / 2 + 0.05, 0.9, 1.05, -0.05, 0.05); // catenaccio
        I0(); lineCol(a, b, 0.1, 2.0); weeds(Fq, 0.1, gw - 0.1, -1.2, -0.1, 14, 0.5); }
    }
    // siepi e macchie di lauro e ligustro dietro la recinzione, a tratti
    for (const [x0, x1, h] of [[12.8, 16.0, 1.9], [17.2, 22.6, 2.6], [26.6, 31.4, 3.4], [35.4, 38.9, 3.6]]) { kit.base = Fg.M(); const z = zf((x0 + x1) / 2) - 0.75; hedgeBox(kit, x0, x1, 0, h, z - 0.6, z + 0.55, 'laurel'); I0(); lineCol(Fg.D(x0, z), Fg.D(x1, z), 0.55, h); }
    for (const [x, z, s] of [[23.0, 6.6, 1.2], [31.9, 7.0, 1.3], [35.0, 7.2, 1.1], [19.8, 3.0, 1.4], [28.6, 2.0, 1.6], [37.6, 4.0, 1.5], [15.0, 2.2, 1.0]]) shrub(Fg, x, z, s, ['#3f6a2c', '#4b7834', '#58853a']);
    const cyp = (x, z, h) => { kit.base = Fg.M(); const R = 0.85 + r() * 0.35, N = Math.round(h / 0.5), C = ['#26381f', '#2d4325', '#33492a', '#22331c'];
      const t0 = new THREE.CylinderGeometry(0.1, 0.16, h * 0.35, 6); t0.translate(x, h * 0.175, z); kit.add('matte', t0, '#4a3c30');
      for (let k = 0; k < N; k++) { const t = k / (N - 1), y = h * (0.14 + 0.82 * t), rr = R * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.88 * t)), 0.8) * (t > 0.7 ? 1 - (t - 0.7) * 1.6 : 1);
        for (let j = 0; j < 3; j++) { const a = (j * 2.1) + r(), g = new THREE.IcosahedronGeometry(Math.max(0.15, rr * (0.55 + r() * 0.2)), 0); g.scale(1, 1.6, 1); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr * 0.42, y + (r() - 0.5) * 0.3, z + Math.sin(a) * rr * 0.42); kit.add('leaf', g, C[(k + j) % 4]); } }
      I0(); col.addPolygon(Fg.W([[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]]), 3); };
    const tree = (sp, x, z, h, w, c, l = 0.6) => { const d = Fg.D(x, z); addTree(sp, d[0], -d[1], h, { w, tint: leafTint(c, l) }); col.addPolygon(Fg.W([[x - 0.25, z - 0.25], [x + 0.25, z - 0.25], [x + 0.25, z + 0.25], [x - 0.25, z + 0.25]]), 3); };
    { const x = 14.3, z = 5.5; kit.base = Fg.M(); // acero giapponese dalle foglie arancio e gialle, accanto al passo carraio
      const tr = new THREE.CylinderGeometry(0.09, 0.14, 1.6, 7); tr.translate(x, 0.8, z); kit.add('matte', tr, '#4a3a2c');
      for (const [dx, dz, h] of [[-0.9, 0.3, 2.6], [0.8, -0.4, 2.8], [0.1, 0.9, 2.5], [-0.2, -0.8, 3.0]]) { const g = new THREE.CylinderGeometry(0.03, 0.06, Math.hypot(dx, h - 1.4, dz), 5); g.translate(0, Math.hypot(dx, h - 1.4, dz) / 2, 0); g.rotateX(Math.PI / 2); g.lookAt(new THREE.Vector3(dx, h - 1.4, dz)); g.translate(x, 1.4, z); kit.add('matte', g, '#4a3a2c'); }
      const C = ['#c9792e', '#c99238', '#b0532c', '#d4a74a', '#9c5a2c', '#7a8a3a', '#b8682e'];
      for (let k = 0; k < 90; k++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 2.0, y = 2.0 + r() * 2.3 - rr * 0.3, g = new THREE.IcosahedronGeometry(0.2 + r() * 0.2, 0); g.scale(1, 0.75, 1); g.rotateY(r() * 3); g.translate(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr * 0.85); kit.add('leaf', g, C[k % C.length]); }
      I0(); col.addPolygon(Fg.W([[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]]), 2.5); }
    for (const [x, z, h] of [[14.6, 2.8, 16.5], [15.7, 4.6, 15.0], [16.9, 1.2, 17.5], [19.0, 5.6, 16.0], [20.4, 3.4, 18.0], [21.5, 6.4, 14.5], [23.0, 2.0, 17.0], [26.2, 5.8, 15.5], [27.6, 7.3, 13.5], [30.2, 6.6, 16.0], [36.0, 1.5, 15.0], [18.0, -4.0, 14.0], [24.5, -6.0, 15.0]])
      cyp(x, z, h); // cipressi: colonne strette, fitte e scure
    for (const [x, z, h, w] of [[17.6, -1.6, 13.5, 1.5], [33.6, 2.6, 13.0, 1.6], [29.0, -3.5, 14.0, 1.7], [38.0, -2.0, 11.0, 1.3]]) tree('broad', x, z, h, w, '#2a4222', 0.34); // lecci e querce, chioma scura
    tree('magnolia', 22.0, -2.5, 10.0, 1.1, '#355a2c', 0.4);
    kit.base = Fg.M(); fk.railingZ(12.25, -10.0, zf(12.4) - 0.05, 0.22, 1.35, '#3d5a46', { step: 0.13 }); kit.box('matte', '#a9a59b', 12.15, 12.35, 0, 0.22, -10.0, zf(12.4)); I0(); lineCol(Fg.D(12.25, -10.0), Fg.D(12.25, zf(12.4)), 0.1, 1.6); // recinzione lungo il passo carraio

    // --- pali della luce in cemento e fili lungo il lato nord, con l'allaccio alla casa
    const poles = [[-14.4, edge(-14.4) - 3.6], [21.2, zf(21.2) - 0.45], [40.0, edge(40.0) - 2.6]]; // allo spigolo del bar, dietro la recinzione del parco, all'angolo della pizzeria
    for (const [x, z] of poles) { kit.base = Fg.M(); const g = new THREE.CylinderGeometry(0.06, 0.1, 8.2, 8); g.translate(x, 4.1, z); kit.add('matte', g, '#a3a097');
      kit.box('metal', '#5a5c5c', x - 0.5, x + 0.5, 7.55, 7.6, z - 0.04, z + 0.04); for (const xx of [x - 0.42, x + 0.42]) { const c = new THREE.CylinderGeometry(0.035, 0.05, 0.12, 6); c.translate(xx, 7.67, z); kit.add('matte', c, '#e9e6dc'); } I0();
      const d = Fg.D(x, z); col.addPolygon(boxPolyRot(d[0], -d[1], 0.17, 0.17, 0), 8); }
    kit.base = Fg.M();
    const span = (p0, p1, sag, r = 0.011) => { const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), m = a.clone().lerp(b, 0.5); m.y -= sag; kit.add('dark', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 12, r, 4), '#1c1c1c'); };
    for (let i = 1; i < poles.length; i++) for (const dx of [-0.42, 0.42]) span([poles[i - 1][0] + dx, 7.72, poles[i - 1][1]], [poles[i][0] + dx, 7.72, poles[i][1]], 0.55);
    span([poles[0][0] - 0.42, 7.72, poles[0][1]], [-30, 7.5, poles[0][1] - 1.6], 0.6); span([poles[2][0] + 0.42, 7.72, poles[2][1]], [46, 7.5, poles[2][1] + 0.6], 0.5);
    span([poles[0][0] + 0.42, 7.72, poles[0][1]], [0.4, 6.4, -0.6], 0.45, 0.009); // allaccio alla casa
    I0();

    bdG.h = HEIGHTS[MC_GRIGIA]; if (bdG.collider) bdG.collider.height = bdG.h;
  }

  // ======================================================== tre palazzine grigie di fronte al vecchio bar (lato sud, OSM 367670968 + 367673400, 367675720, 367675410, retro 367669890):
  //   blocco est a due piani col tetto a padiglione, blocco centrale a tre piani col timpano e le nicchie incassate, blocco ovest col poggiolo bombato
  //   sopra l'ingresso e il portico sui pilastri rosso scuro; scuri bordeaux, gronde con l'intradosso bianco; a ovest la vecchia cabina elettrica a torre
  const sIds = [MC_SUD_EE, MC_SUD_E, MC_SUD_M, MC_SUD_W, MC_SUD_R], sB = sIds.map((id) => B.get(id));
  if (sB.every(Boolean)) {
    const A = [122.9, 91], Fs = frame(A, unit(A, [105.5, 79])); // x da est (giardino dell'ottica) a ovest, z verso via Marconi
    const GW = '#d8d6d0', SH = '#7c2531', WT = '#f0efea', FAS = '#3b3d3f', SOF = '#e8e6e0', ROOF = '#8a5646', PIL = '#6b2a2c', PB = '#5b4636';
    const HE = 6.6, HM = 9.4, HW = 8.2, LE = 12.44;
    // --- volumi (pelle di 0.3 sulle facciate; il blocco centrale ha le due colonne di nicchie scavate nel corpo)
    bodyF(Fs, [[0.3, -0.3], [8.3, -0.3], [8.3, -11.48], [5.25, -11.41]], 0, HE, GW);
    bodyF(Fs, [[8.3, -1.0], [9.4, -1.0], [9.4, -0.3], [13.65, -0.3], [13.65, -1.0], [14.75, -1.0], [14.75, -0.3], [16.03, -0.3], [16.03, -11.2], [8.3, -11.48]], 0, HM, GW);
    bodyF(Fs, [[16.03, -0.3], [17.5, -0.3], [17.5, -2.3], [20.84, -2.3], [20.62, -9.38], [19.51, -9.26], [19.41, -10.18], [16.44, -9.92]], 0, 2.75, GW);
    bodyF(Fs, [[16.03, -0.3], [20.84, -0.3], [20.62, -9.38], [19.51, -9.26], [19.41, -10.18], [16.44, -9.92]], 2.75, HW, GW);
    bodyF(Fs, [[19.41, -10.18], [16.44, -9.92], [16.23, -5.21], [14.15, -5.19], [14.07, -9.13], [12.43, -9.04], [12.83, -13.5], [19.39, -13.84]], 0, 6.8, '#d2d0ca');
    // --- coperture: padiglione basso a est, timpano sul blocco centrale, padiglione a ovest; intradossi bianchi e frontalini grigio scuro
    polyRoof(Fs, [[-0.6, 0.6], [8.0, 0.6], [8.0, -12.1], [4.45, -12.02]], HE, 1.45, ROOF, SOF, FAS);
    hipRoof(kit, 'roof', ROOF, { M: Fs.M(12.17, -5.74), L: 7.73, W: 11.48 }, HM, { eave: 0.55, pitch: 0.36, gable: true, gableMat: 'plaster', gableColor: GW }); I0();
    hipRoof(kit, 'roof', '#87533f', { M: Fs.M(18.55, -4.95, Math.PI / 2), L: 9.9, W: 5.1 }, HW, { eave: 0.6, pitch: 0.4 }); I0();
    polyRoof(Fs, [[12.0, -9.1], [16.0, -10.3], [19.9, -10.6], [19.9, -14.3], [12.4, -14.0]], 6.8, 1.1, ROOF, SOF, FAS);
    { kit.base = Fs.M(); const eM = HM - 0.55 * 0.36, eW = HW - 0.6 * 0.4;
      kit.box('matte', SOF, 7.75, 16.58, eM - 0.06, eM, 0, 0.55); kit.box('metal', FAS, 7.75, 16.58, eM - 0.24, eM + 0.04, 0.55, 0.62); // gronda davanti del blocco centrale
      kit.box('matte', SOF, 16.03, 21.74, eW - 0.06, eW, 0, 0.6); kit.box('metal', FAS, 16.03, 21.74, eW - 0.24, eW + 0.04, 0.6, 0.67);
      for (const x of [7.75, 16.58]) { const s = Math.hypot(5.74 + 0.55, 6.29 * 0.36); for (const sg of [-1, 1]) { const g = new THREE.BoxGeometry(0.07, 0.22, s); g.rotateX(sg * Math.atan(0.36)); g.translate(x, eM + (6.29 * 0.36) / 2 - 0.02, -5.74 + (sg * 6.29) / 2); kit.add('metal', g, FAS); } } // frontalini sui timpani
      kit.box('plaster', GW, 8.55, 9.15, HM + 0.6, HM + 2.3, -6.6, -6.0); kit.box('matte', '#4a4c4e', 8.45, 9.25, HM + 2.3, HM + 2.4, -6.7, -5.9); // comignolo
      { const g = new THREE.CylinderGeometry(0.08, 0.08, 3.4, 8); g.translate(7.6, HE + 1.6, -2.3); kit.add('metal', g, '#55585a'); const c = new THREE.ConeGeometry(0.16, 0.16, 8); c.translate(7.6, HE + 3.4, -2.3); kit.add('metal', c, '#55585a'); } // canna fumaria d'acciaio
      { const g = new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5); g.translate(13.0, HM + 2.2, -5.7); kit.add('metal', g, '#8a8d90'); for (const y of [HM + 2.6, HM + 2.9]) kit.box('metal', '#8a8d90', 12.5, 13.5, y, y + 0.02, -5.71, -5.69); } } // antenna
    I0();

    // --- aiuti di facciata
    const grille = (x, w = 0.55) => { kit.box('dark', '#2b2c2c', x - w / 2, x + w / 2, 0.1, 0.36, -0.02, 0.006); // bocca di lupo della cantina
      for (let xx = x - w / 2 + 0.06; xx < x + w / 2 - 0.03; xx += 0.07) kit.box('metal', '#77797a', xx - 0.01, xx + 0.01, 0.1, 0.36, 0.006, 0.02);
      kit.box('metal', '#77797a', x - w / 2 - 0.03, x + w / 2 + 0.03, 0.08, 0.1, -0.02, 0.025); kit.box('metal', '#77797a', x - w / 2 - 0.03, x + w / 2 + 0.03, 0.36, 0.38, -0.02, 0.025); };
    const openSh = (x, y0, y1, w) => { for (const s of [-1, 1]) { const a = s < 0 ? x - w / 2 - w / 2 - 0.02 : x + w / 2 + 0.02; kit.box('slats', SH, a, a + w / 2, y0 + 0.02, y1 - 0.02, 0.0, 0.05); } };
    const niche = (x, y0, y1, w = 1.1) => { const a = x - w / 2, b = x + w / 2; hole(a, b, y0, y1); // finestra in fondo a una nicchia profonda, con lo split
      kit.box('plaster', '#ecebe6', a, b, y0 - 0.1, y0, -1.0, 0.04); kit.box('plaster', '#ecebe6', a, b, y1, y1 + 0.1, -1.0, -0.3);
      kit.box('plaster', '#ecebe6', a, b, y0, y1, -1.0, -0.97); kit.box('plaster', '#ecebe6', a, a + 0.02, y0, y1, -1.0, -0.3); kit.box('plaster', '#ecebe6', b - 0.02, b, y0, y1, -1.0, -0.3);
      const base = kit.base; kit.base = base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.95)); scuri(x - 0.12, y0 + 0.02, y1 - 0.12, 0.72, SH, { frame: WT, sillc: WT }); fk.holes().pop(); kit.base = base;
      kit.box('matte', '#e6e6e2', b - 0.3, b - 0.06, y0 + 0.05, y0 + 0.8, -0.75, -0.48); kit.box('dark', '#5a5c5e', b - 0.28, b - 0.08, y0 + 0.15, y0 + 0.7, -0.48, -0.475);
      kit.box('matte', WT, a - 0.06, b + 0.06, y0 - 0.06, y0, 0, 0.1); };
    const barred = (x, y0, y1, w) => { win(x, y0, y1, w, { n: 1, glass: '#23282b', frame: WT, surround: WT, sillc: WT }); // finestrella del sottotetto con l'inferriata
      for (let k = 1; k < 5; k++) kit.box('metal', '#3c3d3d', x - w / 2 + (w * k) / 5 - 0.012, x - w / 2 + (w * k) / 5 + 0.012, y0, y1, -0.02, 0.0); kit.box('metal', '#3c3d3d', x - w / 2, x + w / 2, (y0 + y1) / 2 - 0.012, (y0 + y1) / 2 + 0.012, -0.02, 0.0); };
    const S = (x, y0, y1, w = 0.95) => scuri(x, y0, y1, w, SH, { frame: WT, sillc: WT });
    // poggiolo bombato: angoli tondi in pianta, pancia in fuori in sezione, ricciolini sul davanti
    const bombe = (a, b, y0, dep, h, c) => {
      const rc = 0.3, P = [[a, 0.04]];
      for (let k = 0; k <= 6; k++) { const t = Math.PI - ((k / 6) * Math.PI) / 2; P.push([a + rc + rc * Math.cos(t), dep - rc + rc * Math.sin(t)]); }
      for (let k = 0; k <= 6; k++) { const t = Math.PI / 2 - ((k / 6) * Math.PI) / 2; P.push([b - rc + rc * Math.cos(t), dep - rc + rc * Math.sin(t)]); }
      P.push([b, 0.04]);
      const cur = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(cur.getLength() / 0.12);
      const pts = cur.getSpacedPoints(n), nor = pts.map((p, i) => { const t = cur.getTangentAt(i / n); return new THREE.Vector3(t.z, 0, -t.x).normalize(); });
      if (nor[Math.floor(n / 2)].z < 0) for (const v of nor) v.negate();
      const prof = [[0.04, 0.0], [0.22, 0.15], [0.45, 0.14], [0.72, 0.05], [1.0, 0.0]];
      const at = (i, f, o) => new THREE.Vector3(pts[i].x + nor[i].x * o, y0 + h * f, pts[i].z + nor[i].z * o);
      for (let i = 1; i < n; i++) kit.add('metal', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof.map(([f, o]) => at(i, f, o))), 8, 0.011, 4), c);
      for (const [f, o, rr] of [[1.0, 0.0, 0.024], [0.22, 0.15, 0.014], [0.04, 0.0, 0.016], [0.6, 0.11, 0.01]]) kit.add('metal', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((_, i) => at(i, f, o))), n * 2, rr, 5), c);
      for (let i = 4; i < n - 3; i += 3) { if (Math.abs(nor[i].z) < 0.9) continue; const g = new THREE.TorusGeometry(0.055, 0.009, 4, 12); g.translate(pts[i].x + 0.06, y0 + h * 0.8, pts[i].z + 0.07); kit.add('metal', g, c); }
      kit.base = Fs.M().multiply(fk.VERT); kit.prism('matte', '#e9e7e1', [[a, 0], ...P.slice(1, -1), [b, 0]].map(([x, z]) => [x, -z]), y0 - 0.16, y0); kit.base = Fs.M();
    };

    // --- fronte su via Marconi
    kit.base = Fs.M(); clearHoles();
    for (const x of [2.4, 4.4, 6.3]) { S(x, 0.85, 2.95, 1.0); grille(x); } // blocco est: finestre alte al piano terra, scuri chiusi
    S(2.4, 4.05, 5.65, 1.0); S(4.4, 4.05, 5.65, 1.0);
    win(6.3, 4.05, 5.65, 0.95, { glass: '#3a4246', frame: WT, n: 2, curtain: '#f3f2ee', surround: WT, sillc: WT }); openSh(6.3, 4.05, 5.65, 0.95);
    niche(8.85, 0.85, 2.35); niche(8.85, 3.85, 5.35); niche(14.2, 0.85, 2.35); niche(14.2, 3.85, 5.35); // blocco centrale
    for (const x of [10.45, 12.35]) { S(x, 0.85, 2.35); S(x, 3.85, 5.35); grille(x); }
    for (const x of [8.85, 10.45, 12.35, 14.2]) S(x, 6.85, 8.05, 0.85);
    // blocco ovest: porta-finestra col poggiolo bombato, due finestre, finestrelle con l'inferriata nel sottotetto
    win(17.1, 3.3, 5.6, 0.95, { glass: '#3a4246', frame: WT, n: 2, curtain: '#f4f3ef', surround: WT, sill: false }); openSh(17.1, 3.3, 5.6, 0.95);
    S(18.75, 3.95, 5.45, 0.9); S(20.25, 3.95, 5.45, 1.0);
    barred(18.75, 6.75, 7.3, 0.7); barred(20.25, 6.75, 7.3, 0.7);
    // ingresso: casellari postali, citofono, portoncino a vetri d'alluminio
    { const a = 16.62, b = 17.42; hole(a, b, 0, 2.4); kit.box('glass', '#55626a', a, b, 0.02, 2.4, -0.16, -0.14);
      for (const x of [a, b - 0.06]) kit.box('metal', '#a9adaf', x, x + 0.06, 0, 2.4, -0.2, -0.12); kit.box('metal', '#a9adaf', a, b, 2.34, 2.4, -0.2, -0.12); kit.box('metal', '#a9adaf', a, b, 0, 0.12, -0.2, -0.12);
      kit.box('metal', '#a9adaf', a + 0.06, b - 0.06, 1.0, 1.05, -0.2, -0.13); kit.box('metal', '#8a8d8f', b - 0.16, b - 0.12, 0.9, 1.25, -0.14, -0.08);
      hole(16.12, 16.56, 0.45, 2.1); kit.box('metal', '#4a4c4e', 16.12, 16.56, 0.45, 2.1, -0.12, -0.08);
      for (let k = 0; k < 6; k++) for (const x of [16.23, 16.45]) { const y = 0.6 + k * 0.24; kit.box('dark', '#202122', x - 0.08, x + 0.08, y + 0.14, y + 0.16, -0.08, -0.075); kit.box('metal', '#b9bcbe', x - 0.03, x + 0.03, y + 0.05, y + 0.08, -0.08, -0.07); }
      kit.box('metal', '#b9bcbe', 16.18, 16.5, 1.65, 2.02, -0.08, -0.05); for (let k = 0; k < 4; k++) kit.box('dark', '#2c2c2c', 16.24, 16.44, 1.7 + k * 0.07, 1.73 + k * 0.07, -0.05, -0.045);
      kit.box('matte', '#bdb9b0', 16.05, 17.5, 0, 0.06, -0.3, 0.35); // gradino
      kit.box('matte', '#f2f0e8', 16.8, 17.2, 2.86, 2.89, 0.2, 0.45); } // plafoniera sotto il poggiolo
    band(Fs.M(), 0, 8.0, -0.1, HE, GW); band(Fs.M(), 8.0, 16.03, -0.1, HM, GW);
    band(Fs.M(), 16.03, 17.5, -0.1, 2.75, GW); band(Fs.M(), 16.03, 21.14, 2.75, HW, GW);
    band(Fs.M(), 0, 17.5, -0.1, 0.22, '#bcb9b2', 0, 0.012);
    kit.base = Fs.M();
    bombe(15.95, 18.25, 3.22, 0.78, 0.98, '#2e2d2c');
    // portico: pilastri rosso scuro, soffitto, muro arretrato con la finestra e la porta di servizio, cancellata grigia
    for (const x of [17.5, 20.84]) kit.box('plaster', PIL, x, x + 0.3, 0, 2.75, -0.32, 0.02);
    kit.box('plaster', '#e9e7e1', 17.5, 21.14, 2.62, 2.75, -2.3, -0.3); kit.box('plaster', GW, 17.5, 21.14, 2.45, 2.75, -0.3, 0.0);
    kit.box('matte', '#a9a59d', 17.5, 21.14, 0, 0.05, -2.0, 0.0);
    { const Mp = Fs.M(0, -2.0); kit.base = Mp; clearHoles(); S(18.9, 0.9, 2.2, 0.9); hole(20.0, 20.8, 0, 2.15); kit.box('slats', SH, 20.0, 20.8, 0.02, 2.15, -0.1, -0.07); surround(20.0, 20.8, 0, 2.15, WT, 0.08, 0.03);
      band(Mp, 17.5, 20.84, -0.1, 2.62, GW); kit.base = Mp; lampW(19.5, 2.25); meter(17.95, 1.0, 0.45, 0.6, '#c9c6bd'); }
    kit.base = Fs.M(); clearHoles();
    fk.railing(17.8, 20.84, 0, 1.5, -0.12, '#6d7172', { step: 0.12 }); fk.railingZ(21.0, -2.3, -0.32, 0, 1.5, '#6d7172', { step: 0.12 });
    kit.box('metal', '#c23a30', 19.25, 19.32, 0, 1.62, -0.16, -0.08); for (const y of [0.35, 0.75, 1.15]) kit.box('metal', '#f2f2ee', 19.245, 19.325, y, y + 0.18, -0.165, -0.075); // paletto del cancello bianco e rosso
    kit.box('matte', '#f6f6f2', 19.6, 19.92, 1.05, 1.37, -0.1, -0.09); { const g = new THREE.TorusGeometry(0.12, 0.022, 4, 16); g.translate(19.76, 1.21, -0.085); kit.add('matte', g, '#c8202a'); const d = new THREE.CylinderGeometry(0.1, 0.1, 0.005, 16); d.rotateX(Math.PI / 2); d.translate(19.76, 1.21, -0.088); kit.add('matte', d, '#2a4f9a'); } // divieto di sosta
    fk.railing(21.2, 21.98, 0, 1.5, -0.12, '#5e6a62', { step: 0.12 }); kit.box('metal', '#5e6a62', 21.96, 22.04, 0, 1.6, -0.16, -0.08); // cancelletto verso la cabina
    // impianti, pluviali, macchie
    pipe(0.15, HE - 0.3, PB); pipe(7.9, HE - 0.3, PB); pipe(16.12, HW - 0.4, PB);
    { const g = new THREE.CylinderGeometry(0.045, 0.045, HW - 3.1, 8); g.translate(21.0, (HW + 2.75) / 2 - 0.15, 0.1); kit.add('metal', g, PB); }
    cable(8.0, 21.14, 6.3); kit.box('dark', '#1f1f1f', 21.1, 21.14, 6.3, 9.3, 0.03, 0.055);
    for (const [x0, x1, y0, y1, c] of [[8.0, 11.6, 8.35, HM - 0.2, '#c8c6bf'], [12.8, 16.0, 8.6, HM - 0.2, '#cdcbc4'], [0.3, 7.6, HE - 0.55, HE - 0.2, '#cecbc4'], [16.1, 21.1, 2.75, 3.0, '#c4c2bb'],
      [10.2, 10.7, 0.3, 0.8, '#c9c7c0'], [12.1, 12.6, 0.3, 0.8, '#c9c7c0'], [2.1, 2.7, 0.3, 0.8, '#cbc9c2'], [18.5, 19.0, 3.0, 3.9, '#cbc9c2'], [5.9, 6.7, 3.4, 4.0, '#cfcdc6']]) patch(x0, x1, y0, y1, c, 0.013);
    // --- fianco est verso il giardino dell'ottica: scuri, i due split dei condizionatori, pluviale
    const Fe = frame(Fs.D(4.95, -11.41), unit(Fs.D(4.95, -11.41), Fs.D(0, 0)));
    kit.base = Fe.M(); clearHoles();
    for (const x of [4.2, 7.8]) { S(x, 0.85, 2.35, 0.9); S(x, 4.05, 5.55, 0.9); } S(1.6, 4.05, 5.0, 0.6); win(1.6, 1.3, 2.0, 0.6, { n: 1, glass: '#2c3236', frame: WT, surround: WT });
    band(Fe.M(), 0, LE, -0.1, HE, GW); band(Fe.M(), 0.3, LE, -0.1, 0.22, '#bcb9b2', 0, 0.012);
    kit.base = Fe.M(); ac(11.1, 3.1, 0.02); ac(11.1, 4.45, 0.02); for (const y of [3.38, 4.73]) kit.box('metal', '#c9c9c4', 10.6, 10.64, y - 0.02, y + 0.02, 0, 0.3);
    { const g = new THREE.CylinderGeometry(0.025, 0.025, 3.0, 6); g.translate(10.62, 2.0, 0.04); kit.add('matte', g, '#e6e6e0'); } // tubo della condensa
    pipe(12.25, HE - 0.3, PB); patch(0.5, 12.2, 0.22, 0.9, '#c6c3bb', 0.013);
    // muro alto del blocco centrale sopra il tetto del blocco est
    const Fme = frame(Fs.D(8.0, -11.48), unit(Fs.D(8.0, -11.48), Fs.D(8.0, 0)));
    kit.base = Fme.M(); clearHoles(); S(9.2, 7.1, 8.3, 0.8); S(5.0, 7.1, 8.3, 0.8);
    band(Fme.M(), 0, 11.48, HE - 0.2, HM, GW); kit.base = Fme.M(); patch(0.2, 11.3, HE - 0.2, HE + 0.6, '#c6c4bc', 0.013);
    // --- fianco ovest del blocco col portico
    const Fwx = frame(Fs.D(21.14, 0), unit(Fs.D(21.14, 0), Fs.D(20.92, -9.38)));
    kit.base = Fwx.M(); clearHoles();
    S(4.2, 3.95, 5.45, 0.9); S(7.2, 3.95, 5.45, 0.9); barred(5.7, 6.75, 7.3, 0.6); S(6.0, 0.9, 2.3, 0.9);
    band(Fwx.M(), 0, 9.38, 2.75, HW, GW); band(Fwx.M(), 2.3, 9.38, -0.1, 2.75, GW);
    kit.base = Fwx.M(); pipe(9.2, HW - 0.4, PB); patch(2.3, 9.3, 0, 0.8, '#c2bfb7', 0.013);
    I0();

    // --- la vecchia cabina elettrica a torre: cemento macchiato, arco cieco, griglia di mattoni in cima, porta di lamiera, isolatori e fili
    { const CON = '#a3a098', x0 = 22.05, x1 = 24.85, z0 = -4.05, z1 = -1.25, HC = 10.2;
      kit.base = Fs.M(); kit.box('plaster', CON, x0, x1, 0, HC, z0, z1); kit.box('matte', '#77746d', x0 - 0.05, x1 + 0.05, 0, 0.45, z0 - 0.05, z1 + 0.05);
      kit.box('matte', '#8e8b84', x0 - 0.15, x1 + 0.15, HC, HC + 0.16, z0 - 0.15, z1 + 0.15);
      hipRoof(kit, 'matte', '#7f7c75', { M: Fs.M((x0 + x1) / 2, (z0 + z1) / 2), L: x1 - x0, W: z1 - z0 }, HC + 0.55, { eave: 0.1, pitch: 0.28 }); I0();
      const Mc = Fs.M(0, z1); kit.base = Mc;
      kit.box('metal', '#c3c6c3', 22.8, 24.1, 0.08, 2.2, 0, 0.04); kit.box('dark', '#4a4c4c', 23.44, 23.46, 0.08, 2.2, 0.04, 0.045); // porta doppia di lamiera
      for (let y = 1.5; y < 2.1; y += 0.09) for (const [a, b] of [[22.9, 23.35], [23.55, 24.0]]) kit.box('metal', '#9a9d9a', a, b, y, y + 0.03, 0.04, 0.06);
      kit.box('matte', '#8f8c85', 22.7, 24.2, 2.2, 2.32, 0, 0.06); for (const x of [22.7, 24.1]) kit.box('matte', '#8f8c85', x, x + 0.1, 0.08, 2.2, 0, 0.06);
      kit.prism('matte', '#f2c624', [[23.0, 1.1], [23.24, 1.1], [23.12, 1.32]], 0.04, 0.05); kit.box('matte', '#f4f4f0', 23.6, 23.95, 1.05, 1.3, 0.04, 0.05); kit.box('matte', '#2a4f9a', 23.62, 23.93, 1.22, 1.28, 0.05, 0.052);
      kit.box('plaster', '#aaa79f', x0 - 0.02, x1 + 0.02, 2.45, 2.6, 0, 0.07); kit.box('plaster', '#aaa79f', x0 - 0.02, x1 + 0.02, 8.95, 9.08, 0, 0.07); // marcapiani
      for (const x of [22.3, 24.45]) kit.box('plaster', '#a8a59d', x, x + 0.15, 2.6, 7.0, 0, 0.06); archRing(22.45, 24.45, 7.0, 1.0, 0, 0.15, 0, 0.06, '#a8a59d', 'plaster'); // arco cieco
      kit.box('plaster', '#9a978f', 22.45, 24.45, 2.6, 7.0, -0.005, 0.01);
      const bricks = (M, a, b) => { kit.base = M; kit.box('dark', '#2a2522', a, b, 9.2, 9.75, -0.01, 0.005); // griglia d'aerazione a mattoni sfalsati
        for (let k = 0; k < 4; k++) for (let x = a + (k % 2 ? 0.14 : 0.02); x + 0.2 < b; x += 0.3) kit.box('oldbrick', ['#9a4a3a', '#a65440', '#8e4436'][(k + Math.round(x * 7)) % 3], x, x + 0.2, 9.22 + k * 0.135, 9.3 + k * 0.135, 0, 0.05); };
      bricks(Mc, 22.85, 24.05);
      const Fce = frame(Fs.D(x0, z0), unit(Fs.D(x0, z0), Fs.D(x0, z1))); bricks(Fce.M(), 0.8, 2.0);
      kit.base = Fce.M(); for (const z of [0.9, 1.5, 2.1]) { kit.box('metal', '#5a5c5c', z - 0.02, z + 0.02, 8.6, 8.64, 0, 0.35); const g = new THREE.CylinderGeometry(0.05, 0.07, 0.16, 8); g.translate(z, 8.72, 0.3); kit.add('matte', g, '#e9e6dc'); } // isolatori
      meter(0.6, 1.0, 0.4, 0.55, '#b8b5ac');
      kit.base = Mc; // colature e macchie d'umido sul cemento
      for (const [a, b, y0, y1, c] of [[22.1, 22.4, 4.0, 10.0, '#86837b'], [24.5, 24.8, 5.5, 10.0, '#8b8880'], [23.0, 23.2, 7.5, 8.9, '#8e8b83'], [22.05, 24.85, 0.45, 1.2, '#7c7a70'], [23.7, 23.9, 3.2, 6.5, '#949189'], [22.5, 23.5, 9.75, 10.2, '#8a877f']]) kit.box('plaster', c, a, b, y0, y1, 0.005, 0.012);
      kit.box('plaster', '#6f735a', x0, x1, 0.45, 0.7, 0.006, 0.013);
      kit.base = Fce.M(); for (const [a, b, y0, y1, c] of [[0.2, 0.6, 3.0, 10.0, '#86837b'], [1.8, 2.5, 0.45, 2.0, '#7c7a70'], [1.0, 1.3, 5.0, 9.0, '#8e8b83']]) kit.box('plaster', c, a, b, y0, y1, 0.005, 0.012);
      I0();
      // fili: dalla cabina al fianco della palazzina, con la freccia della catenaria
      for (const [zc, y] of [[-1.9, 8.66], [-2.5, 8.66]]) { const p0 = new THREE.Vector3(x0 - 0.35, y, zc), p1 = new THREE.Vector3(21.14, 7.4, zc - 1.0), m = p0.clone().lerp(p1, 0.5); m.y -= 0.25;
        kit.base = Fs.M(); kit.add('dark', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, m, p1), 8, 0.012, 4), '#1c1c1c'); }
      I0();
      col.addPolygon(Fs.W([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), HC); }
    // rete verde sul prato a ovest della cabina
    kit.base = Fs.M(); fk.railing(24.95, 26.6, 0, 1.2, -0.3, '#3f5a46', { step: 0.1 }); for (const x of [24.95, 25.8, 26.6]) kit.box('matte', '#9a978f', x - 0.05, x + 0.05, 0, 1.3, -0.35, -0.25); I0();
    lineCol(Fs.D(17.5, -0.12), Fs.D(22.0, -0.12), 0.08, 1.5); lineCol(Fs.D(24.95, -0.3), Fs.D(26.6, -0.3), 0.08, 1.2);
    // --- piazzale d'asfalto fino alla ciclabile, coi tombini; auto parcheggiata davanti al blocco est
    pavePoly(Fs, [[0.2, 0], [22.0, 0], [22.0, 1.7], [15.0, 1.38], [0.2, 2.72]].map(([x, z]) => [x, z > 0 ? z + mcShift(Fs.D(x, z)[0]) - 0.05 : z]), 0.035, '#5f5e5a', 'matte'); // fino alla ciclabile spostata
    kit.base = Fs.M();
    for (const [x, z] of [[18.9, 0.9], [11.2, 0.75], [6.6, 1.6]]) { kit.box('dark', '#2d2e2e', x - 0.25, x + 0.25, 0.036, 0.05, z - 0.25, z + 0.25); for (let k = -2; k <= 2; k++) kit.box('metal', '#55585a', x - 0.22, x + 0.22, 0.05, 0.055, z + k * 0.09 - 0.015, z + k * 0.09 + 0.015); }
    I0();
    for (const [x, z, c] of [[3.3, 2.75, '#1f2327'], [15.3, 2.65, '#b9bcbe']]) { const d = Fs.D(x, z), dir = [0.568, -0.823], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(c); // di muso verso le case
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); }
    sIds.forEach((id, i) => { const bd = sB[i]; bd.h = HEIGHTS[id]; if (bd.collider) bd.collider.height = bd.h; });
  }
  // ======================================================== palazzina rossa a est dell'ottica (OSM 367675788, rilievo Street View 2025) e, nello stesso poligono,
  //   la casetta gialla stretta arretrata verso l'ottica: intonaco rosso corallo con le fasce marcapiano bianche, piano terra a bugnato di pietra chiara,
  //   finestre con le cornici bianche ad arco ribassato e la chiave (primo piano) o col cappello (secondo), persiane bianche, poggiolo a balaustrini
  //   con la ringhiera nera sopra, cornicione a dentelli, tetto a padiglione; davanti il camminamento, l'aiuola di ghiaia coi bossi, a est il passo carraio
  //   col cancello rosso scuro e il prato recintato fino alla vecchia torre
  const segFill = (a, b, ys, rise, z0, z1, color) => { const { xc, R, cy, t0, t1 } = segArc(a, b, ys, rise), s = new THREE.Shape(); s.moveTo(a, ys); s.lineTo(b, ys); s.absarc(xc, cy, R, t0, t1, false); s.lineTo(a, ys); extr(s, z0, z1, 'matte', color); };
  const tube = (a, b, rr = 0.024, c = '#8e9294') => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length(), g = new THREE.CylinderGeometry(rr, rr, L, 6); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(a[0], a[1], a[2]); kit.add('metal', g, c); };
  const wireSpan = (p0, p1, sag, rr = 0.011) => { const a = new THREE.Vector3(...p0), b = new THREE.Vector3(...p1), m = a.clone().lerp(b, 0.5); m.y -= sag; kit.add('dark', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 12, rr, 4), '#1c1c1c'); };
  const meshFence = (pts, h = 1.4, c = '#3f5a44', map = tx.wireG) => { // rete elettrosaldata verde su paletti a T, in coordinate dati
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], F2 = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * L / 0.1, uv.getY(k) * h / 0.1);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 })); m.matrixAutoUpdate = false; m.matrix.copy(F2.M(L / 2, 0)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.06, 0)); scene.add(m);
      kit.base = F2.M(); for (let x = 0; x <= L + 0.01; x += L / Math.max(1, Math.round(L / 2.4))) kit.box('metal', c, x - 0.025, x + 0.025, 0, h + 0.12, -0.025, 0.025);
      kit.box('metal', c, 0, L, h + 0.03, h + 0.06, -0.012, 0.012); I0(); lineCol(a, b, 0.06, h + 0.1);
    }
  };
  const bdRo = B.get(MC_ROSSA);
  if (bdRo) {
    const A = [162.3, 125.9], Pm = frame(A, unit(A, [153.7, 118.1])), L = 11.61, GH = 3.15, H = 9.3; // x da est (passo carraio) a ovest, z verso via Marconi
    const RED = '#ec6a46', WT = '#f4f2ec', STN = '#e6e3dc', JNT = '#cbc7bf', SH = '#e9e9e4', GLS = '#39434a', TYM = '#eeebe4';
    const edgeC = (x) => 3.47 + 0.066 * x; // bordo della ciclabile (spostata) nella terna
    const Pe = frame([168.8, 118.8], unit([168.8, 118.8], A)), LE = 9.63; // fianco est, x dal retro (0) all'angolo sulla strada
    // --- volumi: palazzina e casetta gialla (fronte arretrato di 1,9 m), tetti a padiglione
    bodyF(Pm, [[0.3, -0.3], [L, -0.3], [L, -9.64], [0.3, -9.63]], 0, H, RED);
    bodyF(Pm, [[L, -2.2], [14.14, -2.2], [14.01, -3.09], [14.94, -3.06], [14.97, -9.66], [L, -9.64]], 0, 10.6, '#e7cf5a');
    hipRoof(kit, 'roof', '#8b5843', { M: Pm.M(L / 2, -4.82), L: L + 0.3, W: 9.63 }, H + 0.32, { eave: 0.55, pitch: 0.36 }); I0();
    hipRoof(kit, 'roof', '#87604c', { M: Pm.M(13.3, -5.8), L: 3.4, W: 7.6 }, 10.6, { eave: 0.45, pitch: 0.3 }); I0();
    // altana vetrata gialla in cima alla casetta, affacciata sopra il tetto della casa rossa
    bodyF(Pm, [[14.14, -2.3], [16.6, -2.3], [16.6, -5.6], [14.14, -5.6]], 8.75, 10.6, '#e8d05a');
    kit.base = Pm.M(0, -2.3); kit.box('glass', '#38434a', 14.95, 16.5, 9.0, 10.3, 0, 0.02); for (const x of [14.95, 15.7, 16.44]) kit.box('matte', '#f2f2ee', x, x + 0.06, 9.0, 10.3, 0.02, 0.06);
    for (const y of [9.0, 10.24]) kit.box('matte', '#f2f2ee', 14.95, 16.5, y, y + 0.06, 0.02, 0.06); kit.box('matte', '#efece4', 14.9, 16.55, 8.94, 9.0, 0, 0.14);
    kit.box('matte', '#4a3a30', 14.0, 16.8, 10.6, 10.72, -3.55, 0.25); kit.box('roof', '#87604c', 14.05, 16.75, 10.72, 10.85, -3.5, 0.2); I0();
    kit.base = Pm.M(); kit.box('plaster', RED, 6.6, 7.2, H + 0.9, H + 2.3, -6.2, -5.6); kit.box('matte', '#6a5048', 6.5, 7.3, H + 2.3, H + 2.38, -6.3, -5.5); I0(); // comignolo
    // --- cornicione a dentelli bianco sotto la gronda (fronte e fianco est), fasce marcapiano, lesena d'angolo
    const cornice = (M, x0, x1) => { kit.base = M;
      kit.box('matte', WT, x0, x1, H - 0.45, H - 0.3, 0, 0.06); kit.box('matte', WT, x0, x1, H - 0.18, H + 0.18, 0, 0.2); kit.box('matte', '#e4e1d9', x0, x1, H + 0.12, H + 0.18, 0.2, 0.26);
      for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.2) kit.box('matte', WT, x, x + 0.1, H - 0.3, H - 0.18, 0, 0.11); };
    const fasce = (M, x0, x1) => { kit.base = M; kit.box('matte', WT, x0, x1, GH - 0.12, GH + 0.16, 0, 0.09); kit.box('matte', '#e2dfd7', x0, x1, GH - 0.17, GH - 0.12, 0, 0.12); kit.box('matte', WT, x0, x1, 6.2, 6.38, 0, 0.06); };
    // ---- fronte: piano terra a bugnato
    kit.base = Pm.M(); clearHoles();
    const BAY = [1.95, 4.55, 7.15, 9.75];
    for (const xc of [BAY[0], BAY[2], BAY[3]]) win(xc, 0.82, 2.45, 0.95, { n: 2, frame: '#f6f6f2', glass: GLS, sill: false, curtain: '#ebe7dc' });
    hole(3.98, 5.12, 0, 2.55); // portoncino di vetro e alluminio
    kit.box('glass', '#334047', 3.98, 5.12, 0, 2.55, -0.16, -0.14);
    for (const [a, b] of [[3.98, 4.06], [5.04, 5.12]]) kit.box('metal', '#c4c7c9', a, b, 0, 2.55, -0.16, -0.08);
    kit.box('metal', '#c4c7c9', 3.98, 5.12, 2.47, 2.55, -0.16, -0.08); kit.box('metal', '#c4c7c9', 3.98, 5.12, 0, 0.12, -0.16, -0.08); kit.box('metal', '#c4c7c9', 3.98, 5.12, 2.05, 2.11, -0.16, -0.09);
    kit.box('metal', '#d9dbdc', 4.8, 4.83, 0.75, 1.65, -0.08, -0.03); kit.box('metal', '#d9dbdc', 4.8, 4.83, 0.75, 0.78, -0.08, -0.0); kit.box('metal', '#d9dbdc', 4.8, 4.83, 1.62, 1.65, -0.08, -0.0);
    surround(3.98, 5.12, 0, 2.55, WT, 0.14, 0.06); kit.box('matte', '#cfcbc2', 3.8, 5.3, 0, 0.09, 0, 0.45); kit.box('matte', '#3b3a37', 4.1, 5.0, 0.09, 0.1, 0.05, 0.42); // soglia e zerbino
    kit.box('metal', '#b9bbbc', 3.55, 3.75, 1.15, 1.5, 0, 0.04); kit.box('dark', '#2a2c2e', 3.59, 3.71, 1.36, 1.45, 0.04, 0.045); for (let k = 0; k < 4; k++) kit.box('dark', '#4a4c4e', 3.6, 3.7, 1.18 + k * 0.04, 1.2 + k * 0.04, 0.04, 0.045); // citofono
    kit.box('metal', '#2c2c2c', 5.32, 5.46, 2.2, 2.42, 0, 0.1); kit.box('matte', '#f2efe2', 5.34, 5.44, 2.23, 2.38, 0.1, 0.12); // applique
    band(Pm.M(), 0, L, -0.1, GH, STN);
    kit.base = Pm.M(); bugnato(0.05, L - 0.05, 0.32, GH - 0.17, 0.42, JNT);
    kit.box('matte', '#a7a39b', -0.02, L, 0, 0.32, 0, 0.05); kit.box('matte', '#96928a', -0.02, L, 0.3, 0.34, 0, 0.065); // zoccolo
    for (const xc of [BAY[0], BAY[2], BAY[3]]) kit.box('matte', WT, xc - 0.6, xc + 0.6, 0.7, 0.82, 0, 0.16); // davanzali di pietra
    // ---- primo piano: persiane bianche, cornici ad arco ribassato con la chiave
    clearHoles(); kit.base = Pm.M();
    const persiana = (xc, y0, y1, w, open) => {
      const a = xc - w / 2, b = xc + w / 2;
      if (open) { win(xc, y0, y1, w, { n: 2, frame: '#f6f6f2', glass: GLS, sillc: WT, curtain: '#efe9dc' }); for (const [p, q] of [[a - 0.14 - w / 2, a - 0.15], [b + 0.15, b + 0.14 + w / 2]]) kit.box('slats', SH, p, q, y0, y1, 0.05, 0.09); }
      else scuri(xc, y0, y1, w, SH, { frame: false, sillc: WT });
      kit.base = Pm.M(); for (const x of [a - 0.14, b]) kit.box('matte', WT, x, x + 0.14, y0, y1, 0, 0.06);
      for (const x of [a + 0.06, b - 0.18]) kit.box('matte', WT, x, x + 0.12, y0 - 0.26, y0 - 0.06, 0, 0.1); // mensoline sotto il davanzale
    };
    const archHead = (xc, y1, w, shell) => { const a = xc - w / 2 - 0.14, b = xc + w / 2 + 0.14; kit.base = Pm.M();
      segFill(a, b, y1, 0.3, -0.02, 0.03, TYM); archRing(a, b, y1, 0.3, 0, 0.13, 0, 0.07, WT); kit.base = Pm.M(); kit.box('matte', WT, a - 0.04, b + 0.04, y1 - 0.02, y1 + 0.05, 0, 0.08);
      kit.box('matte', '#ece9e1', xc - 0.09, xc + 0.09, y1 + 0.2, y1 + 0.47, 0, 0.1); // chiave
      if (shell) { const s = new THREE.Shape(); s.absarc(xc, y1 + 0.04, 0.2, 0, Math.PI, false); s.lineTo(xc + 0.2, y1 + 0.04); extr(s, 0.02, 0.07, 'matte', '#e6e2d8'); kit.base = Pm.M();
        for (let k = 1; k < 6; k++) { const t = (Math.PI * k) / 6, g = new THREE.BoxGeometry(0.018, 0.17, 0.02); g.translate(0, 0.085, 0); g.rotateZ(t - Math.PI / 2); g.translate(xc, y1 + 0.05, 0.075); kit.add('matte', g, '#cfcac0'); } }
    };
    persiana(BAY[0], 3.85, 5.55, 0.95, true); archHead(BAY[0], 5.55, 0.95);
    persiana(BAY[2], 3.85, 5.55, 0.95, true); archHead(BAY[2], 5.55, 0.95);
    persiana(BAY[3], 3.85, 5.55, 0.95, false); archHead(BAY[3], 5.55, 0.95);
    scuri(BAY[1], 3.48, 5.75, 1.0, SH, { frame: false, sillc: WT }); kit.base = Pm.M(); for (const x of [BAY[1] - 0.64, BAY[1] + 0.5]) kit.box('matte', WT, x, x + 0.14, 3.48, 5.75, 0, 0.06);
    archHead(BAY[1], 5.75, 1.0, true); // porta finestra del poggiolo con la conchiglia
    // ---- secondo piano: cornici col cappello curvo
    for (const [k, open] of [[0, false], [1, false], [2, true], [3, true]]) {
      const xc = BAY[k], w = 0.9, y0 = 6.78, y1 = 8.22, a = xc - w / 2, b = xc + w / 2;
      persiana(xc, y0, y1, w, open); kit.base = Pm.M(); kit.box('matte', WT, a - 0.14, b + 0.14, y1, y1 + 0.13, 0, 0.06);
      kit.box('matte', WT, a - 0.24, b + 0.24, y1 + 0.13, y1 + 0.21, 0, 0.13); segFill(a - 0.2, b + 0.2, y1 + 0.21, 0.13, 0, 0.09, WT); kit.base = Pm.M();
    }
    band(Pm.M(), 0, L, GH, H, RED);
    fasce(Pm.M(), -0.02, L); cornice(Pm.M(), -0.3, L + 0.25);
    kit.base = Pm.M(); kit.box('matte', WT, -0.02, 0.26, GH + 0.16, H - 0.45, 0, 0.035); // lesena bianca sullo spigolo
    pipe(11.42, H - 0.3, '#7a3a2c', 0.1); kit.box('metal', '#7a3a2c', 11.3, 11.55, H - 0.35, H - 0.25, 0, 0.3);
    // ---- poggiolo a balaustrini con la ringhiera nera sopra, su tre mensoloni
    { const a = 2.75, b = 6.35, d = 0.95, y = 3.46;
      kit.box('matte', '#ebe8e0', a, b, y - 0.18, y, 0, d); kit.box('matte', WT, a - 0.04, b + 0.04, y - 0.22, y - 0.14, d - 0.06, d + 0.05); kit.box('matte', WT, a - 0.04, b + 0.04, y - 0.06, y + 0.02, d - 0.04, d + 0.06);
      for (const x of [a + 0.25, (a + b) / 2, b - 0.25]) { kit.box('matte', WT, x - 0.1, x + 0.1, y - 0.42, y - 0.18, 0, 0.7); kit.box('matte', WT, x - 0.08, x + 0.08, y - 0.62, y - 0.42, 0, 0.35); }
      const balG = new THREE.LatheGeometry([[0.001, 0], [0.062, 0], [0.062, 0.05], [0.04, 0.09], [0.034, 0.16], [0.068, 0.3], [0.07, 0.36], [0.044, 0.46], [0.031, 0.5], [0.052, 0.54], [0.062, 0.58], [0.001, 0.58]].map(([u, v]) => new THREE.Vector2(u, v)), 8);
      const yb = y + 0.1, bal = (x, z) => { const g = balG.clone(); g.translate(x, yb, z); kit.add('matte', g, WT); };
      kit.box('matte', WT, a, b, y, yb, d - 0.17, d - 0.02); for (const x of [a + 0.02, b - 0.17]) kit.box('matte', WT, x, x + 0.15, y, yb, 0, d - 0.02);
      for (let x = a + 0.32; x < b - 0.2; x += 0.2) bal(x, d - 0.095);
      for (const x of [a + 0.095, b - 0.095]) for (let z = 0.15; z < d - 0.2; z += 0.2) bal(x, z);
      for (const [x0, x1] of [[a, a + 0.2], [(a + b) / 2 - 0.1, (a + b) / 2 + 0.1], [b - 0.2, b]]) kit.box('matte', WT, x0, x1, y, yb + 0.6, d - 0.2, d); // pilastrini
      kit.box('matte', WT, a - 0.03, b + 0.03, yb + 0.58, yb + 0.7, d - 0.2, d + 0.03); for (const x of [a - 0.03, b - 0.17]) kit.box('matte', WT, x, x + 0.2, yb + 0.58, yb + 0.7, 0, d);
      kit.base = Pm.M(); fk.railing(a + 0.05, b - 0.05, yb + 0.7, 0.3, d - 0.1, '#1e1e1f', { step: 0.12 });
      for (const x of [a + 0.1, b - 0.1]) fk.railingZ(x, 0.02, d - 0.1, yb + 0.7, 0.3, '#1e1e1f', { step: 0.12 });
      for (let x = a + 0.4; x < b - 0.3; x += 0.6) { const g = new THREE.TorusGeometry(0.06, 0.008, 4, 10); g.translate(x, yb + 0.86, d - 0.1); kit.add('metal', g, '#1e1e1f'); }
      { const p = new THREE.CylinderGeometry(0.14, 0.1, 0.26, 10); p.translate(b - 0.45, yb + 0.13, 0.35); kit.add('matte', p, '#b5643e'); const f = new THREE.IcosahedronGeometry(0.2, 0); f.translate(b - 0.45, yb + 0.38, 0.35); kit.add('leaf', f, '#4f7a34'); } // vaso
    }
    // ---- fianco est: rosso, finestrella al primo piano, fasce e cornicione che girano, pluviale sull'angolo
    kit.base = Pe.M(); clearHoles();
    win(3.9, 4.0, 5.2, 0.7, { n: 1, frame: '#f6f6f2', glass: GLS, sillc: WT, surround: WT }); kit.base = Pe.M(); kit.box('dark', '#2b2b2b', 6.1, 6.4, 7.2, 7.4, -0.05, 0.02);
    band(Pe.M(), 0.3, LE, -0.1, H, RED); fasce(Pe.M(), 0, LE + 0.02); cornice(Pe.M(), -0.25, LE + 0.3);
    kit.base = Pe.M(); kit.box('matte', '#a7a39b', 0, LE, 0, 0.32, 0, 0.04); kit.box('matte', WT, LE - 0.26, LE + 0.02, GH + 0.16, H - 0.45, 0, 0.035);
    kit.box('plaster', '#c25035', 0.3, LE - 0.3, 0.32, 0.9, 0.0, 0.006); // umidità al piede
    pipe(9.15, H - 0.3, '#3a3b3c', 0.1); kit.box('metal', '#3a3b3c', 9.05, 9.3, H - 0.35, H - 0.25, 0, 0.3);
    I0();
    // ---- casetta gialla: basculante grigia del garage, finestrella con l'inferriata sopra, finestre bianche, fasce e gronda scura
    { const M = Pm.M(0, -1.9), YEL = '#e8d05a'; kit.base = M; clearHoles();
      fk.roller(11.85, 13.75, 2.05, '#5e6163', { frame: '#cfcabd' });
      kit.base = M; win(12.8, 2.3, 2.85, 0.7, { n: 1, frame: '#e9e7e0', glass: '#2f383e', sill: false }); for (let k = 1; k < 6; k++) kit.box('metal', '#3a3a3a', 12.45 + k * 0.117 - 0.008, 12.45 + k * 0.117 + 0.008, 2.3, 2.85, 0.02, 0.04);
      kit.base = M; kit.box('metal', '#3a3a3a', 12.43, 13.17, 2.56, 2.58, 0.02, 0.04);
      win(12.85, 4.0, 5.3, 0.8, { n: 2, frame: '#f2f2ee', glass: GLS, sillc: WT, surround: '#f0ede4' }); win(12.85, 6.85, 8.05, 0.75, { n: 2, frame: '#f2f2ee', glass: GLS, sillc: WT, surround: '#f0ede4' });
      win(12.85, 8.75, 9.6, 0.6, { n: 1, frame: '#f2f2ee', glass: GLS, sillc: WT, surround: '#f0ede4' }); kit.base = M;
      band(M, L, 14.14, -0.1, 10.6, YEL, -0.3, 0); kit.base = M; kit.box('matte', '#9e9a92', L, 14.14, 0, 0.3, 0, 0.04);
      kit.box('matte', WT, L, 14.14, GH - 0.12, GH + 0.14, 0, 0.08); kit.box('matte', WT, L, 14.14, 6.2, 6.36, 0, 0.06);
      kit.box('matte', '#4a3a30', L - 0.05, 14.3, 10.45, 10.65, 0, 0.5); // gronda scura
      kit.box('metal', '#b9b5aa', 14.0, 14.12, 8.3, 8.6, 0, 0.12); I0(); }
    // ---- camminamento, aiuola di ghiaia coi bossi, passo carraio col cancello rosso scuro, rete del prato
    pavePoly(Pm, [[-0.1, 0], [L, 0], [L, -1.9], [14.94, -1.9], [14.94, edgeC(14.94) - 0.05], [11.0, edgeC(11.0) - 0.05], [11.0, 1.5], [-0.1, 1.5]], 0.045, '#cbc7be');
    pavePoly(Pm, [[0.1, 1.6], [10.9, 1.6], [10.9, edgeC(10.9) - 0.05], [0.1, edgeC(0.1) - 0.05]], 0.06, '#c3bcae', 'pebble');
    pavePoly(Pm, [[-3.3, -4.1], [-0.1, -4.1], [-0.1, edgeC(-0.1) - 0.05], [-3.3, edgeC(-3.3) - 0.05]], 0.04, '#a39e95');
    kit.base = Pm.M(); kit.box('matte', '#d2cfc8', 0.05, 10.95, 0, 0.12, 1.5, 1.6); kit.box('matte', '#d2cfc8', 10.9, 11.0, 0, 0.12, 1.5, edgeC(11) - 0.05); kit.box('matte', '#d2cfc8', 0.0, 0.1, 0, 0.12, 1.5, edgeC(0) - 0.05);
    for (const [x, z, s] of [[1.1, 2.55, 0.36], [2.9, 2.35, 0.3], [6.5, 2.6, 0.34], [8.4, 2.4, 0.3], [10.2, 2.7, 0.36], [7.3, 3.5, 0.26]]) { // bossi a palla
      for (let k = 0; k < 3; k++) { const g = new THREE.IcosahedronGeometry(s * (0.85 + r() * 0.2), 1); g.translate(x + (r() - 0.5) * 0.08, s * 0.95, z + (r() - 0.5) * 0.08); kit.add('leaf', g, ['#3c5a2a', '#46652f', '#355226'][k]); } }
    { const x = 5.35, z = 2.05; kit.base = Pm.M(); const t = new THREE.CylinderGeometry(0.03, 0.045, 1.1, 6); t.translate(x, 0.55, z); kit.add('matte', t, '#5a4636'); // alberello
      for (let k = 0; k < 11; k++) { const g = new THREE.IcosahedronGeometry(0.16 + r() * 0.1, 0); g.translate(x + (r() - 0.5) * 0.8, 1.0 + r() * 0.8, z + (r() - 0.5) * 0.6); kit.add('leaf', g, ['#5f8a3a', '#6f9a42', '#4f7a34'][k % 3]); } }
    kit.base = Pm.M(); { const p = new THREE.CylinderGeometry(0.2, 0.15, 0.42, 12); p.translate(1.35, 0.25, 0.75); kit.add('matte', p, '#f1efe9'); for (let k = 0; k < 5; k++) { const g = new THREE.IcosahedronGeometry(0.14, 0); g.translate(1.35 + (r() - 0.5) * 0.25, 0.6 + r() * 0.15, 0.75 + (r() - 0.5) * 0.25); kit.add('leaf', g, k % 2 ? '#4f7a34' : '#c8283a'); } } // vaso bianco
    kit.base = Pm.M(); { const g = new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8); g.translate(3.55, 0.3, 1.38); kit.add('metal', g, '#2e2f30'); kit.box('matte', '#ecebe4', 3.47, 3.63, 0.6, 0.72, 1.3, 1.46); } // lampioncino del vialetto
    // cancello scorrevole rosso scuro fra il pilastro e la casa, ringhiera scura verso la strada
    kit.base = Pm.M(); kit.box('matte', '#bdb8ae', -3.55, -3.25, 0, 1.75, -4.25, -3.95); kit.box('matte', '#d4d0c8', -3.6, -3.2, 1.75, 1.82, -4.3, -3.9);
    fk.railing(-3.2, -0.05, 0.05, 1.55, -4.1, '#5e2621', { step: 0.12 }); kit.box('metal', '#5e2621', -3.2, -0.05, 0.75, 0.8, -4.13, -4.07); kit.box('metal', '#4a4c4e', -3.6, 0, 0, 0.04, -4.14, -4.06);
    fk.railingZ(-3.4, -3.9, edgeC(-3.4) - 0.6, 0, 1.15, '#2c2d2e', { step: 0.13 }); I0(); lineCol(Pm.D(-3.4, -4.1), Pm.D(-0.05, -4.1), 0.06, 1.7); lineCol(Pm.D(-3.4, -3.9), Pm.D(-3.4, edgeC(-3.4) - 0.6), 0.05, 1.2);
    bdRo.h = HEIGHTS[MC_ROSSA]; if (bdRo.collider) bdRo.collider.height = bdRo.h;
    weeds(Pm, -8.2, -3.7, -2.0, edgeC(-6) - 0.7, 14, 0.8);
  }

  // ======================================================== vecchia torre e rudere sotto il ponteggio (OSM 367672464 è la torre; il rudere a ovest non è mappato):
  //   torre quadrata d'intonaco dilavato con la lunetta a raggiera sotto il cornicione, tetto a padiglione; accanto il guscio senza tetto di una casa a due piani
  //   chiuso dietro il ponteggio coi teli neri antipolvere (in alto la rete verde), strappati qua e là, con una scritta a spray; a ovest i pilastri di mattoni
  //   del muro crollato; davanti la striscia di ghiaia; a est il campo arato con la rete verde, il pezzo di recinzione arancione e il palo della luce
  const bdTw = B.get(MC_TORRE);
  if (bdTw) {
    const A = [176.7, 139.2], Tw = frame(A, unit(A, [173.3, 136.2])), LT = 4.5, DT = 6.6, HT = 7.9; // x dallo spigolo nord-est verso ovest, z verso via Marconi
    const edgeT = (x) => 2.14 + 0.036 * x; // bordo della ciclabile (spostata) nella terna
    const PL1 = '#bdb5a6', PL2 = '#a49c8e', PLD = '#857e72', BRK = '#9a4e38';
    const Te = frame(Tw.D(0, -DT), unit(Tw.D(0, -DT), A)); // fianco est verso il campo, x dal retro
    // --- torre
    bodyF(Tw, [[0.3, -0.3], [LT, -0.3], [LT, -DT], [0.3, -DT]], 0, HT, PL2);
    kit.base = VERT; const ring = (e) => [[-e, e], [LT + e, e], [LT + e, -DT - e], [-e, -DT - e]].map(([x, z]) => Tw.D(x, z));
    kit.prism('matte', '#c9c2b4', ring(0.12), HT - 0.3, HT - 0.12); kit.prism('matte', '#d3ccbe', ring(0.3), HT - 0.12, HT + 0.1); kit.prism('matte', '#bdb6a8', ring(0.36), HT + 0.1, HT + 0.2); I0();
    hipRoof(kit, 'roof', '#7d6656', { M: Tw.M(LT / 2, -DT / 2), L: LT + 0.4, W: DT + 0.4 }, HT + 0.32, { eave: 0.3, pitch: 0.48 }); I0();
    kit.base = Tw.M(); clearHoles();
    const LA = 1.6, LB = 2.9, LY = 6.75, LR = 0.65; // lunetta a raggiera
    hole(LA, LB, LY, LY + LR); kit.base = Tw.M(); spandrel(LA, LB, LY, LR, PL1);
    kit.box('glass', '#22282c', LA, LB, LY, LY + LR, -0.2, -0.18);
    for (let k = 1; k < 4; k++) { const t = (Math.PI * k) / 4, g = new THREE.BoxGeometry(0.05, LR, 0.05); g.translate(0, LR / 2, 0); g.rotateZ(t - Math.PI / 2); g.translate((LA + LB) / 2, LY, -0.15); kit.add('matte', g, '#d8d4ca'); }
    archRing(LA, LB, LY, LR, 0.07, 0, -0.18, -0.12, '#d8d4ca'); kit.base = Tw.M(); kit.box('matte', '#d8d4ca', LA, LB, LY, LY + 0.06, -0.18, -0.12);
    archRing(LA - 0.04, LB + 0.04, LY, LR + 0.04, 0, 0.14, 0, 0.07, '#d6d0c3'); kit.base = Tw.M(); kit.box('matte', '#cfc8ba', LA - 0.25, LB + 0.25, LY - 0.1, LY, 0, 0.12); // archivolto e davanzale
    hole(1.7, 2.75, 0, 2.3); kit.box('dark', '#2a2622', 1.7, 2.75, 0, 2.3, -0.24, -0.22); surround(1.7, 2.75, 0, 2.3, '#b0a899', 0.12, 0.04); // vano murato a piano terra
    hole(3.25, 3.95, 3.3, 4.6); kit.box('dark', '#1f1d1b', 3.25, 3.95, 3.3, 4.6, -0.24, -0.22); kit.box('matte', '#b0a899', 3.17, 4.03, 3.24, 3.3, 0, 0.1);
    band(Tw.M(), 0, LT, -0.1, HT - 0.3, PL1);
    kit.base = Tw.M(); for (const [a, b] of [[0, 0.32], [LT - 0.32, LT]]) kit.box('plaster', '#cdc6b8', a, b, 0.45, HT - 0.3, 0, 0.06); // lesene d'angolo
    for (const [a, b] of [[0, LA - 0.3], [LB + 0.3, LT]]) { kit.box('matte', '#cbc4b6', a, b, HT - 0.62, HT - 0.52, 0, 0.08); for (let x = a + 0.12; x < b - 0.1; x += 0.22) kit.box('matte', '#c2bbad', x, x + 0.1, HT - 0.52, HT - 0.4, 0, 0.07); } // fregio ai lati della lunetta
    for (const [a, b, y0, y1, c] of [[0.35, 1.1, 0.2, 5.6, PLD], [2.9, 3.6, 0.3, 4.8, '#8e877a'], [0.9, 1.25, 5.0, 7.9, '#958e81'], [3.1, 3.35, 5.6, 7.8, '#9a9385'], [0.32, 4.18, 0.3, 1.2, '#777163'], [1.3, 1.6, 3.0, 6.8, '#a39b8d']]) patch(a, b, y0, y1, c);
    patch(0.32, 1.4, 0.3, 0.9, '#6e7459', 0.016); // muschio
    I0();
    // fianco est: dilavato scuro, chiaro sotto il cornicione, braccio di ferro del vecchio lampione, targhetta, edera sullo spigolo
    kit.base = Te.M(); clearHoles(); hole(2.9, 3.35, 5.7, 6.4); kit.box('dark', '#1d1b19', 2.9, 3.35, 5.7, 6.4, -0.24, -0.22);
    band(Te.M(), 0, DT - 0.3, -0.1, HT - 0.3, PLD);
    kit.base = Te.M(); kit.box('plaster', '#b3ab9c', 0, DT - 0.3, 6.3, HT - 0.3, 0, 0.008); kit.box('plaster', '#a69e90', 0, DT - 0.3, 5.4, 6.3, 0, 0.006);
    kit.box('plaster', '#cdc6b8', DT - 0.62, DT - 0.3, 0.45, HT - 0.3, 0, 0.06); kit.box('matte', '#cbc4b6', 0, DT - 0.3, HT - 0.62, HT - 0.52, 0, 0.08);
    for (const [a, b, y0, y1, c] of [[0.6, 1.4, 0.2, 6.0, '#7a7367'], [3.6, 4.4, 0.3, 5.2, '#7f786c'], [5.0, 5.3, 2.0, 7.6, '#8c8578'], [0, DT - 0.3, 0.2, 0.9, '#6f6a5c']]) patch(a, b, y0, y1, c, 0.014);
    kit.box('metal', '#3a3a38', 5.55, 5.65, 7.0, 7.7, 0, 0.06); kit.box('metal', '#3a3a38', 5.58, 5.62, 7.3, 7.34, 0, 0.55); kit.box('metal', '#3a3a38', 5.45, 5.75, 7.42, 7.46, 0, 0.08); // braccio di ferro
    kit.box('matte', '#eceae4', 5.75, 6.05, 2.55, 2.95, 0, 0.02); kit.box('dark', '#5a5c5e', 5.8, 6.0, 2.75, 2.78, 0.02, 0.025);
    for (let k = 0; k < 34; k++) { const y = r() * 4.6 * Math.sqrt(r()), x = DT - 0.35 - r() * (0.9 - y * 0.12), g = new THREE.IcosahedronGeometry(0.16 + r() * 0.16, 0); g.scale(1, 1, 0.5); g.translate(x, y + 0.1, 0.07); kit.add('leaf', g, ['#3d5e2a', '#4a6c30', '#355226'][k % 3]); } // edera
    I0();
    // --- rudere a ovest della torre: facciata con le finestre vuote, cima sbrecciata, pilastri di mattoni del muro ovest, muro di fondo basso
    kit.base = Tw.M(); clearHoles();
    for (const [a, b] of [[5.45, 6.35], [7.75, 8.65]]) { hole(a, b, 0.95, 2.45); hole(a, b, 3.35, 4.7); }
    hole(9.2, 10.1, 0, 2.3);
    band(Tw.M(), LT, 10.35, -0.1, 5.0, '#aaa192', -0.38, -0.05);
    kit.base = Tw.M(); for (let x = LT; x < 10.3; ) { const w = 0.3 + r() * 0.7, h = 0.1 + r() * 0.8; kit.box('plaster', r() < 0.35 ? BRK : '#aaa192', x, Math.min(10.35, x + w), 5.0, 5.0 + h, -0.38, -0.05); x += w; }
    for (const [a, b, y0, y1] of [[4.7, 5.3, 0.3, 2.6], [6.6, 7.5, 2.7, 3.3], [8.8, 9.2, 0.5, 4.4]]) kit.box('oldbrick', BRK, a, b, y0, y1, -0.38, -0.04);
    for (const [a, b] of [[5.45, 6.35], [7.75, 8.65]]) for (const y of [0.95, 3.35]) kit.box('matte', '#9b9384', a - 0.08, b + 0.08, y - 0.06, y, -0.38, 0.04);
    I0();
    { kit.base = Tw.M(); const px = [10.35, 10.95]; // pilastri di mattoni del muro ovest
      for (const [z0, z1, h] of [[-0.55, 0.0, 6.1], [-2.75, -2.2, 3.4], [-4.95, -4.4, 2.9], [-6.35, -5.8, 2.1]]) {
        kit.box('oldbrick', BRK, px[0], px[1], 0, h, z0, z1); for (let k = 0; k < 4; k++) kit.box('oldbrick', ['#8e4634', '#a45640'][k % 2], px[0] + r() * 0.3, px[1] - r() * 0.2, h, h + 0.08 + r() * 0.12, z0 + r() * 0.2, z1 - r() * 0.2);
        col.addPolygon(Tw.W([[px[0], z0], [px[1], z0], [px[1], z1], [px[0], z1]]), h); }
      for (const [z0, z1, h] of [[-2.2, -0.55, 0.7], [-4.4, -2.75, 0.45], [-5.8, -4.95, 0.9]]) kit.box('oldbrick', '#934a36', px[0] + 0.05, px[1] - 0.05, 0, h, z0, z1);
      for (let x = LT; x < 10.35; ) { const w = 0.4 + r() * 0.9; kit.box('oldbrick', r() < 0.5 ? BRK : '#a29a8b', x, Math.min(10.35, x + w), 0, 1.2 + r() * 1.6, -6.4, -6.05); x += w; } // muro di fondo
      I0(); weeds(Tw, 4.9, 10.1, -5.9, -0.7, 22, 1.3);
      kit.base = Tw.M(); for (let k = 0; k < 9; k++) { const g = new THREE.DodecahedronGeometry(0.18 + r() * 0.2, 0); g.translate(5 + r() * 4.8, 0.08, -1 - r() * 4.5); kit.add('matte', g, ['#a59d8e', '#8f5a46', '#b4ad9f'][k % 3]); } I0(); // calcinacci
      lineCol(Tw.D(LT, -0.2), Tw.D(10.35, -0.2), 0.18, 5.0); lineCol(Tw.D(LT, -6.2), Tw.D(10.35, -6.2), 0.18, 2.0); }
    // --- ponteggio: montanti su due file, correnti, traversi, diagonali, tavole; teli neri fino a 4,3 m, rete verde sopra
    { kit.base = Tw.M(); const X = [-0.45, 1.35, 3.15, 4.95, 6.75, 8.55, 10.3], ZI = 0.18, ZO = 0.86, YT = 5.6, LIFT = [2.0, 3.95, 5.55];
      for (const x of X) for (const z of [ZI, ZO]) { tube([x, 0, z], [x, YT + (z === ZO ? 0.55 : 0), z]); kit.box('metal', '#7d8184', x - 0.07, x + 0.07, 0, 0.02, z - 0.07, z + 0.07); kit.box('matte', '#8a7b62', x - 0.12, x + 0.12, 0, 0.04, z - 0.12, z + 0.12); }
      for (const y of [0.2, ...LIFT]) for (const z of [ZI, ZO]) tube([X[0] - 0.15, y, z], [X[X.length - 1] + 0.15, y, z]);
      for (const y of [3.0, 4.95, 6.1]) tube([X[0] - 0.15, y, ZO], [X[X.length - 1] + 0.15, y, ZO]);
      for (const x of X) for (const y of LIFT) tube([x, y, ZI - 0.15], [x, y, ZO + 0.12]);
      for (let i = 0; i < X.length - 1; i++) { const l = i % 3; tube([X[i], l === 0 ? 0.2 : LIFT[l - 1], ZO + 0.03], [X[i + 1], LIFT[l], ZO + 0.03]); }
      for (const y of LIFT.slice(0, 2)) { kit.box('matte', '#8f826a', X[0], X[X.length - 1], y + 0.03, y + 0.08, ZI + 0.02, ZO - 0.02); kit.box('matte', '#9a8c72', X[0], X[X.length - 1], y + 0.08, y + 0.22, ZO - 0.05, ZO - 0.03); }
      kit.box('matte', '#8f826a', X[0], X[X.length - 1], LIFT[2] + 0.03, LIFT[2] + 0.08, ZI + 0.02, ZO - 0.02);
      I0(); lineCol(Tw.D(X[0], ZO + 0.08), Tw.D(X[X.length - 1], ZO + 0.08), 0.1, 6.1); lineCol(Tw.D(X[0], ZO + 0.08), Tw.D(X[0], -0.1), 0.06, 6.1);
      // teli: pannelli per campata, con gli strappi (dentro si vedono le finestre vuote del rudere) e i lembi pendenti
      const blk = ['#1b1d1c', '#222423', '#191a1a', '#262827'].map((c) => new THREE.MeshStandardMaterial({ map: tx.netBlk, color: c, side: THREE.DoubleSide, roughness: 0.95 }));
      const grn = new THREE.MeshStandardMaterial({ map: tx.netGrn, color: '#6c9e78', transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 });
      const M0 = Tw.M();
      const netP = (cx, cy, cz, w, h, mat, tilt = 0, rotY = 0) => { if (w < 0.03 || h < 0.03) return; const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.6, uv.getY(i) * h / 0.6);
        if (tilt) { g.translate(0, -h / 2, 0); g.rotateX(tilt); g.translate(0, h / 2, 0); }
        const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.matrix.copy(M0).multiply(new THREE.Matrix4().makeTranslation(cx, cy, cz)).multiply(new THREE.Matrix4().makeRotationY(rotY)); scene.add(m); };
      const netQ = (x0, x1, y0, y1, z, mat, tilt = 0) => netP((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, mat, tilt);
      const TEAR = [[5.2, 6.5, 1.4, 2.5], [7.5, 8.5, 1.6, 2.4], [9.4, 10.3, 0.0, 0.5]], ZN = ZO + 0.05, YB = 4.0, YN = 6.15, XG = 4.95;
      for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1], mat = blk[i % 4];
        const tr = TEAR.filter((t) => t[1] > a && t[0] < b);
        if (!tr.length) { netQ(a, b, 0.12, YB, ZN, mat); continue; }
        const t = tr[0], ta = Math.max(a, t[0]), tb = Math.min(b, t[1]);
        netQ(a, ta, 0.12, YB, ZN, mat); netQ(tb, b, 0.12, YB, ZN, mat); netQ(ta, tb, t[3], YB, ZN, mat); netQ(ta, tb, 0.12, Math.max(0.12, t[2]), ZN, mat);
        if (t[2] > 0.3) netQ(ta, Math.min(tb, ta + 0.45), t[3] - 0.55, t[3], ZN + 0.02, mat, 0.35); }
      netQ(X[0], XG, YB, YN, ZN, blk[2]); netQ(XG, X[X.length - 1], YB, YN, ZN, grn); // davanti alla torre il telo nero arriva in cima, sopra il rudere la rete verde
      netP(X[0], YN / 2 + 0.06, ZN / 2, ZN, YN - 0.12, blk[1], 0, Math.PI / 2); netP(X[X.length - 1], (0.12 + YB) / 2, ZN / 2, ZN, YB - 0.12, blk[1], 0, Math.PI / 2); netP(X[X.length - 1], (YB + YN) / 2, ZN / 2, ZN, YN - YB, grn, 0, Math.PI / 2); // risvolti
      for (const [x0, x1, y0, y1] of [[3.3, 3.5, 2.6, 4.2], [8.6, 8.75, 0.8, 4.2]]) netQ(x0, x1, y0, y1, ZN + 0.01, blk[3]); // pieghe
      aPlane(Tw.M(), 3.85, 1.25, ZN + 0.02, 3.0, 0.94, tx.tag); // scritta a spray (generica)
    }
    // --- striscia di ghiaia davanti, rete verde e recinzione arancione sul campo a est, palo della luce coi fili
    pavePoly(Tw, [[-0.7, 0.0], [10.6, 0.0], [10.6, edgeT(10.6) - 0.05], [-0.7, edgeT(-0.7) - 0.05]], 0.035, '#8f897d', 'pebble');
    weeds(Tw, -0.6, 10.4, 1.0, 1.7, 16, 0.6);
    meshFence([Tw.D(-0.5, 1.25), Tw.D(-9.2, edgeT(-9.2) - 0.45)], 1.45);
    fenceNet(Tw, -14.2, -9.4, edgeT(-11.8) - 0.4, 1.1, 0.05);
    kit.base = Tw.M(); for (const [x, h] of [[-5.2, 1.1], [-6.6, 0.95], [-8.1, 1.05]]) { kit.box('matte', '#6e5a44', x - 0.05, x + 0.05, 0, h, 0.7, 0.8); } kit.box('matte', '#76624b', -8.1, -5.2, 0.5, 0.58, 0.74, 0.8); kit.box('matte', '#76624b', -6.6, -5.2, 0.85, 0.92, 0.74, 0.8); I0(); // vecchio steccato
    const pT = [-6.4, edgeT(-6.4) - 0.5], pR = [-3.75, 2.45]; // pali: sul campo e all'angolo del passo carraio della palazzina
    { kit.base = Tw.M(); const g = new THREE.CylinderGeometry(0.07, 0.12, 9.0, 8); g.translate(pT[0], 4.5, pT[1]); kit.add('matte', g, '#a6a39a'); kit.box('metal', '#5a5c5c', pT[0] - 0.5, pT[0] + 0.5, 8.3, 8.36, pT[1] - 0.04, pT[1] + 0.04); I0();
      const d = Tw.D(...pT); col.addPolygon(boxPolyRot(d[0], -d[1], 0.2, 0.2, 0), 9); }
    const bdR2 = B.get(MC_ROSSA);
    if (bdR2) { const Pm = frame([162.3, 125.9], unit([162.3, 125.9], [153.7, 118.1]));
      kit.base = Pm.M(); const g = new THREE.CylinderGeometry(0.06, 0.1, 8.2, 8); g.translate(pR[0], 4.1, pR[1]); kit.add('matte', g, '#a3a097'); kit.box('metal', '#5a5c5c', pR[0] - 0.45, pR[0] + 0.45, 7.55, 7.6, pR[1] - 0.04, pR[1] + 0.04); I0();
      const d = Pm.D(...pR); col.addPolygon(boxPolyRot(d[0], -d[1], 0.17, 0.17, 0), 8);
      const W3 = (F, x, y, z) => { const p = F.D(x, z); return [p[0], y, -p[1]]; };
      for (const dx of [-0.42, 0.42]) wireSpan(W3(Pm, pR[0] + dx, 7.65, pR[1]), W3(Tw, pT[0] - dx, 8.4, pT[1]), 0.6);
      wireSpan(W3(Pm, pR[0] + 0.4, 7.62, pR[1]), W3(Pm, 0.35, 6.55, 0.05), 0.4, 0.009); // allaccio alla palazzina
      meshFence([Pm.D(-3.55, 2.75), Pm.D(-8.8, 2.4), Tw.D(10.3, 1.0)], 1.45); } // rete verde del prato fra il passo carraio e il ponteggio
    bdTw.h = HEIGHTS[MC_TORRE]; if (bdTw.collider) bdTw.collider.height = bdTw.h;
  }

  // ======================================================== casa rossa coi poggioli verdi fra la casetta gialla e l'ottica (OSM 367670160, rilievo Street View 2025):
  //   tre piani d'intonaco rosso mattone, due poggioli lunghi su tutta la facciata con la ringhiera verde scuro a bacchette fitte,
  //   a sinistra le porte-finestre col telaio marrone a quadrotti, a destra le finestre con gli avvolgibili chiari; piano terra con il vano buio,
  //   due portoncini di legno e la finestra con l'inferriata bianca; gronda profonda col sottogronda chiaro. Nessun cancello: piazzale in autobloccanti
  //   fino al marciapiede, con la rastrelliera e l'auto in sosta davanti alla casetta gialla. Sul retro il corpo lungo più basso.
  const bdV = B.get(MC_VERDE);
  if (bdV) {
    const A = [162.3, 125.9], Pm = frame(A, unit(A, [153.7, 118.1])), M = Pm.M(0, -2.95), X0 = 14.93, X1 = 21.6, H = 8.75; // terna della palazzina rossa; facciata a z -2,95
    const RV = '#c4513b', GRN = '#4b6a52', WD = '#5f3823', BRN = '#4a2e1f', SL = '#cfcac0';
    const edgeC = (x) => 3.47 + 0.066 * x;
    bodyF(Pm, [[X0, -3.25], [21.55, -3.2], [21.88, -11.47], [15.06, -11.4]], 0, H, RV);
    const BK = [[15.06, -11.4], [21.88, -11.47], [23.23, -11.33], [23.09, -14.29], [28.37, -22.2], [19.97, -27.38], [18.31, -25.11], [20.07, -23.92], [15.06, -14.96]];
    bodyF(Pm, BK, 0, 6.4, '#d48a5e'); polyRoof(Pm, BK, 6.4, 1.3, '#8f5a46', '#e3ddd0', '#4a4440');
    hipRoof(kit, 'roof', '#7d5444', { M: Pm.M((X0 + X1) / 2, -7.2), L: X1 - X0 + 0.3, W: 8.5 }, H, { eave: 0.95, pitch: 0.33 }); I0();
    kit.base = M; kit.box('matte', '#e4dfd4', X0 - 0.3, X1 + 0.3, H - 0.36, H - 0.3, 0, 0.92); kit.box('matte', '#4d443c', X0 - 0.3, X1 + 0.3, H - 0.44, H - 0.26, 0.9, 0.97); // sottogronda chiaro e frontalino
    // ---- piano terra
    clearHoles(); kit.base = M;
    hole(15.95, 16.85, 0, 2.3); kit.box('dark', '#151515', 15.95, 16.85, 0, 2.3, -0.31, -0.29); kit.box('matte', '#8f8a82', 15.95, 16.85, 0, 0.04, -0.31, 0); // vano buio
    for (const [a, b, c, gl] of [[17.2, 18.1, WD, '#2e3438'], [18.35, 19.15, '#553019', '#3c5a8a']]) { hole(a, b, 0, 2.35); kit.box('matte', c, a, b, 0, 2.35, -0.16, -0.12);
      kit.box('glass', gl, a + 0.18, b - 0.18, 1.25, 2.0, -0.12, -0.11); for (const y of [0.35, 1.0]) kit.box('matte', BRN, a + 0.12, b - 0.12, y, y + 0.5, -0.12, -0.1);
      kit.box('metal', '#c9b46a', b - 0.16, b - 0.11, 1.0, 1.12, -0.12, -0.08); surround(a, b, 0, 2.35, '#d9d3c6', 0.08, 0.03); kit.box('matte', SL, a - 0.1, b + 0.1, 0, 0.06, 0, 0.3); }
    win(20.2, 0.55, 2.4, 1.2, { n: 2, frame: BRN, glass: '#2f383d', sillc: SL, curtain: '#e6e1d6' }); kit.base = M;
    for (let x = 19.66; x < 20.75; x += 0.11) kit.box('metal', '#f0efea', x - 0.012, x + 0.012, 0.55, 2.4, 0.02, 0.045); for (const y of [0.75, 2.2]) kit.box('metal', '#f0efea', 19.6, 20.8, y - 0.015, y + 0.015, 0.02, 0.045); // inferriata bianca
    kit.box('metal', '#9a9c9e', 15.05, 15.62, 0.95, 1.5, 0, 0.16); for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) kit.box('dark', '#2b2b2b', 15.1 + j * 0.26, 15.3 + j * 0.26, 1.05 + k * 0.15, 1.07 + k * 0.15, 0.16, 0.165); // cassette delle lettere
    kit.box('matte', '#f4f4f2', 21.15, 21.45, 1.45, 1.85, 0, 0.02); kit.box('matte', '#c8262c', 21.2, 21.4, 1.55, 1.75, 0.02, 0.025); kit.box('matte', '#2c5aa0', 21.24, 21.36, 1.59, 1.71, 0.025, 0.03); // divieto di sosta
    kit.box('metal', '#b7b9bb', 19.3, 19.48, 1.2, 1.55, 0, 0.04); // citofono
    const lampR = (x, y) => { kit.box('metal', '#3a3a3a', x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, 0.1); const g = new THREE.SphereGeometry(0.1, 10, 8); g.translate(x, y, 0.15); kit.add('matte', g, '#f2efe4'); };
    lampR(19.28, 2.55); lampR(17.95, 4.95); lampR(17.95, 7.8);
    // ---- primo e secondo piano: porte-finestre a quadrotti, finestre con gli avvolgibili chiari
    for (const [yb, ytop] of [[3.05, 5.3], [5.95, 8.1]]) {
      const pa = 16.3, pb = 17.5; hole(pa, pb, yb, ytop); kit.box('glass', '#2b3236', pa, pb, yb, ytop, -0.12, -0.1);
      for (const x of [pa, (pa + pb) / 2 - 0.03, pb - 0.06]) kit.box('matte', BRN, x, x + 0.06, yb, ytop, -0.1, -0.04);
      for (let y = yb; y <= ytop + 0.01; y += (ytop - yb) / 4) kit.box('matte', BRN, pa, pb, y - 0.03, y + 0.03, -0.1, -0.05);
      win(19.6, yb + 0.7, ytop, 2.1, { n: 2, frame: '#f2f0ea', glass: '#2f383d', roll: 0.55, rollc: '#d9d1c0', sill: false }); kit.base = M;
      kit.box('matte', '#ddd5c4', 18.55, 20.65, ytop, ytop + 0.2, -0.04, 0.0);
    }
    band(M, X0, X1, -0.1, H, RV);
    kit.base = M; pipe(15.0, H - 0.4, '#7d8083', 0.1); pipe(21.48, H - 0.4, '#7d8083', 0.1);
    kit.box('plaster', '#a8473a', X0, X1, 0, 0.45, 0, 0.008); // umidità al piede
    // poggioli lunghi: soletta col frontalino, ringhiera verde scuro a bacchette fitte, fianchi, vasi
    for (const y of [3.05, 5.95]) {
      kit.box('matte', SL, 15.85, X1 - 0.08, y - 0.2, y, 0, 1.2); kit.box('matte', '#b9b3a8', 15.85, X1 - 0.08, y - 0.24, y - 0.2, 1.05, 1.2);
      fk.railing(15.9, X1 - 0.12, y, 1.0, 1.14, GRN, { step: 0.085 }); kit.box('metal', GRN, 15.88, X1 - 0.1, y + 0.95, y + 1.02, 1.08, 1.2);
      kit.box('metal', GRN, 15.9, X1 - 0.12, y + 0.42, y + 0.45, 1.12, 1.16);
      for (const x of [15.92, X1 - 0.14]) fk.railingZ(x, 0.05, 1.14, y, 1.0, GRN, { step: 0.085 });
      kit.base = M;
    }
    for (const [x, y] of [[20.9, 3.05], [16.1, 5.95]]) { const p = new THREE.CylinderGeometry(0.16, 0.12, 0.3, 10); p.translate(x, y + 0.15, 0.85); kit.add('matte', p, '#a85a3a'); const f = new THREE.IcosahedronGeometry(0.22, 0); f.translate(x, y + 0.42, 0.85); kit.add('leaf', f, '#55803a'); }
    kit.box('metal', '#aeb0b2', 15.98, 16.04, 3.15, 3.05 + 0.95, 1.0, 1.08); // stendino
    I0();
    // ---- piazzale in autobloccanti, rastrelliera, auto davanti alla casetta gialla, cavo teso lungo le facciate
    pavePoly(Pm, [[X0, -2.95], [21.45, -2.85], [21.45, edgeC(21.45) - 0.05], [X0, edgeC(X0) - 0.05]], 0.043, '#9a948a');
    kit.base = Pm.M(); for (let k = 0; k < 3; k++) { const x = 16.0 + k * 0.45, t = new THREE.TorusGeometry(0.3, 0.02, 5, 12, Math.PI); t.rotateY(Math.PI / 2); t.translate(x, 0.3, -1.8); kit.add('metal', t, '#9aa0a4'); } kit.box('metal', '#9aa0a4', 15.95, 17.0, 0.02, 0.05, -2.12, -2.08); I0();
    { const d = Pm.D(13.3, 0.55), dir = [0.672, -0.741], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel('#8fa3b8'); // di muso verso la casa, come nella foto
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); }
    { const W3 = (x, y, z) => { const p = Pm.D(x, z); return [p[0], y, -p[1]]; };
      wireSpan(W3(11.4, 6.45, 0.12), W3(21.4, 6.95, -2.83), 0.25, 0.012); // linea fissata alle facciate, dalla palazzina rossa all'ottica
      kit.base = Pm.M(); for (const [x, y, z] of [[11.4, 6.45, 0.0], [21.4, 6.95, -2.95]]) kit.box('metal', '#3a3a3a', x - 0.03, x + 0.03, y - 0.06, y + 0.02, z, z + 0.14); I0(); }
    bdV.h = HEIGHTS[MC_VERDE]; if (bdV.collider) bdV.collider.height = bdV.h;
  }

  // ======================================================== casa rurale diroccata sul campo di fronte alla pizzeria (non mappata, rilievo Street View 2025):
  //   due piani d'intonaco grigio scrostato coi mattoni a vista, finestre del primo piano a gelosia di mattoni, porte e finestre vuote con le inferriate,
  //   tetto a capanna sfondato invaso dall'edera (con un alberello cresciuto sul colmo), metà ovest sommersa dall'edera; davanti la rete su paletti,
  //   attorno il campo arato coi tutori; a ovest, verso la torre, il cancello in ferro nero accanto ai cancelli arancioni; a est la carrareccia
  //   con il muretto e la ringhiera nera da una parte e lo steccato di legno dall'altra; pali della luce lungo il campo coi fili verso la pizzeria
  const RA = [151.73, 130.69], RU = [0.751, 0.6603], RN = [-0.6603, 0.751];
  const rd = (s, d) => [RA[0] + s * RU[0] + d * RN[0], RA[1] + s * RU[1] + d * RN[1]]; // asse di via Marconi spostato: s lungo, d verso nord
  {
    const Fr = frame(rd(53.5, -15), unit(rd(53.5, -15), rd(39.4, -15))), LR = 14.1, DR = 7.0, HR = 5.6; // x da est a ovest, z verso la strada
    const PLR = '#b7b2a8', BRK = '#8c6352', IVY = ['#2f4a22', '#3b5a2a', '#46682f', '#34502a', '#55763a'];
    const ivy = (M, x0, x1, y0, y1, z, n, s = 0.45) => { kit.base = M; for (let k = 0; k < n; k++) { const g = new THREE.IcosahedronGeometry(s * (0.6 + r() * 0.8), 0); g.scale(1, 0.85, 0.5); g.translate(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), z + r() * 0.12); kit.add('leaf', g, IVY[k % 5]); } I0(); };
    const gelosia = (a, b, y0, y1) => { // finestra a gelosia: mattoni sfalsati con i vuoti, fondo buio
      hole(a, b, y0, y1); kit.box('dark', '#1c1a18', a, b, y0, y1, -0.4, -0.38);
      for (let j = 0, y = y0 + 0.03; y < y1 - 0.08; y += 0.12, j++) for (let x = a + (j % 2 ? 0.11 : 0.02); x < b - 0.1; x += 0.19) kit.box('oldbrick', ['#86604f', '#7b5646', '#8f6855'][(j + Math.round(x * 10)) % 3], x, x + 0.1, y, y + 0.055, -0.3, -0.12);
      surround(a, b, y0, y1, '#a9a397', 0.08, 0.03); kit.box('matte', '#a39d91', a - 0.1, b + 0.1, y0 - 0.06, y0, 0, 0.1); };
    const vano = (a, b, y0, y1, bars) => { hole(a, b, y0, y1); kit.box('dark', '#171615', a, b, y0, y1, -0.4, -0.38); surround(a, b, y0, y1, '#a9a397', 0.08, 0.03);
      if (bars) for (let x = a + 0.1; x < b - 0.05; x += 0.13) kit.box('metal', '#3a2e26', x - 0.012, x + 0.012, y0, y1, -0.12, -0.09); if (y0 > 0.3) kit.box('matte', '#a39d91', a - 0.1, b + 0.1, y0 - 0.06, y0, 0, 0.1); };
    bodyF(Fr, [[0.4, -0.4], [LR, -0.4], [LR, -DR], [0.4, -DR]], 0, HR, '#aaa59b');
    hipRoof(kit, 'roof', '#8a5d4a', { M: Fr.M(4.8, -DR / 2), L: 9.6, W: DR }, HR, { eave: 0.35, pitch: 0.45, gable: true, gableMat: 'plaster', gableColor: PLR }); I0();
    // facciata sulla strada
    kit.base = Fr.M(); clearHoles();
    gelosia(0.88, 1.53, 3.85, 5.15); gelosia(2.65, 3.35, 3.85, 5.15); gelosia(5.08, 5.93, 3.85, 5.15); gelosia(10.95, 11.65, 3.85, 5.15);
    hole(8.2, 9.2, 3.7, 5.2); kit.box('dark', '#1c1a18', 8.2, 9.2, 3.7, 5.2, -0.4, -0.38); for (const x of [8.2, 8.66, 9.12]) kit.box('matte', '#4a3a2c', x, x + 0.08, 3.7, 5.2, -0.2, -0.12); for (const y of [3.7, 4.42, 5.12]) kit.box('matte', '#4a3a2c', 8.2, 9.2, y, y + 0.08, -0.2, -0.12);
    { const g = new THREE.BoxGeometry(0.45, 1.3, 0.04); g.translate(-0.22, 0, 0); g.rotateY(0.7); g.translate(8.2, 4.45, 0.05); kit.add('matte', g, '#5a4634'); } // anta scardinata
    kit.base = Fr.M(); kit.box('matte', '#a39d91', 8.1, 9.3, 3.64, 3.7, 0, 0.1);
    vano(0.88, 1.53, 0.6, 2.3, true); vano(2.6, 3.4, 0, 2.3); vano(5.08, 5.93, 0.75, 2.3, true); vano(8.4, 9.0, 0.85, 2.2); vano(10.85, 11.75, 0, 2.3);
    kit.base = Fr.M(); for (let k = 0; k < 7; k++) kit.box('matte', '#5d4532', 2.65, 3.35, 0.1 + k * 0.3, 0.25 + k * 0.3, -0.36, -0.33); // assi inchiodate nel vano
    band(Fr.M(), 0, LR, -0.1, HR, PLR, -0.4, 0);
    kit.base = Fr.M();
    for (const [a, b, y0, y1] of [[1.8, 2.5, 2.6, 3.5], [3.6, 4.9, 0.2, 1.4], [6.3, 7.9, 2.5, 3.4], [9.6, 10.6, 0.3, 2.0], [0.0, 0.7, 4.4, 5.3], [6.6, 7.4, 4.7, 5.5]]) { kit.box('oldbrick', BRK, a, b, y0, y1, 0, 0.006); for (let y = y0 + 0.07; y < y1; y += 0.075) kit.box('matte', '#b9a99a', a, b, y, y + 0.012, 0.006, 0.008); } // intonaco caduto
    for (const [a, b, y0, y1, c] of [[0, LR, 0, 0.75, '#8a877c'], [1.55, 1.75, 1.2, 5.4, '#9a958a'], [4.3, 4.5, 2.4, 5.5, '#9d988d'], [7.0, 7.3, 0.8, 5.5, '#938f84'], [0, LR, 5.3, HR, '#9e998e']]) patch(a, b, y0, y1, c, 0.01);
    kit.box('matte', '#a8a296', -0.05, LR, HR - 0.25, HR, 0, 0.12); // cornicione semplice
    // fianco est col timpano
    const Fre = frame(Fr.D(0, -DR), unit(Fr.D(0, -DR), Fr.D(0, 0)));
    kit.base = Fre.M(); clearHoles(); gelosia(3.0, 3.7, 4.0, 5.0); vano(1.6, 2.3, 0.9, 2.1, true);
    band(Fre.M(), 0, DR - 0.4, -0.1, HR, PLR, -0.4, 0); kit.base = Fre.M(); kit.box('oldbrick', BRK, 4.6, 5.8, 1.1, 2.4, 0, 0.006); patch(0, DR - 0.4, 0, 0.7, '#8a877c', 0.01); I0();
    // edera: metà ovest sommersa, tetto invaso, tralci sulla facciata; alberello sul colmo
    ivy(Fr.M(), 9.6, LR, 0, HR, 0.0, 120, 0.5); ivy(Fr.M(), 6.9, 7.6, 0.3, HR, 0.0, 22, 0.3); ivy(Fr.M(), 12.0, LR + 0.3, 0, 3.0, 0.15, 25, 0.6);
    kit.base = Fr.M();
    for (let k = 0; k < 150; k++) { const x = 1.6 + r() * (LR - 1.4), z = -r() * DR, yr = HR - 0.16 + (DR / 2 + 0.35 - Math.abs(z + DR / 2)) * 0.45, s = 0.4 + r() * 0.55; const g = new THREE.IcosahedronGeometry(s, 0); g.scale(1, 0.7, 1); g.translate(x, (x > 9.6 ? HR + 0.4 + r() * 1.4 : yr) + s * 0.25, z); kit.add('leaf', g, IVY[k % 5]); }
    for (const [x, y, z] of [[5.6, 7.05, -3.4], [9.8, 6.4, -2.6]]) { const t = new THREE.CylinderGeometry(0.05, 0.08, 1.8, 6); t.translate(x, y + 0.9, z); kit.add('matte', t, '#5a4a3a'); for (let k = 0; k < 14; k++) { const g = new THREE.IcosahedronGeometry(0.3 + r() * 0.25, 0); g.translate(x + (r() - 0.5) * 1.6, y + 1.5 + r() * 1.3, z + (r() - 0.5) * 1.4); kit.add('leaf', g, ['#5f8a3a', '#6f9a42', '#4f7a34'][k % 3]); } } // alberelli sul tetto
    I0(); col.addPolygon(Fr.W([[0, 0], [LR, 0], [LR, -DR], [0, -DR]]), HR);
    // rete su paletti di legno davanti alla facciata
    meshFence([Fr.D(-0.8, 1.5), Fr.D(LR + 0.6, 1.5)], 1.2, '#6b5843', tx.wire);
    // campo arato coi tutori, margine fiorito lungo la ciclabile
    { const P = [rd(25.2, -9.4), rd(66.6, -9.4), rd(66.6, -32), rd(25.2, -32)], g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))));
      const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) { const x = pos.getX(i), y = pos.getY(i); uv.setXY(i, (x * RU[0] + y * RU[1]) / 3, (x * RN[0] + y * RN[1]) / 3); }
      g.rotateX(-Math.PI / 2); g.translate(0, 0.025, 0); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.soil, roughness: 1 })); m.receiveShadow = true; scene.add(m); }
    for (let k = 0; k < 34; k++) { const s = 26 + r() * 40, d = -11 - r() * 19; if (s > 38.5 && s < 55 && d < -12.5 && d > -23) continue; const p = rd(s, d), h = 0.8 + r() * 0.8, g = new THREE.CylinderGeometry(0.02, 0.025, h, 5); g.rotateZ((r() - 0.5) * 0.15); g.translate(p[0], h / 2, -p[1]); kit.add('matte', g, '#7a6248'); }
    for (let k = 0; k < 90; k++) { const p = rd(26 + r() * 40, -8.0 - r() * 1.3), g = new THREE.IcosahedronGeometry(0.05 + r() * 0.03, 0); g.translate(p[0], 0.12, -p[1]); kit.add('leaf', g, r() < 0.75 ? '#f2f2ea' : '#e8d44a'); }
    // cancello in ferro nero fra i cancelli arancioni e la casa, col palo di cemento
    { const a = rd(40.9, -8.8), b = rd(38.65, -8.8), Fg2 = frame(a, unit(a, b)); kit.base = Fg2.M();
      fk.railing(0.1, 2.15, 0.05, 1.3, 0, '#1d1d1d', { step: 0.11 }); kit.box('metal', '#1d1d1d', 0.1, 2.15, 0.65, 0.68, -0.02, 0.02);
      kit.box('metal', '#1d1d1d', 0.0, 0.08, 0, 1.45, -0.04, 0.04); kit.box('matte', '#a9a59c', 2.15, 2.4, 0, 1.6, -0.12, 0.12); I0(); lineCol(a, b, 0.06, 1.4); }
    // carrareccia verso il retro: muretto con la ringhiera nera a ovest, steccato di legno a est
    { const P = [rd(68.0, -9.4), rd(71.6, -9.4), rd(71.6, -33), rd(68.0, -33)]; pavePoly({ D: (x, z) => [x, z] }, P, 0.03, '#5f5345', 'matte');
      const a = rd(67.8, -9.8), b = rd(67.8, -30), Fw2 = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = Fw2.M();
      kit.box('matte', '#b4afa5', 0, L, 0, 0.5, -0.1, 0.1); kit.box('matte', '#c2bdb3', 0, L, 0.5, 0.55, -0.12, 0.12); fk.railing(0, L, 0.55, 0.95, 0, '#1f1f1f', { step: 0.12 });
      for (let x = 0; x < L; x += 2.5) kit.box('metal', '#1f1f1f', x - 0.03, x + 0.03, 0.55, 1.55, -0.03, 0.03); I0(); lineCol(a, b, 0.12, 1.5);
      const c = rd(71.8, -9.8), e = rd(71.8, -26), Fw3 = frame(c, unit(c, e)), L3 = Math.hypot(e[0] - c[0], e[1] - c[1]); kit.base = Fw3.M();
      for (const y of [0.3, 0.85]) kit.box('matte', '#7c6a52', 0, L3, y, y + 0.07, -0.05, -0.02);
      for (let x = 0.05; x < L3; x += 0.13) kit.box('matte', ['#8a7860', '#7f6e57', '#93816a'][Math.round(x * 7) % 3], x - 0.04, x + 0.04, 0, 1.0 + (Math.round(x * 13) % 3) * 0.03, -0.02, 0.0);
      for (let x = 0; x < L3; x += 2.0) kit.box('matte', '#6a5a46', x - 0.05, x + 0.05, 0, 1.15, -0.1, -0.02); I0(); lineCol(c, e, 0.08, 1.1); }
  }

  // ======================================================== villette a schiera beige a est della pizzeria (OSM 367670291, portico 367674929; rilievo Street View 2025):
  //   tre alloggi sfalsati, intonaco beige, avvolgibili rosso scuro, tettoie in coppi sopra il piano terra e il primo piano, tetti a padiglione coi comignoli;
  //   davanti i giardini (olivo, acero rosso, bosso) e il muretto di cemento coi fiori; cancelli (da ovest): passo carraio aperto col cancello grigio
  //   scorrevole e il pilastro della posta, cancelletto rosso, cancello carraio rosso della rampa ai garage, cancelletto verde col pilastro bianco;
  //   lungo il muretto la sosta in linea con due auto
  const bdS = B.get(MC_SCHIERA);
  if (bdS) {
    const O = [184.3, 185.9], Fc = frame(O, unit(O, [190.4, 187.2])); // x da ovest a est, z verso la strada (sud)
    const BEI = '#ead5b3', BEI2 = '#dcc5a2', ROL = '#7c3426', TIL = '#b45a3c', FR = '#f3eee4', WD = '#6b4029', ROOF = '#a85b42';
    const ze = (x) => 19.17 - 0.558 * x, zw = (x) => 16.2 - 0.558 * x; // bordo di via Marconi e muretto nella terna
    const HU = 8.4, HW = 6.0;
    bodyF(Fc, [[0, -0.3], [6.3, -0.3], [6.3, -18.6], [0.06, -18.49]], 0, HW, BEI);
    bodyF(Fc, [[6.3, -4.65], [11.07, -4.65], [11.07, -16.2], [14.29, -16.18], [14.38, -22.39], [9.87, -22.33], [9.63, -18.81], [6.3, -18.6]], 0, HU, BEI);
    bodyF(Fc, [[11.07, -6.25], [17.85, -6.25], [17.7, -16.37], [11.07, -16.2]], 0, HU, BEI);
    bodyF(Fc, [[-0.82, 2.4], [7.04, 2.4], [7.04, -0.3], [-0.82, -0.3]], 0, 2.75, BEI2); // portico chiuso davanti all'alloggio ovest
    hipRoof(kit, 'roof', ROOF, { M: Fc.M(3.15, -9.3, Math.PI / 2), L: 18.6, W: 6.3 }, HW, { eave: 0.7, pitch: 0.4 }); I0();
    hipRoof(kit, 'roof', ROOF, { M: Fc.M(8.68, -11.6, Math.PI / 2), L: 13.95, W: 4.77 }, HU, { eave: 0.7, pitch: 0.4 }); I0();
    hipRoof(kit, 'roof', ROOF, { M: Fc.M(12.0, -19.3, Math.PI / 2), L: 6.2, W: 4.75 }, HU - 0.3, { eave: 0.6, pitch: 0.4 }); I0();
    hipRoof(kit, 'roof', '#a55a40', { M: Fc.M(14.46, -11.3, Math.PI / 2), L: 10.1, W: 6.78 }, HU, { eave: 0.75, pitch: 0.4 }); I0();
    kit.base = Fc.M();
    for (const [x, z, t] of [[2.0, -12.0, 8.0], [4.6, -5.0, 7.4], [8.0, -9.5, 10.2], [10.2, -15.0, 10.0], [13.5, -9.2, 10.3], [16.3, -13.8, 10.0]]) { kit.box('plaster', BEI, x - 0.3, x + 0.3, t - 2.2, t, z - 0.3, z + 0.3); kit.box('matte', '#8e7b66', x - 0.42, x + 0.42, t, t + 0.08, z - 0.42, z + 0.42); kit.box('plaster', BEI, x - 0.1, x + 0.1, t + 0.08, t + 0.3, z - 0.1, z + 0.1); kit.box('matte', '#8e7b66', x - 0.3, x + 0.3, t + 0.3, t + 0.36, z - 0.3, z + 0.3); }
    I0();
    const winR = (xc, y0, y1, w, roll) => { win(xc, y0, y1, w, { n: 2, frame: FR, glass: '#36404a', roll, rollc: ROL, sillc: '#d7cdb9' }); kit.box('matte', '#d7cbb4', xc - w / 2 - 0.04, xc + w / 2 + 0.04, y1, y1 + 0.24, -0.02, 0.02); };
    const canopy = (M, x0, x1, y, d) => { kit.base = M; const g = new THREE.BoxGeometry(x1 - x0, 0.1, d); g.rotateX(0.3); g.translate((x0 + x1) / 2, y - Math.sin(0.3) * d / 2, d / 2); kit.add('roof', g, TIL);
      kit.box('matte', '#d9cdb6', x0, x1, y - Math.sin(0.3) * d - 0.18, y - Math.sin(0.3) * d + 0.02, d - 0.06, d + 0.02); for (const x of [x0 + 0.1, x1 - 0.2]) kit.box('matte', '#cdbd9f', x, x + 0.1, y - 0.25, y - 0.05, 0, d * 0.8); };
    const parapet = (M, x0, x1, y, d) => { kit.base = M; kit.box('matte', '#d9c8a8', x0, x1, y - 0.18, y, 0, d); kit.box('plaster', BEI, x0, x1, y, y + 0.95, d - 0.14, d); for (const x of [x0, x1 - 0.14]) kit.box('plaster', BEI, x, x + 0.14, y, y + 0.95, 0, d); kit.box('matte', '#efe6d4', x0 - 0.02, x1 + 0.02, y + 0.95, y + 1.02, -0.02, d + 0.03); };
    // alloggio ovest: portico con la finestrella, la vetrata con l'avvolgibile, la basculante di legno; sopra due finestre
    { const Mp = Fc.M(0, 2.7); kit.base = Mp; clearHoles(); winR(0.05, 0.9, 2.1, 0.7, 0.3); winR(2.9, 0.75, 2.2, 2.0, 0.35); fk.roller(4.85, 6.7, 2.25, WD, { frame: '#d9cdb6' });
      band(Mp, -0.82, 7.04, -0.1, 2.75, BEI2); kit.base = Mp; kit.box('matte', '#b9ad98', -0.82, 7.04, 0, 0.3, 0, 0.03); canopy(Mp, -1.05, 7.3, 3.2, 0.55);
      const Fpw = frame(Fc.D(-0.82, -0.3), unit(Fc.D(-0.82, -0.3), Fc.D(-0.82, 2.7))); kit.base = Fpw.M(); clearHoles(); band(Fpw.M(), 0, 3.0, -0.1, 2.75, BEI2); kit.box('matte', '#b9ad98', 0, 3.0, 0, 0.3, 0, 0.03);
      const Mw = Fc.M(); kit.base = Mw; clearHoles(); winR(1.4, 3.6, 5.0, 1.4, 0.35); winR(4.3, 3.6, 5.0, 1.6, 0.5); band(Mw, 0, 6.3, 2.75, HW, BEI); }
    // alloggio centrale: piano terra con la porta e la vetrata, tettoia in coppi, primo piano col poggiolo pieno, seconda tettoia, finestre del sottotetto
    { const Mm = Fc.M(0, -4.35); kit.base = Mm; clearHoles();
      hole(6.95, 7.9, 0, 2.3); kit.box('matte', WD, 6.95, 7.9, 0, 2.3, -0.14, -0.1); kit.box('glass', '#2e3438', 7.15, 7.7, 1.2, 2.05, -0.1, -0.09); surround(6.95, 7.9, 0, 2.3, FR, 0.08, 0.03);
      winR(9.6, 0.8, 2.25, 1.7, 0.4); winR(7.7, 3.4, 5.3, 1.3, 0.5); winR(9.9, 3.75, 5.2, 1.0, 0.3); winR(8.7, 6.5, 7.7, 1.2, 0.45);
      band(Mm, 6.3, 11.07, -0.1, HU, BEI); canopy(Mm, 6.2, 11.15, 3.1, 1.05); parapet(Mm, 6.9, 10.6, 3.25, 0.95); canopy(Mm, 6.2, 11.15, 6.05, 0.75); I0(); }
    // alloggio est: il più arretrato, vetrate col'avvolgibile, porta, tettoia; poggiolo pieno al primo piano; fianco est alto con le finestre strette
    { const Me = Fc.M(0, -5.95); kit.base = Me; clearHoles();
      winR(12.2, 0.8, 2.25, 1.6, 0.45); hole(13.55, 14.4, 0, 2.3); kit.box('matte', WD, 13.55, 14.4, 0, 2.3, -0.14, -0.1); surround(13.55, 14.4, 0, 2.3, FR, 0.08, 0.03); winR(15.6, 0.8, 2.25, 1.4, 0.4); winR(17.1, 0.9, 2.2, 0.6, 0.2);
      winR(12.6, 3.4, 5.3, 1.3, 0.55); winR(15.2, 3.4, 5.3, 1.3, 0.5); winR(14.0, 6.45, 7.7, 1.2, 0.4);
      band(Me, 11.07, 17.85, -0.1, HU, BEI); canopy(Me, 11.0, 17.95, 3.1, 1.15); parapet(Me, 11.7, 16.4, 3.25, 1.0); canopy(Me, 11.0, 17.95, 6.05, 0.8); I0();
      const Fce = frame(Fc.D(17.85, -6.25), unit(Fc.D(17.85, -6.25), Fc.D(17.7, -16.37))); kit.base = Fce.M(); clearHoles();
      for (const [x, y0, y1, w] of [[0.9, 3.4, 5.0, 0.5], [2.2, 3.4, 5.0, 0.5], [3.7, 6.3, 7.6, 0.5], [1.6, 0.9, 2.2, 0.8]]) win(x, y0, y1, w, { n: 1, frame: FR, glass: '#36404a', sillc: '#d7cdb9' });
      band(Fce.M(), 0, 10.1, -0.1, HU, BEI); kit.base = Fce.M(); pipe(4.6, HU - 0.3, '#8a7f72', 0.1); I0();
      const Fcw = frame(Fc.D(0.06, -18.49), unit(Fc.D(0.06, -18.49), Fc.D(0, -0.3))); kit.base = Fcw.M(); clearHoles();
      for (const x of [6.0, 11.0, 15.5]) winR(x, 3.6, 5.0, 1.0, 0.4); winR(9.0, 0.9, 2.2, 1.0, 0.5); band(Fcw.M(), 0, 18.2, -0.1, HW, BEI); I0(); }
    // ---- muretto, cancelli, giardini
    const LW = 26.3 * 1.145, a0 = Fc.D(-0.3, zw(-0.3)), a1 = Fc.D(26, zw(26)), Fw = frame(a0, unit(a0, a1)), xw = (x) => (x + 0.3) * 1.145;
    kit.base = Fw.M();
    const wall = (p, q) => { kit.box('matte', '#b3ada2', p, q, 0, 0.62, -0.22, 0); kit.box('matte', '#c4bfb5', p, q, 0.62, 0.68, -0.25, 0.03); };
    const pil = (p, q, c = '#b3ada2', h = 1.2) => { kit.box('matte', c, p, q, 0, h, -0.28, 0.02); kit.box('matte', '#c4bfb5', p - 0.03, q + 0.03, h, h + 0.06, -0.31, 0.05); };
    const gate = (p, q, c, h = 1.15) => { fk.railing(p + 0.06, q - 0.06, 0.06, h, -0.12, c, { step: 0.1 }); for (const x of [p + 0.02, q - 0.08]) kit.box('metal', c, x, x + 0.06, 0.04, h + 0.04, -0.15, -0.09); kit.box('metal', c, p + 0.04, q - 0.04, h * 0.5, h * 0.5 + 0.04, -0.14, -0.1); };
    const G1 = [xw(7.2), xw(8.3)], G2 = [xw(19.0), xw(21.3)], G3 = [xw(21.62), xw(22.7)];
    wall(0, G1[0] - 0.3); pil(G1[0] - 0.3, G1[0]); gate(G1[0], G1[1], '#c0482f'); pil(G1[1], G1[1] + 0.3);
    wall(G1[1] + 0.3, G2[0] - 0.3); pil(G2[0] - 0.3, G2[0]); gate(G2[0], G2[1], '#bd4a33', 1.2); kit.box('metal', '#bd4a33', G2[0], G2[1], 0.82, 0.85, -0.14, -0.1); pil(G2[1], G2[1] + 0.3);
    gate(G2[1] + 0.32, G3[1], '#4f6c66'); pil(G3[1], G3[1] + 0.55, '#eeece6', 1.35); kit.box('metal', '#f4f4f0', G3[1] + 0.08, G3[1] + 0.47, 0.75, 1.15, 0.02, 0.08); kit.box('dark', '#333', G3[1] + 0.12, G3[1] + 0.43, 1.05, 1.07, 0.08, 0.085);
    wall(G3[1] + 0.6, LW);
    kit.box('metal', '#c7c9ca', G1[0] - 0.28, G1[0] - 0.05, 0.75, 1.1, 0.02, 0.1); // cassetta della posta sul pilastro
    for (let x = 0.2; x < LW - 0.2; x += 0.22) { if ((x > G1[0] - 0.4 && x < G1[1] + 0.4) || (x > G2[0] - 0.4 && x < G3[1] + 0.7)) continue; const fl = r() < 0.2, g = new THREE.IcosahedronGeometry(fl ? 0.07 : 0.16 + r() * 0.12, 0); g.scale(1, 1.5, 1); g.translate(x, fl ? 0.95 + r() * 0.15 : 0.78 + r() * 0.2, -0.45 - r() * 0.3); kit.add('leaf', g, fl ? '#e8c43a' : r() < 0.5 ? '#6f8f48' : '#5a7e3c'); } // erbe e fiori dietro il muretto
    I0();
    for (const [p, q] of [[0, G1[0]], [G1[1], G2[0]], [G3[1], LW]]) lineCol(Fw.D(p, -0.1), Fw.D(q, -0.1), 0.15, 1.2);
    // rampa ai garage dietro il cancello rosso, coi parapetti grigi; vialetto dal cancelletto rosso
    pavePoly(Fc, [[19.0, zw(19.0)], [21.3, zw(21.3)], [21.3, -12], [19.0, -12]], 0.04, '#a7a29a', 'matte');
    kit.base = Fc.M(); for (const x of [18.9, 21.4]) { kit.box('matte', '#b8b2a7', x - 0.1, x + 0.1, 0, 0.35, -12, zw(x) - 0.3); fk.railingZ(x, -12, zw(x) - 0.3, 0.35, 0.9, '#8b8f93', { step: 0.12 }); } I0();
    pavePoly(Fc, [[7.1, zw(7.1)], [8.4, zw(8.4)], [8.4, -4.4], [7.1, -4.4]], 0.04, '#cfc6b6');
    { const tree = (sp, x, z, h, w, c, l) => { const d = Fc.D(x, z); addTree(sp, d[0], -d[1], h, { w, tint: leafTint(c, l) }); col.addPolygon(Fc.W([[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]]), 3); };
      tree('broad', 10.6, 5.2, 6.2, 1.0, '#8a9a76', 0.55); tree('broad', 25.0, -4.0, 8.5, 0.9, '#6d9a48', 0.5); // olivo, albero a est
      kit.base = Fc.M(); const t = new THREE.CylinderGeometry(0.06, 0.1, 1.0, 6); t.translate(16.6, 0.5, 1.8); kit.add('matte', t, '#4a3428'); // acero rosso
      for (let k = 0; k < 60; k++) { const g = new THREE.IcosahedronGeometry(0.15 + r() * 0.12, 0); const a = r() * 6.28, rr = Math.sqrt(r()) * 1.1; g.translate(16.6 + Math.cos(a) * rr, 0.9 + r() * 1.0, 1.8 + Math.sin(a) * rr); kit.add('leaf', g, ['#7a1f2a', '#8e2632', '#6a1a24', '#9a2e3a'][k % 4]); }
      for (const [x, z, s] of [[23.6, -1.0, 0.7], [2.0, 6.5, 0.4], [5.2, 6.0, 0.35]]) for (let k = 0; k < 3; k++) { const g = new THREE.IcosahedronGeometry(s * (0.85 + r() * 0.2), 1); g.translate(x + (r() - 0.5) * 0.1, s * 0.95, z + (r() - 0.5) * 0.1); kit.add('leaf', g, ['#3c5a2a', '#46652f', '#355226'][k]); }
      I0(); }
    // sosta in linea davanti al muretto, con due auto
    pavePoly(Fc, [[-0.3, ze(-0.3) - 0.03], [26, ze(26) - 0.03], [26, zw(26) + 0.03], [-0.3, zw(-0.3) + 0.03]], 0.03, '#5d5c58', 'matte');
    for (const [x, c] of [[3.0, '#1d2024'], [14.0, '#b9bcbe']]) { const d = Fc.D(x, ze(x) - 1.49), dir = [-0.751, -0.66], rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(c);
      m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); }
    // passo carraio fra la pizzeria e le villette: aperto, con la recinzione grigia a pannelli verso la pizzeria, il pilastro della posta e il cancello grigio scorrevole
    pavePoly(Fc, [[-8.5, 21.0], [-1.6, 17.5], [-1.6, -14], [-8.5, -14]], 0.035, '#8f8a82', 'matte');
    { const a = Fc.D(-8.7, 20.6), b = Fc.D(-8.7, -12), Fd = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = 1.15;
      const g = new THREE.PlaneGeometry(L, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * L) / 0.24, uv.getY(i));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx.grate, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 })); m.matrixAutoUpdate = false; m.matrix.copy(Fd.M(L / 2, 0)).multiply(new THREE.Matrix4().makeTranslation(0, h / 2 + 0.35, 0)); scene.add(m);
      kit.base = Fd.M(); kit.box('matte', '#b8b4ac', 0, L, 0, 0.35, -0.1, 0.1); for (const y of [0.4, h + 0.32]) kit.box('metal', '#8c9195', 0, L, y, y + 0.05, -0.025, 0.025);
      for (let x = 0; x <= L + 0.01; x += L / Math.round(L / 2.5)) kit.box('metal', '#7e8387', x - 0.03, x + 0.03, 0.35, h + 0.4, -0.03, 0.03); I0(); lineCol(a, b, 0.08, h + 0.4); }
    { kit.base = Fc.M(); const zp = zw(-1.9); kit.box('matte', '#a9a59d', -2.05, -1.65, 0, 1.45, zp - 0.2, zp + 0.2); kit.box('metal', '#f4f4f0', -2.0, -1.7, 0.85, 1.25, zp + 0.2, zp + 0.27); kit.box('dark', '#333', -1.97, -1.73, 1.15, 1.17, zp + 0.27, zp + 0.275);
      const a = Fc.D(-1.6, zp), b = Fc.D(-0.3, zw(-0.3)), Fs2 = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = Fs2.M();
      fk.railing(0.05, L - 0.05, 0.08, 1.3, 0, '#7d8287', { step: 0.1 }); kit.box('metal', '#6e7378', 0, L, 0, 0.08, -0.04, 0.04); I0(); lineCol(a, b, 0.06, 1.4); }
    // palo della luce all'angolo della pizzeria: allacci alla villetta e alla torre della pizzeria, filo che attraversa la strada
    { const pN = Fc.D(-8.9, 20.3); I0(); const g = new THREE.CylinderGeometry(0.07, 0.12, 8.6, 8); g.translate(pN[0], 4.3, -pN[1]); kit.add('matte', g, '#a6a39a'); I0();
      col.addPolygon(boxPolyRot(pN[0], -pN[1], 0.2, 0.2, 0), 8.6);
      const top = [pN[0], 8.4, -pN[1]], W3 = (F, x, y, z) => { const p = F.D(x, z); return [p[0], y, -p[1]]; };
      kit.base = Fc.M(); kit.box('metal', '#5a5c5c', -9.3, -8.5, 8.2, 8.25, 20.25, 20.35); I0();
      wireSpan(top, W3(Fc, 0.3, 5.4, 0.05), 0.5, 0.01); // allaccio alla villetta ovest
      const Ap = [162.9 + 0.206 * PIZ_S, 166.7 - 0.9786 * PIZ_S], Pp = frame(Ap, unit(Ap, [174.3 + 0.206 * PIZ_S, 169.1 - 0.9786 * PIZ_S]));
      wireSpan(top, W3(Pp, 11.4, 7.2, -6.0), 0.35, 0.01); // allaccio alla torre della pizzeria
      const Tw = frame([176.7, 139.2], unit([176.7, 139.2], [173.3, 136.2])), pT = Tw.D(-6.4, 2.14 - 0.036 * 6.4 - 0.5);
      wireSpan(top, [pT[0], 8.3, -pT[1]], 0.7, 0.011); // attraversa via Marconi fino al palo del campo
      // pali lungo il campo a sud: dal palo vicino alla torre, all'angolo della casa diroccata (avvolto dall'edera), alla carrareccia e oltre
      const chain = [pT, rd(40.6, -12.8), rd(67.4, -9.6)]; // la linea si ferma al palo della carrareccia: da lì l'allaccio alla casa col poggiolo
      for (let i = 1; i < chain.length; i++) { const p = chain[i]; I0(); const gp = new THREE.CylinderGeometry(0.07, 0.12, 9.0, 8); gp.translate(p[0], 4.5, -p[1]); kit.add('matte', gp, '#a6a39a'); I0();
        const Fp = frame(p, unit(p, rd(0, 0))); kit.base = Fp.M(); kit.box('metal', '#5a5c5c', -0.03, 0.03, 8.3, 8.36, -0.5, 0.5); I0();
        col.addPolygon(boxPolyRot(p[0], -p[1], 0.2, 0.2, 0), 9); }
      { const p = chain[1]; for (let k = 0; k < 40; k++) { const y = r() * 6.5, a = r() * 6.28, g = new THREE.IcosahedronGeometry(0.18 + r() * 0.14, 0); g.translate(p[0] + Math.cos(a) * 0.18, y + 0.2, -p[1] + Math.sin(a) * 0.18); kit.add('leaf', g, ['#2f4a22', '#3b5a2a', '#46682f'][k % 3]); } }
      for (let i = 1; i < chain.length; i++) { const a = chain[i - 1], b = chain[i]; for (const dd of [-0.4, 0.4]) { const pa = [a[0] + RN[0] * dd, 8.4, -(a[1] + RN[1] * dd)]; wireSpan(pa, [b[0] + RN[0] * dd, 8.4, -(b[1] + RN[1] * dd)], 0.65); } }
    }
    bdS.h = HEIGHTS[MC_SCHIERA]; if (bdS.collider) bdS.collider.height = bdS.h;
    const bp = B.get(MC_SCHIERA_P); if (bp) { bp.h = HEIGHTS[MC_SCHIERA_P]; if (bp.collider) bp.collider.height = bp.h; }
  }

  // ======================================================== i due edifici a est della casa diroccata (rilievo Street View 2025 e foto aerea)
  //   B: casa a due piani col piano terra color terracotta e il primo giallo, poggiolo lungo a parapetto pieno, finestrelle del sottotetto,
  //      scala esterna bianca sul fianco ovest fino alla terrazza sul retro; sul fronte strada la siepe di fotinia sul cordolo, il pilastro largo
  //      col citofono e le cassette, il cancelletto, il cancello scorrevole a pannelli forati grigi, poi ancora fotinia e la rete verde sulla stradina
  //   A: blocco dei negozi sulla stradina: corpo giallo a tre piani (bottega e calzature sotto il poggiolo lungo), corpetto giallo basso sulla
  //      stradina, torretta della scala con la gelosia di mattoni, corpo arancione col portico in coppi su mensole di legno, lo show room e la
  //      loggia d'angolo; davanti al giallo il parcheggio a stalli, davanti all'arancione il piazzale in masselli chiuso dai pilastri di mattoni
  //      con la ringhiera nera, che gira in curva su via Canova; insegna su palo; cavi dal palo della carrareccia a B e da B ai ganci di A
  const RF = frame(rd(0, 0), RU); // terna della strada: x = s, z = -d (verso sud)
  const W3 = (F, x, y, z) => { const p = F.D(x, z); return [p[0], y, -p[1]]; };
  const segBox = (a, b, y0, y1, z0, z1, c, mat = 'matte') => { const F2 = frame(a, unit(a, b)), L = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.base = F2.M(); kit.box(mat, c, 0, L, y0, y1, z0, z1); I0(); return L; };
  const DATA = { D: (x, z) => [x, z] };
  const carAt = (d, dir, c) => { const rot = Math.atan2(dir[0], -dir[1]), m = makeCarModel(c); m.position.set(d[0], 0, -d[1]); m.rotation.y = rot; addStaticCar(m); col.addPolygon(boxPolyRot(d[0], -d[1], 0.95, 2.1, rot), 1.4); };
  const FB = frame([239.2, 175.3], unit([239.2, 175.3], [228.1, 173.8])); // B: x da est a ovest lungo la facciata col poggiolo, z verso nord
  const FY = frame([251, 197.6], unit([251, 197.6], [241, 190.1]));      // A giallo: x da est a ovest, z verso la strada
  const FO = frame([268.3, 205.7], unit([268.3, 205.7], [253, 202.9]));  // A arancione: x da est a ovest, z verso la strada

  // ---------------------------------------------------------------- B: casa col poggiolo (OSM 367671337, terrazza 367675104)
  const bdB = B.get(MC_CASAB);
  if (bdB) {
    const LB = 11.15, DB = 9.9, H = 7.0, TER = '#c4694c', TERLO = '#b05c42', YEL = '#d9cf74', WT = '#f2efe6', BR = '#5e3b2a', ROLB = '#7d4e36';
    bodyF(FB, [[0.3, -0.3], [LB - 0.3, -0.3], [LB - 0.3, -DB + 0.3], [0.3, -DB + 0.3]], 0, H, YEL); // arretrato sotto le fasce di facciata
    bodyF(FB, [[-0.8, -DB + 0.3], [11.45, -DB + 0.3], [11.45, -13.65], [-0.8, -13.65]], 0, 3.2, TER); // corpo basso con la terrazza sul retro
    hipRoof(kit, 'roof', '#8f5a46', { M: FB.M(LB / 2, -DB / 2), L: LB, W: DB }, H, { eave: 0.6, pitch: 0.32 }); I0();
    kit.base = FB.M();
    kit.box('matte', '#4a3328', -0.62, LB + 0.62, H - 0.05, H + 0.14, 0.5, 0.62); kit.box('metal', '#6a4a36', -0.62, LB + 0.62, H + 0.02, H + 0.14, 0.62, 0.72); // frontalino e grondaia
    kit.box('matte', '#ddd6c8', -0.6, LB + 0.6, H - 0.06, H, 0, 0.6); // sottogronda
    kit.box('plaster', TER, 3.1, 3.7, H - 0.5, H + 2.4, -3.8, -3.2); kit.box('matte', '#6b4a3c', 3.0, 3.8, H + 2.4, H + 2.5, -3.9, -3.1); kit.box('matte', '#6b4a3c', 3.25, 3.55, H + 2.5, H + 2.75, -3.65, -3.35); // comignolo
    { const g = new THREE.CylinderGeometry(0.025, 0.025, 3.2, 5); g.translate(9.0, H + 1.4, -5.2); kit.add('metal', g, '#8c8f92'); for (const [y, l] of [[H + 2.4, 1.4], [H + 2.8, 1.0], [H + 3.1, 0.7]]) kit.box('metal', '#8c8f92', 9.0 - l / 2, 9.0 + l / 2, y, y + 0.03, -5.22, -5.18); }
    I0();
    // facciata nord: piano terra terracotta, primo piano giallo dietro al parapetto pieno del poggiolo
    { const M = FB.M(); kit.base = M; clearHoles();
      win(1.75, 0.85, 2.3, 1.5, { n: 2, frame: BR, glass: '#2f383d', roll: 1.0, rollc: ROLB, sillc: '#d7d1c4' }); kit.base = M;
      hole(4.1, 4.95, 0, 2.25); kit.box('matte', '#6a4430', 4.1, 4.95, 0, 2.25, -0.16, -0.12); kit.box('glass', '#2c3438', 4.28, 4.77, 0.95, 2.05, -0.12, -0.11);
      for (const y of [0.95, 1.5, 2.05]) kit.box('matte', '#6a4430', 4.28, 4.77, y - 0.02, y + 0.02, -0.12, -0.1); kit.box('metal', '#c9b46a', 4.78, 4.84, 1.0, 1.12, -0.12, -0.07);
      win(4.525, 2.35, 2.75, 0.85, { n: 1, frame: WT, glass: '#2f383d', sill: false }); kit.base = M; surround(4.1, 4.95, 0, 2.75, '#ece7dc', 0.1, 0.04);
      kit.box('matte', '#bdb8ae', 3.9, 5.15, 0, 0.12, 0, 0.45); // gradino
      { const a = 5.95, b = 8.25, y1 = 2.45; hole(a, b, 0, y1); kit.box('glass', '#53705f', a, b, 0, y1, -0.12, -0.1); // vetrata col telaio scuro
        for (const x of [a, (a + b) / 2 - 0.04, b - 0.08]) kit.box('matte', '#3a2c22', x, x + 0.08, 0, y1, -0.1, -0.04);
        for (const x of [a + 0.55, b - 0.6]) kit.box('matte', '#3a2c22', x, x + 0.05, 0, y1 - 0.5, -0.1, -0.05);
        for (const y of [0, 1.05, y1 - 0.5, y1 - 0.08]) kit.box('matte', '#3a2c22', a, b, y, y + 0.08, -0.1, -0.04);
        kit.box('metal', '#b9b9b5', (a + b) / 2 - 0.16, (a + b) / 2 - 0.12, 0.95, 1.3, -0.04, 0.0); surround(a, b, 0, y1, '#e0d8c8', 0.1, 0.03); }
      // primo piano
      win(1.75, 4.0, 5.3, 1.5, { n: 2, frame: BR, glass: '#2f383d', roll: 1.0, rollc: ROLB, sill: false }); kit.base = M;
      hole(4.1, 4.95, 3.15, 5.3); kit.box('glass', '#2b3337', 4.1, 4.95, 3.15, 5.3, -0.12, -0.1); for (const x of [4.1, 4.49, 4.89]) kit.box('matte', BR, x, x + 0.06, 3.15, 5.3, -0.1, -0.05);
      for (const y of [3.15, 4.2, 5.24]) kit.box('matte', BR, 4.1, 4.95, y, y + 0.06, -0.1, -0.05); kit.box('slats', ROLB, 4.12, 4.93, 4.95, 5.28, -0.05, -0.03);
      win(6.9, 4.0, 5.3, 1.9, { n: 2, frame: BR, glass: '#2f383d', roll: 0.92, rollc: ROLB, sill: false }); kit.base = M;
      for (const [x, w] of [[1.75, 1.0], [4.5, 0.9], [7.2, 1.35]]) win(x, 5.9, 6.3, w, { n: 2, frame: WT, glass: '#262d31', sill: false }); // finestrelle del sottotetto
      kit.base = M;
      band(M, -0.05, LB + 0.05, -0.1, 3.05, TER); band(M, -0.05, LB + 0.05, 3.05, H, YEL); kit.base = M;
      kit.box('matte', '#9c9890', -0.05, LB + 0.05, 0, 0.3, 0, 0.03); // zoccolo
      pipe(0.05, H, '#5a3a2a', 0.1); pipe(10.5, H, '#5a3a2a', 0.1); kit.box('metal', '#5a3a2a', 10.45, 10.55, H - 0.1, H, 0.05, 0.6);
      lampW(5.45, 2.35); kit.box('metal', '#c9c4b5', 3.7, 3.88, 1.45, 1.58, 0, 0.02); // lampada e numero civico
      cable(0.0, LB, 6.62); // linea elettrica sotto la gronda, dal gancio d'angolo verso la stradina
      kit.box('metal', '#2a2a2a', LB - 0.15, LB + 0.05, 6.55, 6.85, 0, 0.18); kit.box('metal', '#2a2a2a', -0.05, 0.15, 6.55, 6.85, 0, 0.18);
      // poggiolo lungo: soletta col gocciolatoio, parapetto pieno intonacato giallo con la copertina chiara
      kit.box('matte', '#ddd6c6', -0.05, 10.4, 2.95, 3.15, 0, 1.25); kit.box('matte', '#c7c0b1', -0.05, 10.4, 2.9, 2.95, 1.15, 1.25);
      kit.box('plaster', YEL, -0.05, 10.4, 3.15, 4.12, 1.13, 1.25); kit.box('matte', '#e8e2d4', -0.08, 10.43, 4.12, 4.18, 1.1, 1.3);
      for (const x of [-0.05, 10.28]) { kit.box('plaster', YEL, x, x + 0.12, 3.15, 4.12, 0, 1.25); kit.box('matte', '#e8e2d4', x - 0.02, x + 0.14, 4.12, 4.18, 0, 1.25); }
      kit.box('matte', '#8a8f6a', -0.05, 10.4, 3.15, 3.35, 1.25, 1.26); // muffa sulla fronte del parapetto
      for (const [x, z] of [[2.3, 0.6], [8.9, 0.55]]) { const p = new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10); p.translate(x, 3.31, z); kit.add('matte', p, '#9a5a3a'); }
      I0(); }
    // fianco ovest: finestra con gli scuri marroni, finestrelle a terra, scala esterna bianca fino alla terrazza
    { const Fw = frame(FB.D(LB, 0), unit(FB.D(LB, 0), FB.D(LB, -DB))), M = Fw.M(); kit.base = M; clearHoles();
      scuri(1.4, 4.0, 5.4, 0.8, BR, { frame: false, sillc: '#d7d1c4' }); kit.base = M;
      for (const x of [6.4, 7.3]) win(x, 1.2, 1.95, 0.5, { n: 1, frame: WT, glass: '#2f383d', sillc: '#d7d1c4' }); kit.base = M;
      win(4.9, 5.9, 6.3, 0.8, { n: 2, frame: WT, glass: '#262d31', sill: false }); kit.base = M;
      band(M, 0, DB, -0.1, 3.05, TER); band(M, 0, DB, 3.05, H, YEL); kit.base = M; kit.box('matte', '#9c9890', 0, DB, 0, 0.3, 0, 0.03);
      const X0 = 5.55, n = 16, rise = 0.2, run = 0.27; // 16 alzate da 20 cm
      for (let k = 0; k < n; k++) { const x = X0 + k * run; kit.box('plaster', '#e7e3d9', x, x + run, 0, (k + 1) * rise - 0.04, 0.0, 1.0); kit.box('matte', '#a3a29c', x - 0.02, x + run, (k + 1) * rise - 0.04, (k + 1) * rise, 0.0, 1.02); }
      kit.box('plaster', '#e7e3d9', X0 + n * run, DB + 1.2, 0, 3.16, 0.0, 1.0); kit.box('matte', '#a3a29c', X0 + n * run, DB + 1.2, 3.16, 3.2, 0.0, 1.02);
      { const s = new THREE.Shape(); s.moveTo(X0 - 0.05, 0); s.lineTo(DB + 1.2, 0); s.lineTo(DB + 1.2, 4.1); s.lineTo(X0 + n * run, 4.1); s.lineTo(X0 - 0.05, 0.95); s.lineTo(X0 - 0.05, 0); extr(s, 0.98, 1.1, 'plaster', '#ebe7de'); }
      kit.box('matte', '#c9c4b8', X0 - 0.05, DB + 1.2, 0, 0.18, 0.97, 1.11); I0();
      tube(W3(Fw, X0 + 0.2, 1.05, 0.06), W3(Fw, X0 + n * run, 4.15, 0.06), 0.022, '#8c9094');
      col.addPolygon(Fw.W([[X0, 0], [DB + 1.2, 0], [DB + 1.2, 1.12], [X0, 1.12]]), 1.2); }
    // fianco est sulla stradina e retro
    { const Fe = frame(FB.D(0, -DB), unit(FB.D(0, -DB), FB.D(0, 0))), M = Fe.M(); kit.base = M; clearHoles();
      win(6.8, 4.0, 5.3, 1.0, { n: 2, frame: BR, glass: '#2f383d', roll: 0.5, rollc: ROLB, sillc: '#d7d1c4' }); win(2.8, 4.0, 5.3, 0.9, { n: 2, frame: BR, glass: '#2f383d', roll: 0.35, rollc: ROLB, sillc: '#d7d1c4' });
      win(6.8, 0.9, 2.2, 1.0, { n: 2, frame: BR, glass: '#2f383d', roll: 0.8, rollc: ROLB, sillc: '#d7d1c4' }); win(2.6, 1.3, 2.0, 0.6, { n: 1, frame: WT, glass: '#2f383d', sillc: '#d7d1c4' });
      band(M, 0, DB, -0.1, 3.05, TER); band(M, 0, DB, 3.05, H, YEL); kit.base = M; kit.box('matte', '#9c9890', 0, DB, 0, 0.3, 0, 0.03); meter(8.6, 0.6, 0.5, 0.7); I0();
      const Fs = frame(FB.D(LB, -DB), unit(FB.D(LB, -DB), FB.D(0, -DB))), Ms = Fs.M(); kit.base = Ms; clearHoles();
      hole(5.9, 6.8, 3.25, 5.35); kit.box('matte', '#6a4430', 5.9, 6.8, 3.25, 5.35, -0.14, -0.1); kit.box('glass', '#2c3438', 6.05, 6.65, 4.0, 5.1, -0.1, -0.09);
      win(3.0, 4.0, 5.3, 1.2, { n: 2, frame: BR, glass: '#2f383d', roll: 0.4, rollc: ROLB, sill: false }); band(Ms, 0, LB, 3.2, H, YEL); I0();
      const Ft = frame(FB.D(11.45, -13.95), unit(FB.D(11.45, -13.95), FB.D(-0.8, -13.95))), Mt = Ft.M(); kit.base = Mt; clearHoles();
      fk.roller(1.2, 3.6, 2.3, '#8a8d8f', { frame: '#d6d0c4' }); win(6.3, 0.9, 2.2, 1.2, { n: 2, frame: BR, glass: '#2f383d', roll: 0.5, rollc: ROLB, sillc: '#d7d1c4' });
      hole(8.4, 9.3, 0, 2.25); kit.box('matte', '#6a4430', 8.4, 9.3, 0, 2.25, -0.14, -0.1);
      band(Mt, 0, 12.25, -0.1, 3.2, TER); I0();
      // terrazza sul corpo basso: pavimento, parapetto bianco con la copertina e il corrimano a tubo
      kit.base = FB.M(); kit.box('matte', '#c9c2b4', -0.8, 11.45, 3.2, 3.26, -13.95, -DB);
      for (const [a, b, z0, z1] of [[-0.8, 11.45, -13.95, -13.8], [-0.8, -0.65, -13.95, -DB], [11.3, 11.45, -13.95, -11.15]]) { kit.box('plaster', '#ebe7de', a, b, 3.2, 4.1, z0, z1); kit.box('matte', '#a3a29c', a - 0.02, b + 0.02, 4.1, 4.15, z0 - 0.02, z1 + 0.02); }
      I0(); }
    // fronte su via Marconi: cordolo, fotinia, pilastro largo col citofono e le cassette, cancelletto, cancello scorrevole, fotinia, rete verde
    { kit.base = RF.M(); const ZG = 8.3, GC = '#8e9396', PC = '#a7abab', PIL = '#bf6b4e';
      for (const [a, b] of [[71.95, 96.0], [100.5, 108.3]]) kit.box('matte', '#bcb9b1', a, b, 0, 0.14, 7.38, 7.56);
      hedgeBox(kit, 72.1, 93.5, 0, 1.8, 7.95, 9.0, 'photinia'); hedgeBox(kit, 100.95, 106.3, 0, 1.75, 7.95, 9.0, 'photinia');
      kit.box('plaster', PIL, 93.5, 94.55, 0, 1.55, ZG - 0.22, ZG + 0.22); kit.box('matte', '#8c8a86', 93.45, 94.6, 1.55, 1.62, ZG - 0.27, ZG + 0.27);
      kit.box('metal', '#c2c4c4', 93.62, 93.86, 1.08, 1.42, ZG - 0.24, ZG - 0.22); kit.box('dark', '#2a2c2e', 93.67, 93.81, 1.3, 1.38, ZG - 0.245, ZG - 0.24); // citofono
      for (const x of [94.0, 94.28]) { kit.box('matte', '#f1f1ee', x, x + 0.24, 0.85, 1.25, ZG - 0.29, ZG - 0.22); kit.box('dark', '#333', x + 0.03, x + 0.21, 1.18, 1.2, ZG - 0.295, ZG - 0.29); } // cassette delle lettere
      const pil = (a, b, h = 1.42) => { kit.box('plaster', PIL, a, b, 0, h, ZG - 0.2, ZG + 0.2); kit.box('matte', '#8c8a86', a - 0.04, b + 0.04, h, h + 0.06, ZG - 0.24, ZG + 0.24); };
      const panel = (a, b, y0, y1) => { kit.box('metal', GC, a, a + 0.05, y0, y1, ZG - 0.025, ZG + 0.025); kit.box('metal', GC, b - 0.05, b, y0, y1, ZG - 0.025, ZG + 0.025);
        kit.box('metal', GC, a, b, y1 - 0.05, y1, ZG - 0.025, ZG + 0.025); kit.box('metal', GC, a, b, y0, y0 + 0.05, ZG - 0.025, ZG + 0.025); kit.box('metal', GC, a, b, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, ZG - 0.02, ZG + 0.02);
        kit.box('metal', PC, a + 0.05, b - 0.05, y0 + 0.05, y1 - 0.05, ZG - 0.006, ZG + 0.006); };
      panel(94.6, 95.62, 0.08, 1.25); kit.box('metal', '#2f3133', 95.45, 95.55, 0.95, 1.0, ZG - 0.07, ZG - 0.02); // cancelletto con la maniglia
      pil(95.65, 96.05);
      for (let k = 0; k < 4; k++) panel(96.08 + k * 1.1, 96.08 + (k + 1) * 1.1, 0.1, 1.28); // cancello scorrevole a quattro pannelli
      kit.box('metal', '#6e7275', 96.0, 104.9, 0, 0.04, ZG - 0.04, ZG + 0.04); // binario
      kit.box('matte', '#e9c21f', 99.35, 99.6, 1.02, 1.17, ZG - 0.03, ZG - 0.026); kit.box('matte', '#2a2a2a', 99.42, 99.53, 1.06, 1.12, ZG - 0.032, ZG - 0.03); // cartello giallo
      pil(100.45, 100.85); kit.box('matte', '#f2a13a', 100.55, 100.75, 1.48, 1.56, ZG - 0.1, ZG + 0.1); // lampeggiante del motore
      kit.box('matte', '#3d3e40', 96.0, 100.45, 0.0, 0.02, 7.38, ZG - 0.05); // soglia
      I0();
      lineCol(rd(72.1, -8.45), rd(93.5, -8.45), 0.55, 1.8); lineCol(rd(93.5, -ZG), rd(100.85, -ZG), 0.25, 1.6); lineCol(rd(100.95, -8.45), rd(106.3, -8.45), 0.55, 1.75);
      meshFence([rd(106.3, -8.3), [238.85, 196.4], [241.2, 176.5], [241.9, 164.5]], 1.1); // rete verde sull'angolo e lungo la stradina
      segBox(rd(106.3, -8.3), [238.85, 196.4], 0, 0.18, -0.1, 0.1, '#b9b6ae'); segBox([238.85, 196.4], [241.2, 176.5], 0, 0.18, -0.1, 0.1, '#b9b6ae'); segBox([241.2, 176.5], [241.9, 164.5], 0, 0.18, -0.1, 0.1, '#b9b6ae');
      // passo carraio di cemento fino alla vetrata, lastre del vialetto, asfalto davanti al cancello
      pavePoly(DATA, [rd(96.05, -8.35), rd(100.45, -8.35), FB.D(5.7, 1.3), FB.D(8.6, 1.3)], 0.03, '#a9a59c', 'matte');
      pavePoly(DATA, [rd(96.0, -7.36), rd(100.5, -7.36), rd(100.5, -8.25), rd(96.0, -8.25)], 0.03, '#56565a', 'matte');
      { const a = rd(95.1, -8.6), b = FB.D(4.5, 1.4); for (let t = 0.04; t < 1; t += 0.085) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], F2 = frame(p, unit(a, b)); kit.base = F2.M(); kit.box('matte', '#bdb6a8', -0.22, 0.22, 0.02, 0.05, -0.35, 0.35); } I0(); }
      // verde del giardino: ginepro azzurro pendulo dietro il cancello, alberello a est, albero a ovest, bossi lungo la casa
      kit.base = new THREE.Matrix4();
      for (const [x, y, s, cols] of [[234.2, 188.0, 0.6, ['#7f948a', '#8a9e92', '#73887e']], [236.3, 191.2, 0.7, ['#5f7f3a', '#6f8f44']]]) for (let k = 0; k < 26; k++) { const a = r() * 6.28, rr = Math.sqrt(r()) * s * 1.2, g = new THREE.IcosahedronGeometry(s * (0.3 + r() * 0.22), 0); g.scale(1, 1.25, 1); g.translate(x + Math.cos(a) * rr, s * (0.5 + r() * 1.5), -(y + Math.sin(a) * rr)); kit.add('leaf', g, cols[k % cols.length]); }
      I0();
      { const d = [237.2, 186.4]; addTree('broad', d[0], -d[1], 5.0, { w: 0.6, tint: leafTint('#7f9a52', 0.6) }); col.addPolygon(boxPolyRot(d[0], -d[1], 0.3, 0.3, 0), 3);
        const e = [223.6, 181.5]; addTree('broad', e[0], -e[1], 6.5, { w: 0.9, tint: leafTint('#6f8f48', 0.55) }); col.addPolygon(boxPolyRot(e[0], -e[1], 0.3, 0.3, 0), 3); }
      kit.base = FB.M(); for (const x of [0.6, 2.9, 9.2]) for (let k = 0; k < 3; k++) { const g = new THREE.IcosahedronGeometry(0.32 * (0.85 + r() * 0.2), 1); g.translate(x + (r() - 0.5) * 0.08, 0.32, 0.65 + (r() - 0.5) * 0.08); kit.add('leaf', g, ['#3c5a2a', '#46652f', '#355226'][k]); } I0();
      // cartelli all'angolo della stradina: attraversamento e dosso
      { const p = rd(108.6, -7.05); I0(); const g = new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8); g.translate(p[0], 1.45, -p[1]); kit.add('metal', g, '#9aa0a4'); col.addPolygon(boxPolyRot(p[0], -p[1], 0.12, 0.12, 0), 2.9);
        const Fp = frame(p, unit(p, rd(0, -7.05))); aPlane(Fp.M(), 0, 2.55, 0.05, 0.7, 0.62, tx.triPed); aPlane(Fp.M(), 0, 1.85, 0.05, 0.7, 0.62, tx.triBump); aPlane(Fp.M(), 0, 2.2, -0.05, 0.7, 1.4, tx.signBack, Math.PI); }
    }
    bdB.h = HEIGHTS[MC_CASAB]; if (bdB.collider) bdB.collider.height = bdB.h;
    const bt = B.get(MC_CASAB_T); if (bt) { bt.h = HEIGHTS[MC_CASAB_T]; if (bt.collider) bt.collider.height = bt.h; }
    // cavi: dal palo della carrareccia al gancio d'angolo della casa; dall'angolo est, attraverso la stradina, ai ganci del blocco dei negozi
    const pd = rd(67.4, -9.6);
    for (const dd of [-0.4, 0.4]) wireSpan([pd[0] + RN[0] * dd, 8.4, -(pd[1] + RN[1] * dd)], W3(FB, LB + 0.05, 6.75 + dd * 0.15, 0.15), 0.55, 0.01);
    wireSpan(W3(FB, -0.05, 6.75, 0.15), W3(FY, 10.85, 5.85, -0.38), 0.3, 0.01);
  }

  // ---------------------------------------------------------------- A: il blocco dei negozi (OSM 367670520)
  const bdA = B.get(MC_NEGOZI);
  if (bdA) {
    const YL = '#efcf72', YLD = '#e2bf63', OR = '#eb9a45', WT = '#f3efe6', GS = '#2f5a3e', RL = '#222322', BRK = '#a4553c', LY = 10.58, HY = 8.4, HN = 6.5, HO = 6.9, X0 = 2.4, XO = 15.55;
    // corpi: giallo a tre piani, corpetto basso sulla stradina, torretta della scala, raccordo arancione, corpo arancione, retro basso, ala ocra
    bodyF(FY, [[0, -0.3], [8.3, -0.3], [8.3, -11], [0, -11]], 0, HY, YL); // corpi arretrati di 30 cm sotto le fasce di facciata
    bodyF(FY, [[8.6, -0.6], [10.45, -0.6], [14.25, -9.5], [8.6, -9.5]], 0, HN, YL);
    bodyF(FY, [[-1.75, 0.05], [0, 0.05], [0, -3], [-1.75, -3]], 0, 7.75, WT);
    bodyF(FY, [[-3.45, -0.2], [-1.75, -0.2], [-1.75, -3], [-3.45, -3]], 0, HO, OR);
    bodyF(FO, [[X0 + 0.3, -0.3], [XO - 0.3, -0.3], [XO - 0.3, -10], [X0 + 0.3, -10]], 0, HO, OR);
    const RB = [[245.02, 181.24], [246.1, 176.8], [256.6, 184], [259.8, 182.6], [271.4, 184.0], [268.8, 192.3], [267.74, 195.43], [254.8, 193.06], [257.6, 188.8], [250.72, 183.64]];
    bodyF(DATA, RB, 0, 3.4, '#e6c878'); polyRoof(DATA, RB, 3.4, 0.12, '#b9b2a4', '#d9d2c4', '#8a8478');
    const OC = [[260.5, 170.3], [273.1, 172.3], [271.4, 184.0], [259.8, 182.6]];
    bodyF(DATA, OC, 0, 6.3, '#d9a54a'); polyRoof(DATA, OC, 6.3, 1.5, '#9a5c44', '#ddd5c4', '#4a3a30');
    hipRoof(kit, 'roof', '#8f5a46', { M: FY.M(4.3, -5.5), L: 8.6, W: 11 }, HY, { eave: 0.7, pitch: 0.28 }); I0();
    hipRoof(kit, 'roof', '#946049', { M: FY.M(10.4, -4.9, Math.PI / 2), L: 9.2, W: 3.6 }, HN, { eave: 0.5, pitch: 0.3 }); I0();
    hipRoof(kit, 'roof', '#8f5a46', { M: FO.M((X0 + XO) / 2, -5), L: XO - X0, W: 10 }, HO, { eave: 0.65, pitch: 0.32 }); I0();
    kit.base = FY.M(); kit.box('matte', '#ece8de', -1.9, 0.15, 7.75, 7.9, -3.1, 0.5); kit.box('matte', '#8f8a80', -1.85, 0.1, 7.9, 7.98, -3.05, 0.45); // copertina della torretta
    kit.box('matte', '#ece8de', -3.6, -1.75, HO - 0.05, HO + 0.12, -3.1, 0.3);
    kit.box('matte', '#45352b', -0.7, 9.3, HY - 0.06, HY + 0.12, 0.62, 0.72); kit.box('matte', '#ddd6c8', -0.7, 9.3, HY - 0.08, HY - 0.02, 0, 0.7); // frontalino e sottogronda
    kit.box('matte', '#45352b', 8.6, 11.3, HN - 0.06, HN + 0.1, 0.12, 0.22);
    for (const [x, z, t] of [[1.6, -2.4, HY + 2.0], [4.6, -4.4, HY + 2.2], [7.4, -6.0, HY + 1.6]]) { kit.box('plaster', '#c98a52', x - 0.28, x + 0.28, HY - 0.5, t, z - 0.28, z + 0.28); kit.box('matte', '#5a463a', x - 0.38, x + 0.38, t, t + 0.08, z - 0.38, z + 0.38); kit.box('plaster', '#c98a52', x - 0.1, x + 0.1, t + 0.08, t + 0.3, z - 0.1, z + 0.1); kit.box('matte', '#5a463a', x - 0.26, x + 0.26, t + 0.3, t + 0.36, z - 0.26, z + 0.26); }
    { const g = new THREE.CylinderGeometry(0.11, 0.11, 3.0, 10); g.translate(2.9, HY + 1.0, -1.6); kit.add('metal', g, '#3a3a3a'); const c = new THREE.CylinderGeometry(0.2, 0.13, 0.18, 10); c.translate(2.9, HY + 2.58, -1.6); kit.add('metal', c, '#3a3a3a'); } // canna fumaria
    { const g = new THREE.CylinderGeometry(0.025, 0.025, 2.6, 5); g.translate(6.2, HY + 1.6, -6.5); kit.add('metal', g, '#8c8f92'); for (const [y, l] of [[HY + 2.5, 1.3], [HY + 2.85, 0.9]]) kit.box('metal', '#8c8f92', 6.2 - l / 2, 6.2 + l / 2, y, y + 0.03, -6.52, -6.48); }
    I0();
    kit.base = FO.M(); for (const [x, z, t] of [[6.0, -5.5, HO + 1.9], [12.4, -4.6, HO + 1.7]]) { kit.box('plaster', OR, x - 0.3, x + 0.3, HO - 0.4, t, z - 0.3, z + 0.3); kit.box('matte', '#5a463a', x - 0.4, x + 0.4, t, t + 0.08, z - 0.4, z + 0.4); kit.box('plaster', OR, x - 0.1, x + 0.1, t + 0.08, t + 0.3, z - 0.1, z + 0.1); kit.box('matte', '#5a463a', x - 0.28, x + 0.28, t + 0.3, t + 0.36, z - 0.28, z + 0.28); }
    kit.box('matte', '#45352b', X0 - 0.65, XO + 0.65, HO - 0.06, HO + 0.12, 0.55, 0.65); kit.box('matte', '#ddd6c8', X0 - 0.65, XO + 0.65, HO - 0.08, HO - 0.02, 0, 0.6); I0();
    const openW = (M, xc, y0, y1, w, cur = '#e9e3d6') => { win(xc, y0, y1, w, { n: 2, frame: WT, glass: '#3a4549', curtain: cur, sillc: '#efe6d6' }); kit.base = M; for (const sx of [-1, 1]) kit.box('slats', GS, sx < 0 ? xc - w - 0.03 : xc + w / 2 + 0.03, sx < 0 ? xc - w / 2 - 0.03 : xc + w + 0.03, y0 + 0.02, y1 - 0.02, 0.0, 0.04); };
    // ---- corpo giallo: bottega e calzature sotto la fascia delle insegne, poggiolo lungo con la ringhiera nera, finestrelle in alto
    { const M = FY.M(); kit.base = M; clearHoles();
      hole(0.15, 0.75, 0.25, 2.35); tp(M, 0.45, 1.3, -0.05, 0.6, 2.1, tx.poster); kit.box('metal', '#d9d9d6', 0.12, 0.78, 0.22, 2.38, -0.08, -0.05);
      for (const [a, b] of [[0.95, 1.95], [3.05, 3.7], [3.95, 4.55]]) { hole(a, b, 0.35, 2.4); kit.box('glass', '#3a4448', a, b, 0.35, 2.4, -0.12, -0.1); kit.box('matte', '#e8e6e0', a, b, 0.35, 0.5, -0.1, -0.06); for (const x of [a, b - 0.06]) kit.box('matte', '#ecebe6', x, x + 0.06, 0.35, 2.4, -0.1, -0.05); kit.box('matte', '#ecebe6', a, b, 2.34, 2.4, -0.1, -0.05); }
      tp(M, 1.45, 1.375, -0.095, 1.0, 2.05, tx.shop); tp(M, 3.375, 1.375, -0.095, 0.65, 2.05, tx.shop); tp(M, 4.25, 1.375, -0.095, 0.6, 2.05, tx.shop);
      hole(1.95, 3.05, 0, 2.4); kit.box('dark', '#1f1d1a', 1.95, 3.05, 0, 2.4, -1.2, -1.15); kit.box('glass', '#38423f', 1.95, 3.05, 0, 2.4, -0.9, -0.88); for (const x of [1.95, 2.47, 2.99]) kit.box('matte', '#ecebe6', x, x + 0.06, 0, 2.4, -0.9, -0.86); // ingresso rientrato
      kit.box('matte', '#8a8580', 1.95, 3.05, 0, 0.02, -1.2, 0); for (const zz of [-0.06, -1.15]) kit.box('matte', '#ecebe6', 1.93, 3.07, 2.34, 2.4, zz, zz + 0.05);
      { const p = new THREE.CylinderGeometry(0.2, 0.16, 0.45, 10); p.translate(3.85, 0.22, 0.25); kit.add('matte', p, '#6a6a66'); for (let k = 0; k < 9; k++) { const g = new THREE.IcosahedronGeometry(0.14, 0); g.scale(0.6, 2.2, 0.6); g.translate(3.85 + (r() - 0.5) * 0.3, 0.9 + r() * 0.9, 0.25 + (r() - 0.5) * 0.3); kit.add('leaf', g, ['#4e7a34', '#5f8a3a'][k % 2]); } }
      { const a = 4.85, b = 7.6; hole(a, b, 0, 2.4); kit.box('glass', '#36403f', a, b, 0, 2.4, -0.12, -0.1); tp(M, 6.22, 1.2, -0.095, 2.75, 2.4, tx.shop);
        for (const x of [a, a + 0.85, b - 0.06]) kit.box('matte', '#e9e8e4', x, x + 0.06, 0, 2.4, -0.1, -0.05); kit.box('matte', '#e9e8e4', a, b, 2.34, 2.4, -0.1, -0.05); kit.box('matte', '#e9e8e4', a + 0.85, b, 0, 0.3, -0.1, -0.05);
        kit.box('metal', '#b8b8b4', a + 0.62, a + 0.66, 0.9, 1.6, -0.05, 0.0); }
      kit.box('plaster', '#f1efe9', 7.6, 8.6, 0, 2.6, 0, 0.04); // spalla bianca
      kit.box('matte', '#d7d3ca', -0.05, 8.6, 2.4, 2.95, 0, 0.1); kit.box('matte', '#59544d', -0.05, 8.6, 2.42, 2.5, 0.1, 0.12); // fascia delle insegne
      tp(M, 2.35, 2.71, 0.115, 3.9, 0.42, tx.bott); kit.box('matte', '#efe9d6', 4.75, 7.65, 2.5, 2.92, 0.1, 0.22); tp(M, 6.2, 2.71, 0.225, 2.8, 0.36, tx.calz);
      for (const x of [0.9, 2.6, 4.3, 6.0, 7.7]) { kit.box('metal', '#2f3133', x - 0.04, x + 0.04, 2.3, 2.42, 0.08, 0.3); kit.box('matte', '#f2efe2', x - 0.05, x + 0.05, 2.26, 2.3, 0.22, 0.3); } // faretti
      // primo piano
      win(1.05, 3.2, 5.4, 0.8, { n: 2, frame: WT, glass: '#3a4549', curtain: '#efe9dc', sill: false }); kit.base = M;
      win(2.55, 4.0, 5.4, 1.05, { n: 2, frame: WT, glass: '#3a4549', curtain: '#f1ece0', sill: false }); kit.base = M; kit.box('matte', '#f1efe9', 2.0, 3.1, 5.4, 5.62, -0.02, 0.06);
      hole(3.35, 3.95, 3.2, 5.4); kit.box('matte', '#b49a7a', 3.35, 3.95, 3.2, 5.4, -0.14, -0.1); surround(3.35, 3.95, 3.2, 5.4, WT, 0.07, 0.03);
      openW(M, 4.65, 4.0, 5.4, 0.7);
      { const a = 5.55, b = 6.2; hole(a, b, 3.2, 5.4); kit.box('slats', GS, a + 0.02, b - 0.02, 3.22, 5.38, -0.08, -0.04); surround(a, b, 3.2, 5.4, WT, 0.07, 0.03); }
      openW(M, 7.05, 4.0, 5.4, 0.65);
      // secondo piano: finestrella a grata e quattro vasistas
      for (const xc of [1.4, 2.4]) { win(xc, 6.95, 7.55, 0.9, { n: 2, frame: WT, glass: '#262d31', sill: false }); kit.base = M; for (let x = xc - 0.4; x <= xc + 0.41; x += 0.1) kit.box('metal', '#2a2a2a', x - 0.01, x + 0.01, 6.95, 7.55, 0.02, 0.04); kit.box('metal', '#2a2a2a', xc - 0.45, xc + 0.45, 7.24, 7.26, 0.02, 0.04); }
      for (const xc of [4.0, 5.3, 6.6, 7.9]) win(xc, 6.95, 7.45, 0.62, { n: 1, frame: WT, glass: '#262d31', sillc: WT });
      kit.base = M;
      band(M, -0.05, 8.6, -0.1, HY, YL); kit.base = M;
      kit.box('plaster', YLD, -0.05, 8.6, 0, 0.35, 0, 0.012);
      pipe(8.5, HY, '#6a6c6e', 0.1);
      // poggiolo lungo: soletta col frontalino bianco, ringhiera nera a bacchette con i montanti, condizionatori, panca, sedie, vasi
      kit.box('matte', '#f0ede6', -0.05, 8.6, 2.95, 3.2, 0, 1.15); kit.box('matte', '#c8c3b9', -0.05, 8.6, 2.92, 2.96, 0.95, 1.15);
      fk.railing(0.0, 8.55, 3.2, 1.0, 1.08, RL, { step: 0.12 }); for (let x = 0.0; x <= 8.56; x += 1.7) kit.box('metal', RL, x - 0.025, x + 0.025, 3.2, 4.22, 1.05, 1.11);
      for (const x of [0.03, 8.52]) fk.railingZ(x, 0.05, 1.1, 3.2, 1.0, RL, { step: 0.12 }); kit.base = M;
      for (const x of [3.05, 7.85]) { kit.box('matte', '#ecebe6', x - 0.42, x + 0.42, 3.2, 3.75, 0.2, 0.5); const g = new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(x + 0.06, 3.47, 0.51); kit.add('dark', g, '#55585a'); }
      kit.box('matte', '#6b4a30', 1.5, 2.4, 3.6, 3.65, 0.25, 0.65); kit.box('matte', '#6b4a30', 1.5, 2.4, 3.65, 4.0, 0.22, 0.27); for (const x of [1.55, 2.3]) kit.box('metal', '#2a2a2a', x, x + 0.05, 3.2, 3.6, 0.3, 0.6); // panca
      for (const x of [5.2, 5.8]) { kit.box('matte', '#ece9e2', x, x + 0.42, 3.6, 3.64, 0.35, 0.75); kit.box('matte', '#ece9e2', x, x + 0.42, 3.64, 4.05, 0.33, 0.37); for (const dx of [0.02, 0.36]) kit.box('matte', '#ece9e2', x + dx, x + dx + 0.04, 3.2, 3.6, 0.36, 0.74); }
      for (const x of [0.4, 4.2, 6.7]) { const p = new THREE.CylinderGeometry(0.15, 0.11, 0.26, 10); p.translate(x, 3.33, 0.85); kit.add('matte', p, '#a65a3a'); const f = new THREE.IcosahedronGeometry(0.2, 0); f.translate(x, 3.58, 0.85); kit.add('leaf', f, '#5a8a3a'); }
      I0(); }
    // ---- corpetto basso sulla stradina: porta verde, poggiolino col condizionatore; fianco sulla stradina con i ganci dei cavi
    { const M = FY.M(0, -0.3); kit.base = M; clearHoles();
      hole(9.35, 10.15, 0, 2.3); kit.box('matte', '#2f4f3a', 9.35, 10.15, 0, 2.3, -0.14, -0.1); for (const y of [0.3, 1.25]) kit.box('matte', '#284433', 9.45, 10.05, y, y + 0.8, -0.1, -0.08); surround(9.35, 10.15, 0, 2.3, WT, 0.08, 0.03);
      kit.box('matte', '#bdb8ae', 9.2, 10.3, 0, 0.12, 0, 0.4);
      { const a = 9.25, b = 10.1; hole(a, b, 3.2, 5.35); kit.box('slats', GS, a + 0.02, b - 0.02, 3.22, 5.33, -0.08, -0.04); surround(a, b, 3.2, 5.35, WT, 0.07, 0.03); }
      band(M, 8.6, 10.71, -0.1, HN, YL); kit.base = M; kit.box('plaster', YLD, 8.6, 10.71, 0, 0.35, 0, 0.012);
      kit.box('matte', '#f0ede6', 8.65, 10.7, 2.95, 3.2, 0, 0.9); fk.railing(8.7, 10.65, 3.2, 1.0, 0.84, RL, { step: 0.12 }); fk.railingZ(8.72, 0.05, 0.85, 3.2, 1.0, RL, { step: 0.12 }); fk.railingZ(10.63, 0.05, 0.85, 3.2, 1.0, RL, { step: 0.12 }); kit.base = M;
      kit.box('matte', '#ecebe6', 9.7, 10.5, 3.2, 3.72, 0.2, 0.48); { const g = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(10.15, 3.46, 0.49); kit.add('dark', g, '#55585a'); }
      cable(8.6, 10.71, 5.85); I0();
      const Fn = frame(FY.D(10.71, -0.3), unit(FY.D(10.71, -0.3), FY.D(14.6, -9.5))), Mn = Fn.M(), Ln = Math.hypot(...[0, 1].map((i) => FY.D(14.6, -9.5)[i] - FY.D(10.71, -0.3)[i])); kit.base = Mn; clearHoles();
      hole(2.0, 2.85, 0, 2.25); kit.box('matte', '#2f4f3a', 2.0, 2.85, 0, 2.25, -0.14, -0.1); surround(2.0, 2.85, 0, 2.25, WT, 0.08, 0.03);
      win(5.2, 0.9, 2.1, 0.9, { n: 2, frame: WT, glass: '#2f383d', roll: 0.3, rollc: '#d9d1c0', sillc: WT }); kit.base = Mn;
      scuri(2.45, 3.6, 5.0, 0.75, GS, { frame: false, sillc: WT }); kit.base = Mn; scuri(6.2, 3.6, 5.0, 0.75, GS, { frame: false, sillc: WT }); kit.base = Mn;
      band(Mn, 0, Ln, -0.1, HN, YL); kit.base = Mn; kit.box('plaster', YLD, 0, Ln, 0, 0.35, 0, 0.012); pipe(0.15, HN, '#6a6c6e', 0.1); meter(4.0, 0.5, 0.55, 0.75, '#a8a49a');
      for (const [x, y] of [[0.2, 5.85], [0.2, 3.1], [3.4, 5.85]]) { kit.box('dark', '#1c1c1c', x - 0.05, x + 0.05, y - 0.012, y + 0.012, 0.0, 0.08); kit.box('dark', '#1c1c1c', x - 0.012, x + 0.012, y - 0.05, y + 0.05, 0.0, 0.08); } // ganci a croce
      cable(0.2, 3.4, 5.85); { const g = new THREE.CylinderGeometry(0.012, 0.012, 2.75, 4); g.translate(0.2, 4.47, 0.05); kit.add('dark', g, '#1c1c1c'); }
      I0();
      const Fyw = frame(FY.D(8.6, 0), unit(FY.D(8.6, 0), FY.D(8.6, -11))), Mw = Fyw.M(); kit.base = Mw; clearHoles(); // fianco del corpo alto sopra il tetto del corpetto
      for (const x of [1.6, 4.4]) win(x, 6.95, 7.45, 0.6, { n: 1, frame: WT, glass: '#262d31', sillc: WT }); band(Mw, 0, 11, HN - 0.4, HY, YL); I0(); }
    // ---- torretta della scala: cornice bianca, gelosia di mattoni, finestra stretta; porta bianca e contatori al piede
    { const M = FY.M(0, 0.35); kit.base = M; clearHoles();
      hole(-1.45, -0.3, 2.6, 7.3); kit.box('dark', '#2a201b', -1.45, -0.3, 2.6, 7.3, -0.3, -0.28);
      for (let j = 0, y = 2.64; y < 7.25; y += 0.13, j++) for (let x = -1.45 + (j % 2 ? 0.11 : 0.02); x < -0.38; x += 0.21) { if (y > 3.9 && y < 5.4 && x > -1.15 && x < -0.62) continue; kit.box('brick', ['#a4553c', '#9a4e37', '#ad5e43'][(j + Math.round(x * 10)) % 3], x, x + 0.14, y, y + 0.065, -0.22, -0.04); }
      kit.box('glass', '#3a4549', -1.08, -0.68, 3.95, 5.35, -0.14, -0.12); surround(-1.12, -0.64, 3.92, 5.38, WT, 0.06, 0.04); kit.box('matte', WT, -1.18, -0.58, 3.86, 3.92, 0, 0.1);
      hole(-1.45, -0.35, 0, 2.25); kit.box('matte', '#efede8', -1.45, -0.35, 0, 2.25, -0.14, -0.1); kit.box('glass', '#3a4549', -1.3, -0.5, 1.2, 2.05, -0.1, -0.09); kit.box('metal', '#9a9a96', -0.55, -0.45, 1.0, 1.1, -0.1, -0.05);
      band(M, -1.75, 0, -0.1, 7.75, WT); kit.base = M; kit.box('matte', '#e4e1da', -1.75, 0, 2.5, 2.6, 0, 0.06);
      kit.box('matte', '#ecebe6', -0.3, 0.3, 6.2, 6.75, 0.02, 0.32); I0();
      const Mc = FY.M(0, 0.1); kit.base = Mc; clearHoles(); meter(-2.6, 0.5, 0.55, 0.85, '#9e9a90'); scuri(-2.6, 4.0, 5.4, 0.7, GS, { frame: false, sillc: WT }); kit.base = Mc;
      band(Mc, -3.45, -1.75, -0.1, HO, OR); kit.base = Mc; kit.box('brick', BRK, -3.45, -3.0, 0, HO, 0, 0.05); I0(); }
    // ---- corpo arancione: portico in coppi su mensole di legno, show room, loggia d'angolo, pilastri di mattoni
    { const M = FO.M(); kit.base = M; clearHoles();
      hole(2.95, 4.45, 0, 2.5); kit.box('dark', '#1e1c1a', 2.95, 4.45, 0, 2.5, -0.3, -0.28); kit.box('glass', '#38423f', 2.95, 4.45, 0, 2.5, -0.2, -0.18);
      for (let x = 3.0; x < 4.42; x += 0.11) kit.box('metal', '#1e1e1e', x - 0.012, x + 0.012, 0, 2.5, -0.1, -0.07); for (const y of [0.1, 1.2, 2.4]) kit.box('metal', '#1e1e1e', 2.95, 4.45, y, y + 0.04, -0.1, -0.07); // porta col cancello di ferro
      const vetr = (a, b, y1, doors) => { hole(a, b, 0, y1); tp(M, (a + b) / 2, y1 / 2, -0.13, b - a, y1, tx.shop);
        for (const x of [a, b - 0.08, ...doors]) kit.box('matte', '#2a2d2e', x, x + 0.08, 0, y1, -0.12, -0.06); kit.box('matte', '#2a2d2e', a, b, y1 - 0.08, y1, -0.12, -0.06); kit.box('matte', '#2a2d2e', a, b, 0, 0.1, -0.12, -0.06); };
      vetr(5.55, 8.85, 2.55, [7.2]); aPlane(M, 7.2, 1.75, -0.1, 2.4, 0.42, tx.showTxt); tp(M, 6.4, 2.72, 0.02, 1.4, 0.24, tx.plateA); tp(M, 8.0, 2.72, 0.02, 1.4, 0.24, tx.plateB);
      vetr(10.9, 12.1, 2.45, []); kit.box('metal', '#b9b9b5', 11.0, 11.04, 0.9, 1.6, -0.05, 0.0);
      vetr(12.7, 15.0, 2.55, [13.85]); aPlane(M, 13.85, 1.75, -0.1, 2.0, 0.36, tx.showTxt); tp(M, 13.2, 2.72, 0.02, 1.3, 0.24, tx.plateB); tp(M, 14.4, 2.72, 0.02, 1.0, 0.24, tx.plateA);
      kit.box('matte', '#d9d3c4', 9.4, 10.4, 1.6, 2.3, 0, 0.02); tp(M, 9.9, 1.95, 0.025, 0.9, 0.6, tx.vendesi);
      // loggia d'angolo al primo piano
      hole(2.9, 4.55, 3.55, 6.2); kit.box('plaster', '#de8f40', 2.9, 4.55, 3.55, 6.2, -1.3, -1.2); kit.box('matte', '#d8d2c6', 2.9, 4.55, 6.1, 6.2, -1.3, 0); kit.box('matte', '#bcb4a6', 2.9, 4.55, 3.45, 3.55, -1.3, 0.05);
      hole(3.25, 4.1, 3.55, 5.75); kit.box('glass', '#2e3a3a', 3.25, 4.1, 3.55, 5.75, -1.22, -1.2); for (const x of [3.25, 3.65, 4.04]) kit.box('matte', '#5a3a2a', x, x + 0.06, 3.55, 5.75, -1.2, -1.16);
      for (const x of [2.9, 4.45]) kit.box('brick', BRK, x, x + 0.1, 3.55, 6.2, -1.3, 0.0);
      fk.railing(2.95, 4.5, 3.55, 1.0, -0.06, RL, { step: 0.11 }); kit.base = M;
      // primo piano: tre finestre con gli scuri verdi aperti e una grande con gli scuri chiusi
      openW(M, 6.3, 4.0, 5.4, 0.9); openW(M, 8.2, 4.0, 5.4, 0.9); openW(M, 11.6, 4.0, 5.4, 0.9, '#4a6a9a');
      scuri(13.9, 3.95, 5.45, 1.35, '#24432f', { frame: false, sillc: '#efe6d6' }); kit.base = M;
      band(M, X0, XO, -0.1, HO, OR); kit.base = M;
      for (const [a, b] of [[X0, X0 + 0.5], [XO - 0.45, XO]]) { kit.box('brick', BRK, a, b, 0, HO, 0, 0.06); for (let y = 0.07; y < HO; y += 0.075) kit.box('matte', '#c9b5a2', a, b, y, y + 0.012, 0.06, 0.062); }
      for (const xc of [6.3, 8.2, 11.6, 13.9]) kit.box('matte', '#d58a3e', xc - 0.6, xc + 0.6, 5.48, 5.62, 0, 0.04);
      pipe(9.3, HO, '#6a4a3a', 0.12); kit.box('plaster', '#d98b3c', X0, XO, 0, 0.3, 0, 0.012);
      I0(); }
    // ---- fianchi dell'arancione (verso la torretta e su via Canova)
    { const Fw = frame(FO.D(XO, 0), unit(FO.D(XO, 0), FO.D(XO, -10))), Mw = Fw.M(); kit.base = Mw; clearHoles();
      for (const xc of [1.3, 3.0]) { scuri(xc, 4.0, 5.4, 0.8, GS, { frame: false, sillc: '#efe6d6' }); kit.base = Mw; }
      hole(0.6, 2.1, 0, 2.5); kit.box('glass', '#2e3a3a', 0.6, 2.1, 0, 2.5, -0.14, -0.12); for (const x of [0.6, 1.33, 2.02]) kit.box('matte', '#2a2d2e', x, x + 0.08, 0, 2.5, -0.12, -0.06); aPlane(Mw, 1.35, 1.75, -0.1, 1.3, 0.24, tx.showTxt);
      band(Mw, 0, 3.6, -0.1, HO, OR); kit.base = Mw; kit.box('plaster', '#d98b3c', 0, 3.6, 0, 0.3, 0, 0.012); I0();
      const Fe = frame(FO.D(X0, -10), unit(FO.D(X0, -10), FO.D(X0, 0))), Me = Fe.M(); kit.base = Me; clearHoles();
      openW(Me, 4.2, 4.0, 5.4, 0.85); openW(Me, 6.9, 4.0, 5.4, 0.85);
      hole(8.4, 9.75, 3.55, 6.2); kit.box('plaster', '#de8f40', 8.4, 9.75, 3.55, 6.2, -1.55, -1.45); kit.box('matte', '#bcb4a6', 8.4, 9.75, 3.45, 3.55, -1.55, 0.05); kit.box('matte', '#d8d2c6', 8.4, 9.75, 6.1, 6.2, -1.55, 0); fk.railing(8.45, 9.7, 3.55, 1.0, -0.06, RL, { step: 0.11 }); kit.base = Me;
      const v = (a, b) => { hole(a, b, 0, 2.5); kit.box('glass', '#2e3a3a', a, b, 0, 2.5, -0.14, -0.12); for (const x of [a, b - 0.08]) kit.box('matte', '#2a2d2e', x, x + 0.08, 0, 2.5, -0.12, -0.06); kit.box('matte', '#2a2d2e', a, b, 2.42, 2.5, -0.12, -0.06); };
      v(5.6, 7.9); aPlane(Me, 6.75, 1.75, -0.1, 1.8, 0.32, tx.showTxt); v(2.4, 3.3);
      band(Me, 0, 10, -0.1, HO, OR); kit.base = Me; kit.box('brick', BRK, 9.5, 10, 0, HO, 0, 0.06); kit.box('plaster', '#d98b3c', 0, 10, 0, 0.3, 0, 0.012); pipe(0.2, HO, '#6a4a3a', 0.12); I0(); }
    // ---- portico in coppi su mensole di legno, sul fronte e sui due risvolti
    { const por = (F, x0, x1) => { const M = F.M(); kit.base = M; const d = 1.35, y0 = 3.32, y1 = 2.92;
        const g = new THREE.BoxGeometry(x1 - x0, 0.09, Math.hypot(d, y0 - y1)); g.rotateX(Math.atan2(y0 - y1, d)); g.translate((x0 + x1) / 2, (y0 + y1) / 2 + 0.05, d / 2); kit.add('roof', g, '#7a4a38');
        for (let x = x0 + 0.1; x < x1; x += 0.22) { const c = new THREE.CylinderGeometry(0.075, 0.075, Math.hypot(d, y0 - y1), 6, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); c.rotateY(Math.PI / 2); c.rotateX(Math.atan2(y0 - y1, d)); c.translate(x, (y0 + y1) / 2 + 0.1, d / 2); kit.add('roof', c, ['#86533e', '#7a4a38', '#90604a'][Math.round(x * 5) % 3]); }
        kit.box('matte', '#6a4632', x0, x1, y1 - 0.18, y1 + 0.02, d - 0.08, d); kit.box('matte', '#5a3a28', x0, x1, y0 - 0.12, y0, 0, 0.12);
        for (let x = x0 + 0.35; x < x1 - 0.2; x += 2.4) { kit.box('matte', '#6a4632', x - 0.06, x + 0.06, y1 - 0.15, y1 - 0.02, 0, d - 0.05); const b = new THREE.BoxGeometry(0.1, 0.1, 1.25); b.rotateX(-Math.PI / 4); b.translate(x, y1 - 0.5, 0.42); kit.add('matte', b, '#6a4632'); }
        I0(); };
      por(FO, X0 - 0.1, XO + 0.15); por(frame(FO.D(XO, 0), unit(FO.D(XO, 0), FO.D(XO, -10))), -0.15, 3.6); por(frame(FO.D(X0, -10), unit(FO.D(X0, -10), FO.D(X0, 0))), 6.4, 10.15); }
    // ---- parcheggio davanti al giallo, marciapiede, strisce degli stalli; piazzale in masselli davanti all'arancione
    const SK = [238.6, 197.4], Q2 = rd(121.6, -7.36);
    pavePoly(DATA, [SK, Q2, FY.D(-1.75, 0.8), FY.D(-1.75, 0.35), FY.D(0, 0.35), FY.D(0, 1.4), FY.D(10.71, 1.4), FY.D(10.71, -0.3), [246.1, 176.8], [247.6, 163.0], [242.0, 163.0], [241.2, 176.5], [238.85, 196.4]], 0.028, '#57575a', 'matte');
    pavePoly(FY, [[0, 0], [10.71, 0], [10.71, 1.4], [0, 1.4]], 0.13, '#c3beb3', 'matte');
    kit.base = FY.M(); kit.box('matte', '#8f8c86', 0, 10.71, 0, 0.13, 1.38, 1.5); for (let x = 0.3; x < 10.6; x += 2.5) kit.box('matte', '#eeeee8', x - 0.05, x + 0.05, 0.028, 0.036, 1.5, 6.4); I0();
    const QC = [266.0, 217.6], CN = [271.0, 193.9], QK = [265.2, 219.9]; // curva tenuta fuori da via Canova
    pavePoly(DATA, [FY.D(-1.75, 0.8), Q2, rd(142.0, -7.45), [265.6, 220.3], QC, [270.7, 195.4], FO.D(X0, -10), FO.D(X0, 0), FO.D(XO, 0), FY.D(-3.45, 0.1), FY.D(-1.75, 0.1)], 0.035, '#9a938a', 'pavers');
    // pilastri di mattoni col cappello di pietra bianca, muretto bianco, ringhiera nera ad anelli; passo carraio; curva su via Canova
    { const pilA = (p, q) => { const F2 = frame(p, unit(p, q)); kit.base = F2.M(); kit.box('brick', '#a3553d', -0.22, 0.22, 0, 1.3, -0.22, 0.22); kit.box('matte', '#f1efe8', -0.27, 0.27, 1.3, 1.38, -0.27, 0.27); kit.box('matte', '#f1efe8', -0.12, 0.12, 1.38, 1.44, -0.12, 0.12); I0(); col.addPolygon(F2.W([[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]), 1.4); };
      const run = (p, q) => { const F2 = frame(p, unit(p, q)), L = Math.hypot(q[0] - p[0], q[1] - p[1]); kit.base = F2.M(); kit.box('plaster', '#efede6', 0, L, 0, 0.42, -0.13, 0.13); kit.box('matte', '#d9d6ce', 0, L, 0.42, 0.46, -0.16, 0.16);
        fk.railing(0.22, L - 0.22, 0.46, 0.85, 0, RL, { step: 0.12, rings: true }); I0(); lineCol(p, q, 0.13, 1.3); };
      const S = [121.6, 124.2, 126.8, 129.4, 133.0, 135.6, 138.2, 140.1, 142.0];
      for (let i = 0; i < S.length; i++) { const p = rd(S[i], -7.6); pilA(p, rd(S[i] + 1, -7.6)); if (i && S[i - 1] !== 129.4) run(rd(S[i - 1] + 0.22, -7.6), rd(S[i] - 0.22, -7.6)); }
      const curve = []; for (let k = 0; k <= 4; k++) { const t = k / 4, a = rd(142.0, -7.6), c = QK, u = 1 - t; curve.push([u * u * a[0] + 2 * u * t * c[0] + t * t * QC[0], u * u * a[1] + 2 * u * t * c[1] + t * t * QC[1]]); }
      for (let k = 1; k < curve.length; k++) run(curve[k - 1], curve[k]);
      const ca = [QC, [267.9, 211.3], [269.3, 203.4], [270.7, 195.4]]; for (let k = 0; k < ca.length; k++) { pilA(ca[k], k < 3 ? ca[k + 1] : CN); if (k) run(ca[k - 1], ca[k]); }
      tp(RF.M(), 125.5, 0.95, 7.47, 0.45, 0.3, tx.vendesi, { rotY: Math.PI }); tp(RF.M(), 136.9, 0.95, 7.47, 0.45, 0.3, tx.vendesi, { rotY: Math.PI }); }
    // insegna su palo all'inizio della recinzione
    { const p = rd(121.0, -7.2); I0(); const g = new THREE.CylinderGeometry(0.06, 0.08, 6.6, 8); g.translate(p[0], 3.3, -p[1]); kit.add('metal', g, '#9aa0a4'); col.addPolygon(boxPolyRot(p[0], -p[1], 0.16, 0.16, 0), 6.6);
      const Fs = frame(p, unit(p, rd(121.0, 0))); kit.base = Fs.M(); kit.box('metal', '#8a9094', -0.47, 0.47, 3.7, 6.5, -0.05, 0.05); I0();
      tp(Fs.M(), 0, 5.1, 0.056, 0.9, 2.6, tx.poleSign); tp(Fs.M(), 0, 5.1, -0.056, 0.9, 2.6, tx.poleSign, { rotY: Math.PI }); }
    // attraversamento ciclabile davanti al parcheggio: quadretti bianchi sui due bordi della pista
    kit.base = RF.M(); for (let s = 109.6; s < 121.2; s += 1.0) for (const z of [5.2, 7.15]) kit.box('matte', '#ecebe5', s, s + 0.5, 0.03, 0.04, z - 0.25, z + 0.25); I0();
    // auto: due nel parcheggio, una davanti allo show room
    carAt(FY.D(4.05, 4.1), [0.6, -0.8], '#1d2022'); carAt(FY.D(-2.6, 3.6), [0.6, -0.8], '#8f9396'); carAt(FO.D(7.0, 3.3), [0.9837, 0.18], '#1b1d20');
    bdA.h = HEIGHTS[MC_NEGOZI]; if (bdA.collider) bdA.collider.height = bdA.h;
  }
  I0();
}
