// Pozzanghere e suolo bagnato quando piove.
// Ogni materiale del ponte (asfalto, marciapiedi, ghiaia, porfido...) riceve un hook: sulle superfici piane vicine al
// livello del suolo il terreno si scurisce e diventa meno ruvido in proporzione a quanto è bagnato, e dove un rumore in
// coordinate mondo supera una soglia (che scende man mano che l'acqua si accumula) si forma una pozzanghera: albedo
// scuro, rugosità quasi nulla (i lampioni ci si specchiano con riflessi netti) e il riflesso planare della scena.
// Il riflesso è una MirrorTexture a mezza risoluzione, campionata in coordinate schermo e mossa dalle increspature
// delle gocce; viene renderizzata solo mentre il suolo è bagnato e solo con le mesh vicine (niente erba, foglie, siepi).
// Le superfici verdi (prati) restano senza pozzanghere. L'acqua si accumula con la pioggia e si asciuga lentamente.
import { MirrorTexture, Plane, Vector2, Constants, RawTexture, Frustum, Matrix } from '@babylonjs/core';
import { E, Hook, ensureFarFog } from './engine.js';

const Y = 0.03;           // quota del piano d'acqua (le strade stanno a pochi centimetri da terra)
const RANGE = 60;        // le mesh oltre questa distanza non si specchiano (a risoluzione 0.3 oltre sono pochi pixel)
// mesh che non si specchiano, per nome: tanti draw call per un riflesso che sotto le increspature non si distingue.
// Restano cielo, edifici, lampioni e finestre illuminate, cioè quello che di notte si vede nelle pozzanghere
const NO_MIRROR_MESH = /^(parkedCars|tree|grassTile|leafTile|hedge)/;
const NO_MIRROR = new Set(['grass', 'leaves', 'hedgeLeaves', 'lampHalo', 'torchBeam']); // aloni e fascio: volumetric.js

const U = {
  puddleWet: { value: 0 },       // acqua accumulata 0..1
  puddleRain: { value: 0 },      // pioggia in corso 0..1 (increspature)
  puddleY: { value: Y },
  puddleTime: { value: 0 },
  puddleStr: { value: 1 },
  puddleInvScreen: { value: new Vector2(1, 1) },
};
const S = { puddleMirror: { value: null } };

