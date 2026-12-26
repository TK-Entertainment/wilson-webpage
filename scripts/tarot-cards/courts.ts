// 16 張宮廷牌的景：動物住在各自的圈層裡，花色的東西放在旁邊
import {
  Brush, H, W, all, beams, blob, bolt, circle, cloud, coin, coral, cup, disc, fir, glow, kelp, line, mix, peak, poly, rgba, ridge, rng, sea, shadow, sky, spike, stars, sword, torch, wavy, type Pt,
} from "./kit";

const grass = (b: Brush, n: number, y0: number, c: string, d: string, seed: number, h = 24) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = y0 + r() * (H - y0);
    line(b, [[x, y + 10], [x + 2, y - h * 0.3], [x + (r() - 0.5) * 18, y - h]], r() < 0.5 ? c : d, 5);
  }
};
// 金合歡：平平的樹頂
const acacia = (b: Brush, x: number, y: number, k: number, c: string, d: string) => {
  line(b, [[x, y], [x + 6 * k, y - 80 * k], [x - 4 * k, y - 150 * k]], "#4a2a30", 13 * k);
  line(b, [[x + 4 * k, y - 90 * k], [x + 56 * k, y - 160 * k]], "#4a2a30", 8 * k);
  line(b, [[x, y - 110 * k], [x - 60 * k, y - 160 * k]], "#4a2a30", 8 * k);
  for (const [dx, dy, w] of [[0, -178, 130], [-60, -160, 84], [64, -162, 88]]) {
    const u = x + dx * k;
    const v = y + dy * k;
    b.fill(blob([[u - w * k, v + 10 * k], [u - w * 0.5 * k, v - 22 * k], [u + w * 0.4 * k, v - 24 * k], [u + w * k, v + 8 * k], [u, v + 18 * k]]), dy < -170 ? c : d);
  }
};
const clear = (b: Brush, part: string) => {
  if (part === "front") b.c.clearRect(0, 0, W, H);
};
const bubbles = (b: Brush, seed: number, n = 20) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) b.line(circle(r() * W, r() * 800, 4 + r() * 8), "rgba(232,250,250,.7)", 3);
};
const fish = (b: Brush, x: number, y: number, s: number, c: string) => b.fill(poly([[x - 14 * s, y], [x, y - 8 * Math.abs(s)], [x + 12 * s, y], [x + 24 * s, y - 9 * Math.abs(s)], [x + 24 * s, y + 9 * Math.abs(s)], [x + 12 * s, y], [x, y + 8 * Math.abs(s)]]), c);

