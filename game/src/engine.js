// Motore di rendering: Babylon.js.
// La scena Babylon è in coordinate destrorse (useRightHandedSystem), quindi le coordinate del gioco
// (x est, y su, z sud) restano identiche a quelle usate da sempre dal codice di gioco e dalla mappa.
// Qui ci sono: creazione di engine/scena/camera, conversione delle geometrie e un plugin di materiale
// generico ("Hook") con cui i moduli iniettano GLSL nei materiali PBR (vento, erba, fontana...).
import * as THREE from 'three';
import {
  Engine, Scene, Color3, Color4, Matrix, Camera, Vector3, VertexData, VertexBuffer, Geometry, Mesh,
  MaterialPluginBase, ShaderLanguage, PBRMaterial, Material, Constants,
} from '@babylonjs/core';

/** stato condiviso del motore: engine, scene, camera, ombre */
export const E = {
  engine: null, scene: null, camera: null,
  /** generatori d'ombra a cui aggiungere i caster (sole, torcia) */
  shadowGens: [],
  /** tutte le mesh che proiettano ombra (per i generatori creati più tardi) */
  casters: [],
  /** maschere dei layer: il bit 28 è riservato alle mesh delle maschere fuori schermo */
  MAIN_LAYER: 0x0fffffff, MASK_LAYER: 0x10000000,
};

/**
 * Nebbia lontana: oltre FAR_FOG.near metri il colore sfuma verso quello della nebbia, ed è pieno a FAR_FOG.far.
 * Copre il punto in cui auto, lampioni e riquadri statici smettono di essere disegnati (bridge.js, vehicle.js).
 * La ricevono tutti i materiali PBR con la nebbia, tranne i monumenti che si devono vedere da lontano
 * (materiali con fogScale: villa Gallarati Scotti, fornaci, campanili).
 */
/**
 * Specchi e rifrazioni con gli stessi shader della scena. Babylon taglia ciò che sta oltre il piano d'acqua con un
 * piano di taglio nello shader (scene.clipPlane, define CLIPPLANE) e marca le passate specchiate (MIRRORED): due
 * define che fanno compilare una seconda versione di ogni materiale che si vede riflesso (decine di shader, decine
 * di secondi di caricamento). Va chiamata dentro onBeforeRender della render target, dopo che Babylon ha preparato
 * camera specchiata e piano:
 *  - il taglio lo fa la proiezione obliqua (Lengyel): il piano vicino della camera diventa il piano d'acqua, e il
 *    taglio avviene in hardware. Resta la parte negativa di scene.clipPlane, come nello shader di Babylon;
 *  - flip: la riflessione inverte il verso delle facce, e lo si raddrizza ribaltando l'immagine in orizzontale.
 *    Chi legge la texture deve usare u = 1 - u (vedi flipX). La posizione dell'occhio specchiata
 *    (_forcedViewPosition) resta, per i riflessi speculari.
 * La proiezione obliqua cambia solo la riga z: le coordinate x, y sullo schermo restano quelle di prima.
 */
