import { expect, test, type Locator, type Page } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

const viewports = [
  // Core aspect ratios & desktop/tablet classes
  { name: "small-phone-9x16", width: 320, height: 568 },
  { name: "phone-portrait-9x19.5", width: 390, height: 844 },
  { name: "large-phone-9x19.5", width: 430, height: 932 },
  { name: "phone-landscape-19.5x9", width: 844, height: 390 },
  { name: "square-1x1", width: 600, height: 600 },
  { name: "tablet-portrait-3x4", width: 768, height: 1024 },
  { name: "tablet-landscape-4x3", width: 1024, height: 768 },
  { name: "laptop-16x9", width: 1280, height: 720 },
  { name: "laptop-16x10", width: 1440, height: 900 },
  { name: "ultrawide-21x9", width: 2560, height: 1080 },
  // Popular iPhone & Android device logical viewports
  { name: "iphone-se-3rd-16x9", width: 375, height: 667 },
  { name: "iphone-13-mini-19.5x9", width: 375, height: 812 },
  { name: "iphone-15-16-19.5x9", width: 393, height: 852 },
  { name: "iphone-16-pro-19.6x9", width: 402, height: 874 },
  { name: "iphone-16-pro-max-19.6x9", width: 440, height: 956 },
  { name: "galaxy-s24-s25-19.5x9", width: 360, height: 780 },
  { name: "galaxy-a55-20x9", width: 360, height: 800 },
  { name: "pixel-8-9-20x9", width: 412, height: 915 },
  { name: "xperia-tall-21x9", width: 360, height: 840 },
  { name: "galaxy-fold-cover-23x9", width: 344, height: 882 },
  { name: "galaxy-fold-inner", width: 882, height: 748 },
  { name: "pixel-fold-inner", width: 850, height: 870 },
  { name: "android-landscape-20x9", width: 915, height: 412 },
] as const;

const screenshotsDir = process.env.LAYOUT_SCREENSHOT_DIR;

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return (
    a.x < b.x + b.width - 1 &&
    a.x + a.width > b.x + 1 &&
    a.y < b.y + b.height - 1 &&
    a.y + a.height > b.y + 1
  );
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    overflow.scrollWidth,
    `${label}: horizontal overflow (${overflow.scrollWidth} > ${overflow.clientWidth})`,
  ).toBeLessThanOrEqual(overflow.clientWidth);
}

