// Erba attorno al giocatore: decine di migliaia di ciuffi disegnati come thin instances di Babylon, con vento
// e piegatura al passaggio calcolati nel vertex shader (plugin del materiale PBR). Dove cresce lo decide una
// "maschera" ottenuta rendendo dall'alto il terreno di ogni riquadro (RenderTargetTexture con camera
// ortografica): dove si vede prato, campo o bosco (e non strade, marciapiedi, piazze, acqua...) nasce l'erba.
// La distribuzione è Poisson-disk.
import * as THREE from 'three';
import {
  Mesh, VertexData, RenderTargetTexture, StandardMaterial, Color3, Color4, Camera, Constants, Matrix, Vector3,
} from '@babylonjs/core';
import { E, pbr, Hook, LookCamera } from './engine.js';
import { poissonDisk } from './poisson.js';
import { prof } from './profiler.js';

const TILE = 16, RES = 32, RADIUS = 38;
// altezza (m) e tinta per tipo di terreno
const KIND = {
  base: { h: 0.32, tint: 0 }, grass: { h: 0.38, tint: 0 }, park: { h: 0.26, tint: 0 }, cemetery: { h: 0.22, tint: 0.1 },
  forest: { h: 0.5, tint: 0.25 }, wood: { h: 0.3, tint: 0.12 }, scrub: { h: 0.6, tint: 0.35 }, farmland: { h: 0.75, tint: 0.85 },
  wheat: { h: 1, tint: 1 }, // tinta piena = spighe dorate (vedi _fill)
};

function bladeClump() {
  // quattro fili per ciuffo, ognuno: quad alla base + punta (3 triangoli). y locale = altezza relativa 0..1
  const pos = [], idx = [], nor = [];
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI + Math.random() * 0.6, ca = Math.cos(a), sa = Math.sin(a);
    const ox = (Math.random() - 0.5) * 0.18, oz = (Math.random() - 0.5) * 0.18;
    const lean = (Math.random() - 0.5) * 0.3, w = 0.018 + Math.random() * 0.014, hh = 0.75 + Math.random() * 0.25;
    const base = pos.length / 3;
    const P = [[-w, 0], [w, 0], [-w * 0.6, 0.5 * hh], [w * 0.6, 0.5 * hh], [0, hh]];
    for (const [u, v] of P) { pos.push(ox + ca * u + sa * lean * v, v, oz - sa * u + ca * lean * v); nor.push(0, 1, 0); }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const m = new Mesh('grassClump', E.scene);
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nor;
  vd.applyToMesh(m);
  return m;
}

// camera ortografica che guarda in basso, appena sopra il suolo, con "su" verso nord (-z)
class MaskCamera extends LookCamera {
  constructor(scene) { super('grassMaskCam', scene); this.up.set(0, 0, -1); }
  place(x, z) { this.position.set(x, 0.6, z); this.target.set(x, -1, z); }
}

