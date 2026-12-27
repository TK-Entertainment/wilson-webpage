"use client";

// 研究頁第一個畫面：拖動溫度，讓算出來的波跟地震儀收到的波對齊，就猜到地底多熱
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAX, MIN, arrive, solve, vs } from "./model";
import type { Slab } from "./slab";

const ROCKS = [
  { g0: 81, name: "Fo100" },
  { g0: 78, name: "San Carlos 橄欖石" },
];
const W = 560;
const SPAN = 9; // 圖上看得到幾秒
const MID = arrive(vs(1250, 81));
const xOf = (s: number) => ((s - MID) / SPAN + 0.5) * W;
// 一小段地震記錄：先安靜，S 波到了大晃，再慢慢停
const trace = (at: number, y: number) => {
  let d = "";
  for (let x = 0; x <= W; x += 2) {
    const t = (x / W - 0.5) * SPAN + MID - at;
    const s = t < 0 ? 0 : Math.sin(t * 7.2) * Math.min(1, t * 4) * Math.exp(-t * 0.95) * 30;
    d += `${x ? "L" : "M"}${x} ${(y - s - Math.sin(x * 0.31) * 0.7).toFixed(1)}`;
  }
  return d;
};
const deg = (n: number) => `${Math.round(n / 10) * 10}`.replace(/\B(?=(\d{3})+$)/, ",");

export default function Lab({ children }: { children: ReactNode }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const slab = useRef<Slab | null>(null);
  const [truth, setTruth] = useState(1310);
  const [t, setT] = useState(1000);
  const [rock, setRock] = useState(0);
  // 每一組岩石參數對上時的溫度
  const [found, setFound] = useState<(number | null)[]>([null, null]);

  const seen = vs(truth, 81);
  const mine = vs(t, ROCKS[rock].g0);
  const answer = solve(seen, ROCKS[rock].g0);
  const hit = Math.abs(t - answer) <= 12;

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("./slab").then(({ Slab }) => {
      const c = cv.current;
      if (dead || !c) return;
      const s = new Slab(c, matchMedia("(prefers-reduced-motion: reduce)").matches);
      slab.current = s;
      s.heat = (tRef.current - MIN) / (MAX - MIN);
      c.classList.add("is-on");
      const look = () => {
        s.dim = Math.min(0.45, Math.max(0, scrollY / innerHeight) * 0.6);
        s.poke();
      };
      const vis = () => (document.hidden ? s.stop() : s.start());
      const ro = new ResizeObserver(() => s.size());
      ro.observe(c);
      look();
      s.start();
      window.addEventListener("scroll", look, { passive: true });
      document.addEventListener("visibilitychange", vis);
      clean = () => {
        s.stop();
        ro.disconnect();
        window.removeEventListener("scroll", look);
        document.removeEventListener("visibilitychange", vis);
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, []);

  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
    const s = slab.current;
    if (!s) return;
    s.heat = (t - MIN) / (MAX - MIN);
    // 真正的差別只有幾 %，畫面上放大一點才看得出來
    s.speed = 1 + (mine / vs(1250, 81) - 1) * 7;
    s.poke();
  }, [t, mine]);

  const move = (v: number) => {
    setT(v);
    if (Math.abs(v - answer) <= 12) setFound((f) => f.map((x, i) => (i === rock ? answer : x)));
  };
  const pick = (i: number) => {
    setRock(i);
    // 換了岩石，原本對齊的波就跑掉了，要重新對
    setFound((f) => f.map((x, k) => (k === i ? null : x)));
  };
  const again = () => {
    setTruth((x) => 1210 + ((x * 7 + 130) % 24) * 10);
    setRock(0);
    setFound([null, null]);
  };

  const [a, b] = found;
  const other = found[1 - rock];
  let say: ReactNode = t < answer ? "你的波到得太早，岩石還要再熱一點。" : "你的波到得太晚，岩石太熱了。";
  if (hit && other === null) say = <>對上了，地底大約 <b>{deg(answer)} °C</b>。</>;
  if (hit && a !== null && b !== null) say = <>同一道波，一種岩石說 <b>{deg(a)} °C</b>，另一種說 <b>{deg(b)} °C</b>。</>;

  return (
    <main className="rs">
      <canvas ref={cv} className="rs-rock" aria-hidden="true" />
      <div className="rs-over">
        <section className="rs-first">
          <header className="rs-sign">
            <p>端起飯碗の</p>
            <h1>研究</h1>
            <p className="rs-q"><span>地震波的速度，</span><span>能不能告訴我們地底下有多熱？</span></p>
          </header>
          <section className="rs-lab" aria-label="猜地底溫度">
            <h2>拖動溫度，讓兩道波對齊</h2>
            <svg viewBox={`0 0 ${W} 178`} className={hit ? "is-hit" : ""} role="img" aria-label="上面是地震儀收到的波，下面是算出來的波">
              <path className="rs-line" d={`M${xOf(arrive(seen))} 24V166`} />
              <path className="rs-seen" d={trace(arrive(seen), 58)} />
              <path className="rs-mine" d={trace(arrive(mine), 136)} />
              <path className="rs-tick" d={`M${xOf(arrive(mine))} 104v62`} />
              <text x="0" y="16">地震儀收到的</text>
              <text x={W} y="16" textAnchor="end" className="t">時間 →</text>
              <text x="0" y="96" className="m">你的岩石算出來的</text>
            </svg>
            <div className="rs-drag">
              <output>{deg(t)}<small> °C</small></output>
              <input type="range" min={MIN} max={MAX} step={5} value={t} onChange={(e) => move(+e.target.value)} aria-label="地底溫度" aria-valuetext={`攝氏 ${t} 度`} />
              <span>剪力波每秒走 {mine.toFixed(2)} 公里</span>
            </div>
            <p className="rs-say" aria-live="polite">{say}</p>
            <div className="rs-act">
              {hit && other === null ? (
                <button type="button" onClick={() => pick(1 - rock)}>換一種岩石再對一次</button>
              ) : hit && a !== null && b !== null ? (
                <button type="button" onClick={again}>換一筆地震波</button>
              ) : null}
              <span>
                {ROCKS[rock].name}，G₀ = {ROCKS[rock].g0} GPa
              </span>
            </div>
            <p className="rs-foot">
              地震波是示意的，波速是用 VBRc 的彈性模型算的：純橄欖石、3 GPa（約 100 公里深）。
              {a !== null && b !== null ? "差這麼多，只因為兩種岩石的 G₀ 差了 3 GPa。所以要先徹底懂正向計算，才能從觀測反推溫度。" : ""}
            </p>
          </section>
        </section>
        {children}
      </div>
    </main>
  );
}
