"use client";

import { useState, type ReactNode } from "react";
import { Fig } from "./Figs";
import "./notes.css";

// 臺大地球構造期末（Ch17–Ch21）與考古題的「答案圖」。座標都是事先算好的定值，沒有三角函數。
const INK = "currentColor";
const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9" };
const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3.5, strokeLinejoin: "round" as const };

function Defs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries({ k: "currentColor", ...C }).map(([n, col]) => (
        <marker key={n} id={`${id}-${n}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: col }} />
        </marker>
      ))}
    </defs>
  );
}

function T({ x, y, children, s = 12.5, b, c, a = "middle" }: { x: number; y: number; children: ReactNode; s?: number; b?: boolean; c?: string; a?: "start" | "middle" | "end" }) {
  return <text x={x} y={y} textAnchor={a} style={{ fontSize: s, fontWeight: b ? 800 : 500, fill: c ?? INK, ...halo }}>{children}</text>;
}

/* ═════════════ 造山循環的六種伸張（2022、2025、Homework 18） ═════════════ */

export function OrogenicExtensionFig() {
  const N = C.blue, R = C.rose;
  const nf = (d: string) => <path d={d} fill="none" stroke={N} strokeWidth={2.4} />;
  const th = (d: string) => <path d={d} fill="none" stroke={R} strokeWidth={2.4} />;
  const crust = { fill: C.gold, fillOpacity: 0.28, stroke: INK, strokeWidth: 1.3 };
  const base = { fill: INK, fillOpacity: 0.12, stroke: INK, strokeWidth: 1.3 };
  const P = ({ i, stage, title, note, children }: { i: number; stage: string; title: string; note: string; children: ReactNode }) => (
    <g transform={`translate(${8 + (i % 2) * 316},${6 + Math.floor(i / 2) * 176})`}>
      <rect width={308} height={168} fill="none" stroke={INK} strokeOpacity={0.3} rx={3} />
      <T x={8} y={17} a="start" b s={13}>{`(${"abcdef"[i]}) ${title}`}</T>
      <T x={300} y={17} a="end" s={11} c={C.orange} b>{stage}</T>
      {children}
      <T x={154} y={160} s={11.5}>{note}</T>
    </g>
  );
  return (
    <Fig
      caption="造山循環裡六種伸張。藍線＝正斷層／正向剪切帶，紅線＝逆衝斷層；前陸在左、後陸在右。碰撞前：(a) 隱沒板塊折彎，外弧拉張，上盤弧後張裂。同碰撞：(b) 楔塊太厚、超過臨界楔角，上部用正斷層變薄；(c) 熱而輕的基盤片上浮擠出，下面逆衝、上面正斷層（喜馬拉雅 MCT／NHNF）；(d) 高原下部變熱變軟，撐不住自己的重量而塌陷。碰撞後：(e) 楔塊往後陸滑回去，基底滑脫面剪切方向反轉；(f) 切穿地殼、往後陸傾的剪切帶，加上造山根往上、往兩側塌。"
      source="Fossen (2016) Fig. 18.19；課堂投影片 Ch18 p.28–36、Homework 18"
    >
      <svg viewBox="0 0 640 536" className="fg-svg" role="img" aria-label="造山循環六種伸張：弧後張裂、不穩定楔塊、通道流、高原塌陷、後滑、造山根塌陷">
        <Defs id="oe" />
        <P i={0} stage="碰撞前" title="弧後張裂＋板塊折彎" note="隱沒板塊外弧拉張；上盤弧後張裂、海底擴張">
          <path d="M8,72 L120,72 Q160,74 190,112 L214,142 L190,142 L172,122 Q150,94 118,94 L8,94 Z" {...base} />
          <path d="M150,72 Q160,56 190,58 L220,66 L244,74 L262,66 L300,64 L300,92 L262,90 L244,84 L214,96 L186,92 Z" {...crust} />
          {nf("M112,66 L122,82")}{nf("M126,67 L136,84")}{nf("M140,71 L149,87")}
          {nf("M228,64 L238,80")}{nf("M262,62 L251,80")}
          <T x={114} y={58} s={11} c={N} b>外弧地塹</T>
          <T x={246} y={52} s={11} c={N} b>弧後張裂</T>
          <line x1={20} x2={62} y1={83} y2={83} stroke={INK} strokeWidth={1.8} markerEnd="url(#oe-k)" />
          <path d="M232,56 L212,56" stroke={N} strokeWidth={1.8} markerEnd="url(#oe-blue)" /><path d="M262,56 L284,56" stroke={N} strokeWidth={1.8} markerEnd="url(#oe-blue)" />
        </P>
        <P i={1} stage="同碰撞" title="不穩定的造山楔" note="底部塞進基盤片 → 太厚 → 上部正斷層變薄">
          <path d="M14,120 L300,142 L300,62 L230,48 L150,72 Z" {...crust} />
          <path d="M190,132 Q220,98 262,108 L292,136 Z" {...base} />
          {th("M14,120 L300,142")}{th("M186,132 Q220,94 264,104")}
          {nf("M176,64 L146,96")}{nf("M212,54 L180,92")}{nf("M262,55 L290,88")}
          <path d="M150,128 L112,125" stroke={R} strokeWidth={1.8} markerEnd="url(#oe-rose)" />
          <path d="M228,100 L228,72" stroke={INK} strokeWidth={1.8} markerEnd="url(#oe-k)" />
          <T x={242} y={124} s={11}>基盤片</T><T x={34} y={108} s={11}>前陸</T>
        </P>
        <P i={2} stage="同碰撞" title="擠出／通道流" note="基盤片又熱又輕 → 往前陸擠出，上正下逆">
          <path d="M10,96 L96,86 L150,50 L300,44 L300,146 L10,122 Z" {...crust} />
          <path d="M92,88 Q168,78 300,104 L300,132 Q180,108 112,86 Z" fill={C.orange} fillOpacity={0.45} stroke={INK} strokeWidth={1} />
          {nf("M100,84 Q176,74 300,102")}{th("M92,92 Q176,104 300,134")}
          <path d="M210,102 L160,93" stroke={INK} strokeWidth={2} markerEnd="url(#oe-k)" />
          <T x={222} y={76} s={11} c={N} b>正斷層（NHNF）</T><T x={160} y={128} s={11} c={R} b>逆衝（MCT）</T>
        </P>
        <P i={3} stage="同碰撞" title="重力塌陷（高原塌陷）" note="下部地殼變熱變軟 → 撐不住自重 → 地塹">
          <path d="M10,92 L78,78 L112,48 L142,48 L148,58 L170,58 L176,48 L208,48 L240,78 L300,92 L300,112 Q160,166 10,112 Z" {...crust} />
          {nf("M138,40 L152,78")}{nf("M182,40 L168,78")}{nf("M112,44 L92,84")}{nf("M206,44 L228,84")}
          <ellipse cx={158} cy={114} rx={58} ry={13} fill={C.orange} fillOpacity={0.4} />
          <T x={158} y={118} s={11}>熱、弱</T>
          <path d="M160,56 L160,82" stroke={INK} strokeWidth={2} markerEnd="url(#oe-k)" />
          <path d="M98,104 L64,98" stroke={N} strokeWidth={1.8} markerEnd="url(#oe-blue)" /><path d="M220,104 L254,98" stroke={N} strokeWidth={1.8} markerEnd="url(#oe-blue)" />
        </P>
        <P i={4} stage="碰撞後" title="造山楔後滑" note="推力停了 → 基底逆衝斷層反過來當滑脫面">
          <path d="M14,98 L300,140 L300,66 L190,56 Z" {...crust} />
          <path d="M14,98 L300,140 L300,148 L14,148 Z" {...base} />
          {nf("M14,98 L300,140")}
          <path d="M150,104 L206,112" stroke={N} strokeWidth={2.2} markerEnd="url(#oe-blue)" />
          {nf("M196,57 L222,126")}{nf("M244,61 L264,132")}
          <T x={118} y={86} s={11} c={N} b>往後陸剪切</T><T x={276} y={56} s={11}>後陸</T>
        </P>
        <P i={5} stage="碰撞後" title="切穿地殼＋造山根塌陷" note="冷重的根沉掉 → 抬升；根往兩側散開，山也塌">
          <path d="M10,72 L120,66 L160,54 L200,66 L300,72 L300,104 Q230,106 206,122 Q160,146 114,122 Q90,106 10,104 Z" {...crust} />
          {nf("M66,62 Q100,78 126,124")}{nf("M112,58 Q142,76 160,130")}
          <path d="M150,118 L112,114" stroke={N} strokeWidth={2} markerEnd="url(#oe-blue)" /><path d="M172,118 L210,114" stroke={N} strokeWidth={2} markerEnd="url(#oe-blue)" />
          <path d="M232,140 L232,112" stroke={INK} strokeWidth={2} markerEnd="url(#oe-k)" />
          <T x={268} y={132} s={11}>根往上塌</T><T x={52} y={56} s={11} c={N} b>往後陸傾</T>
        </P>
      </svg>
    </Fig>
  );
}

/* ═════════════ 變質核雜岩 ═════════════ */

export function CoreComplexFig() {
  const up = { fill: C.gold, fillOpacity: 0.35, stroke: INK, strokeWidth: 1.2 };
  const lo = { fill: C.teal, fillOpacity: 0.22, stroke: INK, strokeWidth: 1.2 };
  return (
    <Fig
      caption="變質核雜岩的形成（滾動樞紐模型）。① 地殼伸張，正斷層在深約 10–15 km 接到一條低角度、塑性的滑脫剪切帶（橘色＝糜稜岩）。② 上盤被一塊塊切掉、變薄；下盤卸載，均衡補償把它往上拱，彎曲的樞紐往上盤方向「滾」過去。③ 滑脫面被拱到地表，侵蝕後露出下盤的片麻岩和糜稜岩，四周是年輕的未變質沉積岩。糜稜岩先在深處塑性形成，抬升變冷後再被脆性的滑脫斷層疊上去。"
      source="Fossen (2016) Fig. 18.8、Box 18.3；課堂投影片 Ch18 p.12–15"
    >
      <svg viewBox="0 0 640 380" className="fg-svg" role="img" aria-label="變質核雜岩三階段形成示意">
        <Defs id="cc" />
        <g transform="translate(0,14)">
          <T x={12} y={14} a="start" b>① 開始伸張</T>
          <path d="M40,30 L600,30 L600,62 L250,66 Q200,64 160,30" fill="none" stroke="none" />
          <path d="M160,28 L600,28 L600,70 L262,70 Q196,66 160,28 Z" {...up} />
          <path d="M40,28 L160,28 Q196,66 262,70 L600,70 L600,104 L40,104 Z" {...lo} />
          <path d="M160,28 Q196,66 262,70 L600,70" fill="none" stroke={C.orange} strokeWidth={5} />
          <path d="M250,28 L272,68 M330,28 L352,68" stroke={C.blue} strokeWidth={2} fill="none" />
          <path d="M480,50 L540,50" stroke={INK} strokeWidth={2.2} markerEnd="url(#cc-k)" />
          <T x={420} y={54}>上盤</T><T x={320} y={94}>下盤（中、下部地殼）</T><T x={196} y={20} s={11.5} c={C.blue} b>斷開斷層 breakaway</T>
        </g>
        <g transform="translate(0,132)">
          <T x={12} y={14} a="start" b>② 卸載上拱</T>
          <path d="M40,40 L150,34 Q230,20 300,40 Q380,68 600,72 L600,104 L40,104 Z" {...lo} />
          <path d="M196,29 L214,14 L240,26 Z M262,30 L282,14 L322,48 Z" {...up} />
          <path d="M346,56 L372,28 L600,28 L600,70 Q420,68 346,56 Z" {...up} />
          <path d="M150,34 Q230,20 300,40 Q380,68 600,72" fill="none" stroke={C.orange} strokeWidth={5} />
          <path d="M428,28 L452,66" stroke={C.blue} strokeWidth={2} />
          <path d="M230,96 L230,50" stroke={INK} strokeWidth={2.4} markerEnd="url(#cc-k)" />
          <T x={300} y={88}>均衡上拱</T>
          <path d="M280,8 L340,8" stroke={C.rose} strokeWidth={2.2} markerEnd="url(#cc-rose)" /><T x={410} y={13} c={C.rose} b s={11.5}>樞紐往上盤方向滾</T>
        </g>
        <g transform="translate(0,250)">
          <T x={12} y={14} a="start" b>③ 露出地表</T>
          <path d="M40,46 L130,44 Q230,8 330,36 Q410,64 600,72 L600,112 L40,112 Z" {...lo} />
          <path d="M112,44 L132,28 L160,34 Z M352,44 L376,28 L600,28 L600,70 Q440,68 352,44 Z" {...up} />
          <path d="M100,45 L130,44 Q230,8 330,36 Q410,64 600,72" fill="none" stroke={C.orange} strokeWidth={5} />
          <path d="M164,72 q18,-10 36,0 t36,0 t36,0 M150,88 q18,-10 36,0 t36,0 t36,0 t36,0" fill="none" stroke={INK} strokeOpacity={0.55} />
          <T x={236} y={16} b>變質核（片麻岩）</T><T x={480} y={52}>年輕沉積岩、火山岩</T>
          <T x={486} y={92} c={C.orange} b s={11.5}>滑脫面：脆性斷層疊在糜稜岩上</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 臨界楔 ═════════════ */

export function CriticalTaperFig() {
  const P = ({ x, t, n, top, children }: { x: number; t: string; n: string; top: string; children?: ReactNode }) => (
    <g transform={`translate(${x},200)`}>
      <T x={96} y={14} b s={12.5}>{t}</T>
      <path d={`M10,78 L182,100 L182,${top} Z`} fill={C.gold} fillOpacity={0.3} stroke={INK} strokeWidth={1.4} />
      {children}
      <T x={96} y={122} s={11.5}>{n}</T>
    </g>
  );
  return (
    <Fig
      caption="上：臨界楔（推土機前面的雪）。楔尖角 φc = α + β，α 是地面坡度、β 是基底滑脫面傾角；楔體裡每一點的應力都剛好等於它的強度。基底摩擦大、楔體弱、孔隙壓低 → 需要大的楔角；基底弱（鹽、超壓頁岩）→ 又長又薄。下：偏離臨界角時的自我調整。太陡就用正斷層或往前陸擴張變薄；太平就在內部縮短（脫序逆衝、背衝）變厚；剛好臨界就整塊往前滑，前緣長出新的逆衝斷層。"
      source="Fossen (2016) Fig. 17.24–17.25；課堂投影片 Ch17 p.36–39"
    >
      <svg viewBox="0 0 640 330" className="fg-svg" role="img" aria-label="臨界楔角度與太陡、太平、臨界三種狀態">
        <Defs id="ct" />
        <path d="M40,132 L560,176 L560,48 Z" fill={C.gold} fillOpacity={0.3} stroke="none" />
        <path d="M40,132 L560,48" stroke={INK} strokeWidth={2} />
        <path d="M40,132 L560,176" stroke={C.rose} strokeWidth={3} />
        <path d="M40,132 L270,132" stroke={INK} strokeDasharray="5 4" />
        <path d="M150,132 L200,100 M240,140 L300,93 M340,149 L410,76 M440,158 L510,62" stroke={C.rose} strokeWidth={1.8} fill="none" />
        <rect x={560} y={36} width={16} height={146} fill={INK} fillOpacity={0.6} />
        <path d="M624,106 L582,106" stroke={INK} strokeWidth={4} markerEnd="url(#ct-k)" />
        <T x={604} y={92} s={12} b>σbs</T><T x={568} y={28} s={12}>後阻體</T>
        <T x={250} y={122} b c={C.blue} s={15}>α</T><T x={262} y={147} b c={C.rose} s={15}>β</T>
        <T x={120} y={76} b s={14}>φc = α + β</T>
        <path d="M480,192 L424,187" stroke={C.rose} strokeWidth={2} markerEnd="url(#ct-rose)" /><T x={300} y={184} c={C.rose} b>基底滑脫面，摩擦 μb(1 − λb)</T>
        <P x={8} t="太陡（超臨界）" n="正斷層變薄、往前陸擴張" top="8"><path d="M118,40 L92,70 M152,24 L122,62" stroke={C.blue} strokeWidth={2.4} /></P>
        <P x={222} t="剛好臨界" n="整塊前滑，前緣加新斷片" top="38"><path d="M96,90 L62,84" stroke={C.rose} strokeWidth={2.2} markerEnd="url(#ct-rose)" /><path d="M30,80 L50,66" stroke={C.rose} strokeWidth={2.4} /></P>
        <P x={436} t="太平（次臨界）" n="內部縮短：脫序逆衝、增厚" top="66"><path d="M112,91 L146,68 M142,95 L176,68" stroke={C.rose} strokeWidth={2.4} /></P>
      </svg>
    </Fig>
  );
}

/* ═════════════ 疊瓦、雙層構造、順序與脫序 ═════════════ */

export function DuplexFig() {
  const line = { fill: "none", stroke: C.rose, strokeWidth: 2.4 };
  return (
    <Fig
      caption="左右兩欄是同一種幾何的壓縮版和伸張版。疊瓦扇：每條斷層往上直接尖滅或通到地表，只共用一條底板斷層。雙層構造（duplex）：斷層往上又匯進同一條頂板斷層，中間四面被斷層包住的岩塊叫斷片（horse）；壓縮和伸張都用這個詞；伸張疊瓦扇裡只被底部斷層托著的叫騎塊（rider）。順序逆衝：1 → 2 → 3 往前陸越來越年輕；脫序逆衝：新的（紅色 4）在舊的後面，切過已經存在的構造。"
      source="Fossen (2016) Ch17、Ch18；課堂投影片 Ch17 p.9–12、Ch18 p.17"
    >
      <svg viewBox="0 0 640 330" className="fg-svg" role="img" aria-label="壓縮與伸張的疊瓦扇、雙層構造，以及順序與脫序逆衝">
        <Defs id="dx" />
        <T x={160} y={18} b s={14}>壓縮（前陸在右）</T><T x={480} y={18} b s={14}>伸張（往右拉）</T>
        <g transform="translate(10,26)">
          <T x={150} y={14} s={12}>疊瓦扇</T>
          <path d="M6,84 L292,84" {...line} />
          <path d="M40,84 Q80,82 96,30 M104,84 Q144,82 160,30 M168,84 Q208,82 224,30" {...line} />
          {["M62,46 L82,32", "M126,46 L146,32", "M190,46 L210,32"].map((d) => <path key={d} d={d} stroke={INK} strokeWidth={1.6} markerEnd="url(#dx-k)" />)}
        </g>
        <g transform="translate(330,26)">
          <T x={150} y={14} s={12}>伸張疊瓦扇（rider）</T>
          <path d="M20,30 Q50,84 130,84 L292,84 M90,30 Q118,82 180,84 M160,30 Q188,82 240,84" {...line} stroke={C.blue} />
          {["M104,32 L118,54", "M174,32 L188,54"].map((d) => <path key={d} d={d} stroke={INK} strokeWidth={1.6} markerEnd="url(#dx-k)" />)}
        </g>
        <g transform="translate(10,124)">
          <T x={150} y={14} s={12}>雙層構造（duplex）</T>
          <path d="M6,84 L292,84" {...line} /><path d="M50,30 L292,30" {...line} />
          <path d="M20,84 Q50,82 56,57 Q62,32 92,30 M84,84 Q114,82 120,57 Q126,32 156,30 M148,84 Q178,82 184,57 Q190,32 220,30" {...line} />
          <T x={98} y={62} s={12} b>horse</T><T x={250} y={24} s={11} c={C.rose}>頂板斷層</T><T x={250} y={99} s={11} c={C.rose}>底板斷層</T>
        </g>
        <g transform="translate(330,124)">
          <T x={150} y={14} s={12}>伸張雙層構造</T>
          <path d="M10,30 L240,30 M60,84 L292,84" {...line} stroke={C.blue} />
          <path d="M20,30 Q50,32 58,57 Q66,82 96,84 M84,30 Q114,32 122,57 Q130,82 160,84 M148,30 Q178,32 186,57 Q194,82 224,84" {...line} stroke={C.blue} />
          <T x={90} y={62} s={12} b>horse</T><T x={262} y={48} s={11} c={C.blue}>斷坪–斷坡–斷坪</T>
        </g>
        <g transform="translate(10,232)">
          <T x={150} y={12} s={12.5} b>順序（in-sequence）</T>
          <path d="M6,78 L292,78" {...line} stroke={INK} strokeOpacity={0.6} />
          <path d="M40,78 L84,34 M112,78 L156,34 M184,78 L228,34" {...line} />
          <T x={92} y={32} b>1</T><T x={164} y={32} b>2</T><T x={236} y={32} b>3</T><T x={268} y={58} s={11.5}>前陸 →</T>
        </g>
        <g transform="translate(330,232)">
          <T x={150} y={12} s={12.5} b>脫序（out-of-sequence）</T>
          <path d="M6,78 L292,78" {...line} stroke={INK} strokeOpacity={0.6} />
          <path d="M40,78 L84,34 M112,78 L156,34 M184,78 L228,34" {...line} stroke={INK} strokeOpacity={0.6} />
          <path d="M66,78 Q104,58 116,26" {...line} strokeWidth={3.4} />
          <T x={92} y={32}>1</T><T x={164} y={32}>2</T><T x={236} y={32}>3</T><T x={126} y={28} b c={C.rose}>4</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 右移平移斷層伴生構造（2025 第 11 題、第 17 題） ═════════════ */

export function DextralZoneFig() {
  const O = [205, 150];
  const L = ({ dx, dy, col, w = 3 }: { dx: number; dy: number; col: string; w?: number }) => <line x1={O[0] - dx} y1={O[1] - dy} x2={O[0] + dx} y2={O[1] + dy} stroke={col} strokeWidth={w} />;
  return (
    <Fig
      caption="右移斷層帶俯視，斷層東西向：北盤往東、南盤往西，順時針剪動。最大壓應力 σ₁（≈ ISA₃）在西北–東南，和斷層夾 45°。從斷層順時針量：R 剪裂約 15°（右移、同向）、R′ 約 75°（左移、反向）；P 剪裂在另一側約 15°（右移）。張裂 T、礦脈、正斷層平行 σ₁（45°）；雁行褶皺軸、逆斷層、縫合線垂直 σ₁。左移時整張圖左右鏡射。下排：右移斷層右階（右彎）被拉開，左階（左彎）被擠壓。"
      source="Fossen (2016) Fig. 19.9、19.13、19.15；課堂投影片 Ch19 p.9–11、p.15–18"
    >
      <svg viewBox="0 0 640 430" className="fg-svg" role="img" aria-label="右移平移斷層的 R、R′、P 剪裂、張裂、褶皺、逆斷層，以及釋放與束制躍階">
        <Defs id="dz" />
        <rect x={15} y={72} width={380} height={156} fill={C.rose} fillOpacity={0.07} />
        <path d="M15,72 L395,72 M15,228 L395,228" stroke={INK} strokeWidth={2} />
        <path d="M150,58 L250,58" stroke={INK} strokeWidth={2.4} markerEnd="url(#dz-k)" /><path d="M250,243 L150,243" stroke={INK} strokeWidth={2.4} markerEnd="url(#dz-k)" />
        <T x={300} y={62} a="start" b>北盤往東</T><T x={140} y={248} a="end" b>南盤往西</T>
        <path d="M34,46 L34,20" stroke={INK} strokeWidth={1.6} markerEnd="url(#dz-k)" /><T x={48} y={34} b>N</T>
        <path d="M80,25 L104,49" stroke={C.orange} strokeWidth={3} markerEnd="url(#dz-orange)" /><path d="M330,275 L306,251" stroke={C.orange} strokeWidth={3} markerEnd="url(#dz-orange)" />
        <T x={70} y={22} b c={C.orange} s={14}>σ₁</T><T x={344} y={286} b c={C.orange} s={14}>σ₁</T>
        <L dx={48} dy={48} col={C.teal} w={4} /><L dx={48} dy={-48} col={C.gold} w={4} />
        <L dx={130} dy={-34.8} col={C.blue} w={2.2} /><L dx={14} dy={52} col={C.violet} /><L dx={150} dy={40.2} col={C.rose} />
        <T x={366} y={196} b c={C.rose} s={14}>R</T><T x={190} y={92} b c={C.violet} s={14}>R′</T><T x={346} y={116} b c={C.blue} s={14}>P</T>
        <T x={150} y={98} b c={C.teal} s={13}>T</T><T x={286} y={96} b c={C.gold} s={12}>褶皺軸、逆斷層</T>
        <g>
          <T x={412} y={40} a="start" b>從斷層順時針量</T>
          <T x={412} y={64} a="start" c={C.rose} b>R　15°　右移（同向）</T>
          <T x={412} y={86} a="start" c={C.violet} b>R′　75°　左移（反向）</T>
          <T x={412} y={108} a="start" c={C.blue} b>P　−15°　右移</T>
          <T x={412} y={130} a="start" c={C.teal} b>T 張裂、脈、正斷層　45°</T>
          <T x={412} y={152} a="start" c={C.gold} b>褶皺軸、逆斷層　135°</T>
          <T x={412} y={174} a="start">縫合線、劈理　135°</T>
        </g>
        <g transform="translate(20,300)">
          <T x={130} y={0} b s={13}>右階＝釋放躍階（拉張）</T>
          <path d="M60,40 L200,40 L160,78 L20,78 Z" fill="none" stroke="none" />
          <path d="M80,42 L180,42 L180,82 L80,82 Z" fill={C.teal} fillOpacity={0.25} />
          <path d="M0,42 L180,42 M80,82 L260,82" stroke={C.rose} strokeWidth={3} />
          <path d="M96,42 L112,82 M122,42 L138,82 M148,42 L164,82" stroke={C.blue} strokeWidth={2.4} />
          <path d="M20,30 L58,30" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" /><path d="M58,54 L20,54" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" />
          <path d="M202,70 L240,70" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" /><path d="M240,96 L202,96" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" />
          <T x={130} y={116} s={12}>正斷層、拉張盆地、負花狀構造</T>
        </g>
        <g transform="translate(350,300)">
          <T x={130} y={0} b s={13}>左階＝束制躍階（擠壓）</T>
          <path d="M80,42 L180,42 L180,82 L80,82 Z" fill={C.gold} fillOpacity={0.3} />
          <path d="M0,82 L180,82 M80,42 L260,42" stroke={C.rose} strokeWidth={3} />
          <path d="M88,74 L118,50 M114,74 L144,50 M140,74 L170,50" stroke={C.orange} strokeWidth={3} />
          <path d="M20,70 L58,70" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" /><path d="M58,96 L20,96" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" />
          <path d="M202,30 L240,30" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" /><path d="M240,54 L202,54" stroke={INK} strokeWidth={1.8} markerEnd="url(#dz-k)" />
          <T x={130} y={116} s={12}>逆斷層、褶皺、推隆構造、正花狀構造</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 兩個躍階的答案（2022 第 15 題、2025 第 17 題） ═════════════ */

export function StepoverAnswerFig() {
  return (
    <Fig
      caption="考題的斷層走向西北–東南、右移（東北盤往東南走），σ₁ 大約南北向。上圓：沿斷層往東南走，下一段在左手邊＝左階，兩段之間被擠壓：畫近東西走向的逆斷層（鋸齒在上盤）和褶皺軸，標隆起。下圓：下一段在右手邊＝右階，兩段之間被拉開：畫近南北走向的正斷層（短線在下降側）和拉張盆地。"
      source="2022、2025 期末考；Fossen (2016) Fig. 19.13"
    >
      <svg viewBox="0 0 640 270" className="fg-svg" role="img" aria-label="右移斷層兩個躍階的答案：左階擠壓、右階拉張">
        <Defs id="sa" />
        <g transform="translate(20,0)">
          <circle cx={150} cy={130} r={98} fill={C.gold} fillOpacity={0.12} stroke={INK} strokeWidth={1.8} />
          <path d="M20,20 L120,136 Q146,166 176,172" fill="none" stroke={C.rose} strokeWidth={3} /><path d="M128,66 L280,242" stroke={C.rose} strokeWidth={3} />
          <path d="M112,112 L160,106 M130,138 L186,134 M152,160 L206,160" stroke={C.orange} strokeWidth={3} />
          <path d="M126,110 l5,-9 l5,8 z M148,136 l5,-9 l5,8 z M172,160 l5,-9 l5,9 z" fill={C.orange} />
          <T x={92} y={76} b s={12} c={C.orange}>逆斷層</T><T x={236} y={120} b s={12.5}>擠壓、隆起</T>
          <T x={150} y={252} b s={13}>上圓：左階（束制）</T>
        </g>
        <g transform="translate(340,0)">
          <circle cx={150} cy={130} r={98} fill={C.teal} fillOpacity={0.12} stroke={INK} strokeWidth={1.8} />
          <path d="M40,6 L202,196" stroke={C.rose} strokeWidth={3} /><path d="M98,86 Q100,112 122,140 L230,264" fill="none" stroke={C.rose} strokeWidth={3} />
          <path d="M114,94 L118,132 M136,120 L142,160 M160,148 L166,188" stroke={C.blue} strokeWidth={3} />
          <path d="M116,112 l8,-1 M139,140 l8,-1 M163,168 l-8,1" stroke={C.blue} strokeWidth={2.4} />
          <T x={196} y={112} b s={12} c={C.blue}>正斷層</T><T x={104} y={176} b s={12.5}>拉張盆地</T>
          <T x={150} y={252} b s={13}>下圓：右階（釋放）</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 板岩帶剖面答案（2022、2025 第 9 題） ═════════════ */

export function SlateBeltFig() {
  const ks = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  const d = "M-620,357.7 L0,0 Q35,-20 65,0 L110,45 Q135,70 125,105 L90,166 Q75,192 105,185 L700,-158.5";
  const cut = "M0,150 L150,150 L170,132 L206,122 L240,134 L262,150 L352,150 L366,134 L384,128 L398,138 L406,150 L440,150 L452,130 L470,122 L492,130 L504,150 L640,150";
  return (
    <Fig
      caption="把三處露頭接起來：層理先往西緩傾（30°），過了背斜樞紐變成往東傾（45°），再往東轉過直立、變成倒轉的往西傾（60°）。劈理（紅虛線）全部往西傾 37–50°，平行軸面。所以是一個軸面往西傾、往東倒的倒轉背斜，更東邊接一個倒轉向斜。地面以上的虛線是被侵蝕掉的部分。露頭 1、2 在正常翼，露頭 3 在倒轉翼。"
      source="2022、2025 期末考；Homework 13-02；Fossen (2016) Ch13"
    >
      <svg viewBox="0 0 640 290" className="fg-svg" role="img" aria-label="板岩帶三個露頭連成軸面西傾、往東倒轉的背斜">
        <Defs id="sb" />
        <defs>
          <clipPath id="sb-up"><path d={`${cut} L640,26 L0,26 Z`} /></clipPath>
          <clipPath id="sb-dn"><path d={`${cut} L640,256 L0,256 Z`} /></clipPath>
        </defs>
        <g clipPath="url(#sb-up)">{ks.map((k) => <path key={k} d={d} transform={`translate(${300 - 26 * k},${90 + 26 * k})`} fill="none" stroke={INK} strokeOpacity={0.35} strokeDasharray="4 4" />)}</g>
        <g clipPath="url(#sb-dn)">
          {ks.map((k) => <path key={k} d={d} transform={`translate(${300 - 26 * k},${90 + 26 * k})`} fill="none" stroke={INK} strokeWidth={k % 2 === 0 ? 2.4 : 1.1} />)}
          {[60, 100, 140, 180, 220, 260, 300, 340, 380, 420, 460, 500, 540, 580, 620].map((x) => <path key={x} d={`M${x + 60},120 L${x - 80},260`} stroke={C.rose} strokeWidth={1.2} strokeDasharray="6 5" />)}
        </g>
        <path d={cut} fill="none" stroke={C.orange} strokeWidth={2.6} />
        <T x={206} y={110} b s={13}>露頭 1</T><T x={378} y={116} b s={13}>露頭 2</T><T x={472} y={110} b s={13}>露頭 3</T>
        <T x={206} y={274} s={12}>30 W（正常）</T><T x={378} y={274} s={12}>45 E（正常）</T><T x={490} y={274} s={12}>60 W（倒轉）</T>
        <T x={16} y={20} a="start" b>西</T><T x={624} y={20} a="end" b>東</T><T x={320} y={20} c={C.rose} b>劈理 S₁ 往西傾 37–50°＝軸面</T>
      </svg>
    </Fig>
  );
}

/* ═════════════ 寄生褶皺判斷（2022、2025 第 7 題） ═════════════ */

export function ParasiticAnswerFig() {
  return (
    <Fig
      caption="左：考題的圖。軸跡左邊的小褶皺是 S 形，右邊是 Z 形。右：把軸跡轉直之後對照規則：類背斜左翼 Z、右翼 S；類向斜左翼 S、右翼 Z。所以大褶皺是類向斜（向形），樞紐在圖的左下方，軸面往左傾、往右倒。另一個檢查法：小褶皺一律朝類背斜樞紐倒，兩翼都朝右上方倒，表示左下方是類向斜的樞紐。"
      source="2022、2025 期末考；Fossen (2016) Fig. 12.13；課堂投影片 Ch12"
    >
      <svg viewBox="0 0 640 250" className="fg-svg" role="img" aria-label="寄生褶皺左 S 右 Z，主褶皺是類向斜">
        <Defs id="pa" />
        <path d="M20,186 Q-6,214 34,216 L300,88" fill="none" stroke="none" />
        <g fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round">
          <path d="M36,128 L84,118 L52,94 L118,90 L88,66 L148,62 L124,42" />
          <path d="M126,218 L152,180 L156,212 L190,158 L194,190 L228,136 L232,168 L266,114 L270,146 L296,100" />
        </g>
        <path d="M60,190 L286,52" stroke={C.rose} strokeWidth={2} strokeDasharray="7 5" /><T x={268} y={46} c={C.rose} b>軸跡</T>
        <T x={40} y={62} b s={16} c={C.blue}>S</T><T x={282} y={186} b s={16} c={C.orange}>Z</T>
        <path d="M30,160 Q22,236 112,232" fill="none" stroke={C.teal} strokeWidth={2.4} strokeDasharray="3 4" /><T x={60} y={246} c={C.teal} b s={12}>類向斜樞紐在這邊</T>
        <g transform="translate(350,20)">
          <T x={62} y={6} b s={13}>類背斜</T><path d="M10,190 L10,90 Q10,30 62,30 Q114,30 114,90 L114,190" fill="none" stroke={INK} strokeWidth={3} />
          <T x={32} y={130} b s={17} c={C.orange}>Z</T><T x={62} y={56} b s={14}>M</T><T x={92} y={130} b s={17} c={C.blue}>S</T>
        </g>
        <g transform="translate(500,20)">
          <T x={62} y={6} b s={13}>類向斜 ✓</T><path d="M10,24 L10,124 Q10,184 62,184 Q114,184 114,124 L114,24" fill="none" stroke={C.teal} strokeWidth={3} />
          <T x={32} y={90} b s={17} c={C.blue}>S</T><T x={62} y={170} b s={14}>W</T><T x={92} y={90} b s={17} c={C.orange}>Z</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ Millerstown 剖面（kink 法，座標由 tools 算好） ═════════════ */

export function MillerstownFig() {
  const O = 60; // 往下平移
  const lay: [string, string, string][] = [
    ["88,40 233,-34 572,-34 874,314 983,216 1035,251", "", ""],
    ["88,74 240,-4 558,-4 872,357 986,254 1035,287", "", ""],
    ["88,111 248,29 543,29 869,404 989,296 1035,327", "", ""],
    ["88,205 268,113 505,113 862,523 996,402 1035,428", "", ""],
    ["88,270 282,171 479,171 856,606 1001,475 1035,498", "", ""],
    ["88,389 307,277 430,277 847,757 1011,610 1035,626", "", ""],
    ["88,448 320,330 406,330 843,832 1015,677 1035,690", "", ""],
    ["88,568 346,436 358,436 833,983 1025,811 1035,818", "", ""],
  ];
  const topo = "88,230 143,216 200,200 243,193 286,188 320,183 397,190 470,190 503,196 560,222 605,239 700,251 745,257 795,263 850,269 909,270 950,270 987,272 1016,275 1035,276";
  return (
    <Fig
      caption="用 kink 法完成的 Millerstown 剖面（座標從考卷圖量出來計算，水平＝垂直比例）。傾角：西北翼約 27°、脊部水平、東南翼約 49°、向斜東翼約 42°、最東約 34°。紅虛線＝軸面，通過地面上的 h 點、平分兩側岩層的夾角，傾角（從右側水平量）約 103°、65°、87°、94°。東南翼量到的厚度：St 約 820 ft、Srkm 約 1190 ft、Sb 約 470 ft、Sw 約 420 ft；往下畫 Oj 1500、Bald Eagle 750、Reedsville 1500 ft。脊部兩條軸面往下收斂，平坦的脊部越深越窄。"
      source="2022、2025 期末考；Suppe (1985) 的 kink 法"
    >
      <svg viewBox="70 0 1000 620" className="fg-svg" role="img" aria-label="Millerstown 剖面：平頂背斜、向斜、小背斜，各層等厚">
        <defs>
          <clipPath id="ml-dn"><path d={`M88,${230 + O} L${topo.split(" ").map((p) => { const [x, y] = p.split(","); return `${x},${Number(y) + O}`; }).join(" L")} L1035,${560} L88,560 Z`} /></clipPath>
        </defs>
        <g transform={`translate(0,${O})`}>
          {lay.map(([p], i) => <polyline key={i} points={p} fill="none" stroke={INK} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="7 6" clipPath={undefined} />)}
        </g>
        <rect x={70} y={560} width={1000} height={60} fill="hsl(var(--card))" />
        <g clipPath="url(#ml-dn)"><g transform={`translate(0,${O})`}>
          {lay.map(([p], i) => <polyline key={i} points={p} fill="none" stroke={i === 4 ? C.teal : INK} strokeWidth={i === 4 ? 5 : 3} />)}
        </g></g>
        <g transform={`translate(0,${O})`} stroke={C.rose} strokeWidth={2.5} strokeDasharray="10 7">
          <path d="M246,20 L354,470" /><path d="M547,20 L342,470" /><path d="M892,20 L865,470" /><path d="M969,20 L1001,470" />
        </g>
        <polyline points={topo} transform={`translate(0,${O})`} fill="none" stroke={C.orange} strokeWidth={4} />
        <path d="M88,395 L1035,395" stroke={C.blue} strokeWidth={1.5} strokeDasharray="4 6" />
        <T x={108} y={388} s={18} c={C.blue} a="start">海平面</T>
        <T x={96} y={30} s={22} b a="start">NW</T><T x={1030} y={30} s={22} b a="end">SE</T>
        <g><T x={380} y={290} s={20} b>Oj</T><T x={368} y={368} s={20} b>Bald Eagle</T><T x={362} y={450} s={20} b>Reedsville</T>
          <T x={606} y={338} s={20} b>St</T><T x={730} y={368} s={20} b>Srkm</T><T x={797} y={354} s={18} b>Sb</T><T x={838} y={354} s={18} b>Sw</T><T x={876} y={350} s={18} b>Sto</T></g>
        <g><path d="M760,596 L1043,596" stroke={INK} strokeWidth={4} /><T x={760} y={586} s={17}>0</T><T x={1040} y={586} s={17}>4000 ft</T></g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 平衡剖面 ═════════════ */

export function BalancingFig() {
  return (
    <Fig
      caption="上：等長度法。把上盤每一層的線段量長度、拉直，斷坡對斷坡、斷坪對斷坪接回去；變形後剖面長 l′、回復後長 l，縮短量 = l − l′。前提是曲滑褶皺：層長和層厚都不變。下：等面積法。被擠出來、高過區域高度的面積 A，等於從右邊推進去的長方形面積：A = S × D。知道縮短量 S 就能算滑脫面深度 D = A/S，反過來也行；層長、層厚改變時仍然適用（只要沒有壓密、沒有物質進出剖面）。"
      source="Fossen (2016) Ch21；課堂投影片 Ch21 p.6–10；Mitra & Namson (1989)"
    >
      <svg viewBox="0 0 640 350" className="fg-svg" role="img" aria-label="等長度法與等面積法">
        <Defs id="bl" />
        <T x={12} y={18} a="start" b s={13.5}>等長度法（constant length）</T>
        <g transform="translate(0,20)">
          <path d="M40,84 L200,84 L240,60 L420,60" fill="none" stroke={C.rose} strokeWidth={3} />
          <path d="M40,64 L170,64 L212,38 L290,38 L330,60 M40,48 L162,48 L204,22 L296,22 L336,46 L420,46" fill="none" stroke={C.teal} strokeWidth={3} />
          <path d="M224,69 L440,69 M206,81 L440,81" stroke={INK} strokeWidth={2} strokeOpacity={0.6} />
          <T x={478} y={60} a="start">現在：長度 l′</T>
        </g>
        <path d="M230,116 L230,132" stroke={INK} strokeWidth={2.4} markerEnd="url(#bl-k)" /><T x={300} y={129} s={12}>拉直、斷坡對斷坡</T>
        <g transform="translate(0,132)">
          <path d="M40,36 L300,36 L340,12 L470,12" fill="none" stroke={C.rose} strokeWidth={2} strokeDasharray="6 4" />
          <path d="M40,20 L322,20 M40,8 L470,8" stroke={C.teal} strokeWidth={3} /><path d="M332,20 L470,20 M308,34 L470,34" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
          <path d="M420,46 L470,46" stroke={C.orange} strokeWidth={3} /><T x={445} y={62} b c={C.orange} s={12}>縮短量</T>
          <T x={488} y={26} a="start">回復後：長度 l</T><circle cx={40} cy={22} r={4} fill={INK} /><T x={22} y={26} s={11}>固定</T>
        </g>
        <path d="M12,206 L628,206" stroke={INK} strokeOpacity={0.2} />
        <T x={12} y={226} a="start" b s={13.5}>等面積法（constant area）</T>
        <g transform="translate(0,232)">
          <rect x={60} y={42} width={360} height={54} fill={C.gold} fillOpacity={0.2} stroke={INK} strokeWidth={1.4} />
          <path d="M100,42 Q170,38 210,8 Q240,-8 272,10 Q310,38 360,42 Z" fill={C.teal} fillOpacity={0.45} stroke={C.teal} strokeWidth={2} />
          <rect x={420} y={42} width={70} height={54} fill={C.orange} fillOpacity={0.45} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
          <T x={240} y={32} b>A</T><T x={455} y={74} b>A</T>
          <path d="M60,96 L490,96" stroke={C.rose} strokeWidth={3} /><T x={150} y={112} c={C.rose} b s={12}>滑脫面</T>
          <path d="M46,44 L46,94" stroke={INK} strokeWidth={1.6} markerStart="url(#bl-k)" markerEnd="url(#bl-k)" /><T x={32} y={74} b>D</T>
          <path d="M422,34 L488,34" stroke={INK} strokeWidth={1.6} markerStart="url(#bl-k)" markerEnd="url(#bl-k)" /><T x={455} y={27} b>S</T>
          <T x={560} y={64} b s={15}>D = A / S</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 鹽：密度反轉與三種上升方式 ═════════════ */

export function SaltFig() {
  const salt = { fill: C.violet, fillOpacity: 0.45, stroke: INK, strokeWidth: 1.3 };
  const st = (y: number, a: number, b: number) => <><path d={`M0,${y} L${a},${y}`} stroke={INK} strokeOpacity={0.55} /><path d={`M${b},${y} L190,${y}`} stroke={INK} strokeOpacity={0.55} /></>;
  return (
    <Fig
      caption="左：為什麼會有浮力。沉積物越埋越壓密，密度從不到 2.0 增加到 2.2 以上；岩鹽幾乎沒有孔隙、不可壓縮，密度一直是 2.16 g/cm³。約 1–2 km 以下，上面的地層比鹽重，就出現密度反轉。但蓋層有強度，光靠密度反轉通常推不動，要靠差異荷重或斷層幫忙。右：三種上升方式。反應式：伸張斷層把蓋層變薄，鹽補進空間；主動式：鹽用力頂開蓋層，把兩側地層翻起來（flap）；被動式：鹽頂一直在地表附近，沉積和上升同步，兩側地層下沉（downbuilding）。"
      source="Fossen (2016) Ch20；課堂投影片 Ch20 p.10–12、p.29–31、p.37"
    >
      <svg viewBox="0 0 640 380" className="fg-svg" role="img" aria-label="鹽與沉積物的密度隨深度變化，以及反應式、主動式、被動式貫入">
        <Defs id="st" />
        <g transform="translate(50,24)">
          <path d="M0,0 L0,300 M0,0 L170,0" stroke={INK} strokeWidth={1.6} />
          <T x={85} y={-8} s={12}>密度（g/cm³）→</T>
          {[[0, "0"], [75, "1"], [150, "2"], [225, "3"], [300, "4 km"]].map(([y, l]) => <T key={l} x={-6} y={Number(y) + 4} a="end" s={11.5}>{l}</T>)}
          <path d="M20,0 Q80,40 104,112 Q124,190 138,300" fill="none" stroke={C.orange} strokeWidth={3} />
          <path d="M104,0 L104,300" stroke={C.violet} strokeWidth={3} />
          <path d="M104,112 Q124,190 138,300 L104,300 Z" fill={C.rose} fillOpacity={0.2} />
          <T x={112} y={24} a="start" c={C.violet} b s={12}>鹽 2.16</T><T x={18} y={70} c={C.orange} b s={12} a="start">沉積物</T>
          <T x={148} y={226} b s={12} c={C.rose} a="start">密度</T><T x={148} y={242} b s={12} c={C.rose} a="start">反轉</T>
          <path d="M-0,112 L100,112" stroke={INK} strokeDasharray="4 4" />
        </g>
        <g transform="translate(262,18) scale(0.92)">
          <T x={95} y={6} b s={13}>反應式 reactive</T>
          <g transform="translate(0,16)">
            <path d="M0,130 L0,106 L66,106 L95,58 L124,106 L190,106 L190,130 Z" {...salt} />
            {st(26, 48, 142)}{st(52, 58, 132)}{st(80, 72, 118)}
            <path d="M44,18 L88,68 M146,18 L102,68 M66,30 L90,60 M124,30 L100,60" stroke={C.blue} strokeWidth={2.2} />
            <path d="M34,8 L6,8" stroke={INK} strokeWidth={2.2} markerEnd="url(#st-k)" /><path d="M156,8 L184,8" stroke={INK} strokeWidth={2.2} markerEnd="url(#st-k)" />
          </g>
        </g>
        <g transform="translate(462,18) scale(0.92)">
          <T x={90} y={6} b s={13}>主動式 active</T>
          <g transform="translate(-6,16)">
            <path d="M0,130 L0,112 L60,112 Q64,40 95,32 Q126,40 130,112 L190,112 L190,130 Z" {...salt} />
            <path d="M0,40 L40,40 Q66,34 78,8 L112,8 Q124,34 150,40 L190,40 M0,66 L34,66 Q56,62 66,40 M190,66 L156,66 Q134,62 124,40 M0,90 L40,90 Q56,88 61,74 M190,90 L150,90 Q134,88 129,74" fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={1.6} />
            <path d="M95,104 L95,54" stroke={INK} strokeWidth={2.6} markerEnd="url(#st-k)" />
            <T x={34} y={26} s={11.5} b>flap 翻起</T>
          </g>
        </g>
        <g transform="translate(262,196) scale(0.92)">
          <T x={95} y={6} b s={13}>被動式 passive</T>
          <g transform="translate(0,16)">
            <path d="M0,130 L0,118 L64,118 L64,18 Q95,8 126,18 L126,118 L190,118 L190,130 Z" {...salt} />
            <path d="M0,24 L64,22 M126,22 L190,24 M0,48 Q34,54 64,44 M126,44 Q156,54 190,48 M0,76 Q34,84 64,68 M126,68 Q156,84 190,76" fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={1.6} />
            <path d="M30,36 L30,92" stroke={C.orange} strokeWidth={2.4} markerEnd="url(#st-orange)" /><path d="M160,36 L160,92" stroke={C.orange} strokeWidth={2.4} markerEnd="url(#st-orange)" />
            <path d="M95,104 L95,40" stroke={INK} strokeWidth={2.4} markerEnd="url(#st-k)" />
          </g>
        </g>
        <g transform="translate(456,196) scale(0.92)">
          <T x={95} y={6} b s={13}>擠壓後：淚滴狀</T>
          <g transform="translate(0,16)">
            <path d="M95,16 Q136,24 126,52 Q112,72 95,78 Q78,72 64,52 Q54,24 95,16 Z" {...salt} /><path d="M0,130 L0,120 L68,120 Q88,112 95,96 Q102,112 122,120 L190,120 L190,130 Z" {...salt} />
            <path d="M95,78 L95,96" stroke={C.rose} strokeWidth={4} /><T x={112} y={92} a="start" b s={12} c={C.rose}>鹽焊 weld</T>
            <path d="M8,60 L44,60" stroke={INK} strokeWidth={2.4} markerEnd="url(#st-k)" /><path d="M182,60 L146,60" stroke={INK} strokeWidth={2.4} markerEnd="url(#st-k)" />
            <T x={150} y={113} s={11.5}>鹽腳 pedestal</T>
          </g>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ 萊萊岩脈：沿葉理 vs 切葉理破壞 ═════════════ */

export function FoliationFailureFig() {
  return (
    <Fig
      caption="左：平面圖。右移的南北向斷層需要東北–西南方向的 σ₁。理論上會有一對共軛斷層：N10°E 的右移，和約 N70°E 的左移。右移那組幾乎平行葉理（N5°E），左移那組要切過葉理。右：莫爾圖。沿葉理的包絡線比較低（凝聚力和摩擦係數都小），切葉理的比較高；差應力增加時，圓上代表葉理面的點先碰到低的那條，所以右移組先滑，差應力上不去，左移組就長不出來。圓的其他部分超過低包絡線沒關係，低包絡線只適用於葉理那個方位。"
      source="2022、2025 期末考；Fossen (2016) §7、§19.4；斷層、葉理位態取自考題"
    >
      <svg viewBox="0 0 640 270" className="fg-svg" role="img" aria-label="葉理弱面使右移斷層優先形成">
        <Defs id="ff" />
        <g transform="translate(10,10)">
          <rect width={250} height={230} fill="none" stroke={INK} strokeOpacity={0.4} />
          {[20, 45, 70, 95, 120, 145, 170, 195, 220].map((x) => <path key={x} d={`M${x},230 L${x + 20},0`} stroke={INK} strokeOpacity={0.3} />)}
          <path d="M0,92 L74,92 M88,112 L158,112 M172,132 L250,132" stroke={C.gold} strokeWidth={8} />
          <path d="M66,190 L98,10 M150,210 L182,30" stroke={C.rose} strokeWidth={3} />
          <path d="M52,196 L230,132" stroke={C.blue} strokeWidth={2} strokeDasharray="6 5" />
          <path d="M74,72 L84,18" stroke={INK} strokeWidth={1.6} markerEnd="url(#ff-k)" /><path d="M108,18 L98,72" stroke={INK} strokeWidth={1.6} markerEnd="url(#ff-k)" />
          <path d="M236,14 L208,46" stroke={C.orange} strokeWidth={3.4} markerEnd="url(#ff-orange)" /><path d="M12,222 L40,190" stroke={C.orange} strokeWidth={3.4} markerEnd="url(#ff-orange)" />
          <T x={222} y={64} b c={C.orange} s={14}>σ₁</T><T x={30} y={82} b c={C.gold}>岩脈</T><T x={128} y={34} b c={C.rose}>右移</T><T x={192} y={176} b c={C.blue} s={12}>左移：切葉理</T><T x={232} y={222} s={11.5} a="end">葉理 N5°E</T>
        </g>
        <g transform="translate(300,20)">
          <path d="M20,200 L320,200 M40,220 L40,10" stroke={INK} strokeWidth={1.8} /><T x={318} y={217} s={13}>σn</T><T x={26} y={16} s={13}>τ</T>
          <path d="M40,136 L300,22" stroke={C.blue} strokeWidth={3} /><T x={196} y={36} b c={C.blue}>切過葉理</T>
          <path d="M40,186 L310,90" stroke={C.rose} strokeWidth={3} /><T x={300} y={82} b c={C.rose} s={12}>沿葉理</T>
          <path d="M104,200 A52,52 0 0 1 208,200" fill={C.gold} fillOpacity={0.18} stroke={INK} strokeWidth={2} />
          <circle cx={138} cy={151} r={6} fill={C.rose} />
          <T x={104} y={217} s={13}>σ₃</T><T x={208} y={217} s={13}>σ₁</T><T x={128} y={136} b s={12} c={C.rose}>葉理面在這點</T>
          <T x={34} y={136} a="end" s={12}>C</T><T x={34} y={190} a="end" s={12}>Cw</T>
        </g>
      </svg>
    </Fig>
  );
}

/* ═════════════ Hubbert–Rubey 互動 ═════════════ */

export function PorePressureDemo() {
  const [lam, setLam] = useState(0.4);
  const [len, setLen] = useState(100);
  const [mu, setMu] = useState(0.8);
  const h = 5, sn = 132.3, ucs = 50; // 2700 kg/m³、5 km
  const sf = mu * (1 - lam) * sn;
  const push = (sf * len) / h; // 力平衡需要的端面應力
  const lamA = Math.max(0, 1 - ucs / (mu * sn));
  const lamB = Math.max(0, 1 - (ucs * h) / (mu * sn * len));
  const bar = (v: number, max: number) => Math.min(1, v / max) * 250;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：岩席推得動嗎</b>
        <span>5 km 厚、2700 kg/m³、砂岩強度 50 MPa</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox="0 0 360 230" className="ix-svg" role="img" aria-label="孔隙液壓因子改變基底摩擦與需要的推力">
          <text x={12} y={20} style={{ fontSize: 12, fontWeight: 800 }}>① 投影片算法：摩擦應力 vs 岩石強度</text>
          <rect x={12} y={30} width={bar(sf, 125)} height={20} fill={sf > ucs ? C.rose : C.teal} />
          <line x1={12 + bar(ucs, 125)} x2={12 + bar(ucs, 125)} y1={26} y2={56} stroke={INK} strokeWidth={2} />
          <text x={270} y={45} style={{ fontSize: 12, fontWeight: 800 }}>{sf.toFixed(1)} MPa</text>
          <text x={12 + bar(ucs, 125)} y={70} textAnchor="middle" style={{ fontSize: 11 }}>強度 50</text>
          <text x={12} y={92} style={{ fontSize: 12.5, fontWeight: 800, fill: sf > ucs ? C.rose : C.teal }}>{sf > ucs ? "摩擦大於強度：先碎" : "摩擦小於強度：滑得動"}</text>
          <line x1={12} x2={348} y1={106} y2={106} stroke={INK} strokeOpacity={0.25} />
          <text x={12} y={128} style={{ fontSize: 12, fontWeight: 800 }}>② 力平衡：後端面需要的推應力</text>
          <rect x={12} y={138} width={bar(push, 125)} height={20} fill={push > ucs ? C.rose : C.teal} />
          <line x1={12 + bar(ucs, 125)} x2={12 + bar(ucs, 125)} y1={134} y2={164} stroke={INK} strokeWidth={2} />
          <text x={270} y={153} style={{ fontSize: 12, fontWeight: 800 }}>{push.toFixed(0)} MPa</text>
          <text x={12 + bar(ucs, 125)} y={178} textAnchor="middle" style={{ fontSize: 11 }}>強度 50</text>
          <text x={12} y={200} style={{ fontSize: 12.5, fontWeight: 800, fill: push > ucs ? C.rose : C.teal }}>{push > ucs ? "後端先被壓碎" : "整塊推得動"}</text>
          <text x={12} y={220} style={{ fontSize: 11 }}>推應力 = 摩擦 × 長度 ÷ 厚度</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>孔隙液壓因子 λ</span><span>{lam.toFixed(2)}</span></label>
            <input type="range" min={0} max={1} step={0.01} value={lam} onChange={(e) => setLam(+e.target.value)} /></div>
          <div className="ix-row"><label><span>岩席長度</span><span>{len} km</span></label>
            <input type="range" min={10} max={150} step={5} value={len} onChange={(e) => setLen(+e.target.value)} /></div>
          <div className="ix-row"><label><span>摩擦係數 μ</span><span>{mu.toFixed(2)}</span></label>
            <input type="range" min={0.1} max={0.85} step={0.05} value={mu} onChange={(e) => setMu(+e.target.value)} /></div>
          <div className="ix-readout">
            算法 ① 需要 λ ≥ <b>{lamA.toFixed(2)}</b>
            <br />算法 ② 需要 λ ≥ <b>{lamB.toFixed(3)}</b>
          </div>
          <div className="ix-note">先預測：岩席加長一倍，哪一個算法的答案會變？①只比較應力，和長度無關；②把底面和端面的面積算進去，越長越難推，λ 要非常接近 1。</div>
        </div>
      </div>
    </figure>
  );
}
