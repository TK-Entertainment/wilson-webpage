// 年度回顧的貨車：一節車廂是一個月，貨＝那個月放上網站的東西。車頭朝左，1 月接在車頭後面。
import { diesel, frame, wheels } from "@/components/docs-index/trains";
import { type Brush, type Ctx, type Pt, type Sprite, Brush as B, blob, canvasOf, ctxOf, land, mix, poly, rgba, rng, sprite } from "@/components/home/rail/paint";
import { Stage } from "@/components/rail-page/stage";

export type Load = { m: number; 筆記: number; 碎念: number; 打卡: number; 影像: number };
export const GOODS = [
  { k: "筆記", as: "咖啡豆", u: "袋", c: "#c9a06a", d: "#5b3418" },
  { k: "碎念", as: "茶箱", u: "箱", c: "#4f8a6b", d: "#173a2c" },
  { k: "打卡", as: "果汁", u: "箱", c: "#ef8f3a", d: "#8a3210" },
  { k: "影像", as: "相簿", u: "箱", c: "#8b78b4", d: "#33254f" },
] as const;

const box = (x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const form = (b: Brush, p: Path2D, y: number, h: number, d: string) => {
  b.shade(p, b.grad([0, y], [0, y + h * 0.5], [[0, rgba("#fff6dc", 0.6)], [1, rgba("#fff6dc", 0)]]));
  b.shade(p, b.grad([0, y + h * 0.35], [0, y + h], [[0, rgba(d, 0)], [1, rgba(d, 0.75)]]));
};
/** 一件貨，左下角在 (x, y) */
export function good(b: Brush, kind: number, x: number, y: number, seed: number) {
  const g = GOODS[kind];
  const r = rng(seed + 3);
  if (kind === 0) {
    // 麻袋：兩端紮起來
    const p = blob([[x + 1, y - 10], [x + 6, y - 19], [x + 17, y - 21], [x + 28, y - 19], [x + 33, y - 10], [x + 29, y - 1], [x + 17, y], [x + 5, y - 1]]);
    b.fill(p, mix(g.c, r() < 0.5 ? "#e2c08c" : "#a87b4a", r() * 0.5));
    form(b, p, y - 21, 21, g.d);
    b.line(poly([[x + 11, y - 15], [x + 14, y - 8], [x + 11, y - 15]]), rgba(g.d, 0.5), 1.4);
    return;
  }
  const w = 32;
  const h = 26;
  const p = box(x + 1, y - h, w, h, 2);
  b.fill(p, g.c);
  form(b, p, y - h, h, g.d);
  if (kind === 1) {
    b.fill(box(x + 1, y - h + 5, w, 2), rgba(g.d, 0.7));
    b.fill(box(x + 1, y - 7, w, 2), rgba(g.d, 0.7));
    b.fill(blob([[x + 11, y - 13], [x + 17, y - 18], [x + 24, y - 13], [x + 17, y - 9]]), "#f1e6c8");
  } else if (kind === 2) {
    const c = new Path2D();
    c.arc(x + 17, y - 13, 7.5, 0, 7);
    b.fill(c, "#ffe3a6");
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      b.line(poly([[x + 17 - Math.cos(a) * 6, y - 13 - Math.sin(a) * 6], [x + 17 + Math.cos(a) * 6, y - 13 + Math.sin(a) * 6]]), g.c, 1.4);
    }
  } else {
    b.fill(box(x + 7, y - 21, 20, 15, 1), "#f6efdd");
    b.fill(poly([[x + 9, y - 8], [x + 15, y - 15], [x + 19, y - 11], [x + 22, y - 14], [x + 25, y - 8]]), "#4f7f8f");
  }
}
const LEN = 276;
const wagon = (l: Load): ((b: Brush) => void) => (b) => {
  const r = rng(l.m * 97);
  // 貨：麻袋在下面，箱子疊在最上層；上一層一定不比下一層寬，才不會懸空
  const all = [0, 3, 1, 2].flatMap((k) => Array.from({ length: l[GOODS[k].k] }, () => k));
  let y = -52;
  let i = 0;
  let last = 7;
  let row = 0;
  while (i < all.length) {
    const crate = all[i] !== 0;
    let n = 0;
    const cap = Math.max(4, Math.min(last, row % 3 === 2 ? last - 1 : 7));
    while (n < cap && i + n < all.length && (all[i + n] !== 0) === crate) n++;
    const x0 = -(n * 34) / 2 + (r() - 0.5) * 6;
    for (let j = 0; j < n; j++) good(b, all[i + j], x0 + j * 34, y + (crate ? 0 : r() * 2), l.m * 100 + i + j);
    y -= crate ? 26 : 17;
    i += n;
    last = Math.max(n, 1);
    row++;
  }
  frame(b, LEN - 14, -36);
  wheels(b, [-98, -66, 66, 98]);
  const deck = box(-130, -54, 260, 20, 3);
  b.fill(deck, "#8f4a35");
  form(b, deck, -54, 20, "#38150f");
  [-126, 118].forEach((x) => b.fill(box(x, -84, 8, 34, 2), "#5c2c20"));
  // 月份牌
  const tag = box(-34, -60, 68, 32, 5);
  b.fill(tag, "#fdfaf1");
  b.line(tag, "#26325c", 3);
  b.c.fillStyle = "#17181c";
  b.c.textAlign = "center";
  b.c.font = "900 20px 'Noto Sans TC','PingFang TC',sans-serif";
  b.c.fillText(`${l.m}月`, 0, -37);
};

