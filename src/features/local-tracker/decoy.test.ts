import { describe, expect, it } from "vitest";
import { commandSchema } from "../cloud-tracker/contracts";
import { buildDecoyItems } from "./decoy";
import { applyCommand, emptyTracker } from "./model";
import { createPinHash } from "./pin";

let sequence = 0;
const id = () =>
  `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
const now = new Date("2027-01-01T17:00:00Z");
const day = "2027-01-01";

describe("hidden decoy PIN", () => {
  it("builds deterministic decoy items without colliding with real names", () => {
    const existing = ["Drink water", "evening walk", "Soda", "FAST FOOD"];
    const first = buildDecoyItems(existing, "seed-a");
    const second = buildDecoyItems(existing, "seed-a");
    expect(first).toEqual(second);
    expect(first.habits.length).toBe(2);
    expect(first.quits.length).toBe(2);
    const lower = existing.map((n) => n.toLowerCase());
    for (const item of [...first.habits, ...first.quits]) {
      expect(lower).not.toContain(item.name.toLowerCase());
    }
  });

  it("persists decoy preferences, validates cloud schema, and resets when real hidden PIN is removed", async () => {
    const realHash = await createPinHash("1234");
    const decoyHash = await createPinHash("4321");
    let data = emptyTracker("UTC", now);

    data = applyCommand(
      data,
      { type: "preferences", hiddenPasswordHash: realHash, expectedToday: day },
      { now, id },
    );

    const parsed = commandSchema.parse({
      type: "preferences",
      hiddenDecoyMode: "specific",
      hiddenDecoyPinHash: decoyHash,
      hiddenDecoyContent: "sample",
      expectedToday: day,
    });
    expect(parsed.type).toBe("preferences");

    data = applyCommand(
      data,
      {
        type: "preferences",
        hiddenDecoyMode: "specific",
        hiddenDecoyPinHash: decoyHash,
        hiddenDecoyContent: "sample",
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.preferences?.hiddenDecoyMode).toBe("specific");
    expect(data.preferences?.hiddenDecoyPinHash).toBe(decoyHash);
    expect(data.preferences?.hiddenDecoyContent).toBe("sample");

    // Removing the decoy PIN clears only the decoy hash.
    data = applyCommand(
      data,
      { type: "preferences", hiddenDecoyPinHash: null, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.hiddenDecoyPinHash).toBeUndefined();

    // Removing the real hidden PIN resets decoy mode to off and clears hash.
    data = applyCommand(
      data,
      {
        type: "preferences",
        hiddenDecoyMode: "specific",
        hiddenDecoyPinHash: decoyHash,
        expectedToday: day,
      },
      { now, id },
    );
    data = applyCommand(
      data,
      { type: "preferences", hiddenPasswordHash: null, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.hiddenDecoyMode).toBe("off");
    expect(data.preferences?.hiddenDecoyPinHash).toBeUndefined();
  });
});
