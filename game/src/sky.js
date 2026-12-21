// Cielo fisico (Preetham, SkyMaterial di Babylon) con nuvole procedurali, raccordato alla nebbia.
// Il compositing avviene in HDR prima del tone mapping: per questo il colore della nebbia
// viene "pre-invertito" attraverso la curva ACES (vedi invACES) così che, dopo il tone mapping,
// orizzonte e geometrie nella nebbia abbiano esattamente il colore del preset.
// Le nuvole: una cupola trasparente dentro quella del cielo campiona un rumore fbm generato una volta
// da CloudProceduralTexture (due strati che scorrono col vento, copertura a soglia); la stessa cupola
// stende la fascia di foschia all'orizzonte, che coincide con la nebbia delle geometrie lontane.
import * as THREE from 'three';
import { MeshBuilder, ShaderMaterial, Vector3, Texture, Constants, StandardMaterial, DynamicTexture, Mesh, Color3 } from '@babylonjs/core';
import { SkyMaterial } from '@babylonjs/materials';
import { CloudProceduralTexture } from '@babylonjs/procedural-textures';
import { E } from './engine.js';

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
  constructor() {
    const scene = E.scene;
    // --- cielo
    const sky = (this.mesh = MeshBuilder.CreateSphere('sky', { diameter: 1800, segments: 24, sideOrientation: 1 }, scene));
    const m = (this.mat = new SkyMaterial('skyMat', scene));
    m.backFaceCulling = false;
    m.rawHdrOutput = true; // HDR lineare: il tone mapping lo fa il post-processing
    m.useSunPosition = true;
    m.sunPosition = new Vector3(0, 1, 0);
    m.mieCoefficient = 0.005; m.mieDirectionalG = 0.8;
    m.disableDepthWrite = true;
    sky.material = m;
    sky.infiniteDistance = true; sky.applyFog = false; sky.isPickable = false;
    sky.alwaysSelectAsActiveMesh = true;
    sky.renderingGroupId = 0;
    sky.layerMask = E.MAIN_LAYER;

    // --- rumore delle nuvole (generato una volta)
    const noise = (this.noise = new CloudProceduralTexture('cloudNoise', 512, scene));
    noise.refreshRate = 0;
    noise.amplitude = 0.55; noise.numOctaves = 6;
    noise.skyColor.set(0, 0, 0, 1); noise.cloudColor.set(1, 1, 1, 1);
    noise.wrapU = noise.wrapV = Texture.MIRROR_ADDRESSMODE; // il rumore non è periodico: lo specchio evita le cuciture

    // --- cupola delle nuvole e della foschia
    const dome = (this.dome = MeshBuilder.CreateSphere('clouds', { diameter: 1700, segments: 32, sideOrientation: 1 }, scene));
    const cm = (this.cloudMat = new ShaderMaterial('cloudMat', scene, {
      vertexSource: `precision highp float;
        attribute vec3 position; uniform mat4 world; uniform mat4 viewProjection; varying vec3 vDir;
        void main() { vDir = position; gl_Position = viewProjection * world * vec4(position, 1.0); }`,
      fragmentSource: `precision highp float;
        varying vec3 vDir; uniform sampler2D noiseTex;
        uniform vec3 uFog; uniform float uHaze; uniform float uBand; uniform float uCover; uniform float uTime; uniform float uSpeed;
        uniform vec3 uLit; uniform vec3 uDark; uniform vec3 uSunDir; uniform float uGround;
        void main() {
          vec3 d = normalize(vDir);
          float band = 1.0 - smoothstep(-0.02, uBand, d.y);
          float f = clamp(max(uHaze, band), 0.0, 1.0);
          float ac = 0.0; vec3 cc = uLit;
          if (d.y > 0.0) {
            vec2 p = d.xz / (d.y + 0.12) * 0.22;
            float t = uTime * uSpeed;
            float n1 = texture2D(noiseTex, p * 0.55 + vec2(t, t * 0.4)).r;
            float n2 = texture2D(noiseTex, p * 1.9 - vec2(t * 1.6, -t * 0.5)).r;
            float n = n1 * 0.7 + n2 * 0.3;
            float thr = 0.78 - uCover * 0.5;
            ac = smoothstep(thr - 0.04, thr + 0.22, n) * smoothstep(0.0, 0.18, d.y) * 0.95;
            float body = smoothstep(thr, thr + 0.35, n);
            float sunAmt = pow(max(dot(d, uSunDir), 0.0), 6.0);
            cc = mix(uLit, uDark, body * 0.8) + uLit * sunAmt * (1.0 - body) * 0.8;
          }
          float A = 1.0 - (1.0 - ac) * (1.0 - f);
          vec3 C = A > 0.001 ? (cc * ac * (1.0 - f) + uFog * f) / A : uFog;
          // solo nella cubemap dei riflessi (ibl.js): sotto l'orizzonte il terreno, più scuro della foschia
          C = mix(C, uFog * 0.3, uGround * smoothstep(-0.02, -0.3, d.y));
          gl_FragColor = vec4(C, A);
        }`,
    }, {
      attributes: ['position'],
      uniforms: ['world', 'viewProjection', 'uFog', 'uHaze', 'uBand', 'uCover', 'uTime', 'uSpeed', 'uLit', 'uDark', 'uSunDir', 'uGround'],
      samplers: ['noiseTex'],
      needAlphaBlending: true,
    }));
    cm.backFaceCulling = false;
    cm.disableDepthWrite = true;
    cm.alphaMode = Constants.ALPHA_COMBINE;
    cm.setTexture('noiseTex', noise);
    cm.setFloat('uGround', 0);
    dome.material = cm;
    dome.infiniteDistance = true; dome.applyFog = false; dome.isPickable = false;
    dome.alwaysSelectAsActiveMesh = true;
    dome.alphaIndex = -100; // prima di ogni altra superficie trasparente
    dome.layerMask = E.MAIN_LAYER;

    // --- il sole come corpo: un disco luminoso con alone, sulla sfera del cielo ma dietro la cupola delle nuvole
    // (che lo copre dove è nuvoloso e lo sbiadisce nella foschia all'orizzonte)
    const tex = new DynamicTexture('sunTex', { width: 256, height: 256 }, scene, true);
    { const g = tex.getContext(), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.07, 'rgba(255,255,255,1)'); r.addColorStop(0.078, 'rgba(255,255,255,0.4)');
      r.addColorStop(0.18, 'rgba(255,255,255,0.13)'); r.addColorStop(0.45, 'rgba(255,255,255,0.04)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 256, 256); tex.update(true, false); tex.hasAlpha = true; }
    const sm = (this.sunMat = new StandardMaterial('sunMat', scene));
    sm.disableLighting = true; sm.emissiveTexture = tex; sm.opacityTexture = tex;
    sm.emissiveColor = new Color3(1, 1, 1); sm.backFaceCulling = false; sm.disableDepthWrite = true;
    sm.alphaMode = Constants.ALPHA_ADD; sm.fogEnabled = false;
    const sun = (this.sunMesh = MeshBuilder.CreatePlane('sunBody', { size: 130 }, scene)); // disco di ~1,3° (un po' più grande del vero, per leggerlo) a 800 m
    sun.material = sm; sun.billboardMode = Mesh.BILLBOARDMODE_ALL;
    sun.infiniteDistance = true; sun.applyFog = false; sun.isPickable = false;
    sun.alphaIndex = -200; // prima della cupola delle nuvole
    sun.alwaysSelectAsActiveMesh = true; // a distanza infinita il controllo sul riquadro lo scarterebbe
    sun.layerMask = E.MAIN_LAYER;
    this.sunDir = new THREE.Vector3(0, 1, 0);
    this._sun = new Vector3();
    this._lit = new THREE.Color(); this._dark = new THREE.Color();
    this.time = 0;
    this.speed = 0.0006;
  }

  /** c: preset corrente dell'atmosfera; fogHDR: colore della nebbia già pre-invertito */
  update(dt, camera, c, fogHDR) {
    this.time += dt;
    const el = THREE.MathUtils.degToRad(c.elev), az = Math.atan2(c.dir.x, c.dir.z);
    this.sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    const m = this.mat;
    m.sunPosition.set(this.sunDir.x, this.sunDir.y, this.sunDir.z);
    m.turbidity = c.turb;
    m.rayleigh = c.ray;
    m.luminance = c.skyGain;
    m.mieDirectionalG = c.mieG ?? 0.8; // alone attorno al sole: più stretto col cielo limpido (modalità meteo)
    m.mieCoefficient = c.mie ?? 0.005;
    // nuvole: tinte ricavate dalla nebbia (stessa atmosfera) e dal sole
    const sunUp = Math.max(0, Math.sin(el + 0.05));
    this._lit.copy(fogHDR).multiplyScalar(1.15).lerp(c.sunC, 0.18 * sunUp);
    this._dark.copy(fogHDR).multiplyScalar(0.72);
    const u = this.cloudMat;
    u.setColor3('uFog', fogHDR);
    u.setFloat('uHaze', c.haze);
    u.setFloat('uBand', 0.06 + c.haze * 0.35 + c.density * 12);
    u.setFloat('uCover', c.cloud);
    this.speed += ((0.0006 + c.rain * 0.0012 + Math.max(0, (c.wind ?? 0.2) - 0.2) * 0.0025) - this.speed) * Math.min(1, dt);
    this.offset = (this.offset || 0) + dt * this.speed; // scorrimento integrato: niente salti quando cambia il vento
    u.setFloat('uTime', this.offset);
    u.setFloat('uSpeed', 1);
    u.setColor3('uLit', this._lit);
    u.setColor3('uDark', this._dark);
    u.setVector3('uSunDir', this._sun.set(this.sunDir.x, this.sunDir.y, this.sunDir.z));
    // disco del sole: sorge e tramonta con c.elev, più fioco nella foschia; colore della luce del sole, in HDR
    const vis = THREE.MathUtils.smoothstep(c.elev, -1.2, 0.8) * (1 - 0.75 * c.haze) * (c.sunBody ?? 1);
    this.sunMesh.setEnabled(vis > 0.01);
    if (vis > 0.01) {
      this.sunMesh.position.set(this.sunDir.x * 800, this.sunDir.y * 800, this.sunDir.z * 800);
      const warm = 1 - THREE.MathUtils.smoothstep(c.elev, 2, 20); // basso sull'orizzonte: più rosso e meno abbagliante
      const k = vis * (6 - 3.5 * warm);
      this.sunMat.emissiveColor.set((1 - 0.05 * warm) * k, (0.97 - 0.3 * warm) * k, (0.92 - 0.55 * warm) * k);
    }
  }
}
