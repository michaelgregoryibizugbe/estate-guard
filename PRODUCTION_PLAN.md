# Harmony Haven EstateGuard — Production Plan (100% free resources)

Goal: turn the demo APK into a real, working product for Harmony Haven Estate (and later other
estates) without spending money. Every service below has a permanent free tier — no credit card
required except where explicitly marked as "avoid".

---

## 1. What "real" means for this app

From the original scope + everything built in the demo:

| Capability | Demo today | Production target |
|---|---|---|
| Accounts + 2FA | localStorage, fake OTP | Real email OTP, per-device biometric, roles (admin/guard/resident) |
| Patrol QR scans | local | Synced to cloud, geotagged, photo evidence |
| Location history | localStorage | Cloud-stored daily logs, queryable |
| Live guard radar | simulated 1 s | Real guard GPS (on-duty foreground service) streamed to residents |
| Alarms / SOS | local siren | Push notification to all guards + estate-wide live share |
| Chat / forums | local | Real chat per group (estate / committee / circle) with media |
| Voice / video / files | local blobs | Uploaded to cloud storage, playable by recipients |
| Check-ins | local timers | Scheduled server-side evaluation + push reminders |
| Notices / rules | local | Admin publishes to everyone, push-delivered |
| Multi-estate | single estate | Estate-scoped data (estateId), join by code |

---

## 2. Free stack (the decision)

### Recommended: Firebase (Spark free plan) + one free cron

| Need | Free service | Free allowance (per month unless noted) |
|---|---|---|
| Auth (email OTP, roles) | Firebase Authentication — email link / email OTP | effectively unlimited MAU on Spark for email auth |
| App database | Cloud Firestore | 1 GiB stored, 50k reads/day, 20k writes/day, 1k deletes/day |
| Live location radar | Firebase Realtime Database | 1 GiB stored, 10 GB/mo bandwidth, 100 simultaneous connections |
| Media (voice/video/files) | Firebase Storage | 5 GB stored, 1 GB/day download, 20k uploads/day |
| Push notifications | Firebase Cloud Messaging (FCM) | free, unlimited |
| App hardening | Firebase App Check | free — blocks non-app clients |
| Crash/error reports | Firebase Crashlytics (native) + Sentry free tier (JS) | free tiers |
| Check-in scheduler (server-side) | Supabase Edge Function (free 500k invocations) triggered by cron-job.org (free) | free |
| APK builds | existing aapt2/d8/apksigner toolchain in repo | free |
| APK distribution | GitHub Releases on this repo | free |
| Maps | Leaflet + OpenStreetMap tiles (already used) | free (attribution required) |
| Address/geocode lookups | Nominatim/Photon | free with fair-use |
| Biometrics | Android BiometricPrompt via the existing WebView bridge | free, on-device |

**Why Firebase over Supabase-as-main:** FCM push is free and unlimited (Supabase has no free
push), email OTP is built-in (no SMTP babysitting), and the realtime radar fits RTDB's cheap
writes. **What needs money later / avoided:** phone-SMS OTP (costs money — use email only),
Google Maps API (avoided — OSM tiles stay), custom domain (optional; free `web.app` subdomain
works), Cloud Functions (requires a billing account — avoided; the only server code needed is a
Supabase Edge Function + free cron as a safety net for missed check-ins).

---

## 3. Architecture

```
APK (WebView app, offline-first)
 ├─ assets/www  (current app.js/index.html — kept, refactored)
 ├─ Java wrapper additions:
 │    ├─ Firebase Messaging (push receive → JS bridge)
 │    ├─ BiometricPrompt (existing hold-to-verify → real)
 │    └─ Foreground location service for on-duty guards
 └─ Data layer: DataStore interface
      ├─ LocalStore  (current localStorage — offline cache + queue)
      └─ CloudStore  (Firebase) — syncs when online

Firebase project "harmony-haven-guard"
 ├─ Auth: users, custom claims { role, estateId }
 ├─ Firestore (source of truth):
 │    estates/{estateId}
 │      users/{uid}            — profile, role, active, prefs
 │      checkpoints/{id}       — QR locations (admin-generated)
 │      scans/{id}             — patrol snaps (geotag, ts, photoId)
 │      reports/{id}           — community reports + votes
 │      notices/{id}           — official security notices
 │      rules/{id}             — estate rules
 │      groups/{id}           — circles / committees / estate, members, codes
 │      messages/{id}          — group chat, kind: text|voice|video|file
 │      checkins/{id}          — schedule, watchers, history
 │      alarms/{id}            — SOS / missed check-in events
 │      shares/{id}            — live-share sessions (audience, expiry)
 │      sosContacts/{uid}      — trusted contacts
 └─ Realtime DB (hot data only):
      estates/{estateId}/locations/{uid}  — { lat, lng, ts, role } (guards on duty + active shares)
      → onDisconnect() clears stale guards automatically

Safety net (only "server"): Supabase Edge Function `checkin-evaluator`
 ← cron-job.org pings it every minute (free)
 → scans Firestore checkins where nextDue + grace < now and not yet handled
 → creates alarm docs + FCM pushes to watchers
```

