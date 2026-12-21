// Asfalto e segnaletica orizzontale.
// I materiali three con userData.road = 'lane' | 'tar' | 'paint' ricevono dal ponte un hook che ridisegna la superficie in
// coordinate mondo: inerti in rilievo (normali e tono da una texture generata), variazioni larghe, crepe a zone, e sulle
// carreggiate anche tracce delle ruote, olio a centro corsia, bordi polverosi, giunto di mezzo, rattoppi e chiusini.
// La vernice ('paint') è consumata: si stacca prima dalle creste degli inerti e dai bordi, e sotto torna a vedersi l'asfalto.
// Tutto è procedurale: nessuna fotografia, e il disegno è lo stesso ovunque le superfici si sovrappongano.
import * as THREE from 'three';
import { RawTexture, Texture } from '@babylonjs/core';
import { E, Hook } from './engine.js';

const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function raw(data, S) {
  const t = RawTexture.CreateRGBATexture(data, S, S, E.scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; t.gammaSpace = false;
  return t;
}

// inerti: RG normale, B tono del sasso, A altezza (512 px = 0,8 m, sassi di 6-12 mm)
function detailTex() {
  const S = 512, N = 74, r = rng(71), px = new Float32Array(N * N * 4), H = new Float32Array(S * S), tone = new Float32Array(S * S);
  for (let i = 0; i < N * N; i++) { px[i * 4] = r(); px[i * 4 + 1] = r(); const k = r(); px[i * 4 + 2] = k < 0.1 ? 0.86 + r() * 0.14 : k < 0.28 ? 0.12 + r() * 0.15 : 0.36 + r() * 0.3; px[i * 4 + 3] = 0.55 + r() * 0.45; }
  const C = S / N;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const gx = x / C, gy = y / C, cx = Math.floor(gx), cy = Math.floor(gy); let d1 = 9, d2 = 9, b = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const k = (((cy + j + N) % N) * N + ((cx + i + N) % N)) * 4, dx = cx + i + px[k] - gx, dy = cy + j + px[k + 1] - gy, d = dx * dx + dy * dy;
      if (d < d1) { d2 = d1; d1 = d; b = k; } else if (d < d2) d2 = d;
    }
    const e = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 2.6), dome = e * (2 - e); // 0 nel bitume fra i sassi, 1 in cima
    H[y * S + x] = dome * px[b + 3]; tone[y * S + x] = 0.2 + (px[b + 2] - 0.2) * Math.min(1, dome * 1.4) + (r() - 0.5) * 0.1;
  }
  const o = new Uint8Array(S * S * 4), at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * 1.1, ny = (at(x, y - 1) - at(x, y + 1)) * 1.1, l = Math.hypot(nx, ny, 1), k = (y * S + x) * 4;
    o[k] = (nx / l * 0.5 + 0.5) * 255; o[k + 1] = (ny / l * 0.5 + 0.5) * 255; o[k + 2] = Math.max(0, Math.min(1, tone[y * S + x])) * 255; o[k + 3] = H[y * S + x] * 255;
  }
  return raw(o, S);
}

// quattro rumori frattali indipendenti e ripetibili, stirati su tutto 0..1
function macroTex() {
  const S = 256, o = new Uint8Array(S * S * 4);
  for (let c = 0; c < 4; c++) {
    const r = rng(900 + c * 37), F = new Float32Array(S * S);
    for (let f = 4, a = 1; f <= 128; f *= 2, a *= c % 2 ? 0.66 : 0.52) {
      const G = Float32Array.from({ length: f * f }, r);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x * f / S, v = y * f / S, i = Math.floor(u), j = Math.floor(v); let s = u - i, t = v - j; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t);
        const g = (p, q) => G[((j + q) % f) * f + ((i + p) % f)];
        F[y * S + x] += a * ((g(0, 0) * (1 - s) + g(1, 0) * s) * (1 - t) + (g(0, 1) * (1 - s) + g(1, 1) * s) * t);
      }
    }
    let lo = 1e9, hi = -1e9; for (const v of F) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < F.length; i++) o[i * 4 + c] = ((F[i] - lo) / (hi - lo)) * 255;
  }
  return raw(o, S);
}

