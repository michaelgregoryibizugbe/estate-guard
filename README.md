# Harmony Haven Estate — EstateGuard (Demo)

Branded for **Harmony Haven Estate** — 3B Elder Nwuba St, Lekki - Epe Expy, off Orchid Hotel Road, Lekki Penninsula II, Lekki 106104, Lagos, Nigeria (Harmony Haven Residents Association).

Investor demo build of a mobile app for estate security guards to document day/night
patrols, with resident alarm and community features.

## 📱 Install (APK)

Download [`HarmonyHaven-v4.0.apk`](HarmonyHaven-v4.0.apk) onto an Android 7.0+ phone,
open it, and allow "install from unknown apps" when prompted. No Play Store needed.

> v4.0 is demo-signed with `demo.keystore` and upgrades earlier demo builds. Uninstall any
> existing release-signed 3.1 build first (one-time; accounts may need to sign in again).

Demo accounts (sign in with email — the OTP code is displayed on screen in demo mode):

| Role | Email |
|---|---|
| Admin | `admin@estate.demo` |
| Guard | `james@estate.demo` |
| Resident | `priya@estate.demo` |

Grant camera / microphone / location permissions when the app asks.

## ✅ Feature coverage

1. **Live guard radar** — residents open History → Live radar and see guard stickman avatars
   moving along the patrol route, positions updating every second (simulated patrol in demo).
   SOS events and live shares appear as pulsing pins with movement trails.
2. **Admin QR generation** — admins create checkpoints (Settings → Checkpoint QR codes) and
   print the QR; guards scan them to check in. Guard ID cards are admin-issued too.
3. **QR patrol check-in** — live camera scanning of checkpoint QR codes, with a "Simulate scan"
   fallback. Each check-in is geotagged, timestamped and photo'd.
4. **Duty clock-in via ID QR** — each guard gets a personal ID QR (`ESTATE-ID:<email>`):
   scanning it clocks on/off duty; scanning someone else's verifies identity.
5. **Network — Circles, Committees, Estates** — one place for all your groups:
   - 💞 **Circles**: family & friends, live location always shared, mini-map of members
   - 🏛 **Committees**: create committees, organise the neighbourhood
   - 🏢 **Estates**: estate-wide chat for everyone
   - All groups have chat with voice/video notes and file attachments, join-by-code.
6. **Resident homepage** — SOS, Share live, Check-in quick actions, **Reports now** (community
   reports with 👍 approve / 👎 dismiss votes), **Top highlights picked for you today**, and
   **Live from your map** (traffic, roadworks, utilities and safety news with filters).
7. **Share live location** — non-emergency live location sharing with audience choice:
   community, a circle, or a selected member; 1h–24h durations, stop anytime.
8. **Safety check-ins** — for you or requested for someone; watchers (whole circle, selected
   neighbours or SOS contacts); recurring days + time or one-off; grace period; safe place;
   optional code word; Create/Mine/Following/Blocked/History sections; missed check-ins
   instantly alert watchers with location and raise an estate alarm.
9. **Resident profile** — Settings shows My reports (with community votes) and My SOS history.
10. **Daily location log + "cloud"** — patrol logs stored on-device; Settings → Sync now
    simulates the daily cloud sync (demo backend = localStorage/IndexedDB as agreed).
11. **Resident alarm** — hold SOS 2 s → siren + vibration + instant estate-wide live location
    share + alert banner on guard dashboard with acknowledge flow.
12. **Profiles + 2FA** — register by email with 6-digit OTP; optional simulated biometric unlock.
13. **Media** — voice notes, video notes and file attachments in every group chat.
14. **Wahala-style redesign** — dark theme with yellow accent, floating tab bar with pill-style
    active tab, red floating SOS button, and search-first resident home.
15. **Community Watcher streak & Ambassador** — post a report every day to keep your 🔥 streak;
    7-day streaks can apply for gold Ambassador status (profile perks, priority review).
