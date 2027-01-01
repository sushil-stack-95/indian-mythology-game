# Jatayu Battle Integration — Stages 26–28

These additions provide a Unity-side foundation for the Ravana encounter. They are code components, not a finished character asset or a verified playable boss prefab.

## Stage 26 — RavanaBossController
- Implements the existing JatayuSkyGuardian.Flight.IDamageable contract.
- Tracks health and emits HealthChanged.
- Switches to phase 2 at the configured health threshold.
- Uses a configurable overlap-sphere attack and cooldown.
- Optional Animator triggers: Attack, PhaseTwo and Defeat. Missing trigger parameters are ignored.
- Assign the boss Animator, attack origin, attack radius and player layer mask in the Inspector.

## Player damage adapter
Create a player-side component deriving from RavanaDamageReceiver and implement ReceiveBossDamage(float amount) by forwarding the amount to the project's actual player-health system. This keeps the boss independent of the project's health implementation.

## Stage 27 — JatayuBattleEventRelay
- Subscribe to phase change and defeat events.
- Optional phase-two and victory audio, particle effects and victory UI.
- Assign the boss reference and presentation assets in the Inspector.

## Stage 28 — JatayuBattleCameraDirector
- Plays a sequence of camera beat transforms.
- Smoothly blends between positions and looks at an optional target.
- Restores the original camera transform at completion or when skipped.
- Assign a camera and ordered beat transforms; call Play and Skip from encounter UI or gameplay events.

## Integration checklist
1. Add RavanaBossController to the Ravana root.
2. Put the player on a dedicated layer and set playerLayers to that layer.
3. Implement RavanaDamageReceiver on a player health adapter.
4. Add JatayuBattleEventRelay and assign boss/audio/VFX/UI references.
5. Add JatayuBattleCameraDirector and configure camera beat transforms.
6. Configure optional Animator triggers with exact names.
7. Test phase threshold, damage, victory UI, skip and scene unload in Unity Play Mode.

## Verification status
The scripts were committed to the feature branch. Unity Editor compilation, prefab wiring, Animator setup, audio/VFX assignment and Play Mode/device tests have not been run in this environment. The scripts require project-side Inspector configuration before the encounter is playable.
