// 沿線的景。座標：x 往右、y 往下，鐵軌在起站是 y=0。每個 Draw 只負責畫，切塊和捲動由 engine 處理。
import { Brush, type Ctx, type Draw, type Pt, blob, curve, land, mix, poly, rgba, rng, smooth } from "./paint";

import { INSERT, toOld } from "./stops";
import { coastRun, deepRun, hillRun, nightRun, reefRun } from "./extra";

export const SEA = 170; // 剖面海平面

// 鐵軌的高度（舊座標）；新路段都是平的
export const trackY = (x: number) => railY(toOld(x));
function railY(x: number) {
  if (x < 11400) return 900 * smooth(8900, 11400, x);
  if (x < 15600) return 900 - 1150 * smooth(12600, 15600, x);
  return -250 + 1250 * smooth(18300, 21300, x);
}

const hits = (b: { x: number; w: number }, x0: number, x1: number) => b.x < x1 && b.x + b.w > x0;

/* ───────── 遠景 ───────── */

// 起站：夜晚的山和城市
export const nightFar: Draw = (b) => {
  const back = land([[-1900, -170], [-1300, -330], [-900, -250], [-420, -390], [60, -290], [520, -420], [980, -300], [1500, -380], [2100, -210]], 900);
  b.fill(back, b.grad([0, -420], [0, 60], [[0, "#1b2b57"], [1, "#152146"]]));
  b.shade(poly([[-420, -390], [-250, -130], [-330, 80], [120, 80], [60, -290]]), b.grad([0, -390], [0, 40], [[0, rgba("#0a1230", 0.75)], [1, rgba("#0a1230", 0)]]), back);
  b.shade(poly([[520, -420], [700, -160], [640, 80], [1100, 80], [980, -300]]), b.grad([0, -420], [0, 40], [[0, rgba("#0a1230", 0.75)], [1, rgba("#0a1230", 0)]]), back);
  b.shade(back, b.grad([0, -180], [0, 60], [[0, rgba("#5a6aa3", 0)], [1, rgba("#5a6aa3", 0.45)]]));
};
export const nightCity: Draw = (b) => {
  const r = rng(5);
  // 盆地裡的樓
  for (let x = -1800; x < 2300; x += 34 + r() * 30) {
    const h = 26 + r() * 74;
    const w = 26 + r() * 34;
    b.fill(poly([[x, 60], [x, -h], [x + w, -h], [x + w, 60]]), mix("#101a3c", "#0c1431", r()));
    for (let i = 0; i < 5; i++)
      if (r() < 0.42) {
        b.c.fillStyle = rgba(r() < 0.7 ? "#ffcf87" : "#fff1cf", 0.5 + r() * 0.45);
        b.c.fillRect(x + 5 + r() * (w - 12), -h + 8 + r() * (h - 4), 3.4, 4.6);
      }
  }
  // 台北 101
  const X = 690;
  let y = 0;
  const seg = (w0: number, w1: number, h: number, c = "#1a2850") => {
    b.fill(poly([[X - w0 / 2, y], [X - w1 / 2, y - h], [X + w1 / 2, y - h], [X + w0 / 2, y]]), c);
    b.shade(poly([[X, y], [X, y - h], [X + w1 / 2, y - h], [X + w0 / 2, y]]), rgba("#050a1c", 0.8));
    y -= h;
  };
  seg(62, 46, 62);
  for (let i = 0; i < 8; i++) seg(38, 50, 25);
  seg(34, 28, 22);
  seg(20, 14, 20);
  seg(5, 2, 48);
  b.c.fillStyle = "#ffb27a";
  b.c.fillRect(X - 2, y, 4, 5);
  const front = land([[-1900, -10], [-1200, -44], [-600, -6], [0, -36], [640, -2], [1200, -46], [2300, -8]], 900);
  b.fill(front, "#0b132e");
};

// 海邊：遠山＋海
export const coastFar: Draw = (b) => {
  const H = -190;
  const sea = poly([[-2600, H], [2600, H], [2600, 1500], [-2600, 1500]]);
  b.fill(sea, b.grad([0, H], [0, 620], [[0, "#adc2c1"], [0.35, "#83a5aa"], [1, "#4c7e8c"]]));
  b.shade(sea, b.grad([0, H], [0, 520], [[0, rgba("#3f7282", 0)], [1, rgba("#2f6274", 0.7)]]));
  const m3 = land([[-900, -390], [-420, -500], [-60, -440], [240, -340], [520, -265], [800, H]], H);
  b.fill(m3, b.grad([-300, -480], [700, H], [[0, "#a9bdba"], [1, "#d3d3c2"]]));
  b.shade(m3, b.grad([0, -430], [0, H], [[0, rgba("#7f9c9c", 0.1)], [1, rgba("#86a19f", 0.75)]]));
  const m2 = land([[-1700, -420], [-1380, -560], [-1120, -500], [-880, -640], [-720, -560], [-560, -610], [-330, -470], [-160, -430], [0, -330], [150, -290], [260, H]], H);
  b.fill(m2, b.grad([-900, -640], [200, H], [[0, "#7d9a9b"], [1, "#9ab1ae"]]));
  const dark = (p: Pt[], y0: number, y1: number, c: string, a = 0.95, w = m2) =>
    b.shade(poly(p), b.grad([0, y0], [0, y1], [[0, rgba(c, a)], [1, rgba(c, 0)]]), w);
  dark([[-880, -660], [-850, -420], [-900, H], [-610, H], [-660, -420], [-730, -580]], -640, -230, "#4c6d74");
  dark([[-560, -630], [-500, -440], [-505, H], [-250, H], [-290, -360], [-330, -480]], -610, -220, "#4c6d74");
  dark([[-1380, -580], [-1330, -380], [-1350, H], [-1060, H], [-1100, -500]], -560, -220, "#4c6d74");
  b.shade(m2, b.grad([0, -420], [0, H], [[0, rgba("#dbe0d0", 0)], [1, rgba("#c5d0c5", 0.55)]]));
  const m1 = land([[-1700, -330], [-1360, -430], [-1040, -380], [-900, -440], [-760, -360], [-640, -345], [-560, -280], [-470, -240], [-400, H]], H);
  b.fill(m1, b.grad([-1200, -440], [-450, H], [[0, "#3f646b"], [1, "#597f82"]]));
  dark([[-900, -460], [-860, -330], [-880, H], [-700, H], [-770, -370]], -440, -200, "#1f424c", 1, m1);
  dark([[-1360, -450], [-1310, -320], [-1330, H], [-1100, H], [-1180, -400]], -430, -200, "#1f424c", 1, m1);
  b.shade(m1, b.grad([0, -330], [0, H], [[0, rgba("#9db8b2", 0)], [1, rgba("#9db8b2", 0.5)]]));
};

