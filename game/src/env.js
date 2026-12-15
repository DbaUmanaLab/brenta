// Atmosfera: preset di luce/nebbia con transizioni morbide.
// Luci, nebbia ed esposizione sono di Babylon; i preset e le interpolazioni usano la matematica di three.
import * as THREE from 'three';
import { HemisphericLight, DirectionalLight, ShadowGenerator, Vector3, Color3, MeshBuilder, Scene, Frustum, Matrix } from '@babylonjs/core';
import { E, pbr, addShadowGenerator } from './engine.js';
import { invACES } from './sky.js';

export const PRESETS = {
  // Giorno 1, tardo pomeriggio d'autunno
  tramonto: { fog: '#8d7f78', density: 0.0042, sky: '#cfa6a2', ground: '#3a3026', hemi: 1.98, sun: '#ffaa8c', sunI: 2.88, sunDir: [-0.8, 0.25, 0.3], lamps: 0.6, exposure: 1.0, moon: 0, elev: 5, turb: 9, ray: 2.2, cloud: 0.45, haze: 0.2, skyGain: 0.9, rain: 0, ash: 0, rays: 0.9 },
  sera: { fog: '#16171d', density: 0.008, sky: '#262a3c', ground: '#0a0908', hemi: 0.42, sun: '#56638a', sunI: 0.2, sunDir: [-0.6, 0.5, 0.2], lamps: 1, exposure: 0.85, moon: 0.4, elev: -5, turb: 6, ray: 2.5, cloud: 0.7, haze: 0.6, skyGain: 0.7, rain: 0.25, ash: 0, rays: 0 },
  // Giorno 2, mattina coperta
  mattina: { fog: '#aab1b5', density: 0.0035, sky: '#c9d0d4', ground: '#4a4a40', hemi: 2.75, sun: '#e9ecef', sunI: 2.16, sunDir: [0.3, 0.8, 0.4], lamps: 0, exposure: 1.0, moon: 0, elev: 30, turb: 10, ray: 0.6, cloud: 0.85, haze: 0.55, skyGain: 0.7, rain: 0, ash: 0, rays: 0.2 },
  nebbia_sale: { fog: '#7c8286', density: 0.014, sky: '#8a9095', ground: '#2f2f2a', hemi: 1.76, sun: '#c0c4c8', sunI: 0.9, sunDir: [-0.5, 0.4, 0.3], lamps: 0.8, exposure: 1.0, moon: 0, elev: 20, turb: 10, ray: 0.5, cloud: 0.9, haze: 0.85, skyGain: 0.6, rain: 0, ash: 0, rays: 0.5 },
  // Notte del giorno 2
  notte: { fog: '#07090d', density: 0.022, sky: '#141a28', ground: '#030304', hemi: 0.3, sun: '#5a6890', sunI: 0.18, sunDir: [0.4, 0.7, -0.3], lamps: 1, exposure: 0.8, moon: 0.6, elev: -18, turb: 2, ray: 1, cloud: 0.8, haze: 0.8, skyGain: 0.5, rain: 0.55, ash: 0, rays: 0.4 },
  // Atto II: incubo nella nebbia
  incubo: { fog: '#0e1012', density: 0.032, sky: '#1c2228', ground: '#050506', hemi: 0.45, sun: '#3c4858', sunI: 0.1, sunDir: [0.4, 0.7, -0.3], lamps: 0.35, exposure: 0.9, moon: 0.25, elev: -18, turb: 2, ray: 1, cloud: 0.9, haze: 0.94, skyGain: 0.6, rain: 0.8, ash: 0, rays: 0.3 },
  // Atto III: eclissi
  eclissi: { fog: '#160706', density: 0.028, sky: '#3a120c', ground: '#050202', hemi: 0.45, sun: '#8a2618', sunI: 0.3, sunDir: [0.2, 0.6, -0.5], lamps: 0, exposure: 0.95, moon: 1, moonRed: true, elev: -3, turb: 20, ray: 4, cloud: 0.5, haze: 0.8, skyGain: 0.75, rain: 0, ash: 0.8, rays: 0.5 },
  alba: { fog: '#c9b8a8', density: 0.004, sky: '#f0d0b0', ground: '#4a4038', hemi: 2.42, sun: '#ffd0a0', sunI: 2.52, sunDir: [0.8, 0.2, 0.2], lamps: 0, exposure: 1.0, moon: 0, elev: 4, turb: 6, ray: 2, cloud: 0.35, haze: 0.2, skyGain: 1, rain: 0, ash: 0, rays: 0.6 },
  // intro cinematica (intro.js): notte limpida, alba proprio dietro al campanile (visto da via Roma), mattino sereno
  intro_notte: { fog: '#0a0d15', density: 0.007, sky: '#18203a', ground: '#040405', hemi: 0.34, sun: '#4a5a88', sunI: 0.12, sunDir: [0.957, 0.12, 0.291], lamps: 1, exposure: 0.85, moon: 0.5, elev: -9, turb: 3, ray: 1.2, cloud: 0.35, haze: 0.45, skyGain: 0.6, rain: 0, ash: 0, rays: 0 },
  intro_aurora: { fog: '#3a3444', density: 0.006, sky: '#5a4a6a', ground: '#14100e', hemi: 0.8, sun: '#ff8a5a', sunI: 0.6, sunDir: [0.957, 0.12, 0.291], lamps: 0.8, exposure: 0.9, moon: 0.2, elev: -3, turb: 4, ray: 2, cloud: 0.4, haze: 0.3, skyGain: 0.85, rain: 0, ash: 0, rays: 0.3 },
  intro_alba: { fog: '#c9a68e', density: 0.0045, sky: '#eab48e', ground: '#3e342c', hemi: 1.6, sun: '#ffae6a', sunI: 2.5, sunDir: [0.957, 0.12, 0.291], lamps: 0.35, exposure: 1.0, moon: 0, elev: 4.5, turb: 6, ray: 2.4, cloud: 0.4, haze: 0.18, skyGain: 1, rain: 0, ash: 0, rays: 1 },
  intro_giorno: { fog: '#b9bec2', density: 0.0052, sky: '#ccd6dc', ground: '#4a463c', hemi: 2.6, sun: '#fff0d8', sunI: 2.4, sunDir: [0.85, 0.45, 0.3], lamps: 0, exposure: 1.0, moon: 0, elev: 18, turb: 8, ray: 1, cloud: 0.5, haze: 0.3, skyGain: 0.85, rain: 0, ash: 0, rays: 0.45 },
};

