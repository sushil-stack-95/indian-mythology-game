import bpy, math
from mathutils import Vector

# Jatayu Stage 11: procedural feather materials, beak finish and eye details.
# Run after Stage 1. Optional: run Stage 10 first for more feather objects.
# Safe to rerun: the detail collection is replaced; existing character meshes remain.

DETAILS = "JATAYU_STAGE_11_EYE_DETAILS"
old = bpy.data.collections.get(DETAILS)
if old:
    for obj in list(old.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(old)
details = bpy.data.collections.new(DETAILS)
bpy.context.scene.collection.children.link(details)

def make_surface(name, color, metallic=0.0, roughness=0.55, noise_scale=85.0, bump_strength=0.12):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = roughness
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = noise_scale
    tex.inputs["Detail"].default_value = 3.0
    tex.inputs["Roughness"].default_value = 0.72
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.025
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
    nt.links.new(bs.outputs["BSDF"], out.inputs["Surface"])
    return m

feather_mats = [
    make_surface("Jatayu | satin chestnut feather", (0.19,0.055,0.018), roughness=0.48, noise_scale=115, bump_strength=0.10),
    make_surface("Jatayu | bronze feather sheen", (0.38,0.145,0.035), roughness=0.42, noise_scale=105, bump_strength=0.10),
    make_surface("Jatayu | sunlit feather edges", (0.55,0.28,0.075), roughness=0.4, noise_scale=95, bump_strength=0.08),
]
ivory_mat = make_surface("Jatayu | ivory head plumage", (0.62,0.58,0.49), roughness=0.68, noise_scale=130, bump_strength=0.08)
beak_mat = make_surface("Jatayu | polished amber horn", (0.68,0.29,0.035), metallic=0.12, roughness=0.3, noise_scale=42, bump_strength=0.06)
eye_mat = make_surface("Jatayu | deep amber glossy eyes", (0.95,0.31,0.012), metallic=0.05, roughness=0.16, noise_scale=18, bump_strength=0.015)
black_mat = make_surface("Jatayu | obsidian pupil", (0.006,0.003,0.002), metallic=0.05, roughness=0.12, noise_scale=20, bump_strength=0.01)
glint_mat = make_surface("Jatayu | eye catchlight", (1.0,0.92,0.72), metallic=0.0, roughness=0.08, noise_scale=10, bump_strength=0.0)

def replace_slot(obj, mat):
    if obj.data and hasattr(obj.data, "materials"):
        if len(obj.data.materials):
            obj.data.materials[0] = mat
        else:
            obj.data.materials.append(mat)

# Reassign a controlled, coherent finish to the Stage 1 blockout and Stage 10 layers.
for obj in bpy.context.scene.objects:
    n = obj.name.lower()
    if "jatayu" not in n:
        continue
    if any(k in n for k in ("eye","pupil")):
        continue
    if any(k in n for k in ("beak","horn")):
        replace_slot(obj, beak_mat)
    elif any(k in n for k in ("head","neck","crest","nape")):
        replace_slot(obj, ivory_mat)
    elif any(k in n for k in ("feather","plumage","covert","alula","wing")):
        idx = sum(ord(c) for c in obj.name) % len(feather_mats)
        replace_slot(obj, feather_mats[idx])

# Eye catchlights are separate small spheres, parented to the head bone when available.
rig = bpy.data.objects.get("JATAYU_RIG | Stage 1")
for side, label in ((-1,"L"), (1,"R")):
    eye = bpy.data.objects.get("JATAYU | amber eye")
    pupil = bpy.data.objects.get("JATAYU | pupil")
    # The base script names both eyes identically; find by position to keep both sides distinct.
    candidates = [o for o in bpy.context.scene.objects if o.name.startswith("JATAYU | amber eye")]
    for obj in candidates:
        replace_slot(obj, eye_mat)
    pupils = [o for o in bpy.context.scene.objects if o.name.startswith("JATAYU | pupil")]
    for obj in pupils:
        replace_slot(obj, black_mat)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8,
        radius=0.022, location=(side*0.285,-0.421,4.135))
    glint = bpy.context.object
    glint.name = "Jatayu eye catchlight " + label
    glint.data.materials.append(glint_mat)
    for poly in glint.data.polygons:
        poly.use_smooth = True
    # Move object into the dedicated details collection.
    for c in list(glint.users_collection):
        c.objects.unlink(glint)
    details.objects.link(glint)
    if rig and rig.data.bones.get("neck_head"):
        glint.parent = rig
        glint.parent_type = "BONE"
        glint.parent_bone = "neck_head"

# Small nostril accents, kept subtle so they do not read as human facial features.
nostril_mat = make_surface("Jatayu | nostril shadow", (0.12,0.045,0.008), roughness=0.48, noise_scale=25, bump_strength=0.0)
for side, label in ((-1,"L"), (1,"R")):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8,
        radius=0.025, location=(side*0.105,-0.57,3.985))
    nostril = bpy.context.object
    nostril.name = "Jatayu beak nostril " + label
    nostril.scale = (0.75,0.45,1.0)
    nostril.data.materials.append(nostril_mat)
    for c in list(nostril.users_collection):
        c.objects.unlink(nostril)
    details.objects.link(nostril)
    if rig and rig.data.bones.get("neck_head"):
        nostril.parent = rig
        nostril.parent_type = "BONE"
        nostril.parent_bone = "neck_head"

print("Jatayu Stage 11 materials and eye details applied.")
print("Check eye catchlight placement and material response in the target renderer before export.")
