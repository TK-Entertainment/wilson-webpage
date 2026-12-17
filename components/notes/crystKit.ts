// 礦物學 L12–L14 結晶學互動圖共用：3×3 矩陣、32 點群、對稱要素分類、晶型多面體。
// 不放進 MDX components（content.tsx 不 import 這個檔）。
// 座標：E（東，畫面右）、N（北，畫面上）、U（垂直紙面朝上 = c 軸）。
// 正方、等軸、斜方：a1（a）朝南（朝向讀者），a2（b）朝東；六方：a1 在左下 240°、a2 朝東、a3 在左上 120°。

export type V = [number, number, number];
export type M = number[]; // 3×3，row-major

export const I3: M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mul = (A: M, B: M): M => {
  const r: M = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return r;
};
export const app = (A: M, v: V): V => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
export const neg = (A: M): M => A.map((x) => -x);
export const same = (A: M, B: M) => A.every((x, i) => Math.abs(x - B[i]) < 1e-6);
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sc = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => sc(a, 1 / len(a));
const det = (A: M) => A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]);
const tr = (A: M) => A[0] + A[4] + A[8];

/** 繞 axis 轉 360°/n（右手） */
export function rot(axis: V, n: number): M {
  const [x, y, z] = unit(axis);
  const t = (2 * Math.PI) / n;
  const c = Math.cos(t), s = Math.sin(t), C = 1 - c;
  return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
}
export const INV = neg(I3);
/** 鏡面（法線 nv） */
export function mir(nv: V): M {
  const [x, y, z] = unit(nv);
  return [1 - 2 * x * x, -2 * x * y, -2 * x * z, -2 * x * y, 1 - 2 * y * y, -2 * y * z, -2 * x * z, -2 * y * z, 1 - 2 * z * z];
}
/** 旋反 n̄ = 轉 360°/n 再倒反 */
export const roi = (axis: V, n: number) => neg(rot(axis, n));

/** 由生成元產生整個群 */
export function gen(gs: M[]): M[] {
  const G: M[] = [I3];
  for (let k = 0; k < G.length; k++) {
    for (const g of gs) {
      const p = mul(G[k], g);
      if (!G.some((x) => same(x, p))) G.push(p);
    }
    if (G.length > 64) break;
  }
  return G;
}

const D = Math.PI / 180;
export const A1: V = [0, -1, 0];
export const A2: V = [1, 0, 0];
export const CZ: V = [0, 0, 1];
export const H1: V = [Math.cos(240 * D), Math.sin(240 * D), 0];
export const H2: V = [1, 0, 0];
export const H3: V = [Math.cos(120 * D), Math.sin(120 * D), 0];
const DG: V = [1, -1, 0]; // 正方 [110]
const BD: V = [1, -1, 1]; // 等軸體對角線 [111]

export type SysKey = "tri" | "mono" | "orth" | "tet" | "hex" | "trig" | "iso";
export const SYS_NAME: Record<SysKey, string> = { tri: "三斜", mono: "單斜", orth: "斜方", tet: "正方", hex: "六方", trig: "六方（三方／菱面體亞系）", iso: "等軸" };

export type PG = {
  id: string;
  full: string; // 完整國際符號
  short: string;
  sys: SysKey;
  gens: M[];
  form: string; // 一般晶型（= 晶族的名字）
  formEn: string;
  common: boolean; // L14 列的 19 個常見點群
  holo: boolean; // 全面體（該晶系最高對稱）
  ex: string;
};

