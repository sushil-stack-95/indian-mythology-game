# Stage 8 — Unity checkpoint and fallback-flow hardening

## Changes

### AvianFlightController
- Fixed a null-reference risk in `ResetToCheckpoint`: the reset path now safely handles a missing character variant or missing flight-tuning asset.
- Uses the existing fallback flap capacity of 4 when tuning data is unavailable.
- Resets the flap recharge timer so a checkpoint restart does not inherit partial recharge progress.

### ChapterManager
- `RetryFromCheckpoint` now restores the player directly when no AdPlacementManager is configured. Ads remain optional and cannot block the core retry flow.
- `GoToNextChapter` now invokes the scene-load callback directly when ads are not configured.
- Ignores a null scene-load callback safely.

## Unity verification checklist

1. Enter Play Mode with a valid character variant and confirm checkpoint reset restores position, heading, velocity and flap charges.
2. Enter Play Mode with no character variant or no flight-tuning asset and call `ResetToCheckpoint`; confirm there is no null-reference exception and flap charges fall back to 4.
3. Trigger retry with AdPlacementManager assigned and verify the configured interstitial flow.
4. Trigger retry with AdPlacementManager unassigned and verify immediate checkpoint reset.
5. Advance chapters with and without AdPlacementManager and verify the scene-load callback is invoked exactly once.
6. Verify revive and failure flows with the project's actual ad SDK integration.

## Verification status

Source-level changes have been committed. Unity Editor compilation, Play Mode tests, and device tests have not been run in this environment.