// 一條可以左右接起來的山稜
const T = 2400;
const ridge = (seed: number, amp: number): Pt[] => {
  const r = rng(seed);
  const w = Array.from({ length: 5 }, (_, i) => [i + 1 + Math.floor(r() * 3), r() * 6.28, 1 / (i + 1.3)]);
  return Array.from({ length: 49 }, (_, i) => {
    const x = (i / 48) * T;
    return [x, -amp * (1 + w.reduce((s, [f, p, a]) => s + Math.sin((x / T) * 6.283 * f + p) * a, 0) * 0.42)] as Pt;
  });
};

export class Freight extends Stage {
  loads: Load[];
  at = 0; // 看到第幾節（可以是小數）
  want = 0;
  v = 0;
  held = false;
  s = 1;
  private cars: Sprite[] = [];
  private loco!: Sprite;
  private strips: { c: HTMLCanvasElement; y: number; p: number }[] = [];
  private back!: HTMLCanvasElement;
  private smoke: { x: number; y: number; r: number; a: number }[] = [];
  constructor(c: HTMLCanvasElement, calm: boolean, loads: Load[], at: number) {
    super(c, calm);
    this.loads = loads;
    this.at = this.want = at;
    this.dimColor = "38,18,22";
  }
  get rail() {
    return this.H * (this.W < 860 ? 0.93 : 0.86);
  }
  /** 選到的那節放在畫面的哪裡 */
  get cx() {
    return this.W * 0.5;
  }
  bake() {
    const { W, H } = this;
    // 車上方要留得下牌子
    this.s = Math.max(0.62, Math.min(1.12, H / 860, W / 520));
    const q = this.s * this.k;
    const tall = 330;
    this.cars = this.loads.map((l) => sprite(-LEN / 2, -tall, LEN, tall + 6, q, wagon(l)));
    this.loco = sprite(-176, -180, 352, 186, q, (b) => {
      b.c.scale(-1, 1);
      diesel("#e2672a", "#f6ecd6").draw(b);
    });
    // 天空
    this.back = canvasOf(Math.ceil(W * this.k), Math.ceil(H * this.k));
    const g = ctxOf(this.back);
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, this.rail);
    [[0, "#7f9db0"], [0.45, "#e2cda9"], [0.8, "#f4b67e"], [1, "#ee9a62"]].forEach(([o, c]) => sky.addColorStop(o as number, c as string));
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    const b = new B(g, this.back.width, this.back.height, this.k, canvasOf(1, 1));
    const full = box(0, 0, W, H);
    b.shade(full, b.rad([W * 0.76, this.rail - H * 0.34], H * 0.6, [[0, rgba("#fff0c4", 0.85)], [0.25, rgba("#ffdf9f", 0.4)], [1, rgba("#ffdf9f", 0)]]));
    const sun = new Path2D();
    sun.arc(W * 0.76, this.rail - H * 0.34, Math.min(W, H) * 0.075, 0, 7);
    b.fill(sun, "#fff4d2");
    b.film(0.8);
    // 三層山和田
    const strip = (seed: number, amp: number, h: number, top: string, bot: string, p: number, y: number, more?: (b: Brush, pts: Pt[]) => void) => {
      const c = canvasOf(Math.ceil(T * q), Math.ceil(h * q));
      const x = ctxOf(c);
      const base = h - 20;
      x.setTransform(q, 0, 0, q, 0, base * q);
      const br = new B(x, c.width, c.height, q, canvasOf(1, 1));
      const pts = ridge(seed, amp);
      const L = land(pts, 40);
      br.fill(L, br.grad([0, -amp * 1.8], [0, 20], [[0, top], [1, bot]]));
      // 每座山背光的一側撒顆粒
      for (let i = 1; i < pts.length - 1; i++) {
        if (!(pts[i][1] < pts[i - 1][1] && pts[i][1] <= pts[i + 1][1])) continue;
        const [px, py] = pts[i];
        let j = i;
        while (j < pts.length - 1 && pts[j + 1][1] > pts[j][1]) j++;
        const f = new Path2D();
        f.moveTo(px, py - 4);
        for (let n = i + 1; n <= j; n++) f.lineTo(pts[n][0], pts[n][1] - 4);
        f.lineTo(pts[j][0], 40);
        f.lineTo(px + (pts[j][0] - px) * 0.35, 40);
        f.bezierCurveTo(px + (pts[j][0] - px) * 0.3, py * 0.3, px - amp * 0.12, py * 0.6, px, py - 4);
        br.shade(f, br.grad([px, py], [px + amp * 0.7, 30], [[0, rgba("#27304f", 0.62)], [1, rgba("#27304f", 0.04)]]), L);
      }
      more?.(br, pts);
      br.film(0.8);
      this.strips.push({ c, y, p });
    };
    this.strips = [];
    strip(4, 190, 460, "#8f97a6", "#d9a98a", 0.12, 40);
    strip(9, 120, 320, "#6f7f78", "#b98f63", 0.28, 24);
    strip(15, 46, 170, "#8d8a4d", "#c49a4a", 0.55, 6, (br, pts) => {
      const r = rng(8);
      for (let i = 0; i < 60; i++) {
        const j = Math.floor(r() * 48);
        const [x, y] = pts[j];
        const s = 9 + r() * 15;
        const t = new Path2D();
        t.arc(x, y - s * 0.6, s, 0, 7);
        br.fill(t, mix("#43583f", "#6d6a35", r()));
        br.shade(t, br.grad([x - s, y - s], [x + s, y + s], [[0, rgba("#ffdf9f", 0.55)], [0.5, rgba("#ffdf9f", 0)], [1, rgba("#1b2a26", 0.7)]]));
      }
    });
    // 路基和下面的地層
    const gh = H - this.rail + 40;
    const c = canvasOf(Math.ceil(T * q), Math.ceil((gh / this.s + 10) * q));
    const x = ctxOf(c);
    x.setTransform(q, 0, 0, q, 0, 10 * q);
    const br = new B(x, c.width, c.height, q, canvasOf(1, 1));
    const cols = ["#7a5a43", "#a3704a", "#5e4a47", "#c08f58", "#4b3b40"];
    cols.forEach((col, i) => {
      const pts = Array.from({ length: 25 }, (_, j) => [(j / 24) * T, i ? 26 + i * 34 + Math.sin((j / 24) * 6.283 * (i + 1) + i) * 9 : 6] as Pt);
      const l = land(pts, 900);
      br.fill(l, col);
      br.shade(l, br.grad([0, 20 + i * 34], [0, 64 + i * 34], [[0, rgba("#ffdca0", 0.3)], [0.4, rgba("#ffdca0", 0)], [1, rgba("#1d1118", 0.5)]]));
    });
    const r = rng(3);
    for (let i = 0; i < 420; i++) {
      const s = 3 + r() * 4;
      br.fill(box(r() * T, 3 + r() * 9, s * 1.6, s, 2), mix("#6b5a50", "#b9a78f", r()));
    }
    for (let i = 0; i < T; i += 30) br.fill(box(i, 1, 18, 6, 1), "#4a332a");
    br.fill(box(0, -3, T, 4), "#c9ced6");
    br.film(0.8);
    this.strips.push({ c, y: 0, p: 1 });
  }
  paint(dt: number) {
    const { o, W, s, rail } = this;
    if (!this.held) {
      const d = this.want - this.at;
      if (this.calm) this.at = this.want;
      else this.at += d * Math.min(1, dt * 4.2);
    }
    const px = this.at * LEN * s;
    o.drawImage(this.back, 0, 0, W, this.H);
    this.strips.forEach(({ c, y, p }, i) => {
      const w = T * s;
      const h = (c.height / c.width) * w;
      const top = i === 3 ? rail - 10 * s : rail - h + 20 * s + y * s * 0.4;
      // 沒在拖的時候，遠山也慢慢往後走：車一直在開
      const run = px * p + (i === 3 ? this.t * 0 : 0);
      for (let x = -(((run % w) + w) % w); x < W; x += w) o.drawImage(c, x, top, w + 0.6, h);
    });
    const X = (i: number) => this.cx + (i - this.at) * LEN * s;
    const put = (sp: Sprite, x: number) => o.drawImage(sp.c, x + sp.x * s, rail + sp.y * s, sp.w * s, sp.h * s);
    // 選到的那節後面打一道光
    const g = o.createRadialGradient(this.cx, rail - 120 * s, 0, this.cx, rail - 120 * s, 230 * s);
    g.addColorStop(0, "rgba(255,246,214,.5)");
    g.addColorStop(1, "rgba(255,246,214,0)");
    o.fillStyle = g;
    o.fillRect(this.cx - 240 * s, rail - 360 * s, 480 * s, 360 * s);
    const jig = this.calm ? 0 : Math.sin(this.t * 9) * 0.5;
    this.cars.forEach((c, i) => {
      const x = X(i);
      if (x > -LEN * s && x < W + LEN * s) put(c, x);
    });
    const lx = X(-1) - 34 * s;
    if (lx > -400 * s) {
      o.save();
      o.translate(0, jig * 0.5);
      put(this.loco, lx);
      o.restore();
    }
    // 車頭的煙
    if (!this.calm && lx > -300 * s) {
      if (Math.random() < dt * 7) this.smoke.push({ x: 60, y: -132, r: 7, a: 0.5 });
      this.smoke = this.smoke.filter((q) => q.a > 0.01);
      for (const q of this.smoke) {
        q.x += dt * 46;
        q.y -= dt * 22;
        q.r += dt * 9;
        q.a -= dt * 0.17;
        o.fillStyle = `rgba(250,240,222,${q.a})`;
        o.beginPath();
        o.arc(lx + q.x * s, rail + q.y * s, q.r * s, 0, 7);
        o.fill();
      }
    }
  }
  /** 點在哪一節（沒點到＝null） */
  hit(x: number, y: number) {
    if (y < this.rail - 300 * this.s || y > this.rail + 20) return null;
    const i = Math.round((x - this.cx) / (LEN * this.s) + this.at);
    return i >= 0 && i < this.loads.length ? i : null;
  }
  get step() {
    return LEN * this.s;
  }
}
export type { Ctx };
