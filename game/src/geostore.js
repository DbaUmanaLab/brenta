// Archivio delle geometrie statiche non residenti in GPU (vedi Bridge, residenza a riquadri).
// I buffer già impacchettati (posizioni int16/float, normali int8, colori uint16, uv, indici) finiscono in IndexedDB,
// cioè su disco: in RAM non resta niente dei riquadri lontani. L'archivio vale per una sola sessione e viene svuotato
// all'apertura. Se IndexedDB non c'è o fallisce (navigazione privata, quota), i dati restano in memoria: tutto
// funziona lo stesso, solo senza il risparmio.

import { prof } from './profiler.js';

const DB = 'the-river-geo', STORE = 'g';
const BATCH_BYTES = 48 << 20; // una transazione per ~48 MB: IndexedDB clona i dati alla put, così il picco resta contenuto

const req = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const done = (tx) => new Promise((ok, ko) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error); });

/** byte occupati da un record (per dividere le scritture in transazioni) */
function bytesOf(rec) {
  let n = rec.idx.byteLength;
  for (const v of rec.vbs) n += v.data.byteLength;
  return n;
}

export class GeoStore {
  constructor() {
    this.db = null;
    this.mem = new Map(); // ripiego: id → record
    this.ready = this._open();
  }

  async _open() {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      const db = await req(r);
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear(); // i dati della sessione precedente non valgono più
      await done(tx);
      this.db = db;
    } catch (e) {
      console.warn('geostore: IndexedDB non disponibile, le geometrie lontane restano in memoria', e);
    }
  }

  /**
   * scrive i record [[id, rec], ...]; la promessa si risolve con gli id salvati davvero (su disco o in memoria).
   * I dati vengono clonati subito da put(): chi chiama può lasciarli andare appena putAll ritorna.
   */
  putAll(entries) {
    if (!this.db) { for (const [id, rec] of entries) this.mem.set(id, rec); return Promise.resolve(entries.map((e) => e[0])); }
    const jobs = [];
    let i = 0;
    while (i < entries.length) {
      const part = [];
      let bytes = 0;
      while (i < entries.length && (bytes < BATCH_BYTES || !part.length)) { bytes += bytesOf(entries[i][1]); part.push(entries[i++]); }
      let tx;
      try {
        tx = this.db.transaction(STORE, 'readwrite');
        const st = tx.objectStore(STORE);
        for (const [id, rec] of part) st.put(rec, id);
      } catch (e) {
        // clonazione o apertura fallita: questi restano in memoria
        for (const [id, rec] of part) this.mem.set(id, rec);
        jobs.push(Promise.resolve(part.map((e) => e[0])));
        continue;
      }
      // a scrittura fallita i dati non esistono più da nessuna parte: quegli id non risultano salvati (restano residenti)
      jobs.push(done(tx).then(() => part.map((e) => e[0]), (e) => { console.warn('geostore: scrittura fallita', e); return []; }));
    }
    return Promise.all(jobs).then((a) => a.flat());
  }

  /** più record in una sola transazione (molto più veloce di una get per transazione); risolve con i record nello stesso ordine */
  getMany(ids) {
    if (!this.db || ids.every((id) => this.mem.has(id))) return Promise.all(ids.map((id) => this.get(id)));
    const tx = this.db.transaction(STORE, 'readonly'), st = tx.objectStore(STORE), out = new Array(ids.length);
    ids.forEach((id, i) => {
      if (this.mem.has(id)) { out[i] = this.mem.get(id); return; }
      // r.result deserializza il record sul thread principale (MB di array): è qui che si paga la lettura
      const r = st.get(id); r.onsuccess = () => { const t = performance.now(); out[i] = r.result; prof.async('streaming: lettura dal disco', performance.now() - t); };
    });
    return done(tx).then(() => out);
  }

  get(id) {
    if (this.mem.has(id)) return Promise.resolve(this.mem.get(id));
    if (!this.db) return Promise.reject(new Error('geostore: record assente ' + id));
    return req(this.db.transaction(STORE, 'readonly').objectStore(STORE).get(id));
  }
}