// 山：一層一層往後退
const RIDGE = [
  { p: 0.05, y: -300, c: ["#d9b9a0", "#efcfa8"], d: "#a58c8b" },
  { p: 0.13, y: -150, c: ["#8d9b9e", "#d5bfa2"], d: "#4f6671" },
  { p: 0.27, y: -10, c: ["#4a6a70", "#94a39a"], d: "#24434d" },
  { p: 0.5, y: 205, c: ["#28474f", "#5b7b78"], d: "#112c36" },
];
export const ridgeP = RIDGE.map((r) => r.p);
export const ridge = (n: number): Draw => {
  const R = RIDGE[n];
  const r = rng(40 + n * 7);
  const pts: Pt[] = [];
  const peaks: { x: number; y: number; w: number }[] = [];
  const step = [350, 300, 340, 400][n];
  for (let x = -2100, i = 0; x < 2200; x += step * (0.55 + r() * 0.9), i++) {
    const up = i % 2 === 0;
    // 中間留給站名牌，兩側的山比較高
    const side = 0.55 + 0.45 * smooth(250, 900, Math.abs(x + [240, -200, 160, -80][n]));
    const h = up ? ([330, 330, 280, 190][n] * (0.5 + r() * 0.85) * side) : [70, 60, 40, 20][n] * r();
    pts.push([x, R.y - h]);
    if (up) peaks.push({ x, y: R.y - h, w: step });
  }
  // 路程變長，左邊多接幾座山（另外算，車站前的樣子不變）
  const r2 = rng(90 + n);
  for (let x = pts[0][0] - step * 0.9, i = 0; x > -3400; x -= step * (0.6 + r2() * 0.8), i++) {
    const h = i % 2 ? [330, 330, 280, 190][n] * (0.5 + r2() * 0.7) : [70, 60, 40, 20][n] * r2();
    pts.unshift([x, R.y - h]);
    if (i % 2) peaks.unshift({ x, y: R.y - h, w: step });
  }
  const body = land(pts, 1700);
  return (b) => {
    b.fill(body, b.grad([0, R.y - 340], [0, R.y + 240], [[0, R.c[0]], [1, R.c[1]]]));
    peaks.forEach((k, i) => {
      const w = k.w;
      const s = i % 3 ? 1 : 0.8;
      // 背光面
      const face = poly([[k.x + 4, k.y - 30], [k.x + w * 0.12, k.y + 90 * s], [k.x - w * 0.02, k.y + 190 * s], [k.x + w * 0.1, k.y + 380], [k.x + w * 1.0, k.y + 380], [k.x + w * 0.72, k.y + 160 * s], [k.x + w * 0.6, k.y - 10]]);
      b.shade(face, b.grad([k.x, k.y - 10], [k.x + w * 0.35, k.y + 330], [[0, rgba(R.d, 1)], [0.5, rgba(R.d, 0.6)], [1, rgba(R.d, 0)]]), body);
      if (n < 2) {
        // 山頂的雪
        const snow = poly([[k.x - w * 0.36, k.y - 40], [k.x - w * 0.3, k.y + 62], [k.x - w * 0.17, k.y + 40], [k.x - w * 0.09, k.y + 88], [k.x, k.y + 46], [k.x + w * 0.1, k.y + 96], [k.x + w * 0.2, k.y + 44], [k.x + w * 0.31, k.y + 74], [k.x + w * 0.36, k.y - 40]]);
        b.c.save();
        b.c.clip(body);
        b.fill(snow, rgba("#fff4df", n ? 0.92 : 0.7));
        b.c.restore();
        b.shade(face, b.grad([0, k.y], [0, k.y + 110], [[0, rgba("#7f8c9c", 0.75)], [1, rgba("#7f8c9c", 0)]]), snow, body);
      }
    });
    b.shade(body, b.grad([0, R.y - 60], [0, R.y + 330], [[0, rgba("#f3dcb8", 0)], [1, rgba("#f3dcb8", 0.85)]]));
  };
};

// 近處的樹
function tree(b: Brush, box: { x: number; w: number }, x: number, y: number, h: number, c: string) {
  const w = h * 0.27;
  if (!hits(box, x - w - 8, x + w + 8)) return;
  const p = new Path2D();
  p.moveTo(x, y - h);
  for (let k = 1; k <= 5; k++) {
    const yy = y - h + (h * k) / 5;
    const ww = (w * k) / 5;
    p.lineTo(x + ww, yy);
    p.lineTo(x + ww * 0.55, yy - 5);
  }
  p.lineTo(x + 5, y + 900);
  p.lineTo(x - 5, y + 900);
  for (let k = 5; k >= 1; k--) {
    const yy = y - h + (h * k) / 5;
    const ww = (w * k) / 5;
    p.lineTo(x - ww * 0.55, yy - 5);
    p.lineTo(x - ww, yy);
  }
  p.closePath();
  b.fill(p, c);
  b.shade(poly([[x, y - h], [x + w + 4, y + 4], [x, y + 4]]), rgba("#04141b", 0.75), p);
  b.shade(poly([[x, y - h], [x - w - 4, y + 4], [x - w * 0.3, y + 4]]), rgba("#e2ae7a", 0.32), p);
}
export const pines: Draw = (b, box) => {
  const r = rng(77);
  const r2 = rng(78);
  for (let i = 0; i < 66; i++) {
    // 後面 20 棵種在前一段路上，比較疏、比較低
    if (i >= 46) {
      tree(b, box, -6700 + (i - 46) * 215 + r2() * 120, 420 + r2() * 60, 170 + r2() * 150, mix("#0f2a33", "#1a3d44", r2()));
      continue;
    }
    const x = -2300 + i * 102 + r() * 60;
    const gap = smooth(200, 1000, Math.abs(x));
    const h = 170 + r() * 170;
    const y = 500 - gap * 260 + r() * 40;
    tree(b, box, x, y, h, mix("#0f2a33", "#1a3d44", r()));
  }
  const g = land([[-7000, 430], [-5000, 400], [-3400, 420], [-2600, 330], [-1500, 260], [-700, 400], [0, 530], [700, 400], [1500, 260], [2600, 220]], 1900);
  b.fill(g, b.grad([0, 340], [0, 900], [[0, "#12303a"], [1, "#081c24"]]));
  b.shade(g, b.grad([0, 340], [0, 640], [[0, rgba("#5f8a83", 0.5)], [1, rgba("#5f8a83", 0)]]));
};

// 海底近處的海帶
export const kelpFront: Draw = (b, box) => {
  const r = rng(9);
  const g = land([[-7400, 340], [-6000, 390], [-4600, 340], [-3300, 400], [-2200, 330], [-1300, 300], [-600, 385], [100, 430], [800, 370], [1500, 290], [2300, 340]], 1700);
  const r2 = rng(91);
  for (let i = 0; i < 33; i++) {
    // 後面 16 株在前一段路上
    const more = i >= 17;
    const x = more ? -7000 + (i - 17) * 340 + r2() * 200 : -1500 + i * 190 + r() * 90;
    if (Math.abs(x) < 330) continue;
    const h = more ? 180 + r2() * 260 : 260 + r() * 330;
    const lean = ((more ? r2() : r()) - 0.5) * 60;
    if (!hits(box, x - 90, x + 90)) continue;
    const leaf = [new Path2D(), new Path2D()];
    for (let k = 0; k < h / 30; k++) {
      const t = (k * 30) / h;
      const xx = x + lean * t * t;
      const yy = 400 - k * 30;
      const s = 34 * (1 - t * 0.55);
      [-1, 1].forEach((d) => {
        const p = blob([[xx, yy], [xx + d * s * 0.6, yy - 16], [xx + d * s * 1.25, yy - 6 - 24 * t], [xx + d * s * 0.6, yy + 3]]);
        leaf[d < 0 ? 0 : 1].addPath(p);
      });
    }
    b.fill(leaf[0], "#0a2f52");
    b.fill(leaf[1], "#07233f");
  }
  b.fill(g, b.grad([0, 300], [0, 760], [[0, "#0a2a4e"], [1, "#051630"]]));
  b.shade(g, b.grad([0, 300], [0, 480], [[0, rgba("#2f7f93", 0.45)], [1, rgba("#2f7f93", 0)]]));
};