const _P = new Float32Array(16), _projM = new Matrix(), _invM = new Matrix();
export function clipByProjection(scene, flip) {
  const pl = scene.clipPlane; if (!pl) return;
  scene.clipPlane = null; // chi ha messo il piano lo rimette com'era dopo il rendering
  if (flip) scene._mirroredCameraPosition = null;
  const V = scene.getViewMatrix();
  const C = pl.transform(V); // in spazio camera; la parte tenuta è quella negativa
  const a = -C.normal.x, b = -C.normal.y, c = -C.normal.z, d = -C.d;
  _P.set(scene.getProjectionMatrix().m);
  Matrix.FromArrayToRef(_P, 0, _invM); _invM.invert();
  // q = P⁻¹·(sgn a, sgn b, 1, 1): l'angolo del tronco opposto al piano (vettori riga: q_i = Σ_j v_j · inv[j*4+i])
  const v0 = Math.sign(a) || 1, v1 = Math.sign(b) || 1, im = _invM.m;
  const qx = v0 * im[0] + v1 * im[4] + im[8] + im[12], qy = v0 * im[1] + v1 * im[5] + im[9] + im[13];
  const qz = v0 * im[2] + v1 * im[6] + im[10] + im[14], qw = v0 * im[3] + v1 * im[7] + im[11] + im[15];
  const k = 2 / (a * qx + b * qy + c * qz + d * qw);
  // riga z = piano scalato - riga w (NDC z in [-1, 1], WebGL)
  _P[2] = a * k - _P[3]; _P[6] = b * k - _P[7]; _P[10] = c * k - _P[11]; _P[14] = d * k - _P[15];
  if (flip) flipX(_P);
  Matrix.FromArrayToRef(_P, 0, _projM);
  scene.setTransformMatrix(V, _projM);
}
/** nega la riga x (in spazio clip) di una matrice di Babylon: l'immagine ribaltata di clipByProjection(…, true) */
export function flipX(m) { m[0] = -m[0]; m[4] = -m[4]; m[8] = -m[8]; m[12] = -m[12]; return m; }

export const FAR_FOG = { near: 140, far: 240 };
let farFogSeen = -1;
/**
 * aggiunge la nebbia lontana ai materiali PBR nuovi. Gira prima di ogni scene.render; i precaricamenti che disegnano
 * render target fuori da scene.render (specchio delle pozzanghere, acqua) la chiamano prima, altrimenti compilerebbero
 * varianti senza HOOK_FARFOG e quelle vere nascerebbero in gioco (scatto alla prima pioggia)
 */
export function ensureFarFog(scene = E.scene) {
    if (scene.materials.length === farFogSeen) return;
    farFogSeen = scene.materials.length;
    for (const m of scene.materials) {
      if (m._farFog || !(m instanceof PBRMaterial)) continue;
      m._farFog = true;
      if (m.fogEnabled === false || m.pluginManager?.getPlugin('fogscale')) continue;
      // distanze come costanti nel GLSL: un uniform aggiunto a un materiale già compilato non entra nel suo uniform buffer
      new Hook(m, 'farfog', {
        fragment: { CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `#ifdef FOG\n  finalColor.rgb = mix(finalColor.rgb, vFogColor, smoothstep(${FAR_FOG.near.toFixed(1)}, ${FAR_FOG.far.toFixed(1)}, length(vFogDistance)));\n#endif` },
      });
    }
}
function farFog(scene) {
  scene.onBeforeRenderObservable.add(() => ensureFarFog(scene));
}

/**
 * Camera Babylon definita da posizione, bersaglio e vettore "su" (come lookAt di three).
 * La usano la camera di gioco, la maschera dell'erba vista dall'alto e le sagome degli alberi.
 */
export class LookCamera extends Camera {
  constructor(name, scene = E.scene) {
    super(name, new Vector3(), scene);
    this.target = new Vector3(0, 0, -1);
    this.up = new Vector3(0, 1, 0);
    this._vm = new Matrix();
  }
  lookAt(x, y, z) { this.target.set(x, y, z); return this; }
  getTarget() { return this.target; }
  /** direzione di vista normalizzata */
  getForward(ref = new Vector3()) { return this.target.subtractToRef(this.position, ref).normalize(); }
  _isSynchronizedViewMatrix() { return false; }
  _getViewMatrix() {
    (this.getScene().useRightHandedSystem ? Matrix.LookAtRHToRef : Matrix.LookAtLHToRef)(this.position, this.target, this.up, this._vm);
    return this._vm;
  }
  getClassName() { return 'LookCamera'; }
}

