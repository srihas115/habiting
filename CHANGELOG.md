# Changelog

Record notable completed changes here; [ROADMAP.md](ROADMAP.md) tracks unfinished work. The package currently declares `0.0.1`, but no versioned release/tag exists. All entries below are **unreleased development work**; the foundation demonstration is hosted, but no versioned release/tag has been created. Newest entries first; create a version heading only when an actual release/tag is approved and created.

## Unreleased

- Added **Decoy PIN** for **Hidden Habits** under **Settings → Privacy & security → PIN & lock** (`preferences.hiddenDecoyMode`, `preferences.hiddenDecoyPinHash`, `preferences.hiddenDecoyContent`). When enabled (gated behind the real Hidden items PIN to configure), entering either a chosen separate 4-digit decoy PIN or any wrong 4-digit PIN silently unlocks a decoy view showing either an empty hidden list or deterministic harmless sample habits and quits with local-only controls—never revealing real hidden items.

- Added the **Opal** app icon (`public/icons/opal.png`, `icon:opal-logo`) to **Learning & work** in the habit and quit icon picker.

- Added **Gallery** view for **Habits** (`preferences.habitView`: `list` or `gallery`), with a **List | Gallery** toggle on the **Habits** toolbar and a **Habit view** option under **Settings → App → Habits**. Gallery cards show the habit icon, name, `⋯` menu (with **Stats / Activity history** inside), centered progress ring, and full-width bottom controls for boolean, counter, timer, and checklist habits.

- Added `⌘F` / `Ctrl+F` shortcut support to focus and select the current tab’s search bar (alongside `/`) on **Habits**, **Quit**, **Yearly**, and **Settings**; leaves native browser Find intact on tabs without a search bar or when a dialog is open.

- Made the **dev preview** badge much smaller (`8px`, `padding: 2px 5px`, softer border) and kept it on the same line to the right of the **habiting** wordmark instead of wrapping above **by srihas**.

- Updated the **Use classic green & red rings** toggle under **Settings → App → Appearance** (`preferences.habitRingColors`: `theme` or `classic`) so classic mode colors **Habits** in `#008000` and **Quits on track** in `#FF0800` while keeping **Still to do** gray; removed the **Not tracked** / **No habits** legend entry and untracked outer ring stroke from the Progress calendar.

- Refined **Quits → Gallery** cards: added the `⋯` menu with **Stats** inside the dropdown, removed extra double spacing between the icon and quit name, and added the live elapsed timer (or day count) right above **Start again…**.

- Added **Duolingo** icons to **Learning & work** in the habit and quit icon picker: a simple outline SVG (`public/icons/duolingo.svg`, `icon:duolingo`) and the official rounded bird PNG (`public/icons/duolingo.png`, `icon:duolingo-logo`).

- Tightened vertical spacing between the **habiting** wordmark and **by srihas** byline in `src/app/globals.css`.

- Added **Day you started**, **Largest streak**, **Smallest streak**, and **Total relapses** summary cards inside each quit's **Stats** dialog (`quitStreakStats`, `formatStreakDuration`).

- Added **Quit view** (**List** / **Gallery**) and **Progress indicator** (**Ring** / **Border bar** / **Tank fill**) options under **Settings → Quit** (`preferences.quitView`, `preferences.quitIndicator`), synced live with the **List | Gallery** toggle on the **Quits** tab. Both **List** and **Gallery** cards render the selected indicator cleanly while preserving menu/dialog overflow and reduced-motion preferences.

- Added custom **Nose** (`public/icons/nose.svg`, `icon:nose`) and **Nose side** (`public/icons/nose-side.svg`, `icon:nose-side`) SVG icons to **People** in the habit and quit icon picker.

- Added custom **Mouth** (`public/icons/mouth.svg`, `icon:mouth`) and **Zipper mouth** (`public/icons/zipper-mouth.svg`, `icon:zipper-mouth`) SVG icons to **People** in the habit and quit icon picker.

- Made the desktop **Search habits** and **Search quits** bars compact by default (`280px`) and auto-expand smoothly when the typed query exceeds that width (capped to the remaining row width; stay full-width on narrow mobile screens).

- Updated browser tab favicons (`/touch-icon/[palette]-[mode]-favicon.png`) to use the rounded `public/icon.svg` shape with transparent corners while keeping iOS `apple-touch-icon` and Android manifest icons full-bleed.

- Tuned mobile tracker header top spacing to `padding-top: calc(env(safe-area-inset-top, 0px) + var(--space-8))` (between the previous `var(--space-3)` and `var(--space-12)`) so the `habiting` logo and wordmark clear the iOS Dynamic Island and status-bar edge blur without excessive top gap.

- Added optional custom iOS dock arrow logos (`1024×1024` PNG and SVG variants for iOS dark green, bright green, and light-mode solid green) under `public/icons/ios-dock/` without changing the default app icon.

