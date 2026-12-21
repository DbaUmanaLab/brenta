// Riflessi del cielo (IBL speculare): una cubemap HDR del cielo procedurale, prefiltrata per ruvidità, data ai
// materiali PBR come reflectionTexture (vedi pbr() in engine.js). Vetri, lamiere, vernici e asfalto bagnato
// riflettono il cielo vero del momento: tramonto, notte, nebbia, eclissi.
//   - la cubemap si ridisegna a mano (fuori da scene.render) ogni REFRESH secondi: solo cielo e cupola delle nuvole,
//     12 draw call a 128 px; sotto l'orizzonte la cupola stende un "terreno" scuro tinto dalla nebbia (uGround, sky.js)
//   - il prefiltro è quello di Babylon (shader hdrFiltering, importance sampling GGX che legge i mip della sorgente),
//     ma con pochi campioni e dentro una cubemap fissa: HDRFiltering.prefilter ne crea una nuova a ogni chiamata e
//     ne scambia la texture interna, mentre i materiali congelati del ponte (bridge.freezeMaterials) non ricollegano
//     le texture; così l'oggetto resta lo stesso e cambia solo il contenuto
//   - niente luce diffusa dall'ambiente (polinomio sferico nullo): quella la dà già la luce emisferica (env.js), tarata
//     preset per preset. Il polinomio esplicito evita anche la lettura dei pixel della cubemap verso la CPU
// Il sole non entra nella cubemap: il suo riflesso lo fa già la luce direzionale (specular), sarebbe doppio.
import {
  ReflectionProbe, BaseTexture, Texture, SphericalPolynomial, EffectRenderer, HDRFiltering, Vector3, Constants,
} from '@babylonjs/core';
import { E } from './engine.js';

const SIZE = 128, MIPS = Math.log2(SIZE) + 1, SAMPLES = 64, REFRESH = 0.25;
// come HDRFiltering: ruvidità per livello di mip (lodGenerationScale)
const LOD_SCALE = 0.8;
// assi delle facce della cubemap (stesso ordine e stesse basi di HDRFiltering)
const FACES = [
  [new Vector3(0, 0, -1), new Vector3(0, -1, 0), new Vector3(1, 0, 0)],
  [new Vector3(0, 0, 1), new Vector3(0, -1, 0), new Vector3(-1, 0, 0)],
  [new Vector3(1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0)],
  [new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)],
  [new Vector3(1, 0, 0), new Vector3(0, -1, 0), new Vector3(0, 0, 1)],
  [new Vector3(-1, 0, 0), new Vector3(0, -1, 0), new Vector3(0, 0, -1)],
];

export class SkyProbe {
  constructor(sky) {
    const { scene, engine } = E;
    this.sky = sky;
    // sorgente: la probe di Babylon (matrici delle sei facce), tolta dalla scena perché la disegno io quando serve
    const probe = (this.probe = new ReflectionProbe('skyProbe', SIZE, scene, true, true, true));
    scene.reflectionProbes.splice(scene.reflectionProbes.indexOf(probe), 1);
    probe.renderList.push(sky.mesh, sky.dome);
    const src = probe.cubeTexture;
    src.onBeforeRenderObservable.add(() => sky.cloudMat.setFloat('uGround', 1));
    src.onAfterUnbindObservable.add(() => sky.cloudMat.setFloat('uGround', 0));

    // destinazione: cubemap fissa con tutti i mip, un mip per ruvidità
    const type = engine.getCaps().textureHalfFloatRender ? Constants.TEXTURETYPE_HALF_FLOAT : Constants.TEXTURETYPE_FLOAT;
    this.out = engine.createRenderTargetCubeTexture(SIZE, {
      format: Constants.TEXTUREFORMAT_RGBA, type, createMipMaps: true, generateMipMaps: false,
      generateDepthBuffer: false, generateStencilBuffer: false, samplingMode: Constants.TEXTURE_TRILINEAR_SAMPLINGMODE, label: 'skyEnv',
    });
    engine.updateTextureWrappingMode(this.out.texture, Constants.TEXTURE_CLAMP_ADDRESSMODE, Constants.TEXTURE_CLAMP_ADDRESSMODE, Constants.TEXTURE_CLAMP_ADDRESSMODE);
    const tex = (this.texture = new BaseTexture(scene, this.out.texture));
    tex.name = 'skyEnv';
    tex.coordinatesMode = Texture.CUBIC_MODE;
    tex.gammaSpace = false;
    tex.invertZ = src.invertZ; // stesso orientamento della sorgente (scena destrorsa)
    tex.lodGenerationScale = LOD_SCALE;
    tex.lodGenerationOffset = 0;
    tex.sphericalPolynomial = new SphericalPolynomial();
    E.envTex = tex;

    this.renderer = new EffectRenderer(engine);
    // l'effetto lo crea HDRFiltering stesso: carica gli shader dall'interno del pacchetto di Babylon (con Vite un import
    // diretto di Shaders/hdrFiltering.* finirebbe in un'altra copia dello ShaderStore)
    this.wrapper = new HDRFiltering(engine, { quality: SAMPLES })._createEffect({ gammaSpace: false });
    this.t = REFRESH; // il primo aggiornamento ridisegna subito
    this.pending = false;
  }

  /** dopo sky.update (uniform del cielo già aggiornate), prima del rendering della scena */
  update(dt) {
    this.t += dt;
    if (this.t >= REFRESH) {
      this.t = 0;
      const { mesh, dome } = this.sky;
      // il cielo segue la camera (infiniteDistance): la probe sta nel suo centro
      mesh.computeWorldMatrix(true); dome.computeWorldMatrix(true);
      this.probe.position.copyFrom(mesh.getAbsolutePosition());
      this.probe.cubeTexture.render();
      this.pending = true;
    }
    if (this.pending) this.pending = !this._filter();
  }

  _filter() {
    const { engine } = E, fx = this.wrapper.effect, src = this.probe.cubeTexture, r = this.renderer;
    if (!fx.isReady() || !src.isReady()) return false;
    r.saveStates();
    r.setViewport();
    r.applyEffectWrapper(this.wrapper);
    fx.setFloat('hdrScale', 1);
    fx.setFloat2('vFilteringInfo', SIZE, MIPS);
    fx.setTexture('inputTexture', src);
    for (let face = 0; face < 6; face++) {
      fx.setVector3('up', FACES[face][0]);
      fx.setVector3('right', FACES[face][1]);
      fx.setVector3('front', FACES[face][2]);
      for (let lod = 0; lod < MIPS; lod++) {
        engine.bindFramebuffer(this.out, face, undefined, undefined, true, lod);
        r.applyEffectWrapper(this.wrapper);
        fx.setFloat('alphaG', lod === 0 ? 0 : Math.pow(2, lod / LOD_SCALE) / SIZE);
        r.draw();
      }
    }
    r.restoreStates();
    engine.restoreDefaultFramebuffer();
    return true;
  }
}
