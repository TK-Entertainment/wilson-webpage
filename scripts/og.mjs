// 建置前產生分享卡片（Open Graph 圖片），輸出到 public/og/
//
//   node scripts/og.mjs
//
// - 使用 next 內建的 @vercel/og（satori + resvg），不需要額外安裝套件
// - 中文字型：優先讀環境變數 OG_FONT（本機 .ttf/.otf 路徑），
//   否則從 Google Fonts 下載 Noto Sans TC 子集；都拿不到時改產生英文卡片
// - 任何錯誤都不會中斷建置
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "og");
const require = createRequire(import.meta.url);

// 跟網站同一組配色（首頁 v8）
const C = {
  paper: "#f6f9fa",
  ink: "#22323a",
  navy: "#2b5c73",
  cream: "#f4f8f8",
  gold: "#f0b84a",
  orange: "#ef5f3c",
  teal: "#3aa59b",
  soft: "#6b6a64",
};

const SECTIONS = {
  blog: {
    label: "來杯好茶の日常碎念",
    description: "來杯好茶，聊聊生活裡的大小事。",
    color: C.gold,
  },
  docs: {
    label: "來杯咖啡の學習日常",
    description: "來杯咖啡，記下上課筆記與學習心得。",
    color: C.teal,
  },
  gallery: {
    label: "來杯果汁の生活影像",
    description: "來杯果汁，收藏生活裡的照片與影片。",
    color: C.orange,
  },
  map: {
    label: "帶著飲料出門の足跡地圖",
    description: "去過的地方。",
    color: C.teal,
  },
  about: {
    label: "關於我",
    description: "出生自台中豐原的平凡小孩，內心永遠住著一個 15 歲的小屁孩。",
    color: "#e0858d",
  },
  earth: {
    label: "今日地球",
    description: "現在哪裡有地震、野火和颱風。",
    color: C.teal,
  },
  stars: {
    label: "知識星圖",
    description: "地科課的名詞連成一片星空。",
    color: "#f0b84a",
  },
  year: {
    label: "年度回顧",
    description: "這一年寫了幾篇、去了哪裡。",
    color: C.gold,
  },
};

/* ---------------- 讀取 MDX frontmatter ---------------- */

function parseValue(raw) {
  const v = raw.trim();
  if (v === "") return undefined;
  if (v.startsWith("[") && v.endsWith("]")) {
    return v
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  return v.replace(/^["']|["']$/g, "");
}

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!m) return data;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):(.*)$/);
    if (kv) data[kv[1]] = parseValue(kv[2]);
  }
  return data;
}

async function walk(dir) {
  let entries = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(p)));
    else if (/\.mdx?$/.test(e.name)) files.push(p);
  }
  return files;
}

async function collect(section) {
  const dir = path.join(root, "content", section);
  const items = [];
  for (const file of await walk(dir)) {
    const data = frontmatter(await fs.readFile(file, "utf8"));
    let slug = path
      .relative(dir, file)
      .replace(/\.mdx?$/, "")
      .split(path.sep)
      .join("/");
    if (section === "docs") slug = slug.replace(/(^|\/)index$/, "");
    if (section === "blog" && data.outside === "true") continue;
    items.push({ slug, ...data });
  }
  return items;
}

/* ---------------- 卡片版面 ---------------- */

