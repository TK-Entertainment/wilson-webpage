import BlogChat from "@/components/blog/BlogChat";
import { allBlogs } from "@/utils/blogs";
import { formatDate } from "@/utils/date";
import { getTagsMap, tagHref } from "@/utils/tags";
import { getTrips } from "@/utils/trips";
import "./chat.css";

export default function BlogPage() {
  const posts = [...allBlogs]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .map((p) => ({
      href: p.outside ? `${p.outsideLink}` : `/blog/${p.slug}`,
      title: p.title,
      date: formatDate(p.date),
      description: p.description ?? "",
      outside: !!p.outside,
    }));
  const tags = [...getTagsMap().entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .map(([name]) => ({ name, href: tagHref(name) }));
  const trip = getTrips().find((t) => t.rows.flat().some((s) => s.kind === "photo"));
  const shot = trip?.rows.flat().find((s) => s.kind === "photo");
  return (
    <BlogChat
      posts={posts}
      tags={tags}
      trip={trip && shot ? { title: trip.title, place: shot.place, src: shot.srcs[0], ar: shot.ar } : null}
    />
  );
}
