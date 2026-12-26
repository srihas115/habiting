import { expect, test, type Locator, type Page } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

const auditViewports = [
  // Small / Android / foldable / landscape / laptop
  { name: "small-320x568", width: 320, height: 568 },
  { name: "fold-cover-344x882", width: 344, height: 882 },
  { name: "galaxy-s24-360x780", width: 360, height: 780 },
  { name: "pixel-9-412x915", width: 412, height: 915 },
  { name: "landscape-844x390", width: 844, height: 390 },
  { name: "laptop-1280x720", width: 1280, height: 720 },
  // Popular latest iOS (iPhone & iPad) logical viewports
  { name: "iphone-se-375x667", width: 375, height: 667 },
  { name: "iphone-16e-390x844", width: 390, height: 844 },
  { name: "iphone-16-393x852", width: 393, height: 852 },
  { name: "iphone-16-pro-402x874", width: 402, height: 874 },
  { name: "iphone-air-420x912", width: 420, height: 912 },
  { name: "iphone-16-plus-430x932", width: 430, height: 932 },
  { name: "iphone-pro-max-440x956", width: 440, height: 956 },
  { name: "iphone-16-pro-landscape-874x402", width: 874, height: 402 },
  { name: "ipad-mini-744x1133", width: 744, height: 1133 },
  { name: "ipad-11-820x1180", width: 820, height: 1180 },
  { name: "ipad-pro-11-834x1194", width: 834, height: 1194 },
  { name: "ipad-pro-13-landscape-1366x1024", width: 1366, height: 1024 },
] as const;

const shotsDir = process.env.DEEP_AUDIT_SHOTS;

