"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import "./notes.css";
import { INK, C, fmt, halo, Marks } from "./ggKit";
import { view } from "./crystKit";
import type { V } from "./crystKit";

// 礦物學 L14（點群與空間群）的互動圖：螺旋軸、滑移面、14 種布拉菲晶格、空間群符號拆解。全部自繪。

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
const SUB = "₀₁₂₃₄₅₆";
const frac = (x: number) => {
  const r = ((x % 1) + 1) % 1;
  const tab: [number, string][] = [[0, "0"], [1 / 6, "⅙"], [1 / 4, "¼"], [1 / 3, "⅓"], [1 / 2, "½"], [2 / 3, "⅔"], [3 / 4, "¾"], [5 / 6, "⅚"]];
  const f = tab.find(([v]) => Math.abs(v - r) < 1e-6);
  return f ? f[1] : fmt(r, 2);
};

/* ═════════════ 螺旋軸 ═════════════ */

export function ScrewAxisDemo() {
  const [N, setN] = useState(4);
  const [n, setNn] = useState(1);
  const nn = Math.min(n, N - 1);
  const hand = nn === 0 ? "純旋轉軸（沒有平移）" : 2 * nn === N ? "中性（左右對稱）" : 2 * nn < N ? "右旋" : "左旋";
  const pair = nn === 0 || 2 * nn === N ? null : `${N}${SUB[N - nn]}`;
  // 側視：軸在 x = 80；高度 0 → y = 262，高度 2t → y = 42
  const ax = 80, y0 = 262, H = 110, R = 46;
  const motifs: { k: number; th: number; z: number }[] = [];
  for (let k = 0; k < N; k++)
    for (let m = -2; m < 4; m++) {
      const z = (k * nn) / N + m;
      if (z >= -1e-9 && z < 2 - 1e-9) motifs.push({ k, th: (2 * Math.PI * k) / N, z });
    }
  motifs.sort((a, b) => Math.sin(b.th) - Math.sin(a.th)); // 北邊（後面）先畫
  // 生成順序：第 k 步 → 角度 k·360/N、高度 k·n/N
  const chain: [number, number][] = [];
  for (let k = 0; k <= 3 * N; k++) {
    const z = (k * nn) / N;
    if (z > 2 + 1e-9) break;
    chain.push([ax + R * Math.cos((2 * Math.PI * k) / N), y0 - H * z]);
    if (nn === 0 && k >= N) break;
  }
  const flag = (x: number, y: number, s: number, key: string, front: boolean) => (
    <g key={key} opacity={front ? 1 : 0.45}>
      <circle cx={x} cy={y} r={5.5 * s} fill={front ? C.orange : "hsl(var(--card))"} stroke={INK} strokeWidth={1.3} />
      <path d={`M${x + 4 * s},${y - 2 * s} q${5 * s},${1 * s} ${4 * s},${7 * s}`} fill="none" stroke={INK} strokeWidth={1.6} />
    </g>
  );
  const px = 230, py = 150, PR = 52;
  const svg = (
    <svg viewBox="0 0 310 290" className="ix-svg" role="img" aria-label="螺旋軸的側視與俯視">
      <Marks p="sw" />
      <line x1={ax} y1={y0 + 14} x2={ax} y2={y0 - 2 * H - 14} stroke={INK} strokeWidth={2} />
      {[0, 1, 2].map((m) => (
        <g key={m}>
          <line x1={ax - 60} x2={ax + 60} y1={y0 - H * m} y2={y0 - H * m} stroke={INK} strokeOpacity={0.18} strokeDasharray="3 3" />
          {T(ax - 64, y0 - H * m + 4, m === 0 ? "0" : `${m}t`, { size: 10, a: "end" })}
        </g>
      ))}
      {chain.length > 1 ? <polyline points={chain.map((p) => p.join(",")).join(" ")} fill="none" stroke={C.teal} strokeWidth={1.6} strokeDasharray="4 3" /> : null}
      {motifs.map((m, i) => flag(ax + R * Math.cos(m.th), y0 - H * m.z - 2, 0.75 - 0.25 * Math.sin(m.th), `s${i}`, Math.sin(m.th) <= 1e-9))}
      {T(ax, 18, "側視（t = 沿軸的晶格平移）", { size: 10 })}
      <circle cx={px} cy={py} r={PR} fill="none" stroke={INK} strokeDasharray="4 3" />
      {Array.from({ length: N }, (_, k) => {
        const th = (2 * Math.PI * k) / N;
        const x = px + PR * Math.cos(th), y = py - PR * Math.sin(th);
        return (
          <g key={k}>
            {flag(x, y, 0.85, `p${k}`, true)}
            {T(px + (PR + 20) * Math.cos(th), py - (PR + 20) * Math.sin(th) + 4, nn === 0 ? "0" : `+${frac((k * nn) / N)}`, { size: 10.5, w: 700 })}
          </g>
        );
      })}
      <circle cx={px} cy={py} r={6} fill={INK} />
      {nn ? <path d={`M${px + 16},${py} A16,16 0 0,0 ${px},${py - 16}`} fill="none" stroke={C.teal} strokeWidth={1.6} markerEnd="url(#sw-t)" /> : null}
      {T(px, py + PR + 40, "俯視（沿軸往下看，逆時針轉）", { size: 10 })}
      {T(px, 30, `${N}${nn ? SUB[nn] : ""}`, { size: 22, w: 900 })}
    </svg>
  );
  return (
    <Shell title="互動：螺旋軸 Nₙ" sub="轉 360°/N，同時沿軸前進 n/N 個晶格平移 t" svg={svg}>
      <Btns opts={[[2, "N = 2"], [3, "N = 3"], [4, "N = 4"], [6, "N = 6"]]} value={N} onChange={(v) => { setN(v); setNn(Math.min(nn, v - 1)); }} />
      <Btns opts={Array.from({ length: N }, (_, k) => [k, k ? `${N}${SUB[k]}` : `${N}（不移）`] as [number, string])} value={nn} onChange={setNn} />
      <div className="ix-readout">
        <b>{N}{nn ? SUB[nn] : ""}</b>：每一步逆時針轉 <b>{fmt(360 / N)}°</b>，往上 <b>{nn ? `${nn}/${N}` : 0}</b> t
        <br />{hand}{pair ? `；和 ${pair} 互為鏡像（對映）` : ""}
        <br />轉滿 {N} 步共前進 {nn} t：{nn ? `第 ${N} 個像剛好落在 ${nn} 個晶格平移之上，和原本的像等價` : "回到原處"}
      </div>
      <div className="ix-note">
        讀法（投影片 p.54–58）：Nₙ 的 N 是「轉幾次一圈」，n 是「轉一圈總共前進幾個 t」，所以每一步前進 n/N。只有 2₁、3₁、3₂、4₁、4₂、4₃、6₁–6₅ 共 11 種。像右手螺絲一樣逆時針轉、往讀者前進的叫右旋（3₁、4₁、6₁、6₂），反過來是左旋（3₂、4₃、6₅、6₄）；2₁、4₂、6₃ 前進剛好半圈，沒有旋向。石英的 3₁／3₂ 就是左旋、右旋石英的來源。外形看不到螺旋軸（每步只移動零點幾奈米），所以晶體外形只表現出 N 次旋轉軸。
      </div>
    </Shell>
  );
}

