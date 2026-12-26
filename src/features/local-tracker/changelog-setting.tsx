"use client";

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { CHANGELOG_ENTRIES, isMergeCommit } from "./changelog-data";
import { ConfirmDialog } from "./confirm-dialog";
import styles from "./tracker.module.css";

type RemoteCommit = {
  sha: string;
  message: string;
  date: string;
  url: string;
};

function changelogPages(commits: RemoteCommit[] | null, query: string) {
  const groups = new Map<string, RemoteCommit[]>();
  const formatter = new Intl.DateTimeFormat("en", { dateStyle: "long" });
  const timestamp = (commit: RemoteCommit) => Date.parse(commit.date) || 0;
  for (const commit of [...(commits ?? [])]
    .filter((item) => !isMergeCommit(item.message))
    .sort((a, b) => timestamp(b) - timestamp(a))) {
    const date = timestamp(commit)
      ? formatter.format(timestamp(commit))
      : "Undated";
    const group = groups.get(date) ?? [];
    group.push(commit);
    groups.set(date, group);
  }
  if (!groups.size) {
    for (const entry of CHANGELOG_ENTRIES) {
      const group = groups.get(entry.date) ?? [];
      for (const message of entry.items)
        group.push({ message, date: entry.date, sha: "", url: "" });
      groups.set(entry.date, group);
    }
  }
  const pages = [];
  for (const [date, changes] of groups) {
    const items = changes.filter(({ message }) =>
      message.toLowerCase().includes(query),
    );
    if (items.length) pages.push({ date, items });
  }
  return pages;
}

/** Button + modal dialog showing date-grouped GitHub commits with keyword search. */
export function ChangelogTrigger({
  buttonClassName = styles.button,
  label = "View changelog",
}: {
  buttonClassName?: string;
  label?: string;
}) {
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [commits, setCommits] = useState<RemoteCommit[] | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const pages = useMemo(() => changelogPages(commits, query), [commits, query]);
  const index = Math.min(page, pages.length - 1);
  const current = pages[index];

  async function openChangelog() {
    setSearch("");
    setPage(0);
    setOpen(true);
    setLoading(commits === null);
    try {
      const response = await fetch("/api/changelog", { cache: "no-store" });
      if (response.ok) {
        const data = (await response.json()) as {
          branch?: string;
          commits?: RemoteCommit[];
        };
        if (data.branch) setBranch(data.branch);
        if (Array.isArray(data.commits) && data.commits.length > 0) {
          setCommits(data.commits);
        } else if (commits === null) {
          setCommits([]);
        }
      } else if (commits === null) {
        setCommits([]);
      }
    } catch {
      if (commits === null) setCommits([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={buttonClassName}
        aria-haspopup="dialog"
        onClick={() => void openChangelog()}
      >
        {label}
      </button>
      <ConfirmDialog
        open={open}
        title={branch ? `Changelog (${branch})` : "Changelog"}
        onClose={() => setOpen(false)}
        actions={
          <button
            type="button"
            className={styles.button}
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        }
      >
        <div className={styles.changeBody} tabIndex={-1}>
          <input
            type="search"
            className={styles.listSearch}
            aria-label="Search changes"
            placeholder="Search changes"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
          {!loading && !current && <p role="status">No matching changes.</p>}
          {loading && <p className={styles.hint}>Loading latest updates…</p>}
          {!loading && current && (
            <>
              <div className={styles.changeNav}>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label="Newer updates"
                  disabled={index === 0}
                  onClick={() => setPage(index - 1)}
                >
                  <IconChevronLeft size={20} aria-hidden="true" />
                </button>
                <div aria-live="polite" aria-atomic="true">
                  <h3>{current.date}</h3>
                  <span className={styles.hint}>
                    Date {index + 1} of {pages.length}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label="Older updates"
                  disabled={index === pages.length - 1}
                  onClick={() => setPage(index + 1)}
                >
                  <IconChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
              <ul key={current.date + query} className={styles.changeList}>
                {current.items.map((commit) => (
                  <li key={commit.sha || commit.message}>
                    {commit.message}
                    {commit.url && (
                      <>
                        {" "}
                        <a
                          href={commit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {commit.sha}
                        </a>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
}

export function ChangelogSetting({
  showWhatsNew = true,
  onToggleWhatsNew,
  disabled = false,
  showHeading = true,
}: {
  showWhatsNew?: boolean;
  onToggleWhatsNew?: (enabled: boolean) => void;
  disabled?: boolean;
  showHeading?: boolean;
}) {
  return (
    <section
      className={styles.panel}
      aria-labelledby={showHeading ? "changelog-title" : undefined}
      aria-label={showHeading ? undefined : "Changelog"}
    >
      {showHeading && <h2 id="changelog-title">Changelog</h2>}
      <p className={styles.hint}>
        See recent updates and improvements synced from GitHub.
      </p>
      <div className={styles.actions}>
        <ChangelogTrigger />
      </div>
      {onToggleWhatsNew && (
        <label className={styles.checkbox} style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={showWhatsNew}
            disabled={disabled}
            onChange={(event) => onToggleWhatsNew(event.target.checked)}
          />
          <span>Show “What’s New” pop-up when main updates</span>
        </label>
      )}
    </section>
  );
}
