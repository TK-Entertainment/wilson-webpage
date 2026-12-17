"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import "./notes.css";
import { Fig } from "./Figs";
import { INK, C, fmt, halo, Marks } from "./ggKit";
import { PGS, SYS_NAME, gen, elements, stereo, greatCircle, rot, roi, CZ, CELLS, orbit, polyhedron, view, dot, cross, add, sc, len, unit, H3 } from "./crystKit";
import type { V, M, SysKey, Cell } from "./crystKit";

// 礦物學 L12（外部對稱）、L13（Miller 指數與晶型）的互動圖與示意圖。全部自繪。

// 圖裡用到 sin、cos：Node 和瀏覽器算出的最後一位小數可能不同，SSR 時先放空白，掛載後才畫，避免 hydration 不一致
function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

function Shell({ title, sub, svg, children }: { title: string; sub: string; svg: ReactNode; children: ReactNode }) {
  const mounted = useMounted();
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>{title}</b>
        <span>{sub}</span>
      </figcaption>
      <div className="ix-body">
        <div>{mounted ? svg : <div style={{ aspectRatio: "1 / 0.95" }} />}</div>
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
/** 指數：負號寫成上橫線 */
const bar = (k: number) => (k < 0 ? `${-k}̄` : `${k}`);
const idx = (v: number[]) => v.map(bar).join("");

/* ═════════════ 共用：赤平投影上的對稱要素符號 ═════════════ */

function AxisGlyph({ n, isBar, x, y, s = 7, ang = 0 }: { n: number; isBar: boolean; x: number; y: number; s?: number; ang?: number }) {
  const card = "hsl(var(--card))";
  const ngon = (k: number, r: number, rot0: number) => Array.from({ length: k }, (_, i) => {
    const t = rot0 + (2 * Math.PI * i) / k;
    return `${(x + r * Math.cos(t)).toFixed(1)},${(y + r * Math.sin(t)).toFixed(1)}`;
  }).join(" ");
  if (n === 2) return <ellipse cx={x} cy={y} rx={s * 0.42} ry={s} transform={`rotate(${ang} ${x} ${y})`} fill={INK} />;
  if (n === 3) return (
    <g>
      <polygon points={ngon(3, s * 1.05, -Math.PI / 2)} fill={INK} />
      {isBar ? <circle cx={x} cy={y + 1} r={s * 0.3} fill={card} /> : null}
    </g>
  );
  if (n === 4) return isBar ? (
    <g>
      <rect x={x - s * 0.85} y={y - s * 0.85} width={s * 1.7} height={s * 1.7} fill={card} stroke={INK} strokeWidth={1.4} />
      <ellipse cx={x} cy={y} rx={s * 0.32} ry={s * 0.72} fill={INK} />
    </g>
  ) : <rect x={x - s * 0.8} y={y - s * 0.8} width={s * 1.6} height={s * 1.6} fill={INK} />;
  if (n === 6) return isBar ? (
    <g>
      <polygon points={ngon(6, s * 1.05, 0)} fill={card} stroke={INK} strokeWidth={1.4} />
      <polygon points={ngon(3, s * 0.62, -Math.PI / 2)} fill={INK} />
    </g>
  ) : <polygon points={ngon(6, s, 0)} fill={INK} />;
  return null;
}

const AXLAB: Record<SysKey, [V, string][]> = {
  tri: [[[0, -1, 0], "a"], [[1, 0, 0], "b"]],
  mono: [[[0, -1, 0], "a"], [[1, 0, 0], "b"]],
  orth: [[[0, -1, 0], "a"], [[1, 0, 0], "b"]],
  tet: [[[0, -1, 0], "a₁"], [[1, 0, 0], "a₂"]],
  iso: [[[0, -1, 0], "a₁"], [[1, 0, 0], "a₂"]],
  hex: [[[Math.cos((240 * Math.PI) / 180), Math.sin((240 * Math.PI) / 180), 0], "a₁"], [[1, 0, 0], "a₂"], [[Math.cos((120 * Math.PI) / 180), Math.sin((120 * Math.PI) / 180), 0], "a₃"]],
  trig: [[[Math.cos((240 * Math.PI) / 180), Math.sin((240 * Math.PI) / 180), 0], "a₁"], [[1, 0, 0], "a₂"], [[Math.cos((120 * Math.PI) / 180), Math.sin((120 * Math.PI) / 180), 0], "a₃"]],
};

/** 一張赤平投影：一般晶型的極點 + 對稱要素 */
function Stereogram({ G, sys, cx, cy, R, pole, showElems = true, labels = true }: { G: M[]; sys: SysKey; cx: number; cy: number; R: number; pole: V; showElems?: boolean; labels?: boolean }) {
  const el = elements(G);
  const horizM = el.mirrors.some((m) => Math.abs(Math.abs(m[2]) - 1) < 1e-6);
  const pts = orbit(G, pole).map(stereo);
  // 上下重疊的點畫成 ⊙
  const items: ReactNode[] = [];
  pts.forEach((p, i) => {
    const X = cx + R * p.x, Y = cy - R * p.y;
    items.push(p.up ? <circle key={`p${i}`} cx={X} cy={Y} r={3.3} fill={INK} /> : <circle key={`p${i}`} cx={X} cy={Y} r={5} fill="none" stroke={INK} strokeWidth={1.3} />);
  });
  const glyphs: ReactNode[] = [];
  if (showElems)
    el.axes.forEach((a, i) => {
      const d = a.dir;
      if (Math.abs(d[2]) > 1 - 1e-6) { glyphs.push(<AxisGlyph key={`a${i}`} n={a.n} isBar={a.bar} x={cx} y={cy} s={8} />); return; }
      if (Math.abs(d[2]) < 1e-6) {
        const ang = (-Math.atan2(d[1], d[0]) * 180) / Math.PI + 90;
        [1, -1].forEach((sg) => glyphs.push(<AxisGlyph key={`a${i}${sg}`} n={a.n} isBar={a.bar} x={cx + sg * (R + 9) * d[0]} y={cy - sg * (R + 9) * d[1]} s={6.5} ang={ang} />));
        return;
      }
      const s = stereo(d);
      glyphs.push(<AxisGlyph key={`a${i}`} n={a.n} isBar={a.bar} x={cx + R * s.x} y={cy - R * s.y} s={6.5} />);
    });
  return (
    <g>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK} strokeWidth={horizM ? 2.2 : 1.3} strokeDasharray={horizM ? undefined : "5 4"} />
      {labels
        ? AXLAB[sys].map(([d, nm]) => (
            <g key={nm}>
              <line x1={cx - R * d[0]} y1={cy + R * d[1]} x2={cx + R * d[0]} y2={cy - R * d[1]} stroke={INK} strokeOpacity={0.35} strokeDasharray="3 4" />
              {T(cx + (R + 24) * d[0], cy - (R + 24) * d[1] + 4, nm, { size: 11, w: 700 })}
            </g>
          ))
        : null}
      {showElems ? el.mirrors.filter((m) => Math.abs(Math.abs(m[2]) - 1) > 1e-6).map((m, i) => <path key={`m${i}`} d={greatCircle(m, cx, cy, R)} fill="none" stroke={C.orange} strokeWidth={2.2} />) : null}
      {items}
      {glyphs}
    </g>
  );
}

/* ═════════════ L12：旋反軸一步一步 ═════════════ */