- Removed the duplicate **Shortcuts** button from the desktop sidebar footer (keyboard shortcuts remain in **Settings → Keyboard shortcuts** and still open via `Ctrl+/` / `⌘/`).

- Merged **Settings → Themes** into **Settings → Appearance** so Light/Dark/System mode and color palette themes live together in one place.

- Matched the **Progress** calendar's inner **Quits on track** ring, legend dot, and quit secondary accents (`--quit-progress`, `--quit-tint`, `--on-quit`) to a harmonious tonal shade of every light and dark theme (all 20 combinations WCAG 2.2 AA `>= 4.59:1`), removing the hardcoded purple ring on non-lavender themes.

- Reverted the opt-in server-side tracker encryption implementation (`af6532c`) and parked it on branch `feat/tracker-encryption` for later rollout (**ENH-25**); no hosted env vars or database rows were changed.

- Added the themed Home Screen arrow beside the tracker wordmark and extra clearance below the mobile status bar.

- Enabled standalone web app installation in Android Chrome. All themes share one app identity and launch into Habits.

- Added fingernail and back-of-hand icons to Health in the habit and quit pickers.

- Android Home Screen shortcuts and the browser icon now use the selected palette and appearance.

- New iOS Home Screen shortcuts use the selected web palette and light or dark appearance.

- Added LinkedIn to the web icon picker for habits and quits.

- Quit card progress rings now match the selected theme’s New quit button in light and dark modes.

- Added a curated **Metallic** section to **Settings → App → Themes** (`Brushed Titanium`, `Gunmetal & Electric Blue`, and `Black Steel & Gold`) with metallic CSS gradient tokens (`--gradient-titanium`, `--gradient-gunmetal`) displayed as sheen swatches on the picker cards while preserving neutral gray UI surfaces and WCAG 2.2 AA contrast in both Light and Dark modes.

- Added a **Themes** color palette picker under **Settings → App → Themes** (`src/components/theme-palette-setting.tsx`, `src/config/palettes.ts`, stored in `localStorage` as `habiting-palette` with a pre-paint initializer in `src/app/layout.tsx`) offering **Hunter Green** (default), **Sage & Cream**, **Midnight & Lime**, **Lavender & Indigo**, **Ocean Blue**, **Terracotta & Sand**, and **Mint & Charcoal** while preserving the calm neutral gray surfaces in both Light and Dark modes. Every palette is verified to meet WCAG 2.2 AA contrast (`>= 4.5:1`) in both modes.

- Updated the web, iOS/macOS, widget, Android, favicon, and iOS Home Screen / bookmark icon color palette from emerald green to the owner-specified palette (Hunter Green `#386641` primary/habit/focus/success and icons in light mode, Yellow Green `#a7c957` in dark mode, Vanilla Cream `#f2e8cf` light warning tint, and Blushed Brick `#bc4749` light / `#e38688` dark danger).

- Added small **Today** and medium **Last 7 Days** iOS Home Screen widgets. They show aggregate progress for visible habits and clear the saved summary on sign-out or when an app PIN is configured.

- Added a new **Yearly** progress tab (`src/features/yearly/`) for annual target goals (such as reading 20 books by the end of the year):
  - Includes a year switcher (`‹ 2026 ›`), overall year completion ring and decimal score, separate equal-height rounded goal cards, inline optional icons, progress bars with a current-year **today pace marker** (`Ahead of pace`, `On pace`, `Behind pace`, `Goal reached`), `−` / direct count editor / `+` controls, optional notes, search (`/` and **Search all** `⌘K`), and `⋯` **Edit** / **Delete** actions.
  - Can be hidden or shown anytime via **Settings → Yearly → Show Yearly tab in navigation** (`preferences.showYearlyTab`, enabled by default).
  - Updated mobile bottom navigation to use equal-width auto columns so both 4-tab and 5-tab layouts fit cleanly down to `320px`.

- Fixed the **Progress** calendar so no gray "Not tracked" circles render before your 0th tracking birthday (first started habit or confirmed/automatic quit), and none appear before your first action.

- Gave every habit card in `.habitList` (and matching skeleton rows) a consistent equal height (`grid-auto-rows: 1fr`, `min-height: 136px`, centered content) across Checkbox, Counter, Checklist, and Timer habits.

- Added a custom monochrome **Toothbrush** SVG icon (`icon:toothbrush`) beside **Dental** under **Health** in the shared **Icons** picker (searchable by `toothbrush`, `brush`, `teeth`, `tooth`, `dental`, `hygiene`, `floss`, `morning`, and `night`).

- Updated the Habits list (and matching skeleton loader and **Settings → Hidden items** habits list) so each habit renders as its own separate rounded card with `var(--space-4)` spacing, matching the **Quit** tab layout.

- Fixed the habit and settings row **⋮** action menu (`HabitMenu`) getting clipped on completed or bottom-row habits: removed `overflow: hidden` from `.settingsList` (preserving concentric rounded corners on first/last rows), switched `.habitList` to separate rounded cards, and flipped the menu upward automatically when there is more room above the trigger than below.

