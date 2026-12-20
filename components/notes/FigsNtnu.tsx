"use client";

import type { ReactElement } from "react";
import { Fig } from "./Figs";
import "./notes.css";

// 師大構造地質期末：畫圖題的「標準答案圖」。考題都問左移／左剪，所以全部畫成左移（sinistral）。
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9" };
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3.5, strokeLinejoin: "round" as const };
const rad = (d: number) => (d * Math.PI) / 180;
// 三角函數的結果在 Node 和瀏覽器末位可能不同，四捨五入到 0.1 避免 hydration 不一致
const r1 = (x: number) => Math.round(x * 10) / 10;

function Arrow({ id, col }: { id: string; col: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" style={{ fill: col }} />
    </marker>
  );
}

/* ═════════════ 左移走滑斷層帶的伴生構造（每年必考） ═════════════ */

export function SinistralZoneFig() {
  const ox = 215, oy = 170;
  const seg = (deg: number, len: number, col: string, lab: string, w = 3, labR = 16) => {
    const a = rad(deg), dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    return (
      <g>
        <line x1={r1(ox - dx)} y1={r1(oy + dy)} x2={r1(ox + dx)} y2={r1(oy - dy)} stroke={col} strokeWidth={w} />
        <text x={r1(ox + (len + labR) * Math.cos(a))} y={r1(oy - (len + labR) * Math.sin(a) + 4)} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800, fill: col, ...halo }}>{lab}</text>
      </g>
    );
  };
  // 外側的主應力箭頭（沿某方位、朝內或朝外）
  const stressArrow = (deg: number, inward: boolean, col: string, lab: string) => {
    const a = rad(deg);
    const p = (d: number) => [r1(ox + d * Math.cos(a)), r1(oy - d * Math.sin(a))];
    const [ax, ay] = p(inward ? 178 : 140), [bx, by] = p(inward ? 140 : 178), [lx, ly] = p(194);
    return (
      <g>
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={col} strokeWidth={3} markerEnd="url(#sz-c)" style={{ color: col }} />
        <text x={lx} y={ly + 4} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800, fill: col }}>{lab}</text>
      </g>
    );
  };
  const step = (x: number, left: boolean) => {
    // 左階：西段在南、東段在北；右階相反。北盤往西、南盤往東。
    const yW = left ? 252 : 226, yE = left ? 226 : 252;
    return (
      <g>
        <text x={x + 45} y={186} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 800 }}>{left ? "左階＝釋放彎" : "右階＝束制彎"}</text>
        <line x1={x + 12} x2={x - 12 + 40} y1={206} y2={206} stroke={INK} strokeWidth={1.6} markerEnd="url(#sz-k)" />
        <line x1={x + 50} x2={x + 78} y1={272} y2={272} stroke={INK} strokeWidth={1.6} markerEnd="url(#sz-k)" />
        <ellipse cx={x + 45} cy={239} rx={17} ry={11} fill={left ? C.teal : C.gold} fillOpacity={0.35} stroke={left ? C.teal : C.gold} strokeWidth={1.5} />
        <line x1={x} x2={x + 58} y1={yW} y2={yW} stroke={C.rose} strokeWidth={3} />
        <line x1={x + 32} x2={x + 90} y1={yE} y2={yE} stroke={C.rose} strokeWidth={3} />
        <text x={x + 45} y={292} textAnchor="middle" style={{ fontSize: 11.5 }}>{left ? "拉張盆地、正斷層" : "擠壓隆起、逆斷層"}</text>
        <text x={x + 45} y={306} textAnchor="middle" style={{ fontSize: 11.5 }}>{left ? "負花狀構造" : "正花狀構造"}</text>
      </g>
    );
  };
  return (
    <Fig
      caption="左移（sinistral）走滑斷層帶，地圖俯視、斷層東西走向：北盤往西、南盤往東，剪動是逆時針。遠場 σ₁ 呈東北–西南（和斷層夾 45°）。從斷層逆時針量：R 剪裂 15°（左移、同向）、R′ 75°（右移、反向；R 和 R′ 的銳角平分線 ∥ σ₁）、P 剪裂在另一側 −15°（左移）；張裂、礦脈、正斷層 ∥ σ₁（45°）；雁行褶皺軸、逆斷層 ⊥ σ₁（135°）；應變橢圓長軸在 135°，隨應變逆時針轉向斷層。躍階：左移斷層左階是釋放彎（拉張），右階是束制彎（擠壓）。右移時整張圖左右鏡射。"
      source="課堂投影片 Lecture08 p.24、p.44–46；Fossen (2016) Fig. 2.17、9.x；van der Pluijm & Marshak"
    >
      <svg viewBox="0 0 640 332" className="fg-svg" role="img" aria-label="左移走滑斷層帶的伴生構造：R、R′、P 剪裂、張裂、褶皺、逆斷層與躍階">
        <defs>
          <Arrow id="sz-k" col="currentColor" />
          <marker id="sz-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" style={{ fill: "currentColor" }} />
          </marker>
        </defs>
        {/* 斷層帶 */}
        <rect x={15} y={90} width={400} height={160} fill={C.rose} fillOpacity={0.07} />
        <line x1={15} x2={415} y1={90} y2={90} stroke={INK} strokeWidth={2} />
        <line x1={15} x2={415} y1={250} y2={250} stroke={INK} strokeWidth={2} />
        <line x1={15} x2={415} y1={170} y2={170} stroke={INK} strokeOpacity={0.35} strokeDasharray="4 4" />
        <line x1={270} x2={170} y1={74} y2={74} stroke={INK} strokeWidth={2.2} markerEnd="url(#sz-k)" />
        <text x={280} y={78} style={{ fontSize: 12.5, fontWeight: 700 }}>北盤往西</text>
        <line x1={140} x2={230} y1={266} y2={266} stroke={INK} strokeWidth={2.2} markerEnd="url(#sz-k)" />
        <text x={238} y={270} style={{ fontSize: 12.5, fontWeight: 700 }}>南盤往東</text>
        <g style={{ fontSize: 13, fontWeight: 800 }}>
          <line x1={28} x2={28} y1={44} y2={20} stroke={INK} strokeWidth={1.6} markerEnd="url(#sz-k)" />
          <text x={36} y={36}>N</text>
        </g>
        {stressArrow(45, true, C.orange, "σ₁")}
        {stressArrow(225, true, C.orange, "σ₁")}
        {stressArrow(135, false, C.blue, "σ₃")}
        {stressArrow(315, false, C.blue, "σ₃")}
        {seg(135, 72, C.gold, "褶皺軸、逆斷層", 4, 10)}
        {seg(45, 66, C.teal, "T 張裂、正斷層", 4, 8)}
        {seg(-15, 120, C.blue, "P", 2.2)}
        {seg(75, 60, C.violet, "R′")}
        {seg(15, 150, C.rose, "R")}
        <g transform={`translate(${ox},${oy}) rotate(-135)`}>
          <ellipse rx={34} ry={13} fill={C.orange} fillOpacity={0.25} stroke={C.orange} strokeWidth={2} />
        </g>
        {/* 右側：角度表 */}
        <g style={{ fontSize: 12.5 }}>
          <text x={440} y={26} style={{ fontWeight: 800 }}>從斷層逆時針量</text>
          <text x={440} y={48}><tspan style={{ fill: C.rose, fontWeight: 800 }}>R</tspan>　15°　左移（同向）</text>
          <text x={440} y={68}><tspan style={{ fill: C.violet, fontWeight: 800 }}>R′</tspan>　75°　右移（反向）</text>
          <text x={440} y={88}><tspan style={{ fill: C.blue, fontWeight: 800 }}>P</tspan>　−15°　左移</text>
          <text x={440} y={108}><tspan style={{ fill: C.teal, fontWeight: 800 }}>張裂／脈、正斷層</tspan>　45°</text>
          <text x={440} y={128}><tspan style={{ fill: C.gold, fontWeight: 800 }}>褶皺軸、逆斷層</tspan>　135°</text>
          <text x={440} y={148}><tspan style={{ fill: C.orange, fontWeight: 800 }}>應變橢圓長軸</tspan>　135°</text>
        </g>
        {step(442, true)}
        {step(546, false)}
      </svg>
    </Fig>
  );
}

