// 塔羅牌新畫法：平塗＋顆粒陰影，每一張都是一個完整的景（座標 0–600 × 0–936）
import { Brush, blob, canvasOf, ctxOf, curve, land, mix, noise, poly, rgba, rng, type Pt } from "../../components/home/rail/paint";

const W = 600;
const H = 936;
const all = poly([[0, 0], [W, 0], [W, H], [0, H]]);
const circle = (x: number, y: number, r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, 7);
  return p;
};
const GOLD = ["#fbe6ac", "#e9bd62", "#b97b34"];

function sky(b: Brush, stops: [number, string][]) {
  b.fill(all, b.grad([0, 0], [0, H], stops));
}
function stars(b: Brush, n: number, bottom: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) b.fill(circle(r() * W, r() * bottom, 0.8 + r() * r() * 2.6), rgba("#fff4da", 0.35 + r() * 0.6));
}
function glow(b: Brush, x: number, y: number, r: number, c: string, a: number) {
  b.shade(circle(x, y, r), b.rad([x, y], r, [[0, rgba(c, a)], [0.35, rgba(c, a * 0.5)], [1, rgba(c, 0)]]));
}
// 一道地形，上緣受光、往下變暗
function ridge(b: Brush, pts: Pt[], c: string, shade: string, a = 0.8, deep = 220, rim?: string) {
  const p = land(pts, H + 5);
  const top = Math.min(...pts.map((q) => q[1]));
  b.fill(p, c);
  b.shade(p, b.grad([0, top], [0, top + deep], [[0, rgba(shade, 0)], [1, rgba(shade, a)]]));
  if (rim) {
    const l = new Path2D();
    curve(l, pts);
    b.line(l, rim, 3);
  }
  return p;
}

/* ---------- 四種花色的東西 ---------- */
function cup(b: Brush, x: number, y: number, s: number, water = "#bfe6ea") {
  b.c.save();
  b.c.translate(x, y);
  b.c.scale(s, s);
  // y=0 是杯底
  const bowl = new Path2D("M-50 -130 C-50 -80 -34 -54 -10 -48 L10 -48 C34 -54 50 -80 50 -130 Z");
  const stem = new Path2D("M-8 -50 L8 -50 C5 -36 6 -26 12 -14 C24 -9 32 -6 34 0 L-34 0 C-32 -6 -24 -9 -12 -14 C-6 -26 -5 -36 -8 -50 Z");
  for (const p of [stem, bowl]) {
    b.fill(p, GOLD[1]);
    b.shade(p, b.grad([-50, 0], [50, 0], [[0, "rgba(120,62,30,.75)"], [0.3, "rgba(120,62,30,0)"], [0.62, "rgba(120,62,30,.1)"], [1, "rgba(110,52,34,.95)"]]));
  }
  b.fill(new Path2D("M-30 -122 C-30 -92 -22 -72 -14 -64 C-20 -84 -20 -104 -19 -122 Z"), rgba("#fff6d8", 0.75));
  b.fill(circle(0, -38, 11, 6), GOLD[0]);
  b.fill(circle(0, -130, 50, 11), GOLD[0]);
  b.fill(circle(0, -129, 43, 8), water);
  b.c.restore();
}
function torch(b: Brush, x: number, y: number, len: number, ang: number, s = 1) {
  b.c.save();
  b.c.translate(x, y);
  b.c.rotate(ang);
  b.c.scale(s, s);
  const pole = poly([[-8, 0], [-10, -len], [10, -len], [7, 0]]);
  b.fill(pole, "#8a4a33");
  b.shade(pole, b.grad([-10, 0], [10, 0], [[0, "rgba(40,14,34,0)"], [1, "rgba(40,14,34,.95)"]]));
  for (const k of [0.3, 0.62]) b.line(poly([[-8, -len * k], [8, -len * k - 7]]), "#3d1e2e", 3);
  const head = new Path2D(`M-13 ${-len + 6} L-22 ${-len - 34} L22 ${-len - 34} L13 ${-len + 6} Z`);
  b.fill(head, GOLD[1]);
  b.shade(head, b.grad([-22, 0], [22, 0], [[0.2, "rgba(120,52,30,0)"], [1, "rgba(100,40,34,.95)"]]));
  b.c.translate(0, -len - 30);
  b.c.rotate(-ang * 0.7);
  glow(b, 0, -34, 130, "#ffb04a", 0.6);
  b.fill(new Path2D("M0 -104 C8 -76 32 -58 30 -26 C29 0 14 10 0 10 C-15 10 -30 0 -30 -24 C-30 -44 -18 -52 -14 -70 C-8 -62 -6 -58 -5 -52 C2 -66 3 -84 0 -104 Z"), "#ea6a34");
  b.fill(new Path2D("M2 -66 C6 -48 20 -38 19 -18 C18 2 9 9 0 9 C-11 9 -19 1 -19 -15 C-19 -28 -10 -36 -8 -46 C-3 -42 0 -40 0 -34 C4 -44 4 -54 2 -66 Z"), "#f8b445");
  b.fill(new Path2D("M1 -32 C4 -20 10 -14 9 -4 C8 6 4 8 0 8 C-6 8 -10 4 -9 -4 C-8 -14 0 -20 1 -32 Z"), "#fff0be");
  b.c.restore();
}
// 插進雲裡的劍：top 是劍柄頂端，len 到劍身沒入的地方
function sword(b: Brush, x: number, top: number, len: number, w: number, ang = 0) {
  b.c.save();
  b.c.translate(x, top);
  b.c.rotate(ang);
  const g = w * 5.2;
  const L = poly([[0, g], [-w, g], [-w * 0.86, len], [0, len]]);
  const R = poly([[0, g], [w, g], [w * 0.86, len], [0, len]]);
  b.fill(L, "#f1f4f4");
  b.fill(R, "#94a5c2");
  b.shade(R, b.grad([0, g], [0, len], [[0, "rgba(46,54,104,.15)"], [1, "rgba(46,54,104,.9)"]]));
  b.shade(L, b.grad([0, len * 0.35], [0, len], [[0, "rgba(90,104,150,0)"], [1, "rgba(90,104,150,.7)"]]));
  // 握把、劍格、劍首
  const grip = poly([[-w * 0.42, w], [w * 0.42, w], [w * 0.5, g], [-w * 0.5, g]]);
  b.fill(grip, "#5d3350");
  for (let k = 0; k < 4; k++) b.line(poly([[-w * 0.44, w * (1.7 + k * 0.8)], [w * 0.44, w * (1.4 + k * 0.8)]]), "#e9bd62", w * 0.12);
  const guard = new Path2D(`M${-w * 3} ${g - w * 0.9} C${-w * 2} ${g - w * 0.3} ${-w} ${g - w * 0.5} 0 ${g - w * 0.5} C${w} ${g - w * 0.5} ${w * 2} ${g - w * 0.3} ${w * 3} ${g - w * 0.9} C${w * 3.1} ${g + w * 0.1} ${w * 1.6} ${g + w * 0.7} 0 ${g + w * 0.8} C${-w * 1.6} ${g + w * 0.7} ${-w * 3.1} ${g + w * 0.1} ${-w * 3} ${g - w * 0.9} Z`);
  const knob = circle(0, w * 0.5, w * 0.8);
  for (const q of [guard, knob]) {
    b.fill(q, GOLD[1]);
    b.shade(q, b.grad([-w * 3, 0], [w * 3, 0], [[0, "rgba(255,240,190,.7)"], [0.5, "rgba(120,60,30,0)"], [1, "rgba(120,56,34,.95)"]]));
  }
  b.fill(circle(0, w * 0.5, w * 0.34), "#b9524c");
  b.c.restore();
}
function coin(b: Brush, x: number, y: number, r: number) {
  glow(b, x, y, r * 2, "#ffd987", 0.4);
  const p = circle(x, y, r);
  b.fill(p, GOLD[1]);
  b.shade(p, b.grad([x - r, y - r], [x + r, y + r], [[0.35, "rgba(132,66,30,0)"], [1, "rgba(120,54,30,.95)"]]));
  b.line(circle(x, y, r * 0.82), GOLD[0], r * 0.05);
  const st: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = r * (i % 2 ? 0.29 : 0.7);
    st.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
  }
  b.fill(poly(st), "#8e3b3f");
  b.fill(poly([st[0], st[1], [x, y], st[9]]), "#b9524c");
}

