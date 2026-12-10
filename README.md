# video-ai — "How do you open a locked door?" (It's ajar.)

A **30-second, 9:16, 3D pun Short** made in Blender — no 2D, no hand-drawn
cut. One heavy render path, run on GitHub Actions (never the laptop):

| Cut | Engine | Notes |
|---|---|---|
| **3D Blender** (`blender/door_pun_scene.py`) | Eevee, hinged door, big-head character with a shaped face (nose, mouth, brows, ears, thumbs), dressed room set, warm doorway glow on the swing, slow push-in | **The only cut.** 720 frames @24fps, rendered in CI |

Same `script.json` beats/captions, Kokoro male voiceover (`am_adam`, natural
speed 1.0 — not sped-up robot voice), and **real recorded CC0/public-domain
SFX** (`audio/sfx_src/` — see [`SOURCES.md`](SOURCES.md)); nothing is
synthesized. Heavy renders run on GitHub Actions; a local still check with
the device's Blender is documented below.

## The joke (30s)

0.15s hook "How do you open a locked door… without the key?" → push harder
(myth) → BUT this door is just stubborn → pull/push/knock ×3 → begging
("open sesame, buddy") → **WAIT… it's not locked?!** → it swings wide →
**"IT WAS AJAR."** (jar prop, sting) → payoff "Some doors aren't locked.
They're just ajar." → follow cue. Captions (1–3 words) carry it on mute.

## Render it (GitHub Actions — the whole point)

This folder is a **self-contained repo root** (its own `.github/workflows/`).
`BajraYeJoon/video-skills-ai` is empty, so pushing this folder makes it the
repo root:

```bash
cd video-ai
git init -b main && git add -A && git commit -m "door-pun 3D short (CI-rendered, real CC0 SFX)"
git remote add origin git@github.com:BajraYeJoon/video-skills-ai.git
git push -u origin main
```

Then on GitHub: **Actions → "Render door-pun Short — Blender 3D heavy"**,
Run workflow with `mode: stills` first (frame 110 framing check, artifact
`door-pun-3d-frames-check`), then `mode: video` at 720×1280 (or 1080×1920)
→ artifact `door-pun-3d-1080x1920` (30-day retention) → upload to YouTube
Shorts / Reels.

## Voice + sound (no API keys, no copyrighted audio, nothing synthesized)

- **VO:** Kokoro-82M, voice `am_adam` (male; alternatives in the workflow
  dropdown: `am_michael`, `am_onxy`, `am_eric`), speed from `script.json`.
  Natural phrasing/contractions in the script — edit `script.json` to change
  either; CI fails loudly if a line overflows its beat.
- **SFX:** REAL recordings, CC0/public-domain, downloaded from OpenGameArt
  packs + Wikimedia Commons (`audio/sfx_src/`, full URLs + licences in
  [`SOURCES.md`](SOURCES.md)). `audio/assemble_real_sfx.py` only places/trims/
  gains them on the beat grid; `bash audio/fetch_real_sfx.sh` re-downloads
  them. `audio/mix.sh` sidechain-ducks the bed under the voice and loudnorms
  to −14 LUFS.
- If you want a trending song: add it in the YouTube/Reels editor over the
  silent artifact (`*_silent.mp4`) — CC0 audio can't be copyright-claimed.

## Edit

- Script/timing/voice: `script.json` (keep each line ≲2.6 words/sec at speed 1.0).
- 3D poses/framing/characters: `blender/door_pun_scene.py` (frame numbers documented at top).
- Local check (cheap, stills only) with the device's Blender:
  `RES_X=360 RES_Y=640 SAMPLES=16 OUTPUT_DIR=frames blender -b --factory-startup -noaudio -P blender/door_pun_scene.py -o frames/frame_ -f 460`
  (460 = door swung open; try 110 = mid-push, 540 = facepalm).

## About Blender MCP / Cloudflare (honest version)

- **Blender MCP (trending repo researched):** `ahujasid/mcp-for-blender`
  (28.6k★, MIT) — no MCP server was attached to this session, so the scene is
  a deterministic `bpy` script, verified locally with Blender 4.5.9 LTS.
  Install that addon in Blender if you want live MCP tweaking; port accepted
  tweaks back into the script. See `docs/rendering.md`.
- **3D characters:** going procedural keeps CI reproducible with zero asset
  downloads; CC0 rigged packs (Quaternius, Vuena) that can replace the figure
  are listed in `SOURCES.md`.
- **Cloudflare Workers:** can't run Blender/GPU renders (Workers are JS/edge,
  CPU-time-capped, no GPU, no ffmpeg/Blender binaries). Fine for hosting this
  page or a download mirror; **GitHub Actions is the right heavy-render host**
  (free tier, `xvfb-run blender -b` already proven in this repo). See
  `docs/rendering.md` for the comparison.

## Files

```
script.json                  beats + voice + timing (single source of truth)
blender/door_pun_scene.py    3D cut (Eevee, 720f @24fps, hinged door)
audio/tts_kokoro.py          Kokoro VO (CI)
audio/assemble_real_sfx.py   places REAL recorded CC0 SFX on the beat grid
audio/fetch_real_sfx.sh      re-downloads every recording (direct CC0 links)
audio/sfx_src/               the recorded files (see SOURCES.md)
audio/mix.sh                 ducking mix + loudnorm -14 LUFS
.github/workflows/           render-door-3d.yml (heavy, the only path)
docs/rendering.md            GitHub vs Cloudflare vs local, Blender MCP notes
SOURCES.md                   every sound/model source URL + licence
```
