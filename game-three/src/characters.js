// Personaggi procedurali low-poly con animazione di camminata.
import * as THREE from 'three';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });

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

export function makeCharacter(lookName) {
  const L = LOOKS[lookName];
  const s = L.height / 1.8;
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

// Anima il rig: speed in m/s, dt in s
export function animate(rig, dt, opts = {}) {
  const sp = rig.speed;
  rig.phase += dt * (sp > 0.1 ? 2.2 + sp * 1.25 : 0);
  const amp = Math.min(1, sp / 3) * (sp > 4.5 ? 1.25 : 1);
  const ph = rig.phase;
  const swing = Math.sin(ph) * 0.6 * amp;
  const lag = rig.look.mud ? 0.5 : 0;
  rig.legs[0].hip.rotation.x = swing;
  rig.legs[1].hip.rotation.x = -swing;
  rig.legs[0].knee.rotation.x = Math.max(0, -Math.sin(ph - 0.6)) * 0.9 * amp + rig.crouch * 1.2;
  rig.legs[1].knee.rotation.x = Math.max(0, Math.sin(ph - 0.6)) * 0.9 * amp + rig.crouch * 1.2;
  rig.arms[0].sh.rotation.x = -swing * 0.8 + lag;
  rig.arms[1].sh.rotation.x = swing * 0.8 + lag;
  rig.arms[0].elbow.rotation.x = -0.25 - amp * 0.4;
  rig.arms[1].elbow.rotation.x = -0.25 - amp * 0.4;
  if (rig.look.mud) { rig.arms[0].sh.rotation.z = 0.3 + Math.sin(ph * 0.7) * 0.2; rig.arms[1].sh.rotation.z = -0.3 - Math.sin(ph * 0.5) * 0.2; }
  // respiro / dondolio
  const t = performance.now() / 1000;
  rig.hips.position.y = (0.95 * rig.look.height / 1.8) * (1 - rig.crouch * 0.28) + Math.abs(Math.cos(ph)) * 0.04 * amp + Math.sin(t * 1.6) * 0.004;
  rig.hips.rotation.x = (rig.look.mud ? 0.35 : 0) + rig.crouch * 0.35 + amp * 0.05;
  rig.hips.rotation.y = Math.sin(ph) * 0.06 * amp;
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