/* ───────── 跟鐵軌同一層的東西 ───────── */

const HILL1 = poly([[1290, 90], [1360, -300], [1440, -900], [1480, -3200], [3560, -3200], [3585, -800], [3650, -300], [3705, 60], [3790, 330], [3860, 2200], [1290, 2200]]);
const HILL3 = poly([[12950, 1330], [13180, 1010], [13290, 640], [13400, 280], [13640, -60], [13760, -640], [13900, -3300], [15840, -3300], [15900, -1000], [16010, -470], [16110, -40], [16290, 500], [16500, 1500], [16700, 2400], [12950, 2600]]);
const HILL5 = poly([[18700, 2600], [18800, 900], [18890, 0], [18960, -330], [19080, -720], [19230, -1300], [19420, -3300], [29000, -3300], [29000, 3600], [18700, 3600]]);

// 岩層露頭
const WALL_TOP: Pt[] = [[6380, 1500], [6440, 420], [6490, 90], [6540, -150], [6600, -330], [6790, -470], [7060, -520], [7400, -600], [7760, -560], [8120, -640], [8520, -590], [8860, -500], [9160, -430], [9420, -260], [9640, -40], [9860, 190], [10160, 640], [10460, 1000], [10800, 1180], [11300, 1330], [12200, 1900]];
const WALL = land(WALL_TOP, 2600);
const BEDS = ["#d6bd92", "#a8835d", "#7f8b80", "#c9a679", "#5d7678", "#e0cda5", "#97644a", "#87968c", "#bd9668", "#4d676c", "#d2b78a", "#8b6b52"];
const fold = (x: number) => 78 * Math.sin((x - 6400) / 300) * smooth(6400, 7300, x) + 46 * Math.sin((x - 6400) / 131 + 1) * smooth(8900, 7600, x) - (x - 8200) * 0.09;
const FAULT: Pt[] = [[8960, -900], [8780, -420], [8690, 0], [8610, 420], [8400, 1900]];

function wall(b: Brush, box: { x: number; y: number; w: number; h: number }) {
  const { c } = b;
  const beds = (dy: number) => {
    let y = -760;
    for (let k = 0; k < 44; k++) {
      const th = [46, 30, 74, 38, 24, 60, 34, 88][k % 8];
      const y1 = y + th;
      if (y1 + dy + 190 > box.y && y + dy - 190 < box.y + box.h) {
        const pts: Pt[] = [];
        const low: Pt[] = [];
        for (let x = box.x - 80; x <= box.x + box.w + 80; x += 40) {
          pts.push([x, y + dy + fold(x)]);
          low.push([x, y1 + dy + fold(x)]);
        }
        const p = new Path2D();
        curve(p, pts);
        curve(p, low.reverse(), false);
        p.closePath();
        const col = BEDS[k % BEDS.length];
        b.fill(p, col);
        // 每層下緣的暗面
        const dim = [0.3, 0.5, 0.66, 0.8, 0.91].map((o) => {
          const q = new Path2D();
          curve(q, pts.map(([x, v]): Pt => [x, v + th * o]));
          curve(q, low, false);
          q.closePath();
          return q;
        });
        const ys = pts.map((v) => v[1]);
        b.shades(dim, rgba("#30363d", 0.2), [box.x, Math.min(...ys), box.x + box.w, Math.max(...ys) + th]);
        // 厚的層裡面有節理
        if (th > 55) {
          const j = new Path2D();
          for (let x = Math.floor(box.x / 96) * 96 - 96; x < box.x + box.w + 96; x += 96) {
            const o = ((x * 7 + k * 31) % 40) + 10;
            j.moveTo(x + o, y + dy + fold(x + o) + 6);
            j.lineTo(x + o - 8, y1 + dy + fold(x + o) - 8);
          }
          b.line(j, rgba("#2f3a40", 0.3), 2.4);
        }
      }
      y = y1;
    }
  };
  c.save();
  c.clip(WALL);
  const left = new Path2D();
  left.moveTo(5000, -900);
  FAULT.forEach((q) => left.lineTo(...q));
  left.lineTo(5000, 2600);
  left.closePath();
  const right = new Path2D();
  right.moveTo(12000, -900);
  FAULT.forEach((q) => right.lineTo(...q));
  right.lineTo(12000, 2600);
  right.closePath();
  c.save(); c.clip(left); beds(0); c.restore();
  c.save(); c.clip(right); beds(118); c.restore();
  c.restore();
  // 斷層
  const f = new Path2D();
  curve(f, FAULT);
  c.save();
  c.clip(WALL);
  b.line(f, "#2b3a40", 7);
  c.restore();
  // 岩壁的大塊明暗（跟片頭的山一樣）
  const face = (p: Pt[], a = 0.95) =>
    b.shade(poly(p), b.grad([p[0][0], p[0][1]], [p[0][0] + 170, p[0][1] + 760], [[0, rgba("#22343c", a)], [0.55, rgba("#22343c", a * 0.55)], [1, rgba("#22343c", 0)]]), WALL);
  face([[6780, -540], [6850, -240], [6800, 80], [6860, 480], [7230, 480], [7150, 60], [7120, -300], [7060, -560]]);
  face([[7760, -640], [7830, -330], [7780, 0], [7850, 420], [8210, 420], [8120, 0], [8160, -340], [8090, -690]], 0.8);
  face([[8960, -640], [8800, -400], [8700, 0], [8610, 420], [9000, 420], [9100, 0], [9200, -300], [9180, -480]], 0.9);
  face([[9420, -330], [9500, 0], [9440, 300], [9700, 900], [10900, 1300], [10500, 900], [9860, 150]], 0.8);
  // 頂上的草
  const top = new Path2D();
  curve(top, WALL_TOP.slice(4, 13));
  const down = WALL_TOP.slice(4, 13).map(([x, y], i): Pt => [x, y + 20 + (i % 2) * 22]).reverse();
  curve(top, down, false);
  top.closePath();
  b.fill(top, "#5f8274");
  b.shade(top, b.grad([0, -600], [0, -380], [[0, rgba("#29463f", 0.15)], [1, rgba("#29463f", 0.9)]]));
  // 菊石
  [[7520, -250, 46], [7610, 70, 30], [8420, -110, 38]].forEach(([x, y, R]) => ammonite(b, x, y, R));
}

function ammonite(b: Brush, x: number, y: number, R: number) {
  const out: Pt[] = [];
  for (let i = 0; i < 14; i++) out.push([x + Math.cos((i / 14) * 6.283) * R, y + Math.sin((i / 14) * 6.283) * R]);
  const p = blob(out);
  b.fill(p, "#efe2c2");
  b.shade(p, b.rad([x - R * 0.3, y - R * 0.4], R * 1.6, [[0.2, rgba("#6b4a35", 0)], [1, rgba("#6b4a35", 0.95)]]));
  const s = new Path2D();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * 6.283 * 3.1;
    const r = R * 0.94 * (1 - t) ** 0.85 + 2;
    const q: Pt = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    if (i) s.lineTo(...q);
    else s.moveTo(...q);
  }
  b.line(s, "#7c5a42", R * 0.075);
  const ribs = new Path2D();
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283;
    ribs.moveTo(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7);
    ribs.lineTo(x + Math.cos(a + 0.12) * R * 0.96, y + Math.sin(a + 0.12) * R * 0.96);
  }
  b.line(ribs, rgba("#7c5a42", 0.7), R * 0.045);
}

