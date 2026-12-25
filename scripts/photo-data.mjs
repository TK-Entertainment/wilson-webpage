// 量每張打卡／相簿照片的寬高，並找出連拍（前後兩張幾乎一樣）→ components/gallery/photoData.json
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "components/gallery/photoData.json";
const data = {};
for (const root of ["public/img/places", "public/img/gallery"]) {
  for (const dir of fs.readdirSync(root).sort()) {
    const full = path.join(root, dir);
    if (!fs.statSync(full).isDirectory()) continue;
    const files = fs
      .readdirSync(full)
      .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    let prev = null;
    let first = null;
    for (const f of files) {
      const file = path.join(full, f);
      const m = await sharp(file).metadata();
      const turned = (m.orientation ?? 1) >= 5;
      const [w, h] = turned ? [m.height, m.width] : [m.width, m.height];
      const px = await sharp(file).rotate().resize(24, 24, { fit: "fill" }).greyscale().raw().toBuffer();
      // 跟前一張、或這組連拍的第一張比（24×24 灰階平均差）
      const gap = (b) =>
        b && b.w === w && b.h === h ? px.reduce((n, v, i) => n + Math.abs(v - b.px[i]), 0) / px.length : 255;
      const diff = Math.min(gap(prev), gap(first));
      if (process.argv.includes("-v")) console.log(file, w, h, diff.toFixed(1));
      data[`/${path.relative("public", file)}`] = { w, h, ...(diff < 32 ? { burst: true } : {}) };
      prev = { w, h, px };
      if (diff >= 32) first = prev;
    }
  }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + "\n");
console.log(`photo-data: ${Object.keys(data).length} 張`);
