
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "script.json"), "utf8"));
const OUT = path.join(ROOT, "out");
const PY = process.env.PYTHON || "python3";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", ...opts });
  if (r.status !== 0) throw new Error(cmd + " failed (" + r.status + ")");
}
function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("ffprobe failed: " + file);
  return parseFloat(r.stdout.trim());
}

fs.mkdirSync(OUT, { recursive: true });

// 1. narration
run(PY, [path.join(ROOT, "src", "tts.py")]);

// 2. sound effects
run("node", [path.join(ROOT, "src", "sfx.mjs")]);

// 3. frames must already exist (render step is separate so it can fail fast)
const frames = fs.readdirSync(path.join(OUT, "frames")).filter(f => f.endsWith(".png"));
const need = Math.round(cfg.duration * cfg.fps);
if (frames.length !== need) throw new Error("frames " + frames.length + " != " + need);

// 4. captions
run(PY, [path.join(ROOT, "src", "make_ass.py")]);

// 5. audio graph
const sfx = JSON.parse(fs.readFileSync(path.join(OUT, "sfx_manifest.json"), "utf8"));
const sfxLen = { wind: 10.0, scratch: 2.7, whoosh: 1.3, crackle: 6.3, spear: 1.2, murmur: 3.4, drum: 2.0 };

const inputs = [
  "-framerate", String(cfg.fps), "-i", path.join(OUT, "frames", "f_%05d.png"),
];
const filters = [];
let idx = 1;

for (const sc of cfg.scenes) {
  const f = path.join(OUT, "vo_" + sc.id + ".mp3");
  if (!fs.existsSync(f)) throw new Error("missing " + f);
  inputs.push("-i", f);
  const ms = Math.round((sc.start + 0.14) * 1000);
  filters.push("[" + idx + ":a]aresample=48000,adelay=" + ms + "|" + ms + ",volume=1.0[a" + idx + "]");
  idx++;
}

for (const m of sfx) {
  const f = path.join(ROOT, m.file);
  if (!fs.existsSync(f)) throw new Error("missing " + f);
  const dur = Math.min(probe(f), sfxLen[m.id] || 2.5);
  inputs.push("-i", f);
  const ms = Math.round(m.start * 1000);
  filters.push("[" + idx + ":a]aresample=48000,atrim=0:" + dur.toFixed(2) + ",asetpts=N/SR/TB,afade=t=out:st=" + Math.max(0, dur - 0.25).toFixed(2) + ":d=0.25,adelay=" + ms + "|" + ms + ",volume=" + m.gain + "[a" + idx + "]");
  idx++;
}

const mixIn = Array.from({ length: idx - 1 }, (_, i) => "[a" + (i + 1) + "]").join("");
const graph = filters.join(";") + ";" + mixIn + "amix=inputs=" + (idx - 1) + ":normalize=0:dropout_transition=0,alimiter=limit=0.92,loudnorm=I=-16:TP=-1.5:LRA=11[aout]";

const silent = path.join(OUT, "mix.wav");
run("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", graph, "-map", "[aout]", "-ar", "48000", "-ac", "2", "-t", String(cfg.duration), silent]);

// 6. picture + captions + grain
const final = path.join(OUT, "one_skill_final.mp4");
const vf = "noise=alls=5:allf=t+u,eq=contrast=1.03:saturation=0.98,subtitles=" +
  path.join(OUT, "captions.ass") + ",format=yuv420p";

run("ffmpeg", ["-y", "-v", "error",
  "-framerate", String(cfg.fps), "-i", path.join(OUT, "frames", "f_%05d.png"),
  "-i", silent,
  "-vf", vf,
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
  "-t", String(cfg.duration), "-movflags", "+faststart",
  final
]);

console.log("FINAL", final, fs.statSync(final).size, "bytes");
