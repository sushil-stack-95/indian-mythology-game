# Unity 6 URP + Cinemachine 3 Architecture (`unity-scripts/`)

Drop the `Scripts/` folder into a **Unity 6 (6000.x) Universal 3D (URP)** project under `Assets/Scripts/`.

## Required Packages (Package Manager)
1. **Universal RP (URP)** — Mobile Renderer set to **Forward**, Render Scale `0.85`, Hard Shadows (`35m`, `1` Cascade), SRP Batcher ON, GPU Resident Drawer ON.
2. **Cinemachine `3.x`** — Uses `Unity.Cinemachine.CinemachineCamera` + `CinemachineBrain` (`UpdateMethod = FixedUpdate`).
3. **Input System** — Active Input Handling = Both / Input System Package.
4. **Google Mobile Ads Unity Plugin (`GoogleMobileAds.Api`)** — Import `.unitypackage`, configure Android App ID in `Assets/GoogleMobileAds/Settings`, and initialize UMP Consent on boot.

## Adding New Mythology Characters (Hanuman, Garuda, Arjuna, Abhimanyu)
1. Create a new `CharacterVariantSO` asset (`Create -> Jatayu -> Character Variant`).
2. Assign a `FlightTuningSO` profile, `AnimatorOverrideController`, `Generic` or `Humanoid` prefab variant, and optional `AbilityId[]` flags.
3. Pass it to `JatayuFlightController.ApplyCharacterVariant(variant)` — `JatayuFlightController`, `DynamicFlightCamera`, and `ChapterManager` automatically adapt without duplicating scene logic.

## Core Landscape Flight & Camera Scripts
- `Scripts/Flight/JatayuFlightController.cs`: `Rigidbody` flight physics with smooth banking/roll, forward glide momentum, `ApplyThermalUpdraft()` / `ThermalUpdraftVolume` trigger boosts, and `Animator` hooks (`Speed`, `IsGliding`, `IsDiving`, `FlapTrigger`).
- `Scripts/Input/DualThumbMobileInput.cs`: Unity EventSystem multi-touch (`IPointerDownHandler`, `IDragHandler`, `IPointerUpHandler`) separating Left-half floating Virtual Joystick from Right-half touch-drag camera rotation, plus dedicated hooks for **Flap**, **Glide Boost**, **Wing Gust**, and **Sun Dive**.
- `Scripts/Camera/DynamicFlightCamera.cs`: Binds to a Cinemachine 3 `CinemachineCamera` (`CinemachineFollow` / `CinemachineOrbitalFollow`), pulling back and widening `Lens.FieldOfView` during dives and boosts while supporting right-thumb orbit with auto-recenter.
