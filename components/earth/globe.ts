// 今日地球的畫：整頁一張世界地圖，鏡頭跟著火車從一個事件開到下一個事件。夜晚的那一半照現在的太陽位置算。
import land from "@/data/earth/world-land.json";
import plates from "@/data/earth/plates.json";
import { Brush, type Sprite, canvasOf, ctxOf, mix, rgba, rng, sprite } from "@/components/home/rail/paint";
import { CAR, train } from "@/components/home/rail/scenes";
import { Stage } from "@/components/rail-page/stage";
import { DAY, TW, type Alert, type Natural, type Quake } from "./feeds";

const K = land.k; // 一度幾個單位
const MW = land.W;
const MH = land.H;
export const at = (lng: number, lat: number) => [(lng + 180) * K, (land.top - lat) * K] as const;
export type Show = { eq: boolean; nat: boolean; alert: boolean; plates: boolean };
export type Data = { quakes: Quake[]; nat: Natural[]; alerts: Alert[] };
export const DEPTH = { a: "#f0813a", b: "#f3c64e", c: "#4fc3b4" };
const depthC = (d: number) => (d < 70 ? DEPTH.a : d < 300 ? DEPTH.b : DEPTH.c);
const NATC: Record<string, string> = { wildfires: "#f0813a", severeStorms: "#8fd6cf", volcanoes: "#e0705c", seaLakeIce: "#cfe6ee", floods: "#7fa8d8" };

/** 太陽直射點（夠畫晨昏線用的近似） */
function sun(t: number) {
  const d = t / DAY + 2440587.5 - 2451545;
  const g = ((357.529 + 0.98560028 * d) * Math.PI) / 180;
  const l = ((280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI) / 180;
  const e = 0.4091;
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24) * 15;
  let lng = (ra * 180) / Math.PI - gmst;
  lng = ((((lng + 180) % 360) + 360) % 360) - 180;
  return { lng, dec };
}