/* ---------- 景 ---------- */
function cups3(b: Brush) {
  sky(b, [[0, "#f2b98a"], [0.3, "#f3d3a4"], [0.52, "#cfe0d2"], [1, "#cfe0d2"]]);
  b.fill(circle(420, 300, 84), "#fff1cb");
  glow(b, 420, 300, 230, "#fff0c4", 0.7);
  // 雲
  for (const [x, y, s] of [[90, 150, 1], [470, 110, 0.8], [250, 210, 0.6]] as [number, number, number][]) {
    const p = blob([[x - 110 * s, y + 14 * s], [x - 60 * s, y - 14 * s], [x, y - 26 * s], [x + 70 * s, y - 8 * s], [x + 120 * s, y + 14 * s], [x, y + 20 * s]]);
    b.fill(p, "#fbe4c4");
    b.shade(p, b.grad([0, y - 20 * s], [0, y + 20 * s], [[0, "rgba(214,132,104,0)"], [1, "rgba(214,132,104,.6)"]]));
  }
  // 遠方海岸
  ridge(b, [[0, 420], [90, 396], [190, 430], [270, 452], [600, 452]], "#8fb0b4", "#4f7f92", 0.7, 90);
  const sea = poly([[0, 446], [W, 446], [W, H], [0, H]]);
  b.fill(sea, b.grad([0, 446], [0, H], [[0, "#6fb3b8"], [0.45, "#2f7f94"], [1, "#143f63"]]));
  b.shade(poly([[340, 446], [500, 446], [560, 700], [280, 700]]), b.grad([0, 446], [0, 700], [[0, "rgba(255,240,200,.75)"], [1, "rgba(255,240,200,0)"]]));
  const r = rng(4);
  for (let i = 0; i < 46; i++) {
    const y = 456 + r() * r() * 440;
    const k = (y - 440) / 440;
    const x = r() * W;
    const l = new Path2D();
    curve(l, [[x, y], [x + 20 + 40 * k, y - 3 - 5 * k], [x + 50 + 90 * k, y]]);
    b.line(l, rgba("#e8f6ee", 0.2 + 0.3 * r()), 1.5 + 3 * k);
  }
  // 三根海蝕柱，岩層連得起來
  const stack = (x: number, top: number, w: number, base: number, s: number) => {
    const p = new Path2D();
    curve(p, [[x - w * 0.62, base], [x - w * 0.42, base - (base - top) * 0.3], [x - w * 0.5, top + (base - top) * 0.32], [x - w * 0.46, top + 6], [x - w * 0.2, top - 5], [x + w * 0.22, top - 4], [x + w * 0.47, top + 5], [x + w * 0.44, top + (base - top) * 0.3], [x + w * 0.5, base - (base - top) * 0.32], [x + w * 0.66, base]]);
    p.closePath();
    b.fill(p, "#d9a878");
    b.c.save();
    b.c.clip(p);
    const cs = ["#c88560", "#e6c597", "#a9614c", "#dcae7e", "#8f5148", "#e0b98c", "#b8745a"];
    let y = top + 26;
    const q = rng(9);
    for (let i = 0; y < base; i++) {
      const h = (14 + q() * 30) * s;
      const d = -10 * s;
      b.fill(poly([[x - w, y - d], [x + w, y + d], [x + w, y + h + d], [x - w, y + h - d]]), cs[i % cs.length]);
      y += h;
    }
    b.shade(p, b.grad([x - w * 0.5, 0], [x + w * 0.55, 0], [[0, "rgba(58,34,66,.95)"], [0.55, "rgba(58,34,66,.25)"], [0.8, "rgba(58,34,66,0)"]]));
    b.shade(p, b.grad([0, base - 120 * s], [0, base], [[0, "rgba(20,50,80,0)"], [1, "rgba(20,50,80,.95)"]]));
    b.c.restore();
    // 草皮
    const g = blob([[x - w * 0.5, top + 10], [x - w * 0.24, top - 10], [x + w * 0.22, top - 10], [x + w * 0.5, top + 8], [x + w * 0.2, top + 16], [x - w * 0.2, top + 18]]);
    b.fill(g, "#7fa05c");
    b.shade(g, b.grad([x - w * 0.5, 0], [x + w * 0.5, 0], [[0, "rgba(28,56,60,.85)"], [0.8, "rgba(28,56,60,0)"]]));
  };
  const foam = (x: number, y: number, w: number) => {
    const p = blob([[x - w, y + 4], [x - w * 0.5, y - 9], [x, y - 5], [x + w * 0.55, y - 11], [x + w, y + 4], [x + w * 0.4, y + 14], [x - w * 0.4, y + 13]]);
    b.fill(p, "#f3f8ee");
    b.shade(p, b.grad([0, y - 8], [0, y + 14], [[0, "rgba(70,150,170,0)"], [1, "rgba(70,150,170,.7)"]]));
  };
  // 水從杯緣滿出來，彎一個弧落進海裡
  const fall = (x: number, y0: number, y1: number, w: number) => {
    const p = new Path2D();
    curve(p, [[x - w * 1.9, y0 - 5], [x - w * 0.5, y0 + 2], [x + w * 0.1, y0 + w * 1.6], [x + w * 0.2, (y0 + y1) / 2], [x - w * 0.2, y1]]);
    curve(p, [[x + w * 2, y1], [x + w * 1.5, (y0 + y1) / 2], [x + w * 1.1, y0 + w * 1.3], [x + w * 0.4, y0 - 5], [x - w * 1.9, y0 - 11]], false);
    p.closePath();
    b.fill(p, rgba("#d3eeee", 0.92));
    b.shade(p, b.grad([x, 0], [x + w * 1.7, 0], [[0, "rgba(50,130,160,.75)"], [0.45, "rgba(50,130,160,0)"], [1, "rgba(50,130,160,.6)"]]));
    for (const k of [0.45, 0.85]) {
      const l = new Path2D();
      curve(l, [[x + w * k, y0 + w * 3], [x + w * (k + 0.15), (y0 + y1) / 2], [x + w * (k + 0.2), y1 - w]]);
      b.line(l, "rgba(255,255,255,.75)", Math.max(1.6, w * 0.1));
    }
    const r2 = rng(Math.round(x));
    for (let i = 0; i < 12; i++) b.fill(circle(x + w * 0.9 + (r2() - 0.5) * w * 5, y1 - r2() * w * 1.6, 1.5 + r2() * w * 0.2), "#fbfef6");
    foam(x + w * 0.9, y1 + 2, w * 2.4);
  };
  stack(150, 420, 118, 640, 0.8);
  foam(152, 640, 92);
  cup(b, 146, 418, 0.95);
  fall(194, 297, 640, 13);
  stack(470, 500, 142, 742, 1);
  foam(472, 744, 112);
  cup(b, 466, 498, 1.15);
  fall(524, 351, 742, 16);
  stack(268, 610, 170, 900, 1.2);
  foam(270, 902, 136);
  cup(b, 262, 608, 1.45);
  fall(336, 423, 900, 21);
  // 前景的浪
  ridge(b, [[-10, 905], [120, 884], [260, 912], [420, 890], [610, 908]], "#1f5877", "#0f2f52", 0.9, 60, rgba("#e8f6ee", 0.7));
}

