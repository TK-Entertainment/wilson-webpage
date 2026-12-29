"use client";

// 標籤頁：/blog/tags?tag=標籤。月台上的發車看板，選一個標籤，牌子翻過去、火車開到那一站。
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { stopOf } from "@/components/blog/routes";
import type { Rail } from "@/components/home/rail/engine";
import { allBlogs } from "@/utils/blogs";
import { formatDate } from "@/utils/date";
import { tagHref } from "@/utils/tags";

const ALL = 0.9;

export default function TagPage() {
  const tag = useSearchParams().get("tag") ?? "";
  const cv = useRef<HTMLCanvasElement>(null);
  const rail = useRef<Rail | null>(null);
  const leg = useRef({ from: ALL, to: ALL, t0: 0, ms: 1 });
  const to = tag ? stopOf(tag) : ALL;
  const goal = useRef(to);

  const posts = useMemo(() => [...allBlogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), []);
  const tags = useMemo(() => {
    const n = new Map<string, number>();
    posts.forEach((p) => p.tags?.forEach((t) => n.set(t, (n.get(t) ?? 0) + 1)));
    return [...n].sort((a, b) => b[1] - a[1]);
  }, [posts]);
  const shown = tag ? posts.filter((p) => p.tags?.includes(tag)) : posts;

  const drive = (u: number) => {
    const r = rail.current;
    if (!r) return;
    if (r.still) return r.go(u);
    leg.current = { from: r.u, to: u, t0: performance.now(), ms: Math.min(5200, 1800 + Math.abs(u - r.u) * 1100) };
  };
  useEffect(() => {
    goal.current = to;
    drive(to);
  }, [to]);

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("@/components/home/rail/engine").then(({ Rail }) => {
      const c = cv.current;
      if (dead || !c) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const r = new Rail(c, 0, calm);
      rail.current = r;
      r.intro = 0;
      // 從前一段路開進站
      r.u = r.want = calm ? goal.current : Math.max(0, goal.current - 0.35);
      r.onReady = () => c.classList.add("is-on");
      r.pilot = (t) => {
        const { from, to, t0, ms } = leg.current;
        const p = Math.min(1, (t - t0) / ms);
        return from + (to - from) * (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
      };
      drive(goal.current);
      const run = () => (document.hidden ? r.stop() : r.start());
      run();
      document.addEventListener("visibilitychange", run);
      let [W, H, t] = [c.clientWidth, c.clientHeight, 0];
      const ro = new ResizeObserver(() => {
        // 手機網址列收放只差幾十像素，不重畫
        if (c.clientWidth === W && Math.abs(c.clientHeight - H) < 90) return;
        [W, H] = [c.clientWidth, c.clientHeight];
        clearTimeout(t);
        t = window.setTimeout(() => r.resize(), 120);
      });
      ro.observe(c);
      clean = () => {
        clearTimeout(t);
        ro.disconnect();
        document.removeEventListener("visibilitychange", run);
        r.destroy();
        rail.current = null;
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, []);

  return (
    <main className="rp tg">
      {/* 靜態頁的標題沒辦法帶標籤名稱，用 React 19 的 <title> 在瀏覽器裡補上 */}
      {tag ? <title>{`威爾森的生活札記 | 標籤 > ${tag}`}</title> : null}
      <canvas className="rp-bg" ref={cv} aria-hidden="true" />
      <div className="rp-over">
        <section className="tg-board" aria-live="polite">
          <header>
            <h1 key={tag}>{tag || "全部文章"}</h1>
            <Link href="/blog">← 日常碎念</Link>
          </header>
          <ul key={`l-${tag}`}>
            {shown.map((p, i) => (
              <li key={p.slug} style={{ animationDelay: `${120 + i * 110}ms` }}>
                <Link href={p.outside ? `${p.outsideLink}` : `/blog/${p.slug}`}>
                  <time>{formatDate(p.date)}</time>
                  <b>{p.title}</b>
                </Link>
              </li>
            ))}
            {shown.length ? null : <li className="tg-none">這個標籤還沒有文章</li>}
          </ul>
          <nav aria-label="標籤">
            <Link href="/blog/tags" scroll={false} aria-current={tag ? undefined : "page"}>
              全部
            </Link>
            {tags.map(([t, n]) => (
              <Link key={t} href={tagHref(t)} scroll={false} aria-current={t === tag ? "page" : undefined}>
                {t}
                {n > 1 ? <small>{n}</small> : null}
              </Link>
            ))}
          </nav>
        </section>
      </div>
    </main>
  );
}
