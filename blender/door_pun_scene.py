"""
How to open a door (pun) — 3D Blender version (the ONLY cut; beats/captions
from ../script.json, real recorded SFX from ../audio/sfx_src/ — see
../SOURCES.md). Zack-D style: big-head character with shaped face
(nose/mouth/brows/ears/thumbs), blue studio sky, dressed room set, warm
doorway glow on the swing, slow push-in, payoff hold.
30s @24fps = 720 frames, 9:16 Eevee (heavy render — run on GitHub Actions,
see ../.github/workflows/render-door-3d.yml; never on the low-end laptop).

Env: RES_X, RES_Y, FRAME_END, SAMPLES, OUTPUT_DIR, FPS_RAMP (0/1)
Beats (frames @24fps):
 1-100    hook: man at knob, jiggles handle, door stays shut
 100-183  myth: heaves/shoves (arm push), door rattles 2cm, shut
 183-293  BUT/build: pulls, pushes, knocks x3 (door shakes, still shut)
 293-398  begging: shrugs, palms up ("open sesame")
 398-495  twist: tiny nudge -> door swings wide open on its hinge
 495-600  punchline: jar prop hops in, man facepalms (head drops)
 600-720  payoff: thumbs-up hold, door eases half-closed (loop-friendly)
Captions/VO/recorded-SFX are muxed in CI from ../script.json + ../audio/.
"""
import bpy, os, math
from mathutils import Vector

RES_X = int(os.environ.get("RES_X", "720"))
RES_Y = int(os.environ.get("RES_Y", "1280"))
FPS = 24
FRAME_END = int(os.environ.get("FRAME_END", "720"))
OUT = os.environ.get("OUTPUT_DIR", os.path.join(os.getcwd(), "frames"))
os.makedirs(OUT, exist_ok=True)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()

