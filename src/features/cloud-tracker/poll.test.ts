import { describe, expect, it } from "vitest";
import {
  IDLE_AFTER_MS,
  IDLE_POLL_MS,
  LIVE_POLL_MS,
  LOCAL_POLL_MS,
  pollDelay,
} from "./store";

const base = {
  mode: "cloud" as const,
  visible: true,
  locked: false,
  idleFor: 0,
};

describe("live-sync poll cadence", () => {
  it("polls every few seconds while the signed-in cloud view is in use", () => {
    expect(pollDelay(base)).toBe(LIVE_POLL_MS);
    expect(LIVE_POLL_MS).toBeLessThanOrEqual(3000);
    expect(pollDelay({ ...base, idleFor: IDLE_AFTER_MS - 1 })).toBe(
      LIVE_POLL_MS,
    );
  });
  it("slows down when idle and stops while hidden or locked", () => {
    expect(pollDelay({ ...base, idleFor: IDLE_AFTER_MS })).toBe(IDLE_POLL_MS);
    expect(pollDelay({ ...base, visible: false })).toBeNull();
    expect(pollDelay({ ...base, locked: true })).toBeNull();
  });
  it("keeps the slower cadence for browser-only accounts", () => {
    expect(pollDelay({ ...base, mode: "local" })).toBe(LOCAL_POLL_MS);
  });
});
