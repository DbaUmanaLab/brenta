import * as THREE from 'three';
import { createEngine, E } from './engine.js';
import { Bridge } from './bridge.js';
import { prof } from './profiler.js';
import { buildWorld } from './world.js';
import { loadBrenta } from './brenta.js';
import { Player } from './player.js';
import { Enemies } from './enemies.js';
import { Env } from './env.js';
import { UI } from './ui.js';
import { Stage } from './stage.js';
import { Puddles } from './puddles.js';
import { prewarmWaters } from './water.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Story } from './story.js';
import { Locator } from './locator.js';
import { Vehicle, loadCarPack } from './vehicle.js';
import { animateLandmarks } from './landmarks.js';
import { SkySystem } from './sky.js';
import { Post } from './post.js';
import { SkyProbe } from './ibl.js';
import { surfaceParams } from './surface.js';
import { LampHalos, TorchBeam } from './volumetric.js';
import { Precipitation } from './rain.js';
import { WeatherDebug } from './weather.js';
import { Grass } from './grass.js';
import { NearTrees } from './trees.js';
import { updateHedges } from './hedges.js';
import { Leaves } from './leaves.js';
import { Intro } from './intro.js';

// --- motore: Babylon.js. three resta come libreria di geometria e grafo logico della scena (vedi bridge.js)
const canvas = document.createElement('canvas');
canvas.id = 'view';
canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block;touch-action:none;outline:none';
document.getElementById('app').appendChild(canvas);
const scene = new THREE.Scene(); // scena logica: i contenuti three vengono rispecchiati in Babylon
createEngine(canvas);
const camera = E.camera; // camera Babylon guidata da player.updateCamera
const bridge = (E.bridge = new Bridge());
addEventListener('resize', () => {
  E.engine.resize();
});

const input = new Input(canvas);
const audio = new Audio();
const env = new Env();
const sky = new SkySystem();
const skyEnv = new SkyProbe(sky); // riflessi del cielo: prima di ogni materiale PBR (vedi pbr() in engine.js)
const post = new Post(sky, env);
const precip = new Precipitation();
const puddles = new Puddles(); // pozzanghere (puddles.js): i materiali del suolo le ricevono dal ponte

// --- barra di caricamento: ogni fase pesa quanto è durata all'avvio precedente (localStorage); la prima volta, una stima
const LOAD_STEPS = [
  ['map', 'Mappa di Fontaniva', 300], ['river', 'Valle del Brenta', 300], ['cars', 'Automobili', 300], ['prepare', 'Piante degli edifici', 200],
  ['ground', 'Terreno e acque', 400], ['roads', 'Strade', 500], ['houses', 'Case', 1500], ['landmarks', 'Duomo, piazze e monumenti', 1500],
  ['streets', 'Vie del centro', 3000], ['civic', 'Palazzi e negozi', 4000], ['roggia', 'Roggia e via degli Alpini', 800],
  ['trees', 'Alberi, lampioni e arredi', 1000], ['brenta', 'Argini e ponti', 800], ['sync', 'Preparazione della scena', 3000],
  ['grass', 'Erba e foglie', 1500], ['near', 'Alberi vicini', 500], ['mirror', 'Riflessi delle pozzanghere', 3000], ['intro', 'Preparazione dell\'intro', 2500],
];
const loadBar = (() => {
  const KEY = 'brenta.loadTimes', fill = document.getElementById('load-fill'), label = document.getElementById('load-step'), pct = document.getElementById('load-pct');
  let past = {}; try { past = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* nessuna misura salvata */ }
  const w = LOAD_STEPS.map(([k, , est]) => Math.max(20, past[k] ?? est)), total = w.reduce((a, b) => a + b, 0), took = {};
  let cur = null, t0 = performance.now();
  const frame = () => new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
  const set = (f) => { fill.style.width = `${(f * 100).toFixed(1)}%`; pct.textContent = `${Math.round(f * 100)}%`; };
  const close = () => { const t = performance.now(); if (cur) took[cur] = Math.round(t - t0); t0 = t; };
  return {
    async step(key) { // inizio di una fase: la barra arriva alla somma delle fasi precedenti, poi si lascia disegnare la pagina
      close(); cur = key; const i = LOAD_STEPS.findIndex(([k]) => k === key); if (i < 0) return;
      set(w.slice(0, i).reduce((a, b) => a + b, 0) / total); label.textContent = `${LOAD_STEPS[i][1]}\u2026`; await frame();
    },
    done() { close(); cur = null; set(1); try { localStorage.setItem(KEY, JSON.stringify(took)); } catch { /* spazio pieno o vietato */ } },
  };
})();
const step = (k) => loadBar.step(k);