async function expectInViewport(
  locator: Locator,
  viewport: { width: number; height: number },
  label: string,
  requireBottomInside = true,
) {
  await expect(locator, `${label}: visible`).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label}: bounding box`).not.toBeNull();
  expect(box!.x, `${label}: left edge >= 0`).toBeGreaterThanOrEqual(-1);
  expect(
    box!.x + box!.width,
    `${label}: right edge <= ${viewport.width}`,
  ).toBeLessThanOrEqual(viewport.width + 1);
  expect(box!.y, `${label}: top edge >= 0`).toBeGreaterThanOrEqual(-1);
  if (requireBottomInside) {
    expect(
      box!.y + box!.height,
      `${label}: bottom edge <= ${viewport.height}`,
    ).toBeLessThanOrEqual(viewport.height + 1);
  }
  return box!;
}

async function setupSeededTracker(page: Page) {
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  // Add one counter habit so the card + summary are both present.
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page.getByLabel("Habit name", { exact: true }).fill("Read pages");
  await page.getByLabel("Tracking", { exact: true }).click();
  await page.getByRole("option", { name: "Counter" }).click();
  await page.getByLabel("Daily target", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  await expect(page.getByRole("article", { name: "Read pages" })).toBeVisible();

  // Add one daily check-in quit.
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await page.getByRole("button", { name: "New quit", exact: true }).click();
  await page.getByLabel("What are you quitting?").fill("Sugar");
  await page.getByRole("radio", { name: "Daily check-in" }).check();
  await page.getByRole("button", { name: "Start quitting" }).click();
  await expect(page.getByRole("article", { name: "Sugar" })).toBeVisible();

  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(page.locator("#panel-habits")).toBeVisible();
}

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

for (const vp of viewports) {
  test(`${vp.name} (${vp.width}x${vp.height}): all tabs, nav, dialogs and fold fit`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await setupSeededTracker(page);

    if (vp.width < 1024) {
      const logo = page.locator("header .brand-mark");
      const box = await expectInViewport(logo, vp, "themed header logo");
      expect(box.y).toBeGreaterThanOrEqual(vp.height <= 500 ? 12 : 32);
      await expect(logo).toHaveCSS(
        "background-color",
        await page
          .getByRole("button", { name: "New habit", exact: true })
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      );
    }

    // 1. All 5 primary nav tabs are inside the viewport and non-overlapping.
    const tabNames = [
      "Habits",
      "Quit",
      "Progress",
      "Yearly",
      "Settings",
    ] as const;
    const tabBoxes = [];
    for (const name of tabNames) {
      const tab = page.getByRole("tab", { name, exact: true });
      const box = await expectInViewport(tab, vp, `${vp.name} tab ${name}`);
      expect(
        box.height,
        `${vp.name} tab ${name} >= 44px`,
      ).toBeGreaterThanOrEqual(44);
      tabBoxes.push(box);
    }
    for (let i = 0; i < tabBoxes.length; i++) {
      for (let j = i + 1; j < tabBoxes.length; j++) {
        expect(
          overlaps(tabBoxes[i], tabBoxes[j]),
          `${vp.name}: tabs ${tabNames[i]} and ${tabNames[j]} overlap`,
        ).toBe(false);
      }
    }

    // 2. Desktop sidebar Search all control stays visible and clear of nav.
    if (vp.width >= 1024) {
      const searchAll = page.getByRole("button", {
        name: "Search all",
        exact: true,
      });
      const searchAllBox = await expectInViewport(
        searchAll,
        vp,
        `${vp.name} Search all`,
      );
      for (const tabBox of tabBoxes) {
        expect(
          overlaps(tabBox, searchAllBox),
          `${vp.name}: tab overlaps Search all`,
        ).toBe(false);
      }
    }

    // 3. Habits tab: zero overflow, date + search alignment, key elements above fold.
    await expectNoHorizontalOverflow(page, `${vp.name} habits`);
    const dateBox = await expectInViewport(
      page.getByLabel("Tracking date", { exact: true }),
      vp,
      `${vp.name} date input`,
    );
    const searchBox = await expectInViewport(
      page.getByRole("searchbox", { name: "Search habits" }),
      vp,
      `${vp.name} search habits`,
    );
    expect(
      overlaps(dateBox, searchBox),
      `${vp.name}: date input overlaps Search habits`,
    ).toBe(false);
    if (vp.width >= 1024) {
      const searchInput = page.getByRole("searchbox", {
        name: "Search habits",
      });
      expect(
        Math.abs(searchBox.width - 280),
        `${vp.name}: Search habits starts compact at 280px`,
      ).toBeLessThanOrEqual(2);
      await searchInput.fill("Read");
      expect(
        Math.abs((await searchInput.boundingBox())!.width - 280),
        `${vp.name}: short query keeps compact width`,
      ).toBeLessThanOrEqual(2);
      await searchInput.fill(
        "Read pages and review notes every morning before work",
      );
      const expandedBox = (await searchInput.boundingBox())!;
      expect(
        expandedBox.width,
        `${vp.name}: long query expands Search habits`,
      ).toBeGreaterThan(340);
      expect(
        Math.abs(expandedBox.y - dateBox.y),
        `${vp.name}: expanded Search habits stays inline`,
      ).toBeLessThanOrEqual(2);
      expect(
        expandedBox.x + expandedBox.width,
        `${vp.name}: expanded Search habits stays inside viewport`,
      ).toBeLessThanOrEqual(vp.width + 1);
      await searchInput.fill("");
      expect(
        Math.abs((await searchInput.boundingBox())!.width - 280),
        `${vp.name}: clearing query returns to compact width`,
      ).toBeLessThanOrEqual(2);
    }
    if (vp.width > 600) {
      expect(
        Math.abs(searchBox.y - dateBox.y),
        `${vp.name}: Search habits inline with date`,
      ).toBeLessThanOrEqual(2);
    } else {
      expect(
        searchBox.y,
        `${vp.name}: Search habits wrapped below date`,
      ).toBeGreaterThanOrEqual(dateBox.y + dateBox.height - 1);
    }
    const summaryBox = await expectInViewport(
      page.getByRole("region", { name: "Daily summary" }),
      vp,
      `${vp.name} summary`,
      false,
    );
    expect(
      searchBox.y + searchBox.height,
      `${vp.name}: Search habits above Daily summary`,
    ).toBeLessThanOrEqual(summaryBox.y + 1);
    await expectInViewport(
      page.getByRole("button", { name: "New habit", exact: true }),
      vp,
      `${vp.name} New habit`,
    );
    if (vp.height >= 720) {
      // Standard laptop / portrait phone / tablet should show the first habit card without scrolling.
      const cardBox = await page
        .getByRole("article", { name: "Read pages" })
        .boundingBox();
      expect(cardBox, `${vp.name} habit card`).not.toBeNull();
      expect(
        cardBox!.y,
        `${vp.name}: first habit card starts in viewport`,
      ).toBeLessThan(vp.height - (vp.width < 1024 ? 72 : 0));
    }

    if (screenshotsDir) {
      await page.screenshot({
        path: `${screenshotsDir}/${vp.name}-habits.png`,
      });
    }

    // 4. Habits: New habit modal & Stats modal fit without horizontal clipping.
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    const habitDialog = page.getByRole("dialog", { name: "New habit" });
    await expect(habitDialog).toBeVisible();
    expect(
      await habitDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      `${vp.name}: New habit dialog no horizontal overflow`,
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(habitDialog).toHaveCount(0);

    await page.getByRole("button", { name: "Activity for Read pages" }).click();
    const statsDialog = page.getByRole("dialog", {
      name: "Stats for Read pages",
    });
    await expect(statsDialog).toBeVisible();
    expect(
      await statsDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      `${vp.name}: Stats dialog no horizontal overflow`,
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(statsDialog).toHaveCount(0);

    // 5. Quit tab: zero overflow, New quit, search, and expanded Milestones dialog.
    await page.getByRole("tab", { name: "Quit", exact: true }).click();
    await expectNoHorizontalOverflow(page, `${vp.name} quit`);
    await expectInViewport(
      page.getByRole("button", { name: "New quit", exact: true }),
      vp,
      `${vp.name} New quit`,
    );
    const quitSearchBox = await expectInViewport(
      page.getByRole("searchbox", { name: "Search quits" }),
      vp,
      `${vp.name} Search quits`,
    );
    if (vp.width >= 1024) {
      const quitSearch = page.getByRole("searchbox", { name: "Search quits" });
      expect(
        Math.abs(quitSearchBox.width - 280),
        `${vp.name}: Search quits starts compact at 280px`,
      ).toBeLessThanOrEqual(2);
      await quitSearch.fill("Sugar");
      expect(
        Math.abs((await quitSearch.boundingBox())!.width - 280),
        `${vp.name}: short quit query keeps compact width`,
      ).toBeLessThanOrEqual(2);
      await quitSearch.fill(
        "Late night scrolling on social media apps before going to sleep",
      );
      const expandedQuitBox = (await quitSearch.boundingBox())!;
      expect(
        expandedQuitBox.width,
        `${vp.name}: long quit query expands Search quits`,
      ).toBeGreaterThan(340);
      expect(
        expandedQuitBox.x + expandedQuitBox.width,
        `${vp.name}: expanded Search quits stays inside viewport`,
      ).toBeLessThanOrEqual(vp.width + 1);
      await quitSearch.fill("");
      expect(
        Math.abs((await quitSearch.boundingBox())!.width - 280),
        `${vp.name}: clearing quit query returns to compact width`,
      ).toBeLessThanOrEqual(2);
    }
    if (vp.height >= 720) {
      const quitBox = await page
        .getByRole("article", { name: "Sugar" })
        .boundingBox();
      expect(quitBox!.y, `${vp.name}: first quit card in view`).toBeLessThan(
        vp.height - (vp.width < 1024 ? 72 : 0),
      );
    }

    await page.getByRole("button", { name: "New quit", exact: true }).click();
    const quitDialog = page.getByRole("dialog", { name: "New quit" });
    await quitDialog.getByRole("button", { name: /^Milestones/ }).click();
    await expect(
      quitDialog.getByRole("button", { name: "Reset default", exact: true }),
    ).toBeVisible();
    const amountBox = await quitDialog
      .getByLabel("Milestone amount")
      .boundingBox();
    const unitBox = await quitDialog.getByLabel("Milestone unit").boundingBox();
    expect(amountBox!.y, `${vp.name}: milestone amount/unit row`).toBe(
      unitBox!.y,
    );
    const addBox = await quitDialog
      .getByRole("button", { name: "Add", exact: true })
      .boundingBox();
    const resetBox = await quitDialog
      .getByRole("button", { name: "Reset default", exact: true })
      .boundingBox();
    expect(addBox!.y, `${vp.name}: Add and Reset default share row`).toBe(
      resetBox!.y,
    );
    expect(
      await quitDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      `${vp.name}: New quit dialog no horizontal overflow`,
    ).toBe(true);
    await page.keyboard.press("Escape");

    // 6. Progress tab.
    await page.getByRole("tab", { name: "Progress", exact: true }).click();
    await expectNoHorizontalOverflow(page, `${vp.name} progress`);
    await expectInViewport(
      page.getByRole("heading", { name: "Progress", exact: true }),
      vp,
      `${vp.name} Progress heading`,
    );

    await page.getByRole("tab", { name: "Yearly", exact: true }).click();
    await expectNoHorizontalOverflow(page, `${vp.name} yearly`);
    await expectInViewport(
      page.getByRole("button", { name: "Next year", exact: true }),
      vp,
      `${vp.name} year switcher`,
    );

    // 7. Settings tab.
    await page.getByRole("tab", { name: "Settings", exact: true }).click();
    await expectNoHorizontalOverflow(page, `${vp.name} settings`);
    await expectInViewport(
      page.getByRole("searchbox", { name: "Search settings" }),
      vp,
      `${vp.name} Search settings`,
    );

    // 8. Keyboard shortcuts dialog (desktop / Ctrl+/).
    if (vp.width >= 1024) {
      await page.keyboard.press("Control+/");
      const shortcutsDialog = page.getByRole("dialog", {
        name: "Keyboard shortcuts",
      });
      await expect(shortcutsDialog).toBeVisible();
      expect(
        await shortcutsDialog.evaluate(
          (el) => el.scrollWidth <= el.clientWidth,
        ),
        `${vp.name}: Shortcuts dialog no horizontal overflow`,
      ).toBe(true);
      await page.keyboard.press("Escape");
    }
  });
}
