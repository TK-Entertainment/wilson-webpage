"use client";

import { Fig } from "./Figs";
import "./notes.css";

// 地球物質期末：變質相 P–T 圖、隱沒帶–島弧剖面
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9", green: "#4fa36b" };
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3.5, strokeLinejoin: "round" as const };
const r1 = (x: number) => Math.round(x * 10) / 10;

/* ═════════════ 變質相、相系列、Al₂SiO₅ ═════════════ */

export function MetFaciesFig() {
  const X0 = 64, X1 = 548, Y0 = 34, Y1 = 394; // T 0–1000 °C、P 0–3.2 GPa（往下增加）
  const X = (t: number) => r1(X0 + (t / 1000) * (X1 - X0));
  const Y = (p: number) => r1(Y0 + (p / 3.2) * (Y1 - Y0));
  const poly = (pts: [number, number][]) => pts.map(([t, p]) => `${X(t)},${Y(p)}`).join(" ");
  const facies: { pts: [number, number][]; col: string; name: string; at: [number, number]; size?: number }[] = [
    { pts: [[80, 0], [230, 0], [230, 0.35], [80, 0.35]], col: C.gold, name: "沸石", at: [155, 0.2] },
    { pts: [[230, 0], [300, 0], [300, 0.15], [320, 0.15], [320, 0.55], [230, 0.5]], col: C.orange, name: "PP", at: [276, 0.36] },
    { pts: [[300, 0], [1000, 0], [1000, 0.15], [300, 0.15]], col: C.rose, name: "角頁岩相（接觸變質）", at: [650, 0.1], size: 11.5 },
    { pts: [[320, 0.15], [500, 0.15], [500, 0.9], [440, 0.95], [320, 0.6]], col: C.green, name: "綠色片岩", at: [410, 0.5] },
    { pts: [[500, 0.15], [720, 0.15], [720, 1.25], [520, 1.25], [500, 1.2]], col: C.teal, name: "角閃岩", at: [610, 0.85] },
    { pts: [[720, 0.15], [1000, 0.15], [1000, 1.35], [720, 1.25]], col: C.orange, name: "麻粒岩", at: [865, 0.85] },
    { pts: [[150, 0.5], [230, 0.5], [320, 0.6], [440, 0.95], [500, 1.2], [470, 1.6], [330, 2.0], [150, 1.3]], col: C.blue, name: "藍片岩", at: [310, 1.3] },
    { pts: [[500, 1.2], [520, 1.25], [720, 1.25], [1000, 1.35], [1000, 3.2], [520, 3.2], [330, 2.0], [470, 1.6]], col: C.violet, name: "榴輝岩", at: [720, 2.0] },
  ];
  // 三種相系列（地溫梯度，深度 = P × 36.4 km/GPa）
  const series = [
    { g: 60, col: C.rose, lab: "低壓高溫（接觸）", pEnd: 0.42 },
    { g: 25, col: C.teal, lab: "中壓（巴羅型）", pEnd: 1.05 },
    { g: 8, col: C.blue, lab: "高壓低溫（隱沒帶）", pEnd: 3.1 },
  ];
  const tp: [number, number] = [501, 0.376];
  return (
    <Fig
      caption="變質相（metamorphic facies）：同一個溫壓範圍內，不同原岩各自長出固定的礦物組合；相名取自玄武岩在那個條件下的手標本樣子（綠色片岩＝綠泥石＋陽起石＋綠簾石＋鈉長石、角閃岩＝角閃石＋斜長石、麻粒岩＝輝石＋斜長石的粒狀岩、藍片岩＝藍閃石、榴輝岩＝綠輝石＋石榴子石）。壓力往下增加、右軸換成深度（1 GPa ≈ 36 km，用 ρ = 2800 kg/m³）。三條線是三種相系列：接觸變質（低壓高溫）、造山帶的巴羅型（中壓）、隱沒帶（高壓低溫，藍片岩 → 榴輝岩）。紫色虛線是 Al₂SiO₅ 三相（紅柱石低壓、藍晶石高壓、矽線石高溫），三相點約 0.38 GPa、500 °C（約 14 km）。PP＝葡萄石–綠纖石相。邊界都是示意，水活度 < 1 時會往低溫移。"
      source="課堂投影片 岩石學 14 p.13–24（Klein & Philpotts Fig. 15.3–15.4）；Holdaway (1971)"
    >
      <svg viewBox="0 0 640 432" className="fg-svg" role="img" aria-label="變質相溫壓圖、三種相系列與 Al2SiO5 相圖">
        <defs>
          <clipPath id="mf-clip"><rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} /></clipPath>
        </defs>
        <g clipPath="url(#mf-clip)">
          {facies.map((f) => (
            <polygon key={f.name} points={poly(f.pts)} fill={f.col} fillOpacity={0.18} stroke={f.col} strokeOpacity={0.7} strokeWidth={1.2} />
          ))}
          {/* 柯石英 UHP */}
          <line x1={X(380)} y1={Y(2.55)} x2={X(1000)} y2={Y(3.05)} stroke={INK} strokeDasharray="5 4" strokeOpacity={0.7} />
          {/* 濕花岡岩固相線 */}
          <path d={`M${X(760)},${Y(0.15)} Q${X(650)},${Y(0.4)} ${X(660)},${Y(1.3)}`} fill="none" stroke={C.rose} strokeWidth={1.6} strokeDasharray="3 3" />
          {/* 相系列 */}
          {series.map((s) => (
            <line key={s.g} x1={X(0)} y1={Y(0)} x2={X(s.g * 36.4 * s.pEnd)} y2={Y(s.pEnd)} stroke={s.col} strokeWidth={3} strokeLinecap="round" />
          ))}
          {/* Al2SiO5 */}
          <line x1={X(tp[0])} y1={Y(tp[1])} x2={X(250)} y2={Y(0.126)} stroke={C.violet} strokeWidth={2} strokeDasharray="6 3" />
          <line x1={X(tp[0])} y1={Y(tp[1])} x2={X(850)} y2={Y(1.074)} stroke={C.violet} strokeWidth={2} strokeDasharray="6 3" />
          <line x1={X(tp[0])} y1={Y(tp[1])} x2={X(760)} y2={Y(0)} stroke={C.violet} strokeWidth={2} strokeDasharray="6 3" />
          <circle cx={X(tp[0])} cy={Y(tp[1])} r={4} fill={C.violet} />
        </g>
        {facies.map((f) => (
          <text key={f.name} x={X(f.at[0])} y={Y(f.at[1])} textAnchor="middle" style={{ fontSize: f.size ?? 13, fontWeight: 800, ...halo }}>{f.name}</text>
        ))}
        <text x={X(560)} y={Y(0.27)} textAnchor="middle" style={{ fontSize: 11, fill: C.violet, fontWeight: 700, ...halo }}>紅柱石</text>
        <text x={X(395)} y={Y(0.3)} textAnchor="middle" style={{ fontSize: 11, fill: C.violet, fontWeight: 700, ...halo }}>藍晶石</text>
        <text x={X(690)} y={Y(0.47)} textAnchor="middle" style={{ fontSize: 11, fill: C.violet, fontWeight: 700, ...halo }}>矽線石</text>
        <text x={X(990)} y={Y(2.92)} textAnchor="end" style={{ fontSize: 11, ...halo }}>柯石英（超高壓 UHP）↓</text>
        <text x={X(668)} y={Y(1.45)} textAnchor="start" style={{ fontSize: 11, fill: C.rose, ...halo }}>濕花岡岩固相線（混合岩）</text>
        {series.map((s, i) => {
          const tEnd = s.g * 36.4 * s.pEnd;
          const lx = i === 0 ? X(tEnd) - 4 : i === 1 ? X(tEnd) - 6 : X(tEnd) - 8;
          const ly = i === 0 ? Y(s.pEnd) + 16 : i === 1 ? Y(s.pEnd) + 16 : Y(s.pEnd) - 6;
          return <text key={s.g} x={lx} y={ly} textAnchor="end" style={{ fontSize: 12, fontWeight: 800, fill: s.col, ...halo }}>{`${s.lab} ${s.g} °C/km`}</text>;
        })}
        {/* 軸 */}
        <rect x={X0} y={Y0} width={X1 - X0} height={Y1 - Y0} fill="none" stroke={INK} strokeWidth={1.3} />
        {[0, 200, 400, 600, 800, 1000].map((t) => (
          <g key={t}>
            <line x1={X(t)} x2={X(t)} y1={Y0} y2={Y0 - 5} stroke={INK} />
            <text x={X(t)} y={Y0 - 9} textAnchor="middle" style={{ fontSize: 11.5 }}>{t}</text>
          </g>
        ))}
        <text x={(X0 + X1) / 2} y={14} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700 }}>溫度 T（°C）</text>
        {[0, 0.5, 1, 1.5, 2, 2.5, 3].map((p) => (
          <g key={p}>
            <line x1={X0 - 5} x2={X0} y1={Y(p)} y2={Y(p)} stroke={INK} />
            <text x={X0 - 8} y={Y(p) + 4} textAnchor="end" style={{ fontSize: 11.5 }}>{p}</text>
          </g>
        ))}
        {[0, 20, 40, 60, 80, 100].map((z) => (
          <g key={z}>
            <line x1={X1} x2={X1 + 5} y1={Y(z / 36.4)} y2={Y(z / 36.4)} stroke={INK} />
            <text x={X1 + 8} y={Y(z / 36.4) + 4} style={{ fontSize: 11.5 }}>{z}</text>
          </g>
        ))}
        <text transform={`translate(18,${(Y0 + Y1) / 2}) rotate(-90)`} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700 }}>壓力 P（GPa）</text>
        <text transform={`translate(${X1 + 44},${(Y0 + Y1) / 2}) rotate(90)`} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700 }}>深度（km）</text>
        <text x={X(30)} y={Y(3.05)} style={{ fontSize: 11, opacity: 0.75 }}>地球上沒有這麼冷的地方</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 隱沒帶–島弧剖面 ═════════════ */

