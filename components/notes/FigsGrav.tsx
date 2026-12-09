"use client";

import { useState } from "react";
import "./notes.css";
import { INK, C, fmt, halo, clamp, axis, poly, Frame } from "./ggKit";

// 114-2〈地球物理原理〉重力篇（洪淑蕙老師）的互動圖
const G = 6.674e-11;
const MGAL = 1e-5;

/* ═════════════ 重力 1：兩層地球的轉動慣量 ═════════════ */

const PLANETS: [string, number][] = [["地球", 0.3307], ["金星", 0.337], ["火星", 0.364], ["月球", 0.393], ["均勻球", 0.4]];

export function TwoLayerInertiaDemo() {
  const [k, setK] = useState(0.546);
  const [f, setF] = useState(2.5);
  const M = 5.972e24, a = 6.371e6;
  const x = f - 1;
  const ratio = (0.4 * (1 + x * k ** 5)) / (1 + x * k ** 3);
  const rhoM = M / ((4 / 3) * Math.PI * a ** 3 * (1 + x * k ** 3));
  const rhoC = f * rhoM;
  const coreMassFrac = (f * k ** 3) / (1 + x * k ** 3);
  const solve = () => {
    const den = 0.3307 * k ** 3 - 0.4 * k ** 5;
    if (den > 0) setF(clamp(1 + (0.4 - 0.3307) / den, 1, 8));
  };
  const W = 400, H = 250;
  const R = 95, cx = 110, cy = 120;
  const b = axis(240, 390, 30, 220, 0, 1, 0.42, 0.2);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：地核多大、多重，轉動慣量才會是 0.3307？</b>
        <span>兩層地球：地函密度 ρₘ、地核密度 f·ρₘ、地核半徑 k·a</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="兩層地球的轉動慣量">
          <circle cx={cx} cy={cy} r={R} fill={C.sage} fillOpacity={0.35} stroke={INK} />
          <circle cx={cx} cy={cy} r={R * k} fill={C.orange} fillOpacity={clamp(0.2 + f * 0.1, 0.2, 0.85)} stroke={INK} />
          <line x1={cx} y1={cy - R - 12} x2={cx} y2={cy + R + 12} stroke={INK} strokeDasharray="4 3" />
          <text x={cx + 6} y={cy - R - 4} style={{ fontSize: 9.5, ...halo }}>自轉軸</text>
          <text x={cx} y={cy + 4} textAnchor="middle" style={{ fontSize: 10.5, fontWeight: 700, ...halo }}>地核 {fmt(rhoC, 0)}</text>
          <text x={cx} y={cy - R * k - 10 > cy - R + 12 ? cy - R * k - 10 : cy - R + 14} textAnchor="middle" style={{ fontSize: 10, ...halo }}>地函 {fmt(rhoM, 0)} kg/m³</text>
          <line x1={b.x0} x2={b.x0} y1={b.Y(0.42)} y2={b.Y(0.2)} stroke={INK} strokeWidth={1.4} />
          {[0.2, 0.25, 0.3, 0.35, 0.4].map((v) => (
            <g key={v}>
              <line x1={b.x0 - 4} x2={b.x0} y1={b.Y(v)} y2={b.Y(v)} stroke={INK} />
              <text x={b.x0 - 6} y={b.Y(v) + 3} textAnchor="end" style={{ fontSize: 9 }}>{v.toFixed(2)}</text>
            </g>
          ))}
          <text x={b.x0 + 4} y={20} style={{ fontSize: 10, fontWeight: 700 }}>I / Ma²</text>
          {PLANETS.map(([n, v]) => (
            <g key={n}>
              <line x1={b.x0} x2={b.x0 + 26} y1={b.Y(v)} y2={b.Y(v)} stroke={INK} strokeOpacity={0.5} />
              <text x={b.x0 + 30} y={b.Y(v) + ({ 均勻球: -3, 月球: 10, 火星: 3, 金星: -3, 地球: 11 } as Record<string, number>)[n]} style={{ fontSize: 9.5, ...halo }}>{n} {v}</text>
            </g>
          ))}
          <polygon points={`${b.x0},${b.Y(ratio)} ${b.x0 - 10},${b.Y(ratio) - 6} ${b.x0 - 10},${b.Y(ratio) + 6}`} fill={C.rose} />
          <text x={b.x0 + 96} y={b.Y(clamp(ratio, 0.21, 0.41)) + 4} style={{ fontSize: 11, fontWeight: 800, fill: C.rose, ...halo }}>{ratio.toFixed(4)}</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>地核半徑 k = r<sub>c</sub>/a</span><span>{k.toFixed(3)}（{fmt(k * 6371, 0)} km）</span></label><input type="range" min={0.3} max={0.8} step={0.001} value={k} onChange={(e) => setK(+e.target.value)} /></div>
          <div className="ix-row"><label><span>密度比 f = ρ<sub>c</sub>/ρₘ</span><span>{f.toFixed(2)}</span></label><input type="range" min={1} max={6} step={0.01} value={f} onChange={(e) => setF(+e.target.value)} /></div>
          <div className="ix-readout">
            I/Ma² = (2/5)·[1 + (f−1)k⁵] / [1 + (f−1)k³] = <b>{ratio.toFixed(4)}</b>
            <br />用地球總質量反推：ρₘ = <b>{fmt(rhoM, 0)}</b>、ρ<sub>c</sub> = <b>{fmt(rhoC, 0)}</b> kg/m³
            <br />地核佔總質量 {fmt(coreMassFrac * 100, 1)}%（實際約 32.5%）
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => setK(0.546)}>地核半徑用震波的 3480 km</button>
            <button type="button" className="ix-btn" onClick={solve}>用 I/Ma² = 0.3307 解出 f</button>
          </div>
          <div className="ix-note">
            質量越集中在中心，I/Ma² 越小；均勻球是 0.4。地球的 0.3307 加上震波定出的地核半徑，就能解出兩層的密度：約 4150 和 12,500 kg/m³。和 PREM 的平均值（地函約 4450、地核約 10,900）方向一致但有差距，因為真實地函本身也是越深越重，用「均勻地函」近似會把差異都推給地核。右邊的刻度：I/Ma² 越接近 0.4，地核佔的質量越小（月球的核很小）。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 重力 2：正常重力隨緯度 ═════════════ */