export class Env {
  constructor() {
    const scene = E.scene;
    scene.fogMode = Scene.FOGMODE_EXP2;
    scene.fogColor = new Color3();
    this.fogHDR = new THREE.Color();
    this.hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
    this.hemi.renderPriority = 10;
    this.hemi.specular = new Color3(0, 0, 0);
    this.sun = new DirectionalLight('sun', new Vector3(0, -1, 0), scene);
    this.sun.renderPriority = 10;
    this.sun.position = new Vector3(0, 150, 0);
    // ombre del sole: una mappa 2048 su un riquadro di 140 m che segue il giocatore (come nella versione three)
    this.sun.autoUpdateExtends = false;
    this.sun.autoCalcShadowZBounds = false;
    this.sun.shadowFrustumSize = 140;
    this.sun.shadowMinZ = 1; this.sun.shadowMaxZ = 400;
    const sg = (this.shadow = new ShadowGenerator(2048, this.sun));
    sg.usePercentageCloserFiltering = true;
    sg.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
    sg.bias = 0.0012; sg.normalBias = 0.02;
    // si disegnano solo i caster dentro il volume dell'ombra (le render target non scartano da sole)
    const planes = Frustum.GetPlanes(Matrix.Identity()), list = [];
    sg.getShadowMap().getCustomRenderList = (layer, all, n) => {
      Frustum.GetPlanesToRef(sg.getTransformMatrix(), planes);
      list.length = 0;
      for (let i = 0; i < n; i++) { const mesh = all[i]; if (mesh.isEnabled() && mesh.isInFrustum(planes)) list.push(mesh); }
      return list;
    };
    addShadowGenerator(sg);
    // Luna: disco luminoso senza nebbia
    const moonMat = pbr('moon', { babylonGeometry: true });
    moonMat.unlit = true; moonMat.fogEnabled = false;
    moonMat.transparencyMode = 2; moonMat.disableDepthWrite = true;
    this.moon = MeshBuilder.CreateSphere('moon', { diameter: 36, segments: 16 }, scene);
    this.moon.material = moonMat; this.moon.applyFog = false; this.moon.isPickable = false;
    this.moon.infiniteDistance = false;
    this.moon.layerMask = E.MAIN_LAYER;
    this.moonMat = moonMat;
    this.cur = this._clone(PRESETS.tramonto);
    this.from = null; this.to = null; this.t = 1; this.dur = 1;
    this.extraFog = 0; // per effetti locali (blocco nord, greto)
    this.override = null; // funzione (dt) => stato, impostata dalla modalità debug del meteo
    this.apply();
  }