// 32 點群（Klein & Dutrow 的排法）。ex：投影片出現的礦物；標「補充」的是課本常舉的例子
export const PGS: PG[] = [
  { id: "1", full: "1", short: "1", sys: "tri", gens: [], form: "單面", formEn: "pedion", common: false, holo: false, ex: "（少見）" },
  { id: "-1", full: "1̄", short: "1̄", sys: "tri", gens: [INV], form: "軸面", formEn: "pinacoid", common: true, holo: true, ex: "薔薇輝石、膽礬 CuSO₄·5H₂O；補充：斜長石、微斜長石" },
  { id: "2", full: "2", short: "2", sys: "mono", gens: [rot(A2, 2)], form: "楔面", formEn: "sphenoid", common: false, holo: false, ex: "（少見）" },
  { id: "m", full: "m", short: "m", sys: "mono", gens: [mir(A2)], form: "坡面", formEn: "dome", common: false, holo: false, ex: "（少見）" },
  { id: "2/m", full: "2/m", short: "2/m", sys: "mono", gens: [rot(A2, 2), INV], form: "斜方柱", formEn: "prism", common: true, holo: true, ex: "單斜輝石、單斜閃石、正長石；補充：雲母、石膏" },
  { id: "222", full: "222", short: "222", sys: "orth", gens: [rot(A1, 2), rot(A2, 2)], form: "斜方雙楔", formEn: "rhombic disphenoid", common: false, holo: false, ex: "補充：瀉利鹽" },
  { id: "mm2", full: "mm2", short: "mm2", sys: "orth", gens: [mir(A1), mir(A2)], form: "斜方錐", formEn: "rhombic pyramid", common: true, holo: false, ex: "異極礦 Zn₄Si₂O₇(OH)₂·H₂O" },
  { id: "mmm", full: "2/m 2/m 2/m", short: "mmm", sys: "orth", gens: [rot(A1, 2), rot(A2, 2), INV], form: "斜方雙錐", formEn: "rhombic dipyramid", common: true, holo: true, ex: "直輝石、硫、天青石 SrSO₄、黃玉、重晶石 BaSO₄；補充：橄欖石" },
  { id: "4", full: "4", short: "4", sys: "tet", gens: [rot(CZ, 4)], form: "正方錐", formEn: "tetragonal pyramid", common: false, holo: false, ex: "補充：鉬鉛礦" },
  { id: "-4", full: "4̄", short: "4̄", sys: "tet", gens: [roi(CZ, 4)], form: "正方雙楔", formEn: "tetragonal disphenoid", common: false, holo: false, ex: "（少見）" },
  { id: "4/m", full: "4/m", short: "4/m", sys: "tet", gens: [rot(CZ, 4), INV], form: "正方雙錐", formEn: "tetragonal dipyramid", common: true, holo: false, ex: "褐鈮釔礦 Y₂O₃·(Nb,Ta)₂O₅；補充：白鎢礦" },
  { id: "422", full: "422", short: "422", sys: "tet", gens: [rot(CZ, 4), rot(A1, 2)], form: "正方偏方面體", formEn: "tetragonal trapezohedron", common: false, holo: false, ex: "（少見）" },
  { id: "4mm", full: "4mm", short: "4mm", sys: "tet", gens: [rot(CZ, 4), mir(A1)], form: "複正方錐", formEn: "ditetragonal pyramid", common: false, holo: false, ex: "（少見）" },
  { id: "-42m", full: "4̄2m", short: "4̄2m", sys: "tet", gens: [roi(CZ, 4), rot(A1, 2)], form: "正方偏三角面體", formEn: "tetragonal scalenohedron", common: true, holo: false, ex: "補充：黃銅礦" },
  { id: "4/mmm", full: "4/m 2/m 2/m", short: "4/mmm", sys: "tet", gens: [rot(CZ, 4), rot(A1, 2), INV], form: "複正方雙錐", formEn: "ditetragonal dipyramid", common: true, holo: true, ex: "鋯石 ZrSiO₄、符山石、魚眼石；補充：金紅石、錫石" },
  { id: "3", full: "3", short: "3", sys: "trig", gens: [rot(CZ, 3)], form: "三方錐", formEn: "trigonal pyramid", common: false, holo: false, ex: "（少見）" },
  { id: "-3", full: "3̄", short: "3̄", sys: "trig", gens: [rot(CZ, 3), INV], form: "菱面體", formEn: "rhombohedron", common: true, holo: false, ex: "補充：白雲石、鈦鐵礦" },
  { id: "32", full: "32", short: "32", sys: "trig", gens: [rot(CZ, 3), rot(H1, 2)], form: "三方偏方面體", formEn: "trigonal trapezohedron", common: true, holo: false, ex: "石英（低溫 α 石英，有左旋、右旋）" },
  { id: "3m", full: "3m", short: "3m", sys: "trig", gens: [rot(CZ, 3), mir(H1)], form: "複三方錐", formEn: "ditrigonal pyramid", common: true, holo: false, ex: "電氣石" },
  { id: "-3m", full: "3̄ 2/m", short: "3̄m", sys: "trig", gens: [rot(CZ, 3), rot(H1, 2), INV], form: "六方偏三角面體", formEn: "hexagonal scalenohedron", common: true, holo: true, ex: "方解石、菱沸石、剛玉；補充：赤鐵礦" },
  { id: "6", full: "6", short: "6", sys: "hex", gens: [rot(CZ, 6)], form: "六方錐", formEn: "hexagonal pyramid", common: false, holo: false, ex: "補充：霞石" },
  { id: "-6", full: "6̄", short: "6̄", sys: "hex", gens: [roi(CZ, 6)], form: "三方雙錐", formEn: "trigonal dipyramid", common: false, holo: false, ex: "（少見）" },
  { id: "6/m", full: "6/m", short: "6/m", sys: "hex", gens: [rot(CZ, 6), INV], form: "六方雙錐", formEn: "hexagonal dipyramid", common: true, holo: false, ex: "磷灰石" },
  { id: "622", full: "622", short: "622", sys: "hex", gens: [rot(CZ, 6), rot(H1, 2)], form: "六方偏方面體", formEn: "hexagonal trapezohedron", common: true, holo: false, ex: "補充：高溫 β 石英（左右旋對映）" },
  { id: "6mm", full: "6mm", short: "6mm", sys: "hex", gens: [rot(CZ, 6), mir(H1)], form: "複六方錐", formEn: "dihexagonal pyramid", common: true, holo: false, ex: "紅鋅礦 (Zn,Mn)O；補充：纖鋅礦" },
  { id: "-6m2", full: "6̄m2", short: "6̄m2", sys: "hex", gens: [roi(CZ, 6), mir(H1)], form: "複三方雙錐", formEn: "ditrigonal dipyramid", common: false, holo: false, ex: "補充：藍錐礦" },
  { id: "6/mmm", full: "6/m 2/m 2/m", short: "6/mmm", sys: "hex", gens: [rot(CZ, 6), rot(H1, 2), INV], form: "複六方雙錐", formEn: "dihexagonal dipyramid", common: true, holo: true, ex: "綠柱石" },
  { id: "23", full: "23", short: "23", sys: "iso", gens: [rot(CZ, 2), rot(BD, 3)], form: "五角三四面體", formEn: "tetartoid", common: true, holo: false, ex: "補充：輝鈷礦、輝銻鎳礦" },
  { id: "m-3", full: "2/m 3̄", short: "m3̄", sys: "iso", gens: [rot(CZ, 2), rot(BD, 3), INV], form: "偏方二十四面體（diploid）", formEn: "diploid", common: true, holo: false, ex: "黃鐵礦（五角十二面體、條紋立方體）" },
  { id: "432", full: "432", short: "432", sys: "iso", gens: [rot(CZ, 4), rot(BD, 3)], form: "五角三八面體", formEn: "gyroid", common: false, holo: false, ex: "（少見）" },
  { id: "-43m", full: "4̄3m", short: "4̄3m", sys: "iso", gens: [roi(CZ, 4), rot(BD, 3)], form: "六四面體", formEn: "hextetrahedron", common: true, holo: false, ex: "補充：閃鋅礦、黝銅礦" },
  { id: "m-3m", full: "4/m 3̄ 2/m", short: "m3̄m", sys: "iso", gens: [rot(CZ, 4), rot(BD, 3), INV], form: "六八面體", formEn: "hexoctahedron", common: true, holo: true, ex: "石榴子石、鑽石；補充：螢石、岩鹽、方鉛礦、磁鐵礦" },
];

