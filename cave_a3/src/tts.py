
import asyncio, json, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, "script.json")))
out = os.path.join(ROOT, "out")
os.makedirs(out, exist_ok=True)
voice = cfg["voice"]

async def one(scene):
    path = os.path.join(out, "vo_" + scene["id"] + ".mp3")
    comm = edge_tts.Communicate(scene["vo"], voice["name"], rate=voice.get("rate", "+0%"), volume=voice.get("volume", "+0%"))
    await comm.save(path)
    print("vo", scene["id"], len(scene["vo"]), "chars ->", path)

async def main():
    for sc in cfg["scenes"]:
        await one(sc)

asyncio.run(main())
