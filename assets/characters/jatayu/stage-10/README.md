# Jatayu — Stage 10: Feather Refinement

Run the Stage 1 base-character script first, then run `jatayu_stage10_feather_refinement.py` in the same Blender scene. Stage 2 regalia can be run before or after this stage.

Adds:
- Layered secondary wing feathers and shoulder coverts
- Short alula feathers near each wing tip
- Overlapping breast plumage
- Nape feather transition between head and neck
- A dedicated `JATAYU_STAGE_10_FEATHER_REFINEMENT` collection

The script is additive and idempotent for its own collection: rerunning it replaces only Stage 10 objects. It does not alter or delete the base rig. The added meshes are a visual refinement pass, not final production topology. Inspect intersections, pivots, deformations and materials in Blender before export.
