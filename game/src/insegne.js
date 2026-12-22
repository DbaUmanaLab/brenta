// Texture disegnate dei cartelli e delle insegne (WebP in public/textures/insegne, generate da scripts/insegne.py).
// Si caricano in background: il ponte verso Babylon applica la mappa appena l'immagine è pronta.
import * as THREE from 'three';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const CACHE = new Map();
let loader = null;

export function insegna(name) {
  let t = CACHE.get(name);
  if (t) return t;
  loader ??= new THREE.TextureLoader();
  t = loader.load(`${BASE}textures/insegne/${name}.webp`);
  t.name = 'insegna:' + name;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  CACHE.set(name, t);
  return t;
}
