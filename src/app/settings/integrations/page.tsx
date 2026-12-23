import Link from "next/link";
import {
  IconArrowLeft,
  IconArrowUpRight,
  IconPlugConnected,
  IconLock,
  IconCircleCheck,
} from "@tabler/icons-react";
import { providers, statusLabels } from "@/integrations/catalog";
import { ThemeControl } from "@/components/theme-control";
import { brand } from "@/config/brand";
import { BrandName } from "@/components/brand-name";
export default function IntegrationsPage() {
  return (
    <>
      <a className="skip-link" href="#integrations-main">
        Skip to content
      </a>
      <div className="page-shell integration-shell">
        <header className="site-header">
          <Link href="/" className="brand">
            <IconArrowLeft size={20} aria-hidden="true" />
            <BrandName />
          </Link>
          <ThemeControl />
        </header>
        <main id="integrations-main">
          <div className="integration-title">
            <p className="eyebrow">Settings / Integrations</p>
            <h1>
              Less logging.
              <br />
              <span>More living.</span>
            </h1>
            <p>Bring the progress you already make into one calmer space.</p>
          </div>
          <aside className="integration-notice">
            <IconLock size={22} aria-hidden="true" />
            <div>
              <strong>Connections aren’t available yet.</strong>
              <p>
                This is a preview of the integration catalog. Accounts and
                private cloud storage come before connecting services. No
                account is connected and no external data is fetched here.
              </p>
            </div>
          </aside>
          <section aria-labelledby="services-heading">
            <div className="integration-section-heading">
              <h2 id="services-heading">Your daily tools, together.</h2>
              <span>7 planned integrations</span>
            </div>
            <div className="integration-grid">
              {providers.map((provider) => (
                <article className="integration-card" key={provider.id}>
                  <div className="integration-card-heading">
                    <span className="principle-icon">
                      <IconPlugConnected
                        size={22}
                        stroke={1.6}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="integration-status">
                      {statusLabels[provider.status]}
                    </span>
                  </div>
                  <h3>{provider.name}</h3>
                  <p className="integration-method">{provider.method}</p>
                  <p className="integration-criterion">
                    <IconCircleCheck size={17} aria-hidden="true" />
                    {provider.criterion}
                  </p>
                  <p className="integration-detail">{provider.note}</p>
                  <dl className="integration-sync">
                    <div>
                      <dt>Connection</dt>
                      <dd>Not connected</dd>
                    </div>
                    <div>
                      <dt>Last successful sync</dt>
                      <dd>Never</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
          <section
            className="integration-principles"
            aria-labelledby="privacy-heading"
          >
            <h2 id="privacy-heading">Your progress stays yours.</h2>
            <p>
              Connections will use consented access, never your account
              passwords or session cookies. An unavailable service won’t erase
              previous progress. Imported streaks will stay distinct from
              {brand.name}’s own streaks.
            </p>
            <p>
              Manual habit tracking is planned alongside the Habits experience.
              For now, continue using your existing tools.
            </p>
            <a
              className="header-link"
              href="https://wakatime.com/developers"
              target="_blank"
              rel="noreferrer"
            >
              WakaTime API documentation{" "}
              <IconArrowUpRight size={15} aria-hidden="true" />
            </a>
          </section>
        </main>
        <footer className="site-footer">
          <span>{brand.name}</span>
          <p>Make perfection optional.</p>
        </footer>
      </div>
    </>
  );
}
