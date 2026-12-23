# habiting UI Refinement Report (`design/ui-redesign`)

## Executive Summary & Design Direction

The UI redesign aligns `habiting` around **Calm Paper List + Structured Precision**, documented in the canonical [DESIGN.md](file:///Users/srihas/vscodeProjects/habiting/DESIGN.md) at the repository root and referenced by [AGENTS.md](file:///Users/srihas/vscodeProjects/habiting/AGENTS.md) and [CLAUDE.md](file:///Users/srihas/vscodeProjects/habiting/CLAUDE.md).

Core system updates in [globals.css](file:///Users/srihas/vscodeProjects/habiting/src/app/globals.css) and [layout.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/layout.tsx):

- Preserved habiting's semantic green for habit progress (`#16734B` light / `#63D6A0` dark) and purple for quit tracking (`#7153B7` light / `#B39AE9` dark), while adding `--border-strong` (`>= 3:1` non-text contrast), `--on-quit`, `--on-danger`, `--danger-tint`, `--warning-tint`, and `--backdrop`.
- Standardized spacing (`4/8/12/16/24/32/48px`), radii (`6/8/12/9999px`), elevation (`--shadow-sm`/`--shadow-md`/`--shadow-lg`), z-index layers, motion tokens (`160ms`/`200ms`), unified typography scale with `tabular-nums`, and `@layer components` button/input/eyebrow primitives.
- Exported `viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }` in `src/app/layout.tsx` so `env(safe-area-inset-bottom)` works on iOS Safari/PWA.

## Changes by Page & Feature

### Landing (`/`), Auth (`/login`), Errors (`/error`, `/not-found`), and Integrations (`/settings/integrations`)

- [src/app/page.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/page.tsx): Fixed status-drift copy (`Quit tracking`, `Monthly progress` — no longer marked `Planned`; honest Google sign-in and sync copy), removed `Preview`/`Catalog preview` pill badges, stacked hero taglines, AI-cliché copy, decorative `IconSparkles`, and `40×40` `.principle-icon` boxes. Preserved `dailyProgress(example)` math and `SocialLinks` footer.
- [src/app/settings/integrations/page.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/settings/integrations/page.tsx): Fixed status-drift copy (linking to `/habits` for manual tracking) and replaced 7 identical `.integration-card` boxes repeating `Not connected` / `Never` with a hairline-divided 2-column `.integration-list`.
- [src/app/login/page.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/login/page.tsx) & [src/features/auth/auth.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/auth/auth.module.css): Updated copy (`Sign in` / `Sign in to habiting`), aligned typography/radii/buttons (`--border-strong`, `--radius-md`, `>= 44px` controls), and preserved all OAuth/session behavior.
- [src/app/error.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/error.tsx) & [src/app/not-found.tsx](file:///Users/srihas/vscodeProjects/habiting/src/app/not-found.tsx): Replaced cliché copy and added `type="button"` on the error reset button.
- [src/app/globals.css](file:///Users/srihas/vscodeProjects/habiting/src/app/globals.css): Raised `.header-link` hit target to `>= 44×44px`, standardized preview ring (`104px`/`5px`), styled `.integration-list`, and removed `.preview-tag` and `.principle-icon` boxes.

### Tracker Shell, Habits, Settings, Dialogs & Icon Picker (`/habits`)

- [src/features/local-tracker/tracker.tsx](file:///Users/srihas/vscodeProjects/habiting/src/features/local-tracker/tracker.tsx) & [tracker.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/local-tracker/tracker.module.css):
  - **Unified Shell**: Consolidated brand, 4-tab navigation (`IconCircleCheck`, `IconShieldCheck`, `IconChartBar`, `IconUser` at `24px`), `ThemeControl`, and `44×44px` `.sidebarLinks` (removed `opacity: 0.6`) into the `224px` desktop sidebar (`>= 1024px`), hid the duplicate `.workspace > .header` on desktop, and compacted the mobile header (`min-height: 60px`).
  - **Calm Paper List**: Replaced individual bordered habit cards with hairline-divided `.habitList` rows, rendered `<progress>` only for multi-step counters, softened `.complete` state, made `HabitCheck` a `>= 44×44px` `<label>` hit target, and used `160ms` transitions respecting `prefers-reduced-motion`.
  - **Settings & Onboarding**: De-carded Settings into hairline-divided `.settingsList` sections, demoted `TrackingSince` to calm metadata (disabling the 1s timer under `prefers-reduced-motion`) and `.localNote` to muted text, removed trailing periods on H1s (`Habits`, `Progress`, `Settings`), replaced AI-cliché copy, and restored focus to the opening trigger on `HabitForm` close.
- [src/features/local-tracker/confirm-dialog.tsx](file:///Users/srihas/vscodeProjects/habiting/src/features/local-tracker/confirm-dialog.tsx) & [confirm-dialog.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/local-tracker/confirm-dialog.module.css): Added `overflow-y: auto` for 200% zoom/short viewports and gated `IconAlertTriangle` behind a `destructive` prop.
- [src/features/habit-icons/picker.tsx](file:///Users/srihas/vscodeProjects/habiting/src/features/habit-icons/picker.tsx) & [picker.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/habit-icons/picker.module.css): Added `aria-modal="true"`, Tab focus trap, visible `44×44px` close button, arrow-key `tablist`, `aria-live="polite"` match count, `>= 44×44px` controls, and mobile-safe width.

### Quit & Progress (`/habits?tab=quit`, `/habits?tab=progress`)

- [src/features/quit/quit-tab.tsx](file:///Users/srihas/vscodeProjects/habiting/src/features/quit/quit-tab.tsx) & [quit.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/quit/quit.module.css): Switched `.checkin` text to `--on-quit`, removed `.badge` pill (`999px`) and `3px` left border on `QuitCard` in favor of muted inline `.mode` metadata and a hairline-divided `.stats` row, changed H1 to `Quits`, updated `MilestoneRing` stroke to `4` with `--duration-normal`/`--ease-out` + `prefers-reduced-motion` guard, and restored focus on `QuitForm` close.
- [src/features/progress/month-rings.tsx](file:///Users/srihas/vscodeProjects/habiting/src/features/progress/month-rings.tsx) & [month-rings.module.css](file:///Users/srihas/vscodeProjects/habiting/src/features/progress/month-rings.module.css): Switched `.untracked`, `.swatchUntracked`, and `.step` borders to `--border-strong`, removed `aria-hidden="true"` from future day numbers, collapsed `.summary`/`.summaryWide` to 2 columns at `<= 600px`, and adjusted `.calendar` horizontal padding at `<= 370px`.

## Accessibility & Responsive Improvements

- **0 `axe-core` violations** across audited views.
- **0 horizontal overflow** across `320px–1440px` viewports (including `.dateBar` at `320px`, `IconPicker` mobile width, and `.calendar` padding at `<= 370px`).
- **44×44px+ hit targets** across navigation, `.sidebarLinks`, `.toastClose`, `IconPicker` controls, and `HabitCheck` `<label>` (note: the inner native `<input type="checkbox">` bounding box remains `24×24px` inside the `44×44px` `<label>` hit target).
- **Safe areas & zoom**: `viewportFit: "cover"` enabled in `layout.tsx`, `16px` input font sizes to prevent iOS auto-zoom, `overflow-y: auto` on `ConfirmDialog`, and `prefers-reduced-motion` respected across rings, toasts, and live timers.
- **Keyboard & screen readers**: `IconPicker` modal focus trap + arrow-key `tablist`, `HabitForm`/`QuitForm` focus restoration, `<main id="main">` in loading state, and `.sr-only` replacing `font-size: 0`.

## Verification Results

Reported from Phase D verification on `design/ui-redesign`:

- **Vitest unit tests:** `145/145` passed
- **Formatting / Lint / Typecheck / Build:** `format:check`, `lint`, `typecheck`, and `next build` all passed
- **Playwright E2E:** `69/70` passed (`1` skipped for unconfigured-auth)

## Remaining Limitations

- Playwright E2E tests mock browser transport; no live Google OAuth or cloud database round-trip is claimed from the automated test run.
- In `HabitCheck`, the native `<input type="checkbox">` visual box is `24×24px` centered within its `>= 44×44px` `<label>` hit target.