await step('map');
const map = await (await fetch(`${import.meta.env.BASE_URL}map/fontaniva.json`)).json();
await step('river');
map.brenta = await loadBrenta(); // quote e classi della valle del fiume (scripts/build_brenta.py)
await step('cars');
await loadCarPack();
const world = await buildWorld(scene, map, step);
// priorità delle luci (conta solo se il cluster non è disponibile): lampioni prima dei ceri dei capitelli
for (const L of world.lampLights) L.userData.priority = 8;
for (const s of world.shrines || []) s.light.userData.priority = 1;
for (const [w] of world.waters) { w.material.addToRenderList(sky.mesh); w.material.addToRenderList(sky.dome); }
bridge.keep = new Set(world.grassSources.map((s) => s.mesh)); // le superfici dell'erba non si fondono con le altre (maschera)
await step('sync');
bridge.sync(scene); // prima copia della città: le mesh statiche servono alla maschera dell'erba
bridge.heights.build(); // mappa d'occlusione dalle quote della città appena fusa (surface.js)
const statics = bridge.meshes();
world.reflectRoggia?.(statics); // la roggia di via Maglio riflette ciò che le sta attorno
const player = new Player(scene, world, audio);
const halos = new LampHalos(world); // aloni dei lampioni e fascio della torcia nella nebbia (volumetric.js)
const beam = new TorchBeam(player.torch);
player.halo.userData.priority = 7;
const enemies = new Enemies(scene, world, audio);
const ui = new UI(world, input);
ui.stage = new Stage(scene); // personaggi dentro le foto dei luoghi
const vehicle = new Vehicle(scene, world, audio, world.car);
await step('grass');
const grass = new Grass(world, statics);
const leaves = new Leaves(world, statics);
await step('near');
const trees = new NearTrees();
await trees.ready;
await step('mirror');
// le luci nate dopo la prima copia (torcia con ombra del giocatore, alone, lanterne, fari) devono essere già in Babylon:
// cambiano i define di tutti i materiali, e senza questa copia le varianti precompilate qui sotto non servirebbero
// (la prima luce "vera" in più al primo frame ricompilava decine di shader, vedi i log "shader compilati in gioco")
bridge.sync(scene);
// lo specchio delle pozzanghere usa gli stessi shader della scena (clipByProjection in engine.js): niente da precompilare
await prewarmWaters(world.waters.map(([w]) => w)); // shader dei riflessi e della rifrazione dell'acqua (vedi water.js)
await bridge.store.ready; // archivio su disco dei riquadri lontani (vedi geostore.js)
bridge.freeCpuData(); // le maschere di erba e foglie sono nate: le geometrie statiche possono restare solo in GPU
bridge.freezeMaterials(); // i materiali del bridge saltano i controlli per draw call finché non cambiano (vedi bridge.js)
const game = { scene, camera, engine: E.engine, babylon: E.scene, bridge, post, sky, surface: surfaceParams, precip, puddles, grass, leaves, trees, world, player, enemies, env, ui, input, audio, vehicle };
const story = new Story(game);
const locator = new Locator(world);
game.story = story;
const intro = (game.intro = new Intro(game)); // alba su Fontaniva prima della storia (intro.js)
window.__game = game; // utile per il debug da console
game.weather = new WeatherDebug(game); // F8: pannello del meteo (sole, nuvole, pioggia, neve, ora del giorno)

