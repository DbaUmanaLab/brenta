// Mappa vettoriale in stile pianta d'archivio: fondo blu notte con la griglia e la pioggia, edifici azzurri bordati di bianco,
// strade come corridoi scuri dai margini chiari, nomi in serif chiaro sopra gli edifici e lungo le vie.
// Tutto è disegnato da tracciati (Path2D) in metri, divisi in riquadri da 200 m: si disegnano solo i riquadri in vista,
// quindi la stessa mappa serve la vista grande (zoom libero, sempre nitida) e la minimappa (pochi riquadri a ogni fotogramma).
const TILE = 200;
const FONT = "Georgia, 'Times New Roman', serif";
const AREA_COL = {
  farmland: '#10232a', wheat: '#11252a', farmyard: '#13272e', forest: '#0e2e28', wood: '#0e2e28', scrub: '#10302b', park: '#11372f', cemetery: '#143730',
  pitch: '#143f37', plaza: '#1a394a', parking: '#163142', industrial: '#142a37', commercial: '#142a37', quarry: '#172a30', whiteGravel: '#1a3240',
};
const SOFT = new Set(['path', 'track', 'footway', 'steps', 'cycleway', 'bridleway']);
const MINOR = new Set(['service', ...SOFT]);
const BLD = ['#29607a', '#2e6883', '#33708c'], BLD_LOW = '#22526a', LOW_KINDS = new Set(['shed', 'garage', 'greenhouse', 'transformer_tower']);
const POI_LABEL = new Set(['capitello', 'memoriale', 'fontana']);
// edifici notevoli ricostruiti in dettaglio: nomi generici (l'insegna del vecchio cinema è l'unico nome proprio)
const LANDMARKS = [[367674964, 'Pasticceria'], [367675850, 'Cartoleria'], [367675309, 'Bar'], [367675796, 'Alimentari'], [367675925, 'Elettronica'], [367673671, 'Teatro'], [367675885, 'Ufficio postale'], [367670208, 'Banca'],
  [367671507, 'Farmacia'], [367676016, 'Ex cinema San Francisco'], [367671944, 'Campanile']];

const bbox = (pts) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
};
const centroid = (poly) => { // baricentro dell'area (cade dentro le piante normali)
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const f = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    a += f; cx += (poly[j][0] + poly[i][0]) * f; cy += (poly[j][1] + poly[i][1]) * f;
  }
  if (Math.abs(a) < 1e-6) { const b = bbox(poly); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  return [cx / (3 * a), cy / (3 * a)];
};

