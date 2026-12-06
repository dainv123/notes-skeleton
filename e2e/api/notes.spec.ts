import { expect, test } from "@playwright/test";
import { loginViaApi } from "../helpers/auth";
import { uniqueTitle } from "../helpers/demo";

test.describe("notes API — auth required", () => {
  test("GET /api/notes without cookie → 401 UNAUTHORIZED", async ({
    request,
  }) => {
    const response = await request.get("/api/notes");
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "UNAUTHORIZED",
      error: "Authentication required",
    });
  });

  test("POST /api/notes without cookie → 401 UNAUTHORIZED", async ({
    request,
  }) => {
    const response = await request.post("/api/notes", {
      data: { title: "no auth", body: "should fail" },
    });
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  test("GET /api/notes/:id without cookie → 401 UNAUTHORIZED", async ({
    request,
  }) => {
    const response = await request.get("/api/notes/missing-id");
    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});

test.describe("notes API — CRUD @smoke", () => {
  test.beforeEach(async ({ request }) => {
    // Shared request context keeps the session cookie for subsequent calls.
    await loginViaApi(request);
  });

  test("GET /api/notes returns seeded welcome note", async ({ request }) => {
    const response = await request.get("/api/notes");
    expect(response.status()).toBe(200);
    const body = (await response.json()) as {
      notes: Array<{ id: string; title: string; body: string }>;
    };
    expect(Array.isArray(body.notes)).toBe(true);
    expect(body.notes.some((note) => note.title === "Welcome note")).toBe(true);
  });

  test("POST /api/notes creates note with 201 body", async ({ request }) => {
    const title = uniqueTitle("API create");
    const response = await request.post("/api/notes", {
      data: { title, body: "api body" },
    });
    expect(response.status()).toBe(201);
    const body = (await response.json()) as {
      note: { id: string; title: string; body: string };
    };
    expect(body.note).toMatchObject({ title, body: "api body" });
    expect(body.note.id).toBeTruthy();
  });

  test("POST /api/notes rejects empty title with 400", async ({ request }) => {
    const response = await request.post("/api/notes", {
      data: { title: "   ", body: "x" },
    });
    expect(response.status()).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  test("GET / PATCH / DELETE /api/notes/:id round-trip", async ({ request }) => {
    const title = uniqueTitle("API roundtrip");
    const create = await request.post("/api/notes", {
      data: { title, body: "v1" },
    });
    expect(create.status()).toBe(201);
    const { note } = (await create.json()) as {
      note: { id: string; title: string; body: string };
    };

    const getResponse = await request.get(`/api/notes/${note.id}`);
    expect(getResponse.status()).toBe(200);
    await expect(getResponse.json()).resolves.toMatchObject({
      note: { id: note.id, title, body: "v1" },
    });

    const patchResponse = await request.patch(`/api/notes/${note.id}`, {
      data: { title: `${title} updated`, body: "v2" },
    });
    expect(patchResponse.status()).toBe(200);
    await expect(patchResponse.json()).resolves.toMatchObject({
      note: { id: note.id, title: `${title} updated`, body: "v2" },
    });

    const deleteResponse = await request.delete(`/api/notes/${note.id}`);
    expect(deleteResponse.status()).toBe(200);
    await expect(deleteResponse.json()).resolves.toEqual({ ok: true });

    const missing = await request.get(`/api/notes/${note.id}`);
    expect(missing.status()).toBe(404);
    await expect(missing.json()).resolves.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
