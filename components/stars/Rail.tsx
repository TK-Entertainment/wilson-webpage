"use client";

// 知識星圖：銀河鐵道。點進來先穿過網站的雜訊，拿到一張綠色車票，上車就到銀河車站。
// 四條路線＝四門課，一站＝一篇筆記，站旁天空的三角標＝那一頁的名詞；跨科連線可以轉乘。
// 靈感與細節出自宮澤賢治《銀河鐵道之夜》（公有領域）：銀河車站的閃光、三角標、綠色車票、玻璃的呼子。
// 畫面照 D′ 定稿：黃昏的雲海上出發，越往後的站越高，天色越暗，最後整條銀河拱在頭上；電車只遠看；轉乘是一道白光。
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { HUB, HUB_Y, STRIDE, SUN, UP, add, buildRail, cross, dot, lerp3, lookAt, mul, mulMat, nightAt, norm, perspective, project, sideOf, sub, trackAt, type Mat, type RailData, type Station, type TermStar, type V3 } from "./rail-world";
import type { Renderer } from "./rail-three";
import { makeSfx, type Sfx } from "./sfx";
import { RailTicket } from "./RailTicket";
import { ASSETS } from "./rail-assets";

const SEEN = "ks-seen-v1"; // 和舊版星圖共用：讀過的名詞
const RAIL = "ks-rail-v1"; // 到過的站
const SND = "ks-sound"; // 火車音效：預設開，訪客自己關過才記住
const RADIO = "ks-radio"; // 車內廣播（深海呼吸〈銀河列車〉）：預設開，上車就播
const RADIO_SRC = "https://player.bilibili.com/player.html?bvid=BV1UvSPBUE6H&autoplay=1&danmaku=0&high_quality=0";
const HINT = "ks-rail-hint"; // 看過「點星看解釋」的提示就不再出現

type Mode = "gate" | "hero" | "ticket" | "hub" | "ride" | "station" | "map";
type Pose = { eye: V3; dir: V3; fov?: number };
// 車：s0、s1 是電車中心在路線上的位置
type Ride = { line: number; s0: number; s1: number; t0: number; dur: number; to: Station | null };
const PARK = 40; // 在銀河車站等車時，電車中心離路線起點多遠

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const now = () => performance.now() / 1000;
// 加速、等速、減速：前後各 a 的時間在加減速
const AC = 0.24;
const prof = (x: number) => {
  const v = 1 / (1 - AC);
  if (x < AC) return (v * x * x) / (2 * AC);
  if (x > 1 - AC) return 1 - (v * (1 - x) ** 2) / (2 * AC);
  return v * (x - AC / 2);
};
const profD = (x: number) => {
  const v = 1 / (1 - AC);
  if (x < AC) return (v * x) / AC;
  if (x > 1 - AC) return (v * (1 - x)) / AC;
  return v;
};
const slerp = (a: V3, b: V3, t: number): V3 => {
  const d = clamp(dot(a, b), -1, 1);
  const th = Math.acos(d);
  if (th < 1e-3) return norm(lerp3(a, b, t));
  if (th > Math.PI - 1e-3) return norm(lerp3(a, add(b, [0, 0.01, 0]), t));
  const s = Math.sin(th);
  return add(mul(a, Math.sin((1 - t) * th) / s), mul(b, Math.sin(t * th) / s));
};

