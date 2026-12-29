// Pakai: node render3d.cjs timeline.json out.mp4 audio.wav style W H FPS
const { chromium } = require('playwright-core'); const { spawn } = require('child_process'); const fs = require('fs'); const http = require('http'); const path = require('path');
const [, , tlPath, outPath, wav, style = 'smooth', W = '720', H = '1280', FPS = '30'] = process.argv;
const root = __dirname, mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', e => console.log('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
  await p.goto(`http://127.0.0.1:${port}/render.html`);
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  await p.waitForFunction(() => typeof window.init === 'function', null, { timeout: 60000 });
  await p.evaluate(([t, s, c, w, h, f]) => window.init(t, s, c, w, h, f), [tl, style, tl.cfg, +W, +H, +FPS]);
  const total = await p.evaluate(() => window.total), n = Math.ceil(total * +FPS);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outPath], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < n; f++) {
    const b64 = await p.evaluate(i => window.frame(i), f);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 60 === 0) console.log(`frame ${f}/${n} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log(`done ${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await b.close(); srv.close();
})().catch(e => { console.error('RENDER FAILED', e); process.exit(1); });
