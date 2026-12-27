// 生活足跡的畫：海、縣市、山、環島鐵路。底圖烘一次，之後每格只搬圖和畫線。
import { Brush, type Pt, canvasOf, ctxOf, poly, rgba, rng } from "@/components/home/rail/paint";

type Proj = { lng0: number; lat1: number; k: number; ox?: number; oy?: number };
export type MapData = {
  proj: Proj & { C: number };
  insets: Record<string, Proj & { box: number[]; label: string }>;
  counties: { name: string; en: string; d: string; inset?: boolean }[];
};
export type Cat = "trip" | "life" | "work" | "wild";
export type Pin = { id: string; name: string; cat: Cat; county: string; lng: number; lat: number };

export const CAT: Record<Cat, { zh: string; c: string }> = {
  trip: { zh: "旅行", c: "#e8923f" },
  life: { zh: "生活", c: "#c9473a" },
  work: { zh: "出差", c: "#3a4c8c" },
  wild: { zh: "野外", c: "#2f8a78" },
};

export function project(m: MapData, county: string, lng: number, lat: number): Pt {
  const p: Proj = m.insets[county] ?? m.proj;
  return [(lng - p.lng0) * m.proj.C * p.k + (p.ox ?? 0), (p.lat1 - lat) * p.k + (p.oy ?? 0)];
}

/* ── 環島鐵路：照車站的經緯度連起來 ── */
const STATIONS: [number, number][] = [
  [121.517, 25.048], [121.463, 25.014], [121.314, 24.989], [121.225, 24.954], [120.972, 24.802], [120.881, 24.687], [120.822, 24.57], [120.76, 24.32], [120.687, 24.137], [120.538, 24.082],
  [120.57, 23.959], [120.541, 23.712], [120.441, 23.479], [120.323, 23.307], [120.213, 22.997], [120.302, 22.72], [120.486, 22.669], [120.536, 22.55], [120.594, 22.368], [120.74, 22.31],
  [120.898, 22.365], [121.005, 22.619], [121.123, 22.793], [121.164, 23.046], [121.312, 23.332], [121.421, 23.666], [121.601, 23.993], [121.641, 24.128], [121.753, 24.298], [121.801, 24.463],
  [121.857, 24.595], [121.775, 24.678], [121.758, 24.755], [121.823, 24.859], [121.889, 24.938], [121.93, 25.012], [121.867, 25.038], [121.806, 25.109], [121.714, 25.093], [121.607, 25.053],
];
export type Loop = { pts: Pt[]; at: number[]; len: number; path: Path2D };
export function loopOf(m: MapData): Loop {
  const s = STATIONS.map(([x, y]) => project(m, "", x, y));
  const n = s.length;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [s[(i - 1 + n) % n], s[i], s[(i + 1) % n], s[(i + 2) % n]];
    for (let k = 0; k < 12; k++) {
      const t = k / 12;
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      pts.push([f(0), f(1)]);
    }
  }
  const at = [0];
  for (let i = 1; i <= pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i % pts.length][0] - pts[i - 1][0], pts[i % pts.length][1] - pts[i - 1][1]));
  return { pts, at, len: at[pts.length], path: poly(pts) };
}
export function pointAt(l: Loop, s: number): [number, number, number] {
  const u = ((s % l.len) + l.len) % l.len;
  let [a, b] = [0, l.pts.length];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (l.at[m] <= u) a = m;
    else b = m;
  }
  const p = l.pts[a];
  const q = l.pts[(a + 1) % l.pts.length];
  const t = (u - l.at[a]) / (l.at[a + 1] - l.at[a] || 1);
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[1] - p[1], q[0] - p[0])];
}
export function nearest(l: Loop, [x, y]: Pt) {
  let best = 0;
  let d = Infinity;
  l.pts.forEach((p, i) => {
    const e = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (e < d) [d, best] = [e, i];
  });
  return l.at[best];
}

/* ── 底圖 ── */
const DAY = { sea: "#8fb9bf", foam: "#d8e6de", land: "#a9bd9c", been: "#efdfb4", line: "#6f8a74", hill: "#5f9184", dark: "#2c5a58", rail: "#26356a", tie: "#fbf5e6", ink: "#1b2650", halo: "#fbf5e6" };
const NIGHT = { sea: "#1d2c56", foam: "#40598c", land: "#3d5570", been: "#c9b586", line: "#22335a", hill: "#35566b", dark: "#14284a", rail: "#0f1736", tie: "#e9dfc6", ink: "#fbf5e6", halo: "#131d40" };
export const palette = (night: boolean) => (night ? NIGHT : DAY);
// 烘的範圍（地圖單位）和解析度
export const AREA = { x: -280, y: -300, w: 1160, h: 1400, q: 2 };

