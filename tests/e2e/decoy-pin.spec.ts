import { expect, test, type Page } from "@playwright/test";
import {
  applyCommand,
  emptyTracker,
} from "../../src/features/local-tracker/model";
import { createPinHash } from "../../src/features/local-tracker/pin";
import { cloudFixture } from "../fixtures/cloud";

async function enterPin(page: Page, pin: string) {
  const dialog = page.getByRole("dialog");
  for (const digit of pin) {
    await dialog.getByRole("button", { name: digit, exact: true }).click();
  }
}

async function openSettingsCategory(page: Page, name: string) {
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Settings categories" })
    .getByRole("button", { name, exact: true })
    .click();
}

test("supports specific and any-wrong decoy PINs without exposing real hidden items", async ({
  context,
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  let seq = 0;
  const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

  const realHash = await createPinHash("1234");
  let data = emptyTracker("UTC", now);
  data = applyCommand(
    data,
    { type: "preferences", hiddenPasswordHash: realHash, expectedToday: today },
    { now, id },
  );
  data = applyCommand(
    data,
    {
      type: "add",
      expectedToday: today,
      input: {
        name: "Secret real habit",
        trackingType: "boolean",
        target: 1,
        unit: "",
      },
    },
    { now, id },
  );
  data = applyCommand(
    data,
    {
      type: "habitHidden",
      habitId: data.habits[0]!.id,
      hidden: true,
      expectedToday: today,
    },
    { now, id },
  );
  data = applyCommand(
    data,
    {
      type: "quitAdd",
      mode: "automatic",
      expectedToday: today,
      input: { name: "Secret real quit" },
    },
    { now, id },
  );
  data = applyCommand(
    data,
    {
      type: "quitHidden",
      quitId: data.quits![0]!.id,
      hidden: true,
      expectedToday: today,
    },
    { now, id },
  );

  const fixture = cloudFixture();
  fixture.seed(data);
  await fixture.attach(context);

  await page.goto("/habits");

  // Configure specific decoy PIN (4321) gated behind real PIN (1234).
  await openSettingsCategory(page, "PIN & lock");
  await expect(page.getByRole("heading", { name: "Decoy PIN" })).toBeVisible();
  await expect(
    page.getByRole("radio", { name: /Specific decoy PIN/ }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Manage decoy PIN" }).click();
  await enterPin(page, "1234");

  await page.getByRole("radio", { name: /Specific decoy PIN/ }).check();
  await page.getByRole("button", { name: "Set decoy PIN" }).click();

  // Rejects reusing the real PIN as decoy.
  await enterPin(page, "1234");
  await expect(
    page.getByText("Decoy PIN must be different from your real PIN."),
  ).toBeVisible();

  await enterPin(page, "4321");
  await enterPin(page, "4321");
  await expect(
    page.getByRole("button", { name: "Change decoy PIN" }),
  ).toBeVisible();

  // Open Hidden items: wrong PIN (5555) still fails in specific mode.
  await openSettingsCategory(page, "Hidden items");
  await page.getByRole("button", { name: "Unlock Hidden Habits" }).click();
  await enterPin(page, "5555");
  await expect(page.getByText("Incorrect PIN. Try again.")).toBeVisible();

  // Entering decoy PIN (4321) silently shows an empty hidden list.
  await enterPin(page, "4321");
  const hiddenPanel = page.getByRole("region", { name: "Hidden Habits" });
  await expect(hiddenPanel).toContainText("No hidden habits or quits.");
  await expect(hiddenPanel).not.toContainText("Secret real habit");
  await expect(hiddenPanel).not.toContainText("Secret real quit");
  await expect(hiddenPanel).not.toContainText(/decoy/i);

  // Lock and unlock with real PIN (1234) reveals real hidden items.
  await hiddenPanel.getByRole("button", { name: "Lock Hidden Habits" }).click();
  await hiddenPanel
    .getByRole("button", { name: "Unlock Hidden Habits" })
    .click();
  await enterPin(page, "1234");
  await expect(hiddenPanel).toContainText("Secret real habit");
  await expect(hiddenPanel).toContainText("Secret real quit");
  await hiddenPanel.getByRole("button", { name: "Lock Hidden Habits" }).click();

  // Switch to Any wrong PIN + Sample habits & quits.
  await openSettingsCategory(page, "PIN & lock");
  await page.getByRole("button", { name: "Manage decoy PIN" }).click();
  await enterPin(page, "1234");
  await page.getByRole("radio", { name: /Any wrong PIN/ }).check();
  await page.getByRole("radio", { name: /Sample habits & quits/ }).check();
  await page.getByRole("button", { name: "Done" }).click();

  // Any wrong PIN (9999) now opens harmless sample habits & quits.
  await openSettingsCategory(page, "Hidden items");
  await page.getByRole("button", { name: "Unlock Hidden Habits" }).click();
  await enterPin(page, "9999");
  await expect(hiddenPanel).not.toContainText("No hidden habits or quits.");
  await expect(hiddenPanel).not.toContainText("Secret real habit");
  await expect(hiddenPanel).not.toContainText("Secret real quit");
  await expect(hiddenPanel).not.toContainText(/decoy/i);
  await expect(hiddenPanel.getByRole("article")).toHaveCount(4);
});
