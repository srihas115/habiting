import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [320, 390, 768, 1440]) {
  for (const theme of ["light", "dark"] as const) {
    test(`${width}px ${theme}: readable, honest preview with accessible controls`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Small steps.",
      );
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(
        page.getByRole("button", { name: "System theme" }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("Example · not saved")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: `test-results/foundation-${width}-${theme}.png`,
        fullPage: true,
      });
      expect(errors).toEqual([]);
    });
  }
}
test("theme selection persists across reload and follows system changes", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Dark theme", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Dark theme", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "System theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
test("keyboard navigation, reduced motion and section link work", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Discover habiting" }).click();
  await expect(page).toHaveURL(/#the-idea$/);
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
});
test("unknown routes offer a working way home", async ({ page }) => {
  const response = await page.goto("/not-a-page");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Back to habiting" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Small steps.",
  );
});

test("home page footer links to GitHub, LinkedIn and Buy Me a Coffee", async ({
  page,
}) => {
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Project links" });
  for (const [name, href] of [
    ["GitHub", "https://github.com/srihas115/habiting"],
    ["LinkedIn", "https://www.linkedin.com/in/srihas115/"],
    ["Buy me a coffee", "https://buymeacoffee.com/srihas"],
  ]) {
    const link = links.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("the home page links to the source code on GitHub", async ({ page }) => {
  await page.goto("/");
  const source = page.getByRole("link", { name: "View source code" });
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute(
    "href",
    "https://github.com/srihas115/habiting",
  );
  await expect(source).toHaveAttribute("target", "_blank");
});

test("the wordmark reads habiting with a small by srihas byline", async ({
  page,
}) => {
  for (const path of ["/", "/settings/integrations"]) {
    await page.goto(path);
    const brand = page.locator("header .brand");
    await expect(brand.locator(".brand-name")).toHaveText("habiting");
    await expect(brand.locator(".brand-byline")).toHaveText("by srihas");
  }
});
