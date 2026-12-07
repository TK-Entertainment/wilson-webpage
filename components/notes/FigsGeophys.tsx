"use client";

import { useState } from "react";
import "./notes.css";

// 114-2 地球物理原理（Fowler《The Solid Earth》）的互動圖
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9", sage: "var(--sage)" };
const fmt = (x: number, d = 0) => (Number.isFinite(x) ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3 };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const YR = 3.156e7;
const MA = 3.156e13;

/** 誤差函數（Abramowitz & Stegun 7.1.26，誤差 < 1.5e-7） */
export function erf(x: number) {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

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

type Axis = { x0: number; x1: number; y0: number; y1: number; X: (v: number) => number; Y: (v: number) => number };
function axis(px0: number, px1: number, py0: number, py1: number, vx0: number, vx1: number, vy0: number, vy1: number): Axis {
  return {
    x0: px0,
    x1: px1,
    y0: py0,
    y1: py1,
    X: (v) => px0 + ((v - vx0) / (vx1 - vx0)) * (px1 - px0),
    Y: (v) => py0 + ((v - vy0) / (vy1 - vy0)) * (py1 - py0),
  };
}
const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

function Frame({ a, xt, yt, xl, yl, xTop = false }: { a: Axis; xt: number[]; yt: number[]; xl: string; yl: string; xTop?: boolean }) {
  const yAxisPx = xTop ? a.y0 : a.y1;
  return (
    <g>
      {yt.map((v) => (
        <g key={`y${v}`}>
          <line x1={a.x0} x2={a.x1} y1={a.Y(v)} y2={a.Y(v)} stroke={INK} strokeOpacity={0.1} />
          <text x={a.x0 - 4} y={a.Y(v) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{v}</text>
        </g>
      ))}
      {xt.map((v) => (
        <g key={`x${v}`}>
          <line x1={a.X(v)} x2={a.X(v)} y1={a.y0} y2={a.y1} stroke={INK} strokeOpacity={0.07} />
          <text x={a.X(v)} y={xTop ? a.y0 - 5 : a.y1 + 12} textAnchor="middle" style={{ fontSize: 9.5 }}>{v}</text>
        </g>
      ))}
      <line x1={a.x0} x2={a.x0} y1={Math.min(a.y0, a.y1)} y2={Math.max(a.y0, a.y1)} stroke={INK} strokeWidth={1.3} />
      <line x1={a.x0} x2={a.x1} y1={yAxisPx} y2={yAxisPx} stroke={INK} strokeWidth={1.3} />
      <text x={(a.x0 + a.x1) / 2} y={xTop ? a.y0 - 17 : a.y1 + 25} textAnchor="middle" style={{ fontSize: 10.5 }}>{xl}</text>
      <text x={a.x0 - 28} y={(a.y0 + a.y1) / 2} transform={`rotate(-90 ${a.x0 - 28} ${(a.y0 + a.y1) / 2})`} textAnchor="middle" style={{ fontSize: 10.5 }}>{yl}</text>
    </g>
  );
}

/* ═════════════ 熱 1：穩態地溫曲線（兩層熱源） ═════════════ */

export function GeothermDemo() {
  const [qm, setQm] = useState(21); // mW/m²
  const [A1, setA1] = useState(2.5); // µW/m³
  const [A2, setA2] = useState(0.4);
  const [z1, setZ1] = useState(20); // km
  const [z2, setZ2] = useState(36);
  const [k, setK] = useState(2.5);
  const Z2 = Math.max(z2, z1);
  // 往上的熱流 q(z) = q0 − ∫A dz；溫度 T = ∫ q/k dz（單位：mW/m²、µW/m³、km → °C）
  const q0 = qm + A1 * z1 + A2 * (Z2 - z1);
  const T = (z: number) => {
    if (z <= z1) return (q0 * z - (A1 * z * z) / 2) / k;
    const T1 = (q0 * z1 - (A1 * z1 * z1) / 2) / k;
    const qz1 = q0 - A1 * z1;
    if (z <= Z2) return T1 + (qz1 * (z - z1) - (A2 * (z - z1) ** 2) / 2) / k;
    const T2 = T1 + (qz1 * (Z2 - z1) - (A2 * (Z2 - z1) ** 2) / 2) / k;
    return T2 + (qm * (z - Z2)) / k;
  };
  const W = 400, H = 330;
  const a = axis(52, W - 12, 40, H - 16, 0, 1200, 0, 50);
  const zs = Array.from({ length: 101 }, (_, i) => i * 0.5);
  const curve = poly(zs.map((z) => [a.X(clamp(T(z), 0, 1200)), a.Y(z)]));
  const naive = poly(zs.map((z) => [a.X(clamp((q0 * z) / k, 0, 1200)), a.Y(z)]));
  const presets: [string, number, number, number, number, number, number][] = [
    ["作業 4(b)", 21, 2.5, 0.4, 20, 36, 2.5],
    ["沒有熱源", 60, 0, 0, 20, 36, 2.5],
    ["古老地盾", 21, 1.2, 0.3, 14, 40, 3.0],
    ["花崗岩多的年輕造山帶", 40, 3.5, 0.6, 15, 35, 2.5],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：熱源放在哪裡，地溫曲線就怎麼彎</b>
        <span>上層熱源 A₁、下層 A₂、底部熱流 qₘ</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="兩層熱源的穩態地溫曲線">
          <rect x={a.x0} y={a.Y(0)} width={a.x1 - a.x0} height={a.Y(z1) - a.Y(0)} fill={C.orange} fillOpacity={0.1} />
          <rect x={a.x0} y={a.Y(z1)} width={a.x1 - a.x0} height={a.Y(Z2) - a.Y(z1)} fill={C.gold} fillOpacity={0.08} />
          <Frame a={a} xt={[0, 200, 400, 600, 800, 1000, 1200]} yt={[0, 10, 20, 30, 40, 50]} xl="溫度（°C）" yl="深度（km）" xTop />
          <text x={a.x1 - 4} y={a.Y(z1 / 2) + 4} textAnchor="end" style={{ fontSize: 10, fontWeight: 700, fill: C.orange, ...halo }}>A₁ = {fmt(A1, 1)}</text>
          {Z2 > z1 && <text x={a.x1 - 4} y={a.Y((z1 + Z2) / 2) + 4} textAnchor="end" style={{ fontSize: 10, fontWeight: 700, ...halo }}>A₂ = {fmt(A2, 1)}</text>}
          <text x={a.x1 - 4} y={a.Y(Math.min(49, Z2 + 5)) + 4} textAnchor="end" style={{ fontSize: 10, ...halo }}>A = 0（地函）</text>
          <polyline points={naive} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={1.6} strokeDasharray="5 4" />
          <polyline points={curve} fill="none" stroke={C.rose} strokeWidth={2.8} />
          <circle cx={a.X(T(z1))} cy={a.Y(z1)} r={4} fill={C.gold} stroke={INK} />
          <circle cx={a.X(clamp(T(Z2), 0, 1200))} cy={a.Y(Z2)} r={4} fill={C.gold} stroke={INK} />
          <text x={a.X(clamp((q0 * 6) / k, 0, 1100)) + 8} y={a.Y(6)} style={{ fontSize: 9.5, ...halo }}>← 照地表梯度直接外插</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>底部（地函）熱流 qₘ</span><span>{qm} mW/m²</span></label>
            <input type="range" min={10} max={70} step={1} value={qm} onChange={(e) => setQm(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>上層熱生成 A₁</span><span>{fmt(A1, 1)} µW/m³</span></label>
            <input type="range" min={0} max={4} step={0.1} value={A1} onChange={(e) => setA1(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>下層熱生成 A₂</span><span>{fmt(A2, 1)} µW/m³</span></label>
            <input type="range" min={0} max={1.5} step={0.1} value={A2} onChange={(e) => setA2(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>上層底部 z₁</span><span>{z1} km</span></label>
            <input type="range" min={4} max={36} step={1} value={z1} onChange={(e) => setZ1(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>下層底部 z₂</span><span>{Z2} km</span></label>
            <input type="range" min={4} max={46} step={1} value={z2} onChange={(e) => setZ2(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>熱傳導係數 k</span><span>{fmt(k, 1)} W m⁻¹ °C⁻¹</span></label>
            <input type="range" min={1.5} max={4} step={0.1} value={k} onChange={(e) => setK(+e.target.value)} />
          </div>
          <div className="ix-readout">
            地表熱流 q₀ = qₘ + A₁z₁ + A₂(z₂ − z₁) = <b>{fmt(q0, 1)} mW/m²</b>
            <br />地表梯度 = q₀/k = {fmt(q0 / k, 1)} °C/km
            <br />T(z₁) = <b>{fmt(T(z1), 0)} °C</b>，T(z₂) = <b>{fmt(T(Z2), 0)} °C</b>
          </div>
          <div className="ix-btns">
            {presets.map(([s, a1, a2, a3, a4, a5, a6]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setQm(a1); setA1(a2); setA2(a3); setZ1(a4); setZ2(a5); setK(a6); }}>{s}</button>
            ))}
          </div>
          <div className="ix-note">
            虛線是「把地表量到的梯度直接往下延伸」。放射性熱源越集中在淺處，真正的曲線越早往左彎：熱流有一部分是淺處自己產生的，往下走就少了這一份，梯度變小。所以只拿地表梯度外插，會把深處的溫度高估很多。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 熱 2：岩脈冷卻（Eq. 7.37） ═════════════ */

const TIMES: [string, number][] = [
  ["1 小時", 3600],
  ["1 天", 86400],
  ["2 天", 2 * 86400],
  ["1 週", 7 * 86400],
  ["1 個月", 2.592e6],
  ["1 年", YR],
  ["10 年", 10 * YR],
  ["100 年", 100 * YR],
];

export function DykeCoolingDemo() {
  const [w, setW] = useState(1); // 半寬 m
  const [lt, setLt] = useState(Math.log10(7 * 86400)); // log10 秒
  const T0 = 1000;
  const kap = 1e-6;
  const t = 10 ** lt;
  const s = 2 * Math.sqrt(kap * t);
  const Tx = (x: number) => (T0 / 2) * (erf((w - x) / s) + erf((w + x) / s));
  const W = 400, H = 330;
  const a = axis(46, W - 12, 18, 186, -4, 4, 1000, 0);
  const xs = Array.from({ length: 161 }, (_, i) => -4 + i * 0.05);
  const prof = poly(xs.map((u) => [a.X(u), a.Y(Tx(u * w))]));
  // 下圖：中心溫度隨時間
  const b = axis(46, W - 12, 222, 300, 3, 10, 1000, 0);
  const lts = Array.from({ length: 141 }, (_, i) => 3 + i * 0.05);
  const centre = poly(lts.map((l) => [b.X(l), b.Y(T0 * erf(w / (2 * Math.sqrt(kap * 10 ** l))))]));
  const Tc = Tx(0);
  const tau = (w * w) / kap;
  const label = (sec: number) => (sec < 86400 ? `${fmt(sec / 3600, 1)} 小時` : sec < 60 * 86400 ? `${fmt(sec / 86400, 1)} 天` : sec < 2 * YR ? `${fmt(sec / 2.592e6, 1)} 個月` : `${fmt(sec / YR, 1)} 年`);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：岩脈怎麼冷下來</b>
        <span>先猜：寬度加倍，冷卻時間變幾倍？</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="岩脈冷卻的誤差函數解">
          <rect x={a.X(-1)} y={a.y0} width={a.X(1) - a.X(-1)} height={a.y1 - a.y0} fill={C.orange} fillOpacity={0.12} />
          <text x={a.X(0)} y={a.y1 - 6} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>岩脈（寬 2w）</text>
          <text x={a.X(-2.6)} y={a.y1 - 6} textAnchor="middle" style={{ fontSize: 10, ...halo }}>圍岩</text>
          <text x={a.X(2.6)} y={a.y1 - 6} textAnchor="middle" style={{ fontSize: 10, ...halo }}>圍岩</text>
          <Frame a={a} xt={[-4, -3, -2, -1, 0, 1, 2, 3, 4]} yt={[0, 250, 500, 750, 1000]} xl="x / w" yl="T（°C）" />
          <polyline points={poly([[a.X(-4), a.Y(0)], [a.X(-1), a.Y(0)], [a.X(-1), a.Y(1000)], [a.X(1), a.Y(1000)], [a.X(1), a.Y(0)], [a.X(4), a.Y(0)]])} fill="none" stroke={INK} strokeOpacity={0.45} strokeDasharray="4 3" />
          <polyline points={prof} fill="none" stroke={C.rose} strokeWidth={2.8} />
          <circle cx={a.X(0)} cy={a.Y(Tc)} r={4} fill={C.gold} stroke={INK} />
          <text x={a.X(0) + 7} y={a.Y(Tc) - 6} style={{ fontSize: 10.5, fontWeight: 800, ...halo }}>{fmt(Tc, 0)} °C</text>
          <Frame a={b} xt={[3, 4, 5, 6, 7, 8, 9, 10]} yt={[0, 500, 1000]} xl="log₁₀ 時間（秒）　4 ≈ 3 小時、6 ≈ 12 天、7.5 ≈ 1 年、9.5 ≈ 100 年" yl="中心 T" />
          <polyline points={centre} fill="none" stroke={C.teal} strokeWidth={2.2} />
          <line x1={b.X(lt)} x2={b.X(lt)} y1={b.y0} y2={b.y1} stroke={C.rose} strokeWidth={1.4} />
          <circle cx={b.X(lt)} cy={b.Y(Tc)} r={3.5} fill={C.rose} />
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>岩脈半寬 w</span><span>{fmt(w, 1)} m（總寬 {fmt(2 * w, 1)} m）</span></label>
            <input type="range" min={0.5} max={10} step={0.5} value={w} onChange={(e) => setW(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>經過時間</span><span>{label(t)}</span></label>
            <input type="range" min={3} max={10} step={0.02} value={lt} onChange={(e) => setLt(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {TIMES.map(([s2, sec]) => (
              <button key={s2} type="button" className="ix-btn" onClick={() => setLt(Math.log10(sec))}>{s2}</button>
            ))}
          </div>
          <div className="ix-readout">
            中心 T = T₀ erf(w / 2√κt) = <b>{fmt(Tc, 0)} °C</b>
            <br />接觸面 T(w) = {fmt(Tx(w), 0)} °C；離接觸面 w 處 = {fmt(Tx(2 * w), 0)} °C
            <br />特徵時間 τ = w²/κ = <b>{label(tau)}</b>（中心降到約一半）
          </div>
          <div className="ix-note">
            T₀ = 1000 °C、κ = 10⁻⁶ m²/s。w = 1 m 時按「1 週、1 個月、1 年」會看到 637、340、100 °C，就是投影片 p.4 的 640、340、100。把 w 改成 2 m 再找「中心 100 °C」，時間變 4 倍：答案只依賴 w/√(κt)，所以 t ∝ w²。圍岩最高只被加熱到 T₀/2（接觸面），離接觸面 w 處最高約 T₀/4，所以接觸變質帶很窄。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 熱 2：海洋岩石圈冷卻（半空間 vs 板塊模型） ═════════════ */

const HS = { Ta: 1365, alpha: 3.1e-5, k: 3.138, kap: 0.804e-6, rhoA: 3330, rhoW: 1000, dr: 2.6 };
const GDH = { L: 95e3, Ta: 1450, alpha: 3.1e-5, k: 3.138, kap: 0.804e-6, rhoA: 3330, rhoW: 1000, dr: 2.6 };

export function hsDepth(tMa: number) {
  const t = tMa * MA;
  return HS.dr + ((2 * HS.rhoA * HS.alpha * HS.Ta) / (HS.rhoA - HS.rhoW)) * Math.sqrt((HS.kap * t) / Math.PI) / 1000;
}
export function hsQ(tMa: number) {
  return ((HS.k * HS.Ta) / Math.sqrt(Math.PI * HS.kap * tMa * MA)) * 1000;
}
export function plateDepth(tMa: number) {
  const t = tMa * MA;
  let s = 0;
  for (let n = 1; n < 80; n += 2) s += Math.exp((-n * n * Math.PI * Math.PI * GDH.kap * t) / (GDH.L * GDH.L)) / (n * n);
  return GDH.dr + ((GDH.rhoA * GDH.alpha * GDH.Ta * GDH.L) / (2 * (GDH.rhoA - GDH.rhoW))) * (1 - (8 / (Math.PI * Math.PI)) * s) / 1000;
}
export function plateQ(tMa: number) {
  const t = tMa * MA;
  let s = 0;
  for (let n = 1; n < 400; n++) {
    const e = Math.exp((-n * n * Math.PI * Math.PI * GDH.kap * t) / (GDH.L * GDH.L));
    s += e;
    if (e < 1e-9) break;
  }
  return ((GDH.k * GDH.Ta) / GDH.L) * (1 + 2 * s) * 1000;
}
function plateT(zKm: number, tMa: number) {
  const z = zKm * 1000;
  if (z >= GDH.L) return GDH.Ta;
  const t = tMa * MA;
  let s = z / GDH.L;
  for (let n = 1; n < 120; n++) s += (2 / (n * Math.PI)) * Math.sin((n * Math.PI * z) / GDH.L) * Math.exp((-n * n * Math.PI * Math.PI * GDH.kap * t) / (GDH.L * GDH.L));
  return GDH.Ta * s;
}
const hsT = (zKm: number, tMa: number) => HS.Ta * erf((zKm * 1000) / (2 * Math.sqrt(HS.kap * tMa * MA)));

export function OceanCoolingDemo() {
  const [age, setAge] = useState(50);
  const W = 420, H = 456;
  const A = axis(44, 200, 26, 160, 0, 180, 2, 7);
  const B = axis(256, 410, 26, 160, 0, 180, 0, 300);
  const G = axis(60, 410, 236, 400, 0, 1500, 0, 150);
  const ages = Array.from({ length: 181 }, (_, i) => Math.max(i, 0.3));
  const dHS = poly(ages.map((t) => [A.X(t), A.Y(clamp(hsDepth(t), 2, 7))]));
  const dPl = poly(ages.map((t) => [A.X(t), A.Y(plateDepth(t))]));
  const qHS = poly(ages.filter((t) => t >= 1.5).map((t) => [B.X(t), B.Y(clamp(hsQ(t), 0, 300))]));
  const qPl = poly(ages.filter((t) => t >= 1.5).map((t) => [B.X(t), B.Y(clamp(plateQ(t), 0, 300))]));
  const zs = Array.from({ length: 151 }, (_, i) => i);
  const gHS = poly(zs.map((z) => [G.X(hsT(z, age)), G.Y(z)]));
  const gPl = poly(zs.map((z) => [G.X(plateT(z, age)), G.Y(z)]));
  // 二分法：HS 的 1100 °C 等溫面深度
  const inv = (target: number) => {
    let lo = 0, hi = 400;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (hsT(m, age) < target) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  const zHS = inv(1100);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：海洋板塊越老，越深、越冷</b>
        <span>拖年齡，看兩個模型在 70 Ma 之後分家</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="半空間冷卻模型與板塊模型的海床深度、熱流與地溫曲線">
          <Frame a={A} xt={[0, 60, 120, 180]} yt={[2, 3, 4, 5, 6, 7]} xl="年齡（Ma）" yl="海床深度（km）" />
          <polyline points={dHS} fill="none" stroke={C.blue} strokeWidth={2.2} strokeDasharray="6 4" />
          <polyline points={dPl} fill="none" stroke={C.rose} strokeWidth={2.4} />
          <circle cx={A.X(age)} cy={A.Y(clamp(hsDepth(age), 2, 7))} r={3.5} fill={C.blue} />
          <circle cx={A.X(age)} cy={A.Y(plateDepth(age))} r={3.5} fill={C.rose} />
          <Frame a={B} xt={[0, 60, 120, 180]} yt={[0, 100, 200, 300]} xl="年齡（Ma）" yl="熱流（mW/m²）" />
          <polyline points={qHS} fill="none" stroke={C.blue} strokeWidth={2.2} strokeDasharray="6 4" />
          <polyline points={qPl} fill="none" stroke={C.rose} strokeWidth={2.4} />
          <line x1={B.X(age)} x2={B.X(age)} y1={B.y0} y2={B.y1} stroke={INK} strokeOpacity={0.35} />
          <Frame a={G} xt={[0, 300, 600, 900, 1200, 1500]} yt={[0, 50, 100, 150]} xl={`${age} Ma 的地溫曲線　溫度（°C）`} yl="深度（km）" />
          <line x1={G.x0} x2={G.x1} y1={G.Y(95)} y2={G.Y(95)} stroke={C.rose} strokeOpacity={0.5} strokeDasharray="3 3" />
          <text x={G.x1 - 2} y={G.Y(95) - 4} textAnchor="end" style={{ fontSize: 9.5, fill: C.rose, ...halo }}>板塊模型的底：L = 95 km、1450 °C</text>
          <polyline points={gHS} fill="none" stroke={C.blue} strokeWidth={2.2} strokeDasharray="6 4" />
          <polyline points={gPl} fill="none" stroke={C.rose} strokeWidth={2.4} />
          <g>
            <line x1={70} x2={92} y1={446} y2={446} stroke={C.blue} strokeWidth={2.2} strokeDasharray="6 4" />
            <text x={96} y={450} style={{ fontSize: 10 }}>半空間（HS）</text>
            <line x1={190} x2={212} y1={446} y2={446} stroke={C.rose} strokeWidth={2.4} />
            <text x={216} y={450} style={{ fontSize: 10 }}>板塊模型（GDH1）</text>
          </g>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>海洋板塊年齡</span><span>{age} Ma</span></label>
            <input type="range" min={1} max={180} step={1} value={age} onChange={(e) => setAge(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {[5, 20, 50, 70, 120, 180].map((t) => (
              <button key={t} type="button" className="ix-btn" aria-pressed={age === t} onClick={() => setAge(t)}>{t} Ma</button>
            ))}
          </div>
          <div className="ix-readout">
            深度：HS <b>{fmt(hsDepth(age), 2)} km</b>、板塊 <b>{fmt(plateDepth(age), 2)} km</b>
            <br />熱流：HS {fmt(hsQ(age), 0)}、板塊 {fmt(plateQ(age), 0)} mW/m²
            <br />HS 的 1100 °C 等溫面在 {fmt(zHS, 0)} km
          </div>
          <div className="ix-note">
            兩條線都是用 Fowler Table 7.4 的參數直接算的（HS：Tₐ = 1365 °C；GDH1：L = 95 km、Tₐ = 1450 °C；兩者 α = 3.1×10⁻⁵、k = 3.138、κ = 0.804×10⁻⁶）。年輕時兩個模型幾乎一樣，深度都隨 √t 增加；板塊模型的底部固定在 95 km，約 70 Ma 以後「底下的熱補上來」，深度停在 5.65 km、熱流停在 kTₐ/L ≈ 48 mW/m²。真正的老海床確實變平，這是板塊模型贏的地方。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 熱 3：熱流區 Q₀ = Qᵣ + D·A₀，以及為什麼是指數遞減 ═════════════ */

const PROV: [string, number, number, number][] = [
  // 名稱、平均 Q₀、Qᵣ（mW/m²）、D（km）— Fowler Table 7.6（Sclater et al., 1980）
  ["盆嶺區（美國）", 92, 59, 9.4],
  ["內華達山脈（美國）", 39, 17, 10.1],
  ["美國東部", 57, 33, 7.5],
  ["蘇必略省（加拿大地盾）", 39, 21, 14.4],
  ["英國", 59, 24, 16.0],
  ["西澳", 39, 26, 4.5],
  ["中澳", 83, 27, 11.1],
  ["烏克蘭地盾", 37, 25, 7.1],
];

export function HeatFlowProvinceDemo() {
  const [p, setP] = useState(2);
  const [ero, setEro] = useState(0); // km
  const [model, setModel] = useState<"exp" | "slab">("exp");
  const [name, , Qr, D] = PROV[p];
  const W = 400, H = 296;
  const a = axis(48, W - 14, 20, 262, 0, 8, 140, 0);
  // 示意的岩體：剝蝕前都在直線上
  const A0s = [1, 2, 3, 4.5, 6, 7.5];
  const pts = A0s.map((A0) => {
    if (model === "exp") {
      const An = A0 * Math.exp(-ero / D);
      return { A: An, Q: Qr + D * An };
    }
    // 均勻厚度 D 的放射層：A₀ 不變，層變薄
    const left = Math.max(D - ero, 0);
    return { A: left > 0 ? A0 : 0, Q: Qr + A0 * left };
  });
  const line = poly([[a.X(0), a.Y(Qr)], [a.X(8), a.Y(Qr + D * 8)]].map(([x, y]) => [x, Math.max(y, a.y0)] as [number, number]));
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：剝蝕之後，點還在不在同一條線上？</b>
        <span>先猜：哪一種熱源分布能讓直線關係保留下來</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="熱流區的地表熱流與地表熱生成線性關係">
          <Frame a={a} xt={[0, 2, 4, 6, 8]} yt={[0, 20, 40, 60, 80, 100, 120, 140]} xl="地表岩石的熱生成 A₀（µW/m³）" yl="地表熱流 Q₀（mW/m²）" />
          <polyline points={line} fill="none" stroke={C.teal} strokeWidth={2} />
          <text x={a.X(0) + 4} y={a.Y(Qr) - 6} style={{ fontSize: 10, fill: C.teal, fontWeight: 700, ...halo }}>截距 Qᵣ = {Qr}</text>
          {A0s.map((A0, i) => (
            <circle key={`o${i}`} cx={a.X(A0)} cy={a.Y(Qr + D * A0)} r={4.5} fill="none" stroke={INK} strokeOpacity={0.35} strokeDasharray="2 2" />
          ))}
          {pts.map((q, i) => (
            <circle key={`n${i}`} cx={a.X(q.A)} cy={a.Y(Math.min(q.Q, 140))} r={4.5} fill={model === "exp" ? C.orange : C.rose} stroke={INK} />
          ))}
          <text x={a.x1 - 4} y={a.y0 + 14} textAnchor="end" style={{ fontSize: 10, ...halo }}>斜率 = D = {D} km</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>熱流區（Table 7.6）</span><span>{name}</span></label>
            <input type="range" min={0} max={PROV.length - 1} step={1} value={p} onChange={(e) => { setP(+e.target.value); setEro(0); }} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={model === "exp"} onClick={() => setModel("exp")}>A 隨深度指數遞減</button>
            <button type="button" className="ix-btn" aria-pressed={model === "slab"} onClick={() => setModel("slab")}>A 均勻、厚 D 的一層</button>
          </div>
          <div className="ix-row">
            <label><span>剝蝕掉的厚度</span><span>{fmt(ero, 1)} km</span></label>
            <input type="range" min={0} max={12} step={0.5} value={ero} onChange={(e) => setEro(+e.target.value)} />
          </div>
          <div className="ix-readout">
            {model === "exp" ? (
              <>剝掉 Δz 後：A₀′ = A₀e^(−Δz/D)，Q₀′ = Qᵣ + D·A₀′ → <b>點沿著同一條線往左下滑</b></>
            ) : (
              <>剝掉 Δz 後：A₀ 不變、層變薄，Q₀′ = Qᵣ + A₀(D − Δz) → <b>點垂直往下掉，離開直線</b></>
            )}
          </div>
          <div className="ix-note">
            空心虛線圈是剝蝕前的位置（示意的六個岩體，不是實測資料；直線的 Qᵣ 與 D 是 Table 7.6 的值）。同一個熱流區裡的岩體被剝蝕的深度各不相同，現在卻仍然排成一條直線，所以熱源應該是隨深度指數遞減：只有這種分布在剝蝕後還保持 Q₀ = Qᵣ + D·A₀。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地震學 1：彈性係數 → 波速 ═════════════ */

const MATS: [string, number, number, number][] = [
  // 名稱、λ（GPa）、μ（GPa）、ρ（g/cm³）— Stein & Wysession Table 2.3
  ["水", 2.1, 0, 1.0],
  ["砂岩", 13, 6, 1.9],
  ["橄欖石", 74, 82, 3.2],
  ["鈣鈦礦（下地函）", 164, 153, 4.1],
  ["泊松固體（λ = μ）", 30, 30, 2.7],
];

export function ModuliDemo() {
  const [lam, setLam] = useState(74);
  const [mu, setMu] = useState(82);
  const [rho, setRho] = useState(3.2);
  const K = lam + (2 * mu) / 3;
  const E = mu > 0 ? (mu * (3 * lam + 2 * mu)) / (lam + mu) : 0;
  const nu = lam / (2 * (lam + mu));
  // √(GPa / (g/cm³)) = km/s
  const a = Math.sqrt((lam + 2 * mu) / rho);
  const b = Math.sqrt(mu / rho);
  const W = 400, H = 210;
  const sc = (v: number) => 60 + (v / 12) * 320;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：兩個彈性常數，決定兩種波速</b>
        <span>把 μ 拉到 0，看 S 波發生什麼事</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="Lamé 常數、密度與 P、S 波速">
          {[0, 2, 4, 6, 8, 10, 12].map((v) => (
            <g key={v}>
              <line x1={sc(v)} x2={sc(v)} y1={30} y2={150} stroke={INK} strokeOpacity={0.1} />
              <text x={sc(v)} y={166} textAnchor="middle" style={{ fontSize: 9.5 }}>{v}</text>
            </g>
          ))}
          <text x={220} y={184} textAnchor="middle" style={{ fontSize: 10.5 }}>波速（km/s）</text>
          <text x={52} y={68} textAnchor="end" style={{ fontSize: 11, fontWeight: 800 }}>P 波 α</text>
          <rect x={60} y={52} width={Math.max(sc(Math.min(a, 12)) - 60, 0)} height={24} fill={C.orange} fillOpacity={0.75} />
          <text x={sc(Math.min(a, 12)) + 5} y={69} style={{ fontSize: 11, fontWeight: 800, ...halo }}>{fmt(a, 2)}</text>
          <text x={52} y={118} textAnchor="end" style={{ fontSize: 11, fontWeight: 800 }}>S 波 β</text>
          <rect x={60} y={102} width={Math.max(sc(Math.min(b, 12)) - 60, 0)} height={24} fill={C.teal} fillOpacity={0.75} />
          <text x={sc(Math.min(b, 12)) + 5} y={119} style={{ fontSize: 11, fontWeight: 800, ...halo }}>{b > 0 ? fmt(b, 2) : "0：不能傳"}</text>
          <text x={220} y={204} textAnchor="middle" style={{ fontSize: 10.5, ...halo }}>
            α/β = {b > 0 ? fmt(a / b, 2) : "∞"}　（泊松固體 √3 = 1.73）
          </text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>λ（Lamé 第一常數）</span><span>{lam} GPa</span></label>
            <input type="range" min={0} max={250} step={1} value={lam} onChange={(e) => setLam(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>μ（剪力模數）</span><span>{mu} GPa</span></label>
            <input type="range" min={0} max={200} step={1} value={mu} onChange={(e) => setMu(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>ρ（密度）</span><span>{fmt(rho, 1)} g/cm³</span></label>
            <input type="range" min={1} max={6} step={0.1} value={rho} onChange={(e) => setRho(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {MATS.map(([s, l, m, r]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setLam(l); setMu(m); setRho(r); }}>{s}</button>
            ))}
          </div>
          <div className="ix-readout">
            K = λ + 2μ/3 = <b>{fmt(K, 0)} GPa</b>；E = <b>{fmt(E, 0)} GPa</b>
            <br />泊松比 ν = λ / 2(λ + μ) = <b>{fmt(nu, 3)}</b>
            <br />α = √((λ + 2μ)/ρ)、β = √(μ/ρ)
          </div>
          <div className="ix-note">
            單位小技巧：√(GPa ÷ g/cm³) 剛好是 km/s，所以直接開根號就是波速。液體 μ = 0：沒有抵抗剪切的能力，S 波傳不過去，ν = 0.5。這就是外核沒有 S 波的原因。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地震學 2：兩層地殼的走時（直達波、反射波、首波） ═════════════ */

export function RefractionDemo() {
  const [h, setH] = useState(23);
  const [v1, setV1] = useState(5.75);
  const [v2, setV2] = useState(7.9);
  const [red, setRed] = useState(true);
  const V2 = Math.max(v2, v1 + 0.1);
  const ic = Math.asin(v1 / V2);
  const tI = 2 * h * Math.sqrt(1 / (v1 * v1) - 1 / (V2 * V2)); // 截距時間
  const xCrit = 2 * h * Math.tan(ic); // 首波最早出現的距離
  const xc = 2 * h * Math.sqrt((V2 + v1) / (V2 - v1)); // 交越距離
  const R = red ? 6 : 0;
  const tr = (T: number, X: number) => T - (R ? X / R : 0);
  const W = 400, H = 398;
  // 上：射線圖
  const g = axis(46, W - 12, 18, 120, 0, 250, 0, 60);
  // 下：走時圖
  const tmin = red ? -6 : 0;
  const tmax = red ? 8 : 45;
  const a = axis(46, W - 12, 170, 350, 0, 250, tmax, tmin);
  const xs = Array.from({ length: 126 }, (_, i) => i * 2);
  const direct = poly(xs.map((X) => [a.X(X), a.Y(clamp(tr(X / v1, X), tmin, tmax))]));
  const refl = poly(xs.map((X) => [a.X(X), a.Y(clamp(tr(Math.sqrt(X * X + 4 * h * h) / v1, X), tmin, tmax))]));
  const head = poly(xs.filter((X) => X >= xCrit).map((X) => [a.X(X), a.Y(clamp(tr(X / V2 + tI, X), tmin, tmax))]));
  const Xr = Math.min(Math.max(xc + 40, 160), 240);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：莫氏怎麼從走時看出地殼的厚度</b>
        <span>三條線：直達 Pg、反射 PmP、首波 Pn</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="兩層模型的射線與走時曲線">
          <rect x={g.x0} y={g.Y(h)} width={g.x1 - g.x0} height={g.y1 - g.Y(h)} fill={C.violet} fillOpacity={0.12} />
          <rect x={g.x0} y={g.y0} width={g.x1 - g.x0} height={g.Y(h) - g.y0} fill={C.gold} fillOpacity={0.1} />
          <line x1={g.x0} x2={g.x1} y1={g.Y(h)} y2={g.Y(h)} stroke={INK} strokeWidth={1.4} />
          <text x={g.x1 - 4} y={g.Y(h) - 4} textAnchor="end" style={{ fontSize: 10, ...halo }}>莫荷面 {h} km</text>
          <text x={g.x0 + 4} y={g.Y(h / 2) + 4} style={{ fontSize: 10, ...halo }}>地殼 α₁ = {fmt(v1, 2)}</text>
          <text x={g.x0 + 4} y={g.y1 - 4} style={{ fontSize: 10, ...halo }}>地函 α₂ = {fmt(V2, 2)}</text>
          <line x1={g.X(0)} y1={g.Y(0)} x2={g.X(Xr)} y2={g.Y(0)} stroke={C.orange} strokeWidth={2} />
          <polyline points={poly([[g.X(0), g.Y(0)], [g.X(Xr / 2), g.Y(h)], [g.X(Xr), g.Y(0)]])} fill="none" stroke={C.teal} strokeWidth={1.8} strokeDasharray="5 3" />
          {Xr > xCrit && (
            <polyline points={poly([[g.X(0), g.Y(0)], [g.X(h * Math.tan(ic)), g.Y(h)], [g.X(Xr - h * Math.tan(ic)), g.Y(h)], [g.X(Xr), g.Y(0)]])} fill="none" stroke={C.rose} strokeWidth={2.2} />
          )}
          <text x={g.X(0)} y={g.Y(0) - 4} textAnchor="middle" style={{ fontSize: 12 }}>★</text>
          <text x={g.X(Xr)} y={g.Y(0) - 3} textAnchor="middle" style={{ fontSize: 11 }}>▼</text>
          <Frame a={a} xt={[0, 50, 100, 150, 200, 250]} yt={red ? [-6, -4, -2, 0, 2, 4, 6, 8] : [0, 10, 20, 30, 40]} xl="震央距 X（km）" yl={red ? "T − X/6（s）" : "走時 T（s）"} />
          <polyline points={direct} fill="none" stroke={C.orange} strokeWidth={2.2} />
          <polyline points={refl} fill="none" stroke={C.teal} strokeWidth={2} strokeDasharray="5 3" />
          <polyline points={head} fill="none" stroke={C.rose} strokeWidth={2.4} />
          {xc < 250 && <line x1={a.X(xc)} x2={a.X(xc)} y1={a.y0} y2={a.y1} stroke={INK} strokeOpacity={0.4} strokeDasharray="3 3" />}
          {xc < 250 && <text x={a.X(xc) + 4} y={a.Y(tmin) - 6} style={{ fontSize: 10, ...halo }}>交越距離 {fmt(xc, 0)} km</text>}
          <g>
            <line x1={70} x2={88} y1={391} y2={391} stroke={C.orange} strokeWidth={2.2} />
            <text x={92} y={395} style={{ fontSize: 10 }}>Pg 直達</text>
            <line x1={150} x2={168} y1={391} y2={391} stroke={C.teal} strokeWidth={2} strokeDasharray="5 3" />
            <text x={172} y={395} style={{ fontSize: 10 }}>PmP 反射</text>
            <line x1={240} x2={258} y1={391} y2={391} stroke={C.rose} strokeWidth={2.4} />
            <text x={262} y={395} style={{ fontSize: 10 }}>Pn 首波</text>
          </g>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>地殼厚度 H</span><span>{h} km</span></label>
            <input type="range" min={5} max={60} step={1} value={h} onChange={(e) => setH(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>地殼 P 波速 α₁</span><span>{fmt(v1, 2)} km/s</span></label>
            <input type="range" min={4.5} max={7} step={0.05} value={v1} onChange={(e) => setV1(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>地函 P 波速 α₂</span><span>{fmt(V2, 2)} km/s</span></label>
            <input type="range" min={6} max={9} step={0.05} value={v2} onChange={(e) => setV2(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={red} onClick={() => setRed(!red)}>{red ? "化簡走時 T − X/6（開）" : "化簡走時（關）"}</button>
            <button type="button" className="ix-btn" onClick={() => { setH(23); setV1(5.75); setV2(7.9); setRed(true); }}>p.100 練習題</button>
            <button type="button" className="ix-btn" onClick={() => { setH(54); setV1(5.4); setV2(7.9); setRed(false); }}>莫氏 1909</button>
            <button type="button" className="ix-btn" onClick={() => { setH(7); setV1(6.5); setV2(8.1); setRed(false); }}>海洋地殼</button>
          </div>
          <div className="ix-readout">
            臨界角 i<sub>c</sub> = sin⁻¹(α₁/α₂) = <b>{fmt((ic * 180) / Math.PI, 1)}°</b>
            <br />首波最早出現在 X = 2H tan i<sub>c</sub> = {fmt(xCrit, 0)} km
            <br />截距時間 2H√(1/α₁² − 1/α₂²) = <b>{fmt(tI, 2)} s</b>
            <br />交越距離 X<sub>c</sub> = 2H√((α₂+α₁)/(α₂−α₁)) = <b>{fmt(xc, 0)} km</b>
          </div>
          <div className="ix-note">
            斜率就是慢度 1/α：直達波斜率 1/α₁、首波斜率 1/α₂。打開化簡走時（減掉 X/6）後，速度剛好 6 km/s 的線會變水平，比 6 快的往下斜，比較好讀斜率。反射波永遠在兩者之後，遠距離時貼近直達波。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地震學 3：阻抗與反射、透射係數 ═════════════ */

export function ImpedanceDemo() {
  const [lr, setLr] = useState(Math.log10(0.2)); // log10(Z₂/Z₁)
  const r = 10 ** lr;
  const R = (1 - r) / (1 + r);
  const T = 2 / (1 + r);
  const eR = R * R;
  const eT = r * T * T;
  const W = 400, H = 190;
  const base = 120;
  const bar = (x: number, v: number, c: string, lab: string) => (
    <g>
      <rect x={x} y={v >= 0 ? base - v * 45 : base} width={56} height={Math.abs(v) * 45} fill={c} fillOpacity={0.75} />
      <text x={x + 28} y={(v >= 0 ? base - v * 45 : base + Math.abs(v) * 45) + (v >= 0 ? -5 : 13)} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, ...halo }}>{fmt(v, 2)}</text>
      <text x={x + 28} y={H - 6} textAnchor="middle" style={{ fontSize: 10.5 }}>{lab}</text>
    </g>
  );
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：從硬岩走進軟土，振幅會變大</b>
        <span>垂直入射的 SH 波，Z = ρβ</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="反射係數與透射係數">
          <line x1={20} x2={W - 10} y1={base} y2={base} stroke={INK} strokeWidth={1.2} />
          {bar(40, 1, INK, "入射 1")}
          {bar(150, R, C.teal, "反射 R")}
          {bar(260, T, C.orange, "透射 T")}
          <text x={W - 12} y={18} textAnchor="end" style={{ fontSize: 10.5, ...halo }}>能量：反射 {fmt(eR * 100, 0)}% ＋ 透射 {fmt(eT * 100, 0)}% = {fmt((eR + eT) * 100, 0)}%</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>阻抗比 Z₂/Z₁</span><span>{fmt(r, r < 0.1 ? 3 : 2)}</span></label>
            <input type="range" min={-2} max={2} step={0.01} value={lr} onChange={(e) => setLr(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {[0.01, 0.2, 1.1, 5, 100].map((v) => (
              <button key={v} type="button" className="ix-btn" onClick={() => setLr(Math.log10(v))}>{v}</button>
            ))}
          </div>
          <div className="ix-readout">
            R = (Z₁ − Z₂)/(Z₁ + Z₂) = <b>{fmt(R, 3)}</b>
            <br />T = 2Z₁/(Z₁ + Z₂) = <b>{fmt(T, 3)}</b>
            <br />{r < 1 ? "走進阻抗低（軟）的介質：透射振幅 > 1" : r > 1 ? "走進阻抗高（硬）的介質：反射反相、透射變小" : "兩邊一樣：完全透射"}
          </div>
          <div className="ix-note">
            按鈕是投影片 p.6–7 的五個例子（0.2 → R = +0.667、T = 1.667；5 → −0.667、0.333……）。振幅可以超過 1，但能量守恆：能量通量 ∝ Z·A²，所以 R² + (Z₂/Z₁)T² = 1。軟的沉積盆地（低阻抗）會把波的振幅放大，還會把能量關在裡面來回反射，地震動拖得很長（投影片 p.8 的盆地陷波）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地震學 3：Love 波頻散 ═════════════ */

function loveC(H: number, b1: number, b2: number, T: number, n: number) {
  // 等密度：μ ∝ β²
  const w = (2 * Math.PI) / T;
  const m1 = b1 * b1, m2 = b2 * b2;
  const f = (c: number) => {
    const e1 = Math.sqrt(1 / (b1 * b1) - 1 / (c * c));
    const e2 = Math.sqrt(1 / (c * c) - 1 / (b2 * b2));
    return w * e1 * H - (n * Math.PI + Math.atan((m2 * e2) / (m1 * e1)));
  };
  let lo = b1 * (1 + 1e-7), hi = b2 * (1 - 1e-7);
  if (f(lo) * f(hi) > 0) return NaN;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(lo) * f(m) <= 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

export function LoveDispersionDemo() {
  const [H, setH] = useState(40);
  const [T, setT] = useState(10);
  const b1 = 3.5, b2 = 4.5;
  const W = 400, H0 = 360;
  const a = axis(46, 250, 22, 200, 0, 60, b2, b1 - 0.05);
  const Ts = Array.from({ length: 119 }, (_, i) => 1 + i * 0.5);
  const curves = [0, 1, 2].map((n) => Ts.map((t) => [t, loveC(H, b1, b2, t, n)] as [number, number]).filter(([, c]) => Number.isFinite(c)));
  const cols = [C.rose, C.blue, C.teal];
  const c0 = loveC(H, b1, b2, T, 0);
  // 本徵函數（基態）
  const z = axis(290, 392, 22, 330, 0, 1, 0, 150);
  const w = (2 * Math.PI) / T;
  const e1 = Math.sqrt(1 / (b1 * b1) - 1 / (c0 * c0));
  const e2 = Math.sqrt(1 / (c0 * c0) - 1 / (b2 * b2));
  const V = (d: number) => (d <= H ? Math.cos(w * e1 * d) : Math.cos(w * e1 * H) * Math.exp(-w * e2 * (d - H)));
  const zs = Array.from({ length: 151 }, (_, i) => i);
  const eig = Number.isFinite(c0) ? poly(zs.map((d) => [z.X(clamp(V(d), -0.2, 1)), z.Y(d)])) : "";
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：Love 波的頻散</b>
        <span>週期越長，鑽得越深、跑得越快</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H0}`} className="ix-svg" role="img" aria-label="Love 波相速度隨週期變化與深度本徵函數">
          <Frame a={a} xt={[0, 10, 20, 30, 40, 50, 60]} yt={[3.5, 3.7, 3.9, 4.1, 4.3, 4.5]} xl="週期 T（s）" yl="相速度 c（km/s）" />
          {curves.map((pts, i) => (
            <polyline key={i} points={poly(pts.map(([t, c]) => [a.X(t), a.Y(c)]))} fill="none" stroke={cols[i]} strokeWidth={i === 0 ? 2.6 : 1.8} strokeDasharray={i === 0 ? undefined : "5 3"} />
          ))}
          {Number.isFinite(c0) && <circle cx={a.X(T)} cy={a.Y(c0)} r={4.5} fill={C.gold} stroke={INK} />}
          <text x={a.x1 - 2} y={a.Y(b2) + 12} textAnchor="end" style={{ fontSize: 9.5, ...halo }}>β₂ = 4.5（下面的半空間）</text>
          <text x={a.x1 - 2} y={a.Y(b1) - 4} textAnchor="end" style={{ fontSize: 9.5, ...halo }}>β₁ = 3.5（上層）</text>
          <g>
            {["n = 0 基態", "n = 1", "n = 2"].map((s, i) => (
              <g key={s}>
                <line x1={60 + i * 70} x2={76 + i * 70} y1={244} y2={244} stroke={cols[i]} strokeWidth={2.2} strokeDasharray={i === 0 ? undefined : "5 3"} />
                <text x={80 + i * 70} y={248} style={{ fontSize: 9.5 }}>{s}</text>
              </g>
            ))}
          </g>
          <rect x={z.x0} y={z.Y(0)} width={z.x1 - z.x0} height={z.Y(Math.min(H, 150)) - z.Y(0)} fill={C.gold} fillOpacity={0.12} />
          <line x1={z.X(0)} x2={z.X(0)} y1={z.y0} y2={z.y1} stroke={INK} strokeOpacity={0.4} />
          <line x1={z.x0} x2={z.x1} y1={z.Y(H)} y2={z.Y(H)} stroke={INK} strokeDasharray="3 3" />
          <polyline points={eig} fill="none" stroke={C.rose} strokeWidth={2.4} />
          {[0, 50, 100, 150].map((d) => (
            <text key={d} x={z.x0 - 4} y={z.Y(d) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{d}</text>
          ))}
          <text x={(z.x0 + z.x1) / 2} y={14} textAnchor="middle" style={{ fontSize: 10 }}>基態的 V(z)</text>
          <text x={(z.x0 + z.x1) / 2} y={H0 - 14} textAnchor="middle" style={{ fontSize: 10 }}>深度（km）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>上層厚度 H</span><span>{H} km</span></label>
            <input type="range" min={5} max={60} step={1} value={H} onChange={(e) => setH(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>週期 T</span><span>{T} s</span></label>
            <input type="range" min={2} max={60} step={1} value={T} onChange={(e) => setT(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setH(40); setT(10); }}>p.21：40 km、10 s</button>
            <button type="button" className="ix-btn" onClick={() => { setH(40); setT(25); }}>40 km、25 s</button>
            <button type="button" className="ix-btn" onClick={() => { setH(20); setT(10); }}>p.22：20 km、10 s</button>
          </div>
          <div className="ix-readout">
            基態 c = <b>{Number.isFinite(c0) ? fmt(c0, 3) : "—"} km/s</b>
            <br />波長 λ = cT = {Number.isFinite(c0) ? fmt(c0 * T, 0) : "—"} km
            <br />半空間裡衰減長度 1/(ωη̂₂) = {Number.isFinite(c0) ? fmt(1 / (w * e2), 0) : "—"} km
          </div>
          <div className="ix-note">
            數值解 tan(ωη₁H) = μ₂η̂₂ / μ₁η₁（兩層密度相同，μ ∝ β²）。三個按鈕重現投影片的 3.566、3.803、3.716 km/s。短週期：幾乎全在慢的上層裡，c → β₁；長週期：大部分能量在快的半空間，c → β₂。每多一個高階模態（n = 1, 2）就多一個節點，而且要週期夠短才存在（截止週期）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地震學 4：震源頻譜與規模飽和 ═════════════ */

const M0of = (mw: number) => 10 ** (1.5 * mw + 9.1); // N·m
const fcOf = (mw: number, ds = 3e6) => 0.49 * 3500 * Math.cbrt(ds / M0of(mw)); // Brune
const omega = (mw: number, f: number) => M0of(mw) / (1 + (f / fcOf(mw)) ** 2);
const magAt = (mw: number, f: number) => (Math.log10(omega(mw, f)) - 9.1) / 1.5;

export function MagnitudeSaturationDemo() {
  const [mw, setMw] = useState(7);
  const W = 420, H = 300;
  const a = axis(50, 230, 20, 250, -3, 1, 13, 23); // log f, log Ω
  const lfs = Array.from({ length: 81 }, (_, i) => -3 + i * 0.05);
  const spec = (m: number) => poly(lfs.map((lf) => [a.X(lf), a.Y(clamp(Math.log10(omega(m, 10 ** lf)), 13, 23))]));
  const b = axis(276, 410, 20, 250, 3, 9.5, 3, 9.5);
  const ms = Array.from({ length: 66 }, (_, i) => 3 + i * 0.1);
  const line = (f: number) => poly(ms.map((m) => [b.X(m), b.Y(clamp(magAt(m, f), 3, 9.5))]));
  const fc = fcOf(mw);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：固定週期量振幅，大地震會「量不大」</b>
        <span>ω⁻² 震源模型、應力降固定 3 MPa</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="震源頻譜與規模飽和">
          <Frame a={a} xt={[-3, -2, -1, 0, 1]} yt={[13, 15, 17, 19, 21, 23]} xl="log₁₀ 頻率（Hz）" yl="log₁₀ 頻譜振幅（N·m）" />
          <line x1={a.X(Math.log10(0.05))} x2={a.X(Math.log10(0.05))} y1={a.y0} y2={a.y1} stroke={C.blue} strokeDasharray="4 3" />
          <text x={a.X(Math.log10(0.05)) + 3} y={a.y1 - 4} style={{ fontSize: 9.5, fill: C.blue, ...halo }}>20 s（Ms）</text>
          <line x1={a.X(0)} x2={a.X(0)} y1={a.y0} y2={a.y1} stroke={C.teal} strokeDasharray="4 3" />
          <text x={a.X(0) + 3} y={a.y1 - 16} style={{ fontSize: 9.5, fill: C.teal, ...halo }}>1 s（mb）</text>
          {[3, 4, 5, 6, 7, 8, 9].map((m) => (
            <polyline key={m} points={spec(m)} fill="none" stroke={INK} strokeOpacity={0.18} strokeWidth={1} />
          ))}
          <polyline points={spec(mw)} fill="none" stroke={C.rose} strokeWidth={2.6} />
          <circle cx={a.X(Math.log10(fc))} cy={a.Y(Math.log10(omega(mw, fc)))} r={4} fill={C.gold} stroke={INK} />
          <Frame a={b} xt={[4, 6, 8]} yt={[4, 5, 6, 7, 8, 9]} xl="真正的 Mw" yl="量到的規模" />
          <line x1={b.X(3)} y1={b.Y(3)} x2={b.X(9.5)} y2={b.Y(9.5)} stroke={C.rose} strokeWidth={2} />
          <polyline points={line(0.05)} fill="none" stroke={C.blue} strokeWidth={2.2} />
          <polyline points={line(1)} fill="none" stroke={C.teal} strokeWidth={2.2} />
          <line x1={b.X(mw)} x2={b.X(mw)} y1={b.y0} y2={b.y1} stroke={INK} strokeOpacity={0.35} />
          <text x={b.X(9.3)} y={b.Y(9.2)} textAnchor="end" style={{ fontSize: 9.5, fill: C.rose, ...halo }}>Mw</text>
          <text x={b.X(9.3)} y={b.Y(magAt(9.3, 0.05)) - 4} textAnchor="end" style={{ fontSize: 9.5, fill: C.blue, ...halo }}>20 s</text>
          <text x={b.X(9.3)} y={b.Y(magAt(9.3, 1)) - 4} textAnchor="end" style={{ fontSize: 9.5, fill: C.teal, ...halo }}>1 s</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>矩規模 Mw</span><span>{fmt(mw, 1)}</span></label>
            <input type="range" min={3} max={9.5} step={0.1} value={mw} onChange={(e) => setMw(+e.target.value)} />
          </div>
          <div className="ix-readout">
            M₀ = 10^(1.5Mw + 9.1) = <b>{M0of(mw).toExponential(2)} N·m</b>
            <br />角頻率 f<sub>c</sub> ≈ <b>{fc >= 1 ? fmt(fc, 1) : fc >= 0.01 ? fmt(fc, 3) : fc.toExponential(1)} Hz</b>（週期 {fmt(1 / fc, 1 / fc < 10 ? 1 : 0)} s）
            <br />用 20 s 量 ≈ <b>{fmt(magAt(mw, 0.05), 1)}</b>；用 1 s 量 ≈ <b>{fmt(magAt(mw, 1), 1)}</b>
          </div>
          <div className="ix-note">
            簡化模型（補充）：Brune 頻譜 M₀/(1 + (f/f<sub>c</sub>)²)，f<sub>c</sub> = 0.49β(Δσ/M₀)^(1/3)、β = 3.5 km/s。「量到的規模」= 把那個頻率的振幅當成 M₀ 換算。f<sub>c</sub> 比量測頻率高時（小地震），量到的就是平台，三個規模一致；地震一大、f<sub>c</sub> 掉到量測頻率以下，振幅只隨 M₀^(1/3) 長，規模就飽和。真實的 mb 大約在 6–6.5、Ms 在 8 出頭飽和，這個模型給出的量級相同。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地球內部：過渡帶厚度當溫度計 ═════════════ */

export function TransitionZoneDemo() {
  const [dT, setDT] = useState(-300);
  const [g660, setG660] = useState<"ol" | "gt">("ol");
  const s410 = 3; // MPa/K
  const s660 = g660 === "ol" ? -1.3 : 1.3;
  const dzdp = 0.03; // km/MPa
  const z410 = 410 + dzdp * s410 * dT;
  const z660 = 660 + dzdp * s660 * dT;
  const W = 400, H = 300;
  const a = axis(60, 390, 20, 280, -1, 1, 330, 740);
  // 剖面：中間有一個溫度異常（寬度 ±0.35），用高斯形狀
  const xs = Array.from({ length: 121 }, (_, i) => -1 + i / 60);
  const bump = (x: number) => Math.exp(-((x / 0.22) ** 2));
  const line410 = poly(xs.map((x) => [a.X(x), a.Y(410 + dzdp * s410 * dT * bump(x))]));
  const line660 = poly(xs.map((x) => [a.X(x), a.Y(660 + dzdp * s660 * dT * bump(x))]));
  const hot = dT > 0;
  const col = hot ? C.rose : C.blue;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：過渡帶厚度是地函溫度計</b>
        <span>冷的板片讓它變厚、熱的地函柱讓它變薄（橄欖石為主時）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="溫度異常改變 410 與 660 公里不連續面的深度">
          <rect x={a.X(-0.3)} y={a.y0} width={a.X(0.3) - a.X(-0.3)} height={a.y1 - a.y0} fill={col} fillOpacity={Math.min(Math.abs(dT) / 900, 0.35)} />
          {[400, 500, 600, 700].map((z) => (
            <g key={z}>
              <line x1={a.x0} x2={a.x1} y1={a.Y(z)} y2={a.Y(z)} stroke={INK} strokeOpacity={0.08} />
              <text x={a.x0 - 4} y={a.Y(z) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{z}</text>
            </g>
          ))}
          <line x1={a.x0} x2={a.x0} y1={a.y0} y2={a.y1} stroke={INK} strokeWidth={1.2} />
          <text x={22} y={(a.y0 + a.y1) / 2} transform={`rotate(-90 22 ${(a.y0 + a.y1) / 2})`} textAnchor="middle" style={{ fontSize: 10.5 }}>深度（km）</text>
          <polyline points={line410} fill="none" stroke={C.teal} strokeWidth={2.6} />
          <polyline points={line660} fill="none" stroke={C.violet} strokeWidth={2.6} />
          <text x={a.x1 - 2} y={a.Y(410) - 6} textAnchor="end" style={{ fontSize: 10.5, fill: C.teal, fontWeight: 700, ...halo }}>410</text>
          <text x={a.x1 - 2} y={a.Y(660) + 16} textAnchor="end" style={{ fontSize: 10.5, fill: C.violet, fontWeight: 700, ...halo }}>660</text>
          <line x1={a.X(0)} x2={a.X(0)} y1={a.Y(z410)} y2={a.Y(z660)} stroke={INK} strokeWidth={1.4} markerStart="url(#tz-k)" markerEnd="url(#tz-k)" />
          <Marks p="tz" />
          <text x={a.X(0) + 6} y={a.Y((z410 + z660) / 2)} style={{ fontSize: 11, fontWeight: 800, ...halo }}>{fmt(z660 - z410, 0)} km</text>
          <text x={a.X(0)} y={a.y1 - 4} textAnchor="middle" style={{ fontSize: 10, ...halo }}>{dT === 0 ? "正常地函" : hot ? `熱 ΔT = +${dT} K` : `冷 ΔT = ${dT} K`}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>溫度異常 ΔT</span><span>{dT > 0 ? "+" : ""}{dT} K</span></label>
            <input type="range" min={-800} max={400} step={10} value={dT} onChange={(e) => setDT(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={g660 === "ol"} onClick={() => setG660("ol")}>660 由橄欖石控制（dP/dT ≈ −1.3）</button>
            <button type="button" className="ix-btn" aria-pressed={g660 === "gt"} onClick={() => setG660("gt")}>660 由石榴子石控制（≈ +1.3）</button>
            <button type="button" className="ix-btn" onClick={() => setDT(-600)}>冷板片</button>
            <button type="button" className="ix-btn" onClick={() => setDT(200)}>地函柱</button>
          </div>
          <div className="ix-readout">
            410 深度 = 410 + 0.03 × 3 × ΔT = <b>{fmt(z410, 0)} km</b>
            <br />660 深度 = 660 + 0.03 × ({s660}) × ΔT = <b>{fmt(z660, 0)} km</b>
            <br />過渡帶厚度 = <b>{fmt(z660 - z410, 0)} km</b>（正常 250 km）
            <br />410：橄欖石 → 瓦茲利石；660：{g660 === "ol" ? "林伍德石 → 布里奇曼石 + 鐵方鎂石" : "石榴子石 → 布里奇曼石"}
          </div>
          <div className="ix-note">
            dz/dP ≈ 1/(ρg) ≈ 0.03 km/MPa。410 的 Clapeyron 斜率為正（放熱）：冷的地方提早轉變、變淺；660 由橄欖石控制時斜率為負（吸熱）：冷的地方延後、變深，所以冷板片附近過渡帶變厚、熱的地方變薄。如果熱的地方 660 由石榴子石控制（斜率為正），410 和 660 一起變深，厚度幾乎不變：冰島的接收函數就是這樣（Jenkins et al. 2016）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地球內部：Rayleigh 數與對流 ═════════════ */

export function RayleighDemo() {
  const [ld, setLd] = useState(Math.log10(2900)); // km
  const [dT, setDT] = useState(2000);
  const [leta, setLeta] = useState(21); // log10 Pa·s
  const alpha = 3e-5, g = 10, kap = 1e-6, rho = 4500;
  const d = 10 ** ld * 1000;
  const nu = 10 ** leta / rho;
  const Ra = (alpha * g * d ** 3 * dT) / (kap * nu);
  const lra = Math.log10(Ra);
  const W = 400, H = 120;
  const a = axis(30, 380, 0, 0, 0, 10, 0, 1);
  const zones: [number, number, string, string][] = [
    [0, 3.03, "傳導（不對流）", "var(--sage)"],
    [3.03, 5, "規則的對流胞", C.gold],
    [5, 6, "劇烈", C.orange],
    [6, 10, "不規則、時變", C.rose],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：地函為什麼一定在對流</b>
        <span>Ra = αgd³ΔT / κν</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="Rayleigh 數與對流型態">
          {zones.map(([lo, hi, s, c]) => (
            <g key={s}>
              <rect x={a.X(lo)} y={30} width={a.X(hi) - a.X(lo)} height={30} fill={c} fillOpacity={0.35} />
              <text x={(a.X(lo) + a.X(hi)) / 2} y={49} textAnchor="middle" style={{ fontSize: 9.5, fontWeight: 700 }}>{s}</text>
            </g>
          ))}
          {[0, 2, 4, 6, 8, 10].map((v) => (
            <text key={v} x={a.X(v)} y={78} textAnchor="middle" style={{ fontSize: 9.5 }}>10^{v}</text>
          ))}
          <line x1={a.X(clamp(lra, 0, 10))} x2={a.X(clamp(lra, 0, 10))} y1={20} y2={70} stroke={INK} strokeWidth={2.4} />
          <text x={a.X(clamp(lra, 0, 10))} y={16} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, ...halo }}>Ra ≈ {Ra.toExponential(1)}</text>
          <text x={a.X(3.03)} y={100} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>臨界 ~10³</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>層厚 d</span><span>{fmt(10 ** ld, 0)} km</span></label>
            <input type="range" min={1} max={Math.log10(3000)} step={0.01} value={ld} onChange={(e) => setLd(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>上下溫差 ΔT</span><span>{dT} K</span></label>
            <input type="range" min={10} max={4000} step={10} value={dT} onChange={(e) => setDT(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>黏滯度 η</span><span>10^{fmt(leta, 1)} Pa·s</span></label>
            <input type="range" min={18} max={25} step={0.1} value={leta} onChange={(e) => setLeta(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setLd(Math.log10(2900)); setDT(2000); setLeta(21); }}>全地函</button>
            <button type="button" className="ix-btn" onClick={() => { setLd(Math.log10(670)); setDT(1200); setLeta(20.5); }}>只有上地函</button>
            <button type="button" className="ix-btn" onClick={() => { setLd(Math.log10(100)); setDT(1300); setLeta(24); }}>堅硬的岩石圈</button>
          </div>
          <div className="ix-readout">
            Ra = αgd³ΔT / κν = <b>{Ra.toExponential(2)}</b>
            <br />運動黏滯度 ν = η/ρ = {nu.toExponential(1)} m²/s
          </div>
          <div className="ix-note">
            α = 3×10⁻⁵ K⁻¹、g = 10 m/s²、κ = 10⁻⁶ m²/s、ρ = 4500 kg/m³。Ra 是「浮力推動的對流」和「傳導＋黏滯把擾動抹平」的比值，超過約 10³ 開始對流。d 是三次方，所以厚的地函 Ra 遠遠超過臨界：全地函約 6×10⁷、上地函約 10⁶（Fowler Table 8.2），一定在對流，而且是不規則、隨時間變化的對流。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 地函地化：批次熔融與蜘蛛圖 ═════════════ */

// 橄欖岩的整體分配係數（示意值；左邊最不相容）。g：有石榴子石殘留時的值
const SPIDER: [string, number, number][] = [
  ["Rb", 0.0003, 0.0003],
  ["Ba", 0.0003, 0.0003],
  ["Th", 0.0005, 0.0005],
  ["U", 0.0008, 0.0008],
  ["Nb", 0.001, 0.001],
  ["La", 0.002, 0.003],
  ["Ce", 0.004, 0.005],
  ["Sr", 0.008, 0.008],
  ["Nd", 0.012, 0.02],
  ["Zr", 0.02, 0.04],
  ["Sm", 0.02, 0.05],
  ["Eu", 0.025, 0.07],
  ["Ti", 0.03, 0.08],
  ["Y", 0.05, 0.25],
  ["Yb", 0.06, 0.35],
  ["Lu", 0.06, 0.4],
];

export function SpiderDemo() {
  const [F, setF] = useState(0.05);
  const [gt, setGt] = useState(false);
  const [dep, setDep] = useState(false);
  const W = 420, H = 290;
  const a = axis(48, 410, 20, 250, 0, SPIDER.length - 1, 2.5, -1.5); // log10
  const batch = (D: number, f: number) => 1 / (D * (1 - f) + f);
  const F1 = 0.1; // 先熔掉 10% 形成虧損地函
  const src = (D: number) => (dep ? D * batch(D, F1) : 1); // 殘留 C_S/C_0
  const melt = SPIDER.map(([, d0, dg]) => {
    const D = gt ? dg : d0;
    return src(D) * batch(D, F);
  });
  const resid = SPIDER.map(([, d0, dg]) => {
    const D = gt ? dg : d0;
    return src(D) * D * batch(D, F);
  });
  const line = (v: number[]) => poly(v.map((c, i) => [a.X(i), a.Y(clamp(Math.log10(c), -1.5, 2.5))]));
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：熔得越少，蜘蛛圖越陡</b>
        <span>批次熔融 C<sub>L</sub>/C₀ = 1 / [D(1 − F) + F]</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="不相容元素的蜘蛛圖">
          {[-1, 0, 1, 2].map((v) => (
            <g key={v}>
              <line x1={a.x0} x2={a.x1} y1={a.Y(v)} y2={a.Y(v)} stroke={INK} strokeOpacity={v === 0 ? 0.5 : 0.1} strokeDasharray={v === 0 ? "4 3" : undefined} />
              <text x={a.x0 - 4} y={a.Y(v) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{10 ** v}</text>
            </g>
          ))}
          {SPIDER.map(([el], i) => (
            <text key={el} x={a.X(i)} y={a.y1 + 13} textAnchor="middle" style={{ fontSize: 9.5 }}>{el}</text>
          ))}
          <text x={a.x0} y={a.y1 + 28} style={{ fontSize: 9.5 }}>← 最不相容</text>
          <text x={a.x1} y={a.y1 + 28} textAnchor="end" style={{ fontSize: 9.5 }}>較不相容 →</text>
          <text x={14} y={(a.y0 + a.y1) / 2} transform={`rotate(-90 14 ${(a.y0 + a.y1) / 2})`} textAnchor="middle" style={{ fontSize: 10.5 }}>濃度 ÷ 原始地函</text>
          {dep && <polyline points={line(SPIDER.map(([, d0, dg]) => src(gt ? dg : d0)))} fill="none" stroke={C.sage} strokeWidth={1.8} strokeDasharray="5 3" />}
          <polyline points={line(resid)} fill="none" stroke={C.blue} strokeWidth={2} />
          <polyline points={line(melt)} fill="none" stroke={C.rose} strokeWidth={2.6} />
          {melt.map((c, i) => (
            <circle key={i} cx={a.X(i)} cy={a.Y(clamp(Math.log10(c), -1.5, 2.5))} r={2.6} fill={C.rose} />
          ))}
          <text x={a.X(0.3)} y={a.Y(clamp(Math.log10(melt[0]), -1.5, 2.5)) - 8} style={{ fontSize: 10, fill: C.rose, fontWeight: 700, ...halo }}>熔體</text>
          <text x={a.X(SPIDER.length - 1.3)} y={a.Y(clamp(Math.log10(resid[resid.length - 1]), -1.5, 2.5)) - 8} textAnchor="end" style={{ fontSize: 10, fill: C.blue, fontWeight: 700, ...halo }}>殘留固體</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>熔融程度 F</span><span>{fmt(F * 100, 1)}%</span></label>
            <input type="range" min={0.005} max={0.3} step={0.005} value={F} onChange={(e) => setF(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={gt} onClick={() => setGt(!gt)}>{gt ? "殘留有石榴子石（深）" : "殘留沒有石榴子石（淺）"}</button>
            <button type="button" className="ix-btn" aria-pressed={dep} onClick={() => setDep(!dep)}>{dep ? "源區：虧損地函（先熔過 10%）" : "源區：原始地函"}</button>
            <button type="button" className="ix-btn" onClick={() => { setF(0.1); setGt(false); setDep(true); }}>像 N-MORB</button>
            <button type="button" className="ix-btn" onClick={() => { setF(0.02); setGt(true); setDep(false); }}>像 OIB</button>
          </div>
          <div className="ix-readout">
            最不相容的 Rb：C<sub>L</sub>/C₀ ≈ 1/F = <b>{fmt(melt[0], 1)}</b>
            <br />Lu：<b>{fmt(melt[melt.length - 1], 2)}</b>
            <br />兩端比值（陡度）≈ {fmt(melt[0] / melt[melt.length - 1], 1)}
          </div>
          <div className="ix-note">
            分配係數是示意值（補充；量級參考橄欖岩的整體 D）。F 小時，最不相容的元素幾乎全部跑進那一點點熔體（≈ 1/F），比較不相容的 Lu 被 D 限制，曲線很陡（像 OIB）；F 大時大家都被稀釋到差不多（平）。殘留有石榴子石時，Y、Yb、Lu 被留在固體裡，右端往下彎（石榴子石訊號）。從「先熔過一次」的虧損地函再熔，左端反而低：就是 N-MORB 的形狀。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石圈：彈性板撓曲（線負載） ═════════════ */

export function FlexureDemo() {
  const [te, setTe] = useState(25); // 有效彈性厚度 km
  const [load, setLoad] = useState(1); // 相對負載
  const E = 7e10, nu = 0.25, g = 9.8, drho = 3300 - 1000;
  const D = (E * (te * 1000) ** 3) / (12 * (1 - nu * nu));
  const alpha = Math.pow((4 * D) / (drho * g), 0.25) / 1000; // km
  const V0 = 8e12 * load; // N/m（線負載，示意）
  const w0 = (V0 * (alpha * 1000) ** 3) / (8 * D) / 1000; // km
  const W = 400, H = 220;
  const xmax = 600;
  const a = axis(30, 390, 60, 200, -xmax, xmax, -1.2, 6);
  const xs = Array.from({ length: 241 }, (_, i) => -xmax + i * 5);
  const w = (x: number) => {
    const u = Math.abs(x) / alpha;
    return w0 * Math.exp(-u) * (Math.cos(u) + Math.sin(u));
  };
  const curve = poly(xs.map((x) => [a.X(x), a.Y(clamp(w(x), -1.2, 6))]));
  const xb = Math.PI * alpha; // 前隆位置（w = 0 之後的最大值大約在 πα）
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：板子越厚，凹得越淺、越寬</b>
        <span>線負載下的彈性板撓曲（例：夏威夷群島壓在太平洋板塊上）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="彈性岩石圈受線負載的撓曲">
          <line x1={a.x0} x2={a.x1} y1={a.Y(0)} y2={a.Y(0)} stroke={INK} strokeOpacity={0.3} strokeDasharray="4 3" />
          <polygon points={`${a.X(-20)},${a.Y(0)} ${a.X(0)},${a.Y(0) - 40} ${a.X(20)},${a.Y(0)}`} fill={C.orange} fillOpacity={0.7} />
          <text x={a.X(0)} y={a.Y(0) - 46} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>火山島負載</text>
          <polyline points={curve} fill="none" stroke={C.blue} strokeWidth={2.6} />
          <line x1={a.X(xb)} x2={a.X(xb)} y1={a.Y(0) - 10} y2={a.Y(0) + 24} stroke={C.rose} strokeDasharray="3 3" />
          <text x={a.X(xb)} y={a.Y(0) - 14} textAnchor="middle" style={{ fontSize: 9.5, fill: C.rose, ...halo }}>前隆 ≈ πα</text>
          <text x={a.X(-xb)} y={a.Y(0) - 14} textAnchor="middle" style={{ fontSize: 9.5, fill: C.rose, ...halo }}>前隆</text>
          <text x={a.X(0) + 6} y={a.Y(Math.min(w0, 6)) + 14} style={{ fontSize: 10.5, fontWeight: 800, ...halo }}>下凹 {fmt(w0, 1)} km</text>
          {[-600, -300, 0, 300, 600].map((x) => (
            <text key={x} x={a.X(x)} y={H - 6} textAnchor="middle" style={{ fontSize: 9.5 }}>{x}</text>
          ))}
          <text x={a.x1} y={20} textAnchor="end" style={{ fontSize: 10, ...halo }}>距離（km）；垂直方向誇大</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>有效彈性厚度 Tₑ</span><span>{te} km</span></label>
            <input type="range" min={5} max={60} step={1} value={te} onChange={(e) => setTe(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>負載大小（相對）</span><span>{fmt(load, 1)}×</span></label>
            <input type="range" min={0.2} max={2} step={0.1} value={load} onChange={(e) => setLoad(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => setTe(8)}>年輕、薄的板（中洋脊附近）</button>
            <button type="button" className="ix-btn" onClick={() => setTe(25)}>夏威夷（約 25–30 km）</button>
            <button type="button" className="ix-btn" onClick={() => setTe(50)}>老、厚的板</button>
          </div>
          <div className="ix-readout">
            撓曲剛度 D = ETₑ³ / 12(1 − ν²) = <b>{D.toExponential(2)} N·m</b>
            <br />撓曲參數 α = [4D / (Δρ g)]^(1/4) = <b>{fmt(alpha, 0)} km</b>
            <br />最大下凹 w₀ = V₀α³ / 8D = <b>{fmt(w0, 2)} km</b>
          </div>
          <div className="ix-note">
            E = 70 GPa、ν = 0.25、Δρ = 地函 − 海水 = 2300 kg/m³；負載是示意值。D ∝ Tₑ³，α ∝ Tₑ^(3/4)：板厚兩倍，撓曲寬約 1.7 倍、深度約剩 0.6 倍。剛度小的板（弱）下凹大、範圍窄；剛度大的板（強）下凹小、波長長，兩側還會翹起一圈前隆。量撓曲的形狀（或對應的重力異常）就能反推 Tₑ，它大約對應 400 °C 等溫線（〈熱 2〉）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 導論：地震儀是一個阻尼的慣性擺 ═════════════ */

export function SeismometerDemo() {
  const [T0, setT0] = useState(1); // 自然週期 s
  const [h, setH] = useState(0.7); // 阻尼比
  const W = 400, H = 260;
  const a = axis(50, 390, 20, 220, -2, 3, 1, -3); // log10 週期、log10 振幅比
  const resp = (T: number) => {
    const w = (2 * Math.PI) / T, w0 = (2 * Math.PI) / T0;
    return (w * w) / Math.sqrt((w0 * w0 - w * w) ** 2 + (2 * h * w0 * w) ** 2);
  };
  const lts = Array.from({ length: 201 }, (_, i) => -2 + i * 0.025);
  const curve = poly(lts.map((l) => [a.X(l), a.Y(clamp(Math.log10(resp(10 ** l)), -3, 1))]));
  const presets: [string, number, number][] = [
    ["Wood-Anderson（0.8 s）", 0.8, 0.8],
    ["短週期地震儀（1 s）", 1, 0.7],
    ["長週期（15 s）", 15, 0.7],
    ["寬頻（120 s）", 120, 0.7],
    ["幾乎沒阻尼", 1, 0.05],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：地震儀「聽得到」哪些週期</b>
        <span>m ẍ = −kx − cẋ + f(t)</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="阻尼慣性擺地震儀的振幅響應">
          {[-2, -1, 0, 1, 2, 3].map((l) => (
            <g key={l}>
              <line x1={a.X(l)} x2={a.X(l)} y1={a.y0} y2={a.y1} stroke={INK} strokeOpacity={0.08} />
              <text x={a.X(l)} y={a.y1 + 13} textAnchor="middle" style={{ fontSize: 9.5 }}>{10 ** l >= 1 ? fmt(10 ** l, 0) : fmt(10 ** l, 2)}</text>
            </g>
          ))}
          {[1, 0, -1, -2, -3].map((l) => (
            <g key={l}>
              <line x1={a.x0} x2={a.x1} y1={a.Y(l)} y2={a.Y(l)} stroke={INK} strokeOpacity={l === 0 ? 0.4 : 0.08} strokeDasharray={l === 0 ? "4 3" : undefined} />
              <text x={a.x0 - 4} y={a.Y(l) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{10 ** l}</text>
            </g>
          ))}
          <text x={(a.x0 + a.x1) / 2} y={H - 8} textAnchor="middle" style={{ fontSize: 10.5 }}>地動週期 T（s，對數）</text>
          <text x={14} y={(a.y0 + a.y1) / 2} transform={`rotate(-90 14 ${(a.y0 + a.y1) / 2})`} textAnchor="middle" style={{ fontSize: 10.5 }}>記錄振幅 ÷ 地動位移</text>
          <line x1={a.X(Math.log10(T0))} x2={a.X(Math.log10(T0))} y1={a.y0} y2={a.y1} stroke={C.rose} strokeDasharray="3 3" />
          <text x={a.X(Math.log10(T0)) + 4} y={a.y0 + 12} style={{ fontSize: 10, fill: C.rose, ...halo }}>自然週期 T₀</text>
          <polyline points={curve} fill="none" stroke={C.teal} strokeWidth={2.6} />
          <text x={a.X(-1.6)} y={a.Y(0) - 6} style={{ fontSize: 9.5, ...halo }}>← 比 T₀ 短：照實記位移</text>
          <text x={a.X(2.9)} y={a.Y(-2.6)} textAnchor="end" style={{ fontSize: 9.5, ...halo }}>比 T₀ 長：被壓小（∝ 1/T²）→</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>擺的自然週期 T₀</span><span>{fmt(T0, T0 < 10 ? 1 : 0)} s</span></label>
            <input type="range" min={0.1} max={150} step={0.1} value={T0} onChange={(e) => setT0(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>阻尼比 h</span><span>{fmt(h, 2)}</span></label>
            <input type="range" min={0.02} max={2} step={0.01} value={h} onChange={(e) => setH(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {presets.map(([s, t, d]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setT0(t); setH(d); }}>{s}</button>
            ))}
          </div>
          <div className="ix-readout">
            在 T₀ 處的放大 = 1/(2h) = <b>{fmt(1 / (2 * h), 2)}</b>
            <br />20 s 面波的響應 = <b>{fmt(resp(20), 3)}</b>
          </div>
          <div className="ix-note">
            地面動 u(t)，擺錘相對地面的位移 x 滿足 ẍ + 2hω₀ẋ + ω₀²x = −ü。週期比 T₀ 短的地動，擺錘幾乎不動（慣性），記到的就是地面位移；比 T₀ 長，擺錘跟著地面一起動，記錄被壓小。阻尼太小會在 T₀ 共振亂晃，所以 h 通常取 0.7 左右（1875 年義大利人加上阻尼，才有真正的地震儀）。要記長週期的面波和自由振盪，就要 T₀ 很長的寬頻地震儀。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 礦物物理：落球法量熔體黏滯度 ═════════════ */

export function FallingSphereDemo() {
  const [r, setR] = useState(50); // µm
  const [drho, setDrho] = useState(4000); // kg/m³
  const [leta, setLeta] = useState(1); // log10 Pa·s
  const g = 9.8;
  const eta = 10 ** leta;
  const v = (2 * drho * (r * 1e-6) ** 2 * g) / (9 * eta); // m/s
  const W = 400, H = 220;
  const frames = 6;
  const dt = 30; // s
  const L = 1.5e-3; // 樣品長 1.5 mm
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：用 X 光看小球往下掉，算出岩漿多黏</b>
        <span>終端速度 v = 2Δρr²g / 9η</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="高壓下落球法量測熔體黏滯度">
          {Array.from({ length: frames }, (_, i) => {
            const x = 30 + i * 60;
            const fall = Math.min(v * dt * i, L);
            const y = 30 + (fall / L) * 150;
            return (
              <g key={i}>
                <rect x={x} y={20} width={44} height={170} fill={INK} fillOpacity={0.12} stroke={INK} strokeOpacity={0.4} />
                <circle cx={x + 22} cy={y} r={Math.max(3, Math.min(10, r / 10))} fill={INK} fillOpacity={0.75} />
                <text x={x + 22} y={206} textAnchor="middle" style={{ fontSize: 9.5 }}>{i * dt} s</text>
              </g>
            );
          })}
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>小球半徑 r</span><span>{r} µm</span></label>
            <input type="range" min={10} max={100} step={1} value={r} onChange={(e) => setR(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>密度差 Δρ（球 − 熔體）</span><span>{drho} kg/m³</span></label>
            <input type="range" min={1000} max={16000} step={100} value={drho} onChange={(e) => setDrho(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>熔體黏滯度 η</span><span>10^{fmt(leta, 1)} Pa·s</span></label>
            <input type="range" min={-2} max={4} step={0.1} value={leta} onChange={(e) => setLeta(+e.target.value)} />
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => setLeta(0)}>透輝石熔體（約 1 Pa·s）</button>
            <button type="button" className="ix-btn" onClick={() => setLeta(3)}>英安質熔體（約 10³ Pa·s）</button>
            <button type="button" className="ix-btn" onClick={() => setLeta(-3)}>像水（10⁻³）</button>
          </div>
          <div className="ix-readout">
            v = 2Δρr²g / 9η = <b>{v >= 1e-3 ? `${fmt(v * 1000, 2)} mm/s` : `${fmt(v * 1e6, 2)} µm/s`}</b>
            <br />掉完 1.5 mm 樣品要 <b>{v > 0 ? (L / v < 1 ? `${fmt((L / v) * 1000, 0)} ms` : `${fmt(L / v, L / v < 100 ? 1 : 0)} s`) : "—"}</b>
          </div>
          <div className="ix-note">
            Stokes 定律（補充推導見正文）。實驗是反過來做：在多面砧壓機裡放鉑或鉬的小球，用同步輻射 X 光每隔幾秒拍一張，量出 v，再算 η = 2Δρr²g/9v。示意的時間間隔 30 s、樣品長 1.5 mm。黏滯度太低，球一下就掉到底，拍不到；太高則幾乎不動：所以要依熔體選球的大小和材料。
          </div>
        </div>
      </div>
    </figure>
  );
}