function wands5(b: Brush) {
  sky(b, [[0, "#171536"], [0.35, "#48265a"], [0.6, "#b04a4a"], [0.75, "#ee9552"], [1, "#ee9552"]]);
  stars(b, 90, 330, 3);
  // 火山灰柱
  const plume = blob([[286, 400], [252, 330], [196, 290], [150, 220], [176, 150], [140, 90], [210, 40], [310, 62], [390, 30], [456, 90], [432, 160], [470, 226], [410, 292], [350, 330], [322, 400]]);
  b.fill(plume, "#4a3058");
  b.shade(plume, b.rad([304, 420], 330, [[0, "rgba(255,142,70,1)"], [0.4, "rgba(230,96,70,.65)"], [1, "rgba(230,96,70,0)"]]));
  b.shade(plume, b.grad([140, 0], [470, 0], [[0, "rgba(16,14,42,.8)"], [0.4, "rgba(16,14,42,0)"]]));
  for (const [x, y, q] of [[230, 120, 62], [370, 110, 70], [300, 190, 66], [240, 240, 52], [380, 230, 48], [306, 290, 40]]) {
    const p = circle(x, y, q);
    b.shade(p, b.grad([x - q, y - q], [x + q * 0.7, y + q], [[0, "rgba(255,196,150,.42)"], [0.5, "rgba(255,150,110,0)"], [1, "rgba(24,14,48,.75)"]]));
  }
  glow(b, 304, 398, 210, "#ff9040", 0.9);
  // 噴出來的岩漿
  const r = rng(8);
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 1.5;
    const d = 40 + r() * 150;
    const x = 304 + Math.cos(a) * d;
    const y = 396 + Math.sin(a) * d + (d * d) / 420;
    const l = new Path2D();
    l.moveTo(x, y);
    l.lineTo(x - Math.cos(a) * 13, y - Math.sin(a) * 13);
    b.line(l, r() < 0.5 ? "#ffd879" : "#ff8e42", 2 + r() * 3.5);
  }
  // 火山
  const cone = land([[-10, 720], [90, 640], [180, 536], [246, 432], [272, 398], [304, 408], [338, 396], [372, 440], [440, 548], [520, 634], [610, 700]], H);
  b.fill(cone, "#51304f");
  b.shade(cone, b.grad([180, 0], [470, 0], [[0, "rgba(236,120,80,.6)"], [0.45, "rgba(120,50,70,0)"], [1, "rgba(20,14,44,.95)"]]));
  const flow = (pts: Pt[], w: number) => {
    const l = new Path2D();
    curve(l, pts);
    b.line(l, "#c93f34", w * 1.9);
    b.line(l, "#f58538", w * 1.1);
    b.line(l, "#ffe08a", w * 0.4);
  };
  flow([[304, 404], [310, 460], [288, 520], [312, 590], [290, 660], [340, 740]], 12);
  flow([[326, 402], [352, 470], [386, 530], [398, 600], [450, 660], [470, 730]], 7);
  flow([[284, 402], [254, 470], [232, 540], [196, 600], [170, 680]], 6);
  // 熔岩平原：一塊塊冷掉的殼，縫裡還亮著
  const plain = ridge(b, [[-10, 716], [120, 690], [260, 708], [400, 688], [610, 712]], "#ec6d35", "#7a2338", 0.6, 260);
  b.c.save();
  b.c.clip(plain);
  const q = rng(15);
  for (let row = 0; row < 7; row++) {
    const y = 706 + row * row * 5.2 + row * 14;
    const sz = 34 + row * 15;
    for (let x = -30 + (row % 2) * sz * 0.8; x < W + 60; x += sz * 1.75) {
      const cx = x + q() * 14;
      const pts: Pt[] = [];
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + q() * 0.45;
        const k = 0.82 + q() * 0.3;
        pts.push([cx + Math.cos(a) * sz * 0.86 * k, y + Math.sin(a) * sz * 0.36 * k]);
      }
      const p = poly(pts);
      b.fill(p, mix("#3b2342", "#231a38", q()));
      b.shade(p, b.grad([0, y - sz * 0.3], [0, y + sz * 0.36], [[0, "rgba(245,140,90,.65)"], [0.55, "rgba(245,140,90,0)"]]));
    }
  }
  b.c.restore();
  torch(b, 116, 762, 176, -0.12, 0.86);
  torch(b, 486, 756, 170, 0.13, 0.86);
  torch(b, 226, 812, 196, 0.05, 1);
  torch(b, 392, 818, 200, -0.06, 1);
  torch(b, 300, 896, 236, 0.02, 1.2);
}

