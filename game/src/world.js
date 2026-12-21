// Costruzione del mondo 3D di Fontaniva a partire dalla mappa OSM convertita.
import * as THREE from 'three';
import { asRoad } from './asphalt.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import lampObj from './models/streetlamp.obj?raw'; // lampione fornito dall'utente (Cinema 4D, unità in cm, Y in alto, braccio verso +X)
import { Collision } from './collision.js';
import { DETAILED, buildLandmarks } from './landmarks.js';
import { buildCivic, prepareMunicipio } from './civici.js';

const PLACE_BUILDINGS = {
  casa: 367672363,        // casa gialla di via Chiesa
  tabaccheria: 367671103, // tabaccheria-cartoleria col portico, via Monte Grappa angolo Piazza Umberto I
  bar: 367671711,         // Bar Centrale: corpo basso vetrato davanti alla facciata del Teatro Palladio
};
import { prepareStreets, buildStreets } from './viachiesa.js';
import { prepareUnderpasses, groundGeometry, buildUnderpasses } from './underpass.js';
import { prepareBrenta, buildBrenta } from './brenta.js';
import { buildHedges } from './hedges.js';
import { makeWater } from './water.js';
import { makeCarModel, bakeStaticCars } from './vehicle.js';
import { addTree } from './trees.js';
import { prepareRoggia, buildRoggia } from './roggia.js';
import { prepareAlpini, buildAlpini } from './alpini.js';
import { prepareChiesa } from './pizzeria.js';
import { prepareMarconi } from './marconi.js';
import { prepareNichele } from './nichele.js';
import { prepareFornaci } from './fornaci.js';
import { prepareRomaNord } from './romanord.js';
import { prepareRomaSud } from './romasud.js';
import { prepareCasaMarconi } from './casamarconi.js';
import { prepareMarconiSud } from './marconisud.js';
import { prepareScotti } from './scotti.js';
import { prepareEst } from './chiesaest.js';
import { prepareVerdi } from './verdi.js';
import { prepareBar } from './barpiazza.js';
import { preparePasticceria } from './pasticceria.js';
import { preparePatronato, narrowSagrato, patronatoDoor } from './patronato.js';
import { E } from './engine.js';

// contenuti statici: convertiti in Babylon una volta sola e congelati (vedi Bridge.bake);
// alla scena three si aggiungono solo le cose che si muovono o si animano (auto, luci)
let SCENE = null;
const bake = (...objs) => { for (const o of objs) E.bridge.bake(o, SCENE); };

// --- utilità -------------------------------------------------------------
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const toZ = (y) => -y; // nord (dati) → -z (three)

function signedArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]);
  return a / 2;
}

function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function noiseFill(g, w, h, base, amp, n = 4000, size = 2) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = (Math.random() - 0.5) * amp;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(Math.random() * w, Math.random() * h, size * Math.random() + 1, size * Math.random() + 1);
  }
}

