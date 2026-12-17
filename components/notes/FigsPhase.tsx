"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import "./notes.css";
import { Fig } from "./Figs";
import { INK, C, fmt, halo, Marks, axis, Frame, svgPoint } from "./ggKit";

// 礦物學 L11（相圖）的互動圖與示意圖。全部自繪；相圖曲線依投影片的圖讀值，是示意。

function Shell({ title, sub, svg, children }: { title: string; sub: string; svg: ReactNode; children: ReactNode }) {
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>{title}</b>
        <span>{sub}</span>
      </figcaption>
      <div className="ix-body">
        <div>{svg}</div>
        <div className="ix-panel">{children}</div>
      </div>
    </figure>
  );
}
function Btns<T extends string | number>({ opts, value, onChange, small }: { opts: [T, string][]; value: T; onChange: (v: T) => void; small?: boolean }) {
  return (
    <div className="ix-btns">
      {opts.map(([k, n]) => (
        <button key={String(k)} type="button" className="ix-btn" aria-pressed={value === k} onClick={() => onChange(k)} style={small ? { fontSize: "0.78rem", padding: "0.15rem 0.45rem" } : undefined}>{n}</button>
      ))}
    </div>
  );
}
function Slider({ label, value, show, min, max, step, onChange }: { label: string; value: number; show: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <div className="ix-row">
      <label><span>{label}</span><span>{show}</span></label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </div>
  );
}
const T = (x: number, y: number, s: string, o: { size?: number; w?: number; a?: "start" | "middle" | "end"; c?: string } = {}) => (
  <text x={x} y={y} textAnchor={o.a ?? "middle"} style={{ fontSize: o.size ?? 10, fontWeight: o.w ?? 500, fill: o.c, ...halo }}>{s}</text>
);

/** 單調三次內插（PCHIP），曲線不會超出資料點之間 */
function pchip(xs: number[], ys: number[]) {
  const n = xs.length;
  const h = xs.slice(1).map((x, i) => x - xs[i]);
  const d = ys.slice(1).map((y, i) => (y - ys[i]) / h[i]);
  const m = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const t = Math.max(0, Math.min(1, (x - xs[i]) / h[i]));
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}
function inv(f: (x: number) => number, a: number, b: number, y: number) {
  let lo = a, hi = b;
  const inc = f(b) > f(a);
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < y === inc) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* ═════════════ 單成分：SiO₂ 溫壓相圖與相律 ═════════════ */

