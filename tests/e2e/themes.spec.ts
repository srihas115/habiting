import { chromium, expect, test, type Page } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

async function setup(page: Page) {
  await page.goto("/habits");
  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
}

test("switches color palette themes while keeping neutral gray surfaces and persists on reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setup(page);
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Themes", exact: true }),
  ).toBeVisible();

  for (const name of [
    "Hunter Green",
    "Sage & Cream",
    "Midnight & Lime",
    "Lavender & Indigo",
    "Ocean Blue",
    "Terracotta & Sand",
    "Mint & Charcoal",
    "Brushed Titanium",
    "Gunmetal & Electric Blue",
    "Black Steel & Gold",
  ]) {
    await expect(
      page.getByRole("radio", { name: new RegExp(name) }),
    ).toBeVisible();
  }

  // Explicitly choose Light mode first, then Ocean Blue.
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByRole("radio", { name: "Light" }).check();
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByRole("radio", { name: /Ocean Blue/ }).check();

  const lightVars = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return {
      palette: document.documentElement.dataset.palette,
      primary: s.getPropertyValue("--primary").trim(),
      bg: s.getPropertyValue("--background").trim(),
    };
  });
  expect(lightVars.palette).toBe("ocean");
  expect(lightVars.primary.toLowerCase()).toBe("#3269c7");
  expect(lightVars.bg.toLowerCase()).toBe("#f7f8fa");

  const manifest = page.locator('head link[rel="manifest"]');
  await expect(manifest).toHaveAttribute(
    "href",
    "/touch-icon/ocean-light.webmanifest",
  );
  const icon = page.locator('head link[rel="apple-touch-icon"]');
  await expect(icon).toHaveAttribute("href", "/touch-icon/ocean-light.png");

  // Reload preserves Ocean Blue via the pre-paint initializer.
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.dataset.palette ?? ""),
    )
    .toBe("ocean");

  await expect(icon).toHaveAttribute("href", "/touch-icon/ocean-light.png");

  await expect(manifest).toHaveAttribute(
    "href",
    "/touch-icon/ocean-light.webmanifest",
  );

  // Switch to Dark mode + Midnight & Lime; background stays neutral dark gray.
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Appearance", exact: true }).click();
  await page.getByRole("radio", { name: "Dark", exact: true }).check();
  await page.getByRole("radio", { name: /Midnight & Lime/ }).check();

  const darkVars = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return {
      palette: document.documentElement.dataset.palette,
      theme: document.documentElement.dataset.theme,
      primary: s.getPropertyValue("--primary").trim(),
      bg: s.getPropertyValue("--background").trim(),
    };
  });
  expect(darkVars.palette).toBe("midnight");
  expect(darkVars.theme).toBe("dark");
  expect(darkVars.primary.toLowerCase()).toBe("#c5f467");
  expect(darkVars.bg.toLowerCase()).toBe("#101113");

  await expect(icon).toHaveAttribute("href", "/touch-icon/midnight-dark.png");
  const pixel = await icon.evaluate(async (link: HTMLLinkElement) => {
    const image = new Image();
    image.src = link.href;
    await image.decode();
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  });
  expect(pixel).toEqual([197, 244, 103, 255]);

  await expect(manifest).toHaveAttribute(
    "href",
    "/touch-icon/midnight-dark.webmanifest",
  );
  const favicon = page.locator('head link[rel="icon"]');
  await expect(favicon).toHaveAttribute(
    "href",
    "/touch-icon/midnight-dark-favicon.png",
  );
  const faviconPixels = await favicon.evaluate(
    async (link: HTMLLinkElement) => {
      const image = new Image();
      image.src = link.href;
      await image.decode();
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return {
        corner: Array.from(ctx.getImageData(0, 0, 1, 1).data),
        fill: Array.from(ctx.getImageData(96, 16, 1, 1).data),
      };
    },
  );
  expect(faviconPixels.corner[3]).toBe(0);
  expect(faviconPixels.fill).toEqual([197, 244, 103, 255]);
  const response = await page.request.get(
    (await manifest.getAttribute("href"))!,
  );
  expect(response.headers()["content-type"]).toContain(
    "application/manifest+json",
  );
  const app = await response.json();
  expect(app).toMatchObject({
    id: "/",
    start_url: "/habits",
    scope: "/",
    display: "standalone",
    theme_color: "#c5f467",
  });
  const { icons } = app;
  for (const [width, purpose] of [
    [192, "any"],
    [512, "any maskable"],
  ] as const) {
    const src = `/touch-icon/midnight-dark-${width}.png`;
    expect(icons).toContainEqual({
      src,
      sizes: `${width}x${width}`,
      type: "image/png",
      purpose,
    });
    const image = await page.request.get(src);
    expect(image.headers()["content-type"]).toBe("image/png");
    const png = await image.body();
    expect(png.readUInt32BE(16)).toBe(width);
    expect(png.readUInt32BE(20)).toBe(width);
  }

  // No horizontal overflow on narrow 320px phones.
  await page.setViewportSize({ width: 320, height: 700 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1,
  );
  expect(overflow).toBe(false);
});

test("Chrome reports no web app installability errors", async ({ baseURL }) => {
  // The default isolated context blocks installation in incognito mode.
  const context = await chromium.launchPersistentContext("", {
    channel: process.env.PLAYWRIGHT_CHANNEL,
    baseURL,
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await page.locator('link[rel="manifest"]').waitFor({ state: "attached" });
    const session = await context.newCDPSession(page);
    const { installabilityErrors } = await session.send(
      "Page.getInstallabilityErrors",
    );
    expect(installabilityErrors).toEqual([]);
  } finally {
    await context.close();
  }
});
