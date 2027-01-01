# Stage 5 — Game progression and character integration handoff

## Change delivered
Updated `web-game/src/main.ts` so chapter progression is no longer bypassed:
- A new save starts with chapter 1 unlocked.
- Existing saved unlock progress is retained and clamped to the valid range 1–5.
- Chapter cards are enabled only when their chapter index is at or below the saved unlock index.
- Endless Sky Trial remains available independently of story chapter progression.
- The existing chapter-completion callback continues unlocking the next chapter after a successful clear.

## Manual verification checklist
Run from `web-game/`:
```bash
npm install
npm test
npm run build
npm run dev
```

Then verify in a clean browser profile:
1. Clear local storage for the game and reload.
2. Chapter 1 is playable; story chapters 2–5 are locked.
3. Endless Sky Trial is available.
4. Complete chapter 1 and confirm chapter 2 unlocks.
5. Reload and confirm chapter 2 remains unlocked.
6. Complete chapters 2–4 and confirm the next chapter unlocks in order.
7. Confirm chapter 5 completion does not create a chapter 6.
8. Test an existing save with an unlock index below 1 or above 5; it should be clamped to 1 or 5.

## Jatayu 3D asset integration — next work
The Blender scripts in `assets/characters/jatayu/stage-1` through `stage-4` are authoring tools, not yet validated game assets. Before wiring them into Three.js or Unity:
- Run the scripts in Blender in order and inspect the model and all actions.
- Correct rig pivots, bone axes, accessory attachment and mesh deformation.
- Create final UVs, PBR textures and optimized meshes.
- Export GLB for Three.js and FBX for Unity only after visual checks.
- Add the final exported asset to the relevant game asset path, then implement an engine-side animation controller mapping gameplay states to the named actions.

## Current status
The progression fix is committed to this branch. Automated tests and production build have not been run in this environment; the checklist above remains to be executed by the project owner or CI.
