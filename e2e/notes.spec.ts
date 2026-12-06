import { expect, test } from "@playwright/test";
import { loginViaUi } from "./helpers/auth";
import { uniqueTitle } from "./helpers/demo";

test.describe("notes critical path @smoke", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaUi(page);
  });

  test("notes list shows seeded welcome note", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByRole("link", { name: /welcome note/i })).toBeVisible();
  });

  test("create note via UI and assert API 201 body", async ({ page }) => {
    const title = uniqueTitle("E2E create");
    const body = "Created by Playwright E2E";

    const createResponsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/notes") &&
        response.request().method() === "POST",
    );

    await page.getByPlaceholder("Title").fill(title);
    await page.getByPlaceholder("Body").fill(body);
    await page.getByRole("button", { name: /^create$/i }).click();

    const createResponse = await createResponsePromise;
    expect(createResponse.status()).toBe(201);
    const payload = (await createResponse.json()) as {
      note: { id: string; title: string; body: string };
    };
    expect(payload.note.title).toBe(title);
    expect(payload.note.body).toBe(body);
    expect(payload.note.id).toBeTruthy();

    await page.waitForURL(new RegExp(`/notes/${payload.note.id}`));
    await expect(page.locator('input[name="title"]')).toHaveValue(title);
    await expect(page.locator('textarea[name="body"]')).toHaveValue(body);
  });

  test("edit note via UI and assert PATCH body", async ({ page }) => {
    const title = uniqueTitle("E2E edit source");
    const updatedTitle = uniqueTitle("E2E edited");
    const updatedBody = "Updated body from Playwright";

    // Seed via API so the edit journey starts from a known note.
    const create = await page.request.post("/api/notes", {
      data: { title, body: "before edit" },
    });
    expect(create.status()).toBe(201);
    const { note } = (await create.json()) as {
      note: { id: string };
    };

    await page.goto(`/notes/${note.id}`);
    await expect(page.locator('input[name="title"]')).toHaveValue(title);

    const patchPromise = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/notes/${note.id}`) &&
        response.request().method() === "PATCH",
    );

    await page.locator('input[name="title"]').fill(updatedTitle);
    await page.locator('textarea[name="body"]').fill(updatedBody);
    await page.getByRole("button", { name: /^save$/i }).click();

    const patchResponse = await patchPromise;
    expect(patchResponse.status()).toBe(200);
    const payload = (await patchResponse.json()) as {
      note: { title: string; body: string };
    };
    expect(payload.note.title).toBe(updatedTitle);
    expect(payload.note.body).toBe(updatedBody);
    await expect(page.getByText("Saved")).toBeVisible();
  });

  test("delete note via UI and assert DELETE ok", async ({ page }) => {
    const title = uniqueTitle("E2E delete");
    const create = await page.request.post("/api/notes", {
      data: { title, body: "will be deleted" },
    });
    expect(create.status()).toBe(201);
    const { note } = (await create.json()) as { note: { id: string } };

    await page.goto(`/notes/${note.id}`);

    page.once("dialog", (dialog) => {
      void dialog.accept();
    });

    const deletePromise = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/notes/${note.id}`) &&
        response.request().method() === "DELETE",
    );

    await page.getByRole("button", { name: /^delete$/i }).click();
    const deleteResponse = await deletePromise;
    expect(deleteResponse.status()).toBe(200);
    expect(await deleteResponse.json()).toEqual({ ok: true });

    await page.waitForURL(/\/notes$/);
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  });
});
