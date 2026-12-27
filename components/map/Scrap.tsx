import type { ReactNode } from "react";
import type { Cat } from "@/components/map/chart";
import type { Shot } from "@/utils/trips";

// 一張照片變成一樣從旅行帶回來的東西：明信片、拍立得、貼膠帶的照片、沖洗照片、底片
type Kind = "card" | "instax" | "tape" | "print" | "film";

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const MIX: Kind[] = ["instax", "tape", "print"];
// 每到一個新地點的第一張是明信片，連拍是底片，其他輪著來
export const kindOf = (s: Shot, i: number): Kind => (s.first ? "card" : s.srcs.length > 1 ? "film" : MIX[i % 3]);

export function Scrap({ shot, i, cat, children }: { shot: Shot; i: number; cat: Cat; children: ReactNode }) {
  const h = hash(shot.srcs[0]);
  const n = (k: number, a: number, b: number) => (a + (((h >>> k) & 255) / 255) * (b - a)).toFixed(2);
  const side = i % 2 ? 1 : -1;
  const kind = kindOf(shot, i);
  const style = {
    "--ar": shot.ar.toFixed(4),
    "--k": n(0, 0.86, 1.2),
    "--r": `${(side * +n(8, 0.7, 2.7)).toFixed(2)}deg`,
    "--dx": n(16, -1, 1),
    "--dy": (side * +n(20, 0.25, 1)).toFixed(2),
    "--ml": `${n(4, 0, 12)}%`,
  } as React.CSSProperties;
  return (
    <figure data-place={shot.placeId} data-scrap className={`sc sc-${kind}`} style={style}>
      <span className="at-media">{children}</span>
      {kind === "card" ? <Postage name={shot.place} date={shot.date} cat={cat} /> : null}
      {kind === "tape" ? <i className="sc-strip" aria-hidden="true" /> : null}
      {kind === "print" && shot.kind === "photo" ? (
        <time className="sc-date" aria-hidden="true">
          {`'${shot.date.slice(2).replaceAll("-", " ")}`}
        </time>
      ) : null}
    </figure>
  );
}

/* ── 郵票 ── */
// 四邊打孔：一格 8，孔半徑 2.6
const [PW, PH] = [96, 120];
const EDGE = (() => {
  const run = (len: number, f: (a: number, b: number) => string, back = false) => {
    let d = "";
    for (let k = 0; k < len / 8; k++) {
      const c = back ? len - (k * 8 + 4) : k * 8 + 4;
      const s = back ? -2.6 : 2.6;
      d += f(c - s, c + s);
    }
    return d;
  };
  const arc = (x: number, y: number) => `A2.6 2.6 0 0 0 ${x} ${y}`;
  return (
    "M0 0" +
    run(PW, (a, b) => `L${a} 0${arc(b, 0)}`) + `L${PW} 0` +
    run(PH, (a, b) => `L${PW} ${a}${arc(PW, b)}`) + `L${PW} ${PH}` +
    run(PW, (a, b) => `L${a} ${PH}${arc(b, PH)}`, true) + `L0 ${PH}` +
    run(PH, (a, b) => `L0 ${a}${arc(0, b)}`, true) + "Z"
  );
})();

