import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("guest tracking links to account setup without fabricating a login", async ({
  page,
}) => {
  test.skip(!!process.env.DESCOPE_PROJECT_ID, "Unconfigured deployment case");
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Email sign-in is being connected." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toHaveCount(0);
  const state = await page.request.get("/api/auth/session");
  expect(await state.json()).toEqual({
    configured: false,
    authenticated: false,
  });
  expect(state.headers()["cache-control"]).toContain("no-store");
  await page
    .getByRole("link", { name: "Continue to your local habits" })
    .click();
  await expect(page).toHaveURL(/\/habits$/);
});

test("unconfigured auth endpoints fail closed and unsupported methods cannot sign in", async ({
  request,
}) => {
  test.skip(!!process.env.DESCOPE_PROJECT_ID, "Unconfigured deployment case");
  for (const path of ["begin", "complete", "refresh", "logout"]) {
    const response = await request.post(`/api/auth/${path}`);
    expect(response.status()).toBe(503);
    expect(response.headers()["set-cookie"]).toBeUndefined();
  }
  expect((await request.get("/api/auth/begin")).status()).toBe(405);
  const callback = await request.post("/api/auth/complete", {
    data: { authenticated: true },
  });
  expect(callback.status()).toBe(503);
  expect(callback.headers()["set-cookie"]).toBeUndefined();
});

test.describe("configured auth", () => {
  test.skip(
    !process.env.DESCOPE_PROJECT_ID,
    "Requires synthetic configured server",
  );
  test("cookie transport and incomplete sessions fail closed", async ({
    context,
  }) => {
    const request = context.request;
    const base = "http://127.0.0.1:3000";
    const start = await request.post("/api/auth/begin", {
      headers: { Origin: base },
    });
    expect(start.status()).toBe(200);
    const { nonce } = await start.json();
    const state = (await context.cookies()).find(
      (cookie) => cookie.name === "habiting_login_state",
    );
    expect(state).toMatchObject({
      value: nonce,
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
    });
    expect(state!.expires).toBeGreaterThan(Date.now() / 1000);
    expect(
      (
        await request.post("/api/auth/complete", {
          headers: { Origin: "https://foreign.example" },
          data: { nonce },
        })
      ).status(),
    ).toBe(403);
    const denied = await request.post("/api/auth/complete", {
      headers: { Origin: base },
      data: { nonce, sessionToken: "not-a-jwt", refreshToken: "not-a-jwt" },
    });
    expect(denied.status()).toBe(401);
    const session = await request.get("/api/auth/session");
    expect(await session.json()).toMatchObject({ authenticated: false });
    expect(
      (await context.cookies()).some(
        (cookie) => cookie.name === "habiting_session",
      ),
    ).toBe(false);
  });
  test("account UI restores, renews and signs out using server responses", async ({
    page,
  }) => {
    // Synthetic HTTP responses verify the UI lifecycle only, not live provider authentication.
    let authenticated = false;
    let renewals = 0;
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({
        json: {
          configured: true,
          authenticated,
          canRefresh: !authenticated,
          expiresAt: Math.floor(Date.now() / 1000) + 600,
        },
      }),
    );
    await page.route("**/api/auth/refresh", (route) => {
      authenticated = true;
      renewals++;
      return route.fulfill({
        json: {
          authenticated: true,
          expiresAt: Math.floor(Date.now() / 1000) + 600,
        },
      });
    });
    await page.route("**/api/auth/logout", (route) => {
      authenticated = false;
      return route.fulfill({ json: { authenticated: false, revoked: true } });
    });
    await page.goto("/account");
    await expect(
      page.getByText("You’re signed in.", { exact: true }),
    ).toBeVisible();
    expect(renewals).toBe(1);
    await page.reload();
    await expect(
      page.getByText("You’re signed in.", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("You’re signed out");
    expect(await page.evaluate(() => localStorage.getItem("DSR"))).toBeNull();
  });
});

test("callback errors are fixed messages and query content never becomes HTML", async ({
  page,
}) => {
  await page.goto("/login?error=callback");
  await expect(
    page.getByRole("alert").filter({ hasText: "That sign-in" }),
  ).toContainText("Start again");
  await page.goto("/login?error=%3Cscript%3Euntrusted%3C%2Fscript%3E");
  await expect(page.locator("main")).not.toContainText("untrusted");
});

for (const width of [320, 390, 1440]) {
  for (const theme of ["light", "dark"] as const) {
    test(`account pages ${width}px ${theme}: readable and accessible`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      for (const path of ["/login", "/account"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        );
        if (path === "/login")
          await page.screenshot({
            path: `test-results/login-${width}-${theme}.png`,
            fullPage: true,
          });
      }
    });
  }
}
