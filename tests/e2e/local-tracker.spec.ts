import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { cloudFixture } from "../fixtures/cloud";
import { habitAction } from "../fixtures/habit-menu";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

async function setup(page: Page) {
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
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
    await page.getByLabel("Tracking", { exact: true }).click();
    await page.getByRole("option", { name: "Counter" }).click();
    await page.getByLabel("Daily target", { exact: true }).fill(String(target));
    await page.getByLabel("Unit (optional)", { exact: true }).fill("pages");
  }
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  await expect(page.getByRole("article", { name, exact: true })).toBeVisible();
}
const score = (page: Page) =>
  page.getByLabel("Daily progress", { exact: true });

test("tracks counts, corrections and reloads through the cloud transport", async ({
  page,
}) => {
  const mutations: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD"].includes(request.method()))
      mutations.push(request.url());
  });
  await page.goto("/home");
  await page.getByRole("link", { name: "Open your habits" }).click();
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
  await add(page, "Read", 10);
  await expect(score(page)).toHaveText("—");
  await expect(page.getByRole("article", { name: "Read" })).toContainText(
    "Starts when you first log it",
  );
  await page
    .getByRole("button", { name: "Increase Read", exact: true })
    .click();
  await expect(score(page)).toHaveText("10.00%");
  await expect(page.getByRole("article", { name: "Read" })).not.toContainText(
    "Starts when you first log it",
  );
  await add(page, "Move");
  await page.getByRole("checkbox", { name: "Mark Move complete" }).check();
  await expect(score(page)).toHaveText("55.00%");
  await page.reload();
  await expect(score(page)).toHaveText("55.00%");
  await page
    .getByRole("button", { name: "Decrease Read", exact: true })
    .click();
  await page.getByRole("checkbox", { name: "Mark Move complete" }).uncheck();
  await expect(score(page)).toHaveText("—");
  expect(mutations.length).toBeGreaterThan(0);
  expect(mutations.every((url) => url.endsWith("/api/tracker"))).toBe(true);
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
  await habitAction(page, "Water", "Edit");
  await page.getByLabel("Daily target", { exact: true }).fill("6");
  await page.getByRole("radio", { name: "Tomorrow", exact: true }).check();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(score(page)).toHaveText("66.67%");
  await expect(
    page.getByText("Tomorrow: 6 pages", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-22T18:00:00Z"));
  // The mock server's clock is the page clock, so a refresh already in flight
  // when the clock jumps can answer with yesterday's time; the next periodic
  // refresh corrects it.
  await expect(async () => {
    await page.clock.fastForward(15_001);
    await expect(page.getByLabel("Tracking date", { exact: true })).toHaveValue(
      "2026-12-22",
      { timeout: 1000 },
    );
  }).toPass();
  await expect(score(page)).toHaveText("0.00%");
  await page.getByLabel("Tracking date", { exact: true }).fill("2026-12-21");
  await expect(score(page)).toHaveText("66.67%");
  await page.getByRole("button", { name: "Today", exact: true }).click();
  // Already on today: no Today button.
  await expect(
    page.getByRole("button", { name: "Today", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();
  await expect(score(page)).toHaveText("16.67%");
  // Default: Delete takes effect tomorrow, no prompt.
  await habitAction(page, "Water", "Delete");
  await expect(
    page.getByText("Deletes tomorrow", { exact: true }),
  ).toBeVisible();
  const toast = page.getByRole("status").filter({ hasText: "deleted" });
  await expect(toast).toContainText("“Water” will be deleted tomorrow.");
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByText("Deletes tomorrow", { exact: true })).toHaveCount(
    0,
  );
  await habitAction(page, "Water", "Delete");
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(toast).toHaveCount(0);
  await page.clock.setSystemTime(new Date("2026-12-23T18:00:00Z"));
  await page.clock.fastForward(15_001);
  await expect(score(page)).toHaveText("—");
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Restore Water", exact: true })
    .click();
  await expect(
    page.getByText("Restores tomorrow", { exact: true }),
  ).toBeVisible();
  await page.clock.setSystemTime(new Date("2026-12-24T18:00:00Z"));
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(async () => {
    await page.clock.fastForward(15_001);
    await expect(page.getByLabel("Tracking date", { exact: true })).toHaveValue(
      "2026-12-24",
      { timeout: 1000 },
    );
  }).toPass();
  await expect(score(page)).toHaveText("0.00%");
  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Wednesday, December 23: no habits tracked",
    }),
  ).toBeVisible();
});

