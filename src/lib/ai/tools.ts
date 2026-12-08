import { tool } from "ai";
import { z } from "zod";
import { AI_SEARCH_LIMIT_CAP } from "@/lib/ai/config";
import { logToolCall } from "@/lib/ai/log";
import {
  applyTagsForUser,
  createNoteForUser,
  getNoteForUser,
  searchNotesForUser,
} from "@/lib/ai/notes-service";
import { tagListSchema } from "@/lib/ai/tags";

export const ALLOWED_AI_TOOLS = [
  "searchNotes",
  "getNote",
  "applyTags",
  "createNote",
] as const;

export type AllowedAiTool = (typeof ALLOWED_AI_TOOLS)[number];

const searchNotesInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("Search text matched against title, body, and tags"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(AI_SEARCH_LIMIT_CAP)
    .optional()
    .describe(`Max results (hard-capped at ${AI_SEARCH_LIMIT_CAP})`),
});

const getNoteInputSchema = z.object({
  noteId: z.string().min(1).describe("Existing note id owned by the user"),
});

const applyTagsInputSchema = z.object({
  noteId: z.string().min(1).describe("Note to tag"),
  tags: tagListSchema.describe("Suggested tags to apply"),
  mode: z
    .enum(["merge", "replace"])
    .default("merge")
    .describe("merge keeps existing tags; replace overwrites"),
});

const createNoteInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().max(10_000).optional().default(""),
  tags: tagListSchema.optional().describe("Optional tags for the new note"),
});

async function timed<T>(
  toolName: AllowedAiTool,
  userId: string,
  run: () => Promise<T>,
): Promise<T> {
  const started = Date.now();
  try {
    const result = await run();
    logToolCall({ tool: toolName, ok: true, ms: Date.now() - started, userId });
    return result;
  } catch (error) {
    logToolCall({ tool: toolName, ok: false, ms: Date.now() - started, userId });
    throw error;
  }
}

/** Allowlisted Notes tools — only these are registered with streamText. */
export function createNotesAiTools(userId: string) {
  return {
    searchNotes: tool({
      description:
        "Search the signed-in user's notes by title, body, or tags. Always prefer this over inventing notes.",
      inputSchema: searchNotesInputSchema,
      execute: async ({ query, limit }) =>
        timed("searchNotes", userId, () =>
          searchNotesForUser({ userId, query, limit }),
        ),
    }),
    getNote: tool({
      description:
        "Load one note by id for the signed-in user. Use before summarizing or tagging.",
      inputSchema: getNoteInputSchema,
      execute: async ({ noteId }) =>
        timed("getNote", userId, () => getNoteForUser({ userId, noteId })),
    }),
    applyTags: tool({
      description:
        "Apply tags to an existing note. Requires user confirmation before write.",
      inputSchema: applyTagsInputSchema,
      execute: async ({ noteId, tags, mode }) =>
        timed("applyTags", userId, () =>
          applyTagsForUser({ userId, noteId, tags, mode }),
        ),
    }),
    createNote: tool({
      description:
        "Create a new note for the signed-in user. Requires user confirmation before write.",
      inputSchema: createNoteInputSchema,
      execute: async ({ title, body, tags }) =>
        timed("createNote", userId, () =>
          createNoteForUser({ userId, title, body, tags }),
        ),
    }),
  } as const;
}

export type NotesAiTools = ReturnType<typeof createNotesAiTools>;

/** Direct execute helpers for unit tests (no LLM). */
export const notesAiToolExecutors = {
  searchNotes: searchNotesForUser,
  getNote: getNoteForUser,
  applyTags: applyTagsForUser,
  createNote: createNoteForUser,
};

export const notesAiToolSchemas = {
  searchNotes: searchNotesInputSchema,
  getNote: getNoteInputSchema,
  applyTags: applyTagsInputSchema,
  createNote: createNoteInputSchema,
};