// 戴安全帽看露頭的人
function student(b: Brush, x: number, y: number, s: number, coat: string, flip = 1) {
  const { c } = b;
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  b.fill(poly([[-9, 0], [-8, -34], [9, -34], [10, 0], [3, 0], [1, -22], [-2, 0]]), "#26304f");
  const body = blob([[-13, -32], [-14, -58], [-8, -72], [8, -72], [14, -58], [13, -32], [0, -29]]);
  b.fill(body, coat);
  b.shade(body, b.grad([-10, 0], [16, 0], [[0, rgba("#10202a", 0)], [1, rgba("#10202a", 0.8)]]));
  b.fill(blob([[-10, -40], [-11, -62], [0, -67], [8, -60], [8, -40]]), "#1b2747");
  b.fill(blob([[-7, -76], [-6, -88], [6, -88], [7, -76], [0, -72]]), "#d9ab84");
  const hat = blob([[-12, -82], [-10, -94], [0, -100], [10, -94], [13, -82], [0, -80]]);
  b.fill(hat, "#ef6a3a");
  b.fill(poly([[-2, -100], [3, -100], [4, -81], [-2, -81]]), "#fff3df");
  b.shade(hat, b.grad([-6, 0], [14, 0], [[0, rgba("#8f2c12", 0)], [1, rgba("#8f2c12", 0.85)]]));
  // 伸手指著岩壁
  b.line((() => { const a = new Path2D(); a.moveTo(10, -60); a.lineTo(26, -74); return a; })(), coat, 6);
  c.restore();
}

function beach(b: Brush) {
  const slope = (x: number, y: number): Pt => [x, y];
  const band = (dy: number, amp: number, ph: number) => {
    const p: Pt[] = [];
    for (let x = 3500; x <= 6700; x += 200) p.push(slope(x, 96 + dy + (x - 4300) * 0.13 + Math.sin(x / 210 + ph) * amp + Math.max(0, x - 5700) ** 2 / 1500));
    return p;
  };
  const strip = (dy: number, amp: number, ph: number, t: number, c: string) => {
    const a = band(dy, amp, ph);
    const p = new Path2D();
    curve(p, a);
    curve(p, a.map(([x, y], i): Pt => [x, y + t * (0.65 + 0.35 * Math.sin(i * 1.9 + ph))]).reverse(), false);
    p.closePath();
    b.fill(p, c);
  };
  const w1 = land(band(-46, 13, 0), 2600);
  b.fill(w1, rgba("#8fb0af", 0.85));
  strip(-48, 13, 0, 16, "#c7d3ca");
  const w2 = land(band(16, 13, 2), 2600);
  b.fill(w2, "#a9c2b9");
  b.shade(w2, b.grad([4300, 120], [4260, 210], [[0, rgba("#7fa6a5", 0)], [1, rgba("#7fa6a5", 0.7)]]));
  strip(14, 13, 2, 20, "#ece9da");
  const s1 = land(band(92, 14, 4), 2600);
  b.fill(s1, "#bfae8f");
  strip(82, 14, 4, 27, "#f8f1e2");
  const s2 = land(band(142, 14, 5), 2600);
  b.fill(s2, b.grad([0, 230], [0, 800], [[0, "#d9c39a"], [1, "#b8976c"]]));
  b.shade(s2, b.grad([4400, 240], [4300, 640], [[0, rgba("#96714b", 0.1)], [1, rgba("#8a6341", 0.95)]]));
}

// 橋墩落在哪裡
const pierBase = (x: number) => {
  if (x === 6000) return 236;
  if (x < 6500) return 150 + (x - 4300) * 0.13;
  if (x < 9700) return 210;
  if (x < 13400) return 1215;
  return 1800;
};

type Zone = [number, number, string, string, string];
function viaduct(b: Brush, box: { x: number; w: number }, only?: Zone, y?: number, base = 1800) {
  const railAt = y === undefined ? railY : () => y;
  const zones: Zone[] = only ? [only] : [
    [3690, 6560, "#647d83", "#4b6269", "#8fa0a2"],
    [6560, 9800, "#66797a", "#465c61", "#94a19c"],
    [9800, 13300, "#3f7385", "#2b5a70", "#6fa0a8"],
    [16060, 18950, "#6d7d80", "#465a62", "#a5a79b"],
  ];
  zones.forEach(([x0, x1, a, d, t]) => {
    if (!hits(box, x0 - 60, x1 + 60)) return;
    for (let x = Math.ceil(x0 / 300) * 300; x < x1; x += 300) {
      if (!hits(box, x - 60, x + 60)) continue;
      const y0 = railAt(x) + 30;
      const y1 = y === undefined ? pierBase(x) : base;
      if (y1 < y0 + 30) continue;
      const g = Math.min(12, (y1 - y0) * 0.02);
      b.fill(poly([[x - 16, y0], [x + 16, y0], [x + 18 + g, y1], [x - 18 - g, y1]]), a);
      b.shade(poly([[x + 4, y0], [x + 16, y0], [x + 18 + g, y1], [x + 5, y1]]), rgba(d, 1));
      b.fill(poly([[x + 6, y0], [x + 16, y0], [x + 18 + g, y1], [x + 8, y1]]), rgba(d, 0.7));
      b.shade(poly([[x - 16, y0], [x + 16, y0], [x + 18, y0 + 110], [x - 18, y0 + 110]]), b.grad([0, y0], [0, y0 + 100], [[0, rgba("#14242c", 0.75)], [1, rgba("#14242c", 0)]]));
      if (y === undefined ? x < 6560 : base < 400) {
        const e = new Path2D();
        e.ellipse(x, y1, 40, 7, 0, 0, 7);
        b.fill(e, "#f3efe0");
      }
      if (y === undefined ? x > 15900 : base === 1800) b.shade(poly([[x - 40, y0 + 160], [x + 40, y0 + 160], [x + 40, y1], [x - 40, y1]]), b.grad([0, y0 + 160], [0, y0 + 620], [[0, rgba("#cdb596", 0)], [1, rgba("#cdb596", 0.9)]]));
    }
    const up: Pt[] = [];
    const s = Math.max(x0, box.x - 60);
    const e = Math.min(x1, box.x + box.w + 60);
    for (let x = s; x < e; x += 20) up.push([x, railAt(x)]);
    up.push([e, railAt(e)]);
    if (up.length < 2) return;
    const deck = (o0: number, o1: number, c: string) => {
      const p = new Path2D();
      up.forEach(([x, y], i) => (i ? p.lineTo(x, y + o0) : p.moveTo(x, y + o0)));
      [...up].reverse().forEach(([x, y]) => p.lineTo(x, y + o1));
      p.closePath();
      b.fill(p, c);
    };
    deck(6, 32, d);
    deck(6, 22, a);
    deck(4, 10, t);
  });
}

