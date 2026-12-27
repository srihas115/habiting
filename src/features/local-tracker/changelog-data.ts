export type ChangelogEntry = {
  title: string;
  date: string;
  items: string[];
};

const MERGE_HEADLINE_PATTERN =
  /^Merge\s+(?:branch\b|pull request\b|remote-tracking\b|dev\b|.*\binto\s+(?:main|master|dev)\b)/i;

/** Returns true for Git merge commits (multiple parents or standard merge headlines). */
export function isMergeCommit(message: string, parentCount?: number): boolean {
  if (typeof parentCount === "number" && parentCount > 1) return true;
  const firstLine = message.split("\n")[0]?.trim() ?? "";
  return MERGE_HEADLINE_PATTERN.test(firstLine);
}

export const CHANGELOG_ENTRIES: readonly ChangelogEntry[] = [
  {
    title: "Hidden Habits & new icons",
    date: "Dec 24, 2026",
    items: [
      "Added Hidden Habits in the three-dot menu for each habit and quit so hidden items are completely hidden from Habits, Quit, and Progress.",
      "Added a separate Hidden Habits password in Settings to unlock, view, and unhide hidden items.",
      "Added the Sugar Quit preset and new icons for sugar, salt/sodium, soda, restaurant, Instagram, and TikTok.",
    ],
  },
  {
    title: "Annual activity charts & Quit presets",
    date: "Dec 23, 2026",
    items: [
      "Added per-habit annual activity charts in Progress.",
      "Added popular habit and quit presets (including Lie, Gambling, and Sugar) with a Custom toggle.",
    ],
  },
  {
    title: "PIN lock & sorting",
    date: "Dec 22, 2026",
    items: [
      "Added an optional 4-digit PIN lock in Settings with a quick lock button.",
      "Added custom ordering, sorting by start/progress/name, and Move completed habits to the bottom.",
    ],
  },
  {
    title: "Quit tracking & custom icons",
    date: "Dec 21, 2026",
    items: [
      "Added the Quit tab with automatic timers, daily check-ins, milestone rings, and monthly Progress rings.",
      "Added custom habit icons (emoji, curated Tabler icons, and image upload) and Delete forever.",
    ],
  },
];
