// Marco: controllo in terza persona, telecamera sopra la spalla, torcia.
import * as THREE from 'three';
import { makeCharacter, animate } from './characters.js';

export class Player {
  constructor(scene, world, audio) {
    this.world = world;
    this.audio = audio;
    this.rig = makeCharacter('marco');
    scene.add(this.rig.root);
    this.pos = this.rig.root.position;
    this.yaw = 0;          // orientamento del personaggio
    this.camYaw = 0;       // orientamento telecamera
    this.camPitch = -0.12;
    this.hp = 100; this.stamina = 100; this.sanity = 100; this.battery = 100;
    this.torchOn = false;
    this.hasTorch = false;
    this.crouch = false;
    this.speed = 0;
    this.noise = 0;        // raggio di rumore corrente (m)
    this.stepAcc = 0;
    this.staminaLock = 0;
    this.inWater = false;
    this.hurtT = 0;
    this.frozen = false;
    this.weapon = null;    // 'spranga'
    this.attackCd = 0;

    // Torcia: spot che segue lo sguardo
    this.torch = new THREE.SpotLight('#fff1d6', 0, 42, 0.42, 0.45, 1.4);
    this.torch.castShadow = true;
    this.torch.shadow.mapSize.set(1024, 1024);
    this.torch.shadow.camera.near = 0.3;
    this.torch.shadow.bias = -0.0005;
    scene.add(this.torch, this.torch.target);
    // alone attorno al giocatore (per vedere sé stessi al buio)
    this.halo = new THREE.PointLight('#9aa6c0', 0.0, 7, 2);
    scene.add(this.halo);

    this.camTarget = new THREE.Vector3();
    this.camDist = 3.4;
  }

  forward() { return new THREE.Vector3(Math.sin(this.camYaw), 0, Math.cos(this.camYaw)).multiplyScalar(-1); }

  surface() {
    if (this.inWater) return 'water';
    // stima superficie: vicino a strada? usa il grafo stradale come approssimazione
    return this._surface || 'road';
  }

  update(dt, input, camera, env) {
    // --- sguardo
    const sens = 0.0024;
    this.camYaw -= input.mouse.dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - input.mouse.dy * sens, -1.0, 0.55);

    // --- movimento
    let mx = 0, mz = 0;
    if (!this.frozen) {
      if (input.down('KeyW')) mz -= 1;
      if (input.down('KeyS')) mz += 1;
      if (input.down('KeyA')) mx -= 1;
      if (input.down('KeyD')) mx += 1;
      if (input.hit('KeyC') || input.hit('ControlLeft')) this.crouch = !this.crouch;
    }
    const moving = mx !== 0 || mz !== 0;
    let wantRun = moving && input.down('ShiftLeft') && this.stamina > 1 && this.staminaLock <= 0 && !this.frozen;
    if (wantRun) this.crouch = false;
    if (this.bike) { this.crouch = false; wantRun = false; }
    const base = this.bike ? 10 : this.crouch ? 1.9 : wantRun ? (this.easyRun ? 7.6 : 6.8) : 3.5;
    const waterMul = this.inWater ? 0.55 : 1;
    const target = moving ? base * waterMul * (this.hp < 30 ? 0.8 : 1) : 0;
    this.speed += (target - this.speed) * Math.min(1, dt * 8);

    if (wantRun) {
      this.stamina = Math.max(0, this.stamina - dt * (this.easyRun ? 5 : 16));
      if (this.stamina <= 0) this.staminaLock = 2.5;
    } else {
      this.staminaLock -= dt;
      this.stamina = Math.min(100, this.stamina + dt * (moving ? 9 : 16));
    }

