import Link from "next/link";
import type { tree as Tree } from "@/app/source";
import { PALETTE, courseColor } from "@/utils/palette";

type Node = (typeof Tree)["children"][number];
type Folder = Extract<Node, { type: "folder" }>;
type Page = Extract<Node, { type: "page" }>;
type Group = { name: string; pages: Page[]; color?: string };
type Section = { name?: string; groups: Group[] };

const isResearch = (node: Folder) =>
  node.children.some((n) => n.type === "page" && n.url.startsWith("/docs/research"));

// 學習日常首頁的筆記目錄：依側欄的資料夾（課程）自動列出所有筆記；
// content/docs/meta.json 裡的「---115-1 大三上---」分隔線把課程分成學期
export default function NotesIndex({ tree }: { tree: typeof Tree }) {
  const sections: Section[] = [];
  let cur: Section = { groups: [] };
  const loose: Page[] = [];
  for (const node of tree.children) {
    if (node.type === "separator") {
      if (cur.groups.length > 0) sections.push(cur);
      cur = { name: String(node.name), groups: [] };
      continue;
    }
    if (node.type === "page") {
      if (node.url !== "/docs") loose.push(node);
      continue;
    }
    // 研究內容有自己的「研究」分頁，不列在學習日常的課程目錄裡
    if (isResearch(node)) continue;
    const pages = node.children.filter((n): n is Page => n.type === "page");
    if (pages.length === 0) continue;
    cur.groups.push({ name: String(node.name), pages, color: courseColor(pages[0].url) });
  }
  if (loose.length > 0) cur.groups.push({ name: "其他筆記", pages: loose });
  if (cur.groups.length > 0) sections.push(cur);

  if (sections.length === 0) return <></>;

  let i = 0;
  return (
    <section className="nd-not-prose mt-12 border-t-4 border-foreground pt-6">
      <p className="font-mono-label text-xs font-bold tracking-widest">{"// 筆記目錄"}</p>
      {sections.map((section) => (
        <div key={section.name ?? "_"} className="mt-6">
          {section.name ? (
            <p className="font-mono-label mb-4 border-b border-foreground/30 pb-1 text-sm font-bold tracking-widest">
              {section.name}
            </p>
          ) : null}
          <div className="grid gap-8 sm:grid-cols-2">
            {section.groups.map((group) => {
              const fallback = PALETTE[i++ % PALETTE.length];
              return (
                <div key={group.name}>
                  <div
                    role="heading"
                    aria-level={2}
                    className="flex items-center gap-3 border-b-2 border-foreground pb-2 text-xl font-black"
                    style={group.color ? { borderColor: group.color } : undefined}
                  >
                    <span className="h-4 w-4 flex-none" style={{ background: group.color ?? fallback }} aria-hidden="true" />
                    {group.name}
                  </div>
                  <ul className="mt-2">
                    {group.pages.map((page) => (
                      <li key={page.url}>
                        <Link
                          href={page.url}
                          className="group flex items-baseline justify-between gap-3 border-b border-foreground/20 py-3 font-bold"
                        >
                          <span className="split-hover">{String(page.name)}</span>
                          <span className="font-mono-label text-sm transition-transform group-hover:translate-x-1" aria-hidden="true">
                            →
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
