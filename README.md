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

## Install the web app on Android

1. Open [habiting](https://habiting.vercel.app/habits) in a regular Chrome tab.
2. Choose your preferred icon color under **Settings → Themes** before installing.
3. Open Chrome’s **⋮** menu and tap **Install and create shortcut** (or **Add to Home screen**).
4. Choose **Install** and confirm. **Create shortcut** opens the site in a Chrome tab instead.

The installed web app opens directly to Habits in its own window. Keep an internet connection for tracking and sync. The launcher icon may keep the theme you selected at installation. Native Android releases remain paused.

## Privacy and data

Cloud deployments can enable [server-side tracker encryption](docs/operations/cloud-sync-setup.md#tracker-encryption-rollout). It requires separate setup. The application server can still read tracker data.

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

### Testing iOS Home Screen widgets

Open `apps/apple/Habiting.xcodeproj` in Xcode. For a signed device build, select the same development team for Habiting and HabitingWidgets and provision the App Group `group.app.habiting.ios` for both identifiers. Run Habiting on iOS 17 or later, sign in and sync. Long-press the Home Screen, open the widget gallery and search for Habiting. Choose **Today** (small) or **Last 7 Days** (medium).

Widgets show aggregate progress only. An app PIN disables progress display. Open the app after midnight to refresh the summary. Native releases remain paused.
