"use client";

import { useState } from "react";
import type { MouseEvent, ReactElement } from "react";
import "./notes.css";
import { INK, C, fmt, halo, clamp, lerp, DEG, Marks, axis, poly, Frame, interp, svgPoint } from "./ggKit";

// 113-1 普通地質（葉恩肇老師 L09–L15）的互動圖

/* ═════════════ L09：用 S−P 時間差定震央 ═════════════ */

const STA: { n: string; x: number; y: number }[] = [
  { n: "甲", x: 70, y: 62 },
  { n: "乙", x: 330, y: 92 },
  { n: "丙", x: 160, y: 250 },
];
const VP = 6.0, VS = 3.5;

function Trace({ tP, tS, y, n }: { tP: number; tS: number; y: number; n: string }) {
  const X = (t: number) => 26 + t * 4.4;
  const pts: [number, number][] = [];
  for (let t = 0; t <= 60; t += 0.08) {
    let v = 0;
    if (t > tP) v += 4 * Math.exp(-(t - tP) / 2.5) * Math.sin(2 * Math.PI * 2.2 * (t - tP));
    if (t > tS) v += 10 * Math.exp(-(t - tS) / 5) * Math.sin(2 * Math.PI * 1.1 * (t - tS));
    pts.push([X(t), y - v]);
  }
  return (
    <g>
      <text x={4} y={y + 4} style={{ fontSize: 10, fontWeight: 700 }}>{n}</text>
      <polyline points={poly(pts)} fill="none" stroke={INK} strokeWidth={1} />
      {tP < 60 && <line x1={X(tP)} x2={X(tP)} y1={y - 13} y2={y + 13} stroke={C.blue} strokeWidth={1.4} />}
      {tS < 60 && <line x1={X(tS)} x2={X(tS)} y1={y - 13} y2={y + 13} stroke={C.rose} strokeWidth={1.4} />}
    </g>
  );
}