function swords7(b: Brush) {
  sky(b, [[0, "#1b2450"], [0.3, "#4a5b95"], [0.52, "#b59bb8"], [0.66, "#f0c3a2"], [1, "#f0c3a2"]]);
  stars(b, 70, 260, 6);
  b.fill(circle(300, 505, 92), "#fff0cf");
  glow(b, 300, 505, 260, "#ffe9c0", 0.8);
  // 高空的卷雲
  for (const [x, y, l] of [[60, 200, 210], [330, 150, 240], [180, 300, 160], [440, 330, 150]] as [number, number, number][]) {
    for (let i = 0; i < 4; i++) {
      const p = new Path2D();
      curve(p, [[x + i * 14, y + i * 11], [x + l * 0.4, y - 16 + i * 10], [x + l * 0.8, y - 10 + i * 9], [x + l, y - 34 + i * 12]]);
      b.line(p, rgba("#f4dfe2", 0.34 - i * 0.05), 5 - i);
    }
  }
  // 一層雲海：圓頂、底下暗
  const sea = (y: number, s: number, c: string, d: string, seed: number, lit: string) => {
    const r = rng(seed);
    const puffs: [number, number, number][] = [];
    for (let x = -50; x < W + 60; x += 46 * s) puffs.push([x + r() * 20, y - r() * 40 * s, (40 + r() * 34) * s]);
    const body = new Path2D();
    body.rect(-10, y, W + 20, H);
    puffs.forEach(([x, yy, q]) => body.addPath(circle(x, yy, q)));
    b.fill(body, c);
    puffs.forEach(([x, yy, q]) => b.shade(circle(x, yy, q), b.grad([x, yy - q], [x, yy + q], [[0, rgba(lit, 0.95)], [0.42, rgba(lit, 0.1)], [0.6, rgba(d, 0)], [1, rgba(d, 0.7)]])));
    b.shade(body, b.grad([0, y], [0, y + 130 * s], [[0, rgba(d, 0)], [1, rgba(d, 0.9)]]));
  };
  sea(610, 0.6, "#dcb4b4", "#8d82ae", 2, "#fff0d8");
  sword(b, 70, 420, 220, 8, -0.05);
  sword(b, 530, 430, 210, 8, 0.05);
  sea(676, 0.85, "#c3a6bd", "#6c6ba4", 3, "#ffe6d2");
  sword(b, 158, 340, 380, 12, -0.05);
  sword(b, 442, 350, 370, 12, 0.05);
  sea(752, 1.05, "#a596bd", "#4a5290", 4, "#fbd9cf");
  sword(b, 226, 478, 350, 14, -0.04);
  sword(b, 380, 490, 340, 14, 0.04);
  sword(b, 304, 200, 640, 21, 0);
  sea(846, 1.3, "#7f7fb2", "#26305f", 7, "#efc9cc");
  // 一行候鳥
  for (let i = 0; i < 7; i++) {
    const x = 392 + Math.abs(i - 3) * 21 + i * 5;
    const y = 232 + (i - 3) * 15;
    const l = new Path2D();
    curve(l, [[x - 10, y - 5], [x - 4, y - 6], [x, y], [x + 5, y - 7], [x + 11, y - 5]]);
    b.line(l, "#20284f", 2.6);
  }
}