export function RotoinversionDemo() {
  const [n, setN] = useState(4);
  const [mode, setMode] = useState<"rot" | "roi">("roi");
  const [step, setStep] = useState(99);
  const op = mode === "rot" ? rot(CZ, n) : roi(CZ, n);
  const start: V = unit([Math.sin(0.8) * Math.cos(0.5), Math.sin(0.8) * Math.sin(0.5), Math.cos(0.8)]);
  const seq: V[] = [start];
  for (let k = 0; k < 12; k++) {
    const nx = (([a, b, c]) => [op[0] * a + op[1] * b + op[2] * c, op[3] * a + op[4] * b + op[5] * c, op[6] * a + op[7] * b + op[8] * c] as V)(seq[seq.length - 1]);
    if (seq.some((p) => len(add(p, sc(nx, -1))) < 1e-6)) break;
    seq.push(nx);
  }
  const total = seq.length;
  const shown = Math.min(step, total);
  const cx = 150, cy = 140, R = 112;
  const P = (v: V) => { const s = stereo(v); return { x: cx + R * s.x, y: cy - R * s.y, up: s.up }; };
  const G = gen([op]);
  const el = elements(G);
  const sym = mode === "rot" ? `${n}` : `${n}̄`;
  const eq: Record<string, string> = {
    "1": "1 次軸：轉 360° 回到原處，等於什麼都沒做（每個晶體都有）",
    "2": "2 次軸：轉 180° 重複 2 次",
    "3": "3 次軸：轉 120° 重複 3 次",
    "4": "4 次軸：轉 90° 重複 4 次",
    "6": "6 次軸：轉 60° 重複 6 次",
    "1̄": "1̄ = 對稱中心 i：轉 360°（等於沒轉）再穿過中心倒反，只產生 1 個新的像，在對面的下半球",
    "2̄": "2̄ = 垂直於軸的鏡面 m：轉 180° 再倒反，像落在原點正下方，上下重疊（投影成 ⊙），就是一面水平鏡面",
    "3̄": "3̄ = 3 次軸 + 對稱中心 i：上下半球各 3 個、錯開 60°，共 6 個像",
    "4̄": "4̄：上下半球交替、錯開 90°，共 4 個像；它本身包含一根 2 次軸，但沒有 4 次旋轉軸，也沒有對稱中心——4̄ 是唯一「不能拆成別的要素」的旋反軸",
    "6̄": "6̄ = 3/m（3 次軸 + 垂直它的鏡面）：上下重疊的 ⊙ 有 3 組，共 6 個像",
  };
  const svg = (
    <svg viewBox="0 0 300 290" className="ix-svg" role="img" aria-label="旋轉軸與旋反軸的赤平投影">
      <Marks p="ro" />
      <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK} strokeWidth={el.mirrors.length ? 2.4 : 1.3} strokeDasharray={el.mirrors.length ? undefined : "5 4"} />
      {el.axes.map((a, i) => <AxisGlyph key={i} n={a.n} isBar={a.bar} x={cx} y={cy} s={9} />)}
      {el.center && !el.axes.length ? <circle cx={cx} cy={cy} r={3} fill="none" stroke={INK} strokeWidth={1.5} /> : null}
      {seq.slice(0, shown).map((v, i) => {
        const p = P(v);
        const q = i ? P(seq[i - 1]) : null;
        return (
          <g key={i}>
            {q ? <line x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={C.teal} strokeWidth={1.3} strokeDasharray="4 3" markerEnd="url(#ro-t)" /> : null}
            {p.up ? <circle cx={p.x} cy={p.y} r={4.2} fill={i === shown - 1 ? C.orange : INK} /> : <circle cx={p.x} cy={p.y} r={6.5} fill="none" stroke={i === shown - 1 ? C.orange : INK} strokeWidth={1.8} />}
            {T(p.x + (p.up ? 9 : 11), p.y - 6, String.fromCharCode(65 + i), { size: 11, w: 800 })}
          </g>
        );
      })}
      {T(cx, 282, "● 上半球　○ 下半球　虛線箭頭＝下一步", { size: 10 })}
    </svg>
  );
  return (
    <Shell title="互動：旋轉軸 n 與旋反軸 n̄" sub="從 A 開始，每一步：繞 c 轉 360°/n，旋反再穿過中心倒反" svg={svg}>
      <Btns opts={[[1, "1"], [2, "2"], [3, "3"], [4, "4"], [6, "6"]]} value={n} onChange={(v) => { setN(v); setStep(99); }} />
      <Btns opts={[["rot", "旋轉 n"], ["roi", "旋反 n̄（轉＋倒反）"]]} value={mode} onChange={(v) => { setMode(v); setStep(99); }} />
      <Slider label="做到第幾個像" value={Math.min(step, total)} show={`${shown} / ${total}`} min={1} max={total} step={1} onChange={setStep} />
      <div className="ix-readout">
        <b>{sym}</b>：每步轉 {fmt(360 / n)}°{mode === "roi" ? "，再倒反" : ""}，共 <b>{total}</b> 個像
        <br />{eq[sym]}
        <br />對稱內容：{el.content}
      </div>
      <div className="ix-note">
        倒反（inversion）是把每一點穿過中心送到對面等距離的地方，上半球變下半球、右手變左手。旋反軸是兩個動作「合起來」才算一次操作，單獨轉或單獨倒反都不一定是對稱。投影片 p.30–35 的「每個逗點沿緯度轉 n 度，再通過中心找到對應的點」就是這張圖。
      </div>
    </Shell>
  );
}

/* ═════════════ L12：布拉維法則 ═════════════ */

const ROWS: [string, [number, number]][] = [
  ["AB", [1, 0]],
  ["AC", [1, 1]],
  ["AD", [3, 2]],
  ["AE", [2, 1]],
  ["AF", [3, 1]],
  ["自選", [0, 0]],
];

export function BravaisLawDemo() {
  const [pick, setPick] = useState("AE");
  const [uu, setUu] = useState(4);
  const [vv, setVv] = useState(1);
  const [u, v] = pick === "自選" ? [uu, vv] : ROWS.find((r) => r[0] === pick)![1];
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const k = g(u, v) || 1;
  const U = u / k, Vv = v / k;
  const N = 6;
  const sp = Math.hypot(U, Vv); // 列上相鄰節點的距離
  const d = 1 / sp; // 平行列之間的距離（單位格子面積 1）
  const inBox = Math.floor(N / Math.max(U, Vv)) + 1;
  const ang = (Math.atan2(Vv, U) * 180) / Math.PI;
  const dms = (x: number) => { const D = Math.floor(x + 1e-9); const m = Math.round((x - D) * 60); return `${D}°${m ? `${m}′` : ""}`; };
  const s = 38, ox = 26, oy = 262;
  const X = (i: number) => ox + i * s, Y = (j: number) => oy - j * s;
  // 平行列：U y − V x = c，c 為整數
  const fam: ReactNode[] = [];
  for (let c = -N * 4; c <= N * 4; c++) {
    // 解出和方框 [0,N]×[0,N] 的交點
    const pts: [number, number][] = [];
    const add2 = (x: number, y: number) => { if (x >= -1e-9 && x <= N + 1e-9 && y >= -1e-9 && y <= N + 1e-9 && !pts.some((p) => Math.abs(p[0] - x) < 1e-6 && Math.abs(p[1] - y) < 1e-6)) pts.push([x, y]); };
    if (U) { add2(0, c / U); add2(N, (c + Vv * N) / U); }
    if (Vv) { add2(-c / Vv, 0); add2((U * N - c) / Vv, N); }
    if (pts.length >= 2) fam.push(<line key={c} x1={X(pts[0][0])} y1={Y(pts[0][1])} x2={X(pts[1][0])} y2={Y(pts[1][1])} stroke={c === 0 ? C.orange : C.teal} strokeWidth={c === 0 ? 3 : 1} strokeOpacity={c === 0 ? 1 : 0.55} />);
  }
  const ranking = ROWS.slice(0, 5).map(([nm, [a, b]]) => [nm, Math.hypot(a, b)] as [string, number]).sort((p, q) => p[1] - q[1]);
  const svg = (
    <svg viewBox="0 0 280 290" className="ix-svg" role="img" aria-label="二維晶格中不同方向的格點列">
      {fam}
      {Array.from({ length: (N + 1) * (N + 1) }, (_, i) => {
        const a = i % (N + 1), b = Math.floor(i / (N + 1));
        const on = U * b - Vv * a === 0;
        return <circle key={i} cx={X(a)} cy={Y(b)} r={on ? 4.6 : 2.8} fill={on ? C.orange : INK} />;
      })}
      {T(X(0) - 10, Y(0) + 4, "A", { size: 12, w: 800 })}
      {T(X(N) + 2, 284, `方向 [${U}${Vv}]，和 AB 夾 ${dms(ang)}`, { size: 10.5, a: "end", w: 700 })}
    </svg>
  );
  return (
    <Shell title="互動：布拉維法則——格點越密的面越常見" sub="二維方格，從 A 出發的格點列（就是晶面的邊）" svg={svg}>
      <Btns opts={ROWS.map(([nm]) => [nm, nm] as [string, string])} value={pick} onChange={setPick} />
      {pick === "自選" ? (
        <>
          <Slider label="往右走幾格 u" value={uu} show={`${uu}`} min={0} max={6} step={1} onChange={(x) => setUu(x || (vv ? 0 : 1))} />
          <Slider label="往上走幾格 v" value={vv} show={`${vv}`} min={0} max={6} step={1} onChange={(x) => setVv(x || (uu ? 0 : 1))} />
        </>
      ) : null}
      <div className="ix-readout">
        方框（6 × 6 格）內這條列上的格點：<b>{inBox}</b> 個
        <br />列上相鄰格點距離：<b>{fmt(sp, 3)}</b> 格 → 線密度 <b>{fmt(1 / sp, 3)}</b>
        <br />相鄰兩條平行列（藍線）的間距：<b>{fmt(d, 3)}</b> 格
      </div>
      <div className="ix-note">
        投影片 p.12 的五條：AB（7 點）、AC 45°（7 點）、AD 33°41′（3 點）、AE 26°34′（4 點）、AF 18°26′（3 點）。格點越密的列，平行列之間的距離越大（密度 × 間距 = 每格面積，固定），列和列之間的鍵越少、越弱，晶體最容易沿這種面停止生長，所以最常出現成晶面。這五條由密到疏：{ranking.map(([nm]) => nm).join(" ＞ ")}（AB、AC 方向上 7 點，但 AC 的點距是 √2 倍，比 AB 疏）。
      </div>
    </Shell>
  );
}

/* ═════════════ L12、L14：32 點群圖鑑 ═════════════ */

const SYS_ORDER: [SysKey, string][] = [["tri", "三斜"], ["mono", "單斜"], ["orth", "斜方"], ["tet", "正方"], ["trig", "三方"], ["hex", "六方"], ["iso", "等軸"]];

/** 依投影片 L13 p.34 的流程判斷晶系 */
function flow(G: M[]): { path: string; sys: string } {
  const el = elements(G);
  const has = (lab: string) => el.axes.some((a) => a.label === lab);
  const n3 = el.axes.filter((a) => a.n === 3 || (a.n === 6 && a.bar)).length;
  const nA2 = el.axes.filter((a) => a.label === "A2").length;
  const steps: string[] = [];
  steps.push(`有 6 次軸？${has("A6") ? "是" : "否"}`);
  if (has("A6")) return { path: steps.join(" → "), sys: "六方" };
  steps.push(`至少一條 3 次軸？${n3 ? "是" : "否"}`);
  if (n3) {
    steps.push(`不只一條？${n3 > 1 ? "是" : "否"}`);
    return { path: steps.join(" → "), sys: n3 > 1 ? "等軸" : "菱面體（三方）" };
  }
  steps.push(`只有一條 4 次軸？${has("A4") ? "是" : "否"}`);
  if (has("A4")) return { path: steps.join(" → "), sys: "正方" };
  steps.push(`三條互相垂直的 2 次軸？${nA2 >= 3 ? "是" : "否"}`);
  if (nA2 >= 3) return { path: steps.join(" → "), sys: "斜方" };
  const one2 = nA2 >= 1 || has("Ā4");
  steps.push(`有一條 2 次軸？${one2 ? "是" : "否"}`);
  if (one2) {
    if (has("Ā4")) { steps.push("有 4̄ 軸"); return { path: steps.join(" → "), sys: "正方" }; }
    if (el.mirrors.length >= 2) { steps.push("有兩面互相垂直、平行 2 次軸的鏡面"); return { path: steps.join(" → "), sys: "斜方" }; }
    steps.push("沒有 4̄、也沒有平行 2 次軸的鏡面");
    return { path: steps.join(" → "), sys: "單斜" };
  }
  steps.push(`有鏡面？${el.mirrors.length ? "是" : "否"}`);
  return { path: steps.join(" → "), sys: el.mirrors.length ? "單斜" : "三斜" };
}

