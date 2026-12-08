"use client";

import "./notes.css";
import { Fig } from "./Figs";
import { INK, C, halo, Marks, poly, lerp } from "./ggKit";

// 113-1 普通地質：考試常要「繪圖說明」的示意圖（全部自繪）

const T = (x: number, y: number, s: string, o: { size?: number; w?: number; a?: "start" | "middle" | "end"; c?: string } = {}) => (
  <text x={x} y={y} textAnchor={o.a ?? "middle"} style={{ fontSize: o.size ?? 10, fontWeight: o.w ?? 500, fill: o.c, ...halo }}>{s}</text>
);

/* ───────── L01：岩石循環 ───────── */
export function RockCycleFig() {
  const N: Record<string, [number, number, string]> = {
    mag: [200, 36, "岩漿"],
    ig: [340, 128, "火成岩"],
    sed: [290, 262, "沉積物"],
    sr: [110, 262, "沉積岩"],
    mt: [60, 128, "變質岩"],
  };
  const box = (k: string) => {
    const [x, y, n] = N[k];
    return (
      <g key={k}>
        <rect x={x - 38} y={y - 15} width={76} height={30} rx={8} fill={k === "mag" ? C.rose : k === "sed" ? C.gold : C.teal} fillOpacity={0.25} stroke={INK} />
        {T(x, y + 4, n, { size: 12, w: 800 })}
      </g>
    );
  };
  const arr = (a: [number, number], b: [number, number], lab: string, lx: number, ly: number, dash = false, key = lab) => (
    <g key={key}>
      <path d={`M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.18},${(a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.18} ${b[0]},${b[1]}`} fill="none" stroke={dash ? C.orange : INK} strokeWidth={1.8} strokeDasharray={dash ? "5 3" : undefined} markerEnd={dash ? "url(#rc-o)" : "url(#rc-k)"} />
      {T(lx, ly, lab, { size: 9.5, c: dash ? C.orange : undefined, a: lx < 20 ? "start" : lx > 380 ? "end" : "middle" })}
    </g>
  );
  return (
    <Fig caption="岩石循環。外圈是「完整」的路線：岩漿冷卻結晶成火成岩；火成岩在地表被風化、侵蝕、搬運成沉積物；沉積物堆積後經壓密、膠結（成岩作用）變成沉積岩；沉積岩被埋到深處、在固態下受高溫高壓變成變質岩；溫度再高就熔融回到岩漿。橘色虛線是捷徑：任何一種岩石出露都會被風化，任何一種岩石埋深都會變質或熔融。驅動力分兩種：地球內部的熱（內營力：熔融、變質、抬升）和太陽＋重力（外營力：風化、侵蝕、搬運、堆積）。" source="普地 L03 p.86；Hutton 的地質循環">
      <svg viewBox="0 0 400 300" className="ix-svg" role="img" aria-label="岩石循環">
        <Marks p="rc" />
        {arr([232, 46], [312, 110], "冷卻、結晶", 300, 64)}
        {arr([338, 146], [318, 246], "風化、侵蝕、", 396, 196)}
        {T(396, 209, "搬運", { size: 9.5, a: "end" })}
        {arr([250, 266], [150, 266], "堆積、壓密、膠結", 200, 292)}
        {arr([90, 248], [58, 146], "埋深：高溫高壓", 4, 200)}
        {T(4, 213, "（固態）", { size: 9.5, a: "start" })}
        {arr([78, 110], [166, 44], "熔融", 96, 62)}
        {arr([300, 128], [100, 128], "變質", 200, 122, true, "d1")}
        {arr([96, 142], [258, 250], "風化、侵蝕", 168, 176, true, "d2")}
        {arr([132, 248], [258, 252], "風化、侵蝕", 196, 236, true, "d3")}
        {arr([330, 112], [222, 50], "再熔融", 300, 92, true, "d4")}
        {Object.keys(N).map(box)}
      </svg>
    </Fig>
  );
}

