# SG Bus Map (SGBus3D) – instructions for Claude

Live Singapore bus map web app by Paul (GitHub: zaniestp). Single-page app on
GitHub Pages: https://zaniestp.github.io/sg-bus-map/ – plus a Cloudflare Worker
proxy (sg-bus-proxy.zanyzanzen.workers.dev) for LTA DataMall, OneMap, NEA,
data.gov.sg and feedback.

## How Paul works – always follow

- **Plan first, build only after Paul says "go".** This applies to every change,
  small fixes included. Start with suggestions, the trade-offs, and a step-by-step
  plan. Then stop and wait. Don't edit files before "go".
- Keep it practical and simple. Explain trade-offs in plain words.
- Paul often replies briefly ("go", "B", "1 yes, 2 no") and sends screenshots
  of bugs, often from a phone or tablet.
- Deliver work as a **pull request** on a new branch. Paul merges it himself.
  Never push to main directly.
- This repo is the source of truth. Always start from its latest files,
  never from older copies pasted in chat.

## Files

- `index.html` – the whole app (HTML, CSS and JS in one file, ~530 KB).
  Uses MapLibre GL from unpkg. Keep it a single self-contained file.
- `sw.js` – the app's service worker (offline shell and caching). This is not
  the proxy.
- `worker.js` – the Cloudflare Worker proxy. Paul deploys it by hand in the
  Cloudflare dashboard. Merging here does **not** deploy it, so say when a change
  needs a Worker redeploy.
- `manifest.webmanifest`, icons (`icon-*.png`, `apple-touch-icon.png`,
  `favicon-32.png`) – PWA install.
- `*.m4a` – bird calls. Paul recorded these himself (credited as zaniestp).
- `places.json` – official building info, rebuilt monthly by
  `.github/workflows/places.yml` (`tools/build-places.mjs`). Don't hand-edit it.
- `building-fixes.json` – Paul's own building colour overrides (postal code →
  cat, low, note).
- `tools/build-rail.mjs` + `.github/workflows/rail.yml` – MRT/LRT station data
  (`RAIL_RAW` inside index.html), run by hand and opened as a PR.
- `README.md` – the users' manual. `CHANGELOG.txt` – change history since v5.8.

## Versions – change these with every app release

- `index.html`: `APP_VERSION = 'x.yy', APP_DATE = 'D Mon YYYY'`
- `sw.js`: `const VERSION = 'x.yy';` (must match APP_VERSION, so that installed
  apps update)
- `CHANGELOG.txt`: add a new entry at the **top**, in the existing format:

  ```
  v5.28 – 19 Dec 2026  (App v5.28 · Worker v2.12.2)
  -------------------------------------------------
  New / Improved / Fixed / Changed
  - plain-language bullets written for users
  ```

- Worker changes: bump the version in the first comment line of `worker.js`
  and in the `/` health response (`version: 'x.y.z'`). Also put the Worker
  version in the CHANGELOG heading.

## What to touch

- **Small fixes:** change only `index.html`, `sw.js` and `CHANGELOG.txt` (and
  `worker.js` if the fix is in the Worker).
- **README.md:** update it only for major changes to how the app works, and then
  bring its "This guide is for App vX · Worker vY" lines up to date. Don't
  regenerate or rewrite it for small fixes.

## Secrets – never in code

Keys live as Cloudflare Worker secrets and bindings: `LTA_KEY`, `ONEMAP_EMAIL`,
`ONEMAP_PASSWORD`, `DATAGOV_KEY`, `APP_PASSWORD_1/2/3`, `ALLOWED_ORIGINS`,
`FEEDBACK_KEY`, plus the KV binding `FEEDBACK`. Read them through `env.*` only.
Never put a key, password or access code in any file, commit, PR or chat. A
pushed key stays in Git history.

## Related repos (separate – change them only when asked)

- `zaniestp/sgbus3d-android` – TWA wrapper. GitHub Actions builds the signed APK
  onto Releases. Android work is done in its own session.
- `zaniestp.github.io` – holds `.well-known/assetlinks.json` for the Android app.

## Testing

There's no build step and no test suite. Check JS syntax before opening a PR, for
example by pulling the `<script>` blocks out of index.html and running
`node --check` on them. Live APIs usually can't be reached from a cloud session,
so say what Paul should test on his phone after merging.

## Ideas for later (don't build unless asked)

- Val Town as a backup proxy.
- iOS / TestFlight (maybe later).
