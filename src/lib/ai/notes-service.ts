import { AI_SEARCH_LIMIT_CAP, AI_TOOL_TIMEOUT_MS } from "@/lib/ai/config";
import { mergeTags, normalizeTags, parseTags } from "@/lib/ai/tags";
import { prisma } from "@/lib/db";

const noteSelect = {
  id: true,
  title: true,
  body: true,
  tags: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function withToolTimeout<T>(work: () => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TOOL_TIMEOUT_MS);
  try {
    if (controller.signal.aborted) {
      throw new Error("Tool timed out before start");
    }
    return await work();
  } finally {
    clearTimeout(timer);
  }
}

export async function searchNotesForUser(params: {
  userId: string;
  query: string;
  limit?: number;
}) {
  return withToolTimeout(async () => {
    const limit = Math.min(
      Math.max(1, params.limit ?? 10),
      AI_SEARCH_LIMIT_CAP,
    );
    const query = params.query.trim().slice(0, 200);
    if (!query) {
      return { notes: [], limit };
    }

    const notes = await prisma.note.findMany({
      where: {
        userId: params.userId,
        OR: [
          { title: { contains: query } },
          { body: { contains: query } },
          { tags: { contains: query.toLowerCase() } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: limit,
      select: noteSelect,
    });

    return {
      limit,
      notes: notes.map((note) => ({
        ...note,
        tags: parseTags(note.tags),
        bodyPreview: note.body.slice(0, 240),
        body: undefined,
      })),
    };
  });
}

export async function getNoteForUser(params: {
  userId: string;
  noteId: string;
}) {
  return withToolTimeout(async () => {
    const note = await prisma.note.findFirst({
      where: { id: params.noteId, userId: params.userId },
      select: noteSelect,
    });
    if (!note) {
      return { ok: false as const, error: "NOTE_NOT_FOUND" as const };
    }
    return {
      ok: true as const,
      note: {
        ...note,
        tags: parseTags(note.tags),
      },
    };
  });
}

export async function applyTagsForUser(params: {
  userId: string;
  noteId: string;
  tags: string[];
  mode: "replace" | "merge";
}) {
  return withToolTimeout(async () => {
    const existing = await prisma.note.findFirst({
      where: { id: params.noteId, userId: params.userId },
      select: { id: true, tags: true },
    });
    if (!existing) {
      return { ok: false as const, error: "NOTE_NOT_FOUND" as const };
    }

    const nextTags =
      params.mode === "replace"
        ? normalizeTags(params.tags)
        : mergeTags(existing.tags, params.tags);

    const note = await prisma.note.update({
      where: { id: existing.id },
      data: { tags: nextTags },
      select: noteSelect,
    });

    return {
      ok: true as const,
      note: {
        ...note,
        tags: parseTags(note.tags),
      },
    };
  });
}

export async function createNoteForUser(params: {
  userId: string;
  title: string;
  body?: string;
  tags?: string[];
}) {
  return withToolTimeout(async () => {
    const note = await prisma.note.create({
      data: {
        userId: params.userId,
        title: params.title.trim().slice(0, 200),
        body: (params.body ?? "").slice(0, 10_000),
        tags: normalizeTags(params.tags ?? []),
      },
      select: noteSelect,
    });

    return {
      ok: true as const,
      note: {
        ...note,
        tags: parseTags(note.tags),
      },
    };
  });
}
