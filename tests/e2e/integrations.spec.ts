import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1440]) {
  for (const theme of ["light", "dark"] as const) {
    test(`integrations ${width}px ${theme}: honest availability and accessible catalog`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme });
      const thirdPartyCalls: string[] = [];
      page.on("request", (request) => {
        if (
          !new URL(request.url()).hostname.match(/^(127\.0\.0\.1|localhost)$/)
        )
          thirdPartyCalls.push(request.url());
      });
      await page.goto("/");
      await page.getByRole("link", { name: "Explore integrations" }).click();
      await expect(page).toHaveURL(/\/settings\/integrations$/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Less logging.",
      );
      await expect(
        page.getByText("Connections aren’t available yet."),
      ).toBeVisible();
      await expect(page.getByRole("article")).toHaveCount(7);
      await expect(
        page.getByRole("heading", { name: "WakaTime", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("Not connected", { exact: true }),
      ).toHaveCount(7);
      await expect(
        page.getByRole("button", { name: /connect|sync now/i }),
      ).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(thirdPartyCalls).toEqual([]);
      await page.screenshot({
        path: `test-results/integrations-${width}-${theme}.png`,
        fullPage: true,
      });
    });
  }
}
