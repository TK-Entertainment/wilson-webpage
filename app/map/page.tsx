import type { Metadata } from "next";
import Link from "next/link";
import { allAlbums, allBlogs, allPlaces } from "contentlayer/generated";
import { Burst } from "@/components/gallery/Shots";
import { Zoomable } from "@/components/lightbox";
import Atlas from "@/components/map/Atlas";
import { Scrap } from "@/components/map/Scrap";
import type { Cat, MapData } from "@/components/map/chart";
import mapData from "@/data/map/taiwan-map.json";
import { placeName } from "@/utils/checkinAlbums";
import { pageMetadata } from "@/utils/seo";
import { getTrips, type Shot, type Trip } from "@/utils/trips";
import "./map.css";

export const metadata: Metadata = pageMetadata({
  title: "威爾森的生活札記 | 來杯果汁の生活足跡",
  description: "來杯果汁，看看去過的地方，和在那裡拍的照片。",
  path: "/map",
  image: "map",
});

const dot = (d: string) => d.replaceAll("-", ".");
const when = (t: Trip) =>
  t.from === t.to ? dot(t.from) : `${dot(t.from)} – ${dot(t.to.slice(0, 7) === t.from.slice(0, 7) ? t.to.slice(8) : t.to.slice(5))}`;

// 打卡點的連結：相簿 → 文章 → 其他網址，有哪個用哪個
function linkOf(p: (typeof allPlaces)[number]) {
  if (p.album && allAlbums.some((a) => a.slug === p.album)) return { label: "看相簿", href: `/gallery/${p.album}` };
  if (p.post && allBlogs.some((b) => b.slug === p.post)) return { label: "看文章", href: `/blog/${p.post}` };
  if (p.url) return { label: "看連結", href: p.url };
}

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

const CATS: [Cat, string][] = [["trip", "旅行"], ["life", "生活"], ["wild", "野外"], ["work", "出差"]];

export default function MapPage() {
  const trips = getTrips();
  const shown = new Set(trips.flatMap((t) => t.places.map((p) => p.id)));
  const rest = allPlaces.filter((p) => !shown.has(p.id)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const pins = allPlaces.map((p) => ({ id: p.id, name: placeName(p.name), cat: p.category as Cat, county: p.countyName, lng: p.lng, lat: p.lat }));
  const counties = new Set(pins.map((p) => p.county)).size;

  return (
    <Atlas pins={pins} map={mapData as unknown as MapData}>
      <header className="at-head">
        <h1>生活足跡</h1>
        <p>
          去過 {counties} 個縣市、{pins.length} 個地方。往下捲，火車會開到拍照的地方。<span className="at-mouse">照片可以拿起來挪。</span>
        </p>
      </header>
      <Zoomable>
        {trips.map((t) => {
          const all = t.rows.flat();
          return (
          <section key={t.key} className={`at-stop c-${t.cat}`} data-cat={t.cat}>
            <div className="at-sign" data-place={t.places[0].id}>
              <h2>{t.title}</h2>
              <p className="at-when">
                <b>{when(t)}</b>
                {t.href ? <Link href={t.href}>看相簿</Link> : null}
              </p>
              <p className="at-where">
                {t.places.map((p) =>
                  p.id && t.places.length > 1 ? (
                    <button type="button" key={p.name} data-go={p.id}>
                      {p.name}
                    </button>
                  ) : (
                    <span key={p.name}>{p.name}</span>
                  ),
                )}
              </p>
            </div>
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
          </section>
          );
        })}
      </Zoomable>
      <section className="at-rest">
        <h2>也去過，還沒放照片</h2>
        {CATS.map(([id, zh]) => {
          const list = rest.filter((p) => p.category === id);
          return list.length ? (
            <div key={id} className={`c-${id}`} data-cat={id}>
              <h3>{zh}</h3>
              <ul>
                {list.map((p) => {
                  const l = linkOf(p);
                  return (
                    <li key={p.id} data-place={p.id} className="at-stop">
                      <b>{placeName(p.name)}</b>
                      <small>
                        {p.countyName}
                        {p.date ? `　${dot(p.date)}` : ""}
                      </small>
                      {l ? <Link href={l.href}>{l.label}</Link> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null;
        })}
      </section>
    </Atlas>
  );
}
