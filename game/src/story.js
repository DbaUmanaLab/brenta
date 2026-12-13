// Trama: "L'Eredità del Brenta". Fasi, dialoghi, interazioni, finali.
import { updatePOI } from './poi.js';
import * as THREE from 'three';
import { makeCharacter, animate } from './characters.js';

const PAGES = {
  1: `"Se qualcuno legge queste righe, io non ci sono più.
Il Beato Bertrando non ha soltanto pregato per Fontaniva: l'ha sigillata. Il fiume, qui, ha un nome più antico di Brenta, e l'Ordine del Greto lo chiama ancora.
Bertrando divise la reliquia in quattro frammenti e li nascose dove il paese è più vivo:
— tra le carte di chi conta le anime;
— dove l'acqua è stata scavata e poi lasciata tornare;
— dove si beve per dimenticare;
— ai piedi del suo capitello, verso il greto.
Riunisci i frammenti sull'altare di pietra prima che la luna si oscuri, la quarta notte."`,
  2: `"La Carla tiene i registri. Non quelli del lotto: quelli dell'Ordine. Ogni nome che il fiume si è preso negli ultimi cent'anni è scritto lì, con la data e la famiglia che l'ha 'offerto'.
Ho visto il nome degli Zanon. Ho visto la data. Il 14 novembre 2016 non c'era nessuna nebbia sulla Postumia: quell'incidente l'hanno firmato loro."`,
  3: `"Al cimitero, sulla tomba di famiglia degli Zanon, ho trovato del fango fresco e delle impronte scalze. Vengono a controllare che i morti restino morti.
Marco è l'ultimo. Le famiglie fondatrici erano sette, e il fiume vuole il sangue che lo ha tradito."`,
  4: `"Il dottor Valli ha firmato tutti i certificati. Tutti. Febbre, annegamento, incidente.
Un medico condotto entra in ogni casa, conosce ogni debolezza, sa chi dorme e chi no.
Che Dio mi perdoni per non aver parlato prima. Il Beato Bertrando, almeno, non aveva paura."`,
};

export class Story {
  constructor(game) {
    this.g = game;
    const P = game.world.places;
    this.P = P;
    this.phase = 'boot';
    this.busy = false;
    this.flags = {};
    this.inv = { torcia: false, spranga: false, acqua: 0, ceri: 0, batterie: 0, frammenti: new Set(), pagine: new Set(), motorino: false };
    this.notes = [];
    this.pageText = PAGES;
    this.known = new Set(['casa', 'duomo', 'piazza', 'bar', 'municipio', 'tabaccheria', 'patronato']);
    this.interactables = [];
    this.npcs = [];
    this.target = null;
    this.checkpoint = null;
    this.phantomT = 10;
    this.bellT = 0;
    this.triggers = [];

    // Punti di gioco ricavati dalla mappa
    const ind = P.industriale.pos;
    this.spots = {
      spranga: this.snapToRoad(ind.x - 40, ind.z + 20),
      motorino: this.snapToRoad(ind.x + 30, ind.z - 25),
      cava: this.waterEdge(P.cave.pos),
      tomba: P.cimitero.pos.clone(),
    };
    // Capitello per la pagina 4: il più lontano dal capitello del Beato
    const shrines = game.world.shrines;
    const bert = shrines.find((s) => /Bertrando/.test(s.name));
    const others = shrines.filter((s) => s !== bert);
    others.sort((a, b) => Math.hypot(b.x - bert.x, b.y - bert.y) - Math.hypot(a.x - bert.x, a.y - bert.y));
    this.paginaShrine = others[0];
  }

  // ---------------------------------------------------------------- utilità
  snapToRoad(x, z) {
    const n = this.g.world.roadGraph.nearest(x, z, 300);
    return n ? new THREE.Vector3(n.x, 0, n.z) : new THREE.Vector3(x, 0, z);
  }

  waterEdge(p) {
    // punto asciutto più vicino all'acqua della cava
    const n = this.g.world.roadGraph.nearest(p.x, p.z, 400);
    return n ? new THREE.Vector3(n.x, 0, n.z) : p.clone();
  }

  door(key) { return this.P[key].door ? this.P[key].door.pos : this.P[key].pos; }

