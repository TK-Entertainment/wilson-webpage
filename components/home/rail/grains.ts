// 橄欖岩薄片的一顆晶體（沃羅諾伊格子，角磨圓）：首頁的地函和研究頁共用
import { rng, type Pt } from "./paint";

export const OPTIC = ["#2f7f9d", "#c95f86", "#e0b04a", "#4d9a76", "#7a5fae", "#d8854a", "#93a94f", "#38588f", "#b98fb0", "#e6cf86", "#59646f", "#3a3b52"];
export const G = 132;
const seed = (i: number, j: number): Pt => {
  const r = rng(i * 7919 + j * 104729 + 5);
  return [(i + 0.08 + r() * 0.84) * G, (j + 0.08 + r() * 0.84) * G];
};
export function grain(i: number, j: number) {
  const o = seed(i, j);
  let c: Pt[] = [[o[0] - 300, o[1] - 300], [o[0] + 300, o[1] - 300], [o[0] + 300, o[1] + 300], [o[0] - 300, o[1] + 300]];
  for (let v = -2; v <= 2; v++)
    for (let u = -2; u <= 2; u++) {
      if (!u && !v) continue;
      const q = seed(i + u, j + v);
      const nx = q[0] - o[0];
      const ny = q[1] - o[1];
      const m = (q[0] ** 2 + q[1] ** 2 - o[0] ** 2 - o[1] ** 2) / 2;
      const next: Pt[] = [];
      c.forEach((a, k) => {
        const z = c[(k + 1) % c.length];
        const da = a[0] * nx + a[1] * ny - m;
        const dz = z[0] * nx + z[1] * ny - m;
        if (da <= 0) next.push(a);
        if (da < 0 !== dz < 0) {
          const t = da / (da - dz);
          next.push([a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t]);
        }
      });
      c = next;
    }
  if (c.length < 3) return null;
  // 縮一點、角磨圓
  const p = new Path2D();
  const s = c.map(([x, y]): Pt => [o[0] + (x - o[0]) * 0.965, o[1] + (y - o[1]) * 0.965]);
  s.forEach((a, k) => {
    const z = s[(k + 1) % s.length];
    const w = s[(k + 2) % s.length];
    const A: Pt = [a[0] + (z[0] - a[0]) * 0.82, a[1] + (z[1] - a[1]) * 0.82];
    const B: Pt = [z[0] + (w[0] - z[0]) * 0.18, z[1] + (w[1] - z[1]) * 0.18];
    if (k) p.lineTo(...A);
    else p.moveTo(...A);
    p.quadraticCurveTo(...z, ...B);
  });
  p.closePath();
  return { o, s, p };
}
