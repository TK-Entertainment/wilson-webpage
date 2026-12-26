"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TrainFront, Volume2, VolumeX } from "lucide-react";
import { Layers, Tilt } from "@/components/tarot/Card3D";
import HoldCard from "@/components/tarot/HoldCard";
import Ring from "@/components/tarot/Ring";
import { comeCloser, endMusic, hideMusic, musicOn, muteMusic, playMusic } from "@/components/tarot/music";
import { boardTrain, closePortal } from "@/components/tarot/portal";
import { tarotCards, type TarotCard } from "@/utils/tarot";
import { minorCards, suits } from "@/utils/tarotMinor";

// 完整一副牌：22 張大阿爾克那＋56 張小阿爾克那
const fullDeck: TarotCard[] = [...tarotCards, ...minorCards];

// 整副牌的分組：大阿爾克那一組，小阿爾克那依花色各一組
const groups = [
  { title: "大阿爾克那", cards: tarotCards },
  ...suits.map((s) => ({
    title: `${s.name}・${s.sphere}`,
    cards: minorCards.filter((c) => c.suit === s.key),
  })),
];

type Phase = "idle" | "shuffling" | "picking" | "reading";
type Pick = { card: TarotCard; reversed: boolean; flipped: boolean };
type ModeKey = "one" | "three" | "theme";

// theme：大小牌分開抽，第一張從大牌選主題，後兩張從小牌看細節
const MODES: { key: ModeKey; label: string; sub: string; slots: string[] }[] = [
  { key: "one", label: "抽一張", sub: "今日指引", slots: ["今日指引"] },
  { key: "three", label: "抽三張", sub: "過去、現在、未來", slots: ["過去", "現在", "未來"] },
  { key: "theme", label: "主題＋細節", sub: "一張大牌、兩張小牌", slots: ["主題", "現況", "建議"] },
];

// 每種抽法第 i 張牌要從哪一疊抽
function pileFor(mode: ModeKey, i: number) {
  if (mode !== "theme") return fullDeck;
  return i === 0 ? tarotCards : minorCards;
}

function shuffled<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function CardFace({ card }: { card: TarotCard }) {
  return (
    <img
      className="tcard"
      src={`/img/tarot/s/${card.key}.webp`}
      alt={`${card.name}・${card.animal}`}
      loading="lazy"
      draggable={false}
    />
  );
}

// 水上的浮燈：圍著牌一圈，近的大、遠的小；正前方留給按鈕。[左 %, 上 %, 大小]
const LIGHTS = [196, 176, 158, 142, 128, -16, 4, 22, 38, 52, 214, 232, 308, 326].map((d) => {
  const a = (d * Math.PI) / 180;
  const near = (Math.sin(a) + 1) / 2;
  return [50 + Math.cos(a) * 46, 71 + Math.sin(a) * 15, 0.26 + near * 0.62].map((n) => +n.toFixed(2));
});

// 從水面往上飄的光點。[左 %, 起點 %, 飄多久, 從第幾秒開始]
const MOTES = Array.from({ length: 14 }, (_, i) => [(i * 61.8 + 7) % 100, 66 + ((i * 37) % 22), 9 + ((i * 13) % 8), (i * 5.3) % 16].map((n) => +n.toFixed(1)));

