# habiting design direction

Selected 2026-12-19 in response to the owner's request for slick, minimalist design. This is an original habiting adaptation of the [Linear reference](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/linear.app/DESIGN.md) in [VoltAgent's collection](https://github.com/VoltAgent/awesome-design-md). It is inspiration, not affiliation or a replica of Linear. The source describes a marketing site; habiting is a daily-use product.

## Direction

Use restrained typography, fine borders, quiet neutral surfaces, and careful alignment. Give progress room to breathe. Keep the percentage visually dominant and the next logging action within reach. Density should support a glance and a tap. Use Tabler outline icons consistently. Preserve habiting's green habit and purple quit semantics and equally usable light, dark, and system themes.

## Proposed habiting tokens

These values are starting points for implementation and contrast testing, not claimed to be validated UI. Store tokens in one stylesheet. Do not scatter hex values across components.

| Token                    | Light   | Dark    |
| ------------------------ | ------- | ------- |
| background               | #F7F8FA | #101113 |
| surface                  | #FFFFFF | #191B1F |
| surface-muted            | #EEF0F3 | #23262C |
| foreground               | #191B22 | #F2F3F5 |
| foreground-muted         | #606774 | #A8AFBC |
| border                   | #DEE2E8 | #343840 |
| primary / habit-progress | #16734B | #63D6A0 |
| primary-hover            | #115D3C | #87E3B7 |
| on-primary               | #FFFFFF | #10271C |
| quit-progress            | #7153B7 | #B39AE9 |
| focus                    | #16734B | #63D6A0 |
| success                  | #16734B | #63D6A0 |
| warning                  | #8A5900 | #E8BA67 |
| danger                   | #B43246 | #F292A2 |

Focus rings use the theme green (changed from purple on 2026-12-23 at the owner's request), keeping purple for quit tracking.

Use a system sans stack initially, with locally bundled Inter as an optional later choice. No proprietary font assets. Body and inputs 16px, secondary labels 14px, screen title 28–32px, daily score 48–64px with tabular numerals. Use weights 400/500/600. Keep long labels readable and allow wrapping.

Spacing uses 4/8/12/16/24/32/48px. Controls use 8px corners, panels 12px, progress rails fully round. Touch controls at least 44×44px; use 48px for primary mobile actions. Standard panels use 20–24px padding. Prefer surface contrast to shadows; dialogs may use a restrained shadow.

## Layout and behavior

At 1024px and above use a roughly 224px sidebar and centered content up to 1000px wide. Below 1024px use the fixed four-item bottom navigation with safe-area padding; no hamburger hiding core tracking sections. Small screens have one column and 16px page gutters. Support 320px without horizontal page overflow.

Habits: date/title/action, one progress summary, then a calm ordered list. Each row aligns icon/name, count/target, progress rail, and correction controls. The largest metric is overall daily percentage; completed-goal count is secondary. Completed rows remain legible and editable. Avoid a wall of unrelated statistic cards.

Quit: same layout rhythm, purple progress, clear tracking-mode label, supportive reset confirmation. Progress: adjacent bars and SVG calendar rings with textual day detail, including unknown/provisional states. Profile: grouped settings with direct labels.

Use a short 160–220ms progress transition; no layout shifts or interaction-blocking celebration. Reduced motion removes movement. Sound stays off by default. Announce meaningful changes accessibly without reading a whole dashboard on every tap. Keyboard focus is a visible opaque 2px outline with offset. Every icon-only action has a name. Verify contrast (4.5:1 normal text, 3:1 large text and essential controls), 200% zoom, and touch spacing during implementation.

## Icons

The owner supplied [Tabler Icons](https://github.com/tabler/tabler-icons). Use `@tabler/icons-react` with named imports, 20px inline/24px navigation, stroke 1.75 or 2, and currentColor. Proposed mapping: Habits `IconCircleCheck`, Quit `IconShieldCheck`, Progress `IconChartBar`, Profile `IconUser`; actions `IconPlus`, `IconMinus`, `IconPencil`, `IconArchive`. Verify exports against the pinned version. Decorative icons use aria-hidden; navigation always includes text. Preserve the package's MIT license notice. React Native uses its own official Tabler package when Phase 8 starts. Do not add Lucide alongside Tabler.

## Additional references

[CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills): reviewed its README as a possible future 3D resource. No skills or rendering dependencies installed. Initial tracking uses CSS/SVG; consider Three.js only for an explicitly scoped later visual with mobile performance, reduced-motion and fallback testing.

[Aadiii00/hackathon-tools](https://github.com/Aadiii00/hackathon-tools): reviewed its tool catalog. Relevant candidates overlap the proposed stack (accessible component primitives, Supabase, Vercel); its inclusion does not validate a vendor's current pricing or suitability. No new accounts or tools installed from the list.

## Review checklist

- Daily percentage is the first metric noticed; partial credit is visibly distinct from full-goal counts.
- All four destinations work with labels, keyboard, touch, and screen readers.
- Long habit names, empty/error/loading states, and completed corrections remain clear.
- Light/dark/system, reduced motion, and mobile safe areas work.
- No gradients behind data, ornamental 3D, animated backdrops, private-data stock dashboards, or fabricated history.
