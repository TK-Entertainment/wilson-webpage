// 抽牌頁的晶洞：畫法跟首頁鐵路一樣（平塗＋顆粒陰影），畫好存成圖。
// 重畫：node scripts/tarot-cave/bake.mjs（輸出到 public/img/tarot-cave/）
import { Brush, blob, canvasOf, clamp, ctxOf, mix, poly, rgba, rng, type Pt } from "../../components/home/rail/paint";

type Size = { w: number; h: number; cx: number; cy: number; rx: number; ry: number; big: number };
export const SIZES: Record<string, Size> = {
  d: { w: 1600, h: 1000, cx: 800, cy: 490, rx: 716, ry: 444, big: 1 },
  m: { w: 560, h: 1000, cx: 280, cy: 480, rx: 254, ry: 446, big: 0.66 },
};
const LIGHT = ["#cdb9dc", "#b79bd0", "#e3cfd8", "#a9a6d6"];
const MID = ["#8468a8", "#7258a0", "#9a6a9c", "#5f62a4"];
const DARK = ["#3c2f66", "#352c62", "#4a2f5e", "#2c3266"];

// 一圈不規則的邊：k 是大小
const rim = (s: Size, k: number, seed: number, rough = 0.03) => blob(rimPts(s, k, seed, rough));
function rimPts(s: Size, k: number, seed: number, rough: number) {
  const r = rng(seed);
  const a = [0, 1, 2, 3].map(() => r() * 6.28);
  const n = 48;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const wob = 1 + rough * (Math.sin(t * 2 + a[0]) + 0.7 * Math.sin(t * 3 + a[1]) + 0.5 * Math.sin(t * 5 + a[2]) + 0.3 * Math.sin(t * 9 + a[3]));
    pts.push([s.cx + Math.cos(t) * s.rx * k * wob, s.cy + Math.sin(t) * s.ry * k * wob]);
  }
  return pts;
}