function pent4(b: Brush) {
  sky(b, [[0, "#f6e3b0"], [0.5, "#eec98a"], [1, "#d9a468"]]);
  glow(b, 300, 330, 420, "#fff6d6", 0.9);
  ridge(b, [[-10, 600], [110, 530], [220, 586], [340, 516], [460, 572], [610, 520]], "#c9b27c", "#98925f", 0.7, 130);
  ridge(b, [[-10, 670], [130, 624], [300, 662], [470, 612], [610, 656]], "#9aa566", "#56774f", 0.8, 130);
  // 遠處的樹林
  const r = rng(5);
  for (let i = 0; i < 40; i++) {
    const x = r() * W;
    const y = 676 + r() * 26;
    const h = 30 + r() * 34;
    const p = poly([[x, y - h], [x - h * 0.26, y], [x + h * 0.26, y]]);
    b.fill(p, mix("#5f8558", "#3f6a52", r()));
  }
  ridge(b, [[-10, 724], [160, 694], [330, 716], [480, 700], [610, 726]], "#6f9150", "#2c5547", 0.9, 150);
  // 大樹：樹幹＋樹根，切到地下看得到根
  const soil = land([[-10, 792], [150, 776], [300, 768], [450, 778], [610, 796]], H + 4);
  b.fill(soil, "#6d4433");
  b.c.save();
  b.c.clip(soil);
  b.fill(land([[-10, 838], [200, 850], [420, 832], [610, 846]], H + 4), "#53334a");
  b.fill(land([[-10, 894], [180, 884], [400, 902], [610, 888]], H + 4), "#3c2944");
  const q = rng(3);
  for (let i = 0; i < 60; i++) b.fill(circle(q() * W, 810 + q() * 126, 2 + q() * 7, 2 + q() * 4), rgba(q() < 0.5 ? "#c49a6c" : "#2a1c36", 0.6));
  b.c.restore();
  const wood = "#7a4a35";
  const limb = (pts: Pt[], w0: number, w1: number, c = wood) => {
    const L: Pt[] = [];
    const R: Pt[] = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const d = pts[Math.min(pts.length - 1, i + 1)];
      const n = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
      const w = w0 + ((w1 - w0) * i) / (pts.length - 1);
      L.push([p[0] - ((d[1] - a[1]) / n) * w, p[1] + ((d[0] - a[0]) / n) * w]);
      R.unshift([p[0] + ((d[1] - a[1]) / n) * w, p[1] - ((d[0] - a[0]) / n) * w]);
    });
    const p = new Path2D();
    curve(p, L);
    curve(p, R, false);
    p.closePath();
    b.fill(p, c);
    b.shade(p, b.grad([230, 0], [370, 0], [[0, "rgba(250,190,120,.35)"], [0.4, "rgba(50,20,40,0)"], [1, "rgba(50,20,40,.85)"]]));
  };
  for (const pts of [[[286, 770], [240, 820], [160, 842], [90, 890]], [[300, 780], [296, 850], [270, 940]], [[314, 770], [370, 826], [450, 844], [520, 900]], [[306, 780], [340, 860], [380, 940]], [[280, 776], [220, 860], [190, 940]]] as Pt[][]) limb(pts, 15, 3, "#a87350");
  limb([[300, 800], [296, 700], [306, 600], [300, 470]], 40, 24);
  limb([[302, 600], [240, 520], [170, 470], [120, 400]], 18, 6);
  limb([[304, 580], [370, 510], [440, 470], [490, 400]], 18, 6);
  limb([[300, 500], [280, 400], [250, 300]], 20, 7);
  limb([[302, 490], [340, 390], [370, 280]], 18, 7);
  // 樹冠：一團一團，左上受光
  const leaf = (x: number, y: number, s: number, c: string) => {
    const k = rng(Math.round(x * 7 + y));
    const pts: Pt[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      const d = s * (0.88 + k() * 0.24);
      pts.push([x + Math.cos(a) * d * 1.16, y + Math.sin(a) * d * 0.86]);
    }
    const p = blob(pts);
    b.fill(p, c);
    b.shade(p, b.grad([x - s * 0.6, y - s], [x + s * 0.5, y + s * 0.9], [[0, "rgba(246,226,130,.85)"], [0.4, "rgba(246,226,130,0)"], [0.55, "rgba(20,52,60,0)"], [1, "rgba(20,52,60,.95)"]]));
    for (let i = 0; i < 26; i++) {
      const a = k() * 6.283;
      const d = Math.sqrt(k()) * s * 0.86;
      const u = x + Math.cos(a) * d * 1.1;
      const v = y + Math.sin(a) * d * 0.8;
      b.c.save();
      b.c.translate(u, v);
      b.c.rotate(k() * 3);
      b.fill(circle(0, 0, 7, 3), rgba(k() < 0.5 ? "#c9cf72" : "#2c5a4c", 0.55));
      b.c.restore();
    }
  };
  leaf(130, 370, 92, "#4b7a4c");
  leaf(476, 366, 96, "#41704c");
  leaf(214, 262, 104, "#5b8a4e");
  leaf(396, 250, 106, "#4f7f4c");
  leaf(306, 178, 104, "#6b9850");
  leaf(300, 344, 96, "#477848");
  for (const [x, y] of [[306, 210], [152, 372], [452, 372], [304, 440]] as Pt[]) {
    const l = new Path2D();
    l.moveTo(x, y - 74);
    l.lineTo(x, y - 40);
    b.line(l, "#5a3430", 5);
    coin(b, x, y, 48);
  }
  // 草
  for (let i = 0; i < 70; i++) {
    const x = r() * W;
    const y = 780 + Math.abs(x - 300) * 0.05;
    const l = new Path2D();
    curve(l, [[x, y + 6], [x + 2, y - 6], [x + (r() - 0.5) * 14, y - 12 - r() * 14]]);
    b.line(l, r() < 0.5 ? "#7f9c4d" : "#46704a", 3);
  }
}

