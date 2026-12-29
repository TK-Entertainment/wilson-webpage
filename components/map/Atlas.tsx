"use client";

// 生活足跡：地圖鋪滿整頁固定不動，照片浮在上面往下捲；捲到哪，小火車就沿環島鐵路開到那裡。
// 右邊的內容在伺服器端排好（app/map/page.tsx），這裡只看帶著 data-place 的東西捲到哪。
import { scraps } from "./scraps";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Cat, MapData, Pin } from "./chart";

const CATS: [Cat, string][] = [["trip", "旅行"], ["life", "生活"], ["wild", "野外"], ["work", "出差"]];

export default function Atlas({ pins, map, cats = true, children }: { pins: Pin[]; map: MapData; /** 要不要分類按鈕（相簿頁不用） */ cats?: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ look: () => void; only: (c: Cat | null) => void; geo: (v: boolean) => void; whole: (v: boolean) => void } | null>(null);
  const [cat, setCat] = useState<Cat | null>(null);
  const [geo, setGeo] = useState(false);
  const [whole, setWhole] = useState(false);

  useEffect(() => {
    let dead = false;
    let clean = () => {};
    void import("./chart").then((A) => {
      const el = root.current;
      const c = cv.current;
      if (dead || !el || !c) return;
      const o = c.getContext("2d")!;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const night = () => document.documentElement.classList.contains("dark");
      const loop = A.loopOf(map);
      const been = new Set(pins.map((p) => p.county));
      const at = new Map(pins.map((p) => [p.id, A.project(map, p.county, p.lng, p.lat)]));
      let base = A.bake(map, been, night());
      let sea = A.sea(night());
      let C = A.palette(night());
      // 畫布鋪滿整頁，V 是左邊沒被照片蓋住的寬度
      let [W, H, q, V] = [0, 0, 1, 0];
      let only: Cat | null = null;
      let whole = false;
      let on: Pin | null = null;
      let hover: Pin | null = null;
      let geoOn = false;
      const rock: HTMLImageElement[] = [];
      // 鏡頭：看著地圖上的哪一點、放大幾倍
      const cam = { x: 300, y: 395, z: 1 };
      let s = 0;
      let raf = 0;
      let last = 0;

      const goal = () => {
        const fit = Math.min(V / 640, H / 850);
        if (!on || whole) return { x: 300, y: 398, z: fit };
        const [x, y] = at.get(on.id)!;
        return { x, y, z: Math.max(fit * 2.3, 1.9) };
      };
      const gap = (to: number) => {
        const d = (((to - s) % loop.len) + loop.len) % loop.len;
        return d > loop.len / 2 ? d - loop.len : d;
      };
      const toScreen = ([x, y]: [number, number]): [number, number] => [(x - cam.x) * cam.z + V / 2, (y - cam.y) * cam.z + H / 2];

      const mark = (p: Pin, x: number, y: number, r: number) => {
        o.beginPath();
        if (p.cat === "trip") o.arc(x, y, r, 0, 7);
        else if (p.cat === "life") o.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, 2);
        else if (p.cat === "work") {
          o.moveTo(x, y - r * 1.25);
          o.lineTo(x + r * 1.25, y);
          o.lineTo(x, y + r * 1.25);
          o.lineTo(x - r * 1.25, y);
        } else {
          o.moveTo(x, y - r * 1.2);
          o.lineTo(x + r * 1.2, y + r * 0.9);
          o.lineTo(x - r * 1.2, y + r * 0.9);
        }
        o.closePath();
        o.fillStyle = A.CAT[p.cat].c;
        o.strokeStyle = "#fffaf0";
        o.lineWidth = 2;
        o.lineJoin = "round";
        o.stroke();
        o.fill();
      };
      function label(p: Pin) {
        const [x, y] = toScreen(at.get(p.id)!);
        o.font = `900 ${W < 500 ? 15 : 18}px ${getComputedStyle(el!).fontFamily}`;
        const w = o.measureText(p.name).width;
        const X = Math.min(V - w - 14, Math.max(14, x - w / 2));
        const Y = y - 20;
        o.lineJoin = "round";
        o.lineWidth = 6;
        o.strokeStyle = C.halo;
        o.strokeText(p.name, X, Y);
        o.fillStyle = C.ink;
        o.fillText(p.name, X, Y);
      }
      function paint() {
        const z = cam.z;
        o.setTransform(q, 0, 0, q, 0, 0);
        o.save();
        o.translate(V / 2 - cam.x * z, H / 2 - cam.y * z);
        o.scale(z, z);
        o.fillStyle = sea;
        o.fillRect(cam.x - V / 2 / z, cam.y - H / 2 / z, W / z, H / z);
        o.drawImage(base, A.AREA.x, A.AREA.y, A.AREA.w, A.AREA.h);
        if (geoOn) {
          rock.forEach((im, i) => {
            if (!im.complete || !im.naturalWidth) return;
            o.globalAlpha = i ? 1 : 0.86;
            o.drawImage(im, 0, 0, 600, 805);
          });
          o.globalAlpha = 1;
        }
        // 金門、馬祖的小框
        o.lineWidth = 1.2;
        o.strokeStyle = o.fillStyle = "#fbf5e6";
        o.font = `700 11px ${getComputedStyle(el!).fontFamily}`;
        for (const i of Object.values(map.insets)) {
          const [x, y, w, h] = i.box;
          o.beginPath();
          o.roundRect(x, y, w, h, 7);
          o.stroke();
          o.fillText(i.label, x + 8, y + h - 8);
        }
        // 鐵軌：深藍底、米白枕木
        const k = 1 / z;
        o.lineJoin = "round";
        o.strokeStyle = C.halo;
        o.globalAlpha = 0.55;
        o.lineWidth = 8 * k;
        o.stroke(loop.path);
        o.globalAlpha = 1;
        o.strokeStyle = C.rail;
        o.lineWidth = 4.6 * k;
        o.stroke(loop.path);
        o.strokeStyle = C.tie;
        o.lineWidth = 2.2 * k;
        o.setLineDash([6 * k, 6 * k]);
        o.stroke(loop.path);
        o.setLineDash([]);
        // 從鐵路走過去的最後一段
        if (on) {
          const p = at.get(on.id)!;
          const [x, y] = A.pointAt(loop, A.nearest(loop, p));
          o.beginPath();
          o.moveTo(x, y);
          o.lineTo(p[0], p[1]);
          o.strokeStyle = C.ink;
          o.lineWidth = 2.4 * k;
          o.lineCap = "round";
          o.setLineDash([0.1, 6 * k]);
          o.stroke();
          o.setLineDash([]);
        }
        o.restore();

        for (const p of pins) {
          if (p === on || (only && p.cat !== only)) continue;
          const [x, y] = toScreen(at.get(p.id)!);
          if (x > -20 && x < W + 20 && y > -20 && y < H + 20) mark(p, x, y, W < 500 ? 4.5 : 5.5);
        }
        // 小火車：從上面看，三節各自跟著軌道轉
        const big = (W < 500 ? 0.95 : 1.3) * (on && !whole ? 1 : 0.8);
        for (let i = 2; i >= 0; i--) {
          const [x, y, a] = A.pointAt(loop, s - ((i - 1) * 25 * big * dir) / z);
          const [X, Y] = toScreen([x, y]);
          o.save();
          o.translate(X, Y);
          o.rotate(a + (dir < 0 ? Math.PI : 0));
          o.scale(big, big);
          o.fillStyle = "rgba(10,16,43,.34)";
          o.beginPath();
          o.roundRect(-10.5, -4.5, 23, 13, 4);
          o.fill();
          o.fillStyle = "#fffaf0";
          o.beginPath();
          o.roundRect(-11.5, -6.5, 23, 13, i === 0 ? [3, 7, 7, 3] : 3);
          o.fill();
          o.fillStyle = "#e8923f";
          o.fillRect(-11.5, -6.5, i === 0 ? 17 : 23, 2.4);
          o.fillRect(-11.5, 4.1, i === 0 ? 17 : 23, 2.4);
          o.fillStyle = "#26356a";
          if (i === 0) {
            o.beginPath();
            o.roundRect(3.5, -4, 4, 8, 2);
            o.fill();
          } else o.fillRect(-7, -1.6, 14, 3.2);
          o.restore();
        }
        if (on) {
          const [x, y] = toScreen(at.get(on.id)!);
          mark(on, x, y, W < 500 ? 7 : 9);
          label(on);
        }
        if (hover && hover !== on) label(hover);
      }

      let dir = 1;
      function tick(t: number) {
        raf = 0;
        const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
        last = t;
        const g = goal();
        const e = calm ? 1 : 1 - Math.exp(-dt * 3.4);
        cam.x += (g.x - cam.x) * e;
        cam.y += (g.y - cam.y) * e;
        cam.z *= (g.z / cam.z) ** e;
        const d = on ? gap(A.nearest(loop, at.get(on.id)!)) : 0;
        if (Math.abs(d) > 3) dir = Math.sign(d);
        s += d * (calm ? 1 : 1 - Math.exp(-dt * 2.6));
        paint();
        if (Math.abs(g.x - cam.x) + Math.abs(g.y - cam.y) + Math.abs(d) > 0.08 || Math.abs(g.z / cam.z - 1) > 0.0015) go();
      }
      const go = () => {
        if (!raf) raf = requestAnimationFrame(tick);
      };
      const wake = () => {
        if (!raf) last = performance.now();
        go();
      };

      const size = () => {
        q = Math.min(devicePixelRatio || 1, 2);
        W = c.clientWidth;
        H = c.clientHeight;
        V = small.matches ? W : el.querySelector<HTMLElement>(".at-list")!.offsetLeft;
        c.width = Math.round(W * q);
        c.height = Math.round(H * q);
        Object.assign(cam, W && !raf ? goal() : {});
        paint();
      };

      // 捲到哪：看過視線那條線的最後一個地點
      const byId = new Map(pins.map((p) => [p.id, p]));
      const spots = [...el.querySelectorAll<HTMLElement>("[data-place]")];
      const small = matchMedia("(max-width: 860px)");
      const line = () => (small.matches ? c.getBoundingClientRect().bottom + (innerHeight - c.getBoundingClientRect().bottom) * 0.45 : innerHeight * 0.55);
      function look() {
        const y = line();
        let now: HTMLElement | null = null;
        // 還沒往下捲：先看整個臺灣
        for (const x of scrollY < 60 ? [] : spots) {
          const r = x.getBoundingClientRect();
          if (!r.height) continue;
          // 照片高高低低，後面的可能比前面的高，所以整串看完
          if (r.top <= y) now = x;
        }
        const p = (now && byId.get(now.dataset.place!)) || null;
        if (p === on) return;
        on = p;
        el!.querySelectorAll(".is-here").forEach((x) => x.classList.remove("is-here"));
        now?.closest(".at-stop")?.classList.add("is-here");
        wake();
      }
      const jump = (id: string, smooth = true) => {
        const x = spots.find((n) => n.dataset.place === id && n.getBoundingClientRect().height);
        if (!x) return;
        const top = x.getBoundingClientRect().top + scrollY - (small.matches ? c.getBoundingClientRect().bottom + 20 : 110);
        window.scrollTo({ top, behavior: smooth && !calm ? "smooth" : "instant" });
      };
      const under = (e: PointerEvent) => {
        const b = c.getBoundingClientRect();
        const [X, Y] = [e.clientX - b.left, e.clientY - b.top];
        let best: Pin | null = null;
        let d = e.pointerType === "mouse" ? 14 : 24;
        for (const p of pins) {
          if (only && p.cat !== only) continue;
          const [x, y] = toScreen(at.get(p.id)!);
          const h = Math.hypot(x - X, y - Y);
          if (h < d) [d, best] = [h, p];
        }
        return best;
      };
      const move = (e: PointerEvent) => {
        const p = e.pointerType === "mouse" ? under(e) : null;
        if (p === hover) return;
        hover = p;
        c.style.cursor = p ? "pointer" : "";
        wake();
      };
      const leave = () => {
        hover = null;
        wake();
      };
      let down: [number, number] = [0, 0];
      const press = (e: PointerEvent) => (down = [e.clientX, e.clientY]);
      const tap = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
        const p = under(e);
        if (p) jump(p.id);
      };
      const click = (e: MouseEvent) => {
        const b = (e.target as Element).closest<HTMLElement>("[data-go]");
        if (b) jump(b.dataset.go!);
      };
      c.addEventListener("pointermove", move);
      c.addEventListener("pointerleave", leave);
      c.addEventListener("pointerdown", press);
      c.addEventListener("pointerup", tap);
      el.addEventListener("click", click);
      window.addEventListener("scroll", look, { passive: true });

      api.current = {
        look,
        only: (v) => {
          only = v;
          el.querySelectorAll<HTMLElement>("[data-cat]").forEach((x) => (x.hidden = !!v && x.dataset.cat !== v));
          look();
          wake();
        },
        geo: (v) => {
          geoOn = v;
          if (v && !rock.length)
            for (const src of ["strata-1m-1986", "faults-500k-2000"]) {
              const im = new Image();
              im.onload = wake;
              im.src = `/img/geomap/${src}.webp`;
              rock.push(im);
            }
          wake();
        },
        whole: (v) => {
          whole = v;
          wake();
        },
      };

      const pack = scraps(el, calm);
      s = A.nearest(loop, at.get(spots[0]?.dataset.place ?? "") ?? [500, 100]);
      size();
      c.classList.add("is-on");
      // 別頁連過來 ?place=代號：直接到那個地點
      const want = new URLSearchParams(location.search).get("place");
      if (want) requestAnimationFrame(() => jump(want, false));
      look();
      void document.fonts?.ready.then(() => !dead && wake());
      const ro = new ResizeObserver(size);
      ro.observe(c);
      const theme = new MutationObserver(() => {
        base = A.bake(map, been, night());
        sea = A.sea(night());
        C = A.palette(night());
        wake();
      });
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      clean = () => {
        cancelAnimationFrame(raf);
        pack();
        ro.disconnect();
        theme.disconnect();
        c.removeEventListener("pointermove", move);
        c.removeEventListener("pointerleave", leave);
        c.removeEventListener("pointerdown", press);
        c.removeEventListener("pointerup", tap);
        el.removeEventListener("click", click);
        window.removeEventListener("scroll", look);
        api.current = null;
      };
    });
    return () => {
      dead = true;
      clean();
    };
  }, [pins, map]);

  return (
    <main className="at" ref={root}>
      <section className="at-map" aria-label="臺灣地圖">
        <canvas ref={cv} role="img" aria-label="臺灣地圖，標出去過的地方和環島鐵路" />
        <div className="at-tools">
          <button type="button" aria-pressed={whole} onClick={() => (setWhole(!whole), api.current?.whole(!whole))}>
            看全島
          </button>
          <button type="button" aria-pressed={geo} onClick={() => (setGeo(!geo), api.current?.geo(!geo))}>
            地質圖
          </button>
        </div>
        <p className="at-src">
          縣市界線：內政部國土測繪中心（政府資料開放授權），via taiwan-atlas
          {geo ? "。地質圖：經濟部地質調查及礦業管理中心，一百萬分之一地層（1986）、五十萬分之一斷層（2000），政府資料開放授權條款第 1 版" : ""}
        </p>
      </section>
      <div className="at-list">
        {cats ? (
          <div className="at-cats" role="group" aria-label="只看哪一種">
            {([[null, "全部"], ...CATS] as [Cat | null, string][]).map(([id, zh]) => (
              <button key={zh} type="button" className={id ? `c-${id}` : ""} aria-pressed={cat === id} onClick={() => (setCat(id), api.current?.only(id))}>
                {zh}
                <small>{id ? pins.filter((p) => p.cat === id).length : pins.length}</small>
              </button>
            ))}
          </div>
        ) : null}
        {children}
      </div>
    </main>
  );
}
