// 塔羅牌的共用工具和四種花色的東西（座標 0–600 × 0–936）。景畫好後由 mosaic.py 切成玻璃
import { Brush, blob, curve, land, mix, poly, rgba, rng, type Pt } from "../../components/home/rail/paint";

export { blob, curve, land, mix, poly, rgba, rng };
export type { Brush, Pt };
export const W = 600;
export const H = 936;
export const all = poly([[0, 0], [W, 0], [W, H], [0, H]]);
export const circle = (x: number, y: number, r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, 7);
  return p;
};
export const GOLD = ["#fbe6ac", "#e9bd62", "#b97b34"];

export function sky(b: Brush, stops: [number, string][]) {
  b.fill(all, b.grad([0, 0], [0, H], stops));
}
export function stars(b: Brush, n: number, bottom: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) b.fill(circle(r() * W, r() * bottom, 0.8 + r() * r() * 2.6), rgba("#fff4da", 0.35 + r() * 0.6));
}
export function glow(b: Brush, x: number, y: number, r: number, c: string, a: number) {
  b.shade(circle(x, y, r), b.rad([x, y], r, [[0, rgba(c, a)], [0.35, rgba(c, a * 0.5)], [1, rgba(c, 0)]]));
}
// 一道地形，上緣受光、往下變暗
export function ridge(b: Brush, pts: Pt[], c: string, shade: string, a = 0.8, deep = 220, rim?: string) {
  const p = land(pts, H + 5);
  const top = Math.min(...pts.map((q) => q[1]));
  b.fill(p, c);
  b.shade(p, b.grad([0, top], [0, top + deep], [[0, rgba(shade, 0)], [1, rgba(shade, a)]]));
  if (rim) {
    const l = new Path2D();
    curve(l, pts);
    b.line(l, rim, 3);
  }
  return p;
}

