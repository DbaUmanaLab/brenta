// Superfici dei materiali statici del ponte (bridge.js): micro-dettaglio e occlusione ambientale.
//
// Dettaglio: una sola texture tileabile generata qui (256 px: normale in RG, grana fine in B, macchie larghe in A),
// proiettata in coordinate mondo sull'asse dominante della normale (niente UV: le geometrie procedurali non ne hanno
// di coerenti) e letta a due scale (≈0,7 m per la grana, ≈4,8 m per le macchie, che rompono la ripetizione).
// Increspa la normale, varia un po' l'albedo e la ruvidità: i riflessi del cielo (ibl.js) non scivolano più su muri
// e lastricati perfettamente lisci.
//
// Occlusione: una mappa in pianta (texture RG half float, celle di CELL metri) calcolata al caricamento dalla
// geometria statica fusa. R = quota più alta della cella, G = occlusione "a orizzonte" della superficie in cima alla
// cella (8 direzioni, con un peso che cala con la distanza: scuriscono muri e cose vicine, non una via larga).
// Nello shader, per pixel:
//   - pavimenti e tetti: l'occlusione della loro cella (angoli, piede dei muri)
//   - muri: l'occlusione della cella davanti al muro, sfumata in altezza (contatto col suolo)
//   - tutto ciò che sta sotto qualcosa di più alto (portici, balconi, gronde): una penombra
// Vista di debug da console: __game.surface.k.w = 1 mostra solo l'occlusione (bianco = libero).
// Scurisce l'albedo e attenua il riflesso del cielo. Costa due letture di texture per il dettaglio e una per l'AO,
// indipendentemente da come sono tassellate le mesh (un'AO per vertice si spalmerebbe su facciate di due triangoli).
// La mappa è 2,5D: ciò che sporge (balconi) conta come pieno fino a terra, per questo la penombra sotto è limitata.
import { RawTexture, Texture, Constants } from '@babylonjs/core';
import { E, Hook } from './engine.js';

const CELL = 1.25, TILE = 64, NONE = -1e9, MAX_SIDE = 3072;
// passi della marcia per l'orizzonte (in celle, al più 4: lo scarto per blocchi di 4 celle copre questo raggio) e raggio
// del peso: oltre ~2 m un occlusore conta poco
const STEPS = [1, 2, 3, 4], FALL = 1.8, OCC_GAIN = 2.2, OCC_MAX = 0.85;

const U = {
  surfAORect: { value: { x: 0, y: 0, z: 0, w: 0 } }, // x0, z0, 1/larghezza, 1/profondità (m)
  surfK: { value: { x: 0.22, y: 1, z: 1, w: 0 } },     // forza: normale, albedo, ruvidità; w = 1: vista di debug dell'occlusione
};
const S = { surfDetail: { value: null }, surfAO: { value: null } };
/** per il debug da console (__game.surface): surfK = forza di normale, albedo e ruvidità del dettaglio; aoRect */
export const surfaceParams = { k: U.surfK.value, aoRect: U.surfAORect.value };