// posizione iniziale per la schermata del titolo
story.placePlayerAt('casa');
player.updateCamera(1, camera);

const startBtn = document.getElementById('start'); // compare a fine caricamento, dopo il riscaldamento dell'intro (in fondo)
startBtn.onclick = async () => {
  audio.init();
  document.getElementById('title').classList.add('hidden');
  input.lock();
  const q = new URLSearchParams(location.search), skip = q.get('skip');
  if (!skip && !q.has('nointro')) { await intro.play(); input.lock(); } // ?nointro salta la cinematica
  ui.show();
  if (skip) await debugSkip(skip); else story.start();
};
canvas.addEventListener('click', () => { if (!ui.dialogActive && !ui.panelOpen && !story.ended) input.lock(); });

async function debugSkip(to) {
  ui.fade(0);
  player.hasTorch = story.inv.torcia = true;
  if (to === 'notte') { story.phase = 'd2_sera'; await story.toNight(); return; }
  story.phase = 'notte';
  env.set('incubo');
  story.placePlayerAt('duomo');
  story.addI('duomo', story.door('duomo'), 'Entra nel Duomo', () => story.sagrestia());
  ui.objective('DEBUG: entra nel Duomo');
  if (to === 'atto3') {
    await story.sagrestia();
    for (const f of ['Tabaccheria', 'Cave allagate', 'Bar Centrale', 'Capitello del Beato']) story.inv.frammenti.add(f);
    [2, 3, 4].forEach((p) => story.inv.pagine.add(p));
    story.updateAct2Objective();
  }
}

// --- stato di sopravvivenza -------------------------------------------------
let surfaceT = 0, lampT = 0, ambT = 0, ceroT = 0, camHold = 0;
const ceroLight = new THREE.PointLight('#ff9a40', 0, 9, 2);
ceroLight.userData.priority = 7;
scene.add(ceroLight);
let riverDist = 9999, machineDist = 9999;

function nearestLampDist(p) {
  let best = Infinity;
  for (const L of world.lampLights) if (L.intensity > 0) best = Math.min(best, L.position.distanceTo(p));
  return best;
}

function survival(dt) {
  const ph = story.phase;
  const night = ['atto2', 'atto3', 'atto2_inizio'].includes(ph);
  const combat = ['atto2', 'atto3'].includes(ph);
  const dlg = ui.dialogActive || ui.panelOpen || story.busy;

  // batteria
  if (player.battery <= 0 && story.inv.batterie > 0) {
    story.inv.batterie--; player.battery = 100; ui.toast('Batteria sostituita'); audio.click();
  }
  // sanità
  if (night) {
    let drain = 0;
    const lit = player.torchOn || nearestLampDist(player.pos) < 10 || ceroT > 0;
    if (!lit) drain += 0.35;
    if (player.inWater) drain += 2;
    for (const e of enemies.list) if (e.type === 'mud' && !e.down && e.pos.distanceTo(player.pos) < 9) drain += 3;
    if (enemies.inSafeZone(player.pos)) drain = -4;
    if (ph === 'atto3') drain += 0.5;
    player.sanity = THREE.MathUtils.clamp(player.sanity - drain * dt, 0, 100);
    if (player.sanity <= 0) player.hp = Math.max(0, player.hp - 2 * dt);
  } else {
    player.sanity = Math.min(100, player.sanity + dt * 2);
  }
  if (!dlg && input.locked) {
    // cero
    if (input.hit('KeyR') && story.inv.ceri > 0 && player.sanity < 100) {
      story.inv.ceri--; player.sanity = Math.min(100, player.sanity + 35); ceroT = 20;
      ui.toast('Accendi un cero votivo. La fiammella ti calma.'); audio.chime();
    }
    // acqua benedetta
    if (input.hit('KeyQ') && story.inv.acqua > 0 && combat) {
      story.inv.acqua--;
      const n = enemies.holyWater(player);
      audio.splash();
      const f = document.getElementById('flash');
      f.style.background = '#9cc4ff'; f.style.opacity = 0.35;
      setTimeout(() => { f.style.opacity = 0; f.style.background = '#700'; }, 200);
      ui.toast(n ? `Acqua benedetta: ${n} nemic${n > 1 ? 'i storditi' : 'o stordito'}` : 'L\'acqua benedetta cade a terra senza colpire nessuno.');
    }
    // attacco corpo a corpo (solo dall'Atto II)
    if (input.mouse.clicked && combat && player.attackCd <= 0 && !player.frozen) {
      player.attackCd = player.weapon ? 0.75 : 0.55;
      player.rig.attack = 1;
      player.stamina = Math.max(0, player.stamina - 8);
      setTimeout(() => enemies.playerAttack(player), 140);
    }
  }
  ceroT -= dt;
  ceroLight.intensity = ceroT > 0 ? 6 + Math.random() * 1.5 : 0;
  ceroLight.position.set(player.pos.x, 1.2, player.pos.z);
}

