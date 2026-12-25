"use client";

import { useEffect, useRef, useState } from "react";
import home from "./v-home";
import more from "./v-more";
import "./pick.css";

/* eslint-disable @typescript-eslint/no-explicit-any */
type V = { id: string; group: string; name: string; hint: string; css: string; html: (d: any) => string; run?: (r: any, d: any, api: any) => void | (() => void) };
const ALL = [...home, ...more] as V[];
const BASE = `:host{display:block;font:400 17px/1.6 var(--n);container-type:size}*{box-sizing:border-box}button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}a{cursor:pointer}:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const KEY = "wilson-pick-1";
type Vote = "喜歡" | "還好" | "不要";
type Votes = Record<string, { v: Vote; d?: string }>;

export default function Picker({ data }: { data: any }) {
  const stage = useRef<HTMLDivElement>(null);
  const detail = useRef<string | undefined>(undefined);
  const [i, setI] = useState(-1);
  const [votes, setVotes] = useState<Votes>({});
  const [copied, setCopied] = useState(false);
  const cur = ALL[i];

  useEffect(() => {
    let saved: Votes = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch {}
    setVotes(saved);
    const hash = ALL.findIndex((v) => v.id === location.hash.slice(1));
    const next = ALL.findIndex((v) => !saved[v.id]);
    setI(hash >= 0 ? hash : next < 0 ? ALL.length : next);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (!cur || !el) return;
    detail.current = undefined;
    const host = document.createElement("div");
    host.className = "pk-host";
    el.replaceChildren(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${BASE}${cur.css}</style><div style="height:100%;overflow:auto">${cur.html(data)}</div>`;
    const stop = cur.run?.(root, data, { detail: (d: string) => (detail.current = d) });
    history.replaceState(null, "", `#${cur.id}`);
    return () => {
      stop?.();
      host.remove();
    };
  }, [cur, data]);

  const vote = (v: Vote) => {
    const next = { ...votes, [cur.id]: { v, d: detail.current } };
    setVotes(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    setI(i + 1);
  };
  const text = (["喜歡", "還好", "不要"] as Vote[])
    .map((v) => `${v}：${ALL.filter((x) => votes[x.id]?.v === v).map((x) => `${x.group}「${x.name}」${votes[x.id].d ? `（${votes[x.id].d}）` : ""}`).join("、") || "沒有"}`)
    .join("\n");

  return (
    <div className="pk">
      <div className="pk-stage" ref={stage} hidden={i >= ALL.length} />
      {i >= ALL.length ? (
        <div className="pk-end">
          <h1>挑完了</h1>
          <p>按複製，貼給我就好。點名字可以回去重看。</p>
          <button
            type="button"
            className="pk-copy"
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
          >
            {copied ? "複製好了" : "複製結果"}
          </button>
          <ul>
            {ALL.map((x, n) => (
              <li key={x.id}>
                <button type="button" onClick={() => setI(n)}>
                  {x.group}・{x.name}
                </button>
                <span>{votes[x.id]?.v ?? "還沒選"}</span>
              </li>
            ))}
          </ul>
          <pre>{text}</pre>
        </div>
      ) : cur ? (
        <div className="pk-bar">
          <button type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="上一個">←</button>
          <p>
            <b>{cur.group}・{cur.name}</b>
            <span>{i + 1}／{ALL.length}　{cur.hint}</span>
          </p>
          <div>
            {(["不要", "還好", "喜歡"] as Vote[]).map((v) => (
              <button key={v} type="button" className={votes[cur.id]?.v === v ? "on" : ""} onClick={() => vote(v)}>
                {v}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setI(i + 1)} aria-label="下一個">→</button>
        </div>
      ) : null}
    </div>
  );
}
