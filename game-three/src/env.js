// Atmosfera: preset di luce/nebbia con transizioni morbide.
import * as THREE from 'three';
import { invACES } from './sky.js';

export const PRESETS = {
  // Giorno 1, tardo pomeriggio d'autunno
  tramonto: { fog: '#8d7f78', density: 0.0042, sky: '#e0a77a', ground: '#3a3026', hemi: 1.98, sun: '#ffb27a', sunI: 2.88, sunDir: [-0.8, 0.25, 0.3], lamps: 0.6, exposure: 1.0, moon: 0, elev: 5, turb: 9, ray: 2.2, cloud: 0.45, haze: 0.2, skyGain: 0.9, rain: 0, ash: 0, rays: 0.9 },
  sera: { fog: '#2a2c36', density: 0.006, sky: '#4a5070', ground: '#141210', hemi: 0.99, sun: '#6c7aa8', sunI: 0.45, sunDir: [-0.6, 0.5, 0.2], lamps: 1, exposure: 1.0, moon: 0.6, elev: -5, turb: 6, ray: 2.5, cloud: 0.55, haze: 0.5, skyGain: 1.6, rain: 0.25, ash: 0, rays: 0 },
  // Giorno 2, mattina coperta
  mattina: { fog: '#aab1b5', density: 0.0035, sky: '#c9d0d4', ground: '#4a4a40', hemi: 2.75, sun: '#e9ecef', sunI: 2.16, sunDir: [0.3, 0.8, 0.4], lamps: 0, exposure: 1.0, moon: 0, elev: 30, turb: 10, ray: 0.6, cloud: 0.85, haze: 0.55, skyGain: 0.7, rain: 0, ash: 0, rays: 0.2 },
  nebbia_sale: { fog: '#7c8286', density: 0.014, sky: '#8a9095', ground: '#2f2f2a', hemi: 1.76, sun: '#c0c4c8', sunI: 0.9, sunDir: [-0.5, 0.4, 0.3], lamps: 0.8, exposure: 1.0, moon: 0, elev: 20, turb: 10, ray: 0.5, cloud: 0.9, haze: 0.85, skyGain: 0.6, rain: 0, ash: 0, rays: 0.5 },
  // Notte del giorno 2
  notte: { fog: '#12161e', density: 0.018, sky: '#2c3650', ground: '#07080a', hemi: 0.95, sun: '#7d8cb6', sunI: 0.7, sunDir: [0.4, 0.7, -0.3], lamps: 1, exposure: 1.1, moon: 1, elev: -18, turb: 2, ray: 1, cloud: 0.6, haze: 0.75, skyGain: 1, rain: 0.55, ash: 0, rays: 0.6 },
  // Atto II: incubo nella nebbia
  incubo: { fog: '#1c2024', density: 0.03, sky: '#3a4450', ground: '#0a0b0c', hemi: 1.1, sun: '#4c5a6e', sunI: 0.22, sunDir: [0.4, 0.7, -0.3], lamps: 0.35, exposure: 1.15, moon: 0.4, elev: -18, turb: 2, ray: 1, cloud: 0.8, haze: 0.92, skyGain: 1, rain: 0.8, ash: 0, rays: 0.45 },
  // Atto III: eclissi
  eclissi: { fog: '#220c0a', density: 0.026, sky: '#5a1c14', ground: '#0a0404', hemi: 0.84, sun: '#a03020', sunI: 0.54, sunDir: [0.2, 0.6, -0.5], lamps: 0, exposure: 1.2, moon: 1, moonRed: true, elev: -3, turb: 20, ray: 4, cloud: 0.5, haze: 0.8, skyGain: 1, rain: 0, ash: 0.8, rays: 0.7 },
  alba: { fog: '#c9b8a8', density: 0.004, sky: '#f0d0b0', ground: '#4a4038', hemi: 2.42, sun: '#ffd0a0', sunI: 2.52, sunDir: [0.8, 0.2, 0.2], lamps: 0, exposure: 1.0, moon: 0, elev: 4, turb: 6, ray: 2, cloud: 0.35, haze: 0.2, skyGain: 1, rain: 0, ash: 0, rays: 0.6 },
};

export class Env {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    scene.fog = new THREE.FogExp2('#000', 0.01);
    scene.background = null; // il cielo è disegnato da SkySystem
    this.fogHDR = new THREE.Color();
    this.hemi = new THREE.HemisphereLight('#fff', '#000', 1);
    this.sun = new THREE.DirectionalLight('#fff', 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 400;
    this.sun.shadow.bias = -0.0006;
    scene.add(this.hemi, this.sun, this.sun.target);
    // Luna
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(18, 24, 16), new THREE.MeshBasicMaterial({ color: '#dfe6f0', fog: false, transparent: true }));
    scene.add(this.moon);
    this.cur = this._clone(PRESETS.tramonto);
    this.from = null; this.to = null; this.t = 1; this.dur = 1;
    this.extraFog = 0; // per effetti locali (blocco nord, greto)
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
    const c = this.cur;
    // la nebbia viene miscelata in HDR prima del tone mapping: pre-inverto la curva ACES
    invACES(c.fogC, c.exposure, this.fogHDR);
    this.scene.fog.color.copy(this.fogHDR);
    this.scene.fog.density = c.density + this.extraFog;
    this.hemi.color.copy(c.skyC); this.hemi.groundColor.copy(c.groundC); this.hemi.intensity = c.hemi;
    this.sun.color.copy(c.sunC); this.sun.intensity = c.sunI;
    this.renderer.toneMappingExposure = c.exposure;
    if (playerPos) {
      this.sun.position.copy(playerPos).addScaledVector(c.dir, 150);
      this.sun.target.position.copy(playerPos);
      this.moon.position.copy(playerPos).add(new THREE.Vector3(-300, 260, -420));
    }
    this.moon.material.opacity = c.moon * 0.9;
    this.moon.visible = c.moon > 0.02;
    this.moon.material.color.set(c.moonRed ? '#b0301c' : '#dfe6f0');
  }

  get lampLevel() { return this.cur.lamps; }
}
