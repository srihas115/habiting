import { expect, test, type Page } from "@playwright/test";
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
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
}
async function addQuit(
  page: Page,
  name: string,
  mode: "Automatically" | "Daily check-in",
  start?: { date: string; time: string },
) {
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  await page.getByLabel("What are you quitting?").fill(name);
  await page.getByRole("radio", { name: mode }).check();
  if (start) {
    await page.getByRole("radio", { name: "Earlier" }).check();
    await page.getByLabel("Start date").fill(start.date);
    await page.getByLabel("Time", { exact: true }).fill(start.time);
  }
  await page.getByRole("button", { name: "Start quitting" }).click();
  await expect(page.getByRole("article", { name })).toBeVisible();
}

test("quit rings match the active theme accent", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await addQuit(page, "Scrolling", "Automatically", {
    date: "2026-12-20",
    time: "09:30",
  });
  const ring = page
    .getByRole("article", { name: "Scrolling" })
    .locator("circle[stroke-dasharray]");
  for (const [theme, palette, accent] of [
    ["dark", "titanium", "rgb(167, 176, 186)"],
    ["light", "ocean", "rgb(50, 105, 199)"],
  ]) {
    await page.evaluate(
      ([theme, palette]) => {
        Object.assign(document.documentElement.dataset, { theme, palette });
      },
      [theme, palette],
    );
    await expect(ring).toHaveCSS("stroke", accent);
  }
});

test("an automatic quit counts up, and starting again keeps the best", async ({
  page,
}) => {
  // 12:00 in Chicago.
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await expect(page.getByText("Something you’d like to stop?")).toBeVisible();
  await addQuit(page, "Vaping", "Automatically", {
    date: "2026-12-10",
    time: "09:30",
  });
  const card = page.getByRole("article", { name: "Vaping" });
  await expect(card.getByText("11 days", { exact: true })).toBeVisible();
  await expect(card.getByRole("timer")).toContainText("11d 2h 30m");
  await expect(card).toContainText("79% completed out of 2 weeks");
  await card.getByRole("button", { name: "Stats for Vaping" }).click();
  await expect(card).toContainText("Best 11 days");
  await expect(card).toContainText("3 milestones earned");

  await page.keyboard.press("Escape");
  // A future start is refused.
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  await page.getByLabel("What are you quitting?").fill("Later");
  await page.getByRole("radio", { name: "Earlier" }).check();
  await page.getByLabel("Start date").fill("2026-12-21");
  await page.getByLabel("Time", { exact: true }).fill("23:00");
  await page.getByRole("button", { name: "Start quitting" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "isn't in the future" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  await card.getByRole("button", { name: "Start again…" }).click();
  const dialog = page.getByRole("dialog", { name: "Start again?" });
  await expect(dialog).toContainText("your best (11 days)");
  await dialog
    .getByRole("button", { name: "i relapsed... lets try again!" })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "new streak" }),
  ).toContainText("A new streak has started.");
  await expect(card.getByText("0 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Stats for Vaping" }).click();
  await expect(page.getByRole("dialog")).toContainText("1 slip day");
  await page.reload();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(card.getByText("0 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Stats for Vaping" }).click();
  await expect(card).toContainText("Best 11 days");
});

