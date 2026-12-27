// 整頁畫布的共用底：量大小、只在看得到時跑動畫、往下捲時壓暗。每一頁自己寫 bake（畫好存起來）和 paint（每一格）。
export abstract class Stage {
  o: CanvasRenderingContext2D;
  W = 0;
  H = 0;
  k = 1;
  t = 0;
  dim = 0;
  dimTo = 0.45;
  dimColor = "10,14,34";
  private raf = 0;
  private last = 0;
  constructor(public c: HTMLCanvasElement, public calm: boolean) {
    this.o = c.getContext("2d")!;
  }
  /** 尺寸變了：重畫存起來的圖 */
  abstract bake(): void;
  abstract paint(dt: number): void;
  size() {
    const [W, H] = [this.c.clientWidth, this.c.clientHeight];
    // 手機網址列收放只差幾十像素，不重畫
    if (!W || (W === this.W && Math.abs(H - this.H) < 90)) return;
    [this.W, this.H] = [W, H];
    this.k = Math.min(devicePixelRatio || 1, 1.5);
    this.c.width = Math.round(W * this.k);
    this.c.height = Math.round(H * this.k);
    this.bake();
    this.draw(0);
  }
  private draw(dt: number) {
    if (!this.W) return;
    this.o.setTransform(this.k, 0, 0, this.k, 0, 0);
    this.paint(dt);
    if (this.dim) {
      this.o.setTransform(this.k, 0, 0, this.k, 0, 0);
      this.o.fillStyle = `rgba(${this.dimColor},${this.dim})`;
      this.o.fillRect(0, 0, this.W, this.H);
    }
  }
  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.draw(dt);
    this.raf = requestAnimationFrame(this.tick);
  };
  start() {
    if (this.calm) return this.draw(0);
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  /** 沒在跑動畫時（減少動態）補畫一格 */
  poke() {
    if (!this.raf) this.draw(0);
  }
}

/** 掛上畫布，回傳收拾用的函式 */
export function mount(s: Stage) {
  const { c } = s;
  const look = () => {
    s.dim = Math.min(s.dimTo, Math.max(0, scrollY / innerHeight) * 0.6);
    s.poke();
  };
  const vis = () => (document.hidden ? s.stop() : s.start());
  const ro = new ResizeObserver(() => s.size());
  s.size();
  ro.observe(c);
  look();
  vis();
  c.classList.add("is-on");
  window.addEventListener("scroll", look, { passive: true });
  document.addEventListener("visibilitychange", vis);
  return () => {
    s.stop();
    ro.disconnect();
    window.removeEventListener("scroll", look);
    document.removeEventListener("visibilitychange", vis);
  };
}
export const calmNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
