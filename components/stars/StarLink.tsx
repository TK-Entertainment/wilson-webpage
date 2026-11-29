"use client";

// 筆記頁「先認識的名詞」標題底下的一行：這一頁是知識星圖（銀河鐵道）上的一站，點了直接搭車過去。
// 只有放進星圖的四門課才有（scripts/stars-data.mjs 從這四門課的「先認識的名詞」抽名詞）。
import Link from "next/link";
import { usePathname } from "next/navigation";

const COURSES = ["geochemistry", "structural-geology", "mineralogy", "earth-materials"];

export function StarLink() {
  const path = (usePathname() ?? "").replace(/^\/docs\//, "").replace(/\/$/, "");
  if (!COURSES.includes(path.split("/")[0]) || !path.includes("/")) return null;
  return (
    <p className="nd-not-prose -mt-2 mb-4">
      <Link href={`/stars?p=${path}`} className="font-mono-label text-xs font-bold text-muted-foreground no-underline transition-colors hover:text-[var(--gold)]">
        ✦ 這一頁是銀河鐵道上的一站 → 搭車過去
      </Link>
    </p>
  );
}
