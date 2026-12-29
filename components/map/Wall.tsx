import { Burst } from "@/components/gallery/Shots";
import { Scrap } from "@/components/map/Scrap";
import type { Shot, Trip } from "@/utils/trips";

// 一趟的照片攤在海上：生活足跡和相簿頁共用
export const dot = (d: string) => d.replaceAll("-", ".");
export const when = (t: Trip) =>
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

export function Wall({ trip: t }: { trip: Trip }) {
  const all = t.rows.flat();
  return (
    <div data-wall>
      {t.rows.map((row, i) => (
        <div className="at-row" key={i}>
          {row.map((s) => (
            <Scrap key={s.srcs[0]} shot={s} i={all.indexOf(s)} cat={t.cat}>
              <Media shot={s} />
            </Scrap>
          ))}
        </div>
      ))}
    </div>
  );
}
