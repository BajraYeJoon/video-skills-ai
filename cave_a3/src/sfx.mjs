
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "script.json"), "utf8"));
const OUT = path.join(ROOT, "out", "sfx");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const UA = { "user-agent": "stickman-video-director/1.0 (cave-a3 project)" };
const QUERIES = {
  wind: ["cave wind", "wind ambience", "wind"],
  scratch: ["pencil drawing", "writing chalk", "charcoal drawing", "sketch pencil"],
  whoosh: ["fire whoosh", "flame whoosh", "whoosh"],
  crackle: ["campfire crackling", "fire crackling", "campfire"],
  spear: ["wood impact", "wooden clatter", "stick drop", "wood knock"],
  murmur: ["crowd murmur", "crowd talking", "people talking"],
  drum: ["low drum hit", "kick drum", "drum hit", "taiko drum"]
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function api(q, cc0) {
  const url = "https://api.openverse.org/v1/audio/?q=" + encodeURIComponent(q) +
    "&page_size=12&mature=false" + (cc0 ? "&license=cc0" : "");
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: UA });
    if (res.status === 429) { await sleep(2500 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error("openverse " + res.status);
    return (await res.json()).results || [];
  }
  return [];
}

function score(r, q) {
  const t = ((r.title || "") + " " + (r.tags || []).map(x => x.name).join(" ")).toLowerCase();
  let s = 0;
  for (const w of q.toLowerCase().split(/\s+/)) if (t.includes(w)) s += 2;
  if (r.license === "cc0") s += 1;
  s += Math.min(3, (r.filesize || 0) / 400000);
  return s;
}

async function download(r, id) {
  const ext = (r.filetype || "mp3").toLowerCase();
  const dest = path.join(OUT, id + "." + ext);
  const res = await fetch(r.url, { headers: UA });
  if (!res.ok) throw new Error("download " + res.status);
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length < 4000) throw new Error("too small");
  fs.writeFileSync(dest, buf);
  return { file: dest, bytes: buf.length };
}

const used = new Set();
const manifest = [];
for (const cue of cfg.sfx) {
  const queries = QUERIES[cue.id] || [cue.q];
  let chosen = null, got = null;
  outer:
  for (const cc0 of [true, false]) {
    for (const q of queries) {
      const results = (await api(q, cc0)).slice().sort((a, b) => score(b, q) - score(a, q));
      for (const r of results) {
        if (!r.url || used.has(r.id)) continue;
        if (!["mp3", "ogg", "wav", "flac", "m4a"].includes((r.filetype || "").toLowerCase())) continue;
        try {
          got = await download(r, cue.id);
          chosen = r;
          used.add(r.id);
          break outer;
        } catch (e) { console.warn("skip", cue.id, r.title, e.message); }
      }
      await sleep(400);
    }
  }
  if (!chosen) throw new Error("no sfx for " + cue.id);
  manifest.push({
    id: cue.id, query: cue.q, start: cue.start, gain: cue.gain,
    title: chosen.title, creator: chosen.creator, license: chosen.license,
    license_url: chosen.license_url, source: chosen.foreign_landing_url,
    file: path.relative(ROOT, got.file), bytes: got.bytes
  });
  console.log("sfx", cue.id, "<-", chosen.title, "(" + chosen.license + ")");
}

fs.writeFileSync(path.join(ROOT, "out", "sfx_manifest.json"), JSON.stringify(manifest, null, 2));
let md = "# SFX — One Skill\n\nEvery cue was fetched live from the Openverse audio API (one distinct recording per beat).\n\n| Cue | Track | Creator | License | Source |\n|---|---|---|---|---|\n";
for (const m of manifest) md += "| " + m.id + " | " + m.title.replace(/\|/g, "/") + " | " + (m.creator || "-") + " | " + m.license + " | " + m.source + " |\n";
fs.writeFileSync(path.join(ROOT, "out", "SFX_LICENSES.md"), md);
console.log("manifest ok");
