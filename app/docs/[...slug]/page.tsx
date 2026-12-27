import {
  getPage,
  getPageUrl,
  isResearchUrl,
  notesTree,
  researchTree,
} from "@/app/source";
import { allDocs } from "contentlayer/generated";
import type { Metadata } from "next";
import { MDXContent } from "next-docs-ui/mdx";
import { DocsPage } from "next-docs-ui/page";
import { findNeighbour, getTableOfContents } from "next-docs-zeta/server";
import { notFound } from "next/navigation";
import { Content } from "@/components/content";
import GlitchText from "@/components/glitchtext";
import ReadingProgress from "@/components/ReadingProgress";
import { readingTimeLabel } from "@/utils/readingtime";
import { pageMetadata } from "@/utils/seo";
import NotesIndex from "@/components/NotesIndex";
import PageHeader from "@/components/PageHeader";
import { courseColor } from "@/utils/palette";
import type { CSSProperties } from "react";

// Next 15 起 params 是 Promise
type Props = { params: Promise<{ slug?: string[] }> };

export default async function Page(props: Props) {
  const params = await props.params;
  const page = getPage(params.slug);

  if (page == null) {
    notFound();
  }

  const toc = await getTableOfContents(page.body.raw);
  const url = getPageUrl(params.slug);
  const course = courseColor(url);
  // 上一頁／下一頁只在同一邊（研究或課程筆記）裡找
  const neighbour = findNeighbour(
    isResearchUrl(url) ? researchTree : notesTree,
    url,
  );

  return (
    <DocsPage toc={toc} footer={neighbour}>
      <ReadingProgress color={course} />
      <MDXContent>
        {(params.slug ?? []).length === 0 ? (
          <div className="nd-not-prose">
            <PageHeader
              code="[02] 來杯咖啡の"
              title="學習日常"
              en="COFFEE"
              color="var(--teal)"
            />
          </div>
        ) : (
          <h1 className="font-black">
            <GlitchText text={page.title} />
          </h1>
        )}
        {(params.slug ?? []).length === 0 ? (
          <></>
        ) : (
          <p className="nd-not-prose -mt-4 mb-8 font-mono-label text-sm font-bold text-bh-blue dark:text-bh-yellow">
            閱讀時間 // {readingTimeLabel(page.body.raw)}
          </p>
        )}
        <div
          data-reading-body
          data-course={course ? "" : undefined}
          style={course ? ({ ["--course" as string]: course } as CSSProperties) : undefined}
        >
          <Content code={page.body.code} />
        </div>
        {(params.slug ?? []).length === 0 ? <NotesIndex tree={notesTree} /> : <></>}
      </MDXContent>
    </DocsPage>
  );
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string[] }[]> {
  const params = allDocs
    // 研究首頁有自己的頁面（app/docs/research）
    .filter((page) => page.slug !== "" && page.slug !== "research")
    .map((page) => ({
      slug: page.slug.split("/"),
    }));

  // Cloudflare (next-on-pages) 要求此路由至少有一個預先產生的頁面，
  // 還沒有任何筆記時放一個會 404 的佔位頁
  return params.length > 0 ? params : [{ slug: ["_placeholder"] }];
}

export async function generateMetadata(
  props: Props,
): Promise<Metadata | undefined> {
  const params = await props.params;
  const page = getPage(params.slug);

  if (page == null) return;

  const slug = params.slug?.join("/") ?? "";
  const isIndex = slug === "";

  return pageMetadata({
    title: isIndex
      ? "威爾森的生活札記 | 來杯咖啡の學習日常"
      : `威爾森的生活札記 | ${page.title}`,
    description: page.description,
    path: isIndex ? "/docs" : `/docs/${slug}`,
    image: isIndex ? "docs" : `docs/${slug}`,
  });
}
