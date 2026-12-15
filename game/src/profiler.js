// Profilo del frame (F9): si aggiunge al riquadro degli fps. Da spento non costa niente.
//   - tempo CPU delle fasi di frame() in main.js (prof.mark dopo ogni fase)
//   - dentro il rendering: ogni render target (ombre, specchi, maschere di erba e foglie...) col suo tempo CPU e le sue
//     draw call; "passata principale" è il resto di scene.render
//   - tempo GPU del frame, se il browser espone EXT_disjoint_timer_query (spesso no: allora "n/d")
//   - draw call, mesh attive, triangoli della camera principale
// I tempi CPU del rendering sono di invio dei comandi, non di esecuzione in GPU: una passata con pochi ms di CPU ma
// a risoluzione piena può comunque pesare sulla GPU. Le medie sono sull'intervallo del riquadro fps (0.5 s).
import { EngineInstrumentation, SceneInstrumentation, RenderTargetTexture } from '@babylonjs/core';
import { E } from './engine.js';

class Profiler {
  constructor() {
    this.on = false;
    this.frames = 0;
    this.sec = new Map();   // fase → ms totali nell'intervallo
    this.max = new Map();   // fase → ms del frame peggiore
    this._endAt = 0;        // fine del frame precedente (per il tempo fuori da frame())
    this.rtt = new Map();   // nome render target → { ms, dc, n }
    this.dc = 0; this.active = 0; this.tris = 0;
    this._t = 0;
    this.frozen = false;
    // ogni render target, anche a profilo spento: nome corrente per i log degli shader compilati in gioco (engine.js),
    // tempi e draw call col profilo attivo
    const P = this, render = RenderTargetTexture.prototype.render;
    RenderTargetTexture.prototype.render = function (...a) {
      const prev = E.curRTT; E.curRTT = this.name || '?';
      try {
        if (!P.on) return render.apply(this, a);
        const t = performance.now(), d = E.engine._drawCalls.current;
        const r = render.apply(this, a);
        P._rtt(this.name || '?', performance.now() - t, E.engine._drawCalls.current - d);
        return r;
      } finally { E.curRTT = prev; }
    };
    addEventListener('keydown', (e) => {
      if (e.code === 'F9') { e.preventDefault(); this.toggle(); }
      // esperimento (solo col profilo attivo): materiali congelati, per capire quanto pesa la loro preparazione per draw call.
      // Effetti collaterali finché è attivo: i colori che cambiano (lampade, transizioni di luce) non si aggiornano
      if (e.code === 'F10' && this.on) { e.preventDefault(); this._freeze(!this.frozen); }
    });
  }

  toggle() {
    this.on = !this.on;
    if (!this.on && this.frozen) this._freeze(false); // l'esperimento non sopravvive al profilo
    if (this.on && !this.inst) this._setup();
    if (this.inst) this.inst.eng.captureGPUFrameTime = this.on;
    const el = document.getElementById('fps'); if (el) el.style.textAlign = this.on ? 'left' : ''; // tabella leggibile
    this._reset();
  }

  _setup() {
    const eng = new EngineInstrumentation(E.engine), sc = new SceneInstrumentation(E.scene);
    sc.captureActiveMeshesEvaluationTime = true; // serve anche ad azzerare per frame il contatore delle draw call
    sc.captureRenderTargetsRenderTime = true; sc.captureCameraRenderTime = true;
    this.inst = { eng, sc };
    // dove finisce il tempo "fuori da frame()": chiusura del frame di Babylon (flush, query GPU) o attesa del browser
    E.engine.onEndFrameObservable.add(() => { if (this.on) this._engEnd = performance.now(); });
    E.engine.onBeginFrameObservable.add(() => { if (this.on) this._engBegin = performance.now(); });
  }

  _freeze(on) {
    this.frozen = on;
    if (on) E.scene.freezeMaterials(); else E.scene.unfreezeMaterials();
    this._reset();
  }

  _rtt(name, ms, dc) {
    let r = this.rtt.get(name);
    if (!r) this.rtt.set(name, (r = { ms: 0, dc: 0, n: 0 }));
    r.ms += ms; r.dc += dc; r.n++;
  }

  _reset() { this.frames = 0; this.sec.clear(); this.max.clear(); this.rtt.clear(); this.dc = this.active = this.tris = 0; }

  _add(name, ms) {
    this.sec.set(name, (this.sec.get(name) || 0) + ms);
    this.max.set(name, Math.max(ms, this.max.get(name) ?? 0)); // anche a 0 ms (risoluzione del timer): report() lo legge sempre
  }

  /** lavoro asincrono fuori da frame() (callback di IndexedDB, letture dalla GPU...): sotto-voce di "fuori da frame()" */
  async(name, ms) { if (this.on) this._add('  ↳ ' + name, ms); }

  /** inizio di frame() */
  start() {
    if (!this.on) return;
    this._t = performance.now();
    // fra un frame e l'altro: callback (IndexedDB, timer), garbage collector, lavoro del browser
    if (this._endAt) {
      this._add('fuori da frame() (browser, GC, callback)', this._t - this._endAt);
      const a = this._engEnd, b = this._engBegin;
      if (a >= this._endAt && b >= a && b <= this._t) {
        this._add('  ↳ fine frame di Babylon (flush, query GPU)', a - this._endAt);
        this._add('  ↳ attesa del browser fino al frame successivo', b - a);
        this._add('  ↳ inizio frame di Babylon', this._t - b);
      }
    }
  }

  /** fine di una fase di frame() */
  mark(name) {
    if (!this.on) return;
    const t = performance.now();
    this._add(name, t - this._t);
    this._t = t;
  }