- Removed the active **Blur screen when tabbed out** / **Blur window when unfocused** privacy blur overlay, Settings toggle, universal search entry, CSS rules, and E2E test from web and `apps/apple/` and tabled it as **ENH-26** in [ROADMAP.md](ROADMAP.md) to fix later (`preferences.blurOnTabOut` stays accepted as an inert optional field for backwards compatibility with existing saved accounts).

- Upgraded the native **macOS (`HabitingMac`) and shared iOS (`Habiting`)** SwiftUI apps in `apps/apple/` to match the latest web features:
  - Added **Timer** habits and native **`FocusTimerView`** (`Timer`, `Stopwatch`, and `Clock` modes, progress ring, silent extra time, and **Focus Lock** hold-to-exit ring) plus `− 1m` / `+ 1m` quick corrections.
  - Added **Interval** habits (`Every N days` with presets and first due date, `Weekly` weekday buttons, `Rolling window`, inner `Checkbox`/`Counter`/`Checklist` goals, off-day visibility, and **Option B** due-day-only scoring).
  - Synced the unstarted-habit scoring rule (`startedDate`), hidden-habit filtering, and decimal score display (`%.2f%`).
  - Added macOS menu bar keyboard shortcuts (`⌘1`–`⌘4` navigation, `⌘N` New Habit, `⌘R` Sync Now), upgraded 4-dot circular keypad **PIN lock** with wrong-PIN shake, grouped macOS Settings form style, sidebar account footer, and static skeleton loading rows.

- Added an opt-in **Blur screen when tabbed out** privacy setting in **Settings → Privacy & Security → PIN & lock** (`preferences.blurOnTabOut`, default off) that blurs the entire app when you switch tabs or windows and shows _"Tab back in to see your habiting"_.

- Updated **Unlock Hidden Habits** to use the shared 4-dot + circular numeric keypad UI with wrong-PIN shake feedback, widened the desktop **Stats** popup (`900px`) so the full 53-week **Jan–Dec** activity chart fits without clipping, added a vertical mobile heatmap (`<= 600px`), and fixed `.dangerOutline` icon alignment so the trash icon sits to the left of **Delete**.

- Added **Interval** as a standalone habit tracking type with **Option B (due day only)** scoring so off days never lower your daily score or Progress activity chart:
  - Supports three customizable schedule modes: **Every N days** (with customizable start/anchor date and quick presets), **Weekly** (pick any combination of weekdays Sun–Sat), and **Rolling window** (completing the goal covers the next N−1 days).
  - Supports three inner tracking formats (**Checkbox**, **Counter** with custom target/unit, and **Checklist** with named steps and optional per-step reminders) plus off-day visibility (**Show muted** with early logging, or **Hide until due** with an inline **Show** toggle).

- Updated the web UI and design documentation (`CLAUDE.md`, `DESIGN.md`) to follow the Claude Code Design Playbook guidelines: flattened `/login` (removed eyebrow kicker and outer card, added `Last used` cue), removed decorative eyebrow kickers and `Coming soon` pill badges on `/` and `/settings/integrations`, replaced the blank loading spinner with a static gray workspace skeleton, converted mobile `ConfirmDialog` modals (`<= 600px`) into bottom sheets, added wrong-PIN shake feedback, centralized `--birthday` / `--on-birthday` tokens, aligned concentric corner radii across menus/popovers/toasts, and capped the Tracking listbox height on short landscape screens.

- Added **Timer** as a fourth habit tracking type with an iOS-style fullscreen focus view (`Countdown`, `Stopwatch`, and `Clock` modes), optional **Focus Lock** hard mode with customizable hold-to-exit duration (default `15s`, pointer/touch and keyboard `Space`/`Enter`), per-habit **tab-hidden behavior** (`Keep counting` vs `Pause automatically`), silent extra-time tracking past the goal (with an optional **Keep hard lock active after reaching goal** toggle), Screen Wake Lock + fullscreen + `beforeunload` guard, `localStorage` session persistence, `− 1m` / `+ 1m` quick corrections, and proportional second-level scoring.

- Added opt-in **Notifications** and **Checklist** support across Web, iOS/macOS, and Android:
  - Added optional `reminderTime` (`HH:mm` in the account timezone) per habit (Checkbox/Counter) and per check-in item (Checklist), plus `preferences.notificationsEnabled` (default off). Hidden habits are excluded from reminders on every platform.
  - **Web:** Added **Settings → Notifications** with live permission status, opt-in toggle, test button, scheduled reminder list, and deduplicated local browser `Notification` API checks while the tab is open (clearly noting background delivery requires the iOS/Android app).
  - **iOS / macOS (`apps/apple`):** Added `NotificationScheduler` using `UNUserNotificationCenter` with repeating daily timezone-aware triggers, test notification, and full **Checklist** UI/commands.
  - **Android (`apps/android`):** Added `NotificationScheduler` using `AlarmManager` (`POST_NOTIFICATIONS`, notification channel, `BOOT_COMPLETED` reschedule receiver), test notification, **Settings → Notifications** toggle, and `Checklist` / `CheckItem` model support.

