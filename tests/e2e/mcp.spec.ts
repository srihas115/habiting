import { test, expect } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";
import { emptyTracker } from "../../src/features/local-tracker/model";

test("MCP setup explains access and handles a failed token request without copying it", async ({
  page,
  context,
}) => {
  const cloud = cloudFixture();
  cloud.seed(emptyTracker("UTC", new Date()));
  await cloud.attach(context);
  await page.route("**/api/mobile/auth?format=json", (route) =>
    route.fulfill({ status: 503, json: { error: "Unavailable" } }),
  );
  await page.goto("/habits");
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  const setup = page.getByRole("region", { name: "AI & MCP" });
  await expect(setup).toContainText(
    "ChatGPT needs a private tunnel or OAuth setup",
  );
  await expect(setup).toContainText("Signing out here does not revoke it");
  await setup.getByRole("button", { name: "Copy MCP token" }).click();
  await expect(setup.getByRole("status")).toContainText(
    "Could not generate token",
  );
  await expect(
    setup.getByRole("button", { name: "Copy MCP token" }),
  ).toBeEnabled();
});
