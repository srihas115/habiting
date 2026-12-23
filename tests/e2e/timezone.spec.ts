import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cloudFixture } from "../fixtures/cloud";
import { emptyTracker } from "../../src/features/local-tracker/model";

test("the timezone is chosen once at account creation and then lives in Settings", async ({
  context,
  page,
}) => {
  const cloud = cloudFixture();
  await cloud.attach(context);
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

  // Never asked again, and the zone is not shown on the Habits screen.
  await page.reload();
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Your timezone", { exact: true })).toHaveCount(
    0,
  );
  await expect(page.locator("main")).not.toContainText("America/Chicago");

  // Settings keeps it editable.
  await page.getByRole("tab", { name: "Settings" }).click();
  const field = page.getByLabel("Account timezone", { exact: true });
  await expect(field).toHaveValue("America/Chicago");
  const save = page.getByRole("button", { name: "Save timezone" });
  await expect(save).toBeDisabled();
  // A real dropdown: grouped regions with readable, offset-labelled places.
  expect(await field.evaluate((element) => element.tagName)).toBe("SELECT");
  for (const region of ["Universal", "America", "Europe", "Asia"])
    await expect(field.locator(`optgroup[label="${region}"]`)).toHaveCount(1);
  await expect(
    field.locator('optgroup[label="Asia"] option[value="Asia/Tokyo"]'),
  ).toHaveText("Tokyo (GMT+9)");
  expect(await field.locator("option").count()).toBeGreaterThan(300);
  expect(cloud.state()?.timeZone).toBe("America/Chicago");

  await field.selectOption("Asia/Tokyo");
  await save.click();
  await expect(
    page.getByRole("status").filter({ hasText: "follow" }),
  ).toContainText("Asia/Tokyo");
  expect(cloud.state()?.timeZone).toBe("Asia/Tokyo");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.reload();
  await expect(page.getByLabel("Your timezone", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(
    page.getByLabel("Account timezone", { exact: true }),
  ).toHaveValue("Asia/Tokyo");
});

test("an existing account keeps its saved timezone and is not asked again", async ({
  browser,
}) => {
  const cloud = cloudFixture();
  // A legacy alias that browsers do not list must still be preserved.
  cloud.seed(emptyTracker("US/Central"));
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
    timezoneId: "America/New_York",
  });
  try {
    await cloud.attach(context);
    const page = await context.newPage();
    await page.goto("/habits");
    await expect(
      page.getByRole("button", { name: "New habit", exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Your timezone", { exact: true })).toHaveCount(
      0,
    );
    await page.getByRole("tab", { name: "Settings" }).click();
    // The device zone differs, but the saved selection is kept until changed.
    await expect(
      page.getByLabel("Account timezone", { exact: true }),
    ).toHaveValue("US/Central");
    await page
      .getByRole("button", {
        name: "Use this device’s timezone (America/New_York)",
      })
      .click();
    await expect(
      page.getByLabel("Account timezone", { exact: true }),
    ).toHaveValue("America/New_York");
    expect(cloud.state()?.timeZone).toBe("US/Central");
  } finally {
    await context.close();
  }
});