- Added **Checklist** as a new habit tracking type alongside **Checkbox** and **Counter**: define named check-ins (e.g., **Brush teeth** with **Morning** and **Evening**), check each part independently with proportional daily credit (`1/2 = 50%`), preserve historical check-in labels across edits, and see which specific check-in was missed in the **Progress** day preview.

- Added a subtle CSS confetti burst around today’s percentage readout when completing a habit brings today’s score up to `100.00%` (uses semantic palette tokens, does not fire on reload or past days, and respects `prefers-reduced-motion`).

- Moved the **Search all** (`⌘K` / `Ctrl K`) trigger in the desktop sidebar to sit directly above the **Habits** tab while keeping **Shortcuts** (`⌘/` / `Ctrl /`) and project links pinned at the bottom.

- Added the **Log out…** button (with the shared confirmation dialog) to **Settings → Account** as well as **Settings → Danger zone**.

- Unlocked **Settings → Hidden items** now gives full **Habits** and **Quit** controls without unhiding: hidden habits include a date switcher (to log today or past days), checkbox/counter logging, **Activity**, a **⋯** menu (**Edit**, **Move to folder…**, **Unhide**, **Delete**), and a primary **Unhide** button; hidden quits include daily check-in/undo, **Confirm yesterday too**, **Start again…** / **Earlier…**, **Stats** with **Edit history…**, a **⋯** menu (**Edit**, **Edit history…**, **Move to folder…**, **Unhide**, **Delete**), and a primary **Unhide** button.

- Filtered merge commits (such as `Merge dev into main: ...`, `Merge branch ...`, `Merge dev: ...`, and multi-parent Git merges) out of `/api/changelog`, the **What’s New** pop-up, and the **Changelog** dialog so only actual changes are shown.

- Reorganized the **Settings** tab into a categorized master-detail layout with a searchable left sidebar on desktop (grouped under **Account**, **App**, **Privacy & Security**, **Data & Updates**, and **Danger zone**), hairline-divided detail panels, a new **Keyboard shortcuts** category reusing the real shortcut list, a mobile category-list drill-down with a **← Settings** back button, and direct category deep-linking from **Search all** (`⌘K`/`Ctrl+K`) and the **Restore in Settings** delete toast.

- Added a single **"What’s New"** floating pop-up shown only on `main` when a new commit arrives (never on `dev`), formatted with concise date and relative age, linked commit bullets, remaining change count, contributor/change summary link to GitHub, clear **×** close button, **"Don’t show these again"** action, and a **Show “What’s New” pop-up when main updates** toggle in **Settings → Changelog** (enabled by default).

- Habits now only start counting toward daily scores, the Progress calendar, and per-habit Activity charts on the first local date you log progress (`count > 0`); unstarted habits stay visible in the Habits list with a subtle `"Starts when you first log it"` hint (and unchecking/decrementing the only logged day back to `0` treats the habit as unstarted again). The Progress birthday badge uses the earliest real action across started habits and quits (automatic quit start/resets, or confirmed check-ins/resets for daily check-in quits).

- Fixed the Progress calendar birthday badge and visible day range so they start from your earliest habit or quit (including backdated quits) rather than only account creation date, and show no birthday badge when you have no habits or quits yet.

- Added the **Changelog** section and **View changelog** dialog to the bottom of the landing page, sharing the same date-grouped GitHub commit viewer used in Settings.

- Made modal dialogs and the 4-digit PIN keypad more compact on short landscape viewports (`<= 500px` tall) so all keys and actions stay reachable without excessive scrolling, and removed leftover top dividers inside the Habit and Quit stats dialogs.

- Reset scroll position to the top when switching between Habits, Quit, Progress, and Settings so headings and primary actions aren't left scrolled out of view on short viewports, and tightened vertical spacing on short landscape phones (`<= 500px` height).

- Moved the **Search habits** bar into the date row beside the date controls on desktop/tablet (and directly above the daily summary card on phones).

- Added keycap hints (`/` inside search inputs, `⌘K` / `Ctrl K` on **Search all**, and `⌘/` / `Ctrl /` on **Shortcuts**) plus a **Keyboard shortcuts** dialog toggled by `Ctrl+/` or `⌘/` listing all active tracker shortcuts.

- Quit milestones now animate open and closed like an FAQ dropdown (respecting `prefers-reduced-motion`), and **Reset default** sits beside **Add** underneath the amount/unit row.

