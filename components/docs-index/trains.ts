// 平交道上經過的火車。單位跟首頁的火車一樣：車頂約 -152，鐵軌在 0；每節畫在自己的中心，車頭朝右。
import { type Brush, type Pt, blob, canvasOf, ctxOf, Brush as B, poly, rgba, rng } from "@/components/home/rail/paint";
import { CAR, train } from "@/components/home/rail/scenes";

type Unit = { len: number; draw: (b: Brush) => void };
/** v：每秒跑幾個畫面寬的比例基準（px/s，桌機）；cars 從車頭往後排 */
export type Kind = { name: string; v: number; gap?: number; cars: Unit[]; smoke?: number };

const box = (x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
const disc = (x: number, y: number, r: number) => {
  const p = new Path2D();
  p.arc(x, y, r, 0, 7);
  return p;
};
export const wheels = (b: Brush, xs: number[], r = 14, c = "#59648a") =>
  xs.forEach((x) => {
    b.fill(disc(x, -r + 2, r), "#0d1429");
    b.fill(disc(x, -r + 2, r * 0.38), c);
  });
export const frame = (b: Brush, L: number, y = -32, c = "#131b38") => b.fill(poly([[-L / 2 + 14, y], [L / 2 - 14, y], [L / 2 - 24, -11], [-L / 2 + 24, -11]]), c);
const band = (b: Brush, body: Path2D, y0: number, y1: number, c: string) => {
  b.c.save();
  b.c.clip(body);
  b.c.fillStyle = c;
  b.c.fillRect(-600, y0, 1200, y1 - y0);
  b.c.restore();
};
// 上面亮、下面用顆粒壓暗
const form = (b: Brush, body: Path2D, top: number, bottom: number, dark = "#1a1c30", a = 0.6) => {
  b.shade(body, b.grad([0, top], [0, top + 22], [[0, rgba("#ffffff", 0.55)], [1, rgba("#ffffff", 0)]]));
  b.shade(body, b.grad([0, (top + bottom) / 2], [0, bottom], [[0, rgba(dark, 0)], [1, rgba(dark, a)]]));
};
const panes = (b: Brush, x0: number, x1: number, n: number, y: number, h: number, gap = 10, r = 4, glass = "#4d6c86") => {
  const s = (x1 - x0 + gap) / n;
  for (let i = 0; i < n; i++) {
    const g = box(x0 + i * s, y, s - gap, h, r);
    b.fill(g, glass);
    b.shade(g, b.grad([0, y], [0, y + h], [[0, rgba("#ffffff", 0.45)], [1, rgba("#ffffff", 0)]]));
  }
};
const lamp = (b: Brush, x: number, y: number, r = 7) => {
  b.shade(disc(x, y, r * 4), b.rad([x, y], r * 4, [[0, rgba("#fff0bd", 0.8)], [1, rgba("#fff0bd", 0)]]));
  b.fill(disc(x, y, r), "#fff3cf");
};

/* ── 首頁那列 ── */
const home = (kind: "car" | "head"): Unit => ({ len: kind === "head" ? CAR + 8 : CAR, draw: (b) => train(kind, false)(b, { x: 0, y: 0, w: 0, h: 0 }) });

/* ── 柴電機車：橘色車身、白腰帶 ── */
export const diesel = (c: string, belt: string): Unit => ({
  len: 330,
  draw: (b) => {
    frame(b, 330, -34);
    wheels(b, [-122, -88, -54, 54, 88, 122]);
    const low = box(-160, -112, 320, 82, [8, 14, 4, 4]);
    const cab = box(38, -152, 76, 122, [10, 10, 0, 0]);
    b.fill(low, c);
    b.fill(cab, c);
    band(b, low, -66, -50, belt);
    band(b, cab, -66, -50, belt);
    form(b, low, -112, -30, "#4a1408");
    b.shade(cab, b.grad([38, 0], [114, 0], [[0, rgba("#4a1408", 0.5)], [0.5, rgba("#4a1408", 0)]]));
    b.fill(box(48, -140, 24, 34, 4), "#27324f");
    b.fill(box(80, -140, 24, 34, 4), "#6d8ca3");
    for (let i = 0; i < 9; i++) b.fill(box(-146 + i * 18, -100, 9, 26, 2), rgba("#3c1209", 0.55));
    b.fill(box(-92, -122, 44, 12, 3), "#3a2a2a");
    b.line(box(-160, -34, 320, 4), "#f1e6c8", 3);
    lamp(b, 154, -94);
  },
});
/* ── 普快：深藍車廂、一排可以打開的窗 ── */
const coach = (c: string, belt: string, dark: string): Unit => ({
  len: 400,
  draw: (b) => {
    frame(b, 400);
    wheels(b, [-150, -114, 114, 150]);
    const body = box(-198, -142, 396, 114, [14, 14, 3, 3]);
    b.fill(body, c);
    band(b, body, -150, -130, "#8d929d");
    band(b, body, -72, -64, belt);
    form(b, body, -142, -28, dark);
    [-190, 164].forEach((x) => {
      b.fill(box(x, -122, 26, 90, 3), rgba(dark, 0.55));
      b.fill(box(x + 5, -116, 16, 34, 3), "#6d8ca3");
    });
    panes(b, -150, 150, 9, -120, 38, 9, 3);
    for (let i = 0; i < 9; i++) b.fill(box(-150 + i * 34.3, -102, 25, 3), "#e7e2d2");
  },
});
/* ── 區間車：不鏽鋼車身、鮮黃車門 ── */
const metro = (kind: "head" | "car"): Unit => ({
  len: 420,
  draw: (b) => {
    frame(b, 420);
    wheels(b, [-160, -124, 124, 160]);
    const body = box(-208, -146, 416, 120, kind === "head" ? [10, 46, 14, 3] : [10, 10, 3, 3]);
    b.fill(body, "#cfd6da");
    band(b, body, -50, -40, "#2d6fa8");
    form(b, body, -146, -26, "#39465c", 0.7);
    for (let y = -74; y < -52; y += 6) b.fill(box(-206, y, 380, 1.5), rgba("#6d7c8c", 0.5));
    [-132, -8, 116].forEach((x) => {
      const d = box(x - 25, -128, 50, 100, 3);
      b.fill(d, "#f2c230");
      b.shade(d, b.grad([0, -80], [0, -28], [[0, rgba("#8f5a10", 0)], [1, rgba("#8f5a10", 0.6)]]));
      b.fill(box(x - 19, -120, 16, 40, 3), "#3d5a74");
      b.fill(box(x + 3, -120, 16, 40, 3), "#3d5a74");
      b.fill(box(x - 1, -128, 2, 100), "#8f6a18");
    });
    panes(b, -96, -44, 1, -118, 38);
    panes(b, 28, 80, 1, -118, 38);
    panes(b, -200, -168, 1, -118, 38);
    if (kind === "head") {
      const g = poly([[156, -128], [180, -128], [204, -96], [207, -78], [156, -78]]);
      b.fill(g, "#17233f");
      b.shade(g, b.grad([156, -128], [200, -80], [[0, rgba("#8fb0c6", 0.8)], [0.6, rgba("#8fb0c6", 0)]]));
      b.fill(box(148, -40, 62, 12), "#f2c230");
      lamp(b, 202, -58, 6);
    } else {
      b.fill(box(150, -118, 48, 38, 4), "#4d6c86");
    }
  },
});
/* ── 紅白傾斜式列車 ── */
const tilt = (kind: "head" | "car"): Unit => ({
  len: 430,
  draw: (b) => {
    frame(b, 420);
    wheels(b, kind === "head" ? [-152, -114, 60, 98] : [-152, -114, 114, 152]);
    let body = box(-213, -146, 426, 120, 10);
    if (kind === "head") {
      body = new Path2D("M-206 -146H20C96 -146 150 -116 196 -74C216 -56 214 -26 180 -26H-206Q-213 -26 -213 -34V-138Q-213 -146 -206 -146Z");
    }
    b.fill(body, "#f7f3ea");
    b.c.save();
    b.c.clip(body);
    // 紅色從車頭往後掃，越後面越細
    b.fill(kind === "head" ? new Path2D("M220 -150L30 -150C10 -110 -80 -66 -220 -58V-20H220Z") : poly([[-220, -58], [220, -58], [220, -20], [-220, -20]]), "#c93430");
    b.fill(box(-220, -34, 440, 10), "#5e6472");
    b.c.restore();
    form(b, body, -146, -26, "#4b1220", 0.5);
    b.fill(box(-190, -124, kind === "head" ? 200 : 380, 40, 18), "#1b2238");
    panes(b, -180, kind === "head" ? 0 : 180, kind === "head" ? 4 : 8, -117, 26, 8, 6, "#5d7a92");
    if (kind === "head") {
      const g = new Path2D("M66 -130C112 -120 146 -98 170 -76L96 -84Q74 -88 66 -130Z");
      b.fill(g, "#141a30");
      b.shade(g, b.grad([70, -130], [150, -80], [[0, rgba("#9dbbd0", 0.9)], [0.7, rgba("#9dbbd0", 0)]]));
      lamp(b, 188, -54, 6);
    }
  },
});
/* ── 蒸汽火車 ── */
const steam: Unit = {
  len: 330,
  draw: (b) => {
    b.fill(box(-150, -44, 296, 18, 3), "#1a1d28");
    const boiler = box(-60, -116, 196, 66, [6, 20, 14, 4]);
    b.fill(boiler, "#2b303c");
    b.shade(boiler, b.grad([0, -116], [0, -50], [[0, rgba("#9fb0c4", 0.1)], [0.22, rgba("#b9c8d8", 0.85)], [0.45, rgba("#9fb0c4", 0)], [0.6, rgba("#05070e", 0)], [1, rgba("#05070e", 0.9)]]));
    [-22, 28, 78].forEach((x) => b.fill(box(x, -117, 5, 68), "#c99a45"));
    const cab = box(-156, -148, 98, 112, [6, 6, 0, 0]);
    b.fill(cab, "#2b303c");
    form(b, cab, -140, -36, "#05070e", 0.8);
    b.fill(box(-164, -154, 114, 10, 5), "#14161f");
    b.fill(box(-140, -132, 28, 34, 3), "#e9b566");
    b.fill(box(-102, -132, 28, 34, 3), "#e9b566");
    b.fill(poly([[92, -112], [120, -112], [126, -156], [86, -156]]), "#1d212c");
    b.fill(box(82, -162, 48, 9, 3), "#c99a45");
    b.fill(blob([[24, -112], [30, -136], [48, -142], [64, -136], [70, -112]]), "#3a404e");
    b.fill(blob([[-34, -112], [-30, -128], [-16, -133], [-4, -128], [0, -112]]), "#c99a45");
    b.fill(box(96, -48, 48, 26, 4), "#3a404e");
    b.fill(poly([[142, -34], [170, -4], [138, -4]]), "#b2342c");
    [-108, -44, 20].forEach((x) => {
      b.fill(disc(x, -27, 28), "#10131c");
      b.line(disc(x, -27, 23), "#b2342c", 5);
      const s = new Path2D();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4 + 0.3;
        s.moveTo(x - Math.cos(a) * 22, -27 - Math.sin(a) * 22);
        s.lineTo(x + Math.cos(a) * 22, -27 + Math.sin(a) * 22);
      }
      b.line(s, "#b2342c", 3);
    });
    wheels(b, [82, 122], 14, "#b2342c");
    b.line(poly([[-108, -20], [20, -20], [112, -34]]), "#c9ced6", 5);
    lamp(b, 138, -98, 8);
  },
};
const tender: Unit = {
  len: 180,
  draw: (b) => {
    b.fill(blob([[-74, -96], [-50, -122], [-14, -114], [18, -128], [52, -112], [74, -96]]), "#12141b");
    const t = box(-84, -104, 168, 74, 4);
    b.fill(t, "#2b303c");
    form(b, t, -104, -30, "#05070e", 0.8);
    b.fill(box(-84, -76, 168, 4), "#c99a45");
    b.fill(box(-78, -32, 156, 16, 3), "#14161f");
    wheels(b, [-56, -18, 20, 58], 14, "#b2342c");
  },
};
/* ── 貨車：載石頭 ── */
const hopper = (c: string, dark: string, rock: string[], seed: number): Unit => ({
  len: 270,
  draw: (b) => {
    const r = rng(seed);
    for (let i = 0; i < 26; i++) {
      const x = -108 + r() * 216;
      const top = -100 - 30 * Math.cos((x / 116) * 1.45);
      const s = 13 + r() * 12;
      const n = 6;
      const p: Pt[] = Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * 6.28 + i) * s * (0.75 + r() * 0.35), top + 10 + Math.sin((k / n) * 6.28 + i) * s * 0.8]);
      b.fill(poly(p), rock[i % rock.length]);
      b.shade(poly(p), b.grad([x - s, top], [x + s, top + 24], [[0, rgba("#ffffff", 0.35)], [0.4, rgba("#ffffff", 0)]]));
      b.shade(poly(p), b.grad([x - s, top], [x + s, top + 24], [[0.5, rgba("#17131c", 0)], [1, rgba("#17131c", 0.6)]]));
    }
    frame(b, 262, -36);
    wheels(b, [-96, -64, 64, 96]);
    const t = poly([[-130, -104], [130, -104], [112, -32], [-112, -32]]);
    b.fill(t, c);
    form(b, t, -104, -32, dark, 0.75);
    b.fill(box(-133, -108, 266, 9, 3), dark);
    for (let i = -2; i <= 2; i++) b.fill(poly([[i * 48 - 4, -100], [i * 48 + 4, -100], [i * 43 + 4, -34], [i * 43 - 4, -34]]), rgba(dark, 0.6));
  },
});
const tank = (c: string, dark: string): Unit => ({
  len: 290,
  draw: (b) => {
    frame(b, 282, -38);
    wheels(b, [-104, -72, 72, 104]);
    b.fill(box(-22, -140, 44, 18, 5), dark);
    const t = box(-134, -126, 268, 86, 40);
    b.fill(t, c);
    b.shade(t, b.grad([0, -126], [0, -40], [[0.05, rgba("#ffffff", 0)], [0.2, rgba("#ffffff", 0.8)], [0.4, rgba("#ffffff", 0)], [0.5, rgba(dark, 0)], [1, rgba(dark, 0.85)]]));
    [-78, 72].forEach((x) => b.fill(box(x, -126, 7, 86), dark));
  },
});
/* ── 森林小火車：紅色、矮矮的 ── */
const forest = (kind: "head" | "car"): Unit => ({
  len: kind === "head" ? 250 : 270,
  draw: (b) => {
    const L = kind === "head" ? 244 : 262;
    frame(b, L, -30);
    wheels(b, [-L / 2 + 40, -L / 2 + 66, L / 2 - 66, L / 2 - 40], 12);
    if (kind === "head") {
      const hood = box(-20, -90, 140, 62, [4, 12, 4, 4]);
      const cab = box(-120, -126, 106, 98, [8, 8, 0, 0]);
      for (const p of [hood, cab]) {
        b.fill(p, "#c23a2b");
        band(b, p, -58, -50, "#f4ead2");
        form(b, p, -120, -28, "#4d0f10");
      }
      b.fill(box(-128, -132, 122, 9, 4), "#f4ead2");
      panes(b, -108, -26, 2, -114, 36, 10, 4);
      for (let i = 0; i < 5; i++) b.fill(box(6 + i * 18, -80, 9, 16, 2), rgba("#4d0f10", 0.6));
      lamp(b, 114, -74);
      return;
    }
    const body = box(-L / 2, -120, L, 92, [10, 10, 3, 3]);
    b.fill(body, "#c23a2b");
    band(b, body, -98, -56, "#f4ead2");
    form(b, body, -120, -28, "#4d0f10");
    b.fill(box(-L / 2 - 5, -126, L + 10, 9, 4), "#6b7a6a");
    panes(b, -106, 106, 5, -94, 34, 12, 4);
  },
});
/* ── 工程車：一節，黃色，帶吊臂 ── */
const works: Unit = {
  len: 400,
  draw: (b) => {
    frame(b, 396, -36);
    wheels(b, [-150, -112, 112, 150]);
    const deck = box(-196, -52, 392, 20, 3);
    b.fill(deck, "#f0b429");
    for (let x = -190; x < 190; x += 32) b.fill(poly([[x, -52], [x + 15, -52], [x + 5, -32], [x - 10, -32]]), "#23283a");
    const cab = box(70, -140, 112, 90, [8, 18, 0, 0]);
    b.fill(cab, "#f0b429");
    form(b, cab, -140, -50, "#7a3f08");
    panes(b, 82, 172, 2, -128, 36, 8, 4);
    b.line(poly([[-40, -60], [-150, -148], [24, -92], [-40, -60]]), "#d9771f", 9);
    b.fill(box(-62, -72, 44, 22, 4), "#23283a");
    b.fill(disc(-150, -148, 8), "#23283a");
    b.line(poly([[-150, -146], [-150, -104]]), "#23283a", 3);
    // 吊著一段鋼軌
    b.fill(box(-190, -104, 80, 8, 2), "#8b93a3");
    b.fill(box(112, -152, 16, 13, [6, 6, 0, 0]), "#ff7a2f");
    lamp(b, 180, -66, 6);
  },
};

