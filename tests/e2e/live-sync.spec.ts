import { test, expect, type Page } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

const habit = "Synthetic live habit";
const box = (page: Page) =>
  page.getByRole("checkbox", { name: `Mark ${habit} complete` });

async function devices(browser: import("@playwright/test").Browser) {
  const desktop = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
  });
  const phone = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  const cloud = cloudFixture();
  await cloud.attach(desktop);
  await cloud.attach(phone);
  return { desktop, phone, cloud };
}

test("changes on one signed-in device appear on the other without reloading", async ({
  browser,
}) => {
  const { desktop, phone, cloud } = await devices(browser);
  try {
    const page = await desktop.newPage();
    await page.goto("/habits");
    await page.getByLabel("Your timezone", { exact: true }).fill("UTC");
    await page
      .getByRole("button", { name: "Start tracking", exact: true })
      .click();
    const mobile = await phone.newPage();
    await mobile.goto("/habits");
    await expect(
      mobile.getByRole("button", { name: "New habit", exact: true }),
    ).toBeVisible();

    // Desktop adds a habit; the open phone shows it without a reload.
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    await page.getByLabel("Habit name", { exact: true }).fill(habit);
    await page.getByRole("button", { name: "Save habit", exact: true }).click();
    await expect(box(mobile)).toBeVisible({ timeout: 5000 });

    // Phone checks it; the open desktop updates live. Then the reverse.
    await box(mobile).check();
    await expect(box(page)).toBeChecked({ timeout: 5000 });
    await box(page).uncheck();
    await expect(box(mobile)).not.toBeChecked({ timeout: 5000 });

    // While nothing changes, polls are revision-only (no document transfer).
    const before = cloud.reads();
    await page.waitForTimeout(4500);
    const after = cloud.reads();
    expect(after.unchanged).toBeGreaterThan(before.unchanged + 2);
    expect(after.full).toBe(before.full);
  } finally {
    await desktop.close();
    await phone.close();
  }
});

test("a hidden tab stops polling and catches up as soon as it is shown again", async ({
  browser,
}) => {
  const { desktop, phone, cloud } = await devices(browser);
  try {
    const page = await desktop.newPage();
    await page.goto("/habits");
    await page.getByLabel("Your timezone", { exact: true }).fill("UTC");
    await page
      .getByRole("button", { name: "Start tracking", exact: true })
      .click();
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    await page.getByLabel("Habit name", { exact: true }).fill(habit);
    await page.getByRole("button", { name: "Save habit", exact: true }).click();
    await expect(box(page)).toBeVisible();

    const setVisibility = (state: "hidden" | "visible") =>
      page.evaluate((value) => {
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => value,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);
    await setVisibility("hidden");
    // Let any poll already in flight settle before counting.
    await page.waitForTimeout(2500);
    const hiddenStart = cloud.reads();

    const mobile = await phone.newPage();
    await mobile.goto("/habits");
    await box(mobile).check();
    await page.waitForTimeout(4500);
    const desktopPolls =
      cloud.reads().unchanged +
      cloud.reads().full -
      hiddenStart.unchanged -
      hiddenStart.full;
    // The phone's own page load accounts for its reads; the hidden desktop adds
    // none, so the total stays far below what live polling would produce.
    expect(desktopPolls).toBeLessThanOrEqual(4);
    await expect(box(page)).not.toBeChecked();

    await setVisibility("visible");
    await expect(box(page)).toBeChecked({ timeout: 3000 });
  } finally {
    await desktop.close();
    await phone.close();
  }
});
