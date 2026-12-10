// Automobili: modello procedurale e guida dell'auto di Marco (solo di giorno).
import * as THREE from 'three';
import { Collision } from './collision.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SHARED = {};
function mats() {
  if (SHARED.glass) return SHARED;
  SHARED.glass = new THREE.MeshStandardMaterial({ color: '#1c2329', roughness: 0.1, metalness: 0.7 });
  SHARED.tyre = new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.9 });
  SHARED.rim = new THREE.MeshStandardMaterial({ color: '#9a9ea3', roughness: 0.35, metalness: 0.8 });
  SHARED.dark = new THREE.MeshStandardMaterial({ color: '#202224', roughness: 0.7 });
  SHARED.head = new THREE.MeshStandardMaterial({ color: '#f4f1e6', emissive: '#fff3d0', emissiveIntensity: 0 });
  SHARED.tail = new THREE.MeshStandardMaterial({ color: '#7a1010', emissive: '#ff2010', emissiveIntensity: 0 });
  SHARED.plate = new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: 0.6 });
  return SHARED;
}

// ---------- modelli del "Generic passenger car pack" (Comrade1280, CC-BY 4.0), convertiti da
// scripts/carpack.py: un nodo per auto (muso verso +z, a terra), ruote separate centrate sul mozzo.
// La vernice è tinta per auto: nell'alfa della texture della scocca c'è la maschera della vernice,
// il colore arriva da un attributo per vertice (così le auto parcheggiate si fondono in poche mesh).
const PACK = { types: null };
// frequenza dei modelli nelle strade di paese
const MIX = ['hatchback', 'hatchback', 'compact', 'compact', 'sedan', 'wagon', 'wagon', 'minivan', 'suv', 'hatchback', 'sedan', 'compact', 'coupe', 'offroad', 'pickup', 'sport'];
let mixI = 0;

function paintMaterial(src) {
  const m = src.clone();
  m.vertexColors = true;
  m.transparent = false;
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `float paintMask = 0.0;
#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  paintMask = sampledDiffuseColor.a;
  diffuseColor.rgb *= mix( sampledDiffuseColor.rgb, sampledDiffuseColor.rgb * vColor.rgb, paintMask );
#endif`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( 0.75, 0.32, paintMask );')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix( 0.05, 0.45, paintMask );');
  };
  m.customProgramCacheKey = () => 'carpaint';
  return m;
}

export async function loadCarPack(url = '/models/carpack.glb') {
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    const types = {};
    for (const node of gltf.scene.children) {
      const t = { body: [], wheels: [] };
      for (const ch of node.children) {
        if (ch.name.endsWith('_body')) {
          ch.traverse((o) => {
            if (!o.isMesh) return;
            const paint = o.material.name.startsWith('Body');
            if (paint) o.material = o.userData.pm || paintMaterial(o.material);
            t.body.push({ geo: o.geometry, mat: o.material, paint });
          });
        } else {
          const parts = [];
          ch.traverse((o) => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material }); });
          const bb = new THREE.Box3();
          for (const q of parts) { q.geo.computeBoundingBox(); bb.union(q.geo.boundingBox); }
          t.wheels.push({ pos: ch.position.clone(), parts, r: (bb.max.y - bb.min.y) / 2 });
        }
      }
      for (const b of t.body) if (b.mat.name.startsWith('Optics')) t.optics = b.mat;
      types[node.name] = t;
    }
    PACK.types = types;
  } catch (e) {
    console.warn('car pack non disponibile, uso le auto procedurali', e);
  }
  return !!PACK.types;
}

