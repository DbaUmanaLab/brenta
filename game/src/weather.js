// Modalità debug del meteo (F8, oppure ?meteo nell'indirizzo): sole, nuvole, pioggia, neve, nebbia e vento
// regolabili, con l'ora del giorno e il giorno dell'anno. Il sole sta dove sarebbe davvero sopra Fontaniva
// (latitudine 45,64°): l'altezza decide i colori della luce, il meteo li smorza. Finché la modalità è attiva
// sostituisce i preset della storia (Env.override); spegnendola si torna al preset corrente con una dissolvenza.
import * as THREE from 'three';

const LAT = 45.6366 * Math.PI / 180;
const DEG = Math.PI / 180;

/** altezza e azimut (gradi, azimut da nord in senso orario) per ora solare locale e giorno dell'anno */
export function solarPos(hour, doy) {
  const decl = 23.44 * DEG * Math.sin(2 * Math.PI * (284 + doy) / 365);
  const H = (hour - 12) * 15 * DEG;
  const el = Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(H));
  const A = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(decl) * Math.cos(LAT));
  return { el: el / DEG, az: (A / DEG + 180 + 360) % 360 };
}

// luce in funzione dell'altezza del sole (gradi): notte, crepuscolo, alba/tramonto, ora dorata, pieno giorno
const KEYS = [
  { e: -18, sky: '#141a28', ground: '#030304', fog: '#10141e', sun: '#5a6890', sunI: 0.18, hemi: 0.5, lamps: 1, exposure: 0.8, moon: 0.6, skyGain: 0.5, ray: 1, turb: 2, rays: 0 },
  { e: -7, sky: '#2e3250', ground: '#0c0b0c', fog: '#262838', sun: '#7a6a8a', sunI: 0.3, hemi: 0.7, lamps: 0.9, exposure: 0.85, moon: 0.3, skyGain: 0.7, ray: 1.6, turb: 3, rays: 0 },
  { e: -1, sky: '#b08a8a', ground: '#2a2420', fog: '#7a6a68', sun: '#ff8a5a', sunI: 0.9, hemi: 1.3, lamps: 0.6, exposure: 0.95, moon: 0, skyGain: 0.85, ray: 2.4, turb: 6, rays: 0.6 },
  { e: 4, sky: '#e8b898', ground: '#3e342c', fog: '#c0a08c', sun: '#ffa870', sunI: 2.4, hemi: 1.9, lamps: 0.2, exposure: 1.0, moon: 0, skyGain: 1, ray: 2.4, turb: 6, rays: 1 },
  { e: 12, sky: '#dcd0c0', ground: '#48403a', fog: '#c0b8ac', sun: '#ffd8a8', sunI: 2.8, hemi: 2.3, lamps: 0, exposure: 1.0, moon: 0, skyGain: 1, ray: 1.6, turb: 5, rays: 0.6 },
  { e: 35, sky: '#cdd8e2', ground: '#4c4a40', fog: '#b6c0c8', sun: '#fff4e2', sunI: 3.0, hemi: 2.6, lamps: 0, exposure: 1.0, moon: 0, skyGain: 0.85, ray: 1.0, turb: 4, rays: 0.3 },
];
const NUM = ['sunI', 'hemi', 'lamps', 'exposure', 'moon', 'skyGain', 'ray', 'turb', 'rays'];
const COL = ['sky', 'ground', 'fog', 'sun'];
const keyCols = KEYS.map((k) => Object.fromEntries(COL.map((c) => [c, new THREE.Color(k[c])])));

function lightAt(e) {
  let i = 0;
  while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = THREE.MathUtils.clamp((e - a.e) / (b.e - a.e), 0, 1), k = t * t * (3 - 2 * t);
  const o = {};
  for (const n of NUM) o[n] = a[n] + (b[n] - a[n]) * k;
  for (const c of COL) o[c] = keyCols[i][c].clone().lerp(keyCols[i + 1][c], k);
  return o;
}

export const WEATHER_PRESETS = {
  Sereno: { cloud: 0.05, haze: 0.1, fog: 0, rain: 0, snow: 0, wind: 0.2 },
  Variabile: { cloud: 0.45, haze: 0.2, fog: 0, rain: 0, snow: 0, wind: 0.4 },
  Coperto: { cloud: 0.9, haze: 0.5, fog: 0.15, rain: 0, snow: 0, wind: 0.3 },
  Pioggia: { cloud: 0.95, haze: 0.6, fog: 0.25, rain: 0.6, snow: 0, wind: 0.4 },
  Temporale: { cloud: 1, haze: 0.7, fog: 0.3, rain: 1, snow: 0, wind: 0.9 },
  Neve: { cloud: 0.95, haze: 0.65, fog: 0.3, rain: 0, snow: 0.7, wind: 0.2 },
  'Nebbia leggera': { cloud: 0.6, haze: 0.6, fog: 0.35, rain: 0, snow: 0, wind: 0.1 },
  Nebbia: { cloud: 0.8, haze: 0.85, fog: 0.65, rain: 0, snow: 0, wind: 0 },
  'Nebbia fitta': { cloud: 0.9, haze: 1, fog: 1, rain: 0, snow: 0, wind: 0 },
};

