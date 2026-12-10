// Campionamento Poisson-disk (Bridson): punti a distanza minima r, distribuiti in modo naturale
// (niente effetto "griglia"). Con wrap = true il motivo è tileabile (distanze toroidali).
export function poissonDisk(w, h, r, rand = Math.random, wrap = false, k = 20) {
  const cell = r / Math.SQRT2, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const pts = [], active = [];
  const put = (x, y) => { pts.push([x, y]); active.push(pts.length - 1); grid[Math.floor(y / cell) * gw + Math.floor(x / cell)] = pts.length - 1; };
  const ok = (x, y) => {
    const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      let cx = gx + i, cy = gy + j;
      if (wrap) { cx = (cx + gw) % gw; cy = (cy + gh) % gh; } else if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) continue;
      const q = grid[cy * gw + cx];
      if (q < 0) continue;
      let dx = Math.abs(pts[q][0] - x), dy = Math.abs(pts[q][1] - y);
      if (wrap) { dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); }
      if (dx * dx + dy * dy < r * r) return false;
    }
    return true;
  };
  put(rand() * w, rand() * h);
  while (active.length) {
    const ai = Math.floor(rand() * active.length), [px, py] = pts[active[ai]];
    let found = false;
    for (let t = 0; t < k; t++) {
      const a = rand() * Math.PI * 2, d = r * (1 + rand());
      let x = px + Math.cos(a) * d, y = py + Math.sin(a) * d;
      if (wrap) { x = (x + w) % w; y = (y + h) % h; } else if (x < 0 || y < 0 || x >= w || y >= h) continue;
      if (ok(x, y)) { put(x, y); found = true; break; }
    }
    if (!found) active.splice(ai, 1);
  }
  return pts;
}