export function PointGroupAtlasDemo({ start = "m-3m" }: { start?: string }) {
  const [id, setId] = useState(start);
  const [only19, setOnly19] = useState(false);
  const pg = PGS.find((p) => p.id === id)!;
  const G = useMemo(() => gen(pg.gens), [pg]);
  const el = elements(G);
  const f = flow(G);
  const pole: V = unit([Math.sin(0.61) * Math.cos(0.26), Math.sin(0.61) * Math.sin(0.26), Math.cos(0.61)]);
  const sysOf = pg.sys;
  const list = PGS.filter((p) => p.sys === sysOf && (!only19 || p.common));
  const svg = (
    <svg viewBox="0 0 300 300" className="ix-svg" role="img" aria-label={`點群 ${pg.full} 的赤平投影`}>
      <Stereogram G={G} sys={sysOf} cx={150} cy={145} R={108} pole={pole} />
      {T(150, 292, "● 上半球的面　○ 下半球的面　橘線＝鏡面", { size: 10 })}
    </svg>
  );
  return (
    <Shell title="互動：32 點群（晶族）圖鑑" sub="一般晶型 {hkl} 的極點與對稱要素，全部由對稱操作實際算出來" svg={svg}>
      <Btns small opts={SYS_ORDER.map(([k, n]) => [k, n] as [SysKey, string])} value={sysOf} onChange={(k) => { const first = PGS.filter((p) => p.sys === k && (!only19 || p.common)).slice(-1)[0] ?? PGS.find((p) => p.sys === k)!; setId(first.id); }} />
      <div className="ix-btns">
        {list.map((p) => (
          <button key={p.id} type="button" className="ix-btn" aria-pressed={p.id === id} onClick={() => setId(p.id)} style={{ fontSize: "0.85rem", padding: "0.15rem 0.5rem", fontWeight: p.common ? 900 : 500 }}>{p.full}</button>
        ))}
      </div>
      <Btns small opts={[[0, "32 個全看"], [1, "只看常見 19 個（粗體）"]]} value={only19 ? 1 : 0} onChange={(v) => setOnly19(v === 1)} />
      <div className="ix-readout">
        <b>{pg.full}</b>（簡寫 {pg.short}）｜{SYS_NAME[pg.sys]}{pg.holo ? "｜全面體（該晶系對稱最高）" : ""}
        <br />對稱內容：<b>{el.content}</b>
        <br />一般晶型：<b>{pg.form}</b>（{pg.formEn}），<b>{el.order}</b> 個面
        <br />對稱中心：{el.center ? "有" : "沒有"}
        <br />例：{pg.ex}
      </div>
      <div className="ix-note">
        判斷流程（L13 p.34）：{f.path} → <b>{f.sys}</b>
        {pg.id === "-6" || pg.id === "-6m2" ? "（6̄ = 3/m 用的是六方晶格，課本歸在六方晶系；流程圖只看旋轉軸，所以把它放到三方那一支）" : ""}
        。一般晶型的面數 = 點群的操作數（階數），所以 4/m 3̄ 2/m 的六八面體有 48 面、1 只有 1 面（單面）。
      </div>
    </Shell>
  );
}

/* ═════════════ L12：六大晶系的晶軸 ═════════════ */

