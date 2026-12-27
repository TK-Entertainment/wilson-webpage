// 車廂：Blender 打好光的兩張圖（scripts/blog-cabin），一張是桌燈、一張是窗外的光。
// 窗外的光染成風景的顏色再疊上桌燈，窗戶挖空讓後面的風景露出來。
import { clamp, mix } from "@/components/home/rail/paint";

const DIR = "/img/blog-cabin";
export const TEAS = 8;
// 各部位在圖上的位置（0–1），cabin.py 算圖時會印出來（POS）
export const POS = {
  d: { cup: [0.30824, 0.69713, 0.06157, 0.10952], steam: [0.33734, 0.70929] },
  m: { cup: [0.51528, 0.75226, 0.10694, 0.12436], steam: [0.56011, 0.7656] },
} as const;
export type View = keyof typeof POS;

const load = async (name: string) => {
  const im = new Image();
  im.src = `${DIR}/${name}.webp`;
  await im.decode();
  return im;
};

// 沿線的光：[位置, 窗外照進來的顏色, 桌燈多亮]
const LIGHT: [number, string, number][] = [
  [0, "#2c3f86", 0.95], [0.4, "#2c3f86", 0.95], [0.55, "#fff0d6", 0.5], [1, "#fff0d2", 0.5], [1.5, "#ffe6bd", 0.5], [2, "#f3cd9a", 0.55],
  [2.45, "#b9cfc4", 0.65], [2.8, "#3f9fae", 0.8], [3.2, "#3793ab", 0.85], [3.6, "#ffd3a0", 0.55], [4, "#ffb984", 0.55], [4.5, "#ffb183", 0.6], [4.8, "#b4503a", 0.85], [5, "#a8462f", 0.9],
];
export function lightAt(u: number): [string, number] {
  const i = Math.max(1, LIGHT.findIndex(([x]) => x >= u));
  const [a, b] = [LIGHT[i - 1], LIGHT[i]];
  const t = clamp((u - a[0]) / (b[0] - a[0]));
  return [mix(a[1], b[1], t), a[2] + (b[2] - a[2]) * t];
}

// 窗外的風景也淡淡染上同一道光，裡外才像同一個時間；暗的地方不染，免得星星看不見
export function glassAt(u: number) {
  const [col, warm] = lightAt(Math.round(u * 50) / 50);
  const dark = clamp((warm - 0.5) * 2);
  return { dark: dark.toFixed(2), glass: mix("#ffffff", col, 0.7 * (1 - dark)) };
}

export async function loadRoom(v: View) {
  const [lamp, win, mask, lampTea, winTea] = await Promise.all([`${v}-lamp`, `${v}-window`, `${v}-mask`, `${v}-lamp-tea`, `${v}-window-tea`].map(load));
  const W = lamp.naturalWidth;
  const H = lamp.naturalHeight;
  const layer = (im: HTMLImageElement) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d")!;
    x.drawImage(im, 0, 0);
    return x;
  };
  const [L, D] = [layer(lamp), layer(win)];
  const [cx, cy, cw, ch] = POS[v].cup;
  let tea = -1;
  let last = "";
  return {
    W,
    H,
    // level：剩幾分茶（0–1）。顏色和茶都沒變就不用重畫
    draw(o: CanvasRenderingContext2D, u: number, level: number) {
      const n = Math.round((1 - clamp(level)) * (TEAS - 1));
      if (n !== tea) {
        tea = n;
        for (const [x, im] of [[L, lampTea], [D, winTea]] as const) {
          const w = im.naturalWidth / TEAS;
          x.drawImage(im, n * w, 0, w, im.naturalHeight, Math.floor(cx * W), Math.floor(cy * H), Math.round(cw * W), Math.round(ch * H));
        }
      }
      const [col, warm] = lightAt(Math.round(u * 50) / 50);
      const key = `${col}${warm.toFixed(2)}${n}`;
      if (key === last) return;
      last = key;
      o.globalCompositeOperation = "source-over";
      o.globalAlpha = 1;
      o.drawImage(D.canvas, 0, 0);
      o.globalCompositeOperation = "multiply";
      o.fillStyle = col;
      o.fillRect(0, 0, W, H);
      o.globalCompositeOperation = "lighter";
      o.globalAlpha = warm;
      o.drawImage(L.canvas, 0, 0);
      o.globalAlpha = 1;
      o.globalCompositeOperation = "destination-in";
      o.drawImage(mask, 0, 0);
    },
  };
}

// 茶的熱氣：一團團很淡的霧往上飄
export function drawSteam(o: CanvasRenderingContext2D, W: number, H: number, T: number, level: number) {
  o.clearRect(0, 0, W, H);
  if (level < 0.06) return;
  for (let i = 0; i < 26; i++) {
    const p = (T * 0.11 + i / 26) % 1;
    const x = W / 2 + Math.sin(p * 5.2 + T * 0.5) * W * 0.13 * p + Math.sin(i * 2.4 + T * 0.3) * W * 0.05;
    const y = H * (1 - p);
    const r = W * (0.07 + p * 0.17);
    const a = 0.11 * Math.sin(Math.PI * Math.min(1, p * 1.15)) * clamp(level * 1.6);
    const g = o.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,246,230,${Math.max(0, a).toFixed(3)})`);
    g.addColorStop(1, "rgba(255,246,230,0)");
    o.fillStyle = g;
    o.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
