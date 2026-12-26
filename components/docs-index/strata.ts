// 學習日常：每一科一層岩石。左邊留給字，花紋只在右半邊、壓低對比，不搶筆記。
// 模組會用到 Path2D，只能在瀏覽器裡載入。
import { Brush, type Pt, blob, canvasOf, ctxOf, curve, land, mix, poly, rgba, rng } from "@/components/home/rail/paint";
import { CAR, train } from "@/components/home/rail/scenes";
import { ROCK } from "./rock";

type P = (b: Brush, w: number, h: number, base: string) => void;
const ring = (x: number, y: number, rx: number, ry: number, a: number, n = 10, k = 0, r = Math.random) =>
  blob(Array.from({ length: n }, (_, i): Pt => {
    const t = (i / n) * 6.283;
    const s = 1 - k * r();
    const X = Math.cos(t) * rx * s;
    const Y = Math.sin(t) * ry * s;
    return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)];
  }));

// 一顆一顆鑲在一起的晶體
function mosaic(b: Brush, w: number, h: number, G: number, col: (r: () => number) => string, dark: string) {
  const at = (i: number, j: number): Pt => {
    const r = rng(i * 7919 + j * 104729 + 5);
    return [(i + 0.1 + r() * 0.8) * G, (j + 0.1 + r() * 0.8) * G];
  };
  for (let j = -1; j <= h / G + 1; j++)
    for (let i = Math.floor((w * 0.25) / G); i <= w / G + 1; i++) {
      const o = at(i, j);
      let c: Pt[] = [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([x, y]): Pt => [o[0] + x * G, o[1] + y * G]);
      for (let v = -2; v <= 2; v++)
        for (let u = -2; u <= 2; u++) {
          if (!u && !v) continue;
          const q = at(i + u, j + v);
          const nx = q[0] - o[0], ny = q[1] - o[1];
          const m = (q[0] ** 2 + q[1] ** 2 - o[0] ** 2 - o[1] ** 2) / 2;
          const next: Pt[] = [];
          c.forEach((a, k) => {
            const z = c[(k + 1) % c.length];
            const da = a[0] * nx + a[1] * ny - m, dz = z[0] * nx + z[1] * ny - m;
            if (da <= 0) next.push(a);
            if (da < 0 !== dz < 0) next.push([a[0] + ((z[0] - a[0]) * da) / (da - dz), a[1] + ((z[1] - a[1]) * da) / (da - dz)]);
          });
          c = next;
        }
      if (c.length < 3) continue;
      const p = poly(c.map(([x, y]): Pt => [o[0] + (x - o[0]) * 0.95, o[1] + (y - o[1]) * 0.95]));
      const r = rng(i * 31 + j * 1777);
      b.fill(p, col(r));
      const a = r() * 6.28;
      b.shades([p], b.grad([o[0] - Math.cos(a) * G * 0.6, o[1] - Math.sin(a) * G * 0.6], [o[0] + Math.cos(a) * G * 0.6, o[1] + Math.sin(a) * G * 0.6], [[0.35, rgba(dark, 0)], [1, rgba(dark, 0.7)]]), [o[0] - G * 1.5, o[1] - G * 1.5, o[0] + G * 1.5, o[1] + G * 1.5]);
    }
}
// 一條一條的層
function beds(b: Brush, w: number, h: number, cols: string[], t: number[], y: (x: number) => number, dark: string, from = -h) {
  let v = from;
  for (let k = 0; v < h * 2; k++) {
    const th = t[k % t.length];
    const pts: Pt[] = [];
    for (let x = -20; x <= w + 40; x += 24) pts.push([x, v + y(x)]);
    b.fill(land(pts, h * 3), cols[k % cols.length]);
    const lo = pts.map(([x, z]): Pt => [x, z + th]);
    const q = new Path2D();
    curve(q, pts.map(([x, z]): Pt => [x, z + th * 0.5]));
    curve(q, lo.reverse(), false);
    q.closePath();
    b.shade(q, rgba(dark, 0.4));
    v += th;
  }
}