export function CrystalAxesFig() {
  const panels: { t: string; c1: string; c2: string; ax: [number, number, string, boolean?][] }[] = [
    { t: "三斜 Triclinic", c1: "a ≠ b ≠ c", c2: "α ≠ β ≠ γ ≠ 90°", ax: [[-26, 28, "+a"], [52, 8, "+b"], [6, -52, "+c"]] },
    { t: "單斜 Monoclinic", c1: "a ≠ b ≠ c", c2: "α = γ = 90°，β > 90°", ax: [[-22, 32, "+a"], [55, 0, "+b"], [0, -52, "+c"]] },
    { t: "斜方 Orthorhombic", c1: "a ≠ b ≠ c", c2: "α = β = γ = 90°", ax: [[-30, 26, "+a"], [55, 0, "+b"], [0, -52, "+c"]] },
    { t: "正方 Tetragonal", c1: "a₁ = a₂ ≠ c", c2: "α = β = γ = 90°", ax: [[-30, 26, "+a₁"], [46, 0, "+a₂"], [0, -56, "+c"]] },
    { t: "六方 Hexagonal", c1: "a₁ = a₂ = a₃ ≠ c", c2: "a 軸互夾 120°，c ⟂ a", ax: [[-30, 26, "+a₁"], [46, 0, "+a₂"], [-22, -22, "+a₃", true], [0, -56, "+c"]] },
    { t: "等軸 Isometric", c1: "a₁ = a₂ = a₃", c2: "三軸互相垂直", ax: [[-30, 26, "+a₁"], [46, 0, "+a₂"], [0, -46, "+a₃"]] },
  ];
  return (
    <Fig caption="六大晶系的晶軸（右手座標：+a 朝讀者、+b 朝右、+c 朝上）。軸角 α 在 b、c 之間，β 在 c、a 之間，γ 在 a、b 之間。單斜的 b 軸垂直 a–c 平面，只有 β 不是 90°。六方晶系用三條水平 a 軸（互夾 120°，+a₁ 左下、+a₂ 右、+a₃ 左上）加一條垂直的 c 軸，所以指數有四個；三方（菱面體）是六方晶系的亞系。對稱越高，限制越多：等軸三軸等長互相垂直，三斜什麼都不相等。" source="礦物學 L12 p.54–60；Klein & Dutrow">
      <svg viewBox="0 0 360 540" className="ix-svg" role="img" aria-label="六大晶系的晶軸">
        <Marks p="cx" />
        {panels.map((p, i) => {
          const x0 = (i % 2) * 180, y0 = Math.floor(i / 2) * 180;
          const ox = x0 + 90, oy = y0 + 98;
          return (
            <g key={p.t}>
              <rect x={x0 + 4} y={y0 + 2} width={172} height={174} fill="none" stroke={INK} strokeOpacity={0.2} />
              {p.ax.map(([dx, dy, nm, dash]) => (
                <g key={nm}>
                  <line x1={ox - dx * 0.55} y1={oy - dy * 0.55} x2={ox} y2={oy} stroke={INK} strokeOpacity={0.35} strokeDasharray="3 3" />
                  <line x1={ox} y1={oy} x2={ox + dx} y2={oy + dy} stroke={dash ? C.teal : INK} strokeWidth={1.8} markerEnd={dash ? "url(#cx-t)" : "url(#cx-k)"} />
                  {T(ox + dx * 1.22, oy + dy * 1.18 + 4, nm, { size: 10.5, w: 700, c: dash ? C.teal : undefined })}
                </g>
              ))}
              {T(ox, y0 + 20, p.t, { size: 11.5, w: 800 })}
              {T(ox, y0 + 152, p.c1, { size: 10 })}
              {T(ox, y0 + 166, p.c2, { size: 10 })}
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}

/* ═════════════ L13：立方體裡的 Miller 面 ═════════════ */

export function MillerCubeFig() {
  const planes: [number, number, number][] = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 0], [0, 1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1]];
  const u = 46;
  const P = (ox: number, oy: number, x: number, y: number, z: number) => [ox + u * (-0.5 * x + y), oy + u * (0.38 * x - z)];
  const E: [number[], number[]][] = [];
  for (const a of [0, 1]) for (const b of [0, 1]) {
    E.push([[0, a, b], [1, a, b]]);
    E.push([[a, 0, b], [a, 1, b]]);
    E.push([[a, b, 0], [a, b, 1]]);
  }
  return (
    <Fig caption="立方體（晶胞）裡的幾個晶面。(100) 只和 a 軸相交、平行 b、c（前面）；(110) 和 a、b 相交、平行 c（直立的對角面）；(111) 三軸都在 1 相交。指數有負號（1̄）時，把原點移到立方體另一個角再看截距：(1̄11) 在 a 的負方向截 1。平行的面指數相同（等價），所以 (100) 也可以是晶胞後面那一面再往後一格的面；方向相反的面寫成 (1̄00)。" source="礦物學 L13 p.3、p.9">
      <svg viewBox="0 0 360 390" className="ix-svg" role="img" aria-label="立方體中的 Miller 晶面">
        {planes.map((h, i) => {
          const ox = 62 + (i % 3) * 120, oy = 98 + Math.floor(i / 3) * 124;
          const dd = 1 + h.filter((x) => x < 0).reduce((s, x) => s + x, 0);
          // 平面 h·x = dd 和 12 條邊的交點
          const pts: number[][] = [];
          E.forEach(([p, q]) => {
            const fp = h[0] * p[0] + h[1] * p[1] + h[2] * p[2] - dd;
            const fq = h[0] * q[0] + h[1] * q[1] + h[2] * q[2] - dd;
            if (Math.abs(fp) < 1e-9 && !pts.some((r) => r.every((x, k) => Math.abs(x - p[k]) < 1e-9))) pts.push(p);
            if (Math.abs(fq) < 1e-9 && !pts.some((r) => r.every((x, k) => Math.abs(x - q[k]) < 1e-9))) pts.push(q);
            if (fp * fq < -1e-12) {
              const t = fp / (fp - fq);
              pts.push(p.map((x, k) => x + t * (q[k] - x)));
            }
          });
          const c = pts.reduce((s, p) => s.map((x, k) => x + p[k] / pts.length), [0, 0, 0]);
          const nv = unit(h as V);
          const e1 = unit(add(pts[0] as V, sc(c as V, -1)));
          const e2 = cross(nv, e1);
          pts.sort((p, q) => Math.atan2(dot(add(p as V, sc(c as V, -1)), e2), dot(add(p as V, sc(c as V, -1)), e1)) - Math.atan2(dot(add(q as V, sc(c as V, -1)), e2), dot(add(q as V, sc(c as V, -1)), e1)));
          const poly = pts.map((p) => P(ox, oy, p[0], p[1], p[2]).join(",")).join(" ");
          return (
            <g key={i}>
              {E.map(([p, q], k) => {
                const A = P(ox, oy, p[0], p[1], p[2]), B = P(ox, oy, q[0], q[1], q[2]);
                const hidden = p[0] === 0 && p[1] === 0 && p[2] === 0;
                return <line key={k} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={INK} strokeWidth={1.1} strokeOpacity={hidden ? 0.35 : 0.9} strokeDasharray={hidden ? "3 3" : undefined} />;
              })}
              <polygon points={poly} fill={C.orange} fillOpacity={0.45} stroke={C.orange} strokeWidth={1.5} />
              {T(ox, oy + 30, `(${idx(h)})`, { size: 12, w: 800 })}
              {i === 0 ? (
                <g>
                  {T(...(P(ox, oy, 1.45, 0, 0) as [number, number]), "a", { size: 10, c: C.teal, w: 700 })}
                  {T(...(P(ox, oy, 0, 1.35, 0) as [number, number]), "b", { size: 10, c: C.teal, w: 700 })}
                  {T(...(P(ox, oy, 0, 0, 1.3) as [number, number]), "c", { size: 10, c: C.teal, w: 700 })}
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}

/* ═════════════ L13：六方晶系的四指數 (hkil) ═════════════ */

const HX_OPTS: [string, number][] = [["1", 1], ["2", 2], ["½", 0.5], ["−1", -1], ["−2", -2], ["−½", -0.5], ["∞", Infinity]];
const C_OPTS: [string, number][] = [["∞", Infinity], ["1", 1], ["2", 2], ["½", 0.5]];

export function HexMillerDemo() {
  const [p1, setP1] = useState("1");
  const [p2, setP2] = useState("2");
  const [pc, setPc] = useState("∞");
  const v1 = HX_OPTS.find((o) => o[0] === p1)![1];
  const v2 = HX_OPTS.find((o) => o[0] === p2)![1];
  const vc = C_OPTS.find((o) => o[0] === pc)![1];
  const r1 = isFinite(v1) ? 1 / v1 : 0, r2 = isFinite(v2) ? 1 / v2 : 0, rc = isFinite(vc) ? 1 / vc : 0;
  const ri = -(r1 + r2);
  const raw = [r1, r2, ri, rc];
  let mult = 1;
  for (const m of [1, 2, 3, 4, 6]) { if (raw.every((x) => Math.abs(x * m - Math.round(x * m)) < 1e-9)) { mult = m; break; } }
  let ints = raw.map((x) => Math.round(x * mult));
  const gg = (a: number, b: number): number => (b ? gg(b, a % b) : Math.abs(a));
  const g = ints.reduce((a, b) => gg(a, b), 0) || 1;
  ints = ints.map((x) => x / g);
  const valid = !(r1 === 0 && r2 === 0 && rc === 0);
  const cx = 150, cy = 140, s = 46;
  const ang = [240, 0, 120].map((d) => (d * Math.PI) / 180);
  const AX = ang.map((t) => [Math.cos(t), Math.sin(t)]);
  const XY = (k: number, t: number) => [cx + s * t * AX[k][0], cy - s * t * AX[k][1]];
  // 晶面跡線：通過 a1 上的截距點與 a2 上的截距點（∞ 時平行該軸）
  let line: number[][] = [];
  if (r1 || r2) {
    if (r1 && r2) {
      const A = XY(0, v1), B = XY(1, v2);
      const dx = B[0] - A[0], dy = B[1] - A[1];
      line = [[A[0] - 3 * dx, A[1] - 3 * dy], [B[0] + 3 * dx, B[1] + 3 * dy]];
    } else if (r1) {
      const A = XY(0, v1);
      line = [[A[0] - 300 * AX[1][0], A[1] + 300 * AX[1][1]], [A[0] + 300 * AX[1][0], A[1] - 300 * AX[1][1]]];
    } else {
      const B = XY(1, v2);
      line = [[B[0] - 300 * AX[0][0], B[1] + 300 * AX[0][1]], [B[0] + 300 * AX[0][0], B[1] - 300 * AX[0][1]]];
    }
  }
  const latt: ReactNode[] = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = cx + s * (i * AX[0][0] + j * AX[1][0]), y = cy - s * (i * AX[0][1] + j * AX[1][1]);
    if (Math.hypot(x - cx, y - cy) < 132) latt.push(<circle key={`${i}${j}`} cx={x} cy={y} r={2.4} fill={INK} fillOpacity={0.5} />);
  }
  const preset = (a: string, b: string, c: string) => { setP1(a); setP2(b); setPc(c); };
  const svg = (
    <svg viewBox="0 0 300 280" className="ix-svg" role="img" aria-label="六方晶系的 a1、a2、a3 軸與晶面跡線">
      <defs><clipPath id="hxclip"><circle cx={cx} cy={cy} r={134} /></clipPath></defs>
      {latt}
      {AX.map((d, k) => (
        <g key={k}>
          <line x1={cx - 125 * d[0]} y1={cy + 125 * d[1]} x2={cx + 125 * d[0]} y2={cy - 125 * d[1]} stroke={INK} strokeWidth={1.3} strokeDasharray={k === 2 ? "5 3" : undefined} />
          {T(cx + 137 * d[0], cy - 137 * d[1] + 4, `+a${"₁₂₃"[k]}`, { size: 11, w: 800 })}
          {T(cx - 137 * d[0], cy + 137 * d[1] + 4, `−a${"₁₂₃"[k]}`, { size: 10 })}
        </g>
      ))}
      {line.length ? <line x1={line[0][0]} y1={line[0][1]} x2={line[1][0]} y2={line[1][1]} stroke={C.orange} strokeWidth={3} clipPath="url(#hxclip)" /> : null}
      {[[0, v1], [1, v2], [2, ri ? 1 / ri : Infinity]].map(([k, t]) => {
        if (!isFinite(t as number) || Math.abs(t as number) > 2.6) return null;
        const p = XY(k as number, t as number);
        return <circle key={k as number} cx={p[0]} cy={p[1]} r={5} fill="hsl(var(--card))" stroke={k === 2 ? C.teal : C.orange} strokeWidth={2.4} />;
      })}
      {T(150, 276, "俯視（沿 c 軸往下看）；橘線＝晶面和 a 軸平面的交線", { size: 9.5 })}
    </svg>
  );
  return (
    <Shell title="互動：六方晶系的 Miller–Bravais 指數 (hkil)" sub="選 a₁、a₂、c 的截距，a₃ 的截距由幾何決定" svg={svg}>
      <div className="ix-row"><label><span>a₁ 截距</span><span>{p1}</span></label><Btns small opts={HX_OPTS.map(([k]) => [k, k] as [string, string])} value={p1} onChange={setP1} /></div>
      <div className="ix-row"><label><span>a₂ 截距</span><span>{p2}</span></label><Btns small opts={HX_OPTS.map(([k]) => [k, k] as [string, string])} value={p2} onChange={setP2} /></div>
      <div className="ix-row"><label><span>c 截距</span><span>{pc}</span></label><Btns small opts={C_OPTS.map(([k]) => [k, k] as [string, string])} value={pc} onChange={setPc} /></div>
      <div className="ix-btns">
        <button type="button" className="ix-btn" onClick={() => preset("1", "∞", "∞")}>(101̄0)</button>
        <button type="button" className="ix-btn" onClick={() => preset("1", "1", "∞")}>(112̄0)</button>
        <button type="button" className="ix-btn" onClick={() => preset("1", "2", "∞")}>(213̄0)</button>
        <button type="button" className="ix-btn" onClick={() => preset("1", "1", "1")}>(112̄1)</button>
        <button type="button" className="ix-btn" onClick={() => preset("∞", "∞", "1")}>(0001)</button>
      </div>
      <div className="ix-readout">
        {valid ? (
          <>
            倒數：{fmt(r1, 2)}, {fmt(r2, 2)}, <span style={{ color: C.teal }}>{fmt(ri, 2)}</span>, {fmt(rc, 2)}
            <br />a₃ 截距 = 1/i = <b>{ri ? fmt(1 / ri, 3) : "∞"}</b>（不能自己選）
            <br />通分 → <b>({idx(ints)})</b>；檢查 h + k + i = {ints[0]} + {ints[1]} + ({ints[2]}) = <b>{ints[0] + ints[1] + ints[2]}</b>
          </>
        ) : "三個都是 ∞ 的面不存在"}
      </div>
      <div className="ix-note">
        a₁、a₂、a₃ 在同一個平面上互夾 120°，所以一個晶面和其中兩條的截距決定了，第三條就跟著決定：倒數一定滿足 <b>h + k + i = 0</b>（i = −(h + k)）。投影片 p.13 的例子：截距 1a₁、2a₂、−⅔a₃、∞c → 倒數 1、½、−3/2、0 → (213̄0)。除了 (0001)、(0001̄) 這兩個水平面，其他面的 h、k、i 一定有正有負。
      </div>
    </Shell>
  );
}

/* ═════════════ L13：晶帶軸 ═════════════ */

function Stepper({ v, set }: { v: number; set: (x: number) => void }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
      <button type="button" className="ix-btn" style={{ padding: "0 0.4rem" }} onClick={() => set(Math.max(-3, v - 1))}>−</button>
      <b style={{ minWidth: "1.6em", textAlign: "center" }}>{bar(v)}</b>
      <button type="button" className="ix-btn" style={{ padding: "0 0.4rem" }} onClick={() => set(Math.min(3, v + 1))}>+</button>
    </span>
  );
}

export function ZoneAxisDemo() {
  const [f1, setF1] = useState([1, 1, 0]);
  const [f2, setF2] = useState([0, 1, 0]);
  const [f3, setF3] = useState([1, 0, 0]);
  const [h, k, l] = f1, [p, q, r] = f2;
  let z = [k * r - l * q, l * p - h * r, h * q - k * p];
  const gg = (a: number, b: number): number => (b ? gg(b, a % b) : Math.abs(a));
  const g = z.reduce((a, b) => gg(a, b), 0);
  if (g > 1) z = z.map((x) => x / g);
  const zero = z.every((x) => x === 0);
  const inZone = f3[0] * z[0] + f3[1] * z[1] + f3[2] * z[2] === 0;
  const W = 300;
  const col = [40, 76, 112, 148, 184, 220];
  const top = [h, k, l, h, k, l], bot = [p, q, r, p, q, r];
  const svg = (
    <svg viewBox={`0 0 ${W} 210`} className="ix-svg" role="img" aria-label="晶帶軸的交叉相乘">
      {T(18, 64, "面 1", { size: 10, a: "middle" })}
      {T(18, 124, "面 2", { size: 10, a: "middle" })}
      {top.map((v, i) => <g key={`t${i}`}>{T(col[i], 68, bar(v), { size: 17, w: 800 })}</g>)}
      {bot.map((v, i) => <g key={`b${i}`}>{T(col[i], 128, bar(v), { size: 17, w: 800 })}</g>)}
      <line x1={col[0] - 10} x2={col[0] - 10} y1={46} y2={136} stroke={INK} strokeOpacity={0.5} />
      <line x1={col[5] + 10} x2={col[5] + 10} y1={46} y2={136} stroke={INK} strokeOpacity={0.5} />
      {[1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={col[i] + 4} y1={74} x2={col[i + 1] - 4} y2={112} stroke={C.orange} strokeWidth={1.8} />
          <line x1={col[i + 1] - 4} y1={74} x2={col[i] + 4} y2={112} stroke={C.teal} strokeWidth={1.8} />
        </g>
      ))}
      {T(col[0], 30, "第一欄、最後一欄不用", { size: 9.5, a: "start" })}
      {[0, 1, 2].map((i) => <g key={`z${i}`}>{T((col[i + 1] + col[i + 2]) / 2, 160, `${bar(z[i])}`, { size: 15, w: 900, c: C.orange })}</g>)}
      {T(W / 2, 192, `u = kr − lq，v = lp − hr，w = hq − kp → [${idx(z)}]`, { size: 10.5, w: 700 })}
    </svg>
  );
  return (
    <Shell title="互動：兩個晶面求晶帶軸 [uvw]" sub="把兩個面的指數各寫兩次、去頭去尾，交叉相乘（橘 − 藍）" svg={svg}>
      <div className="ix-row"><label><span>面 1 (hkl)</span></label><span><Stepper v={h} set={(x) => setF1([x, k, l])} /> <Stepper v={k} set={(x) => setF1([h, x, l])} /> <Stepper v={l} set={(x) => setF1([h, k, x])} /></span></div>
      <div className="ix-row"><label><span>面 2 (pqr)</span></label><span><Stepper v={p} set={(x) => setF2([x, q, r])} /> <Stepper v={q} set={(x) => setF2([p, x, r])} /> <Stepper v={r} set={(x) => setF2([p, q, x])} /></span></div>
      <div className="ix-readout">
        {zero ? "兩個面平行（或相同），沒有唯一的晶帶軸" : <>晶帶軸 <b>[{idx(z)}]</b>：平行兩面交線的方向</>}
      </div>
      <div className="ix-row"><label><span>第三個面在不在這個晶帶上？</span></label><span><Stepper v={f3[0]} set={(x) => setF3([x, f3[1], f3[2]])} /> <Stepper v={f3[1]} set={(x) => setF3([f3[0], x, f3[2]])} /> <Stepper v={f3[2]} set={(x) => setF3([f3[0], f3[1], x])} /></span></div>
      <div className="ix-readout">
        ({idx(f3)}) · [{idx(z)}] = {f3[0]}×{z[0]} + {f3[1]}×{z[1]} + {f3[2]}×{z[2]} = <b>{f3[0] * z[0] + f3[1] * z[1] + f3[2] * z[2]}</b> → {zero ? "—" : inZone ? <b>在晶帶上</b> : "不在"}
      </div>
      <div className="ix-note">
        投影片 p.18 的例子：m (110) 和 b (010) → [001]，就是柱面那一圈的晶帶軸（c 軸）。判斷某個面 (hkl) 屬不屬於晶帶 [uvw]：<b>hu + kv + lw = 0</b>（Weiss 晶帶定律）。圓括號 ( ) 是一個面、方括號 [ ] 是一個方向，所以 (001) 是頂面、[001] 是 c 軸方向（p.19），兩者在等軸晶系剛好垂直，在其他晶系不一定。
      </div>
    </Shell>
  );
}

/* ═════════════ L13、L14：晶型產生器（3D） ═════════════ */

type FormDef = { hkl: V; name: string; en: string; hex?: number[] };
type GroupDef = { id: string; cell: string; forms: FormDef[]; note: string };
const FORM_GROUPS: GroupDef[] = [
  { id: "m-3m", cell: "iso", note: "石榴子石、螢石、岩鹽、方鉛礦、鑽石", forms: [
    { hkl: [1, 0, 0], name: "立方體（六方體）", en: "cube" },
    { hkl: [1, 1, 1], name: "八面體", en: "octahedron" },
    { hkl: [1, 1, 0], name: "菱形十二面體", en: "dodecahedron" },
    { hkl: [2, 1, 0], name: "四六面體", en: "tetrahexahedron" },
    { hkl: [2, 1, 1], name: "偏方四面（四角三八面體）", en: "trapezohedron" },
    { hkl: [2, 2, 1], name: "三八面體", en: "trisoctahedron" },
    { hkl: [3, 2, 1], name: "六八面體", en: "hexoctahedron" },
  ] },
  { id: "-43m", cell: "iso", note: "閃鋅礦、黝銅礦", forms: [
    { hkl: [1, 1, 1], name: "四面體（正）", en: "tetrahedron" },
    { hkl: [-1, -1, 1], name: "四面體（負）", en: "tetrahedron" },
    { hkl: [2, 1, 1], name: "三四面體", en: "tristetrahedron" },
    { hkl: [2, 2, 1], name: "偏菱十二面體", en: "deltoid dodecahedron" },
    { hkl: [3, 2, 1], name: "六四面體", en: "hextetrahedron" },
    { hkl: [1, 0, 0], name: "立方體", en: "cube" },
    { hkl: [1, 1, 0], name: "菱形十二面體", en: "dodecahedron" },
  ] },
  { id: "m-3", cell: "iso", note: "黃鐵礦", forms: [
    { hkl: [2, 1, 0], name: "五角十二面體", en: "pyritohedron" },
    { hkl: [3, 2, 1], name: "偏方二十四面體（偏方複十二面體）", en: "diploid" },
    { hkl: [1, 0, 0], name: "立方體", en: "cube" },
    { hkl: [1, 1, 1], name: "八面體", en: "octahedron" },
  ] },
  { id: "432", cell: "iso", note: "（少見）", forms: [
    { hkl: [3, 2, 1], name: "五角三八面體（左右對映）", en: "gyroid" },
    { hkl: [1, 1, 1], name: "八面體", en: "octahedron" },
  ] },
  { id: "23", cell: "iso", note: "輝鈷礦", forms: [
    { hkl: [3, 2, 1], name: "五角三四面體（左右對映）", en: "tetartoid" },
    { hkl: [2, 1, 0], name: "五角十二面體", en: "pyritohedron" },
    { hkl: [1, 1, 1], name: "四面體", en: "tetrahedron" },
  ] },
  { id: "4/mmm", cell: "tet", note: "鋯石、符山石、魚眼石", forms: [
    { hkl: [1, 0, 1], name: "正方雙錐", en: "tetragonal dipyramid" },
    { hkl: [1, 1, 1], name: "正方雙錐（第二種）", en: "tetragonal dipyramid" },
    { hkl: [2, 1, 1], name: "複正方雙錐", en: "ditetragonal dipyramid" },
    { hkl: [1, 0, 0], name: "正方柱", en: "tetragonal prism" },
    { hkl: [1, 1, 0], name: "正方柱（第二種）", en: "tetragonal prism" },
    { hkl: [2, 1, 0], name: "複正方柱", en: "ditetragonal prism" },
    { hkl: [0, 0, 1], name: "軸面", en: "pinacoid" },
  ] },
  { id: "6/mmm", cell: "hex", note: "綠柱石", forms: [
    { hkl: [1, 0, 1], name: "六方雙錐", en: "hexagonal dipyramid", hex: [1, 0, -1, 1] },
    { hkl: [1, 1, 2], name: "六方雙錐（第二種）", en: "hexagonal dipyramid", hex: [1, 1, -2, 2] },
    { hkl: [2, 1, 1], name: "複六方雙錐", en: "dihexagonal dipyramid", hex: [2, 1, -3, 1] },
    { hkl: [1, 0, 0], name: "六方柱", en: "hexagonal prism", hex: [1, 0, -1, 0] },
    { hkl: [1, 1, 0], name: "六方柱（第二種）", en: "hexagonal prism", hex: [1, 1, -2, 0] },
    { hkl: [2, 1, 0], name: "複六方柱", en: "dihexagonal prism", hex: [2, 1, -3, 0] },
    { hkl: [0, 0, 1], name: "軸面", en: "pinacoid", hex: [0, 0, 0, 1] },
  ] },
  { id: "-3m", cell: "trig", note: "方解石、剛玉、赤鐵礦", forms: [
    { hkl: [1, 0, 1], name: "菱面體（正）", en: "rhombohedron", hex: [1, 0, -1, 1] },
    { hkl: [0, 1, 2], name: "菱面體（負）", en: "rhombohedron", hex: [0, 1, -1, 2] },
    { hkl: [2, 1, 1], name: "六方偏三角面體", en: "scalenohedron", hex: [2, 1, -3, 1] },
    { hkl: [1, 0, 0], name: "六方柱", en: "hexagonal prism", hex: [1, 0, -1, 0] },
    { hkl: [0, 0, 1], name: "軸面", en: "pinacoid", hex: [0, 0, 0, 1] },
  ] },
  { id: "32", cell: "trig", note: "低溫石英", forms: [
    { hkl: [2, 1, 1], name: "三方偏方面體（左右對映）", en: "trigonal trapezohedron", hex: [2, 1, -3, 1] },
    { hkl: [1, 0, 1], name: "菱面體", en: "rhombohedron", hex: [1, 0, -1, 1] },
    { hkl: [1, 0, 0], name: "六方柱", en: "hexagonal prism", hex: [1, 0, -1, 0] },
  ] },
  { id: "mmm", cell: "orth", note: "橄欖石、重晶石、黃玉、硫", forms: [
    { hkl: [1, 1, 1], name: "斜方雙錐", en: "rhombic dipyramid" },
    { hkl: [1, 1, 0], name: "斜方柱", en: "rhombic prism" },
    { hkl: [0, 1, 1], name: "斜方柱（∥a）", en: "rhombic prism" },
    { hkl: [1, 0, 0], name: "軸面 {100}", en: "pinacoid" },
    { hkl: [0, 1, 0], name: "軸面 {010}", en: "pinacoid" },
    { hkl: [0, 0, 1], name: "軸面 {001}", en: "pinacoid" },
  ] },
  { id: "2/m", cell: "mono", note: "正長石、單斜輝石、石膏", forms: [
    { hkl: [1, 1, 0], name: "斜方柱", en: "prism" },
    { hkl: [1, 1, 1], name: "斜方柱（傾斜）", en: "prism" },
    { hkl: [0, 1, 0], name: "軸面 {010}", en: "pinacoid" },
    { hkl: [0, 0, 1], name: "軸面 {001}", en: "pinacoid" },
    { hkl: [1, 0, 0], name: "軸面 {100}", en: "pinacoid" },
  ] },
];

function hklVec(cell: Cell, hkl: V) {
  const { a, b, c } = cell;
  const vol = dot(a, cross(b, c));
  const as = sc(cross(b, c), 1 / vol), bs = sc(cross(c, a), 1 / vol), cs = sc(cross(a, b), 1 / vol);
  return add(add(sc(as, hkl[0]), sc(bs, hkl[1])), sc(cs, hkl[2]));
}

export function FormDemo({ start = "m-3m" }: { start?: string }) {
  const [gid, setGid] = useState(start);
  const [fi, setFi] = useState(0);
  const [f2, setF2] = useState(-1);
  const [d2, setD2] = useState(1.25);
  const [yaw, setYaw] = useState(28);
  const gd = FORM_GROUPS.find((g) => g.id === gid)!;
  const pg = PGS.find((p) => p.id === gid)!;
  const cell = CELLS[gd.cell];
  const G = useMemo(() => gen(pg.gens), [pg]);
  const F1 = gd.forms[Math.min(fi, gd.forms.length - 1)];
  const F2 = f2 >= 0 && f2 < gd.forms.length && f2 !== fi ? gd.forms[f2] : null;
  const planesOf = (f: FormDef, d: number, tag: number) => {
    const raw = hklVec(cell, f.hkl);
    const L = len(raw);
    return orbit(G, unit(raw)).map((n) => ({ n, d, tag, L, f }));
  };
  let planes = planesOf(F1, 1, 0);
  if (F2) planes = planes.concat(planesOf(F2, d2, 1));
  let res = polyhedron(planes);
  let closer: string | null = null;
  if (res.open) {
    for (const extra of [[0, 0, 1], [1, 0, 0], [0, 1, 0]] as V[]) {
      const ef: FormDef = { hkl: extra, name: "", en: "" };
      const tryP = planes.concat(planesOf(ef, 1.3, 2));
      const r2 = polyhedron(tryP);
      if (!r2.open) { planes = tryP; res = r2; closer = cell.hex ? (extra[2] ? "{0001}" : "{101̄0}") : `{${idx(extra as number[])}}`; break; }
    }
  }
  const nF1 = planes.filter((p) => p.tag === 0).length;
  const nF2 = planes.filter((p) => p.tag === 1).length;
  const pr = view((yaw * Math.PI) / 180, (16 * Math.PI) / 180);
  const verts = res.faces.flatMap((f) => f.poly);
  const rmax = Math.max(...verts.map((v) => { const q = pr(v); return Math.hypot(q.x, q.y); })) || 1;
  const S = 112 / rmax;
  const cx = 150, cy = 140;
  const col = (tag: number) => (tag === 0 ? C.orange : tag === 1 ? C.teal : C.gold);
  const back: ReactNode[] = [], front: ReactNode[] = [];
  res.faces.forEach((f, i) => {
    const pts = f.poly.map((v) => { const q = pr(v); return [cx + S * q.x, cy + S * q.y]; });
    const nd = pr(f.n).depth;
    const pts2 = pts.map((p) => p.map((x) => x.toFixed(1)).join(",")).join(" ");
    if (nd <= 1e-6) {
      back.push(<polygon key={i} points={pts2} fill="none" stroke={INK} strokeOpacity={0.3} strokeDasharray="3 3" strokeWidth={0.9} />);
      return;
    }
    const qn = pr(f.n);
    const sh = 0.3 + 0.6 * Math.max(0, -0.45 * qn.x - 0.55 * qn.y + 0.7 * qn.depth);
    const pl = planes.find((p) => len(add(p.n, sc(f.n, -1))) < 1e-6 && p.tag === f.tag)!;
    let lab = "";
    if (pl && f.tag >= 0 && pl.f.hkl) {
      const ind = cell.hex ? [dot(f.n, cell.a), dot(f.n, cell.b), dot(f.n, H3), dot(f.n, cell.c)] : [dot(f.n, cell.a), dot(f.n, cell.b), dot(f.n, cell.c)];
      lab = `(${idx(ind.map((x) => Math.round(x * pl.L)))})`;
    }
    const area = Math.abs(pts.reduce((s, p, k) => { const q = pts[(k + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    const ccx = pts.reduce((s, p) => s + p[0], 0) / pts.length, ccy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    front.push(
      <g key={i}>
        <polygon points={pts2} fill={col(f.tag)} fillOpacity={sh} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
        {area > 650 && lab ? T(ccx, ccy + 3.5, lab, { size: area > 1500 ? 10.5 : 9 }) : null}
      </g>,
    );
  });
  const svg = (
    <svg viewBox="0 0 300 285" className="ix-svg" role="img" aria-label="晶型的立體圖">
      {back}
      {front}
      {T(150, 280, `${F1.name} {${idx(F1.hex ?? F1.hkl)}}${F2 ? ` ＋ ${F2.name}` : ""}${closer ? ` ＋ 軸面 ${closer}` : ""}`, { size: 10.5, w: 700 })}
    </svg>
  );
  return (
    <Shell title="互動：晶型產生器" sub="選點群和 {hkl}，由對稱操作把一個面複製成整個晶型；可再加第二個晶型組合" svg={svg}>
      <Btns small opts={FORM_GROUPS.map((g) => [g.id, PGS.find((p) => p.id === g.id)!.full] as [string, string])} value={gid} onChange={(v) => { setGid(v); setFi(0); setF2(-1); }} />
      <div className="ix-row"><label><span>晶型 1（橘）</span><span>{nF1} 面</span></label><Btns small opts={gd.forms.map((f, i) => [i, `{${idx(f.hex ?? f.hkl)}}`] as [number, string])} value={fi} onChange={setFi} /></div>
      <div className="ix-row"><label><span>晶型 2（藍綠）</span><span>{F2 ? `${nF2} 面` : "不加"}</span></label><Btns small opts={([[-1, "不加"]] as [number, string][]).concat(gd.forms.map((f, i) => [i, `{${idx(f.hex ?? f.hkl)}}`] as [number, string]))} value={f2} onChange={setF2} /></div>
      {F2 ? <Slider label="晶型 2 離中心的距離" value={d2} show={fmt(d2, 2)} min={0.6} max={1.8} step={0.01} onChange={setD2} /> : null}
      <Slider label="轉動" value={yaw} show={`${yaw}°`} min={0} max={360} step={1} onChange={setYaw} />
      <div className="ix-readout">
        <b>{F1.name}</b>（{F1.en}）{"{"}{idx(F1.hex ?? F1.hkl)}{"}"}：{nF1} 個面{closer ? "，開放晶型" : "，封閉晶型"}
        {F2 ? <><br />＋ <b>{F2.name}</b>：{nF2} 個面</> : null}
        <br />點群 {pg.full}（{SYS_NAME[pg.sys]}）；例：{gd.note}
      </div>
      <div className="ix-note">
        {closer ? `「${F1.name}」不能自己圍成封閉空間（開放晶型），晶體上一定還有別的晶型，這裡自動加上金色的軸面 ${closer} 把它包起來。` : "封閉晶型自己就能包成一個晶體。"}
        同一個 {"{hkl}"} 在不同點群會變成不同晶型：{"{111}"} 在 4/m 3̄ 2/m 是八面體（8 面），在 4̄3m 只剩一半，是四面體（4 面）；{"{210}"} 在 4/m 3̄ 2/m 是四六面體（24 面），在黃鐵礦的 2/m 3̄ 是五角十二面體（12 面）。試試立方體加八面體、拉距離：從截角立方體、立方八面體一路變成八面體。
      </div>
    </Shell>
  );
}

/* ═════════════ L13：晶系判定流程 ═════════════ */

export function SystemKeyFig() {
  const Q = (y: number, s: string, s2?: string) => (
    <g>
      <rect x={8} y={y - 17} width={128} height={s2 ? 36 : 26} rx={13} fill={C.teal} fillOpacity={0.15} stroke={INK} />
      {T(72, y, s, { size: 10.5, w: 700 })}
      {s2 ? T(72, y + 13, s2, { size: 10.5, w: 700 }) : null}
    </g>
  );
  const R = (y: number, sys: string, pgs: string) => {
    const lines = pgs.split("|");
    return (
      <g>
        <rect x={228} y={y - 15} width={128} height={18 + 11 * lines.length} fill={C.orange} fillOpacity={0.14} stroke={INK} />
        {T(234, y - 1, sys, { size: 10.5, w: 800, a: "start" })}
        {lines.map((l, k) => <g key={k}>{T(234, y + 10 + 11 * k, l, { size: 9, a: "start" })}</g>)}
      </g>
    );
  };
  const arr = (x1: number, y1: number, x2: number, y2: number, lab?: string, lx?: number, ly?: number) => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={1.3} markerEnd="url(#sk-k)" />
      {lab ? T(lx ?? (x1 + x2) / 2, ly ?? (y1 + y2) / 2 - 4, lab, { size: 9.5 }) : null}
    </g>
  );
  return (
    <Fig caption="從對稱要素判斷晶系（由上往下問，第一個「是」就停）。先找最高次的旋轉軸：有 6 次軸 → 六方；有 3 次軸 → 只有一條是三方（菱面體），四條是等軸；有一條 4 次軸 → 正方；三條 2 次軸 → 斜方；只有一條 2 次軸時再看有沒有 4̄（正方的 4̄、4̄2m）或兩面平行它的鏡面（斜方 mm2），都沒有就是單斜；連 2 次軸都沒有，有鏡面是單斜 m，什麼都沒有是三斜。注意 6̄、6̄m2 只有 3 次旋轉軸，流程圖放在三方那一支，但它們用六方晶格，課本歸在六方晶系。" source="礦物學 L13 p.34">
      <svg viewBox="0 0 360 470" className="ix-svg" role="img" aria-label="晶系判定流程圖">
        <Marks p="sk" />
        {Q(30, "有 6 次軸？")}
        {arr(136, 26, 226, 26, "是")}
        {R(22, "六方", "6、6/m、622|6mm、6/mmm")}
        {arr(72, 43, 72, 84, "否", 84, 68)}
        {Q(100, "有 3 次軸？")}
        {arr(136, 96, 180, 96, "是")}
        {T(195, 92, "幾條？", { size: 10, w: 700 })}
        {arr(205, 86, 226, 70, "1", 212, 72)}
        {R(68, "三方（菱面體）", "3、3̄、32、3m、3̄m|（6̄、6̄m2）")}
        {arr(205, 102, 226, 124, "4", 210, 122)}
        {R(122, "等軸", "23、m3̄、432|4̄3m、m3̄m")}
        {arr(72, 113, 72, 160, "否", 84, 140)}
        {Q(176, "只有一條", "4 次軸？")}
        {arr(136, 178, 226, 178, "是")}
        {R(176, "正方", "4、4/m、422|4mm、4/mmm")}
        {arr(72, 195, 72, 228, "否", 84, 214)}
        {Q(244, "三條互相垂直", "的 2 次軸？")}
        {arr(136, 246, 226, 236, "是")}
        {R(236, "斜方", "222、mmm")}
        {arr(72, 263, 72, 298, "否", 84, 284)}
        {Q(314, "有一條", "2 次軸？")}
        {arr(136, 310, 226, 282, "兩面 m ∥ 2", 186, 286)}
        {R(282, "斜方", "mm2")}
        {arr(136, 316, 226, 324, "有 4̄", 176, 314)}
        {R(326, "正方", "4̄、4̄2m")}
        {arr(136, 322, 226, 368, "都沒有", 174, 356)}
        {R(370, "單斜", "2、2/m")}
        {arr(72, 333, 72, 388, "否", 84, 364)}
        {Q(404, "有鏡面？")}
        {arr(136, 404, 226, 412, "是")}
        {R(414, "單斜", "m")}
        {arr(72, 417, 72, 446, "否", 84, 436)}
        {arr(72, 452, 226, 452)}
        {R(452, "三斜", "1、1̄")}
      </svg>
    </Fig>
  );
}

/* ═════════════ 期末題型：HCP 晶胞數原子 ═════════════ */

export function HcpCellFig() {
  const mounted = useMounted();
  const cx = 130, R = 72, yT = 62, yB = 200, sq = 0.36;
  const hp = (k: number, y: number) => [cx + R * Math.cos((k * Math.PI) / 3), y + sq * R * Math.sin((k * Math.PI) / 3)];
  const front = (k: number) => Math.sin((k * Math.PI) / 3) > -0.01; // 靠讀者那一側
  const atom = (x: number, y: number, col: string, key: string, o = 1) => <circle key={key} cx={x} cy={y} r={11} fill={col} stroke={INK} strokeWidth={1.2} opacity={o} />;
  const mid = (yT + yB) / 2;
  const inner = [30, 150, 270].map((d) => [cx + (R / Math.sqrt(3)) * Math.cos((d * Math.PI) / 180), mid + sq * (R / Math.sqrt(3)) * Math.sin((d * Math.PI) / 180)]);
  const edges: ReactNode[] = [];
  for (let k = 0; k < 6; k++) {
    const a = hp(k, yT), b = hp(k + 1, yT), c = hp(k, yB), d = hp(k + 1, yB);
    const fr = front(k) && front(k + 1);
    edges.push(<line key={`t${k}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={1.3} />);
    edges.push(<line key={`b${k}`} x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} stroke={INK} strokeWidth={1.3} strokeDasharray={fr ? undefined : "4 3"} strokeOpacity={fr ? 1 : 0.5} />);
    edges.push(<line key={`v${k}`} x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} stroke={INK} strokeWidth={1.3} strokeDasharray={front(k) ? undefined : "4 3"} strokeOpacity={front(k) ? 1 : 0.5} />);
  }
  return (
    <Fig caption="六方最密堆積（HCP）的六角柱晶胞。數原子要看每個位置被幾個晶胞共用：上下兩面的 12 個角，每個被 6 個六角柱共用（⅙）；上下兩個面心各被 2 個共用（½）；中間那一層的 3 個完全在柱子裡（1）。12 × ⅙ + 2 × ½ + 3 × 1 = 6 個原子。每個原子周圍：同層 6 個、上層 3 個、下層 3 個 → 配位數 12；等大的球才能這樣堆，所以 R陽/R陰 = 1（半徑比 1.0 → 12 配位）。CCP（FCC）的立方晶胞同理：8 × ⅛ + 6 × ½ = 4。" source="礦物學 L09 p.28–66">
      <svg viewBox="0 0 360 270" className="ix-svg" role="img" aria-label="六方最密堆積晶胞的原子數">
        {mounted ? <>{edges}
        {[0, 1, 2, 3, 4, 5].filter((k) => !front(k)).map((k) => { const p = hp(k, yB); return atom(p[0], p[1], C.gold, `bb${k}`, 0.55); })}
        {atom(cx, yB, C.gold, "bc", 0.8)}
        {inner.map((p, i) => atom(p[0], p[1], C.teal, `in${i}`))}
        {[0, 1, 2, 3, 4, 5].filter((k) => front(k)).map((k) => { const p = hp(k, yB); return atom(p[0], p[1], C.gold, `bf${k}`); })}
        {[0, 1, 2, 3, 4, 5].map((k) => { const p = hp(k, yT); return atom(p[0], p[1], C.gold, `t${k}`); })}
        {atom(cx, yT, C.gold, "tc")}
        {T(262, 58, "角 12 × ⅙ = 2", { size: 11, a: "start", w: 700 })}
        {T(262, 78, "面心 2 × ½ = 1", { size: 11, a: "start", w: 700 })}
        {T(262, 98, "柱內 3 × 1 = 3", { size: 11, a: "start", w: 700, c: C.teal })}
        <line x1={262} x2={350} y1={108} y2={108} stroke={INK} />
        {T(262, 126, "共 6 個原子", { size: 12, a: "start", w: 900 })}
        {T(262, 160, "配位數 12", { size: 11, a: "start", w: 700 })}
        {T(262, 178, "（同層 6 + 上 3 + 下 3）", { size: 9.5, a: "start" })}
        {T(262, 206, "R陽/R陰 = 1.0", { size: 11, a: "start", w: 700 })}
        {T(262, 224, "（等大球最密堆積）", { size: 9.5, a: "start" })}
        {T(130, 258, "ABAB 堆疊：中間那層（藍綠）落在凹洞上", { size: 10 })}</> : null}
      </svg>
    </Fig>
  );
}

/* ═════════════ 期末題型：五個對稱符號怎麼畫 ═════════════ */

export function SymbolOpsFig() {
  const mounted = useMounted();
  const hook = (x: number, y: number, flip: boolean, up: boolean, key: string, label?: string) => (
    <g key={key}>
      {up ? <circle cx={x} cy={y} r={4.5} fill={INK} /> : <circle cx={x} cy={y} r={5.5} fill="none" stroke={INK} strokeWidth={1.4} />}
      <path d={`M${x + (flip ? -3 : 3)},${y - 3} q${flip ? -6 : 6},${1} ${flip ? -4 : 4},${8}`} fill="none" stroke={INK} strokeWidth={1.4} />
      {label ? T(x + (flip ? -10 : 10), y - 8, label, { size: 9.5, a: flip ? "end" : "start", w: 700 }) : null}
    </g>
  );
  const P = [
    { x: 62, y: 12, t: "3　3 次旋轉軸", s1: "轉 120° 重複一次，", s2: "轉一圈出現 3 個" },
    { x: 182, y: 12, t: "m　鏡面", s1: "對面反射：左右相反", s2: "（右手變左手）" },
    { x: 302, y: 12, t: "3̄　3 次旋反軸", s1: "轉 120° 再倒反，6 個；", s2: "上下交替（= 3 + i）" },
    { x: 92, y: 212, t: "3₁　3 次螺旋軸", s1: "轉 120° 並沿軸前進 ⅓ t", s2: "（右旋；3₂ 為左旋）" },
    { x: 262, y: 212, t: "n　對角滑移面", s1: "反射 + 沿兩軸各移 ½", s2: "（點劃線表示）" },
  ];
  const ccy = 100;
  const tri = (x: number, y: number, s: number) => `${x},${y - s} ${x - s * 0.87},${y + s / 2} ${x + s * 0.87},${y + s / 2}`;
  return (
    <Fig caption="五個符號的畫法（上：圖示符號；中：操作後圖式的位置，● 在上半球、○ 在下半球、勾的方向代表手性）。3 次旋轉軸畫實心三角形；鏡面在赤平投影上畫實線（水平鏡面畫實線圓）；3̄ 畫三角形中間一個白點；3₁ 是三角形三個角各帶一條「尾巴」（螺旋），旁邊寫高度 0、⅓、⅔；n 滑移面垂直紙面時畫點劃線，鏡像的圖式高度多 ½。旋轉、螺旋不改變手性；鏡面、旋反、滑移面會改變手性。" source="礦物學 L12 p.20–36、L14 p.7–10、p.52–62">
      <svg viewBox="0 0 360 420" className="ix-svg" role="img" aria-label="3、m、3̄、3₁、n 的符號與意義">
        {mounted && P.map((p, i) => {
          const cx = p.x, cy = p.y + ccy;
          return (
            <g key={i}>
              {T(cx, p.y + 14, p.t, { size: 11.5, w: 800 })}
              <circle cx={cx} cy={cy} r={40} fill="none" stroke={INK} strokeOpacity={0.4} strokeDasharray="3 3" />
              {i === 0 ? (
                <g>
                  <polygon points={tri(cx, cy, 9)} fill={INK} />
                  {[90, 210, 330].map((d, k) => hook(cx + 28 * Math.cos((d * Math.PI) / 180), cy - 28 * Math.sin((d * Math.PI) / 180), false, true, `a${k}`))}
                </g>
              ) : i === 1 ? (
                <g>
                  <line x1={cx} x2={cx} y1={cy - 44} y2={cy + 44} stroke={INK} strokeWidth={2.6} />
                  {hook(cx - 20, cy - 10, false, true, "m1")}
                  {hook(cx + 20, cy - 10, true, true, "m2")}
                </g>
              ) : i === 2 ? (
                <g>
                  <polygon points={tri(cx, cy, 10)} fill={INK} />
                  <circle cx={cx} cy={cy + 1.5} r={3} fill="hsl(var(--card))" />
                  {[0, 1, 2, 3, 4, 5].map((k) => hook(cx + 28 * Math.cos(((90 + 60 * k) * Math.PI) / 180), cy - 28 * Math.sin(((90 + 60 * k) * Math.PI) / 180), k % 2 === 1, k % 2 === 0, `r${k}`))}
                </g>
              ) : i === 3 ? (
                <g>
                  <polygon points={tri(cx, cy, 9)} fill={INK} />
                  {[0, 1, 2].map((k) => {
                    const a = ((90 + 120 * k) * Math.PI) / 180;
                    const vx = cx + 9 * Math.cos(a), vy = cy - 9 * Math.sin(a);
                    return <path key={k} d={`M${vx},${vy} q${6 * Math.cos(a - 1.2)},${-6 * Math.sin(a - 1.2)} ${9 * Math.cos(a - 1.9)},${-9 * Math.sin(a - 1.9)}`} fill="none" stroke={INK} strokeWidth={2} />;
                  })}
                  {[90, 210, 330].map((d, k) => hook(cx + 28 * Math.cos((d * Math.PI) / 180), cy - 28 * Math.sin((d * Math.PI) / 180), false, true, `s${k}`))}
                  {[90, 210, 330].map((d, k) => <g key={`sl${k}`}>{T(cx + 50 * Math.cos((d * Math.PI) / 180), cy - 50 * Math.sin((d * Math.PI) / 180) + 4, ["+0", "+⅓", "+⅔"][k], { size: 10.5, w: 800, c: C.teal })}</g>)}
                </g>
              ) : (
                <g>
                  <line x1={cx} x2={cx} y1={cy - 44} y2={cy + 44} stroke={INK} strokeWidth={2.2} strokeDasharray="9 4 2 4" />
                  {hook(cx - 20, cy - 18, false, true, "n1", "+")}
                  {hook(cx + 20, cy + 14, true, true, "n2", "½+")}
                  <line x1={cx - 12} y1={cy - 14} x2={cx + 12} y2={cy + 10} stroke={C.teal} strokeDasharray="3 3" />
                </g>
              )}
              {T(cx, cy + 60, p.s1, { size: 10 })}
              {T(cx, cy + 74, p.s2, { size: 10 })}
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}

/* ═════════════ 期末題型：坡面、楔面、三八面體 ═════════════ */

function FormSnap({ gid, hkl, yaw = 24, size = 74 }: { gid: string; hkl: V; yaw?: number; size?: number }) {
  const mounted = useMounted();
  const pg = PGS.find((p) => p.id === gid)!;
  const gd = FORM_GROUPS.find((g) => g.id === gid)!;
  const cell = CELLS[gd.cell];
  if (!mounted) return <rect x={0} y={0} width={1} height={1} fill="none" />;
  const G = gen(pg.gens);
  const n0 = unit(hklVec(cell, hkl));
  const res = polyhedron(orbit(G, n0).map((n) => ({ n, d: 1, tag: 0 })));
  const pr = view((yaw * Math.PI) / 180, (16 * Math.PI) / 180);
  const vs = res.faces.flatMap((f) => f.poly);
  const rmax = Math.max(...vs.map((v) => { const q = pr(v); return Math.hypot(q.x, q.y); })) || 1;
  const S = size / rmax;
  return (
    <g>
      {res.faces.map((f, i) => {
        const pts = f.poly.map((v) => { const q = pr(v); return `${(S * q.x).toFixed(1)},${(S * q.y).toFixed(1)}`; }).join(" ");
        const qn = pr(f.n);
        if (qn.depth <= 1e-6) return <polygon key={i} points={pts} fill="none" stroke={INK} strokeOpacity={0.3} strokeDasharray="3 3" strokeWidth={0.8} />;
        return null;
      })}
      {res.faces.map((f, i) => {
        const qn = pr(f.n);
        if (qn.depth <= 1e-6) return null;
        const pts = f.poly.map((v) => { const q = pr(v); return `${(S * q.x).toFixed(1)},${(S * q.y).toFixed(1)}`; }).join(" ");
        const sh = 0.3 + 0.6 * Math.max(0, -0.45 * qn.x - 0.55 * qn.y + 0.7 * qn.depth);
        return <polygon key={`f${i}`} points={pts} fill={C.orange} fillOpacity={sh} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />;
      })}
    </g>
  );
}

export function TwoFaceFormsFig() {
  return (
    <Fig caption="左：坡面（dome）——兩個不平行的面，由一面鏡面（灰色，通過兩面的交線）聯繫，晶族 m。中：楔面（sphenoid）——兩個不平行的面，由一根 2 次軸（橢圓）聯繫，兩面像轉了 180° 的楔子，晶族 2。兩者都只有兩個面、圍不起空間，是開放晶型。右：三八面體（trisoctahedron，{221}）——八面體的每一面換成 3 個三角形，共 24 面，有 4 次軸、3̄ 軸，屬等軸 4/m 3̄ 2/m，是封閉晶型。" source="礦物學 L13 p.27、p.32">
      <svg viewBox="0 0 360 170" className="ix-svg" role="img" aria-label="坡面、楔面、三八面體">
        {/* 坡面 */}
        <polygon points="12,20 108,20 108,128 12,128" fill={INK} fillOpacity={0.12} stroke={INK} strokeOpacity={0.4} />
        {T(100, 34, "m", { size: 12, w: 800, a: "end" })}
        <polygon points="30,50 94,50 74,110 10,110" fill={C.orange} fillOpacity={0.45} stroke={INK} strokeWidth={1.3} />
        <polygon points="30,50 94,50 112,104 48,104" fill={C.orange} fillOpacity={0.25} stroke={INK} strokeWidth={1.3} />
        {T(60, 148, "坡面 dome（開放）", { size: 11, w: 800 })}
        {/* 楔面 */}
        <line x1={178} x2={178} y1={14} y2={132} stroke={INK} strokeWidth={1.3} strokeDasharray="5 3" />
        <ellipse cx={178} cy={14} rx={3.5} ry={7} fill={INK} transform="rotate(90 178 14)" />
        <polygon points="146,48 204,58 184,114 126,104" fill={C.orange} fillOpacity={0.45} stroke={INK} strokeWidth={1.3} />
        <polygon points="146,48 204,58 226,100 168,90" fill={C.orange} fillOpacity={0.25} stroke={INK} strokeWidth={1.3} />
        {T(178, 148, "楔面 sphenoid（開放）", { size: 11, w: 800 })}
        {/* 三八面體 */}
        <g transform="translate(300 72)">
          <FormSnap gid="m-3m" hkl={[2, 2, 1]} size={58} />
        </g>
        {T(300, 148, "三八面體（封閉）", { size: 11, w: 800 })}
      </svg>
    </Fig>
  );
}
