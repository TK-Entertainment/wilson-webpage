// 每一層風景的名字、畫法和範圍。網頁和背景執行緒共用
import type { Draw } from "./paint";
import * as S from "./scenes";

export type Box = { x0: number; y0: number; x1: number; y1: number };
const far = (y0: number, y1: number, x0 = -2600): Box => ({ x0, x1: 2600, y0, y1 });
const all: Box = { x0: -2600, x1: 42600, y0: -2600, y1: 2600 };

export const BOX = {
  world: all,
  nightFar: far(-700, 900),
  nightCity: far(-700, 900),
  coastFar: far(-760, 1500),
  ridge0: far(-1000, 1700, -3400),
  ridge1: far(-1000, 1700, -3400),
  ridge2: far(-1000, 1700, -3400),
  ridge3: far(-1000, 1700, -3400),
  lamps: { ...all, x1: 1300 },
  platform: { ...all, x1: 1300 },
  kelp: far(-500, 1700, -7400),
  pines: far(-600, 1900, -7000),
} satisfies Record<string, Box>;
export type LayerName = keyof typeof BOX;

export const painters = (roof: number): Record<LayerName, Draw> => ({
  world: S.world,
  nightFar: S.nightFar,
  nightCity: S.nightCity,
  coastFar: S.coastFar,
  ridge0: S.ridge(0),
  ridge1: S.ridge(1),
  ridge2: S.ridge(2),
  ridge3: S.ridge(3),
  lamps: S.lamps(roof),
  platform: S.platform(roof),
  kelp: S.kelpFront,
  pines: S.pines,
});