export const groupOf = (id: string) => {
  const p = PGS.find((g) => g.id === id)!;
  return gen(p.gens);
};

/* ───────── 對稱要素分類 ───────── */

export type AxisSym = { dir: V; n: number; bar: boolean; label: string };
export type Elements = { axes: AxisSym[]; mirrors: V[]; center: boolean; content: string; order: number };

const sameLine = (a: V, b: V) => Math.abs(Math.abs(dot(unit(a), unit(b))) - 1) < 1e-6;

/** 旋轉矩陣的軸與角度 */
function axisAngle(R: M): { axis: V; ang: number } {
  const c = Math.max(-1, Math.min(1, (tr(R) - 1) / 2));
  const ang = Math.acos(c);
  if (ang < 1e-6) return { axis: [0, 0, 1], ang: 0 };
  if (Math.abs(ang - Math.PI) < 1e-6) {
    // R = 2nnᵀ − I
    const xx = (R[0] + 1) / 2, yy = (R[4] + 1) / 2, zz = (R[8] + 1) / 2;
    let v: V;
    if (xx >= yy && xx >= zz) { const x = Math.sqrt(xx); v = [x, R[1] / (2 * x), R[2] / (2 * x)]; }
    else if (yy >= zz) { const y = Math.sqrt(yy); v = [R[1] / (2 * y), y, R[5] / (2 * y)]; }
    else { const z = Math.sqrt(zz); v = [R[2] / (2 * z), R[5] / (2 * z), z]; }
    return { axis: unit(v), ang };
  }
  return { axis: unit([R[7] - R[5], R[2] - R[6], R[3] - R[1]]), ang };
}

