"use client";

import { Fig } from "./Figs";
import "./notes.css";

// 地球化學期末：定年範圍、硼 pH 曲線、氦三端元。座標都在模組載入時用四則運算與 toFixed 算好，避免 hydration 不一致。
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9" };
const T = { fontSize: 13 } as const;
const B = { fontSize: 13, fontWeight: 800 } as const;
const f1 = (x: number) => Number(x.toFixed(1));

/* ═════════════ 定年方法的時間範圍（對數軸） ═════════════ */

const RANGES: { n: string; a: number; b: number; hl: number; k: keyof typeof C }[] = [
  { n: "²¹⁰Pb", a: 0.6, b: 2.18, hl: 1.35, k: "rose" },
  { n: "¹⁴C", a: 2.3, b: 4.7, hl: 3.76, k: "rose" },
  { n: "²³⁰Th", a: 0.6, b: 5.78, hl: 4.88, k: "teal" },
  { n: "²³⁴U 過剩", a: 5, b: 6.1, hl: 5.39, k: "rose" },
  { n: "K-Ar", a: 5, b: 9.66, hl: 9.1, k: "gold" },
  { n: "U-Pb 鋯石", a: 6, b: 9.66, hl: 9.65, k: "gold" },
  { n: "Pb-Pb", a: 8.7, b: 9.66, hl: 8.85, k: "gold" },
  { n: "Rb-Sr", a: 7, b: 9.66, hl: 10.69, k: "gold" },
  { n: "Sm-Nd", a: 8.5, b: 9.66, hl: 11.03, k: "gold" },
];
const DEC = ["1 年", "10", "100", "1 千", "1 萬", "10 萬", "百萬", "千萬", "1 億", "10 億", "100 億", "千億"];

