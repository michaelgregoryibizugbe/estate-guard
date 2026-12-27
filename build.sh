#!/usr/bin/env bash
# Builds build/HarmonyHaven-v<version>.apk. Requires: JDK and an Android SDK.
# Env: SDK=/path/to/android-sdk  KEYSTORE=/path/to/keystore  KS_PASS=...  KS_ALIAS=estateguard
# Optional: BUILD_TOOLS_DIR and PLATFORM_JAR override SDK auto-detection.
# APP_DIR=/path/to/app-source (defaults to the repository root)
set -euo pipefail
SDK="${SDK:?set SDK to the Android SDK path}"
BT_DIR="${BUILD_TOOLS_DIR:-}"
if [[ -z "$BT_DIR" ]]; then
  BT_DIR="$(find "$SDK/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n 1)"
fi
PLATFORM_JAR="${PLATFORM_JAR:-}"
if [[ -z "$PLATFORM_JAR" ]]; then
  PLATFORM_JAR="$(find "$SDK/platforms" -mindepth 2 -maxdepth 2 -type f -name android.jar | sort -V | tail -n 1)"
fi
if [[ -z "$BT_DIR" || -z "$PLATFORM_JAR" ]]; then
  echo "Could not find Android build tools or platform; set BUILD_TOOLS_DIR and PLATFORM_JAR." >&2
  exit 1
fi
BT="$BT_DIR"
PLATFORM="$PLATFORM_JAR"
KEYSTORE="${KEYSTORE:?set KEYSTORE to the signing keystore}"
KS_ALIAS="${KS_ALIAS:-estateguard}"
KS_PASS="${KS_PASS:?set KS_PASS}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="${APP_DIR:-$ROOT}"
cd "$APP"
export PATH="$(dirname "$(command -v java)"):$PATH"
VERSION=$(grep -o 'android:versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)
rm -rf build
mkdir -p build/gen build/classes build/tmp
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$PLATFORM" --manifest AndroidManifest.xml -A "$APP/assets" --java build/gen build/res.zip --auto-add-overlay
mapfile -d '' JAVA_SOURCES < <(find build/gen java -name '*.java' -print0)
javac --release 11 -classpath "$PLATFORM" -d build/classes "${JAVA_SOURCES[@]}"
mapfile -d '' CLASS_FILES < <(find build/classes -name '*.class' -print0)
"$BT/d8" --release --lib "$PLATFORM" --min-api 24 --output build/tmp "${CLASS_FILES[@]}"
cp build/tmp/classes.dex build/classes.dex
( cd build && cp base.apk unsigned.apk && "$BT/aapt" add unsigned.apk classes.dex )
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
OUTPUT="build/HarmonyHaven-v$VERSION.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$KS_ALIAS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --out "$OUTPUT" build/aligned.apk
"$BT/apksigner" verify "$OUTPUT"
"$BT/zipalign" -c 4 "$OUTPUT"
echo "Built $OUTPUT"
