// Interfaccia: HUD, dialoghi, pannelli, minimappa.
const $ = (id) => document.getElementById(id);

export class UI {
  constructor(world, input) {
    this.world = world;
    this.input = input;
    this.dialogActive = false;
    this.panelOpen = false;
    this._toastT = null;
    this.mm = $('minimap').getContext('2d');
    this.frame = 0;
    this._buildMapImage();
  }

  show() { $('hud').classList.remove('hidden'); }
  clock(t) { $('clock').textContent = t; }
  objective(t) {
    const el = $('objective');
    el.textContent = t || '';
    el.style.display = t ? 'block' : 'none';
  }
  location(street, place) {
    $('loc-street').textContent = street;
    $('loc-place').textContent = place;
    const el = $('location');
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  prompt(t) { $('prompt').textContent = t || ''; }
  quick(t) { $('quick').innerHTML = t; }
  toast(t, ms = 3500) {
    const el = $('toast');
    el.textContent = t; el.style.opacity = 1;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => (el.style.opacity = 0), ms);
  }
  bars(p) {
    $('bar-hp').style.transform = `scaleX(${p.hp / 100})`;
    $('bar-st').style.transform = `scaleX(${p.stamina / 100})`;
    $('bar-sn').style.transform = `scaleX(${p.sanity / 100})`;
    $('bar-bt').style.transform = `scaleX(${p.battery / 100})`;
    $('bar-bt').parentElement.style.visibility = p.hasTorch ? 'visible' : 'hidden';
  }
  fade(v) { $('fade').style.opacity = v; }
  effects(sanity, danger) {
    const s = 1 - sanity / 100;
    $('noise').style.opacity = Math.min(0.5, s * 0.55 + danger * 0.15);
    $('vignette').style.background = `radial-gradient(ellipse at center, transparent ${45 - s * 25 - danger * 10}%, rgba(${Math.floor(danger * 60)},0,0,.9) 100%)`;
    const canvas = document.querySelector('#app canvas');
    if (canvas) canvas.style.filter = s > 0.55 ? `saturate(${1 - (s - 0.55)}) hue-rotate(${Math.sin(performance.now() / 900) * (s - 0.55) * 40}deg)` : '';
  }

  // ---- dialoghi: lines = [{name, text, choices:[...] }] → Promise<indice ultima scelta>
  async dialog(lines) {
    this.dialogActive = true;
    $('dialog').classList.remove('hidden');
    let choice = -1;
    const queue = [...lines];
    while (queue.length) {
      const l = queue.shift();
      $('dialog-name').textContent = l.name || '';
      $('dialog-text').textContent = l.text;
      const box = $('dialog-choices');
      box.innerHTML = '';
      if (l.choices) {
        $('dialog-hint').textContent = '[1-' + l.choices.length + '] o clic per scegliere';
        this.input.unlock();
        choice = await new Promise((res) => {
          l.choices.forEach((c, i) => {
            const b = document.createElement('button');
            b.textContent = `${i + 1}. ${c}`;
            b.onclick = () => res(i);
            box.appendChild(b);
          });
          const onKey = (e) => {
            const n = parseInt(e.key, 10);
            if (n >= 1 && n <= l.choices.length) { removeEventListener('keydown', onKey); res(n - 1); }
          };
          addEventListener('keydown', onKey);
        });
        box.innerHTML = '';
        if (l.after) queue.unshift(...(l.after[choice] || []));
      } else {
        $('dialog-hint').textContent = '[Spazio / E / clic] continua';
        await new Promise((res) => {
          const done = (e) => {
            if (e.type === 'keydown' && !['Space', 'KeyE', 'Enter'].includes(e.code)) return;
            removeEventListener('keydown', done); removeEventListener('mousedown', done);
            res();
          };
          setTimeout(() => { addEventListener('keydown', done); addEventListener('mousedown', done); }, 250);
        });
      }
    }
    $('dialog').classList.add('hidden');
    this.dialogActive = false;
    this.input.lock();
    return choice;
  }

  // ---- pannelli
  openPanel(html, after) {
    this.panelOpen = true;
    $('panel-inner').innerHTML = html;
    $('panel').classList.remove('hidden');
    if (after) after($('panel-inner'));
  }
  closePanel() {
    this.panelOpen = false;
    $('panel').classList.add('hidden');
  }

