"""Graphics v2: GLB character + real CC0 textures + wall-layer story set.
Assets expected in ./assets_v2/: Soldier.glb, brick_4_diff_1k.jpg, brick_4_nor_gl_1k.jpg,
grass_ground_diff_1k.jpg, grass_ground_nor_gl_1k.jpg (all optional; procedural fallback).
Env: RES_X RES_Y SAMPLES OUTPUT_DIR ASSETS_DIR
"""
import bpy, os, math
from mathutils import Vector

RES_X=int(os.environ.get("RES_X","720")); RES_Y=int(os.environ.get("RES_Y","1280"))
OUT=os.environ.get("OUTPUT_DIR", os.path.join(os.getcwd(),"diorama2_frames")); os.makedirs(OUT,exist_ok=True)
ASSETS=os.environ.get("ASSETS_DIR", os.path.join(os.getcwd(),"assets_v2"))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()

def texmat(name, c1, c2, scale=6.0, rough=0.9):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=rough
    tex=nt.nodes.new("ShaderNodeTexNoise"); tex.inputs["Scale"].default_value=scale; tex.inputs["Detail"].default_value=5.0
    ramp=nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color=(*c1,1); ramp.color_ramp.elements[1].color=(*c2,1)
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    return m

def imgmat(name, diff, normal=None, repeat=3.0, rough=0.9):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=rough
    mapping=nt.nodes.new("ShaderNodeMapping"); mapping.inputs["Scale"].default_value=(repeat,repeat,repeat)
    coord=nt.nodes.new("ShaderNodeTexCoord")
    tex=nt.nodes.new("ShaderNodeTexImage"); tex.image=bpy.data.images.load(diff)
    nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"]); nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if normal and os.path.exists(normal):
        ntex=nt.nodes.new("ShaderNodeTexImage"); ntex.image=bpy.data.images.load(normal); ntex.image.colorspace_settings.name='Non-Color'
        nrm=nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(mapping.outputs["Vector"], ntex.inputs["Vector"])
        nt.links.new(ntex.outputs["Color"], nrm.inputs["Color"]); nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    return m

scene=bpy.context.scene
try: scene.render.engine='BLENDER_EEVEE_NEXT'
except TypeError: scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x,scene.render.resolution_y=RES_X,RES_Y; scene.render.resolution_percentage=100
scene.render.fps=24; scene.frame_start,scene.frame_end=1,120
scene.render.image_settings.file_format='PNG'; scene.render.filepath=os.path.join(OUT,"frame_")
try: scene.eevee.taa_render_samples=int(os.environ.get("SAMPLES","32"))
except Exception: pass
world=bpy.data.worlds.new("Sky"); scene.world=world; world.use_nodes=True
bg=world.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.45,0.65,0.95,1.0); bg.inputs[1].default_value=1.0

def P(*parts): return os.path.join(ASSETS,*parts)
brick_diff, brick_nor = P("brick_4_diff_1k.jpg"), P("brick_4_nor_gl_1k.jpg")
grass_diff, grass_nor = P("grass_ground_diff_1k.jpg"), P("grass_ground_nor_gl_1k.jpg")
BRICK = imgmat("BrickReal", brick_diff, brick_nor, 6.0) if os.path.exists(brick_diff) else texmat("BrickProc",(0.45,0.18,0.10),(0.68,0.32,0.18),14)
GRASS = imgmat("GrassReal", grass_diff, grass_nor, 7.0, 1.0) if os.path.exists(grass_diff) else texmat("GrassProc",(0.16,0.38,0.12),(0.35,0.58,0.20),9)
CONC=texmat("Concrete",(0.55,0.56,0.58),(0.74,0.74,0.76),5)
INSUL=texmat("Insulation",(0.85,0.62,0.10),(0.98,0.78,0.25),7)
WOOD=texmat("Wood",(0.42,0.26,0.12),(0.62,0.42,0.22),8)
DARK=texmat("Window",(0.05,0.10,0.18),(0.12,0.22,0.38),3,0.25)

