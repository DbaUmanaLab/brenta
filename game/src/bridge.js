// Ponte three → Babylon.
// I contenuti del gioco (vie ricostruite, edifici, arredo, personaggi, auto) sono ancora descritti con gli
// oggetti di three (Object3D, BufferGeometry, MeshStandardMaterial...): three qui è solo una libreria di
// geometria e di grafo della scena, nessun renderer three viene creato. A ogni frame il ponte visita la
// scena three e ne tiene allineata una copia Babylon:
//   - mesh / InstancedMesh / LineSegments  → Mesh (thin instances) / LinesMesh, con la matrice mondo di three
//   - MeshStandard/Basic/Lambert/Phong       → PBRMaterial (unlit per i Basic), texture canvas → DynamicTexture
//   - PointLight / SpotLight                 → PointLight / SpotLight Babylon (con ombra per la torcia)
//   - mesh con userData.skin (personaggi)    → Mesh con Skeleton: le ossa sono Object3D di three, copiate a ogni frame
// I contenuti statici (terreno, strade, edifici, vie ricostruite, arredo) non stanno nella scena three: bake()
// li converte una volta sola e li congela, e a ogni frame si sincronizzano solo i loro materiali.
// Gli oggetti rimossi dalla scena three vengono eliminati anche da Babylon. Le parti già riscritte in Babylon
// (cielo, acqua, erba, siepi, alberi, pioggia, fontana) non passano di qui.
import * as THREE from 'three';
import {
  Mesh, PBRMaterial, DynamicTexture, Texture, Color3, Matrix, Vector3, PointLight, SpotLight, Light,
  ShadowGenerator, MeshBuilder, SubMesh, MultiMaterial, ClusteredLightContainer, Frustum, Skeleton, Bone, VertexBuffer,
} from '@babylonjs/core';
import { puddleHook, puddleable } from './puddles.js';
import { E, pbr, Hook, geometryFrom, addCaster, removeCaster, addShadowGenerator } from './engine.js';

const WRAP = { [THREE.RepeatWrapping]: Texture.WRAP_ADDRESSMODE, [THREE.ClampToEdgeWrapping]: Texture.CLAMP_ADDRESSMODE, [THREE.MirroredRepeatWrapping]: Texture.MIRROR_ADDRESSMODE };
// le leggi di decadimento diverse da 2 (lampioni 1.6, torcia 1.4) sono riportate all'inverso del quadrato
// con un fattore che dà la stessa luce a questa distanza (m)
const DECAY_REF = 8;

// vernice delle auto: nell'alfa della texture della scocca c'è la maschera, il colore arriva dal vertice
export function carPaint(m) {
  new Hook(m, 'carpaint', {
    fragment: {
      CUSTOM_FRAGMENT_DEFINITIONS: 'float carPaintMask = 0.0;',
      // come lo shader three: la vernice (maschera = alpha dell'albedo) è più lucida e metallica del resto
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: `
        metallicRoughness.r = mix(0.05, 0.45, carPaintMask);
        metallicRoughness.g = mix(0.75, 0.32, carPaintMask);`,
      CUSTOM_FRAGMENT_UPDATE_ALBEDO: `
        #ifdef ALBEDO
          float paintMask = albedoTexture.a;
          carPaintMask = paintMask;
          #ifdef VERTEXCOLOR
            surfaceAlbedo = surfaceAlbedo / max(vColor.rgb, vec3(1e-4)) * mix(vec3(1.0), vColor.rgb, paintMask);
          #endif
        #endif`,
      CUSTOM_FRAGMENT_UPDATE_ALPHA: 'alpha = 1.0;',
    },
  });
  m.useAlphaFromAlbedoTexture = false;
  m.transparencyMode = PBRMaterial.PBRMATERIAL_OPAQUE;
}

export class Bridge {
  constructor() {
    this.recs = new Map();      // Object3D → record
    this.baked = new Map();     // Object3D → record degli oggetti statici convertiti una volta sola (bake)
    this.geos = new Map();      // BufferGeometry → { plain, colored } Geometry Babylon
    this.mats = new Map();      // Material → { m, last }
    this.texs = new Map();      // Texture → DynamicTexture/Texture
    this.frame = 0;
    this._tmp = new Float32Array(16);
    this._ma = new THREE.Matrix4(); this._mb = new THREE.Matrix4();
  }