/** crea engine, scena (destrorsa) e la camera di gioco */
// elenco delle compilazioni di shader a gioco avviato, raccolte e scritte in console una volta al secondo
const shaderNew = [];
const defSet = (d) => new Set(String(d || '').split('\n').map((l) => l.replace('#define ', '').trim()).filter(Boolean));
function logShader(fx, a) {
  const n = fx.name, base = typeof n === 'string' ? n : n?.vertex || n?.vertexElement || n?.fragment || 'custom';
  const o = a[1] && !Array.isArray(a[1]) ? a[1] : null, mine = defSet(o ? o.defines : a[4]);
  // il motivo della compilazione: differenza di define rispetto alla variante già esistente più simile
  let best = null, bestN = Infinity;
  for (const e of Object.values(E.engine._compiledEffects || {})) {
    if (e === fx || e.name !== fx.name) continue;
    const d = defSet(e.defines); let k = 0;
    for (const x of mine) if (!d.has(x)) k++;
    for (const x of d) if (!mine.has(x)) k++;
    if (k < bestN) { bestN = k; best = d; }
  }
  let why = 'prima variante';
  if (best) {
    const plus = [...mine].filter((x) => !best.has(x)), minus = [...best].filter((x) => !mine.has(x));
    why = [...plus.map((x) => '+' + x), ...minus.map((x) => '-' + x)].join(' ');
  }
  shaderNew.push(`${base} @${E.curRTT || 'camera'}  ${why}`);
  if (shaderNew.length === 1) setTimeout(() => {
    console.info(`shader compilati in gioco: ${shaderNew.length} (totale ${Object.keys(E.engine._compiledEffects || {}).length})\n  ` + shaderNew.join('\n  '));
    shaderNew.length = 0;
  }, 1000);
}

export function createEngine(canvas) {
  // doNotHandleContextLost: Babylon non tiene in RAM le copie delle sorgenti (RawTexture, buffer) per ricostruirle dopo
  // una perdita del contesto WebGL; le geometrie statiche liberate dal bridge (freeCpuData) non sarebbero comunque ricostruibili
  const engine = new Engine(canvas, false, { stencil: true, powerPreference: 'high-performance', premultipliedAlpha: false, doNotHandleContextLost: true }, true);
  // Ogni programma di shader resta vivo per tutta la sessione: Babylon cancella un effetto quando l'ultima submesh che
  // lo usa viene liberata, e la residenza del bridge (scarico/ricarico dei riquadri) lo farebbe ricompilare a ogni
  // ritorno della mesh (decine di compilazioni, scatti da centinaia di ms). Sono qualche centinaio: costano poco.
  const createEffect = engine.createEffect;
  engine.createEffect = function (...a) {
    const fx = createEffect.apply(this, a);
    if (fx && !fx._pinned) {
      fx._pinned = true; fx._refCount++;
      if (E.shaderLog) logShader(fx, a); // compilazione a gioco avviato: cosa manca al precaricamento
    }
    return fx;
  };
  engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 1.5));
  const scene = new Scene(engine);
  scene.useRightHandedSystem = true;
  scene.clearColor = new Color4(0, 0, 0, 1);
  scene.ambientColor = new Color3(0, 0, 0);
  scene.skipPointerMovePicking = true;
  scene.skipFrustumClipping = false;
  scene.requireLightSorting = true; // le luci con priorità più alta vincono il limite per materiale
  E.scene = scene;
  const camera = new LookCamera('camera', scene);
  camera.fov = (62 * Math.PI) / 180; // verticale, come in three
  camera.minZ = 0.15; camera.maxZ = 1500;
  camera.layerMask = E.MAIN_LAYER;
  scene.activeCamera = camera;
  Object.assign(E, { engine, scene, camera });
  farFog(scene);
  return E;
}

// ------------------------------------------------------------------ colori
/** THREE.Color (lineare) → Color3 */
export const c3 = (c) => new Color3(c.r, c.g, c.b);
/** stringa '#rrggbb' sRGB → Color3 lineare */
export const hex3 = (h) => Color3.FromHexString(h).toLinearSpace();

