# Notes for Claude

## The app

Personal orthopedic clinical reference, fully offline. Articles are Markdown
files in `src/content/<category>/<slug>.md` (`scripts/build-index.mjs` turns
them into the search index on every `dev` and `build`), plus articles the
user writes in the app, which live only on the device (localStorage
`ortho-v1`; exported via the backup panel). Web at `/Ortho/`, APK on the
`ortho-latest` Release.

- **Monthly evidence sweep:** a scheduled Claude task follows
  `UPDATE-PROTOCOL.md` on the 1st of each month and opens a PR on a
  `claude/ortho-evidence-sweep-YYYY-MM` branch. Keep that file accurate if
  paths or the build change. The sweep never touches the `checklists` and
  `notes` categories (the user's own) and never invents citations.
- `archive/ortho-concurs/` is the specialist-exam section removed from the app
  in September 2026, with its own restore steps. It is not built.
- Diagrams are hand-drawn SVGs in `src/figures/`, referenced from Markdown as
  `![alt](figures/<name>.svg)` and resolved to hashed asset URLs by
  `src/figures.js` (so they are precached and work in the APK). They are
  schematic, drawn for the dark theme, and each one is reviewed by the user
  for anatomy before it ships.
- Images not drawn for the app (Gray's plates, PNG/JPG) also live in
  `src/figures/`, show on a light card with a credit drawn over the corner by
  the app (the file is never edited), and need an entry in
  `src/figures/credits.json` plus a row on `anatomy/image-credits.md`.
  `npm test` checks both.
- `src/content/anatomy/` is the Hip Anatomy Atlas (phase 1: blood supply,
  trabeculae, linking to Garden; phase 2 in progress: osteology and angles,
  capsule and ligaments, nerves, surgical approaches one at a
  time: posterior and anterior done, then anterolateral, lateral,
  medial). The sweep skips it.
- `src/content/notes/how-to-add-content.md` documents the content format for
  the user; keep it in step with the renderer.

## Checks before pushing

- `npm test` (markdown rendering) and `npm run build`
## Part of a suite

This app is one of several personal apps that used to live together in
`Lulushu12/life-architecture` (LA) and now each have their own repo:
Chess, Ortho, Whist, Puzzles and Food, plus LA itself (Life Architecture,
Breathe, Focus). They share:

- **LA-Shared** (`Lulushu12/LA-Shared`): UI, store, backup panel, event
  ledger and the service-worker Vite plugin, installed from a git tag
  (`"@lulushu12/la-shared": "github:Lulushu12/LA-Shared#vX.Y.Z"` in
  `package.json`) and aliased as `@shared`. Change shared code in LA-Shared,
  tag a new version there, then bump the tag here; don't copy shared code in.
- **One origin**, `lulushu12.github.io`, so localStorage and CacheStorage are
  shared by every app. Never clear caches by a name prefix you don't own, and
  never assume a storage key is private to this app.
- **Cross-repo changes** (LA-Shared bumps, signing keys, moving apps) are
  coordinated from one place rather than from each app's thread. If a task
  needs another repo, say so instead of reaching into it.

## Working here (Claude Code cloud sessions)

- The network proxy blocks `*.github.io`, so the live site can't be loaded
  from here. Check a deploy with
  `gh api "repos/Lulushu12/<repo>/deployments?environment=github-pages&per_page=1"`
  and its `/statuses`.
- These are refused from here and need the user: creating tags, deleting
  branches, changing repo settings (Pages, visibility, default branch),
  reading or setting Actions secrets, the Pages API.
- Chromium is pre-installed at `/opt/pw-browsers/chromium`. If the pinned
  `@playwright/test` can't find its browser, copy `playwright.config.js` to a
  temporary config outside the repo with
  `launchOptions: { executablePath: "/opt/pw-browsers/chromium" }`. Never run
  `playwright install`. Plain `require('playwright')` scripts work as is.
- `vite build --mode android` overwrites `dist/` without a service worker;
  rebuild for the web before serving `dist/` to test offline behaviour.

## Android

Capacitor wraps the same web build. `android.yml` builds the APK on every
push to `main` and attaches it to the `<app>-latest` Release (a fixed URL).
The version comes from the workflow run number. Builds are signed with the
suite's one release key when the four `ANDROID_KEYSTORE_*` repository
secrets are set, otherwise with a throwaway debug key (and then an update
can't install over the previous APK: the user has to back up, uninstall,
reinstall and restore).
