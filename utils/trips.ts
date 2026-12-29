import { allAlbums, allPlaces } from "contentlayer/generated";
import photoData from "@/components/gallery/photoData.json";
import { placeName, sameTrip, tripTitle } from "@/utils/checkinAlbums";

// 生活足跡：把打卡照片和手動相簿整理成一趟一趟（日期連著、寫的話一樣就算同一趟）

export type Shot = {
  kind: "photo" | "video" | "youtube";
  /** 連拍會有好幾張，輪流播 */
  srcs: string[];
  poster?: string;
  alt: string;
  /** 寬 ÷ 高 */
  ar: number;
  place: string;
  /** 這個地點的第一張（做成明信片） */
  first?: boolean;
  date: string;
  placeId?: string;
};
export type Cat = "trip" | "life" | "work" | "wild";
export type Trip = { cat: Cat; places: { id?: string; name: string }[]; key: string; title: string; from: string; to: string; href?: string; rows: Shot[][]; count: number };

const DATA = photoData as Record<string, { w: number; h: number; burst?: boolean }>;
const ratio = (src: string) => (DATA[src] ? DATA[src].w / DATA[src].h : 4 / 3);
const DAY = 86400000;

type Raw = { cat: Cat; placeId?: string; date: string; order: string; text: string; place: string; href?: string; shots: Shot[] };

function photos(srcs: string[], alt: string, place: string, date: string, placeId?: string) {
  const out: Shot[] = [];
  for (const src of srcs) {
    const last = out[out.length - 1];
    if (DATA[src]?.burst && last) last.srcs.push(src);
    else out.push({ kind: "photo", srcs: [src], alt, ar: ratio(src), place, date, placeId });
  }
  return out;
}

function fromPlaces(min = 10): Raw[] {
  return allPlaces
    .filter((p) => p.date && p.date.length >= min)
    .map((p) => {
      const place = placeName(p.name);
      const date = p.date!.slice(0, 10);
      const base = { alt: `${place}（${p.countyName}）`, place, date, placeId: p.id };
      return {
        cat: p.category,
        placeId: p.id,
        date,
        order: p.id,
        text: (p.text ?? "").trim(),
        place,
        shots: [
          ...photos((p.photos as string[] | undefined) ?? [], base.alt, place, date, p.id),
          ...((p.videos as string[] | undefined) ?? []).map((v) => ({ ...base, kind: "video" as const, srcs: [v], ar: 1 })),
          ...(p.youtubeId ? [{ ...base, kind: "youtube" as const, srcs: [p.youtubeId], ar: 16 / 9 }] : []),
        ],
      };
    })
    .filter((r) => r.shots.length);
}

function fromAlbums(): Raw[] {
  return allAlbums.map((a) => {
    const raw = a.body.raw;
    const place = a.location ?? a.title;
    // 相簿對到地圖上的哪個點
    const placeId = allPlaces.find((p) => p.album === a.slug)?.id;
    const date = a.date.slice(0, 10);
    const shots: Shot[] = [
      ...[...raw.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((m) => ({
        kind: "photo" as const, srcs: [m[2]], alt: m[1] || a.title, ar: ratio(m[2]), place, date, placeId,
      })),
      ...[...raw.matchAll(/<Video\b[^>]*>/g)].flatMap(([tag]) => {
        const at = (k: string) => tag.match(new RegExp(`${k}="([^"]+)"`))?.[1];
        const src = at("src");
        const poster = at("poster");
        return src
          ? [{ kind: "video" as const, srcs: [src], poster, alt: at("caption") ?? a.title, ar: poster ? ratio(poster) : 16 / 9, place, date, placeId }]
          : [];
      }),
    ];
    return { cat: "trip" as const, placeId, date, order: a.slug, text: a.title, place, href: `/gallery/${a.slug}`, shots };
  }).filter((r) => r.shots.length);
}

// 排成一列一列：每列的寬高比加起來不一樣，照片自然有大有小
const RHYTHM = [1.3, 2.6, 2, 2.6];
function rows(shots: Shot[]) {
  const out: Shot[][] = [];
  let row: Shot[] = [];
  let sum = 0;
  for (const s of shots) {
    row.push(s);
    sum += s.ar;
    if (sum >= RHYTHM[out.length % RHYTHM.length]) {
      out.push(row);
      row = [];
      sum = 0;
    }
  }
  // 最後剩一張：直的不要自己撐滿一列；前一列也只有一張就並排
  if (row.length) {
    const prev = out[out.length - 1];
    if (prev && (sum < 1.3 || (row.length === 1 && prev.length === 1))) prev.push(...row);
    else out.push(row);
  }
  return out;
}

export const getTrips = () => group([...fromPlaces(), ...fromAlbums()]);
/** 一本相簿裡的：手動相簿，或某個月的打卡（checkins-2026-10） */
export const getAlbumTrips = (slug: string) =>
  group(
    slug.startsWith("checkins-")
      ? fromPlaces(7).filter((r) => r.date.startsWith(slug.slice(9)))
      : fromAlbums().filter((r) => r.order === slug),
  );

function group(list: Raw[]): Trip[] {
  const raws = list.sort(
    (a, b) => a.date.localeCompare(b.date) || a.order.localeCompare(b.order),
  );
  const groups: Raw[][] = [];
  for (const r of raws) {
    const g = groups.find((x) => {
      const last = x[x.length - 1];
      return (Date.parse(r.date) - Date.parse(last.date)) / DAY <= 3 && sameTrip(last.text, r.text);
    });
    if (g) g.push(r);
    else groups.push([r]);
  }
  return groups
    .map((g) => {
      const shots = g.flatMap((r) => r.shots);
      shots.forEach((s, i) => {
        if (i === 0 || shots[i - 1].place !== s.place) s.first = true;
      });
      const title = tripTitle(g.map((r) => r.text), g[0].place);
      return {
        key: `${g[0].date}-${g[0].order}`,
        title,
        cat: g[0].cat,
        places: g.map((r) => ({ id: r.placeId, name: r.place })).filter((p, i, l) => l.findIndex((x) => x.name === p.name) === i),
        from: g[0].date,
        to: g[g.length - 1].date,
        href: g.find((r) => r.href)?.href,
        rows: rows(shots),
        count: shots.length,
      };
    })
    .sort((a, b) => b.from.localeCompare(a.from));
}
