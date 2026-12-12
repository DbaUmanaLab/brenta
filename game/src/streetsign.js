// Cartelli coi nomi delle vie: pannello bianco a bandiera con bordo azzurro arrotondato, "via" piccolo e nome grande,
// riga con chi era il personaggio, scritta del comune e stemma nell'angolo; staffa d'alluminio sul palo tondo.
import * as THREE from 'three';

// personaggi e date ricordati sotto il nome (solo quelli certi: gli altri cartelli hanno il nome e basta)
const WHO = {
  'A. Canova': 'scultore 1757-1822', 'A. De Gasperi': 'statista 1881-1954', 'A. Fogazzaro': 'scrittore 1842-1911',
  'A. Manzoni': 'scrittore 1785-1873', 'Benedetto Croce': 'filosofo 1866-1952', Dante: 'poeta 1265-1321',
  'Enrico Fermi': 'fisico 1901-1954', 'F. Petrarca': 'poeta 1304-1374', 'G. Leopardi': 'poeta 1798-1837',
  'G. Verdi': 'compositore 1813-1901', 'G. Zanella': 'poeta 1820-1888', 'Galileo Galilei': 'scienziato 1564-1642',
  'Giosuè Carducci': 'poeta 1835-1907', 'Giovanni Pascoli': 'poeta 1855-1912', 'Giovanni XXIII': 'papa 1881-1963',
  'Giuseppe Mazzini': 'patriota 1805-1872', 'Guglielmo Marconi': 'fisico e inventore 1874-1937',
  Kennedy: 'presidente degli Stati Uniti 1917-1963', 'Leonardo da Vinci': 'artista e scienziato 1452-1519',
  'Padre M. Kolbe': 'sacerdote e martire 1894-1941', 'Pio X': 'papa 1835-1914', "Salvo D'Acquisto": 'carabiniere 1920-1943',
  'Tito Livio': 'storico romano', 'Umberto I': "re d'Italia 1844-1900", 'Vittorio Veneto': 'battaglia del 1918',
  'Quattro Novembre': '1918', 'Venticinque Aprile': '1945', 'Primo Maggio': 'festa dei lavoratori',
};
const KIND = /^(viale|via|vicolo|piazzetta|piazzale|piazza|stradella|quartiere)\s+(.+)$/i;

export const SIGN_W = 1.25, SIGN_H = 0.35;

/** 'Via G. Verdi' → { kind: 'via', name: 'G. Verdi', who }; null se il testo non è il nome di una via */
export function parseStreet(text) {
  const m = KIND.exec(text.trim()); if (!m) return null;
  const name = m[2].replace(/°$/, '');
  return { kind: m[1].toLowerCase(), name, who: WHO[name] || null };
}

function crest(g, x, y, s) { // scudo azzurro con una fontana d'oro e la corona
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#c99a2e'; g.fillRect(-9, -15, 18, 3.5); for (const k of [-8, -4, 0, 4, 8]) { g.beginPath(); g.arc(k, -17, 2, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(-11, -10); g.lineTo(11, -10); g.lineTo(11, 4); g.quadraticCurveTo(10, 13, 0, 18); g.quadraticCurveTo(-10, 13, -11, 4); g.closePath();
  g.fillStyle = '#1f78b8'; g.fill(); g.strokeStyle = '#8a6a20'; g.lineWidth = 1.4; g.stroke();
  g.strokeStyle = '#f0d060'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -4); g.moveTo(0, -4); g.quadraticCurveTo(-6, -7, -6, 2); g.moveTo(0, -4); g.quadraticCurveTo(6, -7, 6, 2); g.stroke();
  g.fillStyle = '#f0d060'; g.fillRect(-7, 6, 14, 3); g.restore();
}

