"use client";

import { useState } from "react";
import "./notes.css";
import { INK, C, fmt, halo, clamp, DEG, Marks, axis, poly, Frame, erf, interp } from "./ggKit";

// 113-1 普通地質（賴昱銘老師 L00–L08）的互動圖

/* ═════════════ L01：埃拉托斯特尼量地球 ═════════════ */

export function EratosthenesDemo() {
  const [ang, setAng] = useState(7.2);
  const [dist, setDist] = useState(800);
  const circ = (dist * 360) / ang;
  const rad = circ / (2 * Math.PI);
  const err = ((circ - 40075) / 40075) * 100;
  const W = 400, H = 280;
  const cx = 200, cy = 178, R = 100;
  const ex = 3; // 角度放大倍數（示意）
  const th = ang * ex * DEG;
  const S: [number, number] = [cx, cy - R];
  const A: [number, number] = [cx - R * Math.sin(th), cy - R * Math.cos(th)];
  const dir: [number, number] = [-Math.sin(th), -Math.cos(th)];
  const T: [number, number] = [A[0] + 30 * dir[0], A[1] + 30 * dir[1]];
  const hitY = cy - Math.sqrt(Math.max(0, R * R - (T[0] - cx) ** 2));
  const r1 = 26;
  const arcC = `M${cx},${cy - r1} A${r1},${r1} 0 0 0 ${cx - r1 * Math.sin(th)},${cy - r1 * Math.cos(th)}`;
  const r2 = 16;
  const arcT = `M${T[0]},${T[1] + r2} A${r2},${r2} 0 0 1 ${T[0] - dir[0] * r2},${T[1] - dir[1] * r2}`;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：用兩根竿子的影子量地球</b>
        <span>西元前約 240 年，埃拉托斯特尼（Eratosthenes）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="埃拉托斯特尼測量地球周長的幾何">
          <Marks p="er" />
          {Array.from({ length: 11 }, (_, i) => cx - 150 + i * 30).map((x) => {
            const inside = Math.abs(x - cx) < R;
            const y2 = inside ? cy - Math.sqrt(R * R - (x - cx) ** 2) : H;
            return <line key={x} x1={x} x2={x} y1={6} y2={y2} stroke={C.gold} strokeOpacity={0.45} strokeWidth={1.2} />;
          })}
          <text x={cx + 152} y={18} textAnchor="end" style={{ fontSize: 10, fill: C.gold, fontWeight: 700, ...halo }}>太陽光（平行）↓</text>
          <circle cx={cx} cy={cy} r={R} fill={C.teal} fillOpacity={0.1} stroke={INK} strokeWidth={1.4} />
          <line x1={cx} y1={cy} x2={S[0]} y2={S[1]} stroke={INK} strokeOpacity={0.6} strokeDasharray="4 3" />
          <line x1={cx} y1={cy} x2={A[0]} y2={A[1]} stroke={INK} strokeOpacity={0.6} strokeDasharray="4 3" />
          <path d={arcC} fill="none" stroke={C.rose} strokeWidth={2} />
          <text x={cx - 9} y={cy - r1 - 5} textAnchor="end" style={{ fontSize: 11, fontWeight: 800, fill: C.rose, ...halo }}>θ</text>
          {/* 賽伊尼：竿子沒有影子，井底照得到太陽 */}
          <line x1={S[0]} y1={S[1]} x2={S[0]} y2={S[1] - 30} stroke={INK} strokeWidth={3} />
          <text x={S[0] + 6} y={S[1] - 34} style={{ fontSize: 10, ...halo }}>賽伊尼（今亞斯文）：沒有影子</text>
          {/* 亞歷山卓 */}
          <line x1={A[0]} y1={A[1]} x2={T[0]} y2={T[1]} stroke={INK} strokeWidth={3} />
          <line x1={T[0]} y1={T[1]} x2={T[0]} y2={hitY} stroke={C.gold} strokeWidth={1.6} />
          <line x1={A[0]} y1={A[1]} x2={T[0]} y2={hitY} stroke={INK} strokeWidth={4} strokeOpacity={0.55} />
          <path d={arcT} fill="none" stroke={C.rose} strokeWidth={2} />
          <text x={T[0] - 36} y={T[1] - 8} textAnchor="end" style={{ fontSize: 10, ...halo }}>亞歷山卓：影子</text>
          <text x={T[0] + 6} y={T[1] + 12} style={{ fontSize: 11, fontWeight: 800, fill: C.rose, ...halo }}>θ</text>
          <text x={(S[0] + A[0]) / 2 - 4} y={Math.min(S[1], A[1]) - 40} textAnchor="middle" style={{ fontSize: 10, ...halo }}>d</text>
          <text x={cx} y={cy + 14} textAnchor="middle" style={{ fontSize: 10, ...halo }}>地心</text>
          <text x={8} y={H - 8} style={{ fontSize: 9, opacity: 0.7 }}>角度放大 {ex} 倍畫，方便看</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>亞歷山卓的影子角 θ</span><span>{fmt(ang, 1)}°</span></label>
            <input type="range" min={3} max={12} step={0.1} value={ang} onChange={(e) => setAng(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>兩城距離 d</span><span>{dist} km</span></label>
            <input type="range" min={500} max={1200} step={5} value={dist} onChange={(e) => setDist(+e.target.value)} />
          </div>
          <div className="ix-readout">
            周長 = d × 360° / θ = <b>{fmt(circ, 0)} km</b>
            <br />半徑 = 周長 / 2π = {fmt(rad, 0)} km
            <br />和現代值 40,075 km 差 <b>{err >= 0 ? "+" : ""}{fmt(err, 1)}%</b>
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setAng(7); setDist(800); }}>投影片（7°、800 km）</button>
            <button type="button" className="ix-btn" onClick={() => { setAng(7.2); setDist(787.5); }}>5000 斯塔德 × 157.5 m</button>
            <button type="button" className="ix-btn" onClick={() => { setAng(7.2); setDist(925); }}>5000 斯塔德 × 185 m</button>
          </div>
          <div className="ix-note">
            關鍵是太陽很遠、光線平行：竿子和光線的夾角 θ，等於兩地和地心連線的夾角（平行線的內錯角）。所以 θ 佔整圈 360° 的幾分之一，距離 d 就佔周長的幾分之一。誤差主要來自「斯塔德」到底多長沒有定論。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L02：地殼均衡 Airy vs Pratt ═════════════ */

export function IsostasyDemo() {
  const [mode, setMode] = useState<"airy" | "pratt">("airy");
  const [h, setH] = useState(4);
  const [rc, setRc] = useState(2.8);
  const [eroded, setEroded] = useState(0);
  const rm = 3.3, rw = 1.03, Hc = 30, D = 100, dO = 4.5;
  const cols = [
    { n: "海洋盆地", e: -dO },
    { n: "平原", e: 0 },
    { n: "丘陵", e: h / 2 },
    { n: "山", e: h },
  ];
  const W = 400, H = 330;
  const Y = (z: number) => 22 + (z + 10) * 2.55; // z：海平面以下的深度（km），往下為正
  const geo = cols.map((c) => {
    if (mode === "airy") {
      if (c.e < 0) {
        const bot = Hc - (-c.e * (rc - rw)) / (rm - rc);
        return { top: -c.e, bot, rho: rc };
      }
      return { top: -c.e, bot: Hc + (c.e * rc) / (rm - rc), rho: rc };
    }
    if (c.e < 0) return { top: -c.e, bot: D, rho: (rc * D - rw * -c.e) / (D - -c.e) };
    return { top: -c.e, bot: D, rho: (rc * D) / (D + c.e) };
  });
  const zc = mode === "airy" ? Math.max(...geo.map((g) => g.bot)) : D;
  const pres = geo.map((g, i) => {
    const water = cols[i].e < 0 ? rw * -cols[i].e : 0;
    return (water + g.rho * (g.bot - g.top) + rm * (zc - g.bot)) * 9.8; // MPa
  });
  const root = (h * rc) / (rm - rc);
  const drop = (rm - rc) / rm;
  const erode = () => {
    if (h <= 0.05) return;
    setH(Math.max(0, h - drop));
    setEroded(eroded + 1);
  };
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：為什麼山底下有「山根」</b>
        <span>地殼浮在地函上：Airy（密度固定、厚度變）vs Pratt（厚度固定、密度變）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="地殼均衡的兩種模型">
          <rect x={30} y={Y(0)} width={W - 34} height={Y(105) - Y(0)} fill={C.clay} fillOpacity={0.16} />
          <line x1={30} x2={W - 4} y1={Y(0)} y2={Y(0)} stroke={C.blue} strokeOpacity={0.6} strokeDasharray="3 3" />
          {[0, 20, 40, 60, 80, 100].map((z) => (
            <g key={z}>
              <line x1={26} x2={30} y1={Y(z)} y2={Y(z)} stroke={INK} />
              <text x={24} y={Y(z) + 3} textAnchor="end" style={{ fontSize: 9 }}>{z}</text>
            </g>
          ))}
          <text x={10} y={Y(50)} transform={`rotate(-90 10 ${Y(50)})`} textAnchor="middle" style={{ fontSize: 10 }}>深度（km）</text>
          {geo.map((g, i) => {
            const x = 40 + i * 89;
            const w = 80;
            const op = mode === "pratt" ? clamp(0.15 + (g.rho - 2.5) * 0.9, 0.12, 0.75) : 0.4;
            return (
              <g key={i}>
                {cols[i].e < 0 && <rect x={x} y={Y(0)} width={w} height={Y(g.top) - Y(0)} fill={C.blue} fillOpacity={0.35} />}
                <rect x={x} y={Y(g.top)} width={w} height={Y(g.bot) - Y(g.top)} fill={C.gold} fillOpacity={op} stroke={INK} strokeWidth={1.2} />
                <text x={x + w / 2} y={Y(g.top) + 13} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>{fmt(g.rho, 2)}</text>
                <text x={x + w / 2} y={Y(g.bot) + 12} textAnchor="middle" style={{ fontSize: 9, ...halo }}>{fmt(g.bot, 0)} km</text>
                <text x={x + w / 2} y={Y(Math.min(-cols[i].e, 0)) - (cols[i].e < 0 ? 15 : 5)} textAnchor="middle" style={{ fontSize: 10, ...halo }}>{cols[i].n}</text>
              </g>
            );
          })}
          <line x1={30} x2={W - 4} y1={Y(zc)} y2={Y(zc)} stroke={C.rose} strokeWidth={1.6} strokeDasharray="6 4" />
          <text x={36} y={Y(zc) + 13} style={{ fontSize: 9.5, fill: C.rose, fontWeight: 700, ...halo }}>補償面：每一柱壓力相同</text>
          <text x={36} y={Y(0) - 3} style={{ fontSize: 9, fill: C.blue, ...halo }}>海平面</text>
          <text x={W - 6} y={Y(100) + 14} textAnchor="end" style={{ fontSize: 9.5, ...halo }}>地函 ρₘ = 3.3</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            <button type="button" className="ix-btn" aria-pressed={mode === "airy"} onClick={() => setMode("airy")}>Airy 艾里</button>
            <button type="button" className="ix-btn" aria-pressed={mode === "pratt"} onClick={() => setMode("pratt")}>Pratt 普拉特</button>
          </div>
          <div className="ix-row">
            <label><span>山的高度 h</span><span>{fmt(h, 2)} km</span></label>
            <input type="range" min={0} max={9} step={0.1} value={h} onChange={(e) => { setH(+e.target.value); setEroded(0); }} />
          </div>
          <div className="ix-row">
            <label><span>地殼密度 ρ<sub>c</sub>（平原那一柱）</span><span>{fmt(rc, 2)} g/cm³</span></label>
            <input type="range" min={2.6} max={3.0} step={0.05} value={rc} onChange={(e) => setRc(+e.target.value)} />
          </div>
          <div className="ix-readout">
            {mode === "airy" ? (
              <>山根 r = h·ρ<sub>c</sub>/(ρₘ − ρ<sub>c</sub>) = <b>{fmt(root, 1)} km</b>（山高的 {fmt(rc / (rm - rc), 1)} 倍）<br />山下地殼總厚 = {fmt(Hc + h + root, 1)} km</>
            ) : (
              <>山那一柱的密度 = ρ<sub>c</sub>·D/(D + h) = <b>{fmt(geo[3].rho, 3)} g/cm³</b><br />海洋那一柱 = {fmt(geo[0].rho, 3)} g/cm³（D = 100 km）</>
            )}
            <br />補償面壓力（MPa）：{pres.map((p) => fmt(p, 0)).join("、")}
          </div>
          {mode === "airy" && (
            <div className="ix-btns">
              <button type="button" className="ix-btn" onClick={erode}>山頂侵蝕掉 1 km</button>
              {eroded > 0 && <span style={{ fontSize: 12 }}>已侵蝕 {eroded} km，山只矮了 {fmt(eroded * drop, 2)} km</span>}
            </div>
          )}
          <div className="ix-note">
            兩種模型的共同點：在某個深度（補償面）以下，每一柱上面壓的重量都一樣，就像冰塊浮在水上。Airy 用「厚度」平衡（山越高、根越深），Pratt 用「密度」平衡（山越高、岩石越輕）。真實的大陸山脈比較接近 Airy。按「侵蝕」看看：削掉山頂 1 km，山根會浮上來補回大約 85%，山只矮了 (ρₘ − ρ<sub>c</sub>)/ρₘ ≈ 15%。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L04：包溫反應系列（降溫） ═════════════ */

const BOWEN_L = [
  { n: "橄欖石", t0: 1250, t1: 1080 },
  { n: "輝石", t0: 1150, t1: 980 },
  { n: "角閃石", t0: 1010, t1: 860 },
  { n: "黑雲母", t0: 900, t1: 760 },
];
const BOWEN_B = [
  { n: "鉀長石", t0: 750, t1: 660, x: 150 },
  { n: "白雲母", t0: 730, t1: 640, x: 218 },
  { n: "石英", t0: 700, t1: 600, x: 286 },
];

export function BowenCoolDemo() {
  const [T, setT] = useState(1120);
  const W = 400, H = 320;
  const Y = (t: number) => 26 + ((1300 - t) / 700) * 268;
  const active = (t0: number, t1: number) => T <= t0 && T >= t1;
  const an = clamp(90 - (80 * (1250 - T)) / 490, 10, 90);
  const sio2 = interp([[600, 73], [700, 72], [800, 66], [900, 60], [1000, 55], [1100, 52], [1250, 50], [1300, 50]], T);
  const now = [...BOWEN_L, { n: `斜長石（An${fmt(an, 0)}）`, t0: 1250, t1: 760 }, ...BOWEN_B].filter((m) => active(m.t0, m.t1)).map((m) => m.n);
  const rock = T > 1100 ? "超基性～基性：橄欖岩、輝長岩（噴出是玄武岩）" : T > 950 ? "基性～中性：輝長岩→閃長岩（玄武岩→安山岩）" : T > 800 ? "中性：閃長岩（噴出是安山岩）" : "酸性（長英質）：花崗岩（噴出是流紋岩）";
  const bar = (n: string, t0: number, t1: number, x: number, w: number, key: string, fill: string) => {
    const on = active(t0, t1);
    const done = T < t1;
    return (
      <g key={key}>
        <rect x={x} y={Y(t0)} width={w} height={Y(t1) - Y(t0)} rx={6} fill={fill} fillOpacity={on ? 0.55 : done ? 0.18 : 0.04} stroke={INK} strokeOpacity={on ? 1 : 0.45} strokeDasharray={!on && !done ? "4 3" : undefined} />
        <text x={x + w / 2} y={(Y(t0) + Y(t1)) / 2 + 4} textAnchor="middle" style={{ fontSize: on ? 11.5 : 10.5, fontWeight: on ? 800 : 500, ...halo }}>{n}{done ? " ✓" : ""}</text>
      </g>
    );
  };
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：讓一鍋玄武岩質岩漿慢慢冷卻</b>
        <span>包溫反應系列（Bowen&apos;s reaction series）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="包溫反應系列">
          <Marks p="bw" />
          <defs>
            <linearGradient id="bw-pl" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={C.violet} />
              <stop offset="1" stopColor={C.sky} />
            </linearGradient>
          </defs>
          {[1300, 1200, 1100, 1000, 900, 800, 700, 600].map((t) => (
            <g key={t}>
              <line x1={36} x2={40} y1={Y(t)} y2={Y(t)} stroke={INK} />
              <text x={34} y={Y(t) + 3} textAnchor="end" style={{ fontSize: 9 }}>{t}</text>
            </g>
          ))}
          <line x1={40} x2={40} y1={Y(1300)} y2={Y(600)} stroke={INK} />
          <text x={10} y={Y(950)} transform={`rotate(-90 10 ${Y(950)})`} textAnchor="middle" style={{ fontSize: 10 }}>溫度（°C，示意）</text>
          <text x={146} y={16} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700 }}>不連續系列（鐵鎂礦物）</text>
          <text x={332} y={16} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700 }}>連續系列（斜長石）</text>
          {BOWEN_L.map((m, i) => bar(m.n, m.t0, m.t1, 56 + i * 40, 62, m.n, C.sage))}
          {BOWEN_L.slice(0, -1).map((m, i) => (
            <line key={`a${i}`} x1={100 + i * 40} y1={Y(m.t1) - 4} x2={112 + i * 40} y2={Y(BOWEN_L[i + 1].t0) + 4} stroke={INK} strokeOpacity={0.5} markerEnd="url(#bw-k)" />
          ))}
          <rect x={300} y={Y(1250)} width={64} height={Y(760) - Y(1250)} rx={6} fill="url(#bw-pl)" fillOpacity={active(1250, 760) ? 0.6 : 0.15} stroke={INK} />
          <text x={332} y={Y(1230)} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>富鈣</text>
          <text x={332} y={Y(780)} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>富鈉</text>
          <text x={332} y={Y(1000)} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: 800, ...halo }}>斜長石</text>
          {BOWEN_B.map((m) => bar(m.n, m.t0, m.t1, m.x, 62, m.n, C.rose))}
          <line x1={40} x2={W - 6} y1={Y(T)} y2={Y(T)} stroke={C.orange} strokeWidth={2} strokeDasharray="6 3" />
          <text x={W - 8} y={Y(T) - 4} textAnchor="end" style={{ fontSize: 10.5, fontWeight: 800, fill: C.orange, ...halo }}>{T} °C</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>岩漿溫度</span><span>{T} °C</span></label>
            <input type="range" min={600} max={1300} step={10} value={T} onChange={(e) => setT(+e.target.value)} style={{ direction: "rtl" }} />
          </div>
          <div className="ix-readout">
            正在結晶：<b>{now.length ? now.join("、") : "還沒開始結晶"}</b>
            <br />剩下的岩漿 SiO₂ ≈ <b>{fmt(sio2, 0)}%</b>
            <br />如果現在全部凝固：{rock}
          </div>
          <div className="ix-btns">
            {[1250, 1100, 950, 800, 650].map((t) => (
              <button key={t} type="button" className="ix-btn" onClick={() => setT(t)}>{t} °C</button>
            ))}
          </div>
          <div className="ix-note">
            滑桿往右是降溫。左支每一種礦物會和剩下的岩漿反應、變成下一種（橄欖石 + SiO₂ → 輝石…），所以叫「不連續」；右支斜長石的晶體結構不變，只是 Ca 慢慢被 Na 取代，所以叫「連續」。早結晶的礦物 SiO₂ 少，把 SiO₂ 留給岩漿，剩下的岩漿越來越酸。溫度是示意值，實際會隨壓力和水含量改變。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L04：火成岩怎麼命名（組織 × 成分） ═════════════ */

