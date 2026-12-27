"use client";

// 日常碎念首頁：坐在火車窗邊跟我聊天。問一句，車就往那句話的風景開。
// 回答都取自〈Hello World!〉和文章、打卡裡本人寫過的話
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Rail } from "@/components/home/rail/engine";
import type { RailSound } from "@/components/home/rail/sound";
import type { Room } from "./cabin";

export type Post = { href: string; title: string; date: string; description: string; cover?: string; outside: boolean };
type Props = {
  posts: Post[];
  tags: { name: string; href: string }[];
  trip: { text: string; src: string; alt: string } | null;
};
type Msg = { id: number; me?: boolean; pic?: boolean; body: ReactNode };
/** to：講這句的時候車要開到哪（0–5，跟首頁的站同一條線）；wait：先看一會兒風景再往下講 */
type Line = { body: ReactNode; pic?: boolean; to?: number; wait?: number };

const START = 1.02;
const FIRST = 4;
const calmNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function BlogChat({ posts, tags, trip }: Props) {
  const asks: { q: string; a: Line[] }[] = [
    {
      q: "在練什麼運動？",
      a: [{ body: "最近在練習游泳。", to: 3 }, { body: "開始喜歡上那種自由在水裡的感覺，雖然還是不會滑手跟換氣。" }],
    },
    ...(trip
      ? [
          {
            q: "最近去了哪？",
            a: [
              {
                body: (
                  <Link href="/map">
                    <img src={trip.src} alt={trip.alt} />
                  </Link>
                ),
                pic: true,
                to: 4,
              },
              { body: trip.text },
            ],
          },
        ]
      : []),
    {
      q: "你在念什麼？",
      a: [
        { body: "師範大學地科系。最初讓我喜歡上科學的是天文。", to: 0.3 },
        { body: "但念著念著，發現自己喜歡地球物理和地震。", to: 4.97, wait: 3400 },
      ],
    },
    {
      q: "你會畫畫喔？",
      a: [
        {
          body: (
            <Link href="/blog/three-body-1">
              <img src="/img/three-body-1/redraw.jpg" alt="小森重繪的三體電視劇宣傳劇照" />
            </Link>
          ),
          pic: true,
          to: 1.5,
        },
        { body: "三體電視劇宣傳劇照，小森親手重繪。" },
      ],
    },
    {
      q: "INTP 是什麼樣子？",
      a: [
        { body: "對「為什麼」停不下來的那種人。", to: 2.4 },
        { body: "腦袋裡同時開著很多分頁，常常一個問題還沒想完，", to: 1.75 },
        { body: "就會因為其他問題而去想下一個。", to: 2.15 },
      ],
    },
    {
      q: "有哪些主題？",
      a: [
        {
          body: (
            <span className="bx-tags">
              {tags.map((t) => (
                <Link key={t.name} href={t.href}>
                  {t.name}
                </Link>
              ))}
            </span>
          ),
          to: 2,
        },
      ],
    },
    { q: "要不要出門？", a: [{ body: "快約我出門！", to: 3.74 }] },
  ];

  const root = useRef<HTMLElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const room = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const rail = useRef<Rail | null>(null);
  const leg = useRef({ from: START, to: START, t0: 0, ms: 1 });
  const tea = useRef(1);
  const slosh = useRef(0);
  const ac = useRef<AudioContext | null>(null);
  const sound = useRef<RailSound | null>(null);
  const loudRef = useRef(false);
  const timers = useRef<number[]>([]);
  const n = useRef(0);

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [all, setAll] = useState(false);
  const [loud, setLoud] = useState(false);

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    const calm = calmNow();
    void Promise.all([import("@/components/home/rail/engine"), import("./cabin")]).then(([{ Rail }, cabin]) => {
      const [el, wn, cv, rm, lv] = [root.current, win.current, view.current, room.current, live.current];
      if (dead || !el || !wn || !cv || !rm || !lv) return;
      const r = new Rail(cv, 0, calm, true);
      rail.current = r;
      r.intro = 0;
      r.u = r.want = START;
      leg.current.t0 = performance.now();
      const o = lv.getContext("2d")!;
      let m: Room;
      let dpr = 1;
      const measure = () => {
        const W = el.clientWidth;
        const H = el.clientHeight;
        const tall = getComputedStyle(wn).getPropertyValue("--tall").trim() === "1";
        dpr = Math.min(devicePixelRatio || 1, 2);
        m = {
          W, H, tall, dark: document.documentElement.classList.contains("dark"),
          win: { x: wn.offsetLeft, y: wn.offsetTop, w: wn.offsetWidth, h: wn.offsetHeight },
          belt: 0,
          k: tall ? 0.82 : Math.min(W / 1440, H / 836),
        };
        m.belt = tall ? wn.offsetTop + wn.offsetHeight + 24 : H * 0.79;
        cabin.paintRoom(rm, m, dpr);
        lv.width = Math.round(W * dpr);
        lv.height = Math.round(H * dpr);
        rm.classList.add("is-on");
      };
      measure();
      r.onReady = () => cv.classList.add("is-on");

      // 吊環和茶面各是一個彈簧，車加速就往後甩
      let a = 0;
      let av = 0;
      let s = 0;
      let sv = 0;
      let old = 0;
      let last = performance.now();
      let level = 1;
      const paint = (u: number, speed: number) => {
        const now = performance.now();
        const dt = Math.min(0.04, (now - last) / 1000);
        last = now;
        const acc = Math.max(-1, Math.min(1, (speed - old) / Math.max(dt, 0.008) / 9000));
        old = speed;
        const rock = Math.min(1, Math.abs(speed) / 1600);
        av += (acc * 7 + Math.sin(now / 260) * rock * 0.5 - a * 26 - av * 2.6) * dt;
        a += av * dt;
        sv += (acc * 16 + Math.sin(now / 170) * rock * 1.6 + slosh.current - s * 60 - sv * 3.4) * dt;
        s += sv * dt;
        slosh.current = 0;
        level += (tea.current - level) * (1 - Math.exp(-dt * 1.8));
        cabin.drawLive(o, m, dpr, now / 1000, a, s, calm ? tea.current : level);
        light.current!.style.backgroundColor = cabin.tint(u);
      };
      r.pilot = (t) => {
        const { from, to, t0, ms } = leg.current;
        const p = Math.min(1, (t - t0) / ms);
        const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
        // 到了以後再慢慢滑一小段才停
        const over = Math.max(0, t - t0 - ms) / 1000;
        const dir = to > 4.8 ? -1 : 1;
        return from + (to - from) * e + dir * 0.07 * (1 - Math.exp(-over / 16));
      };
      r.onFrame = (u, _v, x, speed) => {
        paint(u, speed);
        sound.current?.frame(x, speed);
      };
      if (calm) {
        r.go(START);
        paint(START, 0);
      }

      const vis = () => {
        if (!document.hidden && el.getBoundingClientRect().bottom > 0) return r.start();
        r.stop();
        sound.current?.hush();
      };
      const io = new IntersectionObserver(vis);
      io.observe(el);
      document.addEventListener("visibilitychange", vis);
      let W = el.clientWidth;
      let H = el.clientHeight;
      let t = 0;
      const again = () => {
        r.resize();
        measure();
        if (calm) paint(r.u, 0);
      };
      const ro = new ResizeObserver(() => {
        // 手機網址列收起來只差一點點，不用重畫
        if (el.clientWidth === W && Math.abs(el.clientHeight - H) < 4) return;
        W = el.clientWidth;
        H = el.clientHeight;
        clearTimeout(t);
        t = window.setTimeout(again, 120);
      });
      ro.observe(el);
      const mo = new MutationObserver(() => {
        if (m.dark !== document.documentElement.classList.contains("dark")) {
          measure();
          if (calm) paint(r.u, 0);
        }
      });
      mo.observe(document.documentElement, { attributeFilter: ["class"] });
      clean = () => {
        clearTimeout(t);
        io.disconnect();
        ro.disconnect();
        mo.disconnect();
        document.removeEventListener("visibilitychange", vis);
        r.destroy();
        rail.current = null;
      };
    });
    const list = timers.current;
    return () => {
      dead = true;
      list.forEach(clearTimeout);
      clean();
      void ac.current?.close().catch(() => {});
      ac.current = null;
      sound.current = null;
    };
  }, []);

  // 有新訊息就把對話捲到底，只捲對話，不動整頁
  useEffect(() => {
    if (!msgs.length) return;
    const el = log.current!;
    el.scrollTo({ top: el.scrollHeight, behavior: calmNow() ? "auto" : "smooth" });
  }, [msgs.length, typing]);

  function drive(to: number) {
    const r = rail.current;
    if (!r) return;
    leg.current = { from: r.u, to, t0: performance.now(), ms: Math.min(5200, 2000 + Math.abs(to - r.u) * 1100) };
    if (r.still) r.go(to);
  }
  const say = (x: Omit<Msg, "id">) => setMsgs((l) => [...l, { ...x, id: n.current++ }]);

  function ask(q: string, a: Line[]) {
    if (typing) return;
    const used = asked.length + 1;
    setAsked((x) => [...x, q]);
    tea.current = 1 - used / asks.length;
    say({ me: true, body: q });
    setTyping(true);
    let t = 0;
    a.forEach((line, i) => {
      // 車先動，話慢一點才到
      if (!calmNow()) t += line.wait ?? 0;
      const go = t;
      t += calmNow() ? 0 : i ? 1500 : 1100;
      if (line.to !== undefined) timers.current.push(window.setTimeout(() => drive(line.to!), go));
      timers.current.push(
        window.setTimeout(() => {
          say({ body: line.body, pic: line.pic });
          if (i === a.length - 1) setTyping(false);
        }, t),
      );
    });
  }
  function refill() {
    tea.current = 1;
    setAsked([]);
    setMsgs([]);
    log.current?.scrollTo({ top: 0 });
    drive(START);
  }

  async function toggleSound() {
    const on = !loudRef.current;
    loudRef.current = on;
    setLoud(on);
    // 要在手指按下的當下建立，iPhone 才會准
    if (on && !ac.current) {
      const c = (ac.current = new AudioContext());
      void c.resume().catch(() => {});
      try {
        const w = await import("@/components/home/rail/sound");
        const ride = await w.loadRide(c);
        if (ac.current !== c) return;
        sound.current = { ac: c, ...w.wire(c, ride) };
      } catch {
        if (ac.current === c) {
          ac.current = null;
          loudRef.current = false;
          setLoud(false);
          void c.close();
        }
        return;
      }
    }
    sound.current?.volume(loudRef.current ? 0.45 : 0);
  }

  const left = asks.filter((x) => !asked.includes(x.q));
  const shown = all ? posts : posts.slice(0, FIRST);

  return (
    <main className="bx" ref={root}>
      <h1 className="sr-only">日常碎念</h1>
      <div className="bx-win" ref={win}>
        <canvas
          ref={view}
          aria-hidden="true"
          onPointerDown={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            rail.current?.tap(e.clientX - b.left, e.clientY - b.top);
            slosh.current = 60;
          }}
        />
      </div>
      <canvas className="bx-room" ref={room} aria-hidden="true" />
      <div className="bx-light" ref={light} aria-hidden="true" />
      <canvas className="bx-live" ref={live} aria-hidden="true" />

      <button type="button" className="bx-sound" onClick={() => void toggleSound()} aria-pressed={loud} aria-label={loud ? "關聲音" : "開聲音"}>
        {loud ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      </button>
      {loud ? (
        <a className="bx-credit" href="https://commons.wikimedia.org/wiki/File:JRS_EC_kumoha121-16_takuma-kaiganji_122M_2008118.ogg" target="_blank" rel="noreferrer">
          JR 四國 121 系・錄音 Mitsuki-2368（CC BY-SA 3.0，經剪輯）
        </a>
      ) : null}

      <div className="bx-chat">
        <div className="bx-log" ref={log} aria-live="polite">
          <p className="bx-b">哈囉！我是威爾森，也可以叫我小森。</p>
          <p className="bx-b">我好像有點難懂，也有點難聊，但至少做出了一些東西。</p>
          {shown.map((p) => (
            <Link href={p.href} className={`bx-b bx-post ${p.cover ? "has-pic" : ""}`} key={p.href}>
              {p.cover ? <img src={p.cover} alt="" /> : null}
              <span>
                <b>{p.title}</b>
                <small>
                  {p.date}
                  {p.outside ? "　外部文章" : ""}
                </small>
              </span>
            </Link>
          ))}
          {posts.length > shown.length ? (
            <button type="button" className="bx-more" onClick={() => setAll(true)}>
              往前還有 {posts.length - shown.length} 篇
            </button>
          ) : null}
          {msgs.map((x) => (
            <div key={x.id} className={`bx-b is-new ${x.me ? "is-me" : ""} ${x.pic ? "is-pic" : ""}`}>
              {x.body}
            </div>
          ))}
          {typing ? (
            <div className="bx-b is-typing" aria-label="正在輸入">
              <i />
              <i />
              <i />
            </div>
          ) : null}
        </div>
        <div className="bx-ask">
          {left.map((x) => (
            <button key={x.q} type="button" onClick={() => ask(x.q, x.a)} aria-disabled={typing}>
              {x.q}
            </button>
          ))}
          {left.length === 0 && !typing ? (
            <>
              <button type="button" onClick={refill}>
                再來一杯
              </button>
              <a href="https://instagram.com/sleepy__wilson" target="_blank" rel="noreferrer">
                到 IG 找我聊聊！
              </a>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
