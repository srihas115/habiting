import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const configured = !!process.env.GOOGLE_CLIENT_ID;

test("guest tracking links to account setup without fabricating a login", async ({
  page,
}) => {
  test.skip(configured, "Unconfigured deployment case");
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Google sign-in is being connected." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Continue to your local habits" })
    .click();
  await expect(page).toHaveURL(/\/habits$/);
});

test("unconfigured auth endpoints fail closed", async ({ request }) => {
  test.skip(configured, "Unconfigured deployment case");
  for (const path of ["session", "csrf", "providers", "signin/google"]) {
    const response = await request.get(`/api/auth/${path}`);
    expect(response.status()).toBe(503);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["set-cookie"]).toBeUndefined();
  }
  const callback = await request.post("/api/auth/callback/google", {
    form: { code: "forged" },
  });
  expect(callback.status()).toBe(503);
  expect(callback.headers()["set-cookie"]).toBeUndefined();
});

test.describe("configured Google sign-in (synthetic client)", () => {
  test.skip(!configured, "Requires synthetic configured server");

  test("offers Google only and stays signed out without a session", async ({
    page,
    request,
  }) => {
    expect(await (await request.get("/api/auth/providers")).json()).toEqual({
      google: expect.objectContaining({ id: "google", type: "oauth" }),
    });
    expect(await (await request.get("/api/auth/session")).json()).toEqual({});
    await page.goto("/account");
    await expect(page.getByRole("status")).toHaveText(
      "You’re not signed in on this browser.",
    );
    await page.goto("/login");
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
  });

  test("sign-in redirects to Google with PKCE, state and the exact callback", async ({
    page,
  }) => {
    let target: URL | undefined;
    await page.route("https://accounts.google.com/**", (route) => {
      target = new URL(route.request().url());
      return route.fulfill({ body: "synthetic Google stop" });
    });
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect.poll(() => target?.pathname).toBe("/o/oauth2/v2/auth");
    const params = target!.searchParams;
    expect(params.get("client_id")).toBe(process.env.GOOGLE_CLIENT_ID);
    expect(params.get("redirect_uri")).toBe(
      `${process.env.NEXTAUTH_URL!.replace(/\/$/, "")}/api/auth/callback/google`,
    );
    expect(params.get("scope")).toBe("openid email profile");
    expect(params.get("code_challenge_method")).toBe("S256");
    expect(params.get("state")).toBeTruthy();
    expect(params.get("prompt")).toBe("select_account");
    const cookies = await page.context().cookies();
    const pkce = cookies.find((c) => c.name.endsWith("pkce.code_verifier"));
    expect(pkce).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  });

  test("a forged callback never creates a session", async ({ page }) => {
    await page.goto("/api/auth/callback/google?code=forged&state=forged-state");
    await expect(page).toHaveURL(/\/login\?.*error=OAuthCallback/);
    await expect(
      page.getByRole("alert").filter({ hasText: "did not finish" }),
    ).toBeVisible();
    expect(
      (await page.context().cookies()).some((c) =>
        c.name.endsWith("session-token"),
      ),
    ).toBe(false);
  });

  test("a forged session cookie is rejected", async ({ page, context }) => {
    await context.addCookies([
      {
        name: "next-auth.session-token",
        value: "not-a-valid-encrypted-token",
        url: process.env.NEXTAUTH_URL!,
      },
    ]);
    await page.goto("/account");
    await expect(page.getByRole("status")).toHaveText(
      "You’re not signed in on this browser.",
    );
  });
});

test("callback errors are fixed messages and query content never becomes HTML", async ({
  page,
}) => {
  await page.goto("/login?error=Callback");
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
