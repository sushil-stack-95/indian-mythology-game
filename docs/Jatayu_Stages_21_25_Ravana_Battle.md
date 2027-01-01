# Jatayu Stages 21–25 — Ravana Boss Battle

All files are added on feature/jatayu-3d-character-stage-1.

## Stage 21 — Ravana visual blockout
Run assets/characters/ravana/stage-21/ravana_stage21_boss_blockout.py in Blender.
It creates an editable ten-head silhouette, royal crowns, bronze armor, crimson sash, arm ornaments and halo.
This is a procedural blockout only. It is not a final sculpt, rigged character or production-ready asset.

## Stage 22 — Ravana attack pattern
Add RavanaBossAttackPattern to the boss root. Assign the player target, attack origin and target layer mask.
UnityEvents provide telegraph, fire and recovery hooks for animation, VFX and audio. The pattern applies damage through ChapterManager.

## Stage 23 — Jatayu vs Ravana battle sequence
Add JatayuRavanaBattleSequence to a scene object. Assign the battle camera, camera beat transforms, look-at target and Jatayu animator bridge.
Connect UnityEvents to animation, audio and gameplay handoff. SkipSequence safely hands control to gameplay.

## Stage 24 — Boss health presentation
Add BossHealthPresenter and assign JatayuBossController. Bind On Health Changed to a Slider.SetValue or a small UI adapter, and phase text to a label adapter.
No UI package dependency is introduced.

## Stage 25 — Audio and VFX relay
Add BattlePresentationEvents and assign optional AudioSources, clips and ParticleSystems.
Connect events to battle start, Jatayu strike, Ravana impact and victory.

## Integration checklist
- Import and inspect the Ravana blockout in Blender; refine faces, silhouette, proportions, materials and topology.
- Rig Ravana and author attack/defend/hit/death animations before production use.
- Assign correct target layers to player and boss colliders.
- Connect boss phase UnityEvents to Animator parameters and attack pattern enable/disable.
- Connect Jatayu battle sequence events to actual animation clips and presentation effects.
- Connect boss defeat to JatayuBossEncounterDirector.CompleteEncounter.
- Unity compilation, Blender execution, scene wiring, visual QA and device performance testing remain pending.