  inventory(state) {
    const inv = state.inv;
    const frag = [...inv.frammenti].map((f) => `<li>Frammento della reliquia — ${f}</li>`).join('');
    const pages = [...inv.pagine].sort().map((p) => `<div class="note"><b>Diario di Don Lorenzo — pagina ${p}</b>\n${state.pageText[p]}</div>`).join('');
    const notes = state.notes.map((n) => `<div class="note"><b>${n.title}</b>\n${n.text}</div>`).join('');
    this.openPanel(`
      <h3>Inventario</h3>
      <ul>
        ${inv.torcia ? '<li>Torcia</li>' : ''}
        ${inv.spranga ? '<li>Spranga di ferro (attacco più forte)</li>' : ''}
        <li>Acqua benedetta: ${inv.acqua} &nbsp;[Q]</li>
        <li>Ceri votivi: ${inv.ceri} &nbsp;[R] (ripristinano la sanità)</li>
        <li>Batterie: ${inv.batterie} &nbsp;(si usano da sole quando la torcia è scarica)</li>
        ${inv.motorino ? '<li>Motorino rubato, pronto alla fuga</li>' : ''}
        ${frag || '<li><i>Nessun frammento della reliquia</i></li>'}
      </ul>
      <h3>Diario e documenti</h3>
      ${pages}${notes || (pages ? '' : '<i>Nessun documento</i>')}
    `);
  }

