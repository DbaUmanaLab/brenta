// Punti di interesse: luoghi facoltativi che il giocatore può visitare quando vuole, fuori dalla trama.
// Per aggiungerne uno: una voce in POI con la posizione (map.places[key]), quando è aperto e cosa succede entrando.
import { Arcade } from './arcade.js';

const daytime = (s) => s.phase === 'd2' || (s.phase === 'd1' && !s.inv.torcia); // il primo giorno fa sera dopo la visita a casa

export const POI = [
  {
    key: 'patronato', label: 'Entra nel patronato', closedLabel: 'Patronato (chiuso)', open: daytime,
    closed: 'Chiuso. Sulla targa: «aperto di giorno».',
    enter: (s) => s.inPlace('patronato', () => patronato(s), { look: 'paesano' }),
  },
];

/** chiamata a ogni fotogramma da Story.update: rimette le interazioni che un cambio di fase ha tolto */
export function updatePOI(story) {
  if (story.phase === 'boot') return;
  for (const p of POI) {
    const id = 'poi_' + p.key, open = p.open(story);
    let it = story.interactables.find((i) => i.id === id);
    if (it && it.open !== open) { story.removeI(id); it = null; }
    if (it) continue;
    it = story.addI(id, story.door(p.key), open ? p.label : p.closedLabel, () => (p.open(story) ? p.enter(story) : story.g.ui.toast(p.closed, 3500)), { marker: open });
    it.open = open;
  }
}

// ---------------------------------------------------------------- patronato: caffè e cabinato
async function patronato(s) {
  const { ui, audio, player, input } = s.g, L = 'Volontario', F = (s.flags.patronato ??= { visits: 0, coffee: 0 });
  let text = F.visits++ ? 'Ancora tu? Accomodati, il banco è sempre aperto. Di giorno, s\'intende.' : 'Buongiorno! Scusa il disordine, ieri c\'era il pranzo degli anziani. Cosa ti faccio?';
  for (;;) {
    const c = await ui.dialog([{ name: L, text, choices: ['Un caffè, grazie.', 'Gioco al cabinato.', 'Niente, torno fuori.'] }]);
    if (c === 0) {
      audio.ambience({}); coffeeSound(audio); F.coffee++;
      player.stamina = 100; player.staminaLock = 0; player.sanity = Math.min(100, player.sanity + 25);
      await ui.dialog([s.me(F.coffee === 1 ? 'Nero, bollente, nella tazzina scheggiata. Sa di quando avevo dieci anni.' : 'Un altro caffè. Le mani tremano un po\' meno. O un po\' di più.'), { name: L, text: F.coffee === 1 ? 'Offre la parrocchia. Bevilo con calma, che qui nessuno ha fretta.' : 'Stanotte non dormi, eh. Ma chi è che dorme, in questo paese.' }]);
      ui.toast('Energie recuperate', 2500);
      text = 'Serve altro?';
    } else if (c === 1) {
      input.unlock(); audio.ambience({}); audio.click();
      const a = (s.g.arcade = new Arcade(audio));
      let r; try { r = await a.play(); } finally { s.g.arcade = null; }
      text = !r.games ? 'Hai paura che ti morda? È lì dagli anni Ottanta.' : r.record ? `${r.best} punti! Il record resta scritto sullo schermo, sai.` : `${r.best} punti. I ragazzi del catechismo fanno di meglio.`;
    } else return;
  }
}

function coffeeSound(a) { // macinino, pressione della macchina, tazzina sul banco
  if (!a.ctx) return;
  a._burst({ freq: 420, q: 1.2, dur: 1.1, vol: 0.28 });
  setTimeout(() => a._burst({ freq: 2600, q: 0.6, dur: 1.8, vol: 0.1 }), 900);
  setTimeout(() => { a._burst({ freq: 4200, q: 9, dur: 0.09, vol: 0.5 }); a._burst({ freq: 5600, q: 12, dur: 0.14, vol: 0.4 }); }, 2500);
}
