import type { Page } from "@playwright/test";

/** Opens a habit card's ⋯ menu and chooses an item (Edit, Delete, Cancel delete). */
export async function habitAction(page: Page, habit: string, item: string) {
  await page
    .getByRole("button", { name: `More actions for ${habit}`, exact: true })
    .click();
  await page
    .getByRole("menu", { name: `Actions for ${habit}` })
    .getByRole("menuitem", { name: item, exact: true })
    .click();
}
