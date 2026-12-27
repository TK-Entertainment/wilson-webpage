// 攤在海上的照片：捲到時一張一張放下來；滑鼠可以拿起來挪位置（手機不挪，免得擋到捲動）
export function scraps(root: HTMLElement, calm: boolean) {
  const all = [...root.querySelectorAll<HTMLElement>("[data-scrap]")];
  const io = new IntersectionObserver(
    (es) => {
      let n = 0;
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const x = e.target as HTMLElement;
        io.unobserve(x);
        x.style.transitionDelay = `${n++ * 90}ms`;
        x.classList.remove("is-off");
        window.setTimeout(() => (x.style.transitionDelay = ""), 900);
      }
    },
    { rootMargin: "0px 0px -6% 0px" },
  );
  if (!calm)
    for (const x of all)
      if (x.getBoundingClientRect().top > innerHeight) {
        x.classList.add("is-off");
        io.observe(x);
      }

  let top = 10;
  let held: { x: HTMLElement; px: number; py: number; tx: number; ty: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => {
    const t = e.target as Element;
    const x = t.closest<HTMLElement>("[data-scrap]");
    if (!x || e.pointerType !== "mouse" || e.button || t.closest("video, iframe, a, button")) return;
    held = { x, px: e.clientX, py: e.clientY, tx: +(x.dataset.tx ?? 0), ty: +(x.dataset.ty ?? 0), moved: false };
  };
  const move = (e: PointerEvent) => {
    if (!held) return;
    const [dx, dy] = [e.clientX - held.px, e.clientY - held.py];
    if (!held.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      held.moved = true;
      held.x.classList.add("is-held");
      held.x.style.zIndex = String(++top);
    }
    held.x.dataset.tx = String(held.tx + dx);
    held.x.dataset.ty = String(held.ty + dy);
    held.x.style.setProperty("--tx", `${held.tx + dx}px`);
    held.x.style.setProperty("--ty", `${held.ty + dy}px`);
  };
  let dropped = 0;
  const up = () => {
    if (held?.moved) {
      dropped = performance.now();
      held.x.classList.remove("is-held");
    }
    held = null;
  };
  // 挪完放手不要當成點開放大
  const click = (e: MouseEvent) => {
    if (performance.now() - dropped < 60) e.stopPropagation();
  };
  const native = (e: Event) => (e.target as Element).closest("[data-scrap]") && e.preventDefault();
  root.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  root.addEventListener("click", click, true);
  root.addEventListener("dragstart", native);
  return () => {
    io.disconnect();
    root.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    root.removeEventListener("click", click, true);
    root.removeEventListener("dragstart", native);
  };
}
