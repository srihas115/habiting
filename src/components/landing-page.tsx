import Link from "next/link";
import {
  IconArrowDown,
  IconArrowUpRight,
  IconBook,
  IconBrandAndroid,
  IconBrandApple,
  IconBrandGithub,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconDeviceDesktop,
  IconDroplet,
  IconLeaf,
  IconRun,
  IconShieldCheck,
  IconTrendingUp,
} from "@tabler/icons-react";
import { ThemeControl } from "@/components/theme-control";
import { SocialLinks } from "@/components/social-links";
import { dailyProgress, type HabitProgress } from "@/domain/scoring";
import { BrandName } from "@/components/brand-name";
import { ChangelogTrigger } from "@/features/local-tracker/changelog-setting";

const example: (HabitProgress & {
  name: string;
  detail: string;
  Icon: typeof IconDroplet;
})[] = [
  {
    type: "counter",
    name: "Drink water",
    count: 2,
    target: 3,
    detail: "bottles",
    Icon: IconDroplet,
  },
  {
    type: "counter",
    name: "Read a little",
    count: 9,
    target: 10,
    detail: "pages",
    Icon: IconBook,
  },
  {
    type: "boolean",
    name: "Move your body",
    count: 1,
    target: 1,
    detail: "Done for today",
    Icon: IconRun,
  },
  {
    type: "boolean",
    name: "Evening wind-down",
    count: 0,
    target: 1,
    detail: "Not logged yet",
    Icon: IconClock,
  },
];
const score = dailyProgress(example).score!;
export function LandingPage({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="page-shell">
        <header className="site-header">
          <Link className="brand" href="/">
            <span className="brand-mark">
              <IconTrendingUp size={22} stroke={2} aria-hidden="true" />
            </span>
            <BrandName />
          </Link>
          <div className="header-actions">
            {!signedIn && (
              <Link className="header-link" href="/login">
                Sign in
              </Link>
            )}
            <ThemeControl />
          </div>
        </header>
        <main id="main">
          <section className="hero" aria-labelledby="welcome-heading">
            <div className="hero-copy">
              <h1 id="welcome-heading">
                Small steps.
                <br />
                <span>Lasting habits.</span>
              </h1>
              <p className="hero-description">
                Track daily habits, log quits, and view your monthly progress.
              </p>
              <div className="hero-actions">
                <Link
                  className="primary-link"
                  href={signedIn ? "/" : "/habits"}
                >
                  {signedIn ? "Open your habits" : "Start tracking today"}{" "}
                  <IconArrowUpRight
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
              <div className="hero-secondary-links">
                <a className="header-link" href="#the-idea">
                  How it works{" "}
                  <IconArrowDown size={18} stroke={1.75} aria-hidden="true" />
                </a>
                <a
                  className="header-link"
                  href="https://github.com/srihas115/habiting"
                  target="_blank"
                  rel="noreferrer"
                >
                  <IconBrandGithub size={17} stroke={1.75} aria-hidden="true" />
                  View source code
                </a>
              </div>
            </div>
            <section className="day-preview" aria-labelledby="preview-heading">
              <div className="preview-heading">
                <span className="eyebrow" id="preview-heading">
                  A glimpse of your day
                </span>
              </div>
              <div className="progress-summary">
                <div>
                  <p className="score">
                    {score.toFixed(2)}
                    <span>%</span>
                  </p>
                </div>
                <svg
                  className="progress-ring"
                  viewBox="0 0 100 100"
                  role="img"
                  aria-label={`Example progress: ${score.toFixed(2)} percent`}
                >
                  <circle className="ring-track" cx="50" cy="50" r="40" />
                  <circle
                    className="ring-fill"
                    cx="50"
                    cy="50"
                    r="40"
                    pathLength="100"
                    strokeDasharray={`${score} 100`}
                  />
                  <IconLeaf
                    x="35"
                    y="35"
                    width="30"
                    height="30"
                    stroke={1.5}
                    aria-hidden="true"
                  />
                </svg>
              </div>
              <div className="example-habits">
                {example.map((habit) => (
                  <div
                    className={`example-row ${habit.count === habit.target ? "is-complete" : ""}`}
                    key={habit.name}
                  >
                    <span className="habit-symbol" aria-hidden="true">
                      <habit.Icon size={18} stroke={1.75} aria-hidden="true" />
                    </span>
                    <div className="habit-label">
                      <span>{habit.name}</span>
                      <span className="habit-detail">
                        {habit.type === "counter"
                          ? `${habit.count} of ${habit.target} ${habit.detail}`
                          : habit.detail}
                      </span>
                    </div>
                    {habit.count === habit.target ? (
                      <span className="complete-mark" aria-hidden="true">
                        <IconCheck size={17} stroke={2} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="mini-progress" aria-hidden="true">
                        <span
                          style={{
                            width: `${(100 * habit.count) / habit.target}%`,
                          }}
                        />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </section>
          <section
            className="principles-section"
            id="the-idea"
            aria-labelledby="idea-heading"
          >
            <div className="section-heading">
              <h2 id="idea-heading">How it works</h2>
            </div>
            <div className="principles-grid">
              <article>
                <span className="principle-label">
                  <IconCircleCheck
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  Daily habits
                </span>
                <h3>Credit for partial progress</h3>
                <p>
                  Log counters or simple checkboxes. Every increment counts
                  toward your daily completion score.
                </p>
              </article>
              <article>
                <span className="principle-label quit">
                  <IconShieldCheck
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  Quit tracking
                </span>
                <h3>Reset without erasing history</h3>
                <p>
                  Track time since your last slip and log a reset anytime
                  without wiping your past progress.
                </p>
              </article>
              <article>
                <span className="principle-label neutral">
                  <IconTrendingUp
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  Monthly progress
                </span>
                <h3>See the full month</h3>
                <p>
                  Dual-ring calendar views show daily habit completion alongside
                  quit milestones at a glance.
                </p>
              </article>
            </div>
          </section>
          <section
            className="principles-section"
            id="integrations"
            aria-labelledby="integrations-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">Integrations</p>
              <div className="integration-heading-row">
                <h2 id="integrations-heading">Connect your tools</h2>
                <span className="coming-soon-badge">Coming soon!</span>
              </div>
              <p>
                Preview upcoming sync adapters for WakaTime, GitHub, Strava, and
                more.
              </p>
            </div>
            <div className="integrations-section-actions">
              <Link className="integration-entry" href="/settings/integrations">
                Explore integrations{" "}
                <IconArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
          <section
            className="principles-section"
            id="apps"
            aria-labelledby="apps-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">Native apps</p>
              <div className="integration-heading-row">
                <h2 id="apps-heading">
                  Coming soon to Android, iOS, and macOS
                </h2>
                <span className="coming-soon-badge">Coming soon!</span>
              </div>
              <p>
                Track your habits and quits seamlessly across phone, tablet, and
                desktop.
              </p>
            </div>
            <div className="principles-grid">
              <article>
                <span className="principle-label">
                  <IconBrandAndroid
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  Android
                </span>
                <h3>Native Android app</h3>
                <p>
                  Built with Kotlin and Jetpack Compose for fast daily check-ins
                  on the go.
                </p>
              </article>
              <article>
                <span className="principle-label">
                  <IconBrandApple
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  iOS
                </span>
                <h3>Native iPhone &amp; iPad app</h3>
                <p>
                  Built with SwiftUI with quick habit logging, quit timers, and
                  progress rings.
                </p>
              </article>
              <article>
                <span className="principle-label">
                  <IconDeviceDesktop
                    className="principle-inline-icon"
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                  macOS
                </span>
                <h3>Native Mac app</h3>
                <p>
                  A dedicated SwiftUI desktop experience synced with your
                  habiting account.
                </p>
              </article>
            </div>
          </section>
          <section
            className="principles-section"
            id="changelog"
            aria-labelledby="changelog-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">Changelog</p>
              <h2 id="changelog-heading">Recent updates</h2>
              <p>See recent updates and improvements synced from GitHub.</p>
            </div>
            <div className="integrations-section-actions">
              <ChangelogTrigger buttonClassName="btn btn-secondary" />
            </div>
          </section>
        </main>
        <footer className="site-footer">
          <BrandName />
          <SocialLinks className="footer-links" />
        </footer>
      </div>
    </>
  );
}
