import Link from "next/link";
import {
  IconArrowDown,
  IconArrowUpRight,
  IconBook,
  IconBrandGithub,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconDroplet,
  IconLeaf,
  IconRun,
  IconShieldCheck,
  IconTrendingUp,
} from "@tabler/icons-react";
import { ThemeControl } from "@/components/theme-control";
import { SocialLinks } from "@/components/social-links";
import { brand } from "@/config/brand";
import { dailyProgress, type HabitProgress } from "@/domain/scoring";
import { BrandName } from "@/components/brand-name";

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
export default function Home() {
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
            <Link className="header-link" href="/login">
              Sign in
            </Link>
            <a className="header-link header-anchor" href="#the-idea">
              How it works <IconArrowDown size={15} aria-hidden="true" />
            </a>
            <ThemeControl />
          </div>
        </header>
        <main id="main">
          <section className="hero" aria-labelledby="welcome-heading">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" aria-hidden="true" /> Daily habit
                &amp; quit tracker
              </p>
              <h1 id="welcome-heading">
                Small steps.
                <br />
                <span>Lasting habits.</span>
              </h1>
              <p className="hero-description">
                Track daily habits, log quits without streak guilt, and view
                your monthly progress.
              </p>
              <div className="hero-actions">
                <Link className="primary-link" href="/habits">
                  Start tracking today{" "}
                  <IconArrowUpRight
                    size={18}
                    stroke={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
              <p className="hero-auth-note">
                Sign in with Google to open your tracker.
              </p>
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
                <span className="sample-label">Example · not saved</span>
              </div>
              <div className="progress-summary">
                <div>
                  <p className="score">
                    {score.toFixed(2)}
                    <span>%</span>
                  </p>
                  <p className="score-caption">
                    equal average across 4 habits (25% each)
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
              <div className="preview-footer">
                <span>One more page is another 2.5%.</span>
              </div>
            </section>
          </section>
          <section
            className="principles-section"
            id="the-idea"
            aria-labelledby="idea-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">How it works</p>
              <h2 id="idea-heading">Built for consistency</h2>
              <p>
                Track partial progress, reset quits without losing history, and
                review your month at a glance.
              </p>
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
          <aside
            className="foundation-note"
            aria-label="Account and integrations"
          >
            <span className="status-dot" aria-hidden="true" />
            <div className="foundation-note-body">
              <p>
                <strong>Your own tracker.</strong> Sign in with Google to save
                your habits and sync across devices. The example above is sample
                data.
              </p>
              <div className="foundation-note-actions">
                <Link
                  className="integration-entry"
                  href="/settings/integrations"
                >
                  Explore integrations{" "}
                  <IconArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </main>
        <footer className="site-footer">
          <span>{brand.name}</span>
          <p>Make perfection optional.</p>
          <SocialLinks className="footer-links" />
        </footer>
      </div>
    </>
  );
}
