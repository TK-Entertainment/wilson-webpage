// 車廂：首頁那列車的內裝。上半米白、一條橘線、下半深藍，跟車身同色，用同一套顆粒筆刷現畫。
import { Brush, canvasOf, clamp, ctxOf, mix, rgba } from "@/components/home/rail/paint";

const DAY = { wall: "#f3ecdb", low: "#e2d5b9", ledge: "#fbf6e9", edge: "#cdbd9c", rim: "#26356a", shade: "#8a7550", glow: "#fffaf0", band: "#22305f", bandLow: "#182349" };
const NIGHT = { wall: "#2a3869", low: "#1d2850", ledge: "#44548a", edge: "#18214a", rim: "#0f1736", shade: "#0a102b", glow: "#ffe2a6", band: "#151d40", bandLow: "#0e1430" };

// 沿線的光：窗外照進來的顏色
const LIGHT: [number, string][] = [
  [0, "#2c3f86"], [0.4, "#2c3f86"], [0.55, "#fff0d6"], [1, "#fff0d2"], [1.5, "#ffe6bd"], [2, "#f3cd9a"], [2.45, "#b9cfc4"],
  [2.8, "#3f9fae"], [3.2, "#3793ab"], [3.6, "#ffd3a0"], [4, "#ffb984"], [4.5, "#ffb183"], [4.8, "#b4503a"], [5, "#a8462f"],
];
export function lightAt(at: number) {
  const u = Math.round(at * 50) / 50;
  const i = Math.max(1, LIGHT.findIndex(([x]) => x >= u));
  const [a, b] = [LIGHT[i - 1], LIGHT[i]];
  return mix(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0])));
}

function brush(cv: HTMLCanvasElement) {
  const q = Math.min(devicePixelRatio || 1, 2);
  const [w, h] = [cv.clientWidth, cv.clientHeight];
  cv.width = Math.round(w * q);
  cv.height = Math.round(h * q);
  const c = ctxOf(cv);
  c.setTransform(q, 0, 0, q, 0, 0);
  return { b: new Brush(c, cv.width, cv.height, q, canvasOf(1, 1)), w, h };
}
const box = (x: number, y: number, w: number, h: number, r = 0) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const oval = (x: number, y: number, rx: number, ry: number) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  return p;
};

type Box = { x: number; y: number; w: number; h: number };
/** win：窗戶；band：下半深藍從哪裡開始；ledge：窗台厚度；r：窗角 */
export function drawWall(cv: HTMLCanvasElement, win: Box, band: number, r: number, night: boolean) {
  const C = night ? NIGHT : DAY;
  const { b, w, h } = brush(cv);
  const all = box(0, 0, w, h);
  b.fill(all, C.wall);
  // 天花板的燈從上面照下來，越往下越暗
  b.shade(all, b.grad([0, 0], [0, band], [[0, rgba(C.low, 0)], [0.45, rgba(C.low, 0.25)], [1, rgba(C.low, 1)]]));
  const cx = win.x + win.w / 2;
  b.shade(all, b.rad([cx, -h * 0.1], win.w * 0.62, [[0, rgba(C.glow, night ? 0.5 : 0.95)], [1, rgba(C.glow, 0)]]));
  // 窗框：外圈凹下去一道，再一圈深藍膠條
  const g = Math.max(9, win.w * 0.018);
  const out = box(win.x - g * 2, win.y - g * 2, win.w + g * 4, win.h + g * 4, r + g * 2);
  // 影子只往下拖，一層比一層淡
  for (const [d, a] of [[2.2, 0.12], [1.5, 0.16], [0.8, 0.2]]) b.shade(box(win.x - g * 1.8, win.y + g * d, win.w + g * 3.6, win.h + g * 2, r + g * 2), rgba(C.shade, a));
  b.fill(out, C.ledge);
  b.shade(out, b.grad([0, win.y - g * 2], [0, win.y + win.h * 0.5], [[0, rgba(C.shade, 0.3)], [0.2, rgba(C.shade, 0.1)], [1, rgba(C.shade, 0)]]));
  b.fill(box(win.x - g * 0.7, win.y - g * 0.7, win.w + g * 1.4, win.h + g * 1.4, r + g * 0.7), C.rim);
  // 下半部深藍，橘線一路拉到底，跟車身一樣
  const line = Math.max(6, h * 0.011);
  b.shade(box(0, band - line - 26, w, 26), b.grad([0, band - line - 26], [0, band - line], [[0, rgba(C.shade, 0)], [1, rgba(C.shade, 0.35)]]));
  b.fill(box(0, band - line, w, line), "#e8923f");
  b.shade(box(0, band - line, w, line), b.grad([0, 0], [w, 0], [[0, rgba("#a94f1c", 0.1)], [1, rgba("#a94f1c", 0.75)]]));
  const low = box(0, band, w, h - band);
  b.fill(low, C.band);
  b.shade(low, b.grad([0, band], [0, h], [[0, rgba(C.bandLow, 0)], [1, rgba(C.bandLow, 1)]]));
  b.shade(low, b.rad([cx, band], win.w * 0.7, [[0, rgba("#6f86c4", 0.42)], [1, rgba("#6f86c4", 0)]]));
  b.film(0.8);
}

