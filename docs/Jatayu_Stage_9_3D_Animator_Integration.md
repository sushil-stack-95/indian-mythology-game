# Stage 9 — Jatayu 3D Animator Integration

## What changed

- Added `JatayuAnimatorBridge`, a shared adapter for imported Jatayu Animator Controllers.
- Connected both `JatayuFlightController` and `AvianFlightController` to the bridge.
- Supports either legacy parameter naming convention:
  - Speed float: `Speed` or `ForwardSpeed`
  - Glide bool: `IsGliding`
  - Dive bool: `IsDiving`
  - Flap trigger: `FlapTrigger` or `Flap`
- The bridge caches Animator parameter types and ignores missing parameters, avoiding repeated parameter scans during flight.
- Glide boost and flap inputs now use the same trigger adapter.
- Also guarded AvianFlightController's optional flap refill against a missing FlightTuningSO.

## Unity scene setup

1. Import the exported Jatayu FBX into the Unity project. Use the Blender armature as the model's Rig; configure the Avatar as Generic unless the production character is built for Humanoid retargeting.
2. Place the imported model under a visual child of the player Rigidbody root. Keep the Rigidbody and flight controller on the gameplay root; do not put the Rigidbody on the animated mesh.
3. Add an Animator to the imported visual model and assign the Jatayu Animator Controller.
4. Add `JatayuAnimatorBridge` to the player root (or another persistent object). Assign the visual model's Animator to `Target Animator`.
5. On the selected flight controller, assign the same bridge in its Animator Bridge field. The existing Animator field can remain assigned as a fallback.
6. If a CharacterVariantSO overrides the Animator Controller at runtime, the flight controller refreshes the bridge after applying that override.

## Suggested Animator Controller

Create these states and transitions using the parameter aliases above:

- Idle / Perched: default state, optional when grounded.
- Fly / Glide: `IsGliding == true`.
- Dive: `IsDiving == true`.
- Flap: transition on `FlapTrigger` or `Flap`, then return to Fly / Glide.
- Takeoff and Landing: optional one-shot states driven by explicit gameplay events or animation events.

Use short transition durations for Flap and Dive so input feels responsive. Set the Flap clip to a one-shot rather than looping. Set the Fly / Glide clip to loop.

## Blender export mapping

The procedural Blender rig currently defines these controls:
- `root`, `body`, `neck_head`
- `wing_L`, `wing_R`, `wing_tip_L`, `wing_tip_R`
- `leg_L`, `leg_R`, `foot_L`, `foot_R`, `tail`

The Stage 3 actions are authored against this rig. Export the armature and mesh together, enable animation export, and verify that all seven named actions survive import. Keep the exported model's forward axis and scale consistent with the Unity player visual root.

## Important production caveat

The current Blender character is a procedural blockout. Its feather pieces are bone-parented objects, not a final weighted/skinned production mesh. The Stage 3 actions have not yet been previewed and validated against final bone axes. This Unity integration does not create an FBX/GLB file or an Animator Controller asset; those still need to be exported/created in Blender and Unity.

## Verification checklist

- [ ] Unity compiles with the project's installed Unity version.
- [ ] Animator bridge finds the imported Animator and caches its parameters.
- [ ] Both controller variants update speed, glide and dive states.
- [ ] Flap and glide boost trigger the available flap parameter exactly once per accepted input.
- [ ] Missing optional Animator parameters produce no runtime warnings.
- [ ] Imported FBX retains the expected bone names and all seven animation clips.
- [ ] Play Mode confirms wings, tail, head and jewellery move without clipping or detached parts.

## Verification status

Changes are committed at source level. Unity Editor compilation, FBX import, Animator Controller setup, Blender action preview, and Play Mode/device tests have not been run in this environment.