// 隧道：岩石裡挖出來的一條，有燈
function tunnel(b: Brush, x0: number, x1: number, box: { x: number; w: number }, dark: string, lampA = 0.55) {
  if (!hits(box, x0 - 200, x1 + 200)) return;
  const s = Math.max(x0, box.x - 220);
  const e = Math.min(x1, box.x + box.w + 220);
  if (e <= s) return;
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let x = s; x <= e; x += 20) {
    top.push([x, railY(x) - 208]);
    bot.push([x, railY(x) + 26]);
  }
  const mk = (o: number) => {
    const p = new Path2D();
    top.forEach(([x, y], i) => (i ? p.lineTo(x, y - o) : p.moveTo(x, y - o)));
    [...bot].reverse().forEach(([x, y]) => p.lineTo(x, y + o * 0.7));
    p.closePath();
    return p;
  };
  b.fill(mk(16), mix(dark, "#8d97a0", 0.28));
  const hole = mk(0);
  b.fill(hole, dark);
  for (let x = Math.floor(s / 420) * 420; x < e + 420; x += 420) {
    const y = railY(x) - 196;
    b.shade(poly([[x - 40, y], [x + 40, y], [x + 210, y + 260], [x - 210, y + 260]]), b.grad([0, y], [0, y + 230], [[0, rgba("#ffd89a", lampA)], [1, rgba("#ffd89a", 0)]]), hole);
    if (x > s && x < e) {
      const l = new Path2D();
      l.roundRect(x - 34, y - 6, 68, 8, 4);
      b.fill(l, "#ffe9bd");
    }
  }
  const rail = new Path2D();
  bot.forEach(([x, y], i) => (i ? rail.lineTo(x, y - 18) : rail.moveTo(x, y - 18)));
  b.line(rail, "#5e6b85", 5);
}

// 岩體裡的層理：一層蓋一層，陰影跟著彎
function strata(b: Brush, box: { x: number; y: number; w: number; h: number }, body: Path2D, col: (y: number, k: number) => string | CanvasGradient, wave: (x: number, k: number) => number, dark: string, step = 118) {
  b.c.save();
  b.c.clip(body);
  const k0 = Math.floor((box.y - 480) / step);
  const k1 = Math.ceil((box.y + box.h + 480) / step);
  const x0 = Math.floor(box.x / 50) * 50 - 150;
  for (let k = k0; k <= k1; k++) {
    const pts: Pt[] = [];
    for (let x = x0; x <= box.x + box.w + 200; x += 50) pts.push([x, k * step + wave(x, k)]);
    b.fill(land(pts, box.y + box.h + 900), col(k * step, k));
    const dim = [0.6, 0.44, 0.3, 0.18, 0.08].map((o) => {
      const q = new Path2D();
      curve(q, pts);
      curve(q, pts.map(([x, y]): Pt => [x, y + step * o]).reverse(), false);
      q.closePath();
      return q;
    });
    const ys = pts.map((v) => v[1]);
    b.shades(dim, rgba(dark, 0.22), [box.x, Math.min(...ys), box.x + box.w, Math.max(...ys) + step * 0.6]);
  }
  b.c.restore();
}

// 地函：橄欖岩的薄片，一顆一顆的晶體在正交偏光下的干涉色
const OPTIC = ["#2f7f9d", "#c95f86", "#e0b04a", "#4d9a76", "#7a5fae", "#d8854a", "#93a94f", "#38588f", "#b98fb0", "#e6cf86", "#59646f", "#3a3b52"];
function mantle(b: Brush, box: { x: number; y: number; w: number; h: number }) {
  const G = 132;
  const seed = (i: number, j: number): Pt => {
    const r = rng(i * 7919 + j * 104729 + 5);
    return [(i + 0.08 + r() * 0.84) * G, (j + 0.08 + r() * 0.84) * G];
  };
  const i0 = Math.floor(box.x / G) - 1;
  const i1 = Math.ceil((box.x + box.w) / G) + 1;
  const j0 = Math.max(3, Math.floor(box.y / G) - 1);
  const j1 = Math.ceil((box.y + box.h) / G) + 1;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const o = seed(i, j);
      let c: Pt[] = [[o[0] - 300, o[1] - 300], [o[0] + 300, o[1] - 300], [o[0] + 300, o[1] + 300], [o[0] - 300, o[1] + 300]];
      for (let v = -2; v <= 2; v++)
        for (let u = -2; u <= 2; u++) {
          if (!u && !v) continue;
          const q = seed(i + u, j + v);
          const nx = q[0] - o[0];
          const ny = q[1] - o[1];
          const m = (q[0] ** 2 + q[1] ** 2 - o[0] ** 2 - o[1] ** 2) / 2;
          const next: Pt[] = [];
          c.forEach((a, k) => {
            const z = c[(k + 1) % c.length];
            const da = a[0] * nx + a[1] * ny - m;
            const dz = z[0] * nx + z[1] * ny - m;
            if (da <= 0) next.push(a);
            if (da < 0 !== dz < 0) {
              const t = da / (da - dz);
              next.push([a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t]);
            }
          });
          c = next;
        }
      if (c.length < 3) continue;
      // 縮一點、角磨圓
      const p = new Path2D();
      const s = c.map(([x, y]): Pt => [o[0] + (x - o[0]) * 0.965, o[1] + (y - o[1]) * 0.965]);
      s.forEach((a, k) => {
        const z = s[(k + 1) % s.length];
        const w = s[(k + 2) % s.length];
        const A: Pt = [a[0] + (z[0] - a[0]) * 0.82, a[1] + (z[1] - a[1]) * 0.82];
        const B: Pt = [z[0] + (w[0] - z[0]) * 0.18, z[1] + (w[1] - z[1]) * 0.18];
        if (k) p.lineTo(...A);
        else p.moveTo(...A);
        p.quadraticCurveTo(...z, ...B);
      });
      p.closePath();
      const r = rng(i * 31 + j * 1777);
      const y = o[1];
      const hot = smooth(1250, 2000, y);
      const lit = 1 - smooth(120, 520, Math.abs(y - railY(o[0]) + 90));
      const base = OPTIC[Math.floor(r() * OPTIC.length)];
      b.fill(p, mix(mix(base, "#17132a", 0.62 - lit * 0.3), "#c4532c", hot * 0.7));
      const ang = r() * 6.28;
      const R = 90;
      const e0: Pt = [o[0] - Math.cos(ang) * R, o[1] - Math.sin(ang) * R];
      const e1: Pt = [o[0] + Math.cos(ang) * R, o[1] + Math.sin(ang) * R];
      b.shades([p], b.grad(e0, e1, [[0, rgba(mix(base, "#fff0c8", 0.45), 0.12 + lit * 0.42)], [0.5, rgba("#fff0c8", 0)], [0.55, rgba("#0e0a1e", 0)], [1, rgba("#0e0a1e", 0.8)]]), [Math.min(...s.map((v) => v[0])), Math.min(...s.map((v) => v[1])), Math.max(...s.map((v) => v[0])), Math.max(...s.map((v) => v[1]))]);
      // 裂理
      const l = new Path2D();
      const n = Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const d = (k - n / 2) * 26 + 8;
        const L = 20 + r() * 26;
        const x0 = o[0] - Math.sin(ang) * d;
        const y0 = o[1] + Math.cos(ang) * d;
        l.moveTo(x0 - Math.cos(ang) * L, y0 - Math.sin(ang) * L);
        l.lineTo(x0 + Math.cos(ang) * L * 0.7, y0 + Math.sin(ang) * L * 0.7);
      }
      b.line(l, rgba("#0e0a1e", 0.4), 2);
    }
}

