// 學習日常、抽牌、碎念、關於我、字體配色（只給挑選頁用）
const on = (el, ev, f, o) => el.addEventListener(ev, f, o);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pick = (D, place, n = 0) => D.photos.filter((p) => p.place.includes(place))[n] || D.photos[n];
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const card = (k) => `/img/tarot/${k}.webp`;
const shuffle = (a) => [...a].map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const FLIP = `
.fc{perspective:1400px;display:block}.fc>span{display:block;position:relative;aspect-ratio:3/5;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,.7,.2,1)}
.fc img{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;border-radius:4.5%/2.7%}
.fc img+img{transform:rotateY(180deg)}.fc.o>span{transform:rotateY(180deg)}`;
const flip = (k) => `<span><img src="${card("back")}" alt="牌背"><img src="${card(k)}" alt=""></span>`;

export default [
  // ---------- 學習日常 ----------
  {
    id: "note-ask", group: "學習日常", name: "你要準備哪一科？", hint: "點科目",
    css: `
.r{min-height:100cqh;padding:8cqh 6cqw 80px;background:var(--b,#f7f8f6);color:var(--k,#22302f);transition:background .5s,color .5s}
.q{font:400 20px var(--t);margin:0 0 26px}
.l{display:flex;flex-wrap:wrap;gap:4px 34px}.l button{font:400 clamp(32px,5.6cqw,78px)/1.35 var(--t);transition:opacity .3s}
.r.o .l button:not(.o){opacity:.28}
.c{columns:3 240px;column-gap:40px;margin-top:36px}.c a{display:block;break-inside:avoid;padding:9px 0;font-size:17px;border-bottom:1px solid currentColor;border-color:color-mix(in srgb,currentColor 22%,transparent);animation:u .5s both;animation-delay:calc(var(--i)*18ms)}
@keyframes u{from{opacity:0;transform:translateY(14px)}}`,
    html: (D) => `<div class="r"><p class="q">你要準備哪一科？</p><div class="l">${D.courses.map((c, i) => `<button data-i="${i}">${c.name}</button>`).join("")}</div><div class="c"></div></div>`,
    run(R, D) {
      const r = R.querySelector(".r"), c = R.querySelector(".c"), C = ["#2f7f77", "#3f7fb0", "#e2603f", "#5c8a48", "#7a6fb3", "#c98a1c", "#366b86", "#c06470", "#8a6a3c", "#54606b"];
      R.querySelectorAll(".l button").forEach((b) => on(b, "click", () => {
        R.querySelectorAll(".l button").forEach((x) => x.classList.toggle("o", x === b));
        r.classList.add("o"); const i = +b.dataset.i;
        r.style.setProperty("--b", C[i % C.length]); r.style.setProperty("--k", "#fff");
        c.innerHTML = D.courses[i].ch.map((x, n) => `<a style="--i:${n}">${esc(x)}</a>`).join("");
      }));
    },
  },
  {
    id: "note-search", group: "學習日常", name: "直接打你要找的", hint: "打「地震」或「石英」試試",
    css: `
.r{min-height:100cqh;padding:13cqh 7cqw 80px;background:#fff;color:#1d2a30}
input{width:100%;border:0;border-bottom:2px solid #1d2a30;background:none;font:400 clamp(34px,6.4cqw,88px)/1.4 var(--t);color:inherit;outline:0;padding:0 0 10px;border-radius:0}input::placeholder{color:#b9c4c8}
.s{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 34px}.s button{padding:8px 18px;border-radius:99px;background:#eaf1f3;font-size:16px}.s button:hover{background:#d5e5ea}
a{display:flex;justify-content:space-between;gap:20px;padding:15px 0;border-bottom:1px solid #e3e9eb;font-size:19px}a small{font-size:14px;color:#6b7b82;flex:none}mark{background:#ffd98a;color:inherit}`,
    html: () => `<div class="r"><input placeholder="你想找什麼？" aria-label="搜尋筆記"><div class="s">${["地震", "期末", "石英", "同位素", "斷層", "公式"].map((x) => `<button>${x}</button>`).join("")}</div><div class="o"></div></div>`,
    run(R, D) {
      const i = R.querySelector("input"), o = R.querySelector(".o"), all = D.courses.flatMap((c) => c.ch.map((t) => [t, c.name]));
      const f = () => {
        const q = i.value.trim();
        const hit = q ? all.filter(([t, c]) => t.includes(q) || c.includes(q)) : all.filter(([t]) => t.includes("期末")).slice(0, 8);
        const m = (t) => (q ? esc(t).split(esc(q)).join(`<mark>${esc(q)}</mark>`) : esc(t));
        o.innerHTML = hit.slice(0, 30).map(([t, c]) => `<a><span>${m(t)}</span><small>${c}</small></a>`).join("") || "<a><span>沒有這個，換個字試試</span></a>";
      };
      on(i, "input", f); f();
      R.querySelectorAll(".s button").forEach((b) => on(b, "click", () => { i.value = b.textContent; f(); }));
    },
  },
  {
    id: "note-one", group: "學習日常", name: "先考你一題", hint: "點卡片看答案，左右甩",
    css: `
.r{min-height:100cqh;background:#e8efe6;color:#24332a;padding:5cqh 6cqw 60px;display:grid;grid-template-columns:1.1fr 1fr;gap:6cqw;align-items:center}
.w{position:relative;height:62cqh;touch-action:pan-y}
.k{position:absolute;inset:0;background:#fff;border-radius:26px;padding:9%;display:flex;flex-direction:column;justify-content:center;box-shadow:0 18px 40px #24332a1f;cursor:grab;user-select:none}
.k b{font:400 clamp(30px,4.4cqw,60px)/1.25 var(--h);overflow-wrap:anywhere}.k p{font-size:19px;line-height:1.85;margin:18px 0 0;opacity:0;transition:opacity .3s}.k.o p{opacity:1}
.n{position:absolute;inset:14px -8px -14px 10px;background:#cbd9c8;border-radius:26px;transform:rotate(2deg)}
h2{font:400 clamp(26px,3cqw,42px)/1.4 var(--h);margin:0 0 18px}.c{display:flex;flex-wrap:wrap;gap:10px}.c a{background:#fff;border-radius:99px;padding:9px 18px;font:400 17px var(--h)}
@container (max-width:700px){.r{grid-template-columns:1fr}.w{height:46cqh}}`,
    html: (D) => `<div class="r"><div class="w"><div class="n"></div><div class="k"><b></b><p></p></div></div><div><h2>會了往右甩<br>不會往左甩</h2><div class="c">${D.courses.map((c) => `<a>${c.name}</a>`).join("")}</div></div></div>`,
    run(R, D) {
      const k = R.querySelector(".k"), T = shuffle(D.terms); let i = 0, s = null, dx = 0;
      const show = () => { const t = T[i++ % T.length]; k.classList.remove("o"); k.querySelector("b").textContent = t.en; k.querySelector("p").textContent = `${t.zh}：${t.def}`; };
      show();
      on(k, "pointerdown", (e) => { k.setPointerCapture(e.pointerId); s = e.clientX; dx = 0; k.style.transition = "none"; });
      on(k, "pointermove", (e) => { if (s === null) return; dx = e.clientX - s; k.style.transform = `translateX(${dx}px) rotate(${dx * 0.05}deg)`; });
      const up = () => {
        if (s === null) return; s = null; k.style.transition = "transform .35s cubic-bezier(.3,1.4,.5,1)";
        if (Math.abs(dx) < 8) k.classList.toggle("o");
        if (Math.abs(dx) > 110) { k.style.transform = `translateX(${Math.sign(dx) * 130}%) rotate(${Math.sign(dx) * 20}deg)`; setTimeout(() => { k.style.transition = "none"; k.style.transform = "scale(.9)"; show(); requestAnimationFrame(() => requestAnimationFrame(() => { k.style.transition = "transform .3s"; k.style.transform = "none"; })); }, 300); }
        else k.style.transform = "none";
      };
      on(k, "pointerup", up); on(k, "pointercancel", up);
    },
  },
  {
    id: "note-photo", group: "學習日常", name: "每一科配一張野外照", hint: "滑過或點一條",
    css: `
.r{height:100cqh;display:flex;background:#1b2426;color:#fff}
a{flex:1;position:relative;overflow:hidden;transition:flex .7s cubic-bezier(.2,.8,.2,1);cursor:pointer;min-width:0;min-height:0}
a img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.62) saturate(.8);transition:filter .5s}
a.o{flex:4.5}a.o img{filter:brightness(.5)}
a b{position:absolute;left:18px;bottom:22px;font:400 23px/1.2 var(--t);writing-mode:vertical-rl;transition:font-size .4s}a.o b{writing-mode:horizontal-tb;font-size:clamp(32px,4.4cqw,60px)}
a ul{position:absolute;left:18px;right:18px;top:26px;margin:0;padding:0;list-style:none;font-size:17px;line-height:2;opacity:0;transition:opacity .3s;white-space:nowrap}a.o ul{opacity:1;transition-delay:.35s}
@container (max-width:700px){.r{flex-direction:column}a b{writing-mode:horizontal-tb;bottom:14px}a ul{font-size:15px;line-height:1.75;top:14px}}`,
    html: (D) => `<div class="r">${D.courses.slice(0, 6).map((c, i) => `<a class="${i ? "" : "o"}"><img src="${[pick(D, "萊萊", 2), pick(D, "北關"), pick(D, "龍洞", 5), pick(D, "海岸公路"), pick(D, "龍洞", 4), pick(D, "豆腐岬")][i].src}" alt=""><ul>${c.ch.slice(0, 7).map((x) => `<li>${esc(x)}</li>`).join("")}</ul><b>${c.name}</b></a>`).join("")}</div>`,
    run(R) { const A = R.querySelectorAll("a"); A.forEach((a) => ["pointerenter", "click"].forEach((e) => on(a, e, () => A.forEach((x) => x.classList.toggle("o", x === a))))); },
  },
  {
    id: "note-term", group: "學習日常", name: "照學期排的課表", hint: "字越大，筆記越多",
    css: `
.r{min-height:100cqh;background:#fbf7f0;color:#33302a;padding:8cqh 6cqw 80px}
section{display:grid;grid-template-columns:9em 1fr;gap:20px;padding:34px 0;border-top:1px solid #33302a2e}section>p{margin:0;font:400 19px var(--s)}
div.c{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 34px}
.c a{font:400 calc(18px + var(--n)*1.75px)/1.3 var(--s);background:linear-gradient(#e8b04a,#e8b04a) 0 92%/0 3px no-repeat;transition:background-size .35s}.c a:hover{background-size:100% 3px}.c small{font:400 14px var(--n0,sans-serif);opacity:.6;margin-left:6px}
@container (max-width:700px){section{grid-template-columns:1fr}}`,
    html: (D) => { const T = [...new Set(D.courses.map((c) => c.term))]; return `<div class="r">${T.map((t) => `<section><p>${t}</p><div class="c">${D.courses.filter((c) => c.term === t).map((c) => `<a style="--n:${c.ch.length}">${c.name}<small>${c.ch.length}</small></a>`).join("")}</div></section>`).join("")}</div>`; },
  },
  // ---------- 抽牌 ----------
  {
    id: "tarot-fan", group: "抽牌", name: "整副牌攤在桌上", hint: "在牌上滑，點一張",
    css: `${FLIP}
.r{height:100cqh;background:#4c6a72;color:#fbf4e4;overflow:hidden;position:relative}
h1{margin:0;position:absolute;left:0;right:0;top:9cqh;text-align:center;font:400 clamp(30px,4.6cqw,60px) var(--s)}
.f{position:absolute;left:50%;bottom:8cqh;width:0;height:0}
.f button{position:absolute;width:min(42cqh,240px,44cqw);left:calc(min(42cqh,240px,44cqw)/-2);bottom:0;transform-origin:50% 210%;transform:rotate(var(--a)) translateY(var(--y,0));transition:transform .28s cubic-bezier(.2,.8,.2,1)}
.f button:hover,.f button.h{--y:-9%}.f img{display:block;width:100%;border-radius:4.5%/2.7%;box-shadow:-3px 0 10px #0005}
.x{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;gap:5cqw;padding:0 6cqw;background:#4c6a72f7;opacity:0;pointer-events:none;transition:opacity .4s}.x.o{opacity:1;pointer-events:auto}
.x .fc{width:min(38cqh,42cqw);flex:none}.x h2{font:400 clamp(26px,3.8cqw,50px) var(--s);margin:0}.x p{max-width:20em;font:400 19px/2 var(--s)}
@container (max-width:700px){.x{flex-direction:column}.x p{font-size:16px;line-height:1.8}}`,
    html: () => `<div class="r"><h1>想一個問題，抽一張</h1><div class="f">${Array.from({ length: 22 }, (_, i) => `<button aria-label="第 ${i + 1} 張" style="--a:${(i - 10.5) * 3.7}deg"><img src="${card("back")}" alt=""></button>`).join("")}</div><div class="x"></div></div>`,
    run(R, D) {
      const x = R.querySelector(".x"), T = shuffle(D.tarot);
      R.querySelectorAll(".f button").forEach((b, i) => on(b, "click", () => { const c = T[i % T.length]; x.innerHTML = `<div class="fc">${flip(c.key)}</div><div><h2>${c.name}・${c.animal}</h2><p>${c.text}</p><p>點一下，放回去</p></div>`; x.classList.add("o"); setTimeout(() => x.querySelector(".fc").classList.add("o"), 450); }));
      on(x, "click", () => x.classList.remove("o"));
    },
  },
  {
    id: "tarot-hold", group: "抽牌", name: "按住，才會翻開", hint: "手指按住牌不放",
    css: `${FLIP}
.r{height:100cqh;background:#f3e4dc;color:#3b2630;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;text-align:center;transition:background 1s;touch-action:none;user-select:none}
.fc{width:min(38cqh,56cqw);cursor:pointer;-webkit-touch-callout:none}.fc img{pointer-events:none}
.fc.p{animation:sh .12s infinite;animation-timing-function:linear}@keyframes sh{0%,100%{translate:-1.5px 0}50%{translate:1.5px 1px}}
.t{min-height:6.5em;max-width:24em;padding:0 20px;font:400 19px/1.85 var(--w)}.t b{display:block;font:400 34px var(--w)}`,
    html: () => `<div class="r"><button class="fc" aria-label="按住翻牌">${flip("fool")}</button><div class="t">心裡想著問題，按住牌</div></div>`,
    run(R, D) {
      const f = R.querySelector(".fc"), t = R.querySelector(".t"), r = R.querySelector(".r"), C = ["#dfe9ee", "#f2d9c8", "#dfe6d3", "#e9dcec", "#f5e6bf"]; let k;
      const down = (e) => { e.preventDefault(); if (f.classList.contains("o")) { f.classList.remove("o"); t.textContent = "再想一個，按住牌"; return; } const c = D.tarot[Math.floor(Math.random() * D.tarot.length)]; f.querySelectorAll("img")[1].src = card(c.key); f.classList.add("p"); navigator.vibrate?.(20); k = setTimeout(() => { f.classList.remove("p"); f.classList.add("o"); navigator.vibrate?.(60); r.style.background = C[Math.floor(Math.random() * 5)]; t.innerHTML = `<b>${c.name}・${c.animal}</b>${c.text}`; }, 1100); };
      const up = () => { clearTimeout(k); f.classList.remove("p"); };
      on(f, "pointerdown", down); ["pointerup", "pointerleave", "pointercancel"].forEach((e) => on(f, e, up)); on(f, "contextmenu", (e) => e.preventDefault());
      return () => clearTimeout(k);
    },
  },
  {
    id: "tarot-ring", group: "抽牌", name: "轉一圈的牌", hint: "左右拖著轉",
    css: `
.r{height:100cqh;background:radial-gradient(circle at 50% 40%,#3a3560,#17152b 75%);color:#f0e3c0;overflow:hidden;position:relative;perspective:1300px;touch-action:none;cursor:grab;user-select:none}
.g{position:absolute;left:50%;top:44%;transform-style:preserve-3d}
.g img{position:absolute;width:var(--cw);left:calc(var(--cw)/-2);top:calc(var(--cw)/-1.2);border-radius:4.5%/2.7%;pointer-events:none}
.t{position:absolute;left:0;right:0;bottom:5cqh;text-align:center;padding:0 24px;font:400 18px/1.8 var(--s)}.t b{display:block;font:400 clamp(30px,4cqw,52px) var(--s)}`,
    html: (D) => `<div class="r"><div class="g">${D.tarot.map((c) => `<img src="${card(c.key)}" alt="${c.name}">`).join("")}</div><div class="t"><b></b><span></span></div></div>`,
    run(R, D) {
      const r = R.querySelector(".r"), g = R.querySelector(".g"), I = [...g.children], n = I.length, cw = Math.min(r.clientWidth * 0.36, r.clientHeight * 0.3), rad = (cw * n) / 6.283 * 1.12;
      g.style.setProperty("--cw", cw + "px"); I.forEach((e, i) => (e.style.transform = `rotateY(${(i * 360) / n}deg) translateZ(${rad}px)`));
      let a = 0, v = still() ? 0 : 0.12, p = null, id, last = -1;
      on(r, "pointerdown", (e) => { r.setPointerCapture(e.pointerId); p = e.clientX; v = 0; }); on(r, "pointermove", (e) => { if (p === null) return; v = (e.clientX - p) * 0.09; a += v; p = e.clientX; });
      ["pointerup", "pointercancel"].forEach((e) => on(r, e, () => (p = null)));
      const f = () => { if (p === null) { a += v; v *= 0.97; if (Math.abs(v) < 0.06) { const s = 360 / n; a += (Math.round(a / s) * s - a) * 0.08; } }
        g.style.transform = `translateZ(${-rad - 60}px) rotateY(${a}deg)`;
        const i = ((Math.round((-a / 360) * n) % n) + n) % n; if (i !== last) { last = i; const c = D.tarot[i]; R.querySelector("b").textContent = `${c.name}・${c.animal}`; R.querySelector(".t span").textContent = c.kw; }
        id = requestAnimationFrame(f); };
      f(); return () => cancelAnimationFrame(id);
    },
  },
  {
    id: "tarot-wall", group: "抽牌", name: "一整面牆", hint: "點牌翻面",
    css: `${FLIP}
.r{min-height:100cqh;background:#f7f4ec;color:#2b2a35;padding:7cqh 5cqw 80px}h1{margin:0 0 30px;font:400 clamp(34px,5.4cqw,76px)/1.3 var(--t)}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,27cqw),1fr));gap:14px}.g .fc{width:100%;transition:translate .3s}.g .fc:hover{translate:0 -8px}
.g p{margin:8px 0 0;text-align:center;font-size:15px;opacity:0;transition:opacity .4s .4s}.o+p{opacity:1}`,
    html: (D) => `<div class="r"><h1>隨便翻一張</h1><div class="g">${shuffle(D.tarot).map((c) => `<div><button class="fc" aria-label="翻牌">${flip(c.key).replaceAll("<img", '<img loading="lazy"')}</button><p>${c.name}・${c.animal}</p></div>`).join("")}</div></div>`,
    run(R) { R.querySelectorAll(".fc").forEach((f) => on(f, "click", () => f.classList.toggle("o"))); },
  },
  {
    id: "tarot-animal", group: "抽牌", name: "今天陪你的動物", hint: "每天一隻，點畫面先偷看別隻",
    css: `
.r{height:100cqh;position:relative;overflow:hidden;background:#222;color:#fff;cursor:pointer}
.a{position:absolute;inset:0;overflow:hidden}.a img{position:absolute;left:50%;top:50%;width:max(118cqw,74cqh);transform:translate(-50%,-47%);max-width:none}
.r:after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 45%,#000b)}
.t{position:absolute;z-index:2;left:6cqw;right:6cqw;bottom:6cqh}.t b{display:block;font:400 clamp(46px,8cqw,110px)/1.1 var(--h)}.t p{font:400 clamp(17px,1.6cqw,22px)/1.8 var(--h);max-width:28em;margin:14px 0 0}`,
    html: () => `<div class="r"><div class="a"><img alt=""></div><div class="t"><b></b><p></p></div></div>`,
    run(R, D) {
      let i = Math.floor((Date.now() + 288e5) / 864e5) % D.tarot.length, first = true;
      const f = () => { const c = D.tarot[i % D.tarot.length], m = R.querySelector("img"); m.src = card(c.key); R.querySelector("b").textContent = first ? `今天是${c.animal}` : c.animal; R.querySelector("p").textContent = c.text; if (!still()) m.animate([{ scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" }); };
      f(); on(R.querySelector(".r"), "click", () => { first = false; i++; f(); });
    },
  },
  // ---------- 碎念 ----------
  {
    id: "blog-quote", group: "日常碎念", name: "先看到你說的話", hint: "都是你文章裡的句子",
    css: `
.r{background:#fdfcf8;color:#2c2a28}
section{min-height:78cqh;padding:9cqh 7cqw;display:flex;flex-direction:column;justify-content:center;background:var(--b)}
q{quotes:none;font:400 clamp(28px,4.9cqw,70px)/1.55 var(--s);max-width:17em}section p{margin:28px 0 0;font-size:16px}section p a{border-bottom:1px solid}`,
    html: () => `<div class="r">${[["那時人類還存在嗎？", "三體 I 讀書心得", "2023.10.27", "#e4ebe8"], ["腦袋裡同時開著很多分頁，常常一個問題還沒想完，就會因為其他問題而去想下一個。", "Hello World!", "2026.10.22", "#fdfcf8"], ["我好像有點難懂，也有點難聊，但至少做出了一些東西。", "Hello World!", "2026.10.22", "#f6e3d6"], ["科學是人類好奇心的展現", "三體 I 讀書心得", "2023.10.27", "#fdfcf8"]].map(([q, t, d, b]) => `<section style="--b:${b}"><q>${q}</q><p><a>${t}</a>　${d}</p></section>`).join("")}</div>`,
    run(R) { if (still()) return; const io = new IntersectionObserver((E) => E.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target.animate([{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }], { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" }); } }), { threshold: 0.3 }); R.querySelectorAll("q").forEach((q) => io.observe(q)); return () => io.disconnect(); },
  },
  {
    id: "blog-chat", group: "日常碎念", name: "像在跟你聊天", hint: "點下面的問題",
    css: `
.r{min-height:100cqh;background:#e6eef2;color:#1f2d33;padding:5cqh max(5cqw,calc(50cqw - 340px)) 40px;display:flex;flex-direction:column;justify-content:flex-end;gap:12px}
.b{max-width:82%;align-self:flex-start;background:#fff;border-radius:22px 22px 22px 6px;padding:13px 19px;font:400 18px/1.7 var(--h);animation:p .4s cubic-bezier(.3,1.5,.5,1) both;transform-origin:0 100%}
.b.me{align-self:flex-end;background:#2f7391;color:#fff;border-radius:22px 22px 6px 22px;transform-origin:100% 100%}.b img{display:block;max-width:100%;border-radius:12px}
@keyframes p{from{transform:scale(.6);opacity:0}}.q{display:flex;flex-wrap:wrap;gap:9px;justify-content:flex-end;margin-top:16px}.q button{border:1.5px solid #2f7391;color:#2f7391;border-radius:99px;padding:9px 17px;font:400 17px var(--h)}.q button:hover{background:#fff}`,
    html: () => `<div class="r"><div class="b">哈囉！我是威爾森，也可以叫我小森。</div><div class="b">我好像有點難懂，也有點難聊～</div><div class="q"></div></div>`,
    run(R, D) {
      const q = R.querySelector(".q"), h = R.host || R, T = [];
      const Q = [["你在念什麼？", ["師範大學地科系。最初喜歡上科學的是天文，但念著念著，發現自己喜歡地球物理和地震。"]], ["你會畫畫喔？", ['<img src="/img/three-body-1/redraw.jpg" alt="威爾森重繪的三體">', "三體電視劇宣傳劇照，小森親手重繪。"]], ["最近去了哪？", [`<img src="${pick(D, "石門").src}" alt="石門">`, "2026 地球構造野外。"]], ["在練什麼運動？", ["最近在練習游泳，開始喜歡上那種自由在水裡的感覺，雖然還是不會滑手跟換氣。"]], ["要不要出門？", ["快約我出門！"]]];
      const add = (t, me) => { const b = document.createElement("div"); b.className = "b" + (me ? " me" : ""); b.innerHTML = t; q.before(b); setTimeout(() => q.scrollIntoView({ block: "end", behavior: "smooth" }), 60); };
      Q.forEach(([a, l]) => { const b = document.createElement("button"); b.textContent = a; q.append(b); on(b, "click", () => { b.remove(); add(a, 1); l.forEach((x, i) => T.push(setTimeout(() => add(x), 650 + i * 800))); }); });
      return () => T.forEach(clearTimeout);
    },
  },
  {
    id: "blog-draw", group: "日常碎念", name: "用你畫的圖當封面", hint: "往下捲",
    css: `
.r{background:#fdfdf9;color:#3d6b68}
.c{min-height:100cqh;display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:4cqw;padding:4cqh 6cqw}.c img{width:100%;mix-blend-mode:multiply}
h1{margin:0;font:400 clamp(34px,5cqw,72px)/1.35 var(--t)}.c p{font-size:19px;line-height:1.9;margin:20px 0 0}
.l a{display:flex;justify-content:space-between;gap:20px;padding:26px 6cqw;font:400 clamp(22px,3cqw,40px) var(--t);border-top:1px solid #3d6b6840;transition:background .3s,color .3s}.l a:hover{background:#3d6b68;color:#fdfdf9}.l small{font-size:15px;align-self:center;flex:none}
@container (max-width:700px){.c{grid-template-columns:1fr;align-content:center}}`,
    html: (D) => `<div class="r"><div class="c"><img src="/img/three-body-1/redraw.jpg" alt="威爾森重繪的三體"><div><h1>科學有邊界嗎？</h1><p>只要人們一直抱持著好奇心去探索未知的世界，科學就沒有終止的一天。</p></div></div><div class="l">${D.posts.map((p) => `<a>${p.title}<small>${p.date}</small></a>`).join("")}</div></div>`,
  },
  {
    id: "blog-letter", group: "日常碎念", name: "一封一封信", hint: "點信打開",
    css: `
.r{min-height:100cqh;background:#d9c7ae;color:#3a2f26;padding:8cqh 5cqw 90px;display:grid;gap:30px;justify-items:center;align-content:start}
article{width:min(680px,100%);background:#fffdf7;padding:34px clamp(24px,6cqw,60px);cursor:pointer;box-shadow:0 10px 24px #3a2f2622;transition:transform .4s cubic-bezier(.3,1.4,.5,1)}article:nth-child(odd){transform:rotate(-.8deg)}article:nth-child(even){transform:rotate(.9deg)}article:hover,article.o{transform:none}
h2{margin:0;font:400 27px/1.5 var(--w)}article>small{font:400 16px var(--w)}.d{display:grid;grid-template-rows:0fr;transition:grid-template-rows .6s cubic-bezier(.2,.8,.2,1)}.o .d{grid-template-rows:1fr}.d>p{overflow:hidden;margin:0;font:400 19px/2.1 var(--w)}`,
    html: () => `<div class="r">${[["Hello World!", "2026.10.22", "哈囉！我是威爾森，也可以叫我小森。現在是師範大學地科系的學生。最初讓我喜歡上科學的是天文，但念著念著，發現自己喜歡地球物理和地震：地底下看不到的東西，只能靠波形、數據和推理去拼湊，這件事對我來說超有吸引力。"], ["三體 I 讀書心得：科學有邊界嗎？", "2023.10.27", "當我們談到科學時，時常會有很多思考與想法，而科學到底是有限的還是無限的呢？對我而言，科學是人類好奇心的展現，從原本的觀察到提出疑問，並以不同的方式去解決。"]].map(([t, d, b], i) => `<article class="${i ? "" : "o"}"><small>${d}</small><h2>${t}</h2><div class="d"><p>${b}</p></div></article>`).join("")}</div>`,
    run(R) { R.querySelectorAll("article").forEach((a) => on(a, "click", () => a.classList.toggle("o"))); },
  },
  // ---------- 關於我 ----------
  {
    id: "about-things", group: "關於我", name: "用喜歡的東西認識你", hint: "點每一樣",
    css: `
.r{min-height:100cqh;background:#f2efe9;color:#2a2f33;padding:7cqh 6cqw 80px}h1{margin:0 0 34px;font:400 clamp(32px,5cqw,68px)/1.35 var(--h)}
.g{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:25cqh;gap:14px}
.g button{position:relative;overflow:hidden;border-radius:18px;background:var(--b);text-align:left}.g button:nth-child(1),.g button:nth-child(6){grid-column:span 2}
.g img{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--f,cover);transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.g span{position:absolute;inset:0;display:flex;align-items:center;padding:20px;font:400 clamp(16px,1.6cqw,21px)/1.7 var(--h);background:var(--b);color:#fff;transform:translateY(101%);transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.g .o span{transform:none}@media(hover:hover){.g button:hover span{transform:none}}
@container (max-width:700px){.g{grid-template-columns:1fr 1fr;grid-auto-rows:22cqh}}`,
    html: (D) => `<div class="r"><h1>喜歡的東西</h1><div class="g">${[[pick(D, "宜蘭日出", 1).src, "出去走走：喜歡出門探險！快約我出門", "#d9793f"], ["/img/three-body-1/redraw.jpg", "畫畫：把心中的想法用筆觸跟色彩重新描繪出來", "#3d6b68"], ["/img/shelf/three-body.webp", "三體 I", "#7a2436", "contain"], ["/img/tarot/chariot.webp", "地科動物塔羅", "#23233a", "contain"], ["/img/shelf/alchemist.webp", "牧羊少年奇幻之旅", "#9b7a3a", "contain"], [pick(D, "露境", 3).src, "育樂營：高中班導希望班上同學能夠返校服務，連續辦了三屆", "#3d73a0"], ["/img/shelf/courage.webp", "被討厭的勇氣", "#1d6aa5", "contain"]].map(([s, t, b, f]) => `<button style="--b:${b};--f:${f || "cover"}"><img src="${s}" alt="" loading="lazy"><span>${t}</span></button>`).join("")}</div></div>`,
    run(R) { R.querySelectorAll("button").forEach((b) => on(b, "click", () => b.classList.toggle("o"))); },
  },
  {
    id: "about-face", group: "關於我", name: "一張側臉加三個詞", hint: "點「愛、勇氣、希望」",
    css: `
.r{height:100cqh;position:relative;overflow:hidden;background:#e89a4c;color:#fff}
.r>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 50%}
.r:after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 35%,#000b)}
.t{position:absolute;z-index:2;left:6cqw;bottom:8cqh;right:6cqw}.w{display:flex;gap:3cqw;flex-wrap:wrap}.w button{font:400 clamp(50px,10cqw,140px)/1.1 var(--s);opacity:.55;transition:opacity .3s}.w button.o{opacity:1}
p{font:400 clamp(18px,1.9cqw,26px)/1.8 var(--s);margin:20px 0 0;max-width:24em;min-height:3.6em}`,
    html: (D) => `<div class="r"><img src="${pick(D, "宜蘭日出", 1).src}" alt="日出前的側臉"><div class="t"><div class="w"><button class="o">愛</button><button>勇氣</button><button>希望</button></div><p></p></div></div>`,
    run(R) { const T = ["喜歡接近大自然，喜歡把自己心中的想法畫出來。", "我想用不同的角度，好好看看這個我生活的世界。", "出生自台中豐原的平凡小孩，內心永遠住著一個 15 歲的小屁孩。"], B = R.querySelectorAll("button"), p = R.querySelector("p"); p.textContent = T[0]; B.forEach((b, i) => on(b, "click", () => { B.forEach((x) => x.classList.toggle("o", x === b)); p.textContent = T[i]; })); },
  },
  // ---------- 字體與顏色 ----------
  {
    id: "taste", group: "字體和顏色", name: "自己配", hint: "點字體、點顏色，配到喜歡再按「喜歡」",
    css: `
.r{min-height:100cqh;background:var(--b);color:var(--k);padding:6cqh 6cqw 60px;transition:background .4s,color .4s;font-family:var(--f)}
h1{margin:0;font:400 clamp(44px,8cqw,112px)/1.2 var(--f)}.r>p{font:400 19px/2 var(--f);max-width:30em;margin:18px 0 0}
.a{display:inline-block;margin-top:22px;padding:12px 26px;border-radius:99px;background:var(--a);color:var(--b);font:400 18px var(--f)}
.o{display:flex;flex-wrap:wrap;gap:10px;margin-top:34px}.o button{padding:10px 18px;border-radius:12px;font-size:19px;background:color-mix(in srgb,var(--k) 9%,transparent)}
.o button.on{outline:2.5px solid var(--a)}.o .c{width:92px;height:56px;padding:0;overflow:hidden;display:flex}.c i{flex:1;height:100%}`,
    html: () => `<div class="r"><h1>威爾森的<br>生活札記</h1><p>出生自台中豐原的平凡小孩，內心永遠住著一個 15 歲的小屁孩。喜歡接近大自然，快約我出門！</p><span class="a">去看照片</span><div class="o fs"></div><div class="o cs"></div></div>`,
    run(R, D, api) {
      const F = [["朱古力黑體", "--t"], ["粉圓體", "--h"], ["仙人掌明體", "--s"], ["霞鶩文楷", "--w"], ["思源黑體", "--n"]];
      const C = [["陰天海邊", "#f6f9fa", "#22323a", "#ef5f3c"], ["日出", "#fff1df", "#4a2a24", "#e0702e"], ["夜市", "#1c1a24", "#fbeedd", "#ff6b4a"], ["岩壁", "#eceae4", "#33352f", "#6b7f45"], ["深海", "#103443", "#eaf3f2", "#ffc85c"], ["抹茶牛奶", "#edf2e4", "#2f3d2c", "#4f8158"], ["莓果", "#fbeef0", "#43222f", "#b83a5c"], ["牛皮紙", "#ecdcc2", "#41301f", "#a5482a"]];
      const r = R.querySelector(".r"); let f = 0, c = 0;
      const go = () => { r.style.setProperty("--f", `var(${F[f][1]})`); ["--b", "--k", "--a"].forEach((k, i) => r.style.setProperty(k, C[c][i + 1])); R.querySelectorAll(".fs button").forEach((b, i) => b.classList.toggle("on", i === f)); R.querySelectorAll(".cs button").forEach((b, i) => b.classList.toggle("on", i === c)); api.detail(`${F[f][0]}＋${C[c][0]}`); };
      R.querySelector(".fs").innerHTML = F.map(([n, v]) => `<button style="font-family:var(${v})">${n}</button>`).join("");
      R.querySelector(".cs").innerHTML = C.map(([n, a, b, d]) => `<button class="c" aria-label="${n}"><i style="background:${a}"></i><i style="background:${b}"></i><i style="background:${d}"></i></button>`).join("");
      R.querySelectorAll(".fs button").forEach((b, i) => on(b, "click", () => { f = i; go(); })); R.querySelectorAll(".cs button").forEach((b, i) => on(b, "click", () => { c = i; go(); })); go();
    },
  },
];
