import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { PrismaClient } from "@prisma/client";
import { notesAiToolSchemas, notesAiToolExecutors } from "@/lib/ai/tools";

const prisma = new PrismaClient();

describe("notes AI tool schemas", () => {
  it("rejects empty search query", () => {
    const parsed = notesAiToolSchemas.searchNotes.safeParse({ query: "  " });
    assert.equal(parsed.success, false);
  });

  it("caps applyTags list via zod", () => {
    const parsed = notesAiToolSchemas.applyTags.safeParse({
      noteId: "note_1",
      tags: Array.from({ length: 12 }, (_, i) => `t${i}`),
    });
    assert.equal(parsed.success, false);
  });

  it("accepts createNote draft", () => {
    const parsed = notesAiToolSchemas.createNote.safeParse({
      title: "Hello",
      body: "World",
      tags: ["learning"],
    });
    assert.equal(parsed.success, true);
  });
});

describe("notes AI tool executors", () => {
  let userId = "";
  let noteId = "";

  before(async () => {
    const user = await prisma.user.upsert({
      where: { email: "ai-tool-test@example.com" },
      update: {},
      create: {
        email: "ai-tool-test@example.com",
        name: "AI Tool Test",
        password: "test",
      },
    });
    userId = user.id;
    await prisma.note.deleteMany({ where: { userId } });
    const note = await prisma.note.create({
      data: {
        userId,
        title: "Tagged research",
        body: "Notes about Playwright and AI tools",
        tags: "qa",
      },
    });
    noteId = note.id;
  });

  after(async () => {
    await prisma.note.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("searchNotes hard-caps limit", async () => {
    const result = await notesAiToolExecutors.searchNotes({
      userId,
      query: "Playwright",
      limit: 9999,
    });
    assert.equal(result.limit, 20);
    assert.ok(result.notes.length >= 1);
  });

  it("getNote returns NOTE_NOT_FOUND for unknown id", async () => {
    const result = await notesAiToolExecutors.getNote({
      userId,
      noteId: "missing-id",
    });
    assert.equal(result.ok, false);
  });

  it("applyTags merges onto owned note", async () => {
    const result = await notesAiToolExecutors.applyTags({
      userId,
      noteId,
      tags: ["ai", "tools"],
      mode: "merge",
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.note.tags.sort(), ["ai", "qa", "tools"]);
    }
  });
});
