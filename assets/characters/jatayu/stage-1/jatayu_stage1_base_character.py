import bpy, math
from mathutils import Vector

# Jatayu Stage 1: procedural base character + simple pose rig
# Run in Blender 4.x: Scripting > Open > Run Script.

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def mat(name, color, metallic=0.0, rough=0.55):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Metallic'].default_value = metallic
    bs.inputs['Roughness'].default_value = rough
    return m

feather = mat('Feathers | warm chestnut', (0.20,0.075,0.025), 0.0, 0.72)
feather_mid = mat('Feathers | bronze brown', (0.36,0.15,0.045), 0.0, 0.68)
feather_light = mat('Feathers | golden brown highlights', (0.55,0.29,0.075), 0.05, 0.58)
head_mat = mat('Head feathers | ivory grey', (0.62,0.58,0.48), 0.0, 0.8)
beak_mat = mat('Beak | warm ivory', (0.85,0.48,0.06), 0.05, 0.38)
claw_mat = mat('Talons | dark horn', (0.12,0.07,0.035), 0.0, 0.38)
eye_mat = mat('Eyes | amber', (0.95,0.42,0.025), 0.15, 0.22)
black = mat('Pupil', (0.008,0.005,0.003), 0.0, 0.2)

def uv(name, loc, scale, material, seg=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if material:
        o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def cone_between(name, a, b, r1, r2, material, verts=16):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d.length, location=(a+b)/2)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z','Y')
    if material:
        o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def feather_shape(name, start, end, width, material, curve=0.0):
    s, e = Vector(start), Vector(end)
    direction = e - s
    side = Vector((-direction.z, 0, direction.x))
    if side.length < 0.001:
        side = Vector((0,1,0))
    else:
        side.normalize()
    mid = s + direction*0.52 + Vector((0,curve,0))
    verts = [s, mid+side*width, e, mid-side*width, mid+Vector((0,curve*0.35,0))]
    faces = [(0,1,4),(1,2,4),(2,3,4),(3,0,4)]
    mesh = bpy.data.meshes.new(name+'Mesh')
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    solid = obj.modifiers.new('Feather thickness', 'SOLIDIFY')
    solid.thickness = 0.025
    bevel = obj.modifiers.new('Soft feather edges', 'BEVEL')
    bevel.width = 0.012
    bevel.segments = 2
    return obj

parts = []
def add(o):
    parts.append(o)
    return o

# Main body, neck and head
add(uv('JATAYU | torso', (0,0,2.35), (0.72,0.48,1.12), feather))
add(uv('JATAYU | chest plumage', (0,-0.34,2.55), (0.62,0.22,0.78), feather_mid))
add(uv('JATAYU | abdomen', (0,0.02,1.75), (0.52,0.42,0.62), feather))
add(cone_between('JATAYU | neck', (0,0,3.0), (0,-0.02,3.85), 0.34,0.24,head_mat,24))
add(uv('JATAYU | head', (0,-0.04,4.02), (0.43,0.38,0.48), head_mat))

for side in (-1,1):
    add(uv('JATAYU | amber eye', (side*0.29,-0.365,4.10), (0.105,0.055,0.12), eye_mat,20,12))
    add(uv('JATAYU | pupil', (side*0.30,-0.414,4.10), (0.042,0.025,0.065), black,16,10))
    add(cone_between('JATAYU | brow ridge', (side*0.18,-0.38,4.24), (side*0.40,-0.30,4.20), 0.07,0.035,feather_mid,12))

add(cone_between('JATAYU | beak upper', (0,-0.38,4.00), (0,-0.83,3.93), 0.23,0.12,beak_mat,24))
add(cone_between('JATAYU | beak hook', (0,-0.80,3.94), (0,-0.72,3.70), 0.12,0.015,beak_mat,20))
add(uv('JATAYU | lower beak', (0,-0.65,3.78), (0.17,0.18,0.08), beak_mat))

for i in range(5):
    x = (i-2)*0.12
    add(feather_shape('Head crest feather', (x,-0.02,4.34), (x*1.15,-0.05,4.70+0.05*(2-abs(i-2))), 0.07, head_mat, -0.02))

# Broad wings with individually separated feather pieces
for sign, label in ((-1,'L'),(1,'R')):
    add(uv(f'JATAYU | {label} wing shoulder', (sign*0.58,0.02,2.95), (0.34,0.28,0.42), feather_mid))
    for i in range(12):
        t = i/11
        sx = sign*(0.55+0.05*i)
        ex = sign*(1.25+1.05*t)
        sz = 3.05+0.22*math.sin(t*math.pi)-0.52*t
        ez = 3.30+0.72*math.sin(t*math.pi*0.82)-0.30*t
        add(feather_shape(f'JATAYU | {label} primary feather {i+1}', (sx,0.04,sz), (ex,0.04,ez), 0.15-0.035*t, feather_light if i%3==0 else feather_mid))
    for i in range(8):
        x = sign*(0.68+i*0.13)
        add(feather_shape(f'JATAYU | {label} covert {i+1}', (x,-0.10,3.05-0.025*i), (x+sign*0.42,-0.10,3.22-0.02*i), 0.11, feather if i%2 else feather_light))