  _clone(p) {
    return { ...p, fogC: new THREE.Color(p.fog), skyC: new THREE.Color(p.sky), groundC: new THREE.Color(p.ground), sunC: new THREE.Color(p.sun), dir: new THREE.Vector3(...p.sunDir).normalize() };
  }

  set(name, seconds = 0) {
    const p = this._clone(PRESETS[name]);
    this.name = name;
    if (seconds <= 0) { this.cur = p; this.t = 1; this.apply(); return; }
    this.from = this._clone({ ...this.cur, fog: '#' + this.cur.fogC.getHexString(), sky: '#' + this.cur.skyC.getHexString(), ground: '#' + this.cur.groundC.getHexString(), sun: '#' + this.cur.sunC.getHexString(), sunDir: this.cur.dir.toArray() });
    this.to = p; this.t = 0; this.dur = seconds;
  }

  update(dt, playerPos) {
    if (this.override) { // modalità debug del meteo (weather.js): lo stato arriva già pronto a ogni fotogramma
      this.cur = this.override(dt);
      this.t = 1; this.to = null;
      this.apply(playerPos);
      return;
    }
    if (this.t < 1 && this.to) {
      this.t = Math.min(1, this.t + dt / this.dur);
      const k = this.t * this.t * (3 - 2 * this.t);
      const a = this.from, b = this.to, c = this.cur;
      c.fogC = a.fogC.clone().lerp(b.fogC, k); c.skyC = a.skyC.clone().lerp(b.skyC, k);
      c.groundC = a.groundC.clone().lerp(b.groundC, k); c.sunC = a.sunC.clone().lerp(b.sunC, k);
      c.dir = a.dir.clone().lerp(b.dir, k).normalize();
      for (const key of ['density', 'hemi', 'sunI', 'lamps', 'exposure', 'moon', 'elev', 'turb', 'ray', 'cloud', 'haze', 'skyGain', 'rain', 'ash', 'rays']) c[key] = a[key] + (b[key] - a[key]) * k;
      c.moonRed = b.moonRed;
    }
    this.apply(playerPos);
  }

  apply(playerPos) {
    const c = this.cur, scene = E.scene;
    // la nebbia viene miscelata in HDR prima del tone mapping: pre-inverto la curva ACES
    invACES(c.fogC, c.exposure, this.fogHDR);
    // i materiali PBR linearizzano fogColor prima di usarlo: lo passo già in gamma perché arrivi lineare come in three
    scene.fogColor.set(this.fogHDR.r, this.fogHDR.g, this.fogHDR.b).toGammaSpaceToRef(scene.fogColor, scene.getEngine().useExactSrgbConversions);
    scene.fogDensity = c.density + this.extraFog;
    // la luce emisferica di Babylon non divide per π come quella di three
    this.hemi.diffuse.set(c.skyC.r, c.skyC.g, c.skyC.b);
    this.hemi.groundColor.set(c.groundC.r, c.groundC.g, c.groundC.b);
    this.hemi.intensity = c.hemi / Math.PI;
    this.sun.diffuse.set(c.sunC.r, c.sunC.g, c.sunC.b);
    this.sun.specular.copyFrom(this.sun.diffuse);
    this.sun.intensity = c.sunI;
    this.sun.direction.set(-c.dir.x, -c.dir.y, -c.dir.z);
    // la curva ACES di Babylon non include il fattore 1/0.6 di quella di three
    // sulla configurazione della sola post-process di tone mapping (vedi post.js): quella della scena la osservano tutti i materiali
    (E.toneIPC || scene.imageProcessingConfiguration).exposure = c.exposure / 0.6;
    if (playerPos) {
      this.sun.position.set(playerPos.x + c.dir.x * 150, playerPos.y + c.dir.y * 150, playerPos.z + c.dir.z * 150);
      this.moon.position.set(playerPos.x - 300, playerPos.y + 260, playerPos.z - 420);
    }
    this.moonMat.alpha = c.moon * 0.9;
    this.moon.setEnabled(c.moon > 0.02);
    this.moonMat.albedoColor.copyFrom(Color3.FromHexString(c.moonRed ? '#b0301c' : '#dfe6f0').toLinearSpace());
  }

  get moonVisible() { return this.cur.moon > 0.02; }
  get lampLevel() { return this.cur.lamps; }
}