### Key design rules (cost + correctness)

1. **Offline-first, cloud-second.** Keep the existing localStorage engine as the cache/write
   queue. A `sync` layer pushes queued writes when online and pulls deltas with
   `updatedAt > lastSync` queries. The app must never block UI on the network.
2. **Radar on RTDB, never Firestore.** Guards on duty write position every 5 s (not 1 s —
   12 writes/hr/guard; residents listen). 1 s smoothing is interpolated client-side.
3. **Firestore budget discipline.** Paginate every list (20/page), cache aggressively,
   avoid N+1 reads, use `updatedAt` cursors for sync. At 50k reads/day that supports a
   pilot of ~100+ active residents.
4. **Media discipline.** Voice notes ≤ 60 s (Opus/AAC ~50 KB), video ≤ 15 s at 480 p
   (~3 MB). 5 GB free Storage ≈ 1,500+ videos. If exceeded → Cloudflare R2 (10 GB free)
   as overflow bucket, same signed-URL pattern.
5. **No Cloud Functions.** Role changes and admin actions run client-side guarded by
   security rules + custom claims (claims are set from the Firebase console / a one-off
   admin script run from a laptop — free, and fine for a small estate).
6. **Check-ins evaluate in two places**: on-device (AlarmManager + the existing
   `checkinTick` logic, works offline) and the Supabase cron as the tamper-proof net.

---

## 4. Security (all free)

- **Firestore security rules**: every query scoped by `request.auth.token.estateId`;
  guards can write scans, residents can write reports/messages, admins can write
  notices/rules/checkpoints; nobody reads another user's `sosContacts`.
- **App Check** (Play Integrity-free mode for sideloaded APKs — DeviceCheck-style attestation)
  so scripts can't hammer the backend.
- **Biometrics**: BiometricPrompt unlocks a locally-stored refresh token in
  Android Keystore (EncryptedSharedPreferences). Email OTP remains the root factor.
- **APK signing**: generate a **production keystore now** (separate from demo.keystore),
  back it up in two places, never commit it.
- Privacy: location sharing is opt-in per circle (existing `shareLoc` toggle), SOS forces
  60-min estate-wide share (existing behaviour), users can delete their own account + data
  (Firestore delete + Storage cleanup) for NDPR/GDPR posture.

---

## 5. Build & delivery (no change in cost)

1. Keep the current repo + CLI build (aapt2 → d8 → zipalign → apksigner).
2. Add `firebase-messaging` AAR into the wrapper for push (downloadable free via the
   Firebase Android SDK; no Play Services requirement blocking sideloads — use the
   non-Play variant of FCM initialisation).
3. Versioning continues: versionCode/versionName bump per release, schema version for
   cloud data shapes, migrations in code (same pattern as today, now cloud-aware).
4. Distribution: GitHub Releases (attach APK) + a "Check for update" button in Settings
   that hits the GitHub Releases API (free) and offers the new APK.

---

## 6. Migration path from the demo

1. Login with real OTP → if the device has demo/local data, offer **one-time import**:
   local scans/reports/checkins upload under the user's account, then local state resets.
2. `SCHEMA_VERSION` continues (v10 → cloud schema v1) with the same `MIGRATIONS` pattern —
   cloud docs carry `schemaV` so future upgrades migrate lazily on read.
3. Feature flags in `state.prefs` become remote-config-like documents admins can set
   (e.g. gate hours, hotline numbers) — still free.

---

## 7. Phased roadmap

| Phase | Scope | Done when |
|---|---|---|
| **0. Foundations** (2–3 days) | Firebase project, prod keystore, DataStore abstraction (LocalStore/CloudStore interface), auth email-OTP replacing fake OTP | Can sign in on 2 devices, roles from custom claims |
| **1. Core sync** (1 wk) | Firestore rules + sync layer for users, checkpoints, scans, reports, notices, rules | Two devices see each other's scans/reports offline-tolerantly |
| **2. Realtime safety** (1 wk) | RTDB radar + on-duty foreground service + FCM (SOS, alarms, notices) | Resident sees a real guard moving; SOS pushes to a guard phone with sound |
| **3. Chat + media** (1–2 wks) | Group chat in Firestore, Storage uploads with compression, file/voice/video messages | Voice note recorded on one phone plays on another |
| **4. Check-ins + cron net** (3–4 days) | Supabase Edge Function + cron-job.org, missed-check-in alarms, reminders | Missed check-in fires alarm + push even if the resident's app is closed |
| **5. Hardening + pilot** (1 wk) | App Check, quota dashboards, error reporting, account deletion, pilot with Harmony Haven guards | 2-week pilot with real guards; crash-free sessions > 99% |

