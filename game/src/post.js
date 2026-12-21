// Post-processing (Babylon): scena in HDR, raggi crepuscolari dal sole o dalla luna, bloom, grana, tone mapping ACES
// ed esposizione con color grading per preset e vignetta (ImageProcessingPostProcess), antialiasing FXAA.
// Catena: hdr → [raggi] → bright → blurH → blurV → hold → merge → tone → fxaa.
// In Babylon ogni post-process possiede la texture che legge e la precedente ci disegna dentro: per questo
//   - bright ha rapporto 1 (legge la scena a piena risoluzione) ma gira a 1/4, dentro la texture di blurH
//   - hold (1/4) copia la sfocatura nella texture a piena risoluzione di merge, così blurV non gira a piena risoluzione
//   - merge legge la scena dalla texture di bright (setTextureFromPostProcess) e la sfocatura dalla propria
// Il bloom prende solo ciò che dopo l'esposizione supera BLOOM_THR (sole, lampadine, fari, riflessi del sole):
// un muro bianco al sole resta sotto la soglia. Il grading (env.cur.g, vedi env.js) muove ColorCurves, contrasto e
// vignetta della sola configurazione della post-process (E.toneIPC): i materiali non se ne accorgono.
// I raggi sono in spazio schermo: dal pixel verso la sorgente si accumulano i campioni del cielo luminoso
// (gli edifici, più scuri, fanno da occlusori). Un solo passaggio a schermo intero, nessun ridisegno della scena.
import * as THREE from 'three';
import {
  PassPostProcess, PostProcess, ImageProcessingPostProcess, ImageProcessingConfiguration, Effect, Constants, Texture, FxaaPostProcess, Vector3, Matrix,
  BlurPostProcess, Vector2, ColorCurves, Color4,
} from '@babylonjs/core';
import { E } from './engine.js';
import { NEUTRAL_GRADE } from './env.js';

const SAMPLES = 40;
Effect.ShadersStore.godraysFragmentShader = /* glsl */`
  precision highp float;
  varying vec2 vUV;
  uniform sampler2D textureSampler;
  uniform vec2 sunUV;
  uniform float strength, thr, aspect;
  uniform vec3 tint;
  void main() {
    vec3 base = texture2D(textureSampler, vUV).rgb;
    vec2 delta = (vUV - sunUV) * (0.92 / float(SAMPLES));
    vec2 uv = vUV;
    float illum = 1.0;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < SAMPLES; i++) {
      uv -= delta;
      vec3 s = texture2D(textureSampler, clamp(uv, 0.001, 0.999)).rgb;
      float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
      vec2 d = (uv - sunUV) * vec2(aspect, 1.0);
      float mask = exp(-dot(d, d) * 6.0);       // solo attorno alla sorgente
      acc += min(s, vec3(4.0)) * smoothstep(thr * 0.6, thr, l) * mask * illum;
      illum *= 0.95;
    }
    gl_FragColor = vec4(base + acc * (strength / float(SAMPLES)) * tint, 1.0);
  }`;

// soglia del bloom (luminanza dopo l'esposizione: ACES ne fa ~0,95) e tetto contro i "lucciole" dei riflessi
const BLOOM_THR = 5, BLOOM_MAX = 20, BLOOM_KERNEL = 24;
Effect.ShadersStore.bloomBrightFragmentShader = /* glsl */`
  precision highp float;
  varying vec2 vUV;
  uniform sampler2D textureSampler;
  uniform vec2 texel;
  uniform float thr, expo;
  vec3 pick(vec2 uv) {
    vec3 c = min(texture2D(textureSampler, uv).rgb, vec3(${BLOOM_MAX}.0));
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)) * expo;
    return c * (max(l - thr, 0.0) / max(l, 1e-4));
  }
  void main() {
    // quattro prese bilineari = un blocco 4x4 della scena: niente sfarfallio nel rimpicciolire a 1/4
    vec3 c = pick(vUV + vec2(-texel.x, -texel.y)) + pick(vUV + vec2(texel.x, -texel.y))
           + pick(vUV + vec2(-texel.x, texel.y)) + pick(vUV + vec2(texel.x, texel.y));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }`;
