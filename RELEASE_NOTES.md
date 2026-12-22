# EstateGuard v1.7-demo (versionCode 8, data schema v7)

Investor demo build. Install onto an Android 7.0+ phone — allow "install from unknown apps".
Signed with the same demo key as all previous builds, so it installs as an upgrade without losing data.

## What's new
- **Profile redesign** — Profile & Setup header with gear button, stats row (Reports / Updates / Disproves), verified badge, and Reports / Updates / Disproves pill tabs listing your activity
- **Profile & Setup screen** — Account / App / ID tabs; the App tab has Prefs / Safety / Map sub-tabs with toggles: Tap map to report, Automatic SOS near incidents, Show places on map, Show circle/family on map, Cluster by region, Failed check-in escalation, Safety place alerts, Safety notifications
- **Real-time alerts prompt** — first-launch dialog with map preview and Enable button (persisted per user)
- **SOS contacts v2** — add contacts by typed email address or quick-pick from estate members, red info banner, YOUR CONTACTS list

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles (incl. Profile, Profile & Setup, real-time alerts, SOS contacts)
- v3 → v7 data migration tested (patrol logs, reports, drafts, hashtags preserved; prefs + alerts permission defaulted, auto-backup kept)
