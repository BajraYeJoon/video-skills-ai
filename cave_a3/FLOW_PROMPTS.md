# Phase B — Flow generation packs (A3 · Prehistoric Cave)

Contract: `references/prehistoric-dark-comedy.md` (prompt assembly) + `references/a1-a5-direction.md`.
Every prompt repeats the full style anchor, full cast cards for visible roles, layout, timed beats,
sound role, ending state and negatives. No native speech — narration is external VO.

---

## 0. Trial plan (do this first)

1. Open Flow → **New project** → set **16:9**.
2. Model: the cheapest/fastest available (e.g. **Veo 3.1 Fast** or **Gemini Omni Flash**), lowest supported resolution.
3. Generate **Shot 1 only**, 4 s. Do not generate the rest.
4. Review against the checklist below. If the drawing grammar is wrong (photoreal, 3D gloss, wrong head fill, modern props), fix the prompt before spending more. One retry maximum.

Acceptance gate for the test: crude black ink lines · white filled round head · thin stick limbs · ochre hide tunic · full-bleed cave wall · no white margins · no text.

---

## 1. Style anchor (paste verbatim at the top of every prompt)

```
STYLE ANCHOR: crude hand-drawn 2D animation, rough irregular black ink outlines, white filled round heads,
thin black stick limbs, expressive simple cartoon eyes, brows and mouths, animal-hide clothing, earthy ochre
and brown cave scenery, small warm orange fire accents, subtle paper grain. Flat 2D only. Full-bleed
edge-to-edge artwork filling 100 percent of the 16:9 frame: strictly no white borders, no white margins,
no paper edges, no card frame, no vignette.
```

## 2. Cast cards (paste the full card for every role visible in that shot)

```
UGG — adult male, 30s. Round white-filled head about one third of his total height, thin black stick limbs,
three stiff triangular black hair spikes, heavy low brow, two dot eyes, flat deadpan mouth, stubble dots
along the jaw, a chipped notch in his left ear. One-shoulder animal-hide tunic in earthy ochre with dark
irregular spots and a jagged hem. A stick of charcoal tucked behind his right ear.
Two non-colour identifiers: chipped left ear, three hair spikes.

TOPKNOT — adult, 40s. Round white head, thin black stick limbs, black hair gathered into one topknot bun
on the crown, wide flat brow, two dot eyes. Short ochre hide wrap. Bone necklace of four pale beads.
Two non-colour identifiers: topknot bun, bone necklace.

BEARD — elder, 50s. Round white head, thin black stick limbs, bald crown with a side fringe, long pale
square beard, thin scar over his right eyebrow, walking stick. Ochre hide vest.
Two non-colour identifiers: bald crown, right-eyebrow scar.
```

## 3. Shots

### Shot 1 — "the skill" (4 s, no speech)

