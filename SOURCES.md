# Sources — every sound and model is a real pre-existing open-source asset

Nothing in `audio/sfx.wav` is synthesized. The bed is assembled
(`audio/assemble_real_sfx.py`) from the recorded files in `audio/sfx_src/`,
streamed in CI by the committed `SOURCES` rows below. No API keys, no
copyrighted audio, no Freesound login wall.

## Recorded SFX (CC0 / public domain, direct download verified 2026-12-10)

| Role in video | File in `audio/sfx_src/` | Source | Licence |
|---|---|---|---|
| Door swing creak (2.78s take, opening) | `door_01.ogg` | OpenGameArt "100 CC0 SFX", https://opengameart.org/content/100-cc0-sfx (`100-CC0-SFX_0.zip`) | CC0 1.0 |
| Half-close creak (payoff ease) | `wood_squeak_01.ogg` | OpenGameArt "100 CC0 metal and wood SFX", https://opengameart.org/content/100-cc0-metal-and-wood-sfx (`100-CC0-wood-metal-SFX.zip`) | CC0 1.0 |
| Push/shove thuds | `wood_slam_01.ogg`, `wood_slam_02.ogg` | same CC0 wood/metal pack | CC0 1.0 |
| Knocks | `wood_hit_03.ogg`, `wood_hit_05.ogg` | same CC0 wood/metal pack | CC0 1.0 |
| Knuckle knock (one clean hit, trimmed) | `knock.wav` (from `knock.ogg`/`knock_commons_full.ogg`) | Wikimedia Commons "Knocking on wood or door.ogg" by stephan, via PDSounds #198, https://commons.wikimedia.org/wiki/File:Knocking_on_wood_or_door.ogg | Public domain |
| Knob/lock attempts | `lock_open_01.ogg`, `keys_03.ogg`, `metal_hit_02.ogg`, `metal_hit_03.ogg`, `metal_02.ogg` | same CC0 wood/metal pack (nolte / rubberduck) | CC0 1.0 |
| Door close tick (loop end) | `door_close_01.ogg` | OpenGameArt "100 CC0 SFX" | CC0 1.0 |
| Comic spring sag ("oh no…") | `spring_06.ogg` | OpenGameArt "100 CC0 SFX" | CC0 1.0 |
| Payoff chime | `bell_02.ogg` | OpenGameArt "100 CC0 SFX" | CC0 1.0 |

## 3D character options (CC0, researched — scene stays procedural so CI needs no download)

- Quaternius **Ultimate Animated Character Pack** (52 rigged/animated models,
  FBX/OBJ/Blend) — https://quaternius.com/packs/ultimatedanimatedcharacter — CC0.
- Quaternius **Universal Base Characters** (FBX/glTF + .blend sources) —
  https://quaternius.com/packs/universalbasecharacters.html — CC0.
- Vuena **free-low-poly-characters-cc0** (8 rigged characters, Mixamo skeleton,
  GLB/FBX) — https://github.com/Vuena/free-low-poly-characters-cc0 — CC0-1.0.

The committed `blender/door_pun_scene.py` builds its character procedurally
(big-head Zack-style proportions, full shaped head/eyes/nose/mouth, jointed
arms/legs, rounded torso) so the CI render is reproducible with zero asset
downloads. Swap the procedural figure for a Quaternius GLB by importing it in
the script and re-targeting the same pivot keyframes (`ShoulderR/L`,
`HeadPivot`, `DoorHinge`, `JarPivot`) — see `docs/rendering.md`.

## Blender MCP (trending repo researched)

- `ahujasid/blender-mcp` → now `ahujasid/mcp-for-blender` (28.6k★, MIT):
  https://github.com/ahujasid/mcp-for-blender — addon + MCP bridge to drive
  Blender locally. Install its `addon.py` in Blender 4.x and point your MCP
  client at it; this session had no Blender MCP server attached, so the scene
  is authored as a deterministic `bpy` script (verified on device with
  Blender 4.5.9 LTS). The script is the source of truth either way.

## Voice

Kokoro-82M (`am_adam`, male, speed 1.0 from `script.json`) — pip package
`kokoro>=0.9.4`, no API key, runs in CI (see `audio/tts_kokoro.py`).
