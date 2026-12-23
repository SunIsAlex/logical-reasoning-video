#!/usr/bin/env node
/**
 * Deterministic headless Chrome + FFmpeg video renderer for web-based science explainers.
 * Zero npm dependencies; requires Node >= 20, Chrome/Edge, and FFmpeg on PATH.
 *
 * Usage:
 *   node render_video.mjs --input scene.html --contact-sheet qa_sheet.png
 *   node render_video.mjs --input scene.html --audio audio.wav --output final.mp4
 */

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import { spawn } from "node:child_process";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const name = key.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      args[name] = true;
    } else {
      args[name] = next;
      i++;
    }
  }
  return args;
}

function findChromeBinary(explicitPath) {
  if (explicitPath && fs.existsSync(explicitPath)) return explicitPath;
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
      ? [
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ]
      : [
          "/usr/bin/google-chrome",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/data/data/com.termux/files/usr/bin/chromium-browser",
          "/data/data/com.termux/files/usr/bin/chromium",
        ];

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Could not find Chrome/Edge binary. Pass --chrome <path> or set CHROME_PATH.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0];
      const rel = decodeURIComponent(cleanUrl === "/" ? "/index.html" : cleanUrl).replace(/^\/+/, "");
      const targetPath = path.resolve(rootDir, rel);
      if (!targetPath.startsWith(path.resolve(rootDir))) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      fs.readFile(targetPath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(targetPath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        res.end(data);
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function waitForDevToolsTarget(port, timeoutMs = 12000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Chrome DevTools on port ${port}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    if (typeof globalThis.WebSocket !== "function") {
      throw new Error("Node >= 22 (global WebSocket) is required for render_video.mjs.");
    }
    this.ws = new globalThis.WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", (e) => reject(new Error(e.message || "WebSocket error")), {
        once: true,
      });
    });
    this.ws.addEventListener("message", async (evt) => {
      const raw = typeof evt.data === "string" ? evt.data : await evt.data.text();
      const msg = JSON.parse(raw);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Page evaluation error: ${desc}`);
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

function writeBufferWithDrain(stream, buf) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(buf, (err) => {
      if (err) reject(err);
    });
    if (ok) resolve();
    else stream.once("drain", resolve);
  });
}

function runProcess(cmd, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}: ${stderr.slice(-800)}`));
    });
  });
}