const FRAG = {
  CUSTOM_FRAGMENT_DEFINITIONS: `
    uniform sampler2D surfDetail, surfAO;
    float sfO = 0.0;
    vec4 sfRefl() { return vReflectivityColor; }
    #define vReflectivityColor sfRC`,
  // le pozzanghere (puddles.js) modificano sfRC nello stesso punto, dopo questo hook
  CUSTOM_FRAGMENT_MAIN_BEGIN: `
    vec4 sfRC = sfRefl();`,
  CUSTOM_FRAGMENT_UPDATE_ALPHA: `
    #ifdef NORMAL
    {
      vec3 sfG = normalize(vNormalW);
      // occlusione dalla mappa in pianta
      vec2 sfQ = vPositionW.xz + sfG.xz * 0.6;
      vec2 sfUV = (sfQ - surfAORect.xy) * surfAORect.zw;
      if (all(greaterThanEqual(sfUV, vec2(0.0))) && all(lessThanEqual(sfUV, vec2(1.0)))) {
        vec2 sfT = texture2D(surfAO, sfUV).rg;
        float sfH = vPositionW.y - sfT.r;
        float sfNear = 1.0 - smoothstep(0.1, 1.8, sfH);   // sulla superficie della cella o poco sopra
        float sfCov = smoothstep(0.3, 1.2, -sfH);          // sotto qualcosa di più alto
        sfO = max(sfT.g * sfNear, 0.6 * sfCov);
      }
      // dettaglio proiettato sull'asse dominante
      vec3 sfA = abs(sfG);
      bool sfY = sfA.y > max(sfA.x, sfA.z), sfX = sfA.x > sfA.z;
      vec2 sfP = sfY ? vPositionW.xz : (sfX ? vPositionW.zy : vPositionW.xy);
      vec4 sfD1 = texture2D(surfDetail, sfP * 1.4);
      vec4 sfD2 = texture2D(surfDetail, sfP * 0.21 + vec2(0.37, 0.61));
      vec2 sfN = (sfD1.xy * 2.0 - 1.0) * surfK.x;
      normalW = normalize(normalW + (sfY ? vec3(sfN.x, 0.0, sfN.y) : (sfX ? vec3(0.0, sfN.y, sfN.x) : vec3(sfN.x, sfN.y, 0.0))));
      float sfV = (sfD1.z - 0.5) * 0.14 + (sfD2.w - 0.5) * 0.24;
      surfaceAlbedo *= (1.0 + sfV * surfK.y) * (1.0 - sfO);
      sfRC.g = clamp(sfRC.g + ((sfD1.z - 0.5) * 0.12 + (sfD2.w - 0.5) * 0.3) * surfK.z, 0.02, 1.0);
      if (surfK.w > 0.5) surfaceAlbedo = vec3(1.0 - sfO); // debug: solo l'occlusione
    }
    #endif`,
  // il cielo non si riflette negli angoli chiusi e sotto i portici
  CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `
    #ifdef REFLECTION
      finalRadianceScaled *= 1.0 - sfO;
    #endif`,
};

const AO_ONLY = { value: { x: 0, y: 0, z: 0, w: 0 } };
/**
 * aggiunge dettaglio e occlusione a un materiale PBR illuminato del ponte (prima di puddleHook).
 * o.aoOnly: solo l'occlusione (l'asfalto ha già grana, crepe e macchie sue, vedi asphalt.js)
 */
export function surfaceHook(m, o = {}) {
  if (!S.surfDetail.value) init();
  new Hook(m, 'surface', { uniforms: o.aoOnly ? { ...U, surfK: AO_ONLY } : U, samplers: S, fragment: FRAG });
  m._surface = true;
}

// ------------------------------------------------------------------ texture di dettaglio
function init() {
  const scene = E.scene;
  S.surfDetail.value = detailTexture(scene);
  // finché la mappa non c'è: una cella "vuota" (quota bassissima, nessuna occlusione)
  const t = new RawTexture(new Uint16Array([toHalf(NONE), 0]), 1, 1, Constants.TEXTUREFORMAT_RG, scene, false, false,
    Texture.NEAREST_SAMPLINGMODE, Constants.TEXTURETYPE_HALF_FLOAT);
  S.surfAO.value = t;
}

/** rumore a valori tileabile: f celle per lato, interpolazione smoothstep */
function valueNoise(N, f, seed) {
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const L = new Float32Array(f * f); for (let i = 0; i < L.length; i++) L[i] = rnd();
  const out = new Float32Array(N * N), k = f / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x * k, fy = y * k, ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const x0 = ix % f, x1 = (ix + 1) % f, y0 = iy % f, y1 = (iy + 1) % f;
    const a = L[y0 * f + x0], b = L[y0 * f + x1], c = L[y1 * f + x0], d = L[y1 * f + x1];
    out[y * N + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }
  return out;
}

