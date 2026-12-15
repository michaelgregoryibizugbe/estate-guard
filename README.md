# EstateGuard — Estate Security Patrol App (Demo)

Investor demo build of a mobile app for estate security guards to document day/night
patrols, with resident alarm and community features.

## 📱 Install (APK)

Download [`EstateGuard-v1.0-demo.apk`](EstateGuard-v1.0-demo.apk) onto an Android 7.0+ phone,
open it, and allow "install from unknown apps" when prompted. No Play Store needed.

Demo accounts (sign in with email — the OTP code is displayed on screen in demo mode):

| Role | Email |
|---|---|
| Admin | `admin@estate.demo` |
| Guard | `james@estate.demo` |
| Resident | `priya@estate.demo` |

Grant camera / microphone / location permissions when the app asks.

## ✅ Feature coverage

1. **Admin QR generation** — admins create checkpoints (Settings → Checkpoint QR codes) and
   download/print the QR; guards scan them to check in. Guard ID cards are admin-issued too.
2. **QR patrol check-in** — live camera scanning of checkpoint QR codes (`ESTATE-CP1`…),
   with a "Simulate scan" fallback so the demo never fails. Each check-in is geotagged.
3. **Geotag + timestamp** — every snap stores GPS coordinates, accuracy, timestamp and photo.
4. **Duty clock-in via ID QR** — each guard gets a personal ID QR (`ESTATE-ID:<email>`):
   scanning it clocks on/off duty with geotag; scanning someone else's verifies identity.
5. **Accountability** — dashboard flags checkpoints not yet checked in today (red list).
6. **Area alerts (situational awareness)** — admin posts advisories/tips/news around the
   estate (info/warning/critical) into a feed with unread badges for all roles.
7. **Daily location log + "cloud"** — patrol logs stored on-device; Settings → Sync now
   simulates the daily cloud sync (demo backend = localStorage/IndexedDB as agreed).
8. **Resident alarm** — hold SOS 2 s → siren + vibration + alert banner on guard dashboard
   with acknowledge flow.
9. **Profiles + 2FA** — register by email with 6-digit OTP; optional simulated biometric unlock.
10. **Tabs** — Dashboard, Patrol, History (OpenStreetMap with route polyline, day/night markers),
    Residents chat forum, Area Alerts, Settings.
11. **Media** — voice notes, video notes and file attachments in chat (both roles).

## 🛠 Building from source

Requirements: JDK 17, Android SDK platform-33 + build-tools 34.

```bash
aapt2 compile --dir res -o build/res.zip
aapt2 link -o build/base.apk -I $ANDROID_HOME/platforms/android-33/android.jar \
  --manifest AndroidManifest.xml -A assets --java build/gen build/res.zip
javac --release 11 -classpath $ANDROID_HOME/platforms/android-33/android.jar \
  -d build/classes java/com/estateguard/patrol/MainActivity.java build/gen/com/estateguard/patrol/R.java
d8 --release --lib $ANDROID_HOME/platforms/android-33/android.jar --min-api 24 \
  --output build $(find build/classes -name '*.class')
cd build && zip -j EstateGuard-unsigned.apk base.apk classes.dex
zipalign -f 4 EstateGuard-unsigned.apk aligned.apk
apksigner sign --ks <keystore> --out EstateGuard.apk aligned.apk
```

## 📋 Notes

- Demo build only: no real backend, no real email delivery, biometric unlock is a
  simulated hold-to-verify. Production hardening (real API, Firebase/Supabase sync,
  Google Maps, WebAuthn) is the next phase.
- Map tiles load from OpenStreetMap when the device is online; everything else works offline.
