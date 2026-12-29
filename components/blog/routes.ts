// 每篇文章讀的時候，車從哪開到哪（0–5，跟首頁的站同一條線：0 夜空、1 海邊、2 岩層、3 海底、4 山、5 地函）
const ROUTES: Record<string, [number, number]> = {
  // 「最初讓我喜歡上科學的是天文⋯⋯發現自己喜歡地球物理和地震」
  "self-introduction": [0.3, 4.95],
  // 三體：一路都在夜裡
  "three-body-1": [0.28, 0.46],
  // 「從腳下的岩石開始，往下到地震和火山，往外到水、海洋、大氣，最後抬頭看星星」
  "earth-science-promo": [4.95, 0.3],
};
export const routeOf = (slug: string): [number, number] => ROUTES[slug] ?? [1.02, 3.9];

// 標籤頁：選了哪個標籤，火車就開去哪
const TAGS: Record<string, number> = { 日常紀錄板: 1, 自我介紹: 4, INTP: 1.75, 讀書心得: 0.2, 三體: 0.4, 劉慈欣: 0.3, 影片: 3, 地球科學: 4.95 };
export const stopOf = (tag: string) => TAGS[tag] ?? ([...tag].reduce((n, c) => n + c.charCodeAt(0), 0) % 41) / 10 + 0.8;