const oldWorld: Draw = (b, box) => {
  // 起站的地面
  if (hits(box, -4000, 1700)) {
    b.fill(land([[-4000, 60], [-2000, 46], [0, 52], [1500, 44], [1700, 60]], 2400), "#0a1129");
    const rail = poly([[-4000, 6], [1300, 6], [1300, 16], [-4000, 16]]);
    b.fill(rail, "#3b4a74");
  }
  if (hits(box, 3400, 5990)) beach(b);
  if (hits(box, 1200, 3950)) {
    b.fill(HILL1, "#16234a");
    strata(b, box, HILL1, (y, k) => {
      const p = [["#1b2a55", "#5f8087"], ["#223260", "#718f90"], ["#17244c", "#527379"], ["#2a3a66", "#86a09a"]][((k % 4) + 4) % 4];
      return b.grad([1500, 0], [3700, 0], [[0, p[0]], [1, p[1]]]);
    }, (x, k) => 46 * Math.sin(x / 260 + k * 0.35) - (x - 2400) * 0.12, "#0a1230");
    b.shade(poly([[3300, -3200], [3900, -3200], [3900, 2200], [3300, 2200]]), b.grad([3340, 0], [3800, 0], [[0, rgba("#dfe0cd", 0)], [1, rgba("#e9dfc4", 0.6)]]), HILL1);
    b.shade(poly([[1200, -3200], [1800, -3200], [1800, 2200], [1200, 2200]]), b.grad([1300, 0], [1750, 0], [[0, rgba("#070d22", 0.9)], [1, rgba("#070d22", 0)]]), HILL1);
    tunnel(b, 1348, 3672, box, "#0a1024");
  }
  // 海床
  if (hits(box, 9900, 13600)) {
    const bed = land([[9900, 1150], [10300, 1170], [10800, 1190], [11400, 1236], [12000, 1200], [12600, 1246], [13100, 1190], [13600, 1100]], 2800);
    b.fill(bed, b.grad([0, 1100], [0, 1700], [[0, "#1f5674"], [1, "#0b2a50"]]));
    b.shade(bed, b.grad([0, 1160], [0, 1420], [[0, rgba("#7fb7b2", 0.55)], [1, rgba("#7fb7b2", 0)]]));
    const r = rng(3);
    for (let i = 0; i < 34; i++) {
      const x = 10700 + i * 74 + r() * 40;
      const h = 90 + r() * 190;
      const y = 1236;
      const tint = mix("#1f7a77", "#13566b", r());
      if (!hits(box, x - 50, x + 50)) continue;
      for (let k = 0; k < h / 17; k++) {
        const t = (k * 17) / h;
        const s = 24 * (1 - t * 0.6);
        const xx = x + Math.sin(k * 0.35 + i) * 7;
        [-1, 1].forEach((d) => b.fill(blob([[xx, y - k * 17], [xx + d * s * 0.6, y - k * 17 - 11], [xx + d * s * 1.2, y - k * 17 - 14], [xx + d * s * 0.5, y - k * 17 + 2]]), tint));
      }
    }
  }
  if (hits(box, 6300, 11000)) {
    wall(b, box);
    if (hits(box, 6300, 10000)) {
      // 海蝕平台
      const ledge = land([[6340, 300], [6480, 214], [6900, 196], [7600, 214], [8300, 198], [9000, 210], [9420, 200], [9640, 226], [9790, 360], [9890, 640], [9960, 1100], [10000, 1700]], 2600);
      b.c.save();
      b.c.clip(WALL);
      b.fill(ledge, b.grad([0, 200], [0, 900], [[0, "#a3927a"], [0.3, "#77766c"], [1, "#3f5559"]]));
      b.c.save();
      b.c.clip(ledge);
      for (let k = 0; k < 9; k++) {
        const y = 236 + k * 58;
        const l = land([[6200, y + 40], [6900, y], [7700, y + 20 * Math.sin(k)], [8500, y - 6], [9300, y + 16], [10300, y + 60]], y + 400);
        b.shade(l, b.grad([0, y], [0, y + 60], [[0, rgba("#2c3d44", 0.75)], [1, rgba("#2c3d44", 0)]]));
      }
      b.c.restore();
      b.c.restore();
      [[7010, "#4f7a68", 1.02], [7110, "#d9b55c", -0.94], [7760, "#3f6d8c", 1.0], [8890, "#5b4a78", -1.0], [9010, "#4f7a68", -0.92]].forEach(([x, c, s]) =>
        student(b, x as number, 214, Math.abs(s as number) * 1.05, c as string, Math.sign(s as number)));
    }
  }
  if (hits(box, 12900, 16800)) {
    b.fill(HILL3, "#254a5c");
    strata(b, box, HILL3, (y, k) => {
      const p = [["#164563", "#7f8d86"], ["#1d5170", "#98998a"], ["#133c59", "#697d7c"], ["#235a73", "#ab9f86"]][((k % 4) + 4) % 4];
      return b.grad([13200, 0], [15800, 0], [[0, p[0]], [1, p[1]]]);
    }, (x, k) => 58 * Math.sin(x / 300 + k * 0.28) - (x - 14800) * 0.2, "#0c2740");
    b.shade(poly([[15600, -3300], [16900, -3300], [16900, 2600], [15600, 2600]]), b.grad([15640, 0], [16200, 0], [[0, rgba("#f0cfa0", 0)], [1, rgba("#f0cfa0", 0.6)]]), HILL3);
    tunnel(b, 13330, 16014, box, "#0b1a2c");
  }
  if (hits(box, 18600, 29000)) {
    b.fill(HILL5, "#2c4a50");
    if (box.y < 760)
      strata(b, box, HILL5, (y, k) => {
        const d = smooth(-700, 700, y);
        const p = [["#3c5f63", "#4a3a4c"], ["#4d716f", "#5a4350"], ["#33555b", "#3d3047"], ["#648079", "#6a4b50"]][((k % 4) + 4) % 4];
        return mix(p[0], p[1], d);
      }, (x, k) => 52 * Math.sin(x / 340 + k * 0.3) + 24 * Math.sin(x / 120 + k), "#14202c", 104);
    if (box.y + box.h > 520) {
      const moho: Pt[] = [];
      for (let x = 18600; x <= 29000; x += 200) moho.push([x, 640 + 34 * Math.sin(x / 330)]);
      const m = land(moho, 3600);
      b.c.save();
      b.c.clip(HILL5);
      b.c.clip(m);
      b.fill(m, b.grad([0, 1200], [0, 2000], [[0, "#120e20"], [1, "#5a2018"]]));
      mantle(b, box);
      deepRun(b, box);
      b.shade(m, b.grad([0, 620], [0, 860], [[0, rgba("#0d0a1c", 0.85)], [1, rgba("#0d0a1c", 0)]]));
      b.shade(m, b.grad([0, 1300], [0, 2300], [[0, rgba("#ff8a3c", 0)], [1, rgba("#ff8a3c", 0.9)]]));
      const l = new Path2D();
      curve(l, moho);
      b.line(l, "#e0a86a", 5);
      b.c.restore();
    }
    b.shade(poly([[18600, -3300], [19600, -3300], [19600, 3600], [18600, 3600]]), b.grad([18900, 0], [19500, 0], [[0, rgba("#f0cfa0", 0.4)], [1, rgba("#f0cfa0", 0)]]), HILL5);
    tunnel(b, 18930, 29000, box, "#120d20", 0.6);
  }
  viaduct(b, box);
};

