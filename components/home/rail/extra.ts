// 站與站之間的沿線。每段 3600 長，x 從 0 開始；y 跟旁邊的景同一套。
import { Brush, type Pt, blob, curve, land, mix, poly, rgba, rng } from "./paint";

type Box = { x: number; y: number; w: number; h: number };
type Run = (b: Brush, box: Box) => void;
export type Person = (b: Brush, x: number, y: number, s: number, coat: string, flip?: number) => void;
const see = (b: Box, x0: number, x1: number) => b.x < x1 && b.x + b.w > x0;
const rect = (x: number, y: number, w: number, h: number, r = 0) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const oval = (x: number, y: number, rx: number, ry: number, a = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, a, 0, 7);
  return p;
};
const path = (pts: Pt[]) => {
  const p = new Path2D();
  curve(p, pts);
  return p;
};

/* ───────── 夜裡的平原：農舍、稻田、平交道、鐵橋 ───────── */
function house(b: Brush, x: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const y = 50;
  const c = mix("#17224a", "#222d58", r());
  const body = poly([[x, y], [x, y - h], [x + w, y - h], [x + w, y]]);
  b.fill(body, c);
  b.shade(poly([[x + w * 0.62, y], [x + w * 0.62, y - h], [x + w, y - h], [x + w, y]]), rgba("#060b20", 0.9));
  if (h < 150) {
    // 瓦屋頂，兩端翹起來
    const roof = new Path2D();
    curve(roof, [[x - 22, y - h - 4], [x + 10, y - h - 30], [x + w / 2, y - h - 52], [x + w - 10, y - h - 30], [x + w + 22, y - h - 4]]);
    roof.closePath();
    b.fill(roof, "#33365f");
    b.shade(roof, b.grad([x, 0], [x + w, 0], [[0, rgba("#0a1028", 0)], [1, rgba("#0a1028", 0.95)]]));
  } else {
    // 透天厝：陽台和水塔
    for (let k = 1; k * 62 < h; k++) b.fill(rect(x - 7, y - k * 62, w + 14, 6), "#2f3a66");
    b.fill(rect(x + w * 0.62, y - h - 30, 26, 24, 5), "#5a6790");
    b.shade(rect(x + w * 0.62 + 12, y - h - 30, 14, 24, 5), rgba("#0a1028", 0.9));
    b.fill(rect(x + w * 0.62 + 2, y - h - 7, 22, 7), "#1a2548");
  }
  for (let v = y - 44; v > y - h + 16; v -= 62)
    for (let u = x + 16; u < x + w - 26; u += 40) {
      const lit = r() < 0.5;
      b.fill(rect(u, v - 8, 22, 26, 2), lit ? "#ffcd84" : "#0d1534");
      if (lit) {
        b.c.fillStyle = "#8a5a35";
        b.c.fillRect(u + 10, v - 8, 2, 26);
        b.shade(oval(u + 11, v + 5, 46, 40), b.rad([u + 11, v + 5], 46, [[0, rgba("#ffc878", 0.42)], [1, rgba("#ffc878", 0)]]));
      }
    }
}
function palm(b: Brush, x: number, h: number, c = "#0c1636") {
  b.line(path([[x, 54], [x + 5, 54 - h * 0.5], [x + 2, 54 - h]]), c, 7);
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI * (0.04 + (k / 8) * 0.92);
    const L = 54 + (k % 3) * 9;
    const X = x + 2 + Math.cos(a) * L;
    const Y = 54 - h + Math.sin(a) * L * 0.62;
    b.fill(blob([[x + 2, 54 - h], [(x + X) / 2, Y - 16], [X, Y + 16], [(x + X) / 2, Y - 3]]), c);
  }
}
export const nightRun: Run = (b, box) => {
  // 後面的樹叢
  const bush: Pt[] = [];
  for (let x = Math.floor(box.x / 60) * 60 - 120; x < box.x + box.w + 180; x += 60) bush.push([x, 6 - 22 * Math.abs(Math.sin(x / 97)) - 16 * Math.sin(x / 41)]);
  b.fill(land(bush, 80), "#101b40");
  if (see(box, 2100, 3260)) b.fill(rect(2160, 176, 1040, 900), b.grad([0, 176], [0, 420], [[0, "#2c3f78"], [1, "#111c44"]]));
  b.fill(land([[-60, 52], [900, 48], [2180, 54], [2260, 130], [2300, 300], [2400, 760]], 2400), "#0a1129");
  b.fill(land([[2950, 760], [3060, 300], [3100, 130], [3190, 52], [3400, 50], [3660, 52]], 2400), "#0a1129");
  [[190, 210, 118, 3], [470, 130, 236, 9], [640, 150, 180, 4], [1010, 230, 112, 7], [1880, 120, 250, 12], [2020, 150, 184, 5], [3260, 200, 120, 8]].forEach(([x, w, h, s]) => see(box, x - 90, x + w + 90) && house(b, x, w, h, s));
  [[60, 190], [130, 240], [880, 260], [950, 210], [1330, 250], [1790, 220], [3170, 230], [3520, 260]].forEach(([x, h]) => see(box, x - 80, x + 80) && palm(b, x, h));
  // 稻田：一格一格映著天光
  b.c.save();
  b.c.clip(poly([[-20, 74], [2130, 74], [2170, 130], [2150, 190], [2200, 260], [2170, 900], [-20, 900]]));
  for (let j = 0; j < 9; j++)
    for (let i = -3; i < 9; i++) {
      const y0 = 82 + j * 62;
      const y1 = y0 + 50;
      const x0 = i * 300 + ((j * 90) % 300);
      if (!see(box, x0 - 60, x0 + 380)) continue;
      const f = poly([[x0 + 26, y0], [x0 + 306, y0], [x0 + 288, y1], [x0, y1]]);
      b.fill(f, b.grad([0, y0], [0, y1], [[0, "#2f4480"], [1, "#1a2a5c"]]));
      b.shade(f, b.grad([x0, 0], [x0 + 300, 0], [[0, rgba("#7f93cf", 0.5)], [0.6, rgba("#7f93cf", 0)]]));
      const l = new Path2D();
      for (let u = 0; u < 22; u++)
        for (let v = 0; v < 3; v++) {
          const X = x0 + 22 + u * 12.4 - v * 6;
          const Y = y0 + 16 + v * 14;
          l.moveTo(X, Y);
          l.lineTo(X - 2.5, Y - 9);
          l.moveTo(X, Y);
          l.lineTo(X + 3, Y - 8);
        }
      b.line(l, rgba("#0c1a3e", 0.9), 2);
    }
  b.c.restore();
  // 平交道：柵欄放下、機車在等
  if (see(box, 1380, 1780)) {
    b.fill(poly([[1500, 50], [1640, 50], [1790, 900], [1310, 900]]), "#28335c");
    b.shade(poly([[1500, 50], [1640, 50], [1690, 420], [1430, 420]]), b.grad([0, 50], [0, 240], [[0, rgba("#060b20", 0.8)], [1, rgba("#060b20", 0)]]));
    [1484, 1652].forEach((x, k) => {
      b.fill(rect(x - 5, -138, 10, 190), "#d7d9e2");
      for (let i = 0; i < 5; i++) b.fill(rect(x - 5, -120 + i * 36, 10, 18), "#22294a");
      const X = poly([[x - 32, -168], [x - 26, -174], [x + 32, -138], [x + 26, -132]]);
      b.fill(X, "#f1e6c8");
      b.fill(poly([[x + 32, -168], [x + 26, -174], [x - 32, -138], [x - 26, -132]]), "#f1e6c8");
      [-15, 15].forEach((d, i) => {
        b.fill(oval(x + d, -108, 11, 11), "#10162f");
        b.fill(oval(x + d, -108, 7.5, 7.5), i === k ? "#ff5a3c" : "#5a2430");
        if (i === k) b.shade(oval(x + d, -108, 60, 60), b.rad([x + d, -108], 60, [[0, rgba("#ff6a48", 0.75)], [1, rgba("#ff6a48", 0)]]));
      });
    });
    b.fill(rect(1494, -36, 152, 8, 4), "#f1e6c8");
    for (let i = 0; i < 4; i++) b.fill(rect(1508 + i * 36, -36, 18, 8), "#e0632f");
  }
  // 過河的鐵橋
  if (see(box, 2100, 3260)) {
    const r = rng(6);
    for (let i = 0; i < 34; i++) {
      const y = 184 + r() * 90;
      const x = 2290 + r() * 780;
      b.line(path([[x, y], [x + 20 + r() * 50, y]]), rgba(i % 4 ? "#8fa3da" : "#ffcf8a", 0.55), 2.4);
    }
    [2420, 2680, 2940].forEach((x) => {
      b.fill(poly([[x - 26, 30], [x + 26, 30], [x + 34, 230], [x - 34, 230]]), "#4b5880");
      b.shade(poly([[x + 2, 30], [x + 26, 30], [x + 34, 230], [x + 4, 230]]), rgba("#0a1028", 0.95));
    });
    b.fill(rect(2190, 16, 980, 26), "#53618e");
    b.shade(rect(2190, 26, 980, 16), rgba("#0a1028", 0.85));
    const t = new Path2D();
    for (let x = 2200; x < 3160; x += 160) {
      t.moveTo(x, 16);
      t.lineTo(x + 80, -206);
      t.lineTo(x + 160, 16);
      t.moveTo(x + 80, -206);
      t.lineTo(x + 80, 16);
    }
    b.line(t, "#5d6c9c", 10);
    b.line(path([[2280, -206], [3080, -206]]), "#7383b4", 13);
    b.line(path([[2286, -200], [3076, -200]]), rgba("#0a1028", 0.5), 5);
  }
  b.fill(rect(-20, 6, 3700, 10), "#3b4a74");
  // 電線桿
  const wire = new Path2D();
  for (let x = -200; x < 3800; x += 400) {
    if (!see(box, x - 420, x + 420)) continue;
    [-262, -244].forEach((y) => {
      wire.moveTo(x, y);
      wire.quadraticCurveTo(x + 200, y + 40, x + 400, y);
    });
    b.fill(rect(x - 5, -286, 10, 336), "#2a3762");
    b.fill(rect(x - 36, -266, 72, 7), "#2a3762");
  }
  b.line(wire, rgba("#8595c6", 0.55), 2);
};

