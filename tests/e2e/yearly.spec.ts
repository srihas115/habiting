import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("Yearly tab tracks annual goals, pace, year switching, and can be hidden in Settings", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page.getByRole("button", { name: "Start tracking" }).click();
  await expect(
    page.getByRole("tab", { name: "Yearly", exact: true }),
  ).toBeVisible();

  // Open Yearly tab and add a 20-book goal.
  await page.getByRole("tab", { name: "Yearly", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Yearly", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "New yearly goal", exact: true })
    .click();

  const dialog = page.getByRole("dialog", { name: "New yearly goal" });
  await dialog.getByLabel("Goal name", { exact: true }).fill("Read books");
  await dialog.getByLabel("Yearly target", { exact: true }).fill("20");
  await dialog.getByLabel("Unit (optional)", { exact: true }).fill("books");
  await dialog
    .getByLabel("Notes (optional)", { exact: true })
    .fill("Dune, Foundation");
  await dialog.getByRole("button", { name: "Save goal", exact: true }).click();

  const card = page.getByRole("article", { name: "Read books" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("0 / 20 books");
  await expect(card).toContainText("Dune, Foundation");

  // Increment with +.
  await card.getByRole("button", { name: "Increase Read books" }).click();
  await expect(card).toContainText("1 / 20 books");
  await expect(card).toContainText("5.00%");

  // Direct count edit to hit 20/20.
  await card
    .getByRole("button", { name: "1 — Set count for Read books" })
    .click();
  const countDialog = page.getByRole("dialog", {
    name: "Update “Read books”",
  });
  await countDialog.getByRole("spinbutton").fill("20");
  await countDialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(card).toContainText("20 / 20 books");
  await expect(card).toContainText("Goal reached");
  await expect(page.locator("#panel-yearly")).toContainText("100.00%");

  // Check accessibility with data loaded.
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);

  // Switching to next year shows empty state; going back keeps the goal.
  await page.getByRole("button", { name: "Next year", exact: true }).click();
  await expect(page.getByRole("article", { name: "Read books" })).toHaveCount(
    0,
  );
  await page
    .getByRole("button", { name: "Previous year", exact: true })
    .click();
  await expect(card).toBeVisible();

  // Hide Yearly tab from Settings.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Yearly", exact: true }).click();
  const toggle = page.getByRole("checkbox", {
    name: "Show Yearly tab in navigation",
  });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(
    page.getByRole("tab", { name: "Yearly", exact: true }),
  ).toHaveCount(0);

  // Reloading keeps it hidden.
  await page.reload();
  await expect(
    page.getByRole("tab", { name: "Habits", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Yearly", exact: true }),
  ).toHaveCount(0);

  // Re-enabling restores the tab and the saved goal.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Yearly", exact: true }).click();
  await page
    .getByRole("checkbox", { name: "Show Yearly tab in navigation" })
    .click();
  await expect(
    page.getByRole("tab", { name: "Yearly", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Yearly", exact: true }).click();
  await expect(page.getByRole("article", { name: "Read books" })).toContainText(
    "20 / 20 books",
  );
});