const TEX = new Map();
/** faccia del cartello (768 × 215 px per 1,25 × 0,35 m) */
export function streetTex({ kind, name, who }) {
  const key = `${kind}|${name}`; if (TEX.has(key)) return TEX.get(key);
  const w = 768, h = 215, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), F = 'Bahnschrift, "DIN Alternate", "Arial Narrow", Arial, sans-serif';
  g.fillStyle = '#f3f4f1'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#2489bf'; g.lineWidth = 8; g.beginPath(); g.roundRect(17, 17, w - 34, h - 34, 24); g.stroke();
  // il bordo si interrompe in alto a destra per la scritta del comune e lo stemma
  g.fillStyle = '#f3f4f1'; g.font = `italic 19px Georgia, serif`;
  const town = 'Comune di Fontaniva', tw = g.measureText(town).width;
  g.fillRect(w - 84 - tw - 8, 8, tw + 84 - 6, 20); g.fillRect(w - 72, 8, 64, 74);
  g.fillStyle = '#3a3f44'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillText(town, w - 80, 20);
  crest(g, w - 44, 43, 1.65);
  // riga principale: "via" piccolo, nome grande, centrati insieme e stretti se non ci stanno
  const maxW = w - 160, mid = w / 2 - 10; let big = who ? 92 : 100, small, a, b;
  for (;; big -= 2) { small = Math.round(big * 0.6); g.font = `600 ${small}px ${F}`; a = g.measureText(kind + ' ').width + 6; g.font = `bold ${big}px ${F}`; b = g.measureText(name).width; if (a + b <= maxW || big <= 46) break; }
  const k = Math.min(1, maxW / (a + b)), base = who ? 122 : 108 + big * 0.36;
  g.save(); g.translate(mid - ((a + b) * k) / 2, base); g.scale(k, 1);
  g.fillStyle = '#17191c'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = `600 ${small}px ${F}`; g.fillText(kind, 0, 0); g.font = `bold ${big}px ${F}`; g.fillText(name, a, 0); g.restore();
  if (who) { g.font = `600 42px ${F}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#17191c'; g.fillText(who, mid, 174, maxW); }
  // un velo di sporco: colature leggere dal bordo alto
  for (let i = 0; i < 14; i++) { const x = (i * 197 + name.length * 61) % w, l = 40 + ((i * 83) % 120), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(90,86,70,.1)'); gr.addColorStop(1, 'rgba(90,86,70,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + (i % 4) * 3, l); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(key, t);
  return t;
}

const FACE = new THREE.PlaneGeometry(SIGN_W, SIGN_H);
/** pannello a bandiera: M = palo alla quota del centro, +z verso chi legge; side ±1 = da che parte sporge */
export function streetSign(scene, kit, M, side, info) {
  const cx = side * (0.085 + SIGN_W / 2), old = kit.base, mat = new THREE.MeshStandardMaterial({ map: streetTex(info), roughness: 0.45 });
  kit.base = M;
  kit.box('metal', '#b9bec2', cx - SIGN_W / 2 - 0.004, cx + SIGN_W / 2 + 0.004, -SIGN_H / 2 - 0.004, SIGN_H / 2 + 0.004, -0.012, 0.012);
  // staffa: profilo verticale che stringe il bordo del pannello, due fascette attorno al palo
  kit.box('metal', '#c6cacd', Math.min(side * 0.035, side * 0.13), Math.max(side * 0.035, side * 0.13), -SIGN_H / 2 - 0.03, SIGN_H / 2 + 0.03, -0.022, 0.022);
  for (const y of [-0.12, 0.12]) { const b = new THREE.CylinderGeometry(0.047, 0.047, 0.05, 12); b.translate(0, y, 0); kit.add('metal', b, '#aeb3b7'); }
  kit.base = old;
  for (const back of [0, 1]) { // si legge da tutti e due i lati
    const m = new THREE.Mesh(FACE, mat); m.matrixAutoUpdate = false;
    m.matrix.copy(M).multiply(new THREE.Matrix4().makeRotationY(back * Math.PI).setPosition(cx, 0, back ? -0.0145 : 0.0145));
    scene.add(m);
  }
}