/* 權杖：岩石圈 */
export function wands_page(b: Brush) {
  sky(b, [[0, "#e8825c"], [0.4, "#f8b878"], [0.66, "#fdeabc"], [1, "#fdeabc"]]);
  disc(b, 430, 230, 84, "#fff2c8", 3, 0.7);
  cloud(b, 130, 150, 0.9, "#fde0c0", "#d9745c");
  ridge(b, wavy(570, 34, 5), "#d98a5c", "#a04a4c", 0.7, 110);
  for (const [x, h, w] of [[70, 240, 90], [150, 150, 70], [530, 200, 90]]) spike(b, x, 690, w, h, "#c4683f", "#7a3440");
  ridge(b, wavy(676, 16, 8), "#b85a38", "#6a2838", 0.85, 170, "#f0a468");
  ridge(b, wavy(800, 14, 3), "#8a3f34", "#3c1830", 0.9, 130, "#d9804c");
  grass(b, 40, 700, "#e2b45c", "#9a7a3c", 4);
  shadow(b, 270, 850, 150, "#2a0c1c");
  torch(b, 508, 850, 220, 0.05, 1.3);
}
export function wands_knight(b: Brush) {
  sky(b, [[0, "#f0a04c"], [0.4, "#f9cc74"], [0.64, "#fff0bc"], [1, "#fff0bc"]]);
  disc(b, 160, 230, 92, "#fff6d0", 3, 0.7);
  ridge(b, wavy(560, 16, 5), "#c9a070", "#9a6a5c", 0.6, 90);
  acacia(b, 470, 640, 1.1, "#8a9a4c", "#6a7a40");
  acacia(b, 60, 610, 0.6, "#a0a858", "#7f8a48");
  ridge(b, wavy(620, 8, 7), "#e2b458", "#b0703c", 0.8, 200);
  // 跑起來的塵土
  for (const [x, y, q] of [[520, 830, 60], [450, 850, 46], [580, 800, 50], [390, 862, 32]]) b.fill(circle(x, y, q, q * 0.6), mix("#f6dca0", "#e0b070", (x % 7) / 7));
  grass(b, 110, 640, "#fbdc84", "#b8843c", 9, 30);
  shadow(b, 300, 850, 180, "#5a2a18");
  torch(b, 84, 880, 220, -0.05, 1.3);
}
export function wands_queen(b: Brush) {
  sky(b, [[0, "#5a3a78"], [0.3, "#c45a70"], [0.55, "#f59a5c"], [0.72, "#ffd88c"], [1, "#ffd88c"]]);
  disc(b, 300, 470, 170, "#ffe8a4", 2, 0.7);
  ridge(b, wavy(616, 12, 3), "#a8506a", "#5a2c58", 0.7, 90);
  acacia(b, 110, 690, 1.5, "#4c3a4c", "#3a2a44");
  acacia(b, 540, 670, 0.9, "#5c4050", "#44304a");
  ridge(b, wavy(690, 10, 9), "#c9843f", "#6e3440", 0.85, 200);
  grass(b, 110, 700, "#f4b85c", "#8a5038", 12, 30);
  shadow(b, 300, 866, 170, "#33101c");
  torch(b, 520, 890, 230, 0.04, 1.35);
}
export function wands_king(b: Brush) {
  sky(b, [[0, "#2c1f4c"], [0.35, "#7a3460"], [0.6, "#e0604c"], [0.76, "#f8ac64"], [1, "#f8ac64"]]);
  stars(b, 50, 220, 5);
  for (const [x, y, q] of [[330, 250, 40], [370, 200, 56], [430, 150, 70], [340, 130, 60], [500, 100, 74], [400, 70, 76]]) {
    b.fill(circle(x, y, q), "#6a4468");
    b.shade(circle(x, y, q), b.grad([x + q, y - q], [x - q, y + q], [[0, "rgba(30,18,48,.8)"], [1, "rgba(255,150,96,.7)"]]));
  }
  glow(b, 320, 300, 200, "#ff9a4c", 0.9);
  peak(b, 320, 290, 560, 700, "#7a4058", "#34204a");
  for (const q of [[[320, 296], [326, 380], [300, 450], [330, 540], [310, 640]], [[326, 296], [370, 390], [390, 480], [440, 580]]] as Pt[][]) {
    line(b, q, "#d9482f", 15);
    line(b, q, "#ffb04c", 7);
  }
  ridge(b, wavy(684, 12, 4), "#a05040", "#421c38", 0.9, 180, "#f0a060");
  grass(b, 60, 720, "#d99a4c", "#6a3a38", 6, 26);
  shadow(b, 290, 856, 200, "#1c0a1c");
  torch(b, 82, 896, 230, -0.04, 1.35);
}

