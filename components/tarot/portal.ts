// 首頁「？？？」站 → 抽牌頁：坐車過去
// 1. openPortal：整座山從左邊壓過來，山裡的隧道有一班往左開的夜車；山蓋滿畫面後換頁
// 2. closePortal：抽牌頁載入後山往右退開，外面是夜裡的鹽湖，車把人放下、自己開走，牌才出現
// 整層直接掛在 <body> 上（不歸 React 管），換頁時會留著，由新頁面收掉
// 圖由 scripts/tarot-tunnel 畫，單位和首頁的鐵路一樣；只動 transform，交給顯示卡處理

const ID = "tarot-portal";
const DIR = "/img/tarot-tunnel";
const ARRIVING = "tarot-arriving";
const DAWN_TRAIN = "/img/temple/train"; // 染上晨光的同一列車
// 圖的尺寸（單位）：一格隧道、山的邊緣、軌道面的高度、整列車
const TILE = 1200;
const EDGE = 420;
const TALL = 1920;
const FLOOR = 1200;
const TRAIN = 1352;
const IN = 1250;
const OUT = 1250;
// 進隧道是加速、出隧道是減速，兩邊在換手的那一刻一樣快（每秒走的距離＝平均的 1.6 倍）
const SPEED_UP = "cubic-bezier(.45,0,.75,.6)";
const SLOW_DOWN = "cubic-bezier(.25,.4,.55,1)";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// 首頁先把圖載好，按下去才不用等
export function preloadPortal() {
  const k = innerWidth < innerHeight ? "m" : "d";
  for (const s of [`${DIR}/tile`, `${DIR}/edge`, `${DIR}/train`, DAWN_TRAIN, `/img/temple/${k}-bg`, `/img/temple/${k}-mid`, `/img/temple/${k}-near`, "/img/tarot/s/back"]) {
    const img = new Image();
    img.src = `${s}.webp`;
    img.decode?.().catch(() => {});
  }
}

export function openPortal(go: () => void, wait = 0) {
  if (reduced() || document.getElementById(ID)) return go();
  const W = innerWidth;
  const H = innerHeight;
  const tall = W < H;
  // 和首頁的火車一樣大
  const stage = H - 64;
  const s = Math.max(Math.min(stage / 1080, W / 860), W / 2080);
  // 軌道對準抽牌頁的湖岸線（tarot.css 的 .tt-lake）
  const y = 64 + Math.max(stage, 560) * (tall ? 580 / 960 : 560 / 900);
  const el = document.createElement("div");
  el.id = ID;
  el.setAttribute("aria-hidden", "true");
  const px = (n: number) => `${(n * s).toFixed(1)}px`;
  const tile = TILE * s;
  // 隧道圖的接縫要剛好落在右邊緣，山坡的地層才接得起來；出隧道時換成落在左邊緣（closePortal）
  const from = W - (Math.ceil(W / tile) + 1) * tile;
  const x = Math.max(W * 0.5 - (TRAIN * s) / 2, 18);
  const dawn = `<img src="${DAWN_TRAIN}.webp" alt="" decoding="sync" class="tp-dawn" />`;
  el.innerHTML = `${wait ? `<div class="tp-train tp-come" style="left:${x.toFixed(1)}px;top:${(y - 172 * s).toFixed(1)}px;width:${px(TRAIN)}">${dawn}<img src="${DAWN_TRAIN}.webp" alt="" decoding="sync" /></div>` : ""}
    <div class="tp-hill" style="top:${(y - FLOOR * s).toFixed(1)}px;height:${px(TALL)}">
      <i class="tp-edge is-left" style="width:${px(EDGE)};left:${px(2 - EDGE)}"></i>
      <div class="tp-mid"><i class="tp-tile" style="left:${from}px;width:${W - from}px;background-size:${tile}px 100%"></i></div>
      <i class="tp-edge" style="width:${px(EDGE)};left:${(W - 2 * s).toFixed(1)}px"></i>
    </div>
    <div class="tp-win" style="width:${(W + EDGE * s * 0.6).toFixed(1)}px;top:${(y - 230 * s).toFixed(1)}px;height:${px(460)}">
      <div class="tp-hold"><div class="tp-train" style="left:${x.toFixed(1)}px;top:${px(58)};width:${px(TRAIN)}">
        <img src="${DIR}/train.webp" alt="" decoding="sync" /><img src="${DIR}/train.webp" alt="" decoding="sync" />${dawn}
      </div></div>
    </div>`;
  document.body.appendChild(el);
  const q = <T extends HTMLElement>(c: string) => el.querySelector<T>(c)!;
  const far = W + EDGE * s;
  const run = { duration: IN, delay: wait, easing: SPEED_UP, fill: "both" as const };
  // 來接人的車：從右邊開進來、停好，等山蓋過去
  if (wait) q(".tp-come").animate([{ transform: `translateX(${W - x + 40}px)` }, { transform: "none" }], { duration: wait - 450, easing: "cubic-bezier(.15,.55,.3,1)", fill: "both" });
  q(".tp-hill").animate([{ transform: `translateX(${-far}px)` }, { transform: "none" }], run);
  // 車在隧道裡：外框跟著山走，車往反方向抵銷，看起來就是車不動、山在動
  q(".tp-win").animate([{ transform: `translateX(${-far}px)` }, { transform: "none" }], run);
  q(".tp-hold").animate([{ transform: `translateX(${far}px)` }, { transform: "none" }], run);
  // 首頁的景也往右退一點
  document.querySelector(".rh-stage")?.animate([{ transform: "none" }, { transform: "none", offset: 0.25 }, { transform: `translateX(${W * 0.3}px)` }], run);
  // 蓋滿以後隧道一直往右跑，直到新頁面準備好
  const loop = (tile / ((far * 1.6) / IN)) || 400;
  el.dataset.in = String(wait + IN);
  el.dataset.seam = String((((-from % tile) + tile) % tile) / tile);
  q(".tp-tile").animate([{ transform: "none" }, { transform: `translateX(${tile}px)` }], { duration: loop, delay: wait + IN, iterations: Infinity });
  document.documentElement.classList.add(ARRIVING);
  // 換頁那一下瀏覽器會停頓，等山完全蓋滿再換
  window.setTimeout(go, wait + IN + 150);
}