const sand = ["#c9a26c", "#e0c391", "#a97e50"];
const coal = ["#3c4150", "#565d6e", "#2a2e3a"];
const ore = ["#a94f3a", "#c97a52", "#7c3a34"];
const blue = coach("#2a4f92", "#f1e6c8", "#0c1c44");
const old = coach("#7b4a2c", "#e0b366", "#2a120a");
export const KINDS: Kind[] = [
  { name: "首頁那列", v: 430, gap: 6, cars: [home("head"), home("car"), home("car")] },
  { name: "藍色普快", v: 270, gap: 8, cars: [diesel("#e2672a", "#f6ecd6"), blue, blue, blue] },
  { name: "區間車", v: 330, gap: 5, cars: [metro("head"), metro("car"), metro("car")] },
  { name: "蒸汽火車", v: 210, gap: 8, smoke: 108, cars: [steam, tender, old, old] },
  { name: "紅白特快", v: 520, gap: 5, cars: [tilt("head"), tilt("car"), tilt("car"), tilt("car")] },
  { name: "載石頭的貨車", v: 200, gap: 10, cars: [diesel("#2f6f63", "#f0c64a"), hopper("#8f4a35", "#38150f", sand, 3), tank("#d8d4c6", "#4a4f5c"), hopper("#4c6076", "#17212f", coal, 8), hopper("#8f4a35", "#38150f", ore, 21)] },
  { name: "森林小火車", v: 180, gap: 8, cars: [forest("head"), forest("car"), forest("car"), forest("car")] },
  { name: "工程車", v: 170, cars: [works] },
];

