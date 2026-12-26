// 畫圖工具：平塗色塊＋顆粒陰影。靜態的景先切成小塊畫好存起來，捲動時只貼圖。
export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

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
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d")!;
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
    this.t = tmp.getContext("2d")!;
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
    const { t, c, w, h } = this;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, w, h);
    t.save();
    t.setTransform(c.getTransform());
    within.forEach((q) => t.clip(q));
    t.fillStyle = f;
    t.fill(p);
    t.restore();
    t.globalCompositeOperation = "destination-in";
    t.fillStyle = t.createPattern(noise("speck"), "repeat")!;
    const k = Math.max(1, this.q * 1.15);
    t.scale(k, k);
    t.fillRect(0, 0, w / k, h / k);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.tmp, 0, 0, w, h, 0, 0, w, h);
    c.restore();
  }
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

const shared = () => document.createElement("canvas");

// 一張固定大小的圖（火車、鯨魚…）
export function sprite(x: number, y: number, w: number, h: number, q: number, draw: Draw, film = 1) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * q);
  c.height = Math.ceil(h * q);
  const g = c.getContext("2d")!;
  g.setTransform(q, 0, 0, q, -x * q, -y * q);
  const b = new Brush(g, c.width, c.height, q, shared());
  draw(b, { x, y, w, h });
  if (film) b.film(film);
  b.tmp.width = b.tmp.height = 0;
  return { c, x, y, w, h, put: (o: Ctx) => o.drawImage(c, x, y, w, h) };
}
export type Sprite = ReturnType<typeof sprite>;

// 一整層景：切塊，用到才畫
const N = 640;
export class Layer {
  tiles = new Map<string, { c: HTMLCanvasElement; used: number }>();
  static tmp: HTMLCanvasElement | null = null;
  constructor(
    public q: number,
    public box: { x0: number; y0: number; x1: number; y1: number },
    public draw: Draw,
    public film = 1,
  ) {}
  private tile(i: number, j: number) {
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d")!;
    const T = N / this.q;
    g.setTransform(this.q, 0, 0, this.q, -i * N, -j * N);
    const b = new Brush(g, N, N, this.q, (Layer.tmp ??= shared()));
    this.draw(b, { x: i * T, y: j * T, w: T, h: T });
    if (this.film) b.film(this.film);
    return c;
  }
  private range(vx: number, vy: number, vw: number, vh: number) {
    const { x0, y0, x1, y1 } = this.box;
    const T = N / this.q;
    return [
      Math.floor(Math.max(vx, x0) / T), Math.ceil(Math.min(vx + vw, x1) / T),
      Math.floor(Math.max(vy, y0) / T), Math.ceil(Math.min(vy + vh, y1) / T),
    ];
  }
  // 畫布解析度跟塊一樣，對齊整數像素貼，就不會有接縫。ox、oy＝這一層原點在畫布上的像素
  put(o: Ctx, ox: number, oy: number, w: number, h: number, now: number) {
    const X = Math.round(ox);
    const Y = Math.round(oy);
    const q = this.q;
    const [a, b, c, d] = this.range(-X / q, -Y / q, w / q, h / q);
    o.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = c; j < d; j++)
      for (let i = a; i < b; i++) {
        const k = `${i},${j}`;
        let t = this.tiles.get(k);
        if (!t) this.tiles.set(k, (t = { c: this.tile(i, j), used: now }));
        t.used = now;
        o.drawImage(t.c, X + i * N, Y + j * N);
      }
  }
  // 預先畫一塊；都畫好了回傳 false
  warm(vx: number, vy: number, vw: number, vh: number, now: number) {
    const [a, b, c, d] = this.range(vx, vy, vw, vh);
    for (let j = c; j < d; j++)
      for (let i = a; i < b; i++) {
        const k = `${i},${j}`;
        const t = this.tiles.get(k);
        if (t) t.used = now;
        else {
          this.tiles.set(k, { c: this.tile(i, j), used: now });
          return true;
        }
      }
    return false;
  }
  sweep(now: number, age: number) {
    this.tiles.forEach((t, k) => {
      if (now - t.used > age) {
        t.c.width = t.c.height = 0;
        this.tiles.delete(k);
      }
    });
  }
}