  addI(id, pos, label, action, opts = {}) {
    this.interactables = this.interactables.filter((i) => i.id !== id);
    const it = { id, pos: opts.live ? pos : pos.clone ? pos.clone() : pos, label, action, r: opts.r ?? 2.6, cond: opts.cond, once: opts.once, marker: null };
    if (opts.marker !== false) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#f0d890', fog: false, transparent: true, opacity: 0.8 }));
      m.position.copy(it.pos).setY(1.6);
      this.g.scene.add(m);
      it.marker = m;
    }
    this.interactables.push(it);
    return it;
  }

  removeI(id) {
    for (const i of this.interactables) if (i.id === id && i.marker) this.g.scene.remove(i.marker);
    this.interactables = this.interactables.filter((i) => i.id !== id);
  }

  clearI() { for (const i of this.interactables) if (i.marker) this.g.scene.remove(i.marker); this.interactables = []; }

  addNPC(look, name, pos, talk, opts = {}) {
    const rig = makeCharacter(look);
    rig.root.position.copy(pos);
    this.g.scene.add(rig.root);
    const npc = { rig, name, pos: rig.root.position, yaw: opts.yaw ?? 0, talk, wander: opts.wander, home: pos.clone(), node: null, prev: null, bark: opts.bark };
    this.npcs.push(npc);
    if (talk) this.addI('npc_' + name, pos, `Parla con ${name}`, opts.scene ? () => this.inPlace(opts.scene, talk, { look: opts.look || look }) : talk, { r: 2.4, marker: false });
    return npc;
  }

  clearNPCs() {
    for (const n of this.npcs) { this.g.scene.remove(n.rig.root); this.removeI('npc_' + n.name); }
    this.npcs = [];
  }

  say(name, text) { return { name, text }; }
  me(text) { return { name: 'Marco', text }; }

  // il dialogo si svolge dentro il luogo: la sua foto copre la scena 3D finché dura (stile survival horror)
  async inPlace(key, fn, opts) {
    this.g.ui.showScene(key, opts);
    try { return await fn(); } finally { this.g.ui.hideScene(); }
  }

  async fadeOut() { this.g.ui.fade(1); await wait(1300); }
  async fadeIn() { this.g.ui.fade(0); await wait(400); }

  placePlayerAt(key) {
    if (this.g.vehicle?.driving) this.g.vehicle.exit(true);
    const d = this.P[key].door;
    const p = this.g.player;
    if (d) {
      p.pos.copy(d.pos).addScaledVector(d.normal, 1.2);
      p.yaw = Math.atan2(d.normal.x, d.normal.z);
      p.camYaw = p.yaw + Math.PI;
    } else p.pos.copy(this.P[key].pos);
  }

  note(title, text) { this.notes.push({ title, text }); this.g.audio.chime(); this.g.ui.toast(`Nuovo documento: ${title}  [Tab]`); }

  setObjective(text, targetPos) {
    this.objectiveText = text;
    this.target = targetPos || null;
    this.g.ui.objective(text);
  }

  // ---------------------------------------------------------------- avvio
  async start() {
    const { ui, env, player, audio } = this.g;
    this.phase = 'd1';
    env.set('tramonto');
    ui.clock('Giorno 1 — 17:40');
    this.placePlayerAt('casa');
    this.checkpoint = 'casa';
    await this.fadeIn();
    ui.toast('Fontaniva. Dieci anni dopo.', 4500);
    audio.ambience({ wind: 0.4 });
    await wait(2500);
    this.setObjective('Entra nella casa di famiglia, in via Chiesa', this.door('casa'));
    this.addI('casa', this.door('casa'), 'Entra in casa', () => this.casaD1());
    // la gente del paese, a passeggio verso sera
    this.spawnVillagers(5);
    this.addNPC('gino', 'Gino', this.door('bar'), () => this.ginoD1(), { yaw: 0, scene: 'bar' });
  }

  spawnVillagers(n) {
    const looks = ['paesano', 'paesana', 'impiegato', 'paesano', 'paesana'];
    const barks = ['...', 'Buonasera.', 'Il figlio degli Zanon? Pensavo foste andati via tutti.', 'Non c\'è niente da vendere qui. Torna a Padova.', 'Stasera sale la nebbia, lo sento nelle ossa.', 'Hai già parlato col dottore?'];
    const center = this.P.piazza.pos;
    for (let i = 0; i < n; i++) {
      const p = this.snapToRoad(center.x + (Math.random() - 0.5) * 200, center.z + (Math.random() - 0.5) * 200);
      const bark = barks[Math.floor(Math.random() * barks.length)];
      this.addNPC(looks[i % looks.length], 'abitante' + i, p, null, { wander: true, bark });
    }
  }

  // ---------------------------------------------------------------- GIORNO 1
  async casaD1() {
    const { ui, player, env } = this.g;
    this.removeI('casa');
    await this.inPlace('casa', () => ui.dialog([
      this.me('La chiave gira a fatica. Odore di chiuso, di calce bagnata e di fiume.'),
      this.me('Le lenzuola sui mobili. L\'orologio della nonna fermo alle tre in punto.'),
      this.me('Nel cassetto della credenza: la vecchia torcia di papà. Funziona ancora.'),
      this.me('E le fotografie. Mamma e papà davanti al Duomo, il giorno della sagra del Beato. Dietro di loro, sul sagrato, un uomo col camice bianco che sorride all\'obiettivo.'),
      this.me('Sotto le foto, una cartellina: atto di successione, il certificato dell\'incidente del 2016... e un foglio a matita, con tre cerchi e un\'onda.'),
    ]));
    this.inv.torcia = true; player.hasTorch = true;
    this.note('Fotografie di famiglia', 'Mamma e papà davanti al Duomo, festa del Beato Bertrando. Sullo sfondo, un medico in camice bianco. Sul retro, a penna: "Non fidarti di chi ti cura".');
    this.note('Foglio a matita', 'Tre cerchi concentrici attraversati da una linea ondulata. Accanto, la parola "GRETO" ripassata più volte.');
    ui.toast('Hai la torcia: premi F per accenderla', 5000);
    env.set('sera', 25);
    ui.clock('Giorno 1 — 19:20');
    this.setObjective('Vai in centro a cenare al Bar Centrale, in piazza', this.door('bar'));
  }

  async ginoD1() {
    const { ui } = this.g;
    if (this.flags.ginoD1) return ui.dialog([this.say('Gino', 'Vai a dormire, Marco. Io non ci riesco da anni, ma tu provaci.')]);
    this.flags.ginoD1 = true;
    await ui.dialog([
      this.say('Gino', 'Ma guarda chi si rivede! Il piccolo Zanon! Dieci anni, eh? Sei tutto tuo padre.'),
      this.me('Ciao Gino. Sei ancora aperto?'),
      this.say('Gino', 'Io sono sempre aperto, non dormo mai. Da quando... be\', lascia perdere. Ti faccio un panino e un\'ombra di rosso.'),
      { name: 'Gino', text: 'Allora, la vendi la casa di via Chiesa?', choices: ['Sì, appena finisco con le carte.', 'Non lo so ancora.'],
        after: [[this.say('Gino', 'Fai bene. Quella casa è rimasta chiusa troppo a lungo. Le case chiuse si ricordano le cose.')],
          [this.say('Gino', 'Pensaci bene. Qui in paese c\'è chi la vorrebbe... per motivi suoi.')]] },
      this.say('Gino', 'Tieni, provviste per domani: pane, salame, due candele. In quella casa la corrente va e viene.'),
      this.say('Gino', 'Ah, Marco. Se senti suonare le campane di notte... resta in casa. Promettimelo.'),
    ]);
    this.inv.ceri += 2;
    ui.toast('Ricevuti: provviste e 2 ceri votivi');
    ui.clock('Giorno 1 — 21:30');
    this.setObjective('Torna a casa a dormire', this.door('casa'));
    this.addI('casa', this.door('casa'), 'Dormi', () => this.toDay2());
  }

  // ---------------------------------------------------------------- GIORNO 2
  async toDay2() {
    const { ui, env } = this.g;
    this.removeI('casa');
    await this.fadeOut();
    this.g.vehicle?.reset();
    this.clearNPCs();
    ui.toast('Giorno 2 — I sospetti', 3500);
    env.set('mattina');
    ui.clock('Giorno 2 — 09:10');
    this.placePlayerAt('casa');
    this.phase = 'd2';
    this.flags.errands = new Set();
    this.addNPC('impiegato', 'l\'impiegato comunale', this.door('municipio'), () => this.municipio());
    this.addNPC('carla', 'la Signora Carla', this.door('tabaccheria'), () => this.carlaD2(), { scene: 'tabaccheria' });
    this.addNPC('lorenzo', 'Don Lorenzo', this.door('duomo'), () => this.lorenzoD2(), { scene: 'duomo' });
    const pz = this.P.piazza.pos;
    this.addNPC('valli', 'il Dottor Valli', new THREE.Vector3(pz.x + 4, 0, pz.z + 3), () => this.valliD2(), { scene: 'piazza' });
    this.spawnVillagers(6);
    await wait(500);
    await this.fadeIn();
    this.updateErrands();
  }

  updateErrands() {
    const e = this.flags.errands;
    const left = [['municipio', 'Municipio'], ['tabaccheria', 'Tabaccheria'], ['duomo', 'Parrocchia']].filter(([k]) => !e.has(k));
    if (!left.length) return this.fogRises();
    const pp = this.g.player.pos;
    left.sort((a, b) => this.door(a[0]).distanceTo(pp) - this.door(b[0]).distanceTo(pp));
    this.setObjective(`Sbriga le commissioni (${3 - left.length}/3): ${left.map((l) => l[1]).join(', ')}`, this.door(left[0][0]));
  }

  async municipio() {
    const { ui } = this.g;
    if (this.flags.errands.has('municipio')) return ui.dialog([this.say('Impiegato', 'Le ho già detto tutto. Buona giornata.')]);
    await ui.dialog([
      this.say('Impiegato', 'Zanon... Zanon. Sì, la pratica c\'è. Manca però l\'originale del certificato di morte di sua madre.'),
      this.me('Com\'è possibile? È passato tutto da qui.'),
      this.say('Impiegato', 'L\'ha ritirato il medico che l\'ha firmato. Il dottor Valli. Ha detto che serviva "per un controllo".'),
      this.say('Impiegato', '(abbassa la voce) Senta, io non so niente. Firmi qui, e qui. E se può, parta prima di sera.'),
    ]);
    this.note('Certificato di morte (copia)', 'Zanon Giovanni ed Elena, 14/11/2016. Causa: incidente stradale in condizioni di nebbia. Medico certificatore: Dott. A. Valli.');
    this.flags.errands.add('municipio');
    this.updateErrands();
  }

  async carlaD2() {
    const { ui } = this.g;
    if (this.flags.errands.has('tabaccheria')) return ui.dialog([this.say('Signora Carla', 'Ancora tu? Vai, vai, che ho da fare coi miei registri.')]);
    await ui.dialog([
      this.say('Signora Carla', 'Ooh, Marco Zanon! Lo sapevo che eri tu, ti ho visto ieri sera passare col trolley. Qui si sa tutto, eh.'),
      this.say('Signora Carla', 'Allora, la vendi? A chi? Quanto? Tua madre, pace all\'anima sua, era una che faceva troppe domande. Tu sei uguale?'),
      { name: 'Signora Carla', text: 'Cosa ti serve, tesoro?', choices: ['Batterie per la torcia.', 'Cosa intende con "troppe domande"?'],
        after: [[this.say('Signora Carla', 'Ecco, due stilo. Le lampadine al buio non bastano mai, qui.')],
          [this.say('Signora Carla', '(il sorriso si ferma) Niente, niente. Si dice così. Tieni, due batterie, offre la casa. E salutami il dottore.')]] },
    ]);
    this.inv.batterie += 2;
    ui.toast('Ricevute 2 batterie');
    this.flags.errands.add('tabaccheria');
    this.updateErrands();
  }

  async lorenzoD2() {
    const { ui } = this.g;
    if (this.flags.errands.has('duomo')) return ui.dialog([this.say('Don Lorenzo', 'Va\' a casa, figliolo. E chiudi bene le imposte.')]);
    await ui.dialog([
      this.say('Don Lorenzo', 'Chi è? Avvicinati, i miei occhi ormai vedono solo le ombre... Questa voce. Il figlio di Elena.'),
      this.me('Buongiorno Don Lorenzo. Sono venuto per la messa di suffragio dei miei.'),
      this.say('Don Lorenzo', 'La diremo. Ma ascoltami: il Beato Bertrando ha tenuto il fiume al suo posto per otto secoli. Ora c\'è chi vuole che il fiume si riprenda tutto.'),
      this.say('Don Lorenzo', 'Stasera la nebbia salirà dal greto. Non andare vicino all\'acqua. E se senti le campane... vieni qui. La sagrestia resiste.'),
      this.say('Don Lorenzo', 'Prendi. Acqua benedetta del giorno del Beato. Non ridere: tienila in tasca.'),
    ]);
    this.inv.acqua += 1;
    ui.toast('Ricevuta: acqua benedetta (Q)');
    this.flags.errands.add('duomo');
    this.updateErrands();
  }

  async valliD2() {
    const { ui } = this.g;
    if (this.flags.valli) return ui.dialog([this.say('Dottor Valli', 'Dorma, Marco. Il sonno cura quasi tutto.')]);
    this.flags.valli = true;
    const c = await ui.dialog([
      this.say('Dottor Valli', 'Marco Zanon. Ti ho visto nascere, sai? Ho fatto nascere mezzo paese... e ne ho accompagnato l\'altra metà.'),
      this.say('Dottor Valli', 'Tuo padre era un uomo testardo. Voleva cambiare cose che non si possono cambiare.'),
      { name: 'Dottor Valli', text: 'Hai una brutta cera. Ti lascio qualcosa per dormire? Stanotte potrebbe essere... rumorosa.', choices: ['Accetta le pastiglie.', 'No, grazie.'] },
    ]);
    if (c === 0) { this.flags.pills = true; this.note('Pastiglie del Dottor Valli', 'Una scatolina senza etichetta. Le pastiglie hanno un vago odore di fango.'); }
  }

  async fogRises() {
    const { ui, env, audio } = this.g;
    this.phase = 'd2_sera';
    ui.clock('Giorno 2 — 18:40');
    env.set('nebbia_sale', 40);
    await wait(1500);
    ui.toast('La nebbia sale dal greto. Gli uccelli hanno smesso di cantare.', 5000);
    audio.ambience({ wind: 0.2 });
    // gli abitanti rientrano
    for (const n of [...this.npcs]) if (n.wander) { this.g.scene.remove(n.rig.root); }
    this.npcs = this.npcs.filter((n) => !n.wander);
    this.setObjective('Torna a casa prima che la nebbia copra tutto', this.door('casa'));
    this.addI('casa', this.door('casa'), 'Chiudi le imposte e dormi', () => this.toNight());
  }

  // ---------------------------------------------------------------- NOTTE
  async toNight() {
    const { ui, env, audio } = this.g;
    this.removeI('casa');
    await this.fadeOut();
    this.g.vehicle?.reset();
    this.removeI('guida');
    this.clearNPCs();
    env.set('notte');
    ui.clock('Notte — 03:00');
    this.placePlayerAt('casa');
    this.phase = 'notte';
    await wait(800);
    audio.alarmBells(16);
    await this.fadeIn();
    if (this.flags.pills) ui.toast('Ti svegli a fatica, la testa pesante. Le campane suonano a martello.', 5000);
    else ui.toast('Le campane del Duomo suonano a martello.', 5000);
    this.bellT = 22;
    await wait(2500);
    await this.inPlace('casa_notte', () => ui.dialog([this.me('Le tre. Il telefono... nessun servizio. Neanche una tacca.')]));
    this.setObjective('Prova a far partire l\'auto', this.g.world.car.position);
    this.addI('auto', this.g.world.car.position, 'Avvia l\'auto', async () => {
      this.removeI('auto');
      audio.click();
      await this.inPlace('auto', () => ui.dialog([this.me('Il motore tossisce una volta e muore. La batteria era nuova.'), this.me('Le campane non smettono. Vengono dal Duomo.')]));
      this.setObjective('Raggiungi la piazza del Duomo', this.P.piazza.pos);
      this.known.add('blocco_nord');
    }, { r: 3.5 });
    // trigger: processione in piazza
    this.triggers.push({ id: 'processione', pos: this.P.piazza.pos, r: 75, fn: () => this.procession() });
  }

  async procession() {
    const { ui, audio, env, enemies, scene } = this.g;
    if (this.flags.processione) return;
    this.flags.processione = true;
    ui.toast('Figure incappucciate. Non farti vedere.', 4000);
    this.setObjective('Nasconditi e osserva (accovacciati con C)', null);
    audio.chant(true);
    this.bellT = 9999;
    const door = this.P.duomo.door;
    const end = door.pos.clone();
    // partenza: attraverso il sagrato, in linea retta verso la porta, lungo una direzione libera
    const col = this.g.world.collision;
    let pts = null;
    for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) {
      for (const len of [50, 38, 28]) {
        const a = Math.atan2(door.normal.x, door.normal.z) + da;
        const sx = end.x + Math.sin(a) * len, sz = end.z + Math.cos(a) * len;
        if (col.raycast(end.x, end.z, sx, sz, 0) >= 0.999) { pts = [new THREE.Vector3(sx, 0, sz), end]; break; }
      }
      if (pts) break;
    }
    if (!pts) pts = [end.clone().addScaledVector(door.normal, 20), end];
    const marchers = [];
    for (let i = 0; i < 9; i++) {
      const look = i === 4 ? 'lorenzo' : 'cultist';
      const rig = makeCharacter(look);
      scene.add(rig.root);
      if (i % 3 === 0) {
        const lantern = new THREE.PointLight('#ffa850', 7, 16, 1.6);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffc070' }));
        lantern.add(bulb);
        lantern.position.set(0, -0.3, 0.05);
        rig.arms[0].hand.add(lantern);
      }
      marchers.push({ rig, d: -i * 2.2, look });
    }
    this.procData = { pts, marchers, t: 0 };
    // lunghezza totale
    let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]);
    this.procData.L = L;
    await new Promise((res) => (this.procData.done = res));
    for (const m of marchers) scene.remove(m.rig.root);
    this.procData = null;
    await wait(2500);
    audio.chant(false);
    audio.scream(0.8);
    const f = document.getElementById('flash'); f.style.opacity = 0.8; setTimeout(() => (f.style.opacity = 0), 600);
    await wait(2500);
    audio.riverHowl();
    ui.toast('Un urlo disumano sale dal Brenta.', 5000);
    env.set('incubo', 10);
    audio.ambience({ wind: 0.6, drone: 1 });
    this.phase = 'atto2_inizio';
    await wait(4000);
    this.setObjective('Entra nel Duomo e rifugiati in sagrestia', door.pos);
    this.addI('duomo', door.pos, 'Entra nel Duomo', () => this.sagrestia());
    // primi adepti di pattuglia
    this.spawnPatrol('cultist', this.P.piazza.pos, 3, 120);
  }

  updateProcession(dt) {
    const pd = this.procData; if (!pd) return;
    pd.t += dt;
    const speed = 1.5;
    let allIn = true;
    for (const m of pd.marchers) {
      m.d += speed * dt;
      const d = Math.max(0, Math.min(pd.L, m.d));
      if (m.d < pd.L) allIn = false;
      let acc = 0, pos = pd.pts[0].clone(), dir = new THREE.Vector3(0, 0, 1);
      for (let i = 1; i < pd.pts.length; i++) {
        const seg = pd.pts[i].distanceTo(pd.pts[i - 1]);
        if (acc + seg >= d) { const t = (d - acc) / (seg || 1); pos = pd.pts[i - 1].clone().lerp(pd.pts[i], t); dir = pd.pts[i].clone().sub(pd.pts[i - 1]).normalize(); break; }
        acc += seg;
      }
      m.rig.root.position.copy(pos);
      m.rig.root.visible = m.d > 0 && m.d < pd.L;
      m.rig.root.rotation.y = Math.atan2(dir.x, dir.z);
      m.rig.speed = m.d > 0 ? speed : 0;
      animate(m.rig, dt, { dragged: m.look === 'lorenzo' });
    }
    if (allIn || pd.t > 70) pd.done();
  }

  // ---------------------------------------------------------------- ATTO II
  async sagrestia() {
    const { ui, env, enemies, player } = this.g;
    this.removeI('duomo');
    await this.fadeOut();
    ui.showScene('altare', { nightmare: true });
    await this.fadeIn();
    await ui.dialog([
      this.me('La navata è al buio. Sull\'altare maggiore, sotto un telo, il corpo di Don Lorenzo.'),
      this.me('La teca del Beato Bertrando è spaccata. Vuota. Sul marmo, fango del fiume e impronte di piedi nudi.'),
      this.me('In sagrestia, nel cassetto dei paramenti, un quaderno con la copertina nera. La grafia tremante di Don Lorenzo.'),
    ]);
    this.inv.pagine.add(1);
    await ui.dialog([{ name: 'Diario di Don Lorenzo', text: PAGES[1] }]);
    ui.hideScene();
    this.inv.acqua = Math.max(this.inv.acqua, 3);
    this.inv.ceri += 1;
    ui.toast('Diario di Don Lorenzo (pag. 1). Acqua benedetta: 3. [Tab] per rileggere', 5000);
    this.phase = 'atto2';
    ui.clock('Giorno 3 — la notte senza alba');
    for (const k of ['cave', 'industriale', 'capitello_bertrando', 'cimitero', 'greto']) this.known.add(k);
    this.checkpoint = 'duomo';
    enemies.safeZones = [{ pos: this.door('duomo').clone(), r: 14 }];
    this.setupAct2();
    this.updateAct2Objective();
    ui.toast('La sagrestia è un luogo sicuro: torna qui per curarti e salvare.', 5000);
    player.sanity = Math.min(100, player.sanity + 20);
  }

  spawnPatrol(type, center, n, leash, spread = 60) {
    for (let i = 0; i < n; i++) {
      const p = this.snapToRoad(center.x + (Math.random() - 0.5) * spread * 2, center.z + (Math.random() - 0.5) * spread * 2);
      if (p.distanceTo(this.door('duomo')) < 20) continue;
      this.g.enemies.spawn(type, p.x, p.z, { leash });
    }
  }

  spawnAround(type, center, n, radius, leash) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = radius * (0.4 + Math.random() * 0.6);
      const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
      const pos = { x, z }; this.g.world.collision.resolve(pos, 0.4);
      this.g.enemies.spawn(type, pos.x, pos.z, { leash });
    }
  }

  setupAct2() {
    const P = this.P;
    // pattuglie: centro, zona industriale (stealth), cave, greto (fango), bar
    this.spawnPatrol('cultist', P.piazza.pos, 3, 160, 90);
    this.spawnPatrol('cultist', P.municipio.pos, 2, 160, 60);
    this.spawnPatrol('cultist', P.industriale.pos, 6, 180, 110);
    this.spawnPatrol('cultist', P.cave.pos, 3, 200, 80);
    this.spawnAround('mud', this.spots.cava, 3, 30, 60);
    this.spawnAround('mud', P.capitello_bertrando.pos, 3, 35, 70);
    this.spawnAround('mud', P.greto.pos, 4, 40, 90);
    this.spawnPatrol('cultist', P.casa.pos, 2, 150, 80);

    const I = (id, pos, label, fn, o) => this.addI(id, pos, label, fn, o);
    I('sagrestia', this.door('duomo'), 'Riposa in sagrestia (cura e salva)', () => this.rest());
    I('tabaccheria', this.door('tabaccheria'), 'Forza la porta della tabaccheria', () => this.tabaccheria());
    I('bar', this.door('bar'), 'Entra nel Bar Centrale', () => this.bar());
    I('spranga', this.spots.spranga, 'Raccogli la spranga di ferro', () => {
      this.removeI('spranga'); this.inv.spranga = true; this.g.player.weapon = 'spranga';
      this.g.ui.toast('Spranga di ferro: i tuoi colpi atterrano gli adepti più in fretta.'); this.g.audio.chime();
    });
    I('motorino', this.spots.motorino, 'Esamina il motorino', () => this.motorino());
    I('cava', this.spots.cava, 'Cerca sul bordo della cava allagata', () => this.cava());
    I('capitello_b', P.capitello_bertrando.pos, 'Inginocchiati al Capitello del Beato', () => this.capitelloBertrando(), { r: 3 });
    I('tomba', this.spots.tomba, 'Cerca la tomba degli Zanon', () => this.tomba(), { r: 4 });
    if (this.paginaShrine) {
      const s = this.paginaShrine;
      I('capitello_p', new THREE.Vector3(s.x, 0, -s.y), `Esamina: ${s.name}`, () => this.capitelloPagina(), { r: 3 });
    }
    // gli altri capitelli danno un cero
    for (const s of this.g.world.shrines) {
      if (s === this.paginaShrine || /Bertrando/.test(s.name)) continue;
      I('cero_' + s.x, new THREE.Vector3(s.x, 0, -s.y), `Prendi un cero (${s.name})`, () => {
        this.removeI('cero_' + s.x); this.inv.ceri++; this.g.ui.toast('+1 cero votivo (R per accenderlo)'); this.g.audio.chime();
      }, { r: 3 });
    }
    I('greto', P.greto.pos, 'Avvicinati all\'altare di pietra', () => this.altare(), { r: 6 });
    this.triggers.push({ id: 'blocco', pos: P.blocco_nord.pos, r: 70, repeat: true, fn: () => this.roadblock() });
  }

  updateAct2Objective() {
    const f = this.inv.frammenti.size;
    if (f >= 4) {
      this.setObjective('Hai tutti i frammenti. Raggiungi l\'altare di pietra sul greto del Brenta', this.P.greto.pos);
      return;
    }
    const pp = this.g.player.pos;
    const todo = [
      ['Tabaccheria', this.door('tabaccheria')], ['Cave allagate', this.spots.cava],
      ['Bar Centrale', this.door('bar')], ['Capitello del Beato', this.P.capitello_bertrando.pos],
    ].filter(([n]) => !this.inv.frammenti.has(n));
    todo.sort((a, b) => a[1].distanceTo(pp) - b[1].distanceTo(pp));
    this.setObjective(`Recupera i frammenti della reliquia (${f}/4) — ${todo.map((t) => t[0]).join(', ')}`, todo[0][1]);
    if (f >= 2) this.g.ui.clock('Giorno 4 — l\'eclissi si avvicina');
  }

  gotFragment(name) {
    this.inv.frammenti.add(name);
    this.g.audio.chime();
    this.g.ui.toast(`Frammento della reliquia: ${name} (${this.inv.frammenti.size}/4)`, 4500);
    this.updateAct2Objective();
  }

  gotPage(n) {
    this.inv.pagine.add(n);
    this.g.audio.chime();
    return this.g.ui.dialog([{ name: `Diario di Don Lorenzo — pagina ${n}`, text: PAGES[n] }]);
  }

  async rest() {
    const { player, ui, enemies } = this.g;
    player.hp = 100; player.sanity = Math.min(100, player.sanity + 40);
    this.inv.acqua = Math.max(this.inv.acqua, 3);
    this.checkpoint = 'duomo';
    for (const e of enemies.list) if (e.state === 'chase') { e.state = 'patrol'; e.node = null; }
    ui.toast('Ti riposi tra i paramenti. Salute ripristinata, acqua benedetta rabboccata. Partita salvata.', 4500);
    this.g.audio.chime();
  }

  async tabaccheria() {
    const { ui, enemies } = this.g;
    this.removeI('tabaccheria');
    await this.fadeOut(); ui.showScene('tabaccheria', { nightmare: true }); await this.fadeIn();
    await ui.dialog([
      this.me('Dietro il bancone, una porta dà sulle scale per lo scantinato. Faldoni, registri catastali, scatole di ricevute del lotto.'),
      this.me('In fondo, un armadio di ferro. Dentro, registri rilegati in pelle, con le date dal 1921 a oggi. Nomi, date, e una colonna intitolata "OFFERTI".'),
      this.me('Zanon Giovanni. Zanon Elena. 14 novembre 2016. Offerti dalla famiglia Valli.'),
      this.me('Sotto i registri, avvolto in un panno rosso, un frammento d\'osso incastonato nell\'argento. E una pagina strappata dal diario di Don Lorenzo.'),
    ]);
    ui.hideScene();
    this.note('Registro delle anime', 'Registro dell\'Ordine del Greto. Accanto ai nomi dei genitori di Marco: "Offerti — fam. Valli". Ultima riga, a matita: "ZANON MARCO — quarta notte".');
    this.gotFragment('Tabaccheria');
    await this.gotPage(2);
    const d = this.door('tabaccheria');
    ui.toast('Passi sulle scale. La Signora Carla!', 3500);
    this.g.audio.sting();
    const carla = enemies.spawn('carla', d.x + 2, d.z + 2, { state: 'chase', leash: 400, name: 'Signora Carla', onDefeat: (e) => this.bossDown(e, 'Signora Carla') });
    carla.lastKnown.copy(this.g.player.pos);
    this.setObjective('Fuggi dalla Signora Carla o mettila fuori gioco (acqua benedetta + colpi)', this.door('duomo'));
    await ui.dialog([this.say('Signora Carla', 'Ladro! Quei registri sono SACRI! Il fiume aspetta il tuo nome da trent\'anni, Zanon!')]);
  }

  async bossDown(e, name) {
    const { ui, enemies } = this.g;
    await wait(600);
    const c = await ui.dialog([{ name, text: name === 'Gino' ? 'Gino è a terra, il fango gli esce dalla bocca. "Non dormo da sei anni, Marco... il fiume parla tutta la notte..."' : 'La Carla è a terra, ansimante. "Uccidimi pure. Il registro si scrive da solo."', choices: ['Risparmialo/a.', 'Finiscilo/a.'] }]);
    if (c === 0) enemies.spared++; else enemies.killed++;
    if (name === 'Gino') this.gotFragment('Bar Centrale');
    else this.updateAct2Objective();
    setTimeout(() => enemies.remove(e), 4000);
  }

  async bar() {
    const { ui, enemies, audio } = this.g;
    this.removeI('bar');
    ui.showScene('bar', { nightmare: true, look: 'gino' });
    await ui.dialog([
      this.me('La serranda è alzata a metà. Dentro, il bancone è coperto di fango e di radici che salgono dal pavimento.'),
      this.me('Sulle pareti, a vernice rossa, gli stessi tre cerchi con l\'onda. Le bottiglie sono state riempite d\'acqua di fiume.'),
      this.say('Gino', 'Marco! Sei venuto a bere l\'ultima? Siediti. Il fiume offre.'),
      this.say('Gino', 'Il frammento? Ce l\'ho qui, nel petto. Il Beato me l\'ha cucito dentro, una notte. Vieni a prenderlo.'),
    ]);
    ui.hideScene();
    audio.sting();
    const d = this.door('bar');
    const gino = enemies.spawn('gino', d.x, d.z, { state: 'chase', leash: 300, name: 'Gino', onDefeat: (e) => this.bossDown(e, 'Gino') });
    gino.lastKnown.copy(this.g.player.pos);
    this.setObjective('Sconfiggi Gino (colpisci, usa l\'acqua benedetta per stordirlo)', null);
    if (!this.inv.spranga) ui.toast('Senza un\'arma sarà dura. C\'è una spranga nella zona industriale.', 5000);
  }

  async cava() {
    const { ui } = this.g;
    this.removeI('cava');
    await ui.dialog([
      this.me('L\'acqua della cava è nera e immobile. Un capitello votivo, mezzo sommerso, affiora a un metro dalla riva.'),
      this.me('Nella nicchia, legato con filo di ferro arrugginito, c\'è un reliquiario d\'argento.'),
    ]);
    this.gotFragment('Cave allagate');
    this.g.audio.splash();
    this.spawnAround('mud', this.spots.cava, 2, 15, 60);
  }

  async capitelloBertrando() {
    const { ui, scene, audio, player } = this.g;
    this.removeI('capitello_b');
    const ghost = makeCharacter('bertrando');
    const p = this.P.capitello_bertrando.pos;
    ghost.root.position.set(p.x + 3, 0, p.z + 2);
    ghost.root.lookAt(player.pos.x, 0, player.pos.z);
    scene.add(ghost.root);
    audio.chime();
    await ui.dialog([
      this.me('Ai piedi del capitello, tra l\'erba bagnata, una lastra di pietra si muove appena.'),
      { name: '???', text: '"Figlio delle sette famiglie. Il fiume non è cattivo: è affamato. Non dargli ciò che chiede, e non temerlo."' },
      this.me('Una figura in saio, chiara come la nebbia al mattino. Quando sbatto le palpebre, non c\'è più nessuno.'),
    ]);
    scene.remove(ghost.root);
    player.sanity = 100;
    this.gotFragment('Capitello del Beato');
  }

  async tomba() {
    this.removeI('tomba');
    await this.inPlace('cimitero', () => this.g.ui.dialog([this.me('La lapide degli Zanon. Fango fresco sulle lettere dei nomi di mamma e papà. Infilata tra i fiori secchi, una pagina del diario.')]));
    this.inv.batterie++;
    await this.gotPage(3);
    this.g.ui.toast('Hai trovato anche una batteria in un lumino.');
  }

  async capitelloPagina() {
    this.removeI('capitello_p');
    await this.g.ui.dialog([this.me('Dietro l\'immagine sacra, arrotolata in un tubetto di plastica, l\'ultima pagina del diario di Don Lorenzo.')]);
    this.inv.ceri++;
    await this.gotPage(4);
  }

  async motorino() {
    const { ui } = this.g;
    if (this.inv.motorino) return;
    const c = await this.inPlace('industriale', () => ui.dialog([
      this.me('Un vecchio motorino da cantiere, con le chiavi ancora inserite. Il serbatoio è mezzo pieno.'),
      { name: 'Marco', text: 'Potrei forzare il blocco sulla strada per Cittadella. Lasciare tutto.', choices: ['Prendi il motorino.', 'Lascialo dov\'è.'] },
    ]), { nightmare: true });
    if (c === 0) {
      this.inv.motorino = true;
      this.removeI('motorino');
      this.g.player.bike = true;
      this.known.add('blocco_nord');
      this.setObjective('Fuggi: forza il blocco sulla strada per Cittadella (nord)', this.P.blocco_nord.pos);
      ui.toast('Sei in sella. Il motore copre i tuoi passi, ma non i fari.', 4500);
    }
  }

  async roadblock() {
    const { ui, player, env } = this.g;
    if (this.busy2) return;
    const d = player.pos.distanceTo(this.P.blocco_nord.pos);
    if (this.inv.motorino && this.phase === 'atto2') {
      if (d < 30) return this.ending('fuggiasco');
      return;
    }
    if (d < 30) {
      this.busy2 = true;
      player.sanity = Math.max(0, player.sanity - 25);
      await this.fadeOut();
      const back = this.snapToRoad(player.pos.x, player.pos.z + 120);
      player.pos.copy(back);
      await this.fadeIn();
      await ui.dialog([this.me('Ho camminato dritto nella nebbia per minuti interi... e sono di nuovo qui. Le stesse case. Lo stesso lampione.'), this.me(this.phase === 'notte' ? 'Non si può uscire. Non così.' : 'A piedi non ci riuscirò mai. Mi serve un mezzo.')]);
      this.busy2 = false;
    }
  }

  // ---------------------------------------------------------------- ATTO III
  async altare() {
    const { ui, env, audio, scene, player } = this.g;
    if (this.inv.frammenti.size < 4) {
      return ui.dialog([this.me('Un cerchio di pietre ritte attorno a una lastra. Il fiume, a pochi passi, scorre al contrario.'), this.me('Non è ancora il momento. Mi servono tutti i frammenti.')]);
    }
    this.removeI('greto');
    this.phase = 'atto3';
    env.set('eclissi', 6);
    ui.clock('Quarta notte — eclissi');
    audio.chant(true);
    audio.ambience({ wind: 0.8, drone: 1, river: 1 });
    // il Gran Sacerdote e gli adepti in cerchio
    const c = this.P.greto.pos;
    const valli = makeCharacter('valli');
    valli.root.position.set(c.x, 0, c.z - 2.5);
    valli.root.lookAt(player.pos.x, 0, player.pos.z);
    scene.add(valli.root);
    const circle = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.45;
      const r = makeCharacter('cultist');
      r.root.position.set(c.x + Math.cos(a) * 5.5, 0, c.z + Math.sin(a) * 5.5);
      r.root.lookAt(c.x, 0, c.z);
      scene.add(r.root); circle.push(r);
    }
    await wait(2500);
    const pages = this.inv.pagine.size;
    const choice = await ui.dialog([
      this.say('Dottor Valli', 'Marco. Puntuale come tuo padre. Anche lui è arrivato fin qui, con le tasche piene di ossa di santo.'),
      this.say('Dottor Valli', 'Il fiume ha dato a questo paese acqua, campi, ghiaia, lavoro. Chiede poco: un nome ogni generazione. Le sette famiglie lo sapevano.'),
      this.say('Dottor Valli', 'L\'ultimo nome è il tuo. Ma posso offrirti di più: resta, ascolta il fiume, e prendi il mio posto. Io sono stanco.'),
      { name: 'Marco', text: `(Frammenti: 4/4 — Pagine del diario: ${pages}/4)`, choices: ['Ricomponi il sigillo del Beato Bertrando sull\'altare.', 'Ascolta la voce del fiume.'] },
    ]);
    audio.chant(false);
    if (choice === 0 && pages >= 4) return this.ending('sacro');
    if (choice === 0) {
      await ui.dialog([this.me('Incastro i frammenti uno nell\'altro... ma la formula, l\'ultima parte della preghiera, non la conosco. Le pagine mancanti!'), this.say('Dottor Valli', 'Il sigillo senza parole è solo un pugno di ossa, Marco.')]);
    }
    return this.ending('profano');
  }

  async ending(kind) {
    const { ui, env, audio, enemies } = this.g;
    this.phase = 'fine';
    this.g.player.frozen = true;
    const T = {
      sacro: ['Finale del Sacro — Purificazione',
        `Le quattro ossa si saldano nell'argento con un suono di campana. Il fiume si ritira dal greto come un respiro trattenuto, e il cerchio di pietre crolla nell'acqua.
Il Dottor Valli si inginocchia e non si rialza.
All'alba la nebbia si dissolve sui campi. Le campane del Duomo tacciono. Fontaniva è di nuovo collegata al mondo: ma è un paese spettrale e silenzioso, con troppe case vuote e troppe sedie libere al Bar Centrale.
Marco firma l'atto di vendita una settimana dopo. Non torna più.`],
      profano: ['Finale del Profano — Assimilazione',
        `La voce del fiume è calda, paziente. Conosce il tuo nome da prima che nascessi.
${enemies.spared > 0 ? 'Gli adepti che hai risparmiato si inginocchiano davanti a te.' : 'Gli adepti si inginocchiano davanti a te.'} Il Dottor Valli ti posa le mani sulle spalle, sollevato, e cammina nell'acqua finché non scompare.
Sei il nuovo custode dell'Ordine del Greto. Fontaniva scivola fuori dal tempo, avvolta in una nebbia che non si alzerà più. Dalle mappe, un giorno, sparirà anche il suo nome.`],
      fuggiasco: ['Finale del Fuggiasco — La nebbia segue',
        `Il motorino urla sulla provinciale. La nebbia ti graffia la faccia, ti riempie la bocca, ti sussurra di tornare indietro.
Poi, d'un tratto, i fari illuminano asfalto pulito, un cartello: CITTADELLA. Il cielo è sereno.
Ti fermi solo al semaforo, tremante. Nello specchietto retrovisore, la nebbia del Brenta sta invadendo la statale dietro di te, una casa alla volta.
Non hai finito niente. L'hai solo portata con te.`],
    };
    const [title, text] = T[kind];
    env.set(kind === 'sacro' ? 'alba' : kind === 'profano' ? 'eclissi' : 'notte', 8);
    if (kind === 'profano') audio.riverHowl();
    else audio.chime();
    await wait(2500);
    await this.fadeOut();
    this.g.input.unlock();
    document.getElementById('hud').classList.add('hidden');
    ui.openPanel(`<div style="max-width:720px;margin:6vh auto;text-align:center">
      <h3 style="font-size:28px">${title}</h3>
      <div class="note" style="text-align:left;font-size:18px;border:none">${text}</div>
      <p style="color:#888;margin-top:30px">Adepti risparmiati: ${enemies.spared} · Pagine del diario: ${this.inv.pagine.size}/4 · Frammenti: ${this.inv.frammenti.size}/4</p>
      <button onclick="location.reload()" style="font:inherit;font-size:18px;padding:10px 40px;background:transparent;color:#ddd;border:1px solid #776;cursor:pointer">Ricomincia</button>
    </div>`);
    document.getElementById('panel').style.zIndex = 10;
    this.ended = true;
  }

  // ---------------------------------------------------------------- loop
  async interact() {
    if (this.busy || this.g.ui.dialogActive) return;
    const it = this.nearest;
    if (!it) return;
    this.busy = true;
    this.g.player.frozen = true;
    try { await it.action(); } finally {
      this.busy = false;
      if (this.phase !== 'fine') this.g.player.frozen = false;
    }
  }

  async die() {
    if (this.dying) return;
    this.dying = true;
    const { ui, player, enemies, audio } = this.g;
    player.frozen = true;
    audio.scream(0.5, true);
    ui.toast('Il Brenta ti reclama...', 3000);
    await wait(1500);
    await this.fadeOut();
    this.placePlayerAt(this.checkpoint || 'casa');
    player.hp = 70; player.sanity = Math.max(player.sanity, 60); player.stamina = 100;
    for (const e of enemies.list) { if (e.state === 'chase' || e.state === 'investigate') { e.state = 'patrol'; e.node = null; e.pos.copy(e.home); } }
    await wait(600);
    await this.fadeIn();
    player.frozen = false;
    this.dying = false;
  }

  update(dt) {
    const { player, input, ui, audio, enemies } = this.g;
    // NPC
    for (const n of this.npcs) {
      const d = n.pos.distanceTo(player.pos);
      if (n.wander) this.wander(n, dt);
      else if (d < 6) {
        const want = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
        let a = want - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += a * Math.min(1, dt * 4);
        n.rig.speed = 0;
      } else n.rig.speed = 0;
      n.rig.root.rotation.y = n.yaw;
      animate(n.rig, dt);
      if (n.bark && d < 3.5 && !n.barked) { n.barked = true; ui.toast(`«${n.bark}»`, 2500); }
    }
    // auto di Marco: si guida di giorno
    const veh = this.g.vehicle;
    if (veh && veh.canUse(this.phase) && !this.interactables.some((i) => i.id === 'guida')) {
      this.addI('guida', this.g.world.car.position, 'Sali in auto', () => veh.enter(player), { r: 3.2, marker: false, live: true, cond: () => veh.canUse(this.phase) && !veh.driving });
    }
    updatePOI(this); // luoghi facoltativi (poi.js)
    if (veh?.driving) { this.nearest = null; ui.prompt(''); }
    // interazioni
    let best = null, bd = Infinity;
    for (const it of this.interactables) {
      if (it.marker) { it.marker.rotation.y += dt * 2; it.marker.position.y = 1.6 + Math.sin(performance.now() / 400) * 0.08; }
      if (it.cond && !it.cond()) continue;
      const d = it.pos.distanceTo(player.pos);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    if (veh?.driving) best = null;
    this.nearest = best;
    ui.prompt(best && !this.busy && !ui.dialogActive ? `[E] ${best.label}` : '');
    if (input.hit('KeyE') && best) this.interact();
    // trigger di posizione
    for (const t of this.triggers) {
      if (t.fired && !t.repeat) continue;
      if (player.pos.distanceTo(t.pos) < t.r) { t.fired = true; t.fn(); }
    }
    this.updateProcession(dt);
    // campane in loop durante la notte
    if (this.phase === 'notte') {
      this.bellT -= dt;
      if (this.bellT <= 0) { this.bellT = 25; audio.alarmBells(10); }
    }
    // allucinazioni a bassa sanità
    if (this.phase === 'atto2' && player.sanity < 45) {
      this.phantomT -= dt;
      if (this.phantomT <= 0) {
        this.phantomT = 12 + Math.random() * 15;
        const back = new THREE.Vector3(Math.sin(player.camYaw), 0, Math.cos(player.camYaw)).multiplyScalar(14);
        const ph = makeCharacter('cultist');
        ph.root.position.copy(player.pos).add(back);
        ph.root.lookAt(player.pos.x, 0, player.pos.z);
        this.g.scene.add(ph.root);
        audio.sting();
        setTimeout(() => this.g.scene.remove(ph.root), 1800);
      }
    }
    if (player.hp <= 0 && !this.dying) this.die();
  }

  wander(n, dt) {
    const graph = this.g.world.roadGraph;
    if (!n.node) n.node = graph.nearest(n.pos.x, n.pos.z, 100);
    if (!n.node) return;
    const dx = n.node.x - n.pos.x, dz = n.node.z - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6) {
      const opts = n.node.adj.filter((q) => q !== n.prev && Math.hypot(q.x - n.home.x, q.z - n.home.z) < 160);
      n.prev = n.node; n.node = opts.length ? opts[Math.floor(Math.random() * opts.length)] : n.prev;
      return;
    }
    const sp = 1.1;
    n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt;
    const want = Math.atan2(dx, dz);
    let a = want - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += a * Math.min(1, dt * 5);
    n.rig.speed = sp;
  }
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