/* ═════════════ 滑移面 ═════════════ */

const GLIDES: { k: string; nm: string; ty: number; tz: number; desc: string }[] = [
  { k: "m", nm: "m 鏡面", ty: 0, tz: 0, desc: "只有反射，沒有平移" },
  { k: "a", nm: "a（或 b）軸向", ty: 0.5, tz: 0, desc: "反射後沿面內的 a（或 b）軸移 ½" },
  { k: "c", nm: "c 軸向", ty: 0, tz: 0.5, desc: "反射後沿 c 軸（這裡是垂直紙面）移 ½，高度從 + 變 ½+" },
  { k: "n", nm: "n 對角", ty: 0.5, tz: 0.5, desc: "反射後沿兩個軸各移 ½（面對角線的一半）" },
  { k: "d", nm: "d 鑽石", ty: 0.25, tz: 0.25, desc: "反射後沿兩個軸各移 ¼（面對角線的四分之一），只出現在 F、I 格子，如鑽石" },
];

export function GlidePlaneDemo() {
  const [g, setG] = useState("n");
  const G = GLIDES.find((x) => x.k === g)!;
  const L = 96; // 一個晶格平移的長度（px）
  const px = 150, top = 40;
  const items: ReactNode[] = [];
  const mot = (x: number, y: number, z: number, mirrored: boolean, key: string, hl: boolean) => (
    <g key={key}>
      <circle cx={x} cy={y} r={11} fill={hl ? C.orange : "hsl(var(--card))"} fillOpacity={hl ? 0.85 : 1} stroke={INK} strokeWidth={1.4} />
      {mirrored ? <path d={`M${x - 1},${y - 3} q-1,6 -5,8`} fill="none" stroke={INK} strokeWidth={1.8} /> : null}
      {T(x + (x < px ? -16 : 16), y + 4, `${z ? frac(z) : ""}+`, { size: 11, w: 700, a: x < px ? "end" : "start" })}
    </g>
  );
  for (let m = 0; m < 3; m++) {
    const y = top + 20 + L * m;
    items.push(mot(px - 52, y, 0, false, `o${m}`, m === 0));
    const yy = y + L * G.ty;
    if (yy < top + 20 + L * 2.2) items.push(mot(px + 52, yy, G.tz, true, `g${m}`, m === 0));
  }
  const svg = (
    <svg viewBox="0 0 300 300" className="ix-svg" role="img" aria-label="滑移面的投影">
      <Marks p="gl" />
      {g === "m" ? <line x1={px} x2={px} y1={top} y2={top + L * 2.7} stroke={INK} strokeWidth={2.6} /> : g === "a" ? <line x1={px} x2={px} y1={top} y2={top + L * 2.7} stroke={INK} strokeWidth={2.2} strokeDasharray="7 5" /> : g === "c" ? <line x1={px} x2={px} y1={top} y2={top + L * 2.7} stroke={INK} strokeWidth={2.2} strokeDasharray="2 4" /> : g === "n" ? <line x1={px} x2={px} y1={top} y2={top + L * 2.7} stroke={INK} strokeWidth={2.2} strokeDasharray="10 4 2 4" /> : <line x1={px} x2={px} y1={top} y2={top + L * 2.7} stroke={INK} strokeWidth={2.2} strokeDasharray="10 4 2 4 2 4" />}
      {[0, 1, 2].map((m) => <line key={m} x1={40} x2={260} y1={top + 20 + L * m} y2={top + 20 + L * m} stroke={INK} strokeOpacity={0.12} />)}
      <line x1={px - 40} y1={top + 20} x2={px + 38} y2={top + 20 + L * G.ty} stroke={C.teal} strokeWidth={1.6} strokeDasharray="4 3" markerEnd="url(#gl-t)" />
      {items}
      <line x1={22} y1={top + 20} x2={22} y2={top + 20 + L} stroke={INK} strokeWidth={1.2} markerEnd="url(#gl-k)" />
      {T(18, top + 20 + L / 2, "t", { size: 11, a: "end" })}
      {T(px, top - 10, "滑移面（垂直紙面，看到的是一條線）", { size: 10 })}
      {T(px, 296, "○ 原本的像　有逗點 ＝ 鏡像（左右相反）　數字 ＝ 離紙面的高度", { size: 9.5 })}
    </svg>
  );
  return (
    <Shell title="互動：滑移面 = 鏡面反射 + 平移" sub="右邊每個像，都是左邊的像先對中間的面反射，再平移" svg={svg}>
      <Btns opts={GLIDES.map((x) => [x.k, x.nm] as [string, string])} value={g} onChange={setG} />
      <div className="ix-readout">
        <b>{G.nm}</b>：{G.desc}
        <br />面內平移 {G.ty ? frac(G.ty) : 0} t，垂直紙面平移 {G.tz ? frac(G.tz) : 0} t
      </div>
      <div className="ix-note">
        滑移面做兩次，就等於一個完整的晶格平移（反射兩次回到原樣，平移 ½ + ½ = 1），所以平移量只能是 ½ 或 ¼。符號用平移的方向命名：a、b、c 是沿晶軸（軸向滑移面），n 是沿面對角線，d 是鑽石滑移。和螺旋軸一樣，原子尺度的平移在外形上看不到，外形只表現出鏡面 m。投影片 p.59–62 的表（International Tables, 1983）和這張圖是同一套畫法。
      </div>
    </Shell>
  );
}

