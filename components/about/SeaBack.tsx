"use client";

import { useEffect, useRef } from "react";
import { calmNow, mount } from "@/components/rail-page/stage";

/** 關於我整頁的背景：首頁「關於我」那站的海底 */
export default function SeaBack() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("./sea").then(({ Sea }) => {
      if (dead || !cv.current) return;
      const s = new Sea(cv.current, calmNow());
      const off = mount(s);
      const move = (e: PointerEvent) => {
        s.near = { x: e.clientX, y: e.clientY - cv.current!.getBoundingClientRect().top, t: performance.now() };
      };
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerdown", move, { passive: true });
      clean = () => {
        off();
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerdown", move);
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, []);
  return <canvas ref={cv} className="rp-bg" aria-hidden="true" />;
}
