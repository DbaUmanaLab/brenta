// Personaggi procedurali low-poly con animazione di camminata.
import * as THREE from 'three';
import MODEL from './models/character.json'; // personaggio low poly fornito dall'utente: esportato da Blender a pezzi rigidi (uno per giunto)

// niente riflessi del cielo (userData.noEnv, vedi ibl.js): su stoffa e pelle scure il poco diffuso lascia dominare
// il riflesso radente del cielo e i vestiti sembrano di lattice
const noEnv = (m) => { m.userData.noEnv = true; return m; };
const mat = (color, o = {}) => noEnv(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));

export const LOOKS = {
  marco: { skin: '#c99c7e', top: '#3b4a3e', legs: '#2d3340', shoes: '#1c1714', hair: '#2b2018', height: 1.8 },
  lorenzo: { skin: '#d2b29a', top: '#111111', legs: '#111111', shoes: '#0b0b0b', hair: '#d6d6d6', height: 1.68, robe: '#121212', collar: true },
  carla: { skin: '#d8b49a', top: '#6b3a4a', legs: '#3a3036', shoes: '#2a1a1a', hair: '#8a8580', height: 1.6, skirt: '#4a3a40' },
  gino: { skin: '#c4927a', top: '#e8e4da', legs: '#24262b', shoes: '#1a1a1a', hair: '#1a1410', height: 1.76, apron: '#2a2a2a', heavy: true },
  valli: { skin: '#d6b8a2', top: '#d9d9d4', legs: '#3a3c44', shoes: '#1a1a1a', hair: '#9a9590', height: 1.82, coat: '#e9e9e4' },
  impiegato: { skin: '#cfa891', top: '#5a6170', legs: '#30323a', shoes: '#1a1a1a', hair: '#3a2c20', height: 1.74 },
  paesano: { skin: '#c89a80', top: '#5b4a3a', legs: '#3a3a3a', shoes: '#1a1a1a', hair: '#bbb', height: 1.72, coat: '#4a4a40' },
  paesana: { skin: '#d6b29a', top: '#3e4a5a', legs: '#2a2a30', shoes: '#1a1a1a', hair: '#5a4030', height: 1.62, skirt: '#2e3440' },
  cultist: { skin: '#9a8c80', top: '#3c2f26', legs: '#3c2f26', shoes: '#1a1410', hair: '#000', height: 1.84, robe: '#2e241d', hood: true },
  mud: { skin: '#3d3426', top: '#3d3426', legs: '#3d3426', shoes: '#2d261c', hair: '#000', height: 2.0, mud: true },
  bertrando: { skin: '#e9e0c8', top: '#d8d0b4', legs: '#d8d0b4', shoes: '#cfc6aa', hair: '#e9e0c8', height: 1.75, robe: '#d8d0b4', hood: true, ghost: true },
};

