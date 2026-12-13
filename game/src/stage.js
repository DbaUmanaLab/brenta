// Personaggi dentro le foto dei luoghi (stile survival horror anni Novanta: fondale fotografico, attori 3D).
// Durante un dialogo in un luogo (ui.showScene) l'interlocutore e Marco vengono ricreati lontano dal paese, su un layer
// che la camera di gioco non vede, con luci proprie che illuminano solo loro: la luce ambiente prende i colori della foto,
// la luce principale e il controluce imitano le sorgenti visibili nello scatto (SCENES). Una camera dedicata lo
// riprende in una texture in virgola mobile con lo sfondo trasparente; i pixel vengono letti, portati in sRGB
// con un tone mapping filmico e disegnati su un canvas sopra la foto, con l'ombra a terra. Il viraggio CSS della
// foto vale anche per il canvas, così attore e fondale hanno la stessa grana e lo stesso colore.
import {
  RenderTargetTexture, Color3, Color4, Vector3, Matrix, Constants, HemisphericLight, DirectionalLight,
} from '@babylonjs/core';
import { E, LookCamera, removeCaster } from './engine.js';
import { makeCharacter, animate } from './characters.js';

const STAGE_LAYER = 0x20000000;
const W = 384, H = 768;               // risoluzione della ripresa (poi ridotta: fa da antialiasing)
const CY = 1.0, HALF = 1.06;          // la ripresa copre da y = CY - HALF a y = CY + HALF (metri)
const FOV = 0.32;                     // campo verticale stretto: poca deformazione prospettica
const POS = [4000, -400, 4000];       // dove sta l'attore (lontano da tutto)

