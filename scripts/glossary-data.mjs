// 名詞解釋練習卡的資料：從各科 glossary.mdx 的「| 名詞 | English | 定義 |」表格抽出名詞，
// 產生 components/notes/glossaryData.json（TermQuiz 用）
import fs from "fs";
import path from "path";

const SUBJECTS = ["mineralogy"];
const out = [];
for (const subj of SUBJECTS) {
  const f = path.join("content/docs", subj, "glossary.mdx");
  if (!fs.existsSync(f)) continue;
  const lines = fs.readFileSync(f, "utf8").split("\n");
  let sec = "", inTable = false;
  for (const line of lines) {
    const h = line.match(/^## (.+)$/);
    if (h) { sec = h[1].trim(); inTable = false; continue; }
    if (/^\|\s*名詞\s*\|\s*English\s*\|/.test(line)) { inTable = true; continue; }
    if (!line.startsWith("|")) { inTable = false; continue; }
    if (!inTable || /^\|\s*-+/.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length < 3) continue;
    const [zh, en, def] = cells;
    const lec = (sec.match(/^L(\d+)/) || [])[1];
    out.push({ id: `${subj}|${lec ?? sec}|${en}`, subj, sec, lec: lec ? +lec : null, zh, en, def });
  }
}
fs.writeFileSync("components/notes/glossaryData.json", JSON.stringify(out));
console.log("glossary terms:", out.length);
