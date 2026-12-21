// Tutti gli alberi del gioco sono generati con @dgreenheck/ez-tree.
// Chi costruisce il mondo registra gli alberi con addTree() (specie, posizione, altezza, tinta);
// all'avvio si generano poche varianti ez-tree per specie, ciascuna in tre livelli di dettaglio:
//   vicino  (< NEAR m): albero completo con le foglie al vento
//   medio   (< MID m):  lo stesso albero generato con meno sezioni, segmenti e foglie
//   lontano:            sagoma dell'albero (due quadri incrociati) renderizzata dall'ez-tree stesso
// Ogni frazione di secondo gli alberi vengono smistati tra i livelli in base alla distanza.
// ez-tree resta il generatore (geometrie su CPU); il rendering è di Babylon: thin instances per variante e
// livello, vento delle foglie nel vertex shader (plugin del materiale), sagome rese in una RenderTargetTexture.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';
import { Mesh, Texture, RenderTargetTexture, Camera, Color4, Constants, VertexData } from '@babylonjs/core';
import { E, pbr, Hook, geometryFrom, addCaster, LookCamera } from './engine.js';

export const TREES = [];
/**
 * sp: 'aspen' (pioppi), 'broad' (latifoglie), 'pine' (cipressi), 'fir' (conifere), 'palm',
 *     'cedar' (cedri), 'deodar' (cedro piangente), 'bush' (arbusti), 'dead' (albero secco)
 * x, z: coordinate mondo; H: altezza totale (m); o.w: larghezza relativa; o.tint: colore delle foglie; o.y: quota del piede (greto)
 */
// quota del piede quando chi pianta non la dice: fn(x, z) → quota o null (velo_ponte.js: terreno ribassato verso il Brenta)
let TREE_GROUND = null;
export function setTreeGround(fn) { TREE_GROUND = fn; }
export function addTree(sp, x, z, H, o = {}) {
  TREES.push({ sp, x, z, y: o.y ?? TREE_GROUND?.(x, z) ?? 0, H, w: o.w ?? 1, tint: new THREE.Color(o.tint ?? 0xffffff) });
}
/** tinta delle foglie a partire da un colore "di chioma": la texture è già verde, quindi la tinta è chiara */
export function leafTint(hex, light = 0.72) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 0.8), Math.max(light, hsl.l));
}

const NEAR = 38, MID = 100;
// arbusti e alberelli occupano pochi pixel già da vicino: passano prima alla forma semplice e alla sagoma
const midOf = (t) => Math.min(MID, 26 + t.H * 9), nearOf = (t) => Math.min(NEAR, 13 + t.H * 5);
const CAP_HI = 9, CAP_LO = 140;

