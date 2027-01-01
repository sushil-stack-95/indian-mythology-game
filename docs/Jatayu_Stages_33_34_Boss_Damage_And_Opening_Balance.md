# Jatayu Stages 33–34 — Boss Damage Bridge & Opening Balance

## Stage 33: Player damage bridge

Added `RavanaPlayerDamageAdapter` at
`unity-scripts/Scripts/Gameplay/RavanaPlayerDamageAdapter.cs`.

### Unity scene wiring
1. Add the adapter to the player root, or to a parent object of the colliders that Ravana can hit.
2. Assign the active `ChapterManager` to the adapter's `chapterManager` field.
3. On `RavanaBossController`, set `playerLayers` to the dedicated player layer (avoid leaving it on Everything in a production scene).
4. Ensure the player's colliders are included in that layer and are not trigger colliders, because the boss query ignores triggers.
5. Tune `incomingDamageMultiplier` on the adapter if the chapter uses a different damage scale.

The adapter forwards damage into `ChapterManager.ApplyDamage`, preserving the existing chapter failure/revive flow. It does not create a second health system.

## Stage 34: Boss opening balance

The boss now initializes its attack cooldown to the configured attack interval. This prevents an immediate area attack on the first Update frame and gives the player a readable opening beat. Max health and damage/radius values are clamped to safe non-negative values.

## Verification still required in Unity

- Compile scripts in the target Unity 6 project.
- Confirm the player collider hierarchy resolves the adapter through `GetComponentInParent`.
- Confirm layer filtering excludes Ravana, scenery and friendly colliders.
- Test first attack timing, phase-two cadence, damage, revive and defeat progression in Play Mode.
- Connect the existing chapter-completion event to the actual save/unlock/next-chapter UI flow.

This commit is code integration, not a claim that Unity compilation or Play Mode tests have passed.