/* ═════════════ 14 種布拉菲晶格 ═════════════ */

type Lat = { k: string; sys: string; cen: "P" | "C" | "I" | "F" | "R"; p: [number, number, number, number, number, number]; cons: string };
const LATS: Lat[] = [
  { k: "aP", sys: "三斜", cen: "P", p: [1, 1.15, 1.3, 78, 100, 108], cons: "a ≠ b ≠ c；α ≠ β ≠ γ ≠ 90°" },
  { k: "mP", sys: "單斜", cen: "P", p: [1, 1.2, 1.35, 90, 110, 90], cons: "a ≠ b ≠ c；α = γ = 90°，β > 90°" },
  { k: "mC", sys: "單斜", cen: "C", p: [1, 1.2, 1.35, 90, 110, 90], cons: "a ≠ b ≠ c；α = γ = 90°，β > 90°" },
  { k: "oP", sys: "斜方", cen: "P", p: [0.9, 1.2, 1.45, 90, 90, 90], cons: "a ≠ b ≠ c；α = β = γ = 90°" },
  { k: "oC", sys: "斜方", cen: "C", p: [0.9, 1.2, 1.45, 90, 90, 90], cons: "a ≠ b ≠ c；α = β = γ = 90°" },
  { k: "oI", sys: "斜方", cen: "I", p: [0.9, 1.2, 1.45, 90, 90, 90], cons: "a ≠ b ≠ c；α = β = γ = 90°" },
  { k: "oF", sys: "斜方", cen: "F", p: [0.9, 1.2, 1.45, 90, 90, 90], cons: "a ≠ b ≠ c；α = β = γ = 90°" },
  { k: "tP", sys: "正方", cen: "P", p: [1, 1, 1.45, 90, 90, 90], cons: "a = b ≠ c；α = β = γ = 90°" },
  { k: "tI", sys: "正方", cen: "I", p: [1, 1, 1.45, 90, 90, 90], cons: "a = b ≠ c；α = β = γ = 90°" },
  { k: "hP", sys: "六方", cen: "P", p: [1, 1, 1.3, 90, 90, 120], cons: "a = b ≠ c；α = β = 90°，γ = 120°" },
  { k: "hR", sys: "三方（菱面體）", cen: "R", p: [1.15, 1.15, 1.15, 72, 72, 72], cons: "a = b = c；α = β = γ ≠ 90°" },
  { k: "cP", sys: "等軸", cen: "P", p: [1, 1, 1, 90, 90, 90], cons: "a = b = c；α = β = γ = 90°" },
  { k: "cI", sys: "等軸", cen: "I", p: [1, 1, 1, 90, 90, 90], cons: "a = b = c；α = β = γ = 90°" },
  { k: "cF", sys: "等軸", cen: "F", p: [1, 1, 1, 90, 90, 90], cons: "a = b = c；α = β = γ = 90°" },
];
const CEN: Record<string, [string, string, number]> = {
  P: ["原始格子 primitive", "8 個角 × ⅛ = 1", 1],
  C: ["底心格子（C 面心）", "8 × ⅛ + 2 個 C 面 × ½ = 2", 2],
  I: ["體心格子 body-centered", "8 × ⅛ + 體心 1 = 2", 2],
  F: ["面心格子 face-centered", "8 × ⅛ + 6 個面 × ½ = 4", 4],
  R: ["菱面體格子 rhombohedral", "8 × ⅛ = 1（菱面體的原始晶胞）", 1],
};

