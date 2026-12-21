// Via Barina, margine del paese (x 210-378) fino all'incrocio con via Sant'Antonio (rilievo Street View aprile 2025,
// punti m00-m18). Ogni casa è scritta a sé.
//  Lato sud, da ovest (dopo via Galileo Galilei):
//  - recinzione in cemento traforato a quadri e rombi sul cordolo, lauro alto dietro, striscia d'erba davanti; palo di
//    cemento, cartello immobiliare generico all'angolo
//  - B13 villa bianca a due piani: tetto a padiglione con lo sporto largo e scuro, balcone lungo con la fascia marrone e
//        le tre ringhierine bianche, avvolgibili marroni, portafinestra grande con la grata bianca a riquadri, scala
//        esterna bianca sul fianco est con la tenda; palma e albero in fiore rosa nel giardino
//  - cancello marrone a griglia (carraio e pedonale), lampione a globo, muretto bianco coi vasi
//  - B14 casa vecchia grigia a due piani col sottotetto: quattro colonne di scuri grigio-azzurri chiusi, quattro
//        bocche d'aerazione a lamelle, comignolo alto sull'angolo ovest
//  - B15 casa rurale lunga in rovina: parte ovest sporgente con la porta di tavole, le finestrelle con le inferriate e
//        la canna fumaria crollata (il vano scuro coi mattoni); parte est arretrata con gli scuri rossicci e grigi,
//        le feritoie, l'edera; coppi col muschio, intonaco scrostato coi mattoni a vista
//  - B16 torretta a tre livelli: bocca a lamelle e finestra aperta in alto, scuri rossicci, porta alta con l'avviso
//  - cancello in rete col telo verde, rete col telo, siepe incolta, terreno abbandonato; cartello del parcheggio
//  - muro in lastre di pietra rosata coi pilastrini, cancello scorrevole grigio scuro, passo carraio
//  - B17 casa bianca a tre piani: scuri bordeaux, portefinestre con la ringhierina nera, finestrelle senza scuri,
//        immagine votiva col lumino, lanterna su mensola a riccioli, comignolo bianco; albero capitozzato davanti
//  - B18 casa bassa col sottotetto: tre abbaini a capanna, comignolo alto bianco, siepe e due alberelli potati;
//        corpo est a due piani col timpano; rastrelliere davanti al muro
//  - stradina asfaltata verso sud
//  - B21 schiera: parte A bianca a due piani con la finestra verticale della scala, scuri marrone scuro, colombe
//        decorative, zoccolo alla palladiana, paletti bianchi; parte B grigia: porta con la pensilina in ferro e vetro,
//        ringhiera in ferro battuto a riccioli, poi il tratto scrostato con gli avvolgibili color pesca e il muretto in
//        blocchi esagonali; fianco est col balconcino e la parabola, stradina in ghiaia, palma
//  Lato nord: muro di cemento macchiato, recinzione in cemento lavorato a rosoni con il lauro, cancelletto con l'arco,
//  pilastro bianco col citofono, lampione, contatori, cancello marrone in ferro battuto, siepe fitta; stradella dei
//  Gelsi; palo col trasformatore, muro bianco coi contatori e le cassette, muretto coi graticci, cavalletti
//  pubblicitari generici; officina delle macchine da giardino (piazzale, pergola, bombole, tronchi, capannone basso
//  con le tre porte a vetri, tettoia coi trattorini rossi, motozappe, alberi capitozzati, faro); stradina; muretto
//  bianco col cancello scorrevole marrone; furgone bianco, palo col trasformatore, rete col telo verde e i divieti;
//  B19 casa bianca a due piani col balcone a parapetto pieno e gli scuri verdi, cortile con l'auto; cancello in legno
//  ad arco, cancello grigio ad arco, B20 ripostiglio; recinzione nera coi cartelli di cantiere generici; guardrail,
//  cancello col telo verde, contatore, cedro.
// Scritte generiche, nessun marchio, nessun nome di ditta o di famiglia.
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { hedgeBox } from './hedges.js';
import { I, geo, shade, extrude, roof, chimney, antenna, hedgeLine, pipe, surface, rail } from './casekit.js';
import { frame, fac, span, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, satDish, recollide } from './dantesud.js';
import { opn, acWall, mailbox, lantern } from './barinacentro.js';

export const BM = { B13: 367674171, B14: 367671819, B15: 367675653, B16: 367671960, B17: 367673749, B18: 367670321, B19: 367672568, B20: 367673259, B21: 367674463 };
const HGT = { B13: 6.6, B14: 8.6, B15: 7.1, B16: 9.6, B17: 9.4, B18: 5.4, B19: 7.0, B20: 3.0, B21: 7.6 };
for (const [k, id] of Object.entries(BM)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- via Barina (asse = linea OSM, cigli a 3.6 m)
const RDP = [[177.5, -512.8], [214.3, -505.6], [262.6, -499.3], [305.4, -494.8], [374.4, -488.9], [379.3, -488.8]], W2 = 3.6;
const axisY = (x) => { for (let k = 0; k < RDP.length - 1; k++) { const [a, b] = [RDP[k], RDP[k + 1]]; if (x <= b[0] || k === RDP.length - 2) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return RDP[0][1]; };
const roadN = (x) => axisY(x) + W2, roadS = (x) => axisY(x) - W2;
const S_ = (x, off = 0) => [x, roadS(x) - off]; // punto oltre il ciglio sud
const N_ = (x, off = 0) => [x, roadN(x) + off]; // punto oltre il ciglio nord
const vS = (F, u) => { let v = 0; for (let k = 0; k < 6; k++) { const [x, y] = F.p(u, v); v += (roadS(x) - y) / Math.cos(F.ang); } return v; };
const lot = (A, ang, L, D, strip) => { const F = frame(A, ang), sb = Math.max(0, strip - Math.min(vS(F, 0), vS(F, L))); return { F, L, sb, D, R: F.R(0, L, -D - sb, -sb) }; };

// ---------------------------------------------------------------- colori
const WHT = '#f2f0ea', BLK = '#262624', BORD = '#6e2430', PEACH = '#e3a07c', RUST = '#94573c', GRYW = '#8e8c84';

// ---------------------------------------------------------------- texture
export function textures(canvasTex) {
  const r = mulberry(9301);
  const text = (g, t, x, y, font, col, al = 'center') => { g.fillStyle = col; g.font = font; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const specks = (g, w, h, n, rr, a = 0.07, s = 3) => { for (let k = 0; k < n; k++) { const q = rr() * a; g.fillStyle = rr() < 0.5 ? `rgba(0,0,0,${q})` : `rgba(255,255,255,${q})`; g.fillRect(rr() * w, rr() * h, 1 + rr() * s, 1 + rr() * s); } };
  // intonaco liscio con la grana e qualche macchia
  const grain = (base, seed, stain = '90,80,60') => canvasTex(256, 256, (g, w, h) => {
    const rr = mulberry(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); specks(g, w, h, 1500, rr, 0.06, 3);
    for (let k = 0; k < 6; k++) { const x = rr() * w, y = rr() * h, rad = 20 + rr() * 60, gr = g.createRadialGradient(x, y, 2, x, y, rad); gr.addColorStop(0, `rgba(${stain},0.035)`); gr.addColorStop(1, `rgba(${stain},0)`); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    for (let x = 0; x < w; x += 6 + rr() * 20) { g.fillStyle = `rgba(60,60,50,${0.02 + rr() * 0.05})`; g.fillRect(x, 0, 1 + rr() * 2, 10 + rr() * 40); } // colature leggere sotto la gronda
  });
  // muretto di cemento con le colature gialle e nere (lato nord, x 213-223)
  const cwallY = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#cdc6b0'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2 + r() * 5) { const l = 30 + r() * 90, a = 0.06 + r() * 0.2; g.fillStyle = r() < 0.55 ? `rgba(190,150,50,${a})` : `rgba(60,60,52,${a * 0.8})`; g.fillRect(x, 6, 1.5 + r() * 4, l); }
    for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(80,76,66,0.35)'; g.fillRect(x, 0, 2, h); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, 0, w, 6); g.fillStyle = 'rgba(80,96,44,0.3)'; g.fillRect(0, h - 12, w, 12);
  });
  // pannello in cemento traforato a quadri e rombi (dietro si vede il lauro)
  const latt = canvasTex(256, 112, (g, w, h) => {
    g.fillStyle = '#a4a292'; g.fillRect(0, 0, w, h); g.fillStyle = '#26381f'; g.fillRect(8, 8, w - 16, h - 16);
    const c = '#cfcbbd'; g.fillStyle = c;
    for (let k = 0; k < 4; k++) { const x0 = 8 + k * 60; g.fillRect(x0, 8, 6, h - 16); // montanti
      const cx = x0 + 33, cy = h / 2; g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4); g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(-15, -15, 30, 30); g.restore(); // rombo
      g.strokeStyle = c; g.lineWidth = 5; g.strokeRect(cx - 9, cy - 9, 18, 18); g.lineWidth = 4; g.beginPath(); g.moveTo(x0 + 6, 8); g.lineTo(cx - 9, cy - 9); g.moveTo(x0 + 60, 8); g.lineTo(cx + 9, cy - 9); g.moveTo(x0 + 6, h - 8); g.lineTo(cx - 9, cy + 9); g.moveTo(x0 + 60, h - 8); g.lineTo(cx + 9, cy + 9); g.stroke(); }
    g.fillRect(8, 8, w - 16, 5); g.fillRect(8, h - 13, w - 16, 5); g.fillStyle = 'rgba(70,74,50,0.25)'; g.fillRect(0, h - 20, w, 20); specks(g, w, h, 500, r, 0.1, 2);
  });
  // pannello in cemento lavorato a rosoni (lato nord, x 223-242)
  const grille = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#b8b4a2'; g.fillRect(0, 0, w, h); g.fillStyle = '#27381f'; g.fillRect(6, 6, w - 12, h - 12);
    const c = '#c6c1ae'; g.strokeStyle = c; g.fillStyle = c;
    for (let k = 0; k < 3; k++) { const cx = 6 + (k + 0.5) * (w - 12) / 3, cy = h / 2, s = (w - 12) / 6;
      g.lineWidth = 5; g.strokeRect(cx - s + 4, 10, 2 * s - 8, h - 20); g.lineWidth = 4; g.strokeRect(cx - s * 0.55, cy - s * 0.55, s * 1.1, s * 1.1);
      g.beginPath(); g.arc(cx, cy, s * 0.34, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(an) * s * 0.2, cy + Math.sin(an) * s * 0.2, 7, 3, an, 0, 7); g.fill(); }
      g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(cx + dx * s * 0.55, cy + dy * s * 0.55); g.lineTo(cx + dx * (s - 4), cy + dy * (h / 2 - 10)); g.stroke(); } }
    specks(g, w, h, 400, r, 0.12, 2); g.fillStyle = 'rgba(90,90,70,0.2)'; g.fillRect(0, h - 10, w, 10);
  });
  // lastre di pietra rosata lucidata (muro sud x 310-337): una lastra per tile, giunto scuro a sinistra
  const slab = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#d2b5a0'; g.fillRect(0, 0, w, h); specks(g, w, h, 2200, r, 0.16, 2);
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(${r() < 0.5 ? '150,110,90' : '240,225,210'},${0.15 + r() * 0.25})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 40 - 20, w * 0.7, y + r() * 40 - 20, w, y + r() * 20 - 10); g.stroke(); }
    for (let k = 0; k < 5; k++) { const x = r() * w, y = r() * h, rad = 20 + r() * 50, gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, 'rgba(170,140,120,0.25)'); gr.addColorStop(1, 'rgba(170,140,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    g.fillStyle = '#8a7466'; g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(80,70,50,0.3)'; g.fillRect(0, h - 14, w, 14);
  });
  // zoccolo alla palladiana (scaglie di marmo colorate e fughe)
  const palla = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#c4b6a2'; g.fillRect(0, 0, w, h); g.fillStyle = '#8e857a'; g.fillRect(0, 0, w, h);
    const cols = ['#e8dcc8', '#c89a7a', '#a86a52', '#d8c8a8', '#9a9a92', '#e4d0b0', '#b8865e', '#f0e6d4', '#7a6a5e'];
    for (let y = 2; y < h; y += 13 + r() * 6) for (let x = -4; x < w; x += 14 + r() * 12) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); const sx = 10 + r() * 12, sy = 8 + r() * 8; g.moveTo(x, y + r() * 4); g.lineTo(x + sx, y + r() * 3); g.lineTo(x + sx + r() * 3, y + sy); g.lineTo(x + r() * 3, y + sy - r() * 3); g.closePath(); g.fill(); }
    g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, w, 5);
  });
  // blocchi di cemento esagonali traforati (muretto davanti a B21 est)
  const hexBlock = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = '#9a9890'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 3; row++) for (let k = -1; k < 9; k++) { const cx = 16 + k * 32 + (row % 2) * 16, cy = 16 + row * 28; g.fillStyle = '#1e2a1a'; g.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + Math.cos(an) * 11, cy + Math.sin(an) * 11); } g.closePath(); g.fill(); }
    specks(g, w, h, 600, r, 0.15, 2); g.fillStyle = 'rgba(60,80,40,0.35)'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#b4b2a8'; g.fillRect(0, 0, w, 4);
  });
  // telo ombreggiante verde scuro sulla rete
  const shadeNet = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2c4a32'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.1})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(120,160,120,0.08)'; g.fillRect(x, 0, 1, h); } g.fillStyle = 'rgba(200,210,200,0.25)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); });
  // telo frangivista verde (cancello e rete est)
  const greenScreen = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#3e6a3a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,40,20' : '120,170,100'},0.25)`; g.fillRect(r() * w, r() * h, 2, 2); } });
  // cartellini e insegne generiche
  const board = (bg, draw, W = 256, H = 160) => canvasTex(W, H, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); draw(g, w, h); });
  const vendesi = board('#f4f4f0', (g, w, h) => { g.strokeStyle = '#2a4a8a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'VENDESI', w / 2, 50, 'bold 44px Arial', '#2a4a8a'); g.fillStyle = 'rgba(60,60,60,0.55)'; for (const [y, l] of [[92, 170], [112, 130], [132, 150]]) g.fillRect((w - l) / 2, y, l, 8); });
  const aframe = board('#f2f0ea', (g, w, h) => { g.fillStyle = '#c8302a'; g.fillRect(0, 0, w, 52); text(g, 'OFFERTE', w / 2, 27, 'bold 34px Arial', '#ffffff'); text(g, 'ATTREZZI', w / 2, 80, 'bold 26px Arial', '#2a2a28'); text(g, 'DA GIARDINO', w / 2, 112, 'bold 24px Arial', '#2a2a28'); g.fillStyle = '#e8a020'; g.fillRect(40, 132, w - 80, 14); }, 160, 256);
  const constr = board('#f2c81a', (g, w, h) => { g.strokeStyle = '#1e1e1e'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); text(g, 'CANTIERE', w / 2, 48, 'bold 40px Arial', '#1e1e1e'); text(g, 'LAVORI IN CORSO', w / 2, 96, 'bold 22px Arial', '#1e1e1e'); g.fillStyle = 'rgba(30,30,30,0.6)'; g.fillRect(50, 120, w - 100, 8); });
  const noEntry = board('#f4f4f0', (g, w, h) => { g.strokeStyle = '#c82a2a'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, 58, 40, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 28, 30); g.lineTo(w / 2 + 28, 86); g.stroke(); g.fillStyle = '#1e1e1e'; g.beginPath(); g.arc(w / 2, 44, 8, 0, 7); g.fill(); g.fillRect(w / 2 - 6, 54, 12, 26); text(g, 'VIETATO L\'ACCESSO', w / 2, 118, 'bold 18px Arial', '#1e1e1e'); text(g, 'AI NON ADDETTI', w / 2, 140, 'bold 18px Arial', '#1e1e1e'); }, 192, 160);
  const parkP = board('#2a5aa8', (g, w, h) => { g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'P', w / 2 - 14, h / 2 - 6, 'bold 84px Arial', '#ffffff'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w - 50, h / 2 + 30); g.lineTo(w - 18, h / 2 + 46); g.lineTo(w - 50, h / 2 + 62); g.fill(); g.fillRect(w - 80, h / 2 + 40, 32, 12); }, 128, 160);
  const notice = board('#f2f0e8', (g, w, h) => { text(g, 'AVVISO', w / 2, 22, 'bold 22px Arial', '#b8302a'); g.fillStyle = 'rgba(40,40,40,0.6)'; for (let y = 46; y < h - 12; y += 12) g.fillRect(12, y, w - 24 - r() * 30, 5); }, 128, 160);
  const votive = board('#c8a040', (g, w, h) => { g.fillStyle = '#2a3a6a'; g.fillRect(8, 8, w - 16, h - 16); const gr = g.createRadialGradient(w / 2, 50, 4, w / 2, 50, 40); gr.addColorStop(0, 'rgba(255,230,150,0.9)'); gr.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8d0b0'; g.beginPath(); g.arc(w / 2, 52, 13, 0, 7); g.fill(); g.fillStyle = '#3a5aa8'; g.beginPath(); g.moveTo(w / 2 - 14, 44); g.quadraticCurveTo(w / 2, 30, w / 2 + 14, 44); g.lineTo(w / 2 + 28, h - 14); g.lineTo(w / 2 - 28, h - 14); g.closePath(); g.fill();
    g.fillStyle = '#c8302a'; g.fillRect(w / 2 - 12, 70, 24, 56); g.fillStyle = '#e8d0b0'; g.beginPath(); g.arc(w / 2 + 4, 84, 7, 0, 7); g.fill(); }, 96, 160);
  // cassette e contatori
  const meterCab = board('#b4b6b4', (g, w, h) => { for (const x0 of [6, w / 2 + 3]) { g.fillStyle = '#c4c6c4'; g.fillRect(x0, 6, w / 2 - 9, h - 12); g.fillStyle = '#7a7c7a'; g.fillRect(x0 + (w / 2 - 9) / 2 - 4, h / 2 - 8, 8, 16); for (let y = 16; y < 40; y += 6) { g.fillStyle = '#8a8c8a'; g.fillRect(x0 + 8, y, w / 2 - 25, 3); } } }, 128, 192);
  const letterGrid = board('#e8e6e0', (g, w, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = 8 + i * 40, y = 8 + j * 36; g.fillStyle = '#9a9c9e'; g.fillRect(x, y, 34, 30); g.fillStyle = '#2a2c2e'; g.fillRect(x + 6, y + 6, 22, 3); g.fillStyle = '#f4f4f0'; g.fillRect(x + 8, y + 18, 16, 6); } }, 128, 160);
  const intercom = board('#c8cacc', (g, w, h) => { g.fillStyle = '#2a2c2e'; g.fillRect(14, 10, 36, 26); for (let k = 0; k < 4; k++) { g.fillStyle = '#f4f4f0'; g.fillRect(10, 46 + k * 18, 32, 11); g.fillStyle = '#3a3c3e'; g.beginPath(); g.arc(50, 51 + k * 18, 4, 0, 7); g.fill(); } }, 64, 128);
  // porta a vetri del negozio: alluminio, dentro i listelli e la merce
  const shopDoor = board('#3a3e40', (g, w, h) => { g.fillStyle = '#5a5e60'; g.fillRect(10, 10, w - 20, h - 20); for (let x = 16; x < w - 16; x += 12) { g.fillStyle = r() < 0.5 ? '#c8a060' : '#a8783e'; g.fillRect(x, 20, 8, h * 0.62); } g.fillStyle = '#c8302a'; g.fillRect(24, h * 0.72, 40, 30); g.fillStyle = '#2a6a3a'; g.fillRect(74, h * 0.7, 30, 36); g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(60, 0); g.lineTo(10, h); g.lineTo(-30, h); g.fill(); g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); }, 128, 256);
  // tendine a vetro
  const curtain = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#e6e2d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e3436'; g.fillRect(0, 0, w, h * 0.12); for (let x = 2; x < w; x += 8) { g.fillStyle = `rgba(200,195,180,${0.3 + r() * 0.4})`; g.fillRect(x, h * 0.12, 3, h); } for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(170,165,150,0.5)'; g.beginPath(); g.arc(r() * w, h * 0.3 + r() * h * 0.6, 6 + r() * 8, 0, 7); g.stroke(); } });
  return {
    white13: grain('#efede6', 21), white17: grain('#f1efe8', 22), creamA: grain('#ece6d8', 23, '70,70,60'), white19: grain('#f0eee8', 24), plaster18: grain('#ede9de', 25),
    shop: grain('#eeece6', 28),
    cwallY, latt, grille, slab, palla, hexBlock, shadeNet, greenScreen, vendesi, aframe, constr, noEntry, parkP, notice, votive, meterCab, letterGrid, intercom, shopDoor, curtain,
  };
}

