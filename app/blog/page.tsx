import { allPlaces } from "contentlayer/generated";
import BlogChat, { type Post } from "@/components/blog/BlogChat";
import { allBlogs } from "@/utils/blogs";
import { formatDate } from "@/utils/date";
import { getTagsMap, tagHref } from "@/utils/tags";
import "./chat.css";

// 文章沒設封面就用影片的預覽圖或內文第一張圖
const cover = (raw: string, image?: string) =>
  image || raw.match(/poster="([^"]+)"/)?.[1] || raw.match(/<img[^>]*src="([^"]+)"/)?.[1] || raw.match(/!\[[^\]]*\]\(([^)\s]+)\)/)?.[1];

export default function BlogPage() {
  const posts: Post[] = [...allBlogs]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((p) => ({
      href: p.outside ? `${p.outsideLink}` : `/blog/${p.slug}`,
      title: p.title,
      date: formatDate(p.date),
      description: p.description ?? "",
      cover: cover(p.body.raw, p.image),
      outside: !!p.outside,
    }));
  const tags = [...getTagsMap().entries()].sort((a, b) => b[1].count - a[1].count).map(([name]) => ({ name, href: tagHref(name) }));
  // 最近一次有照片、自己有寫話的打卡
  const last = allPlaces
    .filter((p) => (p.date?.length ?? 0) >= 10 && p.text?.trim() && (p.photos as string[] | undefined)?.length)
    .sort((a, b) => b.date!.localeCompare(a.date!) || b.id.localeCompare(a.id))[0];
  return (
    <BlogChat
      posts={posts}
      tags={tags}
      trip={last ? { text: last.text!.trim(), src: (last.photos as string[])[0], alt: `${last.name}（${last.countyName}）` } : null}
    />
  );
}
