import type { Metadata } from "next";
import { Cactus_Classical_Serif, Huninn, LXGW_WenKai_TC } from "next/font/google";
import { allBlogs, allPlaces } from "contentlayer/generated";
import { tree } from "@/app/source";
import Picker from "@/components/pick/Picker";
import glossary from "@/components/notes/glossaryData.json";
import { getTrips } from "@/utils/trips";
import { tarotCards } from "@/utils/tarot";

// 版面挑選頁：只在預覽分支給自己看
export const metadata: Metadata = { title: "挑版面", robots: { index: false, follow: false } };

const cactus = Cactus_Classical_Serif({ weight: "400", display: "swap", preload: false, variable: "--s" });
const huninn = Huninn({ weight: "400", display: "swap", preload: false, variable: "--h" });
const wenkai = LXGW_WenKai_TC({ weight: "400", display: "swap", preload: false, variable: "--w" });

export default function PickPage() {
  const trips = getTrips().map((t) => ({
    title: t.title,
    when: t.from.replaceAll("-", "."),
    photos: t.rows.flat().filter((s) => s.kind === "photo").map((s) => ({ src: s.srcs[0], place: s.place, text: `${t.title}　${t.from.replaceAll("-", ".")}`, ar: +s.ar.toFixed(3) })),
  })).filter((t) => t.photos.length);
  const courses: { name: string; term: string; ch: string[] }[] = [];
  let term = "";
  for (const n of tree.children) {
    if (n.type === "separator") term = String(n.name);
    if (n.type !== "folder") continue;
    const pages = n.children.filter((c) => c.type === "page");
    if (!pages.length || pages[0].url.startsWith("/docs/research")) continue;
    courses.push({ name: String(n.name), term, ch: pages.map((p) => String(p.name)) });
  }
  const data = {
    photos: trips.flatMap((t) => t.photos),
    trips,
    courses,
    noteCount: courses.reduce((a, c) => a + c.ch.length, 0),
    terms: glossary.filter((_, i) => i % 9 === 0).slice(0, 40).map(({ en, zh, def }) => ({ en, zh, def })),
    posts: allBlogs.filter((b) => !b.outside).sort((a, b) => b.date.localeCompare(a.date)).map((b) => ({ title: b.title, date: b.date.slice(0, 10).replaceAll("-", ".") })),
    tarot: tarotCards.map((c) => ({ key: c.key, name: c.name, animal: c.animal, kw: c.up.kw, text: c.up.text })),
    lastOut: allPlaces.map((p) => p.date ?? "").filter((d) => d.length >= 10).sort().pop()!.slice(0, 10),
    menu: [{ t: "日常碎念" }, { t: "學習日常" }, { t: "生活影像" }, { t: "足跡地圖" }, { t: "研究" }],
  };
  return (
    <div className={`${cactus.variable} ${huninn.variable} ${wenkai.variable}`} style={{ ["--t" as string]: "var(--font-title)", ["--n" as string]: "var(--font-noto)" }}>
      <Picker data={data} />
    </div>
  );
}