// crepe sottili e ramificate: R la fessura, G l'alone sbriciolato attorno (1024 px = 7 m)
function crackTex() {
  const S = 1024, r = rng(4242), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  const walk = (x, y, a, n, w, depth) => {
    const pts = [[x, y]]; const a0 = a;
    for (let i = 0; i < n; i++) {
      a = a0 + (a - a0) * 0.8 + (r() - 0.5) * 1.3; const l = 3 + r() * 9; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]);
      if (depth < 2 && r() < 0.035) walk(x, y, a0 + (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.8), Math.floor(n * (0.25 + r() * 0.4)), w * 0.7, depth + 1);
    }
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      for (const [st, lw] of [['rgb(0,70,0)', w * 5], ['rgb(255,90,0)', w]]) { g.strokeStyle = st; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy))); g.stroke(); }
    }
  };
  for (let i = 0; i < 9; i++) walk(r() * S, r() * S, r() * 6.28, 60 + Math.floor(r() * 70), 1 + r() * 1.1, 0);
  const d = g.getImageData(0, 0, S, S).data;
  return raw(new Uint8Array(d.buffer.slice(0)), S);
}

const S = { rdDet: { value: null }, rdMac: { value: null }, rdCrk: { value: null } };

const VERT = {
  CUSTOM_VERTEX_DEFINITIONS: `
    #ifndef UV1
    attribute vec2 uv;
    #endif
    varying vec2 vRdUv;`,
  CUSTOM_VERTEX_MAIN_END: 'vRdUv = uv;',
};
const DEFS = `
  uniform sampler2D rdDet, rdMac, rdCrk;
  varying vec2 vRdUv;
  float rdH(float n) { return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
  // asfalto in p (metri mondo): albedo; n = inclinazione della normale, h = altezza degli inerti, ro = rugosità
  vec3 rdTar(vec2 p, out vec2 n, out float h, out float ro, out float m) {
    vec2 q = vec2(p.x * 0.819 - p.y * 0.574, p.x * 0.574 + p.y * 0.819);
    vec4 d = texture2D(rdDet, p * 1.25), d2 = texture2D(rdDet, q * 0.77 + 0.37);
    float a = texture2D(rdMac, p * 0.021).r, b = texture2D(rdMac, q * 0.087).g, c = texture2D(rdMac, q * 0.43).b;
    n = (d.rg - 0.5) * 1.3 + (d2.rg - 0.5) * 0.7; h = d.a;
    vec3 col = vec3(0.118, 0.114, 0.108) * (0.5 + 0.72 * d.b + 0.28 * d2.b);
    m = 0.74 + 0.24 * a + 0.16 * b + 0.14 * c;
    col *= m;
    col *= 1.0 - 0.3 * smoothstep(0.66, 0.84, texture2D(rdMac, p * 0.16).a); // macchie vecchie
    vec4 k = texture2D(rdCrk, p / 7.0);
    float z = smoothstep(0.5, 0.66, texture2D(rdMac, q * 0.013 + 0.2).g);    // solo in alcune zone
    col *= (1.0 - 0.55 * k.r * z) * (1.0 - 0.25 * k.g * z);
    n *= 1.0 - 0.5 * k.r * z;
    ro = 0.9 + 0.08 * (1.0 - d.b);
    return col;
  }`;
const APPLY = `
  normalW = normalize(normalW + vec3(rdN.x, 0.0, rdN.y) * rdK);
  sfRC.g = rdRo;`; // sfRC: la copia di vReflectivityColor dell'hook superficie (surface.js), che le strade hanno sempre
const FLAT = 'float rdFlat = smoothstep(0.9, 0.98, abs(normalize(vNormalW).y)); vec2 rdP = vPositionW.xz, rdN; float rdHt, rdRo, rdM, rdK = 0.6 * rdFlat;';

