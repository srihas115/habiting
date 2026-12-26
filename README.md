<div align="center">
  <img src="public/home-screen-icon.svg" width="84" height="84" alt="habiting logo" />
  <h1>habiting</h1>
  <p><strong>Make progress visible. Make progress rewarding. Make perfection optional.</strong></p>
  <p>
    A private habit and quit tracker built with Next.js, React, and TypeScript.
  </p>
  <p>
    <a href="https://habiting.vercel.app">Live App</a> ·
    <a href="https://habiting-git-dev-srihas115-projects.vercel.app">Dev Preview</a> ·
    <a href="docs/README.md">Docs</a> ·
    <a href="ROADMAP.md">Roadmap</a>
  </p>
</div>

---

## Screenshots

| Habits (Dark)                                               | Progress Calendar                                                    |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Habits view in dark mode](docs/images/desktop-habits.jpg) | ![Monthly progress rings calendar](docs/images/desktop-progress.jpg) |

| Quits (Mobile)                                                                 | Home Screen Icon                                                                       |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| <img src="docs/images/mobile-quits.jpg" width="280" alt="Mobile Quits view" /> | <img src="docs/images/ios-icon.png" width="140" alt="habiting iOS Home Screen icon" /> |

## Features

- **Daily Habits** — Track checkboxes and daily counters, organize with folders, customize icons (emoji, built-in icons, or uploads), and inspect 365-day activity heatmaps.
- **Quit Tracking** — Live stopwatch timers, day counters, milestone progress rings with custom milestones, relapse history editing, and daily check-ins.
- **Progress Calendar** — Monthly completion rings, day-by-day previews, and yearly account anniversary markers.
- **Privacy & Security** — Google sign-in, independent optional 4-digit PINs for the web app and hidden items, and local JSON backup/restore.

On the web, press `/` to search Habits, Quits or Settings. Press `⌘K` on macOS or `Ctrl+K` on Windows to search across tabs. Use the arrow keys and Enter to choose a result. Hidden items stay out of search.

## Tech Stack

- **Web**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Tabler Icons, Zod, Auth.js
- **Database**: PostgreSQL / Supabase (migrations & RLS tests included)
- **Testing**: Vitest, Playwright, ESLint, Prettier

## Run Locally

Requires Node **24.22.0** (see [`.nvmrc`](.nvmrc)):

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Copy `.env.example` to `.env.local` to configure Google sign-in or database sync.

### Common Commands

| Command            | Purpose                                        |
| ------------------ | ---------------------------------------------- |
| `npm run dev`      | Start local development server                 |
| `npm run build`    | Create production build                        |
| `npm test`         | Run unit tests (Vitest)                        |
| `npm run check`    | Format, lint, typecheck, unit tests, and build |
| `npm run test:e2e` | Run Playwright end-to-end tests                |

## Documentation

- [Documentation Index](docs/README.md) — architecture, authentication, deployment, and operations
- [Roadmap](ROADMAP.md) — current development phases and planned features
- [Changelog](CHANGELOG.md) — notable updates
- [Contributing](CONTRIBUTING.md) — contribution guidelines

## Support

Support development via [GitHub Sponsors](https://github.com/sponsors/srihas115) or [Buy Me a Coffee](https://buymeacoffee.com/srihas).