def mat(name, color, rough=0.7, metallic=0.0, emission=None, emission_strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    if emission is not None:
        try:
            b.inputs["Emission Color"].default_value = (*emission, 1.0)
            b.inputs["Emission Strength"].default_value = emission_strength
        except Exception:
            pass
    return m

def smooth(obj):
    for p in obj.data.polygons: p.use_smooth = True

scene = bpy.context.scene
try:
    scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError:
    scene.render.engine='BLENDER_EEVEE'  # Blender 5.0 renamed enum
scene.render.resolution_x, scene.render.resolution_y = RES_X, RES_Y
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.frame_start, scene.frame_end = 1, FRAME_END
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = os.path.join(OUT, "frame_")
try: scene.eevee.taa_render_samples = int(os.environ.get("SAMPLES", "32"))
except Exception: pass
scene.view_settings.view_transform = 'AgX'  # Blender 4.x filmic successor: better skin/highlight rolloff
try:
    scene.view_settings.look = 'Medium Contrast'
except Exception:
    pass
scene.view_settings.exposure = 0.15

world = bpy.data.worlds.new("Sky"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.22, 0.38, 0.72, 1.0)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.85

SKIN = mat("Skin", (0.96, 0.72, 0.55), 0.55)
SHIRT = mat("Shirt", (0.15, 0.60, 0.38), 0.8)
PANTS = mat("Pants", (0.13, 0.16, 0.28), 0.85)
HAIR = mat("Hair", (0.10, 0.06, 0.04), 0.9)
BLACK = mat("Black", (0.02, 0.02, 0.02), 0.4)
WHITE = mat("White", (0.96, 0.96, 0.96), 0.5)
WOOD = mat("DoorWood", (0.50, 0.24, 0.08), 0.65)
WOOD_D = mat("DoorDark", (0.30, 0.14, 0.05), 0.7)
BRASS = mat("Brass", (0.95, 0.65, 0.18), 0.3, metallic=0.85)
WALL = mat("Wall", (0.30, 0.38, 0.52), 0.95)
FLOOR = mat("Floor", (0.52, 0.40, 0.26), 0.9)
GLASS = mat("JarGlass", (0.65, 0.85, 0.92), 0.15)
RED = mat("JarLid", (0.85, 0.18, 0.10), 0.45)
GLOW = mat("DoorwayGlow", (1.0, 0.78, 0.45), 0.4, emission=(1.0, 0.72, 0.38), emission_strength=2.2)
MOUTH = mat("Mouth", (0.35, 0.10, 0.10), 0.6)
LEAF = mat("PlantLeaf", (0.16, 0.42, 0.20), 0.85)
POT = mat("Pot", (0.72, 0.34, 0.18), 0.8)
LAMP = mat("LampGlow", (1.0, 0.90, 0.70), 0.3, emission=(1.0, 0.88, 0.65), emission_strength=3.0)

# --- room set: back wall, floor, skirting, picture frame, rug ---
bpy.ops.mesh.primitive_cube_add(location=(0, 1.6, 2.2))
wall = bpy.context.object; wall.name = "Wall"; wall.scale = (5.5, 0.15, 2.6); wall.data.materials.append(WALL)
bpy.ops.mesh.primitive_cube_add(location=(0, -1.5, -0.06))
floor = bpy.context.object; floor.name = "Floor"; floor.scale = (5.5, 8, 0.06); floor.data.materials.append(FLOOR)
bpy.ops.mesh.primitive_cube_add(location=(0, 1.45, 0.16))
skirt = bpy.context.object; skirt.name = "Skirting"; skirt.scale = (5.5, 0.08, 0.16); skirt.data.materials.append(WOOD_D)
bpy.ops.mesh.primitive_cube_add(location=(-2.5, 1.35, 3.3))
pic = bpy.context.object; pic.name = "Picture"; pic.scale = (0.55, 0.05, 0.4)
pic.data.materials.append(mat("PicArt", (0.85, 0.75, 0.40), 0.8))
bpy.ops.mesh.primitive_cylinder_add(radius=1.1, depth=0.03, location=(0.2, -0.4, 0.015), vertices=36)
rug = bpy.context.object; rug.name = "Rug"; rug.scale = (1.4, 0.9, 1); rug.data.materials.append(mat("RugRed", (0.55, 0.16, 0.14), 0.95))
# doormat in front of the door
bpy.ops.mesh.primitive_cube_add(location=(1.35, 0.55, 0.02))
dm = bpy.context.object; dm.name = "Doormat"; dm.scale = (0.75, 0.42, 0.02)
dm.data.materials.append(mat("MatBrown", (0.45, 0.32, 0.18), 0.98))
# potted plant left of frame (softens the set, Zack-style prop dressing)
bpy.ops.mesh.primitive_cylinder_add(radius=0.24, depth=0.42, location=(-2.35, 0.85, 0.21), vertices=20)
pot = bpy.context.object; pot.name = "PlantPot"; pot.data.materials.append(POT); smooth(pot)
for i, (dx, dy, dz, s) in enumerate([(0, 0, 0.85, 0.34), (-0.22, 0.08, 0.68, 0.24), (0.22, -0.05, 0.72, 0.26), (0.05, 0.18, 1.05, 0.22)]):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=s, location=(-2.35 + dx, 0.85 + dy, dz), segments=16, ring_count=10)
    leaf = bpy.context.object; leaf.name = f"Leaf{i}"; leaf.scale = (1, 1, 0.8); leaf.data.materials.append(LEAF); smooth(leaf)
# warm wall lamp right of frame
bpy.ops.mesh.primitive_cube_add(location=(2.75, 1.32, 3.15))
lamp = bpy.context.object; lamp.name = "WallLamp"; lamp.scale = (0.16, 0.10, 0.26); lamp.data.materials.append(LAMP)

