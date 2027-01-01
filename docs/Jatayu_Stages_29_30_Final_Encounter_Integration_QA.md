# Jatayu Final Encounter Polish — Stages 29–30

## Stage 29 — Boss victory to chapter progression

The Ravana defeat event now reaches the chapter system through JatayuBattleEventRelay:
1. RavanaBossController reaches zero health and raises Defeated once.
2. JatayuBattleEventRelay plays the optional victory audio/VFX and shows the optional victory UI.
3. If ChapterManager is assigned, the relay calls CompleteBossEncounter().
4. ChapterManager marks the chapter ended, restores Time.timeScale to 1 and raises ChapterCompleted once.

### Unity Inspector wiring
- Add RavanaBossController to the Ravana root and configure its attack origin, player layer mask and optional Animator.
- Add JatayuBattleEventRelay to a scene object.
- Assign the RavanaBossController and the scene's ChapterManager to the relay.
- Assign victory UI, victory clip and victory particle system if available.
- Subscribe UI/progression listeners to ChapterManager.ChapterCompleted or wire the event from a project-specific progression component.
- Implement RavanaDamageReceiver on a player-side health adapter so boss hits affect the actual player health system.

## Stage 30 — Final encounter QA and release checklist

### Combat
- Confirm the boss takes damage from Jatayu's existing IDamageable combat calls.
- Confirm health never falls below zero and Defeated fires only once.
- Confirm phase 2 activates once at the configured threshold.
- Confirm boss attack cooldown and damage are correct in both phases.
- Confirm playerLayers includes only intended player colliders.

### Presentation
- Confirm optional Animator trigger names match the controller.
- Confirm phase-two and victory audio/VFX references are assigned.
- Confirm the camera beat transforms are ordered and do not clip through geometry.
- Confirm skip and scene unload restore the camera transform.

### Progression and recovery
- Confirm the victory UI appears once.
- Confirm ChapterManager.CompleteBossEncounter restores Time.timeScale.
- Confirm ChapterCompleted is raised once and connected to the actual save/unlock/next-chapter flow.
- Confirm defeat/retry/revive still work after a boss encounter and no stale pause state remains.

### Performance and device checks
- Profile boss overlap queries and particle effects on target Android devices.
- Check mobile thermal load, frame pacing, memory and audio mixing.
- Validate keyboard/controller/touch attack input and UI safe areas.
- Run a complete chapter from intro through boss defeat and next-chapter transition.

## Verification status
Repository code and this checklist have been committed. No Unity Editor, project build, automated test suite, prefab/scene wiring, animation import or Android device test was run during this change. Treat this as an integration-ready code foundation, not a verified release build.
