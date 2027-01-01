# Jatayu Stages 18–20 — Enemy AI and Boss Encounter

All changes are intended for branch feature/jatayu-3d-character-stage-1.

## Stage 18 — AerialEnemyAI
- Lightweight patrol, pursuit and attack state machine.
- Uses patrol point transforms when the player is outside detection range.
- Finds a target tagged Player if no target is assigned in the Inspector.
- Applies contact damage through ChapterManager.ApplyDamage.
- Implements the shared Flight.IDamageable interface for Jatayu combat.
- Defeat event fires before the enemy GameObject is deactivated.

Setup:
1. Add AerialEnemyAI to an enemy root GameObject with a Collider.
2. Assign the Player transform and patrol points.
3. Set Player Layers to the layer used by the player colliders.
4. Configure On Defeated for VFX, audio, score or drop rewards.

## Stage 19 — JatayuBossController
- Reusable boss health and phase controller.
- Starts dormant and ignores damage until BeginEncounter.
- Phase One changes to Phase Two at the configured health threshold.
- Vulnerability windows increase incoming damage.
- UnityEvents expose phase changes and defeat for Animator, VFX, audio and UI.

Setup:
1. Add JatayuBossController to the boss root.
2. Configure phase events to drive the boss Animator and attack patterns.
3. Connect the boss On Defeated event to JatayuBossEncounterDirector.CompleteEncounter.
4. Connect a boss weak-point or hitbox collider to the same IDamageable component.

## Stage 20 — JatayuBossEncounterDirector
- Starts the intro cutscene before activating the boss.
- Supports skip and reset.
- Exposes encounter-started and encounter-won UnityEvents.
- Use encounter-won to open victory UI and unlock the next chapter.

## Important integration notes
- Add the enemy and boss colliders to the targetLayers mask on JatayuCombatController.
- The player needs a ChapterManager in its parent hierarchy for enemy contact damage.
- Boss damage defaults to 35% outside vulnerability and 150% during vulnerability; tune these values in the Inspector.
- This is a gameplay framework, not a finished Ravana model, animation set, or boss attack-pattern implementation.
- Unity Editor compilation, prefab wiring, Animator setup, Play Mode, balancing and device testing have not been run in this environment.