/** Auto dal pack: type tra compact, coupe, hatchback, minivan, offroad, pickup, sedan, sport, suv, wagon. */
function makePackCar(color, type) {
  const T = PACK.types[type] || PACK.types.hatchback;
  const g = new THREE.Group();
  const col = new THREE.Color(color);
  for (const b of T.body) {
    let geo = b.geo;
    if (b.paint) {
      geo = geo.clone();
      const n = geo.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    const m = new THREE.Mesh(geo, b.mat);
    m.castShadow = !b.mat.transparent; m.receiveShadow = true;
    g.add(m);
  }
  const wheels = [];
  for (const w of T.wheels) {
    const pivot = new THREE.Group(); pivot.position.copy(w.pos);
    const spin = new THREE.Group();
    for (const q of w.parts) { const m = new THREE.Mesh(q.geo, q.mat); m.castShadow = false; m.receiveShadow = true; spin.add(m); }
    pivot.add(spin); g.add(pivot);
    wheels.push({ pivot, spin, front: w.pos.z > 0, r: w.r });
  }
  g.userData.wheels = wheels;
  g.userData.optics = T.optics;
  g.userData.pack = true;
  return g;
}

// Utilitaria a cinque porte. Asse lungo = z locale, muso verso +z.
export function makeCarModel(color = '#3a4552', type) {
  if (PACK.types) return makePackCar(color, type || MIX[mixI++ % MIX.length]);
  const M = mats();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.55 });
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const L = 4.0, Wd = 1.74;
  // scocca inferiore e cofano
  add(new THREE.BoxGeometry(Wd, 0.62, L), paint, 0, 0.62, 0);
  const hood = add(new THREE.BoxGeometry(Wd - 0.06, 0.12, 1.1), paint, 0, 0.95, 1.35);
  hood.rotation.x = 0.08;
  // abitacolo rastremato
  const cab = new THREE.CylinderGeometry(0.62, 0.88, 0.62, 4, 1);
  cab.rotateY(Math.PI / 4); cab.scale(Wd / 1.24 * 0.84, 1, 2.35 / 1.24);
  add(cab, paint, 0, 1.24, -0.35);
  // vetri
  const ws = add(new THREE.PlaneGeometry(Wd * 0.78, 0.7), M.glass, 0, 1.22, 0.58); ws.rotation.x = -0.95;
  const rw = add(new THREE.PlaneGeometry(Wd * 0.74, 0.62), M.glass, 0, 1.22, -1.56); rw.rotation.x = Math.PI + 0.75;
  for (const s of [-1, 1]) {
    const sw = add(new THREE.PlaneGeometry(1.9, 0.42), M.glass, s * (Wd / 2 - 0.12), 1.25, -0.4);
    sw.rotation.y = s * Math.PI / 2; sw.rotation.x = 0; sw.rotateX(s * -0.2);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.18), M.dark, s * (Wd / 2 + 0.05), 1.0, 0.45); // specchietti
  }
  // paraurti, griglia, luci, targa
  add(new THREE.BoxGeometry(Wd + 0.04, 0.26, 0.2), M.dark, 0, 0.42, L / 2);
  add(new THREE.BoxGeometry(Wd + 0.04, 0.26, 0.2), M.dark, 0, 0.42, -L / 2);
  add(new THREE.BoxGeometry(0.8, 0.14, 0.04), M.dark, 0, 0.75, L / 2 + 0.01);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.34, 0.14, 0.05), M.head, s * 0.62, 0.8, L / 2 + 0.01);
    add(new THREE.BoxGeometry(0.3, 0.16, 0.05), M.tail, s * 0.66, 0.82, -L / 2 - 0.01);
  }
  add(new THREE.BoxGeometry(0.52, 0.11, 0.02), M.plate, 0, 0.45, -L / 2 - 0.11);
  add(new THREE.BoxGeometry(0.52, 0.11, 0.02), M.plate, 0, 0.45, L / 2 + 0.11);
  // ruote
  const wheels = [];
  const tyreG = new THREE.CylinderGeometry(0.31, 0.31, 0.2, 16); tyreG.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(0.19, 0.19, 0.21, 10); rimG.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1, 1.28], [1, 1.28], [-1, -1.28], [1, -1.28]]) {
    const pivot = new THREE.Group(); pivot.position.set(x * (Wd / 2 - 0.08), 0.31, z);
    const spin = new THREE.Group();
    const t = new THREE.Mesh(tyreG, M.tyre); t.castShadow = true;
    spin.add(t, new THREE.Mesh(rimG, M.rim));
    pivot.add(spin); g.add(pivot);
    wheels.push({ pivot, spin, front: z > 0 });
  }
  g.userData.wheels = wheels;
  g.userData.paint = paint;
  return g;
}

// Auto parcheggiate: invece di ~25 mesh ciascuna, alla fine vengono fuse per materiale in poche mesh
const STATIC = [];
export function addStaticCar(car) { STATIC.push(car); }
export function bakeStaticCars(scene) {
  if (!STATIC.length) return;
  const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55 });
  // fuse per materiale e per cella di 120 m, così le celle fuori campo vengono scartate
  const groups = new Map(), CELL = 120;
  for (const car of STATIC) {
    car.updateMatrixWorld(true);
    const cell = Math.floor(car.position.x / CELL) + ',' + Math.floor(car.position.z / CELL);
    car.traverse((o) => {
      if (!o.isMesh) return;
      const isPaint = !!car.userData.paint && o.material === car.userData.paint;
      const mat = isPaint ? paintMat : o.material;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      if (car.userData.pack) {
        // i modelli del pack hanno attributi diversi tra parti: tengo solo quelli comuni
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      }
      if (g.index) g = g.toNonIndexed();
      if (isPaint) {
        const c = o.material.color, n = g.attributes.position.count, arr = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      }
      const key = cell + '|' + mat.uuid;
      if (!groups.has(key)) groups.set(key, { mat, list: [], shadow: o.castShadow });
      groups.get(key).list.push(g);
    });
  }
  for (const { mat, list, shadow } of groups.values()) {
    const geo = mergeGeometries(list);
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    scene.add(m);
  }
  STATIC.length = 0;
}