const OMEGA = 7.292115e-5;
const gNormal = (phi: number) => 9.780327 * (1 + 0.0053024 * Math.sin(phi) ** 2 - 0.0000058 * Math.sin(2 * phi) ** 2);

export function NormalGravityDemo() {
  const [lat, setLat] = useState(23.5);
  const W = 400, H = 250;
  const a = axis(56, W - 12, 20, 210, 0, 90, 9.835, 9.775);
  const ph = (lat * Math.PI) / 180;
  const g = gNormal(ph);
  const cen = OMEGA ** 2 * 6.378e6 * Math.cos(ph) ** 2;
  const grad = 9.780327 * 0.0053024 * Math.sin(2 * ph) / 6371e3 / MGAL * 1000; // mGal/km
  const lats = Array.from({ length: 91 }, (_, i) => i);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：正常重力隨緯度怎麼變</b>
        <span>國際重力公式（GRS80）：g = 9.780327 (1 + 0.0053024 sin²φ − 0.0000058 sin²2φ)</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="正常重力與緯度">
          <Frame a={a} xt={[0, 15, 30, 45, 60, 75, 90]} yt={[9.78, 9.79, 9.8, 9.81, 9.82, 9.83]} xl="緯度 φ（°）" yl="g（m/s²）" yf={(v) => v.toFixed(2)} />
          <polyline points={poly(lats.map((l) => [a.X(l), a.Y(gNormal((l * Math.PI) / 180))]))} fill="none" stroke={C.orange} strokeWidth={2.6} />
          <line x1={a.X(lat)} x2={a.X(lat)} y1={a.y0} y2={a.y1} stroke={INK} strokeDasharray="4 3" strokeOpacity={0.6} />
          <circle cx={a.X(lat)} cy={a.Y(g)} r={5} fill={C.rose} stroke={INK} />
          <text x={clamp(a.X(lat) + 8, 60, 300)} y={a.Y(g) - 8} style={{ fontSize: 10.5, fontWeight: 700, ...halo }}>{g.toFixed(5)} m/s²</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>緯度 φ</span><span>{lat.toFixed(1)}°</span></label><input type="range" min={0} max={90} step={0.5} value={lat} onChange={(e) => setLat(+e.target.value)} /></div>
          <div className="ix-readout">
            正常重力 g(φ) = <b>{g.toFixed(5)} m/s²</b>，比赤道大 <b>{fmt((g - 9.780327) / MGAL, 0)} mGal</b>
            <br />離心力在鉛直方向的分量 ω²R cos²φ = {fmt(cen / MGAL, 0)} mGal
            <br />緯度校正：每往北 1 km，g 增加 <b>{grad.toFixed(3)} mGal</b>（= 0.81 sin2φ）
          </div>
          <div className="ix-btns">
            {[["赤道", 0], ["台灣南部 22°", 22], ["台北 25°", 25], ["45°", 45], ["極", 90]].map(([n, v]) => (
              <button key={n as string} type="button" className="ix-btn" onClick={() => setLat(v as number)}>{n}</button>
            ))}
          </div>
          <div className="ix-note">
            從赤道到極，g 多了約 5200 mGal（9.780 → 9.832）。兩個原因各佔一部分：赤道的離心力最大（約 3400 mGal，在極為 0），而且地球扁，極離地心比較近。緯度校正的梯度在 45° 最大（0.81 mGal/km），所以精密重力測量的測站位置要準到幾公尺。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 重力 3：簡單形體的重力異常 ═════════════ */

type Body = "球" | "水平圓柱" | "斷層（半無限板）";

export function GravityBodyDemo() {
  const [body, setBody] = useState<Body>("球");
  const [z, setZ] = useState(1.2); // km，中心深度
  const [s, setS] = useState(0.8); // km，半徑或板厚
  const [dr, setDr] = useState(-400);
  const dg = (xk: number) => {
    const x = xk * 1e3, zz = z * 1e3, ss = s * 1e3;
    if (body === "球") return ((4 / 3) * Math.PI * G * dr * ss ** 3 * zz) / (x * x + zz * zz) ** 1.5 / MGAL;
    if (body === "水平圓柱") return (2 * Math.PI * G * dr * ss * ss * zz) / (x * x + zz * zz) / MGAL;
    return (2 * G * dr * ss * (Math.PI / 2 + Math.atan(x / zz))) / MGAL;
  };
  const xs = Array.from({ length: 201 }, (_, i) => -10 + i * 0.1);
  const vals = xs.map(dg);
  const peak = body === "斷層（半無限板）" ? dg(10) : dg(0);
  const lim = Math.max(1, Math.abs(peak) * 1.15);
  const W = 400, H = 300;
  const a = axis(52, W - 12, 18, 150, -10, 10, dr >= 0 ? lim : lim * 0.1, dr >= 0 ? -lim * 0.1 : -lim);
  const d = axis(52, W - 12, 172, 290, -10, 10, 0, 6);
  const xHalf = body === "球" ? 0.766 * z : body === "水平圓柱" ? z : NaN;
  const overlap = body !== "斷層（半無限板）" && s >= z;
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：埋在地下的東西，地表量到什麼重力異常</b>
        <span>球、水平圓柱、斷層錯開的地層（半無限板）</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="簡單形體的重力異常">
          <Frame a={a} xt={[-10, -5, 0, 5, 10]} yt={[]} xl="" yl="Δg（mGal）" />
          <line x1={a.x0} x2={a.x1} y1={a.Y(0)} y2={a.Y(0)} stroke={INK} strokeOpacity={0.4} />
          <text x={a.x0 - 4} y={a.Y(peak) + 3} textAnchor="end" style={{ fontSize: 9 }}>{fmt(peak, 1)}</text>
          <text x={a.x0 - 4} y={a.Y(0) + 3} textAnchor="end" style={{ fontSize: 9 }}>0</text>
          <polyline points={poly(xs.map((x, i) => [a.X(x), a.Y(vals[i])]))} fill="none" stroke={C.orange} strokeWidth={2.6} />
          {Number.isFinite(xHalf) && xHalf < 10 && (
            <g>
              <line x1={a.X(-xHalf)} x2={a.X(xHalf)} y1={a.Y(peak / 2)} y2={a.Y(peak / 2)} stroke={C.rose} strokeWidth={1.6} />
              <text x={a.X(xHalf) + 4} y={a.Y(peak / 2) + 4} style={{ fontSize: 9.5, fill: C.rose, fontWeight: 700, ...halo }}>半寬 x½ = {fmt(xHalf, 2)} km</text>
            </g>
          )}
          <rect x={d.x0} y={d.Y(0)} width={d.x1 - d.x0} height={d.Y(6) - d.Y(0)} fill={C.brown} fillOpacity={0.15} />
          <line x1={d.x0} x2={d.x1} y1={d.Y(0)} y2={d.Y(0)} stroke={INK} />
          {body === "球" && <circle cx={d.X(0)} cy={d.Y(z)} r={Math.max(2, d.X(s) - d.X(0))} fill={dr < 0 ? C.sky : C.rose} fillOpacity={0.6} stroke={INK} />}
          {body === "水平圓柱" && <ellipse cx={d.X(0)} cy={d.Y(z)} rx={Math.max(2, d.X(s) - d.X(0))} ry={Math.max(2, d.Y(s) - d.Y(0))} fill={dr < 0 ? C.sky : C.rose} fillOpacity={0.6} stroke={INK} />}
          {body === "斷層（半無限板）" && <rect x={d.X(0)} y={d.Y(z - s / 2)} width={d.x1 - d.X(0)} height={d.Y(s) - d.Y(0)} fill={dr < 0 ? C.sky : C.rose} fillOpacity={0.6} stroke={INK} />}
          {body === "斷層（半無限板）" && <line x1={d.X(0)} x2={d.X(0)} y1={d.Y(0)} y2={d.Y(6)} stroke={INK} strokeDasharray="4 3" />}
          {[0, 2, 4, 6].map((v) => <text key={v} x={d.x0 - 4} y={d.Y(v) + 3} textAnchor="end" style={{ fontSize: 9 }}>{v}</text>)}
          <text x={d.x0 - 30} y={d.Y(3)} transform={`rotate(-90 ${d.x0 - 30} ${d.Y(3)})`} textAnchor="middle" style={{ fontSize: 10 }}>深度（km）</text>
          <text x={d.x1} y={d.Y(6) + 2} textAnchor="end" style={{ fontSize: 9, ...halo }}>水平距離 −10 到 10 km（地下剖面等比例）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-btns">
            {(["球", "水平圓柱", "斷層（半無限板）"] as Body[]).map((t) => (
              <button key={t} type="button" className="ix-btn" aria-pressed={body === t} onClick={() => setBody(t)}>{t}</button>
            ))}
          </div>
          <div className="ix-row"><label><span>{body === "斷層（半無限板）" ? "板中心深度" : "中心深度 z"}</span><span>{fmt(z, 2)} km</span></label><input type="range" min={0.2} max={5} step={0.05} value={z} onChange={(e) => setZ(+e.target.value)} /></div>
          <div className="ix-row"><label><span>{body === "斷層（半無限板）" ? "板厚 t" : "半徑 a"}</span><span>{fmt(s, 2)} km</span></label><input type="range" min={0.1} max={3} step={0.05} value={s} onChange={(e) => setS(+e.target.value)} /></div>
          <div className="ix-row"><label><span>密度差 Δρ</span><span>{dr} kg/m³</span></label><input type="range" min={-1200} max={1200} step={50} value={dr} onChange={(e) => setDr(+e.target.value)} /></div>
          <div className="ix-readout">
            {body === "斷層（半無限板）" ? (
              <>斷層正上方 Δg(0) = πGΔρt = <b>{fmt(dg(0), 1)} mGal</b>；板上方遠處 → 2πGΔρt = {fmt(dg(10) * 1.03, 1)} mGal（無限板）</>
            ) : (
              <>正上方 Δg<sub>max</sub> = <b>{fmt(peak, 2)} mGal</b>；半寬 x½ = {fmt(xHalf, 2)} km → 推回的深度 z = {body === "球" ? "1.305" : "1.0"} × x½ = {fmt(z, 2)} km</>
            )}
            {overlap && <><br /><b>半徑大於深度：物體凸出地表了，換小一點</b></>}
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setBody("球"); setZ(1.2); setS(1.09); setDr(-400); }}>鹽丘（−400 kg/m³）</button>
            <button type="button" className="ix-btn" onClick={() => { setBody("斷層（半無限板）"); setZ(1); setS(2); setDr(1200); }}>斷層錯開的地層（Δρ 1200、厚 2 km）</button>
          </div>
          <div className="ix-note">
            重點是曲線的「寬度」只和深度有關、「高度」才和質量有關：同一個深度，換大小或密度只改高度，不改形狀。所以讀出半寬就能推深度：球 z = 1.305 x½，水平圓柱 z = x½。斷層錯開的地層（Fowler 的半無限板）在斷層正上方剛好是無限板的一半；板越淺，轉變越陡。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 重力 4：補償程度與重力異常 ═════════════ */