async function assertDialogFits(
  dialog: Locator,
  label: string,
  vp: { width: number; height: number },
) {
  await expect(dialog, `${label}: visible`).toBeVisible();
  const metrics = await dialog.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    rect: el.getBoundingClientRect().toJSON(),
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow (${metrics.scrollWidth} > ${metrics.clientWidth})`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 1);
  expect(metrics.rect.left, `${label}: left >= 0`).toBeGreaterThanOrEqual(-1);
  expect(
    metrics.rect.right,
    `${label}: right <= ${vp.width}`,
  ).toBeLessThanOrEqual(vp.width + 1);
}

async function assertPopoverFits(
  popover: Locator,
  label: string,
  vp: { width: number; height: number },
) {
  await expect(popover, `${label}: visible`).toBeVisible();
  const box = await popover.boundingBox();
  expect(box, `${label}: bounding box`).not.toBeNull();
  expect(box!.x, `${label}: left >= 0`).toBeGreaterThanOrEqual(-1);
  expect(
    box!.x + box!.width,
    `${label}: right <= ${vp.width}`,
  ).toBeLessThanOrEqual(vp.width + 1);
  expect(box!.y, `${label}: top >= 0`).toBeGreaterThanOrEqual(-1);
}

async function assertNoPageOverflow(page: Page, label: string) {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    m.scrollWidth,
    `${label}: page overflow (${m.scrollWidth} > ${m.clientWidth})`,
  ).toBeLessThanOrEqual(m.clientWidth);
}

async function seed(page: Page) {
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  // One counter habit
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Water");
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Counter" }).click();
  await page.getByLabel("Daily target", { exact: true }).fill("8");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  // One automatic quit
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  await page.getByLabel("What are you quitting?").fill("Sugar");
  await page.getByRole("radio", { name: "Automatically" }).check();
  await page.getByRole("button", { name: "Start quitting" }).click();

  await page.getByRole("tab", { name: "Habits", exact: true }).click();
}

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

for (const vp of auditViewports) {
  test(`${vp.name}: every button, menu, dialog and settings section fits cleanly`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await seed(page);

    // --- HABITS ---
    // Folders dialog
    await page.getByRole("button", { name: "Folders", exact: true }).click();
    const foldersDialog = page.getByRole("dialog");
    await assertDialogFits(foldersDialog, `${vp.name} Folders`, vp);
    await page.keyboard.press("Escape");
    await expect(foldersDialog).toHaveCount(0);

    // Sort habits menu
    await page.getByRole("button", { name: "Sort habits" }).click();
    await assertPopoverFits(
      page.getByRole("menu"),
      `${vp.name} Sort habits menu`,
      vp,
    );
    await page.keyboard.press("Escape");

    // New habit + Icon picker + Presets + Tracking dropdown
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    const newHabitDialog = page.getByRole("dialog", { name: "New habit" });
    await assertDialogFits(newHabitDialog, `${vp.name} New habit`, vp);
    await newHabitDialog.getByRole("button", { name: /^Presets/ }).click();
    await assertDialogFits(
      newHabitDialog,
      `${vp.name} New habit presets open`,
      vp,
    );
    await newHabitDialog.getByRole("button", { name: "Add icon" }).click();
    const picker = newHabitDialog.getByRole("dialog", {
      name: "Choose an icon",
    });
    await assertPopoverFits(picker, `${vp.name} Icon picker`, vp);
    await page.keyboard.press("Escape");
    await expect(picker).toHaveCount(0);
    await expect(newHabitDialog).toBeVisible();
    await newHabitDialog.getByLabel("Tracking", { exact: true }).click();
    await assertPopoverFits(
      newHabitDialog.getByRole("listbox"),
      `${vp.name} Tracking listbox`,
      vp,
    );
    await page.keyboard.press("Escape");
    if (await newHabitDialog.isVisible()) await page.keyboard.press("Escape");
    await expect(newHabitDialog).toHaveCount(0);

    // Habit card menu (⋮)
    const waterCard = page.getByRole("article", { name: "Water" });
    await waterCard
      .getByRole("button", { name: "More actions for Water", exact: true })
      .click();
    await assertPopoverFits(
      page.getByRole("menu"),
      `${vp.name} Habit menu`,
      vp,
    );
    await page.keyboard.press("Escape");

    // Habit Stats dialog
    await waterCard.getByRole("button", { name: "Activity for Water" }).click();
    const habitStats = page.getByRole("dialog", { name: "Stats for Water" });
    await assertDialogFits(habitStats, `${vp.name} Habit stats`, vp);
    if (shotsDir && vp.name === "small-320x568") {
      await page.screenshot({ path: `${shotsDir}/small-habit-stats.png` });
    }
    if (
      shotsDir &&
      (vp.name === "iphone-16-pro-402x874" || vp.name === "ipad-mini-744x1133")
    ) {
      await page.screenshot({ path: `${shotsDir}/${vp.name}-habit-stats.png` });
    }
    await page.keyboard.press("Escape");
    await expect(habitStats).toHaveCount(0);

    // --- QUIT ---
    await page.getByRole("tab", { name: "Quit", exact: true }).click();
    await page.getByRole("button", { name: "Sort quits" }).click();
    await assertPopoverFits(
      page.getByRole("menu"),
      `${vp.name} Sort quits menu`,
      vp,
    );
    await page.keyboard.press("Escape");

    // New quit dialog: Presets + Earlier date/time + Milestones expanded
    await page.getByRole("button", { name: "New quit", exact: true }).click();
    const newQuitDialog = page.getByRole("dialog", { name: "New quit" });
    await newQuitDialog.getByRole("button", { name: /^Presets/ }).click();
    await newQuitDialog.getByRole("radio", { name: "Earlier" }).check();
    await newQuitDialog.getByRole("button", { name: /^Milestones/ }).click();
    await assertDialogFits(newQuitDialog, `${vp.name} New quit expanded`, vp);
    const startDate = await newQuitDialog
      .getByLabel("Start date")
      .boundingBox();
    const startTime = await newQuitDialog
      .getByLabel("Time", { exact: true })
      .boundingBox();
    expect(startDate, `${vp.name} startDate box`).not.toBeNull();
    expect(startTime, `${vp.name} startTime box`).not.toBeNull();
    expect(
      Math.max(
        startDate!.x + startDate!.width,
        startTime!.x + startTime!.width,
      ),
      `${vp.name}: quit start inputs stay inside dialog`,
    ).toBeLessThanOrEqual(vp.width - 15);
    if (shotsDir && vp.name === "galaxy-s24-360x780") {
      await page.screenshot({ path: `${shotsDir}/galaxy-new-quit.png` });
    }
    await page.keyboard.press("Escape");
    await expect(newQuitDialog).toHaveCount(0);

    // Quit card menu (⋮)
    const sugarCard = page.getByRole("article", { name: "Sugar" });
    await sugarCard
      .getByRole("button", { name: "More actions for Sugar", exact: true })
      .click();
    await assertPopoverFits(page.getByRole("menu"), `${vp.name} Quit menu`, vp);
    await page.keyboard.press("Escape");

    // Quit Stats dialog
    await sugarCard.getByRole("button", { name: "Stats for Sugar" }).click();
    const quitStats = page.getByRole("dialog", { name: "Stats for Sugar" });
    await assertDialogFits(quitStats, `${vp.name} Quit stats`, vp);
    await page.keyboard.press("Escape");
    await expect(quitStats).toHaveCount(0);

    // Quit Start again… dialog with Earlier
    await sugarCard.getByRole("button", { name: "Start again…" }).click();
    const resetDialog = page.getByRole("dialog");
    await resetDialog.getByRole("radio", { name: "Earlier" }).check();
    await assertDialogFits(resetDialog, `${vp.name} Start again Earlier`, vp);
    const relapseDate = await resetDialog
      .getByLabel("Relapse date")
      .boundingBox();
    const relapseTime = await resetDialog
      .getByLabel("Relapse time")
      .boundingBox();
    expect(relapseDate, `${vp.name} relapseDate`).not.toBeNull();
    expect(relapseTime, `${vp.name} relapseTime`).not.toBeNull();
    expect(
      relapseDate!.x + relapseDate!.width <= relapseTime!.x + 1 ||
        relapseDate!.y + relapseDate!.height <= relapseTime!.y + 1,
      `${vp.name}: relapse date/time do not overlap`,
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(resetDialog).toHaveCount(0);

    // --- PROGRESS ---
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    await assertNoPageOverflow(page, `${vp.name} Progress`);
    const dayButton = page
      .locator('#panel-progress button[aria-label*="2026"]')
      .last();
    if ((await dayButton.count()) > 0) {
      await dayButton.click();
      const dayDialog = page.getByRole("dialog");
      if ((await dayDialog.count()) > 0) {
        await assertDialogFits(dayDialog, `${vp.name} Progress day dialog`, vp);
        await page.keyboard.press("Escape");
      }
    }

    // --- SETTINGS (categorized navigation, interactive controls & dialogs) ---
    await page.getByRole("tab", { name: "Settings", exact: true }).click();
    await assertNoPageOverflow(page, `${vp.name} Settings`);
    if (shotsDir && vp.name === "galaxy-s24-360x780") {
      await page.screenshot({
        path: `${shotsDir}/galaxy-settings.png`,
        fullPage: true,
      });
    }
    if (shotsDir && vp.name === "laptop-1280x720") {
      await page.screenshot({
        path: `${shotsDir}/desktop-settings-account.png`,
        fullPage: true,
      });
    }

    const openSettingsCat = async (label: string) => {
      const back = page.getByRole("button", { name: "Settings", exact: true });
      if (vp.width < 768 && (await back.isVisible())) {
        await back.click();
      }
      await page
        .getByRole("navigation", { name: "Settings categories" })
        .getByRole("button", { name: label, exact: true })
        .click();
      await assertNoPageOverflow(page, `${vp.name} Settings → ${label}`);
      if (shotsDir && vp.name === "galaxy-s24-360x780" && label === "Account") {
        await page.screenshot({
          path: `${shotsDir}/galaxy-settings-detail.png`,
          fullPage: true,
        });
      }
      if (shotsDir && vp.name === "laptop-1280x720" && label === "PIN & lock") {
        await page.screenshot({
          path: `${shotsDir}/desktop-settings-pin.png`,
          fullPage: true,
        });
      }
    };

    // Verify categorized Settings sections render with no overflow.
    for (const [category, regionHeading] of [
      ["Account", "Your account"],
      ["PIN & lock", "App PIN"],
      ["PIN & lock", "Hidden items PIN"],
      ["Hidden items", "Hidden Habits"],
      ["Changelog", "Changelog"],
      ["Danger zone", "Danger zone"],
    ] as const) {
      await openSettingsCat(category);
      const heading = page.getByRole("heading", { name: regionHeading });
      await expect(
        heading,
        `${vp.name} Settings ${regionHeading}`,
      ).toBeVisible();
    }

    // App PIN keypad dialog
    await openSettingsCat("PIN & lock");
    await page
      .getByRole("region", { name: "App PIN", exact: true })
      .getByRole("button", { name: "Set 4-digit PIN" })
      .click();
    const pinDialog = page.getByRole("dialog");
    await assertDialogFits(pinDialog, `${vp.name} App PIN keypad`, vp);
    const key0 = await pinDialog
      .getByRole("button", { name: "0", exact: true })
      .boundingBox();
    expect(key0, `${vp.name}: PIN key 0 visible`).not.toBeNull();
    if (
      shotsDir &&
      (vp.name === "small-320x568" || vp.name === "landscape-844x390")
    ) {
      await page.screenshot({ path: `${shotsDir}/${vp.name}-pin.png` });
    }
    await page.keyboard.press("Escape");
    await expect(pinDialog).toHaveCount(0);

    // Changelog dialog
    await openSettingsCat("Changelog");
    await page
      .getByRole("button", { name: "View changelog", exact: true })
      .click();
    const changelogDialog = page.getByRole("dialog");
    await assertDialogFits(changelogDialog, `${vp.name} Changelog`, vp);
    if (shotsDir && vp.name === "small-320x568") {
      await page.screenshot({ path: `${shotsDir}/small-changelog.png` });
    }
    await page.keyboard.press("Escape");
    await expect(changelogDialog).toHaveCount(0);

    // Danger zone: Log out dialog
    await openSettingsCat("Danger zone");
    await page.getByRole("button", { name: "Log out" }).click();
    const logoutDialog = page.getByRole("dialog");
    await assertDialogFits(logoutDialog, `${vp.name} Log out dialog`, vp);
    await page.keyboard.press("Escape");
    await expect(logoutDialog).toHaveCount(0);

    // Danger zone: Delete all habits dialog
    await page
      .getByRole("button", { name: /Delete all habits/i })
      .first()
      .click();
    const deleteAllDialog = page.getByRole("dialog");
    await assertDialogFits(
      deleteAllDialog,
      `${vp.name} Delete all habits dialog`,
      vp,
    );
    await page.keyboard.press("Escape");
    await expect(deleteAllDialog).toHaveCount(0);

    // Desktop sidebar dialogs
    if (vp.width >= 1024) {
      await page
        .getByRole("button", { name: "Search all", exact: true })
        .click();
      const searchAllDialog = page.getByRole("dialog", { name: "Search all" });
      await assertDialogFits(searchAllDialog, `${vp.name} Search all`, vp);
      await page.keyboard.press("Escape");

      await page
        .getByRole("button", { name: "Shortcuts", exact: true })
        .click();
      const shortcutsDialog = page.getByRole("dialog", {
        name: "Keyboard shortcuts",
      });
      await assertDialogFits(shortcutsDialog, `${vp.name} Shortcuts`, vp);
      await page.keyboard.press("Escape");
    }
  });
}