const FRAG = {
  CUSTOM_FRAGMENT_DEFINITIONS: `
    uniform sampler2D puddleMirror;
    float pdH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float pdN(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(pdH(i), pdH(i + vec2(1.0, 0.0)), f.x), mix(pdH(i + vec2(0.0, 1.0)), pdH(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    // metallo e ruvidità passano da sfRC, la copia di vReflectivityColor dell'hook superficie (surface.js):
    // puddleHook va sempre aggiunto dopo surfaceHook`,
  // maschera: superfici piane a quota stradale; rumore a tre ottave per le forme delle pozzanghere
  CUSTOM_FRAGMENT_MAIN_BEGIN: `
    float pdMask = 0.0, pdDamp = 0.0;
    #ifdef NORMAL
    if (puddleWet > 0.005) {
      vec3 pdNrm = normalize(vNormalW);
      float pdFlat = smoothstep(0.95, 0.99, abs(pdNrm.y)) * (1.0 - smoothstep(0.22, 0.4, abs(vPositionW.y - puddleY)));
      pdDamp = puddleWet * pdFlat;
      vec2 pdQ = vPositionW.xz;
      float pdNz = pdN(pdQ * 0.11) * 0.6 + pdN(pdQ * 0.37 + 17.0) * 0.28 + pdN(pdQ * 1.3 + 41.0) * 0.12;
      float pdTh = 0.8 - 0.14 * puddleWet; // a suolo zuppo circa un quinto della strada è sott'acqua
      pdMask = smoothstep(pdTh, pdTh + 0.04, pdNz) * pdFlat;
    }
    #endif`,
  // i prati non si allagano a specchio; asfalto e pietra bagnati si scuriscono
  CUSTOM_FRAGMENT_UPDATE_ALPHA: `
    {
      float pdDry = 1.0 - smoothstep(0.004, 0.025, surfaceAlbedo.g - max(surfaceAlbedo.r, surfaceAlbedo.b));
      pdMask *= pdDry; pdDamp *= pdDry;
      surfaceAlbedo *= (1.0 - 0.4 * pdDamp) * (1.0 - 0.6 * pdMask);
      sfRC.r *= 1.0 - pdMask;
      sfRC.g = mix(sfRC.g, 0.5, pdDamp * 0.7);
      sfRC.g = mix(sfRC.g, 0.05, pdMask);
    }`,
  CUSTOM_FRAGMENT_BEFORE_FOG: `
    #ifndef MIRRORED
    if (pdMask > 0.002) {
      vec2 pdUV = gl_FragCoord.xy * puddleInvScreen;
      vec2 pdQ = vPositionW.xz * 3.0;
      vec2 pdRip = vec2(pdN(pdQ + vec2(puddleTime * 1.7, 0.0)), pdN(pdQ.yx - vec2(0.0, puddleTime * 1.9) + 9.0)) - 0.5;
      pdUV += pdRip * (0.004 + 0.02 * puddleRain);
      vec3 pdV = normalize(vEyePosition.xyz - vPositionW);
      float pdFr = 0.02 + 0.98 * pow(1.0 - clamp(abs(pdV.y), 0.0, 1.0), 5.0);
      vec3 pdC = texture2D(puddleMirror, pdUV).rgb;
      // le luci riflesse sull'acqua increspata si allungano in verticale: campioni sopra e sotto, tengo il più brillante
      vec3 pdMx = pdC;
      for (int k = 1; k <= 8; k++) {
        float o = float(k) * 0.004 * (0.7 + puddleRain), w = 1.0 - float(k) * 0.1;
        pdMx = max(pdMx, texture2D(puddleMirror, pdUV + vec2(0.0, o)).rgb * w);
        pdMx = max(pdMx, texture2D(puddleMirror, pdUV - vec2(0.0, o)).rgb * w);
      }
      pdC += max(pdMx - pdC, 0.0) * 0.7;
      finalColor.rgb = mix(finalColor.rgb, finalColor.rgb * 0.35 + pdC, pdMask * clamp(0.3 + pdFr, 0.0, 1.0) * puddleStr);
    }
    #endif`,
};

/** aggiunge le pozzanghere a un materiale PBR del ponte */
export function puddleHook(m) {
  new Hook(m, 'puddle', { uniforms: U, samplers: S, fragment: FRAG });
  m._puddle = true;
}

/** un materiale three può avere pozzanghere? (no: trasparenti, metallici, acqua, prati verdi, materiali marcati dry) */
export function puddleable(src) {
  if (src.userData.dry || src.transparent || (src.metalness ?? 0) > 0.5 || src.userData.carpaint) return false;
  const c = src.color;
  if (c && c.g > c.r * 1.04 && c.g > c.b * 1.15) return false;
  return true;
}

