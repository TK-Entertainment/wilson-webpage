import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Burst } from "@/components/gallery/Shots";
import { Zoomable } from "@/components/lightbox";
import { pageMetadata } from "@/utils/seo";
import { getTrips, type Shot, type Trip } from "@/utils/trips";
import "./gallery.css";

export const metadata: Metadata = pageMetadata({
  title: "威爾森的生活札記 | 來杯果汁の生活影像",
  description: "來杯果汁，收藏生活裡的照片與影片紀錄。",
  path: "/gallery",
  image: "gallery",
});

const dot = (d: string) => d.replaceAll("-", ".");
const when = (t: Trip) =>
  t.from === t.to ? dot(t.from) : `${dot(t.from)} – ${dot(t.to.slice(0, 7) === t.from.slice(0, 7) ? t.to.slice(8) : t.to.slice(5))}`;

function Media({ shot }: { shot: Shot }) {
  if (shot.kind === "video")
    return <video src={shot.srcs[0]} poster={shot.poster} aria-label={shot.alt} controls playsInline preload="metadata" />;
  if (shot.kind === "youtube")
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${shot.srcs[0]}`}
        title={`${shot.alt}（YouTube）`}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  if (shot.srcs.length > 1) return <Burst srcs={shot.srcs} alt={shot.alt} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={shot.srcs[0]} alt={shot.alt} loading="lazy" decoding="async" />;
}

export default function GalleryPage() {
  let solo = 0;
  return (
    <main className="gl">
      <PageHeader kicker="來杯果汁の" title="生活影像" color="var(--orange)" />
      <Zoomable>
        {getTrips().map((t) => {
          const isSolo = t.count === 1 && t.rows[0][0].ar < 1;
          const flip = isSolo && solo++ % 2 === 1;
          return (
            <section key={t.key} className={`gl-trip${isSolo ? " is-solo" : ""}${flip ? " is-flip" : ""}`}>
              <div className="gl-head">
                <h2>{t.href ? <Link href={t.href}>{t.title}</Link> : t.title}</h2>
                <p>{when(t)}</p>
              </div>
              <div data-wall>
                {t.rows.map((row, i) => (
                  <div className="gl-row" key={i}>
                    {row.map((s) => (
                      <figure className="gl-shot" key={s.srcs[0]} style={{ ["--ar" as string]: s.ar.toFixed(4) }}>
                        <span className="gl-media">
                          <Media shot={s} />
                        </span>
                        {s.label ? (
                          <figcaption>
                            {s.placeId ? (
                              <Link href={`/map?place=${encodeURIComponent(s.placeId)}`} title="在足跡地圖上看">
                                {s.label}
                              </Link>
                            ) : (
                              <span>{s.label}</span>
                            )}
                          </figcaption>
                        ) : null}
                      </figure>
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </Zoomable>
    </main>
  );
}
