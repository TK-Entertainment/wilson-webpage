// 抽牌頁的背景：夜裡像鏡子的鹽湖。分三張圖：星空（會跟著牌轉）、夜裡的山和湖、天亮的山和湖
// 重畫：node scripts/tarot-lake/bake.mjs（輸出到 public/img/tarot-lake/）
import { Brush, canvasOf, ctxOf, curve, land, mix, poly, rgba, rng, type Pt } from "../../components/home/rail/paint";

type Size = { w: number; h: number; y: number };
export const SIZES: Record<string, Size> = { d: { w: 1600, h: 900, y: 560 }, m: { w: 520, h: 960, y: 580 } };
const dot = (x: number, y: number, r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, 7);
  return p;
};

// 星空：正方形，繞著中心轉（星星一短弧一短弧，像曝光很久的星軌）
export function stars(b: Brush, n: number) {
  const r = rng(12);
  const c = n / 2;
  for (let i = 0; i < 620; i++) {
    const d = 26 + Math.sqrt(r()) * (c - 30);
    const a = r() * 6.283;
    const big = r() > 0.95;
    const col = ["#fff6de", "#fff6de", "#cfdcff", "#ffd9a8"][Math.floor(r() * 4)];
    const p = new Path2D();
    p.arc(c, c, d, a, a + 0.05 + r() * 0.09);
    b.line(p, rgba(col, 0.12 + r() * 0.3), 1.2);
    b.fill(dot(c + Math.cos(a) * d, c + Math.sin(a) * d, big ? 2.6 : 0.7 + r() * 1.1), rgba(col, big ? 1 : 0.5 + r() * 0.5));
  }
}

// 山和湖；湖面是天空和山的倒影
export function lake(b: Brush, s: Size, dawn: boolean) {
  const { w, h, y } = s;
  const u = Math.min(1, w / 1100);
  const all = poly([[0, 0], [w, 0], [w, h], [0, h]]);
  const sky: [number, string][] = dawn
    ? [[0, "#54719f"], [0.4, "#a99ab8"], [0.72, "#f0b699"], [1, "#fce3b4"]]
    : [[0, "#0a1030"], [0.5, "#172452"], [0.82, "#33457f"], [1, "#6b76a8"]];
  b.fill(all, b.grad([0, 0], [0, y], sky));
  b.fill(poly([[0, y], [w, y], [w, h], [0, h]]), b.grad([0, y], [0, y + (h - y) * 1.25], sky.map(([k, c]) => [1 - k, mix(c, dawn ? "#5d6d98" : "#070b22", 0.22)] as [number, string]).reverse()));
  if (dawn) {
    b.shade(all, b.rad([w / 2, y], Math.max(w * 0.42, 330), [[0, rgba("#fff3cf", 0.95)], [0.3, rgba("#ffe3ae", 0.55)], [0.65, rgba("#ffd9a0", 0.14)], [1, rgba("#ffd9a0", 0)]]));
  }
  const range = (seed: number, top: number, c: string, d: string, rim: string) => {
    const r = rng(seed);
    const pts: Pt[] = [];
    const n = Math.round(w / (100 * u)) + 2;
    for (let i = 0; i <= n; i++) {
      const x = -20 + (i * (w + 40)) / n;
      // 中間低、兩邊高，留給牌
      const side = Math.min(1, Math.abs(x - w / 2) / (w * 0.42));
      pts.push([x, y - top * (0.18 + 0.82 * side * side) * (0.62 + r() * 0.5)]);
    }
    for (const flip of [false, true]) {
      const q = flip ? pts.map(([x, yy]) => [x, y + (y - yy) * 0.82] as Pt) : pts;
      const p = land(q, y);
      b.fill(p, flip ? mix(c, sky[2][1], 0.3) : c);
      b.shade(p, b.grad([0, y - (flip ? -top : top)], [0, y], [[0, rgba(d, flip ? 0.5 : 0.85)], [1, rgba(d, 0)]]));
      if (!flip) {
        const l = new Path2D();
        curve(l, q);
        b.line(l, rim, 1.6);
      }
    }
  };
  if (dawn) {
    range(5, 190 * u + 40, "#b98ea2", "#77709c", "rgba(255,236,206,.6)");
    range(8, 110 * u + 26, "#7d6a92", "#4a4f80", "rgba(255,214,170,.55)");
  } else {
    range(5, 190 * u + 40, "#36467f", "#1a2658", "rgba(190,204,246,.35)");
    range(8, 110 * u + 26, "#1d2a5c", "#0d1538", "rgba(150,170,226,.28)");
  }
  // 湖岸一線亮光和很淺的水紋
  b.line(poly([[0, y], [w, y]]), dawn ? "rgba(255,246,220,.9)" : "rgba(196,210,250,.55)", 1.6);
  const r = rng(20);
  for (let i = 0; i < 34; i++) {
    const k = r() * r();
    const yy = y + 14 + k * (h - y - 20);
    const l = (60 + r() * 190) * (0.35 + k) * (u + 0.2);
    const x = r() * w;
    const p = new Path2D();
    p.moveTo(x - l, yy);
    p.lineTo(x + l, yy);
    b.line(p, dawn ? `rgba(255,248,226,${0.16 + r() * 0.22})` : `rgba(180,198,246,${0.08 + r() * 0.13})`, 1 + k * 1.6);
  }
  if (!dawn) {
    const q = rng(31);
    for (let i = 0; i < 90; i++) b.fill(dot(q() * w, y + 20 + q() * (h - y), 0.6 + q() * 1.1), rgba("#dfe6ff", 0.15 + q() * 0.4));
  }
}