// ---------------------------------------------------------------- personaggio dal modello
// Il modello (alto 1,80 m, coordinate di gioco, guarda verso +z) è esportato da Blender come un'unica mesh pesata sui
// 14 giunti del rig procedurale (busto, testa, spalla/gomito/mano, anca/ginocchio/piede). I gruppi del rig fanno da ossa:
// animate() resta lo stesso e il ponte (bridge.js) passa le loro matrici allo scheletro Babylon (skinning sulla GPU).
// I colori sono per zona: 0 pelle, 1 maglia, 2 pantaloni, 3 scarpe, 4 capelli, 5 maniche (cappotto se c'è).
const B = MODEL.bones;
const HIP0 = [0, B.hips[1], B.hips[2]];
const ZONE = {
  torso: (x, y) => (y > 0.9 ? 1 : 2),
  head: (x, y, z) => (y > 1.715 || (y > 1.6 && z < 0.045) ? 4 : 0), // capelli: calotta e nuca sopra 1,60 m (sotto è collo)
  upper: () => 5, fore: () => 5, hand: () => 0,
  thigh: () => 2, shin: (x, y) => (y < 0.12 ? 3 : 2), foot: () => 3,
};
const bodyGeo = new Map();
function modelGeometry(L, lookName, s) {
  if (bodyGeo.has(lookName)) return bodyGeo.get(lookName);
  const n = MODEL.pos.length / 3, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const cols = [L.skin, L.top, L.legs, L.shoes, L.hair, L.coat || L.top].map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) {
    const x = MODEL.pos[i * 3], y = MODEL.pos[i * 3 + 1], z = MODEL.pos[i * 3 + 2];
    pos[i * 3] = x * s; pos[i * 3 + 1] = y * s; pos[i * 3 + 2] = z * s;
    if (L.heavy) { // corporatura robusta: il busto si allarga quanto pesa sul giunto del busto
      let w = 0; for (let k = 0; k < 4; k++) if (MODEL.skinIndex[i * 4 + k] === 0) w += MODEL.skinWeight[i * 4 + k];
      pos[i * 3] *= 1 + 0.12 * w; pos[i * 3 + 2] = ((z - HIP0[2]) * (1 + 0.15 * w) + HIP0[2]) * s;
    }
    const kind = MODEL.joints[MODEL.skinIndex[i * 4]].split('.')[0];
    const c = cols[ZONE[kind](x, y, z)]; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(MODEL.nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(MODEL.skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(MODEL.skinWeight, 4));
  g.setIndex(MODEL.idx);
  bodyGeo.set(lookName, g);
  return g;
}
const sub = (a, b, s) => [(a[0] - b[0]) * s, (a[1] - b[1]) * s, (a[2] - b[2]) * s];
let modelMat = null, eyeGeo = null, eyeMat = null;
function modelBody(L, lookName, s, root, hips, neck) {
  modelMat ??= noEnv(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
  neck.position.set(...sub(B.neck, HIP0, s));
  const J = { torso: hips, head: neck };
  const arms = [], legs = [];
  for (const sd of ['R', 'L']) { // R = x negativo = lato -1 del rig procedurale
    const sh = new THREE.Group(); sh.position.set(...sub(B['upper_arm.' + sd], HIP0, s)); hips.add(sh);
    const elbow = new THREE.Group(); elbow.position.set(...sub(B['forearm.' + sd], B['upper_arm.' + sd], s)); sh.add(elbow);
    const hand = new THREE.Group(); hand.position.set(...sub(B['hand.' + sd], B['forearm.' + sd], s)); elbow.add(hand);
    arms.push({ sh, elbow, hand });
    const hip = new THREE.Group(); hip.position.set(...sub(B['thigh.' + sd], HIP0, s)); hips.add(hip);
    const knee = new THREE.Group(); knee.position.set(...sub(B['shin.' + sd], B['thigh.' + sd], s)); hip.add(knee);
    const foot = new THREE.Group(); foot.position.set(...sub(B['foot.' + sd], B['shin.' + sd], s)); knee.add(foot);
    legs.push({ hip, knee, foot });
    Object.assign(J, { ['upper.' + sd]: sh, ['fore.' + sd]: elbow, ['hand.' + sd]: hand, ['thigh.' + sd]: hip, ['shin.' + sd]: knee, ['foot.' + sd]: foot });
  }
  const bones = MODEL.joints.map((k) => J[k]);
  // posa di riposo: tutte le rotazioni a zero, la radice nell'origine
  root.updateMatrixWorld(true);
  const rootInv = root.matrixWorld.clone().invert();
  const inverses = bones.map((b) => new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld).invert());
  const skin = new THREE.Mesh(modelGeometry(L, lookName, s), modelMat);
  skin.castShadow = true; skin.frustumCulled = false;
  skin.userData.skin = { bones, inverses };
  root.add(skin);
  if (!eyeGeo) {
    eyeGeo = MODEL.eyes.map((e) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(e.nrm, 3)); g.setIndex(e.idx); return g; });
    eyeMat = new THREE.MeshStandardMaterial({ color: '#2a1e16', roughness: 0.3 });
  }
  for (const g of eyeGeo) { const e = new THREE.Mesh(g, eyeMat); e.position.set(...sub([0, 0, 0], B.neck, s)); e.scale.setScalar(s); neck.add(e); }
  return { arms, legs };
}

