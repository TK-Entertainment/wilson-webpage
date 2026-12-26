"use client";

import Link from "next/link";
import Image from "next/image";
import RailHero from "./rail/hero";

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

export default function Home({
  counts,
  posts,
  albums,
  postCount,
  albumCount,
  activity,
}: {
  counts: number[];
  posts: HomePost[];
  albums: HomeAlbum[];
  postCount: number;
  albumCount: number;
  activity: HomeActivity[];
}) {
  return (
    <>
      <RailHero counts={counts} />

      {activity.length ? (
        <section className="hm-activity" id="latest">
          <div className="hm-head">
            <i aria-hidden="true" />
            <h2>最近動態</h2>
            <span className="font-mono-label">LOG // 全站</span>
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
            <i aria-hidden="true" />
            <h2>最新碎念</h2>
            <Link href="/blog" className="font-mono-label">
              ALL({postCount}) →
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
            <i aria-hidden="true" />
            <h2>最新影像</h2>
            <Link href="/gallery" className="font-mono-label">
              ALL({albumCount}) →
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
