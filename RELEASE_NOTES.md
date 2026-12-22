# Harmony Haven Estate — EstateGuard v1.9-demo (versionCode 10, data schema v8)

Investor demo build, branded for Harmony Haven Estate, Orchid Rd (Harmony Haven Residents Association).
Install onto an Android 7.0+ phone — allow "install from unknown apps". Signed with the same demo key
as all previous builds, so it installs as an upgrade without losing data.

## What's new
- **Full Harmony Haven rebrand** — app name, login screen, home header and device label now read
  "Harmony Haven Estate"; theme moved to the banner's dark + neon-green identity; security hotlines
  (0806 483 9584 · 0802 304 4753 · 0812 319 5415) and "Harmony Haven Residents Association" shown
  in the rules hub; group IDs now HH-FC-#### ; groups renamed (Harmony Haven Estate / Residents Assoc).
- **10 Estate Rules** — the exact rules from the estate banner, numbered lime badges, key phrases
  highlighted (20 km/h, 10 p.m/6 a.m, N50K, quiet hours). Admin can add/remove rules; changes persist.
- **Gate status chip** — live on the dashboard for everyone: Gate open (closes by 10 p.m) /
  Gate closed (reopens by 6 a.m) per Rule 2, and automatically switches to "Access restricted"
  during any active notice's time window. Tap it to open the rules.
- **Official Security Notices** — banner-style notices in the Alerts tab with To / Subject /
  Starting / Time-window rows, safety footer, and the seeded "Closure of Olugborogan Access Road"
  notice. Admins issue new notices via a dedicated form and can end them; ended notices kept for admin.

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles (incl. rules modal, gate chip, notices)
- v3 → v8 data migration tested (rules + notices seeded, Greenview groups renamed, backup kept)