test("a daily check-in quit keeps yesterday's streak while today is pending", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await addQuit(page, "Scrolling", "Daily check-in");
  const card = page.getByRole("article", { name: "Scrolling" });
  await expect(card.getByText("0 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "I stayed on track today" }).click();
  await expect(card.getByText("1 day", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Undo today’s check-in" }).click();
  await expect(card.getByText("0 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "I stayed on track today" }).click();

  // Two days later: the 22nd was missed, the 23rd is pending.
  await page.clock.setSystemTime(new Date("2026-12-23T18:00:00Z"));
  await expect(async () => {
    await page.clock.fastForward(15_001);
    await expect(card.getByText("Not checked in yet today")).toBeVisible({
      timeout: 1000,
    });
  }).toPass();
  await expect(card.getByText("0 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Confirm yesterday too" }).click();
  await expect(card.getByText("2 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "I stayed on track today" }).click();
  await expect(card.getByText("3 days", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Stats for Scrolling" }).click();
  await expect(card).toContainText("3 successful days");
});

test("quits can be deleted with undo, restored and removed forever", async ({
  page,
}) => {
  await setup(page);
  await addQuit(page, "Gaming", "Automatically");
  await habitAction(page, "Gaming", "Delete");
  const dialog = page.getByRole("dialog", { name: "Delete “Gaming”?" });
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("article", { name: "Gaming" })).toHaveCount(0);
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("article", { name: "Gaming" })).toBeVisible();

  await habitAction(page, "Gaming", "Delete");
  await dialog.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  const deleted = page.getByRole("region", { name: "Deleted quits" });
  await deleted.getByRole("button", { name: "Restore Gaming" }).click();
  await expect(deleted).toHaveCount(0);
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await habitAction(page, "Gaming", "Delete");
  await dialog.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Deleted items", exact: true })
    .click();
  await deleted.getByRole("button", { name: "Delete Gaming forever" }).click();
  await page
    .getByRole("dialog", { name: "Delete “Gaming” forever?" })
    .getByRole("button", { name: "Delete forever" })
    .click();
  await expect(deleted).toHaveCount(0);
  await page.reload();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("the Progress calendar shows quits as an inner ring", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await addQuit(page, "Vaping", "Automatically", {
    date: "2026-12-19",
    time: "08:00",
  });
  await page.getByRole("tab", { name: "Progress", exact: true }).click();
  const calendar = page.getByRole("table");
  await expect(
    calendar.getByRole("button", {
      name: "First habit or quit, Saturday, December 19: no habits tracked; quits 1 of 1 on track",
    }),
  ).toBeVisible();
  await expect(
    calendar.getByRole("button", {
      name: "Sunday, December 20: no habits tracked; quits 1 of 1 on track",
    }),
  ).toBeVisible();
  await expect(
    calendar.getByRole("button", {
      name: "Today, Monday, December 21: no habits tracked; quits 1 of 1 on track",
    }),
  ).toBeVisible();
  await expect(
    calendar.getByRole("button", {
      name: /Friday, December 18/,
    }),
  ).toHaveCount(0);
  await expect(page.getByText("Quits on track").first()).toBeVisible();
});

test("reduced motion hides the ticking seconds", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await setup(page);
  await addQuit(page, "Vaping", "Automatically", {
    date: "2026-12-20",
    time: "11:00",
  });
  await expect(page.getByRole("timer")).toHaveText("1d 1h 0m");
});

test("switches between List and Gallery view and persists selection", async ({
  page,
}) => {
  await setup(page);
  await addQuit(page, "Soda", "Automatically");
  await addQuit(page, "Sugar", "Daily check-in");

  const viewGroup = page.getByRole("group", { name: "Quits view" });
  const listBtn = viewGroup.getByRole("button", { name: "List", exact: true });
  const galleryBtn = viewGroup.getByRole("button", {
    name: "Gallery",
    exact: true,
  });

  await expect(listBtn).toHaveAttribute("aria-pressed", "true");
  await expect(galleryBtn).toHaveAttribute("aria-pressed", "false");
  const sodaList = page.getByRole("article", { name: "Soda" });
  await expect(sodaList.getByText("Automatic")).toBeVisible();
  await expect(
    sodaList.getByRole("button", { name: "Stats for Soda" }),
  ).toBeVisible();

  await galleryBtn.click();
  await expect(galleryBtn).toHaveAttribute("aria-pressed", "true");
  await expect(listBtn).toHaveAttribute("aria-pressed", "false");

  const sodaCard = page.getByRole("article", { name: "Soda" });
  await expect(sodaCard.getByRole("heading", { name: "Soda" })).toBeVisible();
  await expect(
    sodaCard.getByText(/completed out of|milestone reached/i),
  ).toBeAttached();
  await expect(sodaCard.getByRole("timer")).toBeVisible();
  await expect(
    sodaCard.getByRole("button", { name: "Start again…" }),
  ).toBeVisible();
  await expect(sodaCard.getByText("Automatic")).toHaveCount(0);
  await expect(
    sodaCard.getByRole("button", { name: "Stats for Soda" }),
  ).toHaveCount(0);
  // Open Stats via the three-dots menu in Gallery view.
  await sodaCard
    .getByRole("button", { name: "More actions for Soda", exact: true })
    .click();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-menu.png`,
    });
  }
  await page
    .getByRole("menu", { name: "Actions for Soda" })
    .getByRole("menuitem", { name: "Stats", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Stats for Soda" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "Stats for Soda" }),
  ).toHaveCount(0);

  // Check zero horizontal overflow at both desktop and 320px narrow phone.
  await page.setViewportSize({ width: 1280, height: 800 });
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-desktop.png`,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 320, height: 640 });
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-320.png`,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-390.png`,
    });
  }

  // Persists across reload.
  await page.reload();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Quits view" })
      .getByRole("button", { name: "Gallery", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");

  // Start again opens the restart confirmation dialog in Gallery view.
  await page
    .getByRole("article", { name: "Soda" })
    .getByRole("button", { name: "Start again…" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // Switching back to List restores the full card controls.
  await page
    .getByRole("group", { name: "Quits view" })
    .getByRole("button", { name: "List", exact: true })
    .click();
  await expect(
    page.getByRole("article", { name: "Soda" }).getByText("Automatic"),
  ).toBeVisible();
});

test("configures quit view and progress indicators (ring, border bar, tank fill) in Settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await setup(page);
  const now = new Date();
  const prev = new Date(now.getTime() - 2 * 86_400_000);
  const twoDaysAgo = prev.toISOString().slice(0, 10);
  await addQuit(page, "Soda", "Automatically", {
    date: twoDaysAgo,
    time: "08:00",
  });
  await addQuit(page, "Sugar", "Daily check-in");

  // Open Stats and verify QuitLoop-style statistics cards appear.
  await page.getByRole("button", { name: "Stats for Soda" }).click();
  const stats = page.getByRole("dialog", { name: "Stats for Soda" });
  const statCards = stats.getByLabel("Streak statistics");
  await expect(statCards.getByText("Day you started")).toBeVisible();
  await expect(statCards.getByText("Largest streak")).toBeVisible();
  await expect(statCards.getByText("Smallest streak")).toBeVisible();
  await expect(statCards.getByText("Total relapses")).toBeVisible();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-stats-dialog.png`,
    });
  }
  await page.keyboard.press("Escape");

  // Open Settings -> Quit and check both controls exist and persist.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Quit", exact: true })
    .click();
  const viewGroup = page.getByRole("radiogroup", { name: "Quit view" });
  const indicatorGroup = page.getByRole("radiogroup", {
    name: "Progress indicator",
  });
  await expect(viewGroup.getByRole("radio", { name: "List" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(
    indicatorGroup.getByRole("radio", { name: "Ring" }),
  ).toHaveAttribute("aria-checked", "true");

  // Switch to Gallery + Border bar.
  await viewGroup.getByRole("radio", { name: "Gallery" }).click();
  await indicatorGroup.getByRole("radio", { name: "Border bar" }).click();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/settings-quit.png`,
    });
  }

  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(
    page
      .getByRole("article", { name: "Soda" })
      .locator('[data-indicator="border"]'),
  ).toBeVisible();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-border.png`,
    });
  }

  // Reload preserves both settings.
  await page.reload();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Quits view" })
      .getByRole("button", { name: "Gallery", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .getByRole("article", { name: "Soda" })
      .locator('[data-indicator="border"]'),
  ).toBeVisible();

  // Switch to Tank fill in Settings and inspect Gallery + List.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Quit", exact: true })
    .click();
  await page
    .getByRole("radiogroup", { name: "Progress indicator" })
    .getByRole("radio", { name: "Tank fill" })
    .click();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(
    page
      .getByRole("article", { name: "Soda" })
      .locator('[data-indicator="tank"]'),
  ).toBeVisible();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-gallery-tank.png`,
    });
  }

  await page
    .getByRole("group", { name: "Quits view" })
    .getByRole("button", { name: "List", exact: true })
    .click();
  await expect(
    page
      .getByRole("group", { name: "Quits view" })
      .getByRole("button", { name: "List", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .getByRole("article", { name: "Soda" })
      .locator('[data-indicator="tank"]'),
  ).toBeVisible();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-list-tank.png`,
    });
  }

  // Also check List + Border bar.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Quit", exact: true })
    .click();
  await page
    .getByRole("radiogroup", { name: "Progress indicator" })
    .getByRole("radio", { name: "Border bar" })
    .click();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(
    page
      .getByRole("article", { name: "Soda" })
      .locator('[data-indicator="border"]'),
  ).toBeVisible();
  if (process.env.GALLERY_SHOTS_DIR) {
    await page.screenshot({
      path: `${process.env.GALLERY_SHOTS_DIR}/quit-list-border.png`,
    });
  }
});

test("searches quits by name", async ({ page }) => {
  await setup(page);
  await addQuit(page, "Walking", "Automatically");
  const search = page.getByRole("searchbox", { name: "Search quits" });
  await search.fill("  ALK ");
  const card = page.getByRole("article", { name: "Walking" });
  await expect(card).toBeVisible();
  await search.fill("zzz");
  await expect(card).toHaveCount(0);
  await expect(page.getByText("No matching quits.")).toBeVisible();
  await search.clear();
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Stats for Walking" }).click();
  const stats = page.getByRole("dialog", { name: "Stats for Walking" });
  await expect(stats.locator("rect[data-state]")).toHaveCount(365);
  await stats.getByRole("button", { name: "Edit history…" }).click();
  await expect(
    page.getByRole("dialog", { name: "History — Walking" }),
  ).toBeVisible();
});

test("revealed quits retain their timer and stats", async ({ page }) => {
  await setup(page);
  await addQuit(page, "Soda", "Automatically");
  await habitAction(page, "Soda", "Hidden Habits");
  await page.getByRole("tab", { name: "Settings" }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Hidden items", exact: true })
    .click();
  await page.getByText("View hidden items").click();
  const card = page.getByRole("article", { name: "Soda" });
  await expect(card.getByRole("timer")).toBeVisible();
  await card.getByRole("button", { name: "Stats for Soda" }).click();
  await expect(
    page.getByRole("dialog").locator("rect[data-state]"),
  ).toHaveCount(365);
  await page.keyboard.press("Escape");
  await card.getByRole("button", { name: "Start again…" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await habitAction(page, "Soda", "Edit");
  await expect(page.getByRole("dialog", { name: "Edit quit" })).toBeVisible();
  await page.keyboard.press("Escape");
  await card.getByRole("button", { name: "Unhide Soda" }).click();
  await expect(card).toHaveCount(0);
});

test("hidden daily check-in quits can be logged and reset without unhiding", async ({
  page,
}) => {
  await setup(page);
  await addQuit(page, "Late snacks", "Daily check-in");
  await habitAction(page, "Late snacks", "Hidden Habits");
  await page.getByRole("tab", { name: "Settings" }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Hidden items", exact: true })
    .click();
  await page.getByText("View hidden items").click();
  const card = page.getByRole("article", { name: "Late snacks" });
  await card.getByRole("button", { name: "I stayed on track today" }).click();
  await expect(
    card.getByRole("button", { name: "Undo today’s check-in" }),
  ).toBeVisible();
  await card.getByRole("button", { name: "Undo today’s check-in" }).click();
  await expect(
    card.getByRole("button", { name: "I stayed on track today" }),
  ).toBeVisible();
  await habitAction(page, "Late snacks", "Unhide");
  await expect(card).toHaveCount(0);
});

test("milestones collapse independently and keep custom selections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const toggle = dialog.getByRole("button", { name: /^Milestones/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await dialog.getByLabel("What are you quitting?").fill("Scrolling");
  await toggle.click();
  const first = dialog
    .getByRole("button", { name: /^Remove .* milestone$/ })
    .first();
  const label = await first.getAttribute("aria-label");
  await first.click();
  await toggle.click();
  await expect(dialog.getByText("Reset default")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Start quitting" }).click();
  await habitAction(page, "Scrolling", "Edit");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  const removed = dialog.getByRole("button", { name: label!, exact: true });
  await expect(removed).toHaveCount(0);
  await dialog.getByText("Reset default").click();
  await expect(removed).toBeVisible();
});

test("quit editor keeps labels and milestone controls together on small phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setup(page);
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /^Milestones/ }).click();
  await expect(dialog.locator("form")).toHaveCSS("row-gap", "16px");
  await expect(dialog.locator('label[for="quit-name"]')).toHaveCSS(
    "margin-bottom",
    "8px",
  );
  const amount = await dialog.getByLabel("Milestone amount").boundingBox();
  const unit = await dialog.getByLabel("Milestone unit").boundingBox();
  expect(amount!.y).toBe(unit!.y);
  const addBtn = await dialog
    .getByRole("button", { name: "Add", exact: true })
    .boundingBox();
  const resetBtn = await dialog
    .getByRole("button", { name: "Reset default", exact: true })
    .boundingBox();
  expect(addBtn!.y).toBe(resetBtn!.y);
  expect(addBtn!.x).toBeLessThan(resetBtn!.x);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});

test("backdated relapse uses tracker time and survives reload", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-21T18:00:00Z") });
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await addQuit(page, "Scrolling", "Automatically", {
    date: "2026-12-10",
    time: "09:30",
  });
  await page.getByRole("button", { name: "Start again…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("radio", { name: "Now" })).toBeChecked();
  await dialog.getByRole("radio", { name: "Earlier" }).check();
  const dateInput = dialog.getByLabel("Relapse date");
  const timeInput = dialog.getByLabel("Relapse time");
  const dialogBox = (await dialog.boundingBox())!;
  const dateBox = (await dateInput.boundingBox())!;
  const timeBox = (await timeInput.boundingBox())!;
  expect(dateBox.x).toBeGreaterThanOrEqual(dialogBox.x + 16);
  expect(timeBox.x - (dateBox.x + dateBox.width)).toBeCloseTo(12, 0);
  expect(timeBox.x + timeBox.width).toBeLessThanOrEqual(
    dialogBox.x + dialogBox.width - 16,
  );
  expect(Math.abs(dateBox.height - timeBox.height)).toBeLessThanOrEqual(1);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await timeInput.fill("23:30");
  const save = dialog.getByRole("button", { name: /i relapsed/ });
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("future");
  await dateInput.fill("2026-12-20");
  await save.click();
  await expect(page.getByRole("timer")).toContainText("12h 30m");
  await page.reload();
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(page.getByRole("timer")).toContainText("12h 30m");
  await expect(page.getByText("1 day", { exact: true })).toBeVisible();
});
