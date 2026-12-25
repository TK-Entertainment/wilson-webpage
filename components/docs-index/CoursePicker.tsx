"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type PickCourse = {
  id: string;
  name: string;
  photo: string;
  /** 期末、期中…每段一組；沒分段就只有一組 */
  parts: { name?: string; pages: { url: string; name: string }[] }[];
};
export type PickTerm = { name: string; courses: PickCourse[] };

// 學習日常首頁：問「你要準備哪一科？」，滑過換成那一科的野外照，點下去列出筆記
export default function CoursePicker({ terms, note }: { terms: PickTerm[]; note: ReactNode }) {
  const courses = terms.flatMap((t) => t.courses);
  const [open, setOpen] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  // 照片等到第一次要看才下載
  const [seen, setSeen] = useState<string[]>([courses[0].id]);
  const list = useRef<HTMLDivElement>(null);
  const shown = peek ?? open ?? courses[0].id;

  function look(id: string | null) {
    setPeek(id);
    if (id) setSeen((s) => (s.includes(id) ? s : [...s, id]));
  }

  // 網址帶 #geochemistry 就直接打開那一科，上一頁回來也還在
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1);
      if (!courses.some((c) => c.id === id)) return setOpen(null);
      setOpen(id);
      setSeen((s) => (s.includes(id) ? s : [...s, id]));
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(id: string) {
    const next = open === id ? null : id;
    setOpen(next);
    look(next);
    setPeek(null);
    history.replaceState(history.state, "", next ? `#${next}` : location.pathname);
    if (!next) return;
    requestAnimationFrame(() => {
      const top = list.current?.getBoundingClientRect().top ?? 0;
      if (top < innerHeight * 0.55) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: top - innerHeight * 0.32, behavior: calm ? "auto" : "smooth" });
    });
  }

  return (
    <main className="cp">
      <section className={`cp-ask ${open || peek ? "is-on" : ""}`} onPointerLeave={() => look(null)}>
        <div className="cp-photos" aria-hidden="true">
          {courses.map((c) =>
            seen.includes(c.id) ? (
              <img key={c.id} src={c.photo} alt="" className={shown === c.id ? "is-on" : ""} />
            ) : null,
          )}
        </div>
        <div className="cp-in">
          <h1>你要準備哪一科？</h1>
          {terms.map((t) => (
            <div className="cp-term" key={t.name}>
              <p>{t.name}</p>
              <div>
                {t.courses.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={open === c.id ? "is-open" : ""}
                    aria-expanded={open === c.id}
                    aria-controls={`cp-${c.id}`}
                    onPointerEnter={(e) => e.pointerType === "mouse" && look(c.id)}
                    onFocus={() => look(c.id)}
                    onBlur={() => look(null)}
                    onClick={() => choose(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="cp-list" ref={list}>
        {open ? null : <div className="cp-note">{note}</div>}
        {courses.map((c) => (
          <section key={c.id} id={`cp-${c.id}`} hidden={open !== c.id} aria-label={c.name}>
            <h2>{c.name}</h2>
            {c.parts.map((p, i) => (
              <div className="cp-part" key={p.name ?? i}>
                {p.name ? <h3>{p.name}</h3> : null}
                <ul>
                  {p.pages.map((x, n) => (
                    <li key={x.url} style={{ ["--i" as string]: Math.min(n, 16) }}>
                      <Link href={x.url} prefetch={false}>
                        {x.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