const SPECIES = {
  aspen: [{ preset: 'Aspen Medium', seed: 11 }, { preset: 'Aspen Medium', seed: 57 }],
  broad: [{ preset: 'Ash Medium', seed: 23 }, { preset: 'Oak Medium', seed: 5 }, { preset: 'Oak Small', seed: 41 }],
  pine: [{ preset: 'Pine Medium', seed: 3 }],
  fir: [{ preset: 'Pine Large', seed: 8 }],
  palm: [{ palm: true, seed: 2 }],
  // cedro del Libano / dell'Atlante: palchi di rami quasi orizzontali, chioma larga e piatta
  cedar: [{ preset: 'Pine Large', seed: 19, mod: (o) => { const b = o.branch; b.children[0] = 34; b.angle[1] = 88; b.length[1] *= 1.45; b.start[1] = 0.2; b.gnarliness[1] = 0.14; b.force.strength = 0.03; o.leaves.count = 24; o.leaves.size *= 1.15; } }],
  // cedro deodara: rami lunghi e pendenti fino a terra
  deodar: [{ preset: 'Pine Large', seed: 31, mod: (o) => { const b = o.branch; b.children[0] = 70; b.angle[1] = 112; b.length[1] *= 1.3; b.start[1] = 0.08; b.force.strength = -0.03; o.leaves.count = 22; } }],
  // cedro dell'Atlante adulto: tronco grosso, palchi fitti che si allargano e ricadono in punta
  atlas: [{ preset: 'Pine Large', seed: 47, mod: (o) => { const b = o.branch; b.children[0] = 62; b.angle[1] = 94; b.length[1] *= 1.5; b.start[1] = 0.27; b.gnarliness[1] = 0.12; b.force.strength = -0.012; b.radius[0] *= 1.35; o.leaves.count = 34; o.leaves.size *= 1.25; } }],
  // pino domestico: fusto nudo e chioma a ombrello
  stone: [{ preset: 'Pine Large', seed: 12, mod: (o) => { const b = o.branch; b.children[0] = 46; b.angle[1] = 62; b.length[1] *= 1.25; b.start[1] = 0.68; b.force.strength = 0.02; o.leaves.count = 36; o.leaves.size *= 1.4; } }],
  // magnolia: chioma ovale fittissima fin quasi a terra
  magnolia: [{ preset: 'Oak Medium', seed: 29, mod: (o) => { const b = o.branch; b.start[1] = 0.08; b.children[0] = Math.round(b.children[0] * 1.7); o.leaves.count = Math.round(o.leaves.count * 1.5); o.leaves.size *= 1.1; } }],
  // arbusti (lauro, fotinia, tasso)
  bush: [{ preset: 'Bush 1', seed: 7 }, { preset: 'Bush 2', seed: 13 }],
  // platano capitozzato in foglia: tronco basso, getti corti e dritti che partono tutti dalla testa, chioma compatta
  pollard: [{ preset: 'Oak Medium', seed: 77, mod: (o) => { const b = o.branch; b.start[1] = 0.72; b.angle[1] = 34; b.length[1] *= 0.5; b.length[2] *= 0.6; b.children[0] = Math.round(b.children[0] * 1.4); b.gnarliness[1] = 0.22; b.force.strength = 0.02; b.radius[0] *= 2.0; b.radius[1] *= 1.4; o.leaves.count = Math.round(o.leaves.count * 1.3); o.leaves.size *= 0.85; } }],
  // albero secco, senza foglie
  dead: [{ preset: 'Oak Medium', seed: 77, mod: (o) => { o.leaves.count = 1; o.leaves.size = 0.01; o.branch.gnarliness[1] = 0.25; } }],
};

function palmOptions(o) { // palma: tronco unico, ciuffo di fronde in cima che ricadono
  const b = o.branch;
  o.type = 'deciduous';
  o.bark.type = 'pine';
  b.levels = 1;
  b.children = { 0: 16, 1: 0, 2: 0 };
  b.start = { 1: 0.93, 2: 0, 3: 0 };
  b.angle = { 1: 100, 2: 0, 3: 0 };
  b.length = { 0: 9, 1: 3.9, 2: 0, 3: 0 };
  b.radius = { 0: 0.32, 1: 0.06, 2: 0, 3: 0 };
  b.taper = { 0: 0.45, 1: 0.9, 2: 0, 3: 0 };
  b.gnarliness = { 0: 0.02, 1: 0.12, 2: 0, 3: 0 };
  b.sections = { 0: 8, 1: 6, 2: 1, 3: 1 };
  b.segments = { 0: 8, 1: 3, 2: 3, 3: 3 };
  b.twist = { 0: 0, 1: 0, 2: 0, 3: 0 };
  b.force = { direction: { x: 0, y: 1, z: 0 }, strength: 0 };
  o.leaves.type = 'ash';
  o.leaves.count = 12;
  o.leaves.start = 0.15;
  o.leaves.angle = 55;
  o.leaves.size = 1.5;
  o.leaves.sizeVariance = 0.3;
}

