import Link from "next/link";
import {
  IconArrowLeft,
  IconArrowUpRight,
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
            <IconArrowLeft size={20} stroke={1.75} aria-hidden="true" />
            <BrandName />
          </Link>
          <ThemeControl />
        </header>
        <main id="integrations-main">
          <div className="integration-title">
            <p className="eyebrow">Settings / Integrations</p>
            <div className="integration-heading-row">
              <h1>Integrations</h1>
              <span className="coming-soon-badge">Coming soon</span>
            </div>
            <p>Connect external tools to log habits automatically.</p>
          </div>
          <aside className="integration-notice">
            <IconLock size={20} stroke={1.75} aria-hidden="true" />
            <div>
              <strong>Integrations are not active yet.</strong>
              <p>
                No external accounts are connected and no external data is
                fetched here.
              </p>
            </div>
          </aside>
          <section aria-labelledby="services-heading">
            <div className="integration-section-heading">
              <h2 id="services-heading">Planned integrations</h2>
              <span>{providers.length} services</span>
            </div>
            <ul className="integration-list">
              {providers.map((provider) => (
                <li className="integration-item" key={provider.id}>
                  <div className="integration-item-heading">
                    <h3>{provider.name}</h3>
                    <span className="integration-status">
                      {statusLabels[provider.status]}
                    </span>
                  </div>
                  <p className="integration-method">{provider.method}</p>
                  <p className="integration-criterion">
                    <IconCircleCheck
                      size={16}
                      stroke={1.75}
                      aria-hidden="true"
                    />
                    {provider.criterion}
                  </p>
                  <p className="integration-detail">{provider.note}</p>
                </li>
              ))}
            </ul>
          </section>
          <section
            className="integration-principles"
            aria-labelledby="privacy-heading"
          >
            <h2 id="privacy-heading">Your progress stays yours</h2>
            <p>
              Connections will use consented access, never your account
              passwords or session cookies. An unavailable service won’t erase
              previous progress. Imported streaks will stay distinct from{" "}
              {brand.name}’s own tracking.
            </p>
            <p>
              Until integrations launch, you can track these habits manually in
              the <Link href="/habits">Habits</Link> tab.
            </p>
            <a
              className="header-link"
              href="https://wakatime.com/developers"
              target="_blank"
              rel="noreferrer"
            >
              WakaTime API documentation{" "}
              <IconArrowUpRight size={15} stroke={1.75} aria-hidden="true" />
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
