#!/usr/bin/env python3
"""Assemble the door-pun SFX bed from REAL recorded CC0/public-domain files.

NOT synthesized: every sound is a pre-existing recording in audio/sfx_src/
(see ../SOURCES.md for source URLs + licences). This script only places,
trims, fades and gains those recordings on the 30s timeline defined by
script.json, snaps semantic hits to the 118 BPM beat grid (BEAT = 60/118),
and peak-normalizes safely (-3 dBFS). mix.sh then ducks it under the Kokoro
voice and loudnorms to -14 LUFS.

Usage: python3 audio/assemble_real_sfx.py [script.json] [out.wav]
Requires: numpy, soundfile (reads .ogg too). Files missing? Run:
  ./audio/fetch_real_sfx.sh
"""
import json, math, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf

SR = 48000
BPM = 118.0
BEAT = 60.0 / BPM  # 0.508s
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "sfx_src")

def beat_round(t):
    return round(t / BEAT) * BEAT

def load(name):
    """Read a recorded file (ogg/wav) as mono float32 @ SR. ffmpeg fallback
    if the local soundfile build lacks the ogg codec."""
    p = os.path.join(SRC, name)
    if not os.path.exists(p):
        raise FileNotFoundError(f"missing recorded SFX {p} — run audio/fetch_real_sfx.sh")
    try:
        data, sr = sf.read(p, always_2d=False)
    except Exception:
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
            tmp = tf.name
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p,
                        "-ar", str(SR), "-ac", "1", tmp], check=True)
        data, sr = sf.read(tmp); os.unlink(tmp)
    if data.ndim > 1:
        data = data.mean(axis=1)
    data = np.asarray(data, dtype=np.float32)
    if sr != SR:  # simple linear resample (ogg fixtures are near 44.1/48k)
        n2 = int(len(data) * SR / sr)
        data = np.interp(np.linspace(0, len(data) - 1, n2), np.arange(len(data)), data).astype(np.float32)
    return data

def trim(sig, start=0.0, dur=None, fade_in=0.005, fade_out=0.05):
    a = int(start * SR)
    b = len(sig) if dur is None else min(len(sig), a + int(dur * SR))
    s = sig[a:b].copy()
    fi, fo = int(fade_in * SR), int(fade_out * SR)
    if fi > 0 and len(s) > fi: s[:fi] *= np.linspace(0, 1, fi)
    if fo > 0 and len(s) > fo: s[-fo:] *= np.linspace(1, 0, fo)
    return s

def place(buf, sig, t0, gain=1.0):
    i0 = int(max(0.0, t0) * SR)
    if i0 >= len(buf): return
    n = min(len(sig), len(buf) - i0)
    buf[i0:i0 + n] += sig[:n] * gain

def build(script_path, out_path):
    script = json.load(open(script_path))
    dur = float(script.get("duration", 30.0))
    S = {l["id"]: float(l["start"]) for l in script["lines"]}
    n = int(dur * SR)
    bed = np.zeros(n, dtype=np.float32)
    ev = []

    def add(name, t0, gain, start=0.0, dur_s=None, fo=0.05):
        sig = trim(load(name), start=start, dur=dur_s, fade_out=fo)
        place(bed, sig, t0, gain)
        ev.append((t0, name, round(len(sig) / SR, 2), gain))

    hook = beat_round(S.get("hook", 0.15))
    myth = beat_round(S.get("myth", 3.4))
    butt = beat_round(S.get("but", 7.0))
    push = beat_round(S.get("push", 10.1))
    twist = beat_round(S.get("twist", 16.9))
    pun = beat_round(S.get("pun", 20.1))
    payoff = beat_round(S.get("payoff", 25.2))

    # tiny room-tone loop under everything (real recording, very quiet) so the
    # bed never feels like dead digital silence between hits
    room = trim(load("door_close_01.ogg"), dur=0.5, fade_out=0.2)
    if len(room) > 1000:
        for t in np.arange(0, dur - 0.5, 0.5):
            place(bed, room, float(t), 0.012)

    add("keys_03.ogg", hook + BEAT * 2, 0.5)                    # tries handle: keys/lock drama
    add("lock_open_01.ogg", hook + BEAT * 3, 0.45)              # latch rattle, still shut
    add("wood_slam_01.ogg", myth, 0.75)                         # PUSH...
    add("wood_slam_02.ogg", myth + BEAT * 2, 0.6)               # ...harder!
    add("wood_squeak_01.ogg", butt, 0.5)                        # BUT turn: door strains
    add("knock.wav", push, 0.85)                                # knuckle knock 1 (Commons PD)
    add("knock.wav", push + BEAT * 1.0, 0.8)                    # knock 2
    add("wood_hit_03.ogg", push + BEAT * 2.0, 0.7)              # knock 3 (CC0 wood hit)
    add("metal_hit_02.ogg", push + BEAT * 3.0, 0.45)            # last-ditch handle jiggle
    add("metal_hit_03.ogg", push + BEAT * 3.5, 0.4)
    add("spring_06.ogg", twist, 0.55)                           # "wait... oh no" sag
    add("door_01.ogg", twist + BEAT * 1.2, 0.8, dur_s=2.6)      # THE NUDGE: door swings OPEN (real creak+swing)
    add("spring_06.ogg", pun, 0.35)                             # comic blip on "ajar"
    add("metal_02.ogg", pun + 0.55, 0.5)                        # rimshot-ish metallic sting
    add("wood_hit_05.ogg", pun + 0.75, 0.55)                    # second sting hit
    add("bell_02.ogg", payoff, 0.45)                            # payoff chime (real recorded bell)
    add("wood_squeak_01.ogg", payoff + 2.2, 0.35)               # door eases half-closed
    add("door_close_01.ogg", 29.2, 0.4)                         # soft close tick to loop end

    peak = float(np.max(np.abs(bed))) or 1.0
    bed = bed / peak * 0.71  # -3 dBFS safety, no brick-wall
    stereo = np.column_stack([bed, bed])
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    sf.write(out_path, stereo, SR, subtype="PCM_16")
    print(f"wrote {out_path} dur={dur:.2f}s peak={peak:.3f} events={len(ev)} (all recorded, none synthesized)")
    for t0, name, d, g in ev:
        print(f"  @{t0:6.2f}s {name:22s} dur={d:4.2f}s gain={g}")

if __name__ == "__main__":
    script = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "script.json")
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, "sfx.wav")
    build(script, out)
