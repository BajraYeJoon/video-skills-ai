# Rendering: GitHub Actions vs Cloudflare vs local (and Blender MCP)

For a low-end laptop, the rule is simple: **anything per-frame-heavy runs in CI.**

| Option | Blender 3D? | Kokoro TTS? | Real SFX assembly? | Verdict |
|---|---|---|---|---|
| **GitHub Actions** (`ubuntu-latest`) | ✅ `apt install blender` + `xvfb-run blender -b -P scene.py -a` | ✅ pip `kokoro` + espeak-ng | ✅ numpy/soundfile, reads committed `audio/sfx_src/` | **Use this.** Free tier, proven in this repo (penny-fall, zach, meteor workflows). 120-min job cap is plenty for 720 Eevee frames at 720×1280/32 samples. |
| **Cloudflare Workers** | ❌ No GPU, no Blender/ffmpeg binaries, CPU-time & memory caps | ❌ Model won't fit/edge CPU limits | ⚠️ trivial, but pointless without the render | Good for *hosting* (a download mirror, R2 for finished MP4s). Wrong tool for rendering. |
| **Cloudflare Containers / Browser Rendering** | ⚠️ CPU containers exist but no GPU; Blender CPU-Eevee would be slower than GH runners and billed | ⚠️ | ⚠️ | Only if you need always-on hosting; still not a GPU render farm. |
| **Local laptop** | ⚠️ Minutes/frame in Cycles; Eevee 720p still minutes for 720 frames | ⚠️ needs Python ≥3.10,<3.13 + espeak-ng | ✅ fast (files are local) | Stills/preview only (`blender -b … -f 460`). Never full video. |

## Blender MCP — how to use it when you have it

Trending repo researched: `ahujasid/mcp-for-blender` (formerly
`blender-mcp`, 28.6k★, MIT) — https://github.com/ahujasid/mcp-for-blender.
No Blender MCP server was attached to this session, so the 3D scene is a
deterministic `bpy` script instead of driven live — deliberate, because the
script *is* the reproducible artifact (verified locally: Blender 4.5.9 LTS).

1. Install Blender locally (only for interactive tweaks — still render in CI)
   plus that MCP addon (`addon.py` from the repo above).
2. Run `blender/door_pun_scene.py` (scripting tab or `-P`) so the scene exists
   in the MCP session.
3. Ask the MCP client to adjust named objects — `DoorHinge`, `Character`,
   `HeadPivot`, `ShoulderR/L`, `JarPivot`, `Camera` — e.g. "swing DoorHinge
   −105° at frame 450" (already keyframed that way in the script).
4. Port any accepted tweak back into `door_pun_scene.py` keyframes and commit;
   CI re-renders from the script. Never ship a `.blend` edited only in the GUI
   — it won't reproduce on the runner.

## CI render recipe (what the workflow does)

3D (the only path): script reads `RES_X/RES_Y/FRAME_END/SAMPLES/OUTPUT_DIR`
env → Eevee PNG sequence `frames/frame_%04d.png` → ffmpeg `-framerate 24` →
scale 1080×1920 → `audio/mix.sh`. Run `mode: stills` (frame 110) before any
full 3D render.

Audio: Kokoro (`audio/tts_kokoro.py`, voice/speed from `script.json`,
per-line placement on the beat timeline, overflow = hard CI failure) +
REAL recorded CC0/public-domain SFX (`audio/assemble_real_sfx.py` places the
files in `audio/sfx_src/` — door creak/swing, knob/lock rattles, knock,
wood thuds, spring sag, bell chime; sources + licences in `../SOURCES.md`,
`audio/fetch_real_sfx.sh` re-downloads them) → sidechain duck + loudnorm
−14 LUFS in `audio/mix.sh`.
