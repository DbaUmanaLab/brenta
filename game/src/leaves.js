// Foglie autunnali a terra: thin instances di Babylon (una foglia = piccolo quadro curvo con una texture a
// quattro forme: ovale, cuore, acero, quercia), con colore e forma per istanza.
// Dove cadono "con criterio":
//   - sotto le latifoglie e i pioppi (trees.js), a mucchietti, spostate un po' sottovento;
//   - lungo le cunette delle strade del paese, ammucchiate contro il ciglio, più fitte vicino agli alberi;
//   - nelle piazze: sparse e accumulate lungo i bordi.
// Le candidate si calcolano una volta sola (CPU); la quota vera del suolo (strada, marciapiede, piazza, rampa del
// sottopasso) si legge da una mappa delle altezze resa dall'alto per ogni riquadro, quando il riquadro si avvicina.
// La mappa vede la superficie più alta: sopra 0,45 m (tetti, auto, pensiline, muretti, panchine) la foglia non nasce.
import * as THREE from 'three';
import {
  Mesh, VertexData, RenderTargetTexture, ShaderMaterial, DynamicTexture, Texture, Color4, Camera, Constants,
} from '@babylonjs/core';
import { E, pbr, Hook, LookCamera } from './engine.js';
import { TREES } from './trees.js';
import { Collision } from './collision.js';

const CH = 32, RES = 128, RADIUS = 62, MAX_TILE = 24000, CAM_Y = 90, STRIDE = 9;
const Y_MIN = -7, Y_SPAN = 10; // codifica della quota nella mappa: (y - Y_MIN) / Y_SPAN
const WIND = [0.62, -0.78]; // direzione prevalente in cui il vento spinge le foglie (x, z)

// tavolozze (sRGB): gialli, aranci, rossi, marroni
const PAL = {
  yellow: ['#d8a92a', '#e0b83a', '#c9952a', '#b8a032', '#cfa53c'],
  orange: ['#d0711f', '#c45a1a', '#e08a2a', '#b8641e', '#c97a2c'],
  red: ['#a83a1c', '#8e2618', '#b84a22', '#9c3a1e'],
  brown: ['#7a4a22', '#6a3f1e', '#8a5a2a', '#5a3a1e', '#9a6a34', '#6e5230'],
};
const PALC = Object.fromEntries(Object.entries(PAL).map(([k, l]) => [k, l.map((h) => new THREE.Color(h))]));
const MIXES = {
  aspen: [['yellow', 0.7], ['brown', 0.2], ['orange', 0.1]],
  broad: [['orange', 0.35], ['brown', 0.35], ['yellow', 0.18], ['red', 0.12]],
  red: [['red', 0.45], ['orange', 0.3], ['brown', 0.25]],
  gutter: [['brown', 0.6], ['orange', 0.25], ['yellow', 0.1], ['red', 0.05]],
};
const DECIDUOUS = { broad: 1, aspen: 1, dead: 0.5, bush: 0.25, pollard: 0.8 };