export function BravaisLatticeDemo() {
  const [k, setK] = useState("cF");
  const [yaw, setYaw] = useState(-24);
  const L = LATS.find((x) => x.k === k)!;
  const [a, b, c, al, be, ga] = L.p;
  const r = (d: number) => (d * Math.PI) / 180;
  const av: V = [a, 0, 0];
  const bv: V = [b * Math.cos(r(ga)), b * Math.sin(r(ga)), 0];
  const cx_ = c * Math.cos(r(be));
  const cy_ = (c * (Math.cos(r(al)) - Math.cos(r(be)) * Math.cos(r(ga)))) / Math.sin(r(ga));
  const cv: V = [cx_, cy_, Math.sqrt(Math.max(0, c * c - cx_ * cx_ - cy_ * cy_))];
  const at = (u: number, v: number, w: number): V => {
    const x = u * av[0] + v * bv[0] + w * cv[0], y = u * av[1] + v * bv[1] + w * cv[1], z = u * av[2] + v * bv[2] + w * cv[2];
    // 晶體座標 → 世界：a 朝讀者（南）、b 朝東、c 朝上；再把晶胞中心移到原點
    return [y, -x, z];
  };
  const ctr = at(0.5, 0.5, 0.5);
  const pr = view((yaw * Math.PI) / 180, (18 * Math.PI) / 180);
  const P = (u: number, v: number, w: number) => { const p = at(u, v, w); const q = pr([p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]]); return { x: 150 + 88 * q.x, y: 138 + 88 * q.y, d: q.depth }; };
  const corners: [number, number, number][] = [];
  for (const u of [0, 1]) for (const v of [0, 1]) for (const w of [0, 1]) corners.push([u, v, w]);
  const edges: [number[], number[]][] = [];
  for (const p of corners) for (let ax = 0; ax < 3; ax++) if (p[ax] === 0) { const q = [...p]; q[ax] = 1; edges.push([p, q]); }
  const extra: [number, number, number][] = L.cen === "I" ? [[0.5, 0.5, 0.5]] : L.cen === "C" ? [[0.5, 0.5, 0], [0.5, 0.5, 1]] : L.cen === "F" ? [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]] : [];
  const pts = [...corners.map((p) => ({ p, ex: false })), ...extra.map((p) => ({ p, ex: true }))].map((o) => ({ ...o, s: P(...o.p) })).sort((x, y) => x.s.d - y.s.d);
  const lab = (u: number, v: number, w: number, s: string) => { const p = P(u, v, w); return T(p.x, p.y + 4, s, { size: 11, w: 800, c: C.teal }); };
  const svg = (
    <svg viewBox="0 0 300 280" className="ix-svg" role="img" aria-label={`布拉菲晶格 ${L.k}`}>
      {L.cen === "C" ? <polygon points={[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]].map((q) => { const s = P(q[0], q[1], q[2]); return `${s.x},${s.y}`; }).join(" ")} fill={C.orange} fillOpacity={0.12} /> : null}
      {edges.map(([p, q], i) => {
        const A = P(p[0], p[1], p[2]), B = P(q[0], q[1], q[2]);
        return <line key={i} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={INK} strokeWidth={1.4} strokeOpacity={(A.d + B.d) / 2 < -0.15 ? 0.35 : 0.9} />;
      })}
      {L.cen === "F" ? extra.map((e, i) => {
        const A = P(e[0], e[1], e[2]);
        return <line key={`f${i}`} x1={A.x} y1={A.y} x2={P(0.5, 0.5, 0.5).x} y2={P(0.5, 0.5, 0.5).y} stroke={C.orange} strokeOpacity={0.18} />;
      }) : null}
      {pts.map((o, i) => <circle key={i} cx={o.s.x} cy={o.s.y} r={o.ex ? 7 : 5.5} fill={o.ex ? C.orange : INK} stroke="hsl(var(--card))" strokeWidth={1.5} opacity={o.s.d < -0.3 ? 0.55 : 1} />)}
      {lab(1.28, 0, 0, "a")}
      {lab(0, 1.22, 0, "b")}
      {lab(0, 0, 1.18, "c")}
      {T(150, 272, `${L.sys} ${L.cen}`, { size: 13, w: 900 })}
    </svg>
  );
  const groups: [string, string[]][] = [["三斜", ["aP"]], ["單斜", ["mP", "mC"]], ["斜方", ["oP", "oC", "oI", "oF"]], ["正方", ["tP", "tI"]], ["六方", ["hP", "hR"]], ["等軸", ["cP", "cI", "cF"]]];
  return (
    <Shell title="互動：14 種布拉菲晶格" sub="6 個晶系 × 4 種格子（P、C、I、F）只有 14 種是真正不同的" svg={svg}>
      {groups.map(([nm, ks]) => (
        <div key={nm} className="ix-row" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ minWidth: "2.6em", fontWeight: 700, fontSize: "0.85rem" }}>{nm}</span>
          <Btns small opts={ks.map((x) => [x, LATS.find((l) => l.k === x)!.cen] as [string, string])} value={k} onChange={setK} />
        </div>
      ))}
      <Slider label="轉動" value={yaw} show={`${yaw}°`} min={-180} max={180} step={1} onChange={setYaw} />
      <div className="ix-readout">
        <b>{L.sys}・{CEN[L.cen][0]}</b>
        <br />{L.cons}
        <br />一個晶胞的格點：{CEN[L.cen][1]} → <b>{CEN[L.cen][2]} 個</b>
      </div>
      <div className="ix-note">
        為什麼不是 6 × 4 = 24 種？有些組合只是換個晶胞選法：正方 C 等於轉 45° 取的較小的正方 P，正方 F 等於正方 I；等軸 C 會破壞等軸必須有的四條 3 次軸，所以不存在；單斜 I 可以重選成單斜 C。Bravais（1848）證明三維只有這 14 種。再加上 32 點群、螺旋軸與滑移面，就是 230 個空間群。
      </div>
    </Shell>
  );
}