export class Grass {
  constructor(world, statics) {
    this.world = world;
    const scene = E.scene;
    this.base = bladeClump();
    this.base.setEnabled(false);
    this.pattern = poissonDisk(TILE, TILE, 0.3, Math.random, true);
    // ordine casuale: i primi N punti sono un sottoinsieme uniforme (diradamento con la distanza)
    for (let i = this.pattern.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.pattern[i], this.pattern[j]] = [this.pattern[j], this.pattern[i]]; }
    this.U = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uPlayer: { value: new THREE.Vector3() }, uR: { value: RADIUS } };
    const mat = (this.mat = pbr('grass', { roughness: 1, doubleSided: true, noFlip: true, noEnv: true }));
    new Hook(mat, 'grass', {
      uniforms: this.U,
      vertex: {
        CUSTOM_VERTEX_DEFINITIONS: 'varying float vGrassH;',
        CUSTOM_VERTEX_UPDATE_WORLDPOS: `
          {
            float hgt = clamp(positionUpdated.y, 0.0, 1.0);
            vGrassH = hgt;
            vec3 root = finalWorld[3].xyz;
            float d = distance(root.xz, uCam.xz);
            float fade = smoothstep(uR, uR - 9.0, d);
            worldPos.y = root.y + (worldPos.y - root.y) * fade;
            float k = hgt * hgt;
            // vento: raffiche lente + tremolio
            float gust = sin(uTime * 0.9 + root.x * 0.05 + root.z * 0.04) * 0.5 + 0.5;
            worldPos.x += (sin(uTime * 2.1 + root.x * 0.7 + root.z * 0.3) * 0.08 + gust * 0.12) * k * fade;
            worldPos.z += cos(uTime * 1.7 + root.z * 0.6) * 0.05 * k * fade;
            // il giocatore schiaccia l'erba
            vec2 away = root.xz - uPlayer.xz; float pd = length(away);
            float push = smoothstep(0.9, 0.2, pd);
            worldPos.xz += normalize(away + 1e-4) * push * 0.35 * k;
            worldPos.y -= push * 0.5 * (worldPos.y - root.y);
            vPositionW = worldPos.xyz;
          }`,
      },
      fragment: {
        CUSTOM_FRAGMENT_DEFINITIONS: 'varying float vGrassH;',
        CUSTOM_FRAGMENT_UPDATE_ALBEDO: 'surfaceAlbedo *= mix(0.5, 1.15, vGrassH);',
      },
    });
    this.base.material = mat;

    // --- maschera: render target 32×32 visto dall'alto, appena sopra il suolo (sotto marciapiedi e muretti)
    this.maskCam = new MaskCamera(scene);
    this.maskCam.mode = Camera.ORTHOGRAPHIC_CAMERA;
    this.maskCam.orthoLeft = -TILE / 2; this.maskCam.orthoRight = TILE / 2; this.maskCam.orthoTop = TILE / 2; this.maskCam.orthoBottom = -TILE / 2;
    this.maskCam.minZ = 0.01; this.maskCam.maxZ = 0.7;
    this.maskCam.layerMask = 0xffffffff;
    const rtt = (this.rtt = new RenderTargetTexture('grassMask', RES, scene, { generateMipMaps: false, type: Constants.TEXTURETYPE_UNSIGNED_BYTE }));
    rtt.activeCamera = this.maskCam;
    rtt.clearColor = new Color4(0, 0, 0, 1);
    rtt.renderParticles = false; rtt.renderSprites = false;
    rtt.refreshRate = 0;
    rtt.setRenderingAutoClearDepthStencil(1, false, false, false);
    const black = new StandardMaterial('grassBlack', scene);
    black.disableLighting = true; black.emissiveColor = new Color3(0, 0, 0); black.diffuseColor = new Color3(0, 0, 0); black.fogEnabled = false;
    black.backFaceCulling = false;
    // superfici dell'erba: le stesse geometrie del terreno, disegnate col colore della maschera dopo il nero
    this.sources = [];
    // flat: superficie scavata sotto il piano di campagna (prati ribassati, roggia.js): la camera della maschera vede solo
    // fra +0.6 e -0.1 m, quindi la si disegna nella maschera schiacciata a quota 0; i fili prendono poi la quota vera da groundY
    // block: superficie pavimentata ribassata (asfalto, ghiaia, cortili sotto quota): la si schiaccia un filo sopra i prati
    // ribassati e la si disegna in nero, così toglie l'erba che il prato di base sotto di lei metterebbe sulla strada
    for (const { mesh, kind, flat, block } of world.grassSources) for (const src of E.bridge.nodesOf(mesh)) {
      const K = KIND[kind] ?? { h: 0, tint: 0 };
      const mm = new StandardMaterial('grassMask-' + kind, scene);
      // il materiale linearizza l'emissivo: codifico in gamma perché i canali arrivino intatti nella maschera
      mm.disableLighting = true; mm.emissiveColor = block ? new Color3(0, 0, 0) : new Color3(1, K.h, K.tint).toGammaSpace(); mm.diffuseColor = new Color3(0, 0, 0); mm.fogEnabled = false;
      mm.depthFunction = Constants.LEQUAL; mm.disableDepthWrite = true; mm.backFaceCulling = false;
      mm.zOffset = 0; mm.zOffsetUnits = 0;
      const m = new Mesh('grassMask-' + kind, scene);
      if (flat) {
        const vd = VertexData.ExtractFromMesh(src, true, true), P = vd.positions.slice(), W = src.getWorldMatrix(), v = new Vector3();
        for (let i = 0; i < P.length; i += 3) { Vector3.TransformCoordinatesFromFloatsToRef(P[i], P[i + 1], P[i + 2], W, v); P[i] = v.x; P[i + 1] = block ? 0.035 : 0.02; P[i + 2] = v.z; }
        const f = new VertexData(); f.positions = P; f.indices = vd.indices; f.applyToMesh(m);
      } else src.geometry.applyToMesh(m);
      m.material = mm; m.renderingGroupId = 1;
      // le mesh fuse dal bridge portano il colore nei vertici: moltiplicherebbe il colore-codice della maschera
      m.useVertexColors = false;
      m.layerMask = E.MASK_LAYER; // invisibile nel rendering principale
      m.freezeWorldMatrix(flat ? Matrix.Identity() : src.getWorldMatrix().clone());
      m.isPickable = false;
      this.sources.push(m);
    }
    // tutte le altre mesh statiche coprono di nero (strade, marciapiedi, muretti...)
    this.blockers = statics.filter((m) => !this.sources.includes(m));
    for (const m of this.blockers) rtt.setMaterialForRendering(m, black);
    // la lista per ogni riquadro: solo ciò che lo tocca (le render target non scartano da sole le mesh fuori vista)
    const all = [...this.blockers, ...this.sources];
    this._list = [];
    rtt.renderList = this._list;
    this._all = all;
    // contorni presi adesso, con tutta la città in GPU: i riquadri statici che il bridge scarica da lontano (_stream)
    // restano senza geometria finché non tornano vicini, e la maschera non deve farsi senza di loro (vedi _tileList)
    this._bb = new Map();
    for (const m of all) { const b = m.getBoundingInfo().boundingBox; this._bb.set(m, [b.minimumWorld.x, b.maximumWorld.x, b.minimumWorld.y, b.minimumWorld.z, b.maximumWorld.z]); }
    this._wait = new Map(); // riquadri rimandati → istante del prossimo tentativo
    this.pixels = new Uint8Array(RES * RES * 4);

    this.tiles = new Map();
    this.pool = [];
    this.colors = [new THREE.Color('#465a26'), new THREE.Color('#5a6a2e'), new THREE.Color('#77763a'), new THREE.Color('#948448'), new THREE.Color('#b8923e'), new THREE.Color('#d9b45e')];
  }

  _tileList(tx, tz) {
    const L = this._list; L.length = 0;
    const x0 = tx, x1 = tx + TILE, z0 = tz, z1 = tz + TILE;
    for (const m of this._all) {
      const b = this._bb.get(m);
      if (b[2] > 0.7 || b[1] < x0 || b[0] > x1 || b[4] < z0 || b[3] > z1) continue;
      if (!m.isEnabled()) {
        // un pezzo di città scaricato dalla GPU che tocca il riquadro: senza di lui strade e marciapiedi sparirebbero
        // dalla maschera e l'erba crescerebbe sull'asfalto (e il riquadro resterebbe così): meglio aspettare che torni
        if (m._stream) return false;
        continue;
      }
      L.push(m);
    }
    return true;
  }

  async _mask(tx, tz) {
    // niente scene.fogEnabled = false: segnerebbe "sporchi" tutti i materiali della scena a ogni riquadro
    // (centinaia di ricompilazioni dei define); i materiali della maschera hanno già fogEnabled = false
    this.rtt.render(false);
    // lettura asincrona (WebGL2: pixel pack buffer + fence, come in leaves.js): readPixels sincrono fermava la CPU
    // finché la GPU non finiva tutto il lavoro in coda, frame precedente compreso (picchi di ~200 ms guidando)
    const eng = E.engine, gl = eng._gl;
    let px = null;
    if (eng.webGLVersion >= 2 && eng._readPixelsAsync) {
      eng.bindFramebuffer(this.rtt.renderTarget);
      const p = eng._readPixelsAsync(0, 0, RES, RES, gl.RGBA, gl.UNSIGNED_BYTE, this.pixels);
      eng.unBindFramebuffer(this.rtt.renderTarget);
      if (p) px = await p;
    }
    if (!px) px = await this.rtt.readPixels(0, 0, this.pixels, true);
    return px || this.pixels;
  }

  _build(key, tx, tz) {
    this.maskCam.place(tx + TILE / 2, tz + TILE / 2);
    if (!this._tileList(tx, tz)) { this._wait.set(key, performance.now() + 250); return; }
    this._wait.delete(key);
    // i materiali si compilano in modo asincrono: finché non sono pronti la maschera verrebbe tutta nera
    if (!this.rtt.isReadyForRendering()) return;
    this.tiles.set(key, null); // in costruzione
    this.busy = true;
    this._mask(tx, tz).then((px) => {
      this.busy = false;
      const t = performance.now();
      if (this.tiles.has(key)) this._fill(key, tx, tz, new Uint8Array(px.buffer || px));
      prof.async('erba: riempimento riquadro', performance.now() - t);
    }, (e) => { console.warn('maschera erba', e); this.busy = false; this.tiles.delete(key); });
  }

  _fill(key, tx, tz, px) {
    let mesh = this.pool.pop();
    if (!mesh) {
      mesh = new Mesh('grassTile', E.scene);
      // geometria propria: in Babylon i buffer delle thin instance stanno sulla geometria, condividerla mescolerebbe i riquadri
      this.base.geometry.copy('grassTileGeo' + this.pool.length + '_' + this.tiles.size).applyToMesh(mesh);
      mesh.material = this.mat;
      mesh.receiveShadows = true;
      mesh.isPickable = false;
      mesh.layerMask = E.MAIN_LAYER;
      mesh.userData = { mats: new Float32Array(this.pattern.length * 16), cols: new Float32Array(this.pattern.length * 4) };
    }
    const M = mesh.userData.mats, C = mesh.userData.cols;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const col = this.world.collision, gy = this.world.groundY;
    let n = 0, seed = (Math.imul(tx * 73856093, 1) ^ Math.imul(tz * 19349663, 1)) >>> 0;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (const [u, v] of this.pattern) {
      // nell'immagine la riga 0 è a sud (z massimo): la camera guarda in basso con "su" verso -z
      const ix = Math.min(RES - 1, Math.floor((u / TILE) * RES)), iy = Math.min(RES - 1, Math.floor((1 - v / TILE) * RES));
      const o = (iy * RES + ix) * 4;
      if (px[o] < 128) continue;
      const x = tx + u, z = tz + v;
      if (col.polyAt(x, z)) continue;
      const tint = px[o + 2] / 255, wheat = tint > 0.97;
      const h = wheat ? 0.95 + rnd() * 0.2 : (px[o + 1] / 255) * (0.65 + rnd() * 0.7);
      q.setFromAxisAngle(up, rnd() * 6.283);
      const w = 0.8 + rnd() * 0.6;
      m4.compose(p.set(x, (gy ? gy(x, z) : 0) + 0.03, z), q, s.set(w, h, w)); // quota del suolo: prati rialzati, rampe
      M.set(m4.elements, n * 16);
      if (wheat) c.copy(this.colors[4]).lerp(this.colors[5], rnd()).offsetHSL(0, 0, (rnd() - 0.5) * 0.08);
      else {
        const t = Math.min(2.999, tint * 2 + rnd() * 1.1);
        c.copy(this.colors[Math.floor(t)]).lerp(this.colors[Math.ceil(t)], t % 1).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
      }
      C[n * 4] = c.r; C[n * 4 + 1] = c.g; C[n * 4 + 2] = c.b; C[n * 4 + 3] = 1;
      n++;
    }
    mesh.thinInstanceSetBuffer('matrix', M, 16, false);
    mesh.thinInstanceSetBuffer('color', C, 4, false);
    mesh.thinInstanceCount = n;
    mesh.userData.n = n; mesh.userData.shown = n;
    mesh.userData.cx = tx + TILE / 2; mesh.userData.cz = tz + TILE / 2;
    mesh.thinInstanceRefreshBoundingInfo(false);
    mesh.setEnabled(n > 0);
    this.tiles.set(key, mesh);
  }

  update(dt, camera, playerPos) {
    this.U.uTime.value += dt;
    this.U.uCam.value.copy(camera.position);
    this.U.uPlayer.value.copy(playerPos);
    const cx = camera.position.x, cz = camera.position.z, R = RADIUS + TILE;
    // rimuovi i riquadri lontani, dirada quelli a media distanza
    for (const [key, mesh] of this.tiles) {
      if (!mesh) continue;
      const d = Math.hypot(mesh.userData.cx - cx, mesh.userData.cz - cz);
      if (d > R + TILE) { mesh.setEnabled(false); this.pool.push(mesh); this.tiles.delete(key); continue; }
      const k = d < 18 ? 1 : d < 30 ? 0.55 : 0.3;
      const shown = Math.floor(mesh.userData.n * k);
      if (shown !== mesh.userData.shown) { mesh.userData.shown = shown; mesh.thinInstanceCount = shown; }
    }
    // costruisci al massimo un riquadro mancante per frame, il più vicino
    let best = null, bd = Infinity;
    const t0x = Math.floor((cx - R) / TILE), t1x = Math.floor((cx + R) / TILE), t0z = Math.floor((cz - R) / TILE), t1z = Math.floor((cz + R) / TILE);
    for (let i = t0x; i <= t1x; i++) for (let j = t0z; j <= t1z; j++) {
      const key = i * TILE + ',' + j * TILE;
      if (this.tiles.has(key) || (this._wait.get(key) ?? 0) > performance.now()) continue;
      const d = Math.hypot(i * TILE + TILE / 2 - cx, j * TILE + TILE / 2 - cz);
      if (d < R && d < bd) { bd = d; best = [key, i * TILE, j * TILE]; }
    }
    if (this._wait.size > 64) { const now = performance.now(); for (const [k, t] of this._wait) if (t < now) this._wait.delete(k); }
    if (best && !this.busy) this._build(...best);
  }
}
