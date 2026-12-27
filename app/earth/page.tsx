import type { Metadata } from "next";
import EarthNow from "@/components/earth/EarthNow";
import { pageMetadata } from "@/utils/seo";
import "@/app/rail-page.css";
import "./earth.css";

export const metadata: Metadata = pageMetadata({
  title: "威爾森的生活札記 | 今日地球",
  description: "此刻地球上正在發生的事：即時地震、野火與風暴、全球災害警報。",
  path: "/earth",
  image: "earth",
});

export default function EarthPage() {
  return <EarthNow />;
}
