import { notFound } from "next/navigation";
import { getPage, notesTree } from "@/app/source";
import CoursePicker, { type PickTerm } from "@/components/docs-index/CoursePicker";
import { Content } from "@/components/content";
import { generateMetadata as generateSlugMetadata } from "./[...slug]/page";
import "./index.css";

function getTerms() {
  const terms: PickTerm[] = [];
  let term = "";
  for (const node of notesTree.children) {
    if (node.type === "separator") term = String(node.name);
    if (node.type !== "folder") continue;
    const parts: PickTerm["courses"][number]["parts"] = [{ pages: [] }];
    const all = node.index ? [node.index, ...node.children] : node.children;
    for (const n of all) {
      if (n.type === "separator") parts.push({ name: String(n.name), pages: [] });
      if (n.type === "page") parts[parts.length - 1].pages.push({ url: n.url, name: String(n.name) });
    }
    const first = parts.flatMap((p) => p.pages)[0];
    // 研究有自己的分頁，不列在這裡
    if (!first || first.url.startsWith("/docs/research")) continue;
    const id = first.url.split("/")[2];
    if (terms.at(-1)?.name !== term) terms.push({ name: term, courses: [] });
    terms.at(-1)!.courses.push({
      id,
      name: String(node.name),
      parts: parts.filter((p) => p.pages.length),
    });
  }
  return terms;
}

export default function DocsIndexPage() {
  const page = getPage([]);
  if (page == null) notFound();
  return <CoursePicker terms={getTerms()} note={<Content code={page.body.code} />} />;
}

export function generateMetadata() {
  return generateSlugMetadata({ params: Promise.resolve({}) });
}
