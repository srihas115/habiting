# Documentation

Start with the root [README](../README.md) for setup, [ROADMAP](../ROADMAP.md) for current status and approvals, and [CONTRIBUTING](../CONTRIBUTING.md) for the development workflow. The roadmap is the only status authority; this index organizes the supporting guides.

## Product

- [Requirements](product/requirements.md): scoring, dates, habits and quit behavior.
- [Design](product/design.md): visual direction, themes and accessibility.
- [Original specification](product/specification.md): full historical requirements context; current decisions live in the roadmap.

## Engineering

- [Architecture](engineering/architecture.md): application boundaries, identity mapping, storage and planned mutations.
- [Integrations](engineering/integrations.md): adapter model, provider gates, provenance and synchronization.
- [Authentication](engineering/authentication.md): provider evaluation and the required live proof.
- [Security](engineering/security.md): authorization, privacy and release requirements.
- [Testing](engineering/testing.md): commands, recorded evidence and outstanding verification.

## Operations

- [AI / MCP setup](operations/mcp-setup.md): tool capabilities, bearer and stdio clients, ChatGPT tunnel prerequisites and verification limits.
- [Google login setup](operations/authentication-setup.md): Auth.js configuration, cookies and live acceptance.
- [Cloud sync setup](operations/cloud-sync-setup.md): prepared account-document slice, reviewed staging target, restricted connection, migration approval and live acceptance.
- [Backend setup](operations/backend-setup.md): owner setup and agent responsibilities.
- [Database](operations/database.md): versioned migrations, local SQL tests and staging application.
- [Development and costs](operations/development.md): environment and free-service constraints.
- [Deployment](operations/deployment.md): main/dev hosting and recovery workflow.

## Archive

- [Original foundation plan](archive/phase-0-plan.md): historical scope and approval record. Its phase numbers do not define current milestones.

## Repository layout

```text
docs/                 Product, engineering, operations and archived guides
src/                  Application code; unit tests stay beside the code they test
tests/                Vitest/Playwright configuration and browser tests in e2e/
supabase/migrations/  Executable version-controlled database schema and policies
supabase/tests/       SQL assertions and local-only test bootstrap
scripts/              Local maintenance and database test runners
```

Root files hold package/runtime metadata, standard framework/tool configuration, setup/status/contribution guides and the agent entry points. Next.js, PostCSS, TypeScript and ESLint configs stay at their conventional discovery paths. Test commands explicitly select the configs under `tests/`. Database SQL lives only under `supabase/`; obsolete roadmap/integration redirect files have been removed.
