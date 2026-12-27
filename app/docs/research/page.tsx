import type { Metadata } from "next";
import Link from "next/link";
import { allDocs } from "contentlayer/generated";
import { researchTree } from "@/app/source";
import Lab from "@/components/research/Lab";
import { readingMinutes } from "@/utils/readingtime";
import { generateMetadata as generateSlugMetadata } from "../[...slug]/page";
import "./research.css";

// 進度和介紹的原文在 content/docs/research/index.mdx（搜尋和分享卡用），改進度時兩邊一起改
const STEPS = [
  { name: "先只用彈性模型", text: "一次改一個參數，建立直覺", now: true },
  { name: "比較不同的模數來源", text: "下一個：SLB2005" },
  { name: "用熱模型算溫度剖面", text: "例如半空間冷卻，從年齡算" },
  { name: "帶著誤差跟觀測比", text: "再用熱流、岩石學等獨立證據檢查" },
];

export default function ResearchPage() {
  const folder = researchTree.children[0];
  const notes = (folder?.type === "folder" ? folder.children : []).flatMap((n) => {
    if (n.type !== "page") return [];
    const doc = allDocs.find((d) => `/docs/${d.slug}` === n.url);
    return doc && n.url !== "/docs/research" ? [{ url: n.url, title: doc.title, text: doc.description, min: readingMinutes(doc.body.raw) }] : [];
  });
  return (
    <Lab>
      <section className="rs-board rs-way">
        <h2>目前開到哪一站</h2>
        <ol>
          {STEPS.map((s) => (
            <li key={s.name} className={s.now ? "is-now" : ""} aria-current={s.now ? "step" : undefined}>
              <b>{s.name}</b>
              <span>{s.text}</span>
              {s.now ? <em>現在在這裡</em> : null}
            </li>
          ))}
        </ol>
        <p>
          目標區域是美國西部的 <b>Basin and Range（盆嶺區）</b>。工具是 <b>VBRc</b>（Very Broadband Rheology calculator）：給它地函的溫度、壓力、密度，它用實驗室量到的岩石物理，算出地震學能觀測的量。
        </p>
      </section>
      <section className="rs-board rs-notes">
        <h2>Anharmonic 模型筆記</h2>
        <p>從零開始，每一步都有推導和出處。</p>
        <ol>
          {notes.map((n) => (
            <li key={n.url}>
              <Link href={n.url}>
                <b>{n.title}</b>
                <span>{n.text}</span>
                <small>{n.min} 分鐘</small>
              </Link>
            </li>
          ))}
        </ol>
        <p className="rs-with">
          這些筆記是我和 AI 一起整理的。數字都用 VBRc v2.1.1 重算過，核心文獻（Isaak 1992、Abramson et al. 1997、Cammarano et al. 2003、Abers &amp; Hacker 2016）都對照過原文；還沒查證的地方會標「（未查證）」。
        </p>
      </section>
    </Lab>
  );
}

export function generateMetadata(): Promise<Metadata | undefined> {
  return generateSlugMetadata({ params: Promise.resolve({ slug: ["research"] }) });
}