const tar = { // piazzali, rampe, rattoppi: la tinta originale resta come sfumatura
  CUSTOM_FRAGMENT_DEFINITIONS: DEFS,
  CUSTOM_FRAGMENT_UPDATE_ALPHA: `{ ${FLAT}
    vec3 rdC = rdTar(rdP, rdN, rdHt, rdRo, rdM);
    float rdL = dot(surfaceAlbedo, vec3(0.3, 0.6, 0.1));
    surfaceAlbedo = rdC * clamp(0.82 + 2.2 * rdL, 0.85, 1.5); ${APPLY} }`,
};
const lane = { // vColor = (dissolvenza ai capi, semilarghezza / 10, 0); uv = (-1..1 di traverso, metri lungo la via)
  CUSTOM_FRAGMENT_DEFINITIONS: DEFS,
  CUSTOM_FRAGMENT_UPDATE_ALPHA: `{ ${FLAT}
    vec3 rdC = rdTar(rdP, rdN, rdHt, rdRo, rdM);
    float fd = 0.0, hw = 3.0;
    #ifdef VERTEXCOLOR
    fd = clamp(vColor.r, 0.0, 1.0); hw = max(vColor.g * 10.0, 0.5);
    #endif
    float t = vRdUv.x, al = vRdUv.y, x = t * hw, aa = max(fwidth(x), 0.002);
    float wb = texture2D(rdMac, vec2(al * 0.03, t * 0.15)).r, w2 = texture2D(rdMac, rdP * 0.31).g;
    if (fd > 0.01) {
      float two = step(2.3, hw), lw = hw * 0.5 * two, lx = abs(x) - lw + (wb - 0.5) * 0.3;              // distanza dal centro della corsia
      float tr = exp(-pow((abs(lx) - 0.74) / 0.27, 2.0)), oil = exp(-pow(lx / 0.3, 2.0));
      rdC *= 1.0 + fd * (0.17 * tr * (0.5 + w2) - 0.2 * oil * smoothstep(0.25, 0.8, w2));
      rdRo -= 0.1 * fd * tr; rdK *= 1.0 - 0.3 * fd * tr;
      float jn = 1.0 - smoothstep(0.008, 0.008 + aa + 0.012, abs(x + (w2 - 0.5) * 0.06)); // giunto fra le due stese
      rdC *= 1.0 - 0.45 * jn * two * fd * min(1.0, 0.02 / aa) * smoothstep(0.35, 0.6, wb);
      // rattoppi rettangolari col bordo sigillato
      float ci = floor(al / 23.0), h1 = rdH(ci + floor(hw * 100.0)), h2 = rdH(ci * 3.7 + 11.0), h3 = rdH(ci * 7.1 + 5.0);
      if (h1 > 0.6) {
        vec2 hs = vec2(0.35 + h2 * 0.6, 0.5 + h3 * h3 * 5.0), pc = vec2((h3 * 2.0 - 1.0) * max(hw - hs.x - 0.5, 0.0), (ci + 0.5) * 23.0 + (h2 - 0.5) * 9.0);
        vec2 dd = abs(vec2(x, al) - pc) - hs; float sd = max(dd.x, dd.y) + (w2 - 0.5) * 0.05;
        float ins = (1.0 - smoothstep(-aa, aa, sd)) * fd;
        rdC *= mix(1.0, h1 > 0.85 ? 1.16 : 0.7, ins);
        rdC *= 1.0 - 0.5 * fd * (1.0 - smoothstep(0.015, 0.03 + aa, abs(sd))) * min(1.0, 0.04 / aa);
      }
      // chiusini in ghisa
      float cm = floor(al / 37.0), g1 = rdH(cm * 1.3 + 2.0);
      if (g1 > 0.45) {
        vec2 v = vec2(x - (g1 > 0.72 ? 0.36 : -0.36) * hw, al - (cm + 0.3 + 0.4 * rdH(cm + 9.0)) * 37.0); float R = length(v);
        float disc = (1.0 - smoothstep(0.31 - aa, 0.31 + aa, R)) * fd, ring = (1.0 - smoothstep(0.02, 0.03 + aa, abs(R - 0.33))) * fd;
        vec2 gr = abs(fract(v * 14.0) - 0.5); float st = smoothstep(0.16, 0.3, max(gr.x, gr.y)) * (1.0 - smoothstep(0.004, 0.02, aa));
        rdC = mix(rdC, vec3(0.085, 0.078, 0.07) * (0.7 + 0.5 * w2) * (1.0 - 0.45 * st), disc);
        rdC *= 1.0 - 0.6 * ring; rdRo = mix(rdRo, 0.55, disc); rdK *= 1.0 - 0.8 * disc;
      }
      float ed = smoothstep(0.75, 0.1, hw - abs(x) + (w2 - 0.5) * 0.8) * fd; // polvere e terra ai margini
      rdC = mix(rdC, vec3(0.135, 0.12, 0.096) * (0.6 + 0.6 * w2), 0.5 * ed);
    }
    surfaceAlbedo = rdC; ${APPLY} }`,
};
const paint = { // uv 0..1 sul rettangolo: dalle derivate ricavo la distanza in metri dal bordo
  CUSTOM_FRAGMENT_DEFINITIONS: DEFS + `
  float rdEdge(vec2 u, vec2 p) {
    vec2 px = dFdx(p), py = dFdy(p), ux = dFdx(u), uy = dFdy(u); float D = px.x * py.y - px.y * py.x;
    if (abs(D) < 1e-12) return 1.0;
    vec2 ga = vec2(ux.x * py.y - uy.x * px.y, uy.x * px.x - ux.x * py.x) / D, gb = vec2(ux.y * py.y - uy.y * px.y, uy.y * px.x - ux.y * py.x) / D;
    vec2 m = min(u, 1.0 - u); if (m.x < 0.0 || m.y < 0.0) return 1.0;
    return min(m.x / max(length(ga), 1e-3), m.y / max(length(gb), 1e-3));
  }`,
  CUSTOM_FRAGMENT_UPDATE_ALPHA: `{ ${FLAT}
    vec3 rdC = rdTar(rdP, rdN, rdHt, rdRo, rdM);
    float e = rdEdge(vRdUv, rdP);
    float w1 = texture2D(rdMac, rdP * 0.55).g, w2 = texture2D(rdMac, rdP * 2.3 + 0.4).a, w3 = texture2D(rdMac, rdP * 0.037).b;
    float wear = 0.42 * w1 + 0.3 * w2 + 0.3 * w3 + 0.3 * (rdHt - 0.45) + 0.32 * exp(-e / 0.012);
    float gone = smoothstep(0.54, 0.74, wear) * 0.9;
    vec4 k = texture2D(rdCrk, rdP / 7.0); gone = max(gone, k.r * 0.8 * smoothstep(0.5, 0.66, w3));
    vec3 pc = surfaceAlbedo * vec3(0.8, 0.785, 0.74) * (0.62 + 0.26 * w1 + 0.16 * rdHt); // sporco di gomma e polvere
    surfaceAlbedo = mix(pc, rdC, gone * rdFlat);
    rdRo = mix(0.62, rdRo, gone); rdK *= mix(0.45, 1.0, gone); ${APPLY} }`,
};
const KIND = { tar, lane, paint };

