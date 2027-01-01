import bpy, math
from mathutils import Vector

# Stage 12: reusable ancient-epic temple and mountain environment.
# Run after the Jatayu character scripts. Rerunning replaces only this collection.
NAME = "JATAYU_STAGE_12_RAMAYANA_ENVIRONMENT"
old = bpy.data.collections.get(NAME)
if old:
    for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(old)
col = bpy.data.collections.new(NAME)
bpy.context.scene.collection.children.link(col)

def mat(name, color, metallic=0.0, rough=0.78):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (*color,1); m.use_nodes = True
    bs=m.node_tree.nodes.get("Principled BSDF")
    if bs:
        bs.inputs["Base Color"].default_value=(*color,1)
        bs.inputs["Metallic"].default_value=metallic
        bs.inputs["Roughness"].default_value=rough
    return m

stone=mat("Jatayu Env | warm sandstone",(0.34,0.22,0.13))
stone_light=mat("Jatayu Env | carved sandstone",(0.52,0.36,0.22))
dark=mat("Jatayu Env | deep temple shadow",(0.075,0.055,0.04))
ground=mat("Jatayu Env | ancient ochre ground",(0.19,0.12,0.065))
mountain=mat("Jatayu Env | distant blue slate",(0.10,0.16,0.19))
gold=mat("Jatayu Env | aged temple gold",(0.58,0.34,0.08),0.65,0.34)

def move_to_env(obj):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    col.objects.link(obj)
    return obj

def cube(name, loc, scale, material, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o=bpy.context.object; o.name=name; o.dimensions=scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new("Weathered stone edges","BEVEL"); mod.width=bevel; mod.segments=3
    return move_to_env(o)

def cylinder(name, loc, radius, depth, material, vertices=32):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    o=bpy.context.object; o.name=name; o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth=True
    return move_to_env(o)

def cone(name, loc, r1, r2, depth, material, vertices=32):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=loc)
    o=bpy.context.object; o.name=name; o.data.materials.append(material)
    return move_to_env(o)

# Broad presentation ground and layered distant mountain silhouettes.
cube("Environment | ancient stone platform",(0,0,-0.22),(18,14,0.4),ground,0.16)
for i,(x,y,z,sx,sy,sz) in enumerate([(-7,5,2,5,3,5),(0,7,2.5,6,3,6),(7,5,2,5,3,5)]):
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=sx, radius2=0.25, depth=sz, location=(x,y,z))
    o=bpy.context.object; o.name=f"Environment | distant mountain {i+1}"; o.data.materials.append(mountain); move_to_env(o)

# Temple gateway behind the character: two pillars, capitals, lintel and stepped crown.
for side in (-1,1):
    x=side*3.5
    cube(f"Temple | pillar base {side}",(x,1.5,0.38),(1.0,1.0,0.55),stone_light,0.08)
    cube(f"Temple | pillar shaft {side}",(x,1.5,2.0),(0.72,0.72,2.9),stone,0.06)
    for z in (0.85,2.9,3.35):
        cube(f"Temple | pillar carved band {side} {z}",(x,1.5,z),(0.92,0.92,0.16),stone_light,0.035)
    cylinder(f"Temple | pillar capital {side}",(x,1.5,3.52),0.62,0.28,gold)
cube("Temple | monumental lintel",(0,1.5,3.9),(8.0,0.9,0.55),stone_light,0.08)
cube("Temple | upper cornice",(0,1.5,4.25),(8.5,1.1,0.22),gold,0.04)
# Repeated shallow relief blocks suggest carved Ramayana-era stonework without fragile detail.
for i in range(11):
    x=-3.5+i*0.7
    cube(f"Temple | lintel relief {i+1}",(x,1.02,3.92),(0.38,0.055,0.28),stone,0.025)

# Low side plinths frame the hero while keeping the flight silhouette unobstructed.
for side in (-1,1):
    cube(f"Temple | side plinth {side}",(side*5.0,0.4,0.35),(1.2,2.6,0.7),stone_light,0.08)
    for z in (0.8,1.0):
        cube(f"Temple | side plinth trim {side} {z}",(side*5.0,0.4,z),(1.3,2.7,0.08),gold,0.02)

# Decorative fire bowls at the far edges (unlit props; lighting is Stage 13).
for side in (-1,1):
    cylinder(f"Temple | ceremonial brazier base {side}",(side*5.7,-1.2,0.2),0.38,0.35,stone)
    cone(f"Temple | ceremonial brazier bowl {side}",(side*5.7,-1.2,0.62),0.42,0.25,0.5,gold)

print("Stage 12 environment created: ancient temple gateway, sandstone platform and distant mountains.")
