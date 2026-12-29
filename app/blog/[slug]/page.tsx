import { formatDate } from "@/utils/date";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { allBlogs } from "contentlayer/generated";
import { MDXContent } from "next-docs-ui/mdx";
import { Content } from "@/components/content";
import { getTableOfContents } from "next-docs-zeta/server";
import Link from "next/link";
import ArticleNeighbours from "@/components/ArticleNeighbours";
import { readingTimeLabel } from "@/utils/readingtime";
import Comments from "@/components/comments";
import { pageMetadata } from "@/utils/seo";
import { tagHref } from "@/utils/tags";
import Reader, { type Stop } from "@/components/blog/Reader";
import { routeOf } from "@/components/blog/routes";
import "../article.css";

// Next 15 起 params 是 Promise
type Props = { params: Promise<{ slug?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const slug = params.slug ?? "";
  const blog = allBlogs.find((blog) => blog.slug == params.slug);

  return pageMetadata({
    title: `威爾森的生活札記 | ${blog?.title}`,
    description: blog?.description,
    path: `/blog/${slug}`,
    image: blog ? `blog/${blog.slug}` : "blog",
    type: "article",
    publishedTime: blog?.date,
    authors: blog?.authors,
    tags: blog?.tags,
  });
}

export default async function BlogSlug(props: Props) {
  const params = await props.params;
  const page = allBlogs.find((blog) => blog.slug == params.slug);

  if (page == undefined) {
    notFound();
  }

  const toc = await getTableOfContents(page.body.raw);
  const stops: Stop[] = [
    { title: "開頭", href: "#top" },
    ...toc.filter((t) => t.depth <= 2).map((t) => ({ title: String(t.title), href: t.url })),
    { title: "留言", href: "#talk" },
  ];

  return (
    <Reader stops={stops} route={routeOf(page.slug)}>
      <header className="ar-head" id="top">
        <Link href="/blog" className="ar-back">
          ← 日常碎念
        </Link>
        <h1>{page.title}</h1>
        {page.description ? <p>{page.description}</p> : null}
        <p className="ar-when">
          {formatDate(page.date)}　{readingTimeLabel(page.body.raw)}讀完
        </p>
        <div className="ar-tags">
          {page.tags?.map((tag) => (
            <Link key={tag} href={tagHref(tag)}>
              {tag}
            </Link>
          ))}
        </div>
      </header>
      <div data-reading-body>
        <MDXContent>
          <Content code={page.body.code} />
        </MDXContent>
      </div>
      <ArticleNeighbours slug={page.slug} />
      <Comments />
    </Reader>
  );
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const params = allBlogs.map((blog) => ({
    slug: blog.slug,
  }));

  // Cloudflare (next-on-pages) 要求此路由至少有一個預先產生的頁面，
  // 還沒有任何文章時放一個會 404 的佔位頁
  return params.length > 0 ? params : [{ slug: "_placeholder" }];
}