// 新的沿線插在舊景中間：先畫新的，舊景兩邊各多蓋 2，接縫才不會透光
const RUNS: Draw[] = [
  nightRun,
  (b, box) => {
    if (box.x < 720) {
      b.c.save();
      b.c.translate(-6000, 0);
      beach(b);
      b.c.restore();
    }
    coastRun(student)(b, box);
    viaduct(b, box, [0, 3604, "#647d83", "#4b6269", "#8fa0a2"], 0, 236);
  },
  (b, box) => {
    reefRun(b, box);
    viaduct(b, box, [0, 3604, "#3f7385", "#2b5a70", "#6fa0a8"], 900, 1250);
  },
  (b, box) => {
    hillRun(b, box);
    viaduct(b, box, [0, 3604, "#6d7d80", "#465a62", "#a5a79b"], -250);
  },
];
export const world: Draw = (b, box) => {
  const part = (x0: number, x1: number, off: number, draw: Draw) => {
    const a = Math.max(x0, box.x);
    const z = Math.min(x1, box.x + box.w);
    if (z <= a) return;
    b.c.save();
    b.c.beginPath();
    b.c.rect(a, box.y - 2, z - a, box.h + 4);
    b.c.clip();
    b.c.translate(off, 0);
    draw(b, { x: a - off, y: box.y, w: z - a, h: box.h });
    b.c.restore();
  };
  let off = 0;
  INSERT.forEach(([at, len], i) => {
    part(at + off, at + off + len, at + off, RUNS[i]);
    off += len;
  });
  let from = -9e9;
  off = 0;
  INSERT.forEach(([at, len]) => {
    part(from, at + off + 2, off, oldWorld);
    off += len;
    from = at + off - 2;
  });
  part(from, 9e9, off, oldWorld);
};

// 月台（在火車前面）
export const platform = (roof: number): Draw => (b, box) => {
  const x0 = -4000;
  const x1 = 1230;
  const rect = (y0: number, y1: number) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  if (box.y + box.h > 0) {
    b.fill(rect(18, 28), "#6f80b0");
    b.fill(rect(27, 52), "#26325c");
    b.fill(rect(52, 70), "#c99a3f");
    b.c.fillStyle = "#9c7430";
    for (let x = Math.floor(box.x / 26) * 26; x < box.x + box.w; x += 26) {
      if (x > x1 || x < x0) continue;
      b.c.beginPath();
      b.c.arc(x, 61, 4, 0, 7);
      b.c.fill();
    }
    b.fill(rect(70, 2400), b.grad([0, 70], [0, 620], [[0, "#2c3866"], [1, "#0d1430"]]));
    b.shade(rect(28, 2400), b.grad([0, 40], [0, 420], [[0, rgba("#060b1f", 0)], [1, rgba("#060b1f", 0.95)]]));
    for (let k = -3; k < 1; k++) {
      const e = new Path2D();
      e.ellipse(k * 1400 + 60, 120, 760, 190, 0, 0, 7);
      b.c.save();
      b.c.clip(rect(18, 2400));
      b.shade(e, b.rad([k * 1400 + 60, 120], 760, [[0, rgba("#ffe0a8", 0.42)], [1, rgba("#ffe0a8", 0)]]));
      b.c.restore();
    }
  }
  // 柱子和屋頂
  [-3610, -2210, -810, 590].forEach((x) => {
    if (!hits(box, x - 120, x + 120)) return;
    b.fill(poly([[x, roof], [x + 30, roof], [x + 30, 20], [x, 20]]), "#0b1230");
    b.fill(poly([[x - 6, roof], [x + 2, roof], [x + 2, 20], [x - 6, 20]]), "#34436f");
    b.shade(poly([[x, roof], [x + 30, roof], [x + 30, 20], [x, 20]]), b.grad([x, 0], [x + 30, 0], [[0, rgba("#50609a", 0.5)], [1, rgba("#50609a", 0)]]));
    b.fill(poly([[x - 90, roof], [x - 6, roof + 100], [x - 6, roof]]), "#0b1230");
    b.fill(poly([[x + 120, roof], [x + 30, roof + 100], [x + 30, roof]]), "#0b1230");
  });
  if (box.y < roof + 10) {
    b.fill(rect(-3000, roof), "#070c20");
    b.fill(rect(roof - 4, roof + 6), "#3b4b7a");
  }
};
// 燈和光（在火車後面，光照在空氣裡）
export const lamps = (roof: number): Draw => (b, box) => {
  b.c.save();
  b.c.clip(poly([[-4000, -4000], [1296, -4000], [1296, 400], [-4000, 400]]));
  [-3150, -2450, -1750, -1050, -350, 350, 862].forEach((x) => {
    if (!hits(box, x - 700, x + 700)) return;
    const y = roof + 14;
    b.shade(poly([[x - 130, y], [x + 130, y], [x + 430, 24], [x - 430, 24]]), b.grad([0, y], [0, 20], [[0, rgba("#ffe7ba", 0.5)], [0.6, rgba("#e9d3ad", 0.24)], [1, rgba("#e9d3ad", 0.12)]]));
    const g = new Path2D();
    g.arc(x, y, 230, 0, 7);
    b.shade(g, b.rad([x, y], 230, [[0, rgba("#ffd79a", 0.75)], [1, rgba("#ffd79a", 0)]]));
    const l = new Path2D();
    l.roundRect(x - 134, y - 6, 268, 11, 5);
    b.fill(l, "#fff1d2");
  });
  b.c.restore();
};

/* ───────── 會動的東西 ───────── */

export const CAR = 430;
export const train = (kind: "car" | "head", lit: boolean): Draw => (b) => {
  const top = -152;
  const bottom = -26;
  const body = new Path2D();
  if (kind === "car") body.roundRect(-CAR / 2, top, CAR, bottom - top, 12);
  else {
    body.moveTo(-CAR / 2 + 10, top);
    body.lineTo(30, top - 2);
    body.bezierCurveTo(112, top - 2, 162, top + 34, 214, bottom - 30);
    body.bezierCurveTo(226, bottom - 14, 212, bottom, 176, bottom);
    body.lineTo(-CAR / 2 + 10, bottom);
    body.quadraticCurveTo(-CAR / 2, bottom, -CAR / 2, bottom - 10);
    body.lineTo(-CAR / 2, top + 10);
    body.quadraticCurveTo(-CAR / 2, top, -CAR / 2 + 10, top);
  }
  // 轉向架
  const base = kind === "car" ? [-CAR / 2 + 32, CAR / 2 - 32] : [-CAR / 2 + 32, 126];
  b.fill(poly([[base[0], bottom - 4], [base[1], bottom - 4], [base[1] - 6, -9], [base[0] + 6, -9]]), "#131b38");
  (kind === "car" ? [-152, -112, 112, 152] : [-152, -112, 62, 102]).forEach((x) => {
    const w = new Path2D();
    w.arc(x, -10, 14, 0, 7);
    b.fill(w, "#0d1429");
    const n = new Path2D();
    n.arc(x, -10, 5, 0, 7);
    b.fill(n, "#59648a");
  });
  b.fill(body, "#f4ebd9");
  const cut = (y0: number, y1: number, c: string) => {
    b.c.save();
    b.c.clip(body);
    b.c.fillStyle = c;
    b.c.fillRect(-CAR, y0, CAR * 2, y1 - y0);
    b.c.restore();
  };
  cut(top - 4, top + 13, "#fffaf0");
  b.shade(poly([[-CAR, -92], [CAR, -92], [CAR, -44], [-CAR, -44]]), b.grad([0, -90], [0, -46], [[0, rgba("#6b6672", 0)], [1, rgba("#6b6672", 0.75)]]), body);
  cut(-52, -42, "#ee9b3c");
  cut(-42, bottom + 2, "#26325c");
  // 門
  (kind === "car" ? [-CAR / 2 + 16, CAR / 2 - 50] : [-CAR / 2 + 16]).forEach((x) => {
    const d = new Path2D();
    d.roundRect(x, -132, 34, 88, 3);
    b.line(d, "#a39a96", 2.4);
  });
  // 窗
  const wx = kind === "car" ? [-150, 150] : [-150, 58];
  const win = new Path2D();
  win.roundRect(wx[0], -126, wx[1] - wx[0], 46, 13);
  b.fill(win, "#141d3f");
  const n = kind === "car" ? 7 : 5;
  const s = (wx[1] - wx[0] - 16) / n;
  for (let i = 0; i < n; i++) {
    const g = new Path2D();
    g.roundRect(wx[0] + 10 + i * s, -118, s - 9, 30, 6);
    b.fill(g, lit ? "#ffd084" : "#5d7a92");
    b.shade(g, b.grad([0, -118], [0, -88], [[0, rgba("#ffffff", lit ? 0.35 : 0.3)], [1, rgba("#ffffff", 0)]]));
  }
  if (kind === "head") {
    const g = new Path2D();
    g.moveTo(74, -128);
    g.bezierCurveTo(120, -126, 156, -106, 184, -78);
    g.lineTo(84, -80);
    g.quadraticCurveTo(74, -80, 74, -90);
    g.closePath();
    b.fill(g, "#141d3f");
    b.shade(poly([[92, -122], [128, -114], [164, -88], [128, -90]]), rgba("#7d9ab5", 0.75), g);
    const h = new Path2D();
    h.ellipse(196, -58, 15, 7.5, 0.6, 0, 7);
    b.fill(h, "#fff3cf");
  }
};

