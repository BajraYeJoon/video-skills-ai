
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "script.json"), "utf8"));
const OUT = path.join(ROOT, "out");
const CLIPS = path.join(ROOT, "clips");
const PY = process.env.PYTHON || "python3";

function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.status !== 0) throw new Error(cmd + " failed (" + r.status + ")");
}
function probe(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return parseFloat(r.stdout.trim());
}

fs.mkdirSync(OUT, { recursive: true });

const clipFile = (id) => {
  for (const ext of ["mp4", "mov", "webm", "mkv"]) {
    const f = path.join(CLIPS, id + "." + ext);
    if (fs.existsSync(f)) return f;
  }
  throw new Error("missing clip for " + id + " in " + CLIPS);
};

// Flow renders a torn cream deckle frame around the picture. With the 1280x720
// source this is at most ~34 px per side, so crop it off before the upscale
// while keeping the 16:9 ratio exactly (1184 / 666).
const DECKLE = process.env.DECKLE_CROP || "1184:666:48:27";
const starts = (process.env.CLIP_START || "0,0,0").split(",").map(Number);
const beats = cfg.scenes.map((s, i) => ({
  id: s.id, start: s.start, len: s.end - s.start, src: clipFile(s.id), offset: starts[i] || 0
}));

if (cfg.scenes.some(s => !fs.existsSync(path.join(OUT, "vo_" + s.id + ".mp3")))) {
  run(PY, [path.join(ROOT, "src", "tts.py")]);
}
if (!fs.existsSync(path.join(OUT, "sfx_manifest.json"))) run("node", [path.join(ROOT, "src", "sfx.mjs")]);
run(PY, [path.join(ROOT, "src", "make_ass.py")]);

const W = cfg.width, H = cfg.height, FPS = cfg.fps;

// ---- pass 1: picture ----
const vf = [];
beats.forEach((b, i) => {
  vf.push(
    "[" + i + ":v]fps=" + FPS + ",crop=" + DECKLE + ",scale=" + W + ":" + H + ":flags=lanczos," +
    "setsar=1,trim=start=" + b.offset + ":duration=" + b.len.toFixed(3) +
    ",setpts=PTS-STARTPTS,format=yuv420p[v" + i + "]"
  );
});
vf.push(beats.map((_, i) => "[v" + i + "]").join("") + "concat=n=" + beats.length + ":v=1:a=0[vc]");
vf.push("[vc]eq=contrast=1.02:saturation=1.02,subtitles=" + path.join(OUT, "captions.ass") + "[vout]");

const vIn = [];
for (const b of beats) vIn.push("-i", b.src);
const picture = path.join(OUT, "picture.mp4");
run("ffmpeg", ["-y", "-v", "error", ...vIn, "-filter_complex", vf.join(";"), "-map", "[vout]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
  "-r", String(FPS), "-t", String(cfg.duration), picture]);

// ---- pass 2: audio ----
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "sfx_manifest.json"), "utf8"));
const manifestById = new Map(manifest.map(m => [m.id, m]));
// Cue placement is authored in script.json; the manifest only supplies file paths.
const sfx = cfg.sfx.map(cue => {
  const found = manifestById.get(cue.id);
  if (!found) throw new Error("no downloaded sfx for " + cue.id);
  return { ...cue, file: found.file };
});
const sfxMax = { wind: 24.0, scratch: 2.4, whoosh: 1.3, crackle: 12.0, spear: 1.4, murmur: 3.4, drum: 2.0 };
const aIn = [], af = [];
let idx = 0;
for (const sc of cfg.scenes) {
  const f = path.join(OUT, "vo_" + sc.id + ".mp3");
  if (!fs.existsSync(f)) throw new Error("missing " + f);
  aIn.push("-i", f);
  const ms = Math.round((sc.start + 0.35) * 1000);
  af.push("[" + idx + ":a]aresample=48000,adelay=" + ms + "|" + ms + ",volume=1.0[a" + idx + "]");
  idx++;
}
for (const m of sfx) {
  const f = path.join(ROOT, m.file);
  if (!fs.existsSync(f)) throw new Error("missing " + f);
  const dur = Math.min(probe(f), sfxMax[m.id] || 2.5);
  aIn.push("-i", f);
  const ms = Math.round(m.start * 1000);
  af.push("[" + idx + ":a]aresample=48000,atrim=0:" + dur.toFixed(2) + ",asetpts=N/SR/TB," +
    "afade=t=in:st=0:d=0.08,afade=t=out:st=" + Math.max(0, dur - 0.3).toFixed(2) + ":d=0.3," +
    "adelay=" + ms + "|" + ms + ",volume=" + m.gain + "[a" + idx + "]");
  idx++;
}
const mixInputs = Array.from({ length: idx }, (_, i) => "[a" + i + "]").join("");
const agraph = af.join(";") + ";" + mixInputs +
  "amix=inputs=" + idx + ":normalize=0:dropout_transition=0,alimiter=limit=0.92,loudnorm=I=-16:TP=-1.5:LRA=11[aout]";
const mix = path.join(OUT, "mix.wav");
run("ffmpeg", ["-y", "-v", "error", ...aIn, "-filter_complex", agraph, "-map", "[aout]",
  "-ar", "48000", "-ac", "2", "-t", String(cfg.duration), mix]);

// ---- pass 3: mux ----
const final = path.join(OUT, "one_skill_flow.mp4");
run("ffmpeg", ["-y", "-v", "error", "-i", picture, "-i", mix,
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
  "-shortest", "-movflags", "+faststart", final]);

console.log("FINAL", final, fs.statSync(final).size, "bytes");
