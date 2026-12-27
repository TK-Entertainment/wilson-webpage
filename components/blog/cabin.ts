// 車廂裡面：牆、窗框、座椅、小桌（畫一次），和會跟著車晃的吊環、茶杯（每一格畫）
import { Brush, type Ctx, type Pt, canvasOf, clamp, ctxOf, mix, poly, rgba } from "@/components/home/rail/paint";

export type Room = {
  W: number;
  H: number;
  win: { x: number; y: number; w: number; h: number };
  /** 腰線：上面是牆，下面是深藍的護板 */
  belt: number;
  /** 一單位幾個 CSS 像素 */
  k: number;
  tall: boolean;
  dark: boolean;
};

const box = (x: number, y: number, w: number, h: number, r: number) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const ink = (dark: boolean) =>
  dark
    ? { wall: "#33406c", wall2: "#222c52", shade: "#0d1430", low: "#141b38", rail: "#8792b0", rim: "#66739a", seat: "#24407a", wood: "#8f5f38" }
    : { wall: "#f0e5cb", wall2: "#dfcfa9", shade: "#8a6f45", low: "#26304f", rail: "#a9b0bd", rim: "#c3c6c8", seat: "#2f5590", wood: "#b9804b" };

export function paintRoom(cv: HTMLCanvasElement, m: Room, dpr: number) {
  const { W, H, win: w, belt, k, tall } = m;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = ctxOf(cv);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = new Brush(c, cv.width, cv.height, dpr, canvasOf(1, 1));
  const I = ink(m.dark);

  // 牆，光從窗戶過來，越遠越暗
  b.fill(box(0, 0, W, belt + 2, 0), b.grad([0, 0], [0, belt], [[0, I.wall], [1, I.wall2]]));
  const cx = w.x + w.w / 2;
  b.shade(box(0, 0, W, belt, 0), b.rad([cx, w.y + w.h / 2], Math.max(W, H) * 0.95, [[0.35, rgba(I.shade, 0)], [1, rgba(I.shade, 0.55)]]));
  // 天花板的弧
  b.shade(box(0, 0, W, 90 * k, 0), b.grad([0, 0], [0, 90 * k], [[0, rgba(I.shade, 0.38)], [1, rgba(I.shade, 0)]]));
  // 牆板的接縫
  if (!tall) {
    const x = w.x + w.w + 44 * k;
    b.fill(box(x, 0, 2 * k, belt, 0), rgba(I.shade, 0.3));
    b.fill(box(x + 2 * k, 0, 1.5 * k, belt, 0), rgba("#ffffff", m.dark ? 0.08 : 0.5));
  }

  // 護板：深藍，上面一條橘線（跟火車外面同一條）
  b.fill(box(0, belt, W, H - belt, 0), b.grad([0, belt], [0, H], [[0, I.low], [1, mix(I.low, "#0a1022", 0.5)]]));
  b.fill(box(0, belt, W, 7 * k, 0), "#e2782d");
  b.shade(box(0, belt + 7 * k, W, 34 * k, 0), b.grad([0, belt + 7 * k], [0, belt + 41 * k], [[0, rgba("#050a1c", 0.7)], [1, rgba("#050a1c", 0)]]));

  // 窗框
  const R = 30 * k;
  const f = 15 * k;
  const out = box(w.x - f, w.y - f, w.w + 2 * f, w.h + 2 * f, R + f);
  b.shade(box(w.x - f - 12 * k, w.y - f - 4 * k, w.w + 2 * f + 24 * k, w.h + 2 * f + 26 * k, R + f), rgba(I.shade, 0.5));
  b.fill(out, b.grad([w.x, w.y - f], [w.x, w.y + w.h + f], [[0, mix(I.rim, "#ffffff", 0.35)], [0.5, I.rim], [1, mix(I.rim, I.shade, 0.35)]]));
  b.fill(box(w.x - 4 * k, w.y - 4 * k, w.w + 8 * k, w.h + 8 * k, R + 4 * k), "#141a30");
  c.save();
  c.globalCompositeOperation = "destination-out";
  b.fill(box(w.x, w.y, w.w, w.h, R), "#000");
  c.restore();

  // 玻璃上的反光、拉到一半的遮陽簾
  c.save();
  c.clip(box(w.x, w.y, w.w, w.h, R));
  const g = (x: number, d: number): Pt[] => [[x, w.y], [x + d, w.y], [x + d - w.h * 0.62, w.y + w.h], [x - w.h * 0.62, w.y + w.h]];
  b.fill(poly(g(w.x + w.w * 0.86, 64 * k)), rgba("#ffffff", 0.055));
  b.fill(poly(g(w.x + w.w * 0.95, 20 * k)), rgba("#ffffff", 0.05));
  const bh = (tall ? 20 : 46) * k;
  const cloth = box(w.x, w.y, w.w, bh, 0);
  b.fill(cloth, m.dark ? "#a98a4f" : "#d9b56a");
  for (let x = w.x; x < w.x + w.w; x += 13 * k) b.fill(box(x, w.y, 2 * k, bh, 0), rgba("#7d5a22", 0.16));
  b.shade(cloth, b.grad([0, w.y], [0, w.y + bh], [[0, rgba("#5d3d16", 0.7)], [1, rgba("#5d3d16", 0.05)]]));
  b.fill(box(w.x, w.y + bh, w.w, 7 * k, 0), "#8b93a6");
  b.fill(box(w.x, w.y + bh, w.w, 2 * k, 0), "#d8dde6");
  b.fill(box(cx - 26 * k, w.y + bh + 5 * k, 52 * k, 8 * k, 3 * k), "#5f6880");
  c.restore();

  // 座椅：左邊一張、右邊一張，面對面
  if (!tall) {
    const seat = (x: number, d: 1 | -1) => {
      const top = belt - 262 * k;
      const X = (v: number) => x + d * v * k;
      // 方正的高背椅，後面還靠著另一張（背對背），所以很寬
      const y = top + 34 * k;
      const back = (dx: number, dy: number, w1: number) => {
        const p = new Path2D();
        p.moveTo(X(dx - w1), H + 10);
        p.lineTo(X(dx - w1), y + dy + 16 * k);
        p.quadraticCurveTo(X(dx - w1), y + dy, X(dx - w1 + 16), y + dy);
        p.lineTo(X(dx - 20), y + dy);
        p.quadraticCurveTo(X(dx - 2), y + dy, X(dx), y + dy + 20 * k);
        p.lineTo(X(dx + 26), belt + 66 * k);
        p.lineTo(X(dx + 26), H + 10);
        p.closePath();
        return p;
      };
      const p = back(56, 0, 150);
      b.fill(p, b.grad([X(-94), 0], [X(90), 0], [[0, mix(I.seat, "#0c1838", 0.6)], [0.42, mix(I.seat, "#0c1838", 0.35)], [0.46, I.seat], [1, mix(I.seat, "#ffffff", 0.1)]]));
      b.shade(p, b.grad([0, y], [0, H], [[0, rgba("#081230", 0)], [1, rgba("#081230", 0.75)]]));
      // 兩張椅背中間的縫
      b.fill(poly([[X(-14), y], [X(-9), y], [X(-3), H], [X(-8), H]]), rgba("#060d26", 0.75));
      // 坐墊
      const cu = new Path2D();
      cu.moveTo(X(72), belt + 62 * k);
      cu.lineTo(X(196), belt + 54 * k);
      cu.quadraticCurveTo(X(222), belt + 54 * k, X(220), belt + 78 * k);
      cu.lineTo(X(214), belt + 118 * k);
      cu.lineTo(X(72), belt + 118 * k);
      cu.closePath();
      b.fill(cu, b.grad([0, belt + 54 * k], [0, belt + 118 * k], [[0, mix(I.seat, "#ffffff", 0.16)], [1, mix(I.seat, "#0c1838", 0.3)]]));
      const leg = poly([[X(72), belt + 118 * k], [X(188), belt + 118 * k], [X(176), H + 10], [X(72), H + 10]]);
      b.fill(leg, "#101833");
      b.shade(leg, b.grad([X(188), 0], [X(72), 0], [[0, rgba("#3d4c7c", 0.6)], [1, rgba("#3d4c7c", 0)]]));
      // 椅頭巾：窄窄一條，蓋過椅背上緣
      const h = poly([[X(-4), y - 3 * k], [X(62), y - 3 * k], [X(66), y + 74 * k], [X(4), y + 74 * k]]);
      c.save();
      c.clip(p);
      b.fill(h, m.dark ? "#b9bccb" : "#f7f1e2");
      b.shade(h, b.grad([X(60), 0], [X(0), 0], [[0, rgba("#5a6286", 0)], [1, rgba("#5a6286", 0.5)]]), p);
      b.fill(poly([[X(2), y + 66 * k], [X(66), y + 66 * k], [X(66), y + 69 * k], [X(2), y + 69 * k]]), "#e2782d");
      c.restore();
      const edge = new Path2D();
      edge.moveTo(X(84), belt + 62 * k);
      edge.lineTo(X(196), belt + 55 * k);
      b.line(edge, rgba("#ffffff", 0.2), 3 * k);
    };
    seat(w.x - f - 48 * k, 1);
    seat(w.x + w.w + f + 14 * k, -1);
  }

  // 小桌
  const t = table(m);
  b.shade(box(t.x + 10 * k, t.y + 14 * k, t.w - 20 * k, 40 * k, 8 * k), b.grad([0, t.y], [0, t.y + 54 * k], [[0, rgba("#050a1c", 0.85)], [1, rgba("#050a1c", 0)]]));
  const top = box(t.x, t.y, t.w, 20 * k, 7 * k);
  b.fill(top, b.grad([0, t.y], [0, t.y + 20 * k], [[0, mix(I.wood, "#ffe9c4", 0.4)], [0.3, I.wood], [1, mix(I.wood, "#3a1f0e", 0.45)]]));
  b.shade(top, b.grad([t.x, 0], [t.x + t.w, 0], [[0, rgba("#4a2812", 0.5)], [0.5, rgba("#4a2812", 0)], [1, rgba("#4a2812", 0.5)]]));

  // 吊環的橫桿
  if (!tall) {
    const y = pole(m);
    b.fill(box(0, y, W, 8 * k, 0), b.grad([0, y], [0, y + 8 * k], [[0, mix(I.rail, "#ffffff", 0.6)], [0.5, I.rail], [1, mix(I.rail, I.shade, 0.6)]]));
  }
  b.film();
}