// 拉到一半的遮光簾
export function drawBlind(cv: HTMLCanvasElement, night: boolean) {
  const C = night ? NIGHT : DAY;
  const { b, w, h } = brush(cv);
  const y = h - 16;
  const cloth = box(0, 0, w, y);
  b.shade(box(0, y, w, 16), b.grad([0, y], [0, h], [[0, rgba("#0d1533", 0.5)], [1, rgba("#0d1533", 0)]]));
  b.fill(cloth, night ? "#5a699c" : "#f0dfbd");
  const n = Math.max(3, Math.round(y / 13));
  for (let i = 0; i < n; i++) {
    const t = (i * y) / n;
    b.shade(box(0, t, w, y / n), b.grad([0, t], [0, t + y / n], [[0, rgba(C.shade, 0)], [1, rgba(C.shade, 0.55)]]));
  }
  b.fill(box(0, y - 6, w, 6), C.rim);
  b.fill(box(w / 2 - 24, y - 6, 48, 13, 6), "#e8923f");
  b.film(0.8);
}

// 窗台上的一杯茶。level：剩幾分（0–1）
export function drawTea(cv: HTMLCanvasElement, level: number, night: boolean) {
  const { b, w, h } = brush(cv);
  const s = w / 120;
  b.c.scale(s, s);
  const H = h / s;
  const C = night ? NIGHT : DAY;
  const [x, top, bot, R, r] = [52, H - 92, H - 12, 27, 23];
  // 影子往右拖
  b.shade(oval(74, bot + 2, 44, 7), b.grad([40, 0], [118, 0], [[0, rgba(C.shade, 0.95)], [1, rgba(C.shade, 0)]]));
  const glass = new Path2D();
  glass.moveTo(x - R, top);
  glass.lineTo(x - r, bot - 3);
  glass.ellipse(x, bot - 3, r, 5, 0, Math.PI, 0, true);
  glass.lineTo(x + R, top);
  glass.ellipse(x, top, R, 6, 0, 0, Math.PI);
  glass.closePath();
  b.fill(glass, rgba("#ffffff", 0.3));
  const l = clamp(level);
  if (l > 0.02) {
    const y = bot - 8 - l * 58;
    const k = (bot - y) / (bot - top);
    const m = r + (R - r) * k - 2.5;
    const tea = new Path2D();
    tea.moveTo(x - m, y);
    tea.lineTo(x - r + 2.5, bot - 6);
    tea.ellipse(x, bot - 6, r - 2.5, 4, 0, Math.PI, 0, true);
    tea.lineTo(x + m, y);
    tea.closePath();
    b.fill(tea, "#d9822e");
    b.shade(tea, b.grad([x - m, 0], [x + m, 0], [[0, rgba("#ffc56b", 0.9)], [0.45, rgba("#ffc56b", 0)], [0.55, rgba("#8d3b12", 0)], [1, rgba("#8d3b12", 0.85)]]));
    b.fill(oval(x, y, m, 4.6), "#f0a950");
  }
  // 杯套：車身的米白、橘線、深藍
  const by = bot - 34;
  const sleeve = new Path2D();
  sleeve.moveTo(x - 25.4, by);
  sleeve.ellipse(x, by, 25.4, 5, 0, Math.PI, 0, true);
  sleeve.lineTo(x + r, bot - 3);
  sleeve.ellipse(x, bot - 3, r, 5, 0, 0, Math.PI);
  sleeve.closePath();
  b.fill(sleeve, "#26356a");
  const stripe = new Path2D();
  stripe.ellipse(x, by + 10, 24.8, 5, 0, Math.PI, 0, true);
  b.c.save();
  b.c.clip(sleeve);
  b.line(stripe, "#e8923f", 4);
  b.c.restore();
  b.shade(sleeve, b.grad([x - 25, 0], [x + 25, 0], [[0, rgba("#8ea2da", 0.7)], [0.4, rgba("#8ea2da", 0)], [0.55, rgba("#0a102b", 0)], [1, rgba("#0a102b", 0.8)]]));
  const ear = new Path2D();
  ear.ellipse(x + 29, by + 13, 11, 11, 0, -1.9, 1.75);
  b.line(ear, "#26356a", 5);
  b.line(oval(x, top, R, 6), rgba("#ffffff", 0.85), 1.6);
  const shine = new Path2D();
  shine.moveTo(x - R + 7, top + 12);
  shine.lineTo(x - R + 8.6, by - 6);
  b.line(shine, rgba("#ffffff", 0.75), 3);
}

// 茶的熱氣
export function drawSteam(o: CanvasRenderingContext2D, W: number, H: number, T: number, level: number) {
  o.clearRect(0, 0, W, H);
  if (level < 0.06) return;
  for (let i = 0; i < 22; i++) {
    const p = (T * 0.11 + i / 22) % 1;
    const x = W / 2 + Math.sin(p * 5.2 + T * 0.5) * W * 0.13 * p + Math.sin(i * 2.4 + T * 0.3) * W * 0.05;
    const y = H * (1 - p);
    const r = W * (0.07 + p * 0.17);
    const a = 0.13 * Math.sin(Math.PI * Math.min(1, p * 1.15)) * clamp(level * 1.6);
    const g = o.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,250,240,${Math.max(0, a).toFixed(3)})`);
    g.addColorStop(1, "rgba(255,250,240,0)");
    o.fillStyle = g;
    o.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