# --- door frame + hinged door (pivot empty at left jamb, swings on Z) ---
bpy.ops.mesh.primitive_cube_add(location=(1.35, 1.25, 1.45))
frame = bpy.context.object; frame.name = "DoorFrame"; frame.scale = (0.85, 0.22, 1.55)
frame.data.materials.append(WOOD_D)
# dark inset + warm glow plane sit IN FRONT of the wall's front face (y=1.45)
# but BEHIND the closed door (y~1.15), so the glow is only revealed on the swing.
# (Previously the glow at y=1.62 was buried inside the solid wall cube.)
bpy.ops.mesh.primitive_cube_add(location=(1.35, 1.43, 1.45))  # dark border inset
hole = bpy.context.object; hole.name = "Opening"; hole.scale = (0.66, 0.04, 1.36)
hole.data.materials.append(mat("Dark", (0.03, 0.03, 0.06), 1.0))
bpy.ops.mesh.primitive_cube_add(location=(1.35, 1.36, 1.45))  # warm glow revealed when door swings open
glow = bpy.context.object; glow.name = "DoorwayGlow"; glow.scale = (0.60, 0.03, 1.30)
glow.data.materials.append(GLOW)

hinge = bpy.data.objects.new("DoorHinge", None); scene.collection.objects.link(hinge)
hinge.location = (0.75, 1.15, 0)
bpy.ops.mesh.primitive_cube_add(location=(0, 0, 1.42))
door = bpy.context.object; door.name = "Door"; door.scale = (0.60, 0.05, 1.32)
door.data.materials.append(WOOD)
door.parent = hinge; door.location = (0.60, 0, 1.42)
for i, (dz, sx, sz) in enumerate([(2.05, 0.44, 0.42), (0.80, 0.44, 0.42)]):  # raised panels
    bpy.ops.mesh.primitive_cube_add(location=(0, -0.045, dz))
    panel = bpy.context.object; panel.name = f"Panel{i}"; panel.scale = (sx, 0.02, sz)
    panel.data.materials.append(WOOD_D); panel.parent = door; panel.location = (0, -0.09, dz - 1.42)
# knob on door's free (right) edge, rides with hinge
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, location=(0, -0.10, 0), segments=20, ring_count=12)
knob = bpy.context.object; knob.name = "Knob"; knob.data.materials.append(BRASS); smooth(knob)
knob.parent = door; knob.location = (0.48, -0.10, -0.05)
# hinges visible on jamb
for z in (0.5, 2.3):
    bpy.ops.mesh.primitive_cube_add(location=(0.72, 1.02, z))
    h = bpy.context.object; h.name = "HingePlate"; h.scale = (0.06, 0.03, 0.14)
    h.data.materials.append(mat("Steel", (0.35, 0.42, 0.55), 0.35, metallic=0.8))

# --- jar prop (punchline): glass cylinder + red lid, pops in at frame 495 ---
jar = bpy.data.objects.new("JarPivot", None); scene.collection.objects.link(jar)
jar.location = (2.15, 0.55, 0)
bpy.ops.mesh.primitive_cylinder_add(radius=0.17, depth=0.42, location=(0, 0, 0.24), vertices=24)
jarbody = bpy.context.object; jarbody.name = "JarBody"; jarbody.data.materials.append(GLASS); smooth(jarbody)
jarbody.parent = jar; jarbody.location = (0, 0, 0.24)
bpy.ops.mesh.primitive_cylinder_add(radius=0.185, depth=0.07, location=(0, 0, 0.49), vertices=24)
lid = bpy.context.object; lid.name = "JarLid"; lid.data.materials.append(RED)
lid.parent = jar; lid.location = (0, 0, 0.49)

# --- character (Zack proportions) at (-0.9, 0.2, 0), facing camera (-Y) ---
char = bpy.data.objects.new("Character", None); scene.collection.objects.link(char)
char.location = (-0.9, 0.2, 0)
def part(obj, parent, loc=None):
    obj.parent = parent
    if loc is not None: obj.location = loc
    return obj
for side, x in (("L", -0.17), ("R", 0.17)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=0.75, location=(x, 0, 0.42), vertices=20)
    leg = bpy.context.object; leg.name = f"Leg{side}"; leg.data.materials.append(PANTS); smooth(leg); part(leg, char)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(x, -0.06, 0.07), segments=16, ring_count=8)
    shoe = bpy.context.object; shoe.name = f"Shoe{side}"; shoe.scale = (1.0, 1.5, 0.55)
    shoe.data.materials.append(WHITE); smooth(shoe); part(shoe, char)
