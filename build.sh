#!/bin/zsh
set -euo pipefail

SCRIPT_DIR="${0:A:h}"
BUILD_ROOT="$(mktemp -d /private/tmp/replyledger-build.XXXXXX)"
TEMP_APP="$BUILD_ROOT/ReplyLedger.app"
DIST_DIR="$SCRIPT_DIR/dist"
DIST_APP="$DIST_DIR/ReplyLedger.app"
DIST_ZIP="$DIST_DIR/ReplyLedger-macOS.zip"

node "$SCRIPT_DIR/scripts/validate.mjs"
node --test "$SCRIPT_DIR/tests"/*.test.mjs

osacompile -l JavaScript -o "$TEMP_APP" "$SCRIPT_DIR/ReplyLedger.js"
mkdir -p "$TEMP_APP/Contents/Resources/Replies"
cp "$SCRIPT_DIR/config.json" "$TEMP_APP/Contents/Resources/config.json"
cp "$SCRIPT_DIR/replies"/*.txt "$TEMP_APP/Contents/Resources/Replies/"

plutil -replace CFBundleDisplayName -string "ReplyLedger" "$TEMP_APP/Contents/Info.plist"
plutil -replace CFBundleName -string "ReplyLedger" "$TEMP_APP/Contents/Info.plist"
plutil -replace CFBundleIdentifier -string "org.replyledger.macos" "$TEMP_APP/Contents/Info.plist"
plutil -replace NSAppleEventsUsageDescription -string "ReplyLedger updates only the Numbers tracker you explicitly choose." "$TEMP_APP/Contents/Info.plist"

for privacy_key in \
  NSAppleMusicUsageDescription \
  NSCalendarsUsageDescription \
  NSCameraUsageDescription \
  NSContactsUsageDescription \
  NSHomeKitUsageDescription \
  NSMicrophoneUsageDescription \
  NSPhotoLibraryUsageDescription \
  NSRemindersUsageDescription \
  NSSiriUsageDescription \
  NSSystemAdministrationUsageDescription
do
  plutil -remove "$privacy_key" "$TEMP_APP/Contents/Info.plist" 2>/dev/null || true
done

xattr -cr "$TEMP_APP"
codesign --force --sign - "$TEMP_APP"
codesign --verify --deep --strict "$TEMP_APP"

rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"
ditto "$TEMP_APP" "$DIST_APP"
ditto -c -k --keepParent "$TEMP_APP" "$DIST_ZIP"

echo "PASS\tReplyLedger built and verified"
echo "App: $DIST_APP"
echo "ZIP: $DIST_ZIP"
