# Stage 7 — Chapter HDRI GPU Memory Cleanup

## Change
The web renderer now retains the PMREM render target created for the active chapter's HDR environment. Before switching chapters, it disposes the previous target and then creates the next target. If the selected chapter has no HDRI, the renderer returns to the default environment after disposing the previous chapter target.

## Why
Three.js PMREM conversion creates GPU resources. Replaying or switching chapters repeatedly could leave previous generated environment targets undisposed, increasing GPU memory use during a long play session.

## Manual verification
1. Run the web game with the day and dawn HDR assets available.
2. Start and exit/restart chapters that use different HDR environments.
3. Repeat chapter changes several times and inspect browser GPU memory / WebGL warnings.
4. Confirm chapter lighting and reflections still change correctly.
5. Test a chapter when optional HDR assets fail to load; the procedural sky/default environment should still be used.

## Validation status
The source change is committed. A local TypeScript build, browser runtime test, and GPU profiling have not been run in this commit.