function updateLamps(dt, at = player.pos) {
  lampT -= dt;
  const level = env.lampLevel;
  const flick = story.phase === 'atto2' || story.phase === 'atto2_inizio';
  if (lampT <= 0) {
    lampT = 0.4;
    const near = world.lamps.filter((l) => Math.abs(l.bulb.x - at.x) < 70 && Math.abs(l.bulb.z - at.z) < 70)
      .sort((a, b) => a.bulb.distanceToSquared(at) - b.bulb.distanceToSquared(at));
    world.lampLights.forEach((L, i) => {
      const l = near[i];
      if (l) { L.position.copy(l.bulb); L.userData.on = true; } else L.userData.on = false;
    });
  }
  for (const L of world.lampLights) {
    let I = L.userData.on ? 55 * level : 0;
    if (flick && Math.random() < 0.05) I *= Math.random() * 0.3;
    L.intensity = I;
  }
  // lampadine in HDR: accese superano la soglia del bloom (post.js), un muro al sole no
  const hb = 1 + 11 * level, hl = 1 + 5 * level;
  world.bulbMat.color.setRGB((0.15 + level * 0.85) * hb, (0.12 + level * 0.73) * hb, (0.08 + level * 0.55) * hb);
  world.landmarkMats?.led.color.setRGB((0.2 + level * 0.8) * hl, (0.2 + level * 0.78) * hl, (0.2 + level * 0.72) * hl); // LED bianchi del sagrato
}

function updateAmbience(dt, danger) {
  ambT -= dt;
  if (ambT <= 0) {
    ambT = 0.5;
    // distanza dal fiume (bordo più vicino dei poligoni d'acqua)
    riverDist = 9999;
    for (const poly of world.riverPolys) {
      if (poly.quiet) continue; // la roggia non ha il fragore del Brenta
      for (let i = 0; i < poly.length; i += 2) {
        const d = Math.hypot(poly[i][0] - player.pos.x, poly[i][1] - player.pos.z);
        if (d < riverDist) riverDist = d;
      }
    }
    machineDist = player.pos.distanceTo(world.places.industriale.pos);
    // superficie per i passi
    const n = world.roadGraph.nearest(player.pos.x, player.pos.z, 6);
    player._surface = n ? 'road' : (riverDist < 40 ? 'gravel' : 'grass');
  }
  const ph = story.phase;
  const night = ['atto2', 'atto3', 'atto2_inizio'].includes(ph);
  const machineOn = night || ph === 'd2';
  const machine = machineOn ? Math.max(0, 1 - machineDist / 160) : 0;
  audio.ambience({
    wind: ph === 'd1' ? 0.35 : night ? 0.7 : 0.45,
    river: Math.max(0, 1 - riverDist / 250),
    machine,
    drone: night ? 0.7 + danger * 0.5 : 0,
    whisper: night ? Math.max(0, (50 - player.sanity) / 50) : 0,
    rain: precip.level,
  });
  audio.heartbeat(Math.max(danger, night ? (40 - player.sanity) / 60 : 0));
  return machine;
}

