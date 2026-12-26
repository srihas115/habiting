import { describe, expect, it } from "vitest";
import { applyCommand, emptyTracker } from "./model";
import {
  formatConciseDate,
  formatRelativeAge,
  splitCommitHeadline,
} from "./whats-new-popup";

const now = new Date("2026-12-26T18:00:00Z");

describe("What's New helpers", () => {
  it("formats concise dates without version numbers", () => {
    expect(formatConciseDate("2026-12-26T18:00:00Z")).toMatch(/Dec 26, 2026/);
    expect(formatConciseDate("not-a-date")).toBe("");
  });

  it("formats compact relative ages", () => {
    const base = Date.parse("2026-12-26T18:00:00Z");
    expect(formatRelativeAge("2026-12-26T17:59:30Z", base)).toBe("just now");
    expect(formatRelativeAge("2026-12-26T17:45:00Z", base)).toBe("15m ago");
    expect(formatRelativeAge("2026-12-25T20:00:00Z", base)).toBe("22h ago");
    expect(formatRelativeAge("2026-12-23T18:00:00Z", base)).toBe("3d ago");
    expect(formatRelativeAge("2026-10-20T18:00:00Z", base)).toBe("2mo ago");
    expect(formatRelativeAge("2024-12-26T18:00:00Z", base)).toBe("2y ago");
  });

  it("splits conventional commit prefixes and lead sentences cleanly", () => {
    expect(
      splitCommitHeadline(
        "feat(web): add changelog dialog section to landing page",
      ),
    ).toEqual({
      title: "Add changelog dialog section to landing page",
      detail: "",
    });
    expect(
      splitCommitHeadline(
        "fix: Better defaults. Unstarted habits stay out of your score.",
      ),
    ).toEqual({
      title: "Better defaults.",
      detail: "Unstarted habits stay out of your score.",
    });
  });

  it("persists showWhatsNew preference in tracker commands", () => {
    let data = emptyTracker("America/Chicago", now);
    expect(data.preferences?.showWhatsNew).toBeUndefined();
    data = applyCommand(
      data,
      { type: "preferences", showWhatsNew: false, expectedToday: "2026-12-26" },
      { now, id: () => "00000000-0000-4000-8000-000000000001" },
    );
    expect(data.preferences?.showWhatsNew).toBe(false);
    data = applyCommand(
      data,
      { type: "preferences", showWhatsNew: true, expectedToday: "2026-12-26" },
      { now, id: () => "00000000-0000-4000-8000-000000000001" },
    );
    expect(data.preferences?.showWhatsNew).toBe(true);
  });
});