const MIN_ANCH = [0, 0.38, 0.7, 1];
const MINS: { n: string; v: number[]; c: string; o: number }[] = [
  { n: "石英", v: [30, 3, 0, 0], c: C.sky, o: 0.35 },
  { n: "鉀長石", v: [35, 7, 0, 0], c: C.rose, o: 0.35 },
  { n: "斜長石", v: [18, 55, 50, 0], c: C.gold, o: 0.4 },
  { n: "白雲母", v: [5, 0, 0, 0], c: C.teal, o: 0.3 },
  { n: "黑雲母", v: [8, 12, 0, 0], c: C.brown, o: 0.6 },
  { n: "角閃石", v: [4, 20, 5, 0], c: C.sage, o: 0.65 },
  { n: "輝石", v: [0, 3, 35, 30], c: C.violet, o: 0.5 },
  { n: "橄欖石", v: [0, 0, 10, 70], c: "#6f9b3c", o: 0.6 },
];
const minAt = (v: number[], s: number) => interp(MIN_ANCH.map((a, i) => [a, v[i]] as [number, number]), s);
const sio2At = (s: number) => interp([[0, 73], [0.38, 58], [0.7, 49], [1, 42]], s);
const TEX = ["粗粒（深成）", "細粒（噴出）", "斑狀", "玻璃質", "火山碎屑"] as const;

