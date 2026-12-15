// Intro cinematica (~21 s, saltabile): l'alba su Fontaniva dietro al campanile, poi qualche ripresa nel centro.
// La telecamera segue una sequenza di inquadrature (coordinate "dati": x est, y nord; mondo = (x, quota, -y));
// la luce passa dalla notte all'alba al mattino con i preset intro_* di env.js. Nessuna rivelazione sulla storia.
import * as THREE from 'three';

const W = (x, y, h) => new THREE.Vector3(x, h, -y);
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, t)));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// testi: [inizio, fine, html]
const LINES = [
  [1.0, 6.4, 'Fontaniva. Alta padovana, a un passo dal Brenta.'],
  [8.4, 11.5, 'All\'alba le campane suonano, come ogni giorno.<br>Quasi ogni giorno.'],
  [12.2, 15.1, 'Qui ci si conosce tutti. E tutti sanno tacere.'],
  [15.8, 18.6, 'In via Chiesa c\'è una casa chiusa da dieci anni.'],
  [19.2, 22.2, '<span class="intro-title">L\'Eredità del Brenta</span>Oggi qualcuno torna ad aprirla.'],
];
// luce: [istante, preset, secondi di transizione]; notte, aurora, il sole passa l'orizzonte verso i 4,5 s e resta in vista fino allo stacco (8 s)
const LIGHT = [[0, 'intro_notte', 0], [0.6, 'intro_aurora', 2.8], [3.4, 'intro_alba', 3.6], [9.5, 'intro_giorno', 8]];
// campane del mattino: [istante, frequenza, volume, pan]
const BELLS = [[8.2, 196, 0.42, -0.2], [9.7, 247, 0.32, 0.2], [11.2, 196, 0.36, -0.1], [12.7, 247, 0.26, 0.15]];
const FAR = 450; // durante l'intro si vede fino a 450 m (la nebbia copre il taglio): niente paese intero nella ripresa aerea

