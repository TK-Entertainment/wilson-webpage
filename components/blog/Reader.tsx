"use client";

// 文章內頁：坐在車廂裡讀。左邊的窗固定，讀到哪、車就開到哪；窗下是停靠站（小標題）。
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type Stop = { title: string; href: string };

export default function Reader({ stops, route, children }: { stops: Stop[]; route: [number, number]; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const wall = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(false);
  const [from, to] = route;

  // 讀到哪：畫面上方四成那條線，落在哪兩個小標題之間
  useEffect(() => {
    const el = root.current!;
    const body = el.querySelector<HTMLElement>("[data-reading-body]")!;
    const ol = list.current!;
    let raf = 0;
    const look = () => {
      raf = 0;
      const y = innerHeight * 0.4;
      const b = body.getBoundingClientRect();
      const heads = stops.map((s, i) => (i ? document.getElementById(decodeURIComponent(s.href.slice(1))) : body));
      const tops = heads.map((h) => h?.getBoundingClientRect().top ?? Infinity);
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1] <= y) i++;
      const end = tops[i + 1] ?? tops[i] + 1;
      const f = i < tops.length - 1 ? Math.min(1, Math.max(0, (y - tops[i]) / (end - tops[i]))) : 0;
      const rows = [...ol.children] as HTMLElement[];
      const at = (n: number) => (rows[n] ? rows[n].offsetTop + (matchMedia("(max-width: 960px)").matches ? 22 : 18) : 0);
      ol.style.setProperty("--y", `${at(i) + (at(Math.min(i + 1, rows.length - 1)) - at(i)) * f}px`);
      el.style.setProperty("--p", ((i + f) / Math.max(1, stops.length - 1)).toFixed(4));
      setNow(i);
      el.dataset.p = Math.min(1, Math.max(0, (y - b.top) / Math.max(1, b.height))).toFixed(4);
      el.dispatchEvent(new Event("read"));
    };
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(look);
    };
    look();
    const ro = new ResizeObserver(soon);
    ro.observe(body);
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [stops]);

  // 窗外的風景
  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void Promise.all([import("@/components/home/rail/engine"), import("./cabin")]).then(([{ Rail }, cabin]) => {
      const [el, wl, cv] = [root.current, wall.current, view.current];
      if (dead || !el || !wl || !cv) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = matchMedia("(max-width: 960px)");
      const where = () => from + (to - from) * +(el.dataset.p ?? 0);
      const r = new Rail(cv, 0, calm, true);
      r.intro = 0;
      r.u = r.want = where();
      r.onReady = () => cv.classList.add("is-on");
      r.pilot = where;
      r.onFrame = (u) => el.style.setProperty("--light", cabin.lightAt(u));
      const paint = () => {
        const w = cv.parentElement!;
        const a = w.getBoundingClientRect();
        const b = wl.getBoundingClientRect();
        // 手機的窗會捲走，窗框改用 CSS，牆上不畫
        const box = small.matches ? { x: 0, y: -3000, w: b.width, h: 10 } : { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
        cabin.drawWall(wl, box, wl.clientHeight + 300, Number.parseFloat(getComputedStyle(w).borderRadius), document.documentElement.classList.contains("dark"));
        el.classList.add("is-on");
      };
      paint();
      r.go(where());
      const read = () => calm && r.go(where());
      el.addEventListener("read", read);
      let seen = true;
      const run = () => (seen && !document.hidden ? r.start() : r.stop());
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        run();
      });
      io.observe(cv);
      document.addEventListener("visibilitychange", run);
      const theme = new MutationObserver(paint);
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      let [W, H, t] = [cv.clientWidth, cv.clientHeight, 0];
      const ro = new ResizeObserver(() => {
        // 手機網址列收放只差幾十像素，不重畫
        if (cv.clientWidth === W && Math.abs(cv.clientHeight - H) < (small.matches ? 60 : 4)) return;
        [W, H] = [cv.clientWidth, cv.clientHeight];
        clearTimeout(t);
        t = window.setTimeout(() => {
          r.resize();
          paint();
        }, 120);
      });
      ro.observe(cv);
      clean = () => {
        clearTimeout(t);
        el.removeEventListener("read", read);
        document.removeEventListener("visibilitychange", run);
        io.disconnect();
        ro.disconnect();
        theme.disconnect();
        r.destroy();
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, [from, to]);

  return (
    <main className="ar" ref={root}>
      <canvas className="ar-wall" ref={wall} aria-hidden="true" />
      <i className="ar-light" aria-hidden="true" />
      <div className="ar-side">
        <div className="ar-win" aria-hidden="true">
          <canvas ref={view} />
        </div>
        <nav className={`ar-line ${open ? "is-open" : ""}`} aria-label="文章段落">
          <button type="button" className="ar-now" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>{stops[now].title}</span>
            <ChevronDown aria-hidden="true" />
          </button>
          <ol ref={list}>
            {stops.map((s, i) => (
              <li key={s.href} className={i === now ? "is-here" : i < now ? "is-past" : ""}>
                <a href={s.href} aria-current={i === now ? "location" : undefined} onClick={() => setOpen(false)}>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="ar-text">{children}</div>
    </main>
  );
}