const pole = (m: Room) => m.win.y - 46 * m.k;
const table = ({ win: w, belt, k, tall }: Room) =>
  tall ? { x: w.x + w.w - 152 * k, y: belt - 16 * k, w: 132 * k } : { x: w.x + w.w / 2 - 190 * k, y: belt - 18 * k, w: 380 * k };

// 會動的：a＝晃動角度、slope＝茶面傾斜、tea＝剩多少茶（0–1）
export function drawLive(o: Ctx, m: Room, dpr: number, T: number, a: number, slope: number, tea: number) {
  const { W, H, win: w, k, tall, dark } = m;
  o.setTransform(dpr, 0, 0, dpr, 0, 0);
  o.clearRect(0, 0, W, H);
  if (!tall) {
    const y = pole(m) + 4 * k;
    for (let i = 0; i < 4; i++) {
      o.save();
      o.translate(w.x + w.w * (0.14 + i * 0.24), y);
      o.rotate(a * (1 + (i % 2) * 0.16));
      o.fillStyle = dark ? "#8f7448" : "#c9a263";
      o.fillRect(-5 * k, -6 * k, 10 * k, 66 * k);
      o.fillStyle = rgba("#6d4a1c", 0.35);
      o.fillRect(1 * k, -6 * k, 4 * k, 66 * k);
      o.fillStyle = "#6f7890";
      o.beginPath();
      o.roundRect(-9 * k, -9 * k, 18 * k, 13 * k, 3 * k);
      o.fill();
      o.lineWidth = 7 * k;
      o.strokeStyle = dark ? "#c9cbd6" : "#f8f4e8";
      o.beginPath();
      o.arc(0, 82 * k, 23 * k, 0, 7);
      o.stroke();
      o.lineWidth = 2 * k;
      o.strokeStyle = rgba("#5a6286", 0.45);
      o.beginPath();
      o.arc(0, 82 * k, 20 * k, 0.4, 2.8);
      o.stroke();
      o.restore();
    }
  }

  // 玻璃杯裝的熱茶
  const t = table(m);
  const z = tall ? k * 0.72 : k;
  o.save();
  o.translate(t.x + t.w * (tall ? 0.5 : 0.5), t.y);
  o.scale(z, z);
  const top = -98;
  const glass = new Path2D("M-37,-98 L-30,-6 Q-29,0 -22,0 L22,0 Q29,0 30,-6 L37,-98 Z");
  o.lineWidth = 8;
  o.strokeStyle = rgba("#eef4f2", 0.72);
  o.beginPath();
  o.moveTo(35, -80);
  o.bezierCurveTo(70, -84, 68, -24, 31, -28);
  o.stroke();
  o.fillStyle = rgba("#ffffff", 0.2);
  o.fill(glass);
  const lv = -8 - clamp(tea) * 70;
  const d = clamp(slope, -0.42, 0.42) * 38;
  o.save();
  o.clip(glass);
  if (tea > 0.01) {
    const g = o.createLinearGradient(0, lv, 0, 0);
    g.addColorStop(0, rgba("#e79a3c", 0.93));
    g.addColorStop(1, rgba("#a94f1c", 0.96));
    o.fillStyle = g;
    o.beginPath();
    o.moveTo(-44, lv - d);
    o.quadraticCurveTo(0, lv + Math.sin(T * 5) * Math.min(5, Math.abs(d) * 0.4), 44, lv + d);
    o.lineTo(44, 4);
    o.lineTo(-44, 4);
    o.fill();
    o.lineWidth = 3;
    o.strokeStyle = rgba("#ffdf9e", 0.9);
    o.beginPath();
    o.moveTo(-44, lv - d);
    o.quadraticCurveTo(0, lv, 44, lv + d);
    o.stroke();
  }
  // 杯底
  o.fillStyle = rgba("#ffffff", 0.35);
  o.fillRect(-40, -6, 80, 6);
  o.restore();
  o.fillStyle = rgba("#ffffff", 0.5);
  o.fill(new Path2D("M-28,-88 L-22,-88 L-17,-14 L-21,-14 Z"));
  o.lineWidth = 3;
  o.strokeStyle = rgba("#ffffff", 0.75);
  o.stroke(glass);
  // 熱氣：茶越少越淡
  o.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const p = (T * 0.16 + i / 3) % 1;
    o.strokeStyle = rgba("#fffaf0", 0.42 * Math.sin(p * Math.PI) * clamp(tea * 1.4));
    o.lineWidth = 7 + p * 9;
    const x = (i - 1) * 15 - a * 120 * p;
    const y = top - 8 - p * 74;
    o.beginPath();
    o.moveTo(x + Math.sin(T + i) * 5, y);
    o.bezierCurveTo(x + 13, y - 14, x - 13, y - 26, x + Math.sin(T * 0.8 + i * 2) * 9, y - 42);
    o.stroke();
  }
  o.restore();
}

// 窗外的光照進來：每一站車廂染上的顏色（正片疊底）
const TINT: [number, string][] = [
  [0, "#7f8cc4"], [0.3, "#7f8cc4"], [0.5, "#f6efdf"], [1, "#fffaf0"], [1.5, "#fdf0d8"], [2, "#ecd2ac"],
  [2.5, "#c9dcd2"], [2.8, "#7cc3c4"], [3.2, "#6fb4c4"], [3.6, "#f1dcc0"], [4, "#ffdcb4"], [4.5, "#ffd9b8"], [4.8, "#dc9d80"], [5, "#d08a70"],
];
export function tint(u: number) {
  const i = Math.max(1, TINT.findIndex(([x]) => x >= u));
  const [a, b] = [TINT[i - 1], TINT[i]];
  return mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]));
}