export const whale: Draw = (b) => {
  const body = new Path2D();
  body.moveTo(-560, 10);
  body.bezierCurveTo(-380, -20, -230, -108, 60, -122);
  body.bezierCurveTo(300, -130, 500, -84, 566, -20);
  body.bezierCurveTo(560, 8, 500, 44, 400, 58);
  body.bezierCurveTo(230, 76, 20, 50, -140, 18);
  body.bezierCurveTo(-300, 4, -440, 14, -560, 10);
  const tail = blob([[-540, 6], [-620, -30], [-690, -96], [-672, -20], [-610, 22], [-650, 60], [-680, 130], [-600, 84], [-545, 22]]);
  b.fill(tail, "#1b4a72");
  b.shade(tail, b.grad([-600, -90], [-600, 130], [[0, rgba("#0b2547", 0.2)], [1, rgba("#0b2547", 0.95)]]));
  b.fill(poly([[-250, -70], [-268, -112], [-196, -92]]), "#17406a");
  b.fill(body, "#235a86");
  b.shade(body, b.grad([0, -125], [0, -20], [[0, rgba("#0d2c50", 0.95)], [1, rgba("#0d2c50", 0)]]));
  const belly = new Path2D();
  belly.moveTo(-190, 12);
  belly.bezierCurveTo(-20, 0, 120, -18, 300, -16);
  belly.bezierCurveTo(420, -14, 520, -22, 570, -20);
  belly.bezierCurveTo(560, 40, 460, 90, 300, 90);
  belly.bezierCurveTo(120, 90, -60, 50, -190, 12);
  b.c.save();
  b.c.clip(body);
  b.fill(belly, "#9db9c6");
  b.shade(belly, b.grad([0, -10], [0, 80], [[0, rgba("#33617f", 0.05)], [1, rgba("#1f4c6d", 0.95)]]));
  const g = new Path2D();
  for (let i = 0; i < 6; i++) {
    g.moveTo(60 + i * 12, 4 + i * 10);
    g.quadraticCurveTo(320, 14 + i * 13, 540 - i * 18, -8 + i * 9);
  }
  b.line(g, rgba("#4f7a94", 0.6), 2);
  b.c.restore();
  const lip = new Path2D();
  curve(lip, [[-60, 0], [160, -18], [320, -17], [562, -21]]);
  b.line(lip, "#d5e2e2", 4);
  const eye = new Path2D();
  eye.ellipse(424, -32, 7, 4.5, 0, 0, 7);
  b.fill(eye, "#0a1d36");
  const fin = blob([[190, 4], [270, 0], [262, 50], [204, 130], [130, 186], [120, 170], [158, 90]]);
  b.fill(fin, "#1f5079");
  b.shade(fin, b.grad([230, 10], [120, 180], [[0, rgba("#0b2547", 0.85)], [0.5, rgba("#0b2547", 0.2)], [1, rgba("#7ea5b8", 0.75)]]));
};

export const fish = (c: string): Draw => (b) => {
  const p = new Path2D();
  p.moveTo(17, 0);
  p.bezierCurveTo(8, -9, -6, -8, -13, -1);
  p.lineTo(-22, -8);
  p.lineTo(-20, 0);
  p.lineTo(-22, 8);
  p.lineTo(-13, 1);
  p.bezierCurveTo(-6, 8, 8, 9, 17, 0);
  b.fill(p, c);
  b.shade(p, b.grad([0, -3], [0, 9], [[0, rgba("#5a2412", 0)], [1, rgba("#5a2412", 0.8)]]));
  b.c.fillStyle = "#17243d";
  b.c.fillRect(9, -3, 2.4, 2.4);
};

export const jelly = (c: string): Draw => (b) => {
  const g = new Path2D();
  g.arc(0, 0, 118, 0, 7);
  b.shade(g, b.rad([0, 0], 118, [[0, rgba(c, 0.5)], [1, rgba(c, 0)]]));
  for (let i = 0; i < 7; i++) {
    const x = -30 + i * 10;
    const t = new Path2D();
    curve(t, [[x, 6], [x + 7, 36], [x - 6, 66], [x + 5, 96 + (i % 3) * 13]]);
    b.line(t, rgba(c, 0.6), 3);
  }
  const p = new Path2D();
  p.moveTo(-44, 10);
  p.bezierCurveTo(-46, -54, 46, -54, 44, 10);
  p.quadraticCurveTo(33, 2, 22, 11);
  p.quadraticCurveTo(11, 2, 0, 11);
  p.quadraticCurveTo(-11, 2, -22, 11);
  p.quadraticCurveTo(-33, 2, -44, 10);
  b.fill(p, mix(c, "#ffffff", 0.18));
  b.shade(p, b.grad([-30, -40], [40, 20], [[0, rgba("#ffffff", 0.65)], [0.5, rgba("#ffffff", 0)], [1, rgba("#2a1550", 0.75)]]));
};

export function bird(o: Ctx, x: number, y: number, s: number, f: number, c: string) {
  o.save();
  o.translate(x, y);
  o.scale(s, s);
  o.fillStyle = c;
  o.beginPath();
  o.moveTo(0, 6);
  o.quadraticCurveTo(-16, -10 * f - 4, -36, -8 * f);
  o.quadraticCurveTo(-16, -16 * f - 2, -1, -2);
  o.quadraticCurveTo(14, -18 * f - 2, 38, -12 * f);
  o.quadraticCurveTo(16, -10 * f - 2, 0, 6);
  o.fill();
  o.restore();
}
