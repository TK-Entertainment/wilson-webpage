"use client";

// 首頁第一個畫面：一條鐵路，六個站。捲動就是開車，站名牌就是選單。
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { openPortal, preloadPortal } from "@/components/tarot/portal";
import { STOP_X } from "./stops";
import type { Rail } from "./engine";
import type { RailSound } from "./sound";

const STOPS = [
  { name: "生活札記", en: "Wilson's Notes", cup: "威爾森的", href: "", unit: "", c: "#2f9e4f", box: ["台北", "上車"] },
  { name: "日常碎念", en: "Journal", cup: "來杯好茶の", href: "/blog", unit: "篇", c: "#d6a53c", box: ["茶"] },
  { name: "學習日常", en: "Course Notes", cup: "來杯咖啡の", href: "/docs", unit: "篇", c: "#4cb8b0", box: ["咖啡"] },
  { name: "生活影像", en: "Photos", cup: "來杯果汁の", href: "/gallery", unit: "本", c: "#e2782d", box: ["果汁"] },
  { name: "足跡地圖", en: "Footprints", cup: "帶份甜點の", href: "/map", unit: "處", c: "#8fa878", box: ["甜點"] },
  { name: "研究", en: "Research", cup: "端起飯碗の", href: "/docs/research", unit: "篇", c: "#9c88b6", box: ["飯碗"] },
];
const LAST = STOPS.length - 1;
const km = (a: number, b: number) => `${((STOP_X[b] - STOP_X[a]) / 1000).toFixed(1)} km`;

