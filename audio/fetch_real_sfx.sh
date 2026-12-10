#!/usr/bin/env bash
# Re-download every recorded SFX used by assemble_real_sfx.py — all CC0 or
# public domain, direct links, no API key / login. See ../SOURCES.md.
# Run from anywhere:  bash audio/fetch_real_sfx.sh
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p sfx_src
cd sfx_src

get() { # url outfile
  if [ ! -s "$2" ]; then echo "GET $2 <- $1"; curl -fsSL -o "$2" "$1"; fi
}

# OpenGameArt "100 CC0 SFX" (CC0) — direct zip, no login
get "https://opengameart.org/sites/default/files/100-CC0-SFX_0.zip" _cc0_sfx.zip
mkdir -p _a && unzip -oq _cc0_sfx.zip -d _a
for f in door_01.ogg door_close_01.ogg metal_02.ogg spring_06.ogg bell_02.ogg; do
  cp -n "_a/$f" "$f"; done
rm -rf _a _cc0_sfx.zip

# OpenGameArt "100 CC0 metal and wood SFX" (CC0)
get "https://opengameart.org/sites/default/files/100-CC0-wood-metal-SFX.zip" _cc0_woodmetal.zip
mkdir -p _b && unzip -oq _cc0_woodmetal.zip -d _b
for f in wood_squeak_01.ogg wood_slam_01.ogg wood_slam_02.ogg wood_hit_03.ogg \
         wood_hit_05.ogg lock_open_01.ogg keys_03.ogg metal_hit_02.ogg metal_hit_03.ogg; do
  cp -n "_b/$f" "$f"; done
rm -rf _b _cc0_woodmetal.zip

# Wikimedia Commons "Knocking on wood or door.ogg" by stephan (public domain,
# via PDSounds #198) — one clean hit trimmed to knock.wav (librosa-free:
# 8%-of-peak threshold segmentation, first hit + 0.25s tail).
get "https://upload.wikimedia.org/wikipedia/commons/1/1c/Knocking_on_wood_or_door.ogg" knock_commons_full.ogg
if [ ! -s knock.wav ]; then
  python3 - <<'PY'
import subprocess, wave, struct, os
subprocess.run(["ffmpeg","-y","-v","error","-i","knock_commons_full.ogg",
                "-ar","48000","-ac","1","-c:a","pcm_s16le","_knock_tmp.wav"], check=True)
w=wave.open('_knock_tmp.wav'); n=w.getnframes(); sr=w.getframerate()
data=struct.unpack('<%dh'%n, w.readframes(n)); w.close(); os.unlink('_knock_tmp.wav')
peak=max(abs(x) for x in data) or 1; thr=peak*0.08
segs=[]; i=0
while i<n:
    if abs(data[i])>thr:
        j=i
        while j<n and (abs(data[j])>thr*0.3 or any(abs(data[k])>thr*0.3 for k in range(j,min(j+sr//20,n)))):
            j+=1
        segs.append((i,j)); i=j+sr//10
    else: i+=1
a,b=segs[0]; a=max(0,a-int(0.02*sr)); b=min(n,b+int(0.25*sr))
out=wave.open('knock.wav','wb'); out.setnchannels(1); out.setsampwidth(2); out.setframerate(sr)
out.writeframes(struct.pack('<%dh'%(b-a), *data[a:b])); out.close()
print("knock.wav dur", round((b-a)/sr,3))
PY
fi
ls -lh
echo "All recorded SFX ready in $(pwd) — see ../../SOURCES.md for licences."