type Pt = [number, number];
const SI_REG: [string, Pt[]][] = [
  ["α 石英", [[0, 0], [573, 0], [1250, 35], [0, 20]]],
  ["柯石英", [[0, 20], [1250, 35], [2000, 42], [2000, 50], [0, 50]]],
  ["β 石英", [[573, 0], [867, 0], [1100, 2.5], [1780, 10], [2000, 22], [2000, 42], [1250, 35]]],
  ["鱗石英", [[867, 0], [1470, 0], [1100, 2.5]]],
  ["方矽石", [[1100, 2.5], [1470, 0], [1713, 0], [1780, 10]]],
  ["熔體", [[1713, 0], [2000, 0], [2000, 22], [1780, 10]]],
];
const SI_LINES: [Pt, Pt, string][] = [
  [[573, 0], [1250, 35], "α 石英 + β 石英"],
  [[0, 20], [1250, 35], "α 石英 + 柯石英"],
  [[1250, 35], [2000, 42], "β 石英 + 柯石英"],
  [[867, 0], [1100, 2.5], "β 石英 + 鱗石英"],
  [[1100, 2.5], [1470, 0], "鱗石英 + 方矽石"],
  [[1100, 2.5], [1780, 10], "β 石英 + 方矽石"],
  [[1713, 0], [1780, 10], "方矽石 + 熔體"],
  [[1780, 10], [2000, 22], "β 石英 + 熔體"],
];
const SI_TRIPLE: [Pt, string][] = [
  [[1250, 35], "α 石英 + β 石英 + 柯石英"],
  [[1100, 2.5], "β 石英 + 鱗石英 + 方矽石"],
  [[1780, 10], "β 石英 + 方矽石 + 熔體"],
];
const inPoly = (p: Pt, poly: Pt[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

export function SilicaPTDemo() {
  const [pt, setPt] = useState<Pt>([600, 15]);
  const [iso, setIso] = useState<number | null>(null);
  const W = 330, H = 270;
  const A = axis(52, 318, 236, 14, 0, 2000, 0, 50);
  const dist = (q: Pt, a: Pt, b: Pt) => {
    const ax = A.X(a[0]), ay = A.Y(a[1]), bx = A.X(b[0]), by = A.Y(b[1]), qx = A.X(q[0]), qy = A.Y(q[1]);
    const t = Math.max(0, Math.min(1, ((qx - ax) * (bx - ax) + (qy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    return Math.hypot(qx - ax - t * (bx - ax), qy - ay - t * (by - ay));
  };
  let ph = "", P = 1;
  const tri = SI_TRIPLE.find(([q]) => Math.hypot(A.X(q[0]) - A.X(pt[0]), A.Y(q[1]) - A.Y(pt[1])) < 9);
  const ln = SI_LINES.find(([a, b]) => dist(pt, a, b) < 5);
  if (tri) { ph = tri[1]; P = 3; }
  else if (ln) { ph = ln[2]; P = 2; }
  else { ph = SI_REG.find(([, poly]) => inPoly(pt, poly))?.[0] ?? "—"; P = 1; }
  const F = 1 - P + 2;
  // 等壓加熱經過的相
  const isoSeq = (Pk: number) => {
    const out: string[] = [];
    let prev = "";
    for (let t = 0; t <= 2000; t += 2) {
      const r = SI_REG.find(([, poly]) => inPoly([t, Pk + 1e-6], poly))?.[0] ?? prev;
      if (r !== prev) { out.push(prev ? `（${t} °C）→ ${r}` : r); prev = r; }
    }
    return out.join(" ");
  };
  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const [x, y] = svgPoint(e, W, H);
    const t = ((x - A.x0) / (A.x1 - A.x0)) * 2000;
    const p = ((A.y0 - y) / (A.y0 - A.y1)) * 50;
    if (t >= 0 && t <= 2000 && p >= 0 && p <= 50) { setPt([Math.round(t), Math.round(p * 10) / 10]); }
  };
  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="SiO₂ 溫壓相圖" onClick={click} style={{ cursor: "crosshair" }}>
      {SI_REG.map(([nm, poly], i) => <polygon key={nm} points={poly.map(([t, p]) => `${A.X(t)},${A.Y(p)}`).join(" ")} fill={[C.teal, C.violet, C.gold, C.orange, C.rose, C.blue][i]} fillOpacity={0.1} />)}
      <Frame a={A} xt={[0, 500, 1000, 1500, 2000]} yt={[0, 10, 20, 30, 40, 50]} xl="溫度（°C）" yl="壓力（kbar）" />
      {SI_LINES.map(([a, b], i) => <line key={i} x1={A.X(a[0])} y1={A.Y(a[1])} x2={A.X(b[0])} y2={A.Y(b[1])} stroke={INK} strokeWidth={1.8} />)}
      {SI_TRIPLE.map(([q], i) => <circle key={i} cx={A.X(q[0])} cy={A.Y(q[1])} r={3.5} fill={INK} />)}
      {iso !== null ? <line x1={A.X(0)} x2={A.X(2000)} y1={A.Y(iso)} y2={A.Y(iso)} stroke={C.rose} strokeWidth={2.2} strokeDasharray="7 4" /> : null}
      {T(A.X(300), A.Y(8), "α 石英", { size: 11, w: 700 })}
      {T(A.X(500), A.Y(42), "柯石英", { size: 11, w: 700 })}
      {T(A.X(1450), A.Y(25), "β 石英", { size: 11, w: 700 })}
      {T(A.X(1160), A.Y(-0.3) - 4, "鱗石英", { size: 9 })}
      {T(A.X(1600), A.Y(3.4), "方矽石", { size: 9 })}
      {T(A.X(1930), A.Y(4), "熔體", { size: 9.5 })}
      <circle cx={A.X(pt[0])} cy={A.Y(pt[1])} r={6} fill="hsl(var(--card))" stroke={C.orange} strokeWidth={3} />
    </svg>
  );
  return (
    <Shell title="互動：單成分系統 SiO₂ 與相律" sub="點圖上任一位置；C = 1，F = C − P + 2" svg={svg}>
      <div className="ix-btns">
        <button type="button" className="ix-btn" onClick={() => setPt([580, 15])}>點 a</button>
        <button type="button" className="ix-btn" onClick={() => setPt([863, 15])}>點 b</button>
        <button type="button" className="ix-btn" onClick={() => setPt([1250, 35])}>點 c</button>
      </div>
      <Btns small opts={[[-1, "不畫等壓線"], [0, "0 kbar"], [10, "10 kbar"], [35, "35 kbar"]]} value={iso ?? -1} onChange={(v) => setIso(v < 0 ? null : v)} />
      <div className="ix-readout">
        {pt[0]} °C、{pt[1]} kbar：<b>{ph}</b>
        <br />相數 P = <b>{P}</b> → 自由度 F = 1 − {P} + 2 = <b>{F}</b>（{F === 2 ? "雙變量區：溫度、壓力都能獨立改變" : F === 1 ? "單變量線：選了溫度，壓力就被決定" : "不變點：溫度、壓力都固定"}）
        {iso !== null ? <><br />{iso} kbar 加熱：{isoSeq(iso)}</> : null}
      </div>
      <div className="ix-note">
        1 atm 的真實轉變溫度：α → β 石英 573 °C、β 石英 → 鱗石英 867 °C、鱗石英 → 方矽石 1470 °C、方矽石熔融 1713 °C（投影片 p.16 是從圖上讀的整數：600、900、1500、1650）。線和線交會的三相點只有一組溫壓；壓力越高越緻密的相（柯石英，再高是超石英）越穩定。曲線位置依投影片的圖示意。
      </div>
    </Shell>
  );
}

/* ═════════════ 實驗做相圖 ═════════════ */

const RUNS: [number, string][] = [
  [1286, "Gl"], [1283, "Gl Pl"], [1278, "Gl Pl"], [1270, "Gl Pl"], [1263, "Gl Pl Ox"], [1231, "Gl Pl Ox"], [1197, "Gl Pl Ox"], [1193, "Gl Pl Ox"], [1178, "Gl Pl Ox"], [1170, "Gl Pl Ox Qz Opx"], [1162, "Gl Pl Ox Qz Opx Cpx"], [1134, "Gl Pl Ox Qz Cpx"], [1129, "Gl Pl Ox Qz Cpx"], [1094, "Gl Pl Ox Qz Cpx"],
];

export function ExpRunsFig() {
  const rows: [string, string][] = [["Gl", "玻璃（急冷的熔體）"], ["Pl", "斜長石"], ["Ox", "氧化物"], ["Qz", "石英"], ["Opx", "直輝石"], ["Cpx", "斜輝石"]];
  const A = axis(108, 340, 0, 1, 1300, 1080, 0, 1);
  return (
    <Fig caption="把同一個岩石粉末放進高溫爐，在不同溫度各燒十幾到四十幾小時、急冷，再看薄片裡有哪些礦物（液體急冷成玻璃）。投影片 p.8 的 14 次實驗（1 atm）：1286 °C 全是玻璃；降到 1283 °C 斜長石先出現 → 液相線約 1285 °C；1263 °C 出現氧化物；1170 °C 出現石英和直輝石；1162 °C 斜輝石也出現；更低溫直輝石反而不見了（被反應掉）；到 1094 °C 仍有玻璃，還沒完全固化。把每個壓力的結果畫在溫壓圖上，相同礦物組合的範圍連起來，就是相圖（p.9）。點 = 一次實驗。" source="礦物學 L11 p.4–9">
      <svg viewBox="0 0 360 210" className="ix-svg" role="img" aria-label="實驗溫度與出現的礦物">
        {rows.map(([k, nm], i) => {
          const y = 34 + i * 26;
          const xs = RUNS.filter(([, s]) => s.split(" ").includes(k)).map(([t]) => t);
          return (
            <g key={k}>
              <line x1={A.X(1300)} x2={A.X(1080)} y1={y} y2={y} stroke={INK} strokeOpacity={0.12} />
              {T(102, y + 4, `${k} ${nm}`, { size: 9.5, a: "end", w: 700 })}
              {xs.length ? <line x1={A.X(Math.max(...xs))} x2={A.X(Math.min(...xs))} y1={y} y2={y} stroke={[C.blue, C.teal, INK, C.gold, C.orange, C.rose][i]} strokeWidth={7} strokeOpacity={0.5} strokeLinecap="round" /> : null}
              {xs.map((t) => <circle key={t} cx={A.X(t)} cy={y} r={2.6} fill={INK} />)}
            </g>
          );
        })}
        {[1300, 1250, 1200, 1150, 1100].map((t) => (
          <g key={t}>
            <line x1={A.X(t)} x2={A.X(t)} y1={18} y2={186} stroke={INK} strokeOpacity={0.12} />
            {T(A.X(t), 200, `${t}`, { size: 9.5 })}
          </g>
        ))}
        {T(A.X(1190), 14, "← 溫度越高　　　溫度越低 →", { size: 9.5 })}
      </svg>
    </Fig>
  );
}

/* ═════════════ 槓桿定律 ═════════════ */

export function LeverFig() {
  return (
    <Fig caption="槓桿定律（投影片 p.19–22）。在兩相區畫一條水平的連結線（tie line），兩端是兩個相的成分 Cₗ（液體）和 Cα（晶體），整體成分 C₀ 是支點。質量守恆 C₀ = Wₗ·Cₗ + Wα·Cα、Wₗ + Wα = 1，解出 Wₗ = (Cα − C₀)/(Cα − Cₗ) = S/(R + S)：某一相的比例等於「對面那一段」除以全長，就像蹺蹺板 Wₗ × R = Wα × S。例：b 點（80 % An）在 e（62 % An 的液體）和 d（純 An）之間，An 晶體 = 18/38 = 47.4 %、液體 = 20/38 = 52.6 %。" source="礦物學 L11 p.19–22；Callister">
      <svg viewBox="0 0 360 150" className="ix-svg" role="img" aria-label="槓桿定律">
        <Marks p="lv" />
        <line x1={50} x2={310} y1={70} y2={70} stroke={INK} strokeWidth={3} />
        <polygon points="166,74 156,98 176,98" fill={C.gold} stroke={INK} />
        <circle cx={50} cy={70} r={7} fill={C.blue} />
        <circle cx={310} cy={70} r={7} fill={C.rose} />
        {T(50, 52, "Cₗ = 62", { size: 11, w: 800, c: C.blue })}
        {T(310, 52, "Cα = 100", { size: 11, w: 800, c: C.rose })}
        {T(166, 52, "C₀ = 80", { size: 11, w: 800 })}
        <line x1={50} x2={166} y1={112} y2={112} stroke={C.teal} strokeWidth={1.5} markerStart="url(#lv-t)" markerEnd="url(#lv-t)" />
        <line x1={166} x2={310} y1={112} y2={112} stroke={C.orange} strokeWidth={1.5} markerStart="url(#lv-o)" markerEnd="url(#lv-o)" />
        {T(108, 128, "R = 18", { size: 11, w: 700, c: C.teal })}
        {T(238, 128, "S = 20", { size: 11, w: 700, c: C.orange })}
        {T(50, 146, "液體 Wₗ = S/(R+S) = 52.6 %", { size: 10, a: "start" })}
        {T(310, 146, "晶體 Wα = R/(R+S) = 47.4 %", { size: 10, a: "end" })}
        {T(180, 22, "整體成分離哪一相近，那一相就多", { size: 10.5, w: 700 })}
      </svg>
    </Fig>
  );
}

/* ═════════════ 二元相圖：熔融與結晶路徑 ═════════════ */

type Sys = "eut" | "ss" | "inc";
type Proc = "em" | "fm" | "ec" | "fc";
type St = { T: number; xL: number | null; tsc: number | null; fL: number | null; ph: string; P: number; note: string; rem?: number };
type Seg = { w: number; run: (u: number) => St };

// 透輝石–鈣長石（mol % An，投影片 p.23–33 的讀值）
const E_X = 0.516, E_T = 1274;
const liqDi = pchip([0, 0.2, 0.4, E_X], [1392, 1352, 1306, E_T]);
const liqAn = pchip([E_X, 0.6, 0.75, 1], [E_T, 1375, 1470, 1553]);
// 鈉長石–鈣長石（p.34–35 的讀值）
const LQ = pchip([0, 0.1, 0.24, 0.43, 0.65, 1], [1118, 1250, 1340, 1412, 1480, 1553]);
const SD = pchip([0, 0.2, 0.4, 0.65, 0.78, 0.9, 1], [1118, 1147, 1233, 1340, 1412, 1480, 1553]);
// 鎂橄欖石–SiO₂（p.36–46，投影片註明不照比例）
const XP = 0.58, TP = 1557, XE2 = 0.72, TE2 = 1543;
const liqFo = pchip([0, 0.2, 0.4, XP], [1890, 1835, 1730, TP]);
const liqEn = pchip([XP, 0.65, XE2], [TP, 1551, TE2]);
const liqSi = pchip([XE2, 0.85, 1], [TE2, 1640, 1713]);

const lerpT = (a: number, b: number, u: number) => a + (b - a) * u;

function buildSegs(sys: Sys, proc: Proc, X0: number): Seg[] {
  const S: Seg[] = [];
  const add = (w: number, run: (u: number) => St) => S.push({ w, run });
  if (sys === "eut") {
    const an = X0 > E_X;
    const pure = an ? 1 : 0;
    const nm = an ? "An" : "Di", other = an ? "Di" : "An";
    const liq = an ? liqAn : liqDi;
    const invL = (T: number) => (an ? inv(liqAn, E_X, 1, T) : inv(liqDi, 0, E_X, T));
    const TL = liq(X0), Tm = an ? 1553 : 1392;
    const fE = (pure - X0) / (pure - E_X);
    const lo = 1150, hi = 1650;
    if (proc === "em") {
      add(1, (u) => ({ T: lerpT(lo, E_T, u), xL: null, tsc: X0, fL: 0, ph: "Di + An（固體）", P: 2, note: "加熱，還沒熔" }));
      add(1.4, (u) => { const f = fE * u; return { T: E_T, xL: E_X, tsc: (X0 - f * E_X) / (1 - f), fL: f, ph: `Di + An + L`, P: 3, note: `共融點熔融：Di 和 An 依共融成分一起熔，溫度停住，直到 ${other} 熔完` }; });
      add(1.4, (u) => { const T = lerpT(E_T, TL, u); const xl = invL(T); return { T, xL: xl, tsc: pure, fL: (pure - X0) / (pure - xl), ph: `${nm} + L`, P: 2, note: `剩下的 ${nm} 邊加熱邊熔，液體沿液相線往整體成分走` }; });
      add(1, (u) => ({ T: lerpT(TL, hi, u), xL: X0, tsc: null, fL: 1, ph: "L（全部熔融）", P: 1, note: "最後的液體成分 = 原本的固體成分（起始成分與結束成分相同）" }));
    } else if (proc === "fm") {
      add(1, (u) => ({ T: lerpT(lo, E_T, u), xL: null, tsc: X0, fL: 0, ph: "Di + An（固體）", P: 2, note: "加熱，還沒熔", rem: 0 }));
      add(1.4, (u) => { const r = fE * u; return { T: E_T, xL: E_X, tsc: (X0 - r * E_X) / (1 - r), fL: 0, ph: "Di + An + L（熔體一出現就移走）", P: 3, note: `共融成分的熔體不斷被移走，殘餘固體越來越富 ${nm}`, rem: r }; });
      add(1.4, (u) => ({ T: lerpT(E_T, Tm, u), xL: null, tsc: pure, fL: 0, ph: `只剩純 ${nm}`, P: 1, note: `只剩一種礦物，沒有共融可以熔，要一路加熱到 ${nm} 的熔點 ${Tm} °C（液體成分「跳」過去）`, rem: fE }));
      add(0.8, (u) => ({ T: Tm, xL: pure, tsc: pure, fL: 0, ph: `${nm} + L`, P: 2, note: `${nm} 在自己的熔點熔融（等於單成分系統）`, rem: fE + (1 - fE) * u }));
    } else {
      const frac = proc === "fc";
      add(1, (u) => ({ T: lerpT(hi, TL, u), xL: X0, tsc: null, fL: 1, ph: "L", P: 1, note: "冷卻，還沒結晶", rem: 0 }));
      add(1.4, (u) => { const T = lerpT(TL, E_T, u); const xl = invL(T); const f = (pure - X0) / (pure - xl); return { T, xL: xl, tsc: pure, fL: f, ph: `L + ${nm}`, P: 2, note: `${nm} 先結晶${frac ? "（隨即移出）" : ""}，液體沿液相線往共融點走`, rem: 1 - f }; });
      add(1.4, (u) => { const f = fE * (1 - u); return { T: E_T, xL: E_X, tsc: f < 1 ? (X0 - f * E_X) / (1 - f) : pure, fL: f, ph: "L + Di + An", P: 3, note: "到共融點，Di 和 An 一起結晶，溫度停住直到液體用完", rem: 1 - f }; });
      add(1, (u) => ({ T: lerpT(E_T, 1150, u), xL: null, tsc: X0, fL: 0, ph: "Di + An（全部固化）", P: 2, note: "繼續冷卻", rem: 1 }));
    }
  } else if (sys === "ss") {
    const Ts = SD(X0), Tl = LQ(X0);
    const xS = (T: number) => inv(SD, 0, 1, T), xLq = (T: number) => inv(LQ, 0, 1, T);
    const lo = 1050, hi = 1650;
    if (proc === "em") {
      add(1, (u) => ({ T: lerpT(lo, Ts, u), xL: null, tsc: X0, fL: 0, ph: "斜長石（固體）", P: 1, note: "加熱，還沒熔" }));
      add(2.5, (u) => { const T = lerpT(Ts, Tl, u); const xs = xS(T), xl = xLq(T); return { T, xL: xl, tsc: xs, fL: xs - xl > 1e-9 ? (xs - X0) / (xs - xl) : 0, ph: "斜長石 + L", P: 2, note: "邊升溫邊熔：液體沿液相線、固體沿固相線往右上走（兩者都越來越富 An）" }; });
      add(1, (u) => ({ T: lerpT(Tl, hi, u), xL: X0, tsc: null, fL: 1, ph: "L（全部熔融）", P: 1, note: "最後一點固體在液相線上熔完" }));
    } else if (proc === "fm") {
      // 固體沿固相線；dm/m = dxs/(xl − xs)
      const tab: [number, number, number, number][] = []; // T, xs, xl, m
      let m = 1;
      const steps = 300;
      for (let k = 0; k <= steps; k++) {
        const T = Ts + ((1553 - Ts) * k) / steps;
        const xs = Math.max(X0, xS(T)), xl = xLq(T);
        if (k) { const [, xs0, xl0] = tab[k - 1]; const dx = xs - xs0; const den = (xl + xl0) / 2 - (xs + xs0) / 2; if (den < -1e-6) m *= Math.exp(dx / den); }
        tab.push([T, xs, xl, m]);
      }
      add(1, (u) => ({ T: lerpT(lo, Ts, u), xL: null, tsc: X0, fL: 0, ph: "斜長石（固體）", P: 1, note: "加熱，還沒熔", rem: 0 }));
      add(3, (u) => { const k = Math.round(u * steps); const [T, xs, xl, mm] = tab[k]; return { T, xL: xl, tsc: xs, fL: 0, ph: "斜長石 + L（熔體一出現就移走）", P: 2, note: "熔體一直被移走，殘餘固體沿固相線越來越富 An，一路要加熱到 1553 °C 才熔完", rem: 1 - mm }; });
    } else {
      const frac = proc === "fc";
      add(1, (u) => ({ T: lerpT(hi, Tl, u), xL: X0, tsc: null, fL: 1, ph: "L", P: 1, note: "冷卻，還沒結晶", rem: 0 }));
      if (!frac) {
        add(2.5, (u) => { const T = lerpT(Tl, Ts, u); const xs = xS(T), xl = xLq(T); const f = (xs - X0) / (xs - xl); return { T, xL: xl, tsc: xs, fL: f, ph: "L + 斜長石", P: 2, note: "最早的斜長石最富 An；平衡時晶體不斷和液體反應，整顆晶體成分沿固相線一起變", rem: 1 - f }; });
        add(1, (u) => ({ T: lerpT(Ts, lo, u), xL: null, tsc: X0, fL: 0, ph: "斜長石（全部固化）", P: 1, note: "最後的斜長石成分 = 原本的液體成分", rem: 1 }));
      } else {
        const tab: [number, number, number, number, number][] = []; // T, xl, xs, m, 累積晶體成分
        let m = 1, acc = 0;
        const steps = 300;
        for (let k = 0; k <= steps; k++) {
          const T = Tl - ((Tl - 1118) * k) / steps;
          const xl = Math.min(X0, xLq(T)), xs = xS(T);
          if (k) {
            const [, xl0, xs0, m0] = tab[k - 1];
            const den = (xs + xs0) / 2 - (xl + xl0) / 2;
            const dm = den > 1e-6 ? m0 * (1 - Math.exp((xl - xl0) / den)) : 0;
            m = m0 - dm;
            acc += dm * (xs + xs0) / 2;
          }
          tab.push([T, xl, xs, m, 1 - m > 1e-9 ? acc / (1 - m) : xS(Tl)]);
        }
        add(3, (u) => { const k = Math.round(u * steps); const [T, xl, xs, mm, cum] = tab[k]; return { T, xL: xl, tsc: xs, fL: mm, ph: "L + 斜長石（晶體一出現就移走）", P: 2, note: `紅點是剛析出的晶體（An${fmt(xs * 100)}），已移出的晶體平均 An${fmt(cum * 100)}；液體越來越富 Ab，可以一路冷到 1118 °C 的純鈉長石（晶體留在液體裡就會長成環帶：核心富 An、外圍富 Ab）`, rem: 1 - mm }; });
      }
    }
  } else {
    // 不一致熔融：0 = Fo，0.5 = En，1 = SiO₂
    const lo = 1450, hi = 1950;
    const fo = "Fo", en = "En", si = "SiO₂";
    const TL = X0 < XP ? liqFo(X0) : X0 < XE2 ? liqEn(X0) : liqSi(X0);
    const solidsTxt = X0 < 0.5 - 1e-9 ? `${fo} + ${en}` : Math.abs(X0 - 0.5) < 1e-9 ? en : `${en} + ${si}`;
    if (proc === "ec" || proc === "fc") {
      const frac = proc === "fc";
      add(1, (u) => ({ T: lerpT(hi, TL, u), xL: X0, tsc: null, fL: 1, ph: "L", P: 1, note: "冷卻，還沒結晶" }));
      if (X0 < XP) {
        add(1.5, (u) => { const T = lerpT(TL, TP, u); const xl = inv(liqFo, 0, XP, T); return { T, xL: xl, tsc: 0, fL: X0 / xl, ph: `L + ${fo}`, P: 2, note: `鎂橄欖石先結晶${frac ? "（隨即移出）" : ""}，液體沿液相線往 SiO₂ 那邊走，到反應點 P` }; });
        if (!frac) {
          if (X0 <= 0.5 + 1e-9) {
            const f0 = X0 / XP;
            add(1.5, (u) => { const f = f0 * (1 - u); const tsc = f < 1 ? (X0 - f * XP) / (1 - f) : 0; return { T: TP, xL: XP, tsc, fL: f, ph: `L + ${fo} + ${en}`, P: 3, note: `反應點：液體 + 鎂橄欖石 → 頑火輝石，溫度停住${X0 > 0.5 - 1e-9 ? "；液體和鎂橄欖石同時用完，只剩頑火輝石" : "，直到液體用完"}` }; });
            add(1, (u) => ({ T: lerpT(TP, lo, u), xL: null, tsc: X0, fL: 0, ph: solidsTxt, P: X0 > 0.5 - 1e-9 ? 1 : 2, note: "全部固化" }));
          } else {
            const f0 = X0 / XP, f1 = (X0 - 0.5) / (XP - 0.5);
            add(1.5, (u) => { const f = f0 + (f1 - f0) * u; const tsc = (X0 - f * XP) / (1 - f); return { T: TP, xL: XP, tsc, fL: f, ph: `L + ${fo} + ${en}`, P: 3, note: "反應點：鎂橄欖石被液體吃掉（再吸收）變成頑火輝石，鎂橄欖石先用完" }; });
            add(1.5, (u) => { const xl = XP + (XE2 - XP) * u; const T = liqEn(xl); return { T, xL: xl, tsc: 0.5, fL: (X0 - 0.5) / (xl - 0.5), ph: `L + ${en}`, P: 2, note: "頑火輝石繼續結晶，液體沿液相線往共融點 E" }; });
            const fE = (X0 - 0.5) / (XE2 - 0.5);
            add(1.5, (u) => { const f = fE * (1 - u); return { T: TE2, xL: XE2, tsc: f < 1 ? (X0 - f * XE2) / (1 - f) : 0.5, fL: f, ph: `L + ${en} + ${si}`, P: 3, note: "共融點：頑火輝石和矽石一起結晶，直到液體用完" }; });
            add(1, (u) => ({ T: lerpT(TE2, lo, u), xL: null, tsc: X0, fL: 0, ph: solidsTxt, P: 2, note: "全部固化：頑火輝石 + 石英類矽石" }));
          }
        } else {
          // 分化結晶：Fo 被移走，不反應
          const mP = X0 / XP;
          add(1.5, (u) => { const xl = XP + (XE2 - XP) * u; const T = liqEn(xl); return { T, xL: xl, tsc: null, fL: (mP * (XP - 0.5)) / (xl - 0.5), ph: `L + ${en}`, P: 2, note: "鎂橄欖石早被移走，沒有東西可以反應；液體直接跑過 P 點，頑火輝石結晶，往 E 走" }; });
          const fE = (mP * (XP - 0.5)) / (XE2 - 0.5);
          add(1.5, (u) => ({ T: TE2, xL: XE2, tsc: null, fL: fE * (1 - u), ph: `L + ${en} + ${si}`, P: 3, note: "到共融點，頑火輝石 + 矽石一起結晶：即使原本的岩漿落在 Fo + En 區，分化結晶也能產生石英！" }));
        }
      } else if (X0 < XE2) {
        add(1.5, (u) => { const xl = X0 + (XE2 - X0) * u; const T = liqEn(xl); return { T, xL: xl, tsc: 0.5, fL: (X0 - 0.5) / (xl - 0.5), ph: `L + ${en}`, P: 2, note: "頑火輝石先結晶，液體往共融點 E" }; });
        const fE = (X0 - 0.5) / (XE2 - 0.5);
        add(1.5, (u) => { const f = fE * (1 - u); return { T: TE2, xL: XE2, tsc: f < 1 ? (X0 - f * XE2) / (1 - f) : 0.5, fL: f, ph: `L + ${en} + ${si}`, P: 3, note: "共融點：頑火輝石和矽石一起結晶" }; });
        add(1, (u) => ({ T: lerpT(TE2, lo, u), xL: null, tsc: X0, fL: 0, ph: solidsTxt, P: 2, note: "全部固化" }));
      } else {
        add(1.5, (u) => { const xl = X0 + (XE2 - X0) * u; const T = liqSi(xl); return { T, xL: xl, tsc: 1, fL: (1 - X0) / (1 - xl), ph: `L + ${si}`, P: 2, note: "矽石先結晶，液體往共融點 E" }; });
        const fE = (1 - X0) / (1 - XE2);
        add(1.5, (u) => { const f = fE * (1 - u); return { T: TE2, xL: XE2, tsc: f < 1 ? (X0 - f * XE2) / (1 - f) : 1, fL: f, ph: `L + ${en} + ${si}`, P: 3, note: "共融點：頑火輝石和矽石一起結晶" }; });
        add(1, (u) => ({ T: lerpT(TE2, lo, u), xL: null, tsc: X0, fL: 0, ph: solidsTxt, P: 2, note: "全部固化" }));
      }
    } else {
      const frac = proc === "fm";
      add(1, (u) => ({ T: lerpT(lo, X0 < 0.5 ? TP : TE2, u), xL: null, tsc: X0, fL: 0, ph: solidsTxt, P: Math.abs(X0 - 0.5) < 1e-9 ? 1 : 2, note: "加熱，還沒熔" }));
      if (X0 <= 0.5 + 1e-9) {
        const f1 = X0 / XP;
        add(1.5, (u) => { const f = f1 * u; const tsc = (X0 - f * XP) / (1 - f); return { T: TP, xL: XP, tsc, fL: frac ? 0 : f, ph: `${fo} + ${en} + L`, P: 3, note: `不一致熔融：頑火輝石不是熔成同成分的液體，而是分解成鎂橄欖石 + 液體 P${frac ? "（液體隨即移走）" : ""}`, rem: frac ? f : undefined }; });
        if (!frac) {
          add(1.5, (u) => { const T = lerpT(TP, TL, u); const xl = inv(liqFo, 0, XP, T); return { T, xL: xl, tsc: 0, fL: X0 / xl, ph: `${fo} + L`, P: 2, note: "頑火輝石熔完；剩下的鎂橄欖石邊加熱邊熔，液體沿液相線往整體成分走" }; });
          add(1, (u) => ({ T: lerpT(TL, hi, u), xL: X0, tsc: null, fL: 1, ph: "L（全部熔融）", P: 1, note: "全部熔融" }));
        } else {
          add(1.5, (u) => ({ T: lerpT(TP, 1890, u), xL: null, tsc: 0, fL: 0, ph: `只剩 ${fo}`, P: 1, note: "只剩鎂橄欖石，要加熱到它的熔點 1890 °C 才會再熔（液體成分從 P「跳」到純 Fo）", rem: f1 }));
          add(0.6, (u) => ({ T: 1890, xL: 0, tsc: 0, fL: 0, ph: `${fo} + L`, P: 2, note: "鎂橄欖石在 1890 °C 熔融", rem: f1 + (1 - f1) * u }));
        }
      } else {
        const fE = X0 < XE2 ? (X0 - 0.5) / (XE2 - 0.5) : (1 - X0) / (1 - XE2);
        const left = X0 < XE2; // 共融熔融時 SiO₂ 先用完（剩 En）
        add(1.5, (u) => { const f = fE * u; const tsc = f < 1 ? (X0 - f * XE2) / (1 - f) : X0; return { T: TE2, xL: XE2, tsc, fL: frac ? 0 : f, ph: `${en} + ${si} + L`, P: 3, note: `共融點熔融${frac ? "（熔體隨即移走）" : ""}，直到${left ? "矽石" : "頑火輝石"}用完`, rem: frac ? f : undefined }; });
        if (!frac) {
          if (left) {
            if (X0 < XP) {
              add(1.2, (u) => { const xl = XE2 + (XP - XE2) * u; const T = liqEn(xl); return { T, xL: xl, tsc: 0.5, fL: (X0 - 0.5) / (xl - 0.5), ph: `${en} + L`, P: 2, note: "頑火輝石邊加熱邊熔，液體沿液相線往 P 點" }; });
              const fa = (X0 - 0.5) / (XP - 0.5), fb = X0 / XP;
              add(1.2, (u) => { const f = fa + (fb - fa) * u; return { T: TP, xL: XP, tsc: (X0 - f * XP) / (1 - f), fL: f, ph: `${fo} + ${en} + L`, P: 3, note: "P 點：剩下的頑火輝石不一致熔融，分解成鎂橄欖石 + 液體" }; });
              add(1.2, (u) => { const T = lerpT(TP, TL, u); const xl = inv(liqFo, 0, XP, T); return { T, xL: xl, tsc: 0, fL: X0 / xl, ph: `${fo} + L`, P: 2, note: "鎂橄欖石邊加熱邊熔，液體往整體成分走" }; });
            } else {
              add(1.2, (u) => { const xl = XE2 + (X0 - XE2) * u; const T = liqEn(xl); return { T, xL: xl, tsc: 0.5, fL: (X0 - 0.5) / (xl - 0.5), ph: `${en} + L`, P: 2, note: "頑火輝石邊加熱邊熔，液體往整體成分走" }; });
            }
          } else {
            add(1.2, (u) => { const xl = XE2 + (X0 - XE2) * u; const T = liqSi(xl); return { T, xL: xl, tsc: 1, fL: (1 - X0) / (1 - xl), ph: `${si} + L`, P: 2, note: "矽石邊加熱邊熔，液體往整體成分走" }; });
          }
          add(1, (u) => ({ T: lerpT(TL, hi, u), xL: X0, tsc: null, fL: 1, ph: "L（全部熔融）", P: 1, note: "全部熔融" }));
        } else if (left) {
          add(1, (u) => ({ T: lerpT(TE2, TP, u), xL: null, tsc: 0.5, fL: 0, ph: `只剩 ${en}`, P: 1, note: "只剩頑火輝石，加熱到 1557 °C 才熔", rem: fE }));
          const fb = 0.5 / XP;
          add(1.3, (u) => { const r = fb * u; return { T: TP, xL: XP, tsc: (0.5 - r * XP) / (1 - r), fL: 0, ph: `${fo} + ${en} + L`, P: 3, note: "頑火輝石不一致熔融成鎂橄欖石 + 液體 P，液體移走", rem: fE + (1 - fE) * r }; });
          add(1, (u) => ({ T: lerpT(TP, 1890, u), xL: null, tsc: 0, fL: 0, ph: `只剩 ${fo}`, P: 1, note: "只剩鎂橄欖石，加熱到 1890 °C 才熔", rem: fE + (1 - fE) * fb }));
        } else {
          add(1, (u) => ({ T: lerpT(TE2, 1713, u), xL: null, tsc: 1, fL: 0, ph: `只剩 ${si}`, P: 1, note: "只剩矽石，加熱到 1713 °C 才熔", rem: fE }));
        }
      }
    }
  }
  return S;
}

const SYS_INFO: Record<Sys, { nm: string; ends: [string, string]; xl: string; lo: number; hi: number; X0: number; presets: [string, number][] }> = {
  eut: { nm: "一致系統（二元共融）：透輝石–鈣長石", ends: ["Di", "An"], xl: "鈣長石含量（mol %）", lo: 1150, hi: 1650, X0: 0.75, presets: [["X₀ = 75", 0.75], ["b = 80", 0.8], ["70", 0.7], ["30", 0.3]] },
  ss: { nm: "完全固溶體：鈉長石–鈣長石（斜長石）", ends: ["Ab", "An"], xl: "鈣長石含量（mol %）", lo: 1050, hi: 1650, X0: 0.65, presets: [["65", 0.65], ["30", 0.3]] },
  inc: { nm: "不一致系統：鎂橄欖石–SiO₂", ends: ["Fo", "SiO₂"], xl: "SiO₂ 比例（En 在正中間）", lo: 1450, hi: 1950, X0: 0.3, presets: [["f（Fo + En 區）", 0.3], ["a（= En）", 0.5], ["j（En 與 P 之間）", 0.54], ["En 與 E 之間", 0.65], ["E 右邊", 0.85]] },
};

export function BinaryPathDemo({ start = "eut" }: { start?: Sys }) {
  const [sys, setSys] = useState<Sys>(start);
  const [proc, setProc] = useState<Proc>("em");
  const [X0, setX0] = useState(SYS_INFO[start].X0);
  const [s, setS] = useState(0.5);
  const [play, setPlay] = useState(false);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    if (!play) return;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      setS((v) => { const nv = v + dt / 9; if (nv >= 1) { setPlay(false); return 1; } return nv; });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [play]);
  const info = SYS_INFO[sys];
  const segs = useMemo(() => buildSegs(sys, proc, X0), [sys, proc, X0]);
  const totW = segs.reduce((a, g) => a + g.w, 0);
  const at = (sv: number): St => {
    let acc = 0;
    for (const g of segs) {
      if (sv * totW <= acc + g.w + 1e-9) return g.run(Math.max(0, Math.min(1, (sv * totW - acc) / g.w)));
      acc += g.w;
    }
    return segs[segs.length - 1].run(1);
  };
  const st = at(s);
  // 路徑
  const lc: string[] = [], tsc: string[] = [];
  const W = 330, H = 270;
  const A = axis(48, 318, 232, 14, 0, 1, info.lo, info.hi);
  let penL = false, penS = false, lastL: St | null = null;
  for (let k = 0; k <= 240; k++) {
    const sv = (k / 240) * s;
    const q = at(sv);
    if (q.xL !== null) {
      // 液體成分「跳躍」時斷開
      const jump = lastL && lastL.xL !== null && Math.abs(lastL.xL - q.xL) > 0.05;
      lc.push(`${penL && !jump ? "L" : "M"}${A.X(q.xL).toFixed(1)},${A.Y(q.T).toFixed(1)}`);
      penL = true;
      lastL = q;
    } else penL = false;
    if (q.tsc !== null) { tsc.push(`${penS ? "L" : "M"}${A.X(q.tsc).toFixed(1)},${A.Y(q.T).toFixed(1)}`); penS = true; } else penS = false;
  }
  const curve = (f: (x: number) => number, a: number, b: number) => Array.from({ length: 61 }, (_, i) => { const x = a + ((b - a) * i) / 60; return `${i ? "L" : "M"}${A.X(x).toFixed(1)},${A.Y(f(x)).toFixed(1)}`; }).join("");
  const lines: ReactNode[] = [];
  const labels: ReactNode[] = [];
  if (sys === "eut") {
    lines.push(<path key="l1" d={curve(liqDi, 0, E_X)} fill="none" stroke={INK} strokeWidth={2} />, <path key="l2" d={curve(liqAn, E_X, 1)} fill="none" stroke={INK} strokeWidth={2} />, <line key="s" x1={A.X(0)} x2={A.X(1)} y1={A.Y(E_T)} y2={A.Y(E_T)} stroke={INK} strokeWidth={2} />);
    labels.push(<g key="t">{T(A.X(0.5), A.Y(1590), "L", { size: 11, w: 700 })}{T(A.X(0.2), A.Y(1310), "Di + L", { size: 10 })}{T(A.X(0.82), A.Y(1360), "An + L", { size: 10 })}{T(A.X(0.5), A.Y(1210), "Di + An", { size: 10 })}{T(A.X(E_X), A.Y(E_T) + 13, `E ${E_T} °C、${fmt(E_X * 100, 1)}`, { size: 9.5 })}</g>);
  } else if (sys === "ss") {
    lines.push(<path key="l" d={curve(LQ, 0, 1)} fill="none" stroke={INK} strokeWidth={2} />, <path key="s" d={curve(SD, 0, 1)} fill="none" stroke={INK} strokeWidth={2} />);
    labels.push(<g key="t">{T(A.X(0.3), A.Y(1560), "L", { size: 11, w: 700 })}{T(A.X(0.62), A.Y(1180), "斜長石（固溶體）", { size: 10 })}{T(A.X(0.18), A.Y(1310), "液相線", { size: 9.5, a: "end" })}{T(A.X(0.55), A.Y(1270), "固相線", { size: 9.5, a: "start" })}{T(A.X(0), A.Y(1118) + 12, "1118", { size: 9, a: "start" })}{T(A.X(1), A.Y(1553) - 4, "1553", { size: 9, a: "end" })}</g>);
  } else {
    lines.push(<path key="a" d={curve(liqFo, 0, XP)} fill="none" stroke={INK} strokeWidth={2} />, <path key="b" d={curve(liqEn, XP, XE2)} fill="none" stroke={INK} strokeWidth={2} />, <path key="c" d={curve(liqSi, XE2, 1)} fill="none" stroke={INK} strokeWidth={2} />, <line key="d" x1={A.X(0)} x2={A.X(XP)} y1={A.Y(TP)} y2={A.Y(TP)} stroke={INK} strokeWidth={2} />, <line key="e" x1={A.X(0.5)} x2={A.X(1)} y1={A.Y(TE2)} y2={A.Y(TE2)} stroke={INK} strokeWidth={2} />, <line key="f" x1={A.X(0.5)} x2={A.X(0.5)} y1={A.Y(TP)} y2={A.Y(info.lo)} stroke={INK} strokeWidth={2} />);
    labels.push(<g key="t">{T(A.X(0.62), A.Y(1840), "L", { size: 11, w: 700 })}{T(A.X(0.2), A.Y(1700), "Fo + L", { size: 10 })}{T(A.X(0.25), A.Y(1500), "Fo + En", { size: 10 })}{T(A.X(0.75), A.Y(1500), "En + SiO₂", { size: 10 })}{T(A.X(0.9), A.Y(1610), "SiO₂ + L", { size: 9.5 })}{T(A.X(XP) + 3, A.Y(TP) - 6, "P 1557", { size: 9, a: "start" })}{T(A.X(XE2), A.Y(TE2) + 12, "E 1543", { size: 9 })}{T(A.X(0.5), A.Y(info.lo) - 4, "En", { size: 9.5, a: "start" })}{T(A.X(0), A.Y(1890) + 12, "1890", { size: 9, a: "start" })}</g>);
  }
  // 連結線
  let tie: ReactNode = null;
  if (st.xL !== null && st.tsc !== null && Math.abs(st.xL - st.tsc) > 1e-6) tie = <line x1={A.X(st.xL)} x2={A.X(st.tsc)} y1={A.Y(st.T)} y2={A.Y(st.T)} stroke={C.gold} strokeWidth={2.2} strokeDasharray="5 3" />;
  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="二元相圖的熔融與結晶路徑">
      <Marks p="bp" />
      <Frame a={A} xt={[0, 0.2, 0.4, 0.6, 0.8, 1]} yt={sys === "inc" ? [1500, 1600, 1700, 1800, 1900] : [1100, 1200, 1300, 1400, 1500, 1600].filter((t) => t >= info.lo)} xl={info.xl} yl="溫度（°C）" xf={(v) => (sys === "inc" ? (v === 0 ? "Fo" : v === 1 ? "SiO₂" : v === 0.5 ? "" : `${v}`) : `${Math.round(v * 100)}`)} />
      {lines}
      {labels}
      <line x1={A.X(X0)} x2={A.X(X0)} y1={A.Y(info.hi)} y2={A.Y(info.lo)} stroke={INK} strokeOpacity={0.35} strokeDasharray="3 3" />
      <line x1={A.X(0)} x2={A.X(1)} y1={A.Y(st.T)} y2={A.Y(st.T)} stroke={INK} strokeOpacity={0.15} />
      {tie}
      <path d={tsc.join("")} fill="none" stroke={C.rose} strokeWidth={3} />
      <path d={lc.join("")} fill="none" stroke={C.blue} strokeWidth={3} />
      {st.tsc !== null ? <circle cx={A.X(st.tsc)} cy={A.Y(st.T)} r={5.5} fill={C.rose} stroke={INK} /> : null}
      {st.xL !== null ? <circle cx={A.X(st.xL)} cy={A.Y(st.T)} r={5.5} fill={C.blue} stroke={INK} /> : null}
      {T(W - 4, 26, `藍：液體成分　紅：${proc === "fc" && sys === "ss" ? "剛析出的晶體" : "總固體成分"}`, { size: 9.5, a: "end" })}
    </svg>
  );
  const F = 3 - st.P;
  const lever = sys !== "inc" && (proc === "em" || proc === "ec") && st.fL !== null && st.fL > 0 && st.fL < 1 ? `液體 ${fmt(st.fL * 100, 1)} %、固體 ${fmt((1 - st.fL) * 100, 1)} %` : null;
  return (
    <Shell title="互動：二元相圖上的熔融與結晶" sub="選系統、過程和起始成分，拉進度（或按播放）看液體與固體成分怎麼走" svg={svg}>
      <Btns small opts={[["eut", "共融 Di–An"], ["ss", "固溶體 Ab–An"], ["inc", "不一致 Fo–SiO₂"]]} value={sys} onChange={(v) => { setSys(v); setX0(SYS_INFO[v].X0); setS(0); }} />
      <Btns small opts={[["em", "平衡熔融"], ["fm", "分化熔融"], ["ec", "平衡結晶"], ["fc", "分化結晶"]]} value={proc} onChange={(v) => { setProc(v); setS(0); }} />
      <div className="ix-btns">
        {info.presets.map(([nm, v]) => <button key={nm} type="button" className="ix-btn" aria-pressed={Math.abs(X0 - v) < 1e-9} onClick={() => { setX0(v); setS(0); }} style={{ fontSize: "0.78rem", padding: "0.15rem 0.45rem" }}>{nm}</button>)}
      </div>
      <Slider label="起始成分 X₀" value={X0} show={sys === "inc" ? fmt(X0, 2) : `${fmt(X0 * 100)} % An`} min={0.04} max={0.96} step={0.01} onChange={(v) => { setX0(v); }} />
      <Slider label="進度" value={s} show={`${fmt(st.T)} °C`} min={0} max={1} step={0.002} onChange={(v) => { setPlay(false); setS(v); }} />
      <div className="ix-btns">
        <button type="button" className="ix-btn" onClick={() => { if (s >= 1) setS(0); setPlay(!play); }}>{play ? "❚❚ 暫停" : "▶ 播放"}</button>
      </div>
      <div className="ix-readout">
        <b>{st.ph}</b>　P = {st.P}，F = C − P + 1 = 2 − {st.P} + 1 = <b>{F}</b>
        {st.xL !== null ? <><br />液體成分：{sys === "inc" ? fmt(st.xL, 2) : `${fmt(st.xL * 100, 1)} % An`}</> : null}
        {st.tsc !== null ? <><br />{proc === "fc" && sys === "ss" ? "剛析出的晶體" : "總固體成分"}：{sys === "inc" ? fmt(st.tsc, 2) : `${fmt(st.tsc * 100, 1)} % An`}</> : null}
        {lever ? <><br />槓桿定律：{lever}</> : null}
        {st.rem !== undefined && (proc === "fm" || proc === "fc") ? <><br />已移出：{fmt(st.rem * 100, 1)} %（{proc === "fm" ? "熔體" : "晶體"}）</> : null}
        <br />{st.note}
      </div>
      <div className="ix-note">
        {info.nm}。等壓（1 atm）所以相律寫成 F = C − P + 1。平衡過程：固體和液體一直保持接觸、反應；分化過程：新生成的熔體（或晶體）一出現就被移走，不再參與反應。{sys === "inc" ? "這張圖投影片註明「不照比例，不能用槓桿定律算百分比」，所以這裡不顯示百分比。" : "曲線依投影片的圖讀值，是示意。"}
      </div>
    </Shell>
  );
}

/* ═════════════ 三成分共融：透輝石–鈣長石–鎂橄欖石 ═════════════ */

type Tri = [number, number, number]; // Di, An, Fo
const TRI_E: Tri = [0.455, 0.441, 0.104];
const B_DA: Tri = [0.6, 0.4, 0];
const B_DF: Tri = [0.88, 0, 0.12];
const B_AF: Tri = [0, 0.637, 0.363];

export function TernaryPathDemo() {
  const [X, setX] = useState<Tri>([0.31, 0.08, 0.61]);
  const W = 320, H = 290;
  const P = (t: Tri): [number, number] => [40 + 240 * (t[2] + t[1] / 2), 262 - 240 * (Math.sqrt(3) / 2) * t[1]];
  const fromXY = (x: number, y: number): Tri | null => {
    const an = (262 - y) / (240 * (Math.sqrt(3) / 2));
    const fo = (x - 40) / 240 - an / 2;
    const di = 1 - an - fo;
    if (an < 0.005 || fo < 0.005 || di < 0.005) return null;
    return [di, an, fo];
  };
  const apex: Record<string, Tri> = { Di: [1, 0, 0], An: [0, 1, 0], Fo: [0, 0, 1] };
  const fields: [string, Tri[]][] = [["Di", [apex.Di, B_DA, TRI_E, B_DF]], ["An", [apex.An, B_AF, TRI_E, B_DA]], ["Fo", [apex.Fo, B_DF, TRI_E, B_AF]]];
  const pX = P(X);
  const field = fields.find(([, poly]) => inPoly(pX, poly.map(P)))?.[0] ?? "Fo";
  const cot: Record<string, [Tri, Tri, string]> = { "Di|An": [B_DA, TRI_E, "An"], "Di|Fo": [B_DF, TRI_E, "Fo"], "An|Fo": [B_AF, TRI_E, "Fo"] };
  // 液體從頂點往外直線前進，直到碰到邊界
  const ap = P(apex[field]);
  const dir = [pX[0] - ap[0], pX[1] - ap[1]];
  let hit: { pt: [number, number]; other: string; t: number } | null = null;
  for (const [key, [a, b]] of Object.entries(cot)) {
    if (!key.includes(field)) continue;
    const A2 = P(a), B2 = P(b);
    const ex = B2[0] - A2[0], ey = B2[1] - A2[1];
    const den = dir[0] * ey - dir[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((A2[0] - pX[0]) * ey - (A2[1] - pX[1]) * ex) / den;
    const u = ((A2[0] - pX[0]) * dir[1] - (A2[1] - pX[1]) * dir[0]) / den;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && (!hit || t < hit.t)) hit = { pt: [pX[0] + t * dir[0], pX[1] + t * dir[1]], other: key.replace(field, "").replace("|", ""), t };
  }
  const pE = P(TRI_E);
  const nm: Record<string, string> = { Di: "透輝石", An: "鈣長石", Fo: "鎂橄欖石" };
  // TSC：第二段時，液體–整體成分連線延長和兩固相邊的交點
  let tscEdge: [number, number] | null = null;
  if (hit) {
    const other = hit.other;
    const a1 = P(apex[field]), a2 = P(apex[other]);
    const d2 = [pX[0] - pE[0], pX[1] - pE[1]];
    const ex = a2[0] - a1[0], ey = a2[1] - a1[1];
    const den = d2[0] * ey - d2[1] * ex;
    if (Math.abs(den) > 1e-9) {
      const t = ((a1[0] - pE[0]) * ey - (a1[1] - pE[1]) * ex) / den;
      tscEdge = [pE[0] + t * d2[0], pE[1] + t * d2[1]];
    }
  }
  const fLiq1 = hit ? Math.hypot(pX[0] - ap[0], pX[1] - ap[1]) / Math.hypot(hit.pt[0] - ap[0], hit.pt[1] - ap[1]) : 1;
  const fLiqE = tscEdge ? Math.hypot(pX[0] - tscEdge[0], pX[1] - tscEdge[1]) / Math.hypot(pE[0] - tscEdge[0], pE[1] - tscEdge[1]) : 0;
  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const [x, y] = svgPoint(e, W, H);
    const t = fromXY(x, y);
    if (t) setX(t);
  };
  const pc = (v: number) => `${fmt(v * 100)}`;
  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="透輝石–鈣長石–鎂橄欖石三成分相圖" onClick={click} style={{ cursor: "crosshair" }}>
      <Marks p="tp" />
      <polygon points={[apex.Di, apex.An, apex.Fo].map((t) => P(t).join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={1.8} />
      {fields.map(([k, poly], i) => <polygon key={k} points={poly.map((t) => P(t).join(",")).join(" ")} fill={[C.teal, C.gold, C.orange][i]} fillOpacity={k === field ? 0.16 : 0.06} />)}
      {Object.values(cot).map(([a, b], i) => <line key={i} x1={P(a)[0]} y1={P(a)[1]} x2={P(b)[0]} y2={P(b)[1]} stroke={INK} strokeWidth={2} />)}
      <circle cx={pE[0]} cy={pE[1]} r={4} fill={INK} />
      {T(pE[0] - 6, pE[1] - 7, "e", { size: 11, w: 800, a: "end" })}
      {T(P(apex.Di)[0], P(apex.Di)[1] + 16, "Di 透輝石 1392", { size: 10, a: "start" })}
      {T(P(apex.Fo)[0], P(apex.Fo)[1] + 16, "Fo 鎂橄欖石 1890", { size: 10, a: "end" })}
      {T(P(apex.An)[0], P(apex.An)[1] - 6, "An 鈣長石 1553", { size: 10 })}
      {T(P([0.12, 0.32, 0.56])[0], P([0.12, 0.32, 0.56])[1], "Fo 區", { size: 10, w: 700 })}
      {T(P([0.18, 0.72, 0.1])[0], P([0.18, 0.72, 0.1])[1], "An 區", { size: 10, w: 700 })}
      {T(P([0.86, 0.1, 0.04])[0], P([0.86, 0.1, 0.04])[1], "Di 區", { size: 10, w: 700 })}
      {hit ? (
        <g>
          <line x1={ap[0]} y1={ap[1]} x2={pX[0]} y2={pX[1]} stroke={INK} strokeOpacity={0.3} strokeDasharray="3 3" />
          <line x1={pX[0]} y1={pX[1]} x2={hit.pt[0]} y2={hit.pt[1]} stroke={C.blue} strokeWidth={2.6} markerEnd="url(#tp-b)" />
          <line x1={hit.pt[0]} y1={hit.pt[1]} x2={pE[0]} y2={pE[1]} stroke={C.blue} strokeWidth={2.6} markerEnd="url(#tp-b)" />
          {tscEdge ? <polyline points={`${ap[0]},${ap[1]} ${tscEdge[0]},${tscEdge[1]} ${pX[0]},${pX[1]}`} fill="none" stroke={C.rose} strokeWidth={2.4} strokeDasharray="6 3" /> : null}
          <circle cx={hit.pt[0]} cy={hit.pt[1]} r={3.6} fill={C.blue} />
          {T(hit.pt[0] - 6, hit.pt[1] + 4, "h", { size: 11, w: 800, a: "end" })}
        </g>
      ) : null}
      <circle cx={pX[0]} cy={pX[1]} r={5.5} fill={C.gold} stroke={INK} />
      {T(pX[0] + 8, pX[1] - 6, "a", { size: 11, w: 800, a: "start" })}
    </svg>
  );
  return (
    <Shell title="互動：三成分共融的平衡結晶" sub="點三角形裡任一個起始成分 a（投影片隱藏頁 p.50–53）" svg={svg}>
      <div className="ix-readout">
        起始成分 a：Di {pc(X[0])}、An {pc(X[1])}、Fo {pc(X[2])}（wt %）
        <br />① 落在 <b>{nm[field]}</b> 的初晶區 → 先結晶 <b>{nm[field]}</b>，液體成分沿「頂點 → a」的延長線往外走（藍）
        {hit ? <><br />② 碰到 {nm[field]}–{nm[hit.other]} 的共結線（h，液體剩約 {fmt(fLiq1 * 100)} %）→ 兩種一起結晶，液體沿共結線往 e 走</> : null}
        <br />③ 到三相共融點 e（約 1270 °C）：透輝石 + 鈣長石 + 鎂橄欖石一起結晶{tscEdge ? `，液體剩約 ${fmt(fLiqE * 100)} %` : ""}，溫度停住直到液體用完
        <br />最後的岩石 = 三種礦物，比例就是 a 的成分
      </div>
      <div className="ix-note">
        紅虛線是總固體成分（TSC）：先停在頂點（只有一種礦物），再沿兩種礦物的那條邊移動，最後在 e 點結晶時往 a 走，液體用完時剛好到 a。等壓時 C = 3，F = C − P + 1：只有液體 F = 3、一種礦物 + 液體 F = 2、共結線上 F = 1、e 點 F = 0。投影片 p.53 的溫度：1750 液體、1700 開始出鎂橄欖石、1300 加入透輝石、1250 加入鈣長石，低於 1250 全部固化。圖的邊界位置依投影片示意。
      </div>
    </Shell>
  );
}
