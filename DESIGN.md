# habiting Design System

> **Make progress visible. Make progress rewarding. Make perfection optional.**

`habiting` is a daily habit and quit tracker built around **Calm Paper List + Structured Precision**: quiet neutral surfaces, crisp hairline dividers, generous breathing room, and exact tabular numbers. Every increment earns proportional credit—without streak guilt, visual noise, or dark patterns.

---

## 1. Aesthetic & Visual References

| Reference         | What it informs in habiting                                                                                             |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Things 3**      | Calm paper-like list rhythm, restrained typography, quiet dividers instead of heavy boxed cards around every row        |
| **Linear**        | Structured precision, 1px hairline borders, disciplined neutral surfaces, crisp hierarchy, keyboard-first focus clarity |
| **Apple Fitness** | Single dominant daily completion ring and proportional progress readability at a glance                                 |
| **Streaks**       | Fast one-tap daily check-in density, clear icon + label + action row alignment                                          |
| **Duolingo**      | Warm, immediate reward for small incremental progress—without manipulative guilt or noisy gamification                  |

### Core Design Principles

1. **Percentage first, action within reach:** On the Habits view, the daily percentage is the largest numeral on screen; the next `+` / `-` / checkbox tap is immediately adjacent to each item.
2. **List over card-itis:** Habit rows, settings groups, and catalog entries use hairline dividers (`1px solid var(--border)`) inside calm surfaces rather than wrapping every item in heavy bordered boxes.
3. **Honest state:** Clearly distinguish illustrative previews, local-only browser storage, and synced cloud state. Never fabricate history or ship inert buttons.
4. **Semantic color discipline:** Green (`--habit-progress`) is reserved for habit progress and keyboard focus; purple (`--quit-progress`) is reserved for quit tracking.

---

## 2. Semantic Color Tokens

All color values live in `src/app/globals.css` under `:root` (light) and `[data-theme="dark"]` (dark). **Never hardcode hex or RGB color values in feature CSS modules or components.**

| Token                | Light               | Dark                | Role                                                                                       |
| -------------------- | ------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| `--background`       | `#f7f8fa`           | `#101113`           | Page canvas                                                                                |
| `--surface`          | `#ffffff`           | `#191b1f`           | Elevated panels, sidebar, inputs                                                           |
| `--surface-muted`    | `#eef0f3`           | `#23262c`           | Hover fills, tracks, subtle wells                                                          |
| `--brand-surface`    | `#ffffff`           | `#ffffff`           | Bundled brand-image backdrop; keeps original dark marks visible in both themes             |
| `--foreground`       | `#191b22`           | `#f2f3f5`           | Primary text and headings                                                                  |
| `--foreground-muted` | `#606774`           | `#a8afbc`           | Secondary labels, captions, hints                                                          |
| `--border`           | `#dee2e8`           | `#343840`           | Hairline dividers, card borders                                                            |
| `--border-strong`    | `#88909d`           | `#686f7d`           | Interactive control boundaries (inputs, outline buttons, untracked rings; >= 3:1 contrast) |
| `--primary`          | `#386641`           | `#a7c957`           | Primary CTAs, active nav, habit accent (Hunter Green / Yellow Green)                       |
| `--primary-hover`    | `#2d5334`           | `#bad674`           | Primary CTA hover                                                                          |
| `--on-primary`       | `#ffffff`           | `#1a2a11`           | Text/icons on `--primary`                                                                  |
| `--habit-progress`   | `#386641`           | `#a7c957`           | Habit rings, progress bars, status dot                                                     |
| `--habit-tint`       | `#eef2eb`           | `#212918`           | Active habit nav fill, complete mark tint                                                  |
| `--quit-progress`    | `#7153b7`           | `#b39ae9`           | Calendar quit rings, check-in CTA, quit accent                                             |
| `--on-quit`          | `#ffffff`           | `#1b122e`           | Text/icons on `--quit-progress`                                                            |
| `--quit-tint`        | `#f0ecf8`           | `#2b253a`           | Quit accent tint                                                                           |
| `--focus`            | `#386641`           | `#a7c957`           | Keyboard `:focus-visible` outline                                                          |
| `--success`          | `#386641`           | `#a7c957`           | Positive confirmation                                                                      |
| `--warning`          | `#8a5900`           | `#e8ba67`           | Cautionary border/text                                                                     |
| `--warning-tint`     | `#f2e8cf`           | `#332712`           | Cautionary callout fill (Vanilla Cream in light mode)                                      |
| `--danger`           | `#bc4749`           | `#e38688`           | Destructive actions, errors (Blushed Brick)                                                |
| `--on-danger`        | `#ffffff`           | `#2b1314`           | Text/icons on `--danger`                                                                   |
| `--danger-tint`      | `#fbf1f1`           | `#331e1f`           | Destructive icon well, error tint                                                          |
| `--birthday`         | `#c8377a`           | `#ec6fa8`           | Tracking anniversary marker on Progress calendar                                           |
| `--on-birthday`      | `#ffffff`           | `#240816`           | Text/icons on `--birthday`                                                                 |
| `--backdrop`         | `rgb(0 0 0 / 0.45)` | `rgb(0 0 0 / 0.65)` | Modal dialog backdrop                                                                      |