```
Duration 4 seconds, 16:9 landscape, 24 fps, no speech, no music.

STYLE ANCHOR: crude hand-drawn 2D animation, rough irregular black ink outlines, white filled round heads,
thin black stick limbs, expressive simple cartoon eyes, brows and mouths, animal-hide clothing, earthy ochre
and brown cave scenery, small warm orange fire accents, subtle paper grain. Flat 2D only. Full-bleed
edge-to-edge artwork filling 100 percent of the 16:9 frame: strictly no white borders, no white margins,
no paper edges, no card frame, no vignette.

CAST (UGG only): UGG — adult male, 30s. Round white-filled head about one third of his total height, thin
black stick limbs, three stiff triangular black hair spikes, heavy low brow, two dot eyes, flat deadpan
mouth, stubble dots along the jaw, a chipped notch in his left ear. One-shoulder animal-hide tunic in earthy
ochre with dark irregular spots and a jagged hem. A stick of charcoal tucked behind his right ear. Two
non-colour identifiers: chipped left ear, three hair spikes.

LOCATION / LAYOUT: interior of a prehistoric cave, lateral staging in 16:9. Red-ochre hand stencils sprayed
on the left and upper wall. Frame right: a small fire pit with low orange flames and a warm glow on the wall.
Frame left: two wooden spears leaning unused against the rock. Flat cave floor along the bottom third.

OPENING STATE: UGG stands centre-left facing the wall on screen right, right arm raised, charcoal held
between his fingers, close to the rock.

TIMED ACTION:
0.0-0.8 s — he presses the charcoal to the wall and draws the round head of a stick man; a short charcoal
scratch sound plays, dust falls.
0.8-1.6 s — he draws the body line and one arm.
1.6-2.2 s — he draws both legs in two quick strokes.
2.2-2.6 s — he steps back half a pace and looks at the unfinished stick man.
2.6-4.0 s — deadpan hold. His eyes flick from the drawing to the fire. Nothing else in frame moves except
the small flame flicker and two floating embers.

PROP OWNERSHIP: charcoal starts behind his ear, is in his right hand from 0.0 s, and stays in his hand at
the end of the shot. The drawn stick man is on the wall by 2.2 s and does not move.

ENDING STATE: UGG stands half a pace further back, charcoal in his right hand, stick man fully drawn on the
wall, fire flickering frame right.

SOUND ROLE (optional for the model, used only as timing): charcoal scratching 0.0-2.2 s, low cave wind bed.

NEGATIVES: no visible text, subtitles, captions, logos, speech bubbles, colour swatches, UI; no extra humans;
no duplicate spears or tools; no extra limbs; no photorealistic skin, no glossy 3D, no modern clothing or
props; no camera pull-back that reveals a sheet edge or white margin; cast identity must not change.
```

### Shot 2 — "the fire moves them" (4 s, no speech)

```
Duration 4 seconds, 16:9 landscape, 24 fps, no speech, no music.

STYLE ANCHOR: crude hand-drawn 2D animation, rough irregular black ink outlines, white filled round heads,
thin black stick limbs, expressive simple cartoon eyes, brows and mouths, animal-hide clothing, earthy ochre
and brown cave scenery, small warm orange fire accents, subtle paper grain. Flat 2D only. Full-bleed
edge-to-edge artwork filling 100 percent of the 16:9 frame: strictly no white borders, no white margins,
no paper edges, no card frame, no vignette.

CAST (UGG only): UGG — adult male, 30s. Round white-filled head about one third of his total height, thin
black stick limbs, three stiff triangular black hair spikes, heavy low brow, two dot eyes, flat deadpan
mouth, stubble dots along the jaw, a chipped notch in his left ear. One-shoulder animal-hide tunic in earthy
ochre with dark irregular spots and a jagged hem. A stick of charcoal tucked behind his right ear. Two
non-colour identifiers: chipped left ear, three hair spikes.

LOCATION / LAYOUT: same cave wall, tighter medium shot. Charcoal stick-man drawing of a figure with a round
head, straight body and four limbs occupies the centre-right of the wall. Fire is off-frame right, throwing
pulsing orange light across the wall from screen right.

OPENING STATE: the drawn stick man is motionless charcoal on the rock. UGG is in the left foreground, back
three-quarter to camera, watching it.

TIMED ACTION:
0.0-0.4 s — the fire off-frame flares; the whole wall brightens for a moment.
0.4-3.2 s — the drawn stick man peels free of the rock as a flat black ink figure and swings its arms and
legs in a loose looping dance, staying flat on the wall like a shadow, its head staying a round white circle
with two dot eyes and a small open smile.
1.0-2.0 s — UGG freezes: shoulders stop, head tilts up slightly, jaw drops into a small dark oval.
3.2-4.0 s — the ink figure keeps dancing; UGG does not move.

PROP OWNERSHIP: the charcoal stick man belongs to the wall; it never leaves the wall plane and never becomes
a second character in the room. UGG holds nothing.

ENDING STATE: ink stick man still dancing on the wall, UGG motionless in the left foreground, wall lit warm
from screen right.

SOUND ROLE (timing only): a fire whoosh at 0.0 s, then a soft crackle bed.

NEGATIVES: no visible text, subtitles, captions, logos, speech bubbles, UI; no extra humans; no duplicate
figures; no extra limbs on either UGG or the drawn man; no photorealistic skin, no glossy 3D, no modern props;
no pull-back, no white margin, no card border; cast identity must not change.
```

