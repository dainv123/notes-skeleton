import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { DEMO_USER } from "./demo";

/** UI login via the demo form. Waits for /notes before returning. */
export async function loginViaUi(
  page: Page,
  credentials: { email: string; password: string } = DEMO_USER,
): Promise<void> {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /sign in/i })).toBeEnabled();
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Password").fill(credentials.password);
  await Promise.all([
    page.waitForURL(/\/notes/),
    page.getByRole("button", { name: /sign in/i }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
}

/**
 * API login — returns the session cookie value so callers can attach it
 * to further `request` calls (Playwright storage is per context).
 */
export async function loginViaApi(
  request: APIRequestContext,
  credentials: { email: string; password: string } = DEMO_USER,
): Promise<{ cookieHeader: string; user: { id: string; email: string; name: string } }> {
  const response = await request.post("/api/auth/login", {
    data: {
      email: credentials.email,
      password: credentials.password,
    },
  });
  expect(response.status()).toBe(200);
  const body = (await response.json()) as {
    user: { id: string; email: string; name: string };
  };
  expect(body.user.email).toBe(credentials.email);

  const setCookie = response.headers()["set-cookie"];
  expect(setCookie, "login must set notes_session cookie").toBeTruthy();

  // Prefer cookie jar on the shared request context when available.
  const cookieHeader = setCookie.split(";")[0];
  return { cookieHeader, user: body.user };
}

export async function authHeaders(
  request: APIRequestContext,
): Promise<Record<string, string>> {
  const { cookieHeader } = await loginViaApi(request);
  return { Cookie: cookieHeader };
}
