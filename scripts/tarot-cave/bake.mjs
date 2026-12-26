// 用本機的 Chrome 把晶洞畫出來存成 webp：node scripts/tarot-cave/bake.mjs
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
const out = path.join(root, "public/img/tarot-cave");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cave-"));
const pnpm = path.join(root, "node_modules/.pnpm");
const es = fs.readdirSync(pnpm).filter((f) => f.startsWith("esbuild@")).sort().pop();
execFileSync(path.join(pnpm, es, "node_modules/esbuild/bin/esbuild"), [path.join(here, "cave.ts"), "--bundle", `--outfile=${tmp}/cave.js`, "--log-level=error"]);
fs.mkdirSync(out, { recursive: true });
const port = 9000 + Math.floor(Math.random() * 300);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/p`, "--no-first-run", "about:blank"], { stdio: "ignore" });
let url;
for (let i = 0; i < 60 && !url; i++) {
  await new Promise((r) => setTimeout(r, 200));
  url = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page").webSocketDebuggerUrl).catch(() => null);
}
const ws = new WebSocket(url);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const ev = (expression) => new Promise((ok, no) => {
  const n = ++id;
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id !== n) return;
    const x = m.result?.exceptionDetails;
    x ? no(new Error(x.exception?.description)) : ok(m.result.result.value);
  });
  ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
});
await ev(fs.readFileSync(`${tmp}/cave.js`, "utf8"));
const tips = {};
for (const [kind, q] of [["d", 1.25], ["m", 1.6]])
  for (const part of ["wall", "front"]) {
    const data = await ev(`bakeCave("${kind}","${part}",${q}).toDataURL("image/webp",${part === "wall" ? 0.62 : 0.72})`);
    const buf = Buffer.from(data.split(",")[1], "base64");
    fs.writeFileSync(path.join(out, `${part}-${kind}.webp`), buf);
    console.log(part, kind, Math.round(buf.length / 1024), "KB");
    if (part === "front") tips[kind] = (await ev("caveTips()")).filter(([x, y]) => x > 3 && x < 97 && y > 4 && y < 96).filter((_, i) => i % 3 === 0);
  }
fs.writeFileSync(path.join(root, "components/tarot/tips.json"), JSON.stringify(tips));
ws.close();
chrome.kill();
