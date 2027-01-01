import bpy
import math
from mathutils import Vector

# Run in Blender's Scripting workspace. Creates a clearly named, editable boss blockout.
bpy.ops.object.select_all(action='DESELECT')
collection = bpy.data.collections.get("RAVANA_STAGE_21_BOSS")
if collection is None:
    collection = bpy.data.collections.new("RAVANA_STAGE_21_BOSS")
    bpy.context.scene.collection.children.link(collection)

def move_to_collection(obj):
    for col in list(obj.users_collection):
        col.objects.unlink(obj)
    collection.objects.link(obj)
    return obj

def material(name, color, metallic=0.0, roughness=0.4):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat

gold = material("Ravana | antique gold", (0.62, 0.32, 0.055), 0.82, 0.24)
skin = material("Ravana | deep bronze", (0.19, 0.055, 0.035), 0.18, 0.34)
black = material("Ravana | dark hair", (0.018, 0.012, 0.02), 0.05, 0.5)
red = material("Ravana | royal crimson", (0.32, 0.012, 0.025), 0.2, 0.32)
ivory = material("Ravana | ivory tusks", (0.9, 0.78, 0.52), 0.05, 0.25)

def uv(name, loc, scale, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=loc)
    obj = move_to_collection(bpy.context.object)
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for poly in obj.data.polygons: poly.use_smooth = True
    return obj

def cone(name, loc, radius1, radius2, depth, mat):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=radius1, radius2=radius2, depth=depth, location=loc)
    obj = move_to_collection(bpy.context.object)
    obj.name = name
    obj.data.materials.append(mat)
    return obj

# Main armored torso and waist.
uv("Ravana | torso", (0, 0, 2.65), (0.92, 0.48, 1.12), skin)
uv("Ravana | chest armor", (0, -0.12, 3.05), (0.98, 0.48, 0.62), gold)
uv("Ravana | waist armor", (0, 0, 1.75), (0.78, 0.43, 0.28), gold)
uv("Ravana | crimson sash", (0, -0.46, 2.1), (0.75, 0.08, 0.38), red)
uv("Ravana | neck", (0, 0, 3.65), (0.34, 0.32, 0.38), skin)

# Central head plus ten-head silhouette: one central face and five paired side heads.
head_positions = [(0, 0, 4.25)]
for i in range(1, 6):
    x = 0.53 * i
    head_positions.extend([(-x, 0.02 + 0.035*i, 4.2 - 0.055*i),
                           (x, 0.02 + 0.035*i, 4.2 - 0.055*i)])
for index, pos in enumerate(head_positions[:11]):
    head = uv("Ravana | head %02d" % (index+1), pos, (0.36, 0.34, 0.43), skin)
    # Crown and jewel on each head.
    cone("Ravana | crown %02d" % (index+1), (pos[0], pos[1], pos[2]+0.43), 0.27, 0.08, 0.48, gold)
    uv("Ravana | crown gem %02d" % (index+1), (pos[0], pos[1]-0.29, pos[2]+0.47), (0.075, 0.035, 0.09), red)
    # Eye pair on front-facing surface.
    for side in (-1, 1):
        uv("Ravana | eye", (pos[0]+side*0.13, pos[1]-0.31, pos[2]+0.05), (0.055, 0.035, 0.045), ivory)
    cone("Ravana | tusk", (pos[0], pos[1]-0.31, pos[2]-0.22), 0.045, 0.008, 0.18, ivory)

# Four visible arms (additional arms can be added during final sculpt).
for side in (-1, 1):
    uv("Ravana | shoulder", (side*0.95, 0, 3.25), (0.38, 0.38, 0.42), gold)
    arm = uv("Ravana | upper arm", (side*1.28, 0, 2.85), (0.24, 0.25, 0.62), skin)
    arm.rotation_euler[1] = side * math.radians(22)
    uv("Ravana | forearm", (side*1.52, -0.02, 2.25), (0.22, 0.23, 0.55), skin)
    uv("Ravana | armlet", (side*1.22, -0.02, 3.08), (0.3, 0.28, 0.12), gold)
    uv("Ravana | wrist cuff", (side*1.52, -0.02, 1.92), (0.27, 0.27, 0.12), gold)

# Lower body and boots.
for side in (-1, 1):
    uv("Ravana | thigh", (side*0.42, 0, 1.25), (0.34, 0.38, 0.62), skin)
    uv("Ravana | greave", (side*0.42, -0.05, 0.62), (0.3, 0.34, 0.52), gold)
    uv("Ravana | boot", (side*0.42, -0.2, 0.18), (0.36, 0.5, 0.2), black)

# Ornamental back halo.
bpy.ops.mesh.primitive_torus_add(major_radius=1.5, minor_radius=0.075, major_segments=64, minor_segments=12, location=(0, 0.48, 4.0))
halo = move_to_collection(bpy.context.object)
halo.name = "Ravana | royal back halo"
halo.data.materials.append(gold)
halo.rotation_euler[0] = math.radians(90)

# Ground reference.
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, -0.04))
ground = move_to_collection(bpy.context.object)
ground.name = "Ravana | staging ground"
ground.data.materials.append(black)

bpy.ops.object.select_all(action='DESELECT')
for obj in collection.objects: obj.select_set(True)
bpy.context.view_layer.objects.active = next(iter(collection.objects), None)
print("Ravana Stage 21 blockout created. Refine proportions, sculpt faces, rig and retopologize before production use.")