/* ═════════════ 左剪的韌性剪動指標（每年必考） ═════════════ */

export function SinistralIndicatorsFig() {
  const PW = 150, PH = 112, GX = 10, GY = 38;
  // 幾何先照右剪畫，再整組左右鏡射成左剪（文字不鏡射）
  const panel = (i: number, title: string, note: string, body: ReactElement) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 8 + col * (PW + GX), y = 8 + row * (PH + GY);
    return (
      <g key={i} transform={`translate(${x},${y})`}>
        <rect x={0} y={0} width={PW} height={PH} fill="none" stroke={INK} strokeOpacity={0.35} />
        <g transform={`translate(${PW},6) scale(-1,1)`}>{body}</g>
        <line x1={PW / 2 + 16} x2={PW / 2 - 16} y1={7} y2={7} stroke={C.blue} strokeWidth={2} markerEnd="url(#si-a)" />
        <line x1={PW / 2 - 16} x2={PW / 2 + 16} y1={PH - 5} y2={PH - 5} stroke={C.blue} strokeWidth={2} markerEnd="url(#si-a)" />
        <text x={PW / 2} y={PH + 16} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800 }}>{`${i + 1}. ${title}`}</text>
        <text x={PW / 2} y={PH + 31} textAnchor="middle" style={{ fontSize: 11, opacity: 0.85 }}>{note}</text>
      </g>
    );
  };
  const line = { stroke: INK, strokeWidth: 1.3, fill: "none" };
  const grey = { fill: INK, fillOpacity: 0.18, stroke: INK, strokeWidth: 1.2 };
  return (
    <Fig
      caption="左剪（sinistral，上盤往左、下盤往右，藍色箭頭）的九種剪動指標；考題要五種，前五種最穩。觀察面必須是 XZ 面（垂直葉理、平行伸張線理）。判讀原則：S 面、雲母魚、斜交晶粒的長軸都像應變橢圓長軸，和 C 面的銳角開口指向上盤移動方向；碎斑的尾巴被拖向剪動方向（σ 型階梯狀、δ 型繞過參考線）；書架式碎塊之間的滑動和整體相反；雁行脈垂直伸張方向。"
      source="課堂投影片（剪切帶）；Passchier & Trouw (2005)；Fossen (2016) Fig. 15.21、15.28、15.36"
    >
      <svg viewBox="0 0 486 458" className="fg-svg" role="img" aria-label="左剪的九種剪動指標">
        <defs>
          <Arrow id="si-a" col={C.blue} />
        </defs>
        {panel(0, "S–C 組構", "S 呈 \\，和 C 的銳角開口朝左", (
          <g>
            <line x1={6} x2={144} y1={22} y2={22} stroke={C.rose} strokeWidth={2} />
            <line x1={6} x2={144} y1={80} y2={80} stroke={C.rose} strokeWidth={2} />
            {[10, 40, 70, 100].map((x) => (
              <path key={x} d={`M${x},78 C${x + 16},78 ${x + 16},24 ${x + 38},24`} {...line} />
            ))}
          </g>
        ))}
        {panel(1, "C′ 剪切帶劈理", "C′ 呈低角度 /，同向錯移葉理", (
          <g>
            {[24, 38, 52, 66, 80].map((y) => {
              const xc = 30 + (y - 20) * 1.6;
              return <path key={y} d={`M6,${y - 6} L${xc - 12},${y - 6} C${xc - 2},${y - 6} ${xc + 2},${y + 6} ${xc + 12},${y + 6} L144,${y + 6}`} {...line} />;
            })}
            <line x1={26} y1={18} x2={130} y2={84} stroke={C.rose} strokeWidth={2} />
          </g>
        ))}
        {panel(2, "σ 型碎斑", "左尾高、右尾低（階梯狀）", (
          <g>
            <line x1={6} x2={144} y1={52} y2={52} stroke={INK} strokeDasharray="3 3" strokeOpacity={0.5} />
            <path d="M75,58 C60,60 40,64 6,64 L6,60 C40,58 58,55 66,52 Z" {...grey} />
            <path d="M75,44 C90,42 110,40 144,40 L144,44 C110,46 92,49 84,52 Z" {...grey} />
            <circle cx={75} cy={51} r={13} fill="hsl(var(--card))" stroke={INK} strokeWidth={1.5} />
          </g>
        ))}
        {panel(3, "δ 型碎斑", "尾巴繞過碎斑、穿過參考線", (
          <g>
            <line x1={6} x2={144} y1={52} y2={52} stroke={INK} strokeDasharray="3 3" strokeOpacity={0.5} />
            <path d="M75,64 C100,68 98,40 144,38" fill="none" stroke={INK} strokeWidth={3} strokeOpacity={0.55} />
            <path d="M75,38 C50,34 52,62 6,66" fill="none" stroke={INK} strokeWidth={3} strokeOpacity={0.55} />
            <circle cx={75} cy={51} r={12} fill="hsl(var(--card))" stroke={INK} strokeWidth={1.5} />
          </g>
        ))}
        {panel(4, "雲母魚", "魚身往左上翹（\\），像 S 面", (
          <g>
            <line x1={6} x2={144} y1={22} y2={22} stroke={C.rose} strokeWidth={1.5} />
            <line x1={6} x2={144} y1={82} y2={82} stroke={C.rose} strokeWidth={1.5} />
            {[[35, 40], [95, 46], [55, 66], [115, 64]].map(([x, y], k) => (
              <path key={k} d="M-20,4 L12,-6 L22,-4 L-12,6 Z" transform={`translate(${x},${y}) rotate(-14)`} fill={C.teal} fillOpacity={0.6} stroke={C.teal} />
            ))}
          </g>
        ))}
        {panel(5, "斜交晶粒組構", "石英長軸呈 \\，和 C 斜交", (
          <g>
            <line x1={6} x2={144} y1={22} y2={22} stroke={C.rose} strokeWidth={1.5} />
            <line x1={6} x2={144} y1={82} y2={82} stroke={C.rose} strokeWidth={1.5} />
            {Array.from({ length: 12 }, (_, k) => {
              const x = 18 + (k % 6) * 22 + (k >= 6 ? 11 : 0), y = k >= 6 ? 63 : 41;
              return <ellipse key={k} cx={x} cy={y} rx={10} ry={4} transform={`rotate(-30 ${x} ${y})`} fill="none" stroke={INK} strokeWidth={1.2} />;
            })}
          </g>
        ))}
        {panel(6, "書架式碎塊", "碎塊呈 /，碎塊間右移（反向）", (
          <g>
            {[0, 1, 2, 3].map((k) => {
              const x = 22 + k * 28, dy = -k * 4;
              return <polygon key={k} points={`${x},${36 + dy} ${x + 24},${36 + dy} ${x + 30},${70 + dy} ${x + 6},${70 + dy}`} {...grey} />;
            })}
          </g>
        ))}
        {panel(7, "雁行脈", "脈呈 /（⊥ 伸張方向）", (
          <g>
            <line x1={6} x2={144} y1={30} y2={30} stroke={INK} strokeDasharray="3 3" strokeOpacity={0.5} />
            <line x1={6} x2={144} y1={74} y2={74} stroke={INK} strokeDasharray="3 3" strokeOpacity={0.5} />
            {[30, 55, 80, 105, 128].map((x) => (
              <ellipse key={x} cx={x} cy={52} rx={18} ry={3.4} transform={`rotate(45 ${x} 52)`} fill={C.gold} fillOpacity={0.7} stroke={C.gold} />
            ))}
          </g>
        ))}
        {panel(8, "不對稱褶皺", "倒向左、軸面呈 \\", (
          <g>
            <path d="M6,72 C24,72 36,34 50,34 C61,34 57,72 71,72 C89,72 101,34 115,34 C126,34 122,72 136,72 L146,70" fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round" />
            <line x1={35.5} y1={84} x2={53.5} y2={22} stroke={INK} strokeDasharray="4 3" strokeOpacity={0.7} />
            <line x1={100.5} y1={84} x2={118.5} y2={22} stroke={INK} strokeDasharray="4 3" strokeOpacity={0.7} />
          </g>
        ))}
      </svg>
    </Fig>
  );
}