async function seekAndSettle(cdp, tSec, badgeText = null) {
  const badgeArg = badgeText === null ? "null" : JSON.stringify(badgeText);
  await cdp.evaluate(`(async () => {
    if (typeof window.__seekTo === "function") {
      await window.__seekTo(${Number(tSec).toFixed(6)});
    }
    if (${badgeArg} !== null) {
      let b = document.getElementById("__qa_ts_badge__");
      if (!b) {
        b = document.createElement("div");
        b.id = "__qa_ts_badge__";
        Object.assign(b.style, {
          position: "fixed", top: "14px", left: "14px", zIndex: "2147483647",
          padding: "5px 11px", borderRadius: "6px",
          background: "rgba(5, 7, 12, 0.86)", color: "#E8B866",
          border: "1px solid rgba(232, 184, 102, 0.45)",
          font: "600 18px/1.2 Consolas, monospace", pointerEvents: "none"
        });
        document.body.appendChild(b);
      }
      b.textContent = ${badgeArg};
    } else {
      const b = document.getElementById("__qa_ts_badge__");
      if (b) b.remove();
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.input || (!args.output && !args["contact-sheet"])) {
    console.error(
      "Usage: node render_video.mjs --input scene.html (--output out.mp4 | --contact-sheet sheet.png) [--audio audio.wav] [--fps 30] [--width 1920] [--height 1080] [--duration 6] [--crf 18] [--frames 12]"
    );
    process.exit(1);
  }

  const inputPath = path.resolve(args.input);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input HTML not found: ${inputPath}`);
  }
  const rootDir = path.dirname(inputPath);
  const entryName = path.basename(inputPath);
  const chromeBin = findChromeBinary(args.chrome);

  const { server, port: httpPort } = await startStaticServer(rootDir);
  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sev-chrome-"));
  const tempWorkDir = fs.mkdtempSync(path.join(os.tmpdir(), "sev-frames-"));
  let chromeProc = null;
  let cdp = null;

  try {
    chromeProc = spawn(
      chromeBin,
      [
        "--headless=new",
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${userDataDir}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
        "--hide-scrollbars",
        "--mute-audio",
        "--autoplay-policy=no-user-gesture-required",
        "about:blank",
      ],
      { stdio: "ignore" }
    );

    const wsUrl = await waitForDevToolsTarget(cdpPort);
    cdp = new CDPClient(wsUrl);
    await cdp.connect();

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    // Mark headless mode before scene loads
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: "window.__HEADLESS_RENDER__ = true;",
    });

    const loadPromise = new Promise((resolve) => cdp.on("Page.loadEventFired", resolve));
    const sceneUrl = `http://127.0.0.1:${httpPort}/${encodeURIComponent(entryName)}`;
    await cdp.send("Page.navigate", { url: sceneUrl });
    await loadPromise;

    await cdp.evaluate("document.fonts ? document.fonts.ready : Promise.resolve()");
    const meta = (await cdp.evaluate("window.__VIDEO_META__ || {}")) || {};

    const width = Number(args.width || meta.width || 1920);
    const height = Number(args.height || meta.height || 1080);
    const fps = Number(args.fps || meta.fps || 30);
    const duration = Number(args.duration || meta.duration || 6.0);
    const crf = Number(args.crf || 18);

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Contact-sheet QA mode
    if (args["contact-sheet"]) {
      const outSheet = path.resolve(args["contact-sheet"]);
      fs.mkdirSync(path.dirname(outSheet), { recursive: true });
      const count = Number(args.frames || 12);
      const cols = Number(args.cols || 4);
      const rows = Math.ceil(count / cols);
      const startT = Math.min(0.1, duration * 0.02);
      const endT = Math.max(startT, duration - 1 / fps);

      for (let i = 0; i < count; i++) {
        const t = count === 1 ? startT : startT + ((endT - startT) * i) / (count - 1);
        const mm = String(Math.floor(t / 60)).padStart(2, "0");
        const ss = (t % 60).toFixed(1).padStart(4, "0");
        await seekAndSettle(cdp, t, `${mm}:${ss}`);
        const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
        const frameFile = path.join(tempWorkDir, `qa_${String(i).padStart(3, "0")}.png`);
        fs.writeFileSync(frameFile, Buffer.from(data, "base64"));
      }

      await runProcess("ffmpeg", [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        path.join(tempWorkDir, "qa_%03d.png"),
        "-vf",
        `scale=480:-1,tile=${cols}x${rows}`,
        outSheet,
      ]);
      console.log(`Saved contact sheet (${count} frames, ${cols}x${rows}): ${outSheet}`);
    }

    // Full MP4 render mode
    if (args.output) {
      const outMp4 = path.resolve(args.output);
      fs.mkdirSync(path.dirname(outMp4), { recursive: true });
      const totalFrames = Math.max(1, Math.round(duration * fps));

      const ffArgs = [
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-r",
        String(fps),
        "-i",
        "-",
      ];

      if (args.audio) {
        const audioPath = path.resolve(args.audio);
        if (!fs.existsSync(audioPath)) {
          throw new Error(`Audio file not found: ${audioPath}`);
        }
        ffArgs.push("-i", audioPath, "-c:a", "aac", "-b:a", "192k");
      }

      ffArgs.push(
        "-t",
        duration.toFixed(4),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        String(crf),
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outMp4
      );

      const ffProc = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "pipe", "pipe"] });
      let ffStderr = "";
      ffProc.stderr.on("data", (d) => (ffStderr += d.toString()));

      const ffExit = new Promise((resolve, reject) => {
        ffProc.on("error", reject);
        ffProc.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`ffmpeg exited with code ${code}: ${ffStderr.slice(-800)}`));
        });
      });

      for (let f = 0; f < totalFrames; f++) {
        const t = f / fps;
        await seekAndSettle(cdp, t, null);
        const { data } = await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
        await writeBufferWithDrain(ffProc.stdin, Buffer.from(data, "base64"));
      }
      ffProc.stdin.end();
      await ffExit;
      console.log(`Rendered MP4 (${width}x${height} @ ${fps}fps, ${duration}s): ${outMp4}`);
    }
  } finally {
    if (cdp) cdp.close();
    if (chromeProc && !chromeProc.killed) {
      try {
        chromeProc.kill("SIGKILL");
      } catch {
        // ignore
      }
    }
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore transient Windows file locks
    }
    try {
      fs.rmSync(tempWorkDir, { recursive: true, force: true });
    } catch {
      // ignore transient Windows file locks
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
