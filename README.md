# Shinobi Legacy

3D browser-based ninja action RPG built with Three.js and esbuild.

## Project Structure
- `src/` — Client game source (3D world, combat, clans, jutsu, tailed beasts, quests, UI, multiplayer client, Bleach world)
- `mpserver/` — Node.js multiplayer & cloud-save server (zero external dependencies)
- `tools/` — esbuild bundling and build-stamp scripts
- `site/` — Compiled client bundle (`index.html`, `game.js`, lazy chunks, styles, static assets)

## Quick Start

### Install dependencies
```bash
npm install
```

### Build client bundles
```bash
mkdir -p assets_site
node tools/build.mjs
```

### Run locally
Serve `site/` with any static HTTP server, e.g.:
```bash
npx serve site
```

### Run multiplayer server
```bash
cd mpserver
node server.mjs
```