/* ───────── 海岸：燈塔、海蝕柱、海拱、漁船、豆腐岩 ───────── */
function rock(b: Brush, pts: Pt[], c = "#94826b", foam = true) {
  const p = new Path2D();
  curve(p, pts);
  p.closePath();
  const x0 = Math.min(...pts.map((q) => q[0]));
  const x1 = Math.max(...pts.map((q) => q[0]));
  const y0 = Math.min(...pts.map((q) => q[1]));
  const y1 = Math.max(...pts.map((q) => q[1]));
  b.fill(p, c);
  b.c.save();
  b.c.clip(p);
  // 層理
  for (let y = y0 + 16, k = 0; y < y1; y += 24 + (k % 3) * 9, k++)
    b.fill(land([[x0 - 9, y + 8], [(x0 + x1) / 2, y - 5], [x1 + 9, y + 5]], y + 9 + (k % 2) * 5), rgba(k % 2 ? "#6b5c4e" : "#c8b18d", 0.5));
  b.c.restore();
  b.shade(p, b.grad([x0 + (x1 - x0) * 0.35, 0], [x1, 0], [[0, rgba("#33424a", 0)], [1, rgba("#33424a", 1)]]));
  b.shade(p, b.grad([0, y1 - (y1 - y0) * 0.4], [0, y1], [[0, rgba("#33424a", 0)], [1, rgba("#33424a", 0.8)]]));
  if (foam) {
    b.fill(oval((x0 + x1) / 2, y1 - 2, (x1 - x0) * 0.6, 9), "#eef0e2");
    b.fill(oval((x0 + x1) / 2 + 12, y1 + 5, (x1 - x0) * 0.5, 7), rgba("#a9c6c2", 0.95));
  }
}
function boat(b: Brush, x: number, y: number, s: number, c: string) {
  const g = b.c;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const hull = new Path2D("M-92,-30 Q-40,-22 96,-46 Q82,-6 58,4 L-70,4 Q-86,-8 -92,-30 Z");
  b.fill(hull, "#f3ead6");
  b.shade(hull, b.grad([0, -36], [0, 6], [[0, rgba("#33424a", 0)], [1, rgba("#33424a", 0.8)]]));
  b.fill(new Path2D("M-90,-24 Q-40,-14 92,-38 L89,-29 Q-40,-5 -87,-15 Z"), c);
  b.fill(rect(-46, -76, 58, 50, 5), "#f8f1e0");
  b.fill(rect(-38, -68, 42, 17, 3), "#2b4a5c");
  b.fill(rect(-52, -82, 70, 8, 3), c);
  b.line(path([[28, -34], [30, -122]]), "#5b5a55", 4);
  b.line(path([[30, -118], [92, -46]]), rgba("#5b5a55", 0.7), 2);
  for (let i = 0; i < 4; i++) b.fill(oval(40 + i * 13, -100 + i * 16, 5, 6), "#fff3cf");
  b.fill(oval(0, 6, 120, 7), rgba("#eef0e2", 0.9));
  g.restore();
}
export const coastRun = (who: Person): Run => (b, box) => {
  // 沙灘在這裡慢慢沒入海裡（scenes.ts 的 beach）
  boat(b, 210, 132, 0.62, "#c95f3f");
  // 岬角和燈塔
  if (see(box, 480, 1560)) {
    const cape: Pt[] = [[500, 190], [560, 60], [600, -30], [690, -84], [830, -118], [980, -106], [1120, -66], [1260, -20], [1360, 60], [1440, 130], [1500, 190]];
    rock(b, cape, "#a08a6d");
    const top = new Path2D();
    curve(top, cape.slice(2, 8));
    curve(top, cape.slice(2, 8).map(([x, y], i): Pt => [x, y + 22 + (i % 2) * 18]).reverse(), false);
    top.closePath();
    b.fill(top, "#6d8f78");
    b.shade(top, b.grad([0, -110], [0, 30], [[0, rgba("#29463f", 0)], [1, rgba("#29463f", 0.95)]]));
    const x = 868;
    const tower = poly([[x - 34, -110], [x - 22, -368], [x + 22, -368], [x + 34, -110]]);
    b.fill(tower, "#f7f0df");
    b.shade(poly([[x, -110], [x, -368], [x + 22, -368], [x + 34, -110]]), b.grad([x, 0], [x + 34, 0], [[0, rgba("#4b5b66", 0.1)], [1, rgba("#4b5b66", 1)]]), tower);
    b.fill(rect(x - 32, -378, 64, 11, 3), "#2b3a50");
    b.fill(rect(x - 17, -416, 34, 40, 3), "#ffe3a4");
    b.fill(rect(x - 2, -416, 4, 40), "#2b3a50");
    b.fill(new Path2D(`M${x - 24},-414 Q${x},-452 ${x + 24},-414 Z`), "#d4603a");
    b.fill(rect(x - 7, -146, 14, 34, 6), "#2b3a50");
    [-210, -286].forEach((y) => b.fill(rect(x - 5, y, 10, 17, 4), "#2b3a50"));
    b.shade(oval(x, -396, 120, 90), b.rad([x, -396], 120, [[0, rgba("#ffe9b4", 0.7)], [1, rgba("#ffe9b4", 0)]]));
    b.fill(rect(948, -150, 96, 48), "#f1e7d0");
    b.fill(poly([[938, -150], [962, -178], [1030, -178], [1054, -150]]), "#c8674a");
    [964, 1000].forEach((u) => b.fill(rect(u, -136, 18, 18, 2), "#33506a"));
  }
  // 海蝕柱
  rock(b, [[1650, 214], [1664, 90], [1656, -40], [1690, -142], [1730, -120], [1744, -20], [1768, 100], [1790, 214]]);
  rock(b, [[1830, 226], [1846, 130], [1872, 60], [1902, 80], [1916, 160], [1940, 226]], "#a4906f");
  // 海拱
  if (see(box, 1990, 2560)) {
    const arch = new Path2D("M2010,232 C2020,90 2040,-60 2130,-122 C2230,-176 2350,-168 2420,-96 C2480,-30 2500,120 2520,232 L2400,232 C2396,120 2372,30 2300,18 C2220,10 2180,110 2172,232 Z");
    b.fill(arch, "#98856c");
    b.c.save();
    b.c.clip(arch);
    for (let k = 0; k < 13; k++) b.fill(land([[1990, -140 + k * 30], [2260, -164 + k * 30], [2540, -128 + k * 30]], -128 + k * 30 + 5), rgba(k % 2 ? "#64574b" : "#c9b390", 0.55));
    b.c.restore();
    b.shade(arch, b.grad([2200, 0], [2520, 0], [[0, rgba("#33424a", 0)], [1, rgba("#33424a", 1)]]));
    b.shade(new Path2D("M2172,232 C2180,110 2220,10 2300,18 C2372,30 2396,120 2400,232 L2440,232 C2436,90 2390,-24 2300,-28 C2200,-30 2140,90 2130,232 Z"), rgba("#2c3a42", 0.9), arch);
    [[2092, 100], [2460, 78]].forEach(([x, w]) => b.fill(oval(x, 232, w, 9), "#eef0e2"));
  }
  boat(b, 2690, 172, 0.95, "#2f7f86");
  // 豆腐岩：兩組節理切成一塊一塊
  if (see(box, 2820, 3600)) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++) {
        const x = 2880 + i * 78 - j * 30;
        const y = 128 + j * 36;
        const h = 30 + ((i * 7 + j * 5) % 4) * 5;
        b.fill(rect(x, y - h, 68, h + 14, 8), ["#c4ab84", "#b79c77", "#cdb892"][(i + j) % 3]);
        b.fill(rect(x, y - h, 68, 13, 7), "#e2d0aa");
        b.shade(rect(x + 26, y - h + 10, 42, h + 4, 8), b.grad([x + 26, 0], [x + 68, 0], [[0, rgba("#3d464a", 0)], [1, rgba("#3d464a", 0.95)]]));
      }
    b.fill(oval(3200, 226, 360, 11), "#eef0e2");
    who(b, 3050, 146, 1.05, "#d9b55c");
    who(b, 3310, 146, 1.05, "#4f7a68", -1);
  }
};