/* 聖杯：水圈 */
export function cups_page(b: Brush) {
  sky(b, [[0, "#9ae6dc"], [0.4, "#4cb4c4"], [0.8, "#1f6f9c"], [1, "#1f6f9c"]]);
  beams(b, 260, "#f4fff4", 0.42, 3, 7);
  ridge(b, wavy(730, 26, 4), "#2f86a4", "#174a78", 0.7, 100);
  for (const [x, h, k] of [[50, 330, 2], [560, 380, 5], [510, 240, 7]]) kelp(b, x, 850, h, "#5fb878", "#2c7a6c", k);
  ridge(b, wavy(820, 12, 7), "#f0d8a4", "#a88a84", 0.8, 110);
  coral(b, 110, 850, 1.3, "#ee7a6c", 0, 3);
  coral(b, 210, 890, 0.9, "#f4b05c", 1, 1);
  coral(b, 500, 880, 1.1, "#c86a9c", 2, 2);
  coral(b, 60, 900, 0.8, "#9a7ac4", 1, 1);
  for (const [x, y, s] of [[120, 250, 1], [170, 290, 0.8], [90, 310, 0.9], [500, 190, -1], [540, 230, -0.8]]) fish(b, x, y, s, "#ffd270");
  bubbles(b, 4);
  cup(b, 408, 896, 1.35);
}
export function cups_knight(b: Brush, part: string) {
  sky(b, [[0, "#f3b48c"], [0.3, "#fbdcb0"], [0.5, "#fdf2d4"], [1, "#fdf2d4"]]);
  disc(b, 450, 170, 66, "#fff6d4", 3, 0.7);
  for (const [x, h] of [[40, 230], [100, 180], [520, 200], [570, 250], [160, 130], [460, 130]]) fir(b, x, 420, h, "#c8683c", "#7a3444");
  // 瀑布
  b.fill(poly([[0, 400], [W, 400], [W, H], [0, H]]), "#7a5a5c");
  b.fill(poly([[110, 396], [490, 396], [520, 800], [80, 800]]), "#cfeaec");
  const r = rng(6);
  for (let i = 0; i < 26; i++) {
    const x = 112 + r() * 370;
    const y = 400 + r() * 220;
    line(b, [[x, y], [x + (x - 300) * 0.04, y + 90 + r() * 90]], r() < 0.55 ? "#ffffff" : "#7fbccc", 8 + r() * 8);
  }
  for (const [x, y, w] of [[40, 470, 90], [50, 600, 110], [30, 730, 120], [560, 460, 90], [560, 590, 100], [570, 720, 120]]) {
    b.fill(blob([[x - w, y], [x - w * 0.6, y - 60], [x + w * 0.4, y - 66], [x + w * 0.86, y - 10], [x + w * 0.6, y + 80], [x - w, y + 90]]), "#8a6a66");
    b.fill(blob([[x - w * 0.6, y - 60], [x + w * 0.4, y - 66], [x + w * 0.7, y - 36], [x, y - 28]]), "#7f9a5c");
  }
  sea(b, 800, ["#8fd0d4", "#3f94a8", "#1c587c"], "#ffffff", 5, 16);
  cup(b, 520, 660, 0.95);
  clear(b, part);
  for (let i = 0; i < 9; i++) b.fill(circle(40 + i * 66, 806 + (i % 2) * 14, 52, 34), i % 2 ? "#eefafa" : "#d0ecee");
  ridge(b, wavy(850, 10, 5), "#4fa4b4", "#1c587c", 0.8, 90, "#ffffff");
}
export function cups_queen(b: Brush) {
  sky(b, [[0, "#c4f0e0"], [0.35, "#6cc8c4"], [0.75, "#2f8aa0"], [1, "#2f8aa0"]]);
  beams(b, 330, "#ffffff", 0.45, 6, 7);
  ridge(b, wavy(700, 20, 4), "#3a96a4", "#1f6480", 0.7, 100);
  ridge(b, wavy(800, 14, 8), "#e6dcae", "#8a9a84", 0.8, 130);
  const r = rng(8);
  for (let i = 0; i < 90; i++) {
    const x = r() * W;
    const y = 800 + r() * 150;
    const h = 60 + r() * 70;
    line(b, [[x, y], [x + 6, y - h * 0.5], [x + 14 + r() * 16, y - h]], ["#5fae6c", "#8ac878", "#2f7f64"][i % 3], 8);
  }
  for (const [x, y, s] of [[90, 200, 1], [130, 240, 0.8], [520, 640, -1], [480, 676, -0.8]]) fish(b, x, y, s, "#fff0b8");
  bubbles(b, 9);
  cup(b, 512, 900, 1.2);
}
export function cups_king(b: Brush) {
  sky(b, [[0, "#5fb4cc"], [0.2, "#2c74a8"], [0.5, "#17407c"], [1, "#0a1a44"]]);
  beams(b, 340, "#e4f8f8", 0.42, 5, 7);
  ridge(b, wavy(760, 40, 4), "#1c3a74", "#0c1c48", 0.8, 110);
  ridge(b, wavy(850, 18, 6), "#142a5c", "#070f30", 0.9, 90, "#3f6aa4");
  // 大王烏賊沉在底下
  const g = "#c4685c";
  b.fill(blob([[92, 690], [116, 632], [140, 690], [136, 744], [98, 744]]), g);
  b.fill(poly([[116, 626], [80, 668], [116, 660], [152, 668]]), "#e08a74");
  for (let i = 0; i < 6; i++) line(b, [[100 + i * 7, 744], [84 + i * 14, 790], [96 + i * 9, 836]], i % 2 ? g : "#e08a74", 7);
  b.fill(circle(106, 730, 7), "#fff4dc");
  bubbles(b, 3, 26);
  glow(b, 440, 830, 150, "#ffe0a0", 0.7);
  cup(b, 440, 896, 1.35);
}