Total: ~4–6 weeks part-time. **Monthly cost at pilot scale: ₦0 / $0.**

---

## 8. Free-tier limits vs. reality (what breaks first, and the fix)

| Limit | Breaks when | Free fix |
|---|---|---|
| Firestore 50k reads/day | > ~150 daily-active residents | Pagination + cache + RTDB for hot paths |
| RTDB 100 simultaneous connections | > 100 concurrent app users | Radar only listens while app is open; guard writes every 5 s |
| Storage 5 GB | ~1,500 short videos | Media compression; overflow to Cloudflare R2 (10 GB free) |
| FCM — none | — | — |
| Supabase project pauses after 1 wk inactivity | cron not hitting it | cron-job.org pings daily (also keeps it alive) |
| Phone SMS OTP | — | Not used — email OTP only |

---

## 9. Decisions needed from the owner

1. **Google account** to own the Firebase project (free) — recommend a project email like
   `harmonyhaven.app@gmail.com`, not a personal one.
2. **Supabase account** for the check-in cron net (free GitHub login).
3. Confirm **email-only 2FA + biometric** (no SMS) — this is what keeps it free.
4. Confirm pilot scope: Harmony Haven only, estateId `harmony-haven`, join codes for
   guards issued by you as admin.
5. Approve the production keystore plan (generated locally, backed up offline).

---

## 10. What stays exactly as-is

- The whole frontend (Wahala-free "Sentinel"/Harmony Haven UI, all tabs and features).
- OSM/Leaflet maps, the 10 estate rules, official notices, gate-status logic,
  SOS contacts, check-in flows — they move from "localStorage collections" to
  "collections" with the same shapes, so the migration is a data-layer swap, not a rewrite.

---

## Appendix A — Alternatives considered, and why Firebase still wins

Filtered for: permanently free, no credit card, push notifications (non-negotiable for SOS),
realtime location, media storage, and — critically — **maintainability** (who keeps it alive,
can other developers work on it, is there an escape hatch).

| Candidate | Push free? | Realtime free? | Auth free? | Maintenance risk | Verdict |
|---|---|---|---|---|---|
| **Firebase Spark** | ✅ FCM unlimited | ✅ RTDB | ✅ email OTP | Google-hosted; nothing for us to patch; huge docs/community; every Android dev knows it | **Best fit — chosen** |
| Supabase (as main backend) | ❌ must add FCM anyway | ✅ | ✅ 50k MAU | Project **auto-pauses after 1 week of inactivity** on free tier; needs keep-alive pinging; SQL is a plus but Postgres modeling + rules = more design work | Kept only for the cron Edge Function |
| Self-host PocketBase on Oracle Cloud Free VM | ❌ FCM still needed | ✅ built-in | ✅ built-in | 100% free forever and open source, **but you own uptime, backups, OS updates**; Oracle free-tier VMs are often capacity-unavailable to new accounts | Plan B — full-control escape hatch |
| Cloudflare Workers + D1 + R2 | ❌ | via Durable Objects (limited on free) | build-your-own | Generous free tier, no pausing, very stable — but auth, realtime presence, and file upload logic all hand-rolled = the most code for us to maintain | Rejected: highest custom-code burden |
| Appwrite Cloud free | partial (Messaging exists) | ✅ | ✅ | Smaller community; free tier limits tighter; another vendor to learn | Rejected: no decisive advantage |
| AWS Amplify / Cognito | ✅ SNS-bound (paid per send) | ❌ | ✅ 50k MAU | Heavyweight console, complex IAM; overkill and the hardest to maintain for a small team | Rejected |
| MongoDB Atlas M0 | ❌ | ❌ | ❌ | Free DB only — everything else still needed | Rejected |

### Why "Firebase + Supabase cron" is the minimum-maintenance free architecture

1. **Push decides it.** SOS/alarms/check-in reminders are core. FCM is the only truly free
   push pipeline on Android, and it exists only inside a Firebase project — so every
   alternative above still ends up wiring Firebase in. Using Firebase for auth/DB/realtime
   too removes three integrations instead of adding one.
2. **Zero servers to patch.** Nothing we run needs OS updates, TLS renewal, or backups
   beyond what the console provides. The single serverless function (Supabase) is
   stateless, version-controlled in this repo, and redeployed with one CLI command.
3. **Hiring/continuity.** Firebase + Android is the most common mobile stack on the
   market; any future developer can pick this up. PocketBase/Cloudflare custom stacks
   depend on whoever built them.
