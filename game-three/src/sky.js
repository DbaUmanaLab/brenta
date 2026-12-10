// Cielo fisico (Preetham, THREE.Sky) con nuvole procedurali, raccordato alla nebbia.
// Il compositing avviene in HDR prima del tone mapping: per questo il colore della nebbia
// viene "pre-invertito" attraverso la curva ACES (vedi invACES) così che, dopo il tone mapping,
// orizzonte e geometrie nella nebbia abbiano esattamente il colore del preset.
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

// --- inversa della ACESFilmicToneMapping di three ---------------------------------------
const IN = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.07600, 0.90834, 0.01566, 0.02840, 0.13383, 0.83777);
const OUT = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602);
const IN_INV = IN.clone().invert(), OUT_INV = OUT.clone().invert();
// RRTAndODTFit(v) = (v(v+a) - b) / (v(cv+d) + e)  →  risolto per v (radice positiva)
function fitInv(y) {
  y = Math.min(Math.max(y, 0), 0.985);
  const A = 1 - 0.983729 * y, B = 0.0245786 - 0.4329510 * y, C = -0.000090537 - 0.238081 * y;
  return (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
}
const _v = new THREE.Vector3();
/** colore lineare desiderato a schermo → colore HDR da dare in pasto al tone mapping */
export function invACES(color, exposure, out = new THREE.Color()) {
  _v.set(color.r, color.g, color.b).applyMatrix3(OUT_INV);
  _v.set(fitInv(_v.x), fitInv(_v.y), fitInv(_v.z)).applyMatrix3(IN_INV).multiplyScalar(0.6 / exposure);
  return out.setRGB(Math.max(0, _v.x), Math.max(0, _v.y), Math.max(0, _v.z));
}

export class SkySystem {
  constructor(scene) {
    const sky = (this.mesh = new Sky());
    sky.scale.setScalar(1000);
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    const m = sky.material;
    m.uniforms.uFog = { value: new THREE.Color() };
    m.uniforms.uHaze = { value: 0 };
    m.uniforms.uGain = { value: 1 };
    m.uniforms.uBand = { value: 0.15 };
    m.fragmentShader = m.fragmentShader
      .replace('uniform float time;', 'uniform float time;\nuniform vec3 uFog;\nuniform float uHaze;\nuniform float uGain;\nuniform float uBand;')
      .replace('gl_FragColor = vec4( texColor, 1.0 );', `
        texColor *= uGain;
        // fascia di foschia all'orizzonte (deve coincidere con la nebbia delle geometrie lontane)
        float band = 1.0 - smoothstep( -0.02, uBand, direction.y );
        float f = clamp( max( uHaze, band ), 0.0, 1.0 );
        gl_FragColor = vec4( mix( texColor, uFog, f ), 1.0 );`);
    scene.add(sky);
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this.time = 0;
  }

  /** c: preset corrente dell'atmosfera; fogHDR: colore della nebbia già pre-invertito */
  update(dt, camera, c, fogHDR) {
    const u = this.mesh.material.uniforms;
    this.mesh.position.copy(camera.position);
    this.time += dt;
    u.time.value = this.time;
    const el = THREE.MathUtils.degToRad(c.elev), az = Math.atan2(c.dir.x, c.dir.z);
    this.sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    u.sunPosition.value.copy(this.sunDir);
    u.turbidity.value = c.turb;
    u.rayleigh.value = c.ray;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.8;
    u.cloudCoverage.value = c.cloud;
    u.cloudDensity.value = 0.35 + c.cloud * 0.5;
    u.cloudScale.value = 0.00022;
    u.cloudSpeed.value = 0.00004 + c.rain * 0.00008;
    u.cloudElevation.value = 0.55;
    u.uFog.value.copy(fogHDR);
    u.uHaze.value = c.haze;
    u.uGain.value = c.skyGain;
    u.uBand.value = 0.06 + c.haze * 0.35 + c.density * 12;
  }
}
