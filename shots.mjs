// Screenshot DealScout with headless Chromium over CDP (Node native WebSocket).
// Reads shots.json, opens each path at its viewport, waits for
// window.__shotReady, captures a JPEG. Viewport == canvas size, so nothing is
// cut off. Usage: node shots.mjs [port]

import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const port = process.argv[2] ?? "8080";
const shots = JSON.parse(readFileSync(join(here, "shots.json"), "utf8"));
const chrome = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;

const child = spawn(chrome, [
  "--headless=new",
  "--no-sandbox",
  "--disable-gpu",
  "--remote-debugging-port=9222",
  "--user-data-dir=/tmp/dealscout-chrome",
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch("http://127.0.0.1:9222/json/version");
      const j = await res.json();
      return j.webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  throw new Error("chrome devtools did not come up");
}

let id = 0;
const pending = new Map();
let ws;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
}

async function shot(s) {
  const target = await (await fetch("http://127.0.0.1:9222/json/new?about:blank", { method: "PUT" })).json();
  const tws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (tws.onopen = r));
  const tpending = new Map();
  let tid = 0;
  const tsend = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++tid;
      tpending.set(mid, { resolve, reject });
      tws.send(JSON.stringify({ id: mid, method, params }));
    });
  tws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && tpending.has(msg.id)) {
      const { resolve, reject } = tpending.get(msg.id);
      tpending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  await tsend("Page.enable");
  await tsend("Runtime.enable");
  await tsend("Emulation.setDeviceMetricsOverride", {
    width: s.viewport.width, height: s.viewport.height, deviceScaleFactor: 1, mobile: s.viewport.width < 600,
  });
  await tsend("Page.navigate", { url: `http://localhost:${port}/${s.path}` });
  // Wait for the app to signal it has rendered.
  for (let i = 0; i < 60; i++) {
    const r = await tsend("Runtime.evaluate", { expression: "window.__shotReady === true", returnByValue: true });
    if (r.result?.value) break;
    await sleep(100);
  }
  await sleep(300);
  const img = await tsend("Page.captureScreenshot", { format: "jpeg", quality: 82 });
  writeFileSync(join(here, "screenshots", s.file), Buffer.from(img.data, "base64"));
  console.log("wrote", s.file, s.viewport.width + "x" + s.viewport.height);
  tws.close();
  await fetch(`http://127.0.0.1:9222/json/close/${target.id}`);
}

const browserWs = await getWsUrl();
ws = new WebSocket(browserWs);
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
try {
  mkdirSync(join(here, "screenshots"), { recursive: true });
  for (const s of shots) await shot(s);
} finally {
  ws.close();
  child.kill();
}
console.log("done");
