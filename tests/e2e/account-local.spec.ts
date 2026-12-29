import { test, expect, type Page } from "@playwright/test";
import { signedIn } from "../fixtures/cloud";
import { emptyTracker } from "../../src/features/local-tracker/model";
async function setup(page: Page) {
  await page.goto("/habits");
  await page.getByLabel("Your timezone", { exact: true }).selectOption("UTC");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();
}
async function add(page: Page, counter = false) {
  await page.getByRole("button", { name: "New habit", exact: true }).click();
  await page
    .getByLabel("Habit name", { exact: true })
    .fill("Account-local synthetic habit");
  if (counter) {
    await page.getByLabel("Tracking", { exact: true }).click();
    await page.getByRole("option", { name: "Counter" }).click();
    await page.getByLabel("Daily target", { exact: true }).fill("3");
  }
  await page.getByRole("button", { name: "Save habit", exact: true }).click();
  await expect(
    page.getByRole("article", { name: "Account-local synthetic habit" }),
  ).toBeVisible();
}
test("dev works without a database and locks browser history to the same Google account", async ({
  context,
  page,
}) => {
  await signedIn(context, "synthetic-local-A");
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/tracker") && request.method() === "POST")
      writes.push(request.url());
  });
  await setup(page);
  await add(page);
  await expect(
    page.getByText(/Saved in this browser · Cloud sync is not connected/),
  ).toBeVisible();
  const box = page.getByRole("checkbox", {
    name: "Mark Account-local synthetic habit complete",
  });
  await box.check();
  // The checkbox ticks immediately; wait for the save to finish before reloading.
  await expect(box).not.toHaveAttribute("aria-busy", "true");
  await expect(box).toBeEnabled();
  await page.reload();
  await expect(
    page.getByRole("checkbox", {
      name: "Mark Account-local synthetic habit complete",
    }),
  ).toBeChecked();
  expect(writes).toEqual([]);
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
  await page.goto("/habits");
  await expect(page).toHaveURL(/\/login$/);
  await signedIn(context, "synthetic-local-B");
  await page.goto("/habits");
  await expect(page.getByLabel("Your timezone", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("article", { name: "Account-local synthetic habit" }),
  ).toHaveCount(0);
  await signedIn(context, "synthetic-local-A");
  await page.goto("/habits");
  await expect(
    page.getByRole("checkbox", {
      name: "Mark Account-local synthetic habit complete",
    }),
  ).toBeChecked();
});
test("authenticated local counters serialize across two tabs", async ({
  context,
  page,
}) => {
  await signedIn(context, "synthetic-local-concurrent");
  await setup(page);
  await add(page, true);
  const other = await context.newPage();
  await other.goto("/habits");
  const button = (p: Page) =>
    p.getByRole("button", {
      name: "Increase Account-local synthetic habit",
      exact: true,
    });
  await expect(button(other)).toBeVisible();
  await Promise.all([button(page).click(), button(other).click()]);
  await expect(page.getByLabel("Daily progress", { exact: true })).toHaveText(
    "66.67%",
  );
  await expect(other.getByLabel("Daily progress", { exact: true })).toHaveText(
    "66.67%",
  );
});
test("an existing dev archive is claimed only after explicit import", async ({
  context,
  page,
}) => {
  await signedIn(context, "synthetic-local-import-A");
  const raw = JSON.stringify(emptyTracker("America/Chicago"));
  await page.addInitScript(
    (raw) => localStorage.setItem("habiting.local-tracker.v1", raw),
    raw,
  );
  await page.goto("/habits");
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
  await signedIn(context, "synthetic-local-import-B");
  await page.goto("/habits");
  await expect(
    page.getByRole("button", { name: "Import browser history to my account" }),
  ).toHaveCount(0);
});

test("account-local backups require explicit browser-only replacement", async ({
  context,
  page,
}) => {
  await signedIn(context, "synthetic-local-backup");
  await setup(page);
  await add(page);
  await page
    .getByRole("checkbox", {
      name: "Mark Account-local synthetic habit complete",
    })
    .check();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Backup & restore", exact: true })
    .click();
  const saved = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download backup", exact: true })
    .click();
  const file = await (await saved).path();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await page
    .getByRole("checkbox", {
      name: "Mark Account-local synthetic habit complete",
    })
    .uncheck();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name: "Backup & restore", exact: true })
    .click();
  await page
    .getByLabel("Restore a habiting backup", { exact: false })
    .setInputFiles(file!);
  await expect(
    page.getByRole("heading", { name: "Replace this browser’s history?" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Replace browser history", exact: true })
    .click();
  await page.getByRole("tab", { name: "Habits", exact: true }).click();
  await expect(
    page.getByRole("checkbox", {
      name: "Mark Account-local synthetic habit complete",
    }),
  ).toBeChecked();
});
