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
        page.getByRole("button", { name: /^Appearance/ }),
      ).toContainText("");
      await expect(
        page.getByRole("button", { name: "Appearance (System theme)" }),
      ).toBeVisible();
      await expect(page.getByText("A glimpse of your day")).toBeVisible();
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
  await page.getByRole("button", { name: /^Appearance/ }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Appearance (Dark theme)" }),
  ).toBeVisible();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /^Appearance/ }).click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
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
  await page.getByRole("link", { name: "How it works" }).first().click();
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

test("iOS Home Screen gets the habiting icon and name, not a letter tile", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.locator('meta[name="apple-mobile-web-app-title"]'),
  ).toHaveAttribute("content", "habiting");
  const link = page.locator('link[rel="apple-touch-icon"]');
  await expect(link).toHaveAttribute("sizes", "180x180");
  const response = await request.get((await link.getAttribute("href"))!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/png");
  const png = await response.body();
  // PNG signature, then IHDR width/height (big-endian) at bytes 16–23.
  expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(180);
  expect(png.readUInt32BE(20)).toBe(180);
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
  await expect(links.getByRole("link")).toHaveCount(3);
});

test("the top-left logo on the home page links back home", async ({ page }) => {
  await page.goto("/#the-idea");
  await page.locator("header .brand").click();
  await expect(page).toHaveURL(/\/$/);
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

test("the landing page bottom section opens the changelog dialog", async ({
  page,
}) => {
  await page.route("**/api/changelog", (route) =>
    route.fulfill({
      json: {
        branch: "dev",
        commits: [
          {
            sha: "abc1234",
            message: "feat: sample changelog entry",
            date: "2026-12-26T18:00:00Z",
            url: "https://github.com/srihas115/habiting/commit/abc1234",
          },
        ],
      },
    }),
  );
  await page.goto("/");
  const section = page.getByRole("region", { name: "Recent updates" });
  await expect(section).toBeVisible();
  await section.getByRole("button", { name: "View changelog" }).click();
  const dialog = page.getByRole("dialog", { name: "Changelog (dev)" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("feat: sample changelog entry");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
