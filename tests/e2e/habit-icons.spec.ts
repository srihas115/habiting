import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cloudFixture } from "../fixtures/cloud";
import { habitAction } from "../fixtures/habit-menu";

// A real 1×1 PNG, as a phone photo or screenshot would arrive.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function start(page: Page) {
  await page.goto("/habits");
  await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
}

test("the icon picker offers emoji, icons and uploads, with search, shuffle and remove", async ({
  context,
  page,
}) => {
  await cloudFixture().attach(context);
  await start(page);
  await page.getByRole("button", { name: "New habit", exact: true }).click();

  // The icon button sits directly above the habit name box.
  const trigger = page.getByRole("button", { name: "Add icon", exact: true });
  const name = page.getByLabel("Habit name", { exact: true });
  const [iconBox, nameBox] = [
    (await trigger.boundingBox())!,
    (await name.boundingBox())!,
  ];
  expect(iconBox.y + iconBox.height).toBeLessThan(nameBox.y);
  await name.fill("Pray");
  await page.getByLabel("Tracking", { exact: true }).click();
  await expect(page.getByRole("option")).toHaveText([
    "Checkbox",
    "Counter",
    "Checklist",
    "Timer",
    "Interval",
  ]);
  await page.getByRole("option", { name: "Checkbox", exact: true }).click();

  // Emoji: filter by name and pick.
  await trigger.click();
  const picker = page.getByRole("dialog", { name: "Choose an icon" });
  await expect(picker.getByRole("tab", { name: "Emoji" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(picker.getByRole("button", { name: "Remove" })).toBeDisabled();
  expect(
    (
      await new AxeBuilder({ page })
        .include("[role=dialog]")
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await picker.getByLabel("Filter emoji").fill("pray");
  await picker
    .getByRole("button", { name: "folded hands", exact: true })
    .click();
  await expect(picker).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Change icon", exact: true }),
  ).toContainText("🙏");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  const card = page.getByRole("article", { name: "Pray" });
  await expect(card.getByRole("heading")).toHaveText("🙏Pray");
  await page.reload();
  await expect(card.getByRole("heading")).toHaveText("🙏Pray");

  // Icons: shuffle picks a curated icon; then choose one by search.
  await habitAction(page, "Pray", "Edit");
  const change = page.getByRole("button", { name: "Change icon", exact: true });
  await change.click();
  await picker.getByRole("tab", { name: "Icons" }).click();
  await picker.getByRole("button", { name: "Random icon" }).click();
  await expect(change.locator("svg, img")).toBeVisible();
  await picker.getByLabel("Filter icons").fill("biting nails");
  for (const name of ["nail biting", "back of hand"]) {
    await expect(
      picker.getByRole("button", { name, exact: true }).locator("svg"),
    ).toBeVisible();
  }
  await picker.getByLabel("Filter icons").fill("mouth");
  for (const name of ["mouth", "zipper mouth"]) {
    await expect(
      picker.getByRole("button", { name, exact: true }).locator("svg"),
    ).toBeVisible();
  }
  await picker.getByLabel("Filter icons").fill("nose");
  for (const name of ["nose", "nose side"]) {
    await expect(
      picker.getByRole("button", { name, exact: true }).locator("svg"),
    ).toBeVisible();
  }
  await picker.getByLabel("Filter icons").fill("duolingo");
  await expect(
    picker
      .getByRole("button", { name: "duolingo", exact: true })
      .locator("svg"),
  ).toBeVisible();
  await expect(
    picker
      .getByRole("button", { name: "duolingo logo", exact: true })
      .locator("img"),
  ).toBeVisible();
  await picker.getByLabel("Filter icons").fill("building mosque");
  await picker
    .getByRole("button", { name: "building mosque", exact: true })
    .click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(card.getByRole("heading").locator("svg")).toBeVisible();
  await expect(card.getByRole("heading")).toHaveText("Pray");
  await page.reload();
  await expect(card.getByRole("heading").locator("svg")).toBeVisible();

  // Upload: an image is shrunk to a small stored square; SVG is refused.
  await habitAction(page, "Pray", "Edit");
  await change.click();
  await picker.getByRole("tab", { name: "Upload" }).click();
  const file = picker.locator("input[type=file]");
  await file.setInputFiles({
    name: "x.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await expect(picker.getByRole("alert")).toContainText("PNG, JPEG, WebP");
  await expect(picker.getByRole("button", { name: "Save" })).toBeDisabled();
  await file.setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: png,
  });
  await picker.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  const image = card.getByRole("heading").locator("img");
  await expect(image).toHaveAttribute("src", /^data:image\/(webp|png|jpeg);/);
  await page.reload();
  await expect(image).toBeVisible();

  // Emoji shuffle, then Remove clears the icon.
  await habitAction(page, "Pray", "Edit");
  await change.click();
  await picker.getByRole("tab", { name: "Emoji" }).click();
  await picker.getByRole("button", { name: "Random emoji" }).click();
  await expect(change.locator("img")).toHaveCount(0);
  await picker.getByRole("button", { name: "Remove" }).click();
  await expect(
    page.getByRole("button", { name: "Add icon", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(card.getByRole("heading")).toHaveText("Pray");
  await expect(card.getByRole("heading").locator("img, svg")).toHaveCount(0);
});

test("Escape and clicking outside close the icon picker without changing it", async ({
  context,
  page,
}) => {
  await cloudFixture().attach(context);
  await start(page);
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  const trigger = page.getByRole("button", { name: "Add icon", exact: true });
  const picker = page.getByRole("dialog", { name: "Choose an icon" });
  await trigger.click();
  await expect(picker.getByLabel("Filter emoji")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(picker).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole("heading", { name: "New habit" }).click();
  await expect(picker).toHaveCount(0);
  await expect(trigger).toBeVisible();
});
