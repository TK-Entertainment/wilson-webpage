// 銀河鐵道的世界：四門課是銀河的四條旋臂，每條旋臂是一條發光的河，鐵道沿著河岸走。
// 一篇筆記是一站；一站的名詞是立在河對岸天空的三角標，排法照 1677 年〈天文分野之圖〉上那一頁的星位。
// 跨科連線＝轉乘。這個檔只算位置和粒子，不碰畫面。

export type Term = { i: number; name: string; desc: string; x: number; y: number; r: number };
export type Chapter = { page: string; code: string; title: string; url: string; terms: Term[]; edges: number[][] };
export type Subject = { id: string; name: string; chapters: Chapter[] };
export type LinkT = { a: string; b: string; kind: "same" | "concept"; why?: string };
export type RailData = { generated: string; subjects: Subject[]; links: LinkT[]; chart?: { title: string; author: string; year: number; credit: string; source: string } };

export type V3 = [number, number, number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const UP: V3 = [0, 1, 0];

// 路線：顏色取自小說裡坎帕內拉那張圓形地圖上的「青、橙、綠」，再加一個桔梗紫
export const LINE_DEF = [
  { id: "geochemistry", name: "地化線", letter: "G", rgb: [1.0, 0.66, 0.4] as V3, css: "#f4a96a" },
  { id: "structural-geology", name: "構造線", letter: "S", rgb: [0.52, 0.72, 1.0] as V3, css: "#8ab8ff" },
  { id: "mineralogy", name: "礦物線", letter: "M", rgb: [0.5, 0.92, 0.7] as V3, css: "#8de6b8" },
  { id: "earth-materials", name: "地物線", letter: "E", rgb: [0.76, 0.64, 1.0] as V3, css: "#c2abff" },
];

const R0 = 70; // 旋臂從離中心多遠開始
const B = 0.55; // 對數螺線的 tan(螺旋角)
const DSDR = Math.sqrt(1 + 1 / (B * B)); // 沿螺線走 ds 對應的 dr
export const S_FIRST = 170; // 銀河車站到第一站
export const GAP = 165; // 站距
const TAIL = 200;
export const RIVER = 34; // 河心離鐵道多遠（在右手邊）
const C_DIST = 128; // 星座離鐵道多遠
const C_UP = 46;

export type Track = { pts: V3[]; cum: number[]; total: number };
export type Station = {
  key: string; // 課/頁
  line: number;
  idx: number;
  code: string; // G1、S12…
  title: string;
  chCode: string; // L3、Ch12…
  url: string;
  s: number; // 在路線上的位置（弧長）
  pos: V3;
  tan: V3;
  side: V3; // 指向河的那一側
  terms: TermStar[];
  edges: number[][];
  cpos: V3; // 星座中心
  cN: V3; // 星座面朝外的法向量（背對鐵道）
  ext: number; // 星座大小
};
export type TermStar = { id: string; k: number; st: Station; t: Term; pos: V3; label: string; short: string };
export type Line = (typeof LINE_DEF)[number] & { k: number; subject: Subject; track: Track; stations: Station[] };
export type Hop = { id: string; kind: "same" | "concept"; why?: string };
export type Rail = {
  lines: Line[];
  stations: Station[];
  byKey: Map<string, Station>;
  terms: TermStar[];
  byId: Map<string, TermStar>;
  hops: Map<string, Hop[]>; // 名詞 → 跨科的另一端
  radius: number;
};

export function trackAt(tr: Track, s: number): { p: V3; t: V3 } {
  const { pts, cum, total } = tr;
  if (s <= 0) {
    const t = norm(sub(pts[1], pts[0]));
    return { p: add(pts[0], mul(t, s)), t };
  }
  if (s >= total) {
    const n = pts.length;
    const t = norm(sub(pts[n - 1], pts[n - 2]));
    return { p: add(pts[n - 1], mul(t, s - total)), t };
  }
  let lo = 0,
    hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m;
    else hi = m;
  }
  const f = (s - cum[lo]) / (cum[hi] - cum[lo] || 1);
  return { p: lerp3(pts[lo], pts[hi], f), t: norm(sub(pts[hi], pts[lo])) };
}
export const sideOf = (t: V3) => norm(cross(t, UP));

