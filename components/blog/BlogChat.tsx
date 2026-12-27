"use client";

// 日常碎念首頁：坐在火車窗邊跟我聊天。問一句，車就往那句話的風景開。
// 回答都取自〈Hello World!〉和文章、打卡裡本人寫過的話
import Link from "next/link";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Rail } from "@/components/home/rail/engine";
import type { RailSound } from "@/components/home/rail/sound";

export type Post = { href: string; title: string; date: string; description: string; cover?: string; outside: boolean };
type Props = {
  posts: Post[];
  tags: { name: string; href: string }[];
  trip: { text: string; src: string; alt: string } | null;
};
type Msg = { id: number; me?: boolean; pic?: boolean; body: ReactNode };
/** to：講這句的時候車要開到哪（0–5，跟首頁的站同一條線）；wait：先看一會兒風景再往下講 */
type Line = { body: ReactNode; pic?: boolean; to?: number; at?: string; wait?: number };

const START = 1.02;
const IDLE = "問一句，列車就開去那裡";
const FIRST = 4;
const calmNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function BlogChat({ posts, tags, trip }: Props) {
  const asks: { q: string; to: string; a: Line[] }[] = [
    {
      q: "在練什麼運動？",
      to: "往 海底",
      a: [{ body: "最近在練習游泳。", to: 3 }, { body: "開始喜歡上那種自由在水裡的感覺，雖然還是不會滑手跟換氣。" }],
    },
    ...(trip
      ? [
          {
            q: "最近去了哪？",
      to: "往 山裡",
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
      to: "往 星空・地底",
      a: [
        { body: "師範大學地科系。最初讓我喜歡上科學的是天文。", to: 0.3, at: "星空" },
        { body: "但念著念著，發現自己喜歡地球物理和地震。", to: 4.97, at: "地底", wait: 3400 },
      ],
    },
    {
      q: "你會畫畫喔？",
      to: "往 港邊",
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
      to: "到處繞",
      a: [
        { body: "對「為什麼」停不下來的那種人。", to: 2.4, at: "隧道" },
        { body: "腦袋裡同時開著很多分頁，常常一個問題還沒想完，", to: 1.75, at: "海邊" },
        { body: "就會因為其他問題而去想下一個。", to: 2.15, at: "岩層" },
      ],
    },
    {
      q: "有哪些主題？",
      to: "往 岩層",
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
    { q: "要不要出門？", to: "往 山城", a: [{ body: "快約我出門！", to: 3.74 }] },
  ];

  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const wall = useRef<HTMLCanvasElement>(null);
  const blind = useRef<HTMLCanvasElement>(null);
  const cup = useRef<HTMLCanvasElement>(null);
  const band = useRef<HTMLElement>(null);
  const steam = useRef<HTMLCanvasElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const rail = useRef<Rail | null>(null);
  const leg = useRef({ from: START, to: START, t0: 0, ms: 1 });
  const tea = useRef(1);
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
  // 路線圖上面那行：平常寫怎麼玩，開車時寫往哪裡
  const [sign, setSign] = useState(IDLE);
  // 小火車停在第幾站，-1 是還沒出發
  const [stop, setStop] = useState(-1);

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    const calm = calmNow();
    void Promise.all([import("@/components/home/rail/engine"), import("./cabin")]).then(([{ Rail }, cabin]) => {
      const [el, cv, wl, bl, cp, st, bd] = [root.current, view.current, wall.current, blind.current, cup.current, steam.current, band.current];
      if (dead || !el || !cv || !wl || !bl || !cp || !st || !bd) return;
      const r = new Rail(cv, 0, calm, true);
      rail.current = r;
      r.intro = 0;
      r.u = r.want = START;
      leg.current.t0 = performance.now();
      const so = st.getContext("2d")!;
      const night = () => document.documentElement.classList.contains("dark");
      let drawn = -1;
      let level = tea.current;
      let last = performance.now();
      const paint = (u: number, speed: number) => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        level = calm ? tea.current : level + (tea.current - level) * (1 - Math.exp(-dt * 1.6));
        const lv = Math.round(level * 60) / 60;
        if (lv !== drawn) cabin.drawTea(cp, (drawn = lv), night());
        cabin.drawSteam(so, st.width, st.height, now / 1000, level);
        el.style.setProperty("--light", cabin.lightAt(u));
        // 車開得快就輕輕晃
        const k = Math.min(1, Math.abs(speed) / 2200);
        el.style.setProperty("--bob", `${(Math.sin(now / 92) * 0.7 * k + Math.sin(now / 310) * 0.9 * k).toFixed(2)}px`);
      };
      const measure = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        st.width = Math.round(st.clientWidth * dpr);
        st.height = Math.round(st.clientHeight * dpr);
        const w = cv.parentElement!;
        const box = { x: w.offsetLeft, y: w.offsetTop, w: w.offsetWidth, h: w.offsetHeight };
        cabin.drawWall(wl, box, bd.offsetTop, Number.parseFloat(getComputedStyle(w).borderRadius), night());
        cabin.drawBlind(bl, night());
        drawn = -1;
        paint(r.u, 0);
        el.classList.add("is-on");
      };
      measure();
      // 切換深淺色＝車廂開關燈
      const theme = new MutationObserver(measure);
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      r.onReady = () => cv.classList.add("is-on");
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
      if (calm) r.go(START);

      const vis = () => {
        if (!document.hidden && el.getBoundingClientRect().bottom > 0) return r.start();
        r.stop();
        sound.current?.hush();
      };
      const io = new IntersectionObserver(vis);
      io.observe(el);
      document.addEventListener("visibilitychange", vis);
      let W = cv.clientWidth;
      let H = cv.clientHeight;
      let t = 0;
      const ro = new ResizeObserver(() => {
        if (cv.clientWidth === W && Math.abs(cv.clientHeight - H) < 4) return;
        W = cv.clientWidth;
        H = cv.clientHeight;
        clearTimeout(t);
        t = window.setTimeout(() => {
          r.resize();
          measure();
        }, 120);
      });
      ro.observe(cv);
      clean = () => {
        clearTimeout(t);
        io.disconnect();
        ro.disconnect();
        theme.disconnect();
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

  const arrive = useRef(0);
  useEffect(() => () => clearTimeout(arrive.current), []);
  function drive(to: number, name: string) {
    const r = rail.current;
    if (!r) return;
    leg.current = { from: r.u, to, t0: performance.now(), ms: Math.min(5200, 2000 + Math.abs(to - r.u) * 1100) };
    setSign(name === IDLE ? IDLE : `往 ${name}`);
    clearTimeout(arrive.current);
    if (name !== IDLE) arrive.current = window.setTimeout(() => setSign(`${name} 到了`), r.still ? 0 : leg.current.ms - 200);
    if (r.still) r.go(to);
  }
  const say = (x: Omit<Msg, "id">) => setMsgs((l) => [...l, { ...x, id: n.current++ }]);

  function ask({ q, to: name, a }: (typeof asks)[number], i: number) {
    if (typing) return;
    const used = asked.includes(q) ? asked : [...asked, q];
    setAsked(used);
    setStop(i);
    tea.current = 1 - used.length / asks.length;
    say({ me: true, body: q });
    setTyping(true);
    let t = 0;
    a.forEach((line, k) => {
      // 車先動，話慢一點才到
      if (!calmNow()) t += line.wait ?? 0;
      const go = t;
      t += calmNow() ? 0 : k ? 1500 : 1100;
      if (line.to !== undefined) timers.current.push(window.setTimeout(() => drive(line.to!, line.at ?? name.slice(2)), go));
      timers.current.push(
        window.setTimeout(() => {
          say({ body: line.body, pic: line.pic });
          if (k === a.length - 1) setTyping(false);
        }, t),
      );
    });
  }
  function refill() {
    tea.current = 1;
    setAsked([]);
    setMsgs([]);
    setStop(-1);
    log.current?.scrollTo({ top: 0 });
    drive(START, IDLE);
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

  const done = asked.length === asks.length && !typing;
  const shown = all ? posts : posts.slice(0, FIRST);

  return (
    <main className="bx" ref={root}>
      <canvas className="bx-wall" ref={wall} aria-hidden="true" />
      <i className="bx-light" aria-hidden="true" />
      <div className="bx-win">
        <canvas
          ref={view}
          aria-hidden="true"
          onPointerDown={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            rail.current?.tap(e.clientX - b.left, e.clientY - b.top);
          }}
        />
        <i aria-hidden="true" />
        <canvas className="bx-blind" ref={blind} aria-hidden="true" />
        <button type="button" className="bx-sound" onClick={() => void toggleSound()} aria-pressed={loud}>
          {loud ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          {loud ? "關聲音" : "開聲音"}
        </button>
        {loud ? (
          <a className="bx-credit" href="https://commons.wikimedia.org/wiki/File:JRS_EC_kumoha121-16_takuma-kaiganji_122M_2008118.ogg" target="_blank" rel="noreferrer">
            JR 四國 121 系・錄音 Mitsuki-2368（CC BY-SA 3.0，經剪輯）
          </a>
        ) : null}
      </div>
      <div className="bx-tea" aria-hidden="true">
        <canvas className="bx-steam" ref={steam} />
        <canvas className="bx-cup" ref={cup} />
      </div>

      <div className="bx-side">
        <div className="bx-log" ref={log}>
          <header>
            <h1>日常碎念</h1>
            <p>生活裡的大小事、心情和讀書心得</p>
          </header>
          <ul className="bx-posts" aria-label="文章">
            {shown.map((p) => (
              <li key={p.href}>
                <Link href={p.href}>
                  <span>
                    <b>{p.title}</b>
                    <small>
                      {p.date}
                      {p.outside ? "　外部文章" : ""}
                    </small>
                  </span>
                  {p.cover ? <img src={p.cover} alt="" /> : null}
                </Link>
              </li>
            ))}
          </ul>
          {posts.length > shown.length ? (
            <button type="button" className="bx-more" onClick={() => setAll(true)}>
              看更早的 {posts.length - shown.length} 篇
            </button>
          ) : null}
          <div className="bx-talk" aria-live="polite">
            {msgs.map((x) => (
              <div key={x.id} className={`bx-b ${x.me ? "is-me" : ""} ${x.pic ? "is-pic" : ""}`}>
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
        </div>
      </div>

      <section className="bx-ask" ref={band} aria-labelledby="bx-ask">
        <header>
          <h2 id="bx-ask" aria-live="polite">
            <span key={done ? "done" : sign}>{done ? "茶喝完了" : sign}</span>
          </h2>
          {done ? (
            <>
              <button type="button" onClick={refill}>
                再來一杯
              </button>
              <a href="https://instagram.com/sleepy__wilson" target="_blank" rel="noreferrer">
                到 IG 找我聊聊！
              </a>
            </>
          ) : null}
        </header>
        <ul style={{ "--n": asks.length, "--at": stop } as CSSProperties}>
          <li className="bx-train" aria-hidden="true">
            <svg viewBox="0 0 54 20">
              <path d="M2 1h36c8 0 13 7 14 14v2H2z" fill="#fbf5e6" />
              <path d="M2 12h49l1 3H2z" fill="#e8923f" />
              <path d="M2 15h50v3H2z" fill="#3a4c8c" />
              <path d="M6 4h6v5H6zM15 4h6v5h-6zM24 4h6v5h-6zM35 4h3c4 0 6 3 8 5H35z" fill="#1b2650" />
            </svg>
          </li>
          {asks.map((x, i) => (
            <li key={x.q}>
              <button type="button" className={`${asked.includes(x.q) ? "is-asked" : ""} ${stop === i ? "is-here" : ""}`} aria-disabled={typing} onClick={() => ask(x, i)}>
                <b>{x.q}</b>
                <small>{x.to}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
