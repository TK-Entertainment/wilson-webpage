// 安全標頭：限制網頁能載入的外部資源、禁止被其他網站嵌入、強制 HTTPS
// - 'unsafe-eval'：文章內容（contentlayer MDX）在瀏覽器端以 new Function 執行，必須保留
// - giscus.app：留言區 iframe；youtube-nocookie.com：相簿的 <YouTube> 影片；open.spotify.com：關於我的唱片機（iFrame API＋播放器）；player.bilibili.com：銀河鐵道的車內廣播（深海呼吸〈銀河列車〉MV 的官方播放器）
// - earthquake.usgs.gov、eonet.gsfc.nasa.gov、www.gdacs.org：今日地球在瀏覽器抓即時資料
// - cloudflareinsights：Cloudflare 若開啟網頁分析會自動注入的統計程式
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://open.spotify.com https://embed-cdn.spotifycdn.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com https://earthquake.usgs.gov https://eonet.gsfc.nasa.gov https://www.gdacs.org",
  "frame-src https://giscus.app https://www.youtube-nocookie.com https://open.spotify.com https://player.bilibili.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // 家目錄另有 package-lock.json，明確指定專案根目錄，免得 Next 15 猜錯
  outputFileTracingRoot: __dirname,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // 2026-12-09：114-2 的兩門課拆開，〈地球內部物理化學〉的六講從 /docs/geophysics 搬到 /docs/earth-interior
  async redirects() {
    const moved = {
      "mineral-physics": "mineral-physics",
      "interior-2-mantle": "mantle",
      "interior-3-geochem": "mantle-geochem",
      "interior-4-lowermost": "lowermost-mantle",
      "interior-5-core": "core",
      "interior-6-las": "lithosphere-asthenosphere",
    };
    // 2026-12-27：生活影像併進生活足跡（相簿子頁 /gallery/<檔名> 不動）
    const gallery = { source: "/gallery", destination: "/map", permanent: true };
    return [gallery, ...Object.entries(moved).map(([from, to]) => ({
      source: `/docs/geophysics/${from}`,
      destination: `/docs/earth-interior/${to}`,
      permanent: true,
    }))];
  },
};

const { withContentlayer } = require("next-contentlayer2");

module.exports = withContentlayer(config);