// ------------------------------------------------------------------ geometrie
function attrArray(a, size) {
  if (!a) return null;
  const n = a.count;
  if (!a.isInterleavedBufferAttribute && a.itemSize === size && !a.normalized && a.array instanceof Float32Array && a.array.length === n * size) return a.array;
  const out = new Float32Array(n * size), get = [a.getX, a.getY, a.getZ, a.getW];
  for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * size + k] = k < a.itemSize ? get[k].call(a, i) : 1;
  return out;
}

/** THREE.BufferGeometry → VertexData. colors: includi i colori per vertice (rgb → rgba) */
export function vertexDataFrom(g, colors = false) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const vd = new VertexData();
  const pos = g.attributes.position;
  // gli attributi già impacchettati (packed) li aggiunge geometryFrom come buffer interi normalizzati
  if (!packed(pos)) vd.positions = attrArray(pos, 3);
  if (!packed(g.attributes.normal)) vd.normals = attrArray(g.attributes.normal, 3);
  if (g.attributes.uv) vd.uvs = attrArray(g.attributes.uv, 2);
  if (colors && g.attributes.color) vd.colors = attrArray(g.attributes.color, 4);
  if (g.index) vd.indices = g.index.array instanceof Uint32Array || g.index.array instanceof Uint16Array ? g.index.array : Uint32Array.from(g.index.array);
  else { const ix = new Uint32Array(pos.count); for (let i = 0; i < ix.length; i++) ix[i] = i; vd.indices = ix; }
  return vd;
}

let geoId = 0;
/** Geometry Babylon condivisibile tra più mesh */
export function geometryFrom(g, colors = false) {
  const A = g.attributes;
  if (!A.position || !packed(A.position)) {
    const geo = new Geometry('g' + geoId++, E.scene, vertexDataFrom(g, false), false);
    if (packed(A.normal)) geo.setVerticesBuffer(packedBuffer(A.normal, VertexBuffer.NormalKind));
    if (colors && A.color) geo.setVerticesBuffer(colorBuffer(A.color));
    return geo;
  }
  // posizioni impacchettate: il buffer delle posizioni va messo per primo (fissa il numero di vertici e il contorno)
  const geo = new Geometry('g' + geoId++, E.scene, null, false);
  geo.setVerticesBuffer(packedBuffer(A.position, VertexBuffer.PositionKind));
  vertexDataFrom(g, false).applyToGeometry(geo, false);
  if (packed(A.normal)) geo.setVerticesBuffer(packedBuffer(A.normal, VertexBuffer.NormalKind));
  if (colors && A.color) geo.setVerticesBuffer(colorBuffer(A.color));
  return geo;
}

/**
 * attributo impacchettato da packAttributes (bridge): xyz interi normalizzati in passo da 4 componenti
 * (posizioni int16, normali int8; la quarta è solo allineamento)
 */
function packed(a) {
  return !!a && a.normalized && a.itemSize === 4 && (a.array instanceof Int16Array || a.array instanceof Int8Array);
}
function packedBuffer(a, kind) {
  const type = a.array instanceof Int16Array ? VertexBuffer.SHORT : VertexBuffer.BYTE;
  return new VertexBuffer(E.engine, a.array, kind, { updatable: false, size: 3, stride: 4, type, normalized: true });
}

/** semiampiezza massima (m) per le posizioni a 16 bit: passo di quantizzazione ≤ 1 mm */
const QUANT_MAX = 32.767;
/**
 * Impacchetta posizioni (già in coordinate mondo) e normali di una geometria statica per la GPU:
 * posizioni int16 relative al centro del contorno con scala uniforme s (solo se il passo resta ≤ 1 mm),
 * normali int8. Restituisce gli attributi three da usare e, per le posizioni, centro e scala da mettere
 * nella matrice della mesh (uniforme: le normali non cambiano direzione, niente NONUNIFORMSCALING).
 */
