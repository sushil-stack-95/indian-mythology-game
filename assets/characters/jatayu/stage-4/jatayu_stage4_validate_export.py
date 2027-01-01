import bpy, os, json
from datetime import datetime

# Jatayu Stage 4 — rig/action validation and export preparation.
# Run Stage 1, Stage 2 and Stage 3 scripts first.
# This script validates scene structure and can export GLB/FBX when enabled.

EXPORT_GLB = False
EXPORT_FBX = False
EXPORT_DIR = bpy.path.abspath('//exports/jatayu')
RIG_NAME = 'JATAYU_RIG | Stage 1'
EXPECTED_ACTIONS = [
    'JATAYU_IDLE',
    'JATAYU_WING_FLAP',
    'JATAYU_TAKEOFF',
    'JATAYU_FLY_GLIDE',
    'JATAYU_DIVE',
    'JATAYU_LANDING',
    'JATAYU_COMBAT_STRIKE',
]
EXPECTED_BONES = [
    'root','body','neck_head','wing_L','wing_R','wing_tip_L',
    'wing_tip_R','leg_L','leg_R','foot_L','foot_R','tail'
]

rig = bpy.data.objects.get(RIG_NAME)
issues, warnings, passed = [], [], []

if rig is None:
    issues.append('Missing Stage 1 armature: ' + RIG_NAME)
elif rig.type != 'ARMATURE':
    issues.append(RIG_NAME + ' exists but is not an armature.')
else:
    bone_names = set(rig.data.bones.keys())
    missing_bones = [b for b in EXPECTED_BONES if b not in bone_names]
    if missing_bones:
        issues.append('Missing expected rig bones: ' + ', '.join(missing_bones))
    else:
        passed.append('All expected Stage 1 bones are present.')

for action_name in EXPECTED_ACTIONS:
    action = bpy.data.actions.get(action_name)
    if action is None:
        issues.append('Missing animation action: ' + action_name)
    elif not action.fcurves:
        warnings.append('Action has no F-curves: ' + action_name)
    else:
        passed.append('Action found: ' + action_name)

regalia = bpy.data.collections.get('JATAYU_STAGE_2_REGALIA')
if regalia is None:
    warnings.append('Stage 2 regalia collection not found.')
else:
    passed.append('Stage 2 regalia collection found (' + str(len(regalia.objects)) + ' objects).')

if rig and rig.type == 'ARMATURE':
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH' and obj.name.lower().startswith(('mukut','tilak','kundal','bajuband','payal','haar','angavastram')):
            if obj.parent != rig:
                warnings.append('Regalia object is not parented to the rig: ' + obj.name)

report = {
    'project': 'Jatayu — The Sky Guardian',
    'stage': 4,
    'generated_at': datetime.utcnow().isoformat() + 'Z',
    'blend_file': bpy.data.filepath or '(unsaved Blender scene)',
    'rig': RIG_NAME,
    'passed': passed,
    'warnings': warnings,
    'errors': issues,
    'export': {'glb_requested': EXPORT_GLB, 'fbx_requested': EXPORT_FBX}
}

os.makedirs(EXPORT_DIR, exist_ok=True)
report_path = os.path.join(EXPORT_DIR, 'jatayu_stage4_validation.json')
with open(report_path, 'w', encoding='utf-8') as f:
    json.dump(report, f, indent=2)

print('\n=== JATAYU STAGE 4 VALIDATION ===')
print('PASS:', len(passed), '| WARNINGS:', len(warnings), '| ERRORS:', len(issues))
for item in passed: print('[PASS]', item)
for item in warnings: print('[WARN]', item)
for item in issues: print('[ERROR]', item)
print('Report:', report_path)

if issues:
    raise RuntimeError('Jatayu validation found errors. Fix them before exporting.')

# Export only when explicitly enabled above. Select the rig and its attached meshes.
export_objects = []
if rig:
    export_objects.append(rig)
    for obj in bpy.context.scene.objects:
        if obj == rig:
            continue
        if obj.parent == rig or (obj.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == rig for m in obj.modifiers)):
            export_objects.append(obj)

if EXPORT_GLB or EXPORT_FBX:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in export_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = rig

if EXPORT_GLB:
    glb_path = os.path.join(EXPORT_DIR, 'jatayu_character_animated.glb')
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        use_selection=True,
        export_animations=True,
        export_skins=True,
        export_apply=False
    )
    print('GLB exported:', glb_path)

if EXPORT_FBX:
    fbx_path = os.path.join(EXPORT_DIR, 'jatayu_character_animated.fbx')
    bpy.ops.export_scene.fbx(
        filepath=fbx_path,
        use_selection=True,
        object_types={'ARMATURE','MESH'},
        bake_anim=True,
        add_leaf_bones=False,
        use_armature_deform_only=True
    )
    print('FBX exported:', fbx_path)

print('Stage 4 complete. Review the JSON report and inspect all actions in Blender before game integration.')
