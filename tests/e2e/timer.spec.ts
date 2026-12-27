import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("timer habit supports focus modes, hold-to-exit lock, goal unlock, and proportional credit", async ({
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

  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Reading");
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Timer", exact: true }).click();
  await page.getByLabel("Goal (minutes)", { exact: true }).fill("2");
  await page.getByLabel("Hold to exit (seconds)", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  const card = page.getByRole("article", { name: "Reading" });
  await expect(card).toContainText("00:00 / 02:00");
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "—",
  );

  // Manual +1m adjustment logs 50% proportional credit immediately.
  await card.getByRole("button", { name: "Add 1 minute to Reading" }).click();
  await expect(card).toContainText("01:00 / 02:00");
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "50.00%",
  );

  // Resume opens Focus Timer in hard mode (only Hold 3s to exit visible, no instant Done/Pause).
  await card.getByRole("button", { name: "Resume Reading" }).click();
  const overlay = page.getByTestId("focus-timer");
  await expect(overlay).toBeVisible();
  await expect(
    overlay.getByRole("button", { name: "Hold 3s to exit" }),
  ).toBeVisible();
  await expect(overlay.getByRole("button", { name: "Done" })).toHaveCount(0);
  await expect(overlay.getByRole("button", { name: "Pause" })).toHaveCount(0);

  // Mode switcher updates between Timer, Stopwatch, and Clock.
  await overlay.getByRole("button", { name: "Stopwatch", exact: true }).click();
  await expect(overlay).toContainText("Goal 02:00");
  await overlay.getByRole("button", { name: "Clock", exact: true }).click();
  await expect(overlay).toContainText("left of 02:00");
  await overlay.getByRole("button", { name: "Timer", exact: true }).click();

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Quick tap (released early) keeps the user locked inside.
  const hold = overlay.getByRole("button", { name: "Hold 3s to exit" });
  await hold.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(300);
  await page.keyboard.up("Space");
  await expect(overlay).toBeVisible();

  // Holding full 3s exits and saves progress.
  await page.keyboard.down("Space");
  await expect(overlay).toHaveCount(0, { timeout: 6000 });
  await page.keyboard.up("Space");
  await expect(card).toContainText("01:0");

  // Completing the remaining minute reaches 100%.
  await card.getByRole("button", { name: "Add 1 minute to Reading" }).click();
  await expect(card).toContainText("02:00 / 02:00");
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "100.00%",
  );
});
