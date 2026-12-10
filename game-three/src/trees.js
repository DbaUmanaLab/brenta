// Tutti gli alberi del gioco sono generati con @dgreenheck/ez-tree.
// Chi costruisce il mondo registra gli alberi con addTree() (specie, posizione, altezza, tinta);
// all'avvio si generano poche varianti ez-tree per specie, ciascuna in tre livelli di dettaglio:
//   vicino  (< NEAR m): albero completo con le foglie al vento
//   medio   (< MID m):  lo stesso albero generato con meno sezioni, segmenti e foglie
//   lontano:            sagoma dell'albero (due quadri incrociati) renderizzata dall'ez-tree stesso
// Ogni frazione di secondo gli alberi vengono smistati tra i livelli in base alla distanza.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';

export const TREES = [];
/**
 * sp: 'aspen' (pioppi), 'broad' (latifoglie), 'pine' (cipressi), 'fir' (conifere), 'palm',
 *     'cedar' (cedri), 'deodar' (cedro piangente), 'bush' (arbusti), 'dead' (albero secco)
 * x, z: coordinate mondo; H: altezza totale (m); o.w: larghezza relativa; o.tint: colore delle foglie
 */
export function addTree(sp, x, z, H, o = {}) {
  TREES.push({ sp, x, z, H, w: o.w ?? 1, tint: new THREE.Color(o.tint ?? 0xffffff) });
}
/** tinta delle foglie a partire da un colore "di chioma": la texture è già verde, quindi la tinta è chiara */
export function leafTint(hex, light = 0.72) {
  const c = new THREE.Color(hex), hsl = {};
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 0.8), Math.max(light, hsl.l));
}

const NEAR = 38, MID = 100;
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
  // arbusti (lauro, fotinia, tasso)
  bush: [{ preset: 'Bush 1', seed: 7 }, { preset: 'Bush 2', seed: 13 }],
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
  // il vento di ez-tree sostituisce project_vertex ignorando l'instancing: lo reintegro
  const leafMat = t.leavesMesh.material, base = leafMat.onBeforeCompile;
  leafMat.onBeforeCompile = (sh, r) => {
    base(sh, r);
    sh.vertexShader = sh.vertexShader.replace('mvPosition.xyz += windSway;', 'mvPosition.xyz += windSway;\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix * mvPosition;\n#endif');
  };
  leafMat.customProgramCacheKey = () => 'ezleaf-inst';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafMat.map, alphaTest: leafMat.alphaTest });
  return { tree: t, bGeo: t.branchesMesh.geometry, bMat: t.branchesMesh.material, lGeo: t.leavesMesh.geometry, lMat: leafMat, depth };
}

const texReady = (m) => !m.map || (m.map.image && (m.map.image.complete ?? true) && (m.map.image.width || m.map.image.videoWidth) > 0);
// sagoma: il ramo e le foglie dell'albero dettagliato renderizzati di lato (solo albedo) in una texture
function impostor(V) {
  const bb = new THREE.Box3().setFromObject(V.hi.tree);
  const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.04, h = (bb.max.y - bb.min.y) * 1.02, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const rt = new THREE.WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, bb.max.y + h * 0.01, bb.min.y, 0.1, 200);
  cam.position.set(cx, 0, cz + 100); cam.lookAt(cx, 0, cz); cam.position.y = 0; cam.updateMatrixWorld();
  const bake = (renderer) => {
    const sc = new THREE.Scene();
    const flat = (m) => new THREE.MeshBasicMaterial({ map: m.map, color: m.color, alphaTest: m.alphaTest || 0, side: THREE.DoubleSide, transparent: false });
    sc.add(new THREE.Mesh(V.hi.bGeo, flat(V.hi.bMat)), new THREE.Mesh(V.hi.lGeo, flat(V.hi.lMat)));
    const prevT = renderer.getRenderTarget(), prevC = new THREE.Color(), prevA = renderer.getClearAlpha();
    renderer.getClearColor(prevC);
    renderer.setRenderTarget(rt);
    // fondo trasparente del colore medio delle foglie (niente aloni scuri ai bordi)
    renderer.setClearColor(0x55603a, 0); renderer.clear();
    renderer.render(sc, cam);
    renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA);
    for (const m of sc.children) m.material.dispose();
  };
  // due quadri incrociati con la base a terra, nelle stesse unità dell'albero
  const quads = [];
  for (const ry of [0, Math.PI / 2]) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, bb.min.y + h / 2, 0); g.rotateY(ry); g.translate(cx, 0, cz);
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    quads.push(g);
  }
  const geo = new THREE.BufferGeometry();
  const pos = [], nor = [], uv = [], idx = [];
  for (const q of quads) { const o = pos.length / 3; pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); for (const i of q.index.array) idx.push(i + o); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.5, side: THREE.DoubleSide });
  // stessa normale (verso l'alto) su entrambe le facce: il retro dei quadri non diventa nero
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); };
  mat.customProgramCacheKey = () => 'tree-impostor';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: rt.texture, alphaTest: 0.5, side: THREE.DoubleSide });
  return { geo, mat, depth, height: bb.max.y, bake };
}