test("downloads and previews a backup before explicitly replacing cloud history", async ({
  page,
}) => {
  await setup(page);
  await add(page, "Move");
  await page.getByRole("checkbox", { name: "Mark Move complete" }).check();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Backup & restore", exact: true })
    .click();
  const saved = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  const file = await (await saved).path();
  expect(file).not.toBeNull();
  const text = await readFile(file!, "utf8");
  // Indented for reading in an editor, and still restorable below.
  expect(text.startsWith('{\n  "format": "habiting-local",\n')).toBe(true);
  const backup = JSON.parse(text);
  expect(backup.progress[0].count).toBe(1);
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await page.getByRole("checkbox", { name: "Mark Move complete" }).uncheck();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Backup & restore", exact: true })
    .click();
  await page
    .getByLabel("Restore a habiting backup", { exact: false })
    .setInputFiles(file!);
  await expect(
    page.getByRole("heading", { name: "Replace your cloud history?" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Replace cloud history", exact: true })
    .click();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Mark Move complete" }),
  ).toBeChecked();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Backup & restore", exact: true })
    .click();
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
  await expect(score(other)).toHaveText("—");
  await Promise.all([
    page.getByRole("button", { name: "Increase Read", exact: true }).click(),
    other.getByRole("button", { name: "Increase Read", exact: true }).click(),
  ]);
  await expect(score(page)).toHaveText("66.67%");
  await expect(score(other)).toHaveText("66.67%");
});

test("preserves a corrupt browser archive without uploading or resetting it", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("habiting.local-tracker.v1", "corrupt synthetic data"),
  );
  await page.goto("/habits");
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Import browser history to my account" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("habiting.local-tracker.v1"),
    ),
  ).toBe("corrupt synthetic data");
});