export function IsostaticAnomalyDemo() {
  const [Hm, setHm] = useState(3);
  const [wid, setWid] = useState(60);
  const [comp, setComp] = useState(1);
  const rc = 2700, rm = 3300, T0 = 30;
  const dx = 4;
  const X = Array.from({ length: 251 }, (_, i) => -500 + i * dx); // km
  const h = (x: number) => Hm * Math.exp(-(x * x) / (2 * wid * wid));
  const root = (x: number) => (comp * h(x) * rc) / (rm - rc);
  const zTop = 1.0, zRoot = (x: number) => T0 + root(x) / 2;
  const anomaly = (x0: number) => {
    let top = 0, rt = 0;
    for (const x of X) {
      const sTop = rc * h(x) * 1e3; // kg/m²
      const sRoot = -(rm - rc) * root(x) * 1e3;
      // 每一格當成一條寬 dx 的薄片，用精確的 2Gσ[tan⁻¹] 積分，避免格點太粗造成的鋸齒
      const a1 = (x - dx / 2 - x0) * 1e3, a2 = (x + dx / 2 - x0) * 1e3, z1 = zTop * 1e3, z2 = zRoot(x) * 1e3;
      top += 2 * G * sTop * (Math.atan(a2 / z1) - Math.atan(a1 / z1));
      rt += 2 * G * sRoot * (Math.atan(a2 / z2) - Math.atan(a1 / z2));
    }
    const fa = (top + rt) / MGAL;
    const bg = fa - (2 * Math.PI * G * rc * h(x0) * 1e3) / MGAL;
    return { fa, bg };
  };
  const xs = Array.from({ length: 101 }, (_, i) => -300 + i * 6);
  const vals = xs.map(anomaly);
  const c0 = anomaly(0);
  const W = 400, H = 320;
  const lim = Math.max(50, ...vals.map((v) => Math.max(Math.abs(v.fa), Math.abs(v.bg)))) * 1.1;
  const a = axis(50, W - 12, 18, 160, -300, 300, lim, -lim);
  const sec = axis(50, W - 12, 180, 300, -300, 300, -6, 65);
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：山有沒有山根，自由空氣異常和布蓋異常看得出來</b>
        <span>補償程度 0 = 剛性支撐、1 = 完全 Airy 補償</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="地殼均衡與重力異常">
          <Frame a={a} xt={[-300, -150, 0, 150, 300]} yt={[]} xl="" yl="mGal" />
          {[-lim / 1.1, 0, lim / 1.1].map((v) => <text key={v} x={a.x0 - 4} y={a.Y(v) + 3} textAnchor="end" style={{ fontSize: 9 }}>{fmt(v, 0)}</text>)}
          <line x1={a.x0} x2={a.x1} y1={a.Y(0)} y2={a.Y(0)} stroke={INK} strokeOpacity={0.4} />
          <polyline points={poly(xs.map((x, i) => [a.X(x), a.Y(vals[i].fa)]))} fill="none" stroke={C.orange} strokeWidth={2.4} />
          <polyline points={poly(xs.map((x, i) => [a.X(x), a.Y(vals[i].bg)]))} fill="none" stroke={C.blue} strokeWidth={2.4} />
          <text x={a.x1 - 4} y={a.y0 + 12} textAnchor="end" style={{ fontSize: 10, fontWeight: 700, fill: C.orange, ...halo }}>自由空氣異常</text>
          <text x={a.x1 - 4} y={a.y0 + 26} textAnchor="end" style={{ fontSize: 10, fontWeight: 700, fill: C.blue, ...halo }}>布蓋異常</text>
          <rect x={sec.x0} y={sec.Y(0)} width={sec.x1 - sec.x0} height={sec.Y(65) - sec.Y(0)} fill={C.clay} fillOpacity={0.15} />
          <polygon points={poly([...xs.map((x) => [sec.X(x), sec.Y(-h(x))] as [number, number]), ...xs.map((x) => [sec.X(x), sec.Y(T0 + root(x))] as [number, number]).reverse()])} fill={C.gold} fillOpacity={0.45} stroke={INK} strokeWidth={0.8} />
          <line x1={sec.x0} x2={sec.x1} y1={sec.Y(0)} y2={sec.Y(0)} stroke={C.blue} strokeDasharray="4 3" />
          <text x={sec.x0 + 4} y={sec.Y(T0 / 2)} style={{ fontSize: 9.5, ...halo }}>地殼 2700</text>
          <text x={sec.x0 + 4} y={sec.Y(55)} style={{ fontSize: 9.5, ...halo }}>地函 3300</text>
          {[0, 30, 60].map((v) => <text key={v} x={sec.x0 - 4} y={sec.Y(v) + 3} textAnchor="end" style={{ fontSize: 9 }}>{v}</text>)}
          <text x={sec.x1} y={H - 4} textAnchor="end" style={{ fontSize: 9, ...halo }}>水平 ±300 km；深度 km（垂直放大）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>山高</span><span>{fmt(Hm, 1)} km</span></label><input type="range" min={0.5} max={5} step={0.1} value={Hm} onChange={(e) => setHm(+e.target.value)} /></div>
          <div className="ix-row"><label><span>山的寬度（標準差）</span><span>{wid} km</span></label><input type="range" min={10} max={200} step={5} value={wid} onChange={(e) => setWid(+e.target.value)} /></div>
          <div className="ix-row"><label><span>補償程度</span><span>{fmt(comp * 100, 0)}%</span></label><input type="range" min={0} max={1.3} step={0.05} value={comp} onChange={(e) => setComp(+e.target.value)} /></div>
          <div className="ix-readout">
            山頂正下方：自由空氣異常 <b>{fmt(c0.fa, 0)} mGal</b>，布蓋異常 <b>{fmt(c0.bg, 0)} mGal</b>
            <br />{comp > 1.02 ? "過度補償：山根太深，自由空氣異常為負" : comp > 0.95 ? (wid >= 120 ? "完全補償的寬廣地形：自由空氣異常接近 0，布蓋異常是很大的負值" : "完全補償，但山不夠寬：山根比山深得多，中央仍有正的自由空氣異常（邊緣效應），兩側為負") : comp < 0.05 ? "沒有山根：布蓋異常接近 0，自由空氣異常 ≈ 2πGρh（每 km 約 +113 mGal）" : "補償不足：自由空氣異常為正"}
          </div>
          <div className="ix-note">
            用二維的線質量逐段積分算的（山的質量放在地表附近、山根放在莫荷面附近）。完全補償的山：自由空氣異常在山的中央接近 0，但兩側有「正中心、負兩側」的邊緣效應，因為山的質量比山根離測站近；把山變窄看看，邊緣效應會變得很明顯。所以只有比補償深度寬很多的地形，「自由空氣異常 ≈ 0」才成立。布蓋異常移除了山本身，只剩山根的負異常。
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ═════════════ 重力 4：冰後回彈與地函黏滯度 ═════════════ */

export function ReboundDemo() {
  const [logEta, setLogEta] = useState(Math.log10(6.6e20));
  const [lam, setLam] = useState(2000);
  const [w0, setW0] = useState(300);
  const rho = 3300, g = 10;
  const eta = 10 ** logEta;
  const tau = (4 * Math.PI * eta) / (rho * g * lam * 1e3) / 3.156e7; // 年
  const W = 400, H = 260;
  const a = axis(52, W - 12, 20, 220, 0, 20, w0, 0);
  const ts = Array.from({ length: 201 }, (_, i) => i * 0.1);
  const now = 10;
  const remain = w0 * Math.exp(-(now * 1000) / tau);
  const rate = (remain / tau) * 1000; // mm/yr
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>互動：冰融化之後，地面要多久才彈回來</b>
        <span>w(t) = w₀ e^(−t/τ)，τ = 4πη / (ρgλ)</span>
      </figcaption>
      <div className="ix-body">
        <svg viewBox={`0 0 ${W} ${H}`} className="ix-svg" role="img" aria-label="冰後回彈">
          <Frame a={a} xt={[0, 5, 10, 15, 20]} yt={[0, w0 / 2, w0]} xl="冰融化後經過的時間（千年）" yl="還沒彈回的下陷（m）" yf={(v) => fmt(v, 0)} />
          <polyline points={poly(ts.map((t) => [a.X(t), a.Y(w0 * Math.exp(-(t * 1000) / tau))]))} fill="none" stroke={C.orange} strokeWidth={2.6} />
          {tau / 1000 < 20 && (
            <g>
              <line x1={a.X(tau / 1000)} x2={a.X(tau / 1000)} y1={a.Y(0)} y2={a.Y(w0 / Math.E)} stroke={C.rose} strokeDasharray="4 3" />
              <line x1={a.x0} x2={a.X(tau / 1000)} y1={a.Y(w0 / Math.E)} y2={a.Y(w0 / Math.E)} stroke={C.rose} strokeDasharray="4 3" />
              <text x={a.X(tau / 1000) + 4} y={a.Y(w0 / Math.E) - 5} style={{ fontSize: 10, fontWeight: 700, fill: C.rose, ...halo }}>τ = {fmt(tau, 0)} 年（剩 1/e）</text>
            </g>
          )}
          <circle cx={a.X(now)} cy={a.Y(remain)} r={5} fill={C.blue} stroke={INK} />
          <text x={a.X(now) + 7} y={a.Y(remain) + 14} style={{ fontSize: 10, ...halo }}>一萬年後（約現在）</text>
        </svg>
        <div className="ix-panel">
          <div className="ix-row"><label><span>地函黏滯度 η</span><span>{eta.toExponential(1)} Pa·s</span></label><input type="range" min={19.5} max={22.5} step={0.05} value={logEta} onChange={(e) => setLogEta(+e.target.value)} /></div>
          <div className="ix-row"><label><span>下陷的波長 λ（冰蓋大小）</span><span>{fmt(lam, 0)} km</span></label><input type="range" min={300} max={6000} step={50} value={lam} onChange={(e) => setLam(+e.target.value)} /></div>
          <div className="ix-row"><label><span>初始下陷 w₀</span><span>{w0} m</span></label><input type="range" min={50} max={600} step={10} value={w0} onChange={(e) => setW0(+e.target.value)} /></div>
          <div className="ix-readout">
            鬆弛時間 τ = <b>{fmt(tau, 0)} 年</b>
            <br />一萬年後還剩 <b>{fmt(remain, 0)} m</b> 沒彈回，現在的抬升速率約 <b>{fmt(rate, 1)} mm/年</b>
          </div>
          <div className="ix-btns">
            <button type="button" className="ix-btn" onClick={() => { setLogEta(Math.log10(6.6e20)); setLam(2000); setW0(300); }}>Angerman 河（作業）</button>
            <button type="button" className="ix-btn" onClick={() => { setLogEta(21); setLam(3000); setW0(300); }}>η = 10²¹（常用值）</button>
          </div>
          <div className="ix-note">
            黏滯度越大、回彈越慢；波長越長（冰蓋越大）、回彈反而越快（大範圍的下陷，底下被擠開的地函量大、回流的路徑相對短）。實際做法反過來：從抬升的海灘階地定年，讀出 τ，代入 η = τρgλ/4π 求地函黏滯度。斯堪地那維亞和哈德遜灣到今天每年還在升約 1 cm。
          </div>
        </div>
      </div>
    </figure>
  );
}