export class MapView {
  constructor(world) {
    this.world = world;
    const map = world.map;
    this.tiles = new Map();
    const tileAt = (b) => {
      const k = Math.floor((b[0] + b[2]) / 2 / TILE) + ',' + Math.floor((b[1] + b[3]) / 2 / TILE);
      let t = this.tiles.get(k);
      if (!t) this.tiles.set(k, (t = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity, P: {} }));
      t.x0 = Math.min(t.x0, b[0]); t.y0 = Math.min(t.y0, b[1]); t.x1 = Math.max(t.x1, b[2]); t.y1 = Math.max(t.y1, b[3]);
      return t;
    };
    const P = (t, key) => t.P[key] || (t.P[key] = new Path2D());
    const ring = (p, pts) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y))); p.closePath(); };
    const poly = (keys, pts, holes) => {
      if (!pts || pts.length < 3) return;
      const t = tileAt(bbox(pts));
      for (const key of keys) { const p = P(t, key); ring(p, pts); for (const h of holes || []) ring(p, h); }
    };
    const line = (key, pts) => { // spezzata a pezzi di al massimo ~120 m, ciascuno nel suo riquadro
      let piece = [pts[0]], len = 0;
      const flush = () => { if (piece.length < 2) return; const p = P(tileAt(bbox(piece)), key); piece.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y))); };
      for (let i = 1; i < pts.length; i++) {
        piece.push(pts[i]); len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (len > 120 && i < pts.length - 1) { flush(); piece = [pts[i]]; len = 0; }
      }
      flush();
    };
    const wkey = (w) => Math.max(1, Math.round(w * 2) / 2);

    for (const a of map.areas) if (AREA_COL[a.k]) poly(['a:' + a.k], a.poly, a.holes);
    for (const w of map.water) poly(['water'], w.poly, w.holes);
    this.wwW = new Set(); this.roadW = new Set();
    for (const w of map.waterways) { if (w.t === 'river') continue; const k = wkey(w.w || 2); this.wwW.add(k); line('ww:' + k, w.pts); }
    for (const r of map.rail || []) line('rail', r);
    for (const r of map.roads) {
      if (r.pts.length < 2) continue;
      if (SOFT.has(r.t)) { line('soft', r.pts); continue; }
      const k = wkey(r.w || 4); this.roadW.add(k); line('r:' + k, r.pts);
    }
    this.wwW = [...this.wwW].sort((a, b) => b - a); this.roadW = [...this.roadW].sort((a, b) => b - a);
    this.bpoly = new Map();
    for (const b of map.buildings) {
      this.bpoly.set(b.id, b.poly);
      const fill = LOW_KINDS.has(b.k) ? 'bl' : 'b' + (Math.abs(b.id * 7 + 3) % 3);
      poly([fill, 'bo'], b.poly, b.holes);
    }

    // nomi: vie (una spezzata per tratto), aree con nome, località, punti d'interesse con nome
    this.roads = new Map();
    const rank = { trunk: 0, primary: 0, secondary: 1, tertiary: 2, unclassified: 3, residential: 3, living_street: 3, service: 5 };
    for (const r of map.roads) {
      if (!r.name || MINOR.has(r.t) || r.pts.length < 2) continue;
      const e = this.roads.get(r.name) || { name: r.name, rank: 9, lines: [] };
      e.rank = Math.min(e.rank, rank[r.t] ?? 4); e.lines.push(r.pts); this.roads.set(r.name, e);
    }
    this.roads = [...this.roads.values()].sort((a, b) => a.rank - b.rank);
    this.named = (map.named || []).filter((a) => a.poly && a.name).map((a) => { const [x, y] = centroid(a.poly); return { name: a.name, x, y, area: a.area || 0 }; }).sort((a, b) => b.area - a.area);
    this.localities = map.localities || [];
    this.pois = (map.pois || []).filter((p) => p.name && POI_LABEL.has(p.k));
    this.dots = (map.pois || []).filter((p) => !POI_LABEL.has(p.k));
    this.landmarks = LANDMARKS.map(([id, name]) => { const c = this.buildingCenter(id); return c && { name, x: c[0], y: c[1] }; }).filter(Boolean);

    // pioggia: tratti diagonali chiari, ripetuti sullo schermo
    const rc = document.createElement('canvas'); rc.width = rc.height = 256;
    const rg = rc.getContext('2d');
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 300 - 20, y = Math.random() * 300 - 30, l = 12 + Math.random() * 26;
      rg.strokeStyle = `rgba(200,225,235,${0.03 + Math.random() * 0.07})`; rg.lineWidth = 1;
      rg.beginPath(); rg.moveTo(x, y); rg.lineTo(x - l * 0.22, y + l); rg.stroke();
    }
    this.rain = rc;
  }

  // centroide di un edificio (dati) o null
  buildingCenter(id) { const p = this.bpoly.get(id); return p ? centroid(p) : null; }

  // disegna i livelli della mappa: la terna corrente ha l'origine al centro della vista (eventualmente ruotata);
  // (cx, cy) è il centro in dati (x est, y nord), s i pixel per metro, rad il raggio della vista in metri
  paint(g, cx, cy, s, rad, o = {}) {
    const vis = [];
    for (const t of this.tiles.values()) if (t.x1 >= cx - rad && t.x0 <= cx + rad && t.y1 >= cy - rad && t.y0 <= cy + rad) vis.push(t);
    const px = 1 / s;
    const each = (key, fn) => { for (const t of vis) { const p = t.P[key]; if (p) fn(p); } };
    const fill = (p) => g.fill(p, 'evenodd'), stroke = (p) => g.stroke(p);
    g.save();
    g.scale(s, s); g.translate(-cx, cy);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.grid && s > 0.15) { // griglia del foglio ogni 100 m, più marcata ogni 500 m
      const x0 = Math.floor((cx - rad) / 100) * 100, x1 = cx + rad, y0 = Math.floor((cy - rad) / 100) * 100, y1 = cy + rad;
      for (const major of [false, true]) {
        g.strokeStyle = major ? 'rgba(120,175,200,0.11)' : 'rgba(120,175,200,0.05)'; g.lineWidth = px;
        g.beginPath();
        for (let x = x0; x <= x1; x += 100) if ((x % 500 === 0) === major) { g.moveTo(x, -(cy + rad)); g.lineTo(x, -(cy - rad)); }
        for (let y = y0; y <= y1; y += 100) if ((y % 500 === 0) === major) { g.moveTo(cx - rad, -y); g.lineTo(cx + rad, -y); }
        g.stroke();
      }
    }
    for (const [k, c] of Object.entries(AREA_COL)) { g.fillStyle = c; each('a:' + k, fill); }
    g.fillStyle = '#05263a'; each('water', fill);
    g.strokeStyle = '#5d97b2'; g.lineWidth = 1.2 * px; each('water', stroke);
    for (const w of this.wwW) { g.strokeStyle = '#5d97b2'; g.lineWidth = w + 2.2 * px; each('ww:' + w, stroke); }
    for (const w of this.wwW) { g.strokeStyle = '#05263a'; g.lineWidth = w; each('ww:' + w, stroke); }
    g.strokeStyle = '#86a9b9'; g.lineWidth = Math.max(1.4 * px, 0.9); g.setLineDash([7 * px, 5 * px]); each('rail', stroke); g.setLineDash([]);
    for (const w of this.roadW) { g.strokeStyle = 'rgba(150,196,214,0.55)'; g.lineWidth = w + 2 * px; each('r:' + w, stroke); }
    for (const w of this.roadW) { g.strokeStyle = '#132e3d'; g.lineWidth = w; each('r:' + w, stroke); }
    g.strokeStyle = s < 0.6 ? 'rgba(140,182,198,0.3)' : 'rgba(140,182,198,0.55)'; g.lineWidth = Math.max(px, 0.5);
    if (s >= 0.6) g.setLineDash([3 * px, 3 * px]); // sentieri tratteggiati solo da vicino
    each('soft', stroke); g.setLineDash([]);
    if (!o.minimap) { g.strokeStyle = 'rgba(150,215,240,0.2)'; g.lineWidth = Math.min(4 * px, 1.6); each('bo', stroke); } // alone del bordo
    BLD.forEach((c, i) => { g.fillStyle = c; each('b' + i, fill); });
    g.fillStyle = BLD_LOW; each('bl', fill);
    if (o.highlight?.length) { // edifici dei luoghi conosciuti: più chiari
      g.fillStyle = '#4f93b2';
      for (const id of o.highlight) { const p = this.bpoly.get(id); if (!p) continue; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y))); g.closePath(); g.fill(); }
    }
    g.strokeStyle = '#e4f3f8'; g.lineWidth = Math.min(1.25 * px, 0.5); each('bo', stroke);
    if (!o.minimap && s > 1.6) { g.fillStyle = 'rgba(214,236,244,0.7)'; for (const d of this.dots) if (Math.abs(d.x - cx) < rad && Math.abs(d.y - cy) < rad) { g.beginPath(); g.arc(d.x, -d.y, 2.2 * px, 0, 7); g.fill(); } }
    g.restore();
  }

  // nomi in coordinate schermo (identità): view = { cx, cy, s, w, h }; places = [{ label, x, y }] luoghi del gioco conosciuti
  labels(g, v, places = []) {
    const { cx, cy, s, w, h } = v;
    const S = (x, y) => [w / 2 + (x - cx) * s, h / 2 - (y - cy) * s];
    const placed = [];
    const free = (x0, y0, x1, y1) => {
      if (x1 < 0 || y1 < 0 || x0 > w || y0 > h) return false;
      for (const r of placed) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false;
      placed.push([x0, y0, x1, y1]); return true;
    };
    const text = (t, x, y, font, fill, o = {}) => {
      g.font = font; const tw = g.measureText(t).width, th = parseFloat(font.match(/(\d+)px/)[1]);
      if (!free(x - tw / 2 - 4, y - th * 0.7, x + tw / 2 + 4, y + th * 0.7)) return false;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = o.halo ?? 3.5; g.strokeStyle = 'rgba(4,14,20,0.9)'; g.strokeText(t, x, y);
      g.fillStyle = fill; g.fillText(t, x, y);
      return true;
    };
    g.save(); g.lineJoin = 'round';
    // 1) luoghi del gioco: lettere bianche sopra l'edificio
    for (const p of places) { const [x, y] = S(p.x, p.y); text(p.label, x, y, `bold ${s > 2.5 ? 16 : 14}px ${FONT}`, '#f4fbfd', { halo: 4 }); }
    // edifici notevoli
    if (s > 0.9) for (const l of this.landmarks) { const [x, y] = S(l.x, l.y); text(l.name, x, y, `bold ${s > 2.5 ? 14 : 12}px ${FONT}`, '#dbeff6'); }
    // 2) località: maiuscole spaziate, solo da lontano
    if (s < 1.8) for (const l of this.localities) { const [x, y] = S(l.x, l.y); text(l.name.toUpperCase().split('').join(' '), x, y, `${l.k === 'village' ? 26 : 18}px ${FONT}`, '#dceef5', { halo: 5 }); }
    // 3) aree con nome (parchi, scuole, cimitero, fiume)
    for (const a of this.named) {
      if (s < (a.area > 50000 ? 0.12 : a.area > 5000 ? 0.45 : 1.1)) continue;
      if (places.some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 60)) continue; // il luogo del gioco ha già il suo nome
      const [x, y] = S(a.x, a.y); text(a.name, x, y, `italic ${a.area > 50000 ? 15 : 13}px ${FONT}`, '#a9d3e2');
    }
    // 4) capitelli, lapidi, fontane
    if (s > 1.3) for (const p of this.pois) { const [x, y] = S(p.x, p.y); text(p.name, x, y - 12, `italic 12px ${FONT}`, '#c8e4ee'); }
    // 5) vie: lungo il tratto visibile più lungo, con le lettere sempre leggibili
    if (s > 0.35) {
      for (const r of this.roads) {
        if (s < [0.35, 0.45, 0.6, 0.9, 0.9, 1.4][Math.min(5, r.rank)]) continue;
        const font = `${r.rank <= 1 ? 'bold ' : ''}${s > 3 ? 14 : 12}px ${FONT}`; g.font = font;
        const tw = g.measureText(r.name).width;
        let best = null;
        for (const l of r.lines) for (let i = 1; i < l.length; i++) {
          const [ax, ay] = S(l[i - 1][0], l[i - 1][1]), [bx, by] = S(l[i][0], l[i][1]), len = Math.hypot(bx - ax, by - ay);
          const mx = (ax + bx) / 2, my = (ay + by) / 2;
          if (len < tw + 18 || mx < 20 || my < 20 || mx > w - 20 || my > h - 20) continue;
          if (!best || len > best.len) best = { len, mx, my, a: Math.atan2(by - ay, bx - ax) };
        }
        if (!best) continue;
        let a = best.a; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
        const c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), hw = (tw / 2) * c + 7 * sn, hh = (tw / 2) * sn + 7 * c;
        if (!free(best.mx - hw, best.my - hh, best.mx + hw, best.my + hh)) continue;
        g.save(); g.translate(best.mx, best.my); g.rotate(a);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,20,0.85)'; g.strokeText(r.name, 0, 0);
        g.fillStyle = '#cfe7f0'; g.fillText(r.name, 0, 0);
        g.restore();
      }
    }
    g.restore();
  }

  // foglio intero: fondo, griglia, mappa, pioggia, vignettatura, cartiglio, nord e scala
  sheet(g, v, o = {}) {
    const { cx, cy, s, w, h } = v;
    g.fillStyle = '#081620'; g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.7);
    glow.addColorStop(0, 'rgba(40,80,100,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2);
    this.paint(g, cx, cy, s, Math.hypot(w, h) / 2 / s + 20, { grid: true, highlight: o.highlight });
    g.restore();
    this.labels(g, v, o.places);
    if (o.overlay) o.overlay();
    g.fillStyle = g.createPattern(this.rain, 'repeat'); g.fillRect(0, 0, w, h);
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    // cornice a doppio filo
    g.strokeStyle = 'rgba(200,225,235,0.55)'; g.lineWidth = 1.5; g.strokeRect(10.5, 10.5, w - 21, h - 21);
    g.strokeStyle = 'rgba(200,225,235,0.25)'; g.lineWidth = 1; g.strokeRect(15.5, 15.5, w - 31, h - 31);
    // cartiglio
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = `bold 40px ${FONT}`; g.lineWidth = 6; g.strokeStyle = 'rgba(4,14,20,0.85)'; g.strokeText('FONTANIVA', 34, 66);
    g.fillStyle = '#e8eef0'; g.fillText('FONTANIVA', 34, 66);
    g.font = `italic 15px ${FONT}`; g.fillStyle = '#9fc4d2'; g.fillText('Pianta del paese — copia d’archivio', 36, 90);
    // nord
    const nx = w - 56, ny = 62;
    g.strokeStyle = '#cfe7f0'; g.fillStyle = '#cfe7f0'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(nx, ny, 22, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(nx, ny - 18); g.lineTo(nx + 6, ny + 4); g.lineTo(nx, ny); g.lineTo(nx - 6, ny + 4); g.closePath(); g.fill();
    g.font = `bold 14px ${FONT}`; g.textAlign = 'center'; g.fillText('N', nx, ny - 26);
    // scala grafica
    const steps = [10, 20, 50, 100, 200, 500, 1000], m = steps.find((q) => q * s >= 90) || 1000, L = m * s, sx = 34, sy = h - 40;
    g.strokeStyle = '#cfe7f0'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(sx, sy); g.lineTo(sx + L, sy); g.lineTo(sx + L, sy - 6); g.moveTo(sx + L / 2, sy); g.lineTo(sx + L / 2, sy - 4); g.stroke();
    g.font = `13px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#cfe7f0'; g.fillText(m >= 1000 ? `${m / 1000} km` : `${m} m`, sx + L + 8, sy + 1);
  }
}
