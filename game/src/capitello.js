// Fine di via Dante e capitello della Madonna: le case una per una (rilievo Street View aprile 2025, punti c00-c16).
//  Lato est di via Dante, da nord:
//  - 38  orto recintato con la rete sul cordolo, siepi, telo ombreggiante verde e baracche col tetto ondulato
//  - 40  casa grigio chiaro a due piani col sottotetto: aiuola rialzata di cemento coi cipressi a cono e le agavi, lastricato
//        a opus incertum, paracarri bianchi e rossi, scuri color ambra, cancello d'ottone, balcone lungo con la ringhiera
//        nera e i vasi, portafinestra centrale a quadretti; a nord il cortile in ghiaia col cancello marrone
//  - 41  ala rossa col tetto di coppi: finestrone in ferro a quadri sopra il posto auto aperto, lesene di ciottoli di fiume;
//        dietro i rustici
//  - 39, 42  case in seconda fila
//  - 43  casa grigia a due piani col cornicione a mensole: piano terra in travertino, due vetrine (centro estetico con
//        il logo rosa), portoncino di legno "21", mensole di ferro per l'insegna, avvolgibili bianchi
//  - 45  palazzina a tre piani: striscia di vetrocemento, balcone a parapetto pieno con la tenda a righe, avvolgibili
//        arancio, porta a quadretti crema, porta bianca col triangolo, bandoni marroni sotto la pensilina di coppi
//  - 47  schiera bianca a due piani: bandoni, porta vetrata con le tende, finestra a tre luci, tende marroni, targa
//  - 44, 46, 48  corpi dietro la schiera (48: timpano bianco con la parabola)
//  - 49  casa d'angolo: lato bianco col portone grigio vetrato, timpano beige con la scala esterna di cemento, la tenda
//        bianca e la tettoia ondulata, recinto a paletti grigi con il cartello VENDESI; negozio di abbigliamento sul
//        fronte di via Barina con la colonna, il balconcino e la tenda grigia
//  Lato sud davanti al capitello (via Tito Livio e inizio di via Barina), da ovest:
//  - 57  casa bianca coi due oculi ovali sotto la gronda, scuri verdi
//  - 55  casa crema a due piani: portoncino di legno, avvolgibile arancio, scuri e porta verdi, pensilina di coppi
//  - 54  casa alta crema scrostata con gli avvolgibili arancio
//  - 50  casa salmone col sottoportico ad arco verso la corte, vetrine ad arco della pasticceria e del panificio,
//        insegna ovale scura, comignoli in coppia, rastrelliere
//  - 51, 52  palazzina gialla a tre piani coi riquadri bianchi sotto le finestre, inferriate, scuri verdi
//  - 53  palazzina bianca gemella coi riquadri gialli e il tetto di coppi rossi verso via Trutta
//  - 56  casa bianca nella corte dietro il sottoportico
// Scritte generiche, nessun marchio (solo nomi di vie).
import * as THREE from 'three';
import { DETAILED, SPEC_H, boxPolyRot, mulberry } from './landmarks.js';
import { addTree, leafTint } from './trees.js';
import { I, geo, shade, extrude, roof, flatRoof, chimney, antenna, fence, gate, pier, hedgeLine, pipe, ac, surface, rail, balcony, lampW, garage } from './casekit.js';
import { frame, fac, span, wn_, fr_, sdoor } from './velokit.js';
import { makeCarModel, addStaticCar } from './vehicle.js';
import { obF, W_, rw, wd, plain, corbels, archRing, satDish, shedRoof, dropAwning, recollide } from './dantesud.js';
import { awn, oculus, storefront, bollard, signPole } from './farmacia.js';

export const CP = {
  H38: 367674082, H40: 367673182, H41: 367670097, H39: 367675997, H42: 367675358, H43: 367675249, H44: 367674289, H45: 367673250,
  H46: 367673176, H47: 367675858, H48: 367674527, H49: 367674873, H50: 367675985, H51: 367674650, H52: 367670830, H53: 367674311,
  H54: 367670859, H55: 367673768, H56: 367676263, H57: 367675264,
};
const HGT = { H38: 2.6, H40: 8.3, H41: 6.4, H39: 6.6, H42: 8.4, H43: 8.0, H44: 6.4, H45: 10.3, H46: 7.2, H47: 7.8, H48: 9.2, H49: 8.6, H50: 8.2, H51: 10.4, H52: 10.4, H53: 10.3, H54: 10.2, H55: 7.0, H56: 8.0, H57: 8.6 };
for (const [k, id] of Object.entries(CP)) { DETAILED.add(id); SPEC_H.set(id, HGT[k]); }

// ---------------------------------------------------------------- terne
// via Dante (lato est): u verso sud lungo il fronte, v verso est (dentro le case); la facciata su strada è a v = 0 (fac k 0)
const F40 = frame([32.9, -451.4], -1.3941);
const F43 = frame([36.0, -473.7], -1.4083);
const FD = frame([38.0, -485.9], -1.41);
// lato sud (via Tito Livio, via Barina): u verso est, v verso nord; la facciata su strada è a v massimo (fac k 2)
const FS = frame([19.8, -533.9], 0.12);
const F51 = frame([42.5, -531.0], 0.0);
const F54 = frame([15.5, -535.3], 0.325);
const F57 = frame([4.2, -539.5], 0.388);

// ---------------------------------------------------------------- colori
const WF = '#f4f3ef', SILL = '#e9e5dc', ROOFG = '#77726c', ROOFB = '#6f625a', ROOFR = '#a9573c', GUT = '#8a8e90';
const ORG = '#c8693e', BRN = '#8e5f45', GRN = '#2f5a42', GRN2 = '#3d6a4c';

