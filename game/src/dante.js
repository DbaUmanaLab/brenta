// Negozi su Piazza del Sagrato e su via Dante (lato est) fino al passaggio a livello.
// Rilievo: pianta OSM + Street View (aprile 2025), usato solo come riferimento.
// - casa d'angolo (Sagrato × via Dante): vecchia casa beige col timpano su via Dante, scuri rossi, finestrelle del sottotetto;
//   alimentari d'angolo con la cornice bianca, profumeria con la tenda crema, negozio sfitto, poi la casa grigia coi garage
// - via Dante: casa a due piani coi garage bordeaux e i balconcini, passaggio coperto, studio con le tende grigie a cappottina
// - palazzina a tre piani coi garage marroni e i balconi con la ringhiera a ricci, piano terra giallo
// - muro giallo col cancello marrone e il giardino con l'acero rosso
// - negozio di elettronica: portico su pilastri quadrati, pavimento a scacchi, fascia arancione, verande vetrate al primo piano
// Nessun nome reale: insegne con scritte generiche.
import * as THREE from 'three';
import { DETAILED, SPEC_H, hipRoof, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { addRaised } from './underpass.js';
import { surface } from './casekit.js';

export const CORNER = 367675796, ROW = 367670314, BAL = 367674213, TECNO = 367675925;
export const NIC = 367675201, NIC_W = 367670682; // Centro Padre Nicolini (corpo principale e ala ovest)
// lato ovest: complesso rosa di civici.js (CX); qui solo il fronte su via Dante, che palazzo() salta (skipEdge)
export const danteWestEdge = (e) => e.N[0] > 0.85 && e.mid[0] > -66 && e.mid[1] > 30 && e.mid[1] < 82;
const CX_C = 367675894;
const HEIGHTS = { [CORNER]: 10.6, [ROW]: 7.8, [BAL]: 10.6, [TECNO]: 8.8, [NIC]: 13.0, [NIC_W]: 10.3 };
for (const [id, h] of Object.entries(HEIGHTS)) { DETAILED.add(+id); SPEC_H.set(+id, h); }

// terna di una facciata: origine O, x lungo U, z verso N (a destra di U, cioè fuori); dati: x est, y nord
function frame(O, U) {
  const N = [U[1], -U[0]], TH = Math.atan2(U[1], U[0]);
  const D = (x, z) => [O[0] + x * U[0] + z * N[0], O[1] + x * U[1] + z * N[1]];
  const M = (x = 0, z = 0, rot = 0) => new THREE.Matrix4().makeRotationY(TH).setPosition(O[0], 0, -O[1])
    .multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeRotationY(rot));
  const W = (pts) => pts.map(([x, z]) => { const d = D(x, z); return [d[0], -d[1]]; });
  const toF = (x, y) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * N[0] + (y - O[1]) * N[1]];
  return { D, M, W, toF };
}
const unit = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; };

