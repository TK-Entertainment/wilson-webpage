"use client";

// 銀河鐵道的車票：照日本硬券（エドモンソン券）的版式，橫式、綠色厚紙、地紋、紫色的日期印。
// 地紋（guilloche）本來就是印刷廠用數學曲線畫的防偽花紋，所以這裡用曲線算出來；有 A3 素材就換成真的紙。
import { useId, useMemo } from "react";
import { ASSETS } from "./rail-assets";

const W = 1150,
  H = 610;

function guilloche() {
  const band: string[] = [];
  for (let i = 0; i < 34; i++) {
    let d = "";
    for (let x = 0; x <= W; x += 6) {
      const y = H / 2 + 150 * Math.sin(x * 0.0115 + i * 0.185) * Math.cos(x * 0.0041 + i * 0.047);
      d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
    }
    band.push(d);
  }
  // 右邊一朵玫瑰紋：內擺線
  const R = 150,
    r = 37,
    dd = 96;
  let ro = "";
  for (let k = 0; k <= 1480; k++) {
    const t = (k / 1480) * Math.PI * 2 * 37;
    const x = 925 + (R - r) * Math.cos(t) + dd * Math.cos(((R - r) / r) * t);
    const y = H / 2 + (R - r) * Math.sin(t) - dd * Math.sin(((R - r) / r) * t);
    ro += `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return { band, ro };
}

export function RailTicket({ punched, serial, date }: { punched: boolean; serial: number; date: string }) {
  const g = useMemo(guilloche, []);
  const id = useId().replace(/:/g, "");
  return (
    <svg className="rl-ticket-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="銀河鐵道乘車券：銀河車站到任何地方">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#327f60" />
          <stop offset="0.55" stopColor="#235f49" />
          <stop offset="1" stopColor="#1a4a39" />
        </linearGradient>
        <filter id={`${id}n`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 0.9  0 0 0 0 1  0 0 0 0 0.95  0 0 0 0.55 -0.12" />
        </filter>
        <mask id={`${id}m`}>
          <rect width={W} height={H} rx="22" fill="#fff" />
          {/* 剪票：上緣剪掉一個口 */}
          <path className={`rl-punch${punched ? " on" : ""}`} d="M846 -2 H906 V22 Q876 52 846 22 Z" fill="#000" />
        </mask>
      </defs>
      <g mask={`url(#${id}m)`}>
        {ASSETS.ticket ? (
          <image href={ASSETS.ticket} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <rect width={W} height={H} fill={`url(#${id}g)`} />
            <g fill="none" stroke="rgba(214,255,232,0.11)" strokeWidth="1.1">
              {g.band.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <path d={g.ro} fill="none" stroke="rgba(222,255,236,0.13)" strokeWidth="0.9" />
            <rect width={W} height={H} filter={`url(#${id}n)`} opacity="0.5" />
          </>
        )}
        <rect x="24" y="24" width={W - 48} height={H - 48} rx="10" fill="none" stroke="rgba(236,248,240,0.38)" strokeWidth="1.5" />
        <rect x="32" y="32" width={W - 64} height={H - 64} rx="7" fill="none" stroke="rgba(236,248,240,0.18)" strokeWidth="1" />

        <text x="62" y="100" className="tk-sans tk-strong" fontSize="46">
          銀河鐵道
        </text>
        <text x="64" y="134" className="tk-mono" fontSize="16" letterSpacing="4">
          GALACTIC RAILROAD · 乘車券
        </text>
        <text x={W - 62} y="100" className="tk-mono" fontSize="24" textAnchor="end">
          No. {String(serial).padStart(5, "0")}
        </text>

        <text x="62" y="312" className="tk-sans tk-strong" fontSize="96">
          銀河車站
        </text>
        <text x="575" y="296" className="tk-sans" fontSize="56" textAnchor="middle" opacity="0.8">
          →
        </text>
        <text x={W - 62} y="312" className="tk-sans tk-strong" fontSize="96" textAnchor="end">
          任何地方
        </text>
        <text x="66" y="356" className="tk-mono" fontSize="17" letterSpacing="5">
          GINGA STATION
        </text>
        <text x={W - 62} y="356" className="tk-mono" fontSize="17" letterSpacing="5" textAnchor="end">
          ANYWHERE
        </text>

        <text x="62" y="462" className="tk-sans" fontSize="27">
          大人　¥0　通用期間：不限
        </text>
        <text x="62" y="508" className="tk-serif" fontSize="23" opacity="0.82">
          「這可是能隨意走到任何地方的通行證。」
        </text>
        <text x="64" y="544" className="tk-mono" fontSize="14" letterSpacing="2" opacity="0.62">
          — MIYAZAWA KENJI, NIGHT ON THE GALACTIC RAILROAD
        </text>

        {/* 紫色的日期印 */}
        <g transform={`translate(${W - 74} 512) rotate(-5)`} className="tk-ink">
          <text x="0" y="0" className="tk-mono" fontSize="31" textAnchor="end" letterSpacing="2">
            {date}
          </text>
          <text x="0" y="34" className="tk-sans" fontSize="18" textAnchor="end" letterSpacing="3">
            銀河車站發行
          </text>
        </g>
      </g>
    </svg>
  );
}
