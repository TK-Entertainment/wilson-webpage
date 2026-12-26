// 畫圖工具：平塗色塊＋顆粒陰影。靜態的景先切成小塊畫好存起來，捲動時只貼圖。
export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];
type Canvas = HTMLCanvasElement;

// 網頁裡用一般畫布；背景執行緒沒有 document，用 OffscreenCanvas（用法一樣）。
const inWorker = typeof document === "undefined";
export function canvasOf(w: number, h: number): Canvas {
  if (inWorker) return new OffscreenCanvas(w, h) as unknown as Canvas;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
export const ctxOf = (c: Canvas) => c.getContext("2d", { willReadFrequently: false }) as Ctx;

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const x = hex(a);
  const y = hex(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t)).toString(16).padStart(2, "0")).join("")}`;
};
export const rgba = (c: string, a: number) => `rgba(${hex(c).join(",")},${a})`;

// 平滑曲線（Catmull-Rom）
export function curve(p: Path2D, pts: Pt[], move = true) {
  if (move) p.moveTo(...pts[0]);
  else p.lineTo(...pts[0]);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i];
    const b = pts[i];
    const c = pts[i + 1];
    const d = pts[i + 2] ?? c;
    p.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6,
      c[0], c[1],
    );
  }
}
// 上緣是曲線、下面填滿到 bottom
export function land(pts: Pt[], bottom: number) {
  const p = new Path2D();
  curve(p, pts);
  p.lineTo(pts[pts.length - 1][0], bottom);
  p.lineTo(pts[0][0], bottom);
  p.closePath();
  return p;
}
export function poly(pts: Pt[]) {
  const p = new Path2D();
  pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
  p.closePath();
  return p;
}
export function blob(pts: Pt[]) {
  const p = new Path2D();
  const n = pts.length;
  p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n];
    const b = pts[i];
    const c = pts[(i + 1) % n];
    const d = pts[(i + 2) % n];
    p.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6,
      c[0], c[1],
    );
  }
  p.closePath();
  return p;
}

let speck: HTMLCanvasElement | null = null;
let film: HTMLCanvasElement | null = null;
export function noise(kind: "speck" | "film") {
  if (kind === "speck" && speck) return speck;
  if (kind === "film" && film) return film;
  const n = 384;
  const c = canvasOf(n, n);
  const x = ctxOf(c);
  const im = x.createImageData(n, n);
  const r = rng(kind === "speck" ? 11 : 29);
  for (let i = 0; i < n * n; i++) {
    const v = r();
    if (kind === "speck") {
      im.data[i * 4 + 3] = 255 * (0.12 + 0.88 * Math.pow(v, 0.8));
    } else {
      const w = v > 0.5 ? 255 : 0;
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = w;
      im.data[i * 4 + 3] = Math.abs(v - 0.5) * 2 * 17;
    }
  }
  x.putImageData(im, 0, 0);
  if (kind === "speck") speck = c;
  else film = c;
  return c;
}

export class Brush {
  tmp: HTMLCanvasElement;
  t: Ctx;
  constructor(public c: Ctx, public w: number, public h: number, public q: number, tmp: HTMLCanvasElement) {
    this.tmp = tmp;
    if (tmp.width < w || tmp.height < h) {
      tmp.width = Math.max(tmp.width, w);
      tmp.height = Math.max(tmp.height, h);
    }
    this.t = ctxOf(tmp);
  }
  fill(p: Path2D, f: string | CanvasGradient) {
    this.c.fillStyle = f;
    this.c.fill(p);
  }
  line(p: Path2D, s: string, w: number) {
    this.c.strokeStyle = s;
    this.c.lineWidth = w;
    this.c.lineCap = "round";
    this.c.lineJoin = "round";
    this.c.stroke(p);
  }
  // 從 a 到 b 漸層
  grad(a: Pt, b: Pt, stops: [number, string][]) {
    const g = this.c.createLinearGradient(...a, ...b);
    stops.forEach(([o, c]) => g.addColorStop(clamp(o), c));
    return g;
  }
  rad(at: Pt, r: number, stops: [number, string][]) {
    const g = this.c.createRadialGradient(...at, 0, ...at, r);
    stops.forEach(([o, c]) => g.addColorStop(clamp(o), c));
    return g;
  }
  // 顆粒陰影：漸層透明度乘上雜點；within 限制在另一個形狀裡
  shade(p: Path2D, f: string | CanvasGradient, ...within: Path2D[]) {
    this.shades([p], f, null, within);
  }
  // 好幾個形狀疊在一起只撒一次顆粒；area 是大概範圍（世界座標），只處理那一塊會快很多
  shades(ps: Path2D[], f: string | CanvasGradient, area: [number, number, number, number] | null = null, within: Path2D[] = []) {
    const { t, c, w, h } = this;
    let [x0, y0, x1, y1] = [0, 0, w, h];
    if (area) {
      const m = c.getTransform();
      x0 = Math.max(0, Math.floor(area[0] * m.a + m.e) - 2);
      y0 = Math.max(0, Math.floor(area[1] * m.d + m.f) - 2);
      x1 = Math.min(w, Math.ceil(area[2] * m.a + m.e) + 2);
      y1 = Math.min(h, Math.ceil(area[3] * m.d + m.f) + 2);
      if (x1 <= x0 || y1 <= y0) return;
    }
    const W = x1 - x0;
    const H = y1 - y0;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.clearRect(x0, y0, W, H);
    t.save();
    t.beginPath();
    t.rect(x0, y0, W, H);
    t.clip();
    t.setTransform(c.getTransform());
    within.forEach((q) => t.clip(q));
    t.fillStyle = f;
    ps.forEach((p) => t.fill(p));
    t.restore();
    t.globalCompositeOperation = "destination-in";
    t.fillStyle = this.dots ??= t.createPattern(noise("speck"), "repeat")!;
    const k = Math.max(1, this.q * 1.15);
    t.save();
    // destination-in 會清掉範圍外，所以也要裁
    t.beginPath();
    t.rect(x0, y0, W, H);
    t.clip();
    t.scale(k, k);
    t.fillRect(x0 / k, y0 / k, W / k, H / k);
    t.restore();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.tmp, x0, y0, W, H, x0, y0, W, H);
    c.restore();
  }
  private dots: CanvasPattern | null = null;
  film(a = 1) {
    const { c, w, h } = this;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = a;
    const k = Math.max(1, this.q * 1.15);
    c.scale(k, k);
    c.fillStyle = c.createPattern(noise("film"), "repeat")!;
    c.fillRect(0, 0, w / k, h / k);
    c.restore();
  }
}

export type Draw = (b: Brush, box: { x: number; y: number; w: number; h: number }) => void;

// 一張固定大小的圖（火車、鯨魚…）
export function sprite(x: number, y: number, w: number, h: number, q: number, draw: Draw, film = 1) {
  const c = canvasOf(Math.ceil(w * q), Math.ceil(h * q));
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, -x * q, -y * q);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  draw(b, { x, y, w, h });
  if (film) b.film(film);
  return { c, x, y, w, h, put: (o: Ctx) => o.drawImage(c, x, y, w, h) };
}
export type Sprite = ReturnType<typeof sprite>;

// 景切成一塊一塊，每塊 N 像素見方
export const N = 512;
let tmp: Canvas | null = null;
export function bakeTile(draw: Draw, q: number, i: number, j: number) {
  const c = canvasOf(N, N);
  const g = ctxOf(c);
  const T = N / q;
  g.setTransform(q, 0, 0, q, -i * N, -j * N);
  const b = new Brush(g, N, N, q, (tmp ??= canvasOf(N, N)));
  draw(b, { x: i * T, y: j * T, w: T, h: T });
  b.film();
  return c;
}
