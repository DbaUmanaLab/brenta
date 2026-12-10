// Erba instanziata attorno al giocatore: decine di migliaia di ciuffi (InstancedMesh) con vento
// e piegatura al passaggio calcolati nel vertex shader. Dove cresce lo decide una "maschera"
// ottenuta rendendo dall'alto il terreno di ogni riquadro: dove si vede prato, campo o bosco
// (e non strade, marciapiedi, piazze, acqua...) nasce l'erba. La distribuzione è Poisson-disk.
import * as THREE from 'three';
import { poissonDisk } from './poisson.js';

const TILE = 16, RES = 32, RADIUS = 38;
// altezza (m) e tinta per tipo di terreno
const KIND = {
  base: { h: 0.32, tint: 0 }, grass: { h: 0.38, tint: 0 }, park: { h: 0.26, tint: 0 }, cemetery: { h: 0.22, tint: 0.1 },
  forest: { h: 0.5, tint: 0.25 }, scrub: { h: 0.6, tint: 0.35 }, farmland: { h: 0.75, tint: 0.85 },
};

function bladeClump() {
  // quattro fili per ciuffo, ognuno: quad alla base + punta (3 triangoli)
  const pos = [], col = [], idx = [];
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI + Math.random() * 0.6, ca = Math.cos(a), sa = Math.sin(a);
    const ox = (Math.random() - 0.5) * 0.18, oz = (Math.random() - 0.5) * 0.18;
    const lean = (Math.random() - 0.5) * 0.3, w = 0.018 + Math.random() * 0.014, hh = 0.75 + Math.random() * 0.25;
    const base = pos.length / 3;
    const P = [[-w, 0], [w, 0], [-w * 0.6, 0.5 * hh], [w * 0.6, 0.5 * hh], [0, hh]];
    for (const [u, v] of P) {
      pos.push(ox + ca * u + sa * lean * v, v, oz - sa * u + ca * lean * v);
      col.push(v / hh, 0, 0); // r = altezza relativa (per gradiente e vento)
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('hgt', new THREE.Float32BufferAttribute(col.filter((_, i) => i % 3 === 0), 1));
  g.setIndex(idx);
  return g;
}

export class Grass {
  constructor(scene, renderer, world, hide = () => []) {
    this.scene = scene; this.renderer = renderer; this.world = world; this.hide = hide;
    this.geo = bladeClump();
    this.pattern = poissonDisk(TILE, TILE, 0.3, Math.random, true);
    // ordine casuale: i primi N punti sono un sottoinsieme uniforme (diradamento con la distanza)
    for (let i = this.pattern.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.pattern[i], this.pattern[j]] = [this.pattern[j], this.pattern[i]]; }
    this.uniforms = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPlayer: { value: new THREE.Vector3() }, uR: { value: RADIUS } };
    const mat = (this.mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uTime; uniform vec3 uCam; uniform vec3 uPlayer; uniform float uR;
          attribute float hgt; varying float vH;`)
        .replace('#include <project_vertex>', `
          vH = hgt;
          vec4 wp = instanceMatrix * vec4(transformed, 1.0);
          vec3 root = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float d = distance(root.xz, uCam.xz);
          float fade = smoothstep(uR, uR - 9.0, d);
          wp.y = root.y + (wp.y - root.y) * fade;
          float k = hgt * hgt;
          // vento: raffiche lente + tremolio
          float gust = sin(uTime * 0.9 + root.x * 0.05 + root.z * 0.04) * 0.5 + 0.5;
          wp.x += (sin(uTime * 2.1 + root.x * 0.7 + root.z * 0.3) * 0.08 + gust * 0.12) * k * fade;
          wp.z += cos(uTime * 1.7 + root.z * 0.6) * 0.05 * k * fade;
          // il giocatore schiaccia l'erba
          vec2 away = root.xz - uPlayer.xz; float pd = length(away);
          float push = smoothstep(0.9, 0.2, pd);
          wp.xz += normalize(away + 1e-4) * push * 0.35 * k;
          wp.y -= push * 0.5 * (wp.y - root.y);
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vH;')
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * mix(0.5, 1.15, vH), opacity );')
        // entrambe le facce del filo sono illuminate come il terreno (normale sempre verso l'alto)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
    };
    // maschera: camera ortografica dall'alto, appena sopra il suolo (sotto marciapiedi e muretti)
    this.maskCam = new THREE.OrthographicCamera(-TILE / 2, TILE / 2, TILE / 2, -TILE / 2, 0.01, 0.7);
    this.maskCam.rotation.x = -Math.PI / 2;
    this.target = new THREE.WebGLRenderTarget(RES, RES, { depthBuffer: true });
    this.pixels = new Uint8Array(RES * RES * 4);
    this.black = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.maskScene = new THREE.Scene();
    for (const { mesh, kind } of world.grassSources) {
      const K = KIND[kind];
      const m = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, K.h, K.tint), depthFunc: THREE.LessEqualDepth, depthWrite: false }));
      mesh.updateMatrixWorld();
      m.matrixAutoUpdate = false; m.matrix.copy(mesh.matrixWorld);
      this.maskScene.add(m);
    }
    this._cc = new THREE.Color();
    this.tiles = new Map();
    this.pool = [];
    this.colors = [new THREE.Color('#465a26'), new THREE.Color('#5a6a2e'), new THREE.Color('#77763a'), new THREE.Color('#948448')];
  }

  _mask(tx, tz, async = false) {
    const r = this.renderer, cam = this.maskCam;
    cam.position.set(tx + TILE / 2, 0.6, tz + TILE / 2);
    cam.updateMatrixWorld();
    const hidden = this.hide().filter((o) => o && o.visible);
    hidden.forEach((o) => (o.visible = false));
    const auto = r.shadowMap.autoUpdate, ac = r.autoClear, fog = this.scene.fog;
    r.shadowMap.autoUpdate = false;
    this.scene.overrideMaterial = this.black; this.scene.fog = null;
    r.getClearColor(this._cc); const ca = r.getClearAlpha();
    r.setRenderTarget(this.target);
    r.setClearColor(0x000000, 1); r.clear();
    r.render(this.scene, cam);
    r.autoClear = false;
    r.render(this.maskScene, cam);
    // lettura asincrona (PBO + fence): niente stallo della GPU durante il gioco
    const read = async ? r.readRenderTargetPixelsAsync(this.target, 0, 0, RES, RES, this.pixels) : (r.readRenderTargetPixels(this.target, 0, 0, RES, RES, this.pixels), null);
    r.setRenderTarget(null);
    r.setClearColor(this._cc, ca);
    r.autoClear = ac; r.shadowMap.autoUpdate = auto;
    this.scene.overrideMaterial = null; this.scene.fog = fog;
    hidden.forEach((o) => (o.visible = true));
    return read || this.pixels;
  }

  _build(key, tx, tz) {
    this.tiles.set(key, null); // in costruzione
    this.busy = true;
    const res = this._mask(tx, tz, true);
    const done = (px) => { this.busy = false; if (this.tiles.has(key)) this._fill(key, tx, tz, px); };
    if (res && res.then) res.then(() => done(this.pixels), () => { this.busy = false; this.tiles.delete(key); });
    else done(res);
  }

  _fill(key, tx, tz, px) {
    let mesh = this.pool.pop();
    if (!mesh) {
      mesh = new THREE.InstancedMesh(this.geo, this.mat, this.pattern.length);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.pattern.length * 3), 3);
      mesh.frustumCulled = true;
      mesh.receiveShadow = true;
      mesh.layers.set(1); // escluso dalla maschera e dai riflessi dell'acqua
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const col = this.world.collision;
    let n = 0, seed = (Math.imul(tx * 73856093, 1) ^ Math.imul(tz * 19349663, 1)) >>> 0;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (const [u, v] of this.pattern) {
      // nell'immagine la riga 0 è a sud (z massimo): la camera guarda in basso con "su" verso -z
      const ix = Math.min(RES - 1, Math.floor((u / TILE) * RES)), iy = Math.min(RES - 1, Math.floor((1 - v / TILE) * RES));
      const o = (iy * RES + ix) * 4;
      if (px[o] < 128) continue;
      const x = tx + u, z = tz + v;
      if (col.polyAt(x, z)) continue;
      const h = (px[o + 1] / 255) * (0.65 + rnd() * 0.7), tint = px[o + 2] / 255;
      q.setFromAxisAngle(up, rnd() * 6.283);
      const w = 0.8 + rnd() * 0.6;
      m4.compose(p.set(x, 0.03, z), q, s.set(w, h, w));
      mesh.setMatrixAt(n, m4);
      const t = Math.min(2.999, tint * 2 + rnd() * 1.1);
      c.copy(this.colors[Math.floor(t)]).lerp(this.colors[Math.ceil(t)], t % 1).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
      mesh.setColorAt(n, c);
      n++;
    }
    mesh.count = mesh.userData.n = n;
    mesh.userData.cx = tx + TILE / 2; mesh.userData.cz = tz + TILE / 2;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
    this.tiles.set(key, mesh);
  }

  update(dt, camera, playerPos) {
    this.uniforms.uTime.value += dt;
    this.uniforms.uCam.value.copy(camera.position);
    this.uniforms.uPlayer.value.copy(playerPos);
    const cx = camera.position.x, cz = camera.position.z, R = RADIUS + TILE;
    // rimuovi i riquadri lontani, dirada quelli a media distanza
    for (const [key, mesh] of this.tiles) {
      if (!mesh) continue;
      const d = Math.hypot(mesh.userData.cx - cx, mesh.userData.cz - cz);
      if (d > R + TILE) { this.scene.remove(mesh); this.pool.push(mesh); this.tiles.delete(key); continue; }
      const k = d < 18 ? 1 : d < 30 ? 0.55 : 0.3;
      mesh.count = Math.floor(mesh.userData.n * k);
    }
    // costruisci al massimo un riquadro mancante per frame, il più vicino
    let best = null, bd = Infinity;
    const t0x = Math.floor((cx - R) / TILE), t1x = Math.floor((cx + R) / TILE), t0z = Math.floor((cz - R) / TILE), t1z = Math.floor((cz + R) / TILE);
    for (let i = t0x; i <= t1x; i++) for (let j = t0z; j <= t1z; j++) {
      const key = i * TILE + ',' + j * TILE;
      if (this.tiles.has(key)) continue;
      const d = Math.hypot(i * TILE + TILE / 2 - cx, j * TILE + TILE / 2 - cz);
      if (d < R && d < bd) { bd = d; best = [key, i * TILE, j * TILE]; }
    }
    if (best && !this.busy) this._build(...best);
  }
}
