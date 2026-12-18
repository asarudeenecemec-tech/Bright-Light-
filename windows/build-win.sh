#!/usr/bin/env bash
# Builds the Bright Light Electronics Windows app (Electron portable folder + zip).
# Needs node/npm and internet access (downloads the Electron runtime).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="${WORK:-/tmp/winbuild}"
OUTZIP="${OUTZIP:-$ROOT/../BrightLightElectronics-Windows-x64.zip}"
VERSION="${ELECTRON_VERSION:-33.2.1}"

node "$ROOT/make-ico.mjs"
rm -rf "$WORK"; mkdir -p "$WORK/app" "$WORK/tools"
cp "$ROOT/package.json" "$ROOT/main.js" "$ROOT/icon.ico" "$WORK/app/"

cd "$WORK/tools"
npm init -y >/dev/null 2>&1
npm install --no-audit --no-fund "@electron/packager@18" >/dev/null 2>&1

npx electron-packager "$WORK/app" "BrightLightElectronics" \
  --platform=win32 --arch=x64 \
  --electron-version="$VERSION" \
  --out="$WORK/out" --overwrite --asar \
  --icon="$WORK/app/icon.ico" \
  --app-version=1.0.0 \
  --win32metadata.CompanyName="Bright Light Electronics" \
  --win32metadata.FileDescription="Bright Light Electronics storefront" \
  --win32metadata.ProductName="Bright Light Electronics" \
  --win32metadata.InternalName="BrightLightElectronics" \
  --win32metadata.OriginalFilename="BrightLightElectronics.exe"

rm -f "$OUTZIP"
cd "$WORK/out"
zip -qr "$OUTZIP" "BrightLightElectronics-win32-x64"
ls -lh "$OUTZIP"
echo "Windows app: $WORK/out/BrightLightElectronics-win32-x64/BrightLightElectronics.exe"
