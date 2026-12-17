"use client";

import { useEffect, useMemo, useState } from "react";
import DATA from "./glossaryData.json";
import "./notes.css";

// 名詞解釋練習卡：考試常只給英文名詞、要用中文解釋。看英文 → 自己說出中文解釋 → 翻答案 → 標會／不會。
// 資料來自 glossary.mdx 的表格（scripts/glossary-data.mjs）；作答紀錄只存在這台裝置的瀏覽器。

type Term = { id: string; subj: string; sec: string; lec: number | null; zh: string; en: string; def: string };
type Rec = Record<string, { s: "ok" | "no"; t: number }>;
const TERMS = DATA as Term[];
const KEY = "term-quiz-v1";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** 表格裡的 markdown 片段 → HTML（<sub>、<sup>、`code`、\<） */
const md = (s: string) =>
  esc(s.replace(/\\</g, "<").replace(/`([^`]+)`/g, "$1"))
    .replace(/&lt;(\/?)(sub|sup)&gt;/g, "<$1$2>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const short = (sec: string) => sec.split("　")[0];

export function TermQuiz({ subject, finalFrom }: { subject: string; finalFrom?: number }) {
  const all = useMemo(() => TERMS.filter((t) => t.subj === subject), [subject]);
  const secs = useMemo(() => all.map((t) => t.sec).filter((s, i, a) => a.indexOf(s) === i), [all]);
  const [rec, setRec] = useState<Rec>({});
  const [ready, setReady] = useState(false);
  const [range, setRange] = useState(finalFrom ? "final" : "all");
  const [dir, setDir] = useState<"en" | "zh">("en");
  const [mode, setMode] = useState<"card" | "list">("card");
  const [onlyNo, setOnlyNo] = useState(false);
  const [seed, setSeed] = useState(1);
  const [pos, setPos] = useState(0);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [openAll, setOpenAll] = useState(false);
  useEffect(() => {
    try {
      setRec(JSON.parse(localStorage.getItem(KEY) || "{}"));
    } catch {}
    setSeed(Math.floor(Math.random() * 1e9));
    setReady(true);
  }, []);
  const pool = all.filter((t) =>
    range === "all" ? true : range === "final" ? (t.lec ?? 0) >= (finalFrom ?? 0) : range === "mid" ? (t.lec ?? 0) < (finalFrom ?? 0) : t.sec === range,
  );
  const queue = useMemo(() => {
    if (onlyNo) return pool.filter((t) => rec[t.id]?.s === "no");
    const r = rng(seed);
    const no = pool.filter((t) => rec[t.id]?.s === "no").sort((a, b) => rec[a.id].t - rec[b.id].t);
    const fresh = pool.filter((t) => !rec[t.id]).map((t) => [r(), t] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const ok = pool.filter((t) => rec[t.id]?.s === "ok").sort((a, b) => rec[a.id].t - rec[b.id].t);
    return [...no, ...fresh, ...ok];
    // 作答時不重排，換範圍、換一輪才重排
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, onlyNo, seed, ready, subject]);
  const cur = queue[pos];
  const mark = (id: string, s: "ok" | "no") => {
    setRec((prev) => {
      const r = { ...prev, [id]: { s, t: Date.now() } };
      try {
        localStorage.setItem(KEY, JSON.stringify(r));
      } catch {}
      return r;
    });
  };
  const next = () => { setPos((p) => p + 1); setShown(false); };
  const restart = () => { setSeed((s) => s + 1); setPos(0); setShown(false); };
  const pick = (k: string) => { setRange(k); setPos(0); setShown(false); setOnlyNo(false); };
  const done = pool.filter((t) => rec[t.id]).length;
  const nNo = pool.filter((t) => rec[t.id]?.s === "no").length;
  const nOk = pool.filter((t) => rec[t.id]?.s === "ok").length;
  const ranges: [string, string][] = finalFrom ? [["final", `期末（L${String(finalFrom).padStart(2, "0")} 起）`], ["mid", "期中"], ["all", "全部"]] : [["all", "全部"]];
  const front = (t: Term) => (dir === "en" ? t.en : t.zh);
  const back = (t: Term) => (dir === "en" ? t.zh : t.en);
  const small = { fontSize: "0.78rem", padding: "0.15rem 0.5rem" };
  return (
    <figure className="nd-not-prose ix-wrap">
      <figcaption className="ix-head">
        <b>名詞解釋練習卡</b>
        <span>{dir === "en" ? "看英文，先自己說出中文名稱和解釋，再翻答案" : "看中文，先說出英文名稱，再翻答案"}</span>
      </figcaption>
      <div style={{ padding: "0.8rem 1rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        <div className="ix-btns">
          {ranges.map(([k, n]) => <button key={k} type="button" className="ix-btn" aria-pressed={range === k} onClick={() => pick(k)}>{n}</button>)}
        </div>
        <div className="ix-btns">
          {secs.map((s) => <button key={s} type="button" className="ix-btn" style={small} aria-pressed={range === s} onClick={() => pick(s)} title={s}>{short(s)}</button>)}
        </div>
        <div className="ix-btns">
          <button type="button" className="ix-btn" style={small} aria-pressed={dir === "en"} onClick={() => { setDir("en"); setShown(false); }}>英 → 中</button>
          <button type="button" className="ix-btn" style={small} aria-pressed={dir === "zh"} onClick={() => { setDir("zh"); setShown(false); }}>中 → 英</button>
          <span style={{ width: "0.6rem" }} />
          <button type="button" className="ix-btn" style={small} aria-pressed={mode === "card"} onClick={() => setMode("card")}>一張一張</button>
          <button type="button" className="ix-btn" style={small} aria-pressed={mode === "list"} onClick={() => setMode("list")}>清單</button>
        </div>
        <div className="ix-readout">
          題庫 <b>{pool.length}</b> 個｜練過 <b>{done}</b>（{pool.length ? Math.round((done / pool.length) * 100) : 0}%）｜會 <b>{nOk}</b>｜不會 <b>{nNo}</b>
        </div>
        {mode === "card" ? (
          <>
            <div className="ix-btns">
              <button type="button" className="ix-btn" style={small} aria-pressed={onlyNo} onClick={() => { setOnlyNo(!onlyNo); setPos(0); setShown(false); }}>只練「不會」的（{nNo}）</button>
              <button type="button" className="ix-btn" style={small} onClick={restart}>重新洗牌</button>
            </div>
            {cur ? (
              <div style={{ border: "2px solid hsl(var(--foreground) / 0.25)", padding: "1rem", display: "flex", flexDirection: "column", gap: "0.6rem", minHeight: "11rem" }}>
                <div style={{ fontSize: "0.75rem", opacity: 0.7 }}>
                  {pos + 1} / {queue.length}｜{cur.sec}
                  {rec[cur.id] ? `｜上次：${rec[cur.id].s === "ok" ? "會" : "不會"}` : ""}
                </div>
                <div style={{ fontSize: "1.45rem", fontWeight: 900, lineHeight: 1.35 }} dangerouslySetInnerHTML={{ __html: md(front(cur)) }} />
                {shown ? (
                  <div style={{ borderLeft: "4px solid var(--teal)", paddingLeft: "0.7rem", lineHeight: 1.7 }}>
                    <div style={{ fontWeight: 800, fontSize: "1.05rem" }} dangerouslySetInnerHTML={{ __html: md(back(cur)) }} />
                    <div dangerouslySetInnerHTML={{ __html: md(cur.def) }} />
                  </div>
                ) : null}
                <div className="ix-btns" style={{ marginTop: "auto" }}>
                  {!shown ? (
                    <button type="button" className="ix-btn" onClick={() => setShown(true)}>看答案</button>
                  ) : (
                    <>
                      <button type="button" className="ix-btn" onClick={() => { mark(cur.id, "ok"); next(); }}>會 →</button>
                      <button type="button" className="ix-btn" onClick={() => { mark(cur.id, "no"); next(); }}>不會 →</button>
                    </>
                  )}
                  <button type="button" className="ix-btn" style={small} onClick={next}>跳過</button>
                </div>
              </div>
            ) : (
              <div className="ix-readout">
                {queue.length === 0 ? (onlyNo ? "這個範圍沒有標「不會」的名詞。" : "這個範圍沒有名詞。") : "這一輪做完了！"}
                {queue.length ? <><br /><button type="button" className="ix-btn" style={{ marginTop: 6 }} onClick={restart}>再來一輪</button></> : null}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="ix-btns">
              <button type="button" className="ix-btn" style={small} aria-pressed={openAll} onClick={() => { setOpenAll(!openAll); setOpen({}); }}>{openAll ? "全部收起" : "全部展開"}</button>
            </div>
            <ol style={{ margin: 0, paddingLeft: "1.4rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {pool.map((t) => {
                const o = openAll ? !open[t.id] : !!open[t.id];
                const st = rec[t.id]?.s;
                return (
                  <li key={t.id} style={{ lineHeight: 1.55 }}>
                    <button type="button" onClick={() => setOpen({ ...open, [t.id]: !open[t.id] })} style={{ background: "none", border: "none", padding: 0, color: "inherit", cursor: "pointer", textAlign: "left", fontWeight: 700 }}>
                      <span dangerouslySetInnerHTML={{ __html: md(front(t)) }} />
                      <span style={{ fontWeight: 400, opacity: 0.6, fontSize: "0.8rem" }}>　{short(t.sec)}{st ? (st === "ok" ? "　✓" : "　✗") : ""}</span>
                    </button>
                    {o ? (
                      <div style={{ fontSize: "0.88rem", borderLeft: "3px solid var(--teal)", paddingLeft: 8, margin: "2px 0 4px" }}>
                        <b dangerouslySetInnerHTML={{ __html: md(back(t)) }} />：<span dangerouslySetInnerHTML={{ __html: md(t.def) }} />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </>
        )}
        <div className="ix-note">
          作答時：先講出中文名稱，再用一兩句話說「它是什麼」＋一個特徵或例子，這就是名詞解釋的標準答案長度。標「不會」的名詞下一輪會排在最前面。紀錄只存在這台裝置的瀏覽器，換手機或清除瀏覽資料就會重來。
        </div>
      </div>
    </figure>
  );
}
