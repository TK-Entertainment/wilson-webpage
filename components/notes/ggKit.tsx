// 普通地質（113-1）互動圖共用的小工具；不放進 MDX components（content.tsx 不 import 這個檔）
export const INK = "currentColor";
export const C = { orange: "var(--orange)", teal: "var(--teal)", gold: "var(--gold)", rose: "#d0567a", violet: "#8a6fd1", blue: "#5b8bd9", sage: "var(--sage)", sky: "#4aa3c7", brown: "#a0714f", clay: "#c2603f" };
export const fmt = (x: number, d = 0) => (Number.isFinite(x) ? x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—");
export const halo = { paintOrder: "stroke" as const, stroke: "hsl(var(--card))", strokeWidth: 3 };
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const DEG = Math.PI / 180;

export function Marks({ p }: { p: string }) {
  return (
    <defs>
      {[
        ["k", "currentColor"],
        ["o", C.orange],
        ["t", C.teal],
        ["r", C.rose],
        ["b", C.blue],
      ].map(([id, c]) => (
        <marker key={id} id={`${p}-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" style={{ fill: c }} />
        </marker>
      ))}
    </defs>
  );
}

export type Axis = { x0: number; x1: number; y0: number; y1: number; X: (v: number) => number; Y: (v: number) => number };
export function axis(px0: number, px1: number, py0: number, py1: number, vx0: number, vx1: number, vy0: number, vy1: number): Axis {
  return {
    x0: px0,
    x1: px1,
    y0: py0,
    y1: py1,
    X: (v) => px0 + ((v - vx0) / (vx1 - vx0)) * (px1 - px0),
    Y: (v) => py0 + ((v - vy0) / (vy1 - vy0)) * (py1 - py0),
  };
}
export const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

export function Frame({ a, xt, yt, xl, yl, xTop = false, xf = (v: number) => `${v}`, yf = (v: number) => `${v}` }: { a: Axis; xt: number[]; yt: number[]; xl: string; yl: string; xTop?: boolean; xf?: (v: number) => string; yf?: (v: number) => string }) {
  const yAxisPx = xTop ? Math.min(a.y0, a.y1) : Math.max(a.y0, a.y1);
  return (
    <g>
      {yt.map((v) => (
        <g key={`y${v}`}>
          <line x1={a.x0} x2={a.x1} y1={a.Y(v)} y2={a.Y(v)} stroke={INK} strokeOpacity={0.1} />
          <text x={a.x0 - 4} y={a.Y(v) + 3.5} textAnchor="end" style={{ fontSize: 9.5 }}>{yf(v)}</text>
        </g>
      ))}
      {xt.map((v) => (
        <g key={`x${v}`}>
          <line x1={a.X(v)} x2={a.X(v)} y1={a.y0} y2={a.y1} stroke={INK} strokeOpacity={0.07} />
          <text x={a.X(v)} y={xTop ? yAxisPx - 5 : yAxisPx + 12} textAnchor="middle" style={{ fontSize: 9.5 }}>{xf(v)}</text>
        </g>
      ))}
      <line x1={a.x0} x2={a.x0} y1={Math.min(a.y0, a.y1)} y2={Math.max(a.y0, a.y1)} stroke={INK} strokeWidth={1.3} />
      <line x1={a.x0} x2={a.x1} y1={yAxisPx} y2={yAxisPx} stroke={INK} strokeWidth={1.3} />
      <text x={(a.x0 + a.x1) / 2} y={xTop ? yAxisPx - 17 : yAxisPx + 25} textAnchor="middle" style={{ fontSize: 10.5 }}>{xl}</text>
      <text x={a.x0 - 30} y={(a.y0 + a.y1) / 2} transform={`rotate(-90 ${a.x0 - 30} ${(a.y0 + a.y1) / 2})`} textAnchor="middle" style={{ fontSize: 10.5 }}>{yl}</text>
    </g>
  );
}

/** 誤差函數（Abramowitz & Stegun 7.1.26） */
export function erf(x: number) {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

/** 依 (x, y) 折線表做線性內插（x 要遞增） */
export function interp(tab: [number, number][], x: number) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) {
      const [x0, y0] = tab[i - 1];
      const [x1, y1] = tab[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return tab[tab.length - 1][1];
}

/** 在 SVG 上點擊時換算成 viewBox 座標 */
export function svgPoint(e: { clientX: number; clientY: number; currentTarget: Element }, W: number, H: number) {
  const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] as [number, number];
}
