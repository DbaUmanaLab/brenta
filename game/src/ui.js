// Interfaccia: HUD, dialoghi, pannelli, minimappa.
import { SCENES } from './stage.js';
import { MapView } from './mapview.js';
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
    this.mapView = new MapView(world); // mappa vettoriale (mappa grande e minimappa)
    this.mapZoom = 1.2;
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

  // ---- foto statica del luogo durante i dialoghi (public/scenes/<key>.jpg); nightmare = viraggio rosso-seppia degli atti notturni
  // look = aspetto del personaggio con cui si parla: lo stage (stage.js) lo disegna dentro la foto, illuminato come il luogo
  // La foto copre tutto lo schermo (ritaglio centrato sul punto `focus` del luogo, vedi SCENES in stage.js); Marco
  // compare sempre in primo piano (me), l'interlocutore solo se c'è
  showScene(key, { nightmare = false, look = null, me = 'marco' } = {}) {
    const el = $('scene'), img = el.querySelector('img'), url = `${import.meta.env.BASE_URL}scenes/${key}.jpg`;
    this.sceneKey = key;
    if (!this._sceneResize) { img.addEventListener('load', () => this.layoutScene()); }
    img.src = url; el.querySelector('.bg').style.backgroundImage = `url("${url}")`;
    if (img.complete) this.layoutScene();
    if (!this._sceneResize) { this._sceneResize = () => this.layoutScene(); window.addEventListener('resize', this._sceneResize); }
    el.classList.toggle('nightmare', nightmare);
    el.classList.remove('hidden');
    document.body.classList.add('in-scene');
    this.stage?.show(key, look, img, el.querySelector('canvas.stage'), me);
  }
  layoutScene() {
    const el = $('scene'), fr = el.querySelector('.frame'), img = el.querySelector('img');
    if (!img.naturalWidth) return;
    const ar = img.naturalWidth / img.naturalHeight, vw = window.innerWidth, vh = window.innerHeight;
    let w = vw, h = vw / ar;
    if (h < vh) { h = vh; w = vh * ar; }
    const f = SCENES[this.sceneKey]?.focus ?? [0.5, 0.5];
    const left = Math.min(0, Math.max(vw - w, vw / 2 - f[0] * w)), top = Math.min(0, Math.max(vh - h, vh / 2 - f[1] * h));
    Object.assign(fr.style, { width: `${w}px`, height: `${h}px`, left: `${left}px`, top: `${top}px`, transformOrigin: `${f[0] * 100}% ${f[1] * 100}%` });
  }
  hideScene() { this.sceneKey = null; $('scene').classList.add('hidden'); document.body.classList.remove('in-scene'); this.stage?.hide(); }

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

  // indice di ricerca della mappa: luoghi del gioco, vie, aree con nome, frazioni, punti di interesse
  _searchIndex() {
    if (this._index) return this._index;
    const map = this.world.map, out = [];
    const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const add = (name, kind, x, y, lines) => { if (name) out.push({ name, kind, x, y, lines, key: norm(name) }); };
    for (const p of Object.values(this.world.places)) add(p.label, 'luogo', p.x, p.y);
    const roads = new Map();
    for (const r of map.roads) if (r.name) (roads.get(r.name) || roads.set(r.name, []).get(r.name)).push(r.pts);
    for (const [name, lines] of roads) {
      // il vertice più vicino al baricentro della via
      let cx = 0, cy = 0, n = 0;
      for (const l of lines) for (const [x, y] of l) { cx += x; cy += y; n++; }
      cx /= n; cy /= n;
      let best = lines[0][0], bd = Infinity;
      for (const l of lines) for (const q of l) { const d = Math.hypot(q[0] - cx, q[1] - cy); if (d < bd) { bd = d; best = q; } }
      add(name, 'via', best[0], best[1], lines);
    }
    for (const a of map.named || []) {
      let cx = 0, cy = 0; for (const [x, y] of a.poly) { cx += x; cy += y; }
      add(a.name, 'area', cx / a.poly.length, cy / a.poly.length);
    }
    for (const l of map.localities || []) add(l.name, l.k === 'village' ? 'paese' : 'frazione', l.x, l.y);
    for (const p of map.pois || []) add(p.name, p.k, p.x, p.y);
    this._norm = norm;
    return (this._index = out);
  }

  fullMap(player, state) {
    const mv = this.mapView;
    const btn = 'width:34px;height:34px;margin:0 0 6px;display:block;background:rgba(8,22,32,.9);border:1px solid #6f97a8;color:#dceef5;font:bold 18px Georgia;cursor:pointer';
    this.openPanel(`<div style="display:flex;gap:16px;align-items:center;margin-bottom:8px">
        <h3 style="margin:0;white-space:nowrap">Mappa di Fontaniva</h3>
        <div style="position:relative;flex:1">
          <input id="mapq" type="text" placeholder="Cerca una via o un luogo…  (Invio: mostra · doppio clic o ›: vai)" autocomplete="off"
            style="width:100%;box-sizing:border-box;padding:7px 10px;background:#0c1c26;border:1px solid #3d6274;color:#dceef5;font:14px Georgia">
          <div id="mapres" style="position:absolute;left:0;right:0;top:100%;z-index:3;max-height:240px;overflow-y:auto;background:rgba(6,16,22,.97)"></div>
        </div>
      </div>
      <div style="position:relative">
        <canvas id="bigmap" style="display:block;width:100%;height:calc(88vh - 150px);background:#081620;cursor:grab;touch-action:none"></canvas>
        <div style="position:absolute;right:28px;bottom:28px">
          <button data-z="1" title="Ingrandisci" style="${btn}">+</button><button data-z="-1" title="Riduci" style="${btn}">−</button><button data-z="0" title="Centra su di te" style="${btn}">⌖</button>
        </div>
      </div>
      <div style="font-size:12px;color:#888;margin-top:6px">Rotella: zoom · trascina: sposta · doppio clic: vai qui (debug) · Dati cartografici © OpenStreetMap contributors (ODbL) · Foto di riferimento © Mapillary contributors (CC BY-SA 4.0)</div>`, (el) => {
      const cv = el.querySelector('#bigmap'), g = cv.getContext('2d');
      const view = { cx: player.pos.x, cy: -player.pos.z, s: this.mapZoom, w: 0, h: 0 };
      let sel = null, raf = 0;
      const known = () => Object.entries(this.world.places).filter(([k]) => state.known.has(k)).map(([, p]) => {
        const c = p.building != null ? mv.buildingCenter(p.building) : null;
        return { label: p.label, x: c ? c[0] : p.x, y: c ? c[1] : p.y, building: p.building };
      });
      const toScreen = (x, y) => [view.w / 2 + (x - view.cx) * view.s, view.h / 2 - (y - view.cy) * view.s];
      const toMap = (sx, sy) => [view.cx + (sx - view.w / 2) / view.s, view.cy - (sy - view.h / 2) / view.s];
      const overlay = () => {
        if (sel) { // risultato della ricerca: via evidenziata e segnaposto
          g.lineCap = 'round'; g.lineJoin = 'round';
          for (const l of sel.lines || []) {
            g.strokeStyle = 'rgba(230,70,30,0.8)'; g.lineWidth = Math.max(4, 6 * view.s);
            g.beginPath(); l.forEach(([x, y], i) => { const [a, b] = toScreen(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke();
          }
          const [x, y] = toScreen(sel.x, sel.y);
          g.strokeStyle = '#ff5a2a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke();
          g.fillStyle = '#ff5a2a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
          g.font = 'bold 15px Georgia'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#06121a';
          g.strokeText(sel.name, x + 17, y); g.fillStyle = '#ffb08a'; g.fillText(sel.name, x + 17, y);
        }
        if (state.target) {
          const [tx, ty] = toScreen(state.target.x, -state.target.z);
          g.fillStyle = '#ffcc33'; g.strokeStyle = '#000'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(tx, ty - 11); g.lineTo(tx + 8, ty); g.lineTo(tx, ty + 11); g.lineTo(tx - 8, ty); g.closePath(); g.stroke(); g.fill();
          g.font = 'bold 13px Georgia'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = '#06121a';
          g.strokeText('Obiettivo', tx + 13, ty); g.fillStyle = '#ffd966'; g.fillText('Obiettivo', tx + 13, ty);
        }
        const [px, py] = toScreen(player.pos.x, -player.pos.z);
        g.save(); g.translate(px, py); g.rotate(-player.yaw + Math.PI);
        g.fillStyle = '#ff3b30'; g.strokeStyle = '#fff'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 8); g.lineTo(0, 4); g.lineTo(-8, 8); g.closePath(); g.stroke(); g.fill();
        g.restore();
      };
      const draw = () => {
        raf = 0;
        const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return;
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        view.w = w; view.h = h;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const places = known();
        mv.sheet(g, view, { places, highlight: places.map((p) => p.building).filter((b) => b != null), overlay });
      };
      const B = this.world.map.bounds;
      const redraw = () => { // la vista resta dentro il foglio
        view.cx = Math.max(B.minX, Math.min(B.maxX, view.cx)); view.cy = Math.max(B.minY, Math.min(B.maxY, view.cy));
        if (!raf) raf = requestAnimationFrame(draw);
      };
      const zoomAt = (f, sx = view.w / 2, sy = view.h / 2) => {
        const [mx, my] = toMap(sx, sy);
        view.s = Math.max(0.12, Math.min(16, view.s * f)); this.mapZoom = view.s;
        view.cx = mx - (sx - view.w / 2) / view.s; view.cy = my + (sy - view.h / 2) / view.s;
        redraw();
      };
      cv.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(Math.pow(1.0015, -ev.deltaY), ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
      let drag = null;
      cv.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY }; cv.setPointerCapture(ev.pointerId); cv.style.cursor = 'grabbing'; });
      cv.addEventListener('pointermove', (ev) => {
        if (!drag) return;
        view.cx -= (ev.clientX - drag.x) / view.s; view.cy += (ev.clientY - drag.y) / view.s;
        drag = { x: ev.clientX, y: ev.clientY }; redraw();
      });
      const end = () => { drag = null; cv.style.cursor = 'grab'; };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
      el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => {
        const z = +b.dataset.z;
        if (z) zoomAt(z > 0 ? 1.6 : 1 / 1.6); else { view.cx = player.pos.x; view.cy = -player.pos.z; redraw(); }
      }));
      // DEBUG: doppio clic sulla mappa = teletrasporto in quel punto (fuori da edifici e acqua)
      cv.addEventListener('dblclick', (ev) => {
        const r = cv.getBoundingClientRect(), [mx, my] = toMap(ev.clientX - r.left, ev.clientY - r.top);
        this._teleport(player, state, mx, my);
      });
      const onResize = () => { if (!this.panelOpen) { window.removeEventListener('resize', onResize); return; } redraw(); };
      window.addEventListener('resize', onResize);

      // ricerca
      const q = el.querySelector('#mapq'), res = el.querySelector('#mapres');
      const index = this._searchIndex(), norm = this._norm;
      let hits = [];
      const show = (h) => { sel = h; view.cx = h.x; view.cy = h.y; view.s = Math.max(view.s, 1.6); this.mapZoom = view.s; res.innerHTML = ''; redraw(); };
      const render = () => {
        const s = norm(q.value.trim());
        if (!s) { hits = []; res.innerHTML = ''; return; }
        const words = s.split(/\s+/);
        hits = index.map((h) => {
          if (!words.every((w) => h.key.includes(w))) return null;
          // prima chi comincia con la parola cercata (anche dopo "via", "piazza"...), poi i luoghi del gioco
          const starts = h.key.startsWith(s) || h.key.split(/[\s'-]+/).some((t) => t.startsWith(words[0]));
          return { h, score: (starts ? 0 : 10) + (h.kind === 'luogo' ? 0 : h.kind === 'via' ? 1 : 2) + h.name.length / 100 };
        }).filter(Boolean).sort((a, b) => a.score - b.score).slice(0, 30).map((r) => r.h);
        res.innerHTML = hits.length ? hits.map((h, i) => `<div data-i="${i}" style="display:flex;gap:8px;align-items:center;padding:4px 8px;cursor:pointer;border-bottom:1px solid #1c3240">
            <span style="flex:1;color:#dceef5">${h.name.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</span>
            <span style="color:#7fa6b6;font-size:12px">${h.kind}</span>
            <span data-go="${i}" title="Vai qui (debug)" style="color:#9fd0e2;padding:0 6px;font-weight:bold">›</span></div>`).join('')
          : '<div style="padding:4px 8px;color:#777">Nessun risultato</div>';
      };
      q.addEventListener('input', render);
      // i tasti restano alla casella (M, Tab, WASD... non devono arrivare al gioco); Esc chiude la mappa
      q.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') return;
        ev.stopPropagation();
        if (ev.key === 'Enter' && hits[0]) show(hits[0]);
      });
      q.addEventListener('keyup', (ev) => { if (ev.key !== 'Escape') ev.stopPropagation(); });
      res.addEventListener('click', (ev) => {
        const go = ev.target.closest('[data-go]');
        if (go) { const h = hits[+go.dataset.go]; this._teleport(player, state, h.x, h.y); return; }
        const row = ev.target.closest('[data-i]');
        if (row) show(hits[+row.dataset.i]);
      });
      res.addEventListener('dblclick', (ev) => {
        const row = ev.target.closest('[data-i]');
        if (row) { const h = hits[+row.dataset.i]; this._teleport(player, state, h.x, h.y); }
      });
      res.addEventListener('mouseover', (ev) => { for (const r of res.children) r.style.background = r.contains(ev.target) ? '#132a36' : ''; });
      setTimeout(() => q.focus(), 0);
      requestAnimationFrame(draw);
    });
  }

  // DEBUG: porta il giocatore nel punto libero più vicino a (mx, my) in coordinate mappa (fuori da edifici e acqua)
  _teleport(player, state, mx, my) {
    const col = this.world.collision, mz = -my;
    const wet = (x, z) => this.world.isWater(x, z);
    let x = mx, z = mz;
    search: for (let d = 0; d <= 60; d += 1.5) {
      for (let a = 0, n = Math.max(1, Math.round(d * 4)); a < n; a++) {
        const px = mx + Math.cos((a / n) * 6.283) * d, pz = mz + Math.sin((a / n) * 6.283) * d;
        if (!col.polyAt(px, pz) && !wet(px, pz)) { x = px; z = pz; break search; }
      }
    }
    const veh = state.g?.vehicle;
    if (veh?.driving) veh.teleport(x, z); // in macchina si resta al volante: si sposta l'auto
    else player.pos.set(x, this.world.groundY(x, z), z);
    this.closePanel();
    this.input.lock();
    this.toast(`Teletrasporto (debug): x ${x.toFixed(0)}, y ${(-z).toFixed(0)}`, 2500);
  }

  minimap(player, target, disturbed) {
    if (this.frame++ % 2) return;
    const g = this.mm, R = 90, S = 0.9; // 0.9 px per metro → raggio 100 m
    g.save();
    g.clearRect(0, 0, 180, 180);
    g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.clip();
    g.fillStyle = 'rgba(8,22,32,.85)'; g.fillRect(0, 0, 180, 180);
    const t = performance.now() / 1000;
    g.translate(R, R);
    g.rotate(player.camYaw); // la direzione della telecamera è sempre in alto
    if (disturbed > 0.6) {
      // nebbia/sanità bassa: la mappa sparisce, restano i segnali
      g.rotate(-player.camYaw);
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(200,200,200,${Math.random() * 0.25})`; g.fillRect(Math.random() * 180 - R, Math.random() * 180 - R, 2, 2); }
      g.rotate(player.camYaw);
    } else {
      // la mappa vettoriale si disegna in un foglio 1:1 attorno al giocatore, rifatto solo dopo 120 m: qui basta copiarlo ruotato
      const CR = 260, px = player.pos.x, py = -player.pos.z;
      if (!this._mmc || Math.hypot(px - this._mmc.cx, py - this._mmc.cy) > 120) {
        const c = this._mmc?.c || document.createElement('canvas'); c.width = c.height = CR * 2;
        const cg = c.getContext('2d'); cg.fillStyle = '#081620'; cg.fillRect(0, 0, CR * 2, CR * 2);
        cg.save(); cg.translate(CR, CR); this.mapView.paint(cg, px, py, S, (CR / S) * 1.42, { minimap: true }); cg.restore();
        this._mmc = { c, cx: px, cy: py };
      }
      g.globalAlpha = 0.9 - disturbed;
      g.drawImage(this._mmc.c, -CR + (this._mmc.cx - px) * S, -CR + (py - this._mmc.cy) * S);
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