function igName(s: number, tex: (typeof TEX)[number]) {
  const si = sio2At(s);
  const k = si > 68 ? 0 : si > 63 ? 1 : si > 52 ? 2 : si > 45 ? 3 : 4;
  const deep = ["花崗岩", "花岡閃長岩", "閃長岩", "輝長岩", "橄欖岩"][k];
  const ext = ["流紋岩", "石英安山岩", "安山岩", "玄武岩", "科馬提岩（現在幾乎不噴）"][k];
  const grp = ["酸性（長英質）", "酸性～中性", "中性", "基性（鐵鎂質）", "超基性"][k];
  if (tex === "粗粒（深成）") return { name: deep, grp };
  if (tex === "細粒（噴出）") return { name: ext, grp };
  if (tex === "斑狀") return { name: k === 4 ? "（超基性很少有斑狀）" : `斑狀${ext}（斑晶 + 石基）`, grp };
  if (tex === "玻璃質") return { name: k <= 1 ? "黑曜岩；多氣孔的是浮石" : k <= 3 ? "玄武岩質玻璃；多氣孔的是火山渣" : "—", grp };
  return { name: "看顆粒大小：凝灰岩（火山灰、火山礫）、火山集塊岩（火山彈、火山塊）", grp };
}

export function IgneousNameDemo() {
  const [s, setS] = useState(0.1);
  const [tex, setTex] = useState<(typeof TEX)[number]>("粗粒（深成）");
  const W = 400, H = 300;
  const X = (v: number) => 44 + v * 346;
  const Yp = (p: number) => 250 - p * 2.05;
  const ss = Array.from({ length: 101 }, (_, i) => i / 100);
  const bands: { n: string; c: string; o: number; pts: string; lab: [number, number] | null }[] = [];
  const base = ss.map(() => 0);
  MINS.forEach((m) => {
    const top = ss.map((v, i) => base[i] + minAt(m.v, v));
    const pts: [number, number][] = [...ss.map((v, i) => [X(v), Yp(top[i])] as [number, number]), ...ss.map((v, i) => [X(v), Yp(base[i])] as [number, number]).reverse()];
    let bi = 0, bw = 0;
    ss.forEach((_, i) => { const w = top[i] - base[i]; if (w > bw) { bw = w; bi = i; } });
    bands.push({ n: m.n, c: m.c, o: m.o, pts: poly(pts), lab: bw > 7 ? [X(ss[bi]), Yp((top[bi] + base[bi]) / 2) + 4] : null });
    ss.forEach((_, i) => (base[i] = top[i]));
  });
  const here = MINS.map((m) => [m.n, minAt(m.v, s)] as [string, number]).filter(([, v]) => v >= 1);
  const ci = ["黑雲母", "角閃石", "輝石", "橄欖石"].reduce((t, n) => t + minAt(MINS.find((m) => m.n === n)!.v, s), 0);
  const nm = igName(s, tex);
  const groups: [number, number, string][] = [[0, 0.26, "酸性"], [0.26, 0.6, "中性"], [0.6, 0.89, "基性"], [0.89, 1, "超基"]];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：火成岩命名＝組織 × 礦物組成</b>
        <span>先判斷深成或噴出，再看礦物比例（投影片 L04 p.25 的礦物組成表）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="火成岩礦物組成表">
          {groups.map(([a, b, n]) => (
            <g key={n}>
              <line x1={X(a)} x2={X(a)} y1={22} y2={250} stroke={INK} strokeOpacity={0.25} />
              <text x={(X(a) + X(b)) / 2} y={18} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700 }}>{n}</text>
            </g>
          ))}
          {bands.map((b) => (
            <g key={b.n}>
              <polygon points={b.pts} fill={b.c} fillOpacity={b.o} stroke={INK} strokeOpacity={0.35} strokeWidth={0.6} />
              {b.lab && <text x={clamp(b.lab[0], X(0) + 22, X(1) - 24)} y={b.lab[1]} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700, ...halo }}>{b.n}</text>}
            </g>
          ))}
          {[0, 20, 40, 60, 80, 100].map((p) => (
            <text key={p} x={40} y={Yp(p) + 3} textAnchor="end" style={{ fontSize: 9 }}>{p}</text>
          ))}
          <text x={10} y={Yp(50)} transform={`rotate(-90 10 ${Yp(50)})`} textAnchor="middle" style={{ fontSize: 10 }}>體積 %</text>
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
            <text key={v} x={X(v)} y={264} textAnchor="middle" style={{ fontSize: 9 }}>{fmt(sio2At(v), 0)}</text>
          ))}
          <text x={X(0.5)} y={280} textAnchor="middle" style={{ fontSize: 10 }}>SiO₂（wt%）　淺色、Si·Na·K 多 ←　→ 深色、Ca·Mg·Fe 多</text>
          <line x1={X(s)} x2={X(s)} y1={22} y2={252} stroke={C.orange} strokeWidth={2.4} />
          <circle cx={X(s)} cy={252} r={4} fill={C.orange} />
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            {TEX.map((t) => (
              <button key={t} type="button" className="ix-btn" aria-pressed={tex === t} onClick={() => setTex(t)}>{t}</button>
            ))}
          </div>
          <div className="ix-row">
            <label><span>礦物組成（往右越基性）</span><span>SiO₂ ≈ {fmt(sio2At(s), 0)}%</span></label>
            <input type="range" min={0} max={1} step={0.01} value={s} onChange={(e) => setS(+e.target.value)} />
          </div>
          <div className="ix-readout">
            岩石名稱：<b>{nm.name}</b>（{nm.grp}）
            <br />色率（深色礦物）≈ {fmt(ci, 0)}%
            <br />{here.map(([n, v]) => `${n} ${fmt(v, 0)}%`).join("、")}
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setTex("細粒（噴出）"); setS(0.85); }}>投影片例題（細粒；橄欖石 40%、輝石 25%、斜長石 35%）</button>
          </div>
          <div className="ix-note">
            同一欄（同樣的礦物組成）上下各一個名字：慢慢冷卻的深成岩顆粒粗，噴到地表快速冷卻的顆粒細。花崗岩和流紋岩成分一樣、輝長岩和玄武岩成分一樣，差別只在冷卻速度。礦物比例是示意（教科書圖的大概值）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L05：粒徑 φ 與淘選度 ═════════════ */

