// 78 張牌的清單。part：back 整張景；front 只有擋在動物前面的東西（透明底）
import { Brush, canvasOf, ctxOf } from "../../components/home/rail/paint";
import * as courts from "./courts";
import { H, W } from "./kit";
import * as majors from "./majors";
import { cups, pentacles, swords, wands } from "./pips";

type Draw = (b: Brush, part: string) => void;
const CARDS: Record<string, Draw> = { ...majors, ...courts };
for (let n = 1; n <= 10; n++) {
  CARDS[`wands_${n}`] = (b) => wands(b, n);
  CARDS[`cups_${n}`] = (b) => cups(b, n);
  CARDS[`swords_${n}`] = (b) => swords(b, n);
  CARDS[`pentacles_${n}`] = (b) => pentacles(b, n);
}
export function bake(key: string, w: number, h: number, part = "back") {
  const q = w / W;
  const c = canvasOf(w, h);
  const g = ctxOf(c);
  g.setTransform(q, 0, 0, h / H, 0, 0);
  CARDS[key](new Brush(g, w, h, q, canvasOf(1, 1)), part);
  return c;
}
// 前面有東西擋住動物的牌
const fronts = ["strength", "fool", "lovers", "wheel", "temperance", "cups_knight"];
Object.assign(globalThis, { bakeCard: bake, cardKeys: Object.keys(CARDS), fronts });
