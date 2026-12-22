# Harmony Haven Estate — EstateGuard v2.0-demo (versionCode 11, data schema v9)

Investor demo build, centred on the real estate address:
**3B Elder Nwuba St, Lekki - Epe Expy, off Orchid Hotel Road, Lekki Penninsula II, Lekki 106104, Lagos, Nigeria**
(Harmony Haven Residents Association). Installs as an upgrade without losing data.

## What's new
- **Real-address centring** — every map (patrol history, live radar, circle mini-map), the guard
  patrol route, all 6 checkpoint QR locations, geotag fallback and demo reports/alarms are now
  anchored to the Harmony Haven site on Orchid Hotel Road, Lekki.
- **Address everywhere it matters** — login screen, Estate Rules hub, Estate status card and
  Settings footer all show the full estate address.
- **Lekki-flavoured live map news** — Lekki-Epe Expressway traffic, Orchid Hotel Road roadworks,
  Lagos Water Corp maintenance, LASTMA/police advisories.
- **Schema v9 migration** — installs upgrading from older builds have their stored demo
  coordinates shifted to the Lekki site automatically (nothing resets, backup kept).

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles
- v3 → v9 data migration tested (checkpoints re-centred, data preserved, backup kept)
