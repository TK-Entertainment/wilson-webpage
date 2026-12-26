// 用本機的 Chrome 把湖畫出來存成 webp：node scripts/tarot-lake/bake.mjs
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
const out = path.join(root, "public/img/tarot-lake");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lake-"));
const pnpm = path.join(root, "node_modules/.pnpm");
const es = fs.readdirSync(pnpm).filter((f) => f.startsWith("esbuild@")).sort().pop();
execFileSync(path.join(pnpm, es, "node_modules/esbuild/bin/esbuild"), [path.join(here, "lake.ts"), "--bundle", `--outfile=${tmp}/lake.js`, "--log-level=error"]);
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
await ev(fs.readFileSync(`${tmp}/lake.js`, "utf8"));
for (const [kind, q, k] of [["pillar-1", 1, 0.8], ["pillar-2", 1, 0.8], ["dais", 1.2, 0.8], ["mist", 0.6, 0.7], ["beam", 0.7, 0.7], ["moon", 1.2, 0.8], ["light", 2, 0.85], ["stars", 1, 0.8], ["d-night", 1.2, 0.72], ["d-dawn", 1.2, 0.72], ["m-night", 1.7, 0.72], ["m-dawn", 1.7, 0.72]]) {
  const data = await ev(`bakeLake("${kind}",${q}).toDataURL("image/webp",${k})`);
  const buf = Buffer.from(data.split(",")[1], "base64");
  fs.writeFileSync(path.join(out, `${kind}.webp`), buf);
  console.log(kind, Math.round(buf.length / 1024), "KB");
}
ws.close();
chrome.kill();
