import bpy, math

# Jatayu Stage 3 — reusable animation action builder.
# Run Stage 1 and Stage 2 first, then run this script in Blender.

RIG_NAME = 'JATAYU_RIG | Stage 1'
rig = bpy.data.objects.get(RIG_NAME)
if rig is None or rig.type != 'ARMATURE':
    raise RuntimeError("Stage 1 armature not found. Run the Stage 1 character script first.")

required = ['root','body','neck_head','wing_L','wing_R','wing_tip_L','wing_tip_R','leg_L','leg_R','foot_L','foot_R','tail']
missing = [name for name in required if rig.data.bones.get(name) is None]
if missing:
    raise RuntimeError("Rig is missing expected bones: " + ', '.join(missing))

rig.animation_data_create()
scene = bpy.context.scene
scene.render.fps = 24

def pose_key(action_name, frames, rotations=None, locations=None):
    rotations = rotations or {}
    locations = locations or {}
    action = bpy.data.actions.new(action_name)
    rig.animation_data.action = action
    for frame, pose in frames:
        scene.frame_set(frame)
        for bone_name, values in pose.items():
            pb = rig.pose.bones.get(bone_name)
            if pb is None:
                continue
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = values
            pb.keyframe_insert(data_path='rotation_euler', frame=frame, group=bone_name)
        for bone_name, values in locations.items():
            if bone_name in pose:
                pb = rig.pose.bones.get(bone_name)
                pb.location = values
                pb.keyframe_insert(data_path='location', frame=frame, group=bone_name)
    if action.fcurves:
        for fc in action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'
    return action

def deg(x): return math.radians(x)

# Idle: subtle breathing/body movement and small head scan.
idle_frames = [
 (1, {'body':(0,0,0),'neck_head':(0,0,0),'wing_L':(0,0,0),'wing_R':(0,0,0),'tail':(0,0,0)}),
 (24, {'body':(deg(1.2),0,0),'neck_head':(deg(-2),0,deg(2)),'wing_L':(0,0,deg(-1)),'wing_R':(0,0,deg(1)),'tail':(deg(1),0,0)}),
 (48, {'body':(0,0,0),'neck_head':(deg(1),0,deg(-2)),'wing_L':(0,0,0),'wing_R':(0,0,0),'tail':(0,0,0)}),
 (72, {'body':(deg(-1),0,0),'neck_head':(0,0,deg(1)),'wing_L':(0,0,deg(1)),'wing_R':(0,0,deg(-1)),'tail':(deg(-1),0,0)}),
 (96, {'body':(0,0,0),'neck_head':(0,0,0),'wing_L':(0,0,0),'wing_R':(0,0,0),'tail':(0,0,0)})
]
idle = pose_key('JATAYU_IDLE', idle_frames)

# Wing flap: one full cycle, intended for cyclic playback in the NLA/editor.
flap_frames = [
 (1, {'wing_L':(deg(-8),0,deg(-4)),'wing_R':(deg(-8),0,deg(4)),'wing_tip_L':(deg(4),0,0),'wing_tip_R':(deg(4),0,0),'body':(deg(-2),0,0),'tail':(deg(2),0,0)}),
 (7, {'wing_L':(deg(-72),0,deg(-12)),'wing_R':(deg(-72),0,deg(12)),'wing_tip_L':(deg(-28),0,0),'wing_tip_R':(deg(-28),0,0),'body':(deg(4),0,0),'tail':(deg(-4),0,0)}),
 (13, {'wing_L':(deg(48),0,deg(8)),'wing_R':(deg(48),0,deg(-8)),'wing_tip_L':(deg(20),0,0),'wing_tip_R':(deg(20),0,0),'body':(deg(-4),0,0),'tail':(deg(4),0,0)}),
 (19, {'wing_L':(deg(-72),0,deg(-12)),'wing_R':(deg(-72),0,deg(12)),'wing_tip_L':(deg(-28),0,0),'wing_tip_R':(deg(-28),0,0),'body':(deg(4),0,0),'tail':(deg(-4),0,0)}),
 (25, {'wing_L':(deg(-8),0,deg(-4)),'wing_R':(deg(-8),0,deg(4)),'wing_tip_L':(deg(4),0,0),'wing_tip_R':(deg(4),0,0),'body':(deg(-2),0,0),'tail':(deg(2),0,0)})
]
flap = pose_key('JATAYU_WING_FLAP', flap_frames)

