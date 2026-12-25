#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sdk_dir="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
avd="${HABITING_ANDROID_AVD:-Habiting_API35}"
adb="$sdk_dir/platform-tools/adb"

if ! command -v android >/dev/null || [[ ! -x "$adb" ]]; then
  echo "Install the Android CLI and SDK first. See docs/operations/native-preview.md." >&2
  exit 1
fi

export ANDROID_HOME="$sdk_dir"
android --no-metrics --sdk="$sdk_dir" emulator start "$avd"

# Select only this preview emulator, even when a physical phone is also connected.
serial=""
while read -r candidate state rest; do
  [[ "$candidate" == emulator-* && "$state" == device ]] || continue
  name="$("$adb" -s "$candidate" emu avd name | head -n 1 | tr -d '\r')"
  if [[ "$name" == "$avd" ]]; then
    serial="$candidate"
    break
  fi
done < <("$adb" devices)

if [[ -z "$serial" ]]; then
  echo "The $avd emulator is not ready. Check the emulator window and try again." >&2
  exit 1
fi

"$project_dir/gradlew" -p "$project_dir" assembleDebug --console=plain
"$adb" -s "$serial" install -r "$project_dir/app/build/outputs/apk/debug/app-debug.apk"
"$adb" -s "$serial" shell am start -n com.habiting.app/.MainActivity