const h = (type, style, ...children) => ({
  type,
  props: { style: { display: "flex", ...style }, children: children.flat() },
});
const svg = (w, hgt, ...children) => ({
  type: "svg",
  props: { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}`, children },
});
const shape = (type, props) => ({ type, props });

function trimText(text, max) {
  const chars = [...(text ?? "")];
  return chars.length > max
    ? chars.slice(0, max - 1).join("") + "…"
    : chars.join("");
}

function card({ color, title, lines, description, cjk }) {
  const t = trimText(title, 36);
  const len = [...t].length;
  const titleSize = lines ? 104 : len <= 6 ? 92 : len <= 10 ? 60 : len <= 18 ? 56 : 50;
  const rows = lines ?? [t];
  const row = (r) => h("div", { flexWrap: "wrap" }, r);
  return h(
    "div",
    {
      width: 1200,
      height: 630,
      position: "relative",
      background: C.paper,
      color: C.ink,
      fontFamily: cjk ? "TC, Mono" : "Mono",
    },
    h("div", { position: "absolute", left: 0, bottom: 0, width: 1200, height: 18, background: color }),
    h(
      "div",
      {
        position: "absolute",
        left: 72,
        top: 64,
        width: 1056,
        height: 480,
        flexDirection: "column",
        justifyContent: "space-between",
      },
      h(
        "div",
        { flexDirection: "column" },
        h(
          "div",
          {
            fontSize: titleSize,
            fontWeight: 500,
            lineHeight: 1.25,
            flexDirection: "column",
          },
          rows.map(row),
        ),
        description
          ? h(
              "div",
              {
                marginTop: 26,
                fontSize: 28,
                lineHeight: 1.5,
                fontWeight: 500,
                color: C.soft,
              },
              trimText(description, 60),
            )
          : [],
      ),
      h(
        "div",
        {
          fontSize: 22,
          fontWeight: 700,
          alignItems: "center",
          justifyContent: "space-between",
        },
        h("div", {}, "威爾森的生活札記"),
        h("div", { color: C.soft }, "wilson.trygong.uk"),
      ),
    ),
  );
}

/* ---------------- 字型 ---------------- */

const UA =
  "Mozilla/5.0 (Windows NT 6.1; WOW64; rv:20.0) Gecko/20100101 Firefox/20.0"; // 舊瀏覽器 UA：Google 回傳 ttf/woff（satori 不支援 woff2）

async function googleFont(family, weight, text) {
  const url = `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}${
    text ? `&text=${encodeURIComponent(text)}` : ""
  }`;
  const css = await (
    await fetch(url, { headers: { "User-Agent": UA } })
  ).text();
  const src = css.match(
    /src: url\((.+?)\) format\('(opentype|truetype|woff)'\)/,
  );
  if (!src) throw new Error(`找不到字型 ${family}`);
  const res = await fetch(src[1]);
  if (!res.ok) throw new Error(`下載字型失敗 ${family}`);
  return Buffer.from(await res.arrayBuffer());
}

async function loadFonts(allText) {
  const fonts = [];
  // 英文等寬標籤：Space Mono，拿不到就用 next 內建的 Noto Sans（latin）
  try {
    fonts.push({
      name: "Mono",
      data: await googleFont("Space+Mono", 700),
      weight: 700,
    });
  } catch {
    const ogDir = path.dirname(
      require.resolve("next/dist/compiled/@vercel/og/package.json"),
    );
    fonts.push({
      name: "Mono",
      data: await fs.readFile(
        path.join(ogDir, "noto-sans-v27-latin-regular.ttf"),
      ),
      weight: 700,
    });
  }

  if (process.env.OG_FONT) {
    try {
      const data = await fs.readFile(process.env.OG_FONT);
      if (!/\.ttc$/i.test(process.env.OG_FONT)) {
        fonts.push(
          { name: "TC", data, weight: 900 },
          { name: "TC", data, weight: 500 },
        );
        return { fonts, cjk: true };
      }
      console.warn("[og] OG_FONT 不支援 .ttc，改從 Google Fonts 下載");
    } catch (e) {
      console.warn(`[og] 讀不到 OG_FONT：${e.message}`);
    }
  }

  try {
    // 只下載用得到的字（子集），字太多時分批，satori 會在多個字型間逐字回退
    const chars = [...new Set([...allText])].filter((c) => c.trim()).join("");
    const chunks = [];
    const all = [...chars];
    for (let i = 0; i < all.length; i += 400)
      chunks.push(all.slice(i, i + 400).join(""));
    for (const chunk of chunks) {
      fonts.push(
        {
          name: "TC",
          data: await googleFont("Noto+Sans+TC", 500, chunk),
          weight: 500,
        },
      );
    }
    return { fonts, cjk: true };
  } catch (e) {
    console.warn(`[og] 無法取得中文字型（${e.message}），改用英文卡片`);
    return { fonts, cjk: false };
  }
}

/* ---------------- 主程式 ---------------- */


async function main() {
  const { ImageResponse } = await import(
    "next/dist/compiled/@vercel/og/index.node.js"
  );

  const blog = await collect("blog");
  const docs = await collect("docs");
  const gallery = await collect("gallery");

  // 卡片清單：[輸出檔名, 內容]
  const jobs = [
    [
      "default",
      {
        color: C.gold,
        title: "威爾森的生活札記",
        lines: ["威爾森的", "生活札記"],
        description:
          "出生自台中豐原的平凡小孩，內心永遠住著一個 15 歲的小屁孩。",
      },
    ],
  ];
  for (const [key, s] of Object.entries(SECTIONS)) {
    jobs.push([
      key,
      {
        color: s.color,
        title: s.label,
        description: s.description,
      },
    ]);
  }
  const push = (section, list) => {
    const s = SECTIONS[section];
    for (const item of list) {
      if (section === "docs" && item.slug === "") continue; // 學習日常首頁用 docs.png
      jobs.push([
        `${section}/${item.slug}`,
        {
          color: s.color,
          title: item.title ?? s.label,
          description: item.description,
        },
      ]);
    }
  };
  push("blog", blog);
  push("docs", docs);
  push("gallery", gallery);

  const allText = jobs
    .map(([, j]) => `${j.title}${j.description ?? ""}`)
    .join("") + "威爾森的生活札記";
  const { fonts, cjk } = await loadFonts(allText);

  await fs.rm(outDir, { recursive: true, force: true });
  let ok = 0;
  for (const [name, job] of jobs) {
    const opts = cjk
      ? job
      : // 沒有中文字型：標題改成英文
        { ...job, title: "WILSON'S NOTES", description: undefined };
    const file = path.join(outDir, `${name}.png`);
    try {
      const res = new ImageResponse(card({ ...opts, cjk }), {
        width: 1200,
        height: 630,
        fonts,
      });
      const buf = Buffer.from(await res.arrayBuffer());
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, buf);
      ok++;
    } catch (e) {
      console.warn(`[og] ${name}.png 產生失敗：${e.message}`);
    }
  }
  console.log(
    `[og] 已產生 ${ok}/${jobs.length} 張分享卡片${cjk ? "" : "（無中文字型）"} → public/og/`,
  );
}

main().catch((e) => {
  console.warn(`[og] 分享卡片產生失敗，略過：${e.stack ?? e}`);
});
