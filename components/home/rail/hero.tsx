"use client";

// 首頁第一個畫面：一條鐵路，五個站。捲動就是開車，站名牌就是選單。
import Link from "next/link";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { playMusic } from "@/components/tarot/music";
import { openPortal, preloadPortal } from "@/components/tarot/portal";
import { STOP_X } from "./stops";
import type { Rail } from "./engine";
import type { RailSound } from "./sound";

// at：停在 STOP_X 的第幾個景。海底（3）沒有站，車會慢慢開過去
const STOPS = [
  { at: 0, name: "生活札記", en: "Wilson's Notes", cup: "威爾森的", href: "", unit: "", c: "#2f9e4f", box: ["台北", "上車"] },
  { at: 1, name: "日常碎念", en: "Journal", cup: "來杯好茶の", href: "/blog", unit: "篇", c: "#d6a53c", box: ["茶"] },
  { at: 2, name: "學習日常", en: "Course Notes", cup: "來杯咖啡の", href: "/docs", unit: "篇", c: "#4cb8b0", box: ["咖啡"] },
  { at: 4, name: "生活足跡", en: "Footprints", cup: "來杯果汁の", href: "/map", unit: "處", c: "#e2782d", box: ["果汁"] },
  { at: 5, name: "研究", en: "Research", cup: "端起飯碗の", href: "/docs/research", unit: "篇", c: "#9c88b6", box: ["飯碗"] },
];
const LAST = STOPS.length - 1;
// 鐵路全長（以景為單位）
const END = STOPS[LAST].at;
const nearest = (u: number) => STOPS.reduce((b, s, i) => (Math.abs(s.at - u) < Math.abs(STOPS[b].at - u) ? i : b), 0);
const after = (u: number) => STOPS.findIndex((s) => s.at > u);
// 自動行駛：到站停一下，再花這麼久開到下一站；使用者一動就讓給他，停手一會兒再接著開
const DWELL = 5500;
const LEG = 24000;
const WAIT = 2600;
const BOARDED = "rail-boarded";
// 每一站的廣播
const SAY = ["say-0", "say-1", "say-2", "say-map", "say-5"];
const CHIME = SAY.length;
const km = (a: number, b: number) => `${((STOP_X[STOPS[b].at] - STOP_X[STOPS[a].at]) / 1000).toFixed(1)} km`;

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
  // 上車前：月台上還沒有車，等他按按鈕
  const [gate, setGate] = useState<"off" | "ask" | "wait">("off");
  const gateRef = useRef(false);
  const [auto, setAuto] = useState(true);
  const autoRef = useRef(true);
  const touched = useRef(0);

  // 一個景的捲動距離
  const span = () => {
    const el = root.current!;
    return (el.offsetHeight - stage.current!.offsetHeight) / END;
  };
  const top = () => root.current!.getBoundingClientRect().top + window.scrollY - (stage.current ? parseFloat(getComputedStyle(stage.current).top) || 0 : 0);
  const goTo = (i: number) => {
    // 跳站要捲一段時間，這段先不要自動行駛
    touched.current = performance.now() + 2500;
    if (gateRef.current) void board(false);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.round(top() + span() * STOPS[i].at), behavior: calm ? "auto" : "smooth" });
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
      let seen = true;
      try {
        seen = sessionStorage.getItem(BOARDED) === "1";
      } catch {}
      if (!calm && !seen && !location.hash && window.scrollY < 40) {
        r.hold = true;
        gateRef.current = true;
        setGate("ask");
        // 等他按的時候先把進站要用的聲音載好，按下去才會馬上有聲音
        void import("./sound");
        ["rail-ride-121-v2", "say-0", "chime-tra"].forEach((f) => void fetch(`/sounds/rail/${f}.mp3`).then((x) => x.arrayBuffer()).catch(() => {}));
      }
      r.onReady = () => cv.classList.add("is-on");
      let i0 = 0;
      let n0 = true;
      let s0 = false;
      r.onFrame = (u, v, x, speed) => {
        sound.current?.frame(x, leaving.current ? 1500 : speed);
        // 快到下一站時報站名（往前開才報，一站一次）
        const nx = after(u);
        const left = nx < 0 ? 0 : STOPS[nx].at - u;
        if (v > 0 && left > 0.2 && left < 0.5) announce(nx);
        const i = nearest(u);
        const n = Math.abs(u - STOPS[i].at) < 0.17;
        const s = u > 0.04;
        if (i !== i0) setStop((i0 = i));
        if (n !== n0) setNear((n0 = n));
        if (s !== s0) setStarted((s0 = s));
        stage.current?.style.setProperty("--u", (u / END).toFixed(4));
        stage.current?.style.setProperty("--sway", `${Math.max(-7, Math.min(7, v * 9)).toFixed(2)}deg`);
      };
      const read = () => {
        if (dead || !root.current) return;
        const at = (window.scrollY - top()) / span();
        // 沒按按鈕就直接往下捲：當作安靜上車
        if (gateRef.current && at > 0.03) board(false);
        r.go(at);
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
      // 自動行駛
      let leg: { from: number; to: number; t0: number; ms: number } | null = null;
      let set = -1;
      let still = performance.now();
      const hands = () => {
        touched.current = performance.now();
        leg = null;
      };
      const drive = window.setInterval(() => {
        const now = performance.now();
        const el = root.current;
        if (!el || document.hidden || !autoRef.current || calm || gateRef.current || r.intro > 0 || !r.ready) return void (leg = null);
        // 捲軸不在我們剛剛放的位置＝使用者自己捲了
        if (set >= 0 && Math.abs(window.scrollY - set) > 3) {
          set = -1;
          hands();
        }
        // 正在看站名牌、按選單、開著視窗，就等他
        if (stage.current?.querySelector(".rh-sign:hover, .rh-sign :focus-visible, .rh-map :focus-visible") || document.querySelector("[role=dialog]")) hands();
        if (now - touched.current < WAIT) {
          leg = null;
          set = -1;
          still = now;
          return;
        }
        const y = window.scrollY - top();
        const at = y / span();
        if (at < -0.05 || at >= END - 0.002) return void (leg = null);
        if (!leg) {
          if (Math.abs(at - STOPS[nearest(at)].at) < 0.03 && now - still < DWELL) return;
          const to = STOPS[after(at + 0.03)]?.at ?? END;
          leg = { from: at, to, t0: now, ms: Math.max(4000, LEG * (to - at)) };
        }
        const p = Math.min(1, (now - leg.t0) / leg.ms);
        // 起步和進站慢，中間等速
        const e = p < 0.15 ? (p * p) / 0.255 : p > 0.85 ? 1 - ((1 - p) * (1 - p)) / 0.255 : (p - 0.075) / 0.85;
        window.scrollTo({ top: top() + span() * (leg.from + (leg.to - leg.from) * e), behavior: "instant" });
        set = window.scrollY;
        if (p >= 1) {
          leg = null;
          still = now;
        }
      }, 16);
      const inputs = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"] as const;
      inputs.forEach((n) => window.addEventListener(n, hands, { passive: true }));
      const key = (e: KeyboardEvent) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (!root.current || (e.target as HTMLElement).closest?.("input,textarea,select,[role=dialog]")) return;
        if (root.current!.getBoundingClientRect().bottom < innerHeight * 0.6) return;
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        goTo(Math.max(0, Math.min(LAST, nearest(r.want) + d)));
      };
      window.addEventListener("keydown", key);
      clean = () => {
        window.clearInterval(drive);
        inputs.forEach((n) => window.removeEventListener(n, hands));
        r.destroy();
        const ac = acRef.current;
        if (leaving.current && ac) {
          sound.current?.away();
          window.setTimeout(() => void ac.close().catch(() => {}), 5000);
        } else void ac?.close().catch(() => {});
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
  const clips = useRef<(AudioBuffer | undefined)[]>([]);
  const said = useRef(new Set<number>());
  const announce = (n: number) => {
    if (!loudRef.current || said.current.has(n) || !clips.current[n]) return;
    said.current.add(n);
    const all = [clips.current[n]!];
    // 進站廣播講完，接台鐵的到站提示音
    if (n === 0 && clips.current[CHIME]) all.push(clips.current[CHIME]);
    sound.current?.say(...all);
  };
  const setSound = async (on: boolean) => {
    loudRef.current = on;
    setLoud(on);
    if (!on && !acRef.current) return;
    // 要在手指按下的當下建立，iPhone 才會准
    const first = !acRef.current;
    const ac = (acRef.current ??= new AudioContext());
    if (on) void ac.resume().catch(() => {});
    if (first) {
      try {
        const m = await import("./sound");
        // 廣播一段一段載，沒載到就不報站
        [...SAY, "chime-tra"].forEach((f, n) => void m.loadRide(ac, `/sounds/rail/${f}.mp3`).then((b) => (clips.current[n] = b)).catch(() => {}));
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
  const toggle = () => void setSound(!loudRef.current);

  // 上車：開聲音就先廣播，列車再進站；廣播沒載到也照樣進站
  const board = async (withSound: boolean) => {
    if (!gateRef.current) return;
    try {
      sessionStorage.setItem(BOARDED, "1");
    } catch {}
    const r = rail.current;
    const go = () => {
      gateRef.current = false;
      setGate("off");
      if (r) r.hold = false;
    };
    if (!withSound) return go();
    setGate("wait");
    const t0 = performance.now();
    await setSound(true);
    while (!(clips.current[0] && clips.current[CHIME]) && performance.now() - t0 < 2500) await new Promise((x) => setTimeout(x, 60));
    announce(0);
    window.setTimeout(go, clips.current[0] ? 2600 : 0);
  };
  // 坐車去「？？？」：聲音跟著進隧道，換頁後才慢慢遠去
  const leaving = useRef(false);
  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    autoRef.current = false;
    // 車上開著聲音的話，下車後接著播湖邊的配樂（要在按下的當下開始，iPhone 才會准）
    if (loudRef.current) void playMusic();
    openPortal(() => router.push("/tarot"));
  };
  const toggleAuto = () => {
    autoRef.current = !autoRef.current;
    touched.current = 0;
    setAuto(autoRef.current);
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
                    leave();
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
              <li key={x.name} className={i === stop ? "is-now" : ""} style={{ left: `${(x.at / END) * 100}%`, ["--c" as string]: x.c } as CSSProperties}>
                <button type="button" onClick={() => goTo(i)} aria-current={i === stop ? "step" : undefined}>
                  <i />
                  <span>{x.name}</span>
                </button>
              </li>
            ))}
            <li className="rh-me" aria-hidden="true" />
          </ol>
        </nav>
        <div className="rh-ctl" hidden={gate !== "off"}>
          <button type="button" className={auto ? "is-on" : ""} onClick={toggleAuto} aria-pressed={auto}>
            {auto ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            <span>{auto ? "停下來" : "自動開"}</span>
          </button>
          <button type="button" className={`rh-sound ${loud ? "is-on" : ""}`} onClick={toggle} aria-pressed={loud}>
            {loud ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            <span>{loud ? "關聲音" : "開聲音"}</span>
          </button>
        </div>
        {gate !== "off" && (
          <div className="rh-gate">
            <button type="button" className="rh-go" disabled={gate === "wait"} onClick={() => void board(true)}>
              {gate === "wait" ? "列車即將進站" : "上車"}
            </button>
            {gate === "ask" && <button type="button" className="rh-quiet" onClick={() => void board(false)}>不開聲音，直接上車</button>}
          </div>
        )}
        {loud && (
          <a className="rh-credit" href="https://commons.wikimedia.org/wiki/File:JRS_EC_kumoha121-16_takuma-kaiganji_122M_2008118.ogg" target="_blank" rel="noreferrer">
            JR 四國 121 系・錄音 Mitsuki-2368（CC BY-SA 3.0，經剪輯）
          </a>
        )}
        <p className={`rh-hint ${started || gate !== "off" ? "is-gone" : ""}`} aria-hidden="true">列車會自己開，也可以往下捲</p>
      </div>
    </section>
  );
}
