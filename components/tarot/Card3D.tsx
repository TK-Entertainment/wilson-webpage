"use client";

import { useEffect, useRef, type ReactNode } from "react";

// 翻開的牌：底景、主角、金框三層前後分開（圖由 scripts/tarot-mucha 畫）
export function Layers({ id, alt = "" }: { id: string; alt?: string }) {
  return (
    <span className="c3" role="img" aria-label={alt || undefined}>
      {[0, 1, 2].map((i) => (
        <img
          key={i}
          src={`/img/tarot/3d/${id}-${i}.webp`}
          alt=""
          draggable={false}
          // 最底下墊整張牌，傾斜時框邊才不會透空
          style={i ? undefined : { background: `url(/img/tarot/s/${id}.webp) 0 0 / 100% 100%` }}
        />
      ))}
      <Foil id={id} />
    </span>
  );
}

// 燙金的反光：一道光沿著金箔的形狀滑過去
export function Foil({ id }: { id: string }) {
  const m = `url(/img/tarot/foil/${id}.webp)`;
  return <i className="foil" style={{ maskImage: m, WebkitMaskImage: m }} />;
}

// 滑鼠在牌上移動，牌就跟著傾斜；沒有滑鼠的時候自己輕輕擺
export function Tilt({ children, on = true }: { children: ReactNode; on?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || !on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let px = 0;
    let py = 0;
    let x = 0;
    let y = 0;
    let hover = false;
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      hover = true;
      px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const out = () => {
      hover = false;
    };
    const frame = (now: number) => {
      const t = now / 1000;
      x += ((hover ? px : Math.sin(t * 0.8) * 0.55) - x) * 0.08;
      y += ((hover ? py : Math.sin(t * 0.57) * 0.3) - y) * 0.08;
      el.style.transform = `rotateX(${(-y * 11).toFixed(2)}deg) rotateY(${(x * 15).toFixed(2)}deg)`;
      el.style.setProperty("--g", (x * 0.9 + y * 0.5).toFixed(3));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", out);
    host.addEventListener("pointerup", out);
    return () => {
      cancelAnimationFrame(id);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", out);
      host.removeEventListener("pointerup", out);
    };
  }, [on]);
  return (
    <span className="tilt" ref={ref}>
      {children}
    </span>
  );
}
