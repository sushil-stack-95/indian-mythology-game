import bpy
from mathutils import Vector

# Stage 13: cinematic hero camera and lighting for Jatayu showcase.
# Run Stage 12 first. Rerunning replaces only Stage 13 cameras/lights.
NAME = "JATAYU_STAGE_13_CINEMATIC_RIG"
old = bpy.data.collections.get(NAME)
if old:
    for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(old)
col = bpy.data.collections.new(NAME)
bpy.context.scene.collection.children.link(col)

def move(obj):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    col.objects.link(obj)
    return obj

def aim(obj, point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat("-Z","Y").to_euler()

scene=bpy.context.scene
# Hero portrait composition leaves wing room on both sides.
bpy.ops.object.camera_add(location=(8.2,-13.5,6.1))
cam=move(bpy.context.object); cam.name="Jatayu | cinematic hero camera"
aim(cam,(0,0.15,2.55)); cam.data.lens=48
cam.data.dof.use_dof=True
focus=bpy.data.objects.get("JATAYU_RIG | Stage 1")
if focus:
    cam.data.dof.focus_object=focus
cam.data.dof.aperture_fstop=5.6
scene.camera=cam

def area(name, loc, target, energy, color, size, shape="DISK"):
    bpy.ops.object.light_add(type="AREA", location=loc)
    o=move(bpy.context.object); o.name=name
    o.data.energy=energy; o.data.color=color; o.data.shape=shape; o.data.size=size
    aim(o,target)
    return o

area("Jatayu | warm key", (1.5,-7.0,8.5),(0,0,2.6),2600,(1.0,0.72,0.43),7)
area("Jatayu | cool sky fill",(-6,-3,4.5),(0,0,2.7),1500,(0.38,0.58,1.0),6)
area("Jatayu | golden rim",(1.0,4.0,6.5),(0,0,2.8),3200,(1.0,0.48,0.16),5)
area("Jatayu | frontal eye light",(0,-5,4.8),(0,-0.2,4.0),420,(1.0,0.88,0.68),2)

scene.render.engine="BLENDER_EEVEE_NEXT"
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.film_transparent=False
scene.render.filepath="//renders/jatayu_cinematic_showcase.png"
scene.view_settings.view_transform="AgX"
scene.render.image_settings.color_mode="RGBA"
scene.world.color=(0.025,0.025,0.025)
scene.render.image_settings.file_format="PNG"
scene.camera.data.lens=48

# Eevee quality defaults suitable for a first look-development preview.
if hasattr(scene, "eevee"):
    scene.eevee.taa_render_samples=64
scene.frame_set(1)
print("Stage 13 cinematic camera and four-light setup created.")
print("Render a preview and adjust exposure, camera framing and light energy for the final model.")