export const TALL = 260; // 含煙的高度
/** 畫一整列，回傳寬度（px） */
export function paintTrain(c: HTMLCanvasElement, kind: Kind, k: number, q: number) {
  const gap = kind.gap ?? 0;
  const len = kind.cars.reduce((s, u) => s + u.len, 0) + gap * (kind.cars.length - 1) + 40;
  c.width = Math.ceil(len * k * q);
  c.height = Math.ceil(TALL * k * q);
  const g = ctxOf(c);
  const b = new B(g, c.width, c.height, k * q, canvasOf(1, 1));
  let x = len - 20;
  let hook = 0;
  const at = (X: number) => g.setTransform(k * q, 0, 0, k * q, X * k * q, c.height - 2 * q);
  kind.cars.forEach((u, i) => {
    x -= u.len / 2;
    at(x);
    if (i) b.fill(box(u.len / 2 - 30, -30, gap + 60, 7), "#0d1429");
    u.draw(b);
    if (!i) hook = x;
    x -= u.len / 2 + gap;
  });
  if (kind.smoke) {
    // 煙往後拖，越後面越大越淡
    at(hook + kind.smoke);
    const r = rng(5);
    for (let i = 46; i >= 0; i--) {
      const t = i / 46;
      const s = 17 + t * 34;
      const X = -(t ** 1.25) * 720 + (r() - 0.5) * 16;
      const Y = -176 - Math.min(1, t * 2.4) * 26 + (r() - 0.5) * (10 + t * 22);
      const a = (1 - t) ** 0.8;
      b.fill(disc(X, Y, s * 0.82), rgba("#f6efe2", 0.34 * a));
      b.shade(disc(X, Y, s), b.rad([X - s * 0.25, Y - s * 0.35], s, [[0, rgba("#fffdf6", 0.95 * a)], [0.6, rgba("#e6ddd0", 0.55 * a)], [1, rgba("#b9b4b0", 0)]]));
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  b.film(0.8);
  return len * k;
}