Habit activity charts also use `--habit-activity-1`, `--habit-activity-2` and `--habit-activity-3`, defined centrally as 25%, 50% and 75% mixes of `--habit-progress` with `--surface`. The fourth shade is `--habit-progress`; zero uses `--surface-muted` and untracked days have a dashed `--border-strong` outline. Compact squares are noninteractive visual marks with hover descriptions; full-size date and step controls provide keyboard/touch inspection.

Themes support **Light**, **Dark**, and **System** (`next-themes` with `attribute="data-theme"`, `defaultTheme="system"`, `storageKey="habiting-theme"`). Both light and dark themes must maintain WCAG 2.2 AA contrast (4.5:1 normal text, 3:1 large text and essential UI boundaries).

---

## 3. Typography

- **Font stack (`--font-sans`):** `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (system sans; no proprietary font downloads).
- **Numeric alignment:** Always apply `font-variant-numeric: tabular-nums` on daily scores, counts, stopwatches, and calendar day numbers.
- **Weights:** `400` (body), `500` (UI controls, display numerals, hero headings), `600` (app headings, active nav, eyebrows).

### Unified Type Scale

| Role                   | Size                       | Weight      | Line Height | Tracking  | Notes                                                       |
| ---------------------- | -------------------------- | ----------- | ----------- | --------- | ----------------------------------------------------------- |
| Marketing Hero `h1`    | `clamp(40px, 4.8vw, 64px)` | `500`       | `1.08`      | `-0.04em` | Landing page only                                           |
| Daily Score / Big Stat | `clamp(44px, 6vw, 64px)`   | `500`       | `1.05`      | `-0.03em` | `tabular-nums`                                              |
| App Screen Title `h1`  | `clamp(28px, 3vw, 32px)`   | `600`       | `1.15`      | `-0.03em` | Habits, Quits, Progress, Settings                           |
| Section Heading `h2`   | `18px`                     | `600`       | `1.4`       | `-0.01em` | `27px` on marketing sections                                |
| Card / Row Title `h3`  | `16px`                     | `500`–`600` | `1.4`       | `-0.01em` | Allow wrapping (`overflow-wrap: anywhere`)                  |
| Body & Form Inputs     | `16px`                     | `400`       | `1.6`       | `0`       | `16px` minimum on inputs prevents iOS auto-zoom             |
| Secondary / Button UI  | `14px`                     | `500`       | `1.4`       | `0`       | Buttons, nav items, secondary descriptions                  |
| Meta / Caption / Hint  | `12px`–`13px`              | `400`       | `1.5`       | `0`       | Timestamps, muted hints                                     |
| Eyebrow                | `11px`                     | `600`       | `1.5`       | `0.12em`  | `text-transform: uppercase; color: var(--foreground-muted)` |

---

## 4. Spacing, Radius, Elevation & Z-Index

### Spacing Scale

Use the canonical 8pt-grid spacing scale (`--space-1` through `--space-16`, with `4px` and `12px` for tight spots and form fields):

- `--space-1`: `4px` (tight icon/text gaps, counter buttons)
- `--space-2`: `8px` (button gaps, compact row padding)
- `--space-3`: `12px` (form field gaps, control groups)
- `--space-4`: `16px` (mobile page gutters, panel compact padding)
- `--space-6`: `24px` (desktop/tablet page gutters, standard panel padding, stack gaps)
- `--space-8`: `32px` (section spacing)
- `--space-12`: `48px` (desktop workspace bottom/section breathing room)
- `--space-16`: `64px` (large marketing/section spacing)

### Border Radius Scale

- `--radius-sm`: `6px` — tags, menu items, toast close button
- `--radius-md`: `8px` — buttons, inputs, icon buttons, inline controls
- `--radius-lg`: `12px` — panels, cards, dialogs, popovers, icon picker
- `--radius-full`: `9999px` — progress rails, pills, circular marks

**Concentric corner radius:** When a rounded control sits inside a padded rounded container (menus, popovers, previews, dialogs), set the inner radius to `outer radius - padding` (e.g. `12px` container with `4px` padding → `8px` inner item; `12px` with `8px` padding → `4px`–`6px` inner item).

### Elevation & Z-Index

Prefer surface contrast and `1px solid var(--border)` hairlines over heavy shadows.

- `--shadow-sm`: `0 1px 2px rgb(0 0 0 / 0.06)` (active theme segment)
- `--shadow-md`: `0 10px 28px rgb(0 0 0 / 0.16)` (popovers, menus, icon picker, toasts)
- `--shadow-lg`: `0 24px 64px rgb(0 0 0 / 0.32)` (modal dialogs)
- `--shadow-card`: `0 20px 70px -40px #38664130` (light mode marketing preview; `none` in dark mode)

