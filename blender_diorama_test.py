"""Graphics test: textured house-wall diorama (BIM-style cutaway), iso camera.
Render: blender -b --factory-startup -noaudio -P blender_diorama_test.py -o out/frame_ -f 1
Env: RES_X RES_Y SAMPLES OUTPUT_DIR FRAME
"""
import bpy, os, math, random
random.seed(7)
RES_X=int(os.environ.get("RES_X","720")); RES_Y=int(os.environ.get("RES_Y","1280"))
OUT=os.environ.get("OUTPUT_DIR", os.path.join(os.getcwd(),"diorama_frames")); os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()

def texmat(name, c1, c2, scale=6.0, rough=0.9):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=rough
    tex=nt.nodes.new("ShaderNodeTexNoise"); tex.inputs["Scale"].default_value=scale; tex.inputs["Detail"].default_value=5.0
    ramp=nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color=(*c1,1); ramp.color_ramp.elements[1].color=(*c2,1)
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bump=nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=0.35
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m

scene=bpy.context.scene
try:
    scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError:
    scene.render.engine='BLENDER_EEVEE'  # Blender 5.0 renamed enum
scene.render.resolution_x,scene.render.resolution_y=RES_X,RES_Y; scene.render.resolution_percentage=100
scene.render.fps=24; scene.frame_start,scene.frame_end=1,120
scene.render.image_settings.file_format='PNG'; scene.render.filepath=os.path.join(OUT,"frame_")
try: scene.eevee.taa_render_samples=int(os.environ.get("SAMPLES","32"))
except Exception: pass
world=bpy.data.worlds.new("Sky"); scene.world=world; world.use_nodes=True
world.node_tree.nodes["Background"].inputs[0].default_value=(0.45,0.65,0.95,1.0)
world.node_tree.nodes["Background"].inputs[1].default_value=1.0

GRASS=texmat("Grass",(0.16,0.38,0.12),(0.35,0.58,0.20),9)
BRICK=texmat("Brick",(0.45,0.18,0.10),(0.68,0.32,0.18),14)
CONC=texmat("Concrete",(0.55,0.56,0.58),(0.72,0.72,0.74),5)
INSUL=texmat("Insulation",(0.85,0.62,0.10),(0.98,0.78,0.25),7)
WOOD=texmat("Wood",(0.42,0.26,0.12),(0.62,0.42,0.22),8)
ROOFM=texmat("Roof",(0.20,0.24,0.34),(0.32,0.38,0.52),10)
DARK=texmat("Window",(0.05,0.10,0.18),(0.12,0.22,0.38),3,0.25)

def box(name, loc, dims, material, rotz=0):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=dims; o.rotation_euler=(0,0,rotz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material); return o

# plinth + grass top
box("Plinth",(0,0,-0.35),(7.2,7.2,0.7),CONC)
box("GrassTop",(0,0,0.06),(6.8,6.8,0.22),GRASS)
# house: layered wall cutaway block (front face sliced: brick | insulation | concrete visible)
# main block
box("HouseBody",(0,0.4,1.7),(4.2,3.4,3.2),CONC)
# front wall layers (thin slabs proud of front face, cutaway stack)
box("LayerBrick",(0,-1.38,1.7),(4.3,0.22,3.3),BRICK)
box("LayerInsulation",(0,-1.17,1.7),(4.3,0.20,3.3),INSUL)
box("LayerConcrete",(0,-0.98,1.7),(4.3,0.18,3.3),CONC)
# windows (dark insets on front)
for i,x in enumerate([-1.3,1.3]):
    box(f"Window{i}",(x,-1.52,2.1),(1.1,0.08,1.2),DARK)
# door
box("Door",(0,-1.52,0.95),(0.95,0.08,1.9),WOOD)
# roof: two slabs pitched
for i,(x,rz) in enumerate([(-1.15,math.radians(38)),(1.15,math.radians(-38))]):
    r=box(f"Roof{i}",(x,0.4,3.85),(2.9,4.0,0.18),ROOFM,rotz=0)
    r.rotation_euler=(0,rz,0)
# chimney
box("Chimney",(1.5,0.9,4.3),(0.55,0.55,1.3),BRICK)
# trees: trunk + foliage spheres textured
TRUNK=texmat("Trunk",(0.30,0.19,0.09),(0.45,0.30,0.16),8)
LEAF=texmat("Leaves",(0.12,0.32,0.10),(0.30,0.52,0.18),11)
for i,(x,y) in enumerate([(-2.7,-2.2),(2.8,-2.4),(-2.9,2.6)]):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.11,depth=1.1,location=(x,y,0.65),vertices=10)
    t=bpy.context.object; t.name=f"Trunk{i}"; t.data.materials.append(TRUNK)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.62,location=(x,y,1.55),segments=20,ring_count=12)
    c=bpy.context.object; c.name=f"Canopy{i}"; c.scale=(1,1,1.15); c.data.materials.append(LEAF)
    for p in c.data.polygons: p.use_smooth=True
# path
box("Path",(0,-2.6,0.20),(1.1,2.2,0.08),CONC)
# loose bricks stack near cutaway
for i in range(4):
    box(f"BrickPile{i}",(-2.5+i*0.55,-1.9,0.32),(0.5,0.24,0.22),BRICK,rotz=random.uniform(-0.3,0.3))

bpy.ops.object.light_add(type='SUN', location=(6,-7,10))
sun=bpy.context.object; sun.data.energy=3.2; sun.rotation_euler=(math.radians(52),0,math.radians(32))
bpy.ops.object.camera_add(location=(8.5,-9.5,7.5))
cam=bpy.context.object; cam.data.lens=38; scene.camera=cam
from mathutils import Vector
d=Vector((0,0,1.4))-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
print(f"DIORAMA OK res={RES_X}x{RES_Y} out={OUT}")