/* ───────── 海底：珊瑚、熱泉、沉船 ───────── */
export const reefRun: Run = (b, box) => {
  const F = 1236;
  // 沉船
  if (see(box, 2300, 3520)) {
    b.c.save();
    b.c.translate(2900, 1150);
    b.c.rotate(-0.13);
    b.c.scale(1.32, 1.32);
    const hull = new Path2D("M-400,-150 L-330,60 Q0,110 330,40 L410,-190 Q200,-120 0,-118 Q-240,-116 -400,-150 Z");
    b.fill(hull, "#2c566a");
    b.c.save();
    b.c.clip(hull);
    for (let k = 0; k < 8; k++) b.line(path([[-420, -110 + k * 27], [0, -88 + k * 27], [420, -150 + k * 27]]), rgba("#163a50", 0.8), 4);
    b.c.restore();
    b.shade(hull, b.grad([0, -140], [0, 80], [[0, rgba("#0b2a45", 0)], [1, rgba("#0b2a45", 1)]]));
    [-220, -110, 0, 110].forEach((x) => { b.fill(oval(x, -52, 15, 15), "#7fa39a"); b.fill(oval(x, -52, 10, 10), "#0a2038"); });
    b.fill(blob([[180, -40], [240, -64], [290, -30], [270, 24], [200, 30]]), "#0a2038");
    b.line(path([[-120, -116], [-140, -470]]), "#2c566a", 17);
    b.line(path([[-250, -384], [-20, -396]]), "#2c566a", 10);
    b.line(path([[-136, -460], [-380, -150]]), rgba("#2c566a", 0.8), 3);
    b.line(path([[-136, -460], [190, -130]]), rgba("#2c566a", 0.8), 3);
    b.fill(poly([[60, -120], [70, -226], [230, -240], [236, -130]]), "#356377");
    b.shade(poly([[150, -122], [156, -232], [230, -240], [236, -130]]), rgba("#0b2a45", 0.9));
    [88, 142, 196].forEach((x) => b.fill(rect(x, -204, 26, 30, 3), "#0a2038"));
    b.c.restore();
  }
  // 熱泉：煙囪和往上冒的黑煙
  if (see(box, 1080, 2300)) {
    [[1420, 590, 74], [1610, 720, 92], [1800, 470, 66], [1970, 300, 54]].forEach(([x, h, w], n) => {
      const y = F - h;
      for (let k = 0; k < 9; k++) {
        const Y = y - 20 - k * 66;
        const X = x + Math.sin(k * 0.8 + n) * 22 + k * 13;
        const R = 30 + k * 13;
        if (Y - R < 190) break;
        b.shade(oval(X, Y, R * 1.3, R), b.rad([X, Y], R * 1.3, [[0, rgba("#0a1c30", 0.85 - k * 0.075)], [1, rgba("#0a1c30", 0)]]));
      }
      const c = new Path2D();
      curve(c, [[x - w * 1.5, F + 30], [x - w * 0.8, F - h * 0.35], [x - w * 0.62, F - h * 0.6], [x - w * 0.3, y + 20], [x - w * 0.34, y]]);
      curve(c, [[x + w * 0.3, y - 6], [x + w * 0.4, y + 40], [x + w * 0.55, F - h * 0.5], [x + w * 0.95, F - h * 0.28], [x + w * 1.6, F + 30]], false);
      c.closePath();
      b.fill(c, "#6b6a62");
      b.shade(c, b.grad([x - w * 0.4, 0], [x + w, 0], [[0, rgba("#10273a", 0)], [1, rgba("#10273a", 1)]]));
      for (let k = 0; k < 6; k++) b.fill(oval(x - w * 0.3 + ((k * 37) % w) * 0.7, F - h * (0.14 + k * 0.13), 13 - k, 7), rgba("#d6a24a", 0.65));
      b.fill(oval(x, y, w * 0.32, 8), "#ffb45e");
      b.shade(oval(x, y, 90, 70), b.rad([x, y], 90, [[0, rgba("#ff9a4e", 0.9)], [1, rgba("#ff9a4e", 0)]]));
    });
  }
  const top: Pt[] = [[-60, 1238], [0, F], [500, 1206], [1000, 1232], [1600, 1200], [2200, 1240], [2900, 1220], [3400, 1240], [3600, F], [3660, 1234]];
  const bed = land(top, 2800);
  b.fill(bed, b.grad([0, 1100], [0, 1700], [[0, "#1f5674"], [1, "#0b2a50"]]));
  b.shade(bed, b.grad([0, 1160], [0, 1420], [[0, rgba("#7fb7b2", 0.55)], [1, rgba("#7fb7b2", 0)]]));
  // 珊瑚
  const r = rng(44);
  for (let i = 0; i < 46; i++) {
    const x = 30 + i * 78 + r() * 40;
    const kind = Math.floor(r() * 4);
    const s = 0.75 + r() * 0.8;
    const col = ["#d98a78", "#e0b36a", "#b184b8", "#78b3a2", "#d6738c"][Math.floor(r() * 5)];
    const far = r();
    if ((x > 1250 && x < 2120) || !see(box, x - 140, x + 140)) continue;
    const y = F + 4;
    const c = mix(col, "#1f5f7c", 0.18 + far * 0.32);
    if (kind === 0) {
      const l = new Path2D();
      const grow = (X: number, Y: number, a: number, L: number, n: number) => {
        const X1 = X + Math.cos(a) * L;
        const Y1 = Y + Math.sin(a) * L;
        l.moveTo(X, Y);
        l.lineTo(X1, Y1);
        if (n) [-0.42, 0.36].forEach((d) => grow(X1, Y1, a + d, L * 0.76, n - 1));
      };
      grow(x, y, -1.57, 40 * s, 4);
      b.line(l, c, 7 * s);
    } else if (kind === 1) {
      const p = blob([[x - 62 * s, y], [x - 54 * s, y - 38 * s], [x, y - 60 * s], [x + 54 * s, y - 38 * s], [x + 62 * s, y], [x, y + 9]]);
      b.fill(p, c);
      b.c.save();
      b.c.clip(p);
      for (let k = 0; k < 6; k++) b.line(path([[x - 66 * s, y - 6 - k * 11 * s], [x - 20 * s, y - 13 - k * 11 * s], [x + 20 * s, y - 3 - k * 11 * s], [x + 66 * s, y - 9 - k * 11 * s]]), rgba("#123b56", 0.45), 2.6);
      b.c.restore();
      b.shade(p, b.grad([x - 20, 0], [x + 62 * s, 0], [[0, rgba("#0f3350", 0)], [1, rgba("#0f3350", 0.95)]]));
    } else if (kind === 2) {
      b.fill(poly([[x - 9, y], [x - 13, y - 50 * s], [x + 13, y - 50 * s], [x + 9, y]]), mix(c, "#123b56", 0.4));
      const p = blob([[x - 86 * s, y - 60 * s], [x, y - 72 * s], [x + 86 * s, y - 62 * s], [x + 40 * s, y - 45 * s], [x - 40 * s, y - 44 * s]]);
      b.fill(p, c);
      b.shade(p, b.grad([0, y - 66 * s], [0, y - 44 * s], [[0, rgba("#0f3350", 0)], [1, rgba("#0f3350", 0.9)]]));
    } else {
      const l = new Path2D();
      for (let k = -5; k <= 5; k++) {
        l.moveTo(x, y);
        l.quadraticCurveTo(x + k * 5 * s, y - 60 * s, x + k * 13 * s, y - (112 - k * k * 2) * s);
      }
      b.line(l, c, 3.4);
      for (let k = 1; k < 6; k++) b.line(path([[x - k * 11 * s, y - k * 18 * s], [x, y - k * 21 * s], [x + k * 11 * s, y - k * 18 * s]]), c, 2);
    }
  }
};