    if (moving) {
      const len = Math.hypot(mx, mz);
      const s = Math.sin(this.camYaw), c = Math.cos(this.camYaw);
      const dx = (mx * c + mz * s) / len, dz = (-mx * s + mz * c) / len;
      this.pos.x += dx * this.speed * dt;
      this.pos.z += dz * this.speed * dt;
      const desired = Math.atan2(dx, dz);
      let d = desired - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 10);
    } else if (this.torchOn || input.mouse.left) {
      // da fermo con la torcia accesa il personaggio guarda dove punta la camera
      const desired = this.camYaw + Math.PI;
      let d = desired - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 6);
    }
    this.world.collision.resolve(this.pos, 0.35);
    const B = this.world.map.bounds;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, B.minX + 5, B.maxX - 5);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -B.maxY + 5, -B.minY - 5);
    this.pos.y = this.world.groundY(this.pos.x, this.pos.z, this.pos.y); // rampe dei sottopassi, valle del fiume, ponti

    // in acqua?
    this.inWater = this.world.isWater(this.pos.x, this.pos.z, this.pos.y);
    // quota visibile: insegue quella fisica in pochi centesimi di secondo, così i gradini di cordoli e marciapiedi
    // (che groundY restituisce a scatto) non fanno sobbalzare personaggio e telecamera; i salti grandi si prendono subito
    if (this.visY == null || Math.abs(this.pos.y - this.visY) > 1.2) this.visY = this.pos.y;
    else this.visY += (this.pos.y - this.visY) * (1 - Math.exp(-dt * 18));
    this.rig.root.position.y = this.visY + (this.inWater ? -0.35 : 0);

    // rumore: corsa forte, camminata media, accovacciato quasi nulla; l'ambiente lo maschera
    const n = this.bike ? 24 : this.speed < 0.2 ? 0 : this.crouch ? 1.5 : this.speed > 4.5 ? 16 : 7;
    if (this.bike && !this.bikeMesh) this.bikeMesh = this._makeBike();
    this.noise = Math.max(0, n * (1 - env.masking));

    // passi: uno ogni mezzo ciclo dell'animazione, quando il piede tocca terra
    const stepN = Math.floor(this.rig.phase / Math.PI);
    if (stepN !== this.lastStep) {
      this.lastStep = stepN;
      if (this.speed > 0.3 && !this.bike) this.audio.footstep(this.surface(), (this.crouch ? 0.08 : this.speed > 4.5 ? 0.3 : 0.18));
    }

    // --- torcia
    if (input.hit('KeyF') && this.hasTorch) {
      this.torchOn = !this.torchOn;
      this.audio.click();
    }
    if (this.torchOn) this.battery = Math.max(0, this.battery - dt * 0.22);
    if (this.battery <= 0) this.torchOn = false;
    let ti = this.torchOn ? 38 : 0;
    if (this.torchOn && this.battery < 20 && Math.random() < 0.08) ti *= Math.random() * 0.5;
    if (this.torchOn && env.flicker && Math.random() < 0.04) ti *= 0.1;
    this.torch.intensity = ti;

    // --- animazione
    this.rig.speed = this.speed;
    this.rig.crouch += ((this.crouch ? 1 : 0) - this.rig.crouch) * Math.min(1, dt * 8);
    this.rig.root.rotation.y = this.yaw;
    animate(this.rig, dt, { torch: this.torchOn });

    this.attackCd -= dt;
    this.hurtT -= dt;

    this.updateCamera(dt, camera);
  }

  updateCamera(dt, camera, o = {}) {
    const head = new THREE.Vector3(this.pos.x, (this.visY ?? this.pos.y) + (o.height ?? (this.crouch ? 1.25 : 1.6)), this.pos.z);
    const dist = o.dist ?? (this.crouch ? 2.8 : 3.4);
    const cp = Math.cos(this.camPitch), sp = Math.sin(this.camPitch);
    const back = new THREE.Vector3(Math.sin(this.camYaw) * cp, -sp, Math.cos(this.camYaw) * cp);
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const pivot = head.clone().addScaledVector(right, o.right ?? 0.55);
    let desired = pivot.clone().addScaledVector(back, dist);
    // collisione telecamera con gli edifici (2D)
    const t = this.world.collision.raycast(head.x, head.z, desired.x, desired.z, desired.y - 0.3);
    if (t < 1) {
      const tt = Math.max(0.05, t - 0.12);
      desired = head.clone().lerp(desired, tt);
    }
    desired.y = Math.max(this.pos.y + 0.3, desired.y);
    // camera Babylon (LookCamera): la camera segue il perno rigidamente e si smorza solo lo scostamento dal perno
    // (orbita, distanza, collisioni). Smorzare la posizione assoluta lasciava la camera indietro di un tratto che
    // dipende dalla durata del frame: con frame irregolari il personaggio (e l'auto) saltellava sullo schermo.
    // Fattore esponenziale: lo stesso smorzamento a qualunque frame rate.
    const cam = camera.position, k = 1 - Math.exp(-dt * (o.lerp ?? 14));
    let off = this._camOff;
    // la camera è stata spostata da altri (intro, teletrasporto): si riparte da dov'è, così ci arriva planando
    if (!off || Math.hypot(pivot.x + off.x - cam.x, pivot.y + off.y - cam.y, pivot.z + off.z - cam.z) > 1) off = this._camOff = new THREE.Vector3(cam.x - pivot.x, cam.y - pivot.y, cam.z - pivot.z);
    off.x += (desired.x - pivot.x - off.x) * k; off.y += (desired.y - pivot.y - off.y) * k; off.z += (desired.z - pivot.z - off.z) * k;
    cam.set(pivot.x + off.x, Math.max(this.pos.y + 0.3, pivot.y + off.y), pivot.z + off.z);
    const look = pivot.clone().addScaledVector(back, -10);
    camera.lookAt(look.x, look.y, look.z);

    // torcia: dalla mano verso il centro dello schermo
    const hand = new THREE.Vector3(0.3, 1.3, 0.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).add(this.pos);
    this.torch.position.copy(hand);
    const eye = new THREE.Vector3(cam.x, cam.y, cam.z);
    const aim = eye.clone().addScaledVector(look.clone().sub(eye).normalize(), 30);
    this.torch.target.position.copy(aim);
    this.halo.position.set(this.pos.x, 2.5, this.pos.z);
    this.halo.intensity = this.haloLevel ?? 0;
  }

  _makeBike() {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: '#7a2a1c', roughness: 0.5, metalness: 0.4 });
    const w = new THREE.MeshStandardMaterial({ color: '#111' });
    for (const z of [-0.6, 0.6]) {
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 14), w);
      wh.rotation.y = Math.PI / 2; wh.position.set(0, 0.32, z); g.add(wh);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 1.2), m); frame.position.y = 0.55; g.add(frame);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), m); bar.position.set(0, 1.0, 0.55); g.add(bar);
    const lamp = new THREE.SpotLight('#ffe8c0', 40, 40, 0.5, 0.5, 1.4); lamp.position.set(0, 0.9, 0.7);
    lamp.target.position.set(0, 0, 10); g.add(lamp, lamp.target);
    this.rig.root.add(g);
    return g;
  }

  damage(n, audio) {
    if (this.hurtT > 0) return;
    this.hp = Math.max(0, this.hp - n);
    this.hurtT = 0.6;
    audio.hit();
    const f = document.getElementById('flash');
    f.style.opacity = 0.55; setTimeout(() => (f.style.opacity = 0), 150);
  }
}
