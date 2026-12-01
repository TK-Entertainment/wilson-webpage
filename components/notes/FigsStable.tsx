"use client";

import { useState } from "react";
import { Fig } from "./Figs";
import "./notes.css";

// 地化 L11（Nov 25：穩定同位素、團簇同位素）的自繪圖與互動圖
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", navy: "var(--navy)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9", sage: "var(--sage)" };
const fmt = (x: number, d = 0) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const sgn = (x: number, d = 1) => (x > 0 ? "+" : x < 0 ? "−" : "") + fmt(Math.abs(x), d);
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3 };

function Marks({ p }: { p: string }) {
  return (
    <defs>
      {[
        ["k", "currentColor"],
        ["o", C.orange],
        ["t", C.teal],
        ["r", C.rose],
        ["b", C.blue],
      ].map(([id, c]) => (
        <marker key={id} id={`${p}-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: c }} />
        </marker>
      ))}
    </defs>
  );
}

/* ═════════════ 零點能：重同位素為什麼偏好強鍵 ═════════════ */

export function ZpeFig() {
  const well = (cx: number, k: number, depth: number) =>
    Array.from({ length: 61 }, (_, i) => {
      const x = -60 + i * 2;
      const y = 230 - depth + k * x * x * 0.02;
      return [cx + x, y] as [number, number];
    })
      .filter((p) => p[1] > 40 && p[1] < 235)
      .map((p) => p.join(","))
      .join(" ");
  const lvl = (cx: number, yb: number, e: number, k: number, c: string, s: string, right: boolean) => {
    const hw = Math.sqrt(e / (k * 0.02));
    return (
      <g>
        <line x1={cx - hw} x2={cx + hw} y1={yb - e} y2={yb - e} stroke={c} strokeWidth={3} />
        <text x={right ? cx + hw + 6 : cx - hw - 6} y={yb - e + 4} textAnchor={right ? "start" : "end"} style={{ fontSize: 11.5, fontWeight: 800, fill: c }}>{s}</text>
      </g>
    );
  };
  return (
    <Fig
      caption="零點能（分子在絕對零度還剩的振動能量，½hν）。同一個鍵，換成重同位素 → 頻率變低 → 零點能變低。鍵越強（位能井越窄），頻率越高，換成重同位素省下的能量越多。所以重同位素放在強鍵裡、輕同位素放在弱鍵裡，整個系統的總能量最低。這就是 Bigeleisen 的規則。"
      source="課堂投影片（River）p.9；Bigeleisen (1965)"
    >
      <svg viewBox="0 0 600 270" className="fg-svg" role="img" aria-label="強鍵與弱鍵的零點能差">
        <Marks p="zp" />
        <polyline points={well(150, 5.5, 0)} fill="none" stroke={INK} strokeWidth={2} />
        <polyline points={well(430, 1.6, 0)} fill="none" stroke={INK} strokeWidth={2} />
        {lvl(150, 230, 92, 5.5, C.orange, "輕", true)}
        {lvl(150, 230, 64, 5.5, C.navy, "重", true)}
        {lvl(430, 230, 44, 1.6, C.orange, "輕", true)}
        {lvl(430, 230, 33, 1.6, C.navy, "重", true)}
        <line x1={96} x2={96} y1={140} y2={164} stroke={C.rose} strokeWidth={2.4} markerStart="url(#zp-r)" markerEnd="url(#zp-r)" />
        <text x={88} y={156} textAnchor="end" style={{ fontSize: 12, fontWeight: 800, fill: C.rose }}>省很多</text>
        <line x1={362} x2={362} y1={184} y2={199} stroke={C.rose} strokeWidth={2.4} />
        <text x={354} y={196} textAnchor="end" style={{ fontSize: 12, fontWeight: 800, fill: C.rose }}>省一點</text>
        <text x={150} y={254} textAnchor="middle" style={{ fontSize: 13, fontWeight: 900 }}>強鍵（CO₂、方解石的 C–O）</text>
        <text x={430} y={254} textAnchor="middle" style={{ fontSize: 13, fontWeight: 900 }}>弱鍵（水、水氣）</text>
        <text x={20} y={30} style={{ fontSize: 11.5 }}>能量 ↑</text>
        <path d="M250,70 C300,40 330,40 372,66" fill="none" stroke={C.teal} strokeWidth={2.4} markerStart="url(#zp-t)" />
        <text x={312} y={38} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800, fill: C.teal }}>重同位素往這邊跑</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 瑞利蒸餾（互動） ═════════════ */

export function RayleighDemo() {
  const [f, setF] = useState(0.5);
  const [eps, setEps] = useState(9.2);
  const [mode, setMode] = useState<"open" | "closed">("open");
  const a = 1 + eps / 1000;
  const R0 = 1000 / a; // 起始水氣與 0‰ 海水平衡
  const vap = (g: number) => (mode === "open" ? R0 * Math.pow(g, a - 1) : R0 / (g + a * (1 - g))) - 1000;
  const liq = (g: number) => a * (vap(g) + 1000) - 1000;
  const cum = (g: number) => (g > 0.9999 ? liq(1) : (R0 * (1 - Math.pow(g, a))) / (1 - g) - 1000);
  const W = 380, H = 270, L = 46, R = 12, T = 14, B = 38;
  const X = (g: number) => L + (1 - g) * (W - L - R);
  const Y = (d: number) => T + ((4 - d) / 54) * (H - T - B);
  const gs = Array.from({ length: 99 }, (_, i) => 1 - i * 0.01).filter((g) => g >= 0.02);
  const path = (fn: (g: number) => number) => gs.map((g) => [X(g), Y(Math.max(-50, fn(g)))].join(",")).join(" ");
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：瑞利蒸餾</b>
        <span>雲一邊下雨一邊往北走，剩下的水氣越來越輕</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="瑞利蒸餾曲線">
          {[0, -10, -20, -30, -40, -50].map((d) => (
            <g key={d}>
              <line x1={L} x2={W - R} y1={Y(d)} y2={Y(d)} stroke={INK} strokeOpacity={d === 0 ? 0.35 : 0.1} />
              <text x={L - 5} y={Y(d) + 4} textAnchor="end" style={{ fontSize: 10.5 }}>{d}</text>
            </g>
          ))}
          {[1, 0.8, 0.6, 0.4, 0.2, 0].map((g) => <text key={g} x={X(g)} y={H - B + 15} textAnchor="middle" style={{ fontSize: 10.5 }}>{g}</text>)}
          <polyline points={path(vap)} fill="none" stroke={C.blue} strokeWidth={3} />
          <polyline points={path(liq)} fill="none" stroke={C.teal} strokeWidth={3} />
          {mode === "open" && <polyline points={path(cum)} fill="none" stroke={C.orange} strokeWidth={2.4} strokeDasharray="6 4" />}
          <line x1={X(f)} x2={X(f)} y1={T} y2={H - B} stroke={C.gold} strokeWidth={1.8} strokeDasharray="4 4" />
          <circle cx={X(f)} cy={Y(Math.max(-50, vap(f)))} r={5.5} fill={C.blue} stroke={INK} />
          <circle cx={X(f)} cy={Y(Math.max(-50, liq(f)))} r={5.5} fill={C.teal} stroke={INK} />
          <text x={X(0.82)} y={Y(vap(0.82)) + 18} style={{ fontSize: 11, fontWeight: 800, fill: C.blue, ...halo }}>剩下的水氣</text>
          <text x={X(0.52)} y={Y(liq(0.52)) - 8} style={{ fontSize: 11, fontWeight: 800, fill: C.teal, ...halo }}>這一刻的雨</text>
          {mode === "open" && <text x={X(0.2)} y={Y(cum(0.2)) - 7} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, fill: C.orange, ...halo }}>全部雨的平均</text>}
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={L} y1={T} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <text x={(L + W) / 2} y={H - 5} textAnchor="middle" style={{ fontSize: 11.5 }}>剩下的水氣比例 f（往右 = 下掉越多）</text>
          <text x={12} y={H / 2 - 10} transform={`rotate(-90 12 ${H / 2 - 10})`} textAnchor="middle" style={{ fontSize: 11.5 }}>δ¹⁸O（‰, SMOW）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>剩下的水氣 f</span><span>{fmt(f, 2)}</span></label>
            <input type="range" min={0.02} max={1} step={0.01} value={f} onChange={(e) => setF(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>α（液–氣）</span><span>{fmt(a, 4)}</span></label>
            <input type="range" min={5} max={15} step={0.1} value={eps} onChange={(e) => setEps(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={mode === "open"} onClick={() => setMode("open")}>開放：雨掉走</button>
            <button type="button" className="ix-btn" aria-pressed={mode === "closed"} onClick={() => setMode("closed")}>封閉：雨留著平衡</button>
          </div>
          <div className="ix-readout">
            水氣 <b>{sgn(vap(f))}‰</b>　這一刻的雨 <b>{sgn(liq(f))}‰</b>
            {mode === "open" ? <><br />到目前為止全部的雨平均 {sgn(cum(f))}‰</> : null}
          </div>
          <div className="ix-note">
            起始水氣和 0‰ 的海水平衡（α = 1.0092 時是 −9.1‰，所以第一滴雨剛好 0‰）。開放系統裡雨一形成就離開，水氣一路變輕、沒有下限；封閉系統裡雨和水氣一直重新平衡，最輕只到 −18‰ 左右。極地雪的 −30 到 −50‰ 只有開放系統（加上低溫時 α 變大）做得到。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 天水線與蒸發線（互動） ═════════════ */

export function GmwlDemo() {
  const [h, setH] = useState(0.5);
  const [o0, setO0] = useState(-8);
  const d0 = 8 * o0 + 10;
  const slope = (74 + 12.5 * (1 - h)) / (9.2 + 14.2 * (1 - h));
  const W = 380, H = 280, L = 50, R = 12, T = 12, B = 38;
  const X = (o: number) => L + ((o + 26) / 34) * (W - L - R);
  const Y = (d: number) => T + ((40 - d) / 240) * (H - T - B);
  const o1 = Math.min(7, o0 + 9);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：天水線與蒸發線</b>
        <span>平衡分餾沿斜率 8 走，蒸發偏到斜率約 5</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="全球大氣降水線與蒸發線">
          <Marks p="gm" />
          {[0, -50, -100, -150, -200].map((d) => (
            <g key={d}>
              <line x1={L} x2={W - R} y1={Y(d)} y2={Y(d)} stroke={INK} strokeOpacity={0.1} />
              <text x={L - 5} y={Y(d) + 4} textAnchor="end" style={{ fontSize: 10.5 }}>{d}</text>
            </g>
          ))}
          {[-25, -20, -15, -10, -5, 0, 5].map((o) => <text key={o} x={X(o)} y={H - B + 15} textAnchor="middle" style={{ fontSize: 10.5 }}>{o}</text>)}
          <line x1={X(-26)} y1={Y(8 * -26 + 10)} x2={X(3.7)} y2={Y(8 * 3.7 + 10)} stroke={C.teal} strokeWidth={3} />
          <text x={X(-19)} y={Y(-100)} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, fill: C.teal, ...halo }}>δD = 8δ¹⁸O + 10</text>
          <line x1={X(o0)} y1={Y(d0)} x2={X(o1)} y2={Y(d0 + slope * (o1 - o0))} stroke={C.orange} strokeWidth={3} strokeDasharray="7 4" markerEnd="url(#gm-o)" />
          <text x={X(o1) - 6} y={Y(d0 + slope * (o1 - o0)) + 20} textAnchor="end" style={{ fontSize: 11, fontWeight: 800, fill: C.orange, ...halo }}>蒸發後的湖水</text>
          <circle cx={X(0)} cy={Y(0)} r={5} fill={C.navy} stroke={INK} />
          <text x={X(0) + 8} y={Y(0) + 15} style={{ fontSize: 10.5, ...halo }}>海水</text>
          <circle cx={X(o0)} cy={Y(d0)} r={6} fill={C.gold} stroke={INK} />
          <text x={X(-24)} y={Y(-196)} style={{ fontSize: 10.5 }}>← 高緯、低溫</text>
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={L} y1={T} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <text x={(L + W) / 2} y={H - 5} textAnchor="middle" style={{ fontSize: 11.5 }}>δ¹⁸O（‰）</text>
          <text x={12} y={H / 2 - 10} transform={`rotate(-90 12 ${H / 2 - 10})`} textAnchor="middle" style={{ fontSize: 11.5 }}>δD（‰）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>蒸發時的相對濕度</span><span>{fmt(h * 100, 0)}%</span></label>
            <input type="range" min={0} max={1} step={0.01} value={h} onChange={(e) => setH(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>原本的雨水 δ¹⁸O</span><span>{sgn(o0)}‰</span></label>
            <input type="range" min={-18} max={-2} step={0.5} value={o0} onChange={(e) => setO0(+e.target.value)} />
          </div>
          <div className="ix-readout">
            蒸發線斜率 ≈ <b>{fmt(slope, 1)}</b>
            <br />原本雨水 δD = {sgn(d0, 0)}‰，d-excess = {fmt(d0 - 8 * o0, 0)}‰
            <br />蒸發到 δ¹⁸O = {sgn(o1)}‰ 時 d-excess = <b>{sgn(d0 + slope * (o1 - o0) - 8 * o1, 0)}‰</b>
          </div>
          <div className="ix-note">
            斜率 =（74 + 12.5(1 − h)）/（9.2 + 14.2(1 − h)）：前一項是 25 °C 的平衡分餾，後一項是擴散的動力分餾（D 和 ¹⁸O 差不多大，所以把斜率拉低）。這是簡化估計，完整的 Craig–Gordon 模型還要算空氣裡水氣的同位素。濕度越低，斜率越低、偏離天水線越遠。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 三氧同位素：Δ′¹⁷O ═════════════ */

export function TripleOFig() {
  return (
    <Fig
      caption="三氧同位素（示意，斜率差被放大）。參考線斜率 λ = 0.528。不同過程沿不同斜率走：液–氣平衡 0.529、水氣在空氣中擴散 0.518、碳酸鹽–水約 0.525。差別很小，但點離參考線的垂直距離 Δ′¹⁷O（單位 per meg，百萬分之一）量得出來。擴散斜率比參考線小，所以從低濕度海面跑出來的水氣 Δ′¹⁷O 偏正，剩下的蒸發水偏負。"
      source="課堂投影片（River）p.27–28；Aron et al. (2020)"
    >
      <svg viewBox="0 0 600 300" className="fg-svg" role="img" aria-label="三氧同位素示意圖">
        <Marks p="to" />
        <line x1={60} y1={270} x2={580} y2={20} stroke={INK} strokeWidth={2} />
        <text x={500} y={44} textAnchor="end" style={{ fontSize: 12, fontWeight: 800 }}>參考線 λ = 0.528</text>
        <line x1={50} x2={590} y1={270} y2={270} stroke={INK} strokeWidth={1.5} />
        <line x1={60} x2={60} y1={280} y2={14} stroke={INK} strokeWidth={1.5} />
        <text x={580} y={290} textAnchor="end" style={{ fontSize: 12 }}>δ′¹⁸O = 1000 ln(1 + δ¹⁸O/1000)</text>
        <text x={70} y={26} style={{ fontSize: 12 }}>δ′¹⁷O</text>
        <rect x={333} y={131} width={12} height={12} fill={C.navy} />
        <text x={352} y={148} style={{ fontSize: 12, fontWeight: 800 }}>海水</text>
        <line x1={338} y1={136} x2={243} y2={184} stroke={C.blue} strokeWidth={2.4} markerEnd="url(#to-b)" />
        <circle cx={240} cy={186} r={6} fill={C.blue} stroke={INK} />
        <text x={252} y={200} style={{ fontSize: 11.5, fill: C.blue, fontWeight: 800 }}>平衡水氣（0.529，幾乎貼著線）</text>
        <line x1={238} y1={184} x2={150} y2={196} stroke={C.orange} strokeWidth={2.4} markerEnd="url(#to-o)" />
        <circle cx={146} cy={197} r={6} fill={C.orange} stroke={INK} />
        <text x={74} y={180} style={{ fontSize: 11.5, fill: C.orange, fontWeight: 800 }}>海面水氣（擴散 0.518）</text>
        <line x1={146} y1={204} x2={146} y2={226} stroke={C.orange} strokeDasharray="4 3" strokeWidth={2} />
        <text x={152} y={244} style={{ fontSize: 11.5, fill: C.orange, fontWeight: 800 }}>Δ′¹⁷O &gt; 0</text>
        <line x1={346} y1={134} x2={500} y2={88} stroke={C.rose} strokeWidth={2.4} markerEnd="url(#to-r)" />
        <circle cx={504} cy={87} r={6} fill={C.rose} stroke={INK} />
        <text x={470} y={118} style={{ fontSize: 11.5, fill: C.rose, fontWeight: 800 }}>碳酸鹽（0.525）</text>
        <line x1={504} y1={80} x2={504} y2={58} stroke={C.rose} strokeDasharray="4 3" strokeWidth={2} />
        <text x={512} y={74} style={{ fontSize: 11.5, fill: C.rose, fontWeight: 800 }}>Δ′¹⁷O &lt; 0</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 古溫度（互動） ═════════════ */

const Tc = (x: number) => 16.9 - 4.2 * x + 0.13 * x * x;
const xOf = (T: number) => (4.2 - Math.sqrt(4.2 * 4.2 - 4 * 0.13 * (16.9 - T))) / (2 * 0.13);

export function PaleoTempDemo() {
  const [dc, setDc] = useState(1.0);
  const [dw, setDw] = useState(0);
  const T = Tc(dc - dw), T0 = Tc(dc);
  const W = 360, H = 250, L = 40, R = 12, Tp = 12, B = 36;
  const X = (x: number) => L + ((x + 3) / 8) * (W - L - R);
  const Y = (t: number) => Tp + ((32 - t) / 34) * (H - Tp - B);
  const xs = Array.from({ length: 81 }, (_, i) => -3 + i * 0.1);
  const x = dc - dw;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：一條方程式、兩個未知數</b>
        <span>同一個殼，水的 δ¹⁸O 猜錯 1‰，溫度差 4 °C 多</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="碳酸鹽氧同位素古溫度">
          {[0, 5, 10, 15, 20, 25, 30].map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke={INK} strokeOpacity={0.1} />
              <text x={L - 5} y={Y(t) + 4} textAnchor="end" style={{ fontSize: 10.5 }}>{t}</text>
            </g>
          ))}
          {[-2, 0, 2, 4].map((v) => <text key={v} x={X(v)} y={H - B + 15} textAnchor="middle" style={{ fontSize: 10.5 }}>{v}</text>)}
          <polyline points={xs.map((v) => `${X(v)},${Y(Tc(v))}`).join(" ")} fill="none" stroke={C.teal} strokeWidth={3} />
          <line x1={X(dc)} x2={X(dc)} y1={Y(T0)} y2={H - B} stroke={INK} strokeOpacity={0.4} strokeDasharray="3 3" />
          <circle cx={X(dc)} cy={Y(T0)} r={5} fill="hsl(var(--card))" stroke={INK} />
          <line x1={X(x)} x2={X(x)} y1={Y(T)} y2={H - B} stroke={C.gold} strokeWidth={2} strokeDasharray="4 3" />
          <circle cx={X(x)} cy={Y(T)} r={7} fill={C.gold} stroke={INK} />
          <text x={X(1.6)} y={Y(26)} style={{ fontSize: 11, fontWeight: 800, fill: C.teal }}>T = 16.9 − 4.2x + 0.13x²</text>
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={L} y1={Tp} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <text x={(L + W) / 2} y={H - 4} textAnchor="middle" style={{ fontSize: 11.5 }}>x = δc − δw（‰）</text>
          <text x={11} y={H / 2 - 10} transform={`rotate(-90 11 ${H / 2 - 10})`} textAnchor="middle" style={{ fontSize: 11.5 }}>溫度（°C）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>殼的 δc</span><span>{sgn(dc)}‰</span></label>
            <input type="range" min={-2} max={4} step={0.1} value={dc} onChange={(e) => setDc(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>海水的 δw</span><span>{sgn(dw)}‰</span></label>
            <input type="range" min={-1} max={1.5} step={0.1} value={dw} onChange={(e) => setDw(+e.target.value)} />
          </div>
          <div className="ix-readout">
            T = <b>{fmt(T, 1)} °C</b>
            <br />如果誤以為 δw = 0：{fmt(T0, 1)} °C（差 {sgn(T - T0)} °C）
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setDc(0.2); setDw(0); }}>現代</button>
            <button type="button" className="ix-btn" onClick={() => { setDc(2.0); setDw(1.1); }}>末次冰期（有修正）</button>
            <button type="button" className="ix-btn" onClick={() => { setDc(2.0); setDw(0); }}>末次冰期（忘了修正）</button>
          </div>
          <div className="ix-note">
            現代到冰期 δc 增加 1.8‰。其中 1.1‰ 是冰把輕的 ¹⁶O 鎖在陸地上（海水變重），只有 0.7‰ 是變冷，也就是約 3 °C；忘了扣會算成 7 °C 多。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 團簇同位素：同位素異構體的質量 ═════════════ */

export function IsotopologueFig() {
  const cols: { m: number; n: string; items: string[]; c: string; pct: string }[] = [
    { m: 44, n: "沒有稀有同位素", items: ["¹²C¹⁶O¹⁶O"], c: C.violet, pct: "98.4%" },
    { m: 45, n: "一個", items: ["¹³C¹⁶O¹⁶O", "¹²C¹⁷O¹⁶O"], c: C.blue, pct: "1.18%" },
    { m: 46, n: "一或兩個", items: ["¹²C¹⁸O¹⁶O", "¹³C¹⁷O¹⁶O", "¹²C¹⁷O¹⁷O"], c: C.blue, pct: "0.40%" },
    { m: 47, n: "兩個（團簇）", items: ["¹³C¹⁸O¹⁶O", "¹²C¹⁷O¹⁸O", "¹³C¹⁷O¹⁷O"], c: C.teal, pct: "46 ppm" },
    { m: 48, n: "兩、三個", items: ["¹²C¹⁸O¹⁸O", "¹³C¹⁷O¹⁸O"], c: C.gold, pct: "4 ppm" },
    { m: 49, n: "三個", items: ["¹³C¹⁸O¹⁸O"], c: C.orange, pct: "0.05 ppm" },
  ];
  return (
    <Fig
      caption="CO₂ 的質量 44 到 49。傳統的 δ¹³C、δ¹⁸O 只用質量 44、45、46；團簇同位素多量一個 47，其中 97% 是 ¹³C¹⁸O¹⁶O，也就是 ¹³C 和 ¹⁸O 剛好綁在同一個分子裡。它只有 46 ppm，要量到它偏離隨機值萬分之幾，所以需要很精密的質譜儀。比例為隨機分布的計算值。"
      source="課堂投影片（River）p.37；Eiler (2011)"
    >
      <svg viewBox="0 0 620 210" className="fg-svg" role="img" aria-label="CO2 同位素異構體的質量">
        {cols.map((c, i) => {
          const x = 8 + i * 102;
          return (
            <g key={c.m}>
              <rect x={x} y={34} width={94} height={118} fill={c.c} fillOpacity={c.m === 47 ? 0.4 : 0.16} stroke={c.c} strokeWidth={c.m === 47 ? 3 : 1.2} />
              <text x={x + 47} y={24} textAnchor="middle" style={{ fontSize: 16, fontWeight: 900 }}>{c.m}</text>
              {c.items.map((s, k) => <text key={s} x={x + 47} y={58 + k * 24} textAnchor="middle" style={{ fontSize: 12, fontWeight: k === 0 ? 800 : 500 }}>{s}</text>)}
              <text x={x + 47} y={142} textAnchor="middle" style={{ fontSize: 11.5, fontWeight: 800 }}>{c.pct}</text>
              <text x={x + 47} y={170} textAnchor="middle" style={{ fontSize: 10.5 }}>{c.n}</text>
            </g>
          );
        })}
        <line x1={8} x2={306} y1={186} y2={186} stroke={INK} strokeWidth={1.6} />
        <text x={157} y={203} textAnchor="middle" style={{ fontSize: 11.5 }}>傳統質譜只看這三個 → δ¹³C、δ¹⁸O</text>
        <text x={361} y={203} textAnchor="middle" style={{ fontSize: 11.5, fontWeight: 800, fill: C.teal }}>↑ Δ₄₇</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 團簇溫度計（互動） ═════════════ */

export function ClumpedDemo() {
  const [D, setD] = useState(0.7);
  const [dc, setDc] = useState(-1.0);
  const TK = Math.sqrt(0.0592e6 / (D + 0.02));
  const t = TK - 273.15;
  const dw = dc - xOf(t);
  const W = 360, H = 250, L = 48, R = 12, T = 22, B = 36;
  const X = (u: number) => L + ((u - 10.4) / 3.2) * (W - L - R);
  const Y = (v: number) => T + ((0.8 - v) / 0.22) * (H - T - B);
  const u = 1e6 / (TK * TK);
  const line = (v: number) => 0.0592 * v - 0.02;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：團簇溫度計</b>
        <span>Δ₄₇ 先給溫度，再回頭解出水的 δ¹⁸O</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="團簇同位素溫度校正線">
          {[0.6, 0.65, 0.7, 0.75, 0.8].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={INK} strokeOpacity={0.1} />
              <text x={L - 5} y={Y(v) + 4} textAnchor="end" style={{ fontSize: 10.5 }}>{fmt(v, 2)}</text>
            </g>
          ))}
          {[0, 10, 20, 30, 35].map((c) => {
            const xx = X(1e6 / (c + 273.15) ** 2);
            return (
              <g key={c}>
                <line x1={xx} x2={xx} y1={T - 4} y2={T} stroke={INK} />
                <text x={xx} y={T - 8} textAnchor="middle" style={{ fontSize: 10.5 }}>{c}°C</text>
              </g>
            );
          })}
          {[10.5, 11, 11.5, 12, 12.5, 13, 13.5].map((v) => <text key={v} x={X(v)} y={H - B + 15} textAnchor="middle" style={{ fontSize: 10 }}>{v}</text>)}
          <line x1={X(10.4)} y1={Y(line(10.4))} x2={X(13.6)} y2={Y(line(13.6))} stroke={C.teal} strokeWidth={3} />
          <line x1={L} x2={X(u)} y1={Y(D)} y2={Y(D)} stroke={C.gold} strokeWidth={2} strokeDasharray="4 3" />
          <line x1={X(u)} x2={X(u)} y1={Y(D)} y2={T} stroke={C.gold} strokeWidth={2} strokeDasharray="4 3" />
          <circle cx={X(u)} cy={Y(D)} r={7} fill={C.gold} stroke={INK} />
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={L} y1={T} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={W - R} y1={T} y2={T} stroke={INK} strokeWidth={1} />
          <text x={(L + W) / 2} y={H - 4} textAnchor="middle" style={{ fontSize: 11.5 }}>10⁶/T²（K⁻²）</text>
          <text x={12} y={H / 2} transform={`rotate(-90 12 ${H / 2})`} textAnchor="middle" style={{ fontSize: 11.5 }}>Δ₄₇（‰）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>量到的 Δ₄₇</span><span>{fmt(D, 3)}‰</span></label>
            <input type="range" min={0.6} max={0.775} step={0.005} value={D} onChange={(e) => setD(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>同一塊碳酸鹽的 δ¹⁸O</span><span>{sgn(dc)}‰</span></label>
            <input type="range" min={-8} max={4} step={0.1} value={dc} onChange={(e) => setDc(+e.target.value)} />
          </div>
          <div className="ix-readout">
            ① Δ₄₇ → T = <b>{fmt(t, 1)} °C</b>
            <br />② 代回古溫度方程式 → δc − δw = {sgn(xOf(t), 2)}
            <br />③ 水的 δ¹⁸O = <b>{sgn(dw, 1)}‰</b>
          </div>
          <div className="ix-note">
            校正線 Δ₄₇ = 0.0592×10⁶/T² − 0.02（Ghosh et al., 2006，補充；投影片 p.38 的圖就是這個趨勢）。斜率約 −0.005‰／°C，所以 ±0.01‰ 的量測誤差就是 ±2 °C。②③ 用投影片的古溫度方程式。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ δ¹³C 範圍 ═════════════ */

export function D13CFig() {
  const rows: [string, number, number, string][] = [
    ["海相碳酸鹽、海水 DIC", -2, 3, C.teal],
    ["大氣 CO₂（投影片 −7）", -8.5, -6.5, C.gold],
    ["地函碳（約 −5 到 −7）", -8, -4, C.rose],
    ["C₄ 植物", -16, -10, C.sage],
    ["CAM 植物", -30, -10, C.sage],
    ["C₃ 植物", -32, -22, C.sage],
    ["海洋浮游植物", -32, -16, C.blue],
    ["現代有機沉積物（最常見）", -28, -20, C.violet],
    ["石油標準 NBS-22", -29.9, -28.9, C.navy],
  ];
  const X = (d: number) => 210 + ((d + 36) / 42) * 370;
  return (
    <Fig caption="各種碳的 δ¹³C（‰，相對 PDB）。光合作用挑輕的 ¹²C，所以有機碳偏負；碳酸鹽和氣體交換時挑重的 ¹³C，所以碳酸鹽在 0 附近。看到一個碳的 δ¹³C，就能猜它從哪裡來；兩種來源混在一起時，用 L10 的二成分混合算比例。" source="課堂投影片（River）p.39–46">
      <svg viewBox="0 0 600 300" className="fg-svg" role="img" aria-label="各種碳儲庫的碳同位素範圍">
        {[-30, -20, -10, 0].map((d) => (
          <g key={d}>
            <line x1={X(d)} x2={X(d)} y1={16} y2={270} stroke={INK} strokeOpacity={d === 0 ? 0.5 : 0.14} />
            <text x={X(d)} y={288} textAnchor="middle" style={{ fontSize: 11.5 }}>{d}</text>
          </g>
        ))}
        {rows.map(([s, a, b, c], i) => (
          <g key={s}>
            <text x={200} y={36 + i * 28} textAnchor="end" style={{ fontSize: 12 }}>{s}</text>
            <rect x={X(a)} y={22 + i * 28} width={X(b) - X(a)} height={18} fill={c} fillOpacity={0.7} />
          </g>
        ))}
        <text x={596} y={288} textAnchor="end" style={{ fontSize: 11 }}>‰</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 石筍 δ¹³C（互動） ═════════════ */

export function SoilCarbonDemo() {
  const [c4, setC4] = useState(0);
  const [open, setOpen] = useState(0.5);
  const plant = -27 * (1 - c4) + -13 * c4;
  const soil = plant + 4.4;
  const openH = 1.00838 * (1000 + soil) - 1000;
  const closedH = 0.5 * soil + 0.5 * 0;
  const h = open * openH + (1 - open) * closedH;
  const calc = 1.00185 * (1000 + h) - 1000;
  const W = 380, H = 220;
  const X = (d: number) => 20 + ((d + 30) / 34) * 340;
  const bar = (y: number, d: number, s: string, c: string) => (
    <g>
      <line x1={X(-30)} x2={X(4)} y1={y} y2={y} stroke={INK} strokeOpacity={0.12} />
      <circle cx={X(d)} cy={y} r={7} fill={c} stroke={INK} />
      <text x={X(d) < 250 ? X(d) + 12 : X(d) - 12} y={y - 6} textAnchor={X(d) < 250 ? "start" : "end"} style={{ fontSize: 11.5, fontWeight: 800, ...halo }}>{s} {sgn(d)}</text>
    </g>
  );
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：石筍的 δ¹³C 從哪來</b>
        <span>上面長什麼植物、滴水和土壤氣體有沒有平衡</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="土壤 CO2 到石筍的碳同位素">
          {[-30, -20, -10, 0].map((d) => (
            <g key={d}>
              <line x1={X(d)} x2={X(d)} y1={14} y2={190} stroke={INK} strokeOpacity={d === 0 ? 0.4 : 0.12} />
              <text x={X(d)} y={208} textAnchor="middle" style={{ fontSize: 10.5 }}>{d}</text>
            </g>
          ))}
          <rect x={X(-14)} y={118} width={X(-6) - X(-14)} height={30} fill={C.gold} fillOpacity={0.18} />
          {bar(36, plant, "植物", C.sage)}
          {bar(74, soil, "土壤 CO₂", C.orange)}
          {bar(134, h, "滴水 HCO₃⁻", C.blue)}
          {bar(174, calc, "石筍", C.teal)}
          <text x={X(-10)} y={162} textAnchor="middle" style={{ fontSize: 9.5, opacity: 0.75 }}>投影片：−14 到 −6</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>C₄ 植物比例</span><span>{fmt(c4 * 100, 0)}%</span></label>
            <input type="range" min={0} max={1} step={0.05} value={c4} onChange={(e) => setC4(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>開放程度（和土壤 CO₂ 平衡多少）</span><span>{fmt(open * 100, 0)}%</span></label>
            <input type="range" min={0} max={1} step={0.05} value={open} onChange={(e) => setOpen(+e.target.value)} />
          </div>
          <div className="ix-readout">
            完全開放：HCO₃⁻ = {sgn(openH)}‰
            <br />完全封閉：HCO₃⁻ = {sgn(closedH)}‰（一半土壤 CO₂、一半石灰岩）
            <br />石筍 ≈ <b>{sgn(calc)}‰</b>
          </div>
          <div className="ix-note">
            植物 C₃ −27、C₄ −13（示意）；土壤 CO₂ 比植物重 4.4‰（擴散，補充）；HCO₃⁻–CO₂ 的 α = 1.00838、方解石–HCO₃⁻ 的 α = 1.00185（投影片 p.46，20 °C）；石灰岩 0‰。真的滴水在洞裡還會脫氣，δ¹³C 再往正偏。
          </div>
        </div>
      </div>
    </figure>
  );
}