/* ───────── 山裡：瀑布、茶園、山城、纜車 ───────── */
export const hillRun: Run = (b, box) => {
  const air = (p: Path2D, y0: number, a = 0.9) => b.shade(p, b.grad([0, y0], [0, y0 + 420], [[0, rgba("#ecd3ad", 0)], [1, rgba("#ecd3ad", a)]]));
  // 瀑布的岩壁
  if (see(box, 120, 1420)) {
    const pts: Pt[] = [[160, 500], [260, 40], [330, -330], [420, -600], [560, -700], [700, -676], [820, -730], [980, -640], [1090, -430], [1200, -160], [1300, 120], [1400, 500]];
    const p = land(pts, 900);
    b.fill(p, "#6f8a86");
    b.c.save();
    b.c.clip(p);
    for (let k = 0; k < 22; k++) {
      const y = -760 + k * 58;
      const s = land([[100, y + 60], [500, y + 6], [900, y + 24], [1420, y - 36]], y + 90);
      b.shade(s, b.grad([0, y], [0, y + 66], [[0, rgba("#2c4d55", 0.75)], [1, rgba("#2c4d55", 0)]]));
    }
    b.shade(poly([[880, -760], [840, -420], [930, -160], [880, 200], [1420, 500], [1420, -760]]), b.grad([860, 0], [1240, 0], [[0, rgba("#223f49", 0.95)], [1, rgba("#223f49", 0.35)]]));
    b.shade(poly([[430, -760], [470, -430], [410, -100], [560, -100], [600, -420], [560, -760]]), b.grad([430, 0], [600, 0], [[0, rgba("#223f49", 0.9)], [1, rgba("#223f49", 0)]]));
    b.c.restore();
    // 水
    const fall = new Path2D("M680,-682 C676,-500 660,-360 650,-262 L800,-262 C778,-400 768,-540 760,-690 Z");
    b.fill(fall, "#eef4ec");
    const low = new Path2D("M610,-262 C600,-120 592,60 580,460 L850,460 C842,60 836,-120 826,-262 Z");
    b.fill(low, "#e4eeea");
    const l = new Path2D();
    const r = rng(3);
    for (let i = 0; i < 26; i++) {
      const u = r();
      const y = -660 + r() * 330;
      l.moveTo(690 + u * 64, y);
      l.lineTo(686 + u * 74, y + 60 + r() * 60);
      const y2 = -240 + r() * 400;
      l.moveTo(622 + u * 190, y2);
      l.lineTo(618 + u * 200, y2 + 70 + r() * 70);
    }
    b.line(l, rgba("#8fb3b4", 0.75), 4);
    b.fill(blob([[590, -250], [640, -290], [720, -276], [800, -292], [850, -250], [760, -236], [660, -238]]), "#5f7a78");
    [[640, -262], [720, -270], [800, -258]].forEach(([x, y]) => b.shade(oval(x, y, 90, 54), b.rad([x, y], 90, [[0, rgba("#ffffff", 0.95)], [1, rgba("#ffffff", 0)]])));
    // 崖上的樹
    for (let i = 0; i < 15; i++) {
      const x = 380 + i * 47;
      if (x > 660 && x < 790) continue;
      const y = -610 - 90 * Math.sin((i / 14) * 3.1) + (i > 11 ? 90 : 0);
      const q = blob([[x - 34, y + 18], [x - 24, y - 26], [x + 6, y - 42], [x + 34, y - 14], [x + 32, y + 20]]);
      b.fill(q, i % 2 ? "#4c7467" : "#3f6660");
      b.shade(q, b.grad([x - 10, y - 30], [x + 30, y + 20], [[0, rgba("#18363a", 0)], [1, rgba("#18363a", 0.95)]]));
    }
    air(p, -200);
  }
  // 茶園：一圈一圈沿著等高的茶樹
  if (see(box, 1260, 2560)) {
    const pts: Pt[] = [[1280, 560], [1400, 120], [1560, -220], [1760, -440], [1960, -500], [2160, -430], [2340, -220], [2460, 80], [2560, 560]];
    const p = land(pts, 900);
    b.fill(p, "#9aa876");
    b.c.save();
    b.c.clip(p);
    for (let k = 0; k < 15; k++) {
      const y = -478 + k * 46;
      const row = (o: number): Pt[] => [[1240, y + 190 + o], [1500, y + 74 + o], [1760, y + 12 + o], [1960, y + o], [2180, y + 16 + o], [2400, y + 86 + o], [2600, y + 200 + o]];
      const t = new Path2D();
      curve(t, row(0));
      curve(t, row(27).reverse(), false);
      t.closePath();
      b.fill(t, k % 2 ? "#5d8560" : "#547b5b");
      b.shade(t, b.grad([0, y], [0, y + 60], [[0, rgba("#1d3f3a", 0)], [1, rgba("#1d3f3a", 0.95)]]));
      const n = new Path2D();
      for (let x = 1260; x < 2580; x += 21) {
        const u = (x - 1950) / 700;
        const Y = y + 196 * Math.abs(u) ** 1.9;
        n.moveTo(x, Y + 3);
        n.quadraticCurveTo(x + 10, Y - 9, x + 20, Y + 3);
      }
      b.line(n, k % 2 ? "#7ea274" : "#739a6c", 5);
    }
    b.shade(poly([[2020, -560], [2080, -200], [2010, 200], [2060, 600], [2600, 600], [2600, -560]]), b.grad([2020, 0], [2460, 0], [[0, rgba("#223f43", 0.75)], [1, rgba("#223f43", 0.3)]]));
    b.c.restore();
    // 涼亭
    b.fill(rect(1914, -560, 7, 64), "#5b4a42");
    b.fill(rect(1984, -560, 7, 64), "#5b4a42");
    b.fill(new Path2D("M1886,-554 Q1930,-572 1952,-612 Q1974,-572 2018,-554 Z"), "#b9583f");
    b.shade(new Path2D("M1952,-554 L1952,-612 Q1974,-572 2018,-554 Z"), rgba("#5a2418", 0.9));
    air(p, -140);
  }
  // 山城：一階一階的屋子
  if (see(box, 2420, 3600)) {
    const pts: Pt[] = [[2400, 560], [2520, 100], [2650, -300], [2800, -530], [2980, -640], [3130, -590], [3280, -370], [3400, -40], [3500, 320], [3580, 640]];
    const p = land(pts, 900);
    b.fill(p, "#648076");
    b.shade(poly([[3000, -460], [3050, -100], [2990, 300], [3600, 700], [3600, -460]]), b.grad([3000, 0], [3340, 0], [[0, rgba("#1d3a40", 0.9)], [1, rgba("#1d3a40", 0.35)]]), p);
    const r = rng(19);
    for (let j = 0; j < 8; j++) {
      const y = -540 + j * 82;
      const half = 90 + j * 46;
      for (let x = 2985 - half; x < 2985 + half; x += 84) {
        const w = 60 + r() * 18;
        const h = 44 + r() * 22;
        const c = ["#eee0c6", "#d8c4a4", "#c9a98c", "#e4d3b4"][Math.floor(r() * 4)];
        const roof = ["#b9583f", "#8a4f45", "#3f5a66", "#c8744f"][Math.floor(r() * 4)];
        b.fill(rect(x, y - h, w, h + 26), c);
        b.shade(rect(x + w * 0.5, y - h, w * 0.5, h + 26), b.grad([x + w * 0.4, 0], [x + w, 0], [[0, rgba("#4b4a50", 0)], [1, rgba("#4b4a50", 0.95)]]));
        b.fill(poly([[x - 8, y - h + 3], [x + 9, y - h - 21], [x + w - 9, y - h - 21], [x + w + 8, y - h + 3]]), roof);
        b.fill(rect(x + 10, y - h + 15, 13, 15, 2), "#ffdc98");
        b.fill(rect(x + w - 25, y - h + 15, 13, 15, 2), r() < 0.5 ? "#ffdc98" : "#4a5f6d");
        // 燈籠
        if (r() < 0.45) b.fill(oval(x + w / 2, y - h + 14, 6, 8), "#d8452f");
      }
      b.fill(rect(2985 - half - 16, y + 22, half * 2 + 30, 9, 4), "#8a8a7a");
    }
    air(p, 0);
  }
  // 纜車
  const cable = (x: number) => {
    const t = (x - 1950) / 1035;
    return -640 - 100 * t + 62 * Math.sin(t * 3.1416);
  };
  if (see(box, 1900, 3040)) {
    const pts: Pt[] = [];
    for (let x = 1950; x <= 2985; x += 45) pts.push([x, cable(x)]);
    b.line(path(pts), rgba("#3f4a50", 0.8), 3);
    [2240, 2560, 2820].forEach((x, i) => {
      const y = cable(x);
      b.line(path([[x, y], [x, y + 28]]), "#3f4a50", 4);
      const g = rect(x - 27, y + 26, 54, 48, 13);
      b.fill(g, ["#d9643c", "#f4ebd9", "#3f7f86"][i]);
      b.fill(rect(x - 20, y + 34, 40, 18, 5), "#33506a");
      b.shade(g, b.grad([x - 5, 0], [x + 27, 0], [[0, rgba("#2a2f38", 0)], [1, rgba("#2a2f38", 0.8)]]));
    });
    b.fill(poly([[2972, -620], [2978, -742], [2992, -742], [2998, -620]]), "#5b6a6c");
  }
};

