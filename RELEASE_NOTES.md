# Harmony Haven Estate — EstateGuard v2.1-demo (versionCode 12, data schema v10)

Investor demo build, centred on **3B Elder Nwuba St, Lekki - Epe Expy, off Orchid Hotel Road,
Lekki Penninsula II, Lekki 106104, Lagos, Nigeria** (Harmony Haven Residents Association).
Installs as an upgrade without losing data.

## What's new
- **Map news is now on the map** — every "Live from your map" item (traffic, roadworks,
  utilities, safety, community) carries real coordinates around the estate and shows as a
  lime pin on the estate map: Lekki-Epe Expressway junction, Orchid Hotel Road works, the
  Elder Nwuba St streetlight report and more. Tapping a pin shows the full story.
- **Estate boundary ring** — a dashed Harmony Haven boundary circle with the full address as
  its tooltip, so the map always reads as "this is the estate and its surroundings".
- **More surrounding data** — 2 extra demo reports around the site (broken-down truck at the
  Orchid Hotel Road turning, streetlight out along Elder Nwuba St) plus Lekki street names in
  the security advisories.
- **Schema v10 migration** — installs upgrading from older builds get their stored map news
  geolocated and old street names replaced automatically (backup kept).

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles
- v3 → v10 data migration tested (map news geolocated, copy Lekki-ized, data preserved)