// Per ogni luogo: focus = punto della foto da tenere al centro quando la foto copre lo schermo (le foto verticali
// mostrano solo una fascia); npc / me = interlocutore e Marco: feet = piedi in frazioni della foto (anche oltre il
// bordo: il primo piano esce dall'inquadratura), h = altezza di una persona di 1,80 m in frazioni dell'altezza della
// foto, yaw = rotazione (0 = verso l'obiettivo, ±π = di spalle). key/rim: da dove arrivano le luci (x a destra, y in
// alto, z verso l'obiettivo), colore, intensità; amb: peso della luce ambiente presa dalla foto; exp: esposizione.
// Marco sta in primo piano, di spalle o di tre quarti, girato verso l'interlocutore.
export const SCENES = {
  bar: { focus: [0.5, 0.55], npc: { feet: [0.3, 0.635], h: 0.27, yaw: 0.45 }, me: { feet: [0.74, 1.04], h: 0.62, yaw: -2.55 },
    key: { from: [-1.2, 2.2, 1.6], color: '#ffb46a', I: 2.6 }, rim: { from: [1.6, 1.4, -2.2], color: '#8fa6c8', I: 1.2 }, amb: 0.8, exp: 0.7 },
  tabaccheria: { focus: [0.5, 0.57], npc: { feet: [0.62, 0.565], h: 0.14, yaw: 0.55 }, me: { feet: [0.79, 0.8], h: 0.29, yaw: -2.6 },
    key: { from: [0.4, 3.0, 1.2], color: '#e2f0ff', I: 2.4 }, rim: { from: [2.2, 1.2, -1.2], color: '#4f7dff', I: 1.6 }, amb: 0.9, exp: 1.0 },
  duomo: { focus: [0.5, 0.6], npc: { feet: [0.5, 0.93], h: 0.3, yaw: -0.35 }, me: { feet: [0.3, 1.08], h: 0.66, yaw: 2.75 },
    key: { from: [0.3, 2.6, 2.4], color: '#ffd09a', I: 2.0 }, rim: { from: [-0.6, 2.4, -2.6], color: '#ffe0b0', I: 1.5 }, amb: 1.0, exp: 1.0 },
  altare: { focus: [0.5, 0.62], npc: { feet: [0.5, 0.6], h: 0.2, yaw: 0 }, me: { feet: [0.42, 0.84], h: 0.38, yaw: 3.0 },
    key: { from: [0, 2.2, 2.0], color: '#ffc98a', I: 2.0 }, rim: { from: [0, 2.5, -2.5], color: '#ffd9a0', I: 1.4 }, amb: 1.0, exp: 1.0 },
  // soggiorno di casa Zanon: sole basso dalle finestre a sinistra; di notte la luce fredda della pioggia
  casa: { focus: [0.5, 0.55], npc: { feet: [0.5, 0.7], h: 0.3, yaw: 0.4 }, me: { feet: [0.83, 1.16], h: 0.8, yaw: -2.5 },
    key: { from: [-2.6, 1.4, -0.4], color: '#ffc27a', I: 2.6 }, rim: { from: [1.6, 2.0, -2.0], color: '#d8b890', I: 0.7 }, amb: 0.7, exp: 0.8 },
  casa_notte: { focus: [0.5, 0.55], npc: { feet: [0.5, 0.7], h: 0.3, yaw: 0.4 }, me: { feet: [0.83, 1.16], h: 0.8, yaw: -2.5 },
    key: { from: [-2.6, 1.4, -0.4], color: '#8fa6c8', I: 1.3 }, rim: { from: [1.6, 2.0, -2.0], color: '#c8a070', I: 0.45 }, amb: 0.8, exp: 0.62 },
  // sala del patronato: sole basso dalle finestre a sinistra, il volontario davanti al banco
  patronato: { focus: [0.5, 0.56], npc: { feet: [0.651, 0.735], h: 0.277, yaw: -0.5 }, me: { feet: [0.42, 1.12], h: 0.71, yaw: 2.7 },
    key: { from: [-2.6, 1.5, 0.6], color: '#ffc07a', I: 2.5 }, rim: { from: [1.4, 1.8, -2.2], color: '#e8c8a0', I: 0.8 }, amb: 0.75, exp: 0.75 },
  // l'auto sotto casa, di notte sotto la pioggia: lampione in alto a sinistra
  auto: { focus: [0.42, 0.6], npc: { feet: [0.62, 0.86], h: 0.3, yaw: -0.4 }, me: { feet: [0.5, 0.93], h: 0.34, yaw: -2.2 },
    key: { from: [-0.8, 3.0, -1.0], color: '#ffd9a0', I: 2.2 }, rim: { from: [2.0, 1.5, -2.0], color: '#6f86a8', I: 0.9 }, amb: 0.9, exp: 0.75 },
  // via della zona industriale, notte di pioggia: lampioni in fondo alla strada, il motorino a sinistra
  industriale: { focus: [0.45, 0.6], npc: { feet: [0.6, 0.72], h: 0.24, yaw: -0.3 }, me: { feet: [0.38, 0.8], h: 0.3, yaw: -2.3 },
    key: { from: [0.5, 3.0, -2.0], color: '#ffe2a8', I: 1.6 }, rim: { from: [-1.5, 1.5, 2.0], color: '#7f93b0', I: 0.8 }, amb: 0.9, exp: 0.75 },
  // sagrato del Duomo, mattina coperta, selciato bagnato
  piazza: { focus: [0.5, 0.68], npc: { feet: [0.42, 0.84], h: 0.14, yaw: 0.35 }, me: { feet: [0.78, 1.08], h: 0.5, yaw: -2.6 },
    key: { from: [0.5, 3.0, 1.5], color: '#dfe6ec', I: 1.6 }, rim: { from: [-1.0, 2.0, -2.0], color: '#b8c4d0', I: 1.0 }, amb: 1.0, exp: 0.95 },
  // cimitero di notte sotto la pioggia: viale lastricato verso la cappella, lampione acceso a sinistra del viale
  cimitero: { focus: [0.55, 0.55], npc: { feet: [0.6, 0.62], h: 0.16, yaw: 0 }, me: { feet: [0.6, 1.06], h: 0.58, yaw: 2.9 },
    key: { from: [-1.4, 2.8, -1.6], color: '#ffdca0', I: 2.0 }, rim: { from: [1.8, 1.6, -2.2], color: '#7f93b0', I: 1.0 }, amb: 0.85, exp: 0.7 },
};

const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LUT = new Uint8ClampedArray(4096); // lineare tone-mappato → sRGB 8 bit
for (let i = 0; i < 4096; i++) { const v = i / 4095; LUT[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }
const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));

export class Stage {
  constructor(scene3) { this.scene3 = scene3; this.cur = null; }

