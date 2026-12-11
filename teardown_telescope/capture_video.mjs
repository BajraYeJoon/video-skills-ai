// Capture teardown_lock.html frames via window.SIM.render(t) -> ffmpeg pipe.
// Env: DUR_S, FPS, HTML (built page path), OUT_MP4
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HTML_DIR = process.env.HTML_DIR || path.join(HERE, '..', 'teardown-out', 'dist');
const HTML_FILE = process.env.HTML_FILE || 'teardown_lock.html';
const DUR = parseFloat(process.env.DURATION_S || '77');
const FPS = parseInt(process.env.FPS || '30', 10);
const OUT = process.env.OUT_MP4 || 'lock_teardown_silent.mp4';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = http.createServer((req, res) => {
  const p = path.join(HTML_DIR, decodeURIComponent(req.url.split('?')[0]));
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 300)));
page.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 250)); });
await page.goto('http://localhost:' + port + '/' + HTML_FILE + '?capture');
await page.waitForFunction(() => window.SIM && window.SIM.render, null, { timeout: 120000, polling: 300 });
const canvas = await page.$('canvas');
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const total = Math.round(DUR * FPS);
const T0 = Date.now();
for (let f = 0; f < total; f++) {
  const t = f / FPS;
  await page.evaluate((tt) => window.SIM.render(tt), t);
  const buf = await canvas.screenshot({ type: 'png' });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log('frame ' + f + '/' + total + ' ' + ((Date.now() - T0) / (f + 1)).toFixed(0) + ' ms/frame');
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
console.log('wrote', OUT);
await browser.close();
server.close();