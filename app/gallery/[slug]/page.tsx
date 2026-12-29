import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allAlbums, allPlaces } from "contentlayer/generated";
import Comments from "@/components/comments";
import { Zoomable } from "@/components/lightbox";
import Atlas from "@/components/map/Atlas";
import { Wall, when } from "@/components/map/Wall";
import type { Cat, MapData } from "@/components/map/chart";
import mapData from "@/data/map/taiwan-map.json";
import { getCheckinAlbum, getCheckinAlbums, placeName } from "@/utils/checkinAlbums";
import { pageMetadata } from "@/utils/seo";
import { getAlbumTrips } from "@/utils/trips";
import "../../map/map.css";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  const params = [
    ...allAlbums.map((album) => ({ slug: album.slug })),
    // 生活足跡打卡照片自動整理的月份相簿
    ...getCheckinAlbums().map((album) => ({ slug: album.slug })),
  ];

  // Cloudflare (next-on-pages) 要求此路由至少有一個預先產生的頁面，
  // 還沒有任何相簿時放一個會 404 的佔位頁
  return params.length > 0 ? params : [{ slug: "_placeholder" }];
}

// Next 15 起 params 是 Promise
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const checkin = getCheckinAlbum(params.slug);
  if (checkin) {
    return pageMetadata({
      title: `威爾森的生活札記 | ${checkin.title}`,
      description: `${checkin.month.replace("-", " 年 ")} 月在生活足跡打卡的 ${checkin.photos.length} 張照片：${checkin.counties.join("、")}。`,
      path: `/gallery/${checkin.slug}`,
      image: "map",
      type: "article",
      publishedTime: checkin.date,
    });
  }
  const album = allAlbums.find((album) => album.slug == params.slug);

  return pageMetadata({
    title: `威爾森的生活札記 | ${album?.title ?? "生活足跡"}`,
    description: album?.description,
    path: `/gallery/${params.slug}`,
    image: album ? `gallery/${album.slug}` : "map",
    type: "article",
    publishedTime: album?.date,
  });
}

export default async function AlbumPage(props: Props) {
  const { slug } = await props.params;
  const checkin = getCheckinAlbum(slug);
  const album = allAlbums.find((a) => a.slug === slug);
  if (!checkin && !album) notFound();

  const trips = getAlbumTrips(slug);
  const ids = new Set(trips.flatMap((t) => t.places.map((p) => p.id)));
  const pins = allPlaces
    .filter((p) => ids.has(p.id))
    .map((p) => ({ id: p.id, name: placeName(p.name), cat: p.category as Cat, county: p.countyName, lng: p.lng, lat: p.lat }));
  // 相簿裡照片和影片以外自己寫的話
  const words = (album?.body.raw ?? "")
    .replace(/<Video\b[^>]*>/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<[^>]+>/g, "")
    .split(/\n{2,}/)
    .map((x) => x.trim())
    .filter(Boolean);

  return (
    <Atlas pins={pins} map={mapData as unknown as MapData} cats={false}>
      <header className="at-head">
        <Link href="/map" className="al-back">
          ← 生活足跡
        </Link>
        <h1>{checkin ? `${+checkin.month.slice(0, 4)} 年 ${+checkin.month.slice(5)} 月` : album!.title}</h1>
        <p>{checkin ? `${checkin.counties.join("、")}，打卡時拍的 ${checkin.photos.length} 張。` : album!.description}</p>
        {words.map((w) => (
          <p key={w}>{w}</p>
        ))}
      </header>
      <Zoomable>
        {trips.map((t) => (
          <section key={t.key} className={`at-stop c-${t.cat}`}>
            <div className="at-sign" data-place={t.places[0].id}>
              <h2>{checkin ? t.title : t.places[0].name}</h2>
              <p className="at-when">
                <b>{when(t)}</b>
              </p>
              {checkin ? (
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
              ) : null}
            </div>
            <Wall trip={t} />
          </section>
        ))}
      </Zoomable>
      <div className="at-rest al-talk">
        <Comments />
      </div>
    </Atlas>
  );
}