export function makeCharacter(lookName) {
  const L = LOOKS[lookName];
  const s = L.height / 1.8;
  if (!(L.hood || L.mud || L.ghost)) return makeModelCharacter(L, lookName, s);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const extra = L.ghost ? { transparent: true, opacity: 0.45, emissive: '#8a8670', emissiveIntensity: 0.6 } : {};
  const mSkin = mat(L.skin, extra), mTop = mat(L.top, extra), mLegs = mat(L.legs, extra), mShoe = mat(L.shoes, extra), mHair = mat(L.hair, extra);
  if (L.mud) { mSkin.roughness = 0.3; mSkin.metalness = 0.1; }

  const limb = (r1, r2, len, m) => {
    const g = new THREE.CapsuleGeometry((r1 + r2) / 2, len, 4, 8);
    g.translate(0, -len / 2, 0);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    return mesh;
  };

  // Bacino → busto
  const hips = new THREE.Group(); hips.position.y = 0.95 * s; body.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19 * (L.heavy ? 1.2 : 1), 0.42 * s, 4, 10), mTop);
  torso.position.y = 0.3 * s; torso.scale.set(1.15, 1, 0.75); torso.castShadow = true; hips.add(torso);
  const neck = new THREE.Group(); neck.position.y = 0.62 * s; hips.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 14, 12), mSkin);
  head.position.y = 0.12 * s; head.scale.set(0.9, 1.08, 0.98); head.castShadow = true; neck.add(head);
  if (!L.hood) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mHair);
    hair.position.y = 0.14 * s; hair.rotation.x = -0.25; neck.add(hair);
  }
  if (L.mud) {
    // testa deformata, nessun volto
    head.scale.set(1.1, 0.8, 1.3); head.position.z = 0.06;
  } else if (!L.ghost) {
    const eyeM = new THREE.MeshBasicMaterial({ color: L.hood ? '#d8c080' : '#111' });
    for (const x of [-0.04, 0.04]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), eyeM);
      e.position.set(x * s, 0.13 * s, 0.1 * s); neck.add(e);
    }
  }
  // Braccia
  const arms = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(side * 0.24 * s, 0.5 * s, 0); hips.add(sh);
    const upper = limb(0.06, 0.05, 0.26 * s, L.coat ? mat(L.coat) : mTop); sh.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -0.3 * s; sh.add(elbow);
    const fore = limb(0.05, 0.045, 0.24 * s, L.coat ? mat(L.coat) : mTop); elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 8, 6), L.mud ? mSkin : mSkin);
    hand.position.y = -0.3 * s; elbow.add(hand);
    if (L.mud) { hand.scale.set(1.3, 2.2, 1); hand.position.y = -0.36 * s; }
    arms.push({ sh, elbow, hand });
  }
  // Gambe
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(side * 0.1 * s, 0, 0); hips.add(hip);
    const thigh = limb(0.08, 0.065, 0.38 * s, mLegs); hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.44 * s; hip.add(knee);
    const shin = limb(0.06, 0.05, 0.36 * s, mLegs); knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.07 * s, 0.24 * s), mShoe);
    foot.position.set(0, -0.44 * s, 0.05 * s); foot.castShadow = true; knee.add(foot);
    legs.push({ hip, knee });
  }
  // Abiti
  if (L.robe) {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.38 * s, 1.15 * s, 12, 1, true), mat(L.robe, { side: THREE.DoubleSide, ...extra }));
    robe.position.y = 0.55 * s; robe.castShadow = true; body.add(robe);
    root.userData.robe = robe;
  }
  if (L.skirt) {
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.3 * s, 0.5 * s, 10, 1, true), mat(L.skirt, { side: THREE.DoubleSide }));
    sk.position.y = 0.75 * s; body.add(sk);
  }
  if (L.coat) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.3 * s, 0.75 * s, 10, 1, true), mat(L.coat, { side: THREE.DoubleSide }));
    c.position.y = 0.95 * s; body.add(c);
  }
  if (L.apron) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.6 * s, 0.02), mat(L.apron));
    a.position.set(0, 0.85 * s, 0.17 * s); body.add(a);
  }
  if (L.collar) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), new THREE.MeshBasicMaterial({ color: '#fff' }));
    c.position.set(0, 0.58 * s, 0.12); hips.add(c);
  }
  if (L.hood) {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2 * s, 0.55 * s, 10, 1, true), mat(L.robe, { side: THREE.DoubleSide, ...extra }));
    hood.position.y = 0.18 * s; hood.rotation.x = -0.15; neck.add(hood);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.09 * s, 10), new THREE.MeshBasicMaterial({ color: L.ghost ? '#fffbe8' : '#050403', transparent: !!L.ghost, opacity: L.ghost ? 0.4 : 1 }));
    face.position.set(0, 0.11 * s, 0.13 * s); neck.add(face);
    if (!L.ghost) {
      // occhi luminosi dentro il cappuccio
      for (const x of [-0.035, 0.035]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: '#e0b060' }));
        e.position.set(x * s, 0.12 * s, 0.135 * s); neck.add(e);
      }
    }
  }
  if (L.mud) {
    // gocce e radici
    const dripM = mat('#2a2219', { roughness: 0.2 });
    for (let i = 0; i < 9; i++) {
      const d = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.25 + Math.random() * 0.3, 5), dripM);
      d.rotation.x = Math.PI;
      d.position.set((Math.random() - 0.5) * 0.4, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.3);
      body.add(d);
    }
    torso.scale.set(1.3, 1.1, 1.0);
    hips.rotation.x = 0.35;
  }

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  const rig = { root, body, hips, neck, arms, legs, phase: Math.random() * 10, speed: 0, crouch: 0, attack: 0, look: L };
  root.userData.rig = rig;
  return rig;
}

