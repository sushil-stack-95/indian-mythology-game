# Jatayu — Stage 3: Animation Actions

## Run order
1. Open the Blender scene and run `stage-1/jatayu_stage1_base_character.py`.
2. Run `stage-2/jatayu_stage2_regalia.py`.
3. Run `stage-3/jatayu_stage3_animations.py`.

## Actions created
- `JATAYU_IDLE` — subtle breathing, head scan and feather/wing settle.
- `JATAYU_WING_FLAP` — one wing-flap cycle (frames 1–25).
- `JATAYU_TAKEOFF` — crouch, push-off and leg tuck.
- `JATAYU_FLY_GLIDE` — extended-wing glide pose with small corrections.
- `JATAYU_DIVE` — forward pitch and swept-back wings.
- `JATAYU_LANDING` — wing flare, foot extension and settle.
- `JATAYU_COMBAT_STRIKE` — short forward strike and recovery.

## Important
This script creates named Blender Actions and keys the Stage 1 armature bones. It does not yet create a game-ready animation state machine, root-motion controller, or verified Unity/Three.js exports.

Bone local axes and pivots depend on the actual Stage 1 rig orientation. Preview each action in Blender and adjust the rotations if a wing or limb moves along an unexpected axis. The Stage 1 geometry is a blockout, so deformation quality must be checked after the final mesh is weighted to the armature. Add cyclic modifiers to the wing-flap curves for continuous flight, or configure looping in the game engine.

## Suggested next technical pass
- Test all actions in Blender and correct bone axes/pivots.
- Add wing feather secondary motion and tail follow-through.
- Bake/retarget animation to the final production rig.
- Export and validate GLB/FBX in the target game engine.