function makeTextures() {
  const T = {};
  // Intonaco con finestre e scuri: 1 modulo = 3m x 3m
  T.wall = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.12, 6000);
    // colature verticali leggere
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(60,50,40,${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h * 0.5, 2 + Math.random() * 6, 40 + Math.random() * 120); }
    // finestra con scuri verdi veneti
    const wx = 96, wy = 70, ww = 64, wh = 110;
    g.fillStyle = '#2e3d2c'; g.fillRect(wx - 30, wy, 28, wh); g.fillRect(wx + ww + 2, wy, 28, wh);
    g.strokeStyle = 'rgba(0,0,0,.35)';
    for (let y = wy + 6; y < wy + wh; y += 8) { g.beginPath(); g.moveTo(wx - 30, y); g.lineTo(wx - 2, y); g.moveTo(wx + ww + 2, y); g.lineTo(wx + ww + 30, y); g.stroke(); }
    g.fillStyle = '#d9d2c4'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
    g.fillStyle = '#121416'; g.fillRect(wx, wy, ww, wh);
    g.fillStyle = '#2a2e33'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh / 2 - 2, ww, 4);
    g.fillStyle = '#cfc6b4'; g.fillRect(wx - 8, wy + wh + 4, ww + 16, 8);
  });
  T.industrial = canvasTex(128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.15, 2500);
    for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, h); }
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(110,60,30,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 30 + Math.random() * 60); }
  });
  T.stone = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.18, 5000);
    g.strokeStyle = 'rgba(0,0,0,.15)';
    for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 32; x < w; x += 64) g.strokeRect(x, y, 64, 32);
  });
  T.roof = canvasTex(128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.2, 1500);
    for (let y = 0; y < h; y += 12) {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 3);
      for (let x = (y / 12) % 2 * 8; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y, 2, 12); }
    }
  });
  T.asphalt = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.25, 9000, 1.5);
    for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5; g.beginPath(); let x = Math.random() * w; g.moveTo(x, 0); for (let y = 0; y < h; y += 20) { x += (Math.random() - 0.5) * 20; g.lineTo(x, y); } g.stroke(); }
  });
  T.ground = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.3, 12000, 2);
    for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.15})`; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y - 6); g.stroke(); }
  });
  T.field = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.25, 8000, 2);
    for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 4); }
  });
  // Porfido trentino a correre: cubetti rettangolari rosa/grigi/viola
  T.porfido = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6d625c'; g.fillRect(0, 0, w, h);
    const cols = ['#a08a84', '#8f8079', '#b09a90', '#7f7470', '#a3958c', '#94827e', '#b5a59a', '#8a7a80'];
    for (let y = 0; y < h; y += 26) {
      let x = -Math.random() * 40;
      while (x < w) {
        const bw = 34 + Math.random() * 40;
        g.fillStyle = cols[Math.floor(Math.random() * cols.length)];
        g.fillRect(x + 2, y + 2, bw - 3, 22);
        for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(x + 2 + Math.random() * bw, y + 2 + Math.random() * 20, 4, 3); }
        x += bw;
      }
    }
  });
  T.gravel = canvasTex(256, 256, (g, w, h) => {
    noiseFill(g, w, h, '#ffffff', 0.4, 14000, 2.5);
  });
  return T;
}

// --- geometrie ----------------------------------------------------------
function shapeFrom(poly, holes) {
  const s = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes || []) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return s;
}

function flatGeom(poly, holes, y, uvScale = 1 / 8) {
  const g = new THREE.ShapeGeometry(shapeFrom(poly, holes));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale);
  return g;
}

function ribbon(pts, width, y, caps = true) {
  // pts in dati (x, y nord). Restituisce geometria con UV in metri/8.
  const pos = [], uv = [], idx = [];
  const half = width / 2;
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    let nx = -dy, ny = dx;
    // miter limitato
    let m = 1;
    if (i > 0 && i < pts.length - 1) {
      const d1x = p[0] - a[0], d1y = p[1] - a[1], l1 = Math.hypot(d1x, d1y) || 1;
      const n1x = -d1y / l1, n1y = d1x / l1;
      const dot = n1x * nx + n1y * ny;
      m = Math.min(2, 1 / Math.max(0.5, dot));
    }
    if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    pos.push(p[0] + nx * half * m, y, toZ(p[1] + ny * half * m));
    pos.push(p[0] - nx * half * m, y, toZ(p[1] - ny * half * m));
    uv.push(0, acc / 8, width / 8, acc / 8);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const parts = [g];
  if (caps) {
    for (const p of [pts[0], pts[pts.length - 1]]) {
      if (typeof caps === 'function' && !caps(p)) continue;
      const c = new THREE.CircleGeometry(half, 10);
      c.rotateX(-Math.PI / 2); c.translate(p[0], y - 0.002, toZ(p[1]));
      const cu = c.attributes.uv, cp = c.attributes.position;
      for (let i = 0; i < cp.count; i++) cu.setXY(i, cp.getX(i) / 8, cp.getZ(i) / 8);
      parts.push(c.toNonIndexed());
    }
    return mergeGeometries(parts.map((x) => (x.index ? x.toNonIndexed() : x)).map(stripTo(['position', 'uv'])));
  }
  return g;
}

// carreggiata asfaltata: come ribbon(), ma con i dati per asphalt.js: uv = (-1..1 di traverso, metri lungo la via),
// colore = (dissolvenza delle tracce verso gli incroci, semilarghezza / 10, 0)
function laneRibbon(road, y, junction) {
  const P = road.pts.map((p) => [p[0], p[1]]), w = road.w, fadeIn = junction(P[0]), fadeOut = junction(P[P.length - 1]);
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const cut = Math.min(10, len * 0.4);
  const split = (d) => { // vertice in più a d metri dall'inizio
    let a = 0;
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (a + l > d) { const t = (d - a) / l; if (l * t > 0.2 && l * (1 - t) > 0.2) P.splice(i, 0, [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]); return; }
      a += l;
    }
  };
  if (fadeIn) split(cut);
  if (fadeOut) split(len - cut);
  const g = ribbon(P, w, y), uv = g.attributes.uv, n = (P.length - 1) * 6, col = new Float32Array(uv.count * 3), off = Math.floor(Math.abs(P[0][0] * 7.3 + P[0][1] * 3.1)) % 2000;
  for (let i = 0; i < uv.count; i++) {
    const strip = i < n, al = strip ? uv.getY(i) * 8 : 0;
    const f = !strip || (fadeIn && al < 0.05) || (fadeOut && al > len - 0.05) ? 0 : 1;
    col[i * 3] = f; col[i * 3 + 1] = w / 20;
    if (strip) uv.setXY(i, (uv.getX(i) * 16) / w - 1, al + off); else uv.setXY(i, 0, 0);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const PLASTER = ['#d9c9a3', '#e3d6bb', '#cfa98a', '#e8e0cf', '#c9b48c', '#d8b9a0', '#bfb8a8', '#e0c99a', '#b9a58a'];

function buildingGeom(b, rand) {
  // b.poly in dati; restituisce {walls, roof} con colori per vertice
  let pts = b.poly.slice();
  if (signedArea(pts) < 0) pts.reverse(); // antiorario (in dati, x est / y nord)
  const h = b.h;
  const wallCol = new THREE.Color(
    b.k === 'industrial' || (b.k === 'yes' && b.area > 900) ? ['#8d8f8c', '#9a958a', '#7d8288'][Math.floor(rand() * 3)] :
    b.k === 'shed' || b.k === 'garage' ? ['#8a7a66', '#9b8f7a', '#a39a8a'][Math.floor(rand() * 3)] :
    b.k === 'church' ? '#e6dfd0' :
    PLASTER[Math.floor(rand() * PLASTER.length)]);
  const pos = [], uv = [], col = [], nor = [];
  let per = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[(i + 1) % n];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const ax = a[0], az = toZ(a[1]), cx = c[0], cz = toZ(c[1]);
    // normale esterna (antiorario in dati → esterno a destra)
    const nx = (c[1] - a[1]) / (len || 1), nz = (c[0] - a[0]) / (len || 1);
    const u0 = per / 3, u1 = (per + len) / 3, v1 = h / 3;
    pos.push(ax, 0, az, cx, 0, cz, cx, h, cz, ax, 0, az, cx, h, cz, ax, h, az);
    uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
    for (let k = 0; k < 6; k++) { nor.push(nx, 0, nz); col.push(wallCol.r, wallCol.g, wallCol.b); }
    per += len;
  }
  const walls = new THREE.BufferGeometry();
  walls.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  walls.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  walls.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  walls.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));

  // Tetto
  let roof;
  const tile = new THREE.Color(['#9c4f34', '#a65a3a', '#8b4a33', '#7f4b3a', '#a0623f'][Math.floor(rand() * 5)]);
  const isPitched = n === 4 && b.area < 600 && b.k !== 'industrial' && b.k !== 'greenhouse';
  if (isPitched) {
    const L = (i) => Math.hypot(pts[(i + 1) % 4][0] - pts[i][0], pts[(i + 1) % 4][1] - pts[i][1]);
    let p = pts;
    if (L(0) + L(2) < L(1) + L(3)) p = [pts[1], pts[2], pts[3], pts[0]];
    const mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const m12 = mid(p[1], p[2]), m30 = mid(p[3], p[0]);
    const span = Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1]);
    const rh = Math.min(3.5, span * 0.28);
    const V = (q, y) => [q[0], y, toZ(q[1])];
    const tris = [
      [V(p[0], h), V(p[1], h), V(m12, h + rh)], [V(p[0], h), V(m12, h + rh), V(m30, h + rh)],
      [V(p[2], h), V(p[3], h), V(m30, h + rh)], [V(p[2], h), V(m30, h + rh), V(m12, h + rh)],
    ];
    const gables = [[V(p[1], h), V(p[2], h), V(m12, h + rh)], [V(p[3], h), V(p[0], h), V(m30, h + rh)]];
    const rp = [], ruv = [], rc = [];
    for (const t of tris) for (const v of t) { rp.push(...v); ruv.push(v[0] / 2, v[2] / 2 + v[1] / 2); rc.push(tile.r, tile.g, tile.b); }
    roof = new THREE.BufferGeometry();
    roof.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
    roof.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
    roof.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
    roof.computeVertexNormals();
    // timpani nel materiale dei muri
    const gp = [], guv = [], gc = [];
    for (const t of gables) for (const v of t) { gp.push(...v); guv.push((v[0] + v[2]) / 3, v[1] / 3); gc.push(wallCol.r, wallCol.g, wallCol.b); }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    gg.setAttribute('uv', new THREE.Float32BufferAttribute(guv, 2));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    gg.computeVertexNormals();
    // forza normali coerenti: i timpani sono verticali, ok
    return { walls: mergeGeometries([walls, gg]), roof };
  }
  roof = flatGeom(pts, b.holes, h, 1 / 2);
  const flat = new THREE.Color(b.k === 'industrial' || b.area > 900 ? '#6d6e6c' : '#7c6f63');
  const rc = [];
  for (let i = 0; i < roof.attributes.position.count; i++) rc.push(flat.r, flat.g, flat.b);
  roof.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3));
  roof.deleteAttribute('normal'); roof.computeVertexNormals();
  return { walls, roof };
}

// --- costruzione ---------------------------------------------------------
export async function buildWorld(scene, map, step = async () => {}) { // step(chiave): inizio di una fase, per la barra di caricamento (main.js)
  await step('prepare');
  SCENE = scene;
  const T = makeTextures();
  const col = new Collision();
  const world = { map, collision: col, textures: T, lamps: [], places: {}, roadGraph: null, riverPolys: [], doors: {}, flickerLamps: [], groundY: () => 0 };
  preparePatronato(map); // piazza del Sagrato 5: facciata unica, strada stretta accanto al Duomo
  prepareChiesa(map); // via Chiesa: asse a metà fra le case, pizzeria arretrata
  prepareEst(map); // via Chiesa dalla pizzeria alla casa di Marco: asse, piante corrette, porta di casa
  prepareVerdi(map); // via Chiesa fino a via Verdi e via Verdi: assi rilevati, cinema
  prepareMarconi(map); // via Marconi: asse spostato a nord sulle panoramiche 2025 (fino a 4 m davanti al vecchio bar)
  prepareNichele(map); // via Roma: palazzo della macelleria spostato sul fronte rilevato (marciapiede di 2 m)
  prepareFornaci(map); // via Roma sud: casa rossa d'angolo e palazzo rosa allungati fino al marciapiede, tolti i due fronti bassi
  prepareRomaNord(map); // via Roma nord: la casa gialla assorbe il pezzo basso di OSM in testata
  prepareStreets(map); // allarga via Chiesa e riserva le sue case alla ricostruzione dettagliata
  narrowSagrato(map);
  prepareUnderpasses(map); // trincee dei sottopassi ferroviari: buco nel terreno, strade incassate
  prepareBrenta(map); // valle del fiume: buco nel terreno, aree ritagliate, acqua del letto, strade adagiate, ponti
  prepareRoggia(map); // roggia di via Maglio: alveo scavato, parcheggio di via degli Alpini
  prepareCasaMarconi(map); // casa d'angolo via Marconi / via M. Cittadella Vigodarzere (casamarconi.js)
  prepareScotti(map); // la stradina parte a est della cappella; bosco e radura del parco di villa Scotti (scotti.js)
  prepareMarconiSud(map); // villa gialla davanti al parco, casa bianca dietro, ciclabile scostata dalla facciata (marconisud.js)
  prepareRomaSud(map); // via Roma sud fra la posta e il canale; il canale scavato fino alla ferrovia (dopo la roggia: ne riprende il corso d'acqua)
  prepareAlpini(map); // via degli Alpini, vicolo Kolbe, parcheggi e giardino delle scuole
  prepareBar(map); // corpo basso del Palladio col portico (collider arretrato), fontana scavata nella piazza
  prepareMunicipio(map); // municipio 7 m più vicino a via Roma, come sul satellite
  preparePasticceria(map); // villa della pasticceria 2,4 m più a sud e ruotata, come nelle foto di via Roma
  await step('ground');
  world.roadDepth = makeRoadDepth(map); // dopo le prepare*, che cambiano le larghezze

  const b = map.bounds;
  const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  const W = b.maxX - b.minX + 1600, H = b.maxY - b.minY + 1600;

  // Terreno
  const groundMat = new THREE.MeshStandardMaterial({ color: '#4a5135', map: T.ground, roughness: 1 });
  T.ground.repeat.set(W / 10, H / 10);
  const ground = new THREE.Mesh(groundGeometry(W, H, cx, cy), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0, toZ(cy));
  ground.receiveShadow = true;
  bake(ground);
  world.grassSources = [{ mesh: ground, kind: 'base' }]; // superfici dove cresce l'erba (vedi grass.js)

  // Aree
  const AREA = {
    forest: ['#2f3a24', T.ground, 0.02], scrub: ['#47502f', T.ground, 0.02], farmland: ['#6a6440', T.field, 0.02],
    farmyard: ['#6e6450', T.gravel, 0.025], grass: ['#506535', T.ground, 0.025], industrial: ['#6b6a66', T.asphalt, 0.03],
    commercial: ['#6f6c66', T.asphalt, 0.03], quarry: ['#8a806c', T.gravel, 0.03], cemetery: ['#4c5a3d', T.ground, 0.03],
    residential: null, park: ['#4b6a36', T.ground, 0.035], pitch: ['#3e6a33', T.ground, 0.04], parking: ['#4a4a4c', T.asphalt, 0.045],
    plaza: ['#ffffff', T.porfido, 0.05], gravel: ['#958d7a', T.gravel, 0.03],
    wood: ['#3c4a2a', T.ground, 0.021], // bosco del parco di villa Scotti, senza alberi casuali (scotti.js)
    wheat: ['#9c8446', T.field, 0.022], whiteGravel: ['#d9d3c4', T.gravel, 0.04], // campi di grano e piazzale bianco (viachiesa.js)
  };
  const areaGeoms = {};
  for (const a of map.areas) {
    // i parcheggi del centro sono pavimentati in porfido come le piazze
    const k = a.k === 'parking' && !a.asphalt && Math.hypot(a.poly[0][0], a.poly[0][1]) < 250 ? 'plaza' : a.k;
    const def = AREA[k];
    if (!def) continue;
    (areaGeoms[k] ||= []).push(flatGeom(a.poly, a.holes, def[2], k === 'plaza' ? 1 / 6 : 1 / 8));
  }
  for (const [k, list] of Object.entries(areaGeoms)) {
    const [c, tex, y] = AREA[k];
    const am = new THREE.MeshStandardMaterial({ color: c, map: tex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -y * 100 });
    const m = new THREE.Mesh(mergeGeometries(list), tex === T.asphalt ? asRoad(am, 'tar') : am);
    m.receiveShadow = true;
    bake(m);
    if (['grass', 'park', 'forest', 'scrub', 'cemetery', 'farmland', 'wheat', 'wood'].includes(k)) world.grassSources.push({ mesh: m, kind: k });
  }

  // Acqua
  const waterMat = new THREE.MeshStandardMaterial({ color: '#1d2a2c', roughness: 0.08, metalness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  world.waterMat = waterMat;
  const wg = [], wgR = [];
  for (const w of map.water) {
    (w.y != null ? wgR : wg).push(flatGeom(w.poly, w.holes, w.y ?? 0.06)); // w.y: pelo dell'acqua del Brenta, in fondo alla valle
    const p = w.poly.map(([x, y]) => [x, toZ(y)]);
    if (w.y != null) { p.y = w.y; p.holes = (w.holes || []).map((h) => h.map(([x, y]) => [x, toZ(y)])); }
    world.riverPolys.push(p);
  }
  // in acqua? (le isole del fiume sono buchi; chi è su un ponte sopra il fiume non è in acqua)
  world.isWater = (x, z, y = null) => world.riverPolys.some((p) => (p.y == null || y == null || y < p.y + 1.5) &&
    Collision.pointInPoly(x, z, p) && !(p.holes || []).some((h) => Collision.pointInPoly(x, z, h)));
  for (const ww of map.waterways) {
    if (ww.t === 'river' || ww.deep) continue; // deep: scavata (roggia.js); il fiume ha già il poligono
    wg.push(ribbon(ww.pts, ww.w, 0.07, false));
  }
  const waterGeo = mergeFlat(wg);
  bake(new THREE.Mesh(waterGeo, waterMat)); // versione economica, visibile da lontano
  // superficie con riflessi e scorrimento (Water2), attiva solo vicino all'acqua
  const wg2 = waterGeo.clone(), pos = wg2.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, 0.075);
  world.water = makeWater(wg2); // mesh Babylon (WaterMaterial), accesa da main.js vicino all'acqua
  world.waterPts = [];
  for (let i = 0; i < pos.count; i += 3) world.waterPts.push(pos.getX(i), pos.getZ(i));
  // il Brenta in fondo alla valle: materiale suo (verde-azzurro, scorre), stessa accensione per vicinanza
  world.waters = [[world.water, world.waterPts]];
  if (wgR.length) {
    const rg = mergeFlat(wgR);
    bake(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#3b5a56', roughness: 0.12, metalness: 0.2 }))); // senza spostamento di profondità: altrimenti buca le sponde
    const rg2 = rg.clone(), rp = rg2.attributes.position, pts = [];
    for (let i = 0; i < rp.count; i++) rp.setY(i, rp.getY(i) + 0.015);
    for (let i = 0; i < rp.count; i += 3) pts.push(rp.getX(i), rp.getZ(i));
    world.waterRiver = makeWater(rg2, [], { river: true });
    world.waters.push([world.waterRiver, pts]);
  }

  // Strade
  await step('roads');
  const roadMat = asRoad(new THREE.MeshStandardMaterial({ color: '#4a4a4c', vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 }), 'lane');
  const isSoft = (r) => ['path', 'track', 'footway', 'steps'].includes(r.t), nodeKey = (p) => Math.round(p[0] * 5) + ',' + Math.round(p[1] * 5), deg = new Map();
  for (const r of map.roads) if (!isSoft(r)) r.pts.forEach((p, i) => { const k = nodeKey(p); deg.set(k, (deg.get(k) || 0) + (i && i < r.pts.length - 1 ? 2 : 1)); });
  const junction = (p) => deg.get(nodeKey(p)) !== 2; // due tronconi della stessa via si continuano senza stacco
  const pathMat = new THREE.MeshStandardMaterial({ color: '#8b8170', map: T.gravel, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
  const rg = [], pg = [], whg = [], pvg = [];
  // agli incroci le carreggiate si sovrappongono: a ognuna una quota di un millimetro e mezzo diversa dalle vicine (le larghe
  // sopra), altrimenti tracce e rattoppi sfarfallano
  const level = new Map(), taken = new Map();
  for (const r of map.roads.filter((r) => !isSoft(r) && !r.sunk && !r.white && !r.paved).sort((a, b) => b.w - a.w)) {
    const used = new Set(r.pts.flatMap((p) => taken.get(nodeKey(p)) || []));
    let l = 0; while (used.has(l) && l < 6) l++;
    level.set(r, l);
    for (const p of r.pts) { const k = nodeKey(p); (taken.get(k) || taken.set(k, []).get(k)).push(l); }
  }
  for (const r of map.roads) {
    if (r.sunk) continue; // nella trincea di un sottopasso (underpass.js)
    if (r.white) { whg.push(ribbon(r.pts, r.w, 0.088)); continue; } // strada bianca in ghiaia (viachiesa.js)
    if (r.paved) { // [x, y, d]: il capo vicino a (x, y) si accorcia di d metri, per non lastricare la strada su cui sbocca
      const pts = r.pts.map((p) => [...p]), cuts = Array.isArray(r.paved[0]) ? r.paved : [r.paved]; // uno o più capi da accorciare
      for (const [ex, ey, d0] of cuts) for (const head of [true, false]) { // toglie d metri dal capo vicino a (x, y), anche su più tratti
        const end = () => (head ? 0 : pts.length - 1), nxt = () => (head ? 1 : pts.length - 2);
        if (Math.hypot(pts[end()][0] - ex, pts[end()][1] - ey) > 1.5) continue;
        let d = d0;
        while (pts.length > 2) { const i = end(), j = nxt(), l = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); if (l > d + 0.5) break; d -= l; if (head) pts.shift(); else pts.pop(); }
        const i = end(), j = nxt(), l = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]), t = Math.min(0.9, d / l);
        pts[i] = [pts[i][0] + (pts[j][0] - pts[i][0]) * t, pts[i][1] + (pts[j][1] - pts[i][1]) * t];
      }
      pvg.push(ribbon(pts, r.w, 0.0925, (p) => cuts.every(([ex, ey, d]) => Math.hypot(p[0] - ex, p[1] - ey) > d + 1.5))) /* niente testata tonda sulla via principale */; continue;
    } // piazza lastricata in masselli (viachiesa.js)
    if (isSoft(r)) pg.push(ribbon(r.pts, r.w, 0.085)); else rg.push(laneRibbon(r, 0.0915 - level.get(r) * 0.0015, junction));
  }
  if (whg.length) { const wm = new THREE.Mesh(mergeFlat(whg), new THREE.MeshStandardMaterial({ color: '#d6cfbf', map: T.gravel, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 })); wm.receiveShadow = true; bake(wm); }
  if (pvg.length) { const T2 = T.porfido.clone(); T2.repeat.set(2.2, 2.2); T2.needsUpdate = true; const vm = new THREE.Mesh(mergeFlat(pvg), new THREE.MeshStandardMaterial({ color: '#d4bcb0', map: T2, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 })); vm.receiveShadow = true; bake(vm); }
  const roadGeo = mergeGeometries(rg.map((x) => stripTo(['position', 'uv', 'color'])(x))); roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true; bake(roadMesh);
  if (pg.length) { const pm = new THREE.Mesh(mergeFlat(pg), pathMat); pm.receiveShadow = true; bake(pm); }
  // Ferrovia
  if (map.rail.length) {
    const rails = map.rail.map((p) => ribbon(p, 3.2, 0.1, false));
    bake(new THREE.Mesh(mergeFlat(rails), new THREE.MeshStandardMaterial({ color: '#5d554b', map: T.gravel, roughness: 1 })));
  }

  // Edifici, a riquadri per il frustum culling
  await step('houses');
  const wallMat = new THREE.MeshStandardMaterial({ map: T.wall, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const indMat = new THREE.MeshStandardMaterial({ map: T.industrial, vertexColors: true, roughness: 0.8, metalness: 0.2, side: THREE.DoubleSide });
  const stoneMat = new THREE.MeshStandardMaterial({ map: T.stone, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const roofMat = new THREE.MeshStandardMaterial({ map: T.roof, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  world.buildingMats = [wallMat, indMat, stoneMat, roofMat];
  const TILE = 250;
  const tiles = new Map();
  const tileOf = (x, y) => `${Math.floor(x / TILE)},${Math.floor(y / TILE)}`;
  for (const bd of map.buildings) {
    let ax = 0, ay = 0;
    for (const p of bd.poly) { ax += p[0]; ay += p[1]; }
    ax /= bd.poly.length; ay /= bd.poly.length;
    bd.area = Math.abs(signedArea(bd.poly));
    bd.cx = ax; bd.cy = ay;
    const rand = rng(bd.id);
    const poly0 = col.addPolygon(bd.poly.map(([x, y]) => [x, toZ(y)]), bd.h, bd);
    bd.collider = poly0;
    if (DETAILED.has(bd.id)) continue; // ricostruiti in dettaglio da landmarks.js
    const { walls, roof } = buildingGeom(bd, rand);
    if (bd.baseY) { walls.translate(0, bd.baseY, 0); roof.translate(0, bd.baseY, 0); } // capanni nella golena del Brenta
    const kind = bd.k === 'church' ? 'stone' : (bd.k === 'industrial' || bd.area > 900 || bd.k === 'shed') ? 'ind' : 'wall';
    const key = tileOf(ax, ay);
    let t = tiles.get(key);
    if (!t) { t = { wall: [], ind: [], stone: [], roof: [] }; tiles.set(key, t); }
    t[kind].push(walls);
    t.roof.push(roof);
  }
  const mats = { wall: wallMat, ind: indMat, stone: stoneMat, roof: roofMat };
  const keep = stripTo(['position', 'normal', 'uv', 'color']);
  for (const t of tiles.values()) {
    for (const k of Object.keys(mats)) {
      if (!t[k].length) continue;
      const geo = mergeGeometries(t[k].map((g) => (g.index ? g.toNonIndexed() : g)).map(keep));
      const m = new THREE.Mesh(geo, mats[k]);
      m.castShadow = true; m.receiveShadow = true;
      bake(m);
    }
  }

  // Luoghi narrativi + porte
  world.places = map.places;
  // luoghi della storia spostati su edifici scelti (casa di Marco in via Chiesa, tabaccheria in via Monte Grappa)
  for (const [key, id] of Object.entries(PLACE_BUILDINGS)) {
    const bd = map.buildings.find((b) => b.id === id);
    if (!bd) continue;
    for (const b of map.buildings) if (b.place === key) delete b.place;
    bd.place = key;
    map.places[key] = { ...map.places[key], x: bd.cx, y: bd.cy, building: id };
  }
  for (const [key, p] of Object.entries(map.places)) {
    p.pos = new THREE.Vector3(p.x, p.yb ?? 0, toZ(p.y)); // yb: quota del luogo (il greto è in fondo alla valle)
    if (p.building) {
      const bd = map.buildings.find((q) => q.id === p.building);
      p.door = doorFor(bd, map.roads, col);
      p.bd = bd;
    }
  }

  { const door = patronatoDoor(), p = door.pos; map.places.patronato = { label: 'Patronato', x: p.x, y: -p.z, building: null, pos: p.clone(), door }; } // punto di interesse (poi.js)

  // vie ricostruite e luoghi del centro: tutto statico, le loro aggiunte alla scena vengono congelate
  const still = E.bridge.staticScene(scene);
  await step('landmarks');
  buildLandmarks(scene, world, T);
  await step('streets');
  buildStreets(still, world, T);
  await step('civic');
  buildCivic(still, world, T);
  await step('roggia');
  buildRoggia(still, world, T);
  buildAlpini(still, world, T);
  buildHedges(); // ciuffi di foglie istanziati sulle siepi registrate da vie e luoghi
  bakeStaticCars(scene);

  await step('trees');
  buildTrees(scene, map, col, world);
  buildLamps(scene, map, world);
  world.lamps.push(...(world.extraLamps || []));
  buildProps(scene, map, world, T);
  await step('brenta');
  buildBrenta(scene, world, T); // terreno della valle, ponti, greto
  world.roadGraph = buildRoadGraph(map.roads);
  buildUnderpasses(SCENE, world, T);
  buildHedges(); // i cespugli dei kit costruiti dopo la prima chiamata
  return world;
}

function mergeFlat(list) {
  const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)).map(stripTo(['position', 'uv'])));
  g.computeVertexNormals();
  return g;
}

function stripTo(keep) {
  return (g) => {
    for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k);
    if (keep.includes('normal') && !g.attributes.normal) g.computeVertexNormals();
    if (keep.includes('color') && !g.attributes.color) {
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 3).fill(1), 3));
    }
    if (keep.includes('uv') && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count * 2).fill(0), 2));
    return g;
  };
}

function doorFor(bd, roads, col) {
  // lato dell'edificio vicino a una strada, con lo spazio davanti libero
  const cands = [];
  const n = bd.poly.length;
  for (let i = 0; i < n; i++) {
    const a = bd.poly[i], c = bd.poly[(i + 1) % n];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 2.5) continue;
    const ex = c[0] - a[0], ey = c[1] - a[1];
    let nx = ey / len, ny = -ex / len;
    const mx0 = (a[0] + c[0]) / 2, my0 = (a[1] + c[1]) / 2;
    if ((mx0 + nx - bd.cx) ** 2 + (my0 + ny - bd.cy) ** 2 < (mx0 - bd.cx) ** 2 + (my0 - bd.cy) ** 2) { nx = -nx; ny = -ny; }
    for (const t of bd.doorAt ? [bd.doorAt] : [0.5, 0.3, 0.7]) { // doorAt: porta disegnata in facciata
      const mx = a[0] + ex * t, my = a[1] + ey * t;
      const px = mx + nx * 1.4, py = my + ny * 1.4;
      const free = !col.polyAt(px, -py) && !col.polyAt(mx + nx * 3, -(my + ny * 3));
      let dmin = Infinity;
      for (const r of roads) {
        if (['path', 'track', 'footway', 'steps'].includes(r.t)) continue;
        for (let k = 1; k < r.pts.length; k++) {
          const p = r.pts[k - 1], q = r.pts[k];
          if (Math.abs(p[0] - mx) > 200 && Math.abs(q[0] - mx) > 200) continue;
          const dx = q[0] - p[0], dy = q[1] - p[1];
          const l2 = dx * dx + dy * dy || 1;
          let u = ((mx - p[0]) * dx + (my - p[1]) * dy) / l2; u = Math.max(0, Math.min(1, u));
          const d = Math.hypot(mx - p[0] - dx * u, my - p[1] - dy * u);
          if (d < dmin) dmin = d;
        }
      }
      cands.push({ score: dmin + (free ? 0 : 1000), mx, my, nx, ny });
    }
  }
  cands.sort((p, q) => p.score - q.score);
  const b = cands[0];
  return { pos: new THREE.Vector3(b.mx + b.nx * 1.4, 0, toZ(b.my + b.ny * 1.4)), wall: new THREE.Vector3(b.mx, 0, toZ(b.my)), normal: new THREE.Vector3(b.nx, 0, -b.ny) };
}

function pointInPolyData(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function buildTrees(scene, map, col, world) {
  const rand = rng(1234);
  const items = [];
  const MAX = 11000;
  const forests = map.areas.filter((a) => ['forest', 'scrub', 'park', 'cemetery'].includes(a.k));
  for (const a of forests) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of a.poly) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const area = Math.abs(signedArea(a.poly));
    const density = a.k === 'forest' ? 1 / 55 : a.k === 'scrub' ? 1 / 90 : 1 / 250;
    const count = Math.min(6000, Math.floor(area * density));
    for (let i = 0; i < count * 1.6 && items.length < MAX; i++) {
      const x = minX + rand() * (maxX - minX), y = minY + rand() * (maxY - minY);
      if (!pointInPolyData(x, y, a.poly)) continue;
      if ((a.holes || []).some((h) => pointInPolyData(x, y, h))) continue;
      items.push({ x, y, k: a.k === 'cemetery' ? 'cypress' : rand() < 0.55 ? 'poplar' : 'willow' });
    }
  }
  // filari lungo il fiume (golena)
  for (const w of map.water) {
    if (w.k !== 'river') continue;
    const p = w.poly;
    for (let i = 0; i < p.length && items.length < MAX; i++) {
      const a = p[i], c = p[(i + 1) % p.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      for (let d = 0; d < len; d += 9) {
        const t = d / len;
        items.push({ x: a[0] + (c[0] - a[0]) * t + (rand() - 0.5) * 8, y: a[1] + (c[1] - a[1]) * t + (rand() - 0.5) * 8, k: rand() < 0.5 ? 'willow' : 'poplar' });
      }
    }
  }
  // escludi alberi dentro edifici o sulle strade principali (controllo grossolano)
  const ok = items.filter((t) => !col.polyAt(t.x, toZ(t.y)));
  // tutti gli alberi sono ez-tree (trees.js): qui si registrano specie, altezza e tinta
  const TINT = { poplar: [0xe8c860, 0xd8d070, 0xc8c868], willow: [0xb8c880, 0xc8b070, 0xa8c078], cypress: [0xa8c49a] };
  ok.forEach((t, i) => {
    const r = rand();
    const H = t.k === 'poplar' ? 14 + r * 10 : t.k === 'cypress' ? 9 + r * 4 : 7 + r * 5;
    const tints = TINT[t.k];
    const tint = new THREE.Color(tints[Math.floor(rand() * tints.length)]).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06);
    if (t.k === 'poplar') addTree('aspen', t.x, toZ(t.y), H, { tint });
    else if (t.k === 'cypress') addTree('pine', t.x, toZ(t.y), H, { tint, w: 0.42 });
    else addTree('broad', t.x, toZ(t.y), H, { tint, w: 1.1 });
    // tronco come ostacolo
    if (i % 2 === 0) {
      const X = t.x, Z = toZ(t.y), R = 0.35;
      col.addPolygon([[X - R, Z - R], [X + R, Z - R], [X + R, Z + R], [X - R, Z + R]], 1.2);
    }
  });
  world.treeCount = ok.length;
}

const NOT_CARRIAGEWAY = new Set(['path', 'footway', 'track', 'steps', 'cycleway', 'pedestrian']);
/** Quanto un punto (dati) sta dentro una carreggiata: metri dal bordo, negativo se è fuori da tutte. Serve a non piantare
 *  pali, segnali e recinzioni in mezzo a una strada, anche dove due vie si incrociano o la stessa via fa un gomito. */
function makeRoadDepth(map) {
  const C = 20, grid = new Map();
  for (const r of map.roads) {
    if (NOT_CARRIAGEWAY.has(r.t)) continue;
    const h = r.w / 2;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], s = { a, b, h };
      for (let gx = Math.floor((Math.min(a[0], b[0]) - h) / C); gx <= Math.floor((Math.max(a[0], b[0]) + h) / C); gx++)
        for (let gy = Math.floor((Math.min(a[1], b[1]) - h) / C); gy <= Math.floor((Math.max(a[1], b[1]) + h) / C); gy++) {
          const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s);
        }
    }
  }
  return (x, y) => {
    let best = -Infinity;
    for (const { a, b, h } of grid.get(Math.floor(x / C) + ',' + Math.floor(y / C)) || []) {
      const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.max(best, h - Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u));
    }
    return best;
  };
}

function buildLamps(scene, map, world) {
  const spots = [];
  const types = new Set(['residential', 'secondary', 'tertiary', 'unclassified', 'pedestrian', 'living_street']);
  for (const r of map.roads) {
    if (!types.has(r.t) || r.noLamps) continue;
    let acc = 0, side = 1;
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], c = r.pts[i];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const nx = -(c[1] - a[1]) / (len || 1), ny = (c[0] - a[0]) / (len || 1);
      for (let d = (32 - acc % 32); d < len; d += 32) {
        const t = d / len;
        const x = a[0] + (c[0] - a[0]) * t + nx * (r.w / 2 + 0.7) * side;
        const y = a[1] + (c[1] - a[1]) * t + ny * (r.w / 2 + 0.7) * side;
        if (Math.hypot(x, y) < 1100) spots.push({ x, y, ang: Math.atan2(-ny * side, -nx * side) });
        side = -side;
      }
      acc += len;
    }
  }
  const Z = map.lampless || [], lamps = spots.filter((s) => !Z.some((z) => s.x > z[0] && s.x < z[2] && s.y > z[1] && s.y < z[3]) && !world.collision.polyAt(s.x, toZ(s.y)) && world.roadDepth(s.x, s.y) < 0.1); // non dentro una casa né in una strada che incrocia
  const { body: pole, glass: bulbG, bulb: B } = lampModel();
  const poles = new THREE.InstancedMesh(pole, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.4 }), lamps.length);
  const bulbM = new THREE.MeshBasicMaterial({ color: '#ffd9a0' });
  const bulbs = new THREE.InstancedMesh(bulbG, bulbM, lamps.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  lamps.forEach((l, i) => {
    q.setFromAxisAngle(up, l.ang);
    m4.compose(new THREE.Vector3(l.x, 0, toZ(l.y)), q, one);
    poles.setMatrixAt(i, m4); bulbs.setMatrixAt(i, m4);
    const bx = l.x + Math.cos(l.ang) * B.x, bz = toZ(l.y) - Math.sin(l.ang) * B.x;
    l.bulb = new THREE.Vector3(bx, B.y, bz);
    world.collision.addPolygon([[l.x - 0.12, toZ(l.y) - 0.12], [l.x + 0.12, toZ(l.y) - 0.12], [l.x + 0.12, toZ(l.y) + 0.12], [l.x - 0.12, toZ(l.y) + 0.12]], 6);
  });
  poles.castShadow = true;
  bake(poles, bulbs); // il colore delle lampadine cambia col materiale, che resta sincronizzato
  world.lamps = lamps;
  world.bulbMat = bulbM;
  world.bulbs = bulbs;
  // pool di luci reali spostate sui lampioni più vicini
  world.lampLights = [];
  for (let i = 0; i < 6; i++) {
    const L = new THREE.PointLight('#ffc98a', 0, 26, 1.6);
    scene.add(L);
    world.lampLights.push(L);
  }
}

// Geometria del lampione dal modello OBJ: tolta la base quadrata a terra, portato in metri (alto 7 m) col piede del palo
// nell'origine e il braccio lungo +x locale, come il vecchio palo. Corpo con colori per vertice, vetro a parte (diventa la lampadina).
let LAMP = null;
function lampModel() {
  if (LAMP) return LAMP;
  const obj = new OBJLoader().parse(lampObj);
  const COL = { Pole: '#2b302e', 'Cube.1': '#2b302e', 'Cube.1_1': '#2b302e', Root: '#3a3f3c', OutherSide: '#3a3f3c' };
  const S = 7.0 / 1581, X0 = -132, Y0 = -435; // scala e piede del palo nel sistema del modello
  const body = [], glass = [];
  obj.traverse((m) => {
    if (!m.isMesh || m.name === 'ground') return;
    const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
    g.translate(-X0, -Y0, 0); g.scale(S, S, S);
    if (m.name === 'Glass_Cap') { glass.push(stripTo(['position', 'normal'])(g)); return; }
    stripTo(['position', 'normal'])(g);
    const c = new THREE.Color(COL[m.name] || '#2b302e'), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    body.push(g);
  });
  const gl = mergeGeometries(glass.map((g) => (g.index ? g.toNonIndexed() : g)));
  gl.computeBoundingBox();
  const bb = gl.boundingBox, bulb = { x: (bb.min.x + bb.max.x) / 2, y: bb.min.y - 0.05 };
  LAMP = { body: mergeGeometries(body.map((g) => (g.index ? g.toNonIndexed() : g))), glass: gl, bulb };
  return LAMP;
}

function buildProps(scene, map, world, T) {
  const P = map.places;
  // Auto di Marco davanti a casa
  if (P.casa?.door) {
    const car = makeCarModel('#557089', 'hatchback');
    const d = P.casa.door;
    const side = new THREE.Vector3(-d.normal.z, 0, d.normal.x);
    car.position.copy(d.pos).addScaledVector(d.normal, 4.5).addScaledVector(side, 3);
    car.rotation.y = Math.atan2(side.x, side.z);
    // parcheggiata sul bordo della strada più vicina, nel senso di marcia
    let best = null;
    for (const r of map.roads) {
      if (['path', 'footway', 'track', 'steps'].includes(r.t)) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const ax = r.pts[i - 1][0], az = -r.pts[i - 1][1], bx = r.pts[i][0], bz = -r.pts[i][1];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        let u = ((d.pos.x - ax) * dx + (d.pos.z - az) * dz) / l2; u = Math.max(0.1, Math.min(0.9, u));
        const px = ax + dx * u, pz = az + dz * u, dd = Math.hypot(d.pos.x - px, d.pos.z - pz);
        if (!best || dd < best.dd) best = { dd, px, pz, dx, dz, w: r.w };
      }
    }
    if (best && best.dd < 40) {
      const l = Math.hypot(best.dx, best.dz), ux = best.dx / l, uz = best.dz / l;
      let nx = -uz, nz = ux; // verso la casa
      if (nx * (d.pos.x - best.px) + nz * (d.pos.z - best.pz) < 0) { nx = -nx; nz = -nz; }
      const off = Math.max(0, best.w / 2 - 1.1);
      car.position.set(best.px + nx * off, 0, best.pz + nz * off);
      car.rotation.y = Math.atan2(ux, uz);
      car.position.x += ux * 6; car.position.z += uz * 6; // lascia libera la porta di casa
    }
    scene.add(car);
    world.car = car;
    world.carHome = { pos: car.position.clone(), rot: car.rotation.y };
  }
  // Altare di pietra sul greto
  if (P.greto) {
    const g = new THREE.Group();
    const stoneM = new THREE.MeshStandardMaterial({ color: '#6c6a62', roughness: 1, map: T.stone });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.6), stoneM); slab.position.y = 0.5;
    g.add(slab);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4 + (i % 3) * 0.6, 0.5), stoneM);
      s.position.set(Math.cos(a) * 7, 1.2, Math.sin(a) * 7); s.rotation.y = -a; s.rotation.z = (i % 2 ? 0.08 : -0.06);
      g.add(s);
    }
    g.position.copy(P.greto.pos);
    g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    bake(g);
    world.altar = g;
  }
  // Capitelli votivi
  const shrineM = new THREE.MeshStandardMaterial({ color: '#d8cfbf', roughness: 0.9 });
  const capM = new THREE.MeshStandardMaterial({ color: '#8b4a33', roughness: 0.9 });
  world.shrines = [];
  for (const p of map.pois.filter((q) => q.k === 'capitello')) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.9), shrineM); base.position.y = 1.1;
    const niche = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.2), new THREE.MeshStandardMaterial({ color: '#2a3550' })); niche.position.set(0, 1.5, 0.4);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 4), capM); roof.position.y = 2.5; roof.rotation.y = Math.PI / 4;
    const candle = new THREE.PointLight('#ff9a40', 0.6, 6, 2); candle.position.set(0, 1.3, 0.7);
    g.add(base, niche, roof, candle);
    g.position.set(p.x, 0, toZ(p.y));
    bake(g); // la fiammella resta nella scena three (luce dinamica)
    world.collision.addPolygon(boxPoly(p.x, toZ(p.y), 0.6, 0.5, 0), 2.5);
    world.shrines.push({ ...p, group: g, light: candle });
  }
  // Muro di nebbia sulla strada per Cittadella
  if (P.blocco_nord) {
    const fogM = new THREE.MeshBasicMaterial({ color: '#c8c8c4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const wall = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 40), fogM);
      m.position.set(0, 18, i * 6);
      wall.add(m);
    }
    wall.position.set(P.blocco_nord.pos.x, 0, P.blocco_nord.pos.z - 10);
    bake(wall);
    world.fogWall = { group: wall, mat: fogM };
  }
}

export function boxPoly(x, z, hx, hz, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]);
}

function buildRoadGraph(roads) {
  const nodes = new Map();
  const key = (p) => `${p[0]},${p[1]}`;
  const get = (p) => {
    const k = key(p);
    let n = nodes.get(k);
    if (!n) { n = { x: p[0], z: toZ(p[1]), adj: [] }; nodes.set(k, n); }
    return n;
  };
  for (const r of roads) {
    if (['steps'].includes(r.t)) continue;
    for (let i = 1; i < r.pts.length; i++) {
      const a = get(r.pts[i - 1]), b = get(r.pts[i]);
      if (a === b) continue;
      a.adj.push(b); b.adj.push(a);
    }
  }
  const list = [...nodes.values()];
  return {
    nodes: list,
    nearest(x, z, maxD = 80) {
      let best = null, bd = maxD * maxD;
      for (const n of list) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n; } }
      return best;
    },
  };
}

export { toZ };
