# Direction for the habiting product video

Target: **68 s** (`1920 × 1080`, `60 fps`, optional `SCALE=2` 4K export). Modeled after the single-carrier, real-DOM animation approach in `meet-callout-studio-video`, with a **much faster hook** (product appears at frame 0, not after 25 seconds).

## Core brief

- **Hook in the first 3 seconds:** Open directly on `64.17%`, the completion ring, and the row *Read a little — 9 of 10 pages*. One tap lifts the score to `66.67%` (+2.50 pts).
- **Calm, sharp, honest:** Match `habiting`'s actual UI (`Calm Paper List + Structured Precision`). No card-itis, no glows, no 3D backdrops, no decorative sparkles or emojis as icons, no streak guilt.
- **One hero, one active detail, one cursor.** Everything else stays quiet, cropped, or absent.
- **Big readable text:** At 1080p, any text the viewer must read is at least **30 px** (44+ px in close-ups). Keep critical text out of the bottom **90 px** subtitle safe zone.
- **Three distances:** Wide (~80% frame), Medium (~50–55%), and Macro (one control or number bleeding off the edges). Neighboring shots change distance.
- **One carrier per cut:** Carry a shared element (the ring, the `+` tap, the habit accent, the dark-mode lens) across every cut at the same position, size, and speed.

## Source-of-truth tokens

Values are copied from [`../../src/app/globals.css`](../../src/app/globals.css) (which is the live rendered CSS):

- Light canvas `#f7f8fa`, surface `#ffffff`, muted `#eef0f3`, ink `#191b22`, muted ink `#606774`, border `#dee2e8`, border-strong `#88909d`.
- Dark canvas `#101113`, surface `#191b1f`, muted `#23262c`, ink `#f2f3f5`, muted ink `#a8afbc`, border `#343840`, border-strong `#686f7d`.
- Default Hunter Green palette: `--primary` / `--habit-progress` `#386641` (dark `#a7c957`), `--quit-progress` `#57803f` (dark `#7fa84f`).
- Note: `DESIGN.md` still lists an older purple quit token (`#7153b7` / `#b39ae9`). When animating captured real UI from `habiting`, always match the live `globals.css` token so there is zero color jump at cuts.
- Typography: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (or bundled Inter for deterministic cross-machine rendering), with `font-variant-numeric: tabular-nums` on every score, count, timer, and date.

## Facts that must stay true

Do not imply unshipped features are live. Verify every claim against [`../../ROADMAP.md`](../../ROADMAP.md) before rendering the final cut:

- Proportional scoring fixture: `[2/3, 9/10, 1, 0]` = **64.17%** (`64.1666…%`); logging `10/10` pages = **66.67%** (`66.6666…%`), exactly **+2.50 points**.
- Quit tracking supports automatic elapsed timers and daily check-in mode; **Start again** keeps previous periods, bests, and earned milestones.
- Icon picker includes **68 restaurant chains** (plus generic Restaurant) and **30 gym/studio brands** bundled locally, alongside Tabler icons.
- Appearance supports Light / Dark / System plus **10 palettes** (7 classic, 3 metallic).
- Universal search (`⌘K` / `Ctrl+K`) and optional 4-digit **App PIN** / **Hidden items PIN** locks exist on web (disclosure: interface locks only).
- **Coming soon / preview only:** native Android, iOS, and macOS apps and third-party sync integrations (WakaTime, GitHub, Strava, etc.) must be labeled honestly if shown in S09.
- Never show real personal habits, emails, or account identifiers. Use synthetic demo data only.

## Shot list (10 shots, 68 s)

| Shot | Frames (60 fps) | Duration | Distance | Carrier in → out |
| --- | --- | --- | --- | --- |
| **S01** | `360` | `6.0 s` | Macro | Opens directly on `64.17%` + ring + *Read a little* `9 / 10` → cursor hovers `+` |
| **S02** | `420` | `7.0 s` | Macro → Wide | `+` tap bumps `9 → 10` and `64.17% → 66.67%` (+2.50 pts); pulls back to the 4-row calm list → ring stays pinned |
| **S03** | `420` | `7.0 s` | Medium | Progress ring tightens into the `habiting` brand mark square + wordmark → card edge drops away |
| **S04** | `480` | `8.0 s` | Medium → Full-bleed | Habit editor opens, picks icon → bundled restaurant & gym brand marks ripple out across the full frame |
| **S05** | `480` | `8.0 s` | Close → Medium | Icon tile settles into Quit tab; live elapsed timer ticks; supportive *Start again* preserves best streak & milestone ring |
| **S06** | `480` | `8.0 s` | Medium → Wide | Quit milestone ring shrinks into one cell of the monthly ring calendar → expands into the rolling yearly heatmap |
| **S07** | `420` | `7.0 s` | Wide | Circular dark-mode lens sweeps from the theme button across the real UI, then steps through 4–5 of the 10 color palettes |
| **S08** | `360` | `6.0 s` | Close | `⌘K` universal search dialog snaps open and filters; cross-cuts on keystroke into the 4-dot PIN keypad |
| **S09** | `300` | `5.0 s` | Wide | Web tracker rests center; quiet *"Coming soon"* siblings hint at Android, iOS, macOS, and integrations |
| **S10** | `360` | `6.0 s` | Medium | Frames collapse into the `habiting` mark + *"Small steps. Lasting habits."* + repo/app URL |

## Remotion rendering rules

1. **Every value derives from `useCurrentFrame()`.** No CSS animations, no `setTimeout`, no `Math.random()`. Use `seeded()` from `src/lib/motion.ts`.
2. **Prevent subpixel text jitter on slow zooms:** keep a tiny constant rotation (`rotate(0.02deg)`) active for the full move—never toggle it mid-move.
3. **Share one component across tricky cuts** instead of drawing the same object two different ways on each side of a cut.
4. **Before calling a shot done:** export key stills with `node scripts/still.mjs` and inspect them at full size.
