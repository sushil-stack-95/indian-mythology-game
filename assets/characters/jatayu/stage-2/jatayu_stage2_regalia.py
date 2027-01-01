import bpy, math
from mathutils import Vector

# Jatayu Stage 2: royal Ramayana-inspired jewellery and cloth accessories.
# Run Stage 1 first, then run this script in the same Blender scene.

def material(name, color, metallic=0.0, roughness=0.4):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get('Principled BSDF')
    if bs:
        bs.inputs['Base Color'].default_value = (*color, 1)
        bs.inputs['Metallic'].default_value = metallic
        bs.inputs['Roughness'].default_value = roughness
    return m

gold = material('Jatayu | antique royal gold', (0.72,0.38,0.075), 0.82, 0.24)
gold_light = material('Jatayu | polished gold highlights', (0.95,0.68,0.22), 0.78, 0.2)
ruby = material('Jatayu | ruby red gemstones', (0.42,0.012,0.025), 0.35, 0.18)
emerald = material('Jatayu | emerald gemstones', (0.015,0.24,0.10), 0.35, 0.2)
cloth = material('Jatayu | deep crimson silk', (0.28,0.012,0.035), 0.05, 0.48)
cloth_gold = material('Jatayu | embroidered gold thread', (0.88,0.58,0.16), 0.55, 0.3)

def uv(name, loc, scale, mat, seg=24, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

def torus(name, loc, major, minor, mat, rotation=None):
    bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=12, location=loc, major_radius=major, minor_radius=minor)
    o = bpy.context.object
    o.name = name
    if rotation: o.rotation_euler = rotation
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

def cone(name, a, b, r1, r2, mat, verts=24):
    a,b = Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d.length, location=(a+b)/2)
    o=bpy.context.object; o.name=name
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth=True
    return o

def attach(obj, bone):
    rig = bpy.data.objects.get('JATAYU_RIG | Stage 1')
    if rig:
        obj.parent = rig
        obj.parent_type = 'BONE'
        obj.parent_bone = bone
    return obj

# Crown / mukut: layered gold bands and a raised central crest.
attach(torus('Mukut | lower circlet', (0,-0.04,4.38), 0.34, 0.055, gold), 'neck_head')
attach(torus('Mukut | upper band', (0,-0.04,4.48), 0.29, 0.035, gold_light), 'neck_head')
crown = uv('Mukut | central crown dome', (0,-0.04,4.57), (0.25,0.23,0.22), gold)
attach(crown,'neck_head')
for i in range(7):
    x=(i-3)*0.075
    gem=uv('Mukut | ruby setting', (x,-0.255,4.48+0.03*(3-abs(i-3))), (0.035,0.025,0.045), ruby,16,8)
    attach(gem,'neck_head')
for side in (-1,1):
    tip=cone('Mukut | side crown finial', (side*0.23,-0.04,4.48), (side*0.34,-0.04,4.72), 0.07,0.008,gold_light)
    attach(tip,'neck_head')
    jewel=uv('Mukut | emerald side jewel',(side*0.24,-0.245,4.52),(0.045,0.025,0.055),emerald,16,8)
    attach(jewel,'neck_head')
crest=cone('Mukut | central crest', (0,-0.03,4.65), (0,-0.03,4.93), 0.11,0.012,gold_light)
attach(crest,'neck_head')
gem=uv('Mukut | forehead ruby',(0,-0.285,4.35),(0.065,0.035,0.08),ruby,20,12); attach(gem,'neck_head')

# Red tilak as a small raised vertical ornament on the forehead.
tilak=uv('Tilak | red sacred mark',(0,-0.397,4.25),(0.025,0.012,0.095),ruby,16,12); attach(tilak,'neck_head')

