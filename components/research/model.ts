// VBRc 的 anharmonic 模型（預設：Isaak 1992 的溫度斜率、Cammarano 2003 的壓力斜率），3 GPa。
// 數字照 content/docs/research 的筆記：1573 K 時 G = 67.887 GPa、ρ = 3267.3、Vs = 4.558 km/s。
// 熱膨脹簡化成常數 2.93e-5（筆記裡 1573 K 的值）。
const P = 3;
export const vs = (c: number, g0: number) => {
  const T = c + 273;
  const G = g0 - 0.0136 * (T - 300) + 1.4 * P;
  const rho = 3267.3 * Math.exp(-2.93e-5 * (T - 1573));
  return Math.sqrt((G * 1e9) / rho) / 1000;
};
// 哪個溫度會得到這個波速
export function solve(v: number, g0: number) {
  let [a, b] = [0, 2500];
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (vs(m, g0) > v) a = m;
    else b = m;
  }
  return a;
}
export const MIN = 900;
export const MAX = 1500;
export const DIST = 300; // 公里
export const arrive = (v: number) => DIST / v; // 秒
