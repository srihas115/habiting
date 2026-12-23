# Product rules

The [original specification](specification.md) remains the complete source. This summary identifies implementation invariants and proposed policies; owner-approved changes must be recorded here.

## Habits and scoring

Habits are daily initially, boolean or positive-integer counters. Boolean targets are 1. Counters have optional units, a strictly positive target, and progress constrained to [0, target]. Minus remains available after completion. Toggle errors can be corrected.

For N eligible habits, `score = 100 * sum(clamp(count / target, 0, 1)) / N`. Compute from authoritative counts each time; never accumulate rounded percentages. Display two decimals where useful. Count completed habits separately. N = 0 means no score (null/empty state), not a completed day or failed day.

Regression example: water 2/3, reading 9/10, gym 1/1, meditation 0/1 yields 64.166666…%. Reading one more page yields 66.666666…%, a 2.5 percentage point increase. Weekly consistency for 80%, 100%, 90% is 90%, not the fraction of perfect days.

Only count eligible days during active intervals. Missing progress on an eligible completed date is zero; dates before creation, archive gaps, future dates, and absent categories are not zero-progress records. Dated settings must resolve a target even on days without explicit progress. Historical target changes must not alter old fractions.

Approved edit/archive policy (2026-12-19) is next-local-day effectiveness, preserving today's settings; creation starts today. Restore opens a new active interval. Permanent deletion requires confirmation and an explicit disclosure that it removes the selected tracker's history. Archiving is preferred.

## Dates

UTC timestamps represent events; explicit local dates and IANA zones represent daily outcomes. Midnight switches which date is read, without deleting or overwriting progress. Recheck date on a boundary timer, visibility/focus, reconnect, and before each write. Server time and configured zone determine the authoritative date after cloud persistence begins. Display a rollover notice if a delayed request belongs to a different date.

Historical dates and recorded zones are immutable under zone changes. Proposed policy: change the profile zone immediately, audit the change, derive the new current date, and reuse any existing record for that date. Do not remap old events. Offline mutation queues wait until Phase 6.

## Quit

Automatic mode counts completed local calendar boundaries since the current start/reset date; elapsed-time detail is separate. Start today = 0 completed days. Progress is presumed success until the user reports a reset, not verified abstinence. Manual mode counts consecutive confirmed local dates, once per date. If yesterday was successful and today is pending, retain yesterday's current streak. A complete missing date breaks the consecutive count but does not establish a relapse.

Retain started/check-in/correction/reset/mode-change/archive/restore events, private optional notes, best periods, and earned milestones. Multiple reset events may exist on one date, but analytics count one reset day. Corrections preserve the audit event; mode changes create new dated configuration and never reinterpret prior dates. Start a new current run at a mode change by default, subject to Phase 3 review.

Default milestones: 1, 3, 7, 14, 21, 30, 45, 60, 90, 180, 365 days. Resets do not revoke earned achievements. States are confirmed success, presumed success, pending, missed check-in, reset, and untracked.

## Analytics and experience

Habit and quit metrics remain separate. A combined score averages two available categories; with one available category, use it; with neither, show no score. Final quit denominator policy is a Phase 4 prerequisite. Never turn missing data into a confirmed reset.

Phase 4 starts with 7/30-day adjacent bars, monthly concentric rings, day details, and individual filters. Green habits and purple quit rings use labels and patterns/status text as well as color. Future days are empty; untracked days are distinct from zeros. Annual heatmap and advanced comparisons follow validation.

Desktop sidebar and mobile bottom navigation contain exactly Habits, Quit, Progress, Profile. Incomplete sections must be clearly labeled or omitted, with no inert action controls. Light/dark/system themes, keyboard access, screen-reader names, generous touch targets, and reduced-motion support are required. Sound defaults off; celebrations never block interaction and fire at most once per habit/date and all-done/date.

Starter suggestions are editable, optional, idempotent, and start at zero. No fabricated history or sensitive addiction assumptions. Bug reports use consented sanitized diagnostics and private storage. Privacy, recovery, and export remain free. No ads, payment integration, notifications, offline-write claims, or native apps in the initial phases. This is a personal tracking tool, not treatment.

## Approved immediate local working model (2026-12-21)

The owner prioritized usable daily good-habit tracking before cloud accounts. MVP-21 is a browser-local slice with checkboxes/counters, proportional scoring, next-day settings/archive/restore, dated history/corrections and portable JSON backup/restore. Habits/Quit/Progress/Settings now exist (the Quit tab arrived on 2026-12-23; see MVP-11). Confirm an IANA zone once and keep it fixed in this version. Device clock is used with boundary/focus checks; cloud commands must later use authoritative server time. Browser data is unencrypted, origin/device-local and unsynced, with visible backup guidance and no synthetic history or provider calls. Cloud account setup, zone changes, habit reordering and permanent deletion remain separately tracked work. The full private MVP and its security gates remain required.