- Added subtle web animations adapted from `daily-streak-counter`, all respecting `prefers-reduced-motion`:
  - Route navigation fade-in (`src/app/template.tsx`) and tab panel fade-in for Habits, Quit, Progress, and Settings (`fadeIn`, 250ms).
  - Numeral pop (`pop`, 300ms) on habit counter increments, daily score increases, and daily check-in quit confirmations.
  - Completion background wash (`400ms`) on habit rows, the daily summary card at 100%, and confirmed daily check-in quit cards (using existing semantic `--habit-tint` and `--quit-tint` tokens).
  - Tactile button press scale (`scale(0.97)`, `100ms`) across shared button/link primitives and tracker/quit action controls.
  - Intentionally skipped automatic check-in audio (`playDing`) because sound defaults off in this project.

- Log a quit relapse now or choose an earlier date and time within the current streak. The timer and history use the selected time.

- Adjusted web dialog padding and PIN keypad spacing. Habit and quit labels sit closer to their fields, and milestone amounts and units share a row on phones.

- Milestones now open like Presets in New quit and Edit quit. The collapsed section shows the selected count.

- The changelog keeps the same height across pages and scrolls long lists inside the dialog.

- Set and confirm app and hidden-item PINs with a digits-only keypad or keyboard. Matching entries save automatically. Mobile PIN dots appear without a surrounding rectangle.

- The web changelog opens without focusing search and shows one page per date. Search by keyword and use the arrows to navigate between matching dates.

- Deleted habits and quits expire after 30 calendar days, including their history. Settings shows the deadline. Cleanup runs on tracker access and includes previously deleted items.

- Added web search for Habits, Quits and Settings. Press / to focus the current search or ⌘K or Ctrl+K to search across tabs.
- Moved habit and quit stats into dialogs and reused the regular card layouts for revealed items. Removed a duplicate calendar day dialog.
- Separated the optional app and hidden-item PINs by default while preserving existing shared PINs.

### Fixed

- Constrained quit date and time inputs inside their grid columns with a reset native appearance so they keep their gap and stay within mobile dialogs (including iOS Safari).

- Escape closes the nested habit icon picker without also closing its parent editor. Updated browser expectations for the existing landing/tracker routing and custom Tracking dropdown, and wait for the editor animation before checking contrast.

### Added

- Planet Fitness and 29 other gym/fitness-studio logos in a searchable Gyms category, available to both habits and quits. Bundled brand images use a light backdrop so dark marks remain visible in dark mode; no third-party requests occur when using them.