4. **Escape hatch (lock-in insurance).** The DataStore abstraction (Phase 0) keeps all
   cloud access behind one interface; the admin "Export JSON" button already doubles as a
   data-portability tool; OSM tiles (not Google Maps) and plain HTTP/JSON media URLs mean
   a migration to PocketBase/Supabase is a bounded 1–2 week task, not a rewrite.

### Honest caveats (and their mitigations)

| Caveat | Mitigation |
|---|---|
| Google can change free tiers | DataStore abstraction + export routine = planned exit; costs only appear after ~150 daily actives, by which point the estate can justify ₦ support |
| Supabase free project pauses after 1 idle week | cron-job.org pings the health endpoint daily — keep-alive + the scheduler in one |
| RTDB 100 simultaneous connections | fine for pilot; radar connections only while the app is foregrounded |
| No server = no fully-trusted logic | Security rules + App Check for writes; the cron net is the one trusted evaluator for money/escalation paths |

---

## Appendix B — Speed in Nigeria (latency strategy)

There is no free BaaS with a server in Lagos. So the strategy is: **edge-serve the app,
region-place the data, cache everything locally.** All figures are typical round-trips
from Lagos on MTN/Airtel/Glo 4G.

| Layer | Choice | Lagos latency | Why fast |
|---|---|---|---|
| App code + assets | Firebase Hosting / Cloudflare Pages CDN | ~5–30 ms | Global edge PoPs incl. Nigeria; APK bundles assets offline anyway |
| Database (Firebase) | Firestore + RTDB in **europe-west** (Belgium) | ~120–180 ms | Closest Firebase region to West Africa; every Nigerian app on Firebase uses it |
| Live radar | RTDB europe-west1 + local interpolation | writes 150 ms, display smooth | positions interpolate client-side every 1 s between 5 s updates |
| Media | Firebase Storage EU bucket, CDN-cached downloads | first play ~200 ms, replays instant | the APK caches played media on device |
| Check-in cron | Supabase eu-central + cron-job.org | n/a (server-to-server) | user never waits on it |
| Offline path | existing localStorage queue + optimistic UI | **0 ms** | scans, reports, chat drafts queue offline and sync when back online — the app is built offline-first, so latency mostly invisible |

Verdict: with the offline-first design already in the codebase, europe-west Firebase gives
 Lagos-speed app feel. No Nigerian free hosting exists; anything "local" means paid VPS.

## Appendix C — Cross-platform codebase decision (iOS + Android + tablets)

**Chosen: keep the single proven web codebase, wrap it natively with Capacitor.**

| Option | iOS | Android | Tablets | Rewrite? | Maintenance |
|---|---|---|---|---|---|
| **Capacitor wrap of existing app (chosen)** | ✅ same UI | ✅ existing APK toolchain stays | ✅ responsive CSS pass | none — 5,000 lines of working code kept | one codebase, web-stack skills |
| Expo / React Native rewrite | ✅ | ✅ | ✅ | full rewrite of everything working now — high risk before an investor demo | more code, but native feel |
| Flutter rewrite | ✅ | ✅ | ✅ | full rewrite + new language | new skillset |

Rationale: the app already runs as a webview app with a working feature set; Capacitor
packages the **same** assets into both stores' shells, gives native push (FCM) and
BiometricPrompt plugins for free, and keeps one codebase. A rewrite would put the working
demo at risk for zero new user-visible value.

**The one unavoidable cost — and it is Apple's, not ours:** distributing on iOS
(TestFlight/App Store) requires an Apple Developer account at **$99/year**. There is no
free iOS distribution (free Apple accounts only run apps on one device for 7 days via a
cable). Android sideloading stays ₦0 forever. Everything else — Capacitor, the web
codebase, Firebase — is free on both platforms.

**Tablet / aspect-ratio spec (frontend work, no backend impact):**
- ≥ 600 dp width: two-pane layouts — Home shows dashboard + mini-map side by side;
  Map view shows list + map together; chat shows group list + thread.
- All screens keep safe-area insets (notch/home-bar) and survive 16:9, 19.5:9, 4:3, 16:10.
- Touch targets ≥ 48 dp; the current 10-pill bottom bar becomes a side rail on tablets.

## Appendix D — Division of labour ("you do the minimum")

What only the owner can do (one-time, ~30 minutes of clicking — accounts need a human):
1. Create the Google account for the Firebase project (e.g. `harmonyhaven.app@gmail.com`)
2. In the Firebase console: create project → add Android app (package `com.estateguard.patrol`)
   → download `google-services.json` and hand it over
3. Create the free Supabase project (eu-central) + free cron-job.org account
4. (Later, for iOS only) the Apple Developer $99/yr

Everything else — config, code, security rules, sync layer, push wiring, Capacitor shells,
mockups, builds, releases — is done here in the repo.
