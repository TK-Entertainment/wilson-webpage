// 海底：光束、珊瑚礁、鯨魚、水母，魚群會躲開滑鼠。海底隧道裡偶爾有一班車過去。
import { Brush, type Pt, type Sprite, blob, canvasOf, ctxOf, curve, land, mix, poly, rgba, rng, sprite } from "@/components/home/rail/paint";
import { CAR, fish, jelly, train, whale } from "@/components/home/rail/scenes";
import { Stage } from "@/components/rail-page/stage";

type Fish = { x: number; y: number; vx: number; vy: number; k: number; s: number; p: number; g: number };
const EVERY = 17; // 幾秒一班車

export class Sea extends Stage {
  near = { x: -999, y: -999, t: -9999 };
  private back!: HTMLCanvasElement;
  private front!: HTMLCanvasElement;
  private wh!: Sprite;
  private fs!: Sprite[];
  private js!: Sprite[];
  private cars!: Sprite[];
  private fish: Fish[] = [];
  private s = 1;
  constructor(c: HTMLCanvasElement, calm: boolean) {
    super(c, calm);
    this.dimColor = "5,20,44";
    this.dimTo = 0.5;
  }
  private get tube() {
    return this.H * (this.W < 860 ? 0.9 : 0.87);
  }
  bake() {
    const { W, H, k } = this;
    this.s = Math.max(0.6, Math.min(1.1, W / 1500));
    const q = this.s * k;
    const mk = () => {
      const c = canvasOf(Math.ceil(W * k), Math.ceil(H * k));
      const g = ctxOf(c);
      g.setTransform(k, 0, 0, k, 0, 0);
      return [c, new Brush(g, c.width, c.height, k, canvasOf(1, 1))] as const;
    };
    const [c, b] = mk();
    this.back = c;
    const all = poly([[0, 0], [W, 0], [W, H], [0, H]]);
    b.fill(all, b.grad([0, 0], [0, H], [[0, "#5fb3b0"], [0.28, "#2f8a9c"], [0.62, "#1f5f86"], [1, "#173c66"]]));
    b.shade(all, b.rad([W * 0.62, -H * 0.1], H * 0.8, [[0, rgba("#e6fbe8", 0.6)], [0.5, rgba("#9fe0d0", 0.2)], [1, rgba("#9fe0d0", 0)]]));
    // 遠到近三層海底山
    const r = rng(17);
    [["#28709a", 0.66, 90], ["#1f5a86", 0.76, 70], ["#1a4a74", 0.86, 44]].forEach(([col, y, a], n) => {
      const pts = Array.from({ length: 13 }, (_, i) => [(i / 12) * (W + 80) - 40, H * (y as number) - (r() - 0.3) * (a as number) * this.s * 1.6] as Pt);
      const l = land(pts, H + 9);
      b.fill(l, col as string);
      b.shade(l, b.grad([0, H * (y as number) - 90], [0, H * (y as number) + 160], [[0, rgba("#8fd6cf", 0.35 - n * 0.06)], [0.5, rgba("#8fd6cf", 0)], [1, rgba("#0c2445", 0.7)]]));
    });
    b.film(0.8);

    // 前景：珊瑚礁和海草（擋在隧道前面）
    const [f, d] = mk();
    this.front = f;
    const S = this.s;
    const T = this.tube;
    const sand = land(Array.from({ length: 11 }, (_, i) => [(i / 10) * (W + 60) - 30, T + 30 * S + Math.sin(i * 1.7) * 9 * S] as Pt), H + 9);
    d.fill(sand, d.grad([0, T], [0, H], [[0, "#caa77c"], [0.35, "#8f7a70"], [1, "#3f4a68"]]));
    d.shade(sand, d.grad([0, T + 30], [0, H], [[0, rgba("#ffe9bd", 0.4)], [0.35, rgba("#ffe9bd", 0)], [1, rgba("#142447", 0.8)]]));
    const cor = ["#e0705c", "#e79a4e", "#c95f86", "#8d78bd", "#dfb765"];
    const fan = (x: number, y: number, s: number, col: string) => {
      // 分枝的珊瑚
      const p = new Path2D();
      const go = (x0: number, y0: number, a: number, l: number, n: number) => {
        const x1 = x0 + Math.sin(a) * l;
        const y1 = y0 - Math.cos(a) * l;
        p.moveTo(x0, y0);
        p.lineTo(x1, y1);
        if (n) for (const v of [-0.42, 0.38]) go(x1, y1, a + v + (r() - 0.5) * 0.3, l * 0.76, n - 1);
      };
      go(x, y, (r() - 0.5) * 0.3, s * 0.42, 4);
      d.line(p, mix(col, "#2a1f44", 0.42), s * 0.13);
      d.c.save();
      d.c.translate(-s * 0.025, -s * 0.02);
      d.line(p, col, s * 0.085);
      d.c.restore();
    };
    const brain = (x: number, y: number, s: number, col: string) => {
      const p = blob([[x - s, y], [x - s * 0.8, y - s * 0.62], [x, y - s * 0.95], [x + s * 0.82, y - s * 0.6], [x + s, y], [x, y + s * 0.2]]);
      d.fill(p, col);
      d.shade(p, d.grad([x - s * 0.6, y - s], [x + s * 0.6, y + s * 0.2], [[0, rgba("#fff0cf", 0.7)], [0.45, rgba("#fff0cf", 0)], [0.5, rgba("#231a40", 0)], [1, rgba("#231a40", 0.85)]]));
      const l = new Path2D();
      for (let i = 0; i < 4; i++) curve(l, [[x - s * 0.7 + i * s * 0.4, y - s * 0.12], [x - s * 0.62 + i * s * 0.4, y - s * 0.4], [x - s * 0.42 + i * s * 0.34, y - s * 0.64]]);
      d.line(l, rgba("#231a40", 0.35), 2.4 * S);
    };
    const spots = W < 860 ? [0.03, 0.14, 0.3, 0.72, 0.88, 0.98] : [0.01, 0.055, 0.1, 0.16, 0.24, 0.42, 0.63, 0.78, 0.85, 0.9, 0.95, 0.99];
    spots.forEach((v, i) => {
      const x = v * W;
      const e = Math.abs(v - 0.5) * 2; // 越靠兩邊越大
      const s = (34 + e * 62 + r() * 18) * S;
      const y = T + (44 + r() * 26) * S;
      if (i % 2) brain(x, y, s * 0.62, cor[i % 5]);
      else fan(x, y, s, cor[(i * 2 + 1) % 5]);
    });
    d.film(0.8);

    this.wh = sprite(-720, -160, 1320, 370, q * 0.62, whale);
    this.fs = ["#f0a040", "#e8704a", "#f6d9a0", "#f4b765"].map((x) => sprite(-26, -14, 50, 28, q * 1.3, fish(x), 0));
    this.js = ["#e58fb4", "#9d8ae0", "#7fd6cf"].map((x) => sprite(-130, -130, 260, 270, q * 0.8, jelly(x), 0));
    const box: [number, number, number, number] = [-CAR / 2 - 8, -170, CAR + 30, 176];
    this.cars = [sprite(...box, q * 0.42, train("head", true)), sprite(...box, q * 0.42, train("car", true))];
    if (!this.fish.length) {
      const n = W < 860 ? 34 : 74;
      this.fish = Array.from({ length: n }, (_, i) => {
        const g = i % 2;
        return { x: W * (g ? 0.7 : 0.25) + (r() - 0.5) * 260, y: H * (g ? 0.34 : 0.62) + (r() - 0.5) * 130, vx: 40, vy: 0, k: g ? i % 3 ? 0 : 3 : i % 3 ? 1 : 2, s: 0.75 + r() * 0.6, p: r() * 6.28, g };
      });
    }
  }
  paint(dt: number) {
    const { o, W, H, t, s, k } = this;
    o.drawImage(this.back, 0, 0, W, H);
    for (let i = 0; i < 7; i++) {
      const x = W * (0.16 + i * 0.15) + Math.sin(t * 0.22 + i) * 34;
      const w = (46 + (i % 3) * 46) * s;
      const g = o.createLinearGradient(0, 0, 0, H * 0.85);
      g.addColorStop(0, `rgba(222,248,228,${0.16 + 0.07 * Math.sin(t * 0.5 + i * 1.9)})`);
      g.addColorStop(1, "rgba(222,248,228,0)");
      o.fillStyle = g;
      o.beginPath();
      o.moveTo(x, 0);
      o.lineTo(x + w, 0);
      o.lineTo(x + w - H * 0.3, H * 0.85);
      o.lineTo(x - w - H * 0.36, H * 0.85);
      o.fill();
    }
    const at = (x: number, y: number, z: number, a = 0) => {
      o.setTransform(k * z, 0, 0, k * z, x * k, y * k);
      o.rotate(a);
    };
    // 鯨魚慢慢游過去，再從另一邊回來
    const span = W + 1500 * s;
    const wx = ((t * 15 * s + W * 0.52 + 700 * s) % span) - 700 * s;
    at(wx, H * 0.2 + Math.sin(t * 0.35) * 14, 0.62 * s, Math.sin(t * 0.35 + 1) * 0.025);
    this.wh.put(o);
    this.js.forEach((j, i) => {
      const e = 1 + Math.sin(t * 1.7 + i) * 0.05;
      at(W * [0.93, 0.05, 0.86][i] + Math.sin(t * 0.3 + i) * 14, H * [0.5, 0.3, 0.7][i] + Math.sin(t * 0.7 + i * 2) * 20, (0.78 - i * 0.12) * s);
      o.scale(e, 1 / e);
      j.put(o);
    });
    // 兩群魚：跟著自己的領隊繞，滑鼠靠近就散開
    const nt = performance.now() - this.near.t;
    for (const f of this.fish) {
      const ph = t * 0.16 * (f.g ? 1 : -1) + f.g * 2;
      const gx = W * 0.5 + Math.cos(ph) * W * 0.42 + Math.cos(f.p * 5) * 120 * s;
      const gy = H * (f.g ? 0.36 : 0.62) + Math.sin(ph * 1.7) * H * 0.13 + Math.sin(f.p * 7) * 52 * s;
      f.vx += (gx - f.x) * dt * 0.55;
      f.vy += (gy - f.y) * dt * 0.75;
      const dx = f.x - this.near.x;
      const dy = f.y - this.near.y;
      const d = Math.hypot(dx, dy) || 1;
      if (nt < 1600 && d < 150) {
        f.vx += (dx / d) * (150 - d) * dt * 26;
        f.vy += (dy / d) * (150 - d) * dt * 20;
      }
      const v = Math.hypot(f.vx, f.vy) || 1;
      const lim = v > 150 ? 1 - Math.min(1, dt * 3) * (1 - 150 / v) : 1;
      f.vx *= lim;
      f.vy *= lim * (1 - dt * 0.8);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      const dir = f.vx < 0 ? -1 : 1;
      const z = f.s * s * 1.15;
      o.setTransform(k * z * dir, 0, 0, k * z, f.x * k, f.y * k);
      o.rotate(Math.atan2(f.vy, Math.abs(f.vx) + 30) + Math.sin(t * 7 + f.p) * 0.07);
      this.fs[f.k].put(o);
    }
    // 海底隧道和車
    o.setTransform(k, 0, 0, k, 0, 0);
    const T = this.tube;
    const h = 92 * s;
    const y0 = T - h * 0.82;
    o.fillStyle = "rgba(14,34,64,.62)";
    o.fillRect(0, y0, W, h);
    o.fillStyle = "#0f2140";
    o.fillRect(0, T, W, h * 0.2);
    const z = 0.42 * s;
    const trip = (t + 13) % EVERY;
    const len = CAR * z;
    const hx = -len + trip * 230 * s;
    if (!this.calm && hx < W + len * 5) {
      const g = o.createLinearGradient(hx, 0, hx + 330 * s, 0);
      g.addColorStop(0, "rgba(255,232,170,.5)");
      g.addColorStop(1, "rgba(255,232,170,0)");
      o.fillStyle = g;
      o.beginPath();
      o.moveTo(hx + len * 0.5, T - 26 * s);
      o.lineTo(hx + 330 * s, y0 + 6);
      o.lineTo(hx + 330 * s, T);
      o.lineTo(hx + len * 0.5, T - 10 * s);
      o.fill();
      for (let i = 0; i < 4; i++) {
        at(hx - i * len, T, z);
        this.cars[i ? 1 : 0].put(o);
      }
      o.setTransform(k, 0, 0, k, 0, 0);
    }
    // 玻璃的反光和環
    o.fillStyle = "rgba(200,240,240,.5)";
    o.fillRect(0, y0 - 2, W, 4);
    o.fillStyle = "rgba(200,240,240,.18)";
    o.fillRect(0, y0 + h * 0.14, W, 5 * s);
    o.fillStyle = "#6d93a8";
    for (let x = 60 * s; x < W; x += 230 * s) o.fillRect(x, y0 - 5 * s, 9 * s, h + 8 * s);
    o.drawImage(this.front, 0, 0, W, H);
    o.lineWidth = 1.6;
    for (let i = 0; i < 22; i++) {
      const q = (t * 0.07 + i * 0.137) % 1;
      o.strokeStyle = `rgba(230,251,244,${0.5 * (1 - q)})`;
      o.beginPath();
      o.arc((i * 263 * s) % W + Math.sin(t + i) * 8, T - q * H * 0.75, 2.5 + (i % 4) * 1.6, 0, 7);
      o.stroke();
    }
  }
}