// Abitanti e giocatore: corpo dal modello; tonaca, gonna, cappotto, grembiule e colletto restano sovrapposti come prima.
function makeModelCharacter(L, lookName, s) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hipY = HIP0[1] * s;
  const hips = new THREE.Group(); hips.position.y = hipY; body.add(hips);
  const neck = new THREE.Group(); hips.add(neck);
  const { arms, legs } = modelBody(L, lookName, s, root, hips, neck);
  const cloth = (geo, color, y, z = 0) => { const m = new THREE.Mesh(geo, mat(color, { side: THREE.DoubleSide })); m.position.set(0, y, z); m.castShadow = true; body.add(m); return m; };
  if (L.robe) root.userData.robe = cloth(new THREE.CylinderGeometry(0.19 * s, 0.36 * s, 1.1 * s, 14, 1, true), L.robe, 0.55 * s);
  if (L.skirt) cloth(new THREE.CylinderGeometry(0.17 * s, 0.28 * s, 0.5 * s, 12, 1, true), L.skirt, 0.68 * s);
  if (L.coat) cloth(new THREE.CylinderGeometry(0.2 * s, 0.27 * s, 0.72 * s, 12, 1, true), L.coat, 1.02 * s);
  if (L.apron) cloth(new THREE.BoxGeometry(0.3 * s, 0.6 * s, 0.02), L.apron, 0.78 * s, 0.15 * s);
  if (L.collar) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.01), new THREE.MeshBasicMaterial({ color: '#fff' })); c.position.set(0, (B.neck[1] - HIP0[1] - 0.02) * s, 0.1 * s); hips.add(c); }
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * s;
  const legLen = [len(B['thigh.L'], B['shin.L']), len(B['shin.L'], B['foot.L'])];
  const rig = { root, body, hips, neck, arms, legs, hipY, legLen, phase: Math.random() * 10, speed: 0, crouch: 0, attack: 0, look: L };
  root.userData.rig = rig;
  return rig;
}

