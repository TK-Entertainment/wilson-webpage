"use client";

// 學習日常首頁：一面岩壁，一科一層，越新的在越上面。
// 滑過去右邊換成那科的野外照，點下去地層裂開，底下就是筆記目錄。
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ROCK } from "./rock";

export type PickCourse = {
  id: string;
  name: string;
  /** 期末、期中…每段一組；沒分段就只有一組 */
  parts: { name?: string; pages: { url: string; name: string }[] }[];
};
export type PickTerm = { name: string; courses: PickCourse[] };

const BED = 150; // 畫的高度，比露出來的高，下面被下一層蓋住

export default function CoursePicker({ terms, note }: { terms: PickTerm[]; note: ReactNode }) {
  const ids = terms.flatMap((t) => t.courses.map((c) => c.id));
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  // 照片等到第一次要看才下載
  const [seen, setSeen] = useState<string[]>([]);
  const look = (id: string) => setSeen((s) => (s.includes(id) ? s : [...s, id]));

  // 網址帶 #geochemistry 就直接打開那一科，從筆記按上一頁回來也還在
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (!ids.includes(id)) return setOpen(null);
      setOpen(id);
      look(id);
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    };
    if (location.hash) read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 一層一層畫，畫好之前先用素色頂著
  useEffect(() => {
    let dead = false;
    let t = 0;
    let width = 0;
    const run = async () => {
      const m = await import("./strata");
      const el = root.current;
      if (dead || !el) return;
      width = el.clientWidth;
      const q = Math.min(devicePixelRatio || 1, 2);
      const tr = el.querySelector<HTMLCanvasElement>(".ds-train");
      if (tr) m.paintTrain(tr, q);
      const list = [...el.querySelectorAll<HTMLCanvasElement>(".ds-rock")];
      const w = width;
      const next = () => {
        const c = list.shift();
        if (!c || dead || w !== width) return;
        const pic = m.paintBed(c.dataset.id!, w, BED, q);
        c.width = pic.width;
        c.height = pic.height;
        c.getContext("2d")!.drawImage(pic, 0, 0);
        c.classList.add("is-on");
        window.setTimeout(next, 0);
      };
      next();
    };
    void run();
    const ro = new ResizeObserver(() => {
      if (!width || root.current?.clientWidth === width) return;
      window.clearTimeout(t);
      t = window.setTimeout(run, 160);
    });
    ro.observe(root.current!);
    return () => {
      dead = true;
      window.clearTimeout(t);
      ro.disconnect();
    };
  }, []);

  function choose(id: string) {
    const next = open === id ? null : id;
    setOpen(next);
    if (next) look(next);
    history.replaceState(history.state, "", next ? `#${next}` : location.pathname);
    if (!next) return;
    // 上面那科收起來會讓位置跑掉，等展開完把點的這一科帶到上面
    window.setTimeout(() => {
      const el = document.getElementById(id);
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    }, 340);
  }

  return (
    <main className="ds" ref={root}>
      <header className="ds-top">
        <h1>你要準備哪一科？</h1>
        <canvas className="ds-train" aria-hidden="true" />
      </header>
      {terms.map((t) => (
        <section className="ds-term" key={t.name} aria-label={t.name}>
          <p className="ds-when">{t.name}</p>
          {t.courses.map((c) => {
            const r = ROCK[c.id] ?? { c: "#8b8f86", photo: "" };
            const on = open === c.id;
            const n = c.parts.reduce((s, p) => s + p.pages.length, 0);
            return (
              <div key={c.id} id={c.id} className={`ds-bed ${on ? "is-open" : ""} ${r.light ? "is-light" : ""}`} style={{ "--rock": r.c } as CSSProperties}>
                <h2>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`${c.id}-notes`}
                    onPointerEnter={(e) => e.pointerType === "mouse" && look(c.id)}
                    onFocus={() => look(c.id)}
                    onClick={() => choose(c.id)}
                  >
                    <canvas className="ds-rock" data-id={c.id} aria-hidden="true" />
                    {seen.includes(c.id) && r.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photo} alt="" onLoad={(e) => e.currentTarget.classList.add("is-on")} />
                    ) : null}
                    <span className="ds-name">{c.name}</span>
                    <span className="ds-n">{n} 篇</span>
                  </button>
                </h2>
                <div className="ds-notes" id={`${c.id}-notes`} inert={!on}>
                  <div>
                    {c.parts.map((p, i) => (
                      <div className="ds-part" key={p.name ?? i}>
                        {p.name ? <h3>{p.name}</h3> : null}
                        <ul>
                          {p.pages.map((x) => (
                            <li key={x.url}>
                              <Link href={x.url} prefetch={false}>{x.name}</Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ))}
      <div className="ds-foot">{note}</div>
    </main>
  );
}