/* ───────── L02：三種板塊邊界 ───────── */
export function PlateBoundaryFig() {
  const W = 155;
  return (
    <Fig caption="板塊邊界三型。張裂型：兩板塊分開，地函上湧、減壓熔融，在中洋脊生成新的海洋地殼（陸上剛開始張裂的是裂谷，如東非）。聚合型：海洋板塊比較重，隱沒到另一個板塊下面；上覆板塊是海洋就形成島弧（日本、菲律賓），是大陸就形成陸緣火山弧（安地斯）；兩個大陸都輕、沉不下去，就互撞造山（喜馬拉雅）。錯動型（轉型斷層）：板塊水平錯開，不生成也不消滅地殼（聖安德魯斯斷層）。" source="普地 L02 p.22–28">
      <svg viewBox="0 0 330 380" className="ix-svg" role="img" aria-label="板塊邊界三型" style={{ maxWidth: 520, margin: "0 auto", display: "block" }}>
        <Marks p="pb" />
        {/* 張裂 */}
        <g transform="translate(5,5)">
          <polygon points={`0,60 60,52 70,40 80,52 ${W},60 ${W},90 0,90`} fill={C.sage} fillOpacity={0.4} stroke={INK} />
          <rect x={0} y={90} width={W} height={60} fill={C.clay} fillOpacity={0.15} />
          <path d="M70,150 C66,120 66,100 70,60 C74,100 74,120 70,150" fill={C.rose} fillOpacity={0.6} />
          <line x1={50} y1={75} x2={15} y2={75} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          <line x1={90} y1={75} x2={125} y2={75} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          {T(W / 2, 175, "張裂型（中洋脊）", { size: 11.5, w: 800 })}
          {T(W / 2, 30, "新地殼生成", { size: 9.5 })}
        </g>
        {/* 隱沒 */}
        <g transform="translate(170,5)">
          <polygon points={`0,62 70,62 75,70 150,130 135,140 60,80 0,80`} fill={C.sage} fillOpacity={0.45} stroke={INK} />
          <polygon points={`80,52 100,44 ${W},48 ${W},100 110,88 80,62`} fill={C.gold} fillOpacity={0.5} stroke={INK} />
          <polygon points="98,44 104,30 110,44" fill={C.rose} />
          <path d="M108,100 q-3,-25 -2,-55" stroke={C.rose} strokeWidth={2} fill="none" strokeDasharray="3 2" />
          <line x1={20} y1={72} x2={55} y2={72} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          {T(40, 56, "海洋", { size: 9.5 })}
          {T(130, 70, "大陸", { size: 9.5 })}
          {T(72, 58, "海溝", { size: 9 })}
          {T(W / 2, 175, "聚合型：隱沒", { size: 11.5, w: 800 })}
        </g>
        {/* 碰撞 */}
        <g transform="translate(5,195)">
          <polygon points={`0,60 60,58 78,22 96,58 ${W},60 ${W},100 96,100 78,140 60,100 0,100`} fill={C.gold} fillOpacity={0.5} stroke={INK} />
          <line x1={10} y1={82} x2={45} y2={82} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          <line x1={145} y1={82} x2={110} y2={82} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          {T(78, 16, "造山帶", { size: 9.5 })}
          {T(78, 155, "山根（地殼加厚）", { size: 9 })}
          {T(W / 2, 175, "聚合型：大陸碰撞", { size: 11.5, w: 800 })}
        </g>
        {/* 錯動 */}
        <g transform="translate(170,195)">
          <rect x={0} y={20} width={W} height={130} fill={C.sage} fillOpacity={0.25} stroke={INK} />
          <line x1={0} x2={W} y1={85} y2={85} stroke={C.rose} strokeWidth={3} />
          <line x1={40} y1={62} x2={95} y2={62} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          <line x1={115} y1={108} x2={60} y2={108} stroke={INK} strokeWidth={2} markerEnd="url(#pb-k)" />
          {T(W / 2, 140, "俯視圖", { size: 9 })}
          {T(W / 2, 175, "錯動型（轉型斷層）", { size: 11.5, w: 800 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── L04：深成岩體的形狀 ───────── */
export function PlutonFig() {
  return (
    <Fig caption="侵入岩體（pluton）依形狀和大小命名。岩基：出露面積 > 100 km²，由很多次侵入組成，多半是花崗岩類；岩株：< 100 km²，常是岩基往上凸出的一部分。岩脈：板狀，切過圍岩的層理；岩床：板狀，平行層理；岩蓋：平行層理，但把上面的地層頂成穹窿。岩漿上升時把頂部圍岩撬下來（頂侵 stoping），掉進岩漿又沒熔完的就是捕獲岩。" source="普地 L04 p.41–48">
      <svg viewBox="0 0 400 240" className="ix-svg" role="img" aria-label="深成岩體">
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <rect key={k} x={0} y={40 + k * 30} width={400} height={30} fill={k % 2 ? C.gold : C.brown} fillOpacity={0.18} stroke={INK} strokeOpacity={0.2} />
        ))}
        <path d="M0,240 L0,210 C60,190 90,200 120,175 C135,160 150,160 160,185 C200,200 260,190 300,205 C340,215 380,200 400,205 L400,240 Z" fill={C.rose} fillOpacity={0.55} stroke={INK} />
        <path d="M120,176 C118,140 140,128 152,140 C160,150 158,170 160,185" fill={C.rose} fillOpacity={0.55} stroke={INK} />
        <rect x={232} y={40} width={10} height={160} fill={C.rose} fillOpacity={0.8} stroke={INK} />
        <polygon points="226,40 237,14 248,40" fill={C.rose} fillOpacity={0.6} stroke={INK} />
        <rect x={242} y={126} width={120} height={8} fill={C.rose} fillOpacity={0.8} stroke={INK} />
        <path d="M60,100 C80,70 120,70 140,100 Z" fill={C.rose} fillOpacity={0.8} stroke={INK} />
        <rect x={98} y={100} width={6} height={80} fill={C.rose} fillOpacity={0.8} stroke={INK} />
        <path d="M40,70 C80,40 120,40 160,70" fill="none" stroke={INK} strokeOpacity={0.5} />
        {[[320, 222], [60, 226], [200, 224]].map(([x, y], i) => (
          <polygon key={i} points={`${x},${y} ${x + 12},${y - 6} ${x + 16},${y + 4} ${x + 4},${y + 8}`} fill={C.brown} fillOpacity={0.6} stroke={INK} />
        ))}
        {T(200, 234, "岩基", { size: 12, w: 800 })}
        {T(140, 132, "岩株", { size: 10.5, w: 700 })}
        {T(256, 70, "岩脈", { size: 10.5, w: 700, a: "start" })}
        {T(300, 120, "岩床", { size: 10.5, w: 700 })}
        {T(100, 92, "岩蓋", { size: 10.5, w: 700 })}
        {T(252, 22, "火山", { size: 9.5, a: "start" })}
        {T(350, 214, "捕獲岩", { size: 9.5 })}
        {T(390, 34, "圍岩（沉積岩層）", { size: 9.5, a: "end" })}
      </svg>
    </Fig>
  );
}

/* ───────── L05：土壤剖面 ───────── */
export function SoilProfileFig() {
  const H = [
    ["O", 18, C.brown, 0.8, "有機質層：落葉、枯枝，幾乎沒有礦物"],
    ["A", 38, C.brown, 0.55, "表土（腐植層）：腐植質 + 礦物，深色、最肥沃"],
    ["E", 26, C.gold, 0.2, "淋溶層：黏土、鐵、鋁被往下洗走，顏色淡"],
    ["B", 46, C.clay, 0.4, "心土（澱積層）：上面洗下來的黏土、鐵鋁氫氧化物堆在這裡"],
    ["C", 46, C.gold, 0.3, "風化的母岩碎塊，還看得出原來的岩石"],
    ["R", 36, INK, 0.25, "基岩（母岩）"],
  ] as const;
  let y = 14;
  return (
    <Fig caption="土壤剖面由上往下分層（土層 horizon）。土壤形成的四個過程：流失（離子被水帶走）、位移（從 A、E 洗到 B）、加附（有機質、灰塵加進來）、轉變（原生礦物變成黏土）。影響土壤發育的六個因子：氣候、植被、生物、母岩、地形、時間。乾燥地區蒸發強，碳酸鈣反而往上堆積（旱境土）；濕熱地區只剩氧化鐵、鋁（紅土）。" source="普地 L05 p.16–24">
      <svg viewBox="0 0 440 250" className="ix-svg" role="img" aria-label="土壤剖面">
        {H.map(([n, h, c, o, d]) => {
          const y0 = y;
          y += h;
          return (
            <g key={n}>
              <rect x={30} y={y0} width={90} height={h} fill={c} fillOpacity={o} stroke={INK} strokeOpacity={0.5} />
              {n === "C" && [0, 1, 2, 3].map((k) => <rect key={k} x={40 + k * 20} y={y0 + 10 + (k % 2) * 14} width={12} height={9} fill={INK} fillOpacity={0.25} />)}
              {T(75, y0 + h / 2 + 5, n, { size: 14, w: 800 })}
              {T(130, y0 + h / 2 + 4, d, { size: 11, a: "start" })}
            </g>
          );
        })}
      </svg>
    </Fig>
  );
}

/* ───────── L08：不整合三型 ───────── */
export function UnconformityFig() {
  const W = 200;
  return (
    <Fig caption="不整合（unconformity）是地層紀錄中的一段空白：曾經停止沉積、被侵蝕，之後又開始沉積。交角不整合：下面的地層先被變形傾斜、侵蝕削平，再水平堆上新的地層，上下層面夾一個角度。假整合：上下地層平行，只有一個起伏的侵蝕面（常有底礫岩），最難認出來。非整合：沉積岩直接蓋在火成岩或變質岩上，代表下面的岩石曾被抬升、剝掉上覆的岩層。同一個不整合面往側向延伸，可能從一型變成另一型。" source="普地 L08+09 p.59–64">
      <svg viewBox="0 0 640 190" className="ix-svg" role="img" aria-label="不整合的三種類型">
        <defs>
          <clipPath id="uc-a"><rect x={0} y={90} width={W} height={80} /></clipPath>
        </defs>
        <g transform="translate(10,0)">
          <g clipPath="url(#uc-a)">
            {Array.from({ length: 12 }, (_, k) => (
              <polygon key={k} points={poly([[-40 + k * 26, 170], [-14 + k * 26, 170], [26 + k * 26, 80], [0 + k * 26, 80]])} fill={k % 2 ? C.gold : C.brown} fillOpacity={0.35} stroke={INK} strokeOpacity={0.3} />
            ))}
          </g>
          {[0, 1, 2].map((k) => <rect key={k} x={0} y={30 + k * 20} width={W} height={20} fill={k % 2 ? C.sky : C.teal} fillOpacity={0.3} stroke={INK} strokeOpacity={0.3} />)}
          <line x1={0} x2={W} y1={90} y2={90} stroke={C.rose} strokeWidth={2.6} />
          {T(W / 2, 186, "交角不整合", { size: 16, w: 800 })}
        </g>
        <g transform="translate(220,0)">
          {[0, 1].map((k) => <rect key={k} x={0} y={30 + k * 22} width={W} height={22} fill={C.sky} fillOpacity={k ? 0.2 : 0.35} stroke={INK} strokeOpacity={0.3} />)}
          <path d={`M0,74 ${Array.from({ length: 11 }, (_, k) => `L${k * 20},${74 + (k % 3 === 1 ? 10 : k % 2 ? 4 : 0)}`).join(" ")} L${W},76 L${W},170 L0,170 Z`} fill={C.gold} fillOpacity={0.3} stroke={INK} strokeOpacity={0.3} />
          {[100, 125, 150].map((y) => <line key={y} x1={0} x2={W} y1={y} y2={y} stroke={INK} strokeOpacity={0.3} />)}
          <path d={`M0,74 ${Array.from({ length: 11 }, (_, k) => `L${k * 20},${74 + (k % 3 === 1 ? 10 : k % 2 ? 4 : 0)}`).join(" ")} L${W},76`} fill="none" stroke={C.rose} strokeWidth={2.6} />
          {[20, 60, 110, 160].map((x) => <circle key={x} cx={x} cy={70} r={3.5} fill={INK} fillOpacity={0.45} />)}
          {T(W / 2, 186, "假整合", { size: 16, w: 800 })}
        </g>
        <g transform="translate(430,0)">
          {[0, 1, 2].map((k) => <rect key={k} x={0} y={30 + k * 20} width={W} height={20} fill={k % 2 ? C.sky : C.teal} fillOpacity={0.3} stroke={INK} strokeOpacity={0.3} />)}
          <rect x={0} y={90} width={W} height={80} fill={C.rose} fillOpacity={0.45} />
          {Array.from({ length: 50 }, (_, i) => <circle key={i} cx={8 + ((i * 41) % 186)} cy={98 + ((i * 29) % 66)} r={1.4} fill={INK} fillOpacity={0.5} />)}
          <line x1={0} x2={W} y1={90} y2={90} stroke={C.orange} strokeWidth={2.6} />
          {T(W / 2, 140, "花崗岩或變質岩", { size: 10 })}
          {T(W / 2, 186, "非整合", { size: 16, w: 800 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── L09：四種地震波怎麼晃 ───────── */
export function SeismicWavesFig() {
  const panel = (ox: number, oy: number, kind: "P" | "S" | "L" | "R", title: string, sub: string) => {
    const nx = 26, ny = 6, dx = 10.5, dy = 11;
    const u = (i: number, j: number): [number, number] => {
      const x = i * dx, z = j;
      const ph = (2 * Math.PI * x) / 120;
      if (kind === "P") return [5 * Math.sin(ph), 0];
      if (kind === "S" || kind === "L") return [0, 5 * Math.sin(ph)];
      const dec = Math.exp(-z / 3);
      return [4.5 * dec * Math.sin(ph), -4.5 * dec * Math.cos(ph)];
    };
    const P = (i: number, j: number): [number, number] => {
      const [a, b] = u(i, j);
      return [ox + 10 + i * dx + a, oy + 30 + j * dy + b];
    };
    return (
      <g key={kind}>
        {Array.from({ length: ny }, (_, j) => <polyline key={`h${j}`} points={poly(Array.from({ length: nx }, (_, i) => P(i, j)))} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={0.8} />)}
        {Array.from({ length: nx }, (_, i) => <polyline key={`v${i}`} points={poly(Array.from({ length: ny }, (_, j) => P(i, j)))} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={0.8} />)}
        <line x1={ox + 200} y1={oy + 18} x2={ox + 280} y2={oy + 18} stroke={C.orange} strokeWidth={2} markerEnd="url(#sw-o)" />
        {T(ox + 10, oy + 14, title, { size: 11.5, w: 800, a: "start" })}
        {T(ox + 150, oy + 106, sub, { size: 9.5 })}
      </g>
    );
  };
  return (
    <Fig caption="四種地震波，橘色箭頭是波前進的方向。P 波（縱波、疏密波）：質點沿著前進方向前後推擠，固體、液體、氣體都能傳，最快（地殼約 6 km/s），地表感覺上下跳。S 波（橫波）：質點垂直前進方向晃，只能在固體中傳（液體沒有剪力強度），約 3.5 km/s，感覺左右搖。洛夫波：表面波，質點在水平面上左右晃（從上往下看），比 S 波慢一點。雷利波：表面波，質點在垂直面上走逆向橢圓（像海浪），振幅往下快速變小，最慢、通常振幅最大。速度：P > S > Love > Rayleigh；投影片的經驗比例 P ≈ 1.7 S、L ≈ 0.9 S。" source="普地 葉老 L09 p.11–22">
      <svg viewBox="0 0 310 490" className="ix-svg" role="img" aria-label="P、S、洛夫、雷利波的質點運動" style={{ maxWidth: 460, margin: "0 auto", display: "block" }}>
        <Marks p="sw" />
        {panel(0, 0, "P", "P 波（體波）", "前後推擠（疏密）")}
        {panel(0, 122, "S", "S 波（體波）", "垂直前進方向晃（側視）")}
        {panel(0, 244, "L", "洛夫波（表面波）", "水平左右晃（俯視）")}
        {panel(0, 366, "R", "雷利波（表面波）", "地表走橢圓、往下變小（側視）")}
      </svg>
    </Fig>
  );
}

/* ───────── L09：地球內部的速度與密度剖面 ───────── */
const PREM: [number, number, number, number][] = [
  [0, 5.8, 3.2, 2.6], [35, 6.8, 3.9, 2.9], [35, 8.04, 4.48, 3.38], [80, 8.05, 4.48, 3.38], [150, 7.9, 4.4, 3.37], [220, 8.0, 4.42, 3.36], [220, 8.56, 4.64, 3.44],
  [410, 9.03, 4.87, 3.54], [410, 9.36, 5.07, 3.72], [660, 10.2, 5.57, 3.99], [660, 10.75, 5.95, 4.38], [2741, 13.68, 7.27, 5.49], [2891, 13.72, 7.26, 5.57],
  [2891, 8.06, 0, 9.9], [5150, 10.36, 0, 12.17], [5150, 11.03, 3.5, 12.76], [6371, 11.26, 3.67, 13.09],
];
export function EarthProfileFig() {
  const X = (v: number) => 60 + v * 22;
  const Y = (z: number) => 22 + z * 0.045;
  const line = (k: 1 | 2 | 3, c: string) => <polyline points={poly(PREM.map((r) => [X(r[k]), Y(r[0])]))} fill="none" stroke={c} strokeWidth={2.2} />;
  const bands: [number, number, string, string][] = [
    [0, 410, "上部地函", C.sage], [410, 660, "過渡帶", C.teal], [660, 2891, "下部地函", C.sage], [2891, 5150, "外核（液態）", C.orange], [5150, 6371, "內核（固態）", C.gold],
  ];
  return (
    <Fig caption="地球內部的 P 波速度、S 波速度與密度（依 PREM 模型的大概值）。化學分層：地殼（花崗岩質、玄武岩質）／地函（橄欖岩）／地核（鐵、鎳）。物理分層：岩石圈（剛性）／軟流圈（低速帶，接近熔點、較軟）／中氣圈／外核（S 波消失＝液態）／內核（S 波又出現＝固態）。主要的不連續面：莫荷面（地殼底，P 波從 6–7 跳到 8 km/s 以上）、410 與 660 km（橄欖石變成更緊密的同質異形體）、2891 km 古登堡面（核幔邊界，P 波驟降、S 波消失）、5150 km 雷曼面（內外核邊界）。地殼太薄，在這個比例下只是一條線。" source="普地 葉老 L09 p.39–58；Dziewonski & Anderson (1981) PREM">
      <svg viewBox="0 0 400 330" className="ix-svg" role="img" aria-label="地球內部速度與密度剖面">
        {bands.map(([a, b, n, c]) => (
          <g key={n}>
            <rect x={60} y={Y(a)} width={310} height={Y(b) - Y(a)} fill={c} fillOpacity={0.1} />
            {T(368, (Y(a) + Y(b)) / 2 + 4, n, { size: 9.5, a: "end" })}
          </g>
        ))}
        {[0, 1000, 2000, 3000, 4000, 5000, 6000].map((z) => (
          <g key={z}>
            <line x1={56} x2={60} y1={Y(z)} y2={Y(z)} stroke={INK} />
            {T(52, Y(z) + 3, `${z}`, { size: 9, a: "end" })}
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10, 12, 14].map((v) => <g key={v}>{T(X(v), 16, `${v}`, { size: 9 })}</g>)}
        <line x1={60} x2={60} y1={Y(0)} y2={Y(6371)} stroke={INK} />
        <line x1={60} x2={370} y1={Y(0)} y2={Y(0)} stroke={INK} />
        <text x={14} y={Y(3200)} transform={`rotate(-90 14 ${Y(3200)})`} textAnchor="middle" style={{ fontSize: 10 }}>深度（km）</text>
        {line(1, C.blue)}
        {line(2, C.rose)}
        {line(3, C.gold)}
        {T(X(13.9), Y(2500), "Vp", { size: 11, w: 800, c: C.blue })}
        {T(X(7.6), Y(2500), "Vs", { size: 11, w: 800, c: C.rose })}
        {T(X(5.2), Y(2300), "密度", { size: 10.5, w: 800, c: C.gold })}
        {T(X(1.2), Y(4000), "Vs = 0", { size: 10, w: 700, c: C.rose, a: "start" })}
        {T(X(12.5), Y(6200), "km/s 或 g/cm³", { size: 9 })}
        <line x1={60} x2={370} y1={Y(2891)} y2={Y(2891)} stroke={INK} strokeDasharray="4 3" />
        <line x1={60} x2={370} y1={Y(5150)} y2={Y(5150)} stroke={INK} strokeDasharray="4 3" />
        {T(64, Y(2891) - 4, "古登堡面 2891 km", { size: 9, a: "start" })}
        {T(64, Y(5150) - 4, "雷曼面 5150 km", { size: 9, a: "start" })}
      </svg>
    </Fig>
  );
}

/* ───────── L10：地表抬升 = 岩石抬升 − 剝蝕 ───────── */
export function UpliftBalanceFig() {
  return (
    <Fig caption="三個「抬升」要分清楚。岩石抬升（rock uplift）：某一塊岩石相對海平面往上移多少；剝蝕（exhumation）：這塊岩石上面被侵蝕掉多少，它離地表近了多少；地表抬升（surface uplift）：平均地表高度變了多少。地表抬升 = 岩石抬升 − 剝蝕。所以山不一定越來越高：抬升和侵蝕一樣快時，地表高度不變，岩石卻一路從深處被帶到地表（台灣中央山脈的變質岩就是這樣出露的）。" source="普地 葉老 L10 p.5；England & Molnar (1990)">
      <svg viewBox="0 0 400 180" className="ix-svg" role="img" aria-label="地表抬升與剝蝕">
        <Marks p="ub" />
        <line x1={10} x2={390} y1={150} y2={150} stroke={C.blue} strokeDasharray="5 4" />
        {T(386, 164, "海平面", { size: 9, a: "end", c: C.blue })}
        <polygon points="30,150 70,110 110,150" fill={C.brown} fillOpacity={0.35} stroke={INK} />
        <circle cx={70} cy={138} r={5} fill={C.rose} />
        {T(70, 172, "之前", { size: 10.5, w: 700 })}
        <polygon points="220,150 275,80 330,150" fill={C.brown} fillOpacity={0.35} stroke={INK} />
        <polygon points="250,112 275,50 300,112" fill="none" stroke={INK} strokeDasharray="4 3" />
        {T(275, 44, "被侵蝕掉的部分", { size: 9 })}
        <circle cx={275} cy={98} r={5} fill={C.rose} />
        <line x1={355} y1={138} x2={355} y2={100} stroke={C.rose} strokeWidth={2.2} markerEnd="url(#ub-r)" />
        {T(362, 122, "岩石抬升", { size: 9.5, a: "start", c: C.rose })}
        <line x1={345} y1={50} x2={345} y2={80} stroke={C.orange} strokeWidth={2.2} markerEnd="url(#ub-o)" />
        {T(352, 68, "剝蝕", { size: 9.5, a: "start", c: C.orange })}
        <line x1={200} y1={110} x2={200} y2={82} stroke={C.teal} strokeWidth={2.2} markerEnd="url(#ub-t)" />
        {T(196, 100, "地表抬升", { size: 9.5, a: "end", c: C.teal })}
        <line x1={110} x2={330} y1={110} y2={110} stroke={INK} strokeOpacity={0.3} strokeDasharray="2 3" />
        {T(275, 172, "之後", { size: 10.5, w: 700 })}
        <line x1={150} y1={120} x2={190} y2={120} stroke={INK} markerEnd="url(#ub-k)" />
      </svg>
    </Fig>
  );
}

/* ───────── L11：塊體運動的五種型式 ───────── */
export function MassWastingFig() {
  const slope = (ox: number) => <polygon points={`${ox},150 ${ox},40 ${ox + 40},40 ${ox + 110},150`} fill={C.brown} fillOpacity={0.25} stroke={INK} />;
  return (
    <Fig caption="塊體運動依移動方式分類（另外再看物質是岩石或未固結的土石、速度快或慢）。墜落：岩塊從陡崖分離、自由落下，在崖腳堆成崖錐，速度 v = √(2gh)。傾覆：岩塊沿著節理往前翻倒。滑動：沿一個面整塊滑下；面是平的叫平移滑動（常沿層面、節理），面是往上凹的弧形叫崩移（旋轉滑動，滑下的頂部往後仰）。流動：土石和水、空氣混在一起像流體一樣流（土石流、泥流、土流、潛移）。側潰：底下的軟弱層（常是地震時液化的砂）流動，上面的岩塊裂開、往側邊散開。" source="普地 葉老 L11 Mass Wasting p.11；潘國樑（1996）">
      <svg viewBox="0 0 390 370" className="ix-svg" role="img" aria-label="塊體運動的型式" style={{ maxWidth: 560, margin: "0 auto", display: "block" }}>
        <Marks p="mw" />
        <g>{slope(5)}<rect x={38} y={40} width={14} height={18} fill={C.gold} stroke={INK} /><rect x={66} y={92} width={12} height={12} fill={C.gold} stroke={INK} transform="rotate(30 72 98)" /><path d="M52,58 q16,10 18,32" stroke={C.orange} strokeWidth={2} fill="none" strokeDasharray="4 3" markerEnd="url(#mw-o)" />{T(60, 172, "墜落 fall", { size: 11, w: 800 })}</g>
        <g>{slope(132)}<rect x={160} y={18} width={14} height={30} fill={C.gold} stroke={INK} transform="rotate(25 174 48)" /><path d="M170,22 q14,0 20,16" stroke={C.orange} strokeWidth={2} fill="none" markerEnd="url(#mw-o)" />{T(187, 172, "傾覆 topple", { size: 11, w: 800 })}</g>
        <g>{slope(259)}<path d="M290,48 C300,90 330,110 360,120 L345,100 C330,90 315,75 305,48 Z" fill={C.gold} stroke={INK} /><path d="M300,62 q20,30 44,44" stroke={C.orange} strokeWidth={2} fill="none" markerEnd="url(#mw-o)" />{T(314, 172, "滑動 slide（崩移）", { size: 11, w: 800 })}</g>
        <g transform="translate(-381,190)">{slope(386)}<path d="M420,44 C440,80 460,110 500,140 C470,150 450,145 440,130 C430,110 424,80 420,44" fill={C.clay} fillOpacity={0.6} stroke={INK} />{[0, 1, 2].map((k) => <circle key={k} cx={446 + k * 14} cy={110 + k * 9} r={3} fill={INK} fillOpacity={0.5} />)}{T(441, 172, "流動 flow", { size: 11, w: 800 })}</g>
        <g transform="translate(-375,190)">
          <rect x={515} y={100} width={120} height={50} fill={C.sky} fillOpacity={0.35} stroke={INK} />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={520 + k * 30} y={70 + (k % 2) * 6} width={24} height={30} fill={C.gold} stroke={INK} transform={`rotate(${(k - 1.5) * 6} ${532 + k * 30} 100)`} />)}
          <line x1={570} y1={128} x2={620} y2={128} stroke={C.orange} strokeWidth={2} markerEnd="url(#mw-o)" />
          {T(575, 145, "軟弱層（液化）", { size: 9 })}
          {T(575, 172, "側潰 lateral spread", { size: 11, w: 800 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── L11（河流）：曲流 ───────── */
export function MeanderFig() {
  const river = "M10,60 C70,60 80,150 140,150 C200,150 200,60 260,60 C320,60 330,150 390,150";
  return (
    <Fig caption="曲流（meander）。河道彎曲時，外側（攻擊坡）水深、流速快，持續侵蝕成陡岸；內側（滑走坡）水淺、流速慢，砂礫堆成河曲沙洲（point bar）。所以曲流會往外側、往下游慢慢移動；兩個彎越靠越近，洪水時河水直接切過頸部（頸部截流），留下的舊彎道被堵起來就是牛軛湖。洪水溢出河道時，最粗的沙最先在河岸邊堆下來，形成自然堤；更細的泥流到外側低窪處，成為後沼（back swamp）。" source="普地 葉老 L11 Stream p.34–37、p.69">
      <svg viewBox="0 0 400 230" className="ix-svg" role="img" aria-label="曲流">
        <rect x={0} y={20} width={400} height={170} fill={C.sage} fillOpacity={0.12} />
        <path d={river} fill="none" stroke={C.blue} strokeWidth={14} strokeOpacity={0.55} strokeLinecap="round" />
        <path d={river} fill="none" stroke={C.gold} strokeWidth={22} strokeOpacity={0.25} />
        <path d="M118,134 C135,138 155,138 162,134 L150,126 Z" fill={C.gold} fillOpacity={0.8} />
        <path d="M238,76 C252,72 270,72 282,76 L262,84 Z" fill={C.gold} fillOpacity={0.8} />
        <path d="M300,175 C320,195 360,195 370,175 C360,165 320,165 300,175 Z" fill={C.blue} fillOpacity={0.45} stroke={INK} strokeOpacity={0.5} />
        {T(140, 128, "河曲沙洲", { size: 9.5, w: 700 })}
        {T(140, 178, "攻擊坡（侵蝕）", { size: 9.5, w: 700, c: C.rose })}
        {T(260, 100, "河曲沙洲（堆積）", { size: 9.5, w: 700 })}
        {T(260, 40, "攻擊坡", { size: 9.5, w: 700, c: C.rose })}
        {T(335, 208, "牛軛湖", { size: 9.5, w: 700 })}
        {T(60, 34, "氾濫平原、後沼", { size: 9.5 })}
        {T(386, 133, "自然堤", { size: 9, a: "end" })}
      </svg>
    </Fig>
  );
}

/* ───────── L11（河流）：三角洲 ───────── */
export function DeltaTypesFig() {
  return (
    <Fig caption="三角洲的形狀看哪一種營力最強。河流主導：河水帶來的沙多、波浪和潮汐弱，分流一直往海裡伸，形成鳥足狀（密西西比河）。潮汐主導：漲退潮的往返流把沙洲拉成和海岸垂直的長條，河口呈喇叭狀（恆河–布拉馬普特拉河）。波浪主導：波浪和沿岸流把沙推平、沿著海岸分散，海岸線圓滑、有一排排海灘脊（尼羅河）。右邊是剖面：粗粒、陡的前積層是三角洲往前長的主體，上面是平的頂積層，前端海底是薄而細的底積層。" source="普地 葉老 L11 Stream p.42–44、p.67；L14 p.45">
      <svg viewBox="0 0 330 390" className="ix-svg" role="img" aria-label="三種三角洲與三角洲剖面" style={{ maxWidth: 520, margin: "0 auto", display: "block" }}>
        <g transform="translate(0,0)">
          <rect x={0} y={0} width={160} height={160} fill={C.blue} fillOpacity={0.12} />
          <rect x={0} y={0} width={160} height={40} fill={C.sage} fillOpacity={0.3} />
          <path d="M80,0 L80,40 M80,40 L50,110 M80,40 L80,130 M80,40 L112,108 M80,80 L62,124 M80,80 L100,128" stroke={C.blue} strokeWidth={3} />
          <path d="M80,40 C40,60 30,110 46,118 C56,108 60,122 66,130 C74,140 86,140 94,132 C100,122 106,114 118,112 C126,90 120,60 80,40 Z" fill={C.gold} fillOpacity={0.45} />
          {T(80, 178, "河流主導（鳥足狀）", { size: 10.5, w: 800 })}
        </g>
        <g transform="translate(168,0)">
          <rect x={0} y={0} width={160} height={160} fill={C.blue} fillOpacity={0.12} />
          <rect x={0} y={0} width={160} height={40} fill={C.sage} fillOpacity={0.3} />
          <path d="M20,40 C50,60 60,80 50,120 L110,120 C100,80 110,60 140,40 Z" fill={C.gold} fillOpacity={0.4} />
          {[60, 80, 100].map((x) => <ellipse key={x} cx={x} cy={88} rx={5} ry={26} fill={C.gold} fillOpacity={0.7} />)}
          <path d="M80,0 L80,50" stroke={C.blue} strokeWidth={3} />
          <path d="M130,70 L130,110 M136,110 L136,70" stroke={INK} strokeWidth={1.5} />
          {T(80, 178, "潮汐主導（長條沙洲）", { size: 10.5, w: 800 })}
        </g>
        <g transform="translate(0,198)">
          <rect x={0} y={0} width={160} height={160} fill={C.blue} fillOpacity={0.12} />
          <rect x={0} y={0} width={160} height={40} fill={C.sage} fillOpacity={0.3} />
          <path d="M0,40 C40,44 60,90 80,96 C100,90 120,44 160,40 Z" fill={C.gold} fillOpacity={0.5} />
          {[0, 1, 2].map((k) => <path key={k} d={`M${14 + k * 6},${44 + k * 2} C50,${50 + k * 12} 64,${80 + k * 4} 80,${84 + k * 3}`} fill="none" stroke={INK} strokeOpacity={0.4} />)}
          <path d="M80,0 L80,92" stroke={C.blue} strokeWidth={3} />
          {[0, 1, 2].map((k) => <path key={k} d={`M10,${120 + k * 12} q35,-8 70,0 q35,8 70,0`} fill="none" stroke={C.blue} strokeWidth={1.6} />)}
          {T(80, 178, "波浪主導（弧形、平滑）", { size: 10.5, w: 800 })}
        </g>
        <g transform="translate(178,206)">
          <rect x={0} y={0} width={145} height={150} fill={C.blue} fillOpacity={0.12} />
          <polygon points="0,40 70,40 120,120 145,128 145,150 0,150" fill={C.gold} fillOpacity={0.15} stroke={INK} strokeOpacity={0.3} />
          <polygon points="0,30 80,30 80,40 0,40" fill={C.sage} fillOpacity={0.6} stroke={INK} />
          {[0, 1, 2, 3].map((k) => <line key={k} x1={40 + k * 12} y1={40} x2={90 + k * 12} y2={120} stroke={INK} strokeOpacity={0.5} />)}
          <line x1={90} y1={128} x2={145} y2={134} stroke={INK} strokeOpacity={0.5} />
          {T(40, 24, "頂積層", { size: 9.5 })}
          {T(80, 90, "前積層", { size: 9.5, w: 700 })}
          {T(118, 146, "底積層", { size: 9.5 })}
          {T(72, 168, "三角洲剖面", { size: 10.5, w: 800 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── L12：含水層、自流井、棲止水 ───────── */
export function AquiferFig() {
  return (
    <Fig caption="地下水的幾種狀況。非侷限含水層：上面沒有不透水層蓋住，水面就是地下水面，井打到地下水面以下才有水。侷限含水層：夾在兩層不透水層（頁岩、黏土）之間，在高處的補注區吃水；因為補注區比較高，含水層裡的水有壓力，井打穿上面的不透水層，水會自己往上升到「測壓水面」（虛線），高過地面就自己噴出來（自流井），沒高過地面的是不自噴的自流井。棲止水：一小片不透水的黏土透鏡體把水攔在主要地下水面之上。不透水層在山坡出露的地方，水沿著它流出來，就是泉。" source="普地 葉老 L12 p.24–37">
      <svg viewBox="0 0 400 250" className="ix-svg" role="img" aria-label="含水層與自流井">
        <path d="M0,40 C40,30 80,50 120,80 C160,110 220,120 400,124 L400,250 L0,250 Z" fill={C.gold} fillOpacity={0.15} stroke={INK} />
        <path d="M0,110 L400,190 L400,214 L0,134 Z" fill={C.blue} fillOpacity={0.35} stroke={INK} />
        <path d="M0,92 C60,96 120,98 140,108 L400,170 L400,190 L0,110 Z" fill={INK} fillOpacity={0.18} />
        <path d="M0,134 L400,214 L400,250 L0,250 Z" fill={INK} fillOpacity={0.18} />
        <line x1={0} x2={400} y1={44} y2={104} stroke={C.blue} strokeDasharray="6 4" strokeWidth={1.6} />
        {T(210, 66, "測壓水面（侷限含水層的水能升到的高度）", { size: 9, c: C.blue })}
        <path d="M120,96 C200,128 300,138 400,140" fill="none" stroke={C.blue} strokeWidth={1.8} />
        {T(392, 152, "地下水面", { size: 9, a: "end", c: C.blue })}
        <rect x={270} y={88} width={6} height={110} fill="hsl(var(--card))" stroke={INK} />
        <path d="M273,88 C268,70 262,70 258,82 M273,88 C278,70 284,70 288,82" fill="none" stroke={C.blue} strokeWidth={2} />
        {T(273, 58, "自流井（自噴）", { size: 9.5, w: 700 })}
        <rect x={350} y={110} width={6} height={95} fill="hsl(var(--card))" stroke={INK} />
        <rect x={351} y={118} width={4} height={87} fill={C.blue} fillOpacity={0.6} />
        {T(353, 104, "不自噴", { size: 9 })}
        <rect x={200} y={112} width={6} height={22} fill="hsl(var(--card))" stroke={INK} />
        {T(203, 106, "淺井", { size: 9 })}
        <ellipse cx={80} cy={62} rx={28} ry={5} fill={INK} fillOpacity={0.35} />
        <path d="M54,60 C66,54 94,54 106,60" fill={C.blue} fillOpacity={0.5} />
        {T(80, 82, "棲止水", { size: 9 })}
        {T(30, 128, "侷限含水層（砂岩）", { size: 9.5, w: 700, a: "start" })}
        {T(30, 104, "不透水層", { size: 9, a: "start" })}
        {T(14, 30, "補注區", { size: 9.5, w: 700, a: "start" })}
      </svg>
    </Fig>
  );
}

/* ───────── L12：石灰岩地形的演化 ───────── */
export function KarstFig() {
  const lime = (ox: number) => (
    <g>
      <rect x={ox} y={40} width={200} height={120} fill={C.sky} fillOpacity={0.15} stroke={INK} />
      {[70, 100, 130].map((y) => <line key={y} x1={ox} x2={ox + 200} y1={y} y2={y} stroke={INK} strokeOpacity={0.25} />)}
      {[40, 90, 140, 180].map((x) => <line key={x} x1={ox + x} x2={ox + x} y1={40} y2={160} stroke={INK} strokeOpacity={0.25} />)}
    </g>
  );
  return (
    <Fig caption="石灰岩地形（喀斯特）的演化。① 雨水溶了 CO₂ 變成弱碳酸，沿著節理和層面往下滲，CaCO₃ + H₂O + CO₂ → Ca²⁺ + 2HCO₃⁻，把裂隙溶寬。② 在地下水面附近溶蝕最快，連成水平的洞穴系統；洞頂滴水時 CO₂ 逸出、CaCO₃ 又沉澱，長出鐘乳石（往下）、石筍（往上）、兩者相連成石柱。地表河流從陷穴（流入口）鑽進地下、成為下潛溪，在別處湧出。③ 地下水面下降、洞穴越來越大，洞頂塌陷成陷穴、連成谷地，最後只剩抗溶的岩塊立在平地上（塔狀喀斯特，如桂林）。" source="普地 葉老 L12 p.38–54">
      <svg viewBox="0 0 425 385" className="ix-svg" role="img" aria-label="喀斯特地形的演化" style={{ maxWidth: 600, margin: "0 auto", display: "block" }}>
        {lime(5)}
        {[45, 95, 145].map((x) => <path key={x} d={`M${5 + x},40 L${5 + x},110`} stroke={C.blue} strokeWidth={3} strokeOpacity={0.6} />)}
        <line x1={5} x2={205} y1={120} y2={120} stroke={C.blue} strokeDasharray="5 3" />
        {T(105, 180, "① 沿節理溶蝕", { size: 11, w: 800 })}
        {lime(220)}
        <path d="M240,40 C250,60 270,60 280,40 Z" fill="hsl(var(--card))" stroke={INK} />
        <path d="M232,108 C260,96 300,96 330,104 C360,112 390,104 412,108 L412,122 C380,126 340,128 300,124 C270,122 250,124 232,122 Z" fill="hsl(var(--card))" stroke={INK} />
        {[270, 300, 350, 380].map((x) => <polygon key={x} points={`${x - 3},100 ${x + 3},100 ${x},${110 + (x % 3) * 2}`} fill={INK} fillOpacity={0.5} />)}
        {[285, 340].map((x) => <polygon key={x} points={`${x - 4},122 ${x + 4},122 ${x},112`} fill={INK} fillOpacity={0.5} />)}
        <line x1={220} x2={420} y1={124} y2={124} stroke={C.blue} strokeDasharray="5 3" />
        {T(260, 34, "陷穴", { size: 9 })}
        {T(320, 92, "洞穴、鐘乳石、石筍", { size: 9 })}
        {T(320, 180, "② 地下水面附近形成洞穴", { size: 11, w: 800 })}
        <g transform="translate(-322,195)">
        <rect x={435} y={130} width={200} height={30} fill={C.sky} fillOpacity={0.15} stroke={INK} />
        {[[450, 50], [505, 70], [570, 40], [610, 85]].map(([x, top], i) => (
          <path key={i} d={`M${x},130 C${x - 4},${top + 20} ${x + 4},${top} ${x + 15},${top} C${x + 26},${top} ${x + 32},${top + 20} ${x + 28},130 Z`} fill={C.sky} fillOpacity={0.3} stroke={INK} />
        ))}
        <line x1={435} x2={635} y1={150} y2={150} stroke={C.blue} strokeDasharray="5 3" />
        {T(535, 180, "③ 塌陷、剩下孤立的峰（塔狀）", { size: 11, w: 800 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── L14：被動大陸邊緣到大洋中脊 ───────── */
export function PassiveMarginFig() {
  const prof: [number, number][] = [[0, 30], [20, 40], [120, 44], [150, 46], [200, 130], [260, 170], [300, 186], [380, 190], [400, 186], [410, 190], [420, 184], [430, 190], [450, 120], [462, 112], [470, 120], [490, 182], [520, 176], [560, 140], [590, 108], [600, 116], [610, 108], [640, 140]];
  return (
    <Fig caption="被動大陸邊緣（大西洋型，大陸和海洋在同一個板塊上，沒有隱沒）從岸邊到大洋中脊的海底地形（垂直方向誇大很多）。大陸棚：平緩（約 0.1°），水深到約 130–200 m 的陸棚邊緣；大陸坡：突然變陡（約 4°），被海底峽谷切穿，濁流沿峽谷往下流；大陸隆堆：濁流的沉積物在坡腳堆成深海扇；深海平原：水深 4–5 km，被細粒沉積物蓋平，是地球上最平的地方；再往外是深海丘陵、海底山（頂部被浪削平又沉下去的叫海桌山），最後到中洋脊和中間的裂谷。主動大陸邊緣（太平洋型）沒有寬的陸棚和隆堆，陸坡直接下到海溝。" source="普地 葉老 L14 p.9–18">
      <div style={{ overflowX: "auto" }}>
      <svg viewBox="0 0 640 230" className="ix-svg" style={{ minWidth: 560 }} role="img" aria-label="被動大陸邊緣的海底地形">
        <rect x={0} y={40} width={640} height={160} fill={C.blue} fillOpacity={0.12} />
        <polygon points={poly([...prof, [640, 220], [0, 220]])} fill={C.gold} fillOpacity={0.3} stroke={INK} />
        <polygon points="0,40 0,26 20,30 20,40" fill={C.sage} />
        <path d="M170,80 L178,110 L186,86" fill="none" stroke={INK} strokeOpacity={0.6} />
        {T(70, 60, "大陸棚", { size: 10.5, w: 800 })}
        {T(150, 36, "陸棚邊緣", { size: 9 })}
        {T(205, 100, "大陸坡", { size: 10.5, w: 800 })}
        {T(184, 124, "海底峽谷", { size: 9 })}
        {T(265, 154, "大陸隆堆（深海扇）", { size: 10, w: 700 })}
        {T(340, 210, "深海平原", { size: 10.5, w: 800 })}
        {T(415, 206, "深海丘陵", { size: 9 })}
        {T(458, 104, "海桌山", { size: 9.5 })}
        {T(600, 98, "中洋脊（中間是裂谷）", { size: 10, w: 700 })}
        {T(4, 16, "大陸", { size: 9.5, a: "start" })}
        {T(636, 224, "垂直誇大約 100 倍", { size: 8.5, a: "end" })}
      </svg>
      </div>
    </Fig>
  );
}

/* ───────── L14：波浪屈折 ───────── */
export function WaveRefractionFig() {
  const coast = (x: number) => 205 - 70 * Math.exp(-(((x - 200) / 60) ** 2));
  const xs = Array.from({ length: 81 }, (_, i) => i * 5);
  const crests = [0, 1, 2, 3, 4, 5].map((k) => {
    const t = k / 5;
    return poly(xs.map((x) => [x, lerp(30 + k * 26, coast(x) - 10 - (5 - k) * 14, t ** 1.3)] as [number, number]));
  });
  const ray = (x0: number, x1: number) => `M${x0},18 C${x0},90 ${lerp(x0, x1, 0.6)},${coast(x1) - 50} ${x1},${coast(x1) - 4}`;
  return (
    <Fig caption="波浪屈折（wave refraction）。波浪從外海斜斜靠近不規則的海岸時，先碰到淺水的那一段先變慢（淺水波速 √(gh)），整條波峰線就轉向、越來越和等深線平行。垂直波峰的「波向線」（橘色）在岬角匯聚、能量集中，岬角被強烈侵蝕（海崖、海蝕洞、海拱、海柱）；在海灣發散、能量分散，沙子在灣內堆成海灘。長時間下來，曲折的海岸會被修得越來越平直。" source="普地 葉老 L14 p.27–29">
      <svg viewBox="0 0 400 240" className="ix-svg" role="img" aria-label="波浪屈折">
        <Marks p="wr" />
        <rect x={0} y={0} width={400} height={240} fill={C.blue} fillOpacity={0.12} />
        <polygon points={poly([...xs.map((x) => [x, coast(x)] as [number, number]), [400, 240], [0, 240]])} fill={C.gold} fillOpacity={0.45} stroke={INK} />
        {crests.map((p, i) => <polyline key={i} points={p} fill="none" stroke={C.blue} strokeWidth={1.8} />)}
        {[150, 175, 225, 250].map((x) => <path key={x} d={ray(x, lerp(200, x, 0.3))} fill="none" stroke={C.orange} strokeWidth={1.6} markerEnd="url(#wr-o)" />)}
        {[40, 90, 310, 360].map((x) => <path key={x} d={ray(x, x < 200 ? x - 20 : x + 20)} fill="none" stroke={C.orange} strokeWidth={1.6} markerEnd="url(#wr-o)" />)}
        {T(200, 160, "岬角：能量集中、侵蝕", { size: 10, w: 800 })}
        {T(60, 226, "海灣：能量分散、堆積海灘", { size: 9.5 })}
        {T(340, 226, "海灣", { size: 9.5 })}
        {T(390, 14, "波峰（藍）、波向線（橘）", { size: 9, a: "end" })}
      </svg>
    </Fig>
  );
}

/* ───────── L14：珊瑚礁三型（達爾文的沉降說） ───────── */
export function ReefFig() {
  const panel = (ox: number, sink: number, title: string, show: boolean) => (
    <g transform={`translate(${ox},0)`}>
      <rect x={0} y={60} width={200} height={90} fill={C.blue} fillOpacity={0.15} />
      {show && <path d={`M30,150 C60,${60 + sink} 80,${30 + sink} 100,${30 + sink} C120,${30 + sink} 140,${60 + sink} 170,150 Z`} fill={C.brown} fillOpacity={0.45} stroke={INK} />}
      <path d={`M${sink ? 26 : 52},60 l14,0 l${sink ? -6 : 0},40`} fill="none" stroke={C.rose} strokeWidth={6} />
      <path d={`M${sink ? 174 : 148},60 l-14,0 l${sink ? 6 : 0},40`} fill="none" stroke={C.rose} strokeWidth={6} />
      {T(100, 172, title, { size: 16, w: 800 })}
    </g>
  );
  return (
    <Fig caption="珊瑚礁三型與達爾文的沉降說。珊瑚只能長在溫暖、清澈、有陽光的淺海（約 30 m 內）。裙礁緊貼著火山島的岸邊；火山島慢慢下沉（板塊離開熱點、冷卻變重），珊瑚往上長來維持在淺水，礁和島之間隔出潟湖，成為堡礁（大堡礁）；島完全沉到海面下，只剩一圈礁圍著潟湖，就是環礁。" source="普地 葉老 L14 p.53–54">
      <svg viewBox="0 0 640 180" className="ix-svg" role="img" aria-label="裙礁、堡礁、環礁">
        <line x1={0} x2={640} y1={60} y2={60} stroke={C.blue} strokeWidth={1.4} />
        {panel(10, 0, "裙礁", true)}
        {panel(220, 40, "堡礁（有潟湖）", true)}
        {panel(430, 80, "環礁", false)}
        <path d="M530,150 C560,110 580,96 590,96" fill="none" stroke={INK} strokeOpacity={0.4} strokeDasharray="4 3" />
        {T(320, 82, "潟湖", { size: 13 })}
        {T(530, 82, "潟湖", { size: 13 })}
        {T(320, 20, "島下沉、珊瑚往上長 →", { size: 14 })}
      </svg>
    </Fig>
  );
}

/* ───────── L15：冰川地形 ───────── */
export function GlacialFormsFig() {
  return (
    <Fig caption="冰川侵蝕與堆積地形。左：河流切的是 V 形谷；冰川整個谷都塞滿冰、從底部和兩側一起磨，切成 U 形谷；支流冰川切得淺，冰融後支谷高掛在主谷壁上，成為懸谷（常有瀑布）。中：山頂的冰斗被挖得越來越深，兩個冰斗背靠背把中間的山脊削成刀刃狀的刃嶺，三個以上的冰斗圍出尖尖的角峰（馬特洪峰）；冰斗底部積水是冰斗湖。右：同樣是冰川方向上的小山，鼓丘是冰磧物堆成的，迎冰面（上游）陡、背冰面緩；羊背石是基岩，迎冰面被磨得平滑緩、背冰面被拔蝕成陡而粗糙——兩者的陡面方向相反。" source="普地 葉老 L15 p.36–53">
      <svg viewBox="0 0 440 400" className="ix-svg" role="img" aria-label="冰川地形" style={{ maxWidth: 620, margin: "0 auto", display: "block" }}>
        <Marks p="gl" />
        <g>
          <path d="M10,40 L60,140 L110,40" fill="none" stroke={INK} strokeWidth={2} />
          {T(60, 160, "V 形谷（河流）", { size: 10.5, w: 700 })}
          <path d="M120,30 C125,140 210,140 215,30" fill="none" stroke={INK} strokeWidth={2} />
          <path d="M138,60 C140,80 160,82 164,62" fill="none" stroke={INK} strokeWidth={1.6} />
          {T(168, 160, "U 形谷 + 懸谷", { size: 10.5, w: 700 })}
          {T(150, 54, "懸谷", { size: 9 })}
        </g>
        <g transform="translate(225,0)">
          <path d="M10,150 L70,70 L95,30 L120,70 L150,40 L180,80 L200,150 Z" fill={C.sky} fillOpacity={0.2} stroke={INK} />
          <path d="M60,96 C70,120 100,124 110,100" fill="none" stroke={INK} strokeWidth={1.4} />
          <ellipse cx={86} cy={116} rx={14} ry={4} fill={C.blue} fillOpacity={0.6} />
          {T(95, 22, "角峰", { size: 10, w: 700 })}
          {T(150, 32, "刃嶺", { size: 10, w: 700 })}
          {T(86, 136, "冰斗、冰斗湖", { size: 9.5 })}
          {T(105, 180, "山岳冰川侵蝕地形", { size: 10.5, w: 700 })}
        </g>
        <g transform="translate(120,205)">
          <line x1={10} y1={22} x2={80} y2={22} stroke={C.blue} strokeWidth={2.2} markerEnd="url(#gl-b)" />
          {T(90, 26, "冰流方向", { size: 9.5, a: "start", c: C.blue })}
          <path d="M10,80 C20,48 40,44 60,50 C90,58 120,72 150,80 Z" fill={C.gold} fillOpacity={0.5} stroke={INK} />
          {T(80, 98, "鼓丘（冰磧物）：上游陡、下游緩", { size: 9.5 })}
          <path d="M10,150 C50,140 90,120 120,112 L126,124 L132,128 L138,150 Z" fill={C.brown} fillOpacity={0.45} stroke={INK} />
          {T(80, 168, "羊背石（基岩）：上游緩、下游陡", { size: 9.5 })}
          {T(60, 186, "上游磨蝕 → 下游拔蝕", { size: 9 })}
        </g>
      </svg>
    </Fig>
  );
}

/* ───────── 期末申論：海洋板塊隱沒到大陸板塊下的剖面 ───────── */
export function SubductionSectionFig() {
  const Y = (z: number) => 40 + z * 1.25; // z km
  const slabTop = (x: number) => (x < 150 ? 0 : Math.min(220, ((x - 150) * Math.tan(32 * Math.PI / 180)) * 1.0)); // km
  const xs = Array.from({ length: 101 }, (_, i) => 150 + i * 4.3);
  return (
    <Fig caption="海洋岩石圈隱沒到大陸岩石圈下方的剖面（期末申論題，約 0–200 km）。海洋岩石圈：最上面是深海沉積物，下面是枕狀玄武岩、席狀岩脈、輝長岩（海洋地殼），再下面是橄欖岩（岩石圈地函）。海溝靠陸側是被刮下來的沉積物和海洋地殼碎片擠成的增積岩體（混同層）。變質相：隱沒帶冷的板塊被快速帶到深處，走低溫高壓的藍色片岩相，再深變成榴輝岩相（玄武岩→榴輝岩，密度變大、把板塊往下拉）；岩漿弧底下溫度高，是綠色片岩→角閃岩→粒變岩相（高溫），岩體旁邊是角頁岩。岩漿：板塊到約 100 km 深時，含水礦物脫水，水進入上方的地函楔，降低橄欖岩的熔點而部分熔融（助熔熔融），產生玄武岩質岩漿；岩漿上升到大陸地殼底部，和地殼混合、結晶分異，在地表噴出安山岩（火山弧），在地下冷卻成花崗閃長岩、閃長岩的岩基。地震：淺的地震在海溝附近和上覆地殼；沿著隱沒板塊往下排成傾斜的班尼奧夫帶，最深約 700 km。" source="普地 期末申論題；L02、L04、L06、葉老 L09 綜合">
      <div style={{ overflowX: "auto" }}>
      <svg viewBox="0 0 640 330" className="ix-svg" style={{ minWidth: 560 }} role="img" aria-label="隱沒帶剖面">
        <rect x={0} y={Y(0)} width={640} height={Y(220) - Y(0)} fill={C.clay} fillOpacity={0.12} />
        {T(80, Y(160), "軟流圈", { size: 10.5, w: 700 })}
        {/* 海洋岩石圈 */}
        <polygon points={poly([[0, Y(4)], [150, Y(4)], ...xs.map((x) => [x, Y(slabTop(x))] as [number, number]), [xs[xs.length - 1] - 60, Y(220)], ...xs.slice().reverse().map((x) => [x - 60, Y(Math.min(220, slabTop(x) + 70))] as [number, number]).filter((p) => p[0] >= 90), [0, Y(74)]])} fill={C.sage} fillOpacity={0.35} stroke={INK} />
        <polygon points={poly([[0, Y(4)], [150, Y(4)], ...xs.map((x) => [x, Y(slabTop(x))] as [number, number]), ...xs.slice().reverse().map((x) => [x - 8, Y(slabTop(x) + 8)] as [number, number]), [0, Y(11)]])} fill={C.teal} fillOpacity={0.55} stroke={INK} strokeWidth={0.6} />
        {T(60, Y(9), "海洋地殼（玄武岩、輝長岩）", { size: 9, a: "start" })}
        {T(60, Y(45), "岩石圈地函（橄欖岩）", { size: 9.5, a: "start" })}
        <rect x={0} y={Y(0) - 26} width={210} height={26 + Y(4) - Y(0)} fill={C.blue} fillOpacity={0.15} />
        {T(80, Y(0) - 10, "海洋", { size: 10 })}
        {/* 大陸岩石圈 */}
        <polygon points={`210,${Y(-2)} 640,${Y(-4)} 640,${Y(100)} 420,${Y(100)} ${xs[30]},${Y(slabTop(xs[30]))} 210,${Y(8)}`} fill={C.gold} fillOpacity={0.12} stroke={INK} strokeOpacity={0.5} />
        <polygon points={`260,${Y(-2)} 640,${Y(-4)} 640,${Y(35)} 300,${Y(30)}`} fill={C.gold} fillOpacity={0.4} stroke={INK} />
        {T(560, Y(18), "大陸地殼（花崗岩質）", { size: 9.5, w: 700 })}
        {T(560, Y(70), "大陸岩石圈地函", { size: 9.5 })}
        <polygon points={`158,${Y(4)} 215,${Y(-2)} 262,${Y(-2)} 300,${Y(28)} 230,${Y(28)}`} fill={C.brown} fillOpacity={0.4} stroke={INK} />
        {T(232, Y(16), "增積岩體", { size: 9, w: 700 })}
        {T(232, Y(23), "（混同層）", { size: 8.5 })}
        {T(150, Y(0) - 4, "海溝", { size: 9.5, w: 700 })}
        {/* 火山弧與岩基 */}
        <polygon points={`380,${Y(-2)} 395,${Y(-2) - 26} 410,${Y(-2)}`} fill={C.rose} fillOpacity={0.7} stroke={INK} />
        {T(395, Y(-2) - 30, "火山弧（安山岩）", { size: 9.5, w: 700 })}
        <path d={`M365,${Y(30)} C360,${Y(14)} 380,${Y(6)} 400,${Y(8)} C420,${Y(10)} 430,${Y(22)} 425,${Y(30)} Z`} fill={C.rose} fillOpacity={0.55} stroke={INK} />
        {T(395, Y(22), "岩基", { size: 9, w: 700 })}
        {T(395, Y(42), "（花崗閃長岩、閃長岩）", { size: 8.5 })}
        <path d={`M398,${Y(100)} C394,${Y(80)} 400,${Y(55)} 396,${Y(32)}`} stroke={C.rose} strokeWidth={3} fill="none" strokeDasharray="4 3" />
        <ellipse cx={402} cy={Y(92)} rx={18} ry={10} fill={C.rose} fillOpacity={0.6} />
        {T(430, Y(95), "地函楔部分熔融", { size: 9.5, w: 700, a: "start", c: C.rose })}
        {T(430, Y(104), "（板塊脫水→熔點降低）", { size: 8.5, a: "start" })}
        {/* 變質相 */}
        {T(xs[14] + 6, Y(slabTop(xs[14])) + 18, "藍色片岩相", { size: 9, w: 700, c: C.blue, a: "start" })}
        {T(xs[40] + 4, Y(slabTop(xs[40])) + 18, "榴輝岩相", { size: 9, w: 700, c: C.violet, a: "start" })}
        {T(470, Y(30), "綠色片岩→角閃岩→粒變岩", { size: 8.5, c: C.orange, a: "start" })}
        {/* 地震 */}
        {[0.08, 0.14, 0.2, 0.26, 0.33, 0.4, 0.47, 0.55, 0.62, 0.7, 0.78, 0.86, 0.94].map((f, i) => {
          const x = lerp(150, xs[xs.length - 1], f);
          return <circle key={i} cx={x + (i % 2 ? 3 : -3)} cy={Y(slabTop(x)) + 4} r={3} fill={C.orange} stroke={INK} strokeWidth={0.6} />;
        })}
        {[[270, 10], [330, 15], [470, 12]].map(([x, z], i) => <circle key={`c${i}`} cx={x} cy={Y(z)} r={3} fill={C.orange} stroke={INK} strokeWidth={0.6} />)}
        {T(xs[60], Y(slabTop(xs[60])) - 8, "班尼奧夫帶（地震）", { size: 9.5, w: 700, c: C.orange, a: "end" })}
        {[0, 50, 100, 150, 200].map((z) => (
          <g key={z}>
            <line x1={636} x2={640} y1={Y(z)} y2={Y(z)} stroke={INK} />
            {T(632, Y(z) + 3, `${z}`, { size: 9, a: "end" })}
          </g>
        ))}
        {T(600, Y(214), "深度（km）", { size: 9 })}
      </svg>
      </div>
    </Fig>
  );
}
