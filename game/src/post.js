// Post-processing (Babylon): scena in HDR, raggi crepuscolari dal sole o dalla luna, tone mapping ACES ed esposizione
// (ImageProcessingPostProcess), antialiasing FXAA.
// I raggi sono in spazio schermo: dal pixel verso la sorgente si accumulano i campioni del cielo luminoso
// (gli edifici, più scuri, fanno da occlusori). Un solo passaggio a schermo intero, nessun ridisegno della scena.
import * as THREE from 'three';
import {
  PassPostProcess, PostProcess, ImageProcessingPostProcess, ImageProcessingConfiguration, Effect, Constants, Texture, FxaaPostProcess, Vector3, Matrix,
} from '@babylonjs/core';
import { E } from './engine.js';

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

    // 3) tone mapping ACES + esposizione, con una configurazione tutta sua (E.toneIPC). Quella della scena la osservano
    //    tutti i materiali: ogni suo cambio (l'esposizione durante l'alba, a ogni frame) li marcava tutti "sporchi"
    //    scorrendo tutte le mesh per ciascuno (materiali × mesh: centinaia di ms per frame). Quella della scena resta
    //    ferma: serve solo a dire ai materiali che il tone mapping lo fa la post-process (applyByPostProcess)
    const tipc = (E.toneIPC = new ImageProcessingConfiguration());
    tipc.toneMappingEnabled = true;
    tipc.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    tipc.exposure = ipc.exposure;
    tipc.isEnabled = true;
    this.tone = new ImageProcessingPostProcess('tone', 1, camera, Texture.BILINEAR_SAMPLINGMODE, engine, false, Constants.TEXTURETYPE_HALF_FLOAT, tipc);
    // 4) antialiasing sull'immagine finale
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
  }

  render() { E.scene.render(); }
}
