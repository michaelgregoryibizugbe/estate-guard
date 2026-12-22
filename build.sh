#!/usr/bin/env bash
# Builds HarmonyHaven-<version>.apk. Requires: JDK, Android build-tools 34, platform android-33.
# Env: SDK=/path/to/android-sdk  KEYSTORE=/path/to/keystore  KS_PASS=...  KS_ALIAS=estateguard
# APP_DIR=/path/to/app-source (defaults to ./estate-guard-app next to this script)
set -euo pipefail
SDK="${SDK:?set SDK to the Android SDK path}"
BT="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-33/android.jar"
KEYSTORE="${KEYSTORE:?set KEYSTORE to the signing keystore}"
KS_ALIAS="${KS_ALIAS:-estateguard}"
KS_PASS="${KS_PASS:?set KS_PASS}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="${APP_DIR:-$ROOT/estate-guard-app}"
cd "$APP"
export PATH="$(dirname "$(command -v java)"):$PATH"
VERSION=$(grep -o 'android:versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)
rm -rf build/gen build/tmp && mkdir -p build/gen build/tmp
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLATFORM" --manifest AndroidManifest.xml -A assets --java build/gen build/res.zip --auto-add-overlay
javac -source 8 -target 8 -classpath "$PLATFORM" -d build/classes build/gen/com/estateguard/patrol/R.java
"$BT/d8" --release --lib "$PLATFORM" --output build/tmp $(find build/classes -name '*.class')
cp build/tmp/classes.dex .
( cd build && cp base.apk unsigned.apk && "$BT/aapt" add unsigned.apk classes.dex )
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KS_ALIAS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --out "HarmonyHaven-$VERSION.apk" build/aligned.apk
"$BT/apksigner" verify "HarmonyHaven-$VERSION.apk"
echo "Built HarmonyHaven-$VERSION.apk"