const PAINT: Record<string, P> = {
  // 褶皺被斷層切過
  "structural-geology": (b, w, h) => {
    const f = w * 0.76;
    const cut = (l: boolean) => poly(l ? [[-9, -9], [f + 26, -9], [f - 26, h + 9], [-9, h + 9]] : [[f + 26, -9], [w + 9, -9], [w + 9, h + 9], [f - 26, h + 9]]);
    const c = ["#d6bd92", "#b08b63", "#8f9a8c", "#cfae80", "#6f8685"];
    [true, false].forEach((l) => {
      b.c.save();
      b.c.clip(cut(l));
      beds(b, w, h, c, [17, 11, 22, 14], (x) => 17 * Math.sin(x / 74) + (l ? 0 : 19), "#30363d");
      b.c.restore();
    });
    const p = new Path2D();
    p.moveTo(f + 26, -9);
    p.lineTo(f - 26, h + 9);
    b.line(p, "#2b3a40", 3);
  },
  // 剪切帶：硬的層被拉斷成一節一節（石香腸）
  "structural-geology-ntnu": (b, w, h) => {
    beds(b, w, h, ["#7f8f8a", "#71827f", "#8b9992"], [9, 13, 7], (x) => 5 * Math.sin(x / 90), "#26363a");
    const r = rng(8);
    [0.3, 0.68].forEach((v, k) => {
      for (let x = w * 0.42 + k * 40; x < w + 40; x += 74 + r() * 34) {
        const p = ring(x, h * v + 5 * Math.sin(x / 90), 30 + r() * 9, 8 + r() * 3, -0.16, 12);
        b.fill(p, "#e4dcc8");
        b.shade(p, b.grad([0, h * v - 8], [0, h * v + 12], [[0.3, rgba("#5a5247", 0)], [1, rgba("#5a5247", 0.85)]]));
      }
    });
  },
  // 鋯石：一圈一圈的生長環帶
  geochemistry: (b, w, h, base) => {
    const r = rng(21);
    for (let x = w * 0.44; x < w + 30; x += 66 + r() * 42) {
      const y = h * (0.28 + r() * 0.48), a = -0.7 + r() * 1.3, L = 25 + r() * 13;
      for (let k = 0; k < 5; k++) {
        const s = 1 - k * 0.19, X = L * s, Y = L * 0.42 * s;
        const pts: Pt[] = [[-X, 0], [-X * 0.62, -Y], [X * 0.62, -Y], [X, 0], [X * 0.62, Y], [-X * 0.62, Y]];
        const p = poly(pts.map(([u, v]): Pt => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]));
        b.fill(p, k % 2 ? mix(base, "#e8d9b8", 0.38) : mix(base, "#f0e3c4", 0.82));
        if (!k) b.shade(p, b.grad([x, y - L], [x, y + L], [[0.4, rgba("#1d3a42", 0)], [1, rgba("#1d3a42", 0.7)]]));
      }
    }
  },
  // 花崗岩：石英、長石、黑雲母
  "earth-materials": (b, w, h) => mosaic(b, w, h, 25, (r) => { const v = r(); return v < 0.36 ? "#d9b7a2" : v < 0.62 ? "#e6dccb" : v < 0.86 ? "#b3aca4" : "#4b4a50"; }, "#4c3f3c"),
  // 晶洞裡的石英
  mineralogy: (b, w, h, base) => {
    const r = rng(4);
    for (let x = w * 0.4; x < w + 20; x += 15 + r() * 15) {
      const H = h * (0.28 + r() * 0.55), W = 7 + r() * 8, l = (r() - 0.5) * 24;
      const T: Pt = [x + l, h - H];
      const c = mix("#8f9cc4", "#cdbfd8", r());
      b.fill(poly([[x - W, h + 9], [x - W + l * 0.8, h - H + W * 1.3], T, [x + W + l * 0.8, h - H + W * 1.3], [x + W, h + 9]]), mix(base, c, 0.85));
      b.fill(poly([[x + W * 0.2, h + 9], [x + W * 0.2 + l * 0.8, h - H + W * 1.6], T, [x + W + l * 0.8, h - H + W * 1.3], [x + W, h + 9]]), mix(base, c, 0.45));
    }
    const g = poly([[0, h * 0.45], [w, h * 0.45], [w, h + 9], [0, h + 9]]);
    b.shade(g, b.grad([0, h * 0.45], [0, h], [[0, rgba("#1d2440", 0)], [1, rgba("#1d2440", 0.85)]]));
  },
  // 反射震測：一道一道的波
  geophysics: (b, w, h) => {
    for (let x = w * 0.4; x < w + 12; x += 11) {
      const l = new Path2D(), f = new Path2D();
      l.moveTo(x, -9);
      f.moveTo(x, -9);
      for (let y = -9; y <= h + 9; y += 1.5) {
        const d = y - 16 * Math.sin(x / 130) - 6 * Math.sin(x / 41);
        const s = Math.sin(d / 3.1) * (0.25 + 0.75 * Math.exp(-(((d - h * 0.34) / 9) ** 2)) + 0.65 * Math.exp(-(((d - h * 0.74) / 7) ** 2))) * 8;
        l.lineTo(x + s, y);
        f.lineTo(x + Math.max(0, s), y);
      }
      f.lineTo(x, h + 9);
      b.fill(f, "#7a5a3c");
      b.line(l, rgba("#7a5a3c", 0.7), 0.8);
    }
  },
  // 地函的橄欖岩薄片
  "earth-interior": (b, w, h) => mosaic(b, w, h, 34, (r) => mix(["#2f7f9d", "#c95f86", "#e0b04a", "#4d9a76", "#7a5fae", "#d8854a", "#93a94f", "#38588f"][Math.floor(r() * 8)], "#1d1833", 0.3), "#0e0a1e"),
  // 礫岩
  "general-geology": (b, w, h) => {
    const r = rng(13);
    for (let i = 0; i < w / 9; i++) {
      const x = w * 0.38 + r() * w * 0.65, y = r() * h, s = 5 + r() * r() * 17;
      const p = ring(x, y, s * 1.35, s, r() - 0.5, 9, 0.22, r);
      b.fill(p, ["#d9c7a4", "#a98a68", "#7d8a84", "#c39a6f", "#b9b3a4"][Math.floor(r() * 5)]);
      b.shades([p], b.grad([x, y - s], [x + s * 0.4, y + s], [[0.35, rgba("#3d2c22", 0)], [1, rgba("#3d2c22", 0.85)]]), [x - s * 2, y - s * 2, x + s * 2, y + s * 2]);
    }
  },
  // 隕石裡的球粒
  astronomy: (b, w, h) => {
    const r = rng(31);
    for (let i = 0; i < w / 15; i++) {
      const x = w * 0.4 + r() * w * 0.62, y = r() * h, s = 4 + r() * r() * 15;
      const p = ring(x, y, s, s, 0, 12, 0.05, r);
      b.fill(p, mix(["#8d93a8", "#c2a888", "#6f7690", "#a9b0bd"][Math.floor(r() * 4)], "#232a45", 0.2));
      const l = new Path2D(), a = r() * 3;
      for (let k = -2; k <= 2; k++) {
        const d = (k * s) / 3, L = Math.sqrt(Math.max(0, s * s * 0.7 - d * d));
        l.moveTo(x - Math.sin(a) * d - Math.cos(a) * L, y + Math.cos(a) * d - Math.sin(a) * L);
        l.lineTo(x - Math.sin(a) * d + Math.cos(a) * L, y + Math.cos(a) * d + Math.sin(a) * L);
      }
      b.line(l, rgba("#232a45", 0.45), 1.2);
      b.shades([p], b.rad([x - s * 0.3, y - s * 0.4], s * 1.7, [[0.3, rgba("#0d1228", 0)], [1, rgba("#0d1228", 0.9)]]), [x - s * 2, y - s * 2, x + s * 2, y + s * 2]);
    }
  },
  // 冰芯：一年一層，夾著冰期的塵
  "earth-science": (b, w, h) => beds(b, w, h, ["#b9d0d6", "#a4c0c9", "#c9dade", "#93a9ad", "#b3cbd2"], [8, 5, 11, 4, 9, 6], (x) => 2.5 * Math.sin(x / 120), "#5a7f8d"),
};