Effect.ShadersStore.bloomMergeFragmentShader = /* glsl */`
  precision highp float;
  varying vec2 vUV;
  uniform sampler2D textureSampler, sceneSampler;
  uniform float strength, grain, seed;
  float gh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
  void main() {
    vec3 c = texture2D(sceneSampler, vUV).rgb + texture2D(textureSampler, vUV).rgb * strength;
    c *= 1.0 + (gh(gl_FragCoord.xy) - 0.5) * grain; // grana della pellicola, prima del tone mapping
    gl_FragColor = vec4(c, 1.0);
  }`;

export class Post {
  constructor(sky, env) {
    const { scene, camera, engine } = E;
    this.env = env;
    const ipc = scene.imageProcessingConfiguration;
    ipc.toneMappingEnabled = true;
    ipc.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    ipc.applyByPostProcess = true; // i materiali restano in HDR lineare
    ipc.isEnabled = true;

    // 1) la scena viene disegnata qui, in HDR (half float). Niente MSAA: su GPU integrate (ANGLE/D3D11) l'MSAA
    //    su una render target half float costa decine di volte un frame intero; l'antialiasing lo fa l'FXAA finale
    this.hdr = new PassPostProcess('hdr', 1, camera, Texture.BILINEAR_SAMPLINGMODE, engine, false, Constants.TEXTURETYPE_HALF_FLOAT);

    // 2) raggi crepuscolari
    this.rays = new PostProcess('rays', 'godrays', ['sunUV', 'strength', 'thr', 'aspect', 'tint'], null, 1, camera,
      Texture.BILINEAR_SAMPLINGMODE, engine, false, `#define SAMPLES ${SAMPLES}`, Constants.TEXTURETYPE_HALF_FLOAT);
    this.u = { sun: new THREE.Vector2(), strength: 0, thr: 1, tint: new THREE.Color(1, 1, 1) };
    this.rays.onApply = (fx) => {
      fx.setFloat2('sunUV', this.u.sun.x, this.u.sun.y);
      fx.setFloat('strength', this.u.strength);
      fx.setFloat('thr', this.u.thr);
      fx.setFloat('aspect', engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()));
      fx.setColor3('tint', this.u.tint);
    };
    this.raysOn = true;

    // 3) bloom e grana
    const HF = Constants.TEXTURETYPE_HALF_FLOAT, BIL = Texture.BILINEAR_SAMPLINGMODE;
    this.bright = new PostProcess('bloomBright', 'bloomBright', ['texel', 'thr', 'expo'], null, 1, camera, BIL, engine, false, null, HF);
    this.bright.onApply = (fx) => {
      fx.setFloat2('texel', 1 / Math.max(1, engine.getRenderWidth()), 1 / Math.max(1, engine.getRenderHeight()));
      fx.setFloat('thr', BLOOM_THR);
      fx.setFloat('expo', E.toneIPC.exposure);
    };
    this.blurH = new BlurPostProcess('bloomBlurH', new Vector2(1, 0), BLOOM_KERNEL, 0.25, camera, BIL, engine, false, HF);
    this.blurV = new BlurPostProcess('bloomBlurV', new Vector2(0, 1), BLOOM_KERNEL, 0.25, camera, BIL, engine, false, HF);
    this.hold = new PassPostProcess('bloomHold', 0.25, camera, BIL, engine, false, HF);
    this.merge = new PostProcess('bloomMerge', 'bloomMerge', ['strength', 'grain', 'seed'], ['sceneSampler'], 1, camera, BIL, engine, false, null, HF);
    this.fx = { bloom: 0, grain: 0 };
    this.merge.onApply = (fx) => {
      fx.setTextureFromPostProcess('sceneSampler', this.bright);
      fx.setFloat('strength', this.fx.bloom);
      fx.setFloat('grain', this.fx.grain);
      fx.setFloat('seed', (performance.now() * 0.001) % 97);
    };

