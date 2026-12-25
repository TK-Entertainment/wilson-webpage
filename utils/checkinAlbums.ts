import { allPlaces } from "contentlayer/generated";

// 打卡相簿：有照片的打卡點依月份自動整理成相簿（/gallery/checkins-2026-10）
// 只有年份、或沒有日期的打卡不會出現在相簿裡（地圖上照樣看得到）

export const CATEGORY_ZH = {
  trip: "旅行",
  life: "生活",
  work: "出差",
  wild: "野外",
} as const;

// 「2026地球構造野外」「2026 地球構造」是同一趟：去掉空白後互相包含就算
const squash = (s: string) => s.replace(/\s+/g, "");
export const sameTrip = (a: string, b: string) =>
  !!squash(a) && !!squash(b) && (squash(a).includes(squash(b)) || squash(b).includes(squash(a)));
/** 地點名稱只取第一行（Google 地圖分享來的會帶整串地址） */
export const placeName = (name: string) => name.split("\n")[0].trim();
/** 標題用打卡時自己寫的那句話，沒寫就用地點 */
export const tripTitle = (texts: (string | undefined)[], place: string) =>
  texts
    .map((t) => (t ?? "").trim().replace(/^(\d{4})(?=[\u4e00-\u9fff])/, "$1 "))
    .sort((a, b) => b.length - a.length)[0] || placeName(place);

export type CheckinPhoto = {
  /** photo：照片、video：短片、youtube：src 是影片 id */
  kind: "photo" | "video" | "youtube";
  src: string;
  place: string;
  placeId: string;
  date: string;
  county: string;
  category: keyof typeof CATEGORY_ZH;
  text?: string;
};

export type CheckinAlbum = {
  slug: string;
  month: string; // 2026-10
  title: string;
  /** 這個月最新一筆打卡的日期 */
  date: string;
  cover: string;
  photos: CheckinPhoto[];
  counties: string[];
};

function monthTitle(photos: CheckinPhoto[]) {
  const groups: CheckinPhoto[][] = [];
  for (const p of photos) {
    const g = groups.find((x) => x.some((q) => sameTrip(q.text || q.place, p.text || p.place)));
    if (g) g.push(p);
    else groups.push([p]);
  }
  return groups.map((g) => tripTitle(g.map((p) => p.text), g[0].place)).join("、");
}

export function getCheckinAlbums(): CheckinAlbum[] {
  const byMonth = new Map<string, CheckinPhoto[]>();
  for (const p of allPlaces) {
    const media: [CheckinPhoto["kind"], string][] = [
      ...((p.photos as string[] | undefined) ?? []).map((src) => ["photo", src] as [CheckinPhoto["kind"], string]),
      ...((p.videos as string[] | undefined) ?? []).map((src) => ["video", src] as [CheckinPhoto["kind"], string]),
      ...(p.youtubeId ? [["youtube", p.youtubeId] as [CheckinPhoto["kind"], string]] : []),
    ];
    if (!p.date || p.date.length < 7 || !media.length) continue;
    const month = p.date.slice(0, 7);
    const list = byMonth.get(month) ?? [];
    for (const [kind, src] of media) {
      list.push({
        kind,
        src,
        place: placeName(p.name),
        placeId: p.id,
        date: p.date,
        county: p.countyName,
        category: p.category,
        text: p.text,
      });
    }
    byMonth.set(month, list);
  }
  return [...byMonth.entries()]
    .map(([month, photos]) => {
      // 相簿裡新的在前，同一天依打卡代號（時間）排
      photos.sort(
        (a, b) => b.date.localeCompare(a.date) || b.placeId.localeCompare(a.placeId),
      );
      return {
        slug: `checkins-${month}`,
        month,
        title: monthTitle(photos),
        date: photos[0].date,
        // 封面：第一張照片；只有影片的月份沒有封面
        cover: photos.find((x) => x.kind === "photo")?.src ?? "",
        photos,
        counties: [...new Set(photos.map((p) => p.county))],
      };
    })
    .sort((a, b) => b.month.localeCompare(a.month));
}

export function getCheckinAlbum(slug: string) {
  return getCheckinAlbums().find((a) => a.slug === slug);
}
