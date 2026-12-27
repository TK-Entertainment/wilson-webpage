"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./archive.css";

// 收藏：書、歌、電影、劇都擺在列車的行李架上，點一件就拿下來看
// 圖片來源：書封＝博客來、專輯封面＝Spotify、海報與劇照＝TMDB，版權屬原作者／出版社／片商。
export type ArchiveItem = {
  title: string;
  sub: string;
  year?: string;
  img: string;
  /** 電影：直式海報（大圖第一張）＋橫式劇照（之後幾張） */
  poster?: string;
  stills?: string[];
  /** 歌：Spotify 歌曲 id */
  spotify?: string;
  href?: string;
  note?: string;
  src: { label: string; url: string };
};
export type ArchiveTab = { key: string; kanji: string; en: string; items: ArchiveItem[] };

type Controller = {
  loadUri: (uri: string) => void;
  play: () => void;
  togglePlay: () => void;
  addListener: (
    ev: string,
    cb: (e: { data: { isPaused: boolean; position: number; duration: number } }) => void,
  ) => void;
};
type IFrameAPI = {
  createController: (
    el: HTMLElement,
    opts: { uri: string; width: string; height: number },
    cb: (c: Controller) => void,
  ) => void;
};
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
    __spotifyApi?: IFrameAPI;
  }
}
function loadApi(): Promise<IFrameAPI> {
  return new Promise((resolve) => {
    if (window.__spotifyApi) return resolve(window.__spotifyApi);
    window.onSpotifyIframeApiReady = (api) => {
      window.__spotifyApi = api;
      resolve(api);
    };
    if (!document.querySelector("script[data-spotify-api]")) {
      const s = document.createElement("script");
      s.src = "https://open.spotify.com/embed/iframe-api/v1";
      s.async = true;
      s.dataset.spotifyApi = "";
      document.body.appendChild(s);
    }
  });
}

const pad = (n: number) => String(n).padStart(2, "0");
const TAB: Record<string, string> = { books: "書", music: "歌", films: "電影", drama: "劇" };
const mmss = (ms: number) => `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}`;

