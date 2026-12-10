// Precipitazioni attorno alla telecamera: pioggia a strisce (LineSegments) e cenere (Points),
// animate interamente nel vertex shader con un volume che si ripete attorno al giocatore.
import * as THREE from 'three';

const BOX = new THREE.Vector3(70, 34, 70);

const common = /* glsl */`
  uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform vec3 uVel; uniform float uAmount;
  attribute vec3 seed;
  vec3 dropPos(float lag) {
    vec3 p = seed * uBox + uVel * uTime;
    p = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam; // si avvolge attorno alla telecamera
    return p - uVel * lag; // la coda segue la testa senza riavvolgersi a parte
  }`;

export class Precipitation {
  constructor(scene) {
    this.uniforms = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: BOX.clone() }, uVel: { value: new THREE.Vector3(1.2, -16, 0.6) }, uAmount: { value: 0 }, uColor: { value: new THREE.Color('#9aa6b0') } };
    // --- pioggia: ogni goccia è un segmento (testa + coda nella direzione del moto)
    const N = 16000;
    const seeds = new Float32Array(N * 2 * 3), tail = new Float32Array(N * 2), rnd = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const s = [Math.random(), Math.random(), Math.random()], r = Math.random();
      for (let j = 0; j < 2; j++) { seeds.set(s, (i * 2 + j) * 3); tail[i * 2 + j] = j; rnd[i * 2 + j] = r; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seeds, 3));
    g.setAttribute('tail', new THREE.BufferAttribute(tail, 1));
    g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1));
    this.rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, fog: false,
      vertexShader: common + /* glsl */`
        attribute float tail; attribute float rnd; varying float vA;
        void main() {
          vec3 p = dropPos(tail * 0.03);          // la coda è la posizione di un istante prima
          vA = step(rnd, uAmount) * (1.0 - tail * 0.8);
          float d = length(p - uCam);
          vA *= smoothstep(34.0, 18.0, d) * smoothstep(2.5, 6.0, d);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; varying float vA;
        void main() { if (vA < 0.01) discard; gl_FragColor = vec4(uColor, vA * 0.35); }`,
    }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    scene.add(this.rain);

    // --- cenere (eclissi): fiocchi lenti che vorticano
    const M = 2500;
    const s2 = new Float32Array(M * 3), r2 = new Float32Array(M);
    for (let i = 0; i < M; i++) { s2.set([Math.random(), Math.random(), Math.random()], i * 3); r2[i] = Math.random(); }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3));
    g2.setAttribute('seed', new THREE.BufferAttribute(s2, 3));
    g2.setAttribute('rnd', new THREE.BufferAttribute(r2, 1));
    const U = this.uniforms;
    this.ashU = { uTime: U.uTime, uCam: U.uCam, uBox: U.uBox, uAmount: { value: 0 }, uVel: { value: new THREE.Vector3(0.4, -0.9, 0.2) }, uColor: { value: new THREE.Color('#6d625c') } };
    this.ash = new THREE.Points(g2, new THREE.ShaderMaterial({
      uniforms: this.ashU, transparent: true, depthWrite: false, fog: false,
      vertexShader: common + /* glsl */`
        attribute float rnd; varying float vA;
        void main() {
          vec3 p = dropPos(0.0);
          p.x += sin(uTime * 0.7 + rnd * 40.0) * 0.8; p.z += cos(uTime * 0.5 + rnd * 30.0) * 0.8;
          float d = length(p - uCam);
          vA = step(rnd, uAmount) * smoothstep(30.0, 12.0, d) * smoothstep(1.5, 4.0, d);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_PointSize = (0.8 + rnd * 1.4) * 40.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; varying float vA;
        void main() { vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.2, length(c)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(uColor, a * 0.8); }`,
    }));
    this.ash.frustumCulled = false;
    this.ash.visible = false;
    scene.add(this.ash);
    this.level = 0; this.ashLevel = 0;
  }

  /** rain, ash: intensità 0..1; color: colore della nebbia (per intonare le gocce) */
  update(dt, camera, rain, ash, fogColor) {
    this.uniforms.uTime.value += dt;
    this.uniforms.uCam.value.copy(camera.position);
    this.level += (rain - this.level) * Math.min(1, dt * 0.8);
    this.ashLevel += (ash - this.ashLevel) * Math.min(1, dt * 0.8);
    this.uniforms.uAmount.value = this.level;
    this.uniforms.uColor.value.copy(fogColor).lerp(new THREE.Color('#c8d0d8'), 0.55);
    this.ashU.uAmount.value = this.ashLevel;
    this.rain.visible = this.level > 0.01;
    this.ash.visible = this.ashLevel > 0.01;
  }
}
