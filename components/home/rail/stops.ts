// 每一站在世界裡的位置（單位約一公尺）。獨立一個檔，網頁不用先載入整套畫圖程式
export const STOP_X = [0, 8600, 15400, 22800, 31800, 39400];

// 原本的景（scenes.ts）用舊座標畫；這裡在中間插進新的沿線（extra.ts）
// [插在舊座標的哪裡, 多長]
export const INSERT: [number, number][] = [[1290, 3600], [6000, 3600], [11400, 3600], [16800, 3600]];
// 舊座標 → 現在的座標
export const toNew = (x: number) => INSERT.reduce((n, [at, len]) => (x >= at ? n + len : n), x);
// 現在的座標 → 舊座標（在插進去的路段裡就停在接縫）
export const toOld = (x: number) => {
  let off = 0;
  for (const [at, len] of INSERT) {
    if (x < at + off) break;
    if (x < at + off + len) return at;
    off += len;
  }
  return x - off;
};
// 遠景在新路段裡走慢一點，才不會走到圖的邊緣
export const toFar = (x: number) => {
  const o = toOld(x);
  return o + (x - o) * 0.5;
};
