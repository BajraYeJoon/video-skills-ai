// Frame capture: anatomy lock page pose(t) -> PNG frames piped to ffmpeg.
// Env: DURATION_S (default 77), FPS (default 30)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const DUR = parseFloat(process.env.DURATION_S || '77');
const FPS = parseInt(process.env.FPS || '30', 10);
const OUT = process.env.OUT_MP4 || 'lock_silent.mp4';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
await page.goto('http://localhost:' + port + '/lock-light.html?t=0');
await page.waitForFunction(() => window.poseLock, null, { timeout: 60000, polling: 300 });
const el = await page.$('.iso-stage');
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const total = Math.round(DUR * FPS);
const T0 = Date.now();
for (let f = 0; f < total; f++) {
  const t = f / FPS;
  await page.evaluate((tt) => window.poseLock(tt), t);
  const buf = await el.screenshot({ type: 'png' });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log('frame ' + f + '/' + total + ' ' + ((Date.now() - T0) / (f + 1)).toFixed(0) + ' ms/frame');
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
console.log('wrote', OUT);
await browser.close();
server.close();