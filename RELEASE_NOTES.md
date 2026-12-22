# EstateGuard v1.8-demo (versionCode 9, data schema v7)

Investor demo build. Install onto an Android 7.0+ phone — allow "install from unknown apps".
Signed with the same demo key as all previous builds, so it installs as an upgrade without losing data.

## What's new
- **Original visual identity** — moved away from the reference app's look: new "Sentinel" theme
  (deep-ink background, teal accent, squared chips, full-width tab bar with active indicator,
  sharper card radius, rounded-square SOS button). EstateGuard now reads as its own product.
- **Every preference is now functional** (Profile & Setup → App):
  - *Tap map to report*: single tap on the estate map opens the create-report flow (residents)
  - *Cluster by region*: groups scan pins per checkpoint on the Map; off = individual pins
  - *Show places on map*: toggles checkpoint markers
  - *Show circle/family on map*: toggles live-share pins on the radar (SOS pins always show)
  - *Failed check-in escalation*: off = missed check-in records + reminds only, no escalation
  - *Safety notifications*: off = hides the alerts badge
  - *Automatic SOS near incidents*: on = entering 150 m of a high-severity report raises SOS
  - *Safety place alerts*: on = checkpoint proximity alerts ("Near checkpoint: …")
- **Copy de-cloned** — inspo-specific wording ("wahala") replaced with estate language.
- **No dead ends** — "My reports & community votes" and "My SOS history" re-surfaced in
  Profile & Setup → Account for residents.

## Demo accounts (OTP shown on screen)
`admin@estate.demo` · `james@estate.demo` (guard) · `priya@estate.demo` (resident)

## Verification
- Boot + all render paths tested for admin/guard/resident roles
- v3 → v7 data migration tested; preferences preserved and applied live
