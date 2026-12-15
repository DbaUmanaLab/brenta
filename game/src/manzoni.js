// Via Manzoni lotto per lotto (rilievo Street View 2025 e foto aerea): cancelli, passi carrai, vialetti,
// tettoie e verande delle case, alberi e arbusti dei giardini. Le recinzioni continue sono le "zone" della
// catena 'manzoni' in viachiesa.js; qui si costruisce ciò che sta nei varchi lasciati liberi e dietro le recinzioni.
// Coordinate: s = progressiva dall'innesto su via Chiesa (verso nord), sd = -1 ovest / +1 est, off = distanza dall'asse.
import * as THREE from 'three';

export function manzoniLots(o, H) {
  const { kit, col, chain, W2, scene } = o;
  const { boxPolyRot, addTree, leafTint, hedgeBox, mulberry } = H;
  const { at, local, flat, done } = H.streetHelpers(o);
  const r = mulberry(9917);
  const FO = W2 + 0.45; // linea delle recinzioni (fenceOff della catena)
  const rot = (s, sd) => { const q = chain.at(s); return Math.atan2(q.ty, q.tx) + (sd < 0 ? Math.PI : 0); };
  // terna centrata a metà di [s0, s1]: x lungo la via (verso s crescente a est, decrescente a ovest), z verso l'esterno
  const span = (s0, s1, sd, off) => { kit.base = local((s0 + s1) / 2, sd, off); return (s1 - s0) / 2; };
  const solid = (s0, s1, sd, off0, off1, h) => { // collisione di un ingombro rettangolare
    const sm = (s0 + s1) / 2, om = (off0 + off1) / 2, { x, y } = at(sm, sd, om), q = chain.at(sm);
    col.addPolygon(boxPolyRot(x, -y, (s1 - s0) / 2, Math.abs(off1 - off0) / 2, Math.atan2(q.ty, q.tx)), h);
  };
  const tree = (sp, s, sd, off, Hh, w, c, light = 0.66) => { const { x, y } = at(s, sd, off); addTree(sp, x, -y, Hh, { w, tint: leafTint(c, light) }); col.addPolygon(boxPolyRot(x, -y, 0.2, 0.2, 0), 3); };
  const maple = (s, sd, off, Hh = 3.2) => tree('magnolia', s, sd, off, Hh, 1.5, '#7a1a26', 0.42); // acero giapponese rosso
  const olive = (s, sd, off, Hh = 4) => tree('broad', s, sd, off, Hh, 1.3, '#8a9a78', 0.6);
  const post = (x, y0, y1, w = 0.32, c = '#f2f0ea') => { kit.box('plaster', c, x - w / 2, x + w / 2, y0, y1, -w / 2, w / 2); kit.box('matte', '#e2dfd8', x - w / 2 - 0.03, x + w / 2 + 0.03, y1, y1 + 0.07, -w / 2 - 0.03, w / 2 + 0.03); };

  // ---- cancelli
  // scorrevole in lamiera grigia con i raggi a ventaglio dal basso (due specchiature), pilastri bianchi
  const sunGate = (s0, s1, sd) => {
    const hw = span(s0, s1, sd, FO), h = 1.5;
    post(-hw, 0, 1.7, 0.38); post(hw, 0, 1.7, 0.38);
    kit.box('matte', '#cfcbc2', -hw, hw, 0, 0.08, -0.1, 0.1); // binario
    const x0 = -hw + 0.22, x1 = hw - 0.22, mid = (x0 + x1) / 2;
    kit.box('matte', '#8c9195', x0, x1, 0.1, 0.1 + h, -0.025, 0.025);
    for (const yy of [0.1, 0.1 + h - 0.05]) kit.box('matte', '#7a7f83', x0, x1, yy, yy + 0.05, -0.035, 0.035);
    for (const xx of [x0, mid - 0.03, x1 - 0.06]) kit.box('matte', '#7a7f83', xx, xx + 0.06, 0.1, 0.1 + h, -0.035, 0.035);
    for (const [a, b] of [[x0, mid], [mid, x1]]) { // raggi chiari incisi su entrambe le facce
      const cx = (a + b) / 2, L = Math.min((b - a) / 2, h) * 1.15;
      for (let k = 1; k < 18; k++) {
        const an = (k / 18) * Math.PI, dx = Math.cos(an), dy = Math.sin(an);
        const len = Math.min(L, dx ? Math.abs(((dx > 0 ? b : a) - cx) / dx) : L, (h - 0.06) / Math.max(dy, 0.01)) - 0.05;
        for (const zz of [-0.03, 0.03]) {
          const g = new THREE.BoxGeometry(len, 0.012, 0.006); g.translate(len / 2, 0, 0); g.rotateZ(an); g.translate(cx, 0.14, zz);
          kit.add('matte', g, '#c2c5c6');
        }
      }
    }
    solid(s0, s1, sd, FO - 0.2, FO + 0.2, 1.8);
  };
  // cancello a sbarre verticali (grigio antracite), anta unica o carraio
  const barGate = (s0, s1, sd, c = '#55595c', h = 1.45, pil = '#f2f0ea') => {
    const hw = span(s0, s1, sd, FO);
    post(-hw, 0, h + 0.2, 0.36, pil); post(hw, 0, h + 0.2, 0.36, pil);
    const x0 = -hw + 0.2, x1 = hw - 0.2;
    for (const yy of [0.12, 0.7, h - 0.05]) kit.box('metal', c, x0, x1, yy, yy + 0.05, -0.025, 0.025);
    for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.11) kit.box('metal', c, x - 0.015, x + 0.015, 0.12, h, -0.015, 0.015);
    solid(s0, s1, sd, FO - 0.2, FO + 0.2, h + 0.2);
  };
  // passo carraio aperto: soglia, fondo e i due pilastri
  const opening = (s0, s1, sd, ground, depth, pil = '#f2f0ea') => {
    flat(s0, s1, sd, W2 + 0.05, W2 + depth, ground, 0.075);
    const hw = span(s0, s1, sd, FO);
    if (pil) { post(-hw, 0, 1.6, 0.36, pil); post(hw, 0, 1.6, 0.36, pil); }
  };
  // bauletti dei contatori nel muro
  const meters = (s, sd, n = 2) => { span(s, s + 1, sd, FO); for (let i = 0; i < n; i++) { const x = -0.6 + i * 0.62; kit.box('metal', '#9a9ea0', x, x + 0.5, 0.25, 1.05, -0.24, -0.15); kit.box('dark', '#6a6e70', x + 0.23, x + 0.27, 0.6, 0.7, -0.25, -0.24); } };

  // ---- vegetazione speciale
  const niwaki = (s, sd, off, Hh = 2.2) => { // ligustro o pino potato a nuvole
    const { x, y } = at(s, sd, off), rr = mulberry(Math.round(s * 31 + sd));
    kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    kit.add('matte', new THREE.CylinderGeometry(0.06, 0.1, Hh * 0.8, 6).translate(0, Hh * 0.4, 0), '#5a4636');
    for (let i = 0; i < 5; i++) {
      const a = i * 2.3 + rr(), h = Hh * (0.35 + i * 0.14), d = i === 4 ? 0 : 0.35 + rr() * 0.3;
      const p = [Math.cos(a) * d, h, Math.sin(a) * d];
      if (d) kit.add('matte', new THREE.CylinderGeometry(0.025, 0.04, d + 0.1, 4).rotateZ(Math.PI / 2).rotateY(-a).translate(Math.cos(a) * d / 2, h - 0.05, Math.sin(a) * d / 2), '#5a4636');
      const g = new THREE.IcosahedronGeometry(0.42 - i * 0.03, 1); g.scale(1, 0.55, 1); g.translate(...p);
      kit.add('leaf', g, i % 2 ? '#3e6230' : '#476e34');
    }
    kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, 0.4, 0.4, 0), 2);
  };
  const column = (s, sd, off, Hh, R, c = '#33502c') => { // ginepro / cipresso colonnare
    const { x, y } = at(s, sd, off);
    kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    for (let k = 0; k < 7; k++) {
      const t = k / 6, g = new THREE.IcosahedronGeometry(R * (1 - t * 0.55), 1); g.scale(1, 1.6, 1); g.translate(Math.sin(k * 2.1) * 0.08, 0.5 + t * (Hh - 1.2), Math.cos(k * 1.7) * 0.08);
      kit.add('leaf', g, k % 2 ? c : '#3b5a31');
    }
    kit.base = new THREE.Matrix4(); col.addPolygon(boxPolyRot(x, -y, R * 0.8, R * 0.8, 0), Hh);
  };
  const shrub = (s, sd, off, h, c, rr = 0.6) => { const { x, y } = at(s, sd, off); addTree('bush', x, -y, h, { w: Math.max(0.8, rr * 2.2 / h), tint: leafTint(c, 0.5) }); };
  const agave = (s, sd, off) => { // agave: foglie larghe a raggiera
    const { x, y } = at(s, sd, off); kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    for (let i = 0; i < 14; i++) { const a = i * 2.4, tl = 0.6 + (i % 3) * 0.2, g = new THREE.BoxGeometry(0.1, tl, 0.025); g.translate(0, tl / 2, 0); g.rotateX(0.35 + (i % 4) * 0.15); g.rotateY(a); kit.add('leaf', g, '#7f9a8a'); }
    kit.base = new THREE.Matrix4();
  };

  // =============================================================== LATO OVEST (sd -1)
  // s 2-17: muretto e fotinia (zona); dietro, il grande carpino dell'angolo
  tree('broad', 7, -1, FO + 6.5, 9.5, 1.1, '#6a9a3e');
  // s 17-35: muro di contenimento in cemento da 1,35 m con i contatori; s 35-44 il cortile in ghiaia, aperto
  meters(31, -1, 2);
  opening(35.2, 43.4, -1, '#9d978b', 8, null);
  span(34.6, 35.2, -1, FO); kit.box('matte', '#bdb8ae', -0.3, 0.3, 0, 1.5, -0.3, 0.3);
  // s 69-74: casetta-garage rosa al filo strada (367673764) e il cancello scorrevole a raggiera della casa gialla
  sunGate(69.8, 74.4, -1);
  { // tettoia in coppi della casa gialla (367674120): portico con quattro pilastri gialli tra la casa e la recinzione
    const s0 = 75.5, s1 = 91, hw = span(s0, s1, -1, 0), o0 = 4.3, o1 = 7.4;
    kit.box('roof', '#a8604a', -hw - 0.3, hw + 0.3, 2.75, 2.85, o0 - 0.4, o1);
    kit.box('matte', '#f2e8c8', -hw - 0.3, hw + 0.3, 2.6, 2.75, o0 - 0.4, o0 - 0.25);
    for (const x of [-hw, -hw / 3, hw / 3, hw]) kit.box('plaster', '#ecd27a', x - 0.2, x + 0.2, 0, 2.62, o0 - 0.2, o0 + 0.2);
    kit.box('pavers', '#d9c9b0', -hw, hw, 0, 0.12, o0 - 0.2, o1);
    for (const x of [-hw / 2, hw / 2]) kit.box('glass', '#bfd8e2', x - 0.5, x + 0.5, 2.86, 2.9, 5.2, 6.2); // lucernari
    solid(s0, s1, -1, o0 - 0.25, o0 + 0.25, 2.8);
    agave(77, -1, FO + 0.9); agave(79.5, -1, FO + 1.1);
  }
  sunGate(84.6, 89.4, -1);
  maple(94, -1, FO + 3.2);
  // s 103-130: fotinia alta sul telo ombreggiante (zona); dietro la magnolia e gli alberi da frutto
  tree('magnolia', 108, -1, FO + 9.5, 7.5, 1.25, '#3f6a2c', 0.55);
  tree('broad', 119, -1, FO + 7, 4.2, 1.3, '#7a9a4a', 0.62);
  tree('broad', 124, -1, FO + 10, 3.8, 1.4, '#8aa85a', 0.66);
  { // casa vecchia (367675778): tettoia in lamiera ondulata verde sul piano terra verso la strada
    const s0 = 132.5, s1 = 143.5, hw = span(s0, s1, -1, 0);
    for (let x = -hw; x < hw; x += 0.16) { const g = new THREE.BoxGeometry(0.09, 0.03, 1.15); g.rotateX(-0.25); g.translate(x + 0.04, 2.3 + 0.02 * ((x * 12) % 2), 3.65); kit.add('metal', g, '#4a7a4e'); }
    kit.box('dark', '#3a3a36', -hw, hw, 2.15, 2.2, 3.08, 3.14);
    for (const x of [-hw + 0.1, 0, hw - 0.1]) kit.box('metal', '#6a6e6a', x - 0.04, x + 0.04, 0, 2.2, 3.1, 3.18);
  }
  // s 145-172: casa grigia nuova (recinzione a lamiera con la rosa dei venti, zona): ulivo, palmetta, prato
  olive(165.5, -1, FO + 7.5, 4.2);
  tree('palm', 158, -1, FO + 2.2, 2.6, 1, '#6d8a3a');
  // =============================================================== LATO EST (sd +1)
  // s 2-28: lauro alto sullo zoccolo; dietro, il grande olmo (zelkova) e la casa bianca
  tree('broad', 9, 1, FO + 6, 11, 1.25, '#7aa83e', 0.7);
  barGate(18.4, 21.6, 1, '#5e6266', 1.6, '#d8d4ca');
  // s 26-36: ringhiera bianca a punte tonde (zona); giardino: acero rosso, ulivo, vialetto in cotto, laghetto
  maple(24.5, 1, FO + 4.5, 3.4);
  olive(30.5, 1, FO + 6, 3.6);
  flat(26.6, 27.8, 1, FO + 0.2, 7.0, '#9a5844', 0.08);
  { const { x, y } = at(24.5, 1, FO + 2.4); kit.base = new THREE.Matrix4().setPosition(x, 0, -y);
    const p = new THREE.CylinderGeometry(1.0, 1.0, 0.05, 18); p.scale(1, 1, 0.6); p.translate(0, 0.09, 0); kit.add('glass', p, '#5a6a72');
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, g = new THREE.IcosahedronGeometry(0.16, 0); g.scale(1, 0.6, 1); g.translate(Math.cos(a) * 1.05, 0.1, Math.sin(a) * 0.66); kit.add('matte', g, i % 3 ? '#cfcac0' : '#a8a296'); }
    kit.base = new THREE.Matrix4(); }
  // s 36-41: viale in ghiaia della casa rosa col portico (367675053), pilastro in mattoni
  opening(36.2, 41, 1, '#a39c8e', 11, null);
  { span(41, 41.6, 1, FO); kit.box('brick', '#ffffff', -0.3, 0.3, 0, 1.55, -0.3, 0.3); kit.box('matte', '#d8d2c4', -0.34, 0.34, 1.55, 1.62, -0.34, 0.34); }
  // s 58-62: rampa in cemento verso il cortile di dietro
  opening(58.2, 62.2, 1, '#a8a49c', 14, '#ece6d6');
  olive(60.5, 1, FO + 9.5, 4.4);
  maple(63.5, 1, FO + 2.6, 2.8);
  // s 63-86: ringhiera marrone (zona) e le palme della casa gialla col balcone di legno
  for (const [s, off, h] of [[71.5, 3.2, 5.2], [75.5, 3.6, 6.4], [84, 2.6, 3.8]]) tree('palm', s, 1, FO + off, h, 1, '#5d7d35');
  shrub(68, 1, FO + 1.6, 1.8, '#8a3a2e', 0.5); shrub(80, 1, FO + 1.4, 1.2, '#527f3a', 0.55);
  // s 86-104: bungalow bianco (367671276): veranda vetrata a telai marroni verso la strada, ginepro e fotinie
  { const s0 = 90.5, s1 = 99.5, hw = span(s0, s1, 1, 0), o0 = 4.7, o1 = 6.6;
    kit.box('matte', '#e9e6de', -hw - 0.1, hw + 0.1, 0, 0.5, o0, o1);
    kit.box('glass', '#3c4650', -hw, hw, 0.5, 2.7, o0 - 0.02, o0 + 0.02);
    for (let x = -hw; x <= hw + 0.01; x += (2 * hw) / 6) kit.box('matte', '#6a4430', x - 0.05, x + 0.05, 0.5, 2.75, o0 - 0.05, o0 + 0.05);
    kit.box('matte', '#6a4430', -hw, hw, 1.55, 1.6, o0 - 0.05, o0 + 0.05);
    kit.box('matte', '#f2efe8', -hw - 0.2, hw + 0.2, 2.75, 2.95, o0 - 0.3, o1);
    kit.box('matte', '#b8763e', -hw - 0.2, hw + 0.2, 2.75, 2.95, o0 - 0.32, o0 - 0.28);
    solid(s0, s1, 1, o0, o1, 3);
  }
  column(89, 1, FO + 1.8, 6.2, 0.75);
  shrub(95, 1, FO + 1.3, 1.6, '#7a3a2e', 0.5); shrub(101.5, 1, FO + 1.4, 1.3, '#4e7336', 0.5);
  // s 104.5-108.5: passo carraio con le due corsie in cemento nel prato verso il retro
  barGate(104.6, 108.6, 1, '#5e6266', 1.35);
  for (const d of [-0.75, 0.75]) flat(106.6 + d - 0.3, 106.6 + d + 0.3, 1, FO + 0.3, FO + 16, '#aaa69c', 0.08);
  // s 112-128: bungalow sul garage (367672019), s 128-150: casa grigio-azzurra (367673795)
  maple(133, 1, FO + 3.5, 2.6);
  shrub(140, 1, FO + 4.2, 1.5, '#5f9a3e', 0.75);
  { // blocco dei garage bianco con le basculanti verde e blu, in fondo al vialetto
    const s0 = 144.8, s1 = 151.2, hw = span(s0, s1, 1, 0), o0 = 15, o1 = 21;
    kit.box('plaster', '#ece8de', -hw, hw, 0, 2.6, o0, o1);
    kit.box('matte', '#d8d4ca', -hw - 0.15, hw + 0.15, 2.6, 2.75, o0 - 0.15, o1 + 0.15);
    kit.box('slats', '#3e6a4a', -hw + 0.35, -0.25, 0, 2.2, o0 - 0.04, o0);
    kit.box('slats', '#2f5f9a', 0.25, hw - 0.35, 0, 2.2, o0 - 0.04, o0);
    solid(s0, s1, 1, o0, o1, 2.8);
  }
  // s 145-152: vialetto in autobloccanti con la striscia d'erba sintetica e la rete verde a nord
  opening(145, 152, 1, '#a19c92', 15, null);
  kit.base = local(148.5, 1, 0);
  for (let x = -3.4; x < 3.4; x += 0.6) kit.box('dark', '#a9a49a', x, x + 0.012, 0.076, 0.08, FO, 15); // fughe
  flat(151.3, 152, 1, FO + 0.2, 14.5, '#4f8a3a', 0.085);
  span(152, 152.1, 1, 0);
  for (let z = FO; z < 14.5; z += 1) { kit.box('metal', '#3f6a48', -0.01, 0.01, 0.1, 1.2, z, z + 1); if (Math.round(z) % 2 === 0) kit.box('metal', '#2e4a34', -0.03, 0.03, 0, 1.25, z - 0.03, z + 0.03); }
  // s 160-180: casa tortora (367672180): carraio grigio, piante potate a nuvola, aceri rossi
  barGate(170.2, 174.4, 1, '#6a6e72', 1.3, '#d9ccb8');
  niwaki(167, 1, FO + 2.6, 2.2); niwaki(176.5, 1, FO + 3.4, 2.6);
  maple(163.5, 1, FO + 1.8, 2.4); maple(180.3, 1, FO + 2.0, 2.2);
  shrub(165, 1, FO + 1.2, 0.9, '#527f3a', 0.4); shrub(168.6, 1, FO + 1.1, 0.8, '#5a8a3a', 0.35);
  { // tende da sole bianche sul piano terra e sui balconi della casa tortora (lato strada)
    for (const [s0, s1, y] of [[162, 167.5, 2.65], [170, 176, 5.6], [163, 166.5, 5.6]]) {
      const hw = span(s0, s1, 1, 7.6), g = new THREE.BoxGeometry(2 * hw, 0.04, 1.3); g.rotateX(-0.32); g.translate(0, y, -0.62); kit.add('matte', g, '#ece9e0');
      kit.box('matte', '#d8d4ca', -hw, hw, y - 0.16, y + 0.08, -0.05, 0.05);
    }
  }
  // s 177-181: rampa del garage interrato: corsia in cemento, rete verde e lauro verso nord
  opening(177, 181, 1, '#8e8a84', 12, null);
  span(181, 181.1, 1, 0);
  hedgeBox(kit, -0.4, 0.4, 0, 1.9, FO + 0.2, FO + 9, 'laurel', { ends: [true, true] });
  solid(180.6, 181.4, 1, FO + 0.2, FO + 9, 1.9);
  done();
}
