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

1. **QR patrol scanner** — live camera scanning of checkpoint QR codes (`ESTATE-CP1`…`CP6`),
   with a "Simulate scan" fallback so the demo never fails.
2. **Geotag + timestamp** — every snap stores GPS coordinates, accuracy, timestamp and photo.
3. **Daily location log + "cloud"** — patrol logs stored on-device; Settings → Sync now simulates
   the daily cloud sync (demo backend = localStorage/IndexedDB as agreed).
4. **Resident alarm** — hold SOS 2 s → siren + vibration + alert banner on guard dashboard
   with acknowledge flow.
5. **Profiles + 2FA** — register by email with 6-digit OTP; optional simulated biometric unlock.
6. **Tabs** — Dashboard, Patrol, History (OpenStreetMap with route polyline, day/night markers),
   Residents chat forum, Settings.
7. **Media** — voice notes, video notes and file attachments in chat (both roles).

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
