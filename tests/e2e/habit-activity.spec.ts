import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import {
  applyCommand,
  emptyTracker,
} from "../../src/features/local-tracker/model";
import { cloudFixture } from "../fixtures/cloud";

for (const width of [390, 1440]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`habit activity ${width}px ${colorScheme}: dated progress, inspection and corrections`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.clock.install({ time: new Date("2026-12-23T18:00:00Z") });
      let data = emptyTracker(
        "America/Chicago",
        new Date("2026-12-19T18:00:00Z"),
      );
      data = applyCommand(
        data,
        {
          type: "add",
          input: {
            name: "Synthetic reading",
            trackingType: "counter",
            target: 4,
            unit: "pages",
          },
          expectedToday: "2026-12-19",
        },
        { now: new Date("2026-12-19T18:00:00Z"), id: randomUUID },
      );
      const habitId = data.habits[0].id;
      for (const [date, count] of [
        ["2026-12-19", 1],
        ["2026-12-20", 2],
        ["2026-12-21", 3],
        ["2026-12-22", 4],
      ] as const) {
        for (let i = 0; i < count; i++)
          data = applyCommand(
            data,
            { type: "delta", habitId, date, delta: 1, expectedToday: date },
            { now: new Date(`${date}T18:00:00Z`), id: randomUUID },
          );
      }
      data = applyCommand(
        data,
        {
          type: "edit",
          habitId,
          input: {
            name: "Synthetic reading",
            trackingType: "counter",
            target: 8,
            unit: "pages",
          },
          startsToday: true,
          expectedToday: "2026-12-23",
        },
        { now: new Date("2026-12-23T18:00:00Z"), id: randomUUID },
      );
      const cloud = cloudFixture();
      cloud.seed(data);
      await cloud.attach(context);
      let writes = 0;
      page.on("request", (request) => {
        if (
          request.url().endsWith("/api/tracker") &&
          request.method() === "POST"
        )
          writes++;
      });
      await page.goto("/habits");
      const card = page.getByRole("article", {
        name: "Synthetic reading",
        exact: true,
      });
      const trigger = card.getByRole("button", {
        name: "Activity for Synthetic reading",
        exact: true,
      });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await trigger.focus();
      await page.keyboard.press("Space");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      const history = card.getByRole("region", {
        name: "Synthetic reading activity history",
        exact: true,
      });
      await expect(history).toContainText("4 days with progress");
      await expect(history.locator("dl")).toContainText("50.00%");
      await expect(history.getByRole("img")).toHaveAccessibleName(
        /daily completion/,
      );
      await expect(history.getByRole("status")).toContainText(
        "0 / 8 pages, 0.00%, no progress recorded",
      );
      const date = history.getByLabel("Inspect a day", { exact: true });
      await date.fill("2026-12-22");
      await expect(history.getByRole("status")).toContainText(
        "4 / 4 pages, 100.00%",
      );
      await history
        .getByRole("button", {
          name: "Previous day in Synthetic reading history",
        })
        .click();
      await expect(history.getByRole("status")).toContainText(
        "2026-12-21: 3 / 4 pages, 75.00%",
      );
      await date.fill("2026-12-18");
      await expect(history.getByRole("status")).toContainText("not tracked");
      await expect(
        history.getByRole("button", { name: "Open this day" }),
      ).toBeDisabled();
      await date.fill("2026-12-22");
      expect(writes).toBe(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width === 390)
        expect(
          await history
            .getByRole("img")
            .evaluate(
              (el) =>
                el.parentElement!.scrollWidth > el.parentElement!.clientWidth,
            ),
        ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `test-results/habit-activity-${width}-${colorScheme}.png`,
        fullPage: true,
      });
      await history.getByRole("button", { name: "Open this day" }).click();
      await expect(
        page.getByLabel("Tracking date", { exact: true }),
      ).toHaveValue("2026-12-22");
      await card
        .getByRole("button", {
          name: "Decrease Synthetic reading",
          exact: true,
        })
        .click();
      await trigger.click();
      await expect(history.getByRole("status")).toContainText(
        "3 / 4 pages, 75.00%",
      );
      await expect(history.locator("dl")).toContainText("45.00%");
      await page.keyboard.press("Escape");
      await expect(history).toHaveCount(0);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  }
}
