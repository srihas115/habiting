import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cloudFixture } from "../fixtures/cloud";
import { habitAction } from "../fixtures/habit-menu";

for (const width of [320, 1440]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`habits and quits share restaurant and emoji choices at ${width}px in ${colorScheme}`, async ({
      context,
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      const cloud = cloudFixture();
      await cloud.attach(context);
      await page.goto("/habits");
      await page
        .getByLabel("Your timezone", { exact: true })
        .selectOption("UTC");
      await page
        .getByRole("button", { name: "Start tracking", exact: true })
        .click();
      await page
        .getByRole("button", { name: "New habit", exact: true })
        .click();
      await page
        .getByLabel("Habit name", { exact: true })
        .fill("Restaurant visits");
      await page.getByRole("button", { name: "Add icon", exact: true }).click();
      const picker = page.getByRole("dialog", { name: "Choose an icon" });
      const emojiChoices = await picker
        .locator("section button")
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute("aria-label")),
        );
      await picker.getByLabel("Filter emoji").fill("restaurant");
      await expect(
        picker.getByRole("button", {
          name: "fork and knife with plate",
          exact: true,
        }),
      ).toBeVisible();
      await picker.getByRole("tab", { name: "Icons", exact: true }).click();
      const iconChoices = await picker
        .locator("section button")
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute("aria-label")),
        );
      await picker
        .getByRole("button", { name: "Restaurants", exact: true })
        .click();
      const restaurants = picker.getByRole("region", {
        name: "Restaurants",
        exact: true,
      });
      await expect(restaurants.getByRole("button")).toHaveCount(69);
      await expect
        .poll(() =>
          restaurants
            .locator("img")
            .evaluateAll((images) =>
              images.every(
                (image) => (image as HTMLImageElement).naturalWidth > 0,
              ),
            ),
        )
        .toBe(true);
      expect(
        await restaurants
          .locator("img")
          .evaluateAll((images) =>
            images.every((image) =>
              image.getAttribute("src")?.startsWith("/icons/restaurants/"),
            ),
          ),
      ).toBe(true);
      const bounds = (await picker.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(
        await picker
          .getByRole("button", { name: "Restaurants", exact: true })
          .boundingBox(),
      ).toMatchObject({ width: 44, height: 44 });
      expect(
        (
          await new AxeBuilder({ page })
            .include('[role="dialog"]')
            .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
            .analyze()
        ).violations,
      ).toEqual([]);
      await picker.screenshot({
        path: `test-results/restaurants-${width}-${colorScheme}.png`,
      });

      // A generic restaurant is selectable and survives saving and reloading.
      await restaurants
        .getByRole("button", { name: "Restaurant", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Save habit", exact: true })
        .click();
      await page.reload();
      expect(cloud.state()!.habits[0]!.icon).toBe("icon:building-store");
      await expect(
        page
          .getByRole("article", { name: "Restaurant visits", exact: true })
          .getByRole("heading")
          .locator("svg"),
      ).toBeVisible();

      // Search an alias, save a brand, and verify the stored ID and image after reload.
      await habitAction(page, "Restaurant visits", "Edit");
      await page
        .getByRole("button", { name: "Change icon", exact: true })
        .click();
      await picker.getByLabel("Filter icons").fill("kentucky fried chicken");
      await picker.getByRole("button", { name: "KFC", exact: true }).click();
      await page
        .getByRole("button", { name: "Save changes", exact: true })
        .click();
      await page.reload();
      expect(cloud.state()!.habits[0]!.icon).toBe("icon:brand-kfc");
      await expect(
        page
          .getByRole("article", { name: "Restaurant visits", exact: true })
          .getByRole("heading")
          .locator("img"),
      ).toHaveAttribute("src", "/icons/restaurants/kfc.png");

      // The quit editor exposes the exact same emoji and icon lists.
      await page.getByRole("tab", { name: "Quit", exact: true }).click();
      await page.getByRole("button", { name: "New quit", exact: true }).click();
      await page.getByLabel("What are you quitting?").fill("Coffee takeout");
      await page.getByRole("button", { name: "Add icon", exact: true }).click();
      expect(
        await picker
          .locator("section button")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.getAttribute("aria-label")),
          ),
      ).toEqual(emojiChoices);
      await picker.getByRole("tab", { name: "Icons", exact: true }).click();
      expect(
        await picker
          .locator("section button")
          .evaluateAll((buttons) =>
            buttons.map((button) => button.getAttribute("aria-label")),
          ),
      ).toEqual(iconChoices);
      await picker.getByLabel("Filter icons").fill("coffee");
      await picker
        .getByRole("button", { name: "Starbucks", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Start quitting", exact: true })
        .click();
      await page.reload();
      await page.getByRole("tab", { name: "Quit", exact: true }).click();
      expect(cloud.state()!.quits![0]!.icon).toBe("icon:brand-starbucks");
      await expect(
        page
          .getByRole("article", { name: "Coffee takeout", exact: true })
          .getByRole("heading")
          .locator("img"),
      ).toHaveAttribute("src", "/icons/restaurants/starbucks.png");
    });
  }
}