// ---------------------------------------------------------------- muro vecchio disegnato sulla singola facciata
// una texture per facciata (larghezza Lf, altezza H in metri, vani hs in coordinate di facciata da x0): così le colature
// partono davvero dalla gronda e da sotto ogni davanzale, l'umidità sale solo dalla base e la scrostatura col bordo
// ondulato segue il muro intero, come nelle foto (calce bianca o cemento grigio annerito dalla muffa)
const OLDW = {
  14: { base: '#a8a49a', under: '#8c8a82', brick: 0.15, flakes: 6, mould: 0.9, damp: 0.55 },
  15: { base: '#d3cec1', under: '#a6a296', brick: 0.55, flakes: 16, mould: 1.0, tide: 1.3, damp: 0.45 },
  16: { base: '#b4aea1', under: '#96928a', brick: 0.3, flakes: 8, mould: 1.25, tide: 0.9, damp: 0.55 },
  B: { base: '#cac7be', under: '#b2afa6', brick: 0.04, flakes: 5, mould: 0.95, damp: 0.4 },
  Bb: { base: '#bdbab1', under: '#a5a299', brick: 0.04, flakes: 4, mould: 1.0, damp: 0.4 },
  21: { base: '#c6c3ba', under: '#d2d0c8', brick: 0.08, flakes: 8, mould: 0.95, damp: 0.4 },
};
export function oldWallTex(canvasTex, Lf, H, hs, key, seed) {
  const o = typeof key === 'object' ? key : OLDW[key], kx = Math.min(96, 1024 / Lf), ky = Math.min(96, 1024 / H), W = Math.max(64, Math.round(Lf * kx)), Hp = Math.max(64, Math.round(H * ky));
  return canvasTex(W, Hp, (g, w, h) => {
    const rr = mulberry(seed), X = (x) => x * kx, Y = (y) => h - y * ky, M = o.mould;
    const spk = (n, a, sz) => { for (let k = 0; k < n; k++) { const q = rr() * a; g.fillStyle = rr() < 0.5 ? `rgba(0,0,0,${q})` : `rgba(255,255,255,${q})`; g.fillRect(rr() * w, rr() * h, 1 + rr() * sz, 1 + rr() * sz); } };
    const blob = (x, y, rad, c, a) => { const gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); };
    const streak = (x, y, wd, len, c, a) => { for (const [f, l] of [[1, 0.75], [0.6, 1], [0.3, 0.85]]) { const L = len * l * (0.8 + rr() * 0.4), gr = g.createLinearGradient(0, y, 0, y + L); gr.addColorStop(0, `rgba(${c},${a / 3})`); gr.addColorStop(0.5, `rgba(${c},${a / 5})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - wd * f / 2 + (rr() - 0.5) * wd * 0.3, y, Math.max(1, wd * f), L); } };
    g.fillStyle = o.base; g.fillRect(0, 0, w, h); spk(w * h / 60, 0.08, 3);
    // macchie di sporco e muffa sparse
    for (let k = 0; k < Lf * H * 1.6; k++) { const c = rr() < 0.45 ? '70,76,58' : rr() < 0.55 ? '42,42,38' : '128,120,98'; blob(rr() * w, rr() * h, (0.2 + rr() * 0.8) * kx, c, (0.08 + rr() * 0.16) * M); }
    // scrostatura bassa col bordo ondulato (l'intonaco caduto lascia il grezzo sotto e la riga scura del bordo)
    if (o.tide) { g.beginPath(); g.moveTo(0, h); let y = o.tide; for (let x = 0; x <= Lf + 0.01; x += 0.15) { y = Math.max(0.4, Math.min(o.tide + 0.7, y + (rr() - 0.5) * 0.35 + (o.tide - y) * 0.08)); g.lineTo(X(x), Y(y)); } g.lineTo(w, h); g.closePath();
      g.save(); g.fillStyle = o.under; g.fill(); g.clip(); spk(w * h / 30, 0.14, 4); for (let k = 0; k < Lf * 3; k++) blob(rr() * w, Y(rr() * o.tide), (0.15 + rr() * 0.4) * kx, rr() < 0.5 ? '120,80,60' : '60,58,50', 0.25); g.restore();
      g.strokeStyle = 'rgba(110,80,55,0.75)'; g.lineWidth = Math.max(2, 0.04 * ky); g.stroke(); }
    // intonaco caduto qua e là (mattoni o grezzo)
    const inHole = (x, y) => hs.some(([a, b, c, d]) => x > a - 0.2 && x < b + 0.2 && y > c - 0.2 && y < d + 0.2);
    for (let k = 0, n = 0; k < 60 && n < o.flakes * Lf * H / 70; k++) { const x = rr() * Lf, y = 0.4 + rr() * (H - 0.8); if (inHole(x, y)) continue; n++;
      const rx = (0.15 + rr() * 0.45) * kx, ry = (0.1 + rr() * 0.3) * ky, cx = X(x), cy = Y(y), brick = rr() < o.brick;
      g.save(); g.beginPath(); for (let i = 0; i < 28; i++) { const an = i / 28 * Math.PI * 2, f = 0.6 + rr() * 0.45; g.lineTo(cx + Math.cos(an) * rx * f, cy + Math.sin(an) * ry * f); } g.closePath();
      g.fillStyle = brick ? '#8a6656' : o.under; g.fill(); g.clip();
      if (brick) { const bh = 0.065 * ky, bw = 0.27 * kx; for (let yy = cy - ry, r = 0; yy < cy + ry; yy += bh, r++) for (let xx = cx - rx - (r % 2) * bw / 2; xx < cx + rx; xx += bw) { g.fillStyle = `rgb(${(128 + rr() * 40) | 0},${(80 + rr() * 26) | 0},${(64 + rr() * 20) | 0})`; g.fillRect(xx, yy, bw - 2, bh - 2); } }
      else spk(400, 0.14, 3);
      g.restore(); g.strokeStyle = 'rgba(60,54,46,0.22)'; g.lineWidth = 1; g.stroke(); }
    // fascia scura sotto la gronda e colature lunghe che scendono dal tetto (nere, a nuvola)
    { const gr = g.createLinearGradient(0, 0, 0, (0.6 + 0.5 * M) * ky); gr.addColorStop(0, `rgba(38,38,34,${0.45 * M})`); gr.addColorStop(1, 'rgba(38,38,34,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    for (let x = 0; x < Lf; x += 0.08 + rr() * rr() * 0.7) streak(X(x), 0, (0.04 + rr() * 0.16) * kx, (0.4 + rr() * rr() * H * 0.75) * ky, '36,37,33', (0.12 + rr() * 0.3) * M);
    for (let k = 0; k < Lf * 0.5; k++) streak(rr() * w, rr() * 0.3 * ky, (0.4 + rr() * 1.1) * kx, (1.0 + rr() * H * 0.55) * ky, '40,42,36', (0.08 + rr() * 0.14) * M);
    // sotto ogni davanzale le colature scure e la macchia verdastra, sopra l'architrave l'alone
    for (const [a, b, c, d] of hs) { if (d - c < 0.25) continue;
      if (c > 0.3) { for (let k = 0; k < 2 + (b - a) * 2; k++) { const x = a + rr() * (b - a); streak(X(x), Y(c - 0.06), (0.06 + rr() * 0.2) * kx, (0.3 + rr() * Math.min(1.8, c - 0.1)) * ky, '34,36,30', (0.15 + rr() * 0.3) * M); }
        for (const x of [a + 0.05, b - 0.05]) streak(X(x), Y(c - 0.06), 0.16 * kx, Math.min(1.6, c) * ky, '34,36,30', 0.4 * M);
        blob(X((a + b) / 2), Y(c - 0.25), (b - a) * 0.5 * kx, '70,78,56', 0.22 * M); }
      blob(X((a + b) / 2), Y(d + 0.15), (b - a) * 0.6 * kx, '48,48,42', 0.16 * M); }
    // umidità di risalita alla base e schizzi di terra
    { const gb = g.createLinearGradient(0, Y(1.0), 0, h); gb.addColorStop(0, 'rgba(58,66,42,0)'); gb.addColorStop(1, `rgba(58,66,42,${o.damp})`); g.fillStyle = gb; g.fillRect(0, Y(1.0), w, h - Y(1.0)); }
    for (let k = 0; k < Lf * 6; k++) blob(rr() * w, Y(rr() * 0.3), (0.05 + rr() * 0.15) * kx, '60,54,44', 0.25);
  });
}

// ======================================================================== costruzione
export function buildBarinaMargine({ kit, scene, world, col, texPlane, canvasTex }) {
  const Bm = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(9317);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tx = textures(canvasTex);
  let owSeed = 501; const ow = (key, x0, x1, H, hs) => oldWallTex(canvasTex, x1 - x0, H, hs.map(([a, b, c, d]) => [Math.min(a, b) - x0, Math.max(a, b) - x0, c, d]), key, owSeed++);
  const T = (x, y, a = 0) => new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, -y);
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = Bm.get(BM[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const segM = (A, B) => { const a = Math.atan2(B[1] - A[1], B[0] - A[0]); return { a, L: Math.hypot(B[0] - A[0], B[1] - A[1]), M: new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]) }; };
  const segCol = (A, B, hw, h) => { const { a, L } = segM(A, B); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, hw, a), h); };
  // tratti di recinzione: a sud da est verso ovest (z locale verso la strada), a nord da ovest verso est (z verso la strada)
  const sSeg = (xa, xb, off, fn) => { const A = S_(xb, off), B = S_(xa, off), s = segM(A, B); kit.base = s.M; fn({ ...s, A, B, lx: (x) => (xb - x) / (xb - xa) * s.L }); I(kit); return { A, B }; };
  const nSeg = (xa, xb, off, fn) => { const A = N_(xa, off), B = N_(xb, off), s = segM(A, B); kit.base = s.M; fn({ ...s, A, B, lx: (x) => (x - xa) / (xb - xa) * s.L }); I(kit); return { A, B }; };
  // striscia di fondo lungo il ciglio tra le distanze o0 e o1 (side 1 sud, -1 nord)
  const band = (side, xa, xb, o0, o1, kind, y = 0.066) => { const P = side > 0 ? S_ : N_, a = [], b = []; for (let x = xa; ; x = Math.min(xb, x + 3)) { a.push(P(x, o0)); b.push(P(x, o1)); if (x >= xb) break; } surface(o, [...a, ...b.reverse()], kind, y); };
  const strip = (F, u0, u1, sb, kind, y = 0.066) => surface(o, [F.p(u0, -sb), F.p(u1, -sb), F.p(u1, vS(F, u1)), F.p(u0, vS(F, u0))], kind, y);
  const ground = (F) => F.M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2));
  void ground;
  // rivestimento a texture sulla griglia della facciata (tile tw×th da x0, y 0), coi vani lasciati scoperti; ogni pezzo
  // prende solo la sua parte di texture (niente texture schiacciate nelle celle strette)
  const cladG = (M, x0, x1, y0, y1, map, holes, z = 0.012, tw = 4, th = 3) => {
    const H = holes.map(([a, b, c, d]) => [Math.min(a, b), Math.max(a, b), c, d]).filter((h) => h[1] > x0 && h[0] < x1 && h[3] > y0 && h[2] < y1);
    const gx = []; for (let x = x0 + tw; x < x1 - 0.01; x += tw) gx.push(x); const gy = []; for (let y = th; y < y1 - 0.01; y += th) if (y > y0 + 0.01) gy.push(y);
    const xs = [...new Set([x0, x1, ...gx, ...H.flatMap((h) => [h[0], h[1]]).map((v) => Math.min(x1, Math.max(x0, v)))])].sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...gy, ...H.flatMap((h) => [h[2], h[3]]).map((v) => Math.min(y1, Math.max(y0, v)))])].sort((a, b) => a - b);
    const cell = (xa, xb, ya, yb) => { const w = xb - xa, h = yb - ya; if (w < 0.01 || h < 0.01) return;
      const kx = Math.floor(((xa + xb) / 2 - x0) / tw), ky = Math.floor((ya + yb) / 2 / th), u0 = (xa - x0) / tw - kx, u1 = (xb - x0) / tw - kx, v0 = ya / th - ky, v1 = yb / th - ky;
      const m = tp(M, xa + w / 2, ya + h / 2, z, w, h, map); const uv = m?.geometry?.attributes?.uv; if (uv) { uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0); uv.needsUpdate = true; } };
    for (let j = 0; j < ys.length - 1; j++) { const ya = ys[j], yb = ys[j + 1], ym = (ya + yb) / 2; if (yb - ya < 0.01) continue;
      const brk = new Set([...gx]); let run = null;
      const flush = (xe) => { if (run !== null && xe - run > 0.01) cell(run, xe, ya, yb); run = null; };
      for (let i = 0; i < xs.length - 1; i++) { const xm = (xs[i] + xs[i + 1]) / 2, inH = H.some((h) => xm > h[0] && xm < h[1] && ym > h[2] && ym < h[3]);
        if (inH) flush(xs[i]); else { if (run !== null && brk.has(xs[i])) flush(xs[i]); if (run === null) run = xs[i]; } }
      flush(x1); }
  };
  // scuri in legno chiusi a filo (case vecchie): anta a doghe orizzontali con la battuta in mezzo
  const oldShut = (Op, x, y, w, h, c, o2 = {}) => { Op.hole(x, y, w, h);
    kit.box('dark', '#1c1a18', x - w / 2, x + w / 2, y, y + h, 0.001, 0.006); kit.box('matte', c, x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.02, y + h - 0.02, 0.006, 0.035);
    for (let yy = y + 0.12; yy < y + h - 0.06; yy += 0.11) kit.box('matte', shade(c, 0.8), x - w / 2 + 0.06, x + w / 2 - 0.06, yy - 0.014, yy, 0.035, 0.045);
    kit.box('matte', shade(c, 0.7), x - 0.014, x + 0.014, y + 0.02, y + h - 0.02, 0.035, 0.05);
    if (o2.sill !== false) kit.box('matte', o2.sillCol ?? '#9e988c', x - w / 2 - 0.06, x + w / 2 + 0.06, y - 0.07, y - 0.01, -0.02, 0.06);
    if (o2.frame) for (const sx of [-1, 1]) kit.box('matte', o2.frame, x + sx * (w / 2 + 0.04) - 0.04, x + sx * (w / 2 + 0.04) + 0.04, y - 0.02, y + h + 0.06, 0, 0.055); };
  // finestrella con l'inferriata e il vano buio (case vecchie)
  const grateWin = (Op, x, y, w, h, o2 = {}) => { Op.hole(x, y, w, h);
    kit.box('dark', '#141210', x - w / 2, x + w / 2, y, y + h, 0.001, 0.005); kit.box('matte', o2.frame ?? '#6a5a48', x - w / 2, x + w / 2, y, y + 0.05, 0, 0.05); kit.box('matte', o2.frame ?? '#6a5a48', x - w / 2, x + w / 2, y + h - 0.05, y + h, 0, 0.05); for (const sx of [-1, 1]) kit.box('matte', o2.frame ?? '#6a5a48', x + sx * w / 2 - 0.04, x + sx * w / 2 + 0.04, y, y + h, 0, 0.05);
    for (let xx = x - w / 2 + 0.08; xx < x + w / 2 - 0.03; xx += 0.11) kit.box('metal', o2.bar ?? '#3a2a22', xx - 0.012, xx + 0.012, y, y + h, 0.05, 0.074);
    for (const yy of [y + 0.15, y + h - 0.15]) kit.box('metal', o2.bar ?? '#3a2a22', x - w / 2, x + w / 2, yy - 0.012, yy + 0.012, 0.045, 0.065);
    if (o2.sill !== false) kit.box('matte', '#9e988c', x - w / 2 - 0.05, x + w / 2 + 0.05, y - 0.06, y, -0.02, 0.05); };
  // bocca d'aerazione a lamelle di legno (sottotetti)
  const louvre = (Op, x, y, w, h, c = '#8a8478') => { Op.hole(x, y, w, h); kit.box('dark', '#141210', x - w / 2, x + w / 2, y, y + h, 0.001, 0.005);
    for (let yy = y + 0.06; yy < y + h - 0.02; yy += 0.085) { const g = new THREE.BoxGeometry(w - 0.08, 0.012, 0.09); g.rotateX(0.6); geo(kit, 'matte', g, c, x, yy + 0.03, 0.06); }
    for (const sx of [-1, 1]) kit.box('matte', shade(c, 0.85), x + sx * w / 2 - 0.04, x + sx * w / 2 + 0.04, y, y + h, 0, 0.11);
    kit.box('matte', shade(c, 0.85), x - w / 2, x + w / 2, y, y + 0.04, 0, 0.11); kit.box('matte', shade(c, 0.85), x - w / 2, x + w / 2, y + h - 0.04, y + h, 0, 0.11); };
  // erbacce alla base dei muri vecchi
  const weeds = (u0, u1, F, sb, h = 0.5) => { kit.base = F.M; for (let u = u0; u < u1 - 0.3; u += 0.6 + rnd() * 1.4) { const L = 0.4 + rnd() * 1.0; hedgeBox(kit, u, Math.min(u1, u + L), 0, h * (0.5 + rnd() * 0.8), sb - 0.02, sb - 0.35, 'wild', { ends: [true, true] }); } I(kit); };
  // pali
  const conPole = (x, y, h = 9.5, coil = false) => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.1, 0.16, h, 8); g.translate(0, h / 2, 0); kit.add('matte', g, '#b8b6ae');
    kit.box('metal', '#5a5c5e', -0.6, 0.6, h - 0.45, h - 0.38, -0.04, 0.04); for (const sx of [-0.5, 0, 0.5]) { const c = new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8); geo(kit, 'matte', c, '#e8e6e0', sx, h - 0.3, 0); }
    if (coil) { const t = new THREE.TorusGeometry(0.34, 0.035, 6, 20); geo(kit, 'metal', t, '#c8ccd0', 0, 3.7, 0.16); kit.box('metal', '#9aa0a4', -0.03, 0.03, 3.3, 4.1, 0.1, 0.16); kit.box('matte', '#d8dadc', -0.12, 0.12, 2.9, 3.2, 0.12, 0.3); }
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.16, 0.16, 0), 3); };
  const slimLamp = (x, y, armZ = 1) => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.05, 0.08, 7.6, 8); g.translate(0, 3.8, 0); kit.add('metal', g, '#9aa0a4');
    const z1 = 1.35 * armZ; kit.box('metal', '#9aa0a4', -0.03, 0.03, 7.45, 7.52, Math.min(0, z1), Math.max(0, z1)); kit.box('metal', '#8a8e92', -0.16, 0.16, 7.36, 7.5, Math.min(z1 * 0.7, z1 * 1.2), Math.max(z1 * 0.7, z1 * 1.2)); kit.box('glass', '#f4f0dc', -0.13, 0.13, 7.35, 7.36, Math.min(z1 * 0.72, z1 * 1.18), Math.max(z1 * 0.72, z1 * 1.18));
    I(kit); col.addPolygon(boxPolyRot(x, -y, 0.09, 0.09, 0), 7); };
  // macchine da giardino
  const wheel = (r, w, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, w, 12); g.rotateZ(Math.PI / 2); geo(kit, 'dark', g, '#1a1a1a', x, y, z); const h = new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.01, 10); h.rotateZ(Math.PI / 2); geo(kit, 'metal', h, '#d8c040', x, y, z); };
  const mower = (x, y, hd, c = '#c8302a') => { kit.base = T(x, y, hd);
    kit.box('matte', c, -0.42, 0.42, 0.32, 0.66, -0.75, 0.55); kit.box('matte', shade(c, 0.9), -0.38, 0.38, 0.66, 0.82, 0.15, 0.62); kit.box('matte', '#2a2a2a', -0.6, 0.6, 0.1, 0.24, -0.25, 0.35);
    kit.box('dark', '#1e1e1e', -0.24, 0.24, 0.66, 0.76, -0.72, -0.28); kit.box('dark', '#1e1e1e', -0.22, 0.22, 0.74, 1.12, -0.76, -0.66); kit.box('dark', '#2a2a2a', -0.025, 0.025, 0.7, 1.08, 0.06, 0.12); kit.box('dark', '#2a2a2a', -0.16, 0.16, 1.06, 1.1, 0.0, 0.18);
    for (const sx of [-1, 1]) { wheel(0.3, 0.2, sx * 0.48, 0.3, -0.5); wheel(0.19, 0.14, sx * 0.42, 0.19, 0.42); } I(kit); };
  const tiller = (x, y, hd, c = '#c8302a') => { kit.base = T(x, y, hd); kit.box('matte', c, -0.2, 0.2, 0.3, 0.62, -0.2, 0.2); kit.box('dark', '#2a2a2a', -0.16, 0.16, 0.62, 0.72, -0.16, 0.16); kit.box('metal', '#5a5c5e', -0.35, 0.35, 0.08, 0.3, -0.1, 0.1);
    for (const sx of [-1, 1]) { const g = new THREE.BoxGeometry(0.03, 0.03, 1.0); g.rotateX(-0.6); geo(kit, 'metal', g, '#3a3a3a', sx * 0.2, 0.95, -0.55); } kit.box('dark', '#1a1a1a', -0.25, 0.25, 1.18, 1.22, -0.98, -0.92); wheel(0.12, 0.08, 0, 0.12, 0.35); I(kit); };
  const gasBottle = (x, y, c = '#3a7a3a') => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.15, 0.15, 0.8, 12); g.translate(0, 0.4, 0); kit.add('matte', g, c); const d = new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); d.translate(0, 0.8, 0); kit.add('matte', d, c);
    kit.box('metal', '#c8ccd0', -0.03, 0.03, 0.92, 1.0, -0.03, 0.03); I(kit); };
  const log = (x, y, r, h) => { kit.base = T(x, y); const g = new THREE.CylinderGeometry(r, r * 1.08, h, 12); g.translate(0, h / 2, 0); kit.add('matte', g, '#6a4e36'); const t = new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.01, 12); t.translate(0, h + 0.005, 0); kit.add('matte', t, '#c8a878'); I(kit); col.addPolygon(boxPolyRot(x, -y, r, r, 0), h); };

  // ==================================================== lato sud: recinzione traforata e giardino di B13 (x 217-252)
  {
    const OFF = 1.2;
    // pannelli traforati tra i montanti di cemento sul cordolo; tex verso la strada
    const lattice = (A, B, gaps = []) => { const { M, L, a } = segM(A, B); kit.base = M;
      kit.box('matte', '#b4b0a2', 0, L, 0, 0.16, -0.1, 0.1);
      const n = Math.max(1, Math.round(L / 2.0)), st = L / n;
      for (let k = 0; k <= n; k++) { const x = k * st; kit.box('matte', '#bfbbad', x - 0.08, x + 0.08, 0, 1.08, -0.08, 0.08); kit.box('matte', '#cfcbbd', x - 0.1, x + 0.1, 1.08, 1.14, -0.1, 0.1); }
      for (let k = 0; k < n; k++) { const x0 = k * st + 0.08, x1 = (k + 1) * st - 0.08, xm = (x0 + x1) / 2; if (gaps.some(([g0, g1]) => xm > g0 && xm < g1)) continue;
        kit.box('matte', '#a8a496', x0, x1, 0.16, 0.98, -0.03, 0.03); tp(M, xm, 0.57, 0.035, x1 - x0, 0.82, tx.latt); }
      I(kit); col.addPolygon(boxPolyRot((A[0] + B[0]) / 2, -(A[1] + B[1]) / 2, L / 2, 0.12, a), 1.1); };
    // da est (x 251.8) a ovest (x 218.85), poi il risvolto lungo via Galileo verso sud
    const xE = 251.8, xW = 218.85, xL = 236.5, gp0 = 242.0, gp1 = 243.2; // varco pedonale coi gradini
    // da est fino a x 236.5 solo la siepe alta sul cordolo di cemento, poi i pannelli traforati fino all'angolo
    lattice(S_(xL, OFF), S_(xW, OFF));
    for (const [a, b] of [[xL, gp0], [gp1, xE]]) sSeg(a, b, OFF, ({ L }) => { kit.box('matte', '#b4b0a2', 0, L, 0, 0.22, -0.12, 0.12); });
    const C = S_(xW, OFF), G2 = [220.35, -521.5]; lattice(C, G2);
    // cancelletto pedonale marrone e due gradini
    sSeg(gp0, gp1, OFF, ({ L }) => { for (let x = 0.08; x < L - 0.05; x += 0.11) kit.box('metal', '#4a3224', x - 0.01, x + 0.01, 0.12, 1.05, -0.01, 0.01); for (const yy of [0.14, 1.02]) kit.box('metal', '#4a3224', 0, L, yy, yy + 0.03, -0.015, 0.015);
      kit.box('matte', '#c8c4b8', -0.1, L + 0.1, 0, 0.12, -0.6, 0.35); kit.box('matte', '#c8c4b8', -0.1, L + 0.1, 0.12, 0.24, -1.2, -0.6); });
    // lauro alto dietro (a sinistra andando verso ovest = a sud) e lungo via Galileo
    hedgeLine(kit, col, S_(xE - 0.2, OFF - 0.05), S_(gp1 + 0.05, OFF - 0.05), 2.9, 1.2, 'laurel', 0.0);
    hedgeLine(kit, col, S_(gp0 - 0.05, OFF - 0.05), S_(xL, OFF - 0.05), 2.9, 1.2, 'laurel', 0.0);
    hedgeLine(kit, col, S_(xL, OFF), S_(xW + 0.4, OFF), 2.8, 1.1, 'laurel', 0.22);
    hedgeLine(kit, col, [C[0] + 0.1, C[1] - 0.5], G2, 2.35, 0.9, 'laurel', 0.22);
    // striscia d'erba davanti e prato del giardino
    band(1, xW, xL, 0, OFF - 0.08, 'grass', 0.064); band(1, xL, xE, 0, OFF - 0.08, 'gravel', 0.064);
    surface(o, [S_(xW + 0.2, OFF + 0.2), S_(253.2, OFF + 0.2), [253.2, -527.9], [221.6, -528.2], [220.5, -521.4], [C[0] + 0.25, C[1] - 0.3]], 'grass', 0.067);
    // cartello immobiliare generico all'angolo e il palo di cemento
    { const [x, y] = S_(219.6, 0.7); kit.base = T(x, y, 0.14 + Math.PI); for (const sx of [-0.42, 0.42]) kit.box('metal', '#8a8e92', sx - 0.025, sx + 0.025, 0, 1.55, -0.02, 0.02); kit.box('matte', '#e8e8e4', -0.5, 0.5, 0.85, 1.5, -0.015, 0.0); I(kit);
      tp(T(x, y, 0.14 + Math.PI), 0, 1.175, 0.004, 0.96, 0.6, tx.vendesi); }
    conPole(...S_(231.0, 0.85), 9.5);
    // giardino: palma, tiglio grande a ovest, ulivi, albero in fiore rosa davanti all'ala est, cespugli
    tree('palm', 234.0, -511.0, 4.2, 0.75, '#5a7a3a'); tree('broad', 224.5, -517.5, 12.0, 1.25, '#5f8f36', 0.6);
    tree('pollard', 229.5, -512.2, 4.0, 0.8, '#7d8f6a', 0.6); tree('pollard', 226.0, -522.0, 3.6, 0.7, '#7d8f6a', 0.6);
    tree('broad', 250.4, -510.2, 4.6, 0.75, '#d88ca8', 0.72); bush(247.0, -510.6, 1.4, 1.0, '#5a8a3a'); bush(238.0, -511.6, 1.2, 1.0, '#6a9a44');
  }

  // ==================================================== B13: villa bianca col balcone a fascia marrone
  {
    const F = frame([236.5, -514.1], 0.1214), L = 16.52, D = 13.7, H = HGT.B13, BR = '#4a3426', RB = '#5a3a28';
    const R = F.R(0, L, -D, 0);
    extrude(kit, R, 0, H, 'plaster', WHT);
    const rf = roof(kit, R, H + 0.2 + 1.3 * 0.22, { ob: obF(F, 0, L, -D, 0), eave: 1.3, pitch: 0.22, col: '#5e4638', fascia: '#3a2a20', fasciaH: 0.3, soffit: '#e6e4de', gutter: '#3a2a20', wall: WHT });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#b8b4aa', ...span(t, 0, Lf), 0, 0.3, 0, 0.03);
      // piano terra: due finestre con la grata bianca, portafinestra grande al centro
      const gw = (m) => { const x = t(m); Op.plain(x, 0.95, 1.1, 1.35, { frame: BR, mull: 1, sill: '#d8d6d0' }); for (let xx = x - 0.5; xx <= x + 0.51; xx += 0.125) kit.box('metal', WHT, xx - 0.01, xx + 0.01, 0.95, 2.3, 0.06, 0.08); for (const yy of [1.1, 1.62, 2.15]) kit.box('metal', WHT, x - 0.56, x + 0.56, yy - 0.012, yy + 0.012, 0.08, 0.09); };
      gw(3.6); gw(13.9);
      { const x = t(8.9); Op.hole(x, 0.15, 2.5, 2.4); kit.box('dark', '#1d2226', x - 1.25, x + 1.25, 0.15, 2.55, 0.001, 0.004); kit.box('glass', '#2e3a44', x - 1.15, x + 1.15, 0.2, 2.5, 0.004, 0.008);
        for (const xx of [x - 1.2, x - 0.4, x + 0.4, x + 1.2]) kit.box('matte', BR, xx - 0.05, xx + 0.05, 0.15, 2.55, 0, 0.05); kit.box('matte', BR, x - 1.25, x + 1.25, 2.48, 2.55, 0, 0.05);
        for (let xx = x - 1.15; xx <= x + 1.16; xx += 0.19) kit.box('metal', WHT, xx - 0.012, xx + 0.012, 0.2, 2.5, 0.05, 0.07); for (let yy = 0.55; yy < 2.5; yy += 0.42) kit.box('metal', WHT, x - 1.25, x + 1.25, yy - 0.012, yy + 0.012, 0.07, 0.08);
        kit.box('matte', '#cfcac0', x - 1.45, x + 1.45, 0, 0.15, 0, 0.55); }
      // primo piano: balcone lungo con la fascia marrone e le tre ringhierine bianche; avvolgibili marroni
      const y1 = 3.2, [ba, bb] = span(t, 1.4, 16.5);
      kit.box('matte', '#dcdad4', ba, bb, y1 - 0.18, y1, 0, 1.15);
      kit.box('matte', BR, ba, bb, y1 - 0.22, y1 + 0.62, 1.07, 1.17); for (const x of [ba, bb - 0.1]) kit.box('matte', BR, x, x + 0.1, y1 - 0.22, y1 + 0.62, 0, 1.17);
      for (const m of [3.8, 9.2, 13.9]) { const x = t(m); rail(kit, x - 0.6, x + 0.6, y1 + 0.62, 1.12, 0.36, WHT, 'bars', { step: 0.1, postStep: 0.6 }); }
      Op.rw(t(3.8), y1 + 0.02, 1.3, 2.2, RB, 1.0, { frame: BR, sill: null }); Op.rw(t(9.2), y1 + 0.02, 1.0, 2.2, RB, 0.12, { frame: BR, sill: null }); Op.rw(t(13.9), y1 + 0.02, 1.0, 2.2, RB, 0.12, { frame: BR, sill: null });
      for (const m of [0.12, Lf - 0.12]) pipe(kit, t(m), 0.3, H, '#3a2a20');
      cladG(M, 0, Lf, 0.3, H, tx.white13, hs);
    });
    // fianco est: scala esterna bianca col parapetto pieno, pianerottolo con la porta e la tenda
    fac(kit, R, 1, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs), y1 = 3.2, n = 16, mB = Lf - 0.9, mT = Lf - 5.9, mL = Lf - 7.4;
      for (let k = 0; k < n; k++) { const y = (k + 1) * y1 / n, [a, b] = span(t, mB - (k + 1) * (mB - mT) / n, mB - k * (mB - mT) / n); kit.box('matte', '#d8d6d0', a, b, y - 0.04, y, 0, 1.0); kit.box('plaster', WHT, a, b, 0, y - 0.04, 0.05, 1.0); kit.box('plaster', WHT, a, b, y - 0.04, y + 0.9, 1.0, 1.14); }
      { const [a, b] = span(t, mL, mT); kit.box('plaster', WHT, a, b, 0, y1 - 0.18, 0.0, 1.14); kit.box('matte', '#d8d6d0', a, b, y1 - 0.18, y1, 0, 1.14); kit.box('plaster', WHT, a, b, y1, y1 + 0.95, 1.0, 1.14); const [c] = span(t, mL, mL + 0.14); kit.box('plaster', WHT, c, c + 0.14, y1, y1 + 0.95, 0, 1.14); }
      { const x = t(mL + 0.85); Op.hole(x, y1, 0.95, 2.2); sdoor(kit, x, y1, 0.95, 2.2, '#5a3a28', { glazed: true, frame: '#4a3426', step: '#d8d6d0' }); }
      { const [a, b] = span(t, mL - 0.1, mT + 0.3), d = 1.3, Lc = Math.hypot(d, 0.45), g = new THREE.BoxGeometry(b - a, 0.025, Lc); g.rotateX(Math.atan2(0.45, d)); geo(kit, 'matte', g, '#4e6a4a', (a + b) / 2, y1 + 2.55 - 0.225, d / 2);
        for (let x = a + 0.15; x < b; x += 0.3) kit.box('matte', '#e8e4d8', x, x + 0.15, y1 + 2.08, y1 + 2.3, d - 0.01, d + 0.01); }
      Op.rw(t(Lf - 3.0), 0.95, 0.9, 1.35, RB, 0.4, { frame: BR }); Op.rw(t(3.0), 0.95, 0.9, 1.35, RB, 0.8, { frame: BR }); Op.rw(t(3.0), y1 + 0.9, 0.9, 1.3, RB, 0.6, { frame: BR });
      cladG(M, 0, Lf, 0.3, H, tx.white13, hs);
    });
    fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.rw(t(Lf - 3.2), 0.95, 0.9, 1.35, RB, 0.5, { frame: BR }); Op.rw(t(Lf - 3.2), 4.1, 0.9, 1.3, RB, 0.3, { frame: BR }); Op.rw(t(5.0), 4.1, 0.9, 1.3, RB, 0.9, { frame: BR }); acWall(kit, t(7.0), 1.0); cladG(kit.base, 0, Lf, 0.3, H, tx.white13, hs); });
    chimney(kit, ...F.p(5.0, -8.0), rf.e - 0.3, rf.top + 0.9, { col: WHT, style: 'slab', w: 0.55, d: 0.55, cap: '#cfcac0' }); antenna(kit, ...F.p(11.0, -6.0), rf.top - 0.2, 2.2);
    done('B13', [R]);
    // passo carraio in cemento lungo il fianco est fino al retro
    surface(o, [S_(253.4, 0), S_(257.7, 0), [258.4, -505.5], [259.0, -527.5], [253.6, -527.8], [253.2, -512.2]], 'concrete', 0.07);
  }

  // ==================================================== cancello marrone a griglia, muretto bianco coi vasi, lampione a globo
  {
    const OFF = 1.2, GB = '#5a3a28';
    sSeg(251.8, 253.5, OFF, ({ L }) => { kit.box('plaster', '#ecebe6', 0, L, 0, 1.0, -0.12, 0.12); kit.box('matte', '#d8d6d0', -0.02, L + 0.02, 1.0, 1.05, -0.15, 0.15);
      for (const x of [0.35, 0.95]) { kit.box('matte', '#b5643c', x - 0.16, x + 0.16, 1.05, 1.3, -0.12, 0.12); hedgeBox(kit, x - 0.2, x + 0.2, 1.28, 1.62, -0.15, 0.15, 'box', { ends: [true, true] }); } });
    segCol(S_(251.8, OFF), S_(253.5, OFF), 0.12, 1.1);
    // cancello: due ante carraie e il pedonale, montanti marroni, griglia a quadri
    const leaf = (M, a, b, h) => { kit.base = M; for (const x of [a + 0.03, b - 0.03]) kit.box('metal', GB, x - 0.03, x + 0.03, 0.05, h, -0.03, 0.03); for (const yy of [0.06, h - 0.05]) kit.box('metal', GB, a, b, yy - 0.025, yy + 0.025, -0.025, 0.025);
      for (let x = a + 0.15; x < b - 0.08; x += 0.15) kit.box('metal', GB, x - 0.01, x + 0.01, 0.06, h - 0.05, -0.01, 0.01); for (let y = 0.21; y < h - 0.08; y += 0.15) kit.box('metal', GB, a, b, y - 0.01, y + 0.01, -0.012, 0.012); };
    const { A, B } = sSeg(253.5, 257.7, OFF, ({ M, L }) => { leaf(M, 0.1, 1.05, 1.35); leaf(M, 1.15, 2.6, 1.35); leaf(M, 2.6, 4.05, 1.35); kit.base = M; for (const x of [0.05, 1.1, L - 0.05]) kit.box('metal', '#4a2e20', x - 0.05, x + 0.05, 0, 1.5, -0.05, 0.05); });
    segCol(A, B, 0.08, 1.4);
    // lampione da giardino a globo bianco, a ovest del cancello dentro la recinzione
    { const [x, y] = S_(252.6, OFF + 0.7); kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.04, 0.06, 1.9, 8); g.translate(0, 0.95, 0); kit.add('metal', g, '#2a2a28'); const s = new THREE.SphereGeometry(0.2, 14, 10); s.translate(0, 2.1, 0); kit.add('glass', s, '#f4f2ea'); I(kit); }
    band(1, 251.8, 260.0, 0, OFF, 'gravel', 0.064);
  }

  // ==================================================== B14: casa vecchia grigia, scuri grigio-azzurri chiusi
  {
    const { F, L, sb, R } = lot([260.0, -504.4], 0.1176, 9.36, 9.9, 1.2);
    const H = HGT.B14, GA = '#7f8d96', WL = '#a39f95';
    extrude(kit, R, 0, H, 'plaster', WL);
    const rf = roof(kit, R, H + 0.15 + 0.35 * 0.36, { ob: obF(F, 0, L, -9.9 - sb, -sb), eave: 0.35, pitch: 0.36, col: '#836a58', fascia: '#8a857a', fasciaH: 0.18, soffit: '#9a958a', gutter: '#6a5a4a', wall: WL });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      for (const m of [1.4, 4.2, 5.8, 8.3]) { oldShut(Op, t(m), 0.75, 0.85, 1.5, GA, { frame: '#b0aa9e' }); oldShut(Op, t(m), 3.75, 0.85, 1.45, GA, { frame: '#b0aa9e' }); louvre(Op, t(m), 6.75, 0.7, 0.45, '#8c8a82'); }
      kit.box('matte', '#958f84', ...span(t, 0, Lf), 3.2, 3.3, 0, 0.05); // marcapiano consumato
      pipe(kit, t(Lf - 0.15), 0.2, H, '#6a5a4a');
      cladG(M, 0, Lf, 0, H, ow('14', 0, Lf, H, hs), hs, 0.012, Lf - (0), H);
    });
    fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); oldShut(Op, t(Lf - 2.0), 3.75, 0.8, 1.4, GA); oldShut(Op, t(Lf - 5.5), 0.75, 0.8, 1.4, GA); louvre(Op, t(Lf - 2.0), 6.75, 0.6, 0.4); cladG(kit.base, 0, Lf, 0, H, ow('14', 0, Lf, H, hs), hs, 0.012, Lf - (0), H); });
    strip(F, 0, L, sb, 'gravel'); weeds(0.2, L - 0.2, F, sb, 0.6);
    bush(...F.p(6.6, -sb + 0.9), 2.6, 1.9, '#4f7a34', 0.5); bush(...F.p(1.2, -sb + 0.6), 1.3, 0.9, '#5a8a3a');
    chimney(kit, ...F.p(0.45, -sb - 0.8), rf.e - 0.6, rf.top + 1.9, { col: '#a8a296', w: 0.5, d: 0.5, style: 'cotto', cap: '#7a5a48' });
    done('B14', [R]);
  }

  // ==================================================== B15: casa rurale lunga in rovina (parte ovest sporgente, parte est)
  {
    const W = lot([268.9, -500.6], 0.1166, 9.46, 12.0, 0.7), E = lot([278.7, -502.2], 0.1161, 13.79, 10.5, 1.0);
    const RT = '#86705c', WL = '#cfcabd', GR = '#8e8c84';
    // parte ovest: porta di tavole, finestrelle con le inferriate, canna fumaria crollata
    {
      const { F, L, sb, R } = W, H = 7.1;
      extrude(kit, R, 0, H, 'plaster', WL);
      roof(kit, R, H + 0.15 + 0.4 * 0.42, { ob: obF(F, 0, L, -12.0 - sb, -sb), eave: 0.4, pitch: 0.42, col: RT, fascia: '#a8a296', fasciaH: 0.16, soffit: '#b8b2a6', gutter: '#6a5a4a', wall: WL });
      fac(kit, R, 2, (t, Lf) => {
        const M = kit.base, hs = [], Op = opn(kit, hs);
        grateWin(Op, t(3.2), 0.8, 0.75, 0.95); Op.plain(t(2.6), 4.2, 0.6, 0.65, { frame: '#6a5a48', glass: '#121212', mull: 0, sill: '#9e988c' });
        // porta di tavole grigio-marroni
        { const x = t(6.2); Op.hole(x, 0, 1.05, 2.1); kit.box('dark', '#141210', x - 0.52, x + 0.52, 0, 2.1, 0.001, 0.005); for (let xx = x - 0.47; xx < x + 0.47; xx += 0.12) kit.box('matte', shade('#7a6c5a', 0.85 + rnd() * 0.25), xx, xx + 0.105, 0.02, 2.02, 0.005, 0.04);
          for (const yy of [0.35, 1.0, 1.7]) kit.box('matte', '#5a4c3e', x - 0.47, x + 0.47, yy, yy + 0.1, 0.04, 0.06); kit.box('matte', '#8a8478', x - 0.6, x + 0.6, 2.1, 2.25, 0, 0.08); kit.box('matte', '#a8a294', x - 0.62, x + 0.62, 0, 0.1, 0, 0.25); }
        grateWin(Op, t(6.3), 3.95, 0.6, 0.7); grateWin(Op, t(7.7), 0.8, 0.9, 1.1, { bar: '#4a3022' });
        // canna fumaria crollata: vano scuro che si allarga verso il basso, spalle di mattoni
        { const x = t(8.85); for (const [y0, y1, w] of [[1.35, 2.3, 0.95], [2.3, 3.4, 0.8], [3.4, 5.2, 0.62], [5.2, H - 0.2, 0.5]]) { Op.hole(x, y0, w, y1 - y0); kit.box('dark', '#1e1a16', x - w / 2, x + w / 2, y0, y1, 0.001, 0.005); for (const sx of [-1, 1]) kit.box('matte', '#8e5a42', x + sx * w / 2 - 0.05, x + sx * w / 2 + 0.05, y0, y1, 0, 0.07); kit.box('matte', '#7a4a36', x - w / 2, x + w / 2, y0, y0 + 0.06, 0, 0.07); } }
        cladG(M, 0, Lf, 0, H, ow('15', 0, Lf, H, hs), hs, 0.012, Lf - (0), H);
      });
      fac(kit, R, 1, (t, Lf) => { cladG(kit.base, Lf - 1.5, Lf, 0, H, ow('15', Lf - 1.5, Lf, H, []), [], 0.012, Lf - (Lf - 1.5), H); });
      strip(F, 0, L, sb, 'gravel'); weeds(0.3, L - 0.3, F, sb, 0.7);
      done('B15', [R, E.R]);
    }
    // parte est, arretrata: scuri rossicci e grigi, feritoie, edera
    {
      const { F, L, sb, R } = E, H = 6.6;
      extrude(kit, R, 0, H, 'plaster', WL);
      const rf = roof(kit, R, H + 0.15 + 0.4 * 0.42, { ob: obF(F, 0, L, -10.5 - sb, -sb), eave: 0.4, pitch: 0.42, col: RT, fascia: '#a8a296', fasciaH: 0.16, soffit: '#b8b2a6', gutter: '#6a5a4a', wall: WL });
      fac(kit, R, 2, (t, Lf) => {
        const M = kit.base, hs = [], Op = opn(kit, hs);
        Op.plain(t(1.1), 4.3, 0.5, 0.5, { frame: '#7a6a58', glass: '#121212', mull: 0, sill: '#9e988c' }); grateWin(Op, t(1.1), 0.8, 0.8, 1.0);
        oldShut(Op, t(3.4), 3.6, 0.8, 1.3, GR); oldShut(Op, t(3.4), 0.7, 0.8, 1.3, GR);
        oldShut(Op, t(6.6), 3.6, 0.8, 1.3, GR); oldShut(Op, t(7.8), 3.6, 0.8, 1.3, GR); oldShut(Op, t(7.8), 0.7, 0.8, 1.3, GR);
        Op.plain(t(8.9), 4.4, 0.45, 0.45, { frame: '#7a6a58', glass: '#121212', mull: 0, sill: '#9e988c' });
        for (const m of [8.6, 9.7, 10.8]) grateWin(Op, t(m), 1.35, 0.55, 0.55);
        oldShut(Op, t(10.4), 3.55, 0.8, 1.35, RUST, { frame: '#b8b0a2' });
        for (const m of [12.0, 13.0]) { oldShut(Op, t(m), 3.5, 0.72, 1.45, RUST, { frame: '#b8b0a2' }); oldShut(Op, t(m), 0.6, 0.72, 1.65, RUST, { frame: '#b8b0a2' }); }
        pipe(kit, t(11.35), 0.2, H, '#6a5a4a');
        // edera che copre il muro tra le finestre grigie
        // edera a macchia irregolare: fusto pieno in basso, ciuffi di altezza diversa fin sotto la gronda
        for (let m = 3.9; m < 6.3; m += 0.28 + rnd() * 0.2) { const [a, b] = span(t, m, m + 0.35 + rnd() * 0.25), top = m > 4.15 && m < 5.8 ? H * (0.7 + rnd() * 0.32) : 1.2 + rnd() * 1.6; hedgeBox(kit, a, b, 0.0, top, 0.0, 0.14 + rnd() * 0.22, 'ivy', { ends: [true, true] }); }
        cladG(M, 0, Lf, 0, H, ow('15', 0, Lf, H, hs), hs, 0.012, Lf - (0), H);
      });
      strip(F, 0, L, sb, 'gravel'); weeds(0.2, L - 0.2, F, sb, 0.6);
      chimney(kit, ...F.p(9.0, -sb - 4.5), rf.e - 0.3, rf.top + 0.8, { col: '#b8b2a4', w: 0.5, d: 0.5, style: 'cotto', cap: '#7a5a48' });
    }
  }

  // ==================================================== B16: torretta a tre livelli
  {
    const { F, L, sb, R } = lot([292.4, -500.6], 0.1419, 4.95, 11.2, 1.0);
    const H = HGT.B16, WL = '#aea89c';
    extrude(kit, R, 0, H, 'plaster', WL);
    const rf = roof(kit, R, H + 0.15 + 0.6 * 0.4, { ob: obF(F, 0, L, -11.2 - sb, -sb), eave: 0.6, pitch: 0.4, col: '#86705c', fascia: '#a8a296', fasciaH: 0.16, soffit: '#c8c2b6', gutter: '#6a5a4a', wall: WL });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      louvre(Op, t(3.5), 7.4, 0.7, 0.8, '#8a8478'); Op.plain(t(1.3), 7.2, 0.75, 1.0, { frame: '#7a6a58', glass: '#121212', mull: 0, sill: '#9e988c' });
      oldShut(Op, t(1.3), 4.0, 0.8, 1.4, RUST, { frame: '#b8b0a2' }); oldShut(Op, t(3.5), 4.0, 0.8, 1.4, RUST, { frame: '#b8b0a2' });
      oldShut(Op, t(3.5), 0.1, 0.95, 2.3, RUST, { sill: false, frame: '#b8b0a2' }); tp(M, t(3.5) - 0.1, 1.5, 0.03, 0.3, 0.38, tx.notice);
      oldShut(Op, t(1.3), 0.7, 0.8, 1.4, RUST, { frame: '#b8b0a2' });
      pipe(kit, t(Lf - 0.12), 0.2, H, '#6a5a4a');
      cladG(M, 0, Lf, 0, H, ow('16', 0, Lf, H, hs), hs, 0.012, Lf - (0), H);
    });
    fac(kit, R, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); const m = Lf - 1.6; louvre(Op, t(m), 7.4, 0.6, 0.7); oldShut(Op, t(m), 4.0, 0.8, 1.35, RUST); oldShut(Op, t(m - 3.5), 0.8, 0.8, 1.3, RUST); cladG(kit.base, 0, Lf, 0, H, ow('16', 0, Lf, H, hs), hs, 0.012, Lf - (0), H); });
    fac(kit, R, 3, (t, Lf) => { cladG(kit.base, Lf - 2.0, Lf, 6.6, H, ow('16', Lf - 2.0, Lf, H, []), [], 0.012, Lf - (Lf - 2.0), H); });
    strip(F, 0, L, sb, 'gravel'); weeds(0.2, L - 0.2, F, sb, 0.5);
    done('B16', [R]);
    void rf;
  }

  // ==================================================== terreno abbandonato (x 297-310): cancello col telo verde, siepe incolta fino al muro
  {
    const OFF = 1.0, GV = '#8a9094';
    const netPanel = (M, a, b, h) => { kit.base = M; for (const x of [a + 0.03, b - 0.03]) kit.box('metal', GV, x - 0.025, x + 0.025, 0.05, h, -0.025, 0.025); for (const yy of [0.08, h - 0.04]) kit.box('metal', GV, a, b, yy - 0.02, yy + 0.02, -0.02, 0.02);
      kit.box('matte', '#2e5a3a', a + 0.05, b - 0.05, 0.12, h - 0.08, 0.02, 0.03); tp(M, (a + b) / 2, (h + 0.04) / 2, 0.035, b - a - 0.1, h - 0.2, tx.greenScreen); };
    const g1 = sSeg(297.6, 300.0, OFF, ({ M, L }) => { netPanel(M, 0.05, L / 2, 1.85); netPanel(M, L / 2, L - 0.05, 1.85); kit.base = M; for (const x of [0, L]) kit.box('metal', GV, x - 0.05, x + 0.05, 0, 2.0, -0.05, 0.05); });
    segCol(g1.A, g1.B, 0.06, 1.9);
    // siepe incolta alta (lauro, edera e rovi) dal muro di pietra fino al cancello, a filo strada
    hedgeLine(kit, col, S_(309.6, OFF), S_(304.6, OFF), 2.6, 1.4, 'wild', 0.0);
    hedgeLine(kit, col, S_(304.6, OFF), S_(300.1, OFF), 2.4, 1.3, 'ivy', 0.0);
    band(1, 297.3, 309.6, 0, OFF, 'gravel', 0.064);
    surface(o, [S_(297.4, OFF + 0.1), S_(309.5, OFF + 0.1), [309.0, -518.0], [297.6, -512.0]], 'meadow', 0.06);
    for (const [x, y, h] of [[301.5, -505.5, 10.5], [306.5, -508.5, 12.5], [299.5, -510.0, 8.0], [304.0, -514.0, 11.0]]) tree('broad', x, y, h, 1.1, '#5a8a36', 0.56);
    for (const [x, y] of [[302.5, -503.8], [307.8, -504.2], [299.2, -504.5]]) bush(x, y, 2.2 + rnd(), 1.8, '#557f36', 0.52);
    // cartello del parcheggio (P con la freccia) sul palo, all'angolo del cancello
    { const [x, y] = S_(300.5, 0.6); kit.base = T(x, y, 0.15 + Math.PI); kit.box('metal', '#8a8e92', -0.03, 0.03, 0, 2.3, -0.03, 0.03); kit.box('metal', '#e8e8e4', -0.21, 0.21, 1.72, 2.26, 0.03, 0.045); I(kit); tp(T(x, y, 0.15 + Math.PI), 0, 1.99, 0.047, 0.4, 0.5, tx.parkP); col.addPolygon(boxPolyRot(x, -y, 0.05, 0.05, 0), 2.3); }
  }

  // ==================================================== muro in lastre di pietra rosata, cancello scorrevole grigio scuro (x 309.6-337)
  const OFS = 1.1;
  const slabWall = (xa, xb) => { const r0 = sSeg(xa, xb, OFS, ({ M, L }) => {
      kit.box('matte', '#c8ab96', 0, L, 0, 1.1, -0.11, 0.11); kit.box('matte', '#ddc8b8', -0.03, L + 0.03, 1.1, 1.16, -0.14, 0.14);
      for (let x = 0; x < L - 0.05; x += 1.4) { const w = Math.min(1.4, L - x); tp(M, x + w / 2, 0.55, 0.115, w, 1.1, tx.slab); }
      for (const x of [0, L]) kit.box('matte', '#d6bca8', x - 0.14, x + 0.14, 0, 1.24, -0.15, 0.15); });
    segCol(r0.A, r0.B, 0.14, 1.2); };
  slabWall(309.6, 313.4); slabWall(317.6, 325.6); slabWall(325.6, 336.9);
  { const [x, y] = S_(337.05, OFS); kit.base = T(x, y, 0.13); kit.box('plaster', '#efede6', -0.2, 0.2, 0, 1.3, -0.2, 0.2); kit.box('matte', '#d8d6d0', -0.24, 0.24, 1.3, 1.36, -0.24, 0.24); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0.13), 1.3); }
  { const g = sSeg(313.4, 317.6, OFS, ({ L }) => { kit.box('metal', '#3e4246', 0.05, L - 0.05, 0.06, 1.55, -0.04, 0.0); for (let yy = 0.25; yy < 1.5; yy += 0.25) kit.box('metal', '#4a4e52', 0.05, L - 0.05, yy - 0.01, yy + 0.01, 0.0, 0.012);
      kit.box('metal', '#33373a', 0.05, L - 0.05, 1.5, 1.6, -0.05, 0.01); kit.box('metal', '#7a7e82', -0.3, L + 0.3, 0, 0.04, -0.05, 0.05); });
    segCol(g.A, g.B, 0.06, 1.6); }
  band(1, 309.6, 337.2, 0, OFS, 'gravel', 0.064);
  surface(o, [S_(313.4, 0), S_(317.6, 0), [317.9, -510.0], [313.6, -510.5]], 'concrete', 0.07);
  // rastrelliere a U rovesciata davanti al muro
  { kit.base = T(...S_(325.4, 0.45), 0.13); for (const x of [-0.45, 0.45]) { for (const sx of [-0.25, 0.25]) kit.box('metal', '#a8acb0', x + sx - 0.02, x + sx + 0.02, 0, 0.75, -0.02, 0.02); const g = new THREE.TorusGeometry(0.25, 0.02, 4, 10, Math.PI); g.rotateY(Math.PI / 2); g.rotateZ(0); geo(kit, 'metal', g, '#a8acb0', x, 0.75, 0); } I(kit); }

  // ==================================================== B17: casa bianca a tre piani con gli scuri bordeaux
  {
    const { F, L, sb, R } = lot([318.7, -497.8], 0.1295, 6.96, 9.25, 2.6);
    const H = HGT.B17;
    extrude(kit, R, 0, H, 'plaster', WHT);
    const rf = roof(kit, R, H + 0.2 + 0.5 * 0.22, { ob: obF(F, 0, L, -9.25 - sb, -sb), eave: 0.5, pitch: 0.22, col: '#7a5a4a', fascia: '#3a3c3e', fasciaH: 0.32, soffit: '#e8e6e0', gutter: '#3a3c3e', wall: WHT });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#c8c4ba', ...span(t, 0, Lf), 0, 0.25, 0, 0.03);
      for (const m of [1.7, 3.9]) { Op.wd(t(m), 0.15, 0.9, 2.2, BORD, false, { mull: 1, sill: '#d8d6d0' }); Op.wd(t(m), 3.2, 0.9, 2.1, BORD, false, { mull: 1, sill: '#d8d6d0' }); rail(kit, t(m) - 0.47, t(m) + 0.47, 3.2, 0.1, 0.95, BLK, 'bars', { step: 0.11, postStep: 1 }); Op.wd(t(m), 6.6, 0.85, 1.25, BORD, true, { sill: '#d8d6d0' }); }
      Op.plain(t(5.6), 0.45, 0.5, 0.45, { frame: WHT, mull: 0 }); Op.plain(t(5.6), 3.9, 0.6, 0.85, { frame: WHT, mull: 0 }); Op.plain(t(5.6), 6.8, 0.6, 0.85, { frame: WHT, mull: 0 });
      // immagine votiva col lumino e lanterna su mensola a riccioli
      { const x = t(0.8); kit.box('matte', '#b8902e', x - 0.2, x + 0.2, 2.45, 3.05, 0, 0.035); tp(M, x, 2.75, 0.037, 0.34, 0.54, tx.votive); kit.box('matte', '#d8d6d0', x - 0.16, x + 0.16, 2.35, 2.4, 0, 0.12); kit.box('glass', '#e84a2a', x - 0.04, x + 0.04, 2.4, 2.5, 0.05, 0.11); }
      { const x = t(2.75); kit.box('metal', BLK, x - 0.02, x + 0.02, 2.55, 2.6, 0, 0.55); const g = new THREE.TorusGeometry(0.14, 0.012, 4, 12, Math.PI * 1.5); g.rotateY(Math.PI / 2); geo(kit, 'metal', g, BLK, x, 2.45, 0.22); lantern(kit, x, 2.5); }
      kit.box('matte', '#f4f4f0', t(5.0) - 0.15, t(5.0) + 0.15, 8.2, 8.5, 0, 0.1); // sirena dell'allarme
      pipe(kit, t(Lf - 0.12), 0.25, H, '#5a5c5e');
      cladG(M, 0, Lf, 0.25, H, tx.white17, hs);
    });
    fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const y of [3.7, 6.7]) Op.wd(t(Lf - 2.0), y, 0.8, 1.25, BORD, y > 5, { sill: '#d8d6d0' }); Op.wd(t(Lf - 5.5), 3.7, 0.8, 1.25, BORD, true, { sill: '#d8d6d0' }); sdoor(kit, t(Lf - 4.0), 0.05, 0.95, 2.2, '#5a3a28', { panels: true, frame: '#d8d6d0' }); acWall(kit, t(Lf - 6.8), 3.0); cladG(kit.base, 0, Lf, 0.25, H, tx.white17, hs); });
    // cortiletto davanti in cemento rosato, albero capitozzato, vasi
    surface(o, [F.p(0, -sb), F.p(L, -sb), ...[S_(F.p(L, 0)[0], OFS + 0.1), S_(F.p(0, 0)[0], OFS + 0.1)]], 'concrete', 0.068);
    tree('pollard', ...F.p(3.0, -sb + 0.8), 3.4, 0.7, '#7d9a5a', 0.6);
    { kit.base = F.M; for (const u of [0.6, 5.4]) { kit.box('matte', '#b5643c', u - 0.2, u + 0.2, 0.05, 0.45, sb - 0.6, sb - 0.2); hedgeBox(kit, u - 0.24, u + 0.24, 0.45, 0.85, sb - 0.64, sb - 0.16, 'box', { ends: [true, true] }); } I(kit); }
    chimney(kit, ...F.p(6.4, -sb - 0.6), rf.e - 0.3, rf.top + 1.2, { col: WHT, style: 'slab', w: 0.6, d: 0.6, cap: '#e2e0da' }); antenna(kit, ...F.p(3.0, -sb - 4.0), rf.top - 0.2, 2.4);
    done('B17', [R]);
  }

  // ==================================================== B18: casa bassa col sottotetto e i tre abbaini, corpo est a due piani
  {
    const { F, L, sb } = lot([325.8, -498.1], 0.1332, 9.79, 8.5, 4.2), D = 8.5;
    const RW = F.R(0, 7.4, -D - sb, -sb), RE = F.R(7.4, L, -D - sb, -sb), HW = 3.3, HE = HGT.B18, WL = '#ede9de', BS = '#5a3a28';
    extrude(kit, RW, 0, HW, 'plaster', WL); extrude(kit, RE, 0, HE, 'plaster', WL);
    const rf = roof(kit, RW, HW + 0.2 + 0.5 * 0.62, { ob: obF(F, 0, 7.4, -D - sb, -sb), eave: 0.5, pitch: 0.62, col: '#a0604a', fascia: '#6a5a4a', soffit: '#e8e4da', gutter: '#6a6e70', wall: WL });
    roof(kit, RE, HE + 0.2 + 0.35 * 0.5, { ob: obF(F, 7.4, L, -D - sb, -sb), gable: true, eave: 0.35, pitch: 0.5, col: '#a0604a', fascia: '#6a5a4a', soffit: '#e8e4da', gutter: '#6a6e70', wall: WL });
    // abbaini a capanna con la finestrella
    { kit.base = F.M; for (const u of [1.5, 3.9, 6.1]) { const z0 = sb + 0.85, z1 = sb + 2.9;
        kit.box('plaster', WL, u - 0.62, u + 0.62, HW, HW + 1.45, z0, z1); kit.prism('roof', '#a0604a', [[u - 0.8, HW + 1.42], [u + 0.8, HW + 1.42], [u, HW + 1.95]], z0 - 0.25, z1);
        kit.box('matte', '#6a5a4a', u - 0.8, u + 0.8, HW + 1.38, HW + 1.45, z0 - 0.27, z0 - 0.2);
        kit.box('dark', '#1d2226', u - 0.28, u + 0.28, HW + 0.35, HW + 1.05, z0 - 0.02, z0); kit.box('glass', '#2e3a44', u - 0.23, u + 0.23, HW + 0.4, HW + 1.0, z0 - 0.025, z0 - 0.02);
        for (const sx of [-1, 1]) kit.box('matte', WHT, u + sx * 0.3 - 0.035, u + sx * 0.3 + 0.035, HW + 0.33, HW + 1.07, z0 - 0.04, z0); kit.box('matte', WHT, u - 0.33, u + 0.33, HW + 1.03, HW + 1.08, z0 - 0.04, z0); kit.box('matte', '#d8d6d0', u - 0.36, u + 0.36, HW + 0.29, HW + 0.34, z0 - 0.08, z0); }
      I(kit); }
    fac(kit, RW, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); for (const m of [1.5, 4.6]) Op.wd(t(m), 0.9, 0.9, 1.3, BS, m > 3, { sill: '#d8d6d0' }); sdoor(kit, t(6.4), 0.05, 0.95, 2.2, '#6a4a30', { glazed: true, frame: '#d8d6d0' }); cladG(kit.base, 0, Lf, 0.2, HW, tx.plaster18, hs); });
    fac(kit, RE, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.plain(t(1.2), 3.9, 0.8, 1.15, { frame: WHT, mull: 1 }); Op.wd(t(1.7), 0.9, 0.7, 1.25, BORD, false, { sill: '#d8d6d0' });
      sdoor(kit, t(0.6), 0.05, 0.85, 2.15, '#6a4a30', { panels: true, frame: '#d8d6d0' }); kit.prism('roof', '#a0604a', [[t(0.6) - 0.65, 2.75], [t(0.6) + 0.65, 2.75], [t(0.6), 3.05]], 0, 0.75); acWall(kit, t(1.6), 2.55); cladG(kit.base, 0, Lf, 0.2, HE, tx.plaster18, hs); });
    // testata est del corpo a due piani (timpano verso est): finestra coi balconi marroni al piano di sopra, una sotto
    fac(kit, RE, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.wd(t(Lf - 2.0), 3.0, 0.85, 1.25, BS, false, { sill: '#d8d6d0' }); Op.wd(t(Lf - 2.0), 0.9, 0.85, 1.25, BS, true, { sill: '#d8d6d0' }); Op.plain(t(4.0), 1.0, 0.6, 0.9, { frame: WHT, mull: 0 });
      pipe(kit, t(0.15), 0.2, HE, '#6a6e70'); cladG(kit.base, 0, Lf, 0.2, HE, tx.plaster18, hs); });
    chimney(kit, ...F.p(2.7, -sb - 2.4), rf.e, rf.top + 1.7, { col: WHT, style: 'slab', w: 0.55, d: 0.55, cap: '#e2e0da' });
    // ala lunga dietro (corte)
    const RL = [[335.3, -508.6], [337.6, -529.5], [325.9, -530.2], [325.2, -518.7], [329.5, -518.4], [329.0, -509.4]];
    extrude(kit, RL, 0, 5.8, 'plaster', WL); roof(kit, RL, 5.8 + 0.2 + 0.4 * 0.32, { eave: 0.4, pitch: 0.32, col: '#9a5c44', fascia: '#6a5a4a', gutter: '#6a6e70', wall: WL });
    done('B18', [RW, RE, RL]);
    // siepe di ligustro dietro il muro, due alberelli potati a palla, prato
    hedgeLine(kit, col, S_(334.8, OFS + 0.18), S_(325.9, OFS + 0.18), 2.4, 1.1, 'laurel', 0.0);
    surface(o, [S_(325.7, OFS + 0.9), S_(336.6, OFS + 0.9), F.p(L, -sb), F.p(0, -sb)], 'grass', 0.067);
    for (const u of [1.8, 6.4]) tree('pollard', ...F.p(u, -sb + 1.6), 3.4, 0.7, '#8aa64e', 0.62);
  }

  // ==================================================== stradina asfaltata verso sud tra B18 e B21
  surface(o, [S_(337.25, 0), S_(340.7, 0), [341.15, -497.6], [342.3, -510.0], [338.7, -510.0], [337.5, -498.0]], 'concrete', 0.068);

  // ==================================================== B21: schiera (parte A bianca, parte B grigia)
  {
    const A = lot([341.0, -496.2], 0.1405, 10.0, 10.5, 2.6), H = 7.6, CRA = '#ece6d8', DS = '#3a2c24';
    { const { F, L, sb, R } = A;
      extrude(kit, R, 0, H, 'plaster', CRA);
      const rf = roof(kit, R, H + 0.2 + 0.5 * 0.3, { ob: obF(F, 0, L, -10.5 - sb, -sb), eave: 0.5, pitch: 0.3, col: '#7c6458', fascia: '#4a4c4e', fasciaH: 0.35, soffit: '#d8d6d0', gutter: '#4a4c4e', wall: CRA });
      fac(kit, R, 2, (t, Lf) => {
        const M = kit.base, hs = [], Op = opn(kit, hs);
        kit.box('matte', '#a89a86', ...span(t, 0, Lf), 0, 0.75, 0, 0.03); { let x = 0; while (x < Lf - 0.01) { const w = Math.min(2.0, Lf - x), [a, b] = span(t, x, x + w); tp(M, (a + b) / 2, 0.375, 0.035, b - a, 0.75, tx.palla); x += w; } }
        for (const m of [1.5, 5.8, 8.4]) { Op.wd(t(m), 0.95, 0.95, 1.4, DS, false, { frame: '#5a4030', sill: '#d8d2c4' }); tp(M, t(m), 1.62, 0.032, 0.85, 1.25, tx.curtain); Op.wd(t(m), 3.95, 0.95, 1.4, DS, false, { frame: '#5a4030', sill: '#d8d2c4' }); tp(M, t(m), 4.62, 0.032, 0.85, 1.25, tx.curtain);
          Op.plain(t(m), 6.85, 0.55, 0.25, { frame: '#5a4030', glass: '#1a1e20', mull: 0, sill: null }); }
        { const x = t(3.8); Op.plain(x, 1.25, 0.45, 5.6, { frame: '#3a2c24', mull: 0, sill: null }); for (const yy of [2.6, 4.0, 5.4]) kit.box('matte', '#3a2c24', x - 0.22, x + 0.22, yy, yy + 0.06, -0.03, 0.02); }
        // colombe decorative bianche
        for (const [m, y] of [[2.3, 4.6], [6.6, 4.5]]) { const x = t(m); kit.box('matte', '#f6f6f2', x - 0.12, x + 0.12, y, y + 0.1, 0, 0.05); kit.box('matte', '#f6f6f2', x + 0.08, x + 0.16, y + 0.06, y + 0.16, 0, 0.05); const g = new THREE.BoxGeometry(0.22, 0.04, 0.04); g.rotateZ(0.6); geo(kit, 'matte', g, '#f6f6f2', x - 0.04, y + 0.16, 0.03); }
        kit.box('matte', '#4a4c4e', t(6.6) - 0.22, t(6.6) + 0.22, 0.1, 0.72, 0.03, 0.2); kit.box('matte', '#f2f2ee', t(7.5) - 0.15, t(7.5) + 0.15, 1.3, 1.6, 0, 0.06);
        kit.box('matte', '#e8e8e4', t(4.6) - 0.12, t(4.6) + 0.12, 3.15, 3.39, 0, 0.04); // orologio-termometro
        for (const m of [0.35, 7.2]) pipe(kit, t(m), 0.75, H, '#8a8c8e');
        cladG(M, 0, Lf, 0.75, H, tx.creamA, hs);
      });
      // fianco ovest sulla stradina: ingresso con la pensilina in coppi e il pilastrino
      fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); const m = Lf - 2.2; Op.hole(t(m), 0, 1.0, 2.25); sdoor(kit, t(m), 0.12, 1.0, 2.2, '#6a4a30', { glazed: true, frame: '#5a4030' });
        { const [a, b] = span(t, m - 1.0, m + 1.0), g = new THREE.BoxGeometry(b - a, 0.06, 1.3); g.rotateX(0.32); geo(kit, 'roof', g, '#8f5a46', (a + b) / 2, 2.75, 0.6); kit.box('plaster', '#efede6', t(m + 1.0) - 0.15, t(m + 1.0) + 0.15, 0, 2.6, 1.0, 1.3); }
        Op.wd(t(Lf - 5.5), 3.95, 0.85, 1.3, DS, false, { frame: '#5a4030' }); Op.wd(t(Lf - 2.2), 3.95, 0.85, 1.3, DS, true, { frame: '#5a4030' });
        kit.box('matte', '#a89a86', ...span(t, 0, Lf), 0, 0.75, 0, 0.03); cladG(kit.base, 0, Lf, 0.75, H, tx.creamA, hs); });
      for (const u of [1.3, 7.0]) chimney(kit, ...F.p(u, -sb - 1.0), rf.e - 0.3, rf.top + 1.3, { col: CRA, style: 'slab', w: 0.6, d: 0.55, cap: '#d8d6d0' });
      // prato e paletti bianchi
      surface(o, [F.p(0, -sb), F.p(L, -sb), S_(F.p(L, 0)[0], 1.2), S_(F.p(0, 0)[0], 1.2)], 'grass', 0.067);
      sSeg(F.p(0, 0)[0] + 0.3, F.p(L, 0)[0] + 0.05, 1.15, ({ L: SL }) => { kit.box('matte', '#c8c4ba', 0, SL, 0, 0.08, -0.06, 0.06); for (let x = 0.2; x < SL; x += 1.0) { const g = new THREE.BoxGeometry(0.045, 1.05, 0.045); g.rotateZ((rnd() - 0.5) * 0.08); geo(kit, 'matte', g, '#f4f4f0', x, 0.55, 0); }
        for (const yy of [0.45, 0.95]) { const g = new THREE.CylinderGeometry(0.004, 0.004, SL, 4); g.rotateZ(Math.PI / 2); geo(kit, 'metal', g, '#a8acb0', SL / 2, yy, 0); } });
    }
    // parte B: grigia, quattro corpi
    {
      const F = frame([351.1, -496.3], 0.1426), L = 18.97, sb = Math.max(0, 3.6 - Math.min(vS(F, 0), vS(F, L))), D = 8.6;
      const parts = [[0, 5.0, 7.2, 0, '#c4c1b8'], [5.0, 8.4, 6.0, 0, '#bdbab1'], [8.4, 10.0, 7.2, 0, '#c4c1b8'], [10.0, L, 6.8, 0, '#bbb8af']];
      const Rs = parts.map(([u0, u1, h, , c]) => { const Rp = F.R(u0, u1, -D - sb, -sb); extrude(kit, Rp, 0, h, 'plaster', c); roof(kit, Rp, h + 0.2 + 0.45 * 0.3, { ob: obF(F, u0, u1, -D - sb, -sb), eave: 0.45, pitch: 0.3, col: '#7a6050', fascia: '#8a8884', fasciaH: 0.2, soffit: '#b8b6b0', gutter: '#6a6c6e', wall: c }); return Rp; });
      const DR = '#4a3a30';
      fac(kit, Rs[0], 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.rw(t(1.0), 3.9, 0.9, 1.3, DR, 0.5); Op.rw(t(3.2), 3.9, 1.2, 1.3, DR, 0.95); Op.rw(t(1.3), 0.9, 0.9, 1.35, DR, 0.4); tp(kit.base, t(1.3), 1.45, 0.032, 0.8, 0.7, tx.curtain); Op.rw(t(3.4), 0.9, 1.0, 1.35, DR, 0.6);
        kit.box('matte', '#8e8c86', ...span(t, 0, Lf), 0, 0.35, 0, 0.03); cladG(kit.base, 0, Lf, 0.35, 7.2, ow('B', 0, Lf, 7.2, hs), hs, 0.012, Lf - (0), 7.2); });
      fac(kit, Rs[1], 2, (t, Lf) => { const hs = [], Op = opn(kit, hs), x = t(1.6);
        Op.hole(x, 0, 1.05, 2.3); sdoor(kit, x, 0.12, 1.05, 2.2, '#6a4a30', { glazed: true, panels: true, frame: '#5a4030' });
        kit.box('glass', '#c8d4d8', x - 0.75, x + 0.75, 2.55, 2.58, 0, 0.85); kit.box('metal', BLK, x - 0.77, x + 0.77, 2.58, 2.62, 0.8, 0.87); for (const sx of [-0.6, 0.6]) { const g = new THREE.TorusGeometry(0.22, 0.012, 4, 10, Math.PI / 2); g.rotateY(Math.PI / 2); geo(kit, 'metal', g, BLK, x + sx, 2.35, 0.22); }
        kit.box('matte', '#2a5a8a', x + 0.65, x + 0.85, 1.75, 1.9, 0, 0.02); Op.rw(t(1.6), 3.6, 0.9, 1.1, DR, 1.0); kit.box('matte', '#8e8c86', ...span(t, 0, Lf), 0, 0.35, 0, 0.03); cladG(kit.base, 0, Lf, 0.35, 6.0, ow('Bb', 0, Lf, 6.0, hs), hs, 0.012, Lf - (0), 6.0); });
      fac(kit, Rs[2], 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.rw(t(0.8), 3.9, 0.9, 1.3, PEACH, 0.7); Op.rw(t(0.8), 0.9, 0.9, 1.35, PEACH, 0.5); kit.box('matte', '#8e8c86', ...span(t, 0, Lf), 0, 0.35, 0, 0.03); cladG(kit.base, 0, Lf, 0.35, 7.2, ow('B', 0, Lf, 7.2, hs), hs, 0.012, Lf - (0), 7.2); });
      fac(kit, Rs[3], 2, (t, Lf) => { const hs = [], Op = opn(kit, hs);
        for (const m of [1.0, 2.6, 6.6, 8.2]) { Op.rw(t(m), 3.8, 1.0, 1.3, PEACH, 0.92); Op.rw(t(m), 0.9, 1.0, 1.35, PEACH, 0.45); tp(kit.base, t(m), 1.2, 0.032, 0.9, 0.55, tx.curtain); }
        Op.rw(t(4.6), 2.95, 1.0, 1.3, PEACH, 0.9); sdoor(kit, t(4.6), 0.05, 0.95, 2.2, '#3e5e3e', { panels: true, frame: '#c8c4ba' }); Op.hole(t(4.6), 0.05, 0.95, 2.2);
        kit.box('matte', '#8e8c86', ...span(t, 0, Lf), 0, 0.35, 0, 0.03); pipe(kit, t(0.1), 0.35, 6.8, '#6a6c6e'); cladG(kit.base, 0, Lf, 0.35, 6.8, ow('21', 0, Lf, 6.8, hs), hs, 0.012, Lf - (0), 6.8); });
      // fianco est sulla stradina in ghiaia: balconcino col tubo nero, parabola, avvolgibili, contatore
      fac(kit, Rs[3], 1, (t, Lf) => { const hs = [], Op = opn(kit, hs), m = Lf - 3.2;
        kit.box('matte', '#d8d6d0', t(m) - 0.9, t(m) + 0.9, 3.15, 3.3, 0, 0.9); rail(kit, t(m) - 0.88, t(m) + 0.88, 3.3, 0.86, 1.0, BLK, 'hbars', { step: 0.3 }); for (const x of [t(m) - 0.86, t(m) + 0.86]) kit.box('metal', BLK, x - 0.02, x + 0.02, 3.3, 4.3, 0, 0.88);
        Op.rw(t(m), 3.3, 0.9, 2.1, PEACH, 0.6, { sill: null }); Op.rw(t(m - 3.0), 0.9, 0.9, 1.3, PEACH, 0.5); Op.rw(t(m + 1.9), 0.9, 0.7, 1.2, PEACH, 0.7);
        kit.box('matte', '#c8cac8', t(2.0) - 0.3, t(2.0) + 0.3, 0.4, 1.3, 0, 0.25); satDish(kit, t(m - 1.4), 6.2);
        cladG(kit.base, 0, Lf, 0.0, 6.8, ow('21', 0, Lf, 6.8, hs), hs, 0.012, Lf - (0), 6.8); });
      done('B21', [A.R, ...Rs]);
      // recinzioni: ferro battuto a riccioli sullo zoccolo di pietra (corpi a-c), muretto in blocchi esagonali (corpo d)
      const xF = (u) => F.p(u, 0)[0];
      const curly = (xa, xb, gate) => { const r0 = sSeg(xa, xb, 1.15, ({ M, L: SL, lx }) => {
          kit.box('matte', '#b8b2a6', 0, SL, 0, 0.4, -0.13, 0.13); kit.box('matte', '#ccc6ba', -0.02, SL + 0.02, 0.4, 0.45, -0.15, 0.15);
          const g0 = gate ? lx(gate[1]) : -1, g1 = gate ? lx(gate[0]) : -1;
          for (let x = 0.06; x < SL; x += 0.12) { if (x > g0 && x < g1) continue; kit.box('metal', '#d6d6d0', x - 0.01, x + 0.01, 0.45, 1.2, -0.01, 0.01); }
          for (const yy of [0.5, 1.15]) for (const [a, b] of gate ? [[0, g0], [g1, SL]] : [[0, SL]]) kit.box('metal', '#d6d6d0', a, b, yy, yy + 0.03, -0.015, 0.015);
          for (let x = 0.3; x < SL - 0.2; x += 0.42) { if (x > g0 - 0.2 && x < g1 + 0.2) continue; for (const sy of [-1, 1]) { const g = new THREE.TorusGeometry(0.1, 0.012, 4, 12, Math.PI * 1.4); g.rotateZ(sy > 0 ? 0.3 : Math.PI + 0.3); geo(kit, 'metal', g, '#d6d6d0', x + sy * 0.09, 0.82, 0); } }
          if (gate) { for (let x = g0 + 0.08; x < g1 - 0.05; x += 0.11) kit.box('metal', '#d6d6d0', x - 0.01, x + 0.01, 0.1, 1.15, -0.01, 0.01); for (const yy of [0.12, 1.12]) kit.box('metal', '#d6d6d0', g0, g1, yy, yy + 0.03, -0.015, 0.015); for (const x of [g0, g1]) kit.box('matte', '#ccc6ba', x - 0.15, x + 0.15, 0, 1.3, -0.15, 0.15); }
          void M; });
        segCol(r0.A, r0.B, 0.14, 1.2); };
      curly(xF(-0.2) + 0.2, xF(10.0), [xF(6.0), xF(7.2)]);
      { const r0 = sSeg(xF(10.0), xF(L) + 0.35, 1.15, ({ M, L: SL, lx }) => { const g0 = lx(xF(15.1)), g1 = lx(xF(14.1));
          for (const [a, b] of [[0, g0], [g1, SL]]) { kit.box('matte', '#9a9890', a, b, 0, 0.88, -0.1, 0.1); for (let x = a; x < b - 0.01; x += 1.6) { const w = Math.min(1.6, b - x); tp(M, x + w / 2, 0.44, 0.105, w, 0.88, tx.hexBlock); } kit.box('matte', '#b4b2a8', a, b, 0.88, 0.94, -0.12, 0.12); }
          for (let x = g0 + 0.08; x < g1 - 0.05; x += 0.11) kit.box('metal', '#3e5e3e', x - 0.01, x + 0.01, 0.06, 1.0, -0.01, 0.01); kit.box('metal', '#3e5e3e', g0, g1, 0.96, 1.0, -0.015, 0.015); });
        segCol(r0.A, r0.B, 0.12, 1.0); }
      surface(o, [F.p(0, -sb), F.p(10.0, -sb), S_(xF(10.0), 1.25), S_(xF(0) + 0.2, 1.25)], 'gravel', 0.067);
      surface(o, [F.p(10.0, -sb), F.p(L, -sb), S_(xF(L) + 0.3, 1.25), S_(xF(10.0), 1.25)], 'grass', 0.067);
      kit.base = F.M; for (const u of [2.4, 4.8, 9.3]) { kit.box('matte', '#b5643c', u - 0.2, u + 0.2, 0.05, 0.45, sb - 0.7, sb - 0.3); hedgeBox(kit, u - 0.25, u + 0.25, 0.45, 0.95, sb - 0.75, sb - 0.25, 'box', { ends: [true, true] }); } I(kit);
      bush(...F.p(14.4, -sb + 1.2), 1.6, 1.3, '#4f7a34'); bush(...F.p(17.5, -sb + 1.0), 1.0, 0.8, '#5a8a3a');
      // stradina in ghiaia a est, rete verde, palma e palo di legno
      surface(o, [S_(371.7, 0), S_(375.8, 0), [376.4, -512.0], [372.4, -512.0], [371.9, -504.0]], 'gravel', 0.068);
      { const A0 = S_(371.55, 1.15), B0 = [372.3, -506.0], { M, L: SL, a } = segM(A0, B0); kit.base = M; for (let x = 0; x <= SL + 0.01; x += SL / 4) kit.box('metal', '#2e5a3a', x - 0.025, x + 0.025, 0, 1.4, -0.025, 0.025); for (const yy of [0.1, 0.75, 1.38]) kit.box('metal', '#2e5a3a', 0, SL, yy - 0.012, yy + 0.012, -0.012, 0.012);
        for (let x = 0.1; x < SL; x += 0.2) kit.box('metal', '#3a6a44', x - 0.004, x + 0.004, 0.1, 1.38, -0.004, 0.004); I(kit); col.addPolygon(boxPolyRot((A0[0] + B0[0]) / 2, -(A0[1] + B0[1]) / 2, SL / 2, 0.05, a), 1.4); }
      tree('palm', 377.6, -497.6, 4.2, 0.8, '#5a7a3a'); conPole(...S_(377.0, 0.8), 8.5);
    }
    band(1, 340.9, 371.6, 0, 1.0, 'gravel', 0.064);
  }

  // ==================================================== lato nord (x 213-372)
  {
    const ONW = 0.55, ON = 1.0;
    // x 213-222.9: muro di cemento con le colature gialle, armadietto bianco dei contatori
    { const r0 = nSeg(213.0, 222.9, ONW, ({ M, L }) => { kit.box('matte', '#cdc6b0', 0, L, 0, 1.15, -0.13, 0.13); kit.box('matte', '#bdb6a2', -0.02, L + 0.02, 1.15, 1.2, -0.15, 0.15); for (let x = 0; x < L - 0.01; x += 4) { const w = Math.min(4, L - x); tp(M, x + w / 2, 0.575, 0.135, w, 1.15, tx.cwallY); }
        kit.box('matte', '#efefea', 0.25, 0.85, 0.05, 1.05, 0.13, 0.38); kit.box('dark', '#5a5c5e', 0.5, 0.6, 0.55, 0.62, 0.38, 0.39); }); segCol(r0.A, r0.B, 0.15, 1.2); }
    // ringhiera nera dietro il muro, più alta della cimasa, e gli alberi grandi del giardino
    nSeg(213.2, 222.8, ONW + 0.2, ({ L }) => { for (let x = 0.05; x < L; x += 0.12) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.9, 1.75, -0.01, 0.01); for (const yy of [1.3, 1.72]) kit.box('metal', BLK, 0, L, yy, yy + 0.03, -0.015, 0.015); for (let x = 0; x < L; x += 2.0) kit.box('metal', BLK, x - 0.025, x + 0.025, 0.9, 1.8, -0.025, 0.025); });
    tree('broad', 216.5, roadN(216.5) + 6.5, 9.5, 1.0, '#7a9a3e', 0.62); tree('broad', 221.5, roadN(221.5) + 5.0, 10.5, 1.1, '#6a9a36', 0.62);
    { const A0 = N_(222.9, ONW), B0 = N_(223.0, ON); kit.base = T(A0[0], A0[1]); kit.box('matte', '#c8c4b4', -0.2, 0.2, 0, 1.35, -0.2 + (A0[1] - B0[1]), 0.2); I(kit); }
    // recinzione in cemento lavorato a rosoni sul muretto, lauro dietro
    const grilleRun = (xa, xb) => { const r0 = nSeg(xa, xb, ON, ({ M, L }) => {
        kit.box('matte', '#c4c0b0', 0, L, 0, 0.42, -0.12, 0.12); kit.box('matte', '#d0ccbc', -0.02, L + 0.02, 0.42, 0.47, -0.14, 0.14);
        const n = Math.max(1, Math.round(L / 2.1)), st = L / n;
        for (let k = 0; k <= n; k++) { const x = k * st; kit.box('matte', '#ccc8b8', x - 0.1, x + 0.1, 0, 1.3, -0.1, 0.1); kit.box('matte', '#d8d4c4', x - 0.12, x + 0.12, 1.3, 1.36, -0.12, 0.12); }
        for (let k = 0; k < n; k++) { const x0 = k * st + 0.1, x1 = (k + 1) * st - 0.1; kit.box('matte', '#b4b0a0', x0, x1, 0.47, 1.25, -0.03, 0.03); tp(M, (x0 + x1) / 2, 0.86, 0.035, x1 - x0, 0.78, tx.grille); } });
      segCol(r0.A, r0.B, 0.14, 1.3); };
    grilleRun(223.0, 228.8); grilleRun(231.4, 242.0);
    hedgeLine(kit, col, N_(223.0, ON), N_(228.7, ON), 2.6, 1.2, 'laurel', 0.2); hedgeLine(kit, col, N_(231.5, ON), N_(242.0, ON), 2.6, 1.2, 'laurel', 0.2);
    // da x 232 a 240 il lauro è cresciuto oltre la recinzione e la copre quasi del tutto
    hedgeLine(kit, col, N_(232.2, ON - 0.4), N_(240.2, ON - 0.4), 2.45, 0.55, 'laurel', 0.0);
    conPole(...N_(240.8, 0.62), 9.3);
    // cancelletto pedonale con l'arco a traliccio verde
    nSeg(228.8, 230.0, ON, ({ L }) => { for (const x of [0.03, L - 0.03]) kit.box('metal', '#2e3a30', x - 0.03, x + 0.03, 0, 2.2, -0.03, 0.03); const g = new THREE.TorusGeometry(L / 2, 0.03, 6, 16, Math.PI); geo(kit, 'metal', g, '#2e3a30', L / 2, 2.2, 0);
      for (let x = 0.1; x < L - 0.05; x += 0.11) kit.box('metal', '#3a4a3c', x - 0.01, x + 0.01, 0.08, 1.15, -0.01, 0.01); for (const yy of [0.1, 0.6, 1.12]) kit.box('metal', '#3a4a3c', 0, L, yy, yy + 0.03, -0.015, 0.015);
      hedgeBox(kit, -0.15, 0.15, 0.3, 2.3, -0.15, 0.15, 'vine', { ends: [true, true] }); hedgeBox(kit, L - 0.15, L + 0.15, 0.3, 2.3, -0.15, 0.15, 'vine', { ends: [true, true] }); });
    surface(o, [N_(228.8, 0.0), N_(230.0, 0.0), N_(230.0, 7.0), N_(228.8, 7.0)], 'concrete', 0.07);
    // pilastro bianco col citofono e la cassetta
    nSeg(230.0, 231.4, ON, ({ M, L }) => { kit.box('plaster', '#efede6', 0, L, 0, 1.45, -0.2, 0.2); kit.box('matte', '#dcdad4', -0.03, L + 0.03, 1.45, 1.5, -0.23, 0.23); tp(M, 0.35, 1.05, 0.205, 0.18, 0.36, tx.intercom); mailbox(kit, 0.9, 0.85, '#7a7c7e'); kit.base = M; });
    segCol(N_(230.0, ON), N_(231.4, ON), 0.2, 1.5);
    slimLamp(...N_(234.2, 0.55), 1);
    // contatori grigi, cancello marrone in ferro battuto, recinzione nera sul muretto
    nSeg(242.0, 244.1, ON, ({ M, L }) => { kit.box('matte', '#b8b4a8', 0, L, 0, 0.3, -0.25, 0.25); for (const [a, b] of [[0.1, 1.0], [1.05, 1.95]]) { kit.box('matte', '#b4b6b4', a, b, 0.3, 1.55, -0.2, 0.2); tp(M, (a + b) / 2, 0.925, 0.205, b - a - 0.04, 1.2, tx.meterCab); } kit.box('matte', '#9a9c9a', 0.05, L - 0.05, 1.55, 1.6, -0.24, 0.24); });
    segCol(N_(242.0, ON), N_(244.1, ON), 0.25, 1.6);
    const BRW = '#5a3a28';
    { const r0 = nSeg(244.1, 246.3, ON, ({ L }) => { for (const x of [0.04, L - 0.04]) kit.box('matte', '#cfcbbd', x - 0.18, x + 0.18, 0, 1.75, -0.18, 0.18);
        for (const [a, b] of [[0.22, L / 2], [L / 2, L - 0.22]]) { for (let x = a + 0.06; x < b - 0.03; x += 0.11) kit.box('metal', BRW, x - 0.011, x + 0.011, 0.06, 1.45 + 0.12 * Math.sin((x - a) / (b - a) * Math.PI), -0.011, 0.011);
          for (const yy of [0.08, 0.55, 1.4]) kit.box('metal', BRW, a, b, yy, yy + 0.035, -0.015, 0.015); for (let x = a + 0.2; x < b - 0.1; x += 0.28) { const g = new THREE.TorusGeometry(0.09, 0.012, 4, 12); geo(kit, 'metal', g, BRW, x, 0.98, 0); } } });
      segCol(r0.A, r0.B, 0.1, 1.5); }
    { const r0 = nSeg(246.3, 249.8, ON, ({ L }) => { kit.box('matte', '#c8c2b4', 0, L, 0, 0.5, -0.13, 0.13); kit.box('matte', '#b8b2a4', -0.02, L + 0.02, 0.5, 0.55, -0.15, 0.15);
        for (let x = 0.06; x < L; x += 0.12) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.55, 1.45, -0.01, 0.01); for (const yy of [0.62, 1.4]) kit.box('metal', BLK, 0, L, yy, yy + 0.03, -0.015, 0.015); });
      segCol(r0.A, r0.B, 0.14, 1.45); }
    surface(o, [N_(244.3, 0.0), N_(246.1, 0.0), N_(246.1, 9.0), N_(244.3, 9.0)], 'concrete', 0.07);
    hedgeLine(kit, col, N_(246.4, ON), N_(249.7, ON), 1.6, 0.8, 'box', 0.3);
    tree('broad', 243.0, roadN(243.0) + 5.0, 11.0, 1.15, '#6a9a3a', 0.6); // carpino
    // siepe fitta mista sul cordolo fino alla stradella
    nSeg(249.8, 259.2, ON, ({ L }) => { kit.box('matte', '#bcb8ac', 0, L, 0, 0.22, -0.12, 0.12); });
    hedgeLine(kit, col, N_(249.8, ON + 0.05), N_(259.2, ON + 0.05), 3.0, 1.8, 'wild', 0.05);
    band(-1, 213.0, 259.3, 0, ON - 0.12, 'gravel', 0.064);

    // dopo la stradella dei Gelsi: palo col trasformatore, muro bianco coi contatori e le cassette, muretto coi graticci
    conPole(...N_(265.6, 0.6), 9.2, true);
    { const r0 = nSeg(266.3, 270.9, ON, ({ M, L }) => { kit.box('plaster', '#efede6', 0, L, 0, 1.45, -0.15, 0.15); kit.box('matte', '#dcdad4', -0.02, L + 0.02, 1.45, 1.5, -0.17, 0.17);
        kit.box('matte', '#b4b6b4', 0.7, 1.6, 0.2, 1.35, 0.15, 0.3); tp(M, 1.15, 0.775, 0.305, 0.86, 1.1, tx.meterCab); tp(M, 2.9, 0.85, 0.155, 0.75, 0.95, tx.letterGrid); });
      segCol(r0.A, r0.B, 0.17, 1.5); }
    const lowWhite = (xa, xb, grates) => { const r0 = nSeg(xa, xb, ON, ({ L, lx }) => { kit.box('plaster', '#efede6', 0, L, 0, 0.95, -0.13, 0.13); kit.box('matte', '#dcdad4', -0.02, L + 0.02, 0.95, 1.0, -0.15, 0.15);
        for (const gx of grates) { const x = lx(gx); kit.box('matte', '#55603f', x - 0.55, x + 0.55, 0.32, 0.86, -0.14, 0.14); for (let xx = x - 0.5; xx < x + 0.52; xx += 0.1) kit.box('metal', '#b8bcc0', xx - 0.01, xx + 0.01, 0.32, 0.86, -0.01, 0.01); kit.box('metal', '#b8bcc0', x - 0.55, x + 0.55, 0.58, 0.6, -0.015, 0.015); } });
      segCol(r0.A, r0.B, 0.15, 1.0); };
    lowWhite(270.9, 279.9, [272.6, 276.6]);
    hedgeLine(kit, col, N_(266.4, ON + 0.1), N_(276.0, ON + 0.1), 3.2, 1.4, 'photinia', 0.15); bush(268.4, roadN(268.4) + 3.6, 3.4, 1.0, '#4f7f30', 0.5); hedgeLine(kit, col, N_(276.0, ON + 0.1), N_(279.8, ON + 0.1), 3.0, 1.2, 'vine', 0.15);
    tree('broad', 272.5, roadN(272.5) + 4.5, 7.5, 0.9, '#6a9a3e', 0.58);
    // cavalletti pubblicitari generici davanti al muretto (nessun marchio)
    for (const [xx, a] of [[278.3, 0.05], [279.2, 0.25]]) { const [x, y] = N_(xx, 0.55); const M = T(x, y, a); kit.base = M;
      for (const sz of [-1, 1]) { const g = new THREE.BoxGeometry(0.62, 1.05, 0.025); g.rotateX(-sz * 0.22); geo(kit, 'matte', g, '#f0eee8', 0, 0.52, sz * 0.12); } I(kit);
      tp(M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.52, 0.12)).multiply(new THREE.Matrix4().makeRotationX(-0.22)), 0, 0.0, 0.0135, 0.56, 0.96, tx.aframe); }

    // officina delle macchine da giardino (x 279-302)
    { // piazzale d'ingresso in cemento, armadio grigio di lamiera, pergola in legno con le bombole e i tronchi
      surface(o, [N_(279.9, 0.0), N_(285.0, 0.0), N_(285.0, 8.4), N_(279.9, 8.4)], 'concrete', 0.07);
      const P0 = N_(279.0, 2.3), aP = Math.atan2(N_(284)[1] - N_(279)[1], 5);
      kit.base = T(P0[0], P0[1], aP); kit.box('metal', '#8a8e90', 0, 0.8, 0, 2.2, -0.4, 0.0); kit.box('metal', '#7a7e80', 0.38, 0.42, 0.1, 2.1, 0.0, 0.01); kit.box('matte', '#f2c81a', 0.15, 0.6, 1.4, 1.75, 0.0, 0.012);
      for (const [x, z] of [[0, -0.2], [2.6, -0.2], [0, -3.2], [2.6, -3.2]]) kit.box('matte', '#6a4a30', x - 0.07, x + 0.07, 0, 2.5, z - 0.07, z + 0.07);
      { const g = new THREE.BoxGeometry(3.2, 0.06, 3.6); g.rotateX(-0.12); geo(kit, 'roof', g, '#5a4636', 1.3, 2.65, -1.7); } kit.box('matte', '#5a3e2a', -0.25, 2.85, 2.35, 2.5, 0.1, 0.16);
      I(kit); col.addPolygon(boxPolyRot(P0[0] + 1.3, -(P0[1] + 1.7), 1.4, 1.7, aP), 2.4);
      for (let k = 0; k < 4; k++) gasBottle(...N_(281.0 + k * 0.34, 2.1), k === 2 ? '#2e5a8a' : '#3a7a3a');
      log(...N_(283.4, 3.4), 0.36, 1.7); log(...N_(284.2, 3.9), 0.3, 1.25); log(...N_(283.8, 4.6), 0.42, 0.9);
      // capannone basso col tetto piano, fascia grigia e tre porte a vetri
      const F = frame(N_(288.6, 8.4), Math.PI + Math.atan2(N_(289)[1] - N_(282)[1], 7)), RS = F.R(0, 6.6, -7.0, 0);
      extrude(kit, RS, 0, 3.3, 'plaster', '#eeece6');
      { kit.base = F.M; kit.box('metal', '#5a5e62', -0.15, 6.75, 3.0, 3.6, -0.15, 7.15); kit.box('matte', '#77736c', 0, 6.6, 3.6, 3.62, 0, 7.0); I(kit); }
      fac(kit, RS, 2, (t, Lf) => { const M = kit.base, hs = []; for (const m of [1.2, 3.3, 5.4]) { const x = t(m); hs.push([x - 0.65, x + 0.65, 0, 2.45]); kit.box('dark', '#2a2c2e', x - 0.65, x + 0.65, 0, 2.45, 0.001, 0.004);
          if (m === 5.4) { for (let yy = 0.05; yy < 2.4; yy += 0.09) kit.box('metal', yy % 0.18 < 0.09 ? '#6a6e72' : '#5e6266', x - 0.62, x + 0.62, yy, yy + 0.085, 0.004, 0.02); kit.box('metal', '#4a4e52', x - 0.65, x + 0.65, 2.25, 2.45, 0, 0.12); } else tp(M, x, 1.22, 0.006, 1.26, 2.4, tx.shopDoor); kit.box('metal', '#b8bcc0', x - 0.68, x + 0.68, 2.42, 2.5, 0, 0.06); }
        kit.box('matte', '#c8c4ba', ...span(t, 0, Lf), 0, 0.12, 0, 0.6); cladG(M, 0, Lf, 0.12, 3.0, tx.shop, hs); });
      col.addPolygon(W_(RS), 3.4);
      // tettoia su pilastri di acciaio coi trattorini rossi, le motozappe, i tronchi
      const C0 = N_(288.7, 2.2), C1 = N_(300.3, 2.2), { M: CM, L: CL, a: ca } = segM(C0, C1); kit.base = CM;
      for (const x of [0.2, CL / 3, 2 * CL / 3, CL - 0.2]) for (const z of [-0.15, -6.9]) kit.box('metal', '#6a6e72', x - 0.08, x + 0.08, 0, z > -1 ? 3.3 : 3.6, z - 0.08, z + 0.08);
      { const g = new THREE.BoxGeometry(CL + 0.6, 0.05, 7.6); g.rotateX(-0.04); geo(kit, 'metal', g, '#8a8e90', CL / 2, 3.5, -3.5); } kit.box('metal', '#4a4e52', -0.3, CL + 0.3, 3.2, 3.42, 0.2, 0.28);
      for (let x = 0.5; x < CL; x += 0.9) kit.box('metal', '#6a6e72', x - 0.03, x + 0.03, 3.3, 3.42, -7.0, 0.2);
      I(kit); for (const x of [0.2, CL / 3, 2 * CL / 3, CL - 0.2]) for (const z of [-0.15, -6.9]) { const q = new THREE.Vector3(x, 0, z).applyMatrix4(CM); col.addPolygon(boxPolyRot(q.x, q.z, 0.1, 0.1, ca), 3); }
      const ang = Math.PI / 2 + Math.atan2(N_(300)[1] - N_(289)[1], 11);
      for (const [xx, d, c] of [[290.0, 4.0, '#c8302a'], [291.8, 4.3, '#c8302a'], [293.6, 4.0, '#d23a2a'], [295.5, 4.6, '#c8302a'], [297.6, 4.1, '#e87020'], [299.3, 4.4, '#c8302a']]) mower(...N_(xx, d), ang + (rnd() - 0.5) * 0.3, c);
      for (const [xx, d] of [[290.6, 6.6], [292.0, 6.9], [294.8, 6.5]]) tiller(...N_(xx, d), ang + Math.PI + (rnd() - 0.5) * 0.5, rnd() < 0.5 ? '#c8302a' : '#e87020');
      { const [x, y] = N_(297.2, 7.2); kit.base = T(x, y, ang); kit.box('matte', '#c8302a', -0.4, 0.4, 0.4, 0.9, -1.0, 1.0); kit.box('metal', '#5a5c5e', -0.06, 0.06, 0.9, 1.6, -0.9, 0.9); wheel(0.28, 0.15, -0.5, 0.28, -0.6); wheel(0.28, 0.15, 0.5, 0.28, -0.6); I(kit); } // spaccalegna
      surface(o, [N_(285.0, ON + 0.15), N_(301.6, ON + 0.15), N_(301.0, 9.8), N_(285.0, 9.8)], 'concrete', 0.069);
      for (const xx of [291.0, 299.4]) tree('pollard', ...N_(xx, 1.9), 8.5, 1.1, '#6f8f4a', 0.6);
      // muro bianco coi graticci zincati e faro sul palo
      lowWhite(285.0, 301.7, [290.2, 294.7, 299.2]);
      { const [x, y] = N_(301.2, 2.3); kit.base = T(x, y); const g = new THREE.CylinderGeometry(0.06, 0.09, 6.5, 8); g.translate(0, 3.25, 0); kit.add('metal', g, '#9aa0a4'); kit.box('metal', '#2a2c2e', -0.25, 0.25, 6.1, 6.45, -0.05, 0.25); kit.box('glass', '#f4f0dc', -0.21, 0.21, 6.14, 6.41, 0.25, 0.26); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.09, 0.09, 0), 6); }
      slimLamp(...N_(296.5, 0.55), 1);
    }
    band(-1, 265.2, 301.7, 0, ON - 0.12, 'gravel', 0.064);

    // dopo la stradina: muretto bianco col cancello scorrevole marrone, recinzione marrone, prato
    { const r0 = nSeg(308.1, 313.6, ON, ({ L }) => { kit.box('plaster', '#efede6', 0, L, 0, 1.0, -0.13, 0.13); kit.box('matte', '#dcdad4', -0.02, L + 0.02, 1.0, 1.05, -0.15, 0.15); kit.box('plaster', '#efede6', L - 0.2, L + 0.1, 0, 1.35, -0.18, 0.18); }); segCol(r0.A, r0.B, 0.15, 1.05); }
    { const r0 = nSeg(313.6, 317.9, ON, ({ L }) => { kit.box('metal', '#7a7e82', -0.2, L + 0.2, 0, 0.04, -0.05, 0.05); for (const yy of [0.08, 1.3]) kit.box('metal', '#5a3a28', 0.05, L - 0.05, yy, yy + 0.05, -0.025, 0.025); for (let x = 0.12; x < L - 0.05; x += 0.13) kit.box('metal', '#5a3a28', x - 0.012, x + 0.012, 0.08, 1.3, -0.012, 0.012); for (const x of [0.05, L / 2, L - 0.05]) kit.box('metal', '#4a2e20', x - 0.03, x + 0.03, 0.04, 1.35, -0.03, 0.03); }); segCol(r0.A, r0.B, 0.06, 1.35); }
    { const r0 = nSeg(317.9, 322.1, ON, ({ L }) => { kit.box('plaster', '#efede6', 0, L, 0, 0.62, -0.13, 0.13); kit.box('matte', '#dcdad4', -0.02, L + 0.02, 0.62, 0.67, -0.15, 0.15); kit.box('plaster', '#efede6', -0.1, 0.2, 0, 1.35, -0.18, 0.18); kit.box('plaster', '#efede6', L - 0.2, L, 0, 1.0, -0.16, 0.16);
        for (let x = 0.3; x < L - 0.25; x += 0.12) kit.box('metal', '#5a3a28', x - 0.01, x + 0.01, 0.67, 1.22, -0.01, 0.01); kit.box('metal', '#5a3a28', 0.2, L - 0.2, 1.2, 1.24, -0.015, 0.015); }); segCol(r0.A, r0.B, 0.15, 1.24); }
    hedgeLine(kit, col, N_(308.2, ON + 0.1), N_(313.4, ON + 0.1), 1.9, 0.9, 'photinia', 0.15);
    surface(o, [N_(313.6, 0.0), N_(317.9, 0.0), N_(317.9, 14.0), N_(313.6, 14.0)], 'concrete', 0.07);
    surface(o, [N_(308.1, ON + 0.2), N_(313.5, ON + 0.2), N_(313.5, 16.0), N_(308.1, 16.0)], 'grass', 0.067); surface(o, [N_(318.0, ON + 0.2), N_(322.0, ON + 0.2), N_(322.0, 16.0), N_(318.0, 16.0)], 'grass', 0.067);
    tree('pollard', ...N_(320.4, 4.0), 3.6, 0.8, '#7d9a5a', 0.6); tree('broad', ...N_(310.5, 9.0), 7.5, 1.0, '#5a8a36', 0.58);
    // furgone bianco fermo sulla banchina, palo col trasformatore
    car(...N_(325.2, 1.65), Math.PI / 2 + Math.atan2(N_(326)[1] - N_(324)[1], 2), '#f2f2ee', 'minivan');
    conPole(...N_(327.6, 0.6), 9.2, true);
    // rete col telo ombreggiante verde e i cartelli di divieto generici; dietro la tettoia coi teli e le cianfrusaglie
    { const r0 = nSeg(322.1, 337.8, ON, ({ M, L, lx }) => { for (let x = 0; x <= L + 0.01; x += L / 7) kit.box('metal', '#5a6a5a', x - 0.03, x + 0.03, 0, 1.35, -0.03, 0.03); for (const yy of [0.05, 1.3]) kit.box('metal', '#5a6a5a', 0, L, yy - 0.012, yy + 0.012, -0.012, 0.012);
        kit.box('matte', '#2c4a32', 0.05, L - 0.05, 0.08, 1.25, -0.01, 0.0); for (let x = 0; x < L - 0.01; x += 2.6) { const w = Math.min(2.6, L - x); tp(M, x + w / 2, 0.665, 0.003, w, 1.17, tx.shadeNet); }
        for (const xx of [332.8, 333.6]) { const x = lx(xx); kit.box('matte', '#f4f4f0', x - 0.3, x + 0.3, 0.7, 1.2, 0.0, 0.012); tp(M, x, 0.95, 0.014, 0.58, 0.48, tx.noEntry); } });
      segCol(r0.A, r0.B, 0.05, 1.35); }
    // cortile incolto: cespugli, agavi, un albero rado davanti alla tettoia
    for (const [xx, off, h, w, c] of [[323.2, 2.2, 1.6, 1.4, '#5a8a3a'], [325.6, 1.9, 1.1, 1.0, '#6a8a4a'], [328.4, 2.4, 2.1, 1.6, '#4f7f30'], [331.0, 2.0, 1.3, 1.2, '#6a9a44'], [335.6, 2.3, 1.8, 1.5, '#557f36']]) bush(...N_(xx, off), h, w, c, 0.55);
    for (const xx of [326.6, 327.3]) bush(...N_(xx, 1.55), 0.9, 0.7, '#7a9a7a', 0.65);
    tree('broad', ...N_(324.5, 5.5), 6.0, 0.7, '#6a9a3e', 0.6);
    { const P0 = N_(330.0, 3.2), a = Math.atan2(N_(336)[1] - N_(330)[1], 6); kit.base = T(P0[0], P0[1], a);
      for (const [x, z] of [[0, 0], [5.0, 0], [0, -3.5], [5.0, -3.5]]) kit.box('matte', '#7a6a58', x - 0.06, x + 0.06, 0, 2.4, z - 0.06, z + 0.06);
      { const g = new THREE.BoxGeometry(5.6, 0.04, 4.2); g.rotateX(0.1); geo(kit, 'matte', g, '#a8483a', 2.5, 2.45, -1.75); } kit.box('matte', '#c8483a', 1.0, 3.2, 1.2, 2.45, 0.1, 0.12);
      for (const [x, z, w, h, c] of [[0.8, -1.0, 0.9, 0.8, '#8a6a4a'], [2.2, -2.2, 1.2, 0.6, '#5a5c5e'], [3.8, -1.4, 0.8, 1.1, '#9a9c9a'], [1.5, -2.8, 0.6, 0.5, '#c8a040']]) kit.box('matte', c, x - w / 2, x + w / 2, 0, h, z - 0.4, z + 0.4);
      I(kit); col.addPolygon(boxPolyRot(P0[0] + 2.5, -(P0[1] + 1.75), 2.6, 1.9, a), 2.4); }
    band(-1, 308.0, 337.9, 0, ON - 0.12, 'gravel', 0.064);
    surface(o, [N_(322.1, ON + 0.2), N_(337.7, ON + 0.2), N_(337.7, 9.0), N_(322.1, 9.0)], 'dirt', 0.066);
  }

  // ==================================================== B19: casa bianca a due piani col balcone a parapetto pieno (nord)
  {
    const F = frame([342.9, -478.6], Math.PI - 0.0579), L = 6.91, D = 9.31, H = HGT.B19, GS = '#2e5a3a';
    const R = F.R(0, L, -D, 0);
    extrude(kit, R, 0, H, 'plaster', '#f0eee8');
    const rf = roof(kit, R, H + 0.2 + 0.6 * 0.3, { ob: obF(F, 0, L, -D, 0), eave: 0.6, pitch: 0.3, col: '#9a5a44', fascia: '#4a4a48', fasciaH: 0.25, soffit: '#e8e6e0', gutter: '#4a4a48', wall: '#f0eee8' });
    fac(kit, R, 2, (t, Lf) => {
      const M = kit.base, hs = [], Op = opn(kit, hs);
      kit.box('matte', '#c8c4ba', ...span(t, 0, Lf), 0, 0.2, 0, 0.03);
      // piano terra (da est): finestra con gli scuri verdi, scorrevole a vetri, portafinestra, porta bianca
      Op.wd(t(1.0), 0.9, 0.8, 1.3, GS, false); tp(M, t(1.0), 1.55, 0.032, 0.7, 1.2, tx.curtain);
      { const x = t(2.7); Op.hole(x, 0.1, 1.8, 2.25); kit.box('dark', '#1d2226', x - 0.9, x + 0.9, 0.1, 2.35, 0.001, 0.004); kit.box('glass', '#3a4650', x - 0.85, x + 0.85, 0.15, 2.3, 0.004, 0.008); for (const xx of [x - 0.88, x, x + 0.88]) kit.box('matte', WHT, xx - 0.04, xx + 0.04, 0.1, 2.35, 0, 0.05); tp(M, x - 0.42, 1.2, 0.009, 0.8, 2.0, tx.curtain); }
      Op.wd(t(4.5), 0.12, 0.9, 2.2, GS, false, { sill: null }); sdoor(kit, t(6.1), 0.12, 0.9, 2.15, '#f2f0ea', { glazed: true, frame: '#e2e0da' }); Op.hole(t(6.1), 0.1, 0.9, 2.2);
      // balcone lungo col parapetto pieno bianco
      const y1 = 3.1; { const [a, b] = span(t, -0.05, Lf + 0.05); kit.box('matte', '#e8e6e0', a, b, y1 - 0.18, y1, 0, 1.3); kit.box('plaster', '#f2f0ea', a, b, y1, y1 + 1.0, 1.18, 1.3); for (const x of [a, b - 0.12]) kit.box('plaster', '#f2f0ea', x, x + 0.12, y1, y1 + 1.0, 0, 1.3); kit.box('matte', '#dcdad4', a, b, y1 + 1.0, y1 + 1.05, 1.15, 1.33); }
      for (const m of [1.3, 3.8]) Op.wd(t(m), y1 + 0.02, 0.85, 2.15, GS, false, { sill: null }); Op.wd(t(6.0), y1 + 0.85, 0.8, 1.2, GS, false);
      for (const m of [0.12, Lf - 0.12]) pipe(kit, t(m), 0.2, H, '#8a8c8e');
      cladG(M, 0, Lf, 0.2, H, tx.white19, hs);
    });
    fac(kit, R, 3, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.wd(t(Lf - 2.5), 0.9, 0.8, 1.3, GS, true); Op.wd(t(Lf - 2.5), 3.9, 0.8, 1.3, GS, false); cladG(kit.base, 0, Lf, 0.2, H, tx.white19, hs); });
    fac(kit, R, 1, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.wd(t(Lf - 2.0), 3.9, 0.8, 1.3, GS, false); Op.wd(t(3.0), 0.9, 0.8, 1.3, GS, true); cladG(kit.base, 0, Lf, 0.2, H, tx.white19, hs); });
    chimney(kit, ...F.p(0.9, -1.6), rf.e - 0.3, rf.top + 1.6, { col: '#a8583c', w: 0.6, d: 0.55, style: 'cotto', cap: '#8a4a32' }); antenna(kit, ...F.p(4.0, -4.5), rf.top - 0.2, 2.2);
    done('B19', [R]);
    // cortile in autobloccanti, auto argento, tavolo e sedie sotto il balcone, vasi
    surface(o, [N_(337.9, 1.2), N_(344.2, 1.2), [344.0, -478.5], [336.2, -478.0]], 'pavers', 0.07);
    car(...F.p(3.2, 3.8), Math.PI + F.ang, '#b8bcc0', 'sedan');
    { kit.base = F.M; kit.box('matte', '#3a7a3a', 4.6, 5.8, 0.72, 0.76, -1.6, -0.8); for (const [x, z] of [[4.7, -0.9], [5.7, -0.9], [4.7, -1.5], [5.7, -1.5]]) kit.box('metal', '#8a8c8e', x - 0.02, x + 0.02, 0, 0.72, z - 0.02, z + 0.02);
      for (const [x, z] of [[4.3, -1.2], [6.1, -1.2]]) { kit.box('matte', '#7a4a2a', x - 0.2, x + 0.2, 0.42, 0.46, z - 0.2, z + 0.2); kit.box('matte', '#7a4a2a', x - 0.2, x + 0.2, 0.46, 0.9, z + (x < 5 ? -0.22 : 0.18), z + (x < 5 ? -0.18 : 0.22)); }
      for (const x of [0.4, 1.0, 6.6]) { kit.box('matte', '#b5643c', x - 0.18, x + 0.18, 0, 0.35, -0.6, -0.25); hedgeBox(kit, x - 0.22, x + 0.22, 0.35, 0.75, -0.64, -0.2, 'box', { ends: [true, true] }); } I(kit); }
    // muretto bianco con la ringhiera grigia e lo scorrevole grigio a sbarre
    const ON = 1.0;
    { const r0 = nSeg(337.9, 344.2, ON, ({ L, lx }) => { kit.box('plaster', '#efede6', 0, L, 0, 0.5, -0.13, 0.13); kit.box('matte', '#dcdad4', -0.02, L + 0.02, 0.5, 0.55, -0.15, 0.15); const g0 = lx(339.3), g1 = lx(343.2);
        for (let x = 0.06; x < L; x += 0.12) { if (x > g0 && x < g1) continue; kit.box('metal', '#9a9c9e', x - 0.012, x + 0.012, 0.55, 1.3, -0.012, 0.012); } for (const yy of [0.6, 1.27]) for (const [a, b] of [[0, g0], [g1, L]]) kit.box('metal', '#9a9c9e', a, b, yy, yy + 0.03, -0.015, 0.015);
        for (let x = g0 + 0.06; x < g1; x += 0.12) kit.box('metal', '#8e9092', x - 0.012, x + 0.012, 0.06, 1.35, -0.012, 0.012); for (const yy of [0.06, 1.32]) kit.box('metal', '#8e9092', g0, g1, yy, yy + 0.04, -0.02, 0.02); kit.box('metal', '#6a6e72', g0 - 0.2, g1 + 0.2, 0, 0.04, -0.05, 0.05);
        for (const x of [0, L]) kit.box('plaster', '#efede6', x - 0.18, x + 0.18, 0, 1.45, -0.18, 0.18); });
      segCol(r0.A, r0.B, 0.15, 1.35); }
    // cancello scorrevole in legno con l'arco nero, pilastro con la cassetta, cancello grigio ad arco, recinzione nera
    { const r0 = nSeg(344.2, 346.5, ON, ({ L }) => { for (let x = 0.05; x < L - 0.04; x += 0.15) kit.box('matte', shade('#8a5a34', 0.9 + rnd() * 0.2), x, x + 0.14, 0.08, 1.45 + 0.25 * Math.sin(x / L * Math.PI), -0.03, 0.02);
        const g = new THREE.TorusGeometry(L / 2 / Math.sin(0.6), 0.03, 4, 16, 1.2); g.rotateZ(Math.PI / 2 - 0.6); geo(kit, 'metal', g, BLK, L / 2, 1.7 - L / 2 / Math.tan(0.6), 0.04);
        for (const x of [0.03, L - 0.03]) kit.box('metal', BLK, x - 0.03, x + 0.03, 0.05, 1.5, 0.0, 0.06); kit.box('metal', BLK, 0, L, 0.06, 0.12, 0, 0.06); kit.box('metal', '#6a6e72', -0.3, L + 0.3, 0, 0.04, -0.05, 0.05); });
      segCol(r0.A, r0.B, 0.06, 1.6); }
    { const [x, y] = N_(346.85, ON); kit.base = T(x, y, 0.08); kit.box('plaster', '#efede6', -0.32, 0.32, 0, 1.6, -0.22, 0.22); kit.box('matte', '#d8d6d0', -0.36, 0.36, 1.6, 1.66, -0.26, 0.26); kit.base = new THREE.Matrix4().makeRotationY(0.08).setPosition(x, 0, -y).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.22)); mailbox(kit, 0, 0.95, '#3a3c3e'); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.32, 0.22, 0.08), 1.6); }
    { const r0 = nSeg(347.2, 349.3, ON, ({ L }) => { for (let x = 0.06; x < L - 0.03; x += 0.11) kit.box('metal', '#7a7e82', x - 0.012, x + 0.012, 0.06, 1.35 + 0.3 * Math.sin(x / L * Math.PI), -0.012, 0.012);
        for (const yy of [0.08, 0.7]) kit.box('metal', '#7a7e82', 0, L, yy, yy + 0.035, -0.015, 0.015); const g = new THREE.TorusGeometry(L / 2 / Math.sin(0.6), 0.025, 4, 16, 1.2); g.rotateZ(Math.PI / 2 - 0.6); geo(kit, 'metal', g, '#7a7e82', L / 2, 1.65 - L / 2 / Math.tan(0.6), 0);
        for (const x of [-0.18, L + 0.18]) kit.box('plaster', '#efede6', x - 0.18, x + 0.18, 0, 1.5, -0.18, 0.18); });
      segCol(r0.A, r0.B, 0.08, 1.5); }
    { const r0 = nSeg(349.5, 356.5, ON, ({ M, L, lx }) => { kit.box('matte', '#c8c2b4', 0, L, 0, 0.55, -0.13, 0.13); kit.box('matte', '#b8b2a4', -0.02, L + 0.02, 0.55, 0.6, -0.15, 0.15);
        for (let x = 0.06; x < L; x += 0.12) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.6, 1.5, -0.01, 0.01); for (const yy of [0.68, 1.45]) kit.box('metal', BLK, 0, L, yy, yy + 0.03, -0.015, 0.015); for (let x = 0; x <= L; x += L / 3) kit.box('matte', '#c8c2b4', x - 0.16, x + 0.16, 0, 1.55, -0.16, 0.16);
        for (const xx of [351.6, 353.2]) { const x = lx(xx); kit.box('matte', '#f2c81a', x - 0.38, x + 0.38, 0.85, 1.35, 0.02, 0.035); tp(M, x, 1.1, 0.037, 0.74, 0.46, tx.constr); } });
      segCol(r0.A, r0.B, 0.15, 1.5); }
    surface(o, [N_(344.2, 0.0), N_(349.3, 0.0), [349.3, -474.0], [344.4, -474.0]], 'gravel', 0.068);
    surface(o, [N_(349.5, ON + 0.2), N_(356.5, ON + 0.2), [356.5, -472.0], [349.5, -473.0]], 'gravel', 0.067);
    band(-1, 337.9, 356.6, 0, ON - 0.12, 'gravel', 0.064);
    conPole(...N_(357.0, 1.75), 9.0); // dietro il guardrail
  }

  // ==================================================== B20: ripostiglio grigio nel cortile
  {
    const F = frame([350.1, -479.1], Math.PI - 0.0907), L = 3.31, D = 4.8, R = F.R(0, L, -D, 0), H = HGT.B20;
    extrude(kit, R, 0, H, 'plaster', '#d9d3c6');
    roof(kit, R, H + 0.15 + 0.3 * 0.25, { ob: obF(F, 0, L, -D, 0, true), gable: true, eave: 0.3, pitch: 0.25, col: '#7a5a42', fascia: '#6a5a4a', gutter: '#6a6e70', wall: '#d9d3c6' });
    fac(kit, R, 2, (t, Lf) => { const hs = [], Op = opn(kit, hs); Op.hole(t(1.4), 0, 1.4, 2.1); kit.box('dark', '#1a1816', t(1.4) - 0.7, t(1.4) + 0.7, 0, 2.1, 0.001, 0.004); kit.box('matte', '#8a7a68', t(1.4) - 0.75, t(1.4) + 0.75, 2.1, 2.2, 0, 0.06);
      Op.plain(t(2.8), 1.4, 0.45, 0.45, { frame: '#8a8478', mull: 0 }); cladG(kit.base, 0, Lf, 0, H, ow('21', 0, Lf, H, hs), hs, 0.012, Lf - (0), H); });
    done('B20', [R]);
  }

  // ==================================================== est: cancello col telo verde dietro il guardrail, recinzione, contatore, cedro
  {
    const OG = 2.0;
    { const r0 = nSeg(357.6, 362.9, OG, ({ M, L }) => { for (const [a, b] of [[0.08, L / 2], [L / 2, L - 0.08]]) { for (const x of [a + 0.03, b - 0.03]) kit.box('metal', '#8a9094', x - 0.03, x + 0.03, 0.05, 1.8, -0.03, 0.03); for (const yy of [0.08, 1.76]) kit.box('metal', '#8a9094', a, b, yy - 0.02, yy + 0.02, -0.02, 0.02);
          kit.box('matte', '#3e6a3a', a + 0.05, b - 0.05, 0.12, 1.72, -0.012, 0.0); tp(M, (a + b) / 2, 0.92, 0.002, b - a - 0.1, 1.6, tx.greenScreen); } for (const x of [0, L]) kit.box('metal', '#6a6e72', x - 0.06, x + 0.06, 0, 2.0, -0.06, 0.06); });
      segCol(r0.A, r0.B, 0.06, 1.9); }
    { const r0 = nSeg(363.0, 368.5, OG, ({ L }) => { kit.box('matte', '#c8c2b4', 0, L, 0, 0.6, -0.13, 0.13); for (let x = 0.06; x < L; x += 0.12) kit.box('metal', BLK, x - 0.01, x + 0.01, 0.6, 1.4, -0.01, 0.01); for (const yy of [0.66, 1.37]) kit.box('metal', BLK, 0, L, yy, yy + 0.03, -0.015, 0.015); });
      segCol(r0.A, r0.B, 0.14, 1.4); }
    hedgeLine(kit, col, N_(363.0, OG + 0.1), N_(368.5, OG + 0.1), 2.2, 1.2, 'laurel', 0.15);
    { const [x, y] = N_(368.95, OG); kit.base = T(x, y, 0.085); kit.box('matte', '#c8c8c4', -0.4, 0.4, 0, 1.6, -0.25, 0.25); I(kit); tp(T(x, y, 0.085), 0, 0.8, 0.255, 0.7, 1.4, tx.meterCab); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.25, 0.085), 1.6); }
    band(-1, 356.6, 372.4, 0, OG - 0.15, 'gravel', 0.064);
    surface(o, [N_(357.6, 0), N_(362.9, 0), N_(362.9, 12.0), N_(357.6, 12.0)], 'gravel', 0.068);
    tree('cedar', 378.8, roadN(378.8) + 4.8, 13.5, 1.1, '#3a5a3a', 0.45);
    slimLamp(...N_(363.4, 2.0), 1);
  }
}