const RIDGE: [number, number][] = [[121.62, 24.62], [121.42, 24.42], [121.3, 24.18], [121.27, 23.9], [121.12, 23.62], [120.98, 23.36], [120.92, 23.1], [120.82, 22.84], [120.78, 22.6], [120.78, 22.38]];

// 海：一塊可以無限接下去的圖，地圖和照片底下是同一片
const SEA = 640;
export function sea(night: boolean) {
  const C = palette(night);
  const { q } = AREA;
  const cv = canvasOf(SEA * q, SEA * q);
  const g = ctxOf(cv);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, cv.width, cv.height, q * 0.55, canvasOf(1, 1));
  b.fill(poly([[0, 0], [SEA, 0], [SEA, SEA], [0, SEA]]), C.sea);
  const r = rng(12);
  for (let i = 0; i < 48; i++) {
    const L = 8 + r() * 20;
    b.line(new Path2D(`M${4 + r() * (SEA - L - 8)} ${4 + r() * (SEA - 8)}h${L}`), rgba(C.foam, 0.4), 1.3);
  }
  b.film(0.8);
  const p = g.createPattern(cv, "repeat")!;
  p.setTransform(new DOMMatrix().scale(1 / q));
  return p;
}

export function bake(m: MapData, been: Set<string>, night: boolean) {
  const C = palette(night);
  const { x, y, w, h, q } = AREA;
  const cv = canvasOf(Math.round(w * q), Math.round(h * q));
  const g = ctxOf(cv);
  g.setTransform(q, 0, 0, q, -x * q, -y * q);
  const b = new Brush(g, cv.width, cv.height, q * 0.55, canvasOf(1, 1));
  const land = m.counties.map((c) => ({ ...c, p: new Path2D(c.d) }));
  const island = new Path2D();
  land.forEach((c) => island.addPath(c.p));
  // 近岸淺淺的一圈
  g.lineJoin = "round";
  for (const [r, a] of [[34, 0.16], [22, 0.2], [10, 0.34]] as const) b.line(island, rgba(C.foam, a), r);
  // 影子往右下
  g.save();
  g.translate(5, 7);
  b.shade(island, rgba(C.dark, 0.6));
  g.restore();
  const r = rng(12);
  for (const c of land) {
    b.fill(c.p, been.has(c.name) ? C.been : C.land);
    b.shade(c.p, b.grad([120, 200], [470, 640], [[0, rgba("#ffffff", night ? 0.08 : 0.3)], [0.5, rgba("#ffffff", 0)]]));
  }
  // 中央山脈：一座一座，北邊先畫
  g.save();
  g.clip(island);
  const hills: [number, number, number][] = [];
  RIDGE.forEach(([lng, lat], i) => {
    const next = RIDGE[i + 1];
    for (let k = 0; k < (next ? 3 : 2); k++) {
      const t = next ? k / 3 : k / 6;
      const [X, Y] = project(m, "", lng + ((next?.[0] ?? lng) - lng) * t + (r() - 0.5) * 0.24, lat + ((next?.[1] ?? lat - 0.15) - lat) * t);
      hills.push([X, Y, 17 + r() * 15]);
    }
  });
  for (let i = 0; i < 7; i++) hills.push([...project(m, "", 121.47 - i * 0.034, 23.72 - i * 0.1), 7 + r() * 3] as [number, number, number]);
  for (let i = 0; i < 4; i++) hills.push([...project(m, "", 121.5 + i * 0.035, 25.17 + (i % 2) * 0.025), 7 + r() * 3] as [number, number, number]);
  hills.sort((a, z) => a[1] - z[1]);
  for (const [X, Y, s] of hills) {
    const p = new Path2D(`M${X - s * 1.25} ${Y}Q${X - s * 0.55} ${Y - s * 0.35} ${X - s * 0.12} ${Y - s * 1.12}Q${X} ${Y - s * 1.3} ${X + s * 0.16} ${Y - s * 1.08}Q${X + s * 0.6} ${Y - s * 0.4} ${X + s * 1.3} ${Y}Q${X} ${Y + s * 0.22} ${X - s * 1.25} ${Y}Z`);
    b.fill(p, C.hill);
    b.shade(p, b.grad([X - s, Y - s], [X + s * 0.4, Y], [[0, rgba("#ffffff", night ? 0.25 : 0.55)], [0.55, rgba("#ffffff", 0)]]));
    b.shade(poly([[X, Y - s * 1.25], [X + s * 0.2, Y - s * 0.7], [X - s * 0.06, Y - s * 0.35], [X + s * 0.25, Y + s * 0.2], [X + s * 1.4, Y + s * 0.2], [X + s * 0.3, Y - s * 1.2]]), rgba(C.dark, 0.8), p);
  }
  g.restore();
  for (const c of land) b.line(c.p, rgba(C.line, 0.75), 0.9);
  b.film(0.8);
  return cv;
}