// ---------------------------------------------------------------- texture
function textures(canvasTex) {
  const r = mulberry(7796);
  const goods = (g, x0, y0, w, h, rows, bright) => { // scaffali pieni di prodotti
    const rh = h / rows;
    for (let k = 0; k < rows; k++) {
      const y = y0 + k * rh; g.fillStyle = bright ? '#e9e6df' : '#6b625a'; g.fillRect(x0, y + rh - 5, w, 5);
      for (let x = x0 + 2; x < x0 + w - 6;) {
        const kind = r(), bw = kind < 0.3 ? 9 + r() * 6 : 12 + r() * 16, bh = rh * (kind < 0.3 ? 0.35 + r() * 0.15 : 0.4 + r() * 0.35), yb = y + rh - 5;
        const c = `hsl(${[0, 10, 30, 45, 50, 120, 200, 350][Math.floor(r() * 8)]},${25 + r() * 35}%,${bright ? 55 + r() * 25 : 38 + r() * 25}%)`; g.fillStyle = c;
        if (kind < 0.3) { g.fillRect(x, yb - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, yb - bh * 0.7, bw, bh * 0.3); } // barattoli con l'etichetta
        else if (kind < 0.45) { g.fillRect(x + bw * 0.3, yb - bh * 1.3, bw * 0.4, bh * 0.4); g.fillRect(x, yb - bh, bw, bh); } // bottiglie
        else { g.fillRect(x, yb - bh, bw, bh); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + 2, yb - bh + 3, bw - 4, 3); } // pacchi
        x += bw + 1 + r() * 2;
      }
    }
  };
  const alim = canvasTex(512, 384, (g, w, h) => { // vetrina dell'alimentari: scritta bianca in alto, scaffali, pacchi
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#3a3430'); bg.addColorStop(1, '#25211e'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    goods(g, 10, 70, 300, 290, 5, false);
    g.fillStyle = '#d8d2c6'; g.fillRect(320, 150, 180, 220); goods(g, 326, 160, 168, 200, 4, true);
    g.fillStyle = '#c03a2e'; g.fillRect(150, 250, 110, 70); g.fillStyle = '#f2e6c8'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('OFFERTA', 205, 292);
    g.fillStyle = '#f6f4ee'; g.font = 'bold 54px Arial'; g.fillText('ALIMENTARI', w / 2, 52);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(0, h); g.lineTo(140, 0); g.lineTo(220, 0); g.lineTo(80, h); g.fill(); // riflesso
  });
  const alimDoor = canvasTex(128, 320, (g, w, h) => { // porta a vetri: scaffali in fondo, orari
    g.fillStyle = '#2b2622'; g.fillRect(0, 0, w, h); goods(g, 8, 30, 112, 250, 5, false);
    g.fillStyle = '#f4f2ea'; g.fillRect(34, 120, 60, 44); g.fillStyle = '#333'; for (let y = 128; y < 160; y += 6) g.fillRect(40, y, 48, 2);
  });
  const prof = canvasTex(256, 256, (g, w, h) => { // vetrina della profumeria: mensole di vetro con flaconi e scatole
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#efe4e6'); bg.addColorStop(1, '#c9b8bb'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      const y = 50 + k * 55; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(8, y, w - 16, 4);
      for (let x = 14; x < w - 20;) { const bw = 8 + r() * 14, bh = 18 + r() * 28; g.fillStyle = `hsl(${r() * 360},${30 + r() * 50}%,${40 + r() * 40}%)`;
        if (r() < 0.5) g.fillRect(x, y - bh, bw, bh); else { g.fillRect(x + bw * 0.3, y - bh, bw * 0.4, bh * 0.25); g.fillRect(x, y - bh * 0.75, bw, bh * 0.75); } x += bw + 3 + r() * 6; }
    }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w, 30);
  });
  const profVal = canvasTex(512, 64, (g, w, h) => { // mantovana della tenda con la scritta
    g.fillStyle = '#efe9da'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d1bd'; for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, h, 15, Math.PI, 0); g.fill(); }
    g.fillStyle = '#4a4a4a'; g.font = '30px Arial'; g.textAlign = 'center'; g.fillText('P R O F U M E R I A', w / 2, 36);
  });
  const empty = canvasTex(256, 192, (g, w, h) => { // negozio sfitto: vetro con riflessi, fascia satinata, cartello
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#76828a'); bg.addColorStop(0.5, '#4f5a61'); bg.addColorStop(1, '#6a757c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(30, 0); g.lineTo(90, 0); g.lineTo(40, h); g.lineTo(-20, h); g.fill();
    g.fillStyle = 'rgba(230,232,230,0.85)'; g.fillRect(0, h * 0.62, w, h * 0.38);
    g.fillStyle = '#f7f4e8'; g.fillRect(150, 50, 70, 46); g.fillStyle = '#b8282a'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText('AFFITTASI', 185, 70); g.fillStyle = '#444'; g.font = '9px Arial'; g.fillText('tel. 3xx xxxxxxx', 185, 86);
  });
  const glassD = canvasTex(128, 128, (g, w, h) => { // vetro scuro con riflesso
    const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#5c676e'); bg.addColorStop(1, '#2e3539'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(60, 0); g.lineTo(20, h); g.lineTo(-20, h); g.fill();
  });
  const grille = canvasTex(128, 256, (g, w, h) => { // portoncino a vetri con l'inferriata in ferro bronzato a rombi
    g.fillStyle = '#2c3135'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(10, 0, 30, h);
    g.strokeStyle = '#b08a3e'; g.lineWidth = 4;
    for (let k = -6; k < 12; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + h * 0.5, h); g.stroke(); g.beginPath(); g.moveTo(k * 32 + h * 0.5, 0); g.lineTo(k * 32, h); g.stroke(); }
    g.lineWidth = 3; for (let y = 40; y < h; y += 64) { g.beginPath(); g.arc(w / 2, y, 12, 0, 7); g.stroke(); }
    g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  });
  const tecnoIn = canvasTex(1024, 256, (g, w, h) => { // interno del negozio di elettronica
    g.fillStyle = '#e9e7e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6d2ca'; g.fillRect(0, 190, w, 66);
    for (let x = 30; x < w; x += 170) { g.fillStyle = '#c8c5be'; g.fillRect(x, 40, 120, 6); g.fillRect(x, 100, 120, 6); for (let k = 0; k < 5; k++) { g.fillStyle = `hsl(${r() * 360},40%,${35 + r() * 30}%)`; g.fillRect(x + 4 + k * 23, 18, 18, 22); g.fillRect(x + 4 + k * 23, 78, 18, 22); } }
    for (let x = 60; x < w; x += 140) { g.fillStyle = '#f7f7f5'; g.fillRect(x, 150, 70, 90); g.strokeStyle = '#b9bcc0'; g.lineWidth = 3; g.beginPath(); g.arc(x + 35, 200, 22, 0, 7); g.stroke(); g.fillStyle = '#8a9096'; g.fillRect(x + 6, 156, 30, 6); }
    for (const x of [120, 520, 860]) { g.fillStyle = '#1c1e20'; g.fillRect(x, 60, 110, 64); g.fillStyle = '#3a6a9a'; g.fillRect(x + 5, 65, 100, 54); }
    for (const x of [300, 700]) { g.fillStyle = '#e8602a'; g.fillRect(x, 20, 80, 110); g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('PROMO', x + 40, 80); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; for (let x = 0; x < w; x += 260) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 70, 0); g.lineTo(x + 110, 0); g.lineTo(x + 40, h); g.fill(); }
  });
  const band = canvasTex(1024, 48, (g, w, h) => { // fascia arancione sopra le vetrine
    g.fillStyle = '#e4612c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 22px Arial'; g.textAlign = 'center';
    g.fillText('VENDITA  •  ASSISTENZA  •  ELETTRODOMESTICI  •  TV  •  TELEFONIA', w * 0.36, 32); g.font = 'bold 30px Arial'; g.fillText('ENTRATA', w * 0.82, 35);
  });
  const tecno = canvasTex(512, 128, (g, w, h) => { // insegna bianca del negozio di elettronica
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9ccd0'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#e4612c'; g.fillRect(18, 22, 70, 60); g.fillStyle = '#222'; g.beginPath(); g.arc(53, 52, 20, 0, 7); g.fill(); g.fillStyle = '#e4612c'; g.beginPath(); g.arc(53, 52, 10, 0, 7); g.fill();
    g.fillStyle = '#2a4fa0'; g.font = 'bold 52px Arial'; g.textAlign = 'left'; g.fillText('ELETTRONICA', 104, 66);
    g.fillStyle = '#e4612c'; g.font = 'bold 20px Arial'; g.fillText('VENDITA E RIPARAZIONE', 108, 94); g.fillStyle = '#333'; g.font = '15px Arial'; g.fillText('elettrodomestici · tv · telefonia · antenne', 108, 114);
  });
  const dent = canvasTex(256, 96, (g, w, h) => { // targa dello studio dentistico
    g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a5a9a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(20, 24); g.bezierCurveTo(10, 30, 16, 70, 26, 76); g.lineTo(34, 54); g.lineTo(42, 76); g.bezierCurveTo(52, 70, 58, 30, 48, 24); g.bezierCurveTo(40, 20, 34, 28, 34, 28); g.bezierCurveTo(34, 28, 28, 20, 20, 24); g.stroke();
    g.fillStyle = '#2a3a6a'; g.font = 'bold 19px Arial'; g.textAlign = 'left'; g.fillText('STUDIO DENTISTICO', 72, 44); g.font = '13px Arial'; g.fillText('su appuntamento', 72, 66);
  });
  const checker = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f2f1ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e1f20'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); }, true);
  const hazard = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0262a'; for (let x = -32; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } });
  const plate = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#c9a85a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2e1a'; g.font = 'bold 14px Georgia'; g.textAlign = 'center'; g.fillText('STUDIO', w / 2, 28); g.font = '11px Georgia'; g.fillText('consulenze', w / 2, 46); });
  const darkGlass = (g, w, h) => { const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#4a565e'); bg.addColorStop(1, '#262d32'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.1)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.45, 0); g.lineTo(w * 0.2, h); g.lineTo(-w * 0.1, h); g.fill(); };
  const est1 = canvasTex(128, 192, (g, w, h) => { darkGlass(g, w, h); g.fillStyle = 'rgba(240,240,236,0.9)'; g.textAlign = 'center'; g.font = 'italic 17px Georgia'; g.fillText('Centro estetico', w / 2, 96); });
  const est2 = canvasTex(128, 192, (g, w, h) => { darkGlass(g, w, h); g.strokeStyle = 'rgba(240,240,236,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 100); g.quadraticCurveTo(40, 70, 52, 92); g.quadraticCurveTo(60, 60, 70, 86); g.stroke(); g.fillStyle = 'rgba(240,240,236,0.9)'; g.textAlign = 'center'; g.font = 'bold 19px Georgia'; g.fillText('BENESSERE', w / 2 + 6, 98); g.font = '10px Arial'; g.fillText('estetica · massaggi', w / 2, 114); });
  const stripes = canvasTex(128, 256, (g, w, h) => { darkGlass(g, w, h); g.fillStyle = 'rgba(220,220,214,0.55)'; g.fillRect(0, 0, w, 70); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? 'rgba(245,245,240,0.85)' : 'rgba(196,60,64,0.85)'; g.fillRect(0, 96 + k * 9, w, 6); } for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(245,245,240,0.75)'; g.fillRect(0, 170 + k * 10, w, 4); } });
  const logoN = canvasTex(64, 192, (g, w, h) => { darkGlass(g, w, h); g.fillStyle = 'rgba(245,245,240,0.9)'; g.textAlign = 'center'; g.font = 'italic bold 13px Georgia'; g.fillText('Yv', w / 2, 100); g.font = '8px Arial'; g.fillText('parrucchiera', w / 2, 112); });
  const vacant = canvasTex(256, 192, (g, w, h) => { const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#77858c'); bg.addColorStop(1, '#3f4a50'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(110, 0); g.lineTo(50, h); g.lineTo(-20, h); g.fill();
    g.fillStyle = '#f4f2ea'; g.fillRect(150, 112, 80, 52); g.fillStyle = '#2a6a8a'; g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.fillText('VENDESI', 190, 132); g.fillStyle = '#c0302a'; g.fillText('AFFITTASI', 190, 147); g.fillStyle = '#444'; g.font = '8px Arial'; g.fillText('tel. 3xx xxxxxxx', 190, 158); });
  const bamboo = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#c9b25e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(${120 + r() * 40},${100 + r() * 30},40,0.5)`; g.fillRect(x, 0, 1, h); } g.fillStyle = 'rgba(90,70,30,0.6)'; for (const y of [20, 64, 108]) g.fillRect(0, y, w, 2); });
  const vetro = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e6aa8a'; g.fillRect(0, 0, w, h); for (const [x, y] of [[4, 4], [34, 4], [4, 34], [34, 34]]) { const gg = g.createLinearGradient(x, y, x + 26, y + 26); gg.addColorStop(0, '#9ab0b8'); gg.addColorStop(1, '#5d6e76'); g.fillStyle = gg; g.fillRect(x, y, 26, 26); } });
  const checkR = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#efe6dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#a8423a'; g.beginPath(); g.moveTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.lineTo(0, 32); g.fill(); }, true);
  const pennant = canvasTex(64, 96, (g, w, h) => { // stendardo rosso: goccia bianca e scritta verticale generica
    g.fillStyle = '#c8262c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f4ee';
    g.beginPath(); g.moveTo(w / 2, 6); g.quadraticCurveTo(w / 2 + 11, 22, w / 2, 28); g.quadraticCurveTo(w / 2 - 11, 22, w / 2, 6); g.fill();
    g.font = 'bold 15px Arial'; g.textAlign = 'center'; ['D', 'O', 'N', 'A'].forEach((c, k) => g.fillText(c, w / 2, 45 + k * 14));
  });
  const barIn = canvasTex(512, 256, (g, w, h) => { // fondo del passaggio: vetrata del bar con i tavolini
    g.fillStyle = '#3a3330'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9dccb'; g.fillRect(0, 150, w, 106);
    for (const x of [70, 200, 330, 450]) { g.fillStyle = '#2a2624'; g.fillRect(x - 3, 150, 6, 70); g.fillRect(x - 26, 146, 52, 6); for (const dx of [-30, 30]) { g.fillRect(x + dx - 2, 170, 4, 60); g.fillRect(x + dx - 12, 168, 24, 4); } }
    g.fillStyle = '#d9a64a'; for (let x = 20; x < w; x += 70) { g.beginPath(); g.arc(x, 40, 9, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, w, 20); g.fillStyle = '#efe6d8'; g.font = 'italic 26px Georgia'; g.textAlign = 'center'; g.fillText('caffetteria', w / 2, 100);
  });
  return { alim, alimDoor, prof, profVal, empty, glassD, grille, tecnoIn, band, tecno, dent, checker, hazard, plate, est1, est2, stripes, logoN, vacant, bamboo, vetro, checkR, barIn, pennant };
}

// ---------------------------------------------------------------- costruzione
export function buildDante({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const tx = textures(canvasTex), r = mulberry(7797);
  const I0 = () => { kit.base = new THREE.Matrix4(); };
  const VERT = new THREE.Matrix4().makeRotationX(-Math.PI / 2); // prisma della pianta (dati) estruso in altezza

  // volumi: pianta (in una terna) estrusa in altezza; le facciate hanno una pelle di 0.3 m coi fori (le aperture restano incassate)
  const bodyF = (F, pts, y0, y1, color) => { kit.base = VERT; kit.prism('plaster', color, pts.map(([x, z]) => F.D(x, z)), y0, y1); I0(); };
  let HOLES = [];
  const hole = (a, b, y0, y1) => HOLES.push([a, b, y0, y1]);
  // fascia di muro x0..x1, y0..y1 (spessore z0..z1) bucata dalle aperture: i fori interni sono buchi della forma,
  // quelli che la attraversano la spezzano in tratti
  const band = (M, x0, x1, y0, y1, color, z0 = -0.3, z1 = 0, mat = 'plaster') => {
    const inside = [], cuts = [];
    for (const h of HOLES) {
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
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
      kit.base = M; kit.add(mat, g, color);
    }
  };
  // collisione: tolgo il poligono della pianta e metto i miei (portici e passaggi percorribili)
  const recollide = (bd, polys, h) => {
    const c = bd.collider; if (!c) return;
    for (const cell of col.cells.values()) { cell.edges = cell.edges.filter((e) => e.poly !== c); cell.polys.delete(c); }
    c.pts = []; c.minX = c.minZ = Infinity; c.maxX = c.maxZ = -Infinity;
    for (const p of polys) col.addPolygon(p, h, bd);
  };
  // lastre a terra nella terna M (rettangolo x0..x1, z0..z1 a quota y)
  const pave = (F, x0, x1, z0, z1, y = 0.05, color = '#8f877c', mat = 'pavers') => {
    const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => F.D(x, z));
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(x, yy))));
    const uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.6, pos.getY(i) / 1.6);
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0); I0(); kit.add(mat, g, color);
  };
  const floorTex = (M, x0, x1, z0, z1, y, map, tile) => { // pavimento con texture ripetuta (scacchi del portico)
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tile, uv.getY(i) * (z1 - z0) / tile);
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.05 }));
    m.matrixAutoUpdate = false; m.matrix.copy(M); m.receiveShadow = true; scene.add(m);
  };
  const lineCol = (A, Bp, t, h) => { const L = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, nx = ((Bp[1] - A[1]) / L) * t, ny = (-(Bp[0] - A[0]) / L) * t;
    col.addPolygon([[A[0] + nx, -(A[1] + ny)], [Bp[0] + nx, -(Bp[1] + ny)], [Bp[0] - nx, -(Bp[1] - ny)], [A[0] - nx, -(A[1] - ny)]], h); };

  // ---------------------------------------- serramenti (terna della facciata: x lungo il muro, z fuori, muro in z = 0)
  const surround = (a, b, y0, y1, c = '#ece8de', t = 0.12, d = 0.05) => { // cornice di pietra/intonaco attorno a un'apertura
    kit.box('matte', c, a - t, a, y0, y1 + t, 0, d); kit.box('matte', c, b, b + t, y0, y1 + t, 0, d); kit.box('matte', c, a - t, b + t, y1, y1 + t, 0, d);
  };
  const sill = (a, b, y, c = '#e4e0d6') => kit.box('matte', c, a - 0.08, b + 0.08, y - 0.06, y, 0, 0.12);
  // finestra con gli scuri chiusi (persiane di legno), eventualmente socchiusi
  const scuri = (xc, y0, y1, w, c, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2; hole(a, b, y0, y1);
    kit.box('glass', '#3f4950', a, b, y0, y1, -0.08, -0.06);
    kit.box('slats', c, a + 0.02, xc - 0.01, y0 + 0.02, y1 - 0.02, 0.0, 0.05); kit.box('slats', c, xc + 0.01, b - 0.02, y0 + 0.02, y1 - 0.02, 0.0, 0.05);
    for (const y of [y0 + 0.25, y1 - 0.25]) for (const x of [a + 0.06, b - 0.2]) kit.box('metal', '#2a2a2a', x, x + 0.14, y - 0.015, y + 0.015, 0.05, 0.065); // cardini
    if (o.frame !== false) surround(a, b, y0, y1, o.frame ?? '#e6e1d4', 0.1);
    sill(a, b, y0, o.sillc);
  };
  // finestra a vetri con telaio (n ante), avvolgibile (roll = quota abbassata, 0..1), tenda interna
  const win = (xc, y0, y1, w, o = {}) => {
    const a = xc - w / 2, b = xc + w / 2, fc = o.frame ?? '#f0eee8', t = 0.06; hole(a, b, y0, y1);
    kit.box('glass', o.glass ?? '#4e5a62', a, b, y0, y1, -0.1, -0.08);
    if (o.curtain) kit.box('matte', o.curtain, a + 0.05, b - 0.05, y0 + 0.05, y1 - 0.05, -0.12, -0.11);
    for (const x of [a, b]) kit.box('matte', fc, x - t / 2, x + t / 2, y0, y1, -0.1, -0.04);
    kit.box('matte', fc, a, b, y1 - t, y1, -0.1, -0.04); kit.box('matte', fc, a, b, y0, y0 + t, -0.1, -0.04);
    for (let k = 1; k < (o.n ?? 2); k++) { const x = a + (w * k) / (o.n ?? 2); kit.box('matte', fc, x - 0.03, x + 0.03, y0, y1, -0.1, -0.05); }
    if (o.roll) kit.box('slats', o.rollc ?? '#7a2a2e', a + 0.01, b - 0.01, y1 - (y1 - y0) * o.roll, y1 - 0.01, -0.05, -0.03);
    if (o.surround) surround(a, b, y0, y1, o.surround, 0.1);
    if (o.sill !== false && y0 > 0.4) sill(a, b, y0, o.sillc);
  };
  const roller = (a, b, y1, c, o = {}) => { // serranda/basculante del garage, avvolgibile a doghe
    hole(a, b, 0, y1);
    kit.box('slats', c, a, b, 0.02, y1, -0.1, -0.07);
    if (o.split) kit.box('matte', o.splitc ?? '#5a1c20', (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 0.02, y1, -0.07, -0.05);
    kit.box('matte', o.frame ?? '#d6d0c4', a - 0.1, a, 0, y1 + 0.1, 0, 0.04); kit.box('matte', o.frame ?? '#d6d0c4', b, b + 0.1, 0, y1 + 0.1, 0, 0.04); kit.box('matte', o.frame ?? '#d6d0c4', a - 0.1, b + 0.1, y1, y1 + 0.1, 0, 0.04);
    kit.box('metal', '#3a3a3a', (a + b) / 2 - 0.08, (a + b) / 2 + 0.08, 0.35, 0.39, -0.07, -0.04); // maniglia
  };
  const pipe = (x, y1, c = '#7c5a3e', z = 0.1) => { const g = new THREE.CylinderGeometry(0.045, 0.045, y1, 8); g.translate(x, y1 / 2, z); kit.add('metal', g, c); };
  const cable = (x0, x1, y) => kit.box('dark', '#1f1f1f', x0, x1, y - 0.012, y + 0.012, 0.03, 0.055);
  const mailbox = (x, y) => { kit.box('metal', '#9a9a96', x - 0.18, x + 0.18, y, y + 0.32, 0, 0.12); kit.box('dark', '#2a2a2a', x - 0.12, x + 0.12, y + 0.24, y + 0.26, 0.12, 0.125); };
  const meter = (x, y0, w, h, c = '#a8a49a') => { kit.box('matte', c, x - w / 2, x + w / 2, y0, y0 + h, 0, 0.04); kit.box('dark', '#3c3c3a', x - 0.02, x + 0.02, y0 + h * 0.5, y0 + h * 0.6, 0.04, 0.05); };
  const lampW = (x, y) => { kit.box('metal', '#2c2c2c', x - 0.07, x + 0.07, y, y + 0.22, 0, 0.12); const g = new THREE.SphereGeometry(0.09, 10, 8); g.translate(x, y + 0.06, 0.16); kit.add('matte', g, '#f2efe2'); };
  const railing = (x0, x1, y0, h, z, c = '#2b2a28', o = {}) => { // ringhiera lungo x a quota y0, profondità z
    kit.box('metal', c, x0, x1, y0 + h - 0.05, y0 + h, z - 0.03, z + 0.03); kit.box('metal', c, x0, x1, y0 + 0.08, y0 + 0.11, z - 0.02, z + 0.02);
    for (let x = x0 + 0.06; x < x1 - 0.03; x += o.step ?? 0.11) kit.box('metal', c, x - 0.011, x + 0.011, y0, y0 + h, z - 0.011, z + 0.011);
    if (o.rings) for (let x = x0 + 0.45; x < x1 - 0.3; x += 0.9) { const g = new THREE.TorusGeometry(0.15, 0.016, 5, 16); g.translate(x, y0 + h * 0.55, z); kit.add('metal', g, c); const s = new THREE.TorusGeometry(0.07, 0.014, 5, 12); s.translate(x, y0 + h * 0.55, z); kit.add('metal', s, c); }
  };
  const railingZ = (x, z0, z1, y0, h, c = '#2b2a28', o = {}) => { // ringhiera lungo z
    kit.box('metal', c, x - 0.03, x + 0.03, y0 + h - 0.05, y0 + h, z0, z1); kit.box('metal', c, x - 0.02, x + 0.02, y0 + 0.08, y0 + 0.11, z0, z1);
    for (let z = z0 + 0.06; z < z1 - 0.03; z += o.step ?? 0.11) kit.box('metal', c, x - 0.011, x + 0.011, y0, y0 + h, z - 0.011, z + 0.011);
    if (o.rings) for (let z = z0 + 0.45; z < z1 - 0.3; z += 0.9) { const g = new THREE.TorusGeometry(0.15, 0.016, 5, 16); g.rotateY(Math.PI / 2); g.translate(x, y0 + h * 0.55, z); kit.add('metal', g, c); }
  };
  const ac = (x, y, z = 0) => { kit.box('matte', '#e3e3de', x - 0.4, x + 0.4, y, y + 0.55, z, z + 0.28); const g = new THREE.CylinderGeometry(0.19, 0.19, 0.02, 14); g.rotateX(Math.PI / 2); g.translate(x + 0.08, y + 0.28, z + 0.29); kit.add('dark', g, '#55585a'); };
  const tp = (F, x, y, z, w, h, map, o) => texPlane(scene, { M: F }, x, y, z, w, h, map, o || {});

  // ======================================================== casa d'angolo: Sagrato (nord) e via Dante (ovest)
  const bdC = B.get(CORNER);
  if (bdC) {
    const C = frame([-23.4, -22.3], unit([-23.4, -22.3], [-51.3, -25.7])); // x da est (0) a ovest (28.11), z verso nord
    const Cw = frame([-51.3, -25.7], unit([-51.3, -25.7], [-50, -34.4])); // facciata su via Dante, x da nord a sud
    const BEIGE = '#e9dfc8', GREY = '#b8b3a8', GREYLO = '#a7a196', RED = '#7a2329', BROWN = '#6a4a34', H = 8.7, XG = 11.0, LC = 28.11;
    bodyF(C, [[0.28, -11.35], [20.5, -10.3], [20.7, -8.66], [27.57, -8.79], [27.81, -0.3], [0, -0.3]], 0, H, BEIGE);
    const I = () => { kit.base = C.M(); };
    I(); kit.box('matte', '#d8ccb2', XG, LC, 3.78, 3.9, 0, 0.05); // cornicetta sopra le vetrine
    // tetto a due falde col colmo lungo la piazza, timpano su via Dante; corpo basso sul retro
    hipRoof(kit, 'roof', '#93604a', { M: C.M(LC / 2, -4.4), L: LC, W: 8.8 }, H, { eave: 0.45, pitch: 0.42, gable: true, gableMat: 'plaster', gableColor: BEIGE }); I();
    kit.box('matte', '#6e6a64', -0.4, LC + 0.4, H - 0.2, H - 0.05, 0.25, 0.42); // canale di gronda
    for (const x of [6.0, 19.5]) { kit.box('plaster', '#b9ae98', x, x + 0.6, H, H + 2.6, -6.0, -5.4); kit.box('matte', '#77706a', x - 0.08, x + 0.68, H + 2.6, H + 2.72, -6.08, -5.32); } // comignoli
    { kit.box('metal', '#8a8d90', 23.3, 23.34, H + 1.5, H + 3.4, -4.5, -4.46); for (const y of [H + 2.6, H + 3.0, H + 3.3]) kit.box('metal', '#8a8d90', 22.8, 23.9, y, y + 0.02, -4.49, -4.47); } // antenna
    // --- piano terra verso il Sagrato (x da est a ovest)
    I(); HOLES = [];
    // casa grigia: finestra, porta di legno, finestra, tre basculanti di legno chiaro
    win(0.95, 0.95, 2.2, 0.85, { frame: '#5a3e2c', curtain: '#e8e2d6', reveal: '#a49e92' });
    { const a = 1.85, b = 2.9; hole(a, b, 0, 2.3); kit.box('matte', BROWN, a, b, 0.02, 2.3, -0.1, -0.06); for (let x = a + 0.12; x < b - 0.05; x += 0.15) kit.box('matte', '#5a3c2a', x - 0.01, x + 0.01, 0.05, 2.25, -0.06, -0.05); kit.box('metal', '#b9a05a', b - 0.16, b - 0.1, 1.0, 1.15, -0.06, -0.02); }
    mailbox(3.15, 1.25);
    win(3.85, 0.95, 2.2, 0.85, { frame: '#5a3e2c', curtain: '#e8e2d6', reveal: '#a49e92' });
    for (const [a, b] of [[4.65, 6.5], [6.85, 8.7], [9.05, 10.85]]) roller(a, b, 2.4, '#a8743c', { frame: '#e6e2d8', reveal: '#a49e92' });
    pipe(XG, H - 0.1); pipe(0.12, H - 0.1);
    // negozio sfitto: telaio marrone scuro, tre specchiature, porta a due ante al centro, fascia satinata
    { const a = 11.55, b = 16.25, y1 = 2.75, FR = '#3e3128';
      hole(a, b, 0, y1);
      tp(C.M(), (a + b) / 2, 1.42, -0.12, b - a, y1 - 0.1, tx.empty);
      for (const x of [a, 13.2, 13.9, 14.6, b]) kit.box('matte', FR, x - 0.06, x + 0.06, 0.05, y1, -0.12, -0.06);
      kit.box('matte', FR, a, b, y1 - 0.12, y1, -0.12, -0.06); kit.box('matte', FR, a, b, 0.05, 0.17, -0.12, -0.06); kit.box('matte', FR, a, b, 2.2, 2.28, -0.12, -0.07);
      for (const x of [13.8, 14.0]) kit.box('metal', '#b8b8b4', x - 0.015, x + 0.015, 0.9, 1.5, -0.06, -0.02);
      kit.box('matte', '#ece8dc', a - 0.15, b + 0.15, y1, y1 + 0.12, 0, 0.06); lampW(13.9, 3.05); meter(11.2, 1.0, 0.36, 0.5, '#e8e4da');
    }
    pipe(16.75, H - 0.1, '#8a8a86');
    // profumeria: tenda crema con la mantovana, due vetrine con lo zoccolo bordeaux, porta a vetri al centro
    { const a = 17.15, b = 22.35, y1 = 2.75, FR = '#f0ece2';
      hole(a, b, 0, y1);
      for (const [p, q] of [[a, 19.1], [20.4, b]]) { kit.box('matte', '#6a1e24', p, q, 0.05, 0.6, -0.12, -0.04); tp(C.M(), (p + q) / 2, 1.62, -0.11, q - p, 1.95, tx.prof); }
      tp(C.M(), 19.75, 1.27, -0.12, 1.3, 2.4, tx.glassD);
      for (const x of [a, 19.1, 20.4, b]) kit.box('matte', FR, x - 0.07, x + 0.07, 0.05, y1, -0.12, -0.03);
      kit.box('matte', FR, a, b, 2.5, y1, -0.12, -0.03); kit.box('metal', '#c8c8c4', 20.15, 20.18, 0.9, 1.6, -0.06, -0.02);
      const g = new THREE.BoxGeometry(b - a + 0.4, 0.04, 1.25); g.rotateX(0.32); g.translate((a + b) / 2, 3.08, 0.62); kit.add('matte', g, '#ece5d2'); // tenda
      kit.box('matte', '#ddd5c0', a - 0.2, b + 0.2, 3.24, 3.36, 0, 0.12); for (const x of [a - 0.1, b + 0.1]) kit.box('metal', '#9a9a96', x - 0.015, x + 0.015, 2.85, 3.3, 0.05, 1.2);
      tp(C.M(), (a + b) / 2, 2.73, 1.235, b - a + 0.4, 0.26, tx.profVal);
      kit.box('matte', '#f4f2ec', 22.55, 22.85, 1.2, 1.75, 0, 0.03); // locandina sullo stipite
    }
    // alimentari d'angolo: cornice bianca attorno a vetrina e porta (anche su via Dante)
    { const a = 23.0, b = 27.45, y1 = 2.85, FR = '#f1efe8';
      hole(a, b, 0, y1);
      tp(C.M(), 24.6, 1.62, -0.12, 3.0, 2.3, tx.alim); kit.box('matte', '#eae7df', a + 0.1, 26.1, 0.05, 0.47, -0.12, -0.05);
      tp(C.M(), 26.75, 1.25, -0.12, 0.95, 2.35, tx.alimDoor); kit.box('matte', '#2a2826', 26.25, 26.3, 0.05, 2.45, -0.12, -0.05);
      kit.box('matte', '#3a3634', 26.2, 27.35, 2.42, 2.52, -0.12, -0.05);
      kit.box('matte', FR, a - 0.32, a, 0, y1 + 0.3, 0, 0.08); kit.box('matte', FR, b, b + 0.28, 0, y1 + 0.3, 0, 0.08); kit.box('matte', FR, a - 0.32, b + 0.28, y1, y1 + 0.3, 0, 0.08); kit.box('matte', FR, 26.08, 26.2, 0, y1, -0.04, 0.03);
      kit.box('matte', '#e4e1d8', a - 0.32, b + 0.28, 0, 0.12, 0, 0.18); // gradino di marmo
    }
    pipe(LC - 0.15, H - 0.1);
    // primo piano: scuri rossi sulla parte beige, scuri di legno marrone stinto sulla grigia; finestrelle del sottotetto
    for (const x of [12.7, 15.4, 18.6, 21.3, 24.4, 26.9]) { scuri(x, 4.45, 5.95, 0.95, RED, { frame: '#ece6d8' }); win(x, 7.2, 7.82, 0.62, { frame: '#e8e4da', glass: '#2a2e32', n: 1, surround: '#ece6d8' }); }
    for (const x of [1.4, 4.2, 7.0, 9.8]) { scuri(x, 4.4, 5.95, 0.98, '#7a5236', { frame: '#e3ddd0', sillc: '#cfc9bc' }); win(x, 7.15, 7.8, 0.6, { frame: '#d8d4ca', glass: '#2a2e32', n: 1 }); }
    kit.box('dark', '#3a3a3a', 12.35, 12.75, 7.95, 8.2, 0, 0.18); kit.box('matte', '#e9e9e2', 12.4, 12.7, 7.98, 8.17, 0.18, 0.19); // faro sotto la gronda
    kit.box('matte', '#efeee8', 14.1, 14.3, 6.15, 6.95, 0, 0.12); // scatola bianca (tubo)
    cable(0, LC, 6.55); cable(XG, LC, 3.55);
    // pelle della facciata: casa grigia (zoccolo scuro alto) e casa beige
    band(C.M(), 0, XG, -0.1, H, GREY); band(C.M(), XG, LC, -0.1, H, BEIGE);
    band(C.M(), 0, XG, -0.1, 2.95, GREYLO, 0, 0.012); band(C.M(), XG, LC, -0.1, 0.35, '#cbc0a6', 0, 0.02);
    // --- facciata su via Dante (timpano): ingresso dell'alimentari e vetrina, due scuri rossi, targa della via
    kit.base = Cw.M(); HOLES = [];
    { const a = 0.45, b = 5.35, y1 = 2.85, FR = '#f1efe8';
      hole(a, b, 0, y1);
      tp(Cw.M(), 1.1, 1.25, -0.12, 1.0, 2.35, tx.alimDoor); kit.box('matte', '#3a3634', 0.55, 1.65, 2.42, 2.52, -0.12, -0.05);
      tp(Cw.M(), 3.55, 1.62, -0.12, 3.3, 2.3, tx.alim); kit.box('matte', '#eae7df', 1.85, b - 0.1, 0.05, 0.47, -0.12, -0.05);
      kit.box('matte', FR, a - 0.3, a, 0, y1 + 0.3, 0, 0.08); kit.box('matte', FR, b, b + 0.3, 0, y1 + 0.3, 0, 0.08); kit.box('matte', FR, a - 0.3, b + 0.3, y1, y1 + 0.3, 0, 0.08); kit.box('matte', FR, 1.7, 1.85, 0, y1, -0.04, 0.03);
      kit.box('matte', '#e4e1d8', a - 0.3, b + 0.3, 0, 0.12, 0, 0.18);
    }
    meter(6.6, 0.6, 0.5, 0.6, '#d8d2c4'); kit.box('matte', '#f4f4f0', 6.0, 6.7, 2.55, 2.75, 0, 0.03); // targa della via
    scuri(2.3, 4.45, 5.95, 0.95, RED, { frame: '#ece6d8' }); scuri(7.6, 4.45, 5.95, 0.95, RED, { frame: '#ece6d8' });
    kit.box('dark', '#3a3a3a', 4.2, 4.6, 6.9, 7.1, 0, 0.16); cable(0, 8.8, 6.3); cable(0, 8.8, 7.45);
    pipe(0.15, H - 0.1);
    band(Cw.M(), 0.3, 8.8, -0.1, H, BEIGE); band(Cw.M(), 0.3, 8.8, -0.1, 0.35, '#cbc0a6', 0, 0.02); I0();
    // marciapiede lastricato davanti ai negozi (copre l'erba fino alla strada)
    pave(C, -1.0, LC + 0.2, 0, 3.2); pave(Cw, -3.0, 8.8, 0, 1.6);
    bdC.h = HEIGHTS[CORNER]; if (bdC.collider) bdC.collider.height = bdC.h;
  }

  // ======================================================== via Dante: casa coi garage bordeaux, passaggio coperto, studio
  const bdR = B.get(ROW);
  if (bdR) {
    const R = frame([-50, -34.4], unit([-50, -34.4], [-45.3, -63.4])); // x da nord (0) a sud (29.38), z verso via Dante
    const WALL = '#ede3cf', MAR = '#7a2730', H = 6.45, L = 29.38, PA = 20.4, PB = 23.4;
    bodyF(R, [[0, -0.3], [PA, -0.3], [PA, -8.06], [17.92, -8.04], [17.92, -3.68], [6.26, -3.64], [6.26, -5.47], [1.6, -5.51], [1.79, -7.31], [0.15, -7.17]], 0, H, WALL);
    bodyF(R, [[PB, -0.3], [23.7, -0.3], [23.7, -0.62], [27.0, -0.62], [27.0, -0.3], [L - 0.05, -0.3], [28.91, -8.38], [PB, -8.12]], 0, H, WALL);
    const I = () => { kit.base = R.M(); };
    I(); kit.box('plaster', WALL, PA, PB, 3.0, H, -8.1, -0.3); // piano sopra il passaggio
    HOLES = [];
    // tetto: falda sul corpo stretto e padiglione sul corpo profondo a sud
    hipRoof(kit, 'roof', '#94604a', { M: R.M(PA / 2, -2.6), L: PA + 0.2, W: 5.2 }, H, { eave: 0.5, pitch: 0.4 });
    hipRoof(kit, 'roof', '#94604a', { M: R.M((PA + L) / 2 - 0.3, -4.05), L: L - PA + 0.6, W: 8.1 }, H, { eave: 0.5, pitch: 0.4 }); I();
    kit.box('matte', '#6e6a64', 0, L, H - 0.2, H - 0.06, 0.3, 0.46);
    { kit.box('plaster', '#c8bca4', 25.2, 25.8, H, H + 2.0, -5.2, -4.6); kit.box('matte', '#77706a', 25.12, 25.88, H + 2.0, H + 2.1, -5.28, -4.52); }
    // piano terra
    meter(1.3, 0.45, 0.5, 0.55, '#d4ccbc');
    roller(3.45, 4.65, 2.3, MAR, { frame: '#efe9dc' });
    { const a = 6.85, b = 7.65; hole(a, b, 0.95, 2.2); kit.box('glass', '#3f4950', a, b, 0.95, 2.2, -0.08, -0.06); kit.box('slats', '#4a3226', a + 0.01, (a + b) / 2, 0.96, 2.19, -0.04, 0.0); kit.box('slats', '#4a3226', (a + b) / 2, b - 0.01, 0.96, 2.19, -0.04, 0.0); sill(a, b, 0.95); }
    pipe(8.3, H - 0.1);
    roller(9.0, 12.6, 2.45, MAR, { frame: '#efe9dc' });
    meter(13.6, 0.12, 0.36, 0.45, MAR);
    { const a = 14.5, b = 15.35; hole(a, b, 0, 2.35); tp(R.M(), (a + b) / 2, 1.18, -0.11, b - a, 2.32, tx.grille); kit.box('matte', '#e9e4d8', a - 0.12, b + 0.12, 0, 0.06, 0, 0.3); surround(a, b, 0, 2.35, '#ece6d8', 0.1); kit.box('metal', '#c8c4b8', b + 0.15, b + 0.3, 1.3, 1.5, 0, 0.04); }
    roller(15.9, 19.4, 2.45, MAR, { frame: '#efe9dc', split: true });
    mailbox(19.7, 1.2); pipe(19.95, H - 0.1); pipe(20.15, H - 0.1, '#9a9a96');
    // passaggio coperto verso il cortile: pareti, soffitto, cancello in fondo
    { hole(PA, PB, 0, 3.0); kit.box('plaster', '#d8d0c0', PA, PB, 2.98, 3.0, -8.1, -0.3); kit.box('plaster', '#e2dac8', PA, PA + 0.02, 0, 3.0, -8.05, -0.3); kit.box('plaster', '#e2dac8', PB - 0.02, PB, 0, 3.0, -8.1, -0.3);
      kit.box('pavers', '#8c857a', PA, PB, 0, 0.06, -8.0, 0.6);
      for (let x = PA + 0.1; x < PB - 0.05; x += 0.12) kit.box('metal', '#4a4e4c', x - 0.012, x + 0.012, 0.05, 2.0, -7.97, -7.93);
      kit.box('metal', '#4a4e4c', PA, PB, 1.95, 2.02, -7.99, -7.91); kit.box('metal', '#4a4e4c', PA, PB, 0.1, 0.16, -7.99, -7.91);
      kit.box('plaster', '#d8d0c0', PA, PB, 2.02, 3.0, -8.1, -8.0);
      lampW((PA + PB) / 2, 2.78); kit.box('matte', '#efe9dc', PA - 0.1, PB + 0.1, 3.0, 3.18, 0, 0.05);
      tp(R.M(), PB + 0.06, 2.62, 0.005, 0.32, 0.24, tx.hazard, { rotY: 0 }); // spigolo segnato bianco e rosso
    }
    // studio con le tende grigie a cappottina: porta bianca a due ante, portoncino bronzato, vetrata
    { const xs = [[23.7, 27.05], [27.05, L - 0.05]];
      hole(23.7, 27.0, 0, 2.95); hole(27.1, 29.3, 0.05, 2.6); kit.box('pavers', '#5d5550', 23.7, 27.0, 0, 0.07, -0.6, 0); // ingresso arretrato
      kit.base = R.M(0, -0.6); kit.box('matte', '#f4f3ef', 24.0, 25.2, 0.05, 2.3, 0, 0.06); kit.box('matte', '#d9d8d2', 24.58, 24.62, 0.05, 2.3, 0.06, 0.07); kit.box('metal', '#b8b8b4', 24.45, 24.55, 1.05, 1.08, 0.06, 0.1);
      tp(R.M(0, -0.6), 25.95, 1.17, 0.03, 0.9, 2.25, tx.glassD); for (const x of [25.47, 26.43]) kit.box('matte', '#8a6a2e', x - 0.05, x + 0.05, 0.05, 2.32, 0, 0.06); kit.box('matte', '#8a6a2e', 25.42, 26.48, 2.27, 2.35, 0, 0.06);
      kit.box('dark', '#2a2a2a', 25.5, 26.4, 0.071, 0.08, 0.05, 0.6); tp(R.M(0, -0.6), 25.3, 1.55, 0.02, 0.3, 0.15, tx.plate);
      I(); tp(R.M(), 28.2, 1.4, -0.1, 2.2, 2.3, tx.glassD); kit.box('matte', '#d6d4cc', 27.05, L, 0.05, 0.3, -0.12, -0.02);
      for (const x of [27.1, 29.25]) kit.box('matte', '#8a6a2e', x - 0.05, x + 0.05, 0.05, 2.6, -0.12, -0.04); kit.box('matte', '#8a6a2e', 27.1, 29.3, 2.52, 2.6, -0.12, -0.04);
      for (const [a, b] of xs) { // cappottine: archetti di tela grigia su telaio
        const n = 7, R0 = 1.0;
        for (let k = 0; k < n; k++) { const t0 = (k / n) * Math.PI / 2, t1 = ((k + 1) / n) * Math.PI / 2;
          const z0 = Math.sin(t0) * R0, y0 = 2.75 + Math.cos(t0) * 0.55, z1 = Math.sin(t1) * R0, y1 = 2.75 + Math.cos(t1) * 0.55;
          const len = Math.hypot(z1 - z0, y1 - y0), g = new THREE.BoxGeometry(b - a, 0.03, len); g.rotateX(Math.atan2(y0 - y1, z1 - z0)); g.translate((a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2); kit.add('matte', g, '#8f9396'); }
        kit.box('matte', '#7e8285', a, b, 2.5, 2.78, R0 - 0.02, R0 + 0.01);
        for (const x of [a + 0.04, b - 0.04]) for (let k = 0; k < 6; k++) { const t = ((k + 0.5) / 6) * Math.PI / 2; kit.box('metal', '#7a7e80', x - 0.012, x + 0.012, 2.75 + Math.cos(t) * 0.55 - 0.012, 2.75 + Math.cos(t) * 0.55 + 0.012, 0.02, Math.sin(t) * R0); } // stecche di testa
      }
      lampW(23.55, 2.45);
    }
    // primo piano: tapparelle bordeaux, porte-finestre coi balconcini, finestre con le tapparelle grigie sopra lo studio
    for (const x of [1.6, 4.2, 7.1]) win(x, 4.0, 5.35, 0.95, { roll: 0.98, rollc: MAR, frame: '#f0eee8', sillc: '#ddd8cc' });
    for (const x of [10.7, 14.6, 18.2]) { win(x, 3.5, 5.55, 1.25, { roll: 0.97, rollc: MAR }); kit.box('matte', '#dcd6ca', x - 0.75, x + 0.75, 3.4, 3.5, 0, 0.32); railing(x - 0.72, x + 0.72, 3.5, 0.95, 0.28, '#5a2226', { step: 0.1 }); }
    for (const x of [21.9, 24.9, 28.0]) win(x, 4.0, 5.35, 1.0, { roll: 0.9, rollc: '#a4a8aa' });
    pipe(L - 0.1, H - 0.1); cable(0, L, 5.9);
    band(R.M(), 0, L, -0.1, H, WALL); band(R.M(), 0, L, -0.1, 0.32, '#cfc2a8', 0, 0.02);
    I0();
    pave(R, -0.2, L + 0.2, 0, 1.5);
    // collisione: passaggio percorribile fino al cancello, ingresso dello studio arretrato
    recollide(bdR, [
      R.W([[0, 0], [PA, 0], [PA, -8.04], [17.92, -8.04], [17.92, -3.68], [6.26, -3.64], [6.26, -5.47], [1.6, -5.51], [1.79, -7.31], [0.15, -7.17]]),
      R.W([[PB, 0], [23.7, 0], [23.7, -0.6], [27.0, -0.6], [27.0, 0], [L, 0], [28.91, -8.38], [PA, -8.1], [PA, -7.9], [PB, -7.9]]),
    ], HEIGHTS[ROW]);
    bdR.h = HEIGHTS[ROW];
  }

  // ======================================================== palazzina coi balconi a ricci (tre piani)
  const bdB = B.get(BAL);
  if (bdB) {
    const Bf = frame([-45.3, -63.4], unit([-45.3, -63.4], [-43.8, -73.7])); // x da nord (0) a sud (10.41)
    const WALL = '#e6d7b8', YEL = '#e2c564', BRN = '#8a5a32', H = 9.1, L = 10.41, XS = 5.0;
    const Bs = frame(Bf.D(L, 0), unit(Bf.D(L, 0), Bf.D(10.23, -11.24))); // fianco sud, x dallo spigolo su via Dante verso est
    bodyF(Bf, [[0, -0.3], [-0.3, -7.62], [2.95, -7.76], [3.09, -11.48], [9.93, -11.24], [10.11, -0.3]], 0, H, WALL);
    const I = () => { kit.base = Bf.M(); };
    I(); HOLES = [];
    hipRoof(kit, 'roof', '#93604a', { M: Bf.M(L / 2, -5.7, Math.PI / 2), L: 11.4, W: L }, H, { eave: 0.85, pitch: 0.3 }); I();
    kit.box('matte', '#efece4', -0.85, L + 0.85, H - 0.32, H - 0.1, -0.1, 0.85); // sottogronda bianco
    { kit.box('plaster', '#cdbfa4', 2.0, 2.55, H + 0.4, H + 1.8, -3.0, -2.45); kit.box('matte', '#77706a', 1.92, 2.63, H + 1.8, H + 1.9, -3.08, -2.37); }
    // corpo nord: due basculanti marroni, finestre con le tapparelle di legno
    roller(0.4, 1.7, 2.35, BRN, { frame: '#efe9dc' }); roller(2.05, 4.65, 2.4, BRN, { frame: '#efe9dc' });
    for (const y0 of [3.95, 6.85]) { win(1.6, y0, y0 + 1.3, 1.5, { n: 3, roll: 0.3, rollc: '#a8703c', curtain: '#f4f0e6' }); win(3.95, y0, y0 + 1.3, 0.65, { n: 1, roll: 0.3, rollc: '#a8703c', curtain: '#f4f0e6' }); kit.box('matte', '#e9e5da', 0.8, 2.4, y0 + 1.3, y0 + 1.52, 0, 0.07); kit.box('matte', '#e9e5da', 3.55, 4.35, y0 + 1.3, y0 + 1.52, 0, 0.07); }
    pipe(XS - 0.12, H - 0.2);
    // corpo sud: piano terra giallo con garage e portoncino in ferro; balconi a sbalzo che girano sul fianco
    roller(5.35, 6.45, 2.3, BRN, { frame: '#efe9dc', reveal: '#cdb25a' });
    { const a = 7.15, b = 8.25; hole(a, b, 0, 2.38); tp(Bf.M(), (a + b) / 2, 1.2, -0.11, b - a, 2.35, tx.grille); surround(a, b, 0, 2.38, '#efe9dc', 0.1);
      kit.box('matte', '#e6e2d8', a - 0.2, b + 0.2, 0, 0.12, 0, 0.45); kit.box('dark', '#2a2a2a', a - 0.05, b + 0.05, 0.121, 0.13, 0.05, 0.4); }
    kit.box('matte', '#efece4', 8.55, 8.85, 1.85, 2.15, 0, 0.03); lampW(8.95, 2.2); kit.box('metal', '#9a9a96', 6.75, 6.95, 1.2, 1.55, 0, 0.05); // numeri civici, citofono
    for (const yb of [3.0, 5.95]) {
      kit.box('matte', '#ece9e0', XS, L + 1.15, yb - 0.16, yb, 0, 1.15); kit.box('matte', '#ece9e0', L, L + 1.15, yb - 0.16, yb, -4.2, 0);
      railing(XS, L + 1.12, yb, 1.0, 1.1, '#2b2a28', { rings: true }); railingZ(L + 1.12, -4.2, 1.1, yb, 1.0, '#2b2a28', { rings: true });
      kit.box('metal', '#2b2a28', XS - 0.02, XS + 0.02, yb, yb + 1.0, 0, 1.12);
    }
    // portafinestre sui balconi (una chiusa da un pannello bianco), finestre
    for (const y0 of [3.0, 5.95]) { win(7.3, y0, y0 + 2.2, 1.2, { roll: y0 < 4 ? 0 : 0.35, rollc: '#a8703c' }); win(9.5, y0 + 0.9, y0 + 2.2, 1.0, { roll: 0.25, rollc: '#a8703c' }); kit.box('matte', '#e9e5da', 6.6, 8.0, y0 + 2.2, y0 + 2.42, 0, 0.07); }
    kit.box('matte', '#f4f3ef', 6.72, 7.88, 3.02, 5.15, -0.06, -0.03); // pannello bianco
    ac(9.5, 6.0, 0.3);
    band(Bf.M(), 0, L, -0.1, H, WALL); band(Bf.M(), XS, L, -0.1, 3.0, YEL, 0, 0.012); band(Bf.M(), 0, XS, -0.1, 0.3, '#cfc2a6', 0, 0.02);
    // fianco sud: finestre e porta-finestra sui balconi
    kit.base = Bs.M(); HOLES = [];
    for (const x of [1.4, 3.3]) for (const y0 of [3.0, 5.95]) win(x, y0, y0 + 2.2, 0.9, { roll: 0.5, rollc: '#a8703c' });
    for (const x of [6.5, 9.2]) for (const y0 of [0.95, 3.95, 6.85]) win(x, y0, y0 + 1.3, 1.0, { roll: 0.4, rollc: '#a8703c' });
    meter(0.6, 0.4, 0.6, 0.9, '#a9a69c');
    band(Bs.M(), 0.3, 11.24, -0.1, H, WALL); band(Bs.M(), 0.3, 11.24, -0.1, 3.0, YEL, 0, 0.012);
    I0();
    pave(Bf, -0.2, L + 0.2, 0, 1.5);
    bdB.h = HEIGHTS[BAL]; if (bdB.collider) bdB.collider.height = bdB.h;
  }

  // ======================================================== muro giallo col cancello marrone e il giardino dell'acero rosso
  {
    const A = [-43.8, -73.7], Z = [-41.9, -88.1], U = unit(A, Z), L = Math.hypot(Z[0] - A[0], Z[1] - A[1]);
    const G = frame(A, U), YEL = '#e2cd68', HW = 1.85;
    kit.base = G.M();
    const wall = (x0, x1) => { kit.box('plaster', YEL, x0, x1, 0, HW, -0.3, 0); kit.box('matte', '#cfbf8a', x0 - 0.02, x1 + 0.02, HW, HW + 0.07, -0.34, 0.04); kit.box('plaster', '#c9b35a', x0, x1, 0, 0.2, -0.3, 0.02); };
    const pillar = (x) => { kit.box('plaster', YEL, x - 0.28, x + 0.28, 0, 2.15, -0.45, 0.08); kit.box('matte', '#d9cb98', x - 0.34, x + 0.34, 2.15, 2.25, -0.5, 0.13); };
    pillar(0.3); pillar(4.35); wall(4.63, L - 0.05);
    for (const [x, h] of [[0.1, 0.45], [0.42, 0.45]]) kit.box('matte', '#8f9192', x - 0.14, x + 0.14, h, h + 0.5, 0.08, 0.1); // contatori nel pilastro
    // cancello a due ante, ferro marrone scuro con la sommità ad arco
    { const a = 0.58, b = 4.07, c = '#3e322c', mid = (a + b) / 2;
      for (let x = a + 0.05; x < b; x += 0.1) { const t = (x - mid) / (mid - a), y1 = 1.75 + 0.25 * (1 - t * t); kit.box('metal', c, x - 0.012, x + 0.012, 0.06, y1, -0.17, -0.15); }
      kit.box('metal', c, a, b, 0.06, 0.95, -0.17, -0.14); // pannello cieco in basso
      for (const y of [0.95, 1.55]) kit.box('metal', c, a, b, y, y + 0.05, -0.18, -0.13);
      for (let k = 0; k < 12; k++) { const x0 = a + ((b - a) * k) / 12, x1 = a + ((b - a) * (k + 1)) / 12, t0 = (x0 - mid) / (mid - a), t1 = (x1 - mid) / (mid - a); const y0 = 1.75 + 0.25 * (1 - t0 * t0), y1 = 1.75 + 0.25 * (1 - t1 * t1);
        const g = new THREE.BoxGeometry(x1 - x0 + 0.02, 0.05, 0.05); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, -0.155); kit.add('metal', g, c); }
      kit.box('metal', c, mid - 0.02, mid + 0.02, 0.06, 2.0, -0.18, -0.13);
    }
    I0();
    pave(G, -0.2, L, 0, 1.5);
    lineCol(G.D(0, -0.15), G.D(L, -0.15), 0.2, 2.1);
    // giardino: acero rosso, arbusti, un ciliegio
    for (const [x, z, h, c, w] of [[6.2, -3.2, 3.2, '#9a2a2e', 1.3], [8.4, -4.6, 2.6, '#8a2228', 1.0], [11.5, -3.0, 2.2, '#4a6a34', 0.9], [3.0, -6.0, 4.5, '#5a7a3a', 1.2]]) {
      const d = G.D(x, z); addTree(h < 4 ? 'broad' : 'aspen', d[0], -d[1], h, { w, tint: leafTint(c, c.startsWith('#9') || c.startsWith('#8') ? 0.42 : 0.55) });
    }
    for (const x of [5.2, 7.4, 9.9, 12.8]) { const d = G.D(x, -0.9); addTree('bush', d[0], -d[1], 1.2 + r() * 0.5, { w: 0.7, tint: leafTint('#41602e', 0.5) }); }
  }

  // ======================================================== negozio di elettronica: portico, passaggio carraio, verande
  const bdT = B.get(TECNO);
  if (bdT) {
    const T = frame([-41.9, -88.1], unit([-41.9, -88.1], [-38.8, -110.6])); // x da nord (0) a sud (22.71), z verso via Dante
    const WALL = '#e4e0d6', CON = '#cfcbc1', H = 7.4, L = 22.71, P0 = 1.0, P1 = 4.6, RD = 1.6, GH = 3.3;
    const Ts = frame(T.D(L, 0), unit(T.D(L, 0), T.D(24.19, -27.56))); // fianco sud, x dallo spigolo verso est
    const Tn = frame(T.D(0.65, -11.32), unit(T.D(0.65, -11.32), T.D(0, 0))); // fianco nord, x dal fondo verso via Dante
    // volumi: piano terra col portico e il passaggio carraio scavati, primo piano pieno
    bodyF(T, [[0.3, -0.3], [P0, -0.3], [P0, -10.6], [P1, -10.6], [P1, -RD], [L - 0.3, -RD], [23.9, -27.5], [12.46, -27.86], [11.59, -10.82], [0.95, -11.0]], 0, GH, WALL);
    bodyF(T, [[0.3, -0.3], [L - 0.3, -0.3], [23.9, -27.5], [12.46, -27.86], [11.59, -10.82], [0.95, -11.0]], GH, H, WALL);
    const I = () => { kit.base = T.M(); };
    I();
    // tetti a padiglione bassi con la gronda spessa in cemento
    hipRoof(kit, 'roof', '#8f5e4a', { M: T.M(L / 2, -5.6), L, W: 11.2 }, H, { eave: 0.95, pitch: 0.28 });
    hipRoof(kit, 'roof', '#8f5e4a', { M: T.M(18.1, -19.4, Math.PI / 2), L: 17.4, W: 12.0 }, H, { eave: 0.95, pitch: 0.28 }); I();
    kit.box('plaster', CON, -0.95, L + 0.95, H - 0.5, H - 0.05, 0, 0.95); kit.box('plaster', CON, -0.95, 0, H - 0.5, H - 0.05, -12.2, 0); kit.box('plaster', CON, L, L + 0.95, H - 0.5, H - 0.05, -12.2, 0);
    for (const [x, z] of [[8.0, -8.5], [15.5, -15.0], [20.0, -24.5]]) { kit.box('plaster', '#c5bfb2', x, x + 0.6, H + 0.2, H + 2.0, z, z + 0.6); kit.box('matte', '#8a8580', x - 0.1, x + 0.7, H + 2.0, H + 2.12, z - 0.1, z + 0.7); }
    // passaggio carraio a nord: pareti, pavimento in leggera discesa, basculante in fondo
    kit.box('plaster', '#d9d5cb', P0, P0 + 0.02, 0, GH, -10.6, -0.3); kit.box('plaster', '#d9d5cb', P1 - 0.02, P1, 0, GH, -10.6, -0.3);
    kit.box('pavers', '#8a8680', P0, P1, 0, 0.05, -10.6, 0.8);
    kit.base = T.M(0, -10.6); roller(P0 + 0.15, P1 - 0.15, 2.6, '#8c9092', { frame: '#cfcbc1' }); kit.box('plaster', '#cfcbc1', P0, P1, 2.7, GH, -0.1, 0); I();
    kit.box('matte', '#9a8f84', P0 + 0.05, P0 + 0.8, 0.05, 0.9, -10.4, -10.0); // contenitori
    HOLES = []; hole(P0, P1, 0, GH); hole(P1 + 0.45, L - 0.45, 0, GH);
    pipe(0.2, H - 0.3, '#8a8a86');
    // portico: pilastri quadrati, trave, pavimento a scacchi, vetrine arretrate con la fascia arancione
    floorTex(T.M(), P1, L - 0.45, -RD, 0, 0.06, tx.checker, 0.8);
    kit.box('plaster', '#efebe2', P1, L, GH, GH + 0.5, -0.05, 0.06); // trave
    for (const x of [P1, 10.0, 15.2, 19.0, L - 0.45]) { kit.box('plaster', '#ece8de', x, x + 0.45, 0, GH, -0.45, 0.02); kit.box('matte', '#d6d2c8', x - 0.03, x + 0.48, 0, 0.12, -0.48, 0.05); }
    kit.base = T.M(0, -RD);
    tp(T.M(0, -RD), (P1 + L) / 2, 1.42, 0.012, L - P1, 2.6, tx.tecnoIn);
    for (let x = P1 + 0.45; x <= L - 0.4; x += 1.9) kit.box('matte', '#3a3d40', x - 0.05, x + 0.05, 0.06, 2.8, 0, 0.07);
    kit.box('matte', '#3a3d40', P1, L, 0.06, 0.22, 0, 0.07);
    tp(T.M(0, -RD), (P1 + L) / 2, 3.05, 0.03, L - P1, 0.5, tx.band);
    kit.box('matte', '#3a3d40', P1, L, 2.75, 2.82, 0, 0.07);
    { const a = 16.35, b = 18.05; kit.box('matte', '#2e3133', a - 0.06, a, 0.06, 2.75, 0, 0.09); kit.box('matte', '#2e3133', b, b + 0.06, 0.06, 2.75, 0, 0.09); kit.box('matte', '#2e3133', (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, 0.06, 2.75, 0, 0.09); kit.box('metal', '#c0c2c4', (a + b) / 2 - 0.12, (a + b) / 2 - 0.09, 0.8, 1.9, 0.09, 0.14); kit.box('metal', '#c0c2c4', (a + b) / 2 + 0.09, (a + b) / 2 + 0.12, 0.8, 1.9, 0.09, 0.14); kit.box('dark', '#2a2a2a', a, b, 0.061, 0.07, 0.05, 0.75); }
    I();
    // cavalletto bianco davanti alla vetrina
    { kit.base = T.M(7.6, -0.7, 0.15); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.6, 1.0, 0.03); g.rotateX(s * 0.16); g.translate(0, 0.55, s * 0.08); kit.add('matte', g, '#f6f6f2'); } I(); }
    // primo piano: finestra sopra il passaggio, verande vetrate col condizionatore, finestre binate, insegne
    win(2.8, 4.45, 5.75, 0.95, { roll: 0.75, rollc: '#7a4a2e', surround: '#efebe2' });
    const veranda = (a, b) => { kit.box('plaster', '#ece8de', a, b, GH + 0.5, 4.25, 0, 0.75); for (const x of [a + 0.03, b - 0.03]) kit.box('metal', '#9a9ea0', x - 0.03, x + 0.03, 4.25, 6.4, 0.68, 0.74);
      kit.box('glass', '#8a9aa2', a + 0.03, b - 0.03, 4.25, 6.4, 0.7, 0.72); kit.box('glass', '#8a9aa2', a, a + 0.02, 4.25, 6.4, 0, 0.7); kit.box('glass', '#8a9aa2', b - 0.02, b, 4.25, 6.4, 0, 0.7); kit.box('metal', '#9a9ea0', a, b, 6.4, 6.46, 0, 0.75);
      win((a + b) / 2, 4.3, 5.85, 0.9, { n: 1 }); ac(a + 0.5, 4.27, 0.15); };
    veranda(4.95, 6.75); veranda(20.85, L - 0.02);
    for (const x of [9.0, 12.6, 16.3]) { for (const dx of [-0.52, 0.52]) win(x + dx, 4.95, 6.2, 0.9, { n: 2, surround: '#efebe2', frame: '#f4f2ee' }); }
    tp(T.M(), 13.9, 4.3, 0.07, 3.3, 0.82, tx.tecno); kit.box('matte', '#c9ccd0', 12.2, 15.6, 3.85, 4.75, 0, 0.06);
    tp(T.M(), 19.0, 5.3, 0.05, 1.5, 0.56, tx.dent);
    band(T.M(), 0, L, -0.1, H, WALL);
    I0();
    // fianco sud sul piazzale di ghiaia: vetrina d'angolo, finestre binate, cassette della posta
    kit.base = Ts.M(); HOLES = []; hole(0.9, 5.5, 0.06, 2.8);
    tp(Ts.M(), 3.2, 1.43, -0.12, 4.6, 2.74, tx.tecnoIn); for (let x = 0.95; x < 5.6; x += 1.5) kit.box('matte', '#3a3d40', x - 0.05, x + 0.05, 0.06, 2.8, -0.1, -0.04);
    tp(Ts.M(), 3.2, 3.05, 0.02, 4.9, 0.4, tx.band);
    for (const x of [7.5, 11.8]) win(x, 0.9, 2.3, 1.2, { surround: '#efebe2', roll: 0.3, rollc: '#a4a8aa' });
    for (const x of [3.2, 7.5, 11.8, 15.6]) for (const dx of [-0.5, 0.5]) win(x + dx, 4.95, 6.2, 0.85, { surround: '#efebe2' }); // oltre: addossata la palazzina rossa (dantesud.js)
    band(Ts.M(), 0.3, 27.6, -0.1, H, WALL);
    { kit.base = Ts.M(); const z = 2.2; kit.box('plaster', '#ece8de', 0.8, 4.6, 0, 1.0, z - 0.15, z + 0.15); for (let k = 0; k < 6; k++) kit.box('metal', '#a9adb0', 0.95 + k * 0.6, 1.45 + k * 0.6, 0.55, 0.92, z + 0.15, z + 0.19); }
    col.addPolygon(Ts.W([[0.8, 2.05], [4.6, 2.05], [4.6, 2.35], [0.8, 2.35]]), 1.1);
    // fianco nord verso il giardino: una finestra con gli scuri bordeaux
    kit.base = Tn.M(); HOLES = []; scuri(8.6, 4.95, 6.2, 1.25, '#6e2228', { frame: '#e8e4da' }); meter(10.3, 1.2, 0.4, 0.5, '#c9c5bb'); pipe(11.1, H - 0.3, '#8a8a86');
    band(Tn.M(), 0, 11.04, -0.1, H, WALL);
    I0();
    pave(T, -0.2, L, 0, 1.3);
    recollide(bdT, [
      T.W([[0, 0], [P0, 0], [P0, -10.6], [P1, -10.6], [P1, -RD], [L - 0.45, -RD], [L - 0.45, 0], [L, 0], [24.19, -27.56], [12.46, -28.16], [11.59, -10.82], [0.65, -11.32]]),
      ...[P1, 10.0, 15.2, 19.0].map((x) => T.W([[x, -RD], [x + 0.45, -RD], [x + 0.45, 0], [x, 0]])),
    ], HEIGHTS[TECNO]);
    bdT.h = HEIGHTS[TECNO];
  }

  // ======================================================== lato ovest: fronte su via Dante del complesso rosa (civici.js)
  // Edificio moderno a due piani: banca d'angolo (portico verso il Sagrato), finestre con la pellicola a righe, centro estetico
  // con le vetrine scure, prese d'aria in vetrocemento, negozio sfitto, passaggio coperto coi gradini e il pavimento a scacchi;
  // davanti l'aiuola rialzata col muretto di cemento e la ringhiera verde a tubi.
  {
    const SAL = '#e6ab8c', TRIM = '#f0e2d2', FR = '#4a4c4e', GREEN = '#2e6a4a', HE = 8.2, HC = 7.6, LIFT = 0.55;
    const P1 = frame([-57.6, -71.3], unit([-57.6, -71.3], [-62.4, -46.7])); // x da sud (0) a nord (25.06), z verso via Dante
    const P2 = frame([-61.7, -46.6], unit([-61.7, -46.6], [-64.2, -33.8])); // corpo della banca, 13.04
    const P3 = frame([-55.3, -79.2], unit([-55.3, -79.2], [-56.9, -71.1])); // corpo basso a sud col negozio sfitto e il passaggio, 8.26
    const glassWin = (F, a, b, y0, y1, map, o = {}) => { // vetrata con telaio scuro e texture
      hole(a, b, y0, y1); tp(F.M(), (a + b) / 2, (y0 + y1) / 2, -0.1, b - a, y1 - y0, map);
      const t = o.t ?? 0.08, c = o.frame ?? FR;
      kit.box('matte', c, a, a + t, y0, y1, -0.12, -0.03); kit.box('matte', c, b - t, b, y0, y1, -0.12, -0.03); kit.box('matte', c, a, b, y1 - t, y1, -0.12, -0.03); kit.box('matte', c, a, b, y0, y0 + t, -0.12, -0.03);
      if (o.mid) kit.box('matte', c, a, b, o.mid - t / 2, o.mid + t / 2, -0.1, -0.04);
      if (o.split) kit.box('matte', c, (a + b) / 2 - t / 2, (a + b) / 2 + t / 2, y0, y1, -0.1, -0.04);
      if (y0 > 0.4) kit.box('matte', TRIM, a - 0.06, b + 0.06, y0 - 0.06, y0, 0, 0.1);
    };
    const tall = (F, xc, y0, y1, w, o = {}) => { // finestra alta e stretta col telaio bianco, scuri verdi accostati o tenda di canne
      const a = xc - w / 2, b = xc + w / 2; hole(a, b, y0, y1);
      kit.box('glass', '#557080', a, b, y0, y1, -0.1, -0.08);
      if (o.bamboo) tp(F.M(), xc, (y0 + y1) / 2 + 0.05, -0.07, w - 0.06, y1 - y0 - 0.1, tx.bamboo);
      if (o.green) { kit.box('slats', '#355a46', a + 0.03, a + w * 0.42, y0 + 0.02, y1 - 0.02, -0.075, -0.055); kit.box('slats', '#355a46', b - w * 0.42, b - 0.03, y0 + 0.02, y1 - 0.02, -0.075, -0.055); }
      for (const x of [a, b]) kit.box('matte', '#f2efe8', x - 0.035, x + 0.035, y0, y1, -0.1, -0.05); kit.box('matte', '#f2efe8', a, b, y1 - 0.06, y1, -0.1, -0.05); kit.box('matte', '#f2efe8', a, b, (y0 + y1) / 2 + 0.25, (y0 + y1) / 2 + 0.3, -0.1, -0.05);
      surround(a, b, y0, y1, TRIM, 0.09, 0.04); sill(a, b, y0, TRIM);
    };
    const vents = (xc, y) => { hole(xc - 0.32, xc + 0.32, y - 0.32, y + 0.32); tp(kit.base, xc, y, -0.08, 0.64, 0.64, tx.vetro); };
    const eaveBand = (F, L, H) => { kit.base = F.M(); kit.box('matte', TRIM, -0.05, L + 0.05, H - 0.35, H, 0, 0.25); kit.box('matte', TRIM, 0, L, 3.85, 3.97, 0, 0.06); };
    // --- corpo della banca (P2): finestre a coppie col vetro azzurro, finestre alte a righe, testata del portico aperta a nord
    kit.base = P2.M(); HOLES = [];
    for (const [xc, w] of [[1.5, 0.8], [2.45, 0.8], [6.1, 0.9], [8.2, 0.9]]) glassWin(P2, xc - w / 2, xc + w / 2, 0.75, 3.3, tx.stripes, { mid: 2.75 });
    for (const xc of [2.0, 5.6, 8.9]) for (const dx of [-0.42, 0.42]) { const a = xc + dx - 0.33, b = xc + dx + 0.33; hole(a, b, 4.6, 7.2); kit.box('glass', '#5b86b8', a, b, 4.6, 7.2, -0.1, -0.08); for (const y of [4.6, 5.95, 7.14]) kit.box('matte', '#7c7f80', a, b, y, y + 0.06, -0.1, -0.04); for (const x of [a, b]) kit.box('matte', '#7c7f80', x - 0.03, x + 0.03, 4.6, 7.2, -0.1, -0.04); }
    hole(10.5, 13.04, -0.05, 3.9); // testata del portico della banca
    kit.box('matte', '#efe9dc', 10.6, 10.9, 2.3, 2.5, 0, 0.12); lampW(9.6, 3.0); kit.box('matte', '#f2f2ee', 9.8, 10.3, 1.4, 1.75, 0, 0.03); // cartello, lampada
    band(P2.M(), 0, 13.04, -0.1, HE, SAL); eaveBand(P2, 13.04, HE);
    kit.base = P2.M(); kit.box('plaster', '#efdcb0', -0.02, 0.5, 0, HE - 0.35, 0, 0.04); // lesena chiara allo scalino della facciata
    for (const x of [11.0, 12.2]) { kit.box('dark', '#4a4a4a', x, x + 0.8, 7.05, 7.5, 0, 0.3); kit.box('matte', '#e4e4de', x + 0.02, x + 0.78, 7.07, 7.48, 0.02, 0.32); } // condizionatori alti
    pipe(10.35, HE - 0.3, '#9a8a7c');
    // --- corpo lungo (P1): passaggio a sud, finestre strette, prese d'aria, centro estetico, finestre a righe
    kit.base = P1.M(); HOLES = [];
    tall(P1, 1.3, 0.8, 2.9, 0.7); tall(P1, 5.0, 0.8, 2.9, 0.8);
    for (const xc of [8.4, 9.4]) glassWin(P1, xc - 0.33, xc + 0.33, 0.75, 3.0, tx.logoN, { mid: 2.45 });
    glassWin(P1, 10.6, 11.2, 1.8, 2.4, tx.glassD, { t: 0.07 }); vents(11.95, 2.1); ac(12.65, 1.8, 0.05); vents(13.4, 2.1);
    kit.box('matte', '#d8d4cc', 14.1, 14.6, 2.0, 2.3, 0, 0.03); // griglia
    glassWin(P1, 15.5, 17.0, 0.7, 3.0, tx.est2, { mid: 2.4, t: 0.1, frame: '#2a2c2e' }); glassWin(P1, 17.4, 18.9, 0.7, 3.0, tx.est1, { mid: 2.4, t: 0.1, frame: '#2a2c2e' });
    glassWin(P1, 19.6, 21.5, 0.7, 3.2, tx.stripes, { mid: 2.7 }); glassWin(P1, 22.0, 23.9, 0.7, 3.2, tx.stripes, { mid: 2.7 });
    for (const xc of [1.0, 2.4]) tall(P1, xc, 4.6, 6.6, 0.72, { bamboo: true });
    for (const xc of [4.2, 6.0]) tall(P1, xc, 4.6, 6.6, 0.72, { bamboo: true });
    for (const xc of [8.3, 9.5, 11.7]) tall(P1, xc, 4.5, 6.7, 0.72);
    vents(13.0, 6.0); vents(14.2, 6.0);
    for (const xc of [15.6, 17.0, 18.5, 20.7, 22.4]) tall(P1, xc, 4.5, 6.7, 0.72, { green: true });
    band(P1.M(), 0, 25.06, -0.1, HE, SAL); eaveBand(P1, 25.06, HE);
    kit.base = P1.M(); kit.box('plaster', '#efdcb0', 24.5, 25.06, 0, HE - 0.35, 0, 0.04); pipe(14.85, HE - 0.3, '#9a8a7c'); pipe(24.3, HE - 0.3, '#9a8a7c');
    for (const y of [6.85, 7.35]) kit.box('dark', '#4a4a4a', 23.2, 24.0, y, y + 0.42, 0, 0.3); // condizionatori sul muro
    // --- corpo basso a sud (P3): negozio sfitto con la fascia bianca, passaggio coperto coi gradini verso la galleria interna
    kit.base = P3.M(); HOLES = [];
    const PX0 = 5.0, PX1 = 8.2, PD = 5.0, PH = 3.0;
    glassWin(P3, 0.5, 1.45, 0.62, 2.85, tx.vacant, { t: 0.07 }); glassWin(P3, 1.55, 3.3, 0.62, 2.85, tx.vacant, { t: 0.07 }); glassWin(P3, 3.4, 4.7, 0.62, 2.85, tx.glassD, { t: 0.07 });
    kit.base = P3.M(); kit.box('matte', '#f2f0ea', 0.35, 4.85, 2.95, 3.35, 0, 0.1); // fascia bianca
    hole(PX0, PX1, 0, PH);
    for (const xc of [1.4, 3.1]) tall(P3, xc, 4.4, 6.3, 0.72, { bamboo: true }); tall(P3, 6.6, 4.4, 6.3, 0.72, { bamboo: true });
    band(P3.M(), 0, 8.26, -0.1, HC, SAL); eaveBand(P3, 8.26, HC);
    kit.base = P3.M();
    kit.box('plaster', '#f0e2d2', PX0, PX1, PH - 0.02, PH, -PD, -0.3); // soffitto del passaggio
    kit.box('plaster', '#e8c4ac', PX0 - 0.15, PX0, 0, PH, -PD, -0.3); kit.box('plaster', '#e8c4ac', PX1, PX1 + 0.15, 0, PH, -PD, -0.3);
    kit.box('pavers', '#cdbdb0', PX0, PX1, 0, LIFT, -PD, 0);
    floorTex(P3.M(), PX0, PX1, -PD, 0, LIFT + 0.005, tx.checkR, 0.7);
    tp(P3.M(), (PX0 + PX1) / 2, LIFT + 1.2, -PD + 0.02, PX1 - PX0, 2.4, tx.barIn);
    kit.box('matte', '#3a3634', PX0, PX1, LIFT + 2.38, LIFT + 2.45, -PD + 0.02, -PD + 0.08); kit.box('matte', '#3a3634', (PX0 + PX1) / 2 - 0.03, (PX0 + PX1) / 2 + 0.03, LIFT, LIFT + 2.4, -PD + 0.02, -PD + 0.08);
    kit.box('plaster', '#e8c4ac', PX0, PX1, LIFT + 2.45, PH, -PD - 0.02, -PD + 0.02);
    lampW((PX0 + PX1) / 2, PH - 0.25); kit.box('metal', '#2e6a4a', PX0 + 0.1, PX0 + 0.14, LIFT, LIFT + 0.95, -1.4, -0.3);
    // --- aiuola rialzata davanti al fronte: muretto di cemento, ringhiera verde, prato con le rose, passerella lastricata e gradini
    const ZW = 3.0, SX0 = PX0 - 0.2, SX1 = PX1 + 0.05;
    const raised = []; // [F, x0, x1, tipo]
    raised.push([P2, -0.7, 10.4, 'grass'], [P1, 0, 25.06, 'grass'], [P3, 0, 8.26, 'walk']);
    for (const [F, x0, x1, kind] of raised) {
      kit.base = F.M();
      const zw = F === P1 ? ZW + 0.72 : ZW; // P1 è arretrato di 0.7 m rispetto a P2 e P3
      kit.box(kind === 'walk' ? 'pavers' : 'matte', kind === 'walk' ? '#c9b8aa' : '#5e7a3a', x0, x1, 0, LIFT, -0.02, zw - 0.2);
      for (const [p, q] of kind === 'walk' ? [[x0, SX0], [SX1, x1]] : [[x0, x1]]) { // muretto e ringhiera (aperti davanti ai gradini)
        if (q - p < 0.05) continue;
        kit.box('plaster', '#b9b5ac', p, q, 0, LIFT + 0.08, zw - 0.2, zw);
        for (let x = p + 0.1; x < q; x += 2.0) kit.box('metal', GREEN, x - 0.03, x + 0.03, LIFT + 0.08, LIFT + 1.0, zw - 0.13, zw - 0.07);
        for (const y of [LIFT + 0.5, LIFT + 0.97]) kit.box('metal', GREEN, p, q, y - 0.025, y + 0.025, zw - 0.13, zw - 0.07);
      }
      if (kind === 'grass') {
        surface({ world, scene }, [F.D(x0, -0.02), F.D(x1, -0.02), F.D(x1, zw - 0.2), F.D(x0, zw - 0.2)], 'park', LIFT + 0.004); // prato con la texture del gioco sopra l'aiuola
        // il prato rialzato è "suolo" a quota LIFT: così ci crescono i fili d'erba veri (grass.js salta i poligoni di collisione)
        col.addPolygon(F.W([[x0, zw - 0.2], [x1, zw - 0.2], [x1, zw], [x0, zw]]), 1.6); // muretto con la ringhiera
        if (F === P2) col.addPolygon(F.W([[x1 - 0.15, -0.02], [x1, -0.02], [x1, zw], [x1 - 0.15, zw]]), 1.6); // testata nord
        { const ws = [F.D(x0, -0.02), F.D(x1, -0.02), F.D(x1, zw), F.D(x0, zw)].map(([x, y]) => [x, -y]), toF = F.toF;
          addRaised({ box: [Math.min(...ws.map((p) => p[0])), Math.min(...ws.map((p) => p[1])), Math.max(...ws.map((p) => p[0])), Math.max(...ws.map((p) => p[1]))],
            h: (x, z) => { const [fx, fz] = toF(x, -z); return fx >= x0 && fx <= x1 && fz >= -0.02 && fz <= zw - 0.2 ? LIFT + 0.004 : null; } }); }
        for (let x = x0 + 0.8; x < x1 - 0.5; x += 1.6 + r() * 1.6) { const d = F.D(x, 0.6 + r() * (zw - 1.4)); addTree('bush', d[0], -d[1], 0.7 + r() * 0.6, { y: LIFT, w: 0.55, tint: leafTint(r() < 0.3 ? '#8a3a40' : '#4e6a34', 0.5) }); }
      }
    }
    // passerella e gradini davanti al negozio sfitto e al passaggio (rialzo percorribile)
    {
      kit.base = P3.M();
      const NS = 4, SD = 0.32;
      kit.box('plaster', '#b9b5ac', -0.1, 0.0, 0, LIFT + 0.08, 0, ZW); // testata sud del muretto
      for (let k = 0; k < NS; k++) { const h = LIFT - ((k + 1) * LIFT) / (NS + 0); const z0 = ZW + k * SD; kit.box('pavers', '#c9b8aa', SX0, SX1, 0, LIFT - (k * LIFT) / NS, z0 - 0.2, z0 + SD - 0.2); void h; }
      for (const x of [SX0 - 0.05, SX1 + 0.05]) { kit.box('metal', GREEN, x - 0.03, x + 0.03, 0, LIFT + 0.95, ZW + NS * SD - 0.3, ZW + NS * SD - 0.24); const g = new THREE.BoxGeometry(0.05, 0.05, NS * SD + 0.4); g.rotateX(Math.atan2(LIFT, NS * SD)); g.translate(x, LIFT + 0.95 - LIFT / 2, ZW + (NS * SD) / 2 - 0.3); kit.add('metal', g, GREEN); }
      // la ringhiera del muretto si apre davanti ai gradini
      kit.box('pavers', '#c9b8aa', SX0, SX1, LIFT, LIFT + 0.002, ZW - 0.2, ZW);
      const toF = P3.toF;
      const inWalk = (x, y) => { const [fx, fz] = toF(x, y); if (fx < -0.1 || fx > 8.26 + 0.1) return null; if (fz >= -PD && fz <= ZW - 0.2 && (fz <= 0 ? fx >= PX0 && fx <= PX1 : true)) return LIFT;
        if (fz > ZW - 0.2 && fz < ZW - 0.2 + NS * SD && fx >= SX0 && fx <= SX1) { const k = Math.floor((fz - (ZW - 0.2)) / SD); return LIFT - (k * LIFT) / NS; } return null; };
      const ws = [P3.D(-0.2, -PD), P3.D(8.4, -PD), P3.D(8.4, ZW + NS * SD), P3.D(-0.2, ZW + NS * SD)].map(([x, y]) => [x, -y]);
      addRaised({ box: [Math.min(...ws.map((p) => p[0])), Math.min(...ws.map((p) => p[1])), Math.max(...ws.map((p) => p[0])), Math.max(...ws.map((p) => p[1]))], h: (x, z) => inWalk(x, -z) });
      // collisioni: muretto con la ringhiera ai lati dei gradini, testata
      col.addPolygon(P3.W([[-0.1, 0], [0.05, 0], [0.05, ZW], [-0.1, ZW]]), 1.6);
      col.addPolygon(P3.W([[0.05, ZW - 0.2], [SX0, ZW - 0.2], [SX0, ZW], [0.05, ZW]]), 1.6);
      col.addPolygon(P3.W([[SX1, ZW - 0.2], [8.26, ZW - 0.2], [8.26, ZW], [SX1, ZW]]), 1.6);
      for (const x of [SX0 - 0.08, SX1 + 0.02]) col.addPolygon(P3.W([[x, ZW], [x + 0.06, ZW], [x + 0.06, ZW + NS * SD], [x, ZW + NS * SD]]), 1.6);
      // passaggio percorribile nel corpo C
      const bdc = B.get(CX_C);
      if (bdc && bdc.collider) {
        const P = bdc.poly.map(([x, y]) => [x, y]);
        const i = P.findIndex(([x, y]) => Math.abs(x + 56.9) < 0.05 && Math.abs(y + 71.1) < 0.05);
        if (i >= 0) {
          const ins = [P3.D(PX1, 0), P3.D(PX1, -PD), P3.D(PX0, -PD), P3.D(PX0, 0)];
          const np = [...P.slice(0, i + 1), ...ins, ...P.slice(i + 1)];
          recollide(bdc, [np.map(([x, y]) => [x, -y])], bdc.collider.height || 9);
        }
      }
    }
    I0();
    // marciapiede davanti al muretto (copre l'erba fino a quello rosso della via)
    pave(P2, -0.7, 13.04, ZW, ZW + 1.6, 0.05, '#a39a90'); pave(P1, 0, 25.06, ZW + 0.72, ZW + 2.3, 0.05, '#a39a90'); pave(P3, -0.5, 8.26, ZW, ZW + 2.0, 0.05, '#a39a90');
    { const d = P1.D(18.0, ZW + 1.25); kit.base = new THREE.Matrix4().makeTranslation(d[0], 0, -d[1]); kit.box('matte', '#e2c43a', -0.3, 0.3, 0, 1.0, -0.3, 0.3); kit.box('matte', '#d0b030', -0.33, 0.33, 1.0, 1.08, -0.33, 0.33); col.addPolygon([[d[0] - 0.3, -d[1] - 0.3], [d[0] + 0.3, -d[1] - 0.3], [d[0] + 0.3, -d[1] + 0.3], [d[0] - 0.3, -d[1] + 0.3]], 1.1); } // bidone giallo
    I0();
  }
  // ======================================================== Centro Padre Nicolini (piazza Mons. Nichele, sulla rotonda della fontana)
  // palazzo bianco a due piani più il mezzanino delle finestrelle, scuri verdi chiusi, portale di pietra col poggiolo a colonnine
  // e la porta-finestra con la lunetta in cotto; ala ovest più bassa e arretrata; fianco su via Giovanni XXIII grigio e macchiato
  const bdN = B.get(NIC);
  if (bdN) {
    const SW = [-82.2, 9.6], SE = [-63.2, 12.5];
    const F = frame(SW, unit(SW, SE)); // facciata sud sulla piazza: x da ovest (0) a est (LN), z verso sud
    const LN = 19.22, DN = 14.4, H = 9.6, H2 = 7.4, WW = 8.7, WZ = 2.22; // ala ovest: x -8.7..0, z -2.22..-14.45
    const WALL = '#efe9da', WALLW = '#ebe6da', PLINTH = '#d9d2c2', GREEN = '#2f4a37', STONE = '#e3dfd3', GREYW = '#a9a79e', GREYLO = '#908f87';
    const NE = F.D(LN, -DN), NW = F.D(0, -DN);
    const Fe = frame(SE, unit(SE, NE)), Fn = frame(NE, unit(NE, NW)), Fw = frame(NW, unit(NW, SW)); // fianco est (x da sud), retro (x da est), fianco ovest (x da nord)
    const WSW = F.D(-WW, -WZ), WNW = F.D(-WW, -DN - 0.05), WNE = F.D(0, -DN - 0.05);
    const Ws = frame(WSW, unit(WSW, F.D(0, -WZ))), Ww = frame(WNW, unit(WNW, WSW)), Wn = frame(WNE, unit(WNE, WNW));
    bodyF(F, [[0.3, -0.3], [LN - 0.3, -0.3], [LN - 0.3, -DN + 0.3], [0.3, -DN + 0.3]], 0, H, WALL);
    // tetti a padiglione di coppi scuri, cornicione sottile con le travette di legno
    hipRoof(kit, 'roof', '#8a5440', { M: F.M(LN / 2, -DN / 2), L: LN, W: DN }, H, { eave: 0.65, pitch: 0.44 }); I0();
    hipRoof(kit, 'roof', '#8f5a44', { M: F.M(-WW / 2, -(WZ + DN) / 2), L: WW, W: DN - WZ }, H2, { eave: 0.55, pitch: 0.44 }); I0();
    const eaves = (Fx, L, h, d = 0.6) => { // cornicione: fascia di intonaco, tavolato e travette marroni, canale di gronda
      kit.base = Fx.M();
      kit.box('matte', '#e6e0d0', -0.05, L + 0.05, h - 0.32, h - 0.1, 0, 0.12);
      kit.box('matte', '#5b4030', -0.3, L + 0.3, h - 0.1, h - 0.04, 0, d);
      for (let x = 0.15; x < L; x += 0.55) kit.box('matte', '#4e3526', x - 0.05, x + 0.05, h - 0.2, h - 0.1, 0.1, d - 0.05);
      kit.box('metal', '#8a6248', -0.3, L + 0.3, h - 0.16, h + 0.02, d - 0.04, d + 0.1);
    };
    // comignoli
    I0(); kit.base = F.M();
    for (const [x, z] of [[16.2, -4.2], [4.5, -9.5]]) { kit.box('plaster', '#d8cfbe', x - 0.35, x + 0.35, H + 1.2, H + 3.3, z - 0.35, z + 0.35); kit.box('roof', '#7d4a38', x - 0.45, x + 0.45, H + 3.3, H + 3.45, z - 0.45, z + 0.45); kit.box('dark', '#4a4440', x - 0.2, x + 0.2, H + 3.45, H + 3.6, z - 0.2, z + 0.2); }
    // pennoni rossi (striscioni triangolari appesi sotto le finestrelle del mezzanino)
    const pennant = (Fx, x, yTop) => {
      kit.base = Fx.M();
      kit.box('metal', '#c9c7c0', x - 0.45, x + 0.45, yTop + 0.02, yTop + 0.05, 0.05, 0.08);
      kit.prism('matte', '#c8262c', [[x - 0.36, yTop], [x + 0.36, yTop], [x + 0.36, yTop - 0.85], [x, yTop - 1.45], [x - 0.36, yTop - 0.85]], 0.06, 0.08);
      tp(Fx.M(), x, yTop - 0.5, 0.085, 0.56, 0.84, tx.pennant);
    };
    // finestra del mezzanino: telaio chiaro, vetro scuro, inferriata a croce
    const attic = (x, y0, w = 0.78, h = 0.56) => { win(x, y0, y0 + h, w, { n: 1, glass: '#2a2e32', frame: '#e8e4da' }); kit.box('metal', '#3a3a38', x - 0.012, x + 0.012, y0, y0 + h, -0.06, -0.04); kit.box('metal', '#3a3a38', x - w / 2, x + w / 2, y0 + h / 2 - 0.012, y0 + h / 2 + 0.012, -0.06, -0.04); surround(x - w / 2, x + w / 2, y0, y0 + h, STONE, 0.1); };

    // --- facciata sud (sei campate; portale nella terza da ovest)
    I0(); kit.base = F.M(); HOLES = [];
    const BX = [1.35, 4.65, 8.05, 11.45, 14.55, 17.75], DX = BX[2];
    for (const x of BX) if (x !== DX) scuri(x, 0.85, 2.8, 1.05, GREEN, { frame: STONE, sillc: '#d6d1c4' });
    // portale di pietra con la porta a vetri (avvisi appesi), gradino, campanelli, targa rossa
    { const a = DX - 0.62, b = DX + 0.62, y1 = 2.75; hole(a, b, 0, y1);
      tp(F.M(), DX, 1.36, -0.14, b - a, y1 - 0.02, tx.glassD);
      for (const x of [a, DX, b]) kit.box('matte', '#2b3a30', x - 0.05, x + 0.05, 0.02, y1, -0.15, -0.08);
      kit.box('matte', '#2b3a30', a, b, y1 - 0.1, y1, -0.15, -0.08); kit.box('matte', '#2b3a30', a, b, 0.02, 0.3, -0.15, -0.08);
      for (const [x, y, w, h] of [[DX - 0.32, 1.45, 0.3, 0.42], [DX + 0.3, 1.5, 0.28, 0.38], [DX - 0.3, 0.95, 0.26, 0.32]]) kit.box('matte', '#f4f3ee', x - w / 2, x + w / 2, y, y + h, -0.08, -0.075);
      kit.box('metal', '#b8b6ae', DX - 0.1, DX - 0.07, 0.95, 1.35, -0.08, -0.03); kit.box('metal', '#b8b6ae', DX + 0.07, DX + 0.1, 0.95, 1.35, -0.08, -0.03);
      kit.box('matte', STONE, a - 0.26, a, 0, y1 + 0.26, 0, 0.1); kit.box('matte', STONE, b, b + 0.26, 0, y1 + 0.26, 0, 0.1);
      kit.box('matte', STONE, a - 0.32, b + 0.32, y1 + 0.1, y1 + 0.32, 0, 0.16); // architrave
      kit.box('matte', '#d8d4c8', a - 0.35, b + 0.35, 0, 0.14, 0, 0.35); // gradino
      kit.box('metal', '#b9b7b0', b + 0.38, b + 0.6, 1.25, 1.6, 0, 0.04); for (let k = 0; k < 4; k++) kit.box('dark', '#2a2a2a', b + 0.44, b + 0.54, 1.3 + k * 0.07, 1.34 + k * 0.07, 0.04, 0.05); // campanelli
      kit.box('matte', '#c8262c', b + 0.75, b + 1.2, 1.7, 2.0, 0, 0.03); kit.box('matte', '#f4f4f0', b + 0.8, b + 1.15, 1.83, 1.87, 0.03, 0.035); // targa rossa
      kit.box('matte', '#efefe9', a - 1.1, a - 0.55, 1.5, 1.9, 0, 0.03); // targa bianca
    }
    // poggiolo di pietra a colonnine sopra il portale, sostenuto da due mensole
    { const a = DX - 0.95, b = DX + 0.95, yb = 3.75, dp = 0.62;
      kit.box('matte', STONE, a, b, yb - 0.16, yb, 0, dp); kit.box('matte', '#d6d2c6', a + 0.05, b - 0.05, yb - 0.24, yb - 0.16, 0, dp - 0.05);
      for (const x of [a + 0.18, b - 0.18]) kit.prism('matte', STONE, [[x - 0.12, yb - 0.24], [x + 0.12, yb - 0.24], [x + 0.12, yb - 0.24 - 0.12], [x + 0.06, yb - 0.85], [x - 0.06, yb - 0.85], [x - 0.12, yb - 0.36]].map(([px, py]) => [px, py]), 0, 0.3);
      kit.box('matte', STONE, a + 0.02, b - 0.02, yb, yb + 0.1, 0.06, dp - 0.04); kit.box('matte', STONE, a - 0.02, b + 0.02, yb + 0.78, yb + 0.9, 0.02, dp);
      const prof = [[0, 0], [0.07, 0], [0.07, 0.05], [0.04, 0.09], [0.05, 0.2], [0.075, 0.34], [0.06, 0.48], [0.035, 0.56], [0.045, 0.62], [0.065, 0.64], [0.065, 0.68], [0, 0.68]].map(([px, py]) => new THREE.Vector2(px, py));
      const bal = (x, z) => { const g = new THREE.LatheGeometry(prof, 8); g.translate(x, yb + 0.1, z); kit.add('matte', g, '#e8e4d9'); };
      for (let x = a + 0.13; x < b - 0.1; x += 0.19) bal(x, dp - 0.25);
      for (const x of [a + 0.13, b - 0.13]) for (let z = 0.15; z < dp - 0.3; z += 0.19) bal(x, z);
      for (const x of [a + 0.05, b - 0.17]) kit.box('matte', STONE, x, x + 0.12, yb + 0.1, yb + 0.78, dp - 0.36, dp - 0.14); // pilastrini
    }
    // porta-finestra coi scuri chiusi e la lunetta in cotto a raggiera sotto l'arco di pietra
    { const w = 1.1, a = DX - w / 2, b = DX + w / 2, y0 = 3.75, y1 = 6.0, R = w / 2;
      scuri(DX, y0, y1, w, GREEN, { frame: STONE });
      const lun = new THREE.Shape(); lun.moveTo(-R, 0); lun.absarc(0, 0, R, Math.PI, 0, true); lun.lineTo(-R, 0);
      const g = new THREE.ExtrudeGeometry(lun, { depth: 0.04, bevelEnabled: false }); g.translate(DX, y1 + 0.1, 0.0); kit.add('glass', g, '#2c2f31');
      for (let k = 0; k <= 8; k++) { const t = (Math.PI * k) / 8, gg = new THREE.BoxGeometry(R - 0.08, 0.035, 0.04); gg.translate((R - 0.08) / 2 + 0.08, 0, 0); gg.rotateZ(t); gg.translate(DX, y1 + 0.1, 0.035); kit.add('matte', gg, '#a4483a'); }
      { const rr = new THREE.Shape(); rr.absarc(0, 0, 0.13, 0, Math.PI, false); rr.lineTo(-0.13, 0); const gg = new THREE.ExtrudeGeometry(rr, { depth: 0.05, bevelEnabled: false }); gg.translate(DX, y1 + 0.1, 0.015); kit.add('matte', gg, '#a4483a'); }
      for (const rad of [R - 0.03, R * 0.62]) { const t = new THREE.TorusGeometry(rad, 0.022, 4, 20, Math.PI); t.translate(DX, y1 + 0.1, 0.035); kit.add('matte', t, '#a4483a'); }
      kit.box('matte', '#a4483a', a, b, y1 + 0.08, y1 + 0.13, 0, 0.05);
      const arc = new THREE.Shape(); arc.moveTo(-R - 0.18, 0); arc.absarc(0, 0, R + 0.18, Math.PI, 0, true); arc.lineTo(R, 0); arc.absarc(0, 0, R, 0, Math.PI, false); arc.lineTo(-R - 0.18, 0);
      const ga = new THREE.ExtrudeGeometry(arc, { depth: 0.07, bevelEnabled: false }); ga.translate(DX, y1 + 0.1, 0); kit.add('matte', ga, STONE);
      kit.box('matte', STONE, DX - 0.1, DX + 0.1, y1 + R + 0.06, y1 + R + 0.34, -0.02, 0.08); // chiave dell'arco
    }
    // piano nobile: due finestre a vetri (scuri aperti dentro la mazzetta) a ovest, scuri chiusi a est
    for (const x of [BX[0], BX[1]]) { win(x, 4.15, 6.0, 1.0, { glass: '#30383d', frame: '#e8e4da', curtain: '#d9d4c8', n: 2 }); surround(x - 0.5, x + 0.5, 4.15, 6.0, STONE, 0.1); for (const sx of [x - 0.5, x + 0.5 - 0.06]) kit.box('slats', GREEN, sx, sx + 0.06, 4.2, 5.95, -0.28, -0.04); }
    for (const x of BX.slice(3)) scuri(x, 4.15, 6.0, 1.05, GREEN, { frame: STONE });
    for (const x of BX) attic(x, 7.65);
    for (const x of [BX[3], BX[4]]) pennant(F, x, 7.55);
    kit.base = F.M();
    pipe(0.2, H - 0.15, '#8a6248'); pipe(LN - 0.2, H - 0.15, '#8a6248');
    lampW(BX[3] + 1.5, 3.3); cable(0.2, LN - 0.2, 3.55);
    band(F.M(), 0, LN, -0.1, H, WALL); band(F.M(), 0, LN, -0.1, 0.45, PLINTH, 0, 0.02);
    eaves(F, LN, H);

    // --- fianco est su via Giovanni XXIII: intonaco grigio colato, zoccolo più scuro, poche aperture
    kit.base = Fe.M(); HOLES = [];
    const LE = DN;
    scuri(4.6, 0.65, 2.75, 1.3, GREEN, { frame: '#dcd8cc', sillc: '#c9c4b6' });
    { const a = 8.0, b = 8.95; hole(a, b, 0, 2.3); kit.box('matte', '#2b3a30', a, b, 0.02, 2.3, -0.12, -0.08); kit.box('metal', '#b9b7b0', b - 0.14, b - 0.1, 1.0, 1.15, -0.08, -0.04); surround(a, b, 0, 2.3, '#dcd8cc', 0.14); kit.box('matte', '#cfcabd', a - 0.2, b + 0.2, 0, 0.12, 0, 0.3); }
    win(10.1, 1.5, 2.25, 0.5, { n: 1, glass: '#2a2e32', frame: '#dcd8cc', surround: '#dcd8cc' });
    for (const x of [4.6, 9.6, 12.6]) scuri(x, 4.15, 5.85, 1.0, GREEN, { frame: '#dcd8cc', sillc: '#c9c4b6' });
    for (const x of [4.6, 9.6]) attic(x, 7.65, 0.7, 0.52);
    kit.base = Fe.M(); ac(12.4, 2.6); meter(1.2, 0.7, 0.45, 0.6, '#b8b4a8'); kit.box('matte', '#c9c5b8', 5.4, 5.6, 2.9, 3.05, 0, 0.12); // staffa
    pipe(LE - 0.2, H - 0.15, '#7c6a58');
    band(Fe.M(), 0.3, LE - 0.3, -0.1, H, GREYW); band(Fe.M(), 0.3, LE - 0.3, -0.1, 1.2, GREYLO, 0, 0.015);
    for (const [x0, x1, y0] of [[0.6, 2.4, 6.2], [6.5, 8.6, 5.9], [10.8, 13.6, 6.5], [2.2, 3.6, 2.9]]) kit.box('plaster', '#9d9b93', x0, x1, y0, H - 0.3, 0, 0.012); // colature scure sotto la gronda
    eaves(Fe, LE, H);

    // --- retro (in parte addossato al corpo a nord) e fianco ovest sopra l'ala
    kit.base = Fn.M(); HOLES = [];
    for (const x of [2.5, 6.0, 13.0, 16.6]) { scuri(x, 4.15, 5.8, 0.95, GREEN, { frame: STONE }); attic(x, 7.65, 0.7, 0.5); }
    for (const x of [13.0, 16.6]) scuri(x, 0.9, 2.6, 0.95, GREEN, { frame: STONE });
    band(Fn.M(), 0.3, LN - 0.3, -0.1, H, WALLW); eaves(Fn, LN, H);
    kit.base = Fw.M(); HOLES = [];
    scuri(DN - 1.1, 4.15, 5.8, 0.9, GREEN, { frame: STONE }); attic(DN - 1.1, 7.65, 0.7, 0.5); scuri(DN - 1.1, 0.9, 2.6, 0.9, GREEN, { frame: STONE });
    band(Fw.M(), 0.3, DN - WZ, H2 - 0.4, H, WALLW); band(Fw.M(), DN - WZ, DN - 0.3, -0.1, H, WALLW); eaves(Fw, DN, H);

    // --- ala ovest: due piani bassi e finestrelle, porta verde
    const bdW = B.get(NIC_W);
    if (bdW) {
      bodyF(F, [[-WW + 0.3, -WZ - 0.3], [0, -WZ - 0.3], [0, -DN + 0.25], [-WW + 0.3, -DN + 0.25]], 0, H2, WALLW);
      kit.base = Ws.M(); HOLES = [];
      const WX = [1.25, 3.45, 5.5, 7.5];
      { const a = WX[0] - 0.5, b = WX[0] + 0.5; hole(a, b, 0, 2.5); kit.box('matte', GREEN, a, b, 0.02, 2.5, -0.12, -0.08); for (let y = 0.3; y < 2.4; y += 0.35) kit.box('matte', '#26402f', a + 0.06, b - 0.06, y, y + 0.03, -0.08, -0.07); kit.box('metal', '#b9b7b0', b - 0.15, b - 0.11, 1.0, 1.15, -0.08, -0.04); surround(a, b, 0, 2.5, STONE, 0.16); kit.box('matte', '#d8d4c8', a - 0.25, b + 0.25, 0, 0.12, 0, 0.3); }
      for (const x of WX.slice(1)) scuri(x, 0.85, 2.55, 0.95, GREEN, { frame: STONE });
      for (const x of WX) { scuri(x, 3.6, 5.2, 0.92, GREEN, { frame: STONE }); attic(x, 5.95, 0.62, 0.5); }
      kit.base = Ws.M(); pipe(0.2, H2 - 0.15, '#8a6248');
      band(Ws.M(), 0, WW, -0.1, H2, WALLW); band(Ws.M(), 0, WW, -0.1, 0.45, PLINTH, 0, 0.02); eaves(Ws, WW, H2, 0.5);
      kit.base = Ww.M(); HOLES = [];
      const LW = DN + 0.05 - WZ;
      for (const x of [3.0, 7.5]) { scuri(x, 3.6, 5.1, 0.85, GREEN, { frame: STONE }); scuri(x, 0.9, 2.4, 0.85, GREEN, { frame: STONE }); }
      kit.base = Ww.M(); meter(10.6, 0.6, 0.5, 0.7, '#b9b5a9');
      band(Ww.M(), 0.25, LW - 0.3, -0.1, H2, WALLW); band(Ww.M(), 0.25, LW - 0.3, -0.1, 0.45, PLINTH, 0, 0.02); eaves(Ww, LW, H2, 0.5);
      kit.base = Wn.M(); HOLES = [];
      band(Wn.M(), 0, WW - 0.3, -0.1, H2, WALLW); eaves(Wn, WW, H2, 0.5);
      bdW.h = HEIGHTS[NIC_W]; if (bdW.collider) bdW.collider.height = bdW.h;
    }
    I0();
    // lastricato fino al muro (al posto della striscia d'erba) e cestino accanto al portale
    pave(F, -0.4, LN + 0.4, 0, 1.4, 0.05, '#a59c92'); pave(Ws, -0.2, WW, 0, 1.2, 0.05, '#a59c92');
    pave(F, -WW, LN + 0.4, 1.4, 6.5, 0.035, '#ab9f9c'); pave(Ws, -0.2, WW, 1.2, WZ + 1.4, 0.035, '#ab9f9c'); // porfido della piazza fino al muro (sotto quello della piazza dove si sovrappone)
    { const d = F.D(DX + 1.6, 0.45); kit.base = new THREE.Matrix4().makeTranslation(d[0], 0, -d[1]); const g = new THREE.CylinderGeometry(0.22, 0.2, 0.75, 12); g.translate(0, 0.42, 0); kit.add('metal', g, '#6c6f70'); kit.box('metal', '#5a5d5e', -0.04, 0.04, 0, 0.8, -0.04, 0.04); col.addPolygon([[d[0] - 0.25, -d[1] - 0.25], [d[0] + 0.25, -d[1] - 0.25], [d[0] + 0.25, -d[1] + 0.25], [d[0] - 0.25, -d[1] + 0.25]], 1.0); }
    I0();
    bdN.h = HEIGHTS[NIC]; if (bdN.collider) bdN.collider.height = bdN.h;
  }
  // ======================================================== piazza Mons. Nichele: due file di platani capitozzati nel riquadro lastricato
  // (tronchi nodosi bassi con le teste a pugno e la chioma compatta dei getti dell'anno; griglia di ghisa al piede)
  {
    const Q = [[-142.9, -21.6], [-121, -16.5], [-121, -33.5], [-142.5, -33.5]]; // spigoli interni del riquadro (NO, NE, SE, SO), dati
    const at = (u, v) => { const n = [Q[0][0] + (Q[1][0] - Q[0][0]) * u, Q[0][1] + (Q[1][1] - Q[0][1]) * u], so = [Q[3][0] + (Q[2][0] - Q[3][0]) * u, Q[3][1] + (Q[2][1] - Q[3][1]) * u]; return [n[0] + (so[0] - n[0]) * v, n[1] + (so[1] - n[1]) * v]; };
    const rt = mulberry(7798);
    for (const v of [0.26, 0.74]) for (const u of [0.18, 0.395, 0.605, 0.82]) {
      const [x, y] = at(u + (rt() - 0.5) * 0.03, v);
      addTree('pollard', x, -y, 5.4 + rt() * 0.9, { w: 0.75 + rt() * 0.1, tint: leafTint('#6e9a44', 0.66) });
      I0(); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y);
      kit.box('dark', '#2c2b29', -0.65, 0.65, 0.03, 0.06, -0.65, 0.65); // griglia di ghisa
      for (let k = -0.5; k <= 0.5; k += 0.125) { kit.box('metal', '#3e3c38', k - 0.02, k + 0.02, 0.06, 0.075, -0.62, 0.62); }
      kit.box('matte', '#bdb6aa', -0.72, 0.72, 0.02, 0.07, -0.72, -0.65); kit.box('matte', '#bdb6aa', -0.72, 0.72, 0.02, 0.07, 0.65, 0.72); kit.box('matte', '#bdb6aa', -0.72, -0.65, 0.02, 0.07, -0.65, 0.65); kit.box('matte', '#bdb6aa', 0.65, 0.72, 0.02, 0.07, -0.65, 0.65);
      I0(); col.addPolygon([[x - 0.3, -y - 0.3], [x + 0.3, -y - 0.3], [x + 0.3, -y + 0.3], [x - 0.3, -y + 0.3]], 4);
    }
  }
  I0();
}
