import { expect, test } from "@playwright/test";

test.describe("smoke", () => {
  test("home shows brand and login CTA", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "notes-skeleton" })).toBeVisible();
    await expect(page.getByRole("link", { name: /login/i }).first()).toBeVisible();
  });

  test("demo login reaches notes list with AI panel", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: /sign in/i })).toBeEnabled();
    await page.getByLabel("Email").fill("demo@example.com");
    await page.getByLabel("Password").fill("demo123");
    await Promise.all([
      page.waitForURL(/\/notes/),
      page.getByRole("button", { name: /sign in/i }).click(),
    ]);
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByTestId("notes-ai-panel")).toBeVisible();

    // Without OPENAI_API_KEY (CI default), panel stays usable and shows unavailable.
    // With a key, it shows ready — either state is valid.
    const unavailable = page.getByTestId("notes-ai-unavailable");
    const ready = page.getByTestId("notes-ai-ready");
    await expect(unavailable.or(ready)).toBeVisible();
  });

  test("AI status API requires auth", async ({ request }) => {
    const response = await request.get("/api/ai/status");
    expect(response.status()).toBe(401);
  });
});