// ------------------------------------------------------------------ texture delle forme
function leafAtlas() {
  const S = 256, C = 128;
  const tex = new DynamicTexture('leafAtlas', { width: S, height: S }, E.scene, true);
  const g = tex.getContext();
  g.clearRect(0, 0, S, S);
  const shapes = [
    (g) => { // ovale appuntito (faggio, carpino)
      g.moveTo(14, 64); g.bezierCurveTo(38, 26, 88, 24, 118, 64); g.bezierCurveTo(88, 104, 38, 102, 14, 64);
    },
    (g) => { // cuore (tiglio, pioppo)
      g.moveTo(18, 64); g.bezierCurveTo(4, 30, 52, 6, 82, 26); g.bezierCurveTo(100, 38, 112, 54, 120, 64);
      g.bezierCurveTo(112, 74, 100, 90, 82, 102); g.bezierCurveTo(52, 122, 4, 98, 18, 64);
    },
    (g) => { // acero: cinque lobi
      const cx = 58, cy = 64, tips = [[-112, 40], [-56, 50], [0, 56], [56, 50], [112, 40]];
      const pt = (a, r) => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r];
      g.moveTo(...pt(180, 10));
      for (let i = 0; i < tips.length; i++) {
        const [a, r] = tips[i];
        const prev = i === 0 ? -165 : (tips[i - 1][0] + a) / 2;
        g.lineTo(...pt(prev, i === 0 ? 14 : 20));
        g.lineTo(...pt(a - 9, r * 0.8)); g.lineTo(...pt(a - 4, r * 0.86));
        g.lineTo(...pt(a, r));
        g.lineTo(...pt(a + 4, r * 0.86)); g.lineTo(...pt(a + 9, r * 0.8));
      }
      g.lineTo(...pt(165, 14)); g.closePath();
    },
    (g) => { // quercia: margine a lobi arrotondati
      const N = 48, x0 = 16, x1 = 118;
      const w = (t) => 33 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.7) * (0.72 + 0.28 * Math.cos(t * Math.PI * 9));
      g.moveTo(x0, 64);
      for (let i = 1; i <= N; i++) { const t = i / N; g.lineTo(x0 + (x1 - x0) * t, 64 - w(t)); }
      for (let i = N - 1; i >= 1; i--) { const t = i / N; g.lineTo(x0 + (x1 - x0) * t, 64 + w(t)); }
      g.closePath();
    },
  ];
  shapes.forEach((draw, k) => {
    g.save();
    g.translate((k % 2) * C, Math.floor(k / 2) * C);
    g.beginPath(); draw(g);
    const grd = g.createLinearGradient(0, 30, 0, 98);
    grd.addColorStop(0, '#e9e4d8'); grd.addColorStop(0.5, '#fbf8f0'); grd.addColorStop(1, '#ddd6c8');
    g.fillStyle = grd; g.fill();
    // nervature e picciolo
    g.strokeStyle = 'rgba(120,105,85,0.55)'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(4, 64); g.lineTo(k === 2 ? 100 : 112, 64); g.stroke();
    g.lineWidth = 1.1; g.strokeStyle = 'rgba(120,105,85,0.35)';
    g.beginPath();
    if (k === 2) for (const a of [-56, 56, -112, 112]) { g.moveTo(52, 64); g.lineTo(58 + Math.cos((a * Math.PI) / 180) * 42, 64 + Math.sin((a * Math.PI) / 180) * 42); }
    else for (let x = 32; x < 104; x += 13) { g.moveTo(x, 64); g.lineTo(x + 14, 64 - 22); g.moveTo(x, 64); g.lineTo(x + 14, 64 + 22); }
    g.stroke();
    // macchie di secco
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 7; i++) {
      g.fillStyle = `rgba(70,45,25,${0.12 + Math.random() * 0.2})`;
      g.beginPath(); g.arc(30 + Math.random() * 80, 40 + Math.random() * 48, 2 + Math.random() * 6, 0, 6.283); g.fill();
    }
    g.restore();
  });
  tex.update(false);
  tex.hasAlpha = true;
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

// foglia: quadro 1×1 lungo x, curvo (punta e lati sollevati), uv 0..1
function leafMesh() {
  const NX = 3, NZ = 1, pos = [], uv = [], idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NZ, x = u - 0.5, z = v - 0.5;
    pos.push(x, 0.22 * x * x + 0.1 * (x + 0.5) * (x + 0.5) * 0.4 + 0.18 * z * z, z);
    uv.push(u, v);
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const nor = [];
  VertexData.ComputeNormals(pos, idx, nor);
  for (let i = 1; i < nor.length; i += 3) if (nor[i] < 0) { nor[i - 1] *= -1; nor[i] *= -1; nor[i + 1] *= -1; }
  const m = new Mesh('leafBase', E.scene);
  const vd = new VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nor; vd.uvs = uv;
  vd.applyToMesh(m);
  return m;
}

// ------------------------------------------------------------------ mappa delle altezze dall'alto
const HEIGHT_VS = `
precision highp float;
attribute vec3 position;
uniform mat4 viewProjection;
#include<instancesDeclaration>
varying float vY;
void main(void) {
#include<instancesVertex>
  vec4 wp = finalWorld * vec4(position, 1.0);
  vY = wp.y;
  gl_Position = viewProjection * wp;
}`;
const HEIGHT_FS = `
precision highp float;
varying float vY;
void main(void) {
  float v = clamp((vY - (${Y_MIN.toFixed(1)})) / ${Y_SPAN.toFixed(1)}, 0.0, 1.0) * 255.0;
  gl_FragColor = vec4(floor(v) / 255.0, fract(v), 1.0, 1.0);
}`;

