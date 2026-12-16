// I pacchetti Babylon sono grandi: li pre-ottimizzo tutti all'avvio, così Vite non scopre a metà caricamento
// un import nuovo (per esempio il loader glTF) e non serve una seconda ottimizzazione.
// Build statica per GitHub Pages: percorsi relativi (base './'), così il sito funziona sotto /brenta/ come su un
// dominio proprio; esce in docs/ alla radice del repository, la cartella che Pages serve dal ramo main.
export default {
  base: './',
  build: { outDir: '../docs', emptyOutDir: true, chunkSizeWarningLimit: 16000 },
  optimizeDeps: {
    include: ['@babylonjs/core', '@babylonjs/materials', '@babylonjs/procedural-textures', '@babylonjs/loaders/glTF'],
  },
};