export default function TarotTable() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<ModeKey>("one");
  const [deck, setDeck] = useState<TarotCard[]>(fullDeck);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [detail, setDetail] = useState<TarotCard | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [lit, setLit] = useState(false);
  const [loud, setLoud] = useState(false);
  const top = useRef<HTMLElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const dome = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const rings = useRef<HTMLDivElement>(null);
  const ringAt = useRef(0);
  const tray = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 進場：把穿越轉場的圓收起來，露出牌桌
  useEffect(() => {
    closePortal(true);
  }, []);

  // 離開：火車回來接人，穿過隧道再到下一頁。站內連結都一樣；開新分頁、頁內跳轉不攔
  const router = useRouter();
  const go = (href: string) => boardTrain(href, () => router.push(href));
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      const href = u.pathname + u.search + u.hash;
      boardTrain(href, () => router.push(href));
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [router]);

  // 配樂：預設關；坐車進來時車上的聲音開著，就接著播
  useEffect(() => {
    let dead = false;
    if (musicOn()) void playMusic().then((ok) => !dead && setLoud(ok));
    const vis = () => hideMusic(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      dead = true;
      document.removeEventListener("visibilitychange", vis);
      endMusic();
    };
  }, []);
  useEffect(() => comeCloser(lit), [lit]);
  function toggleSound() {
    if (loud) {
      muteMusic();
      setLoud(false);
    } else {
      setLoud(true);
      void playMusic().then(setLoud);
    }
  }

  const slots = MODES.find((m) => m.key === mode)!.slots;
  const count = slots.length;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const later = (f: () => void, ms: number) => timers.current.push(window.setTimeout(f, calm() ? 0 : ms));

  function start(m: ModeKey) {
    timers.current.forEach(clearTimeout);
    setMode(m);
    setPicks([]);
    setDeck(shuffled(pileFor(m, 0)));
    setPhase("shuffling");
    later(() => setPhase("picking"), 1500);
  }

  function pick(card: TarotCard, el: HTMLElement) {
    if (phase !== "picking" || picks.length >= count) return;
    const from = el.getBoundingClientRect();
    // 正逆位各一半
    const next = [...picks, { card, reversed: Math.random() < 0.5, flipped: false }];
    setPicks(next);
    // 牌從圈裡飛到下面的位置
    const to = tray.current?.children[picks.length] as HTMLElement | undefined;
    if (to && !calm()) {
      const r = to.getBoundingClientRect();
      const x = from.left + from.width / 2 - (r.left + r.width / 2);
      const y = from.top + from.height / 2 - (r.top + r.height / 2);
      requestAnimationFrame(() =>
        to.firstElementChild?.animate(
          [{ transform: `translate(${x}px, ${y}px) scale(${from.width / r.width})` }, { transform: "none" }],
          { duration: 620, easing: "cubic-bezier(.2,.8,.2,1)" },
        ),
      );
    }
    // 主題＋細節：選完大牌後換成小牌那一疊
    if (next.length < count && pileFor(mode, next.length) !== pileFor(mode, picks.length)) {
      setDeck(shuffled(pileFor(mode, next.length)));
    }
    if (next.length === count) {
      later(() => {
        setPhase("reading");
        top.current?.scrollIntoView({ block: "start" });
      }, 900);
    }
  }

  // 牌轉多少，太陽的光芒就跟著轉
  function turn(angle: number) {
    dome.current?.style.setProperty("transform", `translateZ(calc(var(--rad) * -1 - 60px)) rotateY(${-angle * 0.4}deg)`);
    // 石柱近的動得多、遠的動得少
    const sway = Math.sin((angle * Math.PI) / 90);
    rows.current.forEach((r, i) => r?.style.setProperty("transform", `translateX(${(sway * [11, 27][i]).toFixed(2)}px)`));
    if (night.current) night.current.style.transform = `rotate(${angle * 0.35}deg)`;
  }

  // 每轉過一張，祭壇外面的水盪開一圈
  function ripple() {
    const all = rings.current?.children;
    if (!all || calm()) return;
    all[ringAt.current++ % all.length].animate(
      [
        { transform: "scale(.9)", opacity: 0 },
        { transform: "scale(1.02)", opacity: 0.6, offset: 0.2 },
        { transform: "scale(1.5)", opacity: 0 },
      ],
      { duration: 3400, easing: "cubic-bezier(.2,.6,.4,1)" },
    );
  }

  function flip(i: number) {
    setPicks((ps) => ps.map((p, j) => (j === i ? { ...p, flipped: true } : p)));
  }

  function again() {
    setPhase("idle");
    setPicks([]);
    top.current?.scrollIntoView({ block: "start" });
  }

  const allOpen = picks.length === count && picks.every((p) => p.flipped);
  const rest = count - picks.length;
  const line =
    phase === "idle"
      ? "靜下心，想一個問題。"
      : phase === "shuffling"
        ? "洗牌中"
        : phase === "picking"
          ? rest === 0
            ? "牌選好了"
            : mode === "theme"
              ? picks.length === 0
                ? "先從 22 張大牌選 1 張，當作主題"
                : `再從 56 張小牌選 ${rest} 張，看細節`
              : `憑直覺選 ${rest} 張：轉到想要的，點它`
          : allOpen
            ? ""
            : "想著你的問題，按住牌不放";

  return (
    <div className="tarot">
      <section className={`tt-stage is-${phase} ${lit ? "is-lit" : ""}`} ref={top}>
        {/* 黎明前的神殿：按住牌天就亮（圖由 scripts/tarot-temple 打光、畫） */}
        <div className="tt-lake" aria-hidden="true">
          <div>
            <div className="tt-night" />
            <div className="tt-rays">
              <div ref={night} />
            </div>
            {/* 前面兩排石柱，進場時鏡頭從中間拉開 */}
            {["mid", "near"].map((d, i) => (
              <div
                key={d}
                className={`tt-pillars is-${d}`}
                ref={(el) => {
                  rows.current[i] = el;
                }}
              />
            ))}
            <div className="tt-dawn" />
            <div className="tt-altar">
              <div ref={rings}>
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            {/* 56 張小牌圍成兩層，像穹頂 */}
            <div className="tt-dome">
              <div ref={dome}>
                {[0, 1].map((row) => (
                  <div key={row}>
                    {minorCards.slice(row * 28, row * 28 + 28).map((c, i) => (
                      <i key={c.key} style={{ ["--i" as string]: i, backgroundPosition: `${((i % 14) / 13) * 100}% ${((row * 2 + Math.floor(i / 14)) / 3) * 100}%` }} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="tt-mist">
              <i />
              <i />
            </div>
            <div className="tt-lights">
              {LIGHTS.map(([x, y, k], i) => (
                <i key={i} style={{ left: `${x}%`, top: `${y}%`, ["--k" as string]: k, ["--i" as string]: i }} />
              ))}
            </div>
            <div className="tt-motes">
              {MOTES.map(([x, y, t, d], i) => (
                <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${t}s`, animationDelay: `${-d}s` }} />
              ))}
            </div>
          </div>
        </div>
        <button type="button" className={`tt-sound ${loud ? "is-on" : ""}`} onClick={toggleSound} aria-pressed={loud} aria-label={loud ? "關配樂" : "開配樂"}>
          {loud ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
        <button type="button" className="tt-leave" aria-label="上車離開，回首頁" onClick={() => go("/")}>
          <TrainFront aria-hidden="true" />
          <span>上車離開</span>
        </button>
        <header className="tt-head">
          <h1>來抽一張牌</h1>
          <p aria-live="polite">{line}</p>
        </header>

        {phase !== "reading" ? (
          <Ring
            mode={phase === "idle" ? "show" : phase === "shuffling" ? "spin" : "pick"}
            deck={deck}
            taken={new Set(picks.map((p) => p.card.key))}
            onPick={pick}
            onOpen={setDetail}
            onTurn={turn}
            onStep={ripple}
          />
        ) : null}

        {phase === "idle" ? (
          <div className="tt-modes">
            {MODES.map((m) => (
              <button key={m.key} type="button" onClick={() => start(m.key)}>
                <b>{m.label}</b>
                <span>{m.sub}</span>
              </button>
            ))}
          </div>
        ) : null}

        {phase === "shuffling" || phase === "picking" ? (
          <div className="tt-tray" ref={tray}>
            {slots.map((l, i) => (
              <div key={l}>
                <span className={picks[i] ? "is-in" : ""}>
                  {picks[i] ? <img src="/img/tarot/back.webp" alt="" /> : null}
                </span>
                {l}
              </div>
            ))}
          </div>
        ) : null}

        {phase === "reading" ? (
          <div className={`tt-read n${count}`}>
            {picks.map((p, i) => {
              const m = p.reversed ? p.card.rev : p.card.up;
              return (
                <article key={p.card.key} style={{ ["--i" as string]: i }} className={p.flipped ? "is-open" : ""}>
                  <h2>{slots[i]}</h2>
                  <HoldCard card={p.card} reversed={p.reversed} open={p.flipped} label={slots[i]} onOpen={() => flip(i)} onHold={setLit} />
                  <div className="tt-text" aria-live="polite">
                    {p.flipped ? (
                      <>
                        <h3>
                          {p.card.name}・{p.card.animal}
                          <small>{p.reversed ? "逆位" : "正位"}</small>
                        </h3>
                        <p className="tt-kw">{m.kw}</p>
                        <p>{m.text}</p>
                      </>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
        {phase === "reading" && allOpen ? (
          <button type="button" className="tt-btn" onClick={again}>
            再抽一次
          </button>
        ) : null}
      </section>

      <section className="tt-all" aria-labelledby="tarot-all">
        <h2 id="tarot-all">整副牌</h2>
        <p>一共 78 張，點任何一張看正位和逆位的牌義。</p>
        <button
          type="button"
          className="tt-btn"
          aria-expanded={showAll}
          aria-controls="tarot-grid"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "收起來" : "全部攤開"}
        </button>
        {showAll ? (
          <div id="tarot-grid">
            {groups.map((g) => (
              <div key={g.title} className="tt-group">
                <h3>{g.title}</h3>
                <div className="tt-grid">
                  {g.cards.map((c) => (
                    <button type="button" key={c.key} onClick={() => setDetail(c)}>
                      <CardFace card={c} />
                      <span>
                        {c.name}・{c.animal}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        <p className="tt-credit">
          配樂：吟唱 <a href="https://freesound.org/people/womb_affliction/sounds/586315/">Katarina Rose</a>、大提琴{" "}
          <a href="https://freesound.org/s/516188/">aarrnnoo</a>、手鼓 <a href="https://freesound.org/s/362638/">kstnbass</a>（以上{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>，經剪輯、混音）、中提琴 malupeeters、杜杜克 ethnictune（CC0），錄音來自 Freesound。
        </p>
      </section>

      {detail ? <Detail card={detail} onClose={() => setDetail(null)} /> : null}
    </div>
  );
}

function Detail({ card, onClose }: { card: TarotCard; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // 不在卸載時呼叫 close()：開發模式會先卸載再掛載一次，close 會觸發 onClose 把視窗清掉
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) {
      d.showModal();
      d.scrollTop = 0; // 瀏覽器會自己捲到「關閉」鈕，手機上牌就被切掉
    }
  }, []);
  return (
    <dialog
      ref={ref}
      className="tt-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="tt-dialog-title"
    >
      <div className="tt-dialog-body">
        <div className="tt-big">
          <Tilt>
            <Layers id={card.key} alt={`${card.name}・${card.animal}`} />
          </Tilt>
        </div>
        <div>
          <h2 id="tt-dialog-title">
            {card.name}・{card.animal}
          </h2>
          <h3>
            正位：{card.up.kw}
          </h3>
          <p>{card.up.text}</p>
          <h3>
            逆位：{card.rev.kw}
          </h3>
          <p>{card.rev.text}</p>
          <button type="button" className="tt-btn" onClick={onClose}>
            關閉
          </button>
        </div>
      </div>
    </dialog>
  );
}