/* ═════════════ 空間群符號拆解 ═════════════ */

type SG = { sym: string; full: string[]; lat: string; sys: string; pos: string[]; pg: string; min: string; no: number };
const SGS: SG[] = [
  { sym: "P1̄", full: ["1̄"], lat: "P", sys: "三斜", pos: ["（只有一個位置，不分方向）"], pg: "1̄", min: "鈣長石", no: 2 },
  { sym: "C2/m", full: ["2/m"], lat: "C", sys: "單斜", pos: ["b 軸"], pg: "2/m", min: "單斜閃石（透閃石）、正長石", no: 12 },
  { sym: "C2/c", full: ["2/c"], lat: "C", sys: "單斜", pos: ["b 軸"], pg: "2/m", min: "透輝石、普通輝石", no: 15 },
  { sym: "P2₁/c", full: ["2₁/c"], lat: "P", sys: "單斜", pos: ["b 軸"], pg: "2/m", min: "易變輝石（也是所有晶體最常見的空間群）", no: 14 },
  { sym: "Pnma（礦物學常寫 Pbnm）", full: ["2₁/n", "2₁/m", "2₁/a"], lat: "P", sys: "斜方", pos: ["a 軸", "b 軸", "c 軸"], pg: "2/m 2/m 2/m", min: "橄欖石", no: 62 },
  { sym: "P3₁21", full: ["3₁", "2", "1"], lat: "P", sys: "三方", pos: ["c 軸", "a 軸", "⟂ a 軸"], pg: "32", min: "低溫石英（另一種旋向是 P3₂21）", no: 152 },
  { sym: "P6₂22", full: ["6₂", "2", "2"], lat: "P", sys: "六方", pos: ["c 軸", "a 軸", "⟂ a 軸"], pg: "622", min: "高溫石英（另一旋向是 P6₄22）", no: 180 },
  { sym: "R3̄c", full: ["3̄", "2/c"], lat: "R", sys: "三方", pos: ["c 軸", "a 軸"], pg: "3̄ 2/m", min: "方解石、剛玉、赤鐵礦", no: 167 },
  { sym: "I4₁/amd", full: ["4₁/a", "2/m", "2/d"], lat: "I", sys: "正方", pos: ["c 軸", "a 軸", "[110] 對角"], pg: "4/m 2/m 2/m", min: "鋯石", no: 141 },
  { sym: "P4₂/mnm", full: ["4₂/m", "2₁/n", "2/m"], lat: "P", sys: "正方", pos: ["c 軸", "a 軸", "[110] 對角"], pg: "4/m 2/m 2/m", min: "金紅石", no: 136 },
  { sym: "P6₃/m", full: ["6₃/m"], lat: "P", sys: "六方", pos: ["c 軸"], pg: "6/m", min: "磷灰石", no: 176 },
  { sym: "P6/mcc", full: ["6/m", "2/c", "2/c"], lat: "P", sys: "六方", pos: ["c 軸", "a 軸", "⟂ a 軸"], pg: "6/m 2/m 2/m", min: "綠柱石", no: 192 },
  { sym: "Fm3̄m", full: ["4/m", "3̄", "2/m"], lat: "F", sys: "等軸", pos: ["a 軸", "[111] 體對角", "[110] 面對角"], pg: "4/m 3̄ 2/m", min: "岩鹽、螢石、金、方鉛礦", no: 225 },
  { sym: "Fd3̄m", full: ["4₁/d", "3̄", "2/m"], lat: "F", sys: "等軸", pos: ["a 軸", "[111] 體對角", "[110] 面對角"], pg: "4/m 3̄ 2/m", min: "鑽石、尖晶石、磁鐵礦", no: 227 },
  { sym: "Ia3̄d", full: ["4₁/a", "3̄", "2/d"], lat: "I", sys: "等軸", pos: ["a 軸", "[111] 體對角", "[110] 面對角"], pg: "4/m 3̄ 2/m", min: "石榴子石", no: 230 },
  { sym: "Pa3̄", full: ["2₁/a", "3̄"], lat: "P", sys: "等軸", pos: ["a 軸", "[111] 體對角"], pg: "2/m 3̄", min: "黃鐵礦", no: 205 },
  { sym: "F4̄3m", full: ["4̄", "3", "m"], lat: "F", sys: "等軸", pos: ["a 軸", "[111] 體對角", "[110] 面對角"], pg: "4̄3m", min: "閃鋅礦", no: 216 },
];
const LAT_TXT: Record<string, string> = { P: "P 原始格子：只有晶胞角上有格點", C: "C 底心格子：(001) 面的中心多一個格點", I: "I 體心格子：晶胞正中心多一個格點", F: "F 面心格子：六個面的中心都多一個格點", R: "R 菱面體格子" };