  /** colore medio della foto (lineare) nella metà alta e in quella bassa: luce del cielo e del pavimento */
  _ambient(img) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, 32, 32);
    const d = g.getImageData(0, 0, 32, 32).data, top = [0, 0, 0], bot = [0, 0, 0];
    for (let i = 0; i < 32 * 32; i++) {
      const t = i < 512 ? top : bot;
      for (let k = 0; k < 3; k++) t[k] += srgbToLin(d[i * 4 + k] / 255) / 512;
    }
    return { top, bot };
  }

  /** mostra nella foto `key` l'interlocutore `look` (può mancare) e Marco (`me`); canvas = overlay grande quanto la foto */
  async show(key, look, img, canvas, me = 'marco') {
    this.hide();
    const S = SCENES[key]; if (!S) return;
    const cur = (this.cur = { key, S, img, canvas, alive: true, actors: [] });
    if (!img.complete) await new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
    if (!cur.alive) return;
    const scene = E.scene, eng = scene.getEngine();
    // attori: ognuno lontano dagli altri, con la sua camera e la sua ripresa
    const cast = [look && { look, cfg: S.npc }, me && { look: me, cfg: S.me }].filter(Boolean);
    cast.forEach((a, i) => {
      const P = [POS[0] + i * 40, POS[1], POS[2]];
      a.rig = makeCharacter(a.look);
      a.rig.root.position.set(...P); a.rig.root.rotation.y = a.cfg.yaw;
      this.scene3.add(a.rig.root);
      const cam = new LookCamera('stageCam' + i, scene);
      const d = HALF / Math.tan(FOV / 2);
      cam.position.set(P[0], P[1] + CY, P[2] + d); cam.lookAt(P[0], P[1] + CY, P[2]);
      cam.fov = FOV; cam.minZ = d - 3; cam.maxZ = d + 3; cam.layerMask = STAGE_LAYER;
      // proiezione fissata col rapporto della ripresa (altrimenti Babylon userebbe quello dello schermo)
      cam.freezeProjectionMatrix(Matrix.PerspectiveFovRH(FOV, W / H, cam.minZ, cam.maxZ, eng.isNDCHalfZRange, 0, eng.useReverseDepthBuffer));
      const rtt = new RenderTargetTexture('stage' + i, { width: W, height: H }, scene, { generateMipMaps: false, type: Constants.TEXTURETYPE_FLOAT });
      rtt.activeCamera = cam; rtt.clearColor = new Color4(0, 0, 0, 0);
      Object.assign(a, { cam, rtt, sprite: document.createElement('canvas'), ready: false });
      cur.actors.push(a);
    });
    if (!cur.actors.length) return;
    // luci: ambiente dalla foto, principale e controluce dalla scena (uguali per tutti gli attori)
    const amb = this._ambient(img);
    const hemi = new HemisphericLight('stageAmb', new Vector3(0, 1, 0), scene);
    hemi.diffuse = new Color3(...amb.top.map((v) => Math.min(1, v * 4))); hemi.groundColor = new Color3(...amb.bot.map((v) => Math.min(1, v * 4)));
    hemi.intensity = S.amb; hemi.specular = new Color3(0, 0, 0);
    const dirLight = (name, o) => {
      const L = new DirectionalLight(name, new Vector3(-o.from[0], -o.from[1], -o.from[2]).normalize(), scene);
      L.diffuse = Color3.FromHexString(o.color).toLinearSpace(); L.specular = L.diffuse.scale(0.5); L.intensity = o.I;
      return L;
    };
    cur.lights = [hemi, dirLight('stageKey', S.key), dirLight('stageRim', S.rim)];
    for (const L of cur.lights) L.includeOnlyWithLayerMask = STAGE_LAYER;
    for (const L of scene.lights) if (!cur.lights.includes(L)) L.excludeWithLayerMask |= STAGE_LAYER;
    // a ogni frame: anima gli attori; ogni 120 ms una nuova ripresa di tutti
    let t = 0, busy = false;
    cur.obs = scene.onAfterRenderObservable.add(() => {
      if (!cur.alive) return;
      const dt = Math.min(0.1, eng.getDeltaTime() / 1000);
      for (const a of cur.actors) { a.rig.speed = 0; animate(a.rig, dt); a.rig.root.rotation.y = a.cfg.yaw; }
      t -= dt;
      if (busy || t > 0) return;
      if (!cur.actors.every((a) => this._adopt(a))) return;
      if (!cur.actors.every((a) => a.rtt.isReadyForRendering() && a.nodes.every((m) => m.isReady(true)))) return;
      t = 0.12; busy = true;
      this._shoot(cur).finally(() => { busy = false; });
    });
  }

  /** le mesh Babylon dell'attore compaiono dopo la prima sincronizzazione del ponte: le porta sul layer della ripresa */
  _adopt(a) {
    if (a.nodes) return true;
    const nodes = [];
    let missing = false;
    a.rig.root.traverse((o) => {
      if (!o.isMesh) return;
      const rec = E.bridge.recs.get(o);
      if (!rec || !rec.node) { missing = true; return; }
      if (rec.skip) return;
      nodes.push(rec.node);
    });
    if (missing || !nodes.length) return false;
    // niente nebbia sugli attori: si toglie alle loro mesh, perché cambiare scene.fogEnabled a ogni ripresa invalida
    // tutti i materiali del paese (oltre un secondo di CPU ogni volta)
    for (const m of nodes) { m.applyFog = false; m.layerMask = STAGE_LAYER; removeCaster(m); m.receiveShadows = false; }
    a.nodes = nodes; a.rtt.renderList = nodes;
    return true;
  }

  async _shoot(cur) {
    for (const a of cur.actors) a.rtt.render(false);
    const px = await Promise.all(cur.actors.map((a) => a.rtt.readPixels(0, 0, null, true, false)));
    if (!cur.alive || px.some((p) => !p)) return;
    cur.actors.forEach((a, i) => this._sprite(a, px[i], cur.S.exp));
    this._draw(cur);
  }

  /** tone mapping e sRGB della ripresa 384×768 (riga 0 in basso: la giro) */
  _sprite(a, px, e) {
    const sprite = a.sprite;
    sprite.width = W; sprite.height = H;
    const g = sprite.getContext('2d'), id = g.createImageData(W, H), o = id.data;
    for (let y = 0; y < H; y++) {
      const src = (H - 1 - y) * W * 4, dst = y * W * 4;
      for (let x = 0; x < W * 4; x += 4) {
        const al = px[src + x + 3];
        if (al <= 0.002) { o[dst + x + 3] = 0; continue; }
        const ia = 1 / al; // il colore è premoltiplicato dall'alfa ai bordi
        o[dst + x] = LUT[(aces(px[src + x] * ia * e) * 4095) | 0];
        o[dst + x + 1] = LUT[(aces(px[src + x + 1] * ia * e) * 4095) | 0];
        o[dst + x + 2] = LUT[(aces(px[src + x + 2] * ia * e) * 4095) | 0];
        o[dst + x + 3] = Math.min(255, al * 255);
      }
    }
    g.putImageData(id, 0, 0);
  }

  /** composizione sopra la foto: prima chi sta più lontano (piedi più in alto) */
  _draw(cur) {
    const { canvas, S } = cur;
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1, 2600 / Math.max(1, r.height));
    const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, cw, ch);
    const footRow = H * (0.5 + CY / (2 * HALF));                  // riga dei piedi nella ripresa
    for (const a of [...cur.actors].sort((p, q) => p.cfg.feet[1] - q.cfg.feet[1])) {
      const scale = (a.cfg.h * ch) / (H * (1.8 / (2 * HALF)));   // pixel della foto per pixel della ripresa
      const fx = a.cfg.feet[0] * cw, fy = a.cfg.feet[1] * ch;
      // ombra a terra: macchia morbida sotto i piedi, un po' spostata dalla parte opposta alla luce principale
      const sw = 0.42 * W * scale, sh = 0.07 * H * scale, ox = -S.key.from[0] * 0.06 * W * scale;
      const gr = c.createRadialGradient(fx + ox, fy, 0, fx + ox, fy, sw / 2);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.save(); c.translate(fx + ox, fy); c.scale(1, sh / sw); c.translate(-(fx + ox), -fy);
      c.fillStyle = gr; c.beginPath(); c.arc(fx + ox, fy, sw / 2, 0, Math.PI * 2); c.fill(); c.restore();
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(a.sprite, fx - (W / 2) * scale, fy - footRow * scale, W * scale, H * scale);
    }
  }

  hide() {
    const cur = this.cur; if (!cur) return;
    cur.alive = false; this.cur = null;
    if (cur.obs) E.scene.onAfterRenderObservable.remove(cur.obs);
    for (const a of cur.actors) { this.scene3.remove(a.rig.root); a.rtt.dispose(); a.cam.dispose(); }
    for (const L of cur.lights || []) L.dispose();
    const c = cur.canvas?.getContext('2d'); if (c) c.clearRect(0, 0, cur.canvas.width, cur.canvas.height);
  }
}
