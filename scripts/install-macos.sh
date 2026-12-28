#!/usr/bin/env bash
set -euo pipefail

# Build and install HabitingMac.app directly to /Applications on macOS.
# Works right now without an Apple Developer certificate or Homebrew tap.

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "Error: HabitingMac is macOS-only." >&2
  exit 1
fi

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "Error: Xcode (with xcodebuild) is required to build HabitingMac from source." >&2
  exit 1
fi

DEST_APP="/Applications/HabitingMac.app"
WORKDIR=""

if [[ -f "./apps/apple/Habiting.xcodeproj/project.pbxproj" ]]; then
  REPO_DIR="$(pwd)"
else
  WORKDIR="$(mktemp -d)"
  trap 'rm -rf "$WORKDIR"' EXIT
  echo "Cloning habiting..."
  git clone --depth 1 https://github.com/srihas115/habiting.git "$WORKDIR/habiting"
  REPO_DIR="$WORKDIR/habiting"
fi

DERIVED="$REPO_DIR/dist/.derived-macos-install"
echo "Building HabitingMac (Release)..."
xcodebuild \
  -project "$REPO_DIR/apps/apple/Habiting.xcodeproj" \
  -scheme HabitingMac \
  -configuration Release \
  -destination 'platform=macOS' \
  -derivedDataPath "$DERIVED" \
  CODE_SIGN_ALLOWED=NO \
  build

BUILT_APP="$DERIVED/Build/Products/Release/HabitingMac.app"
if [[ ! -d "$BUILT_APP" ]]; then
  echo "Error: build finished but $BUILT_APP was not found." >&2
  exit 1
fi

echo "Installing to $DEST_APP..."
rm -rf "$DEST_APP"
cp -R "$BUILT_APP" "$DEST_APP"
xattr -dr com.apple.quarantine "$DEST_APP" 2>/dev/null || true

# Ad-hoc sign so macOS Gatekeeper lets the locally built app launch cleanly.
codesign --force --deep --sign - "$DEST_APP" >/dev/null 2>&1 || true

rm -rf "$DERIVED"
echo "Installed $DEST_APP!"
echo "Launching habiting..."
open "$DEST_APP"
