// Acqua del Brenta, delle rogge e degli specchi d'acqua: WaterMaterial di Babylon con riflesso del cielo,
// acqua torbida (il fondo non si vede: niente rifrazione della scena) e increspature che scorrono.
// La normal map è generata proceduralmente (tileabile).
import * as THREE from 'three';
import { DynamicTexture, Vector2, Color3, Texture, Matrix } from '@babylonjs/core';
import { WaterMaterial } from '@babylonjs/materials';
import { E, meshFrom, ensureFarFog, clipByProjection, flipX } from './engine.js';

function normalMap(seed) {
  // rumore a valori tileabile (fbm su reticoli che si ripetono) → normali di increspature irregolari
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S);
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const octs = [8, 16, 32, 64].map((n) => ({ n, v: Array.from({ length: n * n }, rnd) }));
  const sm = (t) => t * t * (3 - 2 * t);
  const val = (o, x, y) => {
    const fx = (x / S) * o.n, fy = (y / S) * o.n, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const q = (i, j) => o.v[((iy + j) % o.n + o.n) % o.n * o.n + ((ix + i) % o.n + o.n) % o.n];
    return (q(0, 0) * (1 - tx) + q(1, 0) * tx) * (1 - ty) + (q(0, 1) * (1 - tx) + q(1, 1) * tx) * ty;
  };
  const H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0, a = 1;
    for (const o of octs) { v += val(o, x, y) * a; a *= 0.5; }
    H[y * S + x] = v;
  }
  const h = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 3.5, dy = (h(x, y + 1) - h(x, y - 1)) * 3.5;
    const n = new THREE.Vector3(-dx, 1, -dy).normalize();
    const i = (y * S + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.z * 0.5 + 0.5) * 255; img.data[i + 2] = n.y * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new DynamicTexture('waterNormal' + seed, c, E.scene, true);
  t.update(true, false);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.gammaSpace = false;
  return t;
}

/**
 * geo: geometria piatta (THREE.BufferGeometry) già in coordinate mondo, y = quota del pelo d'acqua.
 * reflect: mesh Babylon da riflettere (il cielo). Restituisce la mesh Babylon (disattivata).
 */
export function makeWater(geo, reflect = [], o = {}) {
  const m = new WaterMaterial('water', E.scene, new Vector2(512, 512));
  m.bumpTexture = normalMap(7);
  m.bumpTexture.uScale = m.bumpTexture.vScale = 1 / 0.35 / 4;
  m.windForce = 0.6;
  m.windDirection = new Vector2(0.15, 1);
  m.waveHeight = 0;          // superficie piatta: si muovono solo le increspature
  m.bumpHeight = 0.12;
  m.waveLength = 0.08;
  m.waveSpeed = 1;
  m.waterColor = new Color3(0.035, 0.05, 0.042); // verde-bruno torbido
  m.colorBlendFactor = 0.55;
  m.waterColor2 = new Color3(0.06, 0.07, 0.06);
  m.colorBlendFactor2 = 0.3;
  m.diffuseColor = new Color3(0.8, 0.84, 0.83);
  m.specularColor = new Color3(0.25, 0.25, 0.25);
  m.specularPower = 64;
  m.backFaceCulling = true;
  if (o.river) {
    // Brenta: acqua di fiume alpino, verde-azzurra e più limpida; le increspature scorrono verso valle (sud-est)
    m.waterColor = new Color3(0.05, 0.14, 0.13); m.colorBlendFactor = 0.5;
    m.waterColor2 = new Color3(0.09, 0.17, 0.15); m.colorBlendFactor2 = 0.25;
    m.windDirection = new Vector2(0.6, 0.8); m.windForce = 1.4; m.bumpHeight = 0.16;
  }
  for (const r of reflect) m.addToRenderList(r);
  // riflesso e rifrazione con gli stessi shader della scena (clipByProjection in engine.js): niente varianti col piano
  // di taglio. Il riflesso è ribaltato in orizzontale, quindi la matrice con cui l'acqua lo legge va ribaltata allo stesso modo
  const scene = E.scene, wrvp = new Matrix(), arr = new Float32Array(16);
  m.reflectionTexture.onBeforeRenderObservable.add(() => clipByProjection(scene, true));
  m.refractionTexture.onBeforeRenderObservable.add(() => clipByProjection(scene, false));
  m.refractionTexture.onAfterRenderObservable.add(() => scene.updateTransformMatrix()); // WaterMaterial non la ripristina
  m.onBindObservable.add(() => {
    const ef = m._activeEffect; if (!ef) return;
    m._reflectionTransform.multiplyToRef(scene.getProjectionMatrix(), wrvp);
    arr.set(wrvp.m); Matrix.FromArrayToRef(flipX(arr), 0, wrvp);
    ef.setMatrix('reflectionViewProjection', wrvp);
  });
  const mesh = meshFrom('water', geo, m, { receive: false });
  mesh.layerMask = E.MAIN_LAYER;
  mesh.setEnabled(false);
  return mesh;
}

/**
 * Compila in caricamento gli shader dell'acqua e di ciò che riflette e rifrange. Riflesso e rifrazione usano gli
 * shader della scena (clipByProjection in engine.js), quindi restano pochi shader (l'acqua e le mesh delle sponde
 * non ancora viste): prima, col piano di taglio, erano una quarantina e venti secondi di caricamento.
 * Senza questo passo, la prima volta che ci si avvicina all'acqua si pagherebbero in un frame. waters: le mesh d'acqua (anche spente).
 */
export async function prewarmWaters(waters, maxMs = 6000) {
  const scene = E.scene, eng = E.engine;
  if (!scene.activeCamera) return;
  ensureFarFog(scene); // i materiali come saranno in gioco (vedi engine.js)
  const count = () => Object.keys(eng._compiledEffects || {}).length;
  const t0 = performance.now(), n0 = count(), lod = scene.customLODSelector;
  scene.customLODSelector = (m) => m; // anche le mesh oltre la loro distanza di disegno
  let last = -1, still = 0;
  const cleanup = [];
  try {
    for (const mesh of waters) {
      const m = mesh.material;
      if (!m) continue;
      await m.forceCompilationAsync(mesh).catch(() => {}); // fissa anche la mesh di riferimento del piano d'acqua
      const rtts = [m.reflectionTexture, m.refractionTexture].filter(Boolean);
      // Babylon prepara la lista di una render target una volta sola: le mesh non ancora pronte al primo giro (shader
      // in compilazione) restavano fuori per sempre e le loro varianti nascevano in gioco. Con una lista "custom" la
      // lista si rifà a ogni giro, come per lo specchio delle pozzanghere.
      for (const r of rtts) {
        const prev = r.getCustomRenderList;
        r.getCustomRenderList = () => r.renderList;
        cleanup.push(() => { r.getCustomRenderList = prev; r._defaultRenderListPrepared = false; });
      }
      still = 0;
      while (performance.now() - t0 < maxMs) {
        for (const r of rtts) r.render(false);
        await new Promise((r) => setTimeout(r, 30));
        const n = count();
        still = n === last ? still + 1 : 0; last = n;
        if (still >= 3) break;
      }
    }
  } finally {
    scene.customLODSelector = lod;
    for (const f of cleanup) f();
  }
  console.info(`water: varianti dei riflessi pronte, ${count() - n0} shader in ${Math.round(performance.now() - t0)} ms (${waters.length} specchi d'acqua)`);
}
