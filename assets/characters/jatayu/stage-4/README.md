# Jatayu — Stage 4: Validation and Export Preparation

Run the scripts in order:
1. `stage-1/jatayu_stage1_base_character.py`
2. `stage-2/jatayu_stage2_regalia.py`
3. `stage-3/jatayu_stage3_animations.py`
4. `stage-4/jatayu_stage4_validate_export.py`

The Stage 4 script checks:
- Presence of the expected armature and core bones
- Presence of all seven named animation actions
- Stage 2 regalia collection
- Basic parent relationship for regalia objects

It writes `exports/jatayu/jatayu_stage4_validation.json` relative to the current .blend file.

## Export
Exports are deliberately disabled by default. After inspecting and correcting the rig, set `EXPORT_GLB = True` and/or `EXPORT_FBX = True` at the top of the script, then run it again.

- GLB is the preferred first test for the Three.js web build.
- FBX is the preferred first test for Unity.
- Import into the target engine and verify scale, forward/up axis, material appearance, skin deformation, action names and looping.

## Known limitations
This validator does not prove visual quality or animation correctness. It cannot replace Blender viewport inspection, mesh weight testing, material/texture review or in-engine validation. Stage 1 is a procedural blockout and the Stage 2 accessories are first-pass geometry. The Stage 3 actions key the current rig's local bone rotations; axes and pivots must be checked and tuned on the actual scene.

Do not treat an export as production-ready until all seven actions have been reviewed and the character has passed deformation and engine-import tests.
