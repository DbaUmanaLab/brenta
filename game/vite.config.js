// I pacchetti Babylon sono grandi: li pre-ottimizzo tutti all'avvio, così Vite non scopre a metà caricamento
// un import nuovo (per esempio il loader glTF) e non serve una seconda ottimizzazione.
export default {
  optimizeDeps: {
    include: ['@babylonjs/core', '@babylonjs/materials', '@babylonjs/procedural-textures', '@babylonjs/loaders/glTF'],
  },
};
