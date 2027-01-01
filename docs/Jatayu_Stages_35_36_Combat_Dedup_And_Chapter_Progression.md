# Jatayu Stages 35–36 — Combat Hit Deduplication & Chapter Unlocks

## Stage 35 — Compound collider combat fix

Updated `JatayuCombatController` so one wing strike applies damage once per `IDamageable`, even when an enemy has multiple colliders. Wing gust now applies one impulse per Rigidbody and one damage event per damageable target. This prevents compound colliders from multiplying damage/knockback unexpectedly.

## Stage 36 — Local chapter progression

Added `ChapterProgressionTracker` and exposed `ChapterManager.ChapterIndex`.

### Unity scene setup
1. Add one `ChapterProgressionTracker` component to the gameplay scene.
2. Assign the scene's `ChapterManager` reference.
3. On the chapter-select UI, query `IsChapterUnlocked(int chapterIndex)` to enable/disable chapter buttons.
4. Subscribe to `ChapterUnlocked(int chapterIndex)` to refresh the chapter-select UI after a boss victory.
5. The tracker stores the highest unlocked chapter in PlayerPrefs under `Jatayu.HighestUnlockedChapter`. First launch defaults to chapter 1.
6. Set `campaignChapterCount` to the actual number of campaign chapters (currently 5).
7. `ResetProgressForDevelopment()` is a development-only reset hook; do not expose it in production UI.

When ChapterManager raises `ChapterCompleted`, the tracker unlocks the following chapter only when it is within `campaignChapterCount`, then saves the highest unlocked index locally. Existing progression is never downgraded. Endless mode (`chapterIndex = 0`) is explicitly ignored and does not unlock campaign chapters.

## Scope and limitations
- This is local-device progression, not cloud save or cross-device sync.
- The chapter-select UI and scene-loading callbacks still need to be wired in the Unity scene.
- If chapters are not sequential or there is a final chapter cap, replace the simple next-index rule with the project's chapter catalogue.
- No Unity compilation, Play Mode, save persistence, or Android test was run for this commit. Validate PlayerPrefs persistence and event wiring in the target Unity project.


## Web preview stability

- Browser save loading now validates each field and falls back safely when saved JSON is malformed or from an older/incomplete version.
- Save writes are guarded so disabled/full browser storage does not crash the active game session.
- The simulated ad modal clears its countdown interval on both claim and cancel, avoiding a timer running after the modal closes.
