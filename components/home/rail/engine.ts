// 把沿線的景、火車、天氣組起來。位置由外面給（0–5，整數＝到站），這裡負責追上去和畫。
import { type Ctx, type Pt, type Sprite, clamp, mix, noise, rgba, rng, smooth, sprite } from "./paint";
import * as S from "./scenes";
import { STOP_X, toFar, toNew, toOld } from "./stops";
import { Tiles } from "./tiles";
import type { LayerName } from "./layers";

const { CAR, SEA, trackY: railY } = S;

type Set = { name: LayerName; p: number; at: number; from: number; to: number };

const SKY: [number, string, string, string][] = [
  [0, "#080d20", "#16224b", "#2a3a6c"],
  [2499, "#080d20", "#16224b", "#2a3a6c"],
  [2500, "#b4c6ca", "#dcdac8", "#f2d9b2"],
  [5000, "#b4c6ca", "#dcdac8", "#f2d9b2"],
  [8200, "#a3c0c6", "#cfdcd3", "#f0e3c6"],
  [14849, "#a3c0c6", "#cfdcd3", "#f0e3c6"],
  [14850, "#8ba8b6", "#e3c8a6", "#f3b784"],
  [22000, "#8ba8b6", "#e3c8a6", "#f3b784"],
];

// 站與站之間：離站、進站都慢一點
export const uToX = (u: number) => {
  const i = Math.min(STOP_X.length - 2, Math.max(0, Math.floor(u)));
  const t = clamp(u - i);
  const e = t * t * (3 - 2 * t);
  return STOP_X[i] + (STOP_X[i + 1] - STOP_X[i]) * (t * 0.35 + e * 0.65);
};

export class Rail {
  ctx: Ctx;
  W = 0;
  H = 0;
  dpr = 1;
  s = 1; // 每單位幾個 CSS 像素
  VW = 1920;
  VH = 1080;
  ay = 0.74;
  tiles = new Tiles();
  sets: Set[] = [
    { name: "nightFar", at: 0, p: 0.06, from: -9e9, to: 2500 },
    { name: "nightCity", at: 0, p: 0.14, from: -9e9, to: 2500 },
    { name: "coastFar", at: 1, p: 0.12, from: 2500, to: 14850 },
    ...S.ridgeP.map((p, i): Set => ({ name: `ridge${i}` as LayerName, at: 4, p, from: 14850, to: 20500 })),
    { name: "lamps", at: 0, p: 1, from: -9e9, to: 2500 },
    { name: "platform", at: 0, p: 1, from: -9e9, to: 2500 },
    { name: "kelp", at: 3, p: 1.35, from: 9900, to: 14300 },
    { name: "pines", at: 4, p: 1.3, from: 15800, to: 19500 },
  ];
  cars!: { car: [Sprite, Sprite]; head: [Sprite, Sprite] };
  life!: { whale: Sprite; fish: Sprite[]; jelly: Sprite[] };
  inside = false; // 坐在車裡往窗外看：不畫自己的車、月台和近景（日常碎念頁）
  pilot?: (t: number) => number; // 有給的話，每一格要開到哪由它決定
  hold = false; // 還沒上車：列車先不進站
  u = 0;
  want = 0;
  v = 0;
  intro = 1;
  raf = 0;
  last = 0;
  plain = false; // 跑不動時省掉顆粒
  ready = false;
  onReady?: () => void;
  taps: { x: number; y: number; t: number }[] = [];
  scare = -99;
  school: { x: number; y: number; k: number; r: number }[] = [];
  stars: Pt[] = [];
  onFrame?: (u: number, v: number, x: number, speed: number) => void;
  running = false;