// 一根水晶：六方柱看得到三個面，加上尖端的三個面。lit 0–1 是受光
function crystal(b: Brush, at: Pt, ang: number, len: number, wid: number, tone: number, lit: number, r: () => number) {
  const c = b.c;
  c.save();
  c.translate(...at);
  c.rotate(ang);
  const e = [-wid / 2, -wid * (0.2 + r() * 0.1), wid * (0.16 + r() * 0.16), wid / 2];
  const tip: Pt = [wid * (r() - 0.5) * 0.4, -len];
  const sh = len - wid * (0.75 + r() * 0.35);
  const y = [-sh + wid * 0.1, -sh - wid * 0.1, -sh + wid * 0.02, -sh + wid * 0.2];
  const L = LIGHT[tone];
  const M = MID[tone];
  const D = DARK[tone];
  const face = [mix(D, M, 0.25 + lit * 0.45), mix(M, L, lit * 0.75), mix(D, M, 0.1 + lit * 0.7)];
  const top = [mix(M, L, lit * 0.6), mix(L, "#fff6ea", lit * 0.6), mix(D, M, 0.3 + lit * 0.7)];
  const body = poly([[e[0], wid], [e[0], y[0]], tip, [e[3], y[3]], [e[3], wid]]);
  for (let i = 0; i < 3; i++) {
    b.fill(poly([[e[i], wid], [e[i], y[i]], [e[i + 1], y[i + 1]], [e[i + 1], wid]]), face[i]);
    b.fill(poly([[e[i], y[i]], tip, [e[i + 1], y[i + 1]]]), top[i]);
  }
  c.restore();
  // 根部暗、右邊暗
  const m = c.getTransform();
  c.translate(...at);
  c.rotate(ang);
  const R = len + wid;
  const t = c.getTransform();
  const box = (): [number, number, number, number] => {
    const cs = [[-wid, wid], [wid, wid], [-wid, -R], [wid, -R]].map(([x, yy]) => [t.a * x + t.c * yy + t.e, t.b * x + t.d * yy + t.f]);
    return [Math.min(...cs.map((q) => q[0])), Math.min(...cs.map((q) => q[1])), Math.max(...cs.map((q) => q[0])), Math.max(...cs.map((q) => q[1]))];
  };
  const [x0, y0, x1, y1] = box();
  const root = b.grad([0, wid], [0, -len * 0.8], [[0, "#120f2c"], [0.18, "#120f2c"], [0.5, "rgba(18,15,44,.55)"], [1, "rgba(18,15,44,0)"]]);
  shadeBox(b, body, root, x0, y0, x1, y1);
  const line = new Path2D();
  line.moveTo(e[1], y[1]);
  line.lineTo(...tip);
  line.moveTo(e[1], y[1]);
  line.lineTo(e[1], y[1] + sh * 0.55);
  b.line(line, rgba("#fff3e2", 0.1 + lit * 0.4), Math.max(0.8, wid * 0.02));
  c.setTransform(m);
  const [cs, sn] = [Math.cos(ang), Math.sin(ang)];
  return [at[0] + tip[0] * cs + len * sn, at[1] + tip[0] * sn - len * cs] as Pt;
}
// 顆粒只處理水晶附近那一塊（旋轉過，所以直接給像素範圍）
function shadeBox(b: Brush, p: Path2D, f: CanvasGradient, x0: number, y0: number, x1: number, y1: number) {
  const t = b.t;
  const X = Math.max(0, Math.floor(x0));
  const Y = Math.max(0, Math.floor(y0));
  const W = Math.min(b.w, Math.ceil(x1)) - X;
  const H = Math.min(b.h, Math.ceil(y1)) - Y;
  if (W <= 0 || H <= 0) return;
  const m = b.c.getTransform();
  t.setTransform(m);
  const part = canvasOf(W, H);
  const g = ctxOf(part);
  g.setTransform(m.a, m.b, m.c, m.d, m.e - X, m.f - Y);
  g.fillStyle = f;
  g.fill(p);
  g.globalCompositeOperation = "destination-in";
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = (dots ??= g.createPattern(speck(), "repeat")!);
  g.translate(-X, -Y);
  g.scale(b.q * 1.15, b.q * 1.15);
  g.fillRect(X / (b.q * 1.15), Y / (b.q * 1.15), W / (b.q * 1.15) + 1, H / (b.q * 1.15) + 1);
  b.c.save();
  b.c.setTransform(1, 0, 0, 1, 0, 0);
  b.c.drawImage(part, X, Y);
  b.c.restore();
}
let dots: CanvasPattern | null = null;
function speck() {
  const c = canvasOf(384, 384);
  const x = ctxOf(c);
  const im = x.createImageData(384, 384);
  const r = rng(11);
  for (let i = 0; i < 384 * 384; i++) im.data[i * 4 + 3] = 255 * (0.12 + 0.88 * Math.pow(r(), 0.8));
  x.putImageData(im, 0, 0);
  return c;
}

// 沿著橢圓長一圈，尖端朝中間
function ring(b: Brush, s: Size, k: number, n: number, len: number, wid: number, lit: number, seed: number) {
  const r = rng(seed);
  const list = Array.from({ length: n }, (_, i) => ({ i, z: r() })).sort((p, q) => p.z - q.z);
  const tips: Pt[] = [];
  for (const { i, z } of list) {
    const t = ((i + (r() - 0.5) * 0.9) / n) * Math.PI * 2;
    const x = s.cx + Math.cos(t) * s.rx * k;
    const y = s.cy + Math.sin(t) * s.ry * k;
    const ang = Math.atan2(s.cy - y, s.cx - x) + Math.PI / 2 + (r() - 0.5) * 0.75;
    const L = len * (0.6 + r() * 0.75) * s.big;
    const p = crystal(b, [x, y], ang, L, wid * (0.65 + r() * 0.6) * s.big, Math.floor(r() * r() * 4), clamp(lit * (0.65 + z * 0.45)), r);
    tips.push([+((p[0] / s.w) * 100).toFixed(1), +((p[1] / s.h) * 100).toFixed(1)]);
  }
  return tips;
}

