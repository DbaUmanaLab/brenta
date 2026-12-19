// Via Roma oltre il condominio: via Risorgimento e via Angelo Velo fino alla fornace (rilievo Street View 2025-04, ortofoto z19).
// Qui: quote del suolo (zone ribassate a sud della carreggiata in rilevato e nel cuneo fra le due vie), terreno, corsia
// laterale bassa ridisegnata in pendenza, muro di cemento sotto il ciglio; gli edifici e i lotti stanno nei moduli di gruppo:
//  - fornace.js: la fornace (ciminiere a bottiglia, forno, essiccatoio, casa) - gruppo A
//  - velo_sud.js: lato sud di via Angelo Velo e il capannone a shed giallo verso via Roma - gruppi B ed E
//  - velo_cuneo.js: il cuneo fra via Risorgimento e via Angelo Velo - gruppo C
//  - velo_nord.js: il lato nord di via Risorgimento - gruppo D
//  - velo_ovest.js: via Angelo Velo a ovest della fornace, il capannone coi murales e le case del lato sud
//  - velo_ind.js: i capannoni sui due lati fino all'incrocio con via Venticinque Aprile, piazzale e corte ribassati
//  - velo_ponte.js: dalla curva del bosco al ponte sul Brenta, via delle Zattere e le rampe, terreno ribassato e vegetazione
//  - velo_svincolo.js: lo svincolo verso la statale: il quartiere sul ripiano, l'acquedotto con la torre, la cuspide coi cartelli
//  - velo_case25.js: oltre l'incrocio, lato sud-est: villa bianca, casa gialla e magenta, ristorante-albergo col piazzale, casetta
import * as THREE from 'three';
import { addGroundHole, addGroundLayer } from './underpass.js';
import { sheet } from './casekit.js';
import { SPOLY, CPOLY, MAIN, MW, LANE, LW, veY, gy, depthS, fadeE, RISE, ys, lerp, c01 } from './velokit.js';
import { FO_IDS, FO_CUSTOM, fornaceLot } from './fornace.js';
import { VS_IDS, VS_CUSTOM, veloSudLot } from './velo_sud.js';
import { VC_IDS, VC_CUSTOM, veloCuneoLot } from './velo_cuneo.js';
import { VN_IDS, VN_CUSTOM, veloNordLot } from './velo_nord.js';
import { VO_IDS, VO_CUSTOM, veloOvestLot } from './velo_ovest.js';
import { VI_IDS, VI_CUSTOM, veloIndLot, prepareVeloInd } from './velo_ind.js';
import { VQ_IDS, VQ_CUSTOM, veloQLot } from './velo_case25.js';
import { prepareVeloPonte, veloPonteLot } from './velo_ponte.js';
import { SV_IDS, SV_CUSTOM, svincoloLot, torre } from './velo_svincolo.js';

export const VE_IDS = { ...FO_IDS, ...VS_IDS, ...VC_IDS, ...VN_IDS, ...VO_IDS, ...VI_IDS, ...VQ_IDS, ...SV_IDS };
export const VE_CUSTOM = { ...FO_CUSTOM, ...VS_CUSTOM, ...VC_CUSTOM, ...VN_CUSTOM, ...VO_CUSTOM, ...VI_CUSTOM, ...VQ_CUSTOM, ...SV_CUSTOM };

export function prepareVelo(map) {
  addGroundHole(SPOLY); addGroundHole(CPOLY); // non si toccano: le separa la carreggiata in rilevato
  addGroundLayer((x, z) => veY(x, -z));
  prepareVeloInd();                          // piazzale e corte ribassati dei capannoni verso via Venticinque Aprile
  // la corsia laterale bassa si ridisegna qui, in pendenza (il tratto a ovest del ricongiungimento resta a quota strada)
  for (const r of map.roads) if (r.name === 'Via Angelo Velo' && r.t === 'residential' && r.pts.length > 4) r.sunk = true;
  prepareVeloPonte(map);                     // dalla curva del bosco al ponte sul Brenta: curve lisciate, terreno ribassato, via delle Zattere (velo_ponte.js)
}

// quota della corsia laterale lungo il suo asse
export const laneY = (x, y) => { const p = MAIN.proj(x, y); return depthS(p.s) * fadeE(x); };

export function veloLot(o) {
  const { kit, col } = o;
  // ---------------------------------------------------------------- terreno delle zone ribassate (prato di base)
  { const E = SPOLY.slice(0, SPOLY.length - 4), top = E[0][1], bot = E[E.length - 1][1];
    const edgeX = (y) => { for (let i = 1; i < E.length; i++) if (y >= E[i][1]) { const [x0, y0] = E[i - 1], [x1, y1] = E[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return E[E.length - 1][0]; };
    const rows = ys(-300, top, 1.5).map((y) => { const a = y > bot ? Math.max(-878, edgeX(y)) : -878, b = -752; const n = 48; return Array.from({ length: n + 1 }, (_, k) => { const x = lerp(a, b, k / n); return [x, y, veY(x, y) ?? 0]; }); });
    sheet(o, rows, 'terrain', 0.01); }
  { const N = CPOLY.slice(0, CPOLY.length - 3), xT = N[0][0], top = N[0][1], bot = N[N.length - 1][1];
    const nX = (y) => { if (y >= top) return xT; for (let i = 1; i < N.length; i++) if (y >= N[i][1]) { const [x0, y0] = N[i - 1], [x1, y1] = N[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return N[N.length - 1][0]; };
    const rows = ys(bot, RISE, 1.5).map((y) => { const a = -906, b = nX(y), n = 48; return Array.from({ length: n + 1 }, (_, k) => { const x = lerp(a, b, k / n); return [x, y, veY(x, y) ?? 0]; }); });
    sheet(o, rows, 'terrain', 0.01); }
  // ---------------------------------------------------------------- corsia laterale bassa
  { const rows = []; for (let s = 0; s <= LANE.L + 0.01; s += 1.0) { const q = LANE.at(Math.min(s, LANE.L)), h = laneY(q.x, q.y); rows.push([-1, -0.5, 0, 0.5, 1].map((f) => [q.x + q.nx * LW * f, q.y + q.ny * LW * f, h])); }
    sheet(o, rows, 'asphalt', 0.088); }
  // ---------------------------------------------------------------- muro di cemento sotto il ciglio sud (s 16-44), coi pluviali
  { for (let s = 16; s < 44; s += 1.5) { const a = MAIN.at(s), b = MAIN.at(s + 1.5), off = MW + 0.3, A = [a.x + a.nx * off, a.y + a.ny * off], B = [b.x + b.nx * off, b.y + b.ny * off], h0 = depthS(s + 1.5) * fadeE(B[0]);
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]);
      kit.base = new THREE.Matrix4().makeRotationY(an).setPosition(A[0], 0, -A[1]); kit.box('matte', '#b4b0a6', 0, L + 0.02, h0 - 0.3, 0.12, -0.25, 0.05); kit.box('matte', '#a8a49a', -0.01, L + 0.03, 0.12, 0.2, -0.3, 0.1);
      if ((s | 0) % 6 === 4) kit.box('matte', '#8e8a80', L * 0.4, L * 0.4 + 0.35, h0, 0.05, 0.05, 0.06); // colature
      kit.base = new THREE.Matrix4(); }
  }
  fornaceLot(o); veloSudLot(o); veloCuneoLot(o); veloNordLot(o); veloOvestLot(o); veloIndLot(o); veloQLot(o); veloPonteLot(o); torre(o); svincoloLot(o);
}
export { gy };
