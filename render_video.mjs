import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";
import http from "http";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const AUDIO_PATH = path.join(__dirname, "soundtrack_2027.wav");

const FFMPEG = process.env.FFMPEG_BIN || "ffmpeg";
const FPS = parseInt(process.env.RENDER_FPS || "30", 10);
const DURATION = 58.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS);

function createStaticServer(rootDir) {
  return http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    const rel = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
    const full = path.join(rootDir, rel);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(full).toLowerCase();
    const mime = ext === ".html" ? "text/html; charset=utf-8"
      : ext === ".js" ? "application/javascript; charset=utf-8"
      : "application/octet-stream";
    res.writeHead(200, { "Content-Type": mime });
    res.end(fs.readFileSync(full));
  });
}

async function renderOneVariant({ width, height, outFile, label }) {
  console.log(`\n=== 开始渲染 [${label}] ${width}x${height} @ ${FPS}fps (RTX 4060 WebGL2) ===`);
  const tStart = Date.now();

  const server = createStaticServer(__dirname);
  await new Promise(res => server.listen(0, "127.0.0.1", res));

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "edge-v2-vid-"));
  const port = 19550 + Math.floor(Math.random() * 350);
  const url = `http://127.0.0.1:${server.address().port}/?render=1&w=${width}&h=${height}`;

  const edgeProc = spawn(EDGE, [
    "--headless=new",
    "--no-sandbox",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=d3d11",
    "--disable-background-timer-throttling",
    "--remote-debugging-port=" + port,
    "--user-data-dir=" + userDataDir,
    `--window-size=${width},${height}`,
    url
  ], { stdio: "ignore" });

  // 直接输出全平台标准 bt709 yuv420p H.264 + AAC 立体声 MP4，兼顾超清画质与极速分享体积
  const ffArgs = [
    "-y",
    "-loglevel", "error",
    "-f", "image2pipe",
    "-vcodec", "mjpeg",
    "-framerate", String(FPS),
    "-i", "-",
    "-i", AUDIO_PATH,
    "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "20",
    "-maxrate", "9000k",
    "-bufsize", "18000k",
    "-pix_fmt", "yuv420p",
    "-colorspace", "bt709",
    "-color_primaries", "bt709",
    "-color_trc", "bt709",
    "-movflags", "+faststart",
    "-c:a", "aac",
    "-b:a", "192k",
    "-ar", "48000",
    "-shortest",
    outFile
  ];
  const ffProc = spawn(FFMPEG, ffArgs, { stdio: ["pipe", "inherit", "pipe"] });
  let ffStderr = "";
  ffProc.stderr.on("data", chunk => { ffStderr += chunk.toString(); });

  let ws;
  let nextId = 1;
  const pending = new Map();
  const cdpSend = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  try {
    let wsUrl = null;
    for (let i = 0; i < 80; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/json/list`);
        const list = await r.json();
        const page = list.find(p => p.type === "page" && p.url.includes("127.0.0.1"));
        if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise(r => setTimeout(r, 150));
    }
    if (!wsUrl) throw new Error("无法连接无头 Edge CDP");

    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (ev) => {
      const d = JSON.parse(ev.data);
      if (d.id && pending.has(d.id)) {
        const { resolve, reject } = pending.get(d.id);
        pending.delete(d.id);
        if (d.error) reject(new Error(JSON.stringify(d.error)));
        else resolve(d.result);
      }
    };

    for (let i = 0; i < 60; i++) {
      const res = await cdpSend("Runtime.evaluate", {
        expression: "Boolean(window.__FISH_DRAGON_API__)",
        returnByValue: true
      });
      if (res.result?.value) break;
      await new Promise(r => setTimeout(r, 100));
    }

    const dt = 1.0 / FPS;
    let lastPct = -1;

    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f * dt;
      const expr = `(() => { window.__FISH_DRAGON_API__.renderAt(${t.toFixed(6)}, ${dt.toFixed(8)}); return window.__FISH_DRAGON_API__.grabJpeg(0.95); })()`;
      const res = await cdpSend("Runtime.evaluate", { expression: expr, returnByValue: true });
      const dataUrl = res.result?.value;
      if (!dataUrl || !dataUrl.startsWith("data:image/jpeg;base64,")) {
        throw new Error(`第 ${f} 帧导出异常`);
      }
      const jpgBuf = Buffer.from(dataUrl.slice(23), "base64");
      if (!ffProc.stdin.write(jpgBuf)) {
        await new Promise(resolve => ffProc.stdin.once("drain", resolve));
      }

      const pct = Math.floor(((f + 1) / TOTAL_FRAMES) * 10);
      if (pct > lastPct) {
        lastPct = pct;
        const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
        console.log(`  [${label}] ${pct * 10}% (${f + 1}/${TOTAL_FRAMES}) · ${elapsed}s`);
      }
    }

    ffProc.stdin.end();
    const exitCode = await new Promise(resolve => ffProc.on("close", resolve));
    if (exitCode !== 0) {
      throw new Error(`FFmpeg 编码失败 (code=${exitCode}): ${ffStderr}`);
    }
    const sizeMB = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
    const totalSec = ((Date.now() - tStart) / 1000).toFixed(1);
    console.log(`=== 完成 [${label}]: ${outFile} (${sizeMB} MB, 用时 ${totalSec}s) ===`);
  } finally {
    try { ws?.close(); } catch {}
    edgeProc.kill();
    server.close();
    await new Promise(r => setTimeout(r, 300));
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  if (!fs.existsSync(AUDIO_PATH)) {
    throw new Error(`缺少同步配乐文件 ${AUDIO_PATH}，请先运行 make_audio.py`);
  }
  const mode = process.argv[2] || "all";
  if (mode === "all" || mode === "vertical") {
    await renderOneVariant({
      width: 1080,
      height: 1920,
      outFile: path.join(__dirname, "2027跨年_青玉案一夜鱼龙舞_抖音竖屏版.mp4"),
      label: "抖音9:16竖屏"
    });
  }
  if (mode === "all" || mode === "landscape") {
    await renderOneVariant({
      width: 1920,
      height: 1080,
      outFile: path.join(__dirname, "2027跨年_青玉案一夜鱼龙舞_电影横屏版.mp4"),
      label: "电影16:9横屏"
    });
  }
}

main().catch(err => {
  console.error("RENDER_ERROR:", err);
  process.exit(1);
});
