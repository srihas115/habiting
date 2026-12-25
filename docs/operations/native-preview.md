# Preview the native apps locally

The owner authorized installing the tools necessary to run Android on 2026-12-23. Setup and build fixes are local on `fix/android-local-run`; nothing from this task has been merged or pushed to main.

## Android on this Mac

The installed setup uses:

- Existing Homebrew OpenJDK 21.0.12.
- Official Android command-line tools, installed using Homebrew (`android-commandlinetools` 17093898). Android CLI commands use `--no-metrics`.
- SDK at `~/Library/Android/sdk`: platform tools 37.0.3, Android 15 / API 35, build tools 34.0.0 and the ARM64 emulator.
- Google Play ARM64 API 35 system image, revision 9; a Pixel 8 AVD named `Habiting_API35`.
- Gradle 8.9 through the new project wrapper, with the official distribution SHA-256 pinned in `gradle-wrapper.properties`. Existing Android/Kotlin/dependency versions are unchanged.

From the repository root, start the emulator, rebuild, install and open habiting with:

```sh
./apps/android/run-preview.sh
```

The launcher selects only the named preview emulator, even if a phone is also connected. Override `HABITING_ANDROID_AVD` to select another already-created AVD, or `ANDROID_HOME` for another SDK location. It does not create or wipe devices. Android Studio is optional for this command-line preview; it was not installed.

Mac keyboard input is enabled for `Habiting_API35` (`hw.keyboard=yes` in its local AVD configuration). After the owner reported typing problems, the emulator was cold-started and Android confirmed an alphabetic hardware keyboard (`KeyboardType: 2`); habiting was reopened. Click a text field in the emulator to send typing there. This records device detection, not an automated test using private account input.

To build and test without launching:

```sh
./apps/android/gradlew -p apps/android testDebugUnitTest assembleDebug
```

The debug APK is `apps/android/app/build/outputs/apk/debug/app-debug.apk`. It is signed with the local debug key, not a store/distribution certificate. The machine-specific SDK path lives in ignored `apps/android/local.properties`; generated builds, caches and local configuration stay untracked.

Before Google sign-in, expand **Server URL** and enter `https://habiting.vercel.app` to use the public Production backend and its separate account history. The app's existing default is the dev Preview, which has a separate Vercel access gate; Google sign-in alone does not bypass that gate. No credentials or real account data were used during setup, and no protection settings or database migrations were changed.

Verification: `testDebugUnitTest assembleDebug` succeeds with **4 unit tests, zero failures/errors**. The debug APK installs successfully on `emulator-5554` (`Habiting_API35`), and `com.habiting.app/.MainActivity` is verified as the foreground/resumed activity. Two missing Material 3 `FilterChip` imports in the habit/quit editors were fixed after the first actual Android compilation. The preview launcher was run successfully. Live Google sign-in, deep-link return and cloud synchronization still require the owner's real-device/account check; build/install/launch does not prove those flows.

The Android Google sign-in failure reported after setup was traced to the dev server returning `invalid_client` because Google rejects its configured client secret. The existing local credential fails the same diagnostic. Separately, the local web login now preserves the mobile callback instead of always returning to `/`. Credential repair and deployment of the web fix remain pending; see [auth troubleshooting](authentication-setup.md#native-sign-in-and-callback-failures). Reinstalling the APK or changing keyboard settings cannot repair that server credential.

## iOS on this Mac

Xcode is installed and the current iOS app builds successfully for the generic iOS Simulator destination, including both simulator architectures. No iOS runtime or iPhone simulator device is installed yet, so an interactive iPhone preview needs that download first.

1. Open [the Xcode project](../../apps/apple/Habiting.xcodeproj).
2. In Xcode, open **Settings → Components** and download an iOS simulator runtime. Xcode can also offer a **Get** button beside the run destination when the runtime is missing.
3. Select the **Habiting** scheme, then choose an available iPhone simulator as the run destination. `HabitingMac` runs the separate macOS app instead.
4. Press **⌘R** or **Product → Run**. The simulator/device window opens with the app.
5. Expand **Server URL** on the login screen and enter `https://habiting.vercel.app` if you want the Production account rather than the protected dev Preview. Sign in with your own Google account.

No paid Apple Developer membership is needed for a simulator preview. A physical iPhone requires the appropriate local signing/device setup; no signing account, device registration or distribution was configured here. For the current Xcode UI, see Apple's [running apps guide](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices) and [component downloads](https://developer.apple.com/documentation/xcode/downloading-and-installing-additional-xcode-components).

The verified local simulator build command is:

```sh
xcodebuild -project apps/apple/Habiting.xcodeproj \
  -scheme Habiting -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath /private/tmp/habiting-ios-preview \
  CODE_SIGNING_ALLOWED=NO build
```

Its product is `/private/tmp/habiting-ios-preview/Build/Products/Debug-iphonesimulator/Habiting.app`. This is build evidence, not an installed or running iPhone simulator, real-device acceptance or App Store publication.