// 月亮：狼
function moon(b: Brush) {
  sky(b, [[0, "#0d1434"], [0.45, "#263a78"], [0.75, "#6b74ae"], [1, "#6b74ae"]]);
  stars(b, 150, 560, 12);
  b.fill(circle(318, 330, 196), "#f7e6b8");
  const m = circle(318, 330, 196);
  for (const [x, y, q, k] of [[250, 270, 56, 0.8], [360, 230, 40, 1], [400, 330, 62, 0.8], [300, 400, 50, 0.7], [230, 370, 30, 1], [370, 440, 34, 0.7]]) b.shade(circle(x, y, q, q * k), b.rad([x, y], q, [[0, "rgba(196,150,104,.7)"], [0.8, "rgba(196,150,104,.4)"], [1, "rgba(196,150,104,0)"]]), m);
  b.shade(m, b.grad([170, 200], [500, 480], [[0.4, "rgba(150,92,90,0)"], [1, "rgba(120,72,104,.85)"]]));
  glow(b, 318, 330, 380, "#f9e7b6", 0.45);
  ridge(b, [[-10, 640], [70, 570], [140, 616], [230, 540], [320, 610], [430, 556], [520, 620], [610, 566]], "#4c5c9c", "#26356f", 0.8, 160, rgba("#cfd4ee", 0.35));
  ridge(b, [[-10, 700], [120, 650], [260, 690], [400, 640], [610, 694]], "#2f4180", "#172350", 0.9, 160);
  // 湖面倒影
  const lake = poly([[0, 716], [W, 716], [W, H], [0, H]]);
  b.fill(lake, b.grad([0, 716], [0, H], [[0, "#4a5fa4"], [1, "#152150"]]));
  const r = rng(9);
  for (let i = 0; i < 30; i++) {
    const y = 724 + i * 7;
    const w = 24 + r() * 110;
    const l = new Path2D();
    const x = 330 + (r() - 0.5) * 60;
    l.moveTo(x - w / 2, y);
    l.lineTo(x + w / 2, y);
    b.line(l, rgba("#f7e6b8", 0.6 - i * 0.015), 3.4);
  }
  // 岩石
  const rock = new Path2D();
  curve(rock, [[-10, 640], [50, 648], [120, 664], [200, 668], [276, 676], [330, 692]]);
  curve(rock, [[330, 692], [306, 730], [330, 790], [290, 850], [310, 950]], false);
  rock.lineTo(-10, 950);
  rock.closePath();
  b.fill(rock, "#232a55");
  b.shade(rock, b.grad([330, 640], [60, 840], [[0, "rgba(244,214,170,.6)"], [0.3, "rgba(150,140,190,.25)"], [0.7, "rgba(10,12,34,.7)"], [1, "rgba(10,12,34,.95)"]]));
  for (const pts of [[[-10, 730], [120, 742], [220, 736], [318, 752]], [[-10, 812], [100, 828], [220, 818], [304, 836]]] as Pt[][]) {
    const l = new Path2D();
    curve(l, pts);
    b.line(l, "rgba(8,10,30,.55)", 4);
  }
  // 仰頭長嚎的狼（坐姿，朝右）
  b.c.save();
  b.c.translate(196, 672);
  b.c.scale(1.12, 1.12);
  const wolf = new Path2D(
    "M-92 0 C-122 2 -142 -8 -138 -20 C-134 -32 -108 -26 -92 -34 C-98 -70 -84 -108 -56 -136 C-36 -156 -22 -176 -16 -200 C-13 -214 -8 -224 -2 -232 L-14 -262 L8 -250 C14 -254 20 -258 26 -264 L58 -304 C62 -309 69 -307 69 -300 C69 -296 67 -292 65 -288 L74 -290 C78 -290 78 -284 74 -280 L50 -246 C44 -236 42 -226 42 -214 C44 -186 40 -160 34 -136 C32 -96 34 -54 38 -14 C48 -12 56 -8 56 0 L14 0 C12 -24 8 -48 0 -64 C-6 -44 -14 -26 -22 -14 C-8 -12 2 -8 2 0 Z",
  );
  b.fill(wolf, "#3c4677");
  b.shade(wolf, b.grad([70, -200], [-110, -60], [[0, "rgba(250,224,180,.95)"], [0.25, "rgba(200,190,210,.4)"], [0.5, "rgba(20,22,58,.2)"], [1, "rgba(12,14,42,.95)"]]));
  // 胸口和肚子的毛
  const fur = (pts: Pt[], c: string, w: number) => {
    const l = new Path2D();
    curve(l, pts);
    b.line(l, c, w);
  };
  // 毛是輪廓上的幾撮，不畫在身體裡面
  for (const [x, y] of [[40, -196], [38, -172], [35, -150], [33, -128]]) b.fill(poly([[x - 6, y - 14], [x + 9, y + 9], [x - 5, y + 8]]), "#b9a89f");
  for (const [x, y] of [[-24, -186], [-42, -156], [-62, -132], [-82, -102], [-94, -68]]) b.fill(poly([[x + 10, y - 16], [x - 9, y + 12], [x + 8, y + 10]]), "#20264f");
  fur([[-30, -84], [-52, -64], [-58, -34], [-44, -12]], "rgba(10,12,38,.55)", 3.4);
  b.fill(circle(35, -262, 2.8), "#0b0d26");
  fur([[62, -288], [54, -276], [44, -268]], "rgba(10,12,38,.8)", 2.6);
  b.c.restore();
  // 水邊的蘆葦
  for (let i = 0; i < 22; i++) {
    const x = 400 + r() * 210;
    const h = 60 + r() * 120;
    const l = new Path2D();
    curve(l, [[x, H + 6], [x + 4, H - h * 0.5], [x + 14 + r() * 14, H - h]]);
    b.line(l, "#101a40", 4);
    if (i % 3 === 0) b.fill(circle(x + 18, H - h + 2, 5, 15), "#2b2a50");
  }
}