// 月亮和月暈：薄雲裡的冰晶把月光折成一圈（22° 暈），左右兩邊有比較亮的幻月
export function moon(b: Brush, n: number) {
  const c = n / 2;
  const R = n * 0.4;
  const all = dot(c, c, c);
  b.fill(all, b.rad([c, c], c, [[0, "rgba(214,224,255,.42)"], [0.16, "rgba(170,188,250,.2)"], [0.5, "rgba(130,152,232,.07)"], [0.72, "rgba(120,142,226,.02)"], [0.775, "rgba(255,206,170,.2)"], [0.8, "rgba(255,240,214,.5)"], [0.83, "rgba(206,220,255,.24)"], [0.92, "rgba(160,182,250,.07)"], [1, "rgba(160,182,250,0)"]]));
  for (const s of [-1, 1]) {
    const x = c + s * R;
    b.fill(dot(x, c, n * 0.09), b.rad([x, c], n * 0.09, [[0, "rgba(255,248,230,.85)"], [0.25, "rgba(255,226,186,.4)"], [1, "rgba(200,212,255,0)"]]));
  }
  const m = n * 0.105;
  b.fill(dot(c, c, m), "#fdf4da");
  b.shade(dot(c, c, m), b.grad([c - m, c - m], [c + m, c + m], [[0.35, "rgba(150,150,200,0)"], [1, "rgba(150,150,200,.6)"]]));
  // 月海
  for (const [x, y, r] of [[-0.3, -0.35, 0.26], [0.12, -0.42, 0.2], [0.42, -0.08, 0.17], [-0.44, 0.1, 0.24], [-0.05, 0.42, 0.13]]) b.shade(dot(c + x * m, c + y * m, r * m, r * m * 0.85), "rgba(150,146,186,.3)", dot(c, c, m));
}

// 水上的浮燈
export function light(b: Brush) {
  const [x, y] = [60, 74];
  b.fill(dot(x, y - 18, 58), b.rad([x, y - 18], 58, [[0, "rgba(255,206,120,.8)"], [0.3, "rgba(255,176,88,.32)"], [1, "rgba(255,160,80,0)"]]));
  // 倒影
  b.fill(dot(x, y + 32, 14, 23), b.rad([x, y + 12], 42, [[0, "rgba(255,206,130,.6)"], [1, "rgba(255,180,100,0)"]]));
  b.fill(poly([[x - 26, y - 4], [x + 26, y - 4], [x + 17, y + 9], [x - 17, y + 9]]), "#7a4a34");
  b.fill(poly([[x - 26, y - 4], [x + 26, y - 4], [x + 24, y - 1], [x - 24, y - 1]]), "#ffdca0");
  const p = new Path2D();
  p.moveTo(x - 17, y - 4);
  p.bezierCurveTo(x - 23, y - 20, x - 16, y - 38, x - 10, y - 42);
  p.lineTo(x + 10, y - 42);
  p.bezierCurveTo(x + 16, y - 38, x + 23, y - 20, x + 17, y - 4);
  b.fill(p, b.rad([x, y - 14], 34, [[0, "#fffbe6"], [0.4, "#ffe09a"], [1, "#f09a48"]]));
  b.shade(p, b.grad([x - 20, 0], [x + 20, 0], [[0, "rgba(180,80,50,.4)"], [0.4, "rgba(180,80,50,0)"], [1, "rgba(180,80,50,.45)"]]));
}

export function bake(kind: string, q: number) {
  const s = kind === "moon" ? { w: 800, h: 800, y: 0 } : kind === "light" ? { w: 120, h: 130, y: 0 } : kind === "stars" ? { w: 1300, h: 1300, y: 0 } : SIZES[kind[0]];
  const c = canvasOf(s.w * q, s.h * q);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  if (kind === "stars") stars(b, 1300);
  else if (kind === "moon") moon(b, 800);
  else if (kind === "light") light(b);
  else {
    lake(b, s, kind.endsWith("dawn"));
    b.film(0.8);
  }
  return c;
}
Object.assign(globalThis, { bakeLake: bake });