bpy.ops.mesh.primitive_cylinder_add(radius=0.34, depth=0.85, location=(0, 0, 1.22), vertices=24)
torso = bpy.context.object; torso.name = "Torso"; torso.data.materials.append(SHIRT); smooth(torso); part(torso, char)
# rounded belly + hips so the torso isn't a plain tube
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.34, location=(0, -0.04, 1.02), segments=24, ring_count=12)
belly = bpy.context.object; belly.name = "Belly"; belly.scale = (1.0, 0.82, 0.85); belly.data.materials.append(SHIRT); smooth(belly); part(belly, char)
bpy.ops.mesh.primitive_cylinder_add(radius=0.30, depth=0.30, location=(0, 0, 0.82), vertices=20)
hips = bpy.context.object; hips.name = "Hips"; hips.data.materials.append(PANTS); smooth(hips); part(hips, char)
# neck
bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=0.22, location=(0, 0, 1.66), vertices=16)
neck = bpy.context.object; neck.name = "Neck"; neck.data.materials.append(SKIN); smooth(neck); part(neck, char)
head_pivot = bpy.data.objects.new("HeadPivot", None); scene.collection.objects.link(head_pivot)
head_pivot.parent = char; head_pivot.location = (0, 0, 1.68)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.34, location=(0, 0, 0.34), segments=32, ring_count=16)
head = bpy.context.object; head.name = "Head"; head.data.materials.append(SKIN); smooth(head); part(head, head_pivot)
# hair MUST clear the head top (head centre z=0.34 + r=0.34 -> top 0.68);
# old sphere topped out at 0.44+0.355*0.60=0.65, so skin poked through.
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.37, location=(0, 0.04, 0.46), segments=32, ring_count=16)
hair = bpy.context.object; hair.name = "Hair"; hair.scale = (1.0, 1.0, 0.75); hair.data.materials.append(HAIR)
smooth(hair); part(hair, head_pivot)
# nose, mouth, worried brows, ears — shaped face so expressions read in 9:16
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.075, location=(0, -0.33, 0.29), segments=16, ring_count=10)
nose = bpy.context.object; nose.name = "Nose"; nose.scale = (0.8, 1.0, 1.1); nose.data.materials.append(SKIN); smooth(nose); part(nose, head_pivot)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.065, location=(0, -0.325, 0.13), segments=16, ring_count=10)
mouth = bpy.context.object; mouth.name = "Mouth"; mouth.scale = (1.5, 0.4, 0.55); mouth.data.materials.append(MOUTH); smooth(mouth); part(mouth, head_pivot)
for side, x in (("L", -0.12), ("R", 0.12)):
    bpy.ops.mesh.primitive_cube_add(location=(x, -0.315, 0.50))
    brow = bpy.context.object; brow.name = f"Brow{side}"; brow.scale = (0.085, 0.02, 0.018)
    brow.data.materials.append(HAIR)
    brow.rotation_euler = (0, 0, math.radians(22 if side == "L" else -22))  # worried ^ ^
    part(brow, head_pivot)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.08, location=(x * 2.75, 0.0, 0.33), segments=12, ring_count=8)
    ear = bpy.context.object; ear.name = f"Ear{side}"; ear.scale = (0.45, 0.8, 1.0); ear.data.materials.append(SKIN); smooth(ear); part(ear, head_pivot)
for side, x in (("L", -0.12), ("R", 0.12)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(x, -0.31, 0.38), segments=12, ring_count=8)
    eye = bpy.context.object; eye.name = f"Eye{side}"; eye.data.materials.append(BLACK); part(eye, head_pivot)