# Takeoff: crouch, forceful downstroke, then tuck legs.
takeoff = pose_key('JATAYU_TAKEOFF', [
 (1, {'body':(deg(8),0,0),'wing_L':(deg(35),0,deg(-8)),'wing_R':(deg(35),0,deg(8)),'leg_L':(deg(15),0,0),'leg_R':(deg(15),0,0),'foot_L':(deg(10),0,0),'foot_R':(deg(10),0,0)}),
 (8, {'body':(deg(-10),0,0),'wing_L':(deg(-78),0,deg(-12)),'wing_R':(deg(-78),0,deg(12)),'leg_L':(deg(-25),0,0),'leg_R':(deg(-25),0,0),'foot_L':(deg(-20),0,0),'foot_R':(deg(-20),0,0)}),
 (16, {'body':(deg(-4),0,0),'wing_L':(deg(42),0,deg(-8)),'wing_R':(deg(42),0,deg(8)),'leg_L':(deg(-35),0,0),'leg_R':(deg(-35),0,0),'foot_L':(deg(20),0,0),'foot_R':(deg(20),0,0)}),
 (24, {'body':(0,0,0),'wing_L':(deg(-65),0,deg(-10)),'wing_R':(deg(-65),0,deg(10)),'leg_L':(deg(-25),0,0),'leg_R':(deg(-25),0,0),'foot_L':(deg(10),0,0),'foot_R':(deg(10),0,0)})
])

# Glide: wings extended, minimal corrections and a gentle tail adjustment.
glide = pose_key('JATAYU_FLY_GLIDE', [
 (1, {'body':(deg(-4),0,0),'wing_L':(deg(-5),0,deg(-5)),'wing_R':(deg(-5),0,deg(5)),'wing_tip_L':(deg(4),0,0),'wing_tip_R':(deg(4),0,0),'leg_L':(deg(-30),0,0),'leg_R':(deg(-30),0,0),'foot_L':(deg(15),0,0),'foot_R':(deg(15),0,0),'tail':(0,0,0)}),
 (24, {'body':(deg(-3),0,deg(1)),'wing_L':(deg(-7),0,deg(-6)),'wing_R':(deg(-7),0,deg(6)),'wing_tip_L':(deg(6),0,0),'wing_tip_R':(deg(6),0,0),'leg_L':(deg(-32),0,0),'leg_R':(deg(-32),0,0),'foot_L':(deg(14),0,0),'foot_R':(deg(14),0,0),'tail':(deg(2),0,0)}),
 (48, {'body':(deg(-4),0,0),'wing_L':(deg(-5),0,deg(-5)),'wing_R':(deg(-5),0,deg(5)),'wing_tip_L':(deg(4),0,0),'wing_tip_R':(deg(4),0,0),'leg_L':(deg(-30),0,0),'leg_R':(deg(-30),0,0),'foot_L':(deg(15),0,0),'foot_R':(deg(15),0,0),'tail':(0,0,0)})
])

