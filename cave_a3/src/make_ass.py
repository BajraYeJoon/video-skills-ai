
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, "script.json")))
out = os.path.join(ROOT, "out", "captions.ass")

def ts(t):
    h = int(t // 3600); m = int((t % 3600) // 60); s = t % 60
    return "%d:%02d:%05.2f" % (h, m, s)

head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cave,DejaVu Sans,62,&H00F4EFE6,&H00F4EFE6,&H00141A24,&H7A000000,-1,0,0,0,100,100,1,0,1,5,3,2,120,120,86,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

lines = [head]
for sc in cfg["scenes"]:
    caps = sc["caption"]
    start = sc["start"] + 0.22
    end = sc["end"] - 0.08
    mid = start + (end - start) * 0.46
    for i, text in enumerate(caps):
        a = start if i == 0 else mid
        b = mid + 0.12 if i == 0 else end
        lines.append("Dialogue: 0,%s,%s,Cave,,0,0,0,,{\\fad(160,160)}%s" % (ts(a), ts(b), text))

open(out, "w").write("\n".join(lines) + "\n")
print("wrote", out)
