// Luce nella nebbia, finta ma economica: aloni dei lampioni e fascio della torcia.
// Niente scattering volumetrico vero (una marcia nella nebbia per pixel): due mesh additive, senza scrittura di
// profondità, che si vedono di più quanto più l'aria è densa (nebbia, pioggia) e quanto meno è luminoso l'ambiente.
//   - aloni: tutti i lampioni (world.lamps) in una sola mesh, quattro vertici a lampada con il centro come attributo;
//     il vertex shader li gira verso la camera (righe della matrice di vista). Il centro è spostato un po' verso la
//     camera, così il palo e la testa del lampione non tagliano il disco; dietro un muro lo nasconde il test di profondità.
//   - fascio: un cono dalla mano del giocatore lungo la direzione della torcia, più forte vicino all'origine e sull'asse,
//     sfumato ai bordi (dove la superficie del cono si vede di taglio) e mosso da un pulviscolo.
// Entrambe ricevono la nebbia a mano (EXP2, come la scena) e restano fuori dallo specchio delle pozzanghere (puddles.js).
import * as THREE from 'three';
import { Mesh, VertexData, ShaderMaterial, Constants, Vector3, Quaternion, MeshBuilder, Matrix, Color3 } from '@babylonjs/core';
import { E } from './engine.js';

const HALO_FAR = 220; // oltre, la nebbia lontana (engine.js) copre comunque tutto

const FOG = /* glsl */`
  uniform float fogDensity;
  float fogVis(float d) { float f = fogDensity * d; return exp(-f * f); }`;

export class LampHalos {
  constructor(world) {
    const lamps = world.lamps || [];
    this.n = lamps.length;
    if (!this.n) return;
    const pos = new Float32Array(this.n * 12), uv = new Float32Array(this.n * 8), seed = new Float32Array(this.n * 4), idx = new Uint32Array(this.n * 6);
    lamps.forEach((l, i) => {
      for (let k = 0; k < 4; k++) {
        pos.set([l.bulb.x, l.bulb.y, l.bulb.z], (i * 4 + k) * 3);
        uv.set([k & 1 ? 1 : -1, k & 2 ? 1 : -1], (i * 4 + k) * 2);
        seed[i * 4 + k] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      }
      idx.set([i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2], i * 6);
    });
    const m = (this.mesh = new Mesh('lampHalos', E.scene));
    const vd = new VertexData(); vd.positions = pos; vd.uvs = uv; vd.indices = idx; vd.applyToMesh(m);
    m.setVerticesData('seed', seed, false, 1);
    m.alwaysSelectAsActiveMesh = true; // i vertici stanno tutti sul centro: il contorno non dice niente
    m.isPickable = false;
    m.layerMask = E.MAIN_LAYER;
    m.freezeWorldMatrix();
    const mat = (this.mat = new ShaderMaterial('lampHalo', E.scene, {
      vertexSource: /* glsl */`precision highp float;
        attribute vec3 position; attribute vec2 uv; attribute float seed;
        uniform mat4 view, projection; uniform vec3 camPos; uniform float size;
        varying vec2 vUV; varying float vDist, vSeed;
        void main() {
          vec3 right = vec3(view[0][0], view[1][0], view[2][0]), up = vec3(view[0][1], view[1][1], view[2][1]);
          vec3 toCam = camPos - position; float d = length(toCam);
          vec3 c = position + toCam / max(d, 1e-3) * min(0.8, d * 0.5);
          float s = size * (0.85 + 0.3 * seed);
          vUV = uv; vDist = d; vSeed = seed;
          gl_Position = projection * view * vec4(c + (right * uv.x + up * uv.y) * s, 1.0);
        }`,
      fragmentSource: /* glsl */`precision highp float;
        varying vec2 vUV; varying float vDist, vSeed;
        uniform vec3 tint; uniform float strength, far;
        ${FOG}
        void main() {
          float r2 = dot(vUV, vUV);
          if (r2 > 1.0) discard;
          // nucleo stretto + alone largo, a zero sul bordo del disco
          float a = (exp(-r2 * 18.0) * 0.6 + exp(-r2 * 4.0) * 0.4) * (1.0 - r2);
          float k = strength * fogVis(vDist) * (1.0 - smoothstep(far * 0.7, far, vDist)) * smoothstep(1.5, 5.0, vDist);
          gl_FragColor = vec4(tint * a * k, 1.0);
        }`,
    }, {
      attributes: ['position', 'uv', 'seed'],
      uniforms: ['view', 'projection', 'camPos', 'size', 'tint', 'strength', 'far', 'fogDensity'],
      needAlphaBlending: true,
    }));
    mat.alphaMode = Constants.ALPHA_ADD;
    mat.disableDepthWrite = true;
    mat.backFaceCulling = false;
    mat.setFloat('far', HALO_FAR);
    mat.setColor3('tint', new Color3(1.0, 0.78, 0.5));
    m.material = mat;
    this._cam = new Vector3();
  }