function generate(v, detail) {
  const t = new Tree();
  if (v.palm) palmOptions(t.options); else t.loadPreset(v.preset);
  const o = t.options;
  if (v.mod) v.mod(o);
  o.seed = v.seed;
  o.leaves.tint = 0xffffff; // la tinta arriva per istanza
  const b = o.branch;
  const tips = () => { let n = 1; for (let l = 0; l < b.levels; l++) n *= b.children[l] || 1; return n; };
  const leaves0 = tips() * o.leaves.count;
  if (detail === 'hi') {
    for (const k of Object.keys(b.sections)) b.sections[k] = Math.max(2, Math.round(b.sections[k] * 0.45));
    for (const k of Object.keys(b.segments)) b.segments[k] = Math.max(3, Math.round(b.segments[k] * 0.6));
    if (leaves0 > 600) { o.leaves.count = Math.max(4, Math.round(o.leaves.count * 0.42)); o.leaves.size *= 1.45; }
  } else {
    // medio: al massimo ~12 rami terminali, poche foglie grandi a quadro singolo
    while (tips() > 12 && b.levels > 1) b.levels--;
    if (tips() > 12) b.children[b.levels - 1] = Math.max(4, Math.round(b.children[b.levels - 1] * 12 / tips()));
    for (const k of Object.keys(b.sections)) b.sections[k] = Math.max(2, Math.round(b.sections[k] * 0.2));
    for (const k of Object.keys(b.segments)) b.segments[k] = 3;
    const n = Math.max(2, Math.round(150 / tips()));
    o.leaves.size *= Math.min(3.5, Math.max(1.2, Math.sqrt(leaves0 / (tips() * n)) * 0.75));
    o.leaves.count = n;
    o.leaves.billboard = 'single';
  }
  if (v.preset?.startsWith('Aspen')) { o.branch.angle['1'] = Math.min(o.branch.angle['1'], 40); o.branch.length['1'] *= 0.7; }
  t.generate();
  const leafMat = t.leavesMesh.material;
  return { tree: t, bGeo: t.branchesMesh.geometry, bMat: t.branchesMesh.material, lGeo: t.leavesMesh.geometry, lMat: leafMat };
}

// ---------------------------------------------------------------- materiali Babylon
const WIND = { uTime: { value: 0 }, uWindStrength: { value: new THREE.Vector3(0.5, 0, 0.5) }, uWindFrequency: { value: 0.5 }, uWindScale: { value: 70 } };
const SIMPLEX = /* glsl */`
  vec3 ezMod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 ezMod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 ezPermute(vec4 x) { return ezMod289(((x * 34.0) + 1.0) * x); }
  vec4 ezTaylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float ezSimplex3(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = ezMod289(i);
    vec4 p = ezPermute(ezPermute(ezPermute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = ezTaylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }`;

const TEX = new Map(); // texture three di ez-tree → Texture Babylon
function babylonTex(t) {
  if (!t) return null;
  let bt = TEX.get(t);
  if (bt) return bt;
  bt = new Texture(t.image.src, E.scene, false, t.flipY !== false);
  bt.wrapU = bt.wrapV = Texture.WRAP_ADDRESSMODE;
  bt.uScale = t.repeat.x; bt.vScale = t.repeat.y;
  bt.anisotropicFilteringLevel = 4;
  TEX.set(t, bt);
  return bt;
}
const imgReady = (t) => !t || (t.image && (t.image.complete ?? true) && (t.image.width || 0) > 0);

