# Web Game Testing Guide

## Automated checks

Run from the `web-game` directory:

```bash
npm ci
npm test
npm run build
npm run dev
```

- `npm test` runs the Vitest unit suite.
- `npm run build` runs strict TypeScript checking and creates the production bundle.
- GitHub Actions runs unit tests before the production build on pushes and pull requests affecting `web-game/**`.

## Current automated coverage

The save-data unit suite checks:
- Empty, malformed, null, and non-object saved data.
- Campaign chapter bounds (1–5).
- Non-negative integer shard and endless-score values.
- Invalid and duplicate scroll IDs.
- Supported language and strict boolean settings.
- Valid hero selection and daily-claim timestamp preservation.

## Browser smoke test

Start the dev server with `npm run dev`, then open the printed local URL.

1. Confirm the menu and 3D preview load without console errors.
2. Switch English/Hindi and refresh; confirm the selected language persists.
3. Open the hero roster and codex, then return to the menu.
4. Start an unlocked chapter and verify steering, flap, dive, pause and resume.
5. Complete a chapter; verify victory screen, shards, scrolls and chapter unlock.
6. Refresh and verify saved progress.
7. Test a narrow/mobile viewport and touch controls.
8. Test a corrupted save by setting `jatayu_sky_guardian_save_v1` in browser local storage to `{broken`, then refresh. The game should start with safe defaults.

## Unity and Android checks (manual)

The web CI does not compile Unity C# or validate Unity scenes/prefabs. In the Unity Editor:
1. Open the project and resolve any missing scripts/packages.
2. Check Console for compile errors.
3. Verify Jatayu Animator parameters and all required animation clips.
4. Verify player damage receiver, boss collider/layer, boss phase transitions and defeat event.
5. Verify ChapterManager completion and ChapterProgressionTracker unlocks.
6. Run a complete chapter and boss encounter in Play Mode.
7. Build and test on a physical Android device, including touch input, frame rate, audio, pause/resume and app background/foreground.

Record Unity Editor version, device model, Android version, and any Console stack traces when reporting failures.