export function EpicenterDemo() {
  const [ep, setEp] = useState<[number, number]>([205, 150]);
  const [hidden, setHidden] = useState<[number, number] | null>(null);
  const [guess, setGuess] = useState<[number, number] | null>(null);
  const W = 400, H = 300;
  const src = hidden ?? ep;
  const d = STA.map((s) => Math.hypot(s.x - src[0], s.y - src[1])); // 1 px = 1 km
  const dt = d.map((v) => v / VS - v / VP);
  const k = 1 / (1 / VS - 1 / VP);
  const click = (e: MouseEvent<SVGSVGElement>) => {
    const [x, y] = svgPoint(e, W, H);
    if (x < 10 || x > W - 10 || y < 10 || y > H - 10) return;
    if (hidden) setGuess([x, y]);
    else setEp([x, y]);
  };
  const quiz = () => {
    setHidden([60 + Math.random() * 280, 50 + Math.random() * 200]);
    setGuess(null);
  };
  const err = hidden && guess ? Math.hypot(hidden[0] - guess[0], hidden[1] - guess[1]) : NaN;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：三個測站畫三個圓，交點就是震央</b>
        <span>點地圖放地震；或按「出題」自己找</span>
      </figcaption>
      <div className="ix-body">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="三站定震央" onClick={click} style={{ cursor: "crosshair" }}>
            <rect x={6} y={6} width={W - 12} height={H - 12} fill={C.sage} fillOpacity={0.08} stroke={INK} strokeOpacity={0.3} />
            <line x1={W - 110} x2={W - 10} y1={H - 16} y2={H - 16} stroke={INK} strokeWidth={2} />
            <text x={W - 60} y={H - 21} textAnchor="middle" style={{ fontSize: 9 }}>100 km</text>
            {STA.map((s, i) => (
              <g key={s.n}>
                <circle cx={s.x} cy={s.y} r={d[i]} fill="none" stroke={[C.blue, C.orange, C.teal][i]} strokeWidth={1.8} strokeDasharray="6 3" />
                <polygon points={`${s.x},${s.y - 8} ${s.x - 7},${s.y + 5} ${s.x + 7},${s.y + 5}`} fill={[C.blue, C.orange, C.teal][i]} stroke={INK} />
                <text x={s.x + 9} y={s.y - 6} style={{ fontSize: 11, fontWeight: 800, ...halo }}>{s.n}</text>
              </g>
            ))}
            {!hidden && <text x={ep[0]} y={ep[1] + 6} textAnchor="middle" style={{ fontSize: 18, fill: C.rose }}>★</text>}
            {hidden && guess && <circle cx={guess[0]} cy={guess[1]} r={6} fill="none" stroke={C.rose} strokeWidth={2.4} />}
            {hidden && guess && <text x={hidden[0]} y={hidden[1] + 6} textAnchor="middle" style={{ fontSize: 18, fill: C.rose }}>★</text>}
          </svg>
          <svg viewBox="0 0 300 118" className="ix-svg" role="img" aria-label="三站地震紀錄">
            {STA.map((s, i) => (
              <Trace key={s.n} n={s.n} tP={d[i] / VP} tS={d[i] / VS} y={20 + i * 36} />
            ))}
            {[0, 10, 20, 30, 40, 50].map((t) => (
              <text key={t} x={26 + t * 4.4} y={114} textAnchor="middle" style={{ fontSize: 8.5 }}>{t}</text>
            ))}
            <text x={298} y={114} textAnchor="end" style={{ fontSize: 8.5 }}>60 秒</text>
          </svg>
        </div>
        <div className="ix-panel">
          <div className="ix-readout">
            {STA.map((s, i) => (
              <span key={s.n}>{s.n}站：S − P = <b>{fmt(dt[i], 1)} s</b> → 距離 {fmt(dt[i], 1)} × {fmt(k, 1)} = <b>{fmt(d[i], 0)} km</b><br /></span>
            ))}
            {hidden && (guess ? <>你點的位置離真正的震央 <b>{fmt(err, 0)} km</b></> : <>看三個圓的交點，點下去猜震央</>)}
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={quiz}>出題：隨機一個地震</button>
            {hidden && <button type="button" className="ix-btn" onClick={() => { setHidden(null); setGuess(null); }}>回到自由模式</button>}
          </div>
          <div className="ix-note">
            P 波（藍線）比 S 波（紅線）快，兩者一起出發，跑得越遠差得越多：Δt = d/V<sub>S</sub> − d/V<sub>P</sub>，所以 d = Δt / (1/V<sub>S</sub> − 1/V<sub>P</sub>)。這裡用地殼的 V<sub>P</sub> = 6.0、V<sub>S</sub> = 3.5 km/s，換算係數約 8.4 km/s。一個測站只知道「距離」，不知道方向，所以至少要三站。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L09：規模、能量與古登堡–芮克特定律 ═════════════ */

export function MagnitudeDemo() {
  const [m1, setM1] = useState(5);
  const [m2, setM2] = useState(7);
  const [b, setB] = useState(1);
  const aVal = 8.2; // 全球每年（大約）
  const W = 400, H = 280;
  const a = axis(50, W - 12, 24, 246, 2, 9, 6, -2);
  const logN = (m: number) => aVal - b * m; // log N(≥M) = a − bM
  const N = (m: number) => 10 ** logN(m);
  const dM = m2 - m1;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：規模差 1，能量差多少？大地震有多少？</b>
        <span>log N = a − bM（N：一年內規模 ≥ M 的次數；全球大約 a ≈ 8.2）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="古登堡–芮克特定律">
          <Frame a={a} xt={[2, 3, 4, 5, 6, 7, 8, 9]} yt={[6, 4, 2, 0, -2]} xl="規模 M" yl="每年 ≥ M 的次數" yf={(v) => (v >= 0 ? (v <= 3 ? fmt(10 ** v, 0) : `10${["⁰", "¹", "²", "³", "⁴", "⁵", "⁶"][v]}`) : v === -2 ? "0.01" : "0.1")} />
          <line x1={a.X(2)} y1={a.Y(clamp(logN(2), -2, 6))} x2={a.X(9)} y2={a.Y(clamp(logN(9), -2, 6))} stroke={C.orange} strokeWidth={2.8} />
          {[m1, m2].map((m, i) => (
            <g key={i}>
              <line x1={a.X(m)} x2={a.X(m)} y1={a.Y(-2)} y2={a.Y(clamp(logN(m), -2, 6))} stroke={i ? C.rose : C.blue} strokeDasharray="4 3" />
              <circle cx={a.X(m)} cy={a.Y(clamp(logN(m), -2, 6))} r={5} fill={i ? C.rose : C.blue} stroke={INK} />
              <text x={a.X(m) + 7} y={a.Y(clamp(logN(m), -2, 6)) - 6} style={{ fontSize: 10, fontWeight: 700, ...halo }}>M{fmt(m, 1)}：每年 {N(m) >= 10 ? fmt(N(m), 0) : fmt(N(m), 2)} 次</text>
            </g>
          ))}
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>地震一 M₁</span><span>{fmt(m1, 1)}</span></label>
            <input type="range" min={2} max={9} step={0.1} value={m1} onChange={(e) => setM1(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>地震二 M₂</span><span>{fmt(m2, 1)}</span></label>
            <input type="range" min={2} max={9} step={0.1} value={m2} onChange={(e) => setM2(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>b 值</span><span>{fmt(b, 2)}</span></label>
            <input type="range" min={0.6} max={1.4} step={0.05} value={b} onChange={(e) => setB(+e.target.value)} />
          </div>
          <div className="ix-readout">
            規模差 ΔM = {fmt(dM, 1)}
            <br />地震儀上的振幅差 10<sup>ΔM</sup> = <b>{fmt(10 ** dM, dM < 1 ? 2 : 0)} 倍</b>
            <br />釋放的能量差 10<sup>1.5ΔM</sup> = <b>{fmt(10 ** (1.5 * dM), dM < 1 ? 2 : 0)} 倍</b>
            <br />次數差 10<sup>b·ΔM</sup> = {fmt(10 ** (b * dM), dM < 1 ? 2 : 0)} 倍
          </div>
          <div className="ix-note">
            規模是對數：每大 1 級，振幅 10 倍、能量約 31.6 倍（投影片說「約 30 倍」）；大 2 級就是 1000 倍。b 值通常接近 1：每大 1 級，次數少 10 倍。所以一個 M7 放出的能量約等於 1000 個 M5，但一年只有十幾次。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L10：Davis 地理循環 ═════════════ */

const VAL = [0.2, 0.5, 0.8];
const dv = (x: number) => Math.min(...VAL.map((v) => Math.abs(x - v)));
const KEY = [
  (x: number) => Math.min(1, 0.14 + 9 * dv(x)),
  (x: number) => 0.1 + 0.55 * (1 - Math.cos((Math.PI * Math.min(dv(x), 0.15)) / 0.15)) / 2,
  (x: number) => 0.03 + 0.07 * (1 - Math.cos((Math.PI * Math.min(dv(x), 0.15)) / 0.15)) / 2 + 0.22 * Math.exp(-(((x - 0.35) / 0.04) ** 2)),
  (x: number) => Math.min(0.38 + 0.07 * (1 - Math.cos((Math.PI * Math.min(dv(x), 0.15)) / 0.15)) / 2 + 0.22 * Math.exp(-(((x - 0.35) / 0.04) ** 2)), 0.05 + 6 * dv(x)),
];
const STAGES = [
  { n: "幼年期", d: "地殼剛抬升，河流用力往下切，切出 V 形窄谷；瀑布、急流多。河谷之間還留著平坦的原始地面，高差正在變大。" },
  { n: "壯年期", d: "原始地面被切光，只剩一條條稜線，高差最大；谷變寬，河流開始側蝕，出現曲流和窄的氾濫平原。" },
  { n: "老年期", d: "整片地表被削低到接近基準面，叫准平原（peneplain）；只剩抗侵蝕的岩石留成殘丘；寬廣的氾濫平原、曲流、牛軛湖。" },
  { n: "回春", d: "地殼再抬升（或基準面下降），河流重新下切：在老的寬谷底切出新的 V 形谷，兩側留下河階，曲流被嵌進岩層（嵌入曲流）。" },
];

export function DavisCycleDemo() {
  const [st, setSt] = useState(0);
  const W = 400, H = 250;
  const X = (x: number) => 20 + x * 360;
  const Y = (h: number) => 214 - h * 168;
  const k = Math.min(2, Math.floor(st));
  const t = st - k;
  const xs = Array.from({ length: 181 }, (_, i) => i / 180);
  const hs = xs.map((x) => lerp(KEY[k](x), KEY[k + 1](x), t));
  const relief = Math.max(...hs) - Math.min(...hs);
  const idx = Math.min(3, Math.round(st));
  const prof = poly([[X(0), Y(-0.2)], ...xs.map((x, i) => [X(x), Y(hs[i])] as [number, number]), [X(1), Y(-0.2)]]);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：Davis 地理循環（剖面）</b>
        <span>抬升 → 侵蝕 → 准平原 → 再抬升</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="Davis 地理循環剖面">
          <polygon points={prof} fill={C.brown} fillOpacity={0.35} stroke={INK} strokeWidth={1.4} />
          {VAL.map((v) => {
            const i = Math.round(v * 180);
            return <ellipse key={v} cx={X(v)} cy={Y(hs[i]) - 1} rx={st > 1.3 ? 14 : 4} ry={2.5} fill={C.blue} />;
          })}
          <line x1={10} x2={W - 10} y1={Y(0)} y2={Y(0)} stroke={C.blue} strokeDasharray="5 4" />
          <text x={W - 12} y={Y(0) + 12} textAnchor="end" style={{ fontSize: 9.5, fill: C.blue, ...halo }}>基準面（海平面）</text>
          {st >= 2.4 && <text x={X(0.35)} y={Y(hs[Math.round(0.35 * 180)]) - 6} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>殘丘</text>}
          {st >= 2.6 && <text x={X(0.5) + 26} y={Y(0.4)} style={{ fontSize: 9.5, ...halo }}>← 河階</text>}
          {st < 0.4 && <text x={X(0.35)} y={Y(1) - 6} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>原始地面</text>}
          <text x={14} y={20} style={{ fontSize: 13, fontWeight: 800 }}>{STAGES[idx].n}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>時間</span><span>{STAGES[idx].n}</span></label>
            <input type="range" min={0} max={3} step={0.01} value={st} onChange={(e) => setSt(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {STAGES.map((s, i) => (
              <button key={s.n} type="button" className="ix-btn" aria-pressed={idx === i} onClick={() => setSt(i)}>{s.n}</button>
            ))}
          </div>
          <div className="ix-readout">
            相對高差：<b>{fmt(relief * 100, 0)}</b>（幼年期抬升高度 = 100）
            <br />{STAGES[idx].d}
          </div>
          <div className="ix-note">
            Davis（1899）假設抬升很快、之後只有侵蝕，地形依序老化。Penck 認為抬升和侵蝕同時進行、互相競爭，坡形由兩者的速率決定；Hack 認為長時間下地形會達到動態平衡（抬升 ≈ 侵蝕），樣子不再改變。台灣抬升快、侵蝕也快，比較接近 Hack 的動態平衡。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L11：邊坡安全係數（無限邊坡） ═════════════ */

export function SlopeStabilityDemo() {
  const [beta, setBeta] = useState(30);
  const [phi, setPhi] = useState(35);
  const [c, setC] = useState(5);
  const [z, setZ] = useState(3);
  const [m, setM] = useState(0);
  const [kh, setKh] = useState(0);
  const g = 19, gw = 9.81;
  const b = beta * DEG;
  const W0 = g * z; // 每單位面積上方土柱重（kPa）
  const sn = W0 * Math.cos(b) ** 2 - kh * W0 * Math.sin(b) * Math.cos(b);
  const tau = W0 * Math.sin(b) * Math.cos(b) + kh * W0 * Math.cos(b) ** 2;
  const u = gw * m * z * Math.cos(b) ** 2;
  const strength = c + Math.max(0, sn - u) * Math.tan(phi * DEG);
  const FS = tau > 0 ? strength / tau : Infinity;
  const W = 400, H = 260;
  // 坡面：從 (40, 220) 往右上
  const L = 300;
  const p0: [number, number] = [50, 228];
  const p1: [number, number] = [p0[0] + L * Math.cos(b), p0[1] - L * Math.sin(b)];
  const nrm: [number, number] = [Math.sin(b), Math.cos(b)]; // 往坡內（右下）
  const zp = 10 + z * 6;
  const q = (s: number, dpt: number): [number, number] => [p0[0] + s * Math.cos(b) + dpt * nrm[0], p0[1] - s * Math.sin(b) + dpt * nrm[1]];
  const mid = q(L * 0.55, zp / 2);
  const presets: [string, () => void][] = [
    ["乾砂堆（c = 0）", () => { setC(0); setM(0); setKh(0); setPhi(34); setBeta(34); setZ(3); }],
    ["颱風豪雨：地下水到地表", () => { setM(1); setKh(0); }],
    ["地震（0.25 g）", () => { setKh(0.25); }],
    ["坡腳被挖陡", () => { setBeta(45); }],
    ["重設", () => { setBeta(30); setPhi(35); setC(5); setZ(3); setM(0); setKh(0); }],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：邊坡什麼時候會滑？</b>
        <span>安全係數 FS = 剪力強度 ÷ 剪應力；FS &lt; 1 就會破壞</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="無限邊坡受力">
          <Marks p="sl" />
          <polygon points={poly([p0, p1, [p1[0], 250], [p0[0], 250]])} fill={C.brown} fillOpacity={0.15} stroke={INK} />
          <polygon points={poly([q(0, 0), q(L, 0), q(L, zp), q(0, zp)])} fill={C.gold} fillOpacity={0.35} stroke={INK} strokeDasharray="4 3" />
          {m > 0 && <polyline points={poly([q(0, zp * (1 - m)), q(L, zp * (1 - m))])} fill="none" stroke={C.blue} strokeWidth={2} />}
          {m > 0 && <polygon points={poly([q(0, zp * (1 - m)), q(L, zp * (1 - m)), q(L, zp), q(0, zp)])} fill={C.blue} fillOpacity={0.25} />}
          <text x={q(L * 0.9, -8)[0]} y={q(L * 0.9, -8)[1]} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>可能滑動的土層（厚 {z} m）</text>
          <line x1={mid[0]} y1={mid[1]} x2={mid[0]} y2={mid[1] + 46} stroke={INK} strokeWidth={2} markerEnd="url(#sl-k)" />
          <text x={mid[0] + 4} y={mid[1] + 52} style={{ fontSize: 10, ...halo }}>W</text>
          <line x1={mid[0]} y1={mid[1]} x2={mid[0] - 40 * Math.cos(b) * Math.min(2, tau / 30 + 0.3)} y2={mid[1] + 40 * Math.sin(b) * Math.min(2, tau / 30 + 0.3)} stroke={C.rose} strokeWidth={2.4} markerEnd="url(#sl-r)" />
          <text x={mid[0] - 40 * Math.cos(b) - 8} y={mid[1] + 40 * Math.sin(b) + 14} style={{ fontSize: 10, fill: C.rose, fontWeight: 700, ...halo }}>剪應力 τ</text>
          <line x1={mid[0]} y1={mid[1]} x2={mid[0] + 34 * nrm[0]} y2={mid[1] + 34 * nrm[1]} stroke={C.teal} strokeWidth={2.4} markerEnd="url(#sl-t)" />
          <text x={mid[0] + 36 * nrm[0] + 4} y={mid[1] + 36 * nrm[1] + 8} style={{ fontSize: 10, fill: C.teal, fontWeight: 700, ...halo }}>正應力 σₙ</text>
          {kh > 0 && <line x1={mid[0]} y1={mid[1]} x2={mid[0] - 50 * kh * 4} y2={mid[1]} stroke={C.orange} strokeWidth={2.4} markerEnd="url(#sl-o)" />}
          <path d={`M${p0[0] + 40},${p0[1]} A40,40 0 0 0 ${p0[0] + 40 * Math.cos(b)},${p0[1] - 40 * Math.sin(b)}`} fill="none" stroke={INK} />
          <text x={p0[0] + 46} y={p0[1] - 6} style={{ fontSize: 10 }}>β = {beta}°</text>
          <rect x={W - 112} y={12} width={100} height={40} rx={6} fill={FS < 1 ? C.rose : FS < 1.3 ? C.gold : C.sage} fillOpacity={0.35} stroke={INK} />
          <text x={W - 62} y={30} textAnchor="middle" style={{ fontSize: 11 }}>FS =</text>
          <text x={W - 62} y={47} textAnchor="middle" style={{ fontSize: 15, fontWeight: 800 }}>{Number.isFinite(FS) ? fmt(FS, 2) : "∞"}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>坡度 β</span><span>{beta}°</span></label><input type="range" min={5} max={60} step={1} value={beta} onChange={(e) => setBeta(+e.target.value)} /></div>
          <div className="ix-row"><label><span>內摩擦角 φ</span><span>{phi}°</span></label><input type="range" min={20} max={45} step={1} value={phi} onChange={(e) => setPhi(+e.target.value)} /></div>
          <div className="ix-row"><label><span>凝聚力 c</span><span>{c} kPa</span></label><input type="range" min={0} max={30} step={1} value={c} onChange={(e) => setC(+e.target.value)} /></div>
          <div className="ix-row"><label><span>土層厚 z</span><span>{z} m</span></label><input type="range" min={1} max={10} step={0.5} value={z} onChange={(e) => setZ(+e.target.value)} /></div>
          <div className="ix-row"><label><span>地下水位（0 乾、1 到地表）</span><span>{fmt(m, 2)}</span></label><input type="range" min={0} max={1} step={0.05} value={m} onChange={(e) => setM(+e.target.value)} /></div>
          <div className="ix-row"><label><span>地震水平加速度</span><span>{fmt(kh, 2)} g</span></label><input type="range" min={0} max={0.4} step={0.01} value={kh} onChange={(e) => setKh(+e.target.value)} /></div>
          <div className="ix-readout">
            剪應力 τ = {fmt(tau, 1)} kPa；正應力 σₙ = {fmt(sn, 1)} kPa；孔隙水壓 u = {fmt(u, 1)} kPa
            <br />剪力強度 = c + (σₙ − u)·tanφ = {fmt(strength, 1)} kPa
            <br /><b>{FS < 1 ? "FS < 1：會滑動" : FS < 1.3 ? "勉強穩定（工程上通常要 FS ≥ 1.3～1.5）" : "穩定"}</b>
          </div>
          <div className="ix-btns">
            {presets.map(([n, f]) => (
              <button key={n} type="button" className="ix-btn" onClick={f}>{n}</button>
            ))}
          </div>
          <div className="ix-note">
            乾的、沒有凝聚力的砂：FS = tanφ / tanβ，坡度等於 φ 時剛好 FS = 1，這就是休止角。水的作用是孔隙水壓 u 把顆粒「撐開」，抵消正應力、摩擦力變小；地震則是多加一個往外推的力，剪應力變大、正應力變小。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L11（河流）：Hjulström 圖 ═════════════ */

const HJ_E: [number, number][] = [[-3, Math.log10(150)], [-2, Math.log10(60)], [-1.22, Math.log10(28)], [-0.52, Math.log10(20)], [0, Math.log10(25)], [1, Math.log10(90)], [2, Math.log10(300)], [3, Math.log10(900)]];
const HJ_D: [number, number][] = [[-3, -1.6], [-2.3, -1], [-1.3, 0], [-0.3, Math.log10(8)], [0.7, Math.log10(50)], [2, Math.log10(250)], [3, Math.log10(700)]];

export function HjulstromDemo() {
  const [ld, setLd] = useState(-0.5);
  const [lv, setLv] = useState(1.5);
  const W = 400, H = 290;
  const a = axis(52, W - 12, 20, 250, -3, 3, 3, -1);
  const xs = Array.from({ length: 121 }, (_, i) => -3 + i * 0.05);
  const eV = interp(HJ_E, ld);
  const dV = interp(HJ_D, ld);
  const proc = lv >= eV ? "侵蝕（並被帶走）" : lv >= dV ? "搬運（已經在動的會繼續動，靜止的不會被掀起）" : "沉積";
  const upper = xs.map((x) => [a.X(x), a.Y(interp(HJ_E, x))] as [number, number]);
  const lower = xs.map((x) => [a.X(x), a.Y(Math.max(-1, interp(HJ_D, x)))] as [number, number]);
  const sizeName = ld < Math.log10(0.004) ? "黏土" : ld < Math.log10(0.0625) ? "粉砂" : ld < Math.log10(2) ? "砂" : "礫";
  const click = (e: MouseEvent<SVGSVGElement>) => {
    const [x, y] = svgPoint(e, W, H);
    if (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1) return;
    setLd(-3 + ((x - a.x0) / (a.x1 - a.x0)) * 6);
    setLv(3 - ((y - a.y0) / (a.y1 - a.y0)) * 4);
  };
  const lab = (v: number) => (v >= 0 ? fmt(10 ** v, 0) : fmt(10 ** v, -v));
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：Hjulström 圖：多快的水能搬動多大的顆粒</b>
        <span>點圖上任一點，或拖滑桿</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="Hjulström 圖" onClick={click} style={{ cursor: "crosshair" }}>
          <polygon points={poly([...upper, [a.X(3), a.Y(3)], [a.X(-3), a.Y(3)]])} fill={C.rose} fillOpacity={0.14} />
          <polygon points={poly([...upper, ...lower.slice().reverse()])} fill={C.gold} fillOpacity={0.16} />
          <polygon points={poly([...lower, [a.X(3), a.Y(-1)], [a.X(-3), a.Y(-1)]])} fill={C.teal} fillOpacity={0.14} />
          <Frame a={a} xt={[-3, -2, -1, 0, 1, 2, 3]} yt={[3, 2, 1, 0, -1]} xl="粒徑（mm）" yl="平均流速（cm/s）" xf={lab} yf={lab} />
          <polyline points={poly(upper)} fill="none" stroke={C.rose} strokeWidth={2.4} />
          <polyline points={poly(lower)} fill="none" stroke={C.teal} strokeWidth={2.4} />
          <text x={a.X(-2.6)} y={a.Y(2.6)} style={{ fontSize: 12, fontWeight: 800, ...halo }}>侵蝕</text>
          <text x={a.X(-2.4)} y={a.Y(0.7)} style={{ fontSize: 12, fontWeight: 800, ...halo }}>搬運</text>
          <text x={a.X(1.5)} y={a.Y(0.2)} style={{ fontSize: 12, fontWeight: 800, ...halo }}>沉積</text>
          {[[-2.4, "黏土"], [-1.6, "粉砂"], [-0.4, "砂"], [1.5, "礫"]].map(([x, n]) => (
            <text key={n as string} x={a.X(x as number)} y={a.Y(-1) - 6} textAnchor="middle" style={{ fontSize: 9.5, opacity: 0.8 }}>{n}</text>
          ))}
          <circle cx={a.X(ld)} cy={a.Y(lv)} r={6} fill={C.orange} stroke={INK} strokeWidth={1.4} />
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>粒徑</span><span>{10 ** ld >= 1 ? fmt(10 ** ld, 1) : fmt(10 ** ld, 3)} mm（{sizeName}）</span></label>
            <input type="range" min={-3} max={3} step={0.02} value={ld} onChange={(e) => setLd(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>流速</span><span>{fmt(10 ** lv, lv < 0 ? 2 : 0)} cm/s</span></label>
            <input type="range" min={-1} max={3} step={0.02} value={lv} onChange={(e) => setLv(+e.target.value)} />
          </div>
          <div className="ix-readout">
            這顆粒會：<b>{proc}</b>
            <br />掀起它需要 ≥ {fmt(10 ** eV, 0)} cm/s；流速降到 {10 ** dV >= 1 ? fmt(10 ** dV, 1) : fmt(10 ** dV, 2)} cm/s 以下才會沉下來
          </div>
          <div className="ix-note">
            重點是侵蝕線的「U 形」：最容易被掀起的是 0.1–1 mm 的砂（約 20 cm/s）。比砂粗的越重越難搬；比砂細的黏土反而更難掀起，因為顆粒間有凝聚力、而且藏在底部的慢速層裡。可是黏土一旦被帶起來，要流速幾乎是零才會沉，所以河水總是混濁的。曲線是 Hjulström（1935）的簡化示意。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L12：達西定律與沉降錐 ═════════════ */

const AQ: { n: string; K: number; n0: number }[] = [
  { n: "礫石", K: 1e-2, n0: 0.28 },
  { n: "砂", K: 1e-4, n0: 0.35 },
  { n: "砂岩", K: 1e-6, n0: 0.15 },
  { n: "粉砂", K: 1e-7, n0: 0.42 },
  { n: "黏土", K: 1e-10, n0: 0.5 },
  { n: "裂隙花崗岩", K: 1e-7, n0: 0.02 },
];

export function DarcyDemo() {
  const [mi, setMi] = useState(1);
  const [hA, setHA] = useState(440);
  const [hB, setHB] = useState(415);
  const [L, setL] = useState(1000);
  const [qp, setQp] = useState(0);
  const mat = AQ[mi];
  const i = Math.max(0, (hA - hB) / L);
  const q = mat.K * i; // m/s
  const Area = 0.25;
  const Q = q * Area * 86400 * 1000; // L/day
  const v = q / mat.n0; // m/s
  const yrs = v > 0 ? L / v / 3.156e7 : Infinity;
  const b = 30, R = 500, rw = 0.15;
  const Tm = mat.K * b;
  const s = (r: number) => (qp > 0 ? ((qp / 1000) / (2 * Math.PI * Tm)) * Math.log(R / Math.max(r, rw)) : 0);
  const sw = s(rw);
  const W = 400, H = 260;
  const X = (x: number) => 40 + (x / L) * 300; // x: 0..L (m)
  const Y = (e: number) => 230 - (e - 360) * 1.9;
  const bottom = hB - b;
  const xs = Array.from({ length: 121 }, (_, k) => (k / 120) * L);
  const wt = xs.map((x) => {
    const h0 = hA + ((hB - hA) * x) / L;
    const r = Math.abs(x - L);
    return Math.max(bottom, h0 - (r < R ? s(r) : 0));
  });
  const dry = sw > b;
  const ground = (x: number) => hA + 22 - (x / L) * 18 + 4 * Math.sin(x / 140);
  const fmtT = (y: number) => (y > 1e6 ? `${fmt(y / 1e6, 1)} 百萬年` : y > 1e3 ? `${fmt(y / 1e3, 1)} 千年` : y >= 1 ? `${fmt(y, 1)} 年` : `${fmt(y * 365, 1)} 天`);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：達西定律 Q = K·A·(h₁ − h₂)/L</b>
        <span>換含水層的材料、改兩口井的水位；開抽水看沉降錐</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="達西定律剖面">
          <Marks p="dc" />
          <polygon points={poly([[X(0), Y(ground(0))], ...xs.map((x) => [X(x), Y(ground(x))] as [number, number]), [X(L), Y(bottom - 6)], [X(0), Y(bottom - 6)]])} fill={C.gold} fillOpacity={0.22} stroke={INK} strokeWidth={1} />
          <polygon points={poly([...xs.map((x, k) => [X(x), Y(wt[k])] as [number, number]), [X(L), Y(bottom)], [X(0), Y(bottom)]])} fill={C.blue} fillOpacity={0.3} />
          <polyline points={poly(xs.map((x, k) => [X(x), Y(wt[k])]))} fill="none" stroke={C.blue} strokeWidth={2} />
          <rect x={X(0) - 4} y={Y(bottom - 6)} width={300 + 8} height={10} fill={INK} fillOpacity={0.35} />
          <text x={X(L * 0.5)} y={Y(bottom - 6) + 22} textAnchor="middle" style={{ fontSize: 9.5 }}>不透水層</text>
          {[[0, hA, "A"], [L, hB, "B"]].map(([x, h, n]) => (
            <g key={n as string}>
              <rect x={X(x as number) - 4} y={Y(ground(x as number))} width={8} height={Y(bottom) - Y(ground(x as number))} fill="hsl(var(--card))" stroke={INK} />
              <rect x={X(x as number) - 3} y={Y(n === "B" ? Math.max(bottom, (h as number) - sw) : (h as number))} width={6} height={Y(bottom) - Y(n === "B" ? Math.max(bottom, (h as number) - sw) : (h as number))} fill={C.blue} fillOpacity={0.6} />
              <text x={X(x as number)} y={Y(ground(x as number)) - 6} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, ...halo }}>井 {n}</text>
              <text x={X(x as number) + (n === "A" ? 8 : -8)} y={Y(h as number) - 4} textAnchor={n === "A" ? "start" : "end"} style={{ fontSize: 9.5, ...halo }}>{h} m</text>
            </g>
          ))}
          <line x1={X(L * 0.3)} y1={Y(hA + (hB - hA) * 0.3) + 16} x2={X(L * 0.62)} y2={Y(hA + (hB - hA) * 0.62) + 16} stroke={C.blue} strokeWidth={2} markerEnd="url(#dc-b)" />
          <text x={X(L * 0.46)} y={Y(hA + (hB - hA) * 0.46) + 32} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>地下水往水位低的地方流</text>
          <text x={X(L * 0.5)} y={16} textAnchor="middle" style={{ fontSize: 10 }}>水平距離 L = {fmt(L, 0)} m（垂直放大）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            {AQ.map((m, k) => (
              <button key={m.n} type="button" className="ix-btn" aria-pressed={mi === k} onClick={() => setMi(k)}>{m.n}</button>
            ))}
          </div>
          <div className="ix-row"><label><span>井 A 水位 h₁</span><span>{hA} m</span></label><input type="range" min={415} max={460} step={1} value={hA} onChange={(e) => setHA(+e.target.value)} /></div>
          <div className="ix-row"><label><span>井 B 水位 h₂</span><span>{hB} m</span></label><input type="range" min={395} max={440} step={1} value={hB} onChange={(e) => setHB(+e.target.value)} /></div>
          <div className="ix-row"><label><span>兩井距離 L</span><span>{fmt(L, 0)} m</span></label><input type="range" min={200} max={5000} step={50} value={L} onChange={(e) => setL(+e.target.value)} /></div>
          <div className="ix-row"><label><span>井 B 抽水量</span><span>{qp} L/s</span></label><input type="range" min={0} max={20} step={0.5} value={qp} onChange={(e) => setQp(+e.target.value)} /></div>
          <div className="ix-readout">
            {mat.n}：K = {mat.K.toExponential(0)} m/s，孔隙率 n = {fmt(mat.n0 * 100, 0)}%
            <br />水力梯度 i = (h₁ − h₂)/L = {fmt(i, 4)}
            <br />流量 Q = K·A·i = <b>{Q >= 0.1 ? fmt(Q, 1) : Q.toExponential(1)} L/天</b>（A = 0.25 m²）
            <br />地下水實際流速 v = K·i/n ≈ {fmt(v * 86400, v * 86400 < 0.01 ? 5 : 3)} m/天，走完 L 要 <b>{fmtT(yrs)}</b>
            {qp > 0 && <><br />抽水井的洩降 ≈ <b>{dry ? "超過含水層厚度：井被抽乾" : `${fmt(sw, 1)} m`}</b></>}
          </div>
          <div className="ix-note">
            比較「黏土」和「砂」：黏土的孔隙率最高（能裝最多水），可是孔隙太小、K 小一百萬倍，水幾乎流不動，所以是不透水層、不是含水層。抽水時井附近的水位被拉低成漏斗狀（沉降錐），坡度變陡，依達西定律流向井的水才會變多；K 越小，同樣的抽水量要拉出越深的錐。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L13：沙丘的種類 ═════════════ */

const WINDS = ["單一風向", "雙向", "多變（四面八方）"] as const;

export function DuneTypeDemo() {
  const [sand, setSand] = useState(0.25);
  const [wind, setWind] = useState<(typeof WINDS)[number]>("單一風向");
  const [veg, setVeg] = useState(false);
  const type = veg ? "拋物線丘" : wind === "多變（四面八方）" ? "星丘" : wind === "雙向" ? "縱丘（劍丘）" : sand < 0.45 ? "新月丘" : sand < 0.65 ? "新月丘連成的沙脊" : "橫丘";
  const W = 400, H = 300;
  const arrow = (x: number, y: number, ang: number, key: string) => (
    <line key={key} x1={x} y1={y} x2={x + 34 * Math.cos(ang * DEG)} y2={y + 34 * Math.sin(ang * DEG)} stroke={C.blue} strokeWidth={2.4} markerEnd="url(#dn-b)" />
  );
  const fill = { fill: C.gold, fillOpacity: 0.55, stroke: INK, strokeWidth: 1.1 };
  const barchan = (x: number, y: number, s: number, k: string) => (
    <g key={k}>
      <path d={`M${x},${y - 22 * s} C${x + 28 * s},${y - 22 * s} ${x + 34 * s},${y - 10 * s} ${x + 44 * s},${y - 26 * s} C${x + 30 * s},${y - 4 * s} ${x + 30 * s},${y + 4 * s} ${x + 44 * s},${y + 26 * s} C${x + 34 * s},${y + 10 * s} ${x + 28 * s},${y + 22 * s} ${x},${y + 22 * s} C${x - 16 * s},${y + 12 * s} ${x - 16 * s},${y - 12 * s} ${x},${y - 22 * s} Z`} {...fill} />
      <path d={`M${x + 18 * s},${y - 14 * s} C${x + 26 * s},${y - 4 * s} ${x + 26 * s},${y + 4 * s} ${x + 18 * s},${y + 14 * s}`} fill="none" stroke={INK} strokeWidth={1.4} />
    </g>
  );
  let shapes: ReactElement[] = [];
  let arrows: ReactElement[] = [];
  if (type === "新月丘") {
    shapes = [[90, 80, 1], [230, 70, 0.8], [160, 160, 1.1], [300, 170, 0.9], [110, 230, 0.7]].map(([x, y, s], i) => barchan(x, y, s, `b${i}`));
    arrows = [arrow(20, 40, 0, "a1"), arrow(20, 140, 0, "a2")];
  } else if (type === "新月丘連成的沙脊") {
    shapes = [70, 150, 230, 310].map((x, i) => (
      <path key={i} d={`M${x},20 C${x + 30},55 ${x - 5},80 ${x + 25},115 C${x - 5},150 ${x + 30},175 ${x},210 C${x + 30},235 ${x},255 ${x + 20},275`} fill="none" stroke={C.gold} strokeWidth={14} strokeOpacity={0.7} strokeLinecap="round" />
    ));
    arrows = [arrow(10, 40, 0, "a1"), arrow(10, 150, 0, "a2")];
  } else if (type === "橫丘") {
    shapes = [80, 150, 220, 290, 360].map((x, i) => (
      <path key={i} d={`M${x},15 C${x + 10},70 ${x - 10},120 ${x + 6},160 C${x + 16},210 ${x - 6},250 ${x + 4},285`} fill="none" stroke={C.gold} strokeWidth={22} strokeOpacity={0.6} strokeLinecap="round" />
    ));
    arrows = [arrow(10, 60, 0, "a1"), arrow(10, 200, 0, "a2")];
  } else if (type === "縱丘（劍丘）") {
    shapes = [50, 115, 180, 245].map((y, i) => (
      <path key={i} d={`M30,${y} C110,${y - 10} 190,${y + 12} 280,${y - 4} S360,${y + 6} 385,${y}`} fill="none" stroke={C.gold} strokeWidth={14} strokeOpacity={0.7} strokeLinecap="round" />
    ));
    arrows = [arrow(20, 270, -30, "a1"), arrow(20, 20, 30, "a2")];
  } else if (type === "星丘") {
    shapes = [[130, 110, 1], [290, 190, 0.8]].map(([x, y, s], i) => (
      <g key={i}>
        {[0, 72, 144, 216, 288].map((r) => (
          <path key={r} d={`M${x},${y} q${30 * s},${-8 * s} ${60 * s},${4 * s}`} transform={`rotate(${r + i * 20} ${x} ${y})`} fill="none" stroke={C.gold} strokeWidth={13 * s} strokeOpacity={0.75} strokeLinecap="round" />
        ))}
        <circle cx={x} cy={y} r={8 * s} fill={C.gold} stroke={INK} />
      </g>
    ));
    arrows = [arrow(20, 30, 25, "a1"), arrow(380, 40, 160, "a2"), arrow(30, 280, -40, "a3"), arrow(380, 270, -150, "a4")];
  } else {
    shapes = [[150, 100], [280, 200]].map(([x, y], i) => (
      <g key={i}>
        <path d={`M${x - 70},${y - 34} C${x - 10},${y - 40} ${x + 40},${y - 40} ${x + 44},${y} C${x + 40},${y + 40} ${x - 10},${y + 40} ${x - 70},${y + 34}`} fill="none" stroke={C.gold} strokeWidth={14} strokeOpacity={0.75} strokeLinecap="round" />
        {Array.from({ length: 9 }, (_, k) => (
          <circle key={k} cx={x - 64 + (k % 3) * 14} cy={y - 40 + Math.floor(k / 3) * 34} r={4} fill={C.sage} />
        ))}
      </g>
    ));
    arrows = [arrow(10, 30, 0, "a1"), arrow(10, 270, 0, "a2")];
  }
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：沙量 × 風向 × 植物 → 沙丘的形狀</b>
        <span>俯視圖；藍色箭頭是風</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="沙丘俯視圖">
          <Marks p="dn" />
          <rect x={4} y={4} width={W - 8} height={H - 8} fill={C.gold} fillOpacity={0.07} stroke={INK} strokeOpacity={0.3} />
          {shapes}
          {arrows}
          <text x={W - 12} y={H - 12} textAnchor="end" style={{ fontSize: 14, fontWeight: 800, ...halo }}>{type}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>沙的供應量</span><span>{sand < 0.45 ? "少（地面露出硬底）" : sand < 0.65 ? "中" : "多（整片沙海）"}</span></label>
            <input type="range" min={0} max={1} step={0.01} value={sand} onChange={(e) => setSand(+e.target.value)} />
          </div>
          <div className="ix-btns">
            {WINDS.map((w) => (
              <button key={w} type="button" className="ix-btn" aria-pressed={wind === w} onClick={() => setWind(w)}>{w}</button>
            ))}
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={veg} onClick={() => setVeg(!veg)}>{veg ? "有植物固定 ✓" : "沒有植物"}</button>
          </div>
          <div className="ix-readout">
            <b>{type}</b>：
            {type === "新月丘" && "沙少、風向固定；兩個角指向下風處，每年可以移動約 25 m。"}
            {type === "新月丘連成的沙脊" && "沙變多，一個個新月丘的角連起來，變成彎彎曲曲的沙脊。"}
            {type === "橫丘" && "沙很多、風向固定；長長的沙脊和風向垂直，像海浪。"}
            {type === "縱丘（劍丘）" && "兩個方向的風輪流吹；沙脊順著平均風向延伸，滑落面跟著風向換邊。"}
            {type === "星丘" && "風從四面八方吹，沙往中間堆，幾條臂從中心伸出去，高可達 300 m，幾乎不移動。"}
            {type === "拋物線丘" && "植物把兩側固定住，中間被吹走：U 形的開口朝向上風處，兩條臂留在後面（和新月丘相反）。常見於海岸。"}
          </div>
          <div className="ix-note">
            所有沙丘的剖面都不對稱：迎風面緩（約 10–15°），沙被吹過頂端後在背風面崩下來，形成滑落面，坡度就是乾沙的休止角約 33–34°。所以看滑落面朝哪邊，就知道風往哪邊吹。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L14：波浪靠岸（變淺、變陡、破浪） ═════════════ */

const G = 9.81;
const waveL = (T: number, h: number) => {
  const L0 = (G * T * T) / (2 * Math.PI);
  return L0 * Math.tanh(((2 * Math.PI) / L0 * h) ** 0.75) ** (2 / 3);
};

export function WaveShoalingDemo() {
  const [T, setT] = useState(10);
  const [H0, setH0] = useState(2);
  const L0 = (G * T * T) / (2 * Math.PI);
  const c0 = L0 / T;
  const Xm = 1500, h0 = 120;
  const depth = (x: number) => h0 * (1 - x / Xm);
  const N = 600;
  const xs = Array.from({ length: N + 1 }, (_, i) => (i / N) * Xm * 0.995);
  let ph = 0, broke = -1, Hb = 0, hb = 0;
  const rows = xs.map((x, i) => {
    const h = depth(x);
    const L = waveL(T, h);
    const k = (2 * Math.PI) / L;
    const c = L / T;
    const n = 0.5 * (1 + (2 * k * h) / Math.sinh(Math.min(2 * k * h, 50)));
    const Ks = Math.sqrt((0.5 * c0) / (n * c));
    let Hh = H0 * Ks;
    if (broke < 0 && Hh >= 0.78 * h) { broke = i; Hb = Hh; hb = h; }
    if (broke >= 0) Hh = 0.78 * h;
    if (i > 0) ph += (k * Xm * 0.995) / N;
    return { x, h, L, k, Hh, ph };
  });
  const W = 400, H = 270;
  const X = (x: number) => 14 + (x / Xm) * 372;
  const Ys = (eta: number) => 70 - eta * 7;
  const Yd = (z: number) => 70 + z * 1.55;
  const surf = rows.map((r) => [X(r.x), Ys((r.Hh / 2) * Math.cos(r.ph))] as [number, number]);
  const orbitsX = [100, 600, 1000, 1250];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：波浪靠岸時發生什麼事</b>
        <span>水深小於波浪基準面（L/2）就「碰到底」：變慢、變短、變高，最後破浪</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="波浪變淺與破浪">
          <polygon points={poly([[X(0), Yd(h0)], [X(Xm), Yd(0)], [X(Xm), H], [X(0), H]])} fill={C.gold} fillOpacity={0.3} stroke={INK} />
          <polygon points={poly([...surf, [X(Xm), Yd(0)], [X(0), Yd(h0)]])} fill={C.blue} fillOpacity={0.12} />
          <polyline points={poly(surf)} fill="none" stroke={C.blue} strokeWidth={1.8} />
          {L0 / 2 < h0 && (
            <g>
              <line x1={X(0)} x2={X(Xm * (1 - L0 / 2 / h0))} y1={Yd(L0 / 2)} y2={Yd(L0 / 2)} stroke={C.rose} strokeDasharray="5 4" />
              <text x={X(4)} y={Yd(L0 / 2) - 4} style={{ fontSize: 9.5, fill: C.rose, fontWeight: 700, ...halo }}>波浪基準面 L₀/2 = {fmt(L0 / 2, 0)} m</text>
            </g>
          )}
          {orbitsX.map((xo) => {
            const r = rows[Math.min(N, Math.round((xo / (Xm * 0.995)) * N))];
            if (!r || r.h < 1) return null;
            return [0, 0.25, 0.5, 0.75].map((f) => {
              const z = f * Math.min(r.h, L0 / 2 + 10);
              const kh = r.k * r.h;
              const sh = Math.sinh(Math.min(kh, 30));
              const A = (r.Hh / 2) * (Math.cosh(Math.min(r.k * (r.h - z), 30)) / sh);
              const B = (r.Hh / 2) * (Math.sinh(Math.min(r.k * (r.h - z), 30)) / sh);
              return <ellipse key={`${xo}-${f}`} cx={X(r.x)} cy={Yd(z) + (f === 0 ? -2 : 0)} rx={Math.max(0.6, A * 4.5)} ry={Math.max(0.4, B * 4.5)} fill="none" stroke={INK} strokeOpacity={0.7} />;
            });
          })}
          {broke >= 0 && (
            <g>
              <text x={X(rows[broke].x)} y={Ys(Hb / 2) - 12} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: 800, fill: C.orange, ...halo }}>破浪</text>
              <line x1={X(rows[broke].x)} x2={X(rows[broke].x)} y1={Ys(Hb / 2) - 8} y2={Yd(hb)} stroke={C.orange} strokeDasharray="3 3" />
              <rect x={X(rows[broke].x)} y={Ys(0) - 4} width={X(Xm) - X(rows[broke].x)} height={8} fill="hsl(var(--card))" fillOpacity={0.7} />
              <text x={(X(rows[broke].x) + X(Xm)) / 2} y={Ys(0) - 8} textAnchor="middle" style={{ fontSize: 9, ...halo }}>衝浪帶</text>
            </g>
          )}
          <text x={X(Xm * 0.4)} y={H - 10} textAnchor="middle" style={{ fontSize: 9.5, ...halo }}>海床（水深從 {h0} m 到 0，距離 {Xm / 1000} km；波高放大畫）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>週期 T</span><span>{T} s</span></label><input type="range" min={4} max={16} step={0.5} value={T} onChange={(e) => setT(+e.target.value)} /></div>
          <div className="ix-row"><label><span>外海波高 H₀</span><span>{fmt(H0, 1)} m</span></label><input type="range" min={0.5} max={5} step={0.1} value={H0} onChange={(e) => setH0(+e.target.value)} /></div>
          <div className="ix-readout">
            深水波長 L₀ = gT²/2π = <b>{fmt(L0, 0)} m</b>，波速 c₀ = {fmt(c0, 1)} m/s
            <br />波浪基準面 ≈ L₀/2 = {fmt(L0 / 2, 0)} m
            <br />{broke >= 0 ? <>在水深 <b>{fmt(hb, 1)} m</b> 破浪，破浪波高約 <b>{fmt(Hb, 1)} m</b>（淺水波速 √(gh) = {fmt(Math.sqrt(G * hb), 1)} m/s）</> : "還沒破浪"}
          </div>
          <div className="ix-note">
            深水裡水粒子走圓形軌道，直徑往下按 e^(−kz) 縮小，到 L/2 深幾乎不動。水深小於 L/2，軌道被海床壓扁成橢圓、底部只剩前後晃；波速變慢、波長變短，能量擠在比較短的距離裡，波高變大。波高大約到水深的 0.78 倍時，波峰跑得比波谷快、站不住而破掉。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L15：米蘭科維奇循環 ═════════════ */

const S0 = 1361;
function orbit(t: number) {
  const e = 0.028 + 0.013 * Math.cos((2 * Math.PI * (t - 50)) / 100) + 0.008 * Math.cos((2 * Math.PI * (t + 87.5)) / 405);
  const eps = 23.3 + 1.1 * Math.cos((2 * Math.PI * (t + 9.41)) / 41);
  const th = (167 + (360 * t) / 22) * DEG;
  return { e, eps, th };
}
function q65(e: number, eps: number, th: number) {
  const phi = 65 * DEG, d = eps * DEG;
  const h0 = Math.acos(clamp(-Math.tan(phi) * Math.tan(d), -1, 1));
  const F = (1 + e * Math.cos(th)) ** 2 / (1 - e * e) ** 2;
  return (S0 / Math.PI) * F * (h0 * Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.sin(h0));
}

export function MilankovitchDemo() {
  const [on, setOn] = useState({ e: true, eps: true, pre: true });
  const [tSel, setTSel] = useState(-20);
  const W = 400, H = 300;
  const ts = Array.from({ length: 801 }, (_, i) => -800 + i);
  const get = (t: number) => {
    const o = orbit(t);
    const e = on.e ? o.e : 0.028;
    const eps = on.eps ? o.eps : 23.3;
    const th = on.pre ? o.th : 90 * DEG;
    return { e, eps, th, Q: q65(e, eps, th) };
  };
  const vals = ts.map(get);
  const a = axis(46, W - 10, 150, 262, -800, 0, 570, 420);
  const sE = axis(46, W - 10, 20, 50, -800, 0, 0.06, 0);
  const sO = axis(46, W - 10, 58, 88, -800, 0, 24.6, 22);
  const sP = axis(46, W - 10, 96, 126, -800, 0, 0.06, -0.06);
  const cur = get(tSel);
  const strip = (ax: ReturnType<typeof axis>, f: (v: (typeof vals)[number]) => number, c: string, lab: string, k: string) => (
    <g key={k}>
      <rect x={ax.x0} y={ax.y0} width={ax.x1 - ax.x0} height={ax.y1 - ax.y0} fill={c} fillOpacity={0.05} />
      <polyline points={poly(vals.map((v, i) => [ax.X(ts[i]), ax.Y(f(v))]))} fill="none" stroke={c} strokeWidth={1.4} />
      <text x={ax.x0 - 4} y={(ax.y0 + ax.y1) / 2 + 3} textAnchor="end" style={{ fontSize: 9, fontWeight: 700, fill: c }}>{lab}</text>
    </g>
  );
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：三個軌道週期疊起來＝北緯 65° 夏天的日照</b>
        <span>離心率 ~100 ka、轉軸傾角 41 ka、歲差 ~23 ka（示意曲線）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="米蘭科維奇循環">
          {strip(sE, (v) => v.e, C.violet, "離心率", "e")}
          {strip(sO, (v) => v.eps, C.teal, "傾角", "o")}
          {strip(sP, (v) => v.e * Math.cos(v.th), C.orange, "歲差", "p")}
          <Frame a={a} xt={[-800, -600, -400, -200, 0]} yt={[440, 500, 560]} xl="千年前（ka）" yl="W/m²" xf={(v) => `${-v}`} />
          <polyline points={poly(vals.map((v, i) => [a.X(ts[i]), a.Y(clamp(v.Q, 420, 570))]))} fill="none" stroke={C.rose} strokeWidth={1.6} />
          <text x={a.x0 + 4} y={a.y0 + 10} style={{ fontSize: 9.5, fontWeight: 700, fill: C.rose, ...halo }}>北緯 65° 夏至日照</text>
          <line x1={a.X(tSel)} x2={a.X(tSel)} y1={20} y2={a.y1} stroke={INK} strokeOpacity={0.6} strokeDasharray="3 3" />
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={on.e} onClick={() => setOn({ ...on, e: !on.e })}>離心率</button>
            <button type="button" className="ix-btn" aria-pressed={on.eps} onClick={() => setOn({ ...on, eps: !on.eps })}>轉軸傾角</button>
            <button type="button" className="ix-btn" aria-pressed={on.pre} onClick={() => setOn({ ...on, pre: !on.pre })}>歲差</button>
          </div>
          <div className="ix-row">
            <label><span>看哪個時間</span><span>{-tSel} ka 前</span></label>
            <input type="range" min={-800} max={0} step={1} value={tSel} onChange={(e) => setTSel(+e.target.value)} />
          </div>
          <div className="ix-readout">
            離心率 e = {fmt(cur.e, 4)}，傾角 = {fmt(cur.eps, 2)}°
            <br />北緯 65° 夏至日照 ≈ <b>{fmt(cur.Q, 0)} W/m²</b>
          </div>
          <div className="ix-note">
            關掉其中兩個，就能看到單獨一個週期的樣子。傾角大 → 夏天更熱；歲差決定近日點落在哪個季節，它的效果被離心率放大（e 接近 0 時歲差幾乎沒作用，所以歲差的振幅隨 100 ka 起伏）。北半球夏天日照少 → 冬雪夏天融不完 → 冰層長大。日照本身變化不到 10%，冰期的 4–10 °C 降溫還要靠 CO₂、灰塵、冰雪反照率和洋流放大。曲線用簡化的週期函數畫，不是天文計算的真實值。
          </div>
        </div>
      </div>
    </figure>
  );
}
