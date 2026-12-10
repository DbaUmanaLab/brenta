// Post-processing (pmndrs/postprocessing): raggi crepuscolari dal sole o dalla luna, tone mapping ACES.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, GodRaysEffect, ToneMappingEffect, ToneMappingMode, BlendFunction, KernelSize } from 'postprocessing';

export class Post {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: Math.min(4, renderer.capabilities.maxSamples) });
    this.composer.addPass(new RenderPass(scene, camera));
    // sorgente dei raggi: un disco che segue il sole (la luna usa la propria mesh)
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(26, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false, transparent: true, depthWrite: false }));
    this.sun.frustumCulled = false;
    this.rays = new GodRaysEffect(camera, this.sun, {
      blendFunction: BlendFunction.SCREEN, samples: 48, density: 0.92, decay: 0.92, weight: 0.3, exposure: 0.32,
      clampMax: 0.55, resolutionScale: 0.5, kernelSize: KernelSize.SMALL, blur: true,
    });
    this.raysPass = new EffectPass(camera, this.rays);
    this.composer.addPass(this.raysPass);
    this.tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    this.composer.addPass(new EffectPass(camera, this.tone));
    renderer.toneMapping = THREE.NoToneMapping; // il tone mapping lo fa l'ultimo passaggio
    this.strength = 0;
  }

  setSize(w, h) { this.composer.setSize(w, h); }

  /** dir: direzione del sole; moon: mesh della luna (o null); k: intensità 0..1 */
  update(camera, env, sunDir) {
    const c = env.cur;
    const useSun = c.elev > -1;
    let k = c.rays;
    let src = this.sun;
    if (useSun) {
      this.sun.position.copy(camera.position).addScaledVector(sunDir, 900);
      this.sun.material.color.copy(c.sunC).lerp(new THREE.Color('#ffffff'), 0.25);
      k *= THREE.MathUtils.smoothstep(c.elev, -1, 3);
    } else {
      src = env.moon;
      k *= env.moon.visible ? c.moon : 0;
    }
    // niente raggi se la sorgente è dietro la telecamera
    const to = new THREE.Vector3().subVectors(src.position, camera.position).normalize();
    const fwd = camera.getWorldDirection(new THREE.Vector3());
    k *= THREE.MathUtils.smoothstep(to.dot(fwd), 0.45, 0.8);
    if (this.rays.lightSource !== src) this.rays.lightSource = src;
    this.strength += (k - this.strength) * 0.1;
    this.rays.blendMode.opacity.value = this.strength;
    this.raysPass.enabled = this.strength > 0.01;
  }

  render(dt) { this.composer.render(dt); }
}