  /** fine di frame(), dopo il rendering */
  end() {
    if (!this.on) return;
    this.frames++;
    this.dc += E.engine._drawCalls.current;
    this.active += E.scene.getActiveMeshes().length;
    this.tris += E.scene.getActiveIndices() / 3;
    this._endAt = performance.now();
  }

  /** mesh attive della camera principale raggruppate per nome (senza numeri finali), per triangoli disegnati */
  _topMeshes() {
    const by = new Map();
    for (const m of E.scene.getActiveMeshes().data ?? E.scene.getActiveMeshes()) {
      if (!m || !m.getTotalIndices) continue;
      const inst = m.hasThinInstances ? m.thinInstanceCount : 1 + (m.instances?.length || 0);
      const tris = (m.getTotalIndices() / 3) * inst, key = (m.name || '?').replace(/[\d_.\-]+$/, '') || m.name;
      const e = by.get(key) || by.set(key, { tris: 0, n: 0 }).get(key);
      e.tris += tris; e.n++;
    }
    return [...by].sort((a, b) => b[1].tris - a[1].tris).slice(0, 8);
  }

  /** righe da aggiungere al riquadro fps (medie per frame), poi azzera. Un errore del profilo non deve fermare il gioco */
  report() {
    try { return this._report(); } catch (e) { console.warn('profilo:', e); this._reset(); return ''; }
  }

  _report() {
    if (!this.on || !this.frames) return '';
    const n = this.frames, f = (ms) => (ms / n).toFixed(1).padStart(5);
    const L = ['', '— profilo (F9) — ms per frame', this.frozen ? '!! materiali CONGELATI (F10 per sbloccare)' : 'F10: prova coi materiali congelati'];
    let cpu = 0;
    L.push('  media    max  fase');
    for (const [k, ms] of this.sec) {
      const out = k.startsWith('fuori') || k.startsWith('  ↳');
      if (!out) cpu += ms;
      L.push(`${f(ms)}  ${this.max.get(k).toFixed(1).padStart(5)}  ${k}`);
    }
    L.push(`${f(cpu)}         totale CPU frame()`);
    const gpu = this.inst.eng.gpuFrameTimeCounter;
    L.push(gpu && gpu.lastSecAverage > 0 ? `${(gpu.lastSecAverage * 1e-6).toFixed(1).padStart(5)}  GPU frame` : '  n/d  GPU frame (timer query non disponibile)');
    const sc = this.inst.sc;
    L.push(`${(sc.activeMeshesEvaluationTimeCounter.lastSecAverage).toFixed(1).padStart(5)}  scelta mesh attive`);
    L.push(`${(sc.renderTargetsRenderTimeCounter.lastSecAverage).toFixed(1).padStart(5)}  render target (ombre, specchi, maschere)`);
    L.push(`${(sc.cameraRenderTimeCounter.lastSecAverage).toFixed(1).padStart(5)}  disegno della camera principale`);
    if (this.rtt.size) {
      L.push('render target (CPU ms · draw call per frame · volte):');
      const list = [...this.rtt].sort((a, b) => b[1].ms - a[1].ms);
      let rest = 0, restDc = 0;
      list.forEach(([k, r], i) => {
        if (i < 10) L.push(`${f(r.ms)}  ${String(Math.round(r.dc / n)).padStart(5)} dc  ×${(r.n / n).toFixed(1)}  ${k}`);
        else { rest += r.ms; restDc += r.dc; }
      });
      if (list.length > 10) L.push(`${f(rest)}  ${String(Math.round(restDc / n)).padStart(5)} dc  altri ${list.length - 10}`);
    }
    L.push(`draw call ${Math.round(this.dc / n)} · mesh attive ${Math.round(this.active / n)} · triangoli ${(this.tris / n / 1e6).toFixed(2)} M`);
    // shader compilati nell'intervallo: ogni compilazione può costare decine di ms (picchi)
    const fx = Object.keys(E.engine._compiledEffects || {}).length;
    if (this._fx !== undefined) L.push(`shader nuovi nell'intervallo: ${fx - this._fx} (totale ${fx})`);
    this._fx = fx;
    // materiali NON congelati fra le mesh disegnate: sono quelli che Babylon ricontrolla a ogni draw call
    const hot = new Map();
    for (const m of E.scene.getActiveMeshes().data ?? []) {
      if (!m?.material) continue;
      const mats = m.material.subMaterials || [m.material];
      for (const mt of mats) if (mt && !mt.checkReadyOnlyOnce) { const k = mt.name || mt.getClassName(); hot.set(k, (hot.get(k) || 0) + 1); }
    }
    const hotTop = [...hot].sort((a, b) => b[1] - a[1]).slice(0, 6);
    L.push(`materiali non congelati in vista: ${[...hot.values()].reduce((a, b) => a + b, 0)} mesh` + (hotTop.length ? ` · ${hotTop.map(([k, c]) => `${k} ×${c}`).join(', ')}` : ''));
    const fz = E.bridge?.freezeStats?.();
    if (fz) L.push(`materiali bridge congelati ${fz.frozen}/${fz.n}` + (fz.top.length ? ` · scongelati: ${fz.top.map(([k, c]) => `${k} ×${c}`).join(', ')}` : ''));
    L.push('triangoli per gruppo di mesh (camera principale):');
    for (const [k, e] of this._topMeshes()) L.push(`${(e.tris / 1e6).toFixed(2).padStart(5)} M  ×${String(e.n).padEnd(4)} ${k}`);
    this._reset();
    return L.join('\n');
  }
}

export const prof = new Profiler();