function barkMaterial(src, name) {
  const m = pbr(name, { roughness: 0.92, color: new THREE.Color(src.color), noEnv: true });
  m.albedoTexture = babylonTex(src.map);
  return m;
}
function leafMaterial(src, name, wind = true) {
  const m = pbr(name, { roughness: 0.75, doubleSided: true, map: babylonTex(src.map), alphaTest: src.alphaTest || 0.5, noEnv: true });
  m.albedoColor.set(src.color.r, src.color.g, src.color.b);
  if (wind) new Hook(m, 'ezwind', {
    uniforms: WIND,
    vertex: {
      CUSTOM_VERTEX_DEFINITIONS: SIMPLEX,
      CUSTOM_VERTEX_UPDATE_POSITION: `
        #ifdef UV1
        {
          float windOffset = 2.0 * 3.14 * ezSimplex3(positionUpdated / uWindScale);
          positionUpdated += uv.y * uWindStrength * (
            0.5 * sin(uTime * uWindFrequency + windOffset) +
            0.3 * sin(2.0 * uTime * uWindFrequency + 1.3 * windOffset) +
            0.2 * sin(5.0 * uTime * uWindFrequency + 1.5 * windOffset));
        }
        #endif`,
    },
  });
  return m;
}

// sagoma: rami e foglie dell'albero dettagliato renderizzati di lato (solo albedo) in una texture
function impostor(V, id) {
  const bb = new THREE.Box3().setFromObject(V.hi.tree);
  const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.04, h = (bb.max.y - bb.min.y) * 1.02, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  // camera ortografica a 100 m a sud dell'albero, all'altezza del suolo: la cornice va dalla base alla cima
  const cam = new LookCamera('treeImpCam' + id);
  cam.position.set(cx, 0, cz + 100); cam.lookAt(cx, 0, cz);
  cam.mode = Camera.ORTHOGRAPHIC_CAMERA;
  cam.orthoLeft = -w / 2; cam.orthoRight = w / 2; cam.orthoTop = bb.max.y + h * 0.01; cam.orthoBottom = bb.min.y;
  cam.minZ = 0.1; cam.maxZ = 200;
  cam.layerMask = 0xffffffff;
  const rtt = new RenderTargetTexture('treeImp' + id, { width: 256, height: 512 }, E.scene, { generateMipMaps: true, samplingMode: Texture.TRILINEAR_SAMPLINGMODE });
  rtt.activeCamera = cam;
  rtt.clearColor = new Color4(0.09, 0.117, 0.042, 0); // fondo trasparente del colore medio delle foglie: niente aloni scuri
  rtt.refreshRate = 0;
  rtt.renderParticles = false;
  rtt.gammaSpace = false;
  // copie non illuminate dell'albero vicino
  const flatB = barkMaterial(V.hi.bMat, 'impB' + id); flatB.unlit = true;
  const flatL = leafMaterial(V.hi.lMat, 'impL' + id, false); flatL.unlit = true;
  const mb = new Mesh('impB' + id, E.scene); V.hiBGeo.applyToMesh(mb); mb.material = flatB;
  const ml = new Mesh('impL' + id, E.scene); V.hiLGeo.applyToMesh(ml); ml.material = flatL;
  for (const m of [mb, ml]) { m.applyFog = false; /* non scene.fogEnabled: invaliderebbe tutti i materiali */ m.layerMask = E.MASK_LAYER; m.isPickable = false; m.freezeWorldMatrix(); }
  rtt.renderList = [mb, ml];
  const bake = () => {
    if (!rtt.isReadyForRendering()) return false;
    rtt.render(false);
    mb.dispose(); ml.dispose();
    return true;
  };
  // due quadri incrociati con la base a terra, nelle stesse unità dell'albero
  const pos = [], nor = [], uv = [], idx = [];
  for (const ry of [0, Math.PI / 2]) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, bb.min.y + h / 2, 0); g.rotateY(ry); g.translate(cx, 0, cz);
    const o = pos.length / 3;
    pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array);
    for (let i = 0; i < g.attributes.position.count; i++) nor.push(0, 1, 0);
    for (const i of g.index.array) idx.push(i + o);
  }
  const vd = new VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx;
  const mat = pbr('treeImp' + id, { roughness: 0.9, doubleSided: true, noFlip: true, map: rtt, alphaTest: 0.5, noEnv: true });
  return { vd, mat, height: bb.max.y, bake };
}