- Habits and quits share a Restaurants icon category with 68 major chains (including McDonald's and Taco Bell), a generic Restaurant icon, searchable brand names and food/coffee terms, and visible restaurant labels. Brand images are bundled locally, with no third-party requests when choosing or displaying an icon.

- Per-habit GitHub-style activity history on the web: expand the chart icon on a habit row for the past 365 days, proportional green shading, dated counts/targets and summary totals. Full-size date controls inspect days and open historical corrections. Untracked days stay distinct from tracked zeroes. Quit tracking and stored data are unchanged.

- Added Lie, Gambling and Sugar to the Quit presets on web, Apple and Android, with matching icons. Existing presets and Custom remain available.
- Authenticated MCP tools for daily summaries, up to 60 days of habit/quit progress, habit logging/creation, quit creation and daily quit check-ins. Current MCP metadata/discovery and legacy initialization share the existing account-scoped cloud commands and retry receipts. Added cloud Settings connection controls, an optional dependency-free stdio bridge, tests and [client/ChatGPT setup instructions](docs/operations/mcp-setup.md). Live ChatGPT linking, scoped credentials and individual token revocation remain pending.

- **Native iOS, macOS, and Android apps + mobile sync bridge (included in the owner-authorized main consolidation)**:
  - Added `/api/mobile/auth` (`src/app/api/mobile/auth/route.ts`) and `/api/mobile/tracker` (`src/app/api/mobile/tracker/route.ts`) with HMAC-SHA256 bearer tokens (`src/server/auth/mobile-token.ts`) so native apps authenticate via Google in the system browser (`habiting://auth`) and sync directly with `dev`'s `habiting_sync` database.
  - Added native SwiftUI multiplatform **iOS** (`Habiting`) and **macOS** (`HabitingMac`) targets under `apps/apple/Habiting.xcodeproj` (both verified with `xcodebuild`).
  - Added native Kotlin + Jetpack Compose **Android** app under `apps/android/` (Gradle build pending Android SDK).
  - See [docs/operations/native-apps-handoff.md](docs/operations/native-apps-handoff.md) for architecture and remaining verification notes.
- **Optional 4-digit PIN lock** (`src/features/local-tracker/pin.ts`, `preferences.pinHash`): Salted SHA-256 PIN setup/change/remove in Settings, quick lock button, and an `Enter PIN` lock screen hiding all habit/quit/progress/settings content until unlocked.
- **Habit & Quit sorting** (`src/features/local-tracker/sort.ts`, `sort-control.tsx`): Sort by custom order, start time, goal progress, or name (ascending/descending), plus a Settings toggle to move completed habits to the bottom.
- **Quit tab** (MVP-11). Track behaviors you want to stop, each counted automatically or by daily check-in:
  - Automatic quits count up from when you started (which can be earlier than now) and show a live timer.
  - Daily check-in quits count consecutive days you confirm. You can confirm today or yesterday. A missed day breaks the run but never counts as a slip.
  - Each card shows the current streak, best, a ring toward the next milestone (1, 3, 7, 14, 21, 30, 45, 60, 90, 180, 365 days) and totals.
  - **Start again…** confirms in a supportive pop-up and keeps your best, earned milestones and history.
  - Quits can be edited, deleted (with Undo), restored from **Settings → Deleted quits**, or deleted forever.
  - The Progress calendar adds an inner purple ring for quits on track, with a monthly "Quits on track" average.
- **Delete forever** for deleted habits, one at a time or with **Delete all forever** in Settings → Deleted habits. It removes the habit and every day it was tracked on all devices, so past scores no longer include it. Only habits that are already deleted can be removed forever.
- Deletes and Danger-zone actions now confirm in a pop-up warning (a modal dialog: focus stays inside, Escape or Cancel closes it and returns focus). This covers deleting a habit right away or when asked, Delete forever, Log out and Delete all habits, which still requires typing `DELETE`. A delete scheduled for tomorrow still happens without a prompt and offers Undo.
- The Progress tab is now a month calendar of score rings (ENH-03), replacing the 14-day list. Each day's ring fills with its score. A day with habits but no progress shows an empty ring, a day with no habits shows a dotted ring, and future days have none. Arrows page back to the month tracking started. Tapping a day opens it in Habits. Below it: the month's average score, full days and days tracked.
- A small notification pops up when a habit is deleted. A delete scheduled for tomorrow offers **Undo**; a delete that takes effect right away links to **Restore in Settings**. It dismisses itself after 5 seconds or with ×, and is announced to screen readers.
- A Danger zone at the bottom of Settings. **Log out** and **Delete all habits** each open a second confirmation. Deleting all habits also requires typing `DELETE`, removes every habit and its history on every device, and keeps the account, timezone and settings. Sign out is now only in the Danger zone.
- iOS "Add to Home Screen" shows the habiting logo with the "habiting" wordmark and "by srihas" underneath. The artwork is `public/home-screen-icon.svg` (lettering outlined from Geist, SIL OFL), rendered at build time into the 180×180 PNG iOS requires. The suggested Home Screen name is "habiting" instead of a letter tile and the page title.

### Changed

- The **Today** button beside the date picker only appears when you're viewing another day.
- Downloaded backups are indented JSON, so they read cleanly in an editor. If indentation would push a very large backup past the 2 MB restore limit, it is saved compact instead. Restoring accepts both forms.
- A habit card's pencil and trash buttons are combined into one ⋮ menu with **Edit** and **Delete** (or **Cancel delete**). It follows the standard menu-button pattern: arrow keys move between items, and Escape or a click outside closes it and returns focus.
- The separate account page is folded into **Settings → Your account**, which now says how long the login is remembered. `/account` redirects to the Settings tab (`/habits?tab=settings`), and sign-in's off-origin fallback returns to `/habits`.
- The tracker no longer shows a "Saved to your Google account · email" banner when cloud saving works. The unsynced browser-only label and the save-error notice remain.
- The Profile tab is now **Settings**. It holds Sign out (the header keeps it only on setup, loading and error screens), the account panel with **Tracking since** the account's start date and a live stopwatch (new trackers record their setup time; older ones use their first habit's creation time), a **When I delete a habit** setting (right away, from tomorrow (default) or ask each time) and a **Deleted habits** list with Restore.
- The habit archive button is now a **Delete** (trash) button. Deleted habits keep their history and can be restored from Settings; deleting right away asks for confirmation and discards today's progress for that habit. Restoring follows the same timing setting.
- Editing a habit's tracking type, target or unit asks whether the change starts **today** or **tomorrow** (default today). From today, the habit switches immediately and today's progress carries over, capped at the new target (a checked box counts as 1); earlier days keep their original goal. Previously such changes always started tomorrow.
- Checkbox habit cards no longer show "One small step" / "Done for this day"; counters keep their count.
- The footer and sidebar support links are merged into one Buy Me a Coffee link (GitHub Sponsors removed), and the Progress and Profile pages lose their small eyebrow captions; Profile is titled "Your profile."
- The home page hero has a **View source code** button linking to the GitHub repository.
- Habits can have an optional icon, chosen in a Notion-style picker opened from a button directly above the habit name. Tabs: **Emoji** (all 1,870 standard emoji from Unicode 15.0, generated by `scripts/generate-emoji.mjs`), **Icons** (146 curated Tabler icons) and **Upload** (pick or paste a PNG, JPEG, WebP or GIF; it is cropped to a 64-pixel square in the browser and stored with the habit as a small image, at most about 12 KB). Each list has search, including everyday words such as "pray", "water" and "gym", category shortcuts and a shuffle button; **Remove** clears the icon. Icons change immediately, like names. Saved data and backups without icons stay valid; anything else (unknown icons, SVG or remote images, multiple emoji) is rejected on the device and the server.
- Tracking options read just "Checkbox" and "Counter", and the Profile "Your account" panel now also says where habits are saved, replacing the separate sync panel.
- Keyboard and text-field focus rings use the theme green instead of purple in light and dark themes.
- The "habiting" logo at the top left of the tracker sidebar and home page now links to the home page.
- The home page footer shows the same GitHub, LinkedIn, GitHub Sponsors and Buy Me a Coffee links in place of the "A little, often." caption, on every screen size.
- The tracker sidebar shows small GitHub, LinkedIn, GitHub Sponsors and Buy Me a Coffee links (Tabler icons) in place of the "A little, often" note, following the TextFitAI footer.
- Removed the "Today is a fresh page" eyebrow, the "Every little bit counts." line (tracker and home page) and the settings note about next-day changes and timezone from the tracker.

