// Render the exact timeline at fixed 30fps using headless Edge + WebCodecs VideoEncoder.
// Works natively on Node 22+ with system Microsoft Edge (no external npm packages required).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), os = require('node:os')
const { spawn, execFileSync } = require('node:child_process')
process.chdir(__dirname)

const ff = '../wan_test/lib/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'
const cut = require('./cut.cjs')
const fps = 30, frames = fps * cut.duration
const raw = 'checks/film.h264', sound = 'festival-96s.wav'
fs.mkdirSync('checks', { recursive: true })

function findEdge() {
  const candidates = [
    process.env.EDGE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  ].filter(Boolean)
  for (const p of candidates) if (fs.existsSync(p)) return p
  throw Error('Microsoft Edge or Chrome not found')
}

async function waitJson(url, timeoutMs = 15000) {
  const end = Date.now() + timeoutMs
  while (Date.now() < end) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch {}
    await new Promise(r => setTimeout(r, 150))
  }
  throw Error('Timed out waiting for ' + url)
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.id = 0
    this.pending = new Map()
    this.listeners = new Map()
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true })
      this.ws.addEventListener('error', reject, { once: true })
    })
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data)
      if (msg.id) {
        const p = this.pending.get(msg.id)
        if (!p) return
        this.pending.delete(msg.id)
        if (msg.error) p.reject(new Error(msg.error.message))
        else p.resolve(msg.result)
      } else if (msg.method) {
        for (const fn of (this.listeners.get(msg.method) || [])) fn(msg.params)
      }
    })
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, [])
    this.listeners.get(method).push(fn)
  }
  send(method, params = {}) {
    const id = ++this.id
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) {
      const desc = r.exceptionDetails.exception?.description || r.exceptionDetails.text
      throw new Error('Page eval failed: ' + desc)
    }
    return r.result?.value
  }
  close() { try { this.ws.close() } catch {} }
}