  constructor(public canvas: HTMLCanvasElement, public nav: number, public still = false, inside = false) {
    this.inside = inside;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    const r = rng(21);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28;
      const d = Math.sqrt(r());
      this.school.push({ x: Math.cos(a) * d * 230, y: Math.sin(a) * d * 78, k: Math.floor(r() * 4), r: r() * 6.28 });
    }
    for (let i = 0; i < 130; i++) this.stars.push([r(), r()]);
    if (still) this.intro = 0;
    // 沒在跑動畫時（停著、減少動態），圖一到就補上
    let again = 0;
    this.tiles.onTile = () => {
      if (this.running || again) return;
      again = requestAnimationFrame((t) => {
        again = 0;
        this.draw(t);
      });
    };
    this.resize();
  }

  resize() {
    const { canvas } = this;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    if (!W || !H) return;
    this.W = W;
    this.H = H;
    // 直式手機看得比較高，橫式看得比較寬；最寬不超過隧道的長度
    this.s = Math.max(Math.min(H / 1080, W / 860), W / 2080);
    this.dpr = Math.min(window.devicePixelRatio || 1, (W < H ? 0.95 : 1.15) / this.s);
    canvas.width = Math.round(W * this.dpr);
    canvas.height = Math.round(H * this.dpr);
    this.VW = W / this.s;
    this.VH = H / this.s;
    this.ay = this.inside ? 0.86 : this.VH > 1300 ? 0.7 : 0.76;
    const q = this.s * this.dpr;
    this.tiles.reset(q, -this.ay * this.VH + this.nav / this.s + 16);
    this.grain = null;
    this.coarse = false;
    const box: [number, number, number, number] = [-CAR / 2 - 8, -170, CAR + 30, 176];
    this.cars = {
      car: [sprite(...box, q, S.train("car", false)), sprite(...box, q, S.train("car", true))],
      head: [sprite(...box, q, S.train("head", false)), sprite(...box, q, S.train("head", true))],
    };
    this.life = {
      whale: sprite(-720, -160, 1320, 370, q, S.whale),
      fish: ["#f0a040", "#e8704a", "#f6d9a0", "#f4b765"].map((c) => sprite(-26, -14, 50, 28, q, S.fish(c), 0)),
      jelly: ["#e58fb4", "#9d8ae0", "#7fd6cf"].map((c) => sprite(-130, -130, 260, 270, q, S.jelly(c), 0)),
    };
    if (!this.running) this.draw(performance.now());
  }

  go(u: number) {
    this.want = clamp(u, 0, STOP_X.length - 1);
    if (this.still) {
      this.u = this.want;
      this.draw(0);
      this.onFrame?.(this.u, 0, uToX(this.u), 0);
    }
  }
  start() {
    if (this.running || this.still) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      this.step(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  private slowN = 0;
  step(t: number) {
    const raw = t - this.last;
    const dt = Math.min(0.05, raw / 1000);
    this.last = t;
    const before = this.u;
    if (this.pilot) this.want = clamp(this.pilot(t), 0, STOP_X.length - 1);
    this.u += (this.want - this.u) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(this.want - this.u) < 0.0004) this.u = this.want;
    this.v += ((this.u - before) / Math.max(dt, 0.001) - this.v) * (1 - Math.exp(-dt * 9));
    if (this.intro > 0 && !this.hold) this.intro = Math.max(0, this.intro - dt / 4.6);
    this.draw(t);
    const x = uToX(this.u);
    this.onFrame?.(this.u, this.v, x + 200, this.intro > 0 && this.intro < 0.96 ? 1700 * this.intro ** 1.4 : (x - uToX(before)) / Math.max(dt, 0.001));
    // 真的跑不動就省掉即時的顆粒（風景本身的顆粒是畫好的，還在）
    if (raw > 24 && raw < 200) this.slowN++;
    else this.slowN = Math.max(0, this.slowN - 0.5);
    if (this.slowN > 60) this.plain = true;
  }
  destroy() {
    this.stop();
    this.tiles.onTile = undefined;
    this.tiles.destroy();
  }

  // 目前畫面的左上角（世界座標）
  private cam() {
    const x = uToX(this.u);
    return { x, y: railY(x + 40) };
  }
  tap(px: number, py: number) {
    const c = this.cam();
    this.taps.push({ x: px / this.s - this.VW / 2 + c.x, y: py / this.s - this.ay * this.VH + c.y, t: performance.now() });
    if (this.taps.length > 5) this.taps.shift();
    this.scare = performance.now();
  }

  // 一層的原點在畫面上的位置
  private origin(z: Set, c: { x: number; y: number }) {
    const ax = STOP_X[z.at];
    const d = z.p < 1 ? toFar(c.x) - toFar(ax) : c.x - ax;
    return [this.VW / 2 - d * z.p, this.ay * this.VH - (c.y - railY(ax)) * z.p];
  }
  private putSet(z: Set, c: { x: number; y: number }, now: number) {
    const [X, Y] = this.origin(z, c);
    const k = this.s * this.dpr;
    this.tiles.put(this.ctx, z.name, X * k, Y * k, this.canvas.width, this.canvas.height, now);
  }
  private grain: CanvasPattern | null = null;
  private film() {
    return (this.grain ??= this.ctx.createPattern(noise("film"), "repeat")!);
  }

  draw(now: number) {
    const { ctx: o, VW, VH } = this;
    const k = this.s * this.dpr;
    const T = now / 1000;
    const c = this.cam();
    const ox = toOld(c.x);
    const fx = toFar(c.x);
    const on = (z: Set) => ox >= z.from && ox < z.to;
    this.tiles.missing = 0;
    const [far1, far2, sea, r0, r1, r2, r3, lamp, plat, kelp, pine] = this.sets;

    // 天空
    let a = SKY[0];
    let b = SKY[0];
    for (let i = 0; i < SKY.length; i++) {
      if (SKY[i][0] <= ox) a = b = SKY[i];
      if (SKY[i][0] > ox) { b = SKY[i]; break; }
    }
    const f = b[0] > a[0] ? (ox - a[0]) / (b[0] - a[0]) : 0;
    o.setTransform(k, 0, 0, k, 0, 0);
    const hz = this.ay * VH - 190;
    const g = o.createLinearGradient(0, 0, 0, hz + 60);
    [1, 2, 3].forEach((i) => g.addColorStop([0, 0, 0.62, 1][i], mix(a[i] as string, b[i] as string, f)));
    o.fillStyle = g;
    o.fillRect(0, 0, VW, VH);
    const night = ox < 2500;
    if (night) {
      this.stars.forEach(([x, y], i) => {
        o.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(T * 0.7 + i * 1.7));
        o.fillStyle = i % 5 ? "#dfe6ff" : "#ffdca6";
        const r = i % 9 ? 1.5 : 2.5;
        o.fillRect(((x * 2400 - c.x * 0.03) % 2400 + 2400) % 2400 - 100, y * hz * 0.95, r, r);
      });
      o.globalAlpha = 1;
    } else if (ox < 20500) {
      const dusk = ox > 14850;
      const sx = VW / 2 + (dusk ? 330 - (fx - toFar(STOP_X[4])) * 0.04 : Math.min(430, VW * 0.3) - (fx - toFar(STOP_X[1])) * 0.03);
      const sy = this.ay * VH - (dusk ? 560 : 430) + (c.y - (dusk ? -250 : 0)) * -0.05;
      const G = o.createRadialGradient(sx, sy, 60, sx, sy, 520);
      G.addColorStop(0, rgba("#fff0cf", 0.75));
      G.addColorStop(0.4, rgba("#ffe2b0", 0.28));
      G.addColorStop(1, rgba("#ffe2b0", 0));
      o.fillStyle = G;
      o.fillRect(0, 0, VW, VH);
      o.fillStyle = "#fdf0d6";
      o.beginPath();
      o.arc(sx, sy, 72, 0, 7);
      o.fill();
    }
    if (!this.plain) {
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.fillStyle = this.film();
      o.fillRect(0, 0, this.canvas.width, hz * k + 200);
    }

    if (on(far1)) this.putSet(far1, c, now);
    if (on(far2)) this.putSet(far2, c, now);
    if (on(sea)) {
      this.putSet(sea, c, now);
      this.coastLife(c, T);
    }
    [r0, r1, r2, r3].forEach((z, i) => {
      if (!on(z)) return;
      this.putSet(z, c, now);
      if (i < 3) {
        // 山谷裡的雲氣
        const y = this.ay * VH + [-150, -30, 170][i] - (c.y + 250) * z.p;
        o.setTransform(k, 0, 0, k, 0, 0);
        const m = o.createLinearGradient(0, y - 110, 0, y + 170);
        m.addColorStop(0, rgba("#f6dfbc", 0));
        m.addColorStop(0.5, rgba("#f6dfbc", 0.42));
        m.addColorStop(1, rgba("#f6dfbc", 0));
        o.fillStyle = m;
        o.fillRect(0, y - 110, VW, 280);
      }
    });

    // 世界座標
    const X0 = VW / 2 - c.x;
    const Y0 = this.ay * VH - c.y;
    const toWorld = () => o.setTransform(k, 0, 0, k, X0 * k, Y0 * k);
    const view = { x: -X0, y: -Y0 };
    const wet = view.x + VW > toNew(9500) && view.x < toNew(14000) && view.y + VH > SEA - 30;
    const water = new Path2D();
    const front = new Path2D();
    const surf = new Path2D();
    if (wet) {
      toWorld();
      const y = (x: number) => SEA + Math.sin(x / 150 + T * 1.1) * 7 + Math.sin(x / 61 - T * 1.7) * 3;
      const W0 = toNew(9846);
      const W1 = toNew(13446);
      const l = Math.max(toNew(9500), view.x - 20);
      const r = Math.min(toNew(14000), view.x + VW + 20);
      water.moveTo(l, y(l));
      for (let x = l; x <= r; x += 24) water.lineTo(x, y(x));
      // 蓋在火車前面的水色：只到兩邊的岩壁為止
      front.moveTo(W0, y(W0));
      for (let x = W0; x <= W1; x += 24) front.lineTo(x, y(x));
      ([[13446, SEA], [13400, 280], [13290, 640], [13180, 1010], [12950, 1330], [12950, 2600], [10800, 2600], [10800, 1180], [10460, 1000], [10160, 640], [9880, 215]] as Pt[]).forEach((q) => front.lineTo(toNew(q[0]), q[1]));
      front.closePath();
      surf.moveTo(W0, y(W0));
      for (let x = W0; x <= W1; x += 24) surf.lineTo(x, y(x));
      water.lineTo(r, view.y + VH + 20);
      water.lineTo(l, view.y + VH + 20);
      water.closePath();
      const w = o.createLinearGradient(0, SEA, 0, 1500);
      w.addColorStop(0, "#58b9b0");
      w.addColorStop(0.18, "#2f93a0");
      w.addColorStop(0.55, "#1a5f86");
      w.addColorStop(1, "#0c2f5c");
      o.fillStyle = w;
      o.fill(water);
      this.seaLife(c, T, view, water);
      if (!this.plain) {
        o.setTransform(1, 0, 0, 1, 0, 0);
        o.fillStyle = this.film();
        const y0 = Math.max(0, (Y0 + SEA) * k);
        o.fillRect((X0 + toNew(9500)) * k, y0, (toNew(14000) - toNew(9500)) * k, this.canvas.height - y0);
      }
    }
    toWorld();
    this.tiles.put(o, "world", X0 * k, Y0 * k, this.canvas.width, this.canvas.height, now);
    if (on(lamp)) this.putSet(lamp, c, now);
    toWorld();
    this.quake(T, now, view);
    if (!this.inside) this.drawTrain(c, T, night);
    if (wet && !this.inside) {
      // 水裡的東西蓋一層水色，水面一條亮線
      o.fillStyle = rgba("#1f7f95", 0.2);
      o.fill(front);
      o.strokeStyle = rgba("#f2f5e6", 0.85);
      o.lineWidth = 5;
      o.lineCap = "round";
      o.stroke(surf);
    }
    if (on(plat) && !this.inside) {
      this.putSet(plat, c, now);
      this.clock(c);
    }
    if (on(kelp)) this.putSet(kelp, c, now);
    if (on(pine)) this.putSet(pine, c, now);
    this.ripples(now, c);
    this.prepare(now);
  }

  // 排隊：眼前缺的（上面貼的時候已經排了）→ 前方 → 後方 → 全線的低解析度
  private n = 0;
  private prepare(now: number) {
    if (!this.ready && !this.tiles.missing) {
      this.ready = true;
      this.onReady?.();
    }
    const t = this.tiles;
    const look = (u: number, lv: number) => {
      const x = uToX(clamp(u, 0, STOP_X.length - 1));
      const y = railY(x + 40);
      t.want("world", lv, x - this.VW / 2, y - this.ay * this.VH, this.VW, this.VH, now);
      this.sets.forEach((z) => {
        if (toOld(x) < z.from || toOld(x) >= z.to) return;
        const [X, Y] = this.origin(z, { x, y });
        t.want(z.name, lv, -X, -Y, this.VW, this.VH, now);
      });
    };
    const d = this.v < -0.01 ? -1 : 1;
    look(this.u + 0.07 * d, 0);
    look(this.u + 0.15 * d, 0);
    if (!this.coarse) for (let k = 0; k <= 64; k++) look((Math.round(this.u * 8) / 8 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 8), 1);
    if (!this.coarse && this.ready && !t.queue.some((q) => q.lv && !t.map.has(q.key))) this.coarse = true;
    for (const e of [0.23, 0.32]) look(this.u + e * d, 0);
    look(this.u - 0.07 * d, 0);
    t.flush(now);
    if (++this.n % 30 === 0) t.sweep(now, 1200);
  }
  private coarse = false;

  private drawTrain(c: { x: number; y: number }, T: number, night: boolean) {
    const { ctx: o } = this;
    const nose = c.x + Math.min(330, this.VW * 0.2) - (this.intro ? 2600 * this.intro ** 2.4 : 0);
    // 夜裡、水裡、隧道裡點燈
    const lit = (X: number) => {
      const x = toOld(X);
      const day = Math.max(smooth(3560, 3900, x) * (1 - smooth(9900, 11200, x)), smooth(15900, 16300, x) * (1 - smooth(18750, 19100, x)));
      return 1 - day;
    };
    const L = lit(nose);
    const at = (x: number): [number, number, number] => {
      // 車廂前後兩個輪子都在軌道上
      const r = 128;
      const y0 = railY(x - r);
      const y1 = railY(x + r);
      const ang = Math.atan2(y1 - y0, 2 * r);
      return [x, (y0 + y1) / 2, ang];
    };
    const bob = Math.sin(T * 9) * Math.min(1.6, Math.abs(this.v) * 3);
    let x = nose - 200;
    const list: [Sprite, Sprite, [number, number, number]][] = [];
    for (let i = 0; i < 5; i++) {
      const p = at(x);
      list.push([...(i ? this.cars.car : this.cars.head), p] as [Sprite, Sprite, [number, number, number]]);
      x -= (CAR + 14) * Math.cos(p[2]);
    }
    // 車廂之間
    o.lineWidth = 92;
    o.strokeStyle = "#141d3f";
    o.lineCap = "butt";
    o.beginPath();
    list.forEach(([, , [px, py, a]], i) => {
      const X = px + Math.sin(a) * 84;
      const Y = py - Math.cos(a) * 84;
      if (i) o.lineTo(X, Y);
      else o.moveTo(X, Y);
    });
    o.stroke();
    list.forEach(([d, n, [px, py, a]], i) => {
      o.save();
      o.translate(px, py + (i % 2 ? bob : -bob));
      o.rotate(a);
      if (L < 1) d.put(o);
      if (L > 0) {
        o.globalAlpha = L;
        n.put(o);
      }
      o.restore();
    });
    if (L > 0.02) {
      const [px, py, a] = list[0][2];
      o.save();
      o.translate(px, py);
      o.rotate(a);
      o.translate(200, -58);
      o.globalAlpha = L;
      const beam = o.createLinearGradient(0, 0, 900, 0);
      beam.addColorStop(0, rgba("#ffe7b8", 0.62));
      beam.addColorStop(1, rgba("#ffe7b8", 0));
      const p = new Path2D("M0,-3 L900,-150 L900,190 L0,5 Z");
      o.fillStyle = beam;
      o.globalAlpha = L * 0.55;
      o.fill(p);
      o.globalAlpha = L * 0.5;
      o.clip(p);
      o.globalCompositeOperation = "overlay";
      o.fillStyle = this.film();
      o.fillRect(0, -160, 900, 360);
      o.restore();
      o.save();
      o.translate(px, py);
      o.rotate(a);
      o.globalAlpha = L;
      const h = o.createRadialGradient(198, -58, 0, 198, -58, 150);
      h.addColorStop(0, rgba("#fff2cf", 0.95));
      h.addColorStop(0.16, rgba("#ffdf9e", 0.5));
      h.addColorStop(1, rgba("#ffd68c", 0));
      o.fillStyle = h;
      o.fillRect(48, -208, 300, 300);
      o.restore();
    }
    void night;
  }

  private coastLife(c: { x: number; y: number }, T: number) {
    const { ctx: o, VW, VH } = this;
    const k = this.s * this.dpr;
    const far = toFar(c.x) - toFar(STOP_X[1]);
    const X = VW / 2 - far * 0.12;
    const Y = this.ay * VH - c.y * 0.12;
    o.setTransform(k, 0, 0, k, X * k, Y * k);
    o.lineCap = "round";
    o.lineWidth = 3;
    // 海面反光
    const sx = Math.min(430, VW * 0.3) + far * 0.09;
    for (let i = 0; i < 11; i++) {
      const w = (74 - i * 4.4) * (0.72 + 0.28 * Math.sin(T * 1.3 + i * 2.1));
      const q = Math.sin(T * 0.8 + i * 1.7) * 14;
      o.strokeStyle = rgba("#fff3d8", 0.8 - i * 0.055);
      o.beginPath();
      o.moveTo(sx - w + q, -178 + i * 13);
      o.lineTo(sx + w + q, -178 + i * 13);
      o.stroke();
    }
    for (let i = 0; i < 34; i++) {
      const y = -166 + (i / 34) ** 1.4 * 560;
      const x = ((i * 397) % 3200) - 1000 + Math.sin(T * 0.5 + i) * 20;
      o.strokeStyle = rgba("#e4ece2", 0.22 + 0.3 * Math.abs(Math.sin(T * 0.6 + i * 2.3)));
      o.beginPath();
      o.moveTo(x, y);
      o.lineTo(x + 34 + (i % 5) * 18, y);
      o.stroke();
    }
    // 海鳥：點一下會飛散
    const sc = Math.exp(-Math.max(0, (performance.now() - this.scare) / 1000) * 0.55) * (this.scare > 0 ? 1 : 0);
    const bx = VW > 1300 ? 500 : 60;
    [[0, 0, 1], [96, -30, 1.5], [186, -44, 1.15], [252, 6, 1], [-70, -52, 0.8]].forEach(([x, y, s], i) => {
      const up = Math.sin(T * (2.6 + sc * 7) + i * 1.3);
      S.bird(o, bx + x + Math.sin(T * 0.3 + i) * 16 + sc * (i - 2) * 150, -500 + y + Math.cos(T * 0.4 + i) * 10 - sc * (90 + i * 34), s, 0.9 + up * 0.5, "#fbf5e6");
    });
  }

  private seaLife(c: { x: number; y: number }, T: number, view: { x: number; y: number }, water: Path2D) {
    const { ctx: o, VW, VH } = this;
    const k = this.s * this.dpr;
    o.save();
    o.clip(water);
    // 光束
    for (let i = 0; i < 9; i++) {
      const x = c.x - 1900 + ((((i * 430 - (c.x - STOP_X[3]) * 0.55) % 3870) + 3870) % 3870) + Math.sin(T * 0.25 + i) * 40;
      const w = 90 + (i % 3) * 70;
      const r = o.createLinearGradient(0, SEA, 0, 1250);
      const a = 0.17 + 0.07 * Math.sin(T * 0.5 + i * 1.9);
      r.addColorStop(0, rgba("#d8f5e4", a));
      r.addColorStop(1, rgba("#d8f5e4", 0));
      o.fillStyle = r;
      o.beginPath();
      o.moveTo(x, SEA - 20);
      o.lineTo(x + w, SEA - 20);
      o.lineTo(x + w - 420, 1300);
      o.lineTo(x - 620, 1300);
      o.fill();
    }
    const at = (x: number, y: number, p: number) => {
      const X = VW / 2 - (c.x - STOP_X[3]) * p + x;
      const Y = this.ay * VH - (c.y - 900) * p + y;
      o.setTransform(k, 0, 0, k, X * k, Y * k);
    };
    // 鯨魚跟著車游
    const side = VW > 1300 ? 1 : 0.62;
    at((VW > 1300 ? 270 : 40) + Math.sin(T * 0.16) * 60 + (c.x - STOP_X[3]) * 0.42, (VW > 1300 ? -400 : -400) + Math.sin(T * 0.35) * 16, 0.72);
    o.rotate(Math.sin(T * 0.35 + 1) * 0.025);
    o.scale(0.94 * side, 0.94 * side);
    this.life.whale.put(o);
    // 魚群：手指一點就散開
    const sc = this.scare > 0 ? Math.exp(-Math.max(0, (performance.now() - this.scare) / 1000) * 0.9) : 0;
    this.school.forEach((q, i) => {
      const wob = Math.sin(T * 1.4 + q.r) * 9;
      at((VW > 1300 ? 560 : 60) + q.x * (1 + sc * 1.9) + Math.sin(T * 0.22) * 90, (VW > 1300 ? -170 : -240) + q.y * (1 + sc * 2.6) + wob, 0.85);
      o.rotate(Math.sin(T * 1.4 + q.r + 1) * 0.12);
      const z = 0.8 + (i % 4) * 0.16;
      o.scale(z, z);
      this.life.fish[q.k].put(o);
    });
    // 水母在快到岩壁的地方
    this.life.jelly.forEach((j, i) => {
      at(980 + i * 230, -300 + i * 190 + Math.sin(T * 0.7 + i * 2) * 26, 0.9);
      const e = 1 + Math.sin(T * 1.7 + i) * 0.05;
      o.scale((1 - i * 0.16) * e, (1 - i * 0.16) / e);
      j.put(o);
    });
    // 泡泡
    o.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
    o.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const q = (T * 0.09 + i * 0.137) % 1;
      const x = c.x - 900 + ((i * 263) % 1500) + Math.sin(T + i) * 10;
      const y = railY(x) - 60 - q * 620;
      o.strokeStyle = rgba("#e6fbf4", 0.5 * (1 - q));
      o.beginPath();
      o.arc(x, y, 3 + (i % 4) * 2, 0, 7);
      o.stroke();
    }
    o.restore();
    o.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
  }

  // 地底：地震波一圈一圈傳出來
  private quake(T: number, now: number, view: { x: number; y: number }) {
    if (view.x + this.VW < STOP_X[5] - 1700) return;
    const { ctx: o } = this;
    const wave = (x: number, y: number, r: number, a: number) => {
      if (a <= 0.01) return;
      o.beginPath();
      o.arc(x, y, r, 0, 7);
      o.lineWidth = 7;
      o.strokeStyle = rgba("#ffd08a", a * 0.75);
      o.stroke();
      o.beginPath();
      o.arc(x, y, r * 0.58, 0, 7);
      o.lineWidth = 12;
      o.strokeStyle = rgba("#ff7d4a", a * 0.55);
      o.stroke();
    };
    const hx = STOP_X[5] + 620;
    const hy = 1330;
    for (let i = 0; i < 3; i++) {
      const q = (T * 0.13 + i / 3) % 1;
      wave(hx, hy, 60 + q * 1500, (1 - q) ** 1.6 * smooth(0, 0.06, q));
    }
    const g = o.createRadialGradient(hx, hy, 0, hx, hy, 170);
    g.addColorStop(0, rgba("#fff0c4", 0.95));
    g.addColorStop(0.15, rgba("#ffb45e", 0.7));
    g.addColorStop(1, rgba("#ff7d4a", 0));
    o.fillStyle = g;
    o.fillRect(hx - 170, hy - 170, 340, 340);
    this.taps.forEach((p) => {
      const q = (now - p.t) / 3400;
      if (q < 1) wave(p.x, p.y, q * 1300, (1 - q) ** 1.4);
    });
  }

  private ripples(now: number, c: { x: number; y: number }) {
    if (toOld(c.x) < 10800 || toOld(c.x) > 13600) return;
    const { ctx: o } = this;
    const k = this.s * this.dpr;
    o.setTransform(k, 0, 0, k, (this.VW / 2 - c.x) * k, (this.ay * this.VH - c.y) * k);
    this.taps.forEach((p) => {
      const q = (now - p.t) / 1700;
      if (q >= 1) return;
      for (let i = 0; i < 9; i++) {
        o.strokeStyle = rgba("#eafcf5", 0.8 * (1 - q));
        o.lineWidth = 2.4;
        o.beginPath();
        o.arc(p.x + Math.sin(i * 2.4) * 44 * (0.4 + q) + Math.sin(q * 9 + i) * 6, p.y - q * (150 + i * 34), 4 + (i % 4) * 3, 0, 7);
        o.stroke();
      }
    });
  }

  // 月台的鐘走的是台北時間
  private clock(c: { x: number; y: number }) {
    const { ctx: o, VW, VH } = this;
    const k = this.s * this.dpr;
    const x = VW / 2 - c.x + 735;
    const roof = this.nav / this.s + 16;
    const y = roof + 150;
    if (x < -80 || x > VW + 80) return;
    o.setTransform(k, 0, 0, k, x * k, y * k);
    o.fillStyle = "#34436f";
    o.fillRect(-4, roof - y, 8, y - roof - 40);
    o.fillStyle = "#0a1130";
    o.beginPath(); o.arc(0, 0, 50, 0, 7); o.fill();
    o.fillStyle = "#f6ebd2";
    o.beginPath(); o.arc(0, 0, 41, 0, 7); o.fill();
    const d = new Date(Date.now() + 8 * 3600e3);
    const m = d.getUTCMinutes() + d.getUTCSeconds() / 60;
    const h = (d.getUTCHours() % 12) + m / 60;
    o.lineCap = "round";
    const hand = (a: number, l: number, w: number, col: string) => {
      o.strokeStyle = col;
      o.lineWidth = w;
      o.beginPath();
      o.moveTo(0, 0);
      o.lineTo(Math.sin(a) * l, -Math.cos(a) * l);
      o.stroke();
    };
    hand((h / 12) * 6.2832, 20, 6, "#141d3f");
    hand((m / 60) * 6.2832, 31, 4.5, "#141d3f");
    hand((d.getUTCSeconds() / 60) * 6.2832, 33, 1.8, "#e0632f");
  }
}
