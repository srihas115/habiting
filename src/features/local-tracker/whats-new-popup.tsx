"use client";

import { IconExternalLink, IconX } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { isMergeCommit } from "./changelog-data";
import styles from "./whats-new.module.css";

const SEEN_KEY = "habiting.whats-new-seen.v1";
const REPO_COMMITS_URL = "https://github.com/srihas115/habiting/commits/main";
const MAX_ITEMS = 7;

export type WhatsNewCommit = {
  sha: string;
  message: string;
  date: string;
  url: string;
};

type ChangelogPayload = {
  branch?: string;
  commits?: WhatsNewCommit[];
  contributorCount?: number;
  totalCommits?: number;
};

/** Compact date string like "Dec 26, 2026". */
export function formatConciseDate(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(parsed));
}

/** Short relative age string like "12m ago", "22h ago", or "3d ago". */
export function formatRelativeAge(
  isoDate: string,
  nowMs: number = Date.now(),
): string {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return "";
  const seconds = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

/** Split a commit subject into a bold lead-in and optional detail text. */
export function splitCommitHeadline(message: string): {
  title: string;
  detail: string;
} {
  const trimmed = message.trim();
  const cleaned = trimmed.replace(
    /^(?:feat|fix|style|refactor|docs|chore|perf|test)(?:\([^)]+\))?!?:\s*/i,
    "",
  );
  const capitalized = cleaned
    ? cleaned[0].toUpperCase() + cleaned.slice(1)
    : trimmed;
  const periodIndex = capitalized.indexOf(". ");
  if (periodIndex > 0 && periodIndex < 64) {
    return {
      title: capitalized.slice(0, periodIndex + 1),
      detail: capitalized.slice(periodIndex + 1).trim(),
    };
  }
  return { title: capitalized, detail: "" };
}

function readSeenSha(): string | null {
  try {
    return window.localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}

function writeSeenSha(sha: string) {
  try {
    window.localStorage.setItem(SEEN_KEY, sha);
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

/**
 * Single floating "What's New" pop-up shown only on `main` when a new commit
 * arrives, unless the user has disabled update pop-ups.
 */
export function WhatsNewPopup({
  enabled,
  onDisable,
}: {
  enabled: boolean;
  onDisable: () => Promise<boolean> | void;
}) {
  const [payload, setPayload] = useState<{
    commits: WhatsNewCommit[];
    contributorCount: number;
    totalCommits: number;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/changelog", { cache: "no-store" });
        if (!response.ok || !active) return;
        const data = (await response.json()) as ChangelogPayload;
        if (!active) return;
        if (data.branch !== "main") return;
        if (!Array.isArray(data.commits) || data.commits.length === 0) return;
        const commits = data.commits.filter(
          (commit) => !isMergeCommit(commit.message),
        );
        if (commits.length === 0) return;
        const latestSha = commits[0].sha;
        if (!latestSha || readSeenSha() === latestSha) return;
        const removed = data.commits.length - commits.length;
        setPayload({
          commits,
          contributorCount:
            typeof data.contributorCount === "number" &&
            data.contributorCount > 0
              ? data.contributorCount
              : 1,
          totalCommits:
            typeof data.totalCommits === "number" && data.totalCommits > 0
              ? Math.max(commits.length, data.totalCommits - removed)
              : commits.length,
        });
      } catch {
        // Silently skip if offline or GitHub is unreachable.
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [enabled]);

  if (!enabled || dismissed || !payload) return null;

  const latest = payload.commits[0];
  const visible = payload.commits.slice(0, MAX_ITEMS);
  const remaining = Math.max(0, payload.totalCommits - visible.length);
  const dateLabel = formatConciseDate(latest.date);
  const ageLabel = formatRelativeAge(latest.date);
  const metaParts = [dateLabel, ageLabel].filter(Boolean);

  function close() {
    if (latest.sha) writeSeenSha(latest.sha);
    setDismissed(true);
  }

  function disable() {
    if (latest.sha) writeSeenSha(latest.sha);
    setDismissed(true);
    void onDisable();
  }

  return (
    <aside
      className={styles.card}
      role="region"
      aria-label="What’s New"
      data-testid="whats-new-popup"
    >
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 className={styles.title}>What’s New</h2>
          {metaParts.length > 0 && (
            <p className={styles.meta}>{metaParts.join(" · ")}</p>
          )}
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label="Close what’s new"
          title="Close"
          onClick={close}
        >
          <IconX size={20} stroke={2} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.body}>
        <ul className={styles.list}>
          {visible.map((commit) => {
            const { title, detail } = splitCommitHeadline(commit.message);
            const content = (
              <>
                <span className={styles.itemTitle}>{title}</span>
                {detail ? ` ${detail}` : null}
              </>
            );
            return (
              <li key={commit.sha || commit.message} className={styles.item}>
                {commit.url ? (
                  <a
                    href={commit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.itemLink}
                    title={`View commit ${commit.sha} on GitHub`}
                  >
                    {content}
                  </a>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
        {remaining > 0 && (
          <p className={styles.more}>
            Plus {remaining} more {remaining === 1 ? "change" : "changes"}.
          </p>
        )}
        <a
          href={REPO_COMMITS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.summaryLink}
        >
          <span>
            {payload.totalCommits}{" "}
            {payload.totalCommits === 1 ? "change" : "changes"} from{" "}
            {payload.contributorCount}{" "}
            {payload.contributorCount === 1 ? "contributor" : "contributors"}
          </span>
          <IconExternalLink size={13} stroke={1.75} aria-hidden="true" />
        </a>
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={styles.disableButton}
          onClick={disable}
        >
          Don’t show these again
        </button>
        <p className={styles.disableNote}>
          Stops automatic update pop-ups. You can re-enable them anytime in
          Settings → Changelog.
        </p>
      </div>
    </aside>
  );
}
