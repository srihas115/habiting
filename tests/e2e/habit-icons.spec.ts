import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cloudFixture } from "../fixtures/cloud";

test("a habit can have an emoji icon that is picked, typed, kept and cleared", async ({
  context,
  page,
}) => {
  const cloud = cloudFixture();
  await cloud.attach(context);
  await page.goto("/habits");
  await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Pray");
  // Tracking options are plain names.
  await expect(page.getByLabel("Tracking", { exact: true })).toContainText(
    "Checkbox",
  );
  await expect(page.locator("#habit-type option")).toHaveText([
    "Checkbox",
    "Counter",
  ]);
  const picker = page.getByRole("group", { name: "Icon (optional)" });
  await expect(
    picker.getByRole("radio", { name: "No icon", exact: true }),
  ).toBeChecked();
  await picker.getByRole("radio", { name: "Prayer", exact: true }).click();
  await expect(
    picker.getByRole("radio", { name: "Prayer", exact: true }),
  ).toBeChecked();
  expect(
    (
      await new AxeBuilder({ page })
        .include("form")
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  const card = page.getByRole("article", { name: "Pray" });
  await expect(card.getByRole("heading")).toHaveText("🙏Pray");
  await page.reload();
  await expect(card.getByRole("heading")).toHaveText("🙏Pray");

  // Any emoji can be typed; an invalid one is refused with a message.
  await card.getByRole("button", { name: "Edit Pray", exact: true }).click();
  await expect(
    picker.getByRole("radio", { name: "Prayer", exact: true }),
  ).toBeChecked();
  const custom = page.getByLabel("Or type any emoji", { exact: true });
  await custom.fill("ab");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "single emoji" }),
  ).toBeVisible();
  await custom.fill("🕌");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(card.getByRole("heading")).toHaveText("🕌Pray");
  await page.reload();
  await expect(card.getByRole("heading")).toHaveText("🕌Pray");

  // Clearing it leaves just the name.
  await card.getByRole("button", { name: "Edit Pray", exact: true }).click();
  await expect(custom).toHaveValue("🕌");
  await picker.getByRole("radio", { name: "No icon", exact: true }).check();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(card.getByRole("heading")).toHaveText("Pray");
});
