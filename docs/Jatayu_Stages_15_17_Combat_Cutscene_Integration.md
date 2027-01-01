# Jatayu Stages 15–17: Flight Combat and Cutscene Integration

## Stage 15 — Aerial combat
- Add JatayuCombatController to the player root.
- Assign the optional Animator Bridge and an attack-origin transform near the wing/body.
- Wire attack UI/input to TryWingStrike() and gust UI/input to TryWingGust().
- Enemy/destructible components can implement JatayuSkyGuardian.Flight.IDamageable and receive TakeDamage(float).
- Configure targetLayers to include only valid combat targets. Tune range, radius, damage and cooldowns per chapter.
- Animator triggers supported by the bridge: Attack and WingGust. Missing triggers are safely ignored.

## Stage 16 — Cinematic chapter intro
- Add JatayuCutsceneDirector to a scene object.
- Assign the active gameplay Camera, player Transform, intro camera point and optional look-at Transform.
- Position the intro camera point in a safe cinematic view of the hero/environment.
- Adjust intro duration. Gameplay is paused by default while the camera moves using unscaled time.
- Connect a Skip button to SkipIntro().

## Stage 17 — Chapter flow integration
- Assign the director to ChapterManager's optional Cutscene Director field.
- Call StartChapterWithIntro(() => { /* enable controls / start chapter timer */ }) from the chapter start flow.
- If no director is assigned, gameplay starts immediately.
- Call SkipChapterIntro() from a skip UI button.

## Validation
1. Compile in the target Unity 6 project.
2. Verify the combat target layer mask excludes the player and scenery.
3. Test strike/gust cooldowns and damage on a test target implementing IDamageable.
4. Test intro with and without camera references, with skip, and with pause enabled/disabled.
5. Verify Animator Controller contains optional triggers Attack, WingGust, Takeoff, and Landing; missing triggers do not throw.
6. Test mobile input/UI wiring and performance on a device.

These stages add code and integration hooks only. They do not create Animator Controller clips, configure scene references, author a full Timeline sequence, or prove in-game behavior. Unity compilation and Play Mode/device tests remain required.