export function edge(id: string, w: number): Pt[] {
  const s = [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const pts: Pt[] = [];
  for (let x = -40; x <= w + 40; x += 40) pts.push([x, 9 + 4 * Math.sin(x / 150 + s) + 3 * Math.sin(x / 57 + s * 2)]);
  return pts;
}

// 畫一層，回傳整張圖；上緣是彎的，疊在上一層的下緣
export function paintBed(id: string, w: number, h: number, q: number) {
  const base = ROCK[id]?.c ?? "#8b8f86";
  const c = canvasOf(Math.ceil(w * q), Math.ceil(h * q));
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  g.save();
  g.clip(land(edge(id, w), h + 20));
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  PAINT[id]?.(b, w, h, base);
  // 左邊蓋回素色給字用，右邊也蒙一層淡的
  g.fillStyle = b.grad([w * 0.2, 0], [w * 0.8, 0], [[0, base], [0.38, base], [0.75, rgba(base, 0.4)], [1, rgba(base, 0.18)]]);
  g.fillRect(0, 0, w, h);
  b.shade(poly([[0, h * 0.55], [w, h * 0.55], [w, h], [0, h]]), b.grad([0, h * 0.55], [0, h], [[0, rgba("#20262e", 0)], [1, rgba("#20262e", 0.38)]]));
  b.film();
  g.restore();
  return c;
}

// 停在最上面的火車（跟首頁同一列）
export function paintTrain(c: HTMLCanvasElement, q: number) {
  const w = c.clientWidth, h = c.clientHeight;
  if (!w) return;
  c.width = w * q;
  c.height = h * q;
  const g = ctxOf(c);
  const k = h / 172;
  const b = new Brush(g, c.width, c.height, q * k, canvasOf(1, 1));
  for (let i = 0; i * (CAR + 6) < w / k + CAR; i++) {
    g.setTransform(q * k, 0, 0, q * k, (w - (228 + i * (CAR + 6)) * k) * q, (h - 2) * q);
    train(i ? "car" : "head", false)(b, { x: 0, y: 0, w: 0, h: 0 });
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