/** stato dell'atmosfera nel formato dei preset di env.js (già "clonato": colori THREE e direzione) */
export function weatherState(p) {
  const { el, az } = solarPos(p.hour, p.doy);
  const L = lightAt(el);
  const cover = Math.min(1, Math.max(p.cloud, p.rain * 0.95, p.snow * 0.9));
  const ov = Math.pow(cover, 1.4);
  const grey = new THREE.Color('#aab1b5').multiplyScalar(THREE.MathUtils.clamp((el + 10) / 25, 0.12, 1));
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const toGrey = (c, k) => { const g = lum(c); return c.lerp(new THREE.Color(g, g, g), k); };
  const fogC = L.fog.clone().lerp(grey, ov * 0.8);
  if (p.rain > 0) fogC.multiplyScalar(1 - p.rain * 0.25);
  if (p.snow > 0) fogC.lerp(new THREE.Color('#d6dbe0').multiplyScalar(THREE.MathUtils.clamp((el + 10) / 25, 0.12, 1)), p.snow * 0.7);
  const skyC = toGrey(L.sky.clone(), ov * 0.7);
  const sunC = toGrey(L.sun.clone(), ov * 0.6);
  // la luce diretta: sotto l'orizzonte arriva dalla luna; non scende sotto i 7° per non stirare troppo le ombre
  const le = Math.max(el, 7) * DEG, a = az * DEG;
  const dir = el > -4 ? new THREE.Vector3(Math.cos(le) * Math.sin(a), Math.sin(le), -Math.cos(le) * Math.cos(a)) : new THREE.Vector3(-0.52, 0.45, -0.73);
  dir.normalize();
  // in cielo il sole è dove è davvero: la sua quota la porta c.elev, l'azimut c.dir (vedi sky.js)
  return {
    fogC, skyC, groundC: L.ground, sunC, dir,
    density: 0.0028 + p.fog * p.fog * 0.045 + p.rain * 0.004 + p.snow * 0.007 + ov * 0.0012,
    hemi: L.hemi * (1 - 0.12 * ov) * (1 - p.rain * 0.15),
    sunI: L.sunI * (1 - 0.82 * ov),
    lamps: Math.max(L.lamps, p.rain > 0.5 && el < 8 ? 0.5 : 0),
    exposure: L.exposure,
    moon: L.moon * (1 - ov * 0.7),
    elev: el, turb: L.turb + ov * 6, ray: L.ray, skyGain: L.skyGain * (1 - ov * 0.25),
    cloud: Math.max(p.cloud, cover * 0.9), haze: Math.max(p.haze, ov * 0.45, p.rain * 0.5, p.snow * 0.5),
    rain: p.rain, snow: p.snow, ash: 0, wind: p.wind,
    rays: L.rays * (1 - ov) * (1 - p.fog),
    sunBody: 1,
    // cielo limpido: alone di Mie stretto e cielo meno abbagliante, così il disco si stacca; con la foschia l'alone si allarga
    mieG: 0.8 + 0.18 * (1 - Math.max(ov, p.haze)), mie: 0.0008 + 0.0055 * Math.max(ov, p.haze),
  };
}

const css = `#meteo{position:fixed;top:12px;right:12px;width:270px;z-index:50;background:rgba(14,16,20,.86);color:#dfe4e8;font:12px/1.35 system-ui,sans-serif;
  border:1px solid #3a4048;border-radius:8px;padding:10px 12px;user-select:none}
#meteo h3{margin:0 0 6px;font-size:13px;color:#9fd0e2;display:flex;justify-content:space-between}
#meteo label{display:grid;grid-template-columns:78px 1fr 38px;align-items:center;gap:6px;margin:3px 0}
#meteo input[type=range]{width:100%}
#meteo .b{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
#meteo button{background:#2a3038;color:#dfe4e8;border:1px solid #48505a;border-radius:4px;padding:2px 7px;font-size:11px;cursor:pointer}
#meteo button:hover{background:#3a4450}
#meteo .info{color:#9aa3ab;font-size:11px;margin-top:6px}`;

const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const MDAY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

export class WeatherDebug {
  constructor(game) {
    this.game = game;
    this.p = { hour: 10.5, month: 10, doy: MDAY[9] + 15, speed: 0, ...WEATHER_PRESETS.Variabile };
    this.active = false;
    this.el = null;
    addEventListener('keydown', (e) => { if (e.code === 'F8') { e.preventDefault(); this.toggle(); } });
    if (new URLSearchParams(location.search).has('meteo')) this.toggle(true);
  }

