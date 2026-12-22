# Harmony Haven Estate — EstateGuard v2.4-demo (versionCode 15, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Cloud sync verified live** — Firebase (harmony-haven-estate) now has Email/Password
  auth and the europe-west Firestore database enabled; a test document was written, read
  back and cleaned up through the app's exact REST path. Two wire bugs found and fixed in
  the process: the batch commit now posts to the database-level `documents:commit`
  endpoint, and pulls authenticate with a Bearer header (Firestore rejects the
  `authToken` query parameter). Settings > Cloud sync: create your cloud account, then
  "Sync now" pushes and pulls the whole estate dataset.

# Harmony Haven Estate — EstateGuard v2.3-demo (versionCode 14, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Live Firebase project connected** — the app now ships with the real Harmony Haven
  Firebase project (harmony-haven-estate) in its config. Settings > Cloud sync is fully
  active: create your cloud account (any email + password), then "Sync now" pushes and
  pulls the whole estate dataset to Firestore at estates/harmony-haven. Requires the two
  console switches below to be flipped once (Email/Password auth, Firestore database).

# Harmony Haven Estate — EstateGuard v2.2-demo (versionCode 13, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Cloud sync is wired** — Settings now has a "Cloud sync" card. Create a free Firebase
  project, paste its web config into `assets/www/firebase-config.js`, sign in once, and every
  patrol scan, report, message, notice, rule, check-in, alarm and SOS contact syncs to
  Firestore (estates/harmony-haven) with last-write-wins merging. Without a config the app
  runs fully on-device, exactly as before.
- **Craft UI pass (no more template look)** — every emoji is gone from the interface,
  replaced with one consistent inline SVG icon set (18px, 1.5 stroke, currentColor) for
  navigation and small color-dot markers for categories and statuses. Colored glow shadows,
  gradient washes and neon borders are removed; surfaces are flat with hairline borders.
  Type is normalized to weights 400-600 with hierarchy from size and color, sentence case
  everywhere, no exclamation marks, spacing on a 4px grid with 16px side margins.
- Kept deliberately: the restrained SOS pulse and the guard radar ping (both signal live
  state), the safety-index color scale, and the checkmark glyph for verified states.

## Demo accounts (OTP shown on screen)

`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles
- v3 → v10 data migration tested (map news geolocated, copy Lekki-ized, data preserved)