export function DatingRangeFig() {
  const X = (l: number) => f1(92 + l * 47);
  return (
    <Fig
      caption="各定年法的適用範圍（橫條）和計時核種的半衰期（菱形）。橫軸是對數，一格 10 倍。紅＝看母核或過剩核種剩多少（衰減型），綠＝看離平衡多遠（趨近平衡型），黃＝看子核長出多少（累積型）。Rb-Sr、Sm-Nd 的半衰期比太陽系年齡還長，靠的是質譜儀能量到很小的子核增量。灰線是太陽系年齡 45.7 億年。"
      source="範圍依課堂投影片 L8–L10 與一般適用值整理（概略）"
    >
      <svg viewBox="0 0 660 330" className="fg-svg" role="img" aria-label="九種定年方法的適用時間範圍比較">
        {DEC.map((d, i) => (
          <g key={d}>
            <line x1={X(i)} x2={X(i)} y1={14} y2={292} stroke="currentColor" strokeOpacity={0.13} />
            <text x={X(i)} y={310} textAnchor="middle" style={{ fontSize: 11.5 }}>{d}</text>
          </g>
        ))}
        <line x1={X(9.66)} x2={X(9.66)} y1={14} y2={292} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
        {RANGES.map((r, i) => {
          const y = 30 + i * 30;
          return (
            <g key={r.n}>
              <text x={82} y={y + 5} textAnchor="end" style={B}>{r.n}</text>
              <rect x={X(r.a)} y={y - 8} width={f1((r.b - r.a) * 47)} height={16} rx={4} fill={C[r.k]} fillOpacity={0.6} />
              <path d={`M${X(r.hl)},${y - 8} l7,8 l-7,8 l-7,-8 z`} fill={C.violet} stroke="hsl(var(--card))" strokeWidth={1.5} />
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}

/* ═════════════ 硼：形式比例與 δ¹¹B 對 pH ═════════════ */

const DSW = 39.61, AL = 1.0272, PK = 8.6;
const PTS = Array.from({ length: 41 }, (_, i) => {
  const pH = 6.6 + i * 0.1;
  const h = Math.pow(10, PK - pH);
  const x4 = 1 / (1 + h), x3 = 1 - x4;
  const d4 = (DSW - 1000 * (AL - 1) * x3) / (x4 + AL * x3);
  return { pH, x4, d4, d3: AL * d4 + 1000 * (AL - 1) };
});

export function BoronPhFig() {
  const L = (p: number) => f1(48 + (p - 6.6) * 62), R = (p: number) => f1(378 + (p - 6.6) * 62);
  const yf = (v: number) => f1(228 - v * 196), yd = (v: number) => f1(228 - ((v - 10) / 60) * 196);
  const path = (X: (p: number) => number, g: (q: (typeof PTS)[number]) => number) => PTS.map((q, i) => `${i ? "L" : "M"}${X(q.pH)},${g(q)}`).join(" ");
  const axis = (X: (p: number) => number) => (
    <g>
      <line x1={X(6.6)} x2={X(10.6)} y1={228} y2={228} stroke="currentColor" />
      <line x1={X(6.6)} x2={X(6.6)} y1={28} y2={228} stroke="currentColor" />
      {[7, 8, 9, 10].map((p) => <text key={p} x={X(p)} y={245} textAnchor="middle" style={T}>{p}</text>)}
      <text x={X(8.6)} y={264} textAnchor="middle" style={B}>pH</text>
      <rect x={X(7.8)} y={28} width={f1(0.4 * 62)} height={200} fill={C.gold} fillOpacity={0.22} />
    </g>
  );
  return (
    <Fig
      caption="左：硼的兩種形式隨 pH 改變，pH = pK_B 時各半。右：兩種形式的 δ¹¹B 永遠差約 27‰，總和固定為海水 39.61‰；碳酸鹽記錄下面那條 B(OH)₄⁻，所以量 δ¹¹B 就能讀出 pH。黃色是現代海水與近期地質時代的範圍（7.8–8.2），在這裡曲線還有斜率，再低就變平、不靈敏。"
      source="用課堂投影片 p.25–26 的公式計算；α = 1.0272，pK_B = 8.60、δ¹¹B 海水 39.61‰ 為補充值"
    >
      <svg viewBox="0 0 660 274" className="fg-svg" role="img" aria-label="硼酸與硼酸根的比例和同位素組成對 pH 作圖">
        <text x={48} y={16} style={B}>比例</text>
        {axis(L)}
        {[0, 0.5, 1].map((v) => <text key={v} x={42} y={yf(v) + 4} textAnchor="end" style={T}>{v}</text>)}
        <path d={path(L, (q) => yf(1 - q.x4))} fill="none" stroke={C.orange} strokeWidth={2.6} />
        <path d={path(L, (q) => yf(q.x4))} fill="none" stroke={C.teal} strokeWidth={2.6} />
        <text x={58} y={58} style={{ ...B, fill: C.orange }}>B(OH)₃</text>
        <text x={290} y={58} textAnchor="end" style={{ ...B, fill: C.teal }}>B(OH)₄⁻</text>
        <text x={378} y={16} style={B}>δ¹¹B（‰）</text>
        {axis(R)}
        {[10, 30, 50, 70].map((v) => <text key={v} x={372} y={yd(v) + 4} textAnchor="end" style={T}>{v}</text>)}
        <line x1={R(6.6)} x2={R(10.6)} y1={yd(DSW)} y2={yd(DSW)} stroke="currentColor" strokeDasharray="5 4" strokeOpacity={0.7} />
        <path d={path(R, (q) => yd(q.d3))} fill="none" stroke={C.orange} strokeWidth={2.6} />
        <path d={path(R, (q) => yd(q.d4))} fill="none" stroke={C.teal} strokeWidth={2.6} />
        <text x={500} y={52} textAnchor="end" style={{ ...B, fill: C.orange }}>B(OH)₃</text>
        <text x={622} y={122} textAnchor="end" style={T}>海水</text>
        <text x={612} y={196} textAnchor="end" style={{ ...B, fill: C.teal }}>B(OH)₄⁻＝碳酸鹽</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 氦三端元 ═════════════ */

export function HeMixFig() {
  const X = (r: number) => f1(70 + r * 62), Y = (n: number) => f1(262 - (n / 3.145) * 220);
  const ends = { M: [8, 0.001], C: [0.02, 0.001], A: [1, 3.145] } as const;
  const mix = (m: number, a: number) => {
    const c = 1 - m - a;
    return [X(m * 8 + c * 0.02 + a), Y(m * 0.001 + c * 0.001 + a * 3.145)];
  };
  const line = (p: number[], q: number[], k: string) => <line key={k} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="currentColor" strokeOpacity={0.28} />;
  const smp = [{ n: "例題（地函 85%）", r: 6.8, h: 10, k: C.orange, lx: 506, ly: 214 }, { n: "換你算（地函 68%）", r: 5.6, h: 2, k: C.rose, lx: 436, ly: 172 }];
  return (
    <Fig
      caption="氦的三端元混合圖。M 地函、C 地殼、A 空氣。兩軸的分母都是 ⁴He，所以混合線是直線，樣品落在三角形裡。往右＝地函氦多，往上＝混入空氣多。細線是地函比例 20、40、60、80%。大屯火山的噴氣大多落在 60% 線右側的底部。"
      source="端元值：課堂投影片（傅慶州）p.16；公式 Sano & Wakita (1985)"
    >
      <svg viewBox="0 0 640 316" className="fg-svg" role="img" aria-label="氦同位素三端元混合三角圖">
        <path d={`M${X(ends.M[0])},${Y(ends.M[1])} L${X(ends.C[0])},${Y(ends.C[1])} L${X(ends.A[0])},${Y(ends.A[1])} z`} fill={C.gold} fillOpacity={0.12} stroke="currentColor" strokeWidth={1.8} />
        {[0.2, 0.4, 0.6, 0.8].map((m) => line(mix(m, 0), mix(m, 1 - m), `m${m}`))}
        {[0.2, 0.4, 0.6, 0.8].map((m) => <text key={m} x={mix(m, 0)[0]} y={280} textAnchor="middle" style={{ fontSize: 12 }}>{m * 100}%</text>)}
        <text x={X(8)} y={280} textAnchor="middle" style={B}>M 地函（8 Ra）</text>
        <text x={X(0) - 6} y={280} textAnchor="end" style={B}>C 地殼</text>
        <text x={X(1) + 12} y={Y(3.145) + 4} style={B}>A 空氣（1 Ra）</text>
        {smp.map((s) => (
          <g key={s.n}>
            <line x1={X(s.r)} y1={Y(1 / s.h)} x2={s.lx - 3} y2={s.ly - 2} stroke={s.k} strokeWidth={1.4} />
            <circle cx={X(s.r)} cy={Y(1 / s.h)} r={6} fill={s.k} />
            <text x={s.lx} y={s.ly} style={{ ...B, fill: s.k }}>{s.n}</text>
          </g>
        ))}
        <text x={X(4)} y={304} textAnchor="middle" style={B}>³He/⁴He →（底邊標的是地函比例）</text>
        <text x={22} y={150} textAnchor="middle" transform="rotate(-90 22 150)" style={B}>²⁰Ne/⁴He →</text>
      </svg>
    </Fig>
  );
}