arms = {}
for side, x in (("L", -0.40), ("R", 0.40)):
    piv = bpy.data.objects.new(f"Shoulder{side}", None); scene.collection.objects.link(piv)
    piv.parent = char; piv.location = (x, 0, 1.55)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.09, depth=0.62, location=(0, 0, -0.31), vertices=16)
    arm = bpy.context.object; arm.name = f"Arm{side}"; arm.data.materials.append(SHIRT); smooth(arm); part(arm, piv)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.10, location=(0, 0, -0.66), segments=16, ring_count=8)
    hand = bpy.context.object; hand.name = f"Hand{side}"; hand.scale = (0.85, 1.15, 1.0); hand.data.materials.append(SKIN); smooth(hand); part(hand, piv)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(0.07, -0.05, -0.72), segments=10, ring_count=6)
    thumb = bpy.context.object; thumb.name = f"Thumb{side}"; thumb.data.materials.append(SKIN); smooth(thumb); part(thumb, piv)
    arms[side] = piv

# lights + camera (slow push-in, then payoff hold — Zack framing)
def look_at(obj, target):
    d = Vector(target) - obj.location; obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.light_add(type='SUN', location=(4, -6, 8))
sun = bpy.context.object; sun.data.energy = 3.2; sun.rotation_euler = (math.radians(52), 0, math.radians(28))
bpy.ops.object.light_add(type='AREA', location=(-2.5, -3, 3.5))
fill = bpy.context.object; fill.name = "Fill"; fill.data.energy = 250; fill.data.color = (1.0, 0.92, 0.80)
fill.rotation_euler = (math.radians(65), 0, math.radians(-20))
bpy.ops.object.light_add(type='POINT', location=(1.35, 0.4, 1.6))
spill = bpy.context.object; spill.name = "DoorwaySpill"; spill.data.energy = 60; spill.data.color = (1.0, 0.78, 0.45)
bpy.ops.object.camera_add(location=(0.2, -8.5, 2.6))
cam = bpy.context.object; cam.data.lens = 34; scene.camera = cam  # wider: keeps character + jar in frame on the push-in

def key(obj, frame):
    obj.keyframe_insert("location", frame=frame)
    obj.keyframe_insert("rotation_euler", frame=frame)
    obj.keyframe_insert("scale", frame=frame)

def rotz(obj, deg, frame):
    obj.rotation_euler = (0, 0, math.radians(deg)); obj.keyframe_insert("rotation_euler", frame=frame)

# door: shut (tiny rattle) -> knock shake -> swing OPEN at twist (f398-440)
# big swing: negative Z rotation swings free edge toward camera/room
rotz(hinge, 0, 1); rotz(hinge, 1.5, 40); rotz(hinge, -1.0, 70); rotz(hinge, 0, 100)      # knob jiggle rattle
rotz(hinge, 3, 130); rotz(hinge, -2, 155); rotz(hinge, 0, 183)                            # shove rattle
rotz(hinge, 2, 210); rotz(hinge, -2, 235); rotz(hinge, 2, 250); rotz(hinge, 0, 293)        # pull/push/knock shake
rotz(hinge, 0, 398)
rotz(hinge, -8, 415); rotz(hinge, -105, 450); rotz(hinge, -98, 470)                        # THE NUDGE: swings wide
rotz(hinge, -100, 600)
rotz(hinge, -52, 680); rotz(hinge, -52, FRAME_END)                                         # eases to half-open loop end

# jar: hidden (scale 0) until punchline, hops in beside open door
jar.scale = (0.01, 0.01, 0.01); jar.keyframe_insert("scale", frame=1); jar.keyframe_insert("scale", frame=494)
jar.scale = (1.15, 1.15, 1.15); jar.keyframe_insert("scale", frame=512)
jar.scale = (1, 1, 1); jar.keyframe_insert("scale", frame=528); jar.keyframe_insert("scale", frame=FRAME_END)
jar.location = (2.15, 0.55, 0.28); jar.keyframe_insert("location", frame=495)
jar.location = (2.15, 0.55, 0); jar.keyframe_insert("location", frame=512); jar.keyframe_insert("location", frame=FRAME_END)
jar.rotation_euler = (0, 0, math.radians(-9)); jar.keyframe_insert("rotation_euler", frame=495)
jar.rotation_euler = (0, 0, math.radians(4)); jar.keyframe_insert("rotation_euler", frame=545)
jar.rotation_euler = (0, 0, 0); jar.keyframe_insert("rotation_euler", frame=620)

