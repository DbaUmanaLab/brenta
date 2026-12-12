// Murales sulla testata sud della scuola Battisti (foto dell'utente, 2025): volto di donna su fondo quasi nero, capelli raccolti,
// orecchino di piume a sinistra, fiore giallo, bianco e rosso e mano a destra. Ridipinto a mano sul canvas: nessuna foto nel progetto.
// Il canvas copre la testata (11,9 × 7,6 m).
export const MURAL_W = 1536, MURAL_H = 980;

export function drawMural(g) {
  const W = MURAL_W, H = MURAL_H;
  let seed = 77; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blur = (px, fn) => { g.save(); g.filter = px ? `blur(${px}px)` : 'none'; fn(); g.restore(); };
  const path = (p, close = true) => { // curva morbida per i punti dati
    g.beginPath(); const n = p.length, at = (i) => (close ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
    g.moveTo(...p[0]);
    for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6; g.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]); }
    if (close) g.closePath();
  };
  const fill = (p, c, b = 0) => blur(b, () => { g.fillStyle = c; path(p); g.fill(); });
  const line = (p, c, w, b = 0) => blur(b, () => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; path(p, false); g.stroke(); });
  const glow = (x, y, rx, ry, c, a = 1, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); g.globalAlpha = a; const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c); q.addColorStop(0.55, c + '88'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };

  // fondo
  g.fillStyle = '#14161b'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) glow(r() * W, r() * H, 60 + r() * 200, 60 + r() * 160, ['#20242c', '#0d0e12', '#262022', '#191d26'][Math.floor(r() * 4)], 0.5);

  // collo e spalle
  fill([[398, 690], [372, 800], [330, 900], [300, 990], [840, 990], [812, 890], [752, 800], [728, 690]], '#6a4434', 8);
  glow(560, 820, 200, 120, '#2e1a16', 0.95); glow(430, 900, 60, 130, '#3c241c', 0.8); glow(690, 920, 80, 110, '#8a5a44', 0.55);
  line([[470, 830], [520, 900], [545, 975]], '#3e251d', 10, 6); line([[680, 830], [640, 900], [610, 975]], '#4a2c22', 10, 6);

  // capelli raccolti
  fill([[250, 420], [230, 250], [290, 80], [420, -30], [640, -50], [800, 10], [880, 150], [890, 330], [850, 470], [800, 300], [740, 150], [600, 50], [430, 80], [340, 220], [310, 420], [300, 560], [262, 540]], '#2b1f1c', 5);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 260; i++) { // ciocche tirate indietro: dall'attaccatura verso la nuca, lungo il cranio
    const t = r(), a = Math.PI * (0.98 + t * 1.04), k = 1.02 + r() * 0.1, x = 566 + Math.cos(a) * 262 * k, y = 360 + Math.sin(a) * 318 * k, o = 0.2 + r() * 0.16;
    line([[x, y], [566 + Math.cos(a + 0.05) * 300 * (k + o * 0.4), 360 + Math.sin(a + 0.05) * 350 * (k + o * 0.4)], [566 + Math.cos(a + 0.14) * 320 * (k + o * 0.5), 360 + Math.sin(a + 0.14) * 380 * (k + o * 0.5)]], ['#3c2c28', '#4c3630', '#120d0c', '#5a4038'][Math.floor(r() * 4)], 2 + r() * 4, 3.5);
  }

  g.globalAlpha = 1;
  // orecchio
  fill([[300, 420], [272, 410], [262, 470], [276, 545], [304, 580], [322, 540]], '#80503e', 3); line([[292, 432], [278, 470], [290, 530]], '#4a2a20', 7, 3);

  // volto: ovale di tre quarti, ombra a sinistra e sotto
  const face = [[318, 330], [345, 190], [430, 92], [560, 52], [690, 84], [778, 180], [808, 320], [806, 430], [786, 540], [744, 640], [676, 724], [590, 766], [506, 744], [424, 670], [356, 560], [322, 440]];
  fill(face, '#8e5c47', 3);
  g.save(); path(face); g.clip();
  glow(560, 190, 270, 170, '#b98468', 0.75); glow(640, 150, 150, 80, '#d0a084', 0.5);          // fronte
  glow(330, 420, 120, 360, '#4e2e24', 0.95); glow(800, 430, 70, 330, '#5a362a', 0.8);            // lati
  glow(440, 480, 90, 80, '#a86a50', 0.6); glow(716, 480, 90, 85, '#c08064', 0.75);               // zigomi
  glow(400, 600, 110, 110, '#5c3629', 0.75); glow(740, 620, 90, 100, '#6a4132', 0.6);            // guance in ombra
  glow(578, 730, 120, 60, '#a06a52', 0.55); glow(580, 775, 220, 46, '#3a2019', 0.95);            // mento
  glow(590, 60, 260, 46, '#33201a', 0.9);                                                         // attaccatura
  // occhiaie e radice del naso
  glow(454, 336, 100, 62, '#4e2d24', 0.95); glow(706, 338, 92, 60, '#54322a', 0.9); glow(560, 300, 34, 80, '#7a4a38', 0.6);
  // naso
  glow(592, 400, 28, 130, '#cf9a7c', 0.75); glow(548, 420, 26, 120, '#5e382b', 0.8); glow(586, 494, 44, 36, '#c28a6e', 0.8);
  glow(534, 506, 26, 24, '#7a4a39', 0.9); glow(640, 504, 24, 22, '#8c5944', 0.9);
  line([[512, 512], [524, 534], [556, 526], [586, 540], [614, 526], [646, 532], [658, 508]], '#3a201a', 8, 4);
  fill([[532, 522], [552, 516], [562, 528], [544, 534]], '#1c0e0c', 2); fill([[610, 526], [622, 514], [642, 520], [628, 532]], '#1c0e0c', 2);
  glow(586, 566, 20, 30, '#6a3e30', 0.8);
  g.restore();

  // occhi
  const eye = (cx, cy, s, dir) => {
    const p = (x, y) => [cx + x * s * dir, cy + y * s];
    const E = [p(-62, 8), p(-34, -18), p(2, -26), p(38, -14), p(60, 8), p(30, 22), p(-4, 26), p(-38, 20)];
    fill(E, '#c9bcb4', 1); g.save(); path(E); g.clip(); glow(cx - 46 * s * dir, cy, 30 * s, 40 * s, '#6a4a44', 0.8); glow(cx + 50 * s * dir, cy, 26 * s, 40 * s, '#6a4a44', 0.8);
    g.fillStyle = '#1e1210'; g.beginPath(); g.arc(cx + 2, cy - 1, 25 * s, 0, 7); g.fill(); glow(cx + 2, cy + 6, 20 * s, 18 * s, '#5c3826', 0.9); g.fillStyle = '#050404'; g.beginPath(); g.arc(cx + 2, cy - 1, 11 * s, 0, 7); g.fill();
    blur(3, () => { g.fillStyle = 'rgba(10,6,6,.75)'; g.fillRect(cx - 80 * s, cy - 34 * s, 160 * s, 18 * s); }); g.restore();
    g.fillStyle = '#f4f0ea'; g.beginPath(); g.arc(cx - 7, cy - 10, 4.5 * s, 0, 7); g.fill();
    line([p(-66, 10), p(-36, -19), p(2, -28), p(40, -16), p(70, 4)], '#0e0807', 9 * s, 1); line([p(-54, 12), p(-20, 26), p(20, 25), p(58, 10)], '#3c211a', 4 * s, 1.5);
    line([p(-60, -20), p(-30, -42), p(6, -48), p(44, -36), p(66, -16)], '#3a2019', 6 * s, 3); line([p(-40, 44), p(0, 52), p(40, 42)], '#5e382b', 7 * s, 5);
    for (let k = 0; k < 9; k++) line([p(10 + k * 7, -26 + k * 3.2), p(16 + k * 8.6, -42 + k * 3.4)], '#0e0807', 2.4, 0.4);
  };
  eye(462, 346, 1, -1); eye(704, 350, 0.95, 1);
  // sopracciglia ad arco
  const brow = (p, c) => { fill(p, c, 3); };
  brow([[372, 298], [402, 254], [452, 236], [506, 252], [538, 280], [536, 296], [498, 276], [450, 262], [408, 274]], '#150d0c'); brow([[634, 288], [656, 262], [706, 246], [760, 258], [792, 296], [760, 280], [708, 272], [660, 284], [638, 300]], '#170e0d');
  for (let i = 0; i < 70; i++) { const t = r(), L = r() < 0.5, x = L ? 384 + t * 146 : 644 + t * 140, y = L ? 282 - Math.sin(t * 2.5 + 0.35) * 36 : 290 - Math.sin(t * 2.4 + 0.5) * 34; line([[x, y + 6], [x + (L ? -8 : 8), y - 8]], '#0c0706', 1.6, 0.5); }

  // labbra
  fill([[490, 632], [526, 604], [562, 588], [584, 598], [608, 588], [644, 605], [678, 632], [636, 638], [584, 636], [530, 638]], '#4e2220', 2);
  fill([[496, 634], [532, 638], [584, 638], [636, 638], [674, 634], [642, 682], [586, 704], [526, 684]], '#70352f', 2);
  glow(590, 668, 50, 20, '#a85a4e', 0.7); line([[494, 633], [536, 637], [562, 631], [584, 636], [608, 631], [634, 637], [676, 633]], '#1c0909', 6, 1.5); glow(586, 722, 70, 14, '#4a281f', 0.85);
  glow(400, 560, 130, 300, '#1c1010', 0.45); glow(560, 420, 420, 460, '#2a1612', 0.3); // penombra generale

  // pennellate e luce calda sulla pelle
  g.save(); path(face); g.clip(); for (let i = 0; i < 260; i++) { const x = 310 + r() * 500, y = 60 + r() * 700, a = r() * 6.28; g.globalAlpha = 0.03 + r() * 0.03; line([[x, y], [x + Math.cos(a) * 30, y + Math.sin(a) * 30]], r() < 0.5 ? '#d8a488' : '#3c2018', 12 + r() * 16, 8); } g.restore();
  g.globalAlpha = 1;

  // orecchino di piume a sinistra: gancio d'oro, piume bianche e arancio
  line([[286, 576], [270, 606], [236, 612]], '#d8c89a', 5);
  const feather = (x0, y0, len, wd, a, c1, c2) => { g.save(); g.translate(x0, y0); g.rotate(a); fill([[0, 0], [wd * 0.8, len * 0.22], [wd, len * 0.6], [wd * 0.3, len], [-wd * 0.5, len * 0.8], [-wd * 0.9, len * 0.4], [-wd * 0.5, len * 0.1]], c1, 1.5);
    for (let k = 0; k < 34; k++) { const t = k / 34, s = k % 2 ? 1 : -1; line([[0, len * t], [s * wd * Math.sin(t * 2.7 + 0.2) * 0.9, len * (t + 0.12)]], r() < 0.5 ? c2 : c1, 2 + r() * 3, 0.5); } line([[0, 0], [0, len * 0.95]], '#eee6d6', 2.5); g.restore(); };
  feather(226, 596, 190, 44, 0.12, '#b8451f', '#f08a3a'); feather(204, 640, 220, 48, 0.42, '#cfd2cc', '#f4f2ea'); feather(246, 690, 170, 34, 0.2, '#8f9a98', '#e6e8e2');

  // fiore: petali gialli, bianchi e rossi, stelo verso l'alto
  line([[1010, 470], [1000, 380], [1016, 270]], '#c8962a', 22, 2);
  const petal = (x, y, len, wd, a, c, d) => { g.save(); g.translate(x, y); g.rotate(a); fill([[0, 0], [wd, -len * 0.35], [wd * 0.6, -len * 0.85], [0, -len], [-wd * 0.6, -len * 0.85], [-wd, -len * 0.35]], c, 1); for (let k = -2; k <= 2; k++) line([[k * wd * 0.12, -8], [k * wd * 0.32, -len * 0.5], [k * wd * 0.16, -len * 0.9]], d, 2.5, 0.6); g.restore(); };
  for (const [x, y, a, l] of [[1004, 400, -0.5, 80], [1018, 360, 0.55, 78], [1000, 320, -0.45, 72], [1020, 290, 0.4, 66], [1012, 260, 0, 76]]) petal(x, y, l, 24, a, '#e8b21c', '#fbe27a');
  for (let k = 0; k < 11; k++) { const a = -2.7 + k * 0.54; petal(1010, 530, 150 + (k % 3) * 16, 38, a, ['#ece6dc', '#c2453c', '#f0b81e'][k % 3], ['#b8a89a', '#7c1f22', '#b87a10'][k % 3]); }
  glow(1010, 530, 60, 60, '#8a3a2a', 0.95); for (let k = 0; k < 40; k++) { g.fillStyle = r() < 0.5 ? '#f6d24a' : '#5a1c1a'; g.beginPath(); g.arc(1010 + (r() - 0.5) * 60, 530 + (r() - 0.5) * 60, 3 + r() * 4, 0, 7); g.fill(); }
  for (const [x, y, a] of [[914, 560, -1.1], [930, 620, -1.9]]) petal(x, y, 110, 30, a, '#d9dcd2', '#9aa69c');

  // mano: dita che reggono lo stelo, palmo in basso a destra
  const finger = (p, w) => { line(p, '#4c2d23', w + 10, 4); line(p, '#a36c54', w, 3); line(p.map(([x, y]) => [x - w * 0.16, y]), '#d19b7e', w * 0.34, 7); };
  fill([[1010, 800], [1090, 720], [1230, 700], [1330, 790], [1350, 990], [1020, 990]], '#7c4e3c', 6); glow(1180, 860, 150, 120, '#a8725a', 0.7); glow(1300, 900, 70, 140, '#3e241c', 0.8);
  finger([[1040, 990], [1012, 850], [1006, 700], [1012, 606]], 58); finger([[1110, 860], [1092, 760], [1070, 680], [1034, 634]], 54); finger([[1190, 850], [1180, 740], [1140, 660], [1084, 628]], 52); finger([[1270, 860], [1262, 760], [1222, 690], [1168, 664]], 46);
  for (const [x, y, a] of [[1013, 612, 0], [1036, 636, -0.9], [1086, 630, -1.1]]) { g.save(); g.translate(x, y); g.rotate(a); fill([[-13, 18], [-12, -6], [0, -16], [12, -6], [13, 18], [0, 24]], '#e6b8a0', 1); g.restore(); }
  glow(1180, 820, 260, 260, '#1e1210', 0.55);
  // grande foglia scura e riflessi blu dietro la mano
  for (let k = 0; k < 9; k++) petal(1330 + (k % 3) * 40, 520 + k * 26, 190, 40, 0.5 + k * 0.17, '#1a2227', '#2c3a40');

  // intonaco: grana e colature leggere
  for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(r() * W, r() * H, 2, 2); }
  for (let i = 0; i < 7; i++) { const x = r() * W, l = g.createLinearGradient(0, 0, 0, H * 0.6); l.addColorStop(0, 'rgba(190,195,200,.07)'); l.addColorStop(1, 'rgba(190,195,200,0)'); g.fillStyle = l; g.fillRect(x, 0, 4 + r() * 16, H * 0.6); }
}