// 離開抽牌頁：牌先淡掉，火車開回來接人，山再蓋過來；新頁面出來以後由這裡收尾
export function boardTrain(href: string, push: () => void) {
  if (reduced() || document.getElementById(ID)) return push();
  document.documentElement.classList.add("tarot-leaving");
  const path = new URL(href, location.href).pathname;
  openPortal(() => {
    push();
    const t0 = performance.now();
    const look = () => {
      if (location.pathname === path || performance.now() - t0 > 9000) return closePortal();
      window.setTimeout(look, 60);
    };
    look();
  }, 1500);
}

export function closePortal(temple = false) {
  const root = document.documentElement;
  const el = document.getElementById(ID);
  if (!el || el.dataset.out) return;
  el.dataset.out = "1";
  const began = Number(el.dataset.in);
  const q = <T extends HTMLElement>(c: string) => el.querySelector<T>(c)!;
  const out = () => {
    // 等接縫轉到左邊緣再停，山接著自己往右退
    const run = q(".tp-tile").getAnimations()[0];
    const loop = Number(run.effect!.getTiming().duration);
    const at = Number(el.dataset.seam) * loop;
    const now = (((Number(run.currentTime) - began) % loop) + loop) % loop;
    window.setTimeout(() => {
      run.pause();
      run.currentTime = began + at;
      go();
    }, (at - now + loop) % loop);
  };
  const go = () => {
    const W = innerWidth;
    const far = W + q(".tp-edge").offsetWidth;
    q(".tp-hill").animate([{ transform: "none" }, { transform: `translateX(${far}px)` }], { duration: OUT, easing: SLOW_DOWN, fill: "both" });
    el.querySelector(".tp-come")?.remove();
    root.classList.remove("tarot-leaving");
    if (temple) root.classList.add("tarot-out");
    else root.classList.remove(ARRIVING);
    if (temple) el.classList.add("is-dawn");
    el.classList.add("is-out");
    // 停一下，讓人下車，再往左開走
    const t = q(".tp-train");
    const gone = t.offsetLeft + t.offsetWidth + 60;
    const leave = t.animate([{ transform: "none" }, { transform: `translateX(${-gone}px)` }], { duration: temple ? 2300 : 1300, delay: temple ? OUT : OUT * 0.2, easing: "cubic-bezier(.6,0,.8,.6)", fill: "both" });
    window.setTimeout(() => root.classList.remove(ARRIVING), OUT + 1100);
    leave.onfinish = () => {
      root.classList.remove("tarot-out");
      el.remove();
    };
  };
  // 至少在隧道裡待一會兒，也等新頁面畫好第一格
  window.setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(out)), temple ? 900 : 300);
}