- Google-account tracker/API and prepared RLS-scoped PostgreSQL document storage, atomic commands, retry receipts and explicit old-history import. Cloud database activation remains pending; no hosted sync is claimed.
- Account-separated browser tracking when no database is configured, with fresh session checks before local saves, sign-out/cross-tab locking and validated browser-only backup restoration. Old guest archives remain intact until explicit import.

- Google-only sign-in through Auth.js (`next-auth` 4.24.15) with the owner's Google Cloud OAuth client: **Continue with Google**, verified-email-only policy, PKCE/state OAuth, encrypted 30-day HttpOnly session, server-rendered account page and sign-out, plus step-by-step setup docs. The four Google variables are configured for the feature/dev Previews; the owner reports Google sign-in works. Google login and header/account sign-out are now merged/deployed on protected dev through PR #6; cloud storage remains inactive.

- Managed email/password → email-code login slice with provider-validated full-flow assurance, persistent HttpOnly cookies, renewal and sign-out, account/setup screens and a version-controlled Descope flow. Google is deferred; local habits remain unsynced and unassigned to accounts. Merged into dev through PR #5 with branch-scoped public configuration; live email/session proof is still pending.

- Browser-local `/habits` working model: confirmed timezone, daily checkboxes/counters, proportional progress, dated corrections/history, next-day target/archive/restore, reload persistence, storage recovery, cooperating-tab locks and portable validated JSON backup/restore. Local-only/unencrypted storage and absent cloud sync are explicit.

- GitHub Sponsors (`srihas115`) and Buy Me a Coffee (`srihas`) repository funding links, matching TextFitAI, with support links in the README. GitHub display remains pending publication to the default branch and the repository's Sponsorships setting.
- Version-controlled Supabase MVP/quit/integration storage migrations with RLS, issuer/opaque-subject mapping, same-owner constraints, dated settings and restricted client writes. Trust defaults to deny all; no remote schema/auth changes or provider activation.
- Disposable local PostgreSQL schema/RLS tests and CI command using installed tools only, plus operator staging instructions. Local SQL execution remains sandbox-blocked; hosted CI now passes 609 SQL assertions against a disposable database.

- Configured main/dev branches and a Git-linked Vercel Hobby project, preserving the original source branch. Production and the protected Git-sourced dev Preview are READY; public routes and the dev sign-in redirect were verified. Added deployment and agent-tooling guidance.

- Central root roadmap with the owner's five phases, checkboxes, priorities, complexity, dependencies, blockers, decisions and maintenance rules.
- Contribution guide and canonical `docs/engineering/architecture.md` / `docs/engineering/integrations.md` documentation.
- Next.js/React/TypeScript foundation with pinned dependencies/runtime, Tailwind semantic themes, Tabler Icons, local welcome page, working light/dark/system controls, and fallback pages.
- Pure proportional scoring/local-date utilities, environment validation, Vitest coverage, Playwright/axe preview checks, and GitHub Actions verification configuration.
- Seven-provider integration catalog preview; server-only adapter contracts, normalized evidence/criteria and deduplication, safe errors/retry-delay helper, credential-encryption helper, and fixture-tested WakaTime daily summaries.
- Backend setup, authentication evaluation, proposed database/security designs, testing evidence and AI-agent guidance. Schema references are not applied migrations.

### Changed

- The "habiting" wordmark in every header now has a small lowercase "by srihas" line beneath it (shared `BrandName` component; byline in the central brand config).
- Timezone choice (setup and Profile) is now a real dropdown of every IANA zone, grouped by region and labelled with the place and current UTC offset (for example "Chicago (GMT-6)"). A saved or device zone the browser does not list is still offered, so existing selections are kept.
- The account timezone is asked once at account creation and can be changed later in Profile. A change applies from then on; recorded days keep their dates, targets and recorded timezone. The Habits screen no longer shows the zone.

