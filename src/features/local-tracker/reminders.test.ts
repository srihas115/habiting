import { describe, expect, it } from "vitest";
import { applyCommand, emptyTracker } from "./model";
import {
  collectReminders,
  dueReminders,
  formatReminderTime,
  localTimeHHMM,
  reminderNotificationContent,
} from "./reminders";

const now = new Date("2026-12-27T14:00:00Z"); // 08:00 America/Chicago
const day = "2026-12-27";
const idSeq = (() => {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
})();

describe("reminders", () => {
  it("formats local HH:mm and readable 12-hour labels", () => {
    expect(localTimeHHMM(now, "America/Chicago")).toBe("08:00");
    expect(localTimeHHMM(now, "UTC")).toBe("14:00");
    expect(formatReminderTime("08:00")).toBe("8:00 AM");
    expect(formatReminderTime("12:30")).toBe("12:30 PM");
    expect(formatReminderTime("21:15")).toBe("9:15 PM");
    expect(formatReminderTime("00:05")).toBe("12:05 AM");
  });

  it("collects reminders from habits and checklist items, excluding hidden habits", () => {
    const morningId = "00000000-0000-4000-8000-000000000101";
    const eveningId = "00000000-0000-4000-8000-000000000102";
    let data = emptyTracker("America/Chicago", now);
    data = applyCommand(
      data,
      {
        type: "add",
        input: {
          name: "Brush teeth",
          trackingType: "checklist",
          target: 2,
          unit: "",
          items: [
            { id: morningId, label: "Morning", reminderTime: "08:00" },
            { id: eveningId, label: "Evening", reminderTime: "21:00" },
          ],
        },
        expectedToday: day,
      },
      { now, id: idSeq },
    );
    data = applyCommand(
      data,
      {
        type: "add",
        input: {
          name: "Read",
          trackingType: "counter",
          target: 10,
          unit: "pages",
          reminderTime: "19:30",
        },
        expectedToday: day,
      },
      { now, id: idSeq },
    );
    data = applyCommand(
      data,
      {
        type: "add",
        input: {
          name: "Secret",
          trackingType: "boolean",
          target: 1,
          unit: "",
          reminderTime: "08:00",
        },
        expectedToday: day,
      },
      { now, id: idSeq },
    );
    const secretId = data.habits[2].id;
    data = applyCommand(
      data,
      {
        type: "habitHidden",
        habitId: secretId,
        hidden: true,
        expectedToday: day,
      },
      { now, id: idSeq },
    );

    const list = collectReminders(data, day);
    expect(list.map((r) => [r.time, r.habitName, r.label])).toEqual([
      ["08:00", "Brush teeth", "Morning"],
      ["19:30", "Read", undefined],
      ["21:00", "Brush teeth", "Evening"],
    ]);

    const due = dueReminders(list, day, "08:00", new Set());
    expect(due).toHaveLength(1);
    expect(reminderNotificationContent(due[0])).toEqual({
      title: "Brush teeth — Morning",
      body: "Time for this check-in.",
    });

    // Deduplicates once sent.
    expect(
      dueReminders(list, day, "08:00", new Set([`${due[0].id}:${day}:08:00`])),
    ).toEqual([]);

    // Skips already-completed checklist items.
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId: data.habits[0].id,
        date: day,
        itemId: morningId,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id: idSeq },
    );
    const updated = collectReminders(data, day);
    expect(dueReminders(updated, day, "08:00", new Set())).toEqual([]);
  });
});