export class Intro {
  constructor(game) {
    this.g = game;
    this.active = false;
    this.t = 0;
    this.focus = new THREE.Vector3();
    this.el = document.getElementById('intro');
    this.text = document.getElementById('intro-text');
    this.dip = document.getElementById('intro-dip');
    const casa = game.world.places.casa;
    const d = casa.door || { pos: casa.pos, normal: new THREE.Vector3(0, 0, 1) };
    const n = d.normal.clone().setY(0).normalize(), side = new THREE.Vector3(n.z, 0, -n.x), door = d.pos.clone().setY(0);
    const at = (k, s, h) => door.clone().addScaledVector(n, k).addScaledVector(side, s).setY(h);
    // inquadrature: [inizio, fine, da, a, guarda-da, guarda-a]
    const CAMP = W(0, 14.2, 26); // il fusto del campanile: il sole sorge proprio dietro
    this.shots = [
      // 1. in volo verso il campanile, dalla parte di via Roma: notte, poi l'alba dietro la torre
      [0, 8.0, W(-165, 63.6, 36), W(-80, 38.2, 29), CAMP, W(0, 14.2, 30)],
      // 2. sagrato: carrellata bassa verso la facciata del Duomo e il campanile, il sole appena sorto alle spalle della chiesa
      [8.0, 11.8, W(-40, -8, 2.3), W(-28, -2, 2.8), W(-3, 2, 12), W(-3, 3, 12)],
      // 3. via Roma, lato nord: si scivola verso ovest guardando le facciate
      [11.8, 15.4, W(-234, -74.5, 2.8), W(-262, -83.2, 2.8), W(-246, -64, 4.6), W(-274, -72.5, 4.4)],
      // 4. via Chiesa: lenta spinta verso la porta della casa di famiglia
      [15.4, 18.8, at(17, 3.5, 2.1), at(8.5, 1.2, 1.9), at(0, 0, 2.6), at(0, 0, 2.3)],
      // 5. dalla piazza la gru sale e mostra il campanile nel sole del mattino
      [18.8, 22.4, W(-30, -5, 2.0), W(-44, -12, 16), W(0, 14.2, 28), W(0, 14.2, 32)],
    ];
    this.end = 22.4;
    this.onKey = (e) => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); this.skip(); } };
    this.onClick = () => { if (this.t > 0.6) this.skip(); };
  }

  /** riproduce l'intro; si risolve alla fine o quando il giocatore la salta */
  play() {
    const { ui, env, audio, player } = this.g;
    this.active = true; this.t = 0; this.hold = false; this.done = null;
    this.light = 0; this.bell = 0; this.line = -1;
    player.rig.root.visible = false;
    this._limit(true);
    env.set('intro_notte');
    audio.ambience({ wind: 0.3 });
    this.el.classList.remove('hidden');
    ui.fade(0);
    addEventListener('keydown', this.onKey);
    addEventListener('mousedown', this.onClick);
    this._pose();
    return new Promise((res) => (this.done = res));
  }

  skip() {
    if (!this.active || this.hold) return;
    this.finish();
  }

  finish() {
    const { ui, player } = this.g;
    removeEventListener('keydown', this.onKey);
    removeEventListener('mousedown', this.onClick);
    // nero immediato: la storia riparte con la sua dissolvenza
    const f = document.getElementById('fade'); f.style.transition = 'none'; ui.fade(1); void f.offsetWidth; f.style.transition = '';
    this.active = false;
    this._limit(false);
    this.el.classList.add('hidden');
    this.text.style.opacity = 0;
    player.rig.root.visible = true;
    this.done?.();
  }

  // vista corta: cupola del cielo rimpicciolita (resta dentro il piano di taglio) e taglio a FAR
  _limit(on) {
    const { camera, sky } = this.g, k = on ? (FAR - 20) / 900 : 1;
    camera.maxZ = on ? FAR : 1500;
    for (const m of [sky.mesh, sky.dome]) m?.scaling.setAll(k);
  }

  /** durante il caricamento: la telecamera passa da tutte le inquadrature (dietro la schermata del titolo),
   *  così materiali, texture ed erba delle zone dell'intro sono pronti prima di premere Inizia */
  async warmup() {
    const { env, player } = this.g, frame = () => new Promise((r) => { let ok = false; const go = () => { if (!ok) { ok = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 400); });
    this.active = true; this.hold = true; this.light = LIGHT.length; this.bell = BELLS.length; this.line = -1;
    player.rig.root.visible = false; this._limit(true);
    for (const [k, t] of [['intro_notte', 0.5], ['intro_aurora', 3], ['intro_alba', 6], ['intro_giorno', 9.8], ['intro_giorno', 13.5], ['intro_giorno', 17], ['intro_giorno', 20.6]]) {
      env.set(k); this.t = t; for (let i = 0; i < 4; i++) await frame();
    }
    this.active = false; this.hold = false; this._limit(false); player.rig.root.visible = true; this.t = 0;
    env.set('tramonto');
  }

  update(dt) {
    if (!this.active) return;
    if (!this.hold) this.t += dt;
    const { env, audio } = this.g;
    while (this.light < LIGHT.length && LIGHT[this.light][0] <= this.t) { const [, k, s] = LIGHT[this.light++]; env.set(k, s); }
    while (this.bell < BELLS.length && BELLS[this.bell][0] <= this.t) { const [, f, v, p] = BELLS[this.bell++]; audio.bell(f, v, p); }
    this._pose();
    if (!this.hold && this.t >= this.end) this.finish();
  }

  _pose() {
    const t = this.t, cam = this.g.camera;
    const s = this.shots.find((q) => t < q[1]) || this.shots[this.shots.length - 1];
    const [t0, t1, a, b, la, lb] = s, k = ease((t - t0) / (t1 - t0));
    const p = a.clone().lerp(b, k), l = la.clone().lerp(lb, k);
    cam.position.set(p.x, p.y, p.z);
    cam.lookAt(l.x, l.y, l.z);
    this.focus.set(p.x, 0, p.z);
    // stacco in nero fra un'inquadratura e l'altra, e all'inizio e alla fine
    const fadeIn = t0 === 0 ? 1.0 : 0.35, fadeOut = 0.35;
    this.dip.style.opacity = (1 - smooth(t0, t0 + fadeIn, t) * (1 - smooth(t1 - fadeOut, t1, t))).toFixed(3);
    // testi
    const i = LINES.findIndex(([a0, a1]) => t >= a0 && t < a1);
    if (i !== this.line) { this.line = i; if (i >= 0) this.text.innerHTML = LINES[i][2]; }
    this.text.style.opacity = i >= 0 ? Math.min(smooth(LINES[i][0], LINES[i][0] + 0.7, t), 1 - smooth(LINES[i][1] - 0.7, LINES[i][1], t)).toFixed(3) : 0;
  }

  /** debug/anteprima: ferma l'intro all'istante t (luce compresa) */
  preview(t) {
    const { env } = this.g;
    this.active = true; this.hold = true; this.t = t;
    this.el.classList.remove('hidden'); this.g.ui.fade(0);
    this.g.player.rig.root.visible = false; this._limit(true);
    env.set('intro_notte');
    for (const [t0, k, s] of LIGHT) if (t0 <= t && t0 > 0) { env.set(k, s); env.update(Math.min(t - t0, s), this.focus); }
    this.light = LIGHT.length; this.bell = BELLS.length; this.line = -1;
    this._pose();
  }
}
