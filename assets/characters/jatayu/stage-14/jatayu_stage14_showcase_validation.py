import bpy, os, json
from datetime import datetime

# Stage 14: validate showcase scene components and optionally render a still.
# Run after Stages 1-3 and 12-13. Set RENDER_PREVIEW=True to render.
RENDER_PREVIEW=False
REPORT_DIR="//renders"
REPORT_NAME="jatayu_stage14_showcase_report.json"
required_collections=[
    "JATAYU_STAGE_2_REGALIA",
    "JATAYU_STAGE_10_FEATHER_REFINEMENT",
    "JATAYU_STAGE_11_EYE_DETAILS",
    "JATAYU_STAGE_12_RAMAYANA_ENVIRONMENT",
    "JATAYU_STAGE_13_CINEMATIC_RIG",
]
required_actions=[
    "JATAYU_IDLE","JATAYU_WING_FLAP","JATAYU_TAKEOFF",
    "JATAYU_FLY_GLIDE","JATAYU_DIVE","JATAYU_LANDING","JATAYU_COMBAT_STRIKE"
]
errors=[]; warnings=[]; passed=[]
rig=bpy.data.objects.get("JATAYU_RIG | Stage 1")
if not rig or rig.type!="ARMATURE":
    errors.append("Jatayu armature is missing.")
else:
    passed.append("Jatayu armature found.")
for name in required_collections:
    c=bpy.data.collections.get(name)
    if c is None:
        warnings.append("Collection not found: "+name)
    else:
        passed.append(f"{name}: {len(c.objects)} objects")
for name in required_actions:
    a=bpy.data.actions.get(name)
    if a is None: errors.append("Missing action: "+name)
    else: passed.append("Animation action found: "+name)
scene=bpy.context.scene
if scene.camera is None:
    warnings.append("No active showcase camera.")
else:
    passed.append("Active camera: "+scene.camera.name)
lights=[o for o in scene.objects if o.type=="LIGHT"]
if len(lights)<3:
    warnings.append("Fewer than three lights found; cinematic lighting may be incomplete.")
else:
    passed.append(f"Scene lights found: {len(lights)}")
if scene.render.resolution_x<1280:
    warnings.append("Render width is below 1280 pixels.")
report={
    "project":"Jatayu — The Sky Guardian",
    "stage":14,
    "generated_at":datetime.utcnow().isoformat()+"Z",
    "blend_file":bpy.data.filepath or "(unsaved Blender scene)",
    "passed":passed,"warnings":warnings,"errors":errors,
    "render_requested":RENDER_PREVIEW,
    "camera":scene.camera.name if scene.camera else None,
}
outdir=bpy.path.abspath(REPORT_DIR)
os.makedirs(outdir,exist_ok=True)
report_path=os.path.join(outdir,REPORT_NAME)
with open(report_path,"w",encoding="utf-8") as f: json.dump(report,f,indent=2)
print("\n=== JATAYU SHOWCASE VALIDATION ===")
print("PASS:",len(passed),"WARNINGS:",len(warnings),"ERRORS:",len(errors))
for x in passed: print("[PASS]",x)
for x in warnings: print("[WARN]",x)
for x in errors: print("[ERROR]",x)
print("Report:",report_path)
if errors: raise RuntimeError("Showcase validation failed; resolve errors before export.")
if RENDER_PREVIEW:
    if not scene.camera: raise RuntimeError("Cannot render preview without an active camera.")
    scene.render.filepath="//renders/jatayu_cinematic_showcase.png"
    bpy.ops.render.render(write_still=True)
    print("Preview rendered:",bpy.path.abspath(scene.render.filepath))