16. **Capture incident** — snap a photo and file a report in one flow; the photo is stored and
    attached to the report.
17. **Reports tab** — dedicated tab with All / ✓ Verified / My reports filters.
18. **Estate safety index** — Calm→Critical 0–10 meter with 24h trend bars, scopes for My Area
    (reports + advisories), Routes (checkpoints + alarms) and City (map news).
19. **Search** — search reports, advisories and map news from the home search bar.
20. **Incident type picker** — bottom sheet with searchable incident types (Assault, Banditry,
    Alcohol, Fire, Civil unrest, Infrastructure…), Take photo / Record video / Evidence gallery,
    and **saved drafts** you can continue later.
21. **Report details & severity** — View Details modal with severity pill (Low/Moderate/High · N/10),
    full text, photo evidence and votes.
22. **Map-filtered reports** — Nearby active / Map filtered tabs on the Reports tab.
23. **Safety index detail** — "What's moving the index" category breakdown with +N deltas and bars,
    "↑↓ % vs 24h" trend, City location chip, and Index tools (Index history / Band alerts /
    Watchlist — early access BETA).
24. **Walk With Me onboarding** — explainer screen with map preview, checklist and start flow.
25. **Check-in create, redesigned** — Wahala-style icon cards: Who is this for (For me /
    Request someone), Alert who (Whole circle / Selected members / SOS with circle picker),
    When should we ping you (weekday pills, **multiple times**, every-interval), Grace window
    pills (5–120 min), Place gate, When it's due (Ask me / Confirm when at place), Verification
    phrases, note field, and a "Nothing for you to confirm yet" empty state on Mine.
26. **Feature onboarding screens** — Wahala-style explainers for Network (Circles/Communities/
    Estates preview tabs), Reports ("What are Reports?" with hashtag, create and alert cards)
    and ID hub (QR, verify someone); opened from the home quick-actions second page
    (Circles / Communities / ID tiles with page dots).
27. **Hashtags** — #tags in reports are tappable to follow; "Hashtags you follow" row and a
    Following-hashtags filter on the Reports tab (schema v6).
