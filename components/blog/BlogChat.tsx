"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Post = { href: string; title: string; date: string; description: string; outside: boolean };
type Props = {
  posts: Post[];
  tags: { name: string; href: string }[];
  trip: { title: string; place: string; src: string; ar: number } | null;
};
type Msg = { id: number; me?: boolean; body: ReactNode; wide?: boolean };

const FIRST = 4;

function PostCard({ post }: { post: Post }) {
  return (
    <Link href={post.href} className="bc-post">
      <b>{post.title}</b>
      {post.description ? <span>{post.description}</span> : null}
      <small>
        {post.date}
        {post.outside ? "　外部文章" : ""}
      </small>
    </Link>
  );
}

// 日常碎念首頁：像在跟我聊天。文章是我傳過去的訊息，下面的問題點了我會回
// 回答都取自〈Hello World!〉和文章本人寫過的話
export default function BlogChat({ posts, tags, trip }: Props) {
  const asks: { q: string; a: ReactNode[] }[] = [
    {
      q: "你在念什麼？",
      a: ["師範大學地科系。", "最初讓我喜歡上科學的是天文，但念著念著，發現自己喜歡地球物理和地震。"],
    },
    ...(trip
      ? [
          {
            q: "最近去了哪？",
            a: [
              <Link key="t" href="/gallery" className="bc-pic">
                <img src={trip.src} alt={trip.place} style={{ aspectRatio: trip.ar }} />
              </Link>,
              trip.title,
            ],
          },
        ]
      : []),
    {
      q: "你會畫畫喔？",
      a: [
        <Link key="d" href="/blog/three-body-1" className="bc-pic">
          <img src="/img/three-body-1/redraw.jpg" alt="威爾森重繪的三體電視劇宣傳劇照" style={{ aspectRatio: "560 / 530" }} />
        </Link>,
        "三體電視劇宣傳劇照，小森親手重繪。",
      ],
    },
    {
      q: "INTP 是什麼樣子？",
      a: ["對「為什麼」停不下來的那種人。", "腦袋裡同時開著很多分頁，常常一個問題還沒想完，就會因為其他問題而去想下一個。"],
    },
    {
      q: "在練什麼運動？",
      a: ["最近在練習游泳，開始喜歡上那種自由在水裡的感覺，雖然還是不會滑手跟換氣。"],
    },
    {
      q: "有哪些主題？",
      a: [
        <span key="g" className="bc-tags">
          {tags.map((t) => (
            <Link key={t.name} href={t.href}>
              {t.name}
            </Link>
          ))}
        </span>,
      ],
    },
    { q: "要不要出門？", a: ["快約我出門！"] },
  ];

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [all, setAll] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const n = useRef(0);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 有新訊息就捲到最下面，剛打開時不捲
  useEffect(() => {
    if (!msgs.length) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    end.current?.scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" });
  }, [msgs.length, typing]);

  function say(body: ReactNode, me = false) {
    const id = n.current++;
    setMsgs((m) => [...m, { id, me, body }]);
  }

  function ask(q: string, a: ReactNode[]) {
    if (typing) return;
    setAsked((x) => [...x, q]);
    say(q, true);
    setTyping(true);
    const step = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 750;
    a.forEach((body, i) =>
      timers.current.push(
        window.setTimeout(
          () => {
            say(body);
            if (i === a.length - 1) setTyping(false);
          },
          step * (i + 1),
        ),
      ),
    );
  }

  const left = asks.filter((x) => !asked.includes(x.q));
  const shown = all ? posts : posts.slice(0, FIRST);

  return (
    <main className="bc">
      <h1 className="sr-only">日常碎念</h1>
      <div className="bc-log" aria-live="polite">
        <div className="bc-b">哈囉！我是威爾森，也可以叫我小森。</div>
        <div className="bc-b">我好像有點難懂，也有點難聊，但至少做出了一些東西。</div>
        {shown.map((p) => (
          <div className="bc-b is-card" key={p.href}>
            <PostCard post={p} />
          </div>
        ))}
        {posts.length > shown.length ? (
          <button type="button" className="bc-more" onClick={() => setAll(true)}>
            往前還有 {posts.length - shown.length} 篇
          </button>
        ) : null}
        {msgs.map((m) => (
          <div key={m.id} className={`bc-b ${m.me ? "is-me" : ""} ${typeof m.body === "string" ? "" : "is-pic"}`}>
            {m.body}
          </div>
        ))}
        {typing ? (
          <div className="bc-b is-typing" aria-label="正在輸入">
            <i />
            <i />
            <i />
          </div>
        ) : null}
        <div ref={end} className="bc-end" />
      </div>
      <div className="bc-ask">
        <div>
          {left.map((x) => (
            <button key={x.q} type="button" onClick={() => ask(x.q, x.a)} disabled={typing}>
              {x.q}
            </button>
          ))}
          {left.length === 0 ? (
            <a href="https://instagram.com/sleepy__wilson" target="_blank" rel="noreferrer">
              到 IG 找我聊聊！
            </a>
          ) : null}
        </div>
      </div>
    </main>
  );
}