/* ───────── 地函：岩漿通道、石榴子石、鑽石（用舊座標畫） ───────── */
export const deepRun: Run = (b, box) => {
  if (!see(box, 21000, 24700)) return;
  [[21900, 1], [23520, -1]].forEach(([x, d]) => {
    const w = [70, 46, 82, 50, 38, 56];
    const L: Pt[] = [];
    const R: Pt[] = [];
    for (let i = 0; i <= 5; i++) {
      const y = 2000 - i * 270;
      const X = x + Math.sin(i * 1.1) * 60 + i * 34 * d;
      L.push([X - w[i], y]);
      R.push([X + w[i], y]);
    }
    const p = new Path2D();
    curve(p, L);
    curve(p, [...R].reverse(), false);
    p.closePath();
    const mid: Pt = [x + 60 * d, 1200];
    b.shade(oval(mid[0], mid[1], 420, 900), b.rad(mid, 900, [[0, rgba("#ff8a3c", 0.55)], [0.46, rgba("#ff8a3c", 0)]]));
    b.fill(p, b.grad([0, 700], [0, 1900], [[0, "#e0552c"], [0.5, "#f58a3c"], [1, "#ffd27a"]]));
    b.shade(p, b.grad([x - 60, 0], [x + 160, 0], [[0, rgba("#7a1f14", 0.15)], [1, rgba("#7a1f14", 0.95)]]));
    const r = rng(x);
    b.c.save();
    b.c.clip(p);
    // 被帶上來的捕獲岩
    for (let i = 0; i < 12; i++) {
      const y = 700 + i * 105;
      const k = (2000 - y) / 270;
      const X = x + Math.sin(k * 1.1) * 60 + k * 34 * d + (r() - 0.5) * 60;
      const s = 11 + r() * 16;
      const q = blob([[X - s, y], [X - s * 0.4, y - s * 0.8], [X + s * 0.8, y - s * 0.6], [X + s, y + s * 0.3], [X, y + s * 0.8]]);
      b.fill(q, i % 3 ? "#5f7f4e" : "#3b2a3a");
      b.shade(q, b.grad([X - s, y - s], [X + s, y + s], [[0.3, rgba("#1a0f1c", 0)], [1, rgba("#1a0f1c", 0.9)]]));
    }
    b.c.restore();
  });
  const r = rng(88);
  for (let i = 0; i < 44; i++) {
    const x = 21150 + i * 78 + r() * 50;
    const y = r() < 0.5 ? 380 + r() * 330 + 330 : 1060 + r() * 170;
    const s = 15 + r() * 17;
    const gem = r() < 0.26;
    if (!see(box, x - 60, x + 60)) continue;
    if (gem) {
      // 八面體的鑽石
      b.shade(oval(x, y, s * 3, s * 3), b.rad([x, y], s * 3, [[0, rgba("#dff4ff", 0.6)], [1, rgba("#dff4ff", 0)]]));
      const t: Pt = [x, y - s * 1.35], o: Pt = [x, y + s * 1.35], l: Pt = [x - s, y], q: Pt = [x + s, y], m: Pt = [x + s * 0.22, y + s * 0.2];
      b.fill(poly([t, l, m]), "#f4fbff");
      b.fill(poly([t, m, q]), "#b9d8ea");
      b.fill(poly([l, o, m]), "#a4c6dd");
      b.fill(poly([m, o, q]), "#7fa3c4");
    } else {
      const g: Pt[] = Array.from({ length: 8 }, (_, k): Pt => [x + Math.cos((k / 8) * 6.283 + 0.2) * s, y + Math.sin((k / 8) * 6.283 + 0.2) * s]);
      b.fill(poly(g), "#a8283c");
      b.fill(poly([g[4], g[5], g[6], [x - s * 0.1, y - s * 0.1]]), "#d9566a");
      b.shade(poly(g), b.grad([x - s * 0.4, y - s * 0.4], [x + s, y + s], [[0, rgba("#2a0714", 0)], [1, rgba("#2a0714", 1)]]));
    }
  }
};
