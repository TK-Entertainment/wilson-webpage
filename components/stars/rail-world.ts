// 銀河鐵道的世界：黃昏的雲海上有一座銀河車站，四門課是四條從車站出發、一路往上爬進銀河的路線。
// 從正上方看，四條線是銀河的四條旋臂；從車上看，越後面的站越高、天色越暗，最後整條銀河拱在頭上。
// 一篇筆記是一站；一站的名詞是立在天空的三角標，排法照 1677 年〈天文分野之圖〉上那一頁的星位。
// 跨科連線＝轉乘。這個檔只算位置，不碰畫面。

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

// 太陽：在雲海的地平線上（仰角 3°），整個世界的光都從這裡來
const SUN_EL = (3 * Math.PI) / 180;
export const SUN: V3 = norm([-0.34 * Math.cos(SUN_EL), Math.sin(SUN_EL), -0.94 * Math.cos(SUN_EL)]);
export const HUB_Y = 190; // 銀河車站的高度（雲頂大約在 0–130）
export const HUB: V3 = [0, HUB_Y, 0];
const CLIMB = 0.33; // 每走 1 單位爬升多少
// 高度 → 天色：0＝黃昏，1＝夜（銀河整條出來）
export const nightAt = (y: number) => {
  const x = Math.min(1, Math.max(0, (y - 300) / 620));
  return x * x * (3 - 2 * x);
};

const R0 = 70; // 旋臂從離中心多遠開始
const B = 0.55; // 對數螺線的 tan(螺旋角)
const DSDR = Math.sqrt(1 + 1 / (B * B)); // 沿螺線走 ds 對應的 dr
export const S_FIRST = 170; // 銀河車站到第一站
export const GAP = 165; // 站距
const TAIL = 200;
// 星座離鐵道多遠：夠遠，到站時鏡頭才能站在鐵道外側（鐵道和電車在背後，不會擋到星座）
const C_DIST = 280;
const C_UP = 70;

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
  side: V3; // 星座在哪一側（背對太陽的那邊，天比較暗）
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
      // 水平走了多遠（對數螺線 ds = DSDR·dr），照這個往上爬，再加一點起伏
      const h = (r - R0) * DSDR;
      pts.push([r * Math.cos(th), HUB_Y + h * CLIMB + 9 * Math.sin(h / 140 + k * 1.7) * Math.min(1, h / 200), r * Math.sin(th)]);
    }
    const cum = [0];
    for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + len(sub(pts[j], pts[j - 1])));
    const track: Track = { pts, cum, total: cum[cum.length - 1] };
    const line: Line = { ...def, k, subject, track, stations: [] };
    subject.chapters.forEach((ch, idx) => {
      const s = S_FIRST + idx * GAP;
      const { p, t } = trackAt(track, s);
      // 星座放在背對太陽的那一側：從車上看過去是暗的天空，三角標才看得清楚
      let side = sideOf(t);
      if (side[0] * SUN[0] + side[2] * SUN[2] > 0) side = mul(side, -1);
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


// ---------- 站上的燈 ----------
// 每個點 9 個數：位置 3、顏色 3、大小、相位、形狀（0 圓點，1 三角標）
export const STRIDE = 9;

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

// 進站前的綠色號誌、硫磺色的轉轍器燈、月台上一排電燈；銀河車站是一圈暖色的燈
export function buildLamps(rail: Rail): Float32Array {
  const R = rng(1677);
  const a: number[] = [];
  const push = (p: V3, c: V3, size: number) => a.push(p[0], p[1], p[2], c[0], c[1], c[2], size, R(), 0);
  for (const line of rail.lines)
    for (const st of line.stations) {
      const at = (d: number) => trackAt(line.track, st.s + d);
      {
        const { p, t } = at(-58);
        push(add(add(p, mul(sideOf(t), -4)), [0, 7, 0]), [0.35, 1.6, 0.6], 1.1);
      }
      {
        const { p, t } = at(-32);
        push(add(add(p, mul(sideOf(t), 3)), [0, 1.2, 0]), [1.3, 1.1, 0.4], 0.8);
      }
      for (let d = -18; d <= 18; d += 4.5) {
        const { p, t } = at(d);
        push(add(add(p, mul(sideOf(t), -5)), [0, 4.5, 0]), [1.5, 1.05, 0.6], 0.55);
      }
    }
  for (let j = 0; j < 72; j++) {
    const th = (j / 72) * Math.PI * 2;
    push(add(HUB, [Math.cos(th) * 74, 3 + (j % 2) * 2, Math.sin(th) * 74]), [1.5, 1.08, 0.62], j % 2 ? 0.7 : 0.5);
  }
  return new Float32Array(a);
}

// ---------- 鏡頭的矩陣（給疊在上面的字用，和 three.js 的鏡頭一致） ----------
export type Mat = Float32Array;
export function perspective(fovy: number, aspect: number, near: number, far: number): Mat {
  const f = 1 / Math.tan(fovy / 2),
    m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
export function lookAt(eye: V3, target: V3): Mat {
  const z = norm(sub(eye, target));
  const up: V3 = Math.abs(z[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0];
  const x = norm(cross(up, z));
  const y = cross(z, x);
  const m = new Float32Array(16);
  m[0] = x[0];
  m[4] = x[1];
  m[8] = x[2];
  m[12] = -dot(x, eye);
  m[1] = y[0];
  m[5] = y[1];
  m[9] = y[2];
  m[13] = -dot(y, eye);
  m[2] = z[0];
  m[6] = z[1];
  m[10] = z[2];
  m[14] = -dot(z, eye);
  m[15] = 1;
  return m;
}
export function mulMat(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
// 世界座標 → 螢幕（CSS 像素）；在鏡頭後面就回傳 null
export function project(m: Mat, p: V3, W: number, H: number): [number, number, number] | null {
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  if (w < 0.5) return null;
  return [((x / w) * 0.5 + 0.5) * W, (1 - ((y / w) * 0.5 + 0.5)) * H, w];
}
