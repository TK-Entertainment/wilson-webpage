"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaultTitle, Island, Typing } from "@/components/home/hero";
import { openPortal, preloadPortal } from "@/components/tarot/portal";

export type HomePhoto = {
  href: string;
  title: string;
  date: string;
  cover: string;
  island: string;
};

export type HomePost = {
  href: string;
  title: string;
  date: string;
  description?: string;
};

export type HomeAlbum = {
  href: string;
  title: string;
  date: string;
  cover?: string;
};

export type HomeActivity = {
  href: string;
  title: string;
  sub?: string;
  date: string;
  kind: string;
  color: string;
};

const MENU = [
  { href: "/blog", t: "日常碎念", d: "茶", c: "var(--gold)" },
  { href: "/docs", t: "學習日常", d: "咖啡", c: "var(--teal)" },
  { href: "/gallery", t: "生活影像", d: "果汁", c: "var(--orange)" },
  { href: "/map", t: "足跡地圖", d: "甜點", c: "var(--sage)" },
  { href: "/docs/research", t: "研究", d: "飯碗", c: "var(--plum)" },
];

function useReducedMotion() {
  const [reduce, setReduce] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
  }, []);
  return reduce;
}

export default function Home({
  photos,
  posts,
  albums,
  postCount,
  albumCount,
  activity,
}: {
  photos: HomePhoto[];
  posts: HomePost[];
  albums: HomeAlbum[];
  postCount: number;
  albumCount: number;
  activity: HomeActivity[];
}) {
  const reduce = useReducedMotion();
  const router = useRouter();
  const [front, setFront] = useState(0);
  const [clock, setClock] = useState("");
  const photo = photos[front];

  // 台北時間
  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit" }),
      );
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);

  // 彩蛋：先把抽牌頁和牌背圖載好
  useEffect(() => {
    const t = window.setTimeout(() => {
      router.prefetch("/tarot");
      preloadPortal();
    }, 1500);
    return () => window.clearTimeout(t);
  }, [router]);

  // 每 4.5 秒換一張照片
  useEffect(() => {
    if (reduce || photos.length < 2) return;
    const t = window.setInterval(
      () => setFront((f) => (f + 1) % photos.length),
      6000,
    );
    return () => window.clearInterval(t);
  }, [reduce, photos.length, front]);

  return (
    <>
      <section className="hm-hero">
        <div className="hm-copy">
          <FaultTitle reduce={reduce} />
          <Typing reduce={reduce} />
          <ul className="hm-menu">
            {MENU.map((m) => (
              <li key={m.href}>
                <Link href={m.href} style={{ ["--c" as string]: m.c }}>
                  <span className="t">{m.t}</span>
                  <span className="d">{m.d}</span>
                </Link>
              </li>
            ))}
          </ul>
          {/* 彩蛋：羅盤點下去會穿越到抽牌頁 */}
          <Link
            href="/tarot"
            className="hm-compass"
            aria-label="彩蛋：喝完茶，來抽一張牌"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
                return;
              e.preventDefault();
              openPortal(e.clientX, e.clientY, () => router.push("/tarot"));
            }}
          >
            <svg viewBox="0 0 54 54" aria-hidden="true">
              <circle cx="27" cy="27" r="24" className="ring" />
              <circle cx="27" cy="27" r="19" className="ring2" />
              <g className="needle">
                <path d="M27 9 L31 27 L27 45 L23 27 Z" className="s" />
                <path d="M27 9 L31 27 L23 27 Z" className="nn" />
              </g>
              <circle cx="27" cy="27" r="2.5" className="hub" />
            </svg>
            <span>{clock ? `台北 ${clock}` : ""}</span>
          </Link>
        </div>

        {photo ? (
          <div className="hm-field">
            <Island name={photo.island} />
            <div className="hm-shots">
              {photos.map((p, i) => (
                <Link
                  key={p.href}
                  href={p.href}
                  className={`hm-shot ${i === front ? "is-front" : ""}`}
                  tabIndex={i === front ? 0 : -1}
                  aria-hidden={i !== front}
                >
                  <span className="frame">
                    <Image
                      src={p.cover}
                      alt={p.title}
                      fill
                      sizes="(max-width: 860px) 80vw, 34vw"
                      priority={i === 0}
                    />
                  </span>
                  <span className="cap">
                    <b>{p.title}</b>
                    <span>{p.date}</span>
                  </span>
                </Link>
              ))}
              {/* 比例尺：一格一張照片，點了就換 */}
              <div className="hm-scale">
                {photos.map((p, i) => (
                  <button
                    key={p.href}
                    type="button"
                    className={i === front ? "is-on" : ""}
                    aria-label={`看照片：${p.title}`}
                    aria-current={i === front}
                    onClick={() => setFront(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {activity.length ? (
        <section className="hm-activity">
          <div className="hm-head">
            <h2>最近動態</h2>
          </div>
          <ol style={{ ["--rows" as string]: Math.ceil(activity.length / 2) }}>
            {activity.map((a) => (
              <li key={`${a.kind}${a.href}${a.date}`} style={{ ["--c" as string]: a.color }}>
                <span className="d font-mono-label">{a.date}</span>
                <span className="k">{a.kind}</span>
                <div>
                  <Link href={a.href}>{a.title}</Link>
                  {a.sub ? <p>{a.sub}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="hm-latest">
        <div>
          <div className="hm-head">
            <h2>最新碎念</h2>
            <Link href="/blog" className="font-mono-label">
              全部 {postCount} 則 →
            </Link>
          </div>
          <ul className="hm-posts">
            {posts.map((p) => (
              <li key={p.href}>
                <span className="d font-mono-label">{p.date}</span>
                <div>
                  <h3>
                    <Link href={p.href}>{p.title}</Link>
                  </h3>
                  {p.description ? <p>{p.description}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="hm-head">
            <h2>最新影像</h2>
            <Link href="/gallery" className="font-mono-label">
              全部 {albumCount} 則 →
            </Link>
          </div>
          <div className="hm-photos">
            {albums.map((a) => (
              <Link key={a.href} href={a.href} className="hm-photo">
                <span className="img">
                  {a.cover ? (
                    <Image
                      src={a.cover}
                      alt={a.title}
                      fill
                      sizes="(max-width: 860px) 45vw, 22vw"
                    />
                  ) : null}
                </span>
                <span className="meta">
                  <b>{a.title}</b>
                  <span className="font-mono-label">{a.date}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
