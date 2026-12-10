// Audio procedurale (WebAudio): nessun file esterno.
export class Audio {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (this.ctx) return;
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(comp);
    this.reverb = this._makeReverb(3.2);
    this.reverbGain = ctx.createGain(); this.reverbGain.gain.value = 0.35;
    this.reverb.connect(this.reverbGain).connect(this.master);

    this.white = this._noise('white');
    this.brown = this._noise('brown');

    // Vento
    this.wind = this._loop(this.brown, 'lowpass', 380, 0.6, 0.0);
    this._lfo(this.wind.filter.frequency, 0.07, 180);
    // Fiume
    this.river = this._loop(this.white, 'bandpass', 700, 0.4, 0.0);
    this._lfo(this.river.filter.frequency, 0.21, 120);
    // Pioggia: fruscio acuto + scrosci più gravi
    this.rain = this._loop(this.white, 'highpass', 1800, 0.3, 0.0);
    this._lfo(this.rain.filter.frequency, 0.13, 400);
    // Macchinari (zona industriale): rumore + ronzio
    this.machine = this._loop(this.brown, 'lowpass', 900, 1.2, 0.0);
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 50;
    const humF = ctx.createBiquadFilter(); humF.type = 'lowpass'; humF.frequency.value = 160;
    hum.connect(humF).connect(this.machine.gain); hum.start();
    const clank = ctx.createOscillator(); clank.type = 'square'; clank.frequency.value = 1.3;
    const clankG = ctx.createGain(); clankG.gain.value = 0.3; clank.connect(clankG).connect(this.machine.gain.gain); clank.start();
    // Drone dell'incubo
    this.drone = ctx.createGain(); this.drone.gain.value = 0; this.drone.connect(this.master); this.drone.connect(this.reverb);
    const dF = ctx.createBiquadFilter(); dF.type = 'lowpass'; dF.frequency.value = 220; dF.connect(this.drone);
    for (const f of [55, 55.7, 82.4, 110.9]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0.08; o.connect(g).connect(dF); o.start();
    }
    this._lfo(dF.frequency, 0.05, 120);
    // Sussurri (sanità bassa)
    this.whisper = this._loop(this.white, 'bandpass', 2400, 6, 0.0);
    const am = ctx.createOscillator(); am.frequency.value = 5.5; const amG = ctx.createGain(); amG.gain.value = 0.5;
    am.connect(amG).connect(this.whisper.gain.gain); am.start();
    this.whisperPan = ctx.createStereoPanner(); this.whisper.gain.disconnect(); this.whisper.gain.connect(this.whisperPan).connect(this.master);
    this.whisperPan.connect(this.reverb);

