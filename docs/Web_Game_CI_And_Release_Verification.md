# Web Game Continuous Integration

The feature branch now includes a GitHub Actions workflow at
`.github/workflows/web-game-ci.yml`.

## What it checks
- Runs on pushes affecting `web-game/**` and on pull requests.
- Uses Node.js 20.
- Installs the exact dependency tree with `npm ci` and the committed package lock.
- Runs `npm run build`, which executes TypeScript checking followed by the Vite production build.

## Why Unity is not included
The Unity 6 project requires a Unity Editor installation and appropriate licensing/secrets. This workflow does not claim to compile or test the Unity C# scripts. Unity compilation, scene/prefab wiring, Animator configuration and Android device testing remain manual release gates.

## Current verification
The workflow file has been committed. No completed GitHub Actions run was returned at the time this documentation was added, so the web build must be considered pending until the Actions run reports success.
