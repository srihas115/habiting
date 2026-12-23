# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday people building positive daily routines and quitting unwanted behaviors calmly, without all-or-nothing streak guilt.

- **Primary homepage visitor:** A first-time visitor deciding whether habiting fits their daily rhythm, aiming to understand the "every small step counts" proportional scoring model and sign in to start tracking.

## Product Purpose

habiting helps users build positive habits and quit unwanted behaviors while making small progress visible and rewarding, without guilt or manipulative engagement. Success means a visitor immediately grasps that partial progress earns real credit and can smoothly sign in to track their day across four destinations: Habits, Quit, Progress, and Profile.

## Positioning

Unlike binary streak trackers that treat 9/10 pages as zero, habiting computes a fractional daily score (`100 * mean(clamp(count / target, 0, 1))`) where every increment earns proportional credit, pairs habit building with supportive quit tracking (where resets preserve past periods and bests), and versions targets, units, and active intervals by local calendar date so historical days stay accurate.

## Operating Context

- Responsive web first (desktop and mobile, light/dark/system themes, reduced motion, sound off by default), followed by PWA and native apps in later phases.
- Current active slice: `/habits` with Google-only sign-in (`next-auth`) and account-local browser storage (`habiting.account-local.v1.<namespace>`).
- Cloud sync (`habiting_sync`), Quit tracking, Progress views, and live third-party integrations (`/settings/integrations` is currently a public catalog preview) are planned/inactive and must not be presented as active features.

## Capabilities and Constraints

- **Daily scoring:** Exact fractional mean over eligible habits; empty eligibility means no score rather than 100% or failure.
- **Auth:** Google-only sign-in (`next-auth` 4.24.15); `/habits` and `/api/tracker` require a verified Google session.
- **Privacy & honesty:** Never fabricate starter history, log private habit/streak names, or ship inert action buttons or fake requests.
- **Undecided:** Subscription vs. one-time Premium pricing and optional social sharing remain open roadmap decisions.

## Brand Commitments

- **Name:** Lowercase `habiting`.
- **Voice:** Calm, supportive, non-judgmental ("Progress over perfection. Always.", "Make perfection optional.").
- **Iconography:** `@tabler/icons-react` outline icons consistently (never mix with Lucide).
- **Semantic colors:** Green for habit progress, purple for quit tracking, equally usable light, dark, and system themes.

## Evidence on Hand

- Homepage illustrative example in `src/app/page.tsx` using real `dailyProgress(example)` domain logic (2/3 water bottles, 9/10 pages, 1/1 move, 0/1 mindful moment = 64.17%, "One more page is another 2.5%.").
- Public integrations catalog preview at `/settings/integrations`.
- No user testimonials, case studies, or press quotes exist; do not fabricate any.

## Product Principles

1. **Every step earns credit:** Make partial progress visible and mathematically honest.
2. **Progress over perfection:** Never use streak guilt, manipulative nudges, or dark patterns.
3. **Calm, glanceable utility:** Support a quick daily check-in and tap without clutter.
4. **Honest state:** Clearly distinguish illustrative previews, local-only storage, and synced cloud state.

## Accessibility & Inclusion

- Support keyboard navigation with visible 2px focus outlines, 44x44px+ touch targets (48px primary mobile actions), 200% zoom, 320px minimum viewport width without horizontal overflow, WCAG AA contrast (4.5:1 normal text, 3:1 large text/essential controls), and `prefers-reduced-motion`.
