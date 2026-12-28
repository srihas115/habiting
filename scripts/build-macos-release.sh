#!/usr/bin/env bash
set -euo pipefail

# Build HabitingMac.app in Release mode and package it for macOS distribution.
# Usage: ./scripts/build-macos-release.sh [output-dir]
# Optional env:
#   SIGN_IDENTITY="Developer ID Application: Your Name (TEAMID)"

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="$ROOT_DIR/apps/apple/Habiting.xcodeproj"
SCHEME="HabitingMac"
OUT_DIR="${1:-$ROOT_DIR/dist/macos}"
DERIVED="$ROOT_DIR/dist/.derived-macos"
APP_NAME="HabitingMac.app"

mkdir -p "$OUT_DIR"

echo "Building $APP_NAME (Release)..."
if [[ -n "${SIGN_IDENTITY:-}" ]]; then
  xcodebuild \
    -project "$PROJECT" \
    -scheme "$SCHEME" \
    -configuration Release \
    -destination 'platform=macOS' \
    -derivedDataPath "$DERIVED" \
    CODE_SIGN_IDENTITY="$SIGN_IDENTITY" \
    CODE_SIGN_STYLE=Manual \
    build
else
  xcodebuild \
    -project "$PROJECT" \
    -scheme "$SCHEME" \
    -configuration Release \
    -destination 'platform=macOS' \
    -derivedDataPath "$DERIVED" \
    CODE_SIGN_ALLOWED=NO \
    build
fi

BUILT_APP="$DERIVED/Build/Products/Release/$APP_NAME"
if [[ ! -d "$BUILT_APP" ]]; then
  echo "Error: expected built app at $BUILT_APP" >&2
  exit 1
fi

ZIP_PATH="$OUT_DIR/HabitingMac.zip"
rm -f "$ZIP_PATH"
ditto -c -k --sequesterRsrc --keepParent "$BUILT_APP" "$ZIP_PATH"

SHA256="$(shasum -a 256 "$ZIP_PATH" | awk '{print $1}')"
echo ""
echo "Packaged: $ZIP_PATH"
echo "SHA-256:  $SHA256"
echo ""
if [[ -z "${SIGN_IDENTITY:-}" ]]; then
  echo "Note: built unsigned (no SIGN_IDENTITY provided)."
  echo "Recipients who download an unsigned build must run:"
  echo "  xattr -dr com.apple.quarantine /Applications/$APP_NAME"
fi