/* 寶劍：大氣圈 */
const seaOfClouds = (b: Brush, y: number, c: string, d: string, lit: string, seed: number, s = 1) => {
  const r = rng(seed);
  b.fill(poly([[0, y], [W, y], [W, H], [0, H]]), c);
  for (let x = -40; x < W + 50; x += 48 * s) {
    const q = (42 + r() * 34) * s;
    const p = circle(x + r() * 20, y - r() * 26 * s, q);
    b.fill(p, c);
    b.shade(p, b.grad([0, y - q], [0, y + q], [[0, rgba(lit, 0.95)], [0.45, rgba(lit, 0)], [1, rgba(d, 0.8)]]));
  }
  b.shade(poly([[0, y], [W, y], [W, H], [0, H]]), b.grad([0, y], [0, y + 130], [[0, rgba(d, 0)], [1, rgba(d, 0.9)]]));
};
export function swords_page(b: Brush) {
  sky(b, [[0, "#8fc8dc"], [0.4, "#cfe8e0"], [0.7, "#fdf0d0"], [1, "#fdf0d0"]]);
  disc(b, 440, 170, 70, "#fff8dc", 3, 0.7);
  for (let k = 0; k < 6; k++) {
    const y = 110 + k * 88;
    line(b, [[-10, y + 20], [140, y - 14], [300, y + 14], [460, y - 18], [610, y + 6]], "rgba(255,255,255,.75)", 9 - (k % 3) * 2);
  }
  ridge(b, wavy(690, 30, 5), "#a4c4b4", "#5f94a0", 0.7, 110);
  // 蜂鳥要去的花
  const fl = (x: number, y: number, k: number, c: string) => {
    line(b, [[x - 30, H], [x - 18, (y + H) / 2], [x, y]], "#4f8a58", 9 * k);
    b.fill(blob([[x - 20, y + 130 * k], [x + 30 * k, y + 96 * k], [x + 60 * k, y + 104 * k], [x + 20 * k, y + 136 * k]]), "#6fa864");
    for (let i = 0; i < 5; i++) {
      const a = -2.5 + i * 0.48;
      b.fill(blob([[x, y], [x + Math.cos(a - 0.3) * 40 * k, y + Math.sin(a - 0.3) * 40 * k], [x + Math.cos(a) * 74 * k, y + Math.sin(a) * 74 * k], [x + Math.cos(a + 0.3) * 40 * k, y + Math.sin(a + 0.3) * 40 * k]]), i % 2 ? c : mix(c, "#7a2a50", 0.3));
    }
    b.fill(circle(x, y, 13 * k), "#ffd070");
  };
  fl(84, 560, 1.15, "#ee6a64");
  fl(180, 740, 0.9, "#f29a6c");
  fl(40, 790, 0.8, "#e0608a");
  sword(b, 480, 540, 330, 17, 0.05);
  seaOfClouds(b, 860, "#e4eef0", "#8fb4c4", "#ffffff", 3, 0.9);
}
export function swords_knight(b: Brush) {
  sky(b, [[0, "#1c2444"], [0.4, "#46548a"], [0.7, "#a08cb0"], [1, "#a08cb0"]]);
  const r = rng(7);
  for (let i = 0; i < 18; i++) {
    const [x, y, q] = [r() * W, r() * 150 - 30, 56 + r() * 50];
    b.fill(circle(x, y, q * 1.4, q), mix("#4a5078", "#232a4c", r()));
    b.shade(circle(x, y, q * 1.4, q), b.grad([0, y], [0, y + q], [[0, "rgba(176,184,220,0)"], [1, "rgba(176,184,220,.55)"]]));
  }
  bolt(b, 100, 130, 400, 6, 7);
  bolt(b, 480, 120, 350, 2, 6);
  for (let i = 0; i < 60; i++) {
    const x = r() * 680;
    const y = 180 + r() * 480;
    line(b, [[x, y], [x - 24, y + 50]], "rgba(206,216,244,.5)", 3.4);
  }
  peak(b, 110, 580, 360, 800, "#5a6494", "#2c3462");
  peak(b, 500, 560, 340, 800, "#5a6494", "#2c3462");
  sword(b, 300, 560, 330, 18, 0);
  seaOfClouds(b, 800, "#7d84ac", "#2c3462", "#c9cce4", 5);
}
export function swords_queen(b: Brush) {
  sky(b, [[0, "#7ab4d4"], [0.4, "#c4e0e4"], [0.62, "#fdf2d8"], [1, "#fdf2d8"]]);
  disc(b, 150, 190, 72, "#fffae0", 3, 0.7);
  cloud(b, 470, 130, 1, "#ffffff", "#9cc0d4");
  cloud(b, 90, 380, 0.8, "#ffffff", "#9cc0d4");
  sea(b, 620, ["#7fc4cc", "#3a8cac", "#1c5484"], "#ffffff", 5, 40);
  // 海崖
  const cl = poly([[W + 5, 430], [470, 440], [440, 470], [452, 560], [426, 640], [440, 760], [400, H + 5], [W + 5, H + 5]]);
  b.fill(cl, "#eee4d4");
  b.shade(cl, b.grad([420, 0], [600, 0], [[0, "rgba(94,110,150,0)"], [1, "rgba(94,110,150,.7)"]]));
  for (let i = 0; i < 8; i++) line(b, [[430, 500 + i * 56], [520, 508 + i * 56], [610, 494 + i * 56]], "rgba(150,132,132,.7)", 6);
  b.fill(blob([[456, 446], [520, 424], [620, 420], [620, 456], [500, 462]]), "#86ac64");
  for (const [x, y] of [[90, 480], [130, 500], [200, 470]]) line(b, [[x - 15, y - 8], [x - 5, y - 8], [x, y], [x + 6, y - 9], [x + 16, y - 8]], "#4a6a8c", 5);
  sword(b, 532, 226, 220, 14, 0.03);
  ridge(b, wavy(880, 12, 5), "#2f78a0", "#123a68", 0.8, 60, "#ffffff");
}
export function swords_king(b: Brush) {
  sky(b, [[0, "#6a8ac0"], [0.35, "#b4b4d4"], [0.6, "#f6d4bc"], [1, "#f6d4bc"]]);
  disc(b, 440, 230, 84, "#fff4d8", 3, 0.7);
  cloud(b, 130, 140, 1, "#f4eef4", "#8f98c4");
  // 峽谷的平頂山
  for (const [x, t, w, c] of [[60, 480, 200, "#b9808c"], [540, 450, 220, "#b07a8c"], [330, 540, 140, "#c4949a"]] as [number, number, number, string][]) {
    b.fill(poly([[x - w * 0.5, 760], [x - w * 0.42, t + 60], [x - w * 0.36, t], [x + w * 0.36, t], [x + w * 0.42, t + 60], [x + w * 0.5, 760]]), c);
    b.fill(poly([[x + w * 0.08, 760], [x + w * 0.06, t], [x + w * 0.36, t], [x + w * 0.42, t + 60], [x + w * 0.5, 760]]), mix(c, "#4a3a6c", 0.5));
    for (let i = 1; i < 4; i++) line(b, [[x - w * 0.42, t + i * 50], [x + w * 0.42, t + i * 50]], "rgba(94,60,96,.5)", 7);
  }
  seaOfClouds(b, 740, "#d8c4d4", "#7a74a4", "#fff4ec", 4);
  b.fill(poly([[60, H], [90, 850], [150, 826], [430, 822], [500, 850], [540, H]]), "#8a6474");
  b.fill(poly([[300, H], [310, 824], [430, 822], [500, 850], [540, H]]), "#52405f");
  shadow(b, 280, 836, 130);
  sword(b, 486, 560, 310, 18, 0.04);
}