class TopCamera extends LookCamera {
  constructor(scene) { super('leafTopCam', scene); this.up.set(0, 0, -1); }
  place(x, z) { this.position.set(x, CAM_Y, z); this.target.set(x, -1, z); }
}

// ------------------------------------------------------------------ geometria di supporto
function segGrid(segs, cell) {
  const g = new Map();
  for (const s of segs) {
    const x0 = Math.floor((Math.min(s[0], s[2]) - s[4]) / cell), x1 = Math.floor((Math.max(s[0], s[2]) + s[4]) / cell);
    const z0 = Math.floor((Math.min(s[1], s[3]) - s[4]) / cell), z1 = Math.floor((Math.max(s[1], s[3]) + s[4]) / cell);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i + ',' + j; (g.get(k) || g.set(k, []).get(k)).push(s); }
  }
  return g;
}

export class Leaves {
  constructor(world, statics) {
    this.world = world;
    const scene = E.scene;
    this.base = leafMesh();
    this.base.setEnabled(false);
    this.base.isPickable = false;
    const mat = (this.mat = pbr('leaves', { map: leafAtlas(), alphaTest: 0.45, doubleSided: true, noFlip: true, roughness: 0.82, babylonGeometry: true }));
    this.U = { uPlayer: { value: new THREE.Vector3(0, -100, 0) } };
    new Hook(mat, 'leaves', {
      uniforms: this.U,
      attributes: ['aLeaf'],
      vertex: {
        CUSTOM_VERTEX_DEFINITIONS: 'attribute float aLeaf;',
        // forma: una delle quattro celle dell'atlante (margine contro il filtro dei mipmap)
        CUSTOM_VERTEX_UPDATE_POSITION: 'uvUpdated = (uvUpdated * 0.96 + 0.02 + vec2(mod(aLeaf, 2.0), floor(aLeaf * 0.5 + 0.01))) * 0.5;',
        // il giocatore che passa scosta le foglie
        CUSTOM_VERTEX_UPDATE_WORLDPOS: `
          {
            vec3 root = finalWorld[3].xyz;
            vec2 away = root.xz - uPlayer.xz; float pd = length(away);
            float push = smoothstep(0.75, 0.1, pd) * step(abs(root.y - uPlayer.y), 1.0);
            worldPos.xz += normalize(away + 1e-4) * push * 0.32;
            vPositionW = worldPos.xyz;
          }`,
      },
    });
    this.base.material = mat;
    // compila subito il materiale nella variante usata dai riquadri (thin instances con colore e forma):
    // altrimenti la compilazione blocca il frame in cui compare il primo riquadro
    this.base.thinInstanceRegisterAttribute('aLeaf', 1);
    this.base.thinInstanceSetBuffer('matrix', new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -50, 0, 1]), 16, true);
    this.base.thinInstanceSetBuffer('color', new Float32Array([1, 1, 1, 1]), 4, true);
    this.base.thinInstanceSetBuffer('aLeaf', new Float32Array([0]), 1, true);
    mat.forceCompilationAsync(this.base, { useInstances: true }).catch(() => {});

    // mappa delle altezze: camera ortografica alta sopra il riquadro che guarda in basso
    const cam = (this.cam = new TopCamera(scene));
    cam.mode = Camera.ORTHOGRAPHIC_CAMERA;
    cam.orthoLeft = -CH / 2; cam.orthoRight = CH / 2; cam.orthoTop = CH / 2; cam.orthoBottom = -CH / 2;
    cam.minZ = 0.5; cam.maxZ = CAM_Y - Y_MIN + 0.5;
    cam.layerMask = 0xffffffff;
    const rtt = (this.rtt = new RenderTargetTexture('leafHeight', RES, scene, { generateMipMaps: false, type: Constants.TEXTURETYPE_UNSIGNED_BYTE }));
    rtt.activeCamera = cam;
    rtt.clearColor = new Color4(0, 0, 0, 0);
    rtt.renderParticles = false; rtt.renderSprites = false;
    rtt.refreshRate = 0;
    const hm = (this.heightMat = new ShaderMaterial('leafHeightMat', scene, { vertexSource: HEIGHT_VS, fragmentSource: HEIGHT_FS }, {
      attributes: ['position'], uniforms: ['world', 'viewProjection'],
    }));
    hm.backFaceCulling = false;
    hm.fogEnabled = false;
    this._all = statics;
    for (const m of statics) rtt.setMaterialForRendering(m, hm);
    this._list = [];
    rtt.renderList = this._list;
    this.pixels = new Uint8Array(RES * RES * 4);

    this.em = new Map(); // "i,j" -> sorgenti di foglie che toccano il riquadro (espanse quando serve)
    this._generate();
    this.tiles = new Map();
    this.pool = [];
    this.busy = false;
  }

  // ---------------------------------------------------------------- sorgenti
  // Le foglie non si tengono in memoria: si registrano "sorgenti" (un albero, un mucchio in cunetta, un pezzo di
  // piazza) con un seme proprio; quando un riquadro si avvicina le sorgenti che lo toccano generano sempre le
  // stesse foglie, e il riquadro tiene solo quelle che cadono al suo interno.
  _generate() {
    const { map } = this.world;
    let seed = 20241031;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    let nEm = 0, nLeaves = 0;
    const emit = (e, x0, z0, x1, z1) => {
      e.seed = (Math.imul(++nEm, 2654435761) ^ 0x9e3779b9) >>> 0;
      nLeaves += e.n;
      for (let i = Math.floor(x0 / CH); i <= Math.floor(x1 / CH); i++) for (let j = Math.floor(z0 / CH); j <= Math.floor(z1 / CH); j++) {
        const k = i + ',' + j;
        (this.em.get(k) || this.em.set(k, []).get(k)).push(e);
      }
    };

    // strade carrabili: in mezzo alla corsia le auto spazzano via le foglie
    const DRIVE = new Set(['residential', 'secondary', 'tertiary', 'unclassified', 'living_street', 'service', 'trunk', 'trunk_link', 'secondary_link', 'tertiary_link', 'pedestrian']);
    const segs = [];
    for (const r of map.roads) {
      if (!DRIVE.has(r.t) || r.sunk) continue;
      for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; segs.push([a[0], -a[1], b[0], -b[1], r.w / 2]); }
    }
    const SG = 16, sgrid = segGrid(segs, SG);
    this.inLane = (x, z) => { // quanto si è dentro la carreggiata dal bordo (>0 = dentro)
      let best = -Infinity;
      for (const s of sgrid.get(Math.floor(x / SG) + ',' + Math.floor(z / SG)) || []) {
        const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L2));
        best = Math.max(best, s[4] - Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t));
      }
      return best;
    };
    const TG = 12, tgrid = new Map();
    const trees = TREES.filter((t) => DECIDUOUS[t.sp]);
    for (const t of trees) { const k = Math.floor(t.x / TG) + ',' + Math.floor(t.z / TG); (tgrid.get(k) || tgrid.set(k, []).get(k)).push(t); }
    const treesNear = (x, z, R) => {
      let n = 0;
      const i0 = Math.floor((x - R) / TG), i1 = Math.floor((x + R) / TG), j0 = Math.floor((z - R) / TG), j1 = Math.floor((z + R) / TG);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const t of tgrid.get(i + ',' + j) || []) {
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < R) n += DECIDUOUS[t.sp] * (1 - d / R) * Math.min(1.5, t.H / 9);
      }
      return n;
    };

    // 1) sotto gli alberi caduchi: velo rado più qualche mucchietto, spostato sottovento
    for (const t of trees) {
      const R = Math.max(1.3, Math.min(6, t.H * 0.3 * t.w));
      const crowd = treesNear(t.x, t.z, 7);
      const n = Math.round(((170 + t.H * 45) * DECIDUOUS[t.sp]) / (1 + Math.max(0, crowd - 1) * 0.8));
      const mix = t.sp === 'aspen' ? 'aspen' : rnd() < 0.2 ? 'red' : 'broad';
      const shape = t.sp === 'aspen' ? 1 : [2, 3, 0, 2][Math.floor(rnd() * 4)];
      const x = t.x + WIND[0] * R * 0.25, z = t.z + WIND[1] * R * 0.25, B = R * 1.2 + 2;
      emit({ k: 'tree', x, z, R, n, mix, shape }, x - B, z - B, x + B, z + B);
    }

    // 2) cunette delle strade del paese: mucchi allungati contro il ciglio
    const GUT = new Set(['residential', 'secondary', 'tertiary', 'unclassified', 'living_street', 'pedestrian', 'service']);
    for (const r of map.roads) {
      if (!GUT.has(r.t) || r.sunk || r.w < 3) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i];
        if (Math.hypot(a[0], a[1]) > 1100) continue;
        const ax = a[0], az = -a[1], dx = b[0] - a[0], dz = -(b[1] - a[1]), L = Math.hypot(dx, dz);
        if (L < 1) continue;
        const tx = dx / L, tz = dz / L;
        for (const side of [-1, 1]) {
          for (let s = rnd() * 6; s < L; s += 3 + rnd() * 8) {
            const mx = ax + tx * s, mz = az + tz * s;
            const near = treesNear(mx, mz, 16);
            const p = (r.t === 'service' ? 0.05 : 0.2) + Math.min(0.75, near * 0.3);
            if (rnd() > p) continue;
            const len = 0.8 + rnd() * 4 * (0.5 + p);
            const u0 = Math.max(0, s - len / 2), u1 = Math.min(L, s + len / 2);
            const nx = -tz * side, nz = tx * side, off = r.w / 2 - 0.08;
            const e = { k: 'drift', ax: ax + tx * u0 + nx * off, az: az + tz * u0 + nz * off, tx, tz, nx: -nx, nz: -nz, len: u1 - u0, w: 0.22 * (1 + p), n: Math.round((u1 - u0) * (40 + 110 * p)), mix: 'gutter', shape: near > 0.5 && rnd() < 0.5 ? 1 : -1 };
            const ex = e.ax + tx * e.len, ez = e.az + tz * e.len;
            emit(e, Math.min(e.ax, ex) - 1.5, Math.min(e.az, ez) - 1.5, Math.max(e.ax, ex) + 1.5, Math.max(e.az, ez) + 1.5);
          }
        }
      }
    }

    // 3) piazze: velo rado (a pezzi, uno per riquadro) e accumuli lungo i bordi sottovento
    const squares = map.areas.filter((a) => a.k === 'plaza' || (a.k === 'parking' && !a.asphalt && Math.hypot(a.poly[0][0], a.poly[0][1]) < 250));
    for (const a of squares) {
      const P = a.poly.map(([x, y]) => [x, -y]);
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity, cx = 0, cz = 0;
      for (const [x, z] of P) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); cx += x; cz += z; }
      cx /= P.length; cz /= P.length;
      for (let i = Math.floor(minX / CH); i <= Math.floor(maxX / CH); i++) for (let j = Math.floor(minZ / CH); j <= Math.floor(maxZ / CH); j++) {
        const x0 = Math.max(minX, i * CH), x1 = Math.min(maxX, (i + 1) * CH), z0 = Math.max(minZ, j * CH), z1 = Math.min(maxZ, (j + 1) * CH);
        if (x1 <= x0 || z1 <= z0) continue;
        emit({ k: 'scatter', P, x0, z0, x1, z1, n: Math.round((x1 - x0) * (z1 - z0) * 0.55), mix: 'broad', shape: -1 }, x0, z0, x1, z1);
      }
      for (let i = 0; i < P.length; i++) {
        const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
        if (L < 1) continue;
        const tx = dx / L, tz = dz / L;
        let nx = -tz, nz = tx;
        if ((cx - A[0]) * nx + (cz - A[1]) * nz < 0) { nx = -nx; nz = -nz; }
        const lee = 0.35 + 0.5 * Math.max(0, -(nx * WIND[0] + nz * WIND[1]));
        for (let s = rnd() * 5; s < L; s += 3 + rnd() * 6) {
          if (rnd() > lee) continue;
          const len = Math.min(L - s, 0.6 + rnd() * 2.8);
          if (len < 0.3) continue;
          const e = { k: 'drift', ax: A[0] + tx * s + nx * 0.1, az: A[1] + tz * s + nz * 0.1, tx, tz, nx, nz, len, w: 0.4, n: Math.round(len * (45 + 70 * lee)), mix: rnd() < 0.5 ? 'gutter' : 'broad', shape: -1, P };
          emit(e, Math.min(A[0], B[0]) - 2, Math.min(A[1], B[1]) - 2, Math.max(A[0], B[0]) + 2, Math.max(A[1], B[1]) + 2);
        }
      }
    }
    this.total = nLeaves;
    console.info(`[foglie] ${nEm} sorgenti, circa ${nLeaves} foglie in ${this.em.size} riquadri`);
  }

  /** espande (a pezzi, fino a deadline) le sorgenti del riquadro: foglie [x, y, z, rot, scala, r, g, b, forma] al suo interno */
  _leaves(job, deadline) {
    const { tx, tz, out } = job, c = new THREE.Color(), ems = this.em.get(job.key) || [];
    const px = job.px, rivers = job.rivers;
    for (; job.ei < ems.length; job.ei++) {
      if (performance.now() > deadline) return false;
      const e = ems[job.ei];
      let seed = e.seed;
      const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;
      const mix = MIXES[e.mix];
      let clumps;
      if (e.k === 'scatter') { // mulinelli: il vento raccoglie le foglie in chiazze
        clumps = [];
        for (let k = Math.max(1, Math.round(((e.x1 - e.x0) * (e.z1 - e.z0)) / 70)); k > 0; k--) clumps.push([e.x0 + rnd() * (e.x1 - e.x0), e.z0 + rnd() * (e.z1 - e.z0), 0.4 + rnd() * 0.9]);
      }
      if (e.k === 'tree') {
        clumps = [];
        for (let k = 2 + Math.floor(rnd() * 4); k > 0; k--) {
          const a = rnd() * 6.283, r = e.R * Math.sqrt(rnd()) * 0.85;
          clumps.push([e.x + Math.cos(a) * r, e.z + Math.sin(a) * r, 0.25 + rnd() * 0.6]);
        }
      }
      for (let i = 0; i < e.n; i++) {
        let x, z;
        if (e.k === 'tree') {
          if (rnd() < 0.45) { const a = rnd() * 6.283, r = e.R * 1.2 * Math.sqrt(rnd()); x = e.x + Math.cos(a) * r; z = e.z + Math.sin(a) * r; }
          else { const cl = clumps[Math.floor(rnd() * clumps.length)]; x = cl[0] + gauss() * cl[2]; z = cl[1] + gauss() * cl[2]; }
        } else if (e.k === 'drift') {
          // più fitte contro il bordo e al centro del mucchio
          const u = e.len * (0.5 + (rnd() + rnd() - 1) * 0.6), w = Math.abs(gauss()) * e.w;
          x = e.ax + e.tx * u + e.nx * w; z = e.az + e.tz * u + e.nz * w;
        } else if (rnd() < 0.45) { x = e.x0 + rnd() * (e.x1 - e.x0); z = e.z0 + rnd() * (e.z1 - e.z0); }
        else { const cl = clumps[Math.floor(rnd() * clumps.length)]; x = cl[0] + gauss() * cl[2]; z = cl[1] + gauss() * cl[2]; }
        if (x < tx || x >= tx + CH || z < tz || z >= tz + CH) continue;
        // quota della superficie più alta vista dall'alto (nell'immagine la riga 0 è a sud)
        const ix = Math.min(RES - 1, Math.floor(((x - tx) / CH) * RES)), iy = Math.min(RES - 1, Math.floor((1 - (z - tz) / CH) * RES));
        const pk = (iy * RES + ix) * 4;
        if (px[pk + 2] < 128) continue;
        const y = ((px[pk] + px[pk + 1] / 255) / 255) * Y_SPAN + Y_MIN;
        if (y > 0.45 || y < Y_MIN + 0.2) continue;
        const rot = rnd() * 6.283, sz = rnd(), sh = rnd(), sh2 = rnd(), cu = rnd(), ci = rnd(), j1 = rnd(), j2 = rnd(), j3 = rnd();
        if (e.k === 'tree' && rnd() < 0.88 && this.inLane(x, z) > 0.7) continue;
        if (e.P && !Collision.pointInPoly(x, z, e.P)) continue;
        let wet = false; for (const p of rivers) if (Collision.pointInPoly(x, z, p)) { wet = true; break; }
        if (wet) continue;
        let u = cu, grp = mix[0][0];
        for (const [k, w] of mix) { if (u < w) { grp = k; break; } u -= w; }
        const l = PALC[grp];
        const b = l[Math.floor(ci * l.length)], f = 0.82 + j3 * 0.36; // luminosità e tinta un po' diverse per foglia
        c.setRGB(b.r * f * (0.94 + j1 * 0.12), b.g * f * (0.92 + j2 * 0.16), b.b * f);
        const shape = e.shape >= 0 && sh < 0.7 ? e.shape : Math.floor(sh2 * 4);
        out.push(x, y, z, rot, (0.1 + sz * 0.08) * (shape === 2 ? 1.15 : 1), c.r, c.g, c.b, shape);
      }
    }
    return true;
  }

  // ---------------------------------------------------------------- riquadri
  _tileList(tx, tz) {
    const L = this._list; L.length = 0;
    const x0 = tx, x1 = tx + CH, z0 = tz, z1 = tz + CH;
    for (const m of this._all) {
      if (!m.isEnabled()) continue;
      const bb = m.getBoundingInfo().boundingBox;
      if (bb.maximumWorld.x < x0 || bb.minimumWorld.x > x1 || bb.maximumWorld.z < z0 || bb.minimumWorld.z > z1) continue;
      L.push(m);
    }
  }

  _build(key, tx, tz) {
    this.cam.place(tx + CH / 2, tz + CH / 2);
    this._tileList(tx, tz);
    if (!this.rtt.isReadyForRendering()) return;
    // il materiale della mappa si compila (in parallelo, se il driver lo permette) per ogni variante di mesh:
    // finché non è pronto per tutte si aspetta, invece di bloccare il frame
    for (const m of this._list) if (!this.heightMat.isReady(m, !!(m.hasThinInstances || m.hasInstances))) return;
    this.tiles.set(key, null); // in costruzione
    this.busy = true;
    this.rtt.render(false);
    this._read().then((px) => {
      this.busy = false;
      if (!this.tiles.has(key)) return;
      const p = new Uint8Array((px || this.pixels).buffer || px);
      // se i materiali non erano ancora compilati la mappa è vuota: riprova più tardi
      let cov = 0; for (let i = 2; i < p.length; i += 64) if (p[i] > 128) cov++;
      if (cov < (p.length / 64) * 0.3) { this.tiles.delete(key); return; }
      // le foglie si generano a pezzi nei frame successivi (vedi update)
      this.busy = true;
      // solo i poligoni del fiume che toccano il riquadro
      const rivers = this.world.riverPolys.filter((q) => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const [x, z] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        return x1 >= tx && x0 <= tx + CH && z1 >= tz && z0 <= tz + CH;
      });
      this.job = { key, tx, tz, px: p.slice(), rivers, ei: 0, out: [] };
    }, (e) => { console.warn('mappa delle foglie', e); this.busy = false; this.tiles.delete(key); });
  }

  // lettura asincrona della mappa (WebGL2: pixel pack buffer + fence), per non fermare la CPU ad aspettare la GPU
  _read() {
    const eng = E.engine, gl = eng._gl;
    if (eng.webGLVersion >= 2 && eng._readPixelsAsync) {
      eng.bindFramebuffer(this.rtt.renderTarget);
      const p = eng._readPixelsAsync(0, 0, RES, RES, gl.RGBA, gl.UNSIGNED_BYTE, this.pixels);
      eng.unBindFramebuffer(this.rtt.renderTarget);
      if (p) return p;
    }
    return this.rtt.readPixels(0, 0, this.pixels, true);
  }

  _fill(key, tx, tz, a) {
    // ordine casuale: i primi N sono un sottoinsieme uniforme (diradamento con la distanza)
    let seed = (Math.imul(tx, 73856093) ^ Math.imul(tz, 19349663)) >>> 0;
    const n0 = Math.min(MAX_TILE, a.length / STRIDE), N = a.length / STRIDE;
    for (let i = 0; i < n0; i++) {
      const j = i + Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * (N - i));
      for (let q = 0; q < STRIDE; q++) { const t = a[i * STRIDE + q]; a[i * STRIDE + q] = a[j * STRIDE + q]; a[j * STRIDE + q] = t; }
    }
    let mesh = this.pool.pop();
    if (!mesh) {
      mesh = new Mesh('leafTile', E.scene);
      this.base.geometry.copy('leafTileGeo' + this.tiles.size + '_' + Math.random().toString(36).slice(2, 7)).applyToMesh(mesh);
      mesh.material = this.mat;
      mesh.receiveShadows = true;
      mesh.isPickable = false;
      mesh.layerMask = E.MAIN_LAYER;
      mesh.thinInstanceRegisterAttribute('aLeaf', 1);
      mesh.userData = { cap: 0 };
    }
    const U = mesh.userData;
    if (!U.M || U.cap < n0) { U.cap = Math.max(1, n0); U.M = new Float32Array(U.cap * 16); U.C = new Float32Array(U.cap * 4); U.S = new Float32Array(U.cap); }
    const { M, C, S } = U;
    let n = 0;
    for (let i = 0; i < n0; i++) {
      const o = i * STRIDE, x = a[o], y = a[o + 1], z = a[o + 2], rot = a[o + 3], sc = a[o + 4];
      // rotazione Eulero YXZ (giro attorno alla verticale più una piccola inclinazione) e scala, scritte a mano
      const rx = Math.sin(rot * 7.1) * 0.22, rz = Math.cos(rot * 5.3) * 0.22;
      const ca = Math.cos(rx), sa = Math.sin(rx), cy = Math.cos(rot), sy = Math.sin(rot), ce = Math.cos(rz), sf = Math.sin(rz);
      const sx = sc * 1.15, m = n * 16;
      M[m] = (cy * ce + sy * sf * sa) * sx; M[m + 1] = ca * sf * sx; M[m + 2] = (cy * sf * sa - sy * ce) * sx; M[m + 3] = 0;
      M[m + 4] = (sy * ce * sa - cy * sf) * sc; M[m + 5] = ca * ce * sc; M[m + 6] = (sy * sf + cy * ce * sa) * sc; M[m + 7] = 0;
      M[m + 8] = ca * sy * sc; M[m + 9] = -sa * sc; M[m + 10] = ca * cy * sc; M[m + 11] = 0;
      M[m + 12] = x; M[m + 13] = y + 0.012 + (i % 7) * 0.0015; M[m + 14] = z; M[m + 15] = 1;
      C[n * 4] = a[o + 5]; C[n * 4 + 1] = a[o + 6]; C[n * 4 + 2] = a[o + 7]; C[n * 4 + 3] = 1;
      S[n] = a[o + 8];
      n++;
    }
    mesh.thinInstanceSetBuffer('matrix', M, 16, false);
    mesh.thinInstanceSetBuffer('color', C, 4, false);
    mesh.thinInstanceSetBuffer('aLeaf', S, 1, false);
    mesh.thinInstanceCount = n;
    U.n = n; U.shown = n; U.cx = tx + CH / 2; U.cz = tz + CH / 2;
    mesh.thinInstanceRefreshBoundingInfo(false);
    mesh.setEnabled(n > 0);
    this.tiles.set(key, mesh);
  }

  update(dt, camera, playerPos) {
    this.U.uPlayer.value.copy(playerPos);
    const cx = camera.position.x, cz = camera.position.z;
    for (const [key, mesh] of this.tiles) {
      if (!mesh) continue;
      const d = Math.hypot(mesh.userData.cx - cx, mesh.userData.cz - cz);
      if (d > RADIUS + CH * 1.2) { mesh.setEnabled(false); this.pool.push(mesh); this.tiles.delete(key); continue; }
      const k = d < 26 ? 1 : d < 42 ? 0.55 : 0.28;
      const shown = Math.floor(mesh.userData.n * k);
      if (shown !== mesh.userData.shown) { mesh.userData.shown = shown; mesh.thinInstanceCount = shown; }
    }
    if (this.job) {
      const j = this.job;
      if (!this._leaves(j, performance.now() + 4)) return;
      this.job = null; this.busy = false;
      if (this.tiles.has(j.key)) this._fill(j.key, j.tx, j.tz, j.out);
      return;
    }
    if (this.busy) return;
    // un riquadro mancante per frame, il più vicino
    let best = null, bd = Infinity;
    const R = RADIUS + CH * 0.7;
    const i0 = Math.floor((cx - R) / CH), i1 = Math.floor((cx + R) / CH), j0 = Math.floor((cz - R) / CH), j1 = Math.floor((cz + R) / CH);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = i + ',' + j;
      if (this.tiles.has(key) || !this.em.has(key)) continue;
      const d = Math.hypot(i * CH + CH / 2 - cx, j * CH + CH / 2 - cz);
      if (d < R && d < bd) { bd = d; best = [key, i * CH, j * CH]; }
    }
    if (best) this._build(...best);
  }
}
