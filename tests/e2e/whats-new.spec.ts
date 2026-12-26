import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

const shotsDir = process.env.WHATS_NEW_SHOTS;

const sampleCommits = Array.from({ length: 10 }, (_, i) => ({
  sha: `abc000${i}`,
  message:
    i === 0
      ? "feat(web): Unstarted habits. Habits stay out of your score until first log."
      : `feat(web): Sample update item ${i + 1}`,
  date: "2026-12-25T20:00:00Z",
  url: `https://github.com/srihas115/habiting/commit/abc000${i}`,
}));

async function setup(page: Page) {
  await page.clock.install({ time: new Date("2026-12-26T18:00:00Z") });
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
}

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("does not auto-show the What's New pop-up on dev", async ({ page }) => {
  await page.route("**/api/changelog", (route) =>
    route.fulfill({
      json: {
        branch: "dev",
        commits: sampleCommits,
        contributorCount: 2,
        totalCommits: sampleCommits.length,
      },
    }),
  );
  await setup(page);
  await page.waitForTimeout(300);
  await expect(page.getByTestId("whats-new-popup")).toHaveCount(0);
});

test("shows once per main update, links to GitHub, passes axe, and can be disabled", async ({
  page,
}) => {
  let commits = [
    {
      sha: "mrg0000",
      message: "Merge dev into main: should stay hidden from What's New",
      date: "2026-12-26T17:59:00Z",
      url: "https://github.com/srihas115/habiting/commit/mrg0000",
    },
    ...sampleCommits,
  ];
  await page.route("**/api/changelog", (route) =>
    route.fulfill({
      json: {
        branch: "main",
        commits,
        contributorCount: 3,
        totalCommits: commits.length,
      },
    }),
  );
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await setup(page);

  const popup = page.getByTestId("whats-new-popup");
  await expect(popup).toBeVisible();
  await expect(popup).not.toContainText("Merge dev into main");
  await expect(popup).toContainText("What’s New");
  await expect(popup).toContainText("Dec 25, 2026 · 22h ago");
  await expect(popup).toContainText("Unstarted habits.");
  await expect(popup).toContainText("Plus 3 more changes.");
  await expect(popup).toContainText("10 changes from 3 contributors");
  await expect(
    popup.getByRole("link", { name: /Unstarted habits/ }),
  ).toHaveAttribute(
    "href",
    "https://github.com/srihas115/habiting/commit/abc0000",
  );
  await expect(
    popup.getByRole("link", { name: "10 changes from 3 contributors" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/srihas115/habiting/commits/main",
  );

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  if (shotsDir) {
    await page.screenshot({ path: `${shotsDir}/whats-new-desktop-dark.png` });
  }

  // Closing marks the current commit seen so reload does not show it again.
  await popup.getByRole("button", { name: "Close what’s new" }).click();
  await expect(popup).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(300);
  await expect(popup).toHaveCount(0);

  // A new main commit pops up again.
  commits = [
    {
      sha: "def9999",
      message: "fix(web): Second release update",
      date: "2026-12-26T17:45:00Z",
      url: "https://github.com/srihas115/habiting/commit/def9999",
    },
    ...sampleCommits,
  ];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.reload();
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("15m ago");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  if (shotsDir) {
    await page.screenshot({ path: `${shotsDir}/whats-new-mobile-light.png` });
  }

  // Disabling hides it permanently and syncs with the Settings checkbox.
  await popup.getByRole("button", { name: "Don’t show these again" }).click();
  await expect(popup).toHaveCount(0);
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Changelog", exact: true })
    .click();
  const toggle = page.getByRole("checkbox", {
    name: /Show “What’s New” pop-up/,
  });
  await expect(toggle).not.toBeChecked();

  // Even a newer commit stays hidden while disabled.
  commits = [
    {
      sha: "fff8888",
      message: "feat(web): Third release update",
      date: "2026-12-26T17:58:00Z",
      url: "https://github.com/srihas115/habiting/commit/fff8888",
    },
    ...commits,
  ];
  await page.reload();
  await page.waitForTimeout(300);
  await expect(popup).toHaveCount(0);

  // Re-enabling in Settings allows the next reload to show the new commit.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Changelog", exact: true })
    .click();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await page.reload();
  await expect(popup).toBeVisible();
  await expect(popup).toContainText("Third release update");
});
