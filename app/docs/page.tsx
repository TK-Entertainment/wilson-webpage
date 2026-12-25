import { notFound } from "next/navigation";
import { getPage, notesTree } from "@/app/source";
import CoursePicker, { type PickTerm } from "@/components/docs-index/CoursePicker";
import { Content } from "@/components/content";
import { generateMetadata as generateSlugMetadata } from "./[...slug]/page";
import "./index.css";

const P = "/img/places/";
// 每一科配一張自己拍的野外照（資料夾名 → 照片）
const PHOTOS: Record<string, string> = {
  "structural-geology": `${P}2026-11-25-092213/3.jpg`,
  "structural-geology-ntnu": `${P}2026-11-25-091958/7.jpg`,
  geochemistry: `${P}2026-11-25-091958/6.jpg`,
  "earth-materials": `${P}2026-11-25-093223/1.jpg`,
  mineralogy: `${P}2026-11-25-091958/5.jpg`,
  geophysics: `${P}2026-11-25-092529/2.jpg`,
  "earth-interior": `${P}2026-11-25-092653/1.jpg`,
  "general-geology": `${P}2026-11-25-091958/9.jpg`,
  astronomy: `${P}2026-10-26-021420/5.jpg`,
  "earth-science": `${P}2026-11-25-091958/1.jpg`,
};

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
      photo: PHOTOS[id] ?? PHOTOS["earth-science"],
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
