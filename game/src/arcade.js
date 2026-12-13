// Cabinato del patronato: un piccolo sparatutto a schermo fisso ("INVASORI"), con sprite, scritte e suoni propri.
// Gira su un canvas 224×256 sopra a tutto, a passi fissi di 1/60 s; mentre si gioca il mondo 3D resta fermo (main.js).
const W = 224, H = 256, COLS = 11, ROWS = 5, KEY = 'brenta.invasori.record';
const GROUND = 239, PY = 216, SHIELD_Y = 184;

const SPR = { // due fotogrammi per nemico
  a: [['...##...', '..####..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#', '.#....#.'], ['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#']],
  b: [['.#.......#.', '..#.....#..', '.#########.', '##.#####.##', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'], ['.#.......#.', '#.#.....#.#', '#.#######.#', '##.#####.##', '###########', '.#########.', '..#.....#..', '.#.......#.']],
  c: [['....####....', '.##########.', '############', '##..####..##', '############', '..###..###..', '.##..##..##.', '..##....##..'], ['....####....', '.##########.', '############', '##..####..##', '############', '...##..##...', '..##.##.##..', '##........##']],
  ship: [['......#......', '.....###.....', '.....###.....', '.###########.', '#############', '#############', '#############', '#############']],
  ufo: [['.....######.....', '...##########...', '..############..', '.##.##.##.##.##.', '################', '..###..##..###..', '...#........#...']],
  boom: [['.#...#...#.', '..#..#..#..', '...#...#...', '##.......##', '...#...#...', '..#..#..#..', '.#...#...#.']],
  wreck: [['...#.....#...', '#....#.#...#.', '..#.###......', '.....###.#..#', '.#.######....', '..#########.#', '.###########.', '#############'], ['.#....#.....#', '...#.....#...', '#....##.#....', '..#.####...#.', '.....#####...', '#.########.#.', '.##########..', '#############']],
};
const SHIELD = ['....##############....', '...################...', '..##################..', '.####################.', ...Array(8).fill('######################'), '########......########', '#######........#######', '######..........######', '######..........######'];
const ROWK = ['a', 'b', 'b', 'c', 'c'], PTS = { a: 30, b: 20, c: 10 }, TINT = { a: '#ff6a5a', b: '#ffd45a', c: '#7cf07c' };

const sprite = (rows, color) => {
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d'); g.fillStyle = color;
  rows.forEach((r, y) => [...r].forEach((p, x) => p === '#' && g.fillRect(x, y, 1, 1))); return c;
};

const CSS = `
#arcade{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 45%,rgba(20,14,10,.86),rgba(4,3,2,.97));font-family:"Courier New",monospace;color:#e9d9b4;user-select:none}
#arcade .cab{display:flex;flex-direction:column;align-items:center;padding:1.6vh 2.6vh;background:linear-gradient(90deg,#17120e,#2c231a 12%,#2c231a 88%,#17120e);border-radius:14px;box-shadow:0 0 90px #000,inset 0 0 0 2px #463624}
#arcade .marq{width:100%;box-sizing:border-box;text-align:center;font:bold 4.6vh "Courier New",monospace;letter-spacing:1.4vh;padding:.7vh 0 .7vh 1.4vh;margin-bottom:1.5vh;color:#5a1408;background:linear-gradient(#f6d87a,#e79a3c);border-radius:6px;box-shadow:0 0 40px rgba(246,190,90,.35)}
#arcade .tube{position:relative;height:72vh;aspect-ratio:224/256;border-radius:22px;overflow:hidden;background:#040606;box-shadow:inset 0 0 50px #000,0 0 0 1.1vh #0b0a09}
#arcade canvas{width:100%;height:100%;display:block;image-rendering:pixelated;filter:brightness(1.15) contrast(1.05)}
#arcade .tube::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 .09vh,transparent .09vh .28125vh),radial-gradient(ellipse at 50% 50%,transparent 58%,rgba(0,0,0,.6)),linear-gradient(155deg,rgba(255,255,255,.07),transparent 36%)}
#arcade .keys{margin-top:1.5vh;font-size:max(12px,1.8vh);color:#bda67c}
#arcade .keys button{font:inherit;color:#e9d9b4;background:#3a2c1d;border:1px solid #6b5233;border-radius:5px;padding:.3em .9em;margin-left:1em;cursor:pointer}`;

export class Arcade {
  constructor(audio) { this.audio = audio; this.mode = 'title'; this.keys = new Set(); this.record = 0; try { this.record = +localStorage.getItem(KEY) || 0; } catch { /* senza memoria locale */ } }

  /** apre il cabinato; la promessa si chiude all'uscita col punteggio migliore della seduta e il numero di partite */
  play() {
    if (!document.getElementById('arcade-css')) { const s = document.createElement('style'); s.id = 'arcade-css'; s.textContent = CSS; document.head.appendChild(s); }
    const el = (this.el = document.createElement('div')); el.id = 'arcade';
    el.innerHTML = `<div class="cab"><div class="marq">INVASORI</div><div class="tube"><canvas width="${W * 4}" height="${H * 4}"></canvas></div><div class="keys">← → o A D: muovi &nbsp; Spazio: spara &nbsp; Esc: esci <button>Esci</button></div></div>`;
    document.body.appendChild(el); this.g = el.querySelector('canvas').getContext('2d');
    this.S = {}; for (const k in SPR) this.S[k] = SPR[k].map((r) => sprite(r, TINT[k] || { ship: '#6fe3ff', ufo: '#ff5ad0', boom: '#ffffff', wreck: '#ff9a4a' }[k]));
    this.best = 0; this.games = 0; this.newRecord = false; this.t = 0; this.reset();
    return new Promise((res) => {
      let raf = 0, last = performance.now(), acc = 0;
      const down = (e) => { // i tasti non arrivano al gioco 3D finché il cabinato è aperto
        if (/^F\d/.test(e.code) || e.ctrlKey || e.metaKey) return;
        e.stopImmediatePropagation(); e.preventDefault();
        if (e.code === 'Escape') return close();
        if (!e.repeat) { this.keys.add(e.code); if (e.code === 'Space' || e.code === 'Enter') this.start(); }
      };
      const up = (e) => this.keys.delete(e.code), blur = () => this.keys.clear();
      const close = () => { cancelAnimationFrame(raf); removeEventListener('keydown', down, true); removeEventListener('keyup', up); removeEventListener('blur', blur); this.hum(false); this.bank(); el.remove(); res({ best: this.best, games: this.games, record: this.newRecord }); };
      addEventListener('keydown', down, true); addEventListener('keyup', up); addEventListener('blur', blur); el.querySelector('button').onclick = close;
      const loop = (now) => { raf = requestAnimationFrame(loop); acc = Math.min(0.1, acc + (now - last) / 1000); last = now; while (acc >= 1 / 60) { this.step(); acc -= 1 / 60; } this.draw(); };
      raf = requestAnimationFrame(loop);
    });
  }

  // ---------------------------------------------------------------- partita
  reset() { this.score = 0; this.lives = 3; this.wave = 0; this.bonus = false; this.nextWave(); }
  start() { if (this.mode === 'title' || (this.mode === 'over' && this.t - this.tOver > 60)) { this.reset(); this.mode = 'play'; this.games++; this.keys.delete('Space'); this.tone(520, 0.08, 'square', 0.08, 1040); } }
  nextWave() {
    this.wave++; this.inv = [];
    const y0 = 48 + Math.min(5, this.wave - 1) * 8;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.inv.push({ k: ROWK[r], c, x: 25 + c * 16, y: y0 + r * 16 });
    this.dir = 1; this.clock = 60; this.anim = 0; this.note = 0; this.shot = null; this.bombs = []; this.fx = []; this.ufo = null; this.ufoT = 900 + Math.random() * 600; this.bombT = 90; this.wait = 0;
    this.x = 24; this.dead = 0; this.safe = 0;
    this.shields = [0, 1, 2, 3].map((i) => ({ x: 32 + i * 45, c: sprite(SHIELD, '#7cf07c') }));
  }
  bank() { this.best = Math.max(this.best, this.score); if (this.score > this.record) { this.record = this.score; this.newRecord = true; try { localStorage.setItem(KEY, this.record); } catch { /* niente */ } } }
  over() { this.mode = 'over'; this.tOver = this.t; this.hum(false); this.bank(); this.tone(330, 0.9, 'sawtooth', 0.12, 60); }
  add(n) { this.score += n; if (!this.bonus && this.score >= 1500) { this.bonus = true; this.lives++; this.tone(880, 0.3, 'square', 0.08, 1760); } }

  // urto coi ripari: vero se il punto è pieno, e scava un cratere
  chip(x, y, r) {
    for (const s of this.shields) {
      const px = Math.floor(x - s.x), py = Math.floor(y - SHIELD_Y); if (px < 0 || px >= 22 || py < 0 || py >= 16) continue;
      const g = s.c.getContext('2d', { willReadFrequently: true }); if (!g.getImageData(px, py, 1, 1).data[3]) continue;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r * (0.6 + Math.random() * 0.6)) g.clearRect(px + i, py + j, 1, 1);
      return true;
    }
    return false;
  }

  step() {
    this.t++; for (const f of this.fx) f.t--; this.fx = this.fx.filter((f) => f.t > 0);
    if (this.mode !== 'play') return;
    if (this.wait > 0) { if (--this.wait === 0) this.nextWave(); return; }
    if (this.dead > 0) { // esplosione della navetta: tutto fermo
      if (--this.dead === 0) { if (--this.lives <= 0) { this.lives = 0; this.over(); } else { this.x = 24; this.bombs = []; this.safe = 90; } }
      return;
    }
    if (this.safe > 0) this.safe--;
    const K = this.keys, v = (K.has('ArrowRight') || K.has('KeyD') ? 1 : 0) - (K.has('ArrowLeft') || K.has('KeyA') ? 1 : 0);
    this.x = Math.max(8, Math.min(W - 21, this.x + v * 1.4));
    if (K.has('Space') && !this.shot) { this.shot = { x: this.x + 6, y: PY - 3 }; this.tone(1400, 0.16, 'square', 0.05, 260); }

    // schiera: un passo ogni tanti fotogrammi quanti sono i superstiti, quindi accelera
    const n = this.inv.length;
    if (--this.clock <= 0) {
      this.clock = Math.max(2, Math.round(n * Math.max(0.6, 1 - this.wave * 0.05))); this.anim ^= 1;
      const edge = this.inv.some((e) => (this.dir > 0 ? e.x + 12 + 2 > W - 6 : e.x - 2 < 6));
      for (const e of this.inv) { if (edge) e.y += 8; else e.x += this.dir * 2; } if (edge) this.dir *= -1;
      this.tone([98, 87, 78, 73][this.note++ % 4], 0.09, 'triangle', 0.22);
      for (const e of this.inv) if (e.y + 8 > SHIELD_Y) for (const s of this.shields) s.c.getContext('2d').clearRect(e.x - s.x, e.y - SHIELD_Y, 12, 8);
      if (this.inv.some((e) => e.y + 8 >= PY)) return this.hitShip(true); // sono atterrati
    }

    // bombe: dal più basso di una colonna, spesso quella sopra la navetta
    if (--this.bombT <= 0 && this.bombs.length < Math.min(5, 2 + this.wave)) {
      const low = new Map(); for (const e of this.inv) if (!low.has(e.c) || low.get(e.c).y < e.y) low.set(e.c, e); const L = [...low.values()];
      const e = Math.random() < 0.4 ? L.reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a)) : L[(Math.random() * L.length) | 0];
      this.bombs.push({ x: e.x + 5, y: e.y + 9, k: (Math.random() * 3) | 0 }); this.bombT = Math.max(16, 62 - this.wave * 6) * (0.5 + Math.random());
    }
    const sp = Math.min(2.4, 1.15 + this.wave * 0.12 + (n < 9 ? 0.4 : 0));
    this.bombs = this.bombs.filter((b) => {
      b.y += sp; if (b.y > GROUND - 4) { this.fx.push({ k: 'dust', x: b.x - 2, y: GROUND - 3, t: 10 }); return false; }
      if (this.chip(b.x + 1, b.y + 4, 3)) return false;
      if (!this.safe && b.y + 5 > PY + 2 && b.y < PY + 8 && b.x + 2 > this.x && b.x < this.x + 13) { this.hitShip(); return false; }
      return true;
    });
    if (this.dead) return;

    // disco: passa in alto ogni tanto, vale da 50 a 300
    if (!this.ufo && --this.ufoT <= 0 && n > 7) { const d = Math.random() < 0.5 ? 1 : -1; this.ufo = { x: d > 0 ? -16 : W, d }; this.hum(true); }
    if (this.ufo) { this.ufo.x += this.ufo.d * 0.8; if (this.ufo.x < -17 || this.ufo.x > W + 1) { this.ufo = null; this.ufoT = 1100 + Math.random() * 700; this.hum(false); } }

    if (this.shot) {
      for (let i = 0; i < 4 && this.shot; i++) {
        const s = this.shot; s.y--;
        if (s.y < 30) { this.fx.push({ k: 'dust', x: s.x - 3, y: 30, t: 8 }); this.shot = null; break; }
        if (this.chip(s.x, s.y, 2)) { this.shot = null; break; }
        const b = this.bombs.findIndex((q) => Math.abs(q.x + 1 - s.x) < 2.5 && s.y < q.y + 6 && s.y > q.y); if (b >= 0) { this.fx.push({ k: 'dust', x: s.x - 3, y: s.y, t: 8 }); this.bombs.splice(b, 1); this.shot = null; break; }
        if (this.ufo && s.y < 42 && s.x >= this.ufo.x && s.x < this.ufo.x + 16) { const p = [50, 100, 150, 300][(Math.random() * 4) | 0]; this.add(p); this.fx.push({ k: 'txt', s: String(p), x: this.ufo.x + 8, y: 41, t: 50 }); this.ufo = null; this.ufoT = 1200; this.hum(false); this.tone(900, 0.5, 'sawtooth', 0.09, 120); this.shot = null; break; }
        const e = this.inv.findIndex((q) => { const w = this.S[q.k][0].width, x = q.x + ((12 - w) >> 1); return s.x >= x && s.x < x + w && s.y >= q.y && s.y < q.y + 8; });
        if (e >= 0) { const q = this.inv[e]; this.add(PTS[q.k]); this.fx.push({ k: 'boom', x: q.x, y: q.y, t: 14 }); this.inv.splice(e, 1); this.noise(0.12, 900, 0.22); this.shot = null; if (!this.inv.length) { this.wait = 90; this.ufo = null; this.hum(false); this.bombs = []; } }
      }
    }
  }
  hitShip(end = false) { this.dead = 70; if (end) this.lives = 1; this.shot = null; this.ufo = null; this.hum(false); this.noise(0.7, 380, 0.5); }

  // ---------------------------------------------------------------- disegno
  text(s, x, y, c = '#e8f4e8', al = 'left', px = 8) { const g = this.g; g.font = `bold ${px}px "Courier New",monospace`; g.textAlign = al; g.fillStyle = c; g.fillText(s, Math.round(x), Math.round(y)); }
  draw() {
    const g = this.g, S = this.S, im = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y)); g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#04070a'; g.fillRect(0, 0, W, H); // 4×: scritte nitide, sprite a quadretti
    g.fillStyle = '#3c4c5c'; for (let i = 0; i < 46; i++) if ((i * 7 + (this.t >> 5)) % 9) g.fillRect((i * 83) % W, 30 + (i * 47) % 200, 1, 1);
    const pad = (n) => String(n).padStart(5, '0');
    this.text('PUNTI', 8, 11, '#ff8a7a'); this.text(pad(this.score), 8, 21); this.text('RECORD', W / 2, 11, '#ff8a7a', 'center'); this.text(pad(Math.max(this.record, this.score)), W / 2, 21, '#e8f4e8', 'center'); this.text('ONDATA', W - 8, 11, '#ff8a7a', 'right'); this.text(String(this.wave), W - 8, 21, '#e8f4e8', 'right');
    if (this.mode === 'title') {
      this.text('INVASORI', W / 2, 74, '#ffd45a', 'center', 26); this.text('difendi il paese', W / 2, 90, '#9fb4c4', 'center');
      [['ufo', '= ???'], ['a', '= 30'], ['b', '= 20'], ['c', '= 10']].forEach(([k, s], i) => { const c = S[k][(this.t >> 5) % S[k].length]; im(c, 84 - c.width / 2, 112 + i * 17); this.text(s, 100, 120 + i * 17, '#e8f4e8', 'left', 9); });
      if ((this.t >> 5) % 2) this.text('PREMI SPAZIO', W / 2, 206, '#6fe3ff', 'center', 11); this.text('1 partita · gratis', W / 2, 224, '#7a8a98', 'center'); return;
    }
    for (const s of this.shields) im(s.c, s.x, SHIELD_Y);
    for (const e of this.inv) { const c = S[e.k][this.anim]; im(c, e.x + ((12 - c.width) >> 1), e.y); }
    if (this.ufo) im(S.ufo[0], this.ufo.x, 33);
    g.fillStyle = '#ffffff'; if (this.shot) g.fillRect(this.shot.x, this.shot.y, 1, 4);
    for (const b of this.bombs) { const x = Math.round(b.x), y = Math.round(b.y), p = (this.t >> 2) % 2; g.fillStyle = '#ffe9a0'; if (b.k) for (let i = 0; i < 6; i++) g.fillRect(x + ((i + p) % 2 ? 1 : b.k - 1), y + i, 1, 1); else { g.fillRect(x + 1, y, 1, 6); g.fillRect(x, y + (p ? 1 : 4), 3, 1); } }
    for (const f of this.fx) if (f.k === 'boom') im(S.boom[0], f.x, f.y); else if (f.k === 'txt') this.text(f.s, f.x, f.y, '#ff5ad0', 'center'); else { g.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) g.fillRect(f.x + i, f.y + ((i * 5 + f.t) % 4), 1, 1); }
    if (this.dead) im(S.wreck[(this.dead >> 2) % 2], this.x, PY); else if (this.mode === 'play' && !((this.safe >> 2) % 2)) im(S.ship[0], this.x, PY);
    g.fillStyle = '#7cf07c'; g.fillRect(0, GROUND, W, 1); this.text(String(this.lives), 8, 250); for (let i = 0; i < Math.min(5, this.lives - 1); i++) im(S.ship[0], 20 + i * 16, 243);
    if (this.wait > 0) this.text(`ONDATA ${this.wave + 1}`, W / 2, 120, '#ffd45a', 'center', 14);
    if (this.mode === 'over') { g.fillStyle = 'rgba(4,7,10,.82)'; g.fillRect(32, 92, 160, 62); this.text('FINE PARTITA', W / 2, 112, '#ff6a5a', 'center', 15); if (this.newRecord && this.score === this.record) this.text('nuovo record!', W / 2, 127, '#ffd45a', 'center', 9); if ((this.t >> 5) % 2) this.text('SPAZIO: riprova', W / 2, 144, '#6fe3ff', 'center', 9); }
  }

  // ---------------------------------------------------------------- suoni
  tone(f, dur, type, vol, to) {
    const A = this.audio, c = A?.ctx; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(A.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, freq, vol) { this.audio?._burst({ freq, q: 0.7, dur, vol, type: 'lowpass' }); }
  hum(on) { // sirena del disco
    const c = this.audio?.ctx; if (!c) return;
    if (on && !this.siren) { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'square'; o.frequency.value = 520; l.frequency.value = 7; lg.gain.value = 130; g.gain.value = 0.025; l.connect(lg).connect(o.frequency); o.connect(g).connect(this.audio.master); o.start(); l.start(); this.siren = [o, l]; }
    else if (!on && this.siren) { this.siren.forEach((o) => o.stop()); this.siren = null; }
  }
}