export class Puddles {
  constructor() {
    const scene = E.scene;
    this.wet = 0; this.t = 0; this.on = false;
    const mir = (this.mirror = new MirrorTexture('puddleMirror', { ratio: 0.3 }, scene, false, Constants.TEXTURETYPE_HALF_FLOAT));
    mir.refreshRate = 3; // riflesso aggiornato ogni 3 frame: con le increspature non si nota (costava ~35 ms a render)
    mir.mirrorPlane = new Plane(0, -1, 0, Y);
    // le RenderTargetTexture non scartano le mesh fuori vista: ogni secondo scelgo le mesh vicine (senza erba, foglie
    // e siepi), a ogni rendering tengo quelle nel frustum della camera specchiata
    const near = [], list = [], planes = Frustum.GetPlanes(Matrix.Identity());
    let lastPick = -1e9;
    mir.getCustomRenderList = () => {
      const c = scene.activeCamera?.globalPosition; list.length = 0; if (!c) return list;
      if (performance.now() - lastPick > 1000) {
        lastPick = performance.now(); near.length = 0;
        for (const m of scene.meshes) {
          if (!m.material || NO_MIRROR.has(m.material.name) || NO_MIRROR_MESH.test(m.name) || !(m.layerMask & E.MAIN_LAYER) || !m.subMeshes?.length) continue;
          const bs = m.getBoundingInfo().boundingSphere, p = bs.centerWorld;
          if (m.infiniteDistance || Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) - bs.radiusWorld < RANGE) near.push(m);
        }
      }
      Frustum.GetPlanesToRef(scene.getTransformMatrix(), planes);
      for (const m of near) if (m.isEnabled() && m.isVisible && (m.infiniteDistance || m.isInFrustum(planes))) list.push(m);
      return list;
    };
    S.puddleMirror.value = mir;
    // nello specchio le pozzanghere non si riflettono da sole: i materiali leggono un pixel nero al posto dello specchio
    // (leggere la texture in cui si sta disegnando è un errore di WebGL)
    const black = RawTexture.CreateRGBATexture(new Uint8Array([0, 0, 0, 255]), 1, 1, scene);
    mir.onBeforeRenderObservable.add(() => { S.puddleMirror.value = black; });
    mir.onAfterRenderObservable.add(() => { S.puddleMirror.value = mir; });
  }

  /**
   * Compila in anticipo le varianti di shader dello specchio. Nello specchio ogni materiale usa una variante col piano
   * di taglio, diversa da quella della scena: senza questo passo si compilavano la prima volta che entravano nel riflesso,
   * cioè sotto la pioggia mentre si guida, con render dello specchio da centinaia di ms. Va chiamato a caricamento,
   * quando tutte le mesh statiche sono ancora in GPU (prima che la residenza del ponte scarichi quelle lontane): lo
   * specchio si disegna con tutte le mesh che può riflettere, finché non nascono più shader nuovi.
   */
  async prewarm(maxMs = 8000) {
    const scene = E.scene, mir = this.mirror, eng = E.engine;
    if (!scene.activeCamera) return;
    ensureFarFog(scene); // i materiali come saranno in gioco (vedi engine.js)
    const all = scene.meshes.filter((m) => m.material && !NO_MIRROR.has(m.material.name) && !NO_MIRROR_MESH.test(m.name) &&
      (m.layerMask & E.MAIN_LAYER) && m.subMeshes?.length && m.isEnabled());
    const custom = mir.getCustomRenderList, lod = scene.customLODSelector;
    mir.getCustomRenderList = () => all;
    scene.customLODSelector = (m) => m; // anche le mesh oltre la loro distanza di disegno: servono le loro varianti
    const count = () => Object.keys(eng._compiledEffects || {}).length;
    const t0 = performance.now(), n0 = count();
    let last = -1, still = 0;
    try {
      while (performance.now() - t0 < maxMs) {
        mir.render(false);
        await new Promise((r) => setTimeout(r, 30)); // i programmi si compilano in parallelo: si dà tempo al driver
        const n = count();
        still = n === last ? still + 1 : 0; last = n;
        if (still >= 3) break; // tre giri senza shader nuovi: pronte
      }
    } finally {
      mir.getCustomRenderList = custom;
      scene.customLODSelector = lod;
    }
    console.info(`puddles: varianti dello specchio pronte, ${last - n0} shader in ${Math.round(performance.now() - t0)} ms (${all.length} mesh)`);
  }

  /** dt; rain = intensità della pioggia in corso 0..1 */
  update(dt, rain) {
    // l'acqua si accumula in un paio di minuti di pioggia forte e si asciuga in qualche minuto
    const target = Math.min(1, rain * 1.4);
    this.wet += (target - this.wet) * Math.min(1, dt * (target > this.wet ? 0.03 : 0.006));
    this.t += dt;
    U.puddleWet.value = this.wet; U.puddleRain.value = rain; U.puddleTime.value = this.t;
    const eng = E.engine;
    U.puddleInvScreen.value.set(1 / eng.getRenderWidth(), 1 / eng.getRenderHeight());
    const on = this.wet > 0.01;
    if (on !== this.on) {
      this.on = on;
      const list = E.scene.customRenderTargets, i = list.indexOf(this.mirror);
      if (on && i < 0) list.push(this.mirror);
      if (!on && i >= 0) list.splice(i, 1);
    }
  }
}
