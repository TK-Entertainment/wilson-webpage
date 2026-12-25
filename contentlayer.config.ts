import { defineDocumentType, makeSource } from "contentlayer/source-files";
import { createConfig } from "next-docs-zeta/contentlayer/configuration";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { visit } from "unist-util-visit";
import counties from "./data/map/counties-lnglat.json";

const BlogPost = defineDocumentType(() => ({
  name: "Blog",
  filePathPattern: "blog/**",
  contentType: "mdx",
  fields: {
    title: { type: "string", required: true },
    description: { type: "string", required: false },
    date: { type: "date", required: true },
    image: { type: "string", required: false },
    tags: { type: "list", of: { type: "string" } },
    authors: { type: "list", of: { type: "string" } },
    theme: { type: "string", required: false },
    outside: { type: "boolean", required: true },
    outsideLink: { type: "string", required: false },
  },
  computedFields: {
    slug: {
      type: "string",
      resolve(page) {
        return page._raw.flattenedPath.split("/")[1];
      },
    },
  },
}));

const BlogPreviewPost = defineDocumentType(() => ({
  name: "BlogPreview",
  filePathPattern: "preview/**",
  contentType: "mdx",
  fields: {
    title: { type: "string", required: true },
    description: { type: "string", required: false },
    date: { type: "date", required: true },
    image: { type: "string", required: false },
    tags: { type: "list", of: { type: "string" } },
    authors: { type: "list", of: { type: "string" } },
    theme: { type: "string", required: false },
    outside: { type: "boolean", required: true },
    outsideLink: { type: "string", required: false },
  },
  computedFields: {
    slug: {
      type: "string",
      resolve(page) {
        return page._raw.flattenedPath.split("/")[1];
      },
    },
  },
}));

// 來杯果汁の生活影像：一則一個相簿，照片放在 public/img/gallery/<檔名>/
const Album = defineDocumentType(() => ({
  name: "Album",
  filePathPattern: "gallery/**",
  contentType: "mdx",
  fields: {
    title: { type: "string", required: true },
    description: { type: "string", required: false },
    date: { type: "date", required: true },
    cover: { type: "string", required: false },
    location: { type: "string", required: false },
    // 首頁照片旁的空心大字：上排地點、下排主題（沒填就用「・」拆標題）
    place: { type: "string", required: false },
    subject: { type: "string", required: false },
    // 拍攝地點座標（首頁顯示 LOC）
    lat: { type: "number", required: false },
    lng: { type: "number", required: false },
  },
  computedFields: {
    slug: {
      type: "string",
      resolve(page) {
        return page._raw.flattenedPath.split("/")[1];
      },
    },
  },
}));

// 提示框分類：引用區塊開頭是 **易錯** → callout-warn；**觀念題／口訣／重點／提示** → callout-tip
function rehypeCalloutKind() {
  const text = (n: any): string =>
    n.type === "text" ? n.value : (n.children ?? []).map(text).join("");
  return (tree: any) => {
    visit(tree, "element", (node: any) => {
      if (node.tagName !== "blockquote") return;
      const p = node.children.find((c: any) => c.type === "element");
      const first = p?.tagName === "p" ? p.children.find((c: any) => !(c.type === "text" && !c.value.trim())) : undefined;
      if (first?.tagName !== "strong") return;
      const label = text(first).trim();
      const kind = /^(易錯|注意|陷阱|常見錯誤)/.test(label)
        ? "callout-warn"
        : /^(觀念題|口訣|重點|提示|小提醒|記法)/.test(label)
          ? "callout-tip"
          : undefined;
      if (!kind) return;
      const cls = node.properties.className ?? [];
      node.properties.className = [...(Array.isArray(cls) ? cls : [cls]), kind];
    });
  };
}

// 內文圖片（/img/... 開頭）補上寬高：next-docs-ui 的 img 是 next/image，少了寬高會報錯
function rehypeLocalImageSize() {
  return (tree: any) => {
    visit(tree, "element", (node: any) => {
      const src = node.tagName === "img" ? node.properties?.src : undefined;
      if (typeof src !== "string" || !src.startsWith("/")) return;
      if (node.properties.width && node.properties.height) return;
      try {
        const { width, height } = imageSize(
          readFileSync(path.join("public", decodeURI(src))),
        );
        node.properties.width ??= width;
        node.properties.height ??= height;
      } catch {
        // 找不到檔案就維持原樣
      }
    });
  };
}

// 來杯什麼の足跡地圖：一個打卡點一個 yaml（content/places/），縣市依座標自動判斷

type Ring = number[][];
function inRing(x: number, y: number, r: Ring) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function countyOf(lng: number, lat: number) {
  const polys = (f: any): Ring[][] =>
    f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const f of (counties as any).features)
    if (polys(f).some((p) => inRing(lng, lat, p[0]))) return f.properties.name as string;
  // 海岸邊的點可能落在簡化後的邊界外：取最近的縣市
  let best = { d: Infinity, name: "" };
  for (const f of (counties as any).features)
    for (const p of polys(f))
      for (const [x, y] of p[0]) {
        const d = (x - lng) ** 2 + (y - lat) ** 2;
        if (d < best.d) best = { d, name: f.properties.name };
      }
  return best.name;
}

