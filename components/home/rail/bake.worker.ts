// 背景畫風景：收到「哪一層、哪一塊」，畫好把圖傳回去
import { bakeTile } from "./paint";
import { painters, type LayerName } from "./layers";

export type Job = { gen: number; roof: number; name: LayerName; lv: number; q: number; i: number; j: number };
let roof = NaN;
let set: ReturnType<typeof painters>;
const me = self as unknown as { onmessage: (e: MessageEvent<Job>) => void; postMessage: (m: unknown, t: Transferable[]) => void };
me.onmessage = ({ data: d }) => {
  if (d.roof !== roof) set = painters((roof = d.roof));
  const c = bakeTile(set[d.name], d.q, d.i, d.j) as unknown as OffscreenCanvas;
  const bmp = c.transferToImageBitmap();
  me.postMessage({ ...d, bmp }, [bmp]);
};
