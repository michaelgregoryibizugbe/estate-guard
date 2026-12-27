# Harmony Haven Estate — EstateGuard v4.0 (versionCode 23, data schema v15)

> Current demo build: `HarmonyHaven-v4.0.apk`, signed with `demo.keystore`.

## What changed
- Applied the supplied Material You / liquid-glass design and embedded its map and font assets.
- Fixed the interactive maps to Elder Nwuba St with Orchid-area bounds and bounded map tiles.
- Added non-destructive schema v15 migration for cloud sync fingerprints.
- Reduced unchanged Firestore writes, added paginated cloud cleanup, and protected fingerprints on account changes or failed requests.
- Hardened local Firestore rules so protected meta documents are not publicly readable. These rule edits are local and have not been deployed.
- Added real after-change and in-app validation-error screenshots under `docs/debug/`.

## Verification
- `node --check assets/www/app.js`
- `node tools/smoke.js`
- `node tools/migtest.js` (v3 → v15)
- `apksigner verify` and `zipalign -c 4` on the v4.0 APK

# Harmony Haven Estate — EstateGuard v3.1-demo (versionCode 22, data schema v14)

> **Current new-UI replacement:** The tracked `HarmonyHaven-v3.1-demo.apk` includes the new
> UI and is signed with `demo.keystore`. Uninstall the earlier release-signed 3.1 build
> before installing it.

Accountability + verification hardening release. The original v3.1 release migrated data
without loss (v13 -> v14 migration backfills the new fields).

**Original signing change:** the original build was signed with a new private release keystore
(`harmonyhaven-release.keystore`, password held by the estate owner, never committed).
Installing over an older build required a one-time uninstall/reinstall.

## What changed
- **Error telemetry** — the last 50 runtime errors are captured locally, synced, and
  visible to admins under Settings > Access control > Audit, so support requests come
  with evidence instead of "it does not work".
- **Email verification required for cloud sync** — sign-up now sends a verification
  email automatically; sync stays read-only until the address is verified, with a
  resend button in the cloud card.
- **GPS anti-spoofing on checkpoint scans** — a scan is rejected when the fix is
  approximate (mock location), accuracy is worse than 150 m, the checkpoint is more
  than 500 m from the guard, or the implied movement speed exceeds 250 km/h.
- **Forced upgrade** — the app checks `MIN_VERSION.json` at startup and blocks the UI
  with an update notice if the installed build is below the supported minimum.
- **Consent timestamp** — the moment the data-use disclosure was accepted is recorded
  and synced with the account.
- **Strict Firestore rules committed** (`firestore.rules`): verified-email-only writes,
  role- and ownership-scoped per collection, root admins anchored to a deploy-time
  allowlist (see SECURITY.md), audit log and error reports append-only. Deploy with
  `firebase login && firebase deploy --only firestore:rules` after putting the owner's
  Google email into `ROOT_ADMINS()` in the rules file.
- **Privacy + security docs** — PRIVACY_POLICY.md and SECURITY.md added; repository
  ships `firebase.json`, `.firebaserc`, `MIN_VERSION.json`.
- Accessibility labels on modal and alert close buttons.


---

# Harmony Haven Estate — EstateGuard v3.0-demo (versionCode 21, data schema v13)

Security-hardening release addressing the top findings of the full vulnerability audit.
Installs as an upgrade without losing data (v12 -> v13 migration backfills the new fields).

## Security fixes
- **XSS fixed** — `esc()` is now a real HTML escaper; all map popups, rule highlighting and
  the member-name injection point are safe. Content-Security-Policy meta added (no inline
  script, no framing, no object embeds).
- **WebView least privilege** — local file and content-provider access disabled; only
  camera and microphone permission requests are granted (everything else denied);
  screenshots and screen recording blocked (FLAG_SECURE).
- **Manifest** — `allowBackup=false` (estate data no longer rides in Android backups),
  `usesCleartextTraffic=false` (HTTPS only).
