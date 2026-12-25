"use client";

import { useEffect, useRef, useState } from "react";

// 慢慢打字：會打錯、倒退、改掉（完整句子留給螢幕閱讀器）
const WRONG = "內心永遠住著一個 23 歲的大人";
const RIGHT = "內心永遠住著一個 15 歲的小屁孩。";
const KEEP = "內心永遠住著一個 ".length;
export function Typing({ reduce }: { reduce: boolean }) {
  const [text, setText] = useState(RIGHT);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (reduce) return;
    let t: number;
    const steps: [string, number][] = [];
    for (let i = 0; i <= WRONG.length; i++) steps.push([WRONG.slice(0, i), 70 + Math.random() * 90]);
    steps.push([WRONG, 900]);
    for (let i = WRONG.length - 1; i >= KEEP; i--) steps.push([WRONG.slice(0, i), 45]);
    steps.push([WRONG.slice(0, KEEP), 350]);
    for (let i = KEEP + 1; i <= RIGHT.length; i++) steps.push([RIGHT.slice(0, i), 90 + Math.random() * 90]);
    let k = 0;
    setBusy(true);
    const run = () => {
      if (k >= steps.length) return setBusy(false);
      const [s, wait] = steps[k++];
      setText(s);
      t = window.setTimeout(run, wait);
    };
    run();
    return () => {
      window.clearTimeout(t);
      setText(RIGHT);
      setBusy(false);
    };
  }, [reduce]);
  return (
    <p className="hm-lead">
      出生自台中豐原的平凡小孩，
      <br />
      <span className="sr-only">{RIGHT}</span>
      <span aria-hidden="true">
        {text}
        <i className={busy ? "hm-pen" : "hm-pen is-done"} />
      </span>
    </p>
  );
}

// 標題被一條斷層切過：偶爾滑一下再慢慢回來，捲動或碰到也會滑
export function FaultTitle({ reduce }: { reduce: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    let t: number;
    let back: number;
    const slip = (v: number) => {
      window.clearTimeout(back);
      el.classList.add("is-slipping");
      el.style.setProperty("--slip", String(v));
      back = window.setTimeout(() => {
        el.classList.remove("is-slipping");
        el.style.setProperty("--slip", "0");
      }, 420);
    };
    const quake = () => {
      slip(0.6 + Math.random() * 0.4);
      t = window.setTimeout(quake, 5000 + Math.random() * 4000);
    };
    t = window.setTimeout(quake, 1600);
    let last = window.scrollY;
    const onScroll = () => {
      const d = Math.abs(window.scrollY - last);
      last = window.scrollY;
      if (d > 4) slip(Math.min(1.6, d / 40));
    };
    const onEnter = () => slip(1.2);
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerenter", onEnter);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(back);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerenter", onEnter);
    };
  }, [reduce]);
  const lines = (
    <>
      <span>威爾森的</span>
      <span>生活札記</span>
    </>
  );
  return (
    <h1 className="hm-title" ref={ref} aria-label="威爾森的生活札記">
      <span className="wall is-left" aria-hidden="true">{lines}</span>
      <span className="wall is-right" aria-hidden="true">{lines}</span>
    </h1>
  );
}

// 地名是一座島，外面一圈一圈是等深線；換照片時島沉下去、下一座浮上來
const DEPTH = [960, 720, 520, 350, 210, 100, 34];
export function Island({ name }: { name: string }) {
  const chars = [...name];
  const size = Math.min(210, 620 / chars.length);
  const step = size * 1.04;
  const y0 = 450 - ((chars.length - 1) * step) / 2;
  const word = (key: string, className: string, width?: number, i = 0) => (
    <g key={key} className={className} style={{ ["--w" as string]: `${width ?? 0}px`, ["--i" as string]: i }}>
      {chars.map((c, n) => (
        <text key={n} x="250" y={y0 + n * step} fontSize={size} textAnchor="middle" dominantBaseline="central">
          {c}
        </text>
      ))}
    </g>
  );
  return (
    <svg className="hm-island" viewBox="0 0 500 900" aria-hidden="true">
      <g key={name}>
        {DEPTH.flatMap((w, i) => [word(`l${w}`, "line", w + 2.4, i), word(`s${w}`, "sea", w, i)])}
        {word("land", "land")}
      </g>
    </svg>
  );
}
