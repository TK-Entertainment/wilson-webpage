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

// 神殿的石柱：柱狀玄武岩，一根根六角柱貼在一起，看起來就像刻了溝的柱子。月光從右邊來（左邊那排用鏡射）
export const PILLAR = { w: 320, h: 1500 };
export function pillar(b: Brush, seed: number) {
  const { w, h } = PILLAR;
  const r = rng(seed);
  const x0 = 46;
  const x1 = w - 46;
  const top = 128;
  const bot = h - 96;
  const box = (l: number, t: number, rr: number, bb: number) => poly([[l, t], [rr, t], [rr, bb], [l, bb]]);
  const body = box(x0, top, x1, bot);
  b.fill(body, "#46528c");
  const n = 6;
  const ws = Array.from({ length: n }, (_, i) => Math.sin(((i + 0.5) / n) * Math.PI) + 0.35);
  const sum = ws.reduce((a, c) => a + c, 0);
  let x = x0;
  ws.forEach((v, i) => {
    const e = x + (v / sum) * (x1 - x0);
    const k = (i + 0.5) / n;
    b.fill(box(x, top, e, bot), mix("#27305f", "#8d9ac8", Math.max(0, Math.min(1, (k - 0.12) * 1.05 + (r() - 0.5) * 0.16))));
    b.shade(box(x, top, e, bot), b.grad([x, 0], [e, 0], [[0, "rgba(16,20,56,.75)"], [0.35, "rgba(16,20,56,0)"], [0.8, "rgba(226,232,255,0)"], [1, "rgba(226,232,255,.4)"]]));
    // 冷卻時留下的橫向裂紋
    for (let y = top + 60 + r() * 150; y < bot - 60; y += 130 + r() * 210) {
      const l = new Path2D();
      l.moveTo(x + 2, y);
      l.quadraticCurveTo((x + e) / 2, y + 7, e - 2, y + (r() - 0.5) * 5);
      b.line(l, "rgba(18,22,58,.62)", 3);
      const m = new Path2D();
      m.moveTo(x + 3, y + 4);
      m.quadraticCurveTo((x + e) / 2, y + 11, e - 3, y + 4);
      b.line(m, "rgba(222,230,255,.22)", 2);
    }
    x = e;
  });
  b.shade(body, b.grad([x0, 0], [x1, 0], [[0, "rgba(12,16,46,.8)"], [0.4, "rgba(12,16,46,.12)"], [0.9, "rgba(255,248,226,0)"], [1, "rgba(255,248,226,.55)"]]));
  // 柱頭和柱腳：一層層石板
  const slab = (l: number, t: number, rr: number, bb: number, c: string) => {
    const p = new Path2D();
    p.roundRect(l, t, rr - l, bb - t, 5);
    b.fill(p, c);
    b.shade(p, b.grad([l, 0], [rr, 0], [[0, "rgba(14,18,50,.75)"], [0.5, "rgba(14,18,50,.08)"], [1, "rgba(255,246,222,.5)"]]));
    b.fill(box(l + 3, t, rr - 3, t + 4), "rgba(232,238,255,.55)");
    b.shade(box(l, bb - 12, rr, bb), "rgba(12,16,46,.6)", p);
  };
  slab(30, top - 26, w - 30, top + 8, "#6a77ac");
  slab(12, top - 66, w - 12, top - 24, "#7985b8");
  slab(0, top - 124, w, top - 64, "#5d6aa2");
  slab(26, bot - 8, w - 26, bot + 34, "#6a77ac");
  slab(4, bot + 32, w - 4, h, "#55629a");
  // 水上的燈照上來（只照在石頭上）
  const solid = box(x0, top, x1, bot);
  solid.addPath(box(26, bot - 8, w - 26, bot + 34));
  solid.addPath(box(4, bot + 32, w - 4, h));
  b.shade(box(0, h - 460, w, h), b.grad([0, h], [0, h - 460], [[0, "rgba(255,184,104,.62)"], [0.4, "rgba(255,176,100,.2)"], [1, "rgba(255,176,100,0)"]]), solid);
}

