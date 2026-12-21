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
  ShadowGenerator, MeshBuilder, SubMesh, MultiMaterial, ClusteredLightContainer, Frustum, Skeleton, Bone, VertexBuffer, Geometry,
} from '@babylonjs/core';
import { puddleHook, puddleable } from './puddles.js';
import { surfaceHook, HeightField } from './surface.js';
import { roadHook } from './asphalt.js';
import { E, pbr, Hook, geometryFrom, packAttributes, addCaster, removeCaster, addShadowGenerator, FAR_FOG } from './engine.js';
import { GeoStore } from './geostore.js';
import { prof } from './profiler.js';

// riquadri delle mesh statiche fuse e distanze massime di disegno: oltre FAR_FOG.far (engine.js) la nebbia lontana copre già tutto
// (il riquadro si scarta quando il suo centro è oltre CHUNK_FAR: il bordo più vicino è a CHUNK_FAR - CHUNK·0.71)
const CHUNK = 300, CHUNK_FAR = 470, INST_FAR = 300, SHADOW_CELL = 150, LINE_CELL = 120, LINE_FAR = 330;
// distanza di disegno di un pezzo statico: oltre FAR_FOG.far la nebbia copre tutto, e Babylon misura dal centro della
// sfera di contorno, quindi basta nebbia piena + raggio (+ FOG_PAD), mai oltre CHUNK_FAR (il caso peggiore di un riquadro pieno)
const FOG_PAD = 15;
// residenza in GPU dei pezzi statici, relativa alla loro distanza di disegno: si ricaricano RES_PRE metri prima di
// diventare visibili, si scaricano oltre RES_HYST (il margine evita il va e vieni al confine). I proxy d'ombra hanno
// SHADOW_PAD in più: un oggetto appena oltre la nebbia può gettare un'ombra lunga verso la camera (sole basso).
// Letture: lotti di RES_BATCH record per transazione, RES_READS transazioni in volo; caricamenti in GPU fino a
// RES_UPLOAD_BYTES per frame (almeno uno), perché un pezzo di centro paese può pesare parecchi MB
// frame di quiete dopo i quali un materiale modificato torna congelato (vedi freezeMaterials)
const FREEZE_QUIET = 30;
const RES_PRE = 60, RES_HYST = 120, SHADOW_PAD = 100, RES_BATCH = 16, RES_READS = 2, RES_UPLOAD_BYTES = 3 << 20;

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
    this.imgs = new WeakMap();  // immagine/canvas → [DynamicTexture per combinazione mipmap/flipY]: una sola copia in GPU
    this.texBases = [];         // le DynamicTexture con un canvas proprio (vedi _freeCanvas)
    this.frame = 0;
    this._tmp = new Float32Array(16);
    this._ma = new THREE.Matrix4(); this._mb = new THREE.Matrix4();
    this.pendMerge = [];        // mesh statiche in attesa di essere fuse (_flushMerge)
    this.keep = null;           // Set di mesh statiche da non fondere con altre
    this.heights = new HeightField(); // quote dei pezzi fusi, per la mappa d'occlusione (surface.js)
    this.parts = new Map();     // mesh statica tenuta a parte → nodi Babylon dei suoi riquadri
    this.instCull = [];         // InstancedMesh statiche numerose: si disegnano solo le istanze vicine (_cullInstances)
    this.toFree = [];           // mesh statiche i cui dati di vertice in RAM non servono più dopo l'upload (vedi freeCpuData)
    this.cpuFree = false;
    this.store = new GeoStore(); // geometrie dei riquadri non residenti, su disco (vedi _residency)
    this.stream = [];           // riquadri statici che possono uscire dalla GPU: { node, id, c, res, stored, loading }
    this.streamReady = [];      // riquadri letti dal disco, in attesa di tornare in GPU
    this.streamReads = 0;
    this._cullAt = null;
  }

  // ---------------------------------------------------------------- texture
  _tex(t, srgb = true) {
    if (!t) return null;
    let bt = this.texs.get(t);
    if (bt !== undefined) return bt;
    const img = t.image;
    const mip = t.generateMipmaps !== false, flip = t.flipY !== false, slot = (mip ? 1 : 0) + (flip ? 2 : 0);
    // i clone di three (stessa immagine, altro repeat/offset) condividono la texture in GPU: qui ne nasce solo un
    // involucro Babylon coi suoi parametri di campionamento (wrap e anisotropia si impostano a ogni bind)
    const base = img && this.imgs.get(img)?.[slot];
    if (base) {
      const it = base.getInternalTexture();
      it.incrementReferences();
      bt = new Texture(null, E.scene, { internalTexture: it, noMipmap: !mip, samplingMode: Texture.TRILINEAR_SAMPLINGMODE });
      bt._base = base;
    } else {
      const w = img && (img.width || img.videoWidth), h = img && (img.height || img.videoHeight);
      if (!img || !w || !h || (img.complete === false)) return null; // non ancora caricata: riprova al prossimo frame
      let canvas = img;
      if (!(img instanceof HTMLCanvasElement)) {
        canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0);
      }
      bt = new DynamicTexture(t.name || 'tex', canvas, E.scene, mip, Texture.TRILINEAR_SAMPLINGMODE);
      bt.update(flip, false);
      let e = this.imgs.get(img); if (!e) this.imgs.set(img, (e = []));
      e[slot] = bt;
      this.texBases.push(bt);
      if (this.cpuFree) this._freeCanvas(bt);
    }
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
      noEnv: basic || src.userData.noEnv, // unlit: nessuna luce, nessun riflesso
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
    if (src.userData.road) roadHook(m, src.userData.road); // asfalto e segnaletica
    if (!basic) surfaceHook(m, { aoOnly: !!src.userData.road }); // micro-dettaglio e occlusione dalla mappa in pianta (surface.js)
    if (!basic && puddleable(src)) puddleHook(m); // suolo bagnato e pozzanghere quando piove (dopo surfaceHook: ne usa sfRC)
    if (src.userData.fogScale) new Hook(m, 'fogscale', { uniforms: { fogK: { value: src.userData.fogScale } }, vertex: { CUSTOM_VERTEX_MAIN_END: '#ifdef FOG\n  vFogDistance *= fogK;\n#endif' } }); // nebbia attenuata (monumenti lontani)
    return m;
  }

  _matMaps(rec) {
    const { m, src } = rec;
    if (rec.pendingMap) {
      const t = this._tex(src.map);
      if (t) {
        this._touch(rec);
        m.albedoTexture = t; rec.pendingMap = false;
        if (src.alphaTest > 0 || src.transparent) t.hasAlpha = true;
        this._alpha(rec);
      }
    }
    if (rec.pendingEm) { const t = this._tex(src.emissiveMap); if (t) { this._touch(rec); m.emissiveTexture = t; rec.pendingEm = false; } }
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
      this._touch(rec);
      m.albedoColor.set(c.r, c.g, c.b);
    }
    const e = src.emissive;
    if (e) {
      const k = src.emissiveIntensity ?? 1;
      if (force || last.er !== e.r || last.eg !== e.g || last.eb !== e.b || last.ek !== k) {
        last.er = e.r; last.eg = e.g; last.eb = e.b; last.ek = k;
        this._touch(rec);
        m.emissiveColor.set(e.r * k, e.g * k, e.b * k);
      }
    }
    if (force || last.op !== src.opacity || last.tr !== src.transparent) {
      const modeChange = last.tr !== src.transparent || (last.op === 1) !== (src.opacity === 1);
      last.op = src.opacity; last.tr = src.transparent;
      this._touch(rec);
      m.alpha = src.transparent ? src.opacity : 1;
      if (modeChange || force) this._alpha(rec);
    }
    if (src.map && !rec.pendingMap) {
      const bt = this.texs.get(src.map);
      if (bt && bt._threeVersion !== src.map.version) {
        bt._threeVersion = src.map.version;
        const b = bt._base || bt; // l'aggiornamento va alla texture condivisa: tutti i clone vedono la stessa immagine
        if (b._canvasFreed) console.warn('bridge: texture ridisegnata dopo il rilascio del canvas, ignorata:', src.map.name || b.name);
        else if (b.update) b.update(src.map.flipY !== false, false);
      }
    }
  }

  // ---------------------------------------------------------------- geometrie
  _geo(g, colors) {
    let e = this.geos.get(g);
    if (!e) { e = {}; this.geos.set(g, e); }
    const key = colors ? 'colored' : 'plain';
    if (!e[key]) { e[key] = geometryFrom(g, colors); e[key]._src = g; e[key]._srcKey = key; }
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
    if (!rec.clustered) this._thawAll(); // una luce "vera" in più cambia i define dei materiali (vedi freezeMaterials)
    return rec;
  }

  // ---------------------------------------------------------------- sincronizzazione
  /** allinea la copia Babylon alla scena three: da chiamare una volta per frame prima del rendering */
  sync(root) {
    root.updateMatrixWorld();
    this.frame++;
    if (this.pendMerge.length) this._flushMerge();
    if (this.cpuFree && this.toFree.length) this._freeCpu();
    let t = performance.now();
    this._visit(root, true);
    this._cullInstances();
    prof.async('bridge.sync: visita della scena', performance.now() - t);
    t = performance.now();
    this._residency();
    prof.async('bridge.sync: residenza (upload in GPU)', performance.now() - t);
    for (const [o, rec] of this.recs) if (rec.seen !== this.frame) { this._dispose(rec); this.recs.delete(o); }
    for (const rec of this.mats.values()) {
      if (rec.native) continue;
      rec.changed = false;
      if (rec.pendingMap || rec.pendingEm) this._matMaps(rec);
      this._matParams(rec, false);
      // fermo da FREEZE_QUIET frame: di nuovo congelato (vedi freezeMaterials)
      if (this.freeze && !rec.changed && !rec.m.checkReadyOnlyOnce && (rec.quiet = (rec.quiet || 0) + 1) > FREEZE_QUIET) rec.m.checkReadyOnlyOnce = true; // anche i materiali nati dopo
    }
  }

  /**
   * Materiali congelati: Babylon ricontrolla a ogni frame, per ogni submesh, se il materiale è pronto (define, texture,
   * luci) e riscrive i suoi parametri nell'uniform buffer; sono due terzi del tempo CPU di rendering (52 → 19 ms in
   * auto). Congelati saltano entrambe le cose; luci, nebbia e uniform dei plugin (pozzanghere, asfalto, nebbia lontana)
   * si aggiornano comunque a ogni cambio di materiale fra una draw call e l'altra. Chi li modifica passa da _touch, che
   * li scongela prima del cambio (i setter di Babylon li marcano da ricontrollare); tornano congelati dopo FREEZE_QUIET
   * frame fermi. Si usa checkReadyOnlyOnce direttamente: freeze()/unfreeze() chiamano markDirty, che scorre tutte le mesh.
   */
  freezeMaterials() {
    this.freeze = true;
    for (const rec of this.mats.values()) if (!rec.native) { rec.quiet = 0; rec.m.checkReadyOnlyOnce = true; }
  }

  /** il bridge sta per modificare il materiale: va scongelato prima, perché il cambio si veda */
  _touch(rec) {
    rec.changed = true; rec.quiet = 0;
    if (this.freeze) { const k = rec.m.name || '?'; (this.touches ||= new Map()).set(k, (this.touches.get(k) || 0) + 1); } // per il profilo
    if (rec.m.checkReadyOnlyOnce) rec.m.checkReadyOnlyOnce = false;
  }

  /** luci aggiunte o tolte cambiano i define dei materiali vicini: tutti scongelati finché non si riassestano */
  _thawAll() {
    if (!this.freeze) return;
    for (const rec of this.mats.values()) if (!rec.native) this._touch(rec);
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
      if (rec.sg || !rec.clustered) this._thawAll(); // le luci nel cluster contano come una sola: non cambiano i define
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
        if (this._mergeable(o)) this.pendMerge.push(o); // unite al prossimo sync (vedi _flushMerge)
        else if (o.isLine) this._bakeLines(o);
        else this._bakeOne(o);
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

  _bakeOne(o, cull = false) {
    const rec = this._create(o);
    if (!rec || rec.skip) return null;
    Matrix.FromArrayToRef(o.matrixWorld.elements, 0, rec.matrix);
    rec.node.freezeWorldMatrix(rec.matrix);
    rec.node._worldMatrixDeterminantIsDirty = true;
    if (rec.inst) this._instances(o, rec);
    rec.node.doNotSyncBoundingInfo = !rec.inst;
    // oltre questa distanza la nebbia li ha già cancellati. Babylon misura dal centro della sfera di contorno: i pezzi
    // molto più grandi di un riquadro (i triangoli del prato di base attraversano tutta la mappa) non si scartano mai
    const r = rec.node.getBoundingInfo().boundingSphere.radiusWorld;
    // i materiali senza nebbia (fog: false) non hanno la nebbia lontana: per loro resta il limite del riquadro pieno
    const fogged = !(Array.isArray(o.material) ? o.material : [o.material]).some((mt) => mt.fog === false);
    if (cull && r < CHUNK) { rec.node._far = fogged ? Math.min(CHUNK_FAR, FAR_FOG.far + r + FOG_PAD) : CHUNK_FAR; rec.node.addLODLevel(rec.node._far, null); }
    if (!rec.inst && !rec.skel) this.toFree.push(rec.node); // le thin instance ricalcolano il contorno dalle posizioni: restano
    if (rec.inst && o.count > 50) this.instCull.push({ o, rec, all: new Float32Array(o.instanceMatrix.array), cols: o.instanceColor ? new Float32Array(o.instanceColor.array) : null, n: o.count });
    this.baked.set(o, rec);
    return rec;
  }

  /**
   * firma di un materiale statico: molti moduli creano materiali identici ciascuno per conto suo, e fondendoli
   * le draw call si dimezzano. Restano unici quelli che possono cambiare (trasparenti, con userData, shader propri).
   */
  _matSig(m, noColor = false) {
    const plain = { MeshStandardMaterial: 1, MeshBasicMaterial: 1, MeshLambertMaterial: 1, MeshPhongMaterial: 1 };
    if (!plain[m.type] || m.transparent || Object.keys(m.userData).length || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return m.uuid;
    const c = (x) => (x ? x.getHexString() : '-'), t = (x) => (x ? x.uuid : '-');
    return [m.type, m.name, noColor ? 'vc' + puddleable(m) : c(m.color), c(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, t(m.map), t(m.emissiveMap), t(m.normalMap), t(m.roughnessMap),
      t(m.aoMap), t(m.alphaMap), t(m.bumpMap), m.opacity, m.alphaTest, m.side, m.vertexColors, m.depthWrite, m.depthTest, m.flatShading, m.polygonOffset,
      m.polygonOffsetFactor, m.polygonOffsetUnits, m.fog, m.toneMapped, m.wireframe, m.blending].join('|');
  }

  /**
   * linee statiche (cavi, bordi): un LineSystem per riquadro di LINE_CELL metri, in coordinate mondo, scartato oltre
   * LINE_FAR. Le linee non ricevono la nebbia lontana (non sono PBR): senza scarto resterebbero sospese nella nebbia.
   */
  _bakeLines(o) {
    const p = o.geometry.attributes.position, idx = o.geometry.index, M = o.matrixWorld.elements;
    const n = idx ? idx.count : p.count, at = (k) => (idx ? idx.getX(k) : k);
    const v = (i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return new Vector3(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); };
    const segs = [];
    if (o.isLineSegments) for (let k = 0; k + 1 < n; k += 2) segs.push([v(at(k)), v(at(k + 1))]);
    else for (let k = 0; k + 1 < n; k++) segs.push([v(at(k)), v(at(k + 1))]);
    const cells = new Map();
    for (const sg of segs) {
      const key = Math.floor((sg[0].x + sg[1].x) / 2 / LINE_CELL) + ',' + Math.floor((sg[0].z + sg[1].z) / 2 / LINE_CELL);
      (cells.get(key) || cells.set(key, []).get(key)).push(sg);
    }
    const c = o.material.color;
    for (const lines of cells.values()) {
      const m = MeshBuilder.CreateLineSystem(o.name || 'lines', { lines }, E.scene);
      m.color = new Color3(c.r, c.g, c.b);
      m.isPickable = false;
      m.layerMask = E.MAIN_LAYER;
      m.freezeWorldMatrix();
      m.addLODLevel(LINE_FAR, null);
      this.baked.set({ lineCell: true }, { kind: 'mesh', node: m, lines: true });
      this.toFree.push(m);
    }
    this.baked.set(o, { skip: true }); // così sync non la ricrea, se il gruppo resta in scena per le sue luci
  }

  /** mesh statiche semplici: verranno fuse con le altre dello stesso materiale */
  _mergeable(o) {
    const g = o.geometry, mat = o.material;
    return o.isMesh && !o.isInstancedMesh && !o.userData.skin && !Array.isArray(mat) && o.frustumCulled !== false &&
      g?.attributes?.position && !g.isInstancedBufferGeometry && !Object.keys(g.morphAttributes || {}).length &&
      g.drawRange.start === 0 && g.drawRange.count === Infinity;
  }

  /**
   * Il paese è fatto di migliaia di mesh statiche piccole (facciate, cornici, auto, arredo): ognuna è una draw call,
   * e sulle GPU integrate il costo per draw call (validazione di ANGLE, binding dei materiali) domina il frame.
   * Qui le mesh con lo stesso materiale e le stesse ombre si fondono in una sola, in coordinate mondo, divise in
   * riquadri di CHUNK metri: meno draw call, e i riquadri fuori vista o oltre la nebbia si scartano interi.
   * Le mesh in `keep` (superfici dell'erba, servono singolarmente alla maschera) si dividono a riquadri ma non si fondono.
   */
  _flushMerge() {
    const list = this.pendMerge; this.pendMerge = [];
    const T0 = performance.now(), st = (this.mergeStats ||= []);
    const groups = new Map(), N3 = new THREE.Matrix3();
    for (const o of list) {
      const g = o.geometry, mat = o.material, names = Object.keys(g.attributes).sort();
      // materiali semplici: il colore passa nei vertici, così quelli che differiscono solo per il colore si fondono
      const tint = this._matSig(mat) !== mat.uuid;
      const colors = !tint && !!(mat.vertexColors && g.attributes.color);
      const own = names.filter((n) => n !== 'color' || colors);
      const sig = own.map((n) => { const a = g.attributes[n]; return n + a.itemSize + (a.normalized ? 'n' : '') + a.array.constructor.name; }).join(',');
      const keep = this.keep?.has(o);
      const msig = this._matSig(mat, tint);
      const key = (keep ? 'k' + o.id : '') + '|' + msig + '|' + o.castShadow + o.receiveShadow + '|' + (o.renderOrder || 0) + '|' + sig;
      let G = groups.get(key);
      if (!G) {
        let gm = mat;
        if (tint) {
          const tm = (this.tintMats ||= new Map());
          if (!tm.has(msig)) { const cm = mat.clone(); cm.color.setRGB(1, 1, 1); cm.vertexColors = true; if (!puddleable(mat)) cm.userData.dry = true; tm.set(msig, cm); }
          gm = tm.get(msig);
        }
        groups.set(key, (G = { cells: new Map(), names: own, o, mat: gm, keep, tint }));
      }
      // triangoli per riquadro (dal baricentro in coordinate mondo)
      const pos = g.attributes.position, idx = g.index, nTri = Math.floor((idx ? idx.count : pos.count) / 3), M = o.matrixWorld.elements;
      const ia = idx ? idx.array : null, pa = pos.isInterleavedBufferAttribute ? null : pos.array;
      const cellOf = new Int32Array(nTri); let single = true, c0;
      for (let t = 0; t < nTri; t++) {
        let x = 0, y = 0, z = 0;
        for (let k = 0; k < 3; k++) {
          const v = ia ? ia[t * 3 + k] : t * 3 + k;
          if (pa) { x += pa[v * 3]; y += pa[v * 3 + 1]; z += pa[v * 3 + 2]; } else { x += pos.getX(v); y += pos.getY(v); z += pos.getZ(v); }
        }
        const wx = (M[0] * x + M[4] * y + M[8] * z) / 3 + M[12], wz = (M[2] * x + M[6] * y + M[10] * z) / 3 + M[14];
        const c = (Math.floor(wx / CHUNK) + 5000) * 10000 + Math.floor(wz / CHUNK) + 5000;
        cellOf[t] = c; if (t === 0) c0 = c; else if (c !== c0) single = false;
      }
      const byCell = new Map();
      if (single) byCell.set(c0, null);
      else for (let t = 0; t < nTri; t++) { let a = byCell.get(cellOf[t]); if (!a) byCell.set(cellOf[t], (a = [])); a.push(t); }
      for (const [c, tris] of byCell) { let a = G.cells.get(c); if (!a) G.cells.set(c, (a = [])); a.push({ o, tris, nTri }); }
    }
    const shadow = new Map();
    for (const G of groups.values()) {
      const nodes = [];
      for (const pieces of G.cells.values()) {
        // dimensioni del pezzo fuso
        let nv = 0, ni = 0;
        const plans = pieces.map(({ o, tris, nTri }) => {
          const g = o.geometry, idx = g.index?.array, pos = g.attributes.position;
          const vi = (t, k) => (idx ? idx[t * 3 + k] : t * 3 + k);
          let used;
          if (!tris) { used = null; nv += pos.count; ni += nTri * 3; return { o, tris, nTri, used, vi, n: pos.count }; }
          // indici locali del pezzo, con un'unica tabella di appoggio (riazzerata dopo l'uso)
          if (!this._remap || this._remap.length < pos.count) this._remap = new Int32Array(Math.max(pos.count, 1 << 16)).fill(-1);
          const R = this._remap, loc = new Uint32Array(tris.length * 3); used = [];
          let q = 0;
          for (const t of tris) for (let k = 0; k < 3; k++) { const v = vi(t, k); if (R[v] < 0) { R[v] = used.length; used.push(v); } loc[q++] = R[v]; }
          for (const v of used) R[v] = -1;
          nv += used.length; ni += tris.length * 3;
          return { o, tris, nTri, used, loc, vi, n: used.length };
        });
        const out = {};
        if (G.tint) out.color = new Float32Array(nv * 3);
        for (const n of G.names) { const a = G.o.geometry.attributes[n]; out[n] = new (n === 'position' || n === 'normal' ? Float32Array : a.array.constructor)(nv * a.itemSize); }
        const index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
        let vo = 0, io = 0;
        for (const P of plans) {
          const g = P.o.geometry, M = P.o.matrixWorld.elements, flip = P.o.matrixWorld.determinant() < 0;
          N3.getNormalMatrix(P.o.matrixWorld); const Nm = N3.elements;
          const src = (i) => (P.used ? P.used[i] : i);
          for (const n of G.names) {
            const a = g.attributes[n], sz = a.itemSize, dst = out[n];
            for (let i = 0; i < P.n; i++) {
              const v = src(i), d = (vo + i) * sz;
              if (n === 'position') {
                const x = a.getX(v), y = a.getY(v), z = a.getZ(v);
                dst[d] = M[0] * x + M[4] * y + M[8] * z + M[12]; dst[d + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; dst[d + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
              } else if (n === 'normal' || n === 'tangent') {
                const x = a.getX(v), y = a.getY(v), z = a.getZ(v), R = n === 'normal' ? Nm : null;
                let X, Y, Z;
                if (R) { X = R[0] * x + R[3] * y + R[6] * z; Y = R[1] * x + R[4] * y + R[7] * z; Z = R[2] * x + R[5] * y + R[8] * z; }
                else { X = M[0] * x + M[4] * y + M[8] * z; Y = M[1] * x + M[5] * y + M[9] * z; Z = M[2] * x + M[6] * y + M[10] * z; }
                const l = Math.hypot(X, Y, Z) || 1;
                dst[d] = X / l; dst[d + 1] = Y / l; dst[d + 2] = Z / l;
                if (sz === 4) dst[d + 3] = a.getW(v);
              } else if (a.isInterleavedBufferAttribute) { for (let k = 0; k < sz; k++) dst[d + k] = a.getComponent(v, k); }
              else { const s = a.array; for (let k = 0; k < sz; k++) dst[d + k] = s[v * sz + k]; }
            }
          }
          if (G.tint) {
            const tc = P.o.material.color, ca = P.o.material.vertexColors ? g.attributes.color : null, dst = out.color;
            for (let i = 0; i < P.n; i++) {
              const v = src(i), d = (vo + i) * 3;
              dst[d] = tc.r * (ca ? ca.getX(v) : 1); dst[d + 1] = tc.g * (ca ? ca.getY(v) : 1); dst[d + 2] = tc.b * (ca ? ca.getZ(v) : 1);
            }
          }
          const T = P.tris || { length: P.nTri }, k1 = flip ? 2 : 1, k2 = flip ? 1 : 2;
          for (let j = 0; j < T.length; j++) {
            if (P.loc) { index[io++] = vo + P.loc[j * 3]; index[io++] = vo + P.loc[j * 3 + k1]; index[io++] = vo + P.loc[j * 3 + k2]; continue; }
            index[io++] = vo + P.vi(j, 0); index[io++] = vo + P.vi(j, k1); index[io++] = vo + P.vi(j, k2);
          }
          vo += P.n;
        }
        // le ombre degli opachi le fanno i proxy (vedi _shadowProxies): qui niente caster. Leggono le posizioni float
        // in coordinate mondo, quindi prima dell'impacchettamento
        const proxy = G.o.castShadow && !G.mat.alphaTest && !G.mat.alphaMap && !G.mat.transparent && !G.mat.map?.userData?.alpha;
        if (proxy) this._shadowAdd(out.position, index, G.mat.side === THREE.DoubleSide, shadow);
        // quote per la mappa d'occlusione (surface.js): solo superfici opache
        if (!G.mat.transparent && !G.mat.alphaTest && !G.mat.alphaMap) this.heights.addMesh(out.position, index);
        // posizioni int16 (se il pezzo è abbastanza piccolo da restare sotto il millimetro) e normali int8 in GPU
        const pk = packAttributes(out.position, out.normal, nv);
        const mg = new THREE.BufferGeometry();
        for (const n of G.names) { const a = G.o.geometry.attributes[n]; mg.setAttribute(n, pk[n] || new THREE.BufferAttribute(out[n], a.itemSize, a.normalized)); }
        if (G.tint) mg.setAttribute('color', new THREE.BufferAttribute(out.color, 3));
        mg.setIndex(new THREE.BufferAttribute(index, 1));
        const m = new THREE.Mesh(mg, G.mat);
        if (pk.center) { m.position.fromArray(pk.center); m.scale.setScalar(pk.scale); }
        m.name = G.keep ? G.o.name : 'static'; m.castShadow = G.o.castShadow && !proxy; m.receiveShadow = G.o.receiveShadow; m.renderOrder = G.o.renderOrder;
        m.updateMatrixWorld(true);
        const rec = this._bakeOne(m, !G.mat.userData?.fogScale);
        // la mesh three fusa non serve a nessuno: tenerla come chiave terrebbe vivi i suoi array
        if (rec) {
          nodes.push(rec.node); this.baked.delete(m); this.baked.set({ merged: true }, rec);
          // può uscire dalla GPU solo ciò che oltre CHUNK_FAR viene comunque scartato (non i monumenti con la nebbia
          // attenuata né i pezzi enormi) e non le superfici dell'erba, che la maschera usa singolarmente
          if (!G.keep && rec.node.getLODLevels().length) rec.node._stream = true;
        }
      }
      if (G.keep) this.parts.set(G.o, nodes);
    }
    this._shadowProxies(shadow);
    st.push({ shadowProxies: shadow.size, meshes: list.length, groups: groups.size, nodes: [...groups.values()].reduce((a, G) => a + G.cells.size, 0), ms: Math.round(performance.now() - T0) });
  }

  /** triangoli (già in coordinate mondo) da aggiungere ai proxy d'ombra, per riquadri di SHADOW_CELL metri */
  // indicizzati: i vertici condivisi fra triangoli dello stesso riquadro si scrivono una volta sola (srotolati
  // pesavano 36 byte a triangolo più un indice identità)
  _shadowAdd(pos, index, double, buckets) {
    const nt = index.length / 3, byKey = new Map();
    for (let t = 0; t < nt; t++) {
      const a = index[t * 3] * 3, b = index[t * 3 + 1] * 3, c = index[t * 3 + 2] * 3;
      const x = (pos[a] + pos[b] + pos[c]) / 3, z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
      const key = ((Math.floor(x / SHADOW_CELL) + 5000) * 10000 + Math.floor(z / SHADOW_CELL) + 5000) * 2 + (double ? 1 : 0);
      let L = byKey.get(key); if (!L) byKey.set(key, (L = [])); L.push(t);
    }
    const nv = pos.length / 3;
    if (!this._remap || this._remap.length < nv) this._remap = new Int32Array(Math.max(nv, 1 << 16)).fill(-1);
    const R = this._remap;
    for (const [key, tris] of byKey) {
      let B = buckets.get(key);
      if (!B) buckets.set(key, (B = { double, chunks: [], nv: 0, ni: 0 }));
      const loc = new Uint32Array(tris.length * 3), used = [];
      let q = 0;
      for (const t of tris) for (let k = 0; k < 3; k++) { const v = index[t * 3 + k]; if (R[v] < 0) { R[v] = used.length; used.push(v); } loc[q++] = R[v]; }
      const P = new Float32Array(used.length * 3);
      for (let i = 0; i < used.length; i++) { const v = used[i] * 3; P[i * 3] = pos[v]; P[i * 3 + 1] = pos[v + 1]; P[i * 3 + 2] = pos[v + 2]; R[used[i]] = -1; }
      B.chunks.push({ P, I: loc }); B.nv += used.length; B.ni += loc.length;
    }
  }

  /**
   * Le mappe d'ombra non hanno bisogno dei materiali: tutti gli opachi statici di un riquadro diventano una sola mesh
   * (solo posizioni) che sta sul layer delle maschere, quindi invisibile alla camera ma disegnata nelle ombre
   * (con una lista personalizzata la render target non guarda il layerMask). Da ~80 draw call a meno di 10.
   */
  _shadowProxies(buckets) {
    for (const B of buckets.values()) {
      const m = new Mesh('shadowProxy', E.scene), P = new Float32Array(B.nv * 3);
      const ix = new (B.nv > 65535 ? Uint32Array : Uint16Array)(B.ni);
      let vo = 0, io = 0;
      for (const c of B.chunks) {
        P.set(c.P, vo * 3);
        for (let i = 0; i < c.I.length; i++) ix[io++] = c.I[i] + vo;
        vo += c.P.length / 3;
      }
      m.setVerticesData(VertexBuffer.PositionKind, P, false);
      m.setIndices(ix);
      if (!this.proxyMats) {
        this.proxyMats = [false, true].map((d) => { const pm = pbr('shadowProxy', { noEnv: true }); pm.backFaceCulling = !d; return pm; });
      }
      m.material = this.proxyMats[B.double ? 1 : 0];
      m.layerMask = E.MASK_LAYER; m.isPickable = false; m.receiveShadows = false;
      m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true;
      addCaster(m);
      m._stream = true;
      this.toFree.push(m);
    }
  }

  /** istanze statiche numerose (lampioni): ogni volta che la camera si sposta di 15 m tiene solo quelle entro INST_FAR */
  _cullInstances() {
    const c = E.camera?.position; if (!c || !this.instCull.length) return;
    if (this._cullAt && Math.hypot(c.x - this._cullAt.x, c.z - this._cullAt.z) < 15) return;
    this._cullAt = { x: c.x, z: c.z };
    const R2 = INST_FAR * INST_FAR;
    for (const I of this.instCull) {
      const { all, rec, o } = I, m = rec.node;
      if (!I.buf) { I.buf = new Float32Array(all.length); if (I.cols) I.cbuf = new Float32Array(I.n * 4); }
      let n = 0;
      for (let i = 0; i < I.n; i++) {
        const dx = all[i * 16 + 12] - c.x, dz = all[i * 16 + 14] - c.z;
        if (dx * dx + dz * dz > R2) continue;
        I.buf.set(all.subarray(i * 16, i * 16 + 16), n * 16);
        if (I.cols) { I.cbuf[n * 4] = I.cols[i * 3]; I.cbuf[n * 4 + 1] = I.cols[i * 3 + 1]; I.cbuf[n * 4 + 2] = I.cols[i * 3 + 2]; I.cbuf[n * 4 + 3] = 1; }
        n++;
      }
      m.thinInstanceSetBuffer('matrix', I.buf, 16, false);
      if (I.cols) m.thinInstanceSetBuffer('color', I.cbuf, 4, false);
      m.thinInstanceCount = n;
      m.thinInstanceRefreshBoundingInfo(false);
    }
  }

  /**
   * Libera la RAM delle geometrie statiche: Babylon tiene una copia CPU di vertici e indici anche dopo averli
   * caricati in GPU (serve solo a picking, collisioni Babylon e ripristino del contesto WebGL, che qui non si usano).
   * Da chiamare a caricamento finito (le maschere di erba e foglie riusano queste geometrie mentre nascono);
   * da lì in poi le mesh statiche cotte più tardi si liberano da sole al sync successivo.
   */
  freeCpuData() {
    this.cpuFree = true;
    this._freeCpu();
    for (const bt of this.texBases) this._freeCanvas(bt);
    console.info(`bridge: dati CPU rilasciati; riquadri che possono uscire dalla GPU: ${this.stream.length}; texture in GPU: ${this.texBases.length} (involucri ${this.texs.size})`);
  }

  /**
   * Il canvas da cui è nata una texture resta vivo (con la sua superficie, accelerata in GPU in Chrome) anche dopo
   * il caricamento: a contenuti costruiti nessuno lo ridisegna più, e ridotto a 1×1 restituisce quella memoria.
   * La texture in GPU non cambia; un clone fatto più tardi la ritrova per immagine (this.imgs), senza leggere il canvas.
   */
  _freeCanvas(bt) {
    const c = bt.getContext && bt._canvas;
    if (!c || bt._canvasFreed) return;
    bt._canvasFreed = true;
    c.width = c.height = 1;
    bt._canvas = null; bt._context = null;
  }

  _freeCpu() {
    const list = this.toFree; this.toFree = [];
    const save = [];
    for (const m of list) {
      const g = m.geometry;
      if (!g || g._cpuFreed) continue;
      if (m._stream) {
        // prima di buttare la copia CPU la si archivia: servirà a ricaricare il riquadro quando torna vicino
        const rec = this._snapshot(g);
        if (rec) {
          const bs = m.getBoundingInfo().boundingSphere;
          // pezzi fusi: la loro distanza di disegno; proxy d'ombra (nessuno scarto proprio): nebbia + raggio + margine per le ombre lunghe
          const far = m._far ?? Math.min(CHUNK_FAR, FAR_FOG.far + bs.radiusWorld + FOG_PAD) + SHADOW_PAD;
          const S = { node: m, id: 's' + (this._streamId = (this._streamId || 0) + 1), c: bs.centerWorld.clone(), in: far + RES_PRE, out: far + RES_PRE + RES_HYST, res: true, stored: false, loading: false };
          this.stream.push(S); save.push([S.id, rec]);
        }
      }
      g._cpuFreed = true;
      g.clearCachedData(); // indici e dati dei vertex buffer; contorno e conteggi restano (applyToMesh funziona ancora)
      g._positionsCache = [];
      m._internalAbstractMeshDataInfo._positions = null;
      // via anche dalla cache three → Babylon: una mesh dinamica che riusa la stessa BufferGeometry ne crea una nuova
      if (g._src) {
        const e = this.geos.get(g._src);
        if (e && e[g._srcKey] === g) { delete e[g._srcKey]; if (!e.plain && !e.colored) this.geos.delete(g._src); }
        g._src = null;
      }
    }
    if (save.length) {
      const byId = new Map(this.stream.map((S) => [S.id, S]));
      this.store.putAll(save).then((ids) => {
        for (const id of ids) { const S = byId.get(id); if (S) S.stored = true; }
        console.info(`bridge: ${ids.length}/${save.length} riquadri archiviati ${this.store.db ? 'su disco (IndexedDB)' : 'in memoria (IndexedDB non disponibile)'}; gestiti in tutto ${this.stream.length}`);
      });
    }
  }

  // ---------------------------------------------------------------- residenza in GPU
  /** copia dei buffer così come stanno in GPU (tipi impacchettati compresi), per l'archivio */
  _snapshot(g) {
    const vbs = [];
    for (const kind in g._vertexBuffers) {
      const vb = g._vertexBuffers[kind], data = vb.getData();
      if (!data || !ArrayBuffer.isView(data)) return null;
      vbs.push({ kind, data, type: vb.type, size: vb.getSize(), stride: vb.byteStride, offset: vb.byteOffset, norm: vb.normalized });
    }
    const idx = g.getIndices(false, false);
    if (!vbs.length || !idx || !ArrayBuffer.isView(idx)) return null;
    return { vbs, idx, nv: g.getTotalVertices() };
  }

  /**
   * a ogni frame: scarica dalla GPU i riquadri lontani (già archiviati) e ricarica quelli che tornano vicini,
   * i più vicini per primi. Un riquadro fuori dalla GPU è una mesh spenta senza geometria: materiale, matrice
   * congelata e livello di scarto restano.
   */
  _residency() {
    const c = E.camera?.position;
    if (!c || !this.stream.length) return;
    this._residencyLog();
    const want = this._want || (this._want = []);
    want.length = 0;
    for (const S of this.stream) {
      const d = Math.hypot(S.c.x - c.x, S.c.y - c.y, S.c.z - c.z);
      S.d = d; S.u = d - S.in; // urgenza: più è negativa, prima serve
      if (S.res) { if (d > S.out && S.stored) this._evict(S); }
      else if (!S.loading && d < S.in) want.push(S);
    }
    // letture a lotti, i più urgenti per primi
    if (want.length && this.streamReads < RES_READS) {
      want.sort((a, b) => a.u - b.u);
      const batch = want.slice(0, RES_BATCH);
      for (const S of batch) S.loading = true;
      this.streamReads++;
      this.store.getMany(batch.map((S) => S.id)).then((recs) => {
        this.streamReads--;
        batch.forEach((S, i) => this.streamReady.push([S, recs[i]]));
      }, (e) => {
        this.streamReads--;
        console.warn('bridge: lettura di riquadri fallita', e);
        for (const S of batch) { S.loading = false; S.failed = (S.failed || 0) + 1; if (S.failed > 3) S.stored = false; }
      });
    }
    // in GPU fino a RES_UPLOAD_BYTES per frame, i più urgenti per primi
    if (this.streamReady.length) {
      this.streamReady.sort((a, b) => a[0].u - b[0].u);
      let bytes = 0;
      while (this.streamReady.length && (bytes === 0 || bytes < RES_UPLOAD_BYTES)) {
        const [S, rec] = this.streamReady.shift();
        S.loading = false;
        if (!rec || S.d > S.out) continue; // nel frattempo si è allontanato: resta fuori
        bytes += rec.idx.byteLength + rec.vbs.reduce((a, v) => a + v.data.byteLength, 0);
        this._restore(S, rec);
      }
    }
  }

  /** in console il numero di riquadri in GPU quando cambia (al più ogni 2 s) */
  _residencyLog() {
    const now = performance.now();
    if (now - (this._resLogAt || 0) < 2000) return;
    // mancanti: già entro la distanza di disegno (quindi potenzialmente visibili) ma non ancora in GPU = streaming in ritardo
    let n = 0, late = 0; for (const S of this.stream) { if (S.res) n++; else if (S.d !== undefined && S.d < S.in - RES_PRE) late++; }
    if (n === this._resLogN && !late) return;
    this._resLogAt = now; this._resLogN = n;
    console.info(`bridge: riquadri in GPU ${n}/${this.stream.length} (scaricati ${this.stream.length - n}, in lettura ${this.streamReads}, pronti ${this.streamReady.length}, mancanti ${late})`);
  }

  _evict(S) {
    const m = S.node;
    m.setEnabled(false);
    m.geometry?.dispose(); // vertex buffer e indici escono dalla GPU; la mesh resta, senza geometria
    m.releaseSubMeshes(); // senza submesh i controlli di prontezza la saltano (niente varianti di shader per una mesh vuota)
    S.res = false;
  }

  _restore(S, rec) {
    const m = S.node, geo = new Geometry('gs' + S.id, E.scene, null, false);
    const vb = (v) => new VertexBuffer(E.engine, v.data, v.kind, { updatable: false, size: v.size, type: v.type, normalized: v.norm, stride: v.stride, offset: v.offset, useBytes: true });
    const pos = rec.vbs.find((v) => v.kind === VertexBuffer.PositionKind);
    geo.setVerticesBuffer(vb(pos), rec.nv); // per primo: fissa il numero di vertici e il contorno
    for (const v of rec.vbs) if (v !== pos) geo.setVerticesBuffer(vb(v));
    geo.setIndices(rec.idx, rec.nv);
    geo.applyToMesh(m);
    // la copia CPU torna subito nell'archivio (il record resta lì per il prossimo scaricamento)
    geo.clearCachedData(); geo._positionsCache = []; geo._cpuFreed = true;
    m._internalAbstractMeshDataInfo._positions = null;
    m.setEnabled(true);
    S.res = true;
  }

  /** finta scena da passare ai costruttori di contenuti statici: add() congela invece di aggiungere */
  staticScene(scene) { return { real: scene, add: (...objs) => { for (const o of objs) this.bake(o, scene); } }; }

  /** mesh Babylon corrispondente a un oggetto three (se già creata) */
  nodeOf(o) { const r = this.recs.get(o) || this.baked.get(o); return r && !r.skip ? r.node : null; }
  /** tutte le mesh Babylon di un oggetto three (statico diviso a riquadri, vedi _flushMerge) */
  nodesOf(o) { const p = this.parts.get(o); if (p) return p; const n = this.nodeOf(o); return n ? [n] : []; }

  /** tutte le mesh Babylon create finora (per le maschere fuori schermo) */
  meshes() {
    const out = [];
    for (const r of this.recs.values()) if (r.kind === 'mesh' && !r.lines) out.push(r.node);
    for (const r of this.baked.values()) if (r.kind === 'mesh' && !r.lines) out.push(r.node);
    return out;
  }

  /** per il profilo: materiali del bridge congelati / totali, e i più scongelati dall'ultima chiamata (poi azzera) */
  freezeStats() {
    let n = 0, frozen = 0;
    for (const rec of this.mats.values()) if (!rec.native) { n++; if (rec.m.checkReadyOnlyOnce) frozen++; }
    const top = [...(this.touches || [])].sort((a, b) => b[1] - a[1]).slice(0, 4);
    this.touches = new Map();
    return { n, frozen, top };
  }

  stats() {
    let meshes = 0, lights = 0;
    for (const r of this.recs.values()) { if (r.kind === 'mesh') meshes++; else if (r.kind === 'light') lights++; }
    let resident = 0; for (const S of this.stream) if (S.res) resident++;
    return { meshes, lights, baked: this.baked.size, materials: this.mats.size, textures: this.texs.size, streamed: this.stream.length, resident, onDisk: !!this.store.db };
  }
}