export default function Rail({ data }: { data: RailData }) {
  const rail = useMemo(() => buildRail(data), [data]);
  const box = useRef<HTMLDivElement>(null);
  const trEl = useRef<HTMLDivElement>(null);
  const cardEl = useRef<HTMLDivElement>(null);
  const ctlEl = useRef<HTMLDivElement>(null);
  const glc = useRef<HTMLCanvasElement>(null);
  const ovc = useRef<HTMLCanvasElement>(null);
  const R = useRef<Renderer | null>(null);
  const sfx = useRef<Sfx | null>(null);
  const L = useRef({
    mode: "gate" as Mode,
    cur: null as Station | null,
    sel: null as TermStar | null,
    seen: new Set<string>(),
    blend: null as { from: Pose; t0: number; dur: number } | null,
    ride: null as Ride | null,
    eye: [0, 170, 380] as V3,
    fov: 1, // 這一格實際用的視角（到站時可能換廣角）
    dir: norm([0, -0.35, -1]) as V3,
    vp: new Float32Array(16) as Mat,
    tr: { line: 0, c: PARK, dir: 1 }, // 電車停在哪（中心）、面向哪
    hold: false, // 轉乘的白光裡：鏡頭先不動
    t: 0,
    clack: 0,
    fade: 0,
    flashT: -1,
    drawT0: 0,
    look: { x: 0, y: 0, tx: 0, ty: 0 },
    down: null as { x: number; y: number; id: number; moved: boolean } | null,
    hover: null as Station | null,
    hoverT: null as TermStar | null,
    hubHover: false,
    lbl: [] as { b: number[]; q: TermStar }[], // 名字的位置（點名字也算點到那顆星）
    fr: { top: 260, bottom: 64, right: 0 }, // 站名牌和名詞卡占掉的地方（慢慢跟上），星座放在剩下的區域正中間
    W: 1,
    H: 1,
    dpr: 1,
    dpr3: 1, // 3D 畫面的解析度（字另外畫，保持清楚）；跑不動就自動往下調
    perf: { t0: 0, n: 0, acc: 0 },
    fovy: 1,
    reduce: false,
    snd: false,
    deep: null as { st: Station; pick?: string } | null,
    touch: false,
  });
  const [mode, setModeS] = useState<Mode>("gate");
  const [cur, setCur] = useState<Station | null>(null);
  const [sel, setSel] = useState<TermStar | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [sound, setSound] = useState(false);
  const [rideTo, setRideTo] = useState<{ st: Station | null; bridge: boolean; dur: number } | null>(null);
  const [stamp, setStamp] = useState<Station | null>(null);
  const [panel, setPanel] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const [pending, setPending] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [back, setBack] = useState<{ href: string; label: string }>({ href: "/", label: "回到札記" });
  const [last, setLast] = useState<Station | null>(null); // 上次停在哪一站
  const [deepSt, setDeepSt] = useState<Station | null>(null); // 從筆記頁連過來要去的站
  const [punch, setPunch] = useState(false);
  const [help, setHelp] = useState(false);
  const [sndPanel, setSndPanel] = useState(false); // ♪：聲音面板
  const [radio, setRadio] = useState(false); // 車內廣播的播放器：上車才掛上去（那一下點擊讓瀏覽器允許它直接出聲），之後一直留著
  const radioOn = useRef(true);
  const [radioPref, setRadioPref] = useState(true);
  const [hinted, setHinted] = useState(true);
  const [date, setDate] = useState("");

  const play = (f: (s: Sfx) => void) => {
    if (L.current.snd && sfx.current) f(sfx.current);
  };
  const setMode = (m: Mode) => {
    L.current.mode = m;
    setModeS(m);
  };
  const startBlend = (dur: number) => {
    const l = L.current;
    l.blend = { from: { eye: [...l.eye] as V3, dir: [...l.dir] as V3, fov: l.fov }, t0: now(), dur: Math.max(0.05, dur * (l.reduce ? 0.3 : 1)) };
  };
  const writeUrl = (st: Station | null, t?: TermStar | null) => {
    try {
      const q = st ? `?p=${st.key}${t ? `&t=${t.t.i}` : ""}` : location.pathname;
      history.replaceState(history.state, "", q);
    } catch {}
  };

  // 三角標的顏色和大小：讀過的是橙色（小說裡「橙色的三角標」），沒讀過的是青白
  const paintTerms = () => {
    const r = R.current;
    if (!r) return;
    const l = L.current,
      d = r.termData;
    for (const t of rail.terms) {
      const o = t.k * STRIDE;
      const here = l.mode === "station" && l.cur === t.st;
      const isSel = l.sel === t;
      const c: V3 = isSel ? [1.8, 1.45, 0.8] : l.seen.has(t.id) ? [1.35, 0.7, 0.36] : [0.74, 0.88, 1.35];
      const k = here || l.mode !== "station" ? 1 : 0.5;
      d[o] = t.pos[0];
      d[o + 1] = t.pos[1];
      d[o + 2] = t.pos[2];
      d[o + 3] = c[0] * k;
      d[o + 4] = c[1] * k;
      d[o + 5] = c[2] * k;
      d[o + 6] = isSel ? 4 : here ? 3 : 1.9;
      d[o + 7] = (t.k * 0.618) % 1;
      d[o + 8] = 1; // 三角形
    }
    r.setTerms();
  };

  const markSeen = (t: TermStar) => {
    const l = L.current;
    if (l.seen.has(t.id)) return;
    const n = new Set(l.seen).add(t.id);
    l.seen = n;
    setSeen(n);
    try {
      localStorage.setItem(SEEN, JSON.stringify([...n]));
    } catch {}
    if (t.st.terms.every((x) => n.has(x.id))) {
      setStamp(t.st);
      play((s) => s.stamp());
      setTimeout(() => setStamp((v) => (v === t.st ? null : v)), 2400);
    }
  };
  const pickTerm = (t: TermStar | null) => {
    const l = L.current;
    l.sel = t;
    setSel(t);
    if (t) {
      setHinted(true);
      try {
        localStorage.setItem(HINT, "1");
      } catch {}
      markSeen(t);
      play((s) => s.star(1 - t.st.idx / Math.max(1, rail.lines[t.st.line].stations.length - 1)));
    }
    writeUrl(l.cur, t);
    paintTerms();
  };

  const arrive = (st: Station, dur = 1.5, pick?: string) => {
    const l = L.current;
    l.ride = null;
    l.hold = false;
    if (l.tr.line !== st.line || Math.abs(l.tr.c - st.s) > 1) l.tr = { line: st.line, c: st.s, dir: l.tr.line === st.line ? l.tr.dir : 1 };
    l.cur = st;
    setCur(st);
    setRideTo(null);
    setPending(false);
    startBlend(dur);
    setMode("station");
    l.drawT0 = now() + dur * 0.5;
    setVisited((v) => {
      const n = v.has(st.key) ? v : new Set(v).add(st.key);
      try {
        localStorage.setItem(RAIL, JSON.stringify({ v: [...n], last: st.key }));
      } catch {}
      return n;
    });
    setLast(st);
    play((s) => s.arrive());
    // 星座進到畫面時，每顆星「キラッ」一下
    setTimeout(() => L.current.cur === st && R.current?.sparkleAt(st.terms.map((q) => q.pos)), Math.max(150, dur * 650));
    const t = pick ? rail.byId.get(pick) : undefined;
    if (t && t.st === st) setTimeout(() => L.current.cur === st && pickTerm(t), dur * 1000);
    else {
      l.sel = null;
      setSel(null);
      writeUrl(st);
    }
    paintTerms();
  };
  const goHub = (dur = 1.6) => {
    const l = L.current;
    l.ride = null;
    l.hold = false;
    l.tr = { line: l.tr.line, c: PARK, dir: 1 };
    l.cur = null;
    l.sel = null;
    setCur(null);
    setSel(null);
    setRideTo(null);
    startBlend(dur);
    setMode("hub");
    writeUrl(null);
    paintTerms();
  };
  const rideLine = (k: number, s0: number, s1: number, to: Station | null, blendDur = 1.1) => {
    const l = L.current;
    const dur = clamp(1.6 + Math.abs(s1 - s0) / 95, 2.4, 9) * (l.reduce ? 0.25 : 1);
    startBlend(blendDur);
    l.ride = { line: k, s0, s1, t0: now(), dur, to };
    l.tr = { line: k, c: s0, dir: s1 >= s0 ? 1 : -1 };
    l.sel = null;
    setSel(null);
    setMode("ride");
    setRideTo({ st: to, bridge: false, dur });
    paintTerms();
    play((s) => s.steamWhistle());
  };
  // 轉乘：一道白光（小說裡的「銀河ステーション」），光散開時已經在另一條線的站上
  const bridge = (to: Station, pick?: string) => {
    const l = L.current;
    if (!l.cur || l.hold) return;
    l.hold = true;
    l.flashT = now();
    l.sel = null;
    setSel(null);
    setMode("ride");
    setRideTo({ st: to, bridge: true, dur: 0.9 });
    paintTerms();
    play((s) => s.flash());
    setTimeout(() => {
      l.tr = { line: to.line, c: to.s, dir: 1 };
      arrive(to, 0.01, pick);
      l.blend = null;
    }, l.reduce ? 60 : 230);
  };
  const next = () => {
    const c = L.current.cur;
    if (!c || L.current.mode !== "station") return;
    const ln = rail.lines[c.line];
    const n = ln.stations[c.idx + 1];
    if (n) rideLine(c.line, L.current.tr.c, n.s, n);
  };
  const prev = () => {
    const c = L.current.cur;
    if (!c || L.current.mode !== "station") return;
    const p = rail.lines[c.line].stations[c.idx - 1];
    if (p) rideLine(c.line, L.current.tr.c, p.s, p);
    else rideLine(c.line, L.current.tr.c, PARK, null);
  };
  const depart = (k: number) => {
    const first = rail.lines[k].stations[0];
    rideLine(k, PARK, first.s, first, 2.2);
    play((s) => s.depart());
  };
  const dive = (st: Station, pick?: string) => {
    play((s) => s.comet(2.2));
    L.current.tr = { line: st.line, c: st.s, dir: 1 };
    arrive(st, 2.8, pick);
  };
  const openMap = () => {
    const l = L.current;
    if (l.mode === "gate" || l.mode === "hero" || l.mode === "ticket") return;
    if (l.mode === "map") return closeMap();
    if (l.ride) {
      // 車開到一半打開地圖：當作已經到了目的地
      const to = l.ride.to;
      l.ride = null;
      setRideTo(null);
      if (to) {
        l.tr = { line: to.line, c: to.s, dir: l.tr.dir };
        l.cur = to;
        setCur(to);
      } else {
        l.tr = { line: l.tr.line, c: PARK, dir: 1 };
        l.cur = null;
        setCur(null);
      }
    }
    l.sel = null;
    setSel(null);
    setPanel(false);
    startBlend(2.2);
    setMode("map");
    paintTerms();
    play((s) => s.comet(1.8));
  };
  const closeMap = () => {
    const l = L.current;
    if (l.cur) {
      startBlend(2);
      setMode("station");
      l.drawT0 = now() + 1;
      paintTerms();
    } else goHub(2);
  };
  const toggleSound = () => {
    const l = L.current;
    l.snd = !l.snd;
    setSound(l.snd);
    try {
      localStorage.setItem(SND, l.snd ? "1" : "0");
    } catch {}
    if (l.snd) {
      sfx.current ??= makeSfx();
      sfx.current.ready();
      sfx.current.star(0.4);
    }
  };
  const toggleRadio = () => {
    const on = !radioOn.current;
    radioOn.current = on;
    setRadioPref(on);
    setRadio(on);
    try {
      localStorage.setItem(RADIO, on ? "1" : "0");
    } catch {}
  };
  const board = () => {
    const l = L.current;
    sfx.current ??= makeSfx();
    if (l.snd) sfx.current.ready();
    if (radioOn.current) setRadio(true); // 上車：車內廣播開始播
    l.flashT = now();
    play((s) => s.flash());
    // 白光最亮的那一刻才換到銀河車站，看不到鏡頭跳
    setTimeout(() => {
      setAnnounce(true);
      setTimeout(() => setAnnounce(false), 2800);
      if (l.deep) {
        const { st, pick } = l.deep;
        l.deep = null;
        setDeepSt(null);
        setPending(true);
        setMode("hub");
        setTimeout(() => dive(st, pick), 1500);
      } else setMode("hub");
    }, l.reduce ? 0 : 170);
  };
  // 剪票再上車
  const punchBoard = () => {
    sfx.current ??= makeSfx();
    if (L.current.snd) sfx.current.ready();
    setPunch(true);
    play((s) => s.punch());
    setTimeout(board, L.current.reduce ? 80 : 650);
  };
  // 回到上次停的站（不用再看車票）
  const resume = (st: Station) => {
    L.current.deep = { st };
    board();
  };

  // ---------- 掛上去：讀紀錄、建 WebGL、開始畫 ----------
  useEffect(() => {
    const l = L.current;
    document.documentElement.classList.add("rl-lock");
    l.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    l.touch = matchMedia("(pointer: coarse)").matches;
    let vis = new Set<string>();
    try {
      const v = JSON.parse(localStorage.getItem(SEEN) ?? "[]");
      if (Array.isArray(v)) {
        l.seen = new Set(v.filter((x) => typeof x === "string"));
        setSeen(l.seen);
      }
      const r = JSON.parse(localStorage.getItem(RAIL) ?? "null");
      if (r && Array.isArray(r.v)) {
        vis = new Set(r.v);
        setVisited(vis);
      }
      if (r && typeof r.last === "string" && rail.byKey.get(r.last)) setLast(rail.byKey.get(r.last)!);
      setHinted(localStorage.getItem(HINT) === "1");
      l.snd = localStorage.getItem(SND) !== "0";
      radioOn.current = localStorage.getItem(RADIO) !== "0";
      setRadioPref(radioOn.current);
      setSound(l.snd);
    } catch {}
    try {
      const q = new URLSearchParams(location.search);
      const st = rail.byKey.get(q.get("p") ?? "");
      if (st) {
        const t = q.get("t");
        l.deep = { st, pick: t != null && st.terms[+t] ? st.terms[+t].id : undefined };
        // 從筆記頁連過來的，左上角回到那篇筆記
        setBack({ href: st.url, label: "回到筆記" });
        setDeepSt(st);
      }
    } catch {}
    try {
      setDate(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date()).replace(/-/g, "."));
    } catch {}
    const back = vis.size > 0 || !!l.deep;
    const t2 = setTimeout(() => setMode("hero"), back ? 450 : 950);

    const cv = glc.current!,
      ov = ovc.current!,
      el = box.current!;
    const small = l.touch || Math.min(innerWidth, innerHeight) < 700;
    // three.js 很大，等到這一頁才載入；載入的時候網站標題正在故障撕開，看不出來
    let r: Renderer | null = null;
    let dead = false;
    const ctx = ov.getContext("2d")!;
    const size = () => {
      const W = el.clientWidth,
        H = el.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
      l.W = W;
      l.H = H;
      l.dpr = dpr;
      if (!r) l.dpr3 = Math.min(devicePixelRatio || 1, 1.5);
      l.fovy = ((W / H < 0.8 ? 70 : 56) * Math.PI) / 180;
      r?.resize(W, H, l.dpr3);
      ov.width = Math.round(W * dpr);
      ov.height = Math.round(H * dpr);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    // ---- 鏡頭 ----
    const hfov = () => 2 * Math.atan(Math.tan(l.fovy / 2) * (l.W / l.H));
    const sunN = norm([SUN[0], 0, SUN[2]]);
    const yaw = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[2] * Math.sin(a), v[1], v[0] * Math.sin(a) + v[2] * Math.cos(a)];
    // 首屏和車票：低低地貼著雲海，朝太陽看過去，銀河車站和出發的路線小小的在畫面中間（D′ 第一張）
    const poseHero = (): Pose => {
      const portrait = l.W / l.H < 0.8;
      const sway = l.reduce ? 0 : Math.sin(l.t * 0.035) * 0.05;
      const F = yaw(sunN, (portrait ? -0.16 : -0.46) + sway);
      const D = portrait ? 560 : 700;
      const eye: V3 = [HUB[0] - F[0] * D, HUB_Y + 18, HUB[2] - F[2] * D];
      // 抬頭：字標放在暗的天上，車站和雲海的金邊落在按鈕下面
      return { eye, dir: norm([F[0], portrait ? 0.24 : 0.19, F[2]]) };
    };
    const poseHub = (): Pose => {
      const k = l.W / l.H < 0.8 ? 1.55 : 1;
      const a = l.reduce ? 0.3 : 0.3 + l.t * 0.022;
      const eye: V3 = add(HUB, [Math.sin(a) * 340 * k, 125 * k, Math.cos(a) * 340 * k]);
      return { eye, dir: norm(sub(add(HUB, [0, 30, 0]), eye)) };
    };
    // 坐車：鏡頭在電車後上方，電車小小的在前面（不拍近的）
    const poseChase = (k: number, front: number, sign: number): Pose => {
      const tr = rail.lines[k].track;
      const bk = trackAt(tr, front - sign * 92);
      const ah = trackAt(tr, front + sign * 80);
      const eye = add(add(bk.p, [0, 22, 0]), mul(sideOf(bk.t), -12 * sign));
      return { eye, dir: norm(sub(add(ah.p, [0, 9, 0]), eye)) };
    };
    const poseStation = (st: Station): Pose => {
      // 到站螢幕在下、名詞卡在右下（手機在下）：星座放進剩下的空間正中間，名字往右長，所以橫向多留一點
      let f = l.H / 2 / Math.tan(l.fovy / 2);
      const availH = Math.max(120, l.H - l.fr.top - l.fr.bottom);
      const availW = Math.max(160, l.W - l.fr.right - 24);
      const room = Math.min(availH / 2, (availW / 2) * (l.W < 560 ? 0.62 : 0.72));
      const half = st.ext * 0.5 + 6;
      let dist = (half * f) / room;
      // 鏡頭不能退到鐵道後面（不然鐵軌和電車會橫過星座）：退不夠就把鏡頭換廣角
      const maxD = dot(sub(st.cpos, st.pos), st.cN) - 14;
      let fov: number | undefined;
      if (dist > maxD) {
        dist = maxD;
        f = (room * dist) / half;
        fov = 2 * Math.atan(l.H / 2 / f);
      }
      const cy = l.fr.top + availH / 2 - l.H / 2,
        cx = -l.fr.right / 2;
      const right = norm(cross(st.cN, UP)),
        up = cross(right, st.cN);
      const dir = norm(add(add(st.cN, mul(up, cy / f)), mul(right, -cx / f)));
      return { eye: sub(st.cpos, mul(st.cN, dist)), dir, fov };
    };
    // 路線圖：升到車站正上方，四條線從上面看是四條旋臂
    const poseMap = (): Pose => {
      const fit = Math.min(l.fovy, hfov());
      const D = (rail.radius * (l.W < 560 ? 0.98 : 1.12)) / Math.tan(fit / 2);
      const c: V3 = [0, HUB_Y + 260, 0];
      const eye: V3 = add(c, [0, D * 0.93, D * 0.36]);
      return { eye, dir: norm(sub(c, eye)) };
    };
    const rideState = (rd: Ride, t: number) => {
      const x = clamp((t - rd.t0) / rd.dur);
      const f = prof(x),
        fd = profD(x) / rd.dur;
      const sign = rd.s1 >= rd.s0 ? 1 : -1;
      const c = rd.s0 + (rd.s1 - rd.s0) * f;
      return { c, sign, pose: poseChase(rd.line, c + (sign * trainLen) / 2, sign), speed: Math.abs(rd.s1 - rd.s0) * fd, done: x >= 1 };
    };
    const trainLen = 34;

    // ---- 疊在上面的字和線 ----
    const MONO = (getComputedStyle(el).getPropertyValue("--font-mono").trim() || '"Space Mono"') + ",ui-monospace,monospace";
    const SANS = (getComputedStyle(el).getPropertyValue("--font-noto").trim() || '"Noto Sans TC"') + ',"PingFang TC",system-ui,sans-serif';
    const font = (px: number, mono = false) => `${px * l.dpr}px ${mono ? MONO : SANS}`;
    const drawStation = (vp: Mat, st: Station, t: number) => {
      const W = l.W,
        H = l.H,
        dpr = l.dpr;
      const a0 = clamp((t - l.drawT0) / 0.6);
      if (a0 <= 0) return;
      const P = st.terms.map((q) => project(vp, q.pos, W, H));
      ctx.lineWidth = 1 * dpr;
      st.edges.forEach(([i, j], e) => {
        const A = P[i],
          B = P[j];
        if (!A || !B) return;
        const g = clamp((t - l.drawT0 - e * 0.09) / 0.32);
        if (g <= 0) return;
        const both = l.seen.has(st.terms[i].id) && l.seen.has(st.terms[j].id);
        ctx.strokeStyle = both ? `rgba(255,190,130,${0.5 * a0})` : `rgba(190,210,255,${0.42 * a0})`;
        ctx.beginPath();
        ctx.moveTo(A[0] * dpr, A[1] * dpr);
        ctx.lineTo((A[0] + (B[0] - A[0]) * g) * dpr, (A[1] + (B[1] - A[1]) * g) * dpr);
        ctx.stroke();
      });
      const fs = W < 560 ? 12 : 14;
      ctx.font = font(fs);
      ctx.textBaseline = "middle";
      // 名字不要疊在一起：先放右邊，撞到就放左邊，再撞就往下挪
      const boxes: number[][] = [];
      const hit = (b: number[]) => boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
      const order = st.terms.map((_, i) => i).sort((i, j) => (P[i]?.[1] ?? 0) - (P[j]?.[1] ?? 0));
      const place: { x: number; y: number; right: boolean }[] = [];
      l.lbl = [];
      for (const i of order) {
        const p = P[i];
        if (!p) continue;
        const q = st.terms[i];
        const w = ctx.measureText((W < 560 || q.label.length > 18 ? q.short : q.label) + " ⇄").width / dpr;
        const cands = [
          [p[0] + 12, p[1], 1],
          [p[0] - 12, p[1], 0],
          [p[0] + 12, p[1] + fs * 1.3, 1],
          [p[0] - 12, p[1] - fs * 1.3, 0],
          [p[0] + 12, p[1] - fs * 1.5, 1],
          [p[0] - 12, p[1] + fs * 1.5, 0],
        ];
        const fits = ([x, , r]: number[]) => (r ? x + w < W - 6 : x - w > 6);
        // 還是放不下（一站二十幾個名詞）：往上下、左右一格一格找空位
        const x0 = Math.max(8, Math.min(W - w - 8, p[0] + 12));
        for (let k = 2; k < 26; k++)
          for (const sg of [1, -1])
            for (const x of [x0, Math.max(8, Math.min(W - w - 8, p[0] - 12 - w)), 8, W - w - 8]) {
              const y = p[1] + sg * k * fs * 0.8;
              if (y > l.fr.top + 4 && y < H - l.fr.bottom + 10) cands.push([x, y, 1]);
            }
        const free = (k: number[]) => !hit(k[2] ? [k[0], k[1] - fs * 0.7, k[0] + w, k[1] + fs * 0.7] : [k[0] - w, k[1] - fs * 0.7, k[0], k[1] + fs * 0.7]);
        const c = cands.find((k) => fits(k) && free(k)) ?? cands.find(fits) ?? cands[p[0] < W / 2 ? 0 : 1];
        const [x, y, r] = c;
        boxes.push(r ? [x, y - fs * 0.7, x + w, y + fs * 0.7] : [x - w, y - fs * 0.7, x, y + fs * 0.7]);
        boxes.push([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6]);
        place[i] = { x, y, right: !!r };
        l.lbl.push({ b: r ? [x - 6, y - fs * 0.8, x + w + 6, y + fs * 0.8] : [x - w - 6, y - fs * 0.8, x + 6, y + fs * 0.8], q });
      }
      st.terms.forEach((q, i) => {
        const p = P[i];
        if (!p || !place[i]) return;
        const isSel = l.sel === q,
          hov = l.hoverT === q;
        const txt = (W < 560 || q.label.length > 18 ? q.short : q.label) + (rail.hops.has(q.id) ? " ⇄" : "");
        const right = place[i].right;
        ctx.textAlign = right ? "left" : "right";
        const x = place[i].x * dpr,
          y = place[i].y * dpr;
        // 名字離星星遠：拉一條細線
        if (Math.abs(place[i].y - p[1]) > fs * 1.55) {
          const w = ctx.measureText(txt).width;
          const near = Math.max(right ? x : x - w, Math.min(right ? x + w : x, p[0] * dpr));
          ctx.strokeStyle = `rgba(255,226,170,${(isSel || hov ? 0.9 : 0.4) * a0})`;
          ctx.lineWidth = dpr;
          ctx.beginPath();
          ctx.moveTo(p[0] * dpr, p[1] * dpr);
          ctx.lineTo(near, y + (place[i].y > p[1] ? -1 : 1) * fs * 0.6 * dpr);
          ctx.stroke();
        }
        ctx.fillStyle = isSel ? `rgba(255,226,160,${a0})` : l.seen.has(q.id) ? `rgba(255,196,140,${0.95 * a0})` : `rgba(226,234,255,${(hov ? 1 : 0.84) * a0})`;
        ctx.shadowColor = "rgba(0,0,0,.9)";
        ctx.shadowBlur = 6 * dpr;
        ctx.fillText(txt, x, y);
        ctx.shadowBlur = 0;
        if (isSel || hov) {
          const w = ctx.measureText(txt).width;
          ctx.fillRect(right ? x : x - w, y + (fs * 0.72) * dpr, w, 1 * dpr);
        }
      });
    };
    const drawMap = (vp: Mat, t: number) => {
      const W = l.W,
        H = l.H,
        dpr = l.dpr;
      const a0 = l.blend ? clamp((t - l.blend.t0) / l.blend.dur - 0.5, 0, 0.5) * 2 : 1;
      if (a0 <= 0) return;
      ctx.lineWidth = 1.2 * dpr;
      for (const ln of rail.lines) {
        ctx.strokeStyle = ln.css;
        ctx.globalAlpha = 0.5 * a0;
        ctx.beginPath();
        let pen = false;
        const last = ln.stations[ln.stations.length - 1].s + 40;
        for (let j = 0; j < ln.track.pts.length; j += 4) {
          if (ln.track.cum[j] > last) break;
          const p = project(vp, ln.track.pts[j], W, H);
          if (!p) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(p[0] * dpr, p[1] * dpr);
          else ctx.moveTo(p[0] * dpr, p[1] * dpr);
          pen = true;
        }
        ctx.stroke();
        ctx.globalAlpha = a0;
        for (const st of ln.stations) {
          const p = project(vp, st.pos, W, H);
          if (!p) continue;
          const done = st.terms.every((q) => l.seen.has(q.id));
          const been = visitedRef.current.has(st.key);
          ctx.beginPath();
          ctx.arc(p[0] * dpr, p[1] * dpr, (l.hover === st ? 5 : 3.4) * dpr, 0, Math.PI * 2);
          ctx.fillStyle = been ? ln.css : "rgba(4,8,18,.9)";
          ctx.fill();
          ctx.strokeStyle = ln.css;
          ctx.stroke();
          if (done) {
            ctx.strokeStyle = "rgba(226,80,70,.9)";
            ctx.beginPath();
            ctx.arc(p[0] * dpr, p[1] * dpr, 6.5 * dpr, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (l.cur === st) {
            const k = 0.5 + 0.5 * Math.sin(t * 4);
            ctx.strokeStyle = `rgba(255,220,150,${0.5 + 0.5 * k})`;
            ctx.beginPath();
            ctx.arc(p[0] * dpr, p[1] * dpr, (9 + 3 * k) * dpr, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = font(11);
          ctx.fillStyle = "rgba(220,230,255,.6)";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(st.code, (p[0] + 7) * dpr, (p[1] - 7) * dpr);
        }
      }
      ctx.globalAlpha = a0;
      const hp = project(vp, HUB, W, H);
      if (hp) {
        ctx.font = font(13);
        ctx.textAlign = "center";
        ctx.fillStyle = l.hubHover ? "rgba(255,236,190,1)" : "rgba(255,236,190,.85)";
        ctx.shadowColor = "rgba(0,0,0,.9)";
        ctx.shadowBlur = 8 * dpr;
        ctx.fillText("銀河車站", hp[0] * dpr, (hp[1] + 26) * dpr);
        ctx.shadowBlur = 0;
      }
      const hv = l.hover;
      if (hv) {
        const p = project(vp, hv.pos, W, H);
        if (p) {
          ctx.font = font(14);
          ctx.textAlign = p[0] > W - 220 ? "right" : "left";
          ctx.fillStyle = "rgba(240,244,255,.95)";
          ctx.shadowColor = "rgba(0,0,0,.95)";
          ctx.shadowBlur = 8 * dpr;
          ctx.fillText(`${hv.code}　${hv.title}`, (p[0] + (p[0] > W - 220 ? -12 : 12)) * dpr, (p[1] + 12) * dpr);
          ctx.shadowBlur = 0;
        }
      }
      ctx.globalAlpha = 1;
    };

    // ---- 每一格 ----
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!r) return;
      const t = now();
      const raw = t - (l.t || t - 0.016);
      const dt = Math.min(0.05, raw);
      l.t = t;
      // 每 2 秒看一次：平均一格超過 22 ms（不到 45 fps）就把 3D 解析度降一階，最低 0.75
      // （偶爾一格很久是編譯 shader 或切分頁，只算到 0.1 秒）
      const pf = l.perf;
      if (!pf.t0) pf.t0 = t + 1.5;
      if (t > pf.t0) {
        pf.n++;
        pf.acc += Math.min(0.1, raw);
      }
      if (t - pf.t0 > 2 && pf.n > 0) {
        if (pf.acc / pf.n > 0.022 && l.dpr3 > 0.8 && !document.hidden) {
          l.dpr3 = Math.max(0.75, l.dpr3 - 0.25);
          r.resize(l.W, l.H, l.dpr3);
        }
        pf.t0 = t;
        pf.n = 0;
        pf.acc = 0;
      }
      if (l.mode === "station") {
        const bx = el.getBoundingClientRect();
        const cd = cardEl.current?.getBoundingClientRect();
        const top = l.W < 760 ? 74 : 84;
        // 下面被到站螢幕和轉乘列占掉的高度
        const cb = (trEl.current ?? ctlEl.current)?.getBoundingClientRect();
        let bottom = cb ? bx.bottom - cb.top + (l.W < 760 ? 12 : 26) : 110,
          rt = 0;
        if (cd) {
          if (l.W < 760) bottom = Math.max(bottom, bx.bottom - cd.top + 12);
          else rt = bx.right - cd.left + 12;
        }
        const k = Math.min(1, dt * 3.5);
        l.fr.top += (top - l.fr.top) * k;
        l.fr.bottom += (bottom - l.fr.bottom) * k;
        l.fr.right += (rt - l.fr.right) * k;
      }
      let target: Pose;
      let speed = 0;
      const pre = l.mode === "gate" || l.mode === "hero" || l.mode === "ticket";
      if (l.ride) {
        const rs = rideState(l.ride, t);
        target = rs.pose;
        speed = rs.speed;
        l.tr = { line: l.ride.line, c: rs.c, dir: rs.sign };
        if (rs.done) {
          const rd = l.ride;
          l.eye = rs.pose.eye;
          l.dir = rs.pose.dir;
          l.blend = null;
          if (rd.to) arrive(rd.to, 1.4);
          else goHub(1.8);
        }
      } else if (l.hold) target = { eye: l.eye, dir: l.dir, fov: l.fov };
      else if (l.mode === "station" && l.cur) target = poseStation(l.cur);
      else if (l.mode === "map") target = poseMap();
      else if (pre) target = poseHero();
      else target = poseHub();
      let pose = target;
      let fov = target.fov ?? l.fovy;
      if (l.blend) {
        const e = clamp((t - l.blend.t0) / l.blend.dur);
        const k = ease(e);
        const f0 = l.blend.from.fov ?? l.fovy;
        pose = { eye: lerp3(l.blend.from.eye, target.eye, k), dir: slerp(l.blend.from.dir, target.dir, k) };
        fov = f0 + (fov - f0) * k;
        if (e >= 1) l.blend = null;
      }
      // 坐車跑快：視角稍微拉寬（動畫表現速度的手法）
      if (l.ride && !l.reduce) fov += clamp((speed - 30) / 90) * 0.09;
      l.eye = pose.eye;
      l.dir = pose.dir;
      l.fov = fov;
      // 滑鼠或手指帶一點視差
      const lk = l.look;
      lk.x += (lk.tx - lk.x) * Math.min(1, dt * 5);
      lk.y += (lk.ty - lk.y) * Math.min(1, dt * 5);
      const right = norm(cross(pose.dir, UP));
      const K = l.mode === "map" ? 0.05 : pre ? 0.04 : 0.12;
      const dir = norm(add(add(pose.dir, mul(right, lk.x * K)), mul(UP, -lk.y * K)));
      const bob = l.reduce ? 0 : Math.sin(t * 11) * 0.06 * clamp(speed / 90);
      const eye = add(pose.eye, [0, bob, 0]);
      const asp = l.W / l.H;
      const vp = mulMat(perspective(fov, asp, 0.5, 20000), lookAt(eye, add(eye, dir)));
      l.vp = vp;
      // 首屏一條線上有一班車慢慢開；車票畫面暗下來；上車是一道白光
      const fadeT = l.mode === "gate" ? 0 : l.mode === "hero" ? (ASSETS.heroVideoWide ? 0 : 1) : l.mode === "ticket" ? 0.42 : 1;
      l.fade += (fadeT - l.fade) * Math.min(1, dt * 2.5);
      let flash = 0;
      if (l.flashT > 0) {
        const x = t - l.flashT;
        flash = x < 0.16 ? x / 0.16 : Math.exp(-(x - 0.16) * 1.9);
        if (l.reduce) flash *= 0.5;
        if (x > 4) l.flashT = -1;
      }
      // 首屏：一班車繞著銀河車站那一圈慢慢開
      const tr = pre ? { line: 4, c: t * 8, dir: 1 } : l.tr;
      r.draw({
        eye,
        dir,
        fovy: fov,
        time: t,
        dt,
        night: nightAt(eye[1]),
        fade: l.fade,
        flash,
        sizeK: 1 + clamp((eye[1] - 900) / 1600) * 2.2,
        tw: l.reduce ? 0 : 0.38,
        grain: l.reduce ? 0 : 0.035,
        calm: pre,
        // 首屏和到站時鐵軌壓暗：別條線從頭上盤過去，不要劃過字和星座
        rails: pre ? 0.4 : l.mode === "station" ? 0.45 : 1,
        train: { line: tr.line, s: tr.c + (tr.dir * trainLen) / 2, dir: tr.dir, speed },
      });
      // 蒸汽火車的噴氣聲（氣洽氣洽）：走一段距離噴一次，所以發車時慢、跑起來快
      if (speed > 8) {
        l.clack += (dt * speed) / 18;
        if (l.clack >= 1) {
          l.clack -= 1;
          play((s) => s.chuff(clamp(speed / 90, 0.3, 1)));
        }
      }
      ctx.clearRect(0, 0, ov.width, ov.height);
      if (l.mode === "station" && l.cur) drawStation(vp, l.cur, t);
      if (l.mode === "map") drawMap(vp, t);
    };
    raf = requestAnimationFrame(frame);
    import("./rail-three")
      .then(({ makeRenderer }) => {
        if (dead) return;
        try {
          r = makeRenderer(cv, rail, { quality: small ? 0.5 : 1 });
        } catch (e) {
          console.error(e);
          setNoGL(true);
          return;
        }
        R.current = r;
        paintTerms();
        size();
      })
      .catch((e) => {
        console.error(e);
        if (!dead) setNoGL(true);
      });

    // ---- 指標 ----
    const near = (x: number, y: number) => {
      const r0 = l.touch ? 36 : 24;
      if (l.mode === "station" && l.cur) {
        const lb = l.lbl.find(({ b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]);
        if (lb) return { term: lb.q };
        let best: TermStar | null = null,
          bd = r0;
        for (const q of l.cur.terms) {
          const p = project(l.vp, q.pos, l.W, l.H);
          if (!p) continue;
          const d = Math.hypot(p[0] - x, p[1] - y);
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
        return { term: best };
      }
      if (l.mode === "map") {
        let best: Station | null = null,
          bd = r0;
        for (const st of rail.stations) {
          const p = project(l.vp, st.pos, l.W, l.H);
          if (!p) continue;
          const d = Math.hypot(p[0] - x, p[1] - y);
          if (d < bd) {
            bd = d;
            best = st;
          }
        }
        const hp = project(l.vp, HUB, l.W, l.H);
        const hub = !best && !!hp && Math.hypot(hp[0] - x, hp[1] - y) < 40;
        return { station: best, hub };
      }
      return {};
    };
    const pos = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = pos(e);
      l.down = { x, y, id: e.pointerId, moved: false };
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = pos(e);
      const d = l.down;
      if (d && d.id === e.pointerId) {
        if (Math.hypot(x - d.x, y - d.y) > 8) d.moved = true;
        if (d.moved) {
          l.look.tx = clamp(((d.x - x) / l.W) * 5, -2.5, 2.5);
          l.look.ty = clamp(((d.y - y) / l.H) * 4, -2, 2);
        }
        return;
      }
      if (e.pointerType === "mouse") {
        l.look.tx = (x / l.W - 0.5) * 1.2;
        l.look.ty = (y / l.H - 0.5) * 0.8;
        const h = near(x, y);
        l.hoverT = h.term ?? null;
        l.hover = h.station ?? null;
        l.hubHover = !!h.hub;
        cv.style.cursor = h.term || h.station || h.hub ? "pointer" : "";
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = l.down;
      l.down = null;
      if (e.pointerType !== "mouse") {
        l.look.tx = 0;
        l.look.ty = 0;
      }
      if (!d || d.moved) return;
      const [x, y] = pos(e);
      const h = near(x, y);
      if (l.mode === "station") pickTerm(h.term ?? null);
      else if (l.mode === "map") {
        if (h.station) dive(h.station);
        else if (h.hub) goHub(2.6);
      }
    };
    cv.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "m" || e.key === "M") openMap();
      else if (e.key === "Escape") {
        if (L.current.sel) pickTerm(null);
        else if (L.current.mode === "map") closeMap();
        else {
          setPanel(false);
          setHelp(false);
          setSndPanel(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __rl: unknown }).__rl = { L, rail };
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(t2);
      ro.disconnect();
      cv.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      r?.dispose();
      R.current = null;
      document.documentElement.classList.remove("rl-lock");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rail]);

  const visitedRef = useRef(visited);
  visitedRef.current = visited;

  const line = cur ? rail.lines[cur.line] : null;
  const prevSt = cur && line ? line.stations[cur.idx - 1] : null;
  const nextSt = cur && line ? line.stations[cur.idx + 1] : null;
  // 這一站可以轉乘到哪些站：同一個名詞或相關概念在別門課
  const transfers = useMemo(() => {
    if (!cur) return [];
    const m = new Map<string, { st: Station; pick: string; from: string }>();
    for (const q of cur.terms)
      for (const h of rail.hops.get(q.id) ?? []) {
        const o = rail.byId.get(h.id)!;
        if (o.st !== cur && !m.has(o.st.key)) m.set(o.st.key, { st: o.st, pick: o.id, from: q.short });
      }
    return [...m.values()];
  }, [cur, rail]);
  const read = cur ? cur.terms.filter((q) => seen.has(q.id)).length : 0;
  const stamps = rail.stations.filter((st) => st.terms.every((q) => seen.has(q.id))).length;
  const inWorld = mode !== "gate" && mode !== "hero" && mode !== "ticket";
  const lc = (st: Station | null | undefined) => ({ "--lc": st ? rail.lines[st.line].css : "#ffe6b0" }) as CSSProperties;
  const en = (q: TermStar) => q.label.match(/[（(]([^）)]+)[）)]/)?.[1];

  const steps = (
    <ol className="rl-steps">
      <li>
        <b>1</b>
        <span>
          <strong>一條路線是一門課，一站是一篇筆記。</strong>四條路線從雲海上的銀河車站出發，越後面的章節越高，最後開進銀河。
        </span>
      </li>
      <li>
        <b>2</b>
        <span>
          <strong>到站後，點天上的星或它旁邊的名字</strong>，就會看到這個名詞的意思。
        </span>
      </li>
      <li>
        <b>3</b>
        <span>
          <strong>讀完一站的名詞會蓋站章。</strong>看到「⇄ 轉乘」，表示別門課也講到同一件事，可以直接搭過去。
        </span>
      </li>
    </ol>
  );

  return (
    <div ref={box} className="rl" data-mode={mode}>
      <canvas ref={glc} className="rl-gl" />
      <canvas ref={ovc} className="rl-ov" aria-hidden />

      {mode === "gate" && (
        <div className="rl-gate">
          <p>
            轉乘<b>銀河鐵道</b>
          </p>
        </div>
      )}

      {/* ---------- 首屏 ---------- */}
      {mode === "hero" && (
        <section className="rl-hero">
          {ASSETS.heroVideoWide && (
            <video className="rl-hero-media" autoPlay muted loop playsInline poster={ASSETS.heroWide ?? undefined}>
              {ASSETS.heroVideoTall && <source src={ASSETS.heroVideoTall} media="(max-aspect-ratio: 4/5)" />}
              <source src={ASSETS.heroVideoWide} />
            </video>
          )}
          <div className="rl-hero-in">
            <div className="rl-sign">
              <p>知識星圖</p>
              <h1>銀河鐵道</h1>
              <p className="band">把四門地科課的 {rail.terms.length} 個名詞，排成一座可以搭車旅行的銀河。</p>
            </div>
            <div className="rl-cta">
              {deepSt ? (
                <button className="rl-btn pri" onClick={board} style={lc(deepSt)}>
                  前往 {deepSt.code} {deepSt.title} →
                </button>
              ) : last ? (
                <>
                  <button className="rl-btn pri" onClick={() => resume(last)}>
                    繼續旅程 · {last.code} {last.title}
                  </button>
                  <button className="rl-btn" onClick={() => setMode("ticket")}>
                    重新出發
                  </button>
                </>
              ) : (
                <button className="rl-btn pri" onClick={() => setMode("ticket")}>
                  取得車票
                </button>
              )}
            </div>
          </div>
          <p className="rl-hero-foot">
            <span>靈感來自宮澤賢治《銀河鐵道之夜》</span>
            <button className={`rl-mini${sound ? " on" : ""}`} onClick={toggleSound} aria-pressed={sound}>
              ♪ 聲音{sound ? "開" : "關"}
            </button>
          </p>
        </section>
      )}

      {/* ---------- 車票與乘車須知 ---------- */}
      {mode === "ticket" && (
        <section className="rl-tk">
          <div className={`rl-tk-card${punch ? " punched" : ""}`}>
            <RailTicket punched={punch} serial={rail.terms.length} date={date} />
          </div>
          <div className="rl-tk-side">
            <p className="rl-k">乘車須知</p>
            {steps}
            <div className="rl-cta">
              <button className="rl-btn pri" onClick={punchBoard} autoFocus>
                剪票上車
              </button>
              <button className={`rl-btn${sound ? " on" : ""}`} onClick={toggleSound} aria-pressed={sound}>
                ♪ 聲音{sound ? "開" : "關"}
              </button>
            </div>
          </div>
        </section>
      )}
      {announce && <div className="rl-announce">銀河ステーション、銀河ステーション</div>}

      {/* ---------- 上方：只留回去和四個小圖示，畫面空出來 ---------- */}
      {inWorld && (
        <div className="rl-top">
          <Link href={back.href} className="rl-chip">
            ← {back.label}
          </Link>
          <div className="rl-top-r">
            <button className={`rl-chip sq${mode === "map" ? " on" : ""}`} onClick={openMap} aria-label={mode === "map" ? "回到列車" : "路線圖"} title={mode === "map" ? "回到列車" : "路線圖"}>
              ◎
            </button>
            <button className={`rl-chip sq${panel ? " on" : ""}`} onClick={() => setPanel((v) => !v)} aria-label="車票與站章" title="車票與站章">
              ▤{stamps > 0 && <em>{stamps}</em>}
            </button>
            <button className="rl-chip sq" onClick={() => setHelp(true)} aria-label="怎麼玩" title="怎麼玩">
              ?
            </button>
            <button
              className={`rl-chip sq${sound || sndPanel ? " on" : ""}`}
              onClick={() => {
                setSndPanel((v) => !v);
                if (radioOn.current) setRadio(true);
              }}
              aria-expanded={sndPanel}
              aria-label="聲音與車內廣播"
              title="聲音與車內廣播"
            >
              ♪
            </button>
          </div>
        </div>
      )}

      {/* ---------- 聲音：火車音效、車內廣播（深海呼吸〈銀河列車〉，B 站官方播放器；上車就播，關掉面板也繼續） ---------- */}
      {inWorld && (radio || sndPanel) && (
        <div className={`rl-snd${sndPanel ? " on" : ""}`} role="dialog" aria-label="聲音" aria-hidden={!sndPanel}>
          <p className="rl-k">聲音</p>
          <button className={`rl-snd-row${sound ? " on" : ""}`} onClick={toggleSound} aria-pressed={sound}>
            <span>
              <b>火車音效</b>
              <small>蒸汽噴氣聲、C57 的汽笛、點星的鐘聲</small>
            </span>
            <i>{sound ? "開" : "關"}</i>
          </button>
          <button className={`rl-snd-row${radioPref ? " on" : ""}`} onClick={toggleRadio} aria-pressed={radioPref}>
            <span>
              <b>車內廣播</b>
              <small>深海呼吸〈銀河列車〉——這一頁的靈感</small>
            </span>
            <i>{radioPref ? "開" : "關"}</i>
          </button>
          {radio && (
            <div className="rl-snd-radio">
              <iframe src={RADIO_SRC} title="深海呼吸〈銀河列車〉MV（B 站官方播放器）" allow="autoplay; encrypted-media; fullscreen" />
              <small>
                沒有聲音的話，在上面按一下播放。
                <a href="https://streetvoice.com/yq001003/songs/697174/" target="_blank" rel="noreferrer">
                  在 StreetVoice 聽 →
                </a>
              </small>
            </div>
          )}
          <p className="fine">歌曲與 MV：深海呼吸〈銀河列車〉（影視颶風拍攝），B 站官方播放器・汽笛：C57 180（SL Story&apos;s，CC BY-SA 4.0）・噴氣聲：Garratt 406（SCHolar44，CC0）</p>
        </div>
      )}

      {/* 到站：可以轉乘的站，放在到站螢幕上面 */}
      {mode === "station" && cur && transfers.length > 0 && !sel && (
        <div ref={trEl} className="rl-tr" key={`tr-${cur.key}`}>
          {transfers.map((x) => (
            <button key={x.st.key} onClick={() => bridge(x.st, x.pick)} style={{ "--tc": rail.lines[x.st.line].css } as CSSProperties} title={`從「${x.from}」轉乘`}>
              ⇄ 轉乘 {x.st.code} {x.st.title}
            </button>
          ))}
        </div>
      )}
      {mode === "station" && cur && !sel && !hinted && (
        <div className="rl-hint">
          <i />
          點天上的星，或它旁邊的名字，看名詞的意思
        </div>
      )}

      {mode === "station" && sel && (
        <aside ref={cardEl} className="rl-card" style={lc(sel.st)}>
          <button className="x" onClick={() => pickTerm(null)} aria-label="關閉">
            ×
          </button>
          <p className="rl-k">
            {sel.st.code} · {sel.st.terms.indexOf(sel) + 1}／{sel.st.terms.length}
          </p>
          <h3>{sel.short}</h3>
          {en(sel) && <p className="en">{en(sel)}</p>}
          <p className="desc">{sel.t.desc}</p>
          {(rail.hops.get(sel.id) ?? []).map((h) => {
            const o = rail.byId.get(h.id)!;
            return (
              <button key={h.id} className="hop" onClick={() => bridge(o.st, o.id)} style={{ "--tc": rail.lines[o.st.line].css } as CSSProperties}>
                <span className="rl-k">{h.kind === "same" ? "同一個名詞" : "相關的概念"}</span>
                <span>
                  {rail.lines[o.st.line].name} {o.st.code}〈{o.st.title}〉的「{o.short}」
                </span>
                {h.why && <small>{h.why}</small>}
                <b>⇄ 轉乘過去</b>
              </button>
            );
          })}
          <a className="note" href={sel.st.url}>
            讀這一站的筆記 →
          </a>
        </aside>
      )}

      {/* ---------- 車內到站螢幕：唯一常駐的介面，內容跟著狀態換（參考《銀河列車》MV 車廂裡的到站螢幕） ---------- */}
      {inWorld && !pending && !announce && (
        <div ref={ctlEl} className={`rl-board b-${mode}`} style={lc(mode === "station" ? cur : mode === "ride" ? rideTo?.st : null)}>
          {mode === "hub" && (
            <>
              <div className="bd-head">
                <span className="rl-k">要搭哪一條線？</span>
                <b>銀河車站</b>
              </div>
              <ul className="bd-rows">
                {rail.lines.map((ln, k) => (
                  <li key={ln.id}>
                    <button onClick={() => depart(k)} style={{ "--lc": ln.css } as CSSProperties}>
                      <span className="pl">{k + 1}</span>
                      <i />
                      <b>{ln.name}</b>
                      <span className="dest">往 {ln.stations[ln.stations.length - 1].title}</span>
                      <span className="n">{ln.stations.length} 站</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {mode === "ride" && rideTo && (
            <div className="bd-one" key={`${rideTo.st?.key}-${rideTo.bridge}`}>
              <span className="rl-k">{rideTo.bridge ? "轉乘到" : "下一站"}</span>
              <b>
                {rideTo.st && <em>{rideTo.st.code}</em>}
                {rideTo.st ? rideTo.st.title : "銀河車站"}
              </b>
              <div className="rl-prog">
                <i style={{ animationDuration: `${rideTo.dur}s` }} />
              </div>
            </div>
          )}
          {mode === "station" && cur && line && (
            <div className="bd-st" key={cur.key}>
              <button className="nav" onClick={prev} aria-label={`上一站 ${prevSt ? prevSt.title : "銀河車站"}`}>
                <span>←</span>
                <small>{prevSt ? prevSt.code : "起點"}</small>
              </button>
              <div className="mid">
                <span className="rl-k">
                  {line.name} · {cur.code}
                </span>
                <b>{cur.title}</b>
                <span className="meta">
                  讀過 {read}／{cur.terms.length}
                  {read === cur.terms.length && " · 已蓋章"}
                  <a href={cur.url}>筆記 →</a>
                </span>
              </div>
              <button className="nav next" onClick={next} disabled={!nextSt} aria-label={nextSt ? `下一站 ${nextSt.title}` : "終點站"}>
                <span>→</span>
                <small>{nextSt ? nextSt.code : "終點"}</small>
              </button>
            </div>
          )}
          {mode === "map" && (
            <div className="bd-one">
              <span className="rl-k">路線圖</span>
              <b>點一站，直接飛過去</b>
            </div>
          )}
        </div>
      )}

      {/* ---------- 車票與站章 ---------- */}
      {panel && inWorld && (
        <div className="rl-sheet" role="dialog" aria-label="車票與站章" onClick={(e) => e.target === e.currentTarget && setPanel(false)}>
          <div className="rl-panel">
            <button className="x" onClick={() => setPanel(false)} aria-label="關閉">
              ×
            </button>
            <p className="rl-k">車票與站章</p>
            <h3>
              站章 {stamps}
              <small>／{rail.stations.length}</small>
            </h3>
            <p className="sum">
              到過 {visited.size} 站 · 讀過 {seen.size}／{rail.terms.length} 座三角標。點一格直接飛到那一站。
            </p>
            {rail.lines.map((ln) => (
              <div className="row" key={ln.id} style={{ "--lc": ln.css } as CSSProperties}>
                <span className="nm">{ln.name}</span>
                <div className="holes">
                  {ln.stations.map((st) => {
                    const done = st.terms.every((q) => seen.has(q.id));
                    return (
                      <button
                        key={st.key}
                        className={`${visited.has(st.key) ? "v" : ""}${done ? " s" : ""}${cur === st ? " here" : ""}`}
                        title={`${st.code} ${st.title}`}
                        onClick={() => {
                          setPanel(false);
                          if (L.current.mode === "ride") return;
                          dive(st);
                        }}
                      >
                        {st.idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <p className="fine">○ 還沒去過　● 到過　紅章＝一站的名詞全部讀完。紀錄只存在這台裝置的瀏覽器裡。</p>
            <p className="fine">
              三角標的排法取自 1677 年保井春海〈天文分野之圖〉（京都大學藏）上的星位；銀河車站、三角標、綠色車票和上車的白光出自宮澤賢治《銀河鐵道之夜》。畫面參考影視颶風為深海呼吸拍的 MV〈銀河列車〉。汽笛是 C57 180 的錄音（SL Story&apos;s，CC BY-SA 4.0），噴氣聲是 Garratt 406 起步的錄音（SCHolar44，CC0）。
            </p>
          </div>
        </div>
      )}

      {help && (
        <div className="rl-sheet" role="dialog" aria-label="怎麼玩" onClick={(e) => e.target === e.currentTarget && setHelp(false)}>
          <div className="rl-help">
            <button className="x" onClick={() => setHelp(false)} aria-label="關閉">
              ×
            </button>
            <p className="rl-k">乘車須知</p>
            <h3>這是一座用課堂名詞排成的銀河</h3>
            {steps}
            <p className="fine">鍵盤：← → 上一站／下一站，M 路線圖，Esc 關閉。</p>
            <button className="rl-btn pri" onClick={() => setHelp(false)}>
              知道了
            </button>
          </div>
        </div>
      )}

      {stamp && (
        <div className="rl-stamp" style={lc(stamp)} aria-live="polite">
          {ASSETS.stamp && <img src={ASSETS.stamp} alt="" />}
          <span className="c">{stamp.code}</span>
          <b>{stamp.title}</b>
          <i>全部讀完</i>
        </div>
      )}

      {noGL && (
        <div className="rl-nogl">
          <p>這台裝置的瀏覽器沒辦法顯示銀河（需要 WebGL）。下面是四條路線的每一站：</p>
          {rail.lines.map((ln) => (
            <div key={ln.id}>
              <h3>{ln.name}</h3>
              <ul>
                {ln.stations.map((st) => (
                  <li key={st.key}>
                    <a href={st.url}>
                      {st.code} {st.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
