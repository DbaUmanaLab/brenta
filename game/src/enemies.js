// Adepti dell'Ordine del Greto, creature di fango e boss.
import * as THREE from 'three';
import { makeCharacter, animate } from './characters.js';

const TYPES = {
  cultist: { look: 'cultist', hp: 3, walk: 1.6, run: 5.4, sight: 15, dmg: 11, sanityDmg: 2, cd: 1.5 },
  mud: { look: 'mud', hp: 5, walk: 1.1, run: 3.2, sight: 11, dmg: 10, sanityDmg: 9, cd: 1.6 },
  carla: { look: 'carla', hp: 4, walk: 1.8, run: 6.1, sight: 40, dmg: 14, sanityDmg: 4, cd: 0.9, boss: true },
  gino: { look: 'gino', hp: 8, walk: 1.8, run: 5.0, sight: 40, dmg: 17, sanityDmg: 3, cd: 1.8, boss: true },
};

export class Enemies {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.list = [];
    this.lanterns = [];
    for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffae50', 0, 14, 1.8); scene.add(l); this.lanterns.push(l); }
    this.safeZones = []; // {pos, r}
    this.killed = 0;
    this.spared = 0;
  }

  spawn(type, x, z, opts = {}) {
    const T = TYPES[type];
    const rig = makeCharacter(T.look);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);
    if (type === 'cultist') {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffb860' }));
      lantern.position.set(0, -0.3, 0.05);
      rig.arms[0].hand.add(lantern);
    }
    const e = {
      type, T, rig, pos: rig.root.position, yaw: Math.random() * 6.28, hp: opts.hp ?? T.hp,
      state: opts.state || 'patrol', node: null, prev: null, path: null, pathT: 0,
      lastKnown: new THREE.Vector3(), lostT: 0, searchT: 0, attackT: 0, stun: 0, down: false,
      home: new THREE.Vector3(x, 0, z), leash: opts.leash ?? 220, name: opts.name, onDefeat: opts.onDefeat, alertT: 0,
      speed: 0, stuckT: 0, lastPos: new THREE.Vector3(x, 0, z), passive: !!opts.passive,
    };
    this.list.push(e);
    return e;
  }

  clear() {
    for (const e of this.list) this.scene.remove(e.rig.root);
    this.list = [];
  }

  remove(e) {
    this.scene.remove(e.rig.root);
    this.list = this.list.filter((q) => q !== e);
  }

  inSafeZone(p) {
    return this.safeZones.some((z) => p.distanceTo(z.pos) < z.r);
  }

  // A* sul grafo stradale
  astar(start, goal) {
    if (!start || !goal) return null;
    const open = new Map([[start, 0]]);
    const g = new Map([[start, 0]]), came = new Map();
    const h = (n) => Math.hypot(n.x - goal.x, n.z - goal.z);
    let iter = 0;
    while (open.size && iter++ < 3000) {
      let cur = null, best = Infinity;
      for (const [n, f] of open) if (f < best) { best = f; cur = n; }
      if (cur === goal) {
        const path = [cur];
        while (came.has(cur)) { cur = came.get(cur); path.unshift(cur); }
        return path;
      }
      open.delete(cur);
      for (const nb of cur.adj) {
        const ng = g.get(cur) + Math.hypot(nb.x - cur.x, nb.z - cur.z);
        if (ng < (g.get(nb) ?? Infinity)) { came.set(nb, cur); g.set(nb, ng); open.set(nb, ng + h(nb)); }
      }
    }
    return null;
  }

  canSee(e, player, fogDensity) {
    const d = e.pos.distanceTo(player.pos);
    let range = e.T.sight;
    if (player.torchOn) range += 14;
    if (player.crouch) range *= 0.6;
    range *= THREE.MathUtils.clamp(0.03 / Math.max(0.005, fogDensity), 0.7, 1.6);
    if (e.T.boss) range = e.T.sight;
    if (d > range) return false;
    if (d > 2.5) {
      const dir = new THREE.Vector3().subVectors(player.pos, e.pos).normalize();
      const fwd = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      if (fwd.dot(dir) < (e.state === 'chase' ? -0.2 : 0.35)) return false;
    }
    return this.world.collision.lineOfSight(e.pos.x, e.pos.z, player.pos.x, player.pos.z);
  }

  moveToward(e, tx, tz, speed, dt) {
    const dx = tx - e.pos.x, dz = tz - e.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return d;
    const step = Math.min(d, speed * dt);
    e.pos.x += (dx / d) * step; e.pos.z += (dz / d) * step;
    const want = Math.atan2(dx, dz);
    let a = want - e.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    e.yaw += a * Math.min(1, dt * 7);
    e.speed = speed;
    return d;
  }

  update(dt, player, fogDensity, onAlert) {
    const graph = this.world.roadGraph;
    let danger = 0;
    const playerSafe = this.inSafeZone(player.pos);
    for (const e of this.list) {
      e.speed = 0;
      if (e.down) {
        e.rig.root.rotation.x = THREE.MathUtils.lerp(e.rig.root.rotation.x, -Math.PI / 2, dt * 5);
        e.rig.root.position.y = this.world.groundY(e.pos.x, e.pos.z, e.pos.y) + 0.2;
        continue;
      }
      const dist = e.pos.distanceTo(player.pos);
      if (dist > 260 && !e.T.boss) { continue; } // congelati lontano dal giocatore
      if (e.stun > 0) {
        e.stun -= dt;
        e.rig.speed = 0; animate(e.rig, dt);
        e.rig.root.rotation.z = Math.sin(performance.now() / 80) * 0.05;
        continue;
      }
      e.rig.root.rotation.z = 0;

      const sees = !e.passive && !playerSafe && player.hp > 0 && this.canSee(e, player, fogDensity);
      const hears = !e.passive && !playerSafe && dist < player.noise;
      if (sees) {
        if (e.state !== 'chase') { e.alertT = 0.6; if (onAlert) onAlert(e); }
        e.state = 'chase'; e.lastKnown.copy(player.pos); e.lostT = 0;
      } else if (hears && e.state !== 'chase') {
        e.state = 'investigate'; e.lastKnown.copy(player.pos); e.searchT = 5;
      }

      if (e.state === 'chase') {
        if (!sees) {
          e.lostT += dt;
          if (e.lostT > 6 || playerSafe) { e.state = 'investigate'; e.searchT = 5; }
        }
        if (e.alertT > 0) { e.alertT -= dt; } // esitazione prima di correre
        else if (sees || e.lostT < 1) {
          this.moveToward(e, player.pos.x, player.pos.z, e.T.run * (player.inWater ? 0.8 : 1), dt);
        } else {
          // segui le strade verso l'ultima posizione nota
          e.pathT -= dt;
          if (!e.path || e.pathT <= 0) {
            e.path = this.astar(graph.nearest(e.pos.x, e.pos.z), graph.nearest(e.lastKnown.x, e.lastKnown.z));
            e.pathT = 1.5;
          }
          this.followPath(e, e.T.run * 0.85, dt, e.lastKnown);
        }
        if (dist < 1.4 && e.attackT <= 0 && player.hp > 0) {
          e.attackT = e.T.cd;
          e.rig.attack = 1;
          setTimeout(() => {
            if (!e.down && e.stun <= 0 && e.pos.distanceTo(player.pos) < 1.9) {
              player.damage(e.T.dmg, this.audio);
              player.sanity = Math.max(0, player.sanity - e.T.sanityDmg);
            }
          }, 250);
        }
        danger = Math.max(danger, 1 - Math.min(1, dist / 30));
      } else if (e.state === 'investigate') {
        const d = this.moveToward(e, e.lastKnown.x, e.lastKnown.z, e.T.walk * 1.6, dt);
        if (d < 1.5) {
          e.searchT -= dt;
          e.yaw += dt * 1.2;
          if (e.searchT <= 0) { e.state = 'patrol'; e.node = null; }
        }
        danger = Math.max(danger, 0.3 * (1 - Math.min(1, dist / 40)));
      } else {
        this.patrol(e, dt);
      }
      e.attackT -= dt;

      // resta entro il guinzaglio e fuori dalle zone sacre
      if (e.pos.distanceTo(e.home) > e.leash && e.state !== 'chase') { e.state = 'patrol'; e.node = null; this.moveToward(e, e.home.x, e.home.z, e.T.walk, dt); }
      for (const z of this.safeZones) {
        const d = e.pos.distanceTo(z.pos);
        if (d < z.r) { const k = z.r / (d || 1); e.pos.x = z.pos.x + (e.pos.x - z.pos.x) * k; e.pos.z = z.pos.z + (e.pos.z - z.pos.z) * k; }
      }
      this.world.collision.resolve(e.pos, 0.35);
      e.pos.y = this.world.groundY(e.pos.x, e.pos.z, e.pos.y);
      // bloccato? cambia meta
      e.stuckT += dt;
      if (e.stuckT > 2) {
        if (e.pos.distanceTo(e.lastPos) < 0.8 && e.state !== 'chase') { e.node = null; e.path = null; }
        e.lastPos.copy(e.pos); e.stuckT = 0;
      }
      e.rig.speed = e.speed;
      e.rig.root.rotation.y = e.yaw;
      animate(e.rig, dt, { torch: false });
    }

    // lanterne reali sugli adepti più vicini
    const near = this.list.filter((e) => e.type === 'cultist' && !e.down).sort((a, b) => a.pos.distanceToSquared(player.pos) - b.pos.distanceToSquared(player.pos));
    this.lanterns.forEach((l, i) => {
      const e = near[i];
      if (e && e.pos.distanceTo(player.pos) < 90) {
        e.rig.arms[0].hand.getWorldPosition(l.position);
        l.intensity = 5 + Math.sin(performance.now() / 90 + i) * 0.8;
      } else l.intensity = 0;
    });
    return danger;
  }

  patrol(e, dt) {
    const graph = this.world.roadGraph;
    if (!e.node) {
      e.node = graph.nearest(e.pos.x, e.pos.z, 120);
      if (!e.node) { e.yaw += dt * 0.3; return; }
    }
    const d = this.moveToward(e, e.node.x, e.node.z, e.T.walk, dt);
    if (d < 0.8) {
      const opts = e.node.adj.filter((n) => n !== e.prev && Math.hypot(n.x - e.home.x, n.z - e.home.z) < e.leash);
      const nxt = opts.length ? opts[Math.floor(Math.random() * opts.length)] : e.prev || e.node.adj[0];
      e.prev = e.node; e.node = nxt;
    }
  }

  followPath(e, speed, dt, finalPos) {
    if (!e.path || !e.path.length) { this.moveToward(e, finalPos.x, finalPos.z, speed, dt); return; }
    const n = e.path[0];
    const d = this.moveToward(e, n.x, n.z, speed, dt);
    if (d < 1.0) e.path.shift();
  }

  // Attacco del giocatore: colpisce il nemico più vicino davanti a lui
  playerAttack(player) {
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    let best = null, bd = 2.3;
    for (const e of this.list) {
      if (e.down) continue;
      const v = new THREE.Vector3().subVectors(e.pos, player.pos);
      const d = v.length();
      if (d < bd && fwd.dot(v.normalize()) > 0.3) { bd = d; best = e; }
    }
    if (!best) { this.audio.swing(); return null; }
    this.audio.hit();
    best.hp -= player.weapon ? 2 : 1;
    best.stun = best.T.boss ? 0.6 : 1.3;
    best.state = 'chase'; best.lastKnown.copy(player.pos);
    const push = new THREE.Vector3().subVectors(best.pos, player.pos).setY(0).normalize().multiplyScalar(player.weapon ? 1.4 : 0.8);
    best.pos.add(push);
    if (best.hp <= 0) {
      best.down = true;
      if (best.onDefeat) best.onDefeat(best);
    }
    return best;
  }

  holyWater(player) {
    let n = 0;
    for (const e of this.list) {
      if (e.down) continue;
      const d = e.pos.distanceTo(player.pos);
      if (d < 7) {
        e.stun = e.T.boss ? 2.5 : 5;
        if (e.type === 'mud') { e.hp -= 2; if (e.hp <= 0) { e.down = true; if (e.onDefeat) e.onDefeat(e); } }
        n++;
      }
    }
    return n;
  }
}