export default function Archive({ tabs }: { tabs: ArchiveTab[] }) {
  const [t, setT] = useState(0);
  const [sel, setSel] = useState<number[]>(tabs.map(() => 0));
  const [swap, setSwap] = useState(0);
  const tab = tabs[t];
  const i = sel[t];
  const it = tab.items[i];
  const isMusic = !!it.spotify;
  const isFilm = !!it.stills;
  // 電影：第 0 張是海報，之後是劇照
  const [shot, setShot] = useState(0);
  const slides = isFilm ? [it.poster ?? it.img, ...(it.stills ?? [])] : [];
  const go = (d: number) => {
    setShot((n) => (n + d + slides.length) % slides.length);
    setSwap((n) => n + 1);
  };

  // ---- Spotify：切到「音」就先準備播放器，點歌的當下才能直接播（瀏覽器只允許點擊當下開始播放）----
  const host = useRef<HTMLDivElement>(null);
  const ctrl = useRef<Controller | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState({ p: 0, d: 0 });
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!isMusic || ctrl.current) return;
    let alive = true;
    loadApi().then((api) => {
      if (!alive || !host.current || ctrl.current) return;
      const box = document.createElement("div");
      host.current.appendChild(box);
      api.createController(box, { uri: `spotify:track:${it.spotify}`, width: "100%", height: 80 }, (c) => {
        ctrl.current = c;
        setReady(true);
        c.addListener("playback_update", (e) => {
          setPlaying(!e.data.isPaused);
          setPos({ p: e.data.position, d: e.data.duration });
          if (!e.data.isPaused) setHint(false);
        });
      });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMusic]);

  const pick = (k: number) => {
    setShot(0);
    setSel((s) => s.map((v, j) => (j === t ? k : v)));
    setSwap((n) => n + 1);
    const item = tab.items[k];
    if (item.spotify && ctrl.current) {
      ctrl.current.loadUri(`spotify:track:${item.spotify}`);
      ctrl.current.play();
      setHint(false);
      window.setTimeout(() => setHint(true), 1800);
    }
  };

  return (
    <div className="ax">
      <div className="ax-tabs" role="tablist" aria-label="收藏分類">
        {tabs.map((tb, k) => (
          <button
            key={tb.key}
            role="tab"
            type="button"
            aria-selected={k === t}
            onClick={() => {
              setT(k);
              setShot(0);
              setSwap((n) => n + 1);
            }}
          >
            {TAB[tb.key] ?? tb.kanji}
            <small>{tb.items.length}</small>
          </button>
        ))}
      </div>

      {/* 拿下來看的這一件 */}
      <div className={`ax-view v-${tab.key}`}>
        <div className="ax-stand">
          {isFilm ? (
            <div className="ax-screen">
              <div key={`${i}-${shot}-${swap}`} className="ax-in">
                {shot === 0 ? (
                  <>
                    {/* 海報後面墊一張放大、變暗的劇照 */}
                    <img className="fill" src={slides[1] ?? slides[0]} alt="" referrerPolicy="no-referrer" />
                    <img className="poster" src={slides[0]} alt={`《${it.title}》海報`} referrerPolicy="no-referrer" />
                  </>
                ) : (
                  <img className="still" src={slides[shot]} alt={`《${it.title}》劇照 ${shot}`} referrerPolicy="no-referrer" />
                )}
              </div>
              <button type="button" className="prev" onClick={() => go(-1)} aria-label="上一張">
                ◀
              </button>
              <button type="button" className="next" onClick={() => go(1)} aria-label="下一張">
                ▶
              </button>
              <span aria-live="polite">
                {shot + 1}／{slides.length}
              </span>
            </div>
          ) : (
            <div key={`${t}-${i}-${swap}`} className={`ax-in ${isMusic ? "ax-record" : "ax-book"}`}>
              {isMusic ? <span className={playing ? "disc spin" : "disc"} aria-hidden="true" style={{ ["--art" as string]: `url(${it.img})` }} /> : null}
              <img src={it.img} alt={it.title} referrerPolicy="no-referrer" />
            </div>
          )}
        </div>

        <div className="ax-meta">
          <h3>{it.href ? <Link href={it.href}>{it.title}</Link> : it.title}</h3>
          {it.sub ? <p>{it.sub}</p> : null}
          {it.year ? <p>{it.year} 年</p> : null}
          {it.note ? <p>{it.note}</p> : null}
          {it.href ? (
            <p>
              <Link className="rp-link" href={it.href}>
                讀我寫的心得
              </Link>
            </p>
          ) : null}
          {isMusic ? (
            <div className="ax-ctl">
              <button type="button" className="rp-btn" disabled={!ready} onClick={() => (playing ? ctrl.current?.togglePlay() : pick(i))}>
                {!ready ? "準備中" : playing ? "暫停" : "播放"}
              </button>
              {pos.d ? (
                <span>
                  {mmss(pos.p)}／{mmss(pos.d)}
                </span>
              ) : null}
              {hint && !playing ? <span>沒聲音的話，按下方播放器的 ▶</span> : null}
            </div>
          ) : null}
          <p>
            <a className="rp-link" href={it.src.url} target="_blank" rel="noopener noreferrer">
              在 {it.src.label} {isMusic ? "聽" : "看"}
            </a>
          </p>
        </div>
      </div>

      {/* Spotify 播放器；只在「歌」顯示 */}
      <div ref={host} className="ax-player" hidden={!isMusic} />

      {/* 行李架：全部擺在上面，點一件拿下來 */}
      <ul className={`ax-rack g-${tab.key}`}>
        {tab.items.map((x, k) => (
          <li key={x.title + k}>
            <button type="button" onClick={() => pick(k)} aria-pressed={k === i}>
              <span>
                <img src={x.img} alt="" loading="lazy" referrerPolicy="no-referrer" />
              </span>
              <b>{x.title}</b>
            </button>
          </li>
        ))}
      </ul>
      <p className="rp-note">圖片來源：書封 博客來、專輯封面 Spotify、海報與劇照 TMDB；版權屬原出版社、唱片公司、片商與電視台。</p>
    </div>
  );
}
