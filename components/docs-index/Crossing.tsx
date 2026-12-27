"use client";

// 學習日常最上面的平交道：每 10–20 秒一班車，八種輪流。
// 車先畫成一張圖再用 transform 移動，不用每格重畫，不會拖慢下面的筆記。
import { useEffect, useRef } from "react";

const WARN = 2600; // 警示燈先閃多久，車才進來

export default function Crossing() {
  const root = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLCanvasElement>(null);
  const car = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void Promise.all([import("./trains"), import("./ground")]).then(([T, C]) => {
      const [el, gr, tr] = [root.current, ground.current, car.current];
      if (dead || !el || !gr || !tr) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const q = Math.min(devicePixelRatio || 1, 2);
      const css = (n: string) => Number.parseFloat(getComputedStyle(el).getPropertyValue(n));
      let width = 0;
      let timer = 0;
      let run: Animation | null = null;
      let near = true;
      let waiting = false;
      let bag: number[] = [];
      let last = -1;

      const scene = () => {
        width = el.clientWidth;
        C.paintGround(gr, width * css("--x"), css("--rail"), q);
        gr.classList.add("is-on");
      };
      // 八種都出現過才重新洗牌，連續兩班不會一樣
      const pick = () => {
        if (!bag.length) {
          bag = T.KINDS.map((_, i) => i);
          for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
          }
          if (bag.at(-1) === last) bag.reverse();
        }
        last = bag.pop()!;
        return T.KINDS[last];
      };
      const later = (ms: number, f: () => void) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(f, ms);
      };
      const next = () => {
        // 看不到的時候不發車，回來再接著開
        if (!near || document.hidden) {
          waiting = true;
          return;
        }
        waiting = false;
        const t0 = performance.now();
        const every = 10000 + Math.random() * 10000;
        const kind = pick();
        const k = css("--k");
        const len = T.paintTrain(tr, kind, k, q);
        tr.style.width = `${len}px`;
        tr.style.height = `${T.TALL * k}px`;
        const left = Math.random() < 0.5;
        const flip = left ? " scaleX(-1)" : "";
        el.classList.add("is-shut");
        el.dataset.train = kind.name;
        // 螢幕窄車就慢一點，才看得清楚；最長不超過 9 秒，趕得上下一班
        const v = kind.v * Math.min(1, 0.55 + width / 2600);
        const ms = Math.min(9000, ((width + len) / v) * 1000);
        later(WARN, () => {
          tr.style.visibility = "visible";
          const [a, z] = left ? [width, -len] : [-len, width];
          run = tr.animate([{ transform: `translateX(${a}px)${flip}` }, { transform: `translateX(${z}px)${flip}` }], { duration: ms });
          run.onfinish = () => {
            tr.style.visibility = "hidden";
            el.classList.remove("is-shut");
            later(Math.max(1500, every - (performance.now() - t0)), next);
          };
        });
      };
      const park = () => {
        // 不想看動畫的人：車停著就好
        const k = css("--k");
        const len = T.paintTrain(tr, T.KINDS[0], k, q);
        Object.assign(tr.style, { width: `${len}px`, height: `${T.TALL * k}px`, visibility: "visible", transform: `translateX(${width * css("--x") - len - 90}px)` });
      };
      scene();
      if (calm) park();
      else later(900, next);

      const wake = () => {
        if (waiting && near && !document.hidden) later(600, next);
      };
      const io = new IntersectionObserver(([e]) => {
        near = e.isIntersecting;
        wake();
      });
      io.observe(el);
      document.addEventListener("visibilitychange", wake);
      let rt = 0;
      const ro = new ResizeObserver(() => {
        if (el.clientWidth === width) return;
        window.clearTimeout(rt);
        rt = window.setTimeout(() => {
          scene();
          if (calm) park();
        }, 160);
      });
      ro.observe(el);
      clean = () => {
        window.clearTimeout(timer);
        window.clearTimeout(rt);
        if (run) run.onfinish = null;
        run?.cancel();
        io.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", wake);
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, []);

  const post = (
    <>
      <path d="M18 34h6v84h-6z" fill="#f4ead2" />
      <path d="M18 62h6v12h-6zM18 86h6v12h-6z" fill="#23283a" />
      <path d="M12 116h18v6H12z" fill="#4a4654" />
      {[32, -32].map((a) => (
        <g key={a} transform={`rotate(${a} 21 15)`}>
          <rect x="-5" y="11" width="52" height="8" rx="1.5" fill="#f6c433" />
          <path d="M1 11h7v8H1zM34 11h7v8h-7z" fill="#23283a" />
        </g>
      ))}
      <rect x="2" y="36" width="38" height="17" rx="8.5" fill="#23283a" />
      <circle className="dc-l" cx="11.5" cy="44.5" r="6" />
      <circle className="dc-r" cx="30.5" cy="44.5" r="6" />
    </>
  );
  return (
    <div className="dc" ref={root} aria-hidden="true">
      <canvas className="dc-ground" ref={ground} />
      <canvas className="dc-train" ref={car} />
      <div className="dc-gate">
        <svg viewBox="0 0 220 124">
          <g>{post}</g>
          <g transform="translate(178 0)">{post}</g>
          <g className="dc-arm">
            <rect x="16" y="82" width="172" height="7" rx="3.5" fill="#fbf5e6" />
            <path d="M44 82h20v7H44zM84 82h20v7H84zM124 82h20v7h-20zM164 82h16v7h-16z" fill="#d8442f" />
            <rect x="6" y="78" width="24" height="15" rx="3" fill="#23283a" />
          </g>
        </svg>
      </div>
    </div>
  );
}
