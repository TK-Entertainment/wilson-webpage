// 一整片地函薄片。溫度高＝晶體變橘；剪力波往右傳，晶體上下晃。
import { G, OPTIC, grain } from "@/components/home/rail/grains";
import { Brush, canvasOf, ctxOf, mix, rgba, rng } from "@/components/home/rail/paint";

const AMP = 15; // 晃多高（畫面像素）
const LEN = 210; // 波的長度
const pulse = (d: number) => {
  // d：在波前後面多遠。先往上再往下，兩端淡掉
  const t = d / LEN;
  return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI) ** 2;
};

function bake(W: number, H: number, k: number, hot: boolean) {
  const cv = canvasOf(Math.ceil(W * k), Math.ceil(H * k));
  const g = ctxOf(cv);
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = hot ? "#2a0f1c" : "#120f24";
  g.fillRect(0, 0, W, H);
  const b = new Brush(g, cv.width, cv.height, k * 0.8, canvasOf(1, 1));
  for (let j = -1; j <= H / G + 1; j++)
    for (let i = -1; i <= W / G + 1; i++) {
      const c = grain(i + 40, j + 9);
      if (!c) continue;
      g.save();
      g.translate(-40 * G, -9 * G);
      const r = rng(i * 31 + j * 1777);
      const base = OPTIC[Math.floor(r() * OPTIC.length)];
      b.fill(c.p, hot ? mix(mix(base, "#2a1024", 0.3), "#e0602c", 0.62) : mix(base, "#17132a", 0.42));
      const a = r() * 6.28;
      const [x, y] = c.o;
      const [u, v] = [Math.cos(a) * 90, Math.sin(a) * 90];
      const xs = c.s.map((q) => q[0]);
      const ys = c.s.map((q) => q[1]);
      const lit = hot ? "#ffd48a" : mix(base, "#fff0c8", 0.45);
      const dark = hot ? "#3a0d1c" : "#0e0a1e";
      b.shades([c.p], b.grad([x - u, y - v], [x + u, y + v], [[0, rgba(lit, 0.42)], [0.5, rgba(lit, 0)], [0.55, rgba(dark, 0)], [1, rgba(dark, 0.8)]]), [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
      const l = new Path2D();
      const n = Math.floor(r() * 4);
      for (let q = 0; q < n; q++) {
        const d = (q - n / 2) * 26 + 8;
        const L = 20 + r() * 26;
        const [x0, y0] = [x - Math.sin(a) * d, y + Math.cos(a) * d];
        l.moveTo(x0 - Math.cos(a) * L, y0 - Math.sin(a) * L);
        l.lineTo(x0 + Math.cos(a) * L * 0.7, y0 + Math.sin(a) * L * 0.7);
      }
      b.line(l, rgba(dark, 0.4), 2);
      g.restore();
    }
  b.film(0.8);
  return cv;
}

export class Slab {
  heat = 0.5;
  speed = 1; // 相對波速
  dim = 0; // 往下捲時壓暗
  private o: CanvasRenderingContext2D;
  private cold!: HTMLCanvasElement;
  private hot!: HTMLCanvasElement;
  private mixd!: HTMLCanvasElement;
  private W = 0;
  private H = 0;
  private k = 1;
  private x = 0;
  private last = 0;
  private raf = 0;
  private shown = -1;
  constructor(private c: HTMLCanvasElement, private calm: boolean) {
    this.o = c.getContext("2d")!;
    this.size();
  }
  size() {
    const [W, H] = [this.c.clientWidth, this.c.clientHeight];
    if (!W || (W === this.W && Math.abs(H - this.H) < 90)) return;
    [this.W, this.H] = [W, H];
    this.k = Math.min(devicePixelRatio || 1, 1.5);
    this.c.width = Math.round(W * this.k);
    this.c.height = Math.round(H * this.k);
    this.cold = bake(W, H + AMP * 2, this.k, false);
    this.hot = bake(W, H + AMP * 2, this.k, true);
    this.mixd = canvasOf(this.cold.width, this.cold.height);
    this.shown = -1;
    this.draw();
  }
  private draw() {
    const { o, k, W, H } = this;
    if (Math.abs(this.heat - this.shown) > 0.002) {
      const m = ctxOf(this.mixd);
      m.globalAlpha = 1;
      m.drawImage(this.cold, 0, 0);
      m.globalAlpha = this.heat;
      m.drawImage(this.hot, 0, 0);
      this.shown = this.heat;
    }
    o.setTransform(1, 0, 0, 1, 0, 0);
    const pad = AMP * k;
    const h = this.c.height;
    o.drawImage(this.mixd, 0, pad, this.c.width, h, 0, 0, this.c.width, h);
    if (!this.calm) {
      const step = 1 / k;
      for (let d = 0; d < LEN; d += step) {
        const x = Math.round((this.x - d - step) * k);
        const w = Math.round((this.x - d) * k) - x;
        if (x < 0 || x >= this.c.width) continue;
        o.drawImage(this.mixd, x, pad + pulse(d) * AMP * k, w, h, x, 0, w, h);
      }
      // 波前的光
      o.setTransform(k, 0, 0, k, 0, 0);
      const g = o.createLinearGradient(this.x - LEN, 0, this.x + 6, 0);
      g.addColorStop(0, "rgba(255,208,138,0)");
      g.addColorStop(0.75, "rgba(255,208,138,.2)");
      g.addColorStop(1, "rgba(255,208,138,0)");
      o.fillStyle = g;
      o.fillRect(this.x - LEN, 0, LEN + 6, H);
    }
    if (this.dim) {
      o.setTransform(k, 0, 0, k, 0, 0);
      o.fillStyle = `rgba(14,10,30,${this.dim})`;
      o.fillRect(0, 0, W, H);
    }
  }
  private tick = (t: number) => {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    this.x += dt * 330 * this.speed;
    if (this.x > this.W + LEN + 260) this.x = -20;
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };
  start() {
    if (this.calm) return this.draw();
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  // 靜止時（減少動態）改了溫度也要重畫
  poke() {
    if (!this.raf) this.draw();
  }
}
