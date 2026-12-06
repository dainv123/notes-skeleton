import { expect, test } from "@playwright/test";
import { DEMO_USER, SESSION_COOKIE } from "../helpers/demo";

test.describe("auth API @smoke", () => {
  test("POST /api/auth/login returns user and sets session cookie", async ({
    request,
  }) => {
    const response = await request.post("/api/auth/login", {
      data: DEMO_USER,
    });
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      user: { id: string; email: string; name: string };
    };
    expect(body.user).toMatchObject({
      email: DEMO_USER.email,
      name: "Demo User",
    });
    expect(body.user.id).toBeTruthy();

    const setCookie = response.headers()["set-cookie"] ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE}=`);
  });

  test("POST /api/auth/login rejects bad password with 401", async ({
    request,
  }) => {
    const response = await request.post("/api/auth/login", {
      data: { email: DEMO_USER.email, password: "nope" },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "UNAUTHORIZED",
      error: "Invalid email or password",
    });
  });

  test("POST /api/auth/logout clears session", async ({ request }) => {
    await request.post("/api/auth/login", { data: DEMO_USER });
    const response = await request.post("/api/auth/logout");
    expect(response.status()).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });

    const notes = await request.get("/api/notes");
    expect(notes.status()).toBe(401);
  });
});
