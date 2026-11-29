"use client";

// 知識星圖：銀河鐵道。點進來先穿過網站的雜訊，拿到一張綠色車票，上車就到銀河車站。
// 四條路線＝四門課，一站＝一篇筆記，站旁天空的三角標＝那一頁的名詞；跨科連線可以轉乘。
// 靈感與細節出自宮澤賢治《銀河鐵道之夜》（公有領域）：銀河車站的閃光、三角標、水晶的河沙、綠色車票、玻璃的呼子。
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { STRIDE, UP, add, buildParticles, buildRail, cross, dot, len, lerp3, mul, norm, sideOf, sub, trackAt, type RailData, type Station, type TermStar, type V3 } from "./rail-world";
import { lookAt, makeRenderer, mulMat, perspective, project, type Mat, type Renderer } from "./rail-gl";
import { makeSfx, type Sfx } from "./sfx";
import { RailTicket } from "./RailTicket";
import { ASSETS } from "./rail-assets";

const SEEN = "ks-seen-v1"; // 和舊版星圖共用：讀過的名詞
const RAIL = "ks-rail-v1"; // 到過的站
const SND = "ks-sound";
const HINT = "ks-rail-hint"; // 看過「點星看解釋」的提示就不再出現

type Mode = "gate" | "hero" | "ticket" | "hub" | "ride" | "station" | "map";
type Pose = { eye: V3; dir: V3 };
type Ride = { line: number; s0: number; s1: number; bez?: V3[]; t0: number; dur: number; to: Station | null; pick?: string };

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
const bez = (p: V3[], t: number): V3 => {
  const u = 1 - t;
  return add(add(mul(p[0], u * u * u), mul(p[1], 3 * u * u * t)), add(mul(p[2], 3 * u * t * t), mul(p[3], t * t * t)));
};
const bezD = (p: V3[], t: number): V3 => {
  const u = 1 - t;
  return add(add(mul(sub(p[1], p[0]), 3 * u * u), mul(sub(p[2], p[1]), 6 * u * t)), mul(sub(p[3], p[2]), 3 * t * t));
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
  const signEl = useRef<HTMLDivElement>(null);
  const cardEl = useRef<HTMLDivElement>(null);
  const ctlEl = useRef<HTMLElement>(null);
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
    dir: norm([0, -0.35, -1]) as V3,
    vp: new Float32Array(16) as Mat,
    hist: [] as { t: number; vp: Mat }[],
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
    l.blend = { from: { eye: [...l.eye] as V3, dir: [...l.dir] as V3 }, t0: now(), dur: Math.max(0.05, dur * (l.reduce ? 0.3 : 1)) };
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
      d[o + 8] = -1;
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
    l.sel = null;
    setSel(null);
    setMode("ride");
    setRideTo({ st: to, bridge: false, dur });
    paintTerms();
    play((s) => s.whistle());
  };
  const bridge = (to: Station, pick?: string) => {
    const l = L.current;
    const a = l.cur;
    if (!a) return;
    const p0 = add(a.pos, [0, 15, 0]),
      p3 = add(to.pos, [0, 15, 0]);
    const ch = len(sub(p3, p0));
    const h = Math.min(170, ch * 0.2) + 40,
      k = Math.min(240, ch * 0.38);
    const p = [p0, add(add(p0, mul(a.tan, k)), [0, h, 0]), add(sub(p3, mul(to.tan, k)), [0, h, 0]), p3];
    const dur = clamp(2.4 + ch / 170, 3, 8) * (l.reduce ? 0.25 : 1);
    startBlend(1.1);
    l.ride = { line: to.line, s0: 0, s1: 0, bez: p, t0: now(), dur, to, pick };
    l.sel = null;
    setSel(null);
    setMode("ride");
    setRideTo({ st: to, bridge: true, dur });
    paintTerms();
    play((s) => {
      s.whistle();
      s.comet(dur * 0.8);
    });
  };
  const next = () => {
    const c = L.current.cur;
    if (!c || L.current.mode !== "station") return;
    const ln = rail.lines[c.line];
    const n = ln.stations[c.idx + 1];
    if (n) rideLine(c.line, c.s, n.s, n);
  };
  const prev = () => {
    const c = L.current.cur;
    if (!c || L.current.mode !== "station") return;
    const p = rail.lines[c.line].stations[c.idx - 1];
    if (p) rideLine(c.line, c.s, p.s, p);
    else rideLine(c.line, c.s, -30, null);
  };
  const depart = (k: number) => {
    const first = rail.lines[k].stations[0];
    rideLine(k, -30, first.s, first, 2.2);
    play((s) => s.depart());
  };
  const dive = (st: Station, pick?: string) => {
    play((s) => s.comet(2.2));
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
        l.cur = to;
        setCur(to);
      } else {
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
  const board = () => {
    const l = L.current;
    sfx.current ??= makeSfx();
    if (l.snd) sfx.current.ready();
    l.flashT = now();
    play((s) => s.flash());
    setAnnounce(true);
    setTimeout(() => setAnnounce(false), 2800);
    if (l.deep) {
      const { st, pick } = l.deep;
      l.deep = null;
      setDeepSt(null);
      setPending(true);
      setMode("hub");
      setTimeout(() => dive(st, pick), 1700);
    } else setMode("hub");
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
      l.snd = localStorage.getItem(SND) === "1";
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
    let r: Renderer | null = null;
    try {
      r = makeRenderer(cv, buildParticles(rail, small ? 0.5 : 1), rail.terms.length);
    } catch (e) {
      console.error(e);
    }
    if (!r) {
      setNoGL(true);
      return () => {
        clearTimeout(t2);
        document.documentElement.classList.remove("rl-lock");
      };
    }
    R.current = r;
    paintTerms();
    const ctx = ov.getContext("2d")!;
    const size = () => {
      const W = el.clientWidth,
        H = el.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
      l.W = W;
      l.H = H;
      l.dpr = dpr;
      l.fovy = ((W / H < 0.8 ? 70 : 56) * Math.PI) / 180;
      r!.resize(Math.round(W * dpr), Math.round(H * dpr));
      ov.width = Math.round(W * dpr);
      ov.height = Math.round(H * dpr);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    // ---- 鏡頭 ----
    const hfov = () => 2 * Math.atan(Math.tan(l.fovy / 2) * (l.W / l.H));
    const poseHub = (): Pose => {
      const k = (l.W / l.H < 0.8 ? 1.55 : 1) * (l.mode === "hero" || l.mode === "ticket" || l.mode === "gate" ? 1.9 : 1);
      const a = l.reduce ? 0.3 : 0.3 + l.t * 0.022;
      const eye: V3 = [Math.sin(a) * 340 * k, 125 * k, Math.cos(a) * 340 * k];
      return { eye, dir: norm(sub([0, -18, 0], eye)) };
    };
    const poseTrack = (k: number, s: number, sign: number, yaw: number): Pose => {
      const { p, t } = trackAt(rail.lines[k].track, s);
      const side = sideOf(t);
      const f = mul(t, sign);
      return { eye: add(add(p, [0, 15, 0]), mul(side, -4)), dir: norm(add(add(mul(f, Math.cos(yaw)), mul(side, Math.sin(yaw))), [0, -0.13, 0])) };
    };
    const poseStation = (st: Station): Pose => {
      // 站名牌在上、名詞卡在右下（手機在下）：星座放進剩下的空間正中間，名字往右長，所以橫向多留一點
      const f = l.H / 2 / Math.tan(l.fovy / 2);
      const availH = Math.max(120, l.H - l.fr.top - l.fr.bottom);
      const availW = Math.max(160, l.W - l.fr.right - 24);
      const fit = Math.min(Math.atan(availH / 2 / f), Math.atan((availW / 2 / f) * (l.W < 560 ? 0.62 : 0.72)));
      const dist = (st.ext * 0.5 + 6) / Math.tan(fit);
      const cy = l.fr.top + availH / 2 - l.H / 2,
        cx = -l.fr.right / 2;
      const right = norm(cross(st.cN, UP)),
        up = cross(right, st.cN);
      const dir = norm(add(add(st.cN, mul(up, cy / f)), mul(right, -cx / f)));
      return { eye: sub(st.cpos, mul(st.cN, dist)), dir };
    };
    const poseMap = (): Pose => {
      const fit = Math.min(l.fovy, hfov());
      const D = (rail.radius * (l.W < 560 ? 0.98 : 1.12)) / Math.tan(fit / 2);
      const eye: V3 = [0, D * 0.93, D * 0.36];
      return { eye, dir: norm(mul(eye, -1)) };
    };
    const rideState = (rd: Ride, t: number) => {
      const x = clamp((t - rd.t0) / rd.dur);
      const f = prof(x),
        fd = profD(x) / rd.dur;
      if (rd.bez) {
        const d = bezD(rd.bez, f);
        // 轉乘：從旋臂上方飛過去，往下看得到底下的銀河
        return { pose: { eye: bez(rd.bez, f), dir: norm(add(norm(d), [0, -0.32, 0])) }, speed: len(d) * fd, done: x >= 1 };
      }
      const sign = rd.s1 >= rd.s0 ? 1 : -1;
      return { pose: poseTrack(rd.line, rd.s0 + (rd.s1 - rd.s0) * f, sign, 0.3 * sign), speed: Math.abs(rd.s1 - rd.s0) * fd, done: x >= 1 };
    };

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
        ];
        const fits = ([x, , r]: number[]) => (r ? x + w < W - 6 : x - w > 6);
        const c = cands.find((k) => fits(k) && !hit(k[2] ? [k[0], k[1] - fs * 0.7, k[0] + w, k[1] + fs * 0.7] : [k[0] - w, k[1] - fs * 0.7, k[0], k[1] + fs * 0.7])) ?? cands.find(fits) ?? cands[p[0] < W / 2 ? 0 : 1];
        const [x, y, r] = c;
        boxes.push(r ? [x, y - fs * 0.7, x + w, y + fs * 0.7] : [x - w, y - fs * 0.7, x, y + fs * 0.7]);
        boxes.push([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6]);
        place[i] = { x, y, right: !!r };
        l.lbl.push({ b: r ? [p[0] - 14, y - fs, x + w + 8, y + fs] : [x - w - 8, y - fs, p[0] + 14, y + fs], q });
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
          ctx.font = font(9.5, true);
          ctx.fillStyle = "rgba(220,230,255,.6)";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(st.code, (p[0] + 7) * dpr, (p[1] - 7) * dpr);
        }
      }
      ctx.globalAlpha = a0;
      const hp = project(vp, [0, 0, 0], W, H);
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
      const t = now();
      const dt = Math.min(0.05, t - (l.t || t - 0.016));
      l.t = t;
      if (l.mode === "station") {
        const bx = el.getBoundingClientRect();
        const sg = signEl.current?.getBoundingClientRect();
        const cd = cardEl.current?.getBoundingClientRect();
        const top = sg ? sg.bottom - bx.top + 14 : 270;
        const cb = ctlEl.current?.getBoundingClientRect();
        let bottom = cb ? bx.bottom - cb.top + (l.W < 760 ? 14 : 30) : 90,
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
      if (l.ride) {
        const rs = rideState(l.ride, t);
        target = rs.pose;
        speed = rs.speed;
        if (rs.done) {
          const rd = l.ride;
          l.eye = rs.pose.eye;
          l.dir = rs.pose.dir;
          l.blend = null;
          if (rd.to) arrive(rd.to, 1.4, rd.pick);
          else goHub(1.8);
        }
      } else if (l.mode === "station" && l.cur) target = poseStation(l.cur);
      else if (l.mode === "map") target = poseMap();
      else target = poseHub();
      let pose = target;
      if (l.blend) {
        const e = clamp((t - l.blend.t0) / l.blend.dur);
        const k = ease(e);
        pose = { eye: lerp3(l.blend.from.eye, target.eye, k), dir: slerp(l.blend.from.dir, target.dir, k) };
        if (e >= 1) l.blend = null;
      }
      l.eye = pose.eye;
      l.dir = pose.dir;
      // 滑鼠或手指帶一點視差
      const lk = l.look;
      lk.x += (lk.tx - lk.x) * Math.min(1, dt * 5);
      lk.y += (lk.ty - lk.y) * Math.min(1, dt * 5);
      const right = norm(cross(pose.dir, UP));
      const K = l.mode === "map" ? 0.05 : 0.12;
      const dir = norm(add(add(pose.dir, mul(right, lk.x * K)), mul(UP, -lk.y * K)));
      const bob = l.reduce ? 0 : Math.sin(t * 11) * 0.06 * clamp(speed / 90);
      const eye = add(pose.eye, [0, bob, 0]);
      const asp = l.W / l.H;
      const vp = mulMat(perspective(l.fovy, asp, 0.5, 20000), lookAt(eye, add(eye, dir)));
      l.vp = vp;
      l.hist.push({ t, vp });
      while (l.hist.length > 2 && l.hist[1].t < t - 0.075) l.hist.shift();
      // 首屏：銀河在字標後面慢慢轉；看車票時暗下來；上車時一口氣亮起來
      let fade = l.mode === "gate" ? 0 : l.mode === "hero" ? (ASSETS.heroVideoWide ? 0 : 0.85) : l.mode === "ticket" ? 0.28 : 1;
      if (l.flashT > 0) {
        const x = t - l.flashT;
        fade = x < 0.14 ? (x / 0.14) * 2.8 : 1 + 1.8 * Math.exp(-(x - 0.14) * 2.1);
        if (x > 4) l.flashT = -1;
      }
      l.fade += (fade - l.fade) * (l.flashT > 0 ? 1 : Math.min(1, dt * 3));
      const sizeK = 1 + clamp((eye[1] - 260) / 1600) * 2.2 + Math.max(0, l.fade - 1) * 0.35;
      r!.draw({ vp, vpOld: l.hist[0].vp, fovy: l.fovy, time: t, fade: l.fade, tw: l.reduce ? 0 : 0.38, streak: l.reduce ? 0 : clamp((speed - 30) / 140) * 0.6, dpr: l.dpr, sizeK, riverK: 1 + clamp((eye[1] - 260) / 1600) * 0.15, fogK: 1 - clamp((eye[1] - 200) / 900), bloom: 0.42, grain: l.reduce ? 0 : 0.045, bg: 1 });
      if (speed > 8) {
        l.clack += (dt * speed) / 48;
        if (l.clack >= 1) {
          l.clack -= 1;
          play((s) => s.clack(clamp(speed / 100, 0.25, 1)));
        }
      }
      ctx.clearRect(0, 0, ov.width, ov.height);
      if (l.mode === "station" && l.cur) drawStation(vp, l.cur, t);
      if (l.mode === "map") drawMap(vp, t);
    };
    raf = requestAnimationFrame(frame);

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
        const hp = project(l.vp, [0, 0, 0], l.W, l.H);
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
        }
      }
    };
    window.addEventListener("keydown", onKey);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __rl: unknown }).__rl = { L, rail };
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t2);
      ro.disconnect();
      cv.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      r!.dispose();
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
        <b>01</b>
        <span>
          <strong>一條路線是一門課，一站是一篇筆記。</strong>四門地科課排成銀河的四條旋臂。
        </span>
      </li>
      <li>
        <b>02</b>
        <span>
          <strong>到站後，點天上的星或它旁邊的名字</strong>，就會看到這個名詞的意思。
        </span>
      </li>
      <li>
        <b>03</b>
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
          <div className="rl-gate-t" data-text="威爾森的生活札記">
            威爾森的生活札記
          </div>
          <div className="rl-gate-m">{"// 知識星圖 ─ 轉乘 銀河鐵道"}</div>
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
            <div className="rl-tenki" aria-hidden>
              <i />
            </div>
            <p className="rl-k">WILSON&apos;S NOTES · KNOWLEDGE STAR MAP</p>
            <h1 className="rl-logo">銀河鐵道</h1>
            <p className="rl-k rl-logo-en">GALACTIC RAILROAD</p>
            <p className="rl-lead">把四門地科課的 {rail.terms.length} 個名詞，排成一座可以搭車旅行的銀河。</p>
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
            <p className="rl-k">HOW TO RIDE · 乘車須知</p>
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

      {/* ---------- 上方：回去、說明、聲音 ---------- */}
      {inWorld && (
        <div className="rl-top">
          <Link href={back.href} className="rl-chip">
            ← {back.label}
          </Link>
          <div className="rl-top-r">
            <button className="rl-chip sq" onClick={() => setHelp(true)} aria-label="怎麼玩">
              ?
            </button>
            <button className={`rl-chip sq${sound ? " on" : ""}`} onClick={toggleSound} aria-pressed={sound} aria-label="聲音">
              ♪
            </button>
          </div>
        </div>
      )}

      {/* ---------- 銀河車站 ---------- */}
      {mode === "hub" && !pending && !announce && (
        <>
          <header className="rl-title">
            <p className="rl-k">GINGA STATION · 銀河車站</p>
            <h2>選一條路線出發</h2>
            <p className="rl-meta">四門課是銀河的四條旋臂，一站是一篇筆記。</p>
          </header>
          <ul className="rl-plats">
            {rail.lines.map((ln, k) => (
              <li key={ln.id}>
                <button onClick={() => depart(k)} style={{ "--lc": ln.css } as CSSProperties}>
                  <span className="no">{String(k + 1).padStart(2, "0")}</span>
                  <b>{ln.name}</b>
                  <span className="sub">
                    {ln.subject.name} · {ln.stations.length} 站{ln.stations.some((s) => visited.has(s.key)) ? ` · 到過 ${ln.stations.filter((s) => visited.has(s.key)).length}` : ""}
                  </span>
                  <span className="go">往 {ln.stations[0].title} →</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* ---------- 行駛中 ---------- */}
      {mode === "ride" && rideTo && (
        <header className="rl-title ride" style={lc(rideTo.st)} key={`${rideTo.st?.key}-${rideTo.bridge}`}>
          <p className="rl-k">{rideTo.bridge ? "TRANSFER · 轉乘中" : "NEXT STATION · 下一站"}</p>
          <h2>
            {rideTo.st ? (
              <>
                <span className="code">{rideTo.st.code}</span>
                {rideTo.st.title}
              </>
            ) : (
              "銀河車站"
            )}
          </h2>
          <div className="rl-prog">
            <i style={{ animationDuration: `${rideTo.dur}s` }} />
          </div>
        </header>
      )}

      {/* ---------- 到站 ---------- */}
      {mode === "station" && cur && line && (
        <header ref={signEl} className={`rl-title st${sel ? " has-card" : ""}`} style={lc(cur)} key={cur.key}>
          <p className="rl-k">
            STATION {cur.code} · {line.name} · {line.subject.name} {cur.chCode}
          </p>
          <h2>
            <span className="code">{cur.code}</span>
            {cur.title}
          </h2>
          <p className="rl-meta">
            {cur.terms.length} 座三角標 · 讀過 {read}
            {read === cur.terms.length && " · 已蓋章"}
            <a href={cur.url}>讀這一站的筆記 →</a>
          </p>
          {transfers.length > 0 && (
            <div className="rl-tr">
              {transfers.map((x) => (
                <button key={x.st.key} onClick={() => bridge(x.st, x.pick)} style={{ "--tc": rail.lines[x.st.line].css } as CSSProperties} title={`從「${x.from}」轉乘`}>
                  ⇄ 轉乘 {x.st.code} {x.st.title}
                </button>
              ))}
            </div>
          )}
        </header>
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
            TERM · {sel.st.code} · {sel.st.terms.indexOf(sel) + 1}／{sel.st.terms.length}
          </p>
          <h3>{sel.short}</h3>
          {en(sel) && <p className="en">{en(sel)}</p>}
          <p className="desc">{sel.t.desc}</p>
          {(rail.hops.get(sel.id) ?? []).map((h) => {
            const o = rail.byId.get(h.id)!;
            return (
              <button key={h.id} className="hop" onClick={() => bridge(o.st, o.id)} style={{ "--tc": rail.lines[o.st.line].css } as CSSProperties}>
                <span className="rl-k">{h.kind === "same" ? "SAME TERM · 同一個名詞" : "RELATED · 相關的概念"}</span>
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

      {/* ---------- 下方操作列 ---------- */}
      {inWorld && (
        <nav ref={ctlEl} className={`rl-ctl${mode === "station" ? " st" : ""}`} aria-label="操作">
          {mode === "station" && cur && (
            <button className="rl-btn prev" onClick={prev} aria-label="上一站">
              <span className="ic">←</span>
              <span className="tx">
                <small>上一站</small>
                {prevSt ? `${prevSt.code} ${prevSt.title}` : "銀河車站"}
              </span>
            </button>
          )}
          <button className={`rl-btn${mode === "map" ? " on" : ""}`} onClick={openMap}>
            <span className="ic">◎</span>
            <span className="tx">{mode === "map" ? "回到列車" : "路線圖"}</span>
          </button>
          <button className={`rl-btn${panel ? " on" : ""}`} onClick={() => setPanel((v) => !v)}>
            <span className="ic">▤</span>
            <span className="tx">
              車票 <em>{stamps}／{rail.stations.length}</em>
            </span>
          </button>
          {mode === "station" && cur && (
            <button className="rl-btn pri next" onClick={next} disabled={!nextSt} style={lc(cur)} aria-label="下一站">
              <span className="tx">
                <small>{nextSt ? "下一站" : "終點站"}</small>
                {nextSt ? `${nextSt.code} ${nextSt.title}` : "這條線到底了"}
              </span>
              <span className="ic">→</span>
            </button>
          )}
        </nav>
      )}
      {mode === "map" && (
        <header className="rl-title">
          <p className="rl-k">ROUTE MAP · 路線圖</p>
          <h2>點一站，直接飛過去</h2>
          <p className="rl-meta">點中間的「銀河車站」回到起點。紅圈是已經蓋章的站。</p>
        </header>
      )}

      {/* ---------- 車票與站章 ---------- */}
      {panel && inWorld && (
        <div className="rl-sheet" role="dialog" aria-label="車票與站章" onClick={(e) => e.target === e.currentTarget && setPanel(false)}>
          <div className="rl-panel">
            <button className="x" onClick={() => setPanel(false)} aria-label="關閉">
              ×
            </button>
            <p className="rl-k">TICKET · 車票與站章</p>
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
              三角標的排法取自 1677 年保井春海〈天文分野之圖〉（京都大學藏）上的星位；銀河車站、三角標、水晶的河沙和綠色車票出自宮澤賢治《銀河鐵道之夜》。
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
            <p className="rl-k">HOW TO RIDE · 乘車須知</p>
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
