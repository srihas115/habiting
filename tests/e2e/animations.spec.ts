import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { cloudFixture } from "../fixtures/cloud";

test.beforeEach(async ({ context }) => {
  await cloudFixture().attach(context);
});

test("route fade, tab fade, pop, completion wash, and button press animations work", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/habits");

  // Route template wrapper applies page-fade animation.
  const routeFade = page.locator(".page-fade").first();
  await expect(routeFade).toBeVisible();
  const routeAnim = await routeFade.evaluate(
    (el) => getComputedStyle(el).animationName,
  );
  expect(routeAnim).toBe("fadeIn");

  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  // Habits tab panel has page-fade and active press transition on buttons.
  const habitsPanel = page.locator("#panel-habits");
  await expect(habitsPanel).toHaveClass(/page-fade/);
  const newHabitBtn = page.getByRole("button", {
    name: "New habit",
    exact: true,
  });
  const btnTransition = await newHabitBtn.evaluate(
    (el) => getComputedStyle(el).transitionProperty,
  );
  expect(btnTransition).toContain("transform");

  // Add a counter habit (target 2) to verify pop and 100% summary wash.
  await newHabitBtn.click();
  await page.getByLabel("Habit name").fill("Water");
  await page.getByRole("button", { name: "Tracking" }).click();
  await page.getByRole("option", { name: "Counter" }).click();
  await page.getByLabel("Daily target").fill("2");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  const summary = page.getByRole("region", { name: "Daily summary" });
  const initialBg = await summary.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  const summaryTransition = await summary.evaluate(
    (el) => getComputedStyle(el).transitionProperty,
  );
  expect(summaryTransition).toContain("background-color");

  const increaseBtn = page.getByRole("button", { name: "Increase Water" });
  await increaseBtn.click();

  const score = page.getByLabel("Daily progress", { exact: true });
  await expect(score).toHaveText("50.00%");
  await expect(page.getByTestId("score-confetti")).toHaveCount(0);
  await expect(score).toHaveClass(/\bpop\b/);
  await expect(
    page.getByRole("article", { name: "Water" }).locator(".pop"),
  ).toHaveText("1");

  // Complete the habit so the summary background washes to the completion tint and confetti bursts.
  await increaseBtn.click();
  await expect(score).toHaveText("100.00%");
  await expect(page.getByTestId("score-confetti")).toBeAttached();
  await expect
    .poll(() => summary.evaluate((el) => getComputedStyle(el).backgroundColor))
    .not.toBe(initialBg);

  // Switch to Quit tab and verify fade + check-in pop + wash.
  await page.getByRole("tab", { name: "Quit", exact: true }).click();
  await expect(page.locator("#panel-quit")).toHaveClass(/page-fade/);

  await page.getByRole("button", { name: "New quit", exact: true }).click();
  await page.getByLabel("What are you quitting?").fill("Sugar");
  await page.getByRole("radio", { name: "Daily check-in" }).check();
  await page.getByRole("button", { name: "Start quitting" }).click();

  const quitCard = page.getByRole("article", { name: "Sugar" });
  const quitInitialBg = await quitCard.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await quitCard
    .getByRole("button", { name: "I stayed on track today" })
    .click();
  await expect(quitCard.getByText("1 day", { exact: true })).toHaveClass(
    /\bpop\b/,
  );
  await expect
    .poll(() => quitCard.evaluate((el) => getComputedStyle(el).backgroundColor))
    .not.toBe(quitInitialBg);

  // Accessibility check after animations settle.
  await page.waitForTimeout(450);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("animations and pop timers are disabled under prefers-reduced-motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/habits");

  const routeAnim = await page
    .locator(".page-fade")
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(routeAnim).toBe("none");

  await page
    .getByLabel("Your timezone", { exact: true })
    .selectOption("America/Chicago");
  await page
    .getByRole("button", { name: "Start tracking", exact: true })
    .click();

  const newHabitBtn = page.getByRole("button", {
    name: "New habit",
    exact: true,
  });
  await newHabitBtn.click();
  await page.getByLabel("Habit name").fill("Read");
  await page.getByRole("button", { name: "Save habit", exact: true }).click();

  await page.getByLabel("Mark Read complete").check();
  const score = page.getByLabel("Daily progress", { exact: true });
  await expect(score).toHaveText("100.00%");
  await expect(page.getByTestId("score-confetti")).toHaveCount(0);
  await expect(score).not.toHaveClass(/\bpop\b/);

  const summaryDuration = await page
    .getByRole("region", { name: "Daily summary" })
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(summaryDuration).toBe("0s");
});