export function elements(G: M[]): Elements {
  type Line = { dir: V; np: number; bars: number[] };
  const lines: Line[] = [];
  const mirrors: V[] = [];
  let center = false;
  const line = (d: V) => {
    let L = lines.find((l) => sameLine(l.dir, d));
    if (!L) { L = { dir: d[2] < -1e-9 || (Math.abs(d[2]) < 1e-9 && (d[0] < -1e-9 || (Math.abs(d[0]) < 1e-9 && d[1] < 0))) ? sc(d, -1) : d, np: 1, bars: [] }; lines.push(L); }
    return L;
  };
  for (const g of G) {
    if (det(g) > 0) {
      const { axis, ang } = axisAngle(g);
      if (ang < 1e-6) continue;
      const n = Math.round((2 * Math.PI) / ang);
      const L = line(axis);
      L.np = Math.max(L.np, n);
    } else {
      const { axis, ang } = axisAngle(neg(g));
      if (ang < 1e-6) { center = true; continue; }
      const n = Math.round((2 * Math.PI) / ang);
      if (n === 2) { if (!mirrors.some((m) => sameLine(m, axis))) mirrors.push(axis); continue; }
      const L = line(axis);
      if (!L.bars.includes(n)) L.bars.push(n);
    }
  }
  const axes: AxisSym[] = [];
  for (const L of lines) {
    const has = (k: number) => L.bars.includes(k);
    let n = L.np, bar = false;
    if (L.np === 3 && has(6)) { n = 6; bar = true; }
    else if (L.np === 3 && has(3)) { n = 3; bar = true; }
    else if (L.np === 2 && has(4)) { n = 4; bar = true; }
    else if (L.np === 1) continue;
    axes.push({ dir: L.dir, n, bar, label: `${bar ? "Ā" : "A"}${n}` });
  }
  // 對稱內容字串（Klein 寫法：i, 3A4, 4Ā3, 6A2, 9m）
  const cnt = new Map<string, number>();
  for (const a of axes) cnt.set(a.label, (cnt.get(a.label) ?? 0) + 1);
  const order = ["A6", "Ā6", "A4", "Ā4", "A3", "Ā3", "A2"];
  const parts: string[] = [];
  if (center && !cnt.has("Ā3")) parts.push("i");
  for (const k of order) if (cnt.has(k)) parts.push(`${cnt.get(k)}${k}`);
  // Ā6 已經包含垂直它的鏡面（Ā6 = A3 + m），課本不另外數
  const a6 = axes.filter((a) => a.bar && a.n === 6);
  const nm = mirrors.filter((m) => !a6.some((a) => sameLine(a.dir, m))).length;
  if (nm) parts.push(`${nm}m`);
  let content = parts.length ? parts.join(", ") : "無（只有 1 次軸）";
  if (cnt.has("Ā3")) content += "（Ā3 = A3 + i）";
  if (cnt.has("Ā6")) content += "（Ā6 = A3 + m）";
  return { axes, mirrors, center, content, order: G.length };
}

/* ───────── 赤平投影 ───────── */

/** 上半球（u ≥ 0）的點投影到單位圓；下半球的點投在同一個水平位置（畫空心圈） */
export function stereo(v: V): { x: number; y: number; up: boolean } {
  const w = unit(v);
  const up = w[2] >= -1e-9;
  const z = Math.abs(w[2]);
  return { x: w[0] / (1 + z), y: w[1] / (1 + z), up };
}

/** 鏡面（法線 nv）在赤平投影上的大圓：回傳 SVG path（以圓心 cx, cy、半徑 R） */
export function greatCircle(nv: V, cx: number, cy: number, R: number): string {
  const n = unit(nv);
  if (Math.abs(n[2]) > 1 - 1e-9) return `M${cx - R},${cy} A${R},${R} 0 1,0 ${cx + R},${cy} A${R},${R} 0 1,0 ${cx - R},${cy}`;
  // 平面上水平的方向 u，和另一個朝上的方向 w
  const u = unit(cross(n, [0, 0, 1]));
  let w = cross(n, u);
  if (w[2] < 0) w = sc(w, -1);
  const pts: string[] = [];
  for (let k = 0; k <= 60; k++) {
    const t = (Math.PI * k) / 60;
    const p = add(sc(u, Math.cos(t)), sc(w, Math.sin(t)));
    const s = stereo(p);
    pts.push(`${k ? "L" : "M"}${(cx + R * s.x).toFixed(1)},${(cy - R * s.y).toFixed(1)}`);
  }
  return pts.join("");
}

/* ───────── 晶型：倒晶格與多面體 ───────── */