export class TreeSystem {
  constructor(scene, renderer) {
    this.ok = TREES.length > 0;
    this.meshes = [];
    if (!this.ok) return;
    const inst = (geo, mat, cap, depth) => {
      const m = new THREE.InstancedMesh(geo, mat, Math.max(1, cap));
      m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      if (depth) m.customDepthMaterial = depth;
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      scene.add(m); this.meshes.push(m);
      return m;
    };
    // quanti alberi per variante
    this.variants = [];
    const bySp = {};
    for (const [sp, list] of Object.entries(SPECIES)) bySp[sp] = list.map((v) => ({ v, items: [] }));
    for (const t of TREES) {
      const list = bySp[t.sp] || bySp.broad;
      const h = Math.abs(Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453) % 1;
      t.h = h;
      list[Math.floor(h * list.length)].items.push(t);
    }
    let tris = 0;
    for (const list of Object.values(bySp)) for (const { v, items } of list) {
      if (!items.length) continue;
      const V = { items, hi: generate(v, 'hi'), lo: generate(v, 'lo') };
      V.hi.tree.updateMatrixWorld(true);
      V.imp = impostor(V);
      V.height = V.imp.height;
      V.hiB = inst(V.hi.bGeo, V.hi.bMat, Math.min(CAP_HI, items.length));
      V.hiL = inst(V.hi.lGeo, V.hi.lMat, Math.min(CAP_HI, items.length), V.hi.depth);
      V.loB = inst(V.lo.bGeo, V.lo.bMat, Math.min(CAP_LO, items.length));
      V.loL = inst(V.lo.lGeo, V.lo.lMat, Math.min(CAP_LO, items.length), V.lo.depth);
      V.far = inst(V.imp.geo, V.imp.mat, items.length, V.imp.depth);
      V.far.visible = false; // fino alla cottura della sagoma
      V.far.castShadow = false; // oltre i 100 m le ombre non si vedono
      // le sagome sono statiche: si nascondono (scala zero) solo quelle sostituite dagli alberi 3D
      V.far.count = items.length;
      items.forEach((t, i) => { t.V = V; t.fi = i; t.m = this._matrix(t, V); V.far.setMatrixAt(i, t.m); V.far.setColorAt(i, t.tint); });
      V.far.instanceColor.needsUpdate = true;
      tris += (V.hi.bGeo.index.count + V.hi.lGeo.index.count) / 3;
      V.loTris = (V.lo.bGeo.index.count + V.lo.lGeo.index.count) / 3;
      this.variants.push(V);
    }
    this.trisPerSet = tris;
    this.renderer = renderer;
    this.pending = [...this.variants];
    this._bakeReady();
    // griglia spaziale
    this.cell = 40; this.grid = new Map();
    for (const t of TREES) {
      const key = Math.floor(t.x / this.cell) + ',' + Math.floor(t.z / this.cell);
      (this.grid.get(key) || this.grid.set(key, []).get(key)).push(t);
    }
    this.state = new Map(); // albero → 1 (vicino) | 2 (medio); assente = sagoma
    this.timer = 0; this.time = 0;
    this._zero = new THREE.Matrix4().makeScale(0, 0, 0);
  }

  // le sagome si renderizzano quando le texture di corteccia e foglie sono caricate
  _bakeReady() {
    this.pending = this.pending.filter((V) => {
      if (!texReady(V.hi.bMat) || !texReady(V.hi.lMat)) return true;
      V.imp.bake(this.renderer); V.far.visible = true;
      return false;
    });
  }

  _matrix(t, V) {
    const k = t.H / V.height;
    return new THREE.Matrix4().compose(new THREE.Vector3(t.x, 0, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.h * 40), new THREE.Vector3(k * t.w, k, k * t.w));
  }

  update(dt, camPos) {
    if (!this.ok) return;
    this.time += dt;
    if (this.pending.length) this._bakeReady();
    for (const V of this.variants) { V.hi.tree.update(this.time); V.lo.tree.update(this.time); }
    if ((this.timer -= dt) > 0) return;
    this.timer = 0.35;
    const cx = camPos.x, cz = camPos.z, c0 = Math.floor((cx - MID) / this.cell), c1 = Math.floor((cx + MID) / this.cell);
    const r0 = Math.floor((cz - MID) / this.cell), r1 = Math.floor((cz + MID) / this.cell);
    const cand = [];
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) {
      for (const t of this.grid.get(i + ',' + j) || []) {
        const d = (t.x - cx) ** 2 + (t.z - cz) ** 2;
        if (d < MID * MID) cand.push([d, t]);
      }
    }
    cand.sort((a, b) => a[0] - b[0]);
    const next = new Map();
    for (const V of this.variants) V.nHi = V.nLo = 0;
    for (const [d, t] of cand) {
      const V = t.V;
      if (d < NEAR * NEAR && V.nHi < V.hiB.instanceMatrix.count) { V.nHi++; next.set(t, 1); }
      else if (V.nLo < V.loB.instanceMatrix.count) { V.nLo++; next.set(t, 2); }
    }
    // sagome: nascondi quelle diventate 3D, rimostra quelle tornate lontane
    const touched = new Set();
    for (const [t] of this.state) if (!next.has(t)) { t.V.far.setMatrixAt(t.fi, t.m); t.V.far.instanceMatrix.addUpdateRange(t.fi * 16, 16); touched.add(t.V); }
    for (const [t] of next) if (!this.state.has(t)) { t.V.far.setMatrixAt(t.fi, this._zero); t.V.far.instanceMatrix.addUpdateRange(t.fi * 16, 16); touched.add(t.V); }
    for (const V of touched) V.far.instanceMatrix.needsUpdate = true;
    // riempi gli alberi 3D
    for (const V of this.variants) V.hiB.count = V.hiL.count = V.loB.count = V.loL.count = 0;
    for (const [t, lvl] of next) {
      const V = t.V, [B, Lf] = lvl === 1 ? [V.hiB, V.hiL] : [V.loB, V.loL];
      const i = B.count++; Lf.count++;
      B.setMatrixAt(i, t.m); Lf.setMatrixAt(i, t.m); Lf.setColorAt(i, t.tint);
    }
    for (const V of this.variants) for (const m of [V.hiB, V.hiL, V.loB, V.loL]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.state = next;
  }
}
export { TreeSystem as NearTrees };