export function packAttributes(P, N, nv) {
  const r = {};
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < nv * 3; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const s = Math.max((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 1e-3);
  if (nv && s <= QUANT_MAX) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, k = 32767 / s, q = new Int16Array(nv * 4);
    for (let i = 0; i < nv; i++) {
      q[i * 4] = Math.round((P[i * 3] - cx) * k); q[i * 4 + 1] = Math.round((P[i * 3 + 1] - cy) * k); q[i * 4 + 2] = Math.round((P[i * 3 + 2] - cz) * k);
    }
    r.position = new THREE.BufferAttribute(q, 4, true);
    r.center = [cx, cy, cz]; r.scale = s;
  }
  if (N) {
    const q = new Int8Array(nv * 4);
    for (let i = 0; i < nv * 3; i++) q[(i / 3 | 0) * 4 + i % 3] = Math.round(Math.max(-1, Math.min(1, N[i])) * 127);
    r.normal = new THREE.BufferAttribute(q, 4, true);
  }
  return r;
}

/** colori per vertice in rgba uint16 normalizzati: 8 byte a vertice invece di 16 in float (uint8 farebbe bande sugli scuri, che sono lineari) */
function colorBuffer(a) {
  const n = a.count, out = new Uint16Array(n * 4), get = [a.getX, a.getY, a.getZ, a.getW];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const v = k < a.itemSize ? get[k].call(a, i) : 1;
    // fuori da [0, 1] (colori "sovraesposti"): questa geometria resta in float
    if (!(v >= 0 && v <= 1)) return new VertexBuffer(E.engine, attrArray(a, 4), VertexBuffer.ColorKind, false, false, 4);
    out[i * 4 + k] = Math.round(v * 65535);
  }
  return new VertexBuffer(E.engine, out, VertexBuffer.ColorKind, { updatable: false, size: 4, type: VertexBuffer.UNSIGNED_SHORT, normalized: true });
}

/** mesh statica da una THREE.BufferGeometry già in coordinate mondo */
export function meshFrom(name, g, material, o = {}) {
  const m = new Mesh(name, E.scene);
  geometryFrom(g, !!o.colors).applyToMesh(m);
  m.material = material;
  m.receiveShadows = o.receive ?? true;
  if (o.cast) addCaster(m);
  m.isPickable = false;
  m.freezeWorldMatrix();
  return m;
}

/** registra una mesh come caster di ombre (anche per i generatori creati dopo) */
export function addCaster(mesh) {
  E.casters.push(mesh);
  for (const sg of E.shadowGens) sg.addShadowCaster(mesh, false);
}
export function addShadowGenerator(sg) {
  E.shadowGens.push(sg);
  for (const m of E.casters) sg.addShadowCaster(m, false);
}
export function removeCaster(mesh) {
  const i = E.casters.indexOf(mesh);
  if (i >= 0) E.casters.splice(i, 1);
  for (const sg of E.shadowGens) sg.removeShadowCaster(mesh, false);
}

// ------------------------------------------------------------------ materiali
/**
 * materiale PBR "alla three": dielettrico, diffusione lambertiana come MeshStandardMaterial.
 * Riflette il cielo (IBL solo speculare, vedi ibl.js) se la cubemap esiste già; o.noEnv per farne a meno
 * (vegetazione: costa un campione per frammento su tanta superficie e luccicherebbe ai bordi)
 */