test("confirms a lost-response retry without incrementing twice", async ({
  page,
  context,
}) => {
  const cloud = cloudFixture();
  await cloud.attach(context);
  await setup(page);
  await add(page, "Read", 3);
  cloud.loseResponse();
  await page
    .getByRole("button", { name: "Increase Read", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "could not be confirmed" }),
  ).toContainText("could not be confirmed");
  await expect(
    page.getByRole("button", { name: "Increase Read", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Retry last change", exact: true })
    .click();
  await expect(score(page)).toHaveText("33.33%");
  expect(cloud.state()!.progress[0].count).toBe(1);
});

for (const width of [320, 390, 1440]) {
  for (const theme of ["light", "dark"] as const) {
    test(`cloud tracker ${width}px ${theme}: accessible controls and sections`, async ({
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
      await expect(page.getByRole("table")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Settings", exact: true }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Quit", exact: true }).click();
      await page.getByRole("button", { name: "New quit", exact: true }).click();
      await page
        .getByLabel("What are you quitting?")
        .fill("Late-night scrolling");
      await page.getByRole("button", { name: "Start quitting" }).click();
      await expect(
        page.getByRole("article", { name: "Late-night scrolling" }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Progress", exact: true }).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("tab", { name: "Habits", exact: true }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(
        page.getByRole("tab", { name: "Quit", exact: true }),
      ).toHaveAttribute("aria-selected", "true");
    });
  }
}

test("a checkbox can become a counter from today, keeping today's check as 1", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Water");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  await page.getByRole("checkbox", { name: "Mark Water complete" }).check();
  await expect(score(page)).toHaveText("100.00%");

  await habitAction(page, "Water", "Edit");
  // No timing question until the goal itself changes.
  await expect(
    page.getByRole("group", { name: "Start this change" }),
  ).toHaveCount(0);
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Counter" }).click();
  await page.getByLabel("Daily target", { exact: true }).fill("3");
  const timing = page.getByRole("group", { name: "Start this change" });
  await expect(timing.getByRole("radio", { name: "Today" })).toBeChecked();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();

  await expect(
    page.getByRole("button", { name: "Increase Water", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("article", { name: "Water" })).toContainText(
    "1 / 3",
  );
  await expect(score(page)).toHaveText("33.33%");
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();
  await expect(score(page)).toHaveText("66.67%");
  await page.reload();
  await expect(score(page)).toHaveText("66.67%");
});

test("delete timing is a setting: right away with a prompt, or ask each time", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await add(page, "Water", 3);
  await add(page, "Read", 10);
  await page
    .getByRole("button", { name: "Increase Water", exact: true })
    .click();

  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  const settingsNav = page.getByRole("navigation", {
    name: "Settings categories",
  });
  await settingsNav
    .getByRole("button", { name: "Habits", exact: true })
    .click();
  await expect(
    page.getByRole("radio", { name: /From tomorrow/ }),
  ).toBeChecked();
  await settingsNav
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  await expect(page.getByText("No deleted habits.")).toBeVisible();
  await settingsNav
    .getByRole("button", { name: "Habits", exact: true })
    .click();
  await page.getByRole("radio", { name: /Right away/ }).check();
  await expect(page.getByRole("radio", { name: /Right away/ })).toBeChecked();

  // Right away: a confirm prompt, then gone from today with its progress.
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await habitAction(page, "Water", "Delete");
  const prompt = page.getByRole("dialog", { name: "Delete “Water”?" });
  await expect(prompt).toContainText("discards today’s progress");
  await expect(
    prompt.getByRole("button", { name: "Delete from tomorrow" }),
  ).toHaveCount(0);
  await prompt.getByRole("button", { name: "Delete now" }).click();
  const deletedToast = page.getByRole("status").filter({ hasText: "Deleted" });
  await expect(deletedToast).toContainText("Deleted “Water”.");
  await deletedToast
    .getByRole("button", { name: "Restore in Settings" })
    .click();
  await expect(
    page.getByRole("tab", { name: "Settings", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("heading", { name: "Deleted items" }),
  ).toBeVisible();
  await expect(deletedToast).toHaveCount(0);
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(page.getByRole("article", { name: "Water" })).toHaveCount(0);
  await expect(score(page)).toHaveText("—");
  await page.reload();
  await expect(page.getByRole("article", { name: "Water" })).toHaveCount(0);

  // Restore right away from Settings.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await settingsNav
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Restore Water", exact: true })
    .click();
  await expect(page.getByText("No deleted habits.")).toBeVisible();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(page.getByRole("article", { name: "Water" })).toBeVisible();

  // Ask each time: the prompt offers both, and Cancel keeps the habit.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await settingsNav
    .getByRole("button", { name: "Habits", exact: true })
    .click();
  await page.getByRole("radio", { name: /Ask me each time/ }).check();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await habitAction(page, "Read", "Delete");
  const ask = page.getByRole("dialog", { name: "Delete “Read”?" });
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(ask).toHaveCount(0);
  await habitAction(page, "Read", "Delete");
  await ask.getByRole("button", { name: "Delete from tomorrow" }).click();
  await expect(
    page.getByText("Deletes tomorrow", { exact: true }),
  ).toBeVisible();
  await habitAction(page, "Read", "Cancel delete");
  await expect(page.getByText("Deletes tomorrow", { exact: true })).toHaveCount(
    0,
  );
});

test("Settings shows when tracking started and a live stopwatch", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await expect(
    page.getByText(/Tracking since December 2[01], 2026/),
  ).toBeVisible();
  const timer = page.getByRole("timer", { name: "Time tracking" });
  await expect(timer).toHaveText(/^\d+s$/);
  await page.clock.fastForward("01:05:00");
  await expect(timer).toHaveText(/^1h 5m \d+s$/);
  const logoutBtn = page.getByRole("button", { name: "Log out…" });
  await logoutBtn.click();
  const logout = page.getByRole("dialog", { name: "Log out of habiting?" });
  await expect(logout.getByRole("button", { name: "Sign out" })).toBeVisible();
  await logout.getByRole("button", { name: "Cancel" }).click();
  await expect(logout).toHaveCount(0);
});

test("the danger zone confirms before logging out or deleting all habits", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await add(page, "Water", 3);
  await add(page, "Read", 10);
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Danger zone", exact: true })
    .click();
  const zone = page.getByRole("region", { name: "Danger zone" });

  // Log out opens a pop-up; Cancel and Escape both close it.
  await zone.getByRole("button", { name: "Log out…" }).click();
  const logout = page.getByRole("dialog", { name: "Log out of habiting?" });
  await expect(logout.getByRole("button", { name: "Sign out" })).toBeVisible();
  await logout.getByRole("button", { name: "Cancel" }).click();
  await expect(logout).toHaveCount(0);
  await zone.getByRole("button", { name: "Log out…" }).click();
  await expect(logout).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(logout).toHaveCount(0);
  await expect(zone.getByRole("button", { name: "Log out…" })).toBeFocused();

  // Delete all habits only works after typing DELETE exactly.
  await zone.getByRole("button", { name: "Delete all habits…" }).click();
  const confirm = page.getByRole("dialog", { name: "Delete all habits?" });
  await expect(confirm).toContainText("all 2 habits");
  const go = confirm.getByRole("button", { name: "Delete all habits" });
  await expect(go).toBeDisabled();
  await confirm.getByLabel("Type DELETE to confirm").fill("delete");
  await expect(go).toBeDisabled();
  await confirm.getByLabel("Type DELETE to confirm").fill("DELETE");
  await go.click();
  await expect(confirm).toHaveCount(0);
  await expect(
    zone.getByRole("button", { name: "Delete all habits…" }),
  ).toBeDisabled();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(score(page)).toHaveText("—");
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(0);
  // The account itself, and its timezone, remain.
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
});

test("the progress calendar shows a ring per day and opens a day", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await add(page, "Read", 3);
  await page
    .getByRole("button", { name: "Increase Read", exact: true })
    .click();
  await expect(score(page)).toHaveText("33.33%");
  await page.clock.setSystemTime(new Date("2026-12-23T18:00:00Z"));
  await page.clock.fastForward(15_001);

  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "December 2026" }),
  ).toBeVisible();
  const calendar = page.getByRole("table", {
    name: "Daily scores for December 2026",
  });
  // Partial, zero and untracked days stay distinct; future days are not buttons.
  await expect(
    calendar.getByRole("button", {
      name: "Monday, December 21: 33.33%, 0 of 1 complete",
    }),
  ).toBeVisible();
  await expect(
    calendar.getByRole("button", {
      name: "Tuesday, December 22: 0.00%, 0 of 1 complete",
    }),
  ).toBeVisible();
  await expect(
    calendar.getByRole("button", {
      name: /Sunday, December 20/,
    }),
  ).toHaveCount(0);
  await expect(
    calendar.getByRole("button", { name: /^Today, Wednesday, December 23/ }),
  ).toHaveAttribute("aria-current", "date");
  await expect(
    calendar.getByRole("button", { name: /December 24/ }),
  ).toHaveCount(0);
  await expect(page.getByText("11.11%", { exact: true })).toBeVisible();

  // Tracking started this month, so there is nowhere to page to.
  await expect(
    page.getByRole("button", { name: "Previous month" }),
  ).toBeDisabled();
  await expect(page.getByRole("button", { name: "Next month" })).toBeDisabled();

  await calendar.getByRole("button", { name: /Monday, December 21/ }).click();
  await page.getByRole("button", { name: "Open habits" }).click();
  await expect(
    page.getByRole("tab", { name: "Habits", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Tracking date", { exact: true })).toHaveValue(
    "2026-12-21",
  );
  await expect(score(page)).toHaveText("33.33%");
});

test("the old account page opens Settings, which has the account details", async ({
  page,
}) => {
  await setup(page);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/habits\?tab=settings$/);
  await expect(
    page.getByRole("tab", { name: "Settings", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  const account = page
    .getByRole("tabpanel")
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Your account" }) });
  await expect(account).toContainText(
    "Signed in with Google as synthetic@example.test.",
  );
  await expect(
    page.getByRole("link", { name: "Manage your account" }),
  ).toHaveCount(0);
});

test("deleted habits can be removed forever, one or all, after a warning", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  for (const name of ["Water", "Read", "Walk", "Stretch"])
    await add(page, name);
  await page.getByRole("checkbox", { name: "Mark Water complete" }).check();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  const settingsNav = page.getByRole("navigation", {
    name: "Settings categories",
  });
  await settingsNav
    .getByRole("button", { name: "Habits", exact: true })
    .click();
  await page.getByRole("radio", { name: /Right away/ }).check();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  for (const name of ["Water", "Read", "Walk"]) {
    await habitAction(page, name, "Delete");
    await page
      .getByRole("dialog", { name: `Delete “${name}”?` })
      .getByRole("button", { name: "Delete now" })
      .click();
    await expect(page.getByRole("article", { name })).toHaveCount(0);
  }
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await settingsNav
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  const deleted = page.getByRole("region", { name: "Deleted habits" });

  // One habit: a warning first; Cancel keeps it.
  await deleted.getByRole("button", { name: "Delete Water forever" }).click();
  const one = page.getByRole("dialog", { name: "Delete “Water” forever?" });
  await expect(one).toContainText("cannot be undone");
  await one.getByRole("button", { name: "Cancel" }).click();
  await expect(one).toHaveCount(0);
  await expect(deleted).toContainText("Water");
  await deleted.getByRole("button", { name: "Delete Water forever" }).click();
  await one.getByRole("button", { name: "Delete forever" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "forever" }),
  ).toContainText("“Water” was deleted forever.");
  await expect(
    page.getByRole("button", { name: "Restore in Settings" }),
  ).toHaveCount(0);
  await expect(deleted).not.toContainText("Water");

  // All of them at once.
  await deleted.getByRole("button", { name: "Delete all forever…" }).click();
  const all = page.getByRole("dialog", { name: "Delete 2 habits forever?" });
  await all.getByRole("button", { name: "Delete all forever" }).click();
  await expect(deleted).toContainText("No deleted habits.");
  await page.reload();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await settingsNav
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Deleted habits" }),
  ).toContainText("No deleted habits.");
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
});

