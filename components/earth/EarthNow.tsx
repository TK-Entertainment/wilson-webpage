"use client";

// 今日地球：整頁一張世界地圖，火車輪流開到「現在最該看的」幾件事；點地圖上任何一件，車就開過去。
// 資料與重要度算法在 feeds.ts，畫面在 globe.ts
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calmNow, mount } from "@/components/rail-page/stage";
import type { Globe, Show } from "./globe";
import {
  DAY,
  LEVEL,
  TW,
  ago,
  km,
  loadAlerts,
  loadNatural,
  loadQuakes,
  toEvents,
  tpe,
  type Alert,
  type Ev,
  type Natural,
  type Quake,
} from "./feeds";

const REFRESH = 5 * 60 * 1000;
const PATROL = 11000; // 每一站停多久（含開過去的時間）
const QUEUE = 6;

type Status = "loading" | "ok" | "error";

/* ---------------- 主元件 ---------------- */

const LV = ["#f3c64e", "#f0813a", "#e8614f"]; // 注意、警戒、危險

export default function EarthNow() {
  const [quakes, setQuakes] = useState<Quake[]>([]);
  const [nat, setNat] = useState<Natural[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [st, setSt] = useState<{ eq: Status; nat: Status; alert: Status }>({
    eq: "loading",
    nat: "loading",
    alert: "loading",
  });
  const [updated, setUpdated] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [show, setShow] = useState<Show>({
    eq: true,
    nat: true,
    alert: true,
    plates: true,
  });
  const [idx, setIdx] = useState(0); // 巡邏到第幾件
  const [manual, setManual] = useState<string | null>(null); // 使用者自己點的那件
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<"all" | "eq" | "nat" | "alert">("all");
  const cv = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const run = async <T,>(
      k: "eq" | "nat" | "alert",
      f: () => Promise<T>,
      set: (v: T) => void,
    ) => {
      try {
        set(await f());
        setSt((s) => ({ ...s, [k]: "ok" }));
      } catch {
        setSt((s) => ({ ...s, [k]: "error" }));
      }
    };
    await Promise.all([
      run("eq", loadQuakes, setQuakes),
      run("nat", loadNatural, setNat),
      run("alert", loadAlerts, setAlerts),
    ]);
    setUpdated(Date.now());
  }, []);

  useEffect(() => {
    setNow(Date.now());
    refresh();
    const a = setInterval(refresh, REFRESH);
    const b = setInterval(() => setNow(Date.now()), 20000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [refresh]);

  // 重要度只在資料更新時重算（不跟著每秒的時鐘跑）
  const evs = useMemo(
    () => toEvents(quakes, nat, alerts, updated ?? Date.now()),
    [quakes, nat, alerts, updated],
  );
  const byKey = useMemo(() => new Map(evs.map((e) => [e.key, e])), [evs]);
  const queue = useMemo(
    () =>
      evs
        .filter((e) => !e.past)
        .sort((a, b) => b.score - a.score)
        .slice(0, QUEUE),
    [evs],
  );

  // 巡邏：每 PATROL 毫秒換下一件；使用者點了別的、或按暫停就停
  useEffect(() => {
    if (paused || manual || queue.length < 2) return;
    const t = setTimeout(() => setIdx((i) => (i + 1) % queue.length), PATROL);
    return () => clearTimeout(t);
  }, [idx, paused, manual, queue.length]);

  const focus: Ev | undefined =
    (manual && byKey.get(manual)) || queue[idx % Math.max(1, queue.length)];
  const queuePos = focus ? queue.findIndex((e) => e.key === focus.key) : -1;

  const pick = useCallback((key: string) => setManual(key), []);
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("./globe").then(({ Globe }) => {
      const c = cv.current;
      if (dead || !c) return;
      const g = new Globe(c, calmNow());
      globe.current = g;
      const off = mount(g);
      setReady(true);
      let d: { x: number; y: number; ox: number; oy: number; moved: boolean; id: number } | null = null;
      const pos = (e: PointerEvent) => {
        const b = c.getBoundingClientRect();
        return [e.clientX - b.left, e.clientY - b.top] as const;
      };
      const down = (e: PointerEvent) => {
        const [x, y] = pos(e);
        d = { x, y, ox: g.drag.x, oy: g.drag.y, moved: false, id: e.pointerId };
      };
      const move = (e: PointerEvent) => {
        const [x, y] = pos(e);
        if (!d) {
          c.style.cursor = g.hit(x, y) ? "pointer" : "grab";
          return;
        }
        if (d.id !== e.pointerId) return;
        if (!d.moved && Math.hypot(x - d.x, y - d.y) > 6) {
          d.moved = true;
          c.setPointerCapture(e.pointerId);
          c.style.cursor = "grabbing";
          setPaused(true); // 自己拉地圖時，車先停著
        }
        if (d.moved) {
          g.drag = { x: d.ox - (x - d.x), y: e.pointerType === "mouse" ? d.oy - (y - d.y) : d.oy };
          g.poke();
        }
      };
      const up = (e: PointerEvent) => {
        if (d && !d.moved && e.type === "pointerup") {
          const h = g.hit(...pos(e));
          if (h) pickRef.current(h);
        }
        d = null;
        c.style.cursor = "";
      };
      c.addEventListener("pointerdown", down);
      c.addEventListener("pointermove", move);
      c.addEventListener("pointerup", up);
      c.addEventListener("pointercancel", up);
      clean = off;
    });
    return () => {
      dead = true;
      clean();
    };
  }, []);

  const [fk, flng, flat] = [focus?.key, focus?.lng, focus?.lat];
  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    g.data = { quakes, nat, alerts };
    g.show = show;
    if (fk && flng !== undefined && flat !== undefined) g.go({ key: fk, lng: flng, lat: flat });
    g.poke();
  }, [ready, quakes, nat, alerts, show, fk, flng, flat]);

  const day = quakes.filter((q) => now - q.time < DAY);
  const biggest = quakes.reduce<Quake | undefined>((b, q) => (!b || q.mag > b.mag ? q : b), undefined);
  const nearTW = quakes.reduce<{ q: Quake; d: number } | undefined>((b, q) => {
    const d = km(q, TW);
    return !b || d < b.d ? { q, d } : b;
  }, undefined);
  const log = useMemo(
    () => evs.filter((e) => filter === "all" || e.kind === filter).sort((a, b) => b.time - a.time).slice(0, 60),
    [evs, filter],
  );
  const lost = Object.values(st).filter((v) => v === "error").length;
  const waiting = Object.values(st).every((v) => v === "loading");
  const lvl = focus ? LEVEL[focus.level] : LEVEL[0];
  const jump = (n: number) => {
    if (!queue.length) return;
    const from = queuePos >= 0 ? queuePos : idx;
    setManual(null);
    setIdx((from + n + queue.length) % queue.length);
    setPaused(true);
  };
  const prev = queue.length > 1 && queue[((queuePos >= 0 ? queuePos : 0) - 1 + queue.length) % queue.length];
  const next = queue.length > 1 && queue[((queuePos >= 0 ? queuePos : -1) + 1) % queue.length];
  const running = !manual && !paused;
  const top = () => window.scrollTo({ top: 0, behavior: calmNow() ? "auto" : "smooth" });

  return (
    <main className="rp en">
      <canvas ref={cv} className="rp-bg" role="img" aria-label="世界地圖：近期地震、自然事件與災害警報的位置，夜晚的地方比較暗" />
      <div className="rp-over">
        <div className="rp-first en-first">
          <div className="rp-sign en-title">
            <p>此刻的</p>
            <h1>今日地球</h1>
            <p className="band">
              <span>哪裡在搖、哪裡在燒、</span>
              <span>哪裡有颱風</span>
            </p>
          </div>

          {/* 這一站的牌子 */}
          <section className="rp-sign en-stop" style={{ ["--lv" as string]: LV[focus?.level ?? 0] }}>
            {focus ? (
              <>
                <p className="lv">
                  {lvl.zh}
                  <span>{ago(focus.time, now || focus.time)}</span>
                </p>
                <h2>{focus.title}</h2>
                <p className="why">{focus.why}</p>
                <dl>
                  {focus.rows.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                {focus.url ? (
                  <a className="rp-link" href={focus.url} rel="noreferrer" target="_blank">
                    看原始資料
                  </a>
                ) : null}
              </>
            ) : (
              <p className="why">{waiting ? "等資料進來" : lost === 3 ? "三個來源暫時都抓不到，5 分鐘後會再試一次" : "現在沒有要特別看的事"}</p>
            )}
            {queue.length > 1 ? (
              <div className="en-next">
                <button type="button" onClick={() => jump(-1)}>
                  <span>◀ 上一站</span>
                  {prev ? prev.title : null}
                </button>
                <button type="button" onClick={() => jump(1)}>
                  <span>下一站 ▶</span>
                  {next ? next.title : null}
                </button>
              </div>
            ) : null}
            {queue.length > 1 ? (
              <button
                type="button"
                className="en-run"
                onClick={() => {
                  if (running) return setPaused(true);
                  setManual(null);
                  setPaused(false);
                  if (globe.current) globe.current.drag = { x: 0, y: 0 };
                }}
              >
                {running ? "火車會自己開往下一站，按這裡停下" : "讓火車繼續開"}
              </button>
            ) : null}
          </section>

          {/* 圖例兼開關 */}
          <div className="en-legend" role="group" aria-label="地圖上要看什麼">
            <button type="button" aria-pressed={show.eq} onClick={() => setShow((v) => ({ ...v, eq: !v.eq }))}>
              地震
              <i style={{ background: "#f0813a" }} />淺
              <i style={{ background: "#f3c64e" }} />中
              <i style={{ background: "#4fc3b4" }} />深
            </button>
            <button type="button" aria-pressed={show.nat} onClick={() => setShow((v) => ({ ...v, nat: !v.nat }))}>
              <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">
                <path d="M1 0h2v16H1z" fill="#17182a" />
                <path d="M3 0l11 4.5L3 9z" fill="#f0813a" />
              </svg>
              自然事件
            </button>
            <button type="button" aria-pressed={show.alert} onClick={() => setShow((v) => ({ ...v, alert: !v.alert }))}>
              <svg width="17" height="15" viewBox="0 0 17 15" aria-hidden="true">
                <path d="M8.5 1L16 14H1z" fill="#f0a03a" stroke="#17182a" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              災害警報
            </button>
            <button type="button" aria-pressed={show.plates} onClick={() => setShow((v) => ({ ...v, plates: !v.plates }))}>
              <i className="ln" />
              板塊邊界
            </button>
          </div>
        </div>

        <section className="rp-board">
          <h2>這幾天的地球</h2>
          <dl className="en-stats">
            <div>
              <dt>24 小時內 M4.5 以上地震</dt>
              <dd>{st.eq === "ok" ? day.length : "–"}</dd>
            </div>
            <div>
              <dt>這星期最大</dt>
              <dd>{biggest ? `M${biggest.mag.toFixed(1)}` : "–"}</dd>
            </div>
            <div>
              <dt>進行中的自然事件</dt>
              <dd>{st.nat === "ok" ? nat.length : "–"}</dd>
            </div>
            <div>
              <dt>進行中的災害警報</dt>
              <dd>{st.alert === "ok" ? alerts.filter((a) => a.current).length : "–"}</dd>
            </div>
            {nearTW ? (
              <div>
                <dt>離台灣最近的地震</dt>
                <dd>
                  M{nearTW.q.mag.toFixed(1)}
                  <small>{Math.round(nearTW.d).toLocaleString("zh-TW")} 公里</small>
                </dd>
                <button
                  type="button"
                  className="rp-link"
                  onClick={() => {
                    pick(`eq:${nearTW.q.id}`);
                    top();
                  }}
                >
                  開過去看
                </button>
              </div>
            ) : null}
          </dl>
        </section>

        <section className="rp-board en-log">
          <h2>時刻表</h2>
          <div className="en-tabs" role="tablist" aria-label="只看哪一種">
            {(
              [
                ["all", "全部"],
                ["eq", "地震"],
                ["nat", "自然事件"],
                ["alert", "災害警報"],
              ] as const
            ).map(([k, zh]) => (
              <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>
                {zh}
              </button>
            ))}
          </div>
          {log.length ? (
            <ol>
              {log.map((e) => (
                <li key={e.key}>
                  <button
                    type="button"
                    aria-current={focus?.key === e.key || undefined}
                    onClick={() => {
                      pick(e.key);
                      top();
                    }}
                  >
                    <time>{tpe(e.time)}</time>
                    <b>{e.title}</b>
                    <i style={{ background: LV[e.level] }}>{LEVEL[e.level].zh}</i>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p>{waiting ? "等資料進來" : "沒有符合的事件"}</p>
          )}
          <p className="rp-note">
            {lost ? `有 ${lost} 個來源暫時抓不到，5 分鐘後會再試一次。` : null}
            每 5 分鐘更新一次{updated ? `，上次 ${tpe(updated, false)}` : ""}。資料來源：
            <a href="https://earthquake.usgs.gov/earthquakes/feed/" rel="noreferrer">USGS 即時地震</a>、
            <a href="https://eonet.gsfc.nasa.gov/" rel="noreferrer">NASA EONET</a>、
            <a href="https://www.gdacs.org/" rel="noreferrer">GDACS</a>
            ；底圖 Natural Earth、板塊邊界 PB2002（Bird 2003）。先看哪一件是這個網站自己排的（規模、警報等級、離台灣遠近），不是官方分級。時間一律為台北時間。台灣附近的地震以
            <a href="https://scweb.cwa.gov.tw/" rel="noreferrer">中央氣象署</a>
            為準。
          </p>
        </section>
      </div>
    </main>
  );
}
