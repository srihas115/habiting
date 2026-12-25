import { describe, expect, it } from "vitest";
import type { Quit } from "../quit/model";
import { describeQuitDay, quitActivity } from "./quit-activity";

describe("quitActivity", () => {
  it("builds 365 days with untracked, on-track, and relapse states", () => {
    const quit: Quit = {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Sugar",
      mode: "automatic",
      createdAt: "2026-12-20T12:00:00Z",
      start: { at: "2026-12-20T12:00:00Z", date: "2026-12-20" },
      resets: [{ at: "2026-12-22T15:00:00Z", date: "2026-12-22" }],
      checkins: [],
      deleted: [],
    };
    const history = quitActivity(quit, "2026-12-25");
    expect(history.days).toHaveLength(365);
    expect(history.onTrack).toBe(5); // Dec 20, 21, 23, 24, 25 (automatic presumed on track)
    expect(history.resets).toBe(1); // Dec 22
    expect(history.best).toBe(3);

    const dec22 = history.days.find((d) => d.date === "2026-12-22")!;
    expect(dec22.state).toBe("reset");
    expect(describeQuitDay(dec22)).toBe("2026-12-22: relapse logged");
  });
});