- Expanded future planning with example habits and a new-account tutorial, later paid Pro account/UI customization and redeemable owner-generated Pro codes, and a frontend redesign deferred to the end of Phase 5. These are roadmap entries only.

- Deferred optional Google Drive synchronization beside the existing Drive-backup roadmap item; Supabase remains the current cloud-sync direction. No Drive integration was implemented or enabled.

- Consolidated Google sign-in, account tracking, prepared cloud code and roadmap work into dev through PR #6; the dev Preview is READY/protected. Removed completed work refs while retaining history-export previews; main/Production remain unchanged.
- Split Phase 5 native-app planning into Android first (EXP-02), then iOS (EXP-06); both remain planned work.

- Removed Descope entirely (SDKs, managed flow JSON, custom session/refresh/logout routes and `DESCOPE_*`/`AUTH_ORIGIN` variables), superseding the password → email-code login slice.

- Merged the browser-local tracker and lean project tooling into dev through PR #4 after owner approval; verified its protected dev Preview. Retained the feature URL for existing local history and recorded the unchanged hosted CI prerequisite blocker.

- Prioritized the usable local tracking slice (MVP-21) ahead of managed-auth/cloud activation in the existing five-phase roadmap. No cloud security prerequisite was removed; locked dependency installation was approved without upgrades.

- Added a lean, project-scoped Codex configuration that disables unrelated skills and extra plugin bundles while preserving shared installations and the project's development connections.

- Organized guides into indexed product, engineering, operations and archive folders; moved design/test configs out of the root and removed obsolete redirect files. Updated links, test-runner roots/output paths, scripts and formatter ignores. Dependency declarations and lockfile ranges were checked offline; runtime verification now passes after the later owner-approved locked dependency install.

- Updated README deployment links, current feature status and main/dev workflow; corrected source-branch references after the fully merged `chore/rename-habiting` branch was deleted at the owner's request.

- Added optional streak freezes to the deferred Phase 2 roadmap, with eligibility/activation/counting rules left for later review. No streak-freeze functionality is implemented.
- Renamed app, package/lockfile, branding, namespaces, docs, Git remote and GitHub repository to lowercase `habiting` on 2026-12-19. `main` README is renamed; full app publication is in [PR #1](https://github.com/srihas115/habiting/pull/1), merged as `ffc7a02`.
- Reorganized the old development phases into the owner's current MVP, enhanced tracking, integrations, monetization/growth, and expansion phases. Existing approvals retain their original scope.
- Recorded the ad-free subscription proposal and optional social features as future decisions; no billing, ads or sharing has been implemented.

### Fixed

- Cloud database connections now trust the pinned public Supabase Root 2021 CA for Supabase hosts, keeping strict certificate and hostname verification. Without it every hosted cloud request failed with `SELF_SIGNED_CERT_IN_CHAIN`.
- Restored the separate agent, authentication, security, testing and changelog guides after a documentation assembly error; their historical guidance/evidence is retained.

- CI uses preinstalled pinned Node and Chrome and reports missing tools instead of installing runtime/browser/system packages. Locked project dependencies remain the only approved install. The inherited first feature run downloaded Node/Chromium before this correction; corrected CI reports missing preinstalled Node 24.22.0 and stops; local checks used installed Chrome.

- SQL test-runner lint failure caused by a double-space regex; the matcher now handles whitespace explicitly.
- Feature-branch Vercel staging Preview builds derive an unset origin from the exact deployment hostname. Explicit origins and production validation remain enforced; regression tests cover precedence, host validation and environment boundaries.

- Environment validation reports invalid field names without echoing submitted values.
- Preview completion-mark ARIA misuse and brand accessible-name mismatch identified during browser testing.
- Snapshot observation ordering compares timestamps as instants; integer projection handles floating-point boundary error.

### Compatibility notes

- Browser theme storage and integration credential namespaces changed with the rename. A previous preview theme preference is not migrated. No live integration credentials were stored, so no encrypted-token migration was needed. Reassess migration if such data is introduced later.
- The root `ROADMAP.md` remains the sole progress authority. Grouped documentation now uses lowercase filenames; old redirect paths were removed.

### Not yet available

Accounts/authentication, habit logging, quit/streak workflows, applied PostgreSQL/RLS, cloud persistence/sync, live OAuth providers, background jobs/webhooks, a complete private alpha, payments/ads, PWA or native apps. See roadmap items rather than assuming helper tests prove these workflows.

## Development provenance

- [Foundation commit af06834](https://github.com/srihas115/habiting/commit/af06834): web foundation and planning docs.
- [Integration commit a36a4a7](https://github.com/srihas115/habiting/commit/a36a4a7): integration foundation and WakaTime adapter.
- [Rename commit f85ecdc](https://github.com/srihas115/habiting/commit/f85ecdc): `habiting` app/code rename.
- [PR #1](https://github.com/srihas115/habiting/pull/1): source publication; a PR is not a release or deployment.
