# Stage 6 — Web Runtime Stability

## Changes
- The web game now listens for `visibilitychange`.
- If the browser tab becomes hidden while gameplay is active, the world is paused and the UI moves to the existing Paused screen.
- Returning to the tab leaves the game paused until the player explicitly selects Resume. This avoids unexpected movement or damage while the browser was in the background.
- The animation loop clamps frame delta to 50 ms. This limits physics jumps after slow frames and device hiccups.

## Why
Browsers commonly throttle requestAnimationFrame in background tabs. Without a guard, the first frame after returning can contain a very large elapsed time and destabilize movement, collisions, timers, and gameplay state.

## Manual verification
1. Start any chapter and confirm normal flight controls work.
2. Switch to another browser tab or minimize the browser.
3. Return to the game. The Paused screen should be visible.
4. Select Resume and verify that flight continues normally.
5. Repeat on a mobile browser by backgrounding and restoring the app.
6. Test a slow device or throttled CPU and confirm movement remains stable.

## Validation status
The source change is committed. Automated build, unit tests, and device/browser verification have not been run as part of this commit.