// ---------------------------------------------------------------- texture (scritte generiche)
function textures(canvasTex) {
  const r = mulberry(5251);
  const labels = new Map(), label = (text, o = {}) => { const k = text + JSON.stringify(o); if (!labels.has(k)) labels.set(k, canvasTex(o.w ?? 512, o.h ?? 96, (g, w, h) => { g.fillStyle = o.bg ?? '#f2f0ea'; g.fillRect(0, 0, w, h); if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); } g.fillStyle = o.fg ?? '#222'; g.font = o.font ?? 'bold 46px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); })); return labels.get(k); };
  const script = (g, t, x, y, px, col = '#ffffff') => { g.save(); g.fillStyle = col; g.font = `italic bold ${px}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x, y); g.rotate(-0.06); g.fillText(t, 0, 0); g.restore(); };
  const glassBg = (g, w, h, c0 = '#4a5258', c1 = '#1e2226') => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, c0); bg.addColorStop(1, c1); g.fillStyle = bg; g.fillRect(0, 0, w, h); };
  const sheen = (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.05, h); g.lineTo(-w * 0.15, h); g.fill(); };
  // insegna ovale scura su intonaco salmone (pasticceria e panificio)
  const oval = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#e2a07c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2c2e30'; g.beginPath(); g.ellipse(w / 2, h / 2, 246, 120, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#cfc6b4'; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h / 2, 230, 106, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#f2ede2'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '18px Georgia'; g.fillText('PANE  ·  DOLCI  ·  CAFFÈ', w / 2, 70);
    g.font = 'bold 62px Georgia'; g.fillText('Pasticceria', w / 2, 134);
    g.font = 'italic 20px Georgia'; g.fillText('forno artigiano', w / 2, 188);
  });
  // vetrina del panificio: pellicola decorata a mosaico blu e giallo, scritta corsiva bianca
  const panWin = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#3a4248', '#161a1e');
    const cols = ['#2a5aa8', '#f0c43a', '#f4f0e6', '#3a8ac8', '#e8e0c8', '#1e3a78'];
    for (let y = 96; y < h - 46; y += 26) for (let x = 20 + ((y / 26) % 2) * 13; x < w - 20; x += 26) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, 23, 23); }
    g.fillStyle = 'rgba(20,24,28,0.55)'; g.fillRect(150, 150, 210, 120);
    for (let k = 0; k < 6; k++) { g.fillStyle = ['#c8954a', '#b07a38', '#e0b870'][k % 3]; g.beginPath(); g.ellipse(180 + k * 30, 240, 14, 9, 0, 0, 7); g.fill(); }
    script(g, 'Panificio', w / 2, 50, 64);
    g.fillStyle = '#f4f2ec'; g.fillRect(0, h - 40, w, 40); g.fillStyle = '#2a5aa8'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('PANE FRESCO OGNI GIORNO', w / 2, h - 14);
    sheen(g, w, h);
  });
  // vetrina della pasticceria: banco coi dolci e le torte, scritta corsiva, cartellini bianchi
  const pastWin = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#5a5048', '#1e1a18');
    g.fillStyle = '#d8c8a8'; for (const y of [150, 230]) g.fillRect(30, y, w - 60, 8);
    for (const y of [150, 230]) for (let x = 40; x < w - 50; x += 40) { g.fillStyle = ['#f4e8d0', '#8a4a2a', '#e8b0b8', '#f0d890', '#6a3a22'][Math.floor(r() * 5)]; g.beginPath(); g.arc(x + 15, y - 14, 15, Math.PI, 0); g.fill(); }
    for (let k = 0; k < 4; k++) { const x = 60 + k * 110; g.fillStyle = '#f6f0e4'; g.fillRect(x, 260, 70, 40); g.fillStyle = ['#c8586a', '#e8c070', '#7a4a2a', '#f0e0c0'][k]; g.fillRect(x + 4, 252, 62, 14); }
    script(g, 'Pasticceria', w / 2, 52, 60);
    g.fillStyle = '#f4f2ec'; g.fillRect(28, h - 58, 120, 34); g.fillRect(w - 148, h - 58, 120, 34);
    g.fillStyle = '#5a3a2a'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.fillText('DOLCI', 88, h - 35); g.fillText('CAFFÈ', w - 88, h - 35);
    sheen(g, w, h);
  });
  const empty = canvasTex(512, 384, (g, w, h) => { glassBg(g, w, h, '#5c6064', '#24282a'); g.fillStyle = '#7a7e80'; g.fillRect(0, h * 0.72, w, h * 0.28); sheen(g, w, h); });
  const affitta = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#5c6064', '#24282a'); g.fillStyle = '#7a7e80'; g.fillRect(0, h * 0.72, w, h * 0.28);
    g.fillStyle = '#f6f6f2'; g.fillRect(170, 150, 170, 110); g.fillStyle = '#c8202a'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('AFFITTASI', 255, 196);
    g.fillStyle = '#555'; g.font = '16px Arial'; g.fillText('locale commerciale', 255, 228); sheen(g, w, h);
  });
  // centro estetico: sala chiara, logo rosa a spirale e scritta adesiva
  const estetica = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#b9c2c6', '#7e888c');
    g.fillStyle = '#e8ecec'; g.fillRect(0, h * 0.7, w, h * 0.3);
    g.strokeStyle = '#d8508a'; g.lineWidth = 9; g.beginPath(); for (let a = 0; a < 14; a += 0.1) { const rr = 8 + a * 6.5, x = 170 + Math.cos(a) * rr, y = 180 + Math.sin(a) * rr * 0.8; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.fillStyle = '#d8508a'; g.font = 'italic bold 52px Georgia'; g.textAlign = 'center'; g.fillText('Estetica', 330, 170);
    g.font = '22px Arial'; g.fillText('centro benessere', 330, 210); sheen(g, w, h);
  });
  const bright = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#c4cacc', '#8c9496'); g.fillStyle = '#eef0f0'; g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = '#f8f8f6'; g.fillRect(60, 200, 150, 70); g.fillStyle = '#3a3a3c'; g.fillRect(290, 190, 60, 90); g.fillRect(380, 190, 60, 90); sheen(g, w, h);
  });
  // negozio di abbigliamento: manichini con gli abiti, pianta, cartellini
  const moda = canvasTex(512, 384, (g, w, h) => {
    glassBg(g, w, h, '#d8d0c4', '#a89c8c');
    g.fillStyle = '#eee8de'; g.fillRect(0, h * 0.78, w, h * 0.22);
    g.fillStyle = '#4a6a3a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(70 + Math.sin(k) * 26, 120 + k * 14, 20, 8, k, 0, 7); g.fill(); } g.fillStyle = '#6a5038'; g.fillRect(64, 300, 14, 40);
    for (const [x, c1, c2] of [[220, '#7a5038', '#f2ece2'], [360, '#f2ece2', '#2a2a2a']]) {
      g.fillStyle = '#f2efe8'; g.beginPath(); g.arc(x, 70, 18, 0, 7); g.fill();
      g.fillStyle = c1; g.beginPath(); g.moveTo(x - 34, 100); g.lineTo(x + 34, 100); g.lineTo(x + 58, 300); g.lineTo(x - 58, 300); g.fill();
      g.fillStyle = c2; for (let k = 0; k < 40; k++) g.fillRect(x - 40 + r() * 80, 120 + r() * 170, 5, 5);
      g.fillStyle = '#c8c0b4'; g.fillRect(x - 3, 300, 6, 40);
    }
    g.fillStyle = '#f6f4ee'; g.fillRect(430, 250, 50, 30); sheen(g, w, h);
  });
  const curtain = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9d1c4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(80,90,80,0.22)'; g.fillRect(x, 0, 5, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 8, 0, 4, h); } });
  const pebble = canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = '#5c5a56'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 520; k++) { const v = 90 + Math.floor(r() * 120); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.ellipse(r() * w, r() * h, 4 + r() * 6, 3 + r() * 4, r() * 3, 0, 7); g.fill(); }
  });
  const vendesi = canvasTex(256, 192, (g, w, h) => {
    g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.fillText('VENDESI', w / 2, 70);
    g.fillRect(24, 100, w - 48, 64); g.fillStyle = '#c8202a'; g.font = 'bold 26px Arial'; g.fillText('info in agenzia', w / 2, 142);
  });
  const passo = canvasTex(192, 288, (g, w, h) => {
    g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3202a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#c3202a'; g.beginPath(); g.arc(w / 2, 82, 54, 0, 7); g.fill(); g.fillStyle = '#2a5aa8'; g.beginPath(); g.arc(w / 2, 82, 42, 0, 7); g.fill();
    g.strokeStyle = '#c3202a'; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2 - 30, 52); g.lineTo(w / 2 + 30, 112); g.stroke();
    g.fillStyle = '#222'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('PASSO', w / 2, 175); g.fillText('CARRABILE', w / 2, 202); g.font = 'bold 34px Arial'; g.fillText('0-24', w / 2, 250);
  });
  const flag = canvasTex(256, 256, (g, w, h) => { // lastricato a opus incertum
    g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) { const cx = r() * w, cy = r() * h, n = 5 + Math.floor(r() * 3), rr = 14 + r() * 16, v = 170 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.4, d = rr * (0.7 + r() * 0.3); i ? g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) : g.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.fill(); }
  });
  return { label, oval, panWin, pastWin, empty, affitta, estetica, bright, moda, curtain, pebble, vendesi, passo, flag };
}

// ---------------------------------------------------------------- aiuti di facciata (terna di facciata: x lungo il muro, y su, z fuori)
// finestra coi riquadri in rilievo sotto (palazzine di via Barina): incassata, scuri verdi, pannello colorato sotto
function boxWin(kit, x, y, w, h, panel, o = {}) {
  kit.box('dark', '#20262a', x - w / 2, x + w / 2, y, y + h, 0, 0.01);
  kit.box('glass', '#3a4650', x - w / 2 + 0.06, x + w / 2 - 0.06, y + 0.06, y + h - 0.06, 0.01, 0.02);
  kit.box('matte', WF, x - 0.03, x + 0.03, y, y + h, 0.01, 0.03);
  for (const sx of [-1, 1]) kit.box('matte', WF, x + sx * w / 2 - (sx > 0 ? 0.06 : 0), x + sx * w / 2 + (sx < 0 ? 0.06 : 0), y, y + h, 0.01, 0.03);
  if (o.shut) { kit.box('matte', GRN, x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.03, y + h - 0.03, 0.012, 0.05); for (let yy = y + 0.1; yy < y + h - 0.05; yy += 0.08) kit.box('matte', shade(GRN, 0.75), x - w / 2 + 0.07, x + w / 2 - 0.07, yy - 0.012, yy, 0.05, 0.058); }
  if (o.grate) { for (let xx = x - w / 2 + 0.1; xx < x + w / 2 - 0.04; xx += 0.12) kit.box('metal', '#e8e8e4', xx - 0.012, xx + 0.012, y, y + h, 0.05, 0.075); for (const yy of [y + 0.15, y + h / 2, y + h - 0.15]) kit.box('metal', '#e8e8e4', x - w / 2, x + w / 2, yy - 0.014, yy + 0.014, 0.05, 0.08); }
  if (o.rail) rail(kit, x - w / 2 + 0.02, x + w / 2 - 0.02, y + 0.05, 0.06, 1.0, '#e8e8e4', 'bars', { step: 0.11 });
  kit.box('matte', SILL, x - w / 2 - 0.02, x + w / 2 + 0.02, y - 0.05, y, 0, 0.06);
  if (panel) kit.box('matte', panel, x - w / 2 - 0.08, x + w / 2 + 0.08, y - 1.0, y - 0.08, 0, 0.025); // riquadro di colore sotto la finestra
}
// apertura ad arco a tutto sesto con la mostra in pietra chiara e la texture dentro (vetrina, porta, finestra)
function arched(kit, tp, x, y, w, h, o = {}) {
  const r = w / 2, hr = h - r, S = o.stone ?? '#ece6da';
  kit.box('dark', '#1a1d20', x - r, x + r, y, y + hr, 0, 0.012); geo(kit, 'dark', new THREE.CircleGeometry(r, 18, 0, Math.PI), '#1a1d20', x, y + hr, 0.012);
  if (o.map) { tp(kit.base, x, y + hr / 2 + 0.04, 0.03, w - 0.16, hr - 0.08, o.map); geo(kit, 'glass', new THREE.CircleGeometry(r - 0.08, 18, 0, Math.PI), o.lunette ?? '#2e3438', x, y + hr, 0.03); }
  if (o.door) { kit.box('matte', o.door, x - r + 0.06, x + r - 0.06, y, y + hr, 0.012, 0.04); geo(kit, 'glass', new THREE.CircleGeometry(r - 0.08, 18, 0, Math.PI), '#2a3238', x, y + hr, 0.03); kit.box('metal', '#c9c9c4', x + r - 0.22, x + r - 0.18, y + 0.95, y + 1.1, 0.04, 0.08); }
  if (o.frame) { kit.box('metal', o.frame, x - r + 0.04, x + r - 0.04, y + hr - 0.03, y + hr + 0.03, 0.03, 0.05); kit.box('metal', o.frame, x - 0.03, x + 0.03, y, y + hr, 0.03, 0.05); for (const sx of [-1, 1]) kit.box('metal', o.frame, x + sx * (r - 0.08) - 0.04, x + sx * (r - 0.08) + 0.04, y, y + hr, 0.012, 0.05); kit.box('metal', o.frame, x - r + 0.04, x + r - 0.04, y, y + 0.08, 0.012, 0.05); }
  for (const sx of [-1, 1]) kit.box('matte', S, x + sx * r - (sx > 0 ? 0 : 0.16), x + sx * r + (sx > 0 ? 0.16 : 0), y, y + hr, 0, 0.05);
  archRing(kit, x, y + hr, r, 0.16, S, 0, 0.05);
  if (!o.door && o.sill !== false) kit.box('matte', S, x - r - 0.16, x + r + 0.16, y - 0.1, y, 0, 0.1);
}
// avvolgibile di negozio (bandone) chiuso col cassonetto, x0..x1, alto h
function shopShutter(kit, x0, x1, h, col = BRN, y0 = 0.05) {
  kit.box('dark', '#202326', x0, x1, y0, y0 + h, 0, 0.01);
  kit.box('matte', col, x0 + 0.02, x1 - 0.02, y0 + 0.02, y0 + h, 0.01, 0.035);
  for (let y = y0 + 0.12; y < y0 + h; y += 0.1) kit.box('matte', shade(col, 0.78), x0 + 0.02, x1 - 0.02, y - 0.012, y, 0.035, 0.042);
  kit.box('matte', shade(col, 0.7), x0 + 0.02, x1 - 0.02, y0 + 0.02, y0 + 0.08, 0.035, 0.05);
  for (const x of [x0, x1 - 0.05]) kit.box('metal', '#9a9ea2', x, x + 0.05, y0, y0 + h, 0.0, 0.05);
}
// pensilina di coppi a sbalzo sopra i negozi (x0..x1, alla quota y, sporgenza d)
function tileLedge(kit, x0, x1, y, d, col = '#6a5e56') {
  kit.box('matte', '#e8e6e0', x0, x1, y - 0.14, y, 0, d); // soletta
  const g = new THREE.BoxGeometry(x1 - x0 + 0.1, 0.06, d + 0.12); g.rotateX(0.22); geo(kit, 'roof', g, col, (x0 + x1) / 2, y + 0.06, (d + 0.12) / 2);
  for (let x = x0 + 0.1; x < x1; x += 0.22) kit.box('roof', shade(col, 0.88), x - 0.05, x + 0.05, y + 0.02, y + 0.09, d - 0.02, d + 0.1); // testa dei coppi
}
// targa stradale o numero civico (texture)
function plaque(tp, tx, M, x, y, text, w = 0.6, h = 0.3, o = {}) { tp(M, x, y, 0.03, w, h, tx.label(text, { bg: '#f6f4ee', fg: '#1e1e1e', border: '#1e1e1e', font: 'bold 40px Georgia', ...o })); }

// ======================================================================== costruzione
export function buildCapitello({ kit, scene, world, col, texPlane, canvasTex }) {
  const B = new Map(world.map.buildings.map((b) => [b.id, b]));
  const o = { world, scene }, rnd = mulberry(5309);
  const tp = (M, x, y, z, w, h, map, opt) => texPlane(scene, { M }, x, y, z, w, h, map, opt || {});
  const tx = textures(canvasTex);
  const tree = (sp, x, y, H, w, c, light = 0.55, solid = true) => { addTree(sp, x, -y, H, { w, tint: leafTint(c, light) }); if (solid && sp !== 'bush') col.addPolygon(boxPolyRot(x, -y, 0.25, 0.25, 0), 3); };
  const bush = (x, y, h, w, c, light = 0.55) => addTree('bush', x, -y, h, { w, tint: leafTint(c, light) });
  const car = (x, y, hd, color, type) => { const m = makeCarModel(color, type); m.position.set(x, 0.06, -y); m.rotation.y = hd; addStaticCar(m); col.addPolygon(boxPolyRot(x, -y, 0.95, 2.1, hd), 1.4); };
  const done = (k, polys) => { const bd = B.get(CP[k]); recollide(col, bd, polys.map(W_), HGT[k]); if (bd) bd.h = HGT[k]; };
  const flat = (F, u0, u1, v0, v1, y0, y1, c, mat = 'matte') => { kit.base = F.M; kit.box(mat, c, u0, u1, y0, y1, -v1, -v0); I(kit); };
  const at = (F, u, v) => F.p(u, v);
  // cipresso potato a cono (siepe del giardino davanti)
  const cone = (x, y, h, r = 0.32, c = '#2f4a2c') => { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.ConeGeometry(r, h, 10); g.translate(0, h / 2 + 0.35, 0); kit.add('leaf', g, c); kit.box('matte', '#5a4430', -0.04, 0.04, 0.3, 0.45, -0.04, 0.04); I(kit); };
  // agave: rosetta di foglie a lancia grigio-verdi
  const agave = (x, y, s = 1) => { kit.base = new THREE.Matrix4().makeTranslation(x, 0.4, -y); for (let k = 0; k < 11; k++) { const a = k * 2.4, g = new THREE.BoxGeometry(0.09 * s, 0.75 * s, 0.03); g.translate(0, 0.37 * s, 0); g.rotateX(0.35 + (k % 3) * 0.25); g.rotateY(a); kit.add('leaf', g, '#7f9c8c'); } I(kit); };
  // fioriera in cotto con i fiori
  const pot = (x, y, c = '#c0303a', h = 0.4) => { kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.2, 0.15, h, 10); g.translate(0, h / 2, 0); kit.add('matte', g, '#b5643c'); I(kit); bush(x, y, h + 0.35, 0.45, c, 0.65); };
  // rastrelliera a archetti
  const rack = (F, u, v, n = 5, along = 0.55) => { kit.base = F.M; for (let k = 0; k < n; k++) { const g = new THREE.TorusGeometry(0.3, 0.02, 4, 10, Math.PI); g.rotateY(Math.PI / 2); g.translate(u + k * along, 0.06, -v); kit.add('metal', g, '#9aa0a5'); } kit.box('metal', '#9aa0a5', u - 0.05, u + (n - 1) * along + 0.05, 0.02, 0.06, -v - 0.32, -v + 0.32); I(kit); };

  // ==================================================== 38: orto recintato e baracche (via Dante, prima della casa grigia)
  {
    const P = B.get(CP.H38)?.poly ?? [[45.2, -439.9], [42.5, -440.6], [41.3, -435.3], [40.0, -435.8], [38.4, -428.9], [43.4, -428.3]];
    extrude(kit, P, 0, 2.2, 'matte', '#9a958a');
    // tetto in lamiera ondulata grigia a una falda (sale verso est)
    shedRoof(kit, F40, -21.2, -9.0, 9.2, 14.6, 2.25, 2.55, '#8c8f90');
    for (const [u, v0, v1] of [[-20.0, 9.4, 14.4], [-14.2, 9.8, 14.4], [-10.0, 11.2, 14.1]]) flat(F40, u - 0.04, u + 0.04, v0, v1, 0, 2.3, '#6a5a48'); // montanti di legno sulle testate
    // telo ombreggiante verde scuro sulla rete, davanti alle baracche
    kit.base = F40.M; kit.box('matte', '#2a3a2e', -21.6, -6.5, 0, 1.8, -8.2, -8.15); for (let u = -21.5; u < -6.4; u += 2.5) kit.box('metal', '#6a6e70', u - 0.03, u + 0.03, 0, 1.9, -8.25, -8.1); I(kit);
    col.addPolygon(W_([at(F40, -21.6, 8.15), at(F40, -6.5, 8.15), at(F40, -6.5, 8.25), at(F40, -21.6, 8.25)]), 1.8);
    // orto: prato, terra smossa, cespugli, alberelli; rete verde sul cordolo lungo la via, siepe di lauro dentro
    surface(o, [at(F40, -22, -2.1), at(F40, -4.4, -2.1), at(F40, -4.4, 8.1), at(F40, -22, 8.1)], 'grass', 0.05);
    surface(o, [at(F40, -15, 1.0), at(F40, -11.5, 1.0), at(F40, -11.5, 4.0), at(F40, -15, 4.0)], 'soil', 0.07);
    fence(kit, col, [at(F40, -4.4, -2.3), at(F40, -22.2, -2.3)], 'chain', { kerb: { h: 0.35, col: '#bdb8ae' }, h: 1.15, col: '#5a6a4a', mesh: '#4a5a3e' });
    for (let u = -21.5; u < -5.0; u += 1.3) bush(...at(F40, u + rnd() * 0.4, -1.5 + rnd() * 0.3), 1.3 + rnd() * 0.5, 0.8, rnd() < 0.3 ? '#5a7a34' : '#3d6a2e', 0.6);
    tree('broad', ...at(F40, -17.5, 5.5), 4.5, 0.9, '#5d8a3a', 0.6); tree('broad', ...at(F40, -8.5, 6.0), 3.6, 0.8, '#6a9442', 0.62);
    bush(...at(F40, -6.0, 1.8), 1.6, 1.1, '#3f6a2c'); bush(...at(F40, -19.5, 1.5), 1.1, 0.9, '#c84a5a', 0.6); // rosa rossa
    done('H38', [P]);
  }

  // ==================================================== 40: casa grigio chiaro col balcone lungo e l'aiuola dei cipressi
  {
    const F = F40, R = F.R(0, 11.4, 0, 9.85), H = 6.3, W = '#e3e6e7', AMB = '#c8963a', SUR = { col: '#f7f7f4', w: 0.12 };
    extrude(kit, R, 0, H, 'plaster', W);
    const rf = roof(kit, R, H + 0.2 + 0.7 * 0.42, { ob: obF(F, 0, 11.4, 0, 9.85), gable: true, eave: 0.7, pitch: 0.42, col: ROOFG, fascia: '#f6f6f2', soffit: '#f2f2ee', gutter: '#3a3a3a', wall: W });
    const curt = { frame: WF, glass: '#d9dfe6', sill: '#f4f4f0', shut: { type: 'none' }, surround: { col: '#f7f7f4', w: 0.1 }, mull: 1 };
    fac(kit, R, 0, (t, L) => { // fronte su via Dante (t da nord)
      kit.box('matte', '#cfd2d2', ...span(t, 0, L), 0, 0.35, 0, 0.05); // zoccolo
      for (const [m, w] of [[1.4, 0.9], [3.3, 1.15], [8.4, 1.25], [10.2, 0.9]]) wd(kit, t(m), 0.9, w, 1.45, AMB, true, { surround: SUR });
      { const x = t(5.9), w = 2.0, h = 2.45; // ingresso vetrato con la cancellata d'ottone a quadri
        kit.box('dark', '#1e2226', x - w / 2, x + w / 2, 0.05, h, 0, 0.012); kit.box('glass', '#4a5660', x - w / 2 + 0.08, x + w / 2 - 0.08, 0.1, h - 0.08, 0.012, 0.02);
        for (let k = 0; k <= 8; k++) { const xx = x - w / 2 + 0.06 + k * (w - 0.12) / 8; kit.box('metal', '#b8963c', xx - 0.018, xx + 0.018, 0.05, h, 0.03, 0.06); }
        for (const yy of [0.12, 0.9, 1.7, h - 0.06]) kit.box('metal', '#b8963c', x - w / 2, x + w / 2, yy - 0.03, yy + 0.03, 0.03, 0.065);
        for (const sx of [-1, 1]) kit.box('matte', '#f7f7f4', x + sx * w / 2 - (sx > 0 ? 0 : 0.14), x + sx * w / 2 + (sx > 0 ? 0.14 : 0), 0, h + 0.14, 0, 0.04); kit.box('matte', '#f7f7f4', x - w / 2 - 0.14, x + w / 2 + 0.14, h, h + 0.14, 0, 0.04);
        kit.box('matte', '#b9b4aa', x - w / 2 - 0.2, x + w / 2 + 0.2, 0, 0.12, 0, 0.5); kit.box('dark', '#2a2c2e', x + w / 2 + 0.4, x + w / 2 + 0.62, 1.25, 1.55, 0, 0.08); } // soglia e cassetta
      balcony(kit, ...span(t, 0.5, 11.2), 3.25, 1.05, { rail: '#262626', style: 'bars', slab: '#f4f4f0', h: 1.0 });
      for (const m of [0.9, 1.6, 2.9, 3.6, 5.6, 7.9, 8.6, 10.4]) { const [a, b] = span(t, m, m + 0.5); kit.box('matte', '#b5643c', a, b, 4.25, 4.42, 0.98, 1.14); kit.box('leaf', rnd() < 0.4 ? '#c83a4a' : '#4f7a36', a + 0.03, b - 0.03, 4.42, 4.55, 1.0, 1.12); } // vasetti sul corrimano
      for (const m of [1.4, 3.3, 8.4, 10.2]) wn_(kit, t(m), 3.85, 0.95, 1.5, curt);
      { const x = t(5.9), w = 1.15, h = 2.3; kit.box('dark', '#2c2826', x - w / 2, x + w / 2, 3.27, 3.27 + h, 0, 0.03); kit.box('glass', '#3a4248', x - w / 2 + 0.07, x + w / 2 - 0.07, 3.33, 3.27 + h - 0.07, 0.03, 0.035);
        for (let k = 1; k < 4; k++) kit.box('dark', '#2c2826', x - w / 2 + k * w / 4 - 0.02, x - w / 2 + k * w / 4 + 0.02, 3.27, 3.27 + h, 0.035, 0.05);
        for (let k = 1; k < 6; k++) kit.box('dark', '#2c2826', x - w / 2, x + w / 2, 3.27 + k * h / 6 - 0.02, 3.27 + k * h / 6 + 0.02, 0.035, 0.05); }
      // rampicante sulla ringhiera
      for (let m = 0.8; m < 11.0; m += 0.55) if (rnd() < 0.55) kit.box('leaf', rnd() < 0.5 ? '#4f7a36' : '#6a8a3a', ...span(t, m, m + 0.2 + rnd() * 0.3), 3.35 + rnd() * 0.3, 3.7 + rnd() * 0.6, 1.0, 1.04); // rampicante rado
      pipe(kit, t(0.15), 0, H, '#3a3a3a'); pipe(kit, t(L - 0.15), 0, H, '#3a3a3a');
    });
    fac(kit, R, 3, (t, L) => { // nord sul cortile in ghiaia (t da ovest)
      kit.box('matte', '#cfd2d2', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      wd(kit, t(2.0), 0.9, 0.9, 1.4, AMB, false, { surround: SUR }); plain(kit, t(5.4), 1.2, 0.6, 0.9, { frame: WF });
      sdoor(kit, t(7.6), 0.05, 0.95, 2.2, '#8a6a4a', { glazed: true, frame: '#f4f4f0' }); kit.box('metal', '#9a9ea2', ...span(t, 6.9, 8.3), 2.55, 2.6, 0, 0.9);
      for (const m of [2.0, 4.9, 7.6]) wn_(kit, t(m), 3.85, 0.9, 1.4, curt);
      wn_(kit, t(L / 2), H + 0.5, 0.6, 0.8, { ...curt, glass: '#3a4248' }); // finestrella del sottotetto
      ac(kit, t(4.0), 2.6); kit.box('matte', '#d8d8d4', ...span(t, 9.0, 9.6), 0.6, 1.4, 0, 0.18); // contatori
    });
    fac(kit, R, 1, (t, L) => { // sud: la parte libera sopra e accanto all'ala rossa
      wd(kit, t(1.8), 0.9, 0.9, 1.4, AMB, true, { surround: SUR }); wn_(kit, t(1.8), 3.85, 0.9, 1.4, curt); wn_(kit, t(L / 2), H + 0.5, 0.6, 0.8, { ...curt, glass: '#3a4248' });
      ac(kit, t(3.0), 3.4);
    });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 9.0]) wn_(kit, t(m), 3.85, 0.9, 1.4, curt); }); // est verso i rustici
    chimney(kit, ...at(F, 7.4, 7.4), rf.e - 0.3, rf.top + 0.8, { col: W, style: 'hood' }); antenna(kit, ...at(F, 3.0, 5.0), rf.top - 0.2, 2.0);
    // davanti: aiuola rialzata di cemento lungo la via, cipressi a cono, agavi, fiori; lastricato davanti all'ingresso
    kit.base = F.M;
    for (const [u0, u1] of [[-0.2, 4.75], [7.05, 11.4]]) { kit.box('matte', '#c2bfb8', u0, u1, 0, 0.48, 2.05, 2.3); kit.box('matte', '#6a5a46', u0, u1, 0.1, 0.42, 0.0, 2.05); }
    for (const u of [-0.2, 4.55, 7.05, 11.2]) kit.box('matte', '#c2bfb8', u, u + 0.2, 0, 0.48, 0, 2.3);
    kit.box('matte', '#8f8a80', 4.75, 7.05, 0, 0.1, 0, 2.6); I(kit);
    { const M = F.M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); tp(M, 5.9, -1.3, 0.11, 2.3, 2.6, tx.flag); } // opus incertum
    for (const u of [0.6, 2.4, 4.0, 8.0, 9.6, 10.9]) cone(...at(F, u, -0.9), 1.6 + rnd() * 0.5);
    agave(...at(F, 3.2, -1.3), 1.0); agave(...at(F, 8.8, -1.4), 0.9);
    for (const u of [1.5, 3.4, 7.6, 10.2]) bush(...at(F, u, -0.5), 0.75, 0.6, rnd() < 0.4 ? '#c84a7a' : '#5a8a3a', 0.65);
    for (const u of [4.9, 6.9]) { const [x, y] = at(F, u, -2.4); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.11, 0.13, 0.6, 10); g.translate(0, 0.3, 0); kit.add('matte', g, '#f2f2ee'); kit.box('matte', '#c8202a', -0.135, 0.135, 0.36, 0.5, -0.135, 0.135); const c = new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); c.translate(0, 0.6, 0); kit.add('matte', c, '#f2f2ee'); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.13, 0.13, 0), 0.6); }
    col.addPolygon(W_([at(F, -0.2, -2.3), at(F, 4.75, -2.3), at(F, 4.75, 0), at(F, -0.2, 0)]), 0.5); col.addPolygon(W_([at(F, 7.05, -2.3), at(F, 11.4, -2.3), at(F, 11.4, 0), at(F, 7.05, 0)]), 0.5);
    // cartello del passo carrabile sul palo all'angolo con l'ala rossa
    { const [x, y] = at(F, 11.8, -2.2); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); kit.box('metal', '#9aa0a4', -0.03, 0.03, 0, 2.1, -0.03, 0.03); I(kit);
      tp(new THREE.Matrix4().makeRotationY(F.ang - Math.PI / 2).setPosition(x, 0, -y), 0, 1.75, 0.04, 0.34, 0.52, tx.passo); col.addPolygon(boxPolyRot(x, -y, 0.06, 0.06, 0), 2); }
    // cortile nord in ghiaia: muretto con la cancellata marrone, cancello a due ante, pilastro
    surface(o, [at(F, -4.4, -2.1), at(F, 0, -2.1), at(F, 0, 9.85), at(F, -4.4, 9.85)], 'gravel', 0.06);
    pier(kit, col, ...at(F, -4.3, -2.3), -F.ang, { w: 0.4, h: 1.55, col: '#cfcbc2' });
    gate(kit, col, at(F, -4.05, -2.3), at(F, -0.9, -2.3), 'bars', { h: 1.4, col: '#6a3c2a', leaves: 2 });
    fence(kit, col, [at(F, -0.9, -2.3), at(F, -0.2, -2.3)], 'flatbars', { kerb: { h: 0.4, col: '#cfcbc2' }, h: 1.0, col: '#6a3c2a' });
    fence(kit, col, [at(F, -4.4, 9.8), at(F, -4.4, -2.1)], 'flatbars', { kerb: { h: 0.4, col: '#cfcbc2' }, h: 1.0, col: '#6a3c2a' });
    done('H40', [R]);
  }

  // ==================================================== 41: ala rossa col posto auto e il finestrone in ferro; rustici dietro
  {
    const F = F40, RED = '#a8322a', H = 5.3;
    const RW = F.R(11.42, 18.27, 3.65, 14.7);
    extrude(kit, F.R(11.42, 18.27, 3.65, 14.7), 2.6, H, 'plaster', RED);
    extrude(kit, F.R(11.42, 18.27, 8.75, 14.7), 0, 2.6, 'plaster', RED);
    extrude(kit, F.R(11.42, 12.1, 3.65, 8.75), 0, 2.6, 'plaster', RED); extrude(kit, F.R(17.6, 18.27, 3.65, 8.75), 0, 2.6, 'plaster', RED);
    roof(kit, RW, H + 0.2 + 0.55 * 0.3, { ob: obF(F, 11.42, 18.27, 3.65, 14.7, true), eave: 0.55, pitch: 0.3, col: '#b45a3c', fascia: '#8a3a2a', soffit: '#c9c2b6', gutter: '#6a6e70', wall: RED });
    fac(kit, RW, 0, (t, L) => { // fronte: lesene di ciottoli, finestrone a quadri, posto auto aperto
      for (const [a, b] of [[0, 0.62], [L - 0.62, L]]) { const [p, q] = span(t, a, b); tp(kit.base, (p + q) / 2, H / 2, 0.045, q - p, H, tx.pebble); kit.box('matte', '#5c5a56', p, q, 0, H, 0, 0.04); }
      { const [a, b] = span(t, 1.0, 5.85); kit.box('dark', '#22272b', a, b, 2.95, 4.85, 0, 0.012); kit.box('glass', '#55626c', a + 0.05, b - 0.05, 3.0, 4.8, 0.012, 0.02);
        for (let k = 0; k <= 8; k++) { const x = a + k * (b - a) / 8; kit.box('dark', '#2a2c2e', x - 0.03, x + 0.03, 2.95, 4.85, 0.02, 0.06); }
        for (let k = 0; k <= 3; k++) { const y = 2.95 + k * 1.9 / 3; kit.box('dark', '#2a2c2e', a, b, y - 0.03, y + 0.03, 0.02, 0.06); }
        kit.box('matte', '#c9c2b6', a - 0.06, b + 0.06, 2.86, 2.95, 0, 0.08); }
      { const [a, b] = span(t, 0.68, 6.17); kit.box('matte', '#c9c2b6', a, b, 2.45, 2.6, 0, 0.03); } // architrave
    });
    flat(F, 12.1, 17.6, 3.65, 8.75, 0, 0.06, '#9a968e'); // pavimento del posto auto
    fac(kit, F.R(12.1, 17.6, 8.75, 14.7), 0, (t) => { const [a, b] = span(t, 0.2, 5.3); garage(kit, a, b, 2.4, '#8a8e92', { windows: 4 }); });
    fac(kit, RW, 1, (t, L) => { wn_(kit, t(L / 2), 3.2, 0.9, 1.2, { frame: WF, glass: '#2a3036', shut: { type: 'roller', col: '#e8e4da', closed: 0.5 } }); pipe(kit, t(0.2), 0, H, '#6a6e70'); });
    // rustici dietro la casa: due piani, coppi, scuri marroni
    const RR = F.R(0.46, 17.0, 9.85, 24.15), HR = 5.6, WR = '#e2ddd2';
    extrude(kit, RR, 0, HR, 'plaster', WR);
    const rr = roof(kit, RR, HR + 0.2 + 0.5 * 0.38, { ob: obF(F, 0.46, 17.0, 9.85, 24.15), gable: true, eave: 0.5, pitch: 0.38, col: '#9c5a42', fascia: '#7a5a46', gutter: '#7a5a46', wall: WR });
    fac(kit, RR, 2, (t, L) => { for (const m of [2.0, 6.0, 10.5, 14.5]) { wd(kit, t(m), 0.9, 0.9, 1.3, '#6a4a32', rnd() < 0.5); wd(kit, t(m), 3.4, 0.9, 1.2, '#6a4a32', rnd() < 0.5); } sdoor(kit, t(8.2), 0.05, 1.0, 2.2, '#6a4a32', { panels: true }); });
    fac(kit, RR, 1, (t) => { wd(kit, t(4.0), 3.4, 0.9, 1.2, '#6a4a32', true); wd(kit, t(10.0), 3.4, 0.9, 1.2, '#6a4a32', false); garage(kit, ...span(t, 6.0, 8.6), 2.3, '#7a5a40', { vert: true, ribs: false }); });
    chimney(kit, ...at(F, 5.0, 20.0), rr.e, rr.top + 0.7, { col: WR, style: 'cotto', cap: '#9c5a42' });
    done('H41', [F.R(11.42, 18.27, 8.75, 14.7), F.R(11.42, 12.1, 3.65, 8.75), F.R(17.6, 18.27, 3.65, 8.75), RR]);
    // passo carraio tra l'ala rossa e la casa grigia: cemento, cancello scorrevole grigio scuro a pannelli pieni
    flat(F, 18.27, 22.5, -2.0, 3.7, 0, 0.07, '#a8a49c');
    gate(kit, col, at(F, 18.3, 3.75), at(F, 22.5, 3.75), 'sliding', { h: 1.7, col: '#3a3d40' });
    car(...at(F, 20.4, 0.9), F.ang, '#22262c', 'suv');
  }

  // ==================================================== 39, 42: case in seconda fila (dietro la casa grigia)
  {
    const F = F40, W39 = '#e8e2d4', W42 = '#ece8de';
    const A = F.R(-8.86, 0.46, 19.7, 32.7), Bq = F.R(0.46, 17.85, 24.15, 32.45), H39 = 5.6;
    extrude(kit, A, 0, H39, 'plaster', W39); extrude(kit, Bq, 0, H39, 'plaster', W39);
    roof(kit, A, H39 + 0.2 + 0.6 * 0.35, { ob: obF(F, -8.86, 0.46, 19.7, 32.7, true), eave: 0.6, pitch: 0.35, col: '#7a7470', fascia: '#e8e4da', gutter: GUT, wall: W39 });
    roof(kit, Bq, H39 + 0.2 + 0.6 * 0.35, { ob: obF(F, 0.46, 17.85, 24.15, 32.45), eave: 0.6, pitch: 0.35, col: '#7a7470', fascia: '#e8e4da', gutter: GUT, wall: W39 });
    fac(kit, A, 3, (t) => { for (const m of [2.5, 6.5, 10.5]) { rw(kit, t(m), 0.9, 1.1, 1.3, '#e6e2d8', 0.4); rw(kit, t(m), 3.6, 1.1, 1.3, '#e6e2d8', 0.6); } });
    fac(kit, A, 0, (t) => { rw(kit, t(2.5), 3.6, 1.0, 1.3, '#e6e2d8', 0.3); sdoor(kit, t(6.5), 0.05, 1.0, 2.2, '#6a4a32', { glazed: true }); });
    fac(kit, Bq, 2, (t) => { for (const m of [2, 5.5, 9, 12.5, 16]) { rw(kit, t(m), 0.9, 1.1, 1.3, '#e6e2d8', 0.4); rw(kit, t(m), 3.6, 1.1, 1.3, '#e6e2d8', 0.5); } });
    const C = F.R(16.86, 26.6, 14.6, 32.4), H42 = 7.6;
    extrude(kit, C, 0, H42, 'plaster', W42);
    const rc = roof(kit, C, H42 + 0.2 + 0.7 * 0.36, { ob: obF(F, 16.86, 26.6, 14.6, 32.4, true), eave: 0.7, pitch: 0.36, col: '#77726c', fascia: '#f2f0ea', gutter: GUT, wall: W42 });
    fac(kit, C, 1, (t, L) => { for (const m of [2.5, 6.5, 11.0, 15.0]) { rw(kit, t(m), 0.9, 1.1, 1.3, '#b8a890', 0.3); rw(kit, t(m), 3.5, 1.1, 1.3, '#b8a890', 0.5); rw(kit, t(m), 6.0, 0.9, 1.0, '#b8a890', 0.6); } balcony(kit, ...span(t, 5.6, 7.4), 3.3, 0.9, { rail: '#3a3a38' }); });
    fac(kit, C, 3, (t) => { for (const m of [3.0, 8.0, 13.0]) rw(kit, t(m), 3.5, 1.1, 1.3, '#b8a890', 0.5); garage(kit, ...span(t, 5.0, 7.6), 2.3, '#d8d4ca'); });
    fac(kit, C, 2, (t) => { for (const m of [2.5, 7.0]) { rw(kit, t(m), 0.9, 1.0, 1.3, '#b8a890', 0.4); rw(kit, t(m), 3.5, 1.0, 1.3, '#b8a890', 0.4); } });
    chimney(kit, ...at(F, 21.5, 24.0), rc.e, rc.top + 0.9, { col: W42, style: 'slab' }); satDishTop(kit, at(F, 18, 30), rc.e);
    done('H39', [A, Bq]); done('H42', [C]);
  }

  // ==================================================== 43: casa grigia col travertino e il centro estetico
  {
    const F = F43, W = '#e6e7e4', TRAV = '#e3dccb', H = 6.5, HB = 9.2;
    const R = F.R(0, 9.62, 0, 9.7), RB = F.R(9.62, 12.36, 0, 5.6);
    extrude(kit, R, 0, H, 'plaster', W); extrude(kit, RB, 0, HB, 'plaster', '#eeeeea');
    const rf = roof(kit, R, H + 0.2 + 0.75 * 0.34, { ob: obF(F, 0, 9.62, 0, 9.7), gable: true, eave: 0.75, pitch: 0.34, col: '#7d6a5e', fascia: '#efede6', soffit: '#efede6', gutter: GUT, wall: W });
    flatRoof(kit, RB, HB, { fascia: '#efede6', over: 0.3 });
    const trav = (a, b, y0, y1) => { kit.box('matte', TRAV, a, b, y0, y1, 0, 0.05); for (let y = y0 + 0.42; y < y1; y += 0.45) kit.box('matte', '#c9bfa8', a, b, y - 0.008, y + 0.008, 0.05, 0.053); for (let k = 0; k < (b - a) * 3; k++) { const yy = y0 + rnd() * (y1 - y0); kit.box('matte', '#d4cab4', a + rnd() * (b - a - 0.3), a + rnd() * (b - a - 0.3) + 0.3, yy, yy + 0.012, 0.05, 0.052); } };
    fac(kit, R, 0, (t, L) => { // fronte su via Dante (t da nord): piano terra in travertino con le due vetrine
      const yT = 2.95;
      for (const [a, b] of [[0, 0.55], [3.55, 4.15], [5.05, 5.6], [8.6, L]]) trav(...span(t, a, b), 0, yT);
      kit.box('matte', TRAV, ...span(t, 0, L), yT - 0.3, yT, 0, 0.06); kit.box('matte', '#d8cfbc', ...span(t, 0, L), 0, 0.25, 0, 0.07);
      { const [a, b] = span(t, 0.55, 3.55); storefront(kit, a, b, 0.45, 2.6, '#dad6cc', { n: 1 }); tp(kit.base, (a + b) / 2, 1.52, 0.03, b - a - 0.1, 2.05, tx.estetica); }
      { const [a, b] = span(t, 5.6, 8.6); storefront(kit, a, b, 0.45, 2.6, '#dad6cc', { n: 1 }); tp(kit.base, (a + b) / 2, 1.52, 0.03, b - a - 0.1, 2.05, tx.bright); }
      { const x = t(4.6); kit.box('glass', '#55606a', x - 0.42, x + 0.42, 0.35, 2.6, 0.012, 0.02); for (const sx of [-1, 1]) kit.box('metal', '#dad6cc', x + sx * 0.45 - 0.04, x + sx * 0.45 + 0.04, 0.3, 2.65, 0, 0.05); kit.box('metal', '#dad6cc', x - 0.45, x + 0.45, 2.6, 2.66, 0, 0.05);
        kit.box('metal', '#c8ccd0', x + 0.25, x + 0.29, 1.0, 1.5, 0.03, 0.08); kit.box('matte', '#d8cfbc', x - 0.7, x + 0.7, 0, 0.15, 0, 0.75); kit.box('matte', '#d8cfbc', x - 0.7, x + 0.7, 0.15, 0.3, 0, 0.42); } // porta vetrata con i due gradini
      for (const m of [4.2, 5.0]) { const x = t(m); kit.box('dark', '#1e1e1e', x - 0.02, x + 0.02, yT - 0.05, yT + 0.25, 0, 0.35); const g = new THREE.BoxGeometry(0.03, 0.03, 0.42); g.rotateX(0.6); geo(kit, 'dark', g, '#1e1e1e', x, yT + 0.08, 0.18); } // mensole dell'insegna
      for (let m = 0.4; m < L - 0.2; m += 0.55) kit.box('dark', '#4a4a48', ...span(t, m, m + 0.12), 3.2, 3.24, 0, 0.02); // fila di tasselli
      for (const [m, w] of [[1.6, 1.3], [4.8, 1.0], [8.0, 1.0]]) rw(kit, t(m), 3.75, w, 1.35, '#f2f0ea', 0.85, { surround: { col: '#f1f0ec', w: 0.08 } });
      corbels(kit, ...span(t, 0, L), H + 0.18, 0.55, '#eeede8', 0.55);
      pipe(kit, t(0.12), 0, H, GUT);
    });
    fac(kit, RB, 0, (t, L) => { // strisciata di passaggio: portoncino "21" in travertino, portafinestra col balconcino, avvolgibile arancio
      trav(...span(t, 0, L), 0, 2.95);
      sdoor(kit, t(L / 2), 0.15, 1.15, 2.45, '#7a4a2a', { panels: true, frame: TRAV }); kit.box('matte', '#d8cfbc', ...span(t, 0.4, L - 0.4), 0, 0.15, 0, 0.5);
      plaque(tp, tx, kit.base, t(L / 2), 2.82, '21', 0.26, 0.2, { bg: '#f4f2ec', font: 'bold 60px Georgia' });
      kit.box('dark', '#2a2c2e', ...span(t, 0.12, 0.42), 1.2, 1.55, 0.05, 0.12); // cassetta delle lettere
      fr_(kit, t(L / 2), 3.3, 1.0, 2.3, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, sill: TRAV }); kit.box('matte', TRAV, ...span(t, 0.3, L - 0.3), 3.15, 3.3, 0, 0.45); rail(kit, ...span(t, 0.35, L - 0.35), 3.3, 0.42, 0.9, '#d8d8d4', 'glass');
      rw(kit, t(L / 2), 6.7, 1.1, 1.35, ORG, 0.9);
    });
    fac(kit, R, 3, (t, L) => { // nord (timpano): due finestre con gli scuri marroni, condizionatori, contatore
      kit.box('matte', '#d8cfbc', ...span(t, 0, L), 0, 0.25, 0, 0.05);
      wd(kit, t(2.6), 3.75, 0.9, 1.3, '#7a5038', false); wd(kit, t(4.6), 3.75, 0.9, 1.3, '#7a5038', true);
      ac(kit, t(1.2), 2.2); ac(kit, t(5.9), 4.2); kit.box('matte', '#d4d4d0', ...span(t, 7.0, 7.5), 0.6, 1.4, 0, 0.2);
    });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 5.0, 8.0]) rw(kit, t(m), 3.75, 1.0, 1.3, '#f2f0ea', 0.6); sdoor(kit, t(5.0), 0.05, 0.9, 2.2, '#7a5038', { glazed: true }); });
    // cortile nord in cemento con la recinzione grigio scuro a pannelli verso la via
    flat(F, -4.1, 0, -0.6, 9.7, 0, 0.07, '#a9a59c');
    done('H43', [R, RB]);
  }

  // ==================================================== 44: corpo basso dietro il travertino
  {
    const F = FD, R = F.R(-0.45, 3.13, 5.55, 15.38), H = 5.6, W = '#e4ded0';
    extrude(kit, R, 0, H, 'plaster', W);
    roof(kit, R, H + 0.2 + 0.4 * 0.3, { ob: obF(F, -0.45, 3.13, 5.55, 15.38, true), eave: 0.4, pitch: 0.3, col: '#8a6a5a', fascia: '#d8d2c4', gutter: GUT, wall: W });
    fac(kit, R, 3, (t) => { for (const m of [3.0, 7.0]) rw(kit, t(m), 3.3, 0.9, 1.2, '#d8d2c4', 0.5); });
    fac(kit, R, 2, (t) => { wd(kit, t(1.6), 3.3, 0.8, 1.2, '#6a4a32', true); });
    done('H44', [R]);
  }

  // ==================================================== 45: palazzina a tre piani col vetrocemento e il balcone a parapetto
  {
    const F = FD, R = F.R(0, 9.03, 0, 5.65), H = 9.3, W = '#ecebe6';
    extrude(kit, R, 0, H, 'plaster', W);
    roof(kit, F.R(0, 9.03, 0, 5.65), H + 0.2 + 0.6 * 0.28, { ob: obF(F, 0, 9.03, 0, 5.65), eave: 0.6, pitch: 0.28, col: '#76665c', fascia: '#e9e7e0', gutter: GUT, wall: W });
    fac(kit, R, 0, (t, L) => { // fronte (t da nord)
      kit.box('matte', '#c9c4ba', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      { const x = t(0.95), w = 0.95, h = 2.4; // porta a quadretti crema
        kit.box('matte', '#ece4c8', x - w / 2, x + w / 2, 0.05, h, 0, 0.04); kit.box('glass', '#3a4248', x - w / 2 + 0.1, x + w / 2 - 0.1, 0.5, h - 0.1, 0.04, 0.045);
        for (let k = 1; k < 3; k++) kit.box('matte', '#ece4c8', x - w / 2 + k * w / 3 - 0.02, x - w / 2 + k * w / 3 + 0.02, 0.5, h - 0.1, 0.045, 0.055);
        for (let k = 1; k < 6; k++) kit.box('matte', '#ece4c8', x - w / 2 + 0.1, x + w / 2 - 0.1, 0.5 + k * (h - 0.6) / 6 - 0.02, 0.5 + k * (h - 0.6) / 6 + 0.02, 0.045, 0.055);
        plaque(tp, tx, kit.base, x, h + 0.25, '79', 0.26, 0.2, { font: 'bold 60px Georgia' }); }
      shopShutter(kit, ...span(t, 1.8, 4.3), 2.45);
      { const x = t(4.95), w = 0.85; sdoor(kit, x, 0.05, w, 2.35, '#f2f0ea', { frame: '#e0ddd4' }); geo(kit, 'dark', (() => { const s = new THREE.Shape(); s.moveTo(-0.3, 2.15); s.lineTo(0.3, 2.15); s.lineTo(0, 1.6); s.closePath(); return new THREE.ShapeGeometry(s); })(), '#3a3a38', x, 0, 0.035); kit.box('glass', '#3a4248', x - 0.05, x + 0.05, 0.6, 1.5, 0.03, 0.04); } // porta bianca col triangolo
      shopShutter(kit, ...span(t, 5.6, 8.6), 2.45);
      tileLedge(kit, ...span(t, 1.65, L), 2.75, 0.85); dropAwning(kit, ...span(t, 5.7, 8.5), 2.55, 2.05, 0.6, '#8c5e44', '#7a4e38');
      // primo piano: balcone a parapetto pieno con la finestra scura a quattro luci e la tenda a righe
      { const [a, b] = span(t, 0.0, 4.4); balcony(kit, a, b, 3.2, 0.95, { parapet: '#e8e7e2', h: 1.0, slab: '#e0ded8' });
        const x = t(2.2); kit.box('dark', '#2a2420', x - 1.2, x + 1.2, 3.35, 5.0, 0, 0.03); for (let k = 0; k < 4; k++) kit.box('glass', '#3a4248', x - 1.2 + k * 0.6 + 0.06, x - 1.2 + (k + 1) * 0.6 - 0.06, 3.9, 4.95, 0.03, 0.035);
        kit.box('dark', '#2a2420', x - 1.2, x + 1.2, 4.35, 4.4, 0.035, 0.05); awn(kit, x - 1.25, x + 1.25, 5.55, 0.75, '#efeee8', '#8a8c8e'); }
      { const [a, b] = span(t, 4.75, 5.15); kit.box('glass', '#55636e', a, b, 3.3, 8.7, 0, 0.03); for (let y = 3.5; y < 8.7; y += 0.2) kit.box('matte', '#c8ccc8', a, b, y - 0.01, y + 0.01, 0.03, 0.04); kit.box('matte', '#c8ccc8', (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, 3.3, 8.7, 0.03, 0.04); } // vetrocemento
      rw(kit, t(7.1), 3.6, 1.25, 1.4, ORG, 0.95); rw(kit, t(7.1), 6.6, 1.25, 1.4, ORG, 0.95); rw(kit, t(2.2), 6.6, 1.25, 1.4, ORG, 0.95);
      ac(kit, t(8.3), 3.4); ac(kit, t(5.9), 6.3);
      pipe(kit, t(L - 0.1), 0, H, GUT);
    });
    done('H45', [R]);
  }

  // ==================================================== 46: corpo dietro la schiera
  {
    const F = FD, R = F.R(3.1, 20.1, 5.7, 14.1), H = 6.4, W = '#e8e6e0';
    extrude(kit, R, 0, H, 'plaster', W);
    roof(kit, R, H + 0.2 + 0.5 * 0.3, { ob: obF(F, 3.1, 20.1, 5.7, 14.1), eave: 0.5, pitch: 0.3, col: '#7c6a5e', fascia: '#e2e0da', gutter: GUT, wall: W });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 5.5, 9.0, 12.5, 15.5]) { rw(kit, t(m), 0.9, 1.0, 1.3, '#e6e2d8', 0.5); rw(kit, t(m), 3.6, 1.0, 1.3, '#e6e2d8', 0.5); } sdoor(kit, t(7.2), 0.05, 1.0, 2.2, '#6a4a32', { glazed: true }); });
    done('H46', [R]);
  }

  // ==================================================== 47: schiera bianca a due piani coi negozi
  {
    const F = FD, R1 = F.R(9.03, 21.3, 0, 5.8), R2 = F.R(21.3, 26.5, 1.43, 5.95), H = 6.7, W = '#eeede8';
    extrude(kit, R1, 0, H, 'plaster', W); extrude(kit, R2, 0, H, 'plaster', W);
    roof(kit, R1, H + 0.2 + 0.55 * 0.27, { ob: obF(F, 9.03, 21.3, 0, 5.8), eave: 0.55, pitch: 0.27, col: '#6e625a', fascia: '#e6e4de', gutter: GUT, wall: W });
    roof(kit, R2, H + 0.2 + 0.55 * 0.27, { ob: obF(F, 21.3, 26.5, 1.43, 5.95), eave: 0.55, pitch: 0.27, col: '#6e625a', fascia: '#e6e4de', gutter: GUT, wall: W });
    const cw = { frame: WF, glass: '#7e8a8e', sill: SILL, shut: { type: 'none' }, mull: 1 };
    fac(kit, R1, 0, (t, L) => { // fronte (t da nord)
      kit.box('matte', '#c9c4ba', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      shopShutter(kit, ...span(t, 0.4, 2.7), 2.4);
      pipe(kit, t(3.05), 0, H, GUT);
      shopShutter(kit, ...span(t, 3.5, 5.8), 2.4);
      { const [a, b] = span(t, 6.3, 8.3); storefront(kit, a, b, 0.12, 2.4, '#b8a888', { n: 2 }); tp(kit.base, (a + b) / 2, 1.27, 0.03, b - a - 0.1, 2.2, tx.curtain); }
      kit.box('matte', '#f2f2ee', ...span(t, 8.45, 8.85), 0.8, 1.6, 0, 0.16); kit.box('dark', '#2a2c2e', ...span(t, 8.5, 8.8), 1.7, 1.95, 0, 0.1); // contatore e cassetta
      shopShutter(kit, ...span(t, 9.0, 10.0), 2.3);
      shopShutter(kit, ...span(t, 10.4, 12.0), 1.55, BRN, 0.9);
      tileLedge(kit, ...span(t, 0, L), 2.75, 0.85);
      for (const [a, b] of [[3.6, 5.7], [6.3, 8.3], [9.0, 12.0]]) dropAwning(kit, ...span(t, a, b), 2.55, 2.05, 0.65, '#8c5e44', '#7a4e38');
      for (const [m, w] of [[0.9, 0.9], [5.9, 0.9], [8.2, 0.9], [10.8, 0.9]]) wn_(kit, t(m), 3.7, w, 1.4, cw);
      wn_(kit, t(3.4), 3.7, 2.3, 1.45, { ...cw, glass: '#3a4650', mull: 2 }); // finestra a tre luci
      ac(kit, t(0.4), 3.5); ac(kit, t(2.0), 3.5); ac(kit, t(7.1), 3.5);
    });
    fac(kit, R2, 0, (t, L) => { // tratto arretrato verso l'angolo: finestra col bandone, targa della via
      kit.box('matte', '#c9c4ba', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      shopShutter(kit, ...span(t, 0.6, 2.4), 1.55, BRN, 0.9); tileLedge(kit, ...span(t, 0, 2.9), 2.75, 0.7);
      wn_(kit, t(1.5), 3.7, 0.9, 1.4, cw); wn_(kit, t(3.8), 3.7, 0.9, 1.4, cw);
      plaque(tp, tx, kit.base, t(4.2), 2.55, 'VIA DANTE', 0.62, 0.24); plaque(tp, tx, kit.base, t(3.3), 2.2, '81', 0.24, 0.18, { font: 'bold 60px Georgia' });
    });
    fac(kit, R2, 1, (t, L) => { wn_(kit, t(2.2), 3.7, 0.9, 1.3, cw); pipe(kit, t(0.15), 0, H, GUT); });
    done('H47', [R1, R2]);
  }

  // ==================================================== 48: corpo bianco col timpano e la parabola dietro l'angolo
  {
    const F = FD, R = F.R(19.8, 28.72, 5.95, 14.4), H = 6.9, W = '#f0efeb';
    extrude(kit, R, 0, H, 'plaster', W);
    const rf = roof(kit, R, H + 0.2 + 0.5 * 0.48, { ob: obF(F, 19.8, 28.72, 5.95, 14.4, true), gable: true, eave: 0.5, pitch: 0.48, col: '#7a6e66', fascia: '#e8e6e0', gutter: GUT, wall: W });
    fac(kit, R, 0, (t, L) => { wn_(kit, t(7.6), 4.1, 0.95, 1.35, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, mull: 1, sill: SILL }); satDish(kit, t(8.5), 5.6); });
    fac(kit, R, 2, (t) => { for (const m of [2.5, 6.0]) rw(kit, t(m), 3.8, 1.0, 1.3, '#e6e2d8', 0.5); });
    antenna(kit, ...at(F, 24.0, 10.2), rf.top - 0.2, 1.8);
    done('H48', [R]);
  }

  // ==================================================== 49: casa d'angolo (lato bianco, timpano beige con la scala esterna, negozio di abiti)
  {
    const F = FD, R = F.R(28.72, 34.66, 6.6, 14.6), H = 6.2, BEI = '#cdbba0', WHT = '#eeece6';
    extrude(kit, R, 0, H, 'plaster', BEI);
    const rf = roof(kit, F.R(28.72, 34.66, 6.6, 10.9), H + 0.2 + 0.45 * 0.55, { ob: obF(F, 28.72, 34.66, 6.6, 11.4, true), gable: true, eave: 0.45, pitch: 0.55, col: '#8a6a5a', fascia: '#e8e6e0', gutter: GUT, wall: WHT }); // timpano bianco verso via Dante
    fac(kit, R, 0, (t, L) => { // lato bianco su via Dante (t da nord): portone grigio vetrato a quattro specchi, finestre
      kit.box('plaster', WHT, ...span(t, 0, L), 0, H, 0, 0.02); kit.box('matte', '#b9b4aa', ...span(t, 0, L), 0, 0.3, 0, 0.05);
      { const [a, b] = span(t, 2.3, 4.2); kit.box('metal', '#8a8e90', a - 0.08, b + 0.08, 0, 2.5, 0.02, 0.05); for (const [p, q] of [[a, (a + b) / 2], [(a + b) / 2, b]]) for (const [y0, y1] of [[0.15, 1.25], [1.35, 2.4]]) kit.box('glass', '#4a5560', p + 0.07, q - 0.07, y0, y1, 0.05, 0.06); }
      plain(kit, t(1.0), 1.0, 0.8, 1.1, { frame: WF }); wn_(kit, t(3.25), 3.7, 0.9, 1.35, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, mull: 1, sill: SILL }); wn_(kit, t(1.2), 3.7, 0.9, 1.35, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, mull: 1, sill: SILL });
      lampW(kit, t(4.7), 2.6); pipe(kit, t(L - 0.12), 0, H, GUT);
    });
    fac(kit, R, 1, (t, L) => { // timpano beige verso l'incrocio (t da ovest): scala esterna di cemento, pianerottolo, tenda bianca, tettoia ondulata
      kit.box('plaster', WHT, ...span(t, 0, 1.9), 0, H, 0, 0.02); kit.box('plaster', BEI, ...span(t, 1.9, 4.3), 0, H, 0, 0.02); // volumetto bianco del pianerottolo, timpano beige
      wd(kit, t(4.0), 4.3, 0.85, 1.2, '#b8a890', true);
      // scala: sale da est (t 4.6) verso ovest fino al pianerottolo a 2.9 m
      const n = 15, y1 = 2.9, a0 = 4.6, a1 = 1.9, st = (a0 - a1) / n;
      for (let k = 0; k < n; k++) { const m = a0 - (k + 1) * st, y = (k + 1) * y1 / n; kit.box('matte', '#bdb8ae', ...span(t, m, m + st), 0, y, 0.02, 0.95); }
      for (let k = 0; k < n; k++) { const m = a0 - (k + 1) * st, y = (k + 1) * y1 / n; kit.box('matte', '#c6c1b6', ...span(t, m, m + st + 0.02), y, y + 0.9, 0.85, 0.98); } // parapetto pieno inclinato a gradoni
      kit.box('matte', '#bdb8ae', ...span(t, 0, a1), 2.75, 2.9, 0, 1.3); kit.box('matte', '#c6c1b6', ...span(t, 0, a1), 2.9, 3.8, 1.18, 1.3); // pianerottolo col parapetto
      sdoor(kit, t(0.95), 2.9, 0.85, 2.1, '#8a7a62', { glazed: true, frame: WF, step: null });
      kit.box('matte', '#3a6a3a', ...span(t, 0.05, a1), 3.85, 5.1, 1.24, 1.26); // telo ombreggiante verde
      { const g = new THREE.BoxGeometry(Math.abs(t(a1 + 0.1) - t(-0.1)), 0.04, 1.6); g.rotateX(-0.18); geo(kit, 'slats', g, '#9a9c9a', (t(a1 + 0.1) + t(-0.1)) / 2, 5.25, 0.75); } // tettoia ondulata sopra il pianerottolo
      kit.box('matte', '#ecebe6', ...span(t, 0.05, a1 - 0.05), 0.05, 2.55, 1.15, 1.2); for (let m = 0.15; m < a1 - 0.1; m += 0.18) kit.box('matte', '#d6d4ce', ...span(t, m, m + 0.05), 0.05, 2.55, 1.2, 1.23); // tenda bianca sotto
      { const g = new THREE.BoxGeometry(Math.abs(t(a1) - t(0)), 0.03, 1.4); g.rotateX(-0.12); geo(kit, 'slats', g, '#8e9090', (t(a1) + t(0)) / 2, 2.62, 0.7); }
      for (let k = 0; k < 4; k++) kit.box('matte', '#b9ab92', ...span(t, 2.0 + k * 1.2, 2.5 + k * 1.2), 0.3 + rnd() * 2, 0.6 + rnd() * 3, 0.02, 0.025); // macchie e crepe
    });
    fac(kit, R, 2, (t) => { for (const m of [2.0, 5.5]) wd(kit, t(m), 3.7, 0.9, 1.3, '#b8a890', true); }); // est (sul cortile)
    chimney(kit, ...at(F, 31.0, 13.0), rf.e - 0.2, rf.top + 0.6, { col: BEI, style: 'cotto', cap: '#8a6a5a' });
    // negozio di abbigliamento sul fronte di via Barina: avancorpo, vetrina coi manichini, porta, colonna col balconcino, tenda grigia
    const RS = F.R(34.66, 36.1, 10.9, 14.6), HS = 6.4;
    extrude(kit, RS, 0, HS, 'plaster', '#d6c7ae');
    const rs = roof(kit, F.R(28.72, 36.1, 10.9, 14.6), HS + 0.2 + 0.55 * 0.3, { ob: obF(F, 28.72, 36.1, 10.9, 14.6), eave: 0.55, pitch: 0.3, col: '#8a5a48', fascia: '#cdbfa6', soffit: '#ddd2bc', gutter: GUT, wall: '#d6c7ae' }); // negozio: due piani, padiglione
    chimney(kit, ...at(F, 33.0, 12.6), rs.e, rs.top + 0.9, { col: '#b0583e', style: 'slab', w: 0.55, d: 0.55, cap: '#8a5a48' });
    fac(kit, RS, 1, (t, L) => { // fronte del negozio (t da ovest)
      kit.box('matte', '#cfc4b4', ...span(t, 0, L), 0, 0.25, 0, 0.05);
      { const [a, b] = span(t, 0.15, 1.65); storefront(kit, a, b, 0.4, 2.55, '#e8e6e0', { n: 1 }); tp(kit.base, (a + b) / 2, 1.47, 0.03, b - a - 0.08, 2.1, tx.moda); }
      { const [a, b] = span(t, 1.85, 2.75); storefront(kit, a, b, 0.1, 2.55, '#2a4a3a', { n: 1 }); tp(kit.base, (a + b) / 2, 1.32, 0.03, b - a - 0.08, 2.4, tx.empty); }
      { const [a, b] = span(t, 2.95, 3.6); storefront(kit, a, b, 0.4, 2.55, '#e8e6e0', { n: 1 }); tp(kit.base, (a + b) / 2, 1.47, 0.03, b - a - 0.08, 2.1, tx.moda); }
      awn(kit, ...span(t, 1.8, 3.65), 3.0, 0.8, '#bdb6aa', '#b0a99c');
      kit.box('matte', '#f2efe8', ...span(t, 2.5, 2.9), 2.75, 2.95, 0, 0.03); // targhetta
    });
    // balconcino sopra il portico con la ringhiera color ruggine, sorretto dalla colonna
    flat(F, 34.66, 36.15, 9.75, 10.9, 3.05, 3.22, '#d8d0c0');
    { const [x, y] = at(F, 35.95, 9.95); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.12, 0.13, 3.05, 12); g.translate(0, 1.52, 0); kit.add('plaster', g, '#d8d0c0'); kit.box('matte', '#cfc6b6', -0.18, 0.18, 2.9, 3.05, -0.18, 0.18); I(kit); col.addPolygon(boxPolyRot(x, -y, 0.14, 0.14, 0), 3); }
    kit.base = F.M; for (const yy of [3.6, 3.9, 4.2]) kit.box('metal', '#8a4a2a', 34.7, 36.15, yy - 0.02, yy + 0.02, -10.92, -9.72); kit.box('metal', '#8a4a2a', 36.1, 36.15, 3.22, 4.22, -10.92, -9.72); I(kit);
    fac(kit, RS, 1, (t) => { // finestre ad arco gemelle al primo piano del negozio
      for (const m of [1.2, 2.5]) { const x = t(m); kit.box('dark', '#22262a', x - 0.45, x + 0.45, 3.8, 5.0, 0, 0.02); geo(kit, 'dark', new THREE.CircleGeometry(0.45, 14, 0, Math.PI), '#22262a', x, 5.0, 0.02); kit.box('glass', '#c8ccd0', x - 0.38, x + 0.38, 3.85, 4.98, 0.02, 0.03); archRing(kit, x, 5.0, 0.45, 0.1, '#f2efe8', 0, 0.04); kit.box('matte', '#f2efe8', x - 0.55, x + 0.55, 3.7, 3.8, 0, 0.08); }
      kit.box('matte', '#c9b99e', ...span(t, 0, 3.7), 3.3, 3.42, 0, 0.06); // marcapiano
    });
    fac(kit, R, 1, (t) => { fr_(kit, t(3.7), 3.22, 0.9, 2.2, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, sill: SILL }); }); // portafinestra del balconcino
    flat(F, 34.66, 37.4, 6.0, 15.2, 0, 0.05, '#cbbcaa'); // graniglia davanti al negozio
    // cortiletto della scala: recinto a paletti grigi col cartello, erbacce, ghiaia
    surface(o, [at(F, 33.2, 3.3), at(F, 36.5, 4.4), at(F, 36.5, 9.7), at(F, 34.66, 9.7), at(F, 34.66, 6.6), at(F, 33.2, 6.6)], 'dirt', 0.06);
    { const pts = [at(F, 33.1, 6.6), at(F, 33.4, 3.3), at(F, 36.5, 4.4), at(F, 36.6, 9.8)];
      for (let i = 0; i < pts.length - 1; i++) { const [A, Bq] = [pts[i], pts[i + 1]], L = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]), a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); kit.base = new THREE.Matrix4().makeRotationY(a).setPosition(A[0], 0, -A[1]);
        for (let x = 0.05; x < L; x += 0.11) { kit.box('metal', '#b8bcbe', x - 0.02, x + 0.02, 0, 1.05, -0.008, 0.008); const g = new THREE.ConeGeometry(0.028, 0.08, 4); g.translate(x, 1.09, 0); kit.add('metal', g, '#b8bcbe'); }
        for (const yy of [0.2, 0.85]) kit.box('metal', '#a8acae', 0, L, yy - 0.015, yy + 0.015, -0.015, 0.015); I(kit); col.addPolygon(boxPolyRot((A[0] + Bq[0]) / 2, -(A[1] + Bq[1]) / 2, L / 2, 0.08, a), 1.1); }
      const A = pts[1], Bq = pts[2], a = Math.atan2(Bq[1] - A[1], Bq[0] - A[0]); tp(new THREE.Matrix4().makeRotationY(a + Math.PI).setPosition((A[0] + Bq[0]) / 2, 0, -(A[1] + Bq[1]) / 2), 0, 0.75, 0.03, 0.8, 0.6, tx.vendesi, { double: true }); }
    for (const [u, v] of [[34.0, 4.8], [35.6, 6.2], [36.0, 8.6]]) bush(...at(F, u, v), 0.5 + rnd() * 0.3, 0.5, '#6a7a3a', 0.6);
    flat(F, 28.5, 33.2, 0.6, 6.6, 0, 0.06, '#a6a299'); // cemento davanti al portone grigio
    // vasi fioriti lungo la ringhierina del giardino accanto (via Barina)
    for (let k = 0; k < 6; k++) pot(58.6 + k * 1.3, -521.6, ['#d8506a', '#f0f0f0', '#e87a3a'][k % 3]);
    done('H49', [R, RS]);
  }

  // ==================================================== 57: casa bianca coi due oculi ovali
  {
    const F = F57, R = F.R(0, 4.6, -10.6, 0), RA = F.R(-0.8, 4.6, -15.0, -10.6), H = 7.4, W = '#e6e4dc';
    extrude(kit, R, 0, H, 'plaster', W); extrude(kit, RA, 0, 5.2, 'plaster', '#dcd6c8');
    const rf = roof(kit, R, H + 0.2 + 0.55 * 0.32, { ob: obF(F, 0, 4.6, -10.6, 0, true), eave: 0.55, pitch: 0.32, col: '#7a6a60', fascia: '#e2ded4', gutter: GUT, wall: W });
    roof(kit, RA, 5.2 + 0.2 + 0.4 * 0.3, { ob: obF(F, -0.8, 4.6, -15.0, -10.6), eave: 0.4, pitch: 0.3, col: '#8a6a58', fascia: '#cfc8b8', gutter: GUT, wall: '#dcd6c8' });
    fac(kit, R, 2, (t, L) => { // fronte su via Tito Livio (t da ovest)
      kit.box('matte', '#c8c2b4', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      wd(kit, t(1.1), 1.0, 0.85, 1.3, GRN, true); wd(kit, t(3.3), 1.0, 0.85, 1.3, GRN, true); // piano terra: solo due finestre con scuri chiusi
      wd(kit, t(1.1), 3.4, 0.85, 1.3, GRN, true); wd(kit, t(3.3), 3.4, 0.85, 1.3, GRN, true);
      for (const m of [1.1, 3.3]) { const x = t(m), g = new THREE.CircleGeometry(0.34, 18); g.scale(1.3, 0.8, 1); geo(kit, 'dark', g, '#2a2e32', x, 6.55, 0.02); const rg = new THREE.RingGeometry(0.34, 0.44, 18); rg.scale(1.3, 0.8, 1); geo(kit, 'matte', rg, '#f2f0ea', x, 6.55, 0.03); }
      kit.box('matte', '#c8c8c4', ...span(t, 2.1, 2.45), 0.6, 1.3, 0, 0.15); // contatore
      plaque(tp, tx, kit.base, t(2.3), 2.0, '6', 0.2, 0.16, { font: 'bold 60px Georgia' });
    });
    fac(kit, R, 3, (t) => { wd(kit, t(8.4), 3.4, 0.8, 1.2, GRN, true); plain(kit, t(7.2), 1.2, 0.6, 0.9, {}); pipe(kit, t(9.9), 0, H, '#8a6a50'); });
    fac(kit, R, 1, (t) => { wd(kit, t(4.0), 3.4, 0.8, 1.2, GRN, false); });
    fac(kit, RA, 3, (t) => { wd(kit, t(2.0), 2.8, 0.8, 1.1, GRN, true); });
    chimney(kit, ...at(F, 2.3, -8.6), rf.e, rf.top + 0.8, { col: W, style: 'cotto', cap: '#7a6a60' });
    done('H57', [R, RA]);
  }

  // ==================================================== 55: casa crema a due piani con le porte verdi
  {
    const F = F54, R = F.R(-7.3, 0, -11.5, 0), H = 5.9, W = '#e2dbc4';
    extrude(kit, R, 0, H, 'plaster', W);
    roof(kit, R, H + 0.2 + 0.6 * 0.3, { ob: obF(F, -7.3, 0, -11.5, 0), eave: 0.6, pitch: 0.3, col: '#8a6a58', fascia: '#7a6a5c', gutter: '#7a6a5c', wall: W });
    fac(kit, R, 2, (t, L) => { // fronte (t da ovest)
      kit.box('matte', '#c8bfa8', ...span(t, 0, L), 0, 0.4, 0, 0.05);
      sdoor(kit, t(1.2), 0.1, 1.2, 2.2, GRN2, { panels: true, frame: '#d8d0bc' });
      wd(kit, t(3.0), 1.0, 0.85, 1.35, GRN2, true);
      rw(kit, t(4.75), 0.85, 1.3, 1.5, '#c8763e', 0.95);
      sdoor(kit, t(6.5), 0.1, 1.05, 2.2, '#7a5a3c', { panels: true, frame: '#d8d0bc' });
      tileLedge(kit, ...span(t, 0, L), 2.75, 0.45, '#6a5a50');
      for (const m of [1.2, 3.1, 5.2]) wd(kit, t(m), 3.4, 0.85, 1.25, GRN2, true); // scuri tutti chiusi
      lampW(kit, t(5.7), 2.45); plaque(tp, tx, kit.base, t(7.0), 2.45, '4', 0.2, 0.16, { font: 'bold 60px Georgia' });
      for (let k = 0; k < 5; k++) kit.box('matte', shade(W, 0.9), ...span(t, rnd() * 6, rnd() * 6 + 0.8), 0.4, 0.4 + rnd() * 1.2, 0.0, 0.01); // umidità alla base
    });
    done('H55', [R]);
  }

  // ==================================================== 54: casa alta crema scrostata con gli avvolgibili arancio
  const R54poly = [[15.5, -535.3], [19.8, -533.9], FS.p(0.45, -10.6), [19.0, -546.1]];
  {
    const F = F54, H = 8.4, W = '#ddd5bc', R = F.R(0, 4.5, -11.4, 0);
    extrude(kit, R54poly, 0, H, 'plaster', W);
    roof(kit, R, H + 0.2 + 0.5 * 0.34, { ob: obF(F, 0, 4.5, -11.0, 0), eave: 0.5, pitch: 0.34, col: '#7a6a5e', fascia: '#cfc6b0', gutter: '#7a6a5c', wall: W });
    fac(kit, R, 2, (t, L) => {
      kit.box('matte', '#c8bfa8', ...span(t, 0, L), 0, 0.4, 0, 0.05);
      rw(kit, t(2.3), 0.85, 1.4, 1.55, '#c8763e', 0.95); rw(kit, t(2.3), 3.6, 1.2, 1.4, '#c8763e', 0.95); rw(kit, t(2.3), 6.3, 1.2, 1.35, '#c8763e', 0.95);
      tileLedge(kit, ...span(t, 0, L), 2.75, 0.45, '#6a5a50');
      for (let k = 0; k < 7; k++) kit.box('matte', rnd() < 0.5 ? '#c9bfa4' : '#b8b09a', ...span(t, rnd() * 3.6, rnd() * 3.6 + 0.6), 3 + rnd() * 5, 3.3 + rnd() * 5, 0.0, 0.012); // intonaco scrostato e macchie
      pipe(kit, t(0.12), 0, H, '#7a6a5c');
      plaque(tp, tx, kit.base, t(0.7), 2.3, '2', 0.2, 0.16, { font: 'bold 60px Georgia' });
    });
    done('H54', [R54poly]);
  }

  // ==================================================== 50: casa salmone col sottoportico, la pasticceria e il panificio
  {
    const F = FS, SAL = '#e2a07c', ST = '#ece6da', H = 6.8;
    const R = F.R(0.45, 22.7, -10.6, 0.2), RA = F.R(4.1, 22.7, -10.6, 0.2), RP = F.R(0.45, 4.1, -10.6, 0.2);
    extrude(kit, RA, 0, H, 'plaster', SAL); extrude(kit, RP, 4.45, H, 'plaster', SAL);
    { const r = 1.825, cx = 2.275, s = new THREE.Shape(); s.moveTo(0.45, 2.6); s.lineTo(0.45, 4.46); s.lineTo(4.1, 4.46); s.lineTo(4.1, 2.6); s.absarc(cx, 2.6, r, 0, Math.PI, false); // volta del sottoportico
      const g = new THREE.ExtrudeGeometry(s, { depth: 10.8, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -0.2); kit.base = F.M; kit.add('plaster', g, '#ddd6c8'); I(kit); }
    flat(F, 0.45, 4.1, -10.6, 0.2, 0, 0.06, '#9e9a92'); // fondo del sottoportico
    const rf = roof(kit, R, H + 0.2 + 0.65 * 0.32, { ob: obF(F, 0.45, 22.7, -10.6, 0.2), eave: 0.65, pitch: 0.32, col: '#6f6862', fascia: '#ece6da', soffit: '#e8e0d2', gutter: '#6a6e70', wall: SAL });
    fac(kit, R, 2, (t, L) => { // fronte (t da ovest)
      kit.box('matte', '#d9d4c8', ...span(t, 0, L), 0, 0.35, 0, 0.06);
      kit.box('matte', ST, ...span(t, 0, L), 3.75, 3.87, 0, 0.06); // marcapiano
      kit.box('matte', ST, ...span(t, 0, L), H - 0.05, H + 0.15, 0, 0.12); // cornicione
      { const x = (t(0.05) + t(3.7)) / 2; archRing(kit, x, 2.6, 1.825, 0.2, ST, 0, 0.06); for (const sx of [-1, 1]) kit.box('matte', ST, x + sx * 1.825 - (sx > 0 ? 0 : 0.2), x + sx * 1.825 + (sx > 0 ? 0.2 : 0), 0, 2.6, 0, 0.06); kit.box('matte', ST, x - 0.12, x + 0.12, 4.25, 4.62, 0, 0.08); } // sottoportico
      arched(kit, tp, t(6.2), 0.5, 2.4, 2.6, { map: tx.empty, frame: '#3a3d40' });
      arched(kit, tp, t(9.2), 0.5, 2.4, 2.6, { map: tx.affitta, frame: '#3a3d40' });
      arched(kit, tp, t(11.55), 0.1, 1.0, 2.75, { door: '#3a3226', sill: false });
      tp(kit.base, t(13.25), 3.15, 0.03, 2.0, 1.0, tx.oval); // insegna ovale
      arched(kit, tp, t(14.85), 0.1, 1.1, 2.8, { door: '#2c2622', sill: false }); kit.box('matte', '#3a3a3a', t(14.85) - 0.6, t(14.85) + 0.6, 0.0, 0.02, 0, 0.6); // ingresso della pasticceria con lo zerbino
      arched(kit, tp, t(17.2), 0.45, 2.3, 2.6, { map: tx.pastWin, frame: '#2e3236' });
      arched(kit, tp, t(20.1), 0.45, 2.3, 2.6, { map: tx.panWin, frame: '#2e3236' });
      kit.box('dark', '#2a2c2e', ...span(t, 15.6, 15.9), 1.3, 1.6, 0.0, 0.08); // cassetta delle lettere
      // primo piano: finestre con la mostra in pietra, scuri verdi chiusi o portefinestre col parapetto in ferro
      for (const [m, kind] of [[5.4, 'w'], [7.4, 'f'], [9.4, 'w'], [11.4, 'g'], [13.4, 'f'], [15.4, 'w'], [17.4, 'g'], [19.4, 'w'], [21.4, 'w']]) {
        const x = t(m), sur = { col: ST, w: 0.13 };
        if (kind === 'f') { fr_(kit, x, 3.9, 0.9, 2.2, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, sill: ST, surround: sur }); rail(kit, x - 0.5, x + 0.5, 3.9, 0.2, 0.95, '#2a2a2a', 'bars', { step: 0.11 }); kit.box('matte', ST, x - 0.55, x + 0.55, 3.82, 3.9, 0, 0.3); }
        else if (kind === 'g') wd(kit, x, 4.3, 0.85, 1.4, '#55605a', true, { surround: sur, sill: ST }); else wn_(kit, x, 4.3, 0.85, 1.4, { frame: WF, glass: '#2a3036', shut: { type: 'none' }, mull: 1, sill: ST, surround: sur });
      }
      pipe(kit, t(4.25), 0, H, '#6a6e70'); pipe(kit, t(L - 0.12), 0, H, '#6a6e70');
      lampW(kit, t(4.0), 3.2);
    });
    fac(kit, R, 0, (t, L) => { for (const m of [6, 9.5, 13, 16.5, 20]) { wd(kit, t(m), 1.0, 0.9, 1.3, GRN, true); wd(kit, t(m), 4.2, 0.9, 1.3, GRN, rnd() < 0.5); } sdoor(kit, t(8.0), 0.05, 1.0, 2.3, '#6a4a32', { glazed: true }); });
    // nel sottoportico: condizionatori, porticina ad arco sul fianco, contatori
    fac(kit, RA, 3, (t) => { ac(kit, t(3.0), 3.4); ac(kit, t(4.2), 3.4); sdoor(kit, t(6.5), 0.05, 0.9, 2.2, '#5a4a3a', { panels: true }); kit.box('matte', '#d0ccc4', ...span(t, 8.6, 9.2), 0.5, 1.6, 0, 0.22); });
    // comignoli in pietra scura: la coppia grande in mezzo e uno verso est
    for (const u of [10.3, 11.2]) chimney(kit, ...at(F, u, -2.6), rf.e, rf.top + 1.5, { col: '#8a8278', style: 'slab', w: 0.85, d: 0.75, cap: '#6e6860' });
    chimney(kit, ...at(F, 19.6, -3.0), rf.e, rf.top + 1.1, { col: '#8a8278', style: 'slab', w: 0.8, d: 0.7, cap: '#6e6860' });
    // marciapiede in lastre col cordolo, rastrelliere, paracarro giallo all'angolo
    flat(F, 0.45, 22.8, 0.2, 1.4, 0, 0.11, '#b4b0a6'); flat(F, 0.45, 22.8, 1.3, 1.45, 0, 0.13, '#c9c6c0');
    rack(F, 7.2, 0.75, 4); rack(F, 18.8, 0.75, 4);
    { const [x, y] = at(F, 22.9, 0.7); kit.base = new THREE.Matrix4().makeTranslation(x, 0, -y); const g = new THREE.CylinderGeometry(0.1, 0.1, 0.9, 10); g.translate(0, 0.45, 0); kit.add('matte', g, '#e8b820'); kit.box('dark', '#2a2a2a', -0.105, 0.105, 0.7, 0.78, -0.105, 0.105); I(kit); } // niente collisione: sta sul filo della carreggiata
    { const [x, y] = at(F, 22.5, 0.75); signPole(kit, x, y, 1, 0, ['noEntry'], 2.0); }
    done('H50', [RA]); // il sottoportico resta percorribile: la volta e il corpo sopra non hanno collisione
  }

  // ==================================================== 56: casa bianca nella corte dietro il sottoportico
  {
    const F = FS, P = B.get(CP.H56)?.poly ?? [], H = 6.9, W = '#efede6';
    if (P.length) {
      extrude(kit, P, 0, H, 'plaster', W);
      roof(kit, F.R(14.2, 24.6, -24.8, -10.4), H + 0.2 + 0.5 * 0.3, { ob: obF(F, 14.4, 24.4, -24.6, -10.5, true), eave: 0.5, pitch: 0.3, col: '#8a5a46', fascia: '#e6e2d8', gutter: GUT, wall: W });
      const RW = F.R(14.97, 22.2, -19.6, -10.5);
      fac(kit, RW, 3, (t) => { for (const m of [2.0, 5.5]) { wd(kit, t(m), 1.0, 0.9, 1.3, '#7a5a3c', false); wd(kit, t(m), 4.0, 0.9, 1.3, '#7a5a3c', true); } sdoor(kit, t(7.6), 0.05, 1.0, 2.3, '#6a4a32', { glazed: true }); balcony(kit, ...span(t, 1.2, 2.8), 3.7, 0.9, { rail: '#e8e8e4', style: 'bars' }); });
      done('H56', [P]);
    }
    // corte: cemento, lauro, bidoni, utilitaria
    surface(o, [at(F, 0.45, -10.6), at(F, 14.9, -10.6), at(F, 14.2, -22.5), at(F, 2.2, -22.5)], 'concrete', 0.06);
    tree('broad', ...at(F, 6.5, -13.0), 4.2, 0.9, '#3e6a32', 0.55); bush(...at(F, 4.2, -12.2), 1.6, 1.0, '#3a6a30');
    car(...at(F, 10.5, -17.0), F.ang + Math.PI / 2, '#c8ccd0', 'hatchback');
  }

  // ==================================================== 51, 52: palazzina gialla coi riquadri bianchi
  {
    const F = F51, YEL = '#e6cf8a', PAN = '#f1ecdc', H = 9.3;
    const R51 = F.R(0, 9.6, -12.3, 0.3), R52 = F.R(9.6, 12.6, -10.75, 0.3), R = F.R(0, 12.6, -10.75, 0.3);
    extrude(kit, R51, 0, H, 'plaster', YEL); extrude(kit, R52, 0, H, 'plaster', YEL);
    roof(kit, F.R(0, 12.6, -12.3, 0.3), H + 0.2 + 0.45 * 0.26, { ob: obF(F, 0, 12.6, -12.3, 0.3), eave: 0.45, pitch: 0.26, col: '#8a6a5a', fascia: '#e8dcb0', soffit: '#ece2c0', gutter: GUT, wall: YEL });
    fac(kit, R, 2, (t, L) => { // fronte (t da ovest)
      kit.box('matte', '#d8d0b8', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      const cols = [[2.0, 'f'], [4.6, 's'], [7.6, 'f'], [10.3, 's']];
      for (const [m, k] of cols) { const x = t(m);
        for (const y of [3.3, 6.4]) { if (k === 'f') { boxWin(kit, x, y - 0.35, 1.0, 2.25, null, { rail: true }); kit.box('matte', GRN, x + 0.52, x + 1.0, y - 0.35, y + 1.9, 0.0, 0.05); } else boxWin(kit, x, y + 0.35, 0.75, 1.05, PAN); }
        if (k === 'f') boxWin(kit, x, 0.85, 1.0, 1.2, null, { grate: true }); }
      sdoor(kit, t(11.35), 0.1, 1.0, 2.3, '#5a3e2a', { glazed: true, frame: '#4a3020' }); kit.box('matte', '#f4f2ec', ...span(t, 9.85, 10.75), 0.1, 2.4, 0, 0.04); kit.box('metal', '#c8ccd0', ...span(t, 10.1, 10.5), 1.3, 1.6, 0.04, 0.06); // portone e pannello coi campanelli
      kit.box('matte', '#d2c8a8', ...span(t, 0, L), 3.0, 3.03, 0, 0.012); // cavo
      pipe(kit, t(6.0), 0, H, '#5a5e60');
    });
    fac(kit, R51, 0, (t) => { for (const m of [2.0, 5.0, 8.0]) for (const y of [1.0, 4.0, 7.0]) boxWin(kit, t(m), y, 0.9, 1.2, null, { shut: rnd() < 0.4 }); });
    done('H51', [R51]); done('H52', [R52]);
  }

  // ==================================================== 53: palazzina bianca coi riquadri gialli e i coppi rossi (angolo di via Trutta)
  {
    const F = F51, WH = '#efece2', PAN = '#e5ca88', H = 9.2;
    const R = F.R(12.6, 23.3, -10.7, 0.3), RB = F.R(20.4, 24.6, -12.4, -10.7);
    extrude(kit, R, 0, H, 'plaster', WH); extrude(kit, RB, 0, 6.2, 'plaster', WH);
    roof(kit, R, H + 0.2 + 0.5 * 0.3, { ob: obF(F, 12.6, 23.3, -10.7, 0.3), eave: 0.5, pitch: 0.3, col: ROOFR, fascia: '#e8e4d8', soffit: '#ece8de', gutter: GUT, wall: WH });
    roof(kit, RB, 6.2 + 0.2 + 0.4 * 0.3, { ob: obF(F, 20.4, 24.6, -12.4, -10.7), eave: 0.4, pitch: 0.3, col: ROOFR, fascia: '#e8e4d8', gutter: GUT, wall: WH });
    fac(kit, R, 2, (t, L) => { // fronte su via Barina (t da ovest)
      kit.box('matte', '#d8d4c8', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      const cols = [[1.3, 's'], [3.5, 'f'], [5.6, 's'], [7.8, 'f'], [9.6, 's']];
      for (const [m, k] of cols) { const x = t(m);
        if (k === 'f') { boxWin(kit, x, 2.95, 1.0, 2.25, null, { rail: true }); kit.box('matte', GRN, x + 0.52, x + 1.0, 2.95, 5.2, 0.0, 0.05); boxWin(kit, x, 6.75, 0.8, 1.05, null, { grate: true }); boxWin(kit, x, 0.85, 1.0, 1.2, null, { grate: true }); }
        else { boxWin(kit, x, 3.65, 0.75, 1.05, PAN); boxWin(kit, x, 6.75, 0.8, 1.05, null, { grate: true }); kit.box('matte', PAN, x - 0.45, x + 0.45, 0.6, 1.6, 0, 0.025); }
      }
      kit.box('matte', '#d8d2c0', ...span(t, 0, L), 3.0, 3.03, 0, 0.012);
      plaque(tp, tx, kit.base, t(0.55), 2.75, 'VIA BARINA', 0.62, 0.24);
    });
    fac(kit, R, 1, (t, L) => { // est su via Trutta (t da sud): portone bianco, finestre, lanterna sull'angolo
      kit.box('matte', '#d8d4c8', ...span(t, 0, L), 0, 0.35, 0, 0.05);
      for (const m of [2.0, 7.4]) boxWin(kit, t(m), 0.85, 1.0, 1.2, null, { grate: true });
      sdoor(kit, t(4.8), 0.1, 1.4, 2.3, '#f4f2ec', { panels: true, frame: '#e0ddd4' });
      for (const m of [2.0, 4.8, 7.4, 9.6]) { boxWin(kit, t(m), 3.65, 0.8, 1.15, m === 4.8 ? PAN : null, { shut: m === 9.6 }); boxWin(kit, t(m), 6.75, 0.75, 1.0, null, { grate: true }); }
      { const x = t(L - 0.2); kit.box('metal', '#3a3a38', x - 0.03, x + 0.03, 4.4, 4.46, 0, 0.6); kit.box('dark', '#2a2a2a', x - 0.12, x + 0.12, 4.0, 4.4, 0.5, 0.74); kit.box('glass', '#f2ead0', x - 0.09, x + 0.09, 4.05, 4.35, 0.52, 0.72); }
    });
    done('H53', [R, RB]);
  }

  // ==================================================== segnaletica davanti al capitello
  { const [x, y] = [45.0, -523.9]; signPole(kit, x, y, -0.6, 0.8, ['stop'], 1.4); } // sull'isola del capitello (collisione già sua)

  // parabola sul tetto (aiuto locale)
  function satDishTop(k, [x, y], y0) { k.base = new THREE.Matrix4().makeTranslation(x, 0, -y); satDish(k, 0, y0 + 0.8); I(k); }
}