// --- acqua: i riflessi costano due passaggi di rendering, li attivo solo vicino all'acqua
let waterTick = 0;
function updateWater() {
  if (waterTick-- > 0) return;
  waterTick = 20;
  const x = camera.position.x, z = camera.position.z;
  for (const [mesh, P, R = 130] of world.waters) {
    let best = Infinity;
    for (let i = 0; i < P.length; i += 2) { const d = (P[i] - x) ** 2 + (P[i + 1] - z) ** 2; if (d < best) best = d; }
    const on = best < R * R;
    if (mesh.isEnabled(false) !== on) mesh.setEnabled(on);
  }
}

// --- loop -------------------------------------------------------------------
let lastT = performance.now();
let driveDt = 1 / 30; // passo medio in auto (vedi frame())
let started = false;
startBtn.addEventListener('click', () => (started = true));

// contatore fps a video: media e frame peggiore nell'ultimo mezzo secondo
const fpsEl = document.getElementById('fps');
let fpsN = 0, fpsT0 = performance.now(), fpsWorst = 0;
function countFps(now, ms) {
  fpsN++; fpsWorst = Math.max(fpsWorst, ms);
  if (now - fpsT0 < 500) return;
  const fps = (fpsN * 1000) / (now - fpsT0);
  adaptResolution(fps, now);
  fpsEl.textContent = `${fps.toFixed(0)} fps  ${(1000 / fps).toFixed(1)} ms\npeggiore ${fpsWorst.toFixed(0)} ms\nrisoluzione ${Math.round(RES[resI] * 100)}%` + prof.report();
  fpsEl.className = fps < 25 ? 'bad' : fps < 45 ? 'slow' : '';
  fpsN = 0; fpsT0 = now; fpsWorst = 0;
}

// risoluzione adattiva: dove il limite sono i pixel (schermi ad alta densità, GPU integrate) si scende di un gradino
// dopo 1 s sotto i 33 fps; se dopo 2 s il guadagno è sotto il 10% il limite è altrove (CPU, draw call): si torna
// indietro e non si riprova per un minuto. Si risale dopo 3 s sopra i 55 fps.
const RES = [Math.min(devicePixelRatio, 1.5), 1, 0.85, 0.72, 0.6].filter((v, i, a) => i === 0 || v < a[0]); // × pixel CSS
let resI = 0, resLow = 0, resHigh = 0, resTrial = null, resBlock = 0;
function setResolution(i) {
  resI = i;
  E.engine.setHardwareScalingLevel(1 / RES[i]);
  resLow = resHigh = 0;
}
function adaptResolution(fps, now) {
  if (!started || document.hidden || ui.sceneKey) { resLow = resHigh = 0; return; }
  if (resTrial) {
    if (now - resTrial.t < 2000) return;
    if (fps < resTrial.fps * 1.1) { setResolution(resTrial.from); resBlock = now + 60000; }
    resTrial = null;
    return;
  }
  if (fps < 33) {
    resHigh = 0;
    if (++resLow >= 2 && resI < RES.length - 1 && now > resBlock) { resTrial = { from: resI, fps, t: now }; setResolution(resI + 1); }
  } else if (fps > 55) { resLow = 0; if (++resHigh >= 6 && resI > 0) setResolution(resI - 1); }
  else resLow = resHigh = 0;
}