// 建置時超過 24MB 的檔案會被 scripts/optimize-places.mjs 移除（Cloudflare 單檔上限 25MB），這裡也一併略過
// 0 位元組的也略過：捷徑偶爾會傳出空檔（例：2026-11-25 北關第 1 張），放上去只會是破圖
function mediaOf(flattenedPath: string, ext: RegExp) {
  const id = flattenedPath.split("/").pop() ?? "";
  const dir = path.join("public", "img", "places", id);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => {
      if (!ext.test(f)) return false;
      const size = statSync(path.join(dir, f)).size;
      return size > 0 && size <= 24 * 1024 * 1024;
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => `/img/places/${id}/${f}`);
}

const Place = defineDocumentType(() => ({
  name: "Place",
  // 手動加的用 yaml；iPhone 捷徑打卡送來的是 json（名稱裡的引號、冒號不用另外處理）
  filePathPattern: "places/**/*.{yaml,json}",
  contentType: "data",
  fields: {
    name: { type: "string", required: true },
    category: { type: "enum", options: ["trip", "life", "work", "wild"], required: true },
    // 可以只寫年份或年月，所以用字串
    date: { type: "string", required: false },
    lat: { type: "number", required: true },
    lng: { type: "number", required: true },
    // 自動判斷錯了才需要手動指定
    county: { type: "string", required: false },
    text: { type: "string", required: false },
    album: { type: "string", required: false },
    post: { type: "string", required: false },
    url: { type: "string", required: false },
    // 長影片：YouTube 網址或影片 id（短片直接放在照片資料夾）
    youtube: { type: "string", required: false },
  },
  computedFields: {
    id: {
      type: "string",
      resolve: (doc) => doc._raw.flattenedPath.split("/").pop() ?? "",
    },
    countyName: {
      type: "string",
      resolve: (doc) => doc.county || countyOf(doc.lng, doc.lat),
    },
    // 照片與短片：public/img/places/<代號>/ 裡的檔案，依檔名排序（捷徑上傳成 1.jpg、2.jpg、video.mp4…）
    photos: {
      type: "list",
      resolve: (doc) => mediaOf(doc._raw.flattenedPath, /\.(jpe?g|png|webp)$/i),
    },
    videos: {
      type: "list",
      resolve: (doc) => mediaOf(doc._raw.flattenedPath, /\.(mp4|m4v|mov)$/i),
    },
    // YouTube 影片 id（網址或 id 都接受）
    youtubeId: {
      type: "string",
      resolve: (doc) => {
        const y = doc.youtube?.trim();
        if (!y) return "";
        const m = y.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
        return m ? m[1] : /^[\w-]{11}$/.test(y) ? y : "";
      },
    },
  },
}));

// 中文「**粗體）**後面接字」依 CommonMark 規則不算結尾，畫面上會露出 **。
// 同一段裡只要還有露出來的 **，就把這一段的 ** 依序重新配對（作者不會巢狀使用粗體）
function remarkCjkStrong() {
  return (tree: any) => {
    visit(tree, (node: any) => {
      const kids: any[] | undefined = node.children;
      if (!kids) return;
      const lit = kids.reduce((n, k) => n + (k.type === "text" ? k.value.split("**").length - 1 : 0), 0);
      if (lit === 0 || lit % 2) return;
      const MARK = { type: "mark" };
      const flat: any[] = [];
      for (const k of kids) {
        if (k.type === "strong") flat.push(MARK, ...k.children, MARK);
        else if (k.type === "text")
          k.value.split("**").forEach((v: string, i: number) => {
            if (i) flat.push(MARK);
            if (v) flat.push({ type: "text", value: v });
          });
        else flat.push(k);
      }
      const out: any[] = [];
      let open: any[] | null = null;
      for (const k of flat) {
        if (k !== MARK) (open ?? out).push(k);
        else if (open) {
          out.push({ type: "strong", children: open });
          open = null;
        } else open = [];
      }
      node.children = out;
    });
  };
}

const config = createConfig();

// MDX 外掛：contentlayer2 用的是 MDX 3（unified 11），next-docs-zeta 內建的外掛是舊版，
// 這裡整組換掉，只保留實際用得到的功能，套用到所有文件類型（筆記、文章、相簿）
// - remark-gfm：表格、刪除線
// - remark-math＋rehype-katex：$行內$ 與 $$區塊$$ 數學公式
// - rehype-slug：標題 id，跟目錄（getTableOfContents）一樣用 github-slugger
config.mdx = {
  remarkPlugins: [remarkGfm, remarkMath, remarkCjkStrong],
  rehypePlugins: [rehypeSlug, rehypeKatex, rehypeLocalImageSize, rehypeCalloutKind],
};

// @ts-ignore
(config.documentTypes as DocumentType[]).push(BlogPost, BlogPreviewPost, Album, Place);

// 打卡點資料夾的格式說明不是文件
// @ts-ignore
config.contentDirExclude = [...(config.contentDirExclude ?? []), "places/README.md"];

export default makeSource(config);