function explain(tok: string): string {
  const parts = tok.split("/");
  const out: string[] = [];
  const rotTxt = (r: string) => {
    const m = r.match(/^(\d)([₁₂₃₄₅]?)(̄?)/);
    if (!m) return r;
    const N = m[1], sub = m[2], br = m[3];
    if (br) return `${N}̄ 旋反軸`;
    if (sub) return `${N}${sub} 螺旋軸（轉 ${360 / +N}°、移 ${SUB.indexOf(sub)}/${N} t）→ 點群裡當作 ${N} 次軸`;
    return N === "1" ? "沒有對稱要素" : `${N} 次旋轉軸`;
  };
  const mirTxt = (s: string) => (s === "m" ? "鏡面 m" : `${s} 滑移面（${s === "n" ? "沿對角移 ½" : s === "d" ? "沿對角移 ¼" : `沿 ${s} 軸移 ½`}）→ 點群裡當作鏡面 m`);
  if (parts.length === 2) { out.push(rotTxt(parts[0])); out.push(`垂直它的 ${mirTxt(parts[1])}`); }
  else if (/^[mabcnd]$/.test(tok)) out.push(`垂直這個方向的 ${mirTxt(tok)}`);
  else out.push(rotTxt(tok));
  return out.join("；");
}

export function SpaceGroupDemo() {
  const [i, setI] = useState(4);
  const S = SGS[i];
  const svg = (
    <svg viewBox="0 0 300 250" className="ix-svg" role="img" aria-label="空間群符號拆解">
      {T(150, 40, S.sym.split("（")[0], { size: 26, w: 900 })}
      {T(150, 66, `完整：${S.lat} ${S.full.join(" ")}`, { size: 12, w: 700 })}
      <line x1={40} x2={260} y1={82} y2={82} stroke={INK} strokeOpacity={0.3} />
      {T(150, 108, "① 格子字母拿掉", { size: 11 })}
      {T(150, 130, "② 螺旋軸 Nₙ → N、滑移面 a b c n d → m", { size: 11 })}
      <line x1={150} x2={150} y1={140} y2={168} stroke={C.teal} strokeWidth={2} />
      <polygon points="144,164 156,164 150,174" fill={C.teal} />
      {T(150, 202, S.pg, { size: 22, w: 900, c: C.orange })}
      {T(150, 226, `點群（晶族）→ ${S.sys}晶系`, { size: 11.5, w: 700 })}
      {T(150, 246, `國際表第 ${S.no} 號空間群（共 230）`, { size: 10 })}
    </svg>
  );
  return (
    <Shell title="互動：空間群符號怎麼讀" sub="格子類型 + 每個方向上的對稱要素（含螺旋軸、滑移面）" svg={svg}>
      <div className="ix-btns">
        {SGS.map((s, k) => (
          <button key={k} type="button" className="ix-btn" aria-pressed={k === i} onClick={() => setI(k)} style={{ fontSize: "0.78rem", padding: "0.15rem 0.45rem" }}>{s.sym.split("（")[0]}</button>
        ))}
      </div>
      <div className="ix-readout">
        <b>{S.min}</b>
        <br />{LAT_TXT[S.lat]}
        {S.full.map((tok, k) => (
          <span key={k}><br />第 {k + 1} 個位置（{S.pos[k]}）：<b>{tok}</b> = {explain(tok)}</span>
        ))}
      </div>
      <div className="ix-note">
        空間群 = 布拉菲格子（P、C、I、F、R）+ 點群的對稱要素，其中有些旋轉軸換成螺旋軸、有些鏡面換成滑移面。每個位置代表的方向和點群一樣依晶系而定（L12 的口訣：單斜看 b；斜方 a、b、c；正方、六方 c、a、邊；等軸 a、角、邊）。反過來，把螺旋軸、滑移面換回旋轉軸、鏡面，就得到晶體外形表現的點群。
      </div>
    </Shell>
  );
}