// 祭壇：三層圓石階，浮在水面上
export const DAIS = { w: 1500, h: 330 };
export function dais(b: Brush) {
  const { w } = DAIS;
  const c = w / 2;
  const r = rng(6);
  [[1, 176, 0], [0.86, 142, 1], [0.72, 108, 2]].forEach(([k, y, i]) => {
    const rx = (w / 2 - 14) * k;
    const ry = 100 * k;
    const t = 34;
    const side = new Path2D();
    side.moveTo(c - rx, y);
    side.lineTo(c - rx, y + t);
    side.ellipse(c, y + t, rx, ry, 0, Math.PI, 0, true);
    side.lineTo(c + rx, y);
    side.ellipse(c, y, rx, ry, 0, 0, Math.PI);
    b.fill(side, ["#39457e", "#435089", "#4d5b94"][i]);
    b.shade(side, b.grad([c - rx, 0], [c + rx, 0], [[0, "rgba(10,14,42,.8)"], [0.5, "rgba(255,206,140,.5)"], [1, "rgba(10,14,42,.8)"]]));
    // 一塊塊石頭的接縫
    for (let j = 0; j < 30; j++) {
      const a = (j / 30) * Math.PI + (i % 2) * 0.05;
      const x = c + Math.cos(a) * rx;
      const yy = y + Math.sin(a) * ry;
      const l = new Path2D();
      l.moveTo(x, yy);
      l.lineTo(x, yy + t);
      b.line(l, "rgba(14,18,50,.5)", 2.6);
    }
    const face = dot(c, y, rx, ry);
    b.fill(face, ["#5a689f", "#6675ac", "#7583b8"][i]);
    b.shade(face, b.rad([c, y], rx, [[0, "rgba(250,246,232,.6)"], [0.5, "rgba(220,228,255,.2)"], [1, "rgba(18,24,64,.55)"]]));
    b.line(face, "rgba(236,240,255,.6)", 2.6);
  });
  // 最上層的石板紋
  const top = dot(c, 108, (w / 2 - 14) * 0.72, 72);
  b.c.save();
  b.c.clip(top);
  for (const k of [0.42, 0.72]) b.line(dot(c, 108, (w / 2 - 14) * 0.72 * k, 72 * k), "rgba(30,38,88,.42)", 2.6);
  for (let j = 0; j < 22; j++) {
    const a = (j / 22) * 6.283 + r() * 0.06;
    const l = new Path2D();
    const at = j % 2 ? 0.42 : 0.72;
    l.moveTo(c + Math.cos(a) * 530 * at, 108 + Math.sin(a) * 72 * at);
    l.lineTo(c + Math.cos(a) * 530, 108 + Math.sin(a) * 72);
    b.line(l, "rgba(30,38,88,.36)", 2.4);
  }
  b.c.restore();
}

// 水上的霧：左右可以接起來
export function mist(b: Brush) {
  const r = rng(15);
  for (let i = 0; i < 26; i++) {
    const x = r() * 1400;
    const y = 70 + r() * 80;
    const rx = 150 + r() * 210;
    const a = 0.09 + r() * 0.13;
    for (const d of [-1400, 0, 1400]) {
      b.c.save();
      b.c.translate(x + d, y);
      b.c.scale(1, 0.19);
      b.fill(dot(0, 0, rx), b.rad([0, 0], rx, [[0, `rgba(206,218,255,${a})`], [1, "rgba(206,218,255,0)"]]));
      b.c.restore();
    }
  }
}

// 從上面灑下來的一道光
export function beam(b: Brush) {
  for (let i = 0; i < 24; i++) {
    const k = i / 23;
    b.fill(poly([[150 - 34 * k, 0], [150 + 34 * k, 0], [150 + 150 * k, 900], [150 - 150 * k, 900]]), b.grad([0, 0], [0, 900], [[0, "rgba(255,244,214,.026)"], [0.5, "rgba(226,232,255,.016)"], [1, "rgba(226,232,255,0)"]]));
  }
}

const EXTRA: Record<string, [Size, (b: Brush) => void]> = {
  "pillar-1": [{ ...PILLAR, y: 0 }, (b) => pillar(b, 3)],
  "pillar-2": [{ ...PILLAR, y: 0 }, (b) => pillar(b, 8)],
  dais: [{ ...DAIS, y: 0 }, dais],
  mist: [{ w: 1400, h: 220, y: 0 }, mist],
  beam: [{ w: 300, h: 900, y: 0 }, beam],
};

export function bake(kind: string, q: number) {
  const s = EXTRA[kind] ? EXTRA[kind][0] : kind === "moon" ? { w: 800, h: 800, y: 0 } : kind === "light" ? { w: 120, h: 130, y: 0 } : kind === "stars" ? { w: 1300, h: 1300, y: 0 } : SIZES[kind[0]];
  const c = canvasOf(s.w * q, s.h * q);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  if (kind === "mist" || kind === "beam") {
    EXTRA[kind][1](b);
    return c;
  }
  if (EXTRA[kind]) EXTRA[kind][1](b);
  else if (kind === "stars") stars(b, 1300);
  else if (kind === "moon") moon(b, 800);
  else if (kind === "light") light(b);
  else {
    lake(b, s, kind.endsWith("dawn"));
    b.film(0.8);
  }
  return c;
}
Object.assign(globalThis, { bakeLake: bake });