function wentworth(phi: number) {
  if (phi < -8) return "巨礫（礫）";
  if (phi < -6) return "中礫（礫）";
  if (phi < -2) return "細礫（礫）";
  if (phi < -1) return "粒礫（礫）";
  if (phi < 0) return "極粗砂";
  if (phi < 1) return "粗砂";
  if (phi < 2) return "中砂";
  if (phi < 3) return "細砂";
  if (phi < 4) return "極細砂";
  if (phi < 8) return "粉砂";
  return "黏土";
}
function folk(sd: number) {
  if (sd < 0.35) return "淘選極佳";
  if (sd < 0.5) return "淘選良好";
  if (sd < 0.71) return "淘選中等偏好";
  if (sd < 1) return "淘選中等";
  if (sd < 2) return "淘選差";
  if (sd < 4) return "淘選很差";
  return "淘選極差";
}
const mm = (phi: number) => {
  const d = 2 ** -phi;
  return d >= 1 ? `${fmt(d, d >= 10 ? 0 : 1)} mm` : d >= 0.01 ? `${fmt(d, 3)} mm` : `${fmt(d * 1000, 1)} µm`;
};

export function GrainSizeDemo() {
  const [mu, setMu] = useState(2);
  const [sd, setSd] = useState(0.35);
  const W = 400, H = 290;
  const a = axis(46, W - 10, 260, 24, -8, 10, 0, 100);
  const cdf = (p: number) => 50 * (1 + erf((p - mu) / (sd * Math.SQRT2)));
  const ps = Array.from({ length: 181 }, (_, i) => -8 + i * 0.1);
  const bandsX: [number, number, string][] = [[-8, -1, "礫 Gravel"], [-1, 4, "砂 Sand"], [4, 8, "粉砂 Silt"], [8, 10, "黏土"]];
  const presets: [string, number, number][] = [
    ["海灘礫石", -5, 0.45],
    ["沙丘砂", 2, 0.3],
    ["河道砂", 1.2, 0.9],
    ["黃土", 5.5, 0.9],
    ["冰磧物", 1, 3.6],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：累積粒徑曲線，越陡淘選越好</b>
        <span>φ = −log₂(D / 1 mm)；平均 φ 與標準差 σ（Folk 淘選度）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="累積粒徑曲線">
          {bandsX.map(([p0, p1, n], i) => (
            <g key={n}>
              <rect x={a.X(p0)} y={a.y1} width={a.X(p1) - a.X(p0)} height={a.y0 - a.y1} fill={[C.brown, C.gold, C.sage, C.clay][i]} fillOpacity={0.1} />
              <text x={(a.X(p0) + a.X(p1)) / 2} y={a.y1 + 12} textAnchor="middle" style={{ fontSize: 9.5, fontWeight: 700 }}>{n}</text>
            </g>
          ))}
          <Frame a={a} xt={[-8, -6, -4, -2, 0, 2, 4, 6, 8, 10]} yt={[0, 20, 40, 60, 80, 100]} xl="φ（往右越細）" yl="累積重量 %" />
          <polyline points={poly(ps.map((p) => [a.X(p), a.Y(cdf(p))]))} fill="none" stroke={C.orange} strokeWidth={2.8} />
          <line x1={a.X(mu)} x2={a.X(mu)} y1={a.Y(0)} y2={a.Y(50)} stroke={C.orange} strokeDasharray="4 3" />
          <line x1={a.x0} x2={a.X(mu)} y1={a.Y(50)} y2={a.Y(50)} stroke={C.orange} strokeDasharray="4 3" />
          <text x={clamp(a.X(mu) + 5, a.x0 + 4, a.x1 - 70)} y={a.Y(50) - 5} style={{ fontSize: 10, fontWeight: 700, fill: C.orange, ...halo }}>中值 {mm(mu)}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>平均粒徑 φ</span><span>{fmt(mu, 1)}（{mm(mu)}）</span></label>
            <input type="range" min={-7} max={9} step={0.1} value={mu} onChange={(e) => setMu(+e.target.value)} />
          </div>
          <div className="ix-row">
            <label><span>分散程度 σ（φ 單位）</span><span>{fmt(sd, 2)}</span></label>
            <input type="range" min={0.2} max={4.5} step={0.05} value={sd} onChange={(e) => setSd(+e.target.value)} />
          </div>
          <div className="ix-readout">
            顆粒以 <b>{wentworth(mu)}</b> 為主，<b>{folk(sd)}</b>
            <br />九成的重量介於 {mm(mu + 1.645 * sd)} 到 {mm(mu - 1.645 * sd)}
          </div>
          <div className="ix-btns">
            {presets.map(([n, m, s]) => (
              <button key={n} type="button" className="ix-btn" onClick={() => { setMu(m); setSd(s); }}>{n}</button>
            ))}
          </div>
          <div className="ix-note">
            φ 每差 1，粒徑差 2 倍，所以從巨礫到黏土十幾個數量級可以畫在同一張圖上。搬運營力的速度很穩定（風吹沙丘、海浪來回洗）→ 只剩某一種大小 → 曲線陡、淘選好；冰川什麼都推著走、一次倒下 → 曲線緩、淘選極差。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L06：變質相與地溫梯度 ═════════════ */

type Pt = [number, number]; // (T °C, P kbar)
const FACIES: { n: string; c: string; p: Pt[]; l: Pt; s?: string }[] = [
  { n: "沸石相", c: C.sky, p: [[0, 0], [250, 0], [320, 6], [0, 6]], l: [120, 3.4] },
  { n: "藍色片岩相", c: C.blue, p: [[0, 6], [320, 6], [480, 11], [540, 16], [0, 16]], l: [170, 11.5] },
  { n: "綠色片岩相", c: C.sage, p: [[250, 0], [400, 0], [420, 2], [500, 3], [520, 9], [480, 11], [320, 6]], l: [405, 4.8] },
  { n: "角頁岩相", c: C.gold, p: [[400, 0], [1000, 0], [1000, 2], [420, 2]], l: [700, 1.2] },
  { n: "綠簾角閃岩相", c: C.teal, p: [[420, 2], [560, 2], [580, 9], [520, 9], [500, 3]], l: [543, 6.2], s: "綠簾" },
  { n: "角閃岩相", c: C.orange, p: [[560, 2], [750, 2], [800, 12], [600, 12], [580, 9]], l: [678, 7.4] },
  { n: "粒變岩相", c: C.rose, p: [[750, 2], [1000, 2], [1000, 13], [800, 12]], l: [890, 7.4] },
  { n: "榴輝岩相", c: C.violet, p: [[480, 11], [520, 9], [580, 9], [600, 12], [800, 12], [1000, 13], [1000, 16], [540, 16]], l: [770, 14.4] },
];
function inPoly(p: Pt, pts: Pt[]) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const KM_PER_KBAR = 3.3;

export function FaciesDemo() {
  const [g, setG] = useState(30);
  const W = 400, H = 320;
  const a = axis(46, W - 38, 30, 296, 0, 1000, 0, 16);
  const pMax = Math.min(16, 1000 / (g * KM_PER_KBAR));
  const seq: string[] = [];
  for (let i = 1; i <= 200; i++) {
    const P = (pMax * i) / 200;
    const T = g * KM_PER_KBAR * P;
    const f = FACIES.find((ff) => inPoly([T, P], ff.p));
    if (f && seq[seq.length - 1] !== f.n) seq.push(f.n);
  }
  const solidus: Pt[] = [[780, 0.5], [720, 1], [690, 2], [665, 4], [650, 7], [643, 10], [640, 16]];
  let meltZ = NaN;
  for (let i = 1; i < solidus.length; i++) {
    const [T0, P0] = solidus[i - 1];
    const [T1, P1] = solidus[i];
    const f0 = g * KM_PER_KBAR * P0 - T0;
    const f1 = g * KM_PER_KBAR * P1 - T1;
    if (f0 <= 0 && f1 >= 0) { meltZ = (P0 + ((P1 - P0) * -f0) / (f1 - f0)) * KM_PER_KBAR; break; }
  }
  const presets: [string, number][] = [["隱沒帶", 8], ["造山帶深處", 20], ["一般大陸", 30], ["岩漿弧下方", 45], ["岩體旁（接觸）", 90]];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：地溫梯度決定會碰到哪些變質相</b>
        <span>溫度–壓力圖上一條直線＝一種構造環境</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="變質相圖">
          {FACIES.map((f) => {
            const [cxp, cyp] = f.l;
            const on = seq.includes(f.n);
            return (
              <g key={f.n}>
                <polygon points={poly(f.p.map(([T, P]) => [a.X(T), a.Y(P)]))} fill={f.c} fillOpacity={on ? 0.34 : 0.12} stroke={INK} strokeOpacity={0.4} strokeWidth={0.8} />
                <text x={a.X(cxp)} y={a.Y(cyp) + 4} textAnchor="middle" style={{ fontSize: f.s ? 9 : 10.5, fontWeight: on ? 800 : 500, ...halo }}>{f.s ?? f.n}</text>
              </g>
            );
          })}
          <Frame a={a} xt={[0, 200, 400, 600, 800, 1000]} yt={[0, 4, 8, 12, 16]} xl="溫度（°C）" yl="壓力（kbar）" xTop />
          {[0, 4, 8, 12, 16].map((P) => (
            <text key={P} x={a.x1 + 4} y={a.Y(P) + 3} style={{ fontSize: 9 }}>{fmt(P * KM_PER_KBAR, 0)}</text>
          ))}
          <text x={a.x1 + 30} y={a.Y(8)} transform={`rotate(90 ${a.x1 + 30} ${a.Y(8)})`} textAnchor="middle" style={{ fontSize: 10 }}>深度（km）</text>
          <polyline points={poly(solidus.map(([T, P]) => [a.X(T), a.Y(P)]))} fill="none" stroke={C.rose} strokeWidth={2} strokeDasharray="5 3" />
          <text x={a.X(650) - 4} y={a.Y(14.8)} textAnchor="end" style={{ fontSize: 9, fill: C.rose, fontWeight: 700, ...halo }}>含水花崗岩開始熔融 →</text>
          <line x1={a.X(0)} y1={a.Y(0)} x2={a.X(g * KM_PER_KBAR * pMax)} y2={a.Y(pMax)} stroke={INK} strokeWidth={3} />
          <text x={a.X(g * KM_PER_KBAR * Math.min(1.4, pMax * 0.3)) + 8} y={a.Y(Math.min(1.4, pMax * 0.3)) + 4} style={{ fontSize: 10.5, fontWeight: 800, ...halo }}>{g} °C/km</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>地溫梯度</span><span>{g} °C/km</span></label>
            <input type="range" min={5} max={100} step={1} value={g} onChange={(e) => setG(+e.target.value)} />
          </div>
          <div className="ix-readout">
            由淺到深經過：<b>{seq.join(" → ")}</b>
            <br />{Number.isFinite(meltZ) ? <>約 {fmt(meltZ, 0)} km 深開始部分熔融（混合岩）</> : "這條梯度在 53 km 內碰不到熔融線"}
          </div>
          <div className="ix-btns">
            {presets.map(([n, v]) => (
              <button key={n} type="button" className="ix-btn" aria-pressed={g === v} onClick={() => setG(v)}>{n}</button>
            ))}
          </div>
          <div className="ix-note">
            1 kbar 約等於 3.3 km 深（投影片：淺部地壓梯度 0.3 kbar/km）。隱沒帶把冷的板塊快速帶到深處，溫度追不上壓力，走低溫高壓的藍色片岩→榴輝岩；造山帶走中間的綠色片岩→角閃岩→粒變岩（巴洛型）；岩體旁邊壓力低、溫度高，是角頁岩。相的邊界是漸變的，這張圖的界線是示意。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L07（實習 5）：位態的三種寫法 ═════════════ */

const pad2 = (v: number) => String(Math.round(v)).padStart(2, "0");
const pad3 = (v: number) => String(Math.round(v)).padStart(3, "0");
function quadStrike(az: number) {
  const a = ((Math.round(az) % 180) + 180) % 180;
  if (a === 0) return "N00°E（南北向）";
  if (a === 90) return "N90°E（東西向）";
  return a < 90 ? `N${pad2(a)}°E` : `N${pad2(180 - a)}°W`;
}
function quadDir(dd: number) {
  const d = ((Math.round(dd) % 360) + 360) % 360;
  if (d === 0) return "N";
  if (d === 90) return "E";
  if (d === 180) return "S";
  if (d === 270) return "W";
  return d < 90 ? "NE" : d < 180 ? "SE" : d < 270 ? "SW" : "NW";
}

export function AttitudeDemo() {
  const [dd, setDd] = useState(233);
  const [dip, setDip] = useState(5);
  const [given, setGiven] = useState("");
  const rhr = (dd - 90 + 360) % 360;
  const W = 400, H = 280;
  const cx = 140, cy = 140, R = 110;
  const pt = (az: number, r: number): [number, number] => [cx + r * Math.sin(az * DEG), cy - r * Math.cos(az * DEG)];
  const s1 = pt(rhr, R * 0.82);
  const s2 = pt(rhr + 180, R * 0.82);
  const tick = pt(dd, 26);
  const exam: [string, number, number][] = [
    ["(1) N37°W, 05°SW", 233, 5],
    ["(2) 63°, 089°(dd)", 89, 63],
    ["(3) S39°W, 05°SE", 129, 5],
    ["(4) 63°, 325°(dd)", 325, 63],
  ];
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：同一個層面的位態，三種寫法互換</b>
        <span>象限式、右手定則方位角式、傾角／傾向</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="走向與傾斜的地圖符號">
          <Marks p="at" />
          <circle cx={cx} cy={cy} r={R} fill={C.teal} fillOpacity={0.06} stroke={INK} strokeOpacity={0.6} />
          {Array.from({ length: 36 }, (_, i) => i * 10).map((az) => {
            const [x1, y1] = pt(az, R);
            const [x2, y2] = pt(az, R - (az % 90 === 0 ? 10 : 5));
            return <line key={az} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeOpacity={0.6} />;
          })}
          {[["N", 0], ["E", 90], ["S", 180], ["W", 270]].map(([n, az]) => {
            const [x, y] = pt(az as number, R + 12);
            return <text key={n as string} x={x} y={y + 4} textAnchor="middle" style={{ fontSize: 11, fontWeight: 800 }}>{n}</text>;
          })}
          <line x1={s2[0]} y1={s2[1]} x2={s1[0]} y2={s1[1]} stroke={INK} strokeWidth={3.2} markerEnd="url(#at-b)" />
          <line x1={cx} y1={cy} x2={tick[0]} y2={tick[1]} stroke={INK} strokeWidth={3.2} />
          <line x1={cx} y1={cy} x2={pt(dd, R * 0.7)[0]} y2={pt(dd, R * 0.7)[1]} stroke={C.orange} strokeWidth={1.8} strokeDasharray="5 3" markerEnd="url(#at-o)" />
          <text x={pt(dd, 40)[0]} y={pt(dd, 40)[1] + 4} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800, ...halo }}>{pad2(dip)}</text>
          <text x={s1[0]} y={s1[1] - 8} textAnchor="middle" style={{ fontSize: 9.5, fill: C.blue, fontWeight: 700, ...halo }}>走向 {pad3(rhr)}°</text>
          <text x={pt(dd, R * 0.72)[0]} y={pt(dd, R * 0.72)[1] + 14} textAnchor="middle" style={{ fontSize: 9.5, fill: C.orange, fontWeight: 700, ...halo }}>傾向 {pad3(dd)}°</text>
          {/* 小方塊：層面的傾斜 */}
          <g transform="translate(290,70)">
            <text x={45} y={-12} textAnchor="middle" style={{ fontSize: 10, fontWeight: 700 }}>沿傾向的剖面</text>
            <line x1={0} y1={0} x2={90} y2={0} stroke={INK} strokeOpacity={0.5} />
            <line x1={10} y1={0} x2={10 + 80 * Math.cos(dip * DEG)} y2={80 * Math.sin(dip * DEG) * 0.9} stroke={C.orange} strokeWidth={3} />
            <path d={`M40,0 A30,30 0 0 1 ${10 + 30 * Math.cos(dip * DEG)},${30 * Math.sin(dip * DEG) * 0.9}`} fill="none" stroke={INK} />
            <text x={48} y={14} style={{ fontSize: 10 }}>{dip}°</text>
          </g>
        </svg>
        <div className="ix-panel">
          <div className="ix-row">
            <label><span>傾向（往哪個方位往下傾）</span><span>{pad3(dd)}°</span></label>
            <input type="range" min={0} max={359} step={1} value={dd} onChange={(e) => { setDd(+e.target.value); setGiven(""); }} />
          </div>
          <div className="ix-row">
            <label><span>傾角</span><span>{pad2(dip)}°</span></label>
            <input type="range" min={0} max={90} step={1} value={dip} onChange={(e) => { setDip(+e.target.value); setGiven(""); }} />
          </div>
          <div className="ix-readout">
            {given && <>題目給的是：{given}<br /></>}
            ① 象限式（走向、傾角、傾斜象限）：<b>{quadStrike(rhr)}, {pad2(dip)}°{quadDir(dd)}</b>
            <br />② 右手定則（方位角、傾角）：<b>{pad3(rhr)}°, {pad2(dip)}°</b>
            <br />③ 傾角、傾向：<b>{pad2(dip)}°, {pad3(dd)}°</b>
          </div>
          <div className="ix-btns">
            {exam.map(([n, d, p]) => (
              <button key={n} type="button" className="ix-btn" onClick={() => { setDd(d); setDip(p); setGiven(n); }}>{n}</button>
            ))}
          </div>
          <div className="ix-note">
            右手定則：右手四指指向走向方位、大拇指往下比，就是層面往下傾的那一側，所以「走向 = 傾向 − 90°」。象限式的走向可以從北或從南起算（S39°W 和 N39°E 是同一條線），所以一定要再寫傾斜象限才不會有兩種答案。四個按鈕是期末考的位態轉換題。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ L08：判斷地質事件的先後（一步一步建出剖面） ═════════════ */

const SEQ = [
  "A 沉積：在海裡一層一層水平堆積（原始水平定律、疊置定律）",
  "A 受到擠壓：褶皺、變質（造山）",
  "B 花崗岩侵入，截切 A（截切關係：B 比 A 年輕）",
  "抬升出露、被侵蝕成平面：不整合面 C",
  "沉到海面下（或海水上升），在 C 上堆積 D（有海相化石）",
  "整套地層被傾斜、抬升",
  "再次侵蝕，削平傾斜的地層：交角不整合面 E",
  "在陸地環境堆積 F（有陸相化石）",
];

export function StratSequenceDemo() {
  const [step, setStep] = useState(1);
  const W = 400, H = 300;
  const yC = 168, yDtop = 108, yE = 136, yF = 92;
  const fold = step >= 2;
  const xs = Array.from({ length: 61 }, (_, i) => -120 + i * 11);
  const yA = (k: number, x: number) => 150 + k * 22 + (fold ? 20 * Math.sin((2 * Math.PI * x) / 150 + 0.9) : 0);
  const bandsA = Array.from({ length: 13 }, (_, k) => k);
  const tilt = step >= 6;
  const water = step === 1 || step === 5;
  const waterTop = step === 1 ? 128 : 84;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：一步一步建出這個剖面</b>
        <span>相對年代：疊置、原始水平、截切關係、不整合</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="地質事件排序剖面">
          <defs>
            <clipPath id="ss-c"><rect x={-300} y={yC} width={1000} height={600} /></clipPath>
            <clipPath id="ss-e"><rect x={-10} y={yE} width={420} height={400} /></clipPath>
          </defs>
          {water && <rect x={0} y={waterTop - 40} width={W} height={60} fill={C.blue} fillOpacity={0.18} />}
          <g clipPath={step >= 7 ? "url(#ss-e)" : undefined}>
            <g transform={tilt ? "translate(0,-22) rotate(-12 200 220)" : undefined}>
              <g clipPath={step >= 4 ? "url(#ss-c)" : undefined}>
                {bandsA.map((k) => (
                  <polygon key={k} points={poly([...xs.map((x) => [x, yA(k, x)] as [number, number]), ...xs.map((x) => [x, yA(k + 1, x)] as [number, number]).reverse()])} fill={k % 2 ? C.gold : C.brown} fillOpacity={fold ? 0.42 : 0.3} stroke={INK} strokeOpacity={0.25} strokeWidth={0.6} />
                ))}
                {step >= 3 && (
                  <g>
                    <path d="M138,460 C128,300 150,212 196,204 C246,196 262,250 262,460 Z" fill={C.rose} fillOpacity={0.55} stroke={INK} strokeWidth={1.2} />
                    {Array.from({ length: 34 }, (_, i) => (
                      <circle key={i} cx={160 + ((i * 37) % 90)} cy={222 + ((i * 53) % 120)} r={1.3} fill={INK} fillOpacity={0.5} />
                    ))}
                    <text x={200} y={250} textAnchor="middle" style={{ fontSize: 14, fontWeight: 800, ...halo }}>B</text>
                  </g>
                )}
                <text x={70} y={246} textAnchor="middle" style={{ fontSize: 14, fontWeight: 800, ...halo }}>A</text>
              </g>
              {step >= 4 && <line x1={-200} x2={600} y1={yC} y2={yC} stroke={C.rose} strokeWidth={2.6} />}
              {step >= 4 && <text x={330} y={yC + 14} style={{ fontSize: 13, fontWeight: 800, fill: C.rose, ...halo }}>C</text>}
              {step >= 5 && [0, 1, 2].map((k) => (
                <rect key={k} x={-200} y={yDtop + k * 20} width={800} height={20} fill={k % 2 ? C.sky : C.teal} fillOpacity={0.3} stroke={INK} strokeOpacity={0.3} strokeWidth={0.6} />
              ))}
              {step >= 5 && <text x={300} y={yDtop + 34} style={{ fontSize: 13, fontWeight: 800, ...halo }}>D</text>}
              {step >= 5 && <text x={90} y={yDtop + 15} style={{ fontSize: 11 }}>🐚</text>}
            </g>
          </g>
          {step >= 7 && <line x1={0} x2={W} y1={yE} y2={yE} stroke={C.orange} strokeWidth={2.6} />}
          {step >= 7 && <text x={14} y={yE - 5} style={{ fontSize: 13, fontWeight: 800, fill: C.orange, ...halo }}>E</text>}
          {step >= 8 && [0, 1].map((k) => (
            <rect key={k} x={0} y={yF + k * 22} width={W} height={22} fill={C.gold} fillOpacity={k ? 0.25 : 0.45} stroke={INK} strokeOpacity={0.3} strokeWidth={0.6} />
          ))}
          {step >= 8 && <text x={360} y={yF + 28} style={{ fontSize: 13, fontWeight: 800, ...halo }}>F</text>}
          {step >= 8 && <text x={60} y={yF + 16} style={{ fontSize: 11 }}>🌿</text>}
          <text x={8} y={16} style={{ fontSize: 11, fontWeight: 800 }}>第 {step} 步</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>◀ 上一步</button>
            <button type="button" className="ix-btn" onClick={() => setStep(Math.min(8, step + 1))} disabled={step === 8}>下一步 ▶</button>
            <button type="button" className="ix-btn" onClick={() => setStep(1)}>重來</button>
          </div>
          <ol style={{ fontSize: 12.5, lineHeight: 1.55, margin: "6px 0 0", paddingLeft: 20 }}>
            {SEQ.map((t, i) => (
              <li key={i} style={{ opacity: i + 1 <= step ? 1 : 0.35, fontWeight: i + 1 === step ? 800 : 400 }}>{t}</li>
            ))}
          </ol>
          <div className="ix-note">
            {step >= 4
              ? "C 這個面要分段看：上面的 D 蓋在花崗岩 B 上的那一段是非整合（沉積岩蓋在火成岩上），蓋在褶皺的 A 上的那一段是交角不整合。E 上下的地層夾一個角度，是交角不整合。"
              : "排序的規則：下面的比上面老（疊置）；地層原本是水平的，傾斜或彎曲代表之後被變形（原始水平）；切過別人的比被切的年輕（截切）；不整合代表一段侵蝕或沒有沉積的時間。"}
          </div>
        </div>
      </div>
    </figure>
  );
}
