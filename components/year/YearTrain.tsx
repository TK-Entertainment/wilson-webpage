"use client";

// 年度回顧第一個畫面：一列貨車，一節車廂一個月。拖車廂、點車廂或按左右換月份。
import { useEffect, useRef, useState, type ReactNode } from "react";
import { calmNow, mount } from "@/components/rail-page/stage";
import type { Freight, Load } from "./freight";

const GOODS = [
  { k: "筆記", as: "一袋咖啡豆", u: "篇", c: "#c9a06a" },
  { k: "碎念", as: "一箱茶", u: "篇", c: "#4f8a6b" },
  { k: "打卡", as: "一箱果汁", u: "次", c: "#ef8f3a" },
  { k: "影像", as: "一箱照片", u: "本相簿", c: "#8b78b4" },
] as const;

export default function YearTrain({ months, first, sign, children }: { months: Load[]; first: number; sign: ReactNode; children: ReactNode }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const st = useRef<Freight | null>(null);
  const [i, setI] = useState(first);
  const l = months[i];
  const total = GOODS.reduce((n, g) => n + l[g.k], 0);

  const go = (n: number) => {
    const j = Math.min(months.length - 1, Math.max(0, n));
    setI(j);
    if (st.current) {
      st.current.want = j;
      st.current.poke();
    }
  };

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("./freight").then(({ Freight }) => {
      const c = cv.current;
      if (dead || !c) return;
      const s = new Freight(c, calmNow(), months, first);
      st.current = s;
      const off = mount(s);
      let d: { x: number; at: number; moved: boolean; id: number } | null = null;
      const pos = (e: PointerEvent) => {
        const b = c.getBoundingClientRect();
        return [e.clientX - b.left, e.clientY - b.top] as const;
      };
      const down = (e: PointerEvent) => {
        const [x] = pos(e);
        d = { x, at: s.at, moved: false, id: e.pointerId };
      };
      const move = (e: PointerEvent) => {
        const [x, y] = pos(e);
        if (!d) {
          c.style.cursor = s.hit(x, y) === null ? "" : "grab";
          return;
        }
        if (d.id !== e.pointerId) return;
        if (!d.moved && Math.abs(x - d.x) > 6) {
          d.moved = true;
          s.held = true;
          c.setPointerCapture(e.pointerId);
          c.style.cursor = "grabbing";
        }
        if (!d.moved) return;
        s.at = Math.min(months.length - 0.6, Math.max(-0.4, d.at - (x - d.x) / s.step));
        const n = Math.min(months.length - 1, Math.max(0, Math.round(s.at)));
        s.want = n;
        setI(n);
        s.poke();
      };
      const up = (e: PointerEvent) => {
        if (!d) return;
        const [x, y] = pos(e);
        if (!d.moved && e.type === "pointerup") {
          const h = s.hit(x, y);
          if (h !== null) {
            s.want = h;
            setI(h);
          }
        }
        d = null;
        s.held = false;
        c.style.cursor = "";
        s.poke();
      };
      c.addEventListener("pointerdown", down);
      c.addEventListener("pointermove", move);
      c.addEventListener("pointerup", up);
      c.addEventListener("pointercancel", up);
      clean = off;
    });
    return () => {
      dead = true;
      clean();
    };
  }, [months, first]);

  return (
    <main className="rp yr">
      <canvas ref={cv} className="rp-bg yr-cv" aria-hidden="true" />
      <div className="rp-over">
        <div className="rp-first yr-first">
          {sign}
          <section className="rp-sign yr-month" aria-label="每個月載了什麼" aria-live="polite">
            <div className="yr-pick">
              <button type="button" onClick={() => go(i - 1)} disabled={i === 0} aria-label="上個月">
                ◀
              </button>
              <h2>
                {l.m} 月
              </h2>
              <button type="button" onClick={() => go(i + 1)} disabled={i === months.length - 1} aria-label="下個月">
                ▶
              </button>
            </div>
            <ul>
              {GOODS.map((g) => (
                <li key={g.k} className={l[g.k] ? "" : "is-none"}>
                  <i style={{ background: g.c }} />
                  <span>
                    {g.k}
                    <small>{g.as}</small>
                  </span>
                  <b>
                    {l[g.k]}
                    <small>{g.u}</small>
                  </b>
                </li>
              ))}
            </ul>
            <p>{total ? "拖動車廂，看別的月份" : "這個月是空車"}</p>
          </section>
        </div>
        {children}
      </div>
    </main>
  );
}
