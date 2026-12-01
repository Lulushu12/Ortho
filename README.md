# Ortho

Personal orthopedic clinical reference: articles authored in the app (stored
on the device) or as Markdown files in `src/content/`, searchable and fully
offline. It ships a knowledge base of 36 diagnosis monographs (262 diagnoses,
treatment ladders, rehab protocols and linked 2023 to 2026 evidence), plus
classification and technique articles extracted from them.

- **Web:** https://lulushu12.github.io/Ortho/
- **Android:** [ortho.apk](https://github.com/Lulushu12/Ortho/releases/download/ortho-latest/ortho.apk), rebuilt on every push to `main`

Part of the Life Architecture app suite: it is built on
[LA-Shared](https://github.com/Lulushu12/LA-Shared) and shares its origin, so
its storage, with the other apps at `lulushu12.github.io`. It moved here from
`apps/ortho` in [life-architecture](https://github.com/Lulushu12/life-architecture)
with its history.

## Content

- `src/content/<category>/<slug>.md`, one folder per category. The note
  "How to add content" (`src/content/notes/how-to-add-content.md`) explains
  the format.
- `scripts/build-index.mjs` turns the folder into the search index on every
  `dev` and `build`.
- **Monthly evidence sweep:** a scheduled Claude task follows
  `UPDATE-PROTOCOL.md` to add new guidelines and trials to the monographs and
  opens a PR here for review.
- `archive/ortho-concurs/` holds the specialist-exam section removed from the
  app in September 2026, with steps to restore it.

## Development

```sh
npm install
npm run dev        # http://localhost:5173/Ortho/
npm test           # markdown rendering tests
npm run build
npm run apk        # debug APK via Capacitor (needs the Android SDK)
```

## Deployment

- `deploy.yml` builds and publishes to the `gh-pages` branch on every push to
  `main`, after the tests pass.
- `android.yml` builds the APK and attaches it to the `ortho-latest` Release.
  Without the `ANDROID_KEYSTORE_*` secrets it builds a debug APK.