/* ---------- 四種花色的東西 ---------- */
export function cup(b: Brush, x: number, y: number, s: number, water = "#bfe6ea") {
  b.c.save();
  b.c.translate(x, y);
  b.c.scale(s, s);
  // y=0 是杯底
  const bowl = new Path2D("M-50 -130 C-50 -80 -34 -54 -10 -48 L10 -48 C34 -54 50 -80 50 -130 Z");
  const stem = new Path2D("M-8 -50 L8 -50 C5 -36 6 -26 12 -14 C24 -9 32 -6 34 0 L-34 0 C-32 -6 -24 -9 -12 -14 C-6 -26 -5 -36 -8 -50 Z");
  for (const p of [stem, bowl]) {
    b.fill(p, GOLD[1]);
    b.shade(p, b.grad([-50, 0], [50, 0], [[0, "rgba(120,62,30,.75)"], [0.3, "rgba(120,62,30,0)"], [0.62, "rgba(120,62,30,.1)"], [1, "rgba(110,52,34,.95)"]]));
  }
  b.fill(new Path2D("M-30 -122 C-30 -92 -22 -72 -14 -64 C-20 -84 -20 -104 -19 -122 Z"), rgba("#fff6d8", 0.75));
  b.fill(circle(0, -38, 11, 6), GOLD[0]);
  b.fill(circle(0, -130, 50, 11), GOLD[0]);
  b.fill(circle(0, -129, 43, 8), water);
  b.c.restore();
}
export function torch(b: Brush, x: number, y: number, len: number, ang: number, s = 1) {
  b.c.save();
  b.c.translate(x, y);
  b.c.rotate(ang);
  b.c.scale(s, s);
  const pole = poly([[-8, 0], [-10, -len], [10, -len], [7, 0]]);
  b.fill(pole, "#8a4a33");
  b.shade(pole, b.grad([-10, 0], [10, 0], [[0, "rgba(40,14,34,0)"], [1, "rgba(40,14,34,.95)"]]));
  for (const k of [0.3, 0.62]) b.line(poly([[-8, -len * k], [8, -len * k - 7]]), "#3d1e2e", 3);
  const head = new Path2D(`M-13 ${-len + 6} L-22 ${-len - 34} L22 ${-len - 34} L13 ${-len + 6} Z`);
  b.fill(head, GOLD[1]);
  b.shade(head, b.grad([-22, 0], [22, 0], [[0.2, "rgba(120,52,30,0)"], [1, "rgba(100,40,34,.95)"]]));
  b.c.translate(0, -len - 30);
  b.c.rotate(-ang * 0.7);
  glow(b, 0, -34, 130, "#ffb04a", 0.6);
  b.fill(new Path2D("M0 -104 C8 -76 32 -58 30 -26 C29 0 14 10 0 10 C-15 10 -30 0 -30 -24 C-30 -44 -18 -52 -14 -70 C-8 -62 -6 -58 -5 -52 C2 -66 3 -84 0 -104 Z"), "#ea6a34");
  b.fill(new Path2D("M2 -66 C6 -48 20 -38 19 -18 C18 2 9 9 0 9 C-11 9 -19 1 -19 -15 C-19 -28 -10 -36 -8 -46 C-3 -42 0 -40 0 -34 C4 -44 4 -54 2 -66 Z"), "#f8b445");
  b.fill(new Path2D("M1 -32 C4 -20 10 -14 9 -4 C8 6 4 8 0 8 C-6 8 -10 4 -9 -4 C-8 -14 0 -20 1 -32 Z"), "#fff0be");
  b.c.restore();
}
// 插進雲裡的劍：top 是劍柄頂端，len 到劍身沒入的地方
export function sword(b: Brush, x: number, top: number, len: number, w: number, ang = 0) {
  b.c.save();
  b.c.translate(x, top);
  b.c.rotate(ang);
  const g = w * 5.2;
  const L = poly([[0, g], [-w, g], [-w * 0.86, len], [0, len]]);
  const R = poly([[0, g], [w, g], [w * 0.86, len], [0, len]]);
  b.fill(L, "#f1f4f4");
  b.fill(R, "#94a5c2");
  b.shade(R, b.grad([0, g], [0, len], [[0, "rgba(46,54,104,.15)"], [1, "rgba(46,54,104,.9)"]]));
  b.shade(L, b.grad([0, len * 0.35], [0, len], [[0, "rgba(90,104,150,0)"], [1, "rgba(90,104,150,.7)"]]));
  // 握把、劍格、劍首
  const grip = poly([[-w * 0.42, w], [w * 0.42, w], [w * 0.5, g], [-w * 0.5, g]]);
  b.fill(grip, "#5d3350");
  for (let k = 0; k < 4; k++) b.line(poly([[-w * 0.44, w * (1.7 + k * 0.8)], [w * 0.44, w * (1.4 + k * 0.8)]]), "#e9bd62", w * 0.12);
  const guard = new Path2D(`M${-w * 3} ${g - w * 0.9} C${-w * 2} ${g - w * 0.3} ${-w} ${g - w * 0.5} 0 ${g - w * 0.5} C${w} ${g - w * 0.5} ${w * 2} ${g - w * 0.3} ${w * 3} ${g - w * 0.9} C${w * 3.1} ${g + w * 0.1} ${w * 1.6} ${g + w * 0.7} 0 ${g + w * 0.8} C${-w * 1.6} ${g + w * 0.7} ${-w * 3.1} ${g + w * 0.1} ${-w * 3} ${g - w * 0.9} Z`);
  const knob = circle(0, w * 0.5, w * 0.8);
  for (const q of [guard, knob]) {
    b.fill(q, GOLD[1]);
    b.shade(q, b.grad([-w * 3, 0], [w * 3, 0], [[0, "rgba(255,240,190,.7)"], [0.5, "rgba(120,60,30,0)"], [1, "rgba(120,56,34,.95)"]]));
  }
  b.fill(circle(0, w * 0.5, w * 0.34), "#b9524c");
  b.c.restore();
}
export function coin(b: Brush, x: number, y: number, r: number) {
  glow(b, x, y, r * 2, "#ffd987", 0.4);
  const p = circle(x, y, r);
  b.fill(p, GOLD[1]);
  b.shade(p, b.grad([x - r, y - r], [x + r, y + r], [[0.35, "rgba(132,66,30,0)"], [1, "rgba(120,54,30,.95)"]]));
  b.line(circle(x, y, r * 0.82), GOLD[0], r * 0.05);
  const st: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = r * (i % 2 ? 0.29 : 0.7);
    st.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  b.fill(poly(st), "#8e3b3f");
  b.fill(poly([st[0], st[1], [x, y], st[9]]), "#b9524c");
}


