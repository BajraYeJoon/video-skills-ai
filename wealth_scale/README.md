# Wealth Scale — $1M vs $1B

A 25-second, 16:9, 1080p30 film made entirely in code (Three.js / WebGL): the
physical height of one million dollars against one billion dollars.

Built with the [kaomei/explainer-video](https://github.com/kaomei/explainer-video)
engine and its `wealth-scale-skyscraper` style (1 gold cube = $1M, tower = 1,000 cubes
= 1 km). The stock demo is 20 s; this project re-authors the narration, captions,
camera path, type cues and Foley score for a 25 s cut.

## The argument

| Value | Physical form | Height |
| --- | --- | --- |
| $1M | one gold cube | you can stand beside it |
| $10M | a lot of bullion | fills the lot |
| $100M | a monolith | clears the plaza |
| $1B | 1,000 stacked cubes | one kilometre of gold |

At $1 per second, counting $1B takes **31.7 years**; $1M takes about 11.6 days.

## Timeline

| Time | Beat |
| --- | --- |
| 0.0–1.4 | Corporate slide, red trend line runs off the page |
| 1.4–1.9 | Paper tear into the physical world |
| 1.4–5.8 | $1M cube, person for scale, then $10M lot |
| 6.6–11.9 | $100M monolith, then the billion-dollar tower reveal |
| 12.8–20.3 | Climb the facade: a kilometre of gold, 31.7 years to count |
| 20.5–25.0 | Pull back: the whole tower, the cube at its feet, "The difference is scale." |

## Build

Local (needs the engine repo, Chromium and Python audio deps):

```bash
git clone https://github.com/kaomei/explainer-video.git
cd explainer-video && npm ci
node core/build-film.mjs /path/to/wealth_scale --aspect 16:9 --fps 30 \\
  --out /path/to/wealth_scale/out/wealth-16x9.mp4 \\
  --webp /path/to/wealth_scale/out/wealth-16x9.webp \\
  --poster /path/to/wealth_scale/out/poster.webp
```

CI: `.github/workflows/render-wealth-scale.yml` clones the engine at a pinned
commit, installs Chrome + ffmpeg + audio deps, runs the readcheck gate, renders the
film, verifies duration/loudness, uploads the artifacts and updates the
`wealth-scale-latest` release.

## Files

- `index.html` — the whole film: scene, type, captions, camera keys, Foley events
- `narration.txt` — voiceover script (Edge TTS, en-US-ChristopherNeural)
- `out/` — generated voice, captions, mix, MP4, poster (not committed)

## Checks

- `readcheck` (16:9): passed, 25 s, min pixel std 41.1, max motion diff 47.8
- Master: **-14.5 LUFS integrated**, stereo 48 kHz, H.264 + AAC