28. **My IDs & verify** — every group gets a display ID (WAH-FC-#### style); show a member QR,
    scan someone's QR, or verify by group code.
29. **Profile redesign** — Profile & Setup header with gear, stats row (Reports / Updates /
    Disproves), verified badge, and Reports / Updates / Disproves pill tabs listing your
    activity (schema v7).
30. **Profile & Setup** — Account / App / ID tabs; App tab has Prefs / Safety / Map sub-tabs
    with toggles: Tap map to report, Automatic SOS near incidents, Show places on map,
    Show circle/family on map, Cluster by region, Failed check-in escalation, Safety place
    alerts, Safety notifications.
31. **Real-time alerts prompt** — first-launch permission dialog with map preview and Enable.
32. **SOS contacts v2** — add contacts by email (or quick-pick from estate members), red info
    banner and YOUR CONTACTS list.

## 🛠 Building from source

Requirements: JDK 17+ and an Android SDK. The build script auto-detects the newest installed build-tools and platform; `BUILD_TOOLS_DIR` and `PLATFORM_JAR` can override detection.

```bash
SDK=/path/to/android-sdk \
KEYSTORE=/path/to/keystore \
KS_PASS='your-keystore-password' \
KS_ALIAS='your-key-alias' \
./build.sh
```

The signed APK is written to `build/HarmonyHaven-v4.0.apk`. `KS_ALIAS` defaults to
`estateguard`; set it to your key's alias. `APP_DIR` can override the source directory and
defaults to the repository root.

## 📋 Notes

- Demo build only: no real backend, no real email delivery, biometric unlock is a
  simulated hold-to-verify. Production hardening (real API, Firebase/Supabase sync,
  Google Maps, WebAuthn) is the next phase.
- Map tiles load from OpenStreetMap when the device is online; everything else works offline.

## 🔁 Versioning & upgrades

**Data schema migrations.** The app stores its state with a `version` field. On every boot,
`loadState()` runs the state through `MIGRATIONS` in order until it reaches `SCHEMA_VERSION`
(see `assets/www/app.js`, "schema migrations" section). Old states are backed up under
`eg_state_v1.backup.<version>` before upgrading. When you change the data shape:

1. Bump `SCHEMA_VERSION` by 1.
2. Add `MIGRATIONS[<oldVersion>] = function (s) { ...transform s... };`
3. Never mutate defaults destructively — migrate user data in place.

The schema version is visible in Settings → Cloud sync ("data schema vN").

**APK upgrades.** Earlier demo builds and this new-UI replacement use `demo.keystore` in the
repo root, so demo builds install as upgrades over old demo builds. The earlier release-signed
3.1 APK uses a different certificate, so uninstall it before installing this replacement.
⚠️ It is a demo-only keystore (password committed too) — fine for investor demos, never do
this with a production key.

| Build | versionCode | Schema | Notes |
|---|---|---|---|
| 1.0-demo | 1 | — | First release |
| 1.1-demo | 2 | — | QR admin, area alerts |
| 1.2-demo | 3 | v3 | Radar, Network, check-ins; schema migrations introduced |
| 1.3-demo | 4 | v4 | Wahala-style redesign, streak/Ambassador, incident capture photo, Reports tab, safety index, search |
| 1.4-demo | 5 | v5 | Incident type picker + drafts, report details & severity, map-filtered reports, index movers/tools, Walk With Me onboarding |
| 1.5-demo | 6 | v5 | Check-in create redesign (icon cards, multi-time schedule, grace/place/due/verification cards), Walk With Me checklist, Mine empty state |
| 1.6-demo | 7 | v6 | Onboarding screens (Network/Reports/ID), quick-actions page 2, hashtags + following filter, My IDs & verify-by-code |
| 1.7-demo | 8 | v7 | Profile redesign (stats, verified badge, Reports/Updates/Disproves tabs), Profile & Setup (Account/App/ID with Prefs/Safety/Map toggles), real-time alerts permission prompt, SOS contacts email add |
| 1.8-demo | 9 | v7 | UI/UX revamp: original "Sentinel" identity (ink + teal, squared chips, indicator tab bar, no inspo clone) and every preference now functional: tap-map-to-report, cluster by region, show places, show circle on radar, failed check-in escalation, safety notifications, automatic SOS near high-severity incidents, checkpoint place alerts |
| 1.9-demo | 10 | v8 | Harmony Haven rebrand (dark + neon-green banner identity, hotlines, Residents Association), the 10 Estate Rules (admin-editable, highlighted key phrases), Official Security Notices (To/Subject/Starting/Time-window format, admin composer + end notice), live gate status chip driven by rules + active notices |
| 2.0-demo | 11 | v9 | App fully centred on the real estate address (3B Elder Nwuba St, Lekki): map centre, patrol route + radar, checkpoint QRs, geotag fallback, demo reports/alarms re-anchored to Lekki; address shown on login, rules hub, estate status and settings; Lekki-flavoured live map news (Lekki-Epe Expy, Orchid Hotel Road, LASTMA) |
| 4.0 | 23 | v15 | Supplied Material You design, fixed Elder Nwuba St/Orchid map bounds, cloud write optimization, and debug evidence |
| 3.1-demo | 22 | v14 | Accountability hardening pass: error telemetry (last 50 errors, admin audit view), email verification required for cloud sync (auto send + resend button), GPS anti-spoofing on checkpoint scans (rejects mock location, accuracy over 150 m, checkpoint over 500 m away, implied speed over 250 km/h), forced-upgrade check against MIN_VERSION.json, consent timestamp recorded, accessibility labels on modal close buttons. Repo adds strict role-scoped firestore.rules, firebase.json, .firebaserc, MIN_VERSION.json, PRIVACY_POLICY.md, SECURITY.md and the private release keystore |
| 3.0-demo | 21 | v13 | Security hardening pass: real HTML escaping everywhere (XSS fixed) + Content-Security-Policy; WebView least-privilege (no file/content access, camera+mic only, no screenshot/recording); allowBackup off, cleartext traffic off; OTP lockout after 5 wrong attempts; uniform sign-in errors (no account enumeration); stronger password checks; 15-min inactivity sign-out; guard join code required for guard registration; estate/group codes rotatable; audit trail of every admin action (Settings > Access control > Audit); in-app confirm modals; cloud pull pagination past 300 docs; auto-sync every 5 min + on reconnect; token re-auth retry; duty status and guard code now sync; expired shares pruned; data-use disclosure on first run; My data (export + delete my account); repo adds firestore.rules, build.sh, CI with test harnesses |
| 2.9-demo | 20 | v12 | Demo data fully removed: the app boots empty and every list is built by the estate owner. Cloud sync now covers everything — users, groups, checkpoints/routes, rules, notices, reports, messages, alarms, scans, check-ins, live shares, area alerts, duty log, SOS contacts, root admins — with deletion sync via tombstones, so deletes propagate too. Root admin full CRUD: add/remove accounts (any role), rename/delete patrol checkpoints, delete groups and remove members, rules and notices editing. Registration auto-joins the estate group |
| 2.8-demo | 19 | v11 | Access control: root admins (claim with owner code HH-ROOT-7412 in Settings > Access control > Root admins, or assign others), security coordinator role, guard roster with duty status, guard-code list with copy, per-user role editor + member tags (estate chairman, treasurer, security coordinator); chat messages encrypted at rest and in the cloud (AES-GCM); OTP codes now expire after 60 s with countdown and resend; Google sign-in button (needs the Capacitor build); admin removed from public registration |
| 2.7-demo | 18 | v10 | Start fresh estate (admin, Settings > Data): wipes all demo accounts and activity locally, deletes the stale demo documents from Firestore (estates/harmony-haven), then auto-syncs the clean estate — keeps only your admin account, the 10 estate rules and the patrol checkpoints; footer updated to the live backend name |
| 2.6-demo | 17 | v10 | Cloud sync actually working end-to-end: fixed Firestore field encoding (push used a wrapped mapValue envelope, pull would have blanked local docs), tested with the app's real code against the live database (4 docs pushed, read back, round-trip verified), auto-sync runs right after account creation |
| 2.5-demo | 16 | v10 | Cloud account security: password policy (8+ chars, letters and numbers, enforced client-side), forgot-password email reset, in-app password change, send verification email; verified anonymous Firestore writes are denied (403) and fake-token account changes rejected |
| 2.4-demo | 15 | v10 | Cloud sync verified live end-to-end against Firebase: fixed commit endpoint (database-level documents:commit) and pull auth (Bearer header instead of rejected authToken query param) |
| 2.3-demo | 14 | v10 | Live Firebase project wired in (harmony-haven-estate, europe-west): Settings > Cloud sync card is fully active — create your cloud account or sign in and push/pull the whole estate dataset to Firestore |
| 2.2-demo | 13 | v10 | Firebase-ready cloud sync (Settings > Cloud sync: sign in / sync now, wired via assets/www/firebase-config.js), full unslop UI pass: every emoji replaced with a consistent inline SVG icon set (1.5 stroke) or status dots, colored glow shadows and gradient washes removed for flat surfaces, font weights normalized (400-600, hierarchy from size + color), uppercase tracked labels removed, sentence-case copy, exclamation-free strings, 4px-grid spacing with 16px side margins |
| 2.1-demo | 12 | v10 | Local data surrounds the estate: map news geolocated as pins on the estate map (traffic/roadworks/utilities/safety/community around Orchid Hotel Rd), dashed Harmony Haven boundary ring with address tooltip, 2 extra surrounding-area demo reports, Lekki copy for stored advisories (schema v10 backfill) |
