#!/usr/bin/env node
/**
 * General-purpose multi-worker deterministic headless Chrome + FFmpeg renderer.
 * Follows the exact window.__VIDEO_META__ + window.__seekTo(t) CDP contract.
 *
 * Usage:
 *   node render_parallel.mjs --input scene.html --output final.mp4 [--audio audio.wav]
 *                            [--workers 6] [--width 1920] [--height 1080] [--fps 30]
 *                            [--duration 60] [--crf 18] [--preset fast] [--chrome /path/to/chrome]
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
      const rel = decodeURIComponent(cleanUrl === "/" ? "/scene.html" : cleanUrl).replace(/^\/+/, "");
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
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function waitForDevToolsTarget(port, timeoutMs = 15000) {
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
      throw new Error("Node >= 22 (global WebSocket) is required for render_parallel.mjs.");
    }
    this.ws = new globalThis.WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", (e) => reject(new Error(e.message || "WebSocket error")), { once: true });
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
    const res = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws?.close(); } catch {}
  }
}

function writeBufferWithDrain(stream, buf) {
  return new Promise((resolve, reject) => {
    const ok = stream.write(buf, (err) => { if (err) reject(err); });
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
      else reject(new Error(`${cmd} exited ${code}: ${stderr.slice(-800)}`));
    });
  });
}

async function openSceneSession(chromeBin, sceneUrl) {
  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "sev-par-"));
  const chromeProc = spawn(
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
  const cdp = new CDPClient(wsUrl);
  await cdp.connect();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__HEADLESS_RENDER__ = true;" });

  const loadPromise = new Promise((resolve) => cdp.on("Page.loadEventFired", resolve));
  await cdp.send("Page.navigate", { url: sceneUrl });
  await loadPromise;
  await cdp.evaluate("document.fonts ? document.fonts.ready : Promise.resolve()");

  return {
    cdp,
    close() {
      cdp.close();
      if (!chromeProc.killed) {
        try { chromeProc.kill("SIGKILL"); } catch {}
      }
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

async function renderChunk({ chromeBin, sceneUrl, id, startF, endF, fps, width, height, crf, preset, outMp4, onFrame }) {
  const session = await openSceneSession(chromeBin, sceneUrl);
  try {
    await session.cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const ffProc = spawn(
      "ffmpeg",
      [
        "-y", "-hide_banner", "-loglevel", "error",
        "-f", "image2pipe", "-vcodec", "png", "-r", String(fps), "-i", "-",
        "-c:v", "libx264", "-preset", preset, "-crf", String(crf),
        "-pix_fmt", "yuv420p", "-video_track_timescale", "15360",
        outMp4,
      ],
      { stdio: ["pipe", "pipe", "pipe"] }
    );
    let ffStderr = "";
    ffProc.stderr.on("data", (d) => (ffStderr += d.toString()));
    const ffExit = new Promise((resolve, reject) => {
      ffProc.on("error", reject);
      ffProc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`chunk ${id} ffmpeg exited ${code}: ${ffStderr.slice(-600)}`));
      });
    });

    for (let f = startF; f < endF; f++) {
      const t = f / fps;
      await session.cdp.evaluate(`(async () => {
        if (typeof window.__seekTo === "function") await window.__seekTo(${t.toFixed(6)});
        await new Promise(r => requestAnimationFrame(r));
      })()`);
      const { data } = await session.cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
      await writeBufferWithDrain(ffProc.stdin, Buffer.from(data, "base64"));
      onFrame();
    }
    ffProc.stdin.end();
    await ffExit;
  } finally {
    session.close();
  }
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.input || !args.output) {
    console.error(
      "Usage: node render_parallel.mjs --input scene.html --output final.mp4 [--audio audio.wav] [--workers 6] [--width 1920] [--height 1080] [--fps 30] [--duration 6] [--crf 18] [--preset fast] [--chrome path]"
    );
    process.exit(1);
  }

  const inputPath = path.resolve(args.input);
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input HTML not found: ${inputPath}`);
  }
  const rootDir = path.dirname(inputPath);
  const entryName = path.basename(inputPath);
  const outMp4 = path.resolve(args.output);
  fs.mkdirSync(path.dirname(outMp4), { recursive: true });

  const chromeBin = findChromeBinary(args.chrome);
  const { server, port: httpPort } = await startStaticServer(rootDir);
  const sceneUrl = `http://127.0.0.1:${httpPort}/${encodeURIComponent(entryName)}`;
  const chunksDir = fs.mkdtempSync(path.join(os.tmpdir(), "sev-chunks-"));

  try {
    // Probe window.__VIDEO_META__ once
    const probe = await openSceneSession(chromeBin, sceneUrl);
    let meta = {};
    try {
      meta = (await probe.cdp.evaluate("window.__VIDEO_META__ || {}")) || {};
    } finally {
      probe.close();
    }

    const width = Number(args.width || meta.width || 1920);
    const height = Number(args.height || meta.height || 1080);
    const fps = Number(args.fps || meta.fps || 30);
    const duration = Number(args.duration || meta.duration || 6.0);
    const crf = Number(args.crf || 18);
    const preset = String(args.preset || "fast");
    const defaultWorkers = Math.min(6, Math.max(2, os.cpus().length - 2));
    const workers = Math.max(1, Number(args.workers || defaultWorkers));
    const totalFrames = Math.max(1, Math.round(duration * fps));

    const tStart = Date.now();
    let doneFrames = 0;
    const onFrame = () => {
      doneFrames++;
      if (doneFrames % 200 === 0 || doneFrames === totalFrames) {
        const elapsed = (Date.now() - tStart) / 1000;
        const rate = doneFrames / Math.max(0.1, elapsed);
        const eta = Math.max(0, (totalFrames - doneFrames) / rate);
        const mm = Math.floor(eta / 60);
        const ss = Math.floor(eta % 60);
        console.log(
          `[Render] ${doneFrames}/${totalFrames} (${((doneFrames / totalFrames) * 100).toFixed(1)}%) · ${rate.toFixed(1)} fps · ETA ${mm}m${String(ss).padStart(2, "0")}s`
        );
      }
    };

    const chunkFiles = [];
    const jobs = [];
    for (let w = 0; w < workers; w++) {
      const startF = Math.floor((totalFrames * w) / workers);
      const endF = Math.floor((totalFrames * (w + 1)) / workers);
      if (endF <= startF) continue;
      const chunkMp4 = path.join(chunksDir, `chunk_${w}.mp4`);
      chunkFiles.push(chunkMp4);
      jobs.push(renderChunk({ chromeBin, sceneUrl, id: w, startF, endF, fps, width, height, crf, preset, outMp4: chunkMp4, onFrame }));
    }

    console.log(`Starting ${jobs.length}-worker parallel render: ${totalFrames} frames (${width}x${height} @ ${fps}fps, ${duration}s)...`);
    await Promise.all(jobs);

    const concatTxt = path.join(chunksDir, "concat.txt");
    fs.writeFileSync(concatTxt, chunkFiles.map((f) => `file '${f}'`).join("\n") + "\n", "utf8");

    const muxArgs = ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", concatTxt];
    if (args.audio) {
      const audioPath = path.resolve(args.audio);
      if (!fs.existsSync(audioPath)) {
        throw new Error(`Audio file not found: ${audioPath}`);
      }
      muxArgs.push("-i", audioPath, "-c:a", "aac", "-b:a", "192k");
    }
    muxArgs.push("-c:v", "copy", "-t", duration.toFixed(4), "-movflags", "+faststart", outMp4);

    console.log(`Concatenating ${chunkFiles.length} chunks -> ${outMp4}...`);
    await runProcess("ffmpeg", muxArgs);

    const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
    console.log(`Done in ${totalSec}s (${width}x${height} @ ${fps}fps, ${duration}s): ${outMp4}`);
  } finally {
    server.close();
    try { fs.rmSync(chunksDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
