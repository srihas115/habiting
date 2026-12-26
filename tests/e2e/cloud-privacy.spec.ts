import { test, expect } from "@playwright/test";
import { cloudFixture, signedIn } from "../fixtures/cloud";
import { emptyTracker } from "../../src/features/local-tracker/model";

test("the same account opens the same progress in independent desktop and phone contexts", async ({
  browser,
}) => {
  const desktop = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
  });
  const phone = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  const cloud = cloudFixture();
  await cloud.attach(desktop);
  await cloud.attach(phone);
  try {
    const page = await desktop.newPage();
    await page.goto("/habits");
    await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
    await page
      .getByRole("button", { name: "Start tracking", exact: true })
      .click();
    await page.getByRole("button", { name: "New habit", exact: true }).click();
    await expect(page.getByRole("link", { name: /^habiting/ })).toHaveAttribute(
      "href",
      "/home",
    );
    const links = page.getByRole("navigation", { name: "Project links" });
    await expect(
      links.getByRole("link", { name: "GitHub", exact: true }),
    ).toHaveAttribute("href", "https://github.com/srihas115/habiting");
    await expect(
      links.getByRole("link", { name: "LinkedIn", exact: true }),
    ).toHaveAttribute("href", "https://www.linkedin.com/in/srihas115/");
    await expect(
      links.getByRole("link", { name: "Buy me a coffee", exact: true }),
    ).toHaveAttribute("href", "https://buymeacoffee.com/srihas");
    // Cloud saving is quiet: no "saved to your account" banner or email.
    await expect(page.getByText(/Saved to your Google account/)).toHaveCount(0);
    await expect(page.getByText(/Cloud sync is not connected/)).toHaveCount(0);
    await page
      .getByLabel("Habit name", { exact: true })
      .fill("Synthetic cross-device habit");
    await page.getByRole("button", { name: "Save habit", exact: true }).click();
    const mobile = await phone.newPage();
    await mobile.goto("/habits");
    await expect(
      mobile.getByRole("article", { name: "Synthetic cross-device habit" }),
    ).toBeVisible();
    await mobile
      .getByRole("checkbox", {
        name: "Mark Synthetic cross-device habit complete",
      })
      .check();
    await page.reload();
    await expect(
      page.getByRole("checkbox", {
        name: "Mark Synthetic cross-device habit complete",
      }),
    ).toBeChecked();
  } finally {
    await desktop.close();
    await phone.close();
  }
});

test("sign-out clears the real Auth.js cookie, locks other tabs, and blocks direct visits and writes", async ({
  context,
  page,
}) => {
  const cloud = cloudFixture();
  await cloud.attach(context);
  await page.goto("/habits");
  await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
  const other = await context.newPage();
  await other.goto("/habits");
  await expect(
    other.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
  // Sign out lives in Settings, not the header, once the tracker is open.
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Sign out" }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Danger zone", exact: true })
    .click();
  await page.getByRole("button", { name: "Log out…", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Log out of habiting?" })
    .getByRole("button", { name: "Sign out", exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?signedOut=1/);
  await expect(other).toHaveURL(/\/login\?signedOut=1/);
  expect(
    (await context.cookies()).some((cookie) =>
      cookie.name.includes("session-token"),
    ),
  ).toBe(false);
  await context.unroute("**/api/tracker");
  expect(
    (
      await page.request.post("/api/tracker", { data: { type: "initialize" } })
    ).status(),
  ).toBe(401);
  await page.goto("/habits");
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toHaveCount(0);
  // A different valid account never receives the earlier account's tracker.
  await signedIn(context, "synthetic-owner-B");
  await cloudFixture().attach(context);
  await signedIn(context, "synthetic-owner-B");
  await page.goto("/habits");
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
});

test("imports the old browser archive only after explicit confirmation and preserves it", async ({
  context,
  page,
}) => {
  await cloudFixture().attach(context);
  const raw = JSON.stringify(emptyTracker("America/Chicago"));
  await page.addInitScript(
    (value) => localStorage.setItem("habiting.local-tracker.v1", value),
    raw,
  );
  await page.goto("/habits");
  await expect(
    page.getByRole("heading", { name: "Bring your browser history with you." }),
  ).toBeVisible();
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Import browser history to my account" })
    .click();
  await expect(
    page.getByRole("button", { name: "New habit", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("habiting.local-tracker.v1"),
    ),
  ).toBe(raw);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("habiting.local-tracker.owner.v1"),
    ),
  ).toBeTruthy();
});

test("a failed sign-out stays locked and offers a retry until cookie removal is confirmed", async ({
  context,
  page,
}) => {
  await cloudFixture().attach(context);
  await page.goto("/habits");
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
  await context.route("**/api/auth/signout", (route) =>
    route.fulfill({ status: 500, json: { error: "synthetic failure" } }),
  );
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your habits are locked." }),
  ).toBeVisible();
  await expect(
    page.getByRole("alert").filter({ hasText: "Sign-out could not finish" }),
  ).toBeVisible();
  await expect(page.getByLabel("Your timezone", { exact: true })).toHaveCount(
    0,
  );
  await context.unroute("**/api/auth/signout");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?signedOut=1/);
});

test("another account cannot import a browser archive already claimed by the first account", async ({
  context,
  page,
}) => {
  await cloudFixture().attach(context);
  const raw = JSON.stringify(emptyTracker("UTC"));
  await page.addInitScript((value) => {
    localStorage.setItem("habiting.local-tracker.v1", value);
    localStorage.setItem(
      "habiting.local-tracker.owner.v1",
      "different-synthetic-account",
    );
  }, raw);
  await page.goto("/habits");
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Import browser history to my account" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("habiting.local-tracker.v1"),
    ),
  ).toBe(raw);
});
