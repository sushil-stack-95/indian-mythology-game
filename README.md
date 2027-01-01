# Jatayu: The Sky Guardian — Indian Mythology 3D Game

Playable 3D aerial action-adventure game inspired by the Valmiki Ramayana (*Aranya Kanda* & *Kishkindha Kanda*), built with a modular hero registry to expand into additional mythological characters (Sampati, Hanuman, Garuda, Arjuna).

## Repository Structure
- `docs/Jatayu_Mythology_Script_And_Tech_Spec.md` — Mythology-grounded 5-chapter script, flight physics equations, 2-input mobile controls spec, AdMob placement policy, and Unity 6 URP architecture.
- `web-game/` — Playable 3D Three.js + TypeScript + Vite game (with Capacitor Android + AdMob config in `capacitor.config.ts` & `ANDROID_BUILD.md`).
- `unity-scripts/` — Modular Unity 6 (URP) + Cinemachine 3 C# scripts (`JatayuFlightController.cs`, `DualThumbMobileInput.cs`, `DynamicFlightCamera.cs`, `FinishLineBeacon.cs`, `DistanceHUD.cs`, `ChapterManager.cs`, `AdPlacementManager.cs`, `CharacterVariantSO.cs`).

## Quick Start (`web-game/`)
```bash
cd web-game
npm install
npm test      # Run Vitest unit tests
npm run build # Typecheck + Vite production build
npm run dev   # Play locally at http://127.0.0.1:5173/
```