def box(name, loc, dims, material, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=dims; o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot!=(0,0,0): o.rotation_euler=rot
    o.data.materials.append(material); return o

# ground + plinth
box("Ground",(0,0,-0.06),(26,26,0.12),GRASS)
box("Foundation",(0,0.4,0.25),(5.4,4.4,0.5),CONC)
# house body + wall layer cutaway slabs (front)
box("HouseBody",(0,0.5,2.0),(4.4,3.4,3.0),CONC)
box("LayerBrick",(0,-1.32,2.0),(4.5,0.24,3.1),BRICK)
box("LayerInsulation",(0,-1.08,2.0),(4.5,0.22,3.1),INSUL)
box("LayerConcrete",(0,-0.86,2.0),(4.5,0.20,3.1),CONC)
for i,x in enumerate([-1.35,1.35]): box(f"Window{i}",(x,-1.48,2.4),(1.05,0.08,1.15),DARK)
box("Door",(0,-1.48,1.15),(0.95,0.08,1.9),WOOD)
# proper pitched roof: triangular prism (ridge along Y)
def prism(name, cx, cy, z_base, z_ridge, half_w, y0, y1, material):
    import bmesh
    verts=[(cx-half_w,y0,z_base),(cx+half_w,y0,z_base),(cx,y0,z_ridge),
           (cx-half_w,y1,z_base),(cx+half_w,y1,z_base),(cx,y1,z_ridge)]
    faces=[(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)]
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    ob=bpy.data.objects.new(name,me); scene.collection.objects.link(ob); ob.data.materials.append(material); return ob
prism("RoofPrism", 0, 0, 3.45, 4.95, 2.65, -1.55, 2.55, texmat("RoofM",(0.20,0.24,0.34),(0.32,0.38,0.52),10))
box("Chimney",(1.35,0.9,4.75),(0.55,0.55,1.4),BRICK)
# surroundings per story: workbench with tools + brick stack + barrel + fence posts
box("Workbench",(-3.6,-1.6,0.75),(2.4,0.9,0.18),WOOD)
for i,(dx,dy) in enumerate([(-1.0,-0.3),(1.0,-0.3),(-1.0,0.3),(1.0,0.3)]):
    box(f"BenchLeg{i}",(-3.6+dx,-1.6+dy,0.35),(0.16,0.16,0.7),WOOD)
for i in range(5): box(f"BrickStack{i}",(-3.4+(i%3)*0.55,-0.7,0.32+(i//3)*0.26),(0.5,0.24,0.24),BRICK,rot=(0,0,0.06*i))
bpy.ops.mesh.primitive_cylinder_add(radius=0.42,depth=1.05,location=(3.4,-1.8,0.62),vertices=24)
barrel=bpy.context.object; barrel.name="Barrel"; barrel.data.materials.append(texmat("BarrelM",(0.15,0.35,0.55),(0.25,0.5,0.7),6))
for i in range(5):
    box(f"Fence{i}",(-4.5+i*2.2,3.6,0.7),(0.16,0.16,1.3),WOOD)
box("FenceRail",(0,3.6,0.95),(9.2,0.1,0.14),WOOD)

# character from GLB (rigged humanoid), grouped + normalized to 1.8m at target spot
char_root=None
glb=P("Soldier.glb")
if os.path.exists(glb):
    from mathutils import Matrix
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    new=[o for o in bpy.data.objects if o not in before]
    roots=[o for o in new if o.parent is None]
    grp=bpy.data.objects.new("CharGroup", None); scene.collection.objects.link(grp)
    bpy.context.view_layer.update()
    for rt in roots:
        mw=rt.matrix_world.copy()
        rt.parent=grp
        rt.matrix_parent_inverse=Matrix.Identity(4)
        rt.matrix_world=mw
    bpy.context.view_layer.update()
    def bbox(objs):
        mn=[1e9]*3; mx=[-1e9]*3
        for o in objs:
            if o.type=='MESH':
                for c in o.bound_box:
                    w=o.matrix_world @ Vector(c)
                    for i in range(3): mn[i]=min(mn[i],w[i]); mx[i]=max(mx[i],w[i])
        return mn,mx
    mn,mx=bbox(new); h=max(mx[2]-mn[2],0.01); sc=1.8/h
    grp.scale=(sc,sc,sc); bpy.context.view_layer.update()
    mn,mx=bbox(new)
    cx=(mn[0]+mx[0])/2; cy=(mn[1]+mx[1])/2
    grp.location=Vector((1.9-cx, -2.9-cy, -mn[2]))
    grp.rotation_euler=(0,0,math.radians(18))
    char_root=grp
    print(f"GLB character grouped: {len(new)} objects, roots={len(roots)}, h={h:.2f} scale={sc:.3f}")
else:
    print("GLB MISSING, primitives only")

bpy.ops.object.light_add(type='SUN', location=(6,-7,10))
sun=bpy.context.object; sun.data.energy=3.4; sun.rotation_euler=(math.radians(52),0,math.radians(32))
bpy.ops.object.camera_add(location=(9.5,-10.5,7.0))
cam=bpy.context.object; cam.data.lens=40; scene.camera=cam
def look(obj,t): 
    d=Vector(t)-obj.location; obj.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
look(cam,(0,0,1.6))
cam.keyframe_insert("location",frame=1); cam.keyframe_insert("rotation_euler",frame=1)
cam.location=(7.6,-8.6,5.6); look(cam,(-0.4,-0.4,1.4))
cam.keyframe_insert("location",frame=120); cam.keyframe_insert("rotation_euler",frame=120)
print(f"GRAPHICS V2 OK res={RES_X}x{RES_Y} out={OUT} assets={ASSETS}")