function detailTexture(scene) {
  const N = 256;
  const fine = [[16, 0.4], [32, 0.27], [64, 0.2], [128, 0.13]].map(([f, w], i) => [valueNoise(N, f, 11 + i), w]);
  const broad = [[2, 0.55], [4, 0.3], [8, 0.15]].map(([f, w], i) => [valueNoise(N, f, 71 + i), w]);
  const h = new Float32Array(N * N), g = new Float32Array(N * N);
  for (const [n, w] of fine) for (let i = 0; i < h.length; i++) h[i] += n[i] * w;
  for (const [n, w] of broad) for (let i = 0; i < g.length; i++) g[i] += n[i] * w;
  const data = new Uint8Array(N * N * 4), SLOPE = 6;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)];
    const dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    const nx = Math.max(-1, Math.min(1, -dx * SLOPE)), ny = Math.max(-1, Math.min(1, -dy * SLOPE));
    data[i * 4] = Math.round((nx * 0.5 + 0.5) * 255);
    data[i * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    data[i * 4 + 2] = Math.round(Math.max(0, Math.min(1, h[i])) * 255);
    data[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, g[i])) * 255);
  }
  const t = RawTexture.CreateRGBATexture(data, N, N, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4; // a terra si guarda di taglio
  t.name = 'surfDetail';
  return t;
}

// ------------------------------------------------------------------ mappa delle quote e occlusione
/** quote massime per cella, a tessere sparse; la riempie il ponte con i pezzi statici fusi (in coordinate mondo) */
export class HeightField {
  constructor() {
    this.tiles = new Map();
    this.bb = [Infinity, Infinity, -Infinity, -Infinity]; // contorno delle strutture (cose con un'altezza)
    this.done = false;
  }

  /** cella intera (cx, cz) → quota massima; la tessera dell'ultima scrittura resta a portata (quasi sempre la stessa) */
  _set(cx, cz, y) {
    const k = ((cx >> 6) + 32768) * 65536 + ((cz >> 6) + 32768);
    let t;
    if (k === this._lk) t = this._lt;
    else {
      t = this.tiles.get(k);
      if (!t) { t = new Float32Array(TILE * TILE).fill(NONE); this.tiles.set(k, t); }
      this._lk = k; this._lt = t;
    }
    const i = ((cz & 63) << 6) | (cx & 63);
    if (y > t[i]) t[i] = y;
  }

