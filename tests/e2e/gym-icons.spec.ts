import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { cloudFixture } from "../fixtures/cloud";

for (const { width, colorScheme } of [
  { width: 320, colorScheme: "dark" },
  { width: 1440, colorScheme: "light" },
] as const) {
  test(`gym logos load and persist in both editors at ${width}px in ${colorScheme}`, async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const cloud = cloudFixture();
    await cloud.attach(context);
    await page.goto("/habits");
    await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
    await page
      .getByRole("button", { name: "Start tracking", exact: true })
      .click();
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    await page.getByLabel("Habit name", { exact: true }).fill("Go to the gym");
    await page.getByRole("button", { name: "Add icon", exact: true }).click();
    const picker = page.getByRole("dialog", { name: "Choose an icon" });
    await picker.getByRole("tab", { name: "Icons", exact: true }).click();
    await picker.getByRole("button", { name: "Gyms", exact: true }).click();
    const gyms = picker.getByRole("region", { name: "Gyms", exact: true });
    await expect(gyms.getByRole("button")).toHaveCount(30);
    await expect(gyms.locator("img")).toHaveCount(30);
    await expect
      .poll(() =>
        gyms
          .locator("img")
          .evaluateAll((images) =>
            images.every(
              (image) =>
                (image as HTMLImageElement).naturalWidth > 0 &&
                image.getAttribute("src")?.startsWith("/icons/gyms/"),
            ),
          ),
      )
      .toBe(true);
    const choices = await gyms
      .getByRole("button")
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute("aria-label")),
      );
    expect(
      (
        await new AxeBuilder({ page })
          .include('[role="dialog"]')
          .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    const bounds = (await picker.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
    await picker.screenshot({
      path: `test-results/gyms-${width}-${colorScheme}.png`,
    });
    await picker.getByLabel("Filter icons").fill("planet fitness");
    await picker
      .getByRole("button", { name: "Planet Fitness", exact: true })
      .click();
    await page.getByRole("button", { name: "Save habit", exact: true }).click();
    await page.reload();
    expect(cloud.state()!.habits[0]!.icon).toBe("icon:brand-planet-fitness");
    await expect(
      page
        .getByRole("article", { name: "Go to the gym", exact: true })
        .getByRole("heading")
        .locator("img"),
    ).toHaveAttribute("src", "/icons/gyms/planet-fitness.png");

    await page.getByRole("tab", { name: "Quit", exact: true }).click();
    await page.getByRole("button", { name: "New quit", exact: true }).click();
    await page.getByLabel("What are you quitting?").fill("Skipping workouts");
    await page.getByRole("button", { name: "Add icon", exact: true }).click();
    await picker.getByRole("tab", { name: "Icons", exact: true }).click();
    expect(
      await gyms
        .getByRole("button")
        .evaluateAll((buttons) =>
          buttons.map((button) => button.getAttribute("aria-label")),
        ),
    ).toEqual(choices);
    await picker.getByLabel("Filter icons").fill("bodybuilding");
    await picker
      .getByRole("button", { name: "Gold's Gym", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Start quitting", exact: true })
      .click();
    await page.reload();
    await page.getByRole("tab", { name: "Quit", exact: true }).click();
    expect(cloud.state()!.quits![0]!.icon).toBe("icon:brand-golds-gym");
    await expect(
      page
        .getByRole("article", { name: "Skipping workouts", exact: true })
        .getByRole("heading")
        .locator("img"),
    ).toHaveAttribute("src", "/icons/gyms/golds-gym.png");
  });
}
