<div align="center">
  <img src="public/home-screen-icon.svg" width="72" height="72" alt="" />
  <h1>habiting</h1>
  <p>A private tracker for habits you want to build and behaviors you want to quit.</p>
  <p>
    <a href="https://habiting.vercel.app">Open habiting</a> ·
    <a href="https://habiting-git-dev-srihas115-projects.vercel.app">Dev preview</a> ·
    <a href="docs/README.md">Docs</a> ·
    <a href="ROADMAP.md">Roadmap</a> ·
    <a href="CHANGELOG.md">Changelog</a>
  </p>
</div>

[![habiting home screen showing the daily progress preview](docs/images/home.png)](https://habiting.vercel.app/home)

## What you can track

- **Habits** — Check off a task or count toward a daily goal. Partial progress counts.
- **Quits** — Use a live timer or daily check-ins, set milestones, and log slips without losing your history.
- **Progress** — Review a day on the calendar or explore a full year of activity for any habit or quit.

Press `/` to search the current list or settings. Use `⌘K` on Mac or `Ctrl+K` on Windows to search across tabs. Hidden items stay out of search.

## Privacy and data

Set separate optional PINs for the web app and hidden items. Export a JSON backup from Settings or restore deleted habits and quits within 30 days. Expired items and their history are permanently removed the next time the tracker is accessed.

## Run the web app locally

Use [Node.js 24.22.0](.nvmrc) with npm.

```sh
npm ci
npm run dev
```

Open [the local app](http://127.0.0.1:3000). The tracker requires [Google sign-in](docs/operations/authentication-setup.md). Without [PostgreSQL sync](docs/operations/cloud-sync-setup.md), your data stays in this browser.

Run `npm run check` for formatting, lint, types, unit tests, and a production build. Then run `npm run test:e2e` for browser tests.

[Contributing](CONTRIBUTING.md) · [Native apps](docs/operations/native-apps-handoff.md) · [GitHub Sponsors](https://github.com/sponsors/srihas115) · [Buy Me a Coffee](https://buymeacoffee.com/srihas)