const shortName = (n: string) => n.split(/[（(]/)[0].trim();

export function buildRail(data: RailData): Rail {
  const lines: Line[] = [];
  const stations: Station[] = [];
  const terms: TermStar[] = [];
  let radius = 0;
  LINE_DEF.forEach((def, k) => {
    const subject = data.subjects.find((s) => s.id === def.id)!;
    const n = subject.chapters.length;
    const L = S_FIRST + (n - 1) * GAP + TAIL;
    const rEnd = R0 + L / DSDR;
    radius = Math.max(radius, rEnd);
    const phi0 = (k * Math.PI) / 2 + 0.4;
    const M = Math.ceil(L / 3);
    const pts: V3[] = [];
    for (let j = 0; j <= M; j++) {
      const r = R0 + ((rEnd - R0) * j) / M;
      const th = phi0 + Math.log(r / R0) / B;
      pts.push([r * Math.cos(th), 7 * Math.sin(r / 95 + k * 1.7), r * Math.sin(th)]);
    }
    const cum = [0];
    for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + len(sub(pts[j], pts[j - 1])));
    const track: Track = { pts, cum, total: cum[cum.length - 1] };
    const line: Line = { ...def, k, subject, track, stations: [] };
    subject.chapters.forEach((ch, idx) => {
      const s = S_FIRST + idx * GAP;
      const { p, t } = trackAt(track, s);
      const side = sideOf(t);
      // 星座的面：朝向鐵道，稍微往後仰
      const cN = norm(add(mul(side, 0.94), mul(UP, 0.34)));
      const V = norm(cross(cN, cross(UP, cN))); // 星座面上的「上」
      const U = norm(cross(cN, V)); // 從鐵道看過去的「右」
      const xs = ch.terms.map((q) => q.x),
        ys = ch.terms.map((q) => q.y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2,
        cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const ext0 = Math.max(40, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      const sc = Math.min(0.85, 118 / ext0);
      const cpos = add(add(p, mul(side, C_DIST)), mul(UP, C_UP));
      const st: Station = {
        key: `${subject.id}/${ch.page}`,
        line: k,
        idx,
        code: `${def.letter}${String(idx + 1).padStart(2, "0")}`, // 站號照日本的駅ナンバリング：路線字母＋兩位數
        title: ch.title,
        chCode: ch.code,
        url: ch.url,
        s,
        pos: p,
        tan: t,
        side,
        terms: [],
        edges: ch.edges ?? [],
        cpos,
        cN,
        ext: ext0 * sc,
      };
      ch.terms.forEach((q) => {
        const pos = add(add(cpos, mul(U, (q.x - cx) * sc)), mul(V, -(q.y - cy) * sc));
        const ts: TermStar = { id: `${st.key}#${q.i}`, k: terms.length, st, t: q, pos, label: q.name, short: shortName(q.name) };
        st.terms.push(ts);
        terms.push(ts);
      });
      line.stations.push(st);
      stations.push(st);
    });
    lines.push(line);
  });
  const byKey = new Map(stations.map((s) => [s.key, s]));
  const byId = new Map(terms.map((t) => [t.id, t]));
  const hops = new Map<string, Hop[]>();
  for (const l of data.links) {
    if (!byId.has(l.a) || !byId.has(l.b)) continue;
    for (const [x, y] of [
      [l.a, l.b],
      [l.b, l.a],
    ]) {
      const arr = hops.get(x) ?? [];
      arr.push({ id: y, kind: l.kind, why: l.why });
      hops.set(x, arr);
    }
  }
  return { lines, stations, byKey, terms, byId, hops, radius };
}

// ---------- 粒子 ----------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 每個點 9 個數：位置 3、顏色 3、大小、相位、河流座標（不是河就是 -1）
export const STRIDE = 9;
export type Cloud = { data: Float32Array; n: number };
// 河面：沿著河心的一條帶子，每個頂點 6 個數：位置 3、橫向（-1–1）、沿河座標、淡出
export const RSTRIDE = 6;
export type Particles = { world: Cloud; sky: Cloud; streak: Cloud; river: Cloud };

class Buf {
  a: number[] = [];
  push(p: V3, c: V3, size: number, ph: number, flow = -1) {
    this.a.push(p[0], p[1], p[2], c[0], c[1], c[2], size, ph, flow);
  }
  done(): Cloud {
    return { data: new Float32Array(this.a), n: this.a.length / STRIDE };
  }
}

export function buildParticles(rail: Rail, q: number): Particles {
  const R = rng(1677);
  const g = () => {
    const u = R() || 1e-6;
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R());
  };
  const W = new Buf();
  const SK = new Buf();
  const ST = new Buf();
  for (const line of rail.lines) {
    const L = line.track.total;
    // 河：透明的水、水晶的沙，偶爾有黃玉和會從稜角發出青白光的鋼玉
    const nRiver = Math.round(L * 4.2 * q);
    for (let j = 0; j < nRiver; j++) {
      const u = -60 + R() * (L + 120);
      const { p, t } = trackAt(line.track, u);
      const side = sideOf(t);
      const wid = 15 + Math.max(0, u) * 0.006;
      const off = RIVER + g() * wid;
      const pos = add(add(add(p, mul(side, off)), mul(t, g() * 3)), [0, -3.5 + g() * 1.4, 0]);
      const r = R();
      let c: V3, size: number;
      if (r < 0.03) {
        c = [1.3, 1.3, 1.35]; // 水晶
        size = 0.55 + R() * 0.4;
      } else if (r < 0.05) {
        c = [1.25, 0.86, 0.42]; // 黃玉
        size = 0.5 + R() * 0.35;
      } else if (r < 0.07) {
        c = [0.62, 0.8, 1.4]; // 鋼玉
        size = 0.7 + R() * 0.5;
      } else {
        const v = 0.35 + R() * 0.55;
        c = [0.62 * v, 0.76 * v, 1.0 * v];
        size = 0.2 + R() ** 3 * 0.5;
      }
      const edge = Math.min(1, Math.abs(off - RIVER) / (wid * 2.2));
      c = mul(c, 1 - edge * 0.6);
      // 河頭和河尾淡出
      const fade = Math.min(1, (u + 60) / 120, (L + 60 - u) / 160);
      c = mul(c, Math.max(0, fade));
      W.push(pos, c, size, R(), u);
      if (j % 3 === 0) ST.push(pos, mul(c, 0.8), 0, 0, 0);
    }
    // 旋臂的光暈：從遠處（路線圖）看得出四條手臂
    const nArm = Math.round(L * 1.1 * q);
    for (let j = 0; j < nArm; j++) {
      const u = R() * (L + 80);
      const { p, t } = trackAt(line.track, u);
      const side = sideOf(t);
      const pos = add(add(p, mul(side, RIVER + g() * 95)), [g() * 8, g() * 14, g() * 8]);
      const tint = lerp3([0.55, 0.62, 0.9], line.rgb, 0.18);
      const fade = Math.min(1, (L + 80 - u) / 260);
      W.push(pos, mul(tint, (0.1 + R() * 0.12) * fade), 2.2 + R() * 3.5, R());
    }
    // 每一站：進站前的綠色號誌、硫磺色的轉轍器燈、月台上一排整齊的電燈
    for (const st of line.stations) {
      const at = (d: number) => trackAt(line.track, st.s + d);
      {
        const { p, t } = at(-58);
        W.push(add(add(p, mul(sideOf(t), -4)), [0, 7, 0]), [0.35, 1.5, 0.6], 1.3, R());
      }
      {
        const { p, t } = at(-32);
        W.push(add(add(p, mul(sideOf(t), 3)), [0, 1.2, 0]), [1.2, 1.05, 0.4], 0.9, R());
      }
      for (let d = -18; d <= 18; d += 4.5) {
        const { p, t } = at(d);
        W.push(add(add(p, mul(sideOf(t), -6)), [0, 4.5, 0]), [1.3, 0.95, 0.55], 0.5, R());
      }
    }
  }
  // 銀河中心：銀河車站，一團暖色的光
  for (let j = 0; j < Math.round(5200 * q); j++) {
    const r = Math.abs(g()) * 58;
    const a = R() * Math.PI * 2;
    const pos: V3 = [r * Math.cos(a) + g() * 6, g() * 20 * Math.exp(-r / 120), r * Math.sin(a) + g() * 6];
    const v = 0.35 + R() * 0.6;
    W.push(pos, [1.0 * v, 0.84 * v, 0.6 * v], 0.4 + R() ** 2 * 1.6, R());
  }
  // 中心的光霧
  for (let j = 0; j < 14; j++) {
    const r = Math.abs(g()) * 18;
    const a = R() * Math.PI * 2;
    W.push([r * Math.cos(a), g() * 4, r * Math.sin(a)], [0.07, 0.055, 0.035], 90 + R() * 90, R());
  }
  // 旋臂之間的野原：稀疏的星
  for (let j = 0; j < Math.round(4200 * q); j++) {
    const r = rail.radius * 1.15 * Math.sqrt(R());
    const a = R() * Math.PI * 2;
    const pos: V3 = [r * Math.cos(a), g() * 45, r * Math.sin(a)];
    const v = 0.25 + R() * 0.5;
    W.push(pos, [0.8 * v, 0.85 * v, 1.0 * v], 0.4 + R() ** 3 * 1.2, R());
    if (j % 2 === 0) ST.push(pos, [0.5 * v, 0.55 * v, 0.7 * v], 0, 0, 0);
  }
  // 很遠的天球
  for (let j = 0; j < Math.round(3200 * q); j++) {
    const z = R() * 2 - 1,
      a = R() * Math.PI * 2,
      s = Math.sqrt(1 - z * z);
    const pos: V3 = [7000 * s * Math.cos(a), 7000 * z, 7000 * s * Math.sin(a)];
    const r = R();
    const c: V3 = r < 0.08 ? [1, 0.75, 0.5] : r < 0.18 ? [0.65, 0.78, 1] : [0.9, 0.92, 1];
    const v = 0.3 + R() ** 2 * 0.8;
    SK.push(pos, mul(c, v), 9 + R() ** 4 * 26, R());
  }
  // 河面
  const rv: number[] = [];
  for (const line of rail.lines) {
    const L = line.track.total;
    const step = 6;
    const at = (u: number) => {
      const { p, t } = trackAt(line.track, u);
      const side = sideOf(t);
      const c = add(add(p, mul(side, RIVER)), [0, -3.6, 0]);
      const w = 44 + Math.max(0, u) * 0.012;
      const f = Math.max(0, Math.min(1, (u + 60) / 140, (L + 100 - u) / 220));
      return { l: add(c, mul(side, -w)), r: add(c, mul(side, w)), f };
    };
    for (let u = -60; u < L + 100; u += step) {
      const A = at(u),
        Bq = at(u + step);
      const v = (P: V3, x: number, uu: number, f: number) => rv.push(P[0], P[1], P[2], x, uu, f);
      v(A.l, -1, u, A.f);
      v(A.r, 1, u, A.f);
      v(Bq.l, -1, u + step, Bq.f);
      v(A.r, 1, u, A.f);
      v(Bq.r, 1, u + step, Bq.f);
      v(Bq.l, -1, u + step, Bq.f);
    }
  }
  return { world: W.done(), sky: SK.done(), streak: ST.done(), river: { data: new Float32Array(rv), n: rv.length / RSTRIDE } };
}