  // ---------------------------------------------------------------- texture
  _tex(t, srgb = true) {
    if (!t) return null;
    let bt = this.texs.get(t);
    if (bt !== undefined) return bt;
    const img = t.image;
    const w = img && (img.width || img.videoWidth), h = img && (img.height || img.videoHeight);
    if (!img || !w || !h || (img.complete === false)) return null; // non ancora caricata: riprova al prossimo frame
    let canvas = img;
    if (!(img instanceof HTMLCanvasElement)) {
      canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0);
    }
    bt = new DynamicTexture(t.name || 'tex', canvas, E.scene, t.generateMipmaps !== false, Texture.TRILINEAR_SAMPLINGMODE);
    bt.update(t.flipY !== false, false);
    bt.wrapU = WRAP[t.wrapS] ?? Texture.CLAMP_ADDRESSMODE;
    bt.wrapV = WRAP[t.wrapT] ?? Texture.CLAMP_ADDRESSMODE;
    bt.uScale = t.repeat.x; bt.vScale = t.repeat.y;
    bt.uOffset = t.offset.x; bt.vOffset = t.offset.y;
    bt.anisotropicFilteringLevel = Math.min(8, t.anisotropy || 4);
    bt.gammaSpace = srgb && t.colorSpace !== THREE.LinearSRGBColorSpace;
    bt._threeVersion = t.version;
    this.texs.set(t, bt);
    return bt;
  }

  // ---------------------------------------------------------------- materiali
  _mat(src) {
    if (Array.isArray(src)) return src.map((s) => this._mat(s));
    const hit = this.mats.get(src);
    if (hit) return hit.m;
    if (src.userData.bjs) { this.mats.set(src, { m: src.userData.bjs, native: true }); return src.userData.bjs; }
    const basic = src.isMeshBasicMaterial || src.isLineBasicMaterial;
    const m = pbr(src.name || src.type, {
      roughness: src.roughness ?? (src.isMeshPhongMaterial ? 0.6 : 1),
      metallic: src.metalness ?? 0,
    });
    if (basic) m.unlit = true;
    if (src.side !== THREE.FrontSide) { m.backFaceCulling = false; m.twoSidedLighting = src.side === THREE.DoubleSide; }
    if (src.side === THREE.BackSide) { m.backFaceCulling = true; m.cullBackFaces = false; }
    m.disableDepthWrite = src.depthWrite === false;
    if (src.depthTest === false) m.depthFunction = 519; // ALWAYS
    if (src.polygonOffset) { m.zOffset = src.polygonOffsetFactor; m.zOffsetUnits = src.polygonOffsetUnits; }
    m.fogEnabled = src.fog !== false;
    const rec = { m, src, last: {}, pendingMap: !!src.map, pendingEm: !!src.emissiveMap };
    this.mats.set(src, rec);
    this._matMaps(rec);
    this._matParams(rec, true);
    if (src.userData.carpaint) carPaint(m);
    if (!basic && puddleable(src)) puddleHook(m); // suolo bagnato e pozzanghere quando piove
    if (src.userData.fogScale) new Hook(m, 'fogscale', { uniforms: { fogK: { value: src.userData.fogScale } }, vertex: { CUSTOM_VERTEX_MAIN_END: '#ifdef FOG\n  vFogDistance *= fogK;\n#endif' } }); // nebbia attenuata (monumenti lontani)
    return m;
  }

  _matMaps(rec) {
    const { m, src } = rec;
    if (rec.pendingMap) {
      const t = this._tex(src.map);
      if (t) {
        m.albedoTexture = t; rec.pendingMap = false;
        if (src.alphaTest > 0 || src.transparent) t.hasAlpha = true;
        this._alpha(rec);
      }
    }
    if (rec.pendingEm) { const t = this._tex(src.emissiveMap); if (t) { m.emissiveTexture = t; rec.pendingEm = false; } }
  }

  _alpha(rec) {
    const { m, src } = rec;
    const blend = src.transparent && (src.opacity < 1 || !!src.map);
    const test = src.alphaTest > 0;
    if (blend && test) m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATESTANDBLEND;
    else if (blend) m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    else if (test) m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST;
    else m.transparencyMode = src.transparent ? PBRMaterial.PBRMATERIAL_ALPHABLEND : PBRMaterial.PBRMATERIAL_OPAQUE;
    if (test) m.alphaCutOff = src.alphaTest;
    m.useAlphaFromAlbedoTexture = !!src.map && (blend || test) && !src.userData.carpaint;
  }

  // parametri che il gioco cambia a runtime: colore, emissione, opacità
  _matParams(rec, force) {
    const { m, src, last } = rec;
    const c = src.color;
    if (c && (force || last.r !== c.r || last.g !== c.g || last.b !== c.b)) {
      last.r = c.r; last.g = c.g; last.b = c.b;
      m.albedoColor.set(c.r, c.g, c.b);
    }
    const e = src.emissive;
    if (e) {
      const k = src.emissiveIntensity ?? 1;
      if (force || last.er !== e.r || last.eg !== e.g || last.eb !== e.b || last.ek !== k) {
        last.er = e.r; last.eg = e.g; last.eb = e.b; last.ek = k;
        m.emissiveColor.set(e.r * k, e.g * k, e.b * k);
      }
    }
    if (force || last.op !== src.opacity || last.tr !== src.transparent) {
      const modeChange = last.tr !== src.transparent || (last.op === 1) !== (src.opacity === 1);
      last.op = src.opacity; last.tr = src.transparent;
      m.alpha = src.transparent ? src.opacity : 1;
      if (modeChange || force) this._alpha(rec);
    }
    if (src.map && !rec.pendingMap) {
      const bt = this.texs.get(src.map);
      if (bt && bt._threeVersion !== src.map.version) { bt._threeVersion = src.map.version; if (bt.update) bt.update(src.map.flipY !== false, false); }
    }
  }

  // ---------------------------------------------------------------- geometrie
  _geo(g, colors) {
    let e = this.geos.get(g);
    if (!e) { e = {}; this.geos.set(g, e); }
    const key = colors ? 'colored' : 'plain';
    if (!e[key]) e[key] = geometryFrom(g, colors);
    return e[key];
  }

  // ---------------------------------------------------------------- creazione dei nodi
  _create(o) {
    if (o.isInstancedMesh || o.isMesh) return this._mesh(o);
    if (o.isLineSegments || o.isLine) return this._lines(o);
    if (o.isPointLight || o.isSpotLight) return this._light(o);
    return null;
  }

  _mesh(o) {
    const g = o.geometry;
    if (!g || !g.attributes.position || g.isInstancedBufferGeometry) return { skip: true };
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const colors = mats.some((m) => m.vertexColors) && !!g.attributes.color;
    const m = new Mesh(o.name || 'mesh', E.scene);
    // le thin instance tengono i loro buffer sulla geometria: le InstancedMesh ne hanno una propria
    // le thin instance e le mesh con scheletro tengono i loro buffer sulla geometria: ne hanno una propria
    (o.isInstancedMesh || o.userData.skin ? geometryFrom(g, colors) : this._geo(g, colors)).applyToMesh(m);
    m.isPickable = false;
    m.layerMask = E.MAIN_LAYER;
    if (Array.isArray(o.material)) {
      const mm = new MultiMaterial('mm', E.scene);
      mm.subMaterials = this._mat(o.material);
      m.material = mm;
      m.subMeshes = [];
      const total = m.getTotalVertices();
      for (const gr of g.groups) new SubMesh(gr.materialIndex, 0, total, gr.start, gr.count, m);
    } else m.material = this._mat(o.material);
    m.useVertexColors = colors;
    m.receiveShadows = !!o.receiveShadow;
    if (o.frustumCulled === false) m.alwaysSelectAsActiveMesh = true;
    if (o.renderOrder) m.alphaIndex = o.renderOrder;
    const rec = { kind: 'mesh', node: m, matrix: new Matrix(), last: new Float64Array(16).fill(NaN), static: false };
    if (o.isInstancedMesh) {
      rec.inst = { version: -1, colorVersion: -1, count: -1 };
      this._instances(o, rec);
    }
    if (o.userData.skin) this._skeleton(o, rec);
    if (o.castShadow) { addCaster(m); rec.caster = true; }
    return rec;
  }

  // scheletro Babylon con un osso radice per ogni Object3D di userData.skin.bones; il legame (bind) è l'identità,
  // perché a ogni frame la matrice dell'osso è già quella di skinning: mondo della mesh⁻¹ · mondo dell'osso · inversa di riposo
  _skeleton(o, rec) {
    const m = rec.node, g = o.geometry, S = o.userData.skin;
    m.setVerticesData(VertexBuffer.MatricesIndicesKind, Float32Array.from(g.attributes.skinIndex.array), false, 4);
    m.setVerticesData(VertexBuffer.MatricesWeightsKind, Float32Array.from(g.attributes.skinWeight.array), false, 4);
    const sk = new Skeleton('skel', 'skel' + (Bridge._skId = (Bridge._skId || 0) + 1), E.scene);
    rec.bones = S.bones.map((b, i) => new Bone('b' + i, sk, null, Matrix.Identity(), Matrix.Identity(), Matrix.Identity(), i));
    m.numBoneInfluencers = 4;
    m.skeleton = sk;
    m.alwaysSelectAsActiveMesh = true; // il riquadro di riposo non segue le pose
    rec.skel = sk; rec.skin = S;
  }

  _pose(o, rec) {
    const inv = this._ma.copy(o.matrixWorld).invert(), M = this._mb, S = rec.skin;
    for (let i = 0; i < rec.bones.length; i++) {
      M.multiplyMatrices(inv, S.bones[i].matrixWorld).multiply(S.inverses[i]);
      Matrix.FromArrayToRef(M.elements, 0, rec.bones[i].getLocalMatrix());
      rec.bones[i].markAsDirty();
    }
  }

  _instances(o, rec) {
    const m = rec.node, I = rec.inst;
    if (I.version !== o.instanceMatrix.version) {
      I.version = o.instanceMatrix.version;
      m.thinInstanceSetBuffer('matrix', new Float32Array(o.instanceMatrix.array), 16, false);
      I.count = -1;
    }
    if (o.instanceColor && I.colorVersion !== o.instanceColor.version) {
      I.colorVersion = o.instanceColor.version;
      const src = o.instanceColor.array, n = src.length / 3, col = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { col[i * 4] = src[i * 3]; col[i * 4 + 1] = src[i * 3 + 1]; col[i * 4 + 2] = src[i * 3 + 2]; col[i * 4 + 3] = 1; }
      m.thinInstanceSetBuffer('color', col, 4, false);
    }
    if (I.count !== o.count) {
      I.count = o.count;
      m.thinInstanceCount = o.count;
      m.thinInstanceRefreshBoundingInfo(false);
    }
  }

  _lines(o) {
    const p = o.geometry.attributes.position, idx = o.geometry.index;
    const lines = [];
    const v = (i) => new Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const n = idx ? idx.count : p.count;
    const at = (k) => (idx ? idx.getX(k) : k);
    if (o.isLineSegments) for (let k = 0; k + 1 < n; k += 2) lines.push([v(at(k)), v(at(k + 1))]);
    else { const L = []; for (let k = 0; k < n; k++) L.push(v(at(k))); lines.push(L); }
    const m = MeshBuilder.CreateLineSystem(o.name || 'lines', { lines }, E.scene);
    const c = o.material.color;
    m.color = new Color3(c.r, c.g, c.b);
    m.isPickable = false;
    m.layerMask = E.MAIN_LAYER;
    return { kind: 'mesh', node: m, matrix: new Matrix(), last: new Float64Array(16).fill(NaN), lines: true };
  }

  _light(o) {
    const sc = E.scene;
    let L;
    if (o.isSpotLight) {
      L = new SpotLight(o.name || 'spot', new Vector3(), new Vector3(0, -1, 0), o.angle * 2, 1, sc);
      L.innerAngle = o.angle * 2 * (1 - o.penumbra);
      L.renderPriority = 9;
    } else {
      L = new PointLight(o.name || 'point', new Vector3(), sc);
      L.renderPriority = o.userData.priority ?? 5;
    }
    L.falloffType = o.castShadow ? Light.FALLOFF_GLTF : Light.FALLOFF_DEFAULT;
    L.range = o.distance > 0 ? o.distance : Number.MAX_VALUE;
    L.diffuse = new Color3(o.color.r, o.color.g, o.color.b);
    L.specular = L.diffuse.clone();
    const decayK = o.decay === 2 ? 1 : Math.pow(DECAY_REF, 2 - o.decay);
    const rec = { kind: 'light', node: L, decayK, lastI: NaN };
    if (o.castShadow) {
      const sg = new ShadowGenerator(o.shadow?.mapSize?.x || 1024, L);
      sg.usePercentageCloserFiltering = true;
      sg.filteringQuality = ShadowGenerator.QUALITY_LOW;
      sg.bias = 0.0008; sg.normalBias = 0.02;
      L.shadowMinZ = o.shadow?.camera?.near ?? 0.3;
      L.shadowMaxZ = o.distance || 40;
      // solo i caster nel cono della luce, e nessuno a luce spenta (le render target non scartano da sole)
      const list = [], planes = Frustum.GetPlanes(sg.getTransformMatrix());
      sg.getShadowMap().getCustomRenderList = (layer, all, n) => {
        list.length = 0;
        if (L.intensity <= 0) return list;
        Frustum.GetPlanesToRef(sg.getTransformMatrix(), planes);
        for (let i = 0; i < n; i++) { const mesh = all[i]; if (mesh.isEnabled() && mesh.isInFrustum(planes)) list.push(mesh); }
        return list;
      };
      addShadowGenerator(sg);
      rec.sg = sg;
    } else {
      // tutte le altre luci (lampioni, ceri, lanterne, fari) stanno in un contenitore a cluster: per i materiali
      // contano come una luce sola (in WebGL2 ogni luce occupa un uniform block e il vertex shader ne ha al più 12)
      if (!E.cluster) {
        E.cluster = new ClusteredLightContainer('cluster', [], sc);
        E.cluster.maxRange = 60;
        E.cluster.renderPriority = 9;
      }
      if (ClusteredLightContainer.IsLightSupported(L)) { E.cluster.addLight(L); rec.clustered = true; }
    }
    return rec;
  }

  // ---------------------------------------------------------------- sincronizzazione
  /** allinea la copia Babylon alla scena three: da chiamare una volta per frame prima del rendering */
  sync(root) {
    root.updateMatrixWorld();
    this.frame++;
    this._visit(root, true);
    for (const [o, rec] of this.recs) if (rec.seen !== this.frame) { this._dispose(rec); this.recs.delete(o); }
    for (const rec of this.mats.values()) {
      if (rec.native) continue;
      if (rec.pendingMap || rec.pendingEm) this._matMaps(rec);
      this._matParams(rec, false);
    }
  }

  _visit(o, parentVis) {
    const vis = parentVis && o.visible;
    if ((o.isMesh || o.isLine || o.isLight) && !this.baked.has(o)) {
      let rec = this.recs.get(o);
      if (!rec && vis && !o.isDirectionalLight && !o.isHemisphereLight && !o.isAmbientLight) {
        rec = this._create(o) || { skip: true };
        this.recs.set(o, rec);
      }
      if (rec) { rec.seen = this.frame; if (!rec.skip) this._update(o, rec, vis); }
    }
    const ch = o.children;
    for (let i = 0; i < ch.length; i++) this._visit(ch[i], vis);
  }

  _update(o, rec, vis) {
    if (rec.kind === 'light') {
      const L = rec.node, e = o.matrixWorld.elements;
      L.position.set(e[12], e[13], e[14]);
      if (o.isSpotLight) {
        o.target.updateMatrixWorld();
        const t = o.target.matrixWorld.elements;
        L.direction.set(t[12] - e[12], t[13] - e[13], t[14] - e[14]).normalize();
        L.angle = o.angle * 2; L.innerAngle = o.angle * 2 * (1 - o.penumbra);
      }
      L.diffuse.set(o.color.r, o.color.g, o.color.b);
      L.specular.copyFrom(L.diffuse);
      const I = vis ? o.intensity * rec.decayK : 0;
      if (I !== rec.lastI) { rec.lastI = I; L.intensity = I; }
      return;
    }
    const m = rec.node;
    if (m.isEnabled(false) !== vis) m.setEnabled(vis);
    if (!vis) return;
    const e = o.matrixWorld.elements, last = rec.last;
    let changed = false;
    for (let i = 0; i < 16; i++) if (last[i] !== e[i]) { changed = true; break; }
    if (changed) {
      last.set(e);
      Matrix.FromArrayToRef(e, 0, rec.matrix);
      m.freezeWorldMatrix(rec.matrix);
      m._worldMatrixDeterminantIsDirty = true;
    }
    if (rec.inst) this._instances(o, rec);
    if (rec.skin) this._pose(o, rec);
  }

  _dispose(rec) {
    if (rec.skip) return;
    if (rec.kind === 'light') {
      if (rec.sg) { rec.sg.dispose(); E.shadowGens.splice(E.shadowGens.indexOf(rec.sg), 1); }
      if (rec.clustered) E.cluster.removeLight(rec.node);
      rec.node.dispose(); return;
    }
    if (rec.caster) removeCaster(rec.node);
    if (rec.skel) { rec.skel.dispose(); rec.node.geometry?.dispose(); }
    rec.node.dispose(false, false); // geometria e materiale possono essere condivisi
  }

  // ---------------------------------------------------------------- contenuti statici
  /**
   * Converte una volta sola un oggetto three che non si muove più (con tutti i figli): le mesh Babylon nascono
   * con la matrice mondo congelata e non vengono più visitate a ogni frame. I materiali restano sincronizzati
   * (colore, emissione, opacità possono ancora cambiare). L'oggetto non va aggiunto alla scena three: se tra i
   * figli ci sono luci, il gruppo (svuotato delle mesh) viene aggiunto a `scene`, così le luci restano vive.
   * Gli oggetti nascosti al momento del bake vengono scartati.
   */
  bake(root, scene) {
    if (scene && scene.real) scene = scene.real; // scena "statica" (vedi staticScene)
    root.updateMatrixWorld(true);
    const done = [];
    let lights = false;
    const visit = (o, vis) => {
      vis = vis && o.visible;
      if (o.isLight) { lights = true; return; }
      if ((o.isMesh || o.isLine) && vis) {
        const rec = this._create(o);
        if (rec && !rec.skip) {
          Matrix.FromArrayToRef(o.matrixWorld.elements, 0, rec.matrix);
          rec.node.freezeWorldMatrix(rec.matrix);
          rec.node._worldMatrixDeterminantIsDirty = true;
          if (rec.inst) this._instances(o, rec);
          rec.node.doNotSyncBoundingInfo = !rec.inst;
          this.baked.set(o, rec);
        }
        done.push(o);
      }
      for (const c of o.children) visit(c, vis);
    };
    visit(root, true);
    if (lights && scene) {
      const hasLight = (o) => o.isLight || o.children.some(hasLight);
      for (const o of done) if (o !== root && !hasLight(o)) o.removeFromParent(); // con luci figlie resta, ma sync la salta
      if (!done.includes(root)) scene.add(root);
    }
    return root;
  }

  /** finta scena da passare ai costruttori di contenuti statici: add() congela invece di aggiungere */
  staticScene(scene) { return { real: scene, add: (...objs) => { for (const o of objs) this.bake(o, scene); } }; }

  /** mesh Babylon corrispondente a un oggetto three (se già creata) */
  nodeOf(o) { const r = this.recs.get(o) || this.baked.get(o); return r && !r.skip ? r.node : null; }

  /** tutte le mesh Babylon create finora (per le maschere fuori schermo) */
  meshes() {
    const out = [];
    for (const r of this.recs.values()) if (r.kind === 'mesh' && !r.lines) out.push(r.node);
    for (const r of this.baked.values()) if (r.kind === 'mesh' && !r.lines) out.push(r.node);
    return out;
  }

  stats() {
    let meshes = 0, lights = 0;
    for (const r of this.recs.values()) { if (r.kind === 'mesh') meshes++; else if (r.kind === 'light') lights++; }
    return { meshes, lights, baked: this.baked.size, materials: this.mats.size, textures: this.texs.size };
  }
}