- **OTP hardening** — 5 wrong attempts lock the code for 60 s; the countdown timer is
  properly cleaned up when leaving the OTP screen.
- **No account enumeration** — sign-in and password-reset failures now give uniform,
  non-revealing messages.
- **Password policy** — max length enforced, common-password blacklist.
- **Session timeout** — 15 minutes of inactivity signs you out.
- **Guard registration gated** — guards can only register with the estate's rotating guard
  join code (Access control > Guard roster shows and rotates it). No more self-appointing.
- **Join codes rotatable** — every group (estate, committee, circle) has a Rotate code
  action; the fixed HH-EST1 seed code is gone.
- **Root rank integrity** — root-admin rank is only granted through the rootAdmins list,
  never through a crafted role string on a user record.

## New capabilities
- **Audit trail** — every admin action (user add/remove, role changes, checkpoint
  create/rename/delete, group delete, code rotations, root claims, fresh estate) is
  recorded and viewable in Access control > Audit, and syncs to the cloud.
- **Cloud durability** — pulls now follow pagination past 300 documents per collection;
  sync auto-runs every 5 minutes and on network reconnect; expired tokens are refreshed
  and the sync retried automatically once.
- **Duty status and guard code now sync** across devices.
- **Data disclosure** — first run shows exactly what is collected, who sees it, and how
  to remove it.
- **My data (Profile > My data)** — export everything recorded about you as JSON, and
  delete your own account (self-service erasure).
- **In-app confirmation modals** replace all native prompt/confirm dialogs.
- **State hygiene** — expired live shares pruned, location paths capped at 120 points,
  seen-alert lists capped, tombstones capped, error toasts de-duplicated, newer-version
  state files refused instead of silently migrated.

## Repo / engineering
- `firestore.rules` — baseline security rules (auth required; ready for per-role claims).
  Deploy with: `firebase deploy --only firestore:rules`
- `build.sh` — one-command reproducible APK build.
- `tools/smoke.js` + `tools/migtest.js` — the test harnesses are now in the repo.
- `.github/workflows/ci.yml` — CI runs syntax + both harnesses on every push.

## Still open (needs backend/infra, tracked for production)
- Real server-side verification of the root claim code (currently client-held for the demo)
- Real email/SMS OTP delivery, Firebase App Check, per-role Firestore claims
- True end-to-end message keys, push notifications (FCM), background location
- New production signing keystore (the demo keystore is public in this repo)

# Harmony Haven Estate — EstateGuard v2.9-demo (versionCode 20, data schema v12)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Demo data fully removed** — the app now boots as an empty estate: no demo accounts,
  no demo checkpoints, rules, notices, reports, chats or alarms. Everything is created
  by the estate owner. Upgrading devices with only demo accounts are cleaned
  automatically by the v11 -> v12 migration.
- **Cloud sync on everything** — every collection now syncs to Firestore: users, groups,
  checkpoints (patrol route), estate rules, notices, reports, messages, alarms, scans,
  check-ins, live shares, area alerts, duty log, SOS contacts and root admins.
- **Deletes sync too** — deletions are recorded as tombstones and pushed to the cloud, so
  removing a user, checkpoint or group on one device removes it everywhere after sync.
- **Root admin full CRUD** — Settings > Access control:
  - Roles and tags: add a new account (name, email, any role) or remove an account
    (deletes it from the estate, its groups, duty status and SOS contacts)
  - Groups: see every circle/committee/estate with member lists — remove members or
    delete whole groups
  - Guard roster, guard codes, root admin management as before
  - Checkpoint QR codes (Settings, admin): rename or delete checkpoints, retire/activate,
    create new ones — the patrol route is entirely owner-managed
- **Registration flow** — new sign-ups automatically join the estate group; the estate
  owner claims root admin with the owner code and manages everyone from Access control.

