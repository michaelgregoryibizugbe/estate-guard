# Harmony Haven Estate v4.0 debug evidence

## Screenshots

- `v4.0-after-change.png` — the supplied Material You estate map, centered on Elder Nwuba St with the Orchid-area boundary note visible.
- `v4.0-error.png` — the real New report form after entering `x` and tapping **Post report**. The input remains visible and the app shows **Add a short description**.
- `v4.0-error-evidence.json` — the DOM values captured at the same moment as the error screenshot.

## Reproduction

1. Register a resident account in the demo app.
2. Open **History → Map** for the after-change view.
3. Open **Reports → Start a report → Continue**.
4. Enter `x` in the description field and tap **Post report**.
5. Confirm that the description stays in the form and the error toast reads `Add a short description`.

This uses the app's existing validation path; no production error backdoor or test-only trigger was added.

## Build verification

The v4.0 APK was built with the repository's demo signing key and verified with `apksigner` and `zipalign`. Its manifest reports `versionCode=23` and `versionName=4.0`. The packaged `assets/www/app.js` was checked against the source SHA-256.
