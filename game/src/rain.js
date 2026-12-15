// Precipitazioni attorno alla telecamera, calcolate sulla GPU (GPUParticleSystem di Babylon):
// pioggia a strisce (particelle "stretched" allineate alla velocità) e cenere dell'eclissi
// (fiocchi lenti mossi da un campo di rumore). Gli emettitori sono volumi che seguono la telecamera:
// le particelle nascono in tutto il volume, quindi la densità attorno al giocatore resta uniforme.
import * as THREE from 'three';
import {
  GPUParticleSystem, ParticleSystem, DynamicTexture, Vector3, Color4, NoiseProceduralTexture, BoxParticleEmitter,
} from '@babylonjs/core';
import { E } from './engine.js';

function dropTexture(kind) {
  const t = new DynamicTexture('precip-' + kind, { width: 32, height: kind === 'rain' ? 128 : 32 }, E.scene, true);
  const g = t.getContext(), w = 32, h = kind === 'rain' ? 128 : 32;
  g.clearRect(0, 0, w, h);
  const grd = kind === 'rain' ? g.createLinearGradient(0, 0, 0, h) : g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  if (kind === 'rain') {
    // striscia su tutta la larghezza (sfumata ai lati): la goccia è sottile già per la sua scala
    grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.7, 'rgba(255,255,255,0.9)'); grd.addColorStop(1, 'rgba(255,255,255,0.3)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const side = g.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.35, 'rgba(0,0,0,1)'); side.addColorStop(0.65, 'rgba(0,0,0,1)'); side.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = side; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }
  else { grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, w, h); }
  t.update(true, false);
  t.hasAlpha = true;
  return t;
}

function makeSystem(name, capacity, o) {
  const sc = E.scene;
  const ps = GPUParticleSystem.IsSupported ? new GPUParticleSystem(name, { capacity, emitRateControl: true }, sc) : new ParticleSystem(name, Math.min(capacity, 4000), sc);
  ps.particleTexture = dropTexture(o.kind);
  ps.emitter = new Vector3();
  const em = new BoxParticleEmitter();
  em.minEmitBox = new Vector3(-o.box[0], -o.box[1], -o.box[2]);
  em.maxEmitBox = new Vector3(o.box[0], o.box[1], o.box[2]);
  em.direction1 = new Vector3(...o.vel[0]); em.direction2 = new Vector3(...o.vel[1]);
  ps.particleEmitterType = em;
  ps.minEmitPower = 1; ps.maxEmitPower = 1;
  ps.minLifeTime = o.life[0]; ps.maxLifeTime = o.life[1];
  ps.minSize = o.size[0]; ps.maxSize = o.size[1];
  if (o.scaleY) { ps.minScaleY = o.scaleY[0]; ps.maxScaleY = o.scaleY[1]; ps.minScaleX = o.scaleX[0]; ps.maxScaleX = o.scaleX[1]; }
  ps.billboardMode = o.stretched ? ParticleSystem.BILLBOARDMODE_STRETCHED : ParticleSystem.BILLBOARDMODE_ALL;
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  ps.gravity = new Vector3(0, 0, 0);
  ps.emitRate = 0;
  ps.updateSpeed = 1 / 60;
  ps.layerMask = E.MAIN_LAYER;
  // dissolvenza in entrata e in uscita: niente particelle che compaiono o spariscono di colpo
  ps.addColorGradient(0, new Color4(1, 1, 1, 0));
  ps.addColorGradient(0.15, new Color4(1, 1, 1, 1));
  ps.addColorGradient(0.85, new Color4(1, 1, 1, 1));
  ps.addColorGradient(1, new Color4(1, 1, 1, 0));
  ps.preWarmCycles = 0;
  ps.textureMask = new Color4(1, 1, 1, 1);
  ps.start();
  return ps;
}