    this.heartT = 0;
  }

  _makeReverb(sec) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * sec;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const conv = ctx.createConvolver(); conv.buffer = buf;
    return conv;
  }

  _noise(kind) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  _loop(buf, type, freq, q, vol) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return { src, filter, gain };
  }

  _lfo(param, rate, depth) {
    const o = this.ctx.createOscillator(); o.frequency.value = rate;
    const g = this.ctx.createGain(); g.gain.value = depth;
    o.connect(g).connect(param); o.start();
  }

  set(node, v, t = 0.5) {
    if (!this.ctx) return;
    node.gain.setTargetAtTime(v, this.ctx.currentTime, t);
  }

  // Aggiornamento continuo dei livelli ambientali
  ambience({ wind = 0, river = 0, machine = 0, drone = 0, whisper = 0, rain = 0 }) {
    if (!this.ctx) return;
    this.set(this.rain.gain, rain * 0.32, 1.5);
    this.set(this.wind.gain, wind * 0.5, 1);
    this.set(this.river.gain, river * 0.35, 0.5);
    this.set(this.machine.gain, machine * 0.45, 0.3);
    this.set(this.drone, drone * 0.5, 2);
    this.set(this.whisper.gain, whisper * 0.25, 0.8);
    if (whisper > 0 && Math.random() < 0.01) this.whisperPan.pan.setTargetAtTime(Math.random() * 2 - 1, this.ctx.currentTime, 0.5);
  }

  _burst({ freq = 800, q = 1, dur = 0.08, vol = 0.3, type = 'bandpass', buf = this.white, pan = 0, rev = 0 }) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    src.connect(f).connect(g).connect(p).connect(this.master);
    if (rev) { const rg = ctx.createGain(); rg.gain.value = rev; p.connect(rg).connect(this.reverb); }
    src.start(t, Math.random() * 3, dur + 0.05);
  }

  footstep(surface = 'road', vol = 0.25) {
    const f = surface === 'gravel' ? 2200 : surface === 'grass' ? 900 : surface === 'water' ? 600 : 1300;
    this._burst({ freq: f * (0.85 + Math.random() * 0.3), q: surface === 'water' ? 2 : 0.9, dur: surface === 'water' ? 0.25 : 0.07, vol });
    if (surface !== 'grass') this._burst({ freq: 160, q: 1, dur: 0.06, vol: vol * 0.8, type: 'lowpass', buf: this.brown });
  }

  // Campana con parziali inarmoniche
  bell(f = 196, vol = 0.5, pan = 0) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    p.connect(this.master); const rg = ctx.createGain(); rg.gain.value = 0.8; p.connect(rg).connect(this.reverb);
    const partials = [[0.5, 1, 5], [1, 0.8, 3.5], [1.183, 0.5, 2.5], [1.506, 0.45, 2], [2, 0.35, 1.6], [2.514, 0.25, 1.2], [2.662, 0.2, 1], [3.011, 0.15, 0.8], [4.166, 0.08, 0.5]];
    for (const [m, a, d] of partials) {
      const o = ctx.createOscillator(); o.frequency.value = f * m * (1 + (Math.random() - 0.5) * 0.004);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * vol * 0.25, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d * 1.4);
      o.connect(g).connect(p); o.start(t); o.stop(t + d * 1.5);
    }
  }

  // Campane "a martello": rintocchi frenetici e irregolari
  alarmBells(seconds = 14) {
    if (!this.ctx) return;
    let t = 0;
    while (t < seconds * 1000) {
      const f = [196, 174.6, 233, 146.8][Math.floor(Math.random() * 4)];
      setTimeout(() => this.bell(f, 0.6, (Math.random() - 0.5) * 0.6), t);
      t += 140 + Math.random() * 260;
    }
  }

  heartbeat(intensity) {
    if (!this.ctx || intensity <= 0) return;
    const now = this.ctx.currentTime;
    const period = 1.1 - intensity * 0.6;
    if (now - this.heartT > period) {
      this.heartT = now;
      this._burst({ freq: 60, q: 1, dur: 0.12, vol: 0.7 * intensity, type: 'lowpass', buf: this.brown });
      setTimeout(() => this._burst({ freq: 55, q: 1, dur: 0.1, vol: 0.5 * intensity, type: 'lowpass', buf: this.brown }), 180);
    }
  }

  scream(vol = 0.6, far = false) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const out = ctx.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, t + 0.15);
    out.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = far ? 700 : 1400; f.Q.value = 1.5;
    out.connect(f); f.connect(this.reverb); if (!far) f.connect(this.master);
    for (const d of [0, 7, -9, 13]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(520 + d, t); o.frequency.exponentialRampToValueAtTime(900 + d * 3, t + 0.5);
      o.frequency.exponentialRampToValueAtTime(240 + d, t + 3);
      const vib = ctx.createOscillator(); vib.frequency.value = 7 + Math.random() * 2; const vg = ctx.createGain(); vg.gain.value = 25;
      vib.connect(vg).connect(o.frequency); vib.start(t); vib.stop(t + 3.3);
      o.connect(out); o.start(t); o.stop(t + 3.3);
    }
    this._burst({ freq: 1800, q: 0.7, dur: 2.5, vol: vol * 0.25, buf: this.white, rev: 1 });
  }

  // Urlo disumano dal fiume: grave e lungo
  riverHowl() {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const out = ctx.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.8, t + 1.5); out.gain.exponentialRampToValueAtTime(0.001, t + 7);
    out.connect(this.reverb); out.connect(this.master);
    for (const f0 of [70, 73, 104, 141]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.6, t + 2.5); o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 7);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      o.connect(lp).connect(out); o.start(t); o.stop(t + 7.2);
    }
  }

  sting() {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    for (const f of [92.5, 98, 138.6, 277, 293.7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
      o.connect(g); g.connect(this.master); g.connect(this.reverb); o.start(t); o.stop(t + 2.3);
    }
  }

  hit() { this._burst({ freq: 140, q: 0.8, dur: 0.18, vol: 0.9, type: 'lowpass', buf: this.brown }); this._burst({ freq: 2500, q: 1, dur: 0.05, vol: 0.3 }); }
  swing() { this._burst({ freq: 900, q: 0.5, dur: 0.15, vol: 0.12 }); }
  splash() { this._burst({ freq: 900, q: 0.4, dur: 0.6, vol: 0.4, rev: 0.5 }); }
  click() { this._burst({ freq: 3000, q: 4, dur: 0.03, vol: 0.2 }); }

  chime() {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    [880, 1318.5, 1760].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t + i * 0.07); g.gain.linearRampToValueAtTime(0.12, t + i * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 1.4);
      o.connect(g); g.connect(this.master); g.connect(this.reverb); o.start(t + i * 0.07); o.stop(t + 2);
    });
  }

  chant(on) {
    // canto sommesso degli adepti
    const ctx = this.ctx; if (!ctx) return;
    if (on && !this.chantNodes) {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(this.reverb); g.connect(this.master);
      const nodes = [];
      for (const f of [110, 130.8, 164.8, 98]) {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
        const fm = ctx.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = 700; fm.Q.value = 3;
        this._lfo(fm.frequency, 0.3 + Math.random() * 0.3, 300);
        o.connect(fm).connect(g); o.start(); nodes.push(o);
      }
      g.gain.setTargetAtTime(0.18, ctx.currentTime, 2);
      this.chantNodes = { g, nodes };
    } else if (!on && this.chantNodes) {
      const { g, nodes } = this.chantNodes;
      g.gain.setTargetAtTime(0, ctx.currentTime, 1);
      setTimeout(() => nodes.forEach((o) => o.stop()), 4000);
      this.chantNodes = null;
    }
  }
}
