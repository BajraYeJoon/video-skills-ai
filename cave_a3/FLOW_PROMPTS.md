# Phase B — Flow generation record (A3 · Prehistoric Cave)

What actually shipped, not the plan. The prompts submitted verbatim are in
`prompt_s1.txt`, `prompt_s2.txt`, `prompt_s3.txt`; `script.json` owns all timing.

Contract: `references/prehistoric-dark-comedy.md` (prompt assembly) +
`references/a1-a5-direction.md`. A3 is a **Model Engine** style — the samples were made
in Google Flow and the skill ships no A3 code renderer.

---

## 0. Settings used

| Setting | Value |
|---|---|
| Project | Flow, 16:9 |
| Model | **Veo 3.1 Lite** |
| Resolution | 720p (1080p and 4K are paid tiers) |
| Clip length | **8 s** — Flow has no 10 s option |
| Cost | 10 credits per clip, 30 total |
| Shots | 3 → 24 s film |
| Audio | none generated; external VO + SFX |
| Watermark | off |

The style file allows this: "three ten-second clips are one possible 30-second example,
not a fixed generation requirement; use the selected model's actual settings and trim
when needed" (`prehistoric-dark-comedy.md:19`). Three 8 s clips keep every authored
action intact; cutting 8 s down to 3.3 s beats would truncate the drawing action.

## 1. Prompt assembly order (used for all three shots)

duration/ratio → style anchor → full cast cards for every visible role → location and
opening state → timed action beats → prop ownership → ending state → sound role →
negatives. No native speech; narration is external.

## 2. What the model actually produced

The prompt asked for black charcoal. Veo drew the stick man in **pale chalk-white** in
Shot 1. Rather than re-roll (10 credits) Shot 2's prompt was rewritten to keep the chalk
figure consistent, and Shot 3 keeps it too. Accepted, documented.

### Defect: torn cream deckle border

Every Flow render comes back with a torn cream paper frame — exactly what A3 forbids.
Measured max border ≈ 34 px at 720p. Fixed deterministically instead of re-rolling:

```
crop=1184:666:48:27   # exactly 16:9, removes the frame
scale=1920:1080:flags=lanczos
```

Applied per clip in `src/build_clips.mjs` before captions.

### Cast drift

- Shot 1: UGG rendered with **two** large black hair spikes, not three.
- Shot 3: the model dropped UGG and moved his shrug onto BEARD.

Both re-rolls cost 10 credits each and the gag still reads. Accepted.

## 3. Shot results

| Shot | Beat | Result |
|---|---|---|
| `s1.mp4` | 0–8 s | drawing completes ≈3.2 s; fire, spears, hand stencils correct |
| `s2.mp4` | 8–16 s | chalk figure genuinely dances; UGG's jaw drops at ≈4 s |
| `s3.mp4` | 16–24 s | wide shot; tribe seated, BEARD shrugs, spears untouched |

## 4. Assembly

```bash
node src/sfx.mjs                 # seven distinct Openverse cues
python3 src/tts.py               # Edge TTS, one file per scene
node src/build_clips.mjs         # cut, crop, captions, mix, 1080p encode
```

Cue and caption times come from `script.json` only. The SFX manifest supplies file
paths, not timing.

## 5. Review checklist (all passed on the final cut)

- [x] crude ink lines, white head fill, stick limbs, ochre hide
- [x] full-bleed: no cream border at any frame
- [x] no generated text/subtitles/logos
- [x] spears untouched in S1 and S3
- [x] the drawn man stays flat on the wall in S2
- [x] deadpan hold has room, no effect spam
- [ ] UGG chipped ear + three spikes in every shot — **not met**: two spikes, UGG absent in S3
