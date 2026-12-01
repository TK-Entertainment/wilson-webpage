"use client";

import { useState } from "react";
import { Fig } from "./Figs";
import "./notes.css";

// 地球物質 岩石學 3–5（火成岩分類、中洋脊、板塊內部）的自繪圖與互動圖
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", navy: "#7384c4", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9", sage: "var(--sage)" };
const fmt = (x: number, d = 0) => x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3 };
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

function Marks({ p = "ig" }: { p?: string }) {
  return (
    <defs>
      {[
        ["k", "currentColor"],
        ["o", C.orange],
        ["t", C.teal],
        ["r", C.rose],
        ["b", C.blue],
        ["v", C.violet],
      ].map(([id, c]) => (
        <marker key={id} id={`${p}-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: c }} />
        </marker>
      ))}
    </defs>
  );
}

/* ═════════════ 岩石學 3：三角圖怎麼讀 ═════════════ */

export function TernaryDemo() {
  const [a, setA] = useState(50);
  const [b, setB] = useState(30);
  const c = 100 - a - b;
  const W = 360, H = 320;
  const A: [number, number] = [36, 284], B: [number, number] = [324, 284], K: [number, number] = [180, 284 - 288 * 0.866];
  const pt = (x: number, y: number, z: number): [number, number] => {
    const s = x + y + z || 1;
    return [(A[0] * x + B[0] * y + K[0] * z) / s, (A[1] * x + B[1] * y + K[1] * z) / s];
  };
  const P = pt(a, b, c);
  const seg = (p: [number, number], q: [number, number]) => ({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] });
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：三角圖怎麼讀</b>
        <span>先猜點會落在哪，再拉</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="三角圖讀法">
          <polygon points={[A, B, K].map((p) => p.join(",")).join(" ")} fill={C.gold} fillOpacity={0.07} stroke={INK} strokeWidth={1.8} />
          {[20, 40, 60, 80].map((k) => (
            <g key={k} stroke={INK} strokeOpacity={0.14}>
              <line {...seg(pt(k, 100 - k, 0), pt(k, 0, 100 - k))} />
              <line {...seg(pt(100 - k, k, 0), pt(0, k, 100 - k))} />
              <line {...seg(pt(100 - k, 0, k), pt(0, 100 - k, k))} />
            </g>
          ))}
          <line {...seg(pt(a, 100 - a, 0), pt(a, 0, 100 - a))} stroke={C.rose} strokeWidth={2} strokeDasharray="5 4" />
          <line {...seg(pt(100 - b, b, 0), pt(0, b, 100 - b))} stroke={C.teal} strokeWidth={2} strokeDasharray="5 4" />
          <line {...seg(pt(100 - c, 0, c), pt(0, 100 - c, c))} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
          <circle cx={P[0]} cy={P[1]} r={7} fill={C.gold} stroke={INK} strokeWidth={1.6} />
          <text x={A[0] - 4} y={A[1] + 20} textAnchor="middle" style={{ fontWeight: 800, fill: C.rose }}>A 100%</text>
          <text x={B[0] + 4} y={B[1] + 20} textAnchor="middle" style={{ fontWeight: 800, fill: C.teal }}>B 100%</text>
          <text x={K[0]} y={K[1] - 10} textAnchor="middle" style={{ fontWeight: 800, fill: C.orange }}>C 100%</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>A</span><span>{a}%</span></label>
            <input type="range" min={0} max={100} value={a} onChange={(e) => { const v = +e.target.value; setA(v); if (v + b > 100) setB(100 - v); }} />
          </div>
          <div className="ix-row">
            <label><span>B</span><span>{b}%</span></label>
            <input type="range" min={0} max={100} value={b} onChange={(e) => { const v = +e.target.value; setB(v); if (a + v > 100) setA(100 - v); }} />
          </div>
          <div className="ix-readout">A {a}、B {b}、C <b>{c}</b>（合計 100）</div>
          <div className="ix-note">
            每個成分看「離對邊多遠」：A 的等值線平行 BC 邊，BC 邊上 A = 0，走到 A 頂點是 100%。三條虛線一定交在同一點，所以只要兩個數字就能定位。落在邊上代表少一個成分，落在頂點代表只有一種。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 3：QAPF 菱形圖 ═════════════ */

function qapfName(qf: number, p: number, volc: boolean): { zh: string; en: string } {
  if (qf >= 0) {
    if (volc) {
      if (qf > 60) return { zh: "火山岩不會落在這區", en: "—" };
      if (qf > 20) return p < 10 ? { zh: "鹼長流紋岩", en: "alkali feldspar rhyolite" } : p < 65 ? { zh: "流紋岩", en: "rhyolite" } : { zh: "石英安山岩（英安岩）", en: "dacite" };
      if (p >= 65) return { zh: "玄武岩／安山岩", en: "basalt / andesite" };
      const q = qf > 5;
      if (p < 10) return q ? { zh: "石英鹼長粗面岩", en: "quartz alkali feldspar trachyte" } : { zh: "鹼長粗面岩", en: "alkali feldspar trachyte" };
      if (p < 35) return q ? { zh: "石英粗面岩", en: "quartz trachyte" } : { zh: "粗面岩", en: "trachyte" };
      return q ? { zh: "石英安粗岩", en: "quartz latite" } : { zh: "安粗岩", en: "latite" };
    }
    if (qf > 90) return { zh: "石英岩（火成）", en: "quartzolite" };
    if (qf > 60) return { zh: "富石英花崗岩類", en: "quartz-rich granitoid" };
    if (qf > 20) {
      if (p < 10) return { zh: "鹼長花崗岩", en: "alkali feldspar granite" };
      if (p < 35) return { zh: "花崗岩（正長花崗岩）", en: "syenogranite" };
      if (p < 65) return { zh: "花崗岩（二長花崗岩）", en: "monzogranite" };
      if (p < 90) return { zh: "花崗閃長岩", en: "granodiorite" };
      return { zh: "英雲閃長岩", en: "tonalite" };
    }
    const q = qf > 5;
    if (p < 10) return q ? { zh: "石英鹼長正長岩", en: "quartz alkali feldspar syenite" } : { zh: "鹼長正長岩", en: "alkali feldspar syenite" };
    if (p < 35) return q ? { zh: "石英正長岩", en: "quartz syenite" } : { zh: "正長岩", en: "syenite" };
    if (p < 65) return q ? { zh: "石英二長岩", en: "quartz monzonite" } : { zh: "二長岩", en: "monzonite" };
    if (p < 90) return q ? { zh: "石英二長閃長岩／石英二長輝長岩", en: "quartz monzodiorite / monzogabbro" } : { zh: "二長閃長岩／二長輝長岩", en: "monzodiorite / monzogabbro" };
    return q ? { zh: "石英閃長岩／石英輝長岩／石英斜長岩", en: "quartz diorite / gabbro / anorthosite" } : { zh: "閃長岩／輝長岩／斜長岩", en: "diorite / gabbro / anorthosite" };
  }
  const f = -qf;
  if (volc) {
    if (f > 90) return { zh: "似長石岩", en: "foidite" };
    if (f > 60) return p < 50 ? { zh: "響岩質似長石岩", en: "phonolitic foidite" } : { zh: "鹼玄質似長石岩", en: "tephritic foidite" };
    if (f > 10) return p < 10 ? { zh: "響岩", en: "phonolite" } : p < 50 ? { zh: "鹼玄質響岩", en: "tephritic phonolite" } : p < 90 ? { zh: "響岩質碧玄岩／響岩質鹼玄岩", en: "phonolitic basanite / tephrite" } : { zh: "碧玄岩（ol > 10%）／鹼玄岩（ol < 10%）", en: "basanite / tephrite" };
    return p < 10 ? { zh: "含似長石鹼長粗面岩", en: "foid-bearing alkali feldspar trachyte" } : p < 35 ? { zh: "含似長石粗面岩", en: "foid-bearing trachyte" } : p < 65 ? { zh: "含似長石安粗岩", en: "foid-bearing latite" } : { zh: "玄武岩／安山岩", en: "basalt / andesite" };
  }
  if (f > 60) return { zh: "似長石岩（深成）", en: "foidolite" };
  if (f > 10) return p < 10 ? { zh: "似長石正長岩", en: "foid syenite" } : p < 50 ? { zh: "似長石二長正長岩", en: "foid monzosyenite" } : p < 90 ? { zh: "似長石二長閃長岩／似長石二長輝長岩", en: "foid monzodiorite / monzogabbro" } : { zh: "似長石閃長岩／似長石輝長岩", en: "foid diorite / gabbro" };
  return p < 10 ? { zh: "含似長石鹼長正長岩", en: "foid-bearing alkali feldspar syenite" } : p < 35 ? { zh: "含似長石正長岩", en: "foid-bearing syenite" } : p < 65 ? { zh: "含似長石二長岩", en: "foid-bearing monzonite" } : p < 90 ? { zh: "含似長石二長閃長岩／二長輝長岩", en: "foid-bearing monzodiorite / monzogabbro" } : { zh: "含似長石閃長岩／輝長岩／斜長岩", en: "foid-bearing diorite / gabbro / anorthosite" };
}

export function QapfDemo() {
  const [qf, setQf] = useState(30); // >0 Q%，<0 F%
  const [p, setP] = useState(50); // P/(A+P)
  const [volc, setVolc] = useState(false);
  const W = 360, H = 520, cx = 180, cy = 250, half = 130, up = 210;
  // 給 QF（−100~100）與 P′（0~100）算座標
  const at = (q: number, pp: number): [number, number] => {
    const t = 1 - Math.abs(q) / 100;
    return [cx - half * t + 2 * half * t * (pp / 100), cy - (up * q) / 100];
  };
  const L = (q1: number, p1: number, q2: number, p2: number, dash = false, k = "") => {
    const u = at(q1, p1), v = at(q2, p2);
    return <line key={k} x1={u[0]} y1={u[1]} x2={v[0]} y2={v[1]} stroke={INK} strokeOpacity={dash ? 0.35 : 0.65} strokeWidth={1.1} strokeDasharray={dash ? "4 3" : undefined} />;
  };
  const name = qapfName(qf, p, volc);
  const pos = at(qf, p);
  const lab = (q: number, pp: number, s: string, size = 10.5) => {
    const u = at(q, pp);
    return <text key={s + q + pp} x={u[0]} y={u[1] + 4} textAnchor="middle" style={{ fontSize: size, ...halo }}>{s}</text>;
  };
  const presets: [string, number, number, boolean][] = [
    ["花崗岩", 32, 45, false],
    ["輝長岩", 1, 96, false],
    ["英雲閃長岩", 28, 94, false],
    ["霞石正長岩", -25, 4, false],
    ["安山岩", 8, 85, true],
    ["響岩", -30, 5, true],
  ];
  const A = 100 - Math.abs(qf);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：QAPF 菱形圖命名</b>
        <span>Q 和 F 不會同時出現，所以上下兩個三角形背對背</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="QAPF 分類圖">
          <polygon points={[at(100, 0), at(0, 100), at(-100, 0), at(0, 0)].map((u) => u.join(",")).join(" ")} fill={C.teal} fillOpacity={0.06} stroke={INK} strokeWidth={1.8} />
          {L(0, 0, 0, 100, false, "ap")}
          {!volc && L(90, 0, 90, 100, false, "q90")}
          {L(60, 0, 60, 100, false, "q60")}
          {L(20, 0, 20, 100, false, "q20")}
          {L(5, 0, 5, volc ? 65 : 100, false, "q5")}
          {L(-10, 0, -10, 100, false, "f10")}
          {L(-60, 0, -60, 100, false, "f60")}
          {volc && L(-90, 0, -90, 100, false, "f90")}
          {L(60, 10, -10, 10, false, "p10")}
          {L(60, 35, 20, 35, true, "p35d")}
          {L(20, 35, -10, 35, false, "p35")}
          {L(60, 65, -10, 65, false, "p65")}
          {volc ? L(60, 90, 20, 90, true, "p90d") : L(60, 90, -10, 90, false, "p90")}
          {L(-10, 10, -60, 10, false, "f-p10")}
          {L(-10, 50, volc ? -90 : -60, 50, false, "f-p50")}
          {L(-10, 90, -60, 90, false, "f-p90")}
          {volc ? (
            <>
              {lab(40, 38, "流紋岩")}{lab(40, 76, "英安岩")}{lab(12.5, 22, "石英粗面岩", 8.5)}{lab(12.5, 50, "石英安粗岩", 8.5)}{lab(8, 82, "玄武岩", 10)}{lab(2, 82, "安山岩", 10)}
              {lab(-35, 5, "響岩", 9)}{lab(-35, 30, "鹼玄質響岩", 9)}{lab(-35, 70, "碧玄岩類", 9)}{lab(-76, 50, "似長石岩類", 9.5)}
            </>
          ) : (
            <>
              {lab(75, 50, "富石英花崗岩類", 9.5)}{lab(40, 38, "花崗岩", 12)}{lab(40, 78, "花崗閃長岩", 9)}{lab(12.5, 22, "石英正長岩", 8.5)}{lab(12.5, 50, "石英二長岩", 8.5)}{lab(2.2, 22, "正長岩", 9)}{lab(2.2, 50, "二長岩", 9)}
              {lab(-35, 30, "似長石二長正長岩", 8)}{lab(-35, 70, "似長石二長閃長岩", 8)}{lab(-76, 50, "似長石岩")}
            </>
          )}
          <circle cx={pos[0]} cy={pos[1]} r={7.5} fill={C.gold} stroke={INK} strokeWidth={1.6} />
          <text x={cx} y={30} textAnchor="middle" style={{ fontSize: 15, fontWeight: 900 }}>Q 石英</text>
          <text x={cx - half - 18} y={cy + 5} textAnchor="middle" style={{ fontSize: 15, fontWeight: 900 }}>A</text>
          <text x={cx + half + 18} y={cy + 5} textAnchor="middle" style={{ fontSize: 15, fontWeight: 900 }}>P</text>
          <text x={cx} y={482} textAnchor="middle" style={{ fontSize: 15, fontWeight: 900 }}>F 似長石</text>
          {[60, 20, 5].map((q) => {
            const u = at(q, 0);
            return <text key={q} x={u[0] - 6} y={u[1] + 4} textAnchor="end" style={{ fontSize: 10, opacity: 0.8 }}>{q}</text>;
          })}
          {[10, 60].map((q) => {
            const u = at(-q, 0);
            return <text key={q} x={u[0] - 6} y={u[1] + 4} textAnchor="end" style={{ fontSize: 10, opacity: 0.8 }}>{q}</text>;
          })}
          {[10, 35, 65, 90].map((k) => {
            const u = at(20, k);
            return <text key={k} x={u[0]} y={u[1] + 12} textAnchor="middle" style={{ fontSize: 8.5, opacity: 0.75, ...halo }}>{k}</text>;
          })}
          <text x={cx} y={508} textAnchor="middle" style={{ fontSize: 10.5, opacity: 0.8 }}>A 鹼性長石（Or、An₀–₅ 的 Ab）・P 斜長石（An₅–₁₀₀）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={!volc} onClick={() => setVolc(false)}>深成岩</button>
            <button type="button" className="ix-btn" aria-pressed={volc} onClick={() => setVolc(true)}>火山岩</button>
          </div>
          <div className="ix-row">
            <label><span>{qf >= 0 ? "Q（石英）" : "F（似長石）"}</span><span>{Math.abs(qf)}%</span></label>
            <input type="range" min={-100} max={volc ? 60 : 100} value={qf} onChange={(e) => setQf(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>P /（A + P）</span><span>{p}%</span></label>
            <input type="range" min={0} max={100} value={p} onChange={(e) => setP(+e.target.value)} />
          </div>
          <div className="ix-readout">
            <b>{name.zh}</b><br />{name.en}
            <br />{qf >= 0 ? `Q ${qf}` : `F ${-qf}`}、A {fmt(A * (1 - p / 100), 0)}、P {fmt((A * p) / 100, 0)}（淺色礦物換算成 100%）
          </div>
          <div className="ix-btns">
            {presets.map(([s, q, pp, v]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setQf(q); setP(pp); setVolc(v); }}>{s}</button>
            ))}
          </div>
          <div className="ix-note">
            拉桿往左過 0 就從「有石英」變成「有似長石」。垂直的分隔線看的是 P 在長石裡的比例，不是 P 占全部的比例，所以先把 Q（或 F）拿掉再算 P/(A + P)。記得 M（鐵鎂礦物）超過 90% 就不用這張圖。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 3：CIPW norm 計算 ═════════════ */

type Ox = "SiO2" | "TiO2" | "Al2O3" | "Fe2O3" | "FeO" | "MgO" | "CaO" | "Na2O" | "K2O" | "P2O5";
const OX: { k: Ox; s: string; m: number }[] = [
  { k: "SiO2", s: "SiO₂", m: 60 },
  { k: "TiO2", s: "TiO₂", m: 80 },
  { k: "Al2O3", s: "Al₂O₃", m: 102 },
  { k: "Fe2O3", s: "Fe₂O₃", m: 160 },
  { k: "FeO", s: "FeO+MnO", m: 72 },
  { k: "MgO", s: "MgO", m: 40 },
  { k: "CaO", s: "CaO", m: 56 },
  { k: "Na2O", s: "Na₂O", m: 62 },
  { k: "K2O", s: "K₂O", m: 94 },
  { k: "P2O5", s: "P₂O₅", m: 142 },
];
type An = Record<Ox, number>;
type Norm = { w: Record<string, number>; mu: number; W: number; S: number; sat: "over" | "sat" | "under"; alk: number; si: number; q: number };

// 簡化版 CIPW（Gill 2010 附錄 B），分子量用附錄的整數值，Di／En／Ol 用隨 μ 變的精確式
function cipw(raw: An): Norm {
  const tot = OX.reduce((s, o) => s + raw[o.k], 0) || 1;
  const wt = Object.fromEntries(OX.map((o) => [o.k, (raw[o.k] / tot) * 100])) as An;
  const m = Object.fromEntries(OX.map((o) => [o.k, wt[o.k] / o.m])) as An;
  const n: Record<string, number> = {};
  let ca = m.CaO, al = m.Al2O3, fe2 = m.FeO, fe3 = m.Fe2O3;
  n.ap = Math.min(m.P2O5, ca / 3.33); ca -= 3.33 * n.ap;
  n.il = Math.min(m.TiO2, fe2); fe2 -= n.il;
  n.or = Math.min(m.K2O, al); al -= n.or;
  n.ab = Math.min(m.Na2O, al); al -= n.ab;
  const exNa = m.Na2O - n.ab;
  n.an = Math.min(al, ca); al -= n.an; ca -= n.an;
  n.c = al;
  n.ac = Math.min(exNa, fe3); fe3 -= n.ac;
  n.mt = Math.min(fe3, fe2); fe3 -= n.mt; fe2 -= n.mt;
  n.he = fe3;
  const phi = fe2 + m.MgO, mu = phi > 0 ? m.MgO / phi : 0;
  n.Di = Math.min(ca, phi); ca -= n.Di; n.wo = ca;
  const E = phi - n.Di;
  const W = 6 * n.or + 6 * n.ab + 2 * n.an + 4 * n.ac + 2 * n.Di + n.wo + E;
  const S = m.SiO2;
  n.q = 0; n.Ol = 0; n.ne = 0; n.lc = 0; n.En = E;
  const A = n.ab;
  if (S >= W) n.q = S - W;
  else if (W - S <= 0.5 * E) { n.En = E - 2 * (W - S); n.Ol = (E - n.En) / 2; }
  else {
    n.En = 0; n.Ol = E / 2;
    const X = W - 0.5 * E;
    if (S >= X - 4 * A) { n.ne = 0.25 * (X - S); n.ab = A - n.ne; }
    else { n.ne = A; n.ab = 0; n.lc = Math.min(n.or, Math.max(0, (X - 4 * A - S) / 2)); n.or -= n.lc; }
  }
  const rm: Record<string, number> = { q: 60, or: 556, ab: 524, an: 278, ne: 284, lc: 436, c: 102, ac: 462, Di: 216 * mu + 248 * (1 - mu), wo: 116, En: 100 * mu + 132 * (1 - mu), Ol: 140 * mu + 204 * (1 - mu), mt: 232, he: 160, il: 152, ap: 328 };
  const w: Record<string, number> = {};
  for (const k of Object.keys(rm)) w[k] = n[k] * rm[k];
  const fel = w.q + w.or + w.ab + w.an;
  return { w, mu, W, S, sat: n.q > 1e-6 ? "over" : n.ne > 1e-6 || n.lc > 1e-6 ? "under" : "sat", alk: wt.Na2O + wt.K2O, si: wt.SiO2, q: fel > 0 ? (100 * w.q) / fel : 0 };
}

const ANALYSES: { key: string; name: string; note: string; an: An }[] = [
  { key: "kd", name: "作業 KD-FOB1", note: "福德岡之場 2021 年噴發的浮石（作業表 1）。", an: { SiO2: 60.81, TiO2: 0.57, Al2O3: 16.31, Fe2O3: 1.61, FeO: 3.4, MgO: 1.82, CaO: 3.59, Na2O: 4.82, K2O: 4.43, P2O5: 0.23 } },
  { key: "ton", name: "平均英雲閃長岩", note: "投影片 p.21 的例子，表上答案 Q 15.94、Or 12.23、Ab 30.71、An 22.52、Di 2.17、Hy 10.32。", an: { SiO2: 61.52, TiO2: 0.73, Al2O3: 16.48, Fe2O3: 1.83, FeO: 3.9, MgO: 2.8, CaO: 5.42, Na2O: 3.63, K2O: 2.07, P2O5: 0.25 } },
  { key: "morb", name: "MORB 型矽質玄武岩", note: "代表性成分（補充，示意用）。", an: { SiO2: 50.4, TiO2: 1.36, Al2O3: 15.19, Fe2O3: 1.6, FeO: 8.6, MgO: 8.96, CaO: 11.43, Na2O: 2.3, K2O: 0.09, P2O5: 0.14 } },
  { key: "alk", name: "鹼性橄欖玄武岩", note: "代表性成分（補充，示意用）。", an: { SiO2: 46.4, TiO2: 2.4, Al2O3: 14.18, Fe2O3: 4.09, FeO: 8.91, MgO: 9.47, CaO: 10.33, Na2O: 2.85, K2O: 0.93, P2O5: 0.28 } },
];
const NORM_NAMES: [string, string, string][] = [
  ["q", "石英", C.blue],
  ["or", "正長石", C.rose],
  ["ab", "鈉長石", C.gold],
  ["an", "鈣長石", C.sage],
  ["ne", "霞石", C.violet],
  ["lc", "白榴石", C.violet],
  ["c", "剛玉", C.blue],
  ["ac", "錐輝石", C.teal],
  ["Di", "透輝石", C.teal],
  ["wo", "矽灰石", C.teal],
  ["En", "頑火輝石", C.orange],
  ["Ol", "橄欖石", C.sage],
  ["mt", "磁鐵礦", C.navy],
  ["he", "赤鐵礦", C.rose],
  ["il", "鈦鐵礦", C.navy],
  ["ap", "磷灰石", C.violet],
];

export function CipwDemo() {
  const [key, setKey] = useState("kd");
  const base = ANALYSES.find((a) => a.key === key) ?? ANALYSES[0];
  const [dSi, setDSi] = useState(0);
  const an: An = { ...base.an, SiO2: Math.max(20, base.an.SiO2 + dSi) };
  const r = cipw(an);
  const rows = NORM_NAMES.filter(([k]) => r.w[k] > 0.005);
  const W = 360, rowH = 22, H = rows.length * rowH + 46;
  const mx = Math.max(50, ...rows.map(([k]) => r.w[k]));
  const sum = rows.reduce((s, [k]) => s + r.w[k], 0);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：CIPW norm</b>
        <span>只改 SiO₂，看石英、橄欖石、霞石怎麼輪流出現</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="CIPW 標準礦物含量">
          {rows.map(([k, zh, col], i) => (
            <g key={k}>
              <text x={92} y={24 + i * rowH} textAnchor="end" style={{ fontSize: 12 }}>{zh}</text>
              <text x={98} y={24 + i * rowH} style={{ fontSize: 10.5, opacity: 0.7, fontStyle: "italic" }}>{k}</text>
              <rect x={124} y={12 + i * rowH} width={(r.w[k] / mx) * 180} height={15} fill={col} fillOpacity={0.75} />
              <text x={128 + (r.w[k] / mx) * 180} y={24 + i * rowH} style={{ fontSize: 11.5, fontWeight: 700 }}>{fmt(r.w[k], 2)}</text>
            </g>
          ))}
          <text x={92} y={H - 14} textAnchor="end" style={{ fontSize: 12, fontWeight: 800 }}>合計</text>
          <text x={128} y={H - 14} style={{ fontSize: 12, fontWeight: 800 }}>{fmt(sum, 2)} wt%</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            {ANALYSES.map((a) => (
              <button key={a.key} type="button" className="ix-btn" aria-pressed={key === a.key} onClick={() => { setKey(a.key); setDSi(0); }}>{a.name}</button>
            ))}
          </div>
          <div className="ix-row">
            <label><span>把 SiO₂ 加減</span><span>{dSi > 0 ? "+" : ""}{fmt(dSi, 1)} wt%</span></label>
            <input type="range" min={-12} max={8} step={0.1} value={dSi} onChange={(e) => setDSi(+e.target.value)} />
          </div>
          <div className="ix-readout">
            需要的 SiO₂：W = <b>{fmt(r.W, 4)}</b> mol
            <br />手上的 SiO₂：S = <b>{fmt(r.S, 4)}</b> mol
            <br />{r.sat === "over" ? "S > W → 剩下的 SiO₂ 變成石英：矽過飽和" : r.sat === "sat" ? "S < W，但把頑火輝石換成橄欖石就夠 → 矽飽和（ol + en）" : "換光頑火輝石還不夠 → 鈉長石也要換成霞石：矽不飽和"}
            <br />μ = {fmt(r.mu, 3)}；TAS：SiO₂ {fmt(r.si, 1)}、Na₂O + K₂O {fmt(r.alk, 1)}；q = {fmt(r.q, 1)}%
          </div>
          <div className="ix-note">
            {base.note}計算前先換算成 100%（去揮發物）。分子量用附錄的整數近似值，Di、En、Ol 用隨 μ 變的公式。其他氧化物不動、只拿走 SiO₂，標準礦物會照 q → ol → ne 的順序改變，這就是「矽飽和度」。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 3、5：TAS 圖 ═════════════ */

const TAS: { name: string; en: string; pts: [number, number][]; lab: [number, number]; size?: number }[] = [
  { name: "苦橄玄武岩", en: "picrobasalt", pts: [[41, 0.5], [41, 3], [45, 3], [45, 0.5]], lab: [43, 1.6], size: 7.5 },
  { name: "玄武岩", en: "basalt", pts: [[45, 0.5], [45, 5], [52, 5], [52, 0.5]], lab: [48.5, 2.4], size: 11 },
  { name: "玄武安山岩", en: "basaltic andesite", pts: [[52, 0.5], [52, 5], [57, 5.9], [57, 0.5]], lab: [54.5, 2.4], size: 8.5 },
  { name: "安山岩", en: "andesite", pts: [[57, 0.5], [57, 5.9], [63, 7], [63, 0.5]], lab: [60, 2.4], size: 11 },
  { name: "英安岩", en: "dacite", pts: [[63, 0.5], [63, 7], [69, 8], [76.6, 0.5]], lab: [67.5, 2.4], size: 11 },
  { name: "流紋岩", en: "rhyolite", pts: [[69, 8], [69, 13], [78, 13], [78, 0.5], [76.6, 0.5]], lab: [73.6, 9], size: 11 },
  { name: "粗面玄武岩", en: "trachybasalt", pts: [[45, 5], [49.4, 7.3], [52, 5]], lab: [48.9, 5.7], size: 7 },
  { name: "玄武粗面安山岩", en: "basaltic trachyandesite", pts: [[52, 5], [49.4, 7.3], [53, 9.3], [57, 5.9]], lab: [52.9, 6.8], size: 6.5 },
  { name: "粗面安山岩", en: "trachyandesite", pts: [[57, 5.9], [53, 9.3], [57.6, 11.7], [63, 7]], lab: [57.6, 8.5], size: 9 },
  { name: "粗面岩／粗面英安岩", en: "trachyte / trachydacite", pts: [[63, 7], [57.6, 11.7], [61, 13.5], [69, 13.5], [69, 8]], lab: [64.4, 10.4], size: 9 },
  { name: "碧玄岩／鹼玄岩", en: "basanite / tephrite", pts: [[41, 3], [41, 7], [45, 9.4], [49.4, 7.3], [45, 5], [45, 3]], lab: [44.4, 6.4], size: 8 },
  { name: "響岩質鹼玄岩", en: "phonotephrite", pts: [[45, 9.4], [48.4, 11.5], [53, 9.3], [49.4, 7.3]], lab: [49, 9.4], size: 7.5 },
  { name: "鹼玄質響岩", en: "tephriphonolite", pts: [[48.4, 11.5], [52.5, 14], [57.6, 11.7], [53, 9.3]], lab: [53, 11.6], size: 8 },
  { name: "響岩", en: "phonolite", pts: [[52.5, 14], [50, 15.6], [64, 15.6], [61, 13.5], [57.6, 11.7]], lab: [57.3, 14.2], size: 10.5 },
  { name: "似長石岩", en: "foidite", pts: [[37, 0.5], [37, 15.6], [50, 15.6], [52.5, 14], [48.4, 11.5], [45, 9.4], [41, 7], [41, 0.5]], lab: [41.5, 11], size: 10.5 },
];
const inPoly = (x: number, y: number, p: [number, number][]) => {
  let s = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
  }
  return s;
};
// 鹼性／亞鹼性分界：投影片 X–Y–Z 曲線的描點（示意）
const ALK: [number, number][] = [[42, 1], [45, 2.5], [48, 3.9], [52, 5.4], [57, 6.8], [63, 7.8], [70, 8.3], [78, 8.6]];
const alkAt = (x: number) => {
  for (let i = 1; i < ALK.length; i++) if (x <= ALK[i][0]) {
    const [x0, y0] = ALK[i - 1], [x1, y1] = ALK[i];
    return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 8.6;
};

export function TasDemo() {
  const [x, setX] = useState(62.3);
  const [y, setY] = useState(9.5);
  const W = 420, H = 340, L = 40, R = 8, T = 8, B = 36;
  const X = (v: number) => L + ((v - 37) / 41) * (W - L - R);
  const Y = (v: number) => T + ((15.6 - v) / 15.6) * (H - T - B);
  const hit = TAS.find((f) => inPoly(x, y, f.pts));
  const alk = y > alkAt(x);
  const presets: [string, number, number][] = [
    ["MORB", 50.4, 2.4],
    ["鹼性玄武岩", 46.5, 3.8],
    ["作業 KD-FOB1", 62.3, 9.5],
    ["響岩", 57, 14],
    ["安山岩", 59.5, 4.8],
    ["流紋岩", 74, 8],
  ];
  const acid = x < 45 ? "超基性" : x < 52 ? "基性" : x < 63 ? "中性" : "酸性";
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：TAS 圖命名</b>
        <span>總鹼–矽圖，給細粒火山岩用</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="TAS 分類圖">
          {TAS.map((f) => (
            <polygon key={f.en} points={f.pts.map(([a, b]) => `${X(a)},${Y(b)}`).join(" ")} fill={hit?.en === f.en ? C.gold : C.teal} fillOpacity={hit?.en === f.en ? 0.35 : 0.04} stroke={INK} strokeOpacity={0.55} />
          ))}
          <polyline points={ALK.map(([a, b]) => `${X(a)},${Y(b)}`).join(" ")} fill="none" stroke={C.rose} strokeWidth={2} strokeDasharray="6 4" />
          {TAS.map((f) => (
            <text key={f.en} x={X(f.lab[0])} y={Y(f.lab[1])} textAnchor="middle" style={{ fontSize: f.size ?? 9, ...halo }}>{f.name}</text>
          ))}
          <text x={X(37.6)} y={Y(14.6)} style={{ fontSize: 9.5, fill: C.rose, fontWeight: 800 }}>粉紅虛線上方＝鹼性</text>
          <circle cx={X(x)} cy={Y(y)} r={7} fill={C.orange} stroke={INK} strokeWidth={1.6} />
          <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={INK} strokeWidth={1.5} />
          <line x1={L} x2={L} y1={T} y2={H - B} stroke={INK} strokeWidth={1.5} />
          {[41, 45, 52, 57, 63, 69, 77].map((v) => (
            <text key={v} x={X(v)} y={H - B + 14} textAnchor="middle" style={{ fontSize: 10 }}>{v}</text>
          ))}
          {[0, 2, 4, 6, 8, 10, 12, 14].map((v) => (
            <text key={v} x={L - 5} y={Y(v) + 4} textAnchor="end" style={{ fontSize: 10 }}>{v}</text>
          ))}
          <text x={(L + W) / 2} y={H - 4} textAnchor="middle" style={{ fontSize: 11.5 }}>SiO₂（wt%，去揮發物）</text>
          <text x={11} y={(T + H - B) / 2} transform={`rotate(-90 11 ${(T + H - B) / 2})`} textAnchor="middle" style={{ fontSize: 11.5 }}>Na₂O + K₂O（wt%）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>SiO₂</span><span>{fmt(x, 1)}%</span></label>
            <input type="range" min={38} max={77.5} step={0.1} value={x} onChange={(e) => setX(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>Na₂O + K₂O</span><span>{fmt(y, 1)}%</span></label>
            <input type="range" min={0.6} max={15} step={0.1} value={y} onChange={(e) => setY(+e.target.value)} />
          </div>
          <div className="ix-readout">
            <b>{hit ? hit.name : "圖外"}</b>{hit ? `（${hit.en}）` : ""}
            <br />{acid}（以 SiO₂ 分）・{alk ? "鹼性系列" : "亞鹼性系列"}
            {hit?.en === "trachyte / trachydacite" ? <><br />q &lt; 20% 叫粗面岩，q &gt; 20% 叫粗面英安岩</> : null}
            {hit?.en === "basanite / tephrite" ? <><br />標準橄欖石 ol &gt; 10% 叫碧玄岩，&lt; 10% 叫鹼玄岩</> : null}
            {x > 52 && hit ? <><br />若 MgO &gt; 8% 且 TiO₂ &lt; 0.5%，要改叫玻紫安山岩</> : null}
            {x <= 52 && y < 3 && hit ? <><br />若 MgO 很高，要先查是不是苦橄岩、科馬提岩、麥美奇岩</> : null}
          </div>
          <div className="ix-btns">
            {presets.map(([s, a, b]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setX(a); setY(b); }}>{s}</button>
            ))}
          </div>
          <div className="ix-note">
            SiO₂ 的界線 45、52、63 就是超基性、基性、中性、酸性的界線。鹼性／亞鹼性虛線依投影片 X–Y–Z 曲線描點，位置是近似值。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 3：粒徑與產狀 ═════════════ */

export function OccurrenceFig() {
  const row = (y: number, t: string, mm: string, hand: string, c: string, kind: string) => (
    <g>
      <rect x={20} y={y} width={110} height={52} fill={c} fillOpacity={0.25} stroke={c} />
      <text x={75} y={y + 24} textAnchor="middle" style={{ fontSize: 14, fontWeight: 800 }}>{t}</text>
      <text x={75} y={y + 42} textAnchor="middle" style={{ fontSize: 11.5 }}>{mm}</text>
      <text x={144} y={y + 30} style={{ fontSize: 12.5 }}>{hand}</text>
      <text x={420} y={y + 30} style={{ fontSize: 13.5, fontWeight: 800, fill: c }}>{kind}</text>
    </g>
  );
  return (
    <Fig caption="火成岩先看顆粒大小（看的是石基，不是斑晶）。粗粒代表在深處慢慢冷，細粒代表在地表快速冷，介於中間的多半是淺處的岩脈、岩床。分類用「顆粒大小」而不是「在哪裡形成」：一條厚岩流的中心也可能是中粒。" source="Gill Fig. 1.3；課堂投影片 岩石學 3 p.8">
      <svg viewBox="0 0 560 236" className="fg-svg" role="img" aria-label="粒徑與火成岩產狀">
        {row(10, "粗粒", "> 3 mm", "肉眼可以認出石基礦物", C.teal, "深成岩 plutonic")}
        {row(64, "中粒", "1–3 mm", "看得到顆粒，但認不出是什麼", C.gold, "淺成岩 hypabyssal")}
        {row(118, "細粒", "< 1 mm", "肉眼看不到個別顆粒（隱晶質）", C.orange, "火山岩 volcanic")}
        {row(172, "玻璃質", "沒有晶體", "全是玻璃；看起來常比成分該有的更黑", C.rose, "火山玻璃 hyaline")}
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 3：超基性岩三角圖 ═════════════ */

export function UltramaficFig() {
  const O: [number, number] = [200, 30], P: [number, number] = [40, 307], X: [number, number] = [360, 307];
  const pt = (o: number, p: number, c: number): [number, number] => {
    const s = o + p + c;
    return [(O[0] * o + P[0] * p + X[0] * c) / s, (O[1] * o + P[1] * p + X[1] * c) / s];
  };
  const ln = (a: [number, number], b: [number, number], k: string, dash = false) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeOpacity={0.7} strokeDasharray={dash ? "4 3" : undefined} />;
  return (
    <Fig caption="超基性岩（M ≥ 90%）用橄欖石、斜方輝石、單斜輝石三個礦物命名。橄欖石 ≥ 40% 叫橄欖岩，＜ 40% 叫輝石岩。橄欖岩再看輝石：兩種都有 = 二輝橄欖岩（lherzolite）；幾乎只有斜方輝石 = 方輝橄欖岩（harzburgite）；幾乎只有單斜輝石 = 單輝橄欖岩（wehrlite）；橄欖石 ≥ 90% = 純橄欖岩（dunite）。箭頭是部分熔融的方向：單斜輝石先被熔光。" source="Le Maitre (2002)；Gill Fig. 5.1；課堂投影片 岩石學 3 p.18、岩石學 4 p.53、p.60">
      <svg viewBox="0 0 560 340" className="fg-svg" role="img" aria-label="超基性岩命名三角圖">
        <Marks p="um" />
        <polygon points={[O, pt(40, 60, 0), pt(40, 0, 60)].map((p) => p.join(",")).join(" ")} fill={C.sage} fillOpacity={0.22} />
        <polygon points={[O, P, X].map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={1.8} />
        {ln(pt(90, 10, 0), pt(90, 0, 10), "d")}
        {ln(pt(40, 60, 0), pt(40, 0, 60), "p40")}
        {ln(pt(90, 5, 5), pt(5, 90, 5), "lh1")}
        {ln(pt(90, 5, 5), pt(5, 5, 90), "lh2")}
        {ln(pt(5, 90, 5), pt(5, 5, 90), "ws")}
        {ln(pt(10, 90, 0), pt(0, 90, 10), "opx")}
        {ln(pt(10, 0, 90), pt(0, 10, 90), "cpx")}
        <text x={200} y={20} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900 }}>橄欖石 Ol</text>
        <text x={40} y={328} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900 }}>Opx</text>
        <text x={360} y={328} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900 }}>Cpx</text>
        <text x={215} y={52} style={{ fontSize: 11 }}>純橄欖岩 dunite</text>
        <text x={218} y={158} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800 }}>二輝橄欖岩</text>
        <text x={218} y={174} textAnchor="middle" style={{ fontSize: 10.5 }}>lherzolite</text>
        <text x={118} y={124} textAnchor="end" style={{ fontSize: 11 }}>方輝橄欖岩</text>
        <text x={118} y={138} textAnchor="end" style={{ fontSize: 9.5, opacity: 0.8 }}>harzburgite</text>
        <text x={284} y={124} style={{ fontSize: 11 }}>單輝橄欖岩</text>
        <text x={284} y={138} style={{ fontSize: 9.5, opacity: 0.8 }}>wehrlite</text>
        <text x={200} y={240} textAnchor="middle" style={{ fontSize: 12 }}>橄欖二輝岩</text>
        <text x={200} y={255} textAnchor="middle" style={{ fontSize: 9.5, opacity: 0.8 }}>olivine websterite</text>
        <text x={200} y={303} textAnchor="middle" style={{ fontSize: 9.5 }}>二輝岩 websterite</text>
        <line x1={pt(60, 27, 13)[0]} y1={pt(60, 27, 13)[1]} x2={pt(86, 13, 1)[0]} y2={pt(86, 13, 1)[1]} stroke={C.rose} strokeWidth={3.5} markerEnd="url(#um-r)" />
        <text x={pt(40, 0, 60)[0] + 14} y={pt(40, 0, 60)[1] + 4} style={{ fontSize: 11, fontWeight: 800 }}>Ol 40%</text>
        <g style={{ fontSize: 12 }}>
          <text x={392} y={70} style={{ fontWeight: 800 }}>綠色區：橄欖岩</text>
          <text x={392} y={92}>peridotite（Ol ≥ 40%）</text>
          <text x={392} y={236} style={{ fontWeight: 800 }}>下方：輝石岩</text>
          <text x={392} y={258}>pyroxenite</text>
          <text x={392} y={140} style={{ fill: C.rose, fontWeight: 800 }}>→ 熔融越多</text>
          <text x={392} y={160} style={{ fill: C.rose }}>lherzolite</text>
          <text x={392} y={177} style={{ fill: C.rose }}>→ harzburgite</text>
          <text x={392} y={194} style={{ fill: C.rose }}>→ dunite</text>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 4、5：減壓熔融（熔融三角形） ═════════════ */

// 固相線：Hirschmann (2000) T = 1085.7 + 132.9P − 5.1P²（°C, GPa）；絕熱線 18 °C/GPa；每降 1 GPa 熔 12%
const SOL = (P: number) => 1085.7 + 132.9 * P - 5.1 * P * P;
const ADI = 18, RATE = 0.12, KM = 1 / 0.0324; // 地函 3300 kg/m³：1 GPa ≈ 31 km
function meltCol(Tp: number, lid: number) {
  const a = 5.1, b = -(132.9 - ADI), c = Tp - 1085.7;
  const disc = b * b - 4 * a * c;
  const P0 = c <= 0 ? 0 : disc > 0 ? (-b - Math.sqrt(disc)) / (2 * a) : 11;
  const Pl = lid / KM;
  const F = Math.max(0, (P0 - Pl) * RATE);
  const thick = P0 > Pl ? (0.5 * RATE * (P0 - Pl) ** 2) / (2900 * 9.8 * 1e-9) / 1000 : 0; // km
  return { P0, z0: P0 * KM, F, thick };
}

export function MeltRegimeDemo() {
  const [Tp, setTp] = useState(1280);
  const [lid, setLid] = useState(0);
  const { P0, z0, F, thick } = meltCol(Tp, lid);
  const W = 400, H = 330, T = 26, B = 24;
  const zmax = 170;
  const Y = (z: number) => T + (z / zmax) * (H - T - B);
  const X = (t: number) => 44 + ((t - 1000) / 800) * 170;
  const zs = Array.from({ length: 86 }, (_, i) => i * 2);
  const pl = (f: (P: number) => number, lo = 0, hi = zmax) => zs.filter((z) => z >= lo && z <= hi).map((z) => `${X(clamp(f(z / KM), 1000, 1800))},${Y(z)}`).join(" ");
  const melts = F > 0;
  const top = Math.max(lid, 0);
  const halfW = melts ? ((Math.min(z0, zmax) - top) / 110) * 90 : 0;
  const cx = 316;
  const Fm = F / 2;
  const kind = !melts ? "沒有熔融" : Fm < 0.04 ? "低程度熔融 → 鹼性玄武岩" : Fm < 0.15 ? "中等程度 → 矽質玄武岩" : "高程度 → 矽質玄武岩到苦橄岩";
  const presets: [string, number, number][] = [
    ["一般中洋脊", 1280, 0],
    ["冷的中洋脊", 1240, 0],
    ["熱點上的中洋脊", 1380, 0],
    ["老海洋板塊＋正常地函", 1280, 90],
    ["老海洋板塊＋地函柱", 1450, 100],
    ["夏威夷盾狀火山期", 1500, 90],
    ["厚大陸＋地函柱", 1500, 130],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：減壓熔融能熔多少</b>
        <span>兩個旋鈕：地函多熱、上面的蓋子多厚</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="地函潛能溫度與岩石圈厚度控制減壓熔融">
          <Marks p="mr" />
          {[1000, 1200, 1400, 1600, 1800].map((t) => (
            <text key={t} x={X(t)} y={T - 8} textAnchor="middle" style={{ fontSize: 9.5 }}>{t}</text>
          ))}
          {[0, 50, 100, 150].map((z) => (
            <g key={z}>
              <line x1={44} x2={W - 6} y1={Y(z)} y2={Y(z)} stroke={INK} strokeOpacity={0.1} />
              <text x={40} y={Y(z) + 4} textAnchor="end" style={{ fontSize: 10 }}>{z}</text>
            </g>
          ))}
          {lid > 0 && <rect x={44} y={Y(0)} width={W - 50} height={Y(lid) - Y(0)} fill={INK} fillOpacity={0.14} />}
          {lid > 0 && <text x={cx} y={Y(lid) - 5} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: 700 }}>岩石圈蓋子 {lid} km</text>}
          <polyline points={pl(SOL)} fill="none" stroke={C.rose} strokeWidth={2.6} />
          <polyline points={pl((P) => Tp + ADI * P, lid)} fill="none" stroke={C.orange} strokeWidth={2.6} />
          {melts && <line x1={X(Tp + ADI * P0)} x2={X(Tp + ADI * P0)} y1={Y(Math.min(z0, zmax)) - 4} y2={Y(Math.min(z0, zmax)) + 4} stroke={INK} strokeWidth={3} />}
          {melts && <circle cx={X(Tp + ADI * P0)} cy={Y(Math.min(z0, zmax))} r={5} fill={C.gold} stroke={INK} />}
          <text x={X(1120)} y={Y(140)} style={{ fontSize: 10.5, fontWeight: 800, fill: C.rose, ...halo }}>固相線</text>
          <text x={X(Tp) - 4} y={Y(158)} textAnchor="end" style={{ fontSize: 10.5, fontWeight: 800, fill: C.orange, ...halo }}>絕熱線</text>
          {melts && (
            <g>
              <polygon points={`${cx},${Y(top)} ${cx - halfW},${Y(Math.min(z0, zmax))} ${cx + halfW},${Y(Math.min(z0, zmax))}`} fill={C.orange} fillOpacity={0.3} stroke={C.orange} strokeWidth={2} />
              <text x={cx} y={Y(top + (Math.min(z0, zmax) - top) * 0.62)} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, ...halo }}>熔融區</text>
              <text x={cx} y={Y(Math.min(z0, zmax)) + 15} textAnchor="middle" style={{ fontSize: 10, ...halo }}>0%（固相線）</text>
              <text x={cx + 10} y={Y(top) + 12} style={{ fontSize: 10, fontWeight: 800, ...halo }}>{fmt(F * 100, 0)}%</text>
            </g>
          )}
          {[-34, -12, 12, 34].map((d) => (
            <path key={d} d={`M${cx + d},${Y(167)} L${cx + d},${Y(Math.min(160, Math.max(melts ? z0 + 22 : top + 12, top + 12) + Math.abs(d) * 0.4))} q0,-10 ${d > 0 ? 16 : -16},-12`} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={1.4} markerEnd="url(#mr-k)" />
          ))}
          <line x1={44} x2={44} y1={T} y2={H - B} stroke={INK} strokeWidth={1.4} />
          <line x1={44} x2={W - 6} y1={T} y2={T} stroke={INK} strokeWidth={1.4} />
          <text x={130} y={H - 6} textAnchor="middle" style={{ fontSize: 11 }}>溫度（°C，刻度在上）</text>
          <text x={11} y={H / 2} transform={`rotate(-90 11 ${H / 2})`} textAnchor="middle" style={{ fontSize: 11 }}>深度（km）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>地函潛能溫度</span><span>{Tp} °C</span></label>
            <input type="range" min={1200} max={1550} step={5} value={Tp} onChange={(e) => setTp(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>岩石圈蓋子厚度</span><span>{lid} km</span></label>
            <input type="range" min={0} max={150} step={2} value={lid} onChange={(e) => setLid(+e.target.value)} />
          </div>
          <div className="ix-readout">
            開始熔的深度 ≈ <b>{P0 > 0 ? fmt(z0, 0) : "—"} km</b>（{fmt(P0, 1)} GPa）
            <br />頂端熔融程度 ≈ <b>{fmt(F * 100, 0)}%</b>，平均約一半 = {fmt(F * 50, 0)}%
            <br />{lid === 0 ? <>擠出來的地殼 ≈ <b>{fmt(thick, 1)} km</b></> : null}
            {lid === 0 ? <br /> : null}
            {kind}
          </div>
          <div className="ix-btns">
            {presets.map(([s, t, l]) => (
              <button key={s} type="button" className="ix-btn" onClick={() => { setTp(t); setLid(l); }}>{s}</button>
            ))}
          </div>
          <div className="ix-note">
            簡化模型（補充）：固相線用 Hirschmann (2000)，每少 1 GPa 熔 12%，沒算潛熱讓絕熱線變陡。1280 °C、沒有蓋子時剛好給出約 7 km 的地殼，和震測的 7.1 km 一致。蓋子把熔融柱的上半截切掉，所以同樣的地函柱在厚岩石圈下面只能熔一點點，而且全在深處。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 4：殘留地函的礦物 ═════════════ */

export function ResidueDemo() {
  const [F, setF] = useState(0.08);
  // 投影片 p.60（Niu 2004）的趨勢線讀值：相對於原本 100 的殘留量
  const ol = 0.53 + 0.15 * F, opx = 0.36 - 0.7 * F, cpx = Math.max(0, 0.105 - 0.45 * F);
  const tot = ol + opx + cpx;
  const n = { ol: ol / tot, opx: opx / tot, cpx: cpx / tot };
  const name = n.ol > 0.9 ? "純橄欖岩" : n.cpx < 0.05 ? "方輝橄欖岩 harzburgite" : "二輝橄欖岩 lherzolite";
  const ti = Math.max(0.01, 0.16 - 0.54 * F * 1.15), alp = Math.max(0.4, 3.8 - 11.2 * F * 1.15);
  const W = 380, H = 250;
  const X = (f: number) => 44 + (f / 0.3) * 190, Y = (v: number) => 20 + (1 - v / 0.7) * 180;
  const tx = (t: number) => 268 + (t / 0.8) * 100, ty = (a: number) => 200 - (a / 16) * 180;
  const line = (f0: number, f1: number, c: string) => <line x1={X(0)} y1={Y(f0)} x2={X(0.27)} y2={Y(f1)} stroke={c} strokeWidth={2.6} />;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：熔走玄武岩之後，地函剩下什麼</b>
        <span>先猜哪一種礦物最先被用光</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="殘留橄欖岩的礦物比例隨熔融程度改變">
          {line(0.53, 0.57, C.sage)}
          {line(0.36, 0.171, C.orange)}
          <polyline points={`${X(0)},${Y(0.105)} ${X(0.2333)},${Y(0)} ${X(0.27)},${Y(0)}`} fill="none" stroke={INK} strokeWidth={2.6} />
          <text x={X(0.275)} y={Y(0.57) + 4} style={{ fontSize: 11, fontWeight: 800, fill: C.sage }}>Ol</text>
          <text x={X(0.275)} y={Y(0.171) + 4} style={{ fontSize: 11, fontWeight: 800, fill: C.orange }}>Opx</text>
          <text x={X(0.275)} y={Y(0) - 4} style={{ fontSize: 11, fontWeight: 800 }}>Cpx</text>
          <line x1={X(F)} x2={X(F)} y1={16} y2={200} stroke={C.gold} strokeWidth={2} strokeDasharray="5 4" />
          <line x1={44} x2={236} y1={200} y2={200} stroke={INK} strokeWidth={1.4} />
          <line x1={44} x2={44} y1={16} y2={200} stroke={INK} strokeWidth={1.4} />
          {[0, 0.1, 0.2, 0.3].map((f) => <text key={f} x={X(f)} y={214} textAnchor="middle" style={{ fontSize: 10 }}>{f * 100}%</text>)}
          {[0, 0.2, 0.4, 0.6].map((v) => <text key={v} x={40} y={Y(v) + 4} textAnchor="end" style={{ fontSize: 10 }}>{v}</text>)}
          <text x={140} y={232} textAnchor="middle" style={{ fontSize: 11 }}>熔融程度 F</text>
          <text x={12} y={110} transform="rotate(-90 12 110)" textAnchor="middle" style={{ fontSize: 10.5 }}>殘留量（原本 = 1）</text>
          <line x1={tx(0)} y1={ty(0)} x2={tx(0.8)} y2={ty(0)} stroke={INK} strokeWidth={1.4} />
          <line x1={tx(0)} y1={ty(0)} x2={tx(0)} y2={ty(16)} stroke={INK} strokeWidth={1.4} />
          <line x1={tx(0.015)} y1={ty(0.5)} x2={tx(0.7)} y2={ty(15)} stroke={INK} strokeOpacity={0.4} strokeDasharray="4 3" />
          <circle cx={tx(0.7)} cy={ty(15)} r={5} fill={C.rose} />
          <text x={tx(0.66)} y={ty(15) - 4} textAnchor="end" style={{ fontSize: 9.5 }}>玄武岩</text>
          <circle cx={tx(0.16)} cy={ty(3.8)} r={4.5} fill="none" stroke={C.violet} strokeWidth={2} />
          <text x={tx(0.22)} y={ty(3.4)} style={{ fontSize: 9.5 }}>原始地函</text>
          <circle cx={tx(ti)} cy={ty(alp)} r={5.5} fill={C.gold} stroke={INK} />
          <text x={318} y={214} textAnchor="middle" style={{ fontSize: 10 }}>TiO₂（0–0.8）</text>
          <text x={258} y={110} transform="rotate(-90 258 110)" textAnchor="middle" style={{ fontSize: 10 }}>Al₂O₃（0–16）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>熔融程度 F</span><span>{fmt(F * 100, 0)}%</span></label>
            <input type="range" min={0} max={0.27} step={0.01} value={F} onChange={(e) => setF(+e.target.value)} />
          </div>
          <div className="ix-readout">
            殘留岩石：Ol <b>{fmt(n.ol * 100, 0)}%</b>、Opx <b>{fmt(n.opx * 100, 0)}%</b>、Cpx <b>{fmt(n.cpx * 100, 0)}%</b>
            <br />叫做：<b>{name}</b>
          </div>
          <div className="ix-note">
            左圖的線是投影片 Niu (2004) 趨勢線的讀值。Cpx 最先熔光（約 15–23%），Opx 也一直減少，Ol 幾乎不熔，所以留下的岩石越來越「乾淨」。右圖：玄武岩、原始地函、殘留岩排在一條直線上，像槓桿：玄武岩拿走 Ti、Al，殘留岩就往左下走。金色點是示意位置。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 4：海洋地殼柱 ═════════════ */

export function OceanCrustFig() {
  const Y = (km: number) => 30 + km * 34;
  const band = (a: number, b: number, c: string, o = 0.25) => <rect x={70} y={Y(a)} width={150} height={Y(b) - Y(a)} fill={c} fillOpacity={o} stroke={INK} strokeOpacity={0.4} />;
  return (
    <Fig caption="海洋地殼的標準剖面（蛇綠岩就是它被推上陸地的樣子）。震測莫霍面看波速跳升的地方，在基性堆晶與超基性堆晶之間；岩石學莫霍面看「是不是岩漿結晶出來的」，在超基性堆晶與地函殘留橄欖岩之間，比震測莫霍面深一點。" source="Gill Fig. 5.3.1；課堂投影片 岩石學 4 p.22–25">
      <svg viewBox="0 0 600 420" className="fg-svg" role="img" aria-label="海洋地殼分層">
        {band(0, 0.4, C.gold, 0.4)}
        {band(0.4, 1.1, C.teal, 0.35)}
        {band(1.1, 2.2, C.blue, 0.3)}
        {band(2.2, 4.6, C.sage, 0.3)}
        {band(4.6, 6.8, C.sage, 0.5)}
        {band(6.8, 8.2, C.violet, 0.3)}
        {band(8.2, 10.6, C.orange, 0.22)}
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i}>
            <ellipse cx={80 + i * 16.5} cy={Y(0.6) + (i % 2) * 11} rx={9} ry={7} fill="none" stroke={INK} strokeOpacity={0.6} />
            <line x1={78 + i * 17} x2={78 + i * 17} y1={Y(1.12)} y2={Y(2.2 + (i % 3) * 0.15)} stroke={INK} strokeOpacity={0.6} />
          </g>
        ))}
        {[4.9, 5.3, 5.7, 6.1, 6.5, 7.1, 7.5, 7.9].map((k) => <line key={k} x1={76} x2={214} y1={Y(k)} y2={Y(k)} stroke={INK} strokeOpacity={0.4} strokeDasharray="14 5" />)}
        {[8.7, 9.2, 9.7, 10.2].map((k) => <path key={k} d={`M74,${Y(k)} q18,-7 36,0 t36,0 t36,0 t36,0`} fill="none" stroke={INK} strokeOpacity={0.35} />)}
        {[0, 2, 4, 6, 8, 10].map((k) => <text key={k} x={62} y={Y(k) + 4} textAnchor="end" style={{ fontSize: 11 }}>{k}</text>)}
        <text x={30} y={20} style={{ fontSize: 11 }}>km</text>
        <line x1={58} x2={590} y1={Y(6.8)} y2={Y(6.8)} stroke={C.rose} strokeWidth={2} strokeDasharray="7 4" />
        <line x1={58} x2={590} y1={Y(8.2)} y2={Y(8.2)} stroke={C.blue} strokeWidth={2} strokeDasharray="7 4" />
        <g style={{ fontSize: 12.5 }}>
          <text x={234} y={Y(0.2) + 5}><tspan style={{ fontWeight: 800 }}>第 1 層</tspan>　深海沉積物（離脊越遠越厚）</text>
          <text x={234} y={Y(0.75) + 5}><tspan style={{ fontWeight: 800 }}>第 2a 層</tspan>　枕狀、片狀玄武岩流</text>
          <text x={234} y={Y(1.65) + 5}><tspan style={{ fontWeight: 800 }}>第 2b 層</tspan>　席狀岩脈（100% 都是岩脈）</text>
          <text x={234} y={Y(3.3) + 5}><tspan style={{ fontWeight: 800 }}>第 3a 層</tspan>　塊狀輝長岩（含斜長花崗岩）</text>
          <text x={234} y={Y(5.7) + 5}><tspan style={{ fontWeight: 800 }}>第 3b 層</tspan>　層狀基性堆晶（輝長岩、橄長岩）</text>
          <text x={234} y={Y(7.5) + 5}>超基性堆晶（純橄欖岩、單輝橄欖岩）</text>
          <text x={234} y={Y(9.4) + 5}>地函：葉理狀方輝橄欖岩、純橄欖岩、二輝橄欖岩</text>
          <text x={586} y={Y(6.8) - 6} textAnchor="end" style={{ fontWeight: 800, fill: C.rose }}>震測莫霍面</text>
          <text x={586} y={Y(8.2) - 6} textAnchor="end" style={{ fontWeight: 800, fill: C.blue }}>岩石學莫霍面</text>
          <text x={234} y={Y(10.2) + 5} style={{ fontSize: 11, opacity: 0.8 }}>波速（km/s）：沉積物約 2 → 玄武岩約 5 → 輝長岩約 7 → 橄欖岩 8 以上</text>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 4：席狀岩脈與單側冷凝邊（互動） ═════════════ */

type Half = { id: number; side: "W" | "E"; w: number; west: boolean; east: boolean };
const HUES = [C.teal, C.gold, C.orange, C.blue, C.sage, C.violet, C.rose];

export function SheetedDikeDemo() {
  const [n, setN] = useState(3);
  // 每條新岩脈都從前一條（最熱、最軟）的正中央擠進去：前一條被劈成兩半，各留一側冷凝邊
  const west: Half[] = [], east: Half[] = [];
  for (let i = 1; i < n; i++) {
    west.push({ id: i, side: "W", w: 15, west: true, east: false });
    east.unshift({ id: i, side: "E", w: 15, west: false, east: true });
  }
  const W = 420, H = 200, cx = W / 2;
  const unit = Math.min(22, 180 / (n + 1));
  const full = unit * 2;
  let xw = cx - full / 2;
  const blocks: { x: number; w: number; id: number; west: boolean; east: boolean }[] = [{ x: cx - full / 2, w: full, id: n, west: true, east: true }];
  for (let i = n - 1; i >= 1; i--) {
    xw -= unit;
    blocks.push({ x: xw, w: unit, id: i, west: true, east: false });
  }
  let xe = cx + full / 2;
  for (let i = n - 1; i >= 1; i--) {
    blocks.push({ x: xe, w: unit, id: i, west: false, east: true });
    xe += unit;
  }
  const tickL = (x: number, dir: 1 | -1) => Array.from({ length: 8 }, (_, k) => <line key={k} x1={x} x2={x + dir * 5} y1={48 + k * 13} y2={48 + k * 13} stroke={INK} strokeWidth={1.2} />);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：席狀岩脈為什麼只有一側冷凝邊</b>
        <span>每次新岩脈都從前一條的正中央擠進去</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="席狀岩脈與冷凝邊">
          <Marks p="sd" />
          {blocks.map((b) => (
            <g key={`${b.id}-${b.x}`}>
              <rect x={b.x} y={40} width={b.w} height={112} fill={HUES[(b.id - 1) % HUES.length]} fillOpacity={b.id === n ? 0.75 : 0.35} stroke={INK} strokeOpacity={0.3} />
              {b.west && <><line x1={b.x} x2={b.x} y1={40} y2={152} stroke={INK} strokeWidth={2.4} />{tickL(b.x, 1)}</>}
              {b.east && <><line x1={b.x + b.w} x2={b.x + b.w} y1={40} y2={152} stroke={INK} strokeWidth={2.4} />{tickL(b.x + b.w, -1)}</>}
              <text x={b.x + b.w / 2} y={168} textAnchor="middle" style={{ fontSize: 10.5 }}>{b.id}</text>
            </g>
          ))}
          <line x1={cx} x2={cx} y1={22} y2={38} stroke={C.rose} strokeWidth={2} markerEnd="url(#sd-r)" />
          <text x={cx} y={16} textAnchor="middle" style={{ fontSize: 11.5, fontWeight: 800, fill: C.rose }}>擴張軸（最新的岩脈 {n}）</text>
          <line x1={cx - 30} x2={60} y1={186} y2={186} stroke={INK} strokeWidth={1.5} markerEnd="url(#sd-k)" />
          <line x1={cx + 30} x2={W - 60} y1={186} y2={186} stroke={INK} strokeWidth={1.5} markerEnd="url(#sd-k)" />
          <text x={30} y={190} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800 }}>西</text>
          <text x={W - 30} y={190} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800 }}>東</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => setN((v) => Math.min(8, v + 1))}>再侵入一條</button>
            <button type="button" className="ix-btn" onClick={() => setN(1)}>重來</button>
          </div>
          <div className="ix-readout">
            共 {n} 條。西側 {n - 1} 個半岩脈：冷凝邊都在<b>西邊</b>
            <br />東側 {n - 1} 個半岩脈：冷凝邊都在<b>東邊</b>
          </div>
          <div className="ix-note">
            黑線加短齒是冷凝邊（短齒朝岩脈內部）。岩脈剛侵入時兩側都碰到冷的圍岩，所以兩側都有冷凝邊；下一條從它還熱的正中央劈開，新岩脈兩側又有自己的冷凝邊，舊岩脈只剩外側那一條。離開軸之後，<b>軸西側的岩脈多數只有西側冷凝邊</b>。反過來讀：阿曼蛇綠岩的冷凝邊多朝西，代表那一段地殼長在擴張軸的西側。實際上岩脈不一定剛好從正中央劈，所以是「多數」，要用統計。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 岩石學 4：慢速脊與快速脊 ═════════════ */

export function RidgeRateFig() {
  return (
    <Fig caption="擴張快慢決定岩漿夠不夠用。快速脊岩漿供應穩定，軸部隆起（axial high），軸下有連續的岩漿透鏡（AML），地殼完整、斷層小；慢速脊岩漿供應不足，部分擴張靠斷層拉開，軸部下陷成裂谷（axial valley），岩漿透鏡只在局部，大型滑脫斷層會把下部地殼和地函拉到海床上（海洋核雜岩，OCC）。" source="Langmuir & Forsyth (2007)；課堂投影片 岩石學 4 p.11–17、p.65–67">
      <svg viewBox="0 0 620 300" className="fg-svg" role="img" aria-label="慢速與快速擴張脊的比較">
        <Marks p="rr" />
        {/* 快速 */}
        <text x={150} y={20} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900, fill: C.rose }}>快速脊（80–150 mm/yr）</text>
        <path d="M10,96 L110,82 L145,64 L155,64 L190,82 L290,96 L290,150 L10,150 z" fill={C.teal} fillOpacity={0.3} stroke={INK} />
        <path d="M10,110 L120,98 L150,84 L180,98 L290,110" fill="none" stroke={INK} strokeOpacity={0.5} />
        <ellipse cx={150} cy={106} rx={46} ry={7} fill={C.rose} fillOpacity={0.85} />
        <path d="M104,106 Q110,150 130,150 L170,150 Q190,150 196,106" fill={C.orange} fillOpacity={0.35} />
        <path d="M10,150 L290,150 L290,180 Q180,166 150,158 Q120,166 10,180 z" fill={C.sage} fillOpacity={0.4} />
        <polygon points="150,156 90,252 210,252" fill={C.orange} fillOpacity={0.28} stroke={C.orange} />
        <text x={150} y={240} textAnchor="middle" style={{ fontSize: 11 }}>熔融停在很淺處</text>
        <text x={60} y={132} textAnchor="middle" style={{ fontSize: 10.5 }}>完整地殼</text>
        <text x={212} y={128} style={{ fontSize: 10.5, fill: C.rose, fontWeight: 800, ...halo }}>連續的 AML</text>
        <text x={150} y={50} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800 }}>軸部隆起</text>
        <text x={150} y={284} textAnchor="middle" style={{ fontSize: 11 }}>東太平洋海隆：每 5–100 年噴一次</text>
        {/* 慢速 */}
        <text x={465} y={20} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900, fill: C.blue }}>慢速脊（20–50 mm/yr）</text>
        <path d="M325,80 L372,66 L384,84 L412,78 L424,98 L450,96 L456,112 L474,112 L480,96 L506,98 L518,78 L546,84 L558,66 L605,80 L605,132 L560,118 L500,140 L465,132 L430,140 L370,118 L325,132 z" fill={C.teal} fillOpacity={0.3} stroke={INK} />
        {[[384, 84, 372, 118], [424, 98, 410, 134], [456, 112, 444, 138], [474, 112, 486, 138], [506, 98, 520, 134], [546, 84, 558, 118]].map(([a, b, c, d], i) => (
          <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={C.navy} strokeWidth={1.8} />
        ))}
        <ellipse cx={465} cy={124} rx={12} ry={4} fill={C.rose} fillOpacity={0.85} />
        <path d="M325,132 L370,118 L430,140 L465,132 L500,140 L560,118 L605,132 L605,200 Q520,190 465,176 Q410,190 325,200 z" fill={C.sage} fillOpacity={0.4} />
        <polygon points="465,178 418,252 512,252" fill={C.orange} fillOpacity={0.28} stroke={C.orange} />
        <text x={465} y={240} textAnchor="middle" style={{ fontSize: 11 }}>熔融停得深</text>
        <text x={465} y={92} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, ...halo }}>軸部裂谷</text>
        <text x={486} y={128} style={{ fontSize: 10.5, fill: C.rose, fontWeight: 800, ...halo }}>局部 AML</text>
        <text x={350} y={160} style={{ fontSize: 10.5 }}>地函可能露出（OCC）</text>
        <text x={465} y={284} textAnchor="middle" style={{ fontSize: 11 }}>大西洋中洋脊：每 1,000–10,000 年噴一次</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 5：地函柱頭與尾 ═════════════ */

export function PlumeFig() {
  return (
    <Fig caption="地函柱模型：一個大頭、一條細尾。柱頭到達岩石圈底部時攤平，短時間大量減壓熔融 → 大火成岩區（LIP，洪流玄武岩）；之後只剩細尾持續供應 → 板塊在上面移動，留下一串越遠越老的火山（熱點軌跡）。" source="Campbell (2005)；Frisch et al. Fig. 6.3、6.10；課堂投影片 岩石學 5 p.28、p.32">
      <svg viewBox="0 0 620 260" className="fg-svg" role="img" aria-label="地函柱的頭和尾">
        <Marks p="pl" />
        {[0, 1, 2].map((i) => {
          const x = 20 + i * 200;
          return (
            <g key={i}>
              <rect x={x} y={50} width={180} height={34} fill={INK} fillOpacity={0.14} />
              <rect x={x} y={50} width={180} height={190} fill="none" stroke={INK} strokeOpacity={0.5} />
              <rect x={x} y={232} width={180} height={8} fill={C.gold} />
              <text x={x + 90} y={13} textAnchor="middle" style={{ fontSize: 13, fontWeight: 900 }}>{["① 上升", "② 柱頭攤平：LIP", "③ 只剩尾巴：熱點鏈"][i]}</text>
            </g>
          );
        })}
        <path d="M105,232 L105,170 Q70,168 72,140 Q76,112 110,112 Q144,112 148,140 Q150,168 115,170 L115,232 z" fill={C.orange} fillOpacity={0.6} stroke={C.orange} />
        <path d="M305,232 L305,110 Q246,106 238,94 Q260,86 310,86 Q360,86 382,94 Q374,106 315,110 L315,232 z" fill={C.orange} fillOpacity={0.6} stroke={C.orange} />
        <path d="M240,50 L258,40 L362,40 L380,50 z" fill={C.rose} fillOpacity={0.8} />
        <text x={310} y={34} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800, fill: C.rose }}>洪流玄武岩</text>
        {[282, 296, 310, 324, 338].map((x) => <line key={x} x1={x} x2={x} y1={84} y2={50} stroke={C.rose} strokeWidth={2} />)}
        <path d="M548,232 L548,104 Q534,98 534,90 Q542,86 552,86 Q566,86 570,90 Q568,98 556,104 L556,232 z" fill={C.orange} fillOpacity={0.6} stroke={C.orange} />
        <path d="M420,50 L434,42 L470,42 L482,50 z" fill={C.rose} fillOpacity={0.5} />
        {[[496, 0.45], [512, 0.6], [530, 0.8], [552, 1]].map(([x, o], i) => <path key={i} d={`M${x - 8},50 L${x},36 L${x + 8},50 z`} fill={C.rose} fillOpacity={o} />)}
        <line x1={500} x2={440} y1={66} y2={66} stroke={INK} strokeWidth={2} markerEnd="url(#pl-k)" />
        <text x={506} y={70} style={{ fontSize: 10.5 }}>板塊移動</text>
        <text x={428} y={104} style={{ fontSize: 10.5 }}>← 越遠越老</text>
        <text x={110} y={72} textAnchor="middle" style={{ fontSize: 11 }}>岩石圈</text>
        <text x={110} y={144} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800 }}>柱頭</text>
        <text x={124} y={208} style={{ fontSize: 11 }}>柱尾</text>
        <text x={30} y={226} style={{ fontSize: 10.5 }}>核幔邊界</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 5：柱狀節理分帶 ═════════════ */

export function ColumnarFig() {
  return (
    <Fig caption="一層厚岩流裡的柱狀節理。節理從上下兩個冷卻面往中間長，柱子垂直於等溫面（冷卻面）。底部從下往上慢慢冷 → 整齊的大柱子（柱列，colonnade）；上部有水從主裂隙灌進去、冷得快又不均勻 → 細小、彎曲、扇形的柱子（亂柱帶，entablature）。" source="課堂投影片 岩石學 5 p.11–17；Spry (1962)；Lamur et al. (2018)">
      <svg viewBox="0 0 600 300" className="fg-svg" role="img" aria-label="柱狀節理的分帶">
        <Marks p="cj" />
        <rect x={30} y={20} width={260} height={26} fill={C.rose} fillOpacity={0.25} stroke={INK} strokeOpacity={0.4} />
        {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={40 + i * 16} cy={28 + (i % 3) * 5} r={3} fill="none" stroke={INK} strokeOpacity={0.6} />)}
        <rect x={30} y={46} width={260} height={40} fill={C.gold} fillOpacity={0.18} stroke={INK} strokeOpacity={0.4} />
        {Array.from({ length: 16 }, (_, i) => <line key={i} x1={38 + i * 16} x2={38 + i * 16} y1={46} y2={86} stroke={INK} strokeOpacity={0.6} />)}
        <rect x={30} y={86} width={260} height={100} fill={C.teal} fillOpacity={0.14} stroke={INK} strokeOpacity={0.4} />
        {[95, 225].map((c) => (
          <g key={c}>
            <line x1={c} x2={c} y1={46} y2={160} stroke={C.blue} strokeWidth={3} />
            {Array.from({ length: 7 }, (_, k) => (
              <g key={k} stroke={INK} strokeOpacity={0.6} fill="none">
                <path d={`M${c},${92 + k * 9} q20,${2 + k} 60,${22 + k * 2}`} />
                <path d={`M${c},${92 + k * 9} q-20,${2 + k} -60,${22 + k * 2}`} />
              </g>
            ))}
          </g>
        ))}
        <rect x={30} y={186} width={260} height={84} fill={C.gold} fillOpacity={0.28} stroke={INK} strokeOpacity={0.4} />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={44 + i * 30} x2={44 + i * 30} y1={190} y2={268} stroke={INK} strokeWidth={1.6} />)}
        <rect x={30} y={270} width={260} height={14} fill={C.navy} fillOpacity={0.3} stroke={INK} strokeOpacity={0.4} />
        <line x1={16} x2={16} y1={24} y2={110} stroke={C.orange} strokeWidth={2.4} markerEnd="url(#cj-o)" />
        <line x1={16} x2={16} y1={280} y2={196} stroke={C.orange} strokeWidth={2.4} markerEnd="url(#cj-o)" />
        <g style={{ fontSize: 12.5 }}>
          <text x={306} y={37}><tspan style={{ fontWeight: 800 }}>岩流頂</tspan>　氣孔多、角礫化</text>
          <text x={306} y={70}><tspan style={{ fontWeight: 800 }}>上柱列</tspan>　upper colonnade，多數岩流不發達</text>
          <text x={306} y={126}><tspan style={{ fontWeight: 800 }}>亂柱帶</tspan>　entablature：細小、彎曲、扇形</text>
          <text x={306} y={146} style={{ fontSize: 11.5 }}>藍色：主裂隙，水從這裡灌進去對流帶熱</text>
          <text x={306} y={224}><tspan style={{ fontWeight: 800 }}>下柱列</tspan>　lower colonnade：整齊大柱、鑿痕</text>
          <text x={306} y={282}><tspan style={{ fontWeight: 800 }}>岩流底</tspan>　枕狀、玻質碎屑、氣孔</text>
          <text x={306} y={178} style={{ fontSize: 11.5, fill: C.orange, fontWeight: 800 }}>橘箭頭：節理生長方向（冷 → 熱）</text>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 5：錐狀岩席與環狀岩脈 ═════════════ */

export function ConeRingFig() {
  return (
    <Fig caption="岩漿庫加壓或減壓，裂開的方式不同。加壓（膨脹）：裂隙垂直 σ₃，往下朝岩漿庫收斂 → 錐狀岩席（cone sheet），通常只有幾公尺厚。減壓（岩漿抽走）：頂板塊體沿陡峭的環狀裂隙下沉，岩漿填進空隙 → 環狀岩脈（ring dike），可以很厚、顆粒較粗，地表就是破火山口（caldera）。" source="Gill Fig. 4.6；課堂投影片 岩石學 5 p.25">
      <svg viewBox="0 0 620 250" className="fg-svg" role="img" aria-label="錐狀岩席與環狀岩脈">
        <Marks p="cr" />
        {/* 加壓 */}
        <text x={150} y={20} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900, fill: C.rose }}>加壓 → 錐狀岩席</text>
        <line x1={20} x2={280} y1={50} y2={50} stroke={INK} strokeWidth={2} />
        <path d="M90,236 Q94,160 150,156 Q206,160 210,236 z" fill={C.rose} fillOpacity={0.45} stroke={C.rose} />
        {[[112, 172, 34, 50], [126, 163, 74, 50], [174, 163, 226, 50], [188, 172, 266, 50]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={C.rose} strokeWidth={3} />)}
        <line x1={150} x2={150} y1={222} y2={182} stroke={INK} strokeWidth={5} markerEnd="url(#cr-k)" />
        <text x={150} y={136} textAnchor="middle" style={{ fontSize: 11 }}>往下收斂</text>
        {/* 減壓 */}
        <text x={465} y={20} textAnchor="middle" style={{ fontSize: 14, fontWeight: 900, fill: C.blue }}>減壓 → 環狀岩脈、破火山口</text>
        <path d="M330,50 L406,50 L406,74 L524,74 L524,50 L600,50" fill="none" stroke={INK} strokeWidth={2} />
        <path d="M398,236 Q404,172 465,168 Q526,172 532,236 z" fill={C.rose} fillOpacity={0.3} stroke={C.rose} />
        <path d="M406,50 L396,200 L384,204 L398,50 z" fill={C.blue} fillOpacity={0.75} />
        <path d="M524,50 L534,200 L546,204 L532,50 z" fill={C.blue} fillOpacity={0.75} />
        <line x1={465} x2={465} y1={90} y2={138} stroke={INK} strokeWidth={5} markerEnd="url(#cr-k)" />
        <text x={465} y={156} textAnchor="middle" style={{ fontSize: 11 }}>頂板塊體下沉</text>
        <text x={360} y={120} textAnchor="middle" style={{ fontSize: 11, fill: C.blue, fontWeight: 800 }}>往外陡傾</text>
        <text x={465} y={66} textAnchor="middle" style={{ fontSize: 11 }}>破火山口</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 岩石學 5：玄武岩四面體的底面（矽飽和度） ═════════════ */

export function SilicaSatFig() {
  const N: [number, number] = [60, 50], Q: [number, number] = [380, 50], O: [number, number] = [220, 290];
  const mid = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ab = mid(N, Q, 0.46), en = mid(O, Q, 0.3);
  return (
    <Fig caption="矽飽和度三角圖（玄武岩四面體從透輝石頂點往下看）。霞石＋SiO₂ → 鈉長石，橄欖石＋SiO₂ → 頑火輝石，所以鈉長石、頑火輝石就是「剛好飽和」的門檻。鈉長石–橄欖石線左邊：矽不飽和，標準礦物有霞石（鹼性玄武岩）。鈉長石–頑火輝石線右邊：矽過飽和，有石英（石英矽質玄武岩）。中間：矽飽和，ol＋en（橄欖石矽質玄武岩）。被線隔開的礦物不會同時出現在標準礦物裡：石英／橄欖石、頑火輝石／霞石、石英／霞石。" source="Yoder & Tilley (1962)；Gill Fig. 2.11；課堂投影片 岩石學 5 p.6">
      <svg viewBox="0 0 600 320" className="fg-svg" role="img" aria-label="矽飽和度三角圖">
        <polygon points={`${N} ${ab} ${O}`} fill={C.violet} fillOpacity={0.22} />
        <polygon points={`${ab} ${en} ${O}`} fill={C.sage} fillOpacity={0.3} />
        <polygon points={`${ab} ${Q} ${en}`} fill={C.blue} fillOpacity={0.22} />
        <polygon points={`${N} ${Q} ${O}`} fill="none" stroke={INK} strokeWidth={1.8} />
        <line x1={ab[0]} y1={ab[1]} x2={O[0]} y2={O[1]} stroke={C.rose} strokeWidth={2.6} />
        <line x1={ab[0]} y1={ab[1]} x2={en[0]} y2={en[1]} stroke={C.orange} strokeWidth={2.6} />
        {[[N, "霞石 ne", -10, "end"], [Q, "石英 q", 10, "start"], [O, "橄欖石 ol", 0, "middle"]].map(([p, s, dx, an]) => {
          const pp = p as [number, number];
          return <text key={s as string} x={pp[0] + (dx as number)} y={pp[1] + (s === "橄欖石 ol" ? 20 : -8)} textAnchor={an as "end"} style={{ fontSize: 13, fontWeight: 900 }}>{s as string}</text>;
        })}
        <circle cx={ab[0]} cy={ab[1]} r={5} fill={C.gold} stroke={INK} />
        <text x={ab[0]} y={ab[1] - 12} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 800 }}>鈉長石 ab</text>
        <circle cx={en[0]} cy={en[1]} r={5} fill={C.gold} stroke={INK} />
        <text x={en[0] + 12} y={en[1] + 12} style={{ fontSize: 12.5, fontWeight: 800 }}>頑火輝石 en</text>
        <text x={156} y={96} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800 }}>矽不飽和</text>
        <text x={158} y={114} textAnchor="middle" style={{ fontSize: 11 }}>鹼性玄武岩</text>
        <line x1={236} y1={212} x2={300} y2={272} stroke={INK} strokeOpacity={0.7} />
        <circle cx={236} cy={212} r={3} fill="currentColor" />
        <text x={304} y={278} style={{ fontSize: 12, fontWeight: 800 }}>矽飽和</text>
        <text x={304} y={295} style={{ fontSize: 11 }}>橄欖石矽質玄武岩</text>
        <text x={290} y={92} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800 }}>矽過飽和</text>
        <text x={290} y={110} textAnchor="middle" style={{ fontSize: 11 }}>石英矽質玄武岩</text>
        <g style={{ fontSize: 12.5 }}>
          <text x={408} y={130} style={{ fontWeight: 800 }}>兩條門檻反應</text>
          <text x={408} y={154}>ne + 2 q → ab</text>
          <text x={408} y={174} style={{ fontSize: 11 }}>NaAlSiO₄ + 2SiO₂</text>
          <text x={408} y={190} style={{ fontSize: 11 }}>→ NaAlSi₃O₈</text>
          <text x={408} y={216}>ol + q → 2 en</text>
          <text x={408} y={236} style={{ fontSize: 11 }}>Mg₂SiO₄ + SiO₂</text>
          <text x={408} y={252} style={{ fontSize: 11 }}>→ 2 MgSiO₃</text>
        </g>
      </svg>
    </Fig>
  );
}
