import { expect, test } from "@playwright/test";

test.describe("smoke home @smoke", () => {
  test("home shows brand and login CTA", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "notes-skeleton" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /login/i }).first()).toBeVisible();
  });
});