  /** level: accensione dei lampioni 0..1 (env.lampLevel); c: preset corrente dell'atmosfera */
  update(level, c, camera) {
    if (!this.n) return;
    const dense = THREE.MathUtils.clamp(c.density * 45 + c.rain * 0.6, 0, 1.5); // aria più densa: alone più forte e più largo
    const dark = THREE.MathUtils.clamp((1.6 - c.hemi) / 1.3, 0, 1);           // di giorno l'alone non si vede
    const k = level * dark * (0.35 + dense);
    this.mesh.setEnabled(k > 0.01);
    if (k <= 0.01) return;
    const mat = this.mat;
    mat.setFloat('strength', k * 1.6);
    mat.setFloat('size', 1.6 + dense * 1.6);
    mat.setFloat('fogDensity', E.scene.fogDensity);
    mat.setVector3('camPos', this._cam.copyFrom(camera.position));
  }
}

export class TorchBeam {
  constructor(torch) {
    this.torch = torch;
    const L = (this.len = 16), r = Math.tan(torch.angle) * L;
    // cono con la punta nell'origine e la base a +Y (allineato poi alla direzione della torcia)
    const m = (this.mesh = MeshBuilder.CreateCylinder('torchBeam', { height: L, diameterTop: r * 2, diameterBottom: 0.05, tessellation: 32, subdivisions: 8, cap: Mesh.NO_CAP }, E.scene));
    m.bakeTransformIntoVertices(Matrix.Translation(0, L / 2, 0));
    m.rotationQuaternion = new Quaternion();
    m.isPickable = false;
    m.layerMask = E.MAIN_LAYER;
    m.alwaysSelectAsActiveMesh = true;
    const mat = (this.mat = new ShaderMaterial('torchBeam', E.scene, {
      vertexSource: /* glsl */`precision highp float;
        attribute vec3 position; attribute vec3 normal;
        uniform mat4 world, viewProjection; uniform float len;
        varying float vT; varying vec3 vN, vW;
        void main() {
          vec4 w = world * vec4(position, 1.0);
          vT = position.y / len; vN = normalize(mat3(world) * normal); vW = w.xyz;
          gl_Position = viewProjection * w;
        }`,
      fragmentSource: /* glsl */`precision highp float;
        varying float vT; varying vec3 vN, vW;
        uniform vec3 camPos, tint; uniform float strength, time;
        ${FOG}
        void main() {
          vec3 v = normalize(camPos - vW);
          float face = abs(dot(normalize(vN), v));                 // la superficie vista di fronte: centro del fascio
          float body = pow(face, 1.6) * pow(1.0 - vT, 2.2) * smoothstep(0.0, 0.06, vT);
          // pulviscolo che sale lento
          vec3 q = vW * 1.7 + vec3(0.0, time * 0.25, time * 0.1);
          float dust = 0.75 + 0.25 * sin(q.x * 1.3 + sin(q.y * 1.7)) * sin(q.z * 1.1 + sin(q.x * 0.9 + q.y));
          float k = strength * body * dust * fogVis(length(camPos - vW));
          gl_FragColor = vec4(tint * k, 1.0);
        }`,
    }, {
      attributes: ['position', 'normal'],
      uniforms: ['world', 'viewProjection', 'len', 'camPos', 'tint', 'strength', 'time', 'fogDensity'],
      needAlphaBlending: true,
    }));
    mat.alphaMode = Constants.ALPHA_ADD;
    mat.disableDepthWrite = true;
    mat.backFaceCulling = false; // si vedono sia la parete vicina sia quella lontana del cono
    mat.setFloat('len', L);
    mat.setColor3('tint', new Color3(1.0, 0.93, 0.82));
    m.material = mat;
    this._dir = new Vector3(); this._up = new Vector3(0, 1, 0); this._cam = new Vector3();
    this.t = 0;
  }

  /** c: preset corrente dell'atmosfera */
  update(dt, c, camera) {
    const t = this.torch, on = t.intensity > 0.5;
    const dense = THREE.MathUtils.clamp(c.density * 40 + c.rain * 0.5, 0, 1.5);
    const dark = THREE.MathUtils.clamp((1.6 - c.hemi) / 1.3, 0.05, 1);
    const k = on ? (t.intensity / 38) * dark * (0.15 + dense * 0.5) : 0;
    this.mesh.setEnabled(k > 0.005);
    if (k <= 0.005) return;
    this.t += dt;
    const m = this.mesh, p = t.position, a = t.target.position;
    m.position.set(p.x, p.y, p.z);
    this._dir.set(a.x - p.x, a.y - p.y, a.z - p.z).normalize();
    Quaternion.FromUnitVectorsToRef(this._up, this._dir, m.rotationQuaternion);
    const mat = this.mat;
    mat.setFloat('strength', k * 0.5);
    mat.setFloat('time', this.t);
    mat.setFloat('fogDensity', E.scene.fogDensity);
    mat.setVector3('camPos', this._cam.copyFrom(camera.position));
  }
}