# Earrings: hoops and dangling gemstones on both sides.
for side,label in ((-1,'L'),(1,'R')):
    hoop=torus('Kundal | '+label,(side*0.43,-0.10,3.98),0.105,0.025,gold,(math.pi/2,0,0)); attach(hoop,'neck_head')
    drop=uv('Kundal | '+label+' ruby drop',(side*0.43,-0.12,3.82),(0.055,0.045,0.09),ruby); attach(drop,'neck_head')
    # Armlets sit high on the wing/shoulder root as decorative warrior bands.
    band=torus('Bajuband | '+label,(side*0.68,0.0,2.95),0.23,0.045,gold); attach(band,'wing_'+label)
    jewel=uv('Bajuband | '+label+' jewel',(side*0.68,-0.225,2.95),(0.07,0.035,0.07),ruby); attach(jewel,'wing_'+label)
    # Anklet rings around the lower legs.
    ank=torus('Payal | '+label,(side*0.39,-0.16,0.82),0.13,0.035,gold); attach(ank,'leg_'+label)

# Three layered necklaces over the chest, represented as curved strands of gold beads.
for layer,(z,rx,rz) in enumerate(((3.22,0.39,0.20),(3.08,0.46,0.25),(2.94,0.52,0.28))):
    points=[]
    for i in range(25):
        t=math.pi + math.pi*i/24
        x=rx*math.cos(t); y=-0.42-0.03*layer; zz=z+rz*math.sin(t)
        points.append((x,y,zz))
    for i,p in enumerate(points):
        bead=uv('Haar | layer %d bead %02d'%(layer+1,i+1),p,(0.035,0.03,0.035),gold_light if i%4==0 else gold,12,8)
        attach(bead,'body')
pendant=uv('Haar | central ruby pendant',(0,-0.49,2.88),(0.13,0.055,0.18),ruby); attach(pendant,'body')
frame=torus('Haar | pendant gold frame',(0,-0.49,2.88),0.14,0.025,gold); attach(frame,'body')

# Crimson ceremonial sash draped diagonally across the back/torso.
# A solidified, subdivided ribbon gives a cloth-like silhouette for later cloth simulation.
verts=[(-0.48,-0.02,3.35),(-0.22,-0.05,3.40),(0.55,-0.03,1.95),(0.30,-0.06,1.90),
       (0.30,0.18,1.82),(0.55,0.15,1.88),(-0.22,0.17,3.33),(-0.48,0.14,3.28)]
faces=[(0,1,2,3),(4,5,6,7)]
mesh=bpy.data.meshes.new('Crimson sash mesh'); mesh.from_pydata(verts,[],faces); mesh.materials.append(cloth)
sash=bpy.data.objects.new('Angavastram | crimson royal sash',mesh); bpy.context.collection.objects.link(sash)
solid=sash.modifiers.new('Silk thickness','SOLIDIFY'); solid.thickness=0.025
sub=sash.modifiers.new('Soft cloth surface','SUBSURF'); sub.levels=2
attach(sash,'body')
# Gold border strips on the sash.
for y in (-0.075,0.13):
    border=cone('Angavastram | gold border',( -0.43,y,3.33),(0.47,y,1.98),0.025,0.025,cloth_gold,8)
    attach(border,'body')
# Small embroidered motifs.
for i in range(6):
    z=2.05+i*0.20
    motif=uv('Angavastram | embroidered motif',(0.38-(i*0.10),-0.10,z),(0.035,0.018,0.045),gold_light,12,8)
    attach(motif,'body')

# Export-friendly collection organization.
col=bpy.data.collections.get('JATAYU_STAGE_2_REGALIA')
if not col:
    col=bpy.data.collections.new('JATAYU_STAGE_2_REGALIA')
    bpy.context.scene.collection.children.link(col)
for obj in list(bpy.context.scene.objects):
    if obj.name.startswith(('Mukut','Tilak','Kundal','Bajuband','Payal','Haar','Angavastram')):
        for c in list(obj.users_collection): c.objects.unlink(obj)
        col.objects.link(obj)

print('Jatayu Stage 2 regalia created: crown, tilak, earrings, necklaces, armlets, anklets and crimson sash.')
print('Note: refine fit and cloth simulation on the final sculpt/rig before production export.')
