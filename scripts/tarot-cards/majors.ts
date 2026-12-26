// 22 張大牌的景。動物是原本的玻璃片，由 mosaic.py 放進來（位置在 cards.ts）
import {
  Brush, GOLD, H, W, all, beams, blob, bolt, circle, cloud, coin, coral, cup, curve, disc, fir, glow, kelp, land, line, mix, peak, poly, ramp, rgba, ridge, rng, sea, shadow, sky, spike, stars, sword, torch, wavy, type Pt,
} from "./kit";
const clear = (b: Brush, part: string) => {
  if (part === "front") b.c.clearRect(0, 0, W, H);
};

// 月亮：狼
export function moon(b: Brush) {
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
  // 狼坐在石頭上，腳邊有影子（狼本身是馬賽克，由 mosaic.py 放進來）
  b.shade(circle(170, 682, 150, 20), b.rad([170, 682], 150, [[0, "rgba(6,8,28,.95)"], [1, "rgba(6,8,28,0)"]]));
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
export function strength(b: Brush, part: string) {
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
  if (part === "front") b.c.clearRect(0, 0, W, H);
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


// 愚者：海獺浮在海上，底下是海藻森林
export function fool(b: Brush, part: string) {
  sky(b, [[0, "#f2a48c"], [0.3, "#f7c9a0"], [0.55, "#fdecc8"], [1, "#fdecc8"]]);
  disc(b, 420, 200, 84, "#fff3cf", 3, 0.7);
  cloud(b, 130, 150, 1, "#fff0dc", "#e59a82");
  cloud(b, 500, 330, 0.7, "#fff0dc", "#e59a82");
  peak(b, 80, 400, 260, 530, "#b49aa8", "#7d7a9c", "#fff4e8");
  peak(b, 220, 440, 220, 530, "#c4a8ac", "#8a84a4", "#fff4e8");
  sea(b, 520, ["#7cc4c0", "#2f8a98", "#0f3f5e"], "#f4faee", 3, 14);
  beams(b, 330, "#d8f4e4", 0.22, 3);
  for (const [x, h, k] of [[70, 330, 1], [140, 250, 2], [470, 260, 3], [545, 350, 4], [235, 170, 5], [385, 150, 6]]) kelp(b, x, H + 10, h, "#b0913f", "#6d6a34", k);
  for (const [x, y] of [[190, 800], [226, 826], [420, 770]]) b.fill(poly([[x - 16, y], [x, y - 8], [x + 12, y], [x + 24, y - 9], [x + 24, y + 9], [x + 12, y], [x, y + 8]]), "#f3b25c");
  clear(b, part);
  // 腰以下隔著一層水看
  const top: Pt[] = [[-10, 606], [90, 590], [200, 612], [310, 594], [420, 614], [610, 598]];
  b.fill(land(top, 770), "rgba(38,128,146,.6)");
  line(b, top, "#f4faee", 7);
}
// 魔術師：狐狸和四樣東西；天上的 8 字是日行跡（太陽一年的位置）
export function magician(b: Brush) {
  sky(b, [[0, "#37356e"], [0.3, "#a0568a"], [0.58, "#f09a6c"], [0.76, "#fcd59a"], [1, "#fcd59a"]]);
  stars(b, 50, 200, 4);
  for (let i = 0; i < 25; i++) {
    const a = (i / 25) * 6.283;
    const x = 300 + Math.sin(2 * a) * 62 * (1 - 0.25 * Math.cos(a));
    const y = 190 - Math.cos(a) * 128;
    glow(b, x, y, 30, "#fff0b8", 0.5);
    b.fill(circle(x, y, 10), "#fff3cc");
  }
  ridge(b, wavy(560, 40, 4), "#a8587a", "#5a3a74", 0.8, 120);
  ridge(b, wavy(640, 26, 8), "#7d3f68", "#3a2656", 0.8, 100);
  for (const x of [30, 80, 128, 480, 530, 580]) fir(b, x, 716, 120 + (x % 50), "#6a3a5c", "#3a2450");
  // 柱狀玄武岩的檯面
  for (let i = 0; i < 9; i++) {
    const x = i * 68 - 6;
    const y = 716 + (i % 2) * 12;
    b.fill(poly([[x, y + 14], [x + 20, y], [x + 50, y], [x + 68, y + 14], [x + 50, y + 26], [x + 20, y + 26]]), "#8f86a4");
    b.fill(poly([[x, y + 14], [x + 20, y + 26], [x + 20, H], [x, H]]), "#5c5478");
    b.fill(poly([[x + 20, y + 26], [x + 50, y + 26], [x + 50, H], [x + 20, H]]), "#463f64");
    b.fill(poly([[x + 50, y + 26], [x + 68, y + 14], [x + 68, H], [x + 50, H]]), "#2c2748");
  }
  shadow(b, 306, 742, 150);
  torch(b, 84, 750, 190, -0.05, 1.05);
  cup(b, 158, 846, 0.95);
  sword(b, 512, 470, 290, 13, 0.03);
  coin(b, 452, 806, 46);
}
// 女祭司：兩根海底熱泉煙囪當柱子
export function priestess(b: Brush) {
  sky(b, [[0, "#4a7fb4"], [0.25, "#2a4f92"], [0.6, "#1a2a66"], [1, "#0d143a"]]);
  beams(b, 300, "#cfe6f6", 0.4, 6, 7);
  b.fill(circle(300, 92, 52), "#f6eccb");
  b.fill(circle(326, 78, 46), "#5788ba");
  const chim = (x: number, c: string, d: string, smoke: string, top: number) => {
    for (let i = 0; i < 9; i++) {
      const y = top - 20 - i * 34;
      const q = 20 + i * 6;
      b.fill(circle(x + Math.sin(i * 1.1 + x) * (6 + i * 3), y, q), mix(smoke, "#2a4f92", i / 12));
    }
    for (const [dx, h, w] of [[-38, 150, 50], [40, 190, 54], [0, H - top, 78]] as [number, number, number][]) {
      const t = H - h;
      b.fill(poly([[x + dx - w * 0.75, H], [x + dx - w * 0.5, t + h * 0.5], [x + dx - w * 0.36, t], [x + dx + 2, t], [x + dx + 6, H]]), c);
      b.fill(poly([[x + dx + w * 0.75, H], [x + dx + w * 0.55, t + h * 0.45], [x + dx + w * 0.36, t], [x + dx + 2, t], [x + dx + 6, H]]), d);
      for (let k = 1; k < 5; k++) b.fill(circle(x + dx + (k % 2 ? -1 : 1) * w * 0.4, t + (h * k) / 5, w * 0.2, w * 0.13), k % 2 ? c : d);
    }
  };
  chim(48, "#2c2c56", "#15153a", "#1a1c44", 610);
  chim(556, "#d9d6d2", "#8f97b8", "#e6e8ee", 590);
  ridge(b, [[-10, 850], [140, 868], [300, 890], [460, 866], [610, 846]], "#26306a", "#0c1236", 0.9, 80);
  for (const [x, y] of [[250, 884], [276, 894], [340, 890], [366, 882]]) {
    line(b, [[x, y], [x + 3, y - 30]], "#f4ead8", 7);
    b.fill(circle(x + 4, y - 36, 7, 10), "#d9574e");
  }
}
// 皇后：熊在開花的草原，瀑布和森林
export function empress(b: Brush) {
  sky(b, [[0, "#8fc4d8"], [0.35, "#cfe6dc"], [0.6, "#fbeecb"], [1, "#fbeecb"]]);
  disc(b, 300, 190, 78, "#fff3c4", 3.2, 0.8);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + (i / 11) * Math.PI;
    const x = 300 + Math.cos(a) * 170;
    const y = 214 + Math.sin(a) * 158;
    b.fill(poly([[x, y - 15], [x + 5, y - 5], [x + 15, y], [x + 5, y + 5], [x, y + 15], [x - 5, y + 5], [x - 15, y], [x - 5, y - 5]]), "#d99a3a");
  }
  peak(b, 120, 330, 330, 600, "#9fb8b0", "#5f8590", "#fffaf0");
  peak(b, 480, 350, 330, 600, "#a8bcae", "#668a90", "#fffaf0");
  ridge(b, wavy(560, 22, 5), "#7fae70", "#3f7a62", 0.8, 100);
  b.fill(poly([[286, 520], [318, 520], [330, 640], [272, 640]]), "#e6f6f2");
  for (const [x, h] of [[30, 200], [84, 160], [140, 190], [190, 130], [418, 140], [462, 190], [520, 160], [574, 210]]) fir(b, x, 660, h, "#5b9058", "#2c5e54");
  ridge(b, wavy(660, 12, 9), "#c9bf62", "#7f8a40", 0.8, 200);
  const r = rng(5);
  for (let i = 0; i < 120; i++) {
    const y = 680 + r() * 250;
    const x = r() * W;
    line(b, [[x, y + 14], [x + 2, y], [x + (r() - 0.5) * 14, y - 18]], r() < 0.5 ? "#e8d882" : "#8a9a48", 5);
    if (i % 4 === 0) b.fill(circle(x, y - 14, 7), ["#e8756a", "#fff4e0", "#f0b04c"][i % 3]);
  }
  shadow(b, 300, 836, 190, "#3a4a20");
}
// 皇帝：老虎站在岩台，後面是大山
export function emperor(b: Brush) {
  sky(b, [[0, "#c8553f"], [0.35, "#ec8f5c"], [0.62, "#fad09a"], [1, "#fad09a"]]);
  disc(b, 300, 250, 120, "#fff0c8", 2.4, 0.7);
  peak(b, 90, 300, 380, 700, "#a8607a", "#5c3a6a", "#fbe6d6");
  peak(b, 520, 320, 380, 700, "#a05a76", "#543664", "#fbe6d6");
  peak(b, 300, 170, 460, 720, "#8a4a6c", "#3e2a58", "#fff6ea");
  ridge(b, wavy(690, 16, 3), "#6a3a5a", "#33204a", 0.8, 100);
  const slab = (y: number, x0: number, x1: number, c: string, d: string) => {
    b.fill(poly([[x0, y + 12], [x0 + 40, y - 4], [x1 - 30, y - 8], [x1, y + 10], [x1 - 14, y + 60], [x0 + 20, y + 62]]), c);
    b.fill(poly([[x0, y + 12], [x1, y + 10], [x1 - 14, y + 74], [x0 + 20, y + 76]]), d);
  };
  slab(892, -30, 630, "#6e4a5e", "#3c2748");
  slab(838, 60, 560, "#a8705e", "#5c3850");
  shadow(b, 300, 842, 170);
}
// 教皇：海龜游過一層層的地層，裡面有菊石
export function hierophant(b: Brush) {
  sky(b, [[0, "#a8e0d8"], [0.3, "#5fb8c0"], [0.6, "#2f86a0"], [1, "#2f86a0"]]);
  beams(b, 300, "#f4fff0", 0.45, 4, 7);
  disc(b, 300, 60, 60, "#f8fff0", 3, 0.7);
  const cs = ["#efd9a4", "#d99a6c", "#f3e4c0", "#b9684f", "#e2b478", "#8a4a4c", "#c9886a"];
  cs.forEach((c, i) => ridge(b, wavy(590 + i * 50, 9, 3), c, mix(c, "#5a2a48", 0.6), 0.55, 60));
  const amm = (x: number, y: number, q: number) => {
    b.fill(circle(x, y, q), "#8a4a3c");
    const p = new Path2D();
    for (let a = 0; a < 15; a += 0.25) {
      const k = q * (0.94 - a * 0.058);
      if (a) p.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
      else p.moveTo(x + k, y);
    }
    b.line(p, "#fbe8c0", q * 0.13);
  };
  amm(120, 820, 52);
  amm(478, 716, 40);
  amm(420, 884, 34);
  for (const [x, y] of [[250, 740], [330, 800]]) b.fill(poly([[x - 30, y], [x - 6, y - 10], [x + 18, y], [x + 34, y - 12], [x + 34, y + 12], [x + 18, y], [x - 6, y + 10]]), "#fbe8c0");
}
// 戀人：天鵝在夕陽的湖上
export function lovers(b: Brush, part: string) {
  sky(b, [[0, "#6a5a9c"], [0.28, "#d07a94"], [0.5, "#f8b98c"], [0.64, "#feeac0"], [1, "#feeac0"]]);
  disc(b, 300, 470, 132, "#fff3cc", 2.6, 0.8);
  cloud(b, 100, 170, 1, "#f6c0b0", "#8a5a94");
  cloud(b, 490, 120, 0.9, "#f6c0b0", "#8a5a94");
  peak(b, 60, 380, 360, 600, "#a86a90", "#5e4482", "#fde4d4");
  peak(b, 540, 380, 360, 600, "#a86a90", "#5e4482", "#fde4d4");
  sea(b, 598, ["#f6c89c", "#b97a98", "#3f3a78"], "#fff4dc", 5, 40);
  b.shade(poly([[220, 598], [380, 598], [440, 900], [160, 900]]), b.grad([0, 598], [0, 900], [[0, rgba("#fff3cc", 0.9)], [1, rgba("#fff3cc", 0)]]));
  clear(b, part);
  // 天鵝肚子前面的水，和一圈圈的波紋
  b.fill(land([[40, 792], [170, 780], [300, 790], [430, 780], [560, 792]], 812), "#a8729a");
  for (const [y, q] of [[786, 200], [826, 230], [872, 250]]) line(b, [[300 - q, y + 6], [300 - q / 2, y - 5], [300, y + 5], [300 + q / 2, y - 5], [300 + q, y + 6]], "#ffe9d8", 6);
}
// 戰車：袋鼠跳過紅土沙漠
export function chariot(b: Brush) {
  sky(b, [[0, "#2f5f9a"], [0.3, "#7fb4c8"], [0.55, "#fbe3b4"], [1, "#fbe3b4"]]);
  stars(b, 40, 140, 3);
  disc(b, 320, 330, 150, "#fff0c0", 2.2, 0.7);
  // 艾爾斯岩
  const rock = new Path2D("M40 610 C60 540 110 516 180 512 C260 500 360 506 430 516 C500 524 540 560 566 612 Z");
  b.fill(rock, "#c4583a");
  b.shade(rock, b.grad([60, 520], [560, 600], [[0, "rgba(255,190,120,.7)"], [0.4, "rgba(255,190,120,0)"], [1, "rgba(80,24,56,.9)"]]));
  for (let i = 0; i < 8; i++) line(b, [[110 + i * 54, 530 + (i % 3) * 6], [104 + i * 56, 570], [112 + i * 55, 606]], "rgba(90,30,50,.55)", 5);
  ridge(b, wavy(606, 7, 3), "#d9743f", "#8a3440", 0.7, 90);
  ridge(b, wavy(690, 22, 11), "#c85a36", "#6e2840", 0.85, 120, "#f8b070");
  ridge(b, wavy(800, 26, 6), "#a8452f", "#4e1c38", 0.9, 130, "#ee9a5c");
  const r = rng(6);
  for (let i = 0; i < 34; i++) {
    const x = r() * W;
    const y = 650 + r() * 270;
    for (let k = -2; k <= 2; k++) line(b, [[x, y], [x + k * 9, y - 18 - r() * 8]], k % 2 ? "#e2c46a" : "#a89a4c", 4.5);
  }
  shadow(b, 300, 826, 110, "#3a1020");
  for (const [x, y] of [[180, 830], [120, 852], [66, 870]]) shadow(b, x, y, 26, "#3a1020", 0.7);
}
// 隱士：貓頭鷹、雪山、樹枝上的燈
export function hermit(b: Brush, part: string) {
  sky(b, [[0, "#0c1436"], [0.5, "#233a74"], [0.8, "#6a7fb0"], [1, "#6a7fb0"]]);
  stars(b, 120, 520, 21);
  const [x, y] = [300, 110];
  glow(b, x, y, 120, "#fff2c0", 0.8);
  b.fill(poly([[x, y - 44], [x + 9, y - 9], [x + 34, y], [x + 9, y + 9], [x, y + 54], [x - 9, y + 9], [x - 34, y], [x - 9, y - 9]]), "#fff6d4");
  peak(b, 110, 420, 380, 780, "#54699e", "#22336a", "#e8eef8");
  peak(b, 470, 380, 420, 780, "#5b70a4", "#263870", "#f0f4fa");
  ridge(b, wavy(730, 20, 6), "#c4d2ea", "#6a80b4", 0.8, 200);
  for (const [u, h] of [[40, 170], [96, 130], [520, 140], [570, 190]]) fir(b, u, 800, h, "#33508a", "#16285a");
  clear(b, part);
  if (part === "back") {
    glow(b, 476, 770, 170, "#ffcf70", 0.95);
    line(b, [[-10, 736], [150, 724], [420, 716], [610, 690]], "#4a2f3c", 26);
    line(b, [[-10, 730], [150, 718], [420, 710], [610, 684]], "#a88a94", 8);
    line(b, [[476, 716], [476, 744]], "#d9a648", 5);
    b.fill(poly([[452, 748], [500, 748], [508, 818], [444, 818]]), "#fff0b0");
    b.fill(poly([[460, 760], [476, 750], [492, 760], [494, 810], [458, 810]]), "#ffd060");
    for (const q of [[[446, 750], [476, 730], [506, 750]], [[440, 818], [512, 818], [506, 830], [446, 830]]] as Pt[][]) b.fill(poly(q), "#b07a34");
    for (const u of [450, 476, 502]) line(b, [[u, 750], [u + (u - 476) * 0.16, 818]], "#b07a34", 5);
  }
}
// 命運之輪：星軌是轉動的輪子
export function wheel(b: Brush, part: string) {
  sky(b, [[0, "#0e1740"], [0.45, "#26427f"], [0.72, "#7f8ec0"], [1, "#7f8ec0"]]);
  const r = rng(4);
  for (let i = 0; i < 17; i++) {
    const q = 30 + i * 24;
    for (let k = 0; k < 5; k++) {
      const a = r() * 6.283;
      const p = new Path2D();
      p.arc(300, 330, q, a, a + 0.5 + r() * 0.7);
      b.line(p, ["#fff2c8", "#cfe0ff", "#f6c98a", "#fff8e8"][Math.floor(r() * 4)], 4 + r() * 2.4);
    }
  }
  glow(b, 300, 330, 90, "#fff2c8", 0.8);
  b.fill(circle(300, 330, 9), "#fffbe8");
  ridge(b, wavy(668, 22, 8), "#3f5490", "#1e2f66", 0.8, 80);
  sea(b, 690, ["#5a78b4", "#27478a", "#0c1a48"], "#dfeafc", 7, 26);
  clear(b, part);
  waves(b, ["#3d62a2", "#2a4a8a", "#142a62"], "#e8f2fc");
  splash(b, 356, 800, 120, 86, "#c8dcf2", "#f6faff");
}
function waves(b: Brush, cs: string[], foam: string) {
  cs.forEach((c, i) => {
    const y = 790 + i * 52;
    ridge(b, [[-10, y], [100, y - 16], [220, y + 12], [350, y - 14], [480, y + 11], [610, y - 10]], c, mix(c, "#06102e", 0.6), 0.9, 80, foam);
  });
}
function splash(b: Brush, x: number, y: number, w: number, h: number, c: string, d: string) {
  const r = rng(Math.round(x));
  for (const [k, col] of [[1, c], [0.72, d]] as [number, string][]) {
    const pts: Pt[] = [[x - w * k, y + 26]];
    for (let i = 0; i <= 9; i++) pts.push([x - w * k + (2 * w * k * i) / 9, y + 10 - Math.sin((i / 9) * Math.PI) * h * k * (i % 2 ? 1 : 0.5) * (0.7 + r() * 0.5)]);
    pts.push([x + w * k, y + 26]);
    b.fill(land(pts, y + 34), col);
  }
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2;
    const q = h * (0.8 + r() * 1.2);
    b.fill(circle(x + Math.cos(a) * q, y + Math.sin(a) * q, 3 + r() * 5), d);
  }
}
// 正義：丹頂鶴、平衡石、左右對稱的雪山
export function justice(b: Brush) {
  sky(b, [[0, "#7fa4c4"], [0.4, "#c9d8dc"], [0.62, "#fce9cc"], [1, "#fce9cc"]]);
  disc(b, 300, 250, 112, "#fff6d8", 2.6, 0.8);
  for (const s of [-1, 1]) {
    peak(b, 300 + s * 216, 330, 340, 660, "#8fa8bc", "#5a7494", "#ffffff");
    cloud(b, 300 + s * 190, 130, 0.75, "#ffffff", "#a4bcd0");
  }
  b.fill(poly([[0, 652], [W, 652], [W, H], [0, H]]), b.grad([0, 652], [0, H], [[0, "#dfe6e4"], [0.5, "#a9c0cc"], [1, "#6f90ac"]]));
  for (const s of [-1, 1]) b.fill(poly([[300 + s * 216, 830], [300 + s * 60, 656], [300 + s * 372, 656]]), "rgba(108,136,164,.55)");
  // 平衡石：一塊大石頭穩穩停在尖端
  const stone = (x: number) => {
    shadow(b, x, 806, 80, "#27405a");
    b.fill(poly([[x - 52, 806], [x - 30, 740], [x - 8, 712], [x + 10, 712], [x + 34, 748], [x + 54, 806]]), "#7d7a88");
    b.fill(poly([[x + 2, 712], [x + 10, 712], [x + 34, 748], [x + 54, 806], [x + 6, 806]]), "#4e4c66");
    b.fill(blob([[x - 74, 680], [x - 60, 640], [x, 626], [x + 62, 642], [x + 76, 680], [x + 40, 710], [x - 36, 712]]), "#a49c9c");
    b.fill(blob([[x + 8, 632], [x + 62, 642], [x + 76, 680], [x + 40, 710], [x + 4, 712], [x + 24, 676]]), "#6a667c");
    b.fill(blob([[x - 32, 624], [x - 26, 596], [x + 4, 588], [x + 32, 600], [x + 34, 622], [x, 632]]), "#8a8490");
    b.fill(blob([[x + 6, 592], [x + 32, 600], [x + 34, 622], [x + 4, 630], [x + 16, 610]]), "#5a566e");
  };
  stone(112);
  stone(488);
  b.fill(blob([[170, 846], [240, 824], [340, 822], [430, 842], [360, 866], [240, 868]]), "#ffffff");
  shadow(b, 300, 842, 70, "#5a7494");
}
// 吊人：石灰岩洞，洞口透進月光
export function hanged(b: Brush) {
  b.fill(all, b.grad([0, 0], [0, H], [[0, "#2a1f4c"], [0.6, "#4a3a74"], [1, "#1c1638"]]));
  const hole = blob([[56, 470], [110, 260], [300, 170], [490, 260], [546, 470], [500, 660], [300, 730], [100, 660]]);
  b.fill(hole, b.grad([0, 230], [0, 700], [[0, "#5a7fc0"], [0.6, "#b4bce0"], [1, "#f3dcc8"]]));
  b.c.save();
  b.c.clip(hole);
  disc(b, 300, 610, 66, "#fff2cc", 3, 0.7);
  ridge(b, wavy(650, 12, 3), "#6a6aa4", "#3c3a74", 0.7, 60);
  b.c.restore();
  b.line(hole, "rgba(230,214,240,.55)", 7);
  ridge(b, wavy(806, 20, 7), "#5a477f", "#1c1438", 0.9, 120, "#a894c4");
  const r = rng(13);
  for (let i = 0; i < 15; i++) {
    const x = i * 43 + r() * 16;
    const mid = Math.abs(x - 300) < 120;
    spike(b, x, -4, 44 + r() * 26, mid ? 150 + r() * 40 : 120 + r() * 170, "#9a84b8", "#54437c", false);
  }
  for (const [x, h] of [[40, 230], [96, 130], [520, 150], [568, 250], [160, 80], [452, 90]]) spike(b, x, 850, 62, h, "#8a74ac", "#44346c");
  b.fill(blob([[180, 890], [300, 872], [420, 890], [300, 910]]), "#8fa4d4");
  b.fill(blob([[240, 890], [300, 882], [360, 890], [300, 897]]), "#fff2cc");
}
// 死神：烏鴉、落日、火山灰裡開的花
export function death(b: Brush) {
  sky(b, [[0, "#2e2350"], [0.3, "#7a3a6a"], [0.55, "#dc6a58"], [0.72, "#f8b070"], [1, "#f8b070"]]);
  disc(b, 300, 610, 190, "#ffd58c", 2, 0.7);
  for (let i = 0; i < 5; i++) b.fill(poly([[90, 520 + i * 34], [510, 520 + i * 34], [510, 526 + i * 36], [90, 526 + i * 36]]), "rgba(220,106,88,.4)");
  ridge(b, wavy(650, 18, 5), "#6a3a62", "#2e1c42", 0.8, 90);
  ridge(b, wavy(716, 14, 9), "#4c3a54", "#1c1430", 0.9, 160);
  for (const [x, h, s] of [[60, 230, 1], [540, 270, -1]]) {
    line(b, [[x, 760], [x + 6 * s, 760 - h * 0.5], [x + 2 * s, 760 - h]], "#241834", 17);
    line(b, [[x + 5 * s, 760 - h * 0.45], [x + 40 * s, 760 - h * 0.7], [x + 46 * s, 760 - h * 0.95]], "#241834", 9);
    line(b, [[x + 4 * s, 760 - h * 0.66], [x - 26 * s, 760 - h * 0.86]], "#241834", 8);
  }
  shadow(b, 300, 812, 150);
  const flower = (x: number, y: number, k: number) => {
    line(b, [[x, y], [x - 4, y - 40 * k], [x, y - 74 * k]], "#7fa860", 7 * k);
    b.fill(blob([[x, y - 20 * k], [x + 26 * k, y - 44 * k], [x + 34 * k, y - 34 * k], [x + 14 * k, y - 16 * k]]), "#8fb868");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      b.fill(circle(x + Math.cos(a) * 17 * k, y - 80 * k + Math.sin(a) * 17 * k, 12 * k), "#fffaf0");
    }
    b.fill(circle(x, y - 80 * k, 10 * k), "#f0b040");
  };
  glow(b, 470, 800, 110, "#fff0d0", 0.6);
  flower(470, 890, 1.15);
  flower(118, 900, 0.8);
  flower(400, 916, 0.6);
}
// 節制：海豚、彩虹，一邊雨一邊晴
export function temperance(b: Brush, part: string) {
  sky(b, [[0, "#6fa8cc"], [0.4, "#b9dcdc"], [0.7, "#fdf0cc"], [1, "#fdf0cc"]]);
  disc(b, 110, 170, 70, "#fff3c0", 3.2, 0.8);
  ["#d9605a", "#ee9a54", "#f6d06a", "#7fb870", "#4f9ac0", "#7a6ab0"].forEach((c, i) => {
    const p = new Path2D();
    p.arc(300, 700, 300 - i * 17, Math.PI, 0);
    b.line(p, c, 17);
  });
  for (const [x, y, s] of [[480, 150, 1.1], [540, 210, 0.9], [420, 214, 0.8]]) cloud(b, x, y, s, "#9aa8c4", "#4c5a88");
  const r = rng(3);
  for (let i = 0; i < 34; i++) {
    const x = 380 + r() * 220;
    const y = 250 + r() * 330;
    line(b, [[x, y], [x - 8, y + 26]], "#e4eef8", 4);
  }
  ridge(b, wavy(690, 16, 5), "#7fb0a8", "#3f7a8a", 0.7, 60);
  sea(b, 700, ["#6fc4c4", "#2a8aa4", "#0f3f6c"], "#f4fbf4", 4, 24);
  clear(b, part);
  waves(b, ["#3f9fb0", "#2a7f9c", "#14527c"], "#f4fbf4");
  splash(b, 270, 800, 116, 84, "#c4e6ea", "#fafff8");
}
// 惡魔：深海裡被錨鏈困住的章魚
export function devil(b: Brush) {
  sky(b, [[0, "#1f3a5c"], [0.35, "#1c2250"], [0.7, "#3a1a48"], [1, "#6a1f3c"]]);
  beams(b, 300, "#8fc0d8", 0.16, 3, 5);
  glow(b, 300, 800, 420, "#ff6a3c", 0.75);
  const r = rng(6);
  for (const [x, h, w] of [[40, 420, 110], [150, 250, 90], [470, 280, 100], [570, 460, 120]]) spike(b, x, 900, w, h, "#4a2a56", "#1c1236");
  ridge(b, wavy(826, 14, 5), "#3a1c40", "#12081e", 0.9, 90, "#e8583c");
  for (const [x, y] of [[90, 870], [230, 898], [380, 876], [520, 900]]) {
    line(b, [[x - 50, y], [x - 14, y - 9], [x + 16, y + 6], [x + 54, y - 5]], "#ff8a40", 9);
    line(b, [[x - 40, y], [x - 14, y - 8], [x + 16, y + 5], [x + 44, y - 4]], "#ffe08a", 3.4);
  }
  const chain = (x0: number, x1: number, y0: number, y1: number) => {
    const n = 15;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 60;
      const p = new Path2D();
      p.ellipse(x, y, i % 2 ? 9 : 19, 14, Math.atan2(y1 - y0, x1 - x0), 0, 7);
      b.line(p, i % 2 ? "#8a8fa8" : "#c4c8d8", 7);
    }
  };
  chain(-20, 210, 200, 700);
  chain(620, 390, 200, 700);
  for (let i = 0; i < 22; i++) b.line(circle(r() * W, r() * 700, 4 + r() * 7), "rgba(190,224,240,.55)", 3);
}
// 高塔：柱狀玄武岩的塔崩掉，山羊跳開
export function tower(b: Brush) {
  sky(b, [[0, "#17163c"], [0.4, "#4a2a5e"], [0.7, "#c4504c"], [1, "#f29a54"]]);
  const r = rng(9);
  for (let i = 0; i < 20; i++) {
    const [x, y, q] = [r() * W, r() * 170 - 30, 60 + r() * 50];
    b.fill(circle(x, y, q * 1.3, q), mix("#3a2c54", "#1c1734", r()));
    b.shade(circle(x, y, q * 1.3, q), b.grad([0, y], [0, y + q], [[0, "rgba(220,130,130,0)"], [1, "rgba(220,130,130,.5)"]]));
  }
  glow(b, 200, 330, 260, "#ffe0b0", 0.7);
  bolt(b, 176, 60, 270, 5, 9);
  ridge(b, wavy(720, 20, 4), "#7a3a54", "#2c1838", 0.9, 120);
  // 塔：六根柱子，頂端裂開往右倒
  for (let i = 0; i < 6; i++) {
    const x = 84 + i * 40;
    const top = [380, 330, 350, 400, 440, 500][i];
    const c = mix("#8a7a90", "#4c4060", i / 5);
    b.fill(poly([[x, H], [x, top + 12], [x + 20, top], [x + 22, H]]), c);
    b.fill(poly([[x + 20, H], [x + 20, top], [x + 40, top + 14], [x + 40, H]]), mix(c, "#1c1434", 0.45));
    for (let y = top + 70; y < 900; y += 96 + i * 7) line(b, [[x, y], [x + 20, y + 8], [x + 40, y]], "rgba(24,16,44,.7)", 5);
  }
  for (const [x, y, s, a] of [[340, 440, 34, 0.5], [396, 372, 26, 1], [300, 300, 24, 0.2], [120, 270, 22, 2], [70, 350, 28, 0.8], [420, 640, 30, 0.7], [470, 760, 36, 0.3], [352, 560, 22, 1.4]]) {
    const pts = (k: number): Pt[] => [0, 1, 2, 3, 4].map((i) => [x + Math.cos(a + i * 1.257) * s * k, y + Math.sin(a + i * 1.257) * s * k * 1.2]);
    b.fill(poly(pts(1)), "#6a5a78");
    b.fill(poly([pts(1)[0], pts(1)[1], pts(1)[2], [x, y]]), "#a08ea4");
  }
  for (let i = 0; i < 24; i++) b.fill(circle(100 + r() * 340, 260 + r() * 420, 3 + r() * 5), r() < 0.5 ? "#ffd070" : "#ff8a48");
  ridge(b, wavy(850, 18, 8), "#43284a", "#160e26", 0.9, 90, "#c4584c");
}
// 星星：企鵝、極光、冰原
export function star(b: Brush) {
  sky(b, [[0, "#0a1236"], [0.5, "#1c3a6c"], [0.76, "#4f86a4"], [1, "#4f86a4"]]);
  const au = (y: number, c: string, d: string, sd: number) => {
    const pts = wavy(y, 46, sd, 7);
    for (let i = 0; i < 46; i++) {
      const k = i / 45;
      const u = k * (pts.length - 1);
      const j = Math.min(pts.length - 2, Math.floor(u));
      const yy = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * (u - j);
      const x = k * W;
      b.fill(poly([[x - 8, yy], [x + 8, yy], [x + 11, yy - 170 - (i % 5) * 18], [x - 2, yy - 170 - (i % 5) * 18]]), b.grad([0, yy], [0, yy - 230], [[0, rgba(c, 0.85)], [0.35, rgba(c, 0.5)], [0.8, rgba(d, 0.25)], [1, rgba(d, 0)]]));
    }
  };
  stars(b, 90, 520, 8);
  au(330, "#7ff0c0", "#8a6ad0", 4);
  au(450, "#a4f4d0", "#5a9ad0", 9);
  const st = (x: number, y: number, q: number) => {
    glow(b, x, y, q * 3, "#fff4c8", 0.8);
    b.fill(poly([[x, y - q], [x + q * 0.2, y - q * 0.2], [x + q, y], [x + q * 0.2, y + q * 0.2], [x, y + q], [x - q * 0.2, y + q * 0.2], [x - q, y], [x - q * 0.2, y - q * 0.2]]), "#fff8dc");
  };
  st(430, 130, 58);
  for (const [x, y] of [[90, 90], [200, 170], [320, 70], [540, 260], [70, 270], [250, 40], [530, 60]]) st(x, y, 19);
  peak(b, 90, 470, 340, 720, "#8fb8d0", "#4a78a8", "#f0f8fc");
  peak(b, 520, 440, 330, 720, "#9cc4d8", "#5080ae", "#f6fbfd");
  b.fill(poly([[0, 706], [W, 706], [W, H], [0, H]]), "#2f6a94");
  for (const [x, y, w] of [[90, 738, 100], [500, 746, 110], [320, 728, 60]]) b.fill(blob([[x - w, y], [x - w * 0.5, y - 10], [x + w * 0.6, y - 9], [x + w, y + 2], [x, y + 12]]), "#d8ecf4");
  ridge(b, [[-10, 800], [140, 782], [300, 790], [460, 780], [610, 798]], "#eef6fa", "#7fa8cc", 0.85, 140);
  shadow(b, 300, 852, 90, "#33567f");
}
// 太陽：狐獴、大太陽、向日葵
export function sun(b: Brush) {
  sky(b, [[0, "#f09a4c"], [0.4, "#f8c468"], [0.7, "#fdeab0"], [1, "#fdeab0"]]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.283;
    const w = i % 2 ? 0.055 : 0.085;
    const q = i % 2 ? 330 : 420;
    b.fill(poly([[300 + Math.cos(a - w) * 170, 330 + Math.sin(a - w) * 170], [300 + Math.cos(a) * q, 330 + Math.sin(a) * q], [300 + Math.cos(a + w) * 170, 330 + Math.sin(a + w) * 170]]), i % 2 ? "#ffe08a" : "#ee8a40");
  }
  disc(b, 300, 330, 158, "#fff0b4", 1.7, 0.7);
  ridge(b, wavy(690, 20, 5), "#e2a04c", "#a85a3c", 0.7, 100);
  ridge(b, wavy(776, 16, 8), "#cf8440", "#7a3a38", 0.8, 150, "#f8d080");
  const fl = (x: number, y: number, k: number) => {
    line(b, [[x, H], [x + 6, (y + H) / 2], [x, y]], "#5f7f3c", 11 * k);
    for (const s of [-1, 1]) b.fill(blob([[x, y + 110 * k], [x + s * 34 * k, y + 76 * k], [x + s * 60 * k, y + 84 * k], [x + s * 30 * k, y + 112 * k]]), "#7a9c48");
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      b.fill(poly([[x + Math.cos(a - 0.2) * 26 * k, y + Math.sin(a - 0.2) * 26 * k], [x + Math.cos(a) * 62 * k, y + Math.sin(a) * 62 * k], [x + Math.cos(a + 0.2) * 26 * k, y + Math.sin(a + 0.2) * 26 * k]]), i % 2 ? "#ffd24c" : "#f4a834");
    }
    b.fill(circle(x, y, 29 * k), "#6e3a2c");
    b.fill(circle(x - 5 * k, y - 5 * k, 15 * k), "#96543a");
  };
  fl(88, 650, 1);
  fl(516, 640, 1.05);
  fl(170, 780, 0.8);
  fl(440, 790, 0.78);
  shadow(b, 300, 866, 110, "#5a2a20");
}
// 審判：老鷹、流星雨、從地平線升起的光
export function judgement(b: Brush) {
  sky(b, [[0, "#141c4c"], [0.35, "#3f4a94"], [0.6, "#c47aa0"], [0.76, "#fcc894"], [1, "#fcc894"]]);
  stars(b, 90, 420, 17);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI + (i / 10) * Math.PI;
    b.fill(poly([[300, 730], [300 + Math.cos(a - 0.05) * 760, 730 + Math.sin(a - 0.05) * 760], [300 + Math.cos(a + 0.05) * 760, 730 + Math.sin(a + 0.05) * 760]]), b.rad([300, 730], 620, [[0, "rgba(255,240,200,.75)"], [1, "rgba(255,240,200,0)"]]));
  }
  for (const [x, y, l] of [[110, 120, 110], [500, 90, 130], [540, 270, 90], [70, 300, 80], [330, 60, 90]]) {
    b.fill(poly([[x, y], [x + l, y - l * 0.62], [x + 8, y + 9]]), "rgba(255,248,224,.85)");
    b.fill(circle(x + 2, y + 3, 8), "#fffbe8");
  }
  disc(b, 300, 730, 96, "#fff2c4", 2.8, 0.9);
  // 從很高的地方看：地平線是彎的
  const e = new Path2D();
  e.ellipse(300, 1330, 760, 620, 0, 0, 7);
  b.fill(e, "#2f5a8c");
  b.shade(e, b.grad([0, 710], [0, H], [[0, "rgba(160,216,232,.9)"], [0.25, "rgba(70,130,180,0)"], [1, "rgba(12,26,70,.9)"]]));
  b.line(e, "#cfeef4", 7);
  for (const q of [[[60, 800], [130, 770], [210, 786], [230, 830], [160, 866], [80, 850]], [[330, 780], [420, 764], [520, 800], [500, 850], [420, 834], [380, 870]], [[230, 900], [290, 886], [330, 920], [260, 950]]] as Pt[][]) b.fill(blob(q), "#6fa070");
  for (const [x, y] of [[190, 760], [440, 900], [300, 846]]) b.fill(blob([[x - 70, y], [x - 20, y - 10], [x + 50, y - 6], [x + 80, y + 4], [x, y + 10]]), "#f4f8f8");
}
// 世界：鯨鯊游在珊瑚圍成的圈裡
export function world(b: Brush) {
  sky(b, [[0, "#7fdcd8"], [0.35, "#3aa4bc"], [0.75, "#1c5c92"], [1, "#143a6c"]]);
  beams(b, 300, "#f0fff4", 0.4, 8, 7);
  disc(b, 300, 430, 210, "#8fe0dc", 1.5, 0.7);
  const cs = ["#ee7a6c", "#f4b05c", "#c86a9c", "#f29a86", "#7fc48a", "#e8d070", "#9a7ac4"];
  const n = 30;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    b.c.save();
    b.c.translate(300 + Math.cos(a) * 262, 440 + Math.sin(a) * 344);
    b.c.rotate(a - Math.PI / 2);
    coral(b, 0, 26, 0.62 + (i % 3) * 0.1, cs[i % cs.length], [1, 0, 2][i % 3], i);
    b.c.restore();
  }
  const r = rng(5);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.283;
    const x = 300 + Math.cos(a) * (90 + r() * 80);
    const y = 440 + Math.sin(a) * (170 + r() * 70);
    const s = r() < 0.5 ? -1 : 1;
    b.fill(poly([[x - 13 * s, y], [x, y - 7], [x + 11 * s, y], [x + 21 * s, y - 8], [x + 21 * s, y + 8], [x + 11 * s, y], [x, y + 7]]), i % 2 ? "#ffd270" : "#fff4dc");
  }
}
void [GOLD, ramp, curve];
