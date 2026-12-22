# EstateGuard v1.4-demo (versionCode 5, data schema v5)

Investor demo build. Install onto an Android 7.0+ phone — allow "install from unknown apps".
Signed with the same demo key as all previous builds, so it installs as an upgrade over v1.2/v1.3 without losing data.

## What's new
- **Incident type picker** — bottom sheet with searchable types (Assault, Banditry, Alcohol, Fire, Civil unrest…), Take photo / Record video / Evidence gallery, and saved **drafts**
- **Report details & severity** — View Details modal with Low/Moderate/High · N/10 severity pill, photo evidence, votes
- **Map-filtered reports** — Nearby active / Map filtered tabs
- **Safety index detail** — "What's moving the index" category breakdown, "vs 24h" trend, City chip, Index tools (BETA)
- **Walk With Me onboarding** — explainer screen with map preview before starting a shared walk
- Plus everything from v1.3: Wahala-style dark/yellow theme, streak & Ambassador, floating SOS, safety index

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles
- v3 → v5 data migration tested (patrol logs, reports and drafts preserved, auto-backup kept)