export class Precipitation {
  constructor() {
    // pioggia: cade a 16 m/s con un po' di vento, vita breve, nasce in un volume di 60×30×60 m
    this.rain = makeSystem('rain', 14000, {
      kind: 'rain', box: [30, 15, 30], vel: [[1.0, -16, 0.4], [1.4, -17.5, 0.8]], life: [0.9, 1.3],
      size: [1, 1], scaleX: [0.008, 0.012], scaleY: [0.45, 0.75], stretched: true,
    });
    this.rainMax = 11000 / 1.1; // particelle al secondo a intensità piena
    // cenere: fiocchi lenti che vorticano nel campo di rumore
    this.ash = makeSystem('ash', 3000, {
      kind: 'ash', box: [28, 14, 28], vel: [[0.2, -1.1, 0.0], [0.6, -0.7, 0.4]], life: [6, 9],
      size: [0.04, 0.12],
    });
    const noise = new NoiseProceduralTexture('ashNoise', 128, E.scene);
    noise.animationSpeedFactor = 2; noise.persistence = 1.4; noise.brightness = 0.5; noise.octaves = 3;
    this.ash.noiseTexture = noise;
    this.ash.noiseStrength = new Vector3(1.6, 0.6, 1.6);
    this.ashMax = 2500 / 7.5;
    // neve: fiocchi più grandi e lenti, che ondeggiano nello stesso campo di rumore della cenere
    this.snow = makeSystem('snow', 9000, {
      kind: 'ash', box: [26, 14, 26], vel: [[-0.3, -1.3, -0.3], [0.3, -0.8, 0.3]], life: [9, 13],
      size: [0.05, 0.11],
    });
    this.snow.noiseTexture = noise;
    this.snow.noiseStrength = new Vector3(1.1, 0.3, 1.1);
    this.snowMax = 8000 / 11;
    this.level = 0; this.ashLevel = 0; this.snowLevel = 0;
    this._c = new THREE.Color(); this._mix = new THREE.Color('#c8d0d8');
  }

  /** rain, ash: intensità 0..1; fogColor: colore della nebbia (per intonare le gocce) */
  update(dt, camera, rain, ash, fogColor, snow = 0, wind = 0.2) {
    this.level += (rain - this.level) * Math.min(1, dt * 0.8);
    this.ashLevel += (ash - this.ashLevel) * Math.min(1, dt * 0.8);
    const p = camera.position;
    this.rain.emitter.set(p.x - Math.max(0, (this._wind ?? 0.2) - 0.2) * 4, p.y + 4, p.z); // controvento
    this.ash.emitter.set(p.x, p.y + 2, p.z);
    this.rain.emitRate = this.level > 0.01 ? this.rainMax * this.level : 0;
    this.ash.emitRate = this.ashLevel > 0.01 ? this.ashMax * this.ashLevel : 0;
    const c = this._c.copy(fogColor).lerp(this._mix, 0.55);
    // il gradiente dà solo la dissolvenza: tinta e opacità passano dalla maschera della texture
    this.rain.textureMask.set(c.r, c.g, c.b, 0.5);
    this.ash.textureMask.set(0.36, 0.32, 0.3, 0.8);
    this.snowLevel += (snow - this.snowLevel) * Math.min(1, dt * 0.8);
    this.snow.emitter.set(p.x - wind * 8, p.y + 2, p.z - wind * 3);
    this.snow.emitRate = this.snowLevel > 0.01 ? this.snowMax * this.snowLevel : 0;
    this.snow.textureMask.set(0.95, 0.96, 0.98, 0.9);
    // vento: inclina pioggia e neve (verso est-sud-est); il volume risale controvento perché arrivino sul giocatore
    if (wind !== this._wind) {
      this._wind = wind;
      const w = Math.max(0.4, 1.0 + (wind - 0.2) * 6), re = this.rain.particleEmitterType, se = this.snow.particleEmitterType;
      re.direction1.set(w, -16, 0.4); re.direction2.set(w + 0.4, -17.5, 0.8);
      se.direction1.set(wind * 2.4 - 0.3, -1.3, wind * 0.8 - 0.3); se.direction2.set(wind * 2.4 + 0.3, -0.8, wind * 0.8 + 0.3);
    }
  }
}
