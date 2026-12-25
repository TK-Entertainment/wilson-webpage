"use client";

import { useEffect, useRef, useState } from "react";

// 連拍：滑到畫面裡就一張接一張播，像翻頁書；點下去停在那一張放大
export function Burst({ srcs, alt }: { srcs: string[]; alt: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearInterval(t);
        if (e.isIntersecting) t = window.setInterval(() => setN((x) => (x + 1) % srcs.length), 480);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [srcs.length]);
  return (
    <span className="gl-burst" ref={ref}>
      {srcs.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt={`${alt}，連拍第 ${i + 1} 張`} loading="lazy" decoding="async" className={i === n ? "is-on" : ""} />
      ))}
    </span>
  );
}