/** da chiamare prima di puddleHook: le pozzanghere lavorano sull'asfalto già disegnato */
export function roadHook(m, kind) {
  if (!S.rdDet.value) { S.rdDet.value = detailTex(); S.rdMac.value = macroTex(); S.rdCrk.value = crackTex(); }
  new Hook(m, 'road' + kind, { samplers: S, attributes: ['uv'], vertex: VERT, fragment: KIND[kind] });
}

/** marca un materiale three come superficie stradale (kind: 'tar' | 'lane' | 'paint') */
export function asRoad(mat, kind) { mat.map = null; mat.userData.road = kind; return mat; }

// materiali condivisi da tutti i Kit (landmarks.js): le lastre sottili a terra passano qui da sole
let shared = null;
export function roadMats() {
  return (shared ||= {
    rdTar: asRoad(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'tar'),
    rdPaint: asRoad(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 }), 'paint'),
  });
}

/** una lastra orizzontale a filo strada è vernice, asfalto o altro? (quote locali, area in m²) */
export function roadKind(color, y0, y1, area) {
  if (y1 > 0.145 || y1 < 0.015) return null;
  const c = new THREE.Color(color).getHex(), R = c >> 16, G = (c >> 8) & 255, B = c & 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B);
  if (G > R * 1.06 && G > B * 1.06) return null; // prati e stuoie verdi
  if (y0 >= 0.085 && y1 - y0 <= 0.03 && hi > 0x90) return 'rdPaint';
  if (hi < 0x88 && hi - lo < 0x14 && area > 0.8) return 'rdTar';
  return null;
}