# character: reach to knob -> shove -> knock -> shrug/beg -> stare as it opens
# -> facepalm (head drop + hand to face) -> thumbs-up payoff hold
char.location = (-0.9, 0.2, 0); char.keyframe_insert("location", frame=1); char.keyframe_insert("location", frame=FRAME_END)
def arm(side, xdeg, zdeg, frame):
    arms[side].rotation_euler = (math.radians(xdeg), 0, math.radians(zdeg))
    arms[side].keyframe_insert("rotation_euler", frame=frame)
def head(xdeg, frame):
    head_pivot.rotation_euler = (math.radians(xdeg), 0, 0); head_pivot.keyframe_insert("rotation_euler", frame=frame)
arm("R", -70, -18, 1); arm("R", -78, -18, 60); arm("R", -70, -18, 100)        # hand on knob, jiggling
arm("R", -95, -10, 140); arm("R", -70, -18, 183)                              # shove harder
arm("R", -85, -22, 215); arm("R", -70, -18, 240); arm("R", -85, -22, 262); arm("R", -40, -8, 293)  # pull, knock, knock, give up
arm("R", -30, -55, 340); arm("R", -30, -55, 398)                              # begging shrug (both palms up)
arm("L", 0, 8, 1); arm("L", 0, 8, 293); arm("L", -30, 55, 340); arm("L", -30, 55, 398)
arm("L", 0, 8, 440)                                                           # arms drop as door swings
arm("R", -140, -14, 460); arm("R", -140, -14, 500)                            # stare / point at open door
arm("R", -165, -6, 545); arm("R", -165, -6, 610)                              # facepalm-ish: hand to brow, hold
arm("R", -170, 6, 650); arm("R", -170, 6, FRAME_END)                          # thumbs-up payoff
arm("L", 0, 8, 440); arm("L", 0, 8, FRAME_END)
head(0, 1); head(-14, 100)      # looking at knob/door
head(-4, 183); head(6, 293)     # frustrated at locked door
head(-22, 355); head(-22, 398)  # begging, looking up
head(-6, 450)                   # WIDE-EYED stare as it swings open
head(26, 530); head(26, 610)    # facepalm: head drops ("a jar. a door.")
head(-2, 720)

# doorway spill: dim while shut, flares warm as the door swings open
spill.data.energy = 18; spill.data.keyframe_insert("energy", frame=1); spill.data.keyframe_insert("energy", frame=398)
spill.data.energy = 95; spill.data.keyframe_insert("energy", frame=450); spill.data.keyframe_insert("energy", frame=600)
spill.data.energy = 45; spill.data.keyframe_insert("energy", frame=FRAME_END)

# camera: wide room -> gentle push-in (stays wide enough that the character at
# x=-0.9 and the jar at x=2.15 both remain in frame) -> payoff hold
cam.location = (0.2, -9.5, 3.2); look_at(cam, (0.3, 0.5, 1.3)); key(cam, 1)
cam.location = (0.2, -8.2, 2.6); look_at(cam, (0.35, 0.7, 1.25)); key(cam, 293)
cam.location = (0.25, -7.4, 2.2); look_at(cam, (0.4, 0.85, 1.2)); key(cam, 495)
cam.location = (0.25, -7.2, 2.15); look_at(cam, (0.4, 0.85, 1.2)); key(cam, FRAME_END)

print(f"DOOR PUN 3D SCENE OK frames=1-{FRAME_END} res={RES_X}x{RES_Y} out={OUT}")
print("MCP-ready: open this file in Blender with the Blender MCP server to tweak")
print("poses/camera interactively, then re-run this script/CI to render to MP4.")