/** mesh con thin instances, capacità fissa */
function instMesh(name, geometry, mat, cap, o = {}) {
  const m = new Mesh(name, E.scene);
  (geometry.copy ? geometry.copy(name + 'Geo') : geometry).applyToMesh(m); // Geometry o VertexData; i buffer delle thin instance stanno sulla geometria: mai condivisa
  m.material = mat;
  m.isPickable = false;
  m.receiveShadows = true;
  m.layerMask = E.MAIN_LAYER;
  m.M = new Float32Array(Math.max(1, cap) * 16);
  m.thinInstanceSetBuffer('matrix', m.M, 16, false);
  if (o.color) { m.C = new Float32Array(Math.max(1, cap) * 4).fill(1); m.thinInstanceSetBuffer('color', m.C, 4, false); }
  m.thinInstanceCount = 0;
  m.cap = cap; m.n = 0;
  if (o.cast !== false) addCaster(m);
  return m;
}

export class TreeSystem {
  constructor() {
    this.ok = TREES.length > 0;
    this.variants = [];
    if (!this.ok) return;
    // quanti alberi per variante
    const bySp = {};
    for (const [sp, list] of Object.entries(SPECIES)) bySp[sp] = list.map((v) => ({ v, items: [] }));
    for (const t of TREES) {
      const list = bySp[t.sp] || bySp.broad;
      const h = Math.abs(Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453) % 1;
      t.h = h;
      list[Math.floor(h * list.length)].items.push(t);
    }
    for (const list of Object.values(bySp)) for (const { v, items } of list) {
      if (!items.length) continue;
      const V = { items, hi: generate(v, 'hi'), lo: generate(v, 'lo') };
      V.hi.tree.updateMatrixWorld(true);
      this.variants.push(V);
    }
    // le texture di ez-tree arrivano da data URI: si aspetta che siano decodificate
    const maps = [];
    for (const V of this.variants) for (const L of [V.hi, V.lo]) maps.push(L.bMat.map, L.lMat.map);
    this.ready = new Promise((res) => {
      const poll = () => (maps.every(imgReady) ? res() : setTimeout(poll, 30));
      poll();
    }).then(() => this._build());
  }

  _build() {
    let id = 0;
    for (const V of this.variants) {
      const items = V.items, k = id++;
      V.hiBGeo = geometryFrom(V.hi.bGeo); V.hiLGeo = geometryFrom(V.hi.lGeo);
      V.imp = impostor(V, k);
      V.height = V.imp.height;
      const capHi = Math.min(CAP_HI, items.length), capLo = Math.min(CAP_LO, items.length);
      V.hiB = instMesh('treeHiB' + k, V.hiBGeo, barkMaterial(V.hi.bMat, 'barkHi' + k), capHi);
      V.hiL = instMesh('treeHiL' + k, V.hiLGeo, leafMaterial(V.hi.lMat, 'leafHi' + k), capHi, { color: true });
      V.loB = instMesh('treeLoB' + k, geometryFrom(V.lo.bGeo), barkMaterial(V.lo.bMat, 'barkLo' + k), capLo);
      V.loL = instMesh('treeLoL' + k, geometryFrom(V.lo.lGeo), leafMaterial(V.lo.lMat, 'leafLo' + k), capLo, { color: true });
      V.far = instMesh('treeFar' + k, V.imp.vd, V.imp.mat, items.length, { color: true, cast: false }); // oltre i 100 m le ombre non si vedono
      V.far.setEnabled(false); // fino alla cottura della sagoma
      // le sagome sono statiche: si nascondono (scala zero) solo quelle sostituite dagli alberi 3D
      items.forEach((t, i) => {
        t.V = V; t.fi = i; t.m = this._matrix(t, V); t.mid2 = midOf(t) ** 2; t.near2 = nearOf(t) ** 2;
        V.far.M.set(t.m, i * 16);
        V.far.C[i * 4] = t.tint.r; V.far.C[i * 4 + 1] = t.tint.g; V.far.C[i * 4 + 2] = t.tint.b;
      });
      V.far.thinInstanceCount = items.length;
      V.far.thinInstanceBufferUpdated('matrix'); V.far.thinInstanceBufferUpdated('color');
      V.far.thinInstanceRefreshBoundingInfo(false);
      for (const m of [V.hiB, V.hiL, V.loB, V.loL]) m.alwaysSelectAsActiveMesh = true; // entro 100 m dalla camera
    }
    this.pending = [...this.variants];
    // griglia spaziale
    this.cell = 40; this.grid = new Map();
    for (const t of TREES) {
      const key = Math.floor(t.x / this.cell) + ',' + Math.floor(t.z / this.cell);
      (this.grid.get(key) || this.grid.set(key, []).get(key)).push(t);
    }
    this.state = new Map(); // albero → 1 (vicino) | 2 (medio); assente = sagoma
    this.timer = 0;
    this.built = true;
  }