    // 4) tone mapping ACES + esposizione, con una configurazione tutta sua (E.toneIPC). Quella della scena la osservano
    //    tutti i materiali: ogni suo cambio (l'esposizione durante l'alba, a ogni frame) li marcava tutti "sporchi"
    //    scorrendo tutte le mesh per ciascuno (materiali × mesh: centinaia di ms per frame). Quella della scena resta
    //    ferma: serve solo a dire ai materiali che il tone mapping lo fa la post-process (applyByPostProcess)
    const tipc = (E.toneIPC = new ImageProcessingConfiguration());
    tipc.toneMappingEnabled = true;
    tipc.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    tipc.exposure = ipc.exposure;
    tipc.isEnabled = true;
    // grading per preset: curve di colore (saturazione, tinta di ombre e luci), contrasto, vignetta
    tipc.colorCurvesEnabled = true;
    this.curves = tipc.colorCurves = new ColorCurves();
    tipc.vignetteEnabled = true;
    tipc.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    tipc.vignetteColor = new Color4(0, 0, 0, 0);
    tipc.vignetteStretch = 0.2;
    this.tone = new ImageProcessingPostProcess('tone', 1, camera, Texture.BILINEAR_SAMPLINGMODE, engine, false, Constants.TEXTURETYPE_HALF_FLOAT, tipc);
    // 5) antialiasing sull'immagine finale
    this.fxaa = new FxaaPostProcess('fxaa', 1, camera, Texture.BILINEAR_SAMPLINGMODE, engine, false, Constants.TEXTURETYPE_UNSIGNED_BYTE);
    this.strength = 0;
    this._p = new THREE.Vector3(); this._fwd = new Vector3(); this._ndc = new Vector3(); this._vp = new Matrix(); this._white = new THREE.Color('#ffffff');
  }

  setSize() { /* le post-process seguono la dimensione del canvas */ }

  _setRays(on) {
    if (on === this.raysOn) return;
    this.raysOn = on;
    if (on) E.camera.attachPostProcess(this.rays, 1); else E.camera.detachPostProcess(this.rays);
  }

  /** camera: LookCamera di gioco; sunDir: direzione del sole */
  update(camera, env, sunDir) {
    const c = env.cur;
    const useSun = c.elev > -1;
    let k = c.rays;
    const p = this._p;
    if (useSun) {
      p.copy(sunDir);
      this.u.tint.copy(c.sunC).lerp(this._white, 0.25);
      k *= THREE.MathUtils.smoothstep(c.elev, -1, 3);
    } else {
      p.set(env.moon.position.x - camera.position.x, env.moon.position.y - camera.position.y, env.moon.position.z - camera.position.z).normalize();
      this.u.tint.set('#dfe6f0');
      k *= env.moonVisible ? c.moon : 0;
    }
    // niente raggi se la sorgente è dietro la telecamera
    const fwd = camera.getForward(this._fwd);
    k *= THREE.MathUtils.smoothstep(p.x * fwd.x + p.y * fwd.y + p.z * fwd.z, 0.45, 0.8);
    // posizione della sorgente sullo schermo (coordinate normalizzate del dispositivo)
    const cp = camera.position, ndc = this._ndc.set(cp.x + p.x * 800, cp.y + p.y * 800, cp.z + p.z * 800);
    camera.getViewMatrix(true).multiplyToRef(camera.getProjectionMatrix(true), this._vp);
    Vector3.TransformCoordinatesToRef(ndc, this._vp, ndc);
    this.u.sun.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5);
    // emette solo ciò che è più luminoso della foschia all'orizzonte (il cielo vicino alla sorgente)
    const f = env.fogHDR;
    this.u.thr = Math.max(0.02, (0.2126 * f.r + 0.7152 * f.g + 0.0722 * f.b) * 1.1);
    this.strength += (k - this.strength) * 0.1;
    this.u.strength = this.strength * 2.2;
    this._setRays(this.strength > 0.01);
    this._grade(env.cur.g || NEUTRAL_GRADE, camera);
  }

  /** grading del preset corrente (già interpolato da env.js) */
  _grade(g, camera) {
    const cc = this.curves, tipc = E.toneIPC;
    cc.globalSaturation = g.sat;
    cc.shadowsHue = g.sh[0]; cc.shadowsDensity = g.sh[1];
    cc.highlightsHue = g.hi[0]; cc.highlightsDensity = g.hi[1];
    // contrasto mai esattamente 1: a 1 Babylon toglie il define CONTRAST e ricompila la post-process
    tipc.contrast = Math.abs(g.con - 1) < 1e-3 ? 1.001 : g.con;
    tipc.vignetteWeight = g.vig;
    tipc.vignetteCameraFov = camera.fov;
    this.fx.bloom = g.bloom;
    this.fx.grain = g.grain;
  }

  render() { E.scene.render(); }
}