/* ═════════════ 變形機制圖（老師投影片 L09 p.79 的版本） ═════════════ */

export function DeformationMapFig() {
  const X0 = 74, X1 = 440, Y0 = 300, Y1 = 26;
  const px = (t: number) => r1(X0 + t * (X1 - X0));
  const py = (L: number) => r1(Y0 - ((L + 8) / 8) * (Y0 - Y1));
  const LTS = -1.5, LEXP = -2.4;
  // 冪律潛變（低溫）和擴散潛變的界線
  const bnd: [number, number][] = [];
  for (let i = 0; i <= 37; i++) {
    const t = 0.1 + i * 0.01;
    bnd.push([t, -2.4 - 1.8 * (1 - Math.exp(-(t - 0.1) / 0.12))]);
  }
  const tA = 0.47, LA = bnd[bnd.length - 1][1];
  bnd.push([0.68, -5.0], [1.0, -5.0]);
  const bndPath = bnd.map(([t, L], i) => `${i ? "L" : "M"}${px(t)},${py(L)}`).join(" ");
  const lab = (t: number, L: number, s: string, opt: { size?: number; bold?: boolean; anchor?: "start" | "middle" | "end"; col?: string } = {}) => (
    <text x={px(t)} y={py(L)} textAnchor={opt.anchor ?? "middle"} style={{ fontSize: opt.size ?? 12.5, fontWeight: opt.bold ? 800 : 500, fill: opt.col ?? "currentColor", ...halo }}>{s}</text>
  );
  const sup = ["⁻⁸", "⁻⁷", "⁻⁶", "⁻⁵", "⁻⁴", "⁻³", "⁻²", "⁻¹"];
  return (
    <Fig
      caption="變形機制圖（固定粒徑）：橫軸同系溫度 T/Tm（絕對溫度），縱軸軸差應力除以剪力模數 σd/G（無因次、對數）。每一區是「在這個溫度與應力下應變速率最快的機制」。最上面是理論剪力強度（沒有缺陷的完美晶體）；其下是指數律潛變（差排滑動）、冪律潛變（差排滑動＋爬升，低溫段靠障礙物強化）；低應力是擴散潛變：較低溫走晶界（Coble），高溫走晶格內部（Nabarro–Herring）。粒徑越小，擴散潛變區越往上擴大；有流體時低溫區多出一塊壓溶（投影片 p.78 方解石兩張圖的差別）。"
      source="課堂投影片 Lecture09 p.43–48、p.78–81（Frost & Ashby；van der Pluijm & Marshak Fig. 9.x）"
    >
      <svg viewBox="0 0 640 344" className="fg-svg" role="img" aria-label="變形機制圖：理論強度、指數律潛變、冪律潛變、Coble 與 Nabarro–Herring 擴散潛變、壓溶">
        <defs>
          <Arrow id="dm-k" col="currentColor" />
        </defs>
        {/* 區塊底色 */}
        <path d={`M${px(0)},${py(LEXP)} L${px(1)},${py(LEXP)} L${px(1)},${py(LTS)} L${px(0)},${py(LTS)} Z`} fill={C.rose} fillOpacity={0.12} />
        <path d={`${bndPath} L${px(1)},${py(LEXP)} L${px(0.1)},${py(LEXP)} Z`} fill={C.orange} fillOpacity={0.12} />
        <path d={`${bndPath} L${px(1)},${py(-8)} L${px(0)},${py(-8)} L${px(0)},${py(LEXP)} L${px(0.1)},${py(LEXP)} Z`} fill={C.teal} fillOpacity={0.12} />
        {/* 壓溶（有流體時） */}
        <rect x={px(0.03)} y={py(-4.5)} width={px(0.3) - px(0.03)} height={py(-7.55) - py(-4.5)} rx={10} fill={C.blue} fillOpacity={0.12} stroke={C.blue} strokeDasharray="5 4" strokeWidth={1.6} />
        {/* 框與界線 */}
        <rect x={X0} y={Y1} width={X1 - X0} height={Y0 - Y1} fill="none" stroke={INK} strokeWidth={1.4} />
        <line x1={px(0)} x2={px(1)} y1={py(LTS)} y2={py(LTS)} stroke={INK} strokeWidth={2} />
        <line x1={px(0)} x2={px(1)} y1={py(LEXP)} y2={py(LEXP)} stroke={INK} strokeWidth={2} />
        <path d={bndPath} fill="none" stroke={INK} strokeWidth={2} />
        <path d={`M${px(tA)},${py(LA)} Q${px(0.78)},${py(-3.25)} ${px(1)},${py(-2.55)}`} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="6 4" />
        <line x1={px(0.68)} x2={px(0.68)} y1={py(-5)} y2={py(-8)} stroke={INK} strokeWidth={1.5} strokeDasharray="6 4" />
        {/* 刻度 */}
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={Y0} y2={Y0 + 5} stroke={INK} />
            <text x={px(t)} y={Y0 + 19} textAnchor="middle" style={{ fontSize: 12 }}>{t === 0 || t === 1 ? String(t) : t.toFixed(1)}</text>
          </g>
        ))}
        {Array.from({ length: 9 }, (_, i) => -8 + i).map((L) => (
          <g key={L}>
            <line x1={X0 - 5} x2={X0} y1={py(L)} y2={py(L)} stroke={INK} />
            <text x={X0 - 8} y={py(L) + 4} textAnchor="end" style={{ fontSize: 11.5 }}>{L === 0 ? "1" : `10${sup[L + 8]}`}</text>
          </g>
        ))}
        <text x={(X0 + X1) / 2} y={Y0 + 38} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700 }}>同系溫度 T / Tm</text>
        <text transform={`translate(18,${(Y0 + Y1) / 2}) rotate(-90)`} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700 }}>正規化應力 σd / G</text>
        {/* 區名 */}
        {lab(0.5, -0.85, "理論剪力強度（完美晶體）", { size: 12 })}
        {lab(0.5, -2.05, "指數律潛變：差排滑動（低溫潛變）", { bold: true, col: C.rose })}
        {lab(0.43, -3.05, "冪律潛變（低溫）", { bold: true, col: C.orange })}
        {lab(0.84, -4.05, "冪律潛變（高溫）", { bold: true, col: C.orange })}
        {lab(0.84, -4.6, "差排滑動＋爬升", { size: 11.5 })}
        {lab(0.47, -6.3, "擴散潛變（線性黏性）", { bold: true, col: C.teal })}
        {lab(0.5, -7.05, "Coble", { bold: true })}
        {lab(0.5, -7.55, "晶界擴散 ∝ d⁻³", { size: 11.5 })}
        {lab(0.84, -6.3, "Nabarro–", { bold: true })}
        {lab(0.84, -6.75, "Herring", { bold: true })}
        {lab(0.84, -7.25, "體積擴散 ∝ d⁻²", { size: 11.5 })}
        {lab(0.165, -5.6, "壓溶", { bold: true, col: C.blue })}
        {lab(0.165, -6.1, "（有流體）", { size: 11.5, col: C.blue })}
        {/* 粒徑變小 → 擴散區擴大 */}
        <line x1={px(0.585)} x2={px(0.585)} y1={py(-5.75)} y2={py(-4.8)} stroke={INK} strokeWidth={1.6} markerEnd="url(#dm-k)" />
        {lab(0.605, -5.5, "粒徑變小，界線上移", { size: 11, anchor: "start" })}
        {/* 右側說明 */}
        <g style={{ fontSize: 12.5 }}>
          <text x={456} y={44} style={{ fontWeight: 800 }}>ė = A f(σd) e^(−E*/RT)</text>
          <text x={456} y={74} style={{ fontWeight: 800, fill: C.rose }}>差排滑動</text>
          <text x={456} y={92}>f = exp(σd)，低溫高應力</text>
          <text x={456} y={120} style={{ fontWeight: 800, fill: C.orange }}>差排潛變</text>
          <text x={456} y={138}>f = σdⁿ，n ≈ 3–5</text>
          <text x={456} y={156}>深地殼、地函</text>
          <text x={456} y={184} style={{ fontWeight: 800, fill: C.teal }}>擴散潛變</text>
          <text x={456} y={202}>f = σd¹ · d⁻ʳ，r = 2–3</text>
          <text x={456} y={220}>細粒、低應力、高溫</text>
          <text x={456} y={248} style={{ fontWeight: 800, fill: C.blue }}>壓溶</text>
          <text x={456} y={266}>晶界水膜的擴散</text>
          <text x={456} y={284}>低溫（成岩–低度變質）</text>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 曲滑／曲流褶皺 vs 中立面褶皺 ═════════════ */