### Shot 3 — "the hunt could wait" (4 s, no speech)

```
Duration 4 seconds, 16:9 landscape, 24 fps, no speech, no music.

STYLE ANCHOR: crude hand-drawn 2D animation, rough irregular black ink outlines, white filled round heads,
thin black stick limbs, expressive simple cartoon eyes, brows and mouths, animal-hide clothing, earthy ochre
and brown cave scenery, small warm orange fire accents, subtle paper grain. Flat 2D only. Full-bleed
edge-to-edge artwork filling 100 percent of the 16:9 frame: strictly no white borders, no white margins,
no paper edges, no card frame, no vignette.

CAST (all three visible):
UGG — adult male, 30s. Round white-filled head about one third of his total height, thin black stick limbs,
three stiff triangular black hair spikes, heavy low brow, two dot eyes, flat deadpan mouth, stubble dots
along the jaw, a chipped notch in his left ear. One-shoulder animal-hide tunic in earthy ochre with dark
irregular spots and a jagged hem. Two non-colour identifiers: chipped left ear, three hair spikes.
TOPKNOT — adult, 40s. Round white head, thin black stick limbs, black hair gathered into one topknot bun
on the crown, wide flat brow, two dot eyes. Short ochre hide wrap. Bone necklace of four pale beads.
Two non-colour identifiers: topknot bun, bone necklace.
BEARD — elder, 50s. Round white head, thin black stick limbs, bald crown with a side fringe, long pale
square beard, thin scar over his right eyebrow. Ochre hide vest. Two non-colour identifiers: bald crown,
right-eyebrow scar.

LOCATION / LAYOUT: wide shot of the same cave, lateral staging. Frame left: the two wooden spears still
leaning unused against the rock, untouched. Centre: a low fire pit, warm light. The cave wall behind carries
the black ink stick-man drawing, dancing, lit from the fire. Two seated figures face the wall with their
backs to camera.

OPENING STATE: TOPKNOT and BEARD sit on the cave floor facing the wall, backs to camera. UGG stands frame
right, side-on, charcoal dropped on the floor at his feet, both arms slightly out.

TIMED ACTION:
0.0-0.8 s — TOPKNOT and BEARD lean forward a little, heads tilted up at the dancing wall drawing.
0.8-1.6 s — UGG lifts both shoulders in a slow shrug, palms turned up, deadpan face toward camera.
1.6-2.4 s — the wall drawing keeps dancing; the two seated figures do not look away.
2.4-4.0 s — hold the wide shot. Nobody reaches for the spears. The fire flickers; two embers drift.
A single low drum hit lands near the end.

PROP OWNERSHIP: both spears stay planted frame left for the entire shot and are never touched. The charcoal
lies at UGG's feet from the first frame and does not move.

ENDING STATE: tribe still seated facing the wall, UGG mid-shrug, spears untouched, fire low.

SOUND ROLE (timing only): a wooden clatter at 0.0 s, a low crowd murmur under the shot, one low drum hit at
the end.

NEGATIVES: no visible text, subtitles, captions, logos, speech bubbles, UI; no extra humans beyond the three
named roles; no duplicate spears; no extra limbs; no photorealistic skin, no glossy 3D, no modern clothing;
no pull-back that reveals a sheet edge or white margin; cast identity must not change.
```

---

## 4. Download + assembly

Save each finished clip as `cave_a3/clips/s1.mp4`, `s2.mp4`, `s3.mp4` (any resolution Flow gives).
Then the local pipeline trims each to its beat, keeps the Edge TTS narration master, lays the seven
Openverse cues, burns captions and encodes 1920x1080 H.264/AAC.

## 5. Review checklist (from the style file)

- [ ] crude ink lines, white head fill, stick limbs, ochre hide
- [ ] full-bleed: zero white margin or card border at any frame
- [ ] no generated text/subtitles/logos
- [ ] UGG chipped ear + three spikes visible in every shot he appears
- [ ] spears untouched in S1 and S3
- [ ] charcoal: ear → hand → floor, no teleport
- [ ] the drawn man stays flat on the wall in S2
- [ ] deadpan hold has room, no effect spam