## First-run flow (empty estate)
1. Register with your email (role: resident or guard) — the 2FA code shows on screen
2. Profile > Access control > Root admins: claim with the owner code `HH-ROOT-7412`
3. You are now root admin: add accounts, build the patrol route, set rules, publish notices

# Harmony Haven Estate — EstateGuard v2.8-demo (versionCode 19, data schema v11)

Investor demo build. Installs as an upgrade without losing data (v10 -> v11 migration
backfills root admins and member tags automatically).

## What's new
- **Root admin + RBAC** — role ladder: resident < guard < security coordinator < admin <
  root admin. You are the root admin: open Settings > Access control > Root admins and
  claim it with the owner code `HH-ROOT-7412`, then assign other root admins by email.
- **Security coordinator role** — sees the Access control card and both the Patrol and
  Reports tabs; keeps the guard roster (names, roles, on/off duty status, tags).
- **Guard codes** — Access control > Guard codes lists every group with its join code and
  a copy button, so guards can be given the right codes.
- **Roles and tags editor** — admins change any user's role (resident, guard, security
  coordinator, admin) and attach member tags: Estate chairman, Estate treasurer,
  Security coordinator.
- **Encrypted messages** — chat text is encrypted with AES-GCM before it is stored on the
  device or pushed to Firestore, and decrypted only when rendered. Old plain messages
  still display.
- **OTP timeout** — two-factor codes now expire 60 seconds after they are generated, with
  a live countdown; expired codes are rejected and can be resent.
- **Google sign-in button** — visible on the login screen; in this REST-only demo build it
  explains that it lands with the Capacitor build (real Google OAuth needs the native
  shell). Email + 2FA works fully meanwhile.
- **Registration hardened** — Admin is no longer selectable at sign-up; admin accounts
  can only be granted from Access control by an existing admin or root.

## Notes
- The root claim code is baked into this build for the demo; before production it should
  move to a server-side check (on the roadmap with the Capacitor + functions work).

# Harmony Haven Estate — EstateGuard v2.7-demo (versionCode 18, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Start fresh estate (admin)** — the go-live button. Settings > Data > "Start fresh
  estate" wipes every demo account and all demo activity (scans, reports, messages,
  alarms, check-ins, notices) from the device, keeps your signed-in admin account, the
  10 estate rules and the patrol checkpoints, then — if signed in to the cloud — deletes
  the stale demo documents from Firestore and auto-syncs the clean estate. After this,
  real guards and residents register through the normal email + OTP flow and every scan
  they make is production data. Guarded by a confirmation dialog and admin-only visibility.

# Harmony Haven Estate — EstateGuard v2.6-demo (versionCode 17, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Cloud sync genuinely works now** — running the app's own cloud code against the live
  database exposed a Firestore field-encoding bug: pushes wrapped every document in a
  `mapValue` envelope the API rejects, and pulls would have decoded nothing (and could
  have blanked local copies). Both fixed, then proven end-to-end: test documents were
  pushed with the app's exact code path, read back from Firestore with fields intact,
  and cleaned up. Creating a cloud account now auto-syncs the estate immediately, so a
  successful account always means data in the cloud.

# Harmony Haven Estate — EstateGuard v2.5-demo (versionCode 16, data schema v10)

Investor demo build. Installs as an upgrade without losing data.

## What's new
- **Cloud account security controls**
  - Password policy enforced when creating or changing the cloud password: at least
    8 characters with both letters and numbers, with an on-screen hint.
  - Forgot password: sends a Firebase reset email so a lost cloud password never means
    lost data (reset happens out-of-band, the app never stores the password).
  - Change password in-app (signed-in state), with the session token refreshed after.
  - Send verification email button for the cloud account.
- **Verified against the live project**: anonymous Firestore writes are denied (403
  PERMISSION_DENIED), account changes with a forged token are rejected (INVALID_ID_TOKEN),
  and passwords are never stored on-device — only short-lived Firebase tokens that refresh
  automatically and can be revoked by signing out.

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