// 四種郵票：野外是地層、旅行是海、生活是一杯茶、出差是夜車
const ART: Record<Cat, ReactNode> = {
  wild: (
    <>
      <path fill="#f0c892" d="M8 8h80v70H8z" />
      <circle cx="66" cy="27" r="9" fill="#fff3d6" />
      <path fill="#7fa79a" d="M8 58 30 28l12 15 10-9 36 34v10H8z" />
      <path fill="#2f8a78" d="M8 62c18-10 30 6 46-2s22-6 34-2v20H8z" />
      <path fill="#c9703a" d="M8 68c18-8 32 5 48-1s22-5 32-2v5c-12-2-20-3-32 2S26 66 8 74z" />
      <path fill="#1f5a56" d="M8 74c18-7 32 4 48-2s22-4 32-2v8H8z" />
    </>
  ),
  trip: (
    <>
      <path fill="#f2c08a" d="M8 8h80v70H8z" />
      <circle cx="40" cy="44" r="14" fill="#fff0cf" />
      <path fill="#3f97a0" d="M8 46h80v32H8z" />
      <path fill="#23586e" d="M54 46c4-16 10-20 14-12s10 4 20 12z" />
      <path stroke="#fff0cf" strokeWidth="2.4" strokeLinecap="round" fill="none" d="M30 53h20M34 60h14M26 67h12M56 63h18M50 71h26" />
    </>
  ),
  life: (
    <>
      <path fill="#d9614c" d="M8 8h80v70H8z" />
      <path fill="#b8463a" d="M8 60h80v18H8z" />
      <path fill="#fbf3df" d="M28 36h34v14c0 10-6 16-17 16s-17-6-17-16z" />
      <path fill="none" stroke="#fbf3df" strokeWidth="4" d="M62 41c11-2 11 15-2 14" />
      <path fill="#e8a24a" d="M31 39h28v4H31z" />
      <path fill="none" stroke="#fbf3df" strokeWidth="2.6" strokeLinecap="round" d="M39 30c-4-5 4-7 0-13M50 30c-4-5 4-7 0-13" />
    </>
  ),
  work: (
    <>
      <path fill="#26356a" d="M8 8h80v70H8z" />
      <circle cx="70" cy="22" r="7" fill="#fff0cf" />
      <path fill="#3a4c8c" d="M8 52 34 30l18 16 14-10 22 18v24H8z" />
      <path fill="#fbf3df" d="M8 54h52c10 0 17 5 20 12H8z" />
      <path fill="#e8923f" d="M8 63h71l1 3H8z" />
      <path fill="#17224f" d="M12 56h8v5h-8zM24 56h8v5h-8zM36 56h8v5h-8zM56 56c8 0 12 2 15 5H56zM8 70h80v3H8z" />
    </>
  ),
};

// 地名排成一到兩行
function split(name: string) {
  const parts = name.split(/[・\s]/).filter(Boolean);
  if (parts.length > 1) return [parts[0], parts.slice(1).join("")];
  if (name.length <= 6 || /^[\x20-\x7e]+$/.test(name)) return [name];
  const at = Math.ceil(name.length / 2);
  return [name.slice(0, at), name.slice(at)];
}
const wide = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) < 256 ? 0.58 : 1), 0);

function Postage({ name, date, cat }: { name: string; date: string; cat: Cat }) {
  const lines = split(name);
  const size = Math.min(lines.length > 1 ? 13 : 19, ...lines.map((l) => 80 / wide(l)));
  const [y, m, d] = date.split("-");
  return (
    <svg className="sc-post" viewBox="-46 -10 150 134" role="img" aria-label={`${name}，${y}.${m}.${d}`}>
      <path d={EDGE} transform="translate(2.5 3.5)" fill="rgb(20 30 60 / .3)" />
      <path d={EDGE} fill="#fdf8ea" />
      {ART[cat]}
      <text textAnchor="middle" fontWeight="900" fontSize={size} fill="#1b2650">
        {lines.map((l, i) => (
          <tspan key={l} x={PW / 2} y={lines.length > 1 ? 93 + i * (size + 2) : 95 + size * 0.36}>
            {l}
          </tspan>
        ))}
      </text>
      {/* 郵戳 */}
      <g className="sc-mark" transform="rotate(-14 4 26)" fill="none" stroke="#1b2650" strokeWidth="2">
        <circle cx="4" cy="26" r="27" />
        <circle cx="4" cy="26" r="22" strokeWidth="1" />
        <path d="M-17 18.5h42M-17 33.5h42" strokeWidth="1.2" />
        <g fill="#1b2650" stroke="none" textAnchor="middle" fontWeight="900">
          <text x="4" y="30" fontSize="11.5">{`${m}.${d}`}</text>
          <text x="4" y="15" fontSize="8">{y}</text>
          <text x="4" y="42.5" fontSize="7">威爾森</text>
        </g>
        <path d="M32 14q7-5 14 0t14 0 14 0M33 22q7-5 14 0t14 0 14 0M33 30q7-5 14 0t14 0 14 0M32 38q7-5 14 0t14 0 14 0" strokeWidth="1.8" />
      </g>
    </svg>
  );
}