  _buildMapImage() {
    const map = this.world.map, B = map.bounds;
    const S = 0.5; // px per metro
    const c = document.createElement('canvas');
    c.width = Math.ceil((B.maxX - B.minX) * S); c.height = Math.ceil((B.maxY - B.minY) * S);
    const g = c.getContext('2d');
    const P = (x, y) => [(x - B.minX) * S, (B.maxY - y) * S];
    g.fillStyle = '#d9d0bc'; g.fillRect(0, 0, c.width, c.height);
    const fillPoly = (poly, col) => { g.fillStyle = col; g.beginPath(); poly.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); g.fill(); };
    const AC = { forest: '#9aa784', scrub: '#aeb48e', farmland: '#d3c99a', industrial: '#bdb6b0', quarry: '#c4b49a', cemetery: '#a9b394', park: '#a8bb8c', pitch: '#9dbb88' };
    for (const a of map.areas) if (AC[a.k]) fillPoly(a.poly, AC[a.k]);
    for (const w of map.water) fillPoly(w.poly, '#6d8fa0');
    g.lineCap = 'round';
    for (const w of map.waterways) { if (w.t === 'river') continue; g.strokeStyle = '#6d8fa0'; g.lineWidth = Math.max(1, w.w * S); g.beginPath(); w.pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke(); }
    for (const r of map.roads) {
      g.strokeStyle = ['path', 'track', 'footway'].includes(r.t) ? '#a8977a' : '#f4efe4';
      g.lineWidth = Math.max(1, r.w * S * 1.2);
      g.beginPath(); r.pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke();
    }
    for (const b of map.buildings) fillPoly(b.poly, b.place ? '#8a2a1e' : '#8f8577');
    // nomi delle vie principali
    g.fillStyle = '#4a4030'; g.font = '11px Georgia';
    const seen = new Set();
    for (const r of map.roads) {
      if (!r.name || seen.has(r.name) || r.pts.length < 2 || ['path', 'footway', 'service'].includes(r.t)) continue;
      seen.add(r.name);
      const m = r.pts[Math.floor(r.pts.length / 2)];
      const [a, b] = P(m[0], m[1]);
      g.fillText(r.name, a + 3, b - 3);
    }
    this.mapImg = c; this.mapScale = S;
  }

  fullMap(player, state) {
    const B = this.world.map.bounds, S = this.mapScale;
    this.openPanel('<h3>Mappa di Fontaniva</h3><canvas id="bigmap"></canvas><div style="font-size:12px;color:#888;margin-top:6px">Dati cartografici © OpenStreetMap contributors (ODbL) · Foto di riferimento © Mapillary contributors (CC BY-SA 4.0)</div>', (el) => {
      const cv = el.querySelector('#bigmap');
      cv.width = this.mapImg.width; cv.height = this.mapImg.height;
      const g = cv.getContext('2d');
      g.drawImage(this.mapImg, 0, 0);
      g.font = 'bold 13px Georgia';
      for (const [k, p] of Object.entries(this.world.places)) {
        if (!state.known.has(k)) continue;
        const x = (p.x - B.minX) * S, y = (B.maxY - p.y) * S;
        g.fillStyle = '#5a140c'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill();
        g.fillStyle = '#2a1a10'; g.fillText(p.label, x + 8, y + 4);
      }
      if (state.target) {
        const tx = (state.target.x - B.minX) * S, ty = (B.maxY + state.target.z) * S;
        g.fillStyle = '#ffcc33'; g.strokeStyle = '#000'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(tx, ty - 10); g.lineTo(tx + 8, ty); g.lineTo(tx, ty + 10); g.lineTo(tx - 8, ty); g.closePath(); g.stroke(); g.fill();
        g.fillStyle = '#000'; g.font = 'bold 13px Georgia'; g.fillText('Obiettivo', tx + 12, ty + 4);
      }
      const px = (player.pos.x - B.minX) * S, py = (B.maxY + player.pos.z) * S;
      g.save(); g.translate(px, py); g.rotate(-player.yaw + Math.PI);
      g.fillStyle = '#0a3a8a'; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 7); g.lineTo(-6, 7); g.closePath(); g.fill();
      g.restore();
      // centra lo scroll sul giocatore
      const panel = document.getElementById('panel');
      requestAnimationFrame(() => { panel.scrollTop = py * (cv.clientWidth / cv.width) - panel.clientHeight / 2; });
    });
  }

  minimap(player, target, disturbed) {
    if (this.frame++ % 2) return;
    const g = this.mm, R = 90, S = 0.9; // 0.9 px per metro → raggio 100 m
    g.save();
    g.clearRect(0, 0, 180, 180);
    g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.clip();
    g.fillStyle = 'rgba(10,10,10,.75)'; g.fillRect(0, 0, 180, 180);
    const B = this.world.map.bounds, ms = this.mapScale;
    const t = performance.now() / 1000;
    g.translate(R, R);
    g.rotate(player.camYaw); // la direzione della telecamera è sempre in alto
    if (disturbed > 0.6) {
      // nebbia/sanità bassa: la mappa sparisce, restano i segnali
      g.rotate(-player.camYaw);
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,200,200,${Math.random() * 0.25})`; g.fillRect(Math.random() * 180 - R, Math.random() * 180 - R, 2, 2); }
      g.rotate(player.camYaw);
    } else {
      const k = S / ms;
      g.globalAlpha = 0.9 - disturbed;
      g.drawImage(this.mapImg, -(player.pos.x - B.minX) * S, -(B.maxY + player.pos.z) * S, this.mapImg.width * k, this.mapImg.height * k);
      g.globalAlpha = 1;
    }

    // Obiettivo
    let dist = null;
    if (target) {
      const dx = (target.x - player.pos.x) * S, dz = (target.z - player.pos.z) * S;
      const d = Math.hypot(dx, dz);
      dist = d / S;
      if (d < R - 14) {
        // dentro la mappa: rombo giallo con anello pulsante
        const pr = 7 + (t * 12) % 12;
        g.strokeStyle = `rgba(255,204,51,${1 - ((t * 12) % 12) / 12})`; g.lineWidth = 2;
        g.beginPath(); g.arc(dx, dz, pr, 0, 7); g.stroke();
        g.save(); g.translate(dx, dz); g.rotate(-player.camYaw);
        g.fillStyle = '#ffcc33'; g.strokeStyle = '#000'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 0); g.lineTo(0, 8); g.lineTo(-6, 0); g.closePath(); g.stroke(); g.fill();
        g.restore();
      } else {
        // fuori: freccia sul bordo che punta verso l'obiettivo
        const ux = dx / d, uz = dz / d, e = R - 12;
        g.save(); g.translate(ux * e, uz * e); g.rotate(Math.atan2(uz, ux));
        g.fillStyle = '#ffcc33'; g.strokeStyle = '#000'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -7); g.lineTo(-2, 0); g.lineTo(-6, 7); g.closePath(); g.stroke(); g.fill();
        g.restore();
      }
    }

    // Giocatore: cono di vista (telecamera) + freccia nella direzione di Marco
    g.save(); g.rotate(-player.camYaw);
    const cone = g.createRadialGradient(0, 0, 2, 0, 0, 55);
    cone.addColorStop(0, 'rgba(120,190,255,.45)'); cone.addColorStop(1, 'rgba(120,190,255,0)');
    g.fillStyle = cone;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 55, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.closePath(); g.fill();
    g.restore();
    g.save(); g.rotate(Math.PI - player.yaw);
    g.fillStyle = '#3aa0ff'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.stroke(); g.fill();
    g.restore();
    g.restore();

    // Nord sul bordo e distanza dall'obiettivo
    const a = player.camYaw, nr = R - 9;
    g.font = 'bold 12px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#000'; g.beginPath(); g.arc(R + nr * Math.sin(a), R - nr * Math.cos(a), 8, 0, 7); g.fill();
    g.fillStyle = '#e8dcc0'; g.fillText('N', R + nr * Math.sin(a), R - nr * Math.cos(a) + 1);
    if (dist !== null) {
      const txt = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
      g.font = 'bold 13px Georgia';
      const w = g.measureText(txt).width + 14;
      g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(R - w / 2, 180 - 26, w, 18);
      g.fillStyle = '#ffcc33'; g.fillText('◆ ' + txt, R, 180 - 16);
    }
  }
}