export function pbr(name, o = {}) {
  const m = new PBRMaterial(name, E.scene);
  m.albedoColor = o.color ? new Color3(o.color.r, o.color.g, o.color.b) : new Color3(1, 1, 1);
  m.metallic = o.metallic ?? 0;
  m.roughness = o.roughness ?? 1;
  m.maxSimultaneousLights = 6; // sole, cielo, torcia, cluster delle luci puntiformi (+ margine)
  m.brdf.baseDiffuseModel = 2; // BRDF_DIFFUSE_MODEL_LAMBERT
  useEnv(m, !o.noEnv);
  // le geometrie three hanno le facce frontali antiorarie; in scena destrorsa Babylon di default scarta proprio quelle
  if (!o.babylonGeometry) m.sideOrientation = Material.CounterClockWiseSideOrientation;
  if (o.doubleSided) { m.backFaceCulling = false; m.twoSidedLighting = !o.noFlip; }
  if (o.map) m.albedoTexture = o.map;
  if (o.alphaTest) { m.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = o.alphaTest; m.useAlphaFromAlbedoTexture = true; if (o.map) o.map.hasAlpha = true; }
  return m;
}

/** riflessi del cielo sì/no (vedi ibl.js); senza la cubemap nessun riflesso, come prima */
export function useEnv(m, on = true) {
  const env = on ? E.envTex : null;
  m.reflectionTexture = env || null;
  m.environmentIntensity = env ? 1 : 0;
}

// ------------------------------------------------------------------ plugin di materiale generico
const UTYPE = (v) => (typeof v === 'number' ? 'float' : v.w !== undefined ? 'vec4' : v.z !== undefined || v.b !== undefined ? 'vec3' : 'vec2');
const USIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4 };

/**
 * Inietta GLSL nei punti CUSTOM_* del materiale.
 * spec = { uniforms: { nome: { value } }, samplers: { nome: { value: texture } }, attributes: ['aX'], vertex: { PUNTO: codice }, fragment: { PUNTO: codice } }
 * (i sampler vanno dichiarati nel codice GLSL, per esempio in CUSTOM_FRAGMENT_DEFINITIONS)
 * I valori delle uniform sono letti a ogni bind: lo stesso oggetto { value } può essere condiviso tra più materiali.
 */
export class Hook extends MaterialPluginBase {
  constructor(material, name, spec) {
    const def = 'HOOK_' + name.toUpperCase();
    super(material, name, 300, { [def]: false }, false); // il gestore legge il codice: lo registro dopo aver salvato spec
    this._def = def;
    this.spec = spec;
    this._types = {};
    for (const [k, u] of Object.entries(spec.uniforms || {})) this._types[k] = UTYPE(u.value);
    this._pluginManager._addPlugin(this);
    this._enable(true);
  }
  prepareDefines(defines) { defines[this._def] = true; }
  getClassName() { return 'Hook_' + this.name; }
  isCompatible(lang) { return lang === ShaderLanguage.GLSL; }
  getUniforms() {
    const ubo = [], decl = [];
    for (const [k, t] of Object.entries(this._types)) { ubo.push({ name: k, size: USIZE[t], type: t }); decl.push(`uniform ${t} ${k};`); }
    return { ubo, vertex: decl.join('\n'), fragment: decl.join('\n') };
  }
  bindForSubMesh(ub) {
    for (const [k, t] of Object.entries(this._types)) {
      const v = this.spec.uniforms[k].value;
      if (t === 'float') ub.updateFloat(k, v);
      else if (t === 'vec2') ub.updateFloat2(k, v.x, v.y);
      else if (t === 'vec3') { if (v.r !== undefined) ub.updateFloat3(k, v.r, v.g, v.b); else ub.updateFloat3(k, v.x, v.y, v.z); }
      else ub.updateFloat4(k, v.x, v.y, v.z, v.w);
    }
    for (const [k, t] of Object.entries(this.spec.samplers || {})) if (t.value) ub.setTexture(k, t.value);
  }
  getSamplers(samplers) { for (const k of Object.keys(this.spec.samplers || {})) samplers.push(k); }
  getAttributes(attributes) { for (const a of this.spec.attributes || []) attributes.push(a); }
  getCustomCode(shaderType) { return (shaderType === 'vertex' ? this.spec.vertex : this.spec.fragment) || null; }
}

export { Constants };