  _matrix(t, V) {
    const k = t.H / V.height;
    return new Float32Array(new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y || 0, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.h * 40), new THREE.Vector3(k * t.w, k, k * t.w)).elements);
  }

  update(dt, camPos) {
    if (!this.ok || !this.built) return;
    WIND.uTime.value += dt;
    // le sagome si cuociono quando corteccia e foglie sono pronte
    if (this.pending.length) this.pending = this.pending.filter((V) => { if (!V.imp.bake()) return true; V.far.setEnabled(true); return false; });
    if ((this.timer -= dt) > 0) return;
    this.timer = 0.35;
    const cx = camPos.x, cz = camPos.z, c0 = Math.floor((cx - MID) / this.cell), c1 = Math.floor((cx + MID) / this.cell);
    const r0 = Math.floor((cz - MID) / this.cell), r1 = Math.floor((cz + MID) / this.cell);
    const cand = [];
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) {
      for (const t of this.grid.get(i + ',' + j) || []) {
        const d = (t.x - cx) ** 2 + (t.z - cz) ** 2;
        if (d < t.mid2) cand.push([d, t]);
      }
    }
    cand.sort((a, b) => a[0] - b[0]);
    const next = new Map();
    for (const V of this.variants) V.nHi = V.nLo = 0;
    for (const [d, t] of cand) {
      const V = t.V;
      if (d < t.near2 && V.nHi < V.hiB.cap) { V.nHi++; next.set(t, 1); }
      else if (V.nLo < V.loB.cap) { V.nLo++; next.set(t, 2); }
    }
    // sagome: nascondi quelle diventate 3D, rimostra quelle tornate lontane
    const touched = new Set();
    for (const [t] of this.state) if (!next.has(t)) { t.V.far.M.set(t.m, t.fi * 16); touched.add(t.V); }
    for (const [t] of next) if (!this.state.has(t)) { t.V.far.M.fill(0, t.fi * 16, t.fi * 16 + 16); touched.add(t.V); }
    for (const V of touched) V.far.thinInstanceBufferUpdated('matrix');
    // riempi gli alberi 3D
    for (const V of this.variants) V.hiB.n = V.hiL.n = V.loB.n = V.loL.n = 0;
    for (const [t, lvl] of next) {
      const V = t.V, [B, Lf] = lvl === 1 ? [V.hiB, V.hiL] : [V.loB, V.loL];
      const i = B.n++; Lf.n++;
      B.M.set(t.m, i * 16); Lf.M.set(t.m, i * 16);
      Lf.C[i * 4] = t.tint.r; Lf.C[i * 4 + 1] = t.tint.g; Lf.C[i * 4 + 2] = t.tint.b;
    }
    for (const V of this.variants) for (const m of [V.hiB, V.hiL, V.loB, V.loL]) {
      m.thinInstanceBufferUpdated('matrix');
      if (m.C) m.thinInstanceBufferUpdated('color');
      m.thinInstanceCount = m.n;
      m.setEnabled(m.n > 0);
    }
    this.state = next;
  }
}
export { TreeSystem as NearTrees };