function frame() {
  const now = performance.now();
  countFps(now, now - lastT);
  prof.start();
  // dt fino a 0,1 s: con un tetto più basso, sotto i 20 fps il mondo rallentava e ogni frame avanzava dello stesso
  // passo anche se durava il doppio (moto a singhiozzo). L'auto divide già il moto in passi da 35 cm.
  const dt = Math.min(0.1, (now - lastT) / 1000), realDt = Math.min(0.25, (now - lastT) / 1000); // l'intro va a tempo reale anche se i frame rallentano
  lastT = now;
  if (game.arcade) { input.endFrame(); return; } // si gioca al cabinato del patronato: il mondo aspetta
  if (intro.active) {
    // intro cinematica: la telecamera e la luce le guida intro.js, il gioco aspetta
    intro.update(realDt);
    animateLandmarks(world, now / 1000);
    prof.mark('intro: camera e testi');
    updateLamps(dt, intro.focus);
    prof.mark('intro: lampioni');
    env.update(realDt, intro.focus); // la luce va col tempo dell'intro
    prof.mark('intro: luce e nebbia');
    updateWater();
  } else if (started && !story.ended) {
    // pannelli
    if (!ui.dialogActive) {
      if (input.hit('Tab')) { if (ui.panelOpen) { ui.closePanel(); input.lock(); } else { ui.inventory(story); input.unlock(); } }
      if (input.hit('KeyM')) { if (ui.panelOpen) { ui.closePanel(); input.lock(); } else { ui.fullMap(player, story); input.unlock(); } }
      if (input.hit('Escape') && ui.panelOpen) ui.closePanel();
    }
    const paused = ui.panelOpen;
    if (!paused) {
      const machine = machineDist < 160 ? Math.max(0, 1 - machineDist / 160) : 0;
      const busy = ui.dialogActive || story.busy || !!story.dying;
      if (busy) { input.mouse.dx = 0; input.mouse.dy = 0; }
      player.frozen = busy;
      player.easyRun = ['d1', 'd2', 'd2_sera'].includes(story.phase);
      if (vehicle.driving) {
        if (!vehicle.canUse(story.phase)) vehicle.exit(true);
        else if (input.hit('KeyE') && !busy) {
          if (vehicle.exit()) input.pressed.delete('KeyE'); else ui.toast('Rallenta per scendere', 1200);
        }
      }
      if (vehicle.driving) {
        // in auto il passo è la media mobile della durata dei frame: con la camera agganciata all'auto, frame da
        // 60 e 120 ms alternati facevano avanzare lo sfondo a strappi; a passo costante il moto resta regolare
        // (la media coincide con il tempo reale, quindi la velocità non cambia)
        driveDt += (dt - driveDt) * 0.15;
        const dt2 = driveDt;
        vehicle.update(dt2, input, env, busy);
        // telecamera da inseguimento: il mouse orbita, poi torna dietro l'auto
        player.camYaw -= input.mouse.dx * 0.0024;
        player.camPitch = THREE.MathUtils.clamp(player.camPitch - input.mouse.dy * 0.0024, -0.7, 0.3);
        if (Math.abs(input.mouse.dx) > 0.5) camHold = 1.5; else camHold -= dt2;
        if (camHold <= 0 && Math.abs(vehicle.speed) > 0.5) {
          const want = vehicle.heading + (vehicle.speed < -1 ? 0 : Math.PI);
          let d = want - player.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
          player.camYaw += d * (1 - Math.exp(-dt2 * 2.5));
          player.camPitch += (-0.2 - player.camPitch) * (1 - Math.exp(-dt2 * 1.5));
        }
        player.torch.intensity = 0;
        player.updateCamera(dt2, camera, { height: 1.9, dist: 6.8 + Math.abs(vehicle.speed) * 0.08, right: 0, lerp: 10 });
      } else {
        player.update(dt, input, camera, { masking: machine * 0.85, flicker: story.phase === 'atto2' });
      }
      animateLandmarks(world, now / 1000);
      const danger = enemies.update(dt, player, E.scene.fogDensity, () => audio.sting());
      story.update(dt);
      survival(dt);
      updateLamps(dt);
      updateAmbience(dt, danger);
      env.update(dt, player.pos);
      player.haloLevel = env.cur.hemi < 1.2 ? 1.2 : 0;
      // effetti locali di nebbia: blocco nord
      const dN = player.pos.distanceTo(world.places.blocco_nord.pos);
      env.extraFog = dN < 140 && story.phase !== 'd1' && story.phase !== 'd2' ? (1 - dN / 140) * 0.08 : 0;
      if (world.fogWall) world.fogWall.mat.opacity = ['notte', 'atto2', 'atto2_inizio', 'atto3'].includes(story.phase) ? 0.12 : 0;
      if (env.extraFog > 0.03) player.sanity = Math.max(0, player.sanity - dt * 4);
      updateWater();
      const loc = locator.update(dt, player.pos);
      if (loc) ui.location(loc.street, loc.place);
      ui.bars(player);
      ui.effects(player.sanity, danger);
      ui.minimap(player, story.target, story.phase === 'atto3' ? 1 : Math.max(0, (35 - player.sanity) / 35));
      const inv = story.inv;
      ui.quick(`${vehicle.driving ? `<b>${vehicle.kmh()} km/h</b> &nbsp; [E] scendi &nbsp; [Spazio] freno &nbsp; ` : ''}${inv.acqua ? `Acqua benedetta ×${inv.acqua} [Q] &nbsp; ` : ''}${inv.ceri ? `Ceri ×${inv.ceri} [R] &nbsp; ` : ''}${inv.batterie ? `Batterie ×${inv.batterie} &nbsp; ` : ''}${inv.frammenti.size ? `Frammenti ${inv.frammenti.size}/4` : ''}${player.weapon ? ' &nbsp; Spranga' : ''}`);
    }
  } else if (!started) {
    // schermata del titolo: lenta orbita
    player.camYaw += dt * 0.05;
    player.updateCamera(dt, camera);
    env.update(dt, player.pos);
    animateLandmarks(world, now / 1000);
  }
  prof.mark('logica di gioco');
  // atmosfera: cielo, precipitazioni, raggi
  const c = env.cur;
  sky.update(dt, camera, c, env.fogHDR);
  skyEnv.update(dt);
  precip.update(dt, camera, c.rain, c.ash, env.fogHDR, c.snow ?? 0, c.wind ?? 0.2);
  puddles.update(dt, precip.level);
  prof.mark('cielo, pioggia, pozzanghere');
  const focus = intro.active ? intro.focus : player.pos;
  grass.update(dt, camera, focus);
  prof.mark('erba');
  leaves.update(dt, camera, focus);
  prof.mark('foglie');
  trees.update(dt, camera.position);
  updateHedges(dt, camera.position);
  prof.mark('alberi e siepi');
  // copia della scena logica in Babylon, poi rendering
  bridge.sync(scene);
  prof.mark('bridge.sync');
  halos.update(env.lampLevel, env.cur, E.camera);
  beam.update(dt, env.cur, E.camera);
  post.update(camera, env, sky.sunDir);
  post.render();
  prof.mark('rendering (CPU, render target compresi)');
  prof.end();
  input.endFrame();
}
E.engine.runRenderLoop(frame);

// riscaldamento dell'intro col ciclo di rendering già avviato, poi il pulsante Inizia
await step('intro');
await intro.warmup();
loadBar.done();
E.shaderLog = true; // a caricamento finito ogni nuovo shader compilato finisce in console (vedi engine.js)
story.placePlayerAt('casa');
player.updateCamera(1, camera);
document.getElementById('loading').classList.add('hidden');
startBtn.classList.remove('hidden');