test("edit and delete live in a keyboard-friendly ⋯ menu", async ({ page }) => {
  await setup(page);
  await add(page, "Water");
  const trigger = page.getByRole("button", {
    name: "More actions for Water",
    exact: true,
  });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Actions for Water" });
  await expect(menu.getByRole("menuitem")).toHaveText([
    "Edit",
    "Move to folder…",
    "Hidden Habits",
    "Delete",
  ]);
  await expect(menu.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toBeFocused();
  // Clicking elsewhere closes it too.
  await trigger.click();
  await expect(menu).toBeVisible();
  await page.getByRole("heading", { name: "Habits" }).click();
  await expect(menu).toHaveCount(0);
  // Choosing Edit opens the editor.
  await habitAction(page, "Water", "Edit");
  await expect(page.getByLabel("Habit name", { exact: true })).toHaveValue(
    "Water",
  );
  await page
    .getByRole("dialog", { name: "Edit habit", exact: true })
    .evaluate(async (dialog) => {
      await Promise.all(
        dialog.getAnimations().map((animation) => animation.finished),
      );
    });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("completed habit ⋯ menu is not clipped at the bottom of the list", async ({
  page,
}) => {
  await setup(page);
  await add(page, "Walk");
  await add(page, "Retainers");
  await page.getByRole("checkbox", { name: "Mark Retainers complete" }).check();
  await page
    .getByRole("button", { name: "More actions for Retainers", exact: true })
    .click();
  const menu = page.getByRole("menu", { name: "Actions for Retainers" });
  await expect(menu).toBeVisible();
  const clipped = await menu.evaluate((node) => {
    const issues: string[] = [];
    const items = [...node.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    for (const item of items) {
      const r = item.getBoundingClientRect();
      let parent = node.parentElement;
      while (parent && parent !== document.body) {
        const s = getComputedStyle(parent);
        if (s.overflowY !== "visible" && s.overflowY !== "clip") {
          const pr = parent.getBoundingClientRect();
          if (r.bottom > pr.bottom + 1 || r.top < pr.top - 1) {
            issues.push(`${item.textContent} clipped by ${parent.className}`);
          }
        }
        parent = parent.parentElement;
      }
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      if (!hit || !item.contains(hit)) {
        issues.push(`${item.textContent} covered by ${hit?.tagName}`);
      }
    }
    return issues;
  });
  expect(clipped).toEqual([]);
  await expect(menu.getByRole("menuitem", { name: "Delete" })).toBeVisible();
});

test("searches habits by name", async ({ page }) => {
  await setup(page);
  await add(page, "Walking");
  const search = page.getByRole("searchbox", { name: "Search habits" });
  await search.fill("  ALK ");
  const card = page.getByRole("article", { name: "Walking" });
  await expect(card).toBeVisible();
  await search.fill("zzz");
  await expect(card).toHaveCount(0);
  await expect(page.getByText("No matching habits.")).toBeVisible();
  await search.clear();
  await expect(card).toBeVisible();
});

test("independent PINs protect hidden cards", async ({ page }) => {
  await setup(page);
  await add(page, "Private reading", 5);
  await habitAction(page, "Private reading", "Hidden Habits");
  await page.getByRole("tab", { name: "Settings" }).click();
  const settingsNav = page.getByRole("navigation", {
    name: "Settings categories",
  });
  await settingsNav
    .getByRole("button", { name: "PIN & lock", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  for (const [name, pin] of [
    ["App PIN", "1234"],
    ["Hidden items PIN", "5678"],
  ]) {
    await page
      .getByRole("region", { name, exact: true })
      .getByText("Set 4-digit PIN")
      .click();
    await dialog.getByLabel("Enter a new 4-digit PIN").fill(pin);
    await expect(dialog.getByText("Confirm your new PIN")).toBeVisible();
    for (const digit of pin)
      await dialog.getByRole("button", { name: digit, exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }
  await settingsNav
    .getByRole("button", { name: "Hidden items", exact: true })
    .click();
  await page.getByText("Unlock Hidden Habits", { exact: true }).click();
  await dialog.getByLabel("Enter your hidden items PIN").fill("1234");
  await expect(dialog.getByRole("alert")).toBeVisible();
  for (const digit of "5678")
    await dialog.getByRole("button", { name: digit, exact: true }).click();
  await expect(dialog).toHaveCount(0);
  const card = page.getByRole("article", { name: "Private reading" });
  await expect(card).toContainText("0 / 5 pages");
  await card.getByRole("button", { name: "Increase Private reading" }).click();
  await expect(card).toContainText("1 / 5 pages");
  await expect(
    page.getByLabel("Tracking date for hidden habits", { exact: true }),
  ).toBeVisible();
  await habitAction(page, "Private reading", "Edit");
  await expect(page.getByRole("dialog", { name: "Edit habit" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("Lock Hidden Habits", { exact: true }).click();
  await expect(card).toHaveCount(0);
});
test("keyboard search covers all tabs without exposing hidden names", async ({
  page,
}) => {
  await setup(page);
  await add(page, "Private jogging");
  await habitAction(page, "Private jogging", "Hidden Habits");
  await add(page, "Read books");
  await page.getByRole("heading", { name: "Habits", exact: true }).click();
  await page.keyboard.press("/");
  const local = page.getByRole("searchbox", { name: "Search habits" });
  await expect(local).toBeFocused();
  await page.keyboard.type("read/");
  await expect(local).toHaveValue("read/");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search all" });
  const global = dialog.getByRole("searchbox");
  await expect(global).toBeFocused();
  await global.fill("jogging");
  await expect(dialog).toContainText("No matches");
  await global.fill("appearance");
  await global.press("ArrowDown");
  await expect(
    dialog.getByRole("button", { name: /Appearance/ }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your account" })).toHaveCount(
    0,
  );
  await page.getByRole("heading", { name: "Settings" }).click();
  await page.keyboard.press("/");
  const settings = page.getByRole("searchbox", { name: "Search settings" });
  await expect(settings).toBeFocused();
  await settings.fill("timezone");
  await expect(page.getByRole("heading", { name: "Timezone" })).toBeVisible();
  await page.keyboard.press("Meta+k");
  await global.fill("read books");
  await global.press("Enter");
  await expect(local).toHaveValue("Read books");
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await page.keyboard.press("/");
  await expect(
    page.getByRole("searchbox", { name: "Search quits" }),
  ).toBeFocused();
});

test("shows keycap hints and opens keyboard shortcuts with Ctrl+/", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await setup(page);
  const searchAllBtn = page.getByRole("button", {
    name: "Search all",
    exact: true,
  });
  const habitsTab = page.getByRole("tab", { name: "Habits", exact: true });
  await expect(searchAllBtn).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Shortcuts", exact: true }),
  ).toHaveCount(0);
  const [searchAllBox, habitsBox] = await Promise.all([
    searchAllBtn.boundingBox(),
    habitsTab.boundingBox(),
  ]);
  expect(searchAllBox!.y + searchAllBox!.height).toBeLessThanOrEqual(
    habitsBox!.y,
  );

  const local = page.getByRole("searchbox", { name: "Search habits" });
  const dateInput = page.getByLabel("Tracking date", { exact: true });
  const summary = page.getByRole("region", { name: "Daily summary" });
  const [dateBox, searchBox, summaryBox] = await Promise.all([
    dateInput.boundingBox(),
    local.boundingBox(),
    summary.boundingBox(),
  ]);
  expect(Math.abs(searchBox!.y - dateBox!.y)).toBeLessThanOrEqual(2);
  expect(searchBox!.x).toBeGreaterThan(dateBox!.x + dateBox!.width);
  expect(searchBox!.y + searchBox!.height).toBeLessThan(summaryBox!.y);
  await expect(page.locator('[role="tabpanel"] kbd')).toHaveText("/");
  await page
    .locator('[role="tabpanel"] button[title="Press / to search"]')
    .click();
  await expect(local).toBeFocused();
  await local.fill("walk");
  await expect(page.locator('[role="tabpanel"] kbd')).toHaveCount(0);
  await local.clear();

  // ⌘+F / Ctrl+F also focuses and selects the current tab's search bar.
  await local.fill("walk");
  await dateInput.focus();
  await page.keyboard.press("Meta+f");
  await expect(local).toBeFocused();
  await page.keyboard.type("water");
  await expect(local).toHaveValue("water");
  await dateInput.focus();
  await page.keyboard.press("Control+f");
  await expect(local).toBeFocused();
  await local.clear();

  await page.keyboard.press("Control+/");
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Focus search in current tab");
  await expect(dialog).toContainText("Search all habits, quits, and settings");
  await expect(dialog).toContainText("Show keyboard shortcuts");
  await expect(dialog).toContainText("Switch between main tabs");
  await expect(dialog).toContainText("Close dialog or menu");
  await page.waitForTimeout(250);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.keyboard.press("Control+/");
  await expect(dialog).toHaveCount(0);

  await page.keyboard.press("Meta+/");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test.describe("dated changelog", () => {
  test.use({ timezoneId: "America/Chicago" });
  test("groups both fall-back hours on one date and filters by keyword", async ({
    page,
  }) => {
    await page.route("**/api/changelog", (route) =>
      route.fulfill({
        json: {
          branch: "dev",
          commits: [
            "2026-11-01T04:59:00Z",
            ...Array.from(
              { length: 6 },
              (_, i) => "2026-11-01T0" + ((i % 2) + 6) + ":30:00Z",
            ),
          ].map((date, i) => ({
            date,
            sha: "abc000" + i,
            url: "https://github.com/",
            message: (i === 0 ? "Backup " : "Change ") + i,
          })),
        },
      }),
    );
    await setup(page);
    await page.getByRole("tab", { name: "Settings" }).click();
    await page
      .getByRole("navigation", { name: "Settings categories" })
      .getByRole("button", { name: "Changelog", exact: true })
      .click();
    const open = page.getByRole("button", { name: "View changelog" });
    await open.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("November 1, 2026");
    await expect(dialog.getByRole("searchbox")).not.toBeFocused();
    await expect(dialog.getByRole("listitem")).toHaveCount(6);
    const newer = dialog.getByRole("button", { name: "Newer updates" });
    await expect(newer).toBeDisabled();
    const height = await dialog.evaluate((el) => el.clientHeight);
    const older = dialog.getByRole("button", { name: "Older updates" });
    await older.click();
    await expect(dialog).toContainText("October 31, 2026");
    await expect(dialog.getByRole("listitem")).toHaveCount(1);
    expect(await dialog.evaluate((el) => el.clientHeight)).toBe(height);
    await expect(older).toBeDisabled();
    await newer.click();
    const search = dialog.getByRole("searchbox");
    await search.fill(" BACKup ");
    await expect(dialog).toContainText("October 31, 2026");
    await expect(newer).toBeDisabled();
    await expect(older).toBeDisabled();
    await search.fill("missing");
    await expect(dialog.getByRole("status")).toHaveText("No matching changes.");
    await search.clear();
    await expect(dialog).toContainText("Date 1 of 2");
    await older.click();
    await page.keyboard.press("Escape");
    await open.click();
    await expect(dialog).toContainText("November 1, 2026");
    await expect(dialog.getByRole("searchbox")).not.toBeFocused();
  });
  test("pages through the offline notes", async ({ page }) => {
    await page.route("**/api/changelog", (route) => route.abort());
    await setup(page);
    await page.getByRole("tab", { name: "Settings" }).click();
    await page
      .getByRole("navigation", { name: "Settings categories" })
      .getByRole("button", { name: "Changelog", exact: true })
      .click();
    await page.getByRole("button", { name: "View changelog" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Dec 24, 2026");
    await dialog.getByRole("button", { name: "Older updates" }).click();
    await expect(dialog).toContainText("Dec 23, 2026");
  });
});

test("PIN keypad handles corrections, mismatches, changes and removal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await setup(page);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "PIN & lock", exact: true })
    .click();
  const app = page.getByRole("region", { name: "App PIN", exact: true });
  const dialog = page.getByRole("dialog");
  await app.getByText("Set 4-digit PIN").click();
  const field = dialog.getByLabel("Enter a new 4-digit PIN");
  await expect(field).toBeFocused();
  await expect(field.locator("..")).toHaveCSS("outline-style", "none");
  await dialog.getByRole("button", { name: "9", exact: true }).click();
  await dialog.getByRole("button", { name: "Delete last digit" }).click();
  await page.keyboard.type("1234");
  await expect(dialog.getByText("Confirm your new PIN")).toBeVisible();
  await page.keyboard.type("1235");
  await expect(dialog.getByRole("alert")).toContainText("didn’t match");
  await dialog.getByLabel("Enter a new 4-digit PIN").fill("1234");
  await dialog.getByLabel("Confirm your new PIN").fill("1234");
  await app.getByText("Change PIN").click();
  await dialog.getByLabel("Enter your current PIN").fill("9999");
  await expect(dialog.getByRole("alert")).toContainText("Incorrect");
  await dialog.getByLabel("Enter your current PIN").fill("1234");
  await dialog.getByLabel("Enter a new 4-digit PIN").fill("5678");
  await dialog.getByLabel("Confirm your new PIN").fill("5678");
  await expect(dialog).toHaveCount(0);
  await app.getByText("Remove PIN").click();
  await dialog.getByLabel("Enter your current PIN").fill("5678");
  await expect(app.getByText("Set 4-digit PIN")).toBeVisible();
});

test("checklist habits distinguish each named check-in and report what was missed", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Brush teeth");
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Checklist", exact: true }).click();
  await expect(page.getByLabel("Check-in 1", { exact: true })).toHaveValue(
    "Morning",
  );
  await expect(page.getByLabel("Check-in 2", { exact: true })).toHaveValue(
    "Evening",
  );
  await page
    .getByLabel("Reminder time for check-in 1", { exact: true })
    .fill("08:00");
  await page
    .getByLabel("Reminder time for check-in 2", { exact: true })
    .fill("21:00");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  const card = page.getByRole("article", { name: "Brush teeth" });
  await expect(score(page)).toHaveText("—");

  const morning = card.getByRole("checkbox", {
    name: /Mark Brush teeth — Morning/,
  });
  const evening = card.getByRole("checkbox", {
    name: /Mark Brush teeth — Evening/,
  });
  await morning.check();
  await expect(morning).toBeChecked();
  await expect(evening).not.toBeChecked();
  await expect(card).toContainText("1 / 2");
  await expect(score(page)).toHaveText("50.00%");

  // Settings → Notifications lists both scheduled check-in reminders honestly.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Notifications", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Notifications" }),
  ).toContainText("8:00 AM — Brush teeth (Morning) · done today");
  await expect(
    page.getByRole("region", { name: "Notifications" }),
  ).toContainText("9:00 PM — Brush teeth (Evening)");

  // Progress day preview explicitly calls out the missed part ("Evening").
  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  await page.getByRole("button", { name: /Monday, December 21/ }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Brush teeth (1/2 — missed Evening)",
  );
  await page.keyboard.press("Escape");

  // Completing Evening reaches 100% and persists across reload.
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await evening.check();
  await expect(card).toContainText("2 / 2");
  await expect(score(page)).toHaveText("100.00%");
  await page.reload();
  await expect(morning).toBeChecked();
  await expect(evening).toBeChecked();
  await expect(score(page)).toHaveText("100.00%");
});

test("switches Habits between List and Gallery views, syncs with Settings, and opens Stats from card menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setup(page);
  await add(page, "Stretch");
  await add(page, "Drink water", 3);

  const toggle = page.getByRole("group", { name: "Habits view" });
  const listBtn = toggle.getByRole("button", { name: "List", exact: true });
  const galleryBtn = toggle.getByRole("button", {
    name: "Gallery",
    exact: true,
  });
  await expect(listBtn).toHaveAttribute("aria-pressed", "true");

  await galleryBtn.click();
  await expect(galleryBtn).toHaveAttribute("aria-pressed", "true");

  // Reload preserves gallery view.
  await page.reload();
  await expect(galleryBtn).toHaveAttribute("aria-pressed", "true");

  // Actions work directly inside Gallery cards.
  const stretchCard = page.getByRole("article", {
    name: "Stretch",
    exact: true,
  });
  await stretchCard
    .getByRole("button", { name: "Mark Stretch complete" })
    .click();
  await expect(
    stretchCard.getByRole("button", { name: "Mark Stretch incomplete" }),
  ).toBeVisible();

  const waterCard = page.getByRole("article", {
    name: "Drink water",
    exact: true,
  });
  await waterCard.getByRole("button", { name: "Increase Drink water" }).click();
  await expect(waterCard).toContainText("1/3");

  // Three-dots menu includes Stats dialog.
  await waterCard
    .getByRole("button", { name: "Actions for Drink water" })
    .click();
  await page.getByRole("menuitem", { name: "Stats" }).click();
  await expect(
    page.getByRole("dialog", { name: "Stats for Drink water" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  // Synced with Settings → App → Habits → Habit view.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Habits", exact: true })
    .click();
  const viewGroup = page.getByRole("radiogroup", { name: "Habit view" });
  await expect(
    viewGroup.getByRole("radio", { name: "Gallery", exact: true }),
  ).toBeChecked();
  await viewGroup.getByRole("radio", { name: "List", exact: true }).click();

  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(listBtn).toHaveAttribute("aria-pressed", "true");

  // No horizontal overflow on 390px or 320px mobile in Gallery view.
  await galleryBtn.click();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  }
});