export default function RailHero({ counts }: { counts: number[] }) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rail = useRef<Rail | null>(null);
  const [stop, setStop] = useState(0);
  const [near, setNear] = useState(true);
  const sound = useRef<RailSound | null>(null);
  const loudRef = useRef(false);
  const [loud, setLoud] = useState(false);
  const [started, setStarted] = useState(false);

  // 一站的捲動距離
  const span = () => {
    const el = root.current!;
    return (el.offsetHeight - stage.current!.offsetHeight) / LAST;
  };
  const top = () => root.current!.getBoundingClientRect().top + window.scrollY - (stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0);
  const goTo = (i: number) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.round(top() + span() * i), behavior: calm ? "auto" : "smooth" });
  };

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./engine").then(({ Rail }) => {
      const cv = canvas.current;
      if (dead || !cv || !stage.current || !root.current) return;
      const r = new Rail(cv, 0, calm);
      rail.current = r;
      r.onReady = () => cv.classList.add("is-on");
      let i0 = 0;
      let n0 = true;
      let s0 = false;
      r.onFrame = (u, v, x, speed) => {
        sound.current?.frame(x, speed);
        const i = Math.round(u);
        const n = Math.abs(u - i) < 0.17;
        const s = u > 0.04;
        if (i !== i0) setStop((i0 = i));
        if (n !== n0) setNear((n0 = n));
        if (s !== s0) setStarted((s0 = s));
        stage.current?.style.setProperty("--u", (u / LAST).toFixed(4));
        stage.current?.style.setProperty("--sway", `${Math.max(-7, Math.min(7, v * 9)).toFixed(2)}deg`);
      };
      const read = () => {
        if (dead || !root.current) return;
        r.go((window.scrollY - top()) / span());
        // 還在鐵路上時不顯示「回到頂端」，免得蓋住路線圖
        document.documentElement.classList.toggle("on-rail", root.current.getBoundingClientRect().bottom > innerHeight * 0.7);
      };
      read();
      r.u = r.want;
      if (r.want > 0.02) r.intro = 0;
      r.onFrame(r.u, 0, 0, 0);
      window.addEventListener("scroll", read, { passive: true });
      // 手機網址列收起來時高度會變一點點，不用重畫
      let w = cv.clientWidth;
      let h = cv.clientHeight;
      let t = 0;
      const ro = new ResizeObserver(() => {
        if (cv.clientWidth === w && Math.abs(cv.clientHeight - h) < 90) return;
        w = cv.clientWidth;
        h = cv.clientHeight;
        window.clearTimeout(t);
        t = window.setTimeout(() => {
          r.resize();
          read();
        }, 120);
      });
      ro.observe(cv);
      // 看不到就停
      const io = new IntersectionObserver(([e]) => {
        if (!dead && e.isIntersecting && !document.hidden) r.start();
        else {
          r.stop();
          sound.current?.hush();
        }
      });
      io.observe(root.current);
      const vis = () => {
        if (!root.current) return;
        const b = root.current.getBoundingClientRect();
        if (!document.hidden && b.bottom > 0) r.start();
        else {
          r.stop();
          sound.current?.hush();
        }
      };
      document.addEventListener("visibilitychange", vis);
      const key = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (!root.current || (e.target as HTMLElement).closest?.("input,textarea,select,[role=dialog]")) return;
        if (root.current!.getBoundingClientRect().bottom < innerHeight * 0.6) return;
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        goTo(Math.max(0, Math.min(LAST, Math.round(r.want) + d)));
      };
      window.addEventListener("keydown", key);
      clean = () => {
        r.destroy();
        void acRef.current?.close();
        acRef.current = null;
        sound.current = null;
        document.documentElement.classList.remove("on-rail");
        window.clearTimeout(t);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("scroll", read);
        window.removeEventListener("keydown", key);
        document.removeEventListener("visibilitychange", vis);
      };
    });
    const egg = window.setTimeout(() => {
      router.prefetch("/tarot");
      preloadPortal();
    }, 2500);
    return () => {
      dead = true;
      window.clearTimeout(egg);
      clean();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acRef = useRef<AudioContext | null>(null);
  const toggle = async () => {
    const on = !loudRef.current;
    loudRef.current = on;
    setLoud(on);
    // 要在手指按下的當下建立，iPhone 才會准
    const first = !acRef.current;
    const ac = (acRef.current ??= new AudioContext());
    if (on) void ac.resume();
    if (first) {
      try {
        const m = await import("./sound");
        const ride = await m.loadRide(ac);
        if (acRef.current !== ac) return;
        sound.current = { ac, ...m.wire(ac, ride) };
      } catch {
        // 沒載到就當作沒開，下次按再試
        if (acRef.current === ac) {
          acRef.current = null;
          loudRef.current = false;
          setLoud(false);
        }
        void ac.close();
        return;
      }
    }
    sound.current?.volume(loudRef.current ? 0.55 : 0);
  };

  // 滑鼠左右拖也能開；沒拖動就是點一下（鳥會飛、魚會散、地底會傳出震波）
  const drag = useRef<{ x: number; y: number; at: number; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, at: window.scrollY, moved: false };
    if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.moved = true;
    if (e.pointerType === "mouse" && d.moved) window.scrollTo({ top: d.at - ((e.clientX - d.x) / innerWidth) * span() * 1.2, behavior: "instant" });
  };
  const up = (e: React.PointerEvent) => {
    if (drag.current && !drag.current.moved) {
      const b = e.currentTarget.getBoundingClientRect();
      rail.current?.tap(e.clientX - b.left, e.clientY - b.top);
    }
    drag.current = null;
  };

  const s = STOPS[stop];
  const prev = STOPS[stop - 1];
  const next = STOPS[stop + 1];
  const face = (
    <>
      <span className="rh-cup">{s.cup}</span>
      <strong className={s.name.length < 3 ? "is-short" : ""}>{s.name}</strong>
      <span className="rh-en" lang="en">{s.en}</span>
      <span className="rh-box">
        {s.box.map((x) => <b key={x}>{x}</b>)}
        {stop ? <b>{counts[stop - 1]} {s.unit}</b> : null}
      </span>
    </>
  );

  return (
    <section ref={root} className="rh" aria-label="威爾森的生活札記">
      <div ref={stage} className={`rh-stage ${stop === 0 || stop === LAST ? "is-dark" : ""}`} style={{ ["--c" as string]: s.c } as CSSProperties}>
        <canvas
          ref={canvas}
          aria-hidden="true"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => (drag.current = null)}
        />
        <div className={`rh-hang ${near ? "is-down" : ""}`} inert={!near}>
          <div className="rh-sign" key={stop}>
            <i /><i />
            {stop === 0 ? <h1 className="rh-name">{face}</h1> : <Link href={s.href} className="rh-name">{face}</Link>}
            <div className="rh-line">
              {prev ? (
                <button type="button" onClick={() => goTo(stop - 1)} aria-label={`上一站：${prev.name}`}>
                  <span><em>◀</em> {km(stop - 1, stop)}</span>
                  <b>{prev.name}</b>
                </button>
              ) : (
                <Link
                  href="/tarot"
                  aria-label="沒有寫站名的一站"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    openPortal(e.clientX, e.clientY, () => router.push("/tarot"));
                  }}
                >
                  <span><em>◀</em> ? km</span>
                  <b>？？？</b>
                </Link>
              )}
              {next ? (
                <button type="button" onClick={() => goTo(stop + 1)} aria-label={`下一站：${next.name}`}>
                  <span>{km(stop, stop + 1)} <em>▶</em></span>
                  <b>{next.name}</b>
                </button>
              ) : (
                <button type="button" onClick={() => document.getElementById("latest")?.scrollIntoView({ behavior: "smooth" })}>
                  <span>終點 <em>▼</em></span>
                  <b>最近動態</b>
                </button>
              )}
            </div>
          </div>
        </div>
        <nav className="rh-map" aria-label="路線圖">
          <ol>
            {STOPS.map((x, i) => (
              <li key={x.name} className={i === stop ? "is-now" : ""} style={{ left: `${(i / LAST) * 100}%`, ["--c" as string]: x.c } as CSSProperties}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === stop ? "step" : undefined}>
                  <i />
                  <span>{x.name}</span>
                </button>
              </li>
            ))}
            <li className="rh-me" aria-hidden="true" />
          </ol>
        </nav>
        <button type="button" className={`rh-sound ${loud ? "is-on" : ""}`} onClick={toggle} aria-pressed={loud}>
          {loud ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <span>{loud ? "關聲音" : "開聲音"}</span>
        </button>
        {loud && (
          <a className="rh-credit" href="https://commons.wikimedia.org/wiki/File:JRS_EC_kumoha121-16_takuma-kaiganji_122M_2008118.ogg" target="_blank" rel="noreferrer">
            JR 四國 121 系・錄音 Mitsuki-2368（CC BY-SA 3.0，經剪輯）
          </a>
        )}
        <p className={`rh-hint ${started ? "is-gone" : ""}`} aria-hidden="true">往下捲，火車就會開</p>
      </div>
    </section>
  );
}
