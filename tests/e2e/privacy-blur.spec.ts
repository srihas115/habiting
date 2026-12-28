import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("privacy blur setting blurs screen on tab-out and clears on focus", async ({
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

  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "PIN & lock", exact: true }).click();

  const toggle = page.getByRole("checkbox", {
    name: "Blur screen when tabbed out",
  });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(toggle).toBeChecked();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Simulating window blur displays the full-screen privacy blur message and applies real blur to the page.
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  const overlay = page.getByTestId("privacy-blur-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText("Tab back in to see your habiting");
  expect(
    await page.evaluate(
      () => getComputedStyle(document.querySelector(".page-fade")!).filter,
    ),
  ).toContain("blur(");
  expect(
    await page.evaluate(
      () =>
        getComputedStyle(document.querySelector("[data-privacy-blur-overlay]")!)
          .filter,
    ),
  ).toBe("none");

  // Returning focus removes the overlay and blur immediately.
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(overlay).toHaveCount(0);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.querySelector(".page-fade")!).filter,
    ),
  ).toBe("none");
});