/* 星幣：生物圈 */
const trunks = (b: Brush, xs: [number, number][], c: string, d: string) => xs.forEach(([x, w]) => {
  b.fill(poly([[x - w * 0.5, -5], [x + w * 0.1, -5], [x + w * 0.1, 780], [x - w * 0.62, 780]]), c);
  b.fill(poly([[x + w * 0.1, -5], [x + w * 0.5, -5], [x + w * 0.62, 780], [x + w * 0.1, 780]]), d);
});
const leaves = (b: Brush, n: number, y0: number, y1: number, cs: string[], seed: number) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const p = circle(r() * W, y0 + r() * (y1 - y0), 9 + r() * 6, 6 + r() * 3);
    b.fill(p, cs[i % cs.length]);
  }
};
const hang = (b: Brush, x: number, y: number, k: number) => {
  line(b, [[x, -5], [x, y - k]], "#5a3430", 6);
  coin(b, x, y, k);
};
export function pentacles_page(b: Brush) {
  sky(b, [[0, "#f3b45c"], [0.5, "#fbdc94"], [1, "#fdeec4"]]);
  disc(b, 320, 340, 120, "#fff4cc", 3, 0.8);
  trunks(b, [[190, 34], [410, 30], [300, 22]], "#d9a468", "#b87a50");
  trunks(b, [[50, 74], [560, 82]], "#8a4f3c", "#5a2f38");
  for (const [x, y, q, c] of [[60, 70, 120, "#d9702e"], [200, 30, 110, "#ee9a3c"], [360, 40, 120, "#e2842e"], [540, 70, 130, "#c4522c"]] as [number, number, number, string][]) {
    b.fill(circle(x, y, q, q * 0.75), c);
    b.shade(circle(x, y, q, q * 0.75), b.grad([x - q, y - q], [x + q, y + q], [[0, "rgba(255,230,140,.7)"], [0.5, "rgba(255,230,140,0)"], [1, "rgba(100,30,50,.8)"]]));
  }
  ridge(b, wavy(720, 14, 4), "#d98a40", "#8a4434", 0.8, 180);
  leaves(b, 130, 740, 930, ["#f4b44c", "#d9602c", "#ee8a38", "#a8442c"], 5);
  leaves(b, 24, 180, 700, ["#f4a43c", "#d9602c"], 8);
  shadow(b, 290, 866, 160, "#4a1c20");
  hang(b, 480, 300, 58);
}
export function pentacles_knight(b: Brush) {
  sky(b, [[0, "#9cc4b4"], [0.45, "#dcecc8"], [1, "#fbf4d4"]]);
  disc(b, 300, 330, 100, "#fffbe0", 4, 0.8);
  trunks(b, [[120, 26], [240, 20], [360, 22], [470, 28]], "#a8c4a4", "#8aac98");
  beams(b, 300, "#fffbe0", 0.5, 4, 5);
  trunks(b, [[40, 80], [570, 84]], "#4f6a50", "#2c4648");
  for (const [x, y, q, c] of [[40, 60, 130, "#4f8a54"], [190, 10, 100, "#6fa85c"], [400, 14, 110, "#5f9a58"], [560, 70, 130, "#3f7a54"]] as [number, number, number, string][]) {
    b.fill(circle(x, y, q, q * 0.75), c);
    b.shade(circle(x, y, q, q * 0.75), b.grad([x - q, y - q], [x + q, y + q], [[0, "rgba(236,246,160,.7)"], [0.5, "rgba(236,246,160,0)"], [1, "rgba(16,50,64,.8)"]]));
  }
  ridge(b, wavy(700, 12, 4), "#8fb860", "#3f7a58", 0.8, 200);
  grass(b, 110, 720, "#c4dc7c", "#4f8a54", 7, 30);
  for (const [x, y] of [[80, 850], [520, 880], [150, 910], [450, 840]]) for (let i = 0; i < 5; i++) b.fill(circle(x + Math.cos(i * 1.257) * 11, y + Math.sin(i * 1.257) * 11, 8), "#fff8ec");
  shadow(b, 280, 860, 140, "#1c4038");
  hang(b, 120, 280, 56);
}
export function pentacles_queen(b: Brush) {
  // 獼猴泡完溫泉，坐在石頭上
  sky(b, [[0, "#8fb0c8"], [0.45, "#d8e4e4"], [0.7, "#fdeed4"], [1, "#fdeed4"]]);
  disc(b, 150, 180, 66, "#fff8e0", 3, 0.7);
  peak(b, 420, 230, 480, 660, "#9cb0bc", "#5f7c98", "#ffffff");
  peak(b, 110, 340, 340, 660, "#a8bac0", "#6c88a0", "#ffffff");
  for (const [x, h] of [[30, 200], [90, 160], [510, 180], [565, 230]]) fir(b, x, 690, h, "#6f9c80", "#345e64");
  ridge(b, wavy(680, 10, 4), "#eef4f4", "#a4bccc", 0.8, 100);
  b.fill(blob([[-20, 820], [120, 760], [300, 750], [480, 762], [620, 820], [480, 920], [120, 920]]), "#7fc4bc");
  b.fill(blob([[60, 826], [180, 784], [300, 776], [430, 786], [540, 826], [420, 876], [180, 876]]), "#b0e2d4");
  for (const [x, w] of [[-4, 70], [100, 52], [500, 54], [604, 72], [200, 44], [400, 44]]) {
    const y = 780 + Math.abs(x - 300) * 0.12;
    b.fill(blob([[x - w, y + 24], [x - w * 0.5, y - 22], [x + w * 0.5, y - 26], [x + w, y + 20], [x, y + 36]]), "#8a848c");
    b.fill(blob([[x - w * 0.6, y - 12], [x - w * 0.4, y - 26], [x + w * 0.5, y - 30], [x + w * 0.6, y - 14], [x, y - 8]]), "#ffffff");
  }
  b.fill(blob([[140, 900], [180, 850], [300, 838], [430, 850], [470, 900], [300, 940]]), "#6f6a78");
  for (const [x, y, q] of [[90, 640, 40], [130, 560, 50], [500, 630, 44], [460, 550, 52], [200, 500, 40], [540, 480, 40]]) b.fill(circle(x, y, q * 1.2, q), "rgba(255,255,255,.55)");
  shadow(b, 300, 866, 130);
  hang(b, 500, 270, 58);
}
export function pentacles_king(b: Brush) {
  sky(b, [[0, "#e88a58"], [0.35, "#f8bc74"], [0.62, "#fdecb8"], [1, "#fdecb8"]]);
  disc(b, 300, 330, 150, "#fff4c8", 2.4, 0.7);
  ridge(b, wavy(580, 14, 4), "#c49a70", "#8a6464", 0.6, 100);
  // 猴麵包樹
  const bao = (x: number, y: number, k: number) => {
    b.fill(poly([[x - 40 * k, y], [x - 34 * k, y - 110 * k], [x - 22 * k, y - 210 * k], [x + 4 * k, y - 214 * k], [x + 4 * k, y]]), "#b0785c");
    b.fill(poly([[x + 4 * k, y], [x + 4 * k, y - 214 * k], [x + 24 * k, y - 208 * k], [x + 36 * k, y - 110 * k], [x + 42 * k, y]]), "#6a4048");
    for (const [dx, dy] of [[-70, -270], [-30, -290], [20, -294], [70, -268]]) {
      line(b, [[x + dx * 0.2 * k, y - 205 * k], [x + dx * 0.6 * k, y - 236 * k], [x + dx * k, y + dy * k]], "#8a5a50", 11 * k);
      b.fill(circle(x + dx * k, y + dy * k, 36 * k, 21 * k), dx < 0 ? "#8fa054" : "#6a8448");
    }
  };
  bao(82, 700, 1.25);
  bao(536, 690, 1.1);
  bao(220, 640, 0.5);
  ridge(b, wavy(690, 8, 8), "#d9a454", "#8a5040", 0.8, 200);
  grass(b, 110, 700, "#f6cc74", "#a07038", 14, 30);
  shadow(b, 300, 872, 180, "#4a2018");
  hang(b, 440, 160, 56);
}
void [all, kelp, spike, stars];