export type Cell = { a: V; b: V; c: V; hex: boolean };
export const CELLS: Record<string, Cell> = {
  iso: { a: A1, b: A2, c: CZ, hex: false },
  tet: { a: A1, b: A2, c: sc(CZ, 1.45), hex: false },
  orth: { a: sc(A1, 0.8), b: A2, c: sc(CZ, 1.25), hex: false },
  mono: { a: sc(A1, 0.9), b: A2, c: sc(CZ, 1.3), hex: false },
  tri: { a: sc(A1, 0.9), b: A2, c: sc(CZ, 1.3), hex: false },
  hex: { a: H1, b: H2, c: sc(CZ, 1.6), hex: true },
  trig: { a: H1, b: H2, c: sc(CZ, 1.1), hex: true },
};

/** (hkl) 的面法線（單位向量）＝ h a* + k b* + l c* */
export function faceNormal(cell: Cell, hkl: V): V {
  const { a, b, c } = cell;
  const vol = dot(a, cross(b, c));
  const as = sc(cross(b, c), 1 / vol), bs = sc(cross(c, a), 1 / vol), cs = sc(cross(a, b), 1 / vol);
  return unit(add(add(sc(as, hkl[0]), sc(bs, hkl[1])), sc(cs, hkl[2])));
}

/** 法線 → 指數（等軸、正方、斜方：三個；六方：四個 hkil） */
export function indexOf(cell: Cell, n: V, ref: number): number[] {
  const r = (v: number) => Math.round((v / ref) * 1000) / 1000;
  if (cell.hex) {
    const h = dot(n, cell.a), k = dot(n, cell.b), i = dot(n, H3), l = dot(n, cell.c);
    return [r(h), r(k), r(i), r(l)];
  }
  return [r(dot(n, cell.a)), r(dot(n, cell.b)), r(dot(n, cell.c))];
}

/** 一個晶型的所有面：法線在點群作用下的軌道 */
export function orbit(G: M[], n: V): V[] {
  const out: V[] = [];
  for (const g of G) {
    const m = app(g, n);
    if (!out.some((o) => len(add(o, sc(m, -1))) < 1e-6)) out.push(m);
  }
  return out;
}

export type Face = { n: V; d: number; poly: V[]; tag: number };

/** 半空間 n·x ≤ d 的交集（凸多面體）。若有面碰到外框代表晶型沒有封閉，回傳 open = true */
export function polyhedron(planes: { n: V; d: number; tag: number }[], box = 12): { faces: Face[]; open: boolean } {
  const all = [...planes];
  const B: V[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  B.forEach((n) => all.push({ n, d: box, tag: -1 }));
  const verts: { p: V; on: number[] }[] = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      for (let k = j + 1; k < all.length; k++) {
        const n1 = all[i].n, n2 = all[j].n, n3 = all[k].n;
        const dt = dot(n1, cross(n2, n3));
        if (Math.abs(dt) < 1e-9) continue;
        const p = sc(add(add(sc(cross(n2, n3), all[i].d), sc(cross(n3, n1), all[j].d)), sc(cross(n1, n2), all[k].d)), 1 / dt);
        if (all.some((q) => dot(q.n, p) > q.d + 1e-7)) continue;
        if (verts.some((v) => len(add(v.p, sc(p, -1))) < 1e-6)) continue;
        verts.push({ p, on: [] });
      }
  let open = false;
  const faces: Face[] = [];
  all.forEach((pl) => {
    const vs = verts.filter((v) => Math.abs(dot(pl.n, v.p) - pl.d) < 1e-6).map((v) => v.p);
    if (vs.length < 3) return;
    if (pl.tag === -1) { open = true; return; }
    const c = sc(vs.reduce((s, v) => add(s, v), [0, 0, 0] as V), 1 / vs.length);
    const u = unit(add(vs[0], sc(c, -1)));
    const w = cross(pl.n, u);
    vs.sort((p, q) => {
      const dp = add(p, sc(c, -1)), dq = add(q, sc(c, -1));
      return Math.atan2(dot(dp, w), dot(dp, u)) - Math.atan2(dot(dq, w), dot(dq, u));
    });
    faces.push({ n: pl.n, d: pl.d, poly: vs, tag: pl.tag });
  });
  return { faces, open };
}

/** 斜向觀看：先繞 U 轉 yaw，再往前傾 pitch；回傳畫面座標（x 右、y 下）和深度（朝讀者為正） */
export function view(yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (p: V) => {
    const x1 = cy * p[0] - sy * p[1];
    const y1 = sy * p[0] + cy * p[1];
    const z1 = p[2];
    // 讀者從南方（-N）往北看、略往下俯視
    const depth = -y1 * cp + z1 * sp;
    const up = y1 * sp + z1 * cp;
    return { x: x1, y: -up, depth };
  };
}
