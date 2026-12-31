import fs from "node:fs";
import path from "node:path";

/**
 * Playwright snapshot helper for capturing real habiting screens (HTML + PNG).
 *
 * Usage (with habiting running locally on http://127.0.0.1:3000):
 *   node scripts/capture-habiting.mjs
 *
 * Uses the parent repo's already-installed Playwright when run from video/.
 * Always sign in with a SYNTHETIC demo account — never capture personal data.
 */
const BASE_URL = process.env.HABITING_URL ?? "http://127.0.0.1:3000";
const OUT_DIR = path.resolve("captures");

const { chromium } = await import(
  path.resolve("../node_modules/@playwright/test/index.mjs")
);

fs.mkdirSync(OUT_DIR, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  for (const theme of ["light", "dark"]) {
    await page.addInitScript((mode) => {
      window.localStorage.setItem("habiting-theme", mode);
    }, theme);

    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.screenshot({
      path: path.join(OUT_DIR, `landing-${theme}.png`),
      fullPage: false,
    });
    const html = await page.content();
    fs.writeFileSync(path.join(OUT_DIR, `landing-${theme}.html`), html, "utf8");
    console.log(`captured landing-${theme}.{png,html}`);
  }
} finally {
  await browser.close();
}