export function ArcSectionFig() {
  const yS = (x: number) => 64 + 0.7 * (x - 170); // 隱沒板塊頂面（傾角約 35°）
  const zY = (km: number) => 40 + km * 1.2; // 深度 → y
  const xAt = (km: number) => r1(170 + (zY(km) - 64) / 0.7); // 板塊頂面到某深度的 x
  const dots = (off: number) =>
    Array.from({ length: 11 }, (_, i) => {
      const x = xAt(40) + i * 22;
      return <circle key={`${off}-${i}`} cx={x} cy={r1(yS(x) + off)} r={2.2} fill={C.gold} />;
    });
  return (
    <Fig
      caption="海洋板塊在海溝隱沒（隱沒角約 35°）。由海溝往陸側依序是：增積岩體（刮下來的沉積物、混同層）→ 弧前盆地 → 火山前緣（volcanic front，下方的隱沒板塊約在 100 km 深）→ 火山弧 → 弧後盆地（背弧擴張）。隱沒板塊在 80–150 km 脫水，水進入地函楔讓橄欖岩的固相線降低而熔融（加水熔融 flux melting）；角落流把熱的地函帶進來。和達–Benioff 帶的地震沿板塊分布，常是雙層。弧岩漿的 K₂O 由火山前緣往弧後遞增。外側（靠海溝）冷、高壓：藍片岩、榴輝岩；內側（火山弧下）熱、低壓：高溫變質帶 → 成對變質帶。"
      source="課堂投影片 岩石學 6.2 p.4–33（Gill 2010 Fig. 6.12；Stern 2002）；岩石學 14 p.32–33"
    >
      <svg viewBox="0 0 640 300" className="fg-svg" role="img" aria-label="隱沒帶與島弧系統剖面">
        <defs>
          <marker id="as-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: C.blue }} />
          </marker>
          <marker id="as-k" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: "currentColor" }} />
          </marker>
        </defs>
        {/* 海水 */}
        <path d="M0,40 L640,40 L640,46 L560,46 L540,52 L470,52 L455,44 L400,44 L380,40 L300,40 L280,50 L240,52 L200,52 L170,64 L150,52 L0,52 Z" fill={C.blue} fillOpacity={0.15} />
        <line x1={0} x2={640} y1={40} y2={40} stroke={C.blue} strokeWidth={1.2} />
        {/* 上覆板塊地殼 */}
        <path d="M172,64 L200,52 L240,52 L280,50 L300,40 L380,40 L400,44 L455,44 L470,52 L540,52 L560,46 L640,46 L640,82 L560,82 L505,70 L460,80 L172,80 Z" fill={INK} fillOpacity={0.1} stroke={INK} strokeOpacity={0.5} />
        {/* 隱沒板塊 */}
        <path d={`M0,52 L150,52 L170,64 L${xAt(200)},${zY(200)} L${xAt(200) - 70},${zY(200)} L120,108 L0,108 Z`} fill={C.teal} fillOpacity={0.18} stroke={C.teal} strokeWidth={1.6} />
        <line x1={0} x2={150} y1={56} y2={56} stroke={C.teal} strokeOpacity={0.6} />
        <line x1={20} x2={110} y1={84} y2={84} stroke={C.teal} strokeWidth={1.8} markerEnd="url(#as-k)" />
        <text x={16} y={100} style={{ fontSize: 11.5 }}>海洋岩石圈</text>
        {dots(4)}
        {dots(34)}
        {/* 增積岩體、弧前盆地 */}
        <path d="M172,64 L232,52 L232,72 Z" fill={C.gold} fillOpacity={0.45} stroke={C.gold} />
        <path d="M244,52 L290,50 L282,60 L250,60 Z" fill={C.orange} fillOpacity={0.35} stroke={C.orange} />
        {/* 地函楔熔融區與脫水箭頭 */}
        <ellipse cx={xAt(100) + 12} cy={zY(78)} rx={34} ry={18} fill={C.rose} fillOpacity={0.35} stroke={C.rose} strokeWidth={1.5} />
        {[80, 100, 120].map((km, i) => (
          <line key={km} x1={xAt(km) + 4} y1={zY(km) - 4} x2={xAt(km) + 10 + i * 4} y2={zY(km) - 34} stroke={C.blue} strokeWidth={1.8} markerEnd="url(#as-b)" />
        ))}
        {/* 岩漿上升與火山 */}
        <path d={`M${xAt(100) + 12},${zY(78) - 18} C${xAt(100) + 10},90 ${xAt(100) + 6},70 ${xAt(100) + 4},44`} fill="none" stroke={C.rose} strokeWidth={3} />
        <polygon points={`${xAt(100) - 10},44 ${xAt(100) + 4},28 ${xAt(100) + 18},44`} fill={C.rose} fillOpacity={0.7} />
        <polygon points={`${xAt(100) + 30},44 ${xAt(100) + 42},32 ${xAt(100) + 54},44`} fill={C.rose} fillOpacity={0.45} />
        {/* 角落流 */}
        <path d={`M600,170 C520,170 440,130 ${xAt(110) + 30},${zY(118)}`} fill="none" stroke={INK} strokeOpacity={0.55} strokeWidth={1.5} markerEnd="url(#as-k)" />
        <path d={`M${xAt(150) + 10},${zY(150) - 8} C470,250 560,240 610,215`} fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 3" />
        {/* 弧後盆地 */}
        <line x1={505} x2={505} y1={52} y2={78} stroke={C.rose} strokeWidth={2} />
        <line x1={490} x2={470} y1={60} y2={60} stroke={INK} strokeWidth={1.4} markerEnd="url(#as-k)" />
        <line x1={520} x2={540} y1={60} y2={60} stroke={INK} strokeWidth={1.4} markerEnd="url(#as-k)" />
        {/* 深度刻度 */}
        {[0, 50, 100, 150, 200].map((km) => (
          <g key={km}>
            <line x1={632} x2={640} y1={zY(km)} y2={zY(km)} stroke={INK} />
            <text x={628} y={zY(km) + 4} textAnchor="end" style={{ fontSize: 10.5, opacity: 0.8 }}>{km} km</text>
          </g>
        ))}
        <line x1={xAt(100)} x2={xAt(100)} y1={zY(100)} y2={46} stroke={INK} strokeDasharray="3 3" strokeOpacity={0.6} />
        {/* 標籤 */}
        <g style={{ fontSize: 11.5, fontWeight: 700 }}>
          <text x={150} y={30} textAnchor="middle" style={halo}>海溝</text>
          <line x1={160} x2={168} y1={33} y2={60} stroke={INK} strokeOpacity={0.6} />
          <text x={205} y={88} textAnchor="middle" style={{ fill: C.gold, ...halo }}>增積岩體</text>
          <text x={266} y={30} textAnchor="middle" style={{ fill: C.orange, ...halo }}>弧前盆地</text>
          <text x={xAt(100) + 4} y={20} textAnchor="middle" style={{ fill: C.rose, ...halo }}>火山前緣</text>
          <text x={xAt(100) + 60} y={22} textAnchor="start" style={{ fill: C.rose, ...halo }}>火山弧</text>
          <text x={505} y={30} textAnchor="middle" style={halo}>弧後盆地</text>
          <text x={xAt(100) + 52} y={zY(80)} style={{ fill: C.rose, ...halo }}>地函楔加水熔融</text>
          <text x={xAt(120) + 30} y={zY(132)} style={{ fill: C.blue, ...halo }}>板塊脫水</text>
          <text x={xAt(100) - 6} y={zY(104)} textAnchor="end" style={{ ...halo }}>板塊約 100 km 深</text>
          <text x={xAt(175) - 30} y={zY(190)} textAnchor="end" style={{ fill: C.gold, ...halo }}>和達–Benioff 帶（雙層地震）</text>
          <text x={560} y={150} textAnchor="middle" style={{ opacity: 0.8, ...halo }}>角落流</text>
          <text x={430} y={106} textAnchor="middle" style={{ fontWeight: 500, ...halo }}>K₂O 往弧後增加 →</text>
        </g>
      </svg>
    </Fig>
  );
}
