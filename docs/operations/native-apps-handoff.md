# AI Handoff: habiting Web + Native Apps (2026-12-23)

This document captures the earlier native-app handoff. Update: on 2026-12-23 the owner explicitly requested all dev changes merged into main. Local main was fast-forwarded from `955fe5a` through all prior native/mobile/preset work and MCP commit `79cc4e9`; publication/deployment results are recorded in the deployment guide. Earlier build evidence below is historical, not a new native acceptance run.

## 1. Branches, Environments, and Databases

- **Active development branch:** `dev`. The owner explicitly authorized dev → main consolidation on 2026-12-23; the source histories now include the same native/mobile/MCP work.
- **Production branch:** `main`; deployment evidence for the consolidation is in [deployment.md](deployment.md).
- **Separated Supabase databases:**
  - **`dev` / Vercel Preview (`habiting-staging`, `bnyycjseuckmczeepyus`, `us-east-1`)**: Vercel Preview `HABITING_DATABASE_URL` (`haJ8s44hpGiPTiff`, scoped to `gitBranch: "dev"`).
  - **`main` / Vercel Production (`habiting-prod`, `vbjdumxknjdlqjxparyg`, `us-east-2`)**: Vercel Production `HABITING_DATABASE_URL` (`ElxU5iCGXTQscWW5`, scoped to `production`), with `habiting_runtime` login enabled and all 4 migrations in `supabase/migrations/` applied.
  - **SQL migrations rule:** JSON-only additions to `TrackerData` (`preferences`, etc.) do not require SQL migrations; table/column changes require a new `.sql` file in `supabase/migrations/` tested on `habiting-staging` first and applied to `habiting-prod` when merging to `main`.

## 2. Recent Web Changes Already Live on `main` & `dev`

- `/` serves `CloudTracker` directly when signed in, and `LandingPage` when signed out. `/home` always serves `LandingPage` (with `brand` links inside the tracker pointing to `/home`).
- Loading screen renders only the centered spinner (no top header bar).
- Optional 4-digit **PIN lock** (`src/features/local-tracker/pin.ts`, `preferences.pinHash`) with salted SHA-256 hashing, modal setup/change/remove in Settings, and an `Enter PIN` lock screen.
- Modal pop-up dialogs for **New / Edit habit** and **New / Edit quit**, custom in-app **Tracking** dropdown (`Checkbox` / `Counter`), empty daily progress ring when `0%` or no habits, and **Appearance** (`Light` / `Dark` / `System`) moved into **Settings**.
- Habit/Quit sorting (`custom`, `start`, `progress`, `name`, `asc`/`desc`), custom reorder, and `Move completed habits to the bottom`.

## 3. Native Apps & Mobile Sync Bridge (Included in main consolidation)

### A. Mobile/Desktop API Bridge (`api-bridge`)

- [src/server/auth/mobile-token.ts](src/server/auth/mobile-token.ts): HMAC-SHA256 signed bearer tokens (`{ iss, sub, email, iat, exp }`, 30-day TTL) signed with `NEXTAUTH_SECRET`, verified via `crypto.timingSafeEqual` (`iss === "https://accounts.google.com"`, non-empty `sub`).
- [src/app/api/mobile/auth/route.ts](src/app/api/mobile/auth/route.ts): `GET` checks `currentSession()` + `getToken()`. If signed out, redirects to `/login?callbackUrl=%2Fapi%2Fmobile%2Fauth`. If signed in, validates `redirect_uri` strictly to `habiting://auth` and redirects with `?token=...&email=...` (or returns JSON with `?format=json`).
- [src/app/api/mobile/tracker/route.ts](src/app/api/mobile/tracker/route.ts): `GET` and `POST` authenticate `Authorization: Bearer <token>`, derive `CloudIdentity`, and execute `cloudRepository().read(identity)` / `cloudRepository().mutate(identity, parsed.data)` against `dev`'s `habiting_sync` database (`503` if DB is unconfigured).
- Unit tests: `src/server/auth/mobile-token.test.ts`, `src/app/api/mobile/auth/route.test.ts`, `src/app/api/mobile/tracker/route.test.ts`.

### B. iOS & macOS SwiftUI Apps (`apps/apple/`)

- Multiplatform Xcode project [apps/apple/Habiting.xcodeproj](apps/apple/Habiting.xcodeproj) with shared schemes:
  - `Habiting` (iOS 17+)
  - `HabitingMac` (macOS 14+)
- `habiting://auth` URL scheme registered in `apps/apple/iOS/Info.plist` and `apps/apple/macOS/Info.plist`.
- Uses `ASWebAuthenticationSession` against `https://habiting-git-dev-srihas115-projects.vercel.app/api/mobile/auth` (configurable in Settings), Keychain token persistence, and `GET`/`POST /api/mobile/tracker` sync.
- Implements Habits, Quit (live timer + milestone ring), Progress (monthly dual-ring calendar), and Settings (account, timezone, Light/Dark/System, move completed to bottom, 4-digit PIN lock, JSON export).

### C. Android Kotlin + Jetpack Compose App (`apps/android/`)

- Gradle Kotlin DSL project under [apps/android/](apps/android/) (`com.habiting.app`).
- Chrome Custom Tabs Google sign-in opening `https://habiting-git-dev-srihas115-projects.vercel.app/api/mobile/auth`, deep link `habiting://auth` handled in `MainActivity`, EncryptedSharedPreferences + DataStore (`AuthStore.kt`), and `HabitingApi.kt` syncing with `/api/mobile/tracker`.
- Implements Habits, Quit, Progress, Settings, proportional scoring, quit rules, and SHA-256 PIN lock, plus unit tests in `DomainLogicTest.kt`.

## 4. Verification Status & Next Steps

### Verified on `dev`

- **Contract alignment:** `/api/mobile/auth` (`habiting://auth?token=...&email=...`) and `/api/mobile/tracker` (`Authorization: Bearer`, `CloudDocument`, `mutationSchema`) match `apps/apple/` and `apps/android/`.
- **Web checks:** `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (23 files, 168/168 tests), and `npm run build` all passed.
- **Apple builds:** `xcodebuild` succeeded (`** BUILD SUCCEEDED **`, exit 0) for both `HabitingMac` (`-sdk macosx`) and `Habiting` (`-sdk iphonesimulator`).

### Remaining Gaps / Next Steps

1. **Android build:** Android SDK / Gradle are not installed on this Mac (`~/Library/Android/sdk` absent), so `apps/android/` has not been compiled with `./gradlew assembleDebug` or `./gradlew test` yet. Open `apps/android/` in Android Studio to sync Gradle and run tests/emulator.
2. **Live `dev` end-to-end auth & sync:**
   - Note that `dev` (`https://habiting-git-dev-srihas115-projects.vercel.app`) is behind Vercel Deployment Protection unless disabled or accessed with a Vercel bypass/session; native `ASWebAuthenticationSession` / Chrome Custom Tabs will hit Vercel's sign-in gate first if Preview Protection is enabled, or work directly once deployed/public.
   - Push `dev` to `origin/dev` before testing native apps against `https://habiting-git-dev-srihas115-projects.vercel.app/api/mobile/auth`.
3. **Playwright E2E tests:** Local Chromium headless shell binary was not installed on this Mac (`npx playwright install` needed for local Playwright runs).
