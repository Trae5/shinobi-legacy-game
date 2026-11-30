# Shinobi Legacy — Source & Server Archive

**Role:** Reference/archive repository containing an older client-source snapshot, multiplayer server, and build tooling.  
**Status:** Archive/reference · default branch: `main`

This repository is not the main Remastered development repository. Use it for reference, recovery, or inspecting the older build; avoid assuming its code is current.

## Project structure
- `src/` — client source (world, combat, clans, jutsu, tailed beasts, quests, UI, multiplayer client, Bleach world)
- `mpserver/` — Node.js multiplayer and cloud-save server
- `tools/` — bundling/build-stamp scripts
- `site/` — compiled client bundle and static assets

## Local build notes (existing instructions)
```bash
npm install
mkdir -p assets_site
node tools/build.mjs
npx serve site
```

## Multiplayer server (existing instructions)
```bash
cd mpserver
node server.mjs
```

Treat this as a historical snapshot/reference unless it is explicitly selected for active development.

Related:
- [Main Remastered project](https://github.com/Trae5/shinobi-legacy-2)
- [Older Legacy archive](https://github.com/Trae5/shinobi-legacy)

Studio Ashfall · Shinobi Saga