# Tail fan
for i in range(7):
    x = (i-3)*0.14
    add(feather_shape(f'JATAYU | tail feather {i+1}', (x,0.28,1.72), (x*1.55,0.55,0.85-0.08*abs(i-3)), 0.12, feather_mid if i%2 else feather_light))

# Legs and hooked talons
for sign, label in ((-1,'L'),(1,'R')):
    add(cone_between(f'JATAYU | {label} upper leg', (sign*0.34,0.0,1.55), (sign*0.38,-0.02,1.05), 0.17,0.13,feather_mid,18))
    add(cone_between(f'JATAYU | {label} lower leg', (sign*0.38,-0.02,1.08), (sign*0.40,-0.24,0.62), 0.13,0.11,feather_mid,18))
    add(uv(f'JATAYU | {label} foot', (sign*0.40,-0.30,0.55), (0.25,0.30,0.13), beak_mat))
    for j in range(3):
        x = sign*0.40+(j-1)*0.14
        add(cone_between(f'JATAYU | {label} talon {j+1}', (x,-0.42,0.54), (x,-0.78,0.34), 0.075,0.012,claw_mat,14))
    add(cone_between(f'JATAYU | {label} rear talon', (sign*0.40,-0.10,0.55), (sign*0.40,-0.02,0.30), 0.06,0.01,claw_mat,12))

# Layered chest/torso feather accents
for row in range(4):
    z = 2.0+row*0.28
    for i in range(7):
        x = (i-3)*0.15
        add(feather_shape('Torso layered feather', (x,-0.40,z), (x*1.08,-0.43,z-0.24), 0.075, feather_mid if (i+row)%2 else feather_light))

# Armature controls
bpy.ops.object.armature_add(enter_editmode=True, location=(0,0,0))
rig = bpy.context.object
rig.name = 'JATAYU_RIG | Stage 1'
arm = rig.data
arm.name = 'JatayuArmature'
root = arm.edit_bones[0]
root.name = 'root'
root.head, root.tail = (0,0,0.2), (0,0,1.2)
body = arm.edit_bones.new('body')
body.head, body.tail, body.parent = (0,0,1.2), (0,0,2.8), root
neck = arm.edit_bones.new('neck_head')
neck.head, neck.tail, neck.parent = (0,0,2.8), (0,0,4.25), body

for sign, label in ((-1,'L'),(1,'R')):
    wing = arm.edit_bones.new('wing_'+label)
    wing.head, wing.tail, wing.parent = (sign*0.48,0,2.95), (sign*2.1,0,3.35), body
    tip = arm.edit_bones.new('wing_tip_'+label)
    tip.head, tip.tail, tip.parent = (sign*2.1,0,3.35), (sign*2.5,0,3.25), wing
    leg = arm.edit_bones.new('leg_'+label)
    leg.head, leg.tail, leg.parent = (sign*0.34,0,1.55), (sign*0.4,-0.24,0.62), body
    foot = arm.edit_bones.new('foot_'+label)
    foot.head, foot.tail, foot.parent = (sign*0.4,-0.24,0.62), (sign*0.4,-0.6,0.5), leg

tail = arm.edit_bones.new('tail')
tail.head, tail.tail, tail.parent = (0,0.25,1.8), (0,0.6,0.9), body
bpy.ops.object.mode_set(mode='OBJECT')

# Parent components to controls for a first-pass poseable blockout.
for obj in parts:
    n = obj.name
    if 'L wing' in n or 'L primary' in n or 'L covert' in n:
        bone = 'wing_L'
    elif 'R wing' in n or 'R primary' in n or 'R covert' in n:
        bone = 'wing_R'
    elif 'tail feather' in n:
        bone = 'tail'
    elif any(k in n for k in ('upper leg','lower leg','foot','talon')):
        bone = 'leg_L' if ' | L ' in n else 'leg_R'
    elif any(k in n for k in ('head','neck','beak','eye','pupil','brow','crest')):
        bone = 'neck_head'
    else:
        bone = 'body'
    obj.parent = rig
    obj.parent_type = 'BONE'
    obj.parent_bone = bone

# Camera, lighting and render setup
bpy.ops.object.light_add(type='AREA', location=(1,-6,8))
key = bpy.context.object
key.name = 'Preview Key'
key.data.energy, key.data.shape, key.data.size = 1800, 'DISK', 6
bpy.ops.object.light_add(type='AREA', location=(-5,1,4))
fill = bpy.context.object
fill.name = 'Preview Fill'
fill.data.energy, fill.data.size = 900, 5
bpy.ops.object.camera_add(location=(7,-11,5.5))
cam = bpy.context.object
cam.name = 'Preview Camera'
direction = Vector((0,-0.05,2.5))-cam.location
cam.rotation_euler = direction.to_track_quat('-Z','Y').to_euler()
cam.data.lens = 52
scene = bpy.context.scene
scene.camera = cam
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.render.resolution_x, scene.render.resolution_y = 1400, 1200
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = '//Jatayu_Stage1_Preview.png'

bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
print('Jatayu Stage 1 base character created. Refine topology, UVs, feather grooming, weights and animation before production use.')