// 洞裡：越裡面越暗，中間留給牌
export function wall(b: Brush, s: Size) {
  const all = poly([[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]]);
  b.fill(all, "#15122f");
  ring(b, s, 0.3, 34, 60, 26, 0.18, 20);
  ring(b, s, 0.46, 52, 84, 32, 0.26, 21);
  ring(b, s, 0.62, 66, 104, 38, 0.36, 22);
  ring(b, s, 0.8, 80, 126, 44, 0.44, 23);
  // 走進洞裡後會看到更外圍，一路長到畫面外
  ring(b, s, 1.0, 96, 150, 50, 0.52, 26);
  ring(b, s, 1.24, 110, 180, 58, 0.58, 27);
  ring(b, s, 1.52, 120, 210, 66, 0.6, 28);
  b.fill(all, b.rad([s.cx, s.cy], Math.max(s.rx, s.ry), [[0, "rgba(17,14,42,.95)"], [0.4, "rgba(17,14,42,.8)"], [0.85, "rgba(17,14,42,.32)"], [1, "rgba(17,14,42,.4)"]]));
}

// 洞口：玄武岩、瑪瑙、最靠近眼前的一圈水晶；中間透明
export function front(b: Brush, s: Size) {
  const all = poly([[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]]);
  tips = ring(b, s, 1.05, 84, 150, 54, 0.72, 24);
  ring(b, s, 1.03, 90, 66, 26, 0.85, 25);
  const outside = (k: number, seed: number, rough: number) => {
    const p = new Path2D();
    p.addPath(all);
    p.addPath(rim(s, k, seed, rough));
    return p;
  };
  const put = (p: Path2D, f: string) => {
    b.c.fillStyle = f;
    b.c.fill(p, "evenodd");
  };
  // 洞口在水晶上的影子
  for (let i = 0; i < 5; i++) put(outside(0.985 - i * 0.008, 7, 0.022), "rgba(18,14,40,.13)");
  // 瑪瑙從裡往外蓋，每一圈寬窄都不一樣
  const bands = ["#f3ecdc", "#7584a8", "#dfe3e4", "#8da0b8", "#efe0c2", "#b9785a", "#e9cfa0", "#d9934c", "#8e4a35", "#c97f45", "#e6c48a", "#a55a35", "#3c5553"];
  const step = [0, 16, 7, 12, 9, 20, 5, 15, 13, 6, 18, 8, 12];
  let k = 1;
  const dark = b.rad([s.cx, s.cy], Math.max(s.rx, s.ry) * 1.3, [[0.72, "rgba(26,16,40,0)"], [1, "rgba(26,16,40,.6)"]]);
  bands.forEach((f, i) => {
    k += step[i] / 1000;
    // 越外圈和內圈的形狀差越多，紋路才會時寬時窄
    const p = rimMix(s, k, 7, 31, i / bands.length);
    const o = new Path2D();
    o.addPath(all);
    o.addPath(p);
    put(o, f);
    if (i % 3 !== 1) grainOut(b, o, dark);
  });
  // 玄武岩
  const last = new Path2D();
  last.addPath(all);
  last.addPath(rimMix(s, k + 0.012, 7, 31, 1));
  put(last, "#1d2036");
  b.c.save();
  b.c.clip(last, "evenodd");
  const r = rng(5);
  for (let i = 0; i < 260; i++) {
    const p = new Path2D();
    const q = 2 + r() * r() * 15;
    p.ellipse(r() * s.w, r() * s.h, q * 1.4, q, r() * 3, 0, 7);
    b.fill(p, r() < 0.6 ? "#131528" : "#2d3150");
  }
  b.c.restore();
}
function grainOut(b: Brush, p: Path2D, f: CanvasGradient) {
  b.c.save();
  b.c.clip(p, "evenodd");
  b.shade(poly([[-9, -9], [3000, -9], [3000, 3000], [-9, 3000]]), f);
  b.c.restore();
}
// 兩種邊形狀之間取中間
function rimMix(s: Size, k: number, s1: number, s2: number, t: number) {
  const a = rimPts(s, k, s1, 0.022);
  const c = rimPts(s, k, s2, 0.034);
  return blob(a.map((p, i) => [p[0] + (c[i][0] - p[0]) * t * 0.8, p[1] + (c[i][1] - p[1]) * t * 0.8]));
}

// 水晶尖端的位置（百分比），網頁用來放閃光
let tips: Pt[] = [];
export function bake(kind: string, part: "wall" | "front", q: number) {
  const s = SIZES[kind];
  const c = canvasOf(s.w * q, s.h * q);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  (part === "wall" ? wall : front)(b, s);
  b.film(0.7);
  return c;
}
Object.assign(globalThis, { bakeCave: bake, caveTips: () => tips });