// 力量：虎鯨
function strength(b: Brush) {
  sky(b, [[0, "#ef9f7c"], [0.4, "#f6cfa2"], [0.7, "#fbe8c4"], [1, "#fbe8c4"]]);
  b.fill(circle(300, 430, 190), "#fff3d2");
  glow(b, 300, 430, 400, "#fff0cc", 0.6);
  for (const [x, y, s] of [[80, 190, 1], [520, 130, 1.1], [500, 560, 0.7]] as [number, number, number][]) {
    const p = blob([[x - 120 * s, y + 14 * s], [x - 60 * s, y - 16 * s], [x, y - 30 * s], [x + 70 * s, y - 10 * s], [x + 130 * s, y + 14 * s], [x, y + 20 * s]]);
    b.fill(p, "#fbdcb8");
    b.shade(p, b.grad([0, y - 20 * s], [0, y + 20 * s], [[0, "rgba(220,120,100,0)"], [1, "rgba(220,120,100,.6)"]]));
  }
  ridge(b, [[-10, 676], [90, 640], [180, 668], [300, 690], [610, 690]], "#a9b6b2", "#5f8a96", 0.7, 80);
  const sea = poly([[0, 684], [W, 684], [W, H], [0, H]]);
  b.fill(sea, b.grad([0, 684], [0, H], [[0, "#5fa3ac"], [1, "#153c63"]]));
  // 虎鯨：躍出水面，往右上
  b.c.save();
  b.c.translate(296, 470);
  b.c.rotate(-0.95);
  const body = new Path2D("M262 6 C258 -36 206 -66 130 -74 C40 -84 -60 -74 -140 -44 C-196 -24 -244 -10 -286 -6 C-290 4 -288 14 -282 20 C-236 26 -190 34 -140 48 C-50 74 70 78 158 58 C220 46 262 34 262 6 Z");
  const dorsal = new Path2D("M4 -74 C-6 -120 -26 -168 -62 -204 C-80 -160 -88 -108 -92 -64 Z");
  const far = new Path2D("M118 52 C140 84 140 128 116 156 C92 140 72 100 74 60 Z");
  const near = new Path2D("M104 36 C104 84 72 136 20 154 C6 118 20 66 48 32 Z");
  const fluke = new Path2D("M-268 8 C-300 -8 -334 -48 -386 -58 C-374 -30 -362 -8 -346 8 C-362 26 -374 50 -384 82 C-334 68 -300 28 -268 8 Z");
  const dark = "#1c2746";
  b.fill(far, "#141c38");
  for (const p of [fluke, dorsal, body]) b.fill(p, dark);
  b.c.save();
  b.c.clip(body);
  // 白肚子、側面的白斑
  b.fill(new Path2D("M266 14 C220 18 170 18 120 26 C60 36 10 34 -40 42 C-80 48 -96 22 -140 0 C-150 22 -150 40 -168 52 L-60 100 L170 90 L270 40 Z"), "#f8f1e2");
  b.shade(body, b.grad([0, -80], [0, 78], [[0, "rgba(150,190,220,.6)"], [0.3, "rgba(80,110,160,.1)"], [0.55, "rgba(60,80,140,0)"], [1, "rgba(58,74,130,.75)"]]));
  b.c.restore();
  const eye = new Path2D("M196 -30 C176 -44 142 -44 128 -28 C140 -14 178 -12 196 -30 Z");
  b.fill(eye, "#f8f1e2");
  b.fill(circle(204, -12, 5), "#0b1024");
  b.fill(circle(205.5, -13.5, 1.6), "#fff");
  const saddle = new Path2D("M-92 -62 C-70 -44 -40 -44 -22 -56 C-50 -36 -96 -30 -124 -48 Z");
  b.fill(saddle, "#8ea0bd");
  const mouth = new Path2D();
  curve(mouth, [[260, 8], [230, 14], [198, 12]]);
  b.line(mouth, "#0b1024", 3);
  b.shade(dorsal, b.grad([-10, 0], [-90, 0], [[0, "rgba(130,170,210,.7)"], [0.6, "rgba(130,170,210,0)"]]));
  b.fill(near, "#222f54");
  b.shade(near, b.grad([100, 0], [20, 60], [[0, "rgba(120,160,205,.65)"], [0.7, "rgba(120,160,205,0)"]]));
  b.shade(fluke, b.grad([0, -50], [0, 60], [[0, "rgba(120,160,205,.6)"], [0.6, "rgba(120,160,205,0)"]]));
  b.c.restore();
  // 水花
  const r = rng(6);
  const splash = (x: number, y: number, w: number, h: number, c: string) => {
    const pts: Pt[] = [[x - w, y + 30]];
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const up = Math.sin(t * Math.PI);
      pts.push([x - w + 2 * w * t, y - up * h * (i % 2 ? 1 : 0.5) * (0.7 + r() * 0.5)]);
    }
    pts.push([x + w, y + 30]);
    const p = land(pts, y + 60);
    b.fill(p, c);
    b.shade(p, b.grad([0, y - h * 0.5], [0, y + 50], [[0, "rgba(70,150,175,0)"], [1, "rgba(60,140,170,.85)"]]));
  };
  splash(138, 742, 150, 130, "#d5ecea");
  splash(128, 768, 118, 96, "#f8fbf2");
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.1;
    const d = 80 + r() * 190;
    b.fill(circle(132 + Math.cos(a) * d, 760 + Math.sin(a) * d * 0.95, 1.5 + r() * 5), rgba("#fbfdf4", 0.95));
  }
  for (const [y, c, d, h] of [[776, "#3f8c9e", "#1d5478", 26], [838, "#2b6d8b", "#143f66", 34], [896, "#1b4c70", "#0c2648", 30]] as [number, string, string, number][])
    ridge(b, [[-10, y], [90, y - h * 0.5], [210, y + h * 0.4], [340, y - h * 0.4], [470, y + h * 0.3], [610, y - h * 0.3]], c, d, 0.9, 80, rgba("#f3faf0", 0.75));
}

const CARDS: Record<string, (b: Brush) => void> = { strength, moon, cups_3: cups3, wands_5: wands5, swords_7: swords7, pentacles_4: pent4 };
export function bake(key: string, w: number, h: number) {
  const q = w / W;
  const c = canvasOf(w, h);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, h / H, 0, 0);
  const b = new Brush(g, w, h, q, canvasOf(1, 1));
  CARDS[key](b);
  b.film(0.8);
  return c;
}
void noise;
Object.assign(globalThis, { bakeCard: bake, cardKeys: Object.keys(CARDS) });
