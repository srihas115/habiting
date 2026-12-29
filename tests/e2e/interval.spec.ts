import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("interval habit supports custom modes, inner checklist/counter goals, and Option B due-day scoring", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  // Create an Every 3 days YouTube upload interval habit (Checkbox).
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page
    .getByLabel("Habit name", { exact: true })
    .fill("Upload YouTube video");
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Interval", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "New habit" });
  await expect(dialog).toContainText("Interval schedule");
  await expect(dialog).toContainText(
    "Only due days count toward your daily score",
  );

  // Pick 3d preset (already default), check Axe while editor is open.
  await dialog.getByRole("button", { name: "3d", exact: true }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await dialog.getByRole("button", { name: "Save habit", exact: true }).click();

  const card = page.getByRole("article", { name: "Upload YouTube video" });
  await expect(card).toContainText("Every 3 days · Due today");
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "—",
  );

  // Check it off -> 100.00%.
  await card
    .getByRole("checkbox", { name: "Mark Upload YouTube video complete" })
    .check();
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "100.00%",
  );

  // Switch to Rolling window with Checklist inner goal via Edit.
  await card
    .getByRole("button", { name: "More actions for Upload YouTube video" })
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit habit" });
  await editDialog.getByRole("radio", { name: /Rolling window/ }).check();
  await editDialog
    .getByLabel("Track each due day as", { exact: true })
    .selectOption("checklist");
  await editDialog
    .getByRole("button", { name: "Save changes", exact: true })
    .click();

  await expect(card).toContainText("Rolling 3-day window");
  await expect(card).toContainText("0 / 2");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
