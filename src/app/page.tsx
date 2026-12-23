import Link from "next/link";
import {
  IconArrowDown,
  IconArrowUpRight,
  IconBrandGithub,
  IconCheck,
  IconCircleCheck,
  IconLeaf,
  IconShieldCheck,
  IconSparkles,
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
  symbol: string;
})[] = [
  {
    type: "counter",
    name: "Drink water",
    count: 2,
    target: 3,
    detail: "bottles",
    symbol: "◒",
  },
  {
    type: "counter",
    name: "Read a little",
    count: 9,
    target: 10,
    detail: "pages",
    symbol: "▤",
  },
  {
    type: "boolean",
    name: "Move your body",
    count: 1,
    target: 1,
    detail: "Done for today",
    symbol: "↗",
  },
  {
    type: "boolean",
    name: "A mindful moment",
    count: 0,
    target: 1,
    detail: "Room for a little more",
    symbol: "✳",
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
            <span className="preview-tag">Preview</span>
          </Link>
          <div className="header-actions">
            <Link className="header-link" href="/login">
              Sign in
            </Link>
            <a className="header-link" href="#the-idea">
              The idea <IconArrowUpRight size={15} aria-hidden="true" />
            </a>
            <ThemeControl />
          </div>
        </header>
        <main id="main">
          <section className="hero" aria-labelledby="welcome-heading">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="status-dot" /> A little better, every day
              </p>
              <h1 id="welcome-heading">
                Small steps.
                <br />
                <span>Lasting habits.</span>
              </h1>
              <p className="hero-description">
                A calmer space to build good habits, leave old ones behind, and
                see how far the little things take you.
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
                <a
                  className="secondary-link"
                  href="https://github.com/srihas115/habiting"
                  target="_blank"
                  rel="noreferrer"
                >
                  <IconBrandGithub size={18} stroke={1.75} aria-hidden="true" />
                  View source code
                </a>
              </div>
              <a className="header-link" href="#the-idea">
                Discover habiting{" "}
                <IconArrowDown size={18} stroke={1.75} aria-hidden="true" />
              </a>
              <p className="hero-note">Progress over perfection. Always.</p>
            </div>
            <div
              className="day-preview"
              aria-label="Illustrative daily progress example"
            >
              <div className="preview-heading">
                <span className="eyebrow">A glimpse of your day</span>
                <span className="sample-label">Example · not saved</span>
              </div>
              <div className="progress-summary">
                <div>
                  <p className="score">
                    {score.toFixed(2)}
                    <span>%</span>
                  </p>
                  <p className="score-caption">
                    of your daily goals, one step at a time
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
                      {habit.symbol}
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
                <IconSparkles size={16} stroke={1.75} aria-hidden="true" />
                <span>One more page is another 2.5%.</span>
              </div>
            </div>
          </section>
          <section
            className="principles-section"
            id="the-idea"
            aria-labelledby="idea-heading"
          >
            <div className="section-heading">
              <p className="eyebrow">Made for real life</p>
              <h2 id="idea-heading">Better feels different for everyone.</h2>
              <p>
                Start small. Find your rhythm. Begin again whenever you need.
              </p>
            </div>
            <div className="principles-grid">
              <article>
                <span className="principle-icon">
                  <IconCircleCheck size={23} stroke={1.6} aria-hidden="true" />
                </span>
                <h3>Build something good.</h3>
                <p>
                  A page read. A glass of water. A moment to breathe. Every part
                  of a goal deserves a little credit.
                </p>
                <span className="principle-label">Daily habits</span>
              </article>
              <article>
                <span className="principle-icon quit">
                  <IconShieldCheck size={23} stroke={1.6} aria-hidden="true" />
                </span>
                <h3>Make room for change.</h3>
                <p>
                  Leave an old habit behind at your own pace. A fresh start
                  never erases the progress you’ve made.
                </p>
                <span className="principle-label">
                  Supportive quit tracking
                </span>
              </article>
              <article>
                <span className="principle-icon neutral">
                  <IconTrendingUp size={23} stroke={1.6} aria-hidden="true" />
                </span>
                <h3>See the bigger picture.</h3>
                <p>
                  Some days are fuller than others. Notice the consistency that
                  grows between the perfect ones.
                </p>
                <span className="principle-label">Meaningful progress</span>
              </article>
            </div>
          </section>
          <aside className="foundation-note" aria-label="Preview availability">
            <span className="status-dot" />
            <p>
              <strong>Your own space for small steps.</strong> Sign in with
              Google to open your habits. Cloud tracking needs a connected
              account database; the example above is not your saved activity.
            </p>
          </aside>
          <Link className="integration-entry" href="/settings/integrations">
            Explore integrations{" "}
            <IconArrowUpRight size={16} aria-hidden="true" />
          </Link>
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
