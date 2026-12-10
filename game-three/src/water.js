// Acqua del Brenta, delle rogge e degli specchi d'acqua: THREE.Water (Water2) con riflessi,
// rifrazione torbida e scorrimento. Le normal map sono generate proceduralmente (tileabili).
import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water2.js';

function normalMap(seed) {
  // rumore a valori tileabile (fbm su reticoli che si ripetono) → normali di increspature irregolari
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S);
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const octs = [8, 16, 32, 64].map((n) => ({ n, v: Array.from({ length: n * n }, rnd) }));
  const sm = (t) => t * t * (3 - 2 * t);
  const val = (o, x, y) => {
    const fx = (x / S) * o.n, fy = (y / S) * o.n, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const q = (i, j) => o.v[((iy + j) % o.n + o.n) % o.n * o.n + ((ix + i) % o.n + o.n) % o.n];
    return (q(0, 0) * (1 - tx) + q(1, 0) * tx) * (1 - ty) + (q(0, 1) * (1 - tx) + q(1, 1) * tx) * ty;
  };
  const H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0, a = 1;
    for (const o of octs) { v += val(o, x, y) * a; a *= 0.5; }
    H[y * S + x] = v;
  }
  const h = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 3.5, dy = (h(x, y + 1) - h(x, y - 1)) * 3.5;
    const n = new THREE.Vector3(-dx, 1, -dy).normalize();
    const i = (y * S + x) * 4;
    img.data[i] = (n.x * 0.5 + 0.5) * 255; img.data[i + 1] = (n.z * 0.5 + 0.5) * 255; img.data[i + 2] = n.y * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** geo: geometria piatta già in coordinate mondo (y = quota del pelo d'acqua) */
export function makeWater(geo, renderer) {
  // Water2 (come Reflector) vuole il piano nel suo XY locale con normale +Z
  const y0 = geo.attributes.position.getY(0);
  geo = geo.clone();
  geo.translate(0, -y0, 0);
  geo.rotateX(Math.PI / 2);
  const water = new Water(geo, {
    color: '#c9d2cf', scale: 0.35, flowDirection: new THREE.Vector2(0.15, 1), flowSpeed: 0.035, reflectivity: 0.06,
    textureWidth: 512, textureHeight: 512, normalMap0: normalMap(7), normalMap1: normalMap(91),
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = y0;
  // acqua torbida: la rifrazione (il fondo) sfuma in un verde-bruno profondo
  const m = water.material;
  m.uniforms.uDeep = { value: new THREE.Color('#0e1512') };
  m.uniforms.uMurk = { value: 1 };
  m.fragmentShader = m.fragmentShader
    .replace('uniform vec3 color;', 'uniform vec3 color;\nuniform vec3 uDeep;\nuniform float uMurk;')
    .replace('vec4 refractColor = texture2D( tRefractionMap, uv );', 'vec4 refractColor = mix( texture2D( tRefractionMap, uv ), vec4( uDeep, 1.0 ), uMurk );');
  // Costi: niente rifrazione (il Brenta è torbido: il fondo è un colore), il riflesso non
  // ricalcola le ombre ed esclude il layer 1 (erba e alberi dettagliati vicini).
  const base = water.onBeforeRender;
  water.onBeforeRender = (r, s, c) => {
    const auto = r.shadowMap.autoUpdate, ref = c.userData.refractor;
    r.shadowMap.autoUpdate = false;
    c.userData.refractor = true; // Refractor salta il rendering per le camere marcate così
    c.layers.disable(1);
    base(r, s, c);
    c.layers.enable(1);
    c.userData.refractor = ref;
    r.shadowMap.autoUpdate = auto;
  };
  return water;
}
