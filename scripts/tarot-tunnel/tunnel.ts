// 坐車去抽牌的隧道：一座山的剖面，中間一條隧道。單位和首頁的鐵路一樣（一節車廂 430）
// tile 可以左右無限接；edge 是山的右邊緣（左邊緣用鏡射）；train 是往左開的夜車
import { Brush, canvasOf, ctxOf, land, mix, poly, rgba, rng, type Pt } from "../../components/home/rail/paint";
import { train } from "../../components/home/rail/scenes";

const T = 1200;
const E = 420;
const H = 1920;
const F = 1200; // 軌道面
const TOP = F - 236;
const TAU = Math.PI * 2;
const wave = (x: number, k: number, s: number) => Math.sin((x / T) * TAU + s) * 24 + Math.sin((x / T) * TAU * 2 + s * 1.7) * 13 * k;

function rock(b: Brush, x0: number, x1: number) {
  const cs = ["#2b2f63", "#3a3a70", "#4c4478", "#343868", "#5a4d7e", "#3f3f74", "#2d3266", "#463f72", "#30366a", "#3b3b70", "#272b5c", "#343664"];
  b.fill(poly([[x0, 0], [x1, 0], [x1, H], [x0, H]]), cs[0]);
  let y = -20;
  cs.forEach((c, i) => {
    const pts: Pt[] = [];
    for (let x = x0 - 40; x <= x1 + 40; x += 40) pts.push([x, y + wave(x, 1, i * 0.35)]);
    const p = land(pts, H + 40);
    b.fill(p, c);
    b.shade(p, b.grad([0, y], [0, y + 150], [[0, rgba(mix(c, "#b9a6c8", 0.5), 0.42)], [0.3, rgba(c, 0)], [1, rgba("#10143a", 0.5)]]));
    y += 128 + ((i * 53) % 74);
  });
  // 菊石和貝殼化石；位置只放在中間，接縫才不會切到
  if (x0 > -1) {
    for (const [cx, cy, q] of [[260, 330, 44], [840, 700, 60], [980, 1560, 50], [380, 1440, 38], [620, 160, 34]]) {
      const p = new Path2D();
      for (let a = 0; a < 15; a += 0.2) p[a ? "lineTo" : "moveTo"](cx + Math.cos(a) * q * (1 - a * 0.06), cy + Math.sin(a) * q * (1 - a * 0.06));
      b.line(p, "rgba(222,204,214,.5)", q * 0.13);
    }
    const r = rng(4);
    for (let i = 0; i < 46; i++) {
      const x = 60 + r() * (T - 120);
      const yy = r() * H;
      const s = 7 + r() * 15;
      b.fill(poly([[x, yy], [x + s, yy - s * 0.4], [x + s * 1.7, yy + s * 0.2], [x + s, yy + s * 0.7]]), rgba("#c9b6cc", 0.14));
    }
  }
}
function bore(b: Brush, x0: number, x1: number) {
  const box = (y0: number, y1: number) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  b.fill(box(TOP - 20, F + 46), "#7d7690");
  b.shade(box(TOP - 20, TOP), b.grad([0, TOP - 20], [0, TOP], [[0, "rgba(255,240,226,.35)"], [1, "rgba(20,18,50,.4)"]]));
  b.fill(box(TOP, F + 14), b.grad([0, TOP], [0, F], [[0, "#0a0e26"], [0.55, "#161c42"], [1, "#0c1130"]]));
  b.fill(box(F, F + 14), "#464a74");
  b.fill(box(F, F + 4), "#b9bdd6");
  b.shade(box(F + 14, F + 46), b.grad([0, F + 14], [0, F + 46], [[0, "rgba(16,16,44,.75)"], [1, "rgba(16,16,44,.1)"]]));
}
function tile(b: Brush) {
  rock(b, 0, T);
  bore(b, 0, T);
  for (let x = 100; x < T; x += 200) b.fill(poly([[x - 5, TOP], [x + 5, TOP], [x + 5, F], [x - 5, F]]), "rgba(94,98,146,.4)");
  for (let x = 20; x < T; x += 40) b.fill(poly([[x, F + 6], [x + 20, F + 6], [x + 20, F + 14], [x, F + 14]]), "#23284f");
  // 一段一盞燈
  const L = poly([[T / 2 - 300, TOP], [T / 2 + 300, TOP], [T / 2 + 300, F], [T / 2 - 300, F]]);
  b.shade(L, b.rad([T / 2, TOP + 12], 290, [[0, "rgba(255,214,140,.85)"], [0.35, "rgba(255,190,110,.32)"], [1, "rgba(255,180,100,0)"]]));
  const l = new Path2D();
  l.roundRect(T / 2 - 34, TOP + 4, 68, 13, 6);
  b.fill(l, "#fff0c4");
}
function edge(b: Brush) {
  // 山坡：上面往左退、下面往右伸
  const r = rng(9);
  const side: Pt[] = [];
  for (let i = 0; i <= 13; i++) side.push([Math.min(E - 14, 60 + (i / 13) ** 0.8 * 300 + (r() - 0.5) * 44), (i / 13) * H]);
  const line = new Path2D();
  line.moveTo(-2, -2);
  line.lineTo(side[0][0], -2);
  for (let i = 1; i < side.length; i++) {
    const [ax, ay] = side[i - 1];
    const [x, y] = side[i];
    line.quadraticCurveTo(ax + 12, ay + (y - ay) * 0.4, (ax + x) / 2, (ay + y) / 2);
    line.lineTo(x, y);
  }
  line.lineTo(-2, H + 2);
  line.closePath();
  b.c.save();
  b.c.clip(line);
  rock(b, -T, E);
  bore(b, -T, E);
  b.c.restore();
  b.shade(line, b.grad([0, 0], [E, 0], [[0, "rgba(170,180,230,0)"], [1, "rgba(170,180,230,.3)"]]));
  // 洞口一圈石頭
  const at = 60 + (F / H) ** 0.8 * 300;
  for (let i = 0; i < 6; i++) b.fill(poly([[at - 34, TOP - 34 + i * 48], [at + 26 + (i % 2) * 6, TOP - 34 + i * 48], [at + 26 + (i % 2) * 6, TOP + 8 + i * 48], [at - 34, TOP + 8 + i * 48]]), "rgba(0,0,0,0)");
  const arch = new Path2D();
  arch.roundRect(at - 40, TOP - 46, 74, 46, 8);
  arch.roundRect(at - 40, F + 14, 74, 40, 8);
  b.fill(arch, "#a59cb0");
  b.shade(arch, b.grad([at - 40, 0], [at + 34, 0], [[0, "rgba(40,36,80,.55)"], [1, "rgba(255,240,226,.35)"]]));
}
const CARW = 444;
const TW = CARW * 3 + 20;
function night(b: Brush) {
  const box = { x: 0, y: 0, w: 0, h: 0 };
  [["head", -1], ["car", 1], ["head", 1]].forEach(([k, s], i) => {
    b.c.save();
    b.c.translate(i * CARW + CARW / 2 + 10, 172);
    if (i) {
      b.c.fillStyle = "#141d3f";
      b.c.fillRect(-CARW / 2 - 14, -130, 28, 92);
    }
    b.c.scale(s as number, 1);
    train(k as "car" | "head", true)(b, box);
    b.c.restore();
  });
}
export function bake(kind: string, q: number) {
  const [w, h, f] = ({ tile: [T, H, tile], edge: [E, H, edge], train: [TW, 176, night] } as const)[kind as "tile"];
  const c = canvasOf(w * q, h * q);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  f(b);
  b.film(0.8);
  return c;
}
Object.assign(globalThis, { bakeTunnel: bake });