# Dive: wings sweep back, head/body pitch forward, tail stabilizes.
dive = pose_key('JATAYU_DIVE', [
 (1, {'body':(deg(-5),0,0),'neck_head':(deg(-5),0,0),'wing_L':(deg(-12),0,deg(-8)),'wing_R':(deg(-12),0,deg(8)),'wing_tip_L':(deg(-8),0,0),'wing_tip_R':(deg(-8),0,0),'tail':(deg(8),0,0),'leg_L':(deg(-25),0,0),'leg_R':(deg(-25),0,0)}),
 (10, {'body':(deg(-38),0,0),'neck_head':(deg(-18),0,0),'wing_L':(deg(-35),0,deg(-18)),'wing_R':(deg(-35),0,deg(18)),'wing_tip_L':(deg(-18),0,0),'wing_tip_R':(deg(-18),0,0),'tail':(deg(22),0,0),'leg_L':(deg(-42),0,0),'leg_R':(deg(-42),0,0)}),
 (20, {'body':(deg(-48),0,0),'neck_head':(deg(-12),0,0),'wing_L':(deg(-42),0,deg(-20)),'wing_R':(deg(-42),0,deg(20)),'wing_tip_L':(deg(-22),0,0),'wing_tip_R':(deg(-22),0,0),'tail':(deg(28),0,0),'leg_L':(deg(-48),0,0),'leg_R':(deg(-48),0,0)})
])

# Landing: flare wings, extend feet, settle into standing pose.
landing = pose_key('JATAYU_LANDING', [
 (1, {'body':(deg(-18),0,0),'wing_L':(deg(-30),0,deg(-10)),'wing_R':(deg(-30),0,deg(10)),'wing_tip_L':(deg(-10),0,0),'wing_tip_R':(deg(-10),0,0),'leg_L':(deg(-40),0,0),'leg_R':(deg(-40),0,0),'foot_L':(deg(22),0,0),'foot_R':(deg(22),0,0)}),
 (9, {'body':(deg(12),0,0),'wing_L':(deg(55),0,deg(-8)),'wing_R':(deg(55),0,deg(8)),'wing_tip_L':(deg(20),0,0),'wing_tip_R':(deg(20),0,0),'leg_L':(deg(12),0,0),'leg_R':(deg(12),0,0),'foot_L':(deg(-8),0,0),'foot_R':(deg(-8),0,0)}),
 (18, {'body':(0,0,0),'wing_L':(deg(8),0,deg(-3)),'wing_R':(deg(8),0,deg(3)),'wing_tip_L':(0,0,0),'wing_tip_R':(0,0,0),'leg_L':(0,0,0),'leg_R':(0,0,0),'foot_L':(0,0,0),'foot_R':(0,0,0)})
])

# Combat strike: forward body/head thrust and wing brace.
combat = pose_key('JATAYU_COMBAT_STRIKE', [
 (1, {'body':(0,0,0),'neck_head':(0,0,0),'wing_L':(deg(-10),0,deg(-12)),'wing_R':(deg(-10),0,deg(12)),'leg_L':(deg(-8),0,0),'leg_R':(deg(-8),0,0)}),
 (6, {'body':(deg(-22),0,0),'neck_head':(deg(-25),0,0),'wing_L':(deg(-35),0,deg(-22)),'wing_R':(deg(-35),0,deg(22)),'wing_tip_L':(deg(-15),0,0),'wing_tip_R':(deg(-15),0,0),'leg_L':(deg(-35),0,0),'leg_R':(deg(-35),0,0)}),
 (12, {'body':(deg(8),0,0),'neck_head':(deg(12),0,0),'wing_L':(deg(25),0,deg(-8)),'wing_R':(deg(25),0,deg(8)),'wing_tip_L':(deg(12),0,0),'wing_tip_R':(deg(12),0,0),'leg_L':(deg(-20),0,0),'leg_R':(deg(-20),0,0)}),
 (20, {'body':(0,0,0),'neck_head':(0,0,0),'wing_L':(0,0,0),'wing_R':(0,0,0),'wing_tip_L':(0,0,0),'wing_tip_R':(0,0,0),'leg_L':(0,0,0),'leg_R':(0,0,0)})
])

# Restore a neutral pose and select the idle action for immediate preview.
rig.animation_data.action = idle
scene.frame_start = 1
scene.frame_end = 96
scene.frame_set(1)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)

print('Created actions:', ', '.join(a.name for a in [idle, flap, takeoff, glide, dive, landing, combat]))
print('Preview by selecting an action in Dope Sheet > Action Editor. Tune bone axes after inspecting the Stage 1 rig.')
