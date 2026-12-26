"use client";

import { useEffect, useRef } from "react";
import { Foil } from "@/components/tarot/Card3D";
import { tarotCards, type TarotCard } from "@/utils/tarot";

export type RingMode = "show" | "spin" | "pick";

const N = tarotCards.length;
const STEP = 360 / N;
const AUTO = 5; // 自己轉的速度（每秒幾度）
const src = (key: string) => (key === "back" ? "/img/tarot/back.webp" : `/img/tarot/s/${key}.webp`);
const mod = (a: number, b: number) => ((a % b) + b) % b;

// 轉一圈的牌：平常是 22 張大牌的牌面；抽牌時全部翻成牌背，轉到哪張就抽哪張。
// 牌背都一樣，所以 22 個位置就能輪流代表整疊牌（轉過去的位置換成下一張）
export default function Ring({
  mode,
  deck,
  taken,
  onPick,
  onOpen,
  onTurn,
  onStep,
}: {
  mode: RingMode;
  deck: TarotCard[];
  taken: Set<string>;
  onPick: (card: TarotCard, el: HTMLElement) => void;
  onOpen: (card: TarotCard) => void;
  // 每一格都叫：整圈轉到哪（度）
  onTurn: (angle: number) => void;
  // 每換一張到正前方叫一次
  onStep: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLParagraphElement>(null);
  const S = useRef({ a: 0, v: 0.12, drag: null as number | null, moved: 0, front: 0, rest: 0 });
  const live = useRef({ mode, deck, taken, onPick, onOpen, onTurn, onStep });
  live.current = { mode, deck, taken, onPick, onOpen, onTurn, onStep };

  useEffect(() => {
    const el = box.current!;
    const g = ring.current!;
    const cards = [...g.children] as HTMLElement[];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = S.current;
    let rad = 0;
    let id = 0;
    let shown = "";
    let last = Infinity;
    if (calm) s.v = 0;

    const size = () => {
      const cw = Math.min(el.clientWidth * 0.36, el.clientHeight * 0.5, 230);
      rad = ((cw * N) / (2 * Math.PI)) * 1.12;
      // 後面的穹頂（TarotTable）也要用，所以放在整個牌桌上
      const at = el.closest<HTMLElement>(".tt-stage") ?? el;
      at.style.setProperty("--cw", `${cw}px`);
      at.style.setProperty("--rad", `${rad}px`);
      cards.forEach((c, i) => {
        c.style.transform = `rotateY(${i * STEP}deg) translateZ(${rad}px)`;
      });
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let before = 0;
    let glide = 0;
    let slow = 0;
    const frame = (now: number) => {
      const m = live.current.mode;
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 0;
      // 真的跑不動就收掉光束和光點，優先保持順（tarot.css 的 data-plain）
      const raw = before ? now - before : 0;
      slow = raw > 24 && raw < 200 ? slow + 1 : Math.max(0, slow - 0.4);
      if (slow > 50) el.closest<HTMLElement>(".tt-stage")?.setAttribute("data-plain", "");
      before = now;
      // 沒人碰的時候自己慢慢轉；一碰就停，放手過幾秒再接著轉
      if (s.drag !== null || m === "spin" || Math.abs(s.v) > 0.12 || document.querySelector("dialog[open]")) s.rest = now + 2600;
      const idle = !calm && now > s.rest;
      glide += ((idle ? AUTO : 0) - glide) * Math.min(1, dt * 1.6);
      if (m === "spin") s.v += (calm ? 0 : 7 - s.v) * 0.06;
      if (s.drag === null) {
        s.a += s.v;
        if (m !== "spin") {
          s.v *= 0.965;
          // 快停下來時，對準最近的一張
          if (idle) s.a -= glide * dt;
          else if (Math.abs(s.v) < 0.12) s.a += (Math.round(s.a / STEP) * STEP - s.a) * 0.1;
        }
      }
      g.style.transform = `translateZ(${-rad - 60}px) rotateY(${s.a}deg)`;
      if (Math.abs(s.a - last) > 0.02) live.current.onTurn((last = s.a));
      const k = Math.round(-s.a / STEP);
      // 正前方那張離正中間多遠，燙金的反光就滑到哪裡
      g.style.setProperty("--g", ((s.a / STEP + k) * 1.8).toFixed(3));
      const slot = mod(k, N);
      if (k !== s.front || !shown) {
        if (shown) live.current.onStep();
        cards[mod(s.front, N)].classList.remove("is-front");
        s.front = k;
        cards[slot].classList.add("is-front");
        // 抽走的位置轉到背面後補上
        cards[mod(k + N / 2, N)].classList.remove("is-gone");
      }
      const c = tarotCards[slot];
      const label = m === "show" ? `${c.name}・${c.animal}` : "\u00a0";
      if (label !== shown && name.current) name.current.textContent = shown = label;
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, []);

  function take() {
    const s = S.current;
    const { mode: m, deck: d, taken: t } = live.current;
    const slot = mod(s.front, N);
    if (m === "show") return live.current.onOpen(tarotCards[slot]);
    if (m !== "pick") return;
    const el = ring.current!.children[slot] as HTMLElement;
    if (el.classList.contains("is-gone")) return;
    let i = mod(s.front, d.length);
    while (t.has(d[i].key)) i = mod(i + 1, d.length);
    live.current.onPick(d[i], el);
    el.classList.add("is-gone");
    // 往下一張轉一格
    s.rest = performance.now() + 2600;
    s.a = Math.round(s.a / STEP) * STEP - STEP * 0.6;
    s.v = 0;
  }

  const turn = (n: number) => {
    S.current.rest = performance.now() + 4000;
    S.current.a = Math.round(S.current.a / STEP) * STEP - n * STEP * 0.7;
    S.current.v = 0;
  };

  return (
    <div className={`tr-box is-${mode}`}>
      <div
        ref={box}
        className="tr-ring"
        role="button"
        tabIndex={0}
        aria-label={mode === "pick" ? "左右鍵轉牌，按 Enter 抽中間這張" : "左右鍵轉牌，按 Enter 看中間這張的牌義"}
        onPointerDown={(e) => {
          if (mode === "spin") return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(S.current, { drag: e.clientX, v: 0, moved: 0 });
        }}
        onPointerMove={(e) => {
          const s = S.current;
          if (s.drag === null) return;
          const dx = e.clientX - s.drag;
          s.v = dx * 0.09;
          s.a += s.v;
          s.moved += Math.abs(dx);
          s.drag = e.clientX;
        }}
        onPointerUp={() => {
          const s = S.current;
          if (s.drag === null) return;
          s.drag = null;
          if (s.moved < 8) take();
        }}
        onPointerCancel={() => {
          S.current.drag = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") turn(1);
          else if (e.key === "ArrowLeft") turn(-1);
          else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            take();
          }
        }}
      >
        <div ref={ring} className="tr-g">
          {tarotCards.map((c, i) => (
            <span key={c.key} style={{ ["--i" as string]: i }}>
              <img src={src(c.key)} alt="" draggable={false} />
              <img src={src("back")} alt="" draggable={false} />
              {mode === "show" ? <Foil id={c.key} /> : null}
            </span>
          ))}
        </div>
      </div>
      <p className="tr-name" ref={name} aria-hidden="true">
        &nbsp;
      </p>
    </div>
  );
}