/* ---------- 常用的景 ---------- */
// 顏色隨 t（0–1）在好幾個顏色之間走
export function ramp(cs: string[], t: number) {
  const k = Math.min(0.9999, Math.max(0, t)) * (cs.length - 1);
  return mix(cs[Math.floor(k)], cs[Math.floor(k) + 1], k % 1);
}
export function line(b: Brush, pts: Pt[], c: string, w: number) {
  const l = new Path2D();
  curve(l, pts);
  b.line(l, c, w);
}
export function disc(b: Brush, x: number, y: number, r: number, c: string, halo = 2.6, a = 0.6) {
  glow(b, x, y, r * halo, c, a);
  b.fill(circle(x, y, r), c);
}
export function cloud(b: Brush, x: number, y: number, s: number, c: string, d: string) {
  const p = blob([[x - 118 * s, y + 16 * s], [x - 78 * s, y - 10 * s], [x - 34 * s, y - 14 * s], [x, y - 40 * s], [x + 42 * s, y - 18 * s], [x + 84 * s, y - 14 * s], [x + 124 * s, y + 16 * s], [x, y + 22 * s]]);
  b.fill(p, c);
  b.shade(p, b.grad([0, y - 30 * s], [0, y + 22 * s], [[0, rgba(d, 0)], [1, rgba(d, 0.85)]]));
}
// 會起伏的一條線：y 是高度，amp 起伏
export function wavy(y: number, amp: number, seed: number, n = 7): Pt[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => [-20 + (i * (W + 40)) / (n - 1), y + (r() - 0.5) * 2 * amp] as Pt);
}
// 尖尖的山，有雪
export function peak(b: Brush, x: number, top: number, w: number, base: number, c: string, d: string, snow?: string) {
  const L: Pt[] = [[x, top], [x - w * 0.12, top + (base - top) * 0.17], [x - w * 0.2, top + (base - top) * 0.3], [x - w * 0.36, top + (base - top) * 0.6], [x - w * 0.55, base]];
  const R: Pt[] = [[x + w * 0.55, base], [x + w * 0.34, top + (base - top) * 0.62], [x + w * 0.24, top + (base - top) * 0.36], [x + w * 0.1, top + (base - top) * 0.2]];
  b.fill(poly([...L, ...R]), c);
  const mid: Pt[] = [[x, top], [x + w * 0.05, top + (base - top) * 0.22], [x - w * 0.03, top + (base - top) * 0.45], [x + w * 0.08, top + (base - top) * 0.7], [x + w * 0.02, base]];
  b.fill(poly([...mid, ...R]), mix(c, d, 0.75));
  if (snow) {
    const y = (k: number) => top + (base - top) * k;
    b.fill(poly([[x, top], [x - w * 0.12, y(0.17)], [x - w * 0.2, y(0.3)], [x - w * 0.12, y(0.26)], [x - w * 0.08, y(0.37)], [x - w * 0.02, y(0.27)], [x + w * 0.03, y(0.34)], [x + w * 0.05, y(0.22)]]), snow);
    b.fill(poly([[x, top], [x + w * 0.05, y(0.22)], [x + w * 0.03, y(0.34)], [x + w * 0.11, y(0.3)], [x + w * 0.17, y(0.38)], [x + w * 0.2, y(0.29)], [x + w * 0.1, y(0.2)]]), mix(snow, d, 0.35));
  }
}
export function fir(b: Brush, x: number, y: number, h: number, c: string, d: string) {
  b.fill(poly([[x - h * 0.03, y], [x + h * 0.03, y], [x + h * 0.02, y - h * 0.2], [x - h * 0.02, y - h * 0.2]]), "#4b3036");
  for (let i = 0; i < 4; i++) {
    const t = y - h * (0.1 + i * 0.21);
    const w = h * (0.25 - i * 0.05);
    b.fill(poly([[x, t - h * 0.36], [x - w, t], [x, t + h * 0.03]]), c);
    b.fill(poly([[x, t - h * 0.36], [x + w, t], [x, t + h * 0.03]]), d);
  }
}
export function sea(b: Brush, y: number, stops: [string, string, string], foam = "#eef8f0", seed = 4, n = 36) {
  b.fill(poly([[0, y], [W, y], [W, H], [0, H]]), b.grad([0, y], [0, H], [[0, stops[0]], [0.45, stops[1]], [1, stops[2]]]));
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const k = r() * r();
    const yy = y + 12 + k * (H - y - 20);
    const x = r() * W;
    line(b, [[x, yy], [x + 18 + 40 * k, yy - 3 - 5 * k], [x + 44 + 100 * k, yy]], rgba(foam, 0.25 + 0.3 * r()), 2 + 3.5 * k);
  }
}
// 從水面照下來的光
export function beams(b: Brush, x: number, c: string, a: number, seed = 2, n = 6) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) / 2) * 60 + r() * 20;
    const v = u + (i - (n - 1) / 2) * 70;
    const w = 16 + r() * 26;
    b.fill(poly([[u - w * 0.5, -5], [u + w * 0.5, -5], [v + w * 1.7, H * 0.82], [v - w * 1.7, H * 0.82]]), b.grad([0, 0], [0, H * 0.8], [[0, rgba(c, a)], [1, rgba(c, 0)]]));
  }
}
export function kelp(b: Brush, x: number, y: number, h: number, c: string, d: string, seed: number) {
  const r = rng(seed);
  const sw = (t: number) => x + Math.sin(t * 5 + seed) * 16 * t;
  line(b, [0, 0.25, 0.5, 0.75, 1].map((t) => [sw(t), y - h * t] as Pt), d, 5);
  for (let t = 0.06; t < 1; t += 26 / h) {
    const s = r() < 0.5 ? -1 : 1;
    const u = sw(t);
    const v = y - h * t;
    const l = 34 + r() * 18;
    b.fill(blob([[u, v], [u + s * l * 0.5, v - 16], [u + s * l, v - 20], [u + s * l * 0.55, v - 2]]), r() < 0.5 ? c : d);
  }
}
export function coral(b: Brush, x: number, y: number, s: number, c: string, kind: number, seed = 1) {
  const r = rng(seed + Math.round(x));
  const d = mix(c, "#2a1f4e", 0.45);
  if (kind === 0) {
    const grow = (x0: number, y0: number, a: number, l: number, w: number) => {
      const x1 = x0 + Math.sin(a) * l;
      const y1 = y0 - Math.cos(a) * l;
      line(b, [[x0, y0], [x1, y1]], w > 9 * s ? d : c, w);
      if (w > 4.5 * s) for (const k of [-0.5, 0.42]) grow(x1, y1, a + k + (r() - 0.5) * 0.3, l * 0.78, w * 0.72);
      else b.fill(circle(x1, y1, w * 0.8), mix(c, "#fff4dc", 0.4));
    };
    grow(x, y, 0, 42 * s, 15 * s);
  } else if (kind === 1) {
    const p = new Path2D();
    p.ellipse(x, y, 52 * s, 44 * s, 0, Math.PI, 0);
    b.fill(p, c);
    b.shade(p, b.grad([x - 40 * s, y - 44 * s], [x + 40 * s, y], [[0.2, rgba(d, 0)], [1, rgba(d, 1)]]));
    for (let i = -2; i <= 2; i++) line(b, [[x + i * 19 * s, y - 2], [x + i * 15 * s, y - 24 * s], [x + i * 7 * s, y - 42 * s]], rgba(d, 0.7), 3.4 * s);
  } else {
    for (let i = -2; i <= 2; i++) {
      const h = (58 + r() * 40 - Math.abs(i) * 14) * s;
      const u = x + i * 17 * s;
      b.fill(blob([[u - 8 * s, y], [u - 9 * s, y - h * 0.6], [u - 7 * s, y - h], [u + 7 * s, y - h], [u + 9 * s, y - h * 0.6], [u + 8 * s, y]]), i % 2 ? c : mix(c, d, 0.35));
      b.fill(circle(u, y - h, 7 * s, 4 * s), "#2a1f4e");
    }
  }
}
export function bolt(b: Brush, x: number, y: number, h: number, seed: number, w = 5) {
  const r = rng(seed);
  const pts: Pt[] = [[x, y]];
  for (let i = 1; i <= 7; i++) pts.push([x + (r() - 0.5) * h * 0.24 + i * 4, y + (h * i) / 7]);
  const l = new Path2D();
  pts.forEach((p, i) => (i ? l.lineTo(...p) : l.moveTo(...p)));
  const m = pts[3];
  l.moveTo(...m);
  l.lineTo(m[0] + h * 0.13, m[1] + h * 0.13);
  l.lineTo(m[0] + h * 0.12, m[1] + h * 0.26);
  b.line(l, "rgba(198,196,255,.45)", w * 3.4);
  b.line(l, "#fff8dc", w);
}
// 尖塔狀的岩石／鐘乳石：up=false 往下長
export function spike(b: Brush, x: number, y: number, w: number, h: number, c: string, d: string, up = true) {
  const s = up ? -1 : 1;
  b.fill(poly([[x - w / 2, y], [x - w * 0.2, y + s * h * 0.5], [x, y + s * h], [x + w * 0.04, y]]), c);
  b.fill(poly([[x + w / 2, y], [x + w * 0.18, y + s * h * 0.5], [x, y + s * h], [x + w * 0.04, y]]), d);
}
export function shadow(b: Brush, x: number, y: number, w: number, c = "#0a0a20", a = 0.75) {
  b.shade(circle(x, y, w, w * 0.14), b.rad([x, y], w, [[0, rgba(c, a)], [0.6, rgba(c, a * 0.7)], [1, rgba(c, 0)]]));
}