// Anima il rig: speed in m/s, dt in s.
// Ciclo del passo: l'anca oscilla di ±A, la lunghezza del passo segue da A e dalla gamba, e la cadenza dalla velocità
// (i piedi non scivolano). Il ginocchio si piega molto mentre la gamba torna avanti, poco in appoggio. La caviglia
// tiene piatto il piede a terra. Il bacino scende quanto serve perché il piede d'appoggio tocchi il suolo.
// Angoli: rotation.x negativa porta avanti gamba o braccio; positiva sul ginocchio piega la tibia indietro.
export function animate(rig, dt, opts = {}) {
  const sp = rig.speed, L = rig.look, s = L.height / 1.8;
  const [T, S] = rig.legLen ?? [0.44 * s, 0.44 * s];
  const walk = Math.min(1, sp / 1.2);                         // 0 fermo → 1 in cammino
  const run = THREE.MathUtils.clamp((sp - 3.8) / 2.5, 0, 1);  // 0 passo → 1 corsa piena
  const A = walk * (0.3 + Math.min(sp, 3.5) * 0.045) + run * 0.24; // ampiezza dell'anca (rad)
  // passo geometrico, allungato perché alle velocità del gioco la cadenza non sembri affrettata; in corsa c'è la fase di volo
  const stride = Math.max(0.25, 2 * (T + S) * Math.sin(A) * 1.55 * (1 + 0.3 * run));
  if (sp > 0.05) rig.phase += dt * Math.PI * sp / stride;      // mezzo ciclo = un passo
  const ph = rig.phase, c = rig.crouch;
  const lean = (L.mud ? 0.35 : 0) + c * 0.35 + walk * 0.04 + run * 0.16;
  const Kswing = 0.95 + 0.75 * run, Kstance = 0.1 + 0.25 * run;
  let vmax = 0;
  for (let i = 0; i < 2; i++) {
    const p = ph + i * Math.PI, f = A * Math.sin(p), sw = Math.cos(p) > 0;
    const fwd = f + c * 0.85;                                    // angolo assoluto della coscia in avanti
    const knee = walk * (sw ? Kswing * Math.pow(Math.cos(p), 1.4) : Kstance * Math.sin(-p * 2 + Math.PI) ** 2) + 0.06 * walk + c * 1.55;
    const leg = rig.legs[i];
    leg.hip.rotation.x = -fwd - lean;                           // il busto inclinato non deve trascinare le gambe
    leg.knee.rotation.x = knee;
    if (leg.foot) {
      leg.foot.rotation.x = (fwd - knee) * (sw ? 0.55 : 0.95) + (sw ? 0.25 * walk * Math.sin(p) : 0);
      // il modello sta a gambe divaricate (piedi a 37 cm): l'anca le chiude verso la linea mediana, poco da fermo e di
      // più in cammino e in corsa (i piedi cadono quasi uno davanti all'altro); la caviglia compensa e tiene la pianta piatta
      const add = (0.04 + 0.1 * walk + 0.04 * run) * (i === 0 ? 1 : -1); // legs[0] = destra (x negativo)
      leg.hip.rotation.z = add; leg.foot.rotation.z = -add;
    }
    const shin = fwd - knee;                                     // angolo assoluto della tibia (avanti positivo)
    vmax = Math.max(vmax, T * Math.cos(fwd) + S * Math.cos(shin));
  }
  // braccia in controfase con le gambe, gomiti piegati di più in corsa
  const lag = L.mud ? 0.5 : 0, armA = walk * (0.32 + 0.26 * run);
  for (let i = 0; i < 2; i++) {
    const a = rig.arms[i], f = armA * Math.sin(ph + i * Math.PI);
    a.sh.rotation.x = f - lean * 0.6 + lag;
    a.elbow.rotation.x = -(0.15 + 0.15 * walk + 0.7 * run) - Math.max(0, -f) * 0.3; // f < 0: braccio avanti
  }
  if (L.mud) { rig.arms[0].sh.rotation.z = 0.3 + Math.sin(ph * 0.7) * 0.2; rig.arms[1].sh.rotation.z = -0.3 - Math.sin(ph * 0.5) * 0.2; }
  // bacino: scende quanto si accorcia la gamba d'appoggio; in corsa sobbalza nella fase di volo; respiro da fermo.
  // L'altezza istantanea della gamba più lunga ha spigoli e doppi tuffi a ogni passo (in corsa fino a 14 cm in un
  // dodicesimo di ciclo: il personaggio tremava); se ne tiene la media e la seconda armonica, cioè un molleggio liscio
  // con un minimo per passo. Anche il volo è un seno al quadrato, senza lo spigolo di |sin| all'appoggio.
  void vmax;
  const legV = (q) => { let v = 0; for (let i = 0; i < 2; i++) { const p = q + i * Math.PI, fwd = A * Math.sin(p) + c * 0.85, sw = Math.cos(p) > 0;
    const knee = walk * (sw ? Kswing * Math.pow(Math.cos(p), 1.4) : Kstance * Math.sin(-p * 2 + Math.PI) ** 2) + 0.06 * walk + c * 1.55;
    v = Math.max(v, T * Math.cos(fwd) + S * Math.cos(fwd - knee)); } return v; };
  let m0 = 0, a2 = 0, b2 = 0; const NS = 16;
  for (let k = 0; k < NS; k++) { const q = k * Math.PI / NS, v = legV(q); m0 += v / NS; a2 += 2 * v * Math.cos(2 * q) / NS; b2 += 2 * v * Math.sin(2 * q) / NS; }
  const vs = m0 + a2 * Math.cos(2 * ph) + b2 * Math.sin(2 * ph);
  const t = performance.now() / 1000, base = rig.hipY ?? 0.95 * s;
  const flight = run * Math.sin(ph) ** 2 * 0.05 * s;
  rig.hips.position.y = base - (T + S - vs) + flight + Math.sin(t * 1.6) * 0.004 * (1 - walk);
  rig.hips.rotation.x = lean;
  rig.hips.rotation.y = Math.sin(ph) * (0.05 + 0.05 * run) * walk;
  rig.hips.rotation.z = Math.cos(ph) * 0.03 * walk;
  rig.neck.rotation.x = -lean * 0.5;                            // lo sguardo resta in avanti
  // braccio destro: torcia o attacco
  if (rig.attack > 0) {
    const a = rig.attack;
    rig.arms[1].sh.rotation.x = -2.4 * Math.sin(Math.PI * (1 - a));
    rig.arms[1].sh.rotation.z = -0.3;
    rig.attack = Math.max(0, a - dt * 3.2);
  } else if (opts.torch) {
    rig.arms[1].sh.rotation.x = -1.15;
    rig.arms[1].elbow.rotation.x = -0.2;
    rig.arms[1].sh.rotation.z = 0;
  } else {
    rig.arms[1].sh.rotation.z = 0;
  }
  if (opts.dragged) {
    rig.arms[0].sh.rotation.x = -2.6; rig.arms[1].sh.rotation.x = -2.6;
  }
  if (opts.lookAt) rig.neck.rotation.y = opts.lookAt;
}
