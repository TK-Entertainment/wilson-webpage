// 瀏覽器端元件要文章清單時從這裡引用，不要用 contentlayer/generated：
// 那個入口會把所有課程筆記一起打包（曾經長到 27 MB，超過 Cloudflare Pages 單檔 25 MiB 上限）
import type { Blog } from "contentlayer/generated";
import data from "@/.contentlayer/generated/Blog/_index.json";

export const allBlogs = data as unknown as Blog[];