export class Globe extends Stage {
  data: Data = { quakes: [], nat: [], alerts: [] };
  show: Show = { eq: true, nat: true, alert: true, plates: true };
  focus: { key: string; lng: number; lat: number } | null = null;
  z = 4; // 一個地圖單位幾個 CSS 像素
  cam = { x: 0, y: 0 };
  drag = { x: 0, y: 0 }; // 使用者把地圖拉開多少
  private map!: HTMLCanvasElement;
  private lit = 1;
  private mh = MH;
  private cars!: Sprite[];
  private pos = { x: 0, y: 0 };
  private trip: { x0: number; y0: number; x1: number; y1: number; t0: number; dur: number; bend: number } | null = null;
  private dir = 1;
  private born = false;
  constructor(c: HTMLCanvasElement, calm: boolean) {
    super(c, calm);
    this.dimColor = "8,20,42";
    this.dimTo = 0.5;
    [this.pos.x, this.pos.y] = at(TW.lng, TW.lat);
  }
  /** 牌子沒蓋住的地方的中心：火車停在這裡 */
  get mid(): [number, number] {
    return this.W < 860 ? [this.W * 0.5, this.H * 0.4] : [this.W * 0.32, this.H * 0.62];
  }
  bake() {
    const { W, H } = this;
    // 桌機看得到約 120 度寬；手機直的，看 70 度寬
    this.z = Math.max(W / ((W < 860 ? 62 : 128) * K), (H * 1.02) / MH);
    // 整張地圖先畫好；太大會吃光記憶體，所以限制總像素
    this.mh = MH + (H * 0.5) / this.z; // 南邊多畫一段海
    const { mh } = this;
    const full = MW * this.z * mh * this.z;
    this.lit = Math.min(this.k, Math.sqrt((W < 860 ? 7.5e6 : 13e6) / full));
    const q = this.z * this.lit;
    const c = canvasOf(Math.ceil(MW * q), Math.ceil(mh * q));
    this.map = c;
    const g = ctxOf(c);
    g.setTransform(q, 0, 0, q, 0, 0);
    // 顆粒要跟首頁一樣細：Brush 的 q 是顆粒大小，不是地圖倍率
    const b = new Brush(g, c.width, c.height, this.lit * 0.9, canvasOf(1, 1));
    const all = new Path2D();
    all.rect(0, 0, MW, mh);
    b.fill(all, b.grad([0, 0], [0, MH], [[0, "#3f7f98"], [0.45, "#2a6f8f"], [1, "#24557e"]]));
    const r = rng(6);
    for (let i = 0; i < 14; i++) {
      const x = r() * MW;
      const y = r() * mh;
      const s = 50 + r() * 90;
      const a = r() - 0.5;
      // 靠邊的多畫一份，左右才接得起來
      for (const X of [x - MW, x, x + MW]) {
        if (X < -s * 1.5 || X > MW + s * 1.5) continue;
        const p = new Path2D();
        p.ellipse(X, y, s * 1.5, s * 0.7, a, 0, 7);
        b.shade(p, b.rad([X, y], s * 1.5, [[0, rgba(i % 2 ? "#6fc0bd" : "#163f69", 0.42)], [1, rgba("#2a6f8f", 0)]]));
      }
    }
    const L = new Path2D(land.d);
    // 淺海：沿著海岸一圈亮的
    g.lineJoin = "round";
    g.lineCap = "round";
    for (const [w, a] of [[9, 0.12], [5, 0.2], [2.4, 0.4]]) b.line(L, rgba("#a9dccb", a), w);
    b.fill(L, b.grad([0, 0], [0, MH], [[0, "#e4dfcc"], [0.2, "#a9ac72"], [0.36, "#c9b070"], [0.5, "#7f9f62"], [0.62, "#c2a767"], [0.8, "#95a56c"], [1, "#dfe3dc"]]));
    b.line(L, "#8fa06b", 0.5);
    // 每塊陸地右下壓暗一點，有厚度
    g.save();
    g.clip(L);
    g.save();
    g.translate(-1.6, -1.8);
    b.line(L, rgba("#fff3cd", 0.35), 1.8);
    g.restore();
    for (let i = 0; i < 150; i++) {
      const x = r() * MW;
      const y = r() * MH;
      const s = 9 + r() * 24;
      const p = new Path2D();
      p.ellipse(x, y, s, s * 0.55, r() * 3, 0, 7);
      b.shades([p], b.rad([x, y], s, [[0, rgba(mix("#6b5a34", "#4f6a43", r()), 0.26)], [1, rgba("#6b5a34", 0)]]), [x - s, y - s, x + s, y + s]);
    }
    g.restore();
    b.film(0.8);
    const s = this.k * 0.27;
    const box: [number, number, number, number] = [-CAR / 2 - 8, -170, CAR + 30, 176];
    this.cars = [sprite(...box, s, train("head", false)), sprite(...box, s, train("car", false))];
  }
  private aim(x: number, y: number) {
    const [mx, my] = this.mid;
    // 左右是接起來的；上面不能露出邊，下面是南冰洋，可以多捲一點
    return { x: x * this.z - mx, y: Math.min(this.low, Math.max(0, y * this.z - my)) };
  }
  private get low() {
    return MH * this.z - this.H + this.H * 0.5;
  }
  go(f: { key: string; lng: number; lat: number } | null) {
    if (!f || f.key === this.focus?.key) return;
    this.focus = f;
    this.drag = { x: 0, y: 0 };
    let [x1, y1] = at(f.lng, f.lat);
    const { x, y } = this.pos;
    // 走近的那一邊（可以跨過換日線）
    x1 += Math.round((x - x1) / MW) * MW;
    const d = Math.hypot(x1 - x, y1 - y);
    if (this.calm || d < 0.5) {
      this.pos = { x: x1, y: y1 };
      this.trip = null;
      this.poke();
      return;
    }
    this.trip = { x0: x, y0: y, x1, y1, t0: this.t, dur: Math.min(3.6, 1.5 + d / 130), bend: Math.min(46, d * 0.16) };
    if (Math.abs(x1 - x) > 1) this.dir = x1 > x ? 1 : -1;
  }
  get moving() {
    return !!this.trip;
  }
  private way(u: number) {
    const p = this.trip!;
    const [mx, my] = [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2 - p.bend * 2];
    const v = 1 - u;
    return [v * v * p.x0 + 2 * v * u * mx + u * u * p.x1, v * v * p.y0 + 2 * v * u * my + u * u * p.y1] as const;
  }
  paint(dt: number) {
    const { o, W, H, z, t, k } = this;
    let u = 1;
    if (this.trip) {
      u = Math.min(1, (t - this.trip.t0) / this.trip.dur);
      const e = u * u * (3 - 2 * u);
      const [x, y] = this.way(e);
      this.pos = { x, y };
    }
    const want = this.aim(this.pos.x, this.pos.y);
    want.x += this.drag.x;
    want.y = Math.min(this.low, Math.max(0, want.y + this.drag.y));
    const f = this.born && !this.calm ? Math.min(1, dt * 5) : 1;
    this.born = true;
    this.cam.x += (want.x - this.cam.x) * f;
    this.cam.y += (want.y - this.cam.y) * f;
    const { x: cx, y: cy } = this.cam;
    const q = z * this.lit;
    const wide = MW * z;
    // 畫面上看得到的是第幾份地圖（最多兩份）
    const copies: number[] = [];
    for (let i = Math.floor(cx / wide); i * wide - cx < W; i++) copies.push(i * wide);
    o.fillStyle = "#24557e";
    o.fillRect(0, 0, W, H);
    for (const m of copies) {
      const l = Math.max(0, cx - m);
      const r = Math.min(wide, cx - m + W);
      const h = Math.min(H, this.mh * z - cy);
      if (r > l && h > 0) o.drawImage(this.map, (l / z) * q, (cy / z) * q, ((r - l) / z) * q, (h / z) * q, l + m - cx, 0, r - l + 0.5, h);
    }

    const now = Date.now();
    const raw = (x: number, y: number) => [x * z - cx, y * z - cy] as const;
    // 點：換到離畫面中間最近的那一份
    const S = (x: number, y: number) => {
      const a = x * z - cx;
      return [a - Math.round((a - W / 2) / wide) * wide, y * z - cy] as const;
    };
    const on = (x: number, y: number) => x > -60 && x < W + 60 && y > -60 && y < H + 60;
    // 夜晚：太陽照不到的那一半
    const sn = sun(now);
    const night = (alt: number, m: number) => {
      o.beginPath();
      const up = sn.dec < 0; // 北半球冬天：夜晚在上面
      for (let l = -180; l <= 180; l += 3) {
        const h = ((l - sn.lng) * Math.PI) / 180;
        // sin(alt) = sin φ sin δ + cos φ cos δ cos h
        const A = Math.sin(sn.dec);
        const B = Math.cos(sn.dec) * Math.cos(h);
        const R = Math.hypot(A, B);
        const ph = Math.atan2(B, A);
        const c = Math.max(-1, Math.min(1, Math.sin(alt) / R));
        let lat = up ? Math.PI - Math.asin(c) - ph : Math.asin(c) - ph;
        lat = Math.atan2(Math.sin(lat), Math.cos(lat));
        const [px, sy] = raw(...at(l, Math.max(-90, Math.min(90, (lat * 180) / Math.PI))));
        const sx = px + m;
        if (l === -180) o.moveTo(sx, sy);
        else o.lineTo(sx, sy);
      }
      const e = up ? -cy - 400 : MH * z - cy + 400;
      o.lineTo(wide - cx + m, e);
      o.lineTo(-cx + m, e);
      o.closePath();
      o.fill();
    };
    // 晨昏線往夜裡分三階變深；用色彩增值，顏色才不會變灰
    o.globalCompositeOperation = "multiply";
    o.fillStyle = "#d2d3f3";
    for (const m of copies) for (const a of [0, -0.105, -0.21]) night(a, m);
    o.globalCompositeOperation = "source-over";

    if (this.show.plates) for (const m of copies) {
      o.save();
      o.translate(m - cx, -cy);
      o.scale(z, z);
      o.lineWidth = 1.7 / z;
      o.setLineDash([5 / z, 5 / z]);
      o.strokeStyle = "rgba(255,240,208,.6)";
      o.stroke((this.pl ??= new Path2D(plates.d)));
      o.restore();
    }
    const dot = (x: number, y: number, r: number, c: string) => {
      o.beginPath();
      o.arc(x, y, r, 0, 7);
      o.fillStyle = c;
      o.fill();
      o.lineWidth = 2;
      o.strokeStyle = "rgba(23,24,40,.75)";
      o.stroke();
    };
    {
      const [x, y] = S(...at(TW.lng, TW.lat));
      o.font = "900 15px 'Noto Sans TC','PingFang TC',sans-serif";
      o.lineJoin = "round";
      o.lineWidth = 4;
      o.strokeStyle = "rgba(23,24,42,.8)";
      o.strokeText("台灣", x + 9, y + 5);
      o.fillStyle = "#fffaf0";
      o.fillText("台灣", x + 9, y + 5);
    }
    if (this.show.nat)
      for (const n of this.data.nat) {
        const [x, y] = S(...at(n.lng, n.lat));
        if (!on(x, y)) continue;
        const c = NATC[n.cat] ?? "#f3c64e";
        if (n.track.length > 1) {
          o.beginPath();
          n.track.forEach((p, i) => {
            const [a0, b] = S(...at(p[0], p[1]));
            const a = a0 - Math.round((a0 - x) / wide) * wide;
            if (i) o.lineTo(a, b);
            else o.moveTo(a, b);
          });
          o.lineWidth = 2;
          o.strokeStyle = c;
          o.setLineDash([3, 5]);
          o.stroke();
          o.setLineDash([]);
        }
        // 小旗子
        o.fillStyle = "#17182a";
        o.fillRect(x - 1, y - 17, 2.4, 17);
        o.beginPath();
        o.moveTo(x + 1, y - 17);
        o.lineTo(x + 13, y - 12.5);
        o.lineTo(x + 1, y - 8);
        o.fillStyle = c;
        o.fill();
      }
    if (this.show.eq)
      for (const e of this.data.quakes) {
        const [x, y] = S(...at(e.lng, e.lat));
        if (!on(x, y)) continue;
        const r = 3.6 + (e.mag - 4.5) * 4.6;
        const c = depthC(e.depth);
        const age = (now - e.time) / DAY;
        // 一天內的地震還在往外盪
        if (age < 1 && !this.calm)
          for (let i = 0; i < 2; i++) {
            const w = (t * 0.42 + i * 0.5 + e.lng * 0.13 + 99) % 1;
            o.beginPath();
            o.arc(x, y, r + w * (18 + r * 2.4), 0, 7);
            o.lineWidth = 2.4;
            o.strokeStyle = rgba(c, 0.8 * (1 - w));
            o.stroke();
          }
        dot(x, y, r, c);
      }
    if (this.show.alert)
      for (const a of this.data.alerts) {
        const [x, y] = S(...at(a.lng, a.lat));
        if (!on(x, y)) continue;
        o.globalAlpha = a.current ? 1 : 0.5;
        o.beginPath();
        o.moveTo(x, y - 12);
        o.lineTo(x + 12, y + 9);
        o.lineTo(x - 12, y + 9);
        o.closePath();
        o.lineJoin = "round";
        o.lineWidth = 6;
        o.strokeStyle = "#17182a";
        o.stroke();
        o.lineWidth = 2;
        o.fillStyle = a.level === "Red" ? "#e0453a" : "#f0a03a";
        o.fill();
        o.fillStyle = "#17182a";
        o.fillRect(x - 1.5, y - 5, 3, 8);
        o.fillRect(x - 1.5, y + 4.4, 3, 3);
        o.globalAlpha = 1;
      }
    // 開過來的鐵軌
    if (this.trip) {
      const p = this.trip;
      const a = raw(p.x0, p.y0);
      const c = raw((p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2 - p.bend * 2);
      const b = raw(p.x1, p.y1);
      const line = (w: number, s: string, dash: number[] = []) => {
        o.beginPath();
        o.moveTo(...a);
        o.quadraticCurveTo(...c, ...b);
        o.lineWidth = w;
        o.setLineDash(dash);
        o.strokeStyle = s;
        o.stroke();
        o.setLineDash([]);
      };
      line(9, "rgba(23,24,42,.85)");
      line(5, "#fffaf0", [9, 9]);
    }
    if (this.focus) {
      const [x, y] = raw(this.pos.x, this.pos.y);
      if (u >= 1) {
        const w = this.calm ? 0.5 : (t * 0.5) % 1;
        o.beginPath();
        o.arc(x, y, 20 + w * 34, 0, 7);
        o.lineWidth = 4;
        o.strokeStyle = `rgba(255,250,240,${0.9 * (1 - w)})`;
        o.stroke();
      }
      // 火車：車底在鐵軌上，照著路的斜度
      let ang = 0;
      if (this.trip && u < 1) {
        const e = u * u * (3 - 2 * u);
        const [x2, y2] = this.way(Math.min(1, e + 0.02));
        const [x3, y3] = this.way(Math.max(0, e - 0.02));
        ang = Math.atan2(y2 - y3, Math.abs(x2 - x3) || 0.001);
        ang = Math.max(-0.6, Math.min(0.6, ang));
      }
      const s = 0.27;
      o.save();
      o.setTransform(k * this.dir, 0, 0, k, x * k, (y - (u < 1 ? 0 : 9)) * k);
      o.rotate(ang);
      for (let i = 1; i >= 0; i--) {
        const c = this.cars[i ? 1 : 0];
        o.drawImage(c.c, c.x * s - i * CAR * s, c.y * s, c.w * s, c.h * s);
      }
      o.restore();
    }
    if (this.trip && u >= 1) this.trip = null;
  }
  private pl?: Path2D;
  /** 點到哪個事件 */
  hit(x: number, y: number) {
    let best = "";
    let bd = matchMedia("(pointer: coarse)").matches ? 32 : 20;
    const t = (key: string, lng: number, lat: number, dy = 0) => {
      const [a, b] = at(lng, lat);
      const w = MW * this.z;
      const dx = a * this.z - this.cam.x - x;
      const d = Math.hypot(dx - Math.round(dx / w) * w, b * this.z - this.cam.y - y + dy);
      if (d < bd) [bd, best] = [d, key];
    };
    if (this.show.nat) this.data.nat.forEach((n) => t(`nat:${n.id}`, n.lng, n.lat, -9));
    if (this.show.eq) this.data.quakes.forEach((n) => t(`eq:${n.id}`, n.lng, n.lat));
    if (this.show.alert) this.data.alerts.forEach((n) => t(`alert:${n.id}`, n.lng, n.lat));
    return best || null;
  }
}