async function render() {
  const outStream = fs.createWriteStream(raw)
  let totalBytes = 0
  const htmlBuf = fs.readFileSync('index.html')

  const server = http.createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/chunk') {
      const parts = []
      req.on('data', d => parts.push(d))
      req.on('end', () => {
        const buf = Buffer.concat(parts)
        totalBytes += buf.length
        outStream.write(buf, () => { res.writeHead(204); res.end() })
      })
      return
    }
    if (req.url.startsWith('/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': htmlBuf.length })
      res.end(htmlBuf)
      return
    }
    res.writeHead(404); res.end()
  })
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  const port = server.address().port
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'starlit-edge-'))
  const debugPort = 9222 + Math.floor(Math.random() * 500)

  const edge = spawn(findEdge(), [
    '--headless=new',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userData}`,
    '--window-size=1920,1080',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-angle=d3d11',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank'
  ], { stdio: 'ignore' })

  let cdp
  try {
    const targets = await waitJson(`http://127.0.0.1:${debugPort}/json/list`)
    const pageTarget = targets.find(t => t.type === 'page') || targets[0]
    cdp = new CDP(pageTarget.webSocketDebuggerUrl)
    await cdp.ready

    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    cdp.on('Runtime.exceptionThrown', p => console.error('PAGE ERR:', p.exceptionDetails?.exception?.description || p.exceptionDetails?.text))
    cdp.on('Runtime.consoleAPICalled', p => {
      if (p.type === 'error') console.error('CONSOLE ERR:', p.args.map(a => a.value || a.description).join(' '))
    })

    await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `window.shots=[];const _origCE=document.createElement.bind(document);document.createElement=function(n,...r){let e=_origCE(n,...r);if(n==='video')window.shots.push(e);return e;};`
    })

    const loadDone = new Promise(r => cdp.on('Page.loadEventFired', r))
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?film` })
    await loadDone

    const meta = await cdp.eval(`(async () => {
      const deadline = Date.now() + 30000;
      const start = document.querySelector('video');
      while (Date.now() < deadline) {
        if (start && start.readyState >= 2 && window.shots.length === 3 && window.shots.every(v => v.readyState >= 2)) break;
        await new Promise(r => setTimeout(r, 100));
      }
      if (!start || start.readyState < 2 || window.shots.length !== 3 || !window.shots.every(v => v.readyState >= 2)) {
        throw new Error('Videos did not reach readyState>=2: start=' + start?.readyState + ' shots=' + window.shots.map(v => v.readyState));
      }
      document.querySelector('#begin').click();
      await new Promise(r => setTimeout(r, 80));
      document.querySelector('#toggle').click();
      const canvas = document.querySelector('canvas');
      return { w: canvas.width, h: canvas.height, startDur: start.duration, shotDurs: window.shots.map(v => v.duration) };
    })()`)
    console.log('Initialized:', JSON.stringify(meta))

    await cdp.eval(`(() => {
      const fps = ${fps}, cut = ${JSON.stringify(cut)};
      const canvas = document.querySelector('canvas'), slider = document.querySelector('#scrub'), start = document.querySelector('video');
      const [down, hand, people] = window.shots;
      const buf = document.createElement('canvas'); buf.width = 1920; buf.height = 1080;
      const ctx = buf.getContext('2d', { alpha: false });
      const S = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

      let queue = [], packet = [], bytes = 0, fail = null;
      function save() {
        if (!bytes) return;
        const out = new Uint8Array(bytes);
        let at = 0;
        for (const item of packet) { out.set(item, at); at += item.length; }
        queue.push(fetch('/chunk', { method: 'POST', body: out }));
        packet = []; bytes = 0;
      }
      const enc = new VideoEncoder({
        output: chunk => {
          const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
          packet.push(data); bytes += data.length;
          if (bytes >= 1048576) save();
        },
        error: e => { fail = e.message; }
      });
      enc.configure({ codec: 'avc1.640029', width: 1920, height: 1080, framerate: fps, bitrate: 22000000, avc: { format: 'annexb' }, latencyMode: 'realtime' });

      async function seek(v, s) {
        const clamped = Math.max(0.001, Math.min(v.duration - 0.042, s));
        if (!v.seeking && Math.abs(v.currentTime - clamped) < 0.0004) return;
        const ready = new Promise(resolve => {
          const done = () => resolve();
          v.addEventListener('seeked', done, { once: true });
        });
        v.currentTime = clamped;
        await ready;
      }

      window.frameRange = async (first, last) => {
        for (let i = first; i < last; i++) {
          if (fail) throw Error(fail);
          const time = i / fps, t = time + cut.trim;
          let source = canvas;
          if (time < cut.intro) {
            await seek(start, time + cut.sourceIn);
            slider.value = time; slider.dispatchEvent(new Event('input'));
            const blend = S(cut.intro - 0.28, cut.intro, time);
            if (blend > 0.001) {
              ctx.drawImage(canvas, 0, 0, 1920, 1080);
              ctx.save();
              ctx.globalAlpha = 1 - blend;
              const sc = 1 + 0.055 * blend, dw = 1920 * sc, dh = 1080 * sc;
              ctx.drawImage(start, (1920 - dw) * 0.5, (1080 - dh) * 0.5, dw, dh);
              ctx.restore();
            } else {
              ctx.drawImage(start, 0, 0, 1920, 1080);
            }
            source = buf;
          } else {
            if (t >= 30.9 && t < 33.48) await seek(down, (t - 30.9) / 2.58 * (down.duration - 0.042));
            else if (t >= 53.68 && t < 62.24) await seek(hand, (t - 53.68) / 8.56 * (hand.duration - 0.042));
            if (t >= 33.08 && (t < 54.22 || t >= 61.74)) {
              const span = people.duration - 0.042;
              await seek(people, ((Math.max(0, t - 33.08) * 0.85) % span) + 0.001);
            }
            slider.value = time; slider.dispatchEvent(new Event('input'));
          }
          const alpha = +document.querySelector('#whisper').style.opacity;
          if (alpha > 0.001) {
            if (source === canvas) ctx.drawImage(canvas, 0, 0, 1920, 1080);
            ctx.save();
            ctx.font = '40px SimSun,serif';
            ctx.letterSpacing = '5px';
            ctx.fillStyle = '#fff9ec';
            ctx.textAlign = 'center';
            ctx.globalAlpha = alpha;
            ctx.shadowBlur = 9;
            ctx.shadowColor = '#000';
            ctx.fillText(document.querySelector('#whisper').textContent, 960, 1016);
            ctx.restore();
            source = buf;
          }
          const fr = new VideoFrame(source, { timestamp: Math.round(i * 1000000 / fps), duration: Math.round(1000000 / fps) });
          enc.encode(fr, { keyFrame: i % 60 === 0 });
          fr.close();
          if (enc.encodeQueueSize > 5) await new Promise(resolve => enc.addEventListener('dequeue', resolve, { once: true }));
          if (queue.length > 3) { await Promise.all(queue); queue = []; }
        }
      };
      window.finish = async () => {
        await enc.flush(); save(); await Promise.all(queue); enc.close();
        if (fail) throw Error(fail);
      };
    })()`)

    for (let n = 0; n < frames; n += 90) {
      const end = Math.min(frames, n + 90)
      await cdp.eval(`window.frameRange(${n}, ${end})`)
      console.log(`${(end / fps).toFixed(1)}s / ${cut.duration}s  h264=${(totalBytes / 1048576).toFixed(2)} MB`)
    }
    await cdp.eval('window.finish()')
  } finally {
    if (cdp) cdp.close()
    try { edge.kill() } catch {}
    server.close()
    await new Promise(r => outStream.end(r))
    try { fs.rmSync(userData, { recursive: true, force: true }) } catch {}
  }

  execFileSync(ff, [
    '-v', 'error', '-y', '-framerate', '30', '-i', raw, '-i', sound,
    '-c:v', 'copy', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart',
    '-t', String(cut.duration), 'starlit-wishes-96s.mp4'
  ], { stdio: 'inherit' })
  console.log('Done:', 'starlit-wishes-96s.mp4', (fs.statSync('starlit-wishes-96s.mp4').size / 1048576).toFixed(2), 'MB')
}

render().catch(e => { console.error(e); process.exitCode = 1 })