Z-index layers:

- `--z-nav: 10` (fixed sidebar / mobile bottom nav)
- `--z-sticky: 20` (skip link, sticky bars)
- `--z-popover: 30` (habit menu, icon picker)
- `--z-toast: 40` (toast notifications)
- `--z-dialog: 50` (confirm dialogs)

---

## 5. Components, Buttons, Inputs & Icons

### Buttons & Inputs

Shared primitive classes are defined in `@layer components` in `src/app/globals.css` (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-danger-outline`, `.btn-icon`, `.ui-input`, `.ui-eyebrow`, `.ui-panel`, `.ui-error`).

- **Minimum height:** `44px` for all interactive buttons and inputs; `48px` for primary mobile CTAs and desktop sidebar nav items.
- **Input border:** Use `var(--border-strong)` (not `var(--border)`) on interactive text inputs, selects, and outline buttons so control boundaries meet >= 3:1 non-text contrast.
- **Input font size:** Always `16px` (`1rem`) on `<input>` and `<select>` (including date pickers and file inputs) to prevent iOS Safari auto-zoom.

### Icons

- Use **`@tabler/icons-react`** with named imports only. **Never add Lucide or a second icon library.**
- **Sizes:** `20px` for inline/button icons, `24px` for primary navigation icons, `stroke={1.75}`.
- **Destination mapping:**
  - Habits: `IconCircleCheck`
  - Quit: `IconShieldCheck`
  - Progress: `IconChartBar`
  - Settings: `IconSettings`
  - Actions: `IconPlus`, `IconMinus`, `IconPencil`, `IconArchive`, `IconTrash`, `IconDotsVertical`
- Decorative icons must have `aria-hidden="true"`. Icon-only buttons must have an accessible `aria-label`. Navigation items always include visible text labels.

---

## 6. Navigation & Responsive Layout

- **Desktop (`>= 1024px`):** Fixed `224px` left sidebar with brand lockup, 4 primary destinations, and theme/utility links at the bottom. Centered main workspace up to `920px` max width (`padding: 0 24px 48px`). Do not duplicate the brand header above the workspace when the sidebar is visible.
- **Mobile / Tablet (`< 1024px`):** Compact top header (`min-height: 56px–64px`) for brand + `ThemeControl`, paired with a fixed 4-column bottom navigation bar (`padding-bottom: calc(8px + env(safe-area-inset-bottom))`). No hamburger menu hiding core sections.
- **Viewport & Safe Areas:** `src/app/layout.tsx` exports `viewportFit: "cover"` so the tracker header can leave 12px below the top safe area and `env(safe-area-inset-bottom)` resolves accurately on iOS Safari and PWAs.
- **Small screens (`320px`–`600px`):** Single-column layout, `16px` horizontal gutters, zero horizontal overflow down to `320px`, and `overflow-wrap: anywhere` on user-provided names and emails.

---

## 7. Progress Indicators & Motion

- **Habit Daily Ring:** `104px`–`120px` SVG ring, `stroke-width: 5`, `--surface-muted` track, `--habit-progress` fill, `-90deg` origin, `stroke-linecap: round`.
- **Quit Milestone Ring:** `76px` SVG ring, `stroke-width: 4`, `--primary` stroke matching the New quit button.
- **Monthly Calendar Rings:** Dual concentric SVG rings (`4` outer habit stroke, `3.5` inner quit stroke, dashed `1.5 4` `--border-strong` for untracked days).
- **Linear Progress Bars:** `4px`–`5px` height, `--radius-full`, `--surface-muted` track, `--habit-progress` fill.
- **Motion Tokens:** `--duration-fast: 160ms`, `--duration-normal: 200ms`, `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables transitions, animations, and smooth scrolling. Live 1-second timers (`TrackingSince`, `LiveTimer`) must respect reduced motion and avoid rapid DOM churn when reduced motion is enabled.

---

## 8. Accessibility (WCAG 2.2 AA)

- **Focus Ring:** Visible `2px solid var(--focus)` outline with `2px`–`3px` offset on all links, buttons, inputs, selects, textareas, and `<summary>` elements (`:focus-visible`).
- **Touch Targets:** Minimum `44×44px` on all interactive controls (including icon picker cells, toast close buttons, calendar day buttons, and sidebar utility links).
- **Dialogs & Popovers:** Modal dialogs use `role="dialog"`, `aria-modal="true"`, `overflow-y: auto` for 200% zoom, Escape-to-close, and return focus to the triggering control on close. On phones (`<= 600px`), dialogs present as bottom sheets anchored at the bottom edge with `env(safe-area-inset-bottom)` clearance.
- **Loading states:** Prefer calm gray skeleton layouts matching the screen structure over blank centered spinners. Disable pulsing when `prefers-reduced-motion: reduce` is active.
- **Screen Readers:** Announce async/import/filter updates politely (`aria-live="polite"`), use `.sr-only` instead of `font-size: 0` for visually hidden labels, and keep `<main id="main">` present in loading states.

---

## 9. Explicit Anti-Patterns (Do Not Ship)

- **No card-itis:** Do not wrap every habit row, settings group, or catalog item in heavy individual bordered boxes when hairline dividers suffice.
- **No pill/badge clutter:** Do not add decorative `999px` status pills (`Preview`, `Planned`, mode badges) where plain muted text works.
- **No AI/wellness cliché copy:** Avoid generic filler ("A little better, every day", "Make a little room for progress", "Your story starts at zero"). Use calm, direct, utility-first copy.
- **No decorative sparkles or warning icons:** Reserve `IconAlertTriangle` for genuinely destructive confirmations; avoid `IconSparkles` in product UI.
- **No gradients behind data, 3D backdrops, or streak guilt.**
