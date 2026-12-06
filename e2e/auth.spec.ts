import { expect, test } from "@playwright/test";
import { loginViaUi } from "./helpers/auth";
import { DEMO_USER } from "./helpers/demo";

test.describe("auth critical path @smoke", () => {
  test("login success lands on notes list", async ({ page }) => {
    await loginViaUi(page);
    await expect(page).toHaveURL(/\/notes/);
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByRole("button", { name: /logout/i })).toBeVisible();
  });

  test("login fail shows error and stays on login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(DEMO_USER.email);
    await page.getByLabel("Password").fill("wrong-password");

    const loginResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/auth/login") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /sign in/i }).click();
    const response = await loginResponse;

    expect(response.status()).toBe(401);
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("logout clears session and returns to login", async ({ page }) => {
    await loginViaUi(page);

    const logoutResponse = page.waitForResponse(
      (response) =>
        response.url().includes("/api/auth/logout") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: /logout/i }).click();
    const response = await logoutResponse;
    expect(response.status()).toBe(200);

    await page.waitForURL(/\/login/);
    await expect(page.getByRole("heading", { name: /demo login/i })).toBeVisible();

    // Protected page should bounce unauthenticated visitors back to login.
    await page.goto("/notes");
    await page.waitForURL(/\/login/);
  });
});
