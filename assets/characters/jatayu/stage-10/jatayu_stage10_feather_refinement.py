import bpy, math
from mathutils import Vector

# Jatayu Stage 10: additive feather layering and silhouette refinement.
# Run Stage 1 first. Stage 2 regalia may be run before or after this script.
# This script replaces only its own refinement collection and does not delete the base rig.

COLLECTION_NAME = "JATAYU_STAGE_10_FEATHER_REFINEMENT"
old = bpy.data.collections.get(COLLECTION_NAME)
if old:
    for obj in list(old.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(old)

col = bpy.data.collections.new(COLLECTION_NAME)
bpy.context.scene.collection.children.link(col)

def material(name, color, roughness=0.62):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    if bs:
        bs.inputs["Base Color"].default_value = (*color, 1)
        bs.inputs["Roughness"].default_value = roughness
    return m

brown_dark = material("Jatayu | feather umber", (0.105, 0.032, 0.012))
brown = material("Jatayu | feather mahogany", (0.23, 0.075, 0.022))
brown_warm = material("Jatayu | feather copper", (0.39, 0.16, 0.045))
gold_brown = material("Jatayu | feather sunlit bronze", (0.56, 0.29, 0.085))
ivory = material("Jatayu | feather ivory detail", (0.72, 0.68, 0.57))

def feather(name, start, end, width, mat, curve=0.0, thickness=0.018):
    s, e = Vector(start), Vector(end)
    d = e - s
    side = Vector((-d.z, 0, d.x))
    if side.length < 1e-5:
        side = Vector((1, 0, 0))
    else:
        side.normalize()
    mid = s + d * 0.52 + Vector((0, curve, 0))
    ridge = mid + Vector((0, -thickness, 0))
    verts = [s, mid + side*width, e, mid - side*width, ridge]
    faces = [(0,1,4),(1,2,4),(2,3,4),(3,0,4)]
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    sol = obj.modifiers.new("Feather body", "SOLIDIFY")
    sol.thickness = thickness
    bev = obj.modifiers.new("Rounded feather edge", "BEVEL")
    bev.width = 0.008
    bev.segments = 2
    for p in mesh.polygons:
        p.use_smooth = True
    return obj

rig = bpy.data.objects.get("JATAYU_RIG | Stage 1")
def attach(obj, bone):
    if rig:
        obj.parent = rig
        obj.parent_type = "BONE"
        obj.parent_bone = bone

# Overlapping secondary and tertiary coverts soften the wing's blockout silhouette.
for sign, side in ((-1, "L"), (1, "R")):
    # Broad secondary feather row, layered from shoulder toward the wrist.
    for i in range(13):
        t = i / 12
        x0 = sign * (0.62 + 0.105*i)
        x1 = sign * (1.05 + 1.05*t)
        z0 = 3.12 - 0.28*t
        z1 = 3.30 + 0.46*math.sin(t*math.pi*0.9) - 0.26*t
        m = (brown_warm, brown, gold_brown)[i % 3]
        obj = feather(f"Jatayu {side} wing secondary {i+1:02d}",
                      (x0,-0.155,z0), (x1,-0.16,z1), 0.115, m, -0.025)
        attach(obj, "wing_"+side)

    # Small overlapping shoulder coverts create a denser, natural feather transition.
    for row in range(3):
        for i in range(8):
            x = sign * (0.62 + i*0.115)
            z = 3.22 - row*0.13 - i*0.018
            obj = feather(f"Jatayu {side} shoulder covert R{row+1} F{i+1}",
                          (x,-0.205,z), (x+sign*0.28,-0.21,z+0.10),
                          0.072, brown_dark if (i+row)%3==0 else brown_warm, -0.012)
            attach(obj, "wing_"+side)

    # Alula: short thumb feathers at the leading edge.
    for i in range(3):
        x = sign*(1.75 + i*0.10)
        obj = feather(f"Jatayu {side} alula {i+1}",
                      (x,-0.19,3.42-i*0.045),
                      (x+sign*0.34,-0.19,3.60-i*0.06),
                      0.065, gold_brown if i==1 else brown, -0.01)
        attach(obj, "wing_tip_"+side)

# Fine layered breast plumage, arranged as overlapping tapered feather scales.
for row in range(5):
    z = 2.18 + row*0.19
    count = 9 if row % 2 == 0 else 8
    for i in range(count):
        x = (i-(count-1)/2)*0.125
        start = (x,-0.485,z+0.08)
        end = (x*1.08,-0.50,z-0.12)
        m = ivory if row == 4 and i in (3,4,5) else (brown_warm if (i+row)%3 else gold_brown)
        obj = feather(f"Jatayu breast plumage R{row+1} F{i+1}", start, end, 0.055, m, -0.008)
        attach(obj, "body")

# Layered nape feathers add a more bird-like transition from head to neck.
for row in range(3):
    for i in range(7):
        x = (i-3)*0.095
        obj = feather(f"Jatayu nape feather R{row+1} F{i+1}",
                      (x,0.20,3.92-row*0.13),
                      (x*1.12,0.22,3.70-row*0.13),
                      0.052, ivory if row==0 else brown_warm, 0.012)
        attach(obj, "neck_head")

print("Jatayu Stage 10 feather refinement created.")
print("Review from front, side and flight poses; adjust overlaps and bone parenting on the final sculpt.")
