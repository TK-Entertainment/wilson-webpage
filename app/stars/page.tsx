import type { Metadata, Viewport } from "next";
import Rail from "@/components/stars/Rail";
import type { RailData } from "@/components/stars/rail-world";
import data from "@/components/stars/starData.json";
import { pageMetadata } from "@/utils/seo";
import "./rail.css";

export const metadata: Metadata = pageMetadata({
  title: "威爾森的生活札記 | 知識星圖：銀河鐵道",
  description: "搭銀河鐵道看四門地科課：一門課是一條路線，一篇筆記是一站，470 個名詞是立在天上的三角標，路線從黃昏的雲海一路爬進銀河；兩門課講到同一件事的地方可以轉乘。靈感來自宮澤賢治《銀河鐵道之夜》。",
  path: "/stars",
  image: "stars",
});

// 整頁蓋住螢幕：內容延伸到 iPhone 的瀏海和底部安全區，按鈕再用 env(safe-area-inset-*) 讓開
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#03050c" };

export default function StarsPage() {
  return (
    <main>
      <h1 className="sr-only">知識星圖：銀河鐵道</h1>
      <p className="sr-only">
        四門地科課（地球化學、地球構造、礦物學、地球物質）的 470 個名詞，排成四條從雲海上的銀河車站出發、一路爬進銀河的路線（從上面看是四條旋臂）。一門課是一條路線，一篇筆記是一站，站旁天空的三角標是那一頁「先認識的名詞」，排法取自 1677 年〈天文分野之圖〉的星位；兩門課講到同一件事的地方可以轉乘。
      </p>
      <Rail data={data as RailData} />
    </main>
  );
}