  /** P: posizioni float xyz in coordinate mondo, I: indici dei triangoli */
  addMesh(P, I) {
    if (this.done) return;
    const t0 = performance.now(), B = this.bb, ic = 1 / CELL;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2];
      const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz);
      const y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy);
      if (y1 - y0 > 0.8) { if (x0 < B[0]) B[0] = x0; if (z0 < B[1]) B[1] = z0; if (x1 > B[2]) B[2] = x1; if (z1 > B[3]) B[3] = z1; }
      // più piccolo di una cella (cornici, infissi, arredo): un punto solo, alla quota più alta
      if (x1 - x0 < CELL && z1 - z0 < CELL) { this._set(Math.floor((x0 + x1) * 0.5 * ic), Math.floor((z0 + z1) * 0.5 * ic), y1); continue; }
      // bordi a passi di una cella: anche i triangoli verticali (muri), che in pianta non hanno area
      for (let e = 0; e < 3; e++) {
        const sx = e === 0 ? ax : e === 1 ? bx : cx, sy = e === 0 ? ay : e === 1 ? by : cy, sz = e === 0 ? az : e === 1 ? bz : cz;
        const ex = e === 0 ? bx : e === 1 ? cx : ax, ey = e === 0 ? by : e === 1 ? cy : ay, ez = e === 0 ? bz : e === 1 ? cz : az;
        const n = Math.max(1, Math.ceil(Math.hypot(ex - sx, ez - sz) * ic));
        for (let k = 0; k <= n; k++) { const f = k / n; this._set(Math.floor((sx + (ex - sx) * f) * ic), Math.floor((sz + (ez - sz) * f) * ic), sy + (ey - sy) * f); }
      }
      // interno: solo triangoli con un'area in pianta e non enormi (il prato di base attraversa la mappa: i buchi li
      // riempie build, dalle quote vicine)
      const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(d) < CELL * CELL || x1 - x0 > 150 || z1 - z0 > 150) continue;
      const i0 = Math.floor(x0 * ic), i1 = Math.floor(x1 * ic), j0 = Math.floor(z0 * ic), j1 = Math.floor(z1 * ic), id = 1 / d;
      for (let j = j0; j <= j1; j++) {
        const pz = (j + 0.5) * CELL;
        for (let i = i0; i <= i1; i++) {
          const px = (i + 0.5) * CELL;
          const wb = ((px - ax) * (cz - az) - (cx - ax) * (pz - az)) * id, wc = ((bx - ax) * (pz - az) - (px - ax) * (bz - az)) * id;
          if (wb < 0 || wc < 0 || wb + wc > 1) continue;
          this._set(i, j, ay + (by - ay) * wb + (cy - ay) * wc);
        }
      }
    }
    this.ms = (this.ms || 0) + performance.now() - t0;
  }

  /** costruisce la texture dell'occlusione e la dà ai materiali; la mappa sparsa non serve più */
  build() {
    if (this.done) return;
    this.done = true;
    const T0 = performance.now(), B = this.bb;
    if (!(B[2] > B[0])) { this.tiles.clear(); return; }
    // rettangolo delle strutture con un margine; celle più grandi se il lato supera MAX_SIDE
    const M = 16, f = Math.max(1, Math.ceil((Math.max(B[2] - B[0], B[3] - B[1]) + 2 * M) / CELL / MAX_SIDE)), cs = CELL * f;
    const ox = Math.floor((B[0] - M) / cs), oz = Math.floor((B[1] - M) / cs);
    const W = Math.ceil((B[2] + M) / cs) - ox, H = Math.ceil((B[3] + M) / cs) - oz;
    let Hm = new Float32Array(W * H).fill(NONE);
    for (const [k, t] of this.tiles) {
      const tx = Math.floor(k / 65536) - 32768, tz = (k % 65536) - 32768;
      for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
        const v = t[j * TILE + i]; if (v <= NONE) continue;
        const X = Math.floor((tx * TILE + i) / f) - ox, Z = Math.floor((tz * TILE + j) / f) - oz;
        if (X < 0 || Z < 0 || X >= W || Z >= H) continue;
        const q = Z * W + X; if (v > Hm[q]) Hm[q] = v;
      }
    }
    this.tiles.clear();
    const T1 = performance.now();
    // buchi (campi aperti, suolo fatto di triangoli enormi): la quota più bassa del blocco di 8×8 celle, o dei blocchi
    // vicini se il blocco è tutto vuoto (propagata a ondate sui blocchi, che sono 64 volte meno delle celle)
    const G8 = 8, GW = Math.ceil(W / G8), GH = Math.ceil(H / G8), gmin = new Float32Array(GW * GH).fill(Infinity);
    let nHoles = 0;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const v = Hm[z * W + x];
      if (v <= NONE) { nHoles++; continue; }
      const g = ((z / G8) | 0) * GW + ((x / G8) | 0); if (v < gmin[g]) gmin[g] = v;
    }
    for (let pass = 0, todo = 1; pass < 64 && todo; pass++) {
      todo = 0; const prev = gmin.slice();
      for (let gz = 0; gz < GH; gz++) for (let gx = 0; gx < GW; gx++) {
        const g = gz * GW + gx; if (prev[g] < Infinity) continue;
        let m = Infinity;
        if (gx > 0) m = Math.min(m, prev[g - 1]); if (gx < GW - 1) m = Math.min(m, prev[g + 1]);
        if (gz > 0) m = Math.min(m, prev[g - GW]); if (gz < GH - 1) m = Math.min(m, prev[g + GW]);
        if (m < Infinity) gmin[g] = m; else todo++;
      }
    }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const q = z * W + x; if (Hm[q] > NONE) continue;
      const v = gmin[((z / G8) | 0) * GW + ((x / G8) | 0)]; Hm[q] = v < Infinity ? v : NONE;
    }
    const T2 = performance.now();
    // massimo per blocchi di B celle, poi sui 3×3 blocchi attorno (copre il raggio della marcia): le celle senza
    // niente di più alto intorno si saltano
    const B8 = 4, BW = Math.ceil(W / B8), BH = Math.ceil(H / B8), blk = new Float32Array(BW * BH).fill(NONE), near = new Float32Array(BW * BH);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const b = ((z / B8) | 0) * BW + ((x / B8) | 0), v = Hm[z * W + x]; if (v > blk[b]) blk[b] = v; }
    for (let bz = 0; bz < BH; bz++) for (let bx = 0; bx < BW; bx++) {
      let m = NONE;
      for (let j = Math.max(0, bz - 1); j <= Math.min(BH - 1, bz + 1); j++) for (let i = Math.max(0, bx - 1); i <= Math.min(BW - 1, bx + 1); i++) m = Math.max(m, blk[j * BW + i]);
      near[bz * BW + bx] = m;
    }
    // 8 direzioni × STEPS passi: spostamento nella griglia, distanza e peso sono costanti, calcolati una volta
    const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1], NS = STEPS.length;
    const OFF = new Int32Array(8 * NS), SX = new Int32Array(8 * NS), SZ = new Int32Array(8 * NS), ID = new Float32Array(8 * NS), WT = new Float32Array(8 * NS);
    for (let r = 0; r < 8; r++) for (let k = 0; k < NS; k++) {
      const i = r * NS + k, s = STEPS[k], d = s * Math.hypot(DX[r], DZ[r]) * cs;
      SX[i] = DX[r] * s; SZ[i] = DZ[r] * s; OFF[i] = SZ[i] * W + SX[i]; ID[i] = 1 / d; WT[i] = 1 / (1 + (d / FALL) * (d / FALL));
    }
    const out = new Uint16Array(W * H * 2), noneH = toHalf(-1000), R = STEPS[NS - 1], GAIN = OCC_GAIN / 8;
    let marched = 0;
    for (let z = 0; z < H; z++) {
      const inZ = z >= R && z < H - R;
      for (let x = 0; x < W; x++) {
        const q = z * W + x, y0 = Hm[q];
        if (y0 <= NONE) { out[q * 2] = noneH; out[q * 2 + 1] = 0; continue; }
        let occ = 0;
        if (near[((z / B8) | 0) * BW + ((x / B8) | 0)] - y0 > 0.3) {
          marched++;
          const inside = inZ && x >= R && x < W - R; // lontano dai bordi: niente controlli per passo
          for (let r = 0; r < 8; r++) {
            let best = 0;
            for (let k = 0; k < NS; k++) {
              const i = r * NS + k;
              if (!inside) { const X = x + SX[i], Z = z + SZ[i]; if (X < 0 || Z < 0 || X >= W || Z >= H) break; }
              const h = Hm[q + OFF[i]] - y0; if (h <= 0.05) continue;
              const t = h * ID[i], v = (t / Math.sqrt(1 + t * t)) * WT[i];
              if (v > best) best = v;
            }
            occ += best;
          }
          occ = Math.min(OCC_MAX, occ * GAIN);
        }
        out[q * 2] = toHalf(y0); out[q * 2 + 1] = occ > 0 ? toHalf(occ) : 0;
      }
    }
    const tex = new RawTexture(out, W, H, Constants.TEXTUREFORMAT_RG, E.scene, false, false, Texture.BILINEAR_SAMPLINGMODE, Constants.TEXTURETYPE_HALF_FLOAT);
    tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
    tex.name = 'surfAO';
    const old = S.surfAO.value;
    S.surfAO.value = tex; old?.dispose();
    U.surfAORect.value.x = ox * cs; U.surfAORect.value.y = oz * cs;
    U.surfAORect.value.z = 1 / (W * cs); U.surfAORect.value.w = 1 / (H * cs);
    console.info(`surface: mappa d'occlusione ${W}×${H} a ${cs.toFixed(2)} m (${(W * H * 4 / 1048576).toFixed(1)} MB), ${nHoles} buchi, ${marched} celle calcolate; `
      + `quote dalla fusione ${Math.round(this.ms)} ms, griglia ${Math.round(T1 - T0)} ms, buchi ${Math.round(T2 - T1)} ms, occlusione ${Math.round(performance.now() - T2)} ms`);
  }
}

// ------------------------------------------------------------------ float → half float (bit)
const F32 = new Float32Array(1), I32 = new Int32Array(F32.buffer);
function toHalf(v) {
  F32[0] = v; const x = I32[0];
  const sign = (x >>> 16) & 0x8000;
  let e = ((x >>> 23) & 0xff) - 127 + 15, m = x & 0x7fffff;
  if (e <= 0) { if (e < -10) return sign; m = (m | 0x800000) >> (1 - e); return sign | ((m + 0x1000) >> 13); }
  if (e >= 31) return sign | 0x7bff; // il massimo finito (niente infiniti nella mappa)
  const h = sign | (e << 10) | ((m + 0x1000) >> 13);
  return h;
}
