import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

async function setup(page: Page) {
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .fill("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
}
async function add(page: Page, name: string, target?: number) {
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill(name);
  if (target) {
    await page.getByLabel("Tracking", { exact: true }).selectOption("counter");
    await page.getByLabel("Daily target", { exact: true }).fill(String(target));
    await page.getByLabel("Unit (optional)", { exact: true }).fill("pages");
  }
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  await expect(page.getByRole("article", { name, exact: true })).toBeVisible();
}
const score = (page: Page) =>
  page.getByLabel("Daily progress", { exact: true });

test("tracks real local counts, corrections and reloads without server mutations", async ({
  page,
}) => {
  const mutations: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD"].includes(request.method()))
      mutations.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Start tracking today" }).click();
  await page
    .getByLabel("Your timezone", { exact: true })
    .fill("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
  await add(page, "Read", 10);
  await page
    .getByRole("button", { name: "Increase Read", exact: true })
    .click();
  await expect(score(page)).toHaveText("10.00%");
  await add(page, "Move");
  await page.getByRole("checkbox", { name: "Mark Move complete" }).check();
  await expect(score(page)).toHaveText("55.00%");
  await page.reload();
  await expect(score(page)).toHaveText("55.00%");
  await page
    .getByRole("button", { name: "Decrease Read", exact: true })
    .click();
  await page.getByRole("checkbox", { name: "Mark Move complete" }).uncheck();
  await expect(score(page)).toHaveText("0.00%");
  expect(mutations).toEqual([]);
});

test("next-day targets, archive gaps and restore retain earlier fractions", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await add(page, "Water", 3);
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();
  await expect(score(page)).toHaveText("66.67%");
  await page.getByRole("button", { name: "Edit Water", exact: true }).click();
  await page.getByLabel("Daily target", { exact: true }).fill("6");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(score(page)).toHaveText("66.67%");
  await expect(
    page.getByText("Tomorrow: 6 pages", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-22T18:00:00Z"));
  await page.clock.fastForward(15_001);
  await expect(page.getByLabel("Tracking date", { exact: true })).toHaveValue(
    "2026-12-22",
  );
  await expect(score(page)).toHaveText("0.00%");
  await page.getByLabel("Tracking date", { exact: true }).fill("2026-12-21");
  await expect(score(page)).toHaveText("66.67%");
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();
  await expect(score(page)).toHaveText("16.67%");
  await page
    .getByRole("button", { name: "Archive Water", exact: true })
    .click();
  await expect(
    page.getByText("Archives tomorrow", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-23T18:00:00Z"));
  await page.clock.fastForward(15_001);
  await expect(score(page)).toHaveText("—");
  await page.getByText("Archived habits (1)", { exact: true }).click();
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(
    page.getByText("Restores tomorrow", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-24T18:00:00Z"));
  await page.clock.fastForward(15_001);
  await expect(score(page)).toHaveText("0.00%");
  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Wed, Dec 23, 2026 Untracked/ }),
  ).toBeVisible();
});

test("downloads and previews a backup before explicitly replacing local data", async ({
  page,
}) => {
  await setup(page);
  await add(page, "Move");
  await page.getByRole("checkbox", { name: "Mark Move complete" }).check();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  const saved = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  const file = await (await saved).path();
  expect(file).not.toBeNull();
  const backup = JSON.parse(await readFile(file!, "utf8"));
  expect(backup.progress[0].count).toBe(1);
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await page.getByRole("checkbox", { name: "Mark Move complete" }).uncheck();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await page
    .getByLabel("Restore a habiting backup", { exact: false })
    .setInputFiles(file!);
  await expect(
    page.getByRole("heading", { name: "Replace local data?" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Replace local data", exact: true })
    .click();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Mark Move complete" }),
  ).toBeChecked();
  await page.getByRole("tab", { name: "Profile", exact: true }).click();
  await page
    .getByLabel("Restore a habiting backup", { exact: false })
    .setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"version":99}'),
    });
  await expect(
    page.getByRole("alert").filter({ hasText: "saved data has not changed" }),
  ).toContainText("saved data has not changed");
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Mark Move complete" }),
  ).toBeChecked();
});

test("serializes counter writes across two tabs", async ({ page, context }) => {
  await setup(page);
  await add(page, "Read", 3);
  const other = await context.newPage();
  await other.goto("/habits");
  await expect(score(other)).toHaveText("0.00%");
  await Promise.all([
    page.getByRole("button", { name: "Increase Read", exact: true }).click(),
    other.getByRole("button", { name: "Increase Read", exact: true }).click(),
  ]);
  await expect(score(page)).toHaveText("66.67%");
  await expect(score(other)).toHaveText("66.67%");
});

test("preserves corrupt data and offers recovery instead of resetting it", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("habiting.local-tracker.v1", "corrupt synthetic data"),
  );
  await page.goto("/habits");
  await expect(
    page.getByRole("heading", { name: "Your saved data needs attention." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download recovery copy" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("habiting.local-tracker.v1"),
    ),
  ).toBe("corrupt synthetic data");
});

test("reports failed writes without showing unsaved progress as saved", async ({
  page,
}) => {
  await setup(page);
  await add(page, "Read", 3);
  await add(page, "Move");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "habiting.local-tracker.v1")
        throw new DOMException("Synthetic quota failure", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page
    .getByRole("button", { name: "Increase Read", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "could not be saved" }),
  ).toContainText("could not be saved");
  await expect(score(page)).toHaveText("0.00%");
  const checkbox = page.getByRole("checkbox", { name: "Mark Move complete" });
  await checkbox.check();
  await expect(checkbox).not.toBeChecked();
  await expect(score(page)).toHaveText("0.00%");
  await page.reload();
  await expect(score(page)).toHaveText("0.00%");
});

for (const width of [320, 390, 1440]) {
  for (const theme of ["light", "dark"] as const) {
    test(`local tracker ${width}px ${theme}: accessible controls and sections`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await setup(page);
      await add(
        page,
        "Read a few pages of a book that brings a little calm to the day",
        10,
      );
      await add(page, "Move");
      await page.getByRole("checkbox", { name: "Mark Move complete" }).check();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `test-results/local-tracker-${width}-${theme}.png`,
        fullPage: true,
      });
      await page.getByRole("tab", { name: "Progress", exact: true }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Profile", exact: true }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Habits", exact: true }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(
        page.getByRole("tab", { name: "Progress", exact: true }),
      ).toHaveAttribute("aria-selected", "true");
    });
  }
}