  toggle(force) {
    const show = force ?? !(this.el && this.el.style.display !== 'none');
    if (!this.el) this._build();
    this.el.style.display = show ? 'block' : 'none';
    if (show) { this.game.input.unlock(); if (!this.active) this.setActive(true); }
  }

  setActive(on) {
    const env = this.game.env;
    this.active = on;
    if (on) env.override = (dt) => this._tick(dt);
    else { env.override = null; env.set(env.name || 'mattina', 1.5); }
    if (this.el) this.el.querySelector('[data-k=on]').checked = on;
  }

  _tick(dt) {
    const p = this.p;
    if (p.speed > 0) { // le ore scorrono: speed = ore di gioco per minuto reale
      p.hour = (p.hour + dt * p.speed / 60) % 24;
      this._sync('hour');
    }
    const s = weatherState(p);
    if (this.info) { const { el, az } = solarPos(p.hour, p.doy); this.info.textContent = `Sole: altezza ${el.toFixed(1)}°, azimut ${az.toFixed(0)}° · ${String(Math.floor(p.hour)).padStart(2, '0')}:${String(Math.floor((p.hour % 1) * 60)).padStart(2, '0')} ora solare`; }
    return s;
  }

  _sync(k) {
    const i = this.el?.querySelector(`[data-k=${k}]`);
    if (!i) return;
    i.value = this.p[k];
    i.parentElement.querySelector('span').textContent = this._fmt(k, this.p[k]);
  }

  _fmt(k, v) {
    if (k === 'hour') return `${String(Math.floor(v)).padStart(2, '0')}:${String(Math.floor((v % 1) * 60)).padStart(2, '0')}`;
    if (k === 'month') return MESI[v - 1];
    if (k === 'speed') return v ? `${v}h/m` : 'ferma';
    return Math.round(v * 100) + '%';
  }

  _build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const el = (this.el = document.createElement('div'));
    el.id = 'meteo';
    const row = (k, name, min, max, step) => `<label>${name}<input type=range data-k=${k} min=${min} max=${max} step=${step} value=${this.p[k]}><span>${this._fmt(k, this.p[k])}</span></label>`;
    el.innerHTML = `<h3><span>Meteo (debug)</span><span style="color:#888;font-weight:normal">F8</span></h3>
      <label style="grid-template-columns:auto 1fr"><input type=checkbox data-k=on> attivo (sostituisce la luce della storia)</label>
      ${row('hour', 'Ora', 0, 24, 0.05)}${row('month', 'Mese', 1, 12, 1)}${row('speed', 'Scorrimento', 0, 120, 1)}
      <div class=b>${Object.keys(WEATHER_PRESETS).map((n) => `<button data-p="${n}">${n}</button>`).join('')}</div>
      ${row('cloud', 'Nuvole', 0, 1, 0.01)}${row('haze', 'Foschia', 0, 1, 0.01)}${row('fog', 'Nebbia', 0, 1, 0.01)}
      ${row('rain', 'Pioggia', 0, 1, 0.01)}${row('snow', 'Neve', 0, 1, 0.01)}${row('wind', 'Vento', 0, 1, 0.01)}
      <div class=b><button data-h=6>alba</button><button data-h=9>mattina</button><button data-h=12>mezzogiorno</button><button data-h=17>pomeriggio</button><button data-h=19.5>tramonto</button><button data-h=23>notte</button></div>
      <div class=info></div>
      <div class=info>Clic sul gioco per tornare a muoverti; F8 chiude il pannello, il meteo resta finché "attivo" è spuntato.</div>`;
    document.body.appendChild(el);
    this.info = el.querySelectorAll('.info')[0];
    el.addEventListener('input', (e) => {
      const k = e.target.dataset.k;
      if (!k) return;
      if (k === 'on') { this.setActive(e.target.checked); return; }
      this.p[k] = +e.target.value;
      if (k === 'month') this.p.doy = MDAY[this.p.month - 1] + 15;
      e.target.parentElement.querySelector('span').textContent = this._fmt(k, this.p[k]);
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.p) { Object.assign(this.p, WEATHER_PRESETS[b.dataset.p]); for (const k of Object.keys(WEATHER_PRESETS.Sereno)) this._sync(k); }
      if (b.dataset.h) { this.p.hour = +b.dataset.h; this._sync('hour'); }
      if (!this.active) this.setActive(true);
    });
    // i tasti premuti sul pannello non devono muovere il giocatore né aprire mappa e inventario
    el.addEventListener('keydown', (e) => { if (e.code !== 'F8') e.stopPropagation(); });
    el.addEventListener('mousedown', (e) => e.stopPropagation());
  }
}
