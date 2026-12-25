// 首頁的各種版本（只給挑選頁用）
const on = (el, ev, f, o) => el.addEventListener(ev, f, o);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pick = (D, place, n = 0) => D.photos.filter((p) => p.place.includes(place))[n] || D.photos[n];

export default [
  {
    id: "home-photo", group: "首頁", name: "整面照片", hint: "左右滑照片",
    css: `
.r{height:100cqh;position:relative;background:#111;color:#fff;overflow:hidden}
.s{position:absolute;inset:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.s figure{flex:0 0 100%;margin:0;scroll-snap-align:center;overflow:hidden}
.s img{width:100%;height:100%;object-fit:cover}
.r:after{content:"";position:absolute;inset:0;background:linear-gradient(#0006,#0000 28%,#0000 55%,#000a);pointer-events:none}
.t{position:absolute;z-index:2;left:6cqw;top:28px;font:400 20px var(--t)}
.p{position:absolute;z-index:2;left:6cqw;bottom:96px;pointer-events:none}
.p b{display:block;font:400 clamp(44px,9cqw,120px)/1.05 var(--t)}
.p span{display:block;margin-top:12px;font-size:16px}
.m{position:absolute;z-index:3;left:6cqw;right:6cqw;bottom:36px;display:flex;gap:26px;font-size:16px;white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.m a{border-bottom:1px solid #fff0;padding-bottom:4px}.m a:hover{border-color:#fff}`,
    html: (D) => `<div class="r"><div class="s">${D.photos.slice(0, 14).map((p) => `<figure><img src="${p.src}" alt="${p.place}" loading="lazy"></figure>`).join("")}</div>
<div class="t">威爾森的生活札記</div><div class="p"><b></b><span></span></div>
<nav class="m">${D.menu.map((m) => `<a>${m.t}</a>`).join("")}</nav></div>`,
    run(R, D) {
      const s = R.querySelector(".s"), b = R.querySelector("b"), t = R.querySelector(".p span");
      let last = -1;
      const f = () => {
        const i = Math.round(s.scrollLeft / s.clientWidth);
        if (i === last || !D.photos[i]) return;
        last = i; b.textContent = D.photos[i].place; t.textContent = D.photos[i].text;
        if (!still()) b.animate([{ transform: "translateY(24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" });
      };
      on(s, "scroll", f); f();
      const k = setInterval(() => { if (!still()) s.scrollTo({ left: ((last + 1) % 14) * s.clientWidth, behavior: "smooth" }); }, 6000);
      on(s, "pointerdown", () => clearInterval(k)); on(s, "touchstart", () => clearInterval(k), { passive: true });
      return () => clearInterval(k);
    },
  },
  {
    id: "home-sentence", group: "首頁", name: "用一段話介紹自己", hint: "點句子裡的小照片",
    css: `
.r{min-height:100cqh;background:#fbfaf6;color:#26302f;padding:9cqh 7cqw 80px;display:flex;flex-direction:column;justify-content:center}
p{margin:0;max-width:22em;font:400 clamp(27px,4.3cqw,60px)/1.75 var(--s)}
button{display:inline-block;vertical-align:-.12em;width:2em;height:1.12em;margin:0 .14em;border-radius:.5em;overflow:hidden;transition:width .5s cubic-bezier(.2,.8,.2,1)}
button:hover,button.o{width:3.4em}button img{width:100%;height:100%;object-fit:cover}
a{border-bottom:2px solid #ef5f3c}
.big{position:fixed;inset:0;z-index:5;background:#fbfaf6ee;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .3s}
.big.o{opacity:1;pointer-events:auto}.big img{max-width:88cqw;max-height:80cqh;transform:scale(.94);transition:transform .5s cubic-bezier(.2,.8,.2,1)}.big.o img{transform:none}`,
    html: (D) => {
      const b = (src, a) => `<button aria-label="看照片：${a}"><img src="${src}" alt=""></button>`;
      return `<div class="r"><p>我是威爾森，也可以叫我小森。${b("/img/three-body-1/redraw.jpg", "我畫的三體")}現在念地科系，喜歡地底下看不到的東西。${b(pick(D, "龍洞", 4).src, "龍洞")}腦袋裡同時開著很多分頁，想到什麼就寫進<a>碎念</a>，上課的寫進<a>筆記</a>。${b(pick(D, "宜蘭日出", 1).src, "宜蘭日出")}喜歡出門探險，去過的地方都在<a>地圖</a>上，${b(pick(D, "石門").src, "石門")}所以快約我出門！</p><div class="big"><img alt=""></div></div>`;
    },
    run(R) {
      const big = R.querySelector(".big");
      R.querySelectorAll("button").forEach((b) => on(b, "click", () => { big.firstChild.src = b.firstChild.src; big.classList.add("o"); }));
      on(big, "click", () => big.classList.remove("o"));
    },
  },
  {
    id: "home-tabs", group: "首頁", name: "同時開著很多分頁", hint: "往下捲，分頁會一張張疊起來",
    css: `
.r{background:#eef1ef;color:#1f2b2c;padding-bottom:30cqh}
.h{height:62cqh;display:flex;flex-direction:column;justify-content:flex-end;padding:0 6cqw 48px}
h1{margin:0;font:400 clamp(44px,8cqw,112px)/1.15 var(--t)}.h p{font-size:18px;margin:14px 0 0}
section{position:sticky;top:calc(var(--i)*54px);height:calc(100cqh - 120px);background:var(--c);color:var(--k);border-radius:22px 22px 0 0;padding:0 6cqw;overflow:hidden;box-shadow:0 -8px 30px #0002}
h2{margin:0;height:54px;display:flex;align-items:center;justify-content:space-between;font:400 21px var(--t)}h2 small{font:400 14px var(--n)}
.b{display:grid;grid-template-columns:1fr 1fr;gap:5cqw;padding-top:4cqh;align-items:start}
.b img{width:100%;height:56cqh;object-fit:cover;border-radius:8px}
.b li{list-style:none;font:400 clamp(20px,2.6cqw,34px)/1.4 var(--t);padding:12px 0;border-bottom:1px solid #0002}ul{margin:0;padding:0}
@container (max-width:700px){.b{grid-template-columns:1fr}.b img{height:26cqh}}`,
    html: (D) => {
      const S = [
        ["日常碎念", "3 篇", "#f6c65b", "#2b2410", D.posts.map((p) => p.title), "/img/three-body-1/redraw.jpg"],
        ["學習日常", `${D.noteCount} 篇`, "#2f6f68", "#fff", D.courses.slice(0, 5).map((c) => c.name), pick(D, "萊萊", 1).src],
        ["生活影像", `${D.trips.length} 趟`, "#ef6a48", "#fff", D.trips.slice(0, 5).map((t) => t.title), pick(D, "宜蘭日出", 1).src],
        ["足跡地圖", "8 個縣市", "#a9cfe3", "#14303c", D.photos.map((p) => p.place).filter((x, i, a) => a.indexOf(x) === i).slice(0, 5), pick(D, "龍洞").src],
      ];
      return `<div class="r"><div class="h"><h1>腦袋裡<br>同時開著很多分頁</h1><p>威爾森的生活札記</p></div>${S.map(([t, n, c, k, l, img], i) => `<section style="--i:${i};--c:${c};--k:${k}"><h2>${t}<small>${n}</small></h2><div class="b"><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul><img src="${img}" alt="" loading="lazy"></div></section>`).join("")}</div>`;
    },
  },
  {
    id: "home-desk", group: "首頁", name: "丟在桌上的照片", hint: "抓著照片拖、甩出去",
    css: `
.r{height:100cqh;position:relative;overflow:hidden;background:#dfe5e1;color:#223;touch-action:none}
.c{position:absolute;inset:0;display:grid;place-content:center;text-align:center;pointer-events:none}
h1{margin:0;font:400 clamp(40px,8cqw,104px)/1.2 var(--h)}.c p{margin:10px 0 0;font:400 18px var(--h)}
.x{position:absolute;left:0;top:0;cursor:grab;user-select:none;box-shadow:0 2px 5px #0003,0 14px 30px #0002;transition:box-shadow .2s}
.x.g{cursor:grabbing;box-shadow:0 6px 10px #0003,0 34px 60px #0004}
.x img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}`,
    html: (D) => `<div class="r"><div class="c"><h1>威爾森的<br>生活札記</h1><p>隨便翻，翻亂沒關係</p></div></div>`,
    run(R, D) {
      const r = R.querySelector(".r"), W = r.clientWidth, H = r.clientHeight, k = W < 700 ? 0.62 : 1;
      const src = [[pick(D, "石門").src, 330, 248], [pick(D, "宜蘭日出", 1).src, 320, 240], ["/img/three-body-1/redraw.jpg", 260, 246], [pick(D, "露境", 3).src, 310, 232], ["/img/tarot/fool.webp", 150, 250], ["/img/shelf/three-body.webp", 150, 205], [pick(D, "臨江街").src, 190, 254], [pick(D, "龍洞").src, 340, 255], ["/img/shelf/courage.webp", 145, 200], [pick(D, "小琉球").src, 200, 266]];
      const S = src.map(([s, w, h], i) => {
        w *= k; h *= k;
        const e = document.createElement("div"); e.className = "x"; e.style.width = w + "px"; e.style.height = h + "px";
        e.innerHTML = `<img src="${s}" alt="">`; r.append(e);
        const a = (i / src.length) * 6.283 + 0.5;
        const o = { e, w, h, x: W / 2 + Math.cos(a) * W * 0.36 - w / 2, y: H / 2 + Math.sin(a) * H * 0.34 - h / 2, vx: 0, vy: 0, a: ((i * 37) % 17) - 8, z: i };
        let p = null;
        on(e, "pointerdown", (v) => { e.setPointerCapture(v.pointerId); p = { x: v.clientX, y: v.clientY, t: v.timeStamp }; o.vx = o.vy = 0; e.style.zIndex = ++top; e.classList.add("g"); o.g = 1; });
        on(e, "pointermove", (v) => { if (!p) return; const dx = v.clientX - p.x, dy = v.clientY - p.y, dt = Math.max(8, v.timeStamp - p.t); o.x += dx; o.y += dy; o.vx = (dx / dt) * 16; o.vy = (dy / dt) * 16; o.a += dx * 0.03; p = { x: v.clientX, y: v.clientY, t: v.timeStamp }; });
        const up = () => { p = null; o.g = 0; e.classList.remove("g"); }; on(e, "pointerup", up); on(e, "pointercancel", up);
        return o;
      });
      let top = 20, id;
      const loop = () => {
        for (const o of S) {
          if (!o.g) { o.x += o.vx; o.y += o.vy; o.a += o.vx * 0.06; o.vx *= 0.93; o.vy *= 0.93;
            if (o.x < -o.w / 2 || o.x > W - o.w / 2) { o.vx *= -0.6; o.x = Math.max(-o.w / 2, Math.min(W - o.w / 2, o.x)); }
            if (o.y < -o.h / 2 || o.y > H - o.h / 2) { o.vy *= -0.6; o.y = Math.max(-o.h / 2, Math.min(H - o.h / 2, o.y)); } }
          o.e.style.transform = `translate(${o.x}px,${o.y}px) rotate(${o.a}deg) scale(${o.g ? 1.05 : 1})`;
        }
        id = requestAnimationFrame(loop);
      };
      loop(); return () => cancelAnimationFrame(id);
    },
  },
  {
    id: "home-days", group: "首頁", name: "幾天沒出門了", hint: "數字是真的，照你最後一次打卡算",
    css: `
.r{min-height:100cqh;background:#f2674a;color:#fff7ee;display:grid;grid-template-rows:1fr auto;padding:32px 6cqw}
.m{align-self:center;display:flex;align-items:center;gap:5cqw;flex-wrap:wrap}
.n{font:400 clamp(170px,38cqw,520px)/.8 var(--h);letter-spacing:-.06em}
.w{font:400 clamp(28px,4.2cqw,60px)/1.4 var(--h)}
.w a{border-bottom:3px solid}
.f{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:0 -6cqw;padding:0 6cqw}
.f figure{margin:0;flex:none}.f img{height:20cqh;border-radius:10px;display:block;transition:transform .35s cubic-bezier(.3,1.6,.5,1)}.f figure:hover img{transform:translateY(-10px)}
.f figcaption{font:400 14px var(--h);margin-top:8px}`,
    html: (D) => `<div class="r"><div class="m"><div class="n">0</div><div class="w">天沒出門了<br>上次是${D.trips[0].photos.at(-1).place}<br><a>快約我出門！</a></div></div><div class="f">${D.trips.map((t) => `<figure><img src="${t.photos[0].src}" alt="" loading="lazy"><figcaption>${t.title}</figcaption></figure>`).join("")}</div></div>`,
    run(R, D) {
      const n = R.querySelector(".n"), d = Math.max(0, Math.floor((Date.now() - Date.parse(D.lastOut + "T00:00:00+08:00")) / 864e5));
      if (still()) { n.textContent = d; return; }
      const t0 = performance.now(); let id;
      const f = (t) => { const k = Math.min(1, (t - t0) / 1400); n.textContent = Math.round(d * (1 - (1 - k) ** 3)); if (k < 1) id = requestAnimationFrame(f); };
      id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
    },
  },
  {
    id: "home-sky", group: "首頁", name: "現在的天色", hint: "拉下面的太陽，換一天的時間",
    css: `
.r{height:100cqh;position:relative;overflow:hidden;background:#123;color:#fff}
.r>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s}
.r>img.o{opacity:1}.r:after{content:"";position:absolute;inset:0;background:linear-gradient(#000a,#0003 45%,#0008)}
.t{position:absolute;z-index:2;left:6cqw;top:12cqh}
h1{margin:0;font:400 clamp(42px,7cqw,96px)/1.2 var(--s)}.t p{font:400 20px var(--s);margin:14px 0 0}
.m{position:absolute;z-index:2;left:6cqw;bottom:110px;right:6cqw;display:flex;gap:24px;font:400 19px var(--s);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
input{position:absolute;z-index:3;left:6cqw;right:6cqw;bottom:42px;width:88cqw;height:44px;margin:0;appearance:none;background:none;cursor:grab}
input::-webkit-slider-runnable-track{height:1px;background:#fff9}input::-moz-range-track{height:1px;background:#fff9}
input::-webkit-slider-thumb{appearance:none;width:34px;height:34px;margin-top:-17px;border-radius:50%;background:var(--sun,#ffd46b);box-shadow:0 0 40px 8px var(--sun,#ffd46b)}
input::-moz-range-thumb{width:34px;height:34px;border:0;border-radius:50%;background:var(--sun,#ffd46b)}`,
    html: (D) => `<div class="r">${[pick(D, "臨江街"), pick(D, "宜蘭日出", 1), pick(D, "龍洞"), pick(D, "宜蘭日出", 4)].map((p) => `<img src="${p.src}" alt="">`).join("")}<div class="t"><h1>威爾森的<br>生活札記</h1><p></p></div><nav class="m">${D.menu.map((m) => `<a>${m.t}</a>`).join("")}</nav><input type="range" min="0" max="1439" aria-label="時間"></div>`,
    run(R) {
      const i = R.querySelector("input"), g = R.querySelectorAll(".r>img"), p = R.querySelector("p");
      const tw = new Date(Date.now() + 288e5); i.value = tw.getUTCHours() * 60 + tw.getUTCMinutes();
      const f = () => {
        const v = +i.value, h = v / 60, k = h < 4.5 || h >= 19 ? 0 : h < 7.5 ? 1 : h < 16.5 ? 2 : 3;
        g.forEach((x, n) => x.classList.toggle("o", n === k));
        p.textContent = `台北 ${String(Math.floor(h)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}・${["臨江街夜市", "宜蘭日出", "龍洞", "宜蘭的天空"][k]}`;
        R.querySelector(".r").style.setProperty("--sun", ["#e9eef5", "#ffb45c", "#ffe08a", "#ff9270"][k]);
      };
      on(i, "input", f); f();
    },
  },
  {
    id: "home-roll", group: "首頁", name: "橫著走的一整年", hint: "橫向捲，滑鼠滾輪也可以",
    css: `
.r{height:100cqh;display:flex;align-items:center;gap:3cqw;overflow-x:auto;overflow-y:hidden;background:#fdfdfb;color:#2a2a28;padding:0 7cqw;scrollbar-width:none}
.r>*{flex:none}h1{margin:0;font:400 clamp(40px,7.4cqh,84px)/1.3 var(--w)}h1 small{display:block;font-size:18px;margin-top:16px}
figure{margin:0}img{display:block;height:var(--h);width:auto}
.t{writing-mode:horizontal-tb;max-width:9em;font:400 clamp(24px,4cqh,40px)/1.5 var(--w);align-self:var(--a)}.t small{display:block;font-size:15px;opacity:.65;margin-top:6px}`,
    html: (D) => `<div class="r"><h1>威爾森的<br>生活札記<small>往右走</small></h1>${D.trips.map((t, i) => `<div class="t" style="--a:${i % 2 ? "flex-end" : "flex-start"};margin:12cqh 0">${t.title}<small>${t.when}</small></div>${t.photos.slice(0, 4).map((p, j) => `<figure style="--h:${[74, 46, 60, 38][(i + j) % 4]}cqh;align-self:${["center", "flex-start", "flex-end", "center"][(i * 2 + j) % 4]}"><img src="${p.src}" alt="${p.place}" ${i > 1 ? 'loading="lazy"' : ""} style="aspect-ratio:${p.ar}"></figure>`).join("")}`).join("")}</div>`,
    run(R) {
      const r = R.querySelector(".r"); let to = 0, id;
      on(r, "wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); to = Math.max(-900, Math.min(900, to + e.deltaY)); } }, { passive: false });
      const f = () => { if (Math.abs(to) > 0.5) { r.scrollLeft += to * 0.12; to *= 0.88; } id = requestAnimationFrame(f); };
      f(); return () => cancelAnimationFrame(id);
    },
  },
  {
    id: "home-menu", group: "首頁", name: "飲料單", hint: "點一杯",
    css: `
.r{min-height:100cqh;background:#f4ead7;color:#4a2c20;display:grid;grid-template-columns:1fr 1.25fr;gap:6cqw;padding:8cqh 7cqw;align-items:center}
h1{margin:0;font:400 clamp(38px,5.6cqw,80px)/1.35 var(--w)}h1+p{font:400 19px/1.9 var(--w);margin:18px 0 0}
details{border-bottom:1px solid #4a2c2033}summary{list-style:none;cursor:pointer;display:flex;align-items:baseline;gap:14px;padding:18px 0;font:400 clamp(25px,3cqw,42px) var(--w)}
summary::-webkit-details-marker{display:none}summary i{flex:1;border-bottom:2px dotted #4a2c2066;translate:0 -.25em}summary span{font-size:.62em}
summary b{font-weight:400;transition:translate .25s}summary:hover b{translate:8px 0}
ul{margin:0;padding:0 0 20px;list-style:none;font:400 18px/2.1 var(--w)}
@container (max-width:700px){.r{grid-template-columns:1fr;align-content:center}}`,
    html: (D) => {
      const M = [["好茶", "日常碎念", `${D.posts.length} 篇`, D.posts.map((p) => p.title)], ["咖啡", "學習日常", `${D.noteCount} 篇`, D.courses.slice(0, 5).map((c) => c.name)], ["果汁", "生活影像", `${D.photos.length} 張`, D.trips.slice(0, 5).map((t) => t.title)], ["甜點", "足跡地圖", "8 縣市", ["龍洞", "萊萊岩脈", "北關", "豆腐岬", "石門"]], ["飯碗", "研究", "7 篇", ["地震波的速度，能不能告訴我們地底下有多熱？"]]];
      return `<div class="r"><div><h1>今天<br>想喝什麼？</h1><p>威爾森的生活札記</p></div><div>${M.map(([a, b, c, l], i) => `<details name="m" ${i ? "" : "open"}><summary><b>${a}</b><span>${b}</span><i></i><span>${c}</span></summary><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></details>`).join("")}</div></div>`;
    },
  },
];
