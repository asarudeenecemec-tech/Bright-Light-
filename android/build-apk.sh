#!/usr/bin/env bash
# Builds the Bright Light Electronics Android app (WebView wrapper for the live site).
# Needs jdk 17, Android build-tools (aapt2, d8, zipalign, apksigner) and platform android.jar.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="${OUT:-/tmp/apk-build}"
JDK="${JDK:-/tmp/apkbuild/jdk-17.0.21.1+2}"
BT="${BT:-/tmp/apkbuild/android-14}"
ANDROID_JAR="${ANDROID_JAR:-/tmp/apkbuild/android-35/android.jar}"
export PATH="$JDK/bin:$PATH"
export JAVA_HOME="$JDK"
KEYSTORE="${KEYSTORE:-/tmp/apkbuild/bright-light.keystore}"
rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/res"
"$BT/aapt2" compile --dir "$ROOT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$ANDROID_JAR" --manifest "$ROOT/AndroidManifest.xml" "$OUT/res.zip" --java "$OUT/gen"
"$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$OUT/classes" "$ROOT/MainActivity.java" "$OUT/gen/com/brightlight/electronics/R.java"
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$OUT" $(find "$OUT/classes" -name '*.class')
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT" && zip -qj unsigned.apk classes.dex)
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
if [ ! -f "$KEYSTORE" ]; then
  "$JDK/bin/keytool" -genkeypair -keystore "$KEYSTORE" -alias brightlight -keyalg RSA -keysize 2048 -validity 10000 -storepass brightlight2026 -keypass brightlight2026 -dname "CN=Bright Light Electronics, O=Ras Al Khaimah, C=AE" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:brightlight2026 --key-pass pass:brightlight2026 --out "$OUT/BrightLightElectronics.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT/BrightLightElectronics.apk" | head -5
echo "APK: $OUT/BrightLightElectronics.apk"
