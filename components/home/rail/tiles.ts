// 風景的塊：缺的就排隊請背景畫，還沒好先用低解析度的頂著，畫面永遠不等人
import { type Ctx, N, bakeTile } from "./paint";
import { BOX, type LayerName, painters } from "./layers";
import type { Job } from "./bake.worker";

type Pic = ImageBitmap | HTMLCanvasElement;
type Tile = { pic: Pic | null; used: number };
const COARSE = 5; // 低解析度是幾分之一

export class Tiles {
  map = new Map<string, Tile>();
  queue: (Job & { key: string })[] = [];
  busy = 0;
  gen = 0;
  q = 1;
  roof = 0;
  missing = 0;
  workers: Worker[] = [];
  local: ReturnType<typeof painters> | null = null;
  onTile?: () => void;

  constructor() {
    if (typeof OffscreenCanvas !== "undefined" && typeof Worker !== "undefined") {
      const n = (navigator.hardwareConcurrency || 4) > 4 ? 3 : 2;
      try {
        for (let k = 0; k < n; k++) {
          const w = new Worker(new URL("./bake.worker.ts", import.meta.url));
          w.onmessage = ({ data }) => this.arrive(data, w);
          w.onerror = () => this.giveUp();
          this.workers.push(w);
          this.idle.push(w);
        }
      } catch {
        this.giveUp();
      }
    }
  }
  idle: Worker[] = [];
  // 背景執行緒不能用（舊瀏覽器）：改在網頁裡一格畫一點
  private giveUp() {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
    this.idle = [];
    this.map.forEach((t, k) => !t.pic && this.map.delete(k));
  }
  reset(q: number, roof: number) {
    this.gen++;
    this.q = q;
    this.roof = roof;
    this.local = null;
    this.queue = [];
    this.map.forEach((t) => this.drop(t));
    this.map.clear();
  }
  private drop(t: Tile) {
    if (t.pic && "close" in t.pic) t.pic.close();
    else if (t.pic) (t.pic as HTMLCanvasElement).width = 0;
  }
  destroy() {
    this.reset(1, 0);
    this.workers.forEach((w) => w.terminate());
  }

  private ask(name: LayerName, lv: number, i: number, j: number, now: number) {
    const key = `${name}/${lv}/${i}/${j}`;
    const t = this.map.get(key);
    if (t) {
      t.used = now;
      return t;
    }
    const job = { key, gen: this.gen, roof: this.roof, name, lv, q: this.q / (lv ? COARSE : 1), i, j };
    this.queue.push(job);
    return null;
  }
  private arrive(d: Job & { bmp: ImageBitmap }, w: Worker) {
    this.idle.push(w);
    const t = this.map.get(`${d.name}/${d.lv}/${d.i}/${d.j}`);
    if (d.gen !== this.gen || !t) d.bmp.close();
    else {
      t.pic = d.bmp;
      this.onTile?.();
    }
  }
  // 每一格的最後叫一次：把這一格排的隊送出去，沒送完的下一格重排（所以永遠先畫最需要的）
  flush(now: number) {
    const local = !this.workers.length;
    const t0 = performance.now();
    for (const { key, ...job } of this.queue) {
      if (this.map.has(key)) continue;
      if (local) {
        if (performance.now() - t0 > 5) break;
        this.local ??= painters(this.roof);
        this.map.set(key, { pic: bakeTile(this.local[job.name], job.q, job.i, job.j), used: now });
        this.onTile?.();
      } else {
        const w = this.idle.pop();
        if (!w) break;
        this.map.set(key, { pic: null, used: now });
        w.postMessage(job);
      }
    }
    this.queue.length = 0;
  }
  private span(name: LayerName, q: number, vx: number, vy: number, vw: number, vh: number) {
    const b = BOX[name];
    const T = N / q;
    return [
      Math.floor(Math.max(vx, b.x0) / T), Math.ceil(Math.min(vx + vw, b.x1) / T),
      Math.floor(Math.max(vy, b.y0) / T), Math.ceil(Math.min(vy + vh, b.y1) / T),
    ];
  }
  // 先排進隊伍，不貼
  want(name: LayerName, lv: number, vx: number, vy: number, vw: number, vh: number, now: number) {
    const [a, b, c, d] = this.span(name, this.q / (lv ? COARSE : 1), vx, vy, vw, vh);
    for (let j = c; j < d; j++) for (let i = a; i < b; i++) this.ask(name, lv, i, j, now);
  }
  // ox、oy＝這一層原點在畫布上的像素
  put(o: Ctx, name: LayerName, ox: number, oy: number, w: number, h: number, now: number) {
    const X = Math.round(ox);
    const Y = Math.round(oy);
    const { q } = this;
    const [a, b, c, d] = this.span(name, q, -X / q, -Y / q, w / q, h / q);
    o.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = c; j < d; j++)
      for (let i = a; i < b; i++) {
        const t = this.ask(name, 0, i, j, now);
        if (t?.pic) {
          o.drawImage(t.pic, X + i * N, Y + j * N);
          continue;
        }
        this.missing++;
        const I = Math.floor(i / COARSE);
        const J = Math.floor(j / COARSE);
        const r = this.ask(name, 1, I, J, now);
        if (!r?.pic) continue;
        const s = N / COARSE;
        o.drawImage(r.pic, (i - I * COARSE) * s, (j - J * COARSE) * s, s, s, X + i * N, Y + j * N, N, N);
      }
  }
  // 太久沒看到的丟掉，低解析度的都留著
  sweep(now: number, age: number) {
    this.map.forEach((t, k) => {
      if (t.pic && now - t.used > age && k.split("/")[1] === "0") {
        this.drop(t);
        this.map.delete(k);
      }
    });
  }
}