export function FlexuralNeutralFig() {
  const arc = (cx: number, cy: number, r: number, a1 = 25, a2 = 155) =>
    `M${r1(cx + r * Math.cos(rad(a1)))},${r1(cy - r * Math.sin(rad(a1)))} A${r} ${r} 0 0 0 ${r1(cx + r * Math.cos(rad(a2)))},${r1(cy - r * Math.sin(rad(a2)))}`;
  const P = (cx: number, cy: number, r: number, a: number) => [r1(cx + r * Math.cos(rad(a))), r1(cy - r * Math.sin(rad(a)))];
  // 層間滑動的成對半箭頭：外層往樞紐、內層背離樞紐
  const slip = (cx: number, cy: number, r: number, a: number) => {
    const towardHinge = a < 90 ? 1 : -1; // 右翼往角度增加的方向、左翼相反
    const tx = -Math.sin(rad(a)) * towardHinge, ty = -Math.cos(rad(a)) * towardHinge; // SVG 座標的切線（指向樞紐）
    const L = 15;
    const [ox, oy] = P(cx, cy, r + 5, a), [ix, iy] = P(cx, cy, r - 5, a);
    return (
      <g>
        <line x1={r1(ox - (tx * L) / 2)} y1={r1(oy - (ty * L) / 2)} x2={r1(ox + (tx * L) / 2)} y2={r1(oy + (ty * L) / 2)} stroke={C.rose} strokeWidth={1.8} markerEnd="url(#fn-r)" />
        <line x1={r1(ix + (tx * L) / 2)} y1={r1(iy + (ty * L) / 2)} x2={r1(ix - (tx * L) / 2)} y2={r1(iy - (ty * L) / 2)} stroke={C.rose} strokeWidth={1.8} markerEnd="url(#fn-r)" />
      </g>
    );
  };
  const L1 = { cx: 160, cy: 262 }, R1 = [62, 84, 106, 128, 150];
  const L2 = { cx: 480, cy: 262 }, ro = 150, ri = 84, rn = 117;
  const ell = (r: number, a: number, rx: number, ry: number, rotDeg: number) => {
    const [x, y] = P(L2.cx, L2.cy, r, a);
    return <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${rotDeg} ${x} ${y})`} fill={C.orange} fillOpacity={0.3} stroke={C.orange} strokeWidth={1.6} />;
  };
  return (
    <Fig
      caption="左：曲滑／曲流褶皺（彎一疊卡片）。層和層之間滑動，外層相對內層往樞紐滑（紅色半箭頭）；滑動量在樞紐為 0，往翼部增加、在反曲點最大，和翼部傾角成正比；層厚不變，是平行褶皺 1B，平面應變 X > Y = 1 > Z，Y ∥ 樞紐線；層面擦痕垂直樞紐線。曲流是同樣的事發生在很密的層內、看不到滑動面。右：中立面褶皺（彎一塊橡皮）。單一強硬層外弧沿層伸張（應變橢圓長軸垂直樞紐）、內弧沿層縮短（長軸平行樞紐），中間有一個沒有應變的中立面；應變集中在樞紐。外弧長出垂直層面的張裂或正斷層，內弧長出軸面劈理、共軛剪裂、逆斷層。"
      source="課堂投影片 Lecture10 p.50–60；Ramsay (1967)；Fossen (2016) Fig. 11.25–11.27"
    >
      <svg viewBox="0 0 640 300" className="fg-svg" role="img" aria-label="曲滑褶皺與中立面褶皺的應變分布與附屬構造">
        <defs>
          <Arrow id="fn-r" col={C.rose} />
          <Arrow id="fn-k" col="currentColor" />
        </defs>
        {/* 左：曲滑 */}
        <text x={160} y={22} textAnchor="middle" style={{ fontSize: 14, fontWeight: 800 }}>曲滑／曲流褶皺</text>
        {R1.map((r, k) => (
          <path key={r} d={arc(L1.cx, L1.cy, r)} fill="none" stroke={INK} strokeWidth={k === 0 || k === R1.length - 1 ? 2 : 1.4} />
        ))}
        {R1.slice(1, -1).map((r) => (
          <g key={r}>
            {slip(L1.cx, L1.cy, r, 42)}
            {slip(L1.cx, L1.cy, r, 138)}
          </g>
        ))}
        <text x={160} y={96} textAnchor="middle" style={{ fontSize: 12, ...halo }}>樞紐：滑動 0</text>
        <text x={18} y={268} style={{ fontSize: 12 }}>翼部：滑動最大</text>
        <text x={302} y={268} textAnchor="end" style={{ fontSize: 12 }}>擦痕 ⊥ 樞紐線</text>
        <text x={160} y={292} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700, fill: C.rose }}>應變集中在翼部　層厚不變（1B）</text>
        {/* 右：中立面 */}
        <text x={480} y={22} textAnchor="middle" style={{ fontSize: 14, fontWeight: 800 }}>中立面褶皺</text>
        <path d={`${arc(L2.cx, L2.cy, ro)} L${P(L2.cx, L2.cy, ri, 155).join(",")} A${ri} ${ri} 0 0 1 ${P(L2.cx, L2.cy, ri, 25).join(",")} Z`} fill={C.gold} fillOpacity={0.18} stroke={INK} strokeWidth={2} />
        <path d={arc(L2.cx, L2.cy, rn)} fill="none" stroke={C.teal} strokeWidth={1.8} strokeDasharray="6 4" />
        {[70, 80, 90, 100, 110].map((a) => {
          const [ax, ay] = P(L2.cx, L2.cy, ro, a - 1.6), [bx, by] = P(L2.cx, L2.cy, ro, a + 1.6), [tx, ty] = P(L2.cx, L2.cy, ro - 20, a);
          return <polygon key={a} points={`${ax},${ay} ${bx},${by} ${tx},${ty}`} fill="hsl(var(--card))" stroke={INK} strokeWidth={1.2} />;
        })}
        {[74, 82, 90, 98, 106].map((a) => {
          const [ax, ay] = P(L2.cx, L2.cy, ri + 2, a), [bx, by] = P(L2.cx, L2.cy, ri + 17, a);
          return <line key={a} x1={ax} y1={ay} x2={bx} y2={by} stroke={C.violet} strokeWidth={1.6} />;
        })}
        {ell(139, 48, 10, 4, -138)}
        <circle cx={P(L2.cx, L2.cy, rn, 48)[0]} cy={P(L2.cx, L2.cy, rn, 48)[1]} r={5.5} fill={C.orange} fillOpacity={0.3} stroke={C.orange} strokeWidth={1.6} />
        {ell(96, 48, 8, 3.6, -48)}
        <text x={480} y={92} textAnchor="middle" style={{ fontSize: 12, ...halo }}>外弧伸張：張裂、正斷層</text>
        <text x={480} y={204} textAnchor="middle" style={{ fontSize: 12, fill: C.violet, ...halo }}>內弧縮短：劈理、逆斷層</text>
        <text x={622} y={150} textAnchor="end" style={{ fontSize: 12, fill: C.teal, fontWeight: 700 }}>中立面</text>
        <text x={622} y={166} textAnchor="end" style={{ fontSize: 12, fill: C.teal }}>（應變 0）</text>
        <text x={480} y={292} textAnchor="middle" style={{ fontSize: 12.5, fontWeight: 700, fill: C.gold }}>應變集中在樞紐　外伸內縮</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ Anderson 斷層理論：實體空間＋莫爾空間 ═════════════ */

type Regime = "normal" | "strike" | "reverse";

export function AndersonMohrFig() {
  // 莫爾空間：Coulomb 包絡線 τ = C + μσn，三種情況在同一深度（σv 相同）
  const phi = 30, s = Math.sin(rad(phi)), mu = Math.tan(rad(phi)), Cc = 4, sv = 50, k = Cc / mu;
  const circ: Record<Regime, { c: number; r: number }> = {
    normal: { c: (sv - k * s) / (1 + s), r: 0 },
    strike: { c: sv, r: 0 },
    reverse: { c: (sv + k * s) / (1 - s), r: 0 },
  };
  (Object.keys(circ) as Regime[]).forEach((g) => (circ[g].r = (circ[g].c + k) * s));
  const SX0 = 34, SX1 = 506, smin = -10, smax = 170, AY = 392;
  const sc = (SX1 - SX0) / (smax - smin);
  const X = (sg: number) => r1(SX0 + (sg - smin) * sc);
  const Y = (t: number) => r1(AY - t * sc);
  const col: Record<Regime, string> = { normal: C.teal, strike: C.violet, reverse: C.orange };
  const name: Record<Regime, string> = { normal: "正斷層 σ₁ = σv", strike: "平移 σ₂ = σv", reverse: "逆斷層 σ₃ = σv" };

  const block = (g: Regime, x0: number) => {
    const cx = x0 + 80, cy = 82, w = 100, h = 66;
    const big = g === "normal" ? "v" : "h"; // σ1 方向
    const fdip = g === "normal" ? 60 : 30; // 斷層和水平（或 σ1 平面）的夾角
    const fl = (sgn: number) => {
      const a = rad(fdip), L = 40;
      return <line key={sgn} x1={r1(cx - L * Math.cos(a) * sgn)} y1={r1(cy + L * Math.sin(a))} x2={r1(cx + L * Math.cos(a) * sgn)} y2={r1(cy - L * Math.sin(a))} stroke={C.rose} strokeWidth={2.4} />;
    };
    const arr = (x1: number, y1: number, x2: number, y2: number, w2: number, c2: string) => (
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c2} strokeWidth={w2} markerEnd={w2 > 2.5 ? "url(#am-o)" : "url(#am-b)"} />
    );
    const vBig = big === "v";
    return (
      <g key={g}>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill={col[g]} fillOpacity={0.1} stroke={INK} strokeWidth={1.4} />
        {g !== "strike" && <line x1={cx - w / 2 - 6} x2={cx + w / 2 + 6} y1={cy - h / 2} y2={cy - h / 2} stroke={INK} strokeWidth={2.4} />}
        {fl(1)}
        {fl(-1)}
        {/* 鉛直方向箭頭 */}
        {arr(cx, cy - h / 2 - (vBig ? 30 : 20), cx, cy - h / 2 - 3, vBig ? 3.4 : 1.8, vBig ? C.orange : C.blue)}
        {arr(cx, cy + h / 2 + (vBig ? 30 : 20), cx, cy + h / 2 + 3, vBig ? 3.4 : 1.8, vBig ? C.orange : C.blue)}
        {/* 水平方向箭頭 */}
        {arr(cx - w / 2 - (vBig ? 20 : 30), cy, cx - w / 2 - 3, cy, vBig ? 1.8 : 3.4, vBig ? C.blue : C.orange)}
        {arr(cx + w / 2 + (vBig ? 20 : 30), cy, cx + w / 2 + 3, cy, vBig ? 1.8 : 3.4, vBig ? C.blue : C.orange)}
        <text x={cx} y={cy - h / 2 - (vBig ? 34 : 24)} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800, fill: vBig ? C.orange : C.blue }}>{g === "strike" ? "σ₃" : vBig ? "σ₁" : "σ₃"}</text>
        <text x={cx + w / 2 + 8} y={cy - 8} style={{ fontSize: 12, fontWeight: 800, fill: vBig ? C.blue : C.orange }}>{vBig ? "σ₃" : "σ₁"}</text>
        <text x={cx} y={168} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800, fill: col[g] }}>{g === "normal" ? "正斷層" : g === "strike" ? "平移斷層" : "逆斷層"}</text>
        <text x={cx} y={186} textAnchor="middle" style={{ fontSize: 11.5 }}>{g === "normal" ? "剖面：σ₁ 鉛直，傾角 ≈ 60°" : g === "strike" ? "地圖：σ₂ 鉛直，斷層直立" : "剖面：σ₃ 鉛直，傾角 ≈ 30°"}</text>
      </g>
    );
  };

  const tangent = (g: Regime) => {
    const { c, r } = circ[g];
    return [X(c - r * s), Y(r * Math.cos(rad(phi)))];
  };
  return (
    <Fig
      caption="上：實體空間。地表是自由面、不能有剪應力，所以三個主應力中有一個是鉛直的；Coulomb 剪裂面和 σ₁ 夾約 30°（= 45° − φ/2）、包含 σ₂，共軛的兩組斷層夾 60°、σ₁ 平分銳角。σ₁ 鉛直＝正斷層（傾角約 60°）；σ₂ 鉛直＝平移斷層（直立）；σ₃ 鉛直＝逆斷層（傾角約 30°）。下：莫爾空間（同一條包絡線、同一個深度的 σv）。正斷層時 σv 固定是 σ₁，水平應力變小，圓往左長大碰到包絡線；逆斷層時 σv 是 σ₃，水平應力變大，圓往右長大；平移時 σv 在圓中間。切點的 2θ = 90° + φ。逆斷層需要的差應力最大（圓最大），所以最難發生。"
      source="課堂投影片 Lecture08 p.47–50；Anderson (1951)；Fossen (2016) Fig. 5.x"
    >
      <svg viewBox="0 0 520 416" className="fg-svg" role="img" aria-label="Anderson 斷層理論的實體空間與莫爾空間">
        <defs>
          <Arrow id="am-o" col={C.orange} />
          <Arrow id="am-b" col={C.blue} />
          <Arrow id="am-k" col="currentColor" />
        </defs>
        {block("normal", 0)}
        {block("strike", 172)}
        {block("reverse", 344)}
        {/* 莫爾空間 */}
        <line x1={SX0} x2={SX1 + 6} y1={AY} y2={AY} stroke={INK} strokeWidth={1.4} markerEnd="url(#am-k)" />
        <line x1={X(0)} x2={X(0)} y1={AY} y2={AY - 178} stroke={INK} strokeWidth={1.4} markerEnd="url(#am-k)" />
        <text x={SX1 + 2} y={AY - 8} textAnchor="end" style={{ fontSize: 12.5 }}>σn</text>
        <text x={X(0) + 6} y={AY - 166} style={{ fontSize: 12.5 }}>τ</text>
        <line x1={X(-k)} y1={Y(0)} x2={X(112)} y2={Y(Cc + mu * 112)} stroke={INK} strokeWidth={2} />
        <text x={X(112) - 4} y={Y(Cc + mu * 112) - 6} textAnchor="end" style={{ fontSize: 12, fontWeight: 700 }}>τ = C + μσn</text>
        {(["reverse", "strike", "normal"] as Regime[]).map((g) => {
          const { c, r } = circ[g];
          const [tx, ty] = tangent(g);
          return (
            <g key={g}>
              <path d={`M${X(c - r)},${AY} A${r1(r * sc)} ${r1(r * sc)} 0 0 1 ${X(c + r)},${AY}`} fill={col[g]} fillOpacity={0.08} stroke={col[g]} strokeWidth={2.2} />
              <circle cx={tx} cy={ty} r={3.5} fill={col[g]} />
            </g>
          );
        })}
        <line x1={X(sv)} x2={X(sv)} y1={AY} y2={AY - 104} stroke={INK} strokeDasharray="4 3" strokeOpacity={0.6} />
        <text x={X(sv)} y={AY + 16} textAnchor="middle" style={{ fontSize: 12, fontWeight: 800 }}>σv</text>
        {(["normal", "strike", "reverse"] as Regime[]).map((g, i) => (
          <g key={g}>
            <line x1={X(-8)} x2={X(-1)} y1={AY - 150 + i * 19} y2={AY - 150 + i * 19} stroke={col[g]} strokeWidth={3} />
            <text x={X(0) + 4} y={AY - 146 + i * 19} style={{ fontSize: 12, fontWeight: 700, fill: col[g] }}>{name[g]}</text>
          </g>
        ))}
        <line x1={X(circ.normal.c - circ.normal.r) - 2} x2={X(circ.normal.c - circ.normal.r) - 24} y1={AY - 10} y2={AY - 10} stroke={col.normal} strokeWidth={1.8} markerEnd="url(#am-k)" style={{ color: col.normal }} />
        <line x1={X(circ.reverse.c + circ.reverse.r) - 30} x2={X(circ.reverse.c + circ.reverse.r) - 4} y1={AY - 10} y2={AY - 10} stroke={col.reverse} strokeWidth={1.8} markerEnd="url(#am-k)" style={{ color: col.reverse }} />
        <text x={X(circ.normal.c - circ.normal.r) - 26} y={AY - 16} textAnchor="end" style={{ fontSize: 11, fill: col.normal }}>σh 變小</text>
        <text x={X(circ.reverse.c + circ.reverse.r) - 4} y={AY - 16} textAnchor="end" style={{ fontSize: 11, fill: col.reverse }}>σH 變大</text>
      </svg>
    </Fig>
  );
}

/* ═════════════ 斷層相關褶皺：轉折、擴展、滑脫 ═════════════ */

export function FaultFoldsFig() {
  const panel = (x0: number, title: string, sub1: string, sub2: string, body: ReactElement) => (
    <g transform={`translate(${x0},0)`}>
      <rect x={0} y={20} width={200} height={140} fill="none" stroke={INK} strokeOpacity={0.3} />
      <text x={100} y={14} textAnchor="middle" style={{ fontSize: 13.5, fontWeight: 800 }}>{title}</text>
      {body}
      <text x={100} y={178} textAnchor="middle" style={{ fontSize: 11.5 }}>{sub1}</text>
      <text x={100} y={194} textAnchor="middle" style={{ fontSize: 11.5 }}>{sub2}</text>
    </g>
  );
  const bed = { fill: "none", stroke: INK, strokeWidth: 1.6 };
  const flt = { fill: "none", stroke: C.rose, strokeWidth: 3 };
  return (
    <Fig
      caption="三種斷層相關褶皺。斷層轉折褶皺（fault-bend）：上盤沿斷坪–斷坡–斷坪移動，被動地被彎成平頂背斜，後翼平行斷坡、前翼角度由斷坡角決定，斷層已切穿，褶皺形狀在滑動中大致固定。斷層擴展褶皺（fault-propagation）：斷層尖端還在往前長，尖端前方的岩層用褶皺吸收位移，前翼很陡甚至倒轉、褶皺緊閉，向下收斂到斷層尖端（三角剪切）。滑脫褶皺（detachment）：在軟弱滑脫層（頁岩、鹽、超壓層）上方褶皺，下面沒有斷坡，軟層在核部加厚。三者都是薄皮構造的典型樣式（台灣西部麓山帶）。"
      source="課堂投影片 Lecture08 p.28–34；Suppe (1983)；Fossen (2016) Fig. 9.x"
    >
      <svg viewBox="0 0 640 202" className="fg-svg" role="img" aria-label="斷層轉折褶皺、斷層擴展褶皺、滑脫褶皺">
        {panel(10, "斷層轉折褶皺", "斷層切穿、平頂背斜", "前翼角＝斷坡角", (
          <g>
            <path d="M8,148 L192,148" {...bed} strokeOpacity={0.6} />
            <path d="M82,124 L192,124" {...bed} strokeOpacity={0.6} />
            <path d="M98,108 L192,108" {...bed} strokeOpacity={0.6} />
            <path d="M8,136 L70,136 L106,98 L192,98" {...flt} />
            <path d="M8,124 L63,124 L99,86 L138,86 L150,98" {...bed} />
            <path d="M8,110 L57,110 L93,72 L144,72 L164,98" {...bed} />
            <path d="M8,96 L51,96 L87,58 L150,58 L176,98" {...bed} />
            <path d="M8,82 L45,82 L81,44 L156,44 L188,94" {...bed} />
          </g>
        ))}
        {panel(220, "斷層擴展褶皺", "斷層尖端前方褶皺", "前翼陡或倒轉、緊閉", (
          <g>
            <path d="M8,148 L192,148" {...bed} strokeOpacity={0.6} />
            <path d="M8,138 L60,138 L120,96" {...flt} />
            <circle cx={120} cy={96} r={3} fill={C.rose} />
            <path d="M8,126 L56,126 L104,94 L112,104" {...bed} />
            <path d="M8,112 L52,112 C70,100 84,78 98,76 C108,75 116,88 122,104 L130,124 L192,124" {...bed} />
            <path d="M8,98 L50,98 C68,84 82,60 98,58 C110,57 118,74 124,94 L132,110 L192,110" {...bed} />
            <path d="M8,84 L48,84 C66,68 80,42 98,40 C112,39 120,58 126,80 L134,96 L192,96" {...bed} />
            <path d="M82,138 L192,138" {...bed} strokeOpacity={0.6} />
          </g>
        ))}
        {panel(430, "滑脫褶皺", "滑脫層上方褶皺、沒有斷坡", "軟層在核部加厚", (
          <g>
            <path d="M8,140 L192,140 L192,124 L142,124 C124,124 120,82 100,82 C80,82 76,124 58,124 L8,124 Z" fill={C.teal} fillOpacity={0.22} stroke="none" />
            <path d="M8,140 L192,140" {...flt} />
            <path d="M8,148 L192,148" {...bed} strokeOpacity={0.6} />
            <path d="M8,124 L58,124 C76,124 80,82 100,82 C120,82 124,124 142,124 L192,124" {...bed} />
            <path d="M8,110 L60,110 C78,110 82,66 100,66 C118,66 122,110 140,110 L192,110" {...bed} />
            <path d="M8,96 L62,96 C80,96 84,50 100,50 C116,50 120,96 138,96 L192,96" {...bed} />
            <text x={100} y={118} textAnchor="middle" style={{ fontSize: 11, fill: C.teal, fontWeight: 700 }}>軟層</text>
          </g>
        ))}
      </svg>
    </Fig>
  );
}
