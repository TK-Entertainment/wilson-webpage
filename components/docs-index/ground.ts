// 平交道的景：遠山、鐵軌、馬路。警示燈和柵欄會動，另外放在 Crossing.tsx
import { Brush, canvasOf, ctxOf, land, type Pt, poly, rgba, rng } from "@/components/home/rail/paint";

/** rail：鐵軌離底部多高；x：馬路中心 */
export function paintGround(c: HTMLCanvasElement, x: number, rail: number, q: number) {
  const [w, h] = [c.clientWidth, c.clientHeight];
  c.width = Math.round(w * q);
  c.height = Math.round(h * q);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, q, 0, 0);
  const b = new Brush(g, c.width, c.height, q, canvasOf(1, 1));
  const y = h - rail;
  const hill = (base: number, amp: number, seed: number) => {
    const pts: Pt[] = [];
    for (let X = -60; X <= w + 160; X += 90) pts.push([X, y - base - amp * (0.5 + 0.5 * Math.sin(X / 210 + seed) * Math.cos(X / 370 + seed * 2))]);
    return land(pts, y + 2);
  };
  // 遠山淡淡的，字才讀得清楚
  const far = hill(20, h * 0.24, 1.3);
  b.fill(far, "#b9cbc2");
  b.shade(far, b.grad([0, y - h * 0.3], [0, y], [[0, rgba("#7fa3a0", 0.55)], [1, rgba("#7fa3a0", 0)]]));
  const near = hill(5, h * 0.11, 4.1);
  b.fill(near, "#93b0a0");
  b.shade(near, b.grad([0, y - h * 0.16], [0, y], [[0, rgba("#4f7f78", 0.65)], [1, rgba("#4f7f78", 0.05)]]));
  // 草地、碎石路基
  const grass = poly([[0, y - 5], [w, y - 5], [w, h], [0, h]]);
  b.fill(grass, "#7d9a78");
  b.shade(grass, b.grad([0, y], [0, h], [[0, rgba("#2f5650", 0.2)], [1, rgba("#2f5650", 0.75)]]));
  const bed = poly([[0, y - 1], [w, y - 1], [w, y + 9], [0, y + 9]]);
  b.fill(bed, "#a49a8c");
  b.shade(bed, b.grad([0, y], [0, y + 9], [[0, rgba("#3a3440", 0.2)], [1, rgba("#3a3440", 0.85)]]));
  // 馬路從山那邊過來，越近越寬
  const road = poly([[x - 26, y - 14], [x + 26, y - 14], [x + 66, h], [x - 66, h]]);
  b.fill(road, "#6b7080");
  b.shade(road, b.grad([0, y], [0, h], [[0, rgba("#23283a", 0.15)], [1, rgba("#23283a", 0.7)]]));
  b.fill(poly([[x - 1.5, y + 11], [x + 1.5, y + 11], [x + 2.5, h], [x - 2.5, h]]), "#f4ead2");
  const r = rng(9);
  g.fillStyle = "#4c4038";
  for (let X = 4; X < w; X += 13) if (Math.abs(X - x) > 46) g.fillRect(X, y + 2, 7, 3);
  for (let i = 0; i < w / 9; i++) {
    const X = r() * w;
    if (Math.abs(X - x) < 70) continue;
    const Y = y + 13 + r() * (rail - 14);
    b.line(new Path2D(`M${X - 2} ${Y - 5}L${X} ${Y}L${X + 3} ${Y - 6}`), rgba(i % 3 ? "#3f6a5c" : "#c9cf9a", 0.8), 1.2);
  }
  g.fillStyle = "#e8e4dc";
  g.fillRect(0, y, w, 1.6);
  g.fillStyle = "#4a4654";
  g.fillRect(0, y + 1.6, w, 1.4);
  b.film(0.8);
}
