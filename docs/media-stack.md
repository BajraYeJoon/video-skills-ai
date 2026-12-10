# Media Stack Guide (video-ai)

Decisions locked 2026-12-10. Use this stack for all future iterations.

## 1. SFX: Openverse Audio API (LOCKED IN — primary sound source)
- Endpoint: `https://api.openverse.org/v1/audio/?q=<query>&license=cc0&page_size=5`
- No API key needed (anonymous rate limits fine for our volume).
- Header: `User-Agent: qurious-media-test/1.0`
- Results are real recordings (Freesound CDN mp3 previews) — natural, not synthesized.
- Always filter `license=cc0` for monetization safety. Keep title+creator+license in a credits JSON next to downloads.
- Skills: `foley` (find/place/listen loop) + `earshot-sfx` (Openverse + Earshot + Real SFX mixing, LUFS report).
- Workflow: `media-test.yml` job `openverse-sfx` fetches dog bark / door slam / whoosh / birds samples.

## 2. HyperFrames (heygen-com/hyperframes, open source, free)
What it does: renders HTML/CSS/JS compositions to MP4 frame-by-frame in headless Chrome.
- Use it for: title cards, kinetic type, captions, chart overlays, slideshow promos, DOM/CSS motion design.
- Our three.js scenes can be embedded/ported (skill: remotion-to-hyperframes covers three.js → HyperFrames).
- Runs free on GitHub Actions (public repo) and locally. No per-render fee.
- Skills installed: hyperframes, hyperframes-cli, hyperframes-registry, media-use, slideshow, style-sampling, reverse-any-video, figma, remotion-to-hyperframes.

## 3. Voice stack ranking (tested)
1. **Dia 1.6B** (nari-labs, Apache-2.0) — emotional dialogue prosody, [S1] tags, nonverbals. Testing now (dtype fix applied).
2. IndexTTS2 / F5-TTS — backups, need reference clip.
3. Chatterbox — expressive but sharp/commanding even at low exaggeration. Dropped as primary.
4. Kokoro — robotic floor. Only for scratch/reference voices.

## 4. Graphics stack
- Zack 3D Films engine (three.js) — primary for what-if/explainer shorts. Saturated grade in.
- Paw prototype (three.js layered textured world) — polygon story skin.
- Blender (local 4.5.9 + GitHub 5.0) — heavy diorama/texture scenes, GLB props via Blender MCP (rust-blender-mcp).
- Skills: anatomy, diorama, factory, tinycharts, motion-educator.

## 5. OpenHiggsfield
- BYOK app at ~/opt/openhiggsfield. Live generation needs fal/Higgsfield keys (~$4.8/film estimate).
- Logic test in media-test workflow costs $0 (mocked providers).