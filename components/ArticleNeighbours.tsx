import { formatDate } from "@/utils/date";
import Link from "next/link";
import { allBlogs, type Blog } from "contentlayer/generated";

const time = (b: Blog) => new Date(b.date).getTime();

/** 文章底部的站名牌：前後兩篇（依日期），下面是標籤相近的其他文章 */
export default function ArticleNeighbours({ slug }: { slug: string }) {
  const posts = [...allBlogs].filter((p) => !p.outside || p.slug === slug).sort((a, b) => time(a) - time(b));
  const i = posts.findIndex((p) => p.slug === slug);
  if (i === -1) return null;
  const [older, newer] = [posts[i - 1], posts[i + 1]];
  const tags = new Set(posts[i].tags ?? []);
  const score = (p: Blog) => (p.tags ?? []).filter((t) => tags.has(t)).length;
  const more = posts
    .filter((p) => p.slug !== slug && p !== older && p !== newer && score(p))
    .sort((a, b) => score(b) - score(a) || time(b) - time(a))
    .slice(0, 3);
  if (!older && !newer) return null;

  return (
    <nav aria-label="其他文章" className="ar-next">
      <div>
        {older ? (
          <Link href={`/blog/${older.slug}`}>
            <small>← {formatDate(older.date)}</small>
            <b>{older.title}</b>
          </Link>
        ) : null}
        {newer ? (
          <Link href={`/blog/${newer.slug}`} className="is-new">
            <small>{formatDate(newer.date)} →</small>
            <b>{newer.title}</b>
          </Link>
        ) : null}
      </div>
      {more.length ? (
        <ul>
          <li>
            <small>標籤相近的文章</small>
          </li>
          {more.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}`}>{p.title}</Link>
            </li>
          ))}
        </ul>
      ) : null}
    </nav>
  );
}
