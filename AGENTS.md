# habiting agent entry point

Read [CLAUDE.md](CLAUDE.md) for shared project guidance and [DESIGN.md](DESIGN.md) for the canonical design system (tokens, typography, layout, accessibility, and component rules), then inspect [ROADMAP.md](ROADMAP.md) and the working tree for current status. Follow the current user's instructions and recorded phase approvals. Keep shared guidance in CLAUDE.md so different coding agents do not maintain divergent project rules.

## Documentation contract

- [ROADMAP.md](ROADMAP.md) is the sole development-status reference. Use its current five phases; historical Phase 0–10 references do not define current milestones.
- In the same change as implementing, modifying, deferring or removing a feature, update its roadmap checkbox/status, priority, complexity, dependencies, evidence and limitations. Only mark the exact verified scope complete.
- Add notable completed changes to [CHANGELOG.md](CHANGELOG.md) under Unreleased; never invent releases, issue numbers, deployments, passing checks or applied migrations.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md). Keep README setup, [architecture](docs/engineering/architecture.md), [integrations](docs/engineering/integrations.md), security/testing notes and shared agent guidance aligned when affected.
- A listed future feature is not implementation approval. Record unresolved subscription/pricing and optional sharing decisions before adopting them; do not activate billing, ads, public access or paid services from roadmap text alone.

## graphify

- When the user types `/graphify`, read and follow the installed graphify skill before doing anything else.
- Owner-provided path: `~/.Codex/skills/graphify/SKILL.md`. If missing, resolve the installed skill; the initial environment catalog listed `/Users/srihas/.agents/skills/graphify/SKILL.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