const DRIVE_PHASES = ['d1', 'd2', 'd2_sera'];

export class Vehicle {
  constructor(scene, world, audio, car) {
    this.world = world; this.audio = audio; this.car = car;
    this.driving = false;
    this.speed = 0; this.steer = 0; this.heading = car.rotation.y;
    this.engine = null;
    this.bumpT = 0;
    // ottiche proprie (si accendono senza illuminare le auto parcheggiate dello stesso modello)
    const O = car.userData.optics;
    if (O) {
      const mine = O.clone();
      car.traverse((o) => { if (o.isMesh && o.material === O) o.material = mine; });
      car.userData.optics = mine;
    }
    // fari: un solo spot centrale (niente ombre per non pesare)
    this.lamp = new THREE.SpotLight('#fff2d8', 0, 55, 0.55, 0.5, 1.2);
    this.lamp.position.set(0, 0.85, 2.1);
    this.lamp.target.position.set(0, 0, 14);
    car.add(this.lamp, this.lamp.target);
  }

  canUse(phase) { return DRIVE_PHASES.includes(phase); }

  fwd() { return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading)); }

  enter(player) {
    this.driving = true;
    this.player = player;
    player.rig.root.visible = false;
    player.torchOn = false;
    player.crouch = false;
    player.camYaw = this.heading + Math.PI;
    this.speed = 0;
    this._engineOn(true);
    this.audio.click();
  }

  // scende sul lato del guidatore (sinistra), altrimenti a destra o dietro
  exit(force = false) {
    if (!this.driving) return true;
    if (!force && Math.abs(this.speed) > 2.5) return false;
    const p = this.player, c = this.car.position, f = this.fwd();
    const left = new THREE.Vector3(f.z, 0, -f.x);
    const col = this.world.collision;
    const spots = [left.clone().multiplyScalar(1.7), left.clone().multiplyScalar(-1.7), f.clone().multiplyScalar(-3.1), f.clone().multiplyScalar(3.1)];
    let spot = spots[0];
    for (const s of spots) {
      const x = c.x + s.x, z = c.z + s.z;
      if (!col.polyAt(x, z) && !this.world.riverPolys.some((q) => Collision.pointInPoly(x, z, q))) { spot = s; break; }
    }
    p.pos.set(c.x + spot.x, 0, c.z + spot.z);
    col.resolve(p.pos, 0.35);
    p.yaw = this.heading;
    p.rig.root.visible = true;
    this.driving = false;
    this.speed = 0;
    this._engineOn(false);
    this.lamp.intensity = 0;
    this._lights(false);
    this.audio.click();
    return true;
  }

  // torna davanti a casa (cambi di giornata)
  reset() {
    if (this.driving) this.exit(true);
    const h = this.world.carHome;
    this.car.position.copy(h.pos);
    this.heading = this.car.rotation.y = h.rot;
    this.speed = 0;
  }

  _lights(on) {
    const O = this.car.userData.optics;
    if (O) {
      // fari e stop: le ottiche del modello si illuminano con i loro colori
      if (!O.emissiveMap) { O.emissiveMap = O.map; O.emissive.set('#ffffff'); O.needsUpdate = true; }
      O.emissiveIntensity = on ? 1.6 : 0;
      return;
    }
    const M = mats();
    M.head.emissiveIntensity = on ? 2.2 : 0;
    M.tail.emissiveIntensity = on ? 1.6 : 0;
  }

  _engineOn(on) {
    const a = this.audio;
    if (!a.ctx) return;
    if (!this.engine) {
      const ctx = a.ctx;
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.value = 0;
      const g2 = ctx.createGain(); g2.gain.value = 0.35;
      o1.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(a.master);
      o1.start(); o2.start();
      this.engine = { o1, o2, f, g };
    }
    const t = a.ctx.currentTime;
    this.engine.g.gain.setTargetAtTime(on ? 0.07 : 0, t, on ? 0.15 : 0.3);
  }

  update(dt, input, env, frozen) {
    if (!this.driving) {
      // ruote ferme, nulla da fare
      return;
    }
    let thr = 0, st = 0, brake = false;
    if (!frozen) {
      if (input.down('KeyW')) thr += 1;
      if (input.down('KeyS')) thr -= 1;
      if (input.down('KeyA')) st += 1;
      if (input.down('KeyD')) st -= 1;
      brake = input.down('Space');
    }
    const boost = input.down('ShiftLeft') ? 1.35 : 1;
    const vmax = 15 * boost, vrev = -5;
    // accelerazione / freno / attrito
    if (thr > 0) this.speed += (this.speed < 0 ? 12 : 5.5 * boost) * dt;
    else if (thr < 0) this.speed -= (this.speed > 0 ? 12 : 4) * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 2.2 * dt);
    if (brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 16 * dt);
    this.speed = THREE.MathUtils.clamp(this.speed, vrev, vmax);
    // sterzo: meno angolo ad alta velocità
    const maxSteer = 0.55 / (1 + Math.abs(this.speed) * 0.06);
    this.steer += (st * maxSteer - this.steer) * Math.min(1, dt * 6);
    this.heading += (this.speed * Math.tan(this.steer) / 2.56) * dt;

    // movimento con collisioni: tre cerchi lungo l'asse dell'auto
    const steps = Math.max(1, Math.ceil(Math.abs(this.speed) * dt / 0.35));
    const c = this.car.position;
    const col = this.world.collision;
    let hit = 0;
    for (let s = 0; s < steps; s++) {
      const f = this.fwd();
      const prev = c.clone();
      c.addScaledVector(f, (this.speed * dt) / steps);
      for (let it = 0; it < 2; it++) {
        let dx = 0, dz = 0, n = 0;
        for (const off of [1.35, 0, -1.35]) {
          const p = new THREE.Vector3(c.x + f.x * off, 0, c.z + f.z * off);
          const q = p.clone();
          col.resolve(q, 0.92);
          const mx = q.x - p.x, mz = q.z - p.z;
          if (mx * mx + mz * mz > 1e-8) { dx += mx; dz += mz; n++; }
        }
        if (!n) break;
        c.x += dx / n; c.z += dz / n;
        hit = Math.max(hit, Math.hypot(dx, dz) / n);
      }
      // niente guado nel fiume
      if (this.world.riverPolys.some((q) => Collision.pointInPoly(c.x + this.fwd().x * 1.6 * Math.sign(this.speed || 1), c.z + this.fwd().z * 1.6 * Math.sign(this.speed || 1), q))) {
        c.copy(prev); hit = 1;
      }
    }
    if (hit > 0.02) {
      if (Math.abs(this.speed) > 6 && this.bumpT <= 0) { this.audio.hit(); this.bumpT = 0.6; }
      this.speed *= hit > 0.25 ? 0.2 : 0.9;
    }
    this.bumpT -= dt;
    const B = this.world.map.bounds;
    c.x = THREE.MathUtils.clamp(c.x, B.minX + 8, B.maxX - 8);
    c.z = THREE.MathUtils.clamp(c.z, -B.maxY + 8, -B.minY - 8);
    this.car.rotation.y = this.heading;
    // beccheggio leggero in accelerazione
    this.car.rotation.x = THREE.MathUtils.lerp(this.car.rotation.x, -thr * 0.015, dt * 4);

    // ruote
    for (const w of this.car.userData.wheels) {
      w.spin.rotation.x += (this.speed / (w.r || 0.31)) * dt;
      if (w.front) w.pivot.rotation.y = this.steer;
    }
    // luci: fari accesi quando fa buio
    const dark = env.cur.hemi < 1.4 || env.cur.lamps > 0.5;
    this.lamp.intensity = dark ? 60 : 0;
    this._lights(dark || brake);
    // motore
    if (this.engine && this.audio.ctx) {
      const rpm = 1 + Math.abs(this.speed) / 4 % 1.6 + Math.abs(thr) * 0.3;
      const t = this.audio.ctx.currentTime;
      this.engine.o1.frequency.setTargetAtTime(38 * rpm + Math.abs(this.speed) * 2.2, t, 0.08);
      this.engine.o2.frequency.setTargetAtTime(19 * rpm + Math.abs(this.speed) * 1.1, t, 0.08);
      this.engine.f.frequency.setTargetAtTime(300 + Math.abs(thr) * 500 + Math.abs(this.speed) * 25, t, 0.1);
    }

    // il giocatore viaggia con l'auto
    const p = this.player;
    p.pos.set(c.x, 0, c.z);
    p.yaw = this.heading;
    p.speed = 0;
    p.noise = 20;
    p.stamina = Math.min(100, p.stamina + dt * 12);
  }

  kmh() { return Math.round(Math.abs(this.speed) * 3.6); }